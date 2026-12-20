package io.github.oiress.recomplauncher

import android.Manifest
import android.app.ActivityManager
import android.app.DownloadManager
import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.hardware.input.InputManager
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.StatFs
import android.provider.Settings
import android.util.Base64
import android.view.InputDevice
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.zip.ZipFile

/**
 * Lo que la interfaz (React) no puede hacer sola en Android:
 * - descargar con el DownloadManager del sistema (sigue aunque la app pase a segundo plano);
 * - leer un APK descargado (paquete, versión, SDK mínimo, ABIs y certificado de firma);
 * - instalarlo con PackageInstaller: Android enseña siempre su diálogo y el usuario decide;
 * - ver qué versión de cada juego hay instalada, abrirlo y desinstalarlo (con el diálogo del sistema);
 * - guardar el token de GitHub cifrado con el Keystore;
 * - compartir partidas con el PC: leer, copiar y restaurar las de otros juegos en el almacenamiento
 *   compartido (con «Acceso a todos los archivos», que da el usuario), y subir y bajar sus copias;
 * - decir qué mandos hay conectados.
 * Fuera de las carpetas de la propia app solo toca las partidas: las de Android/data, con la depuración
 * inalámbrica y solo en la carpeta «files» de cada juego (AdbAccess y SaveServer); Android/obb, nunca.
 */
@CapacitorPlugin(
    name = "RecompNative",
    permissions = [
        // Solo hasta Android 10: después, el acceso a las partidas de otros juegos es «Acceso a todos los archivos».
        Permission(alias = "storage", strings = [Manifest.permission.READ_EXTERNAL_STORAGE, Manifest.permission.WRITE_EXTERNAL_STORAGE]),
        // El aviso donde se escribe el código de la depuración inalámbrica (Android 13 en adelante).
        Permission(alias = "notifications", strings = [Manifest.permission.POST_NOTIFICATIONS]),
        // Buscar la depuración inalámbrica con mDNS (Android 17 en adelante).
        Permission(alias = "localNetwork", strings = [Manifest.permission.ACCESS_LOCAL_NETWORK])
    ]
)
class RecompNativePlugin : Plugin() {

    private val io = Executors.newCachedThreadPool()
    private val ticker = Executors.newSingleThreadScheduledExecutor()
    private val main = Handler(Looper.getMainLooper())
    /** Descargas en marcha: id de la interfaz → id del DownloadManager. */
    private val downloads = ConcurrentHashMap<String, Long>()

    private val pm: PackageManager get() = context.packageManager
    private val dm: DownloadManager get() = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager

    /* ------------------------------ dispositivo ------------------------------ */

