import { open, readdir, stat, type FileHandle } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import type { Achievement, AchievementsView, TrophyGrade } from '@shared/types'

/**
 * Trofeos de PlayStation que guarda el propio juego con el almacén de trofeos de AnyPS5 (hoy, Astro Bot con
 * AstroHybrid). Solo se leen: el launcher nunca escribe nada ahí.
 *
 * - La lista, los textos y los iconos salen de la copia del jugador: `sce_sys/trophy2/trophy00.ucp`, un paquete UCP
 *   sin cifrar. Su cabecera ocupa 0x40 bytes, en big-endian: la magia 0xB228C60A, la versión (1), su tamaño (u64 en
 *   0x08), cuántos ficheros lleva (0x10) y dónde está su tabla (0x14). La tabla empieza 0x20 bytes más allá, con 0x40
 *   bytes por fichero: el nombre (0x20, ASCII), dónde empieza y cuánto ocupa (dos u64). Dentro van `tropconf.json`
 *   (los trofeos, su grado, si están ocultos y, en los progresivos, su estadística y su objetivo),
 *   `tropmeta_<idioma>.json` (nombres y descripciones) y `tropNNNN.png` (los iconos).
 * - Un paquete `.pkg` de PS5 no la guarda en su `sce_sys`, sino en sus metadatos: la cabecera CNT (big-endian, como en
 *   PS4), a la que apunta el u64 de 0x58 de la cabecera FIH. Su tabla tiene 32 bytes por entrada (id, dónde está su
 *   nombre, dos de banderas, dónde empieza y cuánto ocupa) y los nombres van en la entrada 0x200. Allí se busca
 *   «trophy2/trophy00.ucp». Si va cifrada (el bit alto de la primera bandera), no se puede leer.
 * - Lo conseguido, en `<carpeta>/<usuario>_<etiqueta>.txt`: líneas «<id del trofeo> <tick>», con el tick en
 *   microsegundos desde el 0001-01-01 UTC. Los progresivos miran `<usuario>_<etiqueta>.stats.txt` («<id de la
 *   estadística> <valor>»). Con varios usuarios, el de siempre (268435456) o, si no está, el último que se escribió.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

const UCP_MAGIC = 0xb228c60a
const FIH = Buffer.from('\x7fFIH', 'latin1')
const CNT = Buffer.from('\x7fCNT', 'latin1')
const MAX_PACKAGE = 256 * 1024 * 1024
const MAX_FILES = 4096
const MAX_JSON = 8 * 1024 * 1024
const MAX_ICON = 4 * 1024 * 1024
const MAX_TROPHIES = 1000
const MAX_PROGRESS = 1024 * 1024
const MAX_PKG_ENTRIES = 10_000
const MAX_PKG_NAMES = 1024 * 1024
/** El usuario de siempre de AnyPS5 (0x10000000). */
export const DEFAULT_USER = '268435456'
/** Microsegundos del 0001-01-01 al 1970-01-01, y al final del año 9999 (el último día que admite AstroHybrid). */
const TICK_EPOCH = 62_135_596_800_000_000n
const MAX_TICK = 315_537_897_599_999_999n
/** Los textos que se buscan primero: en español, como el launcher, y si no, en inglés. */
export const TROPHY_LANGUAGES = ['es-ES', 'es-419', 'en-US', 'en-GB']
/** Lo que se enseña de un trofeo oculto que aún no tienes, como hace AstroHybrid. */
export const HIDDEN_NAME = 'Trofeo oculto'
export const HIDDEN_DETAIL = 'Consíguelo para descubrirlo.'

const GRADES: Record<string, TrophyGrade> = { P: 'platinum', G: 'gold', S: 'silver', B: 'bronze' }

/** Un trozo de un fichero: el paquete UCP entero o, en un `.pkg`, la entrada de sus metadatos. */
export interface ByteRange {
  file: string
  offset: number
  size: number
  /** Para las cachés: si cambia, se vuelve a leer. */
  mtimeMs: number
}

interface TrophyDef {
  id: number
  grade?: TrophyGrade
  hidden: boolean
  /** Progresivo: su estadística y el valor que hay que alcanzar. */
  statId?: bigint
  target?: bigint
  name: string
  detail: string
}

