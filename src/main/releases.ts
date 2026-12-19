import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { isGithub, type RepoRef } from '@shared/forge'
import { indexedReleases, indexedRepo, indexedTag } from '@shared/releaseindex'
import type { CatalogEntry, ReleaseAsset, ReleaseInfo } from '@shared/types'
import { pickAssetDetail, releasesOfEntry } from './assetpick'
import { findSums } from './checksums'
import { giteaApi } from './forge'
import { api, getToken } from './github'
import { isLinux } from './platform'
import { pickLinuxAsset, type Variant } from './platformcore'
import { releaseIndex } from './releaseindex'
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
 * En Linux, lo dice /proc/cpuinfo.
 */
export function hasAvx2(): Promise<boolean> {
  if (isLinux) {
    avx2 ??= readFile('/proc/cpuinfo', 'utf8')
      .then((t) => /\bavx2\b/.test(t))
      .catch(() => true)
    return avx2
  }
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

/** El fichero de una release que vale en este equipo y, en Linux, si es la versión para Linux o la de Windows. */
interface Pick {
  asset: GhAsset
  /** Un .exe de instalación o preparación: solo si la release no trae otra cosa (ver assetpick.ts). */
  setupOnly: boolean
  variant?: Variant
}

/**
 * Qué fichero de la release se instala aquí. En Windows, el de Windows. En Linux, la versión para Linux si la trae
 * (y el catálogo no dice que vaya con Proton); si no, la de Windows, que se abre con Proton. Con `want` (la de un
 * juego ya instalado), solo esa: actualizar no cambia de una a otra, porque las partidas están en otro sitio.
 */
async function platformPicker(entry: CatalogEntry, want?: Variant): Promise<(assets: GhAsset[]) => Pick | undefined> {
  const pattern = await assetPattern(entry)
  if (!isLinux) return (assets) => pickAssetDetail(assets, pattern)
  const avx = await hasAvx2()
  const mode = entry.linux?.mode
  const native = want ? want === 'native' : mode !== 'proton'
  const proton = want ? want === 'proton' : mode !== 'native'
  return (assets) => {
    if (native) {
      const a = pickLinuxAsset(assets, entry.linux?.asset, process.arch, avx)
      if (a) return { asset: a, setupOnly: false, variant: 'native' }
    }
    if (!proton) return undefined
    const hit = pickAssetDetail(assets, pattern)
    return hit ? { ...hit, variant: 'proton' } : undefined
  }
}

function toInfo(r: GhRelease, a?: GhAsset, variant?: Variant): ReleaseInfo {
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
    ...(a && variant ? { variant } : {}),
    ...(sums ? { sums: { url: sums.browser_download_url, sig: sig?.browser_download_url } } : {})
  }
}

/**
 * Las releases de GitHub, o de un Gitea o Forgejo (contestan con los mismos campos; allí, 50 como mucho).
 * Con `stable`, Gitea y Forgejo las dan ya sin las preliminares: Longshot publica varias nocturnas al día y
 * su última estable se queda enseguida fuera de la primera página. En GitHub se filtran después.
 *
 * En GitHub, sin sesión, salen del índice de releases (`releaseindex.ts`) si el repositorio está en él: así no se
 * gastan las 60 consultas por hora. Con `fresh` (al instalar, o para ver todas las notas) se pregunta a GitHub
 * igualmente. Si GitHub no contesta (el límite, sin conexión), lo que tenga el índice.
 */
export async function listReleases(ref: RepoRef, perPage = 15, stable = false, fresh = false): Promise<GhRelease[]> {
  if (!isGithub(ref))
    return giteaApi<GhRelease[]>(ref.host!, `/repos/${ref.repo}/releases?limit=${Math.min(perPage, 50)}${stable ? '&pre-release=false' : ''}`)
  if (!fresh && !(await getToken())) {
    const hit = indexedReleases(await releaseIndex(), ref.repo, perPage)
    if (hit) return hit
  }
  try {
    return await api<GhRelease[]>(`/repos/${ref.repo}/releases?per_page=${perPage}`, { useCache: true, maxAge: 5 * 60_000 })
  } catch (err) {
    const hit = indexedRepo(await releaseIndex(), ref.repo)
    if (hit?.releases.length) return hit.releases.slice(0, perPage)
    throw err
  }
}

