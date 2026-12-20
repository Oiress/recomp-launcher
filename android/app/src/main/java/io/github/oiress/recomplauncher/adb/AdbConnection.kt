package io.github.oiress.recomplauncher.adb

import java.io.ByteArrayOutputStream
import java.io.Closeable
import java.io.DataInputStream
import java.io.IOException
import java.io.OutputStream
import java.net.InetSocketAddress
import java.net.Socket
import java.nio.ByteBuffer
import java.nio.ByteOrder
import javax.net.ssl.SSLException
import javax.net.ssl.SSLSocket

/** El móvil no reconoce la clave del launcher: hay que emparejar otra vez (o se quitó de «Dispositivos vinculados»). */
class AdbNotPairedException : IOException("La depuración inalámbrica no reconoce al launcher: vuelve a emparejarlo.")

/**
 * Una conexión con la depuración inalámbrica del propio móvil (adbd), como la de adb en el PC: CNXN, STLS y
 * TLS 1.3 con la clave del launcher, que el móvil comprueba contra las emparejadas. Basado en el AdbClient
 * de Shizuku (RikkaApps/Shizuku, Apache 2.0) y en el protocolo de AOSP (packages/modules/adb/protocol.txt).
 *
 * Solo sirve para lanzar el servicio de partidas ([shell]); el launcher no ofrece una consola.
 */
class AdbConnection(private val host: String, private val port: Int, private val key: AdbKey) : Closeable {

    private val socket = Socket()
    private var tls: SSLSocket? = null
    private lateinit var input: DataInputStream
    private lateinit var output: OutputStream
    private var maxData = MAX_DATA
    private var nextLocalId = 1

    fun connect(timeoutMs: Int = 10_000) {
        socket.connect(InetSocketAddress(host, port), timeoutMs)
        socket.tcpNoDelay = true
        socket.soTimeout = 20_000
        // Sin búfer: lo que llegue tras STLS es ya de TLS y no se puede leer de más.
        input = DataInputStream(socket.getInputStream())
        output = socket.getOutputStream()
        write(A_CNXN, VERSION, MAX_DATA, "host::\u0000".toByteArray())
        var m = read()
        if (m.command == A_STLS) {
            write(A_STLS, STLS_VERSION, 0, null)
            val s = key.sslContext.socketFactory.createSocket(socket, host, port, true) as SSLSocket
            try {
                s.startHandshake()
                tls = s
                input = DataInputStream(s.inputStream.buffered())
                output = s.outputStream
                m = read()
            } catch (e: SSLException) {
                // adbd cierra la conexión si la clave no está entre las emparejadas.
                throw AdbNotPairedException()
            } catch (e: IOException) {
                throw AdbNotPairedException()
            }
        } else if (m.command == A_AUTH) {
            // Sin TLS es la depuración por USB o «adb tcpip»: pediría permiso en la pantalla. No se usa.
            throw IOException("Esa no es la depuración inalámbrica.")
        }
        if (m.command != A_CNXN) throw IOException("La depuración inalámbrica no ha contestado como se esperaba.")
        maxData = minOf(MAX_DATA, maxOf(4096, m.arg1))
    }

    /** Ejecuta una orden y devuelve lo que escribe (salida y errores juntos, como «adb shell» sin protocolo v2). */
    fun shell(command: String, limit: Int = 64 * 1024): String {
        val local = nextLocalId++
        write(A_OPEN, local, 0, "shell:$command\u0000".toByteArray())
        val out = ByteArrayOutputStream()
        var remote = 0
        while (true) {
            val m = read()
            if (m.arg1 != local) continue
            when (m.command) {
                A_OKAY -> remote = m.arg0
                A_WRTE -> {
                    remote = m.arg0
                    if (out.size() < limit) out.write(m.data, 0, minOf(m.data.size, limit - out.size()))
                    write(A_OKAY, local, remote, null)
                }
                A_CLSE -> {
                    if (remote != 0) write(A_CLSE, local, remote, null)
                    return out.toString(Charsets.UTF_8.name())
                }
                else -> throw IOException("Respuesta inesperada de la depuración inalámbrica.")
            }
        }
    }

    private class Message(val command: Int, val arg0: Int, val arg1: Int, val data: ByteArray)

    private fun write(command: Int, arg0: Int, arg1: Int, data: ByteArray?) {
        val payload = data ?: ByteArray(0)
        require(payload.size <= maxData)
        var sum = 0
        for (b in payload) sum += b.toInt() and 0xff
        val header = ByteBuffer.allocate(24).order(ByteOrder.LITTLE_ENDIAN)
            .putInt(command).putInt(arg0).putInt(arg1).putInt(payload.size).putInt(sum).putInt(command.inv())
            .array()
        output.write(header + payload)
        output.flush()
    }

    private fun read(): Message {
        val h = ByteArray(24)
        input.readFully(h)
        val b = ByteBuffer.wrap(h).order(ByteOrder.LITTLE_ENDIAN)
        val command = b.int
        val arg0 = b.int
        val arg1 = b.int
        val length = b.int
        b.int // suma de comprobación: con la versión 0x01000001 adbd la manda a 0, y TLS ya protege los datos
        val magic = b.int
        if (magic != command.inv() || length < 0 || length > MAX_DATA) throw IOException("Mensaje de adb no válido.")
        val data = ByteArray(length)
        input.readFully(data)
        return Message(command, arg0, arg1, data)
    }

    override fun close() {
        try {
            tls?.close()
        } catch (_: Throwable) {
        }
        try {
            socket.close()
        } catch (_: Throwable) {
        }
    }

    companion object {
        const val A_CNXN = 0x4e584e43
        const val A_AUTH = 0x48545541
        const val A_OPEN = 0x4e45504f
        const val A_OKAY = 0x59414b4f
        const val A_CLSE = 0x45534c43
        const val A_WRTE = 0x45545257
        const val A_STLS = 0x534c5453
        const val VERSION = 0x01000001
        const val STLS_VERSION = 0x01000000
        const val MAX_DATA = 256 * 1024

        /** Una cadena entre comillas simples para el shell de Android. */
        fun quote(s: String): String = "'" + s.replace("'", "'\\''") + "'"
    }
}
