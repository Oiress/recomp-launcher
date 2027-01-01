// Pruebas sin Electron de los logros que has conseguido y su copia en la nube (src/shared/earned.ts):
//   node --import ./tests/ts-resolve.mjs tests/conseguidos.mjs
// Todo inventado: no lee ninguna partida ni sale a internet.
const E = await import(new URL('../src/shared/earned.ts', import.meta.url).href)

let ok = 0
let bad = 0
const check = (cond, what, detail = '') => {
  if (cond) ok++
  else {
    bad++
    console.log(`FALLA ${what}${detail ? ` — ${detail}` : ''}`)
  }
}
const plain = (v) => JSON.stringify(v)
const eq = (a, b, what) => check(plain(a) === plain(b), what, `${plain(a)} ≠ ${plain(b)}`)
const freeze = (o) => {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(freeze)
    Object.freeze(o)
  }
  return o
}

const GAME = { id: 'juego', name: 'Juego', console: 'n64' }
const d = (day, hour = 12) => `2026-12-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00.000Z`
const item = (id, more = {}) => ({ id, name: `Logro ${id}`, description: `Haz ${id}.`, unlocked: true, ...more })
const locked = (id, more = {}) => item(id, { unlocked: false, ...more })
const view = (items, more = {}) => ({ source: 'Logros de Juego', kind: 'save', profiles: [], unlocked: items.filter((a) => a.unlocked).length, total: items.length, items, ...more })
/** Id → fecha de lo apuntado en un perfil. */
const dates = (rec, profile = '') => Object.fromEntries(Object.entries(rec?.profiles[profile] ?? {}).map(([id, e]) => [id, e.at ?? null]))

/* ------------------------------- apuntar ------------------------------- */
{
  // La primera vez: lo que ya tenías, con su fecha si el juego la dice.
  const first = E.recordEarned(undefined, GAME, [view([item('a'), item('b', { unlockedAt: d(1) }), locked('c')], { updatedAt: d(5) })], d(10), true)
  eq(dates(first), { a: null, b: d(1) }, 'la primera vez: sin fecha si no se sabe, y los pendientes no')
  eq([first.id, first.name, first.console, first.kind, first.source, first.total, first.changed], ['juego', 'Juego', 'n64', 'save', 'Logros de Juego', 3, d(10)], 'lleva lo del juego')
  eq(first.profiles[''].a, { name: 'Logro a', detail: 'Haz a.' }, 'y el nombre y la descripción de cada uno')
  freeze(first)

  // Después: uno nuevo sin fecha es de cuando se guardó la partida.
  const v2 = view([item('a'), item('b', { unlockedAt: d(1) }), item('c'), locked('d')], { updatedAt: d(12) })
  const second = E.recordEarned(first, GAME, [v2], d(13), false)
  eq(dates(second), { a: null, b: d(1), c: d(12) }, 'uno nuevo: la fecha de la partida, y los de antes como estaban')
  eq(second.total, 4, 'el total, el de ahora')
  check(E.recordEarned(second, GAME, [v2], d(14), false) === second, 'sin cambios, el mismo apunte')
  eq(dates(E.recordEarned(first, GAME, [view([item('c')], { updatedAt: d(20) })], d(13), false)).c, d(13), 'una partida del futuro: la de ahora')
  eq(dates(E.recordEarned(first, GAME, [view([item('c')])], d(13), false)).c, d(13), 'sin fecha de la partida: la de ahora')

  // Lo apuntado no se quita, y de dos fechas vale la más antigua.
  eq(dates(E.recordEarned(second, GAME, [view([locked('a'), locked('b')])], d(15), false)), { a: null, b: d(1), c: d(12) }, 'otra partida, o sin ella: siguen conseguidos')
  eq(dates(E.recordEarned(second, GAME, [view([item('b', { unlockedAt: d(3) }), item('c', { unlockedAt: d(2) })])], d(15), false)), { a: null, b: d(1), c: d(2) }, 'la fecha más antigua')
  eq(dates(E.recordEarned(second, GAME, [view([item('a', { unlockedAt: d(4) })])], d(15), false)).a, d(4), 'si el juego dice luego cuándo, esa')

  // Los textos, los de ahora.
  const renamed = E.recordEarned(second, GAME, [view([item('a', { name: 'Otro nombre', group: 'Jefes', points: 10 })])], d(15), false)
  eq([renamed.profiles[''].a.name, renamed.profiles[''].a.group, renamed.profiles[''].a.points], ['Otro nombre', 'Jefes', 10], 'los textos nuevos')
  const noGroup = E.recordEarned(renamed, GAME, [view([item('a')])], d(16), false)
  eq(noGroup.profiles[''].a, { name: 'Logro a', detail: 'Haz a.' }, 'sin su grupo, si ya no lo tiene')
  check(E.recordEarned(noGroup, GAME, [view([item('a')])], d(17), false) === noGroup, 'y no cambia cada vez que se lee')

  // Nada conseguido: no hay nada que apuntar.
  check(E.recordEarned(undefined, GAME, [view([locked('a')])], d(1), true) === undefined, 'sin ninguno, sin apunte')
  check(E.recordEarned(first, GAME, [], d(1), false) === first, 'sin lista, como estaba')
  check(E.recordEarned(undefined, GAME, [view([item('__proto__')])], d(1), true) === undefined, '«__proto__» no es un logro')

  // Con perfiles.
  const both = E.recordEarned(undefined, GAME, [view([item('a')], { profile: 'ana' }), view([item('b')], { profile: 'leo' })], d(1), true)
  eq([dates(both, 'ana'), dates(both, 'leo'), dates(both)], [{ a: null }, { b: null }, {}], 'cada perfil, lo suyo')
  const more = E.recordEarned(both, GAME, [view([item('a')], { profile: 'ana' }), view([item('a')], { profile: 'eva', updatedAt: d(7) })], d(8), false)
  eq([Object.keys(more.profiles), dates(more, 'eva')], [['ana', 'leo', 'eva'], { a: d(7) }], 'un perfil nuevo; uno que ya no está, se queda')
}

