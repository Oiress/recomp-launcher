export interface ConsoleInfo {
  name: string
  short: string
  color: string
}

const CONSOLES: Record<string, ConsoleInfo> = {
  switch: { name: 'Nintendo Switch', short: 'Switch', color: '#ff4554' },
  switch2: { name: 'Nintendo Switch 2', short: 'Switch 2', color: '#ff3f6e' },
  n64: { name: 'Nintendo 64', short: 'N64', color: '#3fbf6a' },
  gc: { name: 'GameCube', short: 'GameCube', color: '#8b6cff' },
  wii: { name: 'Wii', short: 'Wii', color: '#c7d2fe' },
  wiiu: { name: 'Wii U', short: 'Wii U', color: '#22b8f0' },
  x360: { name: 'Xbox 360', short: 'Xbox 360', color: '#6cc04a' },
  xbox: { name: 'Xbox', short: 'Xbox', color: '#6cc04a' },
  xone: { name: 'Xbox One', short: 'Xbox One', color: '#6cc04a' },
  ps1: { name: 'PlayStation', short: 'PS1', color: '#9aa7ff' },
  ps2: { name: 'PlayStation 2', short: 'PS2', color: '#5b7bff' },
  ps3: { name: 'PlayStation 3', short: 'PS3', color: '#5b7bff' },
  ps4: { name: 'PlayStation 4', short: 'PS4', color: '#4d8dff' },
  ps5: { name: 'PlayStation 5', short: 'PS5', color: '#e5e7f5' },
  psp: { name: 'PSP', short: 'PSP', color: '#b4bcd6' },
  vita: { name: 'PS Vita', short: 'Vita', color: '#4fb6ff' },
  snes: { name: 'Super Nintendo', short: 'SNES', color: '#a78bfa' },
  nes: { name: 'NES', short: 'NES', color: '#ff6b7a' },
  gba: { name: 'Game Boy Advance', short: 'GBA', color: '#8b7cff' },
  gb: { name: 'Game Boy', short: 'Game Boy', color: '#9bbc0f' },
  gbc: { name: 'Game Boy Color', short: 'GBC', color: '#f59e0b' },
  ds: { name: 'Nintendo DS', short: 'DS', color: '#cbd5e1' },
  '3ds': { name: 'Nintendo 3DS', short: '3DS', color: '#ff6b7a' },
  dc: { name: 'Dreamcast', short: 'Dreamcast', color: '#ff9f43' },
  saturn: { name: 'Saturn', short: 'Saturn', color: '#94a3b8' },
  genesis: { name: 'Mega Drive', short: 'Mega Drive', color: '#60a5fa' },
  arcade: { name: 'Arcade', short: 'Arcade', color: '#fbbf24' },
  pc: { name: 'PC', short: 'PC', color: '#9aa0c3' },
  other: { name: 'Otra', short: 'Recomp', color: '#9aa0c3' }
}

export function consoleInfo(id: string | undefined): ConsoleInfo {
  return CONSOLES[id ?? 'other'] ?? { name: id ?? 'Otra', short: (id ?? 'Recomp').toUpperCase(), color: '#9aa0c3' }
}

export const CONSOLE_OPTIONS = Object.entries(CONSOLES).map(([id, c]) => ({ id, name: c.name }))

export function bytes(n?: number): string {
  if (!n && n !== 0) return '—'
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(n >= 100 * 1024 ** 2 ? 0 : 1)} MB`
  if (n >= 1024) return `${Math.round(n / 1024)} KB`
  return `${n} B`
}

export function speed(bps?: number): string {
  if (!bps) return ''
  return `${bytes(bps)}/s`
}

export function playTime(seconds?: number): string {
  const s = seconds ?? 0
  if (s < 60) return s ? 'menos de 1 min' : 'sin jugar'
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

export function ago(iso?: string): string {
  if (!iso) return 'nunca'
  const diff = Date.now() - Date.parse(iso)
  if (Number.isNaN(diff)) return '—'
  const min = Math.round(diff / 60000)
  if (min < 1) return 'ahora mismo'
  if (min < 60) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.round(h / 24)
  if (d < 30) return d === 1 ? 'ayer' : `hace ${d} días`
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function dateTime(iso?: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

const REASONS: Record<string, string> = {
  sesion: 'Al cerrar el juego',
  manual: 'Copia manual',
  importado: 'Al incorporar',
  'antes-de-restaurar': 'Antes de restaurar',
  'antes-de-actualizar': 'Antes de actualizar',
  'antes-de-volver-atras': 'Antes de volver a una versión anterior',
  desinstalar: 'Al desinstalar'
}

export function reasonLabel(r: string): string {
  return REASONS[r] ?? r
}
