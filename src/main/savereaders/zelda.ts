import { bit, check, crc32Raw, hashedTable, many, murmur3, ones, onesIn, type Facts, type SaveReader } from './bytes'

/**
 * Las partidas de los Zelda que no guardan logros. Cada juego de la misma historia da los mismos datos, con los mismos
 * nombres, venga de Nintendo 64, de 3DS o de Switch 2: así comparten la lista de logros.
 */

/** Un dato por nombre, con un 1 en los que se tienen: «song.epona». */
const named = (prefix: string, names: Record<string, number>, has: (n: number) => boolean): Facts =>
  Object.fromEntries(Object.entries(names).filter(([, n]) => has(n)).map(([name]) => [`${prefix}.${name}`, 1]))
const count = (facts: Facts, prefix: string): number => Object.keys(facts).filter((k) => k.startsWith(`${prefix}.`)).length

/* -------------------------- Ocarina of Time -------------------------- */

/** Lo que guardan igual el de Nintendo 64 y el de 3DS. */
interface Ocarina {
  /** 16 por corazón. */
  health: number
  magic: unknown
  doubleMagic: unknown
  doubleDefense: unknown
  /** La espada de Biggoron, y no el cuchillo que se rompe. */
  biggoron: unknown
  items: number[]
  equipment: number
  upgrades: number
  quest: number
  tokens: number
  /** Las marcas de la historia, de 16 en 16. */
  events: number[]
}

const OOT_STONES = { forest: 18, fire: 19, water: 20 }
const OOT_MEDALS = { forest: 0, fire: 1, water: 2, spirit: 3, shadow: 4, light: 5 }
const OOT_SONGS = { minuet: 6, bolero: 7, serenade: 8, requiem: 9, nocturne: 10, prelude: 11, lullaby: 12, epona: 13, saria: 14, sun: 15, time: 16, storms: 17 }
const OOT_ITEMS = { bow: 0x03, fire: 0x04, din: 0x05, slingshot: 0x06, ice: 0x0c, farore: 0x0d, boomerang: 0x0e, lens: 0x0f, hammer: 0x11, light: 0x12, nayru: 0x13 }

function ocarina(o: Ocarina): Facts {
  check(o.health >= 0x30 && o.health <= 0x140 && o.tokens >= 0 && o.tokens <= 100)
  const quest = (n: number): boolean => ((o.quest >>> n) & 1) === 1
  const wears = (n: number): boolean => ((o.equipment >>> n) & 1) === 1
  const upgrade = (shift: number, mask: number): number => (o.upgrades >>> shift) & mask
  const happened = (n: number): boolean => (((o.events[n >> 4] ?? 0) >> (n & 15)) & 1) === 1
  const has = (id: number): boolean => o.items.includes(id)
  const facts: Facts = {
    hearts: Math.floor(o.health / 16),
    ...named('stone', OOT_STONES, quest),
    ...named('medal', OOT_MEDALS, quest),
    ...named('song', OOT_SONGS, quest),
    ...named('item', OOT_ITEMS, has),
    ...named('sword', { kokiri: 0, master: 1 }, wears),
    ...named('shield', { deku: 4, hylian: 5, mirror: 6 }, wears),
    ...named('tunic', { goron: 9, zora: 10 }, wears),
    ...named('boots', { iron: 13, hover: 14 }, wears),
    hookshot: has(0x0b) ? 2 : has(0x0a) ? 1 : 0,
    ocarina: has(0x08) ? 2 : has(0x07) ? 1 : 0,
    bottles: o.items.filter((id) => id >= 0x14 && id <= 0x20).length,
    quiver: upgrade(0, 7),
    bombbag: upgrade(3, 7),
    strength: upgrade(6, 7),
    scale: upgrade(9, 7),
    wallet: upgrade(12, 3),
    bulletbag: upgrade(14, 7),
    magic: o.doubleMagic ? 2 : o.magic ? 1 : 0,
    defense: o.doubleDefense ? 1 : 0,
    agony: quest(21) ? 1 : 0,
    gerudo: quest(22) ? 1 : 0,
    tokens: o.tokens,
    // Las cuatro primeras máscaras, vendidas y pagadas: entonces el vendedor presta la de la Verdad.
    truth: [0x8c, 0x8d, 0x8e, 0x8f].every(happened) ? 1 : 0,
    epona: happened(0x18) ? 1 : 0,
    frogs: [0xd0, 0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6].filter(happened).length,
    trials: [0xad, 0xbb, 0xbc, 0xbd, 0xbe, 0xbf].filter(happened).length
  }
  if (o.biggoron && wears(2)) facts['sword.biggoron'] = 1
  return ocarinaTotals(facts)
}

