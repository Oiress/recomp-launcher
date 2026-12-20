/**
 * El momento de marcar un juego como completado: lo cuentan la animación (components/Completed.tsx) y,
 * en big picture, su sonido. Quien marca el juego no tiene que saber quién lo celebra.
 */

export interface Celebration {
  id: number
  name: string
}

type Listener = (c: Celebration) => void

const listeners = new Set<Listener>()
let seq = 0

export function celebrate(name: string): void {
  const c = { id: ++seq, name }
  for (const l of listeners) l(c)
}

export function onCelebrate(l: Listener): () => void {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
