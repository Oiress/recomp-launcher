import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { readdir, readFile, readlink } from 'node:fs/promises'
import { parseEnviron, parseProcStat } from './platformcore'

/**
 * Procesos de Windows y «familias» de procesos: todo lo que lanza un programa,
 * aunque él ya haya terminado (un paso de preparación que deja la compilación
 * trabajando en otro programa y se cierra).
 *
 * Arrancar PowerShell cuesta más de un segundo, así que la familia usa una
 * sesión que se queda abierta mientras dura la preparación: cada consulta tarda
 * décimas y se puede mirar muy a menudo al principio, que es cuando un programa
 * lanza otro y se cierra.
 */

export interface Proc {
  pid: number
  ppid: number
  /** Hora de creación como FILETIME (100 ns desde 1601), para distinguir PIDs reutilizados. */
  created: number
  /** Tiempo de CPU acumulado (100 ns). */
  cpu: number
  name: string
  path: string
  /** Línea de órdenes (vacía si Windows no la da, p. ej. de programas con más permisos). */
  cmd: string
  /** Solo en Linux: su entorno (para reconocer los procesos de un prefijo de Proton). */
  env?: Record<string, string>
}

const isLinux = process.platform === 'linux'

/** En Linux: cuándo arrancó el equipo (ms), para pasar el «starttime» de /proc a una hora. */
let bootMs: number | undefined
async function linuxBootMs(): Promise<number> {
  if (bootMs !== undefined) return bootMs
  const m = /^btime\s+(\d+)/m.exec(await readFile('/proc/stat', 'utf8').catch(() => ''))
  bootMs = m ? Number(m[1]) * 1000 : 0
  return bootMs
}

/** Tics por segundo de /proc (USER_HZ): 100 en Linux en x86 y ARM. */
const HZ = 100

/** Los procesos de /proc que se pueden leer (los del usuario), como los de Windows. */
async function linuxList(withEnv: boolean): Promise<Proc[]> {
  const boot = await linuxBootMs()
  const pids = (await readdir('/proc').catch(() => [] as string[])).filter((d) => /^\d+$/.test(d))
  const out: Proc[] = []
  await Promise.all(
    pids.map(async (pid) => {
      const st = parseProcStat(await readFile(`/proc/${pid}/stat`, 'utf8').catch(() => ''))
      if (!st) return
      const path = (await readlink(`/proc/${pid}/exe`).catch(() => '')).replace(/ \(deleted\)$/, '')
      const cmd = (await readFile(`/proc/${pid}/cmdline`, 'utf8').catch(() => '')).split('\0').filter(Boolean).join(' ')
      const env = withEnv && path ? parseEnviron(await readFile(`/proc/${pid}/environ`, 'utf8').catch(() => '')) : undefined
      out.push({
        pid: st.pid,
        ppid: st.ppid,
        created: toFileTime(boot + (st.starttime * 1000) / HZ),
        cpu: (st.utime + st.stime) * (10_000_000 / HZ),
        name: st.comm,
        path,
        cmd,
        env
      })
    })
  )
  return out
}

const QUERY =
  'Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,CreationDate,KernelModeTime,UserModeTime,Name,ExecutablePath,CommandLine | ' +
  "ForEach-Object { '{0}|{1}|{2}|{3}|{4}|{5}|{6}' -f $_.ProcessId, $_.ParentProcessId, $(if ($_.CreationDate) { $_.CreationDate.ToFileTimeUtc() } else { 0 }), ([uint64]$_.KernelModeTime + [uint64]$_.UserModeTime), $_.Name, $_.ExecutablePath, ($_.CommandLine -replace '[\\r\\n]+', ' ') }"
const END = '<<RL-END>>'

function parse(text: string): Proc[] {
  const out: Proc[] = []
  for (const line of text.split(/\r?\n/)) {
    const [pid, ppid, created, cpu, name, path, ...rest] = line.split('|')
    if (!pid || !/^\d+$/.test(pid.trim())) continue
    out.push({ pid: Number(pid), ppid: Number(ppid), created: Number(created) || 0, cpu: Number(cpu) || 0, name: name ?? '', path: (path ?? '').trim(), cmd: rest.join('|').trim() })
  }
  return out
}

