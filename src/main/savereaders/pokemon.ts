import { bit, check, crc16Arc, crc16Ccitt, crc32, many, ones, onesIn, type Facts, type SaveReader } from './bytes'

/** Las partidas de Pokémon Snap, Let's Go, Blanco y Negro, Leyendas: Z-A, y PokéPark Wii. */

/* ----------------------------- Pokémon Snap ----------------------------- */

/** El número de la Pokédex de los 63 Pokémon del juego, en su orden. */
const SNAP = [
  1, 4, 5, 6, 7, 11, 12, 14, 16, 25, 27, 28, 37, 39, 41, 45, 50, 51, 52, 54, 56, 58, 59, 60, 70, 71, 74, 75, 78, 79, 80, 81, 82, 84, 88, 89, 90, 91, 93, 101, 109, 113, 115, 118, 120, 121,
  123, 124, 125, 126, 129, 130, 131, 132, 133, 137, 143, 144, 145, 146, 147, 149, 151
]

const snap: SaveReader = (buf) => {
  check(buf.length === 0x20000 && buf.toString('latin1', 0x10, 0x1f) === 'HAL_SNAP_V1.0-1')
  // El álbum del informe: una foto por Pokémon y una por cada una de las seis señales.
  const photo = (i: number): boolean => buf.readInt32BE(0x180 + i * 0x3a0 + 4) !== -1
  const facts: Facts = {}
  let score = 0
  let pokemon = 0
  let best = 0
  for (let i = 0; i < 69; i++) {
    if (!photo(i)) continue
    const points = Math.max(0, buf.readInt32BE(0x6c + i * 4))
    score += points
    if (i >= 63) continue
    pokemon++
    best = Math.max(best, points)
    facts[`p${SNAP[i]}`] = 1
  }
  check(score < 1_000_000)
  return [
    {
      ...facts,
      pokemon,
      score,
      best,
      signs: many(...Array.from({ length: 6 }, (_, i) => photo(63 + i))),
      // El último recorrido abierto: 0, la playa; 6, la Nube Arcoíris.
      course: buf[0x64] >> 5,
      apple: buf[0x66] & 0x80 ? 1 : 0,
      ball: buf[0x66] & 0x40 ? 1 : 0,
      flute: buf[0x66] & 0x20 ? 1 : 0,
      dash: buf[0x66] & 0x04 ? 1 : 0,
      first: buf[0x67] & 0x80 ? 1 : 0,
      credits: buf[0x67] & 0x08 ? 1 : 0
    }
  ]
}

/* ------------------------------- Let's Go ------------------------------- */

const letsgo: SaveReader = (buf) => {
  check(buf.length === 0x100000 && buf.toString('latin1', 0xb8610, 0xb8614) === 'FEEB')
  // Los bloques que se leen, con su suma: los datos del entrenador, las marcas de la historia y la Pokédex.
  for (const [n, at] of [[2, 0x1000], [3, 0x1200], [4, 0x2a00]]) {
    const row = 0xb8614 + n * 8
    const length = buf.readUInt32LE(row)
    check(length > 0 && length <= 0x2200 && crc16Arc(buf.subarray(at, at + length)) === buf.readUInt16LE(row + 6))
  }
  const game = buf[0x1004]
  check(game === 42 || game === 43)
  const system = (n: number): boolean => bit(buf, 0x21b0, n)
  const event = (n: number): boolean => bit(buf, 0x21a0, 2176 + n)
  const facts: Facts = {}
  let caught = 0
  let seen = 0
  for (let species = 1; species <= 809; species++) {
    if (bit(buf, 0x2a88, species - 1)) {
      caught++
      facts[`p${species}`] = 1
    }
    if ([0, 1, 2, 3].some((i) => bit(buf, 0x2af0 + i * 0x8c, species - 1))) seen++
  }
  for (let i = 0; i < 8; i++) if (system(12 + i)) facts[`gym${i + 1}`] = 1
  return [
    {
      ...facts,
      caught,
      seen,
      gyms: many(...Array.from({ length: 8 }, (_, i) => system(12 + i))),
      techniques: many(...Array.from({ length: 5 }, (_, i) => system(1 + i))),
      finished: system(0) ? 1 : 0,
      dex: system(20) ? 1 : 0,
      red: event(0) ? 1 : 0,
      // Los de Entrenador Maestro, uno por especie. El primero de todos lo tiene cualquiera.
      titles: many(...Array.from({ length: 153 }, (_, i) => bit(buf, 0x2498, 1 + i)))
    }
  ]
}

