// Pruebas sin Electron de los logros que salen de la partida (src/main/savefacts.ts y savereaders/):
//   node --import ./tests/ts-resolve.mjs tests/logros-partidas.mjs
// Las partidas son inventadas: se arman aquí, byte a byte, con lo justo para su lector. Ninguna sale de un juego.
import { spawn } from 'node:child_process'
import { createCipheriv } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const load = (path) => import(new URL(`../src/main/${path}.ts`, import.meta.url).href)
const { READERS, bestOf, clearSaveCache, expandPattern, readSaves } = await load('savefacts')
const B = await load('savereaders/bytes')
const { PAD, stream } = await load('savereaders/pokemon')
const { acnhKey } = await load('savereaders/more')

let ok = 0
let bad = 0
const check = (cond, what, detail = '') => {
  if (cond) ok++
  else {
    bad++
    console.log(`FALLA ${what}${detail ? ` — ${detail}` : ''}`)
  }
}
const eq = (a, b, what) => check(JSON.stringify(a) === JSON.stringify(b), what, `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`)
/** Los datos de `want`, tal como salen. */
const facts = (got, want, what) => eq(Object.fromEntries(Object.keys(want).map((k) => [k, got?.[k] ?? 0])), want, what)

/* ------------------------------ las cuentas ------------------------------ */
{
  // Los valores de siempre para «123456789» y los de MurmurHash3 con semilla 0.
  const digits = Buffer.from('123456789')
  eq(B.crc32(digits), 0xcbf43926, 'CRC-32')
  eq(B.crc16Arc(digits), 0xbb3d, 'CRC-16/ARC')
  eq(B.crc16Ccitt(digits), 0x29b1, 'CRC-16/CCITT')
  eq(['', 'a', 'hello', 'hello, world', 'The quick brown fox jumps over the lazy dog'].map(B.murmur3), [0, 0x3c2569b2, 0x248bfa47, 0x149bbb7f, 0x2e4ff723], 'MurmurHash3')
  eq([B.ones(0), B.ones(0xffffffff), B.ones(-1), B.ones(5)], [0, 32, 32, 2], 'bits de un número')
  eq([B.onesIn(Buffer.from([255, 1, 3]), 1, 2), B.onesIn(Buffer.from([1]), 0, 9)], [3, 1], 'bits de un tramo, también cortado')
  eq([B.bit(Buffer.from([0, 2]), 0, 9), B.bit(Buffer.from([0, 2]), 0, 8), B.bit(Buffer.from([1]), 0, 800)], [true, false, false], 'un bit')
}

/* ------------------------------ cada partida ------------------------------ */

const setBits = (buf, at, list) => list.forEach((n) => (buf[at + (n >> 3)] |= 1 << (n & 7)))
const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const flags = (list) => list.reduce((a, n) => (a | (1 << n)) >>> 0, 0)
/** De marcas sueltas a los enteros de 16 bits en que las guarda el juego. */
const words16 = (list, n) => range(n).map((i) => flags(list.filter((f) => f >> 4 === i).map((f) => f & 15)))

// Ocarina of Time: una partida nueva, una de niño y una con todo.
const OOT = {
  new: { health: 0x30, items: Array(24).fill(0xff), equipment: 0x1100, upgrades: 0, quest: 0, tokens: 0, events: [] },
  half: { health: 0x50, magic: 1, items: [0, 1, 2, 0xff, 0xff, 5, 6, 7, 9, ...Array(9).fill(0xff), 0x14, 0xff, 0xff, 0xff, 0xff, 0x24], equipment: 0x1131, upgrades: flags([3, 6, 14]), quest: flags([12, 13, 14, 18, 19, 20, 21]), tokens: 12, events: [0x8c, 0x8d, 0xd0, 0xd6] },
  full: {
    health: 0x140, magic: 1, double: 1, defense: 1, bgs: 1,
    items: [0, 1, 2, 3, 4, 5, 6, 8, 9, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x18, 0x20, 0x37, 0x2b],
    equipment: 0x7777, upgrades: 3 | (3 << 3) | (3 << 6) | (2 << 9) | (2 << 12) | (3 << 14), quest: 0x7fffff, tokens: 100,
    events: [0x18, 0x8c, 0x8d, 0x8e, 0x8f, 0xad, ...range(5, 0xbb), ...range(7, 0xd0)]
  }
}
const OOT_HALF = { hearts: 5, stones: 3, medals: 0, songs: 3, spells: 1, 'item.slingshot': 1, ocarina: 1, hookshot: 0, bottles: 1, bombbag: 1, strength: 1, bulletbag: 1, magic: 1, agony: 1, gerudo: 0, tokens: 12, truth: 0, epona: 0, frogs: 2, trials: 0, 'sword.kokiri': 1, 'sword.master': 0, shields: 2 }
const soh = (s, file = {}) => {
  const base = {
    healthCapacity: s.health, isMagicAcquired: s.magic ?? 0, isDoubleMagicAcquired: s.double ?? 0, isDoubleDefenseAcquired: s.defense ?? 0, bgsFlag: s.bgs ?? 0,
    inventory: { items: s.items, equipment: s.equipment, upgrades: s.upgrades, questItems: s.quest, gsTokens: s.tokens }, eventChkInf: words16(s.events, 14), isMasterQuest: false
  }
  return Buffer.from(JSON.stringify({ fileType: 0, sections: { base: { data: base } }, ...file }))
}
const oot3d = (s) => {
  const b = Buffer.alloc(0x14dc)
  b.write('ZELDAZ', 0x30, 'latin1')
  b.writeUInt16LE(s.health, 0x42)
  ;[s.magic, s.double, s.defense, s.bgs].forEach((v, i) => (b[[0x4e, 0x50, 0x51, 0x52][i]] = v ?? 0))
  b.set(s.items, 0x8c)
  b.writeUInt16LE(s.equipment, 0xb6)
  b.writeUInt32LE(s.upgrades, 0xb8)
  b.writeUInt32LE(s.quest, 0xbc)
  b.writeInt16LE(s.tokens, 0xe8)
  words16(s.events, 14).forEach((v, i) => b.writeUInt16LE(v, 0xeec + i * 2))
  return b
}

/** Una tabla con el resumen del nombre de cada dato, y detrás las listas a las que apuntan algunos. */
const table = (rows, lists = []) => {
  const end = 0x20 + (rows.length + lists.length) * 8
  const b = Buffer.alloc(end + lists.reduce((n, [, l]) => n + 4 + l.length * 4, 0))
  b.writeUInt32LE(0x01020304, 0)
  b.writeUInt32LE(end, 8)
  let at = 0x20
  for (const [key, value] of rows) at = b.writeUInt32LE(value, b.writeUInt32LE(key, at))
  let to = end
  for (const [key, list] of lists) {
    at = b.writeUInt32LE(to, b.writeUInt32LE(key, at))
    to = b.writeUInt32LE(list.length, to)
    for (const v of list) to = b.writeUInt32LE(v, to)
  }
  return b
}
const LONGSHOT_ITEMS = `Item_Stone_Forest Item_Stone_Fire Item_Stone_Water Item_Medal_Forest Item_Medal_Fire Item_Medal_Water Item_Medal_Spirit Item_Medal_Shadow Item_Medal_Light
  Item_Melody_ForestMinuet Item_Melody_FireBolero Item_Melody_WaterSerenade Item_Melody_SpiritRequiem Item_Melody_ShadowNocturne Item_Melody_LightPrelude Item_Melody_ZeldaLullaby
  Item_Melody_EponaSong Item_Melody_SariaSong Item_Melody_SunSong Item_Melody_TimeSong Item_Melody_StormSong Weapon_Range_Bow Item_Hammer Armor_GlassTruth Item_DinFire Item_FaroreWind
  Item_NayruLove Item_Arrow_Fire Item_Arrow_Ice Item_Arrow_Light Weapon_Sword_Master Weapon_Sword_Biggoron Weapon_Shield_Mirror Armor_Adult_Goron Armor_Adult_Zora Armor_Adult_HeavyBoot
  Armor_Adult_HoverBoot Item_FairyBless_DefenseDouble Item_Token_Gerudo Armor_Child_Mask_Truth Item_Longshot Item_Ocarina_Time Item_Quiver_Large Item_BombBag_Large Item_BulletBag_Large
  Armor_Adult_Gauntlet_Gold Item_Scale_Gold Item_Wallet_Large Item_FairyBless_MPDouble`.split(/\s+/)
