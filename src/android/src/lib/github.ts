// Releases de GitHub, con caché y ETag para gastar pocas consultas (sin cuenta son 60 por hora). Sin token, las de
// los juegos del catálogo salen del índice de releases (releaseindex.ts), que no gasta ninguna.
// El token es opcional y se guarda cifrado en el móvil; solo se manda a api.github.com.
import { indexedReleases, indexedRepo, type IndexRelease } from '@shared/releaseindex'
import { getJson, NetworkError } from './http'
import { RecompNative } from './native'
import { releaseIndex } from './releaseindex'
import { cacheGet, cachePut } from './store'

export interface GhAsset {
  name: string
  size: number
  url: string
  /** Las releases que vienen del índice no lo traen. */
  downloads?: number
  updated?: string
  /** SHA-256 del fichero que publica GitHub (hexadecimal), si lo publica. */
  sha256?: string
}

export interface GhRelease {
  tag: string
  name: string
  body: string
  prerelease: boolean
  published: string
  page: string
  assets: GhAsset[]
}

export interface GhRepo {
  fullName: string
  description: string
  owner: string
  avatar: string
  page: string
  stars: number
  archived: boolean
  license?: string
}

export type GhErrorKind = 'rate' | 'notfound' | 'auth' | 'network' | 'other'

export class GhError extends Error {
  constructor(
    message: string,
    readonly kind: GhErrorKind,
    readonly resetAt?: number
  ) {
    super(message)
  }
}

const TOKEN = 'github-token'
let token: string | null | undefined

export async function getToken(): Promise<string | null> {
  if (token === undefined) {
    try {
      token = (await RecompNative.secretGet({ name: TOKEN })).value ?? null
    } catch {
      token = null
    }
  }
  return token
}

/** Guarda el token (cifrado). Vacío lo borra. */
export async function setToken(value: string): Promise<void> {
  const v = value.trim()
  await RecompNative.secretSet({ name: TOKEN, value: v })
  token = v || null
}

function hhmm(ms: number): string {
  return new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
}

// Las releases guardadas antes de que se leyera el SHA-256 no lo traen, y con el ETag no se vuelven a
// pedir enteras: se olvidan una vez (gh: → gh2:).
try {
  for (const k of Object.keys(localStorage)) if (k.startsWith('rl-cache:gh:')) localStorage.removeItem(k)
} catch {
  /* sin localStorage */
}

async function api<T, R>(path: string, ttlMs: number, force: boolean, shape: (raw: T) => R): Promise<R> {
  const key = `gh2:${path}`
  const cached = cacheGet<R>(key)
  if (cached && !force && Date.now() - cached.at < ttlMs) return cached.data
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  }
  const t = await getToken()
  if (t) headers.Authorization = `Bearer ${t}`
  if (cached?.etag) headers['If-None-Match'] = cached.etag
  let r
  try {
    r = await getJson<T>(`https://api.github.com${path}`, headers)
  } catch (e) {
    if (cached) return cached.data
    throw new GhError(e instanceof NetworkError ? 'No hay conexión con GitHub.' : String(e), 'network')
  }
  if (r.status === 304 && cached) {
    cachePut(key, { ...cached, at: Date.now() })
    return cached.data
  }
  if (r.status === 200 && r.data) {
    const data = shape(r.data)
    cachePut(key, { etag: r.headers.etag, at: Date.now(), data })
    return data
  }
  if ((r.status === 403 || r.status === 429) && r.headers['x-ratelimit-remaining'] === '0') {
    if (cached) return cached.data
    const reset = Number(r.headers['x-ratelimit-reset'] ?? 0) * 1000
    const when = reset ? ` Vuelve a probar a las ${hhmm(reset)}` : ' Vuelve a probar en un rato'
    throw new GhError(
      t
        ? `Has gastado las consultas a GitHub de esta hora.${when}.`
        : `GitHub deja hacer 60 consultas por hora sin cuenta y ya se han gastado.${when}, o pon tu token en Ajustes.`,
      'rate',
      reset || undefined
    )
  }
  if (r.status === 401) throw new GhError('GitHub no acepta tu token (caducado o revocado). Cámbialo en Ajustes.', 'auth')
  if (r.status === 404) throw new GhError('Ese repositorio no existe o es privado.', 'notfound')
  if (cached) return cached.data
  throw new GhError(`GitHub ha respondido con un error ${r.status}.`, 'other')
}

