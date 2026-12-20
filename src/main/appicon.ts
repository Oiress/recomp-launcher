import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import icon from './assets/recomp-launcher-icon.png?asset'
import { paths } from './paths'

/**
 * El icono del launcher en un fichero que se queda: en Linux, los .desktop (el acceso directo de un juego sin
 * carátula y el del inicio de sesión) apuntan a él. El que va dentro del AppImage está en una carpeta que solo
 * existe mientras el launcher está abierto.
 */
export function launcherIconFile(): string | undefined {
  try {
    const out = join(paths.userData(), 'icons', 'recomp-launcher.png')
    const data = readFileSync(icon)
    if (!existsSync(out) || !readFileSync(out).equals(data)) {
      mkdirSync(join(out, '..'), { recursive: true })
      writeFileSync(out, data)
    }
    return out
  } catch {
    return undefined
  }
}
