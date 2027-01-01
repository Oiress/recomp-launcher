/** Lo que comparten los lectores de partidas. Sin dependencias de Electron. */

/** Lo que dice una partida: cada dato con su valor («estrellas: 42»). Una fecha, en milisegundos desde 1970. */
export type Facts = Record<string, number>

/**
 * Lee un fichero de partidas y dice qué hay en cada una: los juegos con varias ranuras dan varias. Si el fichero no es
 * una partida, o está a medio escribir, lanza un error y no cuenta: nunca da un logro por adivinar.
 */
export interface SaveReader {
  (buf: Buffer, beside?: Buffer): Facts[]
  /** Otro fichero de la misma carpeta que también hace falta. */
  beside?: string
}

/** Para cortar en cuanto algo no cuadra. */
export function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('no es una partida que el launcher sepa leer')
}

export const bit = (buf: Uint8Array, at: number, n: number): boolean => ((buf[at + (n >> 3)] ?? 0) & (1 << (n & 7))) !== 0

/** Cuántos bits están a 1 en un número de 32 bits. */
export function ones(value: number): number {
  let n = 0
  for (let v = value >>> 0; v; v = (v & (v - 1)) >>> 0) n++
  return n
}

/** Cuántos bits están a 1 en un tramo de bytes. */
export function onesIn(buf: Uint8Array, at: number, length: number): number {
  let n = 0
  for (let i = at; i < at + length; i++) n += ones(buf[i] ?? 0)
  return n
}

/** Cuántos de estos se cumplen. */
export const many = (...list: unknown[]): number => list.filter(Boolean).length

const crcTable = Array.from({ length: 256 }, (_, i) => {
  let c = i
  for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1
  return c >>> 0
})

/** El registro de un CRC-32 tras pasar por `data`. El de siempre empieza en 0xFFFFFFFF y se invierte al acabar. */
export function crc32Raw(data: Uint8Array, start: number): number {
  let c = start >>> 0
  for (const b of data) c = (c >>> 8) ^ crcTable[(c ^ b) & 0xff]
  return c >>> 0
}
export const crc32 = (data: Uint8Array): number => ~crc32Raw(data, 0xffffffff) >>> 0

/** El CRC-16 de los bloques de Pokémon: Let's Go (ARC, al revés) y Blanco y Negro (CCITT). */
export function crc16Arc(data: Uint8Array): number {
  let c = 0
  for (const b of data) {
    c ^= b
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1
  }
  return c
}
export function crc16Ccitt(data: Uint8Array): number {
  let c = 0xffff
  for (const b of data) {
    c ^= b << 8
    for (let k = 0; k < 8; k++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xffff
  }
  return c
}

/** MurmurHash3 de 32 bits con semilla 0: así llaman a sus datos las partidas de Mario Kart World y de Longshot. */
export function murmur3(text: string): number {
  const b = Buffer.from(text, 'utf8')
  const mix = (k: number): number => {
    const m = Math.imul(k, 0xcc9e2d51)
    return Math.imul((m << 15) | (m >>> 17), 0x1b873593)
  }
  const whole = b.length & ~3
  let h = 0
  for (let i = 0; i < whole; i += 4) {
    h ^= mix(b.readInt32LE(i))
    h = (Math.imul((h << 13) | (h >>> 19), 5) + 0xe6546b64) | 0
  }
  let rest = 0
  for (let i = b.length - 1; i >= whole; i--) rest = (rest << 8) | b[i]
  if (b.length > whole) h ^= mix(rest)
  h ^= b.length
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

/** La tabla de datos de esas partidas: el resumen del nombre de cada uno, con su valor. */
export function hashedTable(buf: Buffer): Map<number, number> {
  check(buf.length >= 0x28 && buf.readUInt32LE(0) === 0x01020304)
  const end = buf.readUInt32LE(8)
  check(end > 0x20 && end <= buf.length && (end - 0x20) % 8 === 0)
  const out = new Map<number, number>()
  for (let at = 0x20; at < end; at += 8) out.set(buf.readUInt32LE(at), buf.readUInt32LE(at + 4))
  return out
}
