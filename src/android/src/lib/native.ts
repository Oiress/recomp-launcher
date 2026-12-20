// Puente con el plugin nativo RecompNative (android/app/src/main/java/.../RecompNativePlugin.kt).
// En el navegador (npm run android:dev) lo sustituye una imitación (native-web.ts) para probar la interfaz.
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import type { SaveKind } from '@shared/savesync'

export interface DeviceInfo {
  /** API de Android (34 = Android 14). */
  sdk: number
  release: string
  /** ABIs que admite, la preferida primero (arm64-v8a, armeabi-v7a, x86_64…). */
  abis: string[]
  model: string
  manufacturer: string
  /** Android TV (o una consola que se presenta como tal). */
  tv: boolean
  ramBytes: number
  /** OpenGL ES, «3.2». */
  glEs: string
  /** Vulkan, «1.3», si lo tiene. */
  vulkan?: string
  /** Paquete del propio launcher (el de pruebas acaba en .debug). */
  packageName: string
  appVersion: string
  appVersionCode: number
  /** Si el usuario ya le ha dado al launcher el permiso «Instalar apps desconocidas». */
  canInstall: boolean
  /** Si puede leer y escribir las partidas de otros juegos («Acceso a todos los archivos»). */
  storage?: boolean
  freeBytes: number
}

export interface PackageState {
  installed: boolean
  versionName?: string
  versionCode?: number
  label?: string
  enabled?: boolean
  /** SHA-256 del certificado de firma, en hexadecimal y minúsculas. */
  signature?: string
  /** Última instalación o actualización (ms). */
  updated?: number
  /** Quién lo instaló (com.android.vending = Play Store). */
  installer?: string
}

export interface ApkInfo {
  package: string
  versionName: string
  versionCode: number
  minSdk?: number
  targetSdk?: number
  label?: string
  signature?: string
  abis: string[]
  size: number
}

export type InstallStatus = 'success' | 'aborted' | 'blocked' | 'conflict' | 'incompatible' | 'invalid' | 'storage' | 'failure'

export interface DownloadProgress {
  id: string
  done: number
  total: number
  status: 'running' | 'paused' | 'done'
}

export interface DownloadOptions {
  id: string
  url: string
  fileName: string
  title?: string
  headers?: Record<string, string>
  /** Solo para la imitación del navegador: qué paquete «trae» el APK. */
  package?: string
  /** Solo para la imitación del navegador: el SHA-256 que «tiene» lo descargado. */
  sha256?: string
}

export interface RecompNativePlugin {
  device(): Promise<DeviceInfo>
  packages(options: { names: string[] }): Promise<{ packages: Record<string, PackageState> }>
  icon(options: { package: string }): Promise<{ data: string }>
  launch(options: { package: string }): Promise<void>
  uninstall(options: { package: string }): Promise<{ removed: boolean }>
  openAppSettings(options: { package?: string }): Promise<void>
  openUrl(options: { url: string }): Promise<void>
  download(options: DownloadOptions): Promise<{ path: string; size: number }>
  cancelDownload(options: { id: string }): Promise<void>
  extractApk(options: { zip: string; pattern?: string }): Promise<{ path: string; entry: string }>
  apkInfo(options: { path: string }): Promise<ApkInfo>
  /** SHA-256 de un fichero de la app, en hexadecimal y minúsculas. */
  fileSha256(options: { path: string }): Promise<{ sha256: string }>
  install(options: { path: string }): Promise<{ status: InstallStatus; message?: string; package?: string }>
  openInstallPermission(): Promise<{ granted: boolean }>
  deleteFile(options: { path: string }): Promise<{ deleted: boolean }>
  clearDownloads(): Promise<{ freed: number }>
  secretGet(options: { name: string }): Promise<{ value?: string }>
  secretSet(options: { name: string; value: string }): Promise<void>
  addListener(eventName: 'downloadProgress', listener: (event: DownloadProgress) => void): Promise<PluginListenerHandle>

