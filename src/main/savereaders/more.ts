import { createDecipheriv } from 'node:crypto'
import { bit, check, crc32Raw, many, onesIn, type Facts, type SaveReader } from './bytes'

/** Las partidas de Banjo-Kazooie, Metroid: Samus Returns, Animal Crossing: New Horizons y Hyrule Warriors: Age of Imprisonment. */

/* ---------------------------- Banjo-Kazooie ---------------------------- */

/** Los mundos por su número. El 6 es la guarida de Gruntilda, que tiene piezas de puzle pero no notas. */
const BK_WORLDS: Record<number, string> = { 1: 'mm', 2: 'ttc', 3: 'cc', 4: 'bgs', 5: 'fp', 6: 'lair', 7: 'gv', 8: 'ccw', 9: 'rbb', 10: 'mmm' }
/** Los que dan notas, como van guardados: el último, en los bits más bajos. */
const BK_NOTES = [1, 2, 3, 4, 5, 7, 8, 9, 10]

/** Tres partidas y un hueco de más, por el que van rotando. */
const bk: SaveReader = (buf) => {
  check(buf.length === 2048 || buf.length === 512)
  const slots = new Map<number, Facts>()
  for (let i = 0; i < 4; i++) {
    const at = i * 0x78
    const game = buf[at + 1]
    if (buf[at] !== 0x11 || game < 1 || game > 3) continue
    const flag = (n: number): boolean => bit(buf, at + 0x40, n)
    const jiggy = (n: number): boolean => bit(buf, at + 2 + ((n - 1) >> 3), n & 7)
    const facts: Facts = {}
    let notes = 0
    let scores = buf.readBigUInt64BE(at + 0x22)
    for (const world of [...BK_NOTES].reverse()) {
      const n = Number(scores & 0x7fn)
      scores >>= 7n
      if (n > 100) notes = NaN
      notes += n
      facts[`notes.${BK_WORLDS[world]}`] = n
    }
    // Más de cien notas en un mundo no puede ser: es otra cosa.
    if (Number.isNaN(notes)) continue
    for (const [world, name] of Object.entries(BK_WORLDS)) {
      facts[`jiggies.${name}`] = Array.from({ length: 10 }, (_, k) => jiggy((Number(world) - 1) * 10 + 1 + k)).filter(Boolean).length
    }
    const worlds = Object.entries(BK_WORLDS).filter(([world]) => world !== '6')
    slots.set(game, {
      ...facts,
      jiggies: onesIn(buf, at + 2, 13),
      honeycombs: onesIn(buf, at + 0x0f, 3),
      tokens: onesIn(buf, at + 0x12, 16),
      notes,
      perfect: worlds.filter(([, name]) => facts[`notes.${name}`] === 100 && facts[`jiggies.${name}`] === 10).length,
      moves: many(...Array.from({ length: 19 }, (_, n) => (buf.readUInt32BE(at + 0x6a) >>> n) & 1)),
      worlds: many(...Array.from({ length: 9 }, (_, n) => flag(0x31 + n))),
      doors: many(...Array.from({ length: 12 }, (_, n) => flag(0x3a + n))),
      seasons: many(flag(0x8b), flag(0x8c), flag(0x8d), flag(0x8e)),
      spells: many(flag(0x90), flag(0x91), flag(0x92), flag(0x93), flag(0x94)),
      cheato: many(flag(0xad), flag(0xae), flag(0xaf)),
      furnace: flag(0xa6) ? 1 : 0,
      health: flag(0xb9) ? 1 : 0,
      finished: flag(0xfc) ? 1 : 0
    })
  }
  check(slots.size)
  return [...slots.values()]
}

/* ------------------------ Metroid: Samus Returns ------------------------ */

const nameHash = (name: string): number => crc32Raw(Buffer.from(name), 0xffffffff)

/** Las secciones de un .bmssv: cada una, con sus datos por el resumen de su nombre. */
function bmssv(buf: Buffer): Map<number, Map<number, number>> {
  const ID = nameHash('ID')
  const out = new Map<number, Map<number, number>>()
  let at = 0
  const word = (): number => {
    check(at + 4 <= buf.length)
    at += 4
    return buf.readUInt32LE(at - 4)
  }
  const sections = word()
  check(sections > 0 && sections < 10_000)
  for (let s = 0; s < sections; s++) {
    const values = word()
    check(values < 100_000)
    const section = new Map<number, number>()
    for (let i = 0; i < values; i++) {
      const name = word()
      check(at < buf.length)
      const type = String.fromCharCode(buf[at++])
      if (type === 'b') section.set(name, buf[at++])
      else if (type === 'f') {
        check(at + 4 <= buf.length)
        section.set(name, buf.readFloatLE(at))
        at += 4
      } else if (type === 'i' || type === 'u') section.set(name, word())
      else if (type === 's') {
        const end = buf.indexOf(0, at)
        check(end >= at)
        at = end + 1
      } else {
        // Un bloque de datos: lo que ocupa y, detrás, los datos.
        check(type === 'c')
        const size = word()
        at += size
      }
    }
    out.set(section.get(ID) ?? 0, section)
  }
  // Detrás solo puede haber relleno.
  check(at <= buf.length && buf.length - at < 16 && buf.subarray(at).every((b) => b === 0))
  return out
}

