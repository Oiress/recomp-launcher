import { spawn } from 'node:child_process'
import { basename, dirname, join } from 'node:path'
import { app, shell } from 'electron'
import type { LauncherUpdate } from '@shared/types'
import { extractZip, unwrapRoot } from './archive'
import { downloadFile } from './download'
import { emit, tasks, toast } from './events'
import { api, authHeaders, getToken, GithubError } from './github'
import { runningIds } from './launcher'
import { paths } from './paths'
import { rawFs } from './rawfs'
import { store } from './store'
import { APPLY_SCRIPT, assetSha256, commandLine, encodePowerShell, parseUpdateResult, pickLauncherAsset, starterScript, type UpdateAsset } from './updatecore'
import { compareVersions, errorMessage, versionFromTag } from './util'

// La carpeta updates trae un app.asar: con el fs normal de Electron no se puede escribir, se ve como una
// carpeta y, en cuanto se mira, queda abierto y no deja borrarla. Todo lo de esa carpeta, sin asar.
const { mkdir, readFile, rm, stat, unlink, writeFile } = rawFs.promises
const present = (p: string): Promise<boolean> => stat(p).then(() => true, () => false)

/**
 * Versiones nuevas del propio launcher. Al abrir (y cada 6 horas) mira la última release del
 * repositorio del launcher en GitHub. Si es más nueva, la descarga cuando se lo pides, la comprueba
 * con el SHA-256 que publica GitHub y la instala al reiniciar: un PowerShell aparte espera a que el
 * launcher se cierre, copia la versión nueva encima y lo vuelve a abrir.
 */

/** El repositorio del launcher si en Ajustes no se ha puesto otro. */
const DEFAULT_REPO = 'Oiress/recomp-launcher'
const CHECK_EVERY = 6 * 3600_000

interface GhReleaseLite {
  tag_name: string
  name?: string | null
  body?: string | null
  html_url: string
  published_at?: string | null
  assets?: UpdateAsset[]
}

let current: (LauncherUpdate & { asset?: UpdateAsset }) | undefined
let staged: string | undefined
let checking: Promise<LauncherUpdate | undefined> | null = null
let downloading: Promise<void> | null = null
let announced = ''
let startupNotice: { level: 'success' | 'error'; message: string } | undefined

export function launcherRepo(): string {
  return store.settings.launcherRepo?.trim() || DEFAULT_REPO
}

const updatesDir = (): string => join(paths.userData(), 'updates')
const resultFile = (): string => join(updatesDir(), 'resultado.txt')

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
/** Solo la app empaquetada en su carpeta se puede actualizar sola (en desarrollo sería electron.exe). */
const canInstallHere = (): boolean => app.isPackaged && !isPortable()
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

/** El aviso de cómo fue la última actualización, para enseñarlo cuando la interfaz ya escucha. */
export function takeStartupNotice(): { level: 'success' | 'error'; message: string } | undefined {
  const n = startupNotice
  startupNotice = undefined
  return n
}

/** Al abrir: cuenta cómo fue la actualización anterior, limpia y programa las comprobaciones. */
export async function startLauncherUpdates(): Promise<void> {
  try {
    if (await present(resultFile())) {
      const r = parseUpdateResult(await readFile(resultFile(), 'utf8'))
      const now = app.getVersion()
      if (r?.ok && compareVersions(now, r.version) === 0) {
        startupNotice = { level: 'success', message: `Recomp Launcher se ha actualizado a la ${r.version}.` }
      } else if (r) {
        const why = r.ok ? 'los ficheros se copiaron, pero sigue abriéndose la versión anterior' : r.detail
        startupNotice = { level: 'error', message: `No se pudo instalar la ${r.version}${why ? ` (${why})` : ''}. Sigues con la ${now}.` }
      }
    }
  } catch {
    /* sin aviso */
  }
  // Lo descargado ya no hace falta: se instaló o se descargará otra vez.
  await rm(updatesDir(), { recursive: true, force: true }).catch(() => undefined)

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
    const feed = testFeed()
    const repo = launcherRepo()
    let rel: GhReleaseLite
    try {
      rel = await api<GhReleaseLite>(feed ? `${feed}/repos/${repo}/releases/latest` : `/repos/${repo}/releases/latest`, {
        anonymous: !!feed,
        useCache: !feed
      })
    } catch (err) {
      if (!manual) return view()
      if (err instanceof GithubError && err.status === 404) {
        throw new Error(
          (await getToken())
            ? `No hay ninguna versión publicada en ${repo}.`
            : `No encuentro versiones en ${repo}. Si el repositorio es privado, conecta tu cuenta de GitHub.`
        )
      }
      throw err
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
    if (current?.version === version && current.state !== 'error') return view()
    const asset = pickLauncherAsset(rel.assets ?? [])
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
      const feed = testFeed()
      let last = 0
      await downloadFile(feed ? asset.browser_download_url : `https://api.github.com/repos/${launcherRepo()}/releases/assets/${asset.id}`, zip, {
        headers: feed ? {} : { ...(await authHeaders()), Accept: 'application/octet-stream' },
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

/** Cierra el launcher, instala la versión descargada y lo vuelve a abrir. */
export async function installLauncherUpdate(): Promise<void> {
  const u = current
  if (!u || u.state !== 'ready' || !staged) throw new Error('Primero descarga la versión nueva.')
  if (!canInstallHere()) throw new Error('Esta copia del launcher no se actualiza sola: descarga la versión nueva desde GitHub.')
  if (runningIds().length) throw new Error('Cierra el juego antes de actualizar: al reiniciarse, el launcher dejaría de seguir la partida.')
  const busy = Object.values(tasks)[0]
  if (busy) throw new Error(`Espera a que termine «${busy.label}» antes de actualizar.`)
  const installDir = dirname(process.execPath)
  const probe = join(installDir, `.rl-update-${process.pid}`)
  try {
    await writeFile(probe, '')
    await unlink(probe)
  } catch {
    throw new Error(`No puedo escribir en la carpeta del launcher (${installDir}). Descarga la versión nueva desde GitHub y cámbiala a mano.`)
  }
  const script = join(updatesDir(), 'instalar.ps1')
  await writeFile(script, `﻿${APPLY_SCRIPT}`, 'utf8')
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
    resultFile()
  ]
  // Se vuelve a abrir con los mismos argumentos (p. ej. un perfil aparte con --user-data-dir).
  const relaunch = process.argv.slice(1)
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

export async function openLauncherRelease(): Promise<void> {
  await shell.openExternal(current?.url ?? `https://github.com/${launcherRepo()}/releases`)
}
