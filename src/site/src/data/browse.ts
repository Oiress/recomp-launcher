// La lista de juegos: buscar, filtrar y ordenar, y cómo se escribe eso en la dirección para poder compartirla o volver a
// ella. Sin página: se prueba con Node (tests/web.mjs).
import { plain } from '@renderer/bigpicture/catalogList'
import { consoleInfo } from '@shared/consoles'
import { PLATFORMS, type GameCard, type Platform } from './types'

export type Order = 'nuevo' | 'az'

export interface Browse {
  console?: string
  platform?: Platform
  order: Order
  query: string
}

export const EVERYTHING: Browse = { order: 'nuevo', query: '' }

const byName = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })
const time = (g: GameCard): number => (g.updated ? Date.parse(g.updated) : 0)

export function browse(games: GameCard[], b: Browse): GameCard[] {
  const words = plain(b.query).split(/\s+/).filter(Boolean)
  const list = games.filter((g) => {
    if (b.console && g.console !== b.console) return false
    if (b.platform && !g.platforms.includes(b.platform)) return false
    if (!words.length) return true
    const c = consoleInfo(g.console)
    const text = plain(`${g.name} ${g.project ?? ''} ${c.name} ${c.short}`)
    return words.every((w) => text.includes(w))
  })
  const name = (x: GameCard, y: GameCard): number => byName.compare(x.name, y.name)
  // Los que no se sabe cuándo salieron, al final.
  return list.sort(b.order === 'az' ? name : (x, y) => time(y) - time(x) || name(x, y))
}

export function toQuery(b: Browse): string {
  const q = new URLSearchParams()
  if (b.console) q.set('consola', b.console)
  if (b.platform) q.set('sistema', b.platform)
  if (b.order !== 'nuevo') q.set('orden', b.order)
  if (b.query.trim()) q.set('q', b.query.trim())
  const s = q.toString()
  return s ? `?${s}` : ''
}

/** Lo de la dirección que tenga sentido: una consola que está en la lista y un sistema que existe. */
export function fromQuery(search: string, consoles: string[]): Browse {
  const q = new URLSearchParams(search)
  const console = q.get('consola') ?? ''
  const platform = PLATFORMS.find((p) => p === q.get('sistema'))
  return {
    ...(consoles.includes(console) ? { console } : {}),
    ...(platform ? { platform } : {}),
    order: q.get('orden') === 'az' ? 'az' : 'nuevo',
    query: (q.get('q') ?? '').slice(0, 80)
  }
}