export interface TrophyList {
  from: ByteRange
  /** El nombre del juego en esa lista. */
  title: string
  language: string
  trophies: TrophyDef[]
  /** Los iconos ya convertidos, por id (solo si se pidieron). */
  icons?: Map<number, string>
}

class UcpError extends Error {}

async function readAt(fh: FileHandle, offset: number, length: number): Promise<Buffer> {
  const buf = Buffer.alloc(length)
  let done = 0
  while (done < length) {
    const { bytesRead } = await fh.read(buf, done, length - done, offset + done)
    if (!bytesRead) throw new UcpError('se acaba antes de tiempo')
    done += bytesRead
  }
  return buf
}

/* ------------------------------- paquete UCP ------------------------------- */

interface UcpFile {
  offset: number
  length: number
}

/** La tabla de un paquete UCP: nombre de cada fichero y dónde está (desde el principio del paquete). */
export async function ucpEntries(fh: FileHandle, at: Pick<ByteRange, 'offset' | 'size'>): Promise<Map<string, UcpFile>> {
  if (at.size < 0x40) throw new UcpError('es demasiado pequeño')
  if (at.size > MAX_PACKAGE) throw new UcpError('es demasiado grande')
  const head = await readAt(fh, at.offset, 0x40)
  if (head.readUInt32BE(0) !== UCP_MAGIC) throw new UcpError('no es un paquete de trofeos (UCP)')
  if (head.readUInt32BE(4) !== 1) throw new UcpError('es de una versión que el launcher no conoce')
  const size = head.readBigUInt64BE(8)
  const count = head.readUInt32BE(0x10)
  const toc = head.readUInt32BE(0x14)
  if (size < 0x40n || size > BigInt(at.size)) throw new UcpError('su tamaño no cuadra')
  if (count > MAX_FILES) throw new UcpError('dice que lleva demasiados ficheros')
  const total = Number(size)
  if (toc > total || 0x20 + count * 0x40 > total - toc) throw new UcpError('su tabla se sale del paquete')
  const table = await readAt(fh, at.offset + toc + 0x20, count * 0x40)
  const out = new Map<string, UcpFile>()
  for (let i = 0; i < count; i++) {
    const p = i * 0x40
    let n = 0
    while (n < 0x20 && table[p + n] !== 0) n++
    const name = table.toString('latin1', p, p + n)
    const off = table.readBigUInt64BE(p + 0x20)
    const len = table.readBigUInt64BE(p + 0x28)
    if (off > size || len > size - off) throw new UcpError(`${name || 'un fichero'} se sale del paquete`)
    if (!out.has(name)) out.set(name, { offset: Number(off), length: Number(len) })
  }
  return out
}

/** Un número sin signo de un JSON: un número entero o un texto con cifras (los grandes llegan como texto). */
function unsigned(v: unknown): bigint | undefined {
  if (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0) return BigInt(v)
  if (typeof v === 'string' && /^\d+$/.test(v)) return BigInt(v)
  return undefined
}

function smallId(v: unknown): number | undefined {
  const n = unsigned(v)
  return n !== undefined && n <= 0x7fffffffn ? Number(n) : undefined
}

const obj = (v: unknown): Record<string, unknown> | undefined => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined)
const text = (v: unknown): string => (typeof v === 'string' ? v : '')

/** JSON.parse que deja como texto los enteros que no caben en un número de JS (ids de 64 bits). */
function parseJson(buf: Buffer): unknown {
  const reviver = (_k: string, v: unknown, ctx?: { source?: string }): unknown =>
    typeof v === 'number' && !Number.isSafeInteger(v) && ctx?.source && /^\d+$/.test(ctx.source) ? ctx.source : v
  return JSON.parse(buf.toString('utf8').replace(/^\uFEFF/, ''), reviver as (k: string, v: unknown) => unknown)
}

async function ucpJson(fh: FileHandle, at: ByteRange, files: Map<string, UcpFile>, name: string): Promise<unknown> {
  const f = files.get(name)
  if (!f) throw new UcpError(`no trae ${name}`)
  if (f.length > MAX_JSON) throw new UcpError(`${name} es demasiado grande`)
  try {
    return parseJson(await readAt(fh, at.offset + f.offset, f.length))
  } catch (err) {
    if (err instanceof UcpError) throw err
    throw new UcpError(`${name} no es un JSON válido`)
  }
}

