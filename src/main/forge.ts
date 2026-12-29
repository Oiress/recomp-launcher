import { forgeName, forgeOrigin, isGithub, type RepoRef } from '@shared/forge'
import { api, fetchRaw, USER_AGENT } from './github'
import { errorMessage } from './util'

/**
 * Repositorios fuera de GitHub: Gitea y Forgejo (Codeberg, git.magicbean.dev...). Su API (/api/v1) contesta
 * releases y repos con los mismos campos que la de GitHub. Siempre sin sesión: tu cuenta de GitHub no se manda
 * a ningún otro servidor.
 */

export class ForgeError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
  }
}

const memo = new Map<string, { at: number; data: unknown }>()

/** Por qué el servidor no ha dado lo que se le pedía, en llano. */
async function failure(host: string, res: Response): Promise<string> {
  if (res.status === 404) return `No lo encuentro en ${host}.`
  if (res.status === 429) return `${host} pide esperar un poco: demasiadas consultas seguidas. Prueba dentro de unos minutos.`
  if (res.status >= 500) return `${host} no contesta bien ahora mismo (error ${res.status}). Prueba dentro de un rato.`
  // La API de un Gitea o un Forgejo contesta en JSON: si llega una página, la ha puesto la protección que tenga delante.
  if (res.status === 403 && /html/i.test(res.headers.get('content-type') ?? '')) {
    const who = /cloudflare/i.test(res.headers.get('server') ?? '') ? ' (Cloudflare)' : ''
    return `${host} no deja entrar al launcher: su protección${who} ha bloqueado la consulta.`
  }
  if (res.status === 401 || res.status === 403) return `${host} pide una cuenta para verlo, y el launcher entra siempre sin cuenta.`
  let detail = ''
  try {
    detail = ((await res.json()) as { message?: string }).message ?? ''
  } catch {
    /* sin cuerpo */
  }
  return detail || `${host} respondió ${res.status}`
}

async function giteaGet(host: string, path: string, maxAge: number, as: 'json' | 'text'): Promise<unknown> {
  const url = `${forgeOrigin(host)}/api/v1${path}`
  const key = `${as} ${url}`
  const hit = memo.get(key)
  if (hit && Date.now() - hit.at < maxAge) return hit.data
  let res: Response
  try {
    res = await fetch(url, { headers: { Accept: as === 'json' ? 'application/json' : '*/*', 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(30_000) })
  } catch (err) {
    if (hit) return hit.data
    throw new ForgeError(`Sin conexión con ${host} (${errorMessage(err)})`, 0)
  }
  if (!res.ok) {
    // Caído, o pide calma (demasiadas consultas): mejor lo que contestó la otra vez.
    if (hit && (res.status >= 500 || res.status === 429 || res.status === 403)) return hit.data
    throw new ForgeError(await failure(host, res), res.status)
  }
  let data: unknown
  try {
    data = as === 'json' ? await res.json() : await res.text()
  } catch (err) {
    // Una web cualquiera: contesta, pero con una página.
    if (err instanceof SyntaxError) throw new ForgeError(`${host} no contesta como un Gitea o un Forgejo.`, 404)
    throw err
  }
  memo.set(key, { at: Date.now(), data })
  return data
}

/** La API de un Gitea o Forgejo (sin sesión), con lo que contestó hace menos de `maxAge` ms. */
export function giteaApi<T>(host: string, path: string, maxAge = 5 * 60_000): Promise<T> {
  return giteaGet(host, path, maxAge, 'json') as Promise<T>
}

/** Los datos del repositorio, con los nombres de campo de GitHub. */
export interface RepoInfo {
  full_name: string
  name: string
  description: string | null
  stargazers_count: number
  owner: { avatar_url: string }
  archived: boolean
}

export async function repoInfo(r: RepoRef): Promise<RepoInfo> {
  if (isGithub(r)) return api<RepoInfo>(`/repos/${r.repo}`, { useCache: true })
  const g = await giteaApi<RepoInfo & { stars_count?: number }>(r.host!, `/repos/${r.repo}`)
  return { ...g, stargazers_count: g.stargazers_count ?? g.stars_count ?? 0 }
}

/**
 * Un fichero de texto del repositorio en una etiqueta o un commit, sin tu sesión y sin caché. Null si ahí no está; si
 * no se puede leer, lanza un error.
 */
export async function repoFileAt(r: RepoRef, ref: string, file: string, signal?: AbortSignal): Promise<string | null> {
  const path = (p: string): string => p.split('/').map(encodeURIComponent).join('/')
  const url = isGithub(r)
    ? `https://raw.githubusercontent.com/${r.repo}/${path(ref)}/${path(file)}`
    : `${forgeOrigin(r.host!)}/api/v1/repos/${r.repo}/raw/${path(file)}?ref=${encodeURIComponent(ref)}`
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal })
  if (res.status === 404) return null
  if (!res.ok) throw new ForgeError(`${forgeName(r)} respondió ${res.status}`, res.status)
  return res.text()
}

/** Un fichero de texto de la rama principal del repositorio, o null si no lo tiene. */
export async function repoFile(r: RepoRef, file: string): Promise<string | null> {
  if (isGithub(r)) return fetchRaw(r.repo, file)
  try {
    return (await giteaGet(r.host!, `/repos/${r.repo}/raw/${file.split('/').map(encodeURIComponent).join('/')}`, 6 * 3600_000, 'text')) as string
  } catch {
    return null
  }
}
