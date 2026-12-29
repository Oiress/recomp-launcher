// La nube de partidas, la misma que la del launcher de PC: un repositorio PRIVADO de tu GitHub
// (recomp-launcher-data) con una release «saves-<juego de PC>» por juego y una copia (zip) en cada
// fichero. Así sigues en el móvil la partida que dejaste en el PC, y al revés.
//
// - La sesión es la de la app de GitHub del launcher: se inicia con un código en github.com/login/device,
//   sin escribir contraseñas en el móvil, y solo vale para los repositorios a los que le das acceso. Dura
//   8 horas y se renueva sola con el token de renovarla, que dura unos 6 meses.
// - Va cifrada en el móvil (Keystore). El token de acceso solo se manda a api.github.com y
//   uploads.github.com; el de renovarla, solo a github.com/login/oauth/access_token. Las copias se bajan
//   de una dirección firmada que da GitHub, sin la sesión.
// - Las partidas de otros juegos se leen con «Acceso a todos los archivos», que das tú en Android, y las de
//   Android/data con el servicio de partidas (la depuración inalámbrica, ver AdbAccess.kt). Solo las
//   rutas que dice el catálogo.
// - Se sube todo lo que se puede de cada juego instalado: lo que comparte con el PC, en la release del PC,
//   y el resto, en «saves-android-<id>» (ver groupsOf).
import type { AndroidEntry } from '@shared/android'
import {
  compareWithCloud,
  fingerprintWith,
  labelVersion,
  parseSnapshotAsset,
  pruneSnapshots,
  safeName,
  savesTag,
  snapshotAssetName,
  snapshotLabel,
  stamp,
  wildcard,
  type SaveFileHash,
  type SaveKind,
  type SnapshotMeta
} from '@shared/savesync'
import { allEntries, getState, isInstalled, setState, toast, type CloudSnapshot, type CloudState, type SyncInfo, type SyncRecord } from './app'
import { DATA_REPO, GITHUB_APP } from './config'
import { NetworkError, requestJson } from './http'
import { errorCode, errorText, isNative, RecompNative, type PrivilegedState, type SaveRestoreTarget } from './native'
import { beforeSharing, folderOf, groupsOf, lastPart, needsPrivileged, oldPart, pcGroup, segRe, type SaveGroup } from './savegroups'

export { beforeSharing, groupsOf, needsPrivileged, pcGroup, reachable, unreachableSaves, type GroupEntry, type SaveGroup } from './savegroups'

const TOKEN = 'cloud-token'
/** Copias que se guardan en la nube por juego, como el launcher de PC por defecto. */
const KEEP_CLOUD = 10
/** Copias de antes de restaurar que se guardan en el móvil por juego. */
const KEEP_LOCAL = 5

export class CloudError extends Error {
  constructor(
    message: string,
    readonly kind: 'auth' | 'notfound' | 'storage' | 'network' | 'other' = 'other'
  ) {
    super(message)
  }
}

/* ------------------------------ direcciones ------------------------------ */

// En el navegador de pruebas (npm run android:dev), rl-dev-github en localStorage lleva todo a un GitHub
// falso en 127.0.0.1. En el móvil, nunca.
function devBase(): string | null {
  if (isNative || !import.meta.env.DEV) return null
  const v = localStorage.getItem('rl-dev-github')
  return v && /^http:\/\/127\.0\.0\.1:\d+$/.test(v) ? v : null
}
const apiBase = (): string => devBase() ?? 'https://api.github.com'
const loginBase = (): string => devBase() ?? 'https://github.com'

export function cloudAvailable(): boolean {
  return !!GITHUB_APP.clientId || !!devBase()
}

/** Página de GitHub donde le das a la app acceso a tu repositorio de partidas. */
export function installUrl(): string {
  return `https://github.com/apps/${GITHUB_APP.slug}/installations/new`
}

/* -------------------------------- la sesión -------------------------------- */

/**
 * La sesión, cifrada en el móvil. Si la app de GitHub tiene «Expire user authorization tokens» (lo que
 * recomienda GitHub), el token de acceso dura 8 horas y llega con otro para renovarlo, que dura unos 6
 * meses. Si no, solo hay el de acceso, y no caduca.
 */
interface Auth {
  access: string
  /** Cuándo caduca el de acceso (ms). Sin fecha, no caduca. */
  accessExpires?: number
  refresh?: string
  /** Cuándo caduca el de renovar (ms). */
  refreshExpires?: number
}

/** Lo que contesta GitHub al dar la sesión o al renovarla. */
interface TokenReply {
  access_token?: string
  expires_in?: number
  refresh_token?: string
  refresh_token_expires_in?: number
  error?: string
  interval?: number
}

