// Qué sistema tiene quien visita la web. Todas las páginas llevan los botones de todos, y el CSS pone delante el suyo
// según <html data-so>: así no cambia nada de sitio al abrirlas. Sin JavaScript, el de Windows.
import type { Platform } from '../data/types'

export const SYSTEM: Record<Platform, string> = {
  windows: 'Windows',
  linux: 'Linux y Steam Deck',
  android: 'Android'
}

/** Va dentro de la página, antes que nada. `data-espera`: la lista de juegos llega filtrada en la dirección. */
export const BOOT = `(()=>{const r=document.documentElement,n=navigator,p=((n.userAgentData||{}).platform||n.platform||'')+' '+n.userAgent;r.dataset.so=/android/i.test(p)?'android':/windows|win32|win64/i.test(p)?'windows':/cros/i.test(p)?'otro':/linux/i.test(p)?'linux':'otro';if(/[?&](consola|sistema|orden|q)=/.test(location.search))r.dataset.espera=''})()`
