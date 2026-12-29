import { join } from 'node:path'
import { app } from 'electron'
import { antivirusFor } from '@shared/antivirus'
import { curatedRecomps } from '@shared/catalog'
import { consoleId, consoleInfo } from '@shared/consoles'
import { isGithub, parseRepoInput, repoLabel, sameRepo } from '@shared/forge'
import { indexedRepo } from '@shared/releaseindex'
import type { AddPreview, CatalogEntry, CatalogFile, DiscoverEntry, ReleaseInfo, RLInput } from '@shared/types'
import { isSetupExe } from './assetpick'
import { installerMessage, isInstaller, releaseExeKind } from './exekind'
import { ForgeError, repoFile, repoInfo, type RepoInfo } from './forge'
import { api, getToken, USER_AGENT } from './github'
import { normalizeManifest } from './manifest'
import { paths } from './paths'
import { isLinux } from './platform'
import { releaseIndex } from './releaseindex'
import { latestRelease } from './releases'
import { launcherRepo, store } from './store'
import { errorMessage, readJson, writeJson } from './util'

/**
 * Catálogo = catálogo curado (catalog/catalog.json del repo del launcher)
 *          + lo que tú añades desde la app (user-catalog.json, se sincroniza).
 */

let bundled: CatalogFile | null = null
let remote: CatalogFile | null = null

async function bundledCatalog(): Promise<CatalogFile> {
  if (!bundled) bundled = await readJson<CatalogFile>(paths.bundledCatalog(), { version: 1, updated: '', recomps: [] })
  return bundled
}

async function remoteCatalog(): Promise<CatalogFile | null> {
  if (!remote) remote = await readJson<CatalogFile | null>(paths.remoteCatalog(), null)
  return remote
}

/**
 * El catálogo curado más reciente: el que viaja con la app o el del repo en GitHub. Sus `recomps` ya llevan las de
 * `fromLauncher` que sabe usar esta versión del launcher.
 */
export async function curatedCatalog(): Promise<CatalogFile> {
  const b = await bundledCatalog()
  const r = await remoteCatalog()
  const file = r && r.recomps?.length && (r.updated ?? '') >= (b.updated ?? '') ? r : b
  return { ...file, recomps: curatedRecomps(file, app.getVersion()) }
}

export async function allEntries(): Promise<CatalogEntry[]> {
  const curated = await curatedCatalog()
  const hidden = new Set(store.userCatalog.hidden)
  const byId = new Map<string, CatalogEntry>()
  // El aviso de antivirus se pone al leer, también en las que añadiste tú: un aviso nuevo del catálogo les llega igual.
  const flag = (e: CatalogEntry): CatalogEntry['antivirus'] => antivirusFor(e, curated.antivirus)
  for (const e of curated.recomps) if (!hidden.has(e.id)) byId.set(e.id, { ...e, source: 'builtin', antivirus: flag(e) })
  for (const e of store.userCatalog.recomps) {
    // Una que añadiste desde Descubrir y que luego entró en el catálogo curado, del mismo repositorio: manda la del
    // catálogo, que trae su inspección (ajustes, avisos, imágenes). Tu instalación y tus cambios del juego no van en
    // la entrada, así que siguen igual. «Quitar» la quita de las dos maneras (removeEntry).
    const builtin = byId.get(e.id)
    if (builtin && sameRepo(builtin, e)) continue
    byId.set(e.id, { ...e, source: 'user', antivirus: flag(e) })
  }
  return [...byId.values()]
}

export async function getEntry(id: string): Promise<CatalogEntry> {
  const e = (await allEntries()).find((x) => x.id === id)
  if (!e) throw new Error(`No encuentro "${id}" en el catálogo.`)
  return e
}

/** catalog/catalog.json por la API (con la sesión, vale también si el repositorio es privado). */
async function catalogViaApi(repo: string): Promise<unknown> {
  return api<string>(`/repos/${repo}/contents/catalog/catalog.json`, {
    headers: { Accept: 'application/vnd.github.raw+json' }
  }).catch(async () => {
    // Algunas versiones de la API devuelven JSON con el contenido en base64.
    const j = await api<{ content: string }>(`/repos/${repo}/contents/catalog/catalog.json`)
    return Buffer.from(j.content, 'base64').toString('utf8')
  })
}

