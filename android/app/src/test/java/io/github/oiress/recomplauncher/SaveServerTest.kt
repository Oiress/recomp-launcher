package io.github.oiress.recomplauncher

import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.File
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.util.zip.ZipFile
import kotlin.concurrent.thread

/** El servicio de partidas de Android/data: la comprobación en los dos sentidos y lo que deja hacer. */
class SaveServerTest {

    @get:Rule
    val tmp = TemporaryFolder()

    private lateinit var root: File
    private lateinit var launcherDir: File
    private lateinit var server: ServerSocket
    private var stopped = false

    private fun write(f: File, text: String): File {
        f.parentFile?.mkdirs()
        f.writeText(text)
        return f
    }

    @Before
    fun start() {
        root = tmp.newFolder("storage")
        launcherDir = File(root, "Android/data/io.github.oiress.recomplauncher/files").apply { mkdirs() }
        write(File(root, "Android/data/com.example.game/files/saves/slot1.sav"), "uno")
        write(File(root, "Android/data/com.example.game/files/saves/sub/slot2.sav"), "dos")
        write(File(root, "Android/data/com.example.game/cache/x.bin"), "caché")
        write(File(root, "Android/obb/com.example.game/main.obb"), "obb")
        write(File(root, "Juego/partida.sav"), "compartida")
        server = ServerSocket()
        server.bind(InetSocketAddress(InetAddress.getByName("127.0.0.1"), 0))
        val cfg = SaveServer.Config(server.localPort, launcherDir, root, tmp.newFolder("tmp"), "9.9.9", onStop = { stopped = true })
        thread(isDaemon = true) { SaveServer.serve(server, cfg) }
    }

    @After
    fun end() {
        server.close()
    }

    private fun client() = SaveServer.Client(server.localPort, launcherDir).open()

    @Test
    fun elLauncherSeConectaYLosFicherosDeLaComprobacionDesaparecen() {
        client().use { c ->
            assertEquals("9.9.9", c.version)
            c.ping()
        }
        assertTrue(launcherDir.listFiles()!!.none { it.name.startsWith(".rl-") })
    }

    @Test
    fun otraAppNoPuedeUsarlo() {
        // Sin poder escribir en la carpeta del launcher, el reto no se cumple y el servicio cuelga.
        val other = tmp.newFolder("otra-app")
        try {
            SaveServer.Client(server.localPort, other).open()
            fail("Debería rechazarla")
        } catch (e: IOException) {
            // bien
        }
        // Y el servicio sigue atendiendo al launcher.
        client().use { it.ping() }
    }

    @Test
    fun unServicioFalsoNoEngañaAlLauncher() {
        // Algo que escucha en otro puerto y contesta sin poder leer la carpeta del launcher.
        val fake = ServerSocket()
        fake.bind(InetSocketAddress(InetAddress.getByName("127.0.0.1"), 0))
        thread(isDaemon = true) {
            fake.accept().use { s ->
                val o = DataOutputStream(s.getOutputStream())
                val i = DataInputStream(s.getInputStream())
                SaveServer.send(o, JSONObject().put("challenge", "0".repeat(32)))
                SaveServer.receive(i)
                SaveServer.send(o, JSONObject().put("ok", true).put("proof", "lo-que-sea"))
            }
        }
        try {
            SaveServer.Client(fake.localPort, launcherDir).open()
            fail("Debería rechazarlo")
        } catch (e: SaveServer.NotOurServiceException) {
            // bien
        } finally {
            fake.close()
        }
    }

    @Test
    fun leeCopiaYRestauraLaCarpetaFilesDeUnJuego() {
        client().use { c ->
            val scan = c.scan("{data}/saves", "com.example.game", "auto")
            assertEquals("dir", scan.getString("kind"))
            val files = scan.getJSONArray("files")
            val rels = (0 until files.length()).map { files.getJSONObject(it).getString("rel") }.sorted()
            assertEquals(listOf("slot1.sav", "sub/slot2.sav"), rels)

            val list = JSONArray()
            for (i in 0 until files.length()) {
                val f = files.getJSONObject(i)
                list.put(JSONObject().put("path", f.getString("path")).put("zip", "e0/" + f.getString("rel")))
            }
            val zip = File(tmp.root, "copia.zip")
            c.zip("{\"format\":1}", list, zip)
            ZipFile(zip).use { z ->
                assertEquals(setOf("meta.json", "e0/slot1.sav", "e0/sub/slot2.sav"), z.entries().asSequence().map { it.name }.toSet())
            }

            // Se cambia la partida y se vuelve a la copia.
            write(File(root, "Android/data/com.example.game/files/saves/slot1.sav"), "cambiada")
            write(File(root, "Android/data/com.example.game/files/saves/nueva.sav"), "sobra")
            val targets = JSONArray().put(JSONObject().put("index", 0).put("path", "{data}/saves").put("pkg", "com.example.game").put("kind", "dir"))
            assertEquals(2, c.restore(zip, targets))
            val saves = File(root, "Android/data/com.example.game/files/saves")
            assertEquals("uno", File(saves, "slot1.sav").readText())
            assertEquals("dos", File(saves, "sub/slot2.sav").readText())
            assertFalse(File(saves, "nueva.sav").exists())
        }
    }

    @Test
    fun soloLaCarpetaFilesYNuncaObb() {
        client().use { c ->
            for ((path, pkg) in listOf(
                "{data}/../cache" to "com.example.game",
                "{storage}/Android/data/com.example.game/cache" to null,
                "{storage}/Android/obb/com.example.game" to null,
                "{data}/saves" to "../com.example.game",
                "{data}/saves" to null,
                "/storage/emulated/0/x" to null
            )) {
                try {
                    c.scan(path, pkg, "auto")
                    fail("Debería rechazar $path ($pkg)")
                } catch (e: IOException) {
                    // bien: el servicio contesta con un error y sigue
                }
            }
            // Una copia no puede llevarse nada de fuera.
            val obb = File(root, "Android/obb/com.example.game/main.obb").path
            try {
                c.zip("{}", JSONArray().put(JSONObject().put("path", obb).put("zip", "e0/main.obb")), File(tmp.root, "x.zip"))
                fail("Debería rechazar el obb")
            } catch (e: IOException) {
                // bien
            }
            // El almacenamiento compartido sigue valiendo.
            assertEquals(1, c.scan("{storage}/Juego/partida.sav", null, "auto").getJSONArray("files").length())
        }
    }

    @Test
    fun parar() {
        client().use { it.stop() }
        assertTrue(stopped)
    }
}
