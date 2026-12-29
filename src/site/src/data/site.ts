// Los datos de la web: los juegos de los dos catálogos (PC y Android), juntos, con la descarga de cada sistema.
// Sin red ni disco: scripts/site.mjs le da los catálogos y las releases. Se prueba con Node (tests/web.mjs).
import { androidVersion, type AndroidCatalogFile, type AndroidEntry } from '@shared/android'
import { antivirusFor } from '@shared/antivirus'
import { curatedAndroidGames, curatedRecomps } from '@shared/catalog'
import { isGithub, sameRepo } from '@shared/forge'
import { DEFAULT_LAUNCHER_REPO } from '@shared/launcher'
import { indexedRepo, type IndexRelease, type ReleaseIndex } from '@shared/releaseindex'
import type { AntivirusFlag, CatalogEntry, CatalogFile } from '@shared/types'
import { androidDownload, pcDownloads, toDownload } from './downloads'
import type { AndroidPart, Download, LauncherInfo, PcPart, Platform, SiteData, SiteGame, SiteLink } from './types'

const links = (list: SiteLink[] | undefined): SiteLink[] => (list ?? []).filter((l) => l?.label && /^https:\/\//i.test(l.url))

/**
 * El juego de PC que es el mismo proyecto que una ficha de Android: el que comparte la partida con ella, el de su mismo
 * repositorio o aquel del que es un port. Dos proyectos distintos del mismo juego (Ghostship y sm64coopdx) no se juntan.
 */
export function pcOf(a: AndroidEntry, pc: CatalogEntry[]): CatalogEntry | undefined {
  return (
    pc.find((e) => e.id === a.crossSave?.pc) ??
    pc.find((e) => sameRepo(e, { repo: a.repo })) ??
    (a.upstream ? pc.find((e) => sameRepo(e, { repo: a.upstream! })) : undefined)
  )
}

function pcPart(e: CatalogEntry, flags?: AntivirusFlag[]): PcPart {
  const antivirus = antivirusFor(e, flags)
  return {
    source: {
      repo: e.repo,
      ...(isGithub(e) ? {} : { host: e.host }),
      ...(e.asset ? { asset: e.asset } : {}),
      ...(e.releaseTag ? { releaseTag: e.releaseTag } : {}),
      ...(e.prerelease ? { prerelease: true } : {}),
      ...(e.linux?.mode ? { linuxMode: e.linux.mode } : {}),
      ...(e.linux?.asset ? { linuxAsset: e.linux.asset } : {})
    },
    ...(e.requires ? { requires: e.requires } : {}),
    ...(e.linux?.note ? { linuxNote: e.linux.note } : {}),
    links: links(e.links),
    ...(antivirus ? { antivirus } : {})
  }
}

function androidPart(e: AndroidEntry, flags: AntivirusFlag[] | undefined, pc?: CatalogEntry): AndroidPart {
  const antivirus = antivirusFor({ repo: e.repo }, flags)
  return {
    source: {
      repo: e.repo,
      ...(e.asset ? { asset: e.asset } : {}),
      ...(e.assetArm32 ? { assetArm32: e.assetArm32 } : {}),
      ...(e.prerelease ? { prerelease: true } : {})
    },
    ...(e.project && e.project !== pc?.project ? { project: e.project } : {}),
    ...(e.requires ? { requires: e.requires } : {}),
    setup: e.setup ?? [],
    ...(e.controls ? { controls: e.controls } : {}),
    ...(e.mods ? { mods: e.mods } : {}),
    ...(e.achievements ? { achievements: e.achievements } : {}),
    ...(e.notes ? { notes: e.notes } : {}),
    ...(e.minSdk ? { min: androidVersion(e.minSdk) } : {}),
    ...(e.crossSave ? { crossSave: e.crossSave.note ?? '' } : {}),
    links: links(e.links),
    ...(antivirus ? { antivirus } : {})
  }
}

/** Los juegos de los dos catálogos, sin repetir los que están en ambos. Aún sin descargas. */
export function mergeGames(pc: CatalogEntry[], android: AndroidEntry[], flags?: AntivirusFlag[]): Omit<SiteGame, 'downloads'>[] {
  const out = pc.map((e) => ({
    id: e.id,
    name: e.name,
    ...(e.project ? { project: e.project } : {}),
    console: e.console,
    ...(e.description ? { description: e.description } : {}),
    tags: e.tags ?? [],
    art: e.art ?? {},
    pc: pcPart(e, flags)
  })) as Omit<SiteGame, 'downloads'>[]
  for (const a of android) {
    const same = pcOf(a, pc)
    const game = same && out.find((g) => g.id === same.id && !g.android)
    if (game) {
      game.android = androidPart(a, flags, same)
      game.art = { ...a.art, ...game.art }
      continue
    }
    // Un id de Android que en el PC es otro juego no se queda con su página.
    const id = out.some((g) => g.id === a.id) ? `${a.id}-android` : a.id
    out.push({
      id,
      name: a.name,
      ...(a.project ? { project: a.project } : {}),
      console: a.console,
      ...(a.description ? { description: a.description } : {}),
      tags: a.tags ?? [],
      art: a.art ?? {},
      android: androidPart(a, flags)
    })
  }
  return out
}

/** Lo que se descarga del launcher: de cada sistema, el de la release más nueva que lo trae (el AppImage llega unos minutos después). */
export function launcherInfo(index: ReleaseIndex): LauncherInfo {
  const hit = indexedRepo(index, DEFAULT_LAUNCHER_REPO)
  const list = (hit?.releases ?? []).filter((r) => !r.prerelease)
  const latest = list.find((r) => r.tag_name === hit?.latestTag) ?? list[0]
  if (!latest) throw new Error('El índice no trae ninguna release del launcher.')
  const files: [Platform, RegExp][] = [
    ['windows', /-win-x64\.zip$/i],
    ['linux', /-linux-x86_64\.AppImage$/i],
    ['android', /-android\.apk$/i]
  ]
  const downloads = files.flatMap(([platform, re]): Download[] => {
    for (const r of list.slice(list.indexOf(latest))) {
      const a = r.assets.find((x) => re.test(x.name) && (!x.state || x.state === 'uploaded'))
      if (a) return [toDownload(platform, r, a)]
    }
    return []
  })
  return {
    version: latest.tag_name.replace(/^v/i, ''),
    tag: latest.tag_name,
    date: latest.published_at ?? latest.created_at,
    page: latest.html_url,
    repo: hit!.repo,
    downloads
  }
}

export interface SiteInput {
  pc: CatalogFile
  android: AndroidCatalogFile
  index: ReleaseIndex
  generatedAt: string
  /** Las releases de los repositorios que no están en GitHub, por «servidor/usuario/proyecto» en minúsculas. */
  others?: Record<string, IndexRelease[]>
}

export function buildSite({ pc, android, index, generatedAt, others }: SiteInput): SiteData {
  // Los juegos que sabe instalar la última versión publicada del launcher, que es la que se descarga aquí: la del código
  // puede ir por delante, y lo que solo sabe la siguiente (`fromLauncher`, `fromApp`) espera a que salga.
  const launcher = launcherInfo(index)
  const games = mergeGames(curatedRecomps(pc, launcher.version), curatedAndroidGames(android, launcher.version), pc.antivirus).map((g): SiteGame => {
    const downloads: Download[] = []
    let proton = false
    if (g.pc) {
      const s = g.pc.source
      const list = s.host ? others?.[`${s.host}/${s.repo}`.toLowerCase()] : indexedRepo(index, s.repo)?.releases
      const hit = pcDownloads(list ?? [], s)
      downloads.push(...hit.downloads)
      proton = hit.proton
    }
    if (g.android) {
      const hit = androidDownload(indexedRepo(index, g.android.source.repo)?.releases ?? [], g.android.source)
      if (hit) downloads.push(hit)
    }
    const updated = downloads.map((d) => d.date).sort((a, b) => Date.parse(b) - Date.parse(a))[0]
    return { ...g, downloads, ...(proton ? { proton } : {}), ...(updated ? { updated } : {}) }
  })
  return { generatedAt, revision: index.revision, launcher, games }
}
