import { open, type FileHandle } from 'node:fs/promises'
import { join } from 'node:path'
import type { RLInput } from '@shared/types'

/**
 * Comprobaciones de la copia que pone el jugador (`check` de cada input) que el launcher hace él
 * mismo: solo lee unos bytes, sin claves y sin copiar nada.
 */

const hex = (s: string): string => s.replace(/[^0-9a-f]/gi, '').toUpperCase()

/** Build ID de un ejecutable de Switch (`exefs/main`, formato NSO): los 32 bytes de 0x40, en hexadecimal. */
export async function nsoBuildId(file: string): Promise<string | undefined> {
  let fh: FileHandle | undefined
  try {
    fh = await open(file, 'r')
    const buf = Buffer.alloc(0x60)
    const { bytesRead } = await fh.read(buf, 0, 0x60, 0)
    if (bytesRead < 0x60 || buf.toString('latin1', 0, 4) !== 'NSO0') return undefined
    return buf.subarray(0x40, 0x60).toString('hex').toUpperCase()
  } catch {
    return undefined
  } finally {
    await fh?.close()
  }
}

/** La versión que el input conoce para un build ID (`versions`: build ID, o su principio, → versión). */
export function versionOfBuild(versions: Record<string, string> | undefined, build: string): string | undefined {
  const b = hex(build)
  if (b.length < 8) return undefined
  for (const [k, name] of Object.entries(versions ?? {})) {
    const p = hex(k)
    if (p.length >= 8 && (b.startsWith(p) || p.startsWith(b))) return name
  }
  return undefined
}

/**
 * `check.nup_build_id` sobre una carpeta extraída: compara el build ID de su `exefs/main` con el que
 * pide el juego. Devuelve por qué no vale, o nada si vale o no hay nada que comprobar.
 * Un `.nup` todavía no se lee: no se rechaza.
 */
export async function checkSwitchBuild(inp: RLInput, folder: string): Promise<string | undefined> {
  const want = typeof inp.check?.nup_build_id === 'string' ? hex(inp.check.nup_build_id) : ''
  if (want.length < 8) return undefined
  const found = await nsoBuildId(join(folder, 'exefs', 'main'))
  if (!found) return 'Esta carpeta no tiene un exefs/main de Switch: hace falta tu copia extraída, con exefs y romfs.'
  if (found.startsWith(want)) return undefined
  const have = versionOfBuild(inp.versions, found)
  const need = versionOfBuild(inp.versions, want)
  const what = have ? `Esta copia es la versión ${have}` : `Esta copia es de otra versión del juego (build ${found.slice(0, 8)}…)`
  return need ? `${what}; hace falta la ${need}.` : `${what}, y no es la que hace falta.`
}
