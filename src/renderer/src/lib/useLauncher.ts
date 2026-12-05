import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppState, TaskState } from '@shared/types'
import { api } from './api'

export interface Toast {
  id: number
  level: 'info' | 'success' | 'error'
  message: string
}

/** Estado de la app, sincronizado con el proceso principal por eventos. */
export function useLauncher() {
  const [state, setState] = useState<AppState | null>(null)
  const [tasks, setTasks] = useState<Record<string, TaskState>>({})
  const [toasts, setToasts] = useState<Toast[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)
  const timer = useRef<number | null>(null)
  const toastId = useRef(1)

  const reload = useCallback(async () => {
    try {
      const s = await api.getState()
      setState(s)
      setTasks(s.tasks)
      setLoadError(null)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  const notify = useCallback((level: Toast['level'], message: string) => {
    const id = toastId.current++
    setToasts((t) => [...t.slice(-3), { id, level, message }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), level === 'error' ? 9000 : 5000)
  }, [])

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  useEffect(() => {
    void reload()
    const off = window.rl.onEvent((evt) => {
      switch (evt.type) {
        case 'state':
        case 'session-ended':
          if (timer.current) window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => void reload(), 80)
          break
        case 'task':
          setTasks((t) => {
            const next = { ...t }
            if (evt.task) next[evt.gameId] = evt.task
            else delete next[evt.gameId]
            return next
          })
          break
        case 'toast':
          notify(evt.level, evt.message)
          break
        case 'launcher-update':
          // Llega a menudo mientras se descarga: solo cambia este dato, sin recargar todo.
          setState((s) => (s ? { ...s, launcherUpdate: evt.update ?? undefined } : s))
          break
      }
    })
    return off
  }, [reload, notify])

  return { state, tasks, toasts, notify, dismissToast, reload, loadError }
}

/** Ejecuta una acción mostrando el error como aviso si falla. */
export function useAction(notify: (level: Toast['level'], message: string) => void) {
  return useCallback(
    async <T,>(fn: () => Promise<T>, success?: string): Promise<T | undefined> => {
      try {
        const r = await fn()
        if (success) notify('success', success)
        return r
      } catch (err) {
        notify('error', err instanceof Error ? err.message : String(err))
        return undefined
      }
    },
    [notify]
  )
}
