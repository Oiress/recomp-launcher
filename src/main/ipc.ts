import { spawn } from 'node:child_process'
import { mkdir, readdir, realpath } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { completedAchievements, completedList, todayKey, validCompletionDay } from '@shared/completed'
import { withEarned } from '@shared/earned'
import type { AppState, CatalogEntry, CloudSnapshot, CompletedGame, GameStatus, GameView, ReleaseInfo, RLInput, Settings, ShortcutPlace } from '@shared/types'
import { setOpenAtLogin, startupStatus, syncTray } from './background'
import { setBigPicture, setFullScreen } from './bigpicture'
import { listDir, places } from './browse'
import { addUserEntry, allEntries, curatedCatalog, discoverAll, getEntry, previewAdd, previewInputs, refreshRemoteCatalog, removeEntry } from './catalog'
import { cloudInfo, connectCloud, disconnectCloud, listCloud, pullLibrary, pushLibrary, pushSaves, restoreFromCloud, syncVerdict } from './cloud'
import { readGameSettings, writeGameSetting } from './config'
import { syncEarnedNow } from './earned'
import { busy, cancelTask, endTask, setTask, stateChanged, tasks, toast } from './events'
import { clearSession, findGh, githubStatus, saveTokenEncrypted } from './github'
import { adoptInstall, detectInstall, installLatest, installRelease, uninstall } from './installer'
import { ensureGameClosed, forceClose, isRunning, play, runPrepare, type PlayOptions } from './launcher'
import { expandPath, gameCtx, gameManifest, resolvePathEntries, summarize, untouchedUntilPrepared } from './manifest'
import { absentExtras, achievementsView, allowMod, gameExtras, hubView, installHubMod, modsView, moveMod, refreshHubIfUsed, removeMod, setModEnabled, setModSetting } from './mods'
import { latestRelease, releaseList } from './releases'
import {
  remoteCancelPairing,
  remoteClear,
  remoteCreateUser,
  remoteForget,
  remoteInstallSunshine,
  remoteLanOnly,
  remoteLogin,
  remoteOpenPanel,
  remotePair,
  remoteSession,
  remoteSetSync,
  remoteStatus,
  remoteSync,
  remoteUnpair,
  takeRemotePlay
} from './remote'
import { gameDirs, isLinux, platformInfo, variantOf } from './platform'
import { clearAllowed, escapes } from './safepaths'
import { createSnapshot, deleteSnapshot, listSnapshots, restoreSnapshot, saveTargets } from './saves'
import {
  checkLauncherUpdate,
  downloadLauncherUpdate,
  installLauncherUpdate,
  launcherStarted,
  launcherUpdateView,
  openLauncherRelease,
  takeStartupNotice
} from './selfupdate'
import { createGameShortcut, takeLaunch } from './shortcuts'
import { store } from './store'
import { compareReleases, errorMessage, exists, rmrf } from './util'

/* --------------------------- estado agregado --------------------------- */

const releases = new Map<string, ReleaseInfo | undefined>()

/** En Linux, lo que tiene instalado un juego (la versión para Linux o la de Windows): sus versiones nuevas son de eso. */
function installedVariant(id: string): 'native' | 'proton' | undefined {
  const g = store.game(id)
  return g?.installDir ? variantOf(g) : undefined
}
const previews = new Map<string, RLInput[] | undefined>()
let refreshing: Promise<void> | null = null

