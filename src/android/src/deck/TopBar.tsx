// La cabecera del modo Deck, igual en todas las pantallas, como la de big picture: en el centro, la barra de
// secciones, con LB y RB a los lados; a la derecha, el menú (Start) y la hora; a la izquierda, las
// instalaciones en marcha y, con el dedo, volver. Subiendo con la cruceta se llega a ella, por la sección
// en la que estás.
import { useEffect, useState } from 'react'
import { useBindings } from '@renderer/bigpicture/keys'
import type { PadFamily } from '@renderer/lib/gamepad'
import { Icon } from '../components/ui'
import { TABS, type Tab } from '../lib/nav'
import { Glyph } from './Glyph'
import { leaveDeck } from './Menu'

export function TopBar({
  tab,
  family,
  remote,
  inGame,
  covered,
  jobs,
  onTab,
  onBack,
  onMenu
}: {
  tab: Tab
  family: PadFamily
  /** El mando de la tele no tiene LB ni RB. */
  remote: boolean
  /** Con la ficha de un juego abierta, LB y RB son de sus pestañas. */
  inGame: boolean
  /** Con el menú abierto, encima. */
  covered: boolean
  /** Cuántas instalaciones hay en marcha. */
  jobs: number
  onTab: (t: Tab) => void
  onBack: () => void
  onMenu: () => void
}) {
  // Lo que hace Ⓐ en cada botón va en su `data-do`; hacerlo, lo hace su clic.
  const ref = useBindings<HTMLElement>({ a: { label: (el) => el.closest<HTMLElement>('[data-do]')?.dataset.do, run: () => false } })
  return (
    <header className="dk-top" ref={ref} inert={covered ? true : undefined} data-nav-wall="x" data-nav-entry="">
      <div className="dk-top__side">
        {(inGame || tab !== 'library') && (
          <button type="button" className="dk-round dk-back" data-nav-skip="" aria-label="Atrás" onClick={onBack}>
            <Icon name="back" />
          </button>
        )}
        {jobs > 0 && (
          <span className="dk-jobs" role="status" aria-label={jobs === 1 ? '1 instalación en marcha' : `${jobs} instalaciones en marcha`}>
            <Icon name="download" size={16} /> {jobs}
          </span>
        )}
      </div>

      <nav className={inGame ? 'dk-bar is-quiet' : 'dk-bar'} aria-label="Secciones">
        {!remote && <Glyph b="lb" family={family} />}
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`dk-sec dk-sec--${t.id}`}
            data-do="Abrir"
            aria-label={t.label}
            aria-current={t.id === tab ? 'page' : undefined}
            data-nav-active={t.id === tab ? '' : undefined}
            onClick={() => onTab(t.id)}
          >
            <Icon name={t.icon} />
            <span className="dk-sec__label">{t.label}</span>
          </button>
        ))}
        {/* No es una sección: va un poco aparte, como salir en big picture. De pie no cabe, y está en el menú. */}
        <button type="button" className="dk-sec dk-sec--touch" data-do="Usar" aria-label="Usar la interfaz táctil" onClick={leaveDeck}>
          <Icon name="phone" />
          <span className="dk-sec__label">Usar la interfaz táctil</span>
        </button>
        {!remote && <Glyph b="rb" family={family} />}
      </nav>

      <div className="dk-top__side dk-top__side--end">
        <button type="button" className="dk-round" data-do="Abrir" aria-label="Menú" onClick={onMenu}>
          <Icon name="menu" />
        </button>
        <Clock />
      </div>
    </header>
  )
}

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(t)
  }, [])
  return <span className="dk-clock">{now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
}
