import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { CalendarDays, Clock3, Crown, Trophy } from 'lucide-react'
import {
  completedAchievements,
  completedByYear,
  completedStats,
  dayDate,
  dayKey,
  daysInMonth,
  isPerfect,
  parseDay,
  todayKey,
  type CompletedStats
} from '@shared/completed'
import type { CatalogEntry, CompletedGame, GameView } from '@shared/types'
import { api } from '../lib/api'
import { onCelebrate, type Celebration as CelebrationInfo } from '../lib/celebrate'
import { useApp } from '../lib/context'
import { playTime } from '../lib/format'
import { useGameActions } from '../lib/gameActions'
import { ConsolePill, Cover, Modal, Stepper } from './ui'
import '../styles/completed.css'

/*
 * «Completados»: los juegos que has terminado (los datos, en src/shared/completed.ts). Aquí, lo que se
 * pinta: el sello de las carátulas, la pared por años del escritorio, la ventana del día y la celebración.
 */

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** «3 de diciembre de 2026» o, corta, «3 dic 2026». */
export function completedDate(key: string, short = false): string {
  const d = dayDate(key)
  if (!d) return key
  return d.toLocaleDateString('es-ES', short ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' })
}

/** «hoy», «ayer», «hace 3 días» o «el 3 dic 2026». */
export function completedWhen(key: string): string {
  const d = dayDate(key)
  const t = dayDate(todayKey())
  if (!d || !t) return key
  const days = Math.round((t.getTime() - d.getTime()) / 86_400_000)
  if (days <= 0) return 'hoy'
  if (days === 1) return 'ayer'
  if (days < 7) return `hace ${days} días`
  return `el ${completedDate(key, true)}`
}

/** Cuánto hace, a lo grande: «hoy», «ayer», «hace 3 días», «hace 2 semanas», «hace 5 meses», «hace 2 años». */
export function completedAgo(key: string): string {
  const d = parseDay(key)
  const t = parseDay(todayKey())
  const dd = dayDate(key)
  const td = dayDate(todayKey())
  if (!d || !t || !dd || !td) return ''
  const days = Math.round((td.getTime() - dd.getTime()) / 86_400_000)
  if (days <= 0) return 'hoy'
  if (days === 1) return 'ayer'
  if (days < 14) return `hace ${days} días`
  const months = (t.year - d.year) * 12 + (t.month - d.month) - (t.day < d.day ? 1 : 0)
  if (months < 1) return `hace ${Math.floor(days / 7)} semanas`
  if (months < 12) return months === 1 ? 'hace 1 mes' : `hace ${months} meses`
  const years = Math.floor(months / 12)
  return years === 1 ? 'hace 1 año' : `hace ${years} años`
}

/** El juego tal como se pinta: el de tu biblioteca si sigue en ella; si no, lo que se apuntó al marcarlo. */
export function completedEntry(c: CompletedGame, game?: GameView): CatalogEntry {
  return game?.entry ?? { id: c.id, name: c.name, console: c.console, repo: c.repo ?? '', host: c.host, art: c.art }
}

/** Las cifras de la cabecera, en frases cortas. */
export function statsLine(s: CompletedStats): string[] {
  const out = [s.count === 1 ? '1 juego terminado' : `${s.count} juegos terminados`]
  if (s.seconds >= 3600) out.push(`${Math.round(s.seconds / 3600)} h para terminarlos`)
  if (s.consoles > 1) out.push(`de ${s.consoles} consolas`)
  if (s.perfect) out.push(s.perfect === 1 ? '1 con todos los logros' : `${s.perfect} con todos los logros`)
  return out
}

/** El sello dorado de completado, en las carátulas. Con todos los logros, corona. */
export function CompletedSeal({ perfect, className }: { perfect?: boolean; className?: string }) {
  return (
    <span className={`seal${perfect ? ' seal--perfect' : ''}${className ? ` ${className}` : ''}`} title={perfect ? 'Completado, con todos los logros' : 'Completado'}>
      {perfect ? <Crown size={13} strokeWidth={2.4} /> : <Trophy size={13} strokeWidth={2.4} />}
    </span>
  )
}

/** Lo que llevabas al terminarlo, en una línea: «en 23 h · 41 de 50 logros · versión 1.2.0». */
export function completedFacts(c: CompletedGame, game?: GameView): string[] {
  const out: string[] = []
  if (c.playSeconds && c.playSeconds >= 60) out.push(`en ${playTime(c.playSeconds)}`)
  const ach = completedAchievements(c, game?.extras?.achievements)
  const noun = game?.extras?.achievements?.kind === 'trophies' ? 'trofeos' : 'logros'
  if (ach) out.push(isPerfect(ach) ? `los ${ach.total} ${noun}` : `${ach.unlocked} de ${ach.total} ${noun}`)
  if (c.version) out.push(`versión ${c.version}`)
  return out
}

/** En la ficha, si lo has terminado: el día, lo que llevabas y «Cambiar» (el día, o quitarlo). */
export function CompletedRow({ game }: { game: GameView }) {
  const { openCompleted } = useApp()
  const done = game.completed
  if (!done) return null
  const facts = completedFacts(done, game)
  const perfect = isPerfect(completedAchievements(done, game.extras?.achievements))
  return (
    <div className={perfect ? 'done-row is-perfect' : 'done-row'}>
      <CompletedSeal perfect={perfect} className="done-row__seal" />
      <span className="done-row__text">
        <b>Completado el {completedDate(done.at)}</b>
        {facts.length > 0 && <small>Lo terminaste {facts.join(' · ')}</small>}
      </span>
      <button type="button" className="btn btn--small" onClick={() => openCompleted(game.entry.id)}>
        Cambiar
      </button>
    </div>
  )
}

/* ------------------------------ la pared ------------------------------ */

/**
 * La sección «Completados» de la biblioteca (escritorio): una cabecera con tus cifras y, por años, las
 * carátulas con su sello. Un juego que sigue en tu biblioteca abre su ficha; uno que ya no, su apunte.
 */
export function CompletedWall({ games, head }: { games: GameView[]; head: ReactNode }) {
  const { state, openSheet, openCompleted } = useApp()
  const list = state.completed
  const byId = new Map(games.map((g) => [g.entry.id, g]))
  const stats = completedStats(list, (id) => byId.get(id)?.extras?.achievements)
  const years = completedByYear(list)
  return (
    <div className="done">
      <div className="done__scroll">
        {head}
        <header className="done__hero">
          <span className="done__medal" aria-hidden="true">
            <Trophy size={34} strokeWidth={2.2} />
          </span>
          <div className="done__intro">
            <h1>Completados</h1>
            <p>{list.length ? statsLine(stats).join(' · ') : 'Los juegos que terminas, para volver a verlos cuando quieras.'}</p>
          </div>
          {list.length > 0 && (
            <dl className="done__stats">
              <div>
                <dt>Terminados</dt>
                <dd>{stats.count}</dd>
              </div>
              <div>
                <dt>Horas</dt>
                <dd>{Math.round(stats.seconds / 3600)}</dd>
              </div>
              <div>
                <dt>Consolas</dt>
                <dd>{stats.consoles}</dd>
              </div>
              <div>
                <dt>Todos los logros</dt>
                <dd>{stats.perfect}</dd>
              </div>
            </dl>
          )}
        </header>
        {list.length === 0 ? (
          <div className="done__empty">
            <Trophy size={28} />
            <p>
              Aún no has marcado ningún juego. Cuando termines uno, pulsa el trofeo de su portada o «Marcar como completado» en su ficha. Se queda
              aquí aunque luego lo desinstales.
            </p>
          </div>
        ) : (
          years.map((y) => (
            <section key={y.year} className="done__year" aria-label={`Completados en ${y.year}`}>
              <h2>
                <span>{y.year}</span>
                <small>{y.games.length === 1 ? '1 juego' : `${y.games.length} juegos`}</small>
              </h2>
              <div className="done__grid">
                {y.games.map((c) => {
                  const g = byId.get(c.id)
                  return <CompletedCard key={c.id} c={c} game={g} onOpen={() => (g ? openSheet(c.id) : openCompleted(c.id))} />
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  )
}

function CompletedCard({ c, game, onOpen }: { c: CompletedGame; game?: GameView; onOpen: () => void }) {
  const entry = completedEntry(c, game)
  const ach = completedAchievements(c, game?.extras?.achievements)
  const perfect = isPerfect(ach)
  return (
    <button type="button" className={perfect ? 'done-card is-perfect' : 'done-card'} onClick={onOpen} aria-label={`${entry.name}, completado el ${completedDate(c.at)}`}>
      <span className="done-card__cover">
        <Cover entry={entry} />
        <span className="done-card__shine" aria-hidden="true" />
        <CompletedSeal perfect={perfect} />
      </span>
      <span className="done-card__name">{entry.name}</span>
      <span className="done-card__meta">
        <span>
          <CalendarDays size={13} />
          {completedDate(c.at, true)}
        </span>
        {!!c.playSeconds && c.playSeconds >= 60 && (
          <span>
            <Clock3 size={13} />
            {playTime(c.playSeconds)}
          </span>
        )}
      </span>
      {ach && (
        <span className={perfect ? 'done-card__ach is-perfect' : 'done-card__ach'}>
          {perfect ? <Crown size={12} /> : <Trophy size={12} />}
          {perfect ? `${ach.total} de ${ach.total}` : `${ach.unlocked} de ${ach.total}`}
        </span>
      )}
      {!game && <span className="done-card__gone">Ya no está en tu biblioteca</span>}
    </button>
  )
}

/* --------------------------- el día que lo terminaste --------------------------- */

/**
 * El apunte de un completado: el día que lo terminaste (‹ día › ‹ mes › ‹ año ›, que se cambian con el
 * ratón, las flechas o el mando) y quitarlo de completados.
 */
export function CompletedDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { state, run } = useApp()
  const actions = useGameActions()
  const rec = state.completed.find((c) => c.id === id)
  const game = state.games.find((g) => g.entry.id === id)
  const today = parseDay(todayKey()) ?? { year: 2026, month: 1, day: 1 }
  const start = (rec && parseDay(rec.at)) || today
  const [date, setDate] = useState(start)
  const [saving, setSaving] = useState(false)

  // Lo han quitado mientras tanto (desde otro sitio): no hay nada que enseñar.
  useEffect(() => {
    if (!rec) onClose()
  }, [rec, onClose])
  if (!rec) return null

  // De más antiguo a más nuevo: ‹ es el año anterior y › el siguiente.
  const firstYear = Math.min(start.year, today.year - 40)
  const years = Array.from({ length: today.year - firstYear + 1 }, (_, i) => firstYear + i)
  /** Un día que existe y que no es después de hoy. */
  const fix = (y: number, m: number, d: number) => {
    const month = y === today.year ? Math.min(m, today.month) : m
    const maxDay = y === today.year && month === today.month ? today.day : daysInMonth(y, month)
    setDate({ year: y, month, day: Math.min(d, maxDay) })
  }
  const maxMonth = date.year === today.year ? today.month : 12
  const maxDay = date.year === today.year && date.month === today.month ? today.day : daysInMonth(date.year, date.month)
  const key = dayKey(date.year, date.month, date.day)
  const entry = completedEntry(rec, game)
  const facts = completedFacts(rec, game)

  const save = async () => {
    if (key === rec.at) return onClose()
    setSaving(true)
    const ok = await run(async () => {
      await api.setCompleted(id, key)
      return true
    }, `Día de completado: ${completedDate(key)}.`)
    setSaving(false)
    if (ok) onClose()
  }

  return (
    <Modal onClose={onClose} labelledBy="done-title">
      <div className="done-dialog__head">
        <span className="done-dialog__cover">
          <Cover entry={entry} />
          <CompletedSeal perfect={isPerfect(completedAchievements(rec, game?.extras?.achievements))} />
        </span>
        <div className="done-dialog__title">
          <span className="done-dialog__eyebrow">
            <Trophy size={14} />
            Completado
          </span>
          <h2 className="modal__title" id="done-title">
            {entry.name}
          </h2>
          <p className="done-dialog__facts">
            <ConsolePill id={entry.console} />
            {facts.length > 0 && <span>Lo terminaste {facts.join(' · ')}</span>}
          </p>
        </div>
      </div>

      <p className="done-dialog__q">¿Qué día lo terminaste?</p>
      <div className="done-dialog__date">
        <div className="done-dialog__field">
          <span>Día</span>
          <Stepper
            label="Día"
            choices={Array.from({ length: maxDay }, (_, i) => String(i + 1))}
            index={date.day - 1}
            onChange={(i) => fix(date.year, date.month, i + 1)}
          />
        </div>
        <div className="done-dialog__field done-dialog__field--month">
          <span>Mes</span>
          <Stepper label="Mes" choices={MONTHS.slice(0, maxMonth)} index={date.month - 1} onChange={(i) => fix(date.year, i + 1, date.day)} />
        </div>
        <div className="done-dialog__field">
          <span>Año</span>
          <Stepper label="Año" choices={years.map(String)} index={years.indexOf(date.year)} onChange={(i) => fix(years[i], date.month, date.day)} />
        </div>
        <button type="button" className="btn btn--small" disabled={key === todayKey()} onClick={() => setDate(today)}>
          Hoy
        </button>
      </div>
      <p className="done-dialog__when">{completedDate(key)}</p>

      <div className="modal__foot done-dialog__foot">
        <button type="button" className="btn btn--ghost btn--danger-text" onClick={() => void actions.unmarkCompleted({ id, name: entry.name })}>
          Quitar de completados
        </button>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="btn btn--primary btn--modal" autoFocus disabled={saving} onClick={() => void save()}>
          Guardar
        </button>
      </div>
    </Modal>
  )
}

/* ------------------------------ la celebración ------------------------------ */

const CONFETTI = ['#ffd45e', '#ffb02e', '#5bede0', '#5bb0e0', '#ff6b7a', '#8b7cff', '#5be3a0', '#ffffff']

/** Al marcar un juego como completado: confeti, la medalla y su nombre. No tapa nada ni se puede pulsar. */
export function Celebration() {
  const [now, setNow] = useState<CelebrationInfo | null>(null)
  useEffect(
    () =>
      onCelebrate((c) => {
        setNow(c)
      }),
    []
  )
  useEffect(() => {
    if (!now) return
    const t = window.setTimeout(() => setNow(null), 3200)
    return () => window.clearTimeout(t)
  }, [now])
  if (!now) return null
  return (
    <div className="celebrate" key={now.id} aria-live="polite">
      <div className="celebrate__confetti" aria-hidden="true">
        {Array.from({ length: 48 }, (_, i) => {
          // Sin Math.random en el render: el mismo reparto cada vez, pero que no parezca una rejilla.
          const x = (i * 37) % 100
          const delay = ((i * 53) % 40) / 100
          const drift = ((i * 29) % 21) - 10
          const spin = ((i * 71) % 4) + 2
          const style = { '--x': `${x}%`, '--d': `${delay}s`, '--drift': `${drift}vw`, '--spin': `${spin * 180}deg`, '--c': CONFETTI[i % CONFETTI.length] } as CSSProperties
          return <span key={i} className={i % 3 === 0 ? 'celebrate__bit is-round' : 'celebrate__bit'} style={style} />
        })}
      </div>
      <div className="celebrate__card">
        <span className="celebrate__medal">
          <Trophy size={40} strokeWidth={2.2} />
        </span>
        <span className="celebrate__text">
          <b>¡Completado!</b>
          <span>{now.name}</span>
        </span>
      </div>
    </div>
  )
}
