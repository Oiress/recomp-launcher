// La página web, lo que no depende del navegador:
//   node --import ./tests/ts-resolve.mjs tests/web.mjs
// Los juegos de los dos catálogos juntos, qué se descarga de cada uno en cada sistema (con releases inventadas), los
// filtros y su dirección, los textos, y que los catálogos de verdad dan una web sin páginas repetidas ni enlaces raros.
// No sale a internet.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { browse, EVERYTHING, fromQuery, toQuery } from '../src/site/src/data/browse.ts'
import { androidDownload, pcDownloads, refreshed } from '../src/site/src/data/downloads.ts'
import { buildSite, launcherInfo, mergeGames, pcOf } from '../src/site/src/data/site.ts'
import { brief, count, day, list, size } from '../src/site/src/lib/text.ts'

let n = 0
const test = (name, fn) => {
  fn()
  n++
  console.log('  ✓', name)
}
const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))

/* ------------------------------ releases inventadas ------------------------------ */

let id = 0
const HASH = 'a'.repeat(64)
const asset = (name, extra = {}) => ({ id: ++id, name, size: 1000 + id, browser_download_url: `https://github.com/x/y/releases/download/v/${name}`, digest: `sha256:${HASH}`, ...extra })
const release = (tag, day, names, extra = {}) => ({
  id: ++id,
  tag_name: tag,
  name: tag,
  body: null,
  draft: false,
  prerelease: false,
  created_at: `${day}T10:00:00Z`,
  published_at: `${day}T12:00:00Z`,
  html_url: `https://github.com/x/y/releases/tag/${tag}`,
  assets: names.map((x) => (typeof x === 'string' ? asset(x) : x)),
  ...extra
})
const files = (r) => Object.fromEntries(r.downloads.map((d) => [d.platform, d.file]))

console.log('Descargas de PC')
test('la release más nueva, con la versión de cada sistema', () => {
  const r = pcDownloads(
    [release('v1.1', '2026-02-01', ['Juego-windows-x64.zip', 'Juego-linux-x86_64.AppImage', 'Juego.apk']), release('v1.0', '2026-01-01', ['Juego-windows-x64.zip'])],
    { repo: 'x/y' }
  )
  assert.deepEqual(files(r), { windows: 'Juego-windows-x64.zip', linux: 'Juego-linux-x86_64.AppImage' })
  assert.equal(r.proton, false)
  assert.equal(r.downloads[0].tag, 'v1.1')
  assert.equal(r.downloads[0].sha256, HASH)
  assert.equal(r.downloads[0].date, '2026-02-01T12:00:00Z')
})
test('manda la fecha de publicación, no el orden de la lista', () => {
  const r = pcDownloads([release('v1.0', '2026-01-01', ['a-win64.zip']), release('v2.0', '2026-03-01', ['b-win64.zip'])], { repo: 'x/y' })
  assert.equal(files(r).windows, 'b-win64.zip')
})
test('una preliminar solo cuenta si el catálogo la acepta', () => {
  const list = [release('v2.0-beta', '2026-03-01', ['b-win64.zip'], { prerelease: true }), release('v1.0', '2026-01-01', ['a-win64.zip'])]
  assert.equal(files(pcDownloads(list, { repo: 'x/y' })).windows, 'a-win64.zip')
  assert.equal(files(pcDownloads(list, { repo: 'x/y', prerelease: true })).windows, 'b-win64.zip')
})
test('con releaseTag, las del otro juego del repositorio ni se miran', () => {
  const list = [release('otro-v9', '2026-04-01', ['Otro-win64.zip']), release('juego-v1', '2026-01-01', ['Juego-win64.zip'])]
  assert.equal(files(pcDownloads(list, { repo: 'x/y', releaseTag: '^juego-' })).windows, 'Juego-win64.zip')
})
test('un .exe de instalación, solo si no hay otra cosa', () => {
  assert.equal(files(pcDownloads([release('v2', '2026-02-01', ['Juego-Setup.exe']), release('v1', '2026-01-01', ['Juego-win64.zip'])], { repo: 'x/y' })).windows, 'Juego-win64.zip')
  assert.equal(files(pcDownloads([release('v2', '2026-02-01', ['Juego-Setup.exe'])], { repo: 'x/y' })).windows, 'Juego-Setup.exe')
})
test('sin versión para Linux en la más nueva, Proton (aunque una vieja la trajera)', () => {
  const r = pcDownloads([release('v2', '2026-02-01', ['Juego-win64.zip']), release('v1', '2026-01-01', ['Juego-linux.tar.gz'])], { repo: 'x/y' })
  assert.deepEqual(files(r), { windows: 'Juego-win64.zip' })
  assert.equal(r.proton, true)
})
test('si el catálogo manda Proton, la de Linux no se ofrece; si manda la de Linux, no hay Proton', () => {
  const list = [release('v1', '2026-01-01', ['Juego-win64.zip', 'Juego-linux.tar.gz'])]
  assert.deepEqual([files(pcDownloads(list, { repo: 'x/y', linuxMode: 'proton' })).linux, pcDownloads(list, { repo: 'x/y', linuxMode: 'proton' }).proton], [undefined, true])
  const solo = pcDownloads([release('v1', '2026-01-01', ['Juego-win64.zip'])], { repo: 'x/y', linuxMode: 'native' })
  assert.deepEqual([files(solo).linux, solo.proton], [undefined, false])
})
test('un fichero a medio subir no vale, y sin releases no hay nada', () => {
  assert.deepEqual(files(pcDownloads([release('v1', '2026-01-01', [asset('Juego-win64.zip', { state: 'starter' })])], { repo: 'x/y' })), {})
  assert.deepEqual(pcDownloads([], { repo: 'x/y' }), { downloads: [], proton: false })
})