/** catalog/catalog.json de raw.githubusercontent.com: no gasta las consultas a la API (60 por hora sin sesión). */
async function catalogViaRaw(repo: string): Promise<string> {
  const res = await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/catalog/catalog.json`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(30_000)
  })
  if (!res.ok) throw new Error(`raw.githubusercontent.com respondió ${res.status}`)
  return res.text()
}

/**
 * Descarga catalog/catalog.json del repositorio del launcher (el de Ajustes o el de siempre). Con sesión, por la
 * API; sin ella, de raw.githubusercontent.com (el de siempre es público), y por la API si no llega.
 */
export async function refreshRemoteCatalog(): Promise<boolean> {
  const repo = launcherRepo()
  try {
    const text = (await getToken()) ? await catalogViaApi(repo) : await catalogViaRaw(repo).catch(() => catalogViaApi(repo))
    const parsed = (typeof text === 'string' ? JSON.parse(text) : text) as CatalogFile
    if (!Array.isArray(parsed?.recomps)) return false
    remote = parsed
    await writeJson(paths.remoteCatalog(), parsed)
    return true
  } catch {
    return false
  }
}

/* ---------------- catálogo público de recomplauncher.com ---------------- */

interface RLApp {
  id: string
  name: string
  game?: string
  origin?: string
  repo?: string
  blurb?: string
  tags?: string[]
  systems?: string[]
  cover?: string
  hero?: string
  logo?: string
  icon?: string
  version?: string
  stars?: number
  downloads?: number
  genre?: string
  size?: string
  /** El día de su primera versión («2024-05-10»). */
  first?: string
  /** Su repositorio ya no existe: lo borraron o lo retiraron. */
  project_gone?: boolean
}

const RL_BASE = 'https://recomplauncher.com'
/** Sube al guardar algo más de cada una: la copia de una versión anterior del launcher no lo lleva, y solo vale sin conexión. */
const RL_CACHE = 3
interface RLCache {
  apps: RLApp[]
  at: number
  format?: number
}
let rlApps: RLCache | null = null

export async function recompLauncherApps(): Promise<RLApp[]> {
  if (rlApps && Date.now() - rlApps.at < 6 * 3600_000) return rlApps.apps
  const file = join(paths.cache(), 'recomplauncher-catalog.json')
  const cached = await readJson<RLCache | null>(file, null)
  if (cached?.format === RL_CACHE && Date.now() - cached.at < 24 * 3600_000) {
    rlApps = cached
    return cached.apps
  }
  try {
    const res = await fetch(`${RL_BASE}/pc-catalog-web.json`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const j = (await res.json()) as { apps: RLApp[] }
    const apps = (j.apps ?? []).map((a) => ({
      id: a.id,
      name: a.name,
      game: a.game,
      origin: a.origin,
      repo: a.repo,
      blurb: a.blurb,
      tags: a.tags,
      systems: a.systems,
      cover: a.cover,
      hero: a.hero,
      logo: a.logo,
      icon: a.icon,
      version: a.version,
      stars: a.stars,
      downloads: a.downloads,
      genre: a.genre,
      size: a.size,
      first: a.first,
      project_gone: a.project_gone
    }))
    rlApps = { apps, at: Date.now(), format: RL_CACHE }
    await writeJson(file, rlApps)
    return apps
  } catch {
    return cached?.apps ?? []
  }
}

function abs(u?: string): string | undefined {
  if (!u) return undefined
  return u.startsWith('http') ? u : `${RL_BASE}${u}`
}

function rlToEntry(a: RLApp): CatalogEntry {
  // Los que no están en GitHub llevan el servidor delante: «git.magicbean.dev/MagicBeanDev/Longshot».
  const ref = parseRepoInput(a.repo ?? '')
  return {
    id: a.id,
    name: a.game || a.name,
    project: a.name,
    repo: ref?.repo ?? a.repo ?? '',
    ...(ref?.host ? { host: ref.host } : {}),
    console: consoleId(a.origin),
    description: a.blurb || undefined,
    tags: a.tags?.length ? a.tags : undefined,
    art: { cover: abs(a.cover), hero: abs(a.hero), logo: abs(a.logo), icon: abs(a.icon) }
  }
}

/** El tamaño, como lo escribe el catálogo público: «573 KB», «28 MB», «1.2 GB». */
function sizeText(n: number): string {
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(1)} GB`
  return n >= 1024 ** 2 ? `${Math.round(n / 1024 ** 2)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`
}

