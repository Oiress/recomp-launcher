import { execFile, spawn } from 'node:child_process'
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { hostname, networkInterfaces } from 'node:os'
import { join } from 'node:path'
import { app, BrowserWindow, nativeImage, net, safeStorage, shell, type NativeImage } from 'electron'
import type { RemoteSession, RemoteStatus } from '@shared/types'
import launcherCover from './assets/recomp-launcher-cover.png?asset'
import { allEntries } from './catalog'
import { emit, onStateChanged, stateChanged } from './events'
import { isRunning } from './launcher'
import { paths } from './paths'
import {
  coverFileName,
  isValidPin,
  LAUNCHER_APP_NAME,
  LAUNCHER_KEY,
  lanAddresses,
  lanChecks,
  lanOnlyConfig,
  nextSyncOp,
  RL_MARK,
  serviceStateFrom,
  sunshineApp,
  sunshineBase,
  syncApps,
  type LanCheckId,
  type LauncherInvocation,
  type RemoteArgs,
  type SunshineApp
} from './remotecore'
import { store } from './store'
import { Sunshine, SunshineError, type SunshineCreds } from './sunshine'
import { errorMessage, exists, sleep } from './util'

/**
 * Jugar en Android, por la red local: Sunshine en este PC y Moonlight en el móvil, la tableta o la tele.
 * Aquí está lo que necesita Electron (contraseña cifrada, portadas, ventana); lo demás, en remotecore.ts
 * y sunshine.ts.
 *
 * El launcher no instala nada por su cuenta. Sunshine lo instalas tú (con winget o desde su web). Luego,
 * solo con lo que tú pidas:
 * - crea su usuario o entra con el tuyo;
 * - lo deja solo en tu red local;
 * - registra tus juegos con su portada;
 * - empareja tu Android con el PIN que enseña Moonlight.
 */

const SUNSHINE_DIR = join(process.env.ProgramW6432 ?? process.env.ProgramFiles ?? 'C:\\Program Files', 'Sunshine')
const SUNSHINE_DOWNLOAD = 'https://github.com/LizardByte/Sunshine/releases/latest'
/** Pruebas: un Sunshine falso en localhost (ver CLAUDE.md, «Probar»). */
const testUrl = (): string | undefined => process.env.RL_SUNSHINE_URL || undefined

const LAN_LABELS: Record<LanCheckId, string> = {
  upnp: 'No abre puertos en tu router (UPnP apagado)',
  family: 'Solo IPv4, detrás de tu router',
  webui: 'Su panel solo se abre desde tu red'
}

/* ------------------------------ usuario de Sunshine ------------------------------ */

function readCreds(): SunshineCreds | undefined {
  const enc = store.settings.remote?.sunshineAuth
  if (!enc || !safeStorage.isEncryptionAvailable()) return undefined
  try {
    const v = JSON.parse(safeStorage.decryptString(Buffer.from(enc, 'base64'))) as Partial<SunshineCreds>
    if (typeof v.user === 'string' && typeof v.pass === 'string') return { user: v.user, pass: v.pass }
  } catch {
    /* ilegible (otro usuario de Windows u otro PC): hay que volver a escribirla */
  }
  return undefined
}

async function saveCreds(c: SunshineCreds | undefined): Promise<void> {
  const remote = { ...store.settings.remote }
  if (c) {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('El cifrado del sistema no está disponible: no guardo la contraseña.')
    remote.sunshineAuth = safeStorage.encryptString(JSON.stringify(c)).toString('base64')
    remote.sunshineUser = c.user
  } else {
    delete remote.sunshineAuth
    delete remote.sunshineUser
  }
  store.settings.remote = remote
  await store.saveSettings()
}

async function sunshine(creds: SunshineCreds | undefined = readCreds()): Promise<Sunshine> {
  const conf = testUrl() ? undefined : await readFile(join(SUNSHINE_DIR, 'config', 'sunshine.conf'), 'utf8').catch(() => undefined)
  return new Sunshine(sunshineBase(testUrl(), conf), creds)
}

