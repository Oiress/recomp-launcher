import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { basename, dirname, join, parse } from 'node:path'
import { app, shell } from 'electron'
import { indexedLatest, type IndexRelease } from '@shared/releaseindex'
import type { LauncherUpdate } from '@shared/types'
import { extractZip, unwrapRoot } from './archive'
import { downloadFile } from './download'
import { emit, tasks, toast } from './events'
import { api, authHeaders, getToken, GithubError, USER_AGENT } from './github'
import { runningIds } from './launcher'
import { paths } from './paths'
import { withoutAppImageEnv } from './platformcore'
import { rawFs } from './rawfs'
import { releaseIndex } from './releaseindex'
import { relaunchArgs } from './shortcutcore'
import { launcherRepo, store } from './store'
import {
  APPLY_SCRIPT,
  asFailedUpdate,
  assetSha256,
  commandLine,
  encodePowerShell,
  type FailedUpdate,
  LINUX_APPLY_SCRIPT,
  linuxInstallerCommand,
  parseUpdateResult,
  pickLauncherAsset,
  sameFailedUpdate,
  signalPath,
  startFailed,
  starterScript,
  UPDATE_SIGNAL_ENV,
  type UpdateAsset
} from './updatecore'
import { compareVersions, errorMessage, readJson, versionFromTag, writeJson } from './util'

// La carpeta updates trae un app.asar (en la versión descargada y en la copia de la anterior): con el fs
// normal de Electron no se puede escribir, se ve como una carpeta y, en cuanto se mira, queda abierto y no
// deja borrarla. Todo lo de esa carpeta, sin asar.
const { chmod, mkdir, readdir, readFile, rm, stat, statfs, unlink, writeFile } = rawFs.promises
const present = (p: string): Promise<boolean> => stat(p).then(() => true, () => false)

/**
 * Versiones nuevas del propio launcher. Al abrir (y cada 6 horas) mira la última release del
 * repositorio del launcher en GitHub. Si es más nueva, la descarga cuando se lo pides, la comprueba
 * con el SHA-256 que publica GitHub y la instala al reiniciar: un PowerShell aparte espera a que el
 * launcher se cierre, guarda lo que va a sustituir, copia la versión nueva encima y la abre. Si no dice
 * que ha arrancado (ver launcherStarted), vuelve a dejar la anterior y la abre.
 */

const CHECK_EVERY = 6 * 3600_000

interface GhReleaseLite {
  tag_name: string
  name?: string | null
  body?: string | null
  html_url: string
  published_at?: string | null
  assets?: UpdateAsset[]
}

/** La última del índice, con la forma de `/releases/latest`. */
function liteFromIndex(r: IndexRelease | undefined, repo: string): GhReleaseLite | undefined {
  if (!r) return undefined
  return {
    tag_name: r.tag_name,
    name: r.name,
    body: r.body,
    html_url: r.html_url,
    published_at: r.published_at,
    assets: r.assets.map((a) => ({
      id: a.id,
      name: a.name,
      size: a.size,
      url: `https://api.github.com/repos/${repo}/releases/assets/${a.id}`,
      browser_download_url: a.browser_download_url,
      digest: a.digest
    }))
  }
}

let current: (LauncherUpdate & { asset?: UpdateAsset }) | undefined
let staged: string | undefined
let checking: Promise<LauncherUpdate | undefined> | null = null
let downloading: Promise<void> | null = null
let announced = ''
let startupNotice: { level: 'success' | 'error'; message: string } | undefined

const updatesDir = (): string => join(paths.userData(), 'updates')
const resultFile = (): string => join(updatesDir(), 'resultado.txt')
/** Qué se está instalando (versión y fichero), para saber cuál fue si no arranca. */
const installingFile = (): string => join(updatesDir(), 'instalando.json')
/** La versión que se instaló y no arrancó. Fuera de updates, que se borra al abrir. */
const failedFile = (): string => join(paths.userData(), 'launcher-update.json')
/** Esa versión no se ofrece sola, solo si la buscas tú (Ajustes → «Buscar ahora»). Hasta que haya otra. */
let failed: FailedUpdate | undefined

