package io.github.oiress.recomplauncher.adb

import java.io.ByteArrayOutputStream
import java.math.BigInteger
import java.net.Socket
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.KeyFactory
import java.security.KeyPairGenerator
import java.security.Principal
import java.security.PrivateKey
import java.security.SecureRandom
import java.security.Signature
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate
import java.security.interfaces.RSAPrivateCrtKey
import java.security.interfaces.RSAPublicKey
import java.security.spec.PKCS8EncodedKeySpec
import java.security.spec.RSAKeyGenParameterSpec
import java.security.spec.RSAPublicKeySpec
import java.util.Base64
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLEngine
import javax.net.ssl.X509ExtendedKeyManager
import javax.net.ssl.X509ExtendedTrustManager

/**
 * La clave con que el launcher se presenta a la depuración inalámbrica, como la de adb en el PC: RSA de
 * 2048 bits. El móvil la apunta al emparejar y, desde entonces, deja entrar a quien la tenga.
 *
 * La privada se guarda cifrada con el Keystore (ver AdbAccess); aquí no se guarda nada. El formato de la
 * clave pública es el de AOSP (libcrypto_utils/android_pubkey.cpp), como en Shizuku (Apache 2.0).
 */
class AdbKey(private val privateKey: RSAPrivateCrtKey) {

    val publicKey: RSAPublicKey = KeyFactory.getInstance("RSA")
        .generatePublic(RSAPublicKeySpec(privateKey.modulus, privateKey.publicExponent)) as RSAPublicKey

    /** La privada en PKCS#8, para guardarla cifrada. */
    fun pkcs8(): ByteArray = privateKey.encoded

    /** La clave pública como la apunta adb: base64 de la estructura RSAPublicKey de AOSP, un espacio y el nombre. */
    fun adbPublicKey(name: String): ByteArray {
        val r32 = BigInteger.ONE.shiftLeft(32)
        val n = publicKey.modulus
        val n0inv = n.mod(r32).modInverse(r32).negate()
        val rr = BigInteger.ONE.shiftLeft(MODULUS_SIZE * 8).modPow(BigInteger.valueOf(2), n)
        val b = ByteBuffer.allocate(PUBKEY_SIZE).order(ByteOrder.LITTLE_ENDIAN)
        b.putInt(MODULUS_SIZE / 4)
        b.putInt(n0inv.toInt())
        b.put(Ed25519.toLe(n, MODULUS_SIZE))
        b.put(Ed25519.toLe(rr, MODULUS_SIZE))
        b.putInt(publicKey.publicExponent.toInt())
        val text = Base64.getEncoder().encodeToString(b.array()) + " " + name.replace(Regex("[^A-Za-z0-9 ._@()-]"), "_") + "\u0000"
        return text.toByteArray(Charsets.US_ASCII)
    }

    /** Certificado autofirmado con esta clave: con él se identifica en las conexiones TLS de adb. */
    val certificate: X509Certificate by lazy { selfSigned() }

    private fun selfSigned(): X509Certificate {
        val algo = seq(oid(SHA256_RSA), NULL)
        val name = seq(set(seq(oid(COMMON_NAME), der(0x0c, "00".toByteArray()))))
        val validity = seq(der(0x17, "700101000000Z".toByteArray()), der(0x17, "480101000000Z".toByteArray()))
        val tbs = seq(der(0xa0, int(BigInteger.valueOf(2))), int(BigInteger.ONE), algo, name, validity, name, publicKey.encoded)
        val sig = Signature.getInstance("SHA256withRSA").run {
            initSign(privateKey)
            update(tbs)
            sign()
        }
        val cert = seq(tbs, algo, der(0x03, byteArrayOf(0) + sig))
        return CertificateFactory.getInstance("X.509").generateCertificate(cert.inputStream()) as X509Certificate
    }