const longshot = ({ life = 12, items = [], epona, clear }) =>
  table([
    ['PlayerStatus.MaxLife', life], ['IsGameClear', clear ? 1 : 0], ['Step_Get_Epona', epona ? B.murmur3('Complete') : B.murmur3('NotStarted')],
    ...items.map((i) => [`IsGet.${i}`, 1]), ['IsGet.Item_Hookshot', items.length ? 1 : 0]
  ].map(([name, v]) => [B.murmur3(name), v]))

// Majora's Mask.
const MM = {
  new: { health: 0x30, items: Array(48).fill(0xff), gear: 0x11, upgrades: 0, quest: 0, owls: 0, week: [] },
  half: { health: 0x70, magic: 1, items: [0, 1, 0xff, 0xff, 0xff, 6, 7, 0x0f, 0x12, 0x15, ...Array(14).fill(0xff), 0x32, 0x33, 0x39, ...Array(21).fill(0xff)], gear: 0x12, upgrades: flags([0, 3, 12]), quest: flags([0, 1, 6, 7, 12, 13, 14, 15]), owls: 0b1000000111, week: [] },
  full: {
    health: 0x140, magic: 1, double: 1, defense: 1, done: 1, items: [...range(17), 0x12, 0x13, 0x16, 0x18, 0x20, 0x27, 0xff, ...range(24, 0x32)],
    gear: 0x23, upgrades: 3 | (3 << 3) | (2 << 12), quest: flags([0, 1, 2, 3, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 18]), owls: 0xffff, week: [[23, 0x02]]
  }
}
const MM_HALF = { hearts: 7, remains: 2, songs: 6, masks: 3, transformations: 2, bottles: 2, sword: 2, shield: 1, quiver: 1, bombbag: 1, wallet: 1, magic: 1, defense: 0, spin: 0, notebook: 0, owls: 4, arrows: 0, greatfairies: 1, 'item.hookshot': 1, 'mask.bunny': 1, 'mask.zora': 0 }
const weekOf = (s) => {
  const week = Buffer.alloc(100)
  s.week.forEach(([byte, mask]) => (week[byte] |= mask))
  return week
}
const ship2Save = (s, type = 0) => ({
  save: {
    shipSaveInfo: { saveType: type, fileCompletedAt: s.done ? 1766923200 : 0 },
    saveInfo: {
      playerData: { healthCapacity: s.health, isMagicAcquired: s.magic ?? 0, isDoubleMagicAcquired: s.double ?? 0, doubleDefense: s.defense ?? 0, owlActivationFlags: s.owls },
      equips: { equipment: s.gear }, inventory: { items: s.items, upgrades: s.upgrades, questItems: s.quest }, weekEventReg: [...weekOf(s)]
    }
  }
})
const ship2 = (s, owl) => Buffer.from(JSON.stringify({ type: '2S2H_SAVE', version: 9, newCycleSave: ship2Save(s), ...(owl ? { owlSave: owl } : {}) }))
/** Una partida del cartucho de Nintendo 64 en una página, con su suma. */
const mm64Put = (b, page, s, length = 0x100c) => {
  const at = page * 0x80
  b.write('ZELDA3', at + 0x24, 'latin1')
  b.writeInt16BE(s.health, at + 0x34)
  ;[s.magic, s.double, s.defense].forEach((v, i) => (b[at + 0x40 + i] = v ?? 0))
  b.writeUInt16BE(s.owls, at + 0x46)
  b.writeUInt16BE(s.gear, at + 0x6c)
  b.set(s.items, at + 0x70)
  b.writeUInt32BE(s.upgrades, at + 0xb8)
  b.writeUInt32BE(s.quest, at + 0xbc)
  b.set(weekOf(s), at + 0xef8)
  b.writeUInt16BE(0, at + 0x100a)
  b.writeUInt16BE(b.subarray(at, at + length).reduce((a, v) => a + v, 0) & 0xffff, at + 0x100a)
}
const mm64 = (s) => {
  const b = Buffer.alloc(0x20000)
  mm64Put(b, 0, s)
  mm64Put(b, 0x40, s)
  return b
}
// Con la cabecera y el tamaño que tiene el fichero de verdad.
const mm3d = (s) => {
  const file = Buffer.alloc(0x13618)
  file.write('MJR\x08', 0, 'latin1')
  file.writeUInt32LE(file.length, 4)
  const b = file.subarray(8)
  b.writeUInt16LE(s.health, 0x132)
  ;[s.magic, s.double, s.defense].forEach((v, i) => (b[0x13e + i] = v ?? 0))
  b.writeUInt16LE(s.owls, 0x144)
  b.writeUInt16LE(s.gear, 0x172)
  b.fill(0xff, 0x174, 0x1ab)
  b.set(s.items, 0x174)
  b.writeUInt32LE(s.upgrades, 0x1ec)
  b.writeUInt32LE(s.quest, 0x1f0)
  b.set(weekOf(s), 0x1248)
  return file
}

// Link's Awakening.
const las = ({ life = 12, set = [], trade = 0 } = {}) => {
  const b = Buffer.alloc(0x5ee0)
  b.writeUInt32LE(0x0e, 0)
  b.writeUInt16LE(life, 0x34)
  for (const [at, bits] of set) setBits(b, at, bits)
  b[0x555a] = trade
  // La suma, con su propio hueco todavía a cero.
  b.writeUInt32LE(B.crc32Raw(b.subarray(0xe0), 0xedb88320), 0x5ec4)
  return b
}

// Super Mario 64: hasta cuatro partidas de dos huecos.
const sm64 = (files, little) => {
  const b = Buffer.alloc(512)
  files.forEach((f, i) => {
    if (!f) return
    const at = i * 0x70
    const u32 = (v, to) => (little ? b.writeUInt32LE(v, to) : b.writeUInt32BE(v, to))
    const u16 = (v, to) => (little ? b.writeUInt16LE(v, to) : b.writeUInt16BE(v, to))
    u32(f.flags, at + 8)
    b.set(f.stars ?? [], at + 0x0c)
    b.set(f.coins ?? [], at + 0x25)
    u16(0x4441, at + 0x34)
  })
  return b
}
const SM64_FULL = { flags: flags([0, 1, 2, 3, 6, 7, 24, 25, 26, 27, 28]), stars: [...Array(15).fill(0x7f), 1, 1, 1, 3, 1, 1, 1, 1, 1, 0], coins: [136, 141, 104, 154, 151, 139, 133, 136, 106, 127, 152, 137, 191, 128, 146] }

// New Super Mario Bros. U: tres partidas de Mario y tres de Luigi.
const nsmbu = (slots) => {
  const b = Buffer.alloc(0xb134)
  b.write('RPSD', 0, 'latin1')
  slots.forEach((s, i) => {
    if (!s) return
    const at = 0x10 + i * 0x204
    b[at] = 1
    b[at + 0x0c] = s.lives ?? 5
    for (const level of s.levels ?? []) b[at + 0x124 + (level >> 1)] |= (s.coins ?? 7) << (level & 1 ? 4 : 0)
    b.writeUInt32BE(B.crc32(b.subarray(at, at + 0x200)), at + 0x200)
  })
  return b
}