/** Lo que se cuenta de varios en varios. */
function ocarinaTotals(f: Facts): Facts {
  return {
    ...f,
    stones: count(f, 'stone'),
    medals: count(f, 'medal'),
    songs: count(f, 'song'),
    spells: many(f['item.din'], f['item.farore'], f['item.nayru']),
    arrows: many(f['item.fire'], f['item.ice'], f['item.light']),
    shields: count(f, 'shield')
  }
}

type Json = Record<string, unknown>
const object = (v: unknown): Json => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {})
const numbers = (v: unknown): number[] => (Array.isArray(v) ? v.map((n) => (typeof n === 'number' ? n : 0)) : [])
const number = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

/** Ship of Harkinian: un JSON por partida. Las del aleatorizador no cuentan: ahí los objetos están en otro sitio. */
const soh: SaveReader = (buf) => {
  const root = object(JSON.parse(buf.toString('utf8')))
  const sections = object(root.sections)
  const base = object(object(sections.base).data)
  const rando = object(object(sections.randomizer).data)
  // 0, una partida normal; 4, una cronometrada. Sin ese dato, es de una versión antigua.
  const normal = typeof root.fileType === 'number' ? root.fileType === 0 || root.fileType === 4 : !(Array.isArray(rando.entrances) && rando.entrances.length)
  check(normal && Array.isArray(object(base.inventory).items))
  const inventory = object(base.inventory)
  return [
    {
      ...ocarina({
        health: number(base.healthCapacity),
        magic: base.isMagicAcquired,
        doubleMagic: base.isDoubleMagicAcquired,
        doubleDefense: base.isDoubleDefenseAcquired,
        biggoron: base.bgsFlag,
        items: numbers(inventory.items),
        equipment: number(inventory.equipment),
        upgrades: number(inventory.upgrades),
        quest: number(inventory.questItems),
        tokens: number(inventory.gsTokens),
        events: numbers(base.eventChkInf)
      }),
      // Terminar la aventura no cuenta: el juego lo apunta en memoria y solo lo escribe con su autoguardado, que viene apagado.
      master: base.isMasterQuest ? 1 : 0
    }
  ]
}

/** Ocarina of Time 3D, también su Master Quest. */
const oot3d: SaveReader = (buf) => {
  check(buf.length >= 0x14dc && buf.toString('latin1', 0x30, 0x36) === 'ZELDAZ')
  return [
    {
      ...ocarina({
        health: buf.readUInt16LE(0x42),
        magic: buf[0x4e],
        doubleMagic: buf[0x50],
        doubleDefense: buf[0x51],
        biggoron: buf[0x52],
        items: [...buf.subarray(0x8c, 0x8c + 26)],
        equipment: buf.readUInt16LE(0xb6),
        upgrades: buf.readUInt32LE(0xb8),
        quest: buf.readUInt32LE(0xbc),
        tokens: buf.readInt16LE(0xe8),
        events: Array.from({ length: 14 }, (_, i) => buf.readUInt16LE(0xeec + i * 2))
      }),
      master: buf[0x0e] ? 1 : 0
    }
  ]
}

