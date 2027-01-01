import { check, crc32, hashedTable, many, ones, type Facts, type SaveReader } from './bytes'

/** Las partidas de Super Mario 64, New Super Mario Bros. U, Super Mario Odyssey y Mario Kart World. */

/* --------------------------- Super Mario 64 --------------------------- */

const SM64_COURSES = ['bob', 'wf', 'jrb', 'ccm', 'bbh', 'hmc', 'lll', 'ssl', 'ddd', 'sl', 'wdw', 'ttm', 'thi', 'ttc', 'rr']

/** Cuatro partidas con dos huecos cada una. El segundo es el de los modos difíciles de algunos mods: no cuenta. */
const sm64: SaveReader = (buf) => {
  check(buf.length === 512)
  const out: Facts[] = []
  for (let file = 0; file < 4; file++) {
    const at = file * 0x70
    // El juego lo guarda al estilo de la consola; una copia hecha en otro sitio puede venir al revés.
    const big = buf.readUInt16BE(at + 0x34) === 0x4441
    if (!big && buf.readUInt16LE(at + 0x34) !== 0x4441) continue
    const flags = big ? buf.readUInt32BE(at + 8) : buf.readUInt32LE(at + 8)
    if (!(flags & 1)) continue
    const has = (n: number): boolean => ((flags >>> n) & 1) === 1
    const stars = (course: number): number => ones(buf[at + 0x0c + course] & 0x7f)
    const courses = SM64_COURSES.map((_, i) => stars(i))
    const sum = (list: number[]): number => list.reduce((a, b) => a + b, 0)
    const secret = sum(Array.from({ length: 10 }, (_, i) => stars(15 + i))) + many(has(24), has(25), has(26), has(27), has(28))
    const coins = [...buf.subarray(at + 0x25, at + 0x25 + 15)]
    out.push({
      ...Object.fromEntries(SM64_COURSES.map((name, i) => [`course.${name}`, courses[i]])),
      stars: sum(courses) + secret,
      courses: courses.filter((n) => n === 7).length,
      hundred: SM64_COURSES.filter((_, i) => buf[at + 0x0c + i] & 0x40).length,
      secret,
      toad: many(has(24), has(25), has(26)),
      mips: many(has(27), has(28)),
      wing: has(1) ? 1 : 0,
      metal: has(2) ? 1 : 0,
      vanish: has(3) ? 1 : 0,
      caps: many(has(1), has(2), has(3)),
      // La llave se guarda hasta que abres su puerta; después, queda la puerta abierta.
      bowser1: has(4) || has(6) ? 1 : 0,
      bowser2: has(5) || has(7) ? 1 : 0,
      slide: stars(18),
      coins: Math.max(...coins),
      allcoins: sum(coins)
    })
  }
  check(out.length)
  return out
}

/* ---------------------- New Super Mario Bros. U ---------------------- */

/** Dónde empieza cada mundo en la lista de niveles con monedas estrella, y cuántos hay. */
const NSMBU_WORLDS = [0, 8, 17, 26, 35, 47, 57, 67, 73, 82]
const NSMBU_FINAL = 72

/** Seis partidas: las tres primeras de la aventura de Mario y las otras tres de New Super Luigi U. */
const nsmbu: SaveReader = (buf) => {
  check(buf.length === 0xb134 && buf.toString('latin1', 0, 4) === 'RPSD')
  const out: Facts[] = []
  for (let slot = 0; slot < 6; slot++) {
    const at = 0x10 + slot * 0x204
    if (!buf[at] || crc32(buf.subarray(at, at + 0x200)) !== buf.readUInt32BE(at + 0x200)) continue
    const coins = (level: number): number => ones((buf[at + 0x124 + (level >> 1)] >> (level & 1 ? 4 : 0)) & 7)
    const who = slot < 3 ? '' : 'luigi.'
    const facts: Facts = {}
    let all = 0
    let whole = 0
    for (let world = 0; world < 9; world++) {
      let n = 0
      for (let level = NSMBU_WORLDS[world]; level < NSMBU_WORLDS[world + 1]; level++) n += coins(level)
      facts[`${who}w${world + 1}`] = n
      all += n
      if (n === (NSMBU_WORLDS[world + 1] - NSMBU_WORLDS[world]) * 3) whole++
    }
    out.push({ ...facts, [`${who}stars`]: all, [`${who}worlds`]: whole, [`${who}final`]: coins(NSMBU_FINAL), [`${who}lives`]: buf[at + 0x0c] })
  }
  check(out.length)
  return out
}

/* ------------------------- Super Mario Odyssey ------------------------- */

/** Un documento BYML (versión 3, al estilo de Switch): lo justo para sacar lo que hace falta. */
class Byml {
  private d: Buffer
  private keys: string[]
  private texts: string[]
  readonly root: number

  constructor(d: Buffer) {
    this.d = d
    check(d.length > 16 && d.toString('latin1', 0, 4) === 'YB\x03\0')
    this.keys = this.table(d.readUInt32LE(4))
    this.texts = this.table(d.readUInt32LE(8))
    this.root = d.readUInt32LE(12)
  }

