package io.github.oiress.recomplauncher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import java.util.concurrent.ConcurrentHashMap

/** Quien espera el resultado de cada sesión de instalación (el plugin, mientras la app vive). */
object InstallBus {
    private val waiting = ConcurrentHashMap<Int, (Int, String?, String?) -> Unit>()

    fun wait(sessionId: Int, callback: (status: Int, message: String?, pkg: String?) -> Unit) {
        waiting[sessionId] = callback
    }

    fun finish(sessionId: Int, status: Int, message: String?, pkg: String?) {
        waiting.remove(sessionId)?.invoke(status, message, pkg)
    }
}

/**
 * Resultado de una sesión de PackageInstaller. Si Android pide confirmación, abre su
 * diálogo: instalar o no es siempre decisión del usuario.
 */
class InstallResultReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION = "io.github.oiress.recomplauncher.INSTALL_RESULT"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
        val sessionId = intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1)
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            val confirm: Intent? =
                if (Build.VERSION.SDK_INT >= 33) intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent::class.java)
                else @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_INTENT)
            if (confirm == null) {
                InstallBus.finish(sessionId, PackageInstaller.STATUS_FAILURE, "Android no ha pedido la confirmación.", null)
                return
            }
            confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            try {
                context.startActivity(confirm)
            } catch (t: Throwable) {
                InstallBus.finish(sessionId, PackageInstaller.STATUS_FAILURE, t.message, null)
            }
            return
        }
        InstallBus.finish(
            sessionId,
            status,
            intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE),
            intent.getStringExtra(PackageInstaller.EXTRA_PACKAGE_NAME)
        )
    }
}
