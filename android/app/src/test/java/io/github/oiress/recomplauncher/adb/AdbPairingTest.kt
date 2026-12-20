package io.github.oiress.recomplauncher.adb

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.DataInputStream
import java.io.PipedInputStream
import java.io.PipedOutputStream
import java.math.BigInteger
import java.net.Socket
import java.security.MessageDigest
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/** El emparejamiento con la depuración inalámbrica: Ed25519, el SPAKE2 de BoringSSL y el protocolo de AOSP. */
class AdbPairingTest {

    private fun hex(b: ByteArray) = b.joinToString("") { "%02x".format(it) }

    @Test
    fun ed25519ComoElRfc8032() {
        // RFC 8032, 7.1, prueba 1: la clave pública es a·B, con «a» sacado del SHA-512 de la secreta.
        val secret = Ed25519.hex("9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60")
        val h = MessageDigest.getInstance("SHA-512").digest(secret).copyOf(32)
        h[0] = (h[0].toInt() and 248).toByte()
        h[31] = ((h[31].toInt() and 127) or 64).toByte()
        val a = Ed25519.fromLe(h)
        assertEquals("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a", hex(Ed25519.encode(Ed25519.mul(a, Ed25519.BASE))))
        // El orden del subgrupo deja la base en el neutro, y codificar y decodificar es ida y vuelta.
        assertTrue(Ed25519.same(Ed25519.ZERO, Ed25519.mul(Ed25519.L, Ed25519.BASE)))
        val p = Ed25519.mul(BigInteger.valueOf(123456789), Ed25519.BASE)
        assertTrue(Ed25519.same(p, Ed25519.decode(Ed25519.encode(p))!!))
        assertTrue(Ed25519.same(Ed25519.ZERO, Ed25519.add(p, Ed25519.neg(p))))
    }

    @Test
    fun losPuntosMyNSonLosDeBoringSsl() {
        // Las coordenadas que da el comentario de spake25519.cc.
        fun xy(pt: Ed25519.Point): Pair<BigInteger, BigInteger> {
            val zi = pt.z.modInverse(Ed25519.P)
            return (pt.x * zi).mod(Ed25519.P) to (pt.y * zi).mod(Ed25519.P)
        }
        assertEquals(
            BigInteger("31406539342727633121250288103050113562375374900226415211311216773867585644232") to
                BigInteger("21177308356423958466833845032658859666296341766942662650232962324899758529114"),
            xy(Spake2.M)
        )
        assertEquals(
            BigInteger("49918732221787544735331783592030787422991506689877079631459872391322455579424") to
                BigInteger("54629554431565467720832445949441049581317094546788069926228343916274969994000"),
            xy(Spake2.N)
        )
        // Un punto que no está en la curva no vale.
        assertEquals(null, Ed25519.decode(Ed25519.hex("0200000000000000000000000000000000000000000000000000000000000000")))
    }

    @Test
    fun aliceYBobLleganALaMismaClave() {
        val a = "adb pair client\u0000".toByteArray()
        val b = "adb pair server\u0000".toByteArray()
        val pw = "123456".toByteArray() + ByteArray(64) { it.toByte() }
        val alice = Spake2(true, a, b, pw)
        val bob = Spake2(false, b, a, pw)
        val k1 = alice.finish(bob.message)
        val k2 = bob.finish(alice.message)
        assertEquals(64, k1.size)
        assertArrayEquals(k1, k2)
        // Con otro código, otra clave.
        val eve = Spake2(false, b, a, "654321".toByteArray() + ByteArray(64) { it.toByte() })
        val alice2 = Spake2(true, a, b, pw)
        assertFalse(alice2.finish(eve.message).contentEquals(eve.finish(alice2.message)))
    }

    /** Cliente y servidor por dos tuberías, cada uno en su hilo. */
    private fun pairOverPipes(clientCode: String, serverCode: String): Pair<Result<ByteArray>, Result<ByteArray>> {
        val c2s = PipedOutputStream()
        val s2c = PipedOutputStream()
        val sIn = DataInputStream(PipedInputStream(c2s, 65536))
        val cIn = DataInputStream(PipedInputStream(s2c, 65536))
        val pool = Executors.newFixedThreadPool(2)
        val exported = ByteArray(64) { (it * 7).toByte() }
        try {
            val client = pool.submit(Callable {
                runCatching {
                    AdbPairingProtocol(true, clientCode.toByteArray() + exported, AdbPairingProtocol.peerInfo(0, "CLAVE-DEL-CLIENTE nombre\u0000".toByteArray()))
                        .run(cIn, c2s)
                }
            })
            val server = pool.submit(Callable {
                runCatching {
                    AdbPairingProtocol(false, serverCode.toByteArray() + exported, AdbPairingProtocol.peerInfo(0, "id-del-movil".toByteArray()))
                        .run(sIn, s2c)
                }
            })
            return client.get(20, TimeUnit.SECONDS) to server.get(20, TimeUnit.SECONDS)
        } finally {
            pool.shutdownNow()
        }
    }

    @Test
    fun elProtocoloCompletoConElCodigoBueno() {
        val (client, server) = pairOverPipes("482913", "482913")
        assertEquals("id-del-movil", String(AdbPairingProtocol.peerData(client.getOrThrow())))
        assertEquals("CLAVE-DEL-CLIENTE nombre", String(AdbPairingProtocol.peerData(server.getOrThrow())).trimEnd('\u0000'))
    }

    @Test
    fun conOtroCodigoNoSeEmpareja() {
        val (client, server) = pairOverPipes("482913", "111111")
        assertTrue(client.exceptionOrNull() is AdbWrongCodeException)
        assertTrue(server.exceptionOrNull() is AdbWrongCodeException)
    }

    /**
     * Contra el «adb pair» de verdad (platform-tools del PC). Solo con RL_PAIR_RELAY: un script del PC abre
     * un servidor TLS 1.3, exporta su clave y la manda a este puerto antes de pasar los bytes de adb tal cual.
     * Aquí se hace de móvil (Bob): si adb dice «Successfully paired», el SPAKE2 y el cifrado son los suyos.
     * adb apunta el id de prueba en ~/.android/adb_known_hosts.pb: bórralo al acabar si no existía.
     */
    @Test
    fun conElAdbDelPc() {
        val relay = System.getenv("RL_PAIR_RELAY")?.toIntOrNull()
        assumeTrue("Solo con RL_PAIR_RELAY", relay != null)
        val code = System.getenv("RL_PAIR_CODE") ?: "123456"
        Socket("127.0.0.1", relay!!).use { s ->
            s.soTimeout = 60000
            val input = DataInputStream(s.getInputStream())
            val exported = ByteArray(64).also { input.readFully(it) }
            val theirs = AdbPairingProtocol(false, code.toByteArray() + exported, AdbPairingProtocol.peerInfo(AdbPairingProtocol.PEER_DEVICE_GUID, "rl-prueba-de-emparejamiento".toByteArray()))
                .run(input, s.getOutputStream())
            val key = String(AdbPairingProtocol.peerData(theirs), Charsets.US_ASCII)
            // La clave pública de adb: base64 de 524 bytes («QAAAA…», 64 palabras de módulo) y el nombre.
            assertTrue(key.startsWith("QAAAA"))
            assertEquals(700, key.substringBefore(' ').length)
        }
    }
}