/** Una consulta suelta (en Windows, arranca PowerShell). */
export function listProcesses(): Promise<Proc[] | null> {
  if (isLinux) return linuxList(false).catch(() => null)
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', `[Console]::OutputEncoding = [Text.Encoding]::UTF8; ${QUERY}`],
      { windowsHide: true, timeout: 25_000, maxBuffer: 32 * 1024 * 1024, encoding: 'utf8' },
      (err, stdout) => resolve(err ? null : parse(String(stdout)))
    )
  })
}

/** PowerShell abierto que responde consultas de procesos al momento. */
class PsSession {
  private ps?: ChildProcessWithoutNullStreams
  private buf = ''
  private waiting: ((text: string | null) => void)[] = []
  private dead = false

  constructor() {
    try {
      this.ps = spawn('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', '-'], {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe']
      })
    } catch {
      this.dead = true
      return
    }
    this.ps.stdout.setEncoding('utf8')
    this.ps.stdout.on('data', (d: string) => {
      this.buf += d
      for (let i = this.buf.indexOf(END); i >= 0; i = this.buf.indexOf(END)) {
        const chunk = this.buf.slice(0, i)
        this.buf = this.buf.slice(i + END.length)
        this.waiting.shift()?.(chunk)
      }
    })
    this.ps.stderr.on('data', () => undefined)
    const fail = (): void => {
      this.dead = true
      for (const w of this.waiting.splice(0)) w(null)
    }
    this.ps.on('exit', fail)
    this.ps.on('error', fail)
    this.ps.stdin.on('error', fail)
    this.ps.stdin.write('[Console]::OutputEncoding = [Text.Encoding]::UTF8\n')
  }

  run(command: string, timeoutMs = 15_000): Promise<string | null> {
    if (this.dead || !this.ps) return Promise.resolve(null)
    return new Promise((resolve) => {
      let settled = false
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        const i = this.waiting.indexOf(done)
        if (i >= 0) this.waiting.splice(i, 1, () => undefined) // la respuesta, si llega, se descarta
        resolve(null)
      }, timeoutMs)
      const done = (text: string | null): void => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve(text)
      }
      this.waiting.push(done)
      this.ps!.stdin.write(`${command}; '${END}'\n`)
    })
  }

  close(): void {
    this.dead = true
    try {
      this.ps?.stdin.end()
      this.ps?.kill()
    } catch {
      /* ya cerrado */
    }
  }
}

const key = (p: Proc): string => `${p.pid}:${p.created}`
const toFileTime = (ms: number): number => (ms + 11_644_473_600_000) * 10_000

export interface FamilySample {
  /** Procesos de la familia que siguen abiertos. */
  alive: Proc[]
  /** Ha usado CPU desde la muestra anterior. */
  active: boolean
}

export class ProcessFamily {
  private readonly session?: PsSession = isLinux ? undefined : new PsSession()
  private readonly known = new Map<string, Proc>()
  private readonly dir?: string
  /** Con Proton: el prefijo del juego. Lo que corre en él es de la familia (Wine abre sus programas aparte). */
  private readonly compatData?: string
  private rootPid?: number
  private since = 0
  private lastCpu = -1
  private lastAlive: Proc[] = []
  private busy?: Promise<FamilySample | null>

  /**
   * @param dir carpeta del juego: los programas de ahí abiertos después de empezar también cuentan
   * @param compatData con Proton, el prefijo del juego
   */
  constructor(dir?: string, compatData?: string) {
    if (isLinux) this.dir = dir ? `${dir.replace(/\/+$/, '')}/` : undefined
    else this.dir = dir ? `${dir.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase()}\\` : undefined
    this.compatData = compatData?.replace(/\/+$/, '')
  }

  /** Lista de procesos: en Linux, de /proc; en Windows, de la sesión de PowerShell. */
  private async list(timeoutMs?: number): Promise<Proc[] | null> {
    if (isLinux) return linuxList(true).catch(() => null)
    const text = await this.session!.run(QUERY, timeoutMs)
    return text === null ? null : parse(text)
  }

