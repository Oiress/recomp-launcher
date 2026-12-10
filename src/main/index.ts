import { join } from 'node:path'
import { app, BrowserWindow, shell } from 'electron'
import { registerArtProtocol, registerArtScheme } from './art'
import { startInBigPicture, watchBigPicture } from './bigpicture'
import { refreshReleases, registerIpc, startupSync } from './ipc'
import { handleRemoteArgs, startRemote } from './remote'
import { parseRemoteArgs } from './remotecore'
import { launcherStarted, signalForInstance, startLauncherUpdates, takeInstallerSignal } from './selfupdate'
import { store } from './store'

app.setName('Recomp Launcher')
registerArtScheme()

// Sunshine abre el launcher al empezar y al acabar una sesión desde Android (ver remote.ts).
const remoteArgs = parseRemoteArgs(process.argv)
// Abierto por el instalador de una versión nueva: espera a que digas que has arrancado (ver selfupdate.ts).
const updateSignal = takeInstallerSignal()
// Sin el launcher abierto, «se acabó la sesión» no tiene nada que hacer: no se abre. Si ya hay uno abierto,
// recibe los argumentos y, si a este lo abrió el instalador, dónde avisar.
const primary = app.requestSingleInstanceLock(updateSignal ? { updateSignal } : undefined) && remoteArgs?.action !== 'end'
if (!primary) {
  app.quit()
}

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  // Abrir ya en big picture: la ventana nace a pantalla completa, sin pasar por la de escritorio.
  const bp = store.settings.bigPicture
  const bpFullscreen = bp.startIn && bp.fullscreen
  if (bp.startIn) startInBigPicture(bpFullscreen)
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
    fullscreen: bpFullscreen,
    show: false,
    backgroundColor: '#0b0c14',
    title: 'Recomp Launcher',
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: '#e8e6ff', height: 44 },
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  watchBigPicture(mainWindow)
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    launcherStarted('window')
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('http://localhost') && !url.startsWith('file://')) e.preventDefault()
  })

  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.on('second-instance', (_e, argv, _cwd, data) => {
  // La instancia que abrió el instalador se ha encontrado esta abierta: avisa esta por ella.
  if (data && typeof data === 'object' && 'updateSignal' in data) signalForInstance(data.updateSignal)
  const remote = parseRemoteArgs(argv)
  if (remote) {
    handleRemoteArgs(remote)
    return
  }
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

app.whenReady().then(async () => {
  if (!primary) return
  await store.load()
  registerArtProtocol()
  registerIpc()
  createWindow()
  // Abierto por Sunshine: la interfaz lo recoge al cargar (Big Picture y, si se pidió, el juego).
  if (remoteArgs) handleRemoteArgs(remoteArgs)
  startRemote()
  void startupSync()
  // Busca actualizaciones de los recomps cada 30 minutos.
  setInterval(() => void refreshReleases(), 30 * 60_000)
  // Y versiones nuevas del propio launcher: al abrir y cada 6 horas.
  void startLauncherUpdates()
})

app.on('window-all-closed', () => {
  app.quit()
})
