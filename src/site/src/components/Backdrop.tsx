import type { Img } from '../data/types'
import { useLayers } from '../lib/layers'
import { Pic } from './Pic'

/** El fondo del juego elegido, como en el launcher: al cambiar, el nuevo aparece encima del anterior. */
export function Backdrop({ id, heroes, sizes = '100vw', className = '' }: { id: string; heroes: Record<string, Img>; sizes?: string; className?: string }) {
  const { layers, loaded } = useLayers(id, 140)
  return (
    <div className={`fondo ${className}`} aria-hidden>
      {layers.map((l) => (
        <Pic key={l.key} img={heroes[l.id]} sizes={sizes} first={l.key === 0} className={l.ready ? 'is-ready' : undefined} onLoad={() => loaded(l.key)} />
      ))}
    </div>
  )
}