/* ----------------------------- Blanco y Negro ----------------------------- */

interface Unova {
  /** El bloque con las sumas de los demás, lo que mide y dónde está la suya. */
  sums: [number, number, number]
  /** Las marcas de la historia: su bloque, lo que mide y dónde empiezan. */
  events: [number, number, number]
  badges: number
  dex: number
}
const UNOVA: Unova[] = [
  // Blanco y Negro; Blanco 2 y Negro 2.
  { sums: [0x23f00, 0x8c, 0x23f9a], events: [0x20100, 0x3ec, 0x2037c], badges: 0x21204, dex: 0x21600 },
  { sums: [0x25f00, 0x94, 0x25fa2], events: [0x1ff00, 0x4e0, 0x2025e], badges: 0x21104, dex: 0x21400 }
]

const unova: SaveReader = (buf) => {
  check(buf.length >= 0x80000)
  const sealed = ([at, length, sum]: [number, number, number]): boolean => crc16Ccitt(buf.subarray(at, at + length)) === buf.readUInt16LE(sum)
  const second = sealed(UNOVA[1].sums)
  check(second || sealed(UNOVA[0].sums))
  const u = UNOVA[second ? 1 : 0]
  check(sealed([u.events[0], u.events[1], u.events[0] + u.events[1] + 2]))
  const facts: Facts = {}
  let caught = 0
  let seen = 0
  for (let species = 1; species <= 649; species++) {
    if (bit(buf, u.dex + 8, species - 1)) {
      caught++
      facts[`p${species}`] = 1
    }
    if ([0, 1, 2, 3].some((i) => bit(buf, u.dex + 0x5c + i * 0x54, species - 1))) seen++
  }
  return [{ ...facts, caught, seen, badges: onesIn(buf, u.badges, 1), dragons: many(facts.p643, facts.p644, facts.p646), finished: bit(buf, u.events[2], 2400) ? 1 : 0, second: second ? 1 : 0 }]
}

/* ------------------------------ Leyendas: Z-A ------------------------------ */

/** La máscara con la que los juegos de Switch tapan la partida: es la misma para todos. */
export const PAD = Buffer.from(
  'a092d10607db32a1ae01f5c51e844fe353ca37f4a7b04da018b7c297da5f532b75fa4816f8d48a6f6105f4e2fd04b5a30ffc4492cb32e61bb9b12e01b05653' +
    '36d2d1503dde5b2e0e52fddf2f7bca6350a4675d2317c052e1a6307c2bb670365b2a276933f5637b363f269ba3ed7a5300a448b3509e14a052de7e102b1b776e',
  'hex'
)
const SCALARS: Record<number, number> = { 3: 1, 8: 1, 12: 1, 9: 2, 13: 2, 10: 4, 14: 4, 16: 4, 11: 8, 15: 8, 17: 8 }
const DEX_ZA = 0x2d87be5c

/** La secuencia que tapa cada bloque, según su clave. */
export function stream(key: number): () => number {
  const next = (v: number): number => {
    let s = v
    s ^= s << 2
    s ^= s >>> 15
    s ^= s << 13
    return s >>> 0
  }
  let state = key
  for (let n = key; n; n = (n & (n - 1)) >>> 0) state = next(state)
  let i = 0
  return () => {
    const b = (state >>> (i * 8)) & 0xff
    i = (i + 1) & 3
    if (!i) state = next(state)
    return b
  }
}

