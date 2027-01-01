// Pruebas sin Electron de los logros que no dependen de un mod (src/main/ownachievements.ts y las piezas que usa):
//   node --import ./tests/ts-resolve.mjs tests/logros.mjs
// Todo inventado y en una carpeta temporal: el código de los juegos, sus listas, lo conseguido y los iconos. No sale a
// internet: el repositorio es una función de esta prueba. Las partidas se prueban en tests/logros-partidas.mjs.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const load = (name) => import(new URL(`../src/main/${name}.ts`, import.meta.url).href)
const m = await load('ownachievements')
const L = await load('ownlists')
const P = await load('ownprogress')
const X = await load('xdbf')
const { cRows, withoutComments } = await load('csource')
const { ownSets } = await load('ownsets')
const { READERS } = await load('savefacts')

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
const throws = (fn, re, what) => rejects(async () => fn(), re, what)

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
const names = (list) => list?.map((a) => a.name)
const lines = (files) => ({ files: [files].flat(), format: 'lines' })

/* ------------------------------ las filas de C ------------------------------ */
{
  const rows = cRows(CODE)
  eq(rows.filter((r) => r.length === 7).map((r) => r[1].text), ['primer_paso', 'coleccion', 'jefe', 'secreto'], 'filas: solo las de verdad, sin comentarios ni textos')
  check(rows.some((r) => r.length === 3 && r[0].text === '1'), 'filas: {1, 2, 3} es una fila (de otra cosa)')
  eq(cRows('{1, "a" "b", X::Y, }').map((r) => r.map((v) => `${v.kind}:${v.text}`)), [['number:1', 'text:ab', 'name:X::Y']], 'filas: textos seguidos y coma final')
  eq(cRows('{1, , 2} {f(3), "x"} {"a" 1} {1 2} {} {{1}, 2}').map((r) => r.map((v) => v.text)), [['1']], 'filas: lo que no es una fila, fuera')
  eq(cRows(String.raw`{"\"\\\n\t\x41\101\u00f1\xC3\xB1ñ"}`)[0][0].text, '"\\\n\tAAñññ', 'textos: escapes y UTF-8')
  eq(cRows('{"sin cerrar').length + cRows('{1, "a"').length + cRows('').length, 0, 'filas: un fichero cortado no da ninguna')
  eq(cRows("{1'000, 0x1F, -5}")[0].map((v) => v.text), ["1'000", '0x1F', '-5'], 'números de C')
  eq(withoutComments(`a /* b\n"c */ "// d" // e\n'"' f`).replace(/\s+/g, ' '), `a "// d" '"' f`, 'comentarios: lo que va entre comillas no lo es')
}

/* ------------------------------ una tabla ------------------------------ */
{
  const list = L.parseList(CODE, LIST)
  eq(names(list), ['First Step', 'Collector', 'Big Boss', "It's a secret"], 'lista: los nombres')
  eq(list[1], { number: 2, id: 'coleccion', name: 'Collector', detail: 'Find "all" 10 shells.', points: 10, group: 'Extras' }, 'lista: un logro entero')
  eq(names(L.withTexts(list, TEXTS, ES)), ['Primer paso', 'Coleccionista', 'Gran jefe', 'Es un secreto'], 'textos: por orden')
  check(L.withTexts(list, TEXTS, ES)[2].detail.endsWith('precisión.'), 'textos: los acentos en \\x')
  eq(L.withTexts(list, TEXTS.replace('    {"Gran jefe", "Vence al jefe con precisi\\xC3\\xB3n."},\n', ''), ES), null, 'textos: si falta uno, ninguno')
  eq(L.parseList(TEXTS, LIST), null, 'lista: otro fichero no vale')
  eq(L.parseList('{1,"a","A","",1,C::X,0}, {2,"a","B","",1,C::X,0}', LIST), null, 'lista: dos con el mismo id, no')
  eq(L.parseList('{1,"a","A","",1,C::X,0}, {1,"b","B","",1,C::X,0}', LIST), null, 'lista: dos con el mismo número, no')
  eq(L.parseList('{"a","A"}, {"b","B"}', { file: 'x', fields: ['id', 'name'] }).map((a) => a.number), [1, 2], 'lista: sin número, por orden')
}

/* ------------------------- lo que casa con una expresión ------------------------- */
{
  const RUST = String.raw`
    // story(99, 0, "Comentado", "No cuenta", 1),
    story(7, 0, "El principio", "Sale \"solo\"", 10),
    collection(12, kUno, "Todo", "Ñam", 25),
  `
  const spec = { file: 'x.rs', match: String.raw`\b(?<group>story|collection)\((?<id>\d+),\s*\w+,\s*{name},\s*{detail},\s*(?<points>\d+)` }
  eq(L.parseList(RUST, spec), [
    { number: 1, id: '7', name: 'El principio', detail: 'Sale "solo"', points: 10, group: 'story' },
    { number: 2, id: '12', name: 'Todo', detail: 'Ñam', points: 25, group: 'collection' }
  ], 'expresión: los datos de cada logro, sin comentarios')
  eq(L.parseList(RUST, { ...spec, from: '"El principio"' }).map((a) => a.id), ['12'], 'expresión: solo desde donde dice')
  eq(L.parseList(RUST, { ...spec, to: 'collection(' }).map((a) => a.id), ['7'], 'expresión: solo hasta donde dice')
  eq([L.parseList(RUST, { ...spec, from: 'no está' }), L.parseList(RUST, { ...spec, to: 'no está' }), L.parseList('otra cosa', spec)], [null, null, null], 'expresión: si el fichero ya no es así, nada')

  const WORDS = String.raw`
    constexpr char kGet[] = "Get the "
                            "%s.";
    const char* kGo = "Go to %s.";
    { "bow", 5, "Archer", kGet, 0x27, 0 },
    { "isle", 5, "%s", kGo, 0, kOutset },
    { "odd", 5, "Odd", kMissing, 0, 0 },
    { "new", 5, "Brand\n  new", "The %s and 100%.", 0x99, 0 },
  `
  const words = { file: 'x.h', match: String.raw`\{\s*{id},\s*(?<goal>\d+),\s*{name},\s*(?<detail>"[^"]*"|k\w+),\s*(?<arg>\w+),\s*(?<arg2>\w+)\s*\}`, words: { '0x27': "Hero's Bow", kOutset: 'Outset Island' } }
  eq(L.parseList(WORDS, words).map((a) => [a.name, a.detail, a.goal]), [['Archer', "Get the Hero's Bow.", 5], ['Outset Island', 'Go to Outset Island.', 5], ['Odd', '', 5], ['Brand new', 'The … and 100%.', 5]], 'expresión: constantes, «%s» y textos partidos')

  eq(L.parseList('add("Uno", "1") add("Dos", "2")', { file: 'x', match: String.raw`add\({name}, {detail}\)` }).map((a) => [a.id, a.number, a.name]), [['1', 1, 'Uno'], ['2', 2, 'Dos']], 'expresión: sin id, por su sitio')
  eq(L.parseList('a[2] = "C"; a[0] = "A";', { file: 'x', match: String.raw`a\[(?<index>\d+)\] = {name}` }).map((a) => [a.id, a.number, a.name]), [['3', 3, 'C'], ['1', 1, 'A']], 'expresión: con su posición')
  eq(L.parseList('f("a", 1) f("a", 2)', { file: 'x', match: String.raw`f\({id}, \d\)` }), null, 'expresión: ids repetidos, no')
  eq(L.parseList('f("a")', { file: 'x', match: String.raw`f\({id}\)` })[0].name, 'a', 'expresión: sin nombre, su id')
  eq(L.parseList(Array.from({ length: 2001 }, (_, i) => `f("${i}")`).join(), { file: 'x', match: String.raw`f\({id}\)` }), null, 'expresión: más de dos mil no es una lista de logros')

  // Traducciones: un diccionario, o los mismos logros por su id.
  const list = L.parseList('f("a", "One", "First.") f("b", "Two", "Second.")', { file: 'x', match: String.raw`f\({id}, {name}, {detail}\)` })
  const dict = { file: 'es.inc', match: String.raw`T\({from},\s*{to}\)` }
  eq(L.withTexts(list, 'T("One", "Uno") T("Second.", "El segundo.") T("Two", "") T("Otra", "cosa")', dict).map((a) => [a.name, a.detail]), [['Uno', 'First.'], ['Two', 'El segundo.']], 'diccionario: lo que no esté, como estaba')
  eq(L.withTexts(list, 'nada', dict), null, 'diccionario: vacío, no vale')
  const byId = { file: 'es.h', match: String.raw`t\({id}, {name}, {detail}\)` }
  eq(L.withTexts(list, 't("b", "Dos", "") t("a", "Uno", "El primero.")', byId).map((a) => [a.name, a.detail]), [['Uno', 'El primero.'], ['Dos', 'Second.']], 'por su id, aunque vayan en otro orden')
  eq(L.withTexts(list, 't("b", "Dos", "")', byId), null, 'por su id: si falta uno, ninguno')
}