console.log('Descargas de Android')
test('el APK de 64 bits, o el zip que lo lleva', () => {
  const list = [release('v1', '2026-01-01', ['Juego-x86_64.apk', 'Juego-arm64-v8a.apk', 'Juego-armeabi-v7a.apk'])]
  assert.equal(androidDownload(list, { repo: 'x/y' }).file, 'Juego-arm64-v8a.apk')
  const zip = androidDownload([release('v1', '2026-01-01', ['Juego-Android.zip', 'Juego-Win64.zip'])], { repo: 'x/y', asset: 'Android\\.zip$' })
  assert.deepEqual([zip.file, zip.zip], ['Juego-Android.zip', true])
})
test('sin APK, nada', () => assert.equal(androidDownload([release('v1', '2026-01-01', ['Juego-win64.zip'])], { repo: 'x/y' }), undefined))

console.log('Los dos catálogos, juntos')
const pcGame = (o) => ({ id: 'juego', name: 'Juego', project: 'Proyecto', repo: 'Uno/Juego', console: 'n64', ...o })
const phone = (o) => ({ id: 'juego', name: 'Juego', project: 'Proyecto', repo: 'Dos/Juego', console: 'n64', kind: 'decomp', ...o })
test('se juntan por la partida que comparten, por el repositorio o por el original del port', () => {
  const pc = [pcGame({ id: 'a', repo: 'Uno/A' }), pcGame({ id: 'b', repo: 'Uno/B' }), pcGame({ id: 'c', repo: 'Uno/C' })]
  assert.equal(pcOf(phone({ crossSave: { pc: 'a', entries: [] } }), pc).id, 'a')
  assert.equal(pcOf(phone({ repo: 'uno/b' }), pc).id, 'b')
  assert.equal(pcOf(phone({ upstream: 'Uno/C' }), pc).id, 'c')
  assert.equal(pcOf(phone({ repo: 'Otro/D' }), pc), undefined)
})
test('dos proyectos del mismo juego son dos páginas, con direcciones distintas', () => {
  const g = mergeGames([pcGame()], [phone()])
  assert.deepEqual(g.map((x) => x.id), ['juego', 'juego-android'])
})
test('el aviso de antivirus es de su repositorio: el del PC no marca al port de Android', () => {
  const flag = { repo: 'uno/juego', name: 'Juego', reason: 'x', date: '2026-01-01' }
  const [g] = mergeGames([pcGame()], [phone({ upstream: 'Uno/Juego' })], [flag])
  assert.equal(g.pc.antivirus, flag)
  assert.equal(g.android.antivirus, undefined)
})
test('un enlace que no es https se queda fuera', () => {
  const [g] = mergeGames([pcGame({ links: [{ label: 'Bien', url: 'https://x.y' }, { label: 'Mal', url: 'javascript:alert(1)' }] })], [])
  assert.deepEqual(g.pc.links.map((l) => l.label), ['Bien'])
})