const SUNSHINE_MESSAGES: [RegExp, string][] = [
  [/Password Mismatch/i, 'Las contraseñas no coinciden.'],
  [/Invalid Current Credentials/i, 'Sunshine ya tiene usuario: entra con el suyo en «Ya tengo usuario».'],
  [/Invalid Username/i, 'Ese nombre de usuario no vale.'],
  [/PIN must contain/i, 'El PIN son las 4 cifras que enseña Moonlight.'],
  [/pairing_id/i, 'Esa petición de Moonlight ya no está: vuelve a intentarlo desde el móvil.'],
  [/Client name/i, 'El nombre del dispositivo no vale.']
]

/** Los fallos de Sunshine, en llano. */
function explain(err: unknown): string {
  if (!(err instanceof SunshineError)) return errorMessage(err)
  switch (err.kind) {
    case 'offline':
      return 'Sunshine no responde. Comprueba que está abierto (el servicio «Sunshine Service»).'
    case 'needs-user':
      return 'Sunshine todavía no tiene usuario: créalo primero.'
    case 'auth':
      return 'Sunshine no acepta ese usuario y contraseña.'
    case 'forbidden':
      return 'Sunshine no deja entrar a su panel desde este PC.'
    case 'rejected':
      return SUNSHINE_MESSAGES.find(([re]) => re.test(err.message))?.[1] ?? `Sunshine dice: ${err.message}`
    default:
      return err.message
  }
}

async function attempt<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (err) {
    throw new Error(explain(err))
  }
}

function cleanUser(user: unknown): string {
  const u = String(user ?? '').trim()
  if (!u || u.length > 64 || u.includes(':')) throw new Error('Escribe un usuario (sin «:»).')
  return u
}

export async function remoteCreateUser(user: string, pass: string): Promise<void> {
  const u = cleanUser(user)
  if (typeof pass !== 'string' || pass.length < 8) throw new Error('La contraseña, de 8 caracteres o más.')
  await attempt(async () => (await sunshine(undefined)).createUser(u, pass))
  await saveCreds({ user: u, pass })
}

export async function remoteLogin(user: string, pass: string): Promise<void> {
  const creds = { user: cleanUser(user), pass: typeof pass === 'string' ? pass : '' }
  if (!creds.pass) throw new Error('Falta la contraseña.')
  await attempt(async () => (await sunshine(creds)).config())
  await saveCreds(creds)
}

export async function remoteForget(): Promise<void> {
  await saveCreds(undefined)
}

/* ------------------------------ estado ------------------------------ */

function serviceState(): Promise<'running' | 'stopped' | 'missing'> {
  return new Promise((resolve) => {
    execFile('sc.exe', ['query', 'SunshineService'], { windowsHide: true, timeout: 5000 }, (_err, out) => resolve(serviceStateFrom(String(out ?? ''))))
  })
}

interface Wanted {
  key: string
  name: string
  cover?: string
}

/** El launcher y cada juego instalado, con la imagen de la que sale su portada. */
async function wantedApps(): Promise<Wanted[]> {
  const list: Wanted[] = [{ key: LAUNCHER_KEY, name: LAUNCHER_APP_NAME, cover: launcherCover }]
  for (const e of await allEntries().catch(() => [])) {
    if (!store.game(e.id)?.installDir) continue
    list.push({ key: e.id, name: e.name, cover: e.art?.cover ?? e.art?.icon })
  }
  return list
}

const coversDir = (): string => join(paths.userData(), 'remote', 'covers')

function invocation(): LauncherInvocation {
  return {
    exe: process.execPath,
    // Sin empaquetar (npm run dev, pruebas), Electron necesita la carpeta de la app.
    appPath: app.isPackaged ? undefined : app.getAppPath(),
    // Con un perfil que no es el de siempre (pruebas), Sunshine tiene que avisar a ese.
    userDataDir: process.argv.some((a) => /^--user-data-dir(=|$)/.test(a)) ? app.getPath('userData') : undefined
  }
}

function desiredApps(wanted: Wanted[]): SunshineApp[] {
  const covers = store.settings.remote?.covers ?? {}
  const inv = invocation()
  return wanted.map((w) => sunshineApp({ key: w.key, name: w.name, image: covers[w.key] ? join(coversDir(), coverFileName(w.key)) : undefined }, inv))
}

