import { useEffect, useState } from 'react'
import { BatteryCharging, BatteryFull, BatteryLow, BatteryMedium, CircleArrowUp, LoaderCircle, Play, Power, Trophy, UserRound, Wifi, WifiOff, type LucideIcon } from 'lucide-react'
import type { GameView, PlatformInfo } from '@shared/types'
import { sectionsFor } from '../components/Chrome'
import { launcherUpdateLabel } from '../components/LauncherUpdate'
import { artUrl } from '../lib/art'
import { useApp, type ViewId } from '../lib/context'
import { useBpInput } from './context'
import { Glyph } from './Glyph'
import { useBindings } from './keys'

/** Las secciones de big picture: las del escritorio y «Completados», que aquí tiene pantalla propia. */
export type SectionId = ViewId | 'completed'

export interface Section {
  id: SectionId
  label: string
  Icon: LucideIcon
}

export function bpSections(os?: PlatformInfo['os']): Section[] {
  return sectionsFor(os).flatMap((s): Section[] => (s.id === 'discover' ? [s, { id: 'completed', label: 'Completados', Icon: Trophy }] : [s]))
}

/**
 * La cabecera, igual en todas las pantallas: tu cuenta a la izquierda; en el centro exacto, la barra de
 * secciones; a la derecha, la conexión, la batería y la hora y, si pasa algo, un solo botón con lo más
 * importante (el juego abierto, una tarea o la versión nueva): la guía lo enseña todo. LB y RB pasan de
 * sección desde cualquier sitio; subiendo con la cruceta se llega a la barra, por la sección en la que estás.
 */
export function TopBar({
  sections,
  current,
  onPick,
  onExit,
  inGame,
  filtered,
  running,
  tasks,
  onGuide
}: {
  sections: Section[]
  current: SectionId
  onPick: (id: SectionId) => void
  onExit: () => void
  /** Con la ficha de un juego abierta, LB y RB son de sus pestañas. */
  inGame: boolean
  /** La biblioteca enseña solo los instalados. */
  filtered: boolean
  running?: GameView
  /** Cuántas tareas hay en marcha. */
  tasks: number
  onGuide: () => void
}) {
  const { state, openLauncherUpdate } = useApp()
  const { family, input } = useBpInput()
  const kind = input === 'mouse' ? 'pad' : input
  const gh = state.github
  const lu = state.launcherUpdate
  // Lo que hace A en cada botón va en su `data-do`; hacerlo, lo hace su clic.
  const ref = useBindings<HTMLElement>({ a: { label: (el) => el.closest<HTMLElement>('[data-do]')?.dataset.do, run: () => false } })
  return (
    <header className="bp-top" ref={ref} data-nav-group="" data-nav-entry="active" data-nav-wall="x">
      <div className="bp-top__side">
        <button type="button" className="bp-account" data-do="Nube" aria-label={gh.connected ? `Cuenta de GitHub: ${gh.login}` : 'Conectar GitHub'} onClick={() => onPick('cloud')}>
          {gh.connected && gh.avatarUrl ? <img src={artUrl(gh.avatarUrl)} alt="" draggable={false} /> : <UserRound size={26} />}
          {!gh.connected && <span className="bp-account__warn" />}
        </button>
        {filtered && <span className="bp-top__filter">Solo instalados</span>}
      </div>

      <nav className={inGame ? 'bp-bar is-quiet' : 'bp-bar'} aria-label="Secciones">
        <Glyph b="lb" family={family} input={kind} />
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`bp-sec bp-sec--${s.id}`}
            data-do="Abrir"
            aria-label={s.label}
            aria-current={s.id === current ? 'page' : undefined}
            // Mientras el contenido carga y no tiene nada que enfocar, el foco espera aquí.
            data-nav-default={s.id === current ? '' : undefined}
            onClick={() => onPick(s.id)}
          >
            <s.Icon size={23} strokeWidth={2.2} />
            <span className="bp-sec__label">{s.label}</span>
          </button>
        ))}
        <button type="button" className="bp-sec bp-sec--exit" data-do="Salir" aria-label="Salir de big picture" onClick={onExit}>
          <Power size={23} strokeWidth={2.2} />
          <span className="bp-sec__label">Salir de big picture</span>
        </button>
        <Glyph b="rb" family={family} input={kind} />
      </nav>

      <div className="bp-top__side bp-top__side--end">
        {running ? (
          <button type="button" className="bp-now bp-now--live" data-do="Guía" aria-label={`Jugando ahora: ${running.entry.name}`} onClick={onGuide}>
            <Play size={17} fill="currentColor" />
          </button>
        ) : tasks > 0 ? (
          <button type="button" className="bp-now" data-do="Guía" aria-label={tasks === 1 ? '1 tarea en marcha' : `${tasks} tareas en marcha`} onClick={onGuide}>
            <LoaderCircle size={20} className="spin" />
          </button>
        ) : lu ? (
          <button type="button" className="bp-now bp-now--update" data-do="Ver" aria-label={launcherUpdateLabel(lu)} onClick={openLauncherUpdate}>
            <CircleArrowUp size={21} />
          </button>
        ) : null}
        <Net />
        <Battery />
        <Clock />
      </div>
    </header>
  )
}

interface BatteryInfo {
  level: number
  charging: boolean
  addEventListener: (type: string, fn: () => void) => void
  removeEventListener: (type: string, fn: () => void) => void
}

/**
 * La batería, como en la Switch, en portátiles y consolas portátiles (la Steam Deck, por ejemplo).
 * En un PC de sobremesa Chromium dice «cargando, al 100 %» y no se enseña.
 */
function Battery() {
  const [b, setB] = useState<{ level: number; charging: boolean } | null>(null)
  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryInfo> }
    if (!nav.getBattery) return
    let alive = true
    let bat: BatteryInfo | null = null
    const read = () => bat && alive && setB({ level: bat.level, charging: bat.charging })
    void nav.getBattery().then((x) => {
      bat = x
      read()
      for (const ev of ['levelchange', 'chargingchange']) x.addEventListener(ev, read)
    })
    return () => {
      alive = false
      for (const ev of ['levelchange', 'chargingchange']) bat?.removeEventListener(ev, read)
    }
  }, [])
  if (!b || (b.charging && b.level >= 0.995)) return null
  const pct = Math.round(b.level * 100)
  const Icon = b.charging ? BatteryCharging : pct <= 20 ? BatteryLow : pct <= 60 ? BatteryMedium : BatteryFull
  return (
    <span className={pct <= 20 && !b.charging ? 'bp-battery is-low' : 'bp-battery'} title={b.charging ? `Cargando: ${pct} %` : `Batería: ${pct} %`}>
      <Icon size={20} />
      {pct} %
    </span>
  )
}

/** La conexión, como la de la Switch junto a la hora: en ámbar y tachada si no hay. */
function Net() {
  const [on, setOn] = useState(() => navigator.onLine)
  useEffect(() => {
    const up = () => setOn(true)
    const down = () => setOn(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    return () => {
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
    }
  }, [])
  const label = on ? 'Con conexión a internet' : 'Sin conexión a internet'
  return (
    <span className={on ? 'bp-net' : 'bp-net is-off'} role="img" aria-label={label} title={label}>
      {on ? <Wifi size={21} strokeWidth={2.2} /> : <WifiOff size={21} strokeWidth={2.2} />}
    </span>
  )
}

function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000)
    return () => window.clearInterval(t)
  }, [])
  return <span className="bp-clock">{now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
}
