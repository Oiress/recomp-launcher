// Dónde estás en Descubrir, en el modo Deck. Lo comparten la pantalla (Discover.tsx), el menú de Start,
// donde están los filtros, y buscar, que vale desde cualquier sección. Dura mientras la app siga abierta.
import { useSyncExternalStore } from 'react'
import { FILTERS, type Filter } from '../views/Discover'

/** Los tipos de la interfaz táctil y, además, solo los juegos del catálogo del launcher. */
export type DeckFilter = Filter | 'curated'

export const DECK_FILTERS: { id: DeckFilter; label: string }[] = [...FILTERS, { id: 'curated', label: 'Catálogo del launcher' }]

export interface Browse {
  /** La sección: «Todos los juegos» o «Por consola». */
  tab: 'all' | 'consoles'
  /** «Por consola»: la que has abierto. */
  console: string | null
  /** Lo que has buscado en «Todos los juegos» y dentro de esa consola. */
  find: string
  findIn: string
  filter: DeckFilter
}

let browse: Browse = { tab: 'all', console: null, find: '', findIn: '', filter: 'all' }
const listeners = new Set<() => void>()

export const getBrowse = (): Browse => browse

export function setBrowse(patch: Partial<Browse>): void {
  browse = { ...browse, ...patch }
  listeners.forEach((l) => l())
}

export function useBrowse(): Browse {
  return useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, getBrowse)
}

/** La consola abierta, si estás en una. */
export const openedIn = (b: Browse): string | null => (b.tab === 'consoles' ? b.console : null)
