package io.github.oiress.recomplauncher.adb

import java.io.DataInputStream
import java.io.IOException
import java.io.OutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/*
 * El protocolo de emparejamiento de la depuración inalámbrica, el de AOSP (packages/modules/adb,
 * pairing_connection y pairing_auth, licencia Apache 2.0), como lo implementa Shizuku (RikkaApps/Shizuku,
 * licencia Apache 2.0). Va dentro de una conexión TLS 1.3 ya abierta:
 *  1. cada lado manda su mensaje SPAKE2 y lee el del otro;
 *  2. con la clave compartida (HKDF-SHA256 → AES-128-GCM) cada lado manda cifrada su PeerInfo: el
 *     cliente, su clave pública de adb; el móvil, su identificador.
 * Si el código no es el bueno, lo del otro lado no se descifra.
 */

/** El código de emparejamiento no era el que enseña el móvil. */
class AdbWrongCodeException : IOException("El código de emparejamiento no es el que enseña el móvil.")

class AdbPairingProtocol(
    private val client: Boolean,
    password: ByteArray,
    private val peerInfo: ByteArray,
    random: ByteArray? = null
) {
    private val spake = if (random == null) Spake2(client, myName(), theirName(), password)
    else Spake2(client, myName(), theirName(), password, random)

    private fun myName() = if (client) CLIENT_NAME else SERVER_NAME
    private fun theirName() = if (client) SERVER_NAME else CLIENT_NAME

    init {
        require(peerInfo.size == PEER_INFO_SIZE)
    }

    /** Hace el intercambio y devuelve la PeerInfo del otro lado (8192 bytes). */
    fun run(input: DataInputStream, output: OutputStream): ByteArray {
        writePacket(output, TYPE_SPAKE2, spake.message)
        val theirMsg = readPacket(input, TYPE_SPAKE2)
        val key = try {
            hkdf(spake.finish(theirMsg), INFO, 16)
        } catch (e: IllegalArgumentException) {
            throw AdbWrongCodeException()
        }
        writePacket(output, TYPE_PEER_INFO, seal(key, 0, peerInfo))
        val sealed = readPacket(input, TYPE_PEER_INFO)
        val theirs = try {
            open(key, 0, sealed)
        } catch (e: AEADBadTagException) {
            throw AdbWrongCodeException()
        }
        if (theirs.size != PEER_INFO_SIZE) throw IOException("Respuesta de emparejamiento no válida.")
        return theirs
    }

    private fun writePacket(out: OutputStream, type: Int, payload: ByteArray) {
        val header = ByteBuffer.allocate(HEADER_SIZE).order(ByteOrder.BIG_ENDIAN)
            .put(VERSION.toByte()).put(type.toByte()).putInt(payload.size).array()
        out.write(header)
        out.write(payload)
        out.flush()
    }

    private fun readPacket(input: DataInputStream, type: Int): ByteArray {
        val header = ByteArray(HEADER_SIZE)
        input.readFully(header)
        val b = ByteBuffer.wrap(header).order(ByteOrder.BIG_ENDIAN)
        val version = b.get().toInt()
        val got = b.get().toInt()
        val size = b.int
        if (version != VERSION || got != type || size <= 0 || size > MAX_PAYLOAD) throw IOException("Respuesta de emparejamiento no válida.")
        return ByteArray(size).also { input.readFully(it) }
    }

    companion object {
        const val PEER_INFO_SIZE = 8192
        /** Tipos de PeerInfo (pairing_connection.h): la clave pública del cliente y el id del móvil. */
        const val PEER_RSA_PUB_KEY = 0
        const val PEER_DEVICE_GUID = 1
        private const val VERSION = 1
        private const val TYPE_SPAKE2 = 0
        private const val TYPE_PEER_INFO = 1
        private const val HEADER_SIZE = 6
        private const val MAX_PAYLOAD = PEER_INFO_SIZE * 2

        // Con el 0 del final: AOSP pasa sizeof() de estas cadenas de C.
        private val CLIENT_NAME = "adb pair client\u0000".toByteArray(Charsets.US_ASCII)
        private val SERVER_NAME = "adb pair server\u0000".toByteArray(Charsets.US_ASCII)
        private val INFO = "adb pairing_auth aes-128-gcm key".toByteArray(Charsets.US_ASCII)

        /** La etiqueta con que se exporta la clave de la conexión TLS (10 bytes: con el 0 del final). */
        const val EXPORT_LABEL = "adb-label\u0000"
        const val EXPORT_SIZE = 64

        /** Una PeerInfo: su tipo y sus datos (la clave pública de adb, terminada en 0), hasta 8192 bytes. */
        fun peerInfo(type: Int, data: ByteArray): ByteArray {
            require(data.size < PEER_INFO_SIZE)
            val out = ByteArray(PEER_INFO_SIZE)
            out[0] = type.toByte()
            data.copyInto(out, 1)
            return out
        }

        /** Lo que trae una PeerInfo, sin los ceros del final. */
        fun peerData(info: ByteArray): ByteArray {
            var end = info.size
            while (end > 1 && info[end - 1].toInt() == 0) end--
            return info.copyOfRange(1, end)
        }

        internal fun hkdf(ikm: ByteArray, info: ByteArray, size: Int): ByteArray {
            // Sin sal: HMAC con una clave vacía es lo mismo que con 32 ceros.
            val mac = Mac.getInstance("HmacSHA256")
            mac.init(SecretKeySpec(ByteArray(32), "HmacSHA256"))
            val prk = mac.doFinal(ikm)
            mac.init(SecretKeySpec(prk, "HmacSHA256"))
            mac.update(info)
            mac.update(1.toByte())
            return mac.doFinal().copyOf(size)
        }

        private fun nonce(sequence: Long): GCMParameterSpec {
            val n = ByteArray(12)
            for (i in 0 until 8) n[i] = (sequence ushr (8 * i)).toByte()
            return GCMParameterSpec(128, n)
        }

        internal fun seal(key: ByteArray, sequence: Long, data: ByteArray): ByteArray {
            val c = Cipher.getInstance("AES/GCM/NoPadding")
            c.init(Cipher.ENCRYPT_MODE, SecretKeySpec(key, "AES"), nonce(sequence))
            return c.doFinal(data)
        }

        internal fun open(key: ByteArray, sequence: Long, data: ByteArray): ByteArray {
            val c = Cipher.getInstance("AES/GCM/NoPadding")
            c.init(Cipher.DECRYPT_MODE, SecretKeySpec(key, "AES"), nonce(sequence))
            return c.doFinal(data)
        }
    }
}