// Super Mario Odyssey: un documento BYML con su cabecera.
const byml = (root) => {
  const keys = new Set()
  const texts = new Set()
  const walk = (v) => {
    if (typeof v === 'string') texts.add(v)
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) keys.add(k), walk(x)
  }
  walk(root)
  const sorted = [[...keys].sort(), [...texts].sort()]
  const parts = [Buffer.from([0x59, 0x42, 3, 0, ...Array(12).fill(0)])]
  let size = 16
  const put = (buf) => {
    const at = size
    const pad = (4 - (buf.length % 4)) % 4
    parts.push(buf, Buffer.alloc(pad))
    size += buf.length + pad
    return at
  }
  const words = (list) => Buffer.concat(list.map((v) => { const w = Buffer.alloc(4); w.writeUInt32LE(v >>> 0); return w }))
  sorted.forEach((list, i) => {
    const bodies = list.map((s) => Buffer.from(s + '\0'))
    let from = 4 + (list.length + 1) * 4
    const offsets = [...bodies, Buffer.alloc(0)].map((s) => ((from += s.length), from - s.length))
    parts[0].writeUInt32LE(put(Buffer.concat([words([0xc2 | (list.length << 8), ...offsets]), ...bodies])), 4 + i * 4)
  })
  const value = (v) => (typeof v === 'boolean' ? [0xd0, v ? 1 : 0] : typeof v === 'number' ? [0xd1, v] : typeof v === 'string' ? [0xa0, sorted[1].indexOf(v)] : [Array.isArray(v) ? 0xc0 : 0xc1, node(v)])
  const node = (v) => {
    if (Array.isArray(v)) {
      const list = v.map(value)
      const types = Buffer.alloc(Math.ceil(list.length / 4) * 4)
      types.set(list.map(([t]) => t))
      return put(Buffer.concat([words([0xc0 | (list.length << 8)]), types, words(list.map(([, x]) => x))]))
    }
    const list = Object.entries(v).map(([k, x]) => [sorted[0].indexOf(k), ...value(x)]).sort((a, b) => a[0] - b[0])
    return put(words([0xc1 | (list.length << 8), ...list.flatMap(([k, t, x]) => [k | (t << 24), x])]))
  }
  parts[0].writeUInt32LE(node(root), 12)
  return Buffer.concat(parts)
}
const smo = (root, padding = 64) => {
  const doc = byml(root)
  const b = Buffer.concat([Buffer.alloc(16), doc, Buffer.alloc(padding)])
  ;[1, b.length, doc.length].forEach((v, i) => b.writeUInt32LE(v, 4 + i * 4))
  b.writeUInt32LE(B.crc32(b.subarray(4)), 0)
  return b
}
const moon = (id, got = true) => ({ IsGet: got, UniqueId: id, StageName: 'CapWorldHomeStage' })
const named = (prefix, n) => range(n).map((i) => `${prefix}${i}`)

// Mario Kart World: las listas llevan lo que tienes delante, y el resto a cero.
const LIST = (owned, size) => [...range(owned, 1), ...Array(size - owned).fill(0)]
const mkworld = ({ drivers = 24, vehicles = 10, stickers = 0, special = 0, mirror = 0, ko = 0 } = {}) =>
  table([[0x2f65471c, mirror], [0x6264592b, ko]], [[0x44850554, LIST(drivers, 200)], [0x1e849d5c, LIST(vehicles, 60)], [0xb8a3ba35, LIST(stickers, 1200)], [0x55a6e00e, range(16).map((i) => (i === 15 ? special : 1))]])

// Pokémon Snap: una foto por Pokémon y una por señal.
const snap = ({ photos = [], points = 0, course = 0, items = 0, story = 0 } = {}) => {
  const b = Buffer.alloc(0x20000)
  b.write('HAL_SNAP_V1.0-1', 0x10, 'latin1')
  for (let i = 0; i < 69; i++) b.writeInt32BE(photos.includes(i) ? 7 : -1, 0x180 + i * 0x3a0 + 4)
  for (const i of photos) b.writeInt32BE(points, 0x6c + i * 4)
  b[0x64] = course << 5
  b[0x66] = items
  b[0x67] = story
  return b
}

// Let's Go, Pikachu! / Eevee!
const LETSGO_LENGTH = { 2: [0x1000, 0x168], 3: [0x1200, 0x1800], 4: [0x2a00, 0x20e8] }
const letsgo = ({ caught = [], seen = caught, system = [], red, titles = 1, game = 42 } = {}) => {
  const b = Buffer.alloc(0x100000)
  b[0x1004] = game
  setBits(b, 0x21b0, system)
  if (red) setBits(b, 0x21a0, [2176])
  setBits(b, 0x2498, range(titles))
  setBits(b, 0x2a88, caught.map((n) => n - 1))
  seen.forEach((n, i) => setBits(b, 0x2af0 + (i % 4) * 0x8c, [n - 1]))
  b.write('FEEB', 0xb8610, 'latin1')
  for (const [n, [at, length]] of Object.entries(LETSGO_LENGTH)) {
    const row = 0xb8614 + Number(n) * 8
    b.writeUInt32LE(length, row)
    b.writeUInt16LE(Number(n), row + 4)
    b.writeUInt16LE(B.crc16Arc(b.subarray(at, at + length)), row + 6)
  }
  return b
}

// Blanco y Negro, y Blanco 2 y Negro 2.
const unova = ({ second, badges = 0, caught = [], seen = caught, finished } = {}) => {
  const b = Buffer.alloc(0x80000)
  const [sums, events, story, medals, dex] = second ? [[0x25f00, 0x94, 0x25fa2], [0x1ff00, 0x4e0, 0x203e2], 0x2025e, 0x21104, 0x21400] : [[0x23f00, 0x8c, 0x23f9a], [0x20100, 0x3ec, 0x204ee], 0x2037c, 0x21204, 0x21600]
  if (finished) setBits(b, story, [2400])
  b[medals] = (1 << badges) - 1
  setBits(b, dex + 8, caught.map((n) => n - 1))
  seen.forEach((n, i) => setBits(b, dex + 0x5c + (i % 4) * 0x54, [n - 1]))
  for (const [at, length, sum] of [events, sums]) b.writeUInt16LE(B.crc16Ccitt(b.subarray(at, at + length)), sum)
  return b
}

// Leyendas: Z-A: un bloque detrás de otro, cada uno tapado con su clave, y todo con la misma máscara.
const za = (rows, more = []) => {
  // Lo que mide en una partida de verdad: no es un número exacto de fichas. Lo que no es de ninguna especie no cuenta.
  const dex = Buffer.alloc(159848)
  dex.fill(1, 0, 0x84)
  dex.fill(1, 1026 * 0x84)
  rows.forEach((r, i) => {
    const at = (i + 1) * 0x84
    ;[r.caught, r.seen ?? r.caught, 0, r.shiny].forEach((v, k) => b32(dex, at + k * 4, v ? 1 : 0))
    dex[at + 0x10] = r.mega ? 1 : 0
    dex[at + 0x11] = r.alpha ? 1 : 0
  })
  const block = (key, type, body) => {
    const next = stream(key)
    const head = Buffer.alloc(4)
    head.writeUInt32LE(key)
    return Buffer.concat([head, Buffer.from([...[type], ...body].map((v) => v ^ next()))])
  }
  const sized = (data) => { const n = Buffer.alloc(4); n.writeUInt32LE(data.length); return [...n, ...data] }
  // Un sí, un número, una lista de tres números de 16 bits, la Pokédex y un objeto vacío.
  const plain = Buffer.concat([block(0x11111111, 2, []), block(0xdeadbeef, 10, [1, 2, 3, 4]), block(0x0badf00d, 5, [3, 0, 0, 0, 9, 1, 0, 2, 0, 3, 0]), ...more, block(0x2d87be5c, 4, sized(dex)), block(0xffffffff, 4, sized([]))])
  return Buffer.concat([plain.map((v, i) => v ^ PAD[i % 127]), Buffer.alloc(32, 7)])
}
const b32 = (buf, at, v) => buf.writeUInt32LE(v, at)

