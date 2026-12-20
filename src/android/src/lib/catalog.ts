// De dónde salen los juegos:
// - el catálogo del launcher (catalog/android.json): cada juego inspeccionado a fondo, con lo que pide,
//   dónde guarda, mods, logros y controles. Viaja dentro del APK y se actualiza desde el repositorio;
// - Descubrir: los proyectos con APK del catálogo público de recomplauncher.com que vienen de una
//   consola (los de PC solo entran si están en el catálogo del launcher);
// - los que el jugador añade pegando el enlace de un repositorio.
import bundled from '@catalog/android.json'
import type { AndroidCatalogFile, AndroidEntry, AndroidKind } from '@shared/android'
import { curatedAndroidGames } from '@shared/catalog'
import { consoleId, consoleInfo } from '@shared/consoles'
import { getJson } from './http'
import { cacheGet, cachePut } from './store'

export const CURATED_URL = 'https://raw.githubusercontent.com/Oiress/recomp-launcher/main/catalog/android.json'
export const PUBLIC_URL = 'https://recomplauncher.com/pc-catalog-web.json'
const PUBLIC_MEDIA = 'https://recomplauncher.com'

const builtin = bundled as AndroidCatalogFile

function valid(f: unknown): f is AndroidCatalogFile {
  const c = f as AndroidCatalogFile
  return !!c && c.version === 1 && typeof c.updated === 'string' && Array.isArray(c.games)
}

/** Fichas que se pueden usar: con id, nombre y repositorio «owner/name». */
function clean(games: AndroidEntry[], source: AndroidEntry['source']): AndroidEntry[] {
  return games
    .filter((g) => g && g.id && g.name && /^[\w.-]+\/[\w.-]+$/.test(g.repo ?? ''))
    .map((g) => ({ ...g, source }))
}

/** El catálogo del launcher: el del repositorio si es igual o más nuevo que el del APK, con las fichas de `fromApp` que ya sabe usar. */
export async function curatedCatalog(force = false): Promise<{ games: AndroidEntry[]; updated: string }> {
  const key = 'curated'
  const cached = cacheGet<AndroidCatalogFile>(key)
  let file: AndroidCatalogFile = cached && valid(cached.data) && cached.data.updated >= builtin.updated ? cached.data : builtin
  const stale = !cached || Date.now() - cached.at > 6 * 3600_000
  if (force || stale) {
    try {
      const r = await getJson<AndroidCatalogFile>(CURATED_URL, cached?.etag ? { 'If-None-Match': cached.etag } : {})
      if (r.status === 304 && cached) cachePut(key, { ...cached, at: Date.now() })
      else if (r.status === 200 && valid(r.data)) {
        cachePut(key, { etag: r.headers.etag, at: Date.now(), data: r.data })
        if (r.data.updated >= builtin.updated) file = r.data
      }
    } catch {
      /* sin conexión: vale el que hay */
    }
  }
  return { games: clean(curatedAndroidGames(file, __APP_VERSION__), 'builtin'), updated: file.updated }
}

interface PublicApp {
  id: string
  name: string
  game?: string
  origin?: string
  repo?: string
  blurb?: string
  author?: string
  icon?: string
  cover?: string
  hero?: string
  logo?: string
  systems?: string[]
  tags?: string[]
  archived?: boolean
  android_package?: string
  android_version?: string
  android_version_code?: number
  android_min_sdk?: number
  android_abis?: string[]
  android_sig?: string
  android_tag?: string
  android_size?: string
  android_saves?: string[]
}

function media(path?: string): string | undefined {
  if (!path) return undefined
  if (/^https:\/\//i.test(path)) return path
  return path.startsWith('/') ? PUBLIC_MEDIA + path : undefined
}

function guessKind(a: PublicApp): AndroidKind {
  const text = `${a.name} ${a.blurb ?? ''}`
  if (/recomp/i.test(text)) return 'recomp'
  if (/decomp/i.test(text)) return 'decomp'
  return 'port'
}

/** Una ficha del catálogo público, si es un proyecto con APK que viene de una consola. */
export function fromPublic(a: PublicApp): AndroidEntry | null {
  if (!a.repo || !a.systems?.includes('android') || !a.android_package || a.archived) return null
  const console = consoleId(a.origin)
  if (consoleInfo(console).family === 'pc') return null
  return {
    id: `rl-${a.id}`,
    name: a.game || a.name,
    project: a.game && a.game !== a.name ? a.name : undefined,
    repo: a.repo,
    console,
    kind: guessKind(a),
    description: a.blurb || undefined,
    tags: a.tags?.length ? a.tags : undefined,
    art: { cover: media(a.cover), hero: media(a.hero), logo: media(a.logo), icon: media(a.icon) },
    package: a.android_package,
    signature: a.android_sig || undefined,
    minSdk: a.android_min_sdk || undefined,
    abis: a.android_abis?.length ? a.android_abis : undefined,
    saves: a.android_saves?.length ? a.android_saves : undefined,
    source: 'discover'
  }
}

/** Descubrir: las fichas del catálogo público (se piden como mucho cada 6 horas). */
export async function publicCatalog(force = false): Promise<AndroidEntry[]> {
  const key = 'public-android'
  const cached = cacheGet<AndroidEntry[]>(key)
  if (cached && !force && Date.now() - cached.at < 6 * 3600_000) return cached.data
  try {
    const r = await getJson<{ apps?: PublicApp[] }>(PUBLIC_URL, cached?.etag ? { 'If-None-Match': cached.etag } : {}, 30000)
    if (r.status === 304 && cached) {
      cachePut(key, { ...cached, at: Date.now() })
      return cached.data
    }
    if (r.status === 200 && Array.isArray(r.data?.apps)) {
      const list = r.data.apps.map(fromPublic).filter((x): x is AndroidEntry => !!x)
      cachePut(key, { etag: r.headers.etag, at: Date.now(), data: list })
      return list
    }
  } catch {
    /* sin conexión */
  }
  return cached?.data ?? []
}
