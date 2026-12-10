// GET de JSON. En el móvil va por CapacitorHttp (nativo, sin límites de CORS: recomplauncher.com no
// manda cabeceras CORS); en el navegador de pruebas, por fetch y el proxy de Vite.
import { CapacitorHttp } from '@capacitor/core'
import { isNative } from './native'

export interface HttpResult<T> {
  status: number
  /** El cuerpo ya leído como JSON (null si no había, o si era un 304). */
  data: T | null
  /** Cabeceras, con el nombre en minúsculas. */
  headers: Record<string, string>
}

export class NetworkError extends Error {}

function lower(h: Record<string, string> | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(h ?? {})) out[k.toLowerCase()] = String(v)
  return out
}

function parse(body: unknown): unknown {
  if (typeof body !== 'string') return body ?? null
  if (!body) return null
  try {
    return JSON.parse(body)
  } catch {
    return null
  }
}

/** En el navegador de pruebas, recomplauncher.com va por el proxy de Vite (/rlcom). */
function browserUrl(url: string): string {
  return url.replace(/^https:\/\/recomplauncher\.com\//, '/rlcom/')
}

export async function getJson<T>(url: string, headers: Record<string, string> = {}, timeoutMs = 20000): Promise<HttpResult<T>> {
  const host = new URL(url).host
  if (isNative) {
    try {
      const r = await CapacitorHttp.get({ url, headers, responseType: 'json', connectTimeout: timeoutMs, readTimeout: timeoutMs })
      return { status: r.status, data: r.status === 304 ? null : (parse(r.data) as T | null), headers: lower(r.headers) }
    } catch {
      throw new NetworkError(`No hay conexión con ${host}.`)
    }
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(browserUrl(url), { headers, signal: ctrl.signal, cache: 'no-store' })
    const h: Record<string, string> = {}
    res.headers.forEach((v, k) => (h[k.toLowerCase()] = v))
    const data = res.status === 304 ? null : (parse(await res.text()) as T | null)
    return { status: res.status, data, headers: h }
  } catch {
    throw new NetworkError(`No hay conexión con ${host}.`)
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Cualquier método, con cuerpo JSON (la nube de partidas y el inicio de sesión con GitHub). Igual que
 * getJson: CapacitorHttp en el móvil, fetch en el navegador de pruebas.
 */
export async function requestJson<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  url: string,
  headers: Record<string, string> = {},
  body?: unknown,
  timeoutMs = 20000
): Promise<HttpResult<T>> {
  const host = new URL(url, location.href).host
  const h = body === undefined ? headers : { 'Content-Type': 'application/json', ...headers }
  if (isNative) {
    try {
      const r = await CapacitorHttp.request({ method, url, headers: h, data: body, responseType: 'json', connectTimeout: timeoutMs, readTimeout: timeoutMs })
      return { status: r.status, data: parse(r.data) as T | null, headers: lower(r.headers) }
    } catch {
      throw new NetworkError(`No hay conexión con ${host}.`)
    }
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), signal: ctrl.signal, cache: 'no-store' })
    const out: Record<string, string> = {}
    res.headers.forEach((v, k) => (out[k.toLowerCase()] = v))
    return { status: res.status, data: parse(await res.text()) as T | null, headers: out }
  } catch {
    throw new NetworkError(`No hay conexión con ${host}.`)
  } finally {
    clearTimeout(timer)
  }
}
