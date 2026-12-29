import type { GameView } from '@shared/types'
import { matcher } from '../bigpicture/catalogList'

/**
 * Los juegos de la biblioteca en orden y lo que enseña la barra lateral del escritorio. No depende de la página: se
 * prueba con Node (tests/escritorio.mjs).
 */

/** El filtro de la barra lateral. */
export type ListFilter = 'all' | 'installed'

const lastActivity = (g: GameView): string => g.installed?.lastPlayed ?? g.installed?.installedAt ?? ''

/** Instalados primero (lo último jugado delante); después el resto por nombre. */
export function sortGames(games: GameView[]): GameView[] {
  return [...games].sort((a, b) => {
    const ia = a.installed ? 0 : 1
    const ib = b.installed ? 0 : 1
    if (ia !== ib) return ia - ib
    if (a.installed && b.installed) {
      const la = lastActivity(a)
      const lb = lastActivity(b)
      if (la !== lb) return lb.localeCompare(la)
    }
    return a.entry.name.localeCompare(b.entry.name, 'es')
  })
}

export interface SideGroups {
  installed: GameView[]
  rest: GameView[]
}

/** Los dos grupos de la barra, con el filtro y la búsqueda (juego, proyecto o consola, sin tildes ni mayúsculas). */
export function sideGroups(games: GameView[], filter: ListFilter, query: string): SideGroups {
  const ok = matcher(query)
  const found = games.filter((g) => ok(g.entry))
  return {
    installed: found.filter((g) => g.installed),
    rest: filter === 'installed' ? [] : found.filter((g) => !g.installed)
  }
}
