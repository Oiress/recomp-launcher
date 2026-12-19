#!/usr/bin/env node
// Inspección a fondo de un repositorio de recomp antes de meterlo en el catálogo.
//
//   node scripts/inspect-repo.mjs owner/repo [owner/repo ...] [--out carpeta] [--android | --linux]
//   node scripts/inspect-repo.mjs https://git.magicbean.dev/MagicBeanDev/Longshot   (Gitea o Forgejo)
//
// Con --android mira el APK para Android en lugar del zip de Windows: lee por rangos su
// AndroidManifest.xml (paquete, versión, SDK mínimo, permisos), su certificado de firma
// (SHA-256), las ABIs y los ficheros grandes que lleva dentro (pistas de datos del juego), y lo
// compara con la ficha del catálogo público de recomplauncher.com. Si el APK viene dentro de
// un zip, lo lee dentro del zip.
//
// Para cada repositorio deja en <out>/<owner>__<repo>/:
//   report.md   resumen para leer (releases, fichero de Windows, antivirus, qué hay dentro
//               del zip, recomplauncher.json, README y notas de las últimas releases)
//   report.json lo mismo en datos
//   README.md   el README completo
//   files/      recomplauncher.json y los ficheros de texto pequeños del zip
//
// Con --linux mira el fichero de Linux que elegiría el launcher (el mismo pickLinuxAsset de
// src/main/platformcore.ts) y, si es un zip, lo lee por rangos igual (en files-linux/). Un
// AppImage o un .tar.* no se pueden leer así: solo salen su nombre y su tamaño. De un repositorio
// con aviso de antivirus en el catálogo no lee ningún fichero.
//
// No descarga los zips: pide solo el índice del zip (peticiones Range) y los ficheros
// pequeños que interesan. En GitHub usa `gh` si está (con tu sesión) o la API pública
// (con GITHUB_TOKEN si existe). Un Gitea o un Forgejo se consulta siempre sin sesión.

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { inflateRawSync } from 'node:zlib'
import { apkContents, apkSigningCert, certFromPkcs7, parseAxml, sha256, summarizeApkManifest } from './apkparse.mjs'
// Node 24 ejecuta .ts: la misma elección del fichero de Linux que hace el launcher.
import { linuxAssetKind, pickLinuxAsset } from '../src/main/platformcore.ts'

const execFileP = promisify(execFile)
const UA = 'recomp-launcher-inspector'
const NOT_WINDOWS = /linux|ubuntu|steam.?deck|appimage|flatpak|\.deb$|\.rpm$|mac|osx|darwin|\.dmg$|android|\.apk$|ios|arm64|aarch64|source|src\b|symbols|pdb|debug/i
const WINDOWS = /win|windows|x64|x86_64|amd64|pc\b|\.exe$|\.msi$/i
/**
 * Issues que hablan de un antivirus (VirusTotal, Defender, Smart App Control...). Hay que leerlos: si un
 * antivirus marca el fichero, el juego va a la lista `antivirus` del catálogo y el launcher avisa
 * (catalog/antivirus.md). «False positive» suelto no cuenta, porque sale en cualquier changelog.
 */
const VIRUS = /virus|malware|trojan|troyano|windows defender|microsoft defender|smartscreen|smart app control|quarantin|cuarentena/i
const KEYWORDS =
  /\b(mods?|modding|mod loader|achievements?|trophies|saves?|save ?data|config|settings?|\.ini|\.toml|controller|gyro|textures?|texture packs?|dump|rom|iso|xci|nsp|nca|nup|prod\.keys|keys|firmware|version|update|dlc|requires?|requirements|vulkan|directx|d3d12|dlss|fsr|discord|wiki|steam ?deck|thunderstore|gamebanana|hedge ?mod|\.nrm|launch options?|command[- ]line|arguments?|portable|appdata|documents)\b/i

/* ------------------------------- GitHub API ------------------------------- */

function ghBinary() {
  if (process.env.GH_PATH && existsSync(process.env.GH_PATH)) return process.env.GH_PATH
  const candidates = [
    join(process.env.LOCALAPPDATA ?? '', 'Programs', 'GitHubCLI', 'bin', 'gh.exe'),
    join(process.env.ProgramFiles ?? 'C:\\Program Files', 'GitHub CLI', 'gh.exe')
  ]
  return candidates.find((c) => existsSync(c)) ?? 'gh'
}
const GH = ghBinary()
let useGh = true

async function api(path) {
  if (useGh) {
    try {
      const { stdout } = await execFileP(GH, ['api', path], { maxBuffer: 128 * 1024 * 1024, windowsHide: true })
      return JSON.parse(stdout)
    } catch (err) {
      if (err.code === 'ENOENT') useGh = false
      else if (/HTTP 404|Not Found/i.test(String(err.stderr ?? err.message))) return null
      else throw new Error(`gh api ${path}: ${String(err.stderr ?? err.message).trim()}`)
    }
  }
  const headers = { 'User-Agent': UA, Accept: 'application/vnd.github+json' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const res = await fetch(`https://api.github.com/${path}`, { headers, signal: AbortSignal.timeout(30_000) })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`GitHub ${res.status} en ${path}`)
  return res.json()
}

/* --------------------------- Gitea y Forgejo --------------------------- */

/** Su API (/api/v1) contesta repos y releases con los campos de la de GitHub. Sin sesión. */
async function forgeApi(host, path) {
  const res = await fetch(`https://${host}/api/v1/${path}`, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(30_000) })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`${host} ${res.status} en ${path}`)
  return res.json()
}

async function forgeRaw(host, repo, file) {
  const res = await fetch(`https://${host}/api/v1/repos/${repo}/raw/${file}`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) })
  return res.ok ? res.text() : null
}

/** «owner/repo» o un enlace de GitHub: GitHub. Un enlace a otro servidor: un Gitea o un Forgejo. */
function parseTarget(arg) {
  const t = arg.trim().replace(/\/+$/, '').replace(/\.git$/i, '')
  const m = /^(?:https?:\/\/)?([^/\s]+\.[^/\s]+)\/([\w.-]+)\/([\w.-]+)/i.exec(t)
  if (m && !/^(www\.)?github\.com$/i.test(m[1])) return { host: m[1].toLowerCase(), repo: `${m[2]}/${m[3]}`.replace(/\.git$/i, '') }
  return { repo: t.replace(/^(?:https?:\/\/)?(www\.)?github\.com\//i, '').split('/').slice(0, 2).join('/') }
}

/* ------------------------- zip remoto por trozos ------------------------- */

async function range(url, start, end) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Range: `bytes=${start}-${end}` }, redirect: 'follow', signal: AbortSignal.timeout(90_000) })
  if (res.status !== 206) {
    await res.body?.cancel().catch(() => undefined)
    throw new Error(`el servidor no admite descargas parciales (HTTP ${res.status})`)
  }
  return Buffer.from(await res.arrayBuffer())
}

/** Lector por trozos: de un fichero remoto (Range, con un desplazamiento) o de un buffer. */
function httpReader(url, size, base = 0) {
  return { size, read: (s, e) => range(url, base + s, base + e) }
}
function bufReader(buf) {
  return { size: buf.length, read: async (s, e) => buf.subarray(s, e + 1) }
}

async function zipIndex(url, size) {
  return zipIndexR(httpReader(url, size))
}

