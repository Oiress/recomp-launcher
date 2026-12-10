// Portada del modo Deck: tus juegos en grande, el último que jugaste primero. El que tiene el foco llena
// el fondo. Ⓐ juega (o abre la ficha si no está instalado) y Ⓧ abre la ficha.
import { useEffect, useMemo, useRef } from 'react'
import { KIND_LABEL, type AndroidEntry } from '@shared/android'
import { useBindings } from '@renderer/bigpicture/keys'
import { ago } from '@renderer/lib/format'
import { Art, ConsoleChip, Icon, Progress } from '../components/ui'
import { isInstalled, libraryEntries, updateFor, useApp, type State } from '../lib/app'
import type { Player } from '../views/Cloud'
import { jobText } from '../views/Library'

export function DeckHome({
  onOpen,
  onDiscover,
  onHero,
  player
}: {
  onOpen: (id: string) => void
  onDiscover: () => void
  onHero: (e: AndroidEntry | null) => void
  player: Player
}) {
  const s = useApp()
  const mine = libraryEntries(s)
  // Sin juegos todavía: los del catálogo del launcher, para empezar.
  const list = useMemo(() => (mine.length ? mine : s.curated.slice(0, 12)), [mine, s.curated])
  const current = useRef<string | null>(null)
  const focused = list.find((e) => e.id === current.current) ?? list[0]

  useEffect(() => {
    onHero(focused ?? null)
  }, [focused, onHero])
  useEffect(() => () => onHero(null), [onHero])

  if (!s.ready) return <div className="dk-home" />
  return (
    <div className="dk-home">
      <div className="dk-home__info">{focused && <Headline entry={focused} s={s} />}</div>
      <h2 className="dk-heading">{mine.length ? 'Tu biblioteca' : 'Para empezar, del catálogo del launcher'}</h2>
      <div className="dk-shelf">
        {list.map((e, i) => (
          <HomeTile
            key={e.id}
            entry={e}
            s={s}
            first={i === 0}
            onOpen={onOpen}
            player={player}
            onFocus={() => {
              current.current = e.id
              onHero(e)
            }}
          />
        ))}
        <button type="button" className="dk-tile dk-tile--more" onClick={onDiscover} onFocus={(ev) => center(ev.currentTarget)}>
          <span className="dk-tile__media">
            <Icon name="compass" size={36} />
            <span>Descubrir más</span>
          </span>
          <span className="dk-tile__name">Descubrir</span>
        </button>
      </div>
    </div>
  )
}

/** La carátula enfocada, en el centro de la fila (después del desplazamiento normal del foco). */
function center(el: HTMLElement): void {
  requestAnimationFrame(() => el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }))
}

function Headline({ entry, s }: { entry: AndroidEntry; s: State }) {
  const job = jobText(s, entry)
  const installed = isInstalled(s, entry)
  const pkg = entry.package ? s.packages[entry.package] : undefined
  const update = updateFor(s, entry)
  const played = s.library[entry.id]?.playedAt
  let status = ''
  if (job) status = job.pct !== undefined ? `${job.text} · ${Math.round(job.pct * 100)} %` : job.text
  else if (installed)
    status = `Instalado${pkg?.versionName ? ` · ${pkg.versionName}` : ''}${played ? ` · Jugado ${ago(new Date(played).toISOString())}` : ''}`
  return (
    <div className="dk-headline" key={entry.id}>
      {entry.art?.logo ? (
        <img className="dk-headline__logo" src={entry.art.logo} alt={entry.name} referrerPolicy="no-referrer" />
      ) : (
        <h1 className="dk-headline__name">{entry.name}</h1>
      )}
      <div className="dk-headline__meta">
        <ConsoleChip id={entry.console} />
        <span className="chip">{KIND_LABEL[entry.kind]}</span>
        {update && !job && <span className="chip chip--new">Nueva versión: {update.release.tag}</span>}
        {entry.crossSave && (
          <span className="chip">
            <Icon name="cloud" size={14} /> Partida con el PC
          </span>
        )}
      </div>
      {status ? <p className="dk-headline__status">{status}</p> : entry.description && <p className="dk-headline__desc">{entry.description}</p>}
    </div>
  )
}

function HomeTile({
  entry,
  s,
  first,
  onOpen,
  onFocus,
  player
}: {
  entry: AndroidEntry
  s: State
  first: boolean
  onOpen: (id: string) => void
  onFocus: () => void
  player: Player
}) {
  const installed = isInstalled(s, entry)
  const job = jobText(s, entry)
  const update = updateFor(s, entry)
  const canPlay = installed && !s.jobs[entry.id]
  const ref = useBindings<HTMLButtonElement>(
    canPlay
      ? {
          a: { label: player.checking === entry.id ? 'Comprobando…' : 'Jugar', run: () => player.start(entry) },
          x: { label: 'Ficha', run: () => onOpen(entry.id), sound: null }
        }
      : { a: { label: 'Ficha', run: () => onOpen(entry.id), sound: null } }
  )
  return (
    <button
      ref={ref}
      type="button"
      className={installed ? 'dk-tile' : 'dk-tile is-off'}
      data-autofocus={first ? true : undefined}
      aria-label={entry.name}
      onClick={() => onOpen(entry.id)}
      onFocus={(ev) => {
        onFocus()
        center(ev.currentTarget)
      }}
    >
      <span className="dk-tile__media">
        <Art entry={entry} kind="cover" className="dk-tile__art" />
        {update && !job && <span className="dk-badge dk-badge--new">Nueva</span>}
        {job && (
          <span className="dk-tile__job">
            <span>{job.text}</span>
            <Progress value={job.pct} indeterminate={job.pct === undefined} />
          </span>
        )}
      </span>
      <span className="dk-tile__name">{entry.name}</span>
    </button>
  )
}
