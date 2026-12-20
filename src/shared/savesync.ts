// Copias de partidas que entienden a la vez el launcher de PC y la app Android, para compartir la
// partida de un juego entre los dos (la nube del launcher, en el repositorio privado del jugador).
//
// Una copia es un zip con `meta.json` y una carpeta por entrada de las `saves` del juego de PC
// (`e0/`, `e1/`…), emparejadas por posición. Su huella sale de los ficheros: si en el PC y en el móvil
// están los mismos ficheros con el mismo contenido, la huella es la misma y se sabe que van a la par.
// Nada de aquí depende de Node ni del navegador.

/** Lo que dice `meta.json` de una copia. */
export interface SnapshotMeta {
  format: 1
  /** Id del juego en el catálogo de PC (también en las copias que sube el móvil). */
  gameId: string
  createdAt: string
  reason: string
  /** Nombre del PC o del móvil que la hizo. */
  device: string
  /** Versión del juego instalado. */
  version?: string
  fingerprint: string
  files: number
  bytes: number
  entries: { index: number; spec: string; kind: SaveKind }[]
  /** Desde dónde se hizo, si no es el PC. */
  platform?: 'android'
}

/**
 * Una entrada de `saves`: una carpeta (con todo lo de dentro), un fichero, o los ficheros de una
 * carpeta que casan con un patrón (`*.json`), sin entrar en sus subcarpetas.
 */
export type SaveKind = 'dir' | 'file' | 'glob'

/** Un fichero de una copia: su entrada, su ruta dentro de ella (con «/»), su tamaño y su SHA-256. */
export interface SaveFileHash {
  entry: number
  rel: string
  size: number
  sha256: string
}

/** Los ficheros más grandes no van en las copias. */
export const MAX_SAVE_FILE = 64 * 1024 * 1024

/** Las carpetas que se llaman así (cache, Cache…) nunca van en las copias. */
export function isCacheDir(name: string): boolean {
  return name.toLowerCase() === 'cache'
}

/** Orden de los ficheros en la huella: por entrada y luego por ruta, comparando como JavaScript. */
export function compareSaveFiles(a: { entry: number; rel: string }, b: { entry: number; rel: string }): number {
  return a.entry - b.entry || (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0)
}

/** Lo que se pasa por SHA-256 para la huella, con los ficheros ya ordenados. */
export function fingerprintLine(f: SaveFileHash): string {
  return `${f.entry}:${f.rel}:${f.size}:${f.sha256}\n`
}

/** Huella de unas partidas, con una función SHA-256 de texto (UTF-8) a hexadecimal. */
export async function fingerprintWith(files: SaveFileHash[], sha256Hex: (text: string) => string | Promise<string>): Promise<string> {
  if (!files.length) return 'empty'
  return sha256Hex([...files].sort(compareSaveFiles).map(fingerprintLine).join(''))
}

/** Un patrón con * y ? (el último trozo de una entrada `glob`), sin distinguir mayúsculas. */
export function wildcard(name: string): RegExp {
  const esc = name.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')
  return new RegExp(`^${esc}$`, 'i')
}

/**
 * Un patrón de `saves_exclude`. Sin «/» vale para cualquier carpeta o fichero con ese nombre
 * (`logs`, `*.tmp`); con «/», para esa ruta desde la carpeta de partidas (`dlc/*`).
 */
export function excludeRe(pattern: string): RegExp {
  const p = pattern.replace(/\\/g, '/').replace(/^(\.\/)+|^\/+|\/+$/g, '')
  const seg = (s: string): string => s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')
  if (!p.includes('/')) return new RegExp(`(^|/)${seg(p)}(/|$)`, 'i')
  return new RegExp(`^${p.split('/').map(seg).join('/')}(/|$)`, 'i')
}

/* ------------------------------ en la nube ------------------------------ */

/** Cada juego tiene en el repositorio de datos una release con este tag, y cada copia es uno de sus ficheros. */
export function savesTag(gameId: string): string {
  return `saves-${gameId}`
}

/**
 * Las copias de la nube que sobran si se guardan [keep]: las más viejas, pero nunca la última de cada
 * equipo. Así las copias seguidas del móvil no dejan al PC sin la suya (ni al revés). `device` es el del
 * nombre de la copia (parseSnapshotAsset), y la fecha, la de GitHub.
 */
export function pruneSnapshots<T extends { device: string; createdAt: string }>(list: T[], keep: number): T[] {
  const sorted = [...list].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
  const kept = new Set<T>(sorted.slice(0, Math.max(1, keep)))
  const devices = new Set<string>()
  for (const s of sorted) {
    const d = s.device.toLowerCase()
    if (devices.has(d)) continue
    devices.add(d)
    kept.add(s)
  }
  return sorted.filter((s) => !kept.has(s))
}

