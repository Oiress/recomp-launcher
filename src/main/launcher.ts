import { execFile } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, stat, statfs } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, resolve, sep } from 'node:path'
import { app } from 'electron'
import { earnedKeys, earnedSince, earnedText } from '@shared/earned'
import type { BuildInfo, InstalledGame, PlayResult, PrepareResult, RecompManifest, RLInput } from '@shared/types'
import { inBigPicture } from './bigpicture'
import { BuildTracker, countFromLogs, decodeLine, makeTranslator, stripAnsi, type TrackerOptions } from './build'
import { getEntry } from './catalog'
import { checkSwitchBuild } from './copycheck'
import { listCloud, pushLibrary, pushSaves, restoreFromCloud, syncVerdict } from './cloud'
import { applyLaunchConfig, settingArgs } from './config'
import { syncEarnedNow } from './earned'
import { abortControllerFor, busy, endTask, setTask, stateChanged, toast } from './events'
import {
  argCtx,
  chosenFormat,
  expand,
  expandPath,
  findExecutables,
  gameCtx,
  gameManifest,
  needsPrepare,
  optionDefault,
  programList,
  programOs,
  rebuildsWithoutCopy,
  requiredInputs,
  resolveProgram,
  visibleOptions
} from './manifest'
import { noteAchievements } from './mods'
import { paths } from './paths'
import { compatDataDir, guestFor, isLinux, killLinuxTree, linuxGameProcesses, spawnGameProgram, variantOf } from './platform'
import { withoutAppImageEnv } from './platformcore'
import { ProcessFamily } from './proctree'
import { createSnapshot } from './saves'
import { store } from './store'
import { errorMessage, exists, isDir, rmrf, sleep } from './util'

/* ------------------------------ sesiones ------------------------------ */

interface Session {
  pid: number
  startedAt: number
  installDir: string
  /** Con Proton: el prefijo del juego (sus procesos se reconocen por él). */
  compatData?: string
  manifest?: RecompManifest
  /** Qué significa cada código de salida: los del juego, o los de la acción si se abrió una. */
  exitCodes?: Record<string, string>
  /** Los logros que llevabas al abrirlo (sin ellos, no se sabe cuáles son nuevos). */
  earned?: Set<string>
}
const sessions = new Map<string, Session>()

export function isRunning(id: string): boolean {
  return sessions.has(id)
}

export function runningIds(): string[] {
  return [...sessions.keys()]
}

function launcherEnv(game: Pick<InstalledGame, 'installDir' | 'variant'>, manifest: RecompManifest | undefined): NodeJS.ProcessEnv {
  const guest = guestFor(game) ?? ((p: string): string => p)
  const env: NodeJS.ProcessEnv = {
    // En Linux, sin las variables del AppImage del launcher: el juego no es parte de él.
    ...(isLinux ? withoutAppImageEnv(process.env) : process.env),
    // Contrato abierto de RecompLauncher: el recomp sabe que un launcher gestiona
    // sus actualizaciones y no debe actualizarse solo.
    RECOMPLAUNCHER: '1',
    RECOMPLAUNCHER_VERSION: app.getVersion(),
    // En big picture (también al jugar desde Moonlight), el juego arranca a pantalla completa y sin ventanas suyas encima.
    RECOMPLAUNCHER_MODE: inBigPicture() ? 'bigpicture' : 'desktop',
    RECOMPLAUNCHER_PAD: 'xbox'
  }
  if (manifest) env.RECOMPLAUNCHER_DATA = guest(join(game.installDir, 'recompdata'))
  return env
}

function splitArgs(text: string): string[] {
  const out: string[] = []
  const re = /"([^"]*)"|(\S+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.push(m[1] ?? m[2])
  return out
}

/**
 * Programas abiertos desde la carpeta del juego (el juego y sus lanzadores),
 * se abrieran desde aquí o por fuera. Si no se puede consultar, devuelve [].
 * En Linux, también los que salen de su AppImage y, con Proton, los de su prefijo.
 */
async function programsOpenIn(id: string, dir: string): Promise<string[]> {
  if (isLinux) {
    const compat = variantOf(store.game(id)) === 'proton' ? compatDataDir(id) : undefined
    // wineserver acompaña a los programas del prefijo, y se cierra solo poco después que ellos.
    return [...new Set((await linuxGameProcesses(dir, compat)).map((p) => p.name).filter((n) => n !== 'wineserver'))]
  }
  const script =
    "$d = $env:RL_DIR.TrimEnd('\\') + '\\'; " +
    'Get-CimInstance Win32_Process -Property Name,ExecutablePath | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($d, [StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { $_.Name }'
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { windowsHide: true, timeout: 20000, env: { ...process.env, RL_DIR: dir } },
      (err, stdout) => resolve(err ? [] : [...new Set(String(stdout).split(/\r?\n/).map((s) => s.trim()).filter(Boolean))])
    )
  })
}

