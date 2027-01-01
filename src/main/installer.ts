import { chmod, copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, join, resolve, sep } from 'node:path'
import { forgeName } from '@shared/forge'
import { getEntry } from './catalog'
import { extractArchive, markExecutables, moveOver, unwrapInnerTar, unwrapRoot } from './archive'
import { isSetupExe } from './assetpick'
import { expectedSha256 } from './checksums'
import { downloadFile, fetchSmall } from './download'
import { abortControllerFor, busy, endTask, setTask, stateChanged, toast } from './events'
import { installerMessage, isInstaller, releaseExeKind } from './exekind'
import { USER_AGENT } from './github'
import { ensureGameClosed, isRunning, prepareAfterUpdate } from './launcher'
import { findExecutables, gameCtx, gameManifest, prepareDone } from './manifest'
import { noteAchievements } from './mods'
import { paths } from './paths'
import { isLinux, variantOf } from './platform'
import type { Variant } from './platformcore'
import { latestRelease, releaseByTag, releaseList } from './releases'
import { createSnapshot } from './saves'
import { store } from './store'
import { compareReleases, errorMessage, exists, isDir, readJson, rmrf } from './util'

/** Marca que deja el launcher en cada carpeta que instala él mismo. */
const MARKER = '.recomp-launcher.json'

interface Marker {
  id: string
  tag?: string
  version?: string
  asset?: string
  /** En Linux: la versión para Linux o la de Windows (con Proton). */
  variant?: Variant
  installedAt?: string
  files?: string[]
}

