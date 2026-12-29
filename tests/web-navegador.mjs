// La página web compilada (dist/site), en un navegador de verdad y sin ventana:
//   npm run site:build
//   node tests/web-navegador.mjs [--solo <texto>]
//
// La sirve como GitHub Pages y la usa como quien la visita. Nada sale a internet: lo que se pide fuera se apunta y se
// corta, también las descargas (así se sabe qué fichero bajaría cada botón) y las consultas a GitHub, que contesta esta
// prueba. Usa el Edge de Windows o el Chrome del sistema (WEB_NAVEGADOR=chrome). Es lo último que hace la tarea «Página
// web» antes de publicar: si falla, se queda la web que había.
import assert from 'node:assert/strict'
import { AsyncLocalStorage } from 'node:async_hooks'
import { spawn } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SITE = join(root, 'dist', 'site')
const args = process.argv.slice(2)
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const ONLY = option('--solo')

const version = JSON.parse(readFileSync(join(SITE, 'version.json'), 'utf8'))
const html = (path) => readFileSync(join(SITE, path, path.endsWith('.html') ? '' : 'index.html'), 'utf8')
/** Lo que lleva dentro una página: con lo que se pinta. */
const view = (path) => JSON.parse(/<script type="application\/json" id="datos">(.*?)<\/script>/s.exec(html(path))[1])

const { launcher, featured } = view('')
const { games } = view('juegos')
const pages = ['', 'juegos/', 'instalar/', ...games.map((g) => `juegos/${g.id}/`)]
const flagged = games.find((g) => g.antivirus && g.platforms.includes('windows')).id
const clean = games.find((g) => !g.antivirus && g.platforms.includes('windows') && view(`juegos/${g.id}`).game.pc?.source.host === undefined).id
const file = (path, so) => (path === 'launcher' ? launcher : view(`juegos/${path}`).game).downloads.find((d) => d.platform === so)

/* ------------------------------ el servidor y el navegador ------------------------------ */

const server = spawn(process.execPath, [join(root, 'scripts', 'site.mjs'), 'preview', '--puerto', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, NODE_NO_WARNINGS: '1' } })
const BASE = await new Promise((ok, no) => {
  server.stdout.on('data', (d) => /http:\S+/.exec(d) && ok(/http:\S+/.exec(d)[0]))
  server.on('exit', () => no(new Error('No se ha podido servir dist/site.')))
})
const HOME = new URL(BASE).pathname
const browser = await chromium.launch({ channel: process.env.WEB_NAVEGADOR ?? (process.platform === 'win32' ? 'msedge' : 'chrome') })

const AGENTS = {
  windows: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' },
  linux: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' },
  android: { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } },
  mac: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15' }
}
const PLATFORM = { windows: 'Win32', linux: 'Linux x86_64', android: 'Linux armv81', mac: 'MacIntel' }

/**
 * Una página nueva. `later`: cuántas horas han pasado desde que se generó el índice (con más de dos, la ficha de un juego
 * pregunta a GitHub). `github`: lo que contesta la API a cada repositorio.
 */
async function open(path, { so = 'windows', later = 0.1, github, quiet = [], ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 800 }, locale: 'es-ES', ...AGENTS[so], ...options })
  const p = await context.newPage()
  p.outside = []
  p.errors = []
  opened.getStore().push(p)
  await context.route(
    (url) => url.origin !== new URL(BASE).origin,
    (route) => {
      const url = route.request().url()
      p.outside.push(url)
      if (url.startsWith('https://api.github.com/')) {
        const repo = /repos\/([^/]+\/[^/]+)\//.exec(url)[1].toLowerCase()
        const list = github?.[repo]
        return route.fulfill({ status: list ? 200 : 403, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(list ?? { message: 'API rate limit exceeded' }) })
      }
      // Un fichero de una release: se guarda, y la página sigue donde estaba.
      if (url.includes('/releases/download/')) return route.fulfill({ status: 200, headers: { 'content-disposition': 'attachment' }, contentType: 'application/octet-stream', body: 'de mentira' })
      return route.abort()
    }
  )
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !quiet.some((q) => m.text().includes(q)) && p.errors.push(m.text()))
  p.on('pageerror', (e) => p.errors.push(`${e}`))
  if (options.javaScriptEnabled !== false) {
    // El sistema, sin lo que diga el navegador de verdad, y la hora, contada desde el índice.
    await p.addInitScript((platform) => {
      Object.defineProperty(navigator, 'platform', { get: () => platform })
      Object.defineProperty(navigator, 'userAgentData', { get: () => undefined })
    }, PLATFORM[so])
    await p.clock.setFixedTime(new Date(Date.parse(version.generatedAt) + later * 3600_000))
  }
  await p.goto(BASE + path, { waitUntil: 'load' })
  if (options.javaScriptEnabled !== false) await ready(p)
  return p
}

