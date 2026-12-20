import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import type { BackupInfo, CatalogEntry, CloudInfo, CloudSnapshot, SyncVerdict } from '@shared/types'
import { getEntry } from './catalog'
import { downloadFile } from './download'
import { api, authHeaders, GithubError, uploadReleaseAsset, viewerLogin } from './github'
import { paths } from './paths'
import { mergeCompleted } from '@shared/completed'
import { compareWithCloud, labelVersion, parseSnapshotAsset, pruneSnapshots, safeName, snapshotAssetName, snapshotLabel } from '@shared/savesync'
import { createSnapshot, currentFingerprint, listSnapshots, restoreSnapshot } from './saves'
import { store } from './store'
import { errorMessage } from './util'

/**
 * Partidas en la nube, en un repositorio PRIVADO de tu GitHub.
 *
 * - Cada juego tiene una release "saves-<id>" en ese repo; cada copia es un
 *   asset zip de esa release (no engorda el historial de git).
 * - Se guardan las N copias más recientes por juego (Ajustes).
 * - data/library.json guarda los recomps que añades, tu tiempo de juego y tus juegos completados.
 */

export const DEFAULT_DATA_REPO = 'recomp-launcher-data'

interface GhAsset {
  id: number
  name: string
  label: string | null
  size: number
  created_at: string
}
interface GhRelease {
  id: number
  tag_name: string
  assets: GhAsset[]
}
interface GhRepo {
  full_name: string
  private: boolean
  default_branch: string
}

function repoOrThrow(): string {
  const repo = store.settings.cloud.repo
  if (!store.settings.cloud.enabled || !repo) throw new Error('Las partidas en la nube no están activadas.')
  return repo
}

let repoCheck: { repo: string; ok: boolean; at: number; error?: string } | null = null

export async function cloudInfo(force = false): Promise<CloudInfo> {
  const { enabled, repo } = store.settings.cloud
  if (!enabled || !repo) return { enabled: false, repo }
  if (!force && repoCheck?.repo === repo && Date.now() - repoCheck.at < 10 * 60_000)
    return { enabled, repo, repoExists: repoCheck.ok, error: repoCheck.error }
  try {
    const r = await api<GhRepo>(`/repos/${repo}`)
    const error = r.private ? undefined : 'El repositorio de partidas es PÚBLICO. Hazlo privado en GitHub.'
    repoCheck = { repo, ok: true, at: Date.now(), error }
    return { enabled, repo, repoExists: true, error }
  } catch (err) {
    const error = err instanceof GithubError && err.status === 404 ? 'No encuentro el repositorio (¿lo has borrado?).' : errorMessage(err)
    repoCheck = { repo, ok: false, at: Date.now(), error }
    return { enabled, repo, repoExists: false, error }
  }
}

/** Activa la nube: usa (o crea) el repo privado <tu-usuario>/<nombre>. */
export async function connectCloud(name = DEFAULT_DATA_REPO): Promise<CloudInfo> {
  const login = await viewerLogin()
  const full = `${login}/${name}`
  let existing: GhRepo | null = null
  try {
    existing = await api<GhRepo>(`/repos/${full}`)
  } catch (err) {
    if (!(err instanceof GithubError && err.status === 404)) throw err
  }
  if (existing && !existing.private)
    throw new Error(`El repositorio ${full} ya existe y es público. Elige otro nombre o hazlo privado en GitHub.`)
  if (!existing) {
    await api(`/user/repos`, {
      method: 'POST',
      body: {
        name,
        private: true,
        description: 'Partidas y datos de Recomp Launcher (privado)',
        auto_init: true,
        has_issues: false,
        has_wiki: false,
        has_projects: false
      }
    })
  }
  store.settings.cloud = { ...store.settings.cloud, enabled: true, repo: full }
  await store.saveSettings()
  repoCheck = null
  return cloudInfo(true)
}

export async function disconnectCloud(): Promise<void> {
  store.settings.cloud = { ...store.settings.cloud, enabled: false }
  await store.saveSettings()
}

async function gameRelease(gameId: string, create: boolean): Promise<GhRelease | null> {
  const repo = repoOrThrow()
  try {
    return await api<GhRelease>(`/repos/${repo}/releases/tags/saves-${gameId}`)
  } catch (err) {
    if (!(err instanceof GithubError && err.status === 404)) throw err
  }
  if (!create) return null
  let entry: CatalogEntry | undefined
  try {
    entry = await getEntry(gameId)
  } catch {
    entry = undefined
  }
  return api<GhRelease>(`/repos/${repo}/releases`, {
    method: 'POST',
    body: {
      tag_name: `saves-${gameId}`,
      name: `Partidas · ${entry?.name ?? gameId}`,
      body: 'Copias de partidas subidas por Recomp Launcher. Cada fichero es una copia completa; el launcher guarda las más recientes.',
      draft: false,
      prerelease: false,
      make_latest: 'false'
    }
  })
}

