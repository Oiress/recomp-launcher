import { execFile } from 'node:child_process'
import { open } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import yauzl from 'yauzl'
import { path7za } from '7zip-bin'
import { rawFs } from './rawfs'

// Ficheros de verdad: un .asar que venga dentro (como el app.asar de una versión nueva del launcher)
// se escribe, se mira y se mueve como cualquier otro, no como un paquete de Electron.
const { createWriteStream } = rawFs
const { chmod, copyFile, mkdir, readdir, rename, rm, stat, symlink } = rawFs.promises

const isWindows = process.platform === 'win32'

/** Los permisos de Unix de una entrada del zip, si la hizo un sistema Unix (el «hecho en» 3). */
function unixMode(entry: yauzl.Entry): number | undefined {
  if (entry.versionMadeBy >> 8 !== 3) return undefined
  const mode = (entry.externalFileAttributes >>> 16) & 0o7777
  return mode || undefined
}

/** ¿Es un enlace simbólico? Un zip hecho en Linux o en macOS los guarda así: el contenido es el destino. */
function isSymlink(entry: yauzl.Entry): boolean {
  return entry.versionMadeBy >> 8 === 3 && ((entry.externalFileAttributes >>> 16) & 0o170000) === 0o120000
}

/**
 * ¿Se puede rehacer este enlace en `link`? Solo si apunta dentro de la carpeta (`root`), con una ruta relativa. Los
 * enlaces se hacen al final, cuando ya está todo lo demás: así ningún fichero del zip se escribe a través de uno.
 */
export function safeLinkTarget(root: string, link: string, target: string): boolean {
  if (!target || target.includes('\0') || isAbsolute(target)) return false
  const dest = resolve(dirname(link), target)
  return dest === root || dest.startsWith(root + sep)
}

export type ExtractProgress = (done: number, total: number) => void

function sevenZipPath(): string {
  // Empaquetado con asar, el binario vive en app.asar.unpacked.
  return path7za.replace('app.asar' + sep, 'app.asar.unpacked' + sep)
}

export function extractZip(file: string, destDir: string, onProgress?: ExtractProgress, signal?: AbortSignal): Promise<void> {
  const root = resolve(destDir)
  return new Promise((resolvePromise, reject) => {
    yauzl.open(file, { lazyEntries: true, autoClose: true, decodeStrings: true }, (err, zip) => {
      if (err || !zip) return reject(err ?? new Error('No se pudo abrir el zip.'))
      const total = zip.entryCount
      let done = 0
      let failed = false
      // Los enlaces simbólicos (fuera de Windows), para hacerlos al final.
      const links: { link: string; target: string }[] = []
      const fail = (e: unknown): void => {
        if (failed) return
        failed = true
        zip.close()
        reject(e)
      }
      signal?.addEventListener('abort', () => fail(new Error('Cancelado')))
      zip.on('error', fail)
      zip.on('end', () => {
        if (failed) return
        void (async () => {
          for (const { link, target } of links) {
            await mkdir(dirname(link), { recursive: true })
            await rm(link, { recursive: true, force: true })
            await symlink(target, link)
          }
        })().then(resolvePromise, reject)
      })
      zip.on('entry', (entry: yauzl.Entry) => {
        if (failed) return
        const name = entry.fileName.replace(/\\/g, '/')
        const target = resolve(root, name)
        if (target !== root && !target.startsWith(root + sep)) {
          // Ruta que intenta salir de la carpeta: se ignora.
          done++
          zip.readEntry()
          return
        }
        if (name.endsWith('/')) {
          mkdir(target, { recursive: true })
            .then(() => {
              done++
              onProgress?.(done, total)
              zip.readEntry()
            })
            .catch(fail)
          return
        }
        if (!isWindows && isSymlink(entry)) {
          // Fuera de Windows, un enlace se rehace (al final). En Windows se queda como antes: un fichero con su destino.
          zip.openReadStream(entry, (e2, rs) => {
            if (e2 || !rs) return fail(e2 ?? new Error('Entrada ilegible en el zip.'))
            const parts: Buffer[] = []
            let size = 0
            rs.on('error', fail)
            rs.on('data', (b: Buffer) => {
              size += b.length
              if (size <= 4096) parts.push(b)
            })
            rs.on('end', () => {
              const dest = Buffer.concat(parts).toString('utf8')
              // Uno que sale de la carpeta se ignora, como una ruta que sale de ella.
              if (size <= 4096 && safeLinkTarget(root, target, dest)) links.push({ link: target, target: dest })
              done++
              onProgress?.(done, total)
              zip.readEntry()
            })
          })
          return
        }
        mkdir(dirname(target), { recursive: true })
          .then(() => {
            zip.openReadStream(entry, (e2, rs) => {
              if (e2 || !rs) return fail(e2 ?? new Error('Entrada ilegible en el zip.'))
              const ws = createWriteStream(target)
              rs.on('error', fail)
              ws.on('error', fail)
              ws.on('close', () => {
                // Fuera de Windows, un programa del zip conserva su permiso para ejecutarse.
                const mode = isWindows ? undefined : unixMode(entry)
                void (mode && mode & 0o111 ? chmod(target, mode & 0o777) : Promise.resolve())
                  .catch(() => undefined)
                  .then(() => {
                    done++
                    onProgress?.(done, total)
                    zip.readEntry()
                  })
              })
              rs.pipe(ws)
            })
          })
          .catch(fail)
      })
      zip.readEntry()
    })
  })
}

