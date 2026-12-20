// Ficha del modo Deck: el juego a pantalla completa, con un menú a la izquierda (como en las consolas) y
// lo que elijas a la derecha. LB/RB cambian de pestaña y Ⓑ, desde la derecha, vuelve al menú.
import { useEffect, useRef, useState } from 'react'
import { KIND_LABEL, type AndroidEntry } from '@shared/android'
import { consoleInfo } from '@shared/consoles'
import { useBindings } from '@renderer/bigpicture/keys'
import { dateTime } from '@renderer/lib/format'
import { Markdown } from '@renderer/lib/markdown'
import { Art, ConsoleChip, Icon, type IconName } from '../components/ui'
import { entryById, isInstalled, updateFor, useApp, type State } from '../lib/app'
import { loadReleases, removeUserEntry, uninstall } from '../lib/actions'
import { useBack } from '../lib/back'
import { checkSync, ensurePrivileged, groupsOf, needsPrivileged } from '../lib/cloud'
import { openUrl, RecompNative } from '../lib/native'
import { focusEl, focusFirst, useLayerFocus } from '../lib/spatial'
import { crossVerdict, githubVerdict, SaveCard, type Tone } from '../views/Cloud'
import { GameInfo, JobPanel, MainActions, StatusLine, useLatest } from '../views/Game'

type PaneId = 'info' | 'saves' | 'news' | 'manage'

export function DeckGame({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useApp()
  const entry = entryById(s, id)
  useBack(onClose)
  useEffect(() => {
    if (!entry) return
    void loadReleases(entry)
    // Para la pestaña «Tu partida»: si está a salvo en GitHub y si va con el PC.
    if (s.cloud.status === 'ok' && groupsOf(entry).length)
      void (async () => {
        if (needsPrivileged(entry)) await ensurePrivileged()
        await Promise.all(groupsOf(entry).map((g) => checkSync(entry, g)))
      })()
    // Solo al abrir la ficha.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.repo])
  if (!entry) return null
  return <Page entry={entry} s={s} onClose={onClose} />
}

/** La pista de «Tu partida» en el menú: si está en GitHub y si va con el PC. */
function saveHint(s: State, entry: AndroidEntry): { hint: string; tone: Tone } {
  const gh = githubVerdict(s, entry)
  const cross = crossVerdict(s, entry)
  return { hint: `${gh.label} en GitHub · ${cross.label === 'Sí' ? 'cross-save con el PC' : 'sin cross-save'}`, tone: gh.tone }
}

function Page({ entry, s, onClose }: { entry: AndroidEntry; s: State; onClose: () => void }) {
  const installed = isInstalled(s, entry)
  const pkg = entry.package ? s.packages[entry.package] : undefined
  const job = s.jobs[entry.id]
  const rel = s.releases[entry.repo]
  const latest = useLatest(entry, s)
  const update = updateFor(s, entry)
  const accent = entry.art?.accent ?? consoleInfo(entry.console).color
  const notes = latest?.release.body?.trim()
  const save = saveHint(s, entry)
  const panes: { id: PaneId; label: string; icon: IconName; hint?: string; tone?: Tone }[] = [
    { id: 'info', label: 'Información', icon: 'info', hint: 'Qué pide y dónde van sus ficheros' },
    { id: 'saves', label: 'Tu partida', icon: 'save', hint: save.hint, tone: save.tone },
    ...(notes && latest ? [{ id: 'news' as const, label: 'Novedades', icon: 'spark' as const, hint: latest.release.tag }] : []),
    { id: 'manage', label: 'Gestionar', icon: 'gear', hint: installed ? 'Desinstalar, permisos y enlaces' : 'Enlaces' }
  ]
  const [pane, setPane] = useState<PaneId>('info')
  const current = panes.some((p) => p.id === pane) ? pane : 'info'
  const layer = useLayerFocus<HTMLDivElement>()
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
    rb: { label: 'Pestaña', run: () => step(1) }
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
    <div className="dk-game" data-layer ref={layer} style={{ '--accent': accent } as React.CSSProperties}>
      <div className="dk-backdrop dk-backdrop--game" aria-hidden="true">
        <Art entry={entry} kind="hero" className="dk-backdrop__art" eager />
      </div>
      <div className="dk-game__inner" ref={bind}>
        <aside className="dk-game__side">
          <button type="button" className="dk-back" onClick={onClose}>
            <Icon name="back" size={18} /> Volver
          </button>
          <div className="dk-game__title">
            {entry.art?.logo ? (
              <img className="dk-game__logo" src={entry.art.logo} alt={entry.name} referrerPolicy="no-referrer" />
            ) : (
              <h1>{entry.name}</h1>
            )}
            <div className="dk-headline__meta">
              <ConsoleChip id={entry.console} />
              <span className="chip">{KIND_LABEL[entry.kind]}</span>
              {entry.project && <span className="dk-game__project">{entry.project}</span>}
            </div>
          </div>
          <StatusLine installed={installed} versionName={pkg?.versionName} update={update?.release.tag} />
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
                <span className="dk-gtab__text">
                  <b>{p.label}</b>
                  {p.hint && <small>{p.hint}</small>}
                </span>
                {p.tone && <i className={`dk-tone dk-tone--${p.tone}`} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </aside>
        <section className="dk-game__pane" role="tabpanel" key={current} ref={paneBind}>
          {current === 'info' && <GameInfo entry={entry} s={s} />}
          {current === 'saves' && <SaveCard entry={entry} />}
          {current === 'news' && notes && latest && <News tag={latest.release.tag} date={latest.release.published} body={notes} />}
          {current === 'manage' && <Manage entry={entry} s={s} onClose={onClose} />}
        </section>
      </div>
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

function host(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

function Manage({ entry, s, onClose }: { entry: AndroidEntry; s: State; onClose: () => void }) {
  const installed = isInstalled(s, entry)
  const job = s.jobs[entry.id]
  const rows: { key: string; icon: IconName; label: string; hint?: string; run: () => void; danger?: boolean }[] = []
  if (installed && !job) rows.push({ key: 'uninstall', icon: 'trash', label: 'Desinstalar', hint: 'Android te pide confirmarlo', run: () => void uninstall(entry), danger: true })
  if (installed && entry.package) {
    const pkg = entry.package
    rows.push({ key: 'android', icon: 'gear', label: 'Ajustes de Android', hint: 'Permisos, almacenamiento y notificaciones', run: () => void RecompNative.openAppSettings({ package: pkg }) })
  }
  rows.push({ key: 'github', icon: 'github', label: 'Ver en GitHub', hint: entry.repo, run: () => openUrl(`https://github.com/${entry.repo}`) })
  if (entry.upstream) {
    const up = entry.upstream
    rows.push({ key: 'upstream', icon: 'github', label: 'Proyecto original', hint: up, run: () => openUrl(`https://github.com/${up}`) })
  }
  for (const l of entry.links ?? []) rows.push({ key: l.url, icon: 'external', label: l.label, hint: host(l.url), run: () => openUrl(l.url) })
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
            <span className="dk-gtab__text">
              <b>{r.label}</b>
              {r.hint && <small>{r.hint}</small>}
            </span>
          </button>
        ))}
      </div>
      <p className="fine">
        {entry.repo}
        {entry.package ? ` · ${entry.package}` : ''}
      </p>
    </>
  )
}
