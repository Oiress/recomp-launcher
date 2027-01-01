// Pruebas sin Electron de los trofeos de PlayStation (src/main/trophies.ts):
//   node --import ./tests/ts-resolve.mjs tests/trofeos.mjs
// Todo con ficheros hechos a mano en una carpeta temporal: paquetes UCP, paquetes .pkg de PS5 con sus metadatos y los
// .txt del almacén de trofeos de AnyPS5. Nada del juego.
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const t = await import(new URL('../src/main/trophies.ts', import.meta.url).href)

let ok = 0
let bad = 0
const check = (cond, what, detail = '') => {
  if (cond) ok++
  else {
    bad++
    console.log(`FALLA ${what}${detail ? ` — ${detail}` : ''}`)
  }
}
const json = (v) => JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? `${x}n` : x))
const eq = (a, b, what) => check(json(a) === json(b), what, `${json(a)} ≠ ${json(b)}`)
const throwsAsync = async (fn, re, what) => {
  try {
    await fn()
    check(false, what, 'no ha fallado')
  } catch (err) {
    check(re.test(err.message), what, err.message)
  }
}

const root = mkdtempSync(join(tmpdir(), 'rl-trofeos-'))
let n = 0
const file = (name, data) => {
  const p = join(root, `${n++}`, name)
  mkdirSync(join(p, '..'), { recursive: true })
  writeFileSync(p, data)
  return p
}

/* ------------------------------ fabricantes ------------------------------ */

/** Un paquete UCP con esos ficheros (nombre → Buffer o texto), como lo lee AnyPS5. */
function ucp(files, { magic = 0xb228c60a, version = 1, sizeDelta = 0, count, badOffset } = {}) {
  const names = Object.keys(files)
  const datas = names.map((k) => (Buffer.isBuffer(files[k]) ? files[k] : Buffer.from(typeof files[k] === 'string' ? files[k] : JSON.stringify(files[k]))))
  const toc = 0x40
  let at = toc + 0x20 + names.length * 0x40
  const table = Buffer.alloc(0x20 + names.length * 0x40)
  const parts = []
  names.forEach((name, i) => {
    const p = 0x20 + i * 0x40
    table.write(name, p, 'latin1')
    table.writeBigUInt64BE(BigInt(badOffset === name ? 1e9 : at), p + 0x20)
    table.writeBigUInt64BE(BigInt(datas[i].length), p + 0x28)
    parts.push(datas[i])
    at += datas[i].length
  })
  const head = Buffer.alloc(0x40)
  head.writeUInt32BE(magic, 0)
  head.writeUInt32BE(version, 4)
  head.writeBigUInt64BE(BigInt(at + sizeDelta), 8)
  head.writeUInt32BE(count ?? names.length, 0x10)
  head.writeUInt32BE(toc, 0x14)
  return Buffer.concat([head, table, ...parts])
}

/** Un PNG cualquiera (para los iconos basta con que sean bytes). */
const png = (k) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.from(`icono ${k}`)])

/**
 * Un paquete .pkg de PS5: la cabecera FIH, que apunta (u64 en 0x58) a la cabecera CNT, con su tabla de entradas, la
 * tabla de nombres (entrada 0x200) y los datos. `ps4`: la cabecera CNT al principio, como en PS4.
 */
function pkg(entries, { names = true, ps4 = false } = {}) {
  const cnt = ps4 ? 0 : 0x2000
  const all = [...entries]
  if (names) {
    let nt = Buffer.from([0])
    for (const e of all) {
      e.nameOff = nt.length
      nt = Buffer.concat([nt, Buffer.from(e.name, 'latin1'), Buffer.from([0])])
    }
    all.unshift({ id: 0x200, name: '', nameOff: 0, data: nt })
  }
  const tableOff = 0x100
  let at = tableOff + all.length * 32
  const table = Buffer.alloc(all.length * 32)
  const datas = []
  all.forEach((e, i) => {
    const p = i * 32
    table.writeUInt32BE(e.id, p)
    table.writeUInt32BE(names ? (e.nameOff ?? 0) : 0, p + 4)
    table.writeUInt32BE(e.encrypted ? 0x80000000 : 0, p + 8)
    table.writeUInt32BE(0, p + 12)
    table.writeUInt32BE(at, p + 16)
    table.writeUInt32BE(e.data.length, p + 20)
    datas.push(e.data)
    at += e.data.length
  })
  const cntHead = Buffer.alloc(tableOff)
  cntHead.write('\x7fCNT', 0, 'latin1')
  cntHead.writeUInt32BE(all.length, 0x10)
  cntHead.writeUInt32BE(tableOff, 0x18)
  const body = Buffer.concat([cntHead, table, ...datas])
  const pad = Buffer.alloc(Math.max(0, 0x1000 - body.length))
  if (ps4) return Buffer.concat([body, pad])
  const fih = Buffer.alloc(cnt)
  fih.write('\x7fFIH', 0, 'latin1')
  fih.writeBigUInt64LE(BigInt(cnt), 0x58)
  return Buffer.concat([fih, body, pad])
}

