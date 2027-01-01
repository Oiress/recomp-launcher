import { join } from 'node:path'
import type { AchievementProgress, AchievementSpec, LauncherAchievement, RLPathEntry } from '@shared/types'
import type { OwnSet } from './ownachievements'
import { rsdkHas } from './ownlists'
import { READERS } from './savefacts'

/**
 * De lo que dice el catálogo de los logros de un juego (`achievements`) a lo que lee ownachievements.ts, con las rutas
 * de este equipo. Una lista que este launcher no sabe leer (el catálogo llega también a las versiones de antes) o que no
 * toca (Sonic 2, con los datos de Sonic 1) se queda fuera.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

const FORMATS: AchievementProgress['format'][] = ['lines', 'json', 'rsdk', 'x360', 'save']
/** Las listas que se leen a su manera, con los ficheros del código que hacen falta además del suyo. */
const OWN_LISTS: Record<string, string[]> = { totk: ['texts'], aoc: ['looks', 'ids', 'texts'] }

export interface SetEnv {
  /** La carpeta del juego donde está cada lista: una de su manifiesto, o dónde dice el catálogo. */
  folder: (folder: string | RLPathEntry[]) => Promise<string | undefined>
  /** Una ruta del catálogo ({install}/…) en este equipo. */
  expand: (path: string) => string | null
  /** La etiqueta de la versión instalada. */
  tag?: string
  /** El fichero donde el launcher guarda la lista número `n`, ya leída. */
  cache: (n: number) => string
  /** Las listas del launcher (`achievements` del catálogo). */
  items?: Record<string, LauncherAchievement[]>
}

const text = (v: unknown): v is string => typeof v === 'string' && v !== ''
const files = (v: unknown): string[] => [v].flat().filter(text)
/** Si esa lista a su manera es de las que este launcher sabe leer, con todos sus ficheros. */
const ownList = (list: { reader: string }): boolean =>
  Object.hasOwn(OWN_LISTS, list.reader) && OWN_LISTS[list.reader].every((key) => text((list as Record<string, unknown>)[key]))

export async function ownSets(spec: AchievementSpec | undefined, env: SetEnv): Promise<OwnSet[]> {
  const out: OwnSet[] = []
  if (!Array.isArray(spec?.sets)) return out
  for (const [i, s] of spec.sets.entries()) {
    const list = s?.list
    const unlocked = typeof s?.unlocked === 'string' ? { file: s.unlocked, format: 'lines' as const } : s?.unlocked
    if (!list || !unlocked || !FORMATS.includes(unlocked.format)) continue
    const save = unlocked.format === 'save'
    const paths = files(unlocked.file)
    // Solo una partida puede estar en varios ficheros.
    if (!paths.length || (!save && paths.length > 1) || (save && !Object.hasOwn(READERS, unlocked.reader ?? ''))) continue
    let source: OwnSet['source'] | undefined
    let goals: string | undefined
    if ('items' in list) {
      const all = env.items?.[list.items]
      const items = Array.isArray(all) ? all.filter((a) => !a.readers || a.readers.includes(unlocked.reader ?? '')) : []
      if (save && items.length) source = { items }
    } else if ('xdbf' in list) {
      const xex = env.expand(list.xdbf)
      if (xex) source = { xex }
    } else if (text(list.file) && ('reader' in list ? ownList(list) : 'match' in list ? text(list.match) : Array.isArray(list.fields))) {
      const refs = [...new Set([env.tag, s.ref])].filter(text)
      source = { refs, list, texts: s.texts, cache: env.cache(i + 1) }
      if ('goals' in list) goals = list.goals
    }
    if (!source) continue
    const root = await env.folder(s.folder)
    if (!root || (s.only && !(await rsdkHas(join(root, s.only.pack), s.only.has)))) continue
    if (goals && 'cache' in source) source.goals = join(root, goals)
    out.push({
      id: s.id,
      label: s.label,
      unlocked: { ...unlocked, files: paths.map((p) => join(root, p)) },
      icons: s.icons ? join(root, s.icons) : undefined,
      groups: s.groups,
      hidden: s.hidden,
      source
    })
  }
  return out
}
