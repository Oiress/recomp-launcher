#!/usr/bin/env node
// Genera el índice de releases (ver src/shared/releaseindex.ts): las releases de cada juego de catalog/catalog.json
// y catalog/android.json que vive en GitHub, y las del propio launcher. Escribe en <carpeta> los tres ficheros:
// releases.json (todos), releases-android.json (los del catálogo de Android y el launcher) y releases-status.json.
//
// Lo ejecuta la tarea de GitHub .github/workflows/indice-releases.yml, que los deja en la rama releases-index:
// cuando GitHub lanza la programada (cada pocas horas), al cambiar el catálogo y al publicar una versión del
// launcher. A mano, para probarlo:
//
//   node scripts/release-index.mjs --out <carpeta> --gh            con tu sesión de GitHub CLI
//   node scripts/release-index.mjs --out <carpeta> --solo a/b,c/d  solo esos repositorios
//
// En la tarea pregunta con GITHUB_TOKEN. GITHUB_API_URL cambia la API (en las pruebas, un servidor falso en
// 127.0.0.1) y GITHUB_REPOSITORY dice cuál es el repositorio del launcher (sin ella, Oiress/recomp-launcher).
// Necesita Node 24: importa el .ts de src/shared tal cual.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  RELEASE_INDEX_ANDROID_FILE,
  RELEASE_INDEX_BODIES,
  RELEASE_INDEX_FILE,
  RELEASE_INDEX_FORMAT,
  RELEASE_INDEX_MAX_BODY,
  RELEASE_INDEX_PER_REPO,
  RELEASE_INDEX_PER_REPO_TAGGED,
  RELEASE_STATUS_FILE,
  parseReleaseIndex,
  parseReleaseStatus
} from '../src/shared/releaseindex.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (name) => {
  const i = process.argv.indexOf(name)
  return i >= 0 ? process.argv[i + 1] : undefined
}
function fail(msg) {
  console.error(`✗ ${msg}`)
  process.exit(1)
}

const outDir = arg('--out')
if (!outDir) fail('Falta --out <carpeta>.')
const useGh = process.argv.includes('--gh')
const only = arg('--solo')
  ?.split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const apiBase = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/+$/, '')
const self = process.env.GITHUB_REPOSITORY || 'Oiress/recomp-launcher'
const token = process.env.GITHUB_TOKEN
const VALID = /^[\w.-]+\/[\w.-]+$/

// 1. Los repositorios: los de GitHub de los dos catálogos y el del launcher. Los de un Gitea o un Forgejo (con
// `host`) no: los launchers les preguntan a ellos, que no tienen este límite. Los que tienen `releaseTag` en el
// catálogo de PC llevan más releases: el PC busca entre 50 las de ese juego.
function catalogRepos() {
  const pc = JSON.parse(readFileSync(join(root, 'catalog', 'catalog.json'), 'utf8'))
  const android = JSON.parse(readFileSync(join(root, 'catalog', 'android.json'), 'utf8'))
  const pcEntries = [...(pc.recomps ?? []), ...(pc.fromLauncher ?? []).flatMap((g) => g.recomps ?? [])]
  const repos = new Map()
  const add = (repo, tagged, phone) => {
    const was = repos.get(repo.toLowerCase())
    repos.set(repo.toLowerCase(), { repo: was?.repo ?? repo, tagged: tagged || !!was?.tagged, phone: phone || !!was?.phone })
  }
  for (const e of pcEntries) if (e && typeof e.repo === 'string' && !e.host) add(e.repo, !!e.releaseTag, false)
  const androidEntries = [...(android.games ?? []), ...(android.fromApp ?? []).flatMap((g) => g.games ?? [])]
  for (const e of androidEntries) if (e && typeof e.repo === 'string' && !e.host) add(e.repo, false, true)
  add(self, false, true)
  return [...repos.values()]
}
const repos = (only?.length ? only.map((repo) => ({ repo, tagged: false, phone: true })) : catalogRepos()).filter(({ repo }) => {
  if (VALID.test(repo)) return true
  console.warn(`! «${repo}» no es un repositorio válido: fuera.`)
  return false
})

// 2. Preguntar a GitHub.
function findGh() {
  const candidates = ['gh', join(process.env.LOCALAPPDATA ?? '', 'Programs', 'GitHubCLI', 'bin', 'gh.exe'), 'C:\\Program Files\\GitHub CLI\\gh.exe']
  return candidates.find((c) => (c === 'gh' || existsSync(c)) && spawnSync(c, ['--version'], { encoding: 'utf8' }).status === 0)
}
const gh = useGh ? findGh() : undefined
if (useGh && !gh) fail('Con --gh hace falta GitHub CLI con tu sesión iniciada.')

async function get(path) {
  if (gh) {
    const r = spawnSync(gh, ['api', '-H', 'X-GitHub-Api-Version: 2022-11-28', path], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
    if (r.status !== 0) return { status: /HTTP 404/.test(r.stderr) ? 404 : 500, error: r.stderr.trim().slice(0, 200) }
    return { status: 200, data: JSON.parse(r.stdout) }
  }
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'recomp-launcher-release-index' }
  if (token) headers.Authorization = `Bearer ${token}`
  try {
    const res = await fetch(`${apiBase}${path}`, { headers, signal: AbortSignal.timeout(60_000) })
    if (!res.ok) return { status: res.status, error: (await res.text()).slice(0, 200) }
    return { status: 200, data: await res.json() }
  } catch (err) {
    return { status: 0, error: String(err?.message ?? err) }
  }
}

