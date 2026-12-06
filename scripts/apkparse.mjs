// Lectura de un APK sin Android ni herramientas del SDK: el AndroidManifest.xml binario
// (AXML) y el certificado con el que está firmado. Lo usa inspect-repo.mjs --android.

import { createHash } from 'node:crypto'

/* ----------------------------- AXML (manifiesto) ----------------------------- */

/** Atributos de android.R.attr por su id, para manifiestos que no guardan el nombre. */
const ATTR_IDS = {
  0x01010001: 'label',
  0x01010002: 'icon',
  0x01010003: 'name',
  0x01010010: 'exported',
  0x0101001e: 'screenOrientation',
  0x01010024: 'value',
  0x0101020c: 'minSdkVersion',
  0x0101021b: 'versionCode',
  0x0101021c: 'versionName',
  0x01010270: 'targetSdkVersion',
  0x01010271: 'maxSdkVersion',
  0x01010281: 'glEsVersion',
  0x0101028e: 'required',
  0x010102b7: 'installLocation',
  0x010103f2: 'banner',
  0x010103f4: 'isGame',
  0x010104ea: 'extractNativeLibs',
  0x01010545: 'appCategory',
  0x01010603: 'requestLegacyExternalStorage'
}

function readStringPool(buf, p) {
  const hsize = buf.readUInt16LE(p + 2)
  const count = buf.readUInt32LE(p + 8)
  const flags = buf.readUInt32LE(p + 16)
  const start = buf.readUInt32LE(p + 20)
  const utf8 = (flags & 0x100) !== 0
  const out = new Array(count)
  for (let i = 0; i < count; i++) {
    let q = p + start + buf.readUInt32LE(p + hsize + i * 4)
    if (utf8) {
      if (buf[q++] & 0x80) q++ // largo en UTF-16 (no hace falta)
      let len = buf[q++]
      if (len & 0x80) len = ((len & 0x7f) << 8) | buf[q++]
      out[i] = buf.toString('utf8', q, q + len)
    } else {
      let len = buf.readUInt16LE(q)
      q += 2
      if (len & 0x8000) {
        len = ((len & 0x7fff) << 16) | buf.readUInt16LE(q)
        q += 2
      }
      out[i] = buf.toString('utf16le', q, q + len * 2)
    }
  }
  return out
}

/** Árbol del AndroidManifest.xml binario: { tag, attrs, children }. */
export function parseAxml(buf) {
  if (buf.length < 8 || buf.readUInt16LE(0) !== 0x0003) throw new Error('el AndroidManifest.xml no está en formato binario (AXML)')
  const end = Math.min(buf.length, buf.readUInt32LE(4))
  let p = buf.readUInt16LE(2)
  let strings = []
  let resMap = []
  const root = { tag: '#root', attrs: {}, children: [] }
  const stack = [root]
  while (p + 8 <= end) {
    const type = buf.readUInt16LE(p)
    const hsize = buf.readUInt16LE(p + 2)
    const size = buf.readUInt32LE(p + 4)
    if (size < 8 || p + size > buf.length) break
    if (type === 0x0001) strings = readStringPool(buf, p)
    else if (type === 0x0180) {
      resMap = []
      for (let q = p + hsize; q + 4 <= p + size; q += 4) resMap.push(buf.readUInt32LE(q))
    } else if (type === 0x0102) {
      const ext = p + hsize
      const el = { tag: strings[buf.readUInt32LE(ext + 4)] ?? '?', attrs: {}, children: [] }
      const attrStart = buf.readUInt16LE(ext + 8)
      const attrSize = buf.readUInt16LE(ext + 10)
      const attrCount = buf.readUInt16LE(ext + 12)
      for (let i = 0; i < attrCount; i++) {
        const a = ext + attrStart + i * attrSize
        const nIdx = buf.readUInt32LE(a + 4)
        const raw = buf.readUInt32LE(a + 8)
        const dataType = buf.readUInt8(a + 15)
        const data = buf.readUInt32LE(a + 16)
        const name = strings[nIdx] || ATTR_IDS[resMap[nIdx]] || `attr_${(resMap[nIdx] ?? nIdx).toString(16)}`
        let value
        if (raw !== 0xffffffff) value = strings[raw]
        else if (dataType === 0x03) value = strings[data]
        else if (dataType === 0x10) value = data | 0
        else if (dataType === 0x11) value = data >>> 0
        else if (dataType === 0x12) value = data !== 0
        else if (dataType === 0x01) value = `@0x${data.toString(16).padStart(8, '0')}`
        else value = data
        el.attrs[name] = value
      }
      stack[stack.length - 1].children.push(el)
      stack.push(el)
    } else if (type === 0x0103) {
      if (stack.length > 1) stack.pop()
    }
    p += size
  }
  return root.children[0] ?? root
}

