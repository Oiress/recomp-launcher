package io.github.oiress.recomplauncher

import org.json.JSONArray
import org.json.JSONObject
import java.io.Closeable
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.EOFException
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.security.SecureRandom
import kotlin.concurrent.thread
import kotlin.system.exitProcess

/**
 * El servicio de partidas de Android/data, lo que hace Shizuku pero solo para esto.
 *
 * Android no deja a otras apps entrar en Android/data desde Android 11, pero sí al usuario «shell» de la
 * depuración. El launcher se conecta a su propia depuración inalámbrica (ver adb/) y arranca este programa
 * con `app_process`, desde su propio APK. Sigue hasta que el móvil se reinicia (o se actualiza la app),
 * así que la depuración inalámbrica se puede apagar después.
 *
 * Solo hace lo de SaveFiles (leer, copiar y restaurar partidas) en el almacenamiento compartido y en la
 * carpeta «files» de Android/data de cada juego. Nunca Android/obb, nunca otra cosa, y no ejecuta órdenes.
 *
 * Escucha en 127.0.0.1, donde cualquier app puede llamar, así que cada conexión se comprueba en los dos
 * sentidos con ficheros de la carpeta Android/data del launcher, que ninguna otra app puede leer ni escribir:
 *  - el servicio manda un reto; el launcher lo escribe en «.rl-<id>-c» y el servicio lo lee: es el launcher;
 *  - el launcher deja un secreto en «.rl-<id>-s» y el servicio se lo devuelve: tiene los permisos de shell.
 */
object SaveServer {
    const val PROTOCOL = 1

    /** Lo que escribe al empezar a escuchar. La orden que lo arranca (AdbAccess) espera a leerlo. */
    const val READY = "rl-saves escuchando"
    private const val MAX_JSON = 8 shl 20
    private const val MAX_ZIP = 1L shl 30
    private val ID = Regex("^[0-9a-f]{16}$")
    private val CHALLENGE = Regex("^[0-9a-f]{32}$")
    private val random = SecureRandom()

    class Config(
        val port: Int,
        /** La carpeta Android/data/<launcher>/files, donde están los ficheros de la comprobación. */
        val dir: File,
        /** El almacenamiento compartido (/storage/emulated/0). */
        val root: File,
        /** Carpeta para los zips de paso (/data/local/tmp/…). */
        val tmp: File,
        val version: String,
        /** Al pedir que se pare. */
        val onStop: () -> Unit = { exitProcess(0) }
    )

    /** Lo que arranca app_process: --port, --dir, --root, --tmp, --apk y --version. */
    @JvmStatic
    fun main(args: Array<String>) {
        val o = args.mapNotNull { a ->
            val kv = a.removePrefix("--").split("=", limit = 2)
            if (kv.size == 2) kv[0] to kv[1] else null
        }.toMap()
        val cfg = Config(
            port = o["port"]?.toIntOrNull() ?: error("Falta --port"),
            dir = File(o["dir"] ?: error("Falta --dir")),
            root = File(o["root"] ?: "/storage/emulated/0"),
            tmp = File(o["tmp"] ?: "/data/local/tmp/recomplauncher-saves"),
            version = o["version"] ?: ""
        )
        val server = ServerSocket()
        server.reuseAddress = true
        server.bind(InetSocketAddress(InetAddress.getByName("127.0.0.1"), cfg.port), 4)
        println("$READY en ${cfg.port}")
        // Si la app se actualiza o se desinstala, su APK desaparece: este servicio ya no es el suyo.
        o["apk"]?.let { apk ->
            thread(isDaemon = true, name = "rl-apk") {
                while (true) {
                    Thread.sleep(20_000)
                    if (!File(apk).exists()) exitProcess(0)
                }
            }
        }
        serve(server, cfg)
    }

    /** Atiende las conexiones de una en una. */
    fun serve(server: ServerSocket, cfg: Config) {
        while (!server.isClosed) {
            val s = try {
                server.accept()
            } catch (e: IOException) {
                break
            }
            try {
                handle(s, cfg, server)
            } catch (_: Throwable) {
                // Una conexión rota no para el servicio.
            } finally {
                try {
                    s.close()
                } catch (_: Throwable) {
                }
            }
        }
    }

