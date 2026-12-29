// Pruebas sin Electron de la biblioteca y de Descubrir en el escritorio:
//   node --import ./tests/ts-resolve.mjs tests/escritorio.mjs
// - libraryList.ts: el orden de los juegos y los dos grupos de la barra lateral, con su filtro y su búsqueda.
// - catalogList.ts: ordenar Descubrir por descargas, por novedad y de la A a la Z.
// - format.ts: los días («hoy», «hace 3 días») y las cifras cortas («2,7 M»).
import { readFileSync } from 'node:fs'

const load = (p) => import(new URL(`../src/${p}`, import.meta.url).href)
const { sortGames, sideGroups } = await load('renderer/src/lib/libraryList.ts')
const { isConsoleGame, matcher, searchList, sortList } = await load('renderer/src/bigpicture/catalogList.ts')
const { daysAgo, shortNumber } = await load('renderer/src/lib/format.ts')
const { todayKey } = await load('shared/completed.ts')
const { curatedRecomps } = await load('shared/catalog.ts')

let ok = 0
let bad = 0
const check = (cond, what, detail = '') => {
  if (cond) ok++
  else {
    bad++
    console.log(`FALLA ${what}${detail ? ` — ${detail}` : ''}`)
  }
}
const eq = (a, b, what) => check(JSON.stringify(a) === JSON.stringify(b), what, `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`)
/** Que ordenar no toca la lista que se le da. */
const intact = (list, fn, what) => {
  const before = JSON.stringify(list)
  const out = fn(list)
  eq(JSON.stringify(list), before, `${what}: no cambia la original`)
  return out
}

/* ---------- la biblioteca ---------- */

const game = (id, name, console, installed, extra = {}) => ({ entry: { id, name, console, repo: `alguien/${id}`, ...extra }, installed })
const LIB = [
  game('b', 'Zelda: Wind Waker', 'wiiu'),
  game('a', 'Árbol mágico', 'n64'),
  game('c', 'Pokémon Snap', 'n64', { installedAt: '2026-11-01T10:00:00Z' }),
  game('d', 'Metroid', '3ds', { installedAt: '2026-10-01T10:00:00Z', lastPlayed: '2026-12-20T20:00:00Z' }),
  game('e', 'Banjo', 'n64', { installedAt: '2026-12-25T10:00:00Z' }, { project: 'Banjo: Recompiled' }),
  game('f', 'Sin fecha', 'gc', {}),
  game('g', 'Bayonetta', 'wiiu')
]
const ids = (list) => list.map((g) => g.entry.id).join('')

const sorted = intact(LIB, sortGames, 'biblioteca')
eq(ids(sorted), 'edcf' + 'agb', 'instalados delante, el último usado primero; el resto por nombre, con sus tildes')
eq(sortGames([]), [], 'sin juegos')

const all = sideGroups(sorted, 'all', '')
eq([ids(all.installed), ids(all.rest)], ['edcf', 'agb'], 'los dos grupos, en su orden')
const inst = sideGroups(sorted, 'installed', '')
eq([ids(inst.installed), ids(inst.rest)], ['edcf', ''], 'solo instalados')
const find = (q, f = 'all') => {
  const r = sideGroups(sorted, f, q)
  return `${ids(r.installed)}|${ids(r.rest)}`
}
eq(find('pokemon'), 'c|', 'buscar sin tildes')
eq(find('ARBOL'), '|a', 'ni mayúsculas')
eq(find('n64'), 'ec|a', 'por consola, con su nombre corto')
eq(find('nintendo 64'), 'ec|a', 'o con el largo')
eq(find('recompiled'), 'e|', 'por proyecto')
eq(find('alguien/g'), '|g', 'por repositorio')
eq(find('wii zelda'), '|b', 'todas las palabras, en cualquier orden')
eq(find('n64', 'installed'), 'ec|', 'la búsqueda y el filtro a la vez')
eq(find('nada de esto'), '|', 'sin resultados')
eq(find('   '), 'edcf|agb', 'solo espacios: todos')

/* ---------- Descubrir: el orden ---------- */