/** Convierte un icono en una data: URL. Por defecto, el PNG tal cual. */
export type IconConverter = (png: Buffer) => string | undefined
const plainIcon: IconConverter = (png) => (png.length <= 1024 * 1024 ? `data:image/png;base64,${png.toString('base64')}` : undefined)

/** Lee la lista de un paquete UCP: los trofeos, sus textos (en el primer idioma de `languages` que traiga) y, si se piden, sus iconos. */
export async function readTrophyList(at: ByteRange, languages: string[] = TROPHY_LANGUAGES, icons?: IconConverter): Promise<TrophyList> {
  const fh = await open(at.file, 'r')
  try {
    const files = await ucpEntries(fh, at)
    const conf = obj(await ucpJson(fh, at, files, 'tropconf.json'))
    const list = conf?.trophies
    if (!Array.isArray(list)) throw new UcpError('tropconf.json no trae la lista de trofeos')
    if (list.length > MAX_TROPHIES) throw new UcpError('tropconf.json trae demasiados trofeos')
    const trophies: TrophyDef[] = []
    const seen = new Set<number>()
    for (const item of list) {
      const t = obj(item)
      const id = smallId(t?.id)
      if (!t || id === undefined || seen.has(id)) throw new UcpError('tropconf.json tiene un trofeo sin un id propio')
      seen.add(id)
      const cond = obj(t.unlockCondition)
      const grade = GRADES[text(t.grade)]
      const progressive = cond?.progressive === true && grade !== 'platinum'
      trophies.push({
        id,
        grade,
        hidden: t.hidden === true,
        statId: progressive ? unsigned(cond?.udsStatId) : undefined,
        target: progressive ? unsigned(cond?.targetValue) : undefined,
        name: '',
        detail: ''
      })
    }
    const metas = [...files.keys()].filter((n) => /^tropmeta_.+\.json$/.test(n)).sort()
    const language =
      [...languages, 'en-US', text(conf?.defaultLanguage)].find((l) => l && files.has(`tropmeta_${l}.json`)) ?? metas[0]?.slice(9, -5)
    let title = ''
    if (language) {
      const meta = obj(obj(await ucpJson(fh, at, files, `tropmeta_${language}.json`))?.metadata)
      title = text(obj(meta?.titleMetadata)?.name)
      const byId = new Map(trophies.map((t) => [t.id, t]))
      for (const m of Array.isArray(meta?.trophyMetadata) ? meta.trophyMetadata : []) {
        const tm = obj(m)
        const t = byId.get(smallId(tm?.id) ?? -1)
        if (!tm || !t) continue
        t.name = text(tm.name)
        t.detail = text(tm.detail)
      }
    }
    trophies.sort((a, b) => a.id - b.id)
    let iconMap: Map<number, string> | undefined
    if (icons) {
      iconMap = new Map()
      for (const t of trophies) {
        const f = files.get(`trop${String(t.id).padStart(4, '0')}.png`)
        if (!f || f.length > MAX_ICON) continue
        try {
          const url = icons(await readAt(fh, at.offset + f.offset, f.length))
          if (url) iconMap.set(t.id, url)
        } catch {
          // Un icono roto no estropea la lista.
        }
      }
    }
    return { from: at, title, language: language ?? '', trophies, icons: iconMap }
  } finally {
    await fh.close()
  }
}

/* ------------------------------ paquete .pkg ------------------------------ */

type PkgHit = ByteRange | 'encrypted' | null

/**
 * La entrada `name` de los metadatos de un paquete `.pkg` (de PS5, o de PS4), si va sin cifrar. Si no hay ninguna
 * con ese nombre (o el paquete no trae los nombres), la primera sin cifrar que sea un paquete de trofeos.
 */
