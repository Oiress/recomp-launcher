import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  CircleAlert,
  CircleArrowUp,
  Download,
  ExternalLink,
  FolderOpen,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  WifiOff
} from 'lucide-react'
import type { GameView, HubMod, HubView, InstalledMod, ModSetting, ModSettingValue, ModsView } from '@shared/types'
import { api } from '../../lib/api'
import { errMsg, useApp } from '../../lib/context'
import { ago, bytes } from '../../lib/format'
import { toSectionTop } from '../../lib/sectionTop'
import { ProgressPill, Seg, Stepper, Toggle } from '../ui'

type Pane = 'installed' | 'explore'
type Kind = 'all' | 'gameplay' | 'visual'

/** Avisos del catálogo de Modtopia, en llano. */
const WARNINGS: Record<string, { label: string; help: string; level: 'warn' | 'info' }> = {
  native_code: { label: 'Código', help: 'Trae código que se ejecuta en tu PC: tendrás que permitirlo.', level: 'warn' },
  new_repo: { label: 'Autor nuevo', help: 'Su repositorio es reciente: mira quién lo publica antes de permitir su código.', level: 'warn' },
  replaces_functions: { label: 'Cambia funciones del juego', help: 'Sustituye partes del juego: puede chocar con otros mods que toquen lo mismo.', level: 'info' },
  patches_game_files: { label: 'Cambia archivos del juego', help: 'Usa sus propios archivos en lugar de los del juego mientras está activo. Tu copia no se toca.', level: 'info' },
  network: { label: 'Usa internet', help: 'Se conecta a servidores de fuera.', level: 'info' }
}

const AFFECTS: Record<string, string> = { gameplay: 'Jugabilidad', visual: 'Visual', local: 'Solo en tu PC' }

/** La frase de la descripción que avisa de algo antes de quitar el mod (si la hay). */
function removalNote(desc?: string): string | undefined {
  return desc?.split(/(?<=[.!])\s+/).find((s) => /\b(remov|uninstall|quitar|desinstal)/i.test(s))
}

