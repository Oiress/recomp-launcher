// Pruebas sin Electron de los logros que guarda el propio juego (src/main/ownachievements.ts):
//   node --import ./tests/ts-resolve.mjs tests/logros.mjs
// Todo inventado y en una carpeta temporal: el código del juego, su lista, lo conseguido y los iconos. No sale a
// internet: el repositorio es una función de esta prueba.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const m = await import(new URL('../src/main/ownachievements.ts', import.meta.url).href)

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
const rejects = async (fn, re, what) => {
  try {
    await fn()
    check(false, what, 'no ha fallado')
  } catch (err) {
    check(re.test(err.message), what, err.message)
  }
}

const root = mkdtempSync(join(tmpdir(), 'rl-logros-'))

/* ------------------------------ el juego inventado ------------------------------ */

const CODE = String.raw`// {1, "comentado", "No cuenta", "Va en un comentario.", 1, C::Story, 0},
#include "logros.hpp"
/* {2, "tampoco", "No", "Ni en uno de varias líneas.", 1, C::Story, 0}, */
namespace {
using C = Grupo;
constexpr int kUnos[] = {1, 2, 3};
struct Punto { int x, y; };
const std::vector<Logro>& lista() {
    static const std::vector<Logro> k = {
        {1, "primer_paso",  "First Step",      "Leave the village.",             5,  C::Story,   0},
        {2, "coleccion",    "Collector",       "Find \"all\" 10 shells.",        10, C::Extras,  10},  // con progreso
        {3, "jefe",         "Big "
                            "Boss",            "Beat the boss, {quickly}.",      25, C::Bosses,  0},
        {4, "secreto",      "It's a secret",   "",                               50, C::Extras,  0},
    };
    return k;
}
void f(char c) { if (c == '{' || c == '"') { puts("{5, \"en un texto\", \"No\", \"No\", 1, C::Story, 0}"); } }
}  // namespace
`
const TEXTS = String.raw`#pragma once
inline constexpr Texto kEs[] = {
    {"Primer paso", "Sal del pueblo."},
    {"Coleccionista", "Encuentra las 10 conchas."},
    {"Gran jefe", "Vence al jefe con precisi\xC3\xB3n."},
    {"Es un secreto", ""},
};
`
const LIST = { file: 'src/logros.cpp', fields: ['number', 'id', 'name', 'detail', 'points', 'group', '-'] }
const ES = { file: 'src/logros_es.hpp', fields: ['name', 'detail'] }

/** Un repositorio de mentira: `<etiqueta>/<fichero>` → texto, o un error. Apunta lo que se le pide. */
function repo(files) {
  const asked = []
  const fetchText = async (ref, file, signal) => {
    asked.push(`${ref}/${file}`)
    if (!(signal instanceof AbortSignal)) throw new Error('sin plazo')
    const v = files[`${ref}/${file}`]
    if (v instanceof Error) throw v
    return v ?? null
  }
  return { asked, files, fetchText }
}
const offline = () => new Error('sin conexión')
const names = (list) => list.map((a) => a.name)

/* ------------------------------ las filas de C ------------------------------ */
{
  const rows = m.cRows(CODE)
  eq(rows.filter((r) => r.length === 7).map((r) => r[1].text), ['primer_paso', 'coleccion', 'jefe', 'secreto'], 'filas: solo las de verdad, sin comentarios ni textos')
  check(rows.some((r) => r.length === 3 && r[0].text === '1'), 'filas: {1, 2, 3} es una fila (de otra cosa)')
  eq(m.cRows('{1, "a" "b", X::Y, }').map((r) => r.map((v) => `${v.kind}:${v.text}`)), [['number:1', 'text:ab', 'name:X::Y']], 'filas: textos seguidos y coma final')
  eq(m.cRows('{1, , 2} {f(3), "x"} {"a" 1} {1 2} {} {{1}, 2}').map((r) => r.map((v) => v.text)), [['1']], 'filas: lo que no es una fila, fuera')
  eq(m.cRows(String.raw`{"\"\\\n\t\x41\101\u00f1\xC3\xB1ñ"}`)[0][0].text, '"\\\n\tAAñññ', 'textos: escapes y UTF-8')
  eq(m.cRows('{"sin cerrar').length + m.cRows('{1, "a"').length + m.cRows('').length, 0, 'filas: un fichero cortado no da ninguna')
  eq(m.cRows("{1'000, 0x1F, -5}")[0].map((v) => v.text), ["1'000", '0x1F', '-5'], 'números de C')
}