/* ------------------------------ metas por tramos ------------------------------ */
const TIERS = String.raw`
static const StoryDef kStory[] = {
    {STORY_LAMP,  "story_lamp",  "IsGet.Lamp",  NULL, 0, 1, 0},
    {STORY_CLEAR, "story_clear", "IsGameClear", NULL, 0, 0, 1},
    {STORY_NEW,   "story_new",   "IsGet.New",   NULL, 0, 0, 1},
};
static const struct { const char *prefix, *key; uint32_t tiers[3]; } kFamilies[2] = {
    {"Enemy_Slime", "slimes", {50, 200}},
    {"Enemy_Big_Bat", "big_bat", {5, 0}},
};
    static const uint32_t kills[] = {1, 100, 1000}, pots[] = {1};
    set_add("monsters", "kills_", STATS_KILLS, -1, kills, 2);
    // set_add("old", "old_", STATS_KINDS, -1, kills, 2);
    for (;;) set_add(kFamilies[f].key, ids[f], STATS_FAMILY, f, kFamilies[f].tiers, n);
    set_add("pots", "dubious_", STATS_DUBIOUS, -1, pots, 1);
`
const TIER_TEXTS = `[UI_ACH_T_KILLS] = "Defeat %u monsters", [UI_ACH_T_FAMILY] = "%s: defeat %u", [UI_ACH_T_DUBIOUS] = "Cook it", [UI_ACH_S_LAMP] = "Lamp", [UI_ACH_S_CLEAR] = "The End",`
{
  const list = L.totkList(TIERS, TIER_TEXTS)
  eq(list.map((a) => [a.id, a.name, a.group, a.tiers?.key ?? null]), [['story_lamp', 'Lamp', 'story', null], ['story_clear', 'The End', 'story', null], ['kills_', 'Defeat %u monsters', 'monsters', 'monsters'], ['family_Slime', 'Slimes: defeat %u', 'hunting', 'slimes'], ['family_Big_Bat', 'Big Bat: defeat %u', 'hunting', 'big_bat'], ['dubious_', 'Cook it', 'kitchen', 'pots']], 'metas: la historia y cada meta')
  eq(L.expandTiers(list).map((a) => [a.number, a.id, a.name]).slice(2, 6), [[3, 'kills_1', 'Defeat 1 monsters'], [4, 'kills_100', 'Defeat 100 monsters'], [5, 'family_Slime50', 'Slimes: defeat 50'], [6, 'family_Slime200', 'Slimes: defeat 200']], 'metas: un logro por tramo')
  const mine = L.expandTiers(list, '\uFEFF; mías\nmonsters = 30, 700\nSlimes=5 5 1 # repetidas\npots = diez\nbig_bat = 0\nmonsters_de_antes\n')
  eq(mine.filter((a) => a.group !== 'story').map((a) => a.id), ['kills_30', 'kills_700', 'family_Slime1', 'family_Slime5', 'family_Big_Bat5', 'dubious_1'], 'metas: las del jugador, y las mal escritas no cuentan')
  eq([L.totkList('nada', TIER_TEXTS), L.totkList(TIERS, 'nada')], [null, null], 'metas: si el fichero ya no es así, nada')
  eq(L.expandTiers([{ number: 1, id: 'a', name: '100%u', detail: '' }], 'a=5')[0].name, '100%u', 'una lista sin metas se queda igual')
}

