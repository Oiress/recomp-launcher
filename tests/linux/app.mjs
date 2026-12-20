// La versión para Linux de punta a punta, con el AppImage de verdad (RL_APPIMAGE). Solo en Linux, con pantalla
// (xvfb-run). Lo lanza .github/workflows/linux.yml; a mano:
//   RL_APPIMAGE=release/RecompLauncher-<versión>-linux-x86_64.AppImage xvfb-run -a node --import ./tests/ts-resolve.mjs tests/linux/app.mjs
//
// Todo va en una carpeta de prueba, con su propio HOME (y sus carpetas XDG): el perfil (nube apagada), la biblioteca,
// un Steam falso con dos Proton falsos, los accesos directos (RL_SHORTCUT_DIR) y la entrada del inicio de sesión.
// Los juegos salen de un Gitea falso en 127.0.0.1:
//   - nativo: un .tar.gz con un juego de Linux (juego.c), su preparación (.sh) y su recomplauncher.json;
//   - envuelto: un zip con un solo .tar.gz dentro, como Zelda 64; sin manifiesto, con `linux.saves`;
//   - appimage: un AppImage suelto, con dos versiones;
//   - proton: solo para Windows, así que va con Proton.
// Solo cierra los procesos que arranca ella.
import { execFileSync, spawn } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { alive, check, connect, has, homeEnv, readText, REPO, require, screenShot, shot, sleep, startApp, stop, summary, toastText, until, visibleWindows, waitToast, writeProfile, zipNames } from './comun.mjs'

if (process.platform !== 'linux') {
  console.log('Esta prueba es solo para Linux.')
  process.exit(0)
}
const SOURCE = process.env.RL_APPIMAGE
if (!SOURCE || !existsSync(SOURCE)) {
  console.log('Falta RL_APPIMAGE: la ruta del AppImage del launcher.')
  process.exit(2)
}
const { desktopFileName, parseDesktopExec } = await import(new URL('../../src/main/shortcutcore.ts', import.meta.url).href)
const yazl = require('yazl')

const T = process.env.RL_PRUEBA_DIR || mkdtempSync(join(tmpdir(), 'rl-linux-'))
const SHOTS = process.env.RL_CAPTURAS || join(T, 'capturas')
const HOME = join(T, 'home')
const PROFILE = join(T, 'perfil')
const LIB = join(T, 'biblioteca')
const LINKS = join(T, 'accesos')
const COPY = join(T, 'copia falsa.bin')
const APPS = join(T, 'Mis Aplicaciones')
const APPIMAGE = join(APPS, 'RecompLauncher.AppImage')
const PORT = 9333
for (const d of [HOME, PROFILE, LIB, LINKS, APPS, SHOTS]) mkdirSync(d, { recursive: true })
copyFileSync(SOURCE, APPIMAGE)
chmodSync(APPIMAGE, 0o755)
writeFileSync(COPY, 'copia falsa del jugador\n')

const env = { ...homeEnv(HOME), RL_SHORTCUT_DIR: LINKS, RL_TEST_DIR: T, JUEGO_SEGUNDOS: '2' }
const XDG_DATA = env.XDG_DATA_HOME
const XDG_CONFIG = env.XDG_CONFIG_HOME
const ours = [] // los procesos que arranca la prueba

/* ------------------------------ el juego de Linux ------------------------------ */

const BUILD = join(T, 'compilado')
mkdirSync(BUILD, { recursive: true })
const ELF = join(BUILD, 'juego')
execFileSync('cc', ['-O2', '-o', ELF, join(REPO, 'tests', 'linux', 'juego.c')], { stdio: 'inherit' })

/* ------------------------------ Steam y Proton falsos ------------------------------ */

