// La ficha de un juego: instalar, actualizar, jugar y desinstalar, y todo lo que hay que saber de él
// (lo que pide, cómo prepararlo, dónde guarda, mods, logros y controles).
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { androidVersion, KIND_LABEL, type AndroidEntry } from '@shared/android'
import { consoleInfo } from '@shared/consoles'
import { bytes, dateTime } from '@renderer/lib/format'
import { Markdown } from '@renderer/lib/markdown'
import { Art, ConsoleChip, Icon, Progress, Sheet, Spinner, type IconName } from '../components/ui'
import { pickRelease } from '../lib/apkpick'
import { entryById, isInstalled, updateFor, useApp, type Job, type State } from '../lib/app'
import { loadReleases, removeUserEntry, uninstall } from '../lib/actions'
import { cancel, grantPermission, install, trustAndInstall, uninstallThenInstall } from '../lib/installer'
import { openUrl, RecompNative } from '../lib/native'
import { DeckCtx } from '../deck/pad'
import { CloudSaves, usePlay } from './Cloud'

export function GameSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useApp()
  const entry = entryById(s, id)
  useEffect(() => {
    if (entry) void loadReleases(entry)
    // Solo al abrir la ficha (o si cambia de repositorio).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.repo])
  if (!entry) return null
  return (
    <Sheet onClose={onClose} label={entry.name}>
      <GameBody entry={entry} s={s} onClose={onClose} />
    </Sheet>
  )
}

function GameBody({ entry, s, onClose }: { entry: AndroidEntry; s: State; onClose: () => void }) {
  const c = consoleInfo(entry.console)
  const installed = isInstalled(s, entry)
  const pkg = entry.package ? s.packages[entry.package] : undefined
  const job = s.jobs[entry.id]
  const rel = s.releases[entry.repo]
  const latest = useLatest(entry, s)
  const update = updateFor(s, entry)
  const accent = entry.art?.accent ?? c.color

  return (
    <div className="game" style={{ '--accent': accent } as React.CSSProperties}>
      <header className="game__hero">
        <Art entry={entry} kind="hero" className="game__heroart" eager />
        <div className="game__shade" />
        <button type="button" className="iconbtn game__close" onClick={onClose} aria-label="Cerrar">
          <Icon name="back" />
        </button>
        <div className="game__title">
          {entry.art?.logo ? (
            <img className="game__logo" src={entry.art.logo} alt={entry.name} referrerPolicy="no-referrer" />
          ) : (
            <h1>{entry.name}</h1>
          )}
          <div className="game__meta">
            <ConsoleChip id={entry.console} />
            <span className="chip">{KIND_LABEL[entry.kind]}</span>
            {entry.project && <span className="game__project">{entry.project}</span>}
          </div>
        </div>
      </header>

      <div className="game__content">
        <section className="game__actions">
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
          <div className="game__secondary">
            {installed && !job && (
              <button type="button" className="btn btn--ghost" onClick={() => void uninstall(entry)}>
                <Icon name="trash" /> Desinstalar
              </button>
            )}
            {installed && entry.package && (
              <button type="button" className="btn btn--ghost" onClick={() => void RecompNative.openAppSettings({ package: entry.package })}>
                <Icon name="gear" /> Ajustes de Android
              </button>
            )}
            <button type="button" className="btn btn--ghost" onClick={() => openUrl(`https://github.com/${entry.repo}`)}>
              <Icon name="github" /> GitHub
            </button>
            {entry.source === 'user' && !installed && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  removeUserEntry(entry.id)
                  onClose()
                }}
              >
                <Icon name="close" /> Quitar de la lista
              </button>
            )}
          </div>
        </section>

        <GameInfo entry={entry} s={s} cloud />

        {latest?.release.body?.trim() && <ReleaseNotes tag={latest.release.tag} date={latest.release.published} body={latest.release.body} />}

        {(entry.links?.length || entry.upstream) && (
          <Section icon="external" title="Enlaces">
            <div className="links">
              {entry.upstream && (
                <button type="button" className="btn btn--ghost" onClick={() => openUrl(`https://github.com/${entry.upstream}`)}>
                  <Icon name="github" /> Proyecto original
                </button>
              )}
              {entry.links?.map((l) => (
                <button key={l.url} type="button" className="btn btn--ghost" onClick={() => openUrl(l.url)}>
                  <Icon name="external" /> {l.label}
                </button>
              ))}
            </div>
          </Section>
        )}

        <p className="game__foot">
          {entry.repo}
          {entry.package ? ` · ${entry.package}` : ''}
        </p>
      </div>
    </div>
  )
}

/**
 * Lo que hay que saber del juego: qué es, qué pide, dónde van sus ficheros, partidas, mods… En el modo
 * Deck, la nube va en su propia pestaña (cloud = false) y cada bloque de texto se puede enfocar.
 */
