/**
 * Qué es el «setup.exe» de una release: un programa que se usa tal cual (como el de ssrecomp, que
 * compila el juego con tu copia y lo abre) o un instalador (NSIS, Inno Setup...), que el launcher
 * todavía no sabe usar. Se mira sin descargarlo: la cabecera y un par de trozos, con peticiones Range.
 *
 * Sin Electron, para poder probarlo con Node.
 */

export type ExeKind = 'program' | 'nsis' | 'inno' | 'wix' | 'rar-sfx' | '7z-sfx' | 'unknown'

const INSTALLER: Partial<Record<ExeKind, string>> = {
  nsis: 'un instalador NSIS',
  inno: 'un instalador de Inno Setup',
  wix: 'un instalador WiX',
  'rar-sfx': 'un autoextraíble de RAR',
  '7z-sfx': 'un autoextraíble de 7-Zip'
}

export function isInstaller(kind: ExeKind): boolean {
  return kind in INSTALLER
}

/** «un instalador NSIS», «un autoextraíble de RAR»... */
export function describeInstaller(kind: ExeKind): string {
  return INSTALLER[kind] ?? 'un instalador'
}

/** Inicio de los datos de un instalador NSIS, justo detrás del programa (0xDEADBEEF + «NullsoftInst»). */
const NSIS_DATA = Buffer.from('NullsoftInst', 'latin1')
/** El manifiesto que lleva todo instalador NSIS. */
const NSIS_MANIFEST = Buffer.from('Nullsoft.NSIS.exehead', 'latin1')
/** La tabla con la que el cargador de Inno Setup (5.1.5 y después) encuentra sus datos, en los recursos. */
const INNO_TABLE = Buffer.from('rDlPtS', 'latin1')
/** «Inno Setup» en la información de versión (UTF-16). */
const INNO_VERSION = Buffer.from('Inno Setup', 'utf16le')
const RAR = Buffer.from('Rar!\x1a\x07', 'latin1')
const SEVEN_ZIP = Buffer.from([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])

export type ReadRange = (start: number, end: number) => Promise<Buffer>

/** Clasifica un .exe de `size` bytes leyendo solo trozos suyos (`end` incluido). */
export async function classifyExe(size: number, read: ReadRange): Promise<ExeKind> {
  if (size < 0x40) return 'unknown'
  const head = await read(0, Math.min(size, 64 * 1024) - 1)
  if (head.length < 0x40 || head.toString('latin1', 0, 2) !== 'MZ') return 'unknown'
  // Inno Setup anterior a la 5.1.5 deja «Inno» en 0x30.
  if (head.toString('latin1', 0x30, 0x34) === 'Inno') return 'inno'
  const pe = head.readUInt32LE(0x3c)
  if (pe + 24 > head.length || head.toString('latin1', pe, pe + 4) !== 'PE\0\0') return 'unknown'
  const count = head.readUInt16LE(pe + 6)
  const table = pe + 24 + head.readUInt16LE(pe + 20)
  let imageEnd = 0
  let rsrc: { at: number; size: number } | undefined
  for (let i = 0; i < count; i++) {
    const o = table + i * 40
    if (o + 40 > head.length) break
    const name = head.toString('latin1', o, o + 8).replace(/\0+$/, '')
    const rawSize = head.readUInt32LE(o + 16)
    const rawAt = head.readUInt32LE(o + 20)
    if (name === '.wixburn') return 'wix'
    if (!rawSize) continue
    if (name === '.rsrc') rsrc = { at: rawAt, size: rawSize }
    imageEnd = Math.max(imageEnd, rawAt + rawSize)
  }
  // Lo que va detrás del programa: los datos de NSIS o el archivo de un autoextraíble. (Un programa de
  // PyInstaller también lleva ahí lo suyo, y una firma digital va al final: ninguno empieza así).
  if (imageEnd && imageEnd < size) {
    const after = await read(imageEnd, Math.min(size, imageEnd + 4096) - 1)
    if (after.includes(NSIS_DATA)) return 'nsis'
    if (after.subarray(0, RAR.length).equals(RAR)) return 'rar-sfx'
    if (after.includes(SEVEN_ZIP)) return '7z-sfx'
  }
  // Los recursos: la tabla de Inno Setup, su información de versión, el manifiesto de NSIS.
  if (rsrc && rsrc.at < size) {
    const res = await read(rsrc.at, Math.min(size, rsrc.at + Math.min(rsrc.size, 1024 * 1024)) - 1)
    if (res.includes(INNO_TABLE) || res.includes(INNO_VERSION)) return 'inno'
    if (res.includes(NSIS_MANIFEST)) return 'nsis'
  }
  return 'program'
}

/** Lee un trozo de un fichero en la web. Falla si el servidor no admite trozos (no se baja entero). */
export async function fetchRange(url: string, start: number, end: number, headers: Record<string, string> = {}): Promise<Buffer> {
  const res = await fetch(url, {
    headers: { ...headers, Range: `bytes=${start}-${end}` },
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000)
  })
  if (res.status !== 206) {
    await res.body?.cancel().catch(() => undefined)
    throw new Error(`HTTP ${res.status} al pedir un trozo de ${url}`)
  }
  return Buffer.from(await res.arrayBuffer())
}

const cache = new Map<string, Promise<ExeKind>>()

/**
 * Qué es el .exe de una release (sus ficheros no cambian: se mira una vez por sesión). Sin conexión o si
 * GitHub no da trozos, 'unknown': se trata como un programa y la descarga dirá lo que pase.
 */
export function releaseExeKind(url: string, size: number, headers: Record<string, string> = {}): Promise<ExeKind> {
  let kind = cache.get(url)
  if (!kind) {
    kind = classifyExe(size, (start, end) => fetchRange(url, start, end, headers)).catch((): ExeKind => 'unknown')
    cache.set(url, kind)
    void kind.then((k) => k === 'unknown' && cache.delete(url))
  }
  return kind
}

/** El aviso cuando el fichero para Windows de una versión es un instalador. */
export function installerMessage(version: string, fileName: string, kind: ExeKind): string {
  return (
    `El fichero para Windows de la ${version} (${fileName}) es ${describeInstaller(kind)}, no el juego listo para jugar, ` +
    'y el launcher todavía no sabe usarlo. Instálalo desde su página de GitHub y luego usa «Ya lo tengo» para elegir ' +
    'la carpeta donde quedó.'
  )
}
