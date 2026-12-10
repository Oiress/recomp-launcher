// Las secciones de la app (las mismas con el dedo y en el modo Deck).
import type { IconName } from '../components/ui'

export type Tab = 'library' | 'discover' | 'settings'

export const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'library', label: 'Biblioteca', icon: 'library' },
  { id: 'discover', label: 'Descubrir', icon: 'compass' },
  { id: 'settings', label: 'Ajustes', icon: 'gear' }
]

/** Para que una pantalla pida ir a otra sección (App.tsx y el modo Deck lo escuchan). */
export function navigate(tab: Tab): void {
  window.dispatchEvent(new CustomEvent('rl-nav', { detail: tab }))
}
