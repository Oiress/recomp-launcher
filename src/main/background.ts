import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, win32 } from 'node:path'
import { app, BrowserWindow, dialog, Menu, nativeImage, Notification, Tray, type MenuItemConstructorOptions, type NativeImage } from 'electron'
import type { StartupStatus } from '@shared/types'
import tray16 from './assets/tray-16.png?asset'
import tray24 from './assets/tray-24.png?asset'
import tray32 from './assets/tray-32.png?asset'
import { launcherIconFile } from './appicon'
import { getEntry } from './catalog'
import { onStateChanged, onToast, tasks } from './events'
import { launcherInvocation } from './invocation'
import { runningIds } from './launcher'
import { xdgDirs } from './platformcore'
import { desktopEntryText, parseDesktopExec, startupArgs, startupName } from './shortcutcore'
import { store } from './store'

/**
 * Seguir en segundo plano y abrirse con Windows.
 *
 * Con «seguir en segundo plano» (Ajustes, activado de serie), cerrar la ventana la esconde: el launcher sigue junto
 * al reloj y, cuando cierras el juego, hace la copia de tus partidas y la sube a tu nube, como con la ventana
 * abierta. Para salir del todo: «Salir» en el menú de su icono (o «Cerrar el launcher» en big picture).
 *
 * Con «abrir al iniciar Windows», Windows lo abre al iniciar sesión con `--rl-startup` (shortcutcore.ts): sin
 * ventana, junto al reloj, si sigue en segundo plano; si no, con su ventana.
 */

let win: BrowserWindow | null = null
let tray: Tray | null = null
let quitting = false
let ready = false
let wantShown = true

app.on('before-quit', () => {
  quitting = true
})

/**
 * La ventana principal. Se enseña cuando está lista, salvo si arranca escondida (al iniciar Windows); `onReady`,
 * cuando ya ha pintado la interfaz, se vea o no.
 */
export function attachMainWindow(w: BrowserWindow, opts: { hidden: boolean; onReady: () => void }): void {
  win = w
  wantShown = !opts.hidden
  w.once('ready-to-show', () => {
    ready = true
    if (wantShown) w.show()
    opts.onReady()
  })
  w.on('close', (e) => {
    if (quitting || !store.settings.closeToTray) return
    e.preventDefault()
    hideToTray()
  })
  w.on('closed', () => {
    if (win === w) win = null
  })
  syncTray()
}

/** Saca la ventana: escondida junto al reloj, minimizada o detrás de otras. Si aún no está lista, sale al estarlo. */
export function showMainWindow(): void {
  wantShown = true
  const w = win
  if (!w || w.isDestroyed() || !ready) return
  if (w.isMinimized()) w.restore()
  if (!w.isVisible()) w.show()
  // Windows no deja traerla al frente desde otro proceso: «siempre encima» un momento sí.
  w.setAlwaysOnTop(true)
  w.focus()
  w.moveTop()
  setTimeout(() => {
    if (!w.isDestroyed()) w.setAlwaysOnTop(false)
  }, 600)
}

const windowVisible = (): boolean => !!win && !win.isDestroyed() && win.isVisible()

function hideToTray(): void {
  const w = win
  if (!w) return
  syncTray()
  w.hide()
  if (!store.settings.trayHintShown) {
    store.settings.trayHintShown = true
    void store.saveSettings()
    // En Linux, el icono solo sale si el escritorio lo enseña (en GNOME, con la extensión AppIndicator).
    if (process.platform === 'linux') {
      desktopNotice(
        'Recomp Launcher sigue abierto',
        'Guardará tus partidas cuando cierres el juego. Para volver, ábrelo otra vez o pulsa su icono, si tu escritorio lo enseña. Para salir del todo: «Salir» en ese icono, o apaga «Seguir en segundo plano» en Ajustes y cierra la ventana.'
      )
      return
    }
    tray?.displayBalloon({
      iconType: 'info',
      title: 'Recomp Launcher sigue abierto',
      content: 'Guardará tus partidas cuando cierres el juego. Para salir del todo: clic derecho en este icono y «Salir».',
      respectQuietTime: true
    })
  }
}