const SAMUS_ABILITIES: Record<string, string> = {
  morphball: 'ITEM_MORPH_BALL', spiderball: 'ITEM_SPIDER_BALL', springball: 'ITEM_SPRING_BALL', highjump: 'ITEM_HIGH_JUMP_BOOTS', spacejump: 'ITEM_SPACE_JUMP',
  screwattack: 'ITEM_SCREW_ATTACK', varia: 'ITEM_VARIA_SUIT', gravity: 'ITEM_GRAVITY_SUIT', bomb: 'ITEM_WEAPON_BOMB', charge: 'ITEM_WEAPON_CHARGE_BEAM',
  ice: 'ITEM_WEAPON_ICE_BEAM', wave: 'ITEM_WEAPON_WAVE_BEAM', spazer: 'ITEM_WEAPON_SPAZER_BEAM', plasma: 'ITEM_WEAPON_PLASMA_BEAM', grapple: 'ITEM_WEAPON_GRAPPLE_BEAM',
  scan: 'ITEM_SPECIAL_ENERGY_SCANNING_PULSE', armor: 'ITEM_SPECIAL_ENERGY_ENERGY_SHIELD', burst: 'ITEM_SPECIAL_ENERGY_ENERGY_WAVE', drift: 'ITEM_SPECIAL_ENERGY_PHASE_DISPLACEMENT'
}

/** Lo de Samus, de los dos ficheros de una partida: `common.bmssv`, y `samus.bmssv` si está al lado. */
const samus: SaveReader = (buf, beside) => {
  const inventory = new Map<number, number>()
  const KEY = nameHash('PLAYER_INVENTORY')
  for (const source of [buf, beside]) {
    if (!source) continue
    let sections: Map<number, Map<number, number>>
    try {
      sections = bmssv(source)
    } catch (err) {
      if (source === buf) throw err
      continue
    }
    for (const [name, value] of sections.get(KEY) ?? []) inventory.set(name, Math.max(inventory.get(name) ?? 0, value))
  }
  const value = (name: string): number => inventory.get(nameHash(name)) ?? 0
  const life = value('ITEM_MAX_LIFE')
  check(life >= 99 && life <= 1099)
  const facts: Facts = {}
  for (const [fact, name] of Object.entries(SAMUS_ABILITIES)) if (value(name) > 0) facts[fact] = 1
  return [
    {
      ...facts,
      abilities: Object.keys(facts).length,
      beams: many(facts.ice, facts.wave, facts.spazer, facts.plasma),
      aeion: many(facts.scan, facts.armor, facts.burst, facts.drift),
      energy: Math.round((life - 99) / 100),
      missiles: value('ITEM_WEAPON_MISSILE_MAX'),
      supers: value('ITEM_WEAPON_SUPER_MISSILE_MAX'),
      powerbombs: value('ITEM_WEAPON_POWER_BOMB_MAX'),
      metroids: value('ITEM_METROID_COUNT'),
      baby: value('ITEM_BABY_HATCHLING') > 0 ? 1 : 0
    }
  ]
}
samus.beside = 'samus.bmssv'

/* -------------------- Animal Crossing: New Horizons -------------------- */

/** Dónde están los logros del propio juego, según la versión de la partida (la primera palabra de su cabecera). */
const ACNH_PLACES: [number, number][] = [
  [0x67, 0xcf70],
  ...[0x6d, 0x20006, 0x40002, 0x50001, 0x60001, 0x70001, 0x74001, 0x78001, 0x7c001, 0x7d001, 0x7e001, 0x80009].map((v): [number, number] => [v, 0xcf88]),
  [0xa0002, 0xe118]
]

/** El generador con el que el juego tapa sus partidas. */
function xorShift(seed: number): () => number {
  const step = (v: number, n: number): number => (Math.imul(0x6c078965, v ^ (v >>> 30)) + n) >>> 0
  let a = step(seed, 1)
  let b = step(a, 2)
  let c = step(b, 3)
  let d = step(c, 4)
  return () => {
    let t = a
    a = b
    b = c
    c = d
    t ^= t << 11
    t ^= t >>> 8
    d = (t ^ d ^ (d >>> 19)) >>> 0
    return d
  }
}

