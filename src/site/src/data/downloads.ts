// Qué se descarga de cada juego en cada sistema: lo mismo que elegiría el launcher, con sus propias reglas. Lo usan la
// web al compilarse, con el índice de releases, y la página de un juego al abrirse, con lo que conteste GitHub.
import type { IndexAsset, IndexRelease } from '@shared/releaseindex'
import { pickRelease } from '../../../android/src/lib/apkpick'
import { pickAssetDetail, releasesOfEntry } from '../../../main/assetpick'
import { pickLinuxAsset } from '../../../main/platformcore'
import { PLATFORMS, type AndroidSource, type Download, type PcSource, type Platform, type SiteGame } from './types'

/** Un móvil de ahora: 64 bits, que también abre los de 32. */
const ABIS = ['arm64-v8a', 'armeabi-v7a', 'armeabi']

const when = (r: IndexRelease): string => r.published_at ?? r.created_at

export function toDownload(platform: Platform, r: IndexRelease, a: IndexAsset): Download {
  const sha256 = /^sha256:([0-9a-f]{64})$/i.exec(a.digest ?? '')?.[1]?.toLowerCase()
  return {
    platform,
    file: a.name,
    size: a.size,
    url: a.browser_download_url,
    tag: r.tag_name,
    date: when(r),
    page: r.html_url,
    ...(sha256 ? { sha256 } : {})
  }
}

/** Las releases que valen para este juego, de la más nueva a la más vieja (como `latestRelease`, en releases.ts). */
function usable(releases: IndexRelease[], s: Pick<PcSource, 'releaseTag' | 'prerelease'>): IndexRelease[] {
  return releasesOfEntry(releases, s.releaseTag)
    .filter((r) => !r.draft && (s.prerelease || !r.prerelease))
    .sort((a, b) => Date.parse(when(b)) - Date.parse(when(a)))
}

/**
 * Las de PC. En Windows, la release más nueva con un zip o el ejecutable del juego (un .exe de instalación, solo si no
 * hay otra cosa). En Linux, su versión para Linux si la release más nueva la trae; si no, la de Windows con Proton.
 */
export function pcDownloads(releases: IndexRelease[], s: PcSource): { downloads: Download[]; proton: boolean } {
  const list = usable(releases, s)
  const downloads: Download[] = []

  let windows: Download | undefined
  let setup: Download | undefined
  for (const r of list) {
    const hit = pickAssetDetail(r.assets, s.asset)
    if (!hit) continue
    if (!hit.setupOnly) {
      windows = toDownload('windows', r, hit.asset)
      break
    }
    setup ??= toDownload('windows', r, hit.asset)
  }
  windows ??= setup
  if (windows) downloads.push(windows)

  let proton = false
  for (const r of list) {
    const a = s.linuxMode === 'proton' ? undefined : pickLinuxAsset(r.assets, s.linuxAsset, 'x64', true)
    if (a) {
      downloads.push(toDownload('linux', r, a))
      break
    }
    if (s.linuxMode !== 'native' && pickAssetDetail(r.assets, s.asset)) {
      proton = true
      break
    }
  }
  return { downloads, proton }
}

/** La de Android: el APK (o el zip que lo lleva) de la release más nueva que lo trae. */
export function androidDownload(releases: IndexRelease[], s: AndroidSource): Download | undefined {
  // `pickRelease` es de la app, que llama de otra manera a los campos de una release, pero solo mira los que se llaman
  // igual: si es preliminar y el nombre de cada fichero.
  type Args = Parameters<typeof pickRelease>
  const hit = pickRelease(releases as unknown as Args[0], s as Args[1], ABIS, false)
  if (!hit) return undefined
  const release = hit.release as unknown as IndexRelease
  const asset = hit.asset as unknown as IndexAsset
  return { ...toDownload('android', release, asset), ...(hit.zip ? { zip: true } : {}) }
}

/**
 * Las descargas de un juego con lo que contesta ahora GitHub: `pc` y `android`, las releases de cada repositorio. Lo que
 * no se ha podido preguntar, o ya no trae nada que valga, se queda como estaba.
 */
export function refreshed(game: SiteGame, pc?: IndexRelease[], android?: IndexRelease[]): Pick<SiteGame, 'downloads' | 'proton'> {
  const now = new Map(game.downloads.map((d) => [d.platform, d]))
  let proton = game.proton
  if (pc && game.pc) {
    const hit = pcDownloads(pc, game.pc.source)
    if (hit.downloads.length) {
      // La de Linux puede haber desaparecido: ahora va la de Windows con Proton.
      now.delete('linux')
      for (const d of hit.downloads) now.set(d.platform, d)
      proton = hit.proton
    }
  }
  if (android && game.android) {
    const hit = androidDownload(android, game.android.source)
    if (hit) now.set('android', hit)
  }
  return { downloads: PLATFORMS.flatMap((p) => now.get(p) ?? []), ...(proton ? { proton } : {}) }
}
