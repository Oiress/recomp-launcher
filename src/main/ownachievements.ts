import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { Achievement, AchievementRows, AchievementsView } from '@shared/types'
import { readJson, sha1, writeJson } from './util'

/**
 * Logros que el propio juego guarda en un fichero de texto (hoy, los de Phantom Hourglass en Phantom Tracks). Solo se
 * leen: el launcher nunca escribe nada ahí.
 *
 * - Lo conseguido: una línea «<id>=<segundos desde 1970>» por logro. Las que empiezan por «#» son comentarios. Un id
 *   que no está en la lista no cuenta, como en el juego.
 * - La lista (nombres, descripciones, puntos y grupos) no la escribe el juego en ningún sitio: va en su código, que es
 *   público. Se baja de su repositorio, de la etiqueta de la versión instalada, y se queda en la caché del launcher. En
 *   el catálogo solo va dónde está: los textos son del proyecto, con su licencia.
 * - Los iconos, si el jugador los tiene: `<número>.png` en la carpeta que diga el catálogo.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

const MAX_SOURCE = 4 * 1024 * 1024
const MAX_UNLOCKED = 1024 * 1024
const MAX_ICON = 4 * 1024 * 1024
const MAX_ITEMS = 2000
/** Tras no poder bajar la lista, la biblioteca no lo vuelve a intentar hasta pasado este rato (la pestaña, siempre). */
const RETRY_AFTER = 10 * 60_000
/** Lo que se espera a la lista, con todos sus ficheros. */
const FETCH_TIMEOUT = 20_000
/** El formato de la lista guardada: si cambia, se vuelve a leer. */
const CACHE_FORMAT = 1

/* ------------------------------- filas en C ------------------------------- */

interface Value {
  kind: 'text' | 'number' | 'name'
  text: string
}

/** El texto de un literal de C, sin las comillas. `\xNN` y `\NNN` son bytes de UTF-8. */
function cText(raw: string): string {
  const bytes = (s: string): string => Buffer.from(s, 'utf8').toString('latin1')
  const simple: Record<string, string> = { n: '\n', t: '\t', r: '\r' }
  const out = bytes(raw).replace(
    /\\(?:x([0-9a-fA-F]{1,2})|u([0-9a-fA-F]{4})|U([0-9a-fA-F]{8})|([0-7]{1,3})|([\s\S]))/g,
    (_m, hex?: string, u4?: string, u8?: string, oct?: string, one?: string) => {
      if (hex) return String.fromCharCode(parseInt(hex, 16))
      if (oct) return String.fromCharCode(parseInt(oct, 8) & 0xff)
      const code = u4 ?? u8
      if (code) return parseInt(code, 16) <= 0x10ffff ? bytes(String.fromCodePoint(parseInt(code, 16))) : ''
      return simple[one ?? ''] ?? one ?? ''
    }
  )
  return Buffer.from(out, 'latin1').toString('utf8')
}

/**
 * Las filas `{1, "id", "Nombre", C::Story, 0}` de un fichero de C o C++: lo que va entre llaves con solo textos,
 * números y nombres, separados por comas. Lo demás (el código, las llaves con otras dentro) no cuenta.
 */
export function cRows(source: string): Value[][] {
  const token =
    /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(?<text>"(?:[^"\\\n]|\\[\s\S])*")|'(?:[^'\\\n]|\\.)+'|(?<number>[-+]?\d[\w.']*)|(?<name>[A-Za-z_]\w*(?:::[A-Za-z_]\w*)*)|(?<mark>[\s\S])/g
  const rows: Value[][] = []
  let row: Value[] | null = null
  /** Lo último de la fila: el principio o una coma (toca un valor), un valor, o un texto (el siguiente se le une). */
  let last: 'comma' | 'value' | 'text' = 'comma'
  for (const m of source.matchAll(token)) {
    const { text, number, name, mark } = m.groups ?? {}
    if (text === undefined && number === undefined && name === undefined && mark === undefined) {
      // Espacios y comentarios no cuentan; un carácter ('a') no es de una fila de logros.
      if (m[0].startsWith("'")) row = null
      continue
    }
    if (mark === '{') {
      row = []
      last = 'comma'
      continue
    }
    if (!row) continue
    if (mark === '}') {
      if (row.length) rows.push(row)
      row = null
    } else if (mark === ',') {
      if (last === 'comma') row = null
      else last = 'comma'
    } else if (mark !== undefined) {
      row = null
    } else if (text !== undefined && last === 'text') {
      // "dos " "trozos": en C son un solo texto.
      row[row.length - 1].text += cText(text.slice(1, -1))
    } else if (last !== 'comma') {
      row = null
    } else {
      row.push(text !== undefined ? { kind: 'text', text: cText(text.slice(1, -1)) } : { kind: number !== undefined ? 'number' : 'name', text: number ?? name ?? '' })
      last = text !== undefined ? 'text' : 'value'
    }
  }
  return rows
}