/** Una copia de la nube, por el nombre de su fichero (las sube el PC o la app Android, igual). */
function toSnapshot(a: GhAsset): CloudSnapshot | null {
  const m = parseSnapshotAsset(a.name)
  if (!m) return null
  return {
    assetId: a.id,
    name: a.name,
    createdAt: a.created_at,
    device: m.device,
    fingerprint: m.fingerprint,
    bytes: a.size,
    version: labelVersion(a.label)
  }
}

export async function listCloud(gameId: string): Promise<CloudSnapshot[]> {
  const rel = await gameRelease(gameId, false)
  if (!rel) return []
  return rel.assets
    .map(toSnapshot)
    .filter((s): s is CloudSnapshot => !!s)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

async function markSynced(gameId: string, fingerprint: string, asset?: string): Promise<void> {
  await store.updateGame(gameId, { cloud: { fingerprint, at: new Date().toISOString(), asset } })
}

export async function uploadSnapshot(gameId: string, snap: BackupInfo): Promise<CloudSnapshot> {
  const repo = repoOrThrow()
  const [owner, name] = repo.split('/')
  const rel = await gameRelease(gameId, true)
  if (!rel) throw new Error('No se pudo preparar el espacio de partidas en GitHub.')
  const fp12 = snap.fingerprint.slice(0, 12)
  const already = rel.assets.map(toSnapshot).find((s) => s?.fingerprint === fp12)
  if (already) {
    await markSynced(gameId, snap.fingerprint, already.name)
    return already
  }
  const device = safeName(store.settings.deviceName)
  const assetName = snapshotAssetName(gameId, new Date(snap.createdAt), store.settings.deviceName, snap.fingerprint)
  const label = snapshotLabel(new Date(snap.createdAt), store.settings.deviceName, snap.version)
  const data = await readFile(snap.file)
  const up = await uploadReleaseAsset(owner, name, rel.id, assetName, label, data)
  await markSynced(gameId, snap.fingerprint, up.name)
  await pruneCloud(gameId)
  return {
    assetId: up.id,
    name: up.name,
    createdAt: new Date().toISOString(),
    device,
    fingerprint: fp12,
    bytes: up.size,
    version: snap.version
  }
}

async function pruneCloud(gameId: string): Promise<void> {
  const repo = repoOrThrow()
  const keep = Math.max(1, store.settings.cloud.keep || 10)
  const list = await listCloud(gameId)
  // Nunca la última de cada equipo: las del móvil no dejan sin copia al PC.
  for (const old of pruneSnapshots(list, keep)) {
    try {
      await api(`/repos/${repo}/releases/assets/${old.assetId}`, { method: 'DELETE' })
    } catch {
      /* se intentará la próxima vez */
    }
  }
}

/** Sube las partidas actuales si la nube no las tiene ya. */
export async function pushSaves(gameId: string, reason = 'manual'): Promise<CloudSnapshot | null> {
  const cur = await currentFingerprint(gameId)
  if (!cur.files) return null
  let snap = await createSnapshot(gameId, reason)
  if (!snap) snap = (await listSnapshots(gameId)).find((s) => s.fingerprint === cur.fingerprint) ?? null
  if (!snap) snap = await createSnapshot(gameId, reason, { force: true })
  if (!snap) return null
  return uploadSnapshot(gameId, snap)
}

export async function downloadSnapshot(gameId: string, snap: CloudSnapshot): Promise<string> {
  const repo = repoOrThrow()
  const dest = join(paths.downloads(), 'cloud', snap.name)
  await downloadFile(`https://api.github.com/repos/${repo}/releases/assets/${snap.assetId}`, dest, {
    headers: { ...(await authHeaders()), Accept: 'application/octet-stream' }
  })
  return dest
}

export async function restoreFromCloud(gameId: string, snap: CloudSnapshot): Promise<void> {
  const file = await downloadSnapshot(gameId, snap)
  try {
    await restoreSnapshot(gameId, file)
    // Se apunta la huella de lo que ha quedado aquí, no la de la copia: una copia subida desde el móvil
    // trae solo lo que se comparte, y el PC puede guardar algo más (como sus ajustes).
    const now = await currentFingerprint(gameId)
    await markSynced(gameId, now.fingerprint, snap.name)
  } finally {
    // La partida ya está en su sitio (y sigue en la nube): no guardamos el zip.
    await rm(file, { force: true }).catch(() => undefined)
  }
}

/** Compara tus partidas locales con la última copia de la nube. */
export async function syncVerdict(gameId: string): Promise<SyncVerdict> {
  if (!store.settings.cloud.enabled || !store.settings.cloud.repo) return { kind: 'no-cloud' }
  try {
    const local = await currentFingerprint(gameId)
    const latest = (await listCloud(gameId))[0]
    const synced = store.game(gameId)?.cloud
    const kind = compareWithCloud(local, latest, synced)
    if (kind === 'in-sync') {
      if (latest && local.files && (synced?.fingerprint !== local.fingerprint || synced?.asset !== latest.name))
        await markSynced(gameId, local.fingerprint, latest.name)
      return { kind }
    }
    if (kind === 'local-newer' || !latest) return { kind: 'local-newer' }
    return { kind, snapshot: latest }
  } catch (err) {
    return { kind: 'error', message: errorMessage(err) }
  }
}

/* --------------------- datos del launcher en la nube --------------------- */

interface CloudLibrary {
  version: 1
  updated: string
  userCatalog: { recomps: CatalogEntry[]; hidden: string[] }
  playtime: Record<string, Record<string, { seconds: number; sessions: number; lastPlayed?: string }>>
  /** Los juegos completados de todos tus PCs, con la marca de los que quitaste (src/shared/completed.ts). */
  completed?: Record<string, unknown>
}

/** Junta los completados de la nube con los de este PC (gana el apunte más reciente) y los guarda si cambian. */
async function takeCompleted(data: CloudLibrary | null): Promise<boolean> {
  const { merged, changed } = mergeCompleted(store.library.completed ?? {}, data?.completed)
  if (!changed) return false
  store.library.completed = merged
  await store.saveLibrary()
  return true
}

async function readCloudLibrary(): Promise<{ data: CloudLibrary | null; sha?: string }> {
  const repo = repoOrThrow()
  try {
    const j = await api<{ content: string; sha: string }>(`/repos/${repo}/contents/data/library.json`)
    return { data: JSON.parse(Buffer.from(j.content, 'base64').toString('utf8')) as CloudLibrary, sha: j.sha }
  } catch (err) {
    if (err instanceof GithubError && err.status === 404) return { data: null }
    throw err
  }
}

/** Trae de la nube los recomps que añadiste en otros PCs. */
export async function pullLibrary(): Promise<boolean> {
  if (!store.settings.cloud.enabled) return false
  const { data } = await readCloudLibrary()
  if (!data) return false
  let changed = false
  const mine = new Map(store.userCatalog.recomps.map((e) => [e.id, e]))
  for (const e of data.userCatalog?.recomps ?? []) {
    const local = mine.get(e.id)
    if (!local || (e.addedAt ?? '') > (local.addedAt ?? '')) {
      mine.set(e.id, e)
      changed = true
    }
  }
  const hidden = new Set([...store.userCatalog.hidden, ...(data.userCatalog?.hidden ?? [])])
  if (hidden.size !== store.userCatalog.hidden.length) changed = true
  if (changed) {
    store.userCatalog = { recomps: [...mine.values()], hidden: [...hidden] }
    await store.saveUserCatalog()
  }
  if (await takeCompleted(data)) changed = true
  return changed
}

export async function pushLibrary(): Promise<void> {
  if (!store.settings.cloud.enabled) return
  const repo = repoOrThrow()
  const { data, sha } = await readCloudLibrary()
  const device = store.settings.deviceName
  const playtime = data?.playtime ?? {}
  playtime[device] = Object.fromEntries(
    Object.values(store.library.games).map((g) => [g.id, { seconds: g.playSeconds ?? 0, sessions: g.sessions ?? 0, lastPlayed: g.lastPlayed }])
  )
  // Lo que otro PC marcó desde la última vez no se pisa: primero se junta aquí.
  await takeCompleted(data)
  const next: CloudLibrary = {
    // Lo que escriba una versión más nueva del launcher se deja tal cual.
    ...data,
    version: 1,
    updated: new Date().toISOString(),
    userCatalog: { recomps: store.userCatalog.recomps, hidden: store.userCatalog.hidden },
    playtime,
    completed: store.library.completed ?? {}
  }
  await api(`/repos/${repo}/contents/data/library.json`, {
    method: 'PUT',
    body: {
      message: `Datos del launcher desde ${device}`,
      content: Buffer.from(JSON.stringify(next, null, 2)).toString('base64'),
      sha
    }
  })
}