/** Para probar sin GitHub: RL_UPDATE_FEED=http://127.0.0.1:<puerto>. Solo local y sin tu sesión. */
function testFeed(): string | undefined {
  const f = process.env.RL_UPDATE_FEED
  if (!f) return undefined
  try {
    const u = new URL(f)
    if (u.protocol === 'http:' && (u.hostname === '127.0.0.1' || u.hostname === 'localhost')) return u.origin
  } catch {
    /* no vale */
  }
  return undefined
}

/** El portable de electron-builder se descomprime en Temp en cada arranque: no se actualiza encima. */
const isPortable = (): boolean => !!process.env.PORTABLE_EXECUTABLE_FILE
const isLinux = process.platform === 'linux'
/** En Linux, el AppImage desde el que corre (fuera de él, la app no sabe qué fichero cambiar). */
const appImage = (): string | undefined => (isLinux ? process.env.APPIMAGE || undefined : undefined)
/**
 * Solo la app empaquetada en su carpeta se puede actualizar sola (en desarrollo sería electron.exe). En Linux, solo
 * desde su AppImage.
 */
const canInstallHere = (): boolean => app.isPackaged && !isPortable() && (!isLinux || !!appImage())
/** Las comprobaciones automáticas, solo en la app empaquetada (o con el feed de pruebas). */
const autoChecks = (): boolean => app.isPackaged || !!testFeed()

function view(): LauncherUpdate | undefined {
  if (!current) return undefined
  const { asset: _asset, ...rest } = current
  return rest
}

export function launcherUpdateView(): LauncherUpdate | undefined {
  return view()
}

function changed(): void {
  emit({ type: 'launcher-update', update: view() ?? null })
}

/**
 * Cómo fue la última actualización: lo que dejó el instalador en resultado.txt. Se lee una vez, al abrir. Si
 * la versión nueva no arrancó, se apunta cuál era, para no volver a ofrecerla sola.
 */
let lastUpdate: Promise<void> | undefined
function readLastUpdate(): Promise<void> {
  lastUpdate ??= (async () => {
    const now = app.getVersion()
    failed = asFailedUpdate((await readJson<{ failed?: unknown } | null>(failedFile(), null))?.failed)
    try {
      if (await present(resultFile())) {
        const r = parseUpdateResult(await readFile(resultFile(), 'utf8'))
        if (r?.ok && compareVersions(now, r.version) === 0) {
          startupNotice = { level: 'success', message: `Recomp Launcher se ha actualizado a la ${r.version}.` }
        } else if (r) {
          const why = r.ok ? 'los ficheros se copiaron, pero sigue abriéndose la versión anterior' : r.detail
          const again = startFailed(r) ? ' No se te volverá a ofrecer sola; si quieres probarla otra vez, búscala en Ajustes.' : ''
          startupNotice = { level: 'error', message: `No se pudo instalar la ${r.version}${why ? ` (${why})` : ''}. Sigues con la ${now}.${again}` }
        }
        if (r && startFailed(r)) {
          const tried = asFailedUpdate(await readFile(installingFile(), 'utf8').then(JSON.parse).catch(() => undefined))
          failed = tried?.version === r.version ? tried : { version: r.version }
          await writeJson(failedFile(), { failed })
        }
      }
    } catch {
      /* sin aviso */
    }
    // Con esa versión (o una más nueva) ya abierta, deja de contar.
    if (failed && compareVersions(now, failed.version) >= 0) {
      failed = undefined
      await rm(failedFile(), { force: true }).catch(() => undefined)
    }
  })()
  return lastUpdate
}

/** El aviso de cómo fue la última actualización, para enseñarlo cuando la interfaz ya escucha. */
export async function takeStartupNotice(): Promise<{ level: 'success' | 'error'; message: string } | undefined> {
  await readLastUpdate()
  const n = startupNotice
  startupNotice = undefined
  return n
}

