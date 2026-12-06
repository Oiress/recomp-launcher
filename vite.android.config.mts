import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Interfaz de la app Android: src/android → out/android (lo que Capacitor mete en el APK).
const __dirname = dirname(fileURLToPath(import.meta.url))
const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as { version: string }

export default defineConfig({
  root: resolve(__dirname, 'src/android'),
  base: './',
  publicDir: false,
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared'),
      '@renderer': resolve(__dirname, 'src/renderer/src'),
      '@catalog': resolve(__dirname, 'catalog')
    }
  },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  plugins: [react()],
  build: {
    outDir: resolve(__dirname, 'out/android'),
    emptyOutDir: true,
    // WebView de Android 8 en adelante, actualizado o no del todo.
    target: 'chrome90',
    cssTarget: 'chrome90'
  },
  // npm run android:dev: la interfaz en el navegador, con el plugin nativo imitado (native-web.ts).
  // recomplauncher.com no admite CORS: en pruebas va por este proxy (en el móvil, por CapacitorHttp).
  server: {
    port: 5174,
    strictPort: true,
    proxy: { '/rlcom': { target: 'https://recomplauncher.com', changeOrigin: true, rewrite: (p) => p.replace(/^\/rlcom/, '') } }
  }
})