async function gameView(entry: CatalogEntry): Promise<GameView> {
  const installed = store.game(entry.id)
  const latest = releases.get(entry.id)
  const running = isRunning(entry.id)
  let status: GameStatus = 'not-installed'
  let manifestSummary
  let extras
  if (installed?.installDir) {
    const manifest = await gameManifest(installed.installDir, entry, installed)
    manifestSummary = await summarize(manifest, entry, installed, store.settings.sharedInputs)
    extras = await gameExtras(installed.installDir, entry, installed).catch(() => undefined)
    status = 'installed'
    if (manifestSummary.needsPrepare) status = 'needs-setup'
    const newer =
      !!installed.version &&
      compareReleases(
        { tag: latest?.tag, version: latest?.version, date: latest?.publishedAt },
        { tag: installed.tag, version: installed.version, date: installed.releasedAt ?? installed.installedAt }
      ) > 0
    if (latest?.asset && newer) status = 'update-available'
  } else extras = await absentExtras(entry).catch(() => undefined)
  if (busy(entry.id)) status = 'busy'
  if (running) status = 'running'
  const done = store.library.completed?.[entry.id]
  return {
    entry,
    installed,
    latest,
    releaseChecked: releases.has(entry.id),
    status,
    manifest: manifestSummary,
    running,
    previewInputs: previews.get(entry.id),
    extras,
    completed: done && !done.removed ? done : undefined
  }
}

/** Un completado, con los logros que conseguiste después aunque el juego ya no esté en la biblioteca. */
function completedView(c: CompletedGame): CompletedGame {
  const now = withEarned(null, store.earnedOf(c.id))
  return now ? { ...c, achievements: completedAchievements(c, now) } : c
}

async function buildState(): Promise<AppState> {
  const entries = await allEntries()
  const games = await Promise.all(entries.map(gameView))
  const curated = await curatedCatalog()
  return {
    settings: store.settings,
    platform: await platformInfo(),
    startup: startupStatus(),
    games,
    completed: completedList(store.library.completed).map(completedView),
    tasks: { ...tasks },
    github: await githubStatus(),
    cloud: await cloudInfo(),
    version: app.getVersion(),
    catalogUpdated: curated.updated,
    remoteSession: remoteSession(),
    launcherUpdate: launcherUpdateView()
  }
}

