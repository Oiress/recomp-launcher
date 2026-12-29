import { dayDate, todayKey } from '@shared/completed'
import { CONSOLES } from '@shared/consoles'

export { consoleInfo, type ConsoleInfo } from '@shared/consoles'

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

/** 0:42, 12:05, 1:02:09 */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** «menos de 1 min», «4 min», «1 h 10 min» (para tiempos estimados). */
export function roughly(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return 'menos de 1 min'
  const totalMin = Math.round(s / 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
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

/** De un día sin hora («2026-12-03»): «hoy», «ayer», «hace 3 días» o «3 dic 2026». */
export function daysAgo(key?: string): string {
  const d = key ? dayDate(key) : undefined
  const today = dayDate(todayKey())
  if (!d || !today) return ''
  const n = Math.round((today.getTime() - d.getTime()) / 86_400_000)
  if (n <= 0) return 'hoy'
  if (n === 1) return 'ayer'
  if (n < 30) return `hace ${n} días`
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

const compact = new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 })
/** «2,7 M», «12,3 mil», «950». */
export const shortNumber = (n: number): string => compact.format(n)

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
