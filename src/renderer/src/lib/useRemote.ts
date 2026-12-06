import { useCallback, useEffect, useRef } from 'react'
import type { RemoteSession } from '@shared/types'
import { api } from './api'

interface RemoteHooks {
  /** La sesión que trae el estado (el launcher pudo abrirse ya en remoto, lanzado por Sunshine). */
  session: RemoteSession | undefined
  setBigPicture: (on: boolean, source: 'user' | 'remote') => void
  /** Abrir un juego con el flujo normal (nube, preparar, elegir ejecutable). */
  play: (id: string) => unknown
}

/**
 * Jugar desde Android. Al empezar una sesión en Moonlight, el launcher entra en Big Picture y, si se abrió
 * un juego concreto, lo lanza. Al cerrarla, sale de Big Picture solo si entró por el remoto.
 */
export function useRemoteSession({ session, setBigPicture, play }: RemoteHooks): void {
  const hooks = useRef({ setBigPicture, play })
  hooks.current = { setBigPicture, play }
  // La sesión ya atendida (por su hora de inicio): llega por el evento y otra vez con el estado.
  const handled = useRef<number | undefined>(undefined)

  const apply = useCallback(async (s: RemoteSession) => {
    if (s.active) {
      if (handled.current === s.since) return
      handled.current = s.since
      hooks.current.setBigPicture(true, 'remote')
      const id = await api.remoteTakePlay().catch(() => null)
      if (id) await hooks.current.play(id)
    } else if (handled.current !== undefined) {
      handled.current = undefined
      hooks.current.setBigPicture(false, 'remote')
    }
  }, [])

  const active = session?.active
  const since = session?.since
  useEffect(() => {
    if (active !== undefined) void apply({ active, since })
  }, [active, since, apply])

  useEffect(
    () =>
      window.rl.onEvent((evt) => {
        if (evt.type === 'remote') void apply(evt.session)
      }),
    [apply]
  )
}
