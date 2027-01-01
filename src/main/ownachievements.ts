import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type {
  Achievement,
  AchievementMatch,
  AchievementMedals,
  AchievementProgress,
  AchievementRows,
  AchievementsView,
  AchievementTiers,
  LauncherAchievement
} from '@shared/types'
import { aocList, expandTiers, parseList, totkList, withTexts, type ListItem } from './ownlists'
import { readProgress, type Progress } from './ownprogress'
import { bestOf, readSaves } from './savefacts'
import { readJson, sha1, writeJson } from './util'
import { readXexAchievements, XdbfError } from './xdbf'

/**
 * Los logros de un juego que no dependen de ningún mod: los que guarda el propio juego y los que pone el launcher
 * leyendo tu partida. Solo se leen: el launcher nunca escribe nada ahí.
 *
 * - Lo conseguido: en el fichero que escribe el juego (ownprogress.ts) o en la partida (savefacts.ts). Lo que no está en
 *   la lista no cuenta, como en el juego.
 * - La lista (nombres, descripciones, puntos y grupos):
 *   - casi ningún juego la escribe en ningún sitio: va en su código, que es público. Se baja de su repositorio, de la
 *     etiqueta de la versión instalada, y se queda en la caché del launcher (ownlists.ts). En el catálogo solo va dónde
 *     está: los textos son del proyecto, con su licencia;
 *   - la de un juego de Xbox 360 va en la copia del jugador (xdbf.ts);
 *   - la de los logros del launcher, en el catálogo: esos textos sí son nuestros.
 * - Los iconos, si el jugador los tiene: `<número>.png` en la carpeta que diga el catálogo, o los de su copia.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

const MAX_SOURCE = 4 * 1024 * 1024
const MAX_ICON = 4 * 1024 * 1024
/** Tras no poder bajar la lista, la biblioteca no lo vuelve a intentar hasta pasado este rato (la pestaña, siempre). */
const RETRY_AFTER = 10 * 60_000
/** Lo que se espera a la lista, con todos sus ficheros. */
const FETCH_TIMEOUT = 20_000
/** El formato de la lista guardada: si cambia, se vuelve a leer. */
const CACHE_FORMAT = 2

/* ------------------------- la lista del código ------------------------- */

