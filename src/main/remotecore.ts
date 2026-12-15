import type { NetworkInterfaceInfo } from 'node:os'
import { commandLine } from './updatecore'

/**
 * Jugar en Android: la parte que no necesita Electron (se prueba con Node).
 *
 * El PC hace de servidor con Sunshine y el Android se conecta con Moonlight, los dos por la red local.
 * El launcher registra en Sunshine una entrada «Recomp Launcher» y una por juego instalado. Cada entrada
 * retransmite el escritorio y, al abrirla desde Moonlight, Sunshine lanza aparte, sin esperarlo:
 *   Recomp Launcher.exe --rl-remote=start [--rl-play=<id>]
 * Al cerrarla en Moonlight, Sunshine ejecuta `--rl-remote=end` y espera a que salga. El launcher abierto
 * recibe las dos cosas como segunda instancia: abre Big Picture y el juego, o sale de Big Picture.
 */

/** Campo con el que el launcher marca sus entradas en Sunshine: el id del juego o LAUNCHER_KEY. */
export const RL_MARK = 'recomp-launcher'
/** La entrada del propio launcher (no choca con ningún id de juego: llevan solo letras, números, «.», «_» y «-»). */
export const LAUNCHER_KEY = '@launcher'
export const LAUNCHER_APP_NAME = 'Recomp Launcher'

/** Un id de juego tal como llega en `--rl-play=<id>`. */
export const GAME_ID = /^[\w.-]{1,100}$/

/* ------------------------------ argumentos ------------------------------ */

export interface RemoteArgs {
  action: 'start' | 'end'
  play?: string
}

/** Los argumentos que pone Sunshine al empezar o acabar una sesión. Formato `--clave=valor`, que Chromium no reordena. */
export function parseRemoteArgs(argv: readonly string[]): RemoteArgs | null {
  let action: RemoteArgs['action'] | undefined
  let play: string | undefined
  for (const arg of argv) {
    const a = /^--rl-remote=(start|end)$/.exec(arg)
    if (a) action = a[1] as RemoteArgs['action']
    const p = /^--rl-play=(.+)$/.exec(arg)
    if (p && GAME_ID.test(p[1])) play = p[1]
  }
  if (!action) return null
  return action === 'start' && play ? { action, play } : { action }
}

/* --------------------------- órdenes para Sunshine --------------------------- */

/** Cómo se vuelve a abrir este launcher: su ejecutable y, sin empaquetar, la carpeta de la app; con su perfil si no es el de siempre. */
export interface LauncherInvocation {
  exe: string
  appPath?: string
  userDataDir?: string
}

export function launcherCommand(inv: LauncherInvocation, args: string[]): string {
  const head = [inv.exe]
  if (inv.appPath) head.push(inv.appPath)
  if (inv.userDataDir) head.push(`--user-data-dir=${inv.userDataDir}`)
  return commandLine([...head, ...args])
}

export interface SunshinePrepCmd {
  do: string
  undo: string
  elevated?: boolean
}

/** Una aplicación de Sunshine (su apps.json). Las que no son del launcher se dejan como están. */
export interface SunshineApp {
  name: string
  cmd?: string
  detached?: string[]
  'prep-cmd'?: SunshinePrepCmd[]
  'image-path'?: string
  'auto-detach'?: boolean
  'wait-all'?: boolean
  'exit-timeout'?: number
  'exclude-global-prep-cmd'?: boolean
  elevated?: boolean
  'recomp-launcher'?: string
  [key: string]: unknown
}

/** Lo que el launcher quiere tener en Sunshine: su entrada y la de cada juego instalado. */
export interface WantedApp {
  key: string
  name: string
  /** Portada en PNG (ruta absoluta que Sunshine pueda leer). */
  image?: string
}

export function sunshineApp(w: WantedApp, inv: LauncherInvocation): SunshineApp {
  const start = ['--rl-remote=start']
  if (w.key !== LAUNCHER_KEY) start.push(`--rl-play=${w.key}`)
  const app: SunshineApp = {
    name: w.name,
    // Sin programa: se retransmite el escritorio, y la sesión dura hasta que la cierras en Moonlight.
    cmd: '',
    detached: [launcherCommand(inv, start)],
    'prep-cmd': [{ do: '', undo: launcherCommand(inv, ['--rl-remote=end']), elevated: false }],
    'auto-detach': true,
    'wait-all': true,
    'exit-timeout': 5,
    'exclude-global-prep-cmd': false,
    elevated: false,
    [RL_MARK]: w.key
  }
  if (w.image) app['image-path'] = w.image
  return app
}

