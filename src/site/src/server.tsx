// Pinta la web al publicarla: qué páginas hay y el HTML de cada una. Lo usa scripts/site.mjs, en Node.
import { createHash } from 'node:crypto'
import { renderToString } from 'react-dom/server'
import { consolesOf } from '@renderer/bigpicture/catalogList'
import { consoleInfo } from '@shared/consoles'
import { App } from './App'
import { browse, EVERYTHING } from './data/browse'
import type { GameArt, GameCard, Img, SiteData, SiteGame } from './data/types'
import { link } from './lib/links'
import { BOOT, SYSTEM } from './lib/system'
import { brief, list } from './lib/text'
import type { Featured, View } from './view'

export { buildSite } from './data/site'

export interface Page {
  /** Dentro de la web: «», «juegos/», «juegos/soh/» o «404.html». */
  path: string
  title: string
  description: string
  /** La imagen que se ve al compartir el enlace (1200×630). */
  share: string
  /** El color del juego. */
  accent?: string
  /** La imagen más grande que se ve al abrirla: se pide antes que el resto. */
  hero?: Img
  updated?: string
  /** No sale en el mapa del sitio ni en los buscadores. */
  hidden?: boolean
  view: View
}

const FEATURED = 12
const MORE = 6

export function sitePages(data: SiteData, art: Record<string, GameArt>, shots: Record<string, Img>): Page[] {
  const cards = browse(
    data.games.map((g) => cardOf(g, art[g.id] ?? {})),
    EVERYTHING
  )
  const version = data.launcher.version
  const featured = featuredOf(cards, art)
  const consoles = consolesOf(cards).map(({ id, count }) => ({
    id,
    count,
    games: cards
      .filter((g) => g.console === id)
      // Delante, los que tienen carátula.
      .sort((a, b) => Number(!a.cover) - Number(!b.cover))
      .slice(0, 3)
      .map(({ name, console, cover }) => ({ name, console, ...(cover ? { cover } : {}) }))
  }))

  return [
    {
      path: '',
      title: 'Recomp Launcher: juegos de consola, nativos en tu PC',
      description:
        'Launcher gratuito para recompilaciones y decompilaciones de juegos de consola. Las instala, las prepara con tu copia, guarda tus partidas y las tiene al día. Windows, Linux, Steam Deck y Android.',
      share: 'compartir.jpg',
      accent: featured.find((g) => g.only !== 'android')?.accent,
      hero: featured.find((g) => g.only !== 'android')?.hero,
      updated: data.launcher.date,
      view: { page: 'home', launcher: data.launcher, featured, consoles, total: cards.length, shots }
    },
    {
      path: 'juegos/',
      title: 'Recompilaciones y decompilaciones para PC y Android · Recomp Launcher',
      description: brief(`${cards.length} juegos de ${list(consoles.slice(0, 5).map((c) => consoleInfo(c.id).name))} y más, revisados uno a uno: qué copia necesitan, en qué sistemas van y su última versión.`),
      share: 'compartir.jpg',
      updated: cards[0]?.updated,
      view: { page: 'games', games: cards, version }
    },
    ...data.games.map((game): Page => {
      const a = art[game.id] ?? {}
      const same = cards.filter((g) => g.console === game.console)
      const systems = [...new Set([...game.downloads.map((d) => d.platform), ...(game.proton ? (['linux'] as const) : [])])]
      return {
        path: `juegos/${game.id}/`,
        title: `${game.name}${game.project && game.project !== game.name ? ` (${game.project})` : ''}${systems.length ? ` para ${list(systems.map((s) => (s === 'linux' ? 'Linux' : SYSTEM[s])))}` : ''} · Recomp Launcher`,
        description: brief(game.description ?? `${game.name}, de ${consoleInfo(game.console).name}, nativo.`),
        share: a.og ?? 'compartir.jpg',
        accent: a.accent,
        hero: a.hero,
        updated: game.updated,
        view: { page: 'game', game, art: a, more: same.filter((g) => g.id !== game.id).slice(0, MORE), sameConsole: same.length, generatedAt: data.generatedAt, version }
      }
    }),
    {
      path: 'instalar/',
      title: 'Instalar Recomp Launcher en Windows, Linux, Steam Deck y Android',
      description: 'Descarga la última versión y sigue los pasos para tu sistema. Las siguientes llegan solas.',
      share: 'compartir.jpg',
      updated: data.launcher.date,
      view: { page: 'install', launcher: data.launcher }
    },
    {
      path: '404.html',
      title: 'Esta página no existe · Recomp Launcher',
      description: 'Esta página no existe.',
      share: 'compartir.jpg',
      hidden: true,
      view: { page: 'lost', version }
    }
  ]
}

