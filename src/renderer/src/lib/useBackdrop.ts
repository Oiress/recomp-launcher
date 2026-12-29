import { useEffect, useRef, useState } from 'react'
import type { CatalogEntry } from '@shared/types'
import { artUrl } from './art'

export interface BackdropLayer {
  /** Su número, y no su imagen, es quien la distingue: al volver al juego de antes hace falta una capa nueva. */
  id: number
  src: string
  /** No tiene imagen de fondo: es su carátula, y se pinta difuminada. */
  blur: boolean
  ready: boolean
}

/**
 * El fondo del juego elegido: su imagen de fondo o, si no tiene, su carátula difuminada. Al cambiar de
 * juego, el nuevo aparece encima del anterior (sin pasar por el gris). Espera a que te pares en uno: al
 * recorrer los juegos deprisa no cambia a cada paso.
 */
export function useBackdrop(entry?: CatalogEntry): { layers: BackdropLayer[]; loaded: (id: number) => void } {
  const hero = artUrl(entry?.art?.hero)
  const src = hero ?? artUrl(entry?.art?.cover)
  const blur = !hero
  const [layers, setLayers] = useState<BackdropLayer[]>([])
  const showing = useRef(false)
  const lastId = useRef(0)
  showing.current = layers.length > 0
  useEffect(() => {
    if (!src) {
      setLayers([])
      return
    }
    // Como mucho dos: la que se ve y la nueva, que aparece encima. Si se reutilizara la capa que el juego tenía antes,
    // su imagen ya habría cargado, no volvería a avisar y no se vería.
    const put = () => {
      const id = ++lastId.current
      setLayers((ls) => {
        if (ls[ls.length - 1]?.src === src) return ls
        const under = ls.filter((l) => l.ready).slice(-1)
        // La del otro juego no había llegado a cargar: basta con quitarla.
        return under[0]?.src === src ? under : [...under, { id, src, blur, ready: false }]
      })
    }
    if (!showing.current) return put()
    const t = window.setTimeout(put, 140)
    return () => window.clearTimeout(t)
  }, [src, blur])
  const loaded = (id: number) => setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ready: true } : l)))
  // Cuando el nuevo ya se ve, el de debajo sobra.
  useEffect(() => {
    if (layers.length < 2 || !layers[layers.length - 1].ready) return
    const t = window.setTimeout(() => setLayers((ls) => ls.slice(-1)), 700)
    return () => window.clearTimeout(t)
  }, [layers])
  return { layers, loaded }
}
