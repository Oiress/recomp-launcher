#!/usr/bin/env node
// Inspección a fondo de un repositorio de recomp antes de meterlo en el catálogo.
//
//   node scripts/inspect-repo.mjs owner/repo [owner/repo ...] [--out carpeta]
//   node scripts/inspect-repo.mjs https://git.magicbean.dev/MagicBeanDev/Longshot   (Gitea o Forgejo)
//
// Para cada repositorio deja en <out>/<owner>__<repo>/:
//   report.md   resumen para leer (releases, fichero de Windows, qué hay dentro del zip,
//               recomplauncher.json, README y notas de las últimas releases)
//   report.json lo mismo en datos
//   README.md   el README completo
//   files/      recomplauncher.json y los ficheros de texto pequeños del zip
//
// No descarga los zips: pide solo el índice del zip (peticiones Range) y los ficheros
// pequeños que interesan. En GitHub usa `gh` si está (con tu sesión) o la API pública
// (con GITHUB_TOKEN si existe). Un Gitea o un Forgejo se consulta siempre sin sesión.

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { inflateRawSync } from 'node:zlib'

const execFileP = promisify(execFile)
const UA = 'recomp-launcher-inspector'
const NOT_WINDOWS = /linux|ubuntu|steam.?deck|appimage|flatpak|\.deb$|\.rpm$|mac|osx|darwin|\.dmg$|android|\.apk$|ios|arm64|aarch64|source|src\b|symbols|pdb|debug/i
const WINDOWS = /win|windows|x64|x86_64|amd64|pc\b|\.exe$|\.msi$/i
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

async function zipIndex(url, size) {
  const tailLen = Math.min(size, 65557 + 20)
  const tail = await range(url, size - tailLen, size - 1)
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
    const rec = await range(url, recOffset, recOffset + 55)
    if (rec.readUInt32LE(0) === 0x06064b50) {
      cdSize = Number(rec.readBigUInt64LE(40))
      cdOffset = Number(rec.readBigUInt64LE(48))
    }
  }
  const cd = await range(url, cdOffset, cdOffset + cdSize - 1)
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
    entries.push({ name, method, comp, size, offset, dir: name.endsWith('/') })
    p += 46 + n + e + c
  }
  return entries
}