export function ModsTab({ game }: { game: GameView }) {
  const { run, confirm, tasks } = useApp()
  const id = game.entry.id
  const task = tasks[id]
  const busy = !!task
  const [pane, setPane] = useState<Pane>('installed')
  const [view, setView] = useState<ModsView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [profile, setProfile] = useState<string | undefined>()
  const [hub, setHub] = useState<HubView | null>(null)
  const [hubError, setHubError] = useState<string | null>(null)
  const [hubLoading, setHubLoading] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [working, setWorking] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<Kind>('all')

  const load = useCallback(() => {
    api.mods(id, profile).then(
      (v) => {
        setView(v)
        setError(null)
      },
      (err) => setError(errMsg(err))
    )
  }, [id, profile])

  const loadHub = useCallback(
    (refresh = false) => {
      setHubLoading(true)
      api
        .modsHub(id, refresh)
        .then(
          (h) => {
            setHub(h)
            setHubError(null)
          },
          (err) => setHubError(errMsg(err))
        )
        .finally(() => setHubLoading(false))
    },
    [id]
  )

  useEffect(() => {
    load()
  }, [load])
  useEffect(() => {
    loadHub()
  }, [loadHub])

  // Al pasar de Instalados a Explorar (o al revés), la lista empieza arriba.
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    toSectionTop(top.current)
  }, [pane])

  // Al terminar una descarga, las dos listas cambian.
  const wasBusy = useRef(busy)
  useEffect(() => {
    if (wasBusy.current && !busy) {
      load()
      loadHub()
    }
    wasBusy.current = busy
  }, [busy, load, loadHub])

  const hubById = useMemo(() => new Map((hub?.mods ?? []).map((h) => [h.id, h])), [hub])
  const ordered = (view?.mods ?? []).filter((m) => m.kind !== 'data')
  const locked = !!view?.problem

  /** Cambia algo y se queda con la lista que devuelve el launcher. */
  const apply = async (modId: string, fn: () => Promise<ModsView>) => {
    setWorking(modId)
    try {
      const v = await run(fn)
      if (v) setView(v)
      else load()
    } finally {
      setWorking(null)
    }
  }

  const allow = async (m: InstalledMod) => {
    const who = m.authors.length ? m.authors.join(', ') : 'un autor desconocido'
    const c = await confirm({
      title: `¿Permitir el código de ${m.name}?`,
      body:
        `${m.name} ${m.version} trae código que se ejecuta en tu PC con los mismos permisos que el juego. Permítelo solo si te fías de quien lo publica (${who}).` +
        (m.network.length ? ` Se conecta a: ${m.network.join(', ')}.` : '') +
        ' Si el paquete cambia, se te volverá a preguntar.',
      confirmLabel: 'Permitir'
    })
    if (c.ok) await apply(m.id, () => api.modAllow(id, m.id, view?.profile))
  }

  const remove = async (m: InstalledMod) => {
    const note = removalNote(m.description)
    const c = await confirm({
      title: `¿Quitar ${m.name}?`,
      body: `Se borra de la carpeta de mods del juego. Sus ajustes se guardan por si lo vuelves a instalar.${note ? ` Aviso de su autor: «${note}»` : ''}`,
      confirmLabel: 'Quitar',
      danger: true
    })
    if (c.ok) await apply(m.id, () => api.modRemove(id, m.id, view?.profile))
  }

  const install = async (h: HubMod) => {
    if (!h.fits) {
      const c = await confirm({
        title: `${h.name} no es para tu versión`,
        body: `Está hecho para ${h.games.length ? `la versión ${h.games.join(' o ')} del juego` : 'otra versión'}${view?.gameVersion ? ` y tú tienes la ${view.gameVersion}` : ''}. Puede que no cargue o que falle.`,
        confirmLabel: 'Instalar igualmente'
      })
      if (!c.ok) return
    }
    await run(() => api.modInstall(id, h.key))
  }

  const setSetting = (m: InstalledMod, s: ModSetting, value: ModSettingValue) => {
    // Se ve al momento; luego manda lo que haya guardado el launcher (ya ajustado al rango).
    setView((v) => v && { ...v, mods: v.mods.map((x) => (x.id !== m.id ? x : { ...x, settings: x.settings.map((y) => (y.key === s.key ? { ...y, value } : y)) })) })
    void apply(`${m.id}:${s.key}`, () => api.modSetting(id, m.id, s.key, value, view?.profile))
  }

  const hubList = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = (hub?.mods ?? []).filter(
      (h) =>
        (kind === 'all' || h.affects === kind) &&
        (!needle || h.name.toLowerCase().includes(needle) || h.description.toLowerCase().includes(needle) || h.authors.join(' ').toLowerCase().includes(needle))
    )
    const rank = (h: HubMod): number => (h.newer ? 0 : h.installed ? 2 : 1)
    return list.map((h, i) => ({ h, i })).sort((a, b) => rank(a.h) - rank(b.h) || a.i - b.i).map((x) => x.h)
  }, [hub, q, kind])

  const updates = (view?.mods ?? []).filter((m) => hubById.get(m.id)?.newer && hubById.get(m.id)?.fits).length

  return (
    <>
      <div className="mods-top" ref={top}>
        <Seg
          value={pane}
          onChange={setPane}
          options={[
            { id: 'installed', label: `Instalados${view ? ` · ${view.mods.length}` : ''}` },
            { id: 'explore', label: `Explorar${hub ? ` · ${hub.mods.length}` : ''}` }
          ]}
        />
        {updates > 0 && pane === 'installed' && (
          <span className="tag tag--update">
            <CircleArrowUp size={12} />
            {updates === 1 ? '1 actualización' : `${updates} actualizaciones`}
          </span>
        )}
        <button
          type="button"
          className="btn btn--small btn--ghost mods-top__end"
          onClick={() => game.installed && void run(() => api.openPath(`${game.installed?.installDir}\\mods`))}
        >
          <FolderOpen size={14} />
          Carpeta
        </button>
      </div>

      {task?.kind === 'mods' && (
        <div className="mods-task">
          <ProgressPill task={task} onCancel={task.cancellable ? () => void run(() => api.cancel(id)) : undefined} />
        </div>
      )}

      {pane === 'installed' ? (
        <section className="section">
          {error && (
            <div className="status-line status-line--bad">
              <CircleAlert size={17} />
              {error}
            </div>
          )}
          {view?.problem && (
            <div className="mod__alert mod__alert--bad">
              <CircleAlert size={17} />
              <span>{view.problem}</span>
            </div>
          )}
          {view === null ? (
            !error && <div className="empty">Leyendo la carpeta de mods…</div>
          ) : !view.mods.length ? (
            <div className="empty">
              No tienes mods instalados.
              <div className="btn-row btn-row--center">
                <button type="button" className="btn btn--small" onClick={() => setPane('explore')}>
                  Explorar mods
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="mods-note">
                {game.running ? 'El juego está abierto: los cambios cuentan la próxima vez que lo abras.' : 'Los cambios cuentan la próxima vez que abras el juego.'} Se cargan en este orden: si dos cambian lo mismo, gana el de más abajo.
              </p>
              {view.profiles.length > 1 && (
                <div className="card card--slim">
                  <div className="row">
                    <div className="row__main">
                      <div className="row__label">Ajustes del perfil</div>
                      <div className="row__sub mono">{view.profile}</div>
                    </div>
                    <Stepper
                      label="Perfil"
                      choices={view.profiles.map((_, i) => `Perfil ${i + 1}`)}
                      index={view.profile ? view.profiles.indexOf(view.profile) : -1}
                      onChange={(i) => setProfile(view.profiles[i])}
                    />
                  </div>
                </div>
              )}
              <ol className="mods">
                {view.mods.map((m) => {
                  const pos = ordered.findIndex((x) => x.id === m.id)
                  const up = hubById.get(m.id)
                  const update = up?.newer && up.fits ? up : undefined
                  const off = locked || working === m.id || busy
                  return (
                    <li key={m.id} className={`mod${m.enabled ? '' : ' is-off'}`}>
                      <div className="mod__head">
                        <span className="mod__order mono" title={pos >= 0 ? `Se carga en el puesto ${pos + 1}` : 'Solo archivos: no tiene orden'}>
                          {pos >= 0 ? pos + 1 : '·'}
                        </span>
                        <div className="mod__title">
                          <div className="mod__name">
                            {m.name}
                            {m.version && <span className="mod__ver mono">{m.version}</span>}
                          </div>
                          <div className="mod__tags">
                            {m.hasCode ? (
                              m.allowed ? (
                                <span className="tag tag--ok" title="Trae código y lo has permitido">
                                  <ShieldCheck size={12} />
                                  Código permitido
                                </span>
                              ) : (
                                <span className="tag tag--warn" title="Trae código que aún no has permitido">
                                  <ShieldAlert size={12} />
                                  Código sin permitir
                                </span>
                              )
                            ) : (
                              <span className="tag">{m.kind === 'data' ? 'Solo archivos' : 'Sin código'}</span>
                            )}
                            {m.affects && AFFECTS[m.affects] && <span className="tag">{AFFECTS[m.affects]}</span>}
                            {m.network.length > 0 && (
                              <span className="tag" title={`Se conecta a: ${m.network.join(', ')}`}>
                                Usa internet
                              </span>
                            )}
                            {m.authors.length > 0 && <span className="mod__by">de {m.authors.join(', ')}</span>}
                          </div>
                        </div>
                        <Toggle
                          on={m.enabled}
                          disabled={off}
                          label={m.enabled ? `Desactivar ${m.name}` : `Activar ${m.name}`}
                          onChange={(on) => void apply(m.id, () => api.modEnable(id, m.id, on, view.profile))}
                        />
                      </div>
                      {m.description && <p className="mod__desc">{m.description}</p>}
                      {m.hasCode && !m.allowed && m.enabled && (
                        <div className="mod__alert">
                          <ShieldAlert size={16} />
                          <span>Hasta que permitas su código no se carga. Puedes hacerlo aquí o cuando el juego te lo pregunte al abrirlo.</span>
                          <button type="button" className="btn btn--small" disabled={off} onClick={() => void allow(m)}>
                            Permitir
                          </button>
                        </div>
                      )}
                      <div className="mod__actions">
                        {pos >= 0 && (
                          <>
                            <button
                              type="button"
                              className="icon-btn icon-btn--tiny"
                              title="Cargar antes"
                              aria-label={`Cargar ${m.name} antes`}
                              disabled={off || pos === 0}
                              onClick={() => void apply(m.id, () => api.modMove(id, m.id, -1, view.profile))}
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn--tiny"
                              title="Cargar después"
                              aria-label={`Cargar ${m.name} después`}
                              disabled={off || pos === ordered.length - 1}
                              onClick={() => void apply(m.id, () => api.modMove(id, m.id, 1, view.profile))}
                            >
                              <ArrowDown size={14} />
                            </button>
                          </>
                        )}
                        {m.settings.length > 0 && (
                          <button
                            type="button"
                            className={expanded === m.id ? 'btn btn--small btn--ghost is-on' : 'btn btn--small btn--ghost'}
                            aria-expanded={expanded === m.id}
                            onClick={() => setExpanded(expanded === m.id ? null : m.id)}
                          >
                            <Settings2 size={14} />
                            Ajustes · {m.settings.length}
                          </button>
                        )}
                        {update && (
                          <button type="button" className="btn btn--small btn--update" disabled={off} onClick={() => void install(update)}>
                            <CircleArrowUp size={14} />
                            Actualizar a {update.version}
                          </button>
                        )}
                        <span className="mod__spacer" />
                        {m.page && (
                          <button type="button" className="btn btn--small btn--ghost" onClick={() => void run(() => api.openUrl(m.page!))}>
                            <ExternalLink size={13} />
                            Página
                          </button>
                        )}
                        <button type="button" className="icon-btn icon-btn--tiny" title="Quitar" aria-label={`Quitar ${m.name}`} disabled={off} onClick={() => void remove(m)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                      {expanded === m.id && (
                        <div className="mod__settings">
                          {m.settings.map((s) => (
                            <SettingRow key={s.key} s={s} disabled={locked || busy} onChange={(v) => setSetting(m, s, v)} />
                          ))}
                          {view.profile && <p className="hint">Si tu perfil ya cambiaba un ajuste, se cambia en tu perfil; si no, para todos.</p>}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ol>
              {view.gameVersion && (
                <p className="hint">
                  Modtopia · preparado para la versión {view.gameVersion} del juego. Si un mod nuevo necesita reconstruir el juego, la recomp te lo pedirá al abrirlo.
                </p>
              )}
            </>
          )}
        </section>
      ) : (
        <section className="section">
          <div className="toolbar">
            <label className="search">
              <Search size={15} />
              <input value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Buscar mods" spellCheck={false} aria-label="Buscar mods" />
            </label>
            <Seg
              value={kind}
              onChange={setKind}
              options={[
                { id: 'all', label: 'Todos' },
                { id: 'gameplay', label: 'Jugabilidad' },
                { id: 'visual', label: 'Visual' }
              ]}
            />
          </div>
          {hub?.offline && (
            <div className="status-line status-line--warn">
              <WifiOff size={17} />
              Sin conexión con el catálogo: es la última lista guardada.
            </div>
          )}
          {hubError && (
            <div className="status-line status-line--bad">
              <CircleAlert size={17} />
              {hubError}
            </div>
          )}
          {hub === null ? (
            !hubError && <div className="empty">Consultando el catálogo de mods…</div>
          ) : !hubList.length ? (
            <div className="empty">Ningún mod coincide.</div>
          ) : (
            <ul className="hub">
              {hubList.map((h) => (
                <li key={h.key} className={h.installed && !h.newer ? 'hub-mod is-installed' : 'hub-mod'}>
                  <div className="hub-mod__head">
                    <div className="hub-mod__title">
                      <div className="mod__name">
                        {h.name}
                        <span className="mod__ver mono">{h.version}</span>
                      </div>
                      <div className="row__sub">
                        {h.authors.join(', ') || 'Autor desconocido'} · {bytes(h.size)}
                        {h.published ? ` · ${ago(h.published)}` : ''}
                        {h.installed && h.newer ? ` · tienes la ${h.installed}` : ''}
                      </div>
                    </div>
                    {h.installed && !h.newer ? (
                      <span className="tag tag--ok hub-mod__state">
                        <Check size={12} />
                        Instalado{h.installed !== h.version ? ` (${h.installed})` : ''}
                      </span>
                    ) : h.newer ? (
                      <button type="button" className="btn btn--small btn--update" disabled={busy} onClick={() => void install(h)}>
                        <CircleArrowUp size={14} />
                        Actualizar
                      </button>
                    ) : (
                      <button type="button" className="btn btn--small btn--accent" disabled={busy} onClick={() => void install(h)}>
                        <Download size={14} />
                        Instalar
                      </button>
                    )}
                  </div>
                  <p className="mod__desc">{h.description}</p>
                  <div className="mod__tags">
                    {!h.fits && (
                      <span className="tag tag--bad" title={h.games.length ? `Hecho para la versión ${h.games.join(', ')}` : undefined}>
                        No es para tu versión
                      </span>
                    )}
                    {h.affects && AFFECTS[h.affects] && <span className="tag">{AFFECTS[h.affects]}</span>}
                    {h.warnings.map((w) => {
                      const info = WARNINGS[w]
                      return (
                        <span key={w} className={info?.level === 'warn' ? 'tag tag--warn' : 'tag'} title={info?.help}>
                          {info?.label ?? w}
                        </span>
                      )
                    })}
                    {h.page && (
                      <button type="button" className="link mod__link" onClick={() => void run(() => api.openUrl(h.page!))}>
                        Página
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {hub && (
            <p className="hint">
              Catálogo de Modtopia · lista {hub.generated ? `de ${ago(hub.generated)}` : 'guardada'} · se instalan comprobando su suma SHA-256.{' '}
              <button type="button" className="link" onClick={() => void run(() => api.openUrl(hub.site))}>
                Ver la web
              </button>{' '}
              ·{' '}
              <button type="button" className="link" disabled={hubLoading} onClick={() => loadHub(true)}>
                {hubLoading ? 'Actualizando…' : 'Actualizar la lista'}
              </button>
            </p>
          )}
        </section>
      )}
    </>
  )
}

/* ---------------------------------- ajustes ---------------------------------- */

function SettingRow({ s, disabled, onChange }: { s: ModSetting; disabled: boolean; onChange: (v: ModSettingValue) => void }) {
  const changed = s.value !== s.default
  const range = s.type === 'number' && (s.min !== undefined || s.max !== undefined) ? `${s.min ?? '−∞'} – ${s.max ?? '∞'}` : null
  const sub = [range, changed ? `por defecto: ${typeof s.default === 'boolean' ? (s.default ? 'sí' : 'no') : String(s.default) || 'vacío'}` : null]
    .filter(Boolean)
    .join(' · ')
  return (
    <div className="row">
      <div className="row__main">
        <div className="row__label">
          {s.label}
          {s.restart && <span className="tag mod__restart">Al reiniciar</span>}
        </div>
        {sub && <div className="row__sub">{sub}</div>}
      </div>
      {s.type === 'bool' ? (
        <Toggle on={s.value === true} disabled={disabled} label={s.label} onChange={(v) => onChange(v)} />
      ) : s.type === 'choice' ? (
        <Stepper
          label={s.label}
          choices={s.choices ?? []}
          index={(s.choices ?? []).indexOf(String(s.value))}
          disabled={disabled}
          onChange={(i) => onChange((s.choices ?? [])[i])}
        />
      ) : s.type === 'number' ? (
        <NumStep s={s} disabled={disabled} onCommit={onChange} />
      ) : (
        <TextSetting s={s} disabled={disabled} onCommit={onChange} />
      )}
    </div>
  )
}

const fmt = (n: number): string => n.toLocaleString('es-ES', { maximumFractionDigits: 4, useGrouping: false })

function NumStep({ s, disabled, onCommit }: { s: ModSetting; disabled: boolean; onCommit: (n: number) => void }) {
  const value = typeof s.value === 'number' ? s.value : Number(s.value) || 0
  const [text, setText] = useState(fmt(value))
  useEffect(() => setText(fmt(value)), [value])
  const step = s.step && s.step > 0 ? s.step : 1
  const clamp = (n: number): number => Math.min(s.max ?? Infinity, Math.max(s.min ?? -Infinity, n))
  const commit = (n: number) => {
    if (!Number.isFinite(n)) return setText(fmt(value))
    const c = Math.round(clamp(n) * 1e6) / 1e6
    setText(fmt(c))
    if (c !== value) onCommit(c)
  }
  const atMin = s.min !== undefined && value <= s.min
  const atMax = s.max !== undefined && value >= s.max
  // Con el mando (big picture) se enfoca entero: ← → cambian el valor y A abre el teclado para escribirlo.
  return (
    <div
      className="numstep"
      role="group"
      aria-label={s.label}
      tabIndex={-1}
      data-nav={disabled ? undefined : ''}
      data-nav-value=""
      onKeyDown={(ev) => {
        if (disabled || ev.target !== ev.currentTarget) return
        if (ev.key === 'ArrowLeft' && !atMin) commit(value - step)
        else if (ev.key === 'ArrowRight' && !atMax) commit(value + step)
        else return
        ev.preventDefault()
      }}
    >
      <button type="button" tabIndex={-1} aria-label="Menos" disabled={disabled || atMin} onClick={() => commit(value - step)}>
        −
      </button>
      <input
        className="mono"
        inputMode="decimal"
        value={text}
        disabled={disabled}
        aria-label={s.label}
        onChange={(ev) => setText(ev.target.value)}
        onBlur={() => commit(Number(text.replace(',', '.')))}
        onKeyDown={(ev) => {
          if (ev.key === 'Enter') ev.currentTarget.blur()
        }}
      />
      <button type="button" tabIndex={-1} aria-label="Más" disabled={disabled || atMax} onClick={() => commit(value + step)}>
        +
      </button>
    </div>
  )
}

function TextSetting({ s, disabled, onCommit }: { s: ModSetting; disabled: boolean; onCommit: (v: string) => void }) {
  const value = String(s.value)
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  return (
    <input
      className={s.type === 'key' ? 'input input--short input--mono' : 'input input--short'}
      value={text}
      disabled={disabled}
      maxLength={200}
      spellCheck={false}
      aria-label={s.label}
      placeholder={s.type === 'key' ? 'Tecla (p. ej. F12)' : ''}
      onChange={(ev) => setText(ev.target.value)}
      onBlur={() => {
        if (text !== value) onCommit(text)
      }}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter') ev.currentTarget.blur()
      }}
    />
  )
}
