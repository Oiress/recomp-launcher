// Las direcciones de la web. Todas llevan delante su carpeta (/recomp-launcher/): se publica dentro de oiress.github.io.
import type { Platform } from '../data/types'

const base = import.meta.env.BASE_URL

export const REPO = 'https://github.com/Oiress/recomp-launcher'

export const link = {
  home: base,
  games: base + 'juegos/',
  console: (id: string) => `${base}juegos/?consola=${id}`,
  game: (id: string) => `${base}juegos/${id}/`,
  install: base + 'instalar/',
  steps: (so: Platform) => `${base}instalar/#${so}`,
  /** Un fichero de la web («capturas/biblioteca-760.webp»). */
  file: (path: string) => base + path
}
