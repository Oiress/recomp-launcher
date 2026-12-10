package io.github.oiress.recomplauncher

import java.io.File
import java.io.IOException
import java.nio.file.Files
import java.security.MessageDigest
import java.util.zip.ZipEntry
import java.util.zip.ZipFile
import java.util.zip.ZipOutputStream

/**
 * Partidas de otros juegos en el almacenamiento compartido, para la nube del launcher.
 *
 * Las copias son las mismas que hace el launcher de PC (src/main/saves.ts): un zip con meta.json y
 * una carpeta por entrada de las `saves` del juego de PC (e0/, e1/…), con sus mismas reglas: las
 * carpetas «cache» y los ficheros de más de 64 MiB no van, y los enlaces simbólicos no se siguen.
 *
 * Solo toca rutas dentro de [root] (el almacenamiento compartido, /storage/emulated/0), nunca en
 * Android/data ni en Android/obb, que son de otras apps.
 */
class SaveFiles(root: File) {

    private val base: File = root.canonicalFile

    data class Item(val rel: String, val file: File, val size: Long)

    data class Target(val index: Int, val path: File, val kind: String, val pattern: Regex?, val exclude: List<Regex>)

    /** Una ruta «{storage}/…» del catálogo, ya dentro del almacenamiento compartido. */
    fun resolve(spec: String): File {
        require(spec.startsWith("{storage}/")) { "Solo se comparten partidas del almacenamiento compartido." }
        val rel = spec.removePrefix("{storage}/").trimEnd('/')
        require(rel.isNotEmpty() && rel.split('/').none { it == ".." || it == "." || it.isEmpty() }) { "Ruta de partidas no válida." }
        return inside(File(base, rel))
    }

    /** La ruta, si está dentro del almacenamiento compartido y no es de las carpetas privadas de otras apps. */
    fun inside(f: File): File {
        val c = f.canonicalFile
        require(c.path.startsWith(base.path + File.separator)) { "Esa ruta no es del almacenamiento compartido." }
        val rel = c.path.substring(base.path.length + 1).replace(File.separatorChar, '/').lowercase()
        val private = listOf("android/data", "android/obb").any { rel == it || rel.startsWith("$it/") }
        require(!private) { "Las carpetas privadas de otras apps no se tocan." }
        return c
    }

    /** Los ficheros de una entrada, contados como en el PC. Para `glob`, [path] es la carpeta (el patrón lo aplica quien llama). */
    fun scan(path: File, kind: String): List<Item> = when (kind) {
        "dir" -> mutableListOf<Item>().also { walk(path, path, it) }
        "file" -> if (regular(path) && path.length() <= MAX_FILE) listOf(Item(path.name, path, path.length())) else emptyList()
        "glob" -> (path.listFiles() ?: emptyArray()).filter { regular(it) && it.length() <= MAX_FILE }.map { Item(it.name, it, it.length()) }
        else -> throw IllegalArgumentException("Tipo de entrada desconocido: $kind")
    }

    private fun walk(dir: File, top: File, out: MutableList<Item>) {
        for (f in dir.listFiles() ?: return) {
            if (isLink(f)) continue
            if (f.isDirectory) {
                if (!f.name.equals("cache", ignoreCase = true)) walk(f, top, out)
            } else if (f.isFile && f.length() <= MAX_FILE) {
                out.add(Item(f.relativeTo(top).invariantSeparatorsPath, f, f.length()))
            }
        }
    }

    /** Escribe la copia: meta.json y cada fichero con su nombre dentro del zip (e0/…). */
    fun zip(out: File, meta: String, files: List<Pair<File, String>>) {
        out.parentFile?.mkdirs()
        val tmp = File(out.path + ".tmp")
        try {
            ZipOutputStream(tmp.outputStream().buffered()).use { z ->
                z.putNextEntry(ZipEntry("meta.json"))
                z.write(meta.toByteArray(Charsets.UTF_8))
                z.closeEntry()
                for ((src, name) in files) {
                    val f = inside(src)
                    require(ZIP_NAME.matches(name) && name.split('/').none { it == ".." || it == "." || it.isEmpty() }) { "Nombre no válido en la copia: $name" }
                    require(regular(f)) { "No es un fichero: ${f.name}" }
                    z.putNextEntry(ZipEntry(name).apply { time = f.lastModified() })
                    f.inputStream().use { it.copyTo(z) }
                    z.closeEntry()
                }
            }
            if (out.exists()) out.delete()
            if (!tmp.renameTo(out)) throw IOException("No he podido guardar la copia.")
        } finally {
            tmp.delete()
        }
    }

