import { createContext, useContext } from 'react'
import type { AppState, TaskState } from '@shared/types'
import type { Toast } from './useLauncher'

export type ViewId = 'library' | 'discover' | 'cloud' | 'settings'
export type SheetTab = 'saves' | 'achievements' | 'mods' | 'versions' | 'settings' | 'manage'

export interface ConfirmOptions {
  title: string
  body?: string
  confirmLabel: string
  danger?: boolean
  /** Casilla opcional (p. ej. «Borrar también los archivos»). */
  checkbox?: string
}

export interface ConfirmResult {
  ok: boolean
  checked: boolean
}

export interface AppCtx {
  state: AppState
  tasks: Record<string, TaskState>
  notify: (level: Toast['level'], message: string) => void
  run: <T>(fn: () => Promise<T>, success?: string) => Promise<T | undefined>
  reload: () => Promise<void>
  play: (id: string, cloudChoice?: 'cloud' | 'local', action?: string) => Promise<void>
  install: (id: string) => Promise<void>
  openSetup: (id: string) => void
  openAdopt: (id: string) => void
  openSheet: (id: string, tab?: SheetTab) => void
  openAdd: (initial?: string) => void
  /** La versión nueva del launcher: notas, descarga y reinicio. */
  openLauncherUpdate: () => void
  confirm: (opts: ConfirmOptions) => Promise<ConfirmResult>
  /** Cambia de sección; en la biblioteca puede seleccionar un juego (por id o repo). */
  goTo: (view: ViewId, select?: string) => void
}

export const AppContext = createContext<AppCtx | null>(null)

export function useApp(): AppCtx {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('AppContext no disponible')
  return ctx
}

export function errMsg(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}