/* ------------------------------ una lista de prueba ------------------------------ */

const conf = {
  defaultLanguage: 'ja-JP',
  trophyNpCommId: 'NPWR00000_00',
  trophies: [
    { id: 3, grade: 'B', unlockCondition: { progressive: true, udsStatId: 7, targetValue: 10 } },
    { id: 0, grade: 'P' },
    { id: 1, grade: 'G' },
    { id: 2, grade: 'S', hidden: true },
    { id: 4, grade: 'B', hidden: true, unlockCondition: { progressive: true, udsStatId: '18446744073709551615', targetValue: '5' } }
  ]
}
const meta = (lang, names) => ({
  metadata: {
    titleMetadata: { name: `Juego (${lang})` },
    trophyMetadata: names.map((name, id) => ({ id, name, detail: `${name}: ${lang}` }))
  }
})
const listFiles = {
  'tropconf.json': conf,
  'tropmeta_en-US.json': meta('en-US', ['All of it', 'Gold one', 'Secret', 'Counter', 'Big counter']),
  'tropmeta_es-ES.json': meta('es-ES', ['Todo', 'El de oro', 'Secreto', 'Contador', 'Contador grande']),
  'tropmeta_ja-JP.json': meta('ja-JP', ['全部', '金', '秘密', 'カウンター', '大きなカウンター']),
  'trop0000.png': png(0),
  'trop0001.png': png(1),
  'trop0002.png': png(2),
  'trop0003.png': png(3)
}
const goodUcp = ucp(listFiles)

/* ------------------------------ paquete UCP ------------------------------ */

