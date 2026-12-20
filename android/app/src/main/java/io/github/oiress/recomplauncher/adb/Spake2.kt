package io.github.oiress.recomplauncher.adb

import java.math.BigInteger
import java.security.MessageDigest
import java.security.SecureRandom

/*
 * SPAKE2 sobre Ed25519, el mismo que el de BoringSSL (crypto/curve25519/spake25519.cc, licencia ISC/OpenSSL),
 * que es con el que Android empareja la depuración inalámbrica («adb pair»). Aquí con BigInteger: no es de
 * tiempo constante, pero solo se usa al emparejar, con un código de un solo uso que enseña el propio Android.
 */

/** Las cuentas de la curva Ed25519 (RFC 8032), en coordenadas extendidas. */
internal object Ed25519 {
    val P: BigInteger = BigInteger.ONE.shiftLeft(255) - BigInteger.valueOf(19)

    /** Orden del subgrupo primo. */
    val L: BigInteger = BigInteger.ONE.shiftLeft(252) + BigInteger("27742317777372353535851937790883648493")

    private val D: BigInteger = (BigInteger.valueOf(-121665) * BigInteger.valueOf(121666).modInverse(P)).mod(P)
    private val D2: BigInteger = (D shl 1).mod(P)
    private val SQRT_M1: BigInteger = BigInteger.valueOf(2).modPow((P - BigInteger.ONE) shr 2, P)

    class Point(val x: BigInteger, val y: BigInteger, val z: BigInteger, val t: BigInteger)

    val ZERO = Point(BigInteger.ZERO, BigInteger.ONE, BigInteger.ONE, BigInteger.ZERO)
    val BASE: Point = decode(hex("5866666666666666666666666666666666666666666666666666666666666666"))!!

    fun add(a: Point, b: Point): Point {
        val aa = ((a.y - a.x) * (b.y - b.x)).mod(P)
        val bb = ((a.y + a.x) * (b.y + b.x)).mod(P)
        val cc = (a.t * D2 * b.t).mod(P)
        val dd = ((a.z * b.z) shl 1).mod(P)
        val e = bb - aa
        val f = dd - cc
        val g = dd + cc
        val h = bb + aa
        return Point((e * f).mod(P), (g * h).mod(P), (f * g).mod(P), (e * h).mod(P))
    }

    fun neg(a: Point): Point = Point((P - a.x).mod(P), a.y, a.z, (P - a.t).mod(P))

    /** k·a, con k entero (sin reducir: los puntos pueden tener parte de orden pequeño, como en BoringSSL). */
    fun mul(k: BigInteger, a: Point): Point {
        require(k.signum() >= 0)
        var r = ZERO
        for (i in k.bitLength() - 1 downTo 0) {
            r = add(r, r)
            if (k.testBit(i)) r = add(r, a)
        }
        return r
    }

    fun encode(p: Point): ByteArray {
        val zi = p.z.modInverse(P)
        val x = (p.x * zi).mod(P)
        val y = (p.y * zi).mod(P)
        val out = toLe(y, 32)
        if (x.testBit(0)) out[31] = (out[31].toInt() or 0x80).toByte()
        return out
    }

    /** El punto de 32 bytes, o null si no está en la curva. */
    fun decode(b: ByteArray): Point? {
        if (b.size != 32) return null
        val c = b.copyOf()
        val sign = (c[31].toInt() and 0x80) != 0
        c[31] = (c[31].toInt() and 0x7f).toByte()
        val y = fromLe(c).mod(P)
        val y2 = (y * y).mod(P)
        val u = (y2 - BigInteger.ONE).mod(P)
        val v = (D * y2 + BigInteger.ONE).mod(P)
        val v3 = (v * v * v).mod(P)
        val v7 = (v3 * v3 * v).mod(P)
        var x = (u * v3 * (u * v7).mod(P).modPow((P - BigInteger.valueOf(5)) shr 3, P)).mod(P)
        val vx2 = (v * x * x).mod(P)
        if (vx2 != u) {
            if (vx2 != (P - u).mod(P)) return null
            x = (x * SQRT_M1).mod(P)
        }
        if (x.testBit(0) != sign) x = (P - x).mod(P)
        return Point(x, y, BigInteger.ONE, (x * y).mod(P))
    }