const OWNED_KEYS = [
  'name',
  'cmd',
  'detached',
  'prep-cmd',
  'image-path',
  'auto-detach',
  'wait-all',
  'exit-timeout',
  'exclude-global-prep-cmd',
  'elevated',
  RL_MARK
] as const

/** JSON con las claves ordenadas: Sunshine guarda los objetos con sus claves en orden alfabético. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(v ?? null)
}

export function sameApp(a: SunshineApp, b: SunshineApp): boolean {
  return OWNED_KEYS.every((k) => canonical(a[k]) === canonical(b[k]))
}

export type SyncOp = { kind: 'add'; app: SunshineApp } | { kind: 'update'; index: number; app: SunshineApp } | { kind: 'delete'; index: number }

/**
 * El siguiente cambio para que las entradas del launcher en Sunshine sean las que tocan, sin tocar las demás.
 * De uno en uno: Sunshine reordena sus aplicaciones por nombre tras cada cambio y los índices se mueven.
 */
export function nextSyncOp(current: SunshineApp[], desired: SunshineApp[]): SyncOp | null {
  const wanted = new Set(desired.map((d) => d[RL_MARK]))
  const seen = new Set<string>()
  for (let i = 0; i < current.length; i++) {
    const key = current[i][RL_MARK]
    if (typeof key !== 'string') continue
    // Un juego que ya no está instalado, o una entrada repetida.
    if (!wanted.has(key) || seen.has(key)) return { kind: 'delete', index: i }
    seen.add(key)
  }
  for (const app of desired) {
    const i = current.findIndex((c) => c[RL_MARK] === app[RL_MARK])
    if (i < 0) return { kind: 'add', app }
    if (!sameApp(current[i], app)) return { kind: 'update', index: i, app }
  }
  return null
}

/** Lo que hace falta de la API de Sunshine para poner al día sus aplicaciones. */
export interface AppsApi {
  apps(): Promise<SunshineApp[]>
  saveApp(app: SunshineApp, index: number): Promise<void>
  deleteApp(index: number): Promise<void>
}

/** Aplica los cambios uno a uno, releyendo la lista cada vez. Devuelve cuántos cambios hizo. */
export async function syncApps(api: AppsApi, desired: SunshineApp[]): Promise<number> {
  for (let n = 0; ; n++) {
    const op = nextSyncOp(await api.apps(), desired)
    if (!op) return n
    if (n > desired.length * 3 + 20) throw new Error('Sunshine no se queda con los cambios.')
    if (op.kind === 'delete') await api.deleteApp(op.index)
    else await api.saveApp(op.app, op.kind === 'add' ? -1 : op.index)
  }
}

/* ------------------------------ solo red local ------------------------------ */

export type LanCheckId = 'upnp' | 'family' | 'webui'

export interface LanCheck {
  id: LanCheckId
  ok: boolean
}

const TRUE_WORDS = new Set(['true', 'yes', 'enable', 'enabled', 'on', '1'])
const META_KEYS = new Set(['status', 'platform', 'version'])

const confValue = (config: Record<string, unknown>, key: string, fallback: string): string => String(config[key] ?? fallback).trim().toLowerCase()

/**
 * Lo que mantiene a Sunshine dentro de tu red (sus valores por defecto ya lo hacen):
 * - no abre puertos en el router (UPnP apagado);
 * - solo IPv4, detrás del router (con IPv6 el PC puede tener una dirección pública);
 * - su panel solo se abre desde este PC o desde tu red.
 */
export function lanChecks(config: Record<string, unknown>): LanCheck[] {
  return [
    { id: 'upnp', ok: !TRUE_WORDS.has(confValue(config, 'upnp', 'false')) },
    { id: 'family', ok: confValue(config, 'address_family', 'ipv4') === 'ipv4' },
    { id: 'webui', ok: ['pc', 'lan'].includes(confValue(config, 'origin_web_ui_allowed', 'lan')) }
  ]
}

