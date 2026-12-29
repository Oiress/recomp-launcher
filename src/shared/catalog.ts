import type { AndroidCatalogFile, AndroidEntry } from './android'
import type { CatalogEntry, CatalogFile } from './types'

/** Los números de una versión, sin la «v» ni lo que va detrás de un guion («v0.6.0-beta.1» → [0, 6, 0]). */
function numbers(version: string): number[] {
  return version
    .trim()
    .replace(/^v/i, '')
    .split(/[-+]/)[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
}

/** `version` es `min` o una más nueva. */
export function atLeast(version: string, min: string): boolean {
  const a = numbers(version)
  const b = numbers(min)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0)
    if (d) return d > 0
  }
  return true
}

/**
 * Las entradas del catálogo curado que sabe usar esta versión del launcher: las de `recomps` y las de cada grupo de
 * `fromLauncher` cuya versión ya es la tuya o una anterior. Si un id está en los dos sitios, manda el de `recomps`.
 */
export function curatedRecomps(file: CatalogFile, launcherVersion: string): CatalogEntry[] {
  const recomps = Array.isArray(file.recomps) ? file.recomps : []
  const ids = new Set(recomps.map((e) => e.id))
  const extra: CatalogEntry[] = []
  for (const group of Array.isArray(file.fromLauncher) ? file.fromLauncher : []) {
    if (typeof group?.version !== 'string' || !Array.isArray(group.recomps) || !atLeast(launcherVersion, group.version)) continue
    for (const e of group.recomps) {
      if (!e?.id || ids.has(e.id)) continue
      ids.add(e.id)
      extra.push(e)
    }
  }
  return extra.length ? [...recomps, ...extra] : recomps
}

/**
 * Las fichas del catálogo de Android que sabe usar esta versión de la app: las de `games` y las de cada grupo de
 * `fromApp` cuya versión ya es la suya o una anterior. Si un id está en los dos sitios, lo que diga la de `fromApp`
 * completa la de `games`: las apps de antes ven el juego como estaba, y las nuevas, con lo que ya saben usar.
 */
export function curatedAndroidGames(file: AndroidCatalogFile, appVersion: string): AndroidEntry[] {
  const games = Array.isArray(file.games) ? [...file.games] : []
  const at = new Map<string | undefined, number>(games.map((e, i) => [e?.id, i]))
  for (const group of Array.isArray(file.fromApp) ? file.fromApp : []) {
    if (typeof group?.version !== 'string' || !Array.isArray(group.games) || !atLeast(appVersion, group.version)) continue
    for (const e of group.games) {
      if (!e?.id) continue
      const i = at.get(e.id)
      if (i === undefined) at.set(e.id, games.push(e as AndroidEntry) - 1)
      else games[i] = { ...games[i], ...e }
    }
  }
  return games
}
