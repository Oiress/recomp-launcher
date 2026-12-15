import { BrowserWindow } from 'electron'
import type { LauncherEvent, TaskState } from '@shared/types'

/** Canal de eventos hacia la interfaz y registro de tareas en curso. */

export const tasks: Record<string, TaskState> = {}
const controllers: Record<string, AbortController> = {}

export function emit(evt: LauncherEvent): void {
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed()) w.webContents.send('rl:event', evt)
  }
}

type ToastLevel = 'info' | 'success' | 'error'
const toastListeners: ((level: ToastLevel, message: string) => void)[] = []

/** Avisa también al proceso principal de cada aviso (con la ventana escondida, salen como avisos de Windows). */
export function onToast(fn: (level: ToastLevel, message: string) => void): void {
  toastListeners.push(fn)
}

export function toast(level: ToastLevel, message: string): void {
  emit({ type: 'toast', level, message })
  for (const fn of toastListeners) fn(level, message)
}

const stateListeners: (() => void)[] = []

/** Avisa también al proceso principal cuando algo cambia (p. ej. poner al día tus juegos en Sunshine). */
export function onStateChanged(fn: () => void): void {
  stateListeners.push(fn)
}

export function stateChanged(): void {
  emit({ type: 'state' })
  for (const fn of stateListeners) fn()
}

let lastTaskEmit: Record<string, number> = {}
const trailing: Record<string, ReturnType<typeof setTimeout>> = {}
const TASK_INTERVAL = 120

export function setTask(task: TaskState, force = false): void {
  tasks[task.gameId] = task
  const now = Date.now()
  const wait = TASK_INTERVAL - (now - (lastTaskEmit[task.gameId] ?? 0))
  if (!force && wait > 0) {
    // Sin perder el último estado: se envía en cuanto toca.
    if (!trailing[task.gameId])
      trailing[task.gameId] = setTimeout(() => {
        delete trailing[task.gameId]
        const latest = tasks[task.gameId]
        if (!latest) return
        lastTaskEmit[task.gameId] = Date.now()
        emit({ type: 'task', task: latest, gameId: task.gameId })
      }, wait)
    return
  }
  clearTimeout(trailing[task.gameId])
  delete trailing[task.gameId]
  lastTaskEmit[task.gameId] = now
  emit({ type: 'task', task, gameId: task.gameId })
}

export function endTask(gameId: string): void {
  clearTimeout(trailing[gameId])
  delete trailing[gameId]
  delete tasks[gameId]
  delete controllers[gameId]
  lastTaskEmit = { ...lastTaskEmit, [gameId]: 0 }
  emit({ type: 'task', task: null, gameId })
}

export function busy(gameId: string): boolean {
  return !!tasks[gameId]
}

export function abortControllerFor(gameId: string): AbortController {
  const c = new AbortController()
  controllers[gameId] = c
  return c
}

export function cancelTask(gameId: string): boolean {
  const c = controllers[gameId]
  if (!c) return false
  c.abort()
  return true
}
