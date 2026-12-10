// El modo Deck: cuándo va y qué mando hay (para pintar sus botones).
import { createContext } from 'react'
import { padFamily, type PadFamily } from '@renderer/lib/gamepad'
import type { State } from '../lib/app'
import type { Gamepad } from '../lib/native'

/**
 * Si va el modo Deck. En automático, con un mando conectado (también el que lleva puesto una consola
 * Android) o en una tele con Android TV; si no, la interfaz táctil. En Ajustes se fuerza a mano.
 */
export function deckOn(s: State): boolean {
  const mode = s.settings.deck
  if (mode === 'on') return true
  if (mode === 'off') return false
  return !!s.device?.tv || s.pads.length > 0
}

/** Por el fabricante (USB/Bluetooth) y, si no, por el nombre. */
const VENDOR: Record<number, PadFamily> = { 0x045e: 'xbox', 0x054c: 'playstation', 0x057e: 'nintendo' }

export function familyOf(pads: Gamepad[]): PadFamily {
  const p = pads[0]
  if (!p) return 'xbox'
  return VENDOR[p.vendor] ?? padFamily(p.name)
}

/** Dentro del modo Deck (las piezas compartidas con la interfaz táctil se adaptan: bloques que se enfocan…). */
export const DeckCtx = createContext(false)
