import { spawn, execFile, type ChildProcess } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { mkdir, stat, statfs } from 'node:fs/promises'
import { dirname, isAbsolute, join } from 'node:path'
import { app } from 'electron'
import type { PlayResult, PrepareResult, RecompManifest } from '@shared/types'
import { getEntry } from './catalog'
import { listCloud, pushLibrary, pushSaves, restoreFromCloud, syncVerdict } from './cloud'
import { applyLaunchConfig, settingArgs } from './config'
import { abortControllerFor, busy, endTask, setTask, stateChanged, toast } from './events'
import { expand, expandPath, findExecutables, loadManifest, makeCtx, needsPrepare, programList, resolveProgram } from './manifest'
import { paths } from './paths'
import { createSnapshot } from './saves'
import { store } from './store'
import { errorMessage, exists, rmrf, sleep } from './util'

/* ------------------------------ sesiones ------------------------------ */

interface Session {
  pid: number
  startedAt: number
  installDir: string
  manifest?: RecompManifest
}
const sessions = new Map<string, Session>()

export function isRunning(id: string): boolean {
  return sessions.has(id)
}

export function runningIds(): string[] {
  return [...sessions.keys()]
}

function launcherEnv(installDir: string, manifest: RecompManifest | undefined): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    // Contrato abierto de RecompLauncher: el recomp sabe que un launcher gestiona
    // sus actualizaciones y no debe actualizarse solo.
    RECOMPLAUNCHER: '1',
    RECOMPLAUNCHER_VERSION: app.getVersion(),
    RECOMPLAUNCHER_MODE: 'desktop',
    RECOMPLAUNCHER_PAD: 'xbox'
  }
  if (manifest) env.RECOMPLAUNCHER_DATA = join(installDir, 'recompdata')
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
 */
function programsOpenIn(dir: string): Promise<string[]> {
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
  const open = await programsOpenIn(dir)
  if (open.length) throw new Error(`${await openMessage(id, open)} ${closeIt(open)} antes de ${action}.`)
}

