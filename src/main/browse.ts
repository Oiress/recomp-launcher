import { access, readdir, stat, statfs } from 'node:fs/promises'
import { dirname, join, parse, resolve } from 'node:path'
import type { FsEntry, FsListing, FsPlace } from '@shared/types'

/**
 * Explorador de archivos para big picture: con el mando no se puede usar el diálogo de
 * Windows, así que la interfaz pinta el suyo con lo que da este módulo. Solo lista
 * nombres, tamaños y fechas; nunca lee el contenido de nada.
 */

const MAX_ENTRIES = 2000

/** Lo que el Explorador de Windows esconde y no sirve para elegir una copia del juego. */
const HIDDEN = new Set([
  '$recycle.bin',
  'system volume information',
  'recovery',
  'config.msi',
  'msocache',
  'documents and settings',
  'pagefile.sys',
  'hiberfil.sys',
  'swapfile.sys',
  'dumpstack.log',
  'dumpstack.log.tmp',
  'desktop.ini',
  'thumbs.db',
  // Uniones de compatibilidad del perfil: ocultas en el Explorador y, al abrirlas, «acceso denegado».
  'application data',
  'cookies',
  'local settings',
  'my documents',
  'nethood',
  'printhood',
  'recent',
  'sendto',
  'start menu',
  'templates',
  'configuración local',
  'datos de programa',
  'entorno de red',
  'impresoras',
  'menú inicio',
  'mis documentos',
  'plantillas',
  'reciente'
])

export function isHiddenName(name: string): boolean {
  const n = name.toLowerCase()
  return n.startsWith('.') || n.startsWith('$') || n.startsWith('~$') || n.startsWith('ntuser.') || HIDDEN.has(n)
}

const collator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' })

/** Carpetas primero; después, por nombre como lo ordenaría una persona (2 antes que 10). */
export function sortEntries(a: Pick<FsEntry, 'name' | 'dir'>, b: Pick<FsEntry, 'name' | 'dir'>): number {
  if (a.dir !== b.dir) return a.dir ? -1 : 1
  return collator.compare(a.name, b.name)
}

function plainError(err: unknown): string {
  const code = (err as NodeJS.ErrnoException)?.code
  switch (code) {
    case 'EACCES':
    case 'EPERM':
      return 'Windows no deja abrir esta carpeta.'
    case 'ENOENT':
      return 'Esa carpeta ya no existe.'
    case 'ENOTDIR':
      return 'No es una carpeta.'
    case 'EBUSY':
      return 'La carpeta está ocupada. Prueba otra vez en un momento.'
    case 'ENODEV':
    case 'ENXIO':
      return 'La unidad no está disponible.'
    default:
      return err instanceof Error ? err.message : String(err)
  }
}

/** Para cada elemento, en tandas: con miles de ficheros no se abren miles de consultas a la vez. */
async function inBatches<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))))
  return out
}

export async function listDir(dir: string): Promise<FsListing> {
  const path = resolve(dir)
  const root = parse(path).root
  const parent = path.toLowerCase() === root.toLowerCase() ? undefined : dirname(path)
  let dirents
  try {
    dirents = await readdir(path, { withFileTypes: true })
  } catch (err) {
    return { path, parent, entries: [], error: plainError(err) }
  }

  const visible = dirents.filter((d) => !isHiddenName(d.name))
  const classified = await inBatches(visible, 64, async (d): Promise<FsEntry | null> => {
    const full = join(path, d.name)
    if (d.isDirectory()) return { name: d.name, path: full, dir: true }
    if (d.isFile()) return { name: d.name, path: full, dir: false }
    if (d.isSymbolicLink()) {
      // Un acceso directo de carpeta (o una unión): se sigue para saber qué es.
      try {
        const s = await stat(full)
        if (s.isDirectory() || s.isFile()) return { name: d.name, path: full, dir: s.isDirectory() }
      } catch {
        /* roto: no se enseña */
      }
    }
    return null
  })

  const all = classified.filter((e): e is FsEntry => e !== null).sort(sortEntries)
  const entries = all.slice(0, MAX_ENTRIES)
  // Tamaño y fecha de los ficheros (de las carpetas no hacen falta).
  await inBatches(entries, 64, async (e) => {
    if (e.dir) return
    try {
      const s = await stat(e.path)
      e.size = s.size
      e.modified = s.mtime.toISOString()
    } catch {
      /* sin permiso: sin tamaño */
    }
  })
  return { path, parent, entries, truncated: all.length > entries.length || undefined }
}