/**
 * Longshot (Ocarina of Time de Switch 2): una tabla con el resumen del nombre de cada dato y su valor. Los nombres salen
 * de la documentación del proyecto y se han comprobado con sus partidas de ejemplo.
 */
const LONGSHOT: Record<string, string> = {
  'stone.forest': 'Item_Stone_Forest', 'stone.fire': 'Item_Stone_Fire', 'stone.water': 'Item_Stone_Water',
  'medal.forest': 'Item_Medal_Forest', 'medal.fire': 'Item_Medal_Fire', 'medal.water': 'Item_Medal_Water',
  'medal.spirit': 'Item_Medal_Spirit', 'medal.shadow': 'Item_Medal_Shadow', 'medal.light': 'Item_Medal_Light',
  'song.minuet': 'Item_Melody_ForestMinuet', 'song.bolero': 'Item_Melody_FireBolero', 'song.serenade': 'Item_Melody_WaterSerenade',
  'song.requiem': 'Item_Melody_SpiritRequiem', 'song.nocturne': 'Item_Melody_ShadowNocturne', 'song.prelude': 'Item_Melody_LightPrelude',
  'song.lullaby': 'Item_Melody_ZeldaLullaby', 'song.epona': 'Item_Melody_EponaSong', 'song.saria': 'Item_Melody_SariaSong',
  'song.sun': 'Item_Melody_SunSong', 'song.time': 'Item_Melody_TimeSong', 'song.storms': 'Item_Melody_StormSong',
  'item.bow': 'Weapon_Range_Bow', 'item.slingshot': 'Weapon_Range_SlingShot', 'item.boomerang': 'Item_Boomerang', 'item.hammer': 'Item_Hammer',
  'item.lens': 'Armor_GlassTruth', 'item.din': 'Item_DinFire', 'item.farore': 'Item_FaroreWind', 'item.nayru': 'Item_NayruLove',
  'item.fire': 'Item_Arrow_Fire', 'item.ice': 'Item_Arrow_Ice', 'item.light': 'Item_Arrow_Light',
  'sword.kokiri': 'Weapon_Sword_Kokiri', 'sword.master': 'Weapon_Sword_Master', 'sword.biggoron': 'Weapon_Sword_Biggoron',
  'shield.deku': 'Weapon_Shield_Deku', 'shield.hylian': 'Weapon_Shield_Hylian', 'shield.mirror': 'Weapon_Shield_Mirror',
  'tunic.goron': 'Armor_Adult_Goron', 'tunic.zora': 'Armor_Adult_Zora', 'boots.iron': 'Armor_Adult_HeavyBoot', 'boots.hover': 'Armor_Adult_HoverBoot',
  defense: 'Item_FairyBless_DefenseDouble', agony: 'Item_AgonyStone', gerudo: 'Item_Token_Gerudo', truth: 'Armor_Child_Mask_Truth'
}
/** Los que van por pasos: cuenta el último que se tiene. */
const LONGSHOT_STEPS: Record<string, string[]> = {
  hookshot: ['Item_Hookshot', 'Item_Longshot'],
  ocarina: ['Item_Ocarina_Fairy', 'Item_Ocarina_Time'],
  quiver: ['Item_Quiver_Small', 'Item_Quiver_Medium', 'Item_Quiver_Large'],
  bombbag: ['Item_BombBag_Small', 'Item_BombBag_Medium', 'Item_BombBag_Large'],
  bulletbag: ['Item_BulletBag_Small', 'Item_BulletBag_Medium', 'Item_BulletBag_Large'],
  strength: ['Armor_Child_Gauntlet_Goron', 'Armor_Adult_Gauntlet_Silver', 'Armor_Adult_Gauntlet_Gold'],
  scale: ['Item_Scale_Silver', 'Item_Scale_Gold'],
  wallet: ['Item_Wallet_Medium', 'Item_Wallet_Large'],
  magic: ['Item_FairyBless_MP', 'Item_FairyBless_MPDouble']
}

