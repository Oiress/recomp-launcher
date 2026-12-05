import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { net, protocol } from 'electron'
import { USER_AGENT } from './github'
import { paths } from './paths'
import { sha1 } from './util'

/**
 * Protocolo rl-art:// para las imágenes de los juegos.
 * rl-art://img/?u=<url o ruta local>. Las remotas se guardan en caché la
 * primera vez, así que la biblioteca se ve igual sin conexión.
 */

export function registerArtScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: 'rl-art', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
  ])
}

const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon'
}

const pending = new Map<string, Promise<string | null>>()

async function findCached(key: string): Promise<string | null> {
  try {
    const hit = (await readdir(paths.art())).find((n) => n.startsWith(`${key}.`))
    return hit ? join(paths.art(), hit) : null
  } catch {
    return null
  }
}

async function fetchToCache(url: string): Promise<string | null> {
  const key = sha1(url)
  const cached = await findCached(key)
  if (cached) return cached
  const res = await net.fetch(url, { headers: { 'User-Agent': USER_AGENT } })
  if (!res.ok) return null
  const type = res.headers.get('content-type') ?? ''
  let ext = Object.entries(TYPES).find(([, t]) => type.startsWith(t))?.[0]
  ext ??= extname(new URL(url).pathname).toLowerCase() || '.img'
  const file = join(paths.art(), `${key}${ext}`)
  await mkdir(paths.art(), { recursive: true })
  await writeFile(file, Buffer.from(await res.arrayBuffer()))
  return file
}

export function registerArtProtocol(): void {
  protocol.handle('rl-art', async (req) => {
    try {
      const target = new URL(req.url).searchParams.get('u')
      if (!target) return new Response(null, { status: 400 })
      let file: string | null
      if (/^https?:\/\//i.test(target)) {
        let p = pending.get(target)
        if (!p) {
          p = fetchToCache(target).finally(() => pending.delete(target))
          pending.set(target, p)
        }
        file = await p
      } else {
        // Solo imágenes locales: nada de servir otros ficheros del disco.
        if (!TYPES[extname(target).toLowerCase()]) return new Response(null, { status: 403 })
        file = target
      }
      if (!file) return new Response(null, { status: 404 })
      const body = await readFile(file)
      return new Response(new Uint8Array(body), {
        headers: {
          'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'max-age=31536000'
        }
      })
    } catch {
      return new Response(null, { status: 404 })
    }
  })
}