/** Una lista que está en el código del juego. */
export interface CodeList {
  /** De qué etiquetas o commits, por orden. */
  refs: string[]
  list: AchievementRows | AchievementMatch | AchievementTiers | AchievementMedals
  texts?: AchievementRows | AchievementMatch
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
export async function fetchList(src: CodeList, fetchText: FetchText, signal = AbortSignal.timeout(FETCH_TIMEOUT)): Promise<{ items: ListItem[] | null; whole: boolean }> {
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
  const listAt = async (ref: string): Promise<ListItem[] | null> => {
    const source = await read(ref, src.list.file)
    if (source === null) return null
    if (!('reader' in src.list)) return parseList(source, src.list)
    const texts = await read(ref, src.list.texts)
    if (texts === null) return null
    if (src.list.reader === 'totk') return totkList(source, texts)
    const [looks, ids] = [await read(ref, src.list.looks), await read(ref, src.list.ids)]
    return looks === null || ids === null ? null : aocList(source, looks, ids, texts)
  }
  let base: ListItem[] | null = null
  for (const ref of src.refs) {
    const list = await listAt(ref)
    if (!list) continue
    if (base && base.map((a) => a.id).join() !== list.map((a) => a.id).join()) continue
    if (!src.texts) return { items: list, whole }
    const texts = await read(ref, src.texts.file)
    const translated = texts === null ? null : withTexts(base ?? list, texts, src.texts)
    if (translated) return { items: translated, whole }
    base ??= list
  }
  return { items: base, whole }
}

/* ------------------------------ su caché ------------------------------ */

interface CachedList extends CodeList {
  /** Dónde guarda el launcher la lista ya leída. */
  cache: string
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

const listKey = (src: CodeList): string => sha1(JSON.stringify([CACHE_FORMAT, src.refs, src.list, src.texts ?? null]))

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
function download(src: CachedList, fetchText: FetchText): Promise<ListItem[] | null> {
  const key = listKey(src)
  const id = `${src.cache}|${key}`
  let job = loading.get(id)
  if (!job) {
    job = (async () => {
      const { items, whole } = await fetchList(src, fetchText)
      if (items && whole) failedAt.delete(id)
      else failedAt.set(id, Date.now())
      if (!items) return null
      // A medias (sin los textos en español, por ejemplo) solo vale si no había otra mejor.
      const before = whole ? undefined : await savedList(src.cache)
      if (before) return before.items
      const list: SavedList = { key: whole ? key : '', items }
      saved.set(src.cache, list)
      await writeJson(src.cache, list).catch(() => undefined)
      return items
    })().finally(() => loading.delete(id))
    loading.set(id, job)
  }
  return job
}

/** La lista del código. Con `peek` no espera a internet: si falta o es de otra versión, la baja mientras tanto. */
async function codeList(src: CachedList, fetchText: FetchText, peek?: Peek): Promise<ListItem[] | null> {
  const have = await savedList(src.cache)
  const key = listKey(src)
  // La de otra versión vale mientras no llegue la suya.
  if (have?.key === key) return have.items
  if (!peek) return (await download(src, fetchText)) ?? have?.items ?? null
  if (Date.now() - (failedAt.get(`${src.cache}|${key}`) ?? 0) > RETRY_AFTER) {
    void download(src, fetchText).then((list) => list && peek.ready?.(), () => undefined)
  }
  return have?.items ?? null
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
export interface OwnSet {
  /** Distingue sus logros de los de otra lista. */
  id?: string
  /** El nombre del juego. */
  label?: string
  /** Lo conseguido: las rutas enteras de sus ficheros (con «*», si es la partida) y cómo se leen. */
  unlocked: Omit<AchievementProgress, 'file'> & { files: string[] }
  /** La carpeta de los iconos. */
  icons?: string
  /** Cómo se llama cada grupo en español. */
  groups?: Record<string, string>
  /** Los que no se enseñan hasta conseguir uno de ellos: ids, o tramos («10-25»). */
  hidden?: string[]
  /** La lista: en el código del juego, en un ejecutable de Xbox 360 o la del launcher. */
  source: (CachedList & { goals?: string }) | { xex: string } | { items: LauncherAchievement[] }
}

export interface OwnOptions {
  sets: OwnSet[]
  fetchText: FetchText
  /** De dónde salen, para la ficha. */
  source: string
  /** Lo que conviene saber de ellos. */
  note?: string
  /** Cada logro dice de qué juego es: el proyecto trae varios. */
  labels?: boolean
  /** Los que ya se consiguieron alguna vez, aunque la partida de ahora no los tenga. */
  earned?: ReadonlySet<string>
  icons?: IconConverter
}

/** Para la biblioteca: sin iconos y sin esperar a internet. Si la lista llega luego, avisa con `ready`. */
export interface Peek {
  ready?: () => void
}

const NO_LIST =
  'La lista de logros se baja del repositorio del juego, y ahora no se ha podido leer. Comprueba tu conexión a internet y vuelve a probar: lo que llevas está a salvo.'
const NO_COPY = 'La lista de logros sale de tu copia del juego: aparecerá aquí cuando lo prepares.'

interface SetList {
  list: ListItem[] | null
  icons?: Map<number, string>
  /** Por qué falta la lista. */
  notice?: string
}

async function listOf(set: OwnSet, opts: OwnOptions, peek?: Peek): Promise<SetList> {
  const convert = opts.icons ?? plainIcon
  const src = set.source
  if ('items' in src) return { list: src.items.map((a, i) => ({ ...a, number: i + 1 })) }
  if ('xex' in src) {
    try {
      const all = await readXexAchievements(src.xex)
      if (!all) return { list: null, notice: NO_COPY }
      const icons = new Map<number, string>()
      if (!peek) {
        for (const a of all) {
          const url = a.icon && a.icon.length <= MAX_ICON ? convert(a.icon) : undefined
          if (url) icons.set(a.id, url)
        }
      }
      return { list: all.map(({ icon: _icon, id, ...a }) => ({ ...a, id: String(id), number: id })), icons }
    } catch (err) {
      const why = err instanceof XdbfError ? err.message : ((err as NodeJS.ErrnoException).code ?? 'no se puede leer')
      return { list: null, notice: `La lista de logros sale de tu copia del juego, y no se ha podido leer (${why}).` }
    }
  }
  const list = await codeList(src, opts.fetchText, peek)
  if (!list) return { list: null, notice: NO_LIST }
  const goals = src.goals ? await readFile(src.goals, 'utf8').catch(() => undefined) : undefined
  return { list: expandTiers(list, goals), icons: set.icons && !peek ? await readIcons(set.icons, convert) : undefined }
}

/** Los de una lista que aún no se enseñan. En cuanto consigues uno de ellos, ninguno. */
function hiddenOf(list: ListItem[], spec: string[] | undefined, got: (id: string) => boolean): Set<string> {
  const ranges = (spec ?? []).map((s) => /^(\d+)-(\d+)$/.exec(s) ?? s)
  const ids = list.map((a) => a.id).filter((id) => ranges.some((r) => (typeof r === 'string' ? r === id : Number(id) >= Number(r[1]) && Number(id) <= Number(r[2]))))
  return new Set(ids.some(got) ? [] : ids)
}

/** Lo que llevas de una lista. Los del launcher, según lo que diga tu partida. */
async function progressOf(set: OwnSet): Promise<{ got: Progress; goals?: Map<string, number>; mtimeMs?: number }> {
  if (!('items' in set.source)) return readProgress(set.unlocked.files[0], set.unlocked)
  const { facts, mtimeMs } = await readSaves(set.unlocked.files, set.unlocked.reader ?? '')
  const got: Progress = new Map()
  const goals = new Map<string, number>()
  for (const a of set.source.items) {
    const best = bestOf(facts, a.need, a.at)
    got.set(a.id, { done: best.done, at: best.at, progress: best.progress })
    goals.set(a.id, best.goal)
  }
  return { got, goals, mtimeMs }
}

/** Los logros del juego: su lista con lo que llevas. Sin la lista, cuántos llevas y por qué falta. */
export async function readOwnAchievements(opts: OwnOptions, peek?: Peek): Promise<AchievementsView> {
  const items: Achievement[] = []
  let unlocked = 0
  let updated = 0
  let notice: string | undefined
  for (const [i, set] of opts.sets.entries()) {
    const { got, goals, mtimeMs } = await progressOf(set)
    updated = Math.max(updated, mtimeMs ?? 0)
    const have = await listOf(set, opts, peek)
    if (!have.list) {
      notice ??= have.notice
      unlocked += [...got.values()].filter((g) => g.done).length
      continue
    }
    const prefix = set.id ? `${set.id}:` : i ? `${i}:` : ''
    const hidden = hiddenOf(have.list, set.hidden, (id) => !!got.get(id)?.done || !!opts.earned?.has(prefix + id))
    for (const a of have.list) {
      const mine = got.get(a.id)
      const done = !!mine?.done
      const goal = goals?.get(a.id) ?? a.goal
      const masked = hidden.has(a.id)
      if (done) unlocked++
      items.push({
        id: prefix + a.id,
        name: masked ? 'Logro oculto' : a.name,
        description: masked ? 'El juego lo enseña más adelante.' : done ? a.detail : (a.locked ?? a.detail),
        unlocked: done,
        unlockedAt: done ? mine?.at : undefined,
        progress: goal !== undefined && mine?.progress !== undefined ? Math.min(mine.progress, goal) : undefined,
        total: goal,
        points: a.points,
        group: a.group === undefined ? undefined : (set.groups?.[a.group] ?? a.group),
        game: opts.labels ? set.label : undefined,
        icon: have.icons?.get(a.number)
      })
    }
  }
  return {
    source: opts.source,
    kind: opts.sets.every((s) => 'items' in s.source) ? 'save' : 'own',
    note: opts.note,
    notice,
    profiles: [],
    updatedAt: updated ? new Date(updated).toISOString() : undefined,
    unlocked,
    total: items.length,
    items
  }
}
