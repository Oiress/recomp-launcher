import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import yauzl from 'yauzl'
import yazl from 'yazl'
import { compareSaveFiles, excludeRe, fingerprintLine, isCacheDir, MAX_SAVE_FILE, wildcard, type SnapshotMeta } from '@shared/savesync'
import type { BackupInfo } from '@shared/types'
import { getEntry } from './catalog'
import { expandPath, gameCtx, gameManifest, programOs, saveSpecs, untouchedUntilPrepared } from './manifest'
import { paths } from './paths'
import { store } from './store'
import { exists, isDir, readJson, rmrf, safeName, stamp } from './util'

/**
 * Copias de seguridad de partidas.
 *
 * Cada copia es un zip con `meta.json` y una carpeta por entrada de `saves`
 * (`e0/`, `e1/`...). Las entradas se emparejan por posición, como en el
 * formato recomplauncher.json, así que una copia vieja se restaura bien
 * aunque el juego mueva sus partidas en una versión nueva.
 */

// El formato de las copias y de su huella es el mismo en la app Android: src/shared/savesync.ts.
const MAX_FILE = MAX_SAVE_FILE

export { excludeRe }
export type { SnapshotMeta }

export interface SaveTarget {
  index: number
  spec: string
  path: string
  kind: 'dir' | 'file' | 'glob'
  pattern?: RegExp
  /** Lo que no se copia (`saves_exclude`), sobre la ruta relativa con «/». */
  exclude?: RegExp[]
  /** Solo `file`: su nombre en las copias, si aquí se llama de otra manera (el del PC, `pcName`). */
  name?: string
  /**
   * Solo se restaura de una copia cuya entrada sea esta misma (`spec`): con la versión para Linux sin el apartado de
   * partidas del catálogo, la misma posición en el PC puede ser otra cosa.
   */
  sameSpecOnly?: boolean
}

interface FileRec {
  entry: number
  rel: string
  abs: string
  size: number
}

const excluded = (rel: string, ex?: RegExp[]): boolean => !!ex?.some((re) => re.test(rel))

export async function saveTargets(gameId: string): Promise<SaveTarget[]> {
  const game = store.game(gameId)
  if (!game?.installDir) return []
  const entry = await getEntry(gameId)
  const manifest = await gameManifest(game.installDir, entry, game)
  const ctx = gameCtx(game)
  // Las carpetas elegidas a mano se copian enteras.
  const exclude = game.savesOverride?.length ? undefined : (manifest?.saves_exclude ?? []).filter(Boolean).map(excludeRe)
  const linux = programOs(game) === 'linux'
  // Con la versión para Linux, las partidas que dice el catálogo, cada una en la posición de la del PC: así las copias
  // van y vienen entre los dos. (Con Proton no hace falta: el juego guarda donde en Windows, dentro de su prefijo.)
  if (linux && !game.savesOverride?.length && entry.linux?.saves?.length) {
    const out: SaveTarget[] = []
    for (const m of entry.linux.saves) {
      const p = expandPath(m.path, ctx)
      if (!p) continue
      // En las copias va la entrada del PC (la dice el informe del juego), no la ruta de Linux.
      const spec = m.spec ?? entry.manifest?.saves?.[m.index] ?? entry.saves?.[m.index] ?? m.path
      const ex = m.exclude ? m.exclude.filter(Boolean).map(excludeRe) : exclude
      if (m.kind === 'glob') out.push({ index: m.index, spec, path: dirname(p), kind: 'glob', pattern: wildcard(basename(p)), exclude: ex })
      else if (m.kind === 'dir') out.push({ index: m.index, spec, path: p, kind: 'dir', exclude: ex })
      else out.push({ index: m.index, spec, path: p, kind: 'file', name: m.pcName })
    }
    return out
  }
  const specs = saveSpecs(manifest, entry, game)
  const out: SaveTarget[] = []
  for (let i = 0; i < specs.length; i++) {
    const p = expandPath(specs[i], ctx)
    if (!p) continue
    const last = basename(p)
    if (last.includes('*') || last.includes('?')) {
      out.push({ index: i, spec: specs[i], path: dirname(p), kind: 'glob', pattern: wildcard(last), exclude })
    } else if ((await isDir(p)) || (!(await exists(p)) && !/\.[a-z0-9]{1,5}$/i.test(last))) {
      out.push({ index: i, spec: specs[i], path: p, kind: 'dir', exclude })
    } else {
      out.push({ index: i, spec: specs[i], path: p, kind: 'file' })
    }
  }
  if (linux) for (const t of out) t.sameSpecOnly = true
  return out
}

