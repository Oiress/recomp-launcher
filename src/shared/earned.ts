/**
 * Los logros (y trofeos) que has conseguido, guardados aparte de la partida: siguen contando aunque la borres, empieces
 * otra, desinstales el juego o lo quites de la biblioteca.
 *
 * - Van en achievements.json, en el perfil del launcher, y con la nube activada también en data/achievements.json de tu
 *   repositorio privado. De cada uno se guarda su nombre, su descripción y cuándo lo conseguiste: lo que hace falta para
 *   enseñarlo sin el juego.
 * - Se apuntan al leerlos (src/main/earned.ts). Lo apuntado no se quita nunca.
 * - Los de varios PCs se juntan: cuentan los de todos y, de cada uno, la fecha más antigua.
 *
 * Sin Electron ni React: lo usa el proceso principal, y se prueba con Node.
 */
import type { Achievement, AchievementsView, EarnedGame, EarnedItem } from './types'

type Games = Record<string, EarnedGame>

const has = (o: object, key: string): boolean => Object.hasOwn(o, key)
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
/** «__proto__» no es una clave como las demás: con ella, un objeto se queda sin lo suyo. */
const usableKey = (k: string): boolean => k !== '__proto__'
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(v) && !Number.isNaN(Date.parse(v))

/** De dos fechas, la más antigua. */
const oldest = (a?: string, b?: string): string | undefined => (a && b ? (a < b ? a : b) : (a ?? b))

/* ------------------------------- apuntar ------------------------------- */

const ITEM: (keyof EarnedItem)[] = ['name', 'detail', 'at', 'points', 'group', 'game', 'grade']
const GAME = ['name', 'console', 'kind', 'source', 'total'] as const

/**
 * Apunta lo conseguido que se acaba de leer, de cada perfil del juego (`views`, con su lista). Devuelve el mismo apunte
 * si no cambia nada.
 *
 * Uno nuevo sin fecha lleva la de la partida en la que aparece. La primera vez que este PC lee el juego (`first`) se
 * queda sin ella: no se sabe cuándo lo conseguiste.
 */
export function recordEarned(
  prev: EarnedGame | undefined,
  game: { id: string; name: string; console: string },
  views: AchievementsView[],
  now: string,
  first: boolean
): EarnedGame | undefined {
  if (!views.length) return prev
  const profiles = { ...prev?.profiles }
  let changed = false
  for (const view of views) {
    const key = view.profile ?? ''
    if (!usableKey(key)) continue
    const had = has(profiles, key) ? profiles[key] : {}
    const next = { ...had }
    for (const a of view.items) {
      if (!a.unlocked || !usableKey(a.id)) continue
      const before = has(had, a.id) ? had[a.id] : undefined
      const seen = before || first ? undefined : view.updatedAt && view.updatedAt < now ? view.updatedAt : now
      const item: EarnedItem = {
        name: a.name,
        detail: a.description,
        at: oldest(a.unlockedAt, before?.at) ?? seen,
        points: a.points,
        group: a.group,
        game: a.game,
        grade: a.grade
      }
      if (before && ITEM.every((f) => before[f] === item[f])) continue
      next[a.id] = { ...before, ...item }
      changed = true
    }
    if (Object.keys(next).length) profiles[key] = next
  }
  if (!Object.keys(profiles).length) return prev
  const { kind, source, total } = views[0]
  const head = { name: game.name, console: game.console, kind, source, total }
  if (prev && !changed && GAME.every((f) => prev[f] === head[f])) return prev
  return { ...prev, id: game.id, ...head, changed: now, profiles }
}

/** Lo que hay apuntado de un juego, para saber después qué es nuevo. */
export function earnedKeys(rec: EarnedGame | undefined): Set<string> {
  return new Set(Object.entries(rec?.profiles ?? {}).flatMap(([p, items]) => Object.keys(items).map((id) => `${p}\n${id}`)))
}

/** Los apuntados que no estaban en `before`. */
export function earnedSince(rec: EarnedGame | undefined, before: ReadonlySet<string>): EarnedItem[] {
  return Object.entries(rec?.profiles ?? {}).flatMap(([p, items]) =>
    Object.entries(items)
      .filter(([id]) => !before.has(`${p}\n${id}`))
      .map(([, item]) => item)
  )
}

/** «Logro conseguido: Cazador de skulltulas.» o, si son muchos, los tres primeros y cuántos más. */
export function earnedText(items: EarnedItem[], kind?: EarnedGame['kind']): string {
  const noun = kind === 'trophies' ? 'trofeo' : 'logro'
  const names = items.slice(0, 3).map((i) => `«${i.name}»`)
  if (items.length > 3) names.push(`${items.length - 3} más`)
  if (items.length === 1) return `${noun[0].toUpperCase()}${noun.slice(1)} conseguido: ${names[0]}.`
  return `${items.length} ${noun}s conseguidos: ${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}.`
}

/* ------------------------------- juntar ------------------------------- */