/** Las páginas que ha abierto cada prueba: al acabarla, ninguna puede haber dejado un error. */
const opened = new AsyncLocalStorage()

/** Cuando React ya se ha hecho cargo de la página: antes, un clic no haría nada. */
const ready = (p) => p.waitForFunction(() => Object.keys(document.getElementById('web') ?? {}).some((k) => k.startsWith('__reactContainer')))

/** Las descargas que ha pedido el navegador. */
const downloads = (p) => p.outside.filter((u) => !u.startsWith('https://api.github.com/'))
const at = (p) => p.url().slice(BASE.length)
// En los servidores de GitHub, que van más lentos, se espera más antes de darlo por perdido.
const PATIENCE = process.env.CI ? 3 : 1
const until = async (fn, what, wait = 5000) => {
  const ms = wait * PATIENCE
  const end = Date.now() + ms
  let last
  do {
    try {
      last = await fn()
      if (last) return last
    } catch (err) {
      last = err
    }
    await new Promise((r) => setTimeout(r, 50))
  } while (Date.now() < end)
  throw new Error(`${what} (a los ${ms} ms: ${last instanceof Error ? last.message : JSON.stringify(last)})`)
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

const tests = []
const test = (name, fn) => tests.push({ name, fn })

/* ------------------------------ todas las páginas ------------------------------ */

test('ningún enlace, imagen ni ancla rotos', () => {
  const files = new Set(readdirSync(SITE, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(SITE.length + 1).replace(/\\/g, '/')))
  const missing = new Set()
  const ids = new Map()
  const idsOf = (path) => {
    if (!ids.has(path)) ids.set(path, new Set([...html(path).matchAll(/ id="([^"]+)"/g)].map((m) => m[1])))
    return ids.get(path)
  }
  const look = (from, url) => {
    const u = new URL(url.replace(/&amp;/g, '&'), new URL(`${HOME}${from}`, 'https://oiress.github.io'))
    if (u.origin !== 'https://oiress.github.io') return
    if (!u.pathname.startsWith(HOME)) return missing.add(`${from}: ${url}`)
    const path = decodeURIComponent(u.pathname.slice(HOME.length))
    const target = path === '' || path.endsWith('/') ? `${path}index.html` : path
    if (!files.has(target)) return missing.add(`${from}: ${url}`)
    // `#buscar` lo pone la página al abrirse; las demás anclas tienen que estar.
    if (u.hash && !idsOf(path).has(u.hash.slice(1))) missing.add(`${from}: ${url} (sin esa ancla)`)
  }
  for (const path of [...pages, '404.html']) {
    const page = html(path)
    for (const [, url] of page.matchAll(/ (?:href|src)="([^"]+)"/g)) look(path, url)
    for (const [, set] of page.matchAll(/ (?:srcset|imagesrcset)="([^"]+)"/gi)) for (const one of set.split(', ')) look(path, one.split(' ')[0])
    for (const [, url] of page.matchAll(/ content="(https:\/\/oiress\.github\.io[^"]+)"/g)) look(path, url)
  }
  for (const f of files) if (f.endsWith('.css')) for (const [, url] of readFileSync(join(SITE, f), 'utf8').matchAll(/url\(([^)"']+)\)/g)) if (!url.startsWith('data:')) look(f.replace(/[^/]+$/, ''), url)
  assert.deepEqual([...missing], [])
  // En el mapa del sitio están todas, y la de error, no.
  const map = [...readFileSync(join(SITE, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/oiress\.github\.io\/recomp-launcher\/([^<]*)</g)].map((m) => m[1])
  assert.deepEqual(map.sort(), [...pages].sort())
})

const WIDTHS = [1920, 1366, 1080, 820, 390, 360, 320]
/** Lo que se sale por la derecha de la pantalla, salvo lo que está dentro de algo que se desplaza o que lo recorta. */
const spills = () => {
  const w = document.documentElement.clientWidth
  const inside = (el) => {
    for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) if (getComputedStyle(x).overflowX !== 'visible') return true
    return false
  }
  const bad = [...document.body.querySelectorAll('*')].filter((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.right > w + 1 && getComputedStyle(el).position !== 'fixed' && !el.closest('[aria-hidden="true"], .visor__luz') && !inside(el)
  })
  return [...(document.documentElement.scrollWidth > w ? [`la página mide ${document.documentElement.scrollWidth}`] : []), ...bad.slice(0, 3).map((el) => `${el.tagName}.${el.className}`)]
}
const PARTS = 4
for (let part = 0; part < PARTS; part++)
  test(`las páginas se abren sin errores y caben en cualquier ancho (${part + 1} de ${PARTS})`, async () => {
    const p = await open('404.html')
    const wrong = []
    for (const path of [...pages, 'no-existe/'].filter((_, i) => i % PARTS === part)) {
      await p.setViewportSize({ width: WIDTHS[0], height: 900 })
      const res = await p.goto(BASE + path, { waitUntil: 'load' })
      if (res.status() !== (path === 'no-existe/' ? 404 : 200)) wrong.push(`${path}: HTTP ${res.status()}`)
      await ready(p)
      for (const width of WIDTHS) {
        await p.setViewportSize({ width, height: 900 })
        for (const s of await p.evaluate(spills)) wrong.push(`${path} a ${width}: ${s}`)
      }
      const broken = await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth && i.loading !== 'lazy').map((i) => i.src))
      if (broken.length) wrong.push(`${path}: imágenes rotas ${broken}`)
      const heads = await p.evaluate(() => document.querySelectorAll('h1').length)
      if (heads !== 1) wrong.push(`${path}: ${heads} títulos principales`)
      // Un 404 de verdad lo apunta el propio navegador.
      const errors = p.errors.splice(0).filter((e) => path !== 'no-existe/' || !/404/.test(e))
      if (errors.length) wrong.push(`${path}: ${errors.join(' | ')}`)
    }
    assert.deepEqual(wrong, [])
    assert.deepEqual(p.outside, [], 'nada se pide fuera al abrirlas')
  })

/* ------------------------------ la portada ------------------------------ */

const chosen = (p) => p.locator('.ficha.is-on').getAttribute('data-id')
/** El juego del fondo que se ve: el de la última capa que ya ha aparecido. */
const behind = (p) => p.evaluate(() => /arte\/(.+)-fondo-/.exec([...document.querySelectorAll('.fondo--hero img.is-ready')].at(-1)?.currentSrc)?.[1])
const inView = (p, sel) =>
  p.evaluate((s) => {
    const r = document.querySelector(s).getBoundingClientRect()
    return r.left >= -1 && r.right <= innerWidth + 1
  }, sel)
const row = (so) => featured.filter((g) => g.only !== (so === 'android' ? 'pc' : 'android')).map((g) => g.id)

test('la fila de la portada, con las flechas: el elegido se ve, y su nombre, su color y su fondo son los suyos', async () => {
  const p = await open('')
  const ids = row('windows')
  assert.equal(await chosen(p), ids[0])
  for (let i = 1; i < ids.length; i++) {
    await p.keyboard.press('ArrowRight')
    assert.equal(await chosen(p), ids[i])
    await until(() => inView(p, '.ficha.is-on'), `${ids[i]} no se ve`)
  }
  const last = featured.find((g) => g.id === ids.at(-1))
  await until(async () => (await behind(p)) === last.id, 'el fondo no es el del elegido')
  if (last.accent) assert.equal(await p.evaluate(() => document.documentElement.style.getPropertyValue('--accent')), last.accent)
  assert.equal(await p.evaluate(() => document.activeElement.dataset.id), last.id)
  // El último es «Ver los N»; más allá no hay nada, y vuelve por donde ha venido.
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowRight')
  assert.equal(await p.evaluate(() => document.activeElement.className), 'ficha ficha--todos')
  await p.keyboard.press('ArrowLeft')
  assert.equal(await p.evaluate(() => document.activeElement.dataset.id), last.id)
  await p.keyboard.press('Enter')
  await until(() => at(p) === `juegos/${last.id}/`, 'Intro no abre la ficha')
})

for (const waits of [[30, 60, 120, 160, 220], [350], [500], [800]])
  test(`el fondo es siempre el del elegido, también al pasar a otro y volver enseguida (pausas de ${waits.join(', ')} ms)`, async () => {
    const p = await open('')
    const wrong = []
    for (const wait of waits) {
      for (const keys of [
        ['ArrowRight', 'ArrowLeft', 'ArrowRight'],
        ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowLeft'],
        ['ArrowRight', 'ArrowLeft']
      ]) {
        for (const k of keys) {
          await p.keyboard.press(k)
          await pause(wait)
        }
        const id = await chosen(p)
        await until(async () => (await behind(p)) === id, `con pausas de ${wait} ms, detrás de ${id}`, 3000).catch((e) => wrong.push(e.message))
      }
    }
    // Y no se amontonan capas: al parar queda una.
    await until(() => p.evaluate(() => document.querySelectorAll('.fondo--hero img').length === 1), 'quedan capas de más')
    assert.deepEqual(wrong, [])
  })

test('con el ratón encima cambia de juego, y el clic abre su ficha', async () => {
  const p = await open('')
  const id = row('windows')[2]
  await p.locator(`.ficha[data-id="${id}"]`).hover()
  assert.equal(await chosen(p), id)
  await p.locator(`.ficha[data-id="${id}"]`).click()
  await until(() => at(p) === `juegos/${id}/`, 'el clic no abre la ficha')
})

test('la rueda baja por la página, también encima de la fila, de una captura y de las consolas', async () => {
  const p = await open('')
  for (const sel of ['.fila', '.visor__marco', '.tira', '.consolas__lista']) {
    await p.locator(sel).evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + window.scrollY - 250, behavior: 'instant' }))
    const box = await p.locator(sel).boundingBox()
    await p.mouse.move(box.x + Math.min(box.width, 1200) / 2, 350)
    const from = await p.evaluate(() => window.scrollY)
    await p.mouse.wheel(0, 120)
    await until(async () => (await p.evaluate(() => window.scrollY)) >= from + 100, `encima de ${sel} no baja`)
  }
})

for (const [so, name] of [
  ['windows', 'Windows'],
  ['linux', 'Linux y Steam Deck'],
  ['android', 'Android'],
  ['mac', 'Windows']
])
  test(`desde ${so}, el botón grande es el de ${name}`, async () => {
    const p = await open('', { so })
    const wide = await p.evaluate(() => [...document.querySelectorAll('.hero .get')].filter((e) => getComputedStyle(e.querySelector('.get__long')).display !== 'none').map((e) => e.innerText.trim()))
    assert.deepEqual(wide, [`Descargar para ${name}`])
    assert.match(await p.locator('h1').innerText(), so === 'android' ? /en tu móvil$/ : /en tu PC$/)
    const visible = await p.evaluate(() => [...document.querySelectorAll('.ficha[data-id]')].filter((e) => e.offsetParent).map((e) => e.dataset.id))
    assert.deepEqual(visible, row(so))
    assert.equal(await chosen(p), row(so)[0])
  })

/* ------------------------------ las capturas ------------------------------ */

test('las capturas: cada una sale con su título, también con el teclado, y a pantalla completa', async () => {
  const p = await open('')
  const tabs = p.locator('.tira__item')
  const n = await tabs.count()
  assert.equal(n, 7)
  const big = () => p.evaluate(() => [...document.querySelectorAll('.toma.is-ready img')].map((i) => /capturas\/(.+?)-\d+\.webp/.exec(i.currentSrc)?.[1]).at(-1))
  const seen = new Set()
  await tabs.first().scrollIntoViewIfNeeded()
  for (let i = n - 1; i >= 0; i--) {
    await tabs.nth(i).click()
    const id = (await tabs.nth(i).getAttribute('id')).replace('visor-', '')
    await until(async () => (await big())?.startsWith(id), `no sale la captura ${id}`)
    seen.add(await p.locator('#visor-title').innerText())
    assert.equal(await tabs.nth(i).getAttribute('aria-selected'), 'true')
  }
  assert.equal(seen.size, n)
  // Desde la primera (la que queda elegida), hacia abajo y al final.
  await p.keyboard.press('ArrowDown')
  assert.equal(await p.evaluate(() => document.activeElement.id), await tabs.nth(1).getAttribute('id'))
  await p.keyboard.press('End')
  assert.equal(await tabs.nth(n - 1).getAttribute('aria-selected'), 'true')
  await p.locator('.ampliar').focus()
  await p.keyboard.press('Enter')
  await until(() => p.locator('dialog.ampliada[open]').count(), 'no se amplía')
  const alt = () => p.locator('.ampliada__in img').first().getAttribute('alt')
  const before = await alt()
  await p.keyboard.press('ArrowRight')
  await until(async () => (await alt()) !== before, 'la flecha no pasa a la siguiente')
  await p.keyboard.press('Escape')
  await until(async () => (await p.locator('dialog[open]').count()) === 0, 'Escape no la cierra')
  // La captura de debajo ha cambiado también. El foco vuelve a ella, y sigue ahí cuando la de antes se quita.
  const focused = () => p.evaluate(() => document.activeElement.matches('.ampliar'))
  await until(focused, 'el foco no vuelve a la captura')
  await until(async () => (await p.locator('.toma').count()) === 1 && (await big()) !== undefined, 'queda la captura de antes')
  assert.ok(await focused(), 'el foco se pierde al quitarse la captura de antes')
})

/* ------------------------------ los juegos ------------------------------ */

const names = (p) => p.evaluate(() => [...document.querySelectorAll('.rejilla .carta')].map((a) => a.getAttribute('href').split('/').at(-2)))

test('los filtros: consola, sistema, orden y búsqueda, en la dirección y al volver', async () => {
  const p = await open('juegos/')
  assert.equal((await names(p)).length, games.length)
  const some = games[0].console
  await p.locator(`.conbar__item[title]`).first().click()
  await until(() => at(p).startsWith('juegos/?consola='), 'la consola no va a la dirección')
  const id = new URL(p.url()).searchParams.get('consola')
  assert.deepEqual((await names(p)).sort(), games.filter((g) => g.console === id).map((g) => g.id).sort())
  // Pulsar la misma la quita.
  await p.locator('.conbar__item[aria-pressed="true"]').click()
  await until(() => at(p) === 'juegos/', 'no se quita la consola')

  await p.getByRole('button', { name: 'Android' }).click()
  await p.getByRole('button', { name: 'A-Z' }).click()
  await until(() => at(p) === 'juegos/?sistema=android&orden=az', 'el sistema y el orden no van a la dirección')
  const list = await names(p)
  assert.deepEqual([...list].sort(), games.filter((g) => g.platforms.includes('android')).map((g) => g.id).sort())
  const titles = await p.locator('.carta__name').allInnerTexts()
  assert.deepEqual(titles, [...titles].sort(new Intl.Collator('es', { numeric: true, sensitivity: 'base' }).compare))

  // Entrar en uno y volver: sigue igual y en el mismo sitio.
  await p.locator('.carta').nth(8).scrollIntoViewIfNeeded()
  await p.locator('.carta').nth(8).click()
  await until(() => at(p) === `juegos/${list[8]}/`, 'no se abre el juego')
  await p.goBack()
  await ready(p)
  await until(() => at(p) === 'juegos/?sistema=android&orden=az', 'al volver, otra dirección')
  await until(async () => JSON.stringify(await names(p)) === JSON.stringify(list), 'al volver, otra lista')

  await p.goto(`${BASE}juegos/?consola=${some}&q=zzzz`)
  await ready(p)
  await until(() => p.locator('.vacio').count(), 'sin resultados no lo dice')
  await p.getByRole('button', { name: 'Ver todos' }).click()
  await until(async () => (await names(p)).length === games.length, '«Ver todos» no los enseña')
  assert.equal(at(p), 'juegos/')
})

test('buscar, sin tildes ni mayúsculas, y borrar la búsqueda', async () => {
  const p = await open('juegos/#buscar')
  await until(() => p.evaluate(() => document.activeElement.id === 'buscar'), '#buscar no deja escribir')
  await p.keyboard.type('POKEMON')
  await until(async () => (await names(p)).length < games.length, 'no filtra')
  const found = await names(p)
  assert.ok(found.length > 1 && found.every((id) => /pok[eé]/i.test(games.find((g) => g.id === id).name)), `${found}`)
  assert.match(await p.locator('.disc__cuantos').innerText(), new RegExp(`${found.length} juegos`))
  await p.getByRole('button', { name: 'Borrar la búsqueda' }).click()
  await until(async () => (await names(p)).length === games.length, 'no vuelven todos')
})

test('una dirección con algo que no existe enseña todos', async () => {
  const p = await open('juegos/?consola=nada&sistema=amiga&orden=raro')
  await until(async () => (await names(p)).length === games.length, 'no están todos')
  assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.rejilla')).visibility), 'visible')
})

/* ------------------------------ las descargas ------------------------------ */

for (const so of ['windows', 'linux', 'android'])
  test(`el launcher para ${so}: la descarga empieza en «Instalar», con sus pasos a la vista`, async () => {
    const p = await open('', { so })
    await p.locator(`.hero .get--${so}`).click()
    await until(() => downloads(p).length, 'no empieza la descarga')
    assert.deepEqual(downloads(p), [file('launcher', so).url])
    assert.equal(at(p), `instalar/#${so}`)
    await until(() => p.locator('.empezada').count(), 'no dice que ha empezado')
    assert.ok(await p.evaluate((id) => document.getElementById(id).getBoundingClientRect().top < innerHeight * 0.6, so), 'los pasos no están a la vista')
    // Al recargar no se descarga otra vez.
    await p.reload()
    await ready(p)
    await pause(300)
    assert.equal(downloads(p).length, 1)
  })

test('un juego: cada botón descarga su fichero', async () => {
  const p = await open(`juegos/${clean}/`)
  for (const d of view(`juegos/${clean}`).game.downloads) {
    const n = downloads(p).length
    await p.locator(`.barra .get--${d.platform}`).click()
    await until(() => downloads(p).length > n, `${d.platform}: no descarga`)
    assert.equal(downloads(p).at(-1), d.url)
  }
})

test('con aviso de antivirus pregunta antes: cancelar no descarga nada', async () => {
  const p = await open(`juegos/${flagged}/`)
  const d = file(flagged, 'windows')
  const dialog = p.locator('dialog.dlg')
  const ask = async (from) => {
    await p.locator(from).first().click()
    await until(() => dialog.evaluate((e) => e.open), 'no pregunta')
    assert.ok((await dialog.innerText()).includes(view(`juegos/${flagged}`).game.pc.antivirus.reason.slice(0, 60)))
    // El foco empieza en «Cancelar»: un Intro de más no descarga.
    assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Cancelar')
  }
  await ask('.barra .get--windows')
  await p.keyboard.press('Enter')
  await until(async () => !(await dialog.evaluate((e) => e.open)), 'Cancelar no la cierra')
  await ask('.fichero')
  await p.keyboard.press('Escape')
  await until(async () => !(await dialog.evaluate((e) => e.open)), 'Escape no la cierra')
  await ask('.barra .get--windows')
  await p.mouse.click(10, 400)
  await until(async () => !(await dialog.evaluate((e) => e.open)), 'pulsar fuera no la cierra')
  await pause(300)
  assert.deepEqual(downloads(p), [])
  await ask('.barra .get--windows')
  await p.getByRole('link', { name: 'Descargar igualmente' }).click()
  await until(() => downloads(p).length, 'no descarga')
  assert.deepEqual(downloads(p), [d.url])
})

/* ------------------------------ las versiones de ahora ------------------------------ */

const newer = (d, repo, o = {}) => ({
  id: 1,
  tag_name: 'v99.1.0',
  name: 'v99.1.0',
  draft: false,
  prerelease: false,
  created_at: '2027-01-02T10:00:00Z',
  published_at: '2027-01-02T10:00:00Z',
  html_url: 'https://github.com/x',
  assets: [{ id: 2, name: d.file, size: 5 * 1024 ** 2, state: 'uploaded', digest: null, browser_download_url: `https://github.com/${repo}/releases/download/v99.1.0/${d.file}` }],
  ...o
})

test('si el índice es de hace horas, la ficha enseña la versión que diga GitHub, y lo pregunta una sola vez', async () => {
  const { game } = view(`juegos/${clean}`)
  const repo = game.pc.source.repo
  const d = file(clean, 'windows')
  const p = await open(`juegos/${clean}/`, { later: 5, github: { [repo.toLowerCase()]: [newer(d, repo)] }, quiet: ['403'] })
  const shown = () => p.locator('.hechos--windows dd').first().innerText()
  await until(async () => (await shown()) === '99.1.0', 'no se pone al día')
  assert.ok((await p.locator('.barra .get--windows').getAttribute('href')).includes('/v99.1.0/'))
  const asked = () => p.outside.filter((u) => u.startsWith(`https://api.github.com/repos/${repo.toLowerCase()}/`)).length
  assert.equal(asked(), 1)
  await p.reload()
  await ready(p)
  await until(async () => (await shown()) === '99.1.0', 'al recargar se pierde')
  assert.equal(asked(), 1, 'al recargar no pregunta otra vez')
})

test('si GitHub no contesta, o da un fichero que no es del repositorio, se queda lo que había', async () => {
  const { game } = view(`juegos/${clean}`)
  const repo = game.pc.source.repo
  const d = file(clean, 'windows')
  for (const github of [undefined, { [repo.toLowerCase()]: [newer(d, 'otra-cuenta/otro')] }]) {
    const p = await open(`juegos/${clean}/`, { later: 5, github, quiet: ['403'] })
    await until(() => p.outside.length, 'no pregunta')
    await pause(400)
    assert.equal(await p.locator('.barra .get--windows').getAttribute('href'), d.url)
    assert.deepEqual(p.errors, [])
  }
})

/* ------------------------------ sin JavaScript, sin animaciones y con el mando ------------------------------ */

test('sin JavaScript también se puede ver todo y descargar', async () => {
  const p = await open('', { javaScriptEnabled: false })
  assert.equal(await p.locator('.hero .get--windows').getAttribute('href'), file('launcher', 'windows').url)
  assert.ok(await p.locator('.hero .get--windows .get__long').isVisible())
  await p.goto(`${BASE}juegos/`)
  assert.equal(await p.locator('.rejilla .carta:visible').count(), games.length)
  await p.goto(`${BASE}juegos/${flagged}/`)
  // El botón lleva al aviso, y ahí están los ficheros.
  assert.equal(await p.locator('.barra .get--windows').getAttribute('href'), '#antivirus')
  assert.ok(await p.locator(`#antivirus a[href="${file(flagged, 'windows').url}"]`).isVisible())
})

// El navegador decide si hay transición antes de aplicar una hoja de estilos que ha tenido que pedir, y la vista previa
// hace que la pida siempre.
for (const [name, reducedMotion] of [
  ['al pulsar un enlace, la página nueva entra con su transición', 'no-preference'],
  ['con «reducir movimiento», las páginas cambian sin transición', 'reduce']
])
  test(name, async () => {
    const p = await open('', { reducedMotion })
    await p.addInitScript(() => addEventListener('pagereveal', (e) => (window.transition = !!e.viewTransition)))
    const seen = []
    for (const [selector, path] of [
      ['.top a[href$="/juegos/"]', 'juegos/'],
      [`main a[href$="/juegos/${clean}/"]`, `juegos/${clean}/`],
      ['.top a[href$="/instalar/"]', 'instalar/'],
      ['.top a[href$="/recomp-launcher/"]', '']
    ]) {
      await p.locator(selector).first().click()
      await until(() => at(p) === path && p.evaluate(() => 'transition' in window), `no se abre ${path || 'la portada'}`)
      seen.push(await p.evaluate(() => window.transition))
      await ready(p)
    }
    assert.deepEqual(seen, Array(4).fill(reducedMotion === 'no-preference'))
  })

test('con «reducir movimiento» no se mueve nada', async () => {
  const p = await open('', { reducedMotion: 'reduce' })
  await p.keyboard.press('ArrowRight')
  await pause(200)
  const moving = await p.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.playState === 'running' && a.timeline === document.timeline && a.effect.getComputedTiming().duration > 20)
      .map((a) => a.animationName ?? a.transitionProperty)
  )
  assert.deepEqual(moving, [])
})

