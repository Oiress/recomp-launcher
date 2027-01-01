import { recordEarned } from '@shared/earned'
import type { AchievementsView, CatalogEntry } from '@shared/types'
import { syncEarned } from './cloud'
import { stateChanged } from './events'
import { store } from './store'

/**
 * Apunta los logros que vas consiguiendo (src/shared/earned.ts) cada vez que el launcher los lee, y los guarda: en este
 * PC y, con la nube activada, en tu repositorio privado.
 */

/** Se leen todos los juegos a la vez: se escribe una sola vez. */
const SAVE_DELAY = 300
/** Al cerrar un juego se suben al momento; lo que se ve de otra manera (jugaste por fuera), pasado este rato. */
const SYNC_DELAY = 60_000
const RETRY_DELAY = 10 * 60_000

let saving: NodeJS.Timeout | undefined
let syncing: NodeJS.Timeout | undefined

/** Lo que se acaba de leer de un juego, de cada uno de sus perfiles. Sin su lista no hay nombres: se deja para luego. */
export function noteEarned(entry: CatalogEntry, views: AchievementsView[]): void {
  const listed = views.filter((v) => v.total > 0)
  if (!listed.length) return
  const { games, seen } = store.earned
  const first = !seen.includes(entry.id)
  const before = store.earnedOf(entry.id)
  const after = recordEarned(before, entry, listed, new Date().toISOString(), first)
  if (first) seen.push(entry.id)
  if (after && after !== before) {
    games[entry.id] = after
    syncEarnedLater()
  } else if (!first) return
  clearTimeout(saving)
  saving = setTimeout(() => void store.saveEarned().catch(() => undefined), SAVE_DELAY)
}

/** Junta lo conseguido con lo de la nube. Si no se puede (sin conexión), lo vuelve a intentar más tarde. */
export async function syncEarnedNow(): Promise<void> {
  clearTimeout(syncing)
  try {
    if (await syncEarned()) stateChanged()
  } catch {
    syncEarnedLater(RETRY_DELAY)
  }
}

function syncEarnedLater(delay = SYNC_DELAY): void {
  if (!store.settings.cloud.enabled) return
  clearTimeout(syncing)
  syncing = setTimeout(() => void syncEarnedNow(), delay)
}
