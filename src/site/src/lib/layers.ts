import { useEffect, useRef, useState } from 'react'

export interface Layer {
  /** Su número, y no lo que enseña, es quien la distingue: al volver a lo de antes hace falta una capa nueva. */
  key: number
  id: string
  ready: boolean
}

/**
 * Lo elegido, en capas: al cambiar, lo nuevo aparece encima de lo de antes cuando su imagen ya ha cargado. Es lo que
 * hace el launcher con el fondo (useBackdrop.ts): espera a que te pares, y nunca hay más de dos.
 */
export function useLayers(id: string, wait: number): { layers: Layer[]; loaded: (key: number) => void } {
  const [layers, setLayers] = useState<Layer[]>([{ key: 0, id, ready: true }])
  const last = useRef(0)
  useEffect(() => {
    const t = setTimeout(() => {
      const key = ++last.current
      setLayers((ls) => {
        if (ls[ls.length - 1].id === id) return ls
        const under = ls.filter((l) => l.ready).slice(-1)
        // La de en medio no había llegado a cargar: basta con quitarla.
        return under[0]?.id === id ? under : [...under, { key, id, ready: false }]
      })
    }, wait)
    return () => clearTimeout(t)
  }, [id, wait])
  // Cuando la nueva ya se ve, la de debajo sobra. Se cuenta desde que empieza a pintarse: en un equipo lento, el fundido
  // puede empezar bastante después de que cargue.
  useEffect(() => {
    if (layers.length < 2 || !layers[layers.length - 1].ready) return
    let t: ReturnType<typeof setTimeout> | undefined
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        t = setTimeout(() => setLayers((ls) => ls.slice(-1)), 650)
      })
    })
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(t)
    }
  }, [layers])
  return { layers, loaded: (key) => setLayers((ls) => ls.map((l) => (l.key === key ? { ...l, ready: true } : l))) }
}