console.log('El launcher')
const launcher = (releases, latestTag) => ({ format: 1, revision: 'r', repos: { 'oiress/recomp-launcher': { repo: 'Oiress/recomp-launcher', latestTag, complete: true, releases } } })
const NEW = ['RecompLauncher-2.0.0-win-x64.zip', 'RecompLauncher-2.0.0-android.apk']
const OLD = ['RecompLauncher-1.0.0-win-x64.zip', 'RecompLauncher-1.0.0-linux-x86_64.AppImage', 'RecompLauncher-1.0.0-android.apk']
test('mientras la nueva no tiene su AppImage, el de Linux es el de la anterior', () => {
  const l = launcherInfo(launcher([release('v2.0.0', '2026-02-01', NEW), release('v1.0.0', '2026-01-01', OLD)], 'v2.0.0'))
  assert.equal(l.version, '2.0.0')
  assert.deepEqual(l.downloads.map((d) => [d.platform, d.tag]), [['windows', 'v2.0.0'], ['linux', 'v1.0.0'], ['android', 'v2.0.0']])
})
test('la última es la que dice GitHub, no la primera de la lista', () => {
  const l = launcherInfo(launcher([release('v2.0.0', '2026-02-01', NEW), release('v1.0.0', '2026-01-01', OLD)], 'v1.0.0'))
  assert.equal(l.version, '1.0.0')
  assert.ok(l.downloads.every((d) => d.tag === 'v1.0.0'))
})
test('sin releases del launcher no se publica una web sin descargas', () => assert.throws(() => launcherInfo(launcher([], undefined))))

console.log('Lo que dice GitHub al abrir la ficha')
{
  const before = (p) => ({ platform: p, file: `vieja-${p}`, url: `https://github.com/x/y/${p}`, tag: 'v1' })
  const game = { downloads: ['windows', 'linux', 'android'].map(before), pc: { source: { repo: 'x/y' } }, android: { source: { repo: 'x/movil' } } }
  test('lo del PC cambia con lo del PC, y lo de Android, con lo suyo', () => {
    const pc = refreshed(game, [release('v2', '2026-05-01', ['Juego-win64.zip', 'Juego-linux-x86_64.tar.gz'])])
    assert.deepEqual(files(pc), { windows: 'Juego-win64.zip', linux: 'Juego-linux-x86_64.tar.gz', android: 'vieja-android' })
    const movil = refreshed(game, undefined, [release('v2', '2026-05-01', ['juego-arm64.apk'])])
    assert.deepEqual(files(movil), { windows: 'vieja-windows', linux: 'vieja-linux', android: 'juego-arm64.apk' })
  })
  test('si la nueva ya no trae la de Linux, no se queda el enlace viejo: con Proton', () => {
    const r = refreshed(game, [release('v2', '2026-05-01', ['Juego-win64.zip'])])
    assert.deepEqual(files(r), { windows: 'Juego-win64.zip', android: 'vieja-android' })
    assert.equal(r.proton, true)
  })
  test('sin respuesta, o sin nada que valga, todo sigue igual', () => {
    assert.deepEqual(refreshed(game).downloads, game.downloads)
    assert.deepEqual(refreshed(game, [], []).downloads, game.downloads)
    assert.deepEqual(refreshed(game, [release('v2', '2026-05-01', ['LEEME.txt'])], [release('v2', '2026-05-01', ['otra.txt'])]).downloads, game.downloads)
  })
}