    /**
     * TLS 1.3 con este certificado. No se comprueba el del otro lado: al emparejar, la clave de la conexión
     * entra en el SPAKE2 (un intermediario lo rompería); y lo que viaja después por la conexión no es secreto
     * (el servicio de partidas se comprueba aparte, ver SaveServer).
     */
    val sslContext: SSLContext by lazy {
        SSLContext.getInstance("TLSv1.3").apply { init(arrayOf(keyManager), arrayOf(TrustAnyServer), SecureRandom()) }
    }

    private val keyManager = object : X509ExtendedKeyManager() {
        override fun chooseClientAlias(keyType: Array<out String>?, issuers: Array<out Principal>?, socket: Socket?): String? =
            if (keyType == null || keyType.any { it.equals("RSA", true) || it.startsWith("RSA", true) }) ALIAS else null

        override fun chooseEngineClientAlias(keyType: Array<out String>?, issuers: Array<out Principal>?, engine: SSLEngine?): String? =
            chooseClientAlias(keyType, issuers, null)

        override fun getCertificateChain(alias: String?): Array<X509Certificate>? = if (alias == ALIAS) arrayOf(certificate) else null
        override fun getPrivateKey(alias: String?): PrivateKey? = if (alias == ALIAS) privateKey else null
        override fun getClientAliases(keyType: String?, issuers: Array<out Principal>?): Array<String> = arrayOf(ALIAS)
        override fun getServerAliases(keyType: String?, issuers: Array<out Principal>?): Array<String>? = null
        override fun chooseServerAlias(keyType: String?, issuers: Array<out Principal>?, socket: Socket?): String? = null
    }

    @Suppress("CustomX509TrustManager")
    private object TrustAnyServer : X509ExtendedTrustManager() {
        override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?, socket: Socket?) {}
        override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?, engine: SSLEngine?) {}
        override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
        override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?, socket: Socket?) {}
        override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?, engine: SSLEngine?) {}
        override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
        override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
    }

    companion object {
        private const val ALIAS = "recomp-launcher"
        const val MODULUS_SIZE = 256
        const val PUBKEY_SIZE = 524

        fun generate(): AdbKey {
            val gen = KeyPairGenerator.getInstance("RSA")
            gen.initialize(RSAKeyGenParameterSpec(2048, RSAKeyGenParameterSpec.F4))
            return AdbKey(gen.generateKeyPair().private as RSAPrivateCrtKey)
        }

        fun fromPkcs8(bytes: ByteArray): AdbKey =
            AdbKey(KeyFactory.getInstance("RSA").generatePrivate(PKCS8EncodedKeySpec(bytes)) as RSAPrivateCrtKey)

        // Lo justo de DER para un certificado.
        private val SHA256_RSA = byteArrayOf(0x2a, 0x86.toByte(), 0x48, 0x86.toByte(), 0xf7.toByte(), 0x0d, 0x01, 0x01, 0x0b)
        private val COMMON_NAME = byteArrayOf(0x55, 0x04, 0x03)
        private val NULL = byteArrayOf(0x05, 0x00)

        private fun der(tag: Int, content: ByteArray): ByteArray {
            val out = ByteArrayOutputStream()
            out.write(tag)
            val n = content.size
            when {
                n < 0x80 -> out.write(n)
                n < 0x100 -> { out.write(0x81); out.write(n) }
                n < 0x10000 -> { out.write(0x82); out.write(n shr 8); out.write(n and 0xff) }
                else -> { out.write(0x83); out.write(n shr 16); out.write((n shr 8) and 0xff); out.write(n and 0xff) }
            }
            out.write(content)
            return out.toByteArray()
        }

        private fun seq(vararg parts: ByteArray) = der(0x30, parts.fold(ByteArray(0)) { a, b -> a + b })
        private fun set(vararg parts: ByteArray) = der(0x31, parts.fold(ByteArray(0)) { a, b -> a + b })
        private fun oid(bytes: ByteArray) = der(0x06, bytes)
        private fun int(v: BigInteger) = der(0x02, v.toByteArray())
    }
}
