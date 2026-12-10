// Biblioteca: los juegos instalados (los del catálogo que Android dice que están, se instalaran desde
// el launcher o no) y lo que se está instalando. El último que has jugado, en grande.
import { KIND_LABEL, type AndroidEntry } from '@shared/android'
import { consoleInfo } from '@shared/consoles'
import { Art, ConsoleChip, Empty, Icon, Progress } from '../components/ui'
import { isInstalled, libraryEntries, updateFor, useApp, type State } from '../lib/app'
import { usePlay } from './Cloud'

export function Library({ onOpen, onDiscover }: { onOpen: (id: string) => void; onDiscover: () => void }) {
  const s = useApp()
  const list = libraryEntries(s)
  if (!s.ready) return <div className="view view--center" />
  if (!list.length)
    return (
      <div className="view view--center">
        <Empty icon="library" title="Aún no tienes juegos">
          <p>Busca en Descubrir las decompilaciones y recompilaciones que tienen versión para Android.</p>
          <button type="button" className="btn btn--primary" data-autofocus onClick={onDiscover}>
            <Icon name="compass" /> Ir a Descubrir
          </button>
        </Empty>
      </div>
    )
  const [first, ...rest] = list
  const updates = list.filter((e) => updateFor(s, e)).length
  return (
    <div className="view library">
      <Featured entry={first} s={s} onOpen={onOpen} />
      {updates > 0 && (
        <p className="banner">
          <Icon name="spark" size={18} /> {updates === 1 ? 'Un juego tiene versión nueva.' : `${updates} juegos tienen versión nueva.`}
        </p>
      )}
      {rest.length > 0 && (
        <>
          <h2 className="heading">Tu biblioteca</h2>
          <div className="grid">
            {rest.map((e) => (
              <Tile key={e.id} entry={e} s={s} onOpen={onOpen} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function jobText(s: State, e: AndroidEntry): { text: string; pct?: number } | null {
  const job = s.jobs[e.id]
  if (!job) return null
  if (job.phase === 'download') return { text: job.paused ? 'En pausa' : 'Descargando', pct: job.total ? (job.done ?? 0) / job.total : undefined }
  if (job.phase === 'error') return { text: 'Ha fallado' }
  if (job.phase === 'needs') return { text: 'Te necesita' }
  if (job.phase === 'install') return { text: 'Confirma en Android' }
  return { text: 'Preparando…' }
}

function Featured({ entry, s, onOpen }: { entry: AndroidEntry; s: State; onOpen: (id: string) => void }) {
  const installed = isInstalled(s, entry)
  const job = jobText(s, entry)
  const update = updateFor(s, entry)
  const accent = entry.art?.accent ?? consoleInfo(entry.console).color
  const p = usePlay(entry)
  return (
    <section className="featured" style={{ '--accent': accent } as React.CSSProperties}>
      <Art entry={entry} kind="hero" className="featured__art" eager />
      <div className="featured__shade" />
      <div className="featured__body">
        <div className="featured__meta">
          <ConsoleChip id={entry.console} />
          <span className="chip">{KIND_LABEL[entry.kind]}</span>
          {update && <span className="chip chip--new">Nueva versión</span>}
        </div>
        <h1 className="featured__title">{entry.name}</h1>
        {job ? (
          <div className="featured__job">
            <span>{job.text}</span>
            <Progress value={job.pct} indeterminate={job.pct === undefined} />
          </div>
        ) : null}
        <div className="featured__buttons">
          {installed && !job && (
            <button type="button" className="btn btn--primary" data-autofocus disabled={p.checking} onClick={p.start}>
              <Icon name="play" /> Jugar
            </button>
          )}
          {p.dialog}
          <button type="button" className="btn btn--glass" onClick={() => onOpen(entry.id)}>
            <Icon name="info" /> Ficha
          </button>
        </div>
      </div>
    </section>
  )
}

function Tile({ entry, s, onOpen }: { entry: AndroidEntry; s: State; onOpen: (id: string) => void }) {
  const job = jobText(s, entry)
  const update = updateFor(s, entry)
  return (
    <button type="button" className="tile" onClick={() => onOpen(entry.id)}>
      <span className="tile__media">
        <Art entry={entry} kind="cover" className="tile__art" />
        {update && !job && (
          <span className="tile__badge">
            <Icon name="spark" size={14} /> Nueva
          </span>
        )}
        {job && (
          <span className="tile__job">
            <span>{job.text}</span>
            <Progress value={job.pct} indeterminate={job.pct === undefined} />
          </span>
        )}
      </span>
      <span className="tile__name">{entry.name}</span>
      <span className="tile__sub">{consoleInfo(entry.console).short}</span>
    </button>
  )
}