const kids = (el, tag) => (el ? el.children.filter((c) => c.tag === tag) : [])
const num = (v) => (v == null || v === '' ? undefined : Number.isFinite(Number(v)) ? Number(v) : v)

/** Lo que interesa del manifiesto: paquete, versión, SDK, permisos, actividad principal... */
export function summarizeApkManifest(root) {
  const app = kids(root, 'application')[0]
  const sdk = kids(root, 'uses-sdk')[0]
  const permissions = [...kids(root, 'uses-permission'), ...kids(root, 'uses-permission-sdk-23')].map((e) => e.attrs.name).filter(Boolean)
  const features = kids(root, 'uses-feature').map((e) => {
    const f = { name: e.attrs.name ?? null, required: e.attrs.required !== false }
    if (e.attrs.glEsVersion != null) {
      const v = Number(e.attrs.glEsVersion)
      f.glEs = `${v >>> 16}.${v & 0xffff}`
    }
    if (e.attrs.version != null) f.version = e.attrs.version
    return f
  })
  const launchers = []
  for (const a of [...kids(app, 'activity'), ...kids(app, 'activity-alias')]) {
    for (const f of kids(a, 'intent-filter')) {
      const actions = kids(f, 'action').map((x) => x.attrs.name)
      const cats = kids(f, 'category').map((x) => x.attrs.name)
      if (actions.includes('android.intent.action.MAIN') && cats.some((c) => /LAUNCHER$/.test(c ?? ''))) {
        launchers.push({ activity: a.attrs.name, tv: cats.includes('android.intent.category.LEANBACK_LAUNCHER'), phone: cats.includes('android.intent.category.LAUNCHER') })
      }
    }
  }
  const providers = kids(app, 'provider').map((p) => p.attrs.authorities ?? p.attrs.name).filter(Boolean)
  // Actividades que aceptan ficheros (VIEW/SEND con datos): por ahí se le podría pasar una ROM.
  const fileHandlers = []
  for (const a of [...kids(app, 'activity'), ...kids(app, 'activity-alias')]) {
    for (const f of kids(a, 'intent-filter')) {
      const actions = kids(f, 'action').map((x) => x.attrs.name)
      if (!actions.some((x) => /\.(VIEW|SEND|SEND_MULTIPLE|OPEN_DOCUMENT)$/.test(x ?? ''))) continue
      const data = kids(f, 'data').map((d) => d.attrs.mimeType ?? d.attrs.scheme ?? d.attrs.pathPattern ?? d.attrs.host).filter(Boolean)
      if (data.length) fileHandlers.push({ activity: a.attrs.name, actions: actions.map((x) => x.replace(/^android\.intent\.action\./, '')), data })
    }
  }
  return {
    package: root.attrs.package,
    versionCode: num(root.attrs.versionCode),
    versionName: root.attrs.versionName != null ? String(root.attrs.versionName) : undefined,
    minSdk: num(sdk?.attrs.minSdkVersion),
    targetSdk: num(sdk?.attrs.targetSdkVersion),
    label: app?.attrs.label,
    permissions,
    features,
    launchers,
    providers,
    fileHandlers,
    legacyStorage: app?.attrs.requestLegacyExternalStorage ?? undefined,
    isGame: app?.attrs.isGame ?? undefined,
    appCategory: app?.attrs.appCategory ?? undefined
  }
}

/* --------------------------- firma (certificado) --------------------------- */

const SCHEMES = { 0x7109871a: 'v2', 0xf05368c0: 'v3', 0x1b93ad61: 'v3.1' }

/** Primer certificado (DER) de un bloque de firma v2/v3: signers → signer → signed data → certificates. */
function firstCertOfScheme(value) {
  let q = 4 // largo de la lista de firmantes
  q += 4 // largo del primer firmante
  const sdLen = value.readUInt32LE(q)
  q += 4
  const sd = value.subarray(q, q + sdLen)
  let r = 0
  r += 4 + sd.readUInt32LE(r) // digests
  r += 4 // largo de la lista de certificados
  const certLen = sd.readUInt32LE(r)
  r += 4
  return sd.subarray(r, r + certLen)
}

