// «Atrás» (botón B del mando, Escape o el gesto de Android): cierra lo último que se abrió.
import { useEffect, useRef } from 'react'

const stack: { run: () => void }[] = []

/** Mientras el componente esté montado, «atrás» llama a `handler` (lo último montado va primero). */
export function useBack(handler: () => void, enabled = true): void {
  const ref = useRef(handler)
  useEffect(() => {
    ref.current = handler
  })
  useEffect(() => {
    if (!enabled) return
    const item = { run: () => ref.current() }
    stack.push(item)
    return () => {
      const i = stack.lastIndexOf(item)
      if (i >= 0) stack.splice(i, 1)
    }
  }, [enabled])
}

/** Cierra lo de arriba. false si no había nada abierto. */
export function goBack(): boolean {
  const top = stack[stack.length - 1]
  if (!top) return false
  top.run()
  return true
}
