import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { basename, join, resolve, sep } from 'node:path'
import { getEntry } from './catalog'
import { extractArchive, moveOver, unwrapRoot } from './archive'
import { isSetupExe } from './assetpick'
import { downloadFile } from './download'
import { abortControllerFor, busy, endTask, setTask, stateChanged, toast } from './events'
import { installerMessage, isInstaller, releaseExeKind } from './exekind'
import { USER_AGENT } from './github'
import { ensureGameClosed, isRunning } from './launcher'
import { loadManifest, makeCtx, prepareDone } from './manifest'
import { paths } from './paths'
import { latestRelease, listReleases, releaseByTag } from './releases'
import { createSnapshot } from './saves'
import { store } from './store'
import { compareVersions, errorMessage, exists, isDir, readJson, rmrf, versionFromTag } from './util'

/** Marca que deja el launcher en cada carpeta que instala él mismo. */
const MARKER = '.recomp-launcher.json'

interface Marker {
  id: string
  tag?: string
  version?: string
  asset?: string
  installedAt?: string
  files?: string[]
}

function formatBytes(n: number): string {
  if (n > 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`
  if (n > 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)} MB`
  return `${Math.round(n / 1024)} KB`
}

/** Instala o actualiza a la última release con fichero para Windows. */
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
  const release = tag ? await releaseByTag(entry, tag) : await latestRelease(entry)
  if (!release) throw new Error(tag ? `No encuentro la versión ${tag} en GitHub.` : 'Este proyecto no tiene releases publicadas.')
  if (!release.asset) throw new Error(`La release ${release.tag} no trae un fichero para Windows.`)
  const asset = release.asset
  // Un «setup.exe» puede ser un programa que se usa tal cual (el de ssrecomp compila el juego con tu copia
  // y lo abre) o un instalador, que aquí no sirve: se mira antes de descargarlo.
  if (isSetupExe(asset.name)) {
    const kind = await releaseExeKind(asset.url, asset.size, { 'User-Agent': USER_AGENT })
    if (isInstaller(kind)) throw new Error(installerMessage(release.version, asset.name, kind))
  }

  const isUpdate = !!existing?.installDir
  const older = isUpdate && !!existing.version && compareVersions(release.version, existing.version) < 0
  const installDir = existing?.installDir || join(store.settings.libraryDir, id)
  const kind = isUpdate ? 'update' : 'install'
  const ctrl = abortControllerFor(id)
  const dl = join(paths.downloads(), `${id}-${release.tag}-${asset.name}`.replace(/[<>:"/\\|?*]+/g, '_'))
  const staging = join(installDir, '.recomp-launcher-staging')

  try {
    if (isUpdate) {
      setTask({ gameId: id, kind, label: 'Copia de seguridad antes de cambiar de versión', progress: null }, true)
      await createSnapshot(id, older ? 'antes-de-volver-atras' : 'antes-de-actualizar').catch(() => null)
    }
    setTask({ gameId: id, kind, label: `Descargando ${release.version}`, progress: 0, total: asset.size, cancellable: true }, true)
    const expected = asset.digest?.toLowerCase().startsWith('sha256:') ? asset.digest.slice(7) : undefined
    await downloadFile(asset.url, dl, {
      signal: ctrl.signal,
      totalHint: asset.size,
      expectedSha256: expected,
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
    const root = await unwrapRoot(staging)
    const files = await moveOver(root, installDir)
    await rmrf(staging)
    await rm(dl, { force: true })

    const marker: Marker = { id, tag: release.tag, version: release.version, asset: asset.name, installedAt: new Date().toISOString(), files }
    await writeFile(join(installDir, MARKER), JSON.stringify(marker, null, 2))
    await store.updateGame(id, {
      installDir,
      version: release.version,
      tag: release.tag,
      assetName: asset.name,
      installedAt: marker.installedAt,
      adopted: existing?.adopted ?? false
    })
    toast('success', !isUpdate ? `${entry.name} instalado (${release.version}).` : older ? `${entry.name} ha vuelto a la ${release.version}.` : `${entry.name} actualizado a la ${release.version}.`)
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

export async function detectInstall(id: string, dir: string): Promise<DetectResult> {
  if (!(await isDir(dir))) return { ok: false, hasManifest: false, prepared: false, message: 'Esa carpeta no existe.' }
  const entry = await getEntry(id)
  const manifest = await loadManifest(dir, entry.manifest)
  const items = await readdir(dir).catch(() => [] as string[])
  const hasExe = items.some((n) => /\.exe$/i.test(n))
  if (!manifest && !hasExe) return { ok: false, hasManifest: false, prepared: false, message: 'No veo ningún ejecutable en esa carpeta.' }
  if (manifest?.repo && manifest.repo.toLowerCase() !== entry.repo.toLowerCase())
    return { ok: false, hasManifest: true, prepared: false, message: `Esa carpeta es de otro proyecto (${manifest.repo}).` }
  const version = await guessVersion(dir)
  const prepared = manifest?.prepare ? await prepareDone(manifest, makeCtx(dir)) : true
  return { ok: true, version, hasManifest: !!manifest?.fromFile, prepared }
}

/** Incorpora una carpeta que ya tenías (no mueve ni borra nada). */
export async function adoptInstall(id: string, dir: string): Promise<void> {
  const det = await detectInstall(id, dir)
  if (!det.ok) throw new Error(det.message ?? 'Carpeta no válida.')
  const entry = await getEntry(id)
  let tag = det.version ? `v${det.version}` : undefined
  if (det.version) {
    try {
      const rels = await listReleases(entry.repo, 30)
      const hit = rels.find((r) => versionFromTag(r.tag_name) === det.version)
      if (hit) tag = hit.tag_name
    } catch {
      /* sin conexión: nos quedamos con la etiqueta deducida */
    }
  }
  await store.updateGame(id, {
    installDir: dir,
    version: det.version,
    tag,
    adopted: true,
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