/** Se renueva un poco antes de que caduque, para que no caduque a mitad de una subida. */
const RENEW_BEFORE = 5 * 60_000
const SIGN_IN = 'Inicia sesión con GitHub en Ajustes.'

let auth: Auth | null | undefined
let renewing: Promise<string> | null = null

function readSession(raw: string | undefined): Auth | null {
  if (!raw) return null
  // Antes se guardaba solo el token de acceso.
  if (!raw.startsWith('{')) return { access: raw }
  try {
    const s = JSON.parse(raw) as Auth
    return typeof s.access === 'string' && s.access ? s : null
  } catch {
    return null
  }
}

async function getSession(): Promise<Auth | null> {
  if (auth === undefined) {
    try {
      auth = readSession((await RecompNative.secretGet({ name: TOKEN })).value)
    } catch {
      auth = null
    }
  }
  return auth
}

async function setSession(value: Auth | null): Promise<void> {
  // Primero en memoria: si GitHub ya ha cambiado los tokens, los nuevos valen aunque no se puedan guardar.
  auth = value
  await RecompNative.secretSet({ name: TOKEN, value: value ? JSON.stringify(value) : '' })
}

function sessionFrom(v: TokenReply, now = Date.now()): Auth {
  return {
    access: v.access_token!,
    accessExpires: v.expires_in ? now + v.expires_in * 1000 : undefined,
    refresh: v.refresh_token || undefined,
    refreshExpires: v.refresh_token && v.refresh_token_expires_in ? now + v.refresh_token_expires_in * 1000 : undefined
  }
}

/** La sesión ya no vale: se borra del móvil y se pide iniciarla otra vez. */
async function endSession(): Promise<CloudError> {
  await setSession(null)
  setState({ cloud: {} })
  return new CloudError('GitHub ya no acepta tu sesión. Vuelve a iniciarla en Ajustes.', 'auth')
}

/**
 * El token de acceso, renovado si está a punto de caducar o si GitHub acaba de rechazar `refused`.
 * Las llamadas a la vez esperan a la misma renovación: cada token de renovar vale una sola vez, y GitHub
 * anula el anterior al usarlo.
 */
async function accessToken(refused?: string): Promise<string> {
  const s = await getSession()
  if (!s) {
    // Sin sesión guardada (no entra en la copia de seguridad de Android): que Ajustes ofrezca iniciarla.
    if (getState().cloud.login) setState({ cloud: {}, sync: {} })
    throw new CloudError(SIGN_IN, 'auth')
  }
  if (renewing) return renewing
  // Si lo rechazado ya no es el de ahora, otra llamada lo ha renovado: vale el nuevo.
  const rejected = refused !== undefined && refused === s.access
  const now = Date.now()
  if (!rejected && (s.accessExpires === undefined || now < s.accessExpires - RENEW_BEFORE)) return s.access
  if (!s.refresh || (s.refreshExpires !== undefined && now > s.refreshExpires)) {
    if (rejected || (s.accessExpires !== undefined && now > s.accessExpires)) throw await endSession()
    return s.access
  }
  renewing = renew(s.refresh).finally(() => {
    renewing = null
  })
  return renewing
}

async function renew(refresh: string): Promise<string> {
  let r
  try {
    r = await requestJson<TokenReply>(
      'POST',
      `${loginBase()}/login/oauth/access_token`,
      { Accept: 'application/json' },
      { client_id: GITHUB_APP.clientId || 'dev', grant_type: 'refresh_token', refresh_token: refresh }
    )
  } catch {
    throw new CloudError('No hay conexión con GitHub.', 'network')
  }
  // Se ha cerrado la sesión mientras tanto: no se guarda la nueva.
  if (!auth) throw new CloudError(SIGN_IN, 'auth')
  const v = r.data
  if (r.status === 200 && v?.access_token) {
    const next = sessionFrom(v)
    await setSession(next)
    return next.access
  }
  // bad_refresh_token: caducado, anulado o ya usado. Hay que volver a iniciar sesión.
  if (v?.error || (r.status >= 400 && r.status < 500)) throw await endSession()
  throw new CloudError(`GitHub no ha renovado la sesión (${r.status}). Se volverá a probar.`, 'network')
}

/**
 * Hace `run` con el token de ahora. Si GitHub lo rechaza (401), renueva la sesión y prueba otra vez; si
 * también lo rechaza, la sesión se acaba.
 */
async function authed<R>(run: (token: string) => Promise<R>, refused: (r: R) => boolean): Promise<R> {
  const first = await accessToken()
  const r = await run(first)
  if (!refused(r)) return r
  const again = await run(await accessToken(first))
  if (!refused(again)) return again
  throw await endSession()
}

export interface DeviceLogin {
  userCode: string
  verificationUri: string
  deviceCode: string
  interval: number
  expiresAt: number
}

