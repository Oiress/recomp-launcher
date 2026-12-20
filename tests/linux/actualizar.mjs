// La actualización del propio launcher en Linux, de punta a punta, sin tocar GitHub. Solo en Linux, con pantalla
// (xvfb-run). Lo lanza .github/workflows/linux.yml; a mano:
//   RL_APPIMAGE=<el de esta versión> RL_APPIMAGE_VIEJA=<uno con la 0.1.0> xvfb-run -a node --import ./tests/ts-resolve.mjs tests/linux/actualizar.mjs
//
// Un servidor en 127.0.0.1 hace de GitHub (RL_UPDATE_FEED): /repos/<repo>/releases/latest y sus ficheros.
// 1. La vieja ve la nueva, la descarga, la instala al reiniciar y se vuelve a abrir ya actualizada.
// 2. Una versión que no arranca (un AppImage que se queda colgado sin avisar): a los 60 s se vuelve a la anterior,
//    que se abre con los mismos argumentos y avisa; luego no se ofrece sola, y «Buscar ahora» sí.
// Todo en una carpeta de prueba, con su propio HOME. Solo cierra los procesos con su perfil.
import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { alive, check, connect, homeEnv, readText, REPO, sha256, shot, sleep, startApp, summary, toastText, until, waitToast, writeProfile } from './comun.mjs'

if (process.platform !== 'linux') {
  console.log('Esta prueba es solo para Linux.')
  process.exit(0)
}
const NEW = process.env.RL_APPIMAGE
const OLD = process.env.RL_APPIMAGE_VIEJA
if (!NEW || !OLD || !existsSync(NEW) || !existsSync(OLD)) {
  console.log('Faltan RL_APPIMAGE (esta versión) y RL_APPIMAGE_VIEJA (una vieja).')
  process.exit(2)
}
const VERSION = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).version
const T = process.env.RL_PRUEBA_DIR || mkdtempSync(join(tmpdir(), 'rl-actualizar-'))
const SHOTS = process.env.RL_CAPTURAS || join(T, 'capturas')
const HOME = join(T, 'home')
const PROFILE = join(T, 'perfil-actualizar')
const APPS = join(T, 'Mis Aplicaciones')
const APPIMAGE = join(APPS, 'RecompLauncher.AppImage')
const PORT = 9334
for (const d of [HOME, APPS, SHOTS]) mkdirSync(d, { recursive: true })
copyFileSync(OLD, APPIMAGE)
chmodSync(APPIMAGE, 0o755)
writeProfile(PROFILE, { libraryDir: join(T, 'biblioteca-actualizar'), checkLauncherUpdates: true, closeToTray: false })

// Un AppImage que no arranca: se queda colgado, sin avisar (como uno al que le falta una dependencia, que se
// queda con el aviso de error de Electron).
const BROKEN = join(T, 'rota.AppImage')
const BROKEN_PID = join(T, 'rota.pid')
writeFileSync(BROKEN, `#!/bin/sh\necho $$ > '${BROKEN_PID}'\nexec sleep 300\n`)
chmodSync(BROKEN, 0o755)

/* ------------------------------ GitHub falso ------------------------------ */

