import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { safeStorage } from 'electron'
import type { GithubStatus } from '@shared/types'
import { paths } from './paths'
import { store } from './store'
import { errorMessage, readJson, writeJson } from './util'

/**
 * Cliente mínimo de la API REST de GitHub.
 *
 * La sesión se toma de GitHub CLI (`gh auth token`) o de un token personal
 * guardado cifrado. El token solo vive en memoria del proceso principal y
 * nunca llega a la interfaz.
 */

const API = 'https://api.github.com'
export const USER_AGENT = 'RecompLauncher-personal'

export class GithubError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
  }
}

function execText(file: string, args: string[], timeout = 15000): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(file, args, { timeout, windowsHide: true }, (err, stdout) => {
      if (err) resolve(null)
      else resolve(String(stdout).trim())
    })
  })
}

let ghPath: string | null | undefined
export async function findGh(force = false): Promise<string | null> {
  if (ghPath !== undefined && !force) return ghPath
  const candidates =
    process.platform === 'win32'
      ? [
          'gh',
          join(process.env.LOCALAPPDATA ?? '', 'Programs', 'GitHubCLI', 'bin', 'gh.exe'),
          'C:\\Program Files\\GitHub CLI\\gh.exe',
          'C:\\Program Files (x86)\\GitHub CLI\\gh.exe'
        ]
      : // Abierto desde el menú del escritorio, el PATH puede no tener las carpetas de tu terminal.
        ['gh', '/usr/bin/gh', '/usr/local/bin/gh', join(homedir(), '.local', 'bin', 'gh'), '/home/linuxbrew/.linuxbrew/bin/gh', '/var/lib/flatpak/exports/bin/gh']
  for (const c of candidates) {
    if (await execText(c, ['--version'], 8000)) {
      ghPath = c
      return c
    }
  }
  ghPath = null
  return null
}

interface TokenInfo {
  token: string
  source: 'gh' | 'token'
  at: number
}
let tokenCache: TokenInfo | null = null

export function clearSession(): void {
  tokenCache = null
  viewerCache = null
}

export async function getToken(force = false): Promise<TokenInfo | null> {
  if (!force && tokenCache && Date.now() - tokenCache.at < 10 * 60_000) return tokenCache
  const enc = store.settings.github.tokenEncrypted
  if (enc && safeStorage.isEncryptionAvailable()) {
    try {
      const token = safeStorage.decryptString(Buffer.from(enc, 'base64'))
      if (token) {
        tokenCache = { token, source: 'token', at: Date.now() }
        return tokenCache
      }
    } catch {
      /* token ilegible: seguimos con gh */
    }
  }
  const gh = await findGh()
  if (gh) {
    const token = await execText(gh, ['auth', 'token', '--hostname', 'github.com'])
    if (token && !/\s/.test(token)) {
      tokenCache = { token, source: 'gh', at: Date.now() }
      return tokenCache
    }
  }
  tokenCache = null
  return null
}

export function saveTokenEncrypted(token: string | null): void {
  if (!token) {
    delete store.settings.github.tokenEncrypted
  } else {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('El cifrado del sistema no está disponible.')
    store.settings.github.tokenEncrypted = safeStorage.encryptString(token.trim()).toString('base64')
  }
  clearSession()
}

/* ------------------------------ caché HTTP ------------------------------ */

interface CacheItem {
  etag?: string
  data: unknown
  at: number
}
let httpCache: Record<string, CacheItem> | null = null
let saveTimer: NodeJS.Timeout | null = null

async function cache(): Promise<Record<string, CacheItem>> {
  if (!httpCache) httpCache = await readJson<Record<string, CacheItem>>(paths.httpCache(), {})
  return httpCache
}

function scheduleCacheSave(): void {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    if (httpCache) void writeJson(paths.httpCache(), httpCache)
  }, 1500)
}

export interface ApiOptions {
  method?: string
  body?: unknown
  headers?: Record<string, string>
  /** Reutiliza la respuesta guardada si GitHub dice que no ha cambiado (ETag). */
  useCache?: boolean
  /** Si la respuesta guardada tiene menos de N ms, ni pregunta. */
  maxAge?: number
  anonymous?: boolean
}

