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
// - Las partidas de otros juegos se leen con «Acceso a todos los archivos», que das tú en Android, y solo
//   las rutas de {storage} que dice el catálogo.
import type { AndroidEntry, AndroidSaveMap } from '@shared/android'
import {
  compareWithCloud,
  excludeRe,
  fingerprintWith,
  labelVersion,
  parseSnapshotAsset,
  savesTag,
  snapshotAssetName,
  snapshotLabel,
  stamp,
  wildcard,
  type SaveFileHash,
  type SnapshotMeta
} from '@shared/savesync'
import { getState, setState, toast, type CloudSnapshot, type CloudState, type SyncInfo } from './app'
import { DATA_REPO, GITHUB_APP } from './config'
import { NetworkError, requestJson } from './http'
import { errorCode, errorText, isNative, RecompNative, type SaveRestoreTarget } from './native'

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
  if (!s) throw new CloudError(SIGN_IN, 'auth')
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
      await connect()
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

/** Las copias de la nube de un juego, de la más nueva a la más vieja. */
export async function listCloud(e: AndroidEntry): Promise<CloudSnapshot[]> {
  const cs = e.crossSave
  if (!cs) return []
  return snapshotsOf(await gameRelease(cs.pc, e.name, false))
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
}

const enc = new TextEncoder()

