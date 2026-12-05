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

export function toast(level: 'info' | 'success' | 'error', message: string): void {
  emit({ type: 'toast', level, message })
}

export function stateChanged(): void {
  emit({ type: 'state' })
}

let lastTaskEmit: Record<string, number> = {}

export function setTask(task: TaskState, force = false): void {
  tasks[task.gameId] = task
  const now = Date.now()
  if (!force && now - (lastTaskEmit[task.gameId] ?? 0) < 120) return
  lastTaskEmit[task.gameId] = now
  emit({ type: 'task', task, gameId: task.gameId })
}

export function endTask(gameId: string): void {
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