export async function api<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const url = path.startsWith('http') ? path : `${API}${path}`
  const method = opts.method ?? 'GET'
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': USER_AGENT,
    ...opts.headers
  }
  const tok = opts.anonymous ? null : await getToken()
  if (tok) headers.Authorization = `Bearer ${tok.token}`

  const c = opts.useCache && method === 'GET' ? await cache() : null
  const key = `${tok ? 'auth' : 'anon'} ${url}`
  const cached = c?.[key]
  if (cached && opts.maxAge && Date.now() - cached.at < opts.maxAge) return cached.data as T
  if (cached?.etag) headers['If-None-Match'] = cached.etag

  let body: string | undefined
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(opts.body)
  }

  let res: Response
  try {
    res = await fetch(url, { method, headers, body })
  } catch (err) {
    if (cached) return cached.data as T
    throw new GithubError(`Sin conexión con GitHub (${errorMessage(err)})`, 0)
  }

  if (res.status === 304 && cached) {
    cached.at = Date.now()
    scheduleCacheSave()
    return cached.data as T
  }
  if (!res.ok) {
    let detail = ''
    try {
      const j = (await res.json()) as { message?: string }
      detail = j.message ?? ''
    } catch {
      /* sin cuerpo */
    }
    if ((res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0') {
      if (cached) return cached.data as T
      throw new GithubError(
        tok
          ? 'Has llegado al límite de peticiones de GitHub. Prueba en unos minutos.'
          : 'Límite de peticiones anónimas de GitHub alcanzado. Conecta tu cuenta de GitHub para tener más.',
        res.status
      )
    }
    throw new GithubError(detail || `GitHub respondió ${res.status}`, res.status)
  }
  const data = res.status === 204 ? null : ((await res.json()) as T)
  if (c) {
    c[key] = { etag: res.headers.get('etag') ?? undefined, data, at: Date.now() }
    scheduleCacheSave()
  }
  return data as T
}

/* ------------------------------ sesión ------------------------------ */

interface Viewer {
  login: string
  name?: string
  avatar_url?: string
}
let viewerCache: { viewer: Viewer; at: number; source: 'gh' | 'token' } | null = null

export async function githubStatus(force = false): Promise<GithubStatus> {
  const ghFound = !!(await findGh(force))
  const tok = await getToken(force)
  if (!tok) {
    return { connected: false, ghFound }
  }
  if (!force && viewerCache && viewerCache.source === tok.source && Date.now() - viewerCache.at < 30 * 60_000) {
    const v = viewerCache.viewer
    return { connected: true, login: v.login, name: v.name, avatarUrl: v.avatar_url, source: tok.source, ghFound }
  }
  try {
    const v = await api<Viewer>('/user')
    viewerCache = { viewer: v, at: Date.now(), source: tok.source }
    return { connected: true, login: v.login, name: v.name ?? undefined, avatarUrl: v.avatar_url, source: tok.source, ghFound }
  } catch (err) {
    return { connected: false, ghFound, error: errorMessage(err) }
  }
}

export async function viewerLogin(): Promise<string> {
  const s = await githubStatus()
  if (!s.connected || !s.login) throw new Error('Conecta tu cuenta de GitHub primero (Ajustes > GitHub).')
  return s.login
}

/** Lee un fichero de texto de un repo (raw), con caché corta. */
export async function fetchRaw(repo: string, file: string, ref = 'HEAD'): Promise<string | null> {
  const url = `https://raw.githubusercontent.com/${repo}/${ref}/${file}`
  const c = await cache()
  const key = `raw ${url}`
  const hit = c[key]
  if (hit && Date.now() - hit.at < 6 * 3600_000) return hit.data as string | null
  try {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } })
    const text = res.ok ? await res.text() : null
    c[key] = { data: text, at: Date.now() }
    scheduleCacheSave()
    return text
  } catch {
    return hit ? (hit.data as string | null) : null
  }
}

/** Sube un fichero como asset de una release (repos privados incluidos). */
export async function uploadReleaseAsset(
  owner: string,
  repo: string,
  releaseId: number,
  name: string,
  label: string,
  data: Buffer
): Promise<{ id: number; name: string; size: number }> {
  const tok = await getToken()
  if (!tok) throw new Error('Sin sesión de GitHub.')
  const url = `https://uploads.github.com/repos/${owner}/${repo}/releases/${releaseId}/assets?name=${encodeURIComponent(name)}&label=${encodeURIComponent(label)}`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tok.token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/zip',
      'User-Agent': USER_AGENT
    },
    body: new Uint8Array(data)
  })
  if (!res.ok) {
    let msg = `GitHub respondió ${res.status}`
    try {
      msg = ((await res.json()) as { message?: string }).message ?? msg
    } catch {
      /* nada */
    }
    throw new GithubError(`No se pudo subir la partida: ${msg}`, res.status)
  }
  return (await res.json()) as { id: number; name: string; size: number }
}

/** Cabeceras de autorización para descargar assets privados. */
export async function authHeaders(): Promise<Record<string, string>> {
  const tok = await getToken()
  const h: Record<string, string> = { 'User-Agent': USER_AGENT }
  if (tok) h.Authorization = `Bearer ${tok.token}`
  return h
}
