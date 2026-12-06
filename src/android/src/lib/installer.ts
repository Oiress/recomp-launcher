// Instalar o actualizar un juego: elegir el APK de la release, descargarlo, comprobarlo (paquete, firma,
// versión de Android y procesador) e instalarlo con el diálogo de Android. El jugador decide siempre:
// el permiso de instalar, cada instalación y, si cambia la firma, si sigue o no.
import type { AndroidEntry } from '@shared/android'
import { androidVersion } from '@shared/android'
import { bytes } from '@renderer/lib/format'
import { pickRelease, type Pick } from './apkpick'
import { getState, patchLibrary, setJob, setState, toast } from './app'
import { loadReleases, refreshDevice, refreshPackages } from './actions'
import { errorCode, errorText, RecompNative, type ApkInfo, type DownloadProgress } from './native'
import { SELF } from './self'

interface Ctx {
  entry: AndroidEntry
  pick?: Pick
  path?: string
  info?: ApkInfo
  /** El jugador ha aceptado una firma distinta de la del catálogo. */
  trusted?: boolean
}

const running = new Map<string, Ctx>()

let listening = false
function listenProgress(): void {
  if (listening) return
  listening = true
  void RecompNative.addListener('downloadProgress', (p: DownloadProgress) => {
    const job = getState().jobs[p.id]
    if (!job || job.phase !== 'download') return
    setJob(p.id, { done: p.done, total: p.total > 0 ? p.total : job.total, paused: p.status === 'paused' })
  })
}

class Stop extends Error {}

function fail(id: string, message: string): never {
  setJob(id, { phase: 'error', message, needs: undefined })
  throw new Stop(message)
}

function needs(id: string, kind: 'permission' | 'uninstall' | 'trust', message: string): never {
  setJob(id, { phase: 'needs', needs: kind, message })
  throw new Stop(message)
}

async function cleanup(ctx: Ctx): Promise<void> {
  if (ctx.path) await RecompNative.deleteFile({ path: ctx.path }).catch(() => {})
  ctx.path = undefined
}

/** Empieza (o retoma) la instalación de un juego. */
export async function install(entry: AndroidEntry): Promise<void> {
  const id = entry.id
  const prev = running.get(id)
  const job = getState().jobs[id]
  if (prev && job && !['error', 'cancelled', 'done', 'needs'].includes(job.phase)) return
  const ctx: Ctx = prev && job?.phase === 'needs' ? prev : { entry }
  running.set(id, ctx)
  listenProgress()
  try {
    if (!ctx.path) await fetchApk(ctx)
    await verify(ctx)
    await doInstall(ctx)
  } catch (e) {
    if (!(e instanceof Stop)) setJob(id, { phase: 'error', message: errorText(e), needs: undefined })
  }
}

async function fetchApk(ctx: Ctx): Promise<void> {
  const { entry } = ctx
  const id = entry.id
  setJob(id, { phase: 'release', message: 'Buscando la última versión…', done: undefined, total: undefined, needs: undefined })
  const device = getState().device
  if (!device) fail(id, 'No he podido leer los datos del móvil.')
  await loadReleases(entry, true)
  const rs = getState().releases[entry.repo]
  if (!rs?.list) fail(id, rs?.error ?? 'No he podido ver las versiones publicadas.')
  const pick = pickRelease(rs.list, entry, device.abis, getState().settings.prerelease)
  if (!pick) fail(id, 'Ninguna versión publicada trae un APK para tu móvil.')
  ctx.pick = pick
  // Sitio: el zip y el APK de dentro conviven un momento.
  const need = pick.asset.size * (pick.zip ? 2.1 : 1.1)
  await refreshDevice()
  const free = getState().device?.freeBytes ?? -1
  if (free >= 0 && free < need) fail(id, `Hace falta ${bytes(need)} libre y solo queda ${bytes(free)}.`)
  setJob(id, { phase: 'download', tag: pick.release.tag, done: 0, total: pick.asset.size, message: undefined })
  const safeTag = pick.release.tag.replace(/[^\w.-]+/g, '_')
  const { path } = await RecompNative.download({
    id,
    url: pick.asset.url,
    fileName: `${id}-${safeTag}${pick.zip ? '.zip' : '.apk'}`,
    title: `${entry.name} ${pick.release.tag}`,
    package: entry.package,
    sha256: pick.asset.sha256
  }).catch((e) => {
    if (errorCode(e) === 'CANCELLED') {
      // La ha parado el jugador (cancel ya ha quitado la tarea) o desde la notificación de Android.
      running.delete(id)
      if (getState().jobs[id]) setJob(id, null)
      throw new Stop('cancelada')
    }
    fail(id, errorText(e))
  })
  // Lo descargado tiene que ser, byte a byte, el fichero que publica GitHub (su SHA-256 viene en la
  // release). Si no lo publica (releases anteriores a 2025), quedan las comprobaciones del APK.
  const expected = pick.asset.sha256
  if (expected) {
    setJob(id, { phase: 'verify', message: 'Comprobando la descarga…' })
    const got = await RecompNative.fileSha256({ path }).then(
      (r) => r.sha256,
      () => ''
    )
    if (got !== expected) {
      await RecompNative.deleteFile({ path }).catch(() => {})
      fail(
        id,
        got
          ? 'Lo descargado no es el fichero que publica GitHub: su SHA-256 no coincide. Lo he borrado sin instalarlo; vuelve a probar.'
          : 'No he podido comprobar lo descargado. Lo he borrado sin instalarlo; vuelve a probar.'
      )
    }
  }
  if (pick.zip) {
    setJob(id, { phase: 'extract', message: 'Sacando el APK del zip…' })
    try {
      const out = await RecompNative.extractApk({ zip: path, pattern: entry.apkInZip })
      ctx.path = out.path
    } finally {
      await RecompNative.deleteFile({ path }).catch(() => {})
    }
  } else ctx.path = path
}

