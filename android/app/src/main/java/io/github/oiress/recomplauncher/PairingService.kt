package io.github.oiress.recomplauncher

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.RemoteInput
import io.github.oiress.recomplauncher.adb.AdbMdns
import io.github.oiress.recomplauncher.adb.AdbWrongCodeException
import java.io.IOException
import java.util.concurrent.Executors

/**
 * Emparejar el launcher con la depuración inalámbrica, desde un aviso: el código sale en los ajustes de
 * Android («Vincular dispositivo con código de vinculación») y, si se sale de esa pantalla, deja de valer.
 * Así que el aviso se queda a la vista y el código se escribe en él, como en Shizuku. El código lo
 * escribe siempre el usuario.
 *
 * Al emparejar, la depuración inalámbrica está encendida: se aprovecha para dejar en marcha el servicio
 * de partidas (AdbAccess.start).
 */
class PairingService : Service() {

    private val main = Handler(Looper.getMainLooper())
    private val worker = Executors.newSingleThreadExecutor()
    private var mdns: AdbMdns? = null
    @Volatile private var port = 0
    @Volatile private var busy = false

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            START -> begin()
            CODE -> {
                val code = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(INPUT)?.toString()
                if (code != null) code(code)
            }
            CANCEL -> finish("cancelled", null)
            else -> stopSelf()
        }
        return START_NOT_STICKY
    }

    private fun begin() {
        channel(this)
        val n = build(
            getString(R.string.adb_pair_searching_title),
            getString(R.string.adb_pair_searching_text),
            input = true,
            alert = false
        )
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE)
        } else {
            startForeground(NOTIFICATION, n)
        }
        report("searching", null)
        mdns?.stop()
        mdns = AdbMdns(this, AdbMdns.PAIRING) { p -> main.post { found(p) } }.also { it.start() }
    }

    private fun found(p: Int) {
        if (port == p || busy) return
        port = p
        report("found", null)
        show(getString(R.string.adb_pair_code_title), getString(R.string.adb_pair_code_text), input = true, alert = true)
    }

    private fun code(code: String) {
        if (busy) return
        busy = true
        show(getString(R.string.adb_pair_working_title), getString(R.string.adb_pair_working_text), input = false, alert = false)
        report("pairing", null)
        worker.execute {
            try {
                var p = port
                val until = System.currentTimeMillis() + 10_000
                while (p == 0 && System.currentTimeMillis() < until) {
                    Thread.sleep(250)
                    p = port
                }
                if (p == 0) throw IOException(getString(R.string.adb_pair_no_port))
                AdbAccess.pair(this, p, code)
            } catch (e: AdbWrongCodeException) {
                main.post { again(getString(R.string.adb_pair_wrong_code)) }
                return@execute
            } catch (e: Throwable) {
                main.post { again(getString(R.string.adb_pair_failed, e.message ?: e.javaClass.simpleName)) }
                return@execute
            }
            report("paired", null)
            main.post { show(getString(R.string.adb_pair_starting_title), getString(R.string.adb_pair_starting_text), input = false, alert = false) }
            val error = try {
                AdbAccess.start(this)
                null
            } catch (e: Throwable) {
                e.message ?: e.javaClass.simpleName
            }
            main.post { finish(if (error == null) "ready" else "paired", error) }
        }
    }

    private fun again(message: String) {
        busy = false
        report("retry", message)
        show(getString(R.string.adb_pair_code_title), message, input = true, alert = true)
    }

    /** Cierra el aviso del servicio y deja uno normal con el resultado. */
    private fun finish(state: String, error: String?) {
        mdns?.stop()
        mdns = null
        report(state, error)
        stopForeground(STOP_FOREGROUND_REMOVE)
        val text = when (state) {
            "ready" -> getString(R.string.adb_pair_ready)
            "paired" -> getString(R.string.adb_pair_paired_not_started, error ?: "")
            "timeout" -> getString(R.string.adb_pair_timeout)
            else -> null
        }
        if (text != null) {
            val n = NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_launcher_monochrome)
                .setContentTitle(getString(R.string.adb_pair_result_title))
                .setContentText(text)
                .setStyle(NotificationCompat.BigTextStyle().bigText(text))
                .setContentIntent(openApp())
                .setAutoCancel(true)
                .build()
            manager().notify(RESULT, n)
        }
        stopSelf()
    }

    @Deprecated("Android 14")
    override fun onTimeout(startId: Int) {
        finish("timeout", null)
    }

    override fun onTimeout(startId: Int, fgsType: Int) {
        finish("timeout", null)
    }

    override fun onDestroy() {
        mdns?.stop()
        worker.shutdown()
        super.onDestroy()
    }

    private fun show(title: String, text: String, input: Boolean, alert: Boolean) {
        manager().notify(NOTIFICATION, build(title, text, input, alert))
    }

    private fun build(title: String, text: String, input: Boolean, alert: Boolean): Notification {
        val b = NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_launcher_monochrome)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setOngoing(true)
            .setOnlyAlertOnce(!alert)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setContentIntent(openApp())
        if (input) {
            val remote = RemoteInput.Builder(INPUT).setLabel(getString(R.string.adb_pair_input_label)).build()
            // Mutable: Android escribe en él lo que teclea el usuario. Va dirigido a este servicio y a nadie más.
            val pi = PendingIntent.getService(
                this, 1, Intent(this, PairingService::class.java).setAction(CODE),
                PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
            )
            b.addAction(
                NotificationCompat.Action.Builder(R.drawable.ic_launcher_monochrome, getString(R.string.adb_pair_input_action), pi)
                    .addRemoteInput(remote)
                    .setAllowGeneratedReplies(false)
                    .build()
            )
        }
        val cancel = PendingIntent.getService(
            this, 2, Intent(this, PairingService::class.java).setAction(CANCEL),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        b.addAction(NotificationCompat.Action.Builder(0, getString(R.string.adb_pair_cancel), cancel).build())
        return b.build()
    }

    private fun openApp(): PendingIntent = PendingIntent.getActivity(
        this, 3, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    private fun manager() = getSystemService(NotificationManager::class.java)

    private fun report(state: String, message: String?) {
        last = state to message
        main.post { listener?.invoke(state, message) }
    }

    companion object {
        private const val START = "io.github.oiress.recomplauncher.PAIR_START"
        private const val CODE = "io.github.oiress.recomplauncher.PAIR_CODE"
        private const val CANCEL = "io.github.oiress.recomplauncher.PAIR_CANCEL"
        private const val INPUT = "code"
        const val CHANNEL = "adb-pairing"
        private const val NOTIFICATION = 7301
        private const val RESULT = 7302

        /** Lo que va pasando, para la interfaz: searching, found, pairing, retry, paired, ready, timeout o cancelled. */
        @Volatile var listener: ((String, String?) -> Unit)? = null
        @Volatile var last: Pair<String, String?>? = null

        fun channel(c: Context) {
            val nm = c.getSystemService(NotificationManager::class.java)
            if (nm.getNotificationChannel(CHANNEL) == null) {
                val ch = NotificationChannel(CHANNEL, c.getString(R.string.adb_pair_channel), NotificationManager.IMPORTANCE_HIGH)
                ch.description = c.getString(R.string.adb_pair_channel_text)
                nm.createNotificationChannel(ch)
            }
        }

        fun start(c: Context) {
            val i = Intent(c, PairingService::class.java).setAction(START)
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i) else c.startService(i)
        }
    }
}
