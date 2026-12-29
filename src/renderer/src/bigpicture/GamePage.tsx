import { useEffect, useRef } from 'react'
import { History, Info, Puzzle, Save, SlidersHorizontal, Trophy, Wrench, type LucideIcon } from 'lucide-react'
import type { GameView } from '@shared/types'
import { AntivirusNotice } from '../components/Antivirus'
import { completedDate } from '../components/Completed'
import { ManageTab, SavesTab, SettingsTab } from '../components/GameSheet'
import { AchievementsTab } from '../components/sheet/AchievementsTab'
import { ModsTab } from '../components/sheet/ModsTab'
import { VersionsTab } from '../components/sheet/VersionsTab'
import { cssVars } from '../components/ui'
import { useAccent } from '../lib/art'
import { useApp, type SheetTab } from '../lib/context'
import { statusKind, statusText } from '../lib/gameActions'
import { PrimaryAction } from '../views/Library'
import { Hint } from './Glyph'
import { useBindings } from './keys'
import { focusEl } from './nav'

interface TabInfo {
  id: SheetTab
  label: string
  hint?: string
  Icon: LucideIcon
}

/** Las pestañas de la ficha: las mismas que en el escritorio. */
export function gameTabs(game: GameView): TabInfo[] {
  const inst = game.installed
  const ex = game.extras
  if (!inst) {
    return [
      { id: 'manage', label: 'Información', hint: 'Qué necesita y cómo instalarlo', Icon: Info },
      { id: 'versions', label: 'Versiones', hint: game.latest ? `Última: ${game.latest.version}` : undefined, Icon: History }
    ]
  }
  const ach = ex?.achievements
  const mods = ex?.mods
  // Con trofeos o logros del propio juego, sin la lista: los que llevas, si llevas alguno.
  const achHint = (a: NonNullable<typeof ach>): string =>
    a.ready ? `${a.unlocked} de ${a.total}` : !a.kind ? 'Aún no hay ninguno' : a.unlocked ? `${a.unlocked} ${a.unlocked === 1 ? 'conseguido' : 'conseguidos'}` : 'Aún sin la lista'
  return [
    { id: 'saves', label: 'Partidas', hint: 'Copias en este PC y en tu nube', Icon: Save },
    ...(ach ? [{ id: 'achievements' as const, label: ach.kind === 'trophies' ? 'Trofeos' : 'Logros', hint: achHint(ach), Icon: Trophy }] : []),
    ...(mods ? [{ id: 'mods' as const, label: 'Mods', hint: `${mods.enabled} de ${mods.installed} activos`, Icon: Puzzle }] : []),
    { id: 'versions', label: 'Versiones', hint: inst.version ? `Tienes la ${inst.version}` : undefined, Icon: History },
    { id: 'settings', label: 'Ajustes', hint: 'Del juego y de arranque', Icon: SlidersHorizontal },
    { id: 'manage', label: 'Gestionar', hint: 'Carpetas, herramientas y quitar', Icon: Wrench }
  ]
}

/**
 * La ficha de un juego en big picture, como los ajustes de la Switch: arriba el juego (lo pone
 * la cabecera), a la izquierda cómo está, su botón principal y el menú de pestañas (moverse por
 * él ya cambia la pestaña); a la derecha la pestaña, que es la misma del escritorio. LB/RB pasan
 * de pestaña, B vuelve del contenido al menú y del menú a la portada.
 */