export async function pkgMetadataEntry(pkg: string, name: string): Promise<PkgHit> {
  const fh = await open(pkg, 'r')
  try {
    const st = await fh.stat()
    const size = st.size
    if (size < 0x1000) return null
    const head = await readAt(fh, 0, 0x60)
    let cnt = 0
    if (head.subarray(0, 4).equals(FIH)) {
      const off = head.readBigUInt64LE(0x58)
      if (off === 0n || off + 0x1000n > BigInt(size)) return null
      cnt = Number(off)
    } else if (!head.subarray(0, 4).equals(CNT)) return null
    const h = await readAt(fh, cnt, 0x20)
    if (!h.subarray(0, 4).equals(CNT)) return null
    const count = h.readUInt32BE(0x10)
    const tableOff = h.readUInt32BE(0x18)
    if (count === 0 || count > MAX_PKG_ENTRIES || cnt + tableOff + count * 32 > size) return null
    const table = await readAt(fh, cnt + tableOff, count * 32)
    const ents = Array.from({ length: count }, (_, i) => {
      const p = i * 32
      return {
        id: table.readUInt32BE(p),
        nameOff: table.readUInt32BE(p + 4),
        encrypted: (table.readUInt32BE(p + 8) & 0x80000000) !== 0,
        off: table.readUInt32BE(p + 16),
        size: table.readUInt32BE(p + 20)
      }
    })
    const inside = (e: { off: number; size: number }): boolean => cnt + e.off + e.size <= size
    const names = new Map<number, string>()
    const nameTable = ents.find((e) => e.id === 0x200)
    if (nameTable && inside(nameTable) && nameTable.size <= MAX_PKG_NAMES) {
      const nt = await readAt(fh, cnt + nameTable.off, nameTable.size)
      ents.forEach((e, i) => {
        if (!e.nameOff || e.nameOff >= nt.length) return
        const end = nt.indexOf(0, e.nameOff)
        names.set(i, nt.toString('latin1', e.nameOff, end < 0 ? nt.length : end))
      })
    }
    const range = (e: { off: number; size: number }): ByteRange => ({ file: pkg, offset: cnt + e.off, size: e.size, mtimeMs: st.mtimeMs })
    const want = name.toLowerCase()
    const named = ents.findIndex((_, i) => names.get(i)?.toLowerCase() === want)
    if (named >= 0) {
      const e = ents[named]
      if (e.encrypted) return 'encrypted'
      return inside(e) && e.size >= 0x40 ? range(e) : null
    }
    // Sin ese nombre: un paquete de trofeos sin cifrar (con su tropconf.json; los de UDS tienen la misma magia).
    for (const e of ents) {
      if (e.encrypted || !inside(e) || e.size < 0x40 || e.size > MAX_PACKAGE) continue
      const magic = await readAt(fh, cnt + e.off, 4)
      if (magic.readUInt32BE(0) !== UCP_MAGIC) continue
      const files = await ucpEntries(fh, range(e)).catch(() => null)
      if (files?.has('tropconf.json')) return range(e)
    }
    return null
  } finally {
    await fh.close()
  }
}

/* ------------------------------ dónde está ------------------------------ */

export type ListMiss = 'not-found' | 'pkg-missing' | 'pkg-encrypted'

const pkgCache = new Map<string, PkgHit>()

async function statOrNull(p: string): Promise<{ isFile: boolean; size: number; mtimeMs: number } | null> {
  try {
    const st = await stat(p)
    return { isFile: st.isFile(), size: st.size, mtimeMs: st.mtimeMs }
  } catch {
    return null
  }
}

/**
 * El primer sitio de `candidates` donde está la lista. Si una ruta pasa por un paquete `.pkg` («…/juego.pkg/sce_sys/
 * trophy2/trophy00.ucp»), lo de detrás de su `sce_sys/` se busca en los metadatos del paquete.
 */
export async function findTrophyList(candidates: string[]): Promise<{ at: ByteRange } | { miss: ListMiss }> {
  let miss: ListMiss = 'not-found'
  for (const p of candidates) {
    const st = await statOrNull(p)
    if (st?.isFile) return { at: { file: p, offset: 0, size: st.size, mtimeMs: st.mtimeMs } }
    if (st) continue
    // ¿Pasa por un fichero? Se sube hasta lo primero que existe.
    let rest = basename(p)
    for (let d = dirname(p); d !== dirname(d); rest = `${basename(d)}/${rest}`, d = dirname(d)) {
      const ds = await statOrNull(d)
      if (!ds) continue
      if (ds.isFile && extname(d).toLowerCase() === '.pkg' && /^sce_sys\//i.test(rest)) {
        const name = rest.slice('sce_sys/'.length)
        const key = `${d}|${ds.size}|${ds.mtimeMs}|${name}`
        let hit = pkgCache.get(key)
        if (hit === undefined) {
          hit = await pkgMetadataEntry(d, name).catch(() => null)
          pkgCache.set(key, hit)
          if (pkgCache.size > 16) pkgCache.delete(pkgCache.keys().next().value as string)
        }
        if (hit && hit !== 'encrypted') return { at: hit }
        miss = hit === 'encrypted' ? 'pkg-encrypted' : 'pkg-missing'
      }
      break
    }
  }
  return { miss }
}