/**
 * Los de la portada: los que se han actualizado hace menos, de los que van en el PC y, para quien la abre en un móvil, de
 * los que van en Android. Uno con aviso de antivirus se puede ver y descargar, pero la portada no lo recomienda.
 */
function featuredOf(cards: GameCard[], art: Record<string, GameArt>): Featured[] {
  const all = cards.filter((g) => !g.antivirus && g.cover && art[g.id]?.hero)
  const pc = new Set(all.filter((g) => g.platforms.includes('windows')).slice(0, FEATURED))
  const android = new Set(all.filter((g) => g.platforms.includes('android')).slice(0, FEATURED))
  return all
    .filter((g) => pc.has(g) || android.has(g))
    .map((g) => ({ ...g, hero: art[g.id].hero!, ...(pc.has(g) && android.has(g) ? {} : { only: pc.has(g) ? ('pc' as const) : ('android' as const) }) }))
}

function cardOf(g: SiteGame, art: GameArt): GameCard {
  return {
    id: g.id,
    name: g.name,
    ...(g.project ? { project: g.project } : {}),
    console: g.console,
    ...(art.cover ? { cover: art.cover } : {}),
    ...(art.accent ? { accent: art.accent } : {}),
    // Si no se ha podido saber qué trae su última versión, los sistemas de los catálogos en que está.
    platforms: g.downloads.length ? [...new Set([...g.downloads.map((d) => d.platform), ...(g.proton ? (['linux'] as const) : [])])] : [...(g.pc ? (['windows', 'linux'] as const) : []), ...(g.android ? (['android'] as const) : [])],
    ...(g.pc?.antivirus || g.android?.antivirus ? { antivirus: true } : {}),
    ...(g.updated ? { updated: g.updated } : {})
  }
}

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
/** Un JSON dentro de una etiqueta <script>: un «</script>» en un texto no la cierra. */
const inline = (v: unknown): string => JSON.stringify(v).replace(/</g, '\\u003c')
const sha = (s: string): string => `'sha256-${createHash('sha256').update(s).digest('base64')}'`

export interface DocumentOptions {
  origin: string
  css: string[]
  js: string
  fonts: string[]
  csp: boolean
}

export function renderDocument(p: Page, o: DocumentOptions): string {
  const body = renderToString(<App view={p.view} />)
  const url = o.origin + link.file(p.path)
  // Al pasar el ratón por un enlace, el navegador ya va pidiendo esa página.
  const rules = inline({ prefetch: [{ where: { href_matches: `${link.home}*` }, eagerness: 'moderate' }] })
  // Lo único que se pide fuera de la web es la última versión de un juego, a GitHub.
  const csp = [
    "default-src 'none'",
    "img-src 'self'",
    "font-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    `script-src 'self' ${sha(BOOT)} ${sha(rules)}`,
    "connect-src 'self' https://api.github.com",
    "base-uri 'none'",
    "form-action 'none'"
  ].join('; ')
  // La transición entre páginas se activa aquí y no en la hoja de estilos: si el navegador tiene que pedirla, decide antes
  // de aplicarla y no hay transición.
  const transition = '@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}'
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    o.csp && `<meta http-equiv="content-security-policy" content="${csp}">`,
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}">`,
    p.hidden ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`,
    '<meta name="theme-color" content="#0b0c1a">',
    '<meta name="color-scheme" content="dark">',
    '<meta property="og:site_name" content="Recomp Launcher">',
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="es_ES">',
    `<meta property="og:title" content="${esc(p.title.replace(/ · Recomp Launcher$/, ''))}">`,
    `<meta property="og:description" content="${esc(p.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${o.origin}${link.file(p.share)}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<link rel="icon" type="image/png" href="${link.file('icono.png')}">`,
    `<link rel="apple-touch-icon" href="${link.file('icono-180.png')}">`,
    `<style>${transition}</style>`,
    `<script>${BOOT}</script>`,
    ...o.fonts.map((f) => `<link rel="preload" as="font" type="font/woff2" href="${link.file(f)}" crossorigin>`),
    p.hero && `<link rel="preload" as="image" fetchpriority="high" imagesrcset="${p.hero.widths.map((w) => `${link.file(`${p.hero!.src}-${w}.webp`)} ${w}w`).join(', ')}" imagesizes="100vw">`,
    ...o.css.map((f) => `<link rel="stylesheet" href="${link.file(f)}">`),
    `<script type="module" src="${link.file(o.js)}"></script>`,
    `<script type="speculationrules">${rules}</script>`
  ]
  return `<!doctype html>
<html lang="es"${p.accent ? ` style="--accent:${p.accent}"` : ''}>
<head>
${head.filter(Boolean).join('\n')}
</head>
<body>
<div id="web">${body}</div>
<script type="application/json" id="datos">${inline(p.view)}</script>
</body>
</html>
`
}