// Banjo-Kazooie: tres partidas que van rotando por cuatro huecos.
const bk = (slots) => {
  const b = Buffer.alloc(2048)
  slots.forEach((s, i) => {
    if (!s) return
    const at = i * 0x78
    b[at] = 0x11
    b[at + 1] = s.game
    for (const n of s.jiggies ?? []) b[at + 2 + ((n - 1) >> 3)] |= 1 << (n & 7)
    setBits(b, at + 0x0f, range(s.honeycombs ?? 0))
    setBits(b, at + 0x12, range(s.tokens ?? 0))
    b.writeBigUInt64BE((s.notes ?? Array(9).fill(0)).reduce((a, n) => (a << 7n) | BigInt(n), 0n), at + 0x22)
    setBits(b, at + 0x40, s.flags ?? [])
    b.writeUInt32BE(s.moves ?? 0, at + 0x6a)
  })
  return b
}

// Metroid: Samus Returns: secciones de datos con su tipo.
const hash = (name) => B.crc32Raw(Buffer.from(name), 0xffffffff)
const bmssv = (sections, tail = 0) => {
  const out = []
  const word = (v) => out.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24)
  word(sections.length)
  for (const rows of sections) {
    word(rows.length)
    for (const [name, type, value] of rows) {
      word(hash(name))
      out.push(type.charCodeAt(0))
      if (type === 'b') out.push(value)
      else if (type === 'f') out.push(...new Uint8Array(new Float32Array([value]).buffer))
      else if (type === 's') out.push(...Buffer.from(value + '\0'))
      else if (type === 'c') word(value.length), out.push(...value)
      else word(value)
    }
  }
  return Buffer.from([...out, ...Array(tail).fill(0)])
}
const SAMUS = `MORPH_BALL SPIDER_BALL SPRING_BALL HIGH_JUMP_BOOTS SPACE_JUMP SCREW_ATTACK VARIA_SUIT GRAVITY_SUIT WEAPON_BOMB WEAPON_CHARGE_BEAM WEAPON_ICE_BEAM WEAPON_WAVE_BEAM WEAPON_SPAZER_BEAM
  WEAPON_PLASMA_BEAM WEAPON_GRAPPLE_BEAM SPECIAL_ENERGY_SCANNING_PULSE SPECIAL_ENERGY_ENERGY_SHIELD SPECIAL_ENERGY_ENERGY_WAVE SPECIAL_ENERGY_PHASE_DISPLACEMENT`.split(/\s+/)
const samus = ({ life = 99, items = [], missiles = 24, supers = 0, bombs = 0, metroids = 0, baby = 0 } = {}, tail = 0) =>
  bmssv([
    [['ID', 'u', hash('GAME')], ['NAME', 's', 'SAMUS'], ['DATA', 'c', [1, 2, 3]], ['ON', 'b', 1]],
    [['ID', 'u', hash('PLAYER_INVENTORY')], ['ITEM_MAX_LIFE', 'f', life], ['ITEM_WEAPON_MISSILE_MAX', 'f', missiles], ['ITEM_WEAPON_SUPER_MISSILE_MAX', 'f', supers], ['ITEM_WEAPON_POWER_BOMB_MAX', 'f', bombs], ['ITEM_METROID_COUNT', 'f', metroids], ['ITEM_BABY_HATCHLING', 'f', baby], ...items.map((i) => [`ITEM_${i}`, 'f', 1])]
  ], tail)

// Animal Crossing: New Horizons: la partida, cifrada con lo que dice su cabecera.
const acnhHeader = (version = 0xa0002, seed = 1) => {
  const h = Buffer.alloc(0x300)
  h.writeUInt32LE(version, 0)
  for (let i = 0; i < 128; i++) h.writeUInt32LE((Math.imul(seed + i, 0x9e3779b1) ^ (i << 3)) >>> 0, 0x100 + i * 4)
  return h
}
const acnh = (goals, header = acnhHeader(), place = 0xe118) => {
  const plain = Buffer.alloc(0x20000)
  for (const [n, count, dates = []] of goals) {
    plain.writeUInt32LE(count, place + n * 4)
    dates.forEach(([y, m, d], i) => {
      const at = place + 512 * 10 + (n * 6 + i) * 4
      plain.writeUInt16LE(y, at)
      plain[at + 2] = m
      plain[at + 3] = d
    })
  }
  const { key, counter } = acnhKey(header)
  return createCipheriv('aes-128-ctr', key, counter).update(plain)
}

// PokéPark Wii: los amigos por su número, las marcas de la historia por su bit y las fichas de las atracciones.
const PARK_RIDES = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15]
const pokepark = ({ friends = [], story = [], prisms = [], records = [] } = {}) => {
  const b = Buffer.alloc(0x3a40)
  b.writeUInt32BE(0x00070000, 0)
  for (let n = 0; n < 200; n++) {
    b.writeUInt32BE(0x01010000, 0x1a4 + n * 20 + 16)
    if (friends.includes(n)) b.writeUInt32BE(0x80000000, 0x1a4 + n * 20)
  }
  for (const n of story) b[0x40 + (n >> 3)] |= 0x80 >> (n & 7)
  for (const n of prisms) b.writeUInt32BE(3, 0x1148 + n * 0x144)
  for (const [n, i] of records) b.writeUInt16BE(1, 0x1148 + n * 0x144 + 0x14 + i * 12)
  b.writeUInt32BE(B.crc32(b.subarray(0, 0x3a20)), 0x3a20)
  return b
}

// Hyrule Warriors: Age of Imprisonment: las batallas y los encargos hechos, por su número, y el nivel de cada guerrero.
const aoi = ({ battles = [], requests = [], levels = [3, 1], rupees = 500 } = {}) => {
  const b = Buffer.alloc(0x800000)
  b.writeUInt32LE(35, 0x100000)
  b.writeUInt32LE(rupees, 0x100335)
  b.fill(1, 0x100339, 0x100339 + 330).fill(1, 0x1221ce, 0x1221ce + 587)
  for (const n of battles) b[0x100339 + n] = 3
  for (const n of requests) b[0x1221ce + n] = 3
  levels.forEach((n, i) => (b[0x102a8d + i * 104] = n))
  return b
}