/*
 * El aviso de que esta versión ha arrancado, para el instalador que la abrió (APPLY_SCRIPT): la abre con
 * RL_UPDATE_SIGNAL, que dice dónde escribirlo, y si no lo ve a tiempo vuelve a dejar la versión anterior.
 * Se escribe cuando la ventana ya se ve y la interfaz ha pedido sus datos: el proceso principal ha cargado
 * entero, y la interfaz también, y hablan entre ellos.
 */
let openedByInstaller = false
const signals = new Set<string>()
const started = { window: false, ui: false }
let signalling: Promise<void> = Promise.resolve()

/**
 * Al empezar, antes de pedir el candado de instancia única: si te ha abierto el instalador, dónde espera el
 * aviso. La variable se quita, para que no la hereden los juegos.
 */
export function takeInstallerSignal(): string | undefined {
  const value = process.env[UPDATE_SIGNAL_ENV]
  if (value === undefined) return undefined
  delete process.env[UPDATE_SIGNAL_ENV]
  openedByInstaller = true
  const file = signalPath(value)
  if (file) signals.add(file)
  return file
}

/** La instancia que abrió el instalador se ha encontrado esta ya abierta: esta avisa por ella. */
export function signalForInstance(value: unknown): void {
  const file = signalPath(value)
  if (!file) return
  signals.add(file)
  flushSignals()
}

/** Ya se ve la ventana ('window') o la interfaz ha pedido sus datos ('ui'). Con las dos, ha arrancado. */
export function launcherStarted(part: keyof typeof started): void {
  started[part] = true
  flushSignals()
}

function flushSignals(): void {
  if (!signals.size || !started.window || !started.ui) return
  signalling = signalling.then(async () => {
    // Antes, el resultado de la instalación leído: en cuanto ve el aviso, el instalador lo borra todo.
    await readLastUpdate()
    for (const file of [...signals]) {
      signals.delete(file)
      try {
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, app.getVersion(), 'utf8')
      } catch {
        /* sin aviso, el instalador volverá a la versión anterior */
      }
    }
  })
}

/** Al abrir: limpia lo de la actualización anterior y programa las comprobaciones. */
export async function startLauncherUpdates(): Promise<void> {
  await readLastUpdate()
  // Lo descargado ya no hace falta: se instaló o se descargará otra vez. Si te ha abierto el instalador, lo
  // borra él cuando avisas de que has arrancado: ahí está la copia de la versión anterior, por si no.
  if (!openedByInstaller) await rm(updatesDir(), { recursive: true, force: true }).catch(() => undefined)

  const auto = (): void => {
    if (store.settings.checkLauncherUpdates && autoChecks()) void checkLauncherUpdate(false)
  }
  setTimeout(auto, 6000)
  setInterval(auto, CHECK_EVERY)
}

/**
 * ¿Hay una versión nueva? Con `manual`, los fallos llegan a quien preguntó; si no, se callan
 * (sin conexión, sin sesión...). Devuelve la versión nueva, o nada si estás al día.
 */