const longshot: SaveReader = (buf) => {
  const table = hashedTable(buf)
  const value = (name: string): number => table.get(murmur3(name)) ?? 0
  const has = (item: string): boolean => value(`IsGet.${item}`) === 1
  const complete = murmur3('Complete')
  const life = value('PlayerStatus.MaxLife')
  check(life >= 12 && life <= 80)
  const facts: Facts = { hearts: Math.floor(life / 4) }
  for (const [fact, item] of Object.entries(LONGSHOT)) if (has(item)) facts[fact] = 1
  for (const [fact, items] of Object.entries(LONGSHOT_STEPS)) facts[fact] = items.findLastIndex(has) + 1
  facts.epona = value('Step_Get_Epona') === complete ? 1 : 0
  facts.finished = value('IsGameClear') === 1 ? 1 : 0
  return [ocarinaTotals(facts)]
}

/* --------------------------- Majora's Mask --------------------------- */

/** Lo que guardan igual el de Nintendo 64 y el de 3DS. */
interface Majora {
  health: number
  magic: unknown
  doubleMagic: unknown
  doubleDefense: unknown
  /** Una estatua de búho por bit. */
  owls: number
  /** Todo lo que llevas, también las máscaras y las botellas. */
  items: number[]
  /** 1, la kokiri; 2, la afilada; 3, la dorada. */
  sword: number
  /** 1, el del héroe; 2, el espejo. */
  shield: number
  upgrades: number
  quest: number
  /** Las marcas de la historia. Solo se usan las que no se borran al volver al primer día. */
  week: Uint8Array
}

const MM_REMAINS = { odolwa: 0, goht: 1, gyorg: 2, twinmold: 3 }
const MM_SONGS = { sonata: 6, lullaby: 7, bossanova: 8, elegy: 9, oath: 10, time: 12, healing: 13, epona: 14, soaring: 15, storms: 16 }
const MM_ITEMS = { bow: 0x01, fire: 0x02, ice: 0x03, light: 0x04, keg: 0x0c, pictograph: 0x0d, lens: 0x0e, hookshot: 0x0f, fairysword: 0x10 }
const MM_MASKS = {
  deku: 0x32, goron: 0x33, zora: 0x34, fierce: 0x35, truth: 0x36, kafei: 0x37, allnight: 0x38, bunny: 0x39, keaton: 0x3a, garo: 0x3b, romani: 0x3c, circus: 0x3d,
  postman: 0x3e, couple: 0x3f, greatfairy: 0x40, gibdo: 0x41, dongero: 0x42, kamaro: 0x43, captain: 0x44, stone: 0x45, bremen: 0x46, blast: 0x47, scents: 0x48, giant: 0x49
}

function majora(m: Majora): Facts {
  check(m.health >= 0x10 && m.health <= 0x140)
  const quest = (n: number): boolean => ((m.quest >>> n) & 1) === 1
  const has = (id: number): boolean => m.items.includes(id)
  const week = (byte: number, mask: number): boolean => ((m.week[byte] ?? 0) & mask) !== 0
  const facts: Facts = {
    hearts: Math.floor(m.health / 16),
    ...named('remains', MM_REMAINS, quest),
    ...named('song', MM_SONGS, quest),
    ...named('item', MM_ITEMS, has),
    ...named('mask', MM_MASKS, has),
    bottles: m.items.filter((id) => id >= 0x12 && id <= 0x27).length,
    sword: m.sword,
    shield: m.shield,
    quiver: m.upgrades & 7,
    bombbag: (m.upgrades >>> 3) & 7,
    wallet: (m.upgrades >>> 12) & 3,
    magic: m.doubleMagic ? 2 : m.magic ? 1 : 0,
    defense: m.doubleDefense ? 1 : 0,
    spin: week(23, 0x02) ? 1 : 0,
    notebook: quest(18) ? 1 : 0,
    // De la Luna no hay nada que mirar: la marca de haber entrado existe, pero el juego no la pone nunca.
    owls: ones(m.owls & 0x3ff)
  }
  return {
    ...facts,
    remains: count(facts, 'remains'),
    songs: count(facts, 'song'),
    masks: count(facts, 'mask'),
    arrows: many(facts['item.fire'], facts['item.ice'], facts['item.light']),
    transformations: many(facts['mask.deku'], facts['mask.goron'], facts['mask.zora']),
    // Lo que dan las cinco Grandes Hadas: la magia, el giro, más magia, la defensa y su espada.
    greatfairies: many(facts.magic, facts.spin, facts.magic === 2, facts.defense, facts['item.fairysword'])
  }
}

