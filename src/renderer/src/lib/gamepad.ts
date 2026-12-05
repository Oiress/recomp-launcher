import { useEffect, useRef } from 'react'

export type PadButton = 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'start' | 'up' | 'down' | 'left' | 'right'

// Distribución estándar (XInput / "standard" de la Gamepad API).
const BUTTONS: [PadButton, number][] = [
  ['a', 0],
  ['b', 1],
  ['x', 2],
  ['y', 3],
  ['lb', 4],
  ['rb', 5],
  ['start', 9],
  ['up', 12],
  ['down', 13],
  ['left', 14],
  ['right', 15]
]

const REPEATS = new Set<PadButton>(['up', 'down', 'left', 'right'])
const FIRST_REPEAT = 380
const REPEAT_EVERY = 110

/**
 * Lee los mandos conectados y avisa de cada pulsación (con autorepetición en
 * las direcciones). Se ignoran mientras la ventana no tiene el foco, para no
 * reaccionar cuando estás jugando con el mando en otra ventana.
 */
export function useGamepad(onPress: (b: PadButton) => void): void {
  const cb = useRef(onPress)
  cb.current = onPress

  useEffect(() => {
    let raf = 0
    let running = false
    const held = new Map<PadButton, number>()

    const tick = (t: number) => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : []
      if (!pads.some(Boolean)) {
        running = false
        held.clear()
        return
      }
      raf = requestAnimationFrame(tick)
      if (!document.hasFocus()) {
        held.clear()
        return
      }
      const down = new Set<PadButton>()
      for (const p of pads) {
        if (!p) continue
        for (const [name, idx] of BUTTONS) if (p.buttons[idx]?.pressed) down.add(name)
        const x = p.axes[0] ?? 0
        const y = p.axes[1] ?? 0
        if (x < -0.6) down.add('left')
        if (x > 0.6) down.add('right')
        if (y < -0.6) down.add('up')
        if (y > 0.6) down.add('down')
      }
      for (const name of down) {
        const since = held.get(name)
        if (since === undefined) {
          held.set(name, t)
          cb.current(name)
        } else if (REPEATS.has(name) && t - since > FIRST_REPEAT) {
          held.set(name, t - FIRST_REPEAT + REPEAT_EVERY)
          cb.current(name)
        }
      }
      for (const name of [...held.keys()]) if (!down.has(name)) held.delete(name)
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
