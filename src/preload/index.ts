import { contextBridge, ipcRenderer } from 'electron'
import type { LauncherEvent } from '@shared/types'

/** Puente seguro entre la interfaz y el proceso principal. */

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

async function call<T>(channel: string, ...args: unknown[]): Promise<T> {
  const r = (await ipcRenderer.invoke(channel, ...args)) as Result<T>
  if (!r.ok) throw new Error(r.error)
  return r.value
}

const api = {
  call,
  /** El sistema (win32, linux…): la interfaz cambia algunos textos y esconde lo que en él no hay. */
  platform: process.platform as string,
  onEvent(cb: (evt: LauncherEvent) => void): () => void {
    const listener = (_e: unknown, evt: LauncherEvent): void => cb(evt)
    ipcRenderer.on('rl:event', listener)
    return () => ipcRenderer.removeListener('rl:event', listener)
  }
}

contextBridge.exposeInMainWorld('rl', api)

export type PreloadApi = typeof api