/* ------------------------------- la lista ------------------------------- */

interface ListItem {
  /** Como lo cuenta el juego, desde 1: es el nombre de su icono. */
  number: number
  id: string
  name: string
  detail: string
  points?: number
  /** Su grupo, con el nombre que le da el código («Story»). */
  group?: string
}

type RowData = Partial<Omit<ListItem, 'number' | 'points'>> & { number?: number; points?: number }

/** Las filas de `source` que casan con `fields`: tantos valores como dice, y cada uno de su tipo. */
function rowsOf(source: string, fields: AchievementRows['fields']): RowData[] {
  const out: RowData[] = []
  for (const row of cRows(source)) {
    if (row.length !== fields.length) continue
    const data: RowData = {}
    const fits = fields.every((f, i) => {
      const v = row[i]
      if (f === '-') return true
      if (f === 'number' || f === 'points') {
        if (v.kind !== 'number' || !/^\d{1,9}$/.test(v.text)) return false
        data[f] = Number(v.text)
        return true
      }
      if (f === 'group') {
        if (v.kind === 'number') return false
        data.group = v.text.split('::').pop()
        return true
      }
      if (v.kind !== 'text') return false
      data[f] = v.text
      return true
    })
    if (fits) out.push(data)
  }
  return out
}

/** La lista de logros de un fichero del código, o null si ya no tiene la forma que dice el catálogo. */
export function parseList(source: string, fields: AchievementRows['fields']): ListItem[] | null {
  const rows = rowsOf(source, fields)
  if (!rows.length || rows.length > MAX_ITEMS) return null
  const ids = new Set<string>()
  const numbers = new Set<number>()
  const out: ListItem[] = []
  for (const [i, r] of rows.entries()) {
    const number = r.number ?? i + 1
    if (!r.id || ids.has(r.id) || numbers.has(number)) return null
    ids.add(r.id)
    numbers.add(number)
    out.push({ number, id: r.id, name: r.name || r.id, detail: r.detail ?? '', points: r.points, group: r.group })
  }
  return out
}

/** La lista con otros textos (los de su traducción), que van en el mismo orden. Null si no hay uno por logro. */
export function withTexts(list: ListItem[], source: string, fields: AchievementRows['fields']): ListItem[] | null {
  const rows = rowsOf(source, fields)
  if (rows.length !== list.length) return null
  return list.map((a, i) => ({ ...a, name: rows[i].name || a.name, detail: rows[i].detail || a.detail }))
}

/**
 * Un fichero del repositorio del juego en una etiqueta o un commit. Null si ahí no está; si no se ha podido leer (sin
 * conexión, el servidor falla), lanza un error.
 */
export type FetchText = (ref: string, file: string, signal: AbortSignal) => Promise<string | null>

/**
 * La lista, de la primera de `refs` que la tenga. Si en esa no están los textos traducidos, valen los de otra con los
 * mismos logros; si no los tiene ninguna, se queda con los del código. `whole` es false si algo no se ha podido leer:
 * la lista vale, pero hay que volver a pedirla.
 */
export async function fetchList(src: ListSource, fetchText: FetchText, signal = AbortSignal.timeout(FETCH_TIMEOUT)): Promise<{ items: ListItem[] | null; whole: boolean }> {
  let whole = true
  const read = async (ref: string, file: string): Promise<string | null> => {
    try {
      signal.throwIfAborted()
      const text = await fetchText(ref, file, signal)
      return text !== null && text.length <= MAX_SOURCE ? text : null
    } catch {
      whole = false
      return null
    }
  }
  let base: ListItem[] | null = null
  for (const ref of src.refs) {
    const source = await read(ref, src.list.file)
    const list = source === null ? null : parseList(source, src.list.fields)
    if (!list) continue
    if (base && base.map((a) => a.id).join() !== list.map((a) => a.id).join()) continue
    if (!src.texts) return { items: list, whole }
    const texts = await read(ref, src.texts.file)
    const translated = texts === null ? null : withTexts(base ?? list, texts, src.texts.fields)
    if (translated) return { items: translated, whole }
    base ??= list
  }
  return { items: base, whole }
}

