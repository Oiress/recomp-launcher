import { resolve, sep } from 'node:path'

/**
 * Qué carpetas puede vaciar una acción `clear` del manifiesto. El manifiesto lo escribe el proyecto
 * del juego, así que no basta con que la ruta salga de él: el launcher la limita.
 */

export interface ClearRoots {
  /** AppData, LocalAppData y Documentos: dentro, solo a dos niveles o más (la carpeta de un programa y algo suyo). */
  data: string[]
  /** Carpetas compartidas que nunca se vacían: Temp, Microsoft, Packages, Programs, la del launcher. */
  shared: string[]
}

/** «..» en la ruta de una carpeta del manifiesto o en la subcarpeta de `clear`: se saldría de lo declarado. */
export function escapes(parts: string[]): boolean {
  return parts.some((p) => p.replace(/\\/g, '/').split('/').includes('..'))
}

/**
 * ¿Se puede vaciar `target`? Dentro de la carpeta del juego (no ella misma), o dentro de una carpeta
 * de datos a dos niveles o más y fuera de las compartidas.
 */
export function clearAllowed(target: string, installDir: string, roots: ClearRoots): boolean {
  const t = resolve(target).toLowerCase()
  const depthIn = (root: string): number => {
    const r = resolve(root).toLowerCase()
    return t.startsWith(r + sep) ? t.slice(r.length + 1).split(sep).filter(Boolean).length : -1
  }
  if (depthIn(installDir) >= 1) return true
  if (roots.shared.some((s) => depthIn(s) >= 0 || t === resolve(s).toLowerCase())) return false
  return roots.data.some((d) => depthIn(d) >= 2)
}
