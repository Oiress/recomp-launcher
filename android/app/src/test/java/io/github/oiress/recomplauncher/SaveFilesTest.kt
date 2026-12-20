package io.github.oiress.recomplauncher

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.util.zip.ZipFile

/** Las copias de partidas del móvil: las mismas reglas y el mismo zip que el launcher de PC. */
class SaveFilesTest {

    @get:Rule
    val tmp = TemporaryFolder()

    private fun storage(): File = tmp.newFolder("storage")

    private fun write(f: File, text: String): File {
        f.parentFile?.mkdirs()
        f.writeText(text)
        return f
    }

    @Test
    fun soloRutasDelAlmacenamientoCompartido() {
        val root = storage()
        val s = SaveFiles(root)
        assertEquals(File(root, "SOH/Save").canonicalPath, s.resolve("{storage}/SOH/Save").path)
        for (bad in listOf("{data}/saves", "{storage}/../x", "{storage}/SOH/../../x", "{storage}/", "/sdcard/SOH", "{storage}/Android/data/com.x/files", "{storage}/android/OBB/x")) {
            try {
                s.resolve(bad)
                fail("Debería rechazar $bad")
            } catch (e: IllegalArgumentException) {
                // bien
            }
        }
        // Android/media sí es compartido.
        s.resolve("{storage}/Android/media/com.sega.sonicunr/save")
    }

    @Test
    fun cuentaLosFicherosComoElPC() {
        val root = storage()
        val s = SaveFiles(root)
        val dir = File(root, "SOH/Save")
        write(File(dir, "file1.sav"), "a")
        write(File(dir, "sub/file2.sav"), "bb")
        write(File(dir, "Cache/x.bin"), "cache: no va")
        write(File(dir, "sub/cache/y.bin"), "tampoco")
        val items = s.scan(dir, "dir").map { it.rel }.sorted()
        assertEquals(listOf("file1.sav", "sub/file2.sav"), items)

        write(File(root, "Banjo/banjo-kazooie.bin"), "eeprom")
        assertEquals(listOf("banjo-kazooie.bin"), s.scan(File(root, "Banjo/banjo-kazooie.bin"), "file").map { it.rel })
        assertEquals(emptyList<String>(), s.scan(File(root, "Banjo/no-existe.bin"), "file").map { it.rel })
        assertEquals(emptyList<String>(), s.scan(File(root, "no-existe"), "dir").map { it.rel })
        // glob: solo los ficheros de esa carpeta, sin entrar en las de dentro.
        assertEquals(listOf("file1.sav"), s.scan(dir, "glob").map { it.rel })
    }

    @Test
    fun laCopiaDelMovilSeLeeYSeRestaura() {
        val root = storage()
        val s = SaveFiles(root)
        val dir = File(root, "SOH/Save")
        val a = write(File(dir, "file1.sav"), "partida 1")
        val b = write(File(dir, "sub/file2.sav"), "partida 2")
        val out = File(tmp.root, "out/soh.zip")
        val meta = """{"format":1,"gameId":"soh","entries":[{"index":0,"spec":"{storage}/SOH/Save","kind":"dir"}]}"""
        s.zip(out, meta, listOf(a to "e0/file1.sav", b to "e0/sub/file2.sav"))
        assertTrue(out.isFile)
        assertEquals(meta, SaveFiles.readMeta(out))
        ZipFile(out).use { z -> assertEquals(listOf("meta.json", "e0/file1.sav", "e0/sub/file2.sav"), z.entries().toList().map { it.name }) }
        // Se deja en build/ para comprobar con Node que el launcher de PC la lee igual (yauzl).
        out.copyTo(File("build/test-saves/android-snapshot.zip"), overwrite = true)

        // Restaurar vacía la carpeta antes (menos la caché) y no deja nada a medias.
        write(File(dir, "vieja.sav"), "se va")
        write(File(dir, "cache/shader.bin"), "se queda")
        a.writeText("cambiada")
        val n = s.restore(out, listOf(SaveFiles.Target(0, s.resolve("{storage}/SOH/Save"), "dir", null, emptyList())))
        assertEquals(2, n)
        assertEquals("partida 1", a.readText())
        assertEquals("partida 2", b.readText())
        assertFalse(File(dir, "vieja.sav").exists())
        assertTrue(File(dir, "cache/shader.bin").exists())
        assertTrue(dir.walk().none { it.name.endsWith(".rltmp") })
    }