/** Cada juego: una partida recién empezada y una con todo. */
const saves = {
  soh: { new: soh(OOT.new), full: soh(OOT.full) },
  oot3d: { new: oot3d(OOT.new), full: oot3d(OOT.full) },
  longshot: { new: longshot({}), full: longshot({ life: 80, items: LONGSHOT_ITEMS, epona: true, clear: true }) },
  '2ship': { new: ship2(MM.new), full: ship2(MM.full) },
  mm64: { new: mm64(MM.new), full: mm64(MM.full) },
  mm3d: { new: mm3d(MM.new), full: mm3d(MM.full) },
  las: {
    new: las(),
    full: las({ life: 80, trade: 14, set: [[0x5568, range(16)], [0x556c, range(15)], [0x555c, range(8)], [0x555b, range(3)], [0x5548, range(50)], [0x5550, range(32)], [0x5582, range(5)], [0x55a8, range(10)]] })
  },
  sm64: { new: sm64([{ flags: 1 }]), full: sm64([SM64_FULL]) },
  nsmbu: { new: nsmbu([{}, , , {}]), full: nsmbu([{ lives: 99, levels: range(82) }, , , { lives: 99, levels: range(82) }]) },
  smo: {
    new: smo({ ShineData: [], CoinNum: 0, TotalCoinNum: 0, ItemCap: ['Mario'], ItemCloth: ['Mario'], ItemGift: [], ItemSticker: [] }),
    full: smo({
      ShineData: [...range(880, 1).map((i) => moon(i)), moon(1119), moon(1055), moon(1061)], CoinNum: 9999, TotalCoinNum: 30000, JumpingRopeBestCount: 120, VolleyballBestCount: 101,
      ItemCap: named('Cap', 41), ItemCloth: named('Cloth', 42), ItemGift: named('Gift', 26), ItemSticker: named('Sticker', 17)
    })
  },
  mkworld: { new: mkworld(), full: mkworld({ drivers: 155, vehicles: 40, stickers: 1010, special: 1, mirror: 1, ko: 1 }) },
  snap: { new: snap(), full: snap({ photos: range(69), points: 4000, course: 6, items: 0xe4, story: 0x88 }) },
  letsgo: { new: letsgo({ caught: [25] }), full: letsgo({ caught: range(151, 1), system: range(21), red: true, titles: 154 }) },
  unova: { new: unova(), full: unova({ badges: 8, caught: range(649, 1), finished: true }) },
  za: { new: za([{ caught: 1 }]), full: za(range(232).map((i) => ({ caught: 1, mega: i < 60, alpha: i < 120, shiny: i < 25 }))) },
  pokepark: {
    new: pokepark({ friends: [0, 137], story: [25] }),
    full: pokepark({
      friends: range(194), story: [134, 135, 138, 139, 142, 143, 146, 147, 246, ...range(8, 280)], prisms: PARK_RIDES,
      records: PARK_RIDES.flatMap((n) => range(n === 15 ? 26 : 16).map((i) => [n, i]))
    })
  },
  bk: {
    new: bk([{ game: 1 }]),
    full: bk([{ game: 1, jiggies: range(100, 1), honeycombs: 24, tokens: 116, notes: Array(9).fill(100), moves: 0xfffff, flags: [...range(9, 0x31), ...range(12, 0x3a), ...range(4, 0x8b), ...range(5, 0x90), 0xa6, 0xad, 0xae, 0xaf, 0xb9, 0xfc] }])
  },
  samus: { new: samus(), full: samus({ life: 1099, items: SAMUS, missiles: 250, supers: 25, bombs: 14, metroids: 40, baby: 1 }) },
  acnh: { beside: acnhHeader(), new: acnh([]), full: acnh(range(100).map((n) => [n, 2_000_000, range(6, 1).map((m) => [2024, m, 10 + m])])) },
  aoi: { new: aoi({ battles: [0, 1], requests: [0] }), full: aoi({ battles: range(330), requests: range(587), levels: Array(19).fill(100), rupees: 99999 }) }
}

eq(Object.keys(saves).sort(), Object.keys(READERS).sort(), 'hay una partida de prueba por lector')
const read = (reader, buf, beside = saves[reader].beside) => READERS[reader](buf, beside)
/** Lo mismo que hace readSaves con una partida que no se entiende. */
const tolerant = (reader, buf, beside) => {
  try {
    return read(reader, buf, beside)
  } catch {
    return []
  }
}