/**
 * La configuración entera de Sunshine con lo de la red local en su valor por defecto. Sunshine reescribe su
 * fichero con lo que le mandas, así que va todo lo demás tal cual estaba.
 */
export function lanOnlyConfig(config: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(config)) {
    if (META_KEYS.has(k) || v === null || v === undefined) continue
    out[k] = typeof v === 'string' ? v : JSON.stringify(v)
  }
  const failing = new Set(lanChecks(config).filter((c) => !c.ok).map((c) => c.id))
  if (failing.has('upnp')) delete out.upnp
  if (failing.has('family')) delete out.address_family
  if (failing.has('webui')) delete out.origin_web_ui_allowed
  return out
}

/* --------------------------------- la red --------------------------------- */

export interface HostAddress {
  /** Nombre del adaptador («Ethernet», «Wi-Fi»). */
  name: string
  address: string
  wired: boolean
}

const VIRTUAL_ADAPTER = /vethernet|virtualbox|vmware|hyper-v|loopback|bluetooth|wsl|tailscale|zerotier|hamachi|radmin|npcap|parsec|tap-|vpn/i
const WIRELESS_ADAPTER = /wi-?fi|wlan|wireless|inal[aá]mbric/i

export function isPrivateIPv4(address: string): boolean {
  const p = address.split('.').map(Number)
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false
  return p[0] === 10 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168)
}

/** Las direcciones de este PC en la red local, primero las de cable. Sin adaptadores virtuales ni VPN. */
export function lanAddresses(ifaces: Record<string, NetworkInterfaceInfo[] | undefined>): HostAddress[] {
  const out: HostAddress[] = []
  for (const [name, list] of Object.entries(ifaces)) {
    if (VIRTUAL_ADAPTER.test(name)) continue
    for (const i of list ?? []) {
      if (i.family !== 'IPv4' || i.internal || !isPrivateIPv4(i.address)) continue
      out.push({ name, address: i.address, wired: !WIRELESS_ADAPTER.test(name) })
    }
  }
  return out.sort((a, b) => Number(b.wired) - Number(a.wired))
}

/* ------------------------------ dónde está Sunshine ------------------------------ */

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]'])

/**
 * La dirección de la API de Sunshine, siempre por la interfaz de bucle local. `override` (RL_SUNSHINE_URL) es
 * para las pruebas y solo vale para localhost. Si no, el puerto sale de su sunshine.conf: el panel está en
 * el puerto base + 1 (47990 por defecto).
 */
export function sunshineBase(override: string | undefined, conf: string | undefined): URL {
  if (override) {
    const u = new URL(override)
    if (!LOOPBACK.has(u.hostname) || !/^https?:$/.test(u.protocol)) throw new Error('RL_SUNSHINE_URL solo vale para localhost.')
    return u
  }
  const port = Number(/^\s*port\s*=\s*(\d+)\s*$/m.exec(conf ?? '')?.[1])
  const basePort = Number.isInteger(port) && port > 1024 && port < 65000 ? port : 47989
  return new URL(`https://127.0.0.1:${basePort + 1}`)
}

/** El nombre del fichero de portada de una entrada (sin caracteres raros: «@launcher» → «launcher»). */
export function coverFileName(key: string): string {
  return `${key.replace(/[^\w.-]+/g, '') || 'juego'}.png`
}

export const isValidPin = (pin: string): boolean => /^\d{4}$/.test(pin)

/**
 * El estado de un servicio según `sc.exe query <nombre>`. Las etiquetas salen en el idioma de Windows («STATE»,
 * «ESTADO»...), pero el estado no («4  RUNNING»). Sin esa línea, el servicio no existe.
 */
export function serviceStateFrom(scOutput: string): 'running' | 'stopped' | 'missing' {
  const m = /:\s*\d+\s+(RUNNING|STOPPED|START_PENDING|STOP_PENDING|CONTINUE_PENDING|PAUSE_PENDING|PAUSED)\b/.exec(scOutput)
  return !m ? 'missing' : m[1] === 'RUNNING' ? 'running' : 'stopped'
}