/**
 * Cuándo salió la primera versión de una del curado que el catálogo público no tiene, según el índice de releases (si
 * las tiene todas). Son muy pocas: sin conexión no se las espera.
 */
async function firstReleases(): Promise<(e: CatalogEntry) => string | undefined> {
  const late = new Promise<null>((done) => setTimeout(() => done(null), 2000))
  const index = await Promise.race([releaseIndex(), late]).catch(() => null)
  return (e) => {
    const r = isGithub(e) ? indexedRepo(index, e.repo) : undefined
    if (!r?.complete) return undefined
    const days = r.releases.map((x) => (x.published_at ?? x.created_at).slice(0, 10)).sort()
    return days[0]
  }
}

/**
 * Todas las recomps para Windows en una sola lista, de la que parten los dos Descubrir (el de escritorio y el de big
 * picture, que buscan, filtran y ordenan por su cuenta): primero las de consola y detrás las de PC y móvil; en cada
 * parte, de más a menos descargadas. De cada una va lo justo para pintarla, ordenarla y añadirla. Las que ha marcado un
 * antivirus se enseñan igual, con su aviso (catalog/antivirus.md). Las que el público da por desaparecidas no salen:
 * ya no hay repositorio que añadir. Las del curado que el público no tiene van con `unlisted`: no se sabe cuánto se
 * descargan. Su versión la da `latestOf`, si ya se conoce.
 */
export async function discoverAll(latestOf: (id: string) => ReleaseInfo | undefined = () => undefined): Promise<DiscoverEntry[]> {
  const apps = await recompLauncherApps()
  const curated = await curatedCatalog()
  const rows: DiscoverEntry[] = []
  const listed = new Set<string>()
  for (const a of apps) {
    if (!a.repo || a.project_gone || !a.systems?.includes('windows')) continue
    listed.add(a.repo.toLowerCase())
    rows.push({ ...rlToEntry(a), downloads: a.downloads, since: a.first, version: a.version, size: a.size })
  }
  const own = curated.recomps.filter((e) => !listed.has(repoLabel(e).toLowerCase()))
  const firstOf = own.length ? await firstReleases() : () => undefined
  for (const e of own) {
    const last = latestOf(e.id)
    rows.push({
      ...e,
      console: consoleId(e.console),
      unlisted: true,
      since: firstOf(e),
      // «suite-v0.2.2» → «0.2.2»: el nombre de la serie no cabe en la tarjeta.
      version: last?.version.replace(/^[a-z]+-v(?=\d)/i, ''),
      size: last?.asset?.size ? sizeText(last.asset.size) : undefined
    })
  }
  const last = (e: CatalogEntry): number => (consoleInfo(e.console).family === 'pc' ? 1 : 0)
  rows.sort((x, y) => last(x) - last(y) || (y.downloads ?? 0) - (x.downloads ?? 0))
  return rows.map((e) => ({
    id: e.id,
    name: e.name,
    project: e.project,
    repo: e.repo,
    ...(e.host ? { host: e.host } : {}),
    console: e.console,
    art: { cover: e.art?.cover, accent: e.art?.accent },
    antivirus: antivirusFor(e, curated.antivirus),
    downloads: e.downloads,
    since: e.since,
    version: e.version,
    size: e.size,
    ...(e.unlisted ? { unlisted: true } : {})
  }))
}

/* ------------------ añadir un recomp desde GitHub, Gitea o Forgejo ------------------ */

