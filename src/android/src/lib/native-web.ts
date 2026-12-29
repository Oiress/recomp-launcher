// Imitación del plugin nativo para probar la interfaz en el navegador (npm run android:dev).
// No descarga ni instala nada: simula el avance y guarda en localStorage qué «está instalado».
import { WebPlugin } from '@capacitor/core'
import type { SaveKind } from '@shared/savesync'
import type {
  ApkInfo,
  DeviceInfo,
  DownloadOptions,
  Gamepad,
  InstallStatus,
  PackageState,
  PairingStep,
  PrivilegedState,
  RecompNativePlugin,
  SaveRestoreTarget,
  SaveScanFile
} from './native'

const KEY = 'rl-mock-packages'
const SECRETS = 'rl-mock-secrets'
/** El almacenamiento compartido imitado: ruta dentro de él → contenido (texto). */
const STORAGE = 'rl-mock-storage'
const BACKUPS = 'rl-mock-backups'

async function sha256(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * El acceso a Android/data imitado: rl-mock-privileged en localStorage vale «» (nada), «paired» o «running»,
 * y rl-mock-wireless, «1» si la depuración inalámbrica «está encendida».
 */
const PRIV = 'rl-mock-privileged'
const privRunning = (): boolean => localStorage.getItem(PRIV) === 'running'
const storageOk = (): boolean => localStorage.getItem('rl-mock-storage-ok') === '1'
const coded = (message: string, code: string): Error => Object.assign(new Error(message), { code })

/** Ruta dentro del almacenamiento imitado de «{storage}/…» o de «{data}/…» (con el paquete). */
function storagePath(spec: string, pkg?: string): string {
  let rel: string
  if (spec.startsWith('{storage}/')) {
    rel = spec.slice('{storage}/'.length).replace(/\/+$/, '')
    if (/^android\/(data|obb)(\/|$)/i.test(rel)) throw new Error('Las carpetas privadas de otras apps no se tocan.')
  } else if (spec === '{data}' || spec.startsWith('{data}/')) {
    if (!pkg) throw new Error('Falta el paquete del juego.')
    const inner = spec.slice('{data}'.length).replace(/^\/+|\/+$/g, '')
    rel = `Android/data/${pkg}/files${inner ? `/${inner}` : ''}`
  } else {
    throw new Error('Solo se copian partidas del almacenamiento compartido.')
  }
  if (!rel || rel.split('/').some((p) => p === '..' || p === '.' || !p)) throw new Error('Ruta de partidas no válida.')
  return rel
}

/** Como withSaves del plugin: {data} solo con el servicio; {storage} con el permiso o, si no, con el servicio. */
function access(spec: string): void {
  if (spec.startsWith('{data}')) {
    if (!privRunning()) throw coded('Para las partidas de Android/data hace falta el acceso con la depuración inalámbrica.', 'NO_PRIVILEGED')
  } else if (!storageOk() && !privRunning()) {
    throw coded('Falta el permiso de acceso a los archivos.', 'NO_STORAGE')
  }
}

/** Una copia imitada: un JSON con meta.json y los ficheros, en vez de un zip. */
interface MockZip {
  meta: string
  files: Record<string, string>
}

const inCache = (rel: string): boolean => rel.split('/').slice(0, -1).some((p) => p.toLowerCase() === 'cache')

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
      // Con rl-mock-tv a «1», una tele con Android TV: sin mando imitado, se maneja con su mando a distancia.
      tv: localStorage.getItem('rl-mock-tv') === '1',
      ramBytes: 8 * 1024 ** 3,
      glEs: '3.2',
      vulkan: '1.3',
      packageName: 'io.github.oiress.recomplauncher',
      appVersion: __APP_VERSION__,
      appVersionCode: 0,
      canInstall: this.canInstall,
      storage: localStorage.getItem('rl-mock-storage-ok') === '1',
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

  /* ------------------------- partidas (imitación) ------------------------- */

  private zips = new Map<string, string>()

  async storageAccess(): Promise<{ granted: boolean; allFiles: boolean }> {
    return { granted: localStorage.getItem('rl-mock-storage-ok') === '1', allFiles: true }
  }

  async requestStorageAccess(): Promise<{ granted: boolean }> {
    const ok = window.confirm('[Imitación] ¿Dar «Acceso a todos los archivos» al launcher?')
    localStorage.setItem('rl-mock-storage-ok', ok ? '1' : '0')
    return { granted: ok }
  }

  async saveScan(o: { path: string; kind: SaveKind | 'auto' | 'match'; pkg?: string; pattern?: string }): Promise<{ exists: boolean; kind?: 'dir' | 'file' | 'glob' | 'match' | 'none'; files: SaveScanFile[] }> {
    access(o.path)
    const base = storagePath(o.path, o.pkg)
    const all = load<string>(STORAGE)
    let kind = o.kind
    if (kind === 'auto') kind = base in all ? 'file' : Object.keys(all).some((k) => k.startsWith(base + '/')) ? 'dir' : ('none' as 'dir')
    const found = kind as string
    const re = o.pattern ? new RegExp(o.pattern, 'i') : null
    const out: SaveScanFile[] = []
    let exists = false
    for (const [k, text] of Object.entries(all)) {
      let rel: string | null = null
      if (found === 'file' && k === base) rel = base.slice(base.lastIndexOf('/') + 1)
      if (found !== 'file' && found !== 'none' && k.startsWith(base + '/')) {
        exists = true
        const r = k.slice(base.length + 1)
        if ((found === 'glob' && r.includes('/')) || inCache(r)) continue
        if (found === 'match' && !re?.test(r.split('/')[0])) continue
        rel = r
      }
      if (rel === null) continue
      exists = true
      out.push({ rel, path: `/storage/emulated/0/${k}`, size: new TextEncoder().encode(text).length, mtime: Date.now(), sha256: await sha256(text) })
    }
    return { exists, kind: found as 'dir', files: out }
  }

  async saveZip(o: { name: string; meta: string; files: { path: string; zip: string }[]; dest: 'cache' | 'backup'; game?: string }): Promise<{ path: string; size: number }> {
    const all = load<string>(STORAGE)
    const z: MockZip = { meta: o.meta, files: {} }
    for (const f of o.files) z.files[f.zip] = all[f.path.replace('/storage/emulated/0/', '')] ?? ''
    const text = JSON.stringify(z)
    const path = o.dest === 'backup' ? `/imitacion/backups/${o.game}/${o.name}` : `/imitacion/saves/${o.name}`
    this.zips.set(path, text)
    if (o.dest === 'backup') {
      const b = load<{ text: string; mtime: number }>(BACKUPS)
      b[path] = { text, mtime: Date.now() }
      localStorage.setItem(BACKUPS, JSON.stringify(b))
    }
    return { path, size: text.length }
  }

  private zipText(path: string): string {
    const t = this.zips.get(path) ?? load<{ text: string }>(BACKUPS)[path]?.text
    if (!t) throw new Error('No encuentro esa copia.')
    return t
  }

  async saveReadMeta({ zip }: { zip: string }): Promise<{ meta: string }> {
    return { meta: (JSON.parse(this.zipText(zip)) as MockZip).meta }
  }

  async saveRestore({ zip, targets }: { zip: string; targets: SaveRestoreTarget[] }): Promise<{ files: number }> {
    for (const t of targets) access(t.path)
    const z = JSON.parse(this.zipText(zip)) as MockZip
    const all = load<string>(STORAGE)
    // Como en el móvil: una entrada que la copia trae vacía no se vacía.
    const filled = new Set(Object.keys(z.files).map((n) => Number(/^e(\d+)\//.exec(n)?.[1] ?? -1)))
    for (const t of targets) {
      if (!filled.has(t.index)) continue
      const base = storagePath(t.path, t.pkg)
      const re = t.pattern ? new RegExp(t.pattern, 'i') : null
      const ex = (t.exclude ?? []).map((x) => new RegExp(x, 'i'))
      for (const k of Object.keys(all)) {
        if (!k.startsWith(base + '/')) continue
        const r = k.slice(base.length + 1)
        if (ex.some((x) => x.test(r))) continue
        if (t.kind === 'dir' && !inCache(r)) delete all[k]
        if (t.kind === 'glob' && !r.includes('/') && re?.test(r)) delete all[k]
        if (t.kind === 'match' && re?.test(r.split('/')[0])) delete all[k]
      }
    }
    let n = 0
    for (const [name, text] of Object.entries(z.files)) {
      const m = /^e(\d+)\/(.+)$/.exec(name)
      const t = m && targets.find((x) => x.index === Number(m[1]))
      if (!m || !t || m[2].split('/').includes('..')) continue
      if (t.kind === 'match' && !(t.pattern && new RegExp(t.pattern, 'i').test(m[2].split('/')[0]))) continue
      if (t.kind !== 'file' && t.exclude?.some((x) => new RegExp(x, 'i').test(m[2]))) continue
      const base = storagePath(t.path, t.pkg)
      all[t.kind === 'file' ? base : `${base}/${m[2]}`] = text
      n++
    }
    localStorage.setItem(STORAGE, JSON.stringify(all))
    return { files: n }
  }

  /* -------------- el acceso a Android/data (imitación) -------------- */

  async privilegedState(): Promise<PrivilegedState> {
    const v = localStorage.getItem(PRIV) ?? ''
    return {
      needed: true,
      supported: true,
      paired: v === 'paired' || v === 'running',
      running: v === 'running',
      developer: true,
      wireless: localStorage.getItem('rl-mock-wireless') === '1',
      notifications: true
    }
  }

  async privilegedPair(): Promise<{ started: boolean }> {
    const step = (state: PairingStep, message?: string) => this.notifyListeners('privileged', { state, message })
    step('searching')
    setTimeout(() => {
      step('found')
      const code = window.prompt('[Imitación] El aviso de Android: escribe el código de vinculación (6 cifras)')
      if (!code) return step('cancelled')
      if (!/^\d{6}$/.test(code.trim())) return step('retry', 'El código no es correcto. Vuelve a escribirlo.')
      localStorage.setItem(PRIV, 'running')
      localStorage.setItem('rl-mock-wireless', '1')
      step('paired')
      step('ready')
    }, 300)
    return { started: true }
  }

  async privilegedStart(): Promise<{ running: boolean }> {
    const v = localStorage.getItem(PRIV) ?? ''
    if (!v) throw coded('Primero hay que emparejar el launcher con la depuración inalámbrica.', 'NOT_PAIRED')
    if (localStorage.getItem('rl-mock-wireless') !== '1') throw coded('Activa la depuración inalámbrica en las opciones de desarrollador.', 'WIRELESS_OFF')
    localStorage.setItem(PRIV, 'running')
    return { running: true }
  }

  async privilegedStop(): Promise<{ running: boolean }> {
    if (privRunning()) localStorage.setItem(PRIV, 'paired')
    return { running: false }
  }

  async privilegedForget(): Promise<void> {
    localStorage.removeItem(PRIV)
  }

  async openDeveloperSettings(): Promise<{ opened: 'developer' | 'device-info' }> {
    const on = window.confirm('[Imitación] Opciones de desarrollador. ¿Encender la depuración inalámbrica?')
    localStorage.setItem('rl-mock-wireless', on ? '1' : '0')
    return { opened: 'developer' }
  }

  async openNotificationSettings(): Promise<void> {
    window.alert('[Imitación] Los ajustes de avisos del launcher.')
  }

  async saveBackups({ game }: { game: string }): Promise<{ files: { path: string; name: string; size: number; mtime: number }[] }> {
    const b = load<{ text: string; mtime: number }>(BACKUPS)
    const prefix = `/imitacion/backups/${game}/`
    return {
      files: Object.entries(b)
        .filter(([p]) => p.startsWith(prefix))
        .map(([p, v]) => ({ path: p, name: p.slice(prefix.length), size: v.text.length, mtime: v.mtime }))
    }
  }

  async githubUpload({ url, token, path }: { url: string; token: string; path: string }): Promise<{ status: number; body: string }> {
    const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/zip' }, body: this.zipText(path) })
    return { status: res.status, body: await res.text() }
  }

  async githubDownload({ url, token, name }: { url: string; token: string; name: string }): Promise<{ path: string; size: number }> {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/octet-stream' } })
    if (res.status !== 200) throw Object.assign(new Error(`GitHub ha contestado ${res.status}.`), { code: `HTTP_${res.status}` })
    const text = await res.text()
    const path = `/imitacion/cloud/${name}`
    this.zips.set(path, text)
    return { path, size: text.length }
  }

  /* ---------------------------- mandos (imitación) ---------------------------- */

  private padsWatched = false

  async gamepads(): Promise<{ pads: Gamepad[] }> {
    if (!this.padsWatched) {
      this.padsWatched = true
      // Para las pruebas: rl-mock-pads en localStorage con la lista, y luego window.dispatchEvent(new Event('rl-mock-pads')).
      window.addEventListener('rl-mock-pads', () => void this.gamepads().then((r) => this.notifyListeners('gamepads', r)))
    }
    try {
      return { pads: JSON.parse(localStorage.getItem('rl-mock-pads') ?? '[]') as Gamepad[] }
    } catch {
      return { pads: [] }
    }
  }
}
