// Pruebas sin Electron de Descubrir en big picture:
//   node --import ./tests/ts-resolve.mjs tests/bigpicture.mjs
// - shelfMath.ts: dónde va cada juego de la estantería, cuáles se pintan y dónde cae el foco tras el stick.
// - catalogList.ts: buscar en el catálogo y repartirlo por consolas.
// - consoleArt.ts: que cada consola tenga su propio icono.
const load = (p) => import(new URL(`../src/${p}`, import.meta.url).href)
const { shelfLayout, cellAt, cellsToRender, landing, scrollFor } = await load('renderer/src/bigpicture/shelfMath.ts')
const { searchList, consolesOf, consoleTitle, gamesOf, projectOf } = await load('renderer/src/bigpicture/catalogList.ts')
const { consoleArt, DRAWN } = await load('renderer/src/lib/consoleArt.ts')
const { CONSOLES } = await load('shared/consoles.ts')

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

const SPEC = {
  grid: { min: 148, gapX: 20, gapY: 26, ratio: 4 / 3, under: 0, top: 52, bottom: 30 },
  list: { row: 68, top: 8, bottom: 20 }
}
const VIEW_H = 516

/* ---------- las medidas ---------- */

for (const w of [1050, 1184, 1624]) {
  const l = shelfLayout('grid', w, 100, SPEC)
  check(Math.abs(l.cols * l.cellW + (l.cols - 1) * 20 - w) < 0.01, `cuadrícula de ${w}: llena el ancho justo`)
  check(l.cellW >= 148, `cuadrícula de ${w}: ninguna más estrecha que el mínimo`)
  const last = cellAt(99, l)
  check(last.left + l.cellW <= w + 0.01, `cuadrícula de ${w}: la última no se sale`)
  eq(last.top + l.cellH + 30, l.height, `cuadrícula de ${w}: el alto acaba bajo la última fila`)
}
{
  const l = shelfLayout('list', 1050, 3284, SPEC)
  eq([l.cols, l.cellW, l.height], [1, 1050, 8 + 3284 * 68 + 20], 'lista: una por fila, a lo ancho')
  eq(cellAt(3, l), { left: 0, top: 8 + 3 * 68, col: 0 }, 'lista: la cuarta')
  eq(shelfLayout('grid', 100, 5, SPEC).cols, 1, 'cuadrícula más estrecha que un juego: una columna')
  eq(cellsToRender(shelfLayout('grid', 1050, 0, SPEC), 0, VIEW_H, 0), [], 'vacía: nada que pintar')
}

/* ---------- lo que se pinta ---------- */

for (const view of ['grid', 'list']) {
  const n = 3284
  const l = shelfLayout(view, 1050, n, SPEC)
  let most = 0
  for (const active of [0, 7, 1500, n - 1]) {
    for (const y of [0, 333, 40000, l.height - VIEW_H]) {
      const got = cellsToRender(l, y, VIEW_H, active)
      most = Math.max(most, got.length)
      check(got.includes(active), `${view}: el enfocado (${active}) sigue pintado con la vista en ${y}`)
      check(
        got.every((v, i) => v >= 0 && v < n && (!i || v > got[i - 1])),
        `${view}: sin repetir y en orden (${active}, ${y})`
      )
      // Todo lo que se ve está pintado.
      const missing = []
      for (let i = 0; i < n; i++) {
        const t = cellAt(i, l).top
        if (t + l.cellH > y && t < y + VIEW_H && !got.includes(i)) missing.push(i)
      }
      eq(missing, [], `${view}: lo que se ve está pintado (${active}, ${y})`)
      // Y también el de arriba y el de abajo del enfocado, para poder pasar a él.
      for (const next of [active - l.cols, active + l.cols]) if (next >= 0 && next < n) check(got.includes(next), `${view}: el vecino ${next} de ${active} existe`)
    }
  }
  check(most < 80, `${view}: nunca se pintan más de 80 de 3284`, String(most))
}

/* ---------- dónde cae el foco tras el stick ---------- */

{
  const l = shelfLayout('grid', 1050, 100, SPEC)
  eq(l.cols, 6, 'seis por fila en 1050')
  const whole = (i, y) => cellAt(i, l).top >= y && cellAt(i, l).top + l.cellH <= y + VIEW_H
  eq(landing(l, 0, VIEW_H, 3), null, 'si el enfocado se ve, no se mueve')
  const down = landing(l, 1200, VIEW_H, 3)
  check(down !== null && down % 6 === 3 && whole(down, 1200), 'hacia abajo: misma columna y entero a la vista', String(down))
  const up = landing(l, 1200, VIEW_H, 93)
  check(up !== null && up % 6 === 3 && whole(up, 1200), 'hacia arriba: misma columna y entero a la vista', String(up))
  check(down <= up, 'al bajar cae arriba y al subir, abajo')
  eq(landing(l, l.height - VIEW_H, VIEW_H, 5), 95, 'al fondo: la misma columna de la última fila entera')
  const short = shelfLayout('grid', 1050, 98, SPEC)
  const end = landing(short, 100000, VIEW_H, 5)
  eq(end, 97, 'si a la última fila le falta esa columna, el último')
  eq(landing(shelfLayout('list', 1050, 0, SPEC), 0, VIEW_H, 0), null, 'vacía: en ningún sitio')
}