/* ------------------------------ las medallas de Age of Calamity ------------------------------ */
const MEDALS = String.raw`
typedef struct { const char *name; int tier, done, goal; } Row;
int rows(const unsigned char *s) {
    // {"de_antes_1", 0, 1, 1},
    const Row t[] = {
        {"story_chapter_1", 0, cleared(s, 1, 2, 0) == 2, 1},
        {"story_chapter_2", 1, cleared(s, 3, 9, 0) == 7, 1},
        {"hats_30", 2, hats, 30},   /* sombreros */ {"hats_all", 3, hats, 900},
    };
}`
const MEDAL_LOOKS = String.raw`
static const Look kLook[] = {   // en el mismo orden
    {ICON_BOOK, UI_ACH_CHAPTER}, {ICON_BOOK, UI_ACH_CHAPTER}, {ICON_HAT, UI_ACH_HATS},
    {ICON_HAT, UI_ACH_HATS_ALL},
};`
const MEDAL_IDS = String.raw`
typedef enum {
    UI_MENU_TAB_ACH, UI_ACH_GOT /* el aviso */, UI_ACH_POINTS,
    UI_ACH_DESC, UI_ACH_CHAPTER = UI_ACH_DESC, UI_ACH_COATS, UI_ACH_HATS, UI_ACH_HATS_ALL,
    UI_ACH_TITLE, UI_ACH_TITLE_LAST = UI_ACH_TITLE + 3,   // en el mismo orden
    UI_TEXT_COUNT
} UiTextId;`
const MEDAL_TEXTS = String.raw`
static const char *const text_en[UI_TEXT_COUNT] = {
    [UI_ACH_GOT] = "Achievement",
    [UI_ACH_DESC] = "Finish chapter %d", "Find a coat", "Find %d hats", "Find all "
        "%d hats",
    [UI_ACH_TITLE] = "One", "Two", "Hatter", "Mad Hatter",
};
static const char *const text_es[UI_TEXT_COUNT] = {
    [UI_ACH_DESC] = "Termina el cap\u00edtulo %d", "Encuentra un abrigo", "Encuentra %d sombreros", "Encuentra los %d",
    [UI_ACH_TITLE] = "Uno", "Dos", "Sombrerero", "El de Alicia",
};
static const char *const text_it[UI_TEXT_COUNT] = { [UI_ACH_DESC] = "Uno", "Due", "Tre", "Quattro", [UI_ACH_TITLE] = "A", "B", "C", "D" };`
{
  const read = (file = MEDALS, looks = MEDAL_LOOKS, ids = MEDAL_IDS, texts = MEDAL_TEXTS) => L.aocList(file, looks, ids, texts)
  eq(read(), [
    { number: 1, id: 'story_chapter_1', name: 'Uno', detail: 'Termina el capítulo 1', points: 5, group: 'story' },
    { number: 2, id: 'story_chapter_2', name: 'Dos', detail: 'Termina el capítulo 2', points: 10, group: 'story' },
    { number: 3, id: 'hats_30', name: 'Sombrerero', detail: 'Encuentra 30 sombreros', points: 25, group: 'hats' },
    { number: 4, id: 'hats_all', name: 'El de Alicia', detail: 'Encuentra los 900', points: 50, group: 'hats' }
  ], 'medallas: la lista, con sus textos en español, sus metas y sus puntos')
  const english = [['One', 'Finish chapter 1'], ['Two', 'Finish chapter 2'], ['Hatter', 'Find 30 hats'], ['Mad Hatter', 'Find all 900 hats']]
  eq(read(MEDALS, MEDAL_LOOKS, MEDAL_IDS, MEDAL_TEXTS.replace('text_es[', 'text_pt[')).map((a) => [a.name, a.detail]), english, 'medallas: sin español, en inglés')
  eq(read(MEDALS, MEDAL_LOOKS, MEDAL_IDS, MEDAL_TEXTS.replace(', "El de Alicia"', '')).map((a) => [a.name, a.detail]), english, 'medallas: con el español a medias, todo en inglés')
  eq(read(MEDALS, MEDAL_LOOKS, MEDAL_IDS, MEDAL_TEXTS.replace(', "El de Alicia"', '').replace(', "Mad Hatter"', '')), null, 'medallas: si tampoco está en inglés, no hay lista')
  eq([read('nada'), read(MEDALS, 'nada'), read(MEDALS, MEDAL_LOOKS, 'nada'), read(MEDALS, MEDAL_LOOKS, MEDAL_IDS, 'nada')], [null, null, null, null], 'medallas: si un fichero ya no es así, nada')
  eq(read(MEDALS, MEDAL_LOOKS.replace('{ICON_BOOK, UI_ACH_CHAPTER}, ', '')), null, 'medallas: una descripción de menos, nada')
  eq(read(MEDALS.replace('"hats_all"', '"hats_30"')), null, 'medallas: dos con el mismo id, no')
  eq(read(MEDALS, MEDAL_LOOKS.replace('UI_ACH_HATS_ALL', 'UI_ACH_NUEVO')), null, 'medallas: una descripción que no está, nada')
}

/* ------------------------------ lo conseguido ------------------------------ */
{
  const got = P.parseLines('\uFEFF# id=segundos\r\n\r\n  primer_paso = 1766923200 \r\n#jefe=1\r\nsin_fecha=\r\nmal=abc\r\nenorme=99999999999999\r\n=5\r\nsuelto\r\n')
  eq([...got.keys()], ['primer_paso', 'sin_fecha', 'mal', 'enorme'], 'líneas: como las lee el juego')
  eq(got.get('primer_paso'), { done: true, at: '2025-12-28T12:00:00.000Z' }, 'líneas: la fecha')
  eq([got.get('sin_fecha').at, got.get('mal').at, got.get('enorme').at], [undefined, undefined, undefined], 'líneas: sin una fecha que valga')
  const runs = P.parseLines('@\tpartida-1\t1766923200\nuno\t1766923200\ndos\t1766923999\n@\tpartida-2\t1\nuno\t1766000000\ndos\t0\n[seccion]\ntres 1766923200\n')
  eq([...runs].map(([id, g]) => [id, g.at]), [['uno', '2025-12-17T19:33:20.000Z'], ['dos', '2025-12-28T12:13:19.000Z'], ['tres', '2025-12-28T12:00:00.000Z']], 'líneas: con tabuladores y de varias partidas, la primera vez')

  const marks = P.parseLines(`hats_30 1766923200\ncheated ${'0a'.repeat(32)}\ncheated ${'F'.repeat(64)}\nstory_chapter_1 0\n`)
  eq([...marks], [['hats_30', { done: true, at: '2025-12-28T12:00:00.000Z' }], ['story_chapter_1', { done: true }]], 'líneas: la marca de una partida con trucos no es un logro')

  eq([1766923200, 1766923200000, 0, 1, -5, 5e17].map(P.isoDate), ['2025-12-28T12:00:00.000Z', '2025-12-28T12:00:00.000Z', undefined, undefined, undefined, undefined], 'fechas: segundos o milisegundos')

  const json = (v, spec = {}) => [...P.parseJson(JSON.stringify(v), spec)]
  eq(json({ a: 1766923200, b: 1766923200123, c: true, d: false, e: 'no', f: null }), [['a', { done: true, at: '2025-12-28T12:00:00.000Z' }], ['b', { done: true, at: '2025-12-28T12:00:00.123Z' }], ['c', { done: true }], ['d', { done: false }]], 'JSON: fechas y sí o no')
  eq(json({ v: 1, unlocked: { 7: { unlocked_at_unix: 1766923200, extra: 1 }, 8: {} } }, { in: 'unlocked', at: 'unlocked_at_unix' }), [['7', { done: true, at: '2025-12-28T12:00:00.000Z' }], ['8', { done: true }]], 'JSON: dentro de una clave')
  eq(json({ a: { unlocked: true, progress: 10 }, b: { unlocked: false, progress: 3 }, c: { unlocked: 1, progress: -1 }, d: { progress: 'x' } }, { done: 'unlocked', progress: 'progress' }), [['a', { done: true, progress: 10 }], ['b', { done: false, progress: 3 }], ['c', { done: false }], ['d', { done: false }]], 'JSON: con su progreso')
  eq(json({ v: 1 }, { in: 'unlocked' }), [], 'JSON: sin esa clave, aún ninguno')
  await throws(() => P.parseJson('{"a":', {}), /medio escribir/, 'JSON: cortado')
  await throws(() => P.parseJson('[1]', {}), /forma/, 'JSON: una lista no es lo esperado')
  await throws(() => json({ unlocked: [] }, { in: 'unlocked' }), /forma/, 'JSON: ni lo de dentro')

  const rsdk = Buffer.alloc(0x200)
  ;[100, 0, 100, 99, -1].forEach((v, i) => rsdk.writeInt32LE(v, i * 4))
  rsdk.writeInt32LE(100, 64 * 4)
  eq([...P.parseRsdk(rsdk).keys()], ['1', '3'], 'Sonic: los que valen 100, sin los tiempos de detrás')
  eq(P.parseRsdk(rsdk.subarray(0, 10)).size, 1, 'Sonic: un fichero cortado')
}

