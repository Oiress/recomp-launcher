/**
 * El índice de releases: las de cada juego de los dos catálogos (PC y Android) y las del propio launcher, en un
 * solo fichero.
 *
 * GitHub deja 60 consultas por hora sin sesión a cada conexión, y los launchers hacían una por juego cada vez que
 * miraban las versiones. El índice lo genera una tarea de GitHub del repositorio del launcher
 * (`scripts/release-index.mjs`) y lo deja en su rama `releases-index`:
 * - `releases-status.json`, pequeño: cuándo se generó y la revisión de cada índice;
 * - `releases.json`, el de todos los juegos (el PC);
 * - `releases-android.json`, solo los del catálogo de Android y el launcher (el móvil).
 *
 * La tarea está programada cada cuarto de hora, pero GitHub la lanza cuando puede: en diciembre de 2026, cada 2 a
 * 11 horas (14 la primera vez). También se lanza al cambiar el catálogo y al publicar una versión del launcher (y al
 * añadirle el AppImage de Linux). Así que las releases de los juegos pueden ir horas por detrás: al instalar y al
 * pedirlas a mano se pregunta a GitHub.
 *
 * Un índice solo cambia cuando cambian sus releases, así que casi nunca hay que bajarlo otra vez. Los launchers lo
 * leen sin sesión de raw.githubusercontent.com, que no cuenta para ese límite. Si falta, no se puede leer o es
 * viejo (la tarea se ha parado), preguntan a la API como antes. Un repositorio que no está en el índice (uno
 * añadido desde Descubrir), también.
 *
 * Solo lleva lo que ya es público en cada repositorio: sus releases, sin borradores, con los campos que usan los
 * launchers. Las notas, solo de las más nuevas: la lista de Versiones, con todas sus notas, se pide a la API.
 */

export const RELEASE_INDEX_FORMAT = 1
export const RELEASE_INDEX_BRANCH = 'releases-index'
export const RELEASE_INDEX_FILE = 'releases.json'
export const RELEASE_INDEX_ANDROID_FILE = 'releases-android.json'
export const RELEASE_STATUS_FILE = 'releases-status.json'
/** Releases de cada repositorio: las que pide la app del móvil (el PC pide 15). */
export const RELEASE_INDEX_PER_REPO = 20
/** Con `releaseTag` (nocturnas u otro juego en el mismo repositorio), el PC pide 50. */
export const RELEASE_INDEX_PER_REPO_TAGGED = 50
/** Las releases más nuevas de cada repositorio que llevan sus notas. */
export const RELEASE_INDEX_BODIES = 3
/** Las notas, como mucho así de largas (como en la app del móvil). */
export const RELEASE_INDEX_MAX_BODY = 12_000
/**
 * Más viejo que esto no se usa: la tarea se ha parado (GitHub apaga las programadas tras 60 días sin actividad).
 * Tiene que cubrir de sobra lo que tarda GitHub en volver a lanzarla (en diciembre de 2026, hasta 11 horas, y 14 la
 * primera vez): con 6 horas, el índice se descartaba a menudo y los launchers volvían a gastar las consultas de la API.
 */
export const RELEASE_INDEX_MAX_AGE = 24 * 3600_000

export interface IndexAsset {
  id: number
  name: string
  size: number
  browser_download_url: string
  digest?: string | null
  /** Solo si no es `uploaded` (un fichero que aún se está subiendo). */
  state?: string
}

export interface IndexRelease {
  id: number
  tag_name: string
  name: string | null
  /** Solo en las más nuevas (`RELEASE_INDEX_BODIES`); en las demás, null. */
  body: string | null
  draft: false
  prerelease: boolean
  created_at: string
  published_at: string | null
  html_url: string
  assets: IndexAsset[]
}

export interface IndexedRepo {
  /** «propietario/repositorio», con sus mayúsculas. */
  repo: string
  /** La que GitHub da como última (`/releases/latest`). Solo la del propio launcher. */
  latestTag?: string
  /** El repositorio no tiene más releases que estas. */
  complete?: boolean
  /** Como las da la API: de la más nueva a la más vieja, sin borradores. */
  releases: IndexRelease[]
}

export interface ReleaseIndex {
  format: typeof RELEASE_INDEX_FORMAT
  /** Huella del contenido: la misma mientras no cambien las releases. */
  revision: string
  /** Por «propietario/repositorio» en minúsculas. */
  repos: Record<string, IndexedRepo>
}

export interface ReleaseStatus {
  format: typeof RELEASE_INDEX_FORMAT
  generatedAt: string
  /** La revisión de cada índice de esta misma vez, por su nombre de fichero. */
  revisions: Record<string, string>
}

