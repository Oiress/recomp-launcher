import { request as httpRequest, type IncomingMessage } from 'node:http'
import { request as httpsRequest } from 'node:https'
import type { SunshineApp } from './remotecore'

/**
 * Cliente de la API web de Sunshine (https://github.com/LizardByte/Sunshine), el servidor de streaming del PC.
 *
 * - Solo habla con 127.0.0.1: la dirección la da `sunshineBase` (remotecore.ts).
 * - Sunshine firma con su propio certificado, así que no se comprueba (no sale del propio PC).
 * - Usuario y contraseña van por HTTP Basic. Las peticiones de un programa no llevan Origin ni Referer, y
 *   para ellas Sunshine no pide token CSRF.
 *
 * Sin Electron: se prueba con Node contra un Sunshine falso.
 */

export type SunshineFailure = 'offline' | 'needs-user' | 'auth' | 'forbidden' | 'rejected' | 'missing' | 'other'

// Sin «parameter properties» (readonly en el constructor): Node las rechaza al probar el .ts tal cual.
export class SunshineError extends Error {
  readonly kind: SunshineFailure
  readonly status: number
  constructor(message: string, kind: SunshineFailure, status = 0) {
    super(message)
    this.kind = kind
    this.status = status
  }
}

export interface SunshineCreds {
  user: string
  pass: string
}

/** Un dispositivo emparejado. */
export interface SunshineClient {
  name: string
  uuid: string
  enabled?: boolean
}

/** Un Moonlight que espera su PIN. */
export interface SunshinePairing {
  id: string
  name: string
  address: string
}

interface Reply {
  status: number
  location?: string
  body: string
}

const MAX_BODY = 8 * 1024 * 1024

export class Sunshine {
  readonly base: URL
  private readonly creds?: SunshineCreds
  constructor(base: URL, creds?: SunshineCreds) {
    this.base = base
    this.creds = creds
  }

