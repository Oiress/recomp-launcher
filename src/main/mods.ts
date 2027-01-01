import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { nativeImage } from 'electron'
import { withEarned } from '@shared/earned'
import type { AchievementsKind, AchievementsView, CatalogEntry, GameExtras, HubMod, HubView, InstalledGame, ModsView } from '@shared/types'
import { allAchievements, readAchievements } from './achievements'
import { curatedCatalog, getEntry } from './catalog'
import { downloadFile } from './download'
import { noteEarned } from './earned'
import { abortControllerFor, busy, endTask, setTask, stateChanged, toast } from './events'
import { repoFileAt } from './forge'
import { USER_AGENT } from './github'
import { expandPath, gameCtx, gameManifest, resolvePathEntries } from './manifest'
import * as mt from './modtopia'
import { readOwnAchievements, type OwnOptions } from './ownachievements'
import { ownSets } from './ownsets'
import { paths } from './paths'
import { store } from './store'
import { allTrophies, readTrophies, type TrophyOptions } from './trophies'
import { compareVersions, errorMessage, readJson, safeName, writeJson } from './util'

/**
 * Mods y logros de cada juego, del lado del launcher: el catálogo de Modtopia
 * (github.com/Dittobyte/modtopia), descargas verificadas y el resumen para la biblioteca.
 * Lo que se lee y escribe en la carpeta del juego está en modtopia.ts y achievements.ts; los trofeos de PlayStation
 * (los juegos con `trophies` en el catálogo), en trophies.ts, y los logros que guarda el propio juego (los que llevan
 * `achievements`), en ownachievements.ts. Lo conseguido se apunta aparte, para no perderlo: earned.ts.
 */

export const HUB_URL = 'https://raw.githubusercontent.com/Dittobyte/modtopia/main/hub/resolved.json'
export const HUB_SITE = 'https://dittobyte.github.io/modtopia/'
const HUB_MAX_AGE = 10 * 60_000
const MAX_PACKAGE = 64 * 1024 * 1024
const ID_RE = /^[a-z0-9][a-z0-9_.-]*$/i
const FILE_RE = /^[\w.+-]+\.pkmod$/i
const SHA_RE = /^[0-9a-f]{64}$/i
/** Mod de logros que el catálogo ofrece cuando un juego aún no tiene ninguno. */
export const ACHIEVEMENTS_MOD = 'community_achievements'

interface HubEntry {
  key: string
  repo: string
  id: string
  name: string
  version: string
  description: string
  authors: string[]
  license?: string
  affects?: string
  games: string[]
  platforms: string[]
  network: string[]
  warnings: string[]
  published?: string
  page?: string
  download: { url: string; file: string; size: number; sha256: string }
}

interface HubCache {
  at: number
  generated?: string
  entries: HubEntry[]
}

/* ------------------------------- catálogo ------------------------------- */

const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const text = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)

/** Solo descargas de releases de GitHub del propio repo del mod, o del servidor de descargas de Modtopia. */
function allowedDownload(url: string, repo: string): boolean {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    return false
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false
  if (u.hostname === 'github.com') return u.pathname.toLowerCase().startsWith(`/${repo.toLowerCase()}/releases/download/`)
  if (u.hostname === 'downloads.pokopia-native.workers.dev') return u.pathname.startsWith('/mods/')
  return false
}

function parseHub(raw: unknown): HubEntry[] {
  const list = raw && typeof raw === 'object' && Array.isArray((raw as { mods?: unknown }).mods) ? ((raw as { mods: unknown[] }).mods) : null
  if (!list) throw new Error('El catálogo de mods no tiene el formato esperado.')
  const out: HubEntry[] = []
  for (const r of list.slice(0, 2000)) {
    if (!r || typeof r !== 'object') continue
    const m = r as Record<string, unknown>
    const d = (m.download && typeof m.download === 'object' ? m.download : {}) as Record<string, unknown>
    const key = text(m.key)
    const id = text(m.id)
    const repo = text(m.repo)
    const url = text(d.url)
    const file = text(d.file)
    const sha256 = text(d.sha256)
    const size = typeof d.size === 'number' ? d.size : 0
    if (!key || !id || !ID_RE.test(id) || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) continue
    if (!url || !file || !sha256 || !FILE_RE.test(file) || !SHA_RE.test(sha256) || size <= 0 || size > MAX_PACKAGE) continue
    if (!allowedDownload(url, repo)) continue
    if (m.status !== undefined && m.status !== 'ok') continue
    out.push({
      key,
      repo,
      id,
      name: text(m.name) ?? id,
      version: text(m.version) ?? '',
      description: text(m.description) ?? '',
      authors: strs(m.authors),
      license: text(m.license),
      affects: text(m.affects),
      games: strs(m.game),
      platforms: strs(m.platforms),
      network: strs(m.network),
      warnings: strs(m.warnings),
      published: text(m.published),
      page: text(m.page)?.startsWith('https://') ? text(m.page) : undefined,
      download: { url, file, size, sha256: sha256.toLowerCase() }
    })
  }
  return out
}

