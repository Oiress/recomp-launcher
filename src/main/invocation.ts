import { app } from 'electron'
import type { LauncherInvocation } from './remotecore'

/**
 * Cómo se vuelve a abrir este launcher desde fuera (Sunshine, un acceso directo, el inicio de Windows): su
 * ejecutable y, sin empaquetar, la carpeta de la app; con su perfil si no es el de siempre.
 */
export function launcherInvocation(): LauncherInvocation {
  return {
    exe: process.execPath,
    // Sin empaquetar (npm run dev, pruebas), Electron necesita la carpeta de la app.
    appPath: app.isPackaged ? undefined : app.getAppPath(),
    // Con un perfil que no es el de siempre (pruebas), hay que abrir ese.
    userDataDir: process.argv.some((a) => /^--user-data-dir(=|$)/.test(a)) ? app.getPath('userData') : undefined
  }
}