async function sha256Hex(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text))
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function lastPart(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

function folderOf(path: string): string {
  return path.slice(0, path.lastIndexOf('/'))
}

/** Las partidas del móvil de un juego, contadas como en el PC (mismas entradas, nombres y huella). */
export async function localSaves(e: AndroidEntry): Promise<LocalSaves> {
  const files: LocalFile[] = []
  for (const m of e.crossSave?.entries ?? []) {
    const ex = (m.exclude ?? []).map(excludeRe)
    if (m.kind === 'glob') {
      const re = wildcard(lastPart(m.path))
      const { files: found } = await RecompNative.saveScan({ path: folderOf(m.path), kind: 'glob' })
      for (const f of found) if (re.test(f.rel) && !ex.some((x) => x.test(f.rel))) files.push(rec(m, f.rel, f))
    } else if (m.kind === 'file') {
      const { files: found } = await RecompNative.saveScan({ path: m.path, kind: 'file' })
      for (const f of found) files.push(rec(m, m.pcName ?? f.rel, f))
    } else {
      const { files: found } = await RecompNative.saveScan({ path: m.path, kind: 'dir' })
      for (const f of found) if (!ex.some((x) => x.test(f.rel))) files.push(rec(m, f.rel, f))
    }
  }
  return { files, fingerprint: await fingerprintWith(files, sha256Hex), bytes: files.reduce((s, f) => s + f.size, 0) }
}

function rec(m: AndroidSaveMap, rel: string, f: { path: string; size: number; sha256: string }): LocalFile {
  return { entry: m.index, rel, size: f.size, sha256: f.sha256, path: f.path, zip: `e${m.index}/${rel}` }
}

function deviceName(): string {
  const s = getState()
  return s.settings.deviceName?.trim() || s.device?.model || 'Android'
}

function metaFor(e: AndroidEntry, local: LocalSaves, reason: string, createdAt: Date): SnapshotMeta {
  const s = getState()
  return {
    format: 1,
    gameId: e.crossSave!.pc,
    createdAt: createdAt.toISOString(),
    reason,
    device: deviceName(),
    // Si el port numera sus versiones a su manera, compararlas con las del PC no dice nada.
    version: e.package && e.crossSave?.versions !== 'own' ? s.packages[e.package]?.versionName : undefined,
    fingerprint: local.fingerprint,
    files: local.files.length,
    bytes: local.bytes,
    entries: e.crossSave!.entries.map((m) => ({ index: m.index, spec: m.path, kind: m.kind })),
    platform: 'android'
  }
}

/* ------------------------------ sincronizar ------------------------------ */

function setSync(id: string, patch: Partial<SyncInfo> | null): void {
  setState((s) => {
    const sync = { ...s.sync }
    if (patch === null) delete sync[id]
    else sync[id] = { ...(sync[id] ?? { kind: 'no-cloud' }), ...patch }
    return { sync }
  })
}

function markSynced(id: string, fingerprint: string, asset: string): void {
  setState((s) => ({ synced: { ...s.synced, [id]: { fingerprint, asset, at: new Date().toISOString() } } }))
}

async function storageOk(): Promise<boolean> {
  try {
    return (await RecompNative.storageAccess()).granted
  } catch {
    return false
  }
}

/** Compara la partida del móvil con la última copia de la nube. */
export async function checkSync(e: AndroidEntry): Promise<SyncInfo> {
  const c = getState().cloud
  if (!e.crossSave) return { kind: 'no-cloud' }
  if (!c.login || c.status !== 'ok') {
    const info: SyncInfo = { kind: 'no-cloud' }
    setSync(e.id, info)
    return info
  }
  if (!(await storageOk())) {
    const info: SyncInfo = { kind: 'no-storage' }
    setSync(e.id, info)
    return info
  }
  setSync(e.id, { busy: 'check' })
  try {
    const [local, list] = await Promise.all([localSaves(e), listCloud(e)])
    const latest = list[0]
    const synced = getState().synced[e.id]
    const kind = compareWithCloud({ fingerprint: local.fingerprint, files: local.files.length }, latest, synced)
    if (kind === 'in-sync' && latest && local.files.length && (synced?.fingerprint !== local.fingerprint || synced?.asset !== latest.name))
      markSynced(e.id, local.fingerprint, latest.name)
    const info: SyncInfo = { kind, latest, local: { files: local.files.length, bytes: local.bytes }, checkedAt: Date.now() }
    setSync(e.id, { ...info, busy: undefined, message: undefined })
    return info
  } catch (err) {
    const info: SyncInfo = { kind: 'error', message: errorText(err) }
    setSync(e.id, { ...info, busy: undefined })
    return info
  }
}

/** Sube la partida del móvil, si la nube no la tiene ya. Devuelve la copia (o null si no hay partida). */
export async function uploadSaves(e: AndroidEntry, reason = 'manual'): Promise<CloudSnapshot | null> {
  const cs = e.crossSave
  if (!cs) return null
  const repo = repoOrThrow()
  if (!(await storageOk())) throw new CloudError('Falta el permiso de acceso a los archivos.', 'storage')
  setSync(e.id, { busy: 'upload' })
  let zipPath: string | undefined
  try {
    const local = await localSaves(e)
    if (!local.files.length) return null
    const rel = await gameRelease(cs.pc, e.name, true)
    if (!rel) throw new CloudError('No se ha podido preparar el sitio de las partidas en GitHub.')
    const fp12 = local.fingerprint.slice(0, 12)
    const already = snapshotsOf(rel).find((x) => x.fingerprint === fp12)
    if (already) {
      markSynced(e.id, local.fingerprint, already.name)
      return already
    }
    const now = new Date()
    const meta = metaFor(e, local, reason, now)
    const name = snapshotAssetName(cs.pc, now, deviceName(), local.fingerprint)
    const zip = await RecompNative.saveZip({ name, meta: JSON.stringify(meta, null, 2), files: local.files.map((f) => ({ path: f.path, zip: f.zip })), dest: 'cache' })
    zipPath = zip.path
    const base = rel.upload_url.replace(/\{.*\}$/, '')
    const label = snapshotLabel(now, deviceName(), meta.version)
    const uploadUrl = `${base}?name=${encodeURIComponent(name)}&label=${encodeURIComponent(label)}`
    const up = await authed((t) => RecompNative.githubUpload({ url: uploadUrl, token: t, path: zip.path }), (u) => u.status === 401)
    if (up.status >= 300) throw new CloudError(`GitHub no ha aceptado la copia (${up.status}).`)
    const asset = JSON.parse(up.body) as GhAsset
    markSynced(e.id, local.fingerprint, asset.name)
    void pruneCloud(repo, cs.pc, e.name)
    return toSnapshot(asset)
  } finally {
    if (zipPath) void RecompNative.deleteFile({ path: zipPath }).catch(() => {})
    setSync(e.id, { busy: undefined })
  }
}

async function pruneCloud(repo: string, pcId: string, name: string): Promise<void> {
  try {
    const list = snapshotsOf(await gameRelease(pcId, name, false))
    for (const old of list.slice(KEEP_CLOUD)) await gh(`/repos/${repo}/releases/assets/${old.assetId}`, { method: 'DELETE' }).catch(() => {})
  } catch {
    /* se intentará la próxima vez */
  }
}

function targetsFor(e: AndroidEntry, meta: SnapshotMeta): SaveRestoreTarget[] {
  const inCopy = new Set(meta.entries.map((x) => x.index))
  return e
    .crossSave!.entries.filter((m) => inCopy.has(m.index))
    .map((m) =>
      m.kind === 'glob'
        ? { index: m.index, path: folderOf(m.path), kind: m.kind, pattern: wildcard(lastPart(m.path)).source, exclude: (m.exclude ?? []).map((p) => excludeRe(p).source) }
        : { index: m.index, path: m.path, kind: m.kind, exclude: (m.exclude ?? []).map((p) => excludeRe(p).source) }
    )
}

/** Guarda en el móvil una copia de la partida de ahora (antes de restaurar otra encima). */
async function backupNow(e: AndroidEntry, reason: string): Promise<void> {
  const local = await localSaves(e)
  if (!local.files.length) return
  const now = new Date()
  const meta = metaFor(e, local, reason, now)
  await RecompNative.saveZip({
    name: `${stamp(now)}_${reason}.zip`,
    meta: JSON.stringify(meta, null, 2),
    files: local.files.map((f) => ({ path: f.path, zip: f.zip })),
    dest: 'backup',
    game: e.id
  })
  const { files } = await RecompNative.saveBackups({ game: e.id })
  const old = files.sort((a, b) => b.mtime - a.mtime).slice(KEEP_LOCAL)
  for (const f of old) await RecompNative.deleteFile({ path: f.path }).catch(() => {})
}

async function restoreZip(e: AndroidEntry, zip: string): Promise<void> {
  const meta = JSON.parse((await RecompNative.saveReadMeta({ zip })).meta) as SnapshotMeta
  if (meta.gameId !== e.crossSave!.pc) throw new CloudError('Esa copia es de otro juego.')
  const targets = targetsFor(e, meta)
  if (!targets.length) throw new CloudError('Esa copia no trae nada de lo que se comparte con el móvil.')
  await backupNow(e, 'antes-de-restaurar')
  await RecompNative.saveRestore({ zip, targets })
}

/** Pone en el móvil una copia de la nube. Antes guarda en el móvil la partida de ahora. */
export async function restoreSaves(e: AndroidEntry, snap: CloudSnapshot): Promise<void> {
  const repo = repoOrThrow()
  if (!(await storageOk())) throw new CloudError('Falta el permiso de acceso a los archivos.', 'storage')
  if (!(await hasSession())) throw new CloudError(SIGN_IN, 'auth')
  setSync(e.id, { busy: 'restore' })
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
    await restoreZip(e, file)
    // Se apunta lo que ha quedado aquí: una copia del PC puede traer algo que el móvil no usa.
    const now = await localSaves(e)
    markSynced(e.id, now.fingerprint, snap.name)
  } finally {
    if (file) void RecompNative.deleteFile({ path: file }).catch(() => {})
    setSync(e.id, { busy: undefined })
  }
  void checkSync(e)
}