async function waitForGameToClose(dir: string): Promise<void> {
  // El primer proceso puede ser un lanzador que abre el juego y se cierra.
  await sleep(2500)
  for (;;) {
    if (!(await programsOpenIn(dir)).length) return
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

  const msg = code !== null ? s.manifest?.exit_codes?.[String(code)] : undefined
  if (msg && msg !== 'ok') toast('error', msg)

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
  if (store.settings.cloud.enabled) void pushLibrary().catch(() => undefined)
}

export interface PlayOptions {
  /** Qué hacer si la nube tiene otra partida: usar la de la nube o seguir con la local. */
  cloudChoice?: 'cloud' | 'local'
}

export async function play(id: string, opts: PlayOptions = {}): Promise<PlayResult> {
  try {
    const game = store.game(id)
    if (!game?.installDir) return { ok: false, reason: 'error', message: 'El juego no está instalado.' }
    if (sessions.has(id)) return { ok: false, reason: 'error', message: 'El juego ya se está ejecutando.' }
    if (busy(id)) return { ok: false, reason: 'error', message: 'Espera a que termine la tarea en curso.' }
    if (!(await exists(game.installDir))) return { ok: false, reason: 'error', message: `No encuentro la carpeta ${game.installDir}.` }
    const openCheck = programsOpenIn(game.installDir)
    const entry = await getEntry(id)
    const manifest = await loadManifest(game.installDir)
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

    // ¿Qué programa?
    const ctx = makeCtx(game.installDir, game.inputs)
    let program: string | undefined
    if (game.exeOverride) program = isAbsolute(game.exeOverride) ? game.exeOverride : join(game.installDir, game.exeOverride)
    program ??= await resolveProgram(game.installDir, programList(manifest?.start?.program))
    program ??= await resolveProgram(game.installDir, entry.exe ?? [])
    if (!program) {
      const candidates = await findExecutables(game.installDir)
      if (candidates.length === 1) program = join(game.installDir, candidates[0])
      else return { ok: false, reason: 'pick-exe', candidates }
    }

    const args: string[] = []
    for (const a of manifest?.start?.args ?? []) {
      const v = expand(a, ctx)
      if (v !== null) args.push(v)
    }
    args.push(...(await settingArgs(id, manifest)))
    if (game.launchArgs) args.push(...splitArgs(game.launchArgs))

    const env = launcherEnv(game.installDir, manifest)
    for (const [k, v] of Object.entries(manifest?.start?.env ?? {})) {
      const val = expand(v, ctx)
      if (val !== null && /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && k.toUpperCase() !== 'PATH') env[k] = val
    }
    if (manifest) await mkdir(join(game.installDir, 'recompdata'), { recursive: true })
    await applyLaunchConfig(id)

    const isScript = /\.(bat|cmd)$/i.test(program)
    const child: ChildProcess = isScript
      ? spawn('cmd.exe', ['/c', program, ...args], { cwd: dirname(program), env, detached: true, stdio: 'ignore', windowsHide: false })
      : spawn(program, args, { cwd: dirname(program), env, detached: true, stdio: 'ignore' })
    await new Promise<void>((resolve, reject) => {
      child.once('spawn', () => resolve())
      child.once('error', reject)
    })
    child.unref()
    sessions.set(id, { pid: child.pid ?? 0, startedAt: Date.now(), installDir: game.installDir, manifest })
    store.library.lastGameId = id
    await store.updateGame(id, { lastPlayed: new Date().toISOString() })
    stateChanged()

    child.once('exit', (code) => {
      void waitForGameToClose(game.installDir).then(() => endSession(id, code))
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
  execFile('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }, () => undefined)
}

export async function runPrepare(id: string, picked: Record<string, string>): Promise<PrepareResult> {
  const game = store.game(id)
  if (!game?.installDir) return { ok: false, message: 'El juego no está instalado.' }
  if (busy(id)) return { ok: false, message: 'Ya hay una tarea en curso para este juego.' }
  try {
    await ensureGameClosed(id, 'prepararlo')
  } catch (err) {
    return { ok: false, message: errorMessage(err) }
  }
  const manifest = await loadManifest(game.installDir)
  const prep = manifest?.prepare
  if (!prep) return { ok: false, message: 'Este recomp no tiene paso de preparación.' }

  const inputs: Record<string, string> = {}
  for (const [k, v] of Object.entries({ ...(game.inputs ?? {}), ...picked })) if (v) inputs[k] = v
  // Comprueba que estén los inputs obligatorios (con keeps_copy, el juego puede faltar).
  for (const inp of manifest.inputs ?? []) {
    if (inp.optional || inputs[inp.id]) continue
    if (inp.role === 'key' || inp.shared) continue
    if (inp.id === 'game' && prep.keeps_copy) continue
    return { ok: false, wrongInput: { id: inp.id, reason: 'Falta elegir este fichero.' } }
  }

  const ctx = makeCtx(game.installDir, inputs)
  const program = await resolveProgram(game.installDir, programList(prep.program))
  if (!program) return { ok: false, message: 'No encuentro el programa de preparación en la carpeta del juego.' }
  const args: string[] = []
  for (const a of prep.args ?? []) {
    const v = expand(a, ctx)
    if (v !== null) args.push(v)
  }
  const tmp = join(game.installDir, '.recomplauncher-tmp')
  await rmrf(tmp)
  await mkdir(tmp, { recursive: true })
  await mkdir(ctx.data, { recursive: true })
  try {
    const fs = await statfs(game.installDir)
    if (fs.bavail * fs.bsize < 1024 ** 3) return { ok: false, message: 'Necesitas al menos 1 GB libre en el disco del juego.' }
  } catch {
    /* sin datos de espacio: seguimos */
  }
  const env = launcherEnv(game.installDir, manifest)
  env.RECOMPLAUNCHER_DATA = ctx.data
  env.TEMP = tmp
  env.TMP = tmp
  env.TMPDIR = tmp
  for (const [k, v] of Object.entries(prep.env ?? {})) {
    const val = expand(v, ctx)
    if (val !== null) env[k] = val
  }

  await mkdir(paths.logs(), { recursive: true })
  const log = createWriteStream(join(paths.logs(), `${id}-preparacion.log`))
  log.write(`> ${program} ${args.join(' ')}\n`)
  const label = prep.label ?? 'Preparando el juego'
  const ctrl = abortControllerFor(id)
  setTask({ gameId: id, kind: 'prepare', label, progress: 0, detail: 'Empezando…', cancellable: true }, true)

  const started = Date.now()
  const lastLines: string[] = []
  let wrongInput: PrepareResult['wrongInput']
  let alreadyBuilt = false
  let progress = 0
  let lastActivity = Date.now()

  const child = spawn(program, args, { cwd: game.installDir, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
  ctrl.signal.addEventListener('abort', () => killTree(child.pid))

  const onLine = (line: string): void => {
    lastActivity = Date.now()
    const clean = line.replace(/\x1b\[[0-9;]*m/g, '').trimEnd()
    if (!clean) return
    log.write(`${clean}\n`)
    const p = /^progress\s+([0-9.]+)\s*(.*)$/i.exec(clean)
    if (p) {
      progress = Math.max(0, Math.min(1, Number(p[1]) || 0))
      if (/already built/i.test(p[2])) alreadyBuilt = true
      setTask({ gameId: id, kind: 'prepare', label, progress, detail: p[2] || undefined, cancellable: true })
      return
    }
    const w = /^wrong-input\s+(\S+)\s+(.*)$/i.exec(clean)
    if (w) {
      wrongInput = { id: w[1], reason: w[2] }
      return
    }
    lastLines.push(clean)
    if (lastLines.length > 10) lastLines.shift()
    setTask({ gameId: id, kind: 'prepare', label, progress, detail: clean.slice(0, 160), cancellable: true })
  }
  const pipeLines = (stream: NodeJS.ReadableStream | null): void => {
    let buf = ''
    stream?.setEncoding?.('utf8')
    stream?.on('data', (d: string) => {
      buf += d
      const parts = buf.split(/\r?\n|\r/)
      buf = parts.pop() ?? ''
      parts.forEach(onLine)
    })
    stream?.on('end', () => buf && onLine(buf))
  }
  pipeLines(child.stdout)
  pipeLines(child.stderr)

  const code = await new Promise<number | null>((resolve) => {
    child.on('error', (err) => {
      lastLines.push(errorMessage(err))
      resolve(-1)
    })
    child.on('exit', (c) => resolve(c))
  })
  log.write(`< código de salida ${code}\n`)

  try {
    if (ctrl.signal.aborted) return { ok: false, message: 'Preparación cancelada.', lastLines }
    if (code !== 0) return { ok: false, code: code ?? undefined, wrongInput, lastLines, message: `El paso de preparación terminó con el código ${code}.` }

    // El paso puede "pasar el testigo" a otro programa: esperamos a sus ficheros `done`.
    const done = (prep.done ?? []).map((d) => expandPath(d, ctx)).filter((d): d is string => !!d)
    if (done.length && !alreadyBuilt) {
      setTask({ gameId: id, kind: 'prepare', label, progress: null, detail: 'Terminando de construir…', cancellable: true }, true)
      for (;;) {
        if (ctrl.signal.aborted) return { ok: false, message: 'Preparación cancelada.', lastLines }
        let all = true
        for (const f of done) {
          const st = await stat(f).catch(() => null)
          if (!st || st.mtimeMs < started - 5000) {
            all = false
            break
          }
        }
        if (all) break
        if (Date.now() - lastActivity > 3 * 3600_000)
          return { ok: false, lastLines, message: 'El programa de preparación terminó, pero los ficheros que construía nunca aparecieron.' }
        await sleep(3000)
      }
    }
    await store.updateGame(id, { inputs, preparedTag: game.tag ?? 'local' })
    toast('success', 'Juego preparado. ¡Listo para jugar!')
    return { ok: true }
  } finally {
    log.end()
    endTask(id)
    await rmrf(tmp).catch(() => undefined)
    stateChanged()
  }
}