  private send(method: string, path: string, body: unknown, timeoutMs: number, withAuth: boolean): Promise<Reply> {
    const https = this.base.protocol === 'https:'
    const data = body === undefined ? undefined : Buffer.from(JSON.stringify(body), 'utf8')
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (data) {
      headers['Content-Type'] = 'application/json'
      headers['Content-Length'] = String(data.length)
    }
    if (withAuth && this.creds) headers.Authorization = `Basic ${Buffer.from(`${this.creds.user}:${this.creds.pass}`, 'utf8').toString('base64')}`
    return new Promise<Reply>((resolve, reject) => {
      const onResponse = (res: IncomingMessage): void => {
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (c: Buffer) => {
          size += c.length
          if (size > MAX_BODY) req.destroy(new SunshineError('Sunshine ha mandado una respuesta enorme.', 'other'))
          else chunks.push(c)
        })
        res.on('end', () => resolve({ status: res.statusCode ?? 0, location: res.headers.location, body: Buffer.concat(chunks).toString('utf8') }))
        res.on('error', reject)
      }
      const options = {
        hostname: this.base.hostname.replace(/^\[|\]$/g, ''),
        port: this.base.port || (https ? 443 : 80),
        path,
        method,
        headers,
        timeout: timeoutMs
      }
      const req = https ? httpsRequest({ ...options, rejectUnauthorized: false }, onResponse) : httpRequest(options, onResponse)
      req.on('timeout', () => req.destroy(new SunshineError('Sunshine no contesta.', 'offline')))
      req.on('error', (err) => reject(err instanceof SunshineError ? err : new SunshineError(`No llego a Sunshine (${(err as NodeJS.ErrnoException).code ?? err.message}).`, 'offline')))
      if (data) req.write(data)
      req.end()
    })
  }

  private async call<T>(method: string, path: string, body?: unknown, opts: { timeoutMs?: number; auth?: boolean } = {}): Promise<T> {
    const r = await this.send(method, path, body, opts.timeoutMs ?? 8000, opts.auth !== false)
    if (r.status >= 300 && r.status < 400) {
      // Recién instalado, Sunshine manda a crear el usuario en /welcome.
      if (/\/welcome/.test(r.location ?? '')) throw new SunshineError('Sunshine todavía no tiene usuario.', 'needs-user', r.status)
      throw new SunshineError(`Sunshine redirige a ${r.location ?? '?'}.`, 'other', r.status)
    }
    let json: unknown
    try {
      json = r.body.trim() ? JSON.parse(r.body) : {}
    } catch {
      json = undefined
    }
    const error = (json as { error?: unknown } | undefined)?.error
    if (r.status === 401) throw new SunshineError('Sunshine no acepta ese usuario y contraseña.', 'auth', r.status)
    if (r.status === 403) throw new SunshineError('Sunshine no deja entrar a su panel desde aquí.', 'forbidden', r.status)
    if (r.status === 404) throw new SunshineError('Este Sunshine no tiene esa función.', 'missing', r.status)
    if (r.status === 400) throw new SunshineError(typeof error === 'string' ? error : 'Sunshine ha rechazado la petición.', 'rejected', r.status)
    if (r.status < 200 || r.status >= 300) throw new SunshineError(`Sunshine ha contestado ${r.status}.`, 'other', r.status)
    if (json === undefined) throw new SunshineError('Sunshine ha contestado algo que no es JSON.', 'other', r.status)
    return json as T
  }

  /** Su configuración (las claves de sunshine.conf, como texto) más `version` y `platform`. */
  config(): Promise<Record<string, unknown>> {
    return this.call('GET', '/api/config')
  }

  /** Reescribe sunshine.conf con exactamente estas claves (ver lanOnlyConfig). */
  async saveConfig(all: Record<string, string>): Promise<void> {
    await this.call('POST', '/api/config', all)
  }

  /** Se reinicia para leer la configuración nueva; la conexión puede cortarse antes de contestar. */
  async restart(): Promise<void> {
    await this.call('POST', '/api/restart', undefined, { timeoutMs: 5000 }).catch((err) => {
      if (!(err instanceof SunshineError && err.kind === 'offline')) throw err
    })
  }

  async apps(): Promise<SunshineApp[]> {
    const r = await this.call<{ apps?: SunshineApp[] }>('GET', '/api/apps')
    return Array.isArray(r.apps) ? r.apps : []
  }

  /** `index` -1 añade; si no, sustituye la de esa posición. Después Sunshine las reordena por nombre. */
  async saveApp(app: SunshineApp, index: number): Promise<void> {
    await this.call('POST', '/api/apps', { ...app, index })
  }

  async deleteApp(index: number): Promise<void> {
    await this.call('DELETE', `/api/apps/${index}`)
  }

  /** Los Moonlight que esperan su PIN. `null` si este Sunshine es de antes de enseñarlos. */
  async pairings(): Promise<SunshinePairing[] | null> {
    try {
      const r = await this.call<{ pairings?: SunshinePairing[] }>('GET', '/api/pin')
      return Array.isArray(r.pairings) ? r.pairings : []
    } catch (err) {
      if (err instanceof SunshineError && err.kind === 'missing') return null
      throw err
    }
  }

  /**
   * Empareja con el PIN que enseña Moonlight. Sunshine contesta cuando acaba el saludo con el móvil.
   * Sin `pairingId` usa la forma vieja (un único emparejamiento pendiente).
   */
  async pair(pairingId: string | undefined, pin: string, name: string): Promise<boolean> {
    const body = pairingId ? { pairing_id: pairingId, pin, name } : { pin, name }
    const r = await this.call<{ status?: unknown }>('POST', '/api/pin', body, { timeoutMs: 45_000 })
    return r.status === true || r.status === 'true'
  }

  async cancelPairing(pairingId: string): Promise<void> {
    await this.call('DELETE', '/api/pin', { pairing_id: pairingId })
  }

  async clients(): Promise<SunshineClient[]> {
    const r = await this.call<{ named_certs?: SunshineClient[] }>('GET', '/api/clients/list')
    return Array.isArray(r.named_certs) ? r.named_certs.filter((c) => typeof c?.uuid === 'string') : []
  }

  async unpair(uuid: string): Promise<boolean> {
    const r = await this.call<{ status?: unknown }>('POST', '/api/clients/unpair', { uuid })
    return r.status === true || r.status === 'true'
  }

  /**
   * ¿Llegarán los mandos del Android a los juegos? Hace falta un controlador de mandos virtuales: el suyo
   * (libvirtualhid) o ViGEmBus. `null` si este Sunshine no lo dice.
   */
  async gamepads(): Promise<boolean | null> {
    type Driver = { installed?: unknown; version_compatible?: unknown }
    try {
      const r = await this.call<{ virtualhid?: Driver; vigembus?: Driver }>('GET', '/api/virtual-input/status')
      const ok = (d?: Driver): boolean => d?.installed === true && d.version_compatible !== false
      return ok(r.virtualhid) || ok(r.vigembus)
    } catch (err) {
      if (err instanceof SunshineError && err.kind === 'missing') return null
      throw err
    }
  }

  /** Crea el usuario de un Sunshine recién instalado (solo funciona mientras no tiene ninguno). */
  async createUser(user: string, pass: string): Promise<void> {
    await this.call('POST', '/api/password', { newUsername: user, newPassword: pass, confirmNewPassword: pass }, { auth: false })
  }
}
