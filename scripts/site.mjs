// La página web del launcher (src/site), que se publica en GitHub Pages:
//   npm run site:dev       en el navegador, y se recarga sola al cambiar algo
//   npm run site:build     la deja en dist/site
//   npm run site:preview   sirve dist/site como en GitHub Pages
//   node scripts/site.mjs nuevo   dice si la publicada se ha quedado atrás (nuevo=si, nuevo=no)
//
// No tiene servidor, como el launcher: los juegos salen de los dos catálogos del repositorio, y sus versiones, del índice
// de releases (la rama `releases-index`). Cada página se pinta aquí, ya con todo dentro, y el navegador solo le añade lo
// que se mueve. En GitHub la compila la tarea «Página web» (.github/workflows/web.yml).
//
// Con --indice <carpeta>, el índice sale de ahí (releases.json y releases-status.json) y no de internet.
import { createServer as httpServer } from 'node:http'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseReleaseIndex, parseReleaseStatus, releaseIndexUrl, RELEASE_INDEX_FILE, RELEASE_STATUS_FILE } from '../src/shared/releaseindex.ts'
import { DEFAULT_LAUNCHER_REPO } from '../src/shared/launcher.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(root, 'dist', 'site')
const WORK = join(root, 'dist', '.site')
const ART = join(WORK, 'arte')
const CONFIG = join(root, 'vite.site.config.mts')
const BASE = process.env.SITE_BASE ?? '/recomp-launcher/'
const ORIGIN = process.env.SITE_ORIGIN ?? 'https://oiress.github.io'

const [command = 'build', ...args] = process.argv.slice(2)
const option = (name) => {
  const i = args.indexOf(name)
  return i < 0 ? undefined : args[i + 1]
}
const json = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'))

/* ------------------------------ de dónde salen los datos ------------------------------ */

async function get(url) {
  let last
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30_000) })
      if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`)
      return await r.json()
    } catch (err) {
      last = err
    }
  }
  throw last
}

/** El índice de releases. Sin él no hay web: mejor la de antes que una sin descargas. */
async function releases() {
  const dir = option('--indice')
  const read = (file) => (dir ? JSON.parse(readFileSync(join(dir, file), 'utf8')) : get(releaseIndexUrl(DEFAULT_LAUNCHER_REPO, file)))
  const [status, index] = await Promise.all([read(RELEASE_STATUS_FILE), read(RELEASE_INDEX_FILE)])
  const s = parseReleaseStatus(status)
  const i = parseReleaseIndex(index)
  if (!s || !i) throw new Error('El índice de releases no se entiende.')
  return { index: i, generatedAt: s.generatedAt }
}

/**
 * Las releases de los juegos que no están en GitHub (Longshot, en un Gitea): el índice no las trae. Se preguntan a su
 * servidor, sin sesión. Si no contesta, las de la última vez; si no hay, la ficha lleva a su página de descargas.
 */
async function otherForges(entries) {
  const file = join(WORK, 'otras-releases.json')
  const saved = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  const out = {}
  for (const e of entries) {
    const key = `${e.host}/${e.repo}`.toLowerCase()
    try {
      out[key] = await get(`https://${e.host}/api/v1/repos/${e.repo}/releases?limit=15${e.prerelease ? '' : '&pre-release=false'}`)
    } catch (err) {
      console.log(`  ${key}: ${err.message}`)
      if (saved[key]) out[key] = saved[key]
    }
  }
  await mkdir(WORK, { recursive: true })
  await writeFile(file, JSON.stringify(out))
  return out
}

/** Todo lo que se ve en la web: los juegos con sus descargas, el launcher y las imágenes (que se dejan en `out`). */
async function content(site, out) {
  const pc = json('catalog/catalog.json')
  const android = json('catalog/android.json')
  const [{ index, generatedAt }, others] = await Promise.all([
    releases(),
    otherForges([...pc.recomps, ...(pc.fromLauncher ?? []).flatMap((g) => g.recomps)].filter((e) => e.host))
  ])
  const data = site.buildSite({ pc, android, index, generatedAt, others })
  await mkdir(out, { recursive: true })
  // Aquí y no arriba: usa sharp, y «nuevo» se ejecuta sin haber instalado nada.
  const { gameArt, icons, shots } = await import('./site-art.mjs')
  const src = join(root, 'src', 'site')
  const [art, captures] = await Promise.all([
    gameArt(data.games, { out, cache: ART, wordmark: join(src, 'wordmark.png') }),
    shots(join(src, 'capturas'), { out, cache: ART }),
    icons({ icon: join(root, 'build', 'icon.png'), share: join(src, 'capturas', 'biblioteca.webp'), out })
  ])
  const none = data.games.filter((g) => !g.downloads.length).map((g) => g.id)
  console.log(`  ${data.games.length} juegos${none.length ? ` (sin descarga: ${none.join(', ')})` : ''}, launcher ${data.launcher.version}, índice de ${data.generatedAt}`)
  return { data, art, captures }
}

/* ------------------------------ compilarla ------------------------------ */