/** 2 Ship 2 Harkinian: un JSON por partida, con la del principio del ciclo y la de la estatua. Sin el aleatorizador. */
const ship2: SaveReader = (buf) => {
  const root = object(JSON.parse(buf.toString('utf8')))
  check(root.type === '2S2H_SAVE')
  const out: Facts[] = []
  for (const part of [root.newCycleSave, root.owlSave]) {
    const save = object(object(part).save)
    const info = object(save.saveInfo)
    const ship = object(save.shipSaveInfo)
    const player = object(info.playerData)
    const inventory = object(info.inventory)
    if (!Array.isArray(inventory.items) || number(ship.saveType) !== 0) continue
    const equipment = number(object(info.equips).equipment)
    out.push({
      ...majora({
        health: number(player.healthCapacity),
        magic: player.isMagicAcquired,
        doubleMagic: player.isDoubleMagicAcquired,
        doubleDefense: player.doubleDefense,
        owls: number(player.owlActivationFlags),
        items: numbers(inventory.items),
        sword: equipment & 15,
        shield: (equipment >> 4) & 15,
        upgrades: number(inventory.upgrades),
        quest: number(inventory.questItems),
        week: Uint8Array.from(numbers(info.weekEventReg))
      }),
      finished: number(ship.fileCompletedAt) > 0 ? 1 : 0
    })
  }
  check(out.length)
  return out
}

/**
 * Zelda 64: Recompiled: la memoria del cartucho tal cual. Dos partidas, cada una con la del principio del ciclo y la de
 * la estatua, y una copia de seguridad de todas.
 */
const mm64: SaveReader = (buf) => {
  check(buf.length === 0x20000)
  const SAVE = 0x100c
  const sum = (at: number, length: number): number => {
    let n = 0
    for (let i = at; i < at + length; i++) n += buf[i]
    // La suma se hace con su propio hueco a cero.
    return (n - buf[at + 0x100a] - buf[at + 0x100b]) & 0xffff
  }
  const one = (pages: number[], length: number): Facts | undefined => {
    for (const page of pages) {
      const at = page * 0x80
      if (buf.toString('latin1', at + 0x24, at + 0x2a) !== 'ZELDA3' || sum(at, length) !== buf.readUInt16BE(at + 0x100a)) continue
      const equipment = buf.readUInt16BE(at + 0x6c)
      return majora({
        health: buf.readInt16BE(at + 0x34),
        magic: buf[at + 0x40],
        doubleMagic: buf[at + 0x41],
        doubleDefense: buf[at + 0x42],
        owls: buf.readUInt16BE(at + 0x46),
        items: [...buf.subarray(at + 0x70, at + 0x70 + 48)],
        sword: equipment & 15,
        shield: (equipment >> 4) & 15,
        upgrades: buf.readUInt32BE(at + 0xb8),
        quest: buf.readUInt32BE(at + 0xbc),
        week: buf.subarray(at + 0xef8, at + 0xef8 + 100)
      })
    }
    return undefined
  }
  // La de la estatua guarda también lo de ese momento, y su suma llega hasta ahí.
  const OWL = 0x3ca0
  const found = [one([0, 0x40], SAVE), one([0x80, 0xc0], SAVE), one([0x100, 0x180], OWL), one([0x200, 0x280], OWL)]
  return found.filter((f) => f !== undefined)
}