{
  const p = file('trophy00.ucp', goodUcp)
  const at = { file: p, offset: 0, size: goodUcp.length, mtimeMs: 1 }
  const list = await t.readTrophyList(at)
  eq(list.language, 'es-ES', 'idioma: español primero')
  eq(list.title, 'Juego (es-ES)', 'título del juego en la lista')
  eq(list.trophies.map((x) => x.id), [0, 1, 2, 3, 4], 'trofeos ordenados por id')
  eq(list.trophies.map((x) => x.grade), ['platinum', 'gold', 'silver', 'bronze', 'bronze'], 'grados')
  eq(list.trophies[3].target, 10n, 'progresivo: objetivo')
  eq(list.trophies[3].statId, 7n, 'progresivo: estadística')
  eq(list.trophies[4].statId, 18446744073709551615n, 'una estadística de 64 bits no pierde cifras')
  eq(list.trophies[1].name, 'El de oro', 'nombre en español')
  eq(list.icons, undefined, 'sin iconos si no se piden')
  const withIcons = await t.readTrophyList(at, undefined, (b) => `data:x,${b.toString('latin1').slice(4)}`)
  eq([...withIcons.icons.entries()], [[0, 'data:x,icono 0'], [1, 'data:x,icono 1'], [2, 'data:x,icono 2'], [3, 'data:x,icono 3']], 'iconos con el conversor')
  eq((await t.readTrophyList(at, ['en-US'])).language, 'en-US', 'otro idioma pedido')

  const onlyJa = ucp({ 'tropconf.json': conf, 'tropmeta_ja-JP.json': listFiles['tropmeta_ja-JP.json'] })
  const pj = file('trophy00.ucp', onlyJa)
  eq((await t.readTrophyList({ file: pj, offset: 0, size: onlyJa.length, mtimeMs: 1 })).language, 'ja-JP', 'sin español ni inglés: el idioma de la lista')
  const onlyFr = ucp({ 'tropconf.json': { ...conf, defaultLanguage: 'xx' }, 'tropmeta_fr-FR.json': meta('fr-FR', ['Tout']) })
  const pf = file('trophy00.ucp', onlyFr)
  const fr = await t.readTrophyList({ file: pf, offset: 0, size: onlyFr.length, mtimeMs: 1 })
  eq([fr.language, fr.trophies[0].name, fr.trophies[1].name], ['fr-FR', 'Tout', ''], 'ninguno de los pedidos: el primero que traiga')
  const noMeta = ucp({ 'tropconf.json': conf })
  const pn = file('trophy00.ucp', noMeta)
  eq((await t.readTrophyList({ file: pn, offset: 0, size: noMeta.length, mtimeMs: 1 })).language, '', 'sin textos: la lista sin nombres')

  // Paquetes rotos: el motivo, nunca una excepción de JS.
  const broken = async (buf, re, what) => {
    const bp = file('trophy00.ucp', buf)
    await throwsAsync(() => t.readTrophyList({ file: bp, offset: 0, size: buf.length, mtimeMs: 1 }), re, what)
  }
  await broken(ucp(listFiles, { magic: 0x12345678 }), /no es un paquete de trofeos/, 'otra magia')
  await broken(ucp(listFiles, { version: 2 }), /versión/, 'otra versión')
  await broken(ucp(listFiles, { sizeDelta: 100 }), /tamaño no cuadra/, 'dice que es más grande que el fichero')
  await broken(ucp(listFiles, { count: 5000 }), /demasiados ficheros/, 'demasiados ficheros')
  await broken(ucp(listFiles, { count: 60 }), /tabla se sale/, 'la tabla se sale del paquete')
  await broken(ucp(listFiles, { badOffset: 'tropconf.json' }), /tropconf.json se sale/, 'un fichero se sale del paquete')
  await broken(Buffer.alloc(0x20), /demasiado pequeño/, 'menos de una cabecera')
  await broken(ucp({ 'tropmeta_es-ES.json': {} }), /no trae tropconf.json/, 'sin tropconf.json')
  await broken(ucp({ 'tropconf.json': '{ roto' }), /no es un JSON válido/, 'tropconf.json roto')
  await broken(ucp({ 'tropconf.json': { trophies: 'no' } }), /no trae la lista/, 'sin lista de trofeos')
  await broken(ucp({ 'tropconf.json': { trophies: [{ id: 1 }, { id: 1 }] } }), /sin un id propio/, 'ids repetidos')
  await broken(ucp({ 'tropconf.json': { trophies: [{ grade: 'B' }] } }), /sin un id propio/, 'un trofeo sin id')

  // Un nombre repetido en la tabla: vale el primero, como en AnyPS5.
  const dup = Buffer.from(goodUcp)
  dup.write('tropconf.json\0\0\0', 0x40 + 0x20 + 1 * 0x40, 'latin1')
  const pd = file('trophy00.ucp', dup)
  eq((await t.readTrophyList({ file: pd, offset: 0, size: dup.length, mtimeMs: 1 })).trophies.length, 5, 'nombre repetido: vale el primero')
}

/* ------------------------------ .pkg ------------------------------ */