/* ------------------------------ el icono junto al reloj ------------------------------ */

function trayImage(): NativeImage {
  const img = nativeImage.createFromPath(tray16)
  img.addRepresentation({ scaleFactor: 1.5, buffer: readFileSync(tray24) })
  img.addRepresentation({ scaleFactor: 2, buffer: readFileSync(tray32) })
  return img
}

/** Está mientras «seguir en segundo plano» esté activado: es la forma de volver a la ventana y de salir del todo. */
export function syncTray(): void {
  if (!store.settings.closeToTray) {
    tray?.destroy()
    tray = null
    return
  }
  if (!tray) {
    tray = new Tray(trayImage())
    tray.on('click', () => showMainWindow())
    // Pulsar uno de sus avisos de Windows (la copia de tus partidas, una versión nueva…) también la saca.
    tray.on('balloon-click', () => showMainWindow())
  }
  void refreshTray()
}

async function runningNames(): Promise<string[]> {
  return Promise.all(runningIds().map((id) => getEntry(id).then((e) => e.name, () => id)))
}

let refreshTimer: ReturnType<typeof setTimeout> | null = null

async function refreshTray(): Promise<void> {
  if (!tray) return
  const names = await runningNames()
  if (!tray) return
  const playing = names.join(', ')
  // Windows corta la descripción a 127 caracteres.
  tray.setToolTip((playing ? `Recomp Launcher · jugando a ${playing}` : 'Recomp Launcher').slice(0, 127))
  const items: MenuItemConstructorOptions[] = [{ label: 'Abrir Recomp Launcher', click: () => showMainWindow() }]
  if (playing) items.push({ label: `Jugando a ${playing}`, enabled: false })
  items.push({ type: 'separator' }, { label: 'Salir', click: () => void quitFromTray() })
  tray.setContextMenu(Menu.buildFromTemplate(items))
}

// El menú dice a qué juegas: se pone al día cuando algo cambia (sin rehacerlo en cada aviso).
onStateChanged(() => {
  if (!tray || refreshTimer) return
  refreshTimer = setTimeout(() => {
    refreshTimer = null
    void refreshTray()
  }, 400)
})

/** «Salir» del icono: si hay un juego abierto o una tarea en marcha, se pregunta antes, como en big picture. */
async function quitFromTray(): Promise<void> {
  const names = await runningNames()
  const busy = Object.keys(tasks).length > 0
  if (names.length || busy) {
    const opts = {
      type: 'warning' as const,
      buttons: ['Salir igualmente', 'Cancelar'],
      defaultId: 1,
      cancelId: 1,
      noLink: true,
      title: 'Recomp Launcher',
      message: names.length ? `${names.join(', ')} sigue abierto.` : 'Hay tareas en marcha.',
      detail: names.length
        ? 'Si sales ahora, el launcher no podrá apuntar esta partida ni hacer la copia de tus partidas cuando cierres el juego.'
        : 'Las descargas o preparaciones en marcha se cortarán.'
    }
    const r = windowVisible() && win ? await dialog.showMessageBox(win, opts) : await dialog.showMessageBox(opts)
    if (r.response !== 0) return
  }
  app.quit()
}

// Con la ventana escondida, los avisos (la copia de tus partidas, sobre todo) salen como avisos de Windows, o del
// escritorio en Linux.
onToast((level, message) => {
  if (!tray || windowVisible()) return
  if (process.platform === 'linux') return desktopNotice('Recomp Launcher', message, level === 'error')
  tray.displayBalloon({ iconType: level === 'error' ? 'error' : 'info', title: 'Recomp Launcher', content: message, noSound: level !== 'error' })
})

/** Los avisos que siguen en pantalla: sin una referencia, Electron puede tirarlos y su clic no llega. */
const notices = new Set<Notification>()

