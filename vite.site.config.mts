import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// La página web: src/site → dist/site (lo que se publica en GitHub Pages). La compila scripts/site.mjs, dos veces: el
// código del navegador y el que pinta cada página al publicarla (con --ssr).
const __dirname = dirname(fileURLToPath(import.meta.url))
const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')) as { version: string }

export default defineConfig(({ isSsrBuild }) => ({
  root: resolve(__dirname, 'src/site'),
  // https://oiress.github.io/recomp-launcher/
  base: process.env.SITE_BASE ?? '/recomp-launcher/',
  publicDir: false,
  resolve: {
    alias: [
      { find: '@shared', replacement: resolve(__dirname, 'src/shared') },
      { find: '@renderer', replacement: resolve(__dirname, 'src/renderer/src') },
      { find: /^node:(fs\/promises|path)$/, replacement: resolve(__dirname, 'src/site/src/lib/sin-node.ts') }
    ]
  },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    // assetpick.ts mira para qué procesador es el launcher: la web enseña siempre lo de x64.
    'process.arch': JSON.stringify('x64')
  },
  plugins: [react()],
  build: {
    outDir: resolve(__dirname, isSsrBuild ? 'dist/.site/ssr' : 'dist/site'),
    emptyOutDir: true,
    manifest: !isSsrBuild,
    target: 'es2022',
    // Las letras, en sus ficheros: en línea, cada página las bajaría otra vez.
    assetsInlineLimit: 0,
    rollupOptions: { input: resolve(__dirname, isSsrBuild ? 'src/site/src/server.tsx' : 'src/site/src/main.tsx') }
  }
}))