/** Pide a GitHub un código para iniciar sesión: el jugador lo escribe en github.com/login/device. */
export async function startLogin(): Promise<DeviceLogin> {
  if (!cloudAvailable()) throw new CloudError('Esta versión aún no trae el inicio de sesión con GitHub.')
  const r = await requestJson<{ device_code: string; user_code: string; verification_uri: string; expires_in: number; interval: number; error?: string }>(
    'POST',
    `${loginBase()}/login/device/code`,
    { Accept: 'application/json' },
    { client_id: GITHUB_APP.clientId || 'dev' }
  )
  const d = r.data
  if (r.status !== 200 || !d?.device_code) throw new CloudError(`GitHub no ha dado un código (${d?.error ?? r.status}).`)
  return {
    userCode: d.user_code,
    verificationUri: d.verification_uri,
    deviceCode: d.device_code,
    interval: Math.max(5, d.interval || 5),
    expiresAt: Date.now() + (d.expires_in || 900) * 1000
  }
}

/**
 * Espera a que el jugador acepte en GitHub. Al aceptar, guarda la sesión (cifrada) y comprueba el
 * repositorio de partidas. `stop()` deja de esperar.
 */
export async function waitLogin(d: DeviceLogin, stopped: () => boolean): Promise<void> {
  let interval = d.interval
  while (!stopped()) {
    if (Date.now() > d.expiresAt) throw new CloudError('El código ha caducado. Vuelve a empezar.')
    await new Promise((r) => setTimeout(r, interval * 1000))
    if (stopped()) return
    let r
    try {
      r = await requestJson<TokenReply>(
        'POST',
        `${loginBase()}/login/oauth/access_token`,
        { Accept: 'application/json' },
        { client_id: GITHUB_APP.clientId || 'dev', device_code: d.deviceCode, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }
      )
    } catch {
      continue // sin conexión un momento: se vuelve a probar
    }
    const v = r.data
    if (v?.access_token) {
      await setSession(sessionFrom(v))
      const c = await connect()
      // Con la sesión recién iniciada, las partidas de todos los juegos instalados, sin esperar.
      if (c.status === 'ok') void backupAll(true)
      return
    }
    switch (v?.error) {
      case 'authorization_pending':
        break
      case 'slow_down':
        interval = Math.max(interval + 5, v.interval ?? 0)
        break
      case 'expired_token':
        throw new CloudError('El código ha caducado. Vuelve a empezar.')
      case 'access_denied':
        throw new CloudError('Has cancelado el inicio de sesión en GitHub.')
      default:
        throw new CloudError(`GitHub no ha dejado iniciar sesión (${v?.error ?? r.status}).`)
    }
  }
}

/** Con la sesión ya guardada: quién eres y si la app llega a tu repositorio de partidas. */
export async function connect(): Promise<CloudState> {
  const user = await gh<{ login: string }>('/user')
  const repo = `${user.login}/${DATA_REPO}`
  const next = await checkRepo({ login: user.login, repo })
  return next
}

export async function checkRepo(base: CloudState = getState().cloud): Promise<CloudState> {
  let next: CloudState = { ...base, checkedAt: Date.now(), message: undefined }
  try {
    const info = await gh<{ private: boolean; full_name: string }>(`/repos/${base.repo}`)
    next = info.private ? { ...next, status: 'ok', repo: info.full_name } : { ...next, status: 'public' }
  } catch (err) {
    if (err instanceof CloudError && err.kind === 'notfound') next = { ...next, status: 'no-repo' }
    else if (err instanceof CloudError && err.kind === 'auth') throw err
    else next = { ...next, status: 'error', message: errorText(err) }
  }
  setState({ cloud: next })
  return next
}

/** Cierra la sesión en el móvil (en GitHub sigue autorizada hasta que la quites en tus ajustes). */
export async function logout(): Promise<void> {
  await setSession(null)
  setState({ cloud: {}, sync: {} })
}

export async function hasSession(): Promise<boolean> {
  return !!(await getSession())
}

/* ------------------------------ API de GitHub ------------------------------ */

async function gh<T>(path: string, init: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown } = {}): Promise<T> {
  const r = await authed(
    async (t) => {
      try {
        return await requestJson<T & { message?: string }>(
          init.method ?? 'GET',
          `${apiBase()}${path}`,
          { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: `Bearer ${t}` },
          init.body
        )
      } catch (err) {
        throw new CloudError(err instanceof NetworkError ? 'No hay conexión con GitHub.' : errorText(err), 'network')
      }
    },
    (x) => x.status === 401
  )
  if (r.status === 404) throw new CloudError('No encontrado.', 'notfound')
  if (r.status === 403 && r.headers['x-ratelimit-remaining'] === '0') throw new CloudError('GitHub pide esperar un rato antes de seguir.', 'network')
  if (r.status >= 400) throw new CloudError(`GitHub ha contestado ${r.status}${r.data?.message ? `: ${r.data.message}` : ''}.`)
  return r.data as T
}

