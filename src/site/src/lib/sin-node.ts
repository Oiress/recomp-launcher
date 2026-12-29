// platformcore.ts es del proceso principal del launcher. De él, la web solo usa qué fichero de una release es el de Linux,
// que no toca el disco: en el navegador, sus imports de Node se quedan en esto (ver vite.site.config.mts).
const none = (): never => {
  throw new Error('Esto no existe en el navegador.')
}
export const readdir = none
export const readFile = none
export const stat = none
export const basename = none
export const join = none
export const posix = { join: none }