/** «Recompia.exe (de Pokopia) está abierto.» o «Hay programas de Pokopia abiertos (…).» */
async function openMessage(id: string, open: string[]): Promise<string> {
  const name = (await getEntry(id).catch(() => null))?.name ?? 'este juego'
  if (open.length === 1) return `${open[0]} (de ${name}) está abierto.`
  return `Hay programas de ${name} abiertos (${open.slice(0, 3).join(', ')}${open.length > 3 ? '…' : ''}).`
}

const closeIt = (open: string[]): string => (open.length === 1 ? 'Ciérralo' : 'Ciérralos')

/**
 * Falla si el juego está abierto, también si lo abriste por fuera (con otro
 * launcher o un acceso directo). Restaurar o actualizar así es peligroso: el
 * juego volvería a guardar encima o tendría sus ficheros bloqueados.
 */
export async function ensureGameClosed(id: string, action: string): Promise<void> {
  if (sessions.has(id)) throw new Error(`Cierra el juego antes de ${action}.`)
  const dir = store.game(id)?.installDir
  if (!dir) return
  const open = await programsOpenIn(id, dir)
  if (open.length) throw new Error(`${await openMessage(id, open)} ${closeIt(open)} antes de ${action}.`)
}

/**
 * Cierra a la fuerza lo que siga abierto de la carpeta del juego (un juego colgado, o el proceso
 * fantasma de Skate 3 al salir). Solo para una sesión abierta desde aquí y siempre a petición tuya.
 * La sesión termina sola cuando ya no queda nada, con su copia de partidas.
 */
export async function forceClose(id: string): Promise<void> {
  const s = sessions.get(id)
  if (!s) throw new Error('El juego no está abierto desde el launcher.')
  killTree(s.pid)
  if (isLinux) {
    for (const p of await linuxGameProcesses(s.installDir, s.compatData)) killLinuxTree(p.pid)
    return
  }
  const script =
    "$d = $env:RL_DIR.TrimEnd('\\') + '\\'; " +
    'Get-CimInstance Win32_Process -Property ProcessId,ExecutablePath | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($d, [StringComparison]::OrdinalIgnoreCase) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }'
  await new Promise<void>((resolve) =>
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, timeout: 30000, env: { ...process.env, RL_DIR: s.installDir } }, () =>
      resolve()
    )
  )
}

async function waitForGameToClose(id: string, dir: string): Promise<void> {
  // El primer proceso puede ser un lanzador que abre el juego y se cierra.
  await sleep(2500)
  for (;;) {
    if (!(await programsOpenIn(id, dir)).length) return
    await sleep(4000)
  }
}

async function endSession(id: string, code: number | null): Promise<void> {
  const s = sessions.get(id)
  if (!s) return
  sessions.delete(id)
  const seconds = Math.max(0, Math.round((Date.now() - s.startedAt) / 1000))
  const game = store.game(id)
  await store.updateGame(id, {
    playSeconds: (game?.playSeconds ?? 0) + seconds,
    sessions: (game?.sessions ?? 0) + 1,
    lastPlayed: new Date().toISOString()
  })
  stateChanged()

  const msg = code !== null ? s.exitCodes?.[String(code)] : undefined
  if (msg && msg !== 'ok') toast(code === 0 ? 'success' : 'error', msg)

  await noteAchievements(id).catch(() => undefined)
  const earned = store.earnedOf(id)
  const fresh = s.earned ? earnedSince(earned, s.earned) : []
  if (fresh.length) toast('success', earnedText(fresh, earned?.kind))

  // Copia de seguridad y nube al cerrar.
  setTask({ gameId: id, kind: 'backup', label: 'Guardando copia de tus partidas', progress: null }, true)
  try {
    const snap = await createSnapshot(id, 'sesion')
    if (store.settings.cloud.enabled && store.settings.cloud.autoUpload) {
      setTask({ gameId: id, kind: 'cloud', label: 'Subiendo partidas a GitHub', progress: null }, true)
      const up = await pushSaves(id, 'sesion')
      if (up) toast('success', 'Partidas guardadas en tu GitHub privado.')
    } else if (snap) {
      toast('success', 'Copia de seguridad de tus partidas creada.')
    }
  } catch (err) {
    toast('error', `No se pudo guardar la copia de tus partidas: ${errorMessage(err)}`)
  } finally {
    endTask(id)
    stateChanged()
  }
  if (store.settings.cloud.enabled) {
    void pushLibrary().catch(() => undefined)
    void syncEarnedNow()
  }
}

