// Mover el foco con la cruceta (o las flechas): al elemento más cercano en esa dirección, prefiriendo
// los que están en la misma fila o columna. Cada capa (hoja de un juego, diálogo) tiene su foco y lo
// devuelve al cerrarse.
// - `data-nav-wall="x"` (o "y", o "both"): en ese eje no se sale de ahí. Las filas de la portada del
//   modo Deck, como en la Switch: a la derecha del último icono no hay nada.
// - `data-nav-entry`: al entrar desde fuera, el foco va al que lleva `data-nav-active` (el juego
//   elegido de la portada), no al que quede más cerca.
import { useEffect, useRef } from 'react'

export type Dir = 'up' | 'down' | 'left' | 'right'

const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** La capa de arriba: la última abierta con data-layer, o la página. */
export function topLayer(): HTMLElement {
  const layers = document.querySelectorAll<HTMLElement>('[data-layer]')
  return layers[layers.length - 1] ?? document.body
}

function visible(el: HTMLElement): boolean {
  if (el.closest('[inert], [aria-hidden="true"]')) return false
  const r = el.getBoundingClientRect()
  if (r.width < 2 || r.height < 2) return false
  const st = getComputedStyle(el)
  return st.visibility !== 'hidden' && st.display !== 'none'
}

export function focusables(root: HTMLElement = topLayer()): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible)
}

export function focusEl(el: HTMLElement | null | undefined): boolean {
  if (!el) return false
  el.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  return document.activeElement === el
}

/** El primero que pida el foco (data-autofocus) o el primero de la capa. */
export function focusFirst(root: HTMLElement = topLayer()): boolean {
  const items = focusables(root)
  return focusEl(items.find((e) => e.hasAttribute('data-autofocus')) ?? items[0])
}

/** Un diálogo que no cabe entero: arriba y abajo desplazan su texto cuando no hay otro botón en esa dirección. */
function scrollDialog(root: HTMLElement, dir: Dir): boolean {
  const box = root.querySelector<HTMLElement>('.dialog__body')
  if (!box || (dir !== 'up' && dir !== 'down')) return false
  const left = dir === 'up' ? box.scrollTop : box.scrollHeight - box.clientHeight - box.scrollTop
  if (left < 2) return false
  box.scrollBy({ top: (dir === 'up' ? -1 : 1) * Math.min(left, Math.max(40, box.clientHeight * 0.6)), behavior: 'smooth' })
  return true
}

export function move(dir: Dir): boolean {
  const root = topLayer()
  const current = document.activeElement as HTMLElement | null
  if (!current || current === document.body || !root.contains(current)) return focusFirst(root)
  const from = current.getBoundingClientRect()
  const fx = from.left + from.width / 2
  const fy = from.top + from.height / 2
  const wall = current.closest<HTMLElement>(
    dir === 'left' || dir === 'right' ? '[data-nav-wall="x"], [data-nav-wall="both"]' : '[data-nav-wall="y"], [data-nav-wall="both"]'
  )
  let best: HTMLElement | null = null
  let bestScore = Infinity
  for (const el of focusables(root)) {
    if (el === current || el.contains(current) || current.contains(el)) continue
    if (wall && !wall.contains(el)) continue
    const r = el.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    let main: number
    let cross: number
    let inBeam: boolean
    if (dir === 'down' || dir === 'up') {
      const ahead = dir === 'down' ? r.top >= from.bottom - 4 || cy > fy + from.height / 2 : r.bottom <= from.top + 4 || cy < fy - from.height / 2
      if (!ahead) continue
      main = dir === 'down' ? Math.max(0, r.top - from.bottom) : Math.max(0, from.top - r.bottom)
      cross = Math.abs(cx - fx)
      inBeam = r.left < from.right - 2 && r.right > from.left + 2
    } else {
      const ahead = dir === 'right' ? r.left >= from.right - 4 || cx > fx + from.width / 2 : r.right <= from.left + 4 || cx < fx - from.width / 2
      if (!ahead) continue
      main = dir === 'right' ? Math.max(0, r.left - from.right) : Math.max(0, from.left - r.right)
      cross = Math.abs(cy - fy)
      inBeam = r.top < from.bottom - 2 && r.bottom > from.top + 2
    }
    const score = inBeam ? main + cross * 0.2 : main + cross * 2 + 120
    if (score < bestScore) {
      bestScore = score
      best = el
    }
  }
  if (!best) return scrollDialog(root, dir)
  // Al volver a una fila desde fuera, al que estaba elegido.
  const group = best.closest<HTMLElement>('[data-nav-entry]')
  if (group && !group.contains(current)) {
    const active = group.querySelector<HTMLElement>('[data-nav-active]')
    if (active && visible(active)) best = active
  }
  return focusEl(best)
}

/**
 * Una capa (hoja o diálogo): al abrirse pone el foco dentro si se maneja con mando o teclado, y al
 * cerrarse lo devuelve a donde estaba.
 */
export function useLayerFocus<T extends HTMLElement>(): React.RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const keyboard = document.documentElement.dataset.input === 'keys'
    if (keyboard && ref.current) requestAnimationFrame(() => ref.current && focusFirst(ref.current))
    return () => {
      if (before && document.contains(before) && document.documentElement.dataset.input === 'keys') focusEl(before)
    }
  }, [])
  return ref
}

/**
 * Cómo se está usando la app: «keys» (mando o teclado: se ve el foco y hay leyenda) o «touch».
 * Se guarda en <html data-input>.
 */
export function trackInput(): () => void {
  const root = document.documentElement
  root.dataset.input = 'touch'
  const keys = (e: KeyboardEvent) => {
    if (e.key.startsWith('Arrow') || e.key === 'Enter' || e.key === 'Escape' || /^F\d+$/.test(e.key) || e.key.startsWith('Page'))
      root.dataset.input = 'keys'
  }
  const touch = () => (root.dataset.input = 'touch')
  window.addEventListener('keydown', keys, true)
  window.addEventListener('pointerdown', touch, true)
  return () => {
    window.removeEventListener('keydown', keys, true)
    window.removeEventListener('pointerdown', touch, true)
  }
}