/* ------------------------------ la lista ------------------------------ */
{
  const list = m.parseList(CODE, LIST.fields)
  eq(names(list), ['First Step', 'Collector', 'Big Boss', "It's a secret"], 'lista: los nombres')
  eq(list[1], { number: 2, id: 'coleccion', name: 'Collector', detail: 'Find "all" 10 shells.', points: 10, group: 'Extras' }, 'lista: un logro entero')
  eq(names(m.withTexts(list, TEXTS, ES.fields)), ['Primer paso', 'Coleccionista', 'Gran jefe', 'Es un secreto'], 'textos: por orden')
  check(m.withTexts(list, TEXTS, ES.fields)[2].detail.endsWith('precisión.'), 'textos: los acentos en \\x')
  eq(m.withTexts(list, TEXTS.replace('    {"Gran jefe", "Vence al jefe con precisi\\xC3\\xB3n."},\n', ''), ES.fields), null, 'textos: si falta uno, ninguno')
  eq(m.parseList(TEXTS, LIST.fields), null, 'lista: otro fichero no vale')
  eq(m.parseList('{1,"a","A","",1,C::X,0}, {2,"a","B","",1,C::X,0}', LIST.fields), null, 'lista: dos con el mismo id, no')
  eq(m.parseList('{1,"a","A","",1,C::X,0}, {1,"b","B","",1,C::X,0}', LIST.fields), null, 'lista: dos con el mismo número, no')
  eq(m.parseList('{"a","A"}, {"b","B"}', ['id', 'name']).map((a) => a.number), [1, 2], 'lista: sin número, por orden')
}

/* ------------------------------ de dónde se lee ------------------------------ */
{
  const src = { refs: ['v2', 'abc123'], list: LIST, texts: ES }
  const all = { 'v2/src/logros.cpp': CODE, 'v2/src/logros_es.hpp': TEXTS, 'abc123/src/logros.cpp': CODE, 'abc123/src/logros_es.hpp': TEXTS }
  const get = async (files, s = src) => {
    const r = repo(files)
    return { ...(await m.fetchList(s, r.fetchText)), asked: r.asked }
  }
  let got = await get(all)
  eq([got.items[0].name, got.whole, got.asked.length], ['Primer paso', true, 2], 'de la versión instalada, y nada más')
  got = await get({ ...all, 'v2/src/logros.cpp': undefined })
  eq([got.items[0].name, got.whole], ['Primer paso', true], 'si en esa versión no está, del commit comprobado')
  got = await get({ ...all, 'v2/src/logros_es.hpp': undefined })
  eq([got.items[0].name, got.whole], ['Primer paso', true], 'versión sin traducir: los textos del commit, si son los mismos logros')
  got = await get({ ...all, 'v2/src/logros.cpp': CODE.replace('"secreto"', '"otro"'), 'v2/src/logros_es.hpp': undefined })
  eq([got.items[0].name, got.items[3].id, got.whole], ['First Step', 'otro', true], 'versión sin traducir con otros logros: los suyos, en inglés')
  got = await get({ ...all, 'v2/src/logros_es.hpp': offline(), 'abc123/src/logros.cpp': offline() })
  eq([got.items[0].name, got.whole], ['First Step', false], 'un corte a medias: vale, pero hay que volver a pedirla')
  got = await get({ ...all, 'v2/src/logros.cpp': 'x'.repeat(5 * 1024 * 1024) })
  eq([got.items[0].name, got.whole], ['Primer paso', true], 'un fichero enorme no se lee')
  got = await get({})
  eq([got.items, got.whole], [null, true], 'en ningún sitio: no hay lista')
  const late = repo(all)
  got = await m.fetchList(src, late.fetchText, AbortSignal.abort())
  eq([got.items, got.whole, late.asked.length], [null, false, 0], 'pasado el plazo, no se pide nada más')
}