  /** ¿Corre en el prefijo de Proton del juego? */
  private inPrefix(p: Proc): boolean {
    if (!this.compatData || !p.env) return false
    const pfx = `${this.compatData}/pfx`
    return p.env.STEAM_COMPAT_DATA_PATH?.replace(/\/+$/, '') === this.compatData || p.env.WINEPREFIX?.replace(/\/+$/, '') === pfx
  }

  /**
   * Espera a que PowerShell esté listo (hasta unos segundos); sin él, la familia no sabe nada.
   * Hace ya una consulta de verdad: la primera carga lo necesario y tarda medio segundo o más,
   * y es justo al principio cuando no hay que perderse a un programa que lanza otro y se cierra.
   */
  async ready(): Promise<boolean> {
    return (await this.list(20_000)) !== null
  }

  /** El programa lanzado y cuándo empezó (ms). */
  setRoot(pid: number | undefined, startedAt: number): void {
    this.rootPid = pid
    this.since = toFileTime(startedAt - 2000)
  }

  /** Una muestra (si ya hay una en marcha, devuelve esa). */
  sample(): Promise<FamilySample | null> {
    this.busy ??= this.take().finally(() => {
      this.busy = undefined
    })
    return this.busy
  }

  private async take(): Promise<FamilySample | null> {
    const list = await this.list()
    if (list === null) return null
    const slashes = (t: string): string => (isLinux ? t : t.toLowerCase().replace(/\//g, '\\'))
    const inDir = (path: string): boolean => !!this.dir && (isLinux ? path.startsWith(this.dir) : path.toLowerCase().startsWith(this.dir))
    for (let added = true; added; ) {
      added = false
      for (const p of list) {
        if (this.known.has(key(p)) || p.pid === process.pid) continue
        const isRoot = p.pid === this.rootPid && p.created >= this.since
        const childOfKnown = [...this.known.values()].some((q) => q.pid === p.ppid && q.created <= p.created)
        const fromDir = p.created >= this.since && (inDir(p.path) || this.inPrefix(p))
        // Huérfano que trabaja con la carpeta del juego: lo lanzó algo que ya se cerró (y que quizá
        // no llegamos a ver). Uno que abre la persona (su padre, el Explorador, sigue vivo) no cuenta.
        const orphanOnDir =
          !!this.dir &&
          p.created >= this.since &&
          slashes(p.cmd).includes(this.dir.slice(0, -1)) &&
          !list.some((q) => q.pid === p.ppid && q.created <= p.created)
        if (isRoot || childOfKnown || fromDir || orphanOnDir) {
          this.known.set(key(p), p)
          added = true
        }
      }
    }
    // conhost (Windows) y wineserver (Proton) no trabajan para el paso: acompañan a los que sí.
    const alive = list.filter((p) => this.known.has(key(p)) && !/^(conhost\.exe|wineserver)$/i.test(p.name))
    const cpu = alive.reduce((s, p) => s + p.cpu, 0)
    const active = this.lastCpu < 0 || cpu !== this.lastCpu
    this.lastCpu = cpu
    this.lastAlive = alive
    return { alive, active }
  }

  /** Nombres de los programas que siguen trabajando (sin repetir). */
  names(exceptPid?: number): string[] {
    return [...new Set(this.lastAlive.filter((p) => p.pid !== exceptPid).map((p) => p.name))]
  }

  /** Cierra todo lo que siga abierto de la familia (mira antes quién queda). */
  async killAll(): Promise<void> {
    await this.sample().catch(() => null)
    for (const p of this.lastAlive) {
      if (isLinux) {
        try {
          process.kill(p.pid, 'SIGKILL')
        } catch {
          /* ya no está */
        }
      } else execFile('taskkill', ['/PID', String(p.pid), '/T', '/F'], { windowsHide: true }, () => undefined)
    }
  }

  dispose(): void {
    this.session?.close()
  }
}
