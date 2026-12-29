// La web se maneja también con el teclado y con el mando, con el mismo código del launcher: el foco se mueve por la
// pantalla con spatial.ts (el del modo Deck) y el mando se lee con gamepad.ts (el de big picture).
import { padFamily, useGamepad, usePadCount, type PadButton, type PadFamily } from '@renderer/lib/gamepad'
import { useEffect, useRef, useState } from 'react'
import { focusFirst, move, topLayer, type Dir } from '../../../android/src/lib/spatial'
import { link } from './links'

const SECTIONS = [link.home, link.games, link.install]
const DIRS: PadButton[] = ['up', 'down', 'left', 'right']

/** El botón que enseña el mando en una página recién abierta (ver `usePad`). La cara de Nintendo va cambiada. */
const FIRST: Record<number, PadButton> = { 0: 'a', 1: 'b', 2: 'x', 3: 'y', 4: 'lb', 5: 'rb', 12: 'up', 13: 'down', 14: 'left', 15: 'right' }
const SWAP: Partial<Record<PadButton, PadButton>> = { a: 'b', b: 'a', x: 'y', y: 'x' }

const go = (url: string): void => location.assign(url)

function back(): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog[open]')
  if (dialog) return dialog.close()
  // Atrás, si vienes de la propia web; si no, a la portada.
  if (document.referrer.startsWith(location.origin) && history.length > 1) history.back()
  else if (location.pathname !== link.home) go(link.home)
}

function press(b: PadButton): void {
  document.documentElement.dataset.input = 'keys'
  if (DIRS.includes(b)) return void move(b as Dir)
  if (b === 'a') {
    const el = document.activeElement as HTMLElement | null
    if (!el || el === document.body || !topLayer().contains(el)) return void focusFirst()
    return el.click()
  }
  if (b === 'b') return back()
  if (document.querySelector('dialog[open]')) return
  if (b === 'lb' || b === 'rb') {
    // La ficha de un juego es de «Juegos».
    const at = location.pathname === link.home ? 0 : location.pathname.startsWith(link.games) ? 1 : 2
    const to = SECTIONS[at + (b === 'lb' ? -1 : 1)]
    if (to) go(to)
  }
  if (b === 'y') {
    const search = document.querySelector<HTMLInputElement>('#buscar')
    if (search) search.focus()
    else go(`${link.games}#buscar`)
  }
}

export function usePad(): void {
  useGamepad(press, { onScroll: (_, dy) => window.scrollBy(0, dy) })
  useEffect(() => {
    // En cada página, el navegador no enseña el mando hasta que se pulsa algo, y useGamepad no cuenta lo que ya estaba
    // pulsado. Esa primera pulsación es de verdad, salvo si es la A que ha abierto la página y sigue apretada.
    const first = (e: GamepadEvent) => {
      const at = e.gamepad.buttons.findIndex((b) => b.pressed)
      const name = FIRST[at]
      if (!name || performance.now() < 900) return
      press(padFamily(e.gamepad.id) === 'nintendo' ? (SWAP[name] ?? name) : name)
    }
    const mouse = () => delete document.documentElement.dataset.input
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key.startsWith('Arrow')) document.documentElement.dataset.input = 'keys'
    }
    window.addEventListener('gamepadconnected', first)
    window.addEventListener('pointerdown', mouse, true)
    window.addEventListener('keydown', keys, true)
    return () => {
      window.removeEventListener('gamepadconnected', first)
      window.removeEventListener('pointerdown', mouse, true)
      window.removeEventListener('keydown', keys, true)
    }
  }, [])
}

/** El mando conectado, para pintar sus botones. Sin mando, las teclas. */
export function usePadFamily(): PadFamily | null {
  const [ready, setReady] = useState(false)
  const n = usePadCount()
  useEffect(() => setReady(true), [])
  if (!ready || !n) return null
  const pad = navigator.getGamepads().find(Boolean)
  return pad ? padFamily(pad.id) : null
}

/** Las flechas, dentro de una fila o de una cuadrícula: mueven el foco en vez de la página. */
export function useArrows<T extends HTMLElement>(axis: 'x' | 'both'): React.RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const keys = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || (e.target as HTMLElement).matches('input, select')) return
      const dir = /^Arrow(Up|Down|Left|Right)$/.exec(e.key)?.[1]?.toLowerCase() as Dir | undefined
      if (!dir || (axis === 'x' && (dir === 'up' || dir === 'down'))) return
      e.preventDefault()
      move(dir)
    }
    el.addEventListener('keydown', keys)
    return () => el.removeEventListener('keydown', keys)
  }, [axis])
  return ref
}