/** Un ACH-DATA de Unleashed Recompiled, con su suma. */
const achData = (rows) => {
  const b = Buffer.alloc(16 + 50 * 16)
  b.write('ACH ', 0, 'latin1')
  rows.forEach(([id, at], i) => {
    b.writeUInt16LE(id, 16 + i * 16)
    b.writeBigInt64LE(BigInt(at), 16 + i * 16 + 2)
  })
  b.writeUInt32LE(b.subarray(16).reduce((a, v) => a ^ v, 0), 8)
  return b
}
{
  const b = achData([[24, 1766923200], [3, 0]])
  eq([...P.parseX360(b)], [['24', { done: true, at: '2025-12-28T12:00:00.000Z' }], ['3', { done: true }]], 'Unleashed: cuáles y cuándo')
  b[20] ^= 1
  await throws(() => P.parseX360(b), /forma/, 'Unleashed: si la suma no cuadra, no')
  await throws(() => P.parseX360(Buffer.alloc(100)), /forma/, 'Unleashed: ni con otro tamaño')
}

/* ------------------------------ la lista de un juego de Xbox 360 ------------------------------ */
const PNG = (n) => Buffer.from([0x89, 0x50, 0x4e, 0x47, n])
/** La base de datos de un juego inventado: su lista, sus textos y sus iconos. */
function xdbf({ rows, strings, spare = 0, used }) {
  const be = (n, size) => { const b = Buffer.alloc(size); size === 8 ? b.writeBigUInt64BE(BigInt(n)) : size === 4 ? b.writeUInt32BE(n) : b.writeUInt16BE(n); return b }
  const list = Buffer.concat([Buffer.from('XACH'), be(1, 4), be(0, 4), be(rows.length, 2), ...rows.map((r) => Buffer.concat([be(r.id, 2), be(r.name, 2), be(r.detail, 2), be(r.locked, 2), be(r.icon, 4), be(r.points, 2), Buffer.alloc(22)]))])
  const text = (all) => Buffer.concat([Buffer.from('XSTR'), be(1, 4), be(0, 4), be(Object.keys(all).length, 2), ...Object.entries(all).map(([id, s]) => Buffer.concat([be(Number(id), 2), be(Buffer.byteLength(s), 2), Buffer.from(s)]))])
  const parts = [[1, 0x58414348, list], ...Object.entries(strings).map(([lang, all]) => [3, Number(lang), text(all)]), [2, 5, PNG(5)], [2, 6, PNG(6)]]
  const table = parts.length + spare
  let at = 0
  const entries = parts.map(([kind, id, b]) => { const e = Buffer.concat([be(kind, 2), be(id, 8), be(at, 4), be(b.length, 4)]); at += b.length; return e })
  return Buffer.concat([Buffer.from('XDBF'), be(0x10000, 4), be(used ? 999 : table, 4), be(parts.length, 4), be(2, 4), be(1, 4), ...entries, Buffer.alloc((used ? 0 : spare) * 18), Buffer.alloc(16), ...parts.map(([, , b]) => b)])
}
/** Su ejecutable: la cabecera y la imagen, con la base de datos dentro. */
function xex(db, { format = 0, resource = true } = {}) {
  const HEAD = 0x1000
  const BASE = 0x82000000
  const b = Buffer.alloc(HEAD + 0x40 + db.length)
  b.write('XEX2', 0, 'latin1')
  ;[[HEAD, 8], [0x200, 16], [resource ? 2 : 1, 20], [0x3ff, 24], [0x400, 28], [0x2ff, 32], [0x500, 36], [BASE, 0x200 + 0x110], [0x24, 0x400], [format, 0x404], [20, 0x500], [BASE + 0x40, 0x50c], [db.length, 0x510]].forEach(([v, at]) => b.writeUInt32BE(v >>> 0, at))
  db.copy(b, HEAD + 0x40)
  return b
}
const XROWS = [{ id: 24, name: 1, detail: 2, locked: 3, icon: 5, points: 10 }, { id: 3, name: 4, detail: 5, locked: 9, icon: 77, points: 50 }]
const XTEXTS = { 1: { 1: 'First', 2: 'You did it.', 3: 'Do it.', 4: 'Only English', 5: 'Yes.' }, 5: { 1: 'El primero', 2: 'Lo has\n hecho.', 3: 'Hazlo.' } }
{
  const db = xdbf({ rows: XROWS, strings: XTEXTS })
  const list = X.parseXdbf(db)
  eq(list.map(({ icon, ...a }) => a), [{ id: 24, name: 'El primero', detail: 'Lo has hecho.', locked: 'Hazlo.', points: 10 }, { id: 3, name: 'Only English', detail: 'Yes.', locked: 'Yes.', points: 50 }], 'Xbox: la lista en español y, lo que falte, en inglés')
  eq(list.map((a) => a.icon?.at(-1)), [5, undefined], 'Xbox: sus iconos')
  eq(X.parseXdbf(xdbf({ rows: XROWS, strings: XTEXTS, spare: 7 })).length, 2, 'Xbox: con huecos en la tabla')
  eq(X.parseXdbf(xdbf({ rows: XROWS, strings: XTEXTS, used: true })).length, 2, 'Xbox: con la tabla ajustada')
  await throws(() => X.parseXdbf(Buffer.from('XDBF')), /no trae la lista/, 'Xbox: una base de datos rota')

  const file = join(root, 'default.xex')
  const readXex = async (buf) => (writeFileSync(file, buf), X.clearXdbfCache(), X.readXexAchievements(file))
  eq((await readXex(xex(db))).map((a) => a.id), [24, 3], 'Xbox: dentro del ejecutable')
  await rejects(() => readXex(xex(db, { format: 0x10000 })), /cifrado o comprimido/, 'Xbox: cifrado, no')
  await rejects(() => readXex(xex(db, { format: 2 })), /cifrado o comprimido/, 'Xbox: comprimido, tampoco')
  await rejects(() => readXex(xex(db, { resource: false })), /no trae la lista/, 'Xbox: sin sus recursos')
  await rejects(() => readXex(Buffer.from('MZ y otra cosa que no es de Xbox')), /no es un ejecutable/, 'Xbox: otro fichero')
  await rejects(() => readXex(xex(db).subarray(0, 0x1060)), /no trae la lista|cortado/, 'Xbox: cortado')
  eq(await X.readXexAchievements(join(root, 'no.xex')), null, 'Xbox: sin la copia')
}