/* ------------------------------ lo que dice cada una ------------------------------ */
{
  facts(read('soh', soh(OOT.half))[0], { ...OOT_HALF, master: 0 }, 'soh: una a medias')
  facts(read('oot3d', oot3d(OOT.half))[0], OOT_HALF, 'oot3d: la misma, igual')
  const all = { hearts: 20, stones: 3, medals: 6, songs: 12, spells: 3, arrows: 3, shields: 3, hookshot: 2, ocarina: 2, bottles: 4, quiver: 3, bombbag: 3, strength: 3, scale: 2, wallet: 2, bulletbag: 3, magic: 2, defense: 1, tokens: 100, frogs: 7, trials: 6 }
  facts(read('soh', saves.soh.full)[0], all, 'soh: con todo')
  facts(read('oot3d', saves.oot3d.full)[0], all, 'oot3d: con todo')
  facts(read('soh', soh({ ...OOT.full, bgs: 0 }))[0], { 'sword.biggoron': 0 }, 'soh: el cuchillo de los goron no es la espada')
  eq(tolerant('soh', soh(OOT.full, { fileType: 1 })), [], 'soh: una del aleatorizador no cuenta')
  const old = (entrances) => soh(OOT.full, { fileType: undefined, sections: { ...JSON.parse(soh(OOT.full)).sections, randomizer: { data: { entrances } } } })
  eq([tolerant('soh', old([1])).length, tolerant('soh', old([])).length], [0, 1], 'soh: lo mismo en las de versiones antiguas')
  eq(tolerant('soh', soh({ ...OOT.new, health: 0x200 })), [], 'soh: 32 corazones no pueden ser')

  facts(read('longshot', longshot({ life: 24, items: ['Item_Stone_Forest', 'Item_Melody_ZeldaLullaby', 'Weapon_Sword_Kokiri'] }))[0], { hearts: 6, stones: 1, songs: 1, hookshot: 1, 'sword.kokiri': 1, 'sword.master': 0, ocarina: 0, epona: 0, finished: 0 }, 'longshot: una a medias')
  facts(read('longshot', saves.longshot.full)[0], { hearts: 20, stones: 3, medals: 6, songs: 12, spells: 3, arrows: 3, hookshot: 2, magic: 2, epona: 1, finished: 1 }, 'longshot: con todo')

  facts(read('2ship', ship2(MM.half))[0], { ...MM_HALF, finished: 0 }, '2ship: una a medias')
  facts(read('mm64', mm64(MM.half))[0], MM_HALF, 'mm64: la misma, igual')
  facts(read('mm3d', mm3d(MM.half))[0], MM_HALF, 'mm3d: la misma, igual')
  const resized = mm3d(MM.half)
  resized.writeUInt32LE(resized.length + 1, 4)
  eq([tolerant('mm3d', resized), tolerant('mm3d', mm3d(MM.half).subarray(8))], [[], []], 'mm3d: si no ocupa lo que dice, o le falta la cabecera, no cuenta')
  const mmAll = { hearts: 20, remains: 4, songs: 10, masks: 24, arrows: 3, transformations: 3, greatfairies: 5, bottles: 6, owls: 10, notebook: 1, spin: 1, magic: 2 }
  facts(read('2ship', saves['2ship'].full)[0], { ...mmAll, finished: 1 }, '2ship: con todo')
  for (const r of ['mm64', 'mm3d']) facts(read(r, saves[r].full)[0], mmAll, `${r}: con todo`)
  eq([read('2ship', ship2(MM.new, ship2Save(MM.half))).map((f) => f.hearts), read('2ship', ship2(MM.new, ship2Save(MM.half, 1))).map((f) => f.hearts)], [[3, 7], [3]], '2ship: también la de la estatua, pero no una del aleatorizador')
  eq(tolerant('2ship', Buffer.from('{"type":"otra cosa"}')), [], '2ship: otro JSON no')
  {
    // En la memoria del cartucho: dos partidas, la de la estatua de la primera y las copias de seguridad.
    const b = mm64(MM.half)
    mm64Put(b, 0x80, MM.new)
    mm64Put(b, 0x100, MM.full, 0x3ca0)
    eq(read('mm64', b).map((f) => f.hearts), [7, 3, 20], 'mm64: las dos partidas y la de la estatua')
    b[0x70] ^= 1
    eq(read('mm64', b).map((f) => f.hearts), [7, 3, 20], 'mm64: la primera está rota, vale su copia')
    b[0x40 * 0x80 + 0x70] ^= 1
    eq(read('mm64', b).map((f) => f.hearts), [3, 20], 'mm64: con las dos rotas, no cuenta')
  }

  facts(read('las', las({ life: 20, trade: 3, set: [[0x5568, [0, 1, 9, 13]], [0x556c, [0, 2, 7, 8]], [0x555c, [6]], [0x555b, [0]], [0x5548, [0, 9, 33]], [0x5550, [5]]] }))[0], { hearts: 5, 'item.sword': 1, 'item.feather': 1, 'item.boots': 0, 'key.flippers': 1, 'key.tail': 1, instruments: 2, tunics: 1, songs: 1, 'song.ballad': 1, seashells: 3, heartpieces: 1, trade: 3, bottles: 1 }, 'las: una a medias')
  facts(read('las', saves.las.full)[0], { hearts: 20, instruments: 8, upgrades: 8, songs: 3, tunics: 2, bottles: 3, seashells: 50, heartpieces: 32, trade: 14, leaves: 5, figures: 10 }, 'las: con todo')

  const one = { flags: flags([0, 1, 4, 24]), stars: [0x41, 0x7f, ...Array(13).fill(0), 1, 0, 0, 3], coins: [120, 50] }
  const want = { stars: 13, courses: 1, hundred: 2, secret: 4, toad: 1, mips: 0, wing: 1, caps: 1, bowser1: 1, bowser2: 0, slide: 2, coins: 120, allcoins: 170, 'course.bob': 2, 'course.wf': 7 }
  facts(read('sm64', sm64([one]))[0], want, 'sm64: una a medias')
  facts(read('sm64', sm64([one], true))[0], want, 'sm64: con los bytes al revés')
  eq(read('sm64', sm64([one, , SM64_FULL])).map((f) => f.stars), [13, 120], 'sm64: varias partidas')
  eq(tolerant('sm64', sm64([{ ...one, flags: flags([1]) }])), [], 'sm64: una sin empezar no cuenta')

  facts(read('nsmbu', nsmbu([{ lives: 12, levels: [0, 1, 72, 81], coins: 5 }]))[0], { w1: 4, w8: 2, w9: 2, stars: 8, worlds: 0, final: 2, lives: 12, 'luigi.stars': 0 }, 'nsmbu: una a medias')
  facts(read('nsmbu', saves.nsmbu.full)[0], { w1: 24, w2: 27, w3: 27, w4: 27, w5: 36, w6: 30, w7: 30, w8: 18, w9: 27, stars: 246, worlds: 9, final: 3, lives: 99, 'luigi.stars': 0 }, 'nsmbu: con todo')
  eq(read('nsmbu', saves.nsmbu.full).map((f) => [f.stars ?? 0, f['luigi.stars'] ?? 0]), [[246, 0], [0, 246]], 'nsmbu: la de Luigi, aparte')
  {
    const b = nsmbu([{ levels: [0] }, { levels: range(20) }])
    b[0x10 + 0x130] ^= 1
    eq(read('nsmbu', b).map((f) => f.stars), [60], 'nsmbu: una ranura rota no cuenta, y la otra sí')
  }

  facts(read('smo', smo({ ShineData: [moon(5), moon(6, false), moon(1119), 3], CoinNum: 42, TotalCoinNum: 420, JumpingRopeBestCount: 31, ItemCap: ['Mario', 'Mario', 'Peach'], ItemCloth: [], ItemGift: ['x'] }))[0], { moons: 2, 'moon.5': 1, 'moon.6': 0, 'moon.1119': 1, coins: 42, allcoins: 420, rope: 31, volley: 0, hats: 2, outfits: 0, souvenirs: 1, stickers: 0 }, 'smo: una a medias')
  facts(read('mkworld', mkworld({ drivers: 50, stickers: 3, mirror: 1 }))[0], { drivers: 50, vehicles: 10, stickers: 3, special: 0, mirror: 1, komirror: 0 }, 'mkworld: una a medias')
  eq(tolerant('mkworld', longshot({ life: 12 })), [], 'mkworld: la tabla de otro juego no vale')

  facts(read('snap', snap({ photos: [0, 9, 62, 63, 68], points: 3000, course: 3, items: 0x80, story: 0x80 }))[0], { pokemon: 3, p1: 1, p25: 1, p151: 1, signs: 2, score: 15000, best: 3000, course: 3, apple: 1, ball: 0, flute: 0, dash: 0, first: 1, credits: 0 }, 'snap: una a medias')
  facts(read('letsgo', letsgo({ caught: [1, 25, 151, 808], seen: [1, 2, 25, 151, 808], system: [1, 12, 13], titles: 3, game: 43 }))[0], { caught: 4, seen: 5, p1: 1, p2: 0, p151: 1, p808: 1, gyms: 2, gym1: 1, gym3: 0, techniques: 1, finished: 0, red: 0, titles: 2 }, 'letsgo: una a medias')
  facts(read('letsgo', saves.letsgo.full)[0], { caught: 151, gyms: 8, techniques: 5, finished: 1, dex: 1, red: 1, titles: 153 }, 'letsgo: con todo')
  facts(read('unova', unova({ badges: 3, caught: [495, 643], seen: [495, 496, 498, 643] }))[0], { badges: 3, caught: 2, seen: 4, p495: 1, dragons: 1, finished: 0, second: 0 }, 'unova: Blanco y Negro, a medias')
  facts(read('unova', unova({ second: true, badges: 8, caught: [646], finished: true }))[0], { badges: 8, caught: 1, dragons: 1, finished: 1, second: 1 }, 'unova: Blanco 2 y Negro 2')
  const park = (s) => read('pokepark', pokepark(s))[0]
  facts(
    park({ friends: [0, 1, 36, 137, 170, 194, 199], story: [25, 134, 139, 143, 146, 246, 280, 287], prisms: [15, 0, 7], records: [[15, 0], [15, 25], [0, 0], [7, 0]] }),
    { friends: 4, mew: 1, prisms: 2, records: 3, full: 0, thunderbolt: 2, dash: 1, health: 1, irontail: 2, doubledash: 1, taxis: 2 },
    'pokepark: una a medias. Ni Pikachu ni lo que no es una atracción cuentan'
  )
  facts(park({ friends: [5], records: range(16).map((i) => [2, i]) }), { records: 16, full: 1 }, 'pokepark: una atracción con todos sus Pokémon')
  facts(park({ friends: [5], records: range(16).map((i) => [15, i]) }), { records: 16, full: 0 }, 'pokepark: en la de Bulbasaur participan más')
  eq(read('pokepark', pokepark()), [], 'pokepark: una ranura sin usar no es una partida')
  eq(tolerant('pokepark', Buffer.alloc(0x24a0)), [], 'pokepark: el otro fichero, el del modo atracciones, no cuenta')
  facts(read('za', za([{ caught: 1 }, { seen: 1 }, { caught: 1, mega: 1, alpha: 1 }, { caught: 1, shiny: 1 }, {}]))[0], { caught: 3, seen: 4, shiny: 1, mega: 1, alpha: 1 }, 'za: una a medias')

  const half = { game: 2, jiggies: [1, 2, 10, 11, 51], honeycombs: 3, tokens: 7, notes: [100, 50, 0, 0, 0, 0, 0, 0, 3], moves: 0b111, flags: [0x31, 0x8b, 0x90, 0xad] }
  facts(read('bk', bk([half]))[0], { jiggies: 5, 'jiggies.mm': 3, 'jiggies.ttc': 1, 'jiggies.lair': 1, notes: 153, 'notes.mm': 100, 'notes.ttc': 50, 'notes.mmm': 3, honeycombs: 3, tokens: 7, moves: 3, worlds: 1, seasons: 1, spells: 1, cheato: 1, perfect: 0, finished: 0 }, 'bk: una a medias')
  eq(read('bk', bk([half, { game: 1 }, { ...half, jiggies: [1] }])).map((f) => f.jiggies), [1, 0], 'bk: de la misma partida, la última guardada')
  eq(tolerant('bk', bk([{ game: 1, notes: [127, 0, 0, 0, 0, 0, 0, 0, 0] }])), [], 'bk: 127 notas en un mundo no pueden ser')

  facts(read('samus', samus({ life: 299, items: ['MORPH_BALL', 'WEAPON_ICE_BEAM', 'SPECIAL_ENERGY_SCANNING_PULSE'], missiles: 54, metroids: 4 }, 7))[0], { energy: 2, abilities: 3, beams: 1, aeion: 1, missiles: 54, metroids: 4, baby: 0 }, 'samus: una a medias')
  facts(read('samus', samus({ metroids: 2 }), samus({ items: ['MORPH_BALL'], metroids: 1 }))[0], { metroids: 2, abilities: 1 }, 'samus: con el otro fichero de la partida, lo mejor de los dos')
  facts(read('samus', samus({ metroids: 2 }), Buffer.from('roto'))[0], { metroids: 2 }, 'samus: si el otro está roto, no molesta')

  const day = (y, m, d) => new Date(y, m - 1, d, 12).getTime()
  const goals = [[0, 137, [[2020, 3, 20], [2020, 4, 1]]], [95, 1], [7, 2, [[2021, 2, 3], [2020, 12, 25]]]]
  facts(read('acnh', acnh(goals))[0], { n0: 137, a0: 2, 'a0.1': day(2020, 3, 20), 'a0.2': day(2020, 4, 1), 'a0.3': 0, n95: 1, a95: 0, a7: 2, 'a7.1': day(2020, 12, 25), 'a7.2': day(2021, 2, 3) }, 'acnh: las metas, con sus fechas en orden')
  for (const [version, place] of [[0x67, 0xcf70], [0x80009, 0xcf88]]) {
    const header = acnhHeader(version, version)
    facts(read('acnh', acnh(goals, header, place), header)[0], { n0: 137, a0: 2 }, `acnh: una partida de la versión 0x${version.toString(16)}`)
  }
  eq([tolerant('acnh', acnh(goals), undefined).length, tolerant('acnh', acnh(goals), acnhHeader(0xa0002, 9)).length, tolerant('acnh', acnh(goals), acnhHeader(0x123456)).length], [1, 0, 0], 'acnh: con la cabecera de otra partida o de una versión nueva, nada')
  let alone = 'da algo'
  try {
    READERS.acnh(acnh(goals))
  } catch {
    alone = 'nada'
  }
  eq(alone, 'nada', 'acnh: sin su cabecera, nada')

  const some = { battles: [...range(9), 27, 99, 100, 233, 329], requests: [0, 300, 586], levels: [51, 12, 0, 0, 0, 7, 0, 100, 1, 2], rupees: 12345 }
  facts(read('aoi', aoi(some))[0], { 'chapter.1': 1, 'chapter.2': 1, 'chapter.3': 0, 'chapter.4': 0, 'chapter.5': 0, finished: 1, heroes: 6, sages: 3, level: 100, 'heroes.50': 2, 'heroes.100': 1, challenges: 3, requests: 3, rupees: 12345 }, 'aoi: una a medias')
  facts(read('aoi', aoi({ battles: [0, 1, ...range(5, 3)] }))[0], { 'chapter.1': 0, 'chapter.2': 0 }, 'aoi: a un capítulo le falta una batalla')
  const put = (at, v) => {
    const b = aoi(some)
    b[at] = v
    return b
  }
  eq([put(0x100339 + 5, 2), put(0x100339 + 5, 0), put(0x100339 + 5, 4), put(0x1221ce + 586, 0), put(0x102a8d, 101), put(0x100000, 36), Buffer.concat([aoi(some), Buffer.alloc(1)])].map((b) => tolerant('aoi', b).length), [1, 0, 0, 0, 0, 0, 0], 'aoi: un estado, un nivel, una versión o un tamaño que no pueden ser')
}