/* ------------------------------ lo conseguido ------------------------------ */

interface ProgressFile {
  user: string
  file: string
  mtimeMs: number
}

/** Los ficheros de lo conseguido de cada usuario, del último escrito al primero. */
export async function progressFiles(dir: string, label = 0): Promise<ProgressFile[]> {
  const suffix = `_${label}.txt`
  let names: string[]
  try {
    names = await readdir(dir)
  } catch {
    return []
  }
  const out: ProgressFile[] = []
  for (const name of names) {
    if (!name.endsWith(suffix)) continue
    const raw = name.slice(0, -suffix.length)
    if (!/^-?\d{1,10}$/.test(raw)) continue
    const n = Number(raw)
    if (n < -0x80000000 || n > 0x7fffffff) continue
    const st = await statOrNull(join(dir, name))
    if (st?.isFile) out.push({ user: String(n), file: join(dir, name), mtimeMs: st.mtimeMs })
  }
  return out.sort((a, b) => b.mtimeMs - a.mtimeMs)
}

/** Las líneas «<número> <número>» de un fichero del almacén. Una línea que no se entiende lo invalida entero. */
export function parsePairs(content: string): Map<bigint, bigint> {
  const out = new Map<bigint, bigint>()
  const lines = content.replace(/^\uFEFF/, '').split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/\r$/, '')
    if (!line) continue
    const m = /^(\d+) (\d+)$/.exec(line)
    const key = m ? BigInt(m[1]) : undefined
    if (!m || key === undefined || out.has(key)) throw new Error(`la línea ${i + 1} no se entiende`)
    out.set(key, BigInt(m[2]))
  }
  return out
}

/** Un tick del almacén (microsegundos desde el 0001-01-01 UTC) como fecha ISO. 0, o pasado el año 9999: sin fecha. */
export function tickToIso(tick: bigint): string | undefined {
  if (tick <= 0n || tick > MAX_TICK) return undefined
  const d = new Date(Number((tick - TICK_EPOCH) / 1000n))
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString()
}

async function readSmall(file: string): Promise<string> {
  const st = await stat(file)
  if (st.size > MAX_PROGRESS) throw new Error('es demasiado grande')
  const fh = await open(file, 'r')
  try {
    return (await readAt(fh, 0, st.size)).toString('utf8')
  } finally {
    await fh.close()
  }
}

/* ------------------------------ juntarlo ------------------------------ */

export interface TrophyOptions {
  /** Dónde buscar la lista, por orden, ya con las rutas de este equipo. */
  lists: string[]
  /** La carpeta de lo conseguido. */
  progress: string
  label?: number
  /** El usuario del juego que se quiere ver; si no, el de siempre o el último. */
  user?: string
  /** Cómo pasar cada icono a una data: URL. Sin él, el PNG tal cual; false, sin iconos. */
  icons?: IconConverter | false
  /** Los idiomas de los textos, por orden de preferencia. */
  languages?: string[]
  /** Lo que se dice si la lista no está en ningún sitio («Prepara el juego…»). */
  missing?: string
  /** De dónde salen, para la ficha. */
  source?: string
}

const listCache = new Map<string, TrophyList>()

async function cachedList(at: ByteRange, languages: string[], icons: IconConverter | undefined): Promise<TrophyList> {
  const key = `${at.file}|${at.offset}|${at.size}|${at.mtimeMs}|${languages.join(',')}|${icons ? 'i' : ''}`
  const hit = listCache.get(key) ?? (icons ? undefined : listCache.get(`${key}i`))
  if (hit) return hit
  const list = await readTrophyList(at, languages, icons)
  listCache.set(key, list)
  if (listCache.size > 8) listCache.delete(listCache.keys().next().value as string)
  return list
}

/** Para las pruebas: olvida lo leído. */
export function clearTrophyCaches(): void {
  listCache.clear()
  pkgCache.clear()
}