/* ------------------------------ su caché ------------------------------ */

export interface ListSource {
  /** De qué etiquetas o commits, por orden. */
  refs: string[]
  list: AchievementRows
  texts?: AchievementRows
}

interface SavedList {
  /** De dónde salió: si el juego se actualiza o el catálogo cambia, se vuelve a bajar. Vacío: está a medias. */
  key: string
  items: ListItem[]
}

const saved = new Map<string, SavedList>()
const loading = new Map<string, Promise<ListItem[] | null>>()
const failedAt = new Map<string, number>()

/** Para las pruebas: olvida lo que hay en memoria (no lo del disco). */
export function clearOwnCaches(): void {
  saved.clear()
  loading.clear()
  failedAt.clear()
}

const listKey = (src: ListSource): string => sha1(JSON.stringify([CACHE_FORMAT, src.refs, src.list, src.texts ?? null]))

async function savedList(file: string): Promise<SavedList | undefined> {
  const hit = saved.get(file)
  if (hit) return hit
  const disk = await readJson<SavedList | null>(file, null)
  const fine = (a?: ListItem): boolean => typeof a?.id === 'string' && typeof a.name === 'string' && typeof a.detail === 'string' && typeof a.number === 'number'
  if (typeof disk?.key !== 'string' || !Array.isArray(disk.items) || !disk.items.length || !disk.items.every(fine)) return undefined
  saved.set(file, disk)
  return disk
}

/** Baja la lista y la guarda. Si ya se está bajando, es la misma descarga. */
function download(set: OwnSet, fetchText: FetchText): Promise<ListItem[] | null> {
  const key = listKey(set)
  const id = `${set.cache}|${key}`
  let job = loading.get(id)
  if (!job) {
    job = (async () => {
      const { items, whole } = await fetchList(set, fetchText)
      if (items && whole) failedAt.delete(id)
      else failedAt.set(id, Date.now())
      if (!items) return null
      // A medias (sin los textos en español, por ejemplo) solo vale si no había otra mejor.
      const before = whole ? undefined : await savedList(set.cache)
      if (before) return before.items
      const list: SavedList = { key: whole ? key : '', items }
      saved.set(set.cache, list)
      await writeJson(set.cache, list).catch(() => undefined)
      return items
    })().finally(() => loading.delete(id))
    loading.set(id, job)
  }
  return job
}

/* ------------------------------ lo conseguido ------------------------------ */

/** Los logros conseguidos y cuándo (ISO; sin fecha si no se entiende). */
export function parseUnlocked(content: string): Map<string, string | undefined> {
  const out = new Map<string, string | undefined>()
  for (const raw of content.replace(/^\uFEFF/, '').split('\n')) {
    const line = raw.trim()
    const eq = line.indexOf('=')
    if (line.startsWith('#') || eq <= 0) continue
    const seconds = Number(/^\d+/.exec(line.slice(eq + 1).trim())?.[0] ?? 0)
    // Hasta el año 9999.
    out.set(line.slice(0, eq).trim(), seconds > 0 && seconds < 253_402_300_800 ? new Date(seconds * 1000).toISOString() : undefined)
  }
  return out
}