export interface PlayOptions {
  /** Qué hacer si la nube tiene otra partida: usar la de la nube o seguir con la local. */
  cloudChoice?: 'cloud' | 'local'
  /** Una acción `run` del manifiesto (p. ej. el gestor de mods del juego) en vez de Jugar. */
  action?: string
}

export async function play(id: string, opts: PlayOptions = {}): Promise<PlayResult> {
  try {
    const game = store.game(id)
    if (!game?.installDir) return { ok: false, reason: 'error', message: 'El juego no está instalado.' }
    if (sessions.has(id)) return { ok: false, reason: 'error', message: 'El juego ya se está ejecutando.' }
    if (busy(id)) return { ok: false, reason: 'error', message: 'Espera a que termine la tarea en curso.' }
    if (!(await exists(game.installDir))) return { ok: false, reason: 'error', message: `No encuentro la carpeta ${game.installDir}.` }
    const openCheck = programsOpenIn(id, game.installDir)
    const entry = await getEntry(id)
    const manifest = await gameManifest(game.installDir, entry, game)
    const action = opts.action ? manifest?.actions?.find((a) => a.id === opts.action && a.run) : undefined
    if (opts.action && !action) return { ok: false, reason: 'error', message: 'Este juego no tiene esa acción.' }
    if (await needsPrepare(manifest, game)) return { ok: false, reason: 'needs-setup' }
    // Abierto por fuera: otra instancia pisaría las partidas y aquí no sabríamos cuándo cierra.
    const open = await openCheck
    if (open.length)
      return {
        ok: false,
        reason: 'error',
        message: `${await openMessage(id, open)} ${closeIt(open)} y abre el juego desde aquí para que el launcher guarde tus partidas al salir.`
      }

    // Nube: ¿hay una partida más reciente en otro PC?
    if (store.settings.cloud.enabled && store.settings.cloud.checkBeforePlay && !opts.cloudChoice) {
      setTask({ gameId: id, kind: 'cloud', label: 'Comprobando partidas en la nube', progress: null }, true)
      const verdict = await syncVerdict(id)
      endTask(id)
      if (verdict.kind === 'cloud-newer' || verdict.kind === 'conflict') return { ok: false, reason: 'cloud', verdict }
    }
    if (opts.cloudChoice === 'cloud') {
      const latest = (await listCloud(id))[0]
      if (latest) {
        setTask({ gameId: id, kind: 'cloud', label: 'Descargando tu partida de la nube', progress: null }, true)
        try {
          await restoreFromCloud(id, latest)
        } finally {
          endTask(id)
        }
      }
    }

    // ¿Qué programa? (Con la versión para Linux, el de Linux; en Windows y con Proton, el de Windows.)
    const os = programOs(game)
    const ctx = argCtx(game)
    let program: string | undefined
    if (action?.run?.program) {
      program = await resolveProgram(game.installDir, programList(action.run.program), os)
      if (!program) return { ok: false, reason: 'error', message: `No encuentro el programa de «${action.label}» en la carpeta del juego.` }
    }
    if (!program && game.exeOverride) program = isAbsolute(game.exeOverride) ? game.exeOverride : join(game.installDir, game.exeOverride)
    program ??= await resolveProgram(game.installDir, programList(manifest?.start?.program), os)
    program ??= await resolveProgram(game.installDir, (os === 'linux' ? entry.linux?.exe : entry.exe) ?? [], os)
    if (!program) {
      const candidates = await findExecutables(game.installDir, os)
      if (candidates.length === 1) program = join(game.installDir, candidates[0])
      else return { ok: false, reason: 'pick-exe', candidates }
    }

    const args: string[] = []
    // Una acción lleva sus propios argumentos; Jugar, los del juego, los de los ajustes y los tuyos.
    for (const a of action ? (action.run?.args ?? []) : (manifest?.start?.args ?? [])) {
      const v = expand(a, ctx)
      if (v !== null) args.push(v)
    }
    if (!action) {
      args.push(...(await settingArgs(id, manifest)))
      if (game.launchArgs) args.push(...splitArgs(game.launchArgs))
    }

    const env = launcherEnv(game, manifest)
    for (const [k, v] of Object.entries(manifest?.start?.env ?? {})) {
      const val = expand(v, ctx)
      if (val !== null && /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && k.toUpperCase() !== 'PATH') env[k] = val
    }
    for (const [k, v] of Object.entries(action?.run?.env ?? {})) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) || k.toUpperCase() === 'PATH') continue
      const val = v === '' ? null : expand(v, ctx)
      if (val === null) delete env[k]
      else env[k] = val
    }
    if (manifest) await mkdir(join(game.installDir, 'recompdata'), { recursive: true })
    await applyLaunchConfig(id)
    await noteAchievements(id).catch(() => undefined)

    const { child, compatData } = await spawnGameProgram(id, game, program, args, { cwd: dirname(program), env, detached: true, stdio: 'ignore', windowsHide: false })
    await new Promise<void>((resolve, reject) => {
      child.once('spawn', () => resolve())
      child.once('error', reject)
    })
    child.unref()
    sessions.set(id, {
      pid: child.pid ?? 0,
      startedAt: Date.now(),
      installDir: game.installDir,
      compatData,
      manifest,
      exitCodes: action ? action.exit_codes : manifest?.exit_codes,
      earned: store.earned.seen.includes(id) ? earnedKeys(store.earnedOf(id)) : undefined
    })
    store.library.lastGameId = id
    await store.updateGame(id, { lastPlayed: new Date().toISOString() })
    stateChanged()

    child.once('exit', (code) => {
      void waitForGameToClose(id, game.installDir).then(() => endSession(id, code))
    })
    return { ok: true }
  } catch (err) {
    endTask(id)
    return { ok: false, reason: 'error', message: errorMessage(err) }
  }
}

