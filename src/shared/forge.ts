/**
 * Dónde vive el repositorio de un juego: GitHub o un servidor Gitea o Forgejo (Codeberg,
 * git.magicbean.dev...). Sin `host`, GitHub. Sin Electron, para usarlo en los dos lados y probarlo con Node.
 */

export interface RepoRef {
  /** "usuario/proyecto". */
  repo: string
  /** El servidor, si no es GitHub (p. ej. "codeberg.org"). */
  host?: string
}

const GITHUB = /^(www\.)?github\.com$/i
const LOCAL = /^(localhost|127\.0\.0\.1)(:\d+)?$/i
const NAME = /^[\w.-]+$/

export const isGithub = (r: RepoRef): boolean => !r.host || GITHUB.test(r.host)

/** La raíz del servidor. Solo https; en este PC (pruebas), http. */
export function forgeOrigin(host: string): string {
  return `${LOCAL.test(host) ? 'http' : 'https'}://${host}`
}

/** La página del repositorio. */
export function repoUrl(r: RepoRef): string {
  return isGithub(r) ? `https://github.com/${r.repo}` : `${forgeOrigin(r.host!)}/${r.repo}`
}

/** El sitio, para los textos: «GitHub» o el servidor («codeberg.org»). */
export function forgeName(r: RepoRef): string {
  return isGithub(r) ? 'GitHub' : r.host!
}

/** Cómo se enseña: «usuario/proyecto» en GitHub; fuera, con su servidor delante. */
export function repoLabel(r: RepoRef): string {
  return isGithub(r) ? r.repo : `${r.host}/${r.repo}`
}

/** El mismo repositorio (sin mirar mayúsculas). */
export function sameRepo(a: RepoRef, b: RepoRef): boolean {
  if (a.repo.toLowerCase() !== b.repo.toLowerCase()) return false
  return isGithub(a) ? isGithub(b) : !isGithub(b) && a.host!.toLowerCase() === b.host!.toLowerCase()
}

function ref(host: string, owner: string, name: string): RepoRef | null {
  name = name.replace(/\.git$/i, '')
  if (!NAME.test(owner) || !NAME.test(name)) return null
  const repo = `${owner}/${name}`
  return GITHUB.test(host) ? { repo } : { repo, host: host.toLowerCase() }
}

/**
 * Lo que se pega en Descubrir: un enlace a un repositorio de GitHub, Gitea o Forgejo (con o sin https://,
 * aunque apunte a una página de dentro, como sus releases), su dirección SSH, o «usuario/proyecto» de GitHub.
 */
export function parseRepoInput(input: string): RepoRef | null {
  const t = input.trim().replace(/\/+$/, '')
  const short = /^([\w.-]+)\/([\w.-]+)$/.exec(t)
  if (short && !short[1].includes('.')) return ref('github.com', short[1], short[2])
  const ssh = /^[\w.-]+@([\w.-]+):([\w.-]+)\/([\w.-]+?)(\.git)?$/.exec(t)
  if (ssh) return ref(ssh[1], ssh[2], ssh[3])
  let u: URL
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`)
  } catch {
    return null
  }
  // Con http:// también vale: se le habla siempre por https (salvo en este PC, ver forgeOrigin).
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  if (!u.hostname.includes('.') && !LOCAL.test(u.host)) return null
  const [owner, name] = u.pathname.split('/').filter(Boolean)
  return owner && name ? ref(u.host, decodeURIComponent(owner), decodeURIComponent(name)) : null
}