const STEAM = join(XDG_DATA, 'Steam')
const PROTON9 = join(STEAM, 'steamapps', 'common', 'Proton 9.0')
const GE = join(STEAM, 'compatibilitytools.d', 'GE-Proton10-4')
const PROTON_LOG = join(T, 'proton.log')
const PROTON_SCRIPT = String.raw`#!/bin/sh
# Proton falso: apunta cómo lo llaman y hace del programa de Windows. Con printf: el echo de dash
# entiende las barras de las rutas de Windows (\r, \b…) como caracteres de control.
{
  printf 'proton=%s\n' "$0"
  printf 'args=%s\n' "$*"
  printf 'STEAM_COMPAT_DATA_PATH=%s\n' "$STEAM_COMPAT_DATA_PATH"
  printf 'STEAM_COMPAT_CLIENT_INSTALL_PATH=%s\n' "$STEAM_COMPAT_CLIENT_INSTALL_PATH"
  printf 'SteamAppId=%s SteamGameId=%s\n' "$SteamAppId" "$SteamGameId"
} >> "$RL_TEST_DIR/proton.log"
[ "$1" = waitforexitandrun ] || exit 9
shift
prog=$1; shift
if [ "$prog" = cmd ]; then shift; prog=$1; shift; fi
linux=$(printf '%s' "$prog" | sed -e 's/^[Zz]://' -e 's#\\#/#g')
dir=$(dirname "$linux")
case "$(basename "$linux")" in
  prepara.exe)
    echo 'progress 0.40 Compilando con Proton'
    printf '%s\n' "$@" > "$dir/args-preparar.txt"
    sleep 1
    echo listo > "$dir/preparado.txt"
    echo 'progress 1 Hecho'
    ;;
  juego.exe)
    printf 'abierto %s\n' "$*" >> "$dir/marcador.txt"
    save="$STEAM_COMPAT_DATA_PATH/pfx/drive_c/users/steamuser/AppData/Roaming/JuegoProton"
    mkdir -p "$save"
    date +%s%N > "$save/save.dat"
    sleep 2
    ;;
  *) exit 8 ;;
esac
`
for (const d of [PROTON9, GE]) {
  mkdirSync(d, { recursive: true })
  writeFileSync(join(d, 'proton'), PROTON_SCRIPT)
  chmodSync(join(d, 'proton'), 0o755)
}
// Un «Proton» sin su script no cuenta.
mkdirSync(join(STEAM, 'steamapps', 'common', 'Proton EasyAntiCheat Runtime'), { recursive: true })
writeFileSync(join(STEAM, 'steamapps', 'libraryfolders.vdf'), `"libraryfolders"\n{\n\t"0"\n\t{\n\t\t"path"\t\t"${STEAM}"\n\t}\n}\n`)

/* ------------------------------ los ficheros de las releases ------------------------------ */

function zipOf(files) {
  return new Promise((resolve) => {
    const z = new yazl.ZipFile()
    for (const [name, data, mode] of files) z.addBuffer(Buffer.isBuffer(data) ? data : Buffer.from(data), name, mode ? { mode } : {})
    const bufs = []
    z.outputStream.on('data', (b) => bufs.push(b)).on('end', () => resolve(Buffer.concat(bufs)))
    z.end()
  })
}
/** Un .tar.gz hecho con el tar del sistema: `files` es [ruta, contenido, modo]. */
function tarOf(name, files) {
  const dir = mkdtempSync(join(T, 'tar-'))
  for (const [path, data, mode] of files) {
    mkdirSync(join(dir, path, '..'), { recursive: true })
    writeFileSync(join(dir, path), data)
    chmodSync(join(dir, path), mode ?? 0o644)
  }
  const out = join(T, name)
  const tops = [...new Set(files.map(([p]) => p.split('/')[0]))]
  execFileSync('tar', ['-C', dir, '-czf', out, ...tops])
  rmSync(dir, { recursive: true, force: true })
  return readFileSync(out)
}
const elf = readFileSync(ELF)
const winZip = await zipOf([['Juego/Juego.exe', 'MZ falso']])
const manifestNativo = {
  format: 1,
  name: 'Nativo de prueba',
  inputs: [{ id: 'game', label: 'Tu copia', formats: [{ type: 'file', extensions: ['bin'] }] }],
  prepare: { program: ['prepara.cmd', 'prepara.sh'], args: ['{input:game}'], done: ['{install}/preparado.txt'] },
  start: { program: ['Nativo.exe', 'nativo'] },
  saves: ['{local}/nativo']
}
const PREPARA_SH = `#!/bin/sh
echo 'progress 0.10 Leyendo la copia'
sleep 1
echo 'progress 0.60 Compilando'
cp "$1" "$(dirname "$0")/copia-usada.bin"
echo listo > "$(dirname "$0")/preparado.txt"
echo 'progress 1 Hecho'
`
const nativoTar = tarOf('Nativo-1.0.0-linux-x86_64.tar.gz', [
  ['Nativo-1.0.0/nativo', elf, 0o755],
  ['Nativo-1.0.0/prepara.sh', PREPARA_SH, 0o644],
  ['Nativo-1.0.0/recomplauncher.json', JSON.stringify(manifestNativo, null, 2)]
])
// Como los zip de GitHub Actions de Zelda 64: dentro, un solo .tar.gz con el juego.
const envueltoTar = tarOf('Envuelto.tar.gz', [
  ['Envuelto', elf, 0o755],
  ['assets/datos.txt', 'datos del juego'],
  ['base.txt', 'config']
])
const envueltoZip = await zipOf([['Envuelto.tar.gz', envueltoTar]])
const manifestProton = {
  format: 1,
  name: 'Proton de prueba',
  inputs: [{ id: 'game', label: 'Tu copia', formats: [{ type: 'file', extensions: ['bin'] }] }],
  prepare: { program: ['prepara.exe'], args: ['--copia={input:game}'], done: ['{install}/preparado.txt'] },
  start: { program: ['juego.exe'] },
  saves: ['{config}/JuegoProton']
}
const protonZip = await zipOf([
  ['Proton-1.0.0/juego.exe', 'MZ juego falso'],
  ['Proton-1.0.0/prepara.exe', 'MZ preparación falsa'],
  ['Proton-1.0.0/recomplauncher.json', JSON.stringify(manifestProton, null, 2)]
])

