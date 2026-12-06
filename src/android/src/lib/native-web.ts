// Imitación del plugin nativo para probar la interfaz en el navegador (npm run android:dev).
// No descarga ni instala nada: simula el avance y guarda en localStorage qué «está instalado».
import { WebPlugin } from '@capacitor/core'
import type { ApkInfo, DeviceInfo, DownloadOptions, InstallStatus, PackageState, RecompNativePlugin } from './native'

const KEY = 'rl-mock-packages'
const SECRETS = 'rl-mock-secrets'

function load<T>(key: string): Record<string, T> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, T>
  } catch {
    return {}
  }
}

export class RecompNativeWeb extends WebPlugin implements RecompNativePlugin {
  private files = new Map<string, { package?: string; size: number; sha256?: string }>()
  private cancels = new Map<string, () => void>()
  private canInstall = localStorage.getItem('rl-mock-can-install') === '1'

  async device(): Promise<DeviceInfo> {
    return {
      sdk: 34,
      release: '14',
      abis: ['arm64-v8a', 'armeabi-v7a', 'armeabi'],
      model: 'Navegador',
      manufacturer: 'Prueba',
      tv: false,
      ramBytes: 8 * 1024 ** 3,
      glEs: '3.2',
      vulkan: '1.3',
      packageName: 'io.github.oiress.recomplauncher',
      appVersion: __APP_VERSION__,
      appVersionCode: 0,
      canInstall: this.canInstall,
      freeBytes: 24 * 1024 ** 3
    }
  }

  async packages({ names }: { names: string[] }): Promise<{ packages: Record<string, PackageState> }> {
    const all = load<PackageState>(KEY)
    const out: Record<string, PackageState> = {}
    for (const n of names) out[n] = all[n] ?? { installed: false }
    return { packages: out }
  }

  async icon(): Promise<{ data: string }> {
    throw Object.assign(new Error('No tiene icono.'), { code: 'NO_ICON' })
  }

  async launch({ package: name }: { package: string }): Promise<void> {
    console.info('[imitación] abrir', name)
  }

  async uninstall({ package: name }: { package: string }): Promise<{ removed: boolean }> {
    if (!window.confirm(`[Imitación] ¿Desinstalar ${name}?`)) return { removed: false }
    const all = load<PackageState>(KEY)
    delete all[name]
    localStorage.setItem(KEY, JSON.stringify(all))
    return { removed: true }
  }

  async openAppSettings(): Promise<void> {}

  async openUrl({ url }: { url: string }): Promise<void> {
    window.open(url, '_blank', 'noopener')
  }

  async download(o: DownloadOptions): Promise<{ path: string; size: number }> {
    const total = 48 * 1024 ** 2
    const path = `/imitacion/${o.fileName}`
    return new Promise((resolve, reject) => {
      let done = 0
      const t = window.setInterval(() => {
        done = Math.min(total, done + total / 25)
        const finished = done >= total
        this.notifyListeners('downloadProgress', { id: o.id, done, total, status: finished ? 'done' : 'running' })
        if (finished) {
          window.clearInterval(t)
          this.cancels.delete(o.id)
          // Con rl-mock-bad-sha256 en localStorage, la descarga «llega» estropeada.
          const bad = localStorage.getItem('rl-mock-bad-sha256') === '1'
          this.files.set(path, { package: o.package, size: total, sha256: bad ? '0'.repeat(64) : o.sha256 })
          resolve({ path, size: total })
        }
      }, 120)
      // cancelDownload rechaza con CANCELLED, como el nativo
      this.cancels.set(o.id, () => {
        window.clearInterval(t)
        reject(Object.assign(new Error('Descarga cancelada.'), { code: 'CANCELLED' }))
      })
    })
  }

  async cancelDownload({ id }: { id: string }): Promise<void> {
    this.cancels.get(id)?.()
    this.cancels.delete(id)
  }

  async extractApk({ zip }: { zip: string }): Promise<{ path: string; entry: string }> {
    const path = zip.replace(/\.zip$/i, '.apk')
    this.files.set(path, this.files.get(zip) ?? { size: 1 })
    return { path, entry: 'app.apk' }
  }

  async fileSha256({ path }: { path: string }): Promise<{ sha256: string }> {
    return { sha256: this.files.get(path)?.sha256 ?? 'f'.repeat(64) }
  }

  async apkInfo({ path }: { path: string }): Promise<ApkInfo> {
    const f = this.files.get(path)
    return {
      package: f?.package ?? 'com.example.imitacion',
      versionName: '1.0',
      versionCode: 1,
      minSdk: 26,
      targetSdk: 34,
      label: 'Imitación',
      abis: ['arm64-v8a'],
      size: f?.size ?? 0
    }
  }

  async install({ path }: { path: string }): Promise<{ status: InstallStatus; package?: string }> {
    if (!this.canInstall) throw Object.assign(new Error('Falta el permiso para instalar apps.'), { code: 'NO_PERMISSION' })
    const f = this.files.get(path)
    if (!window.confirm(`[Imitación] ¿Instalar ${f?.package ?? path}?`)) return { status: 'aborted' }
    if (f?.package) {
      const all = load<PackageState>(KEY)
      all[f.package] = { installed: true, versionName: '1.0', versionCode: 1, label: f.package, updated: Date.now() }
      localStorage.setItem(KEY, JSON.stringify(all))
    }
    return { status: 'success', package: f?.package }
  }

  async openInstallPermission(): Promise<{ granted: boolean }> {
    this.canInstall = window.confirm('[Imitación] ¿Permitir que el launcher instale apps?')
    localStorage.setItem('rl-mock-can-install', this.canInstall ? '1' : '0')
    return { granted: this.canInstall }
  }

  async deleteFile({ path }: { path: string }): Promise<{ deleted: boolean }> {
    return { deleted: this.files.delete(path) }
  }

  async clearDownloads(): Promise<{ freed: number }> {
    let freed = 0
    for (const f of this.files.values()) freed += f.size
    this.files.clear()
    return { freed }
  }

  async secretGet({ name }: { name: string }): Promise<{ value?: string }> {
    return { value: load<string>(SECRETS)[name] }
  }

  async secretSet({ name, value }: { name: string; value: string }): Promise<void> {
    const all = load<string>(SECRETS)
    if (value) all[name] = value
    else delete all[name]
    localStorage.setItem(SECRETS, JSON.stringify(all))
  }
}