/* ------------------------------ lo conseguido ------------------------------ */
{
  const got = m.parseUnlocked('\uFEFF# id=segundos\r\n\r\n  primer_paso = 1766923200 \r\n#jefe=1\r\nsin_fecha=\r\nmal=abc\r\nenorme=99999999999999\r\n=5\r\nsuelto\r\n')
  eq([...got.keys()], ['primer_paso', 'sin_fecha', 'mal', 'enorme'], 'lo conseguido: como lo lee el juego')
  eq(got.get('primer_paso'), '2025-12-28T12:00:00.000Z', 'lo conseguido: la fecha')
  eq([got.get('sin_fecha'), got.get('mal'), got.get('enorme')], [undefined, undefined, undefined], 'lo conseguido: sin una fecha que valga')
}

/* ------------------------------ de punta a punta ------------------------------ */
{
  const game = join(root, 'juego con espacios')
  const saves = join(game, 'saves')
  const icons = join(game, 'trophy-icons')
  mkdirSync(saves, { recursive: true })
  mkdirSync(icons)
  const unlocked = join(saves, 'logros.txt')
  const cache = join(root, 'cache', 'logros', 'juego-1.json')
  const set = { label: 'Inventado', unlocked, icons, list: LIST, texts: ES, refs: ['v2', 'abc123'], groups: { Story: 'Historia', Extras: 'Extra' }, cache }
  const r = repo({ 'v2/src/logros.cpp': CODE, 'v2/src/logros_es.hpp': TEXTS })
  const opts = { sets: [set], fetchText: r.fetchText, source: 'Logros de Inventado', note: 'Una nota.' }

  // Sin conexión y sin lista: cuántos llevas y por qué falta.
  writeFileSync(unlocked, 'jefe=1766923200\n')
  const down = { ...opts, fetchText: async () => Promise.reject(offline()) }
  let v = await m.readOwnAchievements(down)
  eq([v.kind, v.unlocked, v.total, v.items.length], ['own', 1, 0, 0], 'sin conexión: lo que llevas')
  check(/no se ha podido leer/.test(v.notice) && !existsSync(cache), 'sin conexión: por qué falta la lista, y no se guarda nada', v.notice)

  // La biblioteca no espera, y no insiste hasta pasado un rato. La pestaña, sí.
  let calls = 0
  const counting = { ...opts, fetchText: async () => (calls++, Promise.reject(offline())) }
  eq(await m.ownSummary(counting, () => check(false, 'resumen: sin lista no avisa')), { unlocked: 1, total: 0 }, 'resumen sin lista')
  await new Promise((done) => setTimeout(done, 20))
  eq(calls, 0, 'resumen: acaba de fallar, no lo vuelve a pedir')
  m.clearOwnCaches()
  let ready = 0
  let release
  const gate = new Promise((done) => (release = done))
  const slow = { ...opts, fetchText: async (...a) => (await gate, r.fetchText(...a)) }
  eq(await m.ownSummary(slow, () => ready++), { unlocked: 1, total: 0 }, 'resumen: no espera a internet')
  eq(await m.ownSummary(slow, () => ready++), { unlocked: 1, total: 0 }, 'resumen: dos seguidos, la misma descarga')
  release()
  await new Promise((done) => setTimeout(done, 50))
  eq([ready, r.asked.length], [2, 2], 'resumen: avisa cuando llega, y solo se baja una vez')
  eq(await m.ownSummary(slow, () => ready++), { unlocked: 1, total: 4 }, 'resumen: con su lista')

  // La ficha.
  writeFileSync(join(icons, '1.png'), Buffer.from([1]))
  writeFileSync(join(icons, '03.png'), Buffer.from([3]))
  writeFileSync(join(icons, '3_lock.png'), Buffer.from([9]))
  writeFileSync(join(icons, 'nota.txt'), 'x')
  mkdirSync(join(icons, '4.png'))
  writeFileSync(unlocked, '# cabecera\nprimer_paso=1766923200\njefe=0\ndesconocido=5\n')
  v = await m.readOwnAchievements({ ...opts, icons: (b) => (b[0] === 1 ? undefined : `icono ${b[0]}`) })
  eq([v.source, v.note, v.notice, v.unlocked, v.total], ['Logros de Inventado', 'Una nota.', undefined, 2, 4], 'ficha: los totales, sin los que no conoce')
  eq(names(v.items), ['Primer paso', 'Coleccionista', 'Gran jefe', 'Es un secreto'], 'ficha: en español y en orden')
  eq([v.items[0].unlocked, v.items[0].unlockedAt, v.items[2].unlocked, v.items[2].unlockedAt, v.items[1].unlocked], [true, '2025-12-28T12:00:00.000Z', true, undefined, false], 'ficha: lo conseguido y cuándo')
  eq([v.items[0].group, v.items[1].group, v.items[2].group, v.items[2].points], ['Historia', 'Extra', 'Bosses', 25], 'ficha: grupos traducidos (uno sin traducir, tal cual) y puntos')
  eq(v.items.map((a) => a.icon), [undefined, undefined, 'icono 3', undefined], 'ficha: los iconos que haya (uno roto o una carpeta, no)')
  check(!!v.updatedAt, 'ficha: cuándo se guardó')
  eq(v.items[0].game, undefined, 'ficha: con un solo juego no hace falta decir cuál')

  // Guardada en el disco: al reiniciar no se vuelve a pedir, ni sin conexión.
  m.clearOwnCaches()
  v = await m.readOwnAchievements(down)
  eq([v.total, v.unlocked, v.notice], [4, 2, undefined], 'al reiniciar, de la caché')
  eq(r.asked.length, 2, 'al reiniciar, sin volver a pedirla')

  // El juego se actualiza: se lee la lista de la versión nueva; sin conexión, vale la que había.
  const v3 = { ...set, refs: ['v3', 'abc123'] }
  v = await m.readOwnAchievements({ ...down, sets: [v3] })
  eq([v.total, v.items[0].name], [4, 'Primer paso'], 'versión nueva sin conexión: la lista de antes')
  const r3 = repo({
    'v3/src/logros.cpp': CODE.replace('        {4, "secreto"', '        {5, "nuevo", "New", "New one.", 5, C::Story, 0},\n        {4, "secreto"'),
    'v3/src/logros_es.hpp': TEXTS.replace('    {"Es un secreto"', '    {"Nuevo", "Uno nuevo."},\n    {"Es un secreto"')
  })
  v = await m.readOwnAchievements({ ...opts, sets: [v3], fetchText: r3.fetchText })
  eq([v.total, names(v.items).includes('Nuevo')], [5, true], 'versión nueva: su lista')

  // A medias (sin los textos): no pisa una buena, y si no la hay vale mientras tanto, pero se vuelve a pedir.
  const v4 = { ...set, refs: ['v4'] }
  const half = repo({ 'v4/src/logros.cpp': CODE, 'v4/src/logros_es.hpp': offline() })
  v = await m.readOwnAchievements({ ...opts, sets: [v4], fetchText: half.fetchText })
  eq([v.total, v.items[0].name], [5, 'Primer paso'], 'a medias, con una buena: la buena')
  rmSync(cache)
  m.clearOwnCaches()
  v = await m.readOwnAchievements({ ...opts, sets: [v4], fetchText: half.fetchText })
  eq([v.total, v.items[0].name], [4, 'First Step'], 'a medias, sin otra: en inglés')
  half.files['v4/src/logros_es.hpp'] = TEXTS
  v = await m.readOwnAchievements({ ...opts, sets: [v4], fetchText: half.fetchText })
  eq([v.total, v.items[0].name], [4, 'Primer paso'], 'a medias: la próxima vez, entera')

  // Una caché rota no estropea nada.
  for (const broken of ['{', '{"key":"x","items":[]}', '{"key":"x","items":[{"id":1}]}', '[]', 'null']) {
    writeFileSync(cache, broken)
    m.clearOwnCaches()
    v = await m.readOwnAchievements({ ...opts, sets: [v4], fetchText: half.fetchText })
    eq([v.total, v.items[0]?.name], [4, 'Primer paso'], `caché rota: ${broken}`)
  }
  check(!/_lock|icono/.test(readFileSync(cache, 'utf8')), 'en la caché, solo la lista')

  // Sin haber conseguido ninguno, sin carpeta de iconos y sin la carpeta del juego.
  rmSync(unlocked)
  v = await m.readOwnAchievements({ ...opts, sets: [{ ...v4, icons: undefined }] })
  eq([v.unlocked, v.total, v.updatedAt, v.items.every((a) => !a.unlocked && !a.icon)], [0, 4, undefined, true], 'sin fichero: ninguno todavía')
  v = await m.readOwnAchievements({ ...opts, sets: [{ ...v4, unlocked: join(root, 'no', 'existe.txt'), icons: join(root, 'no', 'iconos') }] })
  eq([v.unlocked, v.total], [0, 4], 'sin la carpeta del juego: ninguno todavía')

  // Lo que no se puede leer se dice, y no se da por perdido.
  mkdirSync(join(saves, 'carpeta.txt'))
  await rejects(() => m.readOwnAchievements({ ...opts, sets: [{ ...v4, unlocked: join(saves, 'carpeta.txt') }] }), /no se pueden leer ahora mismo/, 'si no se puede leer, lo dice')

  // Un proyecto con dos juegos con logros.
  writeFileSync(unlocked, 'jefe=1766923200\n')
  const other = { ...v4, label: 'Otro', unlocked: join(saves, 'otro.txt'), cache: join(root, 'cache', 'logros', 'juego-2.json') }
  writeFileSync(other.unlocked, 'jefe=1766923200\nsecreto=1766923200\n')
  v = await m.readOwnAchievements({ ...opts, sets: [v4, other], fetchText: half.fetchText })
  eq([v.unlocked, v.total, new Set(v.items.map((a) => a.id)).size], [3, 8, 8], 'dos juegos: todo sumado, sin ids repetidos')
  eq([v.items[0].game, v.items[7].game], ['Inventado', 'Otro'], 'dos juegos: de cuál es cada uno')
  eq(await m.ownSummary({ ...opts, sets: [v4, other] }), { unlocked: 3, total: 8 }, 'dos juegos: el resumen')
}

