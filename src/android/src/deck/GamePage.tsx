// Ficha del modo Deck, bajo la barra de secciones, como en big picture: a la izquierda qué juego es, su botón
// principal y el menú, y a la derecha lo que elijas. LB/RB cambian de pestaña; Ⓐ entra en ella y Ⓑ, desde la
// derecha, vuelve al menú.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { KIND_LABEL, type AndroidEntry } from '@shared/android'
import { consoleInfo } from '@shared/consoles'
import { projectOf } from '@renderer/bigpicture/catalogList'
import { useBindings } from '@renderer/bigpicture/keys'
import { ConsoleIcon } from '@renderer/components/ConsoleIcon'
import { dateTime } from '@renderer/lib/format'
import { Markdown } from '@renderer/lib/markdown'
import { Art, Icon, Spinner, type IconName } from '../components/ui'
import { entryById, isInstalled, updateFor, useApp, type State } from '../lib/app'
import { loadReleases, removeUserEntry } from '../lib/actions'
import { useBack } from '../lib/back'
import { checkSync, ensurePrivileged, groupsOf, needsPrivileged } from '../lib/cloud'
import { openUrl, RecompNative } from '../lib/native'
import { focusEl, focusFirst } from '../lib/spatial'
import { githubVerdict, SaveCard, TONE_ICON } from '../views/Cloud'
import { compatible } from '../views/Discover'
import { GameInfo, JobPanel, MainActions, useLatest } from '../views/Game'
import { useUninstall } from '../views/Uninstall'

type PaneId = 'info' | 'saves' | 'news' | 'manage'

