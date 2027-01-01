import { app } from 'electron'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** Carpetas del launcher. Todo lo que el launcher escribe vive en userData. */
export const paths = {
  userData: (): string => app.getPath('userData'),
  settings: (): string => join(app.getPath('userData'), 'settings.json'),
  library: (): string => join(app.getPath('userData'), 'library.json'),
  earned: (): string => join(app.getPath('userData'), 'achievements.json'),
  userCatalog: (): string => join(app.getPath('userData'), 'user-catalog.json'),
  remoteCatalog: (): string => join(app.getPath('userData'), 'cache', 'catalog-remote.json'),
  cache: (): string => join(app.getPath('userData'), 'cache'),
  art: (): string => join(app.getPath('userData'), 'cache', 'art'),
  httpCache: (): string => join(app.getPath('userData'), 'cache', 'http-cache.json'),
  backups: (gameId: string): string => join(app.getPath('userData'), 'backups', gameId),
  downloads: (): string => join(app.getPath('userData'), 'downloads'),
  logs: (): string => join(app.getPath('userData'), 'logs'),
  /** Catálogo curado que viaja con el launcher (carpeta catalog/ del repo). */
  bundledCatalog: (): string => join(app.getAppPath(), 'catalog', 'catalog.json')
}

/** Carpeta de biblioteca por defecto: D:\Games\Recomps si existe D:\Games, si no ~/Games/Recomps. */
export function defaultLibraryDir(): string {
  if (process.platform === 'win32' && existsSync('D:\\Games')) return 'D:\\Games\\Recomps'
  return join(homedir(), 'Games', 'Recomps')
}