export async function remoteStatus(): Promise<RemoteStatus> {
  const wanted = await wantedApps()
  const status: RemoteStatus = {
    sunshine: { state: 'missing' },
    user: store.settings.remote?.sunshineUser,
    syncGames: !!store.settings.remote?.syncGames,
    games: wanted.length - 1,
    host: { name: hostname(), addresses: lanAddresses(networkInterfaces()) },
    session
  }
  const testing = !!testUrl()
  if (process.platform !== 'win32' && !testing) {
    status.sunshine.message = 'De momento, solo en Windows.'
    return status
  }
  const service = testing ? 'running' : await serviceState()
  if (service === 'missing' && !testing && !(await exists(join(SUNSHINE_DIR, 'sunshine.exe')))) return status
  status.sunshine.service = service
  const sun = await sunshine()
  let config: Record<string, unknown>
  try {
    config = await sun.config()
  } catch (err) {
    const kind = err instanceof SunshineError ? err.kind : 'other'
    if (kind === 'needs-user') status.sunshine.state = 'needs-user'
    else if (kind === 'auth') {
      status.sunshine.state = 'needs-login'
      if (readCreds()) status.sunshine.message = 'Sunshine ya no acepta el usuario y la contraseña guardados.'
    } else {
      status.sunshine.state = 'offline'
      status.sunshine.message = explain(err)
    }
    return status
  }
  status.sunshine.state = 'ready'
  if (typeof config.version === 'string') status.sunshine.version = config.version
  const checks = lanChecks(config)
  status.lan = { ok: checks.every((c) => c.ok), checks: checks.map((c) => ({ id: c.id, label: LAN_LABELS[c.id], ok: c.ok })) }
  const [apps, clients, pending, gamepads] = await Promise.all([
    sun.apps().catch(() => null),
    sun.clients().catch(() => []),
    sun.pairings().catch(() => []),
    sun.gamepads().catch(() => null)
  ])
  if (gamepads !== null) status.sunshine.gamepads = gamepads
  if (apps) {
    const ours = apps.filter((a) => typeof a[RL_MARK] === 'string')
    status.apps = {
      launcher: ours.some((a) => a[RL_MARK] === LAUNCHER_KEY),
      games: ours.filter((a) => a[RL_MARK] !== LAUNCHER_KEY).length,
      stale: nextSyncOp(apps, desiredApps(wanted)) !== null
    }
  }
  status.clients = clients.map((c) => ({ name: c.name || 'Sin nombre', uuid: c.uuid }))
  status.pending = pending
  return status
}

/* ------------------------------ tus juegos en Moonlight ------------------------------ */

/** Portada de 600×800 (la que pide Moonlight), recortada al centro. */
function boxArt(img: NativeImage): Buffer {
  const { width, height } = img.getSize()
  let w = width
  let h = height
  if (width * 4 > height * 3) w = Math.round((height * 3) / 4)
  else h = Math.round((width * 4) / 3)
  return img
    .crop({ x: Math.floor((width - w) / 2), y: Math.floor((height - h) / 2), width: w, height: h })
    .resize({ width: 600, height: 800, quality: 'best' })
    .toPNG()
}

async function coverPng(source: string): Promise<Buffer | undefined> {
  let data: Buffer
  if (/^https?:\/\//i.test(source)) {
    // Por la caché de imágenes del launcher (rl-art), que también sirve sin conexión.
    let res = await net.fetch(`rl-art://img/?u=${encodeURIComponent(source)}`).catch(() => undefined)
    if (!res?.ok) res = await net.fetch(source)
    if (!res.ok) return undefined
    data = Buffer.from(await res.arrayBuffer())
  } else {
    data = await readFile(source)
  }
  const img = nativeImage.createFromBuffer(data)
  return img.isEmpty() ? undefined : boxArt(img)
}

/**
 * Deja en Sunshine las entradas del launcher que tocan, con sus portadas, y nada más: las demás aplicaciones
 * de Sunshine no se tocan. Las portadas viven en la carpeta del launcher; Sunshine (un servicio) las lee de ahí.
 */