/* -------------------------- paso de preparación -------------------------- */

function killTree(pid: number | undefined): void {
  if (!pid) return
  if (isLinux) return killLinuxTree(pid)
  execFile('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }, () => undefined)
}

/** Un `eta_span` del manifiesto que tenga sentido ([de, a] dentro de 0..1), o nada. */
function validSpan(span: unknown): [number, number] | undefined {
  if (!Array.isArray(span) || span.length !== 2) return undefined
  const [a, b] = span
  return typeof a === 'number' && typeof b === 'number' && a >= 0 && b <= 1 && b - a >= 0.05 ? [a, b] : undefined
}

export async function runPrepare(id: string, picked: Record<string, string>, optionIds?: string[]): Promise<PrepareResult> {
  const game = store.game(id)
  if (!game?.installDir) return { ok: false, message: 'El juego no está instalado.' }
  if (busy(id)) return { ok: false, message: 'Ya hay una tarea en curso para este juego.' }
  try {
    await ensureGameClosed(id, 'prepararlo')
  } catch (err) {
    return { ok: false, message: errorMessage(err) }
  }
  const entry = await getEntry(id)
  const manifest = await gameManifest(game.installDir, entry, game)
  const prep = manifest?.prepare
  if (!prep) return { ok: false, message: 'Este recomp no tiene paso de preparación.' }
  const declared = manifest.inputs ?? []

  // Lo que manda la ventana de preparación es lo elegido; los ficheros compartidos entre juegos
  // (tus keys) salen, si no, de lo último que elegiste en otro juego.
  const shared = store.settings.sharedInputs ?? {}
  const inputs: Record<string, string> = {}
  for (const inp of declared) {
    const v = picked[inp.id] || (inp.shared ? shared[inp.shared] : undefined)
    if (v) inputs[inp.id] = v
  }
  // Con keeps_copy y una preparación anterior que guardó lo que necesita, se reconstruye sin tu copia.
  const fromKept = !inputs.game && (await rebuildsWithoutCopy(manifest, game))
  if (fromKept) {
    // Lo que acompaña a tu copia (actualización, DLC, keys) solo se pasa si lo acabas de elegir; y una
    // actualización o un DLC nuevos necesitan también tu copia (Z-A y DKB fallan sin ella).
    for (const inp of declared) {
      const v = inputs[inp.id]
      if (!v || inp.id === 'game') continue
      const before = game.inputs?.[inp.id] ?? (inp.shared ? shared[inp.shared] : undefined)
      if (v === before) {
        delete inputs[inp.id]
        continue
      }
      if (inp.role === 'update' || inp.role === 'dlc' || inp.id === 'update' || inp.id === 'dlc')
        return { ok: false, wrongInput: { id: 'game', reason: 'Para cambiar la actualización o el DLC, elige también tu copia del juego.' } }
    }
  }

  // Lo que ya no está donde lo elegiste.
  const notes: string[] = []
  for (const inp of declared) {
    const v = inputs[inp.id]
    if (!v || (await exists(v))) continue
    delete inputs[inp.id]
    if (inp.optional || fromKept) notes.push(`· Ya no encuentro ${v}: preparo sin ello.`)
    else return { ok: false, wrongInput: { id: inp.id, reason: 'No lo encuentro donde estaba: quizá lo moviste o lo borraste. Elígelo otra vez.' } }
  }

  // Qué hace falta con lo elegido (las keys, solo para los formatos que las piden).
  const formats = await Promise.all(declared.map((inp) => (inputs[inp.id] ? chosenFormat(inp, inputs[inp.id]) : Promise.resolve(undefined))))
  const required = requiredInputs(declared, formats)
  if (!fromKept) {
    for (const inp of declared) {
      if (inputs[inp.id] || !required.has(inp.id)) continue
      const isKey = inp.role === 'key' || !!inp.shared
      return { ok: false, wrongInput: { id: inp.id, reason: isKey ? 'Tu copia necesita este fichero de claves.' : 'Falta elegir este fichero.' } }
    }
  }
  for (const [i, inp] of declared.entries()) {
    const v = inputs[inp.id]
    if (!v) continue
    if (!formats[i] && inp.formats?.length)
      return { ok: false, wrongInput: { id: inp.id, reason: 'Ese tipo de fichero no vale aquí: mira los formatos que admite.' } }
    const file = typeof inp.check?.file === 'string' ? inp.check.file : undefined
    if (file && (await isDir(v)) && !(await exists(join(v, file))))
      return { ok: false, wrongInput: { id: inp.id, reason: `Esta carpeta no parece la copia que hace falta: no tiene ${file}.` } }
    const wrongBuild = (await isDir(v)) ? await checkSwitchBuild(inp, v) : undefined
    if (wrongBuild) return { ok: false, wrongInput: { id: inp.id, reason: wrongBuild } }
  }
  // Los ficheros compartidos se recuerdan para los demás juegos.
  let sharedChanged = false
  for (const inp of declared) {
    if (!inp.shared || !inputs[inp.id] || shared[inp.shared] === inputs[inp.id]) continue
    store.settings.sharedInputs = { ...(store.settings.sharedInputs ?? {}), [inp.shared]: inputs[inp.id] }
    sharedChanged = true
  }
  if (sharedChanged) await store.saveSettings()

  // Las rutas que mira el launcher (`ctx`) y las que se le pasan al programa (`pass`: con Proton, como las ve Windows).
  const ctx = gameCtx(game, inputs)
  const pass = argCtx(game, inputs)
  const os = programOs(game)
  const program = await resolveProgram(game.installDir, programList(prep.program), os)
  if (!program) return { ok: false, message: 'No encuentro el programa de preparación en la carpeta del juego.' }
  const args: string[] = []
  for (const a of prep.args ?? []) {
    const v = expand(a, pass)
    if (v !== null) args.push(v)
  }
  // Casillas (DLSS, FSR...): sus argumentos van detrás de los del paso.
  const visible = await visibleOptions(prep.options, os)
  const wanted = optionIds ?? game.prepareOptions ?? visible.filter(optionDefault).map((o) => o.id)
  const ticked = visible.filter((o) => wanted.includes(o.id))
  const missingOption = visible.find((o) => o.required && !ticked.includes(o))
  if (missingOption) return { ok: false, message: `Para preparar el juego hace falta marcar «${missingOption.label}».` }
  for (const o of ticked) args.push(...o.args)

  // Con una copia distinta de la de la preparación anterior, se borra lo que el paso reutilizaría
  // en vez de leer la copia nueva (NSMBU). Solo dentro de la carpeta del juego.
  if (!fromKept && game.preparedTag && prep.reset_on_change?.length) {
    const changed = declared.some((inp) => inp.role !== 'key' && !inp.shared && (inputs[inp.id] ?? '') !== (game.inputs?.[inp.id] ?? ''))
    const root = resolve(game.installDir).toLowerCase() + sep
    for (const spec of changed ? prep.reset_on_change : []) {
      const p = expandPath(spec, ctx)
      if (!p || !resolve(p).toLowerCase().startsWith(root) || !(await exists(p))) continue
      await rmrf(p)
      notes.push(`· Tu copia ha cambiado: borro ${p} para que se prepare desde la nueva.`)
    }
  }

  const tmp = join(game.installDir, '.recomplauncher-tmp')
  await rmrf(tmp)
  await mkdir(tmp, { recursive: true })
  await mkdir(ctx.data, { recursive: true })
  // El espacio que pide el catálogo es el de preparar desde tu copia; al reconstruir sin ella basta con poco.
  const needGb = fromKept ? 1 : Math.max(1, prep.min_free_gb ?? 1)
  try {
    const fs = await statfs(game.installDir)
    if (fs.bavail * fs.bsize < needGb * 1024 ** 3) return { ok: false, message: `Necesitas al menos ${needGb} GB libres en el disco del juego.` }
  } catch {
    /* sin datos de espacio: seguimos */
  }
  const env = launcherEnv(game, manifest)
  const guest = guestFor(game) ?? ((p: string): string => p)
  env.RECOMPLAUNCHER_DATA = guest(ctx.data)
  env.TEMP = guest(tmp)
  env.TMP = guest(tmp)
  env.TMPDIR = tmp
  for (const [k, v] of Object.entries(prep.env ?? {})) {
    const val = expand(v, pass)
    if (val !== null) env[k] = val
  }

  await mkdir(paths.logs(), { recursive: true })
  const logFile = join(paths.logs(), `${id}-preparacion.log`)
  const log = createWriteStream(logFile)
  log.write(`> ${program} ${args.join(' ')}\n`)
  if (fromKept) log.write('· Reconstruyo con lo que guardó la preparación anterior (sin pedir tu copia).\n')
  for (const n of notes) log.write(`${n}\n`)
  const label = prep.label ?? 'Preparando el juego'
  const ctrl = abortControllerFor(id)

  let started = Date.now()
  // Lo que el catálogo sabe de este paso: textos en español y líneas que señalan un fichero mal elegido.
  const trackerOpts: TrackerOptions = {
    translate: makeTranslator(prep.texts),
    wrongInput: [],
    etaSpan: validSpan(prep.eta_span)
  }
  for (const r of prep.wrong_input ?? []) {
    try {
      trackerOpts.wrongInput!.push({ re: new RegExp(r.match, 'i'), input: r.input, reason: r.reason })
    } catch {
      /* expresión mal escrita en el catálogo */
    }
  }
  let tracker = new BuildTracker(started, game.lastBuildSeconds, trackerOpts)
  let phase: BuildInfo['phase'] = 'running'
  let waitingFor: string[] | undefined
  const publish = (force = false): void => {
    const s = tracker.snapshot()
    setTask(
      { gameId: id, kind: 'prepare', label, progress: s.progress, detail: s.detail, cancellable: true, build: { ...s.build, phase, waitingFor, logFile } },
      force
    )
  }
  publish(true)

  // Todo lo que lance el paso, aunque él termine antes (una compilación que sigue en otro programa).
  const family = new ProcessFamily(game.installDir, variantOf(game) === 'proton' ? compatDataDir(id) : undefined)
  if (!(await family.ready())) log.write('· No he podido vigilar los procesos: si la preparación pasa el testigo, no lo veré.\n')
  started = Date.now()
  tracker = new BuildTracker(started, game.lastBuildSeconds, trackerOpts)
  // En Linux va en su propio grupo de procesos: así, al cancelar, se cierra con todo lo que lanzó.
  const { child } = await spawnGameProgram(id, game, program, args, { cwd: game.installDir, env, windowsHide: true, detached: isLinux, stdio: ['ignore', 'pipe', 'pipe'] })
  family.setRoot(child.pid, started)
  ctrl.signal.addEventListener('abort', () => {
    killTree(child.pid)
    void family.killAll()
  })

  let lastActivity = Date.now()
  const onLine = (line: string): void => {
    const clean = stripAnsi(line).trimEnd()
    if (!clean.trim()) return
    lastActivity = Date.now()
    log.write(`${clean}\n`)
    tracker.line(clean)
    publish()
  }
  // Si lo que deja en marcha heredó la salida, la tubería sigue abierta aunque el paso haya terminado.
  let openPipes = 0
  const pipeLines = (stream: NodeJS.ReadableStream | null): void => {
    if (!stream) return
    openPipes++
    // Se corta en bytes y se decodifica por líneas: así una letra no se parte entre trozos
    // y cada línea se lee en su codificación (UTF-8, consola o Windows).
    let pending: Buffer = Buffer.alloc(0)
    let closed = false
    const close = (): void => {
      if (closed) return
      closed = true
      openPipes--
      if (pending.length) onLine(decodeLine(pending))
      pending = Buffer.alloc(0)
    }
    stream.on('data', (d: Buffer | string) => {
      const data = Buffer.concat([pending, typeof d === 'string' ? Buffer.from(d) : d])
      let start = 0
      for (let i = 0; i < data.length; i++) {
        if (data[i] !== 0x0a && data[i] !== 0x0d) continue
        if (i > start) onLine(decodeLine(data.subarray(start, i)))
        start = i + 1
      }
      pending = Buffer.from(data.subarray(start))
      if (pending.length > 64 * 1024) {
        onLine(decodeLine(pending)) // una «línea» enorme sin saltos: se suelta tal cual
        pending = Buffer.alloc(0)
      }
    })
    stream.on('end', close)
    stream.on('close', close)
    stream.on('error', close)
  }
  pipeLines(child.stdout)
  pipeLines(child.stderr)

  // Mira quién trabaja: muy a menudo al principio (para no perder a un programa que lanza otro
  // y se cierra enseguida) y luego cada 10 s. Un paso que no imprime nada ni usa la CPU durante
  // una hora se da por atascado.
  let stuck = false
  let sampling = true
  // Si el paso no imprime el «[n/m]» de la compilación, se lee de su registro (lo dice el catálogo).
  const logPatterns = (prep.progress_logs ?? []).map((l) => expandPath(l, ctx)).filter((l): l is string => !!l)
  let readingLogs = false
  const ticker = setInterval(() => {
    if (logPatterns.length && !readingLogs) {
      readingLogs = true
      void countFromLogs(logPatterns, started)
        .then((c) => {
          if (!c) return
          tracker.externalCount(c.done, c.total, c.mtime)
          publish()
        })
        .catch(() => undefined)
        .finally(() => {
          readingLogs = false
        })
    }
    publish()
  }, 4000)
  const sampler = (async () => {
    for (;;) {
      await sleep(Date.now() - started < 10_000 ? 300 : 3000)
      if (!sampling) break
      const s = await family.sample()
      if (s?.active) lastActivity = Date.now()
      if (phase === 'running' && Date.now() - lastActivity > 60 * 60_000) {
        stuck = true
        ctrl.abort()
      }
    }
  })()

  const code = await new Promise<number | null>((resolve) => {
    child.on('error', (err) => {
      tracker.lastLines.push(errorMessage(err))
      resolve(-1)
    })
    child.on('exit', (c) => resolve(c))
  })
  log.write(`< código de salida ${code}\n`)
  // Si el paso solo habla por «progress» (sin más líneas), su último texto explica el fallo. Las
  // líneas se traducen con los textos del catálogo (p. ej. «error space» de MKW). Las que al traducirlas quedan
  // iguales y seguidas (un paso que imprime su porcentaje, como en Phantom Tracks) salen una sola vez.
  const translate = trackerOpts.translate ?? ((t: string) => t)
  const lastLines = (tracker.lastLines.length ? tracker.lastLines : tracker.lastStepText ? [tracker.lastStepText] : [])
    .map(translate)
    .filter((line, i, all) => !!line && line !== all[i - 1])

  try {
    if (stuck) return { ok: false, lastLines, logFile, message: 'La preparación llevaba una hora sin imprimir nada ni usar el procesador y la he parado.' }
    if (ctrl.signal.aborted) return { ok: false, cancelled: true, message: 'Preparación cancelada.', lastLines, logFile }
    if (code !== 0)
      return {
        ok: false,
        code: code ?? undefined,
        wrongInput: tracker.wrongInput,
        lastLines,
        logFile,
        message: (code !== null && prep.exit_codes?.[String(code)]) || `El paso de preparación terminó con el código ${code}.`
      }

    const done = (prep.done ?? []).map((d) => expandPath(d, ctx)).filter((d): d is string => !!d)
    // Ficheros de `done` que no se han escrito en esta preparación (los de la anterior no cuentan).
    const notRewritten = async (): Promise<string[]> => {
      const out: string[] = []
      for (const f of done) {
        const st = await stat(f).catch(() => null)
        if (!st || st.mtimeMs < started - 2000) out.push(f)
      }
      return out
    }
    const missing = async (): Promise<string[]> => {
      const out: string[] = []
      for (const f of done) if (!(await exists(f))) out.push(f)
      return out
    }
    const names = (files: string[]): string => files.map((f) => basename(f)).join(', ')

    if (done.length && !tracker.alreadyBuilt && (await notRewritten()).length) {
      // ¿Ha dejado algo trabajando? Si no, el paso ya terminó del todo: si los ficheros están
      // (el juego ya estaba construido y no hacía falta rehacerlo), está listo.
      let s = await family.sample()
      let alive = s?.alive.filter((p) => p.pid !== child.pid) ?? []
      if (!alive.length && openPipes > 0) {
        await sleep(1500) // da tiempo a que se cierre la tubería si solo era el final de la salida
        s = await family.sample()
        alive = s?.alive.filter((p) => p.pid !== child.pid) ?? []
      }
      if (!alive.length && openPipes === 0) {
        const miss = await missing()
        if (miss.length) return { ok: false, lastLines, logFile, message: `La preparación terminó, pero no ha dejado ${names(miss)}. Vuelve a prepararlo.` }
        log.write('· Los ficheros de «done» ya estaban de antes: el juego ya estaba construido.\n')
      } else {
        // Pasó el testigo: esperamos mientras lo que dejó en marcha imprima o use la CPU.
        phase = 'handoff'
        log.write(`· Sigue trabajando: ${family.names(child.pid).join(', ') || 'algo que heredó su salida'}\n`)
        for (;;) {
          waitingFor = family.names(child.pid)
          publish(true)
          if (ctrl.signal.aborted) return { ok: false, cancelled: true, message: 'Preparación cancelada.', lastLines, logFile }
          if (!(await notRewritten()).length) break
          await sleep(3000)
          s = await family.sample()
          if (s?.active) lastActivity = Date.now()
          alive = s?.alive.filter((p) => p.pid !== child.pid) ?? alive
          if (s && !alive.length && openPipes === 0) {
            if (!(await notRewritten()).length) break
            if (!(await missing()).length) {
              log.write('· Terminó todo sin reescribir los ficheros de «done»; ya estaban de antes.\n')
              break
            }
            return { ok: false, lastLines, logFile, message: 'El programa de preparación terminó, pero los ficheros que construía nunca aparecieron.' }
          }
          if (Date.now() - lastActivity > 10 * 60_000)
            return { ok: false, lastLines, logFile, message: 'Lo que dejó en marcha la preparación lleva 10 minutos sin hacer nada y los ficheros que construía no aparecen.' }
        }
      }
    }

    const seconds = Math.round((Date.now() - started) / 1000)
    // Al reconstruir sin tu copia se recuerda lo de antes (copia, actualización, DLC) para la próxima vez.
    const keep: Record<string, string> = fromKept ? { ...(game.inputs ?? {}) } : {}
    await store.updateGame(id, {
      inputs: { ...keep, ...inputs },
      prepareOptions: ticked.map((o) => o.id),
      preparedTag: game.tag ?? 'local',
      ...(seconds >= 60 ? { lastBuildSeconds: seconds } : {})
    })
    log.write(`· Listo en ${seconds} s\n`)
    toast('success', 'Juego preparado. ¡Listo para jugar!')
    if (prep.after) toast('info', prep.after)
    return { ok: true }
  } finally {
    sampling = false
    clearInterval(ticker)
    family.dispose() // la muestra que quede a medias se resuelve sola (null) al cerrar PowerShell
    void sampler
    log.end()
    endTask(id)
    await rmrf(tmp).catch(() => undefined)
    stateChanged()
  }
}

/** Tu copia y lo que va con ella (actualización, DLC): al reconstruir sin tu copia no se vuelven a pasar. */
function partOfCopy(inp: RLInput): boolean {
  return inp.id === 'game' || inp.role === 'update' || inp.role === 'dlc' || inp.id === 'update' || inp.id === 'dlc'
}

/**
 * Después de actualizar, el juego se prepara solo con lo que elegiste la última vez: mientras tu copia siga
 * donde estaba, no hay que volver a elegirla. Si falta algo (la moviste, o la versión nueva pide otro
 * fichero), se queda en «Falta prepararlo», un aviso dice qué y la ventana de preparar sale ya rellenada.
 */
export async function prepareAfterUpdate(id: string): Promise<void> {
  const game = store.game(id)
  // La primera vez se elige en la ventana de preparar: aquí solo se repite lo que ya funcionó.
  if (!game?.installDir || !game.preparedTag) return
  const entry = await getEntry(id)
  const manifest = await gameManifest(game.installDir, entry, game)
  if (!manifest?.prepare || !(await needsPrepare(manifest, game))) return
  const inputs = { ...(game.inputs ?? {}) }
  // Igual que la ventana: si la preparación anterior guardó lo que necesita de tu copia, se reconstruye sin ella.
  if (await rebuildsWithoutCopy(manifest, game)) for (const inp of manifest.inputs ?? []) if (partOfCopy(inp)) delete inputs[inp.id]
  const r = await runPrepare(id, inputs, game.prepareOptions)
  if (r.ok || r.cancelled) return
  toast('info', `${entry.name} ya tiene la versión nueva, pero no he podido prepararlo solo. ${r.wrongInput?.reason ?? r.message ?? ''} Pulsa «Preparar».`.replace(/\s+/g, ' '))
}
