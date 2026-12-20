/**
 * Lo que cambia en Linux, sin Electron (se prueba con Node, también en Windows):
 * - las carpetas XDG, que son las que dicen {config} y {local} en los manifiestos;
 * - qué fichero de una release es el de Linux x86_64;
 * - Proton: dónde lo instala Steam (o GE-Proton), cómo se le pasa un juego y cómo se ven las rutas desde dentro;
 * - los procesos de /proc.
 *
 * En Linux, cada juego se instala de una de dos maneras (`Variant`): con la versión para Linux de su release
 * («native») o con la de Windows, que se abre con Proton («proton»).
 */
import { readdir, readFile, stat } from 'node:fs/promises'
import { basename, join, posix } from 'node:path'

export type Variant = 'native' | 'proton'

/* ------------------------------------------------------------------ */
/* Carpetas                                                           */
/* ------------------------------------------------------------------ */

export interface XdgDirs {
  /** $XDG_CONFIG_HOME o ~/.config: {config} y {appdata} en los manifiestos. */
  config: string
  /** $XDG_DATA_HOME o ~/.local/share: {local} (donde guardan SDL y la mayoría de los ports). */
  data: string
  cache: string
}

/** Las carpetas XDG del usuario. Una variable que no es una ruta absoluta no cuenta (lo dice la especificación). */
export function xdgDirs(env: Record<string, string | undefined>, home: string): XdgDirs {
  const abs = (v?: string): string | undefined => (v && v.startsWith('/') ? v.replace(/\/+$/, '') : undefined)
  return {
    config: abs(env.XDG_CONFIG_HOME) ?? posix.join(home, '.config'),
    data: abs(env.XDG_DATA_HOME) ?? posix.join(home, '.local', 'share'),
    cache: abs(env.XDG_CACHE_HOME) ?? posix.join(home, '.cache')
  }
}

/** Las carpetas de Windows dentro de un prefijo de Proton (STEAM_COMPAT_DATA_PATH), vistas desde Linux. */
export interface PrefixDirs {
  /** El prefijo de Wine: <compatdata>/pfx. */
  pfx: string
  /** C:\users\steamuser: {home}. */
  home: string
  /** %APPDATA%: {config} y {appdata}. */
  roaming: string
  /** %LOCALAPPDATA%: {local}. */
  local: string
  /** Documentos: {documents}. */
  documents: string
}

export function prefixDirs(compatData: string): PrefixDirs {
  const pfx = posix.join(compatData, 'pfx')
  const home = posix.join(pfx, 'drive_c', 'users', 'steamuser')
  return {
    pfx,
    home,
    roaming: posix.join(home, 'AppData', 'Roaming'),
    local: posix.join(home, 'AppData', 'Local'),
    documents: posix.join(home, 'Documents')
  }
}

/**
 * Cómo ve un programa de Windows, dentro de Proton, una ruta de Linux: Wine monta / en Z:.
 * (C:\users\steamuser\… también vale para lo de dentro del prefijo, pero Z: sirve para todo.)
 */