{
  const uds = ucp({ 'udsconf.json': { stats: [] } })
  const entries = () => [
    { id: 0x2000, name: 'param.json', data: Buffer.from('{"titleId":"PPSA00000"}') },
    { id: 0x1280, name: 'icon0.dds', data: Buffer.alloc(300) },
    { id: 0x1900, name: 'uds/uds00.ucp', data: uds },
    { id: 0x1800, name: 'trophy2/trophy00.ucp', data: goodUcp }
  ]
  const named = file('PPSA00000.pkg', pkg(entries()))
  const hit = await t.pkgMetadataEntry(named, 'trophy2/trophy00.ucp')
  check(hit && typeof hit === 'object', 'pkg: entrada por su nombre')
  eq(hit.size, goodUcp.length, 'pkg: tamaño de la entrada')
  eq((await t.readTrophyList(hit)).trophies.length, 5, 'pkg: se lee la lista de dentro')
  eq(await t.pkgMetadataEntry(named, 'TROPHY2/Trophy00.UCP').then((h) => h?.size), goodUcp.length, 'pkg: el nombre, sin distinguir mayúsculas')

  const nameless = file('sin-nombres.pkg', pkg(entries(), { names: false }))
  const scan = await t.pkgMetadataEntry(nameless, 'trophy2/trophy00.ucp')
  eq(scan?.size, goodUcp.length, 'pkg sin nombres: la primera con tropconf.json (no la de UDS)')

  const enc = entries()
  enc[3].encrypted = true
  const encrypted = file('cifrado.pkg', pkg(enc))
  eq(await t.pkgMetadataEntry(encrypted, 'trophy2/trophy00.ucp'), 'encrypted', 'pkg: entrada cifrada')

  const without = file('sin-trofeos.pkg', pkg(entries().slice(0, 3)))
  eq(await t.pkgMetadataEntry(without, 'trophy2/trophy00.ucp'), null, 'pkg sin la lista')

  const ps4 = file('ps4.pkg', pkg(entries(), { ps4: true }))
  eq((await t.pkgMetadataEntry(ps4, 'trophy2/trophy00.ucp'))?.size, goodUcp.length, 'pkg con la cabecera CNT al principio')

  eq(await t.pkgMetadataEntry(file('otro.pkg', Buffer.alloc(0x3000)), 'trophy2/trophy00.ucp'), null, 'no es un paquete')
  const badCnt = pkg(entries())
  badCnt.writeBigUInt64LE(BigInt(badCnt.length + 10), 0x58)
  eq(await t.pkgMetadataEntry(file('roto.pkg', badCnt), 'trophy2/trophy00.ucp'), null, 'la cabecera CNT, fuera del fichero')
  const badTable = pkg(entries())
  badTable.writeUInt32BE(0xffffff, 0x2000 + 0x10)
  eq(await t.pkgMetadataEntry(file('roto2.pkg', badTable), 'trophy2/trophy00.ucp'), null, 'una tabla de entradas que no cabe')

  /* ---- findTrophyList ---- */
  t.clearTrophyCaches()
  const direct = file('trophy00.ucp', goodUcp)
  eq((await t.findTrophyList([join(root, 'no', 'existe.ucp'), direct])).at?.file, direct, 'lista: la primera que existe')
  const dump = join(root, 'Mis juegos', 'Astro Bot (copia ñ)')
  mkdirSync(join(dump, 'sce_sys', 'trophy2'), { recursive: true })
  writeFileSync(join(dump, 'sce_sys', 'trophy2', 'trophy00.ucp'), goodUcp)
  eq((await t.findTrophyList([join(dump, 'sce_sys', 'trophy2', 'trophy00.ucp')])).at?.file, join(dump, 'sce_sys', 'trophy2', 'trophy00.ucp'), 'lista: en una carpeta con espacios y eñe')
  const viaPkg = await t.findTrophyList([join(root, 'nada', 'trophy00.ucp'), join(named, 'sce_sys', 'trophy2', 'trophy00.ucp')])
  eq([viaPkg.at?.file, viaPkg.at?.size], [named, goodUcp.length], 'lista: dentro de los metadatos de un .pkg')
  eq(await t.findTrophyList([join(encrypted, 'sce_sys', 'trophy2', 'trophy00.ucp')]), { miss: 'pkg-encrypted' }, 'lista: cifrada en el .pkg')
  eq(await t.findTrophyList([join(without, 'sce_sys', 'trophy2', 'trophy00.ucp')]), { miss: 'pkg-missing' }, 'lista: el .pkg no la trae')
  eq(await t.findTrophyList([join(named, 'otra', 'trophy00.ucp')]), { miss: 'not-found' }, 'lista: en un .pkg, solo lo de sce_sys')
  const zar = file('juego.zar', Buffer.alloc(100))
  eq(await t.findTrophyList([join(zar, 'sce_sys', 'trophy2', 'trophy00.ucp')]), { miss: 'not-found' }, 'lista: un .zar no se abre (la preparación la saca a ZarSource)')
  eq(await t.findTrophyList([join(dump, 'sce_sys')]), { miss: 'not-found' }, 'lista: una carpeta no vale')
  eq(await t.findTrophyList([]), { miss: 'not-found' }, 'lista: sin sitios')
}