export function checkLauncherUpdate(manual: boolean): Promise<LauncherUpdate | undefined> {
  if (checking) return checking
  checking = (async () => {
    await readLastUpdate()
    const feed = testFeed()
    const repo = launcherRepo()
    // Sin sesión, la búsqueda automática mira el índice de releases (no gasta las 60 consultas por hora). «Buscar
    // ahora» pregunta a GitHub, que el índice puede ser de hace un cuarto de hora; si no contesta, al índice.
    let rel: GhReleaseLite | undefined = !feed && !manual && !(await getToken()) ? liteFromIndex(indexedLatest(await releaseIndex(), repo), repo) : undefined
    try {
      rel ??= await api<GhReleaseLite>(feed ? `${feed}/repos/${repo}/releases/latest` : `/repos/${repo}/releases/latest`, {
        anonymous: !!feed,
        useCache: !feed
      })
    } catch (err) {
      const notFound = err instanceof GithubError && err.status === 404
      rel = !feed && !notFound ? liteFromIndex(indexedLatest(await releaseIndex(), repo), repo) : undefined
      if (!rel) {
        if (!manual) return view()
        if (notFound) {
          throw new Error(
            (await getToken())
              ? `No hay ninguna versión publicada en ${repo}.`
              : `No encuentro versiones en ${repo}. Si el repositorio es privado, conecta tu cuenta de GitHub.`
          )
        }
        throw err
      }
    }
    const version = versionFromTag(rel.tag_name)
    const now = app.getVersion()
    if (compareVersions(version, now) <= 0) {
      // Al día. Si se esperaba una que ya no hace falta (se instaló de otra forma), se quita.
      if (current && current.state !== 'downloading') {
        current = undefined
        staged = undefined
        changed()
      }
      return undefined
    }
    // Si aquella vez la release aún no traía el fichero de este sistema (el AppImage de Linux se sube unos minutos
    // después de publicarla), se vuelve a mirar.
    if (current?.version === version && current.state !== 'error' && current.asset) return view()
    const asset = pickLauncherAsset(rel.assets ?? [])
    // La que no arrancó la última vez no se ofrece sola: solo si la buscas tú, y avisando.
    const failedBefore = sameFailedUpdate(failed, version, asset)
    if (failedBefore && !manual) return view()
    current = {
      version,
      current: now,
      tag: rel.tag_name,
      name: rel.name ?? undefined,
      notes: rel.body ?? undefined,
      url: rel.html_url,
      publishedAt: rel.published_at ?? undefined,
      size: asset?.size,
      state: 'available',
      canInstall: canInstallHere() && !!asset,
      failedBefore,
      asset
    }
    staged = undefined
    changed()
    if (!manual && announced !== version) {
      announced = version
      toast('info', `Hay una versión nueva del launcher: la ${version}. Está arriba, junto a «Buscar novedades».`)
    }
    return view()
  })().finally(() => {
    checking = null
  })
  return checking
}

/** Descarga la versión nueva, la comprueba y la deja lista para instalar al reiniciar. */
export function downloadLauncherUpdate(): Promise<void> {
  if (downloading) return downloading
  downloading = (async () => {
    const u = current
    if (!u?.asset) throw new Error('No hay ninguna versión nueva que descargar.')
    if (!u.canInstall) throw new Error('Esta copia del launcher no se actualiza sola: descarga la versión nueva desde GitHub.')
    const asset = u.asset
    const dir = updatesDir()
    await rm(dir, { recursive: true, force: true })
    await mkdir(dir, { recursive: true })
    const zip = join(dir, basename(asset.name))
    Object.assign(u, { state: 'downloading', bytes: 0, total: asset.size, speed: 0, error: undefined })
    staged = undefined
    changed()
    try {
      // Sin sesión, por su enlace público: por la API gastaría una de las 60 consultas por hora, y si ya se han
      // gastado, no se podría descargar. Con sesión, por la API (vale también si el repositorio es privado).
      const direct = !!testFeed() || !(await getToken())
      let last = 0
      await downloadFile(direct ? asset.browser_download_url : `https://api.github.com/repos/${launcherRepo()}/releases/assets/${asset.id}`, zip, {
        headers: direct ? { 'User-Agent': USER_AGENT } : { ...(await authHeaders()), Accept: 'application/octet-stream' },
        totalHint: asset.size,
        expectedSha256: assetSha256(asset),
        onProgress: (p) => {
          Object.assign(u, { bytes: p.bytes, total: p.total || asset.size, speed: p.speed })
          if (Date.now() - last > 250) {
            last = Date.now()
            changed()
          }
        }
      })
      if (isLinux) {
        // El AppImage es la versión entera: se deja listo para abrirse y lo pone en su sitio el instalador.
        await chmod(zip, 0o755)
        staged = zip
        Object.assign(u, { state: 'ready' })
        changed()
        return
      }
      const stage = join(dir, `v${u.version}`)
      await extractZip(zip, stage)
      const root = await unwrapRoot(stage)
      // Lo mínimo para arrancar: el ejecutable con el mismo nombre que este y la app.
      const exe = basename(process.execPath)
      if (!(await present(join(root, exe))) || !(await present(join(root, 'resources', 'app.asar')))) {
        throw new Error(`El paquete de la ${u.version} no trae ${exe} y resources\\app.asar.`)
      }
      await rm(zip, { force: true })
      staged = root
      Object.assign(u, { state: 'ready' })
      changed()
    } catch (err) {
      Object.assign(u, { state: 'error', error: errorMessage(err) })
      changed()
      throw err
    }
  })().finally(() => {
    downloading = null
  })
  return downloading
}