function repoOrThrow(): string {
  const c = getState().cloud
  if (!c.repo || !c.login) throw new CloudError('Inicia sesión con GitHub en Ajustes.', 'auth')
  if (c.status === 'public') throw new CloudError('Tu repositorio de partidas es público: hazlo privado en GitHub antes de usarlo.')
  if (c.status === 'no-repo') throw new CloudError('La app de GitHub del launcher no llega a tu repositorio de partidas: dale acceso en Ajustes.')
  return c.repo
}

interface GhAsset {
  id: number
  name: string
  label: string | null
  size: number
  created_at: string
}

interface GhRelease {
  id: number
  upload_url: string
  assets: GhAsset[]
}

async function gameRelease(pcId: string, name: string, create: boolean): Promise<GhRelease | null> {
  const repo = repoOrThrow()
  try {
    return await gh<GhRelease>(`/repos/${repo}/releases/tags/${savesTag(pcId)}`)
  } catch (err) {
    if (!(err instanceof CloudError && err.kind === 'notfound')) throw err
  }
  if (!create) return null
  return gh<GhRelease>(`/repos/${repo}/releases`, {
    method: 'POST',
    body: {
      tag_name: savesTag(pcId),
      name: `Partidas · ${name}`,
      body: 'Copias de partidas subidas por Recomp Launcher. Cada fichero es una copia completa; el launcher guarda las más recientes.',
      draft: false,
      prerelease: false,
      make_latest: 'false'
    }
  })
}

function toSnapshot(a: GhAsset): CloudSnapshot | null {
  const m = parseSnapshotAsset(a.name)
  if (!m) return null
  return { assetId: a.id, name: a.name, createdAt: a.created_at, device: m.device, fingerprint: m.fingerprint, bytes: a.size, version: labelVersion(a.label) }
}

function snapshotsOf(rel: GhRelease | null): CloudSnapshot[] {
  if (!rel) return []
  return rel.assets
    .map(toSnapshot)
    .filter((s): s is CloudSnapshot => !!s)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}


/** Las copias de la nube de una parte (la compartida con el PC, si no se dice), de la más nueva a la más vieja. */
export async function listCloud(e: AndroidEntry, g: SaveGroup | undefined = pcGroup(e)): Promise<CloudSnapshot[]> {
  if (!g) return []
  return snapshotsOf(await gameRelease(g.gameId, g.title, false))
}

/* ------------------------------ tus partidas ------------------------------ */

interface LocalFile extends SaveFileHash {
  path: string
  zip: string
}

export interface LocalSaves {
  files: LocalFile[]
  fingerprint: string
  bytes: number
  /** Qué era cada entrada `auto` (carpeta o fichero): va en meta.json y sirve para restaurarla. */
  kinds: Record<number, 'dir' | 'file'>
}

const enc = new TextEncoder()

async function sha256Hex(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text))
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Las partidas del móvil de una parte, contadas como en el PC (mismas entradas, nombres y huella). */
export async function localSaves(e: AndroidEntry, g: SaveGroup | undefined = pcGroup(e)): Promise<LocalSaves> {
  const files: LocalFile[] = []
  const kinds: Record<number, 'dir' | 'file'> = {}
  const pkg = e.package
  for (const m of g?.entries ?? []) {
    const skip = (rel: string): boolean => m.exclude.some((x) => x.test(rel))
    if (m.kind === 'glob') {
      const re = wildcard(lastPart(m.path))
      const { files: found } = await RecompNative.saveScan({ path: folderOf(m.path), kind: 'glob', pkg })
      for (const f of found) if (re.test(f.rel) && !skip(f.rel)) files.push(rec(m.index, f.rel, f))
    } else if (m.kind === 'match') {
      const { files: found } = await RecompNative.saveScan({ path: folderOf(m.path), kind: 'match', pkg, pattern: segRe(lastPart(m.path)).source })
      for (const f of found) if (!skip(f.rel)) files.push(rec(m.index, f.rel, f))
    } else if (m.kind === 'file') {
      const { files: found } = await RecompNative.saveScan({ path: m.path, kind: 'file', pkg })
      for (const f of found) files.push(rec(m.index, m.pcName ?? f.rel, f))
    } else if (m.kind === 'dir') {
      const { files: found } = await RecompNative.saveScan({ path: m.path, kind: 'dir', pkg })
      for (const f of found) if (!skip(f.rel)) files.push(rec(m.index, f.rel, f))
    } else {
      const r = await RecompNative.saveScan({ path: m.path, kind: 'auto', pkg })
      if (r.kind !== 'dir' && r.kind !== 'file') continue
      kinds[m.index] = r.kind
      for (const f of r.files) if (r.kind === 'file' || !skip(f.rel)) files.push(rec(m.index, f.rel, f))
    }
  }
  return { files, kinds, fingerprint: await fingerprintWith(files, sha256Hex), bytes: files.reduce((s, f) => s + f.size, 0) }
}

