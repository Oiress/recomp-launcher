import { readdir, readFile, stat } from 'node:fs/promises'
import { dirname, join, sep } from 'node:path'
import { wildcard } from '@shared/savesync'
import type { Facts, SaveReader } from './savereaders/bytes'
import { marioReaders } from './savereaders/mario'
import { moreReaders } from './savereaders/more'
import { pokemonReaders } from './savereaders/pokemon'
import { zeldaReaders } from './savereaders/zelda'

/**
 * Lo que dice una partida, para los logros que pone el launcher en los juegos que no tienen. Cada lector (savereaders/)
 * sabe leer la de un juego y saca datos sueltos: cuántas estrellas, qué objetos, si está terminado. Qué logro pide cada
 * cosa lo dice el catálogo.
 *
 * Solo se lee. Una partida que no se entiende, rota o a medio escribir, no cuenta.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

export type { Facts } from './savereaders/bytes'

export const READERS: Record<string, SaveReader> = { ...zeldaReaders, ...marioReaders, ...pokemonReaders, ...moreReaders }

/** Ninguna partida de estos juegos llega a la mitad. */
const MAX_SAVE = 32 * 1024 * 1024
/** Cuántos ficheros de partida se miran como mucho en un juego. */
const MAX_FILES = 64

export interface SaveRead {
  /** Uno por partida: los juegos con varias ranuras dan varios. */
  facts: Facts[]
  mtimeMs?: number
}

export interface Best {
  done: boolean
  progress: number
  goal: number
  /** Cuándo, si el juego lo apunta (ISO). */
  at?: string
}

/** De todas las partidas, la que más cerca está de lo que pide un logro. `at` es el dato con su fecha, si lo hay. */
export function bestOf(all: Facts[], need: Record<string, number>, at?: string): Best {
  const keys = Object.keys(need)
  const goal = keys.length === 1 ? need[keys[0]] : keys.length
  let progress = 0
  let when = Infinity
  for (const f of all) {
    const met = keys.filter((k) => (f[k] ?? 0) >= need[k])
    progress = Math.max(progress, keys.length === 1 ? Math.max(0, f[keys[0]] ?? 0) : met.length)
    if (at && keys.length && met.length === keys.length && f[at] > 0) when = Math.min(when, f[at])
  }
  return { done: goal > 0 && progress >= goal, progress, goal, at: Number.isFinite(when) ? new Date(when).toISOString() : undefined }
}

/** Los ficheros de una ruta entera, con «*» y «?» en cualquiera de sus tramos. */
export async function expandPattern(path: string): Promise<string[]> {
  const parts = path.split(/[\\/]/)
  const first = parts.findIndex((part) => /[*?]/.test(part))
  if (first < 0) return [path]
  // Lo de antes del primer comodín se queda como está, también en una carpeta de red («\\NAS\Juegos»).
  let found = [parts.slice(0, first).join(sep) + sep]
  for (const part of parts.slice(first)) {
    if (!/[*?]/.test(part)) {
      found = found.map((base) => join(base, part))
      continue
    }
    const fits = wildcard(part)
    const lists = await Promise.all(found.map(async (base) => (await readdir(base).catch(() => [] as string[])).filter((name) => fits.test(name)).map((name) => join(base, name))))
    found = lists.flat().sort().slice(0, MAX_FILES)
  }
  return found
}

interface Seen {
  key: string
  facts: Facts[]
}
const seen = new Map<string, Seen>()

/** Para las pruebas. */
export function clearSaveCache(): void {
  seen.clear()
}

/** Lo que dicen las partidas de un juego. Las que no han cambiado no se vuelven a leer. */
export async function readSaves(patterns: string | string[], reader: string): Promise<SaveRead> {
  const read = Object.hasOwn(READERS, reader) ? READERS[reader] : undefined
  const facts: Facts[] = []
  let mtimeMs: number | undefined
  if (!read) return { facts }
  const files = (await Promise.all([patterns].flat().map(expandPattern))).flat()
  for (const file of new Set(files)) {
    const beside = read.beside ? join(dirname(file), read.beside) : undefined
    const [st, other] = await Promise.all([file, beside].map((f) => (f ? stat(f).catch(() => undefined) : undefined)))
    if (!st?.isFile() || !st.size || st.size > MAX_SAVE) continue
    const second = beside && other?.isFile() && other.size <= MAX_SAVE ? beside : undefined
    const id = `${reader}|${file}`
    const key = [st, other].map((s) => `${s?.size}|${s?.mtimeMs}`).join('|')
    let hit = seen.get(id)
    if (hit?.key !== key) {
      // Si el juego la tiene abierta y no se deja leer, vale lo de antes: se vuelve a probar la próxima vez.
      const data = await Promise.all([readFile(file), second ? readFile(second) : undefined]).catch(() => null)
      if (data) {
        hit = { key, facts: [] }
        try {
          hit.facts = read(...data)
        } catch {
          // No es una partida, o está a medio escribir.
        }
        seen.set(id, hit)
      }
    }
    if (!hit?.facts.length) continue
    facts.push(...hit.facts)
    mtimeMs = Math.max(mtimeMs ?? 0, st.mtimeMs)
  }
  return { facts, mtimeMs }
}
