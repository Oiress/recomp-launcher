import type { BrowserWindow } from 'electron'

/**
 * La ventana en big picture: pantalla completa (si el ajuste lo pide) y un zoom que hace
 * que la interfaz mida siempre 720 px lógicos de alto. Así se ve igual en un monitor de
 * 1080p que en una tele 4K: lo que en 1080p mide 16 px se ve de 24.
 */

const BASE_HEIGHT = 720
const MIN_ZOOM = 0.75
const MAX_ZOOM = 4

let active = false
/** La pantalla completa la puso big picture: al salir, se quita. Si ya estaba, se respeta. */
let ownFullscreen = false

/** ¿Está la ventana en big picture? (Al jugar se le dice al juego: `RECOMPLAUNCHER_MODE=bigpicture`.) */
export function inBigPicture(): boolean {
  return active
}

export function bigPictureZoom(contentHeight: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, contentHeight / BASE_HEIGHT))
}

function applyZoom(win: BrowserWindow): void {
  if (win.isDestroyed()) return
  win.webContents.setZoomFactor(active ? bigPictureZoom(win.getContentBounds().height) : 1)
}

export function setBigPicture(win: BrowserWindow, on: boolean, fullscreen: boolean): { fullscreen: boolean } {
  active = on
  if (on) {
    if (fullscreen && !win.isFullScreen()) {
      ownFullscreen = true
      win.setFullScreen(true)
    }
  } else if (ownFullscreen) {
    ownFullscreen = false
    if (win.isFullScreen()) win.setFullScreen(false)
  }
  applyZoom(win)
  return { fullscreen: win.isFullScreen() }
}

/** Pantalla completa a mano (desde la guía de big picture). */
export function setFullScreen(win: BrowserWindow, on: boolean): boolean {
  if (active) ownFullscreen = on
  if (win.isFullScreen() !== on) win.setFullScreen(on)
  return on
}

/** Al abrir el launcher ya en big picture: la ventana nace a pantalla completa (sin parpadeo). */
export function startInBigPicture(fullscreen: boolean): void {
  active = true
  ownFullscreen = fullscreen
}

/** Mantiene el zoom al cambiar el tamaño de la ventana, al entrar y salir de pantalla completa y al recargar. */
export function watchBigPicture(win: BrowserWindow): void {
  const update = (): void => {
    if (active) applyZoom(win)
  }
  win.on('resize', update)
  win.on('enter-full-screen', update)
  win.on('leave-full-screen', update)
  win.webContents.on('did-finish-load', () => applyZoom(win))
}