/* --------------------------- lo nuevo de una partida --------------------------- */
{
  const before = E.recordEarned(undefined, GAME, [view([item('a')])], d(1), true)
  const keys = E.earnedKeys(before)
  eq(E.earnedSince(before, keys), [], 'nada nuevo')
  const after = E.recordEarned(before, GAME, [view([item('a'), item('b'), item('c')])], d(2), false)
  eq(E.earnedSince(after, keys).map((i) => i.name), ['Logro b', 'Logro c'], 'los nuevos')
  eq([E.earnedKeys(undefined).size, E.earnedSince(undefined, keys)], [0, []], 'un juego sin apuntar')
  const named = (...names) => names.map((name) => ({ name, detail: '' }))
  eq(E.earnedText(named('Uno'), 'save'), 'Logro conseguido: «Uno».', 'aviso de uno')
  eq(E.earnedText(named('Uno', 'Dos'), 'own'), '2 logros conseguidos: «Uno» y «Dos».', 'aviso de dos')
  eq(E.earnedText(named('Uno', 'Dos', 'Tres')), '3 logros conseguidos: «Uno», «Dos» y «Tres».', 'aviso de tres')
  eq(E.earnedText(named('Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco'), 'trophies'), '5 trofeos conseguidos: «Uno», «Dos», «Tres» y 2 más.', 'aviso de muchos')
}