function rec(index: number, rel: string, f: { path: string; size: number; sha256: string }): LocalFile {
  return { entry: index, rel, size: f.size, sha256: f.sha256, path: f.path, zip: `e${index}/${rel}` }
}

function deviceName(): string {
  const s = getState()
  return s.settings.deviceName?.trim() || s.device?.model || 'Android'
}

/** Si la copia la subió este móvil: su nombre va en el de la copia, como lo escribe safeName. */
export function fromThisDevice(snap: CloudSnapshot | undefined): boolean {
  return !!snap && snap.device === safeName(deviceName())
}

function metaFor(e: AndroidEntry, g: SaveGroup, local: LocalSaves, reason: string, createdAt: Date): SnapshotMeta {
  const s = getState()
  // Si el port numera sus versiones a su manera, compararlas con las del PC no dice nada.
  const own = g.kind === 'pc' && e.crossSave?.versions === 'own'
  return {
    format: 1,
    gameId: g.gameId,
    createdAt: createdAt.toISOString(),
    reason,
    device: deviceName(),
    version: e.package && !own ? s.packages[e.package]?.versionName : undefined,
    fingerprint: local.fingerprint,
    files: local.files.length,
    bytes: local.bytes,
    entries: g.entries.flatMap((m) => {
      const kind: SaveKind | undefined = m.kind === 'auto' ? local.kinds[m.index] : m.kind === 'match' ? 'glob' : m.kind
      return kind ? [{ index: m.index, spec: m.path, kind }] : []
    }),
    platform: 'android'
  }
}

/* ------------------------------ sincronizar ------------------------------ */

function setSync(key: string, patch: Partial<SyncInfo> | null): void {
  setState((s) => {
    const sync = { ...s.sync }
    if (patch === null) delete sync[key]
    else sync[key] = { ...(sync[key] ?? { kind: 'no-cloud' }), ...patch }
    return { sync }
  })
}

function markSynced(key: string, fingerprint: string, asset: string): void {
  setState((s) => ({ synced: { ...s.synced, [key]: { fingerprint, asset, at: new Date().toISOString() } } }))
}

/** Por qué no se ha podido leer la partida, en lo que entiende la ficha. */
function failKind(err: unknown): SyncInfo['kind'] {
  const code = errorCode(err)
  if (code === 'NO_PRIVILEGED') return 'no-access'
  if (code === 'NO_STORAGE') return 'no-storage'
  return 'error'
}

/**
 * Con una parte vacía en el móvil, si la última copia no trae nada que falte aquí:
 * - la parte ya se quedó vacía con esa copia, o con una más vieja que elegiste después;
 * - o la copia es de antes de que el juego se compartiera con el PC, y lo que trae sigue en el móvil.
 */
async function nothingMissing(e: AndroidEntry, g: SaveGroup, latest: CloudSnapshot, synced: SyncRecord | undefined): Promise<boolean> {
  if (synced?.fingerprint === 'empty' && (synced.asset === latest.name || latest.createdAt < synced.at)) return true
  const before = beforeSharing(e, g)
  if (!before) return false
  const { files } = await localSaves(e, before)
  // Las `saves` de una ficha solo crecen por el final: la copia puede ser de cuando llevaba menos.
  for (const m of before.entries) {
    const then = files.filter((f) => f.entry <= m.index)
    if ((await fingerprintWith(then, sha256Hex)).slice(0, 12) === latest.fingerprint) return true
  }
  return false
}

/** Seguir sin lo que trae esa copia de una parte que en el móvil está vacía: no se vuelve a preguntar por ella. */
export function leaveCopy(g: SaveGroup, snap: CloudSnapshot): void {
  markSynced(g.key, 'empty', snap.name)
}

