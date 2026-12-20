package io.github.oiress.recomplauncher.adb

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import java.net.NetworkInterface
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

/**
 * Busca en la red local los puertos de la depuración inalámbrica de ESTE móvil, como Shizuku (AdbMdns,
 * Apache 2.0): Android los anuncia por mDNS y cambian cada vez que se enciende. Los de otros móviles de la
 * misma wifi se descartan: solo vale un servicio cuya dirección es de este móvil.
 */
class AdbMdns(context: Context, private val type: String, private val onPort: (Int) -> Unit) {

    private val nsd = context.getSystemService(NsdManager::class.java)
    @Volatile private var running = false
    private var started = false

    private val discovery = object : NsdManager.DiscoveryListener {
        override fun onDiscoveryStarted(serviceType: String) {
            started = true
        }

        override fun onDiscoveryStopped(serviceType: String) {
            started = false
        }

        override fun onStartDiscoveryFailed(serviceType: String, errorCode: Int) {}
        override fun onStopDiscoveryFailed(serviceType: String, errorCode: Int) {}

        override fun onServiceFound(info: NsdServiceInfo) {
            if (!running) return
            @Suppress("DEPRECATION")
            try {
                nsd.resolveService(info, Resolve())
            } catch (_: Throwable) {
                // Android deja una resolución a la vez; el siguiente anuncio lo vuelve a intentar.
            }
        }

        override fun onServiceLost(info: NsdServiceInfo) {}
    }

    private inner class Resolve : NsdManager.ResolveListener {
        override fun onResolveFailed(info: NsdServiceInfo, errorCode: Int) {}

        override fun onServiceResolved(info: NsdServiceInfo) {
            @Suppress("DEPRECATION")
            val address = info.host?.hostAddress ?: return
            if (running && isLocalAddress(address) && info.port in 1..65535) onPort(info.port)
        }
    }

    fun start() {
        if (running) return
        running = true
        try {
            nsd.discoverServices(type, NsdManager.PROTOCOL_DNS_SD, discovery)
        } catch (_: Throwable) {
            running = false
        }
    }

    fun stop() {
        running = false
        if (started) {
            try {
                nsd.stopServiceDiscovery(discovery)
            } catch (_: Throwable) {
            }
        }
    }

    companion object {
        const val PAIRING = "_adb-tls-pairing._tcp"
        const val CONNECT = "_adb-tls-connect._tcp"

        fun isLocalAddress(address: String): Boolean = try {
            NetworkInterface.getNetworkInterfaces().asSequence().any { nif ->
                nif.inetAddresses.asSequence().any { it.hostAddress?.substringBefore('%') == address.substringBefore('%') }
            }
        } catch (_: Throwable) {
            false
        }

        /** Espera al primer puerto de [type] de este móvil, o null si no aparece en [timeoutMs]. */
        fun find(context: Context, type: String, timeoutMs: Long): Int? {
            val port = AtomicInteger(0)
            val done = CountDownLatch(1)
            val m = AdbMdns(context, type) { p ->
                if (port.compareAndSet(0, p)) done.countDown()
            }
            m.start()
            try {
                done.await(timeoutMs, TimeUnit.MILLISECONDS)
            } finally {
                m.stop()
            }
            return port.get().takeIf { it > 0 }
        }
    }
}