async function walk(dir: string, base: string, entry: number, out: FileRec[], ex?: RegExp[]): Promise<void> {
  let items
  try {
    items = await readdir(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const d of items) {
    const p = join(dir, d.name)
    const rel = relative(base, p).split(sep).join('/')
    if (excluded(rel, ex)) continue
    if (d.isDirectory()) {
      if (isCacheDir(d.name)) continue // las cachés nunca van en las copias
      await walk(p, base, entry, out, ex)
    } else if (d.isFile()) {
      const st = await stat(p)
      if (st.size > MAX_FILE) continue
      out.push({ entry, rel, abs: p, size: st.size })
    }
  }
}

async function collect(targets: SaveTarget[]): Promise<FileRec[]> {
  const out: FileRec[] = []
  for (const t of targets) {
    if (t.kind === 'dir') await walk(t.path, t.path, t.index, out, t.exclude)
    else if (t.kind === 'file') {
      const st = await stat(t.path).catch(() => null)
      if (st?.isFile() && st.size <= MAX_FILE) out.push({ entry: t.index, rel: t.name ?? basename(t.path), abs: t.path, size: st.size })
    } else {
      try {
        for (const d of await readdir(t.path, { withFileTypes: true })) {
          if (d.isFile() && t.pattern?.test(d.name) && !excluded(d.name, t.exclude)) {
            const p = join(t.path, d.name)
            const st = await stat(p)
            if (st.size <= MAX_FILE) out.push({ entry: t.index, rel: d.name, abs: p, size: st.size })
          }
        }
      } catch {
        /* carpeta inexistente */
      }
    }
  }
  out.sort(compareSaveFiles)
  return out
}

function hashFile(file: string): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    const h = createHash('sha256')
    createReadStream(file)
      .on('data', (d) => h.update(d))
      .on('error', reject)
      .on('end', () => resolvePromise(h.digest('hex')))
  })
}

async function fingerprintOf(files: FileRec[]): Promise<string> {
  if (!files.length) return 'empty'
  const h = createHash('sha256')
  for (const f of files) h.update(fingerprintLine({ entry: f.entry, rel: f.rel, size: f.size, sha256: await hashFile(f.abs) }))
  return h.digest('hex')
}

export async function currentFingerprint(gameId: string): Promise<{ fingerprint: string; files: number; bytes: number }> {
  const files = await collect(await saveTargets(gameId))
  return { fingerprint: await fingerprintOf(files), files: files.length, bytes: files.reduce((s, f) => s + f.size, 0) }
}

function infoFromMeta(file: string, meta: SnapshotMeta, bytes: number): BackupInfo {
  return {
    file,
    name: basename(file),
    createdAt: meta.createdAt,
    reason: meta.reason,
    bytes,
    files: meta.files,
    fingerprint: meta.fingerprint,
    version: meta.version
  }
}

/**
 * Crea una copia si las partidas cambiaron desde la última (o siempre, con force).
 * Devuelve null si no hay partidas o no hubo cambios.
 */
export async function createSnapshot(gameId: string, reason: string, opts: { force?: boolean } = {}): Promise<BackupInfo | null> {
  const game = store.game(gameId)
  if (!game) return null
  const targets = await saveTargets(gameId)
  const files = await collect(targets)
  if (!files.length) return null
  const fingerprint = await fingerprintOf(files)
  if (!opts.force && fingerprint === game.lastBackupFingerprint) return null

  const createdAt = new Date().toISOString()
  const meta: SnapshotMeta = {
    format: 1,
    gameId,
    createdAt,
    reason,
    device: store.settings.deviceName,
    version: game.version,
    fingerprint,
    files: files.length,
    bytes: files.reduce((s, f) => s + f.size, 0),
    entries: targets.map((t) => ({ index: t.index, spec: t.spec, kind: t.kind }))
  }
  const dir = paths.backups(gameId)
  await mkdir(dir, { recursive: true })
  const file = join(dir, `${stamp(new Date(createdAt))}_${safeName(reason)}.zip`)
  const tmp = `${file}.tmp`
  const zip = new yazl.ZipFile()
  zip.addBuffer(Buffer.from(JSON.stringify(meta, null, 2)), 'meta.json')
  for (const f of files) zip.addFile(f.abs, `e${f.entry}/${f.rel}`)
  zip.end()
  await pipeline(zip.outputStream, createWriteStream(tmp))
  await rename(tmp, file)
  await writeFile(`${file}.json`, JSON.stringify(meta, null, 2))
  await store.updateGame(gameId, { lastBackupFingerprint: fingerprint })
  await pruneSnapshots(gameId)
  const st = await stat(file)
  return infoFromMeta(file, meta, st.size)
}