  /* Partidas de otros juegos (rutas «{storage}/…» y «{data}/…» del catálogo). */
  storageAccess(): Promise<{ granted: boolean; allFiles: boolean }>
  /** Abre «Acceso a todos los archivos» en los ajustes de Android (o su diálogo, hasta Android 10). */
  requestStorageAccess(): Promise<{ granted: boolean }>
  /**
   * Los ficheros de una entrada. `pkg`: el paquete del juego, para «{data}». `auto` devuelve en `kind` lo
   * que hay; `match` lleva el patrón del nombre en `pattern` (ficheros y carpetas que casan).
   */
  saveScan(options: { path: string; kind: SaveKind | 'auto' | 'match'; pkg?: string; pattern?: string }): Promise<{ exists: boolean; kind?: 'dir' | 'file' | 'glob' | 'match' | 'none'; files: SaveScanFile[] }>
  saveZip(options: { name: string; meta: string; files: { path: string; zip: string }[]; dest: 'cache' | 'backup'; game?: string }): Promise<{ path: string; size: number }>
  saveReadMeta(options: { zip: string }): Promise<{ meta: string }>
  saveRestore(options: { zip: string; targets: SaveRestoreTarget[] }): Promise<{ files: number }>
  saveBackups(options: { game: string }): Promise<{ files: { path: string; name: string; size: number; mtime: number }[] }>
  githubUpload(options: { url: string; token: string; path: string }): Promise<{ status: number; body: string }>
  githubDownload(options: { url: string; token: string; name: string }): Promise<{ path: string; size: number }>

  /* Partidas de Android/data: la depuración inalámbrica y el servicio de partidas (AdbAccess). */
  privilegedState(): Promise<PrivilegedState>
  /** Empieza a emparejar: un aviso donde el usuario escribe el código de «Vincular con código». */
  privilegedPair(): Promise<{ started: boolean }>
  privilegedStart(): Promise<{ running: boolean }>
  privilegedStop(): Promise<{ running: boolean }>
  privilegedForget(): Promise<void>
  openDeveloperSettings(): Promise<{ opened: 'developer' | 'device-info' }>
  openNotificationSettings(): Promise<void>
  addListener(eventName: 'privileged', listener: (event: { state: PairingStep; message?: string }) => void): Promise<PluginListenerHandle>

  /* Mandos. */
  gamepads(): Promise<{ pads: Gamepad[] }>
  addListener(eventName: 'gamepads', listener: (event: { pads: Gamepad[] }) => void): Promise<PluginListenerHandle>
}

/** Un fichero de partidas: su ruta dentro de la entrada (con «/»), dónde está, tamaño, fecha y SHA-256. */
export interface SaveScanFile {
  rel: string
  path: string
  size: number
  mtime: number
  sha256: string
}

export interface SaveRestoreTarget {
  index: number
  path: string
  kind: SaveKind | 'match'
  /** Para «{data}/…»: el paquete del juego. */
  pkg?: string
  /** Para `glob` y `match`: la expresión regular del patrón (sin distinguir mayúsculas). */
  pattern?: string
  exclude?: string[]
}

/** Lo que va pasando al emparejar (el aviso de PairingService). */
export type PairingStep = 'searching' | 'found' | 'pairing' | 'retry' | 'paired' | 'ready' | 'timeout' | 'cancelled'

/** El acceso a Android/data (ver AdbAccess.kt). */
export interface PrivilegedState {
  /** Android 11 en adelante: sin él, otras apps no entran en Android/data. */
  needed: boolean
  /** Si este Android deja emparejar con la depuración inalámbrica. */
  supported: boolean
  paired: boolean
  /** El servicio de partidas está en marcha (hasta que el móvil se reinicie o se actualice la app). */
  running: boolean
  /** Opciones de desarrollador y depuración inalámbrica, encendidas. */
  developer: boolean
  wireless: boolean
  /** Los avisos del launcher: hacen falta para escribir el código. */
  notifications: boolean
  /** Lo último que pasó al emparejar, si se intentó desde que se abrió la app. */
  pairing?: PairingStep
  message?: string
}

/** Un mando conectado (también el que lleva puesto una consola Android). */
export interface Gamepad {
  id: number
  name: string
  vendor: number
  product: number
}

export const isNative = Capacitor.isNativePlatform()

export const RecompNative = registerPlugin<RecompNativePlugin>('RecompNative', {
  web: () => import('./native-web').then((m) => new m.RecompNativeWeb())
})

/** Código de error de una llamada rechazada por el plugin (NO_PERMISSION, CANCELLED…). */
export function errorCode(e: unknown): string | undefined {
  return typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : undefined
}

export function errorText(e: unknown): string {
  if (e instanceof Error) return e.message
  if (typeof e === 'object' && e && 'message' in e) return String((e as { message: unknown }).message)
  return String(e)
}

/** Abre un enlace https en el navegador del móvil. */
export function openUrl(url: string): void {
  if (!/^https:\/\//i.test(url)) return
  void RecompNative.openUrl({ url }).catch(() => window.open(url, '_blank', 'noopener'))
}