async function syncTo(wanted: Wanted[]): Promise<void> {
  const sun = await sunshine()
  const prev = store.settings.remote?.covers ?? {}
  const covers: Record<string, string> = {}
  await mkdir(coversDir(), { recursive: true })
  for (const w of wanted) {
    if (!w.cover) continue
    const file = join(coversDir(), coverFileName(w.key))
    if (prev[w.key] === w.cover && (await exists(file))) {
      covers[w.key] = w.cover
      continue
    }
    const png = await coverPng(w.cover).catch(() => undefined)
    if (!png) continue
    await writeFile(file, png)
    covers[w.key] = w.cover
  }
  const keep = new Set(Object.keys(covers).map(coverFileName))
  for (const f of await readdir(coversDir()).catch(() => [])) if (!keep.has(f)) await unlink(join(coversDir(), f)).catch(() => undefined)
  store.settings.remote = { ...store.settings.remote, covers }
  await store.saveSettings()

  const desired = desiredApps(wanted)
  await attempt(() => syncApps(sun, desired))
}

let syncing: Promise<number> | null = null
/* Al instalar o quitar un juego (o mover el launcher de carpeta), se ponen al día solas si lo pediste. */
let lastSynced = ''
let retryAt = 0
let autoTimer: ReturnType<typeof setTimeout> | undefined

/** Pon en Moonlight el launcher y tus juegos instalados. Devuelve cuántos juegos. */
export function remoteSync(): Promise<number> {
  syncing ??= (async () => {
    if (!readCreds()) throw new Error('Conecta antes el launcher con Sunshine.')
    const wanted = await wantedApps()
    await syncTo(wanted)
    lastSynced = await signature()
    return wanted.length - 1
  })().finally(() => {
    syncing = null
  })
  return syncing
}

/** Quita de Sunshine las entradas del launcher (las demás se quedan) y deja de ponerlas al día. */
export async function remoteClear(): Promise<void> {
  if (!readCreds()) throw new Error('Conecta antes el launcher con Sunshine.')
  store.settings.remote = { ...store.settings.remote, syncGames: false }
  await store.saveSettings()
  await syncTo([])
  lastSynced = ''
}

export async function remoteSetSync(on: boolean): Promise<void> {
  store.settings.remote = { ...store.settings.remote, syncGames: !!on }
  await store.saveSettings()
  if (on) await remoteSync()
}

async function signature(): Promise<string> {
  return JSON.stringify([invocation(), await wantedApps()])
}

async function autoSync(): Promise<void> {
  if (!store.settings.remote?.syncGames || !readCreds() || Date.now() < retryAt || syncing) return
  if ((await signature()) === lastSynced) return
  try {
    await remoteSync()
  } catch {
    // Sunshine apagado o sin usuario: se reintenta en el próximo cambio, como pronto en un minuto.
    retryAt = Date.now() + 60_000
  }
}

function scheduleAutoSync(ms: number): void {
  clearTimeout(autoTimer)
  autoTimer = setTimeout(() => void autoSync(), ms)
}

export function startRemote(): void {
  onStateChanged(() => scheduleAutoSync(3000))
  scheduleAutoSync(8000)
}

/* ------------------------------ emparejar ------------------------------ */

export async function remotePair(pairingId: string | null, pin: string, name?: string): Promise<void> {
  const p = String(pin ?? '').trim()
  if (!isValidPin(p)) throw new Error('El PIN son las 4 cifras que enseña Moonlight.')
  if (pairingId !== null && !/^[0-9a-f]{32}$/i.test(String(pairingId))) throw new Error('Esa petición de Moonlight no vale.')
  const label = String(name ?? '').trim().slice(0, 100) || 'Android'
  const ok = await attempt(async () => (await sunshine()).pair(pairingId ?? undefined, p, label))
  if (!ok) throw new Error('No se ha emparejado. Revisa el PIN que enseña Moonlight y vuelve a intentarlo.')
}

export async function remoteCancelPairing(pairingId: string): Promise<void> {
  if (!/^[0-9a-f]{32}$/i.test(String(pairingId))) throw new Error('Esa petición de Moonlight no vale.')
  await attempt(async () => (await sunshine()).cancelPairing(pairingId))
}

