// Lo que lleva dentro cada página, además de su HTML: con esto el navegador la vuelve a montar.
import type { GameArt, GameCard, Img, LauncherInfo, SiteGame } from './data/types'

export type Section = 'home' | 'games' | 'install'

export interface Featured extends GameCard {
  hero: Img
  /** Solo sale en la portada del PC, o solo en la del móvil. */
  only?: 'pc' | 'android'
}

export interface ConsoleTile {
  id: string
  count: number
  /** Sus juegos más recientes, tres como mucho: asoman por su cajón. */
  games: Pick<GameCard, 'name' | 'console' | 'cover'>[]
}

export type View =
  | { page: 'home'; launcher: LauncherInfo; featured: Featured[]; consoles: ConsoleTile[]; total: number; shots: Record<string, Img> }
  | { page: 'games'; games: GameCard[]; version: string }
  | { page: 'game'; game: SiteGame; art: GameArt; more: GameCard[]; sameConsole: number; generatedAt: string; version: string }
  | { page: 'install'; launcher: LauncherInfo }
  | { page: 'lost'; version: string }

export const versionOf = (v: View): string => ('launcher' in v ? v.launcher.version : v.version)

export const sectionOf = (v: View): Section | undefined =>
  v.page === 'home' ? 'home' : v.page === 'install' ? 'install' : v.page === 'lost' ? undefined : 'games'
