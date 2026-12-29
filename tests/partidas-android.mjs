// Pruebas sin móvil de qué partidas copia la app Android de cada juego y en qué parte van:
//   node --import ./tests/ts-resolve.mjs tests/partidas-android.mjs
// - curatedAndroidGames (src/shared/catalog.ts): una ficha de `fromApp` que solo lleva lo que cambia;
// - groupsOf, beforeSharing y oldPart (src/android/src/lib/savegroups.ts), con juegos inventados;
// - los dos catálogos de verdad: que cada parte lleva lo suyo, sin repetirlo, y Wind Waker HD con las
//   carpetas que crea el propio juego.
import { readFileSync } from 'node:fs'

const src = (path) => import(new URL(`../src/${path}`, import.meta.url).href)
const { atLeast, curatedAndroidGames } = await src('shared/catalog.ts')
const { wildcard } = await src('shared/savesync.ts')
const { beforeSharing, folderOf, groupsOf, lastPart, oldPart, pcGroup, reachable, segRe } = await src('android/src/lib/savegroups.ts')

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
const game = (saves, crossSave) => ({ id: 'x', name: 'X', repo: 'a/x', console: 'n64', kind: 'port', saves, crossSave })
const phone = (e) => groupsOf(e).find((g) => g.kind === 'android')
const paths = (g) => g?.entries.map((m) => `${m.index} ${m.path}`)

/* ---------- las fichas de fromApp ---------- */

{
  const base = { id: 'a', name: 'A', repo: 'x/a', saves: ['{data}/save'], notes: 'n' }
  const file = {
    version: 1,
    updated: '2026-01-01',
    games: [base, { id: 'b', name: 'B', repo: 'x/b' }],
    fromApp: [
      { version: '0.7.0', games: [{ id: 'c', name: 'C', repo: 'x/c' }] },
      { version: '0.10.0', games: [{ id: 'a', crossSave: { pc: 'a-pc', entries: [] } }, { name: 'sin id' }, null] },
      { version: '0.11.0', games: [{ id: 'a', notes: 'otra' }] }
    ]
  }
  const before = JSON.stringify(file)
  const ids = (v) => curatedAndroidGames(file, v).map((e) => e.id)
  eq(curatedAndroidGames(file, '0.6.9'), file.games, 'una app vieja ve el juego como estaba')
  eq(ids('0.9.9'), ['a', 'b', 'c'], 'una ficha entera se añade desde su versión')
  check(!curatedAndroidGames(file, '0.9.9')[0].crossSave, 'y la que solo lleva lo que cambia, no antes de la suya')
  eq(curatedAndroidGames(file, '0.10.0')[0], { ...base, crossSave: { pc: 'a-pc', entries: [] } }, 'desde su versión completa la de games, en su mismo sitio')
  eq(ids('0.10.0'), ['a', 'b', 'c'], 'sin repetir el juego ni colar lo que no tiene id')
  const last = curatedAndroidGames(file, '1.0.0')[0]
  check(last.notes === 'otra' && !!last.crossSave, 'varios grupos se suman')
  eq(JSON.stringify(file), before, 'el catálogo leído no se toca')
  eq(curatedAndroidGames({ version: 1, updated: '', games: file.games }, '1.0.0'), file.games, 'sin fromApp, las de games')
  eq(curatedAndroidGames({ version: 1, updated: '' }, '1.0.0'), [], 'sin nada, ninguna')
}

/* ---------- las partes de un juego ---------- */