let latest // { version, file }
const served = []
const server = createServer((req, res) => {
  served.push({ url: req.url, auth: req.headers.authorization ?? null })
  const origin = `http://127.0.0.1:${server.address().port}`
  const u = new URL(req.url, origin)
  if (/^\/repos\/[^/]+\/[^/]+\/releases\/latest$/.test(u.pathname)) {
    const name = `RecompLauncher-${latest.version}-linux-x86_64.AppImage`
    const data = readFileSync(latest.file)
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(
      JSON.stringify({
        id: latest.version === VERSION ? 1 : 2,
        tag_name: `v${latest.version}`,
        name: `Recomp Launcher ${latest.version}`,
        body: `Notas de la ${latest.version}.`,
        html_url: `${origin}/releases/v${latest.version}`,
        draft: false,
        prerelease: false,
        published_at: '2026-12-18T00:00:00Z',
        assets: [
          { id: 10, name: `RecompLauncher-${latest.version}-win-x64.zip`, size: 5, state: 'uploaded', digest: `sha256:${'0'.repeat(64)}`, browser_download_url: `${origin}/descargas/zip` },
          { id: latest.version === VERSION ? 11 : 12, name, size: data.length, state: 'uploaded', digest: `sha256:${sha256(latest.file)}`, browser_download_url: `${origin}/descargas/${name}` }
        ]
      })
    )
  }
  const d = /^\/descargas\/(.+\.AppImage)$/.exec(u.pathname)
  if (d && latest && decodeURIComponent(d[1]) === `RecompLauncher-${latest.version}-linux-x86_64.AppImage`) {
    const data = readFileSync(latest.file)
    res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': data.length })
    return res.end(data)
  }
  res.writeHead(404)
  res.end()
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const env = { ...homeEnv(HOME), RL_UPDATE_FEED: `http://127.0.0.1:${server.address().port}` }

/** Los procesos principales del launcher con este perfil (los que abre el instalador no son hijos nuestros). */
function ourPids() {
  const out = []
  for (const p of readdirSync('/proc').filter((n) => /^\d+$/.test(n))) {
    const cmd = readText(`/proc/${p}/cmdline`).split('\0')
    if (cmd.some((a) => a === `--user-data-dir=${PROFILE}`) && !cmd.some((a) => a.startsWith('--type='))) out.push(Number(p))
  }
  return out
}
async function killOurs() {
  for (const p of ourPids()) process.kill(p, 'SIGTERM')
  await until(() => !ourPids().length, 15000)
  for (const p of ourPids()) process.kill(p, 'SIGKILL')
}
const state = (app) => app.call('rl:getState')
const updatesDir = join(PROFILE, 'updates')
const logFile = join(PROFILE, 'logs', 'actualizacion.log')

/** Pide instalar y espera a que se cierre este y vuelva a contestar el de después. */
async function installAndReconnect(app, ms) {
  const before = ourPids()
  await app.call('rl:launcherInstall').catch(() => undefined)
  await app.browser.close().catch(() => undefined)
  check(await until(() => before.every((p) => !alive(p)), 30000), 'el launcher se cierra para instalar')
  return connect(PORT, ms)
}

let app
try {
  /* ---------------------------------------------------------------- */
  console.log(`\n— De la vieja a la ${VERSION} —`)
  latest = { version: VERSION, file: NEW }
  startApp(APPIMAGE, { profile: PROFILE, port: PORT, env })
  app = await connect(PORT)
  const st0 = await state(app)
  check(st0.version === '0.1.0', 'arranca la vieja', st0.version)
  let up = await until(async () => (await state(app)).launcherUpdate, 40000, 1000)
  check(up?.version === VERSION && up.state === 'available', 'la busca sola y la ofrece', JSON.stringify(up))
  check(up?.canInstall === true, 'y la puede instalar ella (es un AppImage)')
  await app.call('rl:launcherDownload')
  up = await until(async () => ((await state(app)).launcherUpdate?.state === 'ready' ? (await state(app)).launcherUpdate : null), 120000, 1000)
  check(up?.state === 'ready', 'la descarga y comprueba su SHA-256', JSON.stringify((await state(app)).launcherUpdate))
  check(served.every((s) => s.auth === null), 'sin credenciales')
  app = await installAndReconnect(app, 120000)
  const st1 = await state(app)
  check(st1.version === VERSION, `se vuelve a abrir, ya con la ${VERSION}`, st1.version)
  check(await waitToast(app.page, `Recomp Launcher se ha actualizado a la ${VERSION}.`), 'y lo dice')
  check(sha256(APPIMAGE) === sha256(NEW), 'el AppImage de la instalación es el nuevo, byte a byte')
  check(await until(() => !existsSync(updatesDir), 15000), 'y borra la carpeta de las actualizaciones')
  check(/ha arrancado la/.test(readText(logFile)), 'lo apunta en actualizacion.log')
  await shot(app.page, SHOTS, 'actualizar-1-nueva')

  /* ---------------------------------------------------------------- */
  console.log('\n— Una versión que no arranca —')
  latest = { version: '99.0.0', file: BROKEN }
  const found = await app.call('rl:launcherCheck')
  check(found?.version === '99.0.0', '«Buscar ahora» la ofrece', JSON.stringify(found))
  await app.call('rl:launcherDownload')
  check(await until(async () => (await state(app)).launcherUpdate?.state === 'ready', 60000, 1000), 'la descarga')
  const t0 = Date.now()
  app = await installAndReconnect(app, 150000)
  const st2 = await state(app)
  check(st2.version === VERSION, `vuelve sola a la ${VERSION}`, `${st2.version}, a los ${Math.round((Date.now() - t0) / 1000)} s`)
  check(await waitToast(app.page, `No se pudo instalar la 99.0.0 (no arrancó). Sigues con la ${VERSION}.`), 'y avisa de que no arrancó')
  check(sha256(APPIMAGE) === sha256(NEW), 'el AppImage es el de antes, byte a byte')
  const brokenPid = Number(readText(BROKEN_PID).trim())
  check(brokenPid && !alive(brokenPid), 'el que no arrancó, cerrado')
  check(JSON.parse(readText(join(PROFILE, 'launcher-update.json')) || '{}').failed?.version === '99.0.0', 'se apunta en launcher-update.json')
  check(/no ha arrancado: no lo dijo en 60 s/.test(readText(logFile)) && /vuelta a la versión anterior/.test(readText(logFile)), 'lo apunta en actualizacion.log')
  await sleep(8000)
  check(!(await state(app)).launcherUpdate, 'al abrir, no la vuelve a ofrecer sola', JSON.stringify((await state(app)).launcherUpdate))
  const manual = await app.call('rl:launcherCheck')
  check(manual?.version === '99.0.0' && manual.failedBefore === true, '«Buscar ahora» sí, avisando de que no arrancó', JSON.stringify(manual))
  await shot(app.page, SHOTS, 'actualizar-2-vuelta-atras')
  check(app.errors.length === 0, 'sin errores en la interfaz', app.errors.join(' | '))
  await app.call('rl:quit').catch(() => undefined)
  check(await until(() => !ourPids().length, 20000), '«Salir» lo cierra')
} catch (err) {
  check(false, 'la prueba sigue sin errores', err.stack ?? String(err))
  try {
    console.log(readText(logFile))
  } catch {
    /* sin registro */
  }
} finally {
  await app?.browser?.close().catch(() => undefined)
  await killOurs()
  const p = Number(readText(BROKEN_PID).trim())
  if (p && alive(p)) process.kill(p, 'SIGKILL')
  server.close()
}
process.exit(summary() ? 1 : 0)
