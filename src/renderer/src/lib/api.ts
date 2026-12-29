import type {
  AchievementsView,
  AddPreview,
  AppState,
  BackupInfo,
  BigPictureSettings,
  CatalogEntry,
  CloudInfo,
  CloudSnapshot,
  DiscoverEntry,
  FsListing,
  FsPlace,
  GameSettingRow,
  GithubStatus,
  HubView,
  LauncherUpdate,
  ModSettingValue,
  ModsView,
  PlatformInfo,
  PlayResult,
  PrepareResult,
  ReleaseInfo,
  RemoteStatus,
  RLInput,
  Settings,
  ShortcutPlace,
  ShortcutResult,
  SyncVerdict
} from '@shared/types'

const call = <T,>(channel: string, ...args: unknown[]): Promise<T> => window.rl.call<T>(channel, ...args)

/** Quien elige archivos y carpetas en lugar del diálogo de Windows (big picture: su explorador, que va con el mando). */
export interface Picker {
  file: (title: string, extensions?: string[]) => Promise<string | null>
  folder: (title: string, defaultPath?: string) => Promise<string | null>
}

let picker: Picker | null = null

/** Big picture pone aquí su explorador al entrar y lo quita al salir; todo lo que pide archivos lo usa sin enterarse. */
export function setPicker(p: Picker | null): void {
  picker = p
}

export interface DetectResult {
  ok: boolean
  version?: string
  hasManifest: boolean
  prepared: boolean
  message?: string
}

export interface DiscoverItem {
  entry: CatalogEntry
  version?: string
  stars?: number
  downloads?: number
  size?: string
  inLibrary: boolean
}

export interface DiscoverGroup {
  console: string
  count: number
  items: DiscoverItem[]
}

export interface DiscoverResult {
  total: number
  groups: DiscoverGroup[]
}

export interface SaveTargetInfo {
  spec: string
  path: string
  kind: 'dir' | 'file' | 'glob'
}

