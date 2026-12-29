// Qué se sube de cada juego del móvil: lo que comparte con el PC (crossSave) y el resto de lo que guarda
// (sus `saves`), cada parte en su release de tu repositorio privado. Sin Capacitor, para probarlo con Node.
import type { AndroidEntry, AndroidSaveMap } from '@shared/android'
import { excludeRe, wildcard, type SaveKind } from '@shared/savesync'

export function lastPart(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

export function folderOf(path: string): string {
  return path.slice(0, path.lastIndexOf('/'))
}

/** Una entrada de lo que se copia de un juego. */
export interface GroupEntry {
  /** Su número en la copia (e0/, e1/…): la posición en las `saves` del PC (si se comparte) o en las del móvil. */
  index: number
  /** «{storage}/…» o «{data}/…». En `glob` y `match`, el último trozo es el patrón. */
  path: string
  /**
   * Como en el PC (`dir`, `file`, `glob`), y además: `auto`, carpeta o fichero según lo que haya (las
   * `saves` del móvil no lo dicen), y `match`, lo de una carpeta que casa con el patrón, ficheros y
   * carpetas enteras (las partidas de cada juego aleatorio de Wind Waker HD).
   */
  kind: SaveKind | 'auto' | 'match'
  pcName?: string
  /** Lo que no va en la copia: `saves_exclude`, o lo que ya va en la copia compartida con el PC. */
  exclude: RegExp[]
}

/**
 * Lo que se sube de un juego, cada parte en su release del repositorio privado:
 * - `pc`: lo que comparte con el juego de PC (crossSave), en la del PC, «saves-<id del PC>»;
 * - `android`: el resto de sus `saves` del móvil, en «saves-android-<id>». Así no se pierde nada aunque
 *   el juego no esté en el PC. El launcher de PC no la mira.
 */
export interface SaveGroup {
  kind: 'pc' | 'android'
  /** Clave en `sync` y `synced`: el id del juego para la del PC (como siempre) y «<id>#android» para la otra. */
  key: string
  /** El id de sus copias (meta.json, nombre del fichero y release): el del juego de PC, o «android-<id>». */
  gameId: string
  title: string
  entries: GroupEntry[]
}

const hasWildcard = (s: string): boolean => /[*?]/.test(s)

/**
 * Si el launcher llega a esa ruta: el almacenamiento compartido («Acceso a todos los archivos») y la
 * carpeta del juego en Android/data (con el servicio de partidas). Sus datos privados ({internal}), no:
 * Android no deja a nadie más. Las que el catálogo deja a medias («<tu carpeta>») tampoco.
 */
export function reachable(path: string): boolean {
  if (!path.startsWith('{storage}/') && !path.startsWith('{data}/')) return false
  if (/[<>]/.test(path)) return false
  const parts = path.split('/')
  return !parts.slice(0, -1).some(hasWildcard) && !parts.some((p) => p === '..' || p === '.')
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** El patrón de un nombre («save-randomizer-*»), sin pasar de carpeta. */
export function segRe(name: string): RegExp {
  return new RegExp(`^${escapeRe(name).replace(/\\\*/g, '[^/]*').replace(/\\\?/g, '[^/]')}$`, 'i')
}

/** Si la entrada compartida `m` ya lleva todo lo de `path`. */
function covers(m: AndroidSaveMap, path: string): boolean {
  if (m.kind === 'dir') return path === m.path || path.startsWith(`${m.path}/`)
  if (m.kind === 'file') return path === m.path
  return !hasWildcard(path) && folderOf(path) === folderOf(m.path) && wildcard(lastPart(m.path)).test(lastPart(path))
}

/** Lo de la entrada compartida `m` que cae dentro de la carpeta `base`: no se copia dos veces. */
function sharedInside(m: AndroidSaveMap, base: string): RegExp | null {
  if (m.kind === 'glob') {
    const folder = folderOf(m.path)
    const name = segRe(lastPart(m.path)).source.slice(1, -1)
    if (folder === base) return new RegExp(`^${name}$`, 'i')
    if (!folder.startsWith(`${base}/`)) return null
    return new RegExp(`^${escapeRe(folder.slice(base.length + 1))}/${name}$`, 'i')
  }
  if (!m.path.startsWith(`${base}/`)) return null
  const rel = escapeRe(m.path.slice(base.length + 1))
  return new RegExp(m.kind === 'dir' ? `^${rel}(/|$)` : `^${rel}$`, 'i')
}

/** Las partes que se suben de un juego (ninguna si no dice dónde guarda o si nada está al alcance). */
export function groupsOf(e: AndroidEntry): SaveGroup[] {
  const out: SaveGroup[] = []
  const shared = (e.crossSave?.entries ?? []).filter((m) => reachable(m.path))
  if (e.crossSave && shared.length)
    out.push({
      kind: 'pc',
      key: e.id,
      gameId: e.crossSave.pc,
      title: e.name,
      entries: shared.map((m) => ({ index: m.index, path: m.path, kind: m.kind, pcName: m.pcName, exclude: (m.exclude ?? []).map(excludeRe) }))
    })
  const own: GroupEntry[] = []
  ;(e.saves ?? []).forEach((raw, i) => {
    const path = raw.replace(/\/+$/, '')
    if (!reachable(path) || shared.some((m) => covers(m, path))) return
    const glob = hasWildcard(lastPart(path))
    const base = glob ? folderOf(path) : path
    const exclude = shared.map((m) => sharedInside(m, base)).filter((r): r is RegExp => !!r)
    own.push({ index: i, path, kind: glob ? 'match' : 'auto', exclude })
  })
  if (own.length) out.push({ kind: 'android', key: `${e.id}#android`, gameId: `android-${e.id}`, title: `${e.name} (Android)`, entries: own })
  return out
}

/**
 * La parte del móvil como era antes de que el juego se compartiera con el PC, si entonces llevaba algo que
 * ahora va en la parte compartida (Wind Waker HD, su partida). Las copias de entonces siguen donde estaban,
 * con los mismos números, y lo traen.
 */
export function beforeSharing(e: AndroidEntry, g: SaveGroup): SaveGroup | undefined {
  if (g.kind !== 'android' || !e.crossSave) return undefined
  const all = groupsOf({ ...e, crossSave: undefined })[0]
  return all && all.entries.length > g.entries.length ? all : undefined
}

/** Esa parte de antes, si una copia que trae las entradas `indexes` es de entonces. */
export function oldPart(e: AndroidEntry, g: SaveGroup, indexes: number[]): SaveGroup | undefined {
  const before = beforeSharing(e, g)
  const has = (p: SaveGroup, i: number): boolean => p.entries.some((m) => m.index === i)
  return before && indexes.some((i) => has(before, i) && !has(g, i)) ? before : undefined
}

/** La parte que se comparte con el PC, si la hay. */
export function pcGroup(e: AndroidEntry): SaveGroup | undefined {
  return groupsOf(e).find((g) => g.kind === 'pc')
}

/** Si alguna parte está en Android/data (hace falta el servicio de partidas). */
export function needsPrivileged(e: AndroidEntry): boolean {
  return groupsOf(e).some((g) => g.entries.some((m) => m.path.startsWith('{data}/')))
}

/** Las `saves` del juego a las que el launcher no llega (sus datos privados). */
export function unreachableSaves(e: AndroidEntry): string[] {
  return (e.saves ?? []).filter((p) => !reachable(p.replace(/\/+$/, '')))
}
