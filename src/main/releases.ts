import { execFile } from 'node:child_process'
import type { CatalogEntry, ReleaseAsset, ReleaseInfo } from '@shared/types'
import { pickAsset, pickAssetDetail } from './assetpick'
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
  // La más nueva con un zip o el ejecutable del juego. Si ninguna lo trae, la más nueva con un .exe de
  // instalación o preparación (ssrecomp solo publica «ssrecomp-setup-windows-x86_64.exe»). Así, un
  // proyecto que pasó del zip a un instalador sigue con su último zip.
  let setupOnly: ReleaseInfo | undefined
  for (const r of sorted) {
    const hit = pickAssetDetail(r.assets, pattern)
    if (!hit) continue
    if (!hit.setupOnly) return toInfo(r, hit.asset)
    setupOnly ??= toInfo(r, hit.asset)
  }
  if (setupOnly) return setupOnly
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