async function zipRead(url, entry) {
  const head = await range(url, entry.offset, entry.offset + 29)
  if (head.readUInt32LE(0) !== 0x04034b50) throw new Error(`cabecera rara en ${entry.name}`)
  const start = entry.offset + 30 + head.readUInt16LE(26) + head.readUInt16LE(28)
  if (!entry.comp) return Buffer.alloc(0)
  const data = await range(url, start, start + entry.comp - 1)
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

/* ------------------------------- inspección ------------------------------- */

async function inspect({ repo, host }, outRoot) {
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
  const stable = releases.find((x) => !x.prerelease && pickWindows(x.assets).length)
  const any = releases.find((x) => pickWindows(x.assets).length)
  const chosenRel = stable ?? any
  const winAsset = chosenRel ? pickWindows(chosenRel.assets)[0] : undefined
  r.windows = winAsset
    ? { release: chosenRel.tag_name, prerelease: chosenRel.prerelease, name: winAsset.name, size: winAsset.size, digest: winAsset.digest ?? null, regex: assetRegex(winAsset.name) }
    : null
  r.windowsCount = releases.filter((x) => pickWindows(x.assets).length).length

  // Dentro del zip
  if (winAsset && /\.zip$/i.test(winAsset.name)) {
    try {
      const entries = await zipIndex(winAsset.browser_download_url, winAsset.size)
      const root = commonRoot(entries)
      const rel = (e) => e.name.slice(root.length)
      const files = entries.filter((e) => !e.dir)
      r.zip = {
        root,
        count: files.length,
        unpacked: files.reduce((s, e) => s + e.size, 0),
        exes: files.filter((e) => /\.(exe|bat|cmd)$/i.test(e.name)).map(rel),
        top: [...new Set(entries.map((e) => rel(e).split('/')[0]).filter(Boolean))].sort(),
        hints: files
          .map(rel)
          .filter((n) => /(^|\/)(mods?|plugins?|addons?|patches|texture|achiev|trophy|saves?|config|settings|profiles?|scripts?|shaders?|lua)(\/|\.|_|$)|\.(nrm|pkmod|ini|toml|cfg|yaml|yml|lua|py)$/i.test(n))
          .slice(0, 80)
      }
      const wanted = files.filter((e) => {
        const n = rel(e)
        if (/(^|\/)recomplauncher\.json$/i.test(n)) return true
        const depth = n.split('/').length
        return depth <= 3 && e.size <= 48 * 1024 && /\.(ini|toml|json|txt|md|cfg|yaml|yml)$/i.test(n) && !/licen[cs]e|third.?party|notices?|copying|credits/i.test(n)
      })
      wanted.sort((a, b) => (/recomplauncher\.json$/i.test(b.name) ? 1 : 0) - (/recomplauncher\.json$/i.test(a.name) ? 1 : 0))
      for (const e of wanted.slice(0, 16)) {
        try {
          const data = await zipRead(winAsset.browser_download_url, e)
          const safe = rel(e).replace(/[\\/:*?"<>|]+/g, '__')
          await writeFile(join(dir, 'files', safe), data)
          if (/recomplauncher\.json$/i.test(e.name) && !r.manifest) {
            r.manifestPath = rel(e)
            r.manifest = JSON.parse(data.toString('utf8').replace(/^\uFEFF/, ''))
          }
        } catch (err) {
          r.notes.push(`No pude leer ${e.name}: ${err.message}`)
        }
      }
    } catch (err) {
      r.notes.push(`No pude leer el índice de ${winAsset.name}: ${err.message}`)
    }
  } else if (winAsset) {
    r.notes.push(`${winAsset.name} no es un zip: no se puede mirar dentro sin descargarlo.`)
  }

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
        .slice(0, 80)
    }
  }

  await writeFile(join(dir, 'report.json'), JSON.stringify({ ...r, readme: undefined }, null, 2))
  await writeFile(join(dir, 'report.md'), toMarkdown(r))
  return dir
}

function toMarkdown(r) {
  const L = []
  const i = r.info
  L.push(`# ${r.host ? `${r.host}/` : ''}${r.repo}`, '')
  if (r.host) L.push(`> En un Gitea o un Forgejo, no en GitHub: en el catálogo, \`"repo": "${r.repo}"\` y \`"host": "${r.host}"\`.`, '')
  if (i.renamedTo) L.push(`> Ahora se llama **${i.renamedTo}**.`, '')
  L.push(`${i.description ?? '(sin descripción)'}`, '')
  L.push(`- Web: ${i.homepage || '—'} · Licencia: ${i.license ?? '—'} · Estrellas: ${i.stars} · Último cambio: ${day(i.pushed)}${i.archived ? ' · **ARCHIVADO**' : ''}`)
  if (i.topics?.length) L.push(`- Temas: ${i.topics.join(', ')}`)
  L.push('')

  L.push(`## Releases (${r.releases.length}; ${r.windowsCount} con fichero de Windows)`, '')
  for (const x of r.releases.slice(0, 8)) {
    const win = pickWindows(x.assets.map((a) => ({ ...a, browser_download_url: a.url })))
    L.push(`- **${x.tag}** ${day(x.date)}${x.prerelease ? ' (preliminar)' : ''}: ${x.assets.map((a) => `${a.name} (${mb(a.size)})`).join(', ') || 'sin ficheros'}${win.length ? '' : ' — sin Windows'}`)
  }
  L.push('')
  if (r.windows) {
    L.push('## Fichero de Windows', '')
    L.push(`- ${r.windows.name} (${mb(r.windows.size)}) de ${r.windows.release}${r.windows.prerelease ? ' (preliminar)' : ''}`)
    L.push(`- SHA-256 publicado por ${r.host ?? 'GitHub'}: ${r.windows.digest ?? 'no'}`)
    L.push(`- Regex sugerida para \`asset\`: \`${r.windows.regex}\``, '')
  } else L.push('## Sin fichero de Windows en ninguna release', '')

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
    const hits = lines.filter((l) => !/^#/.test(l) && KEYWORDS.test(l) && l.trim().length > 3).slice(0, 70)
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
    L.push('')
  }
  if (r.notes.length) L.push('## Avisos', '', ...r.notes.map((n) => `- ${n}`), '')
  return L.join('\n')
}

/* ---------------------------------- main ---------------------------------- */

const args = process.argv.slice(2)
const outIdx = args.indexOf('--out')
const outRoot = resolve(outIdx >= 0 ? args[outIdx + 1] : join(tmpdir(), 'recomp-inspect'))
const repos = args.filter((a, i) => !a.startsWith('--') && (outIdx < 0 || i !== outIdx + 1)).map(parseTarget)
if (!repos.length) {
  console.error('Uso: node scripts/inspect-repo.mjs owner/repo|https://servidor/owner/repo [...] [--out carpeta]')
  process.exit(2)
}
let failed = 0
for (const target of repos) {
  const name = `${target.host ? `${target.host}/` : ''}${target.repo}`
  try {
    const dir = await inspect(target, outRoot)
    console.log(`OK    ${name} -> ${dir}`)
  } catch (err) {
    failed++
    console.log(`FALLA ${name}: ${err.message}`)
  }
}
process.exit(failed ? 1 : 0)
