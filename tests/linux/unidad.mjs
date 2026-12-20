// Pruebas sin Electron de lo de Linux. Valen en Windows y en Linux:
//   node --import ./tests/ts-resolve.mjs tests/linux/unidad.mjs
// - src/main/platformcore.ts: carpetas XDG y del prefijo de Proton, qué fichero de la release se baja, los Proton
//   instalados (en un Steam de mentira) y su orden, la orden de Proton, /proc y el entorno de los juegos;
// - src/main/shortcutcore.ts: los .desktop de los accesos directos y del inicio de sesión;
// - src/main/updatecore.ts: qué fichero de una release del launcher es el de cada sistema, y su instalador de Linux;
// - el runtime de los AppImage (platformcore.ts), los enlaces simbólicos de los zip (archive.ts; descomprimir uno de
//   verdad, solo en Linux) y lo que el catálogo dice para Linux sobre el manifiesto del juego (manifestmerge.ts).
import { createWriteStream, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const core = await import(new URL('../../src/main/platformcore.ts', import.meta.url).href)
const c = await import(new URL('../../src/main/shortcutcore.ts', import.meta.url).href)
const u = await import(new URL('../../src/main/updatecore.ts', import.meta.url).href)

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

/* ------------------------------ platformcore ------------------------------ */

// --- XDG
eq(core.xdgDirs({}, '/home/deck'), { config: '/home/deck/.config', data: '/home/deck/.local/share', cache: '/home/deck/.cache' }, 'xdg por defecto')
eq(core.xdgDirs({ XDG_CONFIG_HOME: '/cfg/', XDG_DATA_HOME: 'relativa' }, '/home/deck').config, '/cfg', 'XDG_CONFIG_HOME absoluta, sin barra final')
eq(core.xdgDirs({ XDG_DATA_HOME: 'relativa' }, '/home/deck').data, '/home/deck/.local/share', 'XDG_DATA_HOME relativa no cuenta')

// --- prefijo y rutas de Windows
const pd = core.prefixDirs('/home/deck/Games/.proton/zelda')
eq(pd.roaming, '/home/deck/Games/.proton/zelda/pfx/drive_c/users/steamuser/AppData/Roaming', 'AppData\\Roaming del prefijo')
eq(pd.local, '/home/deck/Games/.proton/zelda/pfx/drive_c/users/steamuser/AppData/Local', 'AppData\\Local del prefijo')
eq(core.guestPath('/home/deck/Games/Recomps/x/game.exe'), 'Z:\\home\\deck\\Games\\Recomps\\x\\game.exe', 'ruta vista desde Windows')
eq(core.guestPath('--fullscreen'), '--fullscreen', 'un argumento que no es ruta se queda igual')

// --- el fichero de Linux de cada juego del catálogo (nombres reales de sus releases)
const releases = {
  recompia: ['Recompia-0.25.6-linux-aarch64.tar.gz', 'Recompia-0.25.6-linux-x86_64.tar.gz', 'Recompia-0.25.6-windows-x64.zip', 'Recompia-0.25.6-macos-arm64.dmg'],
  totk: ['TotK-Setup-0.5.3-x86_64-pgo.AppImage', 'TotK-Setup-0.5.3-windows-x64.zip'],
  mkw: ['mkw-recomp-0.1.26-aarch64.AppImage', 'mkw-recomp-0.1.26-x86_64-noavx2.AppImage', 'mkw-recomp-0.1.26-x86_64.AppImage', 'mkw-recomp-0.1.26-windows.zip'],
  zelda64: ['Zelda64Recompiled-v1.2.2-Linux-ARM64.zip', 'Zelda64Recompiled-v1.2.2-Linux-Flatpak-X64.zip', 'Zelda64Recompiled-v1.2.2-Linux-X64.zip', 'Zelda64Recompiled-v1.2.2-Windows.zip'],
  unleashed: ['UnleashedRecomp-Flatpak.zip', 'UnleashedRecomp-Windows.zip'],
  banjo: ['BanjoRecompiled-v1.0.2-Linux-ARM64.tar.gz', 'BanjoRecompiled-v1.0.2-Linux-Flatpak-X64.zip', 'BanjoRecompiled-v1.0.2-Linux-X64.tar.gz', 'BanjoRecompiled-v1.0.2-Windows.zip'],
  snap64: ['Snap64Recomp-1.1.9-linux-arm64.tar.gz', 'Snap64Recomp-1.1.9-linux-x86_64.flatpak', 'Snap64Recomp-1.1.9-linux-x86_64.tar.gz'],
  soh: ['SoH-Dewey-Charlie.appimage', 'SoH-Dewey-Charlie-Win64.zip', 'SoH-Dewey-Charlie-Mac.zip'],
  sonic12: ['v4-linux.zip', 'v4-windows.zip'],
  pokeza: ['ZA-Recomp-v0.1.31-linux-x86_64.AppImage', 'ZA-Recomp-v0.1.31-linux-x86_64.zip', 'zarecomp_0.1.31_amd64.deb'],
  egg: ['EggOfTime-v1.8.0-linux-x64.tar.gz', 'EggOfTime-v1.8.0-x86_64.AppImage', 'EggOfTime-v1.8.0-x86_64.AppImage.zsync'],
  letsgo: ['LetsGoRecomp-v0.7.8-windows-x64.zip'],
  skate3: ['Skate3Recomp-Linux.zip', 'Skate3Recomp-Windows.zip', 'source.tar.gz'],
  sm64: ['sm64coopdx_Linux.zip', 'sm64coopdx_Windows_OpenGL.zip'],
  wwhd: ['WindWakerHD-v0.6.2-linux-aarch64.AppImage', 'WindWakerHD-v0.6.2-linux-aarch64.zip', 'WindWakerHD-v0.6.2-linux-x86_64.AppImage', 'WindWakerHD-v0.6.2-linux-x86_64.zip'],
  triaevum: ['TriAevum-v0.8.0-beta.2-Linux-x86_64.AppImage', 'TriAevum-v0.8.0-beta.2-Linux-x86_64.flatpak', 'TriAevum-v0.8.0-beta.2-Windows-x64.zip'],
  eidos: ['eidos-linux-x86_64.AppImage', 'eidos-standalone-0.2.9-linux-x86_64.AppImage', 'eidos-setup-windows.exe']
}
const pick = (k, pattern, arch) => core.pickLinuxAsset(releases[k].map((name) => ({ name })), pattern, arch)?.name
eq(pick('recompia'), 'Recompia-0.25.6-linux-x86_64.tar.gz', 'Recompia: el .tar.gz x86_64, no el de ARM')
eq(pick('totk'), 'TotK-Setup-0.5.3-x86_64-pgo.AppImage', 'TotK: su AppImage')
eq(pick('mkw'), 'mkw-recomp-0.1.26-x86_64.AppImage', 'MKW: el normal, no el noavx2 ni el de ARM')
eq(pick('zelda64'), 'Zelda64Recompiled-v1.2.2-Linux-X64.zip', 'Zelda64: el zip X64, no el Flatpak ni el de ARM')
eq(pick('unleashed'), undefined, 'Unleashed: solo Flatpak → ninguno (irá con Proton)')
eq(pick('banjo'), 'BanjoRecompiled-v1.0.2-Linux-X64.tar.gz', 'Banjo: el .tar.gz X64')
eq(pick('snap64'), 'Snap64Recomp-1.1.9-linux-x86_64.tar.gz', 'Snap64: el .tar.gz, no el .flatpak')
eq(pick('soh'), 'SoH-Dewey-Charlie.appimage', 'SoH: su AppImage aunque no diga linux')
eq(pick('sonic12'), 'v4-linux.zip', 'Sonic 1 y 2: v4-linux.zip')
eq(pick('pokeza'), 'ZA-Recomp-v0.1.31-linux-x86_64.zip', 'ZA: el archivo antes que el AppImage, nunca el .deb')
eq(pick('egg'), 'EggOfTime-v1.8.0-linux-x64.tar.gz', 'Egg of Time: el .tar.gz, nunca el .zsync')
eq(pick('letsgo'), undefined, "Let's Go: solo Windows → ninguno")
eq(pick('skate3'), 'Skate3Recomp-Linux.zip', 'Skate 3: el zip de Linux, no el código fuente')
eq(pick('sm64'), 'sm64coopdx_Linux.zip', 'sm64coopdx: el zip de Linux')
eq(pick('wwhd'), 'WindWakerHD-v0.6.2-linux-x86_64.zip', 'Wind Waker HD: el zip x86_64')
eq(pick('triaevum'), 'TriAevum-v0.8.0-beta.2-Linux-x86_64.AppImage', 'TriAevum: el AppImage, no el .flatpak')
eq(pick('eidos', '^eidos-standalone-.*linux-x86_64\\.AppImage$'), 'eidos-standalone-0.2.9-linux-x86_64.AppImage', 'la expresión del catálogo va antes')
eq(pick('eidos', '(mal'), 'eidos-linux-x86_64.AppImage', 'una expresión mal escrita no rompe nada')
eq(pick('recompia', undefined, 'arm64'), 'Recompia-0.25.6-linux-aarch64.tar.gz', 'en un equipo ARM, el de ARM')
eq(core.pickLinuxAsset([{ name: 'Recompia-linux-x86_64.tar.gz', state: 'starter' }]), undefined, 'un fichero que aún se está subiendo no vale')
eq(['a.AppImage', 'a-linux.tar.zst', 'a-linux.zip', 'a-linux.7z', 'a.exe'].map(core.linuxAssetKind), ['appimage', 'tar', 'zip', '7z', undefined], 'qué es cada fichero')

// Los nombres reales de todas las releases del índice público: ninguno de otro sistema sale como de Linux.
try {
  const res = await fetch('https://raw.githubusercontent.com/Oiress/recomp-launcher/releases-index/releases.json')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const idx = await res.json()
  const wrong = []
  for (const repo of Object.values(idx.repos)) for (const r of repo.releases) {
    const p = core.pickLinuxAsset(r.assets)
    if (p && /(windows|win64|\.exe$|macos|android|flatpak|\.deb$)/i.test(p.name)) wrong.push(p.name)
  }
  check(!wrong.length, 'en el índice de verdad, nunca elige un fichero de otro sistema', wrong.slice(0, 5).join(', '))
} catch (e) {
  console.log('(sin el índice público: me salto esa prueba)', e.message)
}

// --- libraryfolders.vdf
const vdf = `"libraryfolders"
{
	"0"
	{
		"path"		"/home/deck/.local/share/Steam"
		"label"		""
		"apps" { "1493710" "123" }
	}
	"1"
	{
		"path"		"/run/media/mmcblk0p1"
	}
}`
eq(core.parseLibraryFolders(vdf), ['/home/deck/.local/share/Steam', '/run/media/mmcblk0p1'], 'bibliotecas de libraryfolders.vdf')

// --- Proton instalados, en un Steam de mentira
const home = mkdtempSync(join(tmpdir(), 'rl-proton-'))
const steam = join(home, '.local', 'share', 'Steam')
const sd = join(home, 'sd')
const mk = (dir, proton = true) => {
  mkdirSync(dir, { recursive: true })
  if (proton) writeFileSync(join(dir, 'proton'), '#!/usr/bin/env python3\n')
}
mkdirSync(join(steam, 'steamapps'), { recursive: true })
writeFileSync(join(steam, 'steamapps', 'libraryfolders.vdf'), `"libraryfolders" { "0" { "path" "${steam.replace(/\\/g, '\\\\')}" } "1" { "path" "${sd.replace(/\\/g, '\\\\')}" } }`)
mk(join(steam, 'steamapps', 'common', 'Proton 8.0'))
mk(join(steam, 'steamapps', 'common', 'Proton - Experimental'))
mk(join(steam, 'steamapps', 'common', 'Proton EasyAntiCheat Runtime'), false)
mk(join(steam, 'steamapps', 'common', 'Half-Life'), false)
mk(join(sd, 'steamapps', 'common', 'Proton 9.0 (Beta)'))
mk(join(steam, 'compatibilitytools.d', 'GE-Proton9-20'))
mk(join(steam, 'compatibilitytools.d', 'GE-Proton10-4'))
mk(join(steam, 'compatibilitytools.d', 'vacia'), false)
const extra = join(home, 'otros')
mk(join(extra, 'GE-Proton8-1'))
const protons = await core.findProtons(home, [extra], [join(home, 'no-existe')])
eq(protons.map((p) => p.name), ['Proton 9.0 (Beta)', 'Proton 8.0', 'GE-Proton10-4', 'GE-Proton9-20', 'GE-Proton8-1', 'Proton - Experimental'], 'Proton encontrados y en orden')
eq(protons.map((p) => p.kind), ['valve', 'valve', 'ge', 'ge', 'ge', 'experimental'], 'de qué tipo es cada uno')
check(protons.every((p) => p.steamRoot === steam), 'todos llevan la carpeta de Steam', protons.map((p) => p.steamRoot).join(' | '))
eq((await core.findProtons(join(home, 'sin-steam'))).length, 0, 'sin Steam ni nada: ninguno')
rmSync(home, { recursive: true, force: true })

// --- la orden de Proton
const pr = { name: 'GE-Proton10-4', dir: '/home/deck/.local/share/Steam/compatibilitytools.d/GE-Proton10-4', kind: 'ge', steamRoot: '/home/deck/.local/share/Steam' }
const cmd = core.protonCommand({ proton: pr, compatData: '/home/deck/Games/Recomps/.proton/letsgo', program: '/home/deck/Games/Recomps/letsgo/LetsGo.exe', args: ['--fullscreen', 'Z:\\home\\deck\\rom.nsp'] })
check(cmd.command.replace(/\\/g, '/').endsWith('/GE-Proton10-4/proton'), 'abre el script proton de esa carpeta', cmd.command)
eq(cmd.args, ['waitforexitandrun', 'Z:\\home\\deck\\Games\\Recomps\\letsgo\\LetsGo.exe', '--fullscreen', 'Z:\\home\\deck\\rom.nsp'], 'con waitforexitandrun, el programa como lo ve Windows y sus argumentos')
eq(cmd.env.STEAM_COMPAT_DATA_PATH, '/home/deck/Games/Recomps/.proton/letsgo', 'con el prefijo del juego')
eq(cmd.env.STEAM_COMPAT_CLIENT_INSTALL_PATH, '/home/deck/.local/share/Steam', 'con la carpeta de Steam')
eq(cmd.env.SteamAppId, '0', 'sin id de otro juego de Steam')
const bat = core.protonCommand({ proton: pr, compatData: '/c', program: '/g/prepare.cmd', args: ['a'] })
eq(bat.args, ['waitforexitandrun', 'cmd', '/c', 'Z:\\g\\prepare.cmd', 'a'], 'un .cmd va por cmd /c')

// --- /proc
eq(core.parseProcStat('4242 (Recomp (game) x) S 4200 4242 4242 0 -1 4194304 1000 0 0 0 250 30 0 0 20 0 3 0 987654 1234 56 18446744073709551615'), { pid: 4242, comm: 'Recomp (game) x', state: 'S', ppid: 4200, utime: 250, stime: 30, starttime: 987654 }, 'stat con espacios y paréntesis en el nombre')
eq(core.parseProcStat('basura'), undefined, 'un stat roto no vale')
eq(core.parseEnviron('A=1\0APPIMAGE=/g/x.AppImage\0B=c=d\0'), { A: '1', APPIMAGE: '/g/x.AppImage', B: 'c=d' }, 'environ')
check(core.belongsToGame({ exe: '/g/zelda/Zelda64Recompiled' }, '/g/zelda'), 'su programa está en la carpeta')
check(!core.belongsToGame({ exe: '/g/zelda2/x' }, '/g/zelda'), 'una carpeta que empieza igual no cuenta')
check(core.belongsToGame({ exe: '/tmp/.mount_abc/usr/bin/game', env: { APPIMAGE: '/g/totk/TotK.AppImage' } }, '/g/totk'), 'sale de un AppImage de la carpeta')
check(core.belongsToGame({ exe: '/steam/proton/files/bin/wine64-preloader', env: { WINEPREFIX: '/g/.proton/letsgo/pfx' } }, '/g/letsgo', '/g/.proton/letsgo'), 'corre en el prefijo del juego')
check(!core.belongsToGame({ exe: '/steam/proton/files/bin/wine64-preloader', env: { WINEPREFIX: '/g/.proton/otro/pfx' } }, '/g/letsgo', '/g/.proton/letsgo'), 'el prefijo de otro juego no cuenta')

// --- el entorno de un juego, sin lo que puso el AppImage del launcher
{
  const m = '/tmp/.mount_RecompXy12'
  const env = {
    HOME: '/home/deck',
    APPIMAGE: '/home/deck/Apps/RecompLauncher.AppImage',
    APPDIR: m + '/',
    ARGV0: './RecompLauncher.AppImage',
    OWD: '/home/deck',
    PATH: `${m}:${m}/usr/sbin:/usr/local/bin:/usr/bin`,
    LD_LIBRARY_PATH: `${m}/usr/lib:`,
    GSETTINGS_SCHEMA_DIR: `${m}/usr/share/glib-2.0/schemas:/usr/share/glib-2.0/schemas`,
    QT_PLUGIN_PATH: `${m}2/plugins`,
    LD_PRELOAD: '/home/deck/.steam/ubuntu12_64/gameoverlayrenderer.so',
    APPIMAGE_EXTRACT_AND_RUN: '1'
  }
  const before = JSON.stringify(env)
  const out = core.withoutAppImageEnv(env)
  eq(['APPIMAGE', 'APPDIR', 'ARGV0', 'OWD'].filter((k) => k in out), [], 'sin APPIMAGE, APPDIR, ARGV0 ni OWD')
  eq(out.PATH, '/usr/local/bin:/usr/bin', 'PATH, sin las carpetas del AppImage')
  check(!('LD_LIBRARY_PATH' in out), 'LD_LIBRARY_PATH: si solo tenía lo del AppImage, se quita', out.LD_LIBRARY_PATH)
  eq(out.GSETTINGS_SCHEMA_DIR, '/usr/share/glib-2.0/schemas', 'se queda lo que había antes')
  eq(out.QT_PLUGIN_PATH, `${m}2/plugins`, 'una carpeta que solo empieza igual no es del AppImage')
  eq([out.HOME, out.LD_PRELOAD, out.APPIMAGE_EXTRACT_AND_RUN], [env.HOME, env.LD_PRELOAD, '1'], 'lo demás, tal cual (también el overlay de Steam)')
  eq(JSON.stringify(env), before, 'no cambia el entorno que recibe')
  const plain = { PATH: '/usr/bin::/bin', APPIMAGE: '/x/otro.AppImage' }
  eq(core.withoutAppImageEnv(plain), { PATH: '/usr/bin::/bin' }, 'sin APPDIR, las listas no se tocan')
}


/* ------------------------- shortcutcore: .desktop ------------------------- */

eq(c.desktopExecArg('/home/deck/Apps/RecompLauncher.AppImage'), '/home/deck/Apps/RecompLauncher.AppImage', 'ruta sin espacios, tal cual')
eq(c.desktopExecArg('--rl-play=zelda64recomp'), '--rl-play=zelda64recomp', 'argumento simple')
eq(c.desktopExecArg('/home/deck/Mis Juegos/RL.AppImage'), '"/home/deck/Mis Juegos/RL.AppImage"', 'con espacios, entre comillas')
eq(c.desktopExecArg('a"b$c`d'), '"a\\\\"b\\\\$c\\\\`d"', 'comillas, $ y ` escapados (y la barra, doble)')
eq(c.desktopExecArg('100%'), '"100%%"', '% doble')
eq(c.desktopExecArg('C\\x'), '"C\\\\\\\\x"', 'una barra de verdad son cuatro')
const exec = ['/home/deck/Mis Juegos/RL.AppImage', '--user-data-dir=/home/deck/.config/rl prueba', '--rl-play=soh', 'a"b$c`d\\e%f']
const text = c.desktopEntryText({ name: 'Ship of Harkinian', comment: 'Abre Ship of Harkinian\ncon Recomp Launcher', exec, icon: '/home/deck/.config/Recomp Launcher/icons/soh-abc.png', gameId: 'soh' })
eq(c.parseDesktopExec(text), exec, 'ida y vuelta de la línea Exec')
eq(/^Comment=Abre Ship of Harkinian con Recomp Launcher$/m.test(text), true, 'sin saltos de línea en el comentario')
eq(/^X-RecompLauncher-Game=soh$/m.test(text), true, 'lleva la clave del juego')
eq(text.startsWith('[Desktop Entry]\nType=Application\n'), true, 'cabecera')
eq(c.desktopFileName('Zelda: Majora\'s Mask / 2 Ship'), 'Zelda: Majora\'s Mask 2 Ship.desktop', 'sin «/»')
eq(c.desktopFileName('...'), 'Juego.desktop', 'nombre vacío')
eq(c.startupName({ exe: '/x', userDataDir: '/tmp/rl-prueba' }), 'Recomp Launcher (rl-prueba)', 'perfil de prueba en Linux')
eq(c.startupName({ exe: 'C:\\x.exe', userDataDir: 'C:\\Temp\\rl-prueba' }), 'Recomp Launcher (rl-prueba)', 'perfil de prueba en Windows')
eq(c.startupName({ exe: '/x' }), 'Recomp Launcher', 'el de siempre')

/* ----------------------- updatecore: el del launcher ---------------------- */

const A = (name) => ({ id: name.length, name, size: 1, browser_download_url: 'https://x/' + name, state: 'uploaded' })
const rel = [A('RecompLauncher-0.6.0-win-x64.zip'), A('RecompLauncher-0.6.0-android.apk'), A('RecompLauncher-0.6.0-linux-x86_64.AppImage'), A('RecompLauncher-0.6.0-linux-arm64.AppImage')]
eq(u.pickLauncherAsset(rel, 'win32', 'x64')?.name, 'RecompLauncher-0.6.0-win-x64.zip', 'Windows: el zip')
eq(u.pickLauncherAsset(rel, 'linux', 'x64')?.name, 'RecompLauncher-0.6.0-linux-x86_64.AppImage', 'Linux x64: su AppImage')
eq(u.pickLauncherAsset(rel, 'linux', 'arm64')?.name, 'RecompLauncher-0.6.0-linux-arm64.AppImage', 'Linux arm64: el de arm64')
eq(u.pickLauncherAsset(rel.slice(0, 2), 'linux', 'x64'), undefined, 'una release sin AppImage: nada para Linux')
eq(u.pickLauncherAsset(rel.slice(2), 'win32', 'x64'), undefined, 'sin zip: nada para Windows')
eq(typeof u.LINUX_APPLY_SCRIPT === 'string' && u.LINUX_APPLY_SCRIPT.startsWith('#!/bin/sh\n'), true, 'el instalador de Linux es un script de sh')
eq(/\$\{/.test(u.LINUX_APPLY_SCRIPT.replace(/\$\{[A-Z_]+:-?[^}]*\}/g, '')), false, 'el script no lleva ${…} sin resolver')

/* ------------------------- AppImage, zip y manifiesto ------------------------- */

// --- el runtime de un AppImage: dónde acaba su ELF, y si es el de siempre (libfuse.so.2) o el nuevo
{
  const h64 = Buffer.alloc(64)
  h64.write('\x7fELF', 0, 'latin1')
  h64[4] = 2
  h64[5] = 1
  h64.writeBigUInt64LE(1000n, 0x28)
  h64.writeUInt16LE(64, 0x3a)
  h64.writeUInt16LE(10, 0x3c)
  eq(core.elfEnd(h64), 1640, 'ELF de 64 bits: acaba con su tabla de secciones')
  const be = Buffer.from(h64)
  be[5] = 2
  be.writeBigUInt64BE(1000n, 0x28)
  be.writeUInt16BE(64, 0x3a)
  be.writeUInt16BE(10, 0x3c)
  eq(core.elfEnd(be), 1640, 'ELF de 64 bits, big-endian')
  const h32 = Buffer.alloc(64)
  h32.write('\x7fELF', 0, 'latin1')
  h32[4] = 1
  h32[5] = 1
  h32.writeUInt32LE(500, 0x20)
  h32.writeUInt16LE(40, 0x2e)
  h32.writeUInt16LE(5, 0x30)
  eq(core.elfEnd(h32), 700, 'ELF de 32 bits')
  eq(core.elfEnd(Buffer.from('#!/bin/sh\necho hola\n'.padEnd(64))), undefined, 'un script no es un ELF')
  eq(core.elfEnd(h64.subarray(0, 40)), undefined, 'una cabecera cortada')
  eq(core.appImageRuntimeKind(Buffer.concat([h64, Buffer.from('\0dlopen\0libfuse.so.2\0')])), 'fuse2', 'el runtime de siempre nombra libfuse.so.2')
  eq(core.appImageRuntimeKind(Buffer.concat([h64, Buffer.from('\0fusermount3\0')])), 'static', 'el nuevo, no')
}

// --- los enlaces simbólicos de un zip hecho en Linux
{
  const a = await import(new URL('../../src/main/archive.ts', import.meta.url).href)
  const root = mkdtempSync(join(tmpdir(), 'rl-zip-'))
  const game = join(root, 'juego')
  check(a.safeLinkTarget(game, join(game, 'lib', 'x.so'), '../bin/x.so.1'), 'un enlace relativo que se queda dentro vale')
  check(a.safeLinkTarget(game, join(game, 'x.so'), 'x.so.1'), 'uno al lado, también')
  check(!a.safeLinkTarget(game, join(game, 'lib', 'x.so'), '../../fuera'), 'uno que sale de la carpeta, no')
  check(!a.safeLinkTarget(game, join(game, 'x'), '/etc/passwd'), 'uno absoluto, no')
  check(!a.safeLinkTarget(game, join(game, 'x'), ''), 'uno vacío, no')
  if (process.platform !== 'win32') {
    const yazl = (await import('yazl')).default
    const zip = new yazl.ZipFile()
    zip.addBuffer(Buffer.from('ELF de mentira'), 'usr/bin/_internal/real.so.1', { mode: 0o100755 })
    zip.addBuffer(Buffer.from('real.so.1'), 'usr/bin/_internal/real.so', { mode: 0o120777 })
    zip.addBuffer(Buffer.from('../bin/_internal/real.so.1'), 'usr/lib/real.so', { mode: 0o120777 })
    zip.addBuffer(Buffer.from('../../../../etc/passwd'), 'usr/lib/fuera', { mode: 0o120777 })
    zip.addBuffer(Buffer.from('/etc/passwd'), 'absoluto', { mode: 0o120777 })
    zip.end()
    const file = join(root, 'enlaces.zip')
    await new Promise((res, rej) => zip.outputStream.pipe(createWriteStream(file)).on('close', res).on('error', rej))
    await a.extractZip(file, game)
    const isLink = (p) => {
      try {
        return lstatSync(p).isSymbolicLink()
      } catch {
        return false
      }
    }
    const near = join(game, 'usr', 'bin', '_internal', 'real.so')
    const far = join(game, 'usr', 'lib', 'real.so')
    check(isLink(near) && readlinkSync(near) === 'real.so.1', 'zip: el enlace de al lado se rehace')
    check(isLink(far) && readlinkSync(far) === '../bin/_internal/real.so.1', 'zip: el de otra carpeta también')
    check(readFileSync(far, 'utf8') === 'ELF de mentira', 'zip: y se lee a través de él')
    check(!isLink(join(game, 'usr', 'lib', 'fuera')), 'zip: el que sale de la carpeta no se hace')
    check(!isLink(join(game, 'absoluto')), 'zip: el absoluto tampoco')
    check((lstatSync(join(game, 'usr', 'bin', '_internal', 'real.so.1')).mode & 0o777) === 0o755, 'zip: el fichero conserva su permiso')
  }
  rmSync(root, { recursive: true, force: true })
}

// --- lo que el catálogo dice para Linux, también sobre lo que solo trae el manifiesto del juego (gameManifest)
{
  const { mergeManifest } = await import(new URL('../../src/main/manifestmerge.ts', import.meta.url).href)
  const file = { fromFile: true, settings: [{ id: 'backend', label: 'API', choices: [{ label: 'Vulkan' }, { label: 'D3D12' }] }] }
  const catalog = { settings: [{ id: 'fps', label: 'Fotogramas', help: 'del catálogo' }] }
  const linux = {
    settings: [{ id: 'backend', choices: [] }, { id: 'fps', choices: [{ label: '60', set: { fps: '60' } }] }],
    config: [{ format: 'ini', file: '{local}/juego/juego.ini' }]
  }
  const once = mergeManifest(file, mergeManifest(catalog, linux))
  eq(once.settings.find((s) => s.id === 'backend').choices.length, 2, 'sin la segunda pasada, la API gráfica del juego no se esconde')
  const m = mergeManifest(once, linux, { add: false })
  eq(m.settings.find((s) => s.id === 'backend').choices.length, 0, 'con ella, sí')
  const fps = m.settings.find((s) => s.id === 'fps')
  check(fps?.label === 'Fotogramas' && fps.choices.length === 1, 'un ajuste de Linux lleva el nombre que le pone el catálogo', JSON.stringify(fps))
  eq(m.config.length, 1, 'lo que se añadió en la primera pasada no se repite')
  eq(m.settings.length, 2, 'ni los ajustes')
  check(m.fromFile === true, 'sigue contando como el manifiesto del juego')
}

console.log(`${ok} bien, ${bad} mal`)
process.exit(bad ? 1 : 0)