export const api = {
  getState: () => call<AppState>('rl:getState'),
  refresh: () => call<void>('rl:refresh'),

  /* el propio launcher: versión nueva en GitHub */
  launcherCheck: () => call<LauncherUpdate | null>('rl:launcherCheck'),
  launcherDownload: () => call<void>('rl:launcherDownload'),
  launcherInstall: () => call<void>('rl:launcherInstall'),
  launcherOpenRelease: () => call<void>('rl:launcherOpenRelease'),

  install: (id: string) => call<void>('rl:install', id),
  cancel: (id: string) => call<boolean>('rl:cancel', id),
  uninstall: (id: string, deleteFiles: boolean) => call<void>('rl:uninstall', id, deleteFiles),
  detectInstall: (id: string, dir: string) => call<DetectResult>('rl:detectInstall', id, dir),
  adopt: (id: string, dir: string) => call<void>('rl:adopt', id, dir),
  play: (id: string, cloudChoice?: 'cloud' | 'local', action?: string) => call<PlayResult>('rl:play', id, { cloudChoice, action }),
  forceClose: (id: string) => call<void>('rl:forceClose', id),
  clearTarget: (id: string, actionId: string) => call<string>('rl:clearTarget', id, actionId),
  clearFolder: (id: string, actionId: string) => call<void>('rl:clearFolder', id, actionId),
  prepare: (id: string, inputs: Record<string, string>, options?: string[]) => call<PrepareResult>('rl:prepare', id, inputs, options),
  setExe: (id: string, exe: string | null) => call<void>('rl:setExe', id, exe),
  setLaunchArgs: (id: string, args: string) => call<void>('rl:setLaunchArgs', id, args),
  setSavesOverride: (id: string, list: string[] | null) => call<void>('rl:setSavesOverride', id, list),
  previewInputs: (id: string) => call<RLInput[] | undefined>('rl:previewInputs', id),
  releases: (id: string) => call<ReleaseInfo[]>('rl:releases', id),
  installVersion: (id: string, tag: string) => call<void>('rl:installVersion', id, tag),

  achievements: (id: string, profile?: string) => call<AchievementsView | null>('rl:achievements', id, profile),
  mods: (id: string, profile?: string) => call<ModsView>('rl:mods', id, profile),
  modsHub: (id: string, refresh?: boolean) => call<HubView>('rl:modsHub', id, refresh),
  modInstall: (id: string, key: string) => call<void>('rl:modInstall', id, key),
  modEnable: (id: string, modId: string, on: boolean, profile?: string) => call<ModsView>('rl:modEnable', id, modId, on, profile),
  modMove: (id: string, modId: string, delta: number, profile?: string) => call<ModsView>('rl:modMove', id, modId, delta, profile),
  modAllow: (id: string, modId: string, profile?: string) => call<ModsView>('rl:modAllow', id, modId, profile),
  modRemove: (id: string, modId: string, profile?: string) => call<ModsView>('rl:modRemove', id, modId, profile),
  modSetting: (id: string, modId: string, key: string, value: ModSettingValue, profile?: string) =>
    call<ModsView>('rl:modSetting', id, modId, key, value, profile),

  openFolder: (id: string, which: string) => call<void>('rl:openFolder', id, which),
  openUrl: (url: string) => call<void>('rl:openUrl', url),
  openPath: (p: string) => call<void>('rl:openPath', p),
  pickFolder: (title: string, defaultPath?: string) => (picker ? picker.folder(title, defaultPath) : call<string | null>('rl:pickFolder', title, defaultPath)),
  pickFile: (title: string, extensions?: string[]) => (picker ? picker.file(title, extensions) : call<string | null>('rl:pickFile', title, extensions)),

  saveInfo: (id: string) => call<SaveTargetInfo[]>('rl:saveInfo', id),
  listBackups: (id: string) => call<BackupInfo[]>('rl:listBackups', id),
  backupNow: (id: string) => call<BackupInfo | null>('rl:backupNow', id),
  restoreBackup: (id: string, file: string) => call<void>('rl:restoreBackup', id, file),
  deleteBackup: (id: string, file: string) => call<void>('rl:deleteBackup', id, file),

  cloudConnect: (name?: string) => call<CloudInfo>('rl:cloudConnect', name),
  cloudDisconnect: () => call<void>('rl:cloudDisconnect'),
  cloudList: (id: string) => call<CloudSnapshot[]>('rl:cloudList', id),
  cloudVerdict: (id: string) => call<SyncVerdict>('rl:cloudVerdict', id),
  cloudPush: (id: string) => call<CloudSnapshot>('rl:cloudPush', id),
  cloudRestore: (id: string, snap: CloudSnapshot) => call<void>('rl:cloudRestore', id, snap),

  /* jugar en Android: Sunshine en este PC, Moonlight en el móvil */
  remoteStatus: () => call<RemoteStatus>('rl:remoteStatus'),
  remoteInstall: () => call<'winget' | 'web'>('rl:remoteInstall'),
  remoteOpenPanel: () => call<void>('rl:remoteOpenPanel'),
  remoteCreateUser: (user: string, pass: string) => call<void>('rl:remoteCreateUser', user, pass),
  remoteLogin: (user: string, pass: string) => call<void>('rl:remoteLogin', user, pass),
  remoteForget: () => call<void>('rl:remoteForget'),
  remoteLanOnly: () => call<void>('rl:remoteLanOnly'),
  remoteSync: () => call<number>('rl:remoteSync'),
  remoteClear: () => call<void>('rl:remoteClear'),
  remoteSetSync: (on: boolean) => call<void>('rl:remoteSetSync', on),
  remotePair: (pairingId: string | null, pin: string, name?: string) => call<void>('rl:remotePair', pairingId, pin, name),
  remoteCancelPairing: (pairingId: string) => call<void>('rl:remoteCancelPairing', pairingId),
  remoteUnpair: (uuid: string) => call<void>('rl:remoteUnpair', uuid),
  remoteTakePlay: () => call<string | null>('rl:remoteTakePlay'),

  githubStatus: () => call<GithubStatus>('rl:githubStatus'),
  githubLogin: () => call<void>('rl:githubLogin'),
  setToken: (token: string | null) => call<GithubStatus>('rl:setToken', token),

  discover: (q: string, scope: 'consoles' | 'all' = 'consoles', only?: string) => call<DiscoverResult>('rl:discover', q, scope, only ?? ''),
  /** Todas, en una lista: lo justo de cada una para pintarla y añadirla (Descubrir en big picture). */
  discoverAll: () => call<DiscoverEntry[]>('rl:discoverAll'),
  previewAdd: (url: string) => call<AddPreview>('rl:previewAdd', url),
  addEntry: (entry: CatalogEntry) => call<void>('rl:addEntry', entry),
  removeEntry: (id: string) => call<void>('rl:removeEntry', id),
  /** «Completados»: el día que lo terminaste («2026-12-03»), o null para quitarlo. */
  setCompleted: (id: string, at: string | null) => call<void>('rl:setCompleted', id, at),

  saveSettings: (patch: SettingsPatch) => call<void>('rl:saveSettings', patch),
  setOpenAtLogin: (on: boolean) => call<void>('rl:setOpenAtLogin', on),
  /** Linux: vuelve a buscar los Proton instalados. */
  rescanProton: () => call<PlatformInfo>('rl:platform'),
  /** Acceso directo de un juego (escritorio o menú Inicio): abre el launcher y el juego. */
  createShortcut: (id: string, where: ShortcutPlace) => call<ShortcutResult>('rl:createShortcut', id, where),
  /** El juego que pidió un acceso directo, una sola vez. */
  takeLaunch: () => call<string | null>('rl:takeLaunch'),
  gameSettings: (id: string) => call<GameSettingRow[]>('rl:gameSettings', id),
  setGameSetting: (id: string, settingId: string, choice: number) => call<void>('rl:setGameSetting', id, settingId, choice),

  /* big picture */
  bigPicture: (on: boolean) => call<{ fullscreen: boolean }>('rl:bigPicture', on),
  fullScreen: (on: boolean) => call<boolean>('rl:fullScreen', on),
  fsPlaces: () => call<FsPlace[]>('rl:fsPlaces'),
  fsList: (dir: string) => call<FsListing>('rl:fsList', dir),
  quit: () => call<void>('rl:quit')
}

/** Lo que se cambia de los ajustes: en `bigPicture`, solo lo que se nombra (el resto se queda). */
export type SettingsPatch = Partial<Omit<Settings, 'bigPicture'>> & { bigPicture?: Partial<BigPictureSettings> }