interface RawRelease {
  tag_name: string
  name: string | null
  body: string | null
  draft: boolean
  prerelease: boolean
  published_at: string | null
  created_at: string
  html_url: string
  assets: { name: string; size: number; browser_download_url: string; download_count: number; updated_at: string; digest?: string | null }[]
}

const PER_PAGE = 20

// «sha256:<hex>»; GitHub lo da en las releases desde 2025.
const sha256Of = (digest?: string | null): string | undefined =>
  /^sha256:[0-9a-f]{64}$/i.test(digest ?? '') ? digest!.slice(7).toLowerCase() : undefined

function shape(r: RawRelease | IndexRelease): GhRelease {
  return {
    tag: r.tag_name,
    name: r.name || r.tag_name,
    // Las notas largas se recortan: la caché vive en localStorage.
    body: (r.body ?? '').slice(0, 12000),
    prerelease: r.prerelease,
    published: r.published_at ?? r.created_at,
    page: r.html_url,
    assets: r.assets.map((a) => ({
      name: a.name,
      size: a.size,
      url: a.browser_download_url,
      ...('download_count' in a ? { downloads: a.download_count, updated: a.updated_at } : {}),
      sha256: sha256Of(a.digest)
    }))
  }
}

/**
 * Las últimas releases publicadas (sin borradores), la más nueva primero. Sin token salen del índice, si el
 * repositorio está en él. Al pedirlas a mano (`force`: buscar versiones nuevas, instalar) se pregunta a GitHub, que
 * el índice puede ser de hace un cuarto de hora. Si GitHub no contesta (el límite, sin conexión), lo que tenga el
 * índice.
 */
export async function releases(repo: string, force = false): Promise<GhRelease[]> {
  if (!force && !(await getToken())) {
    const hit = indexedReleases(await releaseIndex(), repo, PER_PAGE)
    if (hit) return hit.map(shape)
  }
  try {
    return await api<RawRelease[], GhRelease[]>(`/repos/${repo}/releases?per_page=${PER_PAGE}`, 20 * 60_000, force, (raw) =>
      raw.filter((r) => !r.draft).map(shape)
    )
  } catch (err) {
    // Un repositorio que no existe o un token que GitHub no acepta se cuentan tal cual.
    if (err instanceof GhError && (err.kind === 'notfound' || err.kind === 'auth')) throw err
    const hit = indexedRepo(await releaseIndex(), repo)
    if (hit?.releases.length) return hit.releases.slice(0, PER_PAGE).map(shape)
    throw err
  }
}

interface RawRepo {
  full_name: string
  description: string | null
  owner: { login: string; avatar_url: string }
  html_url: string
  stargazers_count: number
  archived: boolean
  license: { spdx_id: string | null; name: string } | null
}

export function repoInfo(repo: string, force = false): Promise<GhRepo> {
  return api<RawRepo, GhRepo>(`/repos/${repo}`, 6 * 3600_000, force, (r) => ({
    fullName: r.full_name,
    description: r.description ?? '',
    owner: r.owner.login,
    avatar: r.owner.avatar_url,
    page: r.html_url,
    stars: r.stargazers_count,
    archived: r.archived,
    license: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : r.license?.name
  }))
}

/** «owner/repo» a partir de lo que pegue el usuario (enlace de GitHub o el nombre tal cual). */
export function parseRepo(input: string): string | null {
  const s = input.trim().replace(/\.git$/i, '').replace(/\/+$/, '')
  const m = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)/i.exec(s) ?? /^([\w.-]+)\/([\w.-]+)$/.exec(s)
  if (!m) return null
  return `${m[1]}/${m[2]}`
}
