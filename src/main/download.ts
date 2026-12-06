import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { once } from 'node:events'
import { dirname } from 'node:path'
import { USER_AGENT } from './github'

export interface DownloadProgress {
  bytes: number
  total: number
  speed: number
}

export interface DownloadOptions {
  headers?: Record<string, string>
  signal?: AbortSignal
  totalHint?: number
  expectedSha256?: string
  /** Quién publica ese SHA-256, para el aviso si no coincide («GitHub», «el proyecto en su SHA256SUMS firmado»...). */
  hashFrom?: string
  onProgress?: (p: DownloadProgress) => void
}

/** Espera `ms`, o hasta que se cancele. */
function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const onAbort = (): void => {
      clearTimeout(timer)
      reject(signal?.reason)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Un fetch con paciencia: si el servidor pide calma (429; git.magicbean.dev, tras Cloudflare, corta con «error code:
 * 1015» cuando se le piden varios ficheros seguidos) o no está (503), espera lo que diga Retry-After (o 2, 5 y 10 s)
 * y lo vuelve a pedir. `init` se pide de nuevo en cada intento (cada uno con su propio plazo).
 */
async function fetchPatient(url: string, init: () => RequestInit, signal?: AbortSignal): Promise<Response> {
  const pauses = [2000, 5000, 10_000]
  for (let i = 0; ; i++) {
    const res = await fetch(url, init())
    if ((res.status !== 429 && res.status !== 503) || i >= pauses.length) return res
    const after = Number(res.headers.get('retry-after'))
    await res.body?.cancel().catch(() => undefined)
    await wait(after > 0 ? Math.min(after * 1000, 15_000) : pauses[i], signal)
  }
}

const busyMessage = 'El servidor pide esperar: demasiadas descargas seguidas. Prueba otra vez dentro de unos minutos.'

/** Descarga a disco en streaming, calculando el SHA-256 sobre la marcha. */
export async function downloadFile(url: string, dest: string, opts: DownloadOptions = {}): Promise<string> {
  const res = await fetchPatient(
    url,
    () => ({ headers: { 'User-Agent': USER_AGENT, ...opts.headers }, signal: opts.signal, redirect: 'follow' }),
    opts.signal
  )
  if (res.status === 429) throw new Error(busyMessage)
  if (!res.ok || !res.body) throw new Error(`La descarga falló (HTTP ${res.status}).`)
  const total = Number(res.headers.get('content-length')) || opts.totalHint || 0

  await mkdir(dirname(dest), { recursive: true })
  const tmp = `${dest}.part`
  const out = createWriteStream(tmp)
  const hash = createHash('sha256')
  const reader = res.body.getReader()
  let bytes = 0
  let lastEmit = 0
  let windowStart = Date.now()
  let windowBytes = 0
  let speed = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      hash.update(value)
      if (!out.write(value)) await once(out, 'drain')
      bytes += value.length
      windowBytes += value.length
      const now = Date.now()
      if (now - windowStart >= 1000) {
        speed = (windowBytes * 1000) / (now - windowStart)
        windowStart = now
        windowBytes = 0
      }
      if (now - lastEmit > 200) {
        lastEmit = now
        opts.onProgress?.({ bytes, total, speed })
      }
    }
    await new Promise<void>((resolve, reject) => {
      out.end((err?: Error | null) => (err ? reject(err) : resolve()))
    })
  } catch (err) {
    out.destroy()
    await rm(tmp, { force: true })
    throw err
  }
  opts.onProgress?.({ bytes, total: total || bytes, speed })
  const digest = hash.digest('hex')
  if (opts.expectedSha256 && digest.toLowerCase() !== opts.expectedSha256.toLowerCase()) {
    await rm(tmp, { force: true })
    throw new Error(`El fichero descargado no coincide con el SHA-256 que publica ${opts.hashFrom ?? 'GitHub'}. Prueba otra vez.`)
  }
  await rename(tmp, dest)
  return digest
}

/** Un fichero pequeño (unas sumas, una firma...) entero en memoria. Como las descargas: sin sesión. */
export async function fetchSmall(url: string, signal?: AbortSignal, max = 1 << 20): Promise<Uint8Array> {
  const name = decodeURIComponent(url.split('/').pop() ?? url)
  const res = await fetchPatient(
    url,
    () => {
      const timeout = AbortSignal.timeout(30_000)
      return { headers: { 'User-Agent': USER_AGENT }, signal: signal ? AbortSignal.any([signal, timeout]) : timeout, redirect: 'follow' }
    },
    signal
  )
  if (res.status === 429) throw new Error(busyMessage)
  if (!res.ok) throw new Error(`No he podido leer ${name} (HTTP ${res.status}).`)
  if (Number(res.headers.get('content-length')) > max) throw new Error(`${name} es demasiado grande para ser lo que dice.`)
  const data = new Uint8Array(await res.arrayBuffer())
  if (data.length > max) throw new Error(`${name} es demasiado grande para ser lo que dice.`)
  return data
}