/** Índice de un zip (sus entradas, con `cdOffset`: dónde empieza el directorio central). */
async function zipIndexR(reader) {
  const size = reader.size
  const tailLen = Math.min(size, 65557 + 20)
  const tail = await reader.read(size - tailLen, size - 1)
  let eocd = -1
  for (let i = tail.length - 22; i >= 0; i--) {
    if (tail.readUInt32LE(i) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) throw new Error('no parece un zip')
  let cdSize = tail.readUInt32LE(eocd + 12)
  let cdOffset = tail.readUInt32LE(eocd + 16)
  const loc = eocd - 20
  if (loc >= 0 && tail.readUInt32LE(loc) === 0x07064b50) {
    const recOffset = Number(tail.readBigUInt64LE(loc + 8))
    const rec = await reader.read(recOffset, recOffset + 55)
    if (rec.readUInt32LE(0) === 0x06064b50) {
      cdSize = Number(rec.readBigUInt64LE(40))
      cdOffset = Number(rec.readBigUInt64LE(48))
    }
  }
  const cd = await reader.read(cdOffset, cdOffset + cdSize - 1)
  const entries = []
  let p = 0
  while (p + 46 <= cd.length && cd.readUInt32LE(p) === 0x02014b50) {
    const flags = cd.readUInt16LE(p + 8)
    const method = cd.readUInt16LE(p + 10)
    let comp = cd.readUInt32LE(p + 20)
    let size = cd.readUInt32LE(p + 24)
    const n = cd.readUInt16LE(p + 28)
    const e = cd.readUInt16LE(p + 30)
    const c = cd.readUInt16LE(p + 32)
    let offset = cd.readUInt32LE(p + 42)
    const name = cd
      .subarray(p + 46, p + 46 + n)
      .toString(flags & 0x800 ? 'utf8' : 'latin1')
      .replace(/\\/g, '/')
    for (let x = p + 46 + n; x + 4 <= p + 46 + n + e; ) {
      const id = cd.readUInt16LE(x)
      const len = cd.readUInt16LE(x + 2)
      if (id === 0x0001) {
        let q = x + 4
        if (size === 0xffffffff) (size = Number(cd.readBigUInt64LE(q))), (q += 8)
        if (comp === 0xffffffff) (comp = Number(cd.readBigUInt64LE(q))), (q += 8)
        if (offset === 0xffffffff) offset = Number(cd.readBigUInt64LE(q))
      }
      x += 4 + len
    }
    // Hecho en Unix (versión «made by» 3): los bits altos de los atributos externos son su modo (rwx).
    const unixMode = cd.readUInt8(p + 5) === 3 ? cd.readUInt32LE(p + 38) >>> 16 : undefined
    entries.push({ name, method, comp, size, offset, dir: name.endsWith('/'), unixMode })
    p += 46 + n + e + c
  }
  entries.cdOffset = cdOffset
  return entries
}

async function zipRead(url, entry) {
  return zipReadR(httpReader(url, Infinity), entry)
}

/** Dónde empiezan los datos de una entrada (tras su cabecera local). */
async function zipDataStart(reader, entry) {
  const head = await reader.read(entry.offset, entry.offset + 29)
  if (head.readUInt32LE(0) !== 0x04034b50) throw new Error(`cabecera rara en ${entry.name}`)
  return entry.offset + 30 + head.readUInt16LE(26) + head.readUInt16LE(28)
}

async function zipReadR(reader, entry) {
  const start = await zipDataStart(reader, entry)
  if (!entry.comp) return Buffer.alloc(0)
  const data = await reader.read(start, start + entry.comp - 1)
  if (entry.method === 0) return data
  if (entry.method === 8) return inflateRawSync(data)
  throw new Error(`compresión ${entry.method} no soportada en ${entry.name}`)
}

/* -------------------------------- utilidades -------------------------------- */

const mb = (n) => (n == null ? '?' : n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} GB` : `${(n / 1024 ** 2).toFixed(1)} MB`)
const day = (s) => (s ? s.slice(0, 10) : '?')
const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n)}…` : (s ?? ''))
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Regex para elegir el fichero de Windows en todas las releases (cambia la versión por .*). */
function assetRegex(name) {
  const parts = name.split(/(v?\d+(?:\.\d+)+(?:[-+](?:(?:alpha|beta|rc|pre|preview|dev|nightly)[\w.]*|[0-9a-f]{7,40}))?)/i)
  return `^${parts.map((p, i) => (i % 2 ? '.*' : escapeRe(p))).join('')}$`
}

function pickWindows(assets) {
  const win = assets.filter((a) => !NOT_WINDOWS.test(a.name))
  const score = (a) =>
    (WINDOWS.test(a.name) ? 4 : 0) +
    (/\.zip$/i.test(a.name) ? 3 : /\.7z$/i.test(a.name) ? 2 : /\.(exe|msi)$/i.test(a.name) ? 1 : -5) -
    (/no-?avx|legacy|compat|debug|dbg|symbols/i.test(a.name) ? 2 : 0)
  return win.filter((a) => score(a) > 0).sort((a, b) => score(b) - score(a))
}

function commonRoot(entries) {
  const firsts = new Set(entries.map((e) => e.name.split('/')[0]))
  if (firsts.size !== 1) return ''
  const only = [...firsts][0]
  return entries.some((e) => e.name === only) ? '' : `${only}/`
}

function summarizeManifest(m) {
  const out = []
  const list = (v) => (Array.isArray(v) ? v.join(', ') : (v ?? ''))
  if (m.name) out.push(`- name: ${m.name}${m.repo ? ` (${m.repo})` : ''}`)
  for (const i of m.inputs ?? []) {
    out.push(`- input \`${i.id}\`${i.optional ? ' (opcional)' : ''}${i.role ? ` rol ${i.role}` : ''}: ${clip(i.label ?? '', 160)}`)
    if (i.formats) out.push(`  formatos: ${i.formats.map((f) => `${f.type}${f.extensions ? ` .${f.extensions.join('/.')}` : ''}`).join('; ')}`)
    if (i.check) out.push(`  check: ${JSON.stringify(i.check)}`)
    if (i.dumps) out.push(`  dumps: ${i.dumps.map((d) => d.name).join(', ')}`)
  }
  if (m.game) out.push(`- game (antiguo): ${JSON.stringify(m.game).slice(0, 200)}`)
  if (m.prepare) {
    const p = m.prepare
    out.push(`- prepare: ${list(p.program)} ${list(p.args)}${p.label ? ` — «${p.label}»` : ''}`)
    if (p.done) out.push(`  done: ${list(p.done)}`)
    if (p.keeps_copy) out.push('  keeps_copy: sí')
    if (p.options) out.push(`  options: ${p.options.map((o) => `${o.id}${o.required ? ' (obligatoria)' : ''}${o.license ? ' (licencia)' : ''}`).join(', ')}`)
  }
  if (m.start) out.push(`- start: ${list(m.start.program)} ${list(m.start.args)}`)
  if (m.saves) out.push(`- saves: ${list(m.saves)}`)
  if (m.android_saves) out.push('- android_saves: sí')
  if (m.folders) out.push(`- folders: ${Object.entries(m.folders).map(([k, v]) => `${k}=${typeof v === 'string' ? v : v.map((e) => e.path).join(' | ')}`).join('; ')}`)
  for (const c of m.config ?? []) out.push(`- config \`${c.id ?? '?'}\` ${c.format}: ${typeof c.file === 'string' ? c.file : c.file.map((f) => f.path).join(' | ')}`)
  if (m.settings?.length) {
    const groups = {}
    for (const s of m.settings) groups[s.group ?? '(sin grupo)'] = (groups[s.group ?? '(sin grupo)'] ?? 0) + 1
    out.push(`- settings: ${m.settings.length} (${Object.entries(groups).map(([g, n]) => `${g} ${n}`).join(', ')})`)
  }
  if (m.mods) out.push(`- mods: ${JSON.stringify(m.mods).slice(0, 600)}`)
  if (m.looks) out.push(`- looks: ${JSON.stringify(m.looks).slice(0, 300)}`)
  if (m.actions) out.push(`- actions: ${m.actions.map((a) => a.label ?? a.id).join(', ')}`)
  if (m.exit_codes) out.push(`- exit_codes: ${Object.keys(m.exit_codes).join(', ')}`)
  if (m.games) out.push(`- games: ${JSON.stringify(m.games).slice(0, 300)}`)
  if (m.system) out.push(`- system: ${JSON.stringify(m.system).slice(0, 300)}`)
  const known = new Set(['$schema', 'format', 'name', 'repo', 'inputs', 'game', 'prepare', 'start', 'saves', 'android_saves', 'android_saves_shared', 'folders', 'config', 'groups', 'settings', 'mods', 'looks', 'actions', 'exit_codes', 'games', 'system'])
  const extra = Object.keys(m).filter((k) => !known.has(k))
  if (extra.length) out.push(`- otras claves: ${extra.join(', ')}`)
  return out
}

