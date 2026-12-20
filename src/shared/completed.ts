/**
 * Los juegos que has terminado: la sección «Completados» de la biblioteca.
 *
 * - Van en library.json (`completed`), aparte de lo instalado: siguen ahí aunque desinstales el juego o lo
 *   quites de la biblioteca. Cada apunte lleva lo que hace falta para enseñarlo (nombre, consola, carátula)
 *   y lo que llevabas al terminarlo (horas, logros, versión).
 * - El día va sin hora («2026-12-03»): así no cambia de día con la zona horaria.
 * - Los de varios PCs se juntan por la nube (data/library.json): de cada juego gana el apunte que cambió
 *   más tarde. Quitar uno deja la marca `removed`, para que la nube no lo devuelva.
 *
 * Sin Electron ni React: lo usan el proceso principal y la interfaz, y se prueba con Node.
 */
import type { CompletedGame } from './types'

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/

/** «2026-12-03», a partir del año, el mes (1-12) y el día. */
export function dayKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** El día de hoy, en la hora de este equipo. */
export function todayKey(now: Date = new Date()): string {
  return dayKey(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

/** Los días de un mes (1-12). */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

/** El año, el mes (1-12) y el día de «2026-12-03», o null si ese día no existe. */
export function parseDay(key: string): { year: number; month: number; day: number } | null {
  const m = DAY.exec(key)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null
  return { year, month, day }
}

/** El día como fecha, a mediodía: al darle formato, ninguna zona horaria lo pasa al día de al lado. */
export function dayDate(key: string): Date | null {
  const d = parseDay(key)
  return d ? new Date(d.year, d.month - 1, d.day, 12) : null
}

/** Vale para «lo terminé el…»: un día que existe, desde 1970 y no después de hoy. */
export function validCompletionDay(key: string, today: string = todayKey()): boolean {
  const d = parseDay(key)
  return !!d && d.year >= 1970 && key <= today
}

/** Un apunte que llega de fuera (la nube) solo se usa si tiene lo necesario. */
function usable(id: string, r: unknown): r is CompletedGame {
  if (!r || typeof r !== 'object') return false
  const c = r as Partial<CompletedGame>
  return c.id === id && typeof c.changed === 'string' && typeof c.at === 'string' && !!parseDay(c.at) && typeof c.name === 'string' && typeof c.console === 'string'
}

/**
 * Junta lo de este PC con lo de la nube. De cada juego se queda el apunte que cambió más tarde, también si
 * es la marca de quitado. `changed`: lo de este PC ha cambiado.
 */
export function mergeCompleted(
  local: Record<string, CompletedGame>,
  other?: Record<string, unknown> | null
): { merged: Record<string, CompletedGame>; changed: boolean } {
  const merged: Record<string, CompletedGame> = { ...local }
  let changed = false
  for (const [id, r] of Object.entries(other ?? {})) {
    if (!usable(id, r)) continue
    const mine = merged[id]
    if (mine && mine.changed >= r.changed) continue
    merged[id] = r
    changed = true
  }
  return { merged, changed }
}

/** Los que se enseñan: sin los quitados, del último que terminaste al primero. */
export function completedList(map?: Record<string, CompletedGame> | null): CompletedGame[] {
  return Object.values(map ?? {})
    .filter((c) => !c.removed)
    .sort((a, b) => (a.at === b.at ? b.changed.localeCompare(a.changed) : b.at.localeCompare(a.at)))
}

/** Por años, del más reciente al más antiguo. La lista llega ordenada (`completedList`). */
export function completedByYear(list: CompletedGame[]): { year: string; games: CompletedGame[] }[] {
  const out: { year: string; games: CompletedGame[] }[] = []
  for (const c of list) {
    const year = c.at.slice(0, 4)
    const last = out[out.length - 1]
    if (last?.year === year) last.games.push(c)
    else out.push({ year, games: [c] })
  }
  return out
}

type Achievements = { unlocked: number; total: number }

/**
 * Los logros de un completado: los de ahora, si el juego sigue instalado y llevas más (has seguido
 * jugando), o los que tenías al terminarlo.
 */
export function completedAchievements(c: CompletedGame, live?: (Achievements & { ready?: boolean }) | null): Achievements | undefined {
  const now = live && live.ready !== false && live.total > 0 ? { unlocked: live.unlocked, total: live.total } : undefined
  const then = c.achievements && c.achievements.total > 0 ? c.achievements : undefined
  if (now && then) return now.unlocked >= then.unlocked ? now : then
  return now ?? then
}

/** Todos los logros. */
export function isPerfect(a?: Achievements | null): boolean {
  return !!a && a.total > 0 && a.unlocked >= a.total
}

export interface CompletedStats {
  count: number
  /** Lo que llevabas jugado al terminarlos, sumado (de los que contó el launcher). */
  seconds: number
  consoles: number
  /** Con todos sus logros. */
  perfect: number
}

export function completedStats(list: CompletedGame[], live: (id: string) => (Achievements & { ready?: boolean }) | undefined = () => undefined): CompletedStats {
  return {
    count: list.length,
    seconds: list.reduce((n, c) => n + (c.playSeconds ?? 0), 0),
    consoles: new Set(list.map((c) => c.console)).size,
    perfect: list.filter((c) => isPerfect(completedAchievements(c, live(c.id)))).length
  }
}
