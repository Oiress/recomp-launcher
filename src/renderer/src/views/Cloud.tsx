import { useEffect, useState, type FormEvent } from 'react'
import { CircleAlert, Cloud, CloudOff, CloudUpload, KeyRound, LoaderCircle, Lock, LogIn, RefreshCw, ShieldCheck } from 'lucide-react'
import type { GameView, Settings, SyncVerdict } from '@shared/types'
import { api } from '../lib/api'
import { artUrl } from '../lib/art'
import { errMsg, useApp } from '../lib/context'
import { NumberField, Toggle, VerdictLine } from '../components/ui'

export function CloudView() {
  const { state, run, reload, confirm, notify } = useApp()
  const gh = state.github
  const cloud = state.cloud
  const s = state.settings
  const [token, setToken] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [busy, setBusy] = useState(false)

  // Tras abrir el inicio de sesión de GitHub CLI, comprueba cada pocos segundos.
  useEffect(() => {
    if (!waiting) return
    let tries = 0
    const t = window.setInterval(() => {
      tries++
      api.githubStatus().then(
        (st) => {
          if (st.connected) {
            setWaiting(false)
            notify('success', `Conectado como ${st.login}.`)
            void reload()
          }
        },
        () => undefined
      )
      if (tries > 75) setWaiting(false)
    }, 4000)
    return () => window.clearInterval(t)
  }, [waiting, reload, notify])

  const check = async () => {
    await run(() => api.githubStatus())
    await reload()
  }
  const login = async () => {
    const r = await run(async () => {
      await api.githubLogin()
      return true
    })
    if (r) setWaiting(true)
  }
  const saveToken = async (ev: FormEvent) => {
    ev.preventDefault()
    const st = await run(() => api.setToken(token.trim()))
    setToken('')
    if (st?.connected) notify('success', `Conectado como ${st.login}.`)
    else if (st) notify('error', st.error ?? 'Ese token no funciona.')
  }
  const forgetToken = async () => {
    await run(() => api.setToken(null))
  }
  const enable = async () => {
    setBusy(true)
    await run(() => api.cloudConnect(), 'Nube activada. Tus partidas se guardarán en tu repositorio privado.')
    setBusy(false)
  }
  const disable = async () => {
    const c = await confirm({
      title: '¿Desactivar la nube?',
      body: 'Tus partidas siguen en tu repositorio de GitHub; solo dejarás de sincronizar desde este PC.',
      confirmLabel: 'Desactivar'
    })
    if (c.ok) await run(() => api.cloudDisconnect())
  }
  const saveCloud = (patch: Partial<Settings['cloud']>) => run(() => api.saveSettings({ cloud: { ...s.cloud, ...patch } }))

  const installed = state.games.filter((g) => g.installed)

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">Nube</h1>
          <p className="page__lead">Tus partidas, en un repositorio privado de tu cuenta de GitHub. Solo tú puedes verlas, y vuelven contigo a cualquier PC.</p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3 className="section__title">
            <KeyRound size={18} />
            Cuenta de GitHub
          </h3>
          {gh.connected ? (
            <>
              <div className="account">
                {gh.avatarUrl && <img className="account__avatar" src={artUrl(gh.avatarUrl)} alt="" />}
                <div>
                  <div className="row__label">{gh.name ?? gh.login}</div>
                  <div className="row__sub">
                    @{gh.login} · {gh.source === 'token' ? 'con token personal' : 'con GitHub CLI'}
                  </div>
                </div>
              </div>
              <div className="btn-row">
                <button type="button" className="btn btn--small" onClick={() => void check()}>
                  <RefreshCw size={14} />
                  Comprobar
                </button>
                {gh.source === 'token' && (
                  <button type="button" className="btn btn--small btn--ghost" onClick={() => void forgetToken()}>
                    Olvidar token
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="card__text">
                El launcher usa tu sesión de GitHub para descargar sin límites y guardar tus partidas en privado. Tu contraseña nunca pasa por aquí.
              </p>
              {gh.error && (
                <div className="status-line status-line--bad">
                  <CircleAlert size={17} />
                  {gh.error}
                </div>
              )}
              <div className="btn-row">
                <button type="button" className="btn btn--small" disabled={!gh.ghFound || waiting} onClick={() => void login()}>
                  {waiting ? <LoaderCircle size={14} className="spin" /> : <LogIn size={14} />}
                  {waiting ? 'Esperando al navegador…' : 'Iniciar sesión con GitHub CLI'}
                </button>
                <button type="button" className="btn btn--small btn--ghost" onClick={() => void check()}>
                  Ya he terminado
                </button>
              </div>
              {!gh.ghFound && <p className="hint">No encuentro GitHub CLI en este PC. Instálalo o usa un token personal.</p>}
              <form className="field field--spaced" onSubmit={(ev) => void saveToken(ev)}>
                <input
                  className="input input--mono"
                  type="password"
                  placeholder="O pega un token personal"
                  value={token}
                  onChange={(ev) => setToken(ev.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                />
                <button type="submit" className="btn btn--small" disabled={!token.trim()}>
                  Guardar
                </button>
              </form>
              <p className="hint">El token necesita el permiso «repo». Se guarda cifrado en este PC.</p>
            </>
          )}
        </section>

        <section className="card">
          <h3 className="section__title">
            <Cloud size={18} />
            Partidas en la nube
          </h3>
          {!gh.connected ? (
            <p className="card__text">Conecta tu cuenta de GitHub para activarla.</p>
          ) : !cloud.enabled ? (
            <>
              <p className="card__text">
                Se creará el repositorio privado <span className="mono">{gh.login}/recomp-launcher-data</span> en tu cuenta. Cada vez que cierres un juego, el
                launcher sube allí una copia de tus partidas y guarda tu biblioteca y tus logros.
              </p>
              <div className="btn-row">
                <button type="button" className="btn btn--small" disabled={busy} onClick={() => void enable()}>
                  {busy ? <LoaderCircle size={14} className="spin" /> : <Lock size={14} />}
                  Activar con un repositorio privado
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="status-line status-line--ok">
                <ShieldCheck size={17} />
                <span>
                  Guardando en{' '}
                  <button type="button" className="link mono" onClick={() => void run(() => api.openUrl(`https://github.com/${cloud.repo}`))}>
                    {cloud.repo}
                  </button>{' '}
                  (privado)
                </span>
              </div>
              {cloud.error && (
                <div className="status-line status-line--bad">
                  <CircleAlert size={17} />
                  {cloud.error}
                </div>
              )}
              <div className="card__rows">
                <div className="row">
                  <div className="row__main">
                    <div className="row__label">Subir al cerrar el juego</div>
                  </div>
                  <Toggle on={s.cloud.autoUpload} onChange={(v) => void saveCloud({ autoUpload: v })} label="Subir al cerrar el juego" />
                </div>
                <div className="row">
                  <div className="row__main">
                    <div className="row__label">Comprobar antes de jugar</div>
                    <div className="row__sub">Te avisa si hay una partida más reciente de otro PC.</div>
                  </div>
                  <Toggle on={s.cloud.checkBeforePlay} onChange={(v) => void saveCloud({ checkBeforePlay: v })} label="Comprobar antes de jugar" />
                </div>
                <div className="row">
                  <div className="row__main">
                    <div className="row__label">Copias por juego en la nube</div>
                  </div>
                  <NumberField value={s.cloud.keep} min={1} max={50} onCommit={(n) => void saveCloud({ keep: n })} label="Copias por juego en la nube" />
                </div>
              </div>
              <div className="btn-row">
                <button type="button" className="btn btn--small btn--ghost" onClick={() => void disable()}>
                  <CloudOff size={14} />
                  Desactivar
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {cloud.enabled && gh.connected && (
        <section className="section section--page">
          <h3 className="section__title">Tus juegos</h3>
          {installed.length ? (
            <div className="card">
              {installed.map((g) => (
                <CloudGameRow key={g.entry.id} game={g} />
              ))}
            </div>
          ) : (
            <div className="empty">Cuando instales o incorpores un juego aparecerá aquí.</div>
          )}
        </section>
      )}
    </div>
  )
}

function CloudGameRow({ game }: { game: GameView }) {
  const { run, openSheet, tasks } = useApp()
  const id = game.entry.id
  const [verdict, setVerdict] = useState<SyncVerdict | null>(null)
  const busy = !!tasks[id] || game.running
  const stamp = `${game.installed?.cloud?.fingerprint ?? ''}|${game.installed?.lastBackupFingerprint ?? ''}|${busy}`

  useEffect(() => {
    let alive = true
    api.cloudVerdict(id).then(
      (v) => {
        if (alive) setVerdict(v)
      },
      (err) => {
        if (alive) setVerdict({ kind: 'error', message: errMsg(err) })
      }
    )
    return () => {
      alive = false
    }
  }, [id, stamp])

  const cover = artUrl(game.entry.art?.cover)
  return (
    <div className="row">
      <div className="cloud-game">
        {cover ? <img src={cover} alt="" /> : <span className="cloud-game__ph" />}
        <div>
          <div className="row__label">{game.entry.name}</div>
          {verdict ? <VerdictLine verdict={verdict} /> : <div className="row__sub">Comprobando…</div>}
        </div>
      </div>
      <div className="row__actions row__actions--end">
        <button type="button" className="btn btn--small" disabled={busy} onClick={() => void run(() => api.cloudPush(id))}>
          <CloudUpload size={14} />
          Subir
        </button>
        <button type="button" className="btn btn--small btn--ghost" onClick={() => openSheet(id, 'saves')}>
          Ver copias
        </button>
      </div>
    </div>
  )
}