/** Lo que ocupan los ficheros de una carpeta (sin asar: un app.asar cuenta como el fichero que es). */
async function treeSize(dir: string): Promise<number> {
  let total = 0
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name)
    total += d.isDirectory() ? await treeSize(p) : (await stat(p)).size
  }
  return total
}

/** Cierra el launcher, instala la versión descargada y lo vuelve a abrir. */
export async function installLauncherUpdate(): Promise<void> {
  const u = current
  if (!u || u.state !== 'ready' || !staged) throw new Error('Primero descarga la versión nueva.')
  if (!canInstallHere()) throw new Error('Esta copia del launcher no se actualiza sola: descarga la versión nueva desde GitHub.')
  if (runningIds().length) throw new Error('Cierra el juego antes de actualizar: al reiniciarse, el launcher dejaría de seguir la partida.')
  const busy = Object.values(tasks)[0]
  if (busy) throw new Error(`Espera a que termine «${busy.label}» antes de actualizar.`)
  if (isLinux) return installLinuxUpdate(u.version, staged)
  const installDir = dirname(process.execPath)
  const probe = join(installDir, `.rl-update-${process.pid}`)
  try {
    await writeFile(probe, '')
    await unlink(probe)
  } catch {
    throw new Error(`No puedo escribir en la carpeta del launcher (${installDir}). Descarga la versión nueva desde GitHub y cámbiala a mano.`)
  }
  // El instalador guarda antes lo que va a sustituir (casi tanto como lo descargado): sin sitio, ni se empieza.
  const need = (await treeSize(staged)) + 64 * 1024 * 1024
  const disk = await statfs(updatesDir()).catch(() => undefined)
  if (disk && disk.bavail * disk.bsize < need) {
    const drive = parse(updatesDir()).root.replace(/[\\/]+$/, '')
    throw new Error(
      `Para instalar la ${u.version} hacen falta unos ${Math.ceil(need / 1048576)} MB libres en el disco ${drive} (antes de cambiarla se guarda una copia de la que tienes).`
    )
  }
  const script = join(updatesDir(), 'instalar.ps1')
  await writeFile(script, `﻿${APPLY_SCRIPT}`, 'utf8')
  const tried: FailedUpdate = { version: u.version, assetId: u.asset?.id, sha256: u.asset ? assetSha256(u.asset) : undefined }
  await writeFile(installingFile(), JSON.stringify(tried), 'utf8')
  await rm(resultFile(), { force: true })
  const args = [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-WindowStyle',
    'Hidden',
    '-File',
    script,
    '-From',
    staged,
    '-To',
    installDir,
    '-Exe',
    process.execPath,
    '-Version',
    u.version,
    '-Result',
    resultFile(),
    '-Work',
    updatesDir(),
    '-Log',
    join(paths.logs(), 'actualizacion.log')
  ]
  // Se vuelve a abrir con los mismos argumentos (p. ej. un perfil aparte con --user-data-dir), menos los de una
  // sola vez: abrir un juego, una sesión de Moonlight, arrancar escondido al iniciar Windows.
  const relaunch = relaunchArgs(process.argv.slice(1))
  if (relaunch.length) args.push('-ArgsB64', Buffer.from(commandLine(relaunch), 'utf8').toString('base64'))
  // El PowerShell de Windows por su ruta: sin ruta, Windows lo buscaría antes en la carpeta actual.
  const powershell = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
  // Un PowerShell intermedio arranca el instalador aparte y sale (por qué, en starterScript). El launcher
  // solo se cierra cuando sabe que el instalador ya va por su cuenta; si no, se queda abierto y lo dice.
  const fail = (why: string): Error => new Error(`No se pudo empezar a instalar la ${u.version}: ${why}`)
  await new Promise<void>((resolve, reject) => {
    const starter = spawn(
      powershell,
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodePowerShell(starterScript(powershell, args))],
      { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true }
    )
    let stderr = ''
    starter.stderr?.on('data', (d: Buffer) => {
      if (stderr.length < 2000) stderr += d.toString()
    })
    const timer = setTimeout(() => {
      starter.kill()
      reject(fail('PowerShell no responde.'))
    }, 30_000)
    starter.once('error', (err) => {
      clearTimeout(timer)
      reject(fail(err.message))
    })
    starter.once('exit', (code) => {
      clearTimeout(timer)
      if (code === 0) resolve()
      else reject(fail(stderr.trim().split(/\r?\n/)[0] || `PowerShell salió con ${code}.`))
    })
  })
  setTimeout(() => app.quit(), 300)
}