/* ------------------------------- juntar ------------------------------- */
const rec = (changed, items, more = {}) => ({ ...GAME, source: 'Logros de Juego', kind: 'save', total: 9, changed, profiles: { '': items }, ...more })
const got = (at, name = 'X') => ({ name, detail: 'Y.', ...(at ? { at } : {}) })
{
  const here = freeze({ juego: rec(d(10), { a: got(d(5)), b: got(undefined, 'Viejo'), c: got(d(3)) }) })
  const there = freeze({ juego: rec(d(11), { a: got(d(2)), b: got(d(6), 'Nuevo'), d: got(d(9)) }, { total: 12 }), otro: { ...rec(d(1), { z: got() }), id: 'otro' } })
  const { merged, changed } = E.mergeEarned(here, there)
  eq(dates(merged.juego), { a: d(2), b: d(6), c: d(3), d: d(9) }, 'los de los dos, con la fecha más antigua')
  check(changed, 'hay algo nuevo')
  eq([merged.juego.total, merged.juego.changed, merged.juego.profiles[''].b.name], [12, d(11), 'Nuevo'], 'lo demás, del apunte más reciente')
  eq(Object.keys(merged), ['juego', 'otro'], 'un juego que aquí no estaba')
  const back = E.mergeEarned(there, here)
  eq(dates(back.merged.juego), { a: d(2), b: d(6), d: d(9), c: d(3) }, 'del revés, lo mismo')
  eq([back.merged.juego.total, back.merged.juego.profiles[''].b.name], [12, 'Nuevo'], 'del revés: los textos del más reciente')
  check(!E.mergeEarned(merged, there).changed && !E.mergeEarned(merged, here).changed, 'otra vez lo mismo: nada nuevo')

  // Solo cambian los textos: no es motivo para subir nada.
  check(!E.mergeEarned(here, { juego: rec(d(20), { a: got(d(5), 'Traducido') }) }).changed, 'solo otro texto: nada nuevo')
  check(!E.mergeEarned(here, { juego: rec(d(20), { a: got() }) }).changed, 'sin fecha no quita la que había')
  eq(E.mergeEarned(here, undefined), { merged: here, changed: false }, 'sin nada en la nube')

  // Con perfiles.
  const p = E.mergeEarned({ juego: rec(d(1), {}, { profiles: { ana: { a: got() } } }) }, { juego: rec(d(2), {}, { profiles: { leo: { b: got() }, ana: { c: got() } } }) })
  eq([Object.keys(p.merged.juego.profiles), dates(p.merged.juego, 'ana')], [['ana', 'leo'], { a: null, c: null }], 'los perfiles de los dos')

  // Lo que escriba una versión más nueva se queda.
  const future = { juego: { ...rec(d(2), { a: { ...got(), nuevo: 1 } }), otraCosa: { x: 1 } } }
  const kept = E.mergeEarned({ juego: rec(d(3), { a: got(d(1)) }) }, future).merged.juego
  eq([kept.otraCosa, kept.profiles[''].a.nuevo, kept.profiles[''].a.at], [{ x: 1 }, 1, d(1)], 'lo de una versión más nueva no se pierde')
}
{
  // Lo que llega roto se ignora, sin estropear lo demás.
  const good = { bueno: { ...rec(d(1), { a: got() }), id: 'bueno' } }
  const broken = {
    ...good,
    nulo: null,
    lista: [],
    otroId: rec(d(1), { a: got() }),
    sinFecha: { ...rec(undefined, { a: got() }), id: 'sinFecha' },
    fechaMala: { ...rec('ayer', { a: got() }), id: 'fechaMala' },
    sinPerfiles: { ...rec(d(1), {}), id: 'sinPerfiles', profiles: undefined },
    vacio: { ...rec(d(1), {}), id: 'vacio' },
    medio: { ...rec(d(1), { a: got(), b: null, c: 3, d: { name: 4, detail: '' }, e: { ...got(), at: 'mañana' }, f: { ...got(), at: 7 } }, { total: -3 }), id: 'medio' }
  }
  const { merged } = E.mergeEarned({}, broken)
  eq(Object.keys(merged), ['bueno', 'medio'], 'roto: solo entra lo que se entiende')
  eq([dates(merged.medio), merged.medio.total], [{ a: null, e: null, f: null }, 0], 'roto: de un juego, los logros buenos, y sin las fechas malas')
  for (const bad of ['texto', 7, [], [1, 2], true]) eq(E.mergeEarned(good, bad), { merged: good, changed: false }, `roto: ${plain(bad)}`)
  const proto = JSON.parse(`{"__proto__": ${plain({ ...rec(d(1), { a: got() }), id: '__proto__' })}, "p": ${plain({ ...rec(d(1), { a: got() }), id: 'p' }).replace('"a":', '"__proto__":{"name":"N","detail":"D"},"a":')}}`)
  const safe = E.mergeEarned({}, proto).merged
  check(Object.keys(safe).join() === 'p' && Object.keys(safe.p.profiles['']).join() === 'a' && Object.getPrototypeOf(safe) === Object.prototype, 'roto: «__proto__» no entra')
  const ctor = E.mergeEarned({}, { constructor: { ...rec(d(1), { toString: got(d(1)) }), id: 'constructor' } })
  eq([ctor.changed, dates(ctor.merged.constructor)], [true, { toString: d(1) }], 'un id como «constructor» es uno más')
}
{
  // Al azar: da igual en qué orden se junten los PCs, y nunca se pierde ninguno.
  let seed = 7
  const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n
  const random = () =>
    Object.fromEntries(
      ['j1', 'j2', 'j3'].filter(() => rnd(4)).map((id) => {
        const profiles = Object.fromEntries(
          ['', 'ana'].filter(() => rnd(3)).map((p) => [p, Object.fromEntries(['a', 'b', 'c', 'd', 'e'].filter(() => rnd(2)).map((a) => [a, got(rnd(3) ? d(1 + rnd(28)) : undefined, `N${rnd(3)}`)]))])
        )
        return [id, { ...rec(d(1 + rnd(28), rnd(24)), {}, { profiles }), id }]
      })
    )
  const flat = (games) =>
    Object.entries(games)
      .flatMap(([g, r]) => Object.entries(r.profiles).flatMap(([p, items]) => Object.entries(items).map(([a, e]) => `${g}/${p}/${a}=${e.at ?? '-'}`)))
      .sort()
      .join(' ')
  const join2 = (x, y) => E.mergeEarned(x, y).merged
  let fine = true
  for (let i = 0; i < 400 && fine; i++) {
    const [a, b, c] = [random(), random(), random()].map(freeze)
    const all = flat(join2(join2(a, b), c))
    fine = all === flat(join2(c, join2(b, a))) && all === flat(join2(join2(c, a), b)) && !E.mergeEarned(join2(join2(a, b), c), b).changed
    const ids = new Set([a, b, c].flatMap((x) => flat(join2({}, x)).split(' ').filter(Boolean)).map((s) => s.split('=')[0]))
    fine &&= ids.size === (all ? all.split(' ').length : 0)
    if (!fine) console.log(plain([a, b, c]))
  }
  check(fine, 'al azar: el mismo resultado en cualquier orden, sin perder ninguno')
}

