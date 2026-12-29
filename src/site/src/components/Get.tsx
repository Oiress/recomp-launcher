import type { Download, LauncherInfo } from '../data/types'
import { link } from '../lib/links'
import { SYSTEM } from '../lib/system'
import { size } from '../lib/text'
import { SystemIcon } from './Icons'

/**
 * Los botones de descarga, uno por sistema. El del tuyo va delante y con el color del juego: lo decide el CSS, con
 * <html data-so>, así que valen también sin JavaScript.
 */
export function Get({ downloads, hrefOf, onGet }: { downloads: Download[]; hrefOf?: (d: Download) => string; onGet?: (e: React.MouseEvent, d: Download) => void }) {
  return (
    <div className="gets">
      {downloads.map((d) => (
        <a key={d.platform} className={`btn get get--${d.platform}`} href={hrefOf?.(d) ?? d.url} onClick={(e) => onGet?.(e, d)}>
          <SystemIcon id={d.platform} size={20} />
          <span>
            <span className="get__long">Descargar para </span>
            {SYSTEM[d.platform]}
          </span>
        </a>
      ))}
    </div>
  )
}

/** Un clic normal, sin teclas que lo abran en otra pestaña. */
const plainClick = (e: React.MouseEvent): boolean => e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey

/**
 * Los del launcher: descargan el fichero desde la página de instalar, donde quedan a la vista los pasos que vienen
 * después. Sin JavaScript, o en otra pestaña, el fichero directamente.
 */
export function GetLauncher({ launcher, here }: { launcher: LauncherInfo; here?: boolean }) {
  return (
    <Get
      downloads={launcher.downloads}
      onGet={(e, d) => {
        if (here || !plainClick(e)) return
        e.preventDefault()
        location.assign(`${link.install}?descarga=${d.platform}`)
      }}
    />
  )
}

/** Lo que hay que saber del fichero de tu sistema, en una línea. */
export function LauncherFacts({ launcher }: { launcher: LauncherInfo }) {
  const NEEDS = { windows: 'Windows 10 u 11 de 64 bits', linux: 'AppImage de 64 bits', android: 'Android 8 o más nuevo' }
  return (
    <p className="datos">
      Versión {launcher.version}
      {launcher.downloads.map((d) => (
        <span key={d.platform} className={`so so--${d.platform}`}>
          <span>{size(d.size)}</span>
          <span>{NEEDS[d.platform]}</span>
        </span>
      ))}
    </p>
  )
}
