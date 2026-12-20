package io.github.oiress.recomplauncher

import android.content.Context
import android.net.ssl.SSLSockets
import android.os.Build
import android.provider.Settings
import android.util.Base64
import io.github.oiress.recomplauncher.adb.AdbConnection
import io.github.oiress.recomplauncher.adb.AdbKey
import io.github.oiress.recomplauncher.adb.AdbMdns
import io.github.oiress.recomplauncher.adb.AdbNotPairedException
import io.github.oiress.recomplauncher.adb.AdbPairing
import java.io.File
import java.io.IOException
import java.lang.reflect.Method
import java.security.SecureRandom
import javax.net.ssl.SSLSocket

/**
 * Las partidas de Android/data, con la depuración inalámbrica: lo que hace Shizuku, dentro del launcher.
 *
 * El usuario empareja el launcher una vez con el código que enseña Android (PairingService). Después, cada
 * vez que el móvil arranca y la depuración inalámbrica está encendida, el launcher se conecta a ella y deja
 * en marcha el servicio de partidas (SaveServer), que sigue aunque luego se apague. Solo se usa para eso:
 * el launcher no ofrece una consola ni ejecuta otras órdenes.
 *
 * La clave del launcher va cifrada con el Keystore (Secrets) y no entra en las copias de seguridad.
 */
object AdbAccess {
    private const val KEY = "adb-key"
    private const val PREFS = "recomp-launcher-adb"
    const val ROOT = "/storage/emulated/0"
    private const val SERVER_CLASS = "io.github.oiress.recomplauncher.SaveServer"

    /** No se ha podido: [code] lo usa la interfaz para decir qué hacer. */
    class AccessException(val code: String, message: String) : IOException(message)

    /** Hasta Android 10 la app entra sola en Android/data, con el permiso de almacenamiento de siempre. */
    val legacy: Boolean get() = Build.VERSION.SDK_INT <= 29

    /** Si este Android deja emparejar: la depuración inalámbrica es de Android 11, y su clave exportada, de la API de Android 12. */
    val supported: Boolean get() = Build.VERSION.SDK_INT >= 31 || conscryptExporter != null

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    @Synchronized
    fun key(c: Context): AdbKey {
        Secrets.get(c, KEY)?.let { s ->
            try {
                return AdbKey.fromPkcs8(Base64.decode(s, Base64.NO_WRAP))
            } catch (_: Throwable) {
            }
        }
        val k = AdbKey.generate()
        Secrets.put(c, KEY, Base64.encodeToString(k.pkcs8(), Base64.NO_WRAP))
        prefs(c).edit().putBoolean("paired", false).apply()
        return k
    }

    fun paired(c: Context): Boolean = prefs(c).getBoolean("paired", false) && Secrets.get(c, KEY) != null

    fun wirelessOn(c: Context): Boolean = Settings.Global.getInt(c.contentResolver, "adb_wifi_enabled", 0) == 1

    fun developerOn(c: Context): Boolean =
        Settings.Global.getInt(c.contentResolver, Settings.Global.DEVELOPMENT_SETTINGS_ENABLED, 0) == 1

    /** La carpeta de la app en Android/data, donde se dejan los ficheros de la comprobación con el servicio. */
    fun proofDir(c: Context): File =
        c.getExternalFilesDir(null) ?: throw AccessException("NO_STORAGE", "El almacenamiento compartido no está disponible.")

    private fun port(c: Context) = prefs(c).getInt("port", 0)

    /** Una conexión ya comprobada con el servicio de partidas, o null si no está en marcha. */
    fun client(c: Context): SaveServer.Client? {
        val p = port(c)
        if (p <= 0) return null
        return try {
            SaveServer.Client(p, proofDir(c)).open()
        } catch (e: IOException) {
            null
        }
    }

    fun running(c: Context): Boolean = client(c)?.use { true } ?: false

    /** Empareja con el código de «Vincular con código» y el puerto que anuncia Android (ver AdbMdns). */
    fun pair(c: Context, port: Int, code: String) {
        AdbPairing.pair("127.0.0.1", port, code, key(c), name(c), ::export)
        prefs(c).edit().putBoolean("paired", true).putLong("pairedAt", System.currentTimeMillis()).apply()
    }

    /** Olvida el emparejamiento: otra clave la próxima vez (la vieja se quita en «Dispositivos vinculados»). */
    fun forget(c: Context) {
        Secrets.delete(c, KEY)
        prefs(c).edit().clear().apply()
    }

    private fun name(c: Context): String = c.applicationInfo.loadLabel(c.packageManager).toString()

