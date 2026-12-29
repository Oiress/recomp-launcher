// Pruebas sin móvil de lo que dice la app Android antes de desinstalar un juego (src/android/src/lib/uninstall.ts):
//   node --import ./tests/ts-resolve.mjs tests/desinstalar.mjs
// - savesOnUninstall: si sus partidas se pierden, según dónde las guarda;
// - keepHint: lo que dice su ficha para no perderlas, con juegos inventados y con el catálogo de verdad.
import { readFileSync } from 'node:fs'

const { savesOnUninstall, keepHint } = await import(new URL('../src/android/src/lib/uninstall.ts', import.meta.url).href)
const { curatedAndroidGames } = await import(new URL('../src/shared/catalog.ts', import.meta.url).href)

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
const game = (saves, more = {}) => ({ id: 'x', name: 'X', repo: 'a/x', console: 'n64', kind: 'port', saves, ...more })
const fate = (...saves) => savesOnUninstall(game(saves)).fate
const hint = (more, saves = ['{data}/save']) => keepHint(game(saves, more))

/* ---------- qué pasa con las partidas ---------- */

eq(fate('{storage}/Juego/save'), 'kept', 'fuera de la app: se quedan')
eq(fate('{storage}/<tu carpeta>/Save.bin'), 'kept', 'en la carpeta que elija el jugador: se quedan')
eq(fate('{data}/save'), 'lost', 'en Android/data: se borran')
eq(fate('{internal}/save'), 'lost', 'en sus datos privados: se borran')
for (const dir of ['data', 'media', 'obb']) eq(fate(`{storage}/Android/${dir}/a.b/files/save`), 'lost', `en Android/${dir} por su ruta entera: se borran`)
eq(fate('{storage}/Androides/save'), 'kept', 'una carpeta que solo se parece a Android')
eq(fate('{data}/a', '{internal}/b', '{storage}/Android/media/a.b/c'), 'lost', 'en varios sitios, todos de la app: se borran')
eq(fate('{storage}/Juego/save', '{data}/save'), 'maybe', 'dentro o fuera: depende')
eq(savesOnUninstall(game([])).fate, 'unknown', 'sin rutas: no se sabe')
eq(savesOnUninstall(game(undefined)).fate, 'unknown', 'sin saves (Descubrir y los añadidos a mano): no se sabe')
{
  const text = (...saves) => savesOnUninstall(game(saves)).text
  check(text('{storage}/Juego/save/slot1').includes('(en Juego/save)'), 'dice en qué carpeta se quedan')
  check(!/\(en|</.test(text('{storage}/<tu carpeta>/Save.bin')), 'sin carpeta concreta, no la inventa')
  for (const saves of [['{data}/a'], ['{internal}/a'], ['{storage}/J/a', '{data}/a'], []])
    check(!text(...saves).includes('no se pierden'), `no tranquiliza de más: ${JSON.stringify(saves)}`)
}

/* ---------- lo que dice la ficha ---------- */

const STEP = 'Antes de desinstalar, exporta tus partidas en «Extras»: desinstalar las borra.'
eq(hint({ setup: ['Elige tu ROM.', STEP], notes: 'Desinstalar borra las partidas: expórtalas antes.' }), STEP, 'el paso que lo explica, antes que las notas')
eq(hint({ setup: ['Si no das permiso, todo se borra al desinstalar.'] }), undefined, 'un paso que no dice cómo guardarlas, no')
eq(hint({ notes: 'Es una beta. Desinstalar borra las partidas: expórtalas antes desde Mods. Va lento.' }), 'Expórtalas antes desde Mods.', 'de la frase, solo lo que hay que hacer')
eq(hint({ notes: 'Si la firma cambia, habrá que desinstalar, y eso borra las partidas: antes, usa «Exportar».' }), 'Antes, usa «Exportar».', 'sin el motivo, que aquí no viene a cuento')
eq(hint({ notes: 'Si cambia la clave, habrá que desinstalar, y desinstalar borra las partidas. Copia antes la carpeta save. Va lento.' }), 'Copia antes la carpeta save.', 'si lo dice la frase siguiente, esa')
eq(hint({ notes: 'Desinstalar borra la partida (solo se salva con la copia de Google). Va lento.' }), 'Desinstalar borra la partida (solo se salva con la copia de Google).', 'si nombra una copia, la frase entera')
eq(hint({ notes: 'Va en sus datos privados y desinstalar la borra. Va lento.' }), undefined, 'si solo repite que se borra, nada')
eq(hint({ notes: 'Sin permiso, desinstalar borra la partida.' }, ['{storage}/J', '{data}/J']), 'Sin permiso, desinstalar borra la partida.', 'si depende, la frase que dice cuándo')
eq(hint({ notes: 'Para actualizar hay que desinstalar la anterior. Antes, cierra el juego.' }), undefined, 'desinstalar sin que se borre nada no cuenta')
eq(hint({}), undefined, 'sin pasos ni notas')

/* ---------- el catálogo de verdad ---------- */

// Lo que tiene que decir cada juego que las pierde: si cambian sus textos, que siga saliendo lo que toca.
const SAYS = {
  dusklight: /^Expórtalas .*Save Files/,
  ghostship: /^Expórtalas .*Mods → Saves/,
  spaghettikart: /^Expórtalas .*Mods → Saves/,
  starship: /^Expórtala .*Mods → Saves/,
  battleship: /copia de seguridad de Google/,
  banjorecomp: /^Si no eliges carpeta de partidas/,
  snap64recomp: /^Sin «Acceso a todos los archivos»/,
  'wwhd-recomp': /^Antes, .*Exportar partida/,
  'unleashed-android': /^Copia antes la carpeta save/,
  precursor: /exporta tus partidas en «Partidas y opciones/,
  ico: /Back up your data/,
  'phantom-tracks': /guarda tus partidas.*Export…/,
  zelda3: /^Antes, .*Export/,
  devilutionx: /copia de seguridad de Google/,
  'pokepark-wiicompiled': /^Antes, .*Export Wii save/
}
// Sus fichas no dicen cómo sacarlas (el juego no las exporta).
const SILENT = ['sm64coopdx', 'perfect-dark', 'fallout1-ce', 'fallout2-ce']

const catalog = JSON.parse(readFileSync(new URL('../catalog/android.json', import.meta.url), 'utf8'))
// Con todos los grupos de fromApp: las fichas que solo llevan lo que cambia, ya completas.
const all = curatedAndroidGames(catalog, '999.0.0')
for (const e of all) {
  const { fate: f } = savesOnUninstall(e)
  if (f === 'kept' || f === 'unknown') {
    check(f === 'kept', `${e.id}: el catálogo dice dónde guarda`)
    continue
  }
  const h = keepHint(e)
  if (SILENT.includes(e.id)) eq(h, undefined, `${e.id}: su ficha no dice cómo sacarlas`)
  else check(!!h && (SAYS[e.id]?.test(h) ?? false), `${e.id}: lo que dice su ficha (si es nuevo, apúntalo en SAYS o en SILENT)`, h)
}
for (const id of [...Object.keys(SAYS), ...SILENT]) check(all.some((e) => e.id === id), `${id} sigue en el catálogo`)

console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