/** Majora's Mask 3D: la partida va detrás de ocho bytes, con una marca y lo que ocupa el fichero. */
const mm3d: SaveReader = (file) => {
  check(file.length >= 0x1a90 && file.toString('latin1', 0, 3) === 'MJR' && file.readUInt32LE(4) === file.length)
  const buf = file.subarray(8)
  const gear = buf.readUInt16LE(0x172)
  return [
    majora({
      health: buf.readUInt16LE(0x132),
      magic: buf[0x13e],
      doubleMagic: buf[0x13f],
      doubleDefense: buf[0x140],
      owls: buf.readUInt16LE(0x144),
      items: [...buf.subarray(0x174, 0x1ab)],
      sword: gear & 15,
      shield: (gear >> 4) & 15,
      upgrades: buf.readUInt32LE(0x1ec),
      quest: buf.readUInt32LE(0x1f0),
      week: buf.subarray(0x1248, 0x1248 + 100)
    })
  ]
}

/* -------------------------- Link's Awakening -------------------------- */

const LAS_ITEMS = ['sword', 'shield', 'bombs', 'bow', 'hookshot', 'boomerang', 'rod', 'shovel', 'powder', 'feather', 'bracelet', 'boots', 'ocarina']
const LAS_KEYS = ['flippers', 'medicine', 'tail', 'slime', 'angler', 'face', 'bird']
const LAS_INSTRUMENTS = ['cello', 'horn', 'bell', 'harp', 'marimba', 'triangle', 'organ', 'drum']
const LAS_UPGRADES = ['sword2', 'mirror', 'bracelet2', 'powder2', 'bombs2', 'arrows2', 'redtunic', 'bluetunic']
const LAS_SONGS = ['ballad', 'mambo', 'frog']

/** Link's Awakening: una partida por fichero. El launcher no da por terminado el juego: la partida no lo apunta. */
const las: SaveReader = (buf) => {
  check(buf.length === 0x5ee0 && buf.readUInt32LE(0) === 0x0e)
  const body = Buffer.from(buf.subarray(0xe0))
  body.writeUInt32LE(0, 0x5ec4 - 0xe0)
  check(crc32Raw(body, 0xedb88320) === buf.readUInt32LE(0x5ec4))
  const life = buf.readUInt16LE(0x34)
  check(life >= 12 && life <= 80)
  const facts: Facts = { hearts: Math.floor(life / 4) }
  const take = (prefix: string, names: string[], at: number, from = 0): void =>
    names.forEach((name, i) => {
      if (bit(buf, at, from + i)) facts[`${prefix}.${name}`] = 1
    })
  take('item', LAS_ITEMS, 0x5568)
  take('key', LAS_KEYS, 0x556c)
  take('instrument', LAS_INSTRUMENTS, 0x556c, 7)
  take('upgrade', LAS_UPGRADES, 0x555c)
  take('song', LAS_SONGS, 0x555b)
  return [
    {
      ...facts,
      instruments: count(facts, 'instrument'),
      upgrades: count(facts, 'upgrade'),
      songs: count(facts, 'song'),
      tunics: many(facts['upgrade.redtunic'], facts['upgrade.bluetunic']),
      bottles: [13, 14, 15].filter((n) => bit(buf, 0x5568, n)).length,
      seashells: Math.min(50, onesIn(buf, 0x5548, 8)),
      heartpieces: onesIn(buf, 0x5550, 4),
      trade: buf[0x555a] <= 0x0e ? buf[0x555a] : 0,
      leaves: onesIn(buf, 0x5582, 1),
      figures: onesIn(buf, 0x55a8, 4)
    }
  ]
}

export const zeldaReaders: Record<string, SaveReader> = { soh, oot3d, longshot, '2ship': ship2, mm64, mm3d, las }