const pickAsset = (a) => ({
  id: a.id,
  name: a.name,
  size: a.size,
  browser_download_url: a.browser_download_url,
  digest: a.digest ?? null,
  ...(a.state && a.state !== 'uploaded' ? { state: a.state } : {})
})
const pickRelease = (r, i) => ({
  id: r.id,
  tag_name: r.tag_name,
  name: r.name ?? null,
  body: i < RELEASE_INDEX_BODIES && typeof r.body === 'string' ? r.body.slice(0, RELEASE_INDEX_MAX_BODY) : null,
  draft: false,
  prerelease: !!r.prerelease,
  created_at: r.created_at,
  published_at: r.published_at ?? null,
  html_url: r.html_url,
  assets: (r.assets ?? []).map(pickAsset)
})

// Se piden siempre 50 (una consulta igual) y se quitan los borradores antes de recortar: con la sesión de la tarea,
// los del propio launcher también se verían, y quien pregunta sin ella recibe las publicadas.
const FETCH = 50

async function indexRepo({ repo, tagged, phone }) {
  const count = tagged ? RELEASE_INDEX_PER_REPO_TAGGED : RELEASE_INDEX_PER_REPO
  const r = await get(`/repos/${repo}/releases?per_page=${FETCH}`)
  if (r.status !== 200 || !Array.isArray(r.data)) return { repo, phone, error: `${r.status} ${r.error ?? ''}`.trim() }
  const published = r.data.filter((x) => x && !x.draft)
  const entry = { repo, releases: published.slice(0, count).map(pickRelease) }
  if (r.data.length < FETCH && published.length <= count) entry.complete = true
  if (repo.toLowerCase() === self.toLowerCase()) {
    const latest = await get(`/repos/${repo}/releases/latest`)
    if (latest.status === 200 && latest.data?.tag_name && !latest.data.draft) entry.latestTag = latest.data.tag_name
  }
  return { entry, phone }
}

const results = []
for (let i = 0; i < repos.length; i += 4) results.push(...(await Promise.all(repos.slice(i, i + 4).map(indexRepo))))

const failed = results.filter((r) => r.error)
for (const f of failed) console.warn(`! ${f.repo}: ${f.error}`)
const ok = results.filter((r) => !r.error)
// Si falla mucho, es la sesión o el límite, no los repositorios: mejor dejar el índice que había.
if (!ok.length || failed.length > repos.length / 3) fail(`Han fallado ${failed.length} de ${repos.length} repositorios: no se escribe el índice.`)

// 3. Los ficheros. Cada índice, siempre igual mientras no cambien sus releases (en el mismo orden), para que los
// launchers no lo vuelvan a bajar; la hora va en el pequeño.
function build(list) {
  const sorted = {}
  for (const { entry } of [...list].sort((a, b) => a.entry.repo.toLowerCase().localeCompare(b.entry.repo.toLowerCase())))
    sorted[entry.repo.toLowerCase()] = entry
  const revision = createHash('sha256').update(JSON.stringify(sorted)).digest('hex').slice(0, 16)
  const text = JSON.stringify({ format: RELEASE_INDEX_FORMAT, revision, repos: sorted })
  // Que los launchers lo lean entero: si al leerlo se cae algún repositorio, algo no tiene la forma que esperan.
  const parsed = parseReleaseIndex(text)
  const lost = list.filter(({ entry }) => !parsed?.repos[entry.repo.toLowerCase()])
  if (!parsed || lost.length) fail(`Los launchers no leerían ${parsed ? lost.map(({ entry }) => entry.repo).join(', ') : 'el índice'}.`)
  return { text, revision, repos: list.length, releases: list.reduce((n, { entry }) => n + entry.releases.length, 0) }
}
const files = { [RELEASE_INDEX_FILE]: build(ok), [RELEASE_INDEX_ANDROID_FILE]: build(ok.filter((r) => r.phone)) }
const revisions = Object.fromEntries(Object.entries(files).map(([name, f]) => [name, f.revision]))
const statusText = JSON.stringify({ format: RELEASE_INDEX_FORMAT, generatedAt: new Date().toISOString(), revisions })
if (!parseReleaseStatus(statusText)) fail('Los launchers no leerían el estado.')

mkdirSync(outDir, { recursive: true })
for (const [name, f] of Object.entries(files)) {
  writeFileSync(join(outDir, name), f.text)
  console.log(`✓ ${name}: ${f.repos} repositorios, ${f.releases} releases, ${(Buffer.byteLength(f.text) / 1024).toFixed(0)} KB (revisión ${f.revision})`)
}
writeFileSync(join(outDir, RELEASE_STATUS_FILE), statusText)
if (failed.length) console.log(`  Sin ${failed.length}: ${failed.map((f) => f.repo).join(', ')} (los launchers les preguntan a ellos).`)
