import { useEffect, useRef, useState } from 'react'

/**
 * Botones con nombre de función, no de posición: `a` es siempre «aceptar» y `b` «atrás».
 * En los mandos de Nintendo la A está a la derecha, así que con esa distribución se
 * respeta la letra que pone el mando (la A acepta), como en la consola.
 */
export type PadButton =
  | 'a'
  | 'b'
  | 'x'
  | 'y'
  | 'lb'
  | 'rb'
  | 'lt'
  | 'rt'
  | 'select'
  | 'start'
  | 'ls'
  | 'rs'
  | 'home'
  | 'up'
  | 'down'
  | 'left'
  | 'right'

export type PadFamily = 'xbox' | 'playstation' | 'nintendo'
export type PadLayout = 'auto' | PadFamily

export interface PadPress {
  /** Qué mando es (para pintar sus botones: A/B/X/Y o ✕○□△). */
  family: PadFamily
  /** Autorepetición de una dirección que sigue pulsada. */
  repeat: boolean
}

export interface GamepadOptions {
  /** Distribución de los botones de la cara: 'auto' la deduce de cada mando. */
  layout?: PadLayout
  /** Stick derecho: desplazamiento continuo, en px por fotograma. */
  onScroll?: (dx: number, dy: number) => void
}

// Distribución estándar de la Gamepad API (XInput y la mayoría de mandos en Chromium).
const SHARED: [number, PadButton][] = [
  [4, 'lb'],
  [5, 'rb'],
  [6, 'lt'],
  [7, 'rt'],
  [8, 'select'],
  [9, 'start'],
  [10, 'ls'],
  [11, 'rs'],
  [12, 'up'],
  [13, 'down'],
  [14, 'left'],
  [15, 'right'],
  [16, 'home']
]

// La cara va por posición: 0 abajo, 1 derecha, 2 izquierda, 3 arriba.
const FACE: Record<PadFamily, [number, PadButton][]> = {
  xbox: [
    [0, 'a'],
    [1, 'b'],
    [2, 'x'],
    [3, 'y']
  ],
  playstation: [
    [0, 'a'],
    [1, 'b'],
    [2, 'x'],
    [3, 'y']
  ],
  nintendo: [
    [1, 'a'],
    [0, 'b'],
    [3, 'x'],
    [2, 'y']
  ]
}

/** Qué mando es, por el nombre que da el sistema (incluye el fabricante: 054c Sony, 057e Nintendo). */
export function padFamily(id: string): PadFamily {
  const s = id.toLowerCase()
  // Primero Xbox: el suyo se llama «Xbox Wireless Controller» y el de Sony, «Wireless Controller».
  if (/xbox|xinput|045e/.test(s)) return 'xbox'
  if (/054c|dualsense|dualshock|playstation|wireless controller/.test(s)) return 'playstation'
  if (/057e|nintendo|pro controller|joy-con|joycon/.test(s)) return 'nintendo'
  return 'xbox'
}

const REPEATS = new Set<PadButton>(['up', 'down', 'left', 'right', 'lt', 'rt'])
const FIRST_REPEAT = 380
const REPEAT_EVERY = 110
/** Tras un rato pulsado, la repetición acelera (para recorrer listas largas). */
const FAST_AFTER = 1600
const FAST_EVERY = 60
const STICK = 0.55
const SCROLL_DEAD = 0.2
const SCROLL_SPEED = 16

interface Held {
  since: number
  last: number
  /** Ya estaba pulsado al recuperar el foco: no cuenta hasta soltarlo. */
  muted: boolean
}

/**
 * Lee los mandos conectados y avisa de cada pulsación, con autorepetición en las
 * direcciones y en los gatillos. Mientras la ventana no tiene el foco no hace nada (estás
 * jugando con ese mando en otra ventana), y al recuperarlo ignora lo que siga pulsado:
 * si cierras el juego con la A, esa A no vuelve a lanzarlo.
 */
