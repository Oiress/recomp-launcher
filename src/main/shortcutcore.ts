import { posix, win32 } from 'node:path'
import { GAME_ID, type LauncherInvocation } from './remotecore'
import { commandLine } from './updatecore'

/**
 * Accesos directos de los juegos y arranque con Windows: la parte que no necesita Electron (se prueba con Node).
 *
 * Un acceso directo abre el launcher con `--rl-play=<id>`, sin `--rl-remote`. Si el launcher no estaba abierto,
 * se abre; si lo estaba (también escondido junto al reloj), recibe el encargo como segunda instancia y sale al
 * frente. En los dos casos, la interfaz lanza el juego con el flujo normal: nube, preparar, elegir ejecutable.
 */

/** Abierto por Windows al iniciar sesión: sin ventana, junto al reloj, si «seguir en segundo plano» está activado. */
export const STARTUP_ARG = '--rl-startup'

/** El juego que pide un acceso directo (`--rl-play=<id>` sin `--rl-remote`), o nada. */
export function parseLaunchArgs(argv: readonly string[]): string | null {
  // Con --rl-remote es Sunshine: eso lo atiende remote.ts, que además entra en big picture.
  if (argv.some((a) => a.startsWith('--rl-remote='))) return null
  let id: string | null = null
  for (const arg of argv) {
    const m = /^--rl-play=(.+)$/.exec(arg)
    if (m && GAME_ID.test(m[1])) id = m[1]
  }
  return id
}

/** Si lo abrió Windows al iniciar sesión. */
export const openedAtLogin = (argv: readonly string[]): boolean => argv.includes(STARTUP_ARG)

/**
 * Con qué argumentos vuelve a abrir el instalador el launcher actualizado: los mismos (un perfil aparte, por
 * ejemplo), menos los de una sola vez. Si no, abrir un juego, empezar una sesión de Moonlight o arrancar escondido
 * se repetirían tras actualizar.
 */
export function relaunchArgs(args: readonly string[]): string[] {
  return args.filter((a) => !/^--rl-(play|remote)=/.test(a) && a !== STARTUP_ARG)
}

/** Lo que abre el acceso directo de un juego: el ejecutable del launcher y sus argumentos, en una línea. */
export function shortcutCommand(inv: LauncherInvocation, id: string): { target: string; args: string } {
  if (!GAME_ID.test(id)) throw new Error(`Id de juego no válido: ${id}`)
  return { target: inv.exe, args: commandLine([...baseArgs(inv), `--rl-play=${id}`]) }
}

/** Los argumentos de la entrada de inicio de Windows (Electron les pone las comillas). */
export function startupArgs(inv: LauncherInvocation): string[] {
  return [...baseArgs(inv), STARTUP_ARG]
}

/**
 * Nombre de la entrada de inicio de Windows. Con un perfil que no es el de siempre (pruebas), otro nombre: así no
 * pisa la del launcher de verdad.
 */
export function startupName(inv: LauncherInvocation): string {
  const base = inv.userDataDir ? (inv.userDataDir.includes('\\') ? win32.basename(inv.userDataDir) : posix.basename(inv.userDataDir)) : ''
  return base ? `Recomp Launcher (${base})` : 'Recomp Launcher'
}

/** Sin empaquetar, Electron necesita la carpeta de la app; con un perfil aparte, ese perfil. */
function baseArgs(inv: LauncherInvocation): string[] {
  const args: string[] = []
  if (inv.appPath) args.push(inv.appPath)
  if (inv.userDataDir) args.push(`--user-data-dir=${inv.userDataDir}`)
  return args
}

/* ------------------------------ el fichero ------------------------------ */

const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i

/** El nombre del .lnk de un juego: su nombre, sin lo que Windows no admite en el nombre de un fichero. */
export function shortcutFileName(name: string): string {
  const clean = (s: string): string => s.replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '')
  // eslint-disable-next-line no-control-regex
  let n = clean(name.normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' '))
  if (n.length > 80) n = clean(n.slice(0, 80))
  if (!n) n = 'Juego'
  else if (RESERVED.test(n)) n = `${n} (juego)`
  return `${n}.lnk`
}

/** Una imagen cuadrada del icono, ya en PNG. */
export interface IconImage {
  size: number
  png: Uint8Array
}

/**
 * Un .ico con una imagen PNG por tamaño, de mayor a menor (Windows los lee así desde Vista). Formato: cabecera
 * de 6 bytes, una entrada de 16 por imagen y luego las imágenes.
 */