export function extract7z(file: string, destDir: string, onProgress?: ExtractProgress, signal?: AbortSignal): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    const child = execFile(
      sevenZipPath(),
      ['x', file, `-o${destDir}`, '-y', '-bsp1', '-bso0'],
      { windowsHide: true, maxBuffer: 16 * 1024 * 1024 },
      (err) => (err ? reject(new Error(`7-Zip no pudo descomprimir: ${err.message}`)) : resolvePromise())
    )
    signal?.addEventListener('abort', () => child.kill())
    child.stdout?.on('data', (d: Buffer) => {
      const m = /(\d{1,3})%/.exec(d.toString())
      if (m) onProgress?.(Number(m[1]), 100)
    })
  })
}

/** Un .tar (con gzip, xz, zstd o bzip2), con el tar del sistema: en Linux siempre está. */
export function extractTar(file: string, destDir: string, signal?: AbortSignal): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    // Sin los dueños del archivo, y nada fuera de la carpeta (tar ya quita las «/» del principio y los «..»).
    const child = execFile('tar', ['-xf', file, '-C', destDir, '--no-same-owner'], { maxBuffer: 16 * 1024 * 1024 }, (err, _out, stderr) =>
      err ? reject(new Error(`No se pudo descomprimir: ${String(stderr).trim() || err.message}`)) : resolvePromise()
    )
    signal?.addEventListener('abort', () => child.kill())
  })
}

export async function extractArchive(file: string, destDir: string, onProgress?: ExtractProgress, signal?: AbortSignal): Promise<void> {
  await mkdir(destDir, { recursive: true })
  if (/\.zip$/i.test(file)) return extractZip(file, destDir, onProgress, signal)
  if (/\.7z$/i.test(file)) return extract7z(file, destDir, onProgress, signal)
  if (!isWindows && /\.(tar\.gz|tgz|tar\.xz|txz|tar\.zst|tzst|tar\.bz2|tbz2?|tar)$/i.test(file)) return extractTar(file, destDir, signal)
  throw new Error(`Formato no soportado: ${file}`)
}

async function isElfFile(path: string): Promise<boolean> {
  const fh = await open(path, 'r').catch(() => null)
  if (!fh) return false
  try {
    const buf = Buffer.alloc(4)
    const { bytesRead } = await fh.read(buf, 0, 4, 0)
    return bytesRead === 4 && buf[0] === 0x7f && buf.toString('latin1', 1, 4) === 'ELF'
  } finally {
    await fh.close()
  }
}

