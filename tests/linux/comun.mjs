// Lo que comparten las pruebas de Linux de punta a punta (tests/linux/app.mjs y actualizar.mjs).
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

export const REPO = new URL('../../', import.meta.url).pathname.replace(/\/$/, '')
export const require = createRequire(join(REPO, 'package.json'))
const { chromium } = require('playwright-core')

const results = []
export function check(ok, what, detail = '') {
  results.push({ ok: !!ok, what })
  console.log(`${ok ? 'OK   ' : 'FALLA'} ${what}${detail ? ` — ${detail}` : ''}`)
  return !!ok
}
export function summary() {
  const bad = results.filter((r) => !r.ok)
  console.log(`\n${results.length - bad.length} de ${results.length} bien`)
  for (const r of bad) console.log(`  falla: ${r.what}`)
  return bad.length
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export async function until(fn, ms = 15000, step = 250) {
  const end = Date.now() + ms
  for (;;) {
    const v = await fn()
    if (v) return v
    if (Date.now() > end) return v
    await sleep(step)
  }
}
export const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
export const alive = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
export function has(cmd) {
  try {
    execFileSync('/bin/sh', ['-c', `command -v ${cmd}`], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

/** Un HOME de prueba, con sus carpetas XDG: el launcher, Steam y los juegos solo ven esto. */
export function homeEnv(home) {
  const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: join(home, '.config'), XDG_DATA_HOME: join(home, '.local', 'share'), XDG_CACHE_HOME: join(home, '.cache') }
  for (const k of ['GH_TOKEN', 'GITHUB_TOKEN', 'GH_CONFIG_DIR']) delete env[k]
  for (const d of [env.XDG_CONFIG_HOME, env.XDG_DATA_HOME, env.XDG_CACHE_HOME]) mkdirSync(d, { recursive: true })
  return env
}

/** El perfil de prueba: la nube apagada y la biblioteca en una carpeta de prueba (ver «Probar» en CLAUDE.md). */
export function writeProfile(profile, settings) {
  mkdirSync(profile, { recursive: true })
  writeFileSync(join(profile, 'settings.json'), JSON.stringify({ cloud: { enabled: false, keep: 10, autoUpload: false, checkBeforePlay: false }, ...settings }, null, 2))
}

/** Abre el launcher (el AppImage) con un perfil y un puerto de CDP. Devuelve el proceso. */
export function startApp(appImage, { profile, port, env, extra = [] }) {
  const args = [`--user-data-dir=${profile}`, ...(port ? [`--remote-debugging-port=${port}`] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...extra]
  const child = spawn(appImage, args, { env, stdio: ['ignore', 'pipe', 'pipe'] })
  const lines = []
  const keep = (b) => {
    for (const l of b.toString().split('\n')) if (l.trim()) lines.push(l)
    if (lines.length > 400) lines.splice(0, lines.length - 400)
  }
  child.stdout.on('data', keep)
  child.stderr.on('data', keep)
  child.output = lines
  return child
}

/** Se conecta por CDP y espera a la interfaz. */
export async function connect(port, ms = 60000) {
  const browser = await until(() => chromium.connectOverCDP(`http://127.0.0.1:${port}`).catch(() => null), ms, 500)
  if (!browser) throw new Error(`no contesta CDP en el puerto ${port}`)
  const page = await until(() => browser.contexts()[0]?.pages().find((p) => !p.url().startsWith('devtools')), 30000)
  if (!page) throw new Error('sin página')
  await page.waitForSelector('.topnav', { timeout: 60000 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const call = (ch, ...args) => page.evaluate(([c, a]) => window.rl.call(c, ...a), [ch, args])
  return { browser, page, errors, call }
}

/** Las secciones de la barra de arriba, como se leen. */
export const sections = (page) => page.locator('.topnav').getByRole('button').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')))
/** Abre una sección de la barra de arriba («Biblioteca», «Ajustes»…). */
export const goTo = (page, label) => page.locator('.topnav').getByRole('button', { name: label, exact: true }).click({ timeout: 10000 })
/** Elige un juego en la lista de la biblioteca y abre una sección de su ficha. Devuelve la página del juego. */
export async function openGame(page, name, tab) {
  await goTo(page, 'Biblioteca')
  await page.getByRole('complementary', { name: 'Tus juegos' }).getByRole('button', { name }).click({ timeout: 10000 })
  const game = page.getByRole('region', { name, exact: true })
  await game.getByRole('tab', { name: tab }).click({ timeout: 10000 })
  await game.getByRole('tabpanel', { name: tab }).waitFor({ timeout: 10000 })
  return game
}

export const toastText = (page) => page.$$eval('.toasts .toast', (ts) => ts.map((t) => t.textContent ?? '').join(' | ')).catch(() => '')
export async function waitToast(page, text, ms = 20000) {
  const ok = await until(async () => (await toastText(page)).includes(text), ms)
  if (!ok) console.log('   avisos a la vista:', JSON.stringify(await toastText(page)))
  return ok
}

/** Captura de la página por CDP (la de Playwright recorta mal con zoom). */
export async function shot(page, dir, name) {
  try {
    mkdirSync(dir, { recursive: true })
    const s = await page.context().newCDPSession(page)
    const { data } = await s.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(dir, `${name}.png`), Buffer.from(data, 'base64'))
    await s.detach()
  } catch (err) {
    console.log(`   (sin captura ${name}: ${err.message})`)
  }
}
/** Captura de toda la pantalla de X (con los botones de la ventana, que no salen en la de CDP). */
export function screenShot(dir, name) {
  if (!has('import')) return
  try {
    mkdirSync(dir, { recursive: true })
    execFileSync('import', ['-window', 'root', join(dir, `${name}.png`)], { stdio: 'ignore', timeout: 15000 })
  } catch {
    /* sin captura */
  }
}

/** Las ventanas visibles del launcher (por su título), con xdotool. null si no hay xdotool. */
export function visibleWindows(pid) {
  if (!has('xdotool')) return null
  try {
    const ids = execFileSync('xdotool', ['search', '--onlyvisible', '--name', 'Recomp Launcher'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean)
    if (!pid) return ids
    return ids.filter((id) => {
      try {
        return Number(execFileSync('xdotool', ['getwindowpid', id], { encoding: 'utf8' }).trim()) === pid
      } catch {
        return true // sin _NET_WM_PID: cuenta
      }
    })
  } catch {
    return []
  }
}

/** Cierra un proceso nuestro: primero con SIGTERM (Electron sale como con «Salir»), y si no, del todo. */
export async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return
  child.kill('SIGTERM')
  if (!(await until(() => child.exitCode !== null || child.signalCode !== null, 15000))) child.kill('SIGKILL')
}

/** Lee los nombres de los ficheros de un zip (con yauzl, el mismo que usa el launcher). */
export function zipNames(file) {
  const yauzl = require('yauzl')
  return new Promise((resolve, reject) => {
    yauzl.open(file, { lazyEntries: true }, (err, zip) => {
      if (err) return reject(err)
      const names = []
      zip.on('entry', (e) => {
        names.push(e.fileName)
        zip.readEntry()
      })
      zip.on('end', () => resolve(names))
      zip.on('error', reject)
      zip.readEntry()
    })
  })
}

export const readText = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '')