/* ------------------------------ el paquete de los Sonic ------------------------------ */
const pack = (paths) => {
  const head = Buffer.from('RSDKvB\0\0', 'latin1')
  head.writeUInt16LE(paths.length, 6)
  // El MD5 de la ruta en minúsculas, en enteros de 32 bits con los bytes al revés.
  return Buffer.concat([head, ...paths.map((p) => Buffer.concat([createHash('md5').update(p.toLowerCase()).digest().swap32(), Buffer.alloc(8)]))])
}
{
  const file = join(root, 'Data.rsdk')
  writeFileSync(file, pack(['Data/Sprites/EHZ/Objects.gif', 'data/otro.bin']))
  eq([await L.rsdkHas(file, 'data/sprites/ehz/objects.gif'), await L.rsdkHas(file, 'data/sprites/ghz/objects.gif')], [true, false], 'Sonic: qué juego es, por el índice de su paquete')
  writeFileSync(file, 'esto no es un paquete')
  eq(await L.rsdkHas(file, 'data/sprites/ehz/objects.gif'), false, 'Sonic: otro fichero')
  const loose = join(root, 'suelto')
  mkdirSync(join(loose, 'data', 'sprites', 'ghz'), { recursive: true })
  writeFileSync(join(loose, 'data', 'sprites', 'ghz', 'objects.gif'), '')
  eq([await L.rsdkHas(join(loose, 'Data.rsdk'), 'data/sprites/ghz/objects.gif'), await L.rsdkHas(join(loose, 'Data.rsdk'), 'data/sprites/ehz/objects.gif')], [true, false], 'Sonic: con los datos sueltos')
}