/**
 * Fuera de Windows: deja que se puedan ejecutar los programas de la carpeta (los AppImage, los .sh y los binarios
 * de Linux), por si el archivo no guardaba sus permisos (un zip hecho en Windows). Devuelve cuántos ha cambiado.
 */
export async function markExecutables(dir: string): Promise<number> {
  if (isWindows) return 0
  let changed = 0
  for (const rel of await walkFiles(dir)) {
    const p = join(dir, rel)
    const name = rel.split(sep).pop() ?? rel
    const st = await stat(p).catch(() => null)
    if (!st?.isFile() || st.mode & 0o100) continue
    const candidate = /\.(appimage|sh|x86_64|x64|run)$/i.test(name) || !/\.[a-z0-9]{1,6}$/i.test(name) || /\.so(\.\d+)*$/i.test(name)
    if (!candidate) continue
    if (/\.(appimage|sh|run)$/i.test(name) || (await isElfFile(p))) {
      await chmod(p, (st.mode & 0o777) | 0o755)
      changed++
    }
  }
  return changed
}

/** Si el archivo trae una sola carpeta arriba del todo, esa es la raíz real. */
/**
 * Linux: muchos zip de Linux (los de GitHub Actions) traen dentro un solo .tar.gz, para que no se pierdan los permisos
 * de ejecución. Si al descomprimir queda solo eso, se descomprime también (y se borra).
 */
export async function unwrapInnerTar(dir: string, signal?: AbortSignal): Promise<void> {
  if (isWindows) return
  const items = (await readdir(dir, { withFileTypes: true })).filter((d) => d.name !== '__MACOSX' && d.name !== '.DS_Store')
  if (items.length !== 1 || !items[0].isFile() || !/\.(tar\.gz|tgz|tar\.xz|txz|tar\.zst|tzst|tar\.bz2|tbz2?|tar)$/i.test(items[0].name)) return
  const inner = join(dir, items[0].name)
  await extractTar(inner, dir, signal)
  await rm(inner, { force: true })
}

export async function unwrapRoot(dir: string): Promise<string> {
  let current = dir
  for (let i = 0; i < 3; i++) {
    const items = (await readdir(current, { withFileTypes: true })).filter((d) => d.name !== '__MACOSX' && d.name !== '.DS_Store')
    if (items.length === 1 && items[0].isDirectory()) current = join(current, items[0].name)
    else break
  }
  return current
}

async function walkFiles(dir: string, base = dir, out: string[] = []): Promise<string[]> {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name)
    if (d.isDirectory()) await walkFiles(p, base, out)
    else out.push(relative(base, p))
  }
  return out
}

/**
 * Mueve todo el contenido de src encima de dest, sobrescribiendo ficheros.
 * Lo que el juego creó en dest (partidas, ajustes, cachés) se queda.
 * Devuelve la lista de ficheros de la release (rutas relativas).
 */
export async function moveOver(src: string, dest: string): Promise<string[]> {
  const files = await walkFiles(src)
  for (const rel of files) {
    const from = join(src, rel)
    const to = join(dest, rel)
    await mkdir(dirname(to), { recursive: true })
    try {
      const st = await stat(to).catch(() => null)
      if (st?.isDirectory()) throw new Error(`"${rel}" es una carpeta en tu instalación y un fichero en la nueva versión.`)
      await rename(from, to)
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code
      if (code === 'EXDEV') await copyFile(from, to)
      else if (code === 'EBUSY' || code === 'EPERM')
        throw new Error(`No se puede reemplazar "${rel}": está en uso. Cierra el juego y vuelve a intentarlo.`)
      else throw err
    }
  }
  return files.map((f) => f.split(sep).join('/'))
}