    @Test
    fun unaEntradaVaciaNoVaciaSuCarpeta() {
        val root = storage()
        val s = SaveFiles(root)
        val save = write(File(root, "Recompia/save/partida.bin"), "del otro equipo")
        val zip = File(tmp.root, "otra.zip")
        val meta = """{"format":1,"gameId":"recompia","entries":[{"index":0,"spec":"save","kind":"dir"},{"index":1,"spec":"coop-saves","kind":"dir"}]}"""
        s.zip(zip, meta, listOf(save to "e0/partida.bin"))
        save.writeText("vieja")
        val coop = write(File(root, "Recompia/coop-saves/g1/coop.json"), "solo de este equipo")
        val n = s.restore(
            zip,
            listOf(
                SaveFiles.Target(0, s.resolve("{storage}/Recompia/save"), "dir", null, emptyList()),
                SaveFiles.Target(1, s.resolve("{storage}/Recompia/coop-saves"), "dir", null, emptyList())
            )
        )
        assertEquals(1, n)
        assertEquals("del otro equipo", save.readText())
        // La copia no trae nada de la entrada 1: lo que haya aquí se queda.
        assertEquals("solo de este equipo", coop.readText())
    }

    @Test
    fun noMeteFicherosDeFueraEnLaCopia() {
        val root = storage()
        val s = SaveFiles(root)
        val fuera = write(File(tmp.root, "privado/token.txt"), "secreto")
        try {
            s.zip(File(tmp.root, "x.zip"), "{}", listOf(fuera to "e0/token.txt"))
            fail("No debería copiar ficheros de fuera del almacenamiento compartido")
        } catch (e: IllegalArgumentException) {
            // bien
        }
        val dentro = write(File(root, "SOH/Save/a.sav"), "a")
        for (name in listOf("../a.sav", "e0/../../a.sav", "meta.json", "e0/")) {
            try {
                s.zip(File(tmp.root, "y.zip"), "{}", listOf(dentro to name))
                fail("Nombre aceptado: $name")
            } catch (e: IllegalArgumentException) {
                // bien
            }
        }
    }

    @Test
    fun restauraUnaCopiaHechaEnElPC() {
        val root = storage()
        val s = SaveFiles(root)
        val zip = File(tmp.root, "pc.zip")
        javaClass.classLoader!!.getResourceAsStream("pc-snapshot.zip")!!.use { input -> zip.outputStream().use { input.copyTo(it) } }
        val meta = SaveFiles.readMeta(zip)
        assertTrue(meta.contains("\"gameId\": \"soh\""))
        val otra = write(File(root, "SOH/otra.bin"), "mía")
        // El PC trae las entradas 0 y 2 (meta.json); la 1 no se pasa y no se toca.
        val n = s.restore(
            zip,
            listOf(
                SaveFiles.Target(0, s.resolve("{storage}/SOH/Save"), "dir", null, emptyList()),
                SaveFiles.Target(2, s.resolve("{storage}/SOH/soh.cfg"), "file", null, emptyList())
            )
        )
        assertEquals(4, n)
        assertEquals("partida del PC 1", File(root, "SOH/Save/file1.sav").readText())
        assertEquals("partida del PC 2", File(root, "SOH/Save/sub/file2.sav").readText())
        assertEquals("desde stream", File(root, "SOH/Save/stream.sav").readText())
        // Un fichero de la copia va donde está en el móvil, aunque en el PC se llame de otra forma.
        assertEquals("ajuste del PC", File(root, "SOH/soh.cfg").readText())
        assertEquals("mía", otra.readText())
    }

    @Test
    fun unaCopiaConRutasMaliciosasNoSaleDeSuCarpeta() {
        val root = storage()
        val s = SaveFiles(root)
        val zip = File(tmp.root, "malo.zip")
        java.util.zip.ZipOutputStream(zip.outputStream()).use { z ->
            for ((name, text) in listOf("meta.json" to "{}", "e0/../../fuera.txt" to "x", "e0/ok.sav" to "ok")) {
                z.putNextEntry(java.util.zip.ZipEntry(name))
                z.write(text.toByteArray())
                z.closeEntry()
            }
        }
        val n = s.restore(zip, listOf(SaveFiles.Target(0, s.resolve("{storage}/Juego/saves"), "dir", null, emptyList())))
        assertEquals(1, n)
        assertEquals("ok", File(root, "Juego/saves/ok.sav").readText())
        assertFalse(File(root, "fuera.txt").exists())
        assertFalse(File(root, "Juego/fuera.txt").exists())
    }