function tlv(buf, pos) {
  const tag = buf[pos]
  let len = buf[pos + 1]
  let hdr = 2
  if (len & 0x80) {
    const n = len & 0x7f
    if (!n) throw new Error('largo indefinido (BER) no soportado')
    len = 0
    for (let i = 0; i < n; i++) len = len * 256 + buf[pos + 2 + i]
    hdr = 2 + n
  }
  return { tag, start: pos, hdr, len, end: pos + hdr + len }
}

/** Primer certificado de una firma v1 (META-INF/*.RSA, PKCS#7 SignedData). */
export function certFromPkcs7(der) {
  const ci = tlv(der, 0)
  const oid = tlv(der, ci.start + ci.hdr)
  const explicit = tlv(der, oid.end)
  const sd = tlv(der, explicit.start + explicit.hdr)
  let x = tlv(der, sd.start + sd.hdr) // version
  x = tlv(der, x.end) // digestAlgorithms
  x = tlv(der, x.end) // encapContentInfo
  x = tlv(der, x.end) // certificates [0]
  if (x.tag !== 0xa0) return null
  const cert = tlv(der, x.start + x.hdr)
  return der.subarray(cert.start, cert.end)
}

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')

/**
 * Certificado de firma del APK. `read(start, end)` devuelve esos bytes del APK; `cdOffset` es donde
 * empieza su directorio central. Devuelve { schemes, sha256, v2sha256? } o null si no hay bloque v2/v3.
 */
export async function apkSigningCert(read, cdOffset) {
  if (cdOffset < 32) return null
  const tail = await read(cdOffset - 24, cdOffset - 1)
  if (tail.toString('latin1', 8, 24) !== 'APK Sig Block 42') return null
  const size = Number(tail.readBigUInt64LE(0))
  const block = await read(cdOffset - (size + 8), cdOffset - 1)
  const found = {}
  let q = 8
  while (q + 12 <= block.length - 24) {
    const len = Number(block.readBigUInt64LE(q))
    const id = block.readUInt32LE(q + 8)
    found[id] = block.subarray(q + 12, q + 8 + len)
    q += 8 + len
  }
  const schemes = Object.keys(found)
    .map((k) => SCHEMES[Number(k)])
    .filter(Boolean)
  const v3 = found[0xf05368c0]
  const v2 = found[0x7109871a]
  if (!v3 && !v2) return { schemes, sha256: null }
  const current = sha256(firstCertOfScheme(v3 ?? v2))
  const original = v2 ? sha256(firstCertOfScheme(v2)) : current
  return { schemes, sha256: current, v2sha256: original !== current ? original : undefined }
}

/* -------------------------- qué hay dentro del APK -------------------------- */

const ABI_RE = /^lib\/([^/]+)\/[^/]+\.so$/
/** Ficheros que suelen ser datos de un juego (ROM, disco, paquetes). Solo es una pista: se revisa a mano. */
export const GAME_DATA_RE =
  /\.(z64|n64|v64|sfc|smc|nes|fds|gb|gbc|gba|nds|3ds|cia|iso|gcm|rvz|wbfs|wad|xex|xci|nsp|nca|cue|chd|pbp|cso|rsdk|mpq|xiso|god|ipa|obb|otr|o2r)$/i

export function apkContents(entries) {
  const files = entries.filter((e) => !e.dir)
  const abis = [...new Set(files.map((e) => ABI_RE.exec(e.name)?.[1]).filter(Boolean))].sort()
  const libs = files.filter((e) => ABI_RE.test(e.name))
  const assets = files.filter((e) => e.name.startsWith('assets/'))
  return {
    count: files.length,
    unpacked: files.reduce((s, e) => s + e.size, 0),
    abis,
    libs: [...new Set(libs.map((e) => e.name.replace(/^lib\/[^/]+\//, '')))].sort(),
    assetsCount: assets.length,
    assetsSize: assets.reduce((s, e) => s + e.size, 0),
    bigFiles: files
      .filter((e) => e.size >= 8 * 1024 * 1024)
      .sort((a, b) => b.size - a.size)
      .slice(0, 20)
      .map((e) => ({ name: e.name, size: e.size })),
    gameDataHints: files.filter((e) => GAME_DATA_RE.test(e.name)).map((e) => ({ name: e.name, size: e.size })),
    assetsTop: [...new Set(assets.map((e) => e.name.split('/').slice(0, 2).join('/')))].sort().slice(0, 60),
    v1Certs: files.filter((e) => /^META-INF\/[^/]+\.(RSA|DSA|EC)$/i.test(e.name)).map((e) => e.name)
  }
}