const CROSS = {
  pc: 'x-pc',
  entries: [
    { index: 0, path: '{data}/save', kind: 'dir' },
    { index: 4, path: '{data}/estados/*.st*', kind: 'glob' }
  ]
}
const SAVES = ['{data}/save', '{data}/save-otra-*', '{data}/estados', '{internal}/privado', '{storage}/<tu carpeta>/x', '{storage}/a*/b', '{storage}/../b']
{
  const e = game(SAVES, CROSS)
  eq(groupsOf(e).map((g) => [g.kind, g.key, g.gameId]), [['pc', 'x', 'x-pc'], ['android', 'x#android', 'android-x']], 'una parte por release')
  eq(paths(pcGroup(e)), ['0 {data}/save', '4 {data}/estados/*.st*'], 'lo compartido, con los números del PC')
  eq(paths(phone(e)), ['1 {data}/save-otra-*', '2 {data}/estados'], 'lo demás, con los suyos y sin repetir la partida')
  eq(phone(e).entries.map((m) => m.kind), ['match', 'auto'], 'un patrón coge ficheros y carpetas enteras')
  const skip = (rel) => phone(e).entries[1].exclude.some((re) => re.test(rel))
  check(skip('uno.st') && skip('uno.st.extra'), 'de una carpeta compartida a medias se quita lo que ya va en la del PC')
  check(!skip('uno.png') && !skip('otra/uno.st'), 'y solo eso: el patrón del PC no entra en las subcarpetas')
  check(!['{internal}/privado', '{storage}/<tu carpeta>/x', '{storage}/a*/b', '{storage}/../b', '/etc/x'].some(reachable), 'a dónde no llega el launcher')

  const before = beforeSharing(e, phone(e))
  eq(paths(before), ['0 {data}/save', '1 {data}/save-otra-*', '2 {data}/estados'], 'la parte de antes de compartir: todo, con los mismos números')
  check(before.entries.every((m) => !m.exclude.length), 'y sin quitarle nada')
  eq([before.kind, before.key, before.gameId], ['android', 'x#android', 'android-x'], 'en la misma release del móvil')
  eq(paths(oldPart(e, phone(e), [0, 2])), paths(before), 'una copia que trae la partida es de entonces')
  check(!oldPart(e, phone(e), [1, 2]) && !oldPart(e, phone(e), []), 'una sin ella, no')
  check(!oldPart(e, phone(e), [1, 9]), 'ni una con un número que esta ficha no conoce')
  check(!beforeSharing(e, pcGroup(e)) && !oldPart(e, pcGroup(e), [0]), 'la parte del PC no tiene «antes»')
  const alone = game(SAVES)
  check(!beforeSharing(alone, phone(alone)), 'un juego que no se comparte, tampoco')
  const apart = game(['{data}/otra'], CROSS)
  check(!beforeSharing(apart, phone(apart)), 'ni uno cuya parte del móvil no llevaba nada de lo compartido')
}

/* ---------- los catálogos de verdad ---------- */

const read = (name) => JSON.parse(readFileSync(new URL(`../catalog/${name}`, import.meta.url), 'utf8'))
const catalog = read('android.json')
const pc = read('catalog.json')
const pcGames = [...pc.recomps, ...(pc.fromLauncher ?? []).flatMap((g) => g.recomps)]
const all = curatedAndroidGames(catalog, '999.0.0')
const pcSaves = (id) => {
  const e = pcGames.find((x) => x.id === id)
  return e?.manifest?.saves ?? e?.saves
}

for (const group of catalog.fromApp ?? [])
  for (const e of group.games)
    check(catalog.games.some((x) => x.id === e.id) || (e.name && e.repo), `${e.id}: una ficha de fromApp va entera si el juego no está en games`)

for (const e of all) {
  const groups = groupsOf(e)
  for (const g of groups) {
    const nums = g.entries.map((m) => m.index)
    check(new Set(nums).size === nums.length, `${e.id}: los números de cada parte no se repiten`, nums.join())
    check(g.entries.every((m) => reachable(m.path) && !/Android\/obb/i.test(m.path)), `${e.id}: solo lo que alcanza el launcher`)
  }
  const shared = pcGroup(e)?.entries ?? []
  const own = phone(e)?.entries ?? []
  for (const m of own) check(!shared.some((s) => s.path === m.path || (s.kind === 'dir' && m.path.startsWith(`${s.path}/`))), `${e.id}: ${m.path} no va en las dos partes`)
  for (const m of e.saves ?? [])
    if (reachable(m)) check([...shared, ...own].some((x) => m === x.path || m.startsWith(`${x.path}/`) || (x.kind === 'glob' && folderOf(m) === folderOf(x.path) && wildcard(lastPart(x.path)).test(lastPart(m)))), `${e.id}: ${m} va en alguna`)
  if (!e.crossSave) continue
  check(pcGames.some((x) => x.id === e.crossSave.pc), `${e.id}: ${e.crossSave.pc} está en el catálogo de PC`)
  const there = pcSaves(e.crossSave.pc)
  // Los que traen su propio manifiesto (PokePark) no las dicen en el catálogo.
  if (there) for (const m of e.crossSave.entries) check((m.kind === 'glob') === /[*?]/.test(there[m.index] ?? ''), `${e.id}: la entrada ${m.index} es la misma en el PC`, there[m.index])
}