function slug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function previewAdd(input: string): Promise<AddPreview> {
  const ref = parseRepoInput(input)
  if (!ref) throw new Error('Pega la dirección de un repositorio de GitHub, Gitea o Forgejo (https://github.com/usuario/proyecto).')
  let info: RepoInfo
  try {
    info = await repoInfo(ref)
  } catch (err) {
    // No está, o es otro servidor que no contesta como Gitea o Forgejo (GitLab, una web cualquiera...). Un bloqueo,
    // un servidor caído o demasiadas consultas ya dicen lo que pasa.
    if (!isGithub(ref) && err instanceof ForgeError && err.status >= 400 && err.status < 500 && ![401, 403, 429].includes(err.status))
      throw new Error(`No encuentro ese repositorio en ${ref.host}. El launcher entiende GitHub, Gitea y Forgejo (como Codeberg).`)
    throw err
  }
  let entry: CatalogEntry = {
    id: slug(info.name),
    name: info.name,
    project: info.name,
    repo: info.full_name,
    ...(ref.host && !isGithub(ref) ? { host: ref.host } : {}),
    console: 'other',
    description: info.description ?? undefined,
    art: { icon: info.owner.avatar_url },
    source: 'user'
  }
  let fromRecompLauncher = false
  if (store.settings.useRecompLauncherMetadata) {
    const apps = await recompLauncherApps()
    const here = { repo: info.full_name, host: ref.host }
    const hit = apps.find((a) => {
      const r = parseRepoInput(a.repo ?? '')
      return !!r && sameRepo(r, here)
    })
    if (hit) {
      entry = { ...rlToEntry(hit), repo: info.full_name, source: 'user' }
      fromRecompLauncher = true
    }
  }
  // Del catálogo curado (uno que quitaste, o su enlace pegado): con su ficha, que trae su inspección, y no como un
  // repositorio cualquiera. De dos juegos del mismo repositorio, el que habías quitado.
  const curated = await curatedCatalog()
  const own = curated.recomps.filter((e) => sameRepo(e, { repo: info.full_name, host: ref.host }))
  const back = own.find((e) => store.userCatalog.hidden.includes(e.id)) ?? own[0]
  if (back) {
    entry = { ...back, source: 'user' }
    fromRecompLauncher = false
  }
  const manifestText = back ? undefined : await repoFile(entry, 'recomplauncher.json')
  if (manifestText) {
    try {
      const m = normalizeManifest(JSON.parse(manifestText))
      const game = m?.inputs?.find((i) => i.id === 'game' || i.role === 'game' || i.role === 'disc')
      if (game?.label) entry.requires = game.label
    } catch {
      /* manifiesto ilegible */
    }
  }
  let latest
  let warning: string | undefined
  try {
    latest = await latestRelease(entry)
    if (!latest) warning = 'Este repositorio no tiene releases publicadas todavía.'
    else if (!latest.asset)
      warning = isLinux ? 'La última release no trae un fichero para Linux ni para Windows.' : 'La última release no trae un fichero para Windows (zip/7z/exe).'
    else if (isSetupExe(latest.asset.name)) {
      const kind = await releaseExeKind(latest.asset.url, latest.asset.size, { 'User-Agent': USER_AGENT })
      if (isInstaller(kind)) warning = installerMessage(latest.version, latest.asset.name, kind)
    }
  } catch (err) {
    warning = errorMessage(err)
  }
  if (info.archived) warning = 'El repositorio está archivado: puede que no reciba más actualizaciones.'
  // Con su nombre de ahora (el enlace puede ser de uno antiguo): así lo apunta la lista de avisos.
  entry.antivirus = antivirusFor(entry, curated.antivirus)
  return { entry, latest, stars: info.stargazers_count, fromRecompLauncher, warning }
}

export async function addUserEntry(entry: CatalogEntry): Promise<void> {
  // El aviso de antivirus sale del catálogo curado cada vez que se lee: no se guarda con la entrada.
  const clean: CatalogEntry = { ...entry, antivirus: undefined, source: 'user', addedAt: entry.addedAt ?? new Date().toISOString() }
  const list = store.userCatalog.recomps.filter((e) => e.id !== clean.id)
  list.push(clean)
  store.userCatalog.recomps = list
  store.userCatalog.hidden = store.userCatalog.hidden.filter((h) => h !== clean.id)
  await store.saveUserCatalog()
}

export async function removeEntry(id: string): Promise<void> {
  const isUser = store.userCatalog.recomps.some((e) => e.id === id)
  store.userCatalog.recomps = store.userCatalog.recomps.filter((e) => e.id !== id)
  const curated = await curatedCatalog()
  if (!isUser || curated.recomps.some((e) => e.id === id)) {
    if (!store.userCatalog.hidden.includes(id)) store.userCatalog.hidden.push(id)
  }
  await store.saveUserCatalog()
}

/** Requisitos del recomplauncher.json del repo, para enseñarlos antes de instalar. */
export async function previewInputs(entry: CatalogEntry): Promise<RLInput[] | undefined> {
  const text = await repoFile(entry, 'recomplauncher.json')
  if (!text) return undefined
  try {
    return normalizeManifest(JSON.parse(text))?.inputs
  } catch {
    return undefined
  }
}