function formatBytes(n: number): string {
  if (n > 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`
  if (n > 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${Math.round(n / 1024)} KB`
}

/** Por qué no hay nada que instalar de una release. */
function noAssetMessage(tag: string, want?: Variant): string {
  if (!isLinux) return `La release ${tag} no trae un fichero para Windows.`
  if (want === 'native') return `La release ${tag} no trae la versión para Linux, que es la que tienes instalada.`
  if (want === 'proton') return `La release ${tag} no trae la versión de Windows, que es la que tienes instalada (con Proton).`
  return `La release ${tag} no trae un fichero para Linux ni para Windows.`
}

/** Instala o actualiza a la última release con fichero para este equipo. */
export function installLatest(id: string): Promise<void> {
  return installRelease(id)
}

/**
 * Instala una release concreta (por su etiqueta) o, sin etiqueta, la última.
 * Se instala encima de lo que hay: partidas, ajustes y mods se quedan donde están.
 */
export async function installRelease(id: string, tag?: string): Promise<void> {
  if (busy(id)) throw new Error('Ya hay una tarea en curso para este juego.')
  const existing = store.game(id)
  await ensureGameClosed(id, !existing ? 'instalarlo' : tag ? 'cambiar de versión' : 'actualizarlo')
  const entry = await getEntry(id)
  // Lo instalado sigue siendo lo que era (en Linux, la versión para Linux o la de Windows con Proton).
  const want = existing?.installDir ? variantOf(existing) : undefined
  const release = tag ? await releaseByTag(entry, tag, want) : await latestRelease(entry, true, want)
  if (!release) throw new Error(tag ? `No encuentro la versión ${tag} en ${forgeName(entry)}.` : 'Este proyecto no tiene releases publicadas.')
  if (!release.asset) throw new Error(noAssetMessage(release.tag, want))
  const asset = release.asset
  const variant = release.variant
  // Un «setup.exe» puede ser un programa que se usa tal cual (el de ssrecomp compila el juego con tu copia
  // y lo abre) o un instalador, que aquí no sirve: se mira antes de descargarlo.
  if (isSetupExe(asset.name)) {
    const kind = await releaseExeKind(asset.url, asset.size, { 'User-Agent': USER_AGENT })
    if (isInstaller(kind)) throw new Error(installerMessage(release.version, asset.name, kind))
  }

  const isUpdate = !!existing?.installDir
  const older =
    isUpdate &&
    !!existing.version &&
    compareReleases(
      { tag: release.tag, version: release.version, date: release.publishedAt },
      { tag: existing.tag, version: existing.version, date: existing.releasedAt ?? existing.installedAt }
    ) < 0
  const installDir = existing?.installDir || join(store.settings.libraryDir, id)
  const kind = isUpdate ? 'update' : 'install'
  const ctrl = abortControllerFor(id)
  const dl = join(paths.downloads(), `${id}-${release.tag}-${asset.name}`.replace(/[<>:"/\\|?*]+/g, '_'))
  const staging = join(installDir, '.recomp-launcher-staging')
  let updated = false

  try {
    // El SHA-256 que debe tener: el de GitHub o el SHA256SUMS de la release. Si el catálogo fija la clave del
    // proyecto, solo vale su SHA256SUMS firmado, y sin él no se instala (antes de tocar nada).
    const expected = await expectedSha256({
      file: asset.name,
      digest: asset.digest,
      sums: release.sums,
      key: entry.sumsKey,
      site: forgeName(entry),
      get: (url) => fetchSmall(url, ctrl.signal)
    })
    if (isUpdate) {
      setTask({ gameId: id, kind, label: 'Copia de seguridad antes de cambiar de versión', progress: null }, true)
      await createSnapshot(id, older ? 'antes-de-volver-atras' : 'antes-de-actualizar').catch(() => null)
    }
    setTask({ gameId: id, kind, label: `Descargando ${release.version}`, progress: 0, total: asset.size, cancellable: true }, true)
    await downloadFile(asset.url, dl, {
      signal: ctrl.signal,
      totalHint: asset.size,
      expectedSha256: expected?.sha256,
      hashFrom: expected?.from,
      onProgress: (p) =>
        setTask({
          gameId: id,
          kind,
          label: `Descargando ${release.version}`,
          progress: p.total ? p.bytes / p.total : null,
          bytes: p.bytes,
          total: p.total,
          speed: p.speed,
          detail: `${formatBytes(p.bytes)} de ${formatBytes(p.total)}`,
          cancellable: true
        })
    })

    setTask({ gameId: id, kind, label: 'Descomprimiendo', progress: 0, cancellable: true }, true)
    await rmrf(staging)
    await mkdir(staging, { recursive: true })
    if (/\.exe$/i.test(asset.name)) {
      await copyFile(dl, join(staging, asset.name))
    } else if (/\.appimage$/i.test(asset.name)) {
      // Un AppImage es el juego entero en un fichero: se deja tal cual, listo para abrirse.
      await copyFile(dl, join(staging, asset.name))
      await chmod(join(staging, asset.name), 0o755)
    } else {
      await extractArchive(
        dl,
        staging,
        (done, total) => setTask({ gameId: id, kind, label: 'Descomprimiendo', progress: total ? done / total : null, cancellable: true }),
        ctrl.signal
      )
    }
    if (ctrl.signal.aborted) throw new Error('Cancelado')

    setTask({ gameId: id, kind, label: 'Instalando', progress: null }, true)
    if (variant === 'native') await unwrapInnerTar(staging, ctrl.signal)
    const root = await unwrapRoot(staging)
    if (variant === 'native') await markExecutables(root)
    const previous = await readJson<Marker | null>(join(installDir, MARKER), null)
    const files = await moveOver(root, installDir)
    await rmrf(staging)
    await rm(dl, { force: true })
    // El AppImage de la versión anterior (lleva la versión en el nombre): con dos, no se sabría cuál abrir.
    for (const f of previous?.files ?? []) if (/\.appimage$/i.test(f) && !files.includes(f)) await rm(join(installDir, f), { force: true })

    const marker: Marker = { id, tag: release.tag, version: release.version, asset: asset.name, variant, installedAt: new Date().toISOString(), files }
    await writeFile(join(installDir, MARKER), JSON.stringify(marker, null, 2))
    await store.updateGame(id, {
      installDir,
      version: release.version,
      tag: release.tag,
      releasedAt: release.publishedAt,
      assetName: asset.name,
      installedAt: marker.installedAt,
      adopted: existing?.adopted ?? false,
      ...(variant ? { variant } : {})
    })
    toast('success', !isUpdate ? `${entry.name} instalado (${release.version}).` : older ? `${entry.name} ha vuelto a la ${release.version}.` : `${entry.name} actualizado a la ${release.version}.`)
    updated = isUpdate
  } catch (err) {
    await rmrf(staging).catch(() => undefined)
    if (ctrl.signal.aborted) {
      await rm(`${dl}.part`, { force: true }).catch(() => undefined)
      toast('info', 'Descarga cancelada.')
      return
    }
    throw err
  } finally {
    endTask(id)
    stateChanged()
  }
  // Con la copia que elegiste la otra vez se prepara solo, en segundo plano y con su barra: no hay que volver a
  // elegirla. La instalación ya ha terminado; la preparación lleva su propia tarea.
  if (updated) void prepareAfterUpdate(id).catch((err) => toast('error', errorMessage(err)))
}

/* ---------------------- incorporar una instalación ---------------------- */

export interface DetectResult {
  ok: boolean
  version?: string
  hasManifest: boolean
  prepared: boolean
  message?: string
}

async function guessVersion(dir: string): Promise<string | undefined> {
  const marker = await readJson<Marker | null>(join(dir, MARKER), null)
  if (marker?.version) return marker.version
  for (const f of ['README.txt', 'README.md', 'CHANGELOG.txt', 'CHANGELOG.md', 'version.txt', 'VERSION']) {
    try {
      const head = (await readFile(join(dir, f), 'utf8')).slice(0, 600)
      const m = /(\d+\.\d+\.\d+(?:[-.][\w.]+)?)/.exec(head)
      if (m) return m[1]
    } catch {
      /* no existe */
    }
  }
  const m = /(\d+\.\d+\.\d+)/.exec(basename(dir))
  return m?.[1]
}

/** En Linux, una carpeta que ya tenías: con programas de Linux, la versión para Linux; si no, la de Windows (Proton). */
async function variantIn(dir: string): Promise<Variant | undefined> {
  if (!isLinux) return undefined
  return (await findExecutables(dir, 'linux')).length ? 'native' : 'proton'
}

export async function detectInstall(id: string, dir: string): Promise<DetectResult> {
  if (!(await isDir(dir))) return { ok: false, hasManifest: false, prepared: false, message: 'Esa carpeta no existe.' }
  const entry = await getEntry(id)
  const variant = await variantIn(dir)
  const manifest = await gameManifest(dir, entry, { variant })
  const items = await readdir(dir).catch(() => [] as string[])
  const hasExe = items.some((n) => /\.exe$/i.test(n)) || variant === 'native'
  if (!manifest && !hasExe) return { ok: false, hasManifest: false, prepared: false, message: 'No veo ningún ejecutable en esa carpeta.' }
  if (manifest?.repo && manifest.repo.toLowerCase() !== entry.repo.toLowerCase())
    return { ok: false, hasManifest: true, prepared: false, message: `Esa carpeta es de otro proyecto (${manifest.repo}).` }
  const version = await guessVersion(dir)
  const prepared = manifest?.prepare ? await prepareDone(manifest, gameCtx({ id, installDir: dir, variant })) : true
  return { ok: true, version, hasManifest: !!manifest?.fromFile, prepared }
}

/** Incorpora una carpeta que ya tenías (no mueve ni borra nada). */
export async function adoptInstall(id: string, dir: string): Promise<void> {
  const det = await detectInstall(id, dir)
  if (!det.ok) throw new Error(det.message ?? 'Carpeta no válida.')
  const entry = await getEntry(id)
  let tag = det.version ? `v${det.version}` : undefined
  let releasedAt: string | undefined
  if (det.version) {
    try {
      const hit = (await releaseList(entry)).find((r) => r.version === det.version)
      if (hit) {
        tag = hit.tag
        releasedAt = hit.publishedAt
      }
    } catch {
      /* sin conexión: nos quedamos con la etiqueta deducida */
    }
  }
  const variant = await variantIn(dir)
  await store.updateGame(id, {
    installDir: dir,
    version: det.version,
    tag,
    releasedAt,
    adopted: true,
    ...(variant ? { variant } : {}),
    installedAt: new Date().toISOString(),
    preparedTag: det.prepared ? tag ?? 'local' : undefined
  })
  stateChanged()
  // Primera copia de seguridad de lo que ya hay.
  setTask({ gameId: id, kind: 'adopt', label: 'Copiando tus partidas actuales', progress: null }, true)
  try {
    await createSnapshot(id, 'importado', { force: true })
  } catch (err) {
    toast('error', `No pude copiar tus partidas: ${errorMessage(err)}`)
  } finally {
    endTask(id)
    stateChanged()
  }
}

/* ------------------------------ desinstalar ------------------------------ */

export async function uninstall(id: string, deleteFiles: boolean): Promise<void> {
  if (isRunning(id)) throw new Error('Cierra el juego antes de desinstalarlo.')
  if (busy(id)) throw new Error('Espera a que termine la tarea en curso.')
  const game = store.game(id)
  if (!game) return
  if (deleteFiles && !game.adopted) await ensureGameClosed(id, 'borrar sus archivos')
  await createSnapshot(id, 'desinstalar').catch(() => null)
  await noteAchievements(id).catch(() => undefined)
  if (deleteFiles && !game.adopted) {
    const marker = await readJson<Marker | null>(join(game.installDir, MARKER), null)
    const dir = resolve(game.installDir)
    const lib = resolve(store.settings.libraryDir)
    // Solo borramos carpetas que instaló el launcher.
    if (marker?.id === id && (dir.startsWith(lib + sep) || (await exists(join(dir, MARKER))))) await rmrf(dir)
    else throw new Error('Por seguridad no borro esa carpeta: no la instaló el launcher. Bórrala a mano si quieres.')
  }
  await store.removeGame(id)
  stateChanged()
}
