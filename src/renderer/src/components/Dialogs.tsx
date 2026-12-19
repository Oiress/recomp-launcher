import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, CloudDownload, FileText, FolderOpen, LoaderCircle, Play, Plus, Search, Sparkles, TriangleAlert } from 'lucide-react'
import { repoLabel } from '@shared/forge'
import { versionGap, versionGapText } from '@shared/savesync'
import type { AddPreview, CatalogEntry, GameView, PrepareResult, RLInput, SyncVerdict } from '@shared/types'
import { api, type DetectResult } from '../lib/api'
import { errMsg, useApp, type ConfirmOptions, type ConfirmResult } from '../lib/context'
import { ago, bytes, CONSOLE_OPTIONS, dateTime } from '../lib/format'
import { AntivirusNotice } from './Antivirus'
import { BuildProgress } from './BuildProgress'
import { Cover, Modal, ProgressPill, Toggle } from './ui'
import { downloadsFor } from '../lib/os'

/* ------------------------------- confirmar ------------------------------- */

export function ConfirmDialog({ opts, onDone }: { opts: ConfirmOptions; onDone: (r: ConfirmResult) => void }) {
  const [checked, setChecked] = useState(false)
  const cancel = () => onDone({ ok: false, checked: false })
  return (
    <Modal onClose={cancel} labelledBy="confirm-title">
      <h2 className="modal__title" id="confirm-title">
        {opts.title}
      </h2>
      {opts.body && <p className="modal__lead">{opts.body}</p>}
      {opts.checkbox && (
        <div className="check">
          <Toggle on={checked} onChange={setChecked} label={opts.checkbox} />
          <span onClick={() => setChecked((v) => !v)}>{opts.checkbox}</span>
        </div>
      )}
      <div className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={cancel} autoFocus={opts.danger}>
          Cancelar
        </button>
        <button type="button" className={opts.danger ? 'btn btn--danger' : 'btn btn--primary btn--modal'} onClick={() => onDone({ ok: true, checked })} autoFocus={!opts.danger}>
          {opts.confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

/* -------------------------------- preparar -------------------------------- */

function inputExtensions(inp: RLInput): string[] {
  return (inp.formats ?? []).filter((f) => f.type === 'file').flatMap((f) => f.extensions ?? [])
}

export function SetupDialog({ game, onClose }: { game: GameView; onClose: () => void }) {
  const { tasks, notify, run } = useApp()
  const e = game.entry
  const inputs = game.manifest?.inputs ?? game.previewInputs ?? []
  // La preparación anterior guardó lo que necesita de tu copia: se puede reconstruir sin ella.
  const rebuild = !!game.manifest?.rebuildsWithoutCopy
  /** Tu copia y lo que va con ella (actualización, DLC): al reconstruir no se vuelven a pasar. */
  const partOfCopy = (inp: RLInput): boolean =>
    inp.id === 'game' || inp.role === 'update' || inp.role === 'dlc' || inp.id === 'update' || inp.id === 'dlc'
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v = { ...(game.manifest?.sharedValues ?? {}), ...(game.installed?.inputs ?? {}) }
    if (rebuild) for (const inp of inputs) if (partOfCopy(inp)) delete v[inp.id]
    return v
  })
  const options = game.manifest?.prepareOptions ?? []
  const [ticked, setTicked] = useState<string[]>(
    () => game.installed?.prepareOptions ?? options.filter((o) => (o.license ? false : (o.default ?? true))).map((o) => o.id)
  )
  /** Formatos de tu copia para los que hace falta este fichero (p. ej. las keys, solo para .xci y .nsp). */
  const onlyFor = (id: string): string[] =>
    inputs.flatMap((i) =>
      (i.formats ?? []).filter((f) => f.requires?.includes(id)).flatMap((f) => (f.type === 'folder' ? ['una carpeta'] : (f.extensions ?? []).map((x) => `.${x}`)))
    )
  const [wrong, setWrong] = useState<{ id: string; reason: string } | null>(null)
  const [failure, setFailure] = useState<PrepareResult | null>(null)
  const [running, setRunning] = useState(false)
  const alive = useRef(true)
  useEffect(
    () => () => {
      alive.current = false
    },
    []
  )
  const task = tasks[e.id]
  const background = !running && task?.kind === 'prepare'
  // Abierto para ver una preparación que ya iba en segundo plano («Ver el progreso»): cuando acaba,
  // se cierra. El aviso dice cómo fue; volver al formulario parecería que hay que prepararlo otra vez.
  // La que empieza este mismo diálogo no: esa la cierra start() o se queda enseñando el fallo.
  const startedHere = useRef(false)
  const watching = useRef(false)
  useEffect(() => {
    if (background && !startedHere.current) watching.current = true
    else if (!background && watching.current) onClose()
  }, [background, onClose])

  const pick = async (inp: RLInput, kind: 'file' | 'folder') => {
    const title = inp.label ?? inp.id
    try {
      const p = kind === 'folder' ? await api.pickFolder(title) : await api.pickFile(title, inputExtensions(inp))
      if (p) {
        setValues((v) => ({ ...v, [inp.id]: p }))
        setWrong((w) => (w?.id === inp.id ? null : w))
      }
    } catch (err) {
      notify('error', errMsg(err))
    }
  }

  const start = async () => {
    startedHere.current = true
    setRunning(true)
    setWrong(null)
    setFailure(null)
    try {
      const r = await api.prepare(e.id, values, ticked)
      if (!alive.current) {
        if (!r.ok) notify('error', r.wrongInput?.reason ?? r.message ?? 'La preparación no terminó bien.')
        return
      }
      if (r.ok) onClose()
      else {
        if (r.wrongInput) setWrong(r.wrongInput)
        setFailure(r)
      }
    } catch (err) {
      if (alive.current) setFailure({ ok: false, message: errMsg(err) })
      else notify('error', errMsg(err))
    } finally {
      if (alive.current) setRunning(false)
    }
  }

  const working = running || background
  // Lo primero que falta por elegir se lleva el foco al abrir: con el mando (o Intro), lo primero
  // es elegir tu copia, no preparar sin ella. Con todo elegido, el foco va a «Preparar».
  const missing = inputs.find((i) => !values[i.id] && !i.optional && !onlyFor(i.id).length && !(rebuild && partOfCopy(i)))?.id
  return (
    <Modal onClose={onClose} wide labelledBy="setup-title">
      <h2 className="modal__title" id="setup-title">
        Preparar {e.name}
      </h2>
      <p className="modal__lead">
        {game.manifest?.prepareLabel ? `${game.manifest.prepareLabel}. ` : ''}Elige los archivos de tu copia del juego. No se suben a ningún sitio: solo se
        usan en este PC.
      </p>

      {rebuild && (
        <p className="hint">
          La preparación anterior guardó lo que necesita de tu copia: puedes reconstruir sin elegirla otra vez. Elige tu copia solo si quieres usar otra
          (para cambiar la actualización o el DLC, elígela también).
        </p>
      )}
      {inputs.map((inp) => {
        const kinds = new Set((inp.formats?.length ? inp.formats : [{ type: 'file' as const }]).map((f) => f.type))
        const exts = inputExtensions(inp)
        const err = wrong && wrong.id === inp.id ? wrong.reason : null
        const only = onlyFor(inp.id)
        const notNeeded = rebuild && partOfCopy(inp)
        const removable = inp.optional || only.length > 0 || notNeeded || !!inp.shared
        return (
          <div key={inp.id} className={err ? 'input-row is-wrong' : 'input-row'}>
            <div className="input-row__label">
              {inp.label ?? inp.id}{' '}
              {only.length > 0 ? (
                <span className="tag">Solo si tu copia es {only.join(', ')}</span>
              ) : notNeeded ? (
                <span className="tag">No hace falta para reconstruir</span>
              ) : inp.optional ? (
                <span className="tag">Opcional</span>
              ) : null}
            </div>
            {inp.help && <div className="input-row__help">{inp.help}</div>}
            {inp.shared && game.manifest?.sharedValues?.[inp.id] === values[inp.id] && values[inp.id] && (
              <div className="input-row__help">Es el mismo que elegiste para otro juego: se guarda solo en este PC.</div>
            )}
            <div className="field">
              <input
                className={err ? 'input input--mono is-wrong' : 'input input--mono'}
                readOnly
                value={values[inp.id] ?? ''}
                placeholder={exts.length ? `Archivo .${exts.join(' / .')}` : 'Sin elegir'}
                title={values[inp.id]}
              />
              {kinds.has('file') && (
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={working}
                  autoFocus={inp.id === missing}
                  data-nav-default={inp.id === missing ? '' : undefined}
                  onClick={() => void pick(inp, 'file')}
                >
                  <FileText size={15} />
                  Archivo
                </button>
              )}
              {kinds.has('folder') && (
                <button
                  type="button"
                  className="btn btn--small"
                  disabled={working}
                  autoFocus={inp.id === missing && !kinds.has('file')}
                  data-nav-default={inp.id === missing && !kinds.has('file') ? '' : undefined}
                  onClick={() => void pick(inp, 'folder')}
                >
                  <FolderOpen size={15} />
                  Carpeta
                </button>
              )}
              {removable && values[inp.id] && (
                <button
                  type="button"
                  className="btn btn--small btn--ghost"
                  disabled={working}
                  onClick={() =>
                    setValues((v) => {
                      const next = { ...v }
                      delete next[inp.id]
                      return next
                    })
                  }
                >
                  Quitar
                </button>
              )}
            </div>
            {err && <div className="input-row__error">{err}</div>}
          </div>
        )
      })}
      {!inputs.length && <div className="empty">Esta recomp no necesita archivos: solo hay que ejecutar su preparación.</div>}

      {options.length > 0 && (
        <div className="prep-options">
          {options.map((o) => {
            const on = ticked.includes(o.id)
            return (
              <div key={o.id} className="prep-option">
                <Toggle on={on} disabled={working} label={o.label} onChange={(v) => setTicked((t) => (v ? [...t, o.id] : t.filter((x) => x !== o.id)))} />
                <div>
                  <div className="prep-option__label">
                    {o.label} {o.required && <span className="tag">Hace falta</span>}
                  </div>
                  {o.note && <div className="input-row__help">{o.note}</div>}
                  {o.license && (
                    <div className="input-row__help">
                      Marcarla es aceptar la{' '}
                      <button type="button" className="link" onClick={() => void run(() => api.openUrl(o.license!.url))}>
                        {o.license.name}
                      </button>
                      .
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {working && task && (
        <div className="modal__progress">
          {task.kind === 'prepare' ? (
            <BuildProgress
              task={task}
              onCancel={task.cancellable ? () => void run(() => api.cancel(e.id)) : undefined}
              onOpenLog={(f) => void run(() => api.openPath(f))}
            />
          ) : (
            <ProgressPill task={task} onCancel={task.cancellable ? () => void run(() => api.cancel(e.id)) : undefined} />
          )}
          <p className="hint">La primera vez puede tardar bastante. Puedes cerrar esta ventana: sigue en segundo plano y la barra se ve también en la portada.</p>
        </div>
      )}

      {failure && !failure.ok && (!failure.wrongInput || failure.message || failure.lastLines?.length || failure.logFile) && (
        <div className="input-row is-wrong modal__progress">
          <div className="input-row__label">La preparación no terminó bien</div>
          {failure.message && <div className="input-row__help">{failure.message}</div>}
          {failure.code !== undefined && !/código/i.test(failure.message ?? '') && (
            <div className="input-row__help">Código de salida {failure.code}</div>
          )}
          {failure.lastLines?.length ? <pre className="log">{failure.lastLines.join('\n')}</pre> : null}
          {failure.logFile && (
            <button type="button" className="link" onClick={() => void run(() => api.openPath(failure.logFile!))}>
              <FileText size={14} />
              Abrir el registro completo
            </button>
          )}
        </div>
      )}

      <div className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          {working ? 'Seguir en segundo plano' : 'Cancelar'}
        </button>
        {!working && (
          <button type="button" className="btn btn--primary btn--modal" onClick={() => void start()} autoFocus={!missing}>
            <Sparkles size={18} />
            {failure ? 'Reintentar' : 'Preparar'}
          </button>
        )}
      </div>
    </Modal>
  )
}

/* ------------------------- incorporar instalación ------------------------- */

export function AdoptDialog({ game, onClose }: { game: GameView; onClose: () => void }) {
  const { notify } = useApp()
  const e = game.entry
  const [dir, setDir] = useState<string | null>(null)
  const [det, setDet] = useState<DetectResult | null>(null)
  const [checking, setChecking] = useState(false)
  const [saving, setSaving] = useState(false)

  const choose = async () => {
    let p: string | null = null
    try {
      p = await api.pickFolder(`Carpeta de ${e.project ?? e.name}`)
    } catch (err) {
      notify('error', errMsg(err))
    }
    if (!p) return
    setDir(p)
    setDet(null)
    setChecking(true)
    try {
      setDet(await api.detectInstall(e.id, p))
    } catch (err) {
      setDet({ ok: false, hasManifest: false, prepared: false, message: errMsg(err) })
    } finally {
      setChecking(false)
    }
  }

  const adopt = async () => {
    if (!dir) return
    setSaving(true)
    try {
      await api.adopt(e.id, dir)
      onClose()
    } catch (err) {
      notify('error', errMsg(err))
      setSaving(false)
    }
  }

  return (
    <Modal onClose={onClose} labelledBy="adopt-title">
      <h2 className="modal__title" id="adopt-title">
        Ya tengo {e.project ?? e.name}
      </h2>
      <p className="modal__lead">
        Si ya lo descargaste en otra carpeta, el launcher lo usa tal cual. No mueve ni borra nada de esa carpeta, y guarda una copia de tus partidas al
        incorporarla.
      </p>
      <div className="field">
        <input className="input input--mono" readOnly value={dir ?? ''} placeholder="Ninguna carpeta elegida" title={dir ?? undefined} />
        <button type="button" className="btn btn--small" onClick={() => void choose()} disabled={checking || saving} autoFocus>
          <FolderOpen size={15} />
          Elegir carpeta
        </button>
      </div>
      <div className="modal__status">
        {checking && (
          <div className="status-line status-line--info">
            <LoaderCircle size={17} className="spin" />
            Comprobando la carpeta…
          </div>
        )}
        {det?.ok && (
          <>
            <div className="status-line status-line--ok">
              <CircleCheck size={17} />
              Encontrado {e.project ?? e.name}
              {det.version ? ` ${det.version}` : ''}
            </div>
            <div className={det.prepared ? 'status-line status-line--ok' : 'status-line status-line--info'}>
              {det.prepared ? <CircleCheck size={17} /> : <Sparkles size={17} />}
              {det.prepared ? 'Ya está preparado con tu copia del juego.' : det.hasManifest ? 'Habrá que prepararlo con tu copia del juego.' : 'Listo para usar.'}
            </div>
          </>
        )}
        {det && !det.ok && (
          <div className="status-line status-line--bad">
            <CircleAlert size={17} />
            {det.message ?? 'Esa carpeta no parece contener esta recomp.'}
          </div>
        )}
      </div>
      <div className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="btn btn--primary btn--modal" disabled={!det?.ok || saving} onClick={() => void adopt()}>
          {saving ? <LoaderCircle size={18} className="spin" /> : <Plus size={18} />}
          Incorporar
        </button>
      </div>
    </Modal>
  )
}

/* -------------------------- nube antes de jugar -------------------------- */

export function CloudChoiceDialog({
  game,
  verdict,
  action,
  onClose
}: {
  game: GameView
  verdict: SyncVerdict
  action?: string
  onClose: () => void
}) {
  const { play } = useApp()
  const snap = verdict.kind === 'cloud-newer' || verdict.kind === 'conflict' ? verdict.snapshot : undefined
  const conflict = verdict.kind === 'conflict'
  const gap = versionGap(snap?.version, game.installed?.version)
  const choose = (c: 'cloud' | 'local') => {
    onClose()
    void play(game.entry.id, c, action)
  }
  return (
    <Modal onClose={onClose} labelledBy="cloud-title">
      <h2 className="modal__title" id="cloud-title">
        {conflict ? 'Tus partidas han cambiado en dos sitios' : 'Hay una partida más reciente en la nube'}
      </h2>
      <p className="modal__lead">
        {conflict
          ? 'Has jugado en este PC y en otro desde la última sincronización. Elige con cuál seguir: la otra no se pierde, queda guardada como copia.'
          : 'La subiste desde otro equipo. Si la usas, tu partida de este PC se guarda antes como copia.'}
      </p>
      {snap && (
        <div className="card">
          <div className="row">
            <div className="row__main">
              <div className="row__label">En la nube · {snap.device}</div>
              <div className="row__sub">
                {dateTime(snap.createdAt)} · {bytes(snap.bytes)}
                {snap.version ? ` · v${snap.version}` : ''}
              </div>
            </div>
          </div>
        </div>
      )}
      {gap && (
        <div className="status-line status-line--warn">
          <TriangleAlert size={17} />
          {versionGapText(gap)}
        </div>
      )}
      <div className="modal__foot">
        <button type="button" className="btn" onClick={() => choose('local')}>
          Jugar con la de este PC
        </button>
        <button type="button" className="btn btn--primary btn--modal" autoFocus onClick={() => choose('cloud')}>
          <CloudDownload size={18} />
          Usar la de la nube
        </button>
      </div>
    </Modal>
  )
}

/* ---------------------------- elegir ejecutable ---------------------------- */

export function PickExeDialog({ game, candidates, onClose }: { game: GameView; candidates: string[]; onClose: () => void }) {
  const { play, notify } = useApp()
  const id = game.entry.id
  const choose = async (c: string) => {
    try {
      await api.setExe(id, c)
      onClose()
      void play(id)
    } catch (err) {
      notify('error', errMsg(err))
    }
  }
  const browse = async () => {
    try {
      const p = await api.pickFile('Programa del juego', ['exe', 'bat', 'cmd'])
      if (p) await choose(p)
    } catch (err) {
      notify('error', errMsg(err))
    }
  }
  return (
    <Modal onClose={onClose} labelledBy="exe-title">
      <h2 className="modal__title" id="exe-title">
        ¿Qué programa abro?
      </h2>
      <p className="modal__lead">
        {candidates.length
          ? 'Hay varios programas en la carpeta. Elige el del juego y lo recordaré para la próxima vez.'
          : 'No encuentro el programa del juego. Búscalo tú y lo recordaré para la próxima vez.'}
      </p>
      {candidates.length > 0 && (
        <div className="card">
          {candidates.map((c) => (
            <div className="row" key={c}>
              <div className="row__main">
                <div className="path">{c}</div>
              </div>
              <button type="button" className="btn btn--small" onClick={() => void choose(c)}>
                <Play size={14} />
                Usar este
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="btn" onClick={() => void browse()}>
          <FolderOpen size={16} />
          Buscar otro…
        </button>
      </div>
    </Modal>
  )
}

/* ------------------------------ añadir recomp ------------------------------ */

export function AddDialog({ initial, onClose }: { initial?: string; onClose: () => void }) {
  const { goTo, notify } = useApp()
  const [query, setQuery] = useState(initial ?? '')
  const [preview, setPreview] = useState<AddPreview | null>(null)
  const [draft, setDraft] = useState<CatalogEntry | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const look = useCallback(async (q: string) => {
    if (!q.trim()) return
    setLoading(true)
    setError(null)
    setPreview(null)
    setDraft(null)
    try {
      const p = await api.previewAdd(q.trim())
      setPreview(p)
      setDraft(p.entry)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initial) void look(initial)
  }, [initial, look])

  const add = async () => {
    if (!draft) return
    setSaving(true)
    try {
      await api.addEntry({ ...draft, name: draft.name.trim() || draft.repo })
      notify('success', `${draft.name} está en tu biblioteca.`)
      onClose()
      goTo('library', draft.id)
    } catch (err) {
      setError(errMsg(err))
      setSaving(false)
    }
  }

  const knownConsole = draft ? CONSOLE_OPTIONS.some((o) => o.id === draft.console) : true

  return (
    <Modal onClose={onClose} wide labelledBy="add-title">
      <h2 className="modal__title" id="add-title">
        Añadir una recomp
      </h2>
      <p className="modal__lead">Pega el enlace de su repositorio de GitHub, o de un servidor Gitea o Forgejo (como Codeberg). El launcher descargará sus versiones para Windows; el juego base lo pones tú.</p>
      <form
        className="field"
        onSubmit={(ev) => {
          ev.preventDefault()
          void look(query)
        }}
      >
        <input
          className="input input--mono"
          value={query}
          onChange={(ev) => setQuery(ev.target.value)}
          placeholder="github.com/usuario/proyecto · codeberg.org/usuario/proyecto"
          autoFocus={!initial}
          spellCheck={false}
        />
        <button type="submit" className="btn btn--small" disabled={loading || !query.trim()}>
          {loading ? <LoaderCircle size={15} className="spin" /> : <Search size={15} />}
          Buscar
        </button>
      </form>

      {error && (
        <div className="modal__status">
          <div className="status-line status-line--bad">
            <CircleAlert size={17} />
            {error}
          </div>
        </div>
      )}

      {preview && draft && (
        <div className="preview">
          <div className="preview__cover">
            <Cover entry={draft} />
          </div>
          <div>
            <input
              className="input preview__name"
              value={draft.name}
              aria-label="Nombre del juego"
              onChange={(ev) => setDraft({ ...draft, name: ev.target.value })}
            />
            <dl>
              <dt>Repositorio</dt>
              <dd className="mono">{repoLabel(draft)}</dd>
              <dt>Consola</dt>
              <dd>
                <select className="select" value={draft.console} onChange={(ev) => setDraft({ ...draft, console: ev.target.value })}>
                  {!knownConsole && <option value={draft.console}>{draft.console}</option>}
                  {CONSOLE_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </dd>
              <dt>Última versión</dt>
              <dd>
                {preview.latest ? (
                  <>
                    <span className="mono">{preview.latest.version}</span> · {ago(preview.latest.publishedAt)}
                    {preview.latest.asset ? ` · ${bytes(preview.latest.asset.size)}` : ` · sin descarga para ${downloadsFor()}`}
                  </>
                ) : (
                  'Sin versiones publicadas'
                )}
              </dd>
              {preview.stars !== undefined && (
                <>
                  <dt>Estrellas</dt>
                  <dd>{preview.stars}</dd>
                </>
              )}
              <dt>Necesita</dt>
              <dd>
                <input
                  className="input"
                  value={draft.requires ?? ''}
                  placeholder="Qué copia del juego hace falta"
                  onChange={(ev) => setDraft({ ...draft, requires: ev.target.value || undefined })}
                />
              </dd>
            </dl>
            {draft.description && <p className="preview__desc">{draft.description}</p>}
            {preview.entry.antivirus && <AntivirusNotice flag={preview.entry.antivirus} variant="flat" />}
            {preview.warning && (
              <div className="status-line status-line--warn">
                <TriangleAlert size={17} />
                {preview.warning}
              </div>
            )}
            {preview.fromRecompLauncher && <p className="hint">Carátula y ficha del catálogo público de RecompLauncher.</p>}
          </div>
        </div>
      )}

      <div className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="btn btn--primary btn--modal" disabled={!draft || saving} onClick={() => void add()}>
          <Plus size={18} />
          Añadir a mi biblioteca
        </button>
      </div>
    </Modal>
  )
}
