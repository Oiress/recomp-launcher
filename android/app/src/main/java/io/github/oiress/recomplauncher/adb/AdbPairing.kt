package io.github.oiress.recomplauncher.adb

import java.io.DataInputStream
import java.io.IOException
import java.net.InetSocketAddress
import java.net.Socket
import javax.net.ssl.SSLSocket

/**
 * Empareja el launcher con la depuración inalámbrica del propio móvil, como «adb pair»: TLS 1.3 con su
 * certificado, la clave que exporta esa conexión y el código que enseña Android (ver AdbPairingProtocol).
 * [exporter] saca de la conexión TLS los 64 bytes con la etiqueta de AOSP (en Android, SSLSockets).
 */
object AdbPairing {

    fun pair(host: String, port: Int, code: String, key: AdbKey, name: String, exporter: (SSLSocket, String, Int) -> ByteArray) {
        val digits = code.filter { it.isDigit() }
        if (digits.length != 6) throw AdbWrongCodeException()
        val raw = Socket()
        raw.connect(InetSocketAddress(host, port), 10_000)
        raw.tcpNoDelay = true
        raw.soTimeout = 20_000
        raw.use {
            val tls = key.sslContext.socketFactory.createSocket(raw, host, port, true) as SSLSocket
            tls.use { s ->
                s.startHandshake()
                val exported = exporter(s, AdbPairingProtocol.EXPORT_LABEL, AdbPairingProtocol.EXPORT_SIZE)
                if (exported.size != AdbPairingProtocol.EXPORT_SIZE) throw IOException("No se ha podido preparar el emparejamiento.")
                val info = AdbPairingProtocol.peerInfo(AdbPairingProtocol.PEER_RSA_PUB_KEY, key.adbPublicKey(name))
                AdbPairingProtocol(true, digits.toByteArray(Charsets.US_ASCII) + exported, info)
                    .run(DataInputStream(s.inputStream), s.outputStream)
            }
        }
    }
}