export async function listSnapshots(gameId: string): Promise<BackupInfo[]> {
  const dir = paths.backups(gameId)
  let names: string[] = []
  try {
    names = (await readdir(dir)).filter((n) => n.endsWith('.zip'))
  } catch {
    return []
  }
  const out: BackupInfo[] = []
  for (const n of names) {
    const file = join(dir, n)
    const meta = await readJson<SnapshotMeta | null>(`${file}.json`, null)
    const st = await stat(file).catch(() => null)
    if (meta && st) out.push(infoFromMeta(file, meta, st.size))
  }
  return out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

async function pruneSnapshots(gameId: string): Promise<void> {
  const keep = Math.max(1, store.settings.keepBackups || 10)
  const list = await listSnapshots(gameId)
  for (const old of list.slice(keep)) {
    await rm(old.file, { force: true })
    await rm(`${old.file}.json`, { force: true })
  }
}

export async function deleteSnapshot(gameId: string, file: string): Promise<void> {
  const dir = resolve(paths.backups(gameId))
  if (!resolve(file).startsWith(dir + sep)) throw new Error('Copia fuera de la carpeta de copias.')
  await rm(file, { force: true })
  await rm(`${file}.json`, { force: true })
}

/** Lee meta.json de un zip de copia (las de la nube no traen el .json al lado). */
export function readSnapshotMeta(zipFile: string): Promise<SnapshotMeta> {
  return new Promise((resolvePromise, reject) => {
    yauzl.open(zipFile, { lazyEntries: true, autoClose: true }, (err, zip) => {
      if (err || !zip) return reject(err ?? new Error('Zip ilegible'))
      let found = false
      zip.on('entry', (entry: yauzl.Entry) => {
        if (entry.fileName !== 'meta.json') return zip.readEntry()
        found = true
        zip.openReadStream(entry, (e2, rs) => {
          if (e2 || !rs) return reject(e2)
          const chunks: Buffer[] = []
          rs.on('data', (c: Buffer) => chunks.push(c))
          rs.on('end', () => {
            try {
              resolvePromise(JSON.parse(Buffer.concat(chunks).toString('utf8')) as SnapshotMeta)
            } catch (e) {
              reject(e)
            }
            zip.close()
          })
        })
      })
      zip.on('end', () => {
        if (!found) reject(new Error('La copia no tiene meta.json'))
      })
      zip.on('error', reject)
      zip.readEntry()
    })
  })
}

/** Las entradas (e0/, e1/…) que traen algún fichero en una copia. */
function entriesWithFiles(zipFile: string): Promise<Set<number>> {
  return new Promise((resolvePromise, reject) => {
    yauzl.open(zipFile, { lazyEntries: true, autoClose: true }, (err, zip) => {
      if (err || !zip) return reject(err ?? new Error('Zip ilegible'))
      const out = new Set<number>()
      zip.on('entry', (entry: yauzl.Entry) => {
        const m = /^e(\d+)\/.*[^/]$/.exec(entry.fileName)
        if (m) out.add(Number(m[1]))
        zip.readEntry()
      })
      zip.on('end', () => resolvePromise(out))
      zip.on('error', reject)
      zip.readEntry()
    })
  })
}

/** Vacía una carpeta de partidas, menos las cachés y lo que no va en las copias (`saves_exclude`). */
async function clearSaveDir(dir: string, ex?: RegExp[], base = dir): Promise<void> {
  let items
  try {
    items = await readdir(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const d of items) {
    const p = join(dir, d.name)
    if (d.isDirectory() && d.name.toLowerCase() === 'cache') continue
    if (excluded(relative(base, p).split(sep).join('/'), ex)) continue
    // Con exclusiones, una carpeta puede guardar dentro algo que no se toca: se vacía por partes.
    if (d.isDirectory() && ex?.length) await clearSaveDir(p, ex, base)
    else await rmrf(p)
  }
}

/** Restaura una copia. Antes guarda una copia de lo que hay ahora, por si acaso. */
export async function restoreSnapshot(gameId: string, zipFile: string): Promise<void> {
  const meta = await readSnapshotMeta(zipFile)
  if (meta.gameId && meta.gameId !== gameId) throw new Error('Esa copia es de otro juego.')
  // Una entrada que llega vacía no se vacía aquí: el otro equipo puede no tenerla (el móvil no
  // tiene las partidas a pantalla partida de Recompia), y eso no quiere decir que se borrasen.
  const filled = await entriesWithFiles(zipFile)
  const all = await saveTargets(gameId)
  // Una entrada que aquí solo vale si es la misma (Linux sin el apartado de partidas del catálogo) se salta si no lo es.
  const targets = all.filter((t) => !t.sameSpecOnly || meta.entries.some((e) => e.index === t.index && e.spec === t.spec))
  const entries = meta.entries.filter((e) => filled.has(e.index) && targets.some((t) => t.index === e.index))
  if (!entries.length && targets.length < all.length && filled.size)
    throw new Error('Esa copia no trae nada que se pueda poner aquí: es de otro equipo, y en la versión para Linux de este juego las partidas van en otro sitio.')
  const game = store.game(gameId)
  if (game) {
    // Antes de la primera preparación no se escribe nada dentro de la carpeta del juego.
    const manifest = await gameManifest(game.installDir, await getEntry(gameId).catch(() => undefined), game)
    for (const e of entries) {
      const t = targets.find((x) => x.index === e.index)
      if (t && (await untouchedUntilPrepared(manifest, game, t.path)))
        throw new Error('Prepara el juego antes de restaurar esta copia: la preparación necesita su carpeta tal y como quedó al instalar.')
    }
  }
  await createSnapshot(gameId, 'antes-de-restaurar', { force: true })
  const byIndex = new Map(targets.map((t) => [t.index, t]))

  // Vaciamos cada destino que la copia trae con algo dentro.
  for (const e of entries) {
    const t = byIndex.get(e.index)
    if (!t) continue
    if (t.kind === 'dir') {
      await mkdir(t.path, { recursive: true })
      await clearSaveDir(t.path, t.exclude)
    } else if (t.kind === 'glob') {
      try {
        for (const d of await readdir(t.path, { withFileTypes: true }))
          if (d.isFile() && t.pattern?.test(d.name) && !excluded(d.name, t.exclude)) await rm(join(t.path, d.name), { force: true })
      } catch {
        /* nada que borrar */
      }
    }
  }

  await new Promise<void>((resolvePromise, reject) => {
    yauzl.open(zipFile, { lazyEntries: true, autoClose: true }, (err, zip) => {
      if (err || !zip) return reject(err ?? new Error('Zip ilegible'))
      zip.on('error', reject)
      zip.on('end', () => resolvePromise())
      zip.on('entry', (entry: yauzl.Entry) => {
        const m = /^e(\d+)\/(.+)$/.exec(entry.fileName)
        const t = m ? byIndex.get(Number(m[1])) : undefined
        if (!m || !t || entry.fileName.endsWith('/')) return zip.readEntry()
        // Una copia vieja puede traer lo que ahora no va en las copias: no se pisa.
        if (t.kind !== 'file' && excluded(m[2], t.exclude)) return zip.readEntry()
        const base = t.kind === 'file' ? dirname(t.path) : t.path
        const rel = t.kind === 'file' ? basename(t.path) : m[2]
        const target = resolve(base, rel)
        if (!target.startsWith(resolve(base) + sep)) return zip.readEntry()
        mkdir(dirname(target), { recursive: true })
          .then(() =>
            zip.openReadStream(entry, (e2, rs) => {
              if (e2 || !rs) return reject(e2)
              const ws = createWriteStream(target)
              ws.on('close', () => zip.readEntry())
              ws.on('error', reject)
              rs.pipe(ws)
            })
          )
          .catch(reject)
      })
      zip.readEntry()
    })
  })
  await store.updateGame(gameId, { lastBackupFingerprint: meta.fingerprint })
  await store.savesReplaced(gameId)
}