export interface LocalBackup {
  path: string
  name: string
  size: number
  mtime: number
}

/** Las copias que guarda el móvil de un juego (las de antes de restaurar), de la más nueva a la más vieja. */
export async function localBackups(e: AndroidEntry): Promise<LocalBackup[]> {
  try {
    return (await RecompNative.saveBackups({ game: e.id })).files.sort((a, b) => b.mtime - a.mtime)
  } catch {
    return []
  }
}

/** Vuelve a una copia del móvil (la de antes de restaurar, por ejemplo). */
export async function restoreBackup(e: AndroidEntry, b: LocalBackup): Promise<void> {
  if (!(await storageOk())) throw new CloudError('Falta el permiso de acceso a los archivos.', 'storage')
  setSync(e.id, { busy: 'restore' })
  try {
    await restoreZip(e, b.path)
  } finally {
    setSync(e.id, { busy: undefined })
  }
  void checkSync(e)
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
  if (!e?.crossSave) return
  const v = await checkSync(e)
  if (v.kind !== 'local-newer' && v.kind !== 'conflict') return
  try {
    const up = await uploadSaves(e, 'sesion')
    if (up) toast(`Partida de ${e.name} guardada en tu GitHub privado.`)
    void checkSync(e)
  } catch (err) {
    toast(`No se ha podido subir la partida de ${e.name}: ${errorText(err)}`)
  }
}