function missText(miss: ListMiss, missing?: string): string {
  if (miss === 'pkg-encrypted') return 'En tu paquete .pkg, la lista de trofeos va cifrada y el launcher no la puede leer. Tus trofeos están a salvo: salen aquí si preparas el juego con la carpeta volcada.'
  if (miss === 'pkg-missing') return 'Tu paquete .pkg no trae la lista de trofeos donde el launcher sabe buscarla. Tus trofeos están a salvo: salen aquí si preparas el juego con la carpeta volcada.'
  return missing ?? 'No encuentro la lista de trofeos. Sale de tu copia del juego (sce_sys/trophy2/trophy00.ucp): prepara el juego con ella y aparecerá aquí.'
}

/** Los trofeos del juego: la lista de tu copia con lo que llevas. Sin la lista, lo que llevas y por qué falta. */
export async function readTrophies(opts: TrophyOptions): Promise<AchievementsView> {
  const label = opts.label ?? 0
  const files = await progressFiles(opts.progress, label)
  const pick = files.find((f) => f.user === opts.user) ?? files.find((f) => f.user === DEFAULT_USER) ?? files[0]
  let unlocks = new Map<bigint, bigint>()
  let stats = new Map<bigint, bigint>()
  if (pick) {
    let reading = pick.file
    try {
      unlocks = parsePairs(await readSmall(reading))
      const statsFile = join(opts.progress, `${pick.user}_${label}.stats.txt`)
      if ((await statOrNull(statsFile))?.isFile) {
        reading = statsFile
        stats = parsePairs(await readSmall(statsFile))
      }
    } catch (err) {
      const why = err instanceof Error ? err.message : String(err)
      throw new Error(`Tus trofeos no se pueden leer ahora mismo (${basename(reading)}: ${why}). No ha cambiado nada: vuelve a abrir esta pestaña en un momento.`)
    }
  }
  const base = {
    source: opts.source ?? 'Trofeos',
    kind: 'trophies' as const,
    profile: pick?.user,
    profiles: files.map((f) => f.user),
    updatedAt: pick ? new Date(pick.mtimeMs).toISOString() : undefined
  }
  const found = await findTrophyList(opts.lists)
  if ('miss' in found) return { ...base, unlocked: unlocks.size, total: 0, items: [], notice: missText(found.miss, opts.missing) }
  const languages = opts.languages ?? TROPHY_LANGUAGES
  const icons = opts.icons === false ? undefined : (opts.icons ?? plainIcon)
  let list: TrophyList
  try {
    list = await cachedList(found.at, languages, icons)
  } catch (err) {
    const why = err instanceof UcpError ? err.message : 'no se puede abrir'
    return { ...base, unlocked: unlocks.size, total: 0, items: [], notice: `La lista de trofeos de tu copia no se puede leer: ${why}. Tus trofeos no se han tocado.` }
  }
  const items: Achievement[] = list.trophies.map((t) => {
    const tick = unlocks.get(BigInt(t.id))
    const unlocked = tick !== undefined
    const masked = t.hidden && !unlocked
    let progress: number | undefined
    let total: number | undefined
    if (!masked && t.target !== undefined && t.target > 0n) {
      const have = unlocked ? t.target : (stats.get(t.statId ?? -1n) ?? 0n)
      progress = Number(have < t.target ? have : t.target)
      total = Number(t.target)
    }
    return {
      id: String(t.id),
      name: masked ? HIDDEN_NAME : t.name || `Trofeo ${t.id}`,
      description: masked ? HIDDEN_DETAIL : t.detail,
      unlocked,
      unlockedAt: unlocked ? tickToIso(tick) : undefined,
      progress,
      total,
      grade: t.grade,
      icon: masked || !icons ? undefined : list.icons?.get(t.id)
    }
  })
  return { ...base, unlocked: items.filter((i) => i.unlocked).length, total: items.length, items }
}

/** Los de cada usuario del juego, el de siempre primero y sin iconos (la lista se lee una vez, mientras no cambie). */
export async function allTrophies(opts: TrophyOptions): Promise<AchievementsView[]> {
  const first = await readTrophies({ ...opts, icons: false })
  const others = first.profiles.filter((user) => user !== first.profile)
  // Uno que no se puede leer no estropea los demás.
  const views = await Promise.all(others.map((user) => readTrophies({ ...opts, user, icons: false }).catch(() => null)))
  return [first, ...views.filter((v) => !!v)]
}