/* ------------------------------ lo conseguido ------------------------------ */

const tick = (iso) => BigInt(Date.parse(iso)) * 1000n + 62_135_596_800_000_000n
{
  eq(t.tickToIso(tick('2026-12-27T10:11:12.345Z')), '2026-12-27T10:11:12.345Z', 'tick → fecha')
  // El de .NET: [DateTime]::new(2026,12,27,10,11,12,345,'Utc').Ticks / 10 (DateTime cuenta de 100 en 100 ns).
  eq(t.tickToIso(63_933_963_072_345_000n), '2026-12-27T10:11:12.345Z', 'tick como lo escribe AnyPS5')
  eq(t.tickToIso(315_537_897_599_999_999n), '9999-12-31T23:59:59.999Z', 'el último tick que admite AstroHybrid')
  eq(t.tickToIso(315_537_897_600_000_000n), undefined, 'pasado el año 9999: sin fecha')
  eq(t.tickToIso(0n), undefined, 'tick 0: sin fecha')
  eq(t.tickToIso(10n ** 30n), undefined, 'tick imposible: sin fecha')

  eq([...t.parsePairs('1 5\r\n\n2 6\n')], [[1n, 5n], [2n, 6n]], 'pares con CRLF y líneas vacías')
  eq([...t.parsePairs('\uFEFF3 4')], [[3n, 4n]], 'pares con BOM')
  eq([...t.parsePairs('7 18446744073709551615')], [[7n, 18446744073709551615n]], 'valores de 64 bits')
  for (const [txt, what] of [
    ['1 5\n1 6', 'id repetido'],
    ['1  5', 'dos espacios'],
    ['-1 5', 'con signo'],
    ['1 5 6', 'tres números'],
    ['uno 5', 'letras']
  ]) {
    let err
    try {
      t.parsePairs(txt)
    } catch (e) {
      err = e
    }
    check(err && /línea/.test(err.message), `pares rotos: ${what}`)
  }

  const dir = join(root, 'progreso')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, '268435456_0.txt'), '')
  writeFileSync(join(dir, '5_0.txt'), '')
  writeFileSync(join(dir, '268435456_0.stats.txt'), '')
  writeFileSync(join(dir, '268435456_1.txt'), '')
  writeFileSync(join(dir, 'abc_0.txt'), '')
  writeFileSync(join(dir, '99999999999_0.txt'), '')
  utimesSync(join(dir, '268435456_0.txt'), new Date('2026-12-01'), new Date('2026-12-01'))
  utimesSync(join(dir, '5_0.txt'), new Date('2026-12-20'), new Date('2026-12-20'))
  eq((await t.progressFiles(dir, 0)).map((f) => f.user), ['5', '268435456'], 'usuarios con su etiqueta, del último al primero')
  eq((await t.progressFiles(dir, 1)).map((f) => f.user), ['268435456'], 'otra etiqueta')
  eq(await t.progressFiles(join(root, 'no-existe')), [], 'sin carpeta')
}

/* ------------------------------ juntarlo ------------------------------ */