    @PluginMethod
    fun device(call: PluginCall) {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
        val mem = ActivityManager.MemoryInfo().also { am.getMemoryInfo(it) }
        var vulkan = 0
        for (f in pm.systemAvailableFeatures) {
            if (f.name == PackageManager.FEATURE_VULKAN_HARDWARE_VERSION && f.version > vulkan) vulkan = f.version
        }
        val self = packageInfo(context.packageName, 0)
        val ret = JSObject()
        ret.put("sdk", Build.VERSION.SDK_INT)
        ret.put("release", Build.VERSION.RELEASE)
        ret.put("abis", JSArray(Build.SUPPORTED_ABIS.toList()))
        ret.put("model", Build.MODEL)
        ret.put("manufacturer", Build.MANUFACTURER)
        ret.put("tv", pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK))
        ret.put("ramBytes", mem.totalMem)
        ret.put("glEs", am.deviceConfigurationInfo.glEsVersion)
        if (vulkan > 0) ret.put("vulkan", "${vulkan shr 22}.${(vulkan shr 12) and 0x3ff}")
        ret.put("packageName", context.packageName)
        ret.put("appVersion", self?.versionName ?: "")
        ret.put("appVersionCode", self?.let { versionCode(it) } ?: 0)
        ret.put("canInstall", pm.canRequestPackageInstalls())
        ret.put("storage", hasStorage())
        ret.put("freeBytes", freeBytes())
        call.resolve(ret)
    }

    /* ------------------------------- paquetes ------------------------------- */

    /** Qué hay instalado de cada paquete: versión, nombre, firma y quién lo instaló. */
    @PluginMethod
    fun packages(call: PluginCall) {
        val names = try {
            call.getArray("names")?.toList<String>() ?: emptyList()
        } catch (t: Throwable) {
            emptyList()
        }
        io.execute {
            val out = JSObject()
            for (name in names) {
                val o = JSObject()
                val info = packageInfo(name, signingFlags())
                if (info == null) {
                    o.put("installed", false)
                } else {
                    o.put("installed", true)
                    o.put("versionName", info.versionName ?: "")
                    o.put("versionCode", versionCode(info))
                    info.applicationInfo?.let { app ->
                        o.put("label", app.loadLabel(pm).toString())
                        o.put("enabled", app.enabled)
                    }
                    signatureOf(info)?.let { o.put("signature", it) }
                    o.put("updated", info.lastUpdateTime)
                    installerOf(name)?.let { o.put("installer", it) }
                }
                out.put(name, o)
            }
            call.resolve(JSObject().put("packages", out))
        }
    }

    /** Icono de una app instalada, como data URL PNG. */
    @PluginMethod
    fun icon(call: PluginCall) {
        val name = call.getString("package") ?: return call.reject("Falta el paquete.")
        io.execute {
            try {
                val d = pm.getApplicationIcon(name)
                val size = 192
                val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
                d.setBounds(0, 0, size, size)
                d.draw(Canvas(bmp))
                val png = ByteArrayOutputStream().also { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray()
                call.resolve(JSObject().put("data", "data:image/png;base64," + Base64.encodeToString(png, Base64.NO_WRAP)))
            } catch (t: Throwable) {
                call.reject("No tiene icono.", "NO_ICON")
            }
        }
    }

    @PluginMethod
    fun launch(call: PluginCall) {
        val name = call.getString("package") ?: return call.reject("Falta el paquete.")
        val intent = pm.getLaunchIntentForPackage(name) ?: pm.getLeanbackLaunchIntentForPackage(name)
            ?: return call.reject("Ese juego no está instalado o no se puede abrir.", "NOT_INSTALLED")
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
        main.post {
            try {
                (activity ?: context).startActivity(intent)
                call.resolve()
            } catch (t: Throwable) {
                call.reject(t.message ?: "No he podido abrirlo.")
            }
        }
    }

    /** Diálogo de Android para desinstalar: el usuario confirma (o no). */
    @PluginMethod
    fun uninstall(call: PluginCall) {
        val name = call.getString("package") ?: return call.reject("Falta el paquete.")
        val intent = Intent(Intent.ACTION_DELETE, Uri.parse("package:$name")).putExtra(Intent.EXTRA_RETURN_RESULT, true)
        startActivityForResult(call, intent, "uninstallDone")
    }

    @ActivityCallback
    private fun uninstallDone(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val name = call.getString("package") ?: ""
        call.resolve(JSObject().put("removed", packageInfo(name, 0) == null))
    }

    /** Ficha del sistema de una app (almacenamiento, permisos, borrar datos). */
    @PluginMethod
    fun openAppSettings(call: PluginCall) {
        val name = call.getString("package") ?: context.packageName
        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$name"))
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        main.post {
            try {
                (activity ?: context).startActivity(intent)
                call.resolve()
            } catch (t: Throwable) {
                call.reject(t.message ?: "No he podido abrir los ajustes.")
            }
        }
    }

    @PluginMethod
    fun openUrl(call: PluginCall) {
        val url = call.getString("url") ?: return call.reject("Falta la dirección.")
        if (!url.startsWith("https://")) return call.reject("Solo se abren direcciones https.")
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        main.post {
            try {
                (activity ?: context).startActivity(intent)
                call.resolve()
            } catch (t: ActivityNotFoundException) {
                call.reject("No hay ningún navegador para abrir el enlace.")
            }
        }
    }

    /* ------------------------------- descargas ------------------------------- */

    /**
     * Descarga con el DownloadManager a Android/data/<launcher>/files/downloads. Avisa del avance con el
     * evento «downloadProgress» y se resuelve al terminar con la ruta del fichero.
     */
    @PluginMethod
    fun download(call: PluginCall) {
        val id = call.getString("id") ?: return call.reject("Falta el id.")
        val url = call.getString("url") ?: return call.reject("Falta la dirección.")
        if (!url.startsWith("https://")) return call.reject("Solo se descarga por https.")
        val name = (call.getString("fileName") ?: "descarga.apk").replace(Regex("[^A-Za-z0-9._-]"), "_")
        val dir = File(context.getExternalFilesDir(null), "downloads").apply { mkdirs() }
        val target = File(dir, name)
        target.delete()
        val req = DownloadManager.Request(Uri.parse(url))
            .setTitle(call.getString("title") ?: name)
            .setDescription("Recomp Launcher")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
            .setDestinationInExternalFilesDir(context, "downloads", name)
            .setAllowedOverMetered(true)
            .setAllowedOverRoaming(true)
        req.addRequestHeader("User-Agent", "RecompLauncher-Android")
        call.getObject("headers")?.let { h ->
            val keys = h.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                req.addRequestHeader(k, h.getString(k))
            }
        }
        val dmId = try {
            dm.enqueue(req)
        } catch (t: Throwable) {
            return call.reject(t.message ?: "No he podido empezar la descarga.")
        }
        downloads[id] = dmId
        watch(call, id, dmId, target)
    }

    private fun watch(call: PluginCall, id: String, dmId: Long, target: File) {
        ticker.schedule({
            var again = true
            try {
                dm.query(DownloadManager.Query().setFilterById(dmId)).use { c ->
                    if (c == null || !c.moveToFirst()) {
                        downloads.remove(id)
                        call.reject("Descarga cancelada.", "CANCELLED")
                        again = false
                        return@use
                    }
                    val status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                    val done = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
                    val total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
                    val event = JSObject().put("id", id).put("done", done).put("total", total)
                    when (status) {
                        DownloadManager.STATUS_SUCCESSFUL -> {
                            downloads.remove(id)
                            var file = target
                            if (!file.exists()) {
                                val local = c.getString(c.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI))
                                Uri.parse(local ?: "").path?.let { file = File(it) }
                            }
                            notifyListeners("downloadProgress", event.put("status", "done"))
                            call.resolve(JSObject().put("path", file.absolutePath).put("size", file.length()))
                            again = false
                        }
                        DownloadManager.STATUS_FAILED -> {
                            downloads.remove(id)
                            val reason = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON))
                            dm.remove(dmId)
                            call.reject(downloadError(reason), "DOWNLOAD_FAILED")
                            again = false
                        }
                        else -> {
                            val state = if (status == DownloadManager.STATUS_PAUSED) "paused" else "running"
                            notifyListeners("downloadProgress", event.put("status", state))
                        }
                    }
                }
            } catch (t: Throwable) {
                downloads.remove(id)
                call.reject(t.message ?: "La descarga ha fallado.")
                again = false
            }
            if (again) watch(call, id, dmId, target)
        }, 500, TimeUnit.MILLISECONDS)
    }

    private fun downloadError(reason: Int): String = when (reason) {
        DownloadManager.ERROR_INSUFFICIENT_SPACE -> "No queda espacio en el móvil."
        DownloadManager.ERROR_DEVICE_NOT_FOUND -> "No encuentro el almacenamiento."
        DownloadManager.ERROR_HTTP_DATA_ERROR, DownloadManager.ERROR_CANNOT_RESUME -> "Se ha cortado la conexión."
        DownloadManager.ERROR_TOO_MANY_REDIRECTS -> "Demasiadas redirecciones."
        DownloadManager.ERROR_FILE_ERROR -> "No he podido guardar el fichero."
        in 400..599 -> "El servidor ha respondido con un error $reason."
        else -> "La descarga ha fallado ($reason)."
    }

    @PluginMethod
    fun cancelDownload(call: PluginCall) {
        val id = call.getString("id") ?: return call.reject("Falta el id.")
        downloads.remove(id)?.let { dm.remove(it) }
        call.resolve()
    }

    /* --------------------------------- APKs --------------------------------- */

    /** Saca el APK de un zip descargado (el primero que case con `pattern`, o el único). */
    @PluginMethod
    fun extractApk(call: PluginCall) {
        val zip = call.getString("zip") ?: return call.reject("Falta el zip.")
        val pattern = call.getString("pattern")
        io.execute {
            try {
                val src = safeFile(zip)
                ZipFile(src).use { zf ->
                    val apks = zf.entries().asSequence().filter { !it.isDirectory && it.name.endsWith(".apk", true) }.toList()
                    val re = pattern?.let { Regex(it, RegexOption.IGNORE_CASE) }
                    val entry = re?.let { r -> apks.firstOrNull { r.containsMatchIn(it.name.substringAfterLast('/')) } }
                        ?: apks.firstOrNull()
                        ?: throw IllegalStateException("El zip no lleva ningún APK dentro.")
                    val out = File(src.parentFile, src.nameWithoutExtension + "-" + entry.name.substringAfterLast('/'))
                    zf.getInputStream(entry).use { input -> out.outputStream().use { input.copyTo(it, 1 shl 16) } }
                    call.resolve(JSObject().put("path", out.absolutePath).put("entry", entry.name))
                }
            } catch (t: Throwable) {
                call.reject(t.message ?: "No he podido abrir el zip.")
            }
        }
    }

    /** SHA-256 de un fichero descargado (en hexadecimal), para compararlo con el que publica GitHub. */
    @PluginMethod
    fun fileSha256(call: PluginCall) {
        val path = call.getString("path") ?: return call.reject("Falta la ruta.")
        io.execute {
            try {
                val md = MessageDigest.getInstance("SHA-256")
                safeFile(path).inputStream().use { input ->
                    val buf = ByteArray(1 shl 16)
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        md.update(buf, 0, n)
                    }
                }
                call.resolve(JSObject().put("sha256", md.digest().joinToString("") { "%02x".format(it) }))
            } catch (t: Throwable) {
                call.reject(t.message ?: "No he podido leer el fichero.")
            }
        }
    }

    /** Lo que dice un APK descargado: paquete, versión, SDK mínimo, ABIs y firma. */
    @PluginMethod
    fun apkInfo(call: PluginCall) {
        val path = call.getString("path") ?: return call.reject("Falta la ruta.")
        io.execute {
            try {
                val f = safeFile(path)
                val info = archiveInfo(f.absolutePath) ?: throw IllegalStateException("Ese fichero no es un APK que Android pueda leer.")
                val o = JSObject()
                o.put("package", info.packageName)
                o.put("versionName", info.versionName ?: "")
                o.put("versionCode", versionCode(info))
                info.applicationInfo?.let { app ->
                    app.sourceDir = f.absolutePath
                    app.publicSourceDir = f.absolutePath
                    o.put("minSdk", app.minSdkVersion)
                    o.put("targetSdk", app.targetSdkVersion)
                    o.put("label", app.loadLabel(pm).toString())
                }
                signatureOf(info)?.let { o.put("signature", it) }
                o.put("abis", JSArray(apkAbis(f)))
                o.put("size", f.length())
                call.resolve(o)
            } catch (t: Throwable) {
                call.reject(t.message ?: "No he podido leer el APK.")
            }
        }
    }

    /** Instala un APK descargado. Android enseña su diálogo y el usuario decide. */
    @PluginMethod
    fun install(call: PluginCall) {
        val path = call.getString("path") ?: return call.reject("Falta la ruta.")
        if (!pm.canRequestPackageInstalls()) return call.reject("Falta el permiso para instalar apps.", "NO_PERMISSION")
        io.execute {
            try {
                val f = safeFile(path)
                val installer = pm.packageInstaller
                val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
                if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED)
                params.setSize(f.length())
                val sessionId = installer.createSession(params)
                installer.openSession(sessionId).use { session ->
                    session.openWrite("base.apk", 0, f.length()).use { out ->
                        f.inputStream().use { it.copyTo(out, 1 shl 16) }
                        session.fsync(out)
                    }
                    InstallBus.wait(sessionId) { status, message, pkg -> resolveInstall(call, status, message, pkg) }
                    val intent = Intent(context, InstallResultReceiver::class.java).setAction(InstallResultReceiver.ACTION)
                    val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
                    val pending = PendingIntent.getBroadcast(context, sessionId, intent, flags)
                    session.commit(pending.intentSender)
                }
            } catch (t: Throwable) {
                call.reject(t.message ?: "No he podido instalar el APK.")
            }
        }
    }

    private fun resolveInstall(call: PluginCall, status: Int, message: String?, pkg: String?) {
        val code = when (status) {
            PackageInstaller.STATUS_SUCCESS -> "success"
            PackageInstaller.STATUS_FAILURE_ABORTED -> "aborted"
            PackageInstaller.STATUS_FAILURE_BLOCKED -> "blocked"
            PackageInstaller.STATUS_FAILURE_CONFLICT -> "conflict"
            PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> "incompatible"
            PackageInstaller.STATUS_FAILURE_INVALID -> "invalid"
            PackageInstaller.STATUS_FAILURE_STORAGE -> "storage"
            else -> "failure"
        }
        val ret = JSObject().put("status", code)
        message?.let { ret.put("message", it) }
        pkg?.let { ret.put("package", it) }
        call.resolve(ret)
    }

    /** Ajuste «Instalar apps desconocidas» del launcher; se resuelve al volver con si ya está permitido. */
    @PluginMethod
    fun openInstallPermission(call: PluginCall) {
        val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
        startActivityForResult(call, intent, "installPermissionDone")
    }

    @ActivityCallback
    private fun installPermissionDone(call: PluginCall?, result: ActivityResult) {
        call?.resolve(JSObject().put("granted", pm.canRequestPackageInstalls()))
    }

    /** Borra un fichero de la propia app (un APK ya instalado o una descarga a medias). */
    @PluginMethod
    fun deleteFile(call: PluginCall) {
        val path = call.getString("path") ?: return call.reject("Falta la ruta.")
        try {
            call.resolve(JSObject().put("deleted", safeFile(path).delete()))
        } catch (t: Throwable) {
            call.reject(t.message ?: "No he podido borrarlo.")
        }
    }

    /** Vacía la carpeta de descargas (menos lo que se esté descargando). */
    @PluginMethod
    fun clearDownloads(call: PluginCall) {
        val dir = File(context.getExternalFilesDir(null), "downloads")
        var freed = 0L
        if (downloads.isEmpty()) {
            dir.listFiles()?.forEach { f ->
                freed += f.length()
                f.delete()
            }
        }
        call.resolve(JSObject().put("freed", freed))
    }

    /* -------------------------------- secretos -------------------------------- */

    @PluginMethod
    fun secretGet(call: PluginCall) {
        val name = call.getString("name") ?: return call.reject("Falta el nombre.")
        val ret = JSObject()
        Secrets.get(context, name)?.let { ret.put("value", it) }
        call.resolve(ret)
    }

    @PluginMethod
    fun secretSet(call: PluginCall) {
        val name = call.getString("name") ?: return call.reject("Falta el nombre.")
        val value = call.getString("value")
        try {
            if (value.isNullOrEmpty()) Secrets.delete(context, name) else Secrets.put(context, name, value)
            call.resolve()
        } catch (t: Throwable) {
            call.reject(t.message ?: "No he podido guardarlo.")
        }
    }

    /* -------------------- partidas compartidas con el PC -------------------- */

    private val saves: SaveFiles get() = SaveFiles(Environment.getExternalStorageDirectory())

    /** Si el usuario le ha dado al launcher el permiso de leer y escribir en el almacenamiento compartido. */
    private fun hasStorage(): Boolean =
        if (Build.VERSION.SDK_INT >= 30) Environment.isExternalStorageManager()
        else context.checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED

    @PluginMethod
    fun storageAccess(call: PluginCall) {
        call.resolve(JSObject().put("granted", hasStorage()).put("allFiles", Build.VERSION.SDK_INT >= 30))
    }

    /**
     * Pide el permiso: desde Android 11 abre «Acceso a todos los archivos» en los ajustes de Android, donde
     * lo activa el usuario; antes, el diálogo de Android de siempre.
     */
    @PluginMethod
    fun requestStorageAccess(call: PluginCall) {
        if (hasStorage()) return call.resolve(JSObject().put("granted", true))
        if (Build.VERSION.SDK_INT >= 30) {
            val own = Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:${context.packageName}"))
            try {
                startActivityForResult(call, own, "storageDone")
            } catch (e: ActivityNotFoundException) {
                // Algunos móviles solo tienen la lista de todas las apps.
                startActivityForResult(call, Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION), "storageDone")
            }
        } else {
            requestPermissionForAlias("storage", call, "storagePermissionDone")
        }
    }

    @ActivityCallback
    private fun storageDone(call: PluginCall?, result: ActivityResult) {
        call?.resolve(JSObject().put("granted", hasStorage()))
    }

    @PermissionCallback
    private fun storagePermissionDone(call: PluginCall?) {
        call?.resolve(JSObject().put("granted", hasStorage()))
    }

    /**
     * Quién lee y escribe las partidas:
     * - las del almacenamiento compartido, la app, con «Acceso a todos los archivos»; si no lo tiene, el
     *   servicio de partidas, si está en marcha;
     * - las de Android/data, el servicio de partidas (hasta Android 10, la app, con el permiso de siempre).
     */
    private fun <T> withSaves(needsData: Boolean, local: (SaveFiles) -> T, remote: (SaveServer.Client) -> T): T {
        if (needsData && AdbAccess.legacy) {
            if (!hasStorage()) throw AdbAccess.AccessException("NO_STORAGE", "Falta el permiso de acceso a los archivos.")
            return local(SaveFiles(Environment.getExternalStorageDirectory(), appData = true))
        }
        if (!needsData && hasStorage()) return local(saves)
        val client = AdbAccess.client(context)
            ?: if (needsData) {
                throw AdbAccess.AccessException("NO_PRIVILEGED", "Para las partidas de Android/data hace falta el acceso con la depuración inalámbrica.")
            } else {
                throw AdbAccess.AccessException("NO_STORAGE", "Falta el permiso de acceso a los archivos.")
            }
        return client.use(remote)
    }

    private fun isData(spec: String) = spec.startsWith("{data}/")

    /** Si una ruta absoluta (de saveScan) está en Android/data. */
    private fun inData(path: String): Boolean {
        val root = Environment.getExternalStorageDirectory().path.trimEnd('/') + "/android/data/"
        return path.replace('\\', '/').lowercase().startsWith(root.lowercase())
    }

    private fun fail(call: PluginCall, t: Throwable, fallback: String) {
        if (t is AdbAccess.AccessException) call.reject(t.message, t.code) else call.reject(t.message ?: fallback)
    }

    /**
     * Los ficheros de una entrada de partidas («{storage}/SOH/Save», o «{data}/…» con `pkg`, el paquete del
     * juego), con su tamaño y su SHA-256. Para `glob`, `path` es la carpeta y el patrón lo aplica la interfaz;
     * para `match`, el patrón va en `pattern` (expresión regular del nombre) y entran también las carpetas.
     * `kind` puede ser `auto`: entonces se devuelve qué hay (`dir`, `file` o `none`).
     */
    @PluginMethod
    fun saveScan(call: PluginCall) {
        val spec = call.getString("path") ?: return call.reject("Falta la ruta.")
        val kind = call.getString("kind") ?: "dir"
        val pkg = call.getString("pkg")?.takeIf { it.isNotEmpty() }
        val pattern = call.getString("pattern")?.takeIf { it.isNotEmpty() }
        io.execute {
            try {
                val r = withSaves(
                    isData(spec),
                    { s -> SaveFiles.scanJson(s, spec, pkg, kind, pattern) },
                    { c -> c.scan(spec, pkg, kind, pattern).also { it.remove("ok") } }
                )
                call.resolve(JSObject(r.toString()))
            } catch (t: Throwable) {
                fail(call, t, "No he podido leer las partidas.")
            }
        }
    }

    /**
     * Hace una copia: meta.json y los ficheros que diga la interfaz (`path` absoluto y `zip`, su nombre
     * dentro). Va a la caché (para subirla) o a las copias de seguridad del juego en el móvil.
     */
    @PluginMethod
    fun saveZip(call: PluginCall) {
        val name = call.getString("name") ?: return call.reject("Falta el nombre.")
        val meta = call.getString("meta") ?: return call.reject("Falta meta.json.")
        val dest = call.getString("dest") ?: "cache"
        val game = call.getString("game") ?: ""
        val list = call.getArray("files") ?: return call.reject("Faltan los ficheros.")
        if (!SAFE_NAME.matches(name) || (dest == "backup" && !SAFE_NAME.matches(game))) return call.reject("Nombre no válido.")
        io.execute {
            try {
                val files = (0 until list.length()).map { i ->
                    val o = list.getJSONObject(i)
                    o.getString("path") to o.getString("zip")
                }
                val dir = if (dest == "backup") File(context.filesDir, "backups/$game") else File(context.cacheDir, "saves")
                val out = File(dir, name)
                withSaves(
                    files.any { inData(it.first) },
                    { s -> s.zip(out, meta, files.map { File(it.first) to it.second }) },
                    { c -> c.zip(meta, list, out) }
                )
                call.resolve(JSObject().put("path", out.path).put("size", out.length()))
            } catch (t: Throwable) {
                fail(call, t, "No he podido hacer la copia.")
            }
        }
    }

    /** El meta.json de una copia de la app (descargada o de las copias de seguridad). */
    @PluginMethod
    fun saveReadMeta(call: PluginCall) {
        val path = call.getString("zip") ?: return call.reject("Falta la copia.")
        io.execute {
            try {
                call.resolve(JSObject().put("meta", SaveFiles.readMeta(safeFile(path))))
            } catch (t: Throwable) {
                call.reject(t.message ?: "No he podido leer la copia.")
            }
        }
    }

    /**
     * Restaura una copia en las carpetas del juego. `targets`: solo las entradas que trae la copia, con su
     * ruta «{storage}/…» o «{data}/…» (con `pkg`), su tipo y, para `glob`, la expresión regular del patrón.
     */
    @PluginMethod
    fun saveRestore(call: PluginCall) {
        val path = call.getString("zip") ?: return call.reject("Falta la copia.")
        val list = call.getArray("targets") ?: return call.reject("Faltan los destinos.")
        io.execute {
            try {
                val zip = safeFile(path)
                val needsData = (0 until list.length()).any { isData(list.getJSONObject(it).getString("path")) }
                val files = withSaves(
                    needsData,
                    { s -> s.restore(zip, SaveFiles.targetsFrom(s, list)) },
                    { c -> c.restore(zip, list) }
                )
                call.resolve(JSObject().put("files", files))
            } catch (t: Throwable) {
                fail(call, t, "No he podido restaurar la copia.")
            }
        }
    }

    /* ------------- partidas de Android/data: la depuración inalámbrica ------------- */

    /**
     * En qué punto está el acceso a Android/data: si hace falta (Android 11 en adelante), si este Android
     * deja emparejar, si ya se emparejó, si el servicio de partidas está en marcha, y los interruptores de
     * Android que intervienen (opciones de desarrollador, depuración inalámbrica y avisos).
     */
    @PluginMethod
    fun privilegedState(call: PluginCall) {
        io.execute {
            val c = context
            val ret = JSObject()
                .put("needed", !AdbAccess.legacy)
                .put("supported", AdbAccess.supported)
                .put("paired", AdbAccess.paired(c))
                .put("running", AdbAccess.running(c))
                .put("developer", AdbAccess.developerOn(c))
                .put("wireless", AdbAccess.wirelessOn(c))
                .put("notifications", notificationsOn())
            PairingService.last?.let { (state, message) -> ret.put("pairing", state).put("message", message) }
            call.resolve(ret)
        }
    }

    private fun notificationsOn(): Boolean {
        val nm = context.getSystemService(android.app.NotificationManager::class.java)
        if (!nm.areNotificationsEnabled()) return false
        val ch = nm.getNotificationChannel(PairingService.CHANNEL)
        return ch == null || ch.importance != android.app.NotificationManager.IMPORTANCE_NONE
    }

    /** Los permisos que pide emparejar o arrancar: avisos (Android 13+) y red local (Android 17+). */
    private fun missingAliases(forPairing: Boolean): Array<String> = listOfNotNull(
        "notifications".takeIf { forPairing && Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != com.getcapacitor.PermissionState.GRANTED },
        "localNetwork".takeIf { Build.VERSION.SDK_INT >= 37 && getPermissionState("localNetwork") != com.getcapacitor.PermissionState.GRANTED }
    ).toTypedArray()

    /**
     * Empieza a emparejar: deja un aviso donde el usuario escribe el código que enseña Android en
     * «Vincular con código» (PairingService). Lo que va pasando llega en el evento `privileged`.
     */
    @PluginMethod
    fun privilegedPair(call: PluginCall) {
        if (!AdbAccess.supported) return call.reject("Hace falta Android 11 o más nuevo.", "UNSUPPORTED")
        val missing = missingAliases(true)
        if (missing.isNotEmpty()) return requestPermissionForAliases(missing, call, "pairPermissionsDone")
        startPairing(call)
    }

    @PermissionCallback
    private fun pairPermissionsDone(call: PluginCall?) {
        call ?: return
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != com.getcapacitor.PermissionState.GRANTED) {
            return call.reject("Sin avisos no se puede escribir el código: actívalos para el launcher en los ajustes de Android.", "NO_NOTIFICATIONS")
        }
        if (Build.VERSION.SDK_INT >= 37 && getPermissionState("localNetwork") != com.getcapacitor.PermissionState.GRANTED) {
            return call.reject("Hace falta el permiso de red local para encontrar la depuración inalámbrica.", "NO_LOCAL_NETWORK")
        }
        startPairing(call)
    }

    private fun startPairing(call: PluginCall) {
        if (!notificationsOn()) {
            return call.reject("Sin avisos no se puede escribir el código: actívalos para el launcher en los ajustes de Android.", "NO_NOTIFICATIONS")
        }
        try {
            PairingService.start(context)
            call.resolve(JSObject().put("started", true))
        } catch (t: Throwable) {
            call.reject(t.message ?: "No se ha podido empezar a emparejar.")
        }
    }

    /** Deja en marcha el servicio de partidas (ya emparejado y con la depuración inalámbrica encendida). */
    @PluginMethod
    fun privilegedStart(call: PluginCall) {
        val missing = missingAliases(false)
        if (missing.isNotEmpty()) return requestPermissionForAliases(missing, call, "startPermissionsDone")
        startService(call)
    }

    @PermissionCallback
    private fun startPermissionsDone(call: PluginCall?) {
        call ?: return
        if (Build.VERSION.SDK_INT >= 37 && getPermissionState("localNetwork") != com.getcapacitor.PermissionState.GRANTED) {
            return call.reject("Hace falta el permiso de red local para encontrar la depuración inalámbrica.", "NO_LOCAL_NETWORK")
        }
        startService(call)
    }

    private fun startService(call: PluginCall) {
        io.execute {
            try {
                AdbAccess.start(context)
                call.resolve(JSObject().put("running", true))
            } catch (t: Throwable) {
                fail(call, t, "No se ha podido arrancar el servicio de partidas.")
            }
        }
    }

    @PluginMethod
    fun privilegedStop(call: PluginCall) {
        io.execute {
            try {
                AdbAccess.stop(context)
            } catch (_: Throwable) {
            }
            call.resolve(JSObject().put("running", AdbAccess.running(context)))
        }
    }

    /** Olvida el emparejamiento (y para el servicio): la próxima vez se empareja con otra clave. */
    @PluginMethod
    fun privilegedForget(call: PluginCall) {
        io.execute {
            try {
                AdbAccess.stop(context)
            } catch (_: Throwable) {
            }
            AdbAccess.forget(context)
            call.resolve()
        }
    }

    /** Abre las opciones de desarrollador, con «Depuración inalámbrica» señalada si Android lo deja. */
    @PluginMethod
    fun openDeveloperSettings(call: PluginCall) {
        val dev = Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)
            .putExtra(":settings:fragment_args_key", "toggle_adb_wireless")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            context.startActivity(dev)
            call.resolve(JSObject().put("opened", "developer"))
        } catch (e: ActivityNotFoundException) {
            // Sin opciones de desarrollador: «Información del teléfono», donde se activan.
            try {
                context.startActivity(Intent(Settings.ACTION_DEVICE_INFO_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                call.resolve(JSObject().put("opened", "device-info"))
            } catch (e2: ActivityNotFoundException) {
                call.reject("No se han podido abrir los ajustes de Android.")
            }
        }
    }

    /** Abre los ajustes de avisos del launcher. */
    @PluginMethod
    fun openNotificationSettings(call: PluginCall) {
        try {
            context.startActivity(
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
            call.resolve()
        } catch (e: ActivityNotFoundException) {
            call.reject("No se han podido abrir los ajustes de Android.")
        }
    }

    /** Las copias de seguridad que guarda el móvil de un juego (las de antes de restaurar). */
    @PluginMethod
    fun saveBackups(call: PluginCall) {
        val game = call.getString("game") ?: return call.reject("Falta el juego.")
        if (!SAFE_NAME.matches(game)) return call.reject("Nombre no válido.")
        val out = JSArray()
        File(context.filesDir, "backups/$game").listFiles()?.filter { it.isFile && it.name.endsWith(".zip") }?.forEach {
            out.put(JSObject().put("path", it.path).put("name", it.name).put("size", it.length()).put("mtime", it.lastModified()))
        }
        call.resolve(JSObject().put("files", out))
    }

    /** Sube una copia a una release de tu repositorio de datos (uploads.github.com, con tu sesión). */
    @PluginMethod
    fun githubUpload(call: PluginCall) {
        val url = call.getString("url") ?: return call.reject("Falta la dirección.")
        val token = call.getString("token") ?: return call.reject("Falta la sesión de GitHub.")
        val path = call.getString("path") ?: return call.reject("Falta el fichero.")
        if (!UPLOAD_URL.matches(url)) return call.reject("Solo se sube a las releases de GitHub.")
        io.execute {
            var c: HttpURLConnection? = null
            try {
                val f = safeFile(path)
                c = (URL(url).openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    doOutput = true
                    instanceFollowRedirects = false
                    connectTimeout = 20000
                    readTimeout = 120000
                    setFixedLengthStreamingMode(f.length())
                    setRequestProperty("Authorization", "Bearer $token")
                    setRequestProperty("Accept", "application/vnd.github+json")
                    setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
                    setRequestProperty("Content-Type", "application/zip")
                }
                f.inputStream().use { input -> c.outputStream.use { input.copyTo(it) } }
                val status = c.responseCode
                val body = (if (status < 400) c.inputStream else c.errorStream)?.use { String(it.readBytes(), Charsets.UTF_8) } ?: ""
                call.resolve(JSObject().put("status", status).put("body", body))
            } catch (t: Throwable) {
                call.reject("No hay conexión con GitHub.", "NETWORK")
            } finally {
                c?.disconnect()
            }
        }
    }

    /**
     * Baja una copia de tu repositorio de datos (privado). La sesión va solo a api.github.com, que
     * contesta con una dirección firmada de un solo uso; esa se pide sin la sesión.
     */
    @PluginMethod
    fun githubDownload(call: PluginCall) {
        val url = call.getString("url") ?: return call.reject("Falta la dirección.")
        val token = call.getString("token") ?: return call.reject("Falta la sesión de GitHub.")
        val name = call.getString("name") ?: return call.reject("Falta el nombre.")
        if (!ASSET_URL.matches(url)) return call.reject("Solo se bajan copias de las releases de GitHub.")
        if (!SAFE_NAME.matches(name)) return call.reject("Nombre no válido.")
        io.execute {
            var c: HttpURLConnection? = null
            try {
                c = (URL(url).openConnection() as HttpURLConnection).apply {
                    instanceFollowRedirects = false
                    connectTimeout = 20000
                    readTimeout = 60000
                    setRequestProperty("Authorization", "Bearer $token")
                    setRequestProperty("Accept", "application/octet-stream")
                    setRequestProperty("X-GitHub-Api-Version", "2022-11-28")
                }
                var status = c.responseCode
                if (status in 300..399) {
                    val loc = c.getHeaderField("Location")
                    c.disconnect()
                    if (loc == null || !loc.startsWith("https://")) return@execute call.reject("GitHub ha contestado con una dirección rara.")
                    c = (URL(loc).openConnection() as HttpURLConnection).apply {
                        instanceFollowRedirects = false
                        connectTimeout = 20000
                        readTimeout = 60000
                    }
                    status = c.responseCode
                }
                if (status != 200) return@execute call.reject("GitHub ha contestado $status.", "HTTP_$status")
                val out = File(File(context.cacheDir, "cloud").apply { mkdirs() }, name)
                c.inputStream.use { input -> out.outputStream().use { input.copyTo(it) } }
                call.resolve(JSObject().put("path", out.path).put("size", out.length()))
            } catch (t: Throwable) {
                call.reject("No hay conexión con GitHub.", "NETWORK")
            } finally {
                c?.disconnect()
            }
        }
    }

    /* --------------------------------- mandos --------------------------------- */

    private var padListener: InputManager.InputDeviceListener? = null

    override fun load() {
        val im = context.getSystemService(Context.INPUT_SERVICE) as InputManager
        val l = object : InputManager.InputDeviceListener {
            override fun onInputDeviceAdded(deviceId: Int) = notifyPads()
            override fun onInputDeviceRemoved(deviceId: Int) = notifyPads()
            override fun onInputDeviceChanged(deviceId: Int) = notifyPads()
        }
        im.registerInputDeviceListener(l, main)
        padListener = l
        PairingService.listener = { state, message ->
            notifyListeners("privileged", JSObject().put("state", state).put("message", message))
        }
    }

    override fun handleOnDestroy() {
        padListener?.let { (context.getSystemService(Context.INPUT_SERVICE) as InputManager).unregisterInputDeviceListener(it) }
        padListener = null
        PairingService.listener = null
        super.handleOnDestroy()
    }

    /** Mandos conectados (también el de una consola Android, que va siempre puesto). */
    private fun pads(): JSArray {
        val out = JSArray()
        for (id in InputDevice.getDeviceIds()) {
            val d = InputDevice.getDevice(id) ?: continue
            if (d.isVirtual) continue
            val s = d.sources
            val pad = (s and InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD ||
                (s and InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
            if (!pad) continue
            out.put(JSObject().put("id", id).put("name", d.name).put("vendor", d.vendorId).put("product", d.productId))
        }
        return out
    }

    @PluginMethod
    fun gamepads(call: PluginCall) {
        call.resolve(JSObject().put("pads", pads()))
    }

    private fun notifyPads() {
        notifyListeners("gamepads", JSObject().put("pads", pads()))
    }

    /* ------------------------------- utilidades ------------------------------- */

    private fun packageInfo(name: String, flags: Int): PackageInfo? = try {
        if (Build.VERSION.SDK_INT >= 33) pm.getPackageInfo(name, PackageManager.PackageInfoFlags.of(flags.toLong()))
        else @Suppress("DEPRECATION") pm.getPackageInfo(name, flags)
    } catch (e: PackageManager.NameNotFoundException) {
        null
    }

    private fun archiveInfo(path: String): PackageInfo? =
        if (Build.VERSION.SDK_INT >= 33) pm.getPackageArchiveInfo(path, PackageManager.PackageInfoFlags.of(signingFlags().toLong()))
        else @Suppress("DEPRECATION") pm.getPackageArchiveInfo(path, signingFlags())

    private fun signingFlags(): Int =
        if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else @Suppress("DEPRECATION") PackageManager.GET_SIGNATURES

    private fun versionCode(info: PackageInfo): Long =
        if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else @Suppress("DEPRECATION") info.versionCode.toLong()

    /** SHA-256 del certificado con el que está firmado (el actual, si ha rotado la clave). */
    private fun signatureOf(info: PackageInfo): String? {
        val sigs = if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners
        else @Suppress("DEPRECATION") info.signatures
        val first = sigs?.firstOrNull() ?: return null
        return MessageDigest.getInstance("SHA-256").digest(first.toByteArray()).joinToString("") { "%02x".format(it) }
    }

    private fun installerOf(name: String): String? = try {
        if (Build.VERSION.SDK_INT >= 30) pm.getInstallSourceInfo(name).installingPackageName
        else @Suppress("DEPRECATION") pm.getInstallerPackageName(name)
    } catch (t: Throwable) {
        null
    }

    private fun apkAbis(f: File): List<String> = try {
        ZipFile(f).use { zf ->
            zf.entries().asSequence()
                .map { it.name }
                .filter { it.startsWith("lib/") && it.endsWith(".so") }
                .map { it.split('/')[1] }
                .distinct()
                .sorted()
                .toList()
        }
    } catch (t: Throwable) {
        emptyList()
    }

    private fun freeBytes(): Long = try {
        StatFs((context.getExternalFilesDir(null) ?: context.filesDir).path).availableBytes
    } catch (t: Throwable) {
        -1
    }

    /** Solo ficheros dentro de las carpetas de la app. */
    private fun safeFile(path: String): File {
        val f = File(path).canonicalFile
        val roots = listOfNotNull(context.getExternalFilesDir(null), context.cacheDir, context.filesDir).map { it.canonicalPath }
        require(roots.any { f.path.startsWith(it + File.separator) }) { "Esa ruta no es de la app." }
        return f
    }

    private companion object {
        /** Nombres de fichero que pone la interfaz (copias, juegos): sin barras ni «..». */
        val SAFE_NAME = Regex("^[A-Za-z0-9][A-Za-z0-9._-]{0,150}$")
        val UPLOAD_URL = Regex("^https://uploads\\.github\\.com/repos/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/releases/\\d+/assets\\?.+$")
        val ASSET_URL = Regex("^https://api\\.github\\.com/repos/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/releases/assets/\\d+$")
    }
}
