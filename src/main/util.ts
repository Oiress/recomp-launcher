import { createHash, randomBytes } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const text = await readFile(file, 'utf8')
    return JSON.parse(text.replace(/^﻿/, '')) as T
  } catch {
    return fallback
  }
}

/** Escritura atómica: primero a un temporal y luego se renombra. */
export async function writeJson(file: string, data: unknown): Promise<void> {
  await mkdir(dirname(file), { recursive: true })
  const tmp = `${file}.${randomBytes(4).toString('hex')}.tmp`
  await writeFile(tmp, JSON.stringify(data, null, 2), 'utf8')
  await rename(tmp, file)
}

export async function exists(p: string): Promise<boolean> {
  try {
    await stat(p)
    return true
  } catch {
    return false
  }
}

export async function isDir(p: string): Promise<boolean> {
  try {
    return (await stat(p)).isDirectory()
  } catch {
    return false
  }
}

export async function sha256File(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256')
    const s = createReadStream(file)
    s.on('data', (d) => hash.update(d))
    s.on('error', reject)
    s.on('end', () => resolve(hash.digest('hex')))
  })
}

export function sha1(text: string): string {
  return createHash('sha1').update(text).digest('hex')
}

export async function rmrf(p: string): Promise<void> {
  await rm(p, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 })
}

/** "v0.23.1" -> "0.23.1"; deja intactas las etiquetas que no son versiones. */
export function versionFromTag(tag: string): string {
  return tag.replace(/^(release[-_ ]?|version[-_ ]?|v)/i, '')
}

/** Compara versiones tipo semver de forma tolerante. Devuelve <0, 0 o >0. */
export function compareVersions(a: string, b: string): number {
  const pa = versionFromTag(a).split(/[.+-]/)
  const pb = versionFromTag(b).split(/[.+-]/)
  const n = Math.max(pa.length, pb.length)
  for (let i = 0; i < n; i++) {
    const x = pa[i] ?? '0'
    const y = pb[i] ?? '0'
    const nx = Number(x)
    const ny = Number(y)
    if (!Number.isNaN(nx) && !Number.isNaN(ny)) {
      if (nx !== ny) return nx - ny
    } else if (x !== y) {
      return x < y ? -1 : 1
    }
  }
  return 0
}

/** Una versión publicada: su etiqueta, su número y cuándo salió. */
export interface VersionPoint {
  tag?: string
  version?: string
  /** Fecha de publicación (ISO). */
  date?: string
}

/**
 * Ordena dos versiones publicadas (<0, 0 o >0). Por número de versión; si alguna no lo es (las nocturnas de
 * Longshot: «nightly-1300-568c1307»), por fecha de publicación: «4.1.0» contra «nightly-…» no se puede comparar
 * como texto.
 */
export function compareReleases(a: VersionPoint, b: VersionPoint): number {
  if (a.tag && b.tag && a.tag === b.tag) return 0
  const va = a.version ?? ''
  const vb = b.version ?? ''
  const numeric = (v: string): boolean => /^\d/.test(versionFromTag(v))
  if (!numeric(va) || !numeric(vb)) {
    const da = Date.parse(a.date ?? '')
    const db = Date.parse(b.date ?? '')
    if (!Number.isNaN(da) && !Number.isNaN(db) && da !== db) return da - db
  }
  return compareVersions(va, vb)
}

export function stamp(date = new Date()): string {
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}-${p(date.getHours())}${p(date.getMinutes())}${p(date.getSeconds())}`
}

export function safeName(text: string): string {
  return text.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'pc'
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message
  return String(err)
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}