/** Fecha y hora locales para el nombre de una copia: 20261209-183005. */
export function stamp(date = new Date()): string {
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`
}

/** Un nombre que vale para un fichero («Pixel 8 Pro» → «Pixel-8-Pro»). */
export function safeName(text: string): string {
  return text.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'pc'
}

/** Nombre del fichero de una copia en la nube: juego, fecha, equipo y los 12 primeros de la huella. */
export function snapshotAssetName(gameId: string, createdAt: Date, device: string, fingerprint: string): string {
  return `${gameId}_${stamp(createdAt)}_${safeName(device)}_${fingerprint.slice(0, 12)}.zip`
}

/** Lo que sale del nombre de una copia de la nube (null si no es una). */
export function parseSnapshotAsset(name: string): { gameId: string; stamp: string; device: string; fingerprint: string } | null {
  const m = /^(.+)_(\d{8}-\d{6})_(.+)_([0-9a-f]{12})\.zip$/.exec(name)
  return m ? { gameId: m[1], stamp: m[2], device: m[3], fingerprint: m[4] } : null
}

/** Etiqueta de una copia en GitHub: fecha, equipo y versión («v1.2.0», que el PC lee). */
export function snapshotLabel(createdAt: Date, device: string, version?: string): string {
  return `${createdAt.toLocaleString('es-ES')} · ${device}${version ? ` · v${version}` : ''}`
}

/**
 * La versión que guarda la etiqueta de una copia: lo que va tras el último « · v». El nombre del equipo
 * también puede llevar una «v» («Navegador»), así que no vale la primera.
 */
export function labelVersion(label: string | null | undefined): string | undefined {
  return label?.match(/ · v([\w.+-]+)\s*$/)?.[1]
}

/**
 * Si una copia se hizo con otra versión del juego, las dos versiones (sin la «v»); si no, o si falta
 * alguna, null. Cuentan los tres primeros números: 9.3.1-android.4 es la 9.3.1. Sirve para avisar antes
 * de restaurarla: hay juegos que no abren las partidas de otra versión, o las apartan (las del
 * randomizer de Ship of Harkinian, o las de 2 Ship cuando cambie su formato).
 */
export function versionGap(snapshot: string | undefined, installed: string | undefined): { snapshot: string; installed: string } | null {
  if (!snapshot || !installed) return null
  const nums = (v: string): number[] => (v.match(/\d+/g) ?? []).slice(0, 3).map(Number)
  const a = nums(snapshot)
  const b = nums(installed)
  if (!a.length || !b.length) return null
  const bare = (v: string): string => v.replace(/^v(?=\d)/i, '')
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return { snapshot: bare(snapshot), installed: bare(installed) }
  return null
}

/** El aviso, en palabras. */
export function versionGapText(g: { snapshot: string; installed: string }): string {
  return `Esta partida es de la versión ${g.snapshot} y tú tienes la ${g.installed}. Hay juegos que no abren las partidas de otra versión.`
}

/**
 * Cómo van tus partidas frente a la nube.
 * - `local`: la huella de ahora; `files`: cuántos ficheros hay.
 * - `latest`: la copia más reciente de la nube (nombre y huella de 12).
 * - `synced`: lo que se apuntó la última vez que este equipo subió o bajó: la huella local de entonces
 *   y el nombre de la copia de la nube.
 * Si la última copia la subió otro equipo, se nota por el nombre aunque la huella no case del todo
 * (el móvil puede no tener todo lo que guarda el PC).
 */
export function compareWithCloud(
  local: { fingerprint: string; files: number },
  latest: { name: string; fingerprint: string } | undefined,
  synced: { fingerprint?: string; asset?: string } | undefined
): 'in-sync' | 'local-newer' | 'cloud-newer' | 'conflict' {
  if (!latest) return local.files ? 'local-newer' : 'in-sync'
  if (local.files && latest.fingerprint === local.fingerprint.slice(0, 12)) return 'in-sync'
  if (!local.files) return 'cloud-newer'
  const last = synced?.fingerprint
  const localChanged = !last || local.fingerprint !== last
  const cloudChanged = !last || (synced?.asset ? latest.name !== synced.asset : latest.fingerprint !== last.slice(0, 12))
  if (!localChanged && !cloudChanged) return 'in-sync'
  if (!localChanged && cloudChanged) return 'cloud-newer'
  if (localChanged && !cloudChanged) return 'local-newer'
  return 'conflict'
}