/** En Linux: el instalador (LINUX_APPLY_SCRIPT) cambia el AppImage cuando se cierra el launcher, y lo vuelve a abrir. */
async function installLinuxUpdate(version: string, file: string): Promise<void> {
  const target = appImage()
  if (!target) throw new Error('Esta copia del launcher no se actualiza sola: descarga la versión nueva desde GitHub.')
  const probe = join(dirname(target), `.rl-update-${process.pid}`)
  try {
    await writeFile(probe, '')
    await unlink(probe)
  } catch {
    throw new Error(`No puedo escribir en la carpeta del launcher (${dirname(target)}). Descarga la versión nueva desde GitHub y cámbiala a mano.`)
  }
  // Antes de cambiarlo se guarda una copia del que tienes: sin sitio, ni se empieza.
  const need = (await stat(target)).size + (await stat(file)).size + 64 * 1024 * 1024
  const disk = await statfs(updatesDir()).catch(() => undefined)
  if (disk && disk.bavail * disk.bsize < need)
    throw new Error(`Para instalar la ${version} hacen falta unos ${Math.ceil(need / 1048576)} MB libres (antes de cambiarla se guarda una copia de la que tienes).`)
  const script = join(updatesDir(), 'instalar.sh')
  await writeFile(script, LINUX_APPLY_SCRIPT, 'utf8')
  const tried: FailedUpdate = { version, assetId: current?.asset?.id, sha256: current?.asset ? assetSha256(current.asset) : undefined }
  await writeFile(installingFile(), JSON.stringify(tried), 'utf8')
  await rm(resultFile(), { force: true })
  const args = [
    script,
    '--from',
    file,
    '--to',
    target,
    '--pid',
    String(process.pid),
    '--version',
    version,
    '--result',
    resultFile(),
    '--work',
    updatesDir(),
    '--log',
    join(paths.logs(), 'actualizacion.log'),
    '--',
    // Los mismos argumentos, menos los de una sola vez (abrir un juego, arrancar escondido…).
    ...relaunchArgs(process.argv.slice(1))
  ]
  // Sin lo que heredaría del launcher: sus descriptores (ver linuxInstallerCommand) y las variables de su AppImage,
  // que apuntan al montaje del viejo.
  const cmd = linuxInstallerCommand(args, ['/bin/bash', '/usr/bin/bash'].find((p) => existsSync(p)))
  await new Promise<void>((resolve, reject) => {
    // Aparte (su propia sesión): sigue vivo cuando el launcher se cierra.
    const child = spawn(cmd.command, cmd.args, { detached: true, stdio: 'ignore', env: withoutAppImageEnv(process.env) })
    child.once('error', (err) => reject(new Error(`No se pudo empezar a instalar la ${version}: ${err.message}`)))
    child.once('spawn', () => {
      child.unref()
      resolve()
    })
  })
  setTimeout(() => app.quit(), 300)
}

export async function openLauncherRelease(): Promise<void> {
  await shell.openExternal(current?.url ?? `https://github.com/${launcherRepo()}/releases`)
}