    @Test
    fun globYExclusiones() {
        val root = storage()
        val s = SaveFiles(root)
        val dir = File(root, "Zelda")
        write(File(dir, "a.json"), "vieja a")
        write(File(dir, "b.JSON"), "vieja b")
        write(File(dir, "notas.txt"), "se queda")
        val zip = File(tmp.root, "g.zip")
        val src = write(File(root, "src/a.json"), "nueva a")
        s.zip(zip, "{}", listOf(src to "e1/a.json"))
        val n = s.restore(zip, listOf(SaveFiles.Target(1, s.resolve("{storage}/Zelda"), "glob", Regex("^.*\\.json$", RegexOption.IGNORE_CASE), emptyList())))
        assertEquals(1, n)
        assertEquals("nueva a", File(dir, "a.json").readText())
        assertFalse(File(dir, "b.JSON").exists())
        assertEquals("se queda", File(dir, "notas.txt").readText())

        // Lo excluido ni se borra ni se pisa.
        val saves = File(root, "Juego2/saves")
        write(File(saves, "logs/hoy.log"), "log")
        write(File(saves, "slot1.sav"), "vieja")
        val zip2 = File(tmp.root, "x.zip")
        val nueva = write(File(root, "src/slot1.sav"), "nueva")
        val log = write(File(root, "src/hoy.log"), "log de la copia")
        s.zip(zip2, "{}", listOf(nueva to "e0/slot1.sav", log to "e0/logs/hoy.log"))
        s.restore(zip2, listOf(SaveFiles.Target(0, s.resolve("{storage}/Juego2/saves"), "dir", null, listOf(Regex("(^|/)logs(/|$)", RegexOption.IGNORE_CASE)))))
        assertEquals("nueva", File(saves, "slot1.sav").readText())
        assertEquals("log", File(saves, "logs/hoy.log").readText())
    }

    @Test
    fun matchLlevaFicherosYCarpetasQueCasan() {
        val root = storage()
        val s = SaveFiles(root, appData = true)
        val files = File(root, "Android/data/org.wwhdrecomp.wwhd/files")
        write(File(files, "save-randomizer-abc/slot0"), "aleatoria 0")
        write(File(files, "save-randomizer-abc/sub/slot1"), "aleatoria 1")
        write(File(files, "save-randomizer-def.bak"), "fichero que casa")
        write(File(files, "save/slot0"), "normal")
        write(File(files, "config/x.ini"), "ajustes")
        val re = Regex("^save-randomizer-.*$", RegexOption.IGNORE_CASE)
        val path = s.resolve("{data}", "org.wwhdrecomp.wwhd")
        val items = s.scan(path, "match", re).map { it.rel }.sorted()
        assertEquals(listOf("save-randomizer-abc/slot0", "save-randomizer-abc/sub/slot1", "save-randomizer-def.bak"), items)

        // Al restaurar se cambia solo lo que casa, y lo que no casa del zip no se escribe.
        val zip = File(tmp.root, "m.zip")
        val a = write(File(root, "src/slot0"), "copia 0")
        val b = write(File(root, "src/otra"), "no casa")
        s.zip(zip, "{}", listOf(a to "e1/save-randomizer-zzz/slot0", b to "e1/save/slot0"))
        val n = s.restore(zip, listOf(SaveFiles.Target(1, path, "match", re, emptyList())))
        assertEquals(1, n)
        assertEquals("copia 0", File(files, "save-randomizer-zzz/slot0").readText())
        assertFalse(File(files, "save-randomizer-abc").exists())
        assertFalse(File(files, "save-randomizer-def.bak").exists())
        assertEquals("normal", File(files, "save/slot0").readText())
        assertEquals("ajustes", File(files, "config/x.ini").readText())
    }

    @Test
    fun androidDataSoloConElServicioYSoloSuCarpetaFiles() {
        val root = storage()
        write(File(root, "Android/data/com.example.game/files/s.sav"), "x")
        try {
            SaveFiles(root).resolve("{data}/s.sav", "com.example.game")
            fail("Sin appData no se entra en Android/data")
        } catch (e: IllegalArgumentException) {
            // bien
        }
        val s = SaveFiles(root, appData = true)
        assertEquals(1, s.scan(s.resolve("{data}/s.sav", "com.example.game"), "auto").size)
        for (bad in listOf("{storage}/Android/data/com.example.game/cache", "{storage}/Android/data", "{storage}/Android/obb/com.example.game", "{data}/../cache")) {
            try {
                s.resolve(bad, "com.example.game")
                fail("Debería rechazar $bad")
            } catch (e: IllegalArgumentException) {
                // bien
            }
        }
        // La carpeta files de otro juego, por su ruta de verdad, sí (la usa la copia con rutas absolutas).
        s.inside(File(root, "Android/data/com.example.game/files/s.sav"))
    }
}