/* --------------------------------- Android --------------------------------- */

const APK_SIDE = /\.(sha256|sha1|md5|sig|asc|txt|json|idsig)$/i
const ANDROID_KEYWORDS =
  /\b(apk|android|Android\/data|sdcard|storage|internal storage|scoped|SAF|permissions?|vulkan|gles|opengl|touch|controllers?|gamepad|roms?|iso|dumps?|o2r|otr|assets?|extract\w*|first (launch|run|boot|start)|place|copy|saves?|mods?|achievements?|settings?|config\w*|requires?|requirements|devices?|snapdragon|adreno|mali|ram|retroid|ayn|odin|anbernic)\b/i
const ANDROID_VERSIONS = { 21: '5.0', 22: '5.1', 23: '6', 24: '7', 25: '7.1', 26: '8', 27: '8.1', 28: '9', 29: '10', 30: '11', 31: '12', 32: '12L', 33: '13', 34: '14', 35: '15', 36: '16', 37: '17' }
const androidName = (sdk) => (sdk ? `API ${sdk}${ANDROID_VERSIONS[sdk] ? ` (Android ${ANDROID_VERSIONS[sdk]})` : ''}` : '?')

function androidScore(a) {
  const n = a.name
  let s = /\.apk$/i.test(n) ? 6 : /\.(apks|xapk)$/i.test(n) ? 3 : /\.zip$/i.test(n) ? 2 : -10
  if (/arm64|aarch64|v8a|universal/i.test(n)) s += 2
  if (/armeabi|arm32|armv7|v7a|x86/i.test(n)) s -= 3
  if (/debug|dbg|symbols|unsigned/i.test(n)) s -= 3
  return s
}

/** Ficheros de Android de una release, el mejor primero (APK de 64 bits o universal; si no, un zip con «android»). */
function pickAndroid(assets) {
  return assets
    .filter((a) => !APK_SIDE.test(a.name) && (/\.(apk|apks|xapk)$/i.test(a.name) || (/android/i.test(a.name) && /\.zip$/i.test(a.name))))
    .filter((a) => androidScore(a) > 0)
    .sort((a, b) => androidScore(b) - androidScore(a))
}

let publicCatalog = null
/** Fichas del catálogo público de recomplauncher.com para este repositorio (con sus datos de Android). */
async function publicEntries(repo, outRoot) {
  if (!publicCatalog) {
    const file = join(outRoot, 'recomplauncher-catalog.json')
    const fresh = await stat(file)
      .then((s) => Date.now() - s.mtimeMs < 6 * 3600_000)
      .catch(() => false)
    if (fresh) publicCatalog = JSON.parse(await readFile(file, 'utf8'))
    else {
      const res = await fetch('https://recomplauncher.com/pc-catalog-web.json', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(90_000) })
      if (!res.ok) throw new Error(`catálogo público: HTTP ${res.status}`)
      publicCatalog = await res.json()
      await mkdir(outRoot, { recursive: true })
      await writeFile(file, JSON.stringify(publicCatalog))
    }
  }
  const keys = ['id', 'name', 'game', 'origin', 'version', 'downloads', 'stars', 'systems', 'tags', 'ai', 'ez', 'handheld', 'setup_required', 'archived', 'icon', 'cover', 'hero', 'logo']
  return (publicCatalog.apps ?? [])
    .filter((a) => a.repo?.toLowerCase() === repo.toLowerCase())
    .map((a) => Object.fromEntries(Object.entries(a).filter(([k]) => keys.includes(k) || k.startsWith('android_'))))
}

async function analyzeApk(reader) {
  const entries = await zipIndexR(reader)
  const out = { contents: apkContents(entries) }
  const man = entries.find((e) => e.name === 'AndroidManifest.xml')
  if (man) out.manifest = summarizeApkManifest(parseAxml(await zipReadR(reader, man)))
  try {
    out.signature = await apkSigningCert(reader.read, entries.cdOffset)
  } catch (err) {
    out.signatureError = err.message
  }
  if (!out.signature?.sha256 && out.contents.v1Certs.length) {
    try {
      const cert = certFromPkcs7(await zipReadR(reader, entries.find((e) => e.name === out.contents.v1Certs[0])))
      if (cert) out.signature = { schemes: ['v1'], sha256: sha256(cert) }
    } catch (err) {
      out.signatureError = err.message
    }
  }
  return out
}