async function verify(ctx: Ctx): Promise<void> {
  const { entry } = ctx
  const id = entry.id
  setJob(id, { phase: 'verify', message: 'Comprobando el APK…' })
  const info = await RecompNative.apkInfo({ path: ctx.path! })
  ctx.info = info
  const s = getState()
  const device = s.device!
  if (entry.package && info.package !== entry.package) {
    await cleanup(ctx)
    fail(id, `Este APK es de otra app (${info.package}), no de ${entry.name}. No lo instalo.`)
  }
  if (info.minSdk && info.minSdk > device.sdk) {
    await cleanup(ctx)
    fail(id, `Esta versión necesita ${androidVersion(info.minSdk)} y tu móvil tiene ${androidVersion(device.sdk)}.`)
  }
  if (info.abis.length && !info.abis.some((a) => device.abis.includes(a))) {
    await cleanup(ctx)
    fail(id, `Este APK es para procesadores ${info.abis.join(', ')} y el tuyo es ${device.abis[0] ?? 'otro'}.`)
  }
  await refreshPackages()
  const installed = getState().packages[info.package]
  if (installed?.installed) {
    if (installed.signature && info.signature && installed.signature !== info.signature && entry.id === SELF.id) {
      await cleanup(ctx)
      fail(id, 'Esta versión del launcher está firmada con otra clave y no se puede poner encima. Descárgala a mano desde GitHub.')
    }
    if (installed.signature && info.signature && installed.signature !== info.signature)
      needs(
        id,
        'uninstall',
        `La versión que tienes está firmada con otra clave y Android no deja instalar esta encima. Para ponerla hay que desinstalar antes la tuya. ${savesOnUninstall(entry)}`
      )
    if (installed.versionCode && installed.versionCode > info.versionCode) {
      await cleanup(ctx)
      fail(id, `Ya tienes una versión más nueva (${installed.versionName}) que la de esta release (${info.versionName}).`)
    }
  } else if (entry.signature && info.signature && info.signature !== entry.signature && !ctx.trusted) {
    needs(
      id,
      'trust',
      'La firma de este APK no es la que tiene apuntada el catálogo. Puede que el autor haya cambiado de clave, o que el fichero no sea suyo. Instálalo solo si te fías de la release.'
    )
  }
}

/**
 * Qué pasa con las partidas al desinstalar, según dónde las guarda el juego. Android/data, Android/media
 * y los datos privados se borran con la app; el resto del almacenamiento compartido, no.
 */
