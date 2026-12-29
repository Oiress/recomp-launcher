import { consoleInfo, consoleRank } from '@shared/consoles'
import type { CatalogEntry, DiscoverEntry } from '@shared/types'

/**
 * La lista de Descubrir en big picture: buscar en ella y repartirla por consolas. No depende de la
 * página: se prueba con Node (tests/bigpicture.mjs).
 */

/** Sin mayúsculas ni tildes: «pokemon» también encuentra «Pokémon». */
export const plain = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

const texts = new WeakMap<CatalogEntry, string>()

/** Donde se busca: el juego, el proyecto, el repositorio y la consola. */
function textOf(e: CatalogEntry): string {
  let t = texts.get(e)
  if (t === undefined) {
    const c = consoleInfo(e.console)
    t = plain(`${e.name} ${e.project ?? ''} ${e.host ?? ''} ${e.repo} ${e.console} ${c.name} ${c.short}`)
    texts.set(e, t)
  }
  return t
}

/** Las que llevan todas las palabras, en su orden de siempre. */
export function searchList<T extends CatalogEntry>(list: T[], query: string): T[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  return words.length ? list.filter((e) => words.every((w) => textOf(e).includes(w))) : list
}

export interface ConsoleShelf {
  id: string
  name: string
  count: number
}

/** Las consolas que hay en la lista, en el orden de `@shared/consoles` (PC y móvil, al final). */
export function consolesOf(list: Pick<CatalogEntry, 'console'>[]): ConsoleShelf[] {
  const count = new Map<string, number>()
  for (const e of list) count.set(e.console, (count.get(e.console) ?? 0) + 1)
  return [...count]
    .map(([id, n]) => ({ id, name: consoleTitle(id), count: n }))
    .sort((a, b) => consoleRank(a.id) - consoleRank(b.id) || b.count - a.count)
}

/** Los juegos de una consola: delante, los del catálogo curado que el público no tiene (sin descargas, quedarían al final). */
export function gamesOf(list: DiscoverEntry[], id: string): DiscoverEntry[] {
  const all = list.filter((e) => e.console === id)
  return [...all.filter((e) => e.unlisted), ...all.filter((e) => !e.unlisted)]
}

export const consoleTitle = (id: string): string => (id === 'other' ? 'Sin clasificar' : consoleInfo(id).name)

const squash = (s: string): string => plain(s).replace(/[^\p{L}\p{N}]+/gu, '')

/** El nombre del proyecto, si dice algo que el del juego no dice («Ship of Harkinian», no «Super Tux Kart»). */
export function projectOf(e: Pick<CatalogEntry, 'name' | 'project'>): string | undefined {
  return e.project && squash(e.project) !== squash(e.name) ? e.project : undefined
}