/* ---------- a qué altura se abre ---------- */

{
  const l = shelfLayout('grid', 1050, 100, SPEC)
  eq(scrollFor(4, l, VIEW_H), 0, 'la primera fila, arriba del todo')
  eq(scrollFor(99, l, VIEW_H), l.height - VIEW_H, 'la última, abajo del todo')
  const y = scrollFor(50, l, VIEW_H)
  const c = cellAt(50, l).top + l.cellH / 2
  check(Math.abs(c - (y + VIEW_H / 2)) <= 1, 'una de en medio, centrada')
  eq(scrollFor(6, shelfLayout('grid', 1050, 8, SPEC), 2000), 0, 'si cabe todo, sin desplazar')
}

/* ---------- el catálogo ---------- */

const game = (name, console, project, repo = `alguien/${(project ?? name).replace(/\W+/g, '')}`) => ({ id: repo, name, console, project, repo })
const LIST = [
  game('Pokémon Rojo Fuego', 'gba', 'FireRed PC'),
  game('The Legend of Zelda: Ocarina of Time', 'n64', 'Ship of Harkinian', 'HarbourMasters/Shipwright'),
  game('The Legend of Zelda: The Wind Waker', 'gc', 'Longshot'),
  game('Super Mario 64', 'n64', 'SM64 Plus'),
  game('Un port de PC', 'pc'),
  game('Un juego de móvil', 'mobile'),
  game('Algo raro', 'other'),
  game('Halo 2', 'xbox', 'Halo-2')
]
const names = (l) => l.map((e) => e.name)
eq(names(searchList(LIST, 'pokemon')), ['Pokémon Rojo Fuego'], 'busca sin tildes')
eq(names(searchList(LIST, 'POKÉMON')), ['Pokémon Rojo Fuego'], 'y sin mirar mayúsculas')
eq(names(searchList(LIST, 'zelda gamecube')), ['The Legend of Zelda: The Wind Waker'], 'todas las palabras, también la consola')
eq(names(searchList(LIST, 'n64')), ['The Legend of Zelda: Ocarina of Time', 'Super Mario 64'], 'la consola, por su nombre corto y en el orden de siempre')
eq(names(searchList(LIST, 'shipwright')), ['The Legend of Zelda: Ocarina of Time'], 'por el repositorio')
eq(searchList(LIST, 'nada de esto'), [], 'sin resultados')
check(searchList(LIST, '   ') === LIST, 'sin palabras, la lista entera')

const shelves = consolesOf(LIST)
eq(
  shelves.map((c) => [c.id, c.count]),
  [['gc', 1], ['n64', 2], ['gba', 1], ['xbox', 1], ['other', 1], ['pc', 1], ['mobile', 1]],
  'por consola: en el orden de consoles.ts, con PC y móvil al final'
)
eq(shelves.reduce((n, c) => n + c.count, 0), LIST.length, 'ninguno se queda fuera')
eq(names(gamesOf(LIST, 'n64')), ['The Legend of Zelda: Ocarina of Time', 'Super Mario 64'], 'los de una consola, en su orden')
eq(
  names(gamesOf([...LIST, { ...game('Solo del curado', 'n64'), unlisted: true }], 'n64')),
  ['Solo del curado', 'The Legend of Zelda: Ocarina of Time', 'Super Mario 64'],
  'y delante, el que el catálogo público no tiene'
)
eq(gamesOf(LIST, 'ps5'), [], 'una consola sin juegos')
eq(consoleTitle('other'), 'Sin clasificar', 'lo que no se sabe')
eq(shelves.find((c) => c.id === 'n64').name, 'Nintendo 64', 'el nombre entero de la consola')

eq(projectOf(LIST[1]), 'Ship of Harkinian', 'el nombre del proyecto')
eq(projectOf(LIST[7]), undefined, 'si solo cambia un guion, no se repite')
eq(projectOf(LIST[4]), undefined, 'sin proyecto')

/* ---------- los iconos ---------- */

const fallback = JSON.stringify(consoleArt('una que no existe'))
const drawn = new Map()
for (const id of [...Object.keys(CONSOLES), 'other', 'pc', 'mobile']) {
  check(DRAWN.includes(id), `${id} tiene su dibujo`)
  const art = JSON.stringify(consoleArt(id))
  if (id !== 'other') check(art !== fallback, `${id} no usa el de «sin clasificar»`)
  check(!drawn.has(art) || drawn.get(art) === id, `${id} no repite el de otra`, drawn.get(art))
  drawn.set(art, id)
}

console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