    fun same(a: Point, b: Point): Boolean = encode(a).contentEquals(encode(b))

    fun fromLe(b: ByteArray): BigInteger = BigInteger(1, b.reversedArray())

    fun toLe(n: BigInteger, size: Int): ByteArray {
        val be = n.toByteArray()
        val out = ByteArray(size)
        for (i in be.indices) {
            val j = be.size - 1 - i
            if (i < size) out[i] = be[j]
        }
        return out
    }

    fun hex(s: String): ByteArray = ByteArray(s.length / 2) { s.substring(it * 2, it * 2 + 2).toInt(16).toByte() }
}

/**
 * Un lado del SPAKE2 de BoringSSL. El cliente de «adb pair» es Alice y el móvil (el servidor), Bob.
 * [password] es el código de emparejamiento seguido de lo que exporta la conexión TLS. [random] solo
 * se da en las pruebas.
 */
class Spake2(
    private val alice: Boolean,
    private val myName: ByteArray,
    private val theirName: ByteArray,
    password: ByteArray,
    random: ByteArray = ByteArray(64).also { SecureRandom().nextBytes(it) }
) {
    private val privateKey: BigInteger = Ed25519.fromLe(random).mod(Ed25519.L).shiftLeft(3)
    private val passwordHash: ByteArray = MessageDigest.getInstance("SHA-512").digest(password)

    // BoringSSL suma múltiplos del orden para que el escalar sea múltiplo de 8 (ver «password_scalar_hack»).
    private val passwordScalar: BigInteger = run {
        var s = Ed25519.fromLe(passwordHash).mod(Ed25519.L)
        if (s.testBit(0)) s += Ed25519.L
        if (s.testBit(1)) s += Ed25519.L shl 1
        if (s.testBit(2)) s += Ed25519.L shl 2
        s
    }

    /** Lo que se manda al otro lado (32 bytes). */
    val message: ByteArray = Ed25519.encode(
        Ed25519.add(Ed25519.mul(privateKey, Ed25519.BASE), Ed25519.mul(passwordScalar, if (alice) M else N))
    )

    /** La clave compartida (64 bytes), con el mensaje del otro lado. */
    fun finish(theirMessage: ByteArray): ByteArray {
        require(theirMessage.size == 32) { "Mensaje de emparejamiento no válido." }
        val q = Ed25519.decode(theirMessage) ?: throw IllegalArgumentException("Mensaje de emparejamiento no válido.")
        val unmasked = Ed25519.add(q, Ed25519.neg(Ed25519.mul(passwordScalar, if (alice) N else M)))
        val shared = Ed25519.encode(Ed25519.mul(privateKey, unmasked))
        val sha = MessageDigest.getInstance("SHA-512")
        fun put(b: ByteArray) {
            sha.update(Ed25519.toLe(BigInteger.valueOf(b.size.toLong()), 8))
            sha.update(b)
        }
        if (alice) {
            put(myName); put(theirName); put(message); put(theirMessage)
        } else {
            put(theirName); put(myName); put(theirMessage); put(message)
        }
        put(shared)
        put(passwordHash)
        return sha.digest()
    }

    companion object {
        /** Los puntos M y N de BoringSSL (sacados de «edwards25519 point generation seed (M/N)»). */
        internal val M: Ed25519.Point = Ed25519.decode(Ed25519.hex("5ada7e4bf6ddd9adb6626d32131c6b5c51a1e347a3478f53cfcf441b88eed12e"))!!
        internal val N: Ed25519.Point = Ed25519.decode(Ed25519.hex("10e3df0ae37d8e7a99b5fe74b44672103dbddcbd06af680d71329a11693bc778"))!!
    }
}