async function build() {
  const { build: vite } = await import('vite')
  const t = Date.now()
  await rm(OUT, { recursive: true, force: true })
  await vite({ configFile: CONFIG, logLevel: 'warn' })
  await vite({ configFile: CONFIG, logLevel: 'warn', build: { ssr: true } })
  const site = await import(`${pathToFileURL(join(WORK, 'ssr', 'server.mjs')).href}?${Date.now()}`)

  const manifest = JSON.parse(await readFile(join(OUT, '.vite', 'manifest.json'), 'utf8'))
  await rm(join(OUT, '.vite'), { recursive: true, force: true })
  const entry = Object.values(manifest).find((m) => m.isEntry)
  const styles = entry.css ?? []
  // Las letras que se ven nada más abrir: la de los títulos y la del texto, solo con los caracteres latinos.
  const fonts = (await readdir(join(OUT, 'assets'))).filter((f) => /^(fredoka|figtree)-latin-wght-normal.*\.woff2$/.test(f)).map((f) => `assets/${f}`)

  const { data, art, captures } = await content(site, OUT)
  await (await import('./site-art.mjs')).prune(ART)
  const pages = site.sitePages(data, art, captures)
  for (const page of pages) {
    const file = join(OUT, page.path.endsWith('.html') ? page.path : join(page.path, 'index.html'))
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, site.renderDocument(page, { origin: ORIGIN, css: styles, js: entry.file, fonts, csp: true }))
  }

  const listed = pages.filter((p) => !p.hidden)
  await writeFile(
    join(OUT, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed
      .map((p) => `  <url><loc>${ORIGIN}${BASE}${p.path}</loc>${p.updated ? `<lastmod>${p.updated.slice(0, 10)}</lastmod>` : ''}</url>`)
      .join('\n')}\n</urlset>\n`
  )
  await writeFile(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}${BASE}sitemap.xml\n`)
  // Para saber si lo publicado sigue al día (web.yml): de qué índice y de qué commit es.
  await writeFile(join(OUT, 'version.json'), JSON.stringify({ revision: data.revision, commit: process.env.GITHUB_SHA ?? null, launcher: data.launcher.version, generatedAt: data.generatedAt }))
  console.log(`  ${pages.length} páginas en dist/site, en ${((Date.now() - t) / 1000).toFixed(1)} s`)
}

/** Si hay algo que publicar: otro índice de releases u otro commit que los de la web publicada (su version.json). */
async function news() {
  const [{ index }, now] = await Promise.all([releases(), get(`${ORIGIN}${BASE}version.json`).catch(() => undefined)])
  console.log(`nuevo=${now?.revision === index.revision && now?.commit === process.env.GITHUB_SHA ? 'no' : 'si'}`)
}

/* ------------------------------ verla ------------------------------ */

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8'
}

/** Un fichero de una carpeta, sin salir de ella. */
async function fileIn(dir, path) {
  const file = normalize(join(dir, path))
  if (file !== dir && !file.startsWith(dir + sep)) return undefined
  const s = await stat(file).catch(() => undefined)
  return s?.isFile() ? file : undefined
}

async function send(res, file, status = 200) {
  const body = await readFile(file)
  res.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', etag: `"${createHash('sha1').update(body).digest('hex')}"`, 'cache-control': 'no-cache' })
  res.end(body)
}

const port = Number(option('--puerto') ?? 5180)

/** dist/site tal como la sirve GitHub Pages: bajo su carpeta, con index.html y con su 404. */
async function preview() {
  if (!existsSync(join(OUT, 'index.html'))) throw new Error('Falta dist/site: ejecuta antes npm run site:build.')
  const server = httpServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost')
    const path = decodeURIComponent(pathname)
    if (!path.startsWith(BASE)) {
      if (path === '/') return res.writeHead(302, { location: BASE }).end()
      return res.writeHead(404).end()
    }
    const rel = path.slice(BASE.length)
    const file = (await fileIn(OUT, rel.endsWith('/') || !rel ? `${rel}index.html` : rel)) ?? undefined
    if (file) return send(res, file)
    if (rel && !rel.endsWith('/') && (await fileIn(OUT, `${rel}/index.html`))) return res.writeHead(301, { location: `${path}/` }).end()
    return send(res, join(OUT, '404.html'), 404)
  })
  server.listen(port, '127.0.0.1', () => console.log(`  http://127.0.0.1:${server.address().port}${BASE}`))
}

/** La web según se escribe: cada página se pinta al pedirla, con los datos de verdad. */
async function dev() {
  const { createServer } = await import('vite')
  const server = httpServer()
  const vite = await createServer({ configFile: CONFIG, appType: 'custom', server: { middlewareMode: true, hmr: { server } } })
  const media = join(WORK, 'dev')
  const { data, art, captures } = await content(await vite.ssrLoadModule('/src/server.tsx'), media)
  server.on('request', async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost')
    const rel = decodeURIComponent(pathname).slice(BASE.length)
    if (pathname === '/') return res.writeHead(302, { location: BASE }).end()
    const image = pathname.startsWith(BASE) && (await fileIn(media, rel))
    if (image) return send(res, image)
    vite.middlewares(req, res, async () => {
      try {
        const site = await vite.ssrLoadModule('/src/server.tsx')
        const pages = site.sitePages(data, art, captures)
        const page = pages.find((p) => p.path === rel) ?? pages.find((p) => p.path === '404.html')
        // Solo lo que Vite añade a la cabecera: con la página entera, pondría BASE otra vez delante de cada dirección.
        const [, tags] = /<head>(.*)<\/head>/s.exec(await vite.transformIndexHtml('/', '<!doctype html><html><head></head><body></body></html>'))
        const html = site.renderDocument(page, { origin: ORIGIN, css: [], js: 'src/main.tsx', fonts: [], csp: false }).replace('<head>', () => `<head>${tags}`)
        res.writeHead(page.path === '404.html' ? 404 : 200, { 'content-type': TYPES['.html'] }).end(html)
      } catch (err) {
        vite.ssrFixStacktrace(err)
        console.error(err)
        res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(err.stack)
      }
    })
  })
  server.listen(port, '127.0.0.1', () => console.log(`  http://127.0.0.1:${server.address().port}${BASE}`))
}

const commands = { build, dev, preview, nuevo: news }
if (!commands[command]) {
  console.error('Uso: node scripts/site.mjs build | dev | preview | nuevo [--indice <carpeta>] [--puerto <número>]')
  process.exit(1)
}
await commands[command]()
