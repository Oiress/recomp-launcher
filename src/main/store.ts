import { hostname } from 'node:os'
import { DEFAULT_LAUNCHER_REPO } from '@shared/launcher'
import type { CatalogEntry, InstalledGame, Settings } from '@shared/types'
import { defaultLibraryDir, paths } from './paths'
import { readJson, writeJson } from './util'

/** Estado persistente del launcher (settings.json, library.json y user-catalog.json). */
interface LibraryFile {
  games: Record<string, InstalledGame>
  /** Último juego abierto, para "Volver a jugar". */
  lastGameId?: string
}

interface UserCatalogFile {
  recomps: CatalogEntry[]
  /** Ids del catálogo curado que has ocultado. */
  hidden: string[]
}

function defaultSettings(): Settings {
  return {
    libraryDir: defaultLibraryDir(),
    keepBackups: 10,
    includePrereleases: false,
    useRecompLauncherMetadata: true,
    deviceName: hostname(),
    checkLauncherUpdates: true,
    closeToTray: true,
    cloud: { enabled: false, keep: 10, autoUpload: true, checkBeforePlay: true },
    github: {},
    bigPicture: { startIn: false, fullscreen: true, sounds: true, buttons: 'auto' }
  }
}

class Store {
  settings: Settings = defaultSettings()
  library: LibraryFile = { games: {} }
  userCatalog: UserCatalogFile = { recomps: [], hidden: [] }

  async load(): Promise<void> {
    const s = await readJson<Partial<Settings>>(paths.settings(), {})
    const d = defaultSettings()
    this.settings = {
      ...d,
      ...s,
      cloud: { ...d.cloud, ...(s.cloud ?? {}) },
      github: { ...d.github, ...(s.github ?? {}) },
      bigPicture: { ...d.bigPicture, ...(s.bigPicture ?? {}) }
    }
    this.library = await readJson<LibraryFile>(paths.library(), { games: {} })
    this.library.games ??= {}
    this.userCatalog = await readJson<UserCatalogFile>(paths.userCatalog(), { recomps: [], hidden: [] })
    this.userCatalog.recomps ??= []
    this.userCatalog.hidden ??= []
  }

  async saveSettings(): Promise<void> {
    await writeJson(paths.settings(), this.settings)
  }

  async saveLibrary(): Promise<void> {
    await writeJson(paths.library(), this.library)
  }

  async saveUserCatalog(): Promise<void> {
    await writeJson(paths.userCatalog(), this.userCatalog)
  }

  game(id: string): InstalledGame | undefined {
    return this.library.games[id]
  }

  async updateGame(id: string, patch: Partial<InstalledGame>): Promise<InstalledGame> {
    const current = this.library.games[id] ?? ({ id, installDir: '' } as InstalledGame)
    const next = { ...current, ...patch, id }
    this.library.games[id] = next
    await this.saveLibrary()
    return next
  }

  async removeGame(id: string): Promise<void> {
    delete this.library.games[id]
    await this.saveLibrary()
  }
}

export const store = new Store()

/** El repositorio del launcher: el de Ajustes o, si está vacío, el de siempre. */
export function launcherRepo(): string {
  return store.settings.launcherRepo?.trim() || DEFAULT_LAUNCHER_REPO
}
