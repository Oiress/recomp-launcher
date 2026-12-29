import { consoleInfo, consoleRank } from '@shared/consoles'
import type { CatalogEntry, DiscoverEntry } from '@shared/types'

/**
 * La lista de Descubrir: buscar en ella, ordenarla y repartirla por consolas. La usan big picture, el
 * escritorio y el modo Deck de la app Android. No depende de la página: se prueba con Node
 * (tests/bigpicture.mjs y tests/escritorio.mjs).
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

/** Lleva todas las palabras de la búsqueda. Sin búsqueda, todas valen. */
export function matcher(query: string): (e: CatalogEntry) => boolean {
  const words = plain(query).split(/\s+/).filter(Boolean)
  return (e) => words.every((w) => textOf(e).includes(w))
}

/** Las que llevan todas las palabras, en su orden de siempre. */
export function searchList<T extends CatalogEntry>(list: T[], query: string): T[] {
  return query.trim() ? list.filter(matcher(query)) : list
}

/** Cómo se ordena la cuadrícula del escritorio: lo más descargado, lo más nuevo o de la A a la Z. */
export type DiscoverOrder = 'downloads' | 'new' | 'name'

const byName = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

/**
 * La lista, ordenada. Lo que no se sabe (las descargas de una que solo está en el curado, la fecha de una sin
 * versiones) va al final, no como si fuera un cero. «Novedad» es el día de su primera versión: un proyecto de
 * hace años no es nuevo por publicar otra. A igualdad, lo más descargado delante.
 */
export function sortList(list: DiscoverEntry[], order: DiscoverOrder): DiscoverEntry[] {
  const most = (a: DiscoverEntry, b: DiscoverEntry): number => (b.downloads ?? -1) - (a.downloads ?? -1)
  const name = (a: DiscoverEntry, b: DiscoverEntry): number => byName.compare(a.name, b.name)
  const newest = (a: DiscoverEntry, b: DiscoverEntry): number => {
    const x = a.since ?? ''
    const y = b.since ?? ''
    return x === y ? 0 : x < y ? 1 : -1
  }
  const by: Record<DiscoverOrder, (a: DiscoverEntry, b: DiscoverEntry) => number> = {
    downloads: (a, b) => most(a, b) || name(a, b),
    new: (a, b) => newest(a, b) || most(a, b) || name(a, b),
    name: (a, b) => name(a, b) || most(a, b)
  }
  return [...list].sort(by[order])
}

/** Las de PC y móvil no son recompilaciones de consola: en «Todas» solo salen si se piden. */
export const isConsoleGame = (e: CatalogEntry): boolean => consoleInfo(e.console).family !== 'pc'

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
