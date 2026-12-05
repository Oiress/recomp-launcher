import { join } from 'node:path'
import { app, BrowserWindow, shell } from 'electron'
import { registerArtProtocol, registerArtScheme } from './art'
import { refreshReleases, registerIpc, startupSync } from './ipc'
import { startLauncherUpdates } from './selfupdate'
import { store } from './store'

app.setName('Recomp Launcher')
registerArtScheme()

if (!app.requestSingleInstanceLock()) {
  app.quit()
}

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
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

  mainWindow.once('ready-to-show', () => mainWindow?.show())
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

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

app.whenReady().then(async () => {
  await store.load()
  registerArtProtocol()
  registerIpc()
  createWindow()
  void startupSync()
  // Busca actualizaciones de los recomps cada 30 minutos.
  setInterval(() => void refreshReleases(), 30 * 60_000)
  // Y versiones nuevas del propio launcher: al abrir y cada 6 horas.
  void startLauncherUpdates()
})

app.on('window-all-closed', () => {
  app.quit()
})
