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
  onProgress?: (p: DownloadProgress) => void
}

/** Descarga a disco en streaming, calculando el SHA-256 sobre la marcha. */
export async function downloadFile(url: string, dest: string, opts: DownloadOptions = {}): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, ...opts.headers },
    signal: opts.signal,
    redirect: 'follow'
  })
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
    throw new Error('El fichero descargado no coincide con el SHA-256 que publica GitHub. Prueba otra vez.')
  }
  await rename(tmp, dest)
  return digest
}