/** Compara la partida del móvil de una parte (la compartida con el PC, si no se dice) con su última copia en la nube. */
export async function checkSync(e: AndroidEntry, g: SaveGroup | undefined = pcGroup(e)): Promise<SyncInfo> {
  if (!g) return { kind: 'no-cloud' }
  const c = getState().cloud
  if (!c.login || c.status !== 'ok') {
    const info: SyncInfo = { kind: 'no-cloud' }
    setSync(g.key, info)
    return info
  }
  setSync(g.key, { busy: 'check' })
  try {
    const [local, list] = await Promise.all([localSaves(e, g), listCloud(e, g)])
    const latest = list[0]
    const synced = getState().synced[g.key]
    let kind = compareWithCloud({ fingerprint: local.fingerprint, files: local.files.length }, latest, synced)
    const settled = kind === 'cloud-newer' && !!latest && !local.files.length && (await nothingMissing(e, g, latest, synced))
    if (settled) kind = 'in-sync'
    if (kind === 'in-sync' && latest && (settled || local.files.length) && (synced?.fingerprint !== local.fingerprint || synced?.asset !== latest.name))
      markSynced(g.key, local.fingerprint, latest.name)
    const info: SyncInfo = { kind, latest, local: { files: local.files.length, bytes: local.bytes }, checkedAt: Date.now() }
    setSync(g.key, { ...info, busy: undefined, message: undefined })
    return info
  } catch (err) {
    const info: SyncInfo = { kind: failKind(err), message: errorText(err) }
    setSync(g.key, { ...info, latest: undefined, local: undefined, busy: undefined })
    return info
  }
}

/** Las subidas en marcha, por parte: dos a la vez (al volver del juego y la de todos) serían dos copias iguales. */
const uploading = new Map<string, Promise<CloudSnapshot | null>>()

/** Sube la partida del móvil de una parte, si la nube no la tiene ya. Devuelve la copia (o null si no hay partida). */
export function uploadSaves(e: AndroidEntry, reason = 'manual', g: SaveGroup | undefined = pcGroup(e)): Promise<CloudSnapshot | null> {
  if (!g) return Promise.resolve(null)
  const running = uploading.get(g.key)
  if (running) return running
  const p = upload(e, reason, g).finally(() => uploading.delete(g.key))
  uploading.set(g.key, p)
  return p
}

async function upload(e: AndroidEntry, reason: string, g: SaveGroup): Promise<CloudSnapshot | null> {
  const repo = repoOrThrow()
  setSync(g.key, { busy: 'upload' })
  let zipPath: string | undefined
  try {
    const local = await localSaves(e, g)
    if (!local.files.length) return null
    const rel = await gameRelease(g.gameId, g.title, true)
    if (!rel) throw new CloudError('No se ha podido preparar el sitio de las partidas en GitHub.')
    const fp12 = local.fingerprint.slice(0, 12)
    const already = snapshotsOf(rel).find((x) => x.fingerprint === fp12)
    if (already) {
      markSynced(g.key, local.fingerprint, already.name)
      return already
    }
    const now = new Date()
    const meta = metaFor(e, g, local, reason, now)
    const name = snapshotAssetName(g.gameId, now, deviceName(), local.fingerprint)
    const zip = await RecompNative.saveZip({ name, meta: JSON.stringify(meta, null, 2), files: local.files.map((f) => ({ path: f.path, zip: f.zip })), dest: 'cache' })
    zipPath = zip.path
    const base = rel.upload_url.replace(/\{.*\}$/, '')
    const label = snapshotLabel(now, deviceName(), meta.version)
    const uploadUrl = `${base}?name=${encodeURIComponent(name)}&label=${encodeURIComponent(label)}`
    const up = await authed((t) => RecompNative.githubUpload({ url: uploadUrl, token: t, path: zip.path }), (u) => u.status === 401)
    if (up.status >= 300) throw new CloudError(`GitHub no ha aceptado la copia (${up.status}).`)
    const asset = JSON.parse(up.body) as GhAsset
    markSynced(g.key, local.fingerprint, asset.name)
    void pruneCloud(repo, g)
    return toSnapshot(asset)
  } finally {
    if (zipPath) void RecompNative.deleteFile({ path: zipPath }).catch(() => {})
    setSync(g.key, { busy: undefined })
  }
}

async function pruneCloud(repo: string, g: SaveGroup): Promise<void> {
  try {
    const list = snapshotsOf(await gameRelease(g.gameId, g.title, false))
    // Nunca la última de cada equipo: las del móvil no dejan al PC sin la suya.
    for (const old of pruneSnapshots(list, KEEP_CLOUD)) await gh(`/repos/${repo}/releases/assets/${old.assetId}`, { method: 'DELETE' }).catch(() => {})
  } catch {
    /* se intentará la próxima vez */
  }
}

