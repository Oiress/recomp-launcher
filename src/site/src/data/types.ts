// Lo que sabe la web de cada juego y del launcher. Se prepara al compilarla (ver site.ts) y cada página lleva solo lo suyo.
import type { AndroidEntry } from '@shared/android'
import type { AntivirusFlag, CatalogArt } from '@shared/types'

export type Platform = 'windows' | 'linux' | 'android'

export const PLATFORMS: Platform[] = ['windows', 'linux', 'android']

/** Un fichero de una release: el que instalaría el launcher en ese sistema. */
export interface Download {
  platform: Platform
  file: string
  size: number
  url: string
  /** La etiqueta de su release («v0.28.9»). */
  tag: string
  /** Cuándo se publicó (ISO). */
  date: string
  /** La página de la release. */
  page: string
  /** El SHA-256 que da GitHub, en hexadecimal. */
  sha256?: string
  /** Android: el APK va dentro de un zip. */
  zip?: boolean
}

/** Cómo elige el launcher el fichero de PC (los campos del catálogo que lo dicen). */
export interface PcSource {
  repo: string
  host?: string
  asset?: string
  releaseTag?: string
  prerelease?: boolean
  linuxMode?: 'native' | 'proton'
  linuxAsset?: string
}

/** Y el de Android. */
export type AndroidSource = Pick<AndroidEntry, 'repo' | 'asset' | 'assetArm32' | 'prerelease'>

export interface SiteLink {
  label: string
  url: string
}

export interface PcPart {
  source: PcSource
  requires?: string
  /** Lo que conviene saber en Linux. */
  linuxNote?: string
  links: SiteLink[]
  antivirus?: AntivirusFlag
}

export interface AndroidPart {
  source: AndroidSource
  /** Su proyecto, si no es el del PC (el port a Android puede ser de otras personas). */
  project?: string
  requires?: string
  setup: string[]
  controls?: string
  mods?: string
  achievements?: string
  notes?: string
  /** «Android 9». */
  min?: string
  /** Comparte la partida con el PC: lo que conviene saber. */
  crossSave?: string
  links: SiteLink[]
  antivirus?: AntivirusFlag
}

export interface SiteGame {
  /** El id del catálogo de PC o, si solo está en Android, el suyo. Es la dirección de su página. */
  id: string
  name: string
  project?: string
  console: string
  description?: string
  tags: string[]
  art: CatalogArt
  pc?: PcPart
  android?: AndroidPart
  downloads: Download[]
  /** En Linux, el launcher instala la versión de Windows y la abre con Proton. */
  proton?: boolean
  /** El día de su última versión (ISO), si se sabe. */
  updated?: string
}

export interface LauncherInfo {
  /** «0.7.7». */
  version: string
  tag: string
  date: string
  page: string
  repo: string
  downloads: Download[]
}

export interface SiteData {
  /** Cuándo se generó el índice de releases del que sale. */
  generatedAt: string
  /** La revisión del índice: si no cambia (ni la web), no hace falta publicarla otra vez. */
  revision: string
  launcher: LauncherInfo
  games: SiteGame[]
}

/* ------------------------------ las imágenes ------------------------------ */

/** Una imagen en varios anchos: «<src>-<ancho>.webp», dentro de la web. */
export interface Img {
  src: string
  /** De menor a mayor. */
  widths: number[]
  /** Las medidas de la mayor. */
  w: number
  h: number
}

export interface GameArt {
  cover?: Img
  hero?: Img
  logo?: Img
  /** La que se ve al compartir el enlace (JPEG de 1200×630). */
  og?: string
  /** El color del juego. */
  accent?: string
}

/** Un juego en una lista: lo justo para su carátula. */
export interface GameCard {
  id: string
  name: string
  project?: string
  console: string
  cover?: Img
  accent?: string
  /** Dónde se puede jugar con una descarga propia. */
  platforms: Platform[]
  antivirus?: boolean
  updated?: string
}