/** Dónde están: en la rama `releases-index` del repositorio del launcher. */
export function releaseIndexUrl(launcherRepo: string, file: string): string {
  return `https://raw.githubusercontent.com/${launcherRepo}/${RELEASE_INDEX_BRANCH}/${file}`
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

function json(data: unknown): unknown {
  if (typeof data !== 'string') return data
  try {
    return JSON.parse(data)
  } catch {
    return null
  }
}

function validRelease(r: unknown): r is IndexRelease {
  return (
    isObj(r) &&
    typeof r.id === 'number' &&
    typeof r.tag_name === 'string' &&
    typeof r.created_at === 'string' &&
    typeof r.html_url === 'string' &&
    typeof r.prerelease === 'boolean' &&
    r.draft === false &&
    (r.body === null || typeof r.body === 'string') &&
    Array.isArray(r.assets) &&
    r.assets.every((a) => isObj(a) && typeof a.id === 'number' && typeof a.name === 'string' && typeof a.size === 'number' && typeof a.browser_download_url === 'string')
  )
}

/**
 * Lee un índice (el texto o el JSON ya leído). Si no tiene la forma que se espera (otro formato, un fichero roto o
 * cortado), nada: el launcher pregunta a la API. Un repositorio con algo raro se deja fuera, y a ese se le pregunta
 * a él.
 */
export function parseReleaseIndex(data: unknown): ReleaseIndex | null {
  const j = json(data)
  if (!isObj(j) || j.format !== RELEASE_INDEX_FORMAT || typeof j.revision !== 'string' || !j.revision || !isObj(j.repos)) return null
  const repos: Record<string, IndexedRepo> = {}
  for (const [key, v] of Object.entries(j.repos)) {
    if (!isObj(v) || typeof v.repo !== 'string' || v.repo.toLowerCase() !== key || !Array.isArray(v.releases)) continue
    if (!v.releases.every(validRelease)) continue
    repos[key] = {
      repo: v.repo,
      releases: v.releases,
      ...(typeof v.latestTag === 'string' ? { latestTag: v.latestTag } : {}),
      ...(v.complete === true ? { complete: true } : {})
    }
  }
  return { format: RELEASE_INDEX_FORMAT, revision: j.revision, repos }
}

export function parseReleaseStatus(data: unknown): ReleaseStatus | null {
  const j = json(data)
  if (!isObj(j) || j.format !== RELEASE_INDEX_FORMAT || typeof j.generatedAt !== 'string' || !isObj(j.revisions)) return null
  if (Number.isNaN(Date.parse(j.generatedAt))) return null
  const revisions: Record<string, string> = {}
  for (const [file, rev] of Object.entries(j.revisions)) if (typeof rev === 'string' && rev) revisions[file] = rev
  return { format: RELEASE_INDEX_FORMAT, generatedAt: j.generatedAt, revisions }
}

/** ¿Se generó hace menos de un día (`RELEASE_INDEX_MAX_AGE`)? Uno del futuro (un reloj mal puesto) tampoco vale. */
export function generatedFresh(generatedAt: string, now = Date.now()): boolean {
  const at = Date.parse(generatedAt)
  return at <= now + 10 * 60_000 && now - at <= RELEASE_INDEX_MAX_AGE
}

/** Las releases de un repositorio de GitHub, si el índice lo trae (sin distinguir mayúsculas). */
export function indexedRepo(index: ReleaseIndex | null | undefined, repo: string): IndexedRepo | undefined {
  return index?.repos[repo.trim().toLowerCase()]
}

/**
 * Las `count` más nuevas, como las daría `/releases?per_page=<count>`. Si el índice tiene menos y el repositorio
 * tiene más, nada: hay que preguntar a la API.
 */
export function indexedReleases(index: ReleaseIndex | null | undefined, repo: string, count: number): IndexRelease[] | undefined {
  const hit = indexedRepo(index, repo)
  if (!hit || (hit.releases.length < count && !hit.complete)) return undefined
  return hit.releases.slice(0, count)
}

/** Una release por su etiqueta, si el índice la trae. */
export function indexedTag(index: ReleaseIndex | null | undefined, repo: string, tag: string): IndexRelease | undefined {
  return indexedRepo(index, repo)?.releases.find((r) => r.tag_name === tag)
}

/** La que GitHub da como última (`/releases/latest`), si el índice la sabe. */
export function indexedLatest(index: ReleaseIndex | null | undefined, repo: string): IndexRelease | undefined {
  const hit = indexedRepo(index, repo)
  return hit?.latestTag ? hit.releases.find((r) => r.tag_name === hit.latestTag) : undefined
}
