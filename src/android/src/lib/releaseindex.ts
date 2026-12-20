// El índice de releases en el móvil (ver src/shared/releaseindex.ts): el de los juegos del catálogo de Android y
// el de la propia app. Sin token, las releases salen de aquí, sin gastar las 60 consultas por hora que GitHub deja
// sin cuenta (y que el PC de la misma red también gasta).
//
// Se pide sin credenciales a raw.githubusercontent.com, como mucho cada 10 minutos: primero el estado, que es
// pequeño, y el índice solo si ha cambiado. Se guarda en la caché (localStorage) para no volver a bajarlo al abrir.
import { DEFAULT_LAUNCHER_REPO } from '@shared/launcher'
import {
  RELEASE_INDEX_ANDROID_FILE,
  RELEASE_STATUS_FILE,
  generatedFresh,
  parseReleaseIndex,
  parseReleaseStatus,
  releaseIndexUrl,
  type ReleaseIndex
} from '@shared/releaseindex'
import { getJson } from './http'
import { isNative } from './native'
import { cacheGet, cachePut } from './store'

const CHECK_EVERY = 10 * 60_000
const KEY = 'releases-index'

interface Held {
  index: ReleaseIndex
  etag?: string
  /** El `generatedAt` del último estado que coincidía con este índice. Solo en memoria: se comprueba al abrir. */
  confirmedAt?: string
}

let held: Held | null | undefined
let checkedAt = 0
let pending: Promise<void> | null = null

// En el navegador de pruebas (npm run android:dev), rl-dev-index en localStorage lo pide a un servidor en 127.0.0.1.
// En el móvil, nunca.
function devBase(): string | null {
  if (isNative || !import.meta.env.DEV) return null
  const v = localStorage.getItem('rl-dev-index')
  return v && /^http:\/\/127\.0\.0\.1:\d+$/.test(v) ? v : null
}

const url = (file: string): string => {
  const base = devBase()
  return base ? `${base}/${file}` : releaseIndexUrl(DEFAULT_LAUNCHER_REPO, file)
}

function load(): void {
  if (held !== undefined) return
  const saved = cacheGet<unknown>(KEY)
  const index = saved ? parseReleaseIndex(saved.data) : null
  held = index ? { index, etag: saved?.etag } : null
}

async function refresh(): Promise<void> {
  load()
  const st = await getJson<unknown>(url(RELEASE_STATUS_FILE), {}, 15000)
  const status = st.status === 200 ? parseReleaseStatus(st.data) : null
  // Sin estado, o de hace más de un día (la tarea se ha parado): no se confirma, y el índice deja de usarse solo.
  if (!status || !generatedFresh(status.generatedAt)) return
  const revision = status.revisions[RELEASE_INDEX_ANDROID_FILE]
  if (!revision) return
  if (held?.index.revision !== revision) {
    const r = await getJson<unknown>(url(RELEASE_INDEX_ANDROID_FILE), held?.etag ? { 'If-None-Match': held.etag } : {}, 60000)
    if (r.status === 200) {
      const index = parseReleaseIndex(r.data)
      if (!index) return
      held = { index, etag: r.headers.etag }
      cachePut(KEY, { etag: r.headers.etag, at: Date.now(), data: index })
    } else if (r.status !== 304 || !held) return
    // Si aún llega el de antes (raw.githubusercontent.com los guarda 5 minutos), vale: es de hace un momento.
  }
  held!.confirmedAt = status.generatedAt
}

/**
 * El índice, si se ha podido comprobar que es de hace menos de un día. Sin él, nada: se pregunta a GitHub.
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