/* ------------------------------ partidas rotas ------------------------------ */
{
  // Al azar, pero siempre igual.
  let seed = 20270101
  const random = (n) => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0), (seed >>> 8) % n)
  const sane = (list) => list.every((f) => Object.values(f).every((v) => Number.isFinite(v) && v >= 0))
  // Con suma de control: cambiar un byte de lo que cuenta la estropea.
  const SEALED = ['las', 'smo', 'letsgo', 'unova', 'pokepark']
  for (const [reader, s] of Object.entries(saves)) {
    const size = s.full.length
    eq([0, 1, 7, size >> 1, size - 1].map((n) => tolerant(reader, s.full.subarray(0, n)).length).slice(0, 4), [0, 0, 0, 0], `${reader}: cortada no cuenta`)
    eq(tolerant(reader, Buffer.alloc(size)).filter((f) => Object.values(f).some((v) => v > 0)), [], `${reader}: todo ceros no da nada`)
    eq(tolerant(reader, Buffer.from(range(size).map(() => random(256)))), [], `${reader}: bytes al azar no dan nada`)
    eq(tolerant(reader, Buffer.from('<!doctype html><p>No es una partida')), [], `${reader}: otro fichero no da nada`)
    let wrong = 0
    const from = Date.now()
    for (let i = 0; i < 60; i++) {
      const b = Buffer.from(s.full)
      for (let k = 0; k < 1 + random(4); k++) b[random(Math.min(size, i % 2 ? 512 : size))] = random(256)
      if (!sane(tolerant(reader, b))) wrong++
    }
    eq(wrong, 0, `${reader}: con bytes cambiados, nunca un dato sin sentido`)
    check(Date.now() - from < 20_000, `${reader}: una partida rota no lo deja colgado`)
  }
  const touch = { las: 0x5568, smo: 40, letsgo: 0x2a88, unova: 0x20100, pokepark: 0x1b8 }
  for (const reader of SEALED) {
    const b = Buffer.from(saves[reader].full)
    b[touch[reader]] ^= 0x10
    eq(tolerant(reader, b), [], `${reader}: si la suma no cuadra, no cuenta`)
  }
}

/* ------------------------------ las listas del catálogo ------------------------------ */
{
  const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url), 'utf8'))
  const lists = catalog.achievements
  const entries = [...catalog.recomps, ...catalog.fromLauncher.flatMap((g) => g.recomps)]
  const used = new Map()
  for (const e of entries) {
    for (const s of e.achievements?.sets ?? []) {
      if (s.unlocked?.format !== 'save') continue
      const { reader } = s.unlocked
      check(Object.hasOwn(READERS, reader) && Array.isArray(lists[s.list.items]), `${e.id}: su lector y su lista existen`, `${reader} / ${s.list.items}`)
      used.set(reader, s.list.items)
    }
  }
  eq([...used.keys()].sort(), Object.keys(READERS).sort(), 'cada lector lo usa algún juego')
  eq([...new Set(used.values())].sort(), Object.keys(lists).sort(), 'cada lista la usa algún juego')
  for (const [reader, list] of used) {
    const mine = lists[list].filter((a) => !a.readers || a.readers.includes(reader))
    const full = tolerant(reader, saves[reader].full)
    const fresh = tolerant(reader, saves[reader].new)
    check(full.length && fresh.length, `${reader}: sus partidas de prueba se leen`)
    eq(mine.filter((a) => !bestOf(full, a.need, a.at).done).map((a) => a.id), [], `${reader}: con todo hecho, se consiguen todos`)
    eq(mine.filter((a) => bestOf(fresh, a.need, a.at).done).map((a) => a.id), [], `${reader}: recién empezada, ninguno`)
    eq(mine.filter((a) => a.at && !bestOf(full, a.need, a.at).at).map((a) => a.id), [], `${reader}: los que llevan fecha la tienen`)
    eq(lists[list].filter((a) => a.readers && !a.readers.includes(reader) && bestOf(full, a.need).done).map((a) => a.id), [], `${reader}: los que se le quitan es porque su partida no lo dice`)
  }
  for (const [name, list] of Object.entries(lists)) {
    eq(new Set(list.map((a) => a.id)).size, list.length, `lista ${name}: ids sin repetir`)
    eq(new Set(list.map((a) => a.name)).size, list.length, `lista ${name}: nombres sin repetir`)
    eq(list.filter((a) => !/^[a-z0-9-]+$/.test(a.id) || !a.name?.trim() || !/[.!?)]$/.test(a.detail ?? '')).map((a) => a.id), [], `lista ${name}: id, nombre y descripción`)
    eq(list.filter((a) => !Object.keys(a.need ?? {}).length || Object.values(a.need).some((v) => !(Number.isInteger(v) && v > 0))).map((a) => a.id), [], `lista ${name}: cada uno pide algo`)
    eq(list.filter((a) => a.readers?.some((r) => used.get(r) !== name)).map((a) => a.id), [], `lista ${name}: sus lectores son los de esa lista`)
    // Los que van por pasos («consigue 10», «consigue 50»), de menos a más.
    const steps = new Map()
    for (const a of list) {
      const [key, ...more] = Object.keys(a.need)
      if (!more.length) steps.set(key, [...(steps.get(key) ?? []), a.need[key]])
    }
    eq([...steps].filter(([, v]) => v.some((n, i) => i && n <= v[i - 1])).map(([k]) => k), [], `lista ${name}: los pasos, en orden`)
  }
}

