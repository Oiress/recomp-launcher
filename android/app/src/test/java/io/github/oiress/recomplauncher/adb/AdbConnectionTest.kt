package io.github.oiress.recomplauncher.adb

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import java.io.DataInputStream
import java.io.InputStream
import java.io.OutputStream
import java.math.BigInteger
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.KeyStore
import java.security.SecureRandom
import java.security.cert.X509Certificate
import java.util.Base64
import java.util.concurrent.atomic.AtomicReference
import javax.net.ssl.KeyManagerFactory
import javax.net.ssl.SSLContext
import javax.net.ssl.SSLSocket
import javax.net.ssl.X509TrustManager
import kotlin.concurrent.thread

/** La clave del launcher (formato de adb y certificado) y la conexión con un adbd falso. */
class AdbConnectionTest {

    private val key = AdbKey.generate()

    @Test
    fun laClavePublicaTieneElFormatoDeAdb() {
        val text = String(key.adbPublicKey("Recomp Launcher (pruebas)"), Charsets.US_ASCII)
        assertTrue(text.endsWith(" Recomp Launcher (pruebas)\u0000"))
        val raw = Base64.getDecoder().decode(text.substringBefore(' '))
        assertEquals(524, raw.size)
        val b = ByteBuffer.wrap(raw).order(ByteOrder.LITTLE_ENDIAN)
        assertEquals(64, b.int)
        val n0inv = b.int.toLong() and 0xffffffffL
        val n = ByteArray(256).also { b.get(it) }
        val rr = ByteArray(256).also { b.get(it) }
        val e = b.int
        val modulus = Ed25519.fromLe(n)
        assertEquals(key.publicKey.modulus, modulus)
        // n0inv = -1/n mod 2^32
        assertEquals(0xffffffffL, (n0inv * (modulus.toLong() and 0xffffffffL)) and 0xffffffffL)
        assertEquals(BigInteger.ONE.shiftLeft(4096).mod(modulus), Ed25519.fromLe(rr))
        assertEquals(65537, e)
    }

    @Test
    fun elCertificadoEsDeLaClaveYSeGuardaEnPkcs8() {
        val cert = key.certificate
        cert.checkValidity()
        cert.verify(key.publicKey)
        assertEquals(key.publicKey, cert.publicKey)
        val again = AdbKey.fromPkcs8(key.pkcs8())
        assertEquals(key.publicKey.modulus, again.publicKey.modulus)
        assertArrayEquals(key.adbPublicKey("x"), again.adbPublicKey("x"))
    }

    /* ------------------------------ adbd falso ------------------------------ */

    private class Msg(val command: Int, val arg0: Int, val arg1: Int, val data: ByteArray)

    private fun send(out: OutputStream, command: Int, arg0: Int, arg1: Int, data: ByteArray = ByteArray(0)) {
        val h = ByteBuffer.allocate(24).order(ByteOrder.LITTLE_ENDIAN)
            .putInt(command).putInt(arg0).putInt(arg1).putInt(data.size).putInt(0).putInt(command.inv()).array()
        out.write(h + data)
        out.flush()
    }

    private fun read(input: InputStream): Msg {
        val d = DataInputStream(input)
        val h = ByteArray(24).also { d.readFully(it) }
        val b = ByteBuffer.wrap(h).order(ByteOrder.LITTLE_ENDIAN)
        val command = b.int
        val a0 = b.int
        val a1 = b.int
        val len = b.int
        b.int
        assertEquals(command.inv(), b.int)
        return Msg(command, a0, a1, ByteArray(len).also { d.readFully(it) })
    }

    /** Un adbd que pide TLS, comprueba la clave del cliente con [trusted] y contesta a «shell:». */
    private fun fakeAdbd(trusted: X509Certificate?, seen: AtomicReference<String>): ServerSocket {
        val server = ServerSocket()
        server.bind(InetSocketAddress(InetAddress.getByName("127.0.0.1"), 0))
        val serverKey = AdbKey.generate()
        val ks = KeyStore.getInstance("PKCS12").apply { load(null) }
        ks.setKeyEntry("adbd", AdbKey::class.java.getDeclaredField("privateKey").let { it.isAccessible = true; it.get(serverKey) } as java.security.Key, CharArray(0), arrayOf(serverKey.certificate))
        val kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm()).apply { init(ks, CharArray(0)) }
        val tm = object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<out X509Certificate>, authType: String?) {
                if (trusted == null || chain[0].publicKey != trusted.publicKey) throw java.security.cert.CertificateException("No emparejado")
            }
            override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
        }
        val ctx = SSLContext.getInstance("TLSv1.3").apply { init(kmf.keyManagers, arrayOf(tm), SecureRandom()) }
        thread(isDaemon = true) {
            try {
                server.accept().use { raw ->
                    val m = read(raw.getInputStream())
                    assertEquals(AdbConnection.A_CNXN, m.command)
                    assertEquals("host::\u0000", String(m.data))
                    send(raw.getOutputStream(), AdbConnection.A_STLS, AdbConnection.STLS_VERSION, 0)
                    assertEquals(AdbConnection.A_STLS, read(raw.getInputStream()).command)
                    val tls = ctx.socketFactory.createSocket(raw, "127.0.0.1", raw.port, true) as SSLSocket
                    tls.useClientMode = false
                    tls.needClientAuth = true
                    tls.startHandshake()
                    val i = tls.inputStream
                    val o = tls.outputStream
                    send(o, AdbConnection.A_CNXN, AdbConnection.VERSION, 1024 * 1024, "device::ro.product.name=falso;\u0000".toByteArray())
                    val open = read(i)
                    assertEquals(AdbConnection.A_OPEN, open.command)
                    val local = open.arg0
                    seen.set(String(open.data).trimEnd('\u0000'))
                    send(o, AdbConnection.A_OKAY, 77, local)
                    send(o, AdbConnection.A_WRTE, 77, local, "hola\n".toByteArray())
                    assertEquals(AdbConnection.A_OKAY, read(i).command)
                    send(o, AdbConnection.A_CLSE, 77, local)
                    assertEquals(AdbConnection.A_CLSE, read(i).command)
                }
            } catch (_: Throwable) {
                // Si el cliente no es de confianza, la conexión se corta en el handshake.
            }
        }
        return server
    }

    @Test
    fun conLaClaveEmparejadaEjecutaLaOrden() {
        val seen = AtomicReference<String>()
        val server = fakeAdbd(key.certificate, seen)
        server.use {
            AdbConnection("127.0.0.1", server.localPort, key).use { c ->
                c.connect()
                assertEquals("hola\n", c.shell("echo hola"))
            }
        }
        assertEquals("shell:echo hola", seen.get())
    }

    @Test
    fun conOtraClaveHayQueVolverAEmparejar() {
        val server = fakeAdbd(AdbKey.generate().certificate, AtomicReference())
        server.use {
            try {
                AdbConnection("127.0.0.1", server.localPort, key).use { it.connect() }
                fail("Debería pedir emparejar")
            } catch (e: AdbNotPairedException) {
                // bien
            }
        }
    }

    @Test
    fun lasComillasDelShell() {
        assertEquals("'a b'", AdbConnection.quote("a b"))
        assertEquals("'it'\\''s'", AdbConnection.quote("it's"))
    }
}
