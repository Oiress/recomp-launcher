// Lo que hace la app: arrancar, mirar qué hay instalado, buscar versiones, abrir y desinstalar juegos
// y añadir un repositorio a mano. La instalación está en installer.ts.
import type { AndroidEntry } from '@shared/android'
import { pickRelease } from './apkpick'
import { allEntries, DEFAULT_SETTINGS, getState, patchLibrary, setState, toast, type CloudState, type LibraryRecord, type Settings, type SyncRecord } from './app'
import { curatedCatalog, publicCatalog } from './catalog'
import { backupAll, ensurePrivileged, hasSession } from './cloud'
import { getToken, GhError, parseRepo, releases, repoInfo } from './github'
import { errorText, RecompNative } from './native'
import { loadJson } from './store'

/** Arranque: lo guardado, el móvil, el catálogo, lo instalado y si hay versiones nuevas. */
export async function init(): Promise<void> {
  const [library, settings, user, cloud, synced] = await Promise.all([
    loadJson<Record<string, LibraryRecord>>('library', {}),
    loadJson<Partial<Settings>>('settings', {}),
    loadJson<AndroidEntry[]>('user', []),
    loadJson<CloudState>('cloud', {}),
    loadJson<Record<string, SyncRecord>>('cloud-synced', {})
  ])
  // Android vuelve a poner lo guardado desde su copia de seguridad (al reinstalar, o en un móvil nuevo),
  // pero no la sesión de GitHub, que se queda fuera. Sin ella, la nube no se da por iniciada.
  const signedIn = !cloud.login || (await hasSession())
  setState({ library, settings: { ...DEFAULT_SETTINGS, ...settings }, user, cloud: signedIn ? cloud : {}, synced })
  // Primero el móvil y los mandos (es rápido): con eso se elige entre la interfaz táctil y el modo Deck.
  const [device, pads] = await Promise.all([
    RecompNative.device().catch(() => null),
    RecompNative.gamepads()
      .then((r) => r.pads)
      .catch(() => [])
  ])
  setState({ device, pads, booted: true })
  void RecompNative.addListener('gamepads', ({ pads }) => setState({ pads })).catch(() => {})
  const [curated, token] = await Promise.all([curatedCatalog(), getToken()])
  setState({ curated: curated.games, curatedUpdated: curated.updated, hasToken: !!token, ready: true })
  // Lo que quedara de una descarga anterior (la app se cerró a medias).
  void RecompNative.clearDownloads().catch(() => {})
  await refreshPackages()
  void refreshDiscover()
  void checkUpdates()
  // Lo que va pasando al emparejar el acceso a Android/data. Al acabar, se suben esas partidas.
  void RecompNative.addListener('privileged', ({ state }) => {
    void ensurePrivileged(false).then(() => (state === 'ready' ? backupAll(true) : undefined))
  }).catch(() => {})
  // Al abrir: las partidas de los juegos instalados que hayan cambiado.
  void backupAll(true)
}

/** Qué juegos del catálogo hay instalados y en qué versión. */
export async function refreshPackages(): Promise<void> {
  const names = [...new Set(allEntries(getState()).flatMap((e) => (e.package ? [e.package] : [])))]
  if (!names.length) return
  try {
    const { packages } = await RecompNative.packages({ names })
    setState((s) => ({ packages: { ...s.packages, ...packages } }))
  } catch {
    /* sin plugin: nada instalado */
  }
}

export async function refreshDevice(): Promise<void> {
  try {
    setState({ device: await RecompNative.device() })
  } catch {
    /* igual */
  }
}

/** Descubrir (catálogo público). */
export async function refreshDiscover(force = false): Promise<void> {
  setState({ catalogLoading: true })
  try {
    const discover = await publicCatalog(force)
    setState({ discover })
    await refreshPackages()
  } finally {
    setState({ catalogLoading: false })
  }
}

/** Vuelve a pedir los dos catálogos. */
export async function refreshCatalogs(): Promise<void> {
  const curated = await curatedCatalog(true)
  setState({ curated: curated.games, curatedUpdated: curated.updated })
  await refreshDiscover(true)
}