const za: SaveReader = (buf) => {
  check(buf.length > 0x1000)
  const d = Buffer.from(buf.subarray(0, buf.length - 32))
  for (let i = 0; i < d.length; i++) d[i] ^= PAD[i % 127]
  // Un bloque detrás de otro: si la partida está entera, el último acaba justo al final.
  let dex: Buffer | undefined
  let at = 0
  while (at < d.length) {
    check(at + 5 <= d.length)
    const key = d.readUInt32LE(at)
    const byte = stream(key)
    const type = d[at + 4] ^ byte()
    const word = (from: number): number => {
      check(from + 4 <= d.length)
      const b = [0, 1, 2, 3].map((i) => d[from + i] ^ byte())
      return (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0
    }
    at += 5
    let length = 0
    if (type === 4) {
      length = word(at)
      at += 4
    } else if (type === 5) {
      const n = word(at)
      const size = SCALARS[d[at + 4] ^ byte()]
      check(size)
      length = n * size
      at += 5
    } else if (type !== 1 && type !== 2) {
      length = SCALARS[type]
      check(length)
    }
    check(at + length <= d.length)
    if (key === DEX_ZA) dex = Buffer.from(d.subarray(at, at + length)).map((b) => b ^ byte()) as Buffer
    at += length
  }
  // Una ficha por especie. La primera no es de ninguna, y detrás de la última sobra sitio.
  const SIZE = 0x84
  check(dex && dex.length >= SIZE * 2)
  const facts: Facts = { caught: 0, seen: 0, shiny: 0, mega: 0, alpha: 0 }
  for (let e = SIZE; e <= 1025 * SIZE && e + SIZE <= dex.length; e += SIZE) {
    if (dex.readUInt32LE(e)) facts.caught++
    if (dex.readUInt32LE(e + 4)) facts.seen++
    if (dex.readUInt32LE(e + 0x0c)) facts.shiny++
    if (dex[e + 0x10]) facts.mega++
    if (dex[e + 0x11]) facts.alpha++
  }
  return [facts]
}

/* ------------------------------ PokéPark Wii ------------------------------ */

/** La ficha de cada atracción, por el Pokémon que la lleva. En la de Bulbasaur participan 26 Pokémon; en las demás, 16. */
const RIDES = {
  absol: 0, rayquaza: 1, venusaur: 2, tangrowth: 3, dusknoir: 4, gyarados: 5, pelipper: 6, empoleon: 8, bastiodon: 9, rhyperior: 10, blaziken: 11, rotom: 12, salamence: 14, bulbasaur: 15
}
/** Los amigos que se pueden hacer. El 0 de la lista es el propio Pikachu. */
const PARK_FRIENDS = 193
const PARK_MEW = 170

const pokepark: SaveReader = (buf) => {
  const end = 0x3a20
  check(buf.length === end + 0x20 && crc32(buf.subarray(0, end)) === buf.readUInt32BE(end))
  // Las marcas de la historia van del bit más alto al más bajo.
  const story = (first: number, length = 1): number => {
    let value = 0
    for (let n = first; n < first + length; n++) value = value * 2 + ((buf[0x40 + (n >> 3)] >> (7 - (n & 7))) & 1)
    return value
  }
  const friend = (n: number): boolean => (buf[0x1a4 + n * 20] & 0x80) !== 0
  const friends = many(...Array.from({ length: PARK_FRIENDS }, (_, i) => friend(i + 1)))
  // Las cuatro ranuras tienen su fichero desde el principio, también las que no se usan.
  if (!friends && buf.subarray(0x40, 0x68).every((b) => b === 0)) return []
  let prisms = 0
  let records = 0
  let full = 0
  for (const [name, n] of Object.entries(RIDES)) {
    const at = 0x1148 + n * 0x144
    const runners = name === 'bulbasaur' ? 26 : 16
    const beaten = many(...Array.from({ length: runners }, (_, i) => buf.readUInt16BE(at + 0x14 + i * 12) & 1))
    if (buf.readUInt32BE(at) & 2) prisms++
    records += beaten
    if (beaten === runners) full++
  }
  return [
    {
      friends,
      prisms,
      // Las marcas superadas, con cada Pokémon, y las atracciones en las que ya no queda ninguna.
      records,
      full,
      mew: friend(PARK_MEW) ? 1 : 0,
      thunderbolt: story(132, 4),
      dash: story(136, 4),
      health: story(140, 4),
      irontail: story(144, 4),
      doubledash: story(246),
      // Las paradas del taxi de Drifblim, una por zona.
      taxis: ones(story(280, 8))
    }
  ]
}

export const pokemonReaders: Record<string, SaveReader> = { snap, letsgo, unova, za, pokepark }