/** Consulta las releases de todos los juegos (con caché) y avisa a la interfaz. */
export function refreshReleases(): Promise<void> {
  if (refreshing) return refreshing
  refreshing = (async () => {
    const entries = await allEntries()
    await Promise.all(
      entries.map(async (e) => {
        try {
          releases.set(e.id, await latestRelease(e, false, installedVariant(e.id)))
        } catch {
          /* sin conexión o límite: se mantiene lo anterior */
        }
      })
    )
    stateChanged()
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

export async function startupSync(): Promise<void> {
  const gh = await githubStatus(true)
  // El catálogo, también sin sesión: el repositorio del launcher es público.
  if (await refreshRemoteCatalog()) stateChanged()
  if (gh.connected && store.settings.cloud.enabled) {
    try {
      if (await pullLibrary()) stateChanged()
    } catch {
      /* sin conexión */
    }
    void syncEarnedNow()
  }
  await refreshReleases()
  void refreshHubIfUsed().catch(() => undefined)
}

/* ------------------------------- handlers ------------------------------- */

type Handler = (...args: never[]) => unknown

function handle(channel: string, fn: Handler): void {
  ipcMain.handle(channel, async (_e, ...args: unknown[]) => {
    try {
      return { ok: true, value: await (fn as (...a: unknown[]) => unknown)(...args) }
    } catch (err) {
      return { ok: false, error: errorMessage(err) }
    }
  })
}

function win(): BrowserWindow | undefined {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
}

/**
 * La carpeta que vacía una acción `clear` («cache/shadercache»: carpeta del manifiesto y subcarpeta).
 * Solo dentro de la carpeta del juego, o dentro de la carpeta de un programa en AppData o Documentos
 * (fuera de Temp, Microsoft, Packages, Programs y la del launcher), sin «..» y sin enlaces que lleven fuera.
 */
async function clearTarget(id: string, actionId: string): Promise<string> {
  const game = store.game(id)
  if (!game) throw new Error('No instalado.')
  const manifest = await gameManifest(game.installDir, await getEntry(id), game)
  const action = manifest?.actions?.find((a) => a.id === actionId && a.clear)
  if (!action?.clear) throw new Error('Este juego no tiene esa acción.')
  const notOurs = new Error('Esa carpeta no es del juego: no la vacío.')
  const [key, ...rest] = action.clear.replace(/\\/g, '/').split('/').filter(Boolean)
  const spec = manifest?.folders?.[key]
  if (escapes([...rest, ...(typeof spec === 'string' ? [spec] : (spec ?? []).map((x) => x.path))])) throw notOurs
  const base = await resolvePathEntries(spec, gameCtx(game))
  if (!base) throw new Error('No sé dónde está esa carpeta.')
  const target = resolve(base, ...rest)
  // Las carpetas del usuario que ve el juego (con Proton, las de Windows dentro de su prefijo).
  const dirs = gameDirs(id, game)
  const local = dirs.local
  const roaming = dirs.config
  const roots = {
    data: [roaming, local, dirs.documents],
    shared: [
      tmpdir(),
      app.getPath('userData'),
      join(local, 'Temp'),
      join(local, 'Microsoft'),
      join(local, 'Packages'),
      join(local, 'Programs'),
      join(roaming, 'Microsoft'),
      // En Linux: lo del escritorio y de Steam, que no es de ningún juego.
      ...(isLinux ? [join(local, 'applications'), join(local, 'Trash'), join(local, 'Steam'), join(roaming, 'autostart'), join(homedir(), '.steam')] : [])
    ]
  }
  if (!clearAllowed(target, game.installDir, roots)) throw notOurs
  // Un enlace (o una carpeta de por medio que lo sea) podría llevar a otro sitio: cuenta dónde acaba de verdad.
  if (await exists(target)) {
    const real = await realpath(target)
    if (!clearAllowed(real, await realpath(game.installDir).catch(() => game.installDir), roots)) throw notOurs
  }
  return target
}

/** En Linux: abre una terminal a la vista con esa orden (la primera que haya de las de siempre). */
async function openLinuxTerminal(command: string): Promise<void> {
  const line = `${command}; echo; printf 'Pulsa Intro para cerrar esta ventana. '; read x`
  const terminals: [string, string[]][] = [
    ['x-terminal-emulator', ['-e', 'sh', '-c', line]],
    ['konsole', ['-e', 'sh', '-c', line]],
    ['gnome-terminal', ['--', 'sh', '-c', line]],
    ['kgx', ['-e', 'sh', '-c', line]],
    ['xfce4-terminal', ['-x', 'sh', '-c', line]],
    ['xterm', ['-e', 'sh', '-c', line]]
  ]
  for (const [bin, args] of terminals) {
    const ok = await new Promise<boolean>((resolvePromise) => {
      const child = spawn(bin, args, { detached: true, stdio: 'ignore' })
      child.once('error', () => resolvePromise(false))
      child.once('spawn', () => {
        child.unref()
        resolvePromise(true)
      })
    })
    if (ok) return
  }
  throw new Error(`No encuentro ninguna terminal. Abre una y escribe: ${command}`)
}

async function savesFolder(id: string): Promise<string | undefined> {
  const t = (await saveTargets(id))[0]
  if (!t) return undefined
  return t.kind === 'dir' ? t.path : dirname(t.path)
}

export function registerIpc(): void {
  handle('rl:getState', async () => {
    // La interfaz ha cargado y habla con este proceso: parte del aviso de que una versión nueva ha arrancado.
    launcherStarted('ui')
    const state = await buildState()
    // Cómo fue la actualización del launcher: cuando la interfaz ya escucha los avisos.
    const notice = await takeStartupNotice()
    if (notice) setTimeout(() => toast(notice.level, notice.message), 400)
    return state
  })
  handle('rl:refresh', async () => {
    await githubStatus(true)
    if (app.isPackaged) void checkLauncherUpdate(false)
    await refreshRemoteCatalog()
    await refreshReleases()
  })

  /* el propio launcher */
  handle('rl:launcherCheck', async () => (await checkLauncherUpdate(true)) ?? null)
  handle('rl:launcherDownload', () => downloadLauncherUpdate())
  handle('rl:launcherInstall', () => installLauncherUpdate())
  handle('rl:launcherOpenRelease', () => openLauncherRelease())

  /* biblioteca */
  handle('rl:install', async (id: string) => {
    await installLatest(id)
  })
  handle('rl:cancel', (id: string) => cancelTask(id))
  handle('rl:releases', async (id: string) => releaseList(await getEntry(id), installedVariant(id)))
  handle('rl:installVersion', (id: string, tag: string) => {
    if (typeof tag !== 'string' || !tag) throw new Error('Falta la versión.')
    return installRelease(id, tag)
  })

  /* logros y mods */
  handle('rl:achievements', (id: string, profile?: string) => achievementsView(id, profile || undefined))
  handle('rl:mods', (id: string, profile?: string) => modsView(id, profile || undefined))
  handle('rl:modsHub', (id: string, refresh?: boolean) => hubView(id, !!refresh))
  handle('rl:modInstall', (id: string, key: string) => installHubMod(id, key))
  handle('rl:modEnable', (id: string, modId: string, on: boolean, profile?: string) => setModEnabled(id, modId, !!on, profile || undefined))
  handle('rl:modMove', (id: string, modId: string, delta: number, profile?: string) => moveMod(id, modId, Number(delta) || 0, profile || undefined))
  handle('rl:modAllow', (id: string, modId: string, profile?: string) => allowMod(id, modId, profile || undefined))
  handle('rl:modRemove', (id: string, modId: string, profile?: string) => removeMod(id, modId, profile || undefined))
  handle('rl:modSetting', (id: string, modId: string, key: string, value: unknown, profile?: string) =>
    setModSetting(id, modId, key, value, profile || undefined)
  )
  handle('rl:uninstall', (id: string, deleteFiles: boolean) => uninstall(id, deleteFiles))
  handle('rl:detectInstall', (id: string, dir: string) => detectInstall(id, dir))
  handle('rl:adopt', async (id: string, dir: string) => {
    await adoptInstall(id, dir)
    toast('success', 'Instalación incorporada a tu biblioteca.')
  })
  handle('rl:play', (id: string, opts?: PlayOptions) => play(id, opts ?? {}))
  handle('rl:prepare', (id: string, inputs: Record<string, string>, options?: string[]) =>
    runPrepare(id, inputs ?? {}, Array.isArray(options) ? options.filter((o) => typeof o === 'string') : undefined)
  )
  handle('rl:setExe', async (id: string, exe: string | null) => {
    await store.updateGame(id, { exeOverride: exe ?? undefined })
    stateChanged()
  })
  handle('rl:setLaunchArgs', async (id: string, args: string) => {
    await store.updateGame(id, { launchArgs: args || undefined })
  })
  handle('rl:setSavesOverride', async (id: string, list: string[] | null) => {
    await store.updateGame(id, { savesOverride: list?.length ? list : undefined })
    stateChanged()
  })
  handle('rl:previewInputs', async (id: string) => {
    if (previews.has(id)) return previews.get(id)
    const inputs = await previewInputs(await getEntry(id))
    previews.set(id, inputs)
    return inputs
  })

  /* carpetas y enlaces */
  handle('rl:openFolder', async (id: string, which: string) => {
    const game = store.game(id)
    if (!game) throw new Error('No instalado.')
    let target: string | undefined
    if (which === 'install') target = game.installDir
    else if (which === 'saves') target = await savesFolder(id)
    else if (which === 'launcher:backups') {
      // Las copias del launcher. Con su propio nombre: `backups` puede ser la carpeta de copias del juego.
      target = join(app.getPath('userData'), 'backups', id)
      await mkdir(target, { recursive: true })
    } else {
      const manifest = await gameManifest(game.installDir, await getEntry(id), game)
      const f = manifest?.folders?.[which]
      target = f ? await resolvePathEntries(f, gameCtx(game)) : undefined
    }
    if (!target) throw new Error('No sé dónde está esa carpeta.')
    if (!(await exists(target))) {
      const manifest = await gameManifest(game.installDir, await getEntry(id).catch(() => undefined), game)
      if (await untouchedUntilPrepared(manifest, game, target))
        throw new Error('Esa carpeta aparece al preparar el juego. Prepáralo primero.')
      await mkdir(target, { recursive: true }).catch(() => undefined)
    }
    const err = await shell.openPath(target)
    if (err) throw new Error(err)
  })
  handle('rl:forceClose', (id: string) => forceClose(id))
  handle('rl:clearTarget', (id: string, actionId: string) => clearTarget(id, actionId))
  handle('rl:clearFolder', async (id: string, actionId: string) => {
    const target = await clearTarget(id, actionId)
    await ensureGameClosed(id, 'vaciarla')
    if (!(await exists(target))) return
    for (const name of await readdir(target)) await rmrf(join(target, name))
  })
  handle('rl:openUrl', async (url: string) => {
    if (!/^https:\/\//i.test(url)) throw new Error('Enlace no permitido.')
    await shell.openExternal(url)
  })
  handle('rl:openPath', async (p: string) => {
    const err = await shell.openPath(p)
    if (err) throw new Error(err)
  })
  handle('rl:pickFolder', async (title: string, defaultPath?: string) => {
    const w = win()
    const opts = { title, defaultPath, properties: ['openDirectory', 'createDirectory'] as Array<'openDirectory' | 'createDirectory'> }
    const r = w ? await dialog.showOpenDialog(w, opts) : await dialog.showOpenDialog(opts)
    return r.canceled ? null : r.filePaths[0]
  })
  handle('rl:pickFile', async (title: string, extensions?: string[]) => {
    const w = win()
    const filters = extensions?.length ? [{ name: extensions.map((e) => `.${e}`).join(', '), extensions }, { name: 'Todos', extensions: ['*'] }] : []
    const opts = { title, filters, properties: ['openFile'] as Array<'openFile'> }
    const r = w ? await dialog.showOpenDialog(w, opts) : await dialog.showOpenDialog(opts)
    return r.canceled ? null : r.filePaths[0]
  })

  /* copias locales */
  handle('rl:saveInfo', async (id: string) => {
    const targets = await saveTargets(id)
    return targets.map((t) => ({ spec: t.spec, path: t.path, kind: t.kind }))
  })
  handle('rl:listBackups', (id: string) => listSnapshots(id))
  handle('rl:backupNow', async (id: string) => {
    if (isRunning(id)) throw new Error('Cierra el juego antes de copiar las partidas.')
    setTask({ gameId: id, kind: 'backup', label: 'Copiando partidas', progress: null }, true)
    try {
      const snap = (await createSnapshot(id, 'manual')) ?? null
      return snap
    } finally {
      endTask(id)
      stateChanged()
    }
  })
  handle('rl:restoreBackup', async (id: string, file: string) => {
    await ensureGameClosed(id, 'restaurar')
    setTask({ gameId: id, kind: 'restore', label: 'Restaurando partidas', progress: null }, true)
    try {
      await restoreSnapshot(id, file)
      toast('success', 'Partidas restauradas. Tu estado anterior quedó guardado como copia.')
    } finally {
      endTask(id)
      stateChanged()
    }
  })
  handle('rl:deleteBackup', (id: string, file: string) => deleteSnapshot(id, file))

  /* nube */
  handle('rl:cloudConnect', async (name?: string) => {
    const info = await connectCloud(name || undefined)
    try {
      await pullLibrary()
      await pushLibrary()
    } catch {
      /* se reintenta luego */
    }
    await syncEarnedNow()
    stateChanged()
    return info
  })
  handle('rl:cloudDisconnect', async () => {
    await disconnectCloud()
    stateChanged()
  })
  handle('rl:cloudList', (id: string) => listCloud(id))
  handle('rl:cloudVerdict', (id: string) => syncVerdict(id))
  handle('rl:cloudPush', async (id: string) => {
    if (isRunning(id)) throw new Error('Cierra el juego antes de subir las partidas.')
    setTask({ gameId: id, kind: 'cloud', label: 'Subiendo partidas a GitHub', progress: null }, true)
    try {
      const snap = await pushSaves(id, 'manual')
      if (!snap) throw new Error('No encuentro partidas que subir.')
      toast('success', 'Partidas subidas a tu GitHub privado.')
      return snap
    } finally {
      endTask(id)
      stateChanged()
    }
  })
  handle('rl:cloudRestore', async (id: string, snap: CloudSnapshot) => {
    await ensureGameClosed(id, 'restaurar')
    setTask({ gameId: id, kind: 'cloud', label: 'Descargando partida de la nube', progress: null }, true)
    try {
      await restoreFromCloud(id, snap)
      toast('success', 'Partida de la nube restaurada. Tu estado anterior quedó guardado como copia.')
    } finally {
      endTask(id)
      stateChanged()
    }
  })

  /* jugar en Android: Sunshine en este PC, Moonlight en el móvil */
  handle('rl:remoteStatus', () => remoteStatus())
  handle('rl:remoteInstall', () => remoteInstallSunshine())
  handle('rl:remoteOpenPanel', () => remoteOpenPanel())
  handle('rl:remoteCreateUser', (user: string, pass: string) => remoteCreateUser(user, pass))
  handle('rl:remoteLogin', (user: string, pass: string) => remoteLogin(user, pass))
  handle('rl:remoteForget', () => remoteForget())
  handle('rl:remoteLanOnly', () => remoteLanOnly())
  handle('rl:remoteSync', () => remoteSync())
  handle('rl:remoteClear', () => remoteClear())
  handle('rl:remoteSetSync', (on: boolean) => remoteSetSync(!!on))
  handle('rl:remotePair', (pairingId: string | null, pin: string, name?: string) => remotePair(pairingId ?? null, pin, name))
  handle('rl:remoteCancelPairing', (pairingId: string) => remoteCancelPairing(pairingId))
  handle('rl:remoteUnpair', (uuid: string) => remoteUnpair(uuid))
  handle('rl:remoteTakePlay', () => takeRemotePlay())

  /* GitHub */
  handle('rl:githubStatus', () => githubStatus(true))
  handle('rl:githubLogin', async () => {
    const gh = await findGh(true)
    if (!gh) throw new Error('No encuentro GitHub CLI (gh). Instálalo o usa un token personal.')
    if (isLinux) return openLinuxTerminal(`'${gh.replace(/'/g, "'\\''")}' auth login --web --hostname github.com --git-protocol https --scopes repo`)
    // Abre una consola visible para que inicies sesión en el navegador.
    spawn('cmd.exe', ['/c', 'start', '"GitHub"', 'cmd', '/k', `"${gh}" auth login --web --hostname github.com --git-protocol https --scopes repo`], {
      detached: true,
      stdio: 'ignore',
      windowsVerbatimArguments: true
    }).unref()
  })
  handle('rl:setToken', async (token: string | null) => {
    saveTokenEncrypted(token)
    await store.saveSettings()
    clearSession()
    const s = await githubStatus(true)
    stateChanged()
    return s
  })

  /* catálogo */
  handle('rl:discoverAll', () => discoverAll((id) => releases.get(id)))
  handle('rl:previewAdd', (url: string) => previewAdd(url))
  handle('rl:addEntry', async (entry: CatalogEntry) => {
    await addUserEntry(entry)
    try {
      releases.set(entry.id, await latestRelease(entry, false, installedVariant(entry.id)))
    } catch {
      /* se reintenta en el siguiente refresco */
    }
    if (store.settings.cloud.enabled) void pushLibrary().catch(() => undefined)
    stateChanged()
  })
  /*
   * «Completados»: `at` es el día que lo terminaste («2026-12-03»); null lo quita. Al marcarlo se apunta lo
   * que hace falta para enseñarlo aunque luego lo desinstales o lo quites, y lo que llevabas (horas, logros).
   */
  handle('rl:setCompleted', async (id: string, at: string | null) => {
    const prev = store.library.completed?.[id]
    const changed = new Date().toISOString()
    if (at === null) {
      if (!prev || prev.removed) return
      await store.setCompleted({ ...prev, removed: true, changed })
    } else {
      if (typeof at !== 'string' || !validCompletionDay(at, todayKey())) throw new Error('Esa fecha no vale: tiene que ser un día de hoy o de antes.')
      if (prev && !prev.removed) await store.setCompleted({ ...prev, at, changed })
      else {
        const entry = (await allEntries()).find((e) => e.id === id)
        if (!entry) throw new Error('Ese juego ya no está en tu biblioteca.')
        const inst = store.game(id)
        const extras = inst?.installDir ? gameExtras(inst.installDir, entry, inst) : absentExtras(entry)
        const ach = (await extras.catch(() => undefined))?.achievements
        const rec: CompletedGame = {
          id,
          at,
          name: entry.name,
          console: entry.console,
          art: entry.art,
          repo: entry.repo,
          host: entry.host,
          version: inst?.version,
          playSeconds: inst?.playSeconds || undefined,
          achievements: ach?.ready && ach.total > 0 ? { unlocked: ach.unlocked, total: ach.total } : undefined,
          changed
        }
        await store.setCompleted(rec)
      }
    }
    if (store.settings.cloud.enabled) void pushLibrary().catch(() => undefined)
    stateChanged()
  })
  handle('rl:removeEntry', async (id: string) => {
    if (store.game(id)) throw new Error('Desinstálalo o quítalo de la biblioteca primero.')
    await removeEntry(id)
    if (store.settings.cloud.enabled) void pushLibrary().catch(() => undefined)
    stateChanged()
  })

  /* ajustes */
  // Linux: volver a buscar los Proton instalados (al abrir Ajustes, o tras instalar uno).
  handle('rl:platform', async () => {
    const info = await platformInfo(true)
    stateChanged()
    return info
  })
  handle('rl:saveSettings', async (patch: Partial<Settings>) => {
    const cur = store.settings
    store.settings = {
      ...cur,
      ...patch,
      cloud: { ...cur.cloud, ...(patch.cloud ?? {}) },
      github: cur.github,
      bigPicture: { ...cur.bigPicture, ...(patch.bigPicture ?? {}) }
    }
    await store.saveSettings()
    if (patch.closeToTray !== undefined) syncTray()
    if (patch.includePrereleases !== undefined) {
      releases.clear()
      void refreshReleases()
    }
    stateChanged()
  })
  handle('rl:gameSettings', (id: string) => readGameSettings(id))
  handle('rl:setGameSetting', async (id: string, settingId: string, choice: number) => {
    if (isRunning(id)) throw new Error('Cierra el juego para cambiar sus ajustes.')
    await writeGameSetting(id, settingId, choice)
  })
  handle('rl:resolveSpec', async (id: string, spec: string) => {
    const game = store.game(id)
    if (!game) return null
    return expandPath(spec, gameCtx(game))
  })

  /* big picture: la ventana, el explorador de archivos del mando y cerrar el launcher */
  handle('rl:bigPicture', (on: boolean) => {
    const w = win()
    return w ? setBigPicture(w, !!on, store.settings.bigPicture.fullscreen) : { fullscreen: false }
  })
  handle('rl:fullScreen', (on: boolean) => {
    const w = win()
    return w ? setFullScreen(w, !!on) : false
  })
  handle('rl:fsPlaces', () =>
    places({
      home: app.getPath('home'),
      desktop: app.getPath('desktop'),
      downloads: app.getPath('downloads'),
      documents: app.getPath('documents'),
      library: store.settings.libraryDir
    })
  )
  handle('rl:fsList', (dir: string) => {
    if (typeof dir !== 'string' || !dir.trim()) throw new Error('Carpeta no válida.')
    return listDir(dir)
  })
  // Accesos directos de los juegos: abren el launcher y el juego (shortcuts.ts).
  handle('rl:createShortcut', (id: string, where: ShortcutPlace) => createGameShortcut(id, where))
  handle('rl:takeLaunch', () => takeLaunch())
  handle('rl:setOpenAtLogin', (on: boolean) => {
    setOpenAtLogin(!!on)
    stateChanged()
  })
  // Salir del todo, aunque esté activado seguir en segundo plano (big picture pregunta antes si hay un juego abierto).
  handle('rl:quit', () => {
    setImmediate(() => app.quit())
  })
}