/** Releases de un juego (con caché; `force` pregunta a GitHub igualmente). */
export async function loadReleases(e: AndroidEntry, force = false): Promise<void> {
  const repo = e.repo
  setState((s) => ({ releases: { ...s.releases, [repo]: { ...s.releases[repo], loading: true, error: undefined } } }))
  try {
    const list = await releases(repo, force)
    setState((s) => ({ releases: { ...s.releases, [repo]: { list, loading: false } } }))
  } catch (err) {
    const msg = err instanceof GhError ? err.message : errorText(err)
    setState((s) => ({ releases: { ...s.releases, [repo]: { ...s.releases[repo], loading: false, error: msg } } }))
  }
}

let lastCheck = 0
/** Busca versiones nuevas de lo instalado (como mucho una vez cada 30 minutos, salvo que se pida). */
export async function checkUpdates(force = false): Promise<void> {
  if (!force && Date.now() - lastCheck < 30 * 60_000) return
  lastCheck = Date.now()
  const s = getState()
  const installed = allEntries(s).filter((e) => e.package && s.packages[e.package]?.installed)
  // De tres en tres, para no saturar.
  for (let i = 0; i < installed.length; i += 3) await Promise.all(installed.slice(i, i + 3).map((e) => loadReleases(e, force)))
}

/** Abre el juego. Solo cuando el jugador lo pide. */
export async function play(e: AndroidEntry): Promise<void> {
  if (!e.package) return
  try {
    await RecompNative.launch({ package: e.package })
    patchLibrary(e.id, { playedAt: Date.now(), entry: e.source === 'builtin' ? undefined : e })
  } catch (err) {
    toast(errorText(err))
  }
}

/** Diálogo de Android para desinstalar (el jugador confirma allí). */
export async function uninstall(e: AndroidEntry): Promise<boolean> {
  if (!e.package) return false
  try {
    const { removed } = await RecompNative.uninstall({ package: e.package })
    await refreshPackages()
    if (removed) {
      patchLibrary(e.id, { tag: undefined, asset: undefined, versionName: undefined, versionCode: undefined })
      toast(`${e.name} desinstalado.`)
    }
    return removed
  } catch (err) {
    toast(errorText(err))
    return false
  }
}

export function setSettings(patch: Partial<Settings>): void {
  setState((s) => ({ settings: { ...s.settings, ...patch } }))
}

/**
 * Añade un repositorio de GitHub (pegando su enlace). Comprueba que publica un APK; el paquete y la
 * firma se apuntan al instalarlo por primera vez.
 */
export async function addRepo(input: string, name?: string): Promise<AndroidEntry> {
  const repo = parseRepo(input)
  if (!repo) throw new Error('Eso no es un repositorio de GitHub. Pega su enlace (https://github.com/autor/proyecto).')
  const s = getState()
  const known = allEntries(s).find((e) => e.repo.toLowerCase() === repo.toLowerCase())
  if (known) return known
  const info = await repoInfo(repo, true)
  const list = await releases(info.fullName, true)
  if (!list.length) throw new Error('Ese repositorio no tiene releases publicadas.')
  const probe: AndroidEntry = { id: '', name: '', repo: info.fullName, console: 'other', kind: 'port' }
  const pick = pickRelease(list, probe, s.device?.abis ?? ['arm64-v8a'], true)
  if (!pick) throw new Error('Sus releases no traen ningún APK para Android.')
  const entry: AndroidEntry = {
    id: `user-${info.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: name?.trim() || info.fullName.split('/')[1],
    project: info.fullName.split('/')[1],
    repo: info.fullName,
    console: 'other',
    kind: 'port',
    description: info.description || undefined,
    art: { icon: info.avatar },
    links: [{ label: 'GitHub', url: info.page }],
    source: 'user'
  }
  setState((st) => ({ user: [...st.user, entry], releases: { ...st.releases, [entry.repo]: { list } } }))
  return entry
}

export function removeUserEntry(id: string): void {
  setState((s) => ({ user: s.user.filter((e) => e.id !== id) }))
  patchLibrary(id, null)
}