/* ------------------------------ el catálogo ------------------------------ */
{
  const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url), 'utf8'))
  const entries = [...catalog.recomps, ...(catalog.fromLauncher ?? []).flatMap((g) => g.recomps ?? [])].filter((e) => e.achievements)
  check(entries.length > 0, 'catálogo: algún juego con logros propios')
  const KNOWN = ['number', 'id', 'name', 'detail', 'points', 'group', '-']
  for (const e of entries) {
    for (const s of e.achievements.sets) {
      const inside = [s.unlocked, s.icons, s.list.file, s.texts?.file].filter((p) => p !== undefined)
      check(inside.every((p) => typeof p === 'string' && !/^[/\\]|\.\.|:/.test(p)), `${e.id}: rutas dentro de su carpeta`)
      check(!!e.manifest?.folders?.[s.folder], `${e.id}: la carpeta «${s.folder}» está en su manifiesto`)
      check([s.list, ...(s.texts ? [s.texts] : [])].every((t) => t.fields.every((f) => KNOWN.includes(f))) && s.list.fields.includes('id'), `${e.id}: los valores de cada fila`)
      check(/^[0-9a-f]{40}$/.test(s.ref ?? ''), `${e.id}: el commit comprobado`)
    }
  }
}

rmSync(root, { recursive: true, force: true })
console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