console.log('La lista de juegos y su dirección')
{
  const card = (id, name, console, updated, platforms = ['windows'], project) => ({ id, name, console, platforms, project, ...(updated ? { updated } : {}) })
  const some = [
    card('z10', 'Zelda 10', 'n64', '2026-01-01T00:00:00Z'),
    card('z2', 'Zelda 2', 'n64', '2026-03-01T00:00:00Z', ['windows', 'android'], 'Ship of Harkinian'),
    card('sin', 'Árbol sin fecha', 'gc', undefined, ['linux']),
    card('poke', 'Pokémon Pokopia', 'switch2', '2026-02-01T00:00:00Z')
  ]
  const ids = (b) => browse(some, { ...EVERYTHING, ...b }).map((g) => g.id)
  test('del más nuevo al más antiguo, y al final los que no se sabe', () => assert.deepEqual(ids({}), ['z2', 'poke', 'z10', 'sin']))
  test('de la A a la Z, sin mirar tildes y con los números en su sitio', () => assert.deepEqual(ids({ order: 'az' }), ['sin', 'poke', 'z2', 'z10']))
  test('buscar: sin tildes ni mayúsculas, en cualquier orden, y también por proyecto o consola', () => {
    assert.deepEqual(ids({ query: ' POKEMON ' }), ['poke'])
    assert.deepEqual(ids({ query: '2 zelda' }), ['z2'])
    assert.deepEqual(ids({ query: 'harkinian' }), ['z2'])
    assert.deepEqual(ids({ query: 'gamecube' }), ['sin'])
    assert.deepEqual(ids({ query: 'nada' }), [])
  })
  test('por consola y por sistema, a la vez que se busca', () => {
    assert.deepEqual(ids({ console: 'n64' }), ['z2', 'z10'])
    assert.deepEqual(ids({ platform: 'android' }), ['z2'])
    assert.deepEqual(ids({ console: 'n64', platform: 'windows', query: '10' }), ['z10'])
  })
  test('la dirección dice lo que se ve, y al abrirla sale lo mismo', () => {
    assert.equal(toQuery(EVERYTHING), '')
    for (const b of [{ console: 'n64', order: 'nuevo', query: '' }, { platform: 'linux', order: 'az', query: 'año & #1 «ñ»' }, { console: 'gc', platform: 'android', order: 'az', query: 'a b' }]) assert.deepEqual(fromQuery(toQuery(b), ['n64', 'gc']), b)
  })
  test('lo que no existe en la dirección se ignora', () => {
    assert.deepEqual(fromQuery('?consola=nada&sistema=amiga&orden=raro&otra=1', ['n64']), EVERYTHING)
    assert.equal(fromQuery(`?q=${'a'.repeat(500)}`, []).query.length, 80)
  })
}

console.log('Los textos')
test('tamaños, días, cuentas y listas', () => {
  assert.deepEqual([500, 5 * 1024, 1.25 * 1024 ** 2, 153.4 * 1024 ** 2, 2.154 * 1024 ** 3].map(size), ['1 KB', '5 KB', '1,3 MB', '153 MB', '2,15 GB'])
  // El día es el de la fecha, sin la hora de quien mira.
  assert.deepEqual(['2026-12-29T23:59:59Z', '2026-09-01T00:00:00Z'].map(day), ['29 dic 2026', '1 sept 2026'])
  assert.deepEqual([count(1, 'juego', 'juegos'), count(45, 'juego', 'juegos'), count(0, 'juego', 'juegos')], ['1 juego', '45 juegos', '0 juegos'])
  assert.deepEqual([list([]), list(['a']), list(['a', 'b']), list(['a', 'b', 'c'])], ['', 'a', 'a y b', 'a, b y c'])
})
test('un resumen no parte frases ni palabras', () => {
  assert.equal(brief('Corta.'), 'Corta.')
  assert.equal(brief(`${'a'.repeat(90)}. ${'b '.repeat(60)}`), `${'a'.repeat(90)}.`)
  const long = brief('palabra '.repeat(60))
  assert.ok(long.length <= 159 && /palabra…$/.test(long), long)
})

console.log('Los catálogos de verdad')
test('una página por juego, con su sitio y sus textos', () => {
  const pc = read('catalog/catalog.json')
  const android = read('catalog/android.json')
  const tag = `v${read('package.json').version}`
  const data = buildSite({ pc, android, index: launcher([release(tag, '2026-02-01', NEW)], tag), generatedAt: '2026-02-01T00:00:00Z' })
  const ids = data.games.map((g) => g.id)
  assert.equal(new Set(ids).size, ids.length, 'ningún id repetido')
  for (const g of data.games) {
    assert.match(g.id, /^[a-z0-9][a-z0-9-]*$/, `${g.id}: vale como dirección`)
    assert.ok(g.name && g.console && g.description, `${g.id}: nombre, consola y descripción`)
    assert.ok(g.pc || g.android, `${g.id}: en algún sistema`)
    assert.ok((g.pc?.requires ?? g.android?.requires)?.length, `${g.id}: dice qué copia necesita`)
  }
  // Las de Android que son un juego del PC no tienen página propia.
  const shared = android.games.filter((a) => a.crossSave).length
  assert.ok(shared > 5 && data.games.filter((g) => g.pc && g.android).length >= shared)
  // Todo repositorio con aviso que esté en los catálogos lo lleva a su ficha.
  const flagged = data.games.filter((g) => g.pc?.antivirus || g.android?.antivirus)
  assert.ok(flagged.length > 0)
  for (const g of flagged) assert.ok((g.pc?.antivirus ?? g.android?.antivirus).reason, `${g.id}: con su motivo`)
})

console.log(`\n${n} pruebas, todo bien`)