  private table(at: number): string[] {
    const head = this.d.readUInt32LE(at)
    const n = head >>> 8
    check((head & 0xff) === 0xc2 && n < this.d.length / 4)
    return Array.from({ length: n }, (_, i) => {
      const from = at + this.d.readUInt32LE(at + 4 + i * 4)
      const to = this.d.indexOf(0, from)
      check(from < this.d.length && to >= from)
      return this.d.toString('utf8', from, to)
    })
  }

  /** Lo que hay en una lista: el tipo de cada cosa y dónde está su valor. */
  list(at: number): { type: number; at: number }[] {
    const head = this.d.readUInt32LE(at)
    const n = head >>> 8
    check((head & 0xff) === 0xc0 && n < this.d.length / 5)
    const values = at + 4 + Math.ceil(n / 4) * 4
    return Array.from({ length: n }, (_, i) => ({ type: this.d[at + 4 + i], at: values + i * 4 }))
  }

  /** Un valor de un objeto por su nombre. */
  get(at: number, name: string): { type: number; at: number } | undefined {
    const head = this.d.readUInt32LE(at)
    const n = head >>> 8
    check((head & 0xff) === 0xc1 && n < this.d.length / 8)
    for (let i = 0; i < n; i++) {
      const key = this.d.readUInt32LE(at + 4 + i * 8)
      if (this.keys[key & 0xffffff] === name) return { type: key >>> 24, at: at + 8 + i * 8 }
    }
    return undefined
  }

  word(at: number): number {
    return this.d.readUInt32LE(at)
  }

  number(at: number, name: string): number {
    const v = this.get(at, name)
    return v && (v.type === 0xd0 || v.type === 0xd1 || v.type === 0xd3) ? this.d.readInt32LE(v.at) : 0
  }

  items(at: number, name: string): { type: number; at: number }[] {
    const v = this.get(at, name)
    return v?.type === 0xc0 ? this.list(this.word(v.at)) : []
  }

  text(v: { type: number; at: number }): string {
    return v.type === 0xa0 ? (this.texts[this.word(v.at)] ?? '') : ''
  }
}

const smo: SaveReader = (buf) => {
  check(buf.length > 0x10 && buf.readUInt32LE(4) === 1 && buf.readUInt32LE(8) === buf.length && buf.readUInt32LE(12) <= buf.length - 16)
  check(crc32(buf.subarray(4)) === buf.readUInt32LE(0))
  const doc = new Byml(buf.subarray(16, 16 + buf.readUInt32LE(12)))
  const facts: Facts = {}
  let moons = 0
  for (const moon of doc.items(doc.root, 'ShineData')) {
    if (moon.type !== 0xc1) continue
    const at = doc.word(moon.at)
    if (!doc.number(at, 'IsGet')) continue
    moons++
    facts[`moon.${doc.number(at, 'UniqueId')}`] = 1
  }
  const owned = (name: string): number => new Set(doc.items(doc.root, name).map((v) => doc.text(v)).filter(Boolean)).size
  return [
    {
      ...facts,
      moons,
      coins: doc.number(doc.root, 'CoinNum'),
      allcoins: doc.number(doc.root, 'TotalCoinNum'),
      rope: doc.number(doc.root, 'JumpingRopeBestCount'),
      volley: doc.number(doc.root, 'VolleyballBestCount'),
      outfits: owned('ItemCloth'),
      hats: owned('ItemCap'),
      souvenirs: owned('ItemGift'),
      stickers: owned('ItemSticker')
    }
  ]
}

/* --------------------------- Mario Kart World --------------------------- */

const mkworld: SaveReader = (buf) => {
  const table = hashedTable(buf)
  /** Una lista de números: cuántos hay y, detrás, cada uno. */
  const list = (key: number): number[] => {
    const at = table.get(key)
    if (at === undefined || at + 4 > buf.length) return []
    const n = buf.readUInt32LE(at)
    check(at + 4 + n * 4 <= buf.length)
    return Array.from({ length: n }, (_, i) => buf.readUInt32LE(at + 4 + i * 4))
  }
  // Los que tienes van delante; el resto de la lista está a cero.
  const owned = (key: number): number => {
    const all = list(key)
    const end = all.indexOf(0)
    return end < 0 ? all.length : end
  }
  const on = (key: number): number => (table.get(key) ? 1 : 0)
  check(table.has(0x44850554) && table.has(0xb8a3ba35))
  return [
    {
      drivers: owned(0x44850554),
      vehicles: owned(0x1e849d5c),
      stickers: owned(0xb8a3ba35),
      special: list(0x55a6e00e)[15] ? 1 : 0,
      mirror: on(0x2f65471c),
      komirror: on(0x6264592b)
    }
  ]
}

export const marioReaders: Record<string, SaveReader> = { sm64, nsmbu, smo, mkworld }