/**
 * La release más reciente que tiene un fichero para este equipo (en Linux, ver `platformPicker`; `want`, la versión
 * que ya está instalada). Con `fresh`, preguntando a GitHub aunque no haya sesión: al instalar, el índice puede ser
 * de hace un cuarto de hora (y una nocturna, haber cambiado de fichero).
 */
export async function latestRelease(entry: CatalogEntry, fresh = false, want?: Variant): Promise<ReleaseInfo | undefined> {
  const allowPre = !!(entry.prerelease || store.settings.includePrereleases)
  // Con `releaseTag` se piden más: las del otro juego del repositorio, o las nocturnas, no cuentan.
  const releases = releasesOfEntry(await listReleases(entry, entry.releaseTag ? 50 : 15, !allowPre, fresh), entry.releaseTag)
  const sorted = releases
    .filter((r) => !r.draft && (allowPre || !r.prerelease))
    .sort((a, b) => Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at))
  const pick = await platformPicker(entry, want)
  // La más nueva con un zip o el ejecutable del juego. Si ninguna lo trae, la más nueva con un .exe de
  // instalación o preparación (ssrecomp solo publica «ssrecomp-setup-windows-x86_64.exe»). Así, un
  // proyecto que pasó del zip a un instalador sigue con su último zip.
  let setupOnly: ReleaseInfo | undefined
  for (const r of sorted) {
    const hit = pick(r.assets)
    if (!hit) continue
    if (!hit.setupOnly) return toInfo(r, hit.asset, hit.variant)
    setupOnly ??= toInfo(r, hit.asset, hit.variant)
  }
  if (setupOnly) return setupOnly
  // Sin binario para Windows: devolvemos la última igualmente para informar.
  return sorted[0] ? toInfo(sorted[0]) : undefined
}

/**
 * Todas las releases publicadas, de la más nueva a la más antigua (preliminares incluidas). Se piden a GitHub: el
 * índice solo trae las notas de las más nuevas.
 */
export async function releaseList(entry: CatalogEntry, want?: Variant): Promise<ReleaseInfo[]> {
  let releases = await listReleases(entry, 50, false, true)
  // Fuera de GitHub, también las estables que las nocturnas hayan dejado fuera de esas 50.
  if (!isGithub(entry)) {
    const seen = new Set(releases.map((r) => r.tag_name))
    releases = releases.concat((await listReleases(entry, 50, true).catch(() => [])).filter((r) => !seen.has(r.tag_name)))
  }
  const pick = await platformPicker(entry, want)
  return releasesOfEntry(releases, entry.releaseTag)
    .filter((r) => !r.draft)
    .sort((a, b) => Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at))
    .map((r) => {
      const hit = pick(r.assets)
      return toInfo(r, hit?.asset, hit?.variant)
    })
}

/** Una release por su etiqueta (para instalarla): se pregunta a GitHub, y si no contesta, al índice. */
export async function releaseByTag(entry: CatalogEntry, tag: string, want?: Variant): Promise<ReleaseInfo | undefined> {
  const path = `/repos/${entry.repo}/releases/tags/${encodeURIComponent(tag)}`
  let r: GhRelease
  if (!isGithub(entry)) r = await giteaApi<GhRelease>(entry.host!, path)
  else {
    try {
      r = await api<GhRelease>(path, { useCache: true })
    } catch (err) {
      const hit = indexedTag(await releaseIndex(), entry.repo, tag)
      if (!hit) throw err
      r = hit
    }
  }
  const hit = (await platformPicker(entry, want))(r.assets)
  return toInfo(r, hit?.asset, hit?.variant)
}