export function icoFromPngs(images: readonly IconImage[]): Buffer {
  const list = [...images].sort((a, b) => b.size - a.size)
  if (!list.length || list.some((i) => !Number.isInteger(i.size) || i.size < 1 || i.size > 256)) throw new Error('Tamaños de icono no válidos.')
  const head = Buffer.alloc(6 + 16 * list.length)
  head.writeUInt16LE(0, 0) // reservado
  head.writeUInt16LE(1, 2) // 1: icono (2 sería un cursor)
  head.writeUInt16LE(list.length, 4)
  let offset = head.length
  list.forEach((img, i) => {
    const e = 6 + 16 * i
    const side = img.size === 256 ? 0 : img.size // 0 quiere decir 256
    head.writeUInt8(side, e) // ancho
    head.writeUInt8(side, e + 1) // alto
    head.writeUInt8(0, e + 2) // colores de paleta: ninguno
    head.writeUInt8(0, e + 3) // reservado
    head.writeUInt16LE(1, e + 4) // planos
    head.writeUInt16LE(32, e + 6) // bits por píxel
    head.writeUInt32LE(img.png.length, e + 8)
    head.writeUInt32LE(offset, e + 12)
    offset += img.png.length
  })
  return Buffer.concat([head, ...list.map((i) => Buffer.from(i.png))])
}

/* ------------------------------ Linux: ficheros .desktop ------------------------------ */

/**
 * Un argumento en la línea Exec de un .desktop. Lo que lleva espacios u otros símbolos va entre comillas, con «\»
 * delante de «"», «`», «$» y «\»; un «%» va doble. Y como el valor es una cadena, cada «\» vuelve a ir doble (lo
 * dice la especificación: un «\» de verdad entre comillas son cuatro).
 */
export function desktopExecArg(arg: string): string {
  const plain = /^[A-Za-z0-9_\-./=:+,@]+$/.test(arg)
  const quoted = plain ? arg : `"${arg.replace(/[\\"`$]/g, (c) => `\\${c}`)}"`
  return quoted.replace(/%/g, '%%').replace(/\\/g, '\\\\')
}

/** Una clave de texto de un .desktop: sin saltos de línea, con «\» doble. */
const desktopText = (s: string): string => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, ' ').trim()

export interface DesktopEntry {
  name: string
  comment?: string
  exec: string[]
  icon?: string
  /** Clave propia, para reconocer luego el fichero (X-RecompLauncher-Game=<id>). */
  gameId?: string
  categories?: string
}

/** El texto de un .desktop (Desktop Entry 1.5) que abre un programa con sus argumentos. */
export function desktopEntryText(e: DesktopEntry): string {
  const lines = [
    '[Desktop Entry]',
    'Type=Application',
    'Version=1.5',
    `Name=${desktopText(e.name)}`,
    ...(e.comment ? [`Comment=${desktopText(e.comment)}`] : []),
    `Exec=${e.exec.map(desktopExecArg).join(' ')}`,
    ...(e.icon ? [`Icon=${desktopText(e.icon)}`] : []),
    'Terminal=false',
    `Categories=${e.categories ?? 'Game;'}`,
    ...(e.gameId ? [`X-RecompLauncher-Game=${e.gameId}`] : [])
  ]
  return `${lines.join('\n')}\n`
}

/** La línea de órdenes de un .desktop, ya separada y sin escapes (para ver si abre este launcher y qué juego). */
export function parseDesktopExec(text: string): string[] | undefined {
  const line = /^Exec=(.*)$/m.exec(text)?.[1]
  if (line === undefined) return undefined
  const value = line.replace(/\\\\/g, '\\')
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  let has = false
  for (let i = 0; i < value.length; i++) {
    const c = value[i]
    if (inQuotes) {
      if (c === '\\' && i + 1 < value.length) cur += value[++i]
      else if (c === '"') inQuotes = false
      else cur += c
    } else if (c === '"') {
      inQuotes = true
      has = true
    } else if (c === ' ') {
      if (has || cur) out.push(cur)
      cur = ''
      has = false
    } else {
      cur += c
      has = true
    }
  }
  if (has || cur) out.push(cur)
  return out.map((a) => a.replace(/%%/g, '%'))
}

/** El nombre del .desktop de un juego en el escritorio: su nombre, sin «/» ni caracteres de control. */
export function desktopFileName(name: string): string {
  // eslint-disable-next-line no-control-regex
  let n = name.normalize('NFC').replace(/[/\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '')
  if (n.length > 80) n = n.slice(0, 80).trim()
  return `${n || 'Juego'}.desktop`
}