/** Un apunte que llega de fuera (la nube, un fichero tocado a mano): lo que se entiende de él, o null. */
function usable(id: string, raw: unknown): EarnedGame | null {
  if (!usableKey(id) || !isObject(raw)) return null
  const g = raw as Partial<EarnedGame>
  if (g.id !== id || typeof g.name !== 'string' || typeof g.console !== 'string' || typeof g.source !== 'string' || !isDate(g.changed) || !isObject(g.profiles)) return null
  const profiles: EarnedGame['profiles'] = {}
  for (const [key, items] of Object.entries(g.profiles)) {
    if (!usableKey(key) || !isObject(items)) continue
    const fine = Object.entries(items as Record<string, EarnedItem>)
      .filter(([a, item]) => usableKey(a) && isObject(item) && typeof item.name === 'string' && typeof item.detail === 'string')
      .map(([a, item]) => [a, item.at === undefined || isDate(item.at) ? item : { ...item, at: undefined }] as const)
    if (fine.length) profiles[key] = Object.fromEntries(fine)
  }
  if (!Object.keys(profiles).length) return null
  return { ...(g as EarnedGame), total: Number.isInteger(g.total) && Number(g.total) >= 0 ? Number(g.total) : 0, profiles }
}

/** De un juego apuntado en dos sitios: los logros de los dos, y los textos del apunte más reciente. */
function mergeGame(mine: EarnedGame, theirs: EarnedGame): { game: EarnedGame; more: boolean } {
  const newer = theirs.changed > mine.changed
  const profiles = { ...mine.profiles }
  let more = false
  for (const [key, items] of Object.entries(theirs.profiles)) {
    const next = { ...(has(profiles, key) ? profiles[key] : {}) }
    for (const [id, item] of Object.entries(items)) {
      const have = has(next, id) ? next[id] : undefined
      const at = oldest(have?.at, item.at)
      if (!have || have.at !== at) more = true
      next[id] = { ...(newer || !have ? { ...have, ...item } : { ...item, ...have }), at }
    }
    profiles[key] = next
  }
  return { game: { ...(newer ? { ...mine, ...theirs } : { ...theirs, ...mine }), profiles }, more }
}

/**
 * Junta lo de un sitio con lo de otro. `changed`: el segundo traía algún logro que el primero no tenía, o una fecha más
 * antigua. Lo que llega roto se ignora.
 */
export function mergeEarned(local: Games, other?: Record<string, unknown> | null): { merged: Games; changed: boolean } {
  const merged: Games = { ...local }
  let changed = false
  for (const [id, raw] of Object.entries(isObject(other) ? other : {})) {
    const theirs = usable(id, raw)
    if (!theirs) continue
    const mine = has(merged, id) ? merged[id] : undefined
    const { game, more } = mine ? mergeGame(mine, theirs) : { game: theirs, more: true }
    merged[id] = game
    if (more) changed = true
  }
  return { merged, changed }
}

/* ------------------------------- enseñar ------------------------------- */

const ONLY_MINE = 'Aquí salen solo los que ya tienes: la lista entera sale del juego instalado.'

const fullest = (profiles: EarnedGame['profiles']): string =>
  Object.keys(profiles).reduce((best, key) => (Object.keys(profiles[key]).length > Object.keys(profiles[best]).length ? key : best))

const fromRecord = (id: string, e: EarnedItem): Achievement => ({
  id,
  name: e.name,
  description: e.detail,
  unlocked: true,
  unlockedAt: e.at,
  points: e.points,
  group: e.group,
  game: e.game,
  grade: e.grade
})

/**
 * La lista del juego (`view`) con lo apuntado: lo que conseguiste alguna vez cuenta, aunque la partida de ahora no lo
 * tenga. Sin la lista (el juego no está instalado, o no se puede leer), lo apuntado. `profile`: el perfil que se quiere
 * ver, que puede estar ya solo en lo apuntado.
 */
export function withEarned(view: AchievementsView | null, rec: EarnedGame | undefined, profile?: string): AchievementsView | null {
  if (!rec) return view
  const names = Object.keys(rec.profiles).filter((p) => p)
  const profiles = [...new Set([...(view?.profiles ?? []), ...names])]
  const gone = profile && names.includes(profile) && !view?.profiles.includes(profile) ? profile : undefined
  const key = gone ?? view?.profile ?? (has(rec.profiles, '') ? '' : fullest(rec.profiles))
  const got = has(rec.profiles, key) ? rec.profiles[key] : {}
  const list = view?.items ?? []
  const items = list.map((a) => {
    const live = gone ? { ...a, unlocked: false, unlockedAt: undefined, progress: undefined } : a
    const mine = has(got, a.id) ? got[a.id] : undefined
    if (!mine) return live
    if (!live.unlocked) return { ...live, name: mine.name, description: mine.detail, unlocked: true, unlockedAt: mine.at }
    return { ...live, unlockedAt: oldest(live.unlockedAt, mine.at) }
  })
  // Uno que ya no está en la lista del juego sigue conseguido. Los del launcher no: si se quita uno, es que estaba mal.
  if (!(list.length && view?.kind === 'save')) {
    const ids = new Set(list.map((a) => a.id))
    for (const [id, e] of Object.entries(got)) if (!ids.has(id)) items.push(fromRecord(id, e))
  }
  const unlocked = items.filter((a) => a.unlocked).length
  return {
    ...view,
    source: view?.source ?? rec.source,
    kind: view ? view.kind : rec.kind,
    notice: view?.notice ?? (list.length ? undefined : ONLY_MINE),
    profile: key || undefined,
    profiles,
    updatedAt: gone ? undefined : view?.updatedAt,
    unlocked: list.length ? unlocked : Math.max(unlocked, view?.unlocked ?? 0),
    total: list.length ? items.length : Math.max(rec.total, items.length),
    items
  }
}