export function guestPath(linuxPath: string): string {
  if (!linuxPath.startsWith('/')) return linuxPath
  return 'Z:' + linuxPath.replace(/\//g, '\\')
}

/* ------------------------------------------------------------------ */
/* El fichero de Linux de una release                                 */
/* ------------------------------------------------------------------ */

export interface PickableAsset {
  name: string
  state?: string
}

const LINUX_REJECT = [
  /\.(sha256|sha512|md5|sig|asc|txt|md|json|pdb|sym|blockmap|yml|yaml|zsync)$/i,
  /(source|[-_.]src[-_.]|debug|symbols|sha256sums|checksums)/i,
  // Otros sistemas.
  /(windows|win64|win32|[-_.]win[-_.]|macos|[-_.]mac[-_.]|osx|darwin|android|ios[-_.]|switch-?homebrew)/i,
  /\.(exe|msi|dmg|pkg|apk|nro|nsp|vpk)$/i,
  // Paquetes que se instalan en el sistema (Flatpak, .deb, .rpm, Snap): el launcher no los instala.
  /flatpak/i,
  /\.(deb|rpm|snap)$/i,
  /(server|dedicated|shader-?translator|sdk)[-_.]/i
]

/**
 * Puntúa un fichero como versión para Linux (x86_64, o arm64 si el equipo lo es). -1 si no vale.
 * Vale un AppImage, o un .tar.* o un .zip que diga Linux en el nombre. Un archivo va un poco antes que el
 * AppImage: se instala como el zip de Windows (una carpeta con el programa y su recomplauncher.json, si lo trae).
 * Lo que elija la inspección de cada juego (`linux.asset` del catálogo) va siempre antes.
 */
export function scoreLinuxAsset(name: string, arch = 'x64', avx2 = true): number {
  const n = name.toLowerCase()
  if (LINUX_REJECT.some((r) => r.test(n))) return -1
  const appimage = /\.appimage$/.test(n)
  const tar = /\.(tar\.gz|tgz|tar\.xz|txz|tar\.zst|tzst|tar\.bz2|tbz2?|tar)$/.test(n)
  const zip = /\.(zip|7z)$/.test(n)
  if (!appimage && !tar && !zip) return -1
  // Un archivo sin «linux» en el nombre suele ser el de Windows o el código fuente.
  if (!appimage && !/(linux|ubuntu|steam-?deck)/.test(n)) return -1
  let s = tar || zip ? 11 : 10
  if (/\.zip$/.test(n)) s -= 0.5
  const arm = /(arm64|aarch64|armhf|armv7)/.test(n)
  if (arm) s += arch === 'arm64' ? 6 : -100
  else if (arch === 'arm64') s -= 4
  if (/(x86_64|x64|amd64|64-?bit)/.test(n)) s += 2
  if (/(i386|i686|x86(?![-_]?64)|32-?bit)/.test(n)) s -= 6
  // Variantes para procesadores sin AVX2 (o viejos): solo si no hay otra, salvo en un procesador sin AVX2.
  if (/(no-?avx\d*|legacy|compat)/.test(n)) s += avx2 ? -3 : 3
  return s > 0 ? s : -1
}

/**
 * El fichero de Linux de una release: el que nombra la expresión del catálogo (`linux.asset`) o, sin ella o si no
 * encaja con ninguno, el mejor puntuado. Nada si la release no trae versión para Linux.
 */
export function pickLinuxAsset<T extends PickableAsset>(assets: T[], pattern?: string, arch = 'x64', avx2 = true): T | undefined {
  const ready = assets.filter((a) => !a.state || a.state === 'uploaded')
  if (pattern) {
    try {
      const re = new RegExp(pattern, 'i')
      const hit = ready.find((a) => re.test(a.name))
      if (hit) return hit
    } catch {
      /* expresión mal escrita: seguimos con la heurística */
    }
  }
  let found: T | undefined
  let best = 0
  for (const a of ready) {
    const s = scoreLinuxAsset(a.name, arch, avx2)
    if (s > best) {
      found = a
      best = s
    }
  }
  return found
}

/** Qué hacer con el fichero de Linux al instalarlo. */
export function linuxAssetKind(name: string): 'appimage' | 'tar' | 'zip' | '7z' | undefined {
  const n = name.toLowerCase()
  if (n.endsWith('.appimage')) return 'appimage'
  if (/\.(tar\.gz|tgz|tar\.xz|txz|tar\.zst|tzst|tar\.bz2|tbz2?|tar)$/.test(n)) return 'tar'
  if (n.endsWith('.zip')) return 'zip'
  if (n.endsWith('.7z')) return '7z'
  return undefined
}

/**
 * Dónde acaba el runtime de un AppImage, que es un ELF (detrás va su squashfs): el final de su tabla de secciones,
 * como lo calculan las herramientas de AppImage. `head`: los primeros 64 bytes del fichero.
 */
export function elfEnd(head: Buffer): number | undefined {
  if (head.length < 52 || head[0] !== 0x7f || head.toString('latin1', 1, 4) !== 'ELF') return undefined
  const le = head[5] === 1
  const u16 = (o: number): number => (le ? head.readUInt16LE(o) : head.readUInt16BE(o))
  if (head[4] === 2) {
    if (head.length < 64) return undefined
    return Number(le ? head.readBigUInt64LE(0x28) : head.readBigUInt64BE(0x28)) + u16(0x3a) * u16(0x3c)
  }
  if (head[4] === 1) return (le ? head.readUInt32LE(0x20) : head.readUInt32BE(0x20)) + u16(0x2e) * u16(0x30)
  return undefined
}

/**
 * Qué runtime lleva un AppImage (`runtime`: el fichero hasta `elfEnd`). El de siempre carga libfuse.so.2 y monta con
 * fusermount; el nuevo es estático, no necesita esa biblioteca y monta con fusermount3.
 */
export function appImageRuntimeKind(runtime: Buffer): 'fuse2' | 'static' {
  return runtime.includes('libfuse.so.2') ? 'fuse2' : 'static'
}

/* ------------------------------------------------------------------ */
/* Proton                                                             */
/* ------------------------------------------------------------------ */

export interface ProtonInstall {
  /** Lo que se enseña: el nombre de su carpeta («Proton 9.0 (Beta)», «GE-Proton9-20»). */
  name: string
  /** Su carpeta: la que tiene el script `proton`. */
  dir: string
  /** valve: de Steam; experimental: Proton Experimental o Hotfix; ge: GE-Proton; other: otra herramienta compatible. */
  kind: 'valve' | 'experimental' | 'ge' | 'other'
  /** La carpeta de Steam de la que sale (para STEAM_COMPAT_CLIENT_INSTALL_PATH), si sale de una. */
  steamRoot?: string
}

/** Dónde puede estar Steam: la instalación normal, la de Flatpak y los enlaces de ~/.steam. */
export function steamRootCandidates(home: string): string[] {
  return [
    join(home, '.steam', 'steam'),
    join(home, '.steam', 'root'),
    join(home, '.local', 'share', 'Steam'),
    join(home, '.var', 'app', 'com.valvesoftware.Steam', 'data', 'Steam'),
    join(home, '.var', 'app', 'com.valvesoftware.Steam', '.local', 'share', 'Steam')
  ]
}

/**
 * Las carpetas de las bibliotecas de Steam que nombra libraryfolders.vdf ("path" "…"). Solo lee esas claves:
 * no hace falta entender el resto del formato.
 */
export function parseLibraryFolders(vdf: string): string[] {
  const out: string[] = []
  const re = /"path"\s+"((?:[^"\\]|\\.)*)"/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(vdf))) out.push(m[1].replace(/\\\\/g, '\\'))
  return out
}