    private fun export(s: SSLSocket, label: String, size: Int): ByteArray =
        if (Build.VERSION.SDK_INT >= 31) {
            SSLSockets.exportKeyingMaterial(s, label, null, size)
                ?: throw AccessException("FAILED", "La conexión no ha dado la clave para emparejar.")
        } else {
            conscryptExporter?.invoke(null, s, label, null, size) as? ByteArray
                ?: throw AccessException("UNSUPPORTED", "Este Android no deja emparejar.")
        }

    /** En Android 11, la misma función de Conscrypt, que aún no era pública. */
    private val conscryptExporter: Method? by lazy {
        if (Build.VERSION.SDK_INT != 30) {
            null
        } else {
            try {
                Class.forName("com.android.org.conscrypt.Conscrypt").getMethod(
                    "exportKeyingMaterial", SSLSocket::class.java, String::class.java, ByteArray::class.java, Int::class.javaPrimitiveType
                )
            } catch (_: Throwable) {
                null
            }
        }
    }

    /**
     * Deja en marcha el servicio de partidas, si no lo está ya. Hace falta haber emparejado y que la
     * depuración inalámbrica esté encendida (el móvil, en una wifi).
     */
    @Synchronized
    fun start(c: Context) {
        if (running(c)) return
        if (!supported) throw AccessException("UNSUPPORTED", "Hace falta Android 11 o más nuevo.")
        if (!paired(c)) throw AccessException("NOT_PAIRED", "Primero hay que emparejar el launcher con la depuración inalámbrica.")
        if (!wirelessOn(c)) throw AccessException("WIRELESS_OFF", "Activa la depuración inalámbrica en las opciones de desarrollador.")
        val adbPort = AdbMdns.find(c, AdbMdns.CONNECT, 10_000)
            ?: throw AccessException("NO_PORT", "No encuentro la depuración inalámbrica: comprueba que está activada y que el móvil está en una wifi.")
        val port = 20000 + SecureRandom().nextInt(40000)
        val id = c.packageName
        val apk = c.applicationInfo.sourceDir
        val tmp = "/data/local/tmp/rl-saves"
        val version = try {
            val info = c.packageManager.getPackageInfo(id, 0)
            if (Build.VERSION.SDK_INT >= 28) info.longVersionCode.toString() else @Suppress("DEPRECATION") info.versionCode.toString()
        } catch (_: Throwable) {
            ""
        }
        val q = AdbConnection::quote
        // El nombre del proceso lleva el de la app (la de pruebas y la normal tienen cada una el suyo) y acaba en «:».
        val nice = "rl-saves:$id:"
        val log = q("$tmp/$id.log")
        // Por «shell:» sin protocolo, adbd ejecuta la orden en un pseudoterminal: al salir este shell, Android
        // manda SIGHUP a lo que siga en su grupo. El servicio se aparta al llamar a setsid, pero si el shell
        // sale antes, muere sin llegar a escuchar (pasaba con el mkdir delante). Por eso el shell espera,
        // como mucho 5 s, a que el servicio escriba que escucha.
        val launch = "mkdir -p $tmp; CLASSPATH=${q(apk)} setsid app_process /system/bin ${q("--nice-name=$nice")} $SERVER_CLASS" +
            " --port=$port ${q("--dir=${proofDir(c).path}")} --root=$ROOT ${q("--tmp=$tmp/$id")} ${q("--apk=$apk")} --version=$version" +
            " </dev/null >$log 2>&1 &" +
            " i=0; while [ \$i -lt 50 ] && ! grep -q ${q(SaveServer.READY)} $log 2>/dev/null; do sleep 0.1; i=\$((i+1)); done"
        try {
            AdbConnection("127.0.0.1", adbPort, key(c)).use { conn ->
                conn.connect()
                // Si quedó otro de esta app (con otro puerto), fuera. Va en una orden aparte: el patrón no
                // aparece tal cual en ella (lleva «\.»), así que pkill no se lleva por delante su propio shell.
                conn.shell("pkill -f ${q(nice.replace(".", "\\."))} ; true")
                conn.shell(launch)
            }
        } catch (e: AdbNotPairedException) {
            prefs(c).edit().putBoolean("paired", false).apply()
            throw AccessException("NOT_PAIRED", "La depuración inalámbrica ya no reconoce al launcher: vuelve a emparejarlo.")
        } catch (e: IOException) {
            throw AccessException("FAILED", "No he podido conectar con la depuración inalámbrica: ${e.message}")
        }
        prefs(c).edit().putInt("port", port).apply()
        val until = System.currentTimeMillis() + 15_000
        while (System.currentTimeMillis() < until) {
            if (running(c)) return
            Thread.sleep(300)
        }
        throw AccessException("FAILED", "El servicio de partidas no ha arrancado.")
    }

    fun stop(c: Context) {
        client(c)?.use { it.stop() }
    }
}