/** Linux: un aviso del escritorio (el globo del icono es solo de Windows). Pulsarlo saca la ventana. */
function desktopNotice(title: string, body: string, error = false): void {
  if (!Notification.isSupported()) return
  const n = new Notification({ title, body, silent: !error, icon: launcherIconFile() })
  const done = (): void => {
    notices.delete(n)
  }
  n.on('click', () => {
    done()
    showMainWindow()
  })
  n.on('close', done)
  notices.add(n)
  // Por si el escritorio no avisa al quitarlo: no se guardan más de unos pocos.
  if (notices.size > 10) notices.delete(notices.values().next().value as Notification)
  n.show()
}

/* ------------------------------ abrir al iniciar Windows ------------------------------ */

const samePath = (a: string, b: string): boolean => win32.normalize(a).toLowerCase() === win32.normalize(b).toLowerCase()

/**
 * La entrada del launcher en el inicio de Windows (la clave Run de tu usuario), y si Windows la tiene desactivada.
 * Solo cuenta si abre este mismo launcher: si lo has movido de carpeta, o es otra copia (`npm run dev`), sale
 * apagado, y activarlo la cambia para que abra este.
 */
export function startupStatus(): StartupStatus {
  if (process.platform === 'linux') return linuxStartupStatus()
  if (process.platform !== 'win32') return { available: false, on: false, disabledInWindows: false }
  const inv = launcherInvocation()
  const name = startupName(inv)
  const item = app
    .getLoginItemSettings({ path: inv.exe, args: startupArgs(inv) })
    .launchItems.find((i) => i.name === name && i.scope === 'user' && samePath(i.path, inv.exe))
  return { available: true, on: !!item, disabledInWindows: !!item && !item.enabled }
}

/** Activarla la deja también permitida en el Administrador de tareas (lo has pedido tú). */
export function setOpenAtLogin(on: boolean): StartupStatus {
  if (process.platform === 'linux') return setLinuxOpenAtLogin(on)
  if (process.platform !== 'win32') throw new Error('Solo en Windows y Linux.')
  const inv = launcherInvocation()
  app.setLoginItemSettings({ openAtLogin: on, path: inv.exe, args: startupArgs(inv), name: startupName(inv) })
  return startupStatus()
}

/* ------------------------------ Linux: autostart ------------------------------ */

/**
 * En Linux, la entrada es un .desktop en ~/.config/autostart (lo leen KDE, GNOME y los demás escritorios). Como en
 * Windows, solo cuenta si abre este mismo launcher (este AppImage), y con un perfil de pruebas va con otro nombre.
 */
function autostartFile(): string {
  const slug = startupName(launcherInvocation())
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return join(xdgDirs(process.env, homedir()).config, 'autostart', `${slug}.desktop`)
}

function linuxStartupStatus(): StartupStatus {
  const file = autostartFile()
  let text = ''
  try {
    text = readFileSync(file, 'utf8')
  } catch {
    return { available: true, on: false, disabledInWindows: false }
  }
  const exec = parseDesktopExec(text)
  const on = !!exec && exec[0] === launcherInvocation().exe
  // Desactivada en la configuración del escritorio, sin borrarla.
  const disabled = /^Hidden=true\s*$/m.test(text) || /^X-GNOME-Autostart-enabled=false\s*$/m.test(text)
  return { available: true, on, disabledInWindows: on && disabled }
}

function setLinuxOpenAtLogin(on: boolean): StartupStatus {
  const file = autostartFile()
  if (on) {
    const inv = launcherInvocation()
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(
      file,
      desktopEntryText({ name: startupName(inv), comment: 'Abre Recomp Launcher al iniciar sesión', exec: [inv.exe, ...startupArgs(inv)], icon: launcherIconFile(), categories: 'Game;' })
    )
  } else if (existsSync(file)) {
    // Solo la nuestra: un fichero con ese nombre que no abre un Recomp Launcher no se toca.
    const exec = parseDesktopExec(readFileSync(file, 'utf8')) ?? []
    if (exec.some((a) => a === '--rl-startup')) rmSync(file, { force: true })
  }
  return linuxStartupStatus()
}