/* ------------------------------- enseñar ------------------------------- */
{
  const live = view([item('a'), item('b', { unlockedAt: d(8) }), locked('c', { progress: 3, total: 9 }), locked('d', { name: 'Logro oculto', description: 'El juego lo enseña más adelante.' })], { updatedAt: d(9), note: 'Nota.' })
  check(E.withEarned(live, undefined) === live && E.withEarned(null, undefined) === null, 'sin apunte, lo que diga el juego')
  const mine = rec(d(7), { a: got(d(2)), b: got(d(1)), d: got(d(4), 'El final'), viejo: got(d(3), 'De otra versión') })
  const own = E.withEarned({ ...live, kind: 'own' }, mine)
  eq(own.items.map((a) => [a.id, a.unlocked, a.unlockedAt ?? null]), [['a', true, d(2)], ['b', true, d(1)], ['c', false, null], ['d', true, d(4)], ['viejo', true, d(3)]], 'lo de ahora y lo apuntado')
  eq([own.items[3].name, own.items[3].description, own.items[4].name], ['El final', 'Y.', 'De otra versión'], 'uno oculto que ya conseguiste dice cuál es')
  eq([own.unlocked, own.total, own.updatedAt, own.note, own.notice ?? null, own.profiles], [4, 5, d(9), 'Nota.', null, []], 'las cuentas y lo demás de la lista')
  const save = E.withEarned(live, mine)
  eq([save.items.length, save.unlocked, save.total], [4, 3, 4], 'uno del launcher que ya no está en su lista no cuenta')

  // Sin la lista.
  const gone = E.withEarned(null, mine)
  eq([gone.unlocked, gone.total, gone.items.length, gone.kind, gone.source], [4, 9, 4, 'save', 'Logros de Juego'], 'sin el juego: los que tienes, y de cuántos')
  check(/solo los que ya tienes/.test(gone.notice) && gone.profile === undefined, 'sin el juego: lo dice', gone.notice)
  const noList = E.withEarned(view([], { kind: 'own', notice: 'Sin conexión.', unlocked: 6, total: 0 }), mine)
  eq([noList.unlocked, noList.total, noList.notice], [6, 9, 'Sin conexión.'], 'sin la lista: lo que llevas y por qué falta')
  eq(E.withEarned(null, rec(d(1), { a: got(), b: got() }, { total: 0 })).total, 2, 'el total nunca es menor que los que tienes')

  // Con perfiles.
  const people = rec(d(7), {}, { kind: undefined, profiles: { ana: { a: got(d(1)) }, leo: { a: got(d(2)), b: got() } } })
  const ana = view([item('a', { unlockedAt: d(5) }), locked('b', { progress: 1, total: 2 })], { kind: undefined, profile: 'ana', profiles: ['ana'], updatedAt: d(9) })
  const a1 = E.withEarned(ana, people)
  eq([a1.profile, a1.profiles, a1.unlocked, a1.items[0].unlockedAt, a1.kind ?? null], ['ana', ['ana', 'leo'], 1, d(1), null], 'el perfil de ahora, con el que ya no está en la lista')
  const leo = E.withEarned(ana, people, 'leo')
  eq([leo.profile, leo.unlocked, leo.items.map((a) => a.unlockedAt ?? null), leo.items[1].progress ?? null, leo.updatedAt ?? null], ['leo', 2, [d(2), null], null, null], 'un perfil que ya solo está apuntado')
  eq(E.withEarned(ana, people, 'nadie').profile, 'ana', 'un perfil que no existe')
  eq([E.withEarned(null, people).profile, E.withEarned(null, people).unlocked, E.withEarned(null, people, 'ana').unlocked], ['leo', 2, 1], 'sin el juego: el que más lleva, o el que pidas')
  eq(E.withEarned(view([locked('a'), locked('b')], { kind: 'trophies' }), { ...people, kind: 'trophies' }).unlocked, 2, 'sin el fichero del juego, los del que más lleva')
}

console.log(`${ok} bien, ${bad} mal`)
if (bad) process.exitCode = 1