/* ---------- Wind Waker HD ---------- */

{
  const at = (v) => curatedAndroidGames(catalog, v).find((e) => e.id === 'wwhd-recomp')
  const since = catalog.fromApp.find((g) => g.games.some((e) => e.id === 'wwhd-recomp')).version
  const old = at('0.7.8')
  const now = at(since)
  check(atLeast(since, '0.7.9'), 'se comparte desde la primera app que sabe qué hacer con las copias de antes', since)
  check(!!old.name && !old.crossSave && !pcGroup(old), 'una app de antes lo sigue viendo, sin compartir')
  check(now.name === old.name && now.repo === old.repo && !!now.crossSave.note, 'una nueva, con la ficha entera')

  eq(pcSaves('zeldawwhdrecomp'), ['{install}/data/save', '{install}/data/user/settings.ini', '{install}/data/user/controls.json', '{install}/data/user/achievements.json', '{install}/data/user/states/*.wwstate*'], 'las posiciones del PC no cambian')
  eq(paths(pcGroup(now)), ['0 {data}/save', '3 {data}/config/wwhd/achievements.json', '4 {data}/config/wwhd/states/*.wwstate*'], 'partida, logros y estados, cada uno con el suyo')
  eq(pcGames.find((e) => e.id === 'zeldawwhdrecomp').linux.saves.map((m) => [m.index, m.path]), pcSaves('zeldawwhdrecomp').map((p, i) => [i, p]), 'en Linux, lo mismo: así también vale la del móvil')
  eq(paths(phone(now)), ['1 {data}/save-randomizer-*', '2 {data}/config/wwhd/states', '3 {data}/save-mod-*', '4 {data}/config/wwhd/states-mod-*'], 'lo demás, solo del móvil')
  eq(paths(beforeSharing(now, phone(now))), paths(phone(old)), 'las copias que hizo una app de antes se entienden')

  // Las carpetas que crea el juego en {data} (save_profile.h, randomizer_identity.h, save_backup.h y su app).
  const sha = 'a'.repeat(64)
  const takes = (e, folder) =>
    groupsOf(e).flatMap((g) => g.entries.filter((m) => folderOf(m.path) === '{data}' && (m.kind === 'match' ? segRe(lastPart(m.path)).test(folder) : lastPart(m.path) === folder)).map((m) => m.path))
  for (const e of [old, now]) {
    const who = e === now ? 'app nueva' : 'app de antes'
    eq(takes(e, 'save'), ['{data}/save'], `${who}: la partida`)
    eq(takes(e, `save-randomizer-${sha}`), ['{data}/save-randomizer-*'], `${who}: la del randomizer, una sola vez`)
    eq(takes(e, `save-mod-my-randomizer-${sha}`), ['{data}/save-mod-*'], `${who}: la de un mod con partida propia`)
    for (const folder of ['save-backups', `save-backups-mod-my-randomizer-${sha}`, `save-backups-randomizer-${sha}`, 'save-backup-1764979200000-0f8fad5b-d9cb-469f-a165-70867728950e', 'save-sync-backups', '.wwhd-save-stage', '.wwhd-save-previous'])
      eq(takes(e, folder), [], `${who}: ${folder.slice(0, 30)} es una copia del juego, no va`)
  }
  const states = phone(now).entries.find((m) => m.path.endsWith('/states'))
  const skip = (rel) => states.exclude.some((re) => re.test(rel))
  check(skip('last_session.wwstate') && skip('slot1.wwstate.records'), 'los estados compartidos no se repiten en la del móvil')
  check(!skip('slot1.png') && !skip('autosave/autosave1.wwstate') && !skip(`randomizer-${sha}/slot1.wwstate`), 'las miniaturas, los guardados automáticos y los del randomizer, sí van en ella')
}

console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