async function readUnlocked(file: string): Promise<{ unlocked: Map<string, string | undefined>; mtimeMs?: number }> {
  try {
    const st = await stat(file)
    if (st.size > MAX_UNLOCKED) throw new Error('es demasiado grande')
    return { unlocked: parseUnlocked(await readFile(file, 'utf8')), mtimeMs: st.mtimeMs }
  } catch (err) {
    // Sin fichero: aún no has conseguido ninguno.
    const code = (err as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') return { unlocked: new Map() }
    throw new Error(`Tus logros no se pueden leer ahora mismo (${code ?? (err as Error).message}). No ha cambiado nada: vuelve a abrir esta pestaña en un momento.`)
  }
}

/* ------------------------------ los iconos ------------------------------ */

/** Convierte un icono en una data: URL. */
export type IconConverter = (png: Buffer) => string | undefined
const plainIcon: IconConverter = (png) => `data:image/png;base64,${png.toString('base64')}`

/** Los iconos que tenga el jugador, por número de logro: «7.png» o «07.png». */
async function readIcons(dir: string, convert: IconConverter): Promise<Map<number, string>> {
  const out = new Map<number, string>()
  const names = await readdir(dir).catch(() => [] as string[])
  for (const name of names) {
    const n = /^(\d{1,4})\.png$/i.exec(name)?.[1]
    if (!n || out.has(Number(n))) continue
    try {
      const file = join(dir, name)
      const st = await stat(file)
      if (!st.isFile() || st.size > MAX_ICON) continue
      const url = convert(await readFile(file))
      if (url) out.set(Number(n), url)
    } catch {
      // Un icono roto no estropea la lista.
    }
  }
  return out
}

/* ------------------------------ juntarlo ------------------------------ */

/** Los logros de un juego. Un proyecto con varios juegos puede tener una lista para cada uno. */
export interface OwnSet extends ListSource {
  /** El nombre del juego. */
  label?: string
  /** El fichero de lo conseguido. */
  unlocked: string
  /** La carpeta de los iconos. */
  icons?: string
  /** Cómo se llama cada grupo en español. */
  groups?: Record<string, string>
  /** Dónde guarda el launcher la lista ya leída. */
  cache: string
}

export interface OwnOptions {
  sets: OwnSet[]
  fetchText: FetchText
  /** De dónde salen, para la ficha. */
  source: string
  /** Lo que conviene saber de ellos. */
  note?: string
  icons?: IconConverter
}

/** Los logros del juego: su lista con lo que llevas. Sin la lista, cuántos llevas y por qué falta. */
export async function readOwnAchievements(opts: OwnOptions): Promise<AchievementsView> {
  const items: Achievement[] = []
  let unlockedCount = 0
  let updated = 0
  let missing = false
  for (const [i, set] of opts.sets.entries()) {
    const { unlocked, mtimeMs } = await readUnlocked(set.unlocked)
    updated = Math.max(updated, mtimeMs ?? 0)
    const have = await savedList(set.cache)
    // La de otra versión vale mientras no llegue la suya.
    const list = have?.key === listKey(set) ? have.items : ((await download(set, opts.fetchText)) ?? have?.items)
    if (!list) {
      missing = true
      unlockedCount += unlocked.size
      continue
    }
    const icons = set.icons ? await readIcons(set.icons, opts.icons ?? plainIcon) : undefined
    for (const a of list) {
      const got = unlocked.has(a.id)
      if (got) unlockedCount++
      items.push({
        id: opts.sets.length > 1 ? `${i}:${a.id}` : a.id,
        name: a.name,
        description: a.detail,
        unlocked: got,
        unlockedAt: got ? unlocked.get(a.id) : undefined,
        points: a.points,
        group: a.group === undefined ? undefined : (set.groups?.[a.group] ?? a.group),
        game: opts.sets.length > 1 ? set.label : undefined,
        icon: icons?.get(a.number)
      })
    }
  }
  return {
    source: opts.source,
    kind: 'own',
    note: opts.note,
    notice: missing
      ? 'La lista de logros se baja del repositorio del juego, y ahora no se ha podido leer. Comprueba tu conexión a internet y vuelve a probar: lo que llevas está a salvo.'
      : undefined,
    profiles: [],
    updatedAt: updated ? new Date(updated).toISOString() : undefined,
    unlocked: unlockedCount,
    total: items.length,
    items
  }
}

/**
 * Cuántos llevas, para la biblioteca. No espera a internet: si la lista falta o es de otra versión, la baja mientras
 * tanto y avisa con `ready` cuando la tiene.
 */
export async function ownSummary(opts: OwnOptions, ready?: () => void): Promise<{ unlocked: number; total: number }> {
  let unlockedCount = 0
  let total = 0
  for (const set of opts.sets) {
    const { unlocked } = await readUnlocked(set.unlocked)
    const have = await savedList(set.cache)
    const key = listKey(set)
    if (have?.key !== key && Date.now() - (failedAt.get(`${set.cache}|${key}`) ?? 0) > RETRY_AFTER) {
      void download(set, opts.fetchText).then((list) => list && ready?.(), () => undefined)
    }
    unlockedCount += have ? have.items.filter((a) => unlocked.has(a.id)).length : unlocked.size
    total += have?.items.length ?? 0
  }
  return { unlocked: unlockedCount, total }
}