/* ------------------------------ de dónde se lee la lista ------------------------------ */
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
  const tiers = { refs: ['v1', 'v0'], list: { reader: 'totk', file: 'stats.c', texts: 'en.inc', goals: 'goals.ini' } }
  got = await get({ 'v1/stats.c': TIERS, 'v0/stats.c': TIERS, 'v0/en.inc': TIER_TEXTS }, tiers)
  eq([got.items.length, got.asked], [6, ['v1/stats.c', 'v1/en.inc', 'v0/stats.c', 'v0/en.inc']], 'metas: hacen falta los dos ficheros de la misma versión')
  const medals = { refs: ['v1', 'v0'], list: { reader: 'aoc', file: 'logros.c', looks: 'pagina.cpp', ids: 'textos.h', texts: 'textos.c' } }
  const four = (v) => ({ [`${v}/logros.c`]: MEDALS, [`${v}/pagina.cpp`]: MEDAL_LOOKS, [`${v}/textos.h`]: MEDAL_IDS, [`${v}/textos.c`]: MEDAL_TEXTS })
  got = await get(four('v1'), medals)
  eq([got.items.map((a) => a.name), got.whole, got.asked.length], [['Uno', 'Dos', 'Sombrerero', 'El de Alicia'], true, 4], 'medallas: cuatro ficheros, y nada más')
  got = await get({ ...four('v1'), ...four('v0'), 'v1/textos.h': undefined }, medals)
  eq([got.items.length, got.whole, got.asked.filter((p) => p.startsWith('v0/')).length], [4, true, 4], 'medallas: si falta uno, los cuatro de la otra versión')
  got = await get({ ...four('v1'), 'v1/pagina.cpp': offline() }, medals)
  eq([got.items, got.whole], [null, false], 'medallas: un corte a medias, a volver a pedirla')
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
  const source = (refs, more = {}) => ({ list: LIST, texts: ES, refs, cache, ...more })
  const set = { label: 'Inventado', unlocked: lines(unlocked), icons, groups: { Story: 'Historia', Extras: 'Extra' }, source: source(['v2', 'abc123']) }
  const r = repo({ 'v2/src/logros.cpp': CODE, 'v2/src/logros_es.hpp': TEXTS })
  const opts = { sets: [set], fetchText: r.fetchText, source: 'Logros de Inventado', note: 'Una nota.' }
  const count = (v) => [v.unlocked, v.total]

  // Sin conexión y sin lista: cuántos llevas y por qué falta.
  writeFileSync(unlocked, 'jefe=1766923200\n')
  const down = { ...opts, fetchText: async () => Promise.reject(offline()) }
  let v = await m.readOwnAchievements(down)
  eq([v.kind, v.unlocked, v.total, v.items.length], ['own', 1, 0, 0], 'sin conexión: lo que llevas')
  check(/no se ha podido leer/.test(v.notice) && !existsSync(cache), 'sin conexión: por qué falta la lista, y no se guarda nada', v.notice)

  // La biblioteca no espera, y no insiste hasta pasado un rato. La pestaña, sí.
  let calls = 0
  const counting = { ...opts, fetchText: async () => (calls++, Promise.reject(offline())) }
  eq(count(await m.readOwnAchievements(counting, { ready: () => check(false, 'biblioteca: sin lista no avisa') })), [1, 0], 'biblioteca: sin lista')
  await new Promise((done) => setTimeout(done, 20))
  eq(calls, 0, 'biblioteca: acaba de fallar, no lo vuelve a pedir')
  m.clearOwnCaches()
  let ready = 0
  let release
  const gate = new Promise((done) => (release = done))
  const slow = { ...opts, fetchText: async (...a) => (await gate, r.fetchText(...a)) }
  const peek = { ready: () => ready++ }
  eq(count(await m.readOwnAchievements(slow, peek)), [1, 0], 'biblioteca: no espera a internet')
  eq(count(await m.readOwnAchievements(slow, peek)), [1, 0], 'biblioteca: dos seguidos, la misma descarga')
  release()
  await new Promise((done) => setTimeout(done, 50))
  eq([ready, r.asked.length], [2, 2], 'biblioteca: avisa cuando llega, y solo se baja una vez')
  eq(count(await m.readOwnAchievements(slow, peek)), [1, 4], 'biblioteca: con su lista')

  // La ficha.
  writeFileSync(join(icons, '1.png'), Buffer.from([1]))
  writeFileSync(join(icons, '03.png'), Buffer.from([3]))
  writeFileSync(join(icons, '3_lock.png'), Buffer.from([9]))
  writeFileSync(join(icons, 'nota.txt'), 'x')
  mkdirSync(join(icons, '4.png'))
  writeFileSync(unlocked, '# cabecera\nprimer_paso=1766923200\njefe=0\ndesconocido=5\n')
  const withIcons = { ...opts, icons: (b) => (b[0] === 1 ? undefined : `icono ${b.at(-1)}`) }
  v = await m.readOwnAchievements(withIcons)
  eq([v.source, v.note, v.notice, v.unlocked, v.total], ['Logros de Inventado', 'Una nota.', undefined, 2, 4], 'ficha: los totales, sin los que no conoce')
  eq(names(v.items), ['Primer paso', 'Coleccionista', 'Gran jefe', 'Es un secreto'], 'ficha: en español y en orden')
  eq([v.items[0].unlocked, v.items[0].unlockedAt, v.items[2].unlocked, v.items[2].unlockedAt, v.items[1].unlocked], [true, '2025-12-28T12:00:00.000Z', true, undefined, false], 'ficha: lo conseguido y cuándo')
  eq([v.items[0].group, v.items[1].group, v.items[2].group, v.items[2].points], ['Historia', 'Extra', 'Bosses', 25], 'ficha: grupos traducidos (uno sin traducir, tal cual) y puntos')
  eq(v.items.map((a) => a.icon), [undefined, undefined, 'icono 3', undefined], 'ficha: los iconos que haya (uno roto o una carpeta, no)')
  check(!!v.updatedAt, 'ficha: cuándo se guardó')
  eq(v.items[0].game, undefined, 'ficha: con un solo juego no hace falta decir cuál')
  check((await m.readOwnAchievements(withIcons, peek)).items.every((a) => !a.icon), 'biblioteca: sin iconos')

  // Guardada en el disco: al reiniciar no se vuelve a pedir, ni sin conexión.
  m.clearOwnCaches()
  v = await m.readOwnAchievements(down)
  eq([v.total, v.unlocked, v.notice], [4, 2, undefined], 'al reiniciar, de la caché')
  eq(r.asked.length, 2, 'al reiniciar, sin volver a pedirla')

  // El juego se actualiza: se lee la lista de la versión nueva; sin conexión, vale la que había.
  const v3 = { ...set, source: source(['v3', 'abc123']) }
  v = await m.readOwnAchievements({ ...down, sets: [v3] })
  eq([v.total, v.items[0].name], [4, 'Primer paso'], 'versión nueva sin conexión: la lista de antes')
  const r3 = repo({
    'v3/src/logros.cpp': CODE.replace('        {4, "secreto"', '        {5, "nuevo", "New", "New one.", 5, C::Story, 0},\n        {4, "secreto"'),
    'v3/src/logros_es.hpp': TEXTS.replace('    {"Es un secreto"', '    {"Nuevo", "Uno nuevo."},\n    {"Es un secreto"')
  })
  v = await m.readOwnAchievements({ ...opts, sets: [v3], fetchText: r3.fetchText })
  eq([v.total, names(v.items).includes('Nuevo')], [5, true], 'versión nueva: su lista')

  // A medias (sin los textos): no pisa una buena, y si no la hay vale mientras tanto, pero se vuelve a pedir.
  const v4 = { ...set, source: source(['v4']) }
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
  v = await m.readOwnAchievements({ ...opts, sets: [{ ...v4, unlocked: lines(join(root, 'no', 'existe.txt')), icons: join(root, 'no', 'iconos') }] })
  eq([v.unlocked, v.total], [0, 4], 'sin la carpeta del juego: ninguno todavía')

  // Lo que no se puede leer se dice, y no se da por perdido.
  mkdirSync(join(saves, 'carpeta.txt'))
  await rejects(() => m.readOwnAchievements({ ...opts, sets: [{ ...v4, unlocked: lines(join(saves, 'carpeta.txt')) }] }), /no se pueden leer ahora mismo/, 'si no se puede leer, lo dice')
  writeFileSync(join(saves, 'roto.json'), '{"a":')
  await rejects(() => m.readOwnAchievements({ ...opts, sets: [{ ...v4, unlocked: { files: [join(saves, 'roto.json')], format: 'json' } }] }), /medio escribir.*No ha cambiado nada/, 'un JSON a medio escribir, también')

  // Un proyecto con dos juegos con logros.
  writeFileSync(unlocked, 'jefe=1766923200\n')
  const other = { ...v4, label: 'Otro', unlocked: lines(join(saves, 'otro.txt')), source: source(['v4'], { cache: join(root, 'cache', 'logros', 'juego-2.json') }) }
  writeFileSync(join(saves, 'otro.txt'), 'jefe=1766923200\nsecreto=1766923200\n')
  v = await m.readOwnAchievements({ ...opts, labels: true, sets: [v4, other], fetchText: half.fetchText })
  eq([v.unlocked, v.total, new Set(v.items.map((a) => a.id)).size], [3, 8, 8], 'dos juegos: todo sumado, sin ids repetidos')
  eq([v.items[0].game, v.items[7].game], ['Inventado', 'Otro'], 'dos juegos: de cuál es cada uno')
  check((await m.readOwnAchievements({ ...opts, sets: [v4], fetchText: half.fetchText })).items.every((a) => a.game === undefined), 'un juego: no hace falta decir cuál')
  v = await m.readOwnAchievements({ ...opts, sets: [{ ...v4, id: 's1' }, { ...other, id: 's2' }], fetchText: half.fetchText })
  eq([v.items[0].id, v.items[7].id], ['s1:primer_paso', 's2:secreto'], 'dos juegos: con su propio nombre, el id no depende del orden')

  // Con progreso, y los que el juego esconde hasta que consigues uno.
  const jsonFile = join(saves, 'logros.json')
  const counted = { ...set, icons: undefined, hidden: ['3-4'], unlocked: { files: [jsonFile], format: 'json', done: 'ok', progress: 'n' }, source: { refs: ['v1'], cache: join(root, 'cache', 'logros', 'meta.json'), list: { file: 'm.cpp', match: String.raw`f\((?<id>\d), {name}, {detail}, (?<goal>\d+)\)` } } }
  const rm = repo({ 'v1/m.cpp': 'f(1, "Uno", "Haz uno.", 1) f(2, "Cien", "Haz cien.", 100) f(3, "Final", "Destripa.", 1) f(4, "Extra", "Destripa más.", 5)' })
  writeFileSync(jsonFile, JSON.stringify({ 1: { ok: true, n: 1 }, 2: { ok: false, n: 250 } }))
  const hide = { ...opts, sets: [counted], fetchText: rm.fetchText }
  v = await m.readOwnAchievements(hide)
  eq(v.items.map((a) => [a.name, a.progress ?? null, a.total ?? null]), [['Uno', null, null], ['Cien', 100, 100], ['Logro oculto', null, null], ['Logro oculto', null, 5]], 'progreso, sin pasarse de la meta, y los ocultos')
  check(!JSON.stringify(v).includes('Destripa') && v.total === 4, 'ocultos: cuentan, pero no dicen qué son')
  writeFileSync(jsonFile, JSON.stringify({ 4: { ok: true, n: 5 } }))
  eq(names((await m.readOwnAchievements(hide)).items), ['Uno', 'Cien', 'Final', 'Extra'], 'ocultos: con uno conseguido, se ven todos')
  writeFileSync(jsonFile, '{}')
  eq(names((await m.readOwnAchievements({ ...hide, earned: new Set(['3']) })).items), ['Uno', 'Cien', 'Final', 'Extra'], 'ocultos: también si lo conseguiste en otra partida')
  eq(names((await m.readOwnAchievements({ ...hide, earned: new Set(['1']) })).items)[2], 'Logro oculto', 'ocultos: otro conseguido no los enseña')

  // Con metas que cambia el jugador.
  const goalsFile = join(game, 'goals.ini')
  const tiers = { ...set, icons: undefined, groups: undefined, unlocked: lines(unlocked), source: { refs: ['v1'], cache: join(root, 'cache', 'logros', 'tramos.json'), goals: goalsFile, list: { reader: 'totk', file: 'stats.c', texts: 'en.inc', goals: 'goals.ini' } } }
  const rt = repo({ 'v1/stats.c': TIERS, 'v1/en.inc': TIER_TEXTS })
  writeFileSync(unlocked, 'kills_1=1766923200\nkills_30=1766923200\nstory_lamp=1766923200\n')
  eq(count(await m.readOwnAchievements({ ...opts, sets: [tiers], fetchText: rt.fetchText })), [2, 8], 'metas: las de siempre')
  writeFileSync(goalsFile, 'monsters = 30\n')
  eq([count(await m.readOwnAchievements({ ...opts, sets: [tiers], fetchText: rt.fetchText })), rt.asked.length], [[2, 7], 2], 'metas: las del jugador, sin volver a bajar la lista')

  // La de la copia del jugador.
  const exe = join(game, 'default.xex')
  const ach = join(saves, 'ACH-DATA')
  writeFileSync(ach, achData([[24, 1766923200]]))
  const box = { ...opts, sets: [{ unlocked: { files: [ach], format: 'x360' }, source: { xex: exe } }], icons: (b) => `icono ${b.at(-1)}` }
  v = await m.readOwnAchievements(box)
  check(v.unlocked === 1 && v.total === 0 && /cuando lo prepares/.test(v.notice), 'Xbox: sin preparar, cuántos llevas y por qué falta la lista', v.notice)
  writeFileSync(exe, xex(xdbf({ rows: XROWS, strings: XTEXTS })))
  X.clearXdbfCache()
  v = await m.readOwnAchievements(box)
  eq(v.items.map((a) => [a.id, a.name, a.description, a.unlocked, a.points, a.icon ?? null]), [['24', 'El primero', 'Lo has hecho.', true, 10, 'icono 5'], ['3', 'Only English', 'Yes.', false, 50, null]], 'Xbox: con su texto de conseguido, sus puntos y su icono')
  writeFileSync(ach, achData([]))
  eq((await m.readOwnAchievements(box)).items[0].description, 'Hazlo.', 'Xbox: sin conseguir, el otro texto')
  writeFileSync(exe, 'otra cosa, de más de veinticuatro bytes')
  check(/no se ha podido leer \(no es un ejecutable/.test((await m.readOwnAchievements(box)).notice), 'Xbox: si la copia no vale, dice por qué')

  // Los que pone el launcher, leyendo la partida (aquí, un Super Mario 64 inventado: 512 bytes).
  const sm64 = (stars) => {
    const b = Buffer.alloc(512)
    b.writeUInt32BE(1, 8)
    b.set(stars, 0x0c)
    b.writeUInt16BE(0x4441, 0x34)
    return b
  }
  const items = [
    { id: 'una', name: 'La primera', detail: 'Consigue una estrella.', need: { stars: 1 }, group: 'Estrellas' },
    { id: 'diez', name: 'Diez', detail: 'Consigue diez.', need: { stars: 10 }, points: 5 },
    { id: 'dos-mundos', name: 'Dos mundos', detail: 'Empieza dos.', need: { 'course.bob': 1, 'course.wf': 1 } }
  ]
  const mario = { ...opts, source: 'Logros de Recomp Launcher', sets: [{ unlocked: { files: [join(saves, 'hueco?.bin'), join(saves, 'otra.bin')], format: 'save', reader: 'sm64' }, source: { items } }] }
  v = await m.readOwnAchievements(mario)
  eq([v.kind, v.unlocked, v.total, v.updatedAt, v.notice], ['save', 0, 3, undefined, undefined], 'partida: sin ella, la lista entera')
  writeFileSync(join(saves, 'hueco1.bin'), sm64([0x7f, 0x01]))
  writeFileSync(join(saves, 'hueco2.bin'), sm64([0x7f]))
  writeFileSync(join(saves, 'otra.bin'), 'rota')
  v = await m.readOwnAchievements(mario)
  eq(v.items.map((a) => [a.id, a.unlocked, a.progress, a.total, a.group ?? null]), [['una', true, 1, 1, 'Estrellas'], ['diez', false, 8, 10, null], ['dos-mundos', true, 2, 2, null]], 'partida: la mejor, con lo que falta')
  check(!!v.updatedAt && v.unlocked === 2, 'partida: cuándo se guardó')
  v = await m.readOwnAchievements({ ...mario, sets: [...mario.sets, { ...set, icons: undefined, unlocked: lines(unlocked) }], fetchText: down.fetchText })
  eq(v.kind, 'own', 'partida: junto a otros del juego, no son solo nuestros')
}