/* ------------------------------ de varias partidas, la mejor ------------------------------ */
{
  const two = [{ a: 3, b: 1, when: 2e12 }, { a: 7, when: 1e12 }]
  eq(bestOf(two, { a: 10 }), { done: false, progress: 7, goal: 10 }, 'cuánto llevas: lo de la mejor')
  eq(bestOf(two, { a: 5 }), { done: true, progress: 7, goal: 5 }, 'conseguido')
  eq(bestOf(two, { a: 3, b: 1 }), { done: true, progress: 2, goal: 2 }, 'de varias cosas: cuántas de ellas')
  eq(bestOf(two, { a: 7, b: 1 }), { done: false, progress: 1, goal: 2 }, 'las cosas de una partida no se suman con las de otra')
  eq(bestOf(two, { a: 3 }, 'when').at, '2001-09-09T01:46:40.000Z', 'la fecha: la primera vez que se consiguió')
  eq(bestOf(two, { a: 5 }, 'nada').at, undefined, 'sin fecha, sin fecha')
  eq(bestOf([], { a: 1 }), { done: false, progress: 0, goal: 1 }, 'sin partidas')
  eq(bestOf([{ a: 1 }], {}).done, false, 'uno que no pide nada no se da')
}

/* ------------------------------ los ficheros ------------------------------ */
const root = mkdtempSync(join(tmpdir(), 'rl-partidas-'))
{
  const dir = join(root, 'mi juego', 'saves')
  for (const d of ['a', 'b', 'c']) mkdirSync(join(dir, d), { recursive: true })
  const put = (name, buf) => (writeFileSync(join(dir, name), buf), join(dir, name))
  put('a/save0.bin', oot3d(OOT.half))
  put('a/save1.bin', oot3d(OOT.new))
  put('a/save10.bin', oot3d(OOT.full))
  put('b/save0.bin', 'rota')
  put('b/otra.bin', oot3d(OOT.full))
  mkdirSync(join(dir, 'c/save0.bin'))
  const rel = (list) => list.map((p) => p.slice(dir.length + 1).replace(/\\/g, '/'))
  eq(rel(await expandPattern(join(dir, '*', 'save?.bin'))), ['a/save0.bin', 'a/save1.bin', 'b/save0.bin', 'c/save0.bin'], 'rutas: «*» y «?» en cualquier tramo')
  eq(rel(await expandPattern(join(dir, 'a', 'save0.bin'))), ['a/save0.bin'], 'rutas: una sin comodines')
  eq(await expandPattern(join(dir, 'no', '*.bin')), [], 'rutas: una carpeta que no existe')
  eq(rel(await expandPattern(`${dir.replace(/\\/g, '/')}/a/*1.bin`)), ['a/save1.bin'], 'rutas: con barras de las dos clases')
  const shared = String.raw`\\NAS\Juegos\soh\Save\file1.sav`
  eq(await expandPattern(shared), [shared], 'rutas: una carpeta de red se queda como está')

  const pattern = join(dir, '*', 'save?.bin')
  let got = await readSaves(pattern, 'oot3d')
  eq(got.facts.map((f) => f.hearts), [5, 3], 'varias partidas: las que se entienden')
  check(got.mtimeMs > 0, 'cuándo se guardó')
  eq((await readSaves([pattern, join(dir, 'a', 'save0.bin'), join(dir, 'b', 'otra.bin')], 'oot3d')).facts.map((f) => f.hearts), [5, 3, 20], 'varias rutas: un fichero no cuenta dos veces')
  eq(await readSaves(pattern, 'ninguno'), { facts: [] }, 'un lector que no existe no da nada')
  eq(await readSaves(pattern, 'constructor'), { facts: [] }, 'ni uno con nombre raro')
  eq(await readSaves(join(dir, 'no', 'hay.bin'), 'oot3d'), { facts: [] }, 'sin partidas')

  // Las que no cambian no se vuelven a leer; las que cambian, sí.
  const file = join(dir, 'a', 'save0.bin')
  const old = new Date('2026-01-01T10:00:00Z')
  put('a/save0.bin', oot3d(OOT.new))
  utimesSync(file, old, old)
  eq((await readSaves(file, 'oot3d')).facts[0].hearts, 3, 'una partida que cambia se vuelve a leer')
  put('a/save0.bin', oot3d(OOT.full))
  utimesSync(file, old, old)
  eq((await readSaves(file, 'oot3d')).facts[0].hearts, 3, 'con la misma fecha y tamaño, no')
  clearSaveCache()
  eq((await readSaves(file, 'oot3d')).facts[0].hearts, 20, 'sin lo guardado, sí')

  // Con el juego abierto puede no dejarse leer: vale lo de antes, y se lee en cuanto se puede.
  if (process.platform === 'win32') {
    const lock = async () => {
      const ps = spawn('powershell.exe', ['-NoProfile', '-Command', `$f = [IO.File]::Open('${file}', 'Open', 'ReadWrite', 'None'); 'ya'; $null = [Console]::In.ReadLine(); $f.Close()`])
      await once(ps.stdout, 'data')
      return async () => {
        ps.stdin.end('\n')
        await once(ps, 'exit')
      }
    }
    put('a/save0.bin', oot3d(OOT.half))
    let unlock = await lock()
    eq((await readSaves(file, 'oot3d')).facts.map((f) => f.hearts), [20], 'bloqueada: vale lo de antes')
    await unlock()
    eq((await readSaves(file, 'oot3d')).facts.map((f) => f.hearts), [5], 'cuando se suelta, se lee lo nuevo')
    clearSaveCache()
    unlock = await lock()
    eq(await readSaves(file, 'oot3d'), { facts: [] }, 'bloqueada y sin nada de antes: nada')
    await unlock()
    eq((await readSaves(file, 'oot3d')).facts.map((f) => f.hearts), [5], 'y se lee después, aunque no haya cambiado')
  }

  // Los que necesitan otro fichero de al lado.
  const island = join(root, 'isla', 'Villager0')
  mkdirSync(island, { recursive: true })
  writeFileSync(join(island, 'personal.dat'), acnh([[0, 50]]))
  const personal = join(root, 'isla', 'Villager?', 'personal.dat')
  eq((await readSaves(personal, 'acnh')).facts, [], 'sin su cabecera todavía, nada')
  writeFileSync(join(island, 'personalHeader.dat'), acnhHeader())
  eq((await readSaves(personal, 'acnh')).facts, [{ n0: 50 }], 'cuando llega la cabecera, se lee')
  const profile = join(root, 'profile0')
  mkdirSync(profile)
  writeFileSync(join(profile, 'common.bmssv'), samus({ metroids: 2 }))
  const common = join(root, 'profile?', 'common.bmssv')
  eq((await readSaves(common, 'samus')).facts[0].abilities, 0, 'samus: con un solo fichero')
  writeFileSync(join(profile, 'samus.bmssv'), samus({ items: ['MORPH_BALL', 'WEAPON_BOMB'] }))
  eq((await readSaves(common, 'samus')).facts[0].abilities, 2, 'samus: cuando aparece el otro, los dos')

  // Uno enorme ni se abre.
  writeFileSync(join(dir, 'a', 'save2.bin'), Buffer.alloc(33 * 1024 * 1024))
  eq((await readSaves(join(dir, 'a', 'save2.bin'), 'oot3d')).facts, [], 'un fichero enorme no es una partida')
}
rmSync(root, { recursive: true, force: true })

console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