export function GameInfo({ entry, s, cloud }: { entry: AndroidEntry; s: State; cloud?: boolean }) {
  const deck = useContext(DeckCtx)
  return (
    <>
      {entry.description && <p className="game__desc" tabIndex={deck ? 0 : undefined}>{entry.description}</p>}

      {entry.notes && (
        <div className="note note--warn" tabIndex={deck ? 0 : undefined}>
          <Icon name="alert" />
          <p>{entry.notes}</p>
        </div>
      )}

      {entry.source !== 'builtin' && (
        <div className="note" tabIndex={deck ? 0 : undefined}>
          <Icon name="info" />
          <p>
            {entry.source === 'user'
              ? 'Lo has añadido tú: el launcher no lo ha revisado. Lo que pide para jugar está en su página de GitHub.'
              : 'Viene del catálogo público y el launcher aún no lo ha revisado a fondo. Lo que pide para jugar está en su página de GitHub.'}
          </p>
        </div>
      )}

      <Compat entry={entry} s={s} />

      {(entry.requires || entry.setup?.length) && (
        <Section icon="box" title="Lo que pones tú">
          {entry.requires && <p>{entry.requires}</p>}
          {entry.setup?.length ? (
            <ol className="steps">
              {entry.setup.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          ) : null}
          <p className="fine">El launcher nunca descarga los ficheros del juego: salen siempre de tu propia copia.</p>
        </Section>
      )}

      {entry.data && (
        <Section icon="folder" title="Dónde van tus ficheros">
          <p>{entry.data}</p>
        </Section>
      )}

      {entry.saves?.length ? <Saves entry={entry} /> : null}

      {cloud && entry.crossSave && <CloudSaves entry={entry} />}

      {entry.mods && (
        <Section icon="puzzle" title="Mods">
          <p>{entry.mods}</p>
        </Section>
      )}
      {entry.achievements && (
        <Section icon="trophy" title="Logros">
          <p>{entry.achievements}</p>
        </Section>
      )}
      {entry.controls && (
        <Section icon="gamepad" title="Controles">
          <p>{entry.controls}</p>
        </Section>
      )}
    </>
  )
}

/** La versión que se instalaría (según el móvil y si quieres las preliminares). */
export function useLatest(entry: AndroidEntry, s: State) {
  const list = s.releases[entry.repo]?.list
  const device = s.device
  return useMemo(
    () => (list && device ? pickRelease(list, entry, device.abis, s.settings.prerelease) : null),
    [list, device, entry, s.settings.prerelease]
  )
}

export function StatusLine({ installed, versionName, update }: { installed: boolean; versionName?: string; update?: string }) {
  if (!installed) return <p className="status">No instalado</p>
  return (
    <p className="status status--ok">
      <Icon name="check" size={18} /> Instalado{versionName ? ` · ${versionName}` : ''}
      {update && <span className="status__new">Nueva: {update}</span>}
    </p>
  )
}

export function MainActions({
  entry,
  installed,
  update,
  latest,
  loading,
  error
}: {
  entry: AndroidEntry
  installed: boolean
  update: { tag: string; size: number } | null
  latest: { tag: string; size: number } | null
  loading: boolean
  error?: string
}) {
  const p = usePlay(entry)
  if (installed)
    return (
      <div className="game__buttons">
        <button type="button" className="btn btn--primary btn--big" data-autofocus disabled={p.checking} onClick={p.start}>
          {p.checking ? <Spinner /> : <Icon name="play" />} Jugar
        </button>
        {p.dialog}
        {update && (
          <button type="button" className="btn btn--accent btn--big" onClick={() => void install(entry)}>
            <Icon name="download" /> Actualizar a {update.tag}
            <small>{bytes(update.size)}</small>
          </button>
        )}
      </div>
    )
  return (
    <div className="game__buttons">
      <button type="button" className="btn btn--primary btn--big" data-autofocus onClick={() => void install(entry)}>
        <Icon name="download" /> Instalar{latest ? ` ${latest.tag}` : ''}
        {latest && <small>{bytes(latest.size)}</small>}
        {!latest && loading && <Spinner />}
      </button>
      {error && <p className="error">{error}</p>}
      {!latest && !loading && !error && <p className="fine">Aún no sé qué versión hay: se mira al instalar.</p>}
    </div>
  )
}

const PHASE_TEXT: Record<string, string> = {
  release: 'Buscando la última versión…',
  extract: 'Sacando el APK del zip…',
  verify: 'Comprobando el APK…',
  install: 'Esperando a que confirmes en Android…'
}

export function JobPanel({ entry, job }: { entry: AndroidEntry; job: Job }) {
  if (job.phase === 'needs' || job.phase === 'error' || job.phase === 'cancelled') {
    const isError = job.phase === 'error'
    return (
      <div className={isError ? 'job job--error' : 'job job--needs'}>
        <p>
          <Icon name={isError ? 'alert' : 'info'} size={20} /> {job.message}
        </p>
        <div className="game__buttons">
          {job.needs === 'permission' && (
            <button type="button" className="btn btn--primary" data-autofocus onClick={() => void grantPermission(entry)}>
              <Icon name="shield" /> Dar permiso
            </button>
          )}
          {job.needs === 'uninstall' && (
            <button type="button" className="btn btn--danger" data-autofocus onClick={() => void uninstallThenInstall(entry)}>
              <Icon name="trash" /> Desinstalar la que tengo
            </button>
          )}
          {job.needs === 'trust' && (
            <button type="button" className="btn btn--danger" onClick={() => void trustAndInstall(entry)}>
              Instalar igualmente
            </button>
          )}
          {(isError || (job.phase === 'needs' && !job.needs)) && (
            <button type="button" className="btn btn--primary" data-autofocus onClick={() => void install(entry)}>
              <Icon name="refresh" /> Reintentar
            </button>
          )}
          <button type="button" className="btn btn--ghost" data-autofocus={job.needs === 'trust' ? true : undefined} onClick={() => void cancel(entry)}>
            {isError ? 'Cerrar' : 'Cancelar'}
          </button>
        </div>
      </div>
    )
  }
  const downloading = job.phase === 'download'
  const pct = downloading && job.total ? (job.done ?? 0) / job.total : undefined
  return (
    <div className="job">
      <div className="job__row">
        <span>
          {downloading
            ? job.paused
              ? 'En pausa: esperando conexión…'
              : `Descargando${job.tag ? ` ${job.tag}` : ''} · ${bytes(job.done ?? 0)} de ${bytes(job.total)}`
            : (PHASE_TEXT[job.phase] ?? job.message)}
        </span>
        {pct !== undefined && <span className="job__pct">{Math.floor(pct * 100)} %</span>}
      </div>
      <Progress value={pct} indeterminate={!downloading} />
      {(downloading || job.phase === 'release') && (
        <button type="button" className="btn btn--ghost" data-autofocus onClick={() => void cancel(entry)}>
          <Icon name="close" /> Cancelar
        </button>
      )}
    </div>
  )
}

function Compat({ entry, s }: { entry: AndroidEntry; s: State }) {
  const d = s.device
  if (!d || (!entry.minSdk && !entry.abis?.length && !entry.graphics)) return null
  const rows: { label: string; value: string; ok?: boolean }[] = []
  if (entry.minSdk) rows.push({ label: 'Android', value: `${androidVersion(entry.minSdk)} o más`, ok: d.sdk >= entry.minSdk })
  if (entry.abis?.length) rows.push({ label: 'Procesador', value: entry.abis.join(', '), ok: entry.abis.some((a) => d.abis.includes(a)) })
  if (entry.graphics)
    rows.push({ label: 'Gráficos', value: `${entry.graphics} (el tuyo: ${d.vulkan ? `Vulkan ${d.vulkan}, ` : ''}OpenGL ES ${d.glEs})` })
  return (
    <Section icon="phone" title="Tu móvil">
      <ul className="compat">
        {rows.map((r) => (
          <li key={r.label} className={r.ok === false ? 'is-bad' : r.ok ? 'is-ok' : ''}>
            <span>{r.label}</span>
            <strong>{r.value}</strong>
            {r.ok !== undefined && <Icon name={r.ok ? 'check' : 'alert'} size={18} />}
          </li>
        ))}
      </ul>
    </Section>
  )
}

export function placeText(p: string, pkg?: string): string {
  return p
    .replace('{storage}', 'Almacenamiento interno')
    .replace('{data}', `Android/data/${pkg ?? '<la app>'}/files`)
    .replace('{internal}', 'Datos privados de la app')
}

function Saves({ entry }: { entry: AndroidEntry }) {
  const inside = entry.saves!.some((p) => p.includes('{internal}') || p.includes('{data}'))
  return (
    <Section icon="folder" title="Tus partidas">
      <ul className="paths">
        {entry.saves!.map((p) => (
          <li key={p}>
            <code>{placeText(p, entry.package)}</code>
          </li>
        ))}
      </ul>
      {inside && <p className="fine">Se borran al desinstalar el juego: si lo vas a quitar, copia antes esa carpeta.</p>}
    </Section>
  )
}

export function ReleaseNotes({ tag, date, body }: { tag: string; date: string; body: string }) {
  const [open, setOpen] = useState(false)
  const long = body.length > 700
  return (
    <Section icon="spark" title={`Novedades de ${tag}`} aside={dateTime(date)}>
      <div className={open || !long ? 'notes' : 'notes is-clipped'}>
        <Markdown text={body} open={openUrl} className="md" />
      </div>
      {long && (
        <button type="button" className="btn btn--ghost btn--small" onClick={() => setOpen((v) => !v)}>
          {open ? 'Ver menos' : 'Ver todo'}
        </button>
      )}
    </Section>
  )
}

export function Section({ icon, title, aside, children }: { icon: IconName; title: string; aside?: string; children: ReactNode }) {
  // En el modo Deck, un apartado solo de texto se enfoca con la cruceta (para leerlo entero).
  const deck = useContext(DeckCtx)
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (deck && !el.querySelector('button, a[href], input, select, textarea')) el.tabIndex = 0
    else el.removeAttribute('tabindex')
  })
  return (
    <section className="section" ref={ref}>
      <h2 className="section__title">
        <Icon name={icon} size={20} />
        <span>{title}</span>
        {aside && <small>{aside}</small>}
      </h2>
      <div className="section__body">{children}</div>
    </section>
  )
}