    /**
     * Restaura una copia, como el PC: vacía cada destino que la copia trae (menos las cachés y lo
     * excluido) y escribe sus ficheros. [targets] son solo las entradas que dice traer su meta.json:
     * lo demás no se toca. Devuelve cuántos ficheros escribió.
     */
    fun restore(zip: File, targets: List<Target>): Int {
        val byIndex = targets.associateBy { it.index }
        for (t in byIndex.values) inside(t.path)
        var written = 0
        // El zip se abre antes de vaciar nada: si está roto, no se toca ninguna partida.
        ZipFile(zip).use { z ->
            // Una entrada que llega vacía no se vacía aquí: el otro equipo puede no tenerla (el móvil
            // no tiene las partidas a pantalla partida de Recompia), y eso no quiere decir que se borrasen.
            val filled = z.entries().asSequence().filter { !it.isDirectory }.mapNotNull { ENTRY.find(it.name)?.groupValues?.get(1)?.toInt() }.toSet()
            for (t in byIndex.values) {
                if (t.index !in filled) continue
                when (t.kind) {
                    "dir" -> {
                        t.path.mkdirs()
                        clear(t.path, t.path, t.exclude)
                    }
                    "glob" -> (t.path.listFiles() ?: emptyArray())
                        .filter { regular(it) && t.pattern?.matches(it.name) == true && t.exclude.none { re -> re.containsMatchIn(it.name) } }
                        .forEach { it.delete() }
                }
            }
            for (e in z.entries()) {
                if (e.isDirectory) continue
                val m = ENTRY.find(e.name) ?: continue
                val t = byIndex[m.groupValues[1].toInt()] ?: continue
                val rel = m.groupValues[2]
                // Una copia vieja puede traer lo que ahora no va en las copias: no se pisa.
                if (t.kind != "file" && t.exclude.any { it.containsMatchIn(rel) }) continue
                val dest = if (t.kind == "file") t.path else File(t.path, rel)
                val folder = if (t.kind == "file") t.path.parentFile ?: continue else t.path
                folder.mkdirs()
                val c = dest.canonicalFile
                // Nada fuera de la carpeta de la entrada (un «../» dentro del zip se salta).
                if (t.kind != "file" && !c.path.startsWith(folder.canonicalPath + File.separator)) continue
                try {
                    inside(c)
                } catch (e2: IllegalArgumentException) {
                    continue
                }
                c.parentFile?.mkdirs()
                val tmp = File(c.path + ".rltmp")
                z.getInputStream(e).use { input -> tmp.outputStream().use { input.copyTo(it) } }
                if (c.exists() && !isLink(c)) c.delete()
                if (!tmp.renameTo(c)) {
                    tmp.delete()
                    throw IOException("No he podido escribir ${c.name}.")
                }
                if (e.time > 0) c.setLastModified(e.time)
                written++
            }
        }
        return written
    }

    private fun clear(dir: File, top: File, exclude: List<Regex>) {
        for (f in dir.listFiles() ?: return) {
            val link = isLink(f)
            if (!link && f.isDirectory && f.name.equals("cache", ignoreCase = true)) continue
            val rel = f.relativeTo(top).invariantSeparatorsPath
            if (exclude.any { it.containsMatchIn(rel) }) continue
            if (!link && f.isDirectory && exclude.isNotEmpty()) clear(f, top, exclude) else deleteTree(f)
        }
    }

    /** Borra sin seguir enlaces simbólicos. */
    private fun deleteTree(f: File) {
        if (!isLink(f) && f.isDirectory) f.listFiles()?.forEach { deleteTree(it) }
        f.delete()
    }

    companion object {
        const val MAX_FILE = 64L * 1024 * 1024
        private val ENTRY = Regex("^e(\\d+)/(.+)$")
        private val ZIP_NAME = Regex("^e\\d+/.+$")

        fun isLink(f: File): Boolean = try {
            Files.isSymbolicLink(f.toPath())
        } catch (t: Throwable) {
            false
        }

        private fun regular(f: File): Boolean = f.isFile && !isLink(f)

        fun sha256(f: File): String {
            val md = MessageDigest.getInstance("SHA-256")
            f.inputStream().use { input ->
                val buf = ByteArray(64 * 1024)
                while (true) {
                    val n = input.read(buf)
                    if (n < 0) break
                    md.update(buf, 0, n)
                }
            }
            return md.digest().joinToString("") { "%02x".format(it) }
        }

        fun readMeta(zip: File): String = ZipFile(zip).use { z ->
            val e = z.getEntry("meta.json") ?: throw IllegalArgumentException("La copia no tiene meta.json.")
            z.getInputStream(e).use { String(it.readBytes(), Charsets.UTF_8) }
        }
    }
}
