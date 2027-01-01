import { readFile, stat } from 'node:fs/promises'
import type { AchievementProgress } from '@shared/types'

/**
 * Cómo guarda cada juego lo conseguido: un fichero de texto con una línea por logro, un JSON, el UData.bin de los Sonic
 * o el ACH-DATA de Unleashed Recompiled. Solo se lee: el launcher nunca escribe nada ahí.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

const MAX_PROGRESS = 1024 * 1024

export interface Got {
  done: boolean
  /** Cuándo (ISO), si el juego lo apunta. */
  at?: string
  /** Cuánto llevas, si el juego lo cuenta. */
  progress?: number
}

export type Progress = Map<string, Got>

/** Segundos o milisegundos desde 1970, como fecha. Uno sin sentido (0, 1, el año 5000) no es una fecha. */
export function isoDate(value: number): string | undefined {
  const ms = value > 1e11 ? value : value * 1000
  // De 1980 a 2100.
  return ms >= 315_532_800_000 && ms < 4_102_444_800_000 ? new Date(ms).toISOString() : undefined
}

/**
 * Una línea por logro: su id y los segundos desde 1970, separados por «=», espacios o un tabulador. Las que empiezan
 * por «#», «;», «@» o «[» son otra cosa (comentarios, de qué partida son los siguientes), y las que llevan un SHA-256 en
 * lugar de la fecha también: así marca Age of Calamity las partidas con trucos. Si un logro sale dos veces, de dos
 * partidas, cuenta la primera vez que se consiguió.
 */
export function parseLines(content: string): Progress {
  const out: Progress = new Map()
  for (const raw of content.replace(/^\uFEFF/, '').split('\n')) {
    const line = raw.trim()
    const m = /^([^#;@[\s=][^\s=]*)\s*(?:=\s*|\s)(.*)$/.exec(line)
    if (!m || /^[0-9a-f]{64}$/i.test(m[2].trim())) continue
    const at = isoDate(Number(/^\d+/.exec(m[2].trim())?.[0] ?? 0))
    const before = out.get(m[1])?.at
    out.set(m[1], { done: true, at: before && (!at || before < at) ? before : at })
  }
  return out
}

/** Un objeto con una clave por logro. Lanza un error si el fichero no tiene esa forma. */
export function parseJson(content: string, spec: Pick<AchievementProgress, 'in' | 'at' | 'done' | 'progress'>): Progress {
  let root: unknown
  try {
    root = JSON.parse(content.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('está a medio escribir o roto')
  }
  const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  const list = isObject(root) && spec.in ? root[spec.in] : root
  const out: Progress = new Map()
  // Sin esa clave todavía: aún no hay ninguno.
  if (list === undefined) return out
  if (!isObject(list)) throw new Error('no tiene la forma esperada')
  for (const [id, v] of Object.entries(list)) {
    if (typeof v === 'number') out.set(id, { done: true, at: isoDate(v) })
    else if (typeof v === 'boolean') out.set(id, { done: v })
    else if (isObject(v)) {
      const at = spec.at ? v[spec.at] : undefined
      const progress = spec.progress ? v[spec.progress] : undefined
      out.set(id, {
        done: typeof spec.done === 'string' ? v[spec.done] === true : true,
        at: typeof at === 'number' ? isoDate(at) : undefined,
        progress: typeof progress === 'number' && Number.isFinite(progress) && progress >= 0 ? progress : undefined
      })
    }
  }
  return out
}

/**
 * El UData.bin de los Sonic con RSDK v3 o v4: 64 enteros de 32 bits, uno por logro («1» es el primero de la lista), que
 * valen 100 cuando se consigue. Detrás van los mejores tiempos, que no cuentan.
 */
export function parseRsdk(buf: Buffer): Progress {
  const out: Progress = new Map()
  for (let i = 0; i < 64 && i * 4 + 4 <= buf.length; i++) if (buf.readInt32LE(i * 4) === 100) out.set(String(i + 1), { done: true })
  return out
}

/** El ACH-DATA de Unleashed Recompiled (UnleashedRecomp/user/achievement_data.h): cabecera y 50 apuntes de 16 bytes. */
export function parseX360(buf: Buffer): Progress {
  const HEAD = 16
  const RECORD = 16
  const bad = new Error('no tiene la forma esperada')
  if (buf.length !== HEAD + 50 * RECORD || buf.toString('latin1', 0, 4) !== 'ACH ' || buf.readUInt32LE(4) > 1) throw bad
  // Su suma de control: el XOR de todos los bytes de los apuntes.
  let sum = 0
  for (let at = HEAD; at < buf.length; at++) sum ^= buf[at]
  if (sum !== buf.readUInt32LE(8)) throw bad
  const out: Progress = new Map()
  for (let at = HEAD; at < buf.length; at += RECORD) {
    const id = buf.readUInt16LE(at)
    if (!id) break
    out.set(String(id), { done: true, at: isoDate(Number(buf.readBigInt64LE(at + 2))) })
  }
  return out
}

/** Lo conseguido de un juego. Sin su fichero, aún no hay nada; si está y no se puede leer, lanza un error que lo cuenta. */
export async function readProgress(file: string, spec: Omit<AchievementProgress, 'file'>): Promise<{ got: Progress; mtimeMs?: number }> {
  try {
    const st = await stat(file)
    if (st.size > MAX_PROGRESS) throw new Error('es demasiado grande')
    const buf = await readFile(file)
    const got =
      spec.format === 'json'
        ? parseJson(buf.toString('utf8'), spec)
        : spec.format === 'rsdk'
          ? parseRsdk(buf)
          : spec.format === 'x360'
            ? parseX360(buf)
            : parseLines(buf.toString('utf8'))
    return { got, mtimeMs: st.mtimeMs }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') return { got: new Map() }
    throw unreadable(code ?? (err as Error).message)
  }
}

export const unreadable = (why: string): Error =>
  new Error(`Tus logros no se pueden leer ahora mismo (${why}). No ha cambiado nada: vuelve a abrir esta pestaña en un momento.`)
