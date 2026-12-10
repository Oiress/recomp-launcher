import { execFile } from 'node:child_process'
import { isGithub, type RepoRef } from '@shared/forge'
import type { CatalogEntry, ReleaseAsset, ReleaseInfo } from '@shared/types'
import { pickAsset, pickAssetDetail, releasesOfEntry } from './assetpick'
import { findSums } from './checksums'
import { giteaApi } from './forge'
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
  const { sums, sig } = findSums(r.assets ?? [])
  return {
    tag: r.tag_name,
    version: versionFromTag(r.tag_name),
    name: r.name || r.tag_name,
    publishedAt: r.published_at ?? r.created_at,
    prerelease: r.prerelease,
    htmlUrl: r.html_url,
    body: r.body ?? undefined,
    asset,
    ...(sums ? { sums: { url: sums.browser_download_url, sig: sig?.browser_download_url } } : {})
  }
}

/**
 * Las releases de GitHub, o de un Gitea o Forgejo (contestan con los mismos campos; allí, 50 como mucho).
 * Con `stable`, Gitea y Forgejo las dan ya sin las preliminares: Longshot publica varias nocturnas al día y
 * su última estable se queda enseguida fuera de la primera página. En GitHub se filtran después.
 */
export async function listReleases(ref: RepoRef, perPage = 15, stable = false): Promise<GhRelease[]> {
  if (!isGithub(ref))
    return giteaApi<GhRelease[]>(ref.host!, `/repos/${ref.repo}/releases?limit=${Math.min(perPage, 50)}${stable ? '&pre-release=false' : ''}`)
  return api<GhRelease[]>(`/repos/${ref.repo}/releases?per_page=${perPage}`, { useCache: true, maxAge: 5 * 60_000 })
}

/** La release más reciente que tiene un fichero para Windows. */
export async function latestRelease(entry: CatalogEntry): Promise<ReleaseInfo | undefined> {
  const allowPre = !!(entry.prerelease || store.settings.includePrereleases)
  // Con `releaseTag` se piden más: las del otro juego del repositorio, o las nocturnas, no cuentan.
  const releases = releasesOfEntry(await listReleases(entry, entry.releaseTag ? 50 : 15, !allowPre), entry.releaseTag)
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
  let releases = await listReleases(entry, 50)
  // Fuera de GitHub, también las estables que las nocturnas hayan dejado fuera de esas 50.
  if (!isGithub(entry)) {
    const seen = new Set(releases.map((r) => r.tag_name))
    releases = releases.concat((await listReleases(entry, 50, true).catch(() => [])).filter((r) => !seen.has(r.tag_name)))
  }
  const pattern = await assetPattern(entry)
  return releasesOfEntry(releases, entry.releaseTag)
    .filter((r) => !r.draft)
    .sort((a, b) => Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at))
    .map((r) => toInfo(r, pickAsset(r.assets, pattern)))
}

export async function releaseByTag(entry: CatalogEntry, tag: string): Promise<ReleaseInfo | undefined> {
  const path = `/repos/${entry.repo}/releases/tags/${encodeURIComponent(tag)}`
  const r = isGithub(entry) ? await api<GhRelease>(path, { useCache: true }) : await giteaApi<GhRelease>(entry.host!, path)
  const a = pickAsset(r.assets, await assetPattern(entry))
  return toInfo(r, a)
}