function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((done) => {
    const t = setTimeout(() => done(fallback), ms)
    p.then(
      (v) => {
        clearTimeout(t)
        done(v)
      },
      () => {
        clearTimeout(t)
        done(fallback)
      }
    )
  })
}

async function isDir(p: string): Promise<boolean> {
  try {
    return (await stat(p)).isDirectory()
  } catch {
    return false
  }
}

/**
 * En Linux: la raíz y lo que hay montado donde se montan las tarjetas SD, los discos USB y los otros discos
 * (/run/media, /media y /mnt), con su espacio libre.
 */
async function linuxDrives(): Promise<FsPlace[]> {
  const user = process.env.USER ?? ''
  const mounts: string[] = []
  for (const base of ['/run/media', '/media', '/mnt']) {
    for (const d of await readdir(base, { withFileTypes: true }).catch(() => [])) {
      if (!d.isDirectory()) continue
      const p = join(base, d.name)
      // /run/media/<usuario>/<disco> y /media/<usuario>/<disco>: los discos van una carpeta más abajo.
      if (d.name === user && base !== '/mnt') {
        for (const e of await readdir(p, { withFileTypes: true }).catch(() => [])) if (e.isDirectory()) mounts.push(join(p, e.name))
      } else mounts.push(p)
    }
  }
  const out: FsPlace[] = []
  for (const p of ['/', ...mounts]) {
    const space = await withTimeout(
      statfs(p).then((s) => ({ free: s.bavail * s.bsize, total: s.blocks * s.bsize })),
      1500,
      null
    )
    out.push({ kind: 'drive', label: p === '/' ? '/' : (p.split('/').pop() ?? p), path: p, free: space?.free, total: space?.total })
  }
  return out
}

/** Las unidades de Windows (C:, D:…) con su espacio libre. Una unidad de red caída no bloquea: se salta. */
export async function drives(): Promise<FsPlace[]> {
  if (process.platform === 'linux') return linuxDrives()
  if (process.platform !== 'win32') return [{ kind: 'drive', label: '/', path: '/' }]
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  const found = await Promise.all(
    letters.map(async (l): Promise<FsPlace | null> => {
      const p = `${l}:\\`
      const ok = await withTimeout(
        access(p).then(() => true),
        1500,
        false
      )
      if (!ok) return null
      const space = await withTimeout(
        statfs(p).then((s) => ({ free: s.bavail * s.bsize, total: s.blocks * s.bsize })),
        1500,
        null
      )
      return { kind: 'drive', label: `${l}:`, path: p, free: space?.free, total: space?.total }
    })
  )
  return found.filter((d): d is FsPlace => d !== null)
}

export interface KnownFolders {
  home: string
  desktop?: string
  downloads?: string
  documents?: string
  library?: string
}

/** Por dónde empezar: las carpetas de siempre y las unidades. */
export async function places(known: KnownFolders): Promise<FsPlace[]> {
  const folders: [FsPlace['kind'], string, string | undefined][] = [
    ['desktop', 'Escritorio', known.desktop],
    ['downloads', 'Descargas', known.downloads],
    ['documents', 'Documentos', known.documents],
    ['home', 'Tu carpeta', known.home],
    ['library', 'Carpeta de recomps', known.library]
  ]
  const out: FsPlace[] = []
  for (const [kind, label, p] of folders) if (p && (await isDir(p))) out.push({ kind, label, path: p })
  out.push(...(await drives()))
  return out
}