const RELEASES = {
  nativo: [{ tag: 'v1.0.0', assets: { 'Nativo-1.0.0-windows-x64.zip': winZip, 'Nativo-1.0.0-linux-x86_64.tar.gz': nativoTar } }],
  envuelto: [{ tag: 'v1.0.0', assets: { 'Envuelto-v1.0.0-Windows.zip': winZip, 'Envuelto-v1.0.0-Linux-X64.zip': envueltoZip } }],
  appimage: [
    { tag: 'v1.1.0', assets: { 'Juego-1.1.0-windows-x64.zip': winZip, 'Juego-1.1.0-x86_64.AppImage': elf } },
    { tag: 'v1.0.0', assets: { 'Juego-1.0.0-windows-x64.zip': winZip, 'Juego-1.0.0-x86_64.AppImage': elf } }
  ],
  proton: [{ tag: 'v1.0.0', assets: { 'Proton-1.0.0-windows-x64.zip': protonZip } }]
}

/* ------------------------------ Gitea falso ------------------------------ */

const requests = []
let nextId = 1
const ids = new Map()
const idOf = (k) => {
  if (!ids.has(k)) ids.set(k, nextId++)
  return ids.get(k)
}
const server = createServer((req, res) => {
  requests.push({ url: req.url, auth: req.headers.authorization ?? null })
  const origin = `http://127.0.0.1:${server.address().port}`
  const u = new URL(req.url, origin)
  const json = (code, v) => {
    res.writeHead(code, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(v))
  }
  const rel = (game, r, i) => ({
    id: idOf(`${game}@${r.tag}`),
    tag_name: r.tag,
    name: r.tag,
    body: `Versión ${r.tag} de prueba.`,
    draft: false,
    prerelease: false,
    created_at: new Date(Date.UTC(2026, 11, 10 - i)).toISOString(),
    published_at: new Date(Date.UTC(2026, 11, 10 - i)).toISOString(),
    html_url: `${origin}/prueba/${game}/releases/tag/${r.tag}`,
    assets: Object.entries(r.assets).map(([name, data]) => ({
      id: idOf(`${game}@${r.tag}/${name}`),
      name,
      size: data.length,
      browser_download_url: `${origin}/prueba/${game}/releases/download/${r.tag}/${name}`
    }))
  })
  const m = /^\/api\/v1\/repos\/prueba\/([\w-]+)(\/.*)?$/.exec(u.pathname)
  if (m && RELEASES[m[1]]) {
    const game = m[1]
    const rest = m[2] ?? ''
    if (rest === '') return json(200, { full_name: `prueba/${game}`, description: `Juego falso: ${game}`, html_url: `${origin}/prueba/${game}`, stars_count: 0, owner: { avatar_url: '' }, archived: false, default_branch: 'main' })
    if (rest === '/releases') return json(200, RELEASES[game].map((r, i) => rel(game, r, i)))
    const t = /^\/releases\/tags\/(.+)$/.exec(rest)
    if (t) {
      const i = RELEASES[game].findIndex((r) => r.tag === decodeURIComponent(t[1]))
      return i < 0 ? json(404, { message: 'no' }) : json(200, rel(game, RELEASES[game][i], i))
    }
    return json(404, { message: 'no' })
  }
  const d = /^\/prueba\/([\w-]+)\/releases\/download\/([^/]+)\/(.+)$/.exec(u.pathname)
  const data = d && RELEASES[d[1]]?.find((r) => r.tag === decodeURIComponent(d[2]))?.assets[decodeURIComponent(d[3])]
  if (data) {
    res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': data.length })
    return res.end(data)
  }
  res.writeHead(404)
  res.end()
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const HOST = `127.0.0.1:${server.address().port}`

/* ------------------------------ el perfil ------------------------------ */

writeProfile(PROFILE, { libraryDir: LIB, checkLauncherUpdates: false, closeToTray: true })
const addedAt = '2026-12-18T00:00:00Z'
const entry = (id, name, extra = {}) => ({ id, name, repo: `prueba/${id}`, host: HOST, console: 'otras', source: 'user', addedAt, ...extra })
writeFileSync(
  join(PROFILE, 'user-catalog.json'),
  JSON.stringify({
    recomps: [
      entry('nativo', 'Nativo de prueba'),
      entry('envuelto', 'Envuelto de prueba', {
        art: { icon: join(REPO, 'build', 'icon.png') },
        saves: ['{local}/Envuelto'],
        linux: { saves: [{ index: 0, spec: '{local}/Envuelto', path: '{config}/Envuelto', kind: 'dir' }], note: 'Nota de Linux de prueba.' }
      }),
      entry('appimage', 'AppImage de prueba', { saves: ['{local}/Juego'] }),
      entry('proton', 'Proton de prueba')
    ],
    hidden: []
  })
)

/* ------------------------------ ayudas ------------------------------ */

const lib = (...p) => join(LIB, ...p)
const isExec = (f) => existsSync(f) && (statSync(f).mode & 0o111) !== 0
const marker = (id) => JSON.parse(readText(lib(id, '.recomp-launcher.json')) || '{}')
const marks = (dir) => readText(join(dir, 'marcador.txt')).trim().split('\n').filter(Boolean)
const backups = (id) => {
  const d = join(PROFILE, 'backups', id)
  return existsSync(d) ? readdirSync(d).filter((n) => n.endsWith('.zip')).sort() : []
}
const newest = (id) => backups(id).pop() ?? ''
const protonLog = () => readText(PROTON_LOG)

function launch(extra = []) {
  const child = startApp(APPIMAGE, { profile: PROFILE, port: PORT, env, extra })
  ours.push(child)
  return child
}
/** Abre lo que dice la línea Exec de un .desktop, como el escritorio (con el mismo entorno de prueba). */
function runExec(file) {
  const exec = parseDesktopExec(readText(file))
  const child = spawn(exec[0], exec.slice(1), { env, stdio: 'ignore' })
  ours.push(child)
  return child
}
const gone = (child, ms = 20000) => until(() => child.exitCode !== null || child.signalCode !== null, ms)

/** Juega y espera a que el juego se cierre y se haga la copia de sus partidas. */
async function playAndBackup(app, id, markDir, label) {
  const before = newest(id)
  const n = marks(markDir).length
  await app.call('rl:play', id, {})
  check(await until(() => marks(markDir).length > n, 30000), `${label}: el juego se abre`)
  check(await until(() => newest(id) && newest(id) !== before, 60000), `${label}: al cerrarse, se hace la copia de sus partidas`, newest(id))
  return newest(id)
}

/* ------------------------------ la prueba ------------------------------ */

let app
let child
try {
  console.log(`\n— Arrancar (${APPIMAGE}) —`)
  console.log(`   aislamiento de Chromium: ${readText('/proc/sys/kernel/apparmor_restrict_unprivileged_userns').trim() === '1' ? 'AppArmor no deja (AppRun añade --no-sandbox)' : 'permitido'}`)
  child = launch()
  try {
    app = await connect(PORT)
  } catch (err) {
    console.log(child.output.slice(-40).join('\n'))
    throw err
  }
  const st = await app.call('rl:getState')
  check(st.platform?.os === 'linux', 'sabe que está en Linux', st.platform?.os)
  check(JSON.stringify(st.platform?.protons?.map((p) => p.name)) === JSON.stringify(['Proton 9.0', 'GE-Proton10-4']), 'encuentra los dos Proton, el de Valve primero', JSON.stringify(st.platform?.protons?.map((p) => p.name)))
  check(st.platform?.proton?.name === 'Proton 9.0', 'y elige el de Valve', st.platform?.proton?.name)
  check(st.startup?.available === true && st.startup?.on === false, 'el inicio de sesión está disponible y apagado')
  await shot(app.page, SHOTS, '01-biblioteca')

  console.log('\n— Instalar —')
  await app.call('rl:install', 'nativo')
  check(isExec(lib('nativo', 'nativo')), 'nativo: el juego de Linux, sin la carpeta del .tar.gz y ejecutable')
  check(existsSync(lib('nativo', 'prepara.sh')) && existsSync(lib('nativo', 'recomplauncher.json')), 'nativo: con su preparación y su manifiesto')
  check(!existsSync(lib('nativo', 'Juego')) && !readdirSync(lib('nativo')).some((n) => /\.zip$|\.exe$/i.test(n)), 'nativo: nada de la versión de Windows')
  check(marker('nativo').variant === 'native', 'nativo: el marcador dice «native»', JSON.stringify(marker('nativo')))

  await app.call('rl:install', 'envuelto')
  check(isExec(lib('envuelto', 'Envuelto')), 'envuelto: saca el juego del .tar.gz que va dentro del zip')
  check(existsSync(lib('envuelto', 'assets', 'datos.txt')), 'envuelto: con sus carpetas')
  check(!existsSync(lib('envuelto', 'Envuelto.tar.gz')), 'envuelto: sin el .tar.gz')

  await app.call('rl:installVersion', 'appimage', 'v1.0.0')
  check(isExec(lib('appimage', 'Juego-1.0.0-x86_64.AppImage')), 'appimage: el AppImage, tal cual y ejecutable')
  check(marker('appimage').tag === 'v1.0.0', 'appimage: la versión pedida', marker('appimage').tag)

  await app.call('rl:install', 'proton')
  check(existsSync(lib('proton', 'juego.exe')) && existsSync(lib('proton', 'prepara.exe')), 'proton: la versión de Windows')
  check(marker('proton').variant === 'proton', 'proton: el marcador dice «proton»', JSON.stringify(marker('proton')))
  const st2 = await app.call('rl:getState')
  const game = (id) => st2.games.find((g) => g.entry.id === id)
  check(['nativo', 'envuelto', 'appimage'].every((id) => game(id)?.installed?.variant === 'native') && game('proton')?.installed?.variant === 'proton', 'el estado lleva la variante de cada uno')
  check(requests.length > 0 && requests.every((r) => r.auth === null), 'ninguna petición al Gitea lleva credenciales', `${requests.length} peticiones`)

  console.log('\n— Preparar —')
  let r = await app.call('rl:prepare', 'nativo', { game: COPY })
  check(r?.ok, 'nativo: termina bien', JSON.stringify(r).slice(0, 300))
  check(existsSync(lib('nativo', 'preparado.txt')), 'nativo: el .sh hace lo suyo (aunque no sea ejecutable)')
  check(readText(lib('nativo', 'copia-usada.bin')).startsWith('copia falsa'), 'nativo: le llega la ruta de la copia, con su espacio')

  r = await app.call('rl:prepare', 'proton', { game: COPY })
  check(r?.ok, 'proton: termina bien', JSON.stringify(r).slice(0, 300))
  check(existsSync(lib('proton', 'preparado.txt')), 'proton: el programa de Windows prepara el juego')
  const guestCopy = `Z:${COPY.replace(/\//g, '\\')}`
  check(readText(lib('proton', 'args-preparar.txt')).trim() === `--copia=${guestCopy}`, 'proton: la copia le llega como ruta de Windows (Z:)', readText(lib('proton', 'args-preparar.txt')).trim())
  const log1 = protonLog()
  check(log1.includes(`proton=${join(PROTON9, 'proton')}`), 'proton: con el Proton elegido')
  check(log1.includes(`args=waitforexitandrun Z:${lib('proton', 'prepara.exe').replace(/\//g, '\\')} --copia=`), 'proton: con waitforexitandrun y el programa como lo ve Windows')
  const compat = join(XDG_DATA, 'recomp-launcher', 'proton', 'proton')
  check(log1.includes(`STEAM_COMPAT_DATA_PATH=${compat}`), 'proton: con el prefijo del juego, fuera de la biblioteca', compat)
  check(log1.includes(`STEAM_COMPAT_CLIENT_INSTALL_PATH=${STEAM}`), 'proton: con la carpeta de Steam')
  check(log1.includes('SteamAppId=0 SteamGameId=0'), 'proton: sin el id de otro juego de Steam')

  console.log('\n— Jugar y copiar las partidas —')
  let z = await playAndBackup(app, 'nativo', lib('nativo'), 'nativo')
  check(readText(join(XDG_DATA, 'nativo', 'partida.sav')).trim() === '1', 'nativo: guarda en ~/.local/share ({local} en Linux)')
  check((await zipNames(join(PROFILE, 'backups', 'nativo', z))).some((n) => /^e0\/partida\.sav$/.test(n)), 'nativo: la copia lleva la partida en e0/, como en el PC')

  z = await playAndBackup(app, 'envuelto', lib('envuelto'), 'envuelto')
  const envSave = join(XDG_CONFIG, 'Envuelto', 'partida.sav')
  check(readText(envSave).trim() === '1', 'envuelto: guarda en ~/.config (donde dice linux.saves)')
  const envNames = await zipNames(join(PROFILE, 'backups', 'envuelto', z))
  check(envNames.some((n) => /^e0\/partida\.sav$/.test(n)), 'envuelto: la copia la lleva en e0/, la entrada del PC', envNames.join(', '))
  // Una partida más, y luego se vuelve a la copia de antes: tiene que quedar la de antes, en su sitio de Linux.
  await playAndBackup(app, 'envuelto', lib('envuelto'), 'envuelto (otra vez)')
  check(readText(envSave).trim() === '2', 'envuelto: la segunda partida')
  const list = await app.call('rl:listBackups', 'envuelto')
  const first = list.find((b) => b.file.endsWith(z) || b.name === z) ?? list[list.length - 1]
  rmSync(join(XDG_CONFIG, 'Envuelto'), { recursive: true, force: true })
  await app.call('rl:restoreBackup', 'envuelto', first.file)
  check(readText(envSave).trim() === '1', 'envuelto: restaurar la pone en ~/.config, con lo de entonces', readText(envSave).trim())

  await playAndBackup(app, 'appimage', lib('appimage'), 'appimage')
  await app.call('rl:install', 'appimage')
  check(isExec(lib('appimage', 'Juego-1.1.0-x86_64.AppImage')), 'appimage: al actualizar, el AppImage nuevo')
  check(!existsSync(lib('appimage', 'Juego-1.0.0-x86_64.AppImage')), 'appimage: y sin el viejo')
  check(existsSync(lib('appimage', 'marcador.txt')), 'appimage: lo demás de la carpeta se queda')

  z = await playAndBackup(app, 'proton', lib('proton'), 'proton')
  const protonSave = join(compat, 'pfx', 'drive_c', 'users', 'steamuser', 'AppData', 'Roaming', 'JuegoProton', 'save.dat')
  check(existsSync(protonSave), 'proton: guarda dentro de su prefijo')
  check((await zipNames(join(PROFILE, 'backups', 'proton', z))).some((n) => /^e0\/save\.dat$/.test(n)), 'proton: la copia la lleva en e0/ ({config} es el AppData\\Roaming del prefijo)')
  check(protonLog().includes(`args=waitforexitandrun Z:${lib('proton', 'juego.exe').replace(/\//g, '\\')}`), 'proton: el juego se abre con Proton')

  await app.call('rl:saveSettings', { proton: { dir: GE } })
  const st3 = await app.call('rl:getState')
  check(st3.platform?.proton?.name === 'GE-Proton10-4', 'en Ajustes se elige otro Proton', st3.platform?.proton?.name)
  await playAndBackup(app, 'proton', lib('proton'), 'proton con GE-Proton')
  check(protonLog().trim().split('\n').filter((l) => l.startsWith('proton=')).pop() === `proton=${join(GE, 'proton')}`, 'y el juego se abre con ese')

  console.log('\n— La interfaz —')
  const sheetText = async (name) => {
    try {
      await app.page.click('.dock [aria-label="Biblioteca"]').catch(() => undefined)
      await app.page.click(`[aria-label="${name}"]`, { timeout: 10000 })
      await app.page.click('[aria-label="Detalles"]', { timeout: 10000 })
      await app.page.locator('.sheet__tabs button', { hasText: 'Gestionar' }).click({ timeout: 10000 })
      await sleep(800)
      return await app.page.locator('.sheet').innerText()
    } catch (err) {
      return `(no se pudo abrir: ${err.message.split('\n')[0]})`
    }
  }
  let txt = await sheetText('Nativo de prueba')
  check(txt.includes('Para Linux'), 'la ficha del nativo dice «Para Linux»', txt.slice(0, 120))
  check(txt.includes('En el menú de aplicaciones'), 'y ofrece el acceso directo en el menú de aplicaciones')
  await shot(app.page, SHOTS, '02-ficha-nativo')
  await app.page.click('[aria-label="Cerrar"]').catch(() => undefined)
  txt = await sheetText('Proton de prueba')
  check(txt.includes('De Windows, con Proton'), 'la del de Windows dice «De Windows, con Proton»')
  await shot(app.page, SHOTS, '03-ficha-proton')
  await app.page.click('[aria-label="Cerrar"]').catch(() => undefined)
  txt = await sheetText('Envuelto de prueba')
  check(txt.includes('Nota de Linux de prueba.'), 'la ficha enseña la nota de Linux del catálogo')
  await app.page.click('[aria-label="Cerrar"]').catch(() => undefined)
  try {
    await app.page.click('.dock [aria-label="Ajustes"]', { timeout: 10000 })
    await sleep(800)
    const s = await app.page.locator('main, .view, body').first().innerText()
    check(s.includes('Proton para los juegos de Windows'), 'Ajustes tiene el apartado de Proton')
    check(!(await app.page.locator('.dock [aria-label="Android"]').count()), 'sin el apartado de jugar en Android (Sunshine es de Windows)')
    await shot(app.page, SHOTS, '04-ajustes')
    await app.page.locator('text=Proton para los juegos de Windows').scrollIntoViewIfNeeded().catch(() => undefined)
    await shot(app.page, SHOTS, '05-ajustes-proton')
    await app.page.click('.dock [aria-label="Biblioteca"]').catch(() => undefined)
  } catch (err) {
    check(false, 'Ajustes se abre', err.message.split('\n')[0])
  }

  console.log('\n— Accesos directos —')
  const desk = await app.call('rl:createShortcut', 'nativo', 'desktop')
  const deskFile = join(LINKS, 'Escritorio', desktopFileName('Nativo de prueba'))
  check(desk?.path === deskFile && !desk.replaced, 'en el escritorio, con el nombre del juego', desk?.path)
  const text = readText(deskFile)
  const exec = parseDesktopExec(text)
  check(exec[0] === APPIMAGE, 'abre el AppImage, aunque su carpeta tenga espacios', exec[0])
  check(exec.includes(`--user-data-dir=${PROFILE}`) && exec[exec.length - 1] === '--rl-play=nativo', 'con el perfil y --rl-play', JSON.stringify(exec.slice(1)))
  check(/^X-RecompLauncher-Game=nativo$/m.test(text), 'lleva la marca del juego')
  const icon = /^Icon=(.+)$/m.exec(text)?.[1]
  check(icon === join(PROFILE, 'icons', 'recomp-launcher.png') && readFileSync(icon).subarray(1, 4).toString() === 'PNG', 'sin carátula, con el icono del launcher (en el perfil, no dentro del AppImage)', icon)
  const withArt = await app.call('rl:createShortcut', 'envuelto', 'desktop')
  const artIcon = /^Icon=(.+)$/m.exec(readText(withArt?.path ?? ''))?.[1] ?? ''
  check(/\/icons\/envuelto-[0-9a-f]{10}\.png$/.test(artIcon) && existsSync(artIcon), 'con carátula, con su icono en PNG', artIcon)
  check(isExec(deskFile), 'y se puede abrir con doble clic (ejecutable)')
  const again = await app.call('rl:createShortcut', 'nativo', 'desktop')
  check(again?.path === deskFile && again.replaced, 'hacerlo otra vez lo pone al día, sin otro')
  const menu = await app.call('rl:createShortcut', 'nativo', 'start')
  check(menu?.path === join(LINKS, 'Menu Inicio', 'recomp-launcher-nativo.desktop'), 'en el menú de aplicaciones', menu?.path)

  const n0 = marks(lib('nativo')).length
  const b0 = newest('nativo')
  const second = runExec(deskFile)
  check(await gone(second), 'con el launcher abierto, el acceso directo se lo pasa y sale')
  check(await until(() => marks(lib('nativo')).length > n0, 30000), 'y el launcher abre el juego')
  check(await until(() => newest('nativo') !== b0, 60000), 'y copia sus partidas al cerrarlo')

  console.log('\n— Inicio de sesión —')
  await app.call('rl:setOpenAtLogin', true)
  const autostart = join(XDG_CONFIG, 'autostart')
  const auto = existsSync(autostart) ? readdirSync(autostart).filter((n) => n.endsWith('.desktop')) : []
  check(auto.length === 1, 'deja un .desktop en ~/.config/autostart', auto.join(', '))
  const autoFile = join(autostart, auto[0] ?? 'nada.desktop')
  const autoExec = parseDesktopExec(readText(autoFile))
  check(autoExec[0] === APPIMAGE && autoExec.includes('--rl-startup') && autoExec.includes(`--user-data-dir=${PROFILE}`), 'que abre este AppImage con --rl-startup', JSON.stringify(autoExec))
  check(/^Icon=.+recomp-launcher\.png$/m.test(readText(autoFile)), 'con el icono del launcher')
  check((await app.call('rl:getState')).startup?.on === true, 'y sale activado')
  await app.call('rl:setOpenAtLogin', false)
  check(!existsSync(autoFile), 'al apagarlo, lo quita')
  check((await app.call('rl:getState')).startup?.on === false, 'y sale apagado')

  console.log('\n— Seguir en segundo plano —')
  const pid = child.pid
  const wins = visibleWindows()
  if (wins === null) console.log('   (sin xdotool: me salto la X)')
  else {
    check(wins.length >= 1, 'la ventana se ve', JSON.stringify(wins))
    screenShot(SHOTS, '06-pantalla')
    const geo = execFileSync('xdotool', ['getwindowgeometry', '--shell', wins[0]], { encoding: 'utf8' })
    const g = Object.fromEntries(geo.trim().split('\n').map((l) => l.split('=')))
    // La X de la ventana: arriba a la derecha (la dibuja Electron, titleBarOverlay).
    execFileSync('xdotool', ['mousemove', String(Number(g.X) + Number(g.WIDTH) - 20), String(Number(g.Y) + 20), 'click', '1'])
    check(await until(() => !visibleWindows().length, 10000), 'la X la esconde')
    check(alive(pid), 'y el launcher sigue abierto')
    screenShot(SHOTS, '07-escondida')
    const n1 = marks(lib('nativo')).length
    const b1 = newest('nativo')
    const third = runExec(deskFile)
    check(await gone(third), 'el acceso directo, con la ventana escondida, se lo pasa')
    check(await until(() => visibleWindows().length > 0, 15000), 'y la ventana vuelve')
    check(await until(() => marks(lib('nativo')).length > n1, 30000), 'y abre el juego')
    check(await until(() => newest('nativo') !== b1, 60000), 'y copia sus partidas al cerrarlo')
  }

  check(app.errors.length === 0, 'sin errores en la interfaz', app.errors.join(' | '))
  await app.call('rl:quit').catch(() => undefined)
  await app.browser.close().catch(() => undefined)
  check(await gone(child), '«Salir» lo cierra del todo')

  console.log('\n— Con el launcher cerrado —')
  const n2 = marks(lib('nativo')).length
  const b2 = newest('nativo')
  const fourth = runExec(deskFile)
  check(await until(() => marks(lib('nativo')).length > n2, 60000), 'el acceso directo abre el launcher y el juego')
  check(await until(() => newest('nativo') !== b2, 60000), 'y copia sus partidas al cerrarlo')
  check(alive(fourth.pid), 'el launcher se queda abierto')
  await stop(fourth)
  check(fourth.exitCode !== null || fourth.signalCode !== null, 'y se cierra con SIGTERM')

  if (visibleWindows() !== null) {
    await app?.browser?.close().catch(() => undefined)
    // Con «Seguir en segundo plano», --rl-startup arranca sin ventana.
    await (async () => {
      const c = startApp(APPIMAGE, { profile: PROFILE, env, extra: ['--rl-startup'] })
      ours.push(c)
      await sleep(12000)
      check(alive(c.pid), '--rl-startup arranca')
      check(visibleWindows().length === 0, 'y sin ventana')
      await stop(c)
    })()
  }
} catch (err) {
  check(false, 'la prueba sigue sin errores', err.stack ?? String(err))
  if (child?.output) console.log(child.output.slice(-40).join('\n'))
} finally {
  await app?.browser?.close().catch(() => undefined)
  for (const c of ours) await stop(c)
  server.close()
  screenShot(SHOTS, '99-final')
}
process.exit(summary() ? 1 : 0)
