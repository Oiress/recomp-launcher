import { execFile } from 'node:child_process'
import type { CatalogEntry, ReleaseAsset, ReleaseInfo } from '@shared/types'
import { api } from './github'
import { store } from './store'
import { versionFromTag } from './util'

interface GhAsset {
  id: number
  name: string
  size: number
  browser_download_url: string
  digest?: string | null
  state?: string
}

interface GhRelease {
  tag_name: string
  name: string | null
  draft: boolean
  prerelease: boolean
  published_at: string | null
  created_at: string
  html_url: string
  body: string | null
  assets: GhAsset[]
}

const REJECT = [
  /\.(sha256|sha512|md5|sig|asc|txt|md|json|pdb|sym|blockmap|yml|yaml)$/i,
  /(source|[-_.]src[-_.]|debug|symbols|sha256sums|checksums)/i,
  /(linux|ubuntu|steam-?deck|flatpak|macos|[-_.]mac[-_.]|osx|darwin|android|ios[-_.]|switch-?homebrew)/i,
  /\.(apk|appimage|dmg|pkg|deb|rpm|tar\.gz|tar\.xz|tar\.zst|tgz|tar|xz|gz|nro|nsp|vpk)$/i,
  /\.msi$/i,
  /(setup|installer).*\.exe$/i,
  /(server|dedicated|shader-?translator|sdk)[-_.]/i
]

/** Puntúa un asset para Windows x64. Devuelve -1 si no vale. */
export function scoreAsset(name: string): number {
  const n = name.toLowerCase()
  if (REJECT.some((r) => r.test(n))) return -1
  const archive = /\.(zip|7z)$/.test(n)
  const exe = /\.exe$/.test(n)
  if (!archive && !exe) return -1
  let s = archive ? 10 : 4
  if (/\.zip$/.test(n)) s += 1
  if (/(windows|win64|win-x64|win_x64|[-_.]win[-_.]|-win\.|x64-win)/.test(n)) s += 6
  if (/(x64|x86_64|amd64|64-?bit|win64)/.test(n)) s += 2
  const arm = /(arm64|aarch64)/.test(n)
  if (arm) s += process.arch === 'arm64' ? 4 : -30
  if (/(x86(?![-_]?64)|32-?bit|i386|i686)/.test(n)) s -= 4
  // Variantes para procesadores viejos o para depurar: solo si no hay otra.
  if (/(no-?avx\d*|legacy|compat)/.test(n)) s -= 3
  return s
}

let avx2: Promise<boolean> | undefined

/**
 * ¿El procesador tiene AVX2? (IsProcessorFeaturePresent(40)). En un Windows 10 antiguo puede
 * no saberlo y decir que no: entonces se elige la variante sin AVX2, que funciona en todos.
 */
export function hasAvx2(): Promise<boolean> {
  avx2 ??= new Promise((resolve) => {
    const script =
      "Add-Type -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern bool IsProcessorFeaturePresent(uint f);' -Name Cpu -Namespace RL; [RL.Cpu]::IsProcessorFeaturePresent(40)"
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, timeout: 20_000 }, (err, stdout) =>
      resolve(!err && /true/i.test(String(stdout)))
    )
  })
  return avx2
}

/** La expresión con la que se elige el fichero de este juego en este PC. */
export async function assetPattern(entry: CatalogEntry): Promise<string | undefined> {
  if (entry.assetNoAvx2 && !(await hasAvx2())) return entry.assetNoAvx2
  return entry.asset
}

export function pickAsset(assets: GhAsset[], pattern?: string): GhAsset | undefined {
  const ready = assets.filter((a) => !a.state || a.state === 'uploaded')
  if (pattern) {
    try {
      const re = new RegExp(pattern, 'i')
      const hit = ready.find((a) => re.test(a.name))
      if (hit) return hit
    } catch {
      /* expresión mal escrita: seguimos con la heurística */
    }
  }
  let best: GhAsset | undefined
  let bestScore = 0
  for (const a of ready) {
    const s = scoreAsset(a.name)
    if (s > bestScore) {
      best = a
      bestScore = s
    }
  }
  return best
}

function toInfo(r: GhRelease, a?: GhAsset): ReleaseInfo {
  const asset: ReleaseAsset | undefined = a
    ? { id: a.id, name: a.name, size: a.size, url: a.browser_download_url, digest: a.digest ?? undefined }
    : undefined
  return {
    tag: r.tag_name,
    version: versionFromTag(r.tag_name),
    name: r.name || r.tag_name,
    publishedAt: r.published_at ?? r.created_at,
    prerelease: r.prerelease,
    htmlUrl: r.html_url,
    body: r.body ?? undefined,
    asset
  }
}

export async function listReleases(repo: string, perPage = 15): Promise<GhRelease[]> {
  return api<GhRelease[]>(`/repos/${repo}/releases?per_page=${perPage}`, { useCache: true, maxAge: 5 * 60_000 })
}

/** La release más reciente que tiene un fichero para Windows. */
export async function latestRelease(entry: CatalogEntry): Promise<ReleaseInfo | undefined> {
  const releases = await listReleases(entry.repo)
  const allowPre = entry.prerelease || store.settings.includePrereleases
  const sorted = releases
    .filter((r) => !r.draft && (allowPre || !r.prerelease))
    .sort((a, b) => Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at))
  const pattern = await assetPattern(entry)
  for (const r of sorted) {
    const a = pickAsset(r.assets, pattern)
    if (a) return toInfo(r, a)
  }
  // Sin binario para Windows: devolvemos la última igualmente para informar.
  return sorted[0] ? toInfo(sorted[0]) : undefined
}

/** Todas las releases publicadas, de la más nueva a la más antigua (preliminares incluidas). */
export async function releaseList(entry: CatalogEntry): Promise<ReleaseInfo[]> {
  const releases = await listReleases(entry.repo, 50)
  const pattern = await assetPattern(entry)
  return releases
    .filter((r) => !r.draft)
    .sort((a, b) => Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at))
    .map((r) => toInfo(r, pickAsset(r.assets, pattern)))
}

export async function releaseByTag(entry: CatalogEntry, tag: string): Promise<ReleaseInfo | undefined> {
  const r = await api<GhRelease>(`/repos/${entry.repo}/releases/tags/${encodeURIComponent(tag)}`, { useCache: true })
  const a = pickAsset(r.assets, await assetPattern(entry))
  return toInfo(r, a)
}