let hubMemory: HubCache | null = null
let hubLoading: Promise<{ hub: HubCache; offline: boolean }> | null = null
const hubFile = (): string => join(paths.cache(), 'modtopia-hub.json')

/** Lo último que se sabe del catálogo, sin salir a internet. */
async function peekHub(): Promise<HubCache | null> {
  if (!hubMemory) hubMemory = await readJson<HubCache | null>(hubFile(), null)
  return hubMemory
}

/** El catálogo de mods (10 minutos de caché; sin conexión, el último guardado). */
export function loadHub(refresh = false): Promise<{ hub: HubCache; offline: boolean }> {
  if (hubLoading) return hubLoading
  hubLoading = (async () => {
    const cached = await peekHub()
    if (cached && !refresh && Date.now() - cached.at < HUB_MAX_AGE) return { hub: cached, offline: false }
    try {
      const res = await fetch(HUB_URL, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(20_000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const raw = (await res.json()) as { generated?: unknown }
      const hub: HubCache = { at: Date.now(), generated: text(raw.generated), entries: parseHub(raw) }
      hubMemory = hub
      await writeJson(hubFile(), hub).catch(() => undefined)
      return { hub, offline: false }
    } catch (err) {
      if (cached) return { hub: cached, offline: true }
      throw new Error(`No se pudo consultar el catálogo de mods (${netReason(err)}). Prueba más tarde.`)
    }
  })().finally(() => {
    hubLoading = null
  })
  return hubLoading
}

/* ------------------------------- utilidades ------------------------------- */

function netReason(err: unknown): string {
  const e = err as { name?: string; message?: string; cause?: { code?: string } }
  const code = e?.cause?.code
  if (e?.name === 'TimeoutError' || code === 'UND_ERR_CONNECT_TIMEOUT' || code === 'ETIMEDOUT') return 'no responde'
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return 'sin conexión'
  if (code === 'ECONNREFUSED' || code === 'ECONNRESET') return 'ha rechazado la conexión'
  return e?.message ?? String(err)
}

function installDirOf(gameId: string): string {
  const dir = store.game(gameId)?.installDir
  if (!dir) throw new Error('El juego no está instalado.')
  return dir
}

async function modtopiaDir(gameId: string): Promise<string> {
  const dir = installDirOf(gameId)
  if (!(await mt.hasModtopia(dir))) throw new Error('Este juego no tiene un cargador de mods que el launcher conozca.')
  return dir
}

/** Hecho para Windows y para la versión del juego que tienes (si se sabe). */
function fits(e: HubEntry, gameVersion?: string): boolean {
  const windows = !e.platforms.length || e.platforms.includes('windows-x64')
  const game = !gameVersion || !e.games.length || e.games.includes(gameVersion)
  return windows && game
}

/* ---------------------------------- vistas ---------------------------------- */

export async function modsView(gameId: string, profile?: string): Promise<ModsView> {
  const view = await mt.readMods(await modtopiaDir(gameId), profile)
  const hub = await peekHub()
  if (hub) {
    const byId = new Map(hub.entries.map((e) => [e.id, e]))
    for (const m of view.mods) {
      const e = byId.get(m.id)
      if (!e) continue
      m.page = e.page
      if (m.version && e.version && compareVersions(e.version, m.version) > 0 && fits(e, view.gameVersion)) m.update = e.version
    }
  }
  return view
}

export async function hubView(gameId: string, refresh = false): Promise<HubView> {
  const dir = await modtopiaDir(gameId)
  const [{ hub, offline }, view] = await Promise.all([loadHub(refresh), mt.readMods(dir)])
  const installed = new Map(view.mods.map((m) => [m.id, m.version]))
  const mods: HubMod[] = hub.entries.map((e) => {
    const have = installed.get(e.id)
    return {
      key: e.key,
      id: e.id,
      name: e.name,
      version: e.version,
      description: e.description,
      authors: e.authors,
      license: e.license,
      affects: e.affects,
      games: e.games,
      network: e.network,
      warnings: e.warnings,
      size: e.download.size,
      published: e.published,
      page: e.page,
      repo: e.repo,
      installed: have,
      newer: !!have && !!e.version && compareVersions(e.version, have) > 0,
      fits: fits(e, view.gameVersion)
    }
  })
  return { mods, generated: hub.generated, offline, site: HUB_SITE }
}

/** Los iconos de los trofeos y los logros, a 128 px como mucho: los de PS5 son grandes, y van todos a la ficha de una vez. */
function smallIcon(png: Buffer): string | undefined {
  const img = nativeImage.createFromBuffer(png)
  if (img.isEmpty()) return undefined
  return (img.getSize().width > 128 ? img.resize({ width: 128, quality: 'good' }) : img).toDataURL()
}

/** Dónde están los trofeos de este juego, con las rutas de este equipo, si su entrada del catálogo los tiene. */
function trophyOptions(entry: CatalogEntry | undefined, game: InstalledGame | undefined): TrophyOptions | null {
  const spec = entry?.trophies
  if (!entry || !game?.installDir || !Array.isArray(spec?.lists) || typeof spec.progress !== 'string') return null
  const ctx = gameCtx(game)
  const progress = expandPath(spec.progress, ctx)
  if (!progress) return null
  const expanded = spec.lists.filter((l): l is string => typeof l === 'string').map((l) => expandPath(l, ctx))
  // Una ruta con {input:…} sin rellenar: aún no has elegido tu copia.
  const unprepared = expanded.some((p) => p === null)
  return {
    lists: expanded.filter((p): p is string => !!p),
    progress,
    label: typeof spec.label === 'number' ? spec.label : undefined,
    source: `Trofeos de ${entry.project ?? entry.name}`,
    missing: unprepared ? 'La lista de trofeos sale de tu copia del juego: prepara el juego con ella y aparecerá aquí.' : undefined
  }
}

/**
 * Los logros de este juego que no dependen de ningún mod, si su entrada del catálogo los tiene: los que guarda el propio
 * juego o los que pone el launcher leyendo la partida. Sin instalarlo (`game` vacío) no hay partida que leer: su lista,
 * salvo que salga de la copia del jugador.
 */
async function ownOptions(entry: CatalogEntry | undefined, game: InstalledGame | undefined): Promise<OwnOptions | null> {
  const spec = entry?.achievements
  if (!entry || !Array.isArray(spec?.sets)) return null
  const dir = game?.installDir
  const folders = dir ? (await gameManifest(dir, entry, game))?.folders : undefined
  const ctx = dir ? gameCtx(game) : undefined
  const sets = await ownSets(spec, {
    folder: async (f) => (ctx ? resolvePathEntries(typeof f === 'string' ? folders?.[f] : f, ctx) : join(paths.cache(), 'sin-instalar')),
    expand: (path) => (ctx ? expandPath(path, ctx) : null),
    tag: game?.tag,
    cache: (n) => join(paths.cache(), 'achievements', `${safeName(entry.id)}-${n}.json`),
    items: (await curatedCatalog()).achievements
  })
  if (!sets.length) return null
  const ours = sets.every((s) => 'items' in s.source)
  return {
    sets,
    fetchText: (ref, file, signal) => repoFileAt(entry, ref, file, signal),
    source: ours ? 'Logros de Recomp Launcher' : `Logros de ${entry.project ?? entry.name}`,
    note: spec.note,
    labels: spec.sets.length > 1,
    earned: new Set(Object.keys(store.earnedOf(entry.id)?.profiles[''] ?? {}))
  }
}

/** Los logros de un juego, con los que ya conseguiste alguna vez. Sin instalarlo, su lista o lo que llevas. */
export async function achievementsView(gameId: string, profile?: string): Promise<AchievementsView | null> {
  const game = store.game(gameId)
  const entry = await getEntry(gameId).catch(() => undefined)
  const trophies = trophyOptions(entry, game)
  const own = trophies ? null : await ownOptions(entry, game)
  const rec = store.earnedOf(gameId)
  let view: AchievementsView | null = null
  try {
    if (trophies) view = await readTrophies({ ...trophies, user: profile, icons: smallIcon })
    else if (own) view = await readOwnAchievements({ ...own, icons: smallIcon })
    else if (game?.installDir) view = await readAchievements(game.installDir, profile)
  } catch (err) {
    // Ahora mismo no se pueden leer: los que ya tienes, con el motivo.
    const mine = withEarned(null, rec, profile)
    if (!mine) throw err
    return { ...mine, notice: errorMessage(err) }
  }
  return withEarned(view, rec, profile)
}

/** Los logros que hay ahora en este PC, de cada perfil del juego (el primero es el que se enseña). */
async function liveAchievements(installDir: string, entry?: CatalogEntry, game?: InstalledGame): Promise<{ kind?: AchievementsKind; views: AchievementsView[] }> {
  const trophies = trophyOptions(entry, game)
  if (trophies) return { kind: 'trophies', views: await allTrophies(trophies).catch(() => []) }
  const own = await ownOptions(entry, game)
  if (!own) return { views: await allAchievements(installDir) }
  const view = await readOwnAchievements(own, { ready: stateChanged }).catch(() => null)
  return { kind: view?.kind ?? 'own', views: view ? [view] : [] }
}

/** Apunta lo que lleva ahora un juego instalado (al ir a jugar y al cerrarlo). */
export async function noteAchievements(gameId: string): Promise<void> {
  const game = store.game(gameId)
  const entry = await getEntry(gameId).catch(() => undefined)
  if (game?.installDir && entry) noteEarned(entry, (await liveAchievements(game.installDir, entry, game)).views)
}

/** Los logros de un juego que no está instalado: los que ya tienes o, sin ninguno, si tiene lista que enseñar. */
export async function absentExtras(entry: CatalogEntry): Promise<GameExtras | undefined> {
  const mine = withEarned(null, store.earnedOf(entry.id))
  if (mine) return { achievements: { unlocked: mine.unlocked, total: mine.total, ready: true, kind: mine.kind } }
  const own = await ownOptions(entry, undefined)
  if (!own) return undefined
  return { achievements: { unlocked: 0, total: 0, ready: false, kind: own.sets.every((s) => 'items' in s.source) ? 'save' : 'own' } }
}

/** Lo que la biblioteca enseña de cada juego instalado: logros (o trofeos) conseguidos y mods. */
export async function gameExtras(installDir: string, entry?: CatalogEntry, game?: InstalledGame): Promise<GameExtras | undefined> {
  const [modtopia, { kind, views }] = await Promise.all([mt.hasModtopia(installDir), liveAchievements(installDir, entry, game)])
  if (entry) noteEarned(entry, views)
  const ach = withEarned(views[0] ?? null, entry && store.earnedOf(entry.id))
  if (!modtopia && !ach && !kind) return undefined
  // Con trofeos o con logros del propio juego, la pestaña sale siempre: sin la lista, dice por qué falta.
  const extras: GameExtras = {
    achievements: { unlocked: ach?.unlocked ?? 0, total: ach?.total ?? 0, ready: !!ach?.total, kind: ach ? ach.kind : kind }
  }
  if (modtopia) {
    const view = await mt.readMods(installDir).catch(() => null)
    if (view) {
      const hub = await peekHub()
      const byId = new Map((hub?.entries ?? []).map((e) => [e.id, e]))
      extras.mods = {
        system: 'modtopia',
        installed: view.mods.length,
        enabled: view.mods.filter((m) => m.enabled).length,
        pending: view.mods.filter((m) => m.enabled && !m.allowed).length,
        updates: view.mods.filter((m) => {
          const e = byId.get(m.id)
          return !!e && !!m.version && compareVersions(e.version, m.version) > 0 && fits(e, view.gameVersion)
        }).length
      }
    }
  }
  return extras
}

/* --------------------------------- cambios --------------------------------- */

/** Descarga un mod del catálogo (o su versión nueva), comprueba su SHA-256 y lo deja en mods/. */
export async function installHubMod(gameId: string, key: string): Promise<void> {
  const dir = await modtopiaDir(gameId)
  if (busy(gameId)) throw new Error('Ya hay una tarea en curso para este juego.')
  const { hub } = await loadHub()
  const e = hub.entries.find((x) => x.key === key)
  if (!e) throw new Error('Ese mod ya no está en el catálogo. Actualiza la lista.')
  const before = (await mt.readMods(dir)).mods.find((m) => m.id === e.id)
  const host = new URL(e.download.url).hostname
  const dl = join(paths.downloads(), 'mods', `${gameId}-${e.download.file}`)
  const ctrl = abortControllerFor(gameId)
  const label = `${before ? 'Actualizando' : 'Descargando'} ${e.name}`
  setTask({ gameId, kind: 'mods', label, progress: 0, total: e.download.size, cancellable: true }, true)
  // Si el servidor no contesta, que no se quede colgado.
  const signal = AbortSignal.any([ctrl.signal, AbortSignal.timeout(5 * 60_000)])
  try {
    try {
      await downloadFile(e.download.url, dl, {
        signal,
        totalHint: e.download.size,
        expectedSha256: e.download.sha256,
        onProgress: (p) => setTask({ gameId, kind: 'mods', label, progress: p.total ? p.bytes / p.total : null, bytes: p.bytes, total: p.total, cancellable: true })
      })
    } catch (err) {
      if (ctrl.signal.aborted) throw err
      const msg = err instanceof Error ? err.message : String(err)
      if (/SHA-256/.test(msg)) throw new Error(`${e.name} no se ha instalado: lo descargado no coincide con la suma (SHA-256) del catálogo.`)
      if (/HTTP \d+/.test(msg)) throw new Error(`${e.name} no se ha podido descargar de ${host} (${/HTTP \d+/.exec(msg)?.[0]}).`)
      throw new Error(`No se pudo descargar ${e.name}: ${host} ${netReason(err)}. Prueba más tarde.`)
    }
    if (ctrl.signal.aborted) throw new Error('Cancelado')
    await mt.placePackage(dir, dl, e.download.file, e.id)
    const after = (await mt.readMods(dir)).mods.find((m) => m.id === e.id)
    const verb = before ? `actualizado a la ${e.version}` : 'instalado'
    const extra = after?.hasCode && !after.allowed ? ' Trae código: permítelo en la lista (o el juego te lo preguntará al abrirlo).' : ''
    toast('success', `${e.name} ${verb}. Se carga la próxima vez que abras el juego.${extra}`)
  } catch (err) {
    if (ctrl.signal.aborted) {
      toast('info', 'Descarga cancelada.')
      return
    }
    throw err
  } finally {
    await rm(dl, { force: true }).catch(() => undefined)
    await rm(`${dl}.part`, { force: true }).catch(() => undefined)
    endTask(gameId)
    stateChanged()
  }
}

/** Cambios en la lista de mods: devuelven la lista nueva y avisan a la biblioteca. */
async function change(gameId: string, profile: string | undefined, fn: (dir: string) => Promise<void>): Promise<ModsView> {
  const dir = await modtopiaDir(gameId)
  if (busy(gameId)) throw new Error('Espera a que termine la tarea en curso.')
  await fn(dir)
  stateChanged()
  return modsView(gameId, profile)
}

export const setModEnabled = (gameId: string, id: string, on: boolean, profile?: string): Promise<ModsView> =>
  change(gameId, profile, (dir) => mt.setModEnabled(dir, id, on))
export const moveMod = (gameId: string, id: string, delta: number, profile?: string): Promise<ModsView> =>
  change(gameId, profile, (dir) => mt.moveMod(dir, id, delta))
export const allowMod = (gameId: string, id: string, profile?: string): Promise<ModsView> =>
  change(gameId, profile, (dir) => mt.allowModCode(dir, id))
export const removeMod = (gameId: string, id: string, profile?: string): Promise<ModsView> =>
  change(gameId, profile, (dir) => mt.removeMod(dir, id))
export const setModSetting = (gameId: string, id: string, key: string, value: unknown, profile?: string): Promise<ModsView> =>
  change(gameId, profile, (dir) => mt.setModSetting(dir, id, key, value, profile))

/** Al arrancar: si algún juego usa Modtopia, refresca el catálogo para avisar de versiones nuevas. */
export async function refreshHubIfUsed(): Promise<void> {
  for (const g of Object.values(store.library.games)) {
    if (g?.installDir && (await mt.hasModtopia(g.installDir))) {
      await loadHub().catch(() => undefined)
      stateChanged()
      return
    }
  }
}