function targetsFor(e: AndroidEntry, g: SaveGroup, meta: SnapshotMeta): SaveRestoreTarget[] {
  const inCopy = new Map(meta.entries.map((x) => [x.index, x]))
  const pkg = e.package
  return g.entries.flatMap((m): SaveRestoreTarget[] => {
    const got = inCopy.get(m.index)
    if (!got) return []
    const exclude = m.exclude.map((r) => r.source)
    if (m.kind === 'glob') return [{ index: m.index, path: folderOf(m.path), kind: 'glob', pkg, pattern: wildcard(lastPart(m.path)).source, exclude }]
    if (m.kind === 'match') return [{ index: m.index, path: folderOf(m.path), kind: 'match', pkg, pattern: segRe(lastPart(m.path)).source, exclude }]
    const kind = m.kind === 'auto' ? (got.kind === 'dir' || got.kind === 'file' ? got.kind : null) : m.kind
    return kind ? [{ index: m.index, path: m.path, kind, pkg, exclude }] : []
  })
}

/** La carpeta del móvil con las copias de antes de restaurar de una parte. */
function backupDir(e: AndroidEntry, g: SaveGroup): string {
  return g.kind === 'pc' ? e.id : `${e.id}-android`
}

/** Guarda en el móvil una copia de la partida de ahora (antes de restaurar otra encima). */
async function backupNow(e: AndroidEntry, g: SaveGroup, reason: string): Promise<void> {
  const local = await localSaves(e, g)
  if (!local.files.length) return
  const now = new Date()
  const meta = metaFor(e, g, local, reason, now)
  const game = backupDir(e, g)
  await RecompNative.saveZip({
    name: `${stamp(now)}_${reason}.zip`,
    meta: JSON.stringify(meta, null, 2),
    files: local.files.map((f) => ({ path: f.path, zip: f.zip })),
    dest: 'backup',
    game
  })
  const { files } = await RecompNative.saveBackups({ game })
  const old = files.sort((a, b) => b.mtime - a.mtime).slice(KEEP_LOCAL)
  for (const f of old) await RecompNative.deleteFile({ path: f.path }).catch(() => {})
}

/**
 * Pone una copia en su sitio. Una del móvil de antes de que el juego se compartiera con el PC trae también lo
 * que ahora va en la parte compartida. Se pone entera si la has elegido tú en «Copias» (`picked`) o si en el
 * móvil no hay nada compartido. Si lo hay, se queda como está: puede ser más nuevo que la copia.
 */
async function restoreZip(e: AndroidEntry, g: SaveGroup, zip: string, picked: boolean): Promise<void> {
  const meta = JSON.parse((await RecompNative.saveReadMeta({ zip })).meta) as SnapshotMeta
  if (meta.gameId !== g.gameId) throw new CloudError('Esa copia es de otro juego.')
  const old = oldPart(e, g, meta.entries.map((x) => x.index))
  const whole = old && (picked || !(await localSaves(e)).files.length) ? old : undefined
  const targets = targetsFor(e, whole ?? g, meta)
  if (!targets.length) {
    if (old) return
    throw new CloudError('Esa copia no trae nada de lo que se guarda en el móvil.')
  }
  await backupNow(e, whole ?? g, 'antes-de-restaurar')
  await RecompNative.saveRestore({ zip, targets })
  if (whole) void checkSync(e)
}

/**
 * Pone en el móvil una copia de la nube. Antes guarda en el móvil la partida de ahora. `picked`: la has elegido
 * tú en «Copias» (ver restoreZip).
 */
export async function restoreSaves(e: AndroidEntry, snap: CloudSnapshot, g: SaveGroup | undefined = pcGroup(e), picked = false): Promise<void> {
  if (!g) throw new CloudError('Este juego no tiene partidas que restaurar.')
  const repo = repoOrThrow()
  if (!(await hasSession())) throw new CloudError(SIGN_IN, 'auth')
  setSync(g.key, { busy: 'restore' })
  let file: string | undefined
  try {
    const assetUrl = `${apiBase()}/repos/${repo}/releases/assets/${snap.assetId}`
    const got = await authed(
      (t) =>
        RecompNative.githubDownload({ url: assetUrl, token: t, name: snap.name }).then(
          (d) => d.path,
          (err: unknown) => {
            if (errorCode(err) === 'HTTP_401') return null
            throw new CloudError(errorText(err), 'network')
          }
        ),
      (p) => p === null
    )
    file = got!
    await restoreZip(e, g, file, picked)
    // Se apunta lo que ha quedado aquí: una copia del PC puede traer algo que el móvil no usa.
    const now = await localSaves(e, g)
    markSynced(g.key, now.fingerprint, snap.name)
  } finally {
    if (file) void RecompNative.deleteFile({ path: file }).catch(() => {})
    setSync(g.key, { busy: undefined })
  }
  void checkSync(e, g)
}

export interface LocalBackup {
  path: string
  name: string
  size: number
  mtime: number
}