    private fun handle(s: Socket, cfg: Config, server: ServerSocket) {
        s.soTimeout = 120_000
        val input = DataInputStream(s.getInputStream().buffered())
        val output = DataOutputStream(s.getOutputStream().buffered())
        val challenge = hex(16)
        send(output, JSONObject().put("challenge", challenge).put("protocol", PROTOCOL))
        val hello = receive(input)
        val id = hello.optString("id")
        if (hello.optString("op") != "hello" || !ID.matches(id)) return
        if (readSmall(File(cfg.dir, ".rl-$id-c")) != challenge) return
        val proof = readSmall(File(cfg.dir, ".rl-$id-s")) ?: return
        send(output, JSONObject().put("ok", true).put("proof", proof).put("protocol", PROTOCOL).put("version", cfg.version))
        val saves = SaveFiles(cfg.root, appData = true)
        while (true) {
            val req = try {
                receive(input)
            } catch (e: EOFException) {
                return
            }
            when (req.optString("op")) {
                "ping" -> send(output, JSONObject().put("ok", true))
                "scan" -> reply(output) {
                    SaveFiles.scanJson(
                        saves, req.getString("path"), req.optString("pkg", "").takeIf { it.isNotEmpty() },
                        req.optString("kind", "dir"), req.optString("pattern", "")
                    ).put("ok", true)
                }
                "zip" -> zip(saves, req, output, cfg)
                "restore" -> restore(saves, req, input, output, cfg)
                "stop" -> {
                    send(output, JSONObject().put("ok", true))
                    server.close()
                    cfg.onStop()
                    return
                }
                else -> send(output, fail("Petición desconocida."))
            }
        }
    }

    private fun reply(out: DataOutputStream, run: () -> JSONObject) {
        val r = try {
            run()
        } catch (t: Throwable) {
            fail(t.message ?: t.javaClass.simpleName)
        }
        send(out, r)
    }

    private fun zip(saves: SaveFiles, req: JSONObject, out: DataOutputStream, cfg: Config) {
        cfg.tmp.mkdirs()
        val file = File(cfg.tmp, "copia-${hex(8)}.zip")
        try {
            try {
                val list = req.getJSONArray("files")
                val files = (0 until list.length()).map { i ->
                    val f = list.getJSONObject(i)
                    File(f.getString("path")) to f.getString("zip")
                }
                saves.zip(file, req.getString("meta"), files)
            } catch (t: Throwable) {
                send(out, fail(t.message ?: "No he podido hacer la copia."))
                return
            }
            send(out, JSONObject().put("ok", true).put("size", file.length()))
            file.inputStream().use { it.copyTo(out) }
            out.flush()
        } finally {
            file.delete()
        }
    }

    private fun restore(saves: SaveFiles, req: JSONObject, input: DataInputStream, out: DataOutputStream, cfg: Config) {
        val size = req.optLong("size", -1)
        if (size !in 1..MAX_ZIP) throw IOException("Tamaño de copia no válido.")
        cfg.tmp.mkdirs()
        val file = File(cfg.tmp, "restaurar-${hex(8)}.zip")
        try {
            file.outputStream().use { copyExactly(input, it, size) }
            reply(out) {
                val targets = SaveFiles.targetsFrom(saves, req.getJSONArray("targets"))
                JSONObject().put("ok", true).put("files", saves.restore(file, targets))
            }
        } finally {
            file.delete()
        }
    }

    private fun fail(message: String) = JSONObject().put("ok", false).put("error", message)

    internal fun send(out: DataOutputStream, o: JSONObject) {
        val b = o.toString().toByteArray(Charsets.UTF_8)
        out.writeInt(b.size)
        out.write(b)
        out.flush()
    }

    internal fun receive(input: DataInputStream): JSONObject {
        val n = input.readInt()
        if (n !in 0..MAX_JSON) throw IOException("Mensaje no válido.")
        val b = ByteArray(n)
        input.readFully(b)
        return JSONObject(String(b, Charsets.UTF_8))
    }

