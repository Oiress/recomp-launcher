// Qué pasa con las partidas al desinstalar un juego del móvil y qué dice su ficha para no perderlas.
// Sin Capacitor, para probarlo con Node.
import type { AndroidEntry } from '@shared/android'

/**
 * - `kept`: están fuera de la app y se quedan;
 * - `lost`: se borran con ella;
 * - `maybe`: el juego puede guardar dentro o fuera, según cómo lo tenga el jugador;
 * - `unknown`: el catálogo no dice dónde guarda.
 */
export type SavesFate = 'kept' | 'lost' | 'maybe' | 'unknown'

/** Si esa ruta se queda: el almacenamiento compartido, menos lo que Android borra con la app (Android/data, media y obb). */
const stays = (path: string): boolean => path.startsWith('{storage}') && !/^\{storage\}\/Android\/(data|media|obb)\//i.test(path)

/** Qué pasa con las partidas al desinstalar, según dónde las guarda el juego. */
export function savesOnUninstall(entry: AndroidEntry): { fate: SavesFate; text: string } {
  const saves = entry.saves ?? []
  const outside = saves.filter(stays)
  if (!saves.length) return { fate: 'unknown', text: 'Si guarda las partidas dentro de la app, se borrarán con ella.' }
  if (outside.length === saves.length) {
    const where = outside[0].replace(/^\{storage\}\/?/, '').split('/').slice(0, 2).join('/')
    return { fate: 'kept', text: `Sus partidas están fuera de la app${where && !where.includes('<') ? ` (en ${where})` : ''}, así que no se pierden.` }
  }
  if (!outside.length) return { fate: 'lost', text: 'Sus partidas están dentro de la app y se borrarán con ella.' }
  return { fate: 'maybe', text: 'Según cómo lo tengas configurado, sus partidas pueden estar dentro de la app y borrarse con ella.' }
}

/**
 * Lo que la ficha dice para no perder las partidas: el paso que habla de desinstalar o, si no, la frase de
 * sus notas. De esa frase, solo lo que hay que hacer («expórtalas antes desde…»), si lo dice. Una frase que
 * solo repite que se borran no sale, salvo si explica cuándo (`maybe`).
 */
export function keepHint(entry: AndroidEntry): string | undefined {
  const step = entry.setup?.find((t) => /desinstal/i.test(t) && /exporta|guarda|copia/i.test(t))
  if (step) return step
  const lines = (entry.notes ?? '').split(/(?<=\.)\s+/)
  const i = lines.findIndex((t) => /desinstal/i.test(t) && /borra/i.test(t))
  if (i < 0) return undefined
  const line = lines[i]
  const colon = line.indexOf(': ')
  const how = colon < 0 ? '' : line.slice(colon + 2)
  if (/antes|exp[oó]rta/i.test(how)) return how[0].toUpperCase() + how.slice(1)
  const next = lines[i + 1] ?? ''
  if (/^(antes|copia antes)\b/i.test(next)) return next
  return /copia|salva/i.test(line) || savesOnUninstall(entry).fate === 'maybe' ? line : undefined
}