/** Las copias que guarda el móvil de una parte (las de antes de restaurar), de la más nueva a la más vieja. */
export async function localBackups(e: AndroidEntry, g: SaveGroup | undefined = pcGroup(e)): Promise<LocalBackup[]> {
  if (!g) return []
  try {
    return (await RecompNative.saveBackups({ game: backupDir(e, g) })).files.sort((a, b) => b.mtime - a.mtime)
  } catch {
    return []
  }
}

/** Vuelve a una copia del móvil (la de antes de restaurar, por ejemplo). */
export async function restoreBackup(e: AndroidEntry, b: LocalBackup, g: SaveGroup | undefined = pcGroup(e)): Promise<void> {
  if (!g) return
  setSync(g.key, { busy: 'restore' })
  try {
    await restoreZip(e, g, b.path, true)
  } finally {
    setSync(g.key, { busy: undefined })
  }
  void checkSync(e, g)
}

/* ------------------------- el acceso a Android/data ------------------------- */

/** Mira cómo está el acceso a Android/data y, si ya se emparejó y la depuración inalámbrica está encendida, lo deja en marcha. */
export async function ensurePrivileged(start = true): Promise<PrivilegedState | null> {
  try {
    let st = await RecompNative.privilegedState()
    if (start && st.needed && !st.running && st.paired && st.wireless) {
      try {
        await RecompNative.privilegedStart()
        st = { ...st, running: true }
      } catch (err) {
        if (errorCode(err) === 'NOT_PAIRED') st = { ...st, paired: false }
      }
    }
    setState({ privileged: st })
    return st
  } catch {
    return null
  }
}

/* ------------------------- subir todo lo que cambie ------------------------- */

/** Sube lo que haya cambiado de un juego (cada parte, en su release). Devuelve cuántas partes subió. */
export async function backupGame(e: AndroidEntry, reason: string): Promise<number> {
  let n = 0
  for (const g of groupsOf(e)) {
    const v = await checkSync(e, g)
    if (v.kind !== 'local-newer' && v.kind !== 'conflict') continue
    try {
      if (await uploadSaves(e, reason, g)) n++
      void checkSync(e, g)
    } catch (err) {
      setSync(g.key, { kind: 'error', message: errorText(err) })
    }
  }
  return n
}

let backingUp: Promise<void> | null = null
let lastAll = 0
/** Cada cuánto se repasan todos los juegos al volver a la app. */
const ALL_EVERY = 10 * 60_000

/**
 * Sube las partidas de todos los juegos instalados que hayan cambiado: al abrir la app y al volver a ella
 * (como mucho cada 10 minutos). Lo de Android/data, si el acceso está en marcha. Sigue «Subir la partida
 * al volver del juego» de Ajustes.
 */
export function backupAll(force = false): Promise<void> {
  if (backingUp) return backingUp
  if (!force && Date.now() - lastAll < ALL_EVERY) return Promise.resolve()
  backingUp = (async () => {
    const s = getState()
    if (!s.settings.cloudAuto || s.cloud.status !== 'ok' || !s.cloud.login) return
    const games = allEntries(s).filter((e) => isInstalled(s, e) && groupsOf(e).length)
    if (!games.length) return
    if (games.some(needsPrivileged)) await ensurePrivileged()
    const saved: string[] = []
    for (const e of games) {
      try {
        if (await backupGame(e, 'auto')) saved.push(e.name)
      } catch {
        /* el siguiente */
      }
    }
    if (saved.length === 1) toast(`Partida de ${saved[0]} guardada en tu GitHub privado.`)
    else if (saved.length > 1) toast(`Partidas de ${saved.length} juegos guardadas en tu GitHub privado.`)
  })().finally(() => {
    backingUp = null
    lastAll = Date.now()
  })
  return backingUp
}

/* --------------------------- al jugar y al volver --------------------------- */

/** El juego que se abrió desde el launcher, para subir su partida al volver. */
let session: { id: string; at: number } | null = null

export function noteSession(id: string): void {
  session = { id, at: Date.now() }
}

/** Al volver a la app: si la partida del juego que se abrió ha cambiado, se sube (si así está en Ajustes). */
export async function afterSession(find: (id: string) => AndroidEntry | undefined): Promise<void> {
  const s = getState()
  const cur = session
  if (!cur || !s.settings.cloudAuto || s.cloud.status !== 'ok') return
  // Volver a los pocos segundos no es haber jugado (por ejemplo, si el juego no llegó a abrirse).
  if (Date.now() - cur.at < 15_000) return
  session = null
  const e = find(cur.id)
  if (!e || !groupsOf(e).length) return
  if (needsPrivileged(e)) await ensurePrivileged()
  try {
    const n = await backupGame(e, 'sesion')
    if (n) toast(`Partida de ${e.name} guardada en tu GitHub privado.`)
  } catch (err) {
    toast(`No se ha podido subir la partida de ${e.name}: ${errorText(err)}`)
  }
}
