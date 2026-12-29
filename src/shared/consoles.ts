/**
 * Consolas de origen de las recomps: nombre, color y marca. Están en el orden en
 * que se enseñan (Descubrir): por marca y, dentro de cada una, de la más nueva a
 * la más antigua, primero las de sobremesa y luego las portátiles.
 */

export type ConsoleFamily = 'nintendo' | 'playstation' | 'xbox' | 'sega' | 'otras' | 'pc'

export interface ConsoleInfo {
  name: string
  short: string
  color: string
  family: ConsoleFamily
}

export const FAMILIES: { id: ConsoleFamily; name: string }[] = [
  { id: 'nintendo', name: 'Nintendo' },
  { id: 'playstation', name: 'PlayStation' },
  { id: 'xbox', name: 'Xbox' },
  { id: 'sega', name: 'Sega' },
  { id: 'otras', name: 'Otras' },
  { id: 'pc', name: 'PC y móvil' }
]

export const CONSOLES: Record<string, ConsoleInfo> = {
  switch2: { name: 'Nintendo Switch 2', short: 'Switch 2', color: '#ff3f6e', family: 'nintendo' },
  switch: { name: 'Nintendo Switch', short: 'Switch', color: '#ff4554', family: 'nintendo' },
  wiiu: { name: 'Wii U', short: 'Wii U', color: '#22b8f0', family: 'nintendo' },
  wii: { name: 'Wii', short: 'Wii', color: '#c7d2fe', family: 'nintendo' },
  gc: { name: 'GameCube', short: 'GameCube', color: '#8b6cff', family: 'nintendo' },
  n64: { name: 'Nintendo 64', short: 'N64', color: '#3fbf6a', family: 'nintendo' },
  snes: { name: 'Super Nintendo', short: 'SNES', color: '#a78bfa', family: 'nintendo' },
  nes: { name: 'NES', short: 'NES', color: '#ff6b7a', family: 'nintendo' },
  '3ds': { name: 'Nintendo 3DS', short: '3DS', color: '#ff6b7a', family: 'nintendo' },
  ds: { name: 'Nintendo DS', short: 'DS', color: '#cbd5e1', family: 'nintendo' },
  gba: { name: 'Game Boy Advance', short: 'GBA', color: '#8b7cff', family: 'nintendo' },
  gbc: { name: 'Game Boy Color', short: 'GBC', color: '#f59e0b', family: 'nintendo' },
  gb: { name: 'Game Boy', short: 'Game Boy', color: '#9bbc0f', family: 'nintendo' },
  vb: { name: 'Virtual Boy', short: 'Virtual Boy', color: '#ef4444', family: 'nintendo' },
  ps5: { name: 'PlayStation 5', short: 'PS5', color: '#e5e7f5', family: 'playstation' },
  ps4: { name: 'PlayStation 4', short: 'PS4', color: '#4d8dff', family: 'playstation' },
  ps3: { name: 'PlayStation 3', short: 'PS3', color: '#5b7bff', family: 'playstation' },
  ps2: { name: 'PlayStation 2', short: 'PS2', color: '#5b7bff', family: 'playstation' },
  ps1: { name: 'PlayStation', short: 'PS1', color: '#9aa7ff', family: 'playstation' },
  vita: { name: 'PS Vita', short: 'Vita', color: '#4fb6ff', family: 'playstation' },
  psp: { name: 'PSP', short: 'PSP', color: '#b4bcd6', family: 'playstation' },
  xseries: { name: 'Xbox Series X|S', short: 'Series X|S', color: '#6cc04a', family: 'xbox' },
  xone: { name: 'Xbox One', short: 'Xbox One', color: '#6cc04a', family: 'xbox' },
  x360: { name: 'Xbox 360', short: 'Xbox 360', color: '#6cc04a', family: 'xbox' },
  xbox: { name: 'Xbox', short: 'Xbox', color: '#6cc04a', family: 'xbox' },
  dc: { name: 'Dreamcast', short: 'Dreamcast', color: '#ff9f43', family: 'sega' },
  saturn: { name: 'Saturn', short: 'Saturn', color: '#94a3b8', family: 'sega' },
  s32x: { name: 'Sega 32X', short: '32X', color: '#f87171', family: 'sega' },
  genesis: { name: 'Mega Drive', short: 'Mega Drive', color: '#60a5fa', family: 'sega' },
  gg: { name: 'Game Gear', short: 'Game Gear', color: '#38bdf8', family: 'sega' },
  arcade: { name: 'Arcade', short: 'Arcade', color: '#fbbf24', family: 'otras' },
  pce: { name: 'PC Engine', short: 'PC Engine', color: '#fb923c', family: 'otras' },
  cdi: { name: 'Philips CD-i', short: 'CD-i', color: '#a3a3a3', family: 'otras' },
  atari2600: { name: 'Atari 2600', short: 'Atari 2600', color: '#e08e5a', family: 'otras' },
  amiga: { name: 'Amiga', short: 'Amiga', color: '#f472b6', family: 'otras' },
  other: { name: 'Otra consola', short: 'Recomp', color: '#9aa0c3', family: 'otras' },
  pc: { name: 'PC', short: 'PC', color: '#9aa0c3', family: 'pc' },
  mobile: { name: 'Móvil', short: 'Móvil', color: '#a5b4fc', family: 'pc' }
}

/** Otras formas de escribir la misma consola. */
const ALIASES: Record<string, string> = {
  xbox360: 'x360',
  '360': 'x360',
  xb360: 'x360',
  gamecube: 'gc',
  ngc: 'gc',
  gcn: 'gc',
  megadrive: 'genesis',
  md: 'genesis',
  nds: 'ds',
  n3ds: '3ds',
  psx: 'ps1',
  ps: 'ps1',
  dreamcast: 'dc',
  android: 'mobile',
  ios: 'mobile',
  dos: 'pc',
  windows: 'pc',
  linux: 'pc',
  mac: 'pc',
  ns: 'switch',
  nx: 'switch',
  ns2: 'switch2',
  xsx: 'xseries',
  xb1: 'xone',
  tg16: 'pce',
  turbografx: 'pce',
  '32x': 's32x',
  gamegear: 'gg',
  virtualboy: 'vb',
  a2600: 'atari2600'
}

/** Identificador de consola a partir de lo que diga el catálogo («Xbox 360», «xbox360», «x360»...). */
export function consoleId(origin?: string): string {
  const k = (origin ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '')
  if (!k) return 'other'
  return CONSOLES[k] ? k : (ALIASES[k] ?? k)
}

export function consoleInfo(id: string | undefined): ConsoleInfo {
  return CONSOLES[id ?? 'other'] ?? { name: id ?? 'Otra', short: (id ?? 'Recomp').toUpperCase(), color: '#9aa0c3', family: 'otras' }
}

const ORDER = Object.keys(CONSOLES)

/** Posición de la consola al ordenarlas (las desconocidas, al final). */
export function consoleRank(id: string): number {
  const i = ORDER.indexOf(id)
  return i < 0 ? ORDER.length + 1 : i
}
