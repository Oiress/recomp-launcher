import { open, stat, type FileHandle } from 'node:fs/promises'

/**
 * Los logros de un juego de Xbox 360, tal como van en su ejecutable: nombres, descripciones en varios idiomas, puntos e
 * iconos. Es la copia del propio jugador; de ahí no sale nada más que la lista que ve en su launcher.
 *
 * - El ejecutable (XEX2) trae una cabecera y la imagen del programa. Solo vale si la imagen va sin cifrar ni comprimir,
 *   como la deja el instalador de Unleashed Recompiled en `patched/default.xex`.
 * - Dentro, su primer recurso es una base de datos XDBF: la lista (XACH), los textos de cada idioma (XSTR) y los iconos.
 *   La forma de las dos cosas sale de XenonRecomp (XenonUtils/xex.h y xdbf.h), con licencia MIT.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

export class XdbfError extends Error {}

export interface X360Achievement {
  id: number
  name: string
  detail: string
  /** Lo que dice mientras no lo tienes. */
  locked: string
  points: number
  /** El icono, en PNG. */
  icon?: Buffer
}

/** Los idiomas de una XDBF. */
const SPANISH = 5
const ENGLISH = 1

const MAX_HEADER = 4 * 1024 * 1024
const MAX_RESOURCE = 64 * 1024 * 1024

async function readAt(fh: FileHandle, at: number, size: number): Promise<Buffer> {
  const buf = Buffer.alloc(size)
  const { bytesRead } = await fh.read(buf, 0, size, at)
  if (bytesRead !== size) throw new XdbfError('el ejecutable está cortado')
  return buf
}

/** El primer recurso del ejecutable: la base de datos del juego. */
async function firstResource(fh: FileHandle, size: number): Promise<Buffer> {
  const start = await readAt(fh, 0, 24)
  if (start.toString('latin1', 0, 4) !== 'XEX2') throw new XdbfError('no es un ejecutable de Xbox 360')
  const headerSize = start.readUInt32BE(8)
  if (headerSize < 24 || headerSize > Math.min(MAX_HEADER, size)) throw new XdbfError('su cabecera no se entiende')
  const head = await readAt(fh, 0, headerSize)
  const u32 = (at: number): number => {
    if (at < 0 || at + 4 > head.length) throw new XdbfError('su cabecera no se entiende')
    return head.readUInt32BE(at)
  }
  const option = (key: number): number | undefined => {
    for (let i = 0; i < head.readUInt32BE(20); i++) if (u32(24 + i * 8) === key) return u32(28 + i * 8)
    return undefined
  }
  const format = option(0x3ff)
  // Cifrado (16 bits) y compresión (16 bits): los dos a cero.
  if (format !== undefined && u32(format + 4) !== 0) throw new XdbfError('va cifrado o comprimido')
  const resources = option(0x2ff)
  if (resources === undefined) throw new XdbfError('no trae la lista de logros')
  const base = u32(head.readUInt32BE(16) + 0x110)
  const at = headerSize + (u32(resources + 12) - base)
  const length = u32(resources + 16)
  if (at < headerSize || length < 24 || length > MAX_RESOURCE || at + length > size) throw new XdbfError('no trae la lista de logros')
  return readAt(fh, at, length)
}

const XACH = BigInt(0x58414348)

/** Lo que trae una XDBF: cada entrada, por su clase y su número. */
function resourcesOf(db: Buffer): (kind: number, id: bigint) => Buffer | undefined {
  const bad = new XdbfError('no trae la lista de logros')
  if (db.length < 24 || db.toString('latin1', 0, 4) !== 'XDBF') throw bad
  // Detrás de la cabecera van la tabla de entradas y la de huecos, y luego el contenido. La de entradas ocupa el sitio
  // que tiene reservado; si no, lo que tenga usado, como la lee XenonRecomp.
  for (const table of [db.readUInt32BE(8), db.readUInt32BE(12)]) {
    const body = 24 + table * 18 + db.readUInt32BE(16) * 8
    const found = new Map<string, Buffer>()
    for (let i = 0; i < db.readUInt32BE(12); i++) {
      const at = 24 + i * 18
      if (at + 18 > db.length) break
      const from = body + db.readUInt32BE(at + 10)
      const size = db.readUInt32BE(at + 14)
      if (from + size <= db.length) found.set(`${db.readUInt16BE(at)}:${db.readBigUInt64BE(at + 2)}`, db.subarray(from, from + size))
    }
    if (found.get(`1:${XACH}`)?.toString('latin1', 0, 4) === 'XACH') return (kind, id) => found.get(`${kind}:${id}`)
  }
  throw bad
}

/** Los textos de un idioma, por su número. */
function stringsOf(block: Buffer | undefined): Map<number, string> {
  const out = new Map<number, string>()
  if (!block || block.length < 14) return out
  let at = 14
  for (let i = 0; i < block.readUInt16BE(12) && at + 4 <= block.length; i++) {
    const size = block.readUInt16BE(at + 2)
    out.set(block.readUInt16BE(at), block.toString('utf8', at + 4, Math.min(block.length, at + 4 + size)).replace(/\s+/g, ' ').trim())
    at += 4 + size
  }
  return out
}

/** La lista de una XDBF ya leída, en español (o en inglés, lo que no esté). */
export function parseXdbf(db: Buffer): X360Achievement[] {
  const get = resourcesOf(db)
  const list = get(1, XACH)
  if (!list || list.length < 14) throw new XdbfError('no trae la lista de logros')
  const spanish = stringsOf(get(3, BigInt(SPANISH)))
  const english = stringsOf(get(3, BigInt(ENGLISH)))
  const text = (id: number): string => spanish.get(id) || english.get(id) || ''
  const out: X360Achievement[] = []
  for (let i = 0; i < list.readUInt16BE(12); i++) {
    const at = 14 + i * 36
    if (at + 36 > list.length) break
    const id = list.readUInt16BE(at)
    const detail = text(list.readUInt16BE(at + 4))
    out.push({
      id,
      name: text(list.readUInt16BE(at + 2)) || `Logro ${id}`,
      detail,
      locked: text(list.readUInt16BE(at + 6)) || detail,
      points: list.readUInt16BE(at + 12),
      icon: get(2, BigInt(list.readUInt32BE(at + 8)))
    })
  }
  if (!out.length) throw new XdbfError('no trae la lista de logros')
  return out
}

const cache = new Map<string, { stamp: string; items: X360Achievement[] }>()

/** Para las pruebas: olvida lo leído. */
export function clearXdbfCache(): void {
  cache.clear()
}

/** Los logros que trae un ejecutable de Xbox 360. Null si no está; si está y no se puede leer, lanza un XdbfError. */
export async function readXexAchievements(file: string): Promise<X360Achievement[] | null> {
  const st = await stat(file).catch(() => null)
  if (!st?.isFile()) return null
  const stamp = `${st.size}|${st.mtimeMs}`
  const hit = cache.get(file)
  if (hit?.stamp === stamp) return hit.items
  const fh = await open(file, 'r')
  try {
    const items = parseXdbf(await firstResource(fh, st.size))
    cache.set(file, { stamp, items })
    return items
  } finally {
    await fh.close()
  }
}
