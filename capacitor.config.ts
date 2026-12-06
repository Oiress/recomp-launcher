import type { CapacitorConfig } from '@capacitor/cli'

/**
 * App Android del launcher (Capacitor). La interfaz es src/android (React, con Vite: npm run android:web);
 * lo propio de Android (descargar, instalar el APK, ver versiones, abrir el juego) está en el plugin
 * nativo RecompNative (android/app/src/main/java/io/github/oiress/recomplauncher/).
 */
const config: CapacitorConfig = {
  appId: 'io.github.oiress.recomplauncher',
  appName: 'Recomp Launcher',
  webDir: 'out/android',
  android: {
    path: 'android',
    backgroundColor: '#0b0c1a'
  },
  plugins: {
    // fetch sigue siendo el del navegador (GitHub admite CORS). Lo que no lo admite, como el catálogo
    // público de recomplauncher.com, va por CapacitorHttp a mano (src/android/src/lib/http.ts).
    CapacitorHttp: { enabled: false },
    // Interfaz siempre oscura: iconos claros en las barras del sistema. La página usa viewport-fit=cover.
    SystemBars: { style: 'DARK', initialViewportFitValueHint: 'cover' }
  }
}

export default config