/** Los números de un nombre («Proton 9.0 (Beta)» → [9, 0]; «GE-Proton10-4» → [10, 4]), para ordenar. */
function versionNumbers(name: string): number[] {
  return (name.match(/\d+/g) ?? []).map(Number)
}

function compareNumbers(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? -1) - (b[i] ?? -1)
    if (d) return d
  }
  return 0
}

export function protonKind(dirName: string, fromCompatTools: boolean): ProtonInstall['kind'] {
  if (/^ge-?proton|proton-?ge/i.test(dirName)) return 'ge'
  if (/experimental|hotfix|next/i.test(dirName)) return 'experimental'
  if (!fromCompatTools && /^proton\b/i.test(dirName)) return 'valve'
  return 'other'
}

/**
 * Orden en que se ofrecen: el Proton estable más nuevo de Steam, luego GE-Proton (el más nuevo primero), luego
 * Experimental, y lo demás al final. El primero es el que se usa si no eliges otro en Ajustes.
 */
export function sortProtons(list: ProtonInstall[]): ProtonInstall[] {
  const rank = { valve: 0, ge: 1, experimental: 2, other: 3 }
  return [...list].sort((a, b) => rank[a.kind] - rank[b.kind] || compareNumbers(versionNumbers(b.name), versionNumbers(a.name)) || a.name.localeCompare(b.name))
}

async function isFile(p: string): Promise<boolean> {
  return (await stat(p).catch(() => null))?.isFile() ?? false
}

async function subdirs(dir: string): Promise<string[]> {
  try {
    return (await readdir(dir, { withFileTypes: true })).filter((d) => d.isDirectory() || d.isSymbolicLink()).map((d) => d.name)
  } catch {
    return []
  }
}

