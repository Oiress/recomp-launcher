import { createHash } from 'node:crypto'
import { open, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { AchievementMatch, AchievementRows } from '@shared/types'
import { cRows, LITERAL, literalText, withoutComments } from './csource'

/**
 * Cómo se lee la lista de logros de cada juego: una tabla de su código, lo que casa con una expresión regular o, si va
 * repartida por varios ficheros, a su manera (Tears of the Kingdom y Age of Calamity). En el catálogo solo va dónde está
 * y qué forma tiene.
 *
 * Sin dependencias de Electron: se puede probar con Node.
 */

const MAX_ITEMS = 2000

export interface ListItem {
  /** Como lo cuenta el juego, desde 1: es el nombre de su icono. */
  number: number
  id: string
  name: string
  detail: string
  /** La descripción mientras no lo tienes, si es otra. */
  locked?: string
  points?: number
  /** Su grupo, con el nombre que le da el código («Story»). */
  group?: string
  /** Hasta dónde hay que llegar, si se cuenta. */
  goal?: number
  /** Uno por meta: «kills_» con 1, 100 y 1000. El jugador puede cambiarlas en un fichero, en la línea `key`. */
  tiers?: { key: string; goals: number[] }
}

interface RowData {
  id?: string
  number?: number
  name?: string
  detail?: string
  points?: number
  group?: string
  goal?: number
  from?: string
  to?: string
}

const isRows = (spec: AchievementRows | AchievementMatch): spec is AchievementRows => Array.isArray((spec as AchievementRows).fields)

/** En una línea y sin espacios de más: unos juegos parten sus textos para que quepan en su menú. */
const clean = (s: string): string => s.replace(/\s+/g, ' ').trim()

/* ------------------------------ una tabla ------------------------------ */

/** Las filas de `source` que casan con `fields`: tantos valores como dice, y cada uno de su tipo. */
function tableRows(source: string, fields: AchievementRows['fields']): RowData[] {
  const out: RowData[] = []
  for (const row of cRows(source)) {
    if (row.length !== fields.length) continue
    const data: RowData = {}
    const fits = fields.every((f, i) => {
      const v = row[i]
      if (f === '-') return true
      if (f === 'number' || f === 'points') {
        if (v.kind !== 'number' || !/^\d{1,9}$/.test(v.text)) return false
        data[f] = Number(v.text)
        return true
      }
      if (f === 'group') {
        if (v.kind === 'number') return false
        data.group = v.text.split('::').pop()
        return true
      }
      if (v.kind !== 'text') return false
      data[f] = f === 'id' ? v.text : clean(v.text)
      return true
    })
    if (fits) out.push(data)
  }
  return out
}

/* ------------------------- una expresión regular ------------------------- */

/** La expresión del catálogo, con sus «{name}» ya como un texto entre comillas. */
export function matchPattern(match: string): RegExp {
  const src = match.replace(/\{(id|name|detail|from|to|_)\}/g, (_m, key: string) => (key === '_' ? `(?:${LITERAL})` : `(?<${key}>${LITERAL})`))
  return new RegExp(src, 'g')
}

/** Un texto de la fila: entre comillas, o el nombre de una constante del mismo fichero (`kGet = "Get the %s."`). */
function textValue(raw: string, source: string): string {
  if (raw.startsWith('"')) return literalText(raw)
  if (!/^[A-Za-z_]\w*$/.test(raw)) return raw
  const named = new RegExp(`\\b${raw}\\s*(?:\\[\\s*\\])?\\s*=\\s*(${LITERAL})`).exec(source)
  return named ? literalText(named[1]) : ''
}

function matchRows(file: string, spec: AchievementMatch): RowData[] {
  const source = withoutComments(file)
  let text = source
  if (spec.from) {
    const i = text.indexOf(spec.from)
    if (i < 0) return []
    text = text.slice(i + spec.from.length)
  }
  if (spec.to) {
    const i = text.indexOf(spec.to)
    if (i < 0) return []
    text = text.slice(0, i)
  }
  const out: RowData[] = []
  const int = (v: string | undefined): number | undefined => (v !== undefined && /^\d{1,9}$/.test(v) ? Number(v) : undefined)
  for (const m of text.matchAll(matchPattern(spec.match))) {
    const g = m.groups ?? {}
    const word = [g.arg, g.arg2].map((a) => (a === undefined ? undefined : spec.words?.[a])).find((w) => w !== undefined)
    const say = (raw: string | undefined): string | undefined =>
      raw === undefined ? undefined : clean(textValue(raw, source).replace(/%s/g, () => word ?? '…'))
    const index = int(g.index)
    out.push({
      id: g.id === undefined ? undefined : g.id.startsWith('"') ? literalText(g.id) : g.id,
      number: int(g.number) ?? (index === undefined ? undefined : index + 1),
      name: say(g.name),
      detail: say(g.detail),
      points: int(g.points),
      group: g.group || undefined,
      goal: int(g.goal),
      from: say(g.from),
      to: say(g.to)
    })
    // Un diccionario trae todos los textos del juego; una lista de logros, no tantos.
    if (out.length > MAX_ITEMS * 20) return []
  }
  return out
}

const rowsOf = (source: string, spec: AchievementRows | AchievementMatch): RowData[] => (isRows(spec) ? tableRows(source, spec.fields) : matchRows(source, spec))

/* ------------------------------- la lista ------------------------------- */

/** La lista de logros de un fichero del código, o null si ya no tiene la forma que dice el catálogo. */
export function parseList(source: string, spec: AchievementRows | AchievementMatch): ListItem[] | null {
  const rows = rowsOf(source, spec)
  if (!rows.length || rows.length > MAX_ITEMS) return null
  const ids = new Set<string>()
  const numbers = new Set<number>()
  const out: ListItem[] = []
  for (const [i, r] of rows.entries()) {
    const number = r.number ?? i + 1
    // En una tabla, el id es obligatorio; una lista sin ids los cuenta por su sitio.
    const id = r.id ?? (isRows(spec) ? undefined : String(number))
    if (!id || ids.has(id) || numbers.has(number)) return null
    ids.add(id)
    numbers.add(number)
    const item: ListItem = { number, id, name: r.name || id, detail: r.detail ?? '', points: r.points, group: r.group }
    if (r.goal !== undefined && r.goal > 1) item.goal = r.goal
    out.push(item)
  }
  return out
}

/**
 * La lista con otros textos, los de su traducción: un diccionario, o los mismos logros por su id o en el mismo orden.
 * Null si no es su traducción (no hay uno por logro, o el diccionario está vacío).
 */
export function withTexts(list: ListItem[], source: string, spec: AchievementRows | AchievementMatch): ListItem[] | null {
  const rows = rowsOf(source, spec)
  if (!rows.length) return null
  if (rows.every((r) => r.from !== undefined)) {
    const words = new Map(rows.filter((r) => r.to).map((r) => [r.from ?? '', r.to ?? '']))
    return list.map((a) => ({ ...a, name: words.get(a.name) ?? a.name, detail: words.get(a.detail) ?? a.detail }))
  }
  if (rows.every((r) => r.id)) {
    const byId = new Map(rows.map((r) => [r.id, r]))
    if (!list.every((a) => byId.has(a.id))) return null
    return list.map((a) => ({ ...a, name: byId.get(a.id)?.name || a.name, detail: byId.get(a.id)?.detail || a.detail }))
  }
  if (rows.length !== list.length) return null
  return list.map((a, i) => ({ ...a, name: rows[i].name || a.name, detail: rows[i].detail || a.detail }))
}

/* ------------------------ Tears of the Kingdom ------------------------ */

/** El grupo de cada meta en el menú del juego, por cómo la llama su código (STATS_…). */
const TOTK_GROUP: Record<string, string> = {
  KILLS: 'monsters',
  KINDS: 'monsters',
  FAMILY: 'hunting',
  WEAPONS: 'collection',
  ARMOR: 'collection',
  SETS: 'collection',
  ITEMS: 'collection',
  COMPENDIUM: 'collection',
  MEALS: 'kitchen',
  ELIXIRS: 'kitchen',
  SIMPLE: 'kitchen',
  DUBIOUS: 'kitchen',
  DISTANCE: 'travel',
  DIST_SKY: 'travel',
  DIST_DEPTHS: 'travel',
  HEARTS: 'hero',
  STAMINA: 'hero'
}

const ints = (s: string): number[] => (s.match(/\d+/g) ?? []).map(Number)

/**
 * La lista de totk-pc-recomp (`runtime/stats.c`): los de la historia, uno a uno, y luego las metas por tramos, que
 * siguen siendo una fila cada una (`tiers`) hasta que `expandTiers` mira las del jugador. Los nombres de los monstruos
 * los saca el juego de tu copia; aquí van los que les da su código.
 */
export function totkList(file: string, texts: string): ListItem[] | null {
  const code = withoutComments(file)
  const ui = new Map([...texts.matchAll(new RegExp(`\\[(UI_ACH_\\w+)\\]\\s*=\\s*(${LITERAL})`, 'g'))].map((m) => [m[1], clean(literalText(m[2]))]))
  const out: Omit<ListItem, 'number'>[] = []
  for (const m of code.matchAll(/\{\s*STORY_(\w+)\s*,\s*"(\w+)"\s*,/g)) {
    const name = ui.get(`UI_ACH_S_${m[1]}`)
    if (name) out.push({ id: m[2], name, detail: '', group: 'story' })
  }
  const stories = out.length
  const arrays = new Map([...code.matchAll(/\b(\w+)\[\]\s*=\s*\{([\d,\s]+)\}/g)].map((m) => [m[1], ints(m[2])]))
  const families = [...code.matchAll(/\{\s*"Enemy_(\w+)"\s*,\s*"(\w+)"\s*,\s*\{([\d,\s]+)\}\s*\}/g)]
  const title = (kind: string): string | undefined => ui.get(`UI_ACH_T_${kind === 'DISTANCE' ? 'DIST' : kind}`)
  for (const m of code.matchAll(/\bset_add\(\s*(?:"(\w+)"\s*,\s*"(\w+)"\s*,\s*STATS_(\w+)\s*,\s*-1\s*,\s*(\w+)\s*,\s*(\d+)|(kFamilies)\[)/g)) {
    if (m[6]) {
      for (const f of families) {
        const monster = f[2].replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        const name = title('FAMILY')?.replace('%s', monster)
        if (name) out.push({ id: `family_${f[1]}`, name, detail: '', group: TOTK_GROUP.FAMILY, tiers: { key: f[2], goals: ints(f[3]).filter((n) => n > 0) } })
      }
      continue
    }
    const name = title(m[3])
    const goals = arrays.get(m[4])?.slice(0, Number(m[5]))
    if (name && goals?.length) out.push({ id: m[2], name, detail: '', group: TOTK_GROUP[m[3]], tiers: { key: m[1], goals } })
  }
  if (!stories || out.length === stories) return null
  return out.map((a, i) => ({ number: i + 1, ...a }))
}

const MAX_GOALS = 6

/** Las metas que el jugador ha puesto en su `goals.ini`, como las lee el juego: una línea mal escrita no cuenta. */
export function parseGoals(content: string): Map<string, number[]> {
  const out = new Map<string, number[]>()
  for (const raw of content.replace(/^\uFEFF/, '').split(/[\r\n]+/)) {
    const line = raw.replace(/[#;].*$/, '')
    const m = /^\s*([A-Za-z_]+)[^=]*=(.*)$/.exec(line)
    if (!m) continue
    const goals: number[] = []
    const fine = m[2]
      .split(/[\s,]+/)
      .filter(Boolean)
      .every((v) => {
        const n = /^\d{1,10}$/.test(v) ? Number(v) : 0
        // Con seis metas ya no cabe otra, tampoco una repetida.
        if (n < 1 || n > 1_000_000_000 || goals.length === MAX_GOALS) return false
        if (!goals.includes(n)) goals.push(n)
        return true
      })
    if (fine) out.set(m[1].toLowerCase(), goals.sort((a, b) => a - b))
  }
  return out
}

/** Una fila por meta: «Defeat %u monsters» con 1, 100 y 1000 son tres logros, `kills_1`, `kills_100` y `kills_1000`. */
export function expandTiers(list: ListItem[], goalsIni?: string): ListItem[] {
  if (!list.some((a) => a.tiers)) return list
  const mine = parseGoals(goalsIni ?? '')
  const out: Omit<ListItem, 'number'>[] = []
  for (const { number: _n, tiers, ...a } of list) {
    if (!tiers) {
      out.push(a)
      continue
    }
    for (const g of mine.get(tiers.key) ?? tiers.goals) out.push({ ...a, id: `${a.id}${g}`, name: a.name.replace('%u', String(g)) })
  }
  return out.map((a, i) => ({ number: i + 1, ...a }))
}

/* --------------------------- Age of Calamity --------------------------- */

/** Lo que vale cada medalla en el juego: bronce, plata, oro y diamante. */
const AOC_POINTS = [5, 10, 25, 50]

/** Los textos de un idioma (`text_es[…] = { … }`), hasta los del siguiente. */
function language(code: string, name: string): string {
  const at = code.search(new RegExp(`\\btext_${name}\\s*\\[`))
  if (at < 0) return ''
  const rest = code.slice(at + 1)
  const next = rest.search(/\btext_\w+\s*\[/)
  return next < 0 ? rest : rest.slice(0, next)
}

/** Los textos que van seguidos desde uno: en `[A] = "uno", "dos", [B] = …`, los de A. */
function textsFrom(table: string, id: string): string[] {
  const start = new RegExp(`\\[${id}\\]\\s*=\\s*`).exec(table)
  if (!start) return []
  const out: string[] = []
  const next = new RegExp(`(${LITERAL})\\s*,?\\s*`, 'y')
  next.lastIndex = start.index + start[0].length
  for (let m = next.exec(table); m; m = next.exec(table)) out.push(clean(literalText(m[1])))
  return out
}

/**
 * La lista de AgeOfCalamityRecomp: la tabla de `achievements.c` (`{"koroks_30", 1, koroks, 30}`), con el nombre y la
 * descripción de cada uno en español o, si no están, en inglés. La descripción la dice `kLook`, en el mismo orden, por el
 * nombre de su texto: su sitio es el que tiene en la enumeración, desde UI_ACH_DESC.
 */
export function aocList(file: string, looks: string, ids: string, texts: string): ListItem[] | null {
  const table = /\bRow\s+\w+\[\]\s*=\s*\{([\s\S]*?)\};/.exec(withoutComments(file))?.[1] ?? ''
  const rows = [...table.matchAll(/\{\s*"(\w+)"\s*,\s*([0-3])\s*,[^{}"]*,\s*(\d{1,9})\s*\}/g)].map((m) => ({ id: m[1], medal: Number(m[2]), goal: m[3] }))
  const kinds = [...(/\bkLook\[\]\s*=\s*\{([\s\S]*?)\};/.exec(withoutComments(looks))?.[1] ?? '').matchAll(/\{\s*\w+\s*,\s*(\w+)\s*\}/g)].map((m) => m[1])
  if (!rows.length || rows.length > MAX_ITEMS || rows.length !== kinds.length || new Set(rows.map((r) => r.id)).size !== rows.length) return null
  const places = new Map<string, number>()
  let place = -1
  const names = /\bUI_ACH_DESC\b[^}]*?(?=\bUI_ACH_TITLE\b)/.exec(withoutComments(ids))?.[0] ?? ''
  for (const [, name, same] of names.matchAll(/(\w+)\s*(?:=\s*(\w+)\s*)?(?:,|$)/g)) {
    place = (same === undefined ? undefined : places.get(same)) ?? place + 1
    places.set(name, place)
  }
  const code = withoutComments(texts)
  for (const lang of ['es', 'en']) {
    const words = language(code, lang)
    const details = textsFrom(words, 'UI_ACH_DESC')
    const titles = textsFrom(words, 'UI_ACH_TITLE')
    const out = rows.map((r, i): ListItem => {
      // El «%d» de un capítulo es su número; el de los demás, la meta.
      const count = kinds[i] === 'UI_ACH_CHAPTER' ? String(i + 1) : r.goal
      const detail = details[places.get(kinds[i]) ?? -1] ?? ''
      return { number: i + 1, id: r.id, name: titles[i] ?? '', detail: detail.replace('%d', count), points: AOC_POINTS[r.medal], group: r.id.split('_')[0] }
    })
    if (out.every((a) => a.name && a.detail)) return out
  }
  return null
}

/* --------------------------- el paquete de RSDK --------------------------- */

const packs = new Map<string, { stamp: string; names: Set<string> }>()

/**
 * Si un `Data.rsdk` (versión B, la de Sonic 1 y Sonic 2) trae este fichero. Solo se mira su índice, donde cada fichero
 * está por el MD5 de su ruta en minúsculas; lo de dentro no se abre. Con los datos sueltos, se mira en la carpeta.
 */
export async function rsdkHas(pack: string, path: string): Promise<boolean> {
  const st = await stat(pack).catch(() => null)
  if (!st?.isFile()) return !!(await stat(join(dirname(pack), ...path.split('/'))).catch(() => null))?.isFile()
  const stamp = `${st.size}|${st.mtimeMs}`
  let hit = packs.get(pack)
  if (hit?.stamp !== stamp) {
    const names = new Set<string>()
    const fh = await open(pack, 'r')
    try {
      const head = Buffer.alloc(8)
      await fh.read(head, 0, 8, 0)
      if (head.toString('latin1', 0, 6) === 'RSDKvB') {
        const table = Buffer.alloc(Math.min(head.readUInt16LE(6) * 24, Math.max(0, st.size - 8)))
        await fh.read(table, 0, table.length, 8)
        for (let i = 0; i + 24 <= table.length; i += 24) names.add(table.toString('hex', i, i + 16))
      }
    } finally {
      await fh.close()
    }
    hit = { stamp, names }
    packs.set(pack, hit)
  }
  // El MD5 va en cuatro enteros, cada uno con sus bytes al revés.
  return hit.names.has(createHash('md5').update(path.toLowerCase()).digest().swap32().toString('hex'))
}