    internal fun copyExactly(input: InputStream, out: OutputStream, size: Long) {
        val buf = ByteArray(64 * 1024)
        var left = size
        while (left > 0) {
            val n = input.read(buf, 0, minOf(buf.size.toLong(), left).toInt())
            if (n < 0) throw EOFException()
            out.write(buf, 0, n)
            left -= n
        }
    }

    private fun readSmall(f: File): String? = try {
        if (f.isFile && f.length() in 1..256) f.readText().trim() else null
    } catch (_: Throwable) {
        null
    }

    internal fun hex(bytes: Int): String = ByteArray(bytes).also { random.nextBytes(it) }.joinToString("") { "%02x".format(it) }

    /** El servicio no es el del launcher (o no contesta como él). */
    class NotOurServiceException : IOException("El servicio de partidas no es el del launcher.")

    /**
     * Una conexión del launcher con el servicio. [dir] es su carpeta Android/data/…/files, donde deja los
     * ficheros de la comprobación (y los borra enseguida).
     */
    class Client(private val port: Int, private val dir: File) : Closeable {
        private val socket = Socket()
        private lateinit var input: DataInputStream
        private lateinit var output: DataOutputStream
        var version: String = ""
            private set

        fun open(timeoutMs: Int = 3000): Client {
            val id = hex(8)
            val secret = hex(16)
            val sFile = File(dir, ".rl-$id-s")
            val cFile = File(dir, ".rl-$id-c")
            dir.mkdirs()
            try {
                sFile.writeText(secret)
                socket.connect(InetSocketAddress(InetAddress.getByName("127.0.0.1"), port), timeoutMs)
                socket.soTimeout = 120_000
                input = DataInputStream(socket.getInputStream().buffered())
                output = DataOutputStream(socket.getOutputStream().buffered())
                val first = receive(input)
                val challenge = first.optString("challenge")
                if (!CHALLENGE.matches(challenge)) throw NotOurServiceException()
                cFile.writeText(challenge)
                send(output, JSONObject().put("op", "hello").put("id", id))
                val r = receive(input)
                if (!r.optBoolean("ok") || r.optString("proof") != secret) throw NotOurServiceException()
                version = r.optString("version")
                return this
            } catch (e: Throwable) {
                close()
                throw e
            } finally {
                sFile.delete()
                cFile.delete()
            }
        }

        private fun check(r: JSONObject): JSONObject {
            if (!r.optBoolean("ok")) throw IOException(r.optString("error", "El servicio de partidas no ha podido."))
            return r
        }

        fun ping() {
            send(output, JSONObject().put("op", "ping"))
            check(receive(input))
        }

        fun scan(spec: String, pkg: String?, kind: String, pattern: String? = null): JSONObject {
            send(output, JSONObject().put("op", "scan").put("path", spec).put("pkg", pkg ?: "").put("kind", kind).put("pattern", pattern ?: ""))
            return check(receive(input))
        }

        /** Hace la copia en el servicio y la deja en [out]. */
        fun zip(meta: String, files: JSONArray, out: File): Long {
            send(output, JSONObject().put("op", "zip").put("meta", meta).put("files", files))
            val r = check(receive(input))
            val size = r.getLong("size")
            if (size !in 0..MAX_ZIP) throw IOException("Copia no válida.")
            out.parentFile?.mkdirs()
            val tmp = File(out.path + ".tmp")
            try {
                tmp.outputStream().use { copyExactly(input, it, size) }
                if (out.exists()) out.delete()
                if (!tmp.renameTo(out)) throw IOException("No he podido guardar la copia.")
            } finally {
                tmp.delete()
            }
            return size
        }

        /** Restaura [zip] en los destinos (como los de saveRestore). Devuelve cuántos ficheros escribió. */
        fun restore(zip: File, targets: JSONArray): Int {
            send(output, JSONObject().put("op", "restore").put("targets", targets).put("size", zip.length()))
            zip.inputStream().use { it.copyTo(output) }
            output.flush()
            return check(receive(input)).getInt("files")
        }

        fun stop() {
            send(output, JSONObject().put("op", "stop"))
            try {
                receive(input)
            } catch (_: IOException) {
            }
        }

        override fun close() {
            try {
                socket.close()
            } catch (_: Throwable) {
            }
        }
    }
}