test('con el mando: la fila, abrir, volver, las secciones y buscar', async () => {
  const p = await open('')
  // Un mando de Xbox de mentira, que el navegador solo enseña tras pulsar algo, como los de verdad.
  const plug = () =>
    p.evaluate(() => {
      const pad = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }
      navigator.getGamepads = () => [pad]
      window.pad = pad
      window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: pad }))
    })
  // Dos fotogramas pulsado y dos sin pulsar, en una sola llamada: con más, contaría como mantenerlo.
  const press = (i) =>
    p
      .evaluate(async (n) => {
        const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        await frames()
        window.pad.buttons[n] = { pressed: true, value: 1 }
        await frames()
        window.pad.buttons[n] = { pressed: false, value: 0 }
        await frames()
      }, i)
      .catch(() => undefined) // la página ha cambiado: era lo que se pedía
  const [A, B, Y, LB, RB, DOWN, RIGHT] = [0, 1, 3, 4, 5, 13, 15]
  const ids = row('windows')
  const active = () => p.evaluate(() => document.activeElement?.dataset?.id)

  await plug()
  await until(() => p.locator('.leyenda .boton').count(), 'la leyenda no enseña los botones del mando')
  // La primera dirección entra en la página; la fila se recorre con la cruceta.
  await p.locator(`.ficha[data-id="${ids[0]}"]`).focus()
  await press(RIGHT)
  await press(RIGHT)
  assert.equal(await active(), ids[2])
  await press(A)
  await until(() => at(p) === `juegos/${ids[2]}/`, 'A no abre la ficha')
  await ready(p)
  await plug()
  await press(B)
  await until(() => at(p) === '', 'B no vuelve')
  await ready(p)
  await plug()
  await press(RB)
  await until(() => at(p) === 'juegos/', 'RB no pasa a Juegos')
  await ready(p)
  await plug()
  await press(DOWN)
  assert.notEqual(await p.evaluate(() => document.activeElement.tagName), 'BODY')
  await press(Y)
  assert.equal(await p.evaluate(() => document.activeElement.id), 'buscar')
  await press(LB)
  await until(() => at(p) === '', 'LB no vuelve al launcher')
})

