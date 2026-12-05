import { execFile } from 'node:child_process'
import { dirname, join, relative, resolve, sep } from 'node:path'
import yauzl from 'yauzl'
import { path7za } from '7zip-bin'
import { rawFs } from './rawfs'

// Ficheros de verdad: un .asar que venga dentro (como el app.asar de una versión nueva del launcher)
// se escribe, se mira y se mueve como cualquier otro, no como un paquete de Electron.
const { createWriteStream } = rawFs
const { copyFile, mkdir, readdir, rename, stat } = rawFs.promises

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
      const fail = (e: unknown): void => {
        if (failed) return
        failed = true
        zip.close()
        reject(e)
      }
      signal?.addEventListener('abort', () => fail(new Error('Cancelado')))
      zip.on('error', fail)
      zip.on('end', () => {
        if (!failed) resolvePromise()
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
        mkdir(dirname(target), { recursive: true })
          .then(() => {
            zip.openReadStream(entry, (e2, rs) => {
              if (e2 || !rs) return fail(e2 ?? new Error('Entrada ilegible en el zip.'))
              const ws = createWriteStream(target)
              rs.on('error', fail)
              ws.on('error', fail)
              ws.on('close', () => {
                done++
                onProgress?.(done, total)
                zip.readEntry()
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

export async function extractArchive(file: string, destDir: string, onProgress?: ExtractProgress, signal?: AbortSignal): Promise<void> {
  await mkdir(destDir, { recursive: true })
  if (/\.zip$/i.test(file)) return extractZip(file, destDir, onProgress, signal)
  if (/\.7z$/i.test(file)) return extract7z(file, destDir, onProgress, signal)
  throw new Error(`Formato no soportado: ${file}`)
}

/** Si el archivo trae una sola carpeta arriba del todo, esa es la raíz real. */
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
