/**
 * El sistema donde corre el launcher: Windows o Linux. En Linux, cada juego se instala con su versión para Linux
 * («native») o con la de Windows, que se abre con Proton («proton»): ver platformcore.ts, que es la parte que se
 * prueba con Node.
 */
import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { open, readdir, readFile, readlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { app } from 'electron'
import type { InstalledGame, PlatformInfo, ProtonInfo } from '@shared/types'
import {
  appImageRuntimeKind,
  belongsToGame,
  elfEnd,
  findProtons,
  guestPath,
  parseEnviron,
  parseProcStat,
  prefixDirs,
  protonCommand,
  xdgDirs,
  type ProtonInstall,
  type Variant
} from './platformcore'
import { store } from './store'

export const isLinux = process.platform === 'linux'
export const isWindows = process.platform === 'win32'

/** Las carpetas del usuario en este sistema, para {config}, {local}, {documents} y {home}. */
export interface HostDirs {
  config: string
  local: string
  documents: string
  home: string
}

function documentsDir(): string {
  try {
    return app.getPath('documents')
  } catch {
    return join(homedir(), 'Documents')
  }
}

/** Las de este equipo: en Windows, %APPDATA% y %LOCALAPPDATA%; en Linux, ~/.config y ~/.local/share. */
export function systemDirs(): HostDirs {
  if (isLinux) {
    const xdg = xdgDirs(process.env, homedir())
    return { config: xdg.config, local: xdg.data, documents: documentsDir(), home: homedir() }
  }
  return {
    config: app.getPath('appData'),
    local: process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'),
    documents: documentsDir(),
    home: homedir()
  }
}

/** Cómo está instalado un juego en este sistema: en Windows, siempre como siempre (sin variante). */
export function variantOf(game: Pick<InstalledGame, 'variant'> | undefined): Variant | undefined {
  if (!isLinux) return undefined
  return game?.variant ?? 'native'
}

/**
 * El prefijo de Proton de un juego (STEAM_COMPAT_DATA_PATH): uno por juego, en ~/.local/share/recomp-launcher/proton.
 * No va en la biblioteca: si la cambias de sitio, sus partidas (que están dentro) no se pierden.
 */
export function compatDataDir(gameId: string): string {
  return join(xdgDirs(process.env, homedir()).data, 'recomp-launcher', 'proton', gameId)
}

/**
 * Las carpetas que ve el juego. Con Proton, las de Windows dentro de su prefijo: así las `saves` del PC
 * ({config}/…, {local}/…) son las mismas rutas y las copias van y vienen sin cambiar nada.
 */
export function gameDirs(gameId: string, game: Pick<InstalledGame, 'variant'> | undefined): HostDirs {
  if (variantOf(game) === 'proton') {
    const p = prefixDirs(compatDataDir(gameId))
    return { config: p.roaming, local: p.local, documents: p.documents, home: p.home }
  }
  return systemDirs()
}

/* ------------------------------------------------------------------ */
/* Proton                                                             */
/* ------------------------------------------------------------------ */

let protonCache: { at: number; list: ProtonInstall[] } | undefined

/** Los Proton instalados (se vuelven a buscar cada minuto, o al pedirlo). */
export async function protons(force = false): Promise<ProtonInstall[]> {
  if (!isLinux) return []
  if (!force && protonCache && Date.now() - protonCache.at < 60_000) return protonCache.list
  const list = await findProtons(homedir(), store.settings.proton?.extraDirs ?? [])
  protonCache = { at: Date.now(), list }
  return list
}

/** El Proton que se usa: el elegido en Ajustes, si sigue instalado; si no, el primero. */
export async function chosenProton(): Promise<ProtonInstall | undefined> {
  const list = await protons()
  const dir = store.settings.proton?.dir
  return (dir ? list.find((p) => p.dir === dir) : undefined) ?? list[0]
}

const info = (p: ProtonInstall): ProtonInfo => ({ name: p.name, dir: p.dir, kind: p.kind })

export async function platformInfo(force = false): Promise<PlatformInfo> {
  if (isWindows) return { os: 'win32' }
  if (!isLinux) return { os: 'other' }
  const list = await protons(force)
  const chosen = await chosenProton()
  return { os: 'linux', protons: list.map(info), proton: chosen ? info(chosen) : undefined }
}

export const NO_PROTON =
  'Este juego solo tiene versión de Windows y se abre con Proton, pero no encuentro ninguno. Instálalo desde Steam (Proton, en la biblioteca, apartado Herramientas) o pon GE-Proton en compatibilitytools.d, y vuelve a intentarlo.'

/* ------------------------------------------------------------------ */
/* Abrir programas                                                    */
/* ------------------------------------------------------------------ */

/** ¿Es un binario de Linux (ELF)? */
export async function isElf(path: string): Promise<boolean> {
  const fh = await open(path, 'r').catch(() => null)
  if (!fh) return false
  try {
    const buf = Buffer.alloc(4)
    await fh.read(buf, 0, 4, 0)
    return buf[0] === 0x7f && buf.toString('latin1', 1, 4) === 'ELF'
  } finally {
    await fh.close()
  }
}

/** ¿Están las bibliotecas de FUSE 2 que necesitan los AppImage de siempre? (Ubuntu 22.04 y siguientes no las traen.) */
let fuse2: boolean | undefined
function hasFuse2(): boolean {
  fuse2 ??= [
    '/usr/lib/x86_64-linux-gnu/libfuse.so.2',
    '/usr/lib/aarch64-linux-gnu/libfuse.so.2',
    '/usr/lib64/libfuse.so.2',
    '/usr/lib/libfuse.so.2',
    '/lib/x86_64-linux-gnu/libfuse.so.2',
    '/lib64/libfuse.so.2'
  ].some((p) => existsSync(p))
  return fuse2
}

/** ¿Hay un fusermount (o fusermount3) con setuid en el PATH (o en /usr/bin o /bin)? Sin setuid no puede montar. */
function hasFusermount(...names: string[]): boolean {
  const dirs = [...(process.env.PATH ?? '').split(':').filter(Boolean), '/usr/bin', '/bin']
  return names.some((n) =>
    dirs.some((d) => {
      try {
        return (statSync(join(d, n)).mode & 0o4000) !== 0
      } catch {
        return false
      }
    })
  )
}

/** El runtime de un AppImage (ver `appImageRuntimeKind`), o nada si no es un ELF que se sepa leer. */
async function appImageRuntime(file: string): Promise<'fuse2' | 'static' | undefined> {
  const fh = await open(file, 'r')
  try {
    const head = Buffer.alloc(64)
    await fh.read(head, 0, 64, 0)
    const end = elfEnd(head)
    if (!end || end > 16 * 1024 * 1024) return undefined
    const runtime = Buffer.alloc(end)
    await fh.read(runtime, 0, end, 0)
    return appImageRuntimeKind(runtime)
  } finally {
    await fh.close()
  }
}

/**
 * ¿Se puede abrir este AppImage montándolo con FUSE? Hace falta /dev/fuse, un fusermount con setuid (el runtime nuevo
 * busca fusermount o fusermount3) y, con el de siempre, libfuse.so.2. Si no (en algunas Steam Deck no hay un fusermount
 * que valga), se abre descomprimiéndose cada vez (APPIMAGE_EXTRACT_AND_RUN): tarda más y ocupa sitio en /tmp mientras
 * está abierto, pero funciona.
 */
export async function appImageMounts(file: string): Promise<boolean> {
  if (!existsSync('/dev/fuse') || !hasFusermount('fusermount', 'fusermount3')) return false
  const runtime = await appImageRuntime(file).catch(() => undefined)
  return runtime === 'static' || hasFuse2()
}

export interface GameSpawn {
  child: ChildProcess
  /** Con Proton: el prefijo del juego (sus procesos se reconocen por él). */
  compatData?: string
}

/**
 * Abre un programa del juego. En Windows y con la versión para Linux, tal cual (un .bat o .cmd de Windows, por
 * cmd.exe). Con Proton, por el script `proton` del Proton elegido, con el prefijo del juego. `args` van ya como
 * los ve el programa (con Proton, rutas de Windows: ver `gameCtx`).
 */
export async function spawnGameProgram(gameId: string, game: Pick<InstalledGame, 'variant'> | undefined, program: string, args: string[], opts: SpawnOptions): Promise<GameSpawn> {
  if (variantOf(game) === 'proton') {
    const proton = await chosenProton()
    if (!proton) throw new Error(NO_PROTON)
    const compatData = compatDataDir(gameId)
    await import('node:fs/promises').then((fs) => fs.mkdir(compatData, { recursive: true }))
    const cmd = protonCommand({ proton, compatData, program, args })
    const env = { ...(opts.env ?? process.env), ...cmd.env }
    return { child: spawn(cmd.command, cmd.args, { ...opts, env }), compatData }
  }
  if (isWindows && /\.(bat|cmd)$/i.test(program)) {
    const q = (a: string): string => (a === '' || /[\s"&|<>^()%!,;=]/.test(a) ? `"${a.replace(/"/g, '""')}"` : a)
    return { child: spawn('cmd.exe', ['/d', '/s', '/c', `"${[q(program), ...args.map(q)].join(' ')}"`], { ...opts, windowsVerbatimArguments: true }) }
  }
  if (isLinux && /\.appimage$/i.test(program) && !(await appImageMounts(program))) {
    return { child: spawn(program, args, { ...opts, env: { ...(opts.env ?? process.env), APPIMAGE_EXTRACT_AND_RUN: '1' } }) }
  }
  if (isLinux && /\.sh$/i.test(program)) return { child: spawn('/bin/sh', [program, ...args], opts) }
  return { child: spawn(program, args, opts) }
}

/** Con Proton, cómo ve el programa una ruta de Linux; en lo demás, igual. */
export function guestFor(game: Pick<InstalledGame, 'variant'> | undefined): ((p: string) => string) | undefined {
  return variantOf(game) === 'proton' ? guestPath : undefined
}

/* ------------------------------------------------------------------ */
/* Procesos en Linux (/proc)                                          */
/* ------------------------------------------------------------------ */

export interface LinuxProc {
  pid: number
  ppid: number
  starttime: number
  /** utime + stime, en tics. */
  cpu: number
  name: string
  exe: string
  cmd: string
  env?: Record<string, string>
}

/** Los procesos del usuario que se pueden leer (los de otros usuarios no dejan leer su exe ni su entorno). */
export async function linuxProcesses(withEnv = false): Promise<LinuxProc[]> {
  const out: LinuxProc[] = []
  let pids: string[]
  try {
    pids = (await readdir('/proc')).filter((d) => /^\d+$/.test(d))
  } catch {
    return out
  }
  await Promise.all(
    pids.map(async (pid) => {
      const st = parseProcStat(await readFile(`/proc/${pid}/stat`, 'utf8').catch(() => ''))
      if (!st) return
      const exe = await readlink(`/proc/${pid}/exe`).catch(() => '')
      if (!exe) return
      const cmd = (await readFile(`/proc/${pid}/cmdline`, 'utf8').catch(() => '')).split('\0').filter(Boolean).join(' ')
      const env = withEnv ? parseEnviron(await readFile(`/proc/${pid}/environ`, 'utf8').catch(() => '')) : undefined
      out.push({ pid: st.pid, ppid: st.ppid, starttime: st.starttime, cpu: st.utime + st.stime, name: st.comm, exe: exe.replace(/ \(deleted\)$/, ''), cmd, env })
    })
  )
  return out
}

/** Los procesos de un juego en Linux: los de su carpeta, los de su AppImage y, con Proton, los de su prefijo. */
export async function linuxGameProcesses(installDir: string, compatData?: string): Promise<LinuxProc[]> {
  return (await linuxProcesses(true)).filter((p) => p.pid !== process.pid && belongsToGame(p, installDir, compatData))
}

/** Cierra un proceso y todo lo que cuelga de él (su grupo, si se abrió aparte). */
export function killLinuxTree(pid: number | undefined): void {
  if (!pid) return
  try {
    process.kill(-pid, 'SIGKILL')
  } catch {
    try {
      process.kill(pid, 'SIGKILL')
    } catch {
      /* ya no está */
    }
  }
}