/** Con qué está tapada la partida: lo dice su propia cabecera, que va en otro fichero. */
export function acnhKey(header: Buffer): { key: Buffer; counter: Buffer } {
  const words = Array.from({ length: 128 }, (_, i) => header.readUInt32LE(0x100 + i * 4))
  const param = (i: number): Buffer => {
    const next = xorShift(words[words[i] & 0x7f])
    const roll = (words[words[i + 1] & 0x7f] & 0x7f & 0x0f) + 1
    for (let n = 0; n < roll * 2; n++) next()
    return Buffer.from(Array.from({ length: 16 }, () => next() >>> 24))
  }
  return { key: param(0), counter: param(2) }
}

/**
 * Los logros del propio juego, los de las millas Nook: cada uno tiene hasta seis metas, con la fecha de cada una. «n5» es
 * lo que llevas contado del logro 5; «a5», sus metas conseguidas, y «a5.2», cuándo llegó la segunda.
 */
const acnh: SaveReader = (buf, header) => {
  check(header && header.length >= 0x300)
  const place = ACNH_PLACES.find(([version]) => version === header.readUInt32LE(0))?.[1]
  check(place)
  const COUNT = 512
  const at = place + COUNT * 4 + COUNT * 6
  check(buf.length >= at + COUNT * 24)
  const { key, counter } = acnhKey(header)
  const open = createDecipheriv('aes-128-ctr', key, counter)
  const d = open.update(buf)
  const facts: Facts = {}
  for (let i = 0; i < COUNT; i++) {
    const counted = d.readUInt32LE(place + i * 4)
    if (counted) facts[`n${i}`] = counted
    const dates: number[] = []
    for (let m = 0; m < 6; m++) {
      const from = at + (i * 6 + m) * 4
      const [year, month, day] = [d.readUInt16LE(from), d[from + 2], d[from + 3]]
      if (!year && !month && !day) continue
      // Una fecha imposible es que la partida no se ha destapado bien.
      check(year >= 2000 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31)
      dates.push(new Date(year, month - 1, day, 12).getTime())
    }
    if (!dates.length) continue
    facts[`a${i}`] = dates.length
    dates.sort((a, b) => a - b).forEach((when, n) => (facts[`a${i}.${n + 1}`] = when))
  }
  return [facts]
}
acnh.beside = 'personalHeader.dat'

/* --------------- Hyrule Warriors: Age of Imprisonment --------------- */

/**
 * Las batallas de cada capítulo, por su número: la primera y la última. Con la del final, el juego marca también de la 28
 * a la 30.
 */
const AOI_CHAPTERS = [[0, 2], [3, 8], [9, 13], [14, 21], [22, 27]]

/**
 * La partida (DATA.BIN), que empieza en 0x100000. Cada batalla y cada encargo valen 1 (cerrado), 2 (disponible) o 3
 * (hecho): las batallas de la historia van primero, y los desafíos, desde la 100. De cada guerrero, su nivel: 0 si aún no
 * está. Detrás va la copia de la vez anterior, que no cuenta.
 */
const aoi: SaveReader = (buf) => {
  check(buf.length === 0x800000 && buf.readUInt32LE(0x100000) === 35)
  const states = (at: number, n: number): number[] => {
    const list = [...buf.subarray(at, at + n)]
    check(list.every((v) => v >= 1 && v <= 3))
    return list
  }
  const battles = states(0x100339, 330)
  const requests = states(0x1221ce, 587)
  const levels = Array.from({ length: 40 }, (_, i) => buf[0x102a8d + i * 104])
  check(levels.every((n) => n <= 100))
  const done = (from: number, to: number): number => battles.slice(from, to + 1).filter((v) => v === 3).length
  const facts: Facts = {}
  AOI_CHAPTERS.forEach(([from, to], i) => (facts[`chapter.${i + 1}`] = done(from, to) === to - from + 1 ? 1 : 0))
  return [
    {
      ...facts,
      finished: done(27, 27),
      heroes: levels.filter((n) => n > 0).length,
      // Agraston, Qia, Raphica y Ardi.
      sages: levels.slice(5, 9).filter((n) => n > 0).length,
      level: Math.max(...levels),
      'heroes.50': levels.filter((n) => n >= 50).length,
      'heroes.100': levels.filter((n) => n === 100).length,
      challenges: done(100, 329),
      requests: requests.filter((v) => v === 3).length,
      rupees: buf.readUInt32LE(0x100335)
    }
  ]
}

export const moreReaders: Record<string, SaveReader> = { bk, samus, acnh, aoi }