/** `covered`: con el menú de Start encima. */
export function DeckGame({ id, covered, onClose }: { id: string; covered: boolean; onClose: () => void }) {
  const s = useApp()
  const entry = entryById(s, id)
  useBack(onClose)
  useEffect(() => {
    if (!entry) return
    void loadReleases(entry)
    // Para la pestaña «Tu partida»: si está a salvo en GitHub.
    if (s.cloud.status === 'ok' && groupsOf(entry).length)
      void (async () => {
        if (needsPrivileged(entry)) await ensurePrivileged()
        await Promise.all(groupsOf(entry).map((g) => checkSync(entry, g)))
      })()
    // Solo al abrir la ficha.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.repo])
  if (!entry) return null
  return <Page entry={entry} s={s} covered={covered} onClose={onClose} />
}

/** Con el móvil de pie, la ficha va en una sola columna. */
function useTall(): boolean {
  const [tall, setTall] = useState(() => window.innerHeight > window.innerWidth)
  useEffect(() => {
    const read = () => setTall(window.innerHeight > window.innerWidth)
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return tall
}

/** En la pestaña «Tu partida», cómo va: a salvo en GitHub, sin subir, sin copia… Si no hay nada que decir, nada. */
function SaveState({ entry, s }: { entry: AndroidEntry; s: State }) {
  const v = githubVerdict(s, entry)
  if (v.busy) return <Spinner />
  if (v.tone === 'idle') return null
  return (
    <span className={`dk-gtab__state dk-tone--${v.tone}`}>
      <Icon name={v.icon ?? TONE_ICON[v.tone]} size={16} /> {v.label}
    </span>
  )
}

function Page({ entry, s, covered, onClose }: { entry: AndroidEntry; s: State; covered: boolean; onClose: () => void }) {
  const installed = isInstalled(s, entry)
  const job = s.jobs[entry.id]
  const rel = s.releases[entry.repo]
  const latest = useLatest(entry, s)
  const update = updateFor(s, entry)
  const accent = entry.art?.accent ?? consoleInfo(entry.console).color
  const notes = latest?.release.body?.trim()
  const project = projectOf(entry)
  const panes: { id: PaneId; label: string; icon: IconName }[] = [
    { id: 'info', label: 'Información', icon: 'info' },
    { id: 'saves', label: 'Tu partida', icon: 'save' },
    ...(notes ? [{ id: 'news' as const, label: 'Novedades', icon: 'spark' as const }] : []),
    { id: 'manage', label: 'Gestionar', icon: 'gear' }
  ]
  const [pane, setPane] = useState<PaneId>('info')
  const current = panes.some((p) => p.id === pane) ? pane : 'info'
  // En dos columnas, subir y bajar no pasan de una a otra: para eso están izquierda y derecha.
  const wall = useTall() ? undefined : 'y'
  const menu = useRef<HTMLDivElement>(null)
  const tabButton = (id: PaneId) => menu.current?.querySelector<HTMLElement>(`[data-pane="${id}"]`)
  const step = (d: number) => {
    const i = panes.findIndex((p) => p.id === current)
    const next = panes[(i + d + panes.length) % panes.length]
    setPane(next.id)
    requestAnimationFrame(() => focusEl(tabButton(next.id)))
  }
  const bind = useBindings<HTMLDivElement>({
    lb: { label: 'Pestaña', run: () => step(-1) },
    rb: { label: 'Pestaña', run: () => step(1) },
    y: null
  })
  const paneBind = useBindings<HTMLElement>({
    b: { label: 'Menú', run: () => focusEl(tabButton(current)), sound: 'back' }
  })
  // A en una pestaña entra en su apartado; B vuelve a la pestaña. Con el móvil de pie el apartado queda
  // debajo de todas las pestañas, y la cruceta solo pasaba de una a otra: solo se llegaba al último.
  const enter = (id: PaneId) => {
    setPane(id)
    requestAnimationFrame(() => {
      if (paneBind.current) focusFirst(paneBind.current)
    })
  }

  return (
    <div className="dk-game" ref={bind} style={{ '--accent': accent } as CSSProperties} data-nav-main="" data-bp-keys="" inert={covered ? true : undefined}>
      <aside className="dk-game__side" data-nav-wall={wall}>
        <header className="dk-game__id">
          <Art entry={entry} kind="cover" named className="dk-game__cover" eager />
          <span className="dk-game__names">
            <h1>{entry.name}</h1>
            {project && <small>{project}</small>}
            <span className="dk-game__console">
              <ConsoleIcon id={entry.console} size={22} />
              {entry.console !== 'other' && <span>{consoleInfo(entry.console).short}</span>}
              <span>{KIND_LABEL[entry.kind]}</span>
            </span>
          </span>
        </header>
        {/* Cómo está lo dicen sus botones; en letra, solo por qué no vale la pena instalarlo. */}
        {!installed && !compatible(s, entry) && (
          <p className="dk-no">
            <Icon name="nophone" size={18} /> No va en tu móvil
          </p>
        )}
        {job ? (
          <JobPanel entry={entry} job={job} />
        ) : (
          <MainActions
            entry={entry}
            installed={installed}
            update={update ? { tag: update.release.tag, size: update.asset.size } : null}
            latest={latest ? { tag: latest.release.tag, size: latest.asset.size } : null}
            loading={!!rel?.loading}
            error={rel?.error}
          />
        )}
        <div className="dk-game__menu" role="tablist" aria-label="Apartados" ref={menu}>
          {panes.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              data-pane={p.id}
              aria-selected={current === p.id}
              className={current === p.id ? 'dk-gtab is-on' : 'dk-gtab'}
              onFocus={() => setPane(p.id)}
              onClick={() => enter(p.id)}
            >
              <Icon name={p.icon} size={20} />
              <span className="dk-gtab__label">{p.label}</span>
              {p.id === 'saves' && <SaveState entry={entry} s={s} />}
            </button>
          ))}
        </div>
      </aside>
      <section className="dk-game__pane" role="tabpanel" key={current} ref={paneBind} data-nav-wall={wall}>
        {current === 'info' && <GameInfo entry={entry} s={s} />}
        {current === 'saves' && <SaveCard entry={entry} />}
        {current === 'news' && notes && latest && <News tag={latest.release.tag} date={latest.release.published} body={notes} />}
        {current === 'manage' && <Manage entry={entry} s={s} onClose={onClose} />}
      </section>
    </div>
  )
}

function News({ tag, date, body }: { tag: string; date: string; body: string }) {
  return (
    <section className="section">
      <h2 className="section__title">
        <Icon name="spark" size={20} />
        <span>Novedades de {tag}</span>
        <small>{dateTime(date)}</small>
      </h2>
      <div className="dk-news" tabIndex={0}>
        <Markdown text={body} open={openUrl} className="md" />
      </div>
    </section>
  )
}

function Manage({ entry, s, onClose }: { entry: AndroidEntry; s: State; onClose: () => void }) {
  const installed = isInstalled(s, entry)
  const pkg = entry.package ? s.packages[entry.package] : undefined
  const job = s.jobs[entry.id]
  const removal = useUninstall(entry)
  const rows: { key: string; icon: IconName; label: string; more?: string; run: () => void; danger?: boolean }[] = []
  if (installed && !job) rows.push({ key: 'uninstall', icon: 'trash', label: 'Desinstalar', more: pkg?.versionName, run: removal.ask, danger: true })
  if (installed && entry.package) {
    const name = entry.package
    rows.push({ key: 'android', icon: 'gear', label: 'Ajustes de Android', run: () => void RecompNative.openAppSettings({ package: name }) })
  }
  rows.push({ key: 'github', icon: 'github', label: 'Ver en GitHub', more: entry.repo, run: () => openUrl(`https://github.com/${entry.repo}`) })
  if (entry.upstream) {
    const up = entry.upstream
    rows.push({ key: 'upstream', icon: 'github', label: 'Proyecto original', more: up, run: () => openUrl(`https://github.com/${up}`) })
  }
  // Los enlaces del catálogo, menos los que llevan a esos mismos repositorios.
  const shown = [entry.repo, entry.upstream].map((r) => `https://github.com/${r}`.toLowerCase())
  for (const l of entry.links ?? []) {
    if (!shown.includes(l.url.replace(/\/+$/, '').toLowerCase())) rows.push({ key: l.url, icon: 'external', label: l.label, run: () => openUrl(l.url) })
  }
  if (entry.source === 'user' && !installed)
    rows.push({
      key: 'remove',
      icon: 'close',
      label: 'Quitar de la lista',
      run: () => {
        removeUserEntry(entry.id)
        onClose()
      }
    })
  return (
    <>
      <div className="dk-list">
        {rows.map((r) => (
          <button key={r.key} type="button" className={r.danger ? 'dk-gtab dk-gtab--danger' : 'dk-gtab'} onClick={r.run}>
            <Icon name={r.icon} size={20} />
            <span className="dk-gtab__label">{r.label}</span>
            {r.more && <small className="dk-gtab__more">{r.more}</small>}
          </button>
        ))}
      </div>
      {removal.dialog}
    </>
  )
}