/* ------------------------------ del catálogo a este equipo ------------------------------ */
{
  const dir = join(root, 'catalogo')
  mkdirSync(dir)
  const lists = { demo: [{ id: 'a', name: 'A', detail: 'A.', need: { x: 1 } }, { id: 'b', name: 'B', detail: 'B.', need: { x: 1 }, readers: ['mm3d'] }] }
  const env = {
    folder: async (f) => (f === 'data' ? dir : Array.isArray(f) ? join(dir, f[0].path) : undefined),
    expand: (p) => (p.startsWith('{install}') ? p.replace('{install}', dir) : null),
    tag: 'v5',
    cache: (n) => `cache-${n}`,
    items: lists
  }
  const one = async (s, more = {}) => (await ownSets({ sets: [s] }, { ...env, ...more }))[0]
  const code = { folder: 'data', unlocked: 'a.txt', list: LIST, texts: ES, ref: 'abc', icons: 'iconos', groups: { a: 'A' }, id: 'x', label: 'X', hidden: ['1'] }
  eq(await one(code), { id: 'x', label: 'X', unlocked: { file: 'a.txt', format: 'lines', files: [join(dir, 'a.txt')] }, icons: join(dir, 'iconos'), groups: { a: 'A' }, hidden: ['1'], source: { refs: ['v5', 'abc'], list: LIST, texts: ES, cache: 'cache-1' } }, 'una lista del código, como las de antes')
  eq([(await one(code, { tag: 'abc' })).source.refs, (await one(code, { tag: undefined })).source.refs], [['abc'], ['abc']], 'sin repetir el commit')
  eq((await one({ ...code, folder: [{ path: 'dentro' }] })).unlocked.files, [join(dir, 'dentro', 'a.txt')], 'la carpeta puede decirla el catálogo')
  const save = { folder: 'data', unlocked: { file: ['a?.bin', 'b.bin'], format: 'save', reader: 'mm64' }, list: { items: 'demo' } }
  eq([(await one(save)).unlocked.files, (await one(save)).source.items.map((a) => a.id)], [[join(dir, 'a?.bin'), join(dir, 'b.bin')], ['a']], 'los de la partida: varios ficheros, y solo los que su lector sabe')
  eq((await one({ ...save, unlocked: { ...save.unlocked, reader: 'mm3d' } })).source.items.length, 2, 'con el lector que lo sabe, todos')
  eq((await one({ folder: 'data', unlocked: { file: 'x', format: 'x360' }, list: { xdbf: '{install}/a.xex' } })).source, { xex: `${dir}/a.xex` }, 'la de una copia de Xbox 360')
  eq((await one({ ...code, list: { reader: 'totk', file: 'a', texts: 'b', goals: 'g.ini' } })).source.goals, join(dir, 'g.ini'), 'las metas, en la carpeta del juego')
  const medals = { reader: 'aoc', file: 'a', looks: 'b', ids: 'c', texts: 'd' }
  eq([(await one({ ...code, texts: undefined, list: medals })).source.list, (await one({ ...code, list: medals })).source.goals], [medals, undefined], 'las medallas, con sus cuatro ficheros')
  writeFileSync(join(dir, 'Data.rsdk'), pack(['data/sprites/ghz/objects.gif']))
  const sonic = (has) => one({ ...code, only: { pack: 'Data.rsdk', has } })
  eq([!!(await sonic('data/sprites/ghz/objects.gif')), !!(await sonic('data/sprites/ehz/objects.gif'))], [true, false], 'solo la del juego que tienes')
  const never = {
    'sin carpeta': { ...code, folder: 'otra' },
    'un formato que aún no existe': { ...code, unlocked: { file: 'a', format: 'nuevo' } },
    'un lector que aún no existe': { ...save, unlocked: { ...save.unlocked, reader: 'nuevo' } },
    'una lista que aún no existe': { ...save, list: { items: 'nueva' } },
    'los del launcher, sin una partida': { ...save, unlocked: { file: 'a', format: 'lines' } },
    'varios ficheros que no son partidas': { ...code, unlocked: { file: ['a', 'b'], format: 'json' } },
    'otra forma de leer la lista': { ...code, list: { reader: 'nuevo', file: 'a' } },
    'unas medallas a las que les falta un fichero': { ...code, list: { reader: 'aoc', file: 'a', looks: 'b', texts: 'd' } },
    'unas metas sin sus textos': { ...code, list: { reader: 'totk', file: 'a', goals: 'g.ini' } },
    'un lector con nombre de otra cosa': { ...code, list: { reader: 'constructor', file: 'a', texts: 'b' } },
    'sin decir cómo son sus filas': { ...code, list: { file: 'a' } },
    'una ruta que no es de este equipo': { folder: 'data', unlocked: { file: 'x', format: 'x360' }, list: { xdbf: '{raro}/a.xex' } },
    'vacío': {},
    'nada': null
  }
  for (const [what, s] of Object.entries(never)) eq(await ownSets({ sets: [s] }, env), [], `se queda fuera: ${what}`)
  eq([await ownSets(undefined, env), await ownSets({}, env), await ownSets({ sets: [null, code] }, env).then((s) => s.length)], [[], [], 1], 'un catálogo raro no lo rompe')
  eq(await ownSets({ sets: [save] }, { ...env, items: undefined }), [], 'sin las listas del launcher, nada')
}