export function savesOnUninstall(entry: AndroidEntry): string {
  const saves = entry.saves ?? []
  const kept = (s: string) => s.startsWith('{storage}') && !/^\{storage\}\/Android\/(data|media|obb)\//i.test(s)
  const outside = saves.filter(kept)
  if (!saves.length) return 'Si guarda las partidas dentro de la app, se borrarán con ella: cópialas antes.'
  if (outside.length === saves.length) {
    const where = outside[0].replace(/^\{storage\}\/?/, '').split('/').slice(0, 2).join('/')
    return `Sus partidas están fuera de la app${where && !where.includes('<') ? ` (en ${where})` : ''}, así que no se pierden.`
  }
  if (!outside.length) return 'Sus partidas están dentro de la app y se borrarán con ella: cópialas antes.'
  return 'Según cómo lo tengas configurado, sus partidas pueden estar dentro de la app y borrarse con ella: cópialas antes.'
}

async function doInstall(ctx: Ctx): Promise<void> {
  const { entry } = ctx
  const id = entry.id
  setJob(id, { phase: 'install', message: 'Esperando a que confirmes en Android…', needs: undefined })
  let r
  try {
    r = await RecompNative.install({ path: ctx.path! })
  } catch (e) {
    if (errorCode(e) === 'NO_PERMISSION')
      needs(id, 'permission', 'Para instalar juegos, Android pide que le des permiso al launcher una vez: «Instalar apps desconocidas».')
    throw e
  }
  if (r.status === 'success') {
    const info = ctx.info!
    await cleanup(ctx)
    running.delete(id)
    // Los añadidos a mano aprenden aquí su paquete y su firma.
    if (entry.source === 'user' && !entry.package)
      setState((s) => ({
        user: s.user.map((u) => (u.id === id ? { ...u, package: info.package, signature: info.signature, name: u.name || info.label || u.name } : u))
      }))
    patchLibrary(id, {
      tag: ctx.pick?.release.tag,
      asset: ctx.pick?.asset.name,
      versionName: info.versionName,
      versionCode: info.versionCode,
      installedAt: Date.now(),
      entry: entry.source === 'builtin' ? undefined : { ...entry, package: entry.package ?? info.package }
    })
    await refreshPackages()
    setJob(id, null)
    toast(`${entry.name} ${info.versionName} instalado.`)
    return
  }
  const texts: Record<string, string> = {
    aborted: 'Has cancelado la instalación.',
    blocked: 'Android ha bloqueado la instalación (Play Protect o una norma del móvil).',
    conflict: 'Android no deja instalarla encima de la que tienes (otra firma u otra versión).',
    incompatible: 'Tu móvil no es compatible con esta versión.',
    invalid: 'El APK está dañado o no es válido.',
    storage: 'No queda sitio para instalarla.',
    failure: 'La instalación ha fallado.'
  }
  const msg = texts[r.status] ?? texts.failure
  if (r.status === 'aborted') {
    // El APK se queda para reintentar sin volver a descargarlo.
    setJob(id, { phase: 'needs', needs: undefined, message: msg })
    throw new Stop(msg)
  }
  await cleanup(ctx)
  fail(id, r.message && r.status === 'failure' ? `${msg} (${r.message})` : msg)
}

/** Botón «Dar permiso»: abre el ajuste de Android y sigue si se concede. */
export async function grantPermission(entry: AndroidEntry): Promise<void> {
  const { granted } = await RecompNative.openInstallPermission()
  await refreshDevice()
  if (granted) await install(entry)
  else toast('Sin ese permiso no se pueden instalar juegos desde el launcher.')
}

/** Botón «Instalar igualmente» (firma distinta de la del catálogo). */
export async function trustAndInstall(entry: AndroidEntry): Promise<void> {
  const ctx = running.get(entry.id)
  if (ctx) ctx.trusted = true
  await install(entry)
}

/** Botón «Desinstalar la que tengo»: diálogo de Android y, si se quita, sigue con la nueva. */
export async function uninstallThenInstall(entry: AndroidEntry): Promise<void> {
  const pkg = running.get(entry.id)?.info?.package ?? entry.package
  if (!pkg) return
  const { removed } = await RecompNative.uninstall({ package: pkg })
  await refreshPackages()
  if (removed) await install(entry)
}

/** Cancela o descarta: para la descarga y borra lo descargado. */
export async function cancel(entry: AndroidEntry): Promise<void> {
  const id = entry.id
  const ctx = running.get(id)
  const job = getState().jobs[id]
  if (job?.phase === 'download') await RecompNative.cancelDownload({ id }).catch(() => {})
  if (ctx) await cleanup(ctx)
  running.delete(id)
  setJob(id, null)
}

/** Se ha quedado parado esperando al jugador o con un error: quitarlo de la vista. */
export function dismiss(entry: AndroidEntry): void {
  void cancel(entry)
}