const entry = (id, name, downloads, since, console = 'n64') => ({ id, name, repo: `alguien/${id}`, console, downloads, since })
const LIST = [
  entry('a', 'Zelda 10', 500, '2026-12-01'),
  entry('b', 'Zelda 2', 500, '2024-01-15'),
  entry('c', 'éxito', 90_000, undefined),
  entry('d', 'Extra', undefined, '2026-12-28'),
  entry('e', 'Banjo', 0, '2026-12-01'),
  entry('f', 'banjo', 12, '2025-06-30')
]
const order = (o) => intact(LIST, (l) => sortList(l, o), `orden ${o}`).map((e) => e.id).join('')
eq(order('downloads'), 'cbafed', 'descargas: de más a menos; a igualdad, por nombre; sin saberlas, al final (tras un cero)')
eq(order('new'), 'daefbc', 'novedad: lo último delante; el mismo día, lo más descargado; sin fecha, al final')
eq(order('name'), 'fecdba', 'de la A a la Z: sin mirar mayúsculas ni tildes, y el 2 antes que el 10')
for (const o of ['downloads', 'new', 'name']) eq(sortList([], o), [], `orden ${o}: sin juegos`)

const many = Array.from({ length: 3500 }, (_, i) => entry(`x${i}`, `Juego ${(i * 7919) % 3500}`, (i * 31) % 997 ? (i * 31) % 997 : undefined, i % 9 ? `20${20 + (i % 7)}-0${1 + (i % 9)}-1${i % 10}` : undefined))
const t0 = performance.now()
for (const o of ['downloads', 'new', 'name']) {
  const got = sortList(many, o)
  eq(new Set(got.map((e) => e.id)).size, 3500, `orden ${o}: con miles, están todos y ninguno dos veces`)
  const key = (e) => (o === 'downloads' ? -(e.downloads ?? -1) : o === 'new' ? (e.since ? -Number(e.since.replaceAll('-', '')) : 1) : Number(e.name.split(' ')[1]))
  check(got.every((e, i) => !i || key(got[i - 1]) <= key(e)), `orden ${o}: con miles, en su sitio`)
}
check(performance.now() - t0 < 1500, 'ordenar miles tres veces es inmediato', `${Math.round(performance.now() - t0)} ms`)

/* ---------- Descubrir: buscar y qué es de consola ---------- */

eq(searchList(LIST, '').length, LIST.length, 'sin búsqueda, la lista tal cual')
eq(searchList(LIST, 'exito').map((e) => e.id), ['c'], 'buscar «exito» encuentra «éxito»')
eq(searchList(LIST, 'zelda nintendo').map((e) => e.id), ['a', 'b'], 'juego y consola a la vez')
check(matcher('')(LIST[0]) && matcher('  ')(LIST[0]), 'matcher sin palabras: vale cualquiera')
check(!matcher('zeldaa')(LIST[0]), 'matcher: una letra de más no vale')
eq([isConsoleGame(entry('p', 'De PC', 1, undefined, 'pc')), isConsoleGame(LIST[0]), isConsoleGame(entry('o', 'Otro', 1, undefined, 'other'))], [false, true, true], 'los de PC no son de consola; los que no se sabe de cuál son, sí')
{
  // Con el catálogo de verdad: todo lo del curado se encuentra por su nombre y es de una consola.
  const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url), 'utf8'))
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const real = curatedRecomps(catalog, version)
  check(real.length > 20, 'el catálogo curado se lee', String(real.length))
  const lost = real.filter((e) => !searchList(real, e.name).includes(e))
  eq(lost.map((e) => e.id), [], 'cada juego del curado se encuentra por su nombre')
}

/* ---------- los días y las cifras ---------- */

const day = (n) => {
  const d = new Date()
  return todayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12))
}
eq([daysAgo(day(0)), daysAgo(day(1)), daysAgo(day(2)), daysAgo(day(29))], ['hoy', 'ayer', 'hace 2 días', 'hace 29 días'], 'los días de cerca')
eq(daysAgo(day(-1)), 'hoy', 'uno de mañana (otra zona horaria) no cuenta hacia atrás')
eq(daysAgo('2024-05-10'), '10 may 2024', 'los de lejos, con su fecha')
check(/^\d{1,2} \p{L}+ \d{4}$/u.test(daysAgo(day(30))), 'a partir de 30 días, la fecha', daysAgo(day(30)))
eq([daysAgo(undefined), daysAgo(''), daysAgo('ayer'), daysAgo('2026-02-31')], ['', '', '', ''], 'sin un día que exista, nada')
eq([0, 950, 1000, 12_345, 436_787, 2_719_000].map((n) => shortNumber(n).replace(/\s/g, ' ')), ['0', '950', '1 mil', '12,3 mil', '436,8 mil', '2,7 M'], 'cifras cortas')

console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