async function inspectAndroid(r, releases, outRoot) {
  r.mode = 'android'
  r.androidCount = releases.filter((x) => pickAndroid(x.assets).length).length
  r.windowsCount = releases.filter((x) => pickWindows(x.assets).length).length
  try {
    r.public = await publicEntries(r.repo, outRoot)
  } catch (err) {
    r.public = []
    r.notes.push(`No pude leer el catálogo público: ${err.message}`)
  }
  const chosen = releases.find((x) => !x.prerelease && pickAndroid(x.assets).length) ?? releases.find((x) => pickAndroid(x.assets).length)
  if (!chosen) {
    r.android = null
    return
  }
  const asset = pickAndroid(chosen.assets)[0]
  r.android = {
    release: chosen.tag_name,
    prerelease: chosen.prerelease,
    date: chosen.published_at,
    name: asset.name,
    size: asset.size,
    digest: asset.digest ?? null,
    regex: assetRegex(asset.name),
    arm32: chosen.assets.filter((a) => a !== asset && /\.(apk|zip)$/i.test(a.name) && /armeabi|arm32|armv7|v7a/i.test(a.name)).map((a) => a.name),
    others: chosen.assets.filter((a) => a !== asset).map((a) => `${a.name} (${mb(a.size)})`)
  }
  try {
    if (/\.apk$/i.test(asset.name)) Object.assign(r.android, await analyzeApk(httpReader(asset.browser_download_url, asset.size)))
    else {
      const outer = httpReader(asset.browser_download_url, asset.size)
      const entries = await zipIndexR(outer)
      const files = entries.filter((e) => !e.dir)
      const apks = files.filter((e) => /\.apk$/i.test(e.name)).sort((x, y) => androidScore(y) - androidScore(x))
      r.android.zip = { count: files.length, files: files.slice(0, 40).map((e) => `${e.name} (${mb(e.size)})`), apks: apks.map((e) => e.name) }
      const inner = apks.find((e) => /(^|\/)base\.apk$/i.test(e.name)) ?? apks[0]
      if (!inner) r.notes.push(`${asset.name} no lleva ningún .apk dentro`)
      else {
        r.android.apkInZip = inner.name
        r.android.apkInZipRegex = assetRegex(inner.name.split('/').pop())
        const start = await zipDataStart(outer, inner)
        const reader =
          inner.method === 0
            ? httpReader(asset.browser_download_url, inner.size, start)
            : bufReader(inflateRawSync(await outer.read(start, start + inner.comp - 1)))
        Object.assign(r.android, await analyzeApk(reader))
      }
    }
  } catch (err) {
    r.notes.push(`No pude leer el APK ${asset.name}: ${err.message}`)
  }
}

