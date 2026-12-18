import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { randomBytes } from 'node:crypto'
import {
  RELEASE_INDEX_FILE,
  RELEASE_STATUS_FILE,
  generatedFresh,
  parseReleaseIndex,
  parseReleaseStatus,
  releaseIndexUrl,
  type ReleaseIndex
} from '@shared/releaseindex'
import { USER_AGENT } from './github'
import { paths } from './paths'
import { launcherRepo } from './store'

/**
 * El índice de releases en el PC (ver src/shared/releaseindex.ts).
 *
 * Sin sesión de GitHub, las releases de los juegos del catálogo y las del propio launcher salen de aquí, y no gastan
 * las 60 consultas por hora que GitHub deja sin sesión. Se pide sin credenciales a raw.githubusercontent.com, como
 * mucho cada 10 minutos: primero el estado, que es pequeño, y el índice solo si ha cambiado. El índice se guarda en
 * la caché del perfil para no volver a bajarlo al abrir.
 */

const CHECK_EVERY = 10 * 60_000

interface Held {
  index: ReleaseIndex
  etag?: string
  /** El `generatedAt` del último estado que coincidía con este índice. Solo en memoria: se comprueba al abrir. */
  confirmedAt?: string
}

let held: Held | null | undefined
let checkedAt = 0
let pending: Promise<void> | null = null

const file = (): string => join(paths.cache(), 'releases-index.json')

/** En las pruebas, RL_RELEASE_INDEX=http://127.0.0.1:<puerto> lo pide a un servidor local. Solo localhost. */
function testBase(): string | undefined {
  const v = process.env.RL_RELEASE_INDEX
  if (!v) return undefined
  try {
    const u = new URL(v)
    if (u.protocol === 'http:' && (u.hostname === '127.0.0.1' || u.hostname === 'localhost')) return u.origin
  } catch {
    /* no vale */
  }
  return undefined
}

function url(name: string): string {
  const base = testBase()
  return base ? `${base}/${name}` : releaseIndexUrl(launcherRepo(), name)
}

async function get(name: string, etag?: string): Promise<{ status: number; text?: string; etag?: string }> {
  const headers: Record<string, string> = { 'User-Agent': USER_AGENT }
  if (etag) headers['If-None-Match'] = etag
  const res = await fetch(url(name), { headers, signal: AbortSignal.timeout(name === RELEASE_STATUS_FILE ? 15_000 : 60_000) })
  if (res.status !== 200) return { status: res.status }
  return { status: 200, text: await res.text(), etag: res.headers.get('etag') ?? undefined }
}

async function load(): Promise<void> {
  if (held !== undefined) return
  try {
    const saved = JSON.parse(await readFile(file(), 'utf8')) as { etag?: string; index?: unknown }
    const index = parseReleaseIndex(saved.index)
    held = index ? { index, etag: typeof saved.etag === 'string' ? saved.etag : undefined } : null
  } catch {
    held = null
  }
}

/** Se guarda tal como llegó (sin volver a escribir el JSON entero), y solo cuando cambia. */
async function save(text: string, etag: string | undefined): Promise<void> {
  const target = file()
  await mkdir(dirname(target), { recursive: true })
  const tmp = `${target}.${randomBytes(4).toString('hex')}.tmp`
  await writeFile(tmp, `{"etag":${JSON.stringify(etag ?? null)},"index":${text}}`, 'utf8')
  await rename(tmp, target)
}

async function refresh(): Promise<void> {
  await load()
  const st = await get(RELEASE_STATUS_FILE)
  const status = st.status === 200 ? parseReleaseStatus(st.text) : null
  // Sin estado, o de hace más de un día (la tarea se ha parado): no se confirma, y el índice deja de usarse solo.
  if (!status || !generatedFresh(status.generatedAt)) return
  const revision = status.revisions[RELEASE_INDEX_FILE]
  if (!revision) return
  if (held?.index.revision !== revision) {
    const r = await get(RELEASE_INDEX_FILE, held?.etag)
    if (r.status === 200 && r.text) {
      const index = parseReleaseIndex(r.text)
      if (!index) return
      held = { index, etag: r.etag }
      await save(r.text, r.etag).catch(() => undefined)
    } else if (r.status !== 304 || !held) return
    // Si aún llega el de antes (raw.githubusercontent.com los guarda 5 minutos), vale: es de hace un momento.
  }
  held!.confirmedAt = status.generatedAt
}

/**
 * El índice, si se ha podido comprobar que es de hace menos de un día. Sin él, nada: se pregunta a la API.
 * Varias llamadas a la vez esperan a la misma comprobación.
 */
export async function releaseIndex(): Promise<ReleaseIndex | null> {
  if (!pending && Date.now() - checkedAt >= CHECK_EVERY) {
    checkedAt = Date.now()
    pending = refresh()
      .catch(() => undefined)
      .finally(() => {
        pending = null
      })
  }
  if (pending) await pending
  return held?.confirmedAt && generatedFresh(held.confirmedAt) ? held.index : null
}