/**
 * Los Proton instalados: los de Steam (steamapps/common/Proton* de cada biblioteca), los de compatibilitytools.d
 * (GE-Proton y otros) de cada Steam y del sistema, y los de `extraDirs` (una carpeta con su `proton`, o una con
 * varias). Sin repetir la misma carpeta.
 */
export async function findProtons(home: string, extraDirs: string[] = [], systemDirs = ['/usr/share/steam/compatibilitytools.d']): Promise<ProtonInstall[]> {
  const found = new Map<string, ProtonInstall>()
  const add = async (dir: string, kind: ProtonInstall['kind'], steamRoot?: string): Promise<void> => {
    if (found.has(dir) || !(await isFile(join(dir, 'proton')))) return
    found.set(dir, { name: basename(dir), dir, kind, steamRoot })
  }
  const roots: string[] = []
  for (const r of steamRootCandidates(home)) if (await isFile(join(r, 'steamapps', 'libraryfolders.vdf')).catch(() => false)) roots.push(r)
  for (const r of steamRootCandidates(home)) if (!roots.includes(r) && (await subdirs(join(r, 'steamapps'))).length) roots.push(r)
  for (const root of roots) {
    const libraries = new Set([root])
    const vdf = await readFile(join(root, 'steamapps', 'libraryfolders.vdf'), 'utf8').catch(() => '')
    for (const p of parseLibraryFolders(vdf)) libraries.add(p)
    for (const lib of libraries) {
      const common = join(lib, 'steamapps', 'common')
      for (const d of await subdirs(common)) if (/^proton/i.test(d)) await add(join(common, d), protonKind(d, false), root)
    }
    const tools = join(root, 'compatibilitytools.d')
    for (const d of await subdirs(tools)) await add(join(tools, d), protonKind(d, true), root)
  }
  for (const sys of systemDirs) for (const d of await subdirs(sys)) await add(join(sys, d), protonKind(d, true))
  for (const extra of extraDirs) {
    if (await isFile(join(extra, 'proton'))) await add(extra, protonKind(basename(extra), true))
    else for (const d of await subdirs(extra)) await add(join(extra, d), protonKind(d, true))
  }
  // Steam de verdad para STEAM_COMPAT_CLIENT_INSTALL_PATH, aunque el Proton venga de otra carpeta.
  const anyRoot = roots[0]
  return sortProtons([...found.values()].map((p) => ({ ...p, steamRoot: p.steamRoot ?? anyRoot })))
}

export interface ProtonCommand {
  command: string
  args: string[]
  env: Record<string, string>
}

/**
 * La orden para abrir un programa de Windows con Proton fuera de Steam: el script `proton` con
 * «waitforexitandrun» (como Steam: espera a que el prefijo quede libre), con el prefijo del juego
 * (STEAM_COMPAT_DATA_PATH, que se crea solo la primera vez) y la carpeta de Steam. El programa y sus
 * argumentos van ya como los ve Windows (`guestPath`). Un .bat o un .cmd va por cmd.exe.
 */
export function protonCommand(opts: {
  proton: ProtonInstall
  compatData: string
  /** Si no hay Steam, una carpeta cualquiera que exista (Proton solo la necesita para sus bibliotecas). */
  steamRoot?: string
  program: string
  args: string[]
}): ProtonCommand {
  const program = guestPath(opts.program)
  const batch = /\.(bat|cmd)$/i.test(opts.program)
  return {
    command: join(opts.proton.dir, 'proton'),
    args: ['waitforexitandrun', ...(batch ? ['cmd', '/c', program] : [program]), ...opts.args],
    env: {
      STEAM_COMPAT_DATA_PATH: opts.compatData,
      STEAM_COMPAT_CLIENT_INSTALL_PATH: opts.steamRoot ?? opts.proton.steamRoot ?? opts.compatData,
      // Sin id de Steam: Proton no aplica arreglos de otro juego.
      SteamAppId: '0',
      SteamGameId: '0'
    }
  }
}

/* ------------------------------------------------------------------ */
/* /proc                                                              */
/* ------------------------------------------------------------------ */