function androidMarkdown(r) {
  const L = []
  const a = r.android
  if (!a) {
    L.push('## Sin APK para Android en ninguna release', '')
  } else {
    L.push('## APK para Android', '')
    L.push(`- ${a.name} (${mb(a.size)}) de ${a.release}${a.prerelease ? ' (preliminar)' : ''}, publicada el ${day(a.date)}`)
    L.push(`- SHA-256 publicado por ${r.host ?? 'GitHub'}: ${a.digest ?? 'no'}`)
    L.push(`- Regex sugerida para \`asset\`: \`${a.regex}\``)
    if (a.arm32.length) L.push(`- Variante de 32 bits: ${a.arm32.join(', ')}`)
    if (a.others.length) L.push(`- Otros ficheros de la release: ${a.others.join(', ')}`)
    if (a.zip) {
      L.push(`- Es un zip con ${a.zip.count} ficheros; APKs dentro: ${a.zip.apks.join(', ') || 'ninguno'}`)
      if (a.apkInZip) L.push(`- Regex sugerida para \`apkInZip\`: \`${a.apkInZipRegex}\` (${a.apkInZip})`)
      L.push(`- Contenido: ${a.zip.files.join(', ')}`)
    }
    L.push('')
    const m = a.manifest
    const c = a.contents
    if (m || c) {
      L.push('## Dentro del APK', '')
      if (m) {
        L.push(`- Paquete: \`${m.package}\` · versión ${m.versionName ?? '?'} (versionCode ${m.versionCode ?? '?'})`)
        L.push(`- SDK mínimo: ${androidName(m.minSdk)} · objetivo: ${androidName(m.targetSdk)}`)
        L.push(`- Nombre: ${m.label ?? '?'} · actividad principal: ${m.launchers.map((x) => `${x.activity}${x.tv ? ' (TV)' : ''}`).join(', ') || 'ninguna'}`)
        const storage = m.permissions.filter((p) => /STORAGE|MEDIA|MANAGE_EXTERNAL/i.test(p))
        L.push(`- Permisos (${m.permissions.length}): ${m.permissions.map((p) => p.replace(/^android\.permission\./, '')).join(', ') || 'ninguno'}`)
        L.push(
          `- Almacenamiento: ${storage.length ? storage.map((p) => p.replace(/^android\.permission\./, '')).join(', ') : 'sin permisos de almacenamiento'}${m.legacyStorage ? ' · requestLegacyExternalStorage' : ''}`
        )
        const gfx = m.features.filter((f) => f.glEs || /vulkan|opengl/i.test(f.name ?? ''))
        L.push(`- Gráficos: ${gfx.map((f) => (f.glEs ? `OpenGL ES ${f.glEs}` : `${f.name}${f.version != null ? ` ${f.version}` : ''}`) + (f.required ? '' : ' (opcional)')).join(', ') || 'no lo declara'}`)
        if (m.providers.length) L.push(`- Proveedores: ${m.providers.join(', ')}`)
        L.push(
          m.fileHandlers.length
            ? `- Acepta ficheros de otras apps: ${m.fileHandlers.map((h) => `${h.activity} (${h.actions.join('/')}: ${h.data.join(', ')})`).join('; ')}`
            : '- No acepta ficheros de otras apps (ningún VIEW/SEND con datos).'
        )
        if (m.isGame != null || m.appCategory != null) L.push(`- isGame: ${m.isGame ?? '—'} · appCategory: ${m.appCategory ?? '—'}`)
      }
      if (a.signature)
        L.push(`- Firma: ${a.signature.schemes.join(', ') || '?'} · certificado SHA-256 \`${a.signature.sha256 ?? '?'}\`${a.signature.v2sha256 ? ` (v2: \`${a.signature.v2sha256}\`)` : ''}`)
      else L.push(`- Firma: no la pude leer${a.signatureError ? ` (${a.signatureError})` : ''}`)
      if (c) {
        L.push(`- ABIs: ${c.abis.join(', ') || 'ninguna (sin código nativo)'} · bibliotecas: ${c.libs.slice(0, 20).join(', ')}`)
        L.push(`- Ficheros: ${c.count} (${mb(c.unpacked)} descomprimido); assets: ${c.assetsCount} (${mb(c.assetsSize)})`)
        if (c.assetsTop.length) L.push(`- assets/: ${c.assetsTop.join(', ')}`)
        if (c.bigFiles.length) L.push(`- Ficheros grandes: ${c.bigFiles.map((f) => `${f.name} (${mb(f.size)})`).join(', ')}`)
        L.push(
          c.gameDataHints.length
            ? `- **Pistas de datos del juego dentro del APK (revisar a mano):** ${c.gameDataHints.map((f) => `${f.name} (${mb(f.size)})`).join(', ')}`
            : '- Sin pistas de datos del juego dentro del APK (por extensión).'
        )
      }
      L.push('')
    }
  }
  L.push(`## Catálogo público (recomplauncher.com): ${r.public?.length ? `${r.public.length} ficha(s)` : 'no está'}`, '')
  for (const p of r.public ?? []) {
    const m = a?.manifest
    const same = (x, y) => (x == null || y == null ? '' : String(x) === String(y) ? ' ✓' : ' ✗ distinto')
    L.push(`- \`${p.id}\` «${p.game ?? p.name}» (${p.origin}) · ${(p.systems ?? []).join('/')} · versión ${p.version} · ${p.downloads ?? '?'} descargas`)
    L.push(`  - android_package \`${p.android_package ?? '—'}\`${same(p.android_package, m?.package)} · android_version ${p.android_version ?? '—'} (${p.android_version_code ?? '—'}) · android_tag ${p.android_tag ?? '—'}`)
    L.push(
      `  - android_sig \`${p.android_sig ?? '—'}\`${same(p.android_sig, a?.signature?.sha256)} · android_min_sdk ${p.android_min_sdk ?? '—'}${same(p.android_min_sdk, m?.minSdk)} · android_abis ${(p.android_abis ?? []).join(', ') || '—'}`
    )
    const extra = Object.entries(p).filter(([k]) => /^android_(saves|saves_shared)$/.test(k) || ['setup_required', 'ai', 'ez', 'handheld', 'archived', 'tags'].includes(k))
    if (extra.length) L.push(`  - ${extra.map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(' · ')}`)
  }
  L.push('')
  return L
}

/* ------------------------------- inspección ------------------------------- */

async function inspectWindows(r, releases, dir) {
  const stable = releases.find((x) => !x.prerelease && pickWindows(x.assets).length)
  const any = releases.find((x) => pickWindows(x.assets).length)
  const chosenRel = stable ?? any
  const winAsset = chosenRel ? pickWindows(chosenRel.assets)[0] : undefined
  r.windows = winAsset
    ? { release: chosenRel.tag_name, prerelease: chosenRel.prerelease, name: winAsset.name, size: winAsset.size, digest: winAsset.digest ?? null, regex: assetRegex(winAsset.name) }
    : null
  r.windowsCount = releases.filter((x) => pickWindows(x.assets).length).length

  // Dentro del zip
  if (winAsset && /\.zip$/i.test(winAsset.name)) r.zip = await readZip(r, winAsset, dir, (n) => /\.(exe|bat|cmd)$/i.test(n))
  else if (winAsset) {
    r.notes.push(`${winAsset.name} no es un zip: no se puede mirar dentro sin descargarlo.`)
  }
}

/**
 * Lee por rangos el índice de un zip y sus ficheros pequeños (el recomplauncher.json, los .ini…), sin descargarlo
 * entero. `isProgram` dice qué cuenta como programa (en Windows, .exe/.bat/.cmd; en Linux, otra cosa).
 */
async function readZip(r, asset, dir, isProgram, sub = 'files') {
  try {
    const entries = await zipIndex(asset.browser_download_url, asset.size)
    const root = commonRoot(entries)
    const rel = (e) => e.name.slice(root.length)
    const files = entries.filter((e) => !e.dir)
    const zip = {
      root,
      count: files.length,
      unpacked: files.reduce((s, e) => s + e.size, 0),
      exes: files.map(rel).filter((n) => isProgram(n)),
      top: [...new Set(entries.map((e) => rel(e).split('/')[0]).filter(Boolean))].sort(),
      hints: files
        .map(rel)
        .filter((n) => /(^|\/)(mods?|plugins?|addons?|patches|texture|achiev|trophy|saves?|config|settings|profiles?|scripts?|shaders?|lua)(\/|\.|_|$)|\.(nrm|pkmod|ini|toml|cfg|yaml|yml|lua|py)$/i.test(n))
        .slice(0, 80),
      // Con el modo de Unix (zip hecho en Linux): los que llevan permiso de ejecución.
      executable: entries.filter((e) => !e.dir && e.unixMode !== undefined && e.unixMode & 0o111).map(rel).slice(0, 40)
    }
    // Para mirar dentro de un .tar.gz que vaya dentro (no sale en report.json).
    Object.defineProperty(zip, 'files', { value: files, enumerable: false })
    await mkdir(join(dir, sub), { recursive: true })
    const wanted = files.filter((e) => {
      const n = rel(e)
      if (/(^|\/)recomplauncher\.json$/i.test(n)) return true
      const depth = n.split('/').length
      return depth <= 3 && e.size <= 48 * 1024 && /\.(ini|toml|json|txt|md|cfg|yaml|yml|sh|desktop)$/i.test(n) && !/licen[cs]e|third.?party|notices?|copying|credits/i.test(n)
    })
    wanted.sort((a, b) => (/recomplauncher\.json$/i.test(b.name) ? 1 : 0) - (/recomplauncher\.json$/i.test(a.name) ? 1 : 0))
    for (const e of wanted.slice(0, 16)) {
      try {
        const data = await zipRead(asset.browser_download_url, e)
        const safe = rel(e).replace(/[\\/:*?"<>|]+/g, '__')
        await writeFile(join(dir, sub, safe), data)
        if (/recomplauncher\.json$/i.test(e.name)) {
          const key = sub === 'files' ? 'manifest' : 'linuxManifest'
          if (!r[key]) {
            r[`${key}Path`] = rel(e)
            r[key] = JSON.parse(data.toString('utf8').replace(/^\uFEFF/, ''))
          }
        }
      } catch (err) {
        r.notes.push(`No pude leer ${e.name}: ${err.message}`)
      }
    }
    return zip
  } catch (err) {
    r.notes.push(`No pude leer el índice de ${asset.name}: ${err.message}`)
    return undefined
  }
}

/** Repositorios con aviso de antivirus en el catálogo: de ellos no se lee ningún fichero de sus releases. */
async function antivirusRepos() {
  try {
    const c = JSON.parse(await readFile(new URL('../catalog/catalog.json', import.meta.url), 'utf8'))
    return new Set((c.antivirus ?? []).map((a) => `${a.host ? `${a.host}/` : ''}${a.repo}`.toLowerCase()))
  } catch {
    return new Set()
  }
}

/** Linux: el fichero que elegiría el launcher (pickLinuxAsset) y, si es un zip, lo que trae dentro. */
async function inspectLinux(r, releases, dir) {
  // El de Windows solo para el apartado de antivirus (su SHA-256); no se lee.
  const winRel = releases.find((x) => !x.prerelease && pickWindows(x.assets).length) ?? releases.find((x) => pickWindows(x.assets).length)
  const win = winRel ? pickWindows(winRel.assets)[0] : undefined
  r.windows = win ? { release: winRel.tag_name, prerelease: winRel.prerelease, name: win.name, size: win.size, digest: win.digest ?? null, regex: assetRegex(win.name) } : null
  r.windowsCount = releases.filter((x) => pickWindows(x.assets).length).length

  const pick = (x) => pickLinuxAsset(x.assets)
  const chosen = releases.find((x) => !x.prerelease && pick(x)) ?? releases.find((x) => pick(x))
  const asset = chosen ? pick(chosen) : undefined
  r.linuxCount = releases.filter((x) => pick(x)).length
  r.linux = asset
    ? { release: chosen.tag_name, prerelease: chosen.prerelease, name: asset.name, size: asset.size, digest: asset.digest ?? null, kind: linuxAssetKind(asset.name), regex: assetRegex(asset.name) }
    : null
  // Lo demás para Linux de esa release (otras variantes, Flatpak, .deb…), para comparar.
  const rel = chosen ?? releases[0]
  r.linuxOthers = (rel?.assets ?? [])
    .filter((a) => a !== asset && /linux|ubuntu|steam-?deck|appimage|flatpak|\.deb$|\.rpm$|\.tar\.|\.tgz$/i.test(a.name))
    .map((a) => ({ name: a.name, size: a.size }))
  if (!asset) return
  if ((await antivirusRepos()).has(`${r.host ? `${r.host}/` : ''}${r.repo}`.toLowerCase())) {
    r.notes.push(`Tiene aviso de antivirus en el catálogo: no se lee ningún fichero de sus releases (tampoco ${asset.name}).`)
    return
  }
  const TAR_RE = /\.(tar\.gz|tgz|tar\.xz|txz|tar\.bz2|tbz2?|tar)$/i
  if (/\.zip$/i.test(asset.name)) {
    // En Linux, un programa es un AppImage, un .sh o un fichero sin extensión (lo confirma el permiso de ejecución).
    const isProgram = (n) => /\.(appimage|sh|x86_64|run)$/i.test(n) || (!/\.[a-z0-9]{1,8}$/i.test(n.split('/').pop()) && n.split('/').length <= 3)
    r.linuxZip = await readZip(r, asset, dir, isProgram, 'files-linux')
    // Muchos zip de Linux (los de GitHub Actions) traen un solo .tar.gz dentro, para no perder los permisos.
    const only = r.linuxZip?.files.length === 1 ? r.linuxZip.files[0] : undefined
    if (only && TAR_RE.test(only.name)) {
      if (only.comp > TAR_MAX) r.notes.push(`${only.name} (dentro del zip) pesa ${mb(only.comp)}: no se lee.`)
      else r.linuxTar = await tarSummary(r, dir, `${only.name} (dentro del zip)`, () => zipRead(asset.browser_download_url, only))
    }
  } else if (TAR_RE.test(asset.name)) {
    if (asset.size > TAR_MAX) r.notes.push(`${asset.name} pesa ${mb(asset.size)}: no se descarga para mirar dentro.`)
    else
      r.linuxTar = await tarSummary(r, dir, asset.name, async () => {
        const res = await fetch(asset.browser_download_url, { headers: { 'User-Agent': 'recomp-launcher-inspect' }, redirect: 'follow' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return Buffer.from(await res.arrayBuffer())
      })
  } else r.notes.push(`${asset.name} no es un zip ni un .tar: no se puede mirar dentro sin descargarlo (un AppImage se abre con --appimage-extract en Linux).`)
}

/** Hasta este tamaño se descarga un .tar.* de Linux para ver qué trae (solo su lista: no se descomprime). */
const TAR_MAX = 300 * 1024 * 1024
/** El tar de Windows (bsdtar) entiende las rutas C:\…; el de Git Bash, no. */
const TAR = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tar.exe') : 'tar'

/**
 * Lo que trae un .tar.*: se guarda un momento en su propia carpeta, se lista con tar (sin descomprimirlo en disco) y
 * se borra. Solo nombres, tamaños y permisos: nada se ejecuta.
 */
async function tarSummary(r, dir, label, getBytes) {
  const tmp = join(dir, 'descarga')
  await mkdir(tmp, { recursive: true })
  const file = join(tmp, 'linux.tar' + (/\.(gz|tgz)\b/i.test(label) ? '.gz' : /\.(xz|txz)\b/i.test(label) ? '.xz' : /bz2/i.test(label) ? '.bz2' : ''))
  try {
    await writeFile(file, await getBytes())
    const { stdout } = await execFileP(TAR, ['-tvf', file], { maxBuffer: 64 * 1024 * 1024 })
    const entries = []
    for (const line of stdout.split(/\r?\n/)) {
      // bsdtar: «-rwxr-xr-x  0 1001 118  1234 Dec 10 12:34 nombre»; GNU tar: «-rwxr-xr-x u/g 1234 2024-12-10 12:34 nombre».
      const m =
        /^([dlbcps-][rwxsStT-]{9})\S*\s+\d+\s+\S+\s+\S+\s+(\d+)\s+\S+\s+\S+\s+\S+\s+(.+?)(?: -> .*| link to .*)?$/.exec(line) ??
        /^([dlbcps-][rwxsStT-]{9})\S*\s+\S+\s+(\d+)\s+\d{4}-\d\d-\d\d\s+[\d:]+\s+(.+?)(?: -> .*| link to .*)?$/.exec(line)
      if (m) entries.push({ mode: m[1], size: Number(m[2]), name: m[3].replace(/^\.\//, '') })
    }
    const files = entries.filter((e) => e.mode[0] === '-')
    const root = commonRoot(entries.map((e) => ({ name: e.mode[0] === 'd' && !e.name.endsWith('/') ? `${e.name}/` : e.name })))
    const rel = (n) => n.slice(root.length)
    // Los ficheros de texto pequeños (el recomplauncher.json, los .sh, los .ini…), a files-linux/, como los del zip.
    const wanted = files.filter((e) => {
      const n = rel(e.name)
      if (/(^|\/)recomplauncher\.json$/i.test(n)) return true
      return n.split('/').length <= 3 && e.size <= 48 * 1024 && /\.(ini|toml|json|txt|md|cfg|yaml|yml|sh|desktop)$/i.test(n) && !/licen[cs]e|third.?party|notices?|copying|credits/i.test(n)
    })
    await mkdir(join(dir, 'files-linux'), { recursive: true })
    for (const e of wanted.slice(0, 16)) {
      try {
        const { stdout: data } = await execFileP(TAR, ['-xOf', file, e.name], { encoding: 'buffer', maxBuffer: 1024 * 1024 })
        await writeFile(join(dir, 'files-linux', rel(e.name).replace(/[\\/:*?"<>|]+/g, '__')), data)
        if (/recomplauncher\.json$/i.test(e.name) && !r.linuxManifest) {
          r.linuxManifestPath = rel(e.name)
          r.linuxManifest = JSON.parse(data.toString('utf8').replace(/^\uFEFF/, ''))
        }
      } catch (err) {
        r.notes.push(`No pude sacar ${e.name} de ${label}: ${err.message}`)
      }
    }
    return {
      label,
      root,
      count: files.length,
      unpacked: files.reduce((s, e) => s + e.size, 0),
      executable: files.filter((e) => /x/.test(e.mode)).map((e) => rel(e.name)).slice(0, 40),
      links: entries.filter((e) => e.mode[0] === 'l').map((e) => rel(e.name)).slice(0, 20),
      top: [...new Set(entries.map((e) => rel(e.name).split('/')[0]).filter(Boolean))].sort(),
      hints: files
        .map((e) => rel(e.name))
        .filter((n) => /(^|\/)(mods?|plugins?|addons?|patches|texture|achiev|trophy|saves?|config|settings|profiles?|scripts?|shaders?|lua)(\/|\.|_|$)|\.(nrm|pkmod|ini|toml|cfg|yaml|yml|lua|py|desktop)$/i.test(n))
        .slice(0, 60),
      manifest: files.some((e) => /(^|\/)recomplauncher\.json$/i.test(e.name))
    }
  } catch (err) {
    r.notes.push(`No pude mirar dentro de ${label}: ${err.message}`)
    return undefined
  } finally {
    await rm(tmp, { recursive: true, force: true }).catch(() => undefined)
  }
}

async function inspect({ repo, host }, outRoot, opts = {}) {
  const dir = join(outRoot, `${host ? `${host}__` : ''}${repo.replace('/', '__')}`)
  await mkdir(join(dir, 'files'), { recursive: true })
  const r = { repo, host, notes: [] }
  const get = (path) => (host ? forgeApi(host, path) : api(path))

  const info = await get(`repos/${repo}`)
  if (!info) throw new Error(`no existe ${repo}${host ? ` en ${host}` : ''} (o es privado)`)
  r.info = {
    description: info.description,
    homepage: info.homepage ?? info.website,
    license: info.license?.spdx_id ?? (info.licenses?.length ? info.licenses.join(', ') : undefined),
    stars: info.stargazers_count ?? info.stars_count,
    archived: info.archived,
    pushed: info.pushed_at ?? info.updated_at,
    topics: info.topics,
    branch: info.default_branch,
    wiki: info.has_wiki,
    renamedTo: info.full_name && info.full_name.toLowerCase() !== repo.toLowerCase() ? info.full_name : undefined
  }

  let releases = ((await get(host ? `repos/${repo}/releases?limit=50` : `repos/${repo}/releases?per_page=40`)) ?? []).filter((x) => !x.draft)
  if (host) {
    // Con muchas preliminares (las nocturnas de Longshot), las estables se quedan fuera de esas 50.
    const seen = new Set(releases.map((x) => x.tag_name))
    const stableOnes = ((await forgeApi(host, `repos/${repo}/releases?limit=50&pre-release=false`)) ?? []).filter((x) => !x.draft && !seen.has(x.tag_name))
    releases = releases.concat(stableOnes).sort((a, b) => Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at))
  }
  r.releases = releases.map((x, idx) => ({
    tag: x.tag_name,
    name: x.name,
    date: x.published_at ?? x.created_at,
    prerelease: x.prerelease,
    body: idx < 5 ? clip(x.body ?? '', 6000) : undefined,
    assets: x.assets.map((a) => ({ name: a.name, size: a.size, digest: a.digest ?? null, downloads: a.download_count, url: a.browser_download_url }))
  }))
  if (opts.android) await inspectAndroid(r, releases, outRoot)
  else if (opts.linux) {
    r.mode = 'linux'
    await inspectLinux(r, releases, dir)
  } else await inspectWindows(r, releases, dir)

  // README y árbol del repositorio
  if (host) {
    for (const f of ['README.md', 'readme.md', 'README', 'README.txt']) {
      r.readme = await forgeRaw(host, repo, f).catch(() => null)
      if (r.readme) break
    }
  } else {
    const readme = await api(`repos/${repo}/readme`)
    if (readme?.content) r.readme = Buffer.from(readme.content, 'base64').toString('utf8')
  }
  if (r.readme) await writeFile(join(dir, 'README.md'), r.readme)
  const tree = await get(`repos/${repo}/git/trees/${info.default_branch}?recursive=${host ? 'true&per_page=10000' : '1'}`).catch(() => null)
  if (tree?.tree) {
    const paths = tree.tree.map((t) => t.path)
    r.tree = {
      total: paths.length,
      truncated: !!tree.truncated,
      top: tree.tree.filter((t) => !t.path.includes('/')).map((t) => (t.type === 'tree' ? `${t.path}/` : t.path)),
      interesting: paths
        .filter((p) => /(^|\/)(docs?|wiki|mods?|modding|achiev\w*|trophy|saves?|savedata|config\w*|settings?|launcher|recomplauncher\.json|patches)(\/|\.|_|$)/i.test(p))
        .filter((p) => !/node_modules|third_?party|external|vendor|lib\/|\.git\//i.test(p))
        .slice(0, 80),
      android: paths
        .filter((p) => /(^|\/)AndroidManifest\.xml$|(^|\/)build\.gradle(\.kts)?$|\/res\/mipmap-[^/]*\/ic_launcher[^/]*\.(png|webp)$|\/res\/drawable[^/]*\/[^/]*banner[^/]*\.(png|webp)$/i.test(p))
        .filter((p) => !/node_modules|third_?party|external|vendor|\.git\//i.test(p))
        .slice(0, 40)
    }
  }

  // Avisos de antivirus en los issues y pull requests: título y texto (los comentarios no se leen).
  r.virusIssues = []
  r.issuesRead = 0
  const perPage = host ? 50 : 100
  for (let page = 1; page <= 20; page++) {
    const list = (await get(`repos/${repo}/issues?state=all&${host ? 'limit' : 'per_page'}=${perPage}&page=${page}`).catch(() => null)) ?? []
    r.issuesRead += list.length
    for (const x of list)
      if (VIRUS.test(`${x.title}\n${x.body ?? ''}`)) r.virusIssues.push({ number: x.number, title: x.title, state: x.state, date: x.created_at, pr: !!x.pull_request, url: x.html_url })
    if (list.length < perPage) break
  }

  await writeFile(join(dir, 'report.json'), JSON.stringify({ ...r, readme: undefined }, null, 2))
  await writeFile(join(dir, 'report.md'), toMarkdown(r))
  return dir
}

function toMarkdown(r) {
  const L = []
  const i = r.info
  L.push(`# ${r.host ? `${r.host}/` : ''}${r.repo}`, '')
  if (r.host)
    L.push(
      r.mode === 'android'
        ? '> En un Gitea o un Forgejo, no en GitHub. La app de Android solo instala desde GitHub, así que no puede entrar en `catalog/android.json`.'
        : `> En un Gitea o un Forgejo, no en GitHub: en el catálogo, \`"repo": "${r.repo}"\` y \`"host": "${r.host}"\`.`,
      ''
    )
  if (i.renamedTo) L.push(`> Ahora se llama **${i.renamedTo}**.`, '')
  L.push(`${i.description ?? '(sin descripción)'}`, '')
  L.push(`- Web: ${i.homepage || '—'} · Licencia: ${i.license ?? '—'} · Estrellas: ${i.stars} · Último cambio: ${day(i.pushed)}${i.archived ? ' · **ARCHIVADO**' : ''}`)
  if (i.topics?.length) L.push(`- Temas: ${i.topics.join(', ')}`)
  L.push('')

  const android = r.mode === 'android'
  L.push(android ? `## Releases (${r.releases.length}; ${r.androidCount} con APK)` : `## Releases (${r.releases.length}; ${r.windowsCount} con fichero de Windows)`, '')
  for (const x of r.releases.slice(0, 8)) {
    const win = (android ? pickAndroid : pickWindows)(x.assets.map((a) => ({ ...a, browser_download_url: a.url })))
    L.push(`- **${x.tag}** ${day(x.date)}${x.prerelease ? ' (preliminar)' : ''}: ${x.assets.map((a) => `${a.name} (${mb(a.size)})`).join(', ') || 'sin ficheros'}${win.length ? '' : android ? ' — sin APK' : ' — sin Windows'}`)
  }
  L.push('')
  if (android) L.push(...androidMarkdown(r))
  else if (r.windows) {
    L.push('## Fichero de Windows', '')
    L.push(`- ${r.windows.name} (${mb(r.windows.size)}) de ${r.windows.release}${r.windows.prerelease ? ' (preliminar)' : ''}`)
    L.push(`- SHA-256 publicado por ${r.host ?? 'GitHub'}: ${r.windows.digest ?? 'no'}`)
    L.push(`- Regex sugerida para \`asset\`: \`${r.windows.regex}\``, '')
  } else L.push('## Sin fichero de Windows en ninguna release', '')
  if (android && r.windowsCount) L.push(`> También publica para Windows (${r.windowsCount} releases).`, '')
  if (r.mode === 'linux') {
    if (r.linux) {
      L.push(`## Fichero de Linux (${r.linuxCount} releases con uno)`, '')
      L.push(`- ${r.linux.name} (${mb(r.linux.size)}, ${r.linux.kind}) de ${r.linux.release}${r.linux.prerelease ? ' (preliminar)' : ''}: el que elegiría el launcher de Linux`)
      L.push(`- SHA-256 publicado por ${r.host ?? 'GitHub'}: ${r.linux.digest ?? 'no'}`)
      L.push(`- Regex sugerida para \`linux.asset\` (solo si la elección automática no vale): \`${r.linux.regex}\``)
    } else L.push('## Sin fichero de Linux en ninguna release: en Linux iría con Proton', '')
    if (r.linuxOthers?.length) L.push(`- Otros ficheros para Linux en esa release: ${r.linuxOthers.map((a) => `${a.name} (${mb(a.size)})`).join(', ')}`)
    L.push('')
    if (r.linuxZip) {
      const z = r.linuxZip
      L.push(`## Dentro del zip de Linux (${z.count} ficheros, ${mb(z.unpacked)} descomprimido${z.root ? `, todo dentro de \`${z.root}\`` : ''})`, '')
      L.push(`- Programas (por el nombre): ${z.exes.join(', ') || '—'}`)
      if (z.executable.length) L.push(`- Con permiso de ejecución: ${z.executable.join(', ')}`)
      L.push(`- Primer nivel: ${z.top.join(', ')}`)
      if (z.hints.length) L.push(`- Pistas (mods, logros, ajustes…):`, ...z.hints.map((h) => `  - ${h}`))
      L.push('')
    }
    if (r.linuxTar) {
      const t = r.linuxTar
      L.push(`## Dentro de ${t.label} (${t.count} ficheros, ${mb(t.unpacked)}${t.root ? `, todo dentro de \`${t.root}\`` : ''})`, '')
      L.push(`- Con permiso de ejecución: ${t.executable.join(', ') || '—'}`)
      if (t.links.length) L.push(`- Enlaces: ${t.links.join(', ')}`)
      L.push(`- Primer nivel: ${t.top.join(', ')}`)
      if (t.hints.length) L.push(`- Pistas (mods, logros, ajustes…):`, ...t.hints.map((h) => `  - ${h}`))
      L.push(`- recomplauncher.json: ${t.manifest ? 'sí' : 'no'}`, '')
    }
    L.push(`## recomplauncher.json en el de Linux: ${r.linuxManifest ? `sí (${r.linuxManifestPath})` : r.linuxZip || r.linuxTar ? 'no' : 'no se sabe (no se ha leído)'}`, '')
    if (r.linuxManifest) L.push(...summarizeManifest(r.linuxManifest), '')
  }

  L.push('## Antivirus', '')
  const sha = /^sha256:([0-9a-f]{64})$/i.exec(r.windows?.digest ?? '')?.[1]
  if (sha) L.push(`- VirusTotal: https://www.virustotal.com/gui/file/${sha}`)
  else if (r.windows) L.push(`- ${r.host ?? 'GitHub'} no publica el SHA-256 de este fichero: hay que calcularlo para buscarlo en VirusTotal.`)
  L.push(
    r.virusIssues.length
      ? `- Issues que hablan de virus o antivirus (${r.virusIssues.length} de ${r.issuesRead}; solo título y texto). Léelos:`
      : `- Ningún issue habla de virus o antivirus (${r.issuesRead} leídos; solo título y texto, no los comentarios).`
  )
  for (const x of r.virusIssues) L.push(`  - #${x.number} [${x.state}] ${day(x.date)}${x.pr ? ' (PR)' : ''} ${x.title}`)
  L.push('- Si algún antivirus marca el fichero, o un issue lo cuenta, el juego entra en la lista `antivirus` del catálogo, con el motivo y la prueba: el launcher avisa de él (catalog/antivirus.md).', '')

  if (r.zip) {
    L.push(`## Dentro del zip (${r.zip.count} ficheros, ${mb(r.zip.unpacked)} descomprimido${r.zip.root ? `, todo dentro de \`${r.zip.root}\`` : ''})`, '')
    L.push(`- Programas: ${r.zip.exes.join(', ') || '—'}`)
    L.push(`- Primer nivel: ${r.zip.top.join(', ')}`)
    if (r.zip.hints.length) L.push(`- Pistas (mods, logros, ajustes…):`, ...r.zip.hints.map((h) => `  - ${h}`))
    L.push('')
  }

  L.push(`## recomplauncher.json: ${r.manifest ? `sí (${r.manifestPath})` : 'no'}`, '')
  if (r.manifest) L.push(...summarizeManifest(r.manifest), '')

  if (r.readme) {
    L.push('## README', '')
    const lines = r.readme.split(/\r?\n/)
    const heads = lines.filter((l) => /^#{1,4}\s/.test(l))
    L.push(`Encabezados: ${heads.map((h) => h.replace(/^#+\s*/, '')).join(' · ')}`, '')
    const kw = r.mode === 'android' ? ANDROID_KEYWORDS : KEYWORDS
    const hits = lines.filter((l) => !/^#/.test(l) && kw.test(l) && l.trim().length > 3).slice(0, r.mode === 'android' ? 90 : 70)
    L.push('Líneas con palabras clave:', ...hits.map((h) => `> ${clip(h.trim(), 260)}`), '')
  }

  const withNotes = r.releases.slice(0, 3).filter((x) => x.body?.trim())
  if (withNotes.length) {
    L.push('## Notas de las últimas releases', '')
    for (const x of withNotes) L.push(`### ${x.tag}`, '', clip(x.body.trim(), 2500), '')
  }

  if (r.tree) {
    L.push(`## Árbol del repositorio (${r.tree.total} rutas${r.tree.truncated ? ', truncado' : ''})`, '')
    L.push(`- Primer nivel: ${r.tree.top.join(', ')}`)
    if (r.tree.interesting.length) L.push('- Rutas interesantes:', ...r.tree.interesting.map((p) => `  - ${p}`))
    if (android && r.tree.android?.length) L.push('- Rutas de Android (manifiesto, gradle, icono):', ...r.tree.android.map((p) => `  - ${p}`))
    L.push('')
  }
  if (r.notes.length) L.push('## Avisos', '', ...r.notes.map((n) => `- ${n}`), '')
  return L.join('\n')
}

/* ---------------------------------- main ---------------------------------- */

const args = process.argv.slice(2)
const outIdx = args.indexOf('--out')
const androidMode = args.includes('--android')
const linuxMode = args.includes('--linux')
const outRoot = resolve(outIdx >= 0 ? args[outIdx + 1] : join(tmpdir(), 'recomp-inspect'))
const repos = args.filter((a, i) => !a.startsWith('--') && (outIdx < 0 || i !== outIdx + 1)).map(parseTarget)
if (!repos.length) {
  console.error('Uso: node scripts/inspect-repo.mjs owner/repo|https://servidor/owner/repo [...] [--out carpeta] [--android | --linux]')
  process.exit(2)
}
let failed = 0
for (const target of repos) {
  const name = `${target.host ? `${target.host}/` : ''}${target.repo}`
  try {
    const dir = await inspect(target, outRoot, { android: androidMode, linux: linuxMode })
    console.log(`OK    ${name} -> ${dir}`)
  } catch (err) {
    failed++
    console.log(`FALLA ${name}: ${err.message}`)
  }
}
process.exit(failed ? 1 : 0)
