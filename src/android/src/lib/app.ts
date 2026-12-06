// Estado de la app: un único almacén (fuera de React) que las pantallas leen con useApp().
import { useSyncExternalStore } from 'react'
import type { AndroidEntry } from '@shared/android'
import { pickRelease, sameVersion, type Pick } from './apkpick'
import type { GhRelease } from './github'
import type { DeviceInfo, PackageState } from './native'
import { saveJson } from './store'

/** Lo que el launcher apunta de cada juego que ha instalado (o que ha encontrado instalado). */
export interface LibraryRecord {
  id: string
  /** Copia de la ficha (para los de Descubrir o añadidos a mano, por si desaparecen de su catálogo). */
  entry?: AndroidEntry
  /** Release instalada desde el launcher. */
  tag?: string
  asset?: string
  versionName?: string
  versionCode?: number
  installedAt?: number
  playedAt?: number
}

export interface Settings {
  /** Ofrecer también las versiones preliminares (pre-releases). */
  prerelease: boolean
}

export type JobPhase = 'release' | 'download' | 'extract' | 'verify' | 'install' | 'needs' | 'error' | 'cancelled' | 'done'

/** Una instalación en marcha (o parada a la espera del usuario). */
export interface Job {
  id: string
  phase: JobPhase
  tag?: string
  done?: number
  total?: number
  paused?: boolean
  /** Qué hace falta para seguir: el permiso de instalar, quitar la versión con otra firma o aceptar una firma distinta. */
  needs?: 'permission' | 'uninstall' | 'trust'
  message?: string
}

export interface ReleaseState {
  list?: GhRelease[]
  error?: string
  loading?: boolean
}

export interface State {
  ready: boolean
  device: DeviceInfo | null
  curated: AndroidEntry[]
  curatedUpdated: string
  discover: AndroidEntry[]
  user: AndroidEntry[]
  packages: Record<string, PackageState>
  library: Record<string, LibraryRecord>
  settings: Settings
  jobs: Record<string, Job>
  /** Releases por repositorio. */
  releases: Record<string, ReleaseState>
  catalogLoading: boolean
  hasToken: boolean
  toast?: { text: string; id: number }
}

let state: State = {
  ready: false,
  device: null,
  curated: [],
  curatedUpdated: '',
  discover: [],
  user: [],
  packages: {},
  library: {},
  settings: { prerelease: false },
  jobs: {},
  releases: {},
  catalogLoading: false,
  hasToken: false
}

const listeners = new Set<() => void>()

export function getState(): State {
  return state
}

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)): void {
  const p = typeof patch === 'function' ? patch(state) : patch
  const before = state
  state = { ...state, ...p }
  for (const l of listeners) l()
  if (before.library !== state.library) persist('library', () => state.library)
  if (before.settings !== state.settings) persist('settings', () => state.settings)
  if (before.user !== state.user) persist('user', () => state.user)
}

const timers: Record<string, number> = {}
function persist(key: string, value: () => unknown): void {
  window.clearTimeout(timers[key])
  timers[key] = window.setTimeout(() => void saveJson(key, value()), 300)
}

function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useApp(): State {
  return useSyncExternalStore(subscribe, getState)
}

export function setJob(id: string, job: Partial<Job> | null): void {
  setState((s) => {
    const jobs = { ...s.jobs }
    if (job === null) delete jobs[id]
    else jobs[id] = { ...(jobs[id] ?? { id, phase: 'release' }), ...job, id }
    return { jobs }
  })
}

export function patchLibrary(id: string, patch: Partial<LibraryRecord> | null): void {
  setState((s) => {
    const library = { ...s.library }
    if (patch === null) delete library[id]
    else library[id] = { ...(library[id] ?? { id }), ...patch, id }
    return { library }
  })
}

let toastId = 0
export function toast(text: string): void {
  setState({ toast: { text, id: ++toastId } })
}

/* ------------------------------- derivados ------------------------------- */

/**
 * Todas las fichas, sin repetir: primero las del catálogo del launcher, luego las añadidas a mano y
 * las de Descubrir que no estén ya (mismo repositorio o mismo paquete). Las de la biblioteca que ya no
 * estén en ningún catálogo se recuperan de su copia.
 */
export function allEntries(s: State): AndroidEntry[] {
  const out: AndroidEntry[] = []
  const repos = new Set<string>()
  const pkgs = new Set<string>()
  const ids = new Set<string>()
  const add = (e: AndroidEntry) => {
    const repo = e.repo.toLowerCase()
    if (ids.has(e.id) || repos.has(repo) || (e.package && pkgs.has(e.package))) return
    ids.add(e.id)
    repos.add(repo)
    if (e.package) pkgs.add(e.package)
    out.push(e)
  }
  s.curated.forEach(add)
  s.user.forEach(add)
  s.discover.forEach(add)
  for (const r of Object.values(s.library)) if (r.entry) add(r.entry)
  return out
}

export function entryById(s: State, id: string): AndroidEntry | undefined {
  return allEntries(s).find((e) => e.id === id)
}

export function isInstalled(s: State, e: AndroidEntry): boolean {
  return !!(e.package && s.packages[e.package]?.installed)
}

/** Si hay una versión más nueva que la instalada (según las releases ya cargadas). */
export function updateFor(s: State, e: AndroidEntry): Pick | null {
  const pkg = e.package ? s.packages[e.package] : undefined
  const list = s.releases[e.repo]?.list
  if (!pkg?.installed || !list || !s.device) return null
  const pick = pickRelease(list, e, s.device.abis, s.settings.prerelease)
  if (!pick) return null
  const rec = s.library[e.id]
  if (rec?.tag === pick.release.tag && (!rec.versionCode || rec.versionCode === pkg.versionCode)) return null
  if (sameVersion(pick.release.tag, pkg.versionName) || sameVersion(pick.release.name, pkg.versionName)) return null
  const installedAt = pkg.updated ?? rec?.installedAt ?? 0
  return Date.parse(pick.release.published) > installedAt ? pick : null
}

/** La biblioteca: lo instalado y lo que se está instalando, lo último que se ha jugado primero. */
export function libraryEntries(s: State): AndroidEntry[] {
  const list = allEntries(s).filter((e) => isInstalled(s, e) || s.jobs[e.id])
  const when = (e: AndroidEntry) => {
    const r = s.library[e.id]
    return Math.max(r?.playedAt ?? 0, r?.installedAt ?? 0, (e.package && s.packages[e.package]?.updated) || 0)
  }
  return list.sort((a, b) => when(b) - when(a))
}