/* ------------------------------ el catálogo ------------------------------ */
{
  const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url), 'utf8'))
  const all = [...catalog.recomps, ...(catalog.fromLauncher ?? []).flatMap((g) => g.recomps ?? [])]
  const entries = all.filter((e) => e.achievements)
  check(entries.length > 20, 'catálogo: la mayoría de los juegos', String(entries.length))
  const FIELDS = ['number', 'id', 'name', 'detail', 'points', 'group', '-']
  const keys = (o, allowed) => Object.keys(o).filter((k) => !allowed.includes(k))
  /** Dentro de su carpeta: ni rutas enteras ni «..». */
  const inside = (p) => typeof p === 'string' && p !== '' && !/^[/\\]|\.\.|:|\\/.test(p)
  for (const e of entries) {
    eq(keys(e.achievements, ['note', 'sets']), [], `${e.id}: claves`)
    check(!e.achievements.note || /[.!?]$/.test(e.achievements.note), `${e.id}: la nota acaba en punto`)
    check(e.tags?.includes('Logros') || e.achievements.sets.every((s) => s.unlocked.format === 'save'), `${e.id}: con logros del juego, su etiqueta`)
    eq(new Set(e.achievements.sets.map((s) => s.id ?? '')).size, e.achievements.sets.length, `${e.id}: cada lista, con su id`)
    for (const s of e.achievements.sets) {
      eq(keys(s, ['id', 'label', 'folder', 'unlocked', 'icons', 'list', 'texts', 'ref', 'groups', 'hidden', 'only']), [], `${e.id}: claves de la lista`)
      const u = typeof s.unlocked === 'string' ? { file: s.unlocked, format: 'lines' } : s.unlocked
      eq(keys(u, ['file', 'format', 'in', 'at', 'done', 'progress', 'reader']), [], `${e.id}: claves de lo conseguido`)
      check([u.file, s.icons, s.list.file, s.texts?.file, s.list.texts, s.list.goals, s.list.looks, s.list.ids, s.only?.pack].flat().filter((p) => p !== undefined).every(inside), `${e.id}: rutas dentro de su carpeta`)
      if (Array.isArray(s.folder)) {
        check(s.folder.length && s.folder.every((f) => /^\{(install|data|config|local)\}(\/|$)/.test(f.path) && !f.path.includes('..')), `${e.id}: su carpeta`)
        check(!s.folder.at(-1).if && s.folder.slice(0, -1).every((f) => f.if), `${e.id}: su carpeta tiene una por defecto, la última`)
      } else if (e.manifest?.folders?.[s.folder] === undefined) {
        // La declara el propio juego en su recomplauncher.json, y el catálogo la cuenta en sus partidas o en su informe.
        check(['saves', 'logs'].includes(s.folder), `${e.id}: la carpeta «${s.folder}» es de su manifiesto`)
      }
      if (u.format === 'save') {
        eq(keys(s.list, ['items']), [], `${e.id}: la lista es del launcher`)
        check(Object.hasOwn(READERS, u.reader) && Array.isArray(catalog.achievements[s.list.items]), `${e.id}: su lector y su lista`)
        continue
      }
      check(typeof u.file === 'string', `${e.id}: un solo fichero`)
      if (s.list.xdbf) {
        check(/^\{install\}\//.test(s.list.xdbf), `${e.id}: su lista sale de la copia`)
        continue
      }
      check(/^[0-9a-f]{40}$/.test(s.ref ?? ''), `${e.id}: el commit comprobado`)
      for (const t of [s.list, s.texts].filter(Boolean)) {
        if (t.fields) check(t.fields.every((f) => FIELDS.includes(f)) && (t !== s.list || t.fields.includes('id')), `${e.id}: los valores de cada fila`)
        else if (t.reader) eq(Object.keys(t), { totk: ['reader', 'file', 'texts', 'goals'], aoc: ['reader', 'file', 'looks', 'ids', 'texts'] }[t.reader], `${e.id}: sus ficheros`)
        else {
          eq(keys(t, ['file', 'match', 'from', 'to', 'words']), [], `${e.id}: claves de la expresión`)
          const names = [...L.matchPattern(t.match).source.matchAll(/\(\?<(\w+)>/g)].map((x) => x[1])
          check(t === s.list ? names.includes('name') : names.includes('from') && names.includes('to'), `${e.id}: la expresión da lo que hace falta`, String(names))
        }
      }
    }
  }

  // Los launchers hasta la 0.7.9 leen este mismo catálogo: lo que no conocen se lo saltan (ownOptions, en mods.ts).
  const old = (s) => typeof s.unlocked === 'string' && typeof s.list?.file === 'string' && Array.isArray(s.list.fields)
  eq(entries.filter((e) => e.achievements.sets.some(old)).map((e) => e.id), ['phantom-tracks'], 'los launchers de antes solo ven los de Phantom Tracks')
}

rmSync(root, { recursive: true, force: true })
console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