{
  t.clearTrophyCaches()
  const install = join(root, 'instalado')
  const progress = join(install, 'Build', 'RunHybrid', '_trophy')
  const app0 = join(install, 'Build', 'RunHybrid', 'app0', 'sce_sys', 'trophy2', 'trophy00.ucp')
  mkdirSync(progress, { recursive: true })
  const lists = [app0, join(install, 'Build', 'ZarSource', 'sce_sys', 'trophy2', 'trophy00.ucp')]

  // Sin lista y sin nada conseguido.
  let v = await t.readTrophies({ lists, progress, missing: 'Prepara el juego.' })
  eq([v.kind, v.total, v.unlocked, v.items.length, v.notice, v.profile], ['trophies', 0, 0, 0, 'Prepara el juego.', undefined], 'sin lista: el motivo')

  // Lo conseguido, sin lista: cuántos llevas.
  writeFileSync(join(progress, '268435456_0.txt'), `1 ${tick('2026-12-20T18:00:00Z')}\n3 ${tick('2026-12-21T19:30:00Z')}\n`)
  writeFileSync(join(progress, '268435456_0.stats.txt'), '7 99\n18446744073709551615 2\n')
  v = await t.readTrophies({ lists, progress })
  eq([v.total, v.unlocked, v.profile], [0, 2, '268435456'], 'sin lista: lo que llevas')
  check(/sce_sys\/trophy2\/trophy00\.ucp/.test(v.notice), 'sin lista: el texto de siempre', v.notice)

  // Con la lista en ZarSource (preparado con un .zar o una imagen).
  mkdirSync(join(lists[1], '..'), { recursive: true })
  writeFileSync(lists[1], goodUcp)
  v = await t.readTrophies({ lists, progress, source: 'Trofeos de AstroHybrid' })
  eq([v.source, v.kind, v.total, v.unlocked, v.notice], ['Trofeos de AstroHybrid', 'trophies', 5, 2, undefined], 'con lista: totales')
  const byId = Object.fromEntries(v.items.map((i) => [i.id, i]))
  eq(byId['1'], { id: '1', name: 'El de oro', description: 'El de oro: es-ES', unlocked: true, unlockedAt: '2026-12-20T18:00:00.000Z', grade: 'gold', icon: `data:image/png;base64,${png(1).toString('base64')}` }, 'conseguido: fecha, grado e icono')
  eq([byId['2'].name, byId['2'].description, byId['2'].icon, byId['2'].unlocked], [t.HIDDEN_NAME, t.HIDDEN_DETAIL, undefined, false], 'oculto sin conseguir: ni nombre ni icono')
  eq([byId['3'].unlocked, byId['3'].progress, byId['3'].total], [true, 10, 10], 'progresivo conseguido: completo')
  eq([byId['4'].progress, byId['4'].total, byId['4'].name], [undefined, undefined, t.HIDDEN_NAME], 'progresivo oculto: sin progreso')
  eq([byId['0'].unlocked, byId['0'].grade, byId['0'].progress], [false, 'platinum', undefined], 'platino sin conseguir')
  eq(v.items.map((i) => i.id), ['0', '1', '2', '3', '4'], 'en el orden del juego')

  // El progresivo sin conseguir y el oculto ya conseguido.
  writeFileSync(join(progress, '268435456_0.txt'), `1 ${tick('2026-12-20T18:00:00Z')}\r\n2 0\r\n`)
  writeFileSync(join(progress, '268435456_0.stats.txt'), '7 4\n18446744073709551615 2\n')
  v = await t.readTrophies({ lists, progress, icons: false })
  const b = Object.fromEntries(v.items.map((i) => [i.id, i]))
  eq([b['3'].unlocked, b['3'].progress, b['3'].total], [false, 4, 10], 'progresivo: lo que llevas')
  eq([b['2'].name, b['2'].unlocked, b['2'].unlockedAt], ['Secreto', true, undefined], 'oculto conseguido (tick 0): su nombre, sin fecha')
  eq(b['1'].icon, undefined, 'sin iconos si no se piden')
  writeFileSync(join(progress, '268435456_0.stats.txt'), '7 400\n')
  eq((await t.readTrophies({ lists, progress })).items[3].progress, 10, 'progresivo: no pasa del objetivo')

  // app0 manda sobre ZarSource (es lo que ve el juego), y un cambio en el fichero se vuelve a leer.
  mkdirSync(join(app0, '..'), { recursive: true })
  const other = ucp({ ...listFiles, 'tropmeta_es-ES.json': meta('es-ES', ['Todo', 'Oro de app0']) })
  writeFileSync(app0, other)
  eq((await t.readTrophies({ lists, progress })).items[1].name, 'Oro de app0', 'app0 primero')
  const changed = ucp({ ...listFiles, 'tropmeta_es-ES.json': meta('es-ES', ['Todo', 'Oro cambiado']) })
  writeFileSync(app0, changed)
  utimesSync(app0, new Date('2026-12-26'), new Date('2026-12-26'))
  eq((await t.readTrophies({ lists, progress })).items[1].name, 'Oro cambiado', 'lista cambiada: se vuelve a leer')

  // Varios usuarios: el de siempre, el pedido o el último.
  writeFileSync(join(progress, '5_0.txt'), `0 ${tick('2026-12-25T00:00:00Z')}\n`)
  // Más nuevo que el otro, que es de ahora mismo.
  const later = new Date(Date.now() + 60_000)
  utimesSync(join(progress, '5_0.txt'), later, later)
  v = await t.readTrophies({ lists, progress })
  eq([v.profile, v.profiles], ['268435456', ['5', '268435456']], 'varios usuarios: el de siempre')
  v = await t.readTrophies({ lists, progress, user: '5' })
  eq([v.profile, v.unlocked, v.items[0].unlocked], ['5', 1, true], 'el usuario pedido')
  rmSync(join(progress, '268435456_0.txt'))
  eq((await t.readTrophies({ lists, progress })).profile, '5', 'sin el de siempre: el último')

  // Un fichero de lo conseguido roto: error con el motivo, sin inventarse nada.
  writeFileSync(join(progress, '5_0.txt'), '0 1\nroto\n')
  await throwsAsync(() => t.readTrophies({ lists, progress }), /no se pueden leer ahora mismo \(5_0\.txt: la línea 2/, 'progreso roto')
  writeFileSync(join(progress, '5_0.txt'), `0 ${tick('2026-12-25T00:00:00Z')}\n`)
  writeFileSync(join(progress, '5_0.stats.txt'), 'x')
  await throwsAsync(() => t.readTrophies({ lists, progress }), /\(5_0\.stats\.txt: la línea 1/, 'estadísticas rotas')
  rmSync(join(progress, '5_0.stats.txt'))

  // La lista rota: lo que llevas y el motivo.
  writeFileSync(app0, ucp(listFiles, { version: 9 }))
  utimesSync(app0, new Date('2026-12-27'), new Date('2026-12-27'))
  v = await t.readTrophies({ lists, progress })
  eq([v.total, v.unlocked], [0, 1], 'lista rota: lo que llevas')
  check(/no se puede leer: es de una versión/.test(v.notice), 'lista rota: el motivo', v.notice)

  // Resumen.
  writeFileSync(app0, goodUcp)
  utimesSync(app0, new Date('2026-12-28'), new Date('2026-12-28'))
  const counts = async (opts) => (await t.allTrophies(opts)).map((v) => [v.profile, v.unlocked, v.total, v.items.some((a) => a.icon)])
  eq((await counts({ lists, progress }))[0].slice(1), [1, 5, false], 'para la biblioteca: el de siempre primero, sin iconos')
  writeFileSync(join(progress, '77_0.txt'), `0 ${tick('2026-12-25T00:00:00Z')}\n1 ${tick('2026-12-26T00:00:00Z')}\n`)
  writeFileSync(join(progress, '88_0.txt'), 'esto no se entiende\n')
  utimesSync(join(progress, '88_0.txt'), new Date('2020-01-01'), new Date('2020-01-01'))
  const users = await counts({ lists, progress })
  eq([users.length, users.find((u) => u[0] === '77')], [2, ['77', 2, 5, false]], 'para la biblioteca: los de cada usuario, y uno roto no estropea los demás')
  rmSync(join(progress, '77_0.txt'))
  rmSync(join(progress, '88_0.txt'))

  // Preparado con un .pkg: la lista sale de sus metadatos; si no la trae, el motivo.
  rmSync(join(install, 'Build'), { recursive: true, force: true })
  mkdirSync(progress, { recursive: true })
  writeFileSync(join(progress, '268435456_0.txt'), `0 ${tick('2026-12-25T00:00:00Z')}\n`)
  const game = file('EP9000-PPSA21567_00-0000000000000000-A0118-V0118.pkg', pkg([{ id: 0x1800, name: 'trophy2/trophy00.ucp', data: goodUcp }]))
  const withGame = [...lists, join(game, 'sce_sys', 'trophy2', 'trophy00.ucp')]
  eq((await counts({ lists: withGame, progress })).map((u) => u.slice(1, 3)), [[1, 5]], '.pkg: la lista de sus metadatos')
  const gameNo = file('sin.pkg', pkg([{ id: 0x2000, name: 'param.json', data: Buffer.from('{}') }]))
  v = await t.readTrophies({ lists: [...lists, join(gameNo, 'sce_sys', 'trophy2', 'trophy00.ucp')], progress })
  check(/no trae la lista de trofeos/.test(v.notice) && v.unlocked === 1, '.pkg sin lista: el motivo', v.notice)
}

rmSync(root, { recursive: true, force: true })
console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
