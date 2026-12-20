import { useCallback } from 'react'
import { todayKey } from '@shared/completed'
import { forgeName } from '@shared/forge'
import type { GameView, TaskState } from '@shared/types'
import { api } from './api'
import { celebrate } from './celebrate'
import { useApp } from './context'
import { downloadsFor } from './os'

/**
 * Acciones de un juego que piden confirmación (forzar cierre, desinstalar, quitar) y las de «Completados».
 * Las usan la ficha de escritorio y big picture: los mismos textos y el mismo cuidado.
 */
export function useGameActions() {
  const { run, confirm } = useApp()

  const forceClose = useCallback(
    async (g: GameView) => {
      const c = await confirm({
        title: `¿Forzar el cierre de ${g.entry.name}?`,
        body: 'Úsalo solo si el juego se ha quedado colgado. Lo que no hayas guardado dentro del juego se pierde. Después se hace la copia de tus partidas, como al cerrar.',
        confirmLabel: 'Forzar cierre',
        danger: true
      })
      if (c.ok) await run(() => api.forceClose(g.entry.id))
    },
    [run, confirm]
  )

  const uninstall = useCallback(
    async (g: GameView) => {
      const inst = g.installed
      if (!inst) return
      const adopted = !!inst.adopted
      const c = await confirm({
        title: `¿Desinstalar ${g.entry.name}?`,
        body: adopted
          ? 'Esta carpeta la incorporaste tú, así que no se borra nada: solo deja de aparecer como instalada. Antes se hace una copia de tus partidas.'
          : 'Antes se hace una copia de tus partidas, que seguirá disponible aquí.',
        confirmLabel: 'Desinstalar',
        danger: true,
        checkbox: adopted ? undefined : 'Borrar también los archivos del juego'
      })
      if (c.ok) await run(() => api.uninstall(g.entry.id, c.checked), 'Desinstalado.')
    },
    [run, confirm]
  )

  const removeFromLibrary = useCallback(
    async (g: GameView) => {
      const c = await confirm({
        title: `¿Quitar ${g.entry.name} de tu biblioteca?`,
        body: 'Podrás volver a añadirlo desde Descubrir.',
        confirmLabel: 'Quitar',
        danger: true
      })
      if (c.ok) await run(() => api.removeEntry(g.entry.id), 'Quitado de tu biblioteca.')
    },
    [run, confirm]
  )

  const cancelTask = useCallback((g: GameView) => run(() => api.cancel(g.entry.id)), [run])

  /** Lo marca como completado, con el día de hoy (se cambia luego en su apunte), y lo celebra. */
  const markCompleted = useCallback(
    async (g: GameView) => {
      const ok = await run(async () => {
        await api.setCompleted(g.entry.id, todayKey())
        return true
      })
      if (ok) celebrate(g.entry.name)
    },
    [run]
  )

  /** Lo quita de completados: se pierden el día y lo que llevabas jugado entonces. */
  const unmarkCompleted = useCallback(
    async (c: { id: string; name: string }) => {
      const r = await confirm({
        title: `¿Quitar ${c.name} de completados?`,
        body: 'Se borran el día en que lo terminaste y lo que llevabas jugado entonces. Puedes volver a marcarlo cuando quieras.',
        confirmLabel: 'Quitar de completados',
        danger: true
      })
      if (r.ok) await run(() => api.setCompleted(c.id, null), 'Quitado de completados.')
    },
    [run, confirm]
  )

  return { forceClose, uninstall, removeFromLibrary, cancelTask, markCompleted, unmarkCompleted }
}

/**
 * Falta prepararlo con tu copia. También cuando además hay una versión nueva: el estado dice
 * entonces «update-available» (para no perder el aviso de actualizar), pero lo primero que hace
 * falta es preparar: «Jugar» solo llevaría a la preparación.
 */
export function needsSetup(g: GameView): boolean {
  return g.status === 'needs-setup' || (g.status === 'update-available' && !!g.manifest?.needsPrepare)
}

/** El estado para pintarlo (el color de la etiqueta): si falta prepararlo, manda sobre la versión nueva. */
export function statusKind(g: GameView): string {
  return g.running ? 'running' : needsSetup(g) ? 'needs-setup' : g.status
}

/** En una frase, cómo está el juego (para big picture y la leyenda). */
export function statusText(g: GameView, task?: TaskState): string {
  if (task) return task.label
  if (g.running) return 'Jugando ahora'
  switch (g.status) {
    case 'needs-setup':
      return 'Falta prepararlo con tu copia del juego'
    case 'update-available':
      return needsSetup(g) ? `Falta prepararlo · versión ${g.latest?.version ?? 'nueva'} disponible` : `Versión ${g.latest?.version ?? 'nueva'} disponible`
    case 'installed':
      return 'Listo para jugar'
    case 'busy':
    case 'running':
      return 'Un momento…'
    default:
      return g.latest?.asset ? 'Sin instalar' : g.releaseChecked ? `Sin descarga para ${downloadsFor()}` : `Consultando ${forgeName(g.entry)}…`
  }
}
