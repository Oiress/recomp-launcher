import { createPublicKey, verify } from 'node:crypto'

/**
 * Las sumas SHA-256 que publica una release en un fichero aparte: SHA256SUMS (el formato de sha256sum) y,
 * si va firmado, su firma en SHA256SUMS.sig (base64 de la firma DER). Un Gitea o un Forgejo no dan el SHA-256
 * de cada fichero como GitHub; Longshot, por ejemplo, publica sus sumas firmadas con la clave de sus releases.
 *
 * Con la clave fijada en el catálogo (`sumsKey`), solo se instala lo que nombra un SHA256SUMS firmado con
 * ella: así no basta con cambiar los ficheros de la release, ni con controlar el servidor.
 *
 * Sin Electron, para probarlo con Node.
 */

/** Nombre del fichero → su SHA-256, de las líneas «<64 hex>  <nombre>» (o «<64 hex> *<nombre>»). */
export function parseSums(text: string): Map<string, string> {
  const out = new Map<string, string>()
  for (const line of text.split(/\r?\n/)) {
    const m = /^([0-9a-f]{64})\s+\*?(.+?)\s*$/i.exec(line.trim())
    if (m) out.set(m[2].replace(/^\.\//, ''), m[1].toLowerCase())
  }
  return out
}

/** La suma de `file` (o de uno que se llame igual dentro de una carpeta: «dist/<file>»). */
export function sumFor(sums: Map<string, string>, file: string): string | undefined {
  const hit = sums.get(file)
  if (hit) return hit
  for (const [name, sha] of sums) if (name.split('/').pop() === file) return sha
  return undefined
}

/**
 * ¿`sig` (texto en base64 con la firma DER) firma exactamente `data` con la clave pública `keyB64`
 * (SPKI en base64)? ECDSA y RSA con SHA-256; Ed25519 tal cual.
 */
export function signatureOk(data: Uint8Array, sig: string, keyB64: string): boolean {
  try {
    const key = createPublicKey({ key: Buffer.from(keyB64, 'base64'), format: 'der', type: 'spki' })
    const raw = Buffer.from(sig.trim(), 'base64')
    if (!raw.length) return false
    if (key.asymmetricKeyType === 'ed25519' || key.asymmetricKeyType === 'ed448') return verify(null, data, key, raw)
    return verify('sha256', data, { key, dsaEncoding: 'der' }, raw)
  } catch {
    return false
  }
}

/** El fichero de sumas de la release y su firma, si los trae. */
export function findSums<T extends { name: string }>(assets: T[]): { sums?: T; sig?: T } {
  const sums = assets.find((a) => /^(sha256sums|checksums)(\.txt|\.sha256)?$/i.test(a.name))
  if (!sums) return {}
  const sig = assets.find((a) => a.name.toLowerCase() === `${sums.name.toLowerCase()}.sig`)
  return { sums, sig }
}

export interface ExpectedSha256 {
  sha256: string
  /** Quién lo publica, para los avisos: «… que publica <from>». */
  from: string
}

export interface ExpectedOptions {
  /** El fichero que se va a descargar. */
  file: string
  /** El SHA-256 que da GitHub («sha256:…»), si lo da. */
  digest?: string
  /** Las direcciones del SHA256SUMS de la release y de su firma. */
  sums?: { url: string; sig?: string }
  /** La clave pública del catálogo (SPKI en base64). Con ella, solo vale un SHA256SUMS firmado. */
  key?: string
  /** «GitHub» o el servidor. */
  site: string
  /** Descarga un fichero pequeño. */
  get: (url: string) => Promise<Uint8Array>
}

/**
 * El SHA-256 que tiene que tener lo descargado.
 * - Con clave: el del SHA256SUMS firmado con ella. Si falta la firma, no cuadra o no nombra el fichero, error: no se instala.
 * - Sin clave: el de GitHub o, si no lo hay, el del SHA256SUMS de la release (si lo trae y nombra el fichero).
 */
export async function expectedSha256(o: ExpectedOptions): Promise<ExpectedSha256 | undefined> {
  if (o.key) {
    if (!o.sums?.sig)
      throw new Error(`Esta versión no trae sus sumas firmadas (SHA256SUMS y SHA256SUMS.sig), y sin ellas no puedo comprobar ${o.file}: no la instalo.`)
    // Uno detrás de otro: hay servidores que cortan si se les piden varios ficheros a la vez.
    const data = await o.get(o.sums.url)
    const sig = await o.get(o.sums.sig)
    if (!signatureOk(data, Buffer.from(sig).toString('utf8'), o.key))
      throw new Error('La firma de SHA256SUMS no es la del proyecto: no instalo esta versión. Sus ficheros pueden haber cambiado después de publicarla.')
    const sha = sumFor(parseSums(Buffer.from(data).toString('utf8')), o.file)
    if (!sha) throw new Error(`El SHA256SUMS firmado de esta versión no nombra ${o.file}: no puedo comprobarlo, así que no lo instalo.`)
    return { sha256: sha, from: 'el proyecto en su SHA256SUMS firmado' }
  }
  const gh = o.digest?.toLowerCase().startsWith('sha256:') ? o.digest.slice(7).toLowerCase() : undefined
  if (gh) return { sha256: gh, from: o.site }
  if (!o.sums) return undefined
  // Sin firma, solo sirve para saber que llegó entero: si no se puede leer, se descarga igual.
  const data = await o.get(o.sums.url).catch(() => undefined)
  const sha = data && sumFor(parseSums(Buffer.from(data).toString('utf8')), o.file)
  return sha ? { sha256: sha, from: `${o.site} en su SHA256SUMS` } : undefined
}