export function GamePage({
  game,
  tab,
  focusTab,
  onTab,
  onBack,
  onMenu
}: {
  game: GameView
  tab: SheetTab
  /** Abierta en una pestaña concreta (desde el menú de opciones): el foco empieza en ella. */
  focusTab: boolean
  onTab: (t: SheetTab) => void
  onBack: () => void
  onMenu: () => void
}) {
  const { tasks, openCompleted } = useApp()
  const task = tasks[game.entry.id]
  const tabs = gameTabs(game)
  const current = tabs.some((t) => t.id === tab) ? tab : tabs[0].id
  const info = tabs.find((t) => t.id === current) ?? tabs[0]
  const accent = useAccent(game.entry)
  const scrollRef = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<HTMLElement | null>(null)
  const e = game.entry
  // Sin un botón principal que pulsar (jugando, con una tarea en marcha), el foco empieza en el menú.
  const startOnTabs = focusTab || !!task || game.running || game.status === 'busy' || game.status === 'running'

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [current])

  // Al recorrer el menú, la pestaña cambia cuando el foco se para en ella: así no se cargan
  // (ni se consulta el servidor del juego) las pestañas por las que solo se pasa.
  const pending = useRef(0)
  useEffect(() => () => window.clearTimeout(pending.current), [])
  const focusTabLater = (id: SheetTab) => {
    window.clearTimeout(pending.current)
    if (id !== current) pending.current = window.setTimeout(() => onTab(id), 160)
  }

  const focusActiveTab = () => {
    const b = tabsRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (b) focusEl(b)
  }

  const step = (d: number) => {
    const i = tabs.findIndex((t) => t.id === current)
    const next = tabs[(i + d + tabs.length) % tabs.length]
    const onTabs = !!tabsRef.current?.contains(document.activeElement)
    onTab(next.id)
    // Si el foco estaba en el menú, se va con la pestaña; si estaba en el contenido, se queda en el menú nuevo.
    requestAnimationFrame(() => {
      const b = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)
      if (b && (onTabs || !document.activeElement || document.activeElement === document.body)) focusEl(b)
    })
  }

  const rootRef = useBindings<HTMLDivElement>({
    lb: { label: 'Pestaña', run: () => step(-1) },
    rb: { label: 'Pestaña', run: () => step(1) },
    start: { label: 'Opciones', run: onMenu }
  })
  const sideRef = useBindings<HTMLElement>({
    b: { label: 'Atrás', run: onBack }
  })
  const bodyRef = useBindings<HTMLElement>({
    b: { label: 'Menú', run: focusActiveTab }
  })
  const setTabsRef = (el: HTMLElement | null) => {
    tabsRef.current = el
  }

  return (
    <div className="bp-game" ref={rootRef} style={accent ? cssVars({ '--accent': accent }) : undefined} data-nav-main="">
      <aside className="bp-game__side" ref={sideRef}>
        <div className={`bp-status bp-status--${statusKind(game)}`}>{statusText(game, task)}</div>
        {game.completed && (
          <button type="button" className="done-pill bp-game__done" data-nav-skip="" onClick={() => openCompleted(e.id)}>
            <Trophy size={13} strokeWidth={2.4} />
            Completado el {completedDate(game.completed.at, true)}
          </button>
        )}
        <div className="bp-game__actions">
          <PrimaryAction game={game} task={task} />
        </div>
        <nav className="bp-game__tabs" role="tablist" aria-orientation="vertical" aria-label="Secciones de la ficha" ref={setTabsRef} data-nav-group="" data-nav-entry="active">
          {tabs.map((t) => {
            const on = t.id === current
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                data-tab={t.id}
                data-nav-default={on && startOnTabs ? '' : undefined}
                className={on ? 'bp-gtab is-on' : 'bp-gtab'}
                onFocus={() => focusTabLater(t.id)}
                onClick={() => {
                  window.clearTimeout(pending.current)
                  onTab(t.id)
                }}
              >
                <t.Icon size={20} />
                <span>
                  {t.label}
                  {t.hint && <small>{t.hint}</small>}
                </span>
              </button>
            )
          })}
        </nav>
      </aside>

      <section className="bp-game__body" ref={bodyRef} aria-label={info.label} data-nav-group="" data-nav-entry="first">
        <header className="bp-game__head">
          <h2>{info.label}</h2>
          {tabs.length > 1 && (
            <span className="bp-game__tabhint">
              <Hint b="lb" />
              <Hint b="rb" />
            </span>
          )}
        </header>
        <div className="bp-game__scroll sheet__body" ref={scrollRef} key={current}>
          {/* Arriba de cada pestaña, como en la ficha de escritorio. */}
          {e.antivirus && (
            <div className="sheet__alert sheet__alert--inline">
              <AntivirusNotice flag={e.antivirus} installed={!!game.installed} variant="flat" />
            </div>
          )}
          {current === 'saves' && <SavesTab game={game} />}
          {current === 'achievements' && <AchievementsTab game={game} onMods={() => onTab('mods')} />}
          {current === 'mods' && <ModsTab game={game} />}
          {current === 'versions' && <VersionsTab game={game} />}
          {current === 'settings' && <SettingsTab game={game} />}
          {current === 'manage' && <ManageTab game={game} onVersions={() => onTab('versions')} />}
        </div>
      </section>
    </div>
  )
}