export interface ProcStat {
  pid: number
  /** Nombre corto (hasta 15 caracteres). */
  comm: string
  state: string
  ppid: number
  /** Tiempo de CPU en el programa y en el sistema, en tics (normalmente 100 por segundo). */
  utime: number
  stime: number
  /** Cuándo arrancó, en tics desde que arrancó el equipo: con el pid, distingue un pid reutilizado. */
  starttime: number
}

/**
 * Lee /proc/<pid>/stat. El nombre va entre paréntesis y puede llevar espacios y paréntesis, así que los campos
 * se cuentan desde el último «)».
 */
export function parseProcStat(text: string): ProcStat | undefined {
  const open = text.indexOf('(')
  const close = text.lastIndexOf(')')
  if (open < 0 || close < open) return undefined
  const pid = Number(text.slice(0, open).trim())
  const rest = text
    .slice(close + 1)
    .trim()
    .split(/\s+/)
  // rest[0] es el campo 3 (state); el campo n está en rest[n - 3].
  const f = (n: number): number => Number(rest[n - 3])
  if (!Number.isFinite(pid) || rest.length < 20) return undefined
  return { pid, comm: text.slice(open + 1, close), state: rest[0], ppid: f(4), utime: f(14), stime: f(15), starttime: f(22) }
}

/** /proc/<pid>/environ: variables separadas por \0. */
export function parseEnviron(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const kv of text.split('\0')) {
    const i = kv.indexOf('=')
    if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1)
  }
  return out
}

/** Listas de carpetas a las que el AppRun de un AppImage añade las de dentro (el de electron-builder, al menos las cuatro primeras). */
const APPIMAGE_LISTS = ['PATH', 'LD_LIBRARY_PATH', 'GSETTINGS_SCHEMA_DIR', 'XDG_DATA_DIRS', 'QT_PLUGIN_PATH', 'PYTHONPATH', 'PERLLIB', 'GST_PLUGIN_SYSTEM_PATH', 'GST_PLUGIN_SYSTEM_PATH_1_0']

/**
 * El entorno de un juego en Linux, sin lo que puso el AppImage del launcher (o el de quien lo abrió): sus variables
 * (APPIMAGE, APPDIR, ARGV0 y OWD) y las carpetas de dentro del AppImage que su AppRun añade a PATH, LD_LIBRARY_PATH y
 * compañía. Con ellas, un juego que no es un AppImage cree que lo es (Wind Waker HD apuntaría el del launcher en su
 * install.json) y puede cargar bibliotecas del launcher. Un juego que sí lo es pone las suyas al arrancar.
 */
export function withoutAppImageEnv(env: Record<string, string | undefined>): Record<string, string | undefined> {
  const out = { ...env }
  for (const k of ['APPIMAGE', 'APPDIR', 'ARGV0', 'OWD']) delete out[k]
  const appdir = env.APPDIR?.replace(/\/+$/, '')
  if (!appdir) return out
  for (const k of APPIMAGE_LISTS) {
    const v = out[k]
    if (v === undefined) continue
    // El AppRun pone «dentro:$VAR»: si VAR estaba vacía, queda una entrada vacía, que para el cargador es la carpeta actual.
    const kept = v.split(':').filter((p) => p !== '' && p !== appdir && !p.startsWith(appdir + '/'))
    if (kept.length) out[k] = kept.join(':')
    else delete out[k]
  }
  return out
}

/** ¿Este proceso es del juego? Su programa está en la carpeta, sale de un AppImage de la carpeta o corre en su prefijo de Proton. */
export function belongsToGame(p: { exe?: string; env?: Record<string, string> }, installDir: string, compatData?: string): boolean {
  const inside = (path?: string): boolean => !!path && (path === installDir || path.startsWith(installDir.replace(/\/+$/, '') + '/'))
  if (inside(p.exe)) return true
  if (inside(p.env?.APPIMAGE)) return true
  if (compatData) {
    const pfx = posix.join(compatData, 'pfx')
    if (p.env?.STEAM_COMPAT_DATA_PATH === compatData || p.env?.WINEPREFIX === pfx || p.env?.WINEPREFIX === pfx + '/') return true
  }
  return false
}