export function useGamepad(onPress: (b: PadButton, info: PadPress) => void, opts: GamepadOptions = {}): void {
  const cb = useRef(onPress)
  cb.current = onPress
  const options = useRef(opts)
  options.current = opts

  useEffect(() => {
    let raf = 0
    let running = false
    let wasFocused = false
    const held = new Map<PadButton, Held>()

    const tick = (t: number) => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : []
      if (!pads.some(Boolean)) {
        running = false
        held.clear()
        return
      }
      raf = requestAnimationFrame(tick)
      if (!document.hasFocus()) {
        wasFocused = false
        held.clear()
        return
      }
      const layout = options.current.layout ?? 'auto'
      const down = new Map<PadButton, PadFamily>()
      let sx = 0
      let sy = 0
      for (const p of pads) {
        if (!p || !p.connected) continue
        const fam = layout === 'auto' ? padFamily(p.id) : layout
        for (const [idx, name] of FACE[fam]) if (p.buttons[idx]?.pressed) down.set(name, fam)
        for (const [idx, name] of SHARED) {
          const b = p.buttons[idx]
          if (b && (b.pressed || b.value > 0.5)) down.set(name, fam)
        }
        // Stick izquierdo: solo el eje dominante, para que una diagonal no mueva dos veces.
        const x = p.axes[0] ?? 0
        const y = p.axes[1] ?? 0
        if (Math.max(Math.abs(x), Math.abs(y)) > STICK) {
          if (Math.abs(x) > Math.abs(y)) down.set(x < 0 ? 'left' : 'right', fam)
          else down.set(y < 0 ? 'up' : 'down', fam)
        }
        // Stick derecho: desplazar, más rápido cuanto más se inclina.
        const rx = p.axes[2] ?? 0
        const ry = p.axes[3] ?? 0
        const curve = (v: number) => (Math.abs(v) < SCROLL_DEAD ? 0 : Math.sign(v) * ((Math.abs(v) - SCROLL_DEAD) / (1 - SCROLL_DEAD)) ** 2 * SCROLL_SPEED)
        sx += curve(rx)
        sy += curve(ry)
      }

      if (!wasFocused) {
        wasFocused = true
        for (const name of down.keys()) held.set(name, { since: t, last: t, muted: true })
      }
      for (const [name, family] of down) {
        const h = held.get(name)
        if (!h) {
          held.set(name, { since: t, last: t, muted: false })
          cb.current(name, { family, repeat: false })
        } else if (!h.muted && REPEATS.has(name)) {
          const heldFor = t - h.since
          const every = heldFor > FAST_AFTER ? FAST_EVERY : REPEAT_EVERY
          if (heldFor > FIRST_REPEAT && t - h.last >= every) {
            h.last = t
            cb.current(name, { family, repeat: true })
          }
        }
      }
      for (const name of [...held.keys()]) if (!down.has(name)) held.delete(name)
      if (sx || sy) options.current.onScroll?.(sx, sy)
    }

    const start = () => {
      if (running) return
      running = true
      raf = requestAnimationFrame(tick)
    }

    window.addEventListener('gamepadconnected', start)
    if (navigator.getGamepads?.().some(Boolean)) start()
    return () => {
      window.removeEventListener('gamepadconnected', start)
      cancelAnimationFrame(raf)
    }
  }, [])
}

/** Cuántos mandos hay conectados (el sistema solo los enseña después de pulsar un botón). */
export function usePadCount(): number {
  const [n, setN] = useState(() => (navigator.getGamepads?.() ?? []).filter(Boolean).length)
  useEffect(() => {
    const update = () => setN((navigator.getGamepads?.() ?? []).filter(Boolean).length)
    window.addEventListener('gamepadconnected', update)
    window.addEventListener('gamepaddisconnected', update)
    return () => {
      window.removeEventListener('gamepadconnected', update)
      window.removeEventListener('gamepaddisconnected', update)
    }
  }, [])
  return n
}