export async function remoteUnpair(uuid: string): Promise<void> {
  if (typeof uuid !== 'string' || !uuid) throw new Error('Falta el dispositivo.')
  const ok = await attempt(async () => (await sunshine()).unpair(uuid))
  if (!ok) throw new Error('Sunshine no encuentra ese dispositivo.')
}

/* ------------------------------ solo red local ------------------------------ */

export async function remoteLanOnly(): Promise<void> {
  const sun = await sunshine()
  const changed = await attempt(async () => {
    const config = await sun.config()
    if (lanChecks(config).every((c) => c.ok)) return false
    await sun.saveConfig(lanOnlyConfig(config))
    await sun.restart()
    return true
  })
  if (!changed) return
  // Se reinicia para leer su configuración: vuelve en unos segundos.
  await sleep(1500)
  for (let i = 0; i < 40; i++) {
    try {
      await sun.config()
      return
    } catch {
      await sleep(750)
    }
  }
  throw new Error('Sunshine se está reiniciando: mira otra vez en unos segundos.')
}

/* ------------------------------ instalar y abrir Sunshine ------------------------------ */

function hasWinget(): Promise<boolean> {
  return new Promise((resolve) => execFile('where.exe', ['winget'], { windowsHide: true, timeout: 5000 }, (err) => resolve(!err)))
}

/**
 * Abre una consola con `winget install LizardByte.Sunshine`, a la vista: ves lo que hace, aceptas tú lo que
 * haya que aceptar y Windows te pide permiso para instalar. Sin winget, abre su página de descargas.
 */
export async function remoteInstallSunshine(): Promise<'winget' | 'web'> {
  if (process.platform !== 'win32' || !(await hasWinget())) {
    await shell.openExternal(SUNSHINE_DOWNLOAD)
    return 'web'
  }
  const cmd = process.env.ComSpec ?? 'cmd.exe'
  const child = spawn(cmd, ['/d', '/s', '/c', '"start "Instalar Sunshine" cmd /k winget install --id LizardByte.Sunshine --exact --source winget"'], {
    detached: true,
    stdio: 'ignore',
    windowsVerbatimArguments: true
  })
  child.on('error', () => undefined)
  child.unref()
  return 'winget'
}

/** Su panel, en tu navegador (con su propio certificado: el navegador avisará la primera vez). */
export async function remoteOpenPanel(): Promise<void> {
  const url = new URL((await sunshine()).base)
  if (url.hostname === '127.0.0.1') url.hostname = 'localhost'
  await shell.openExternal(url.toString())
}

/* ------------------------------ la sesión remota ------------------------------ */

let session: RemoteSession = { active: false }
let pendingPlay: string | undefined

export const remoteSession = (): RemoteSession => session

/** Saca la ventana al frente. Windows no deja hacerlo desde otro proceso: «siempre encima» un momento sí. */
function bringToFront(): void {
  const w = BrowserWindow.getAllWindows().find((x) => !x.isDestroyed())
  // Recién abierto, la ventana se enseña sola al estar lista.
  if (!w || (!w.isVisible() && !w.isMinimized())) return
  if (w.isMinimized()) w.restore()
  w.show()
  w.setAlwaysOnTop(true)
  w.focus()
  w.moveTop()
  setTimeout(() => {
    if (!w.isDestroyed()) w.setAlwaysOnTop(false)
  }, 600)
}

/** Lo que manda Sunshine al empezar o acabar una sesión (ver remotecore.ts). */
export function handleRemoteArgs(a: RemoteArgs): void {
  if (a.action === 'start') {
    session = a.play ? { active: true, since: Date.now(), play: a.play } : { active: true, since: Date.now() }
    pendingPlay = a.play
    bringToFront()
  } else {
    session = { active: false }
    pendingPlay = undefined
  }
  emit({ type: 'remote', session })
  stateChanged()
}

/**
 * El juego que pidió Moonlight, una sola vez: la interfaz lo abre con el flujo normal (nube, preparar…).
 * Si ya está abierto, nada que abrir.
 */
export function takeRemotePlay(): string | null {
  const p = pendingPlay
  pendingPlay = undefined
  return p && !isRunning(p) ? p : null
}