test('con el teclado, lo primero es saltar al contenido', async () => {
  const p = await open('juegos/')
  await p.keyboard.press('Tab')
  assert.equal(await p.evaluate(() => document.activeElement.textContent), 'Ir al contenido')
  assert.ok(await p.evaluate(() => document.activeElement.getBoundingClientRect().top >= 0), 'no se ve')
  await p.keyboard.press('Enter')
  assert.equal(new URL(p.url()).hash, '#contenido')
})

/* ------------------------------ ------------------------------ */

const list = tests.filter((t) => !ONLY || t.name.includes(ONLY))
const started = Date.now()
let failed = 0
const todo = [...list]
await Promise.all(
  Array.from({ length: Math.min(6, Math.max(4, availableParallelism() - 2)) }, async () => {
    while (todo.length) {
      const t = todo.shift()
      const start = Date.now()
      const mine = []
      try {
        await opened.run(mine, t.fn)
        assert.deepEqual(mine.flatMap((p) => p.errors), [], 'la página ha dejado errores')
        console.log(`  ✓ ${t.name} (${((Date.now() - start) / 1000).toFixed(1)} s)`)
      } catch (err) {
        failed++
        console.log(`  ✗ ${t.name}\n      ${String(err.message).split('\n').slice(0, 14).join('\n      ')}`)
      }
    }
  })
)
await browser.close()
server.kill()
console.log(failed ? `\n${failed} de ${list.length} pruebas han fallado` : `\n${list.length} pruebas, todo bien (${((Date.now() - started) / 1000).toFixed(0)} s)`)
process.exit(failed ? 1 : 0)
