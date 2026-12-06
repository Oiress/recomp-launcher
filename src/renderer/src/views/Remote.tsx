import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  Cable,
  Check,
  CircleAlert,
  Download,
  ExternalLink,
  Gamepad2,
  Gauge,
  LoaderCircle,
  Lock,
  LogIn,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
  Wifi,
  X
} from 'lucide-react'
import type { RemoteStatus } from '@shared/types'
import { api } from '../lib/api'
import { errMsg, useApp } from '../lib/context'
import { Toggle } from '../components/ui'
import '../styles/remote.css'

/**
 * Jugar en Android, por la red local: Sunshine en este PC y Moonlight en el móvil, la tableta o la tele.
 * El launcher deja Sunshine listo (usuario, solo red local, tus juegos con portada) y empareja el Android.
 */
export function RemoteView() {
  const { run, notify, confirm } = useApp()
  const [st, setSt] = useState<RemoteStatus | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const inFlight = useRef(false)

  const refresh = useCallback(async () => {
    if (inFlight.current) return
    inFlight.current = true
    try {
      setSt(await api.remoteStatus())
      setLoadError(null)
    } catch (err) {
      setLoadError(errMsg(err))
    } finally {
      inFlight.current = false
    }
  }, [])

  // Mientras la vista está abierta: Sunshine puede acabar de instalarse, y Moonlight pedir su PIN.
  useEffect(() => {
    void refresh()
    const t = window.setInterval(() => {
      if (!document.hidden) void refresh()
    }, 2500)
    return () => window.clearInterval(t)
  }, [refresh])

  // `{ value }` si ha salido bien, aunque la acción no devuelva nada (si falla, `run` ya lo ha dicho).
  const act = async <T,>(key: string, fn: () => Promise<T>, success?: string | ((v: T) => string)): Promise<Done<T> | undefined> => {
    setBusy(key)
    try {
      const done = await run(async () => ({ value: await fn() }))
      if (done && success) notify('success', typeof success === 'function' ? success(done.value) : success)
      return done
    } finally {
      setBusy(null)
      void refresh()
    }
  }

  if (!st) {
    return (
      <div className="page">
        <Head />
        {loadError ? (
          <div className="status-line status-line--bad">
            <CircleAlert size={17} />
            {loadError}
          </div>
        ) : (
          <p className="card__text">
            <LoaderCircle size={14} className="spin" /> Mirando Sunshine…
          </p>
        )}
      </div>
    )
  }

  const ready = st.sunshine.state === 'ready'
  const props = { st, busy, act, refresh, confirm }
  return (
    <div className="page">
      <Head />
      <LinkStrip st={st} />
      <div className="grid-2">
        <SunshineCard {...props} />
        <LanCard {...props} locked={!ready} />
        <AppsCard {...props} locked={!ready} />
        <PairCard {...props} locked={!ready} />
        <TipsCard />
      </div>
    </div>
  )
}

function Head() {
  return (
    <div className="page__head">
      <div>
        <h1 className="page__title">Jugar en Android</h1>
        <p className="page__lead">
          Juega en el móvil, la tableta o la tele Android por tu red local, sin pasar por internet y con la menor latencia. En este PC lo hace
          Sunshine y en Android, Moonlight. Los dos son gratis, y el launcher los deja listos.
        </p>
      </div>
    </div>
  )
}

/** Una acción que ha salido bien, con lo que devolvió (aunque sea nada). */
type Done<T> = { value: T }

type CardProps = {
  st: RemoteStatus
  busy: string | null
  act: <T>(key: string, fn: () => Promise<T>, success?: string | ((v: T) => string)) => Promise<Done<T> | undefined>
  refresh: () => Promise<void>
  confirm: ReturnType<typeof useApp>['confirm']
  locked?: boolean
}

const clock = (ms: number): string => new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

/** El camino PC → red local → Android, con lo que ya está listo encendido. */
function LinkStrip({ st }: { st: RemoteStatus }) {
  const net = st.host.addresses[0]
  const paired = st.clients?.length ?? 0
  const live = st.session.active
  return (
    <section className="remote-link" aria-label="Conexión">
      <div className={st.sunshine.state === 'ready' ? 'remote-node is-on' : 'remote-node'}>
        <div className="remote-node__icon">
          <Monitor size={24} />
        </div>
        <div className="remote-node__text">
          <div className="remote-node__label">{st.host.name}</div>
          <div className="remote-node__sub">
            {net ? `${net.wired ? 'Por cable' : 'Por wifi'} · ${net.address}` : 'Sin red local'}
            {st.sunshine.state === 'ready' ? ' · Sunshine' : ''}
          </div>
        </div>
      </div>
      <div className={['remote-wire', st.lan?.ok ? 'is-on' : '', live ? 'is-live' : ''].join(' ')}>
        <span className="remote-wire__chip">
          <Lock size={12} />
          {live && st.session.since ? `Jugando desde las ${clock(st.session.since)}` : 'Solo tu red local'}
        </span>
      </div>
      <div className={paired ? 'remote-node remote-node--end is-on' : 'remote-node remote-node--end'}>
        <div className="remote-node__icon">
          <Smartphone size={24} />
        </div>
        <div className="remote-node__text">
          <div className="remote-node__label">Android</div>
          <div className="remote-node__sub">{paired ? plural(paired, 'emparejado', 'emparejados') : 'Sin emparejar'}</div>
        </div>
      </div>
    </section>
  )
}

function Card({ title, icon, locked, children }: { title: string; icon: ReactNode; locked?: boolean; children: ReactNode }) {
  return (
    <section className={locked ? 'card remote-card is-locked' : 'card remote-card'} aria-disabled={locked || undefined}>
      <h3 className="section__title">
        {icon}
        {title}
      </h3>
      {locked ? <p className="hint">Primero, Sunshine.</p> : children}
    </section>
  )
}

function Spin({ on, children }: { on: boolean; children: ReactNode }) {
  return on ? <LoaderCircle size={14} className="spin" /> : <>{children}</>
}

/* ------------------------------ Sunshine ------------------------------ */

function SunshineCard({ st, busy, act, refresh }: CardProps) {
  const { notify } = useApp()
  const s = st.sunshine
  const [user, setUser] = useState(st.user ?? '')
  const [pass, setPass] = useState('')
  const [pass2, setPass2] = useState('')

  const install = () =>
    act('install', () => api.remoteInstall(), (how) =>
      how === 'winget'
        ? 'Se ha abierto una ventana con winget: sigue sus pasos. Windows te pedirá permiso para instalar.'
        : 'Se ha abierto la página de descargas de Sunshine.'
    )
  const create = async (ev: FormEvent) => {
    ev.preventDefault()
    if (pass !== pass2) {
      notify('error', 'Las contraseñas no coinciden.')
      return
    }
    const ok = await act('user', () => api.remoteCreateUser(user, pass), 'Usuario creado. El launcher ya puede configurar Sunshine.')
    if (ok) {
      setPass('')
      setPass2('')
    }
  }
  const login = async (ev: FormEvent) => {
    ev.preventDefault()
    const ok = await act('user', () => api.remoteLogin(user, pass), 'Conectado con Sunshine.')
    if (ok) setPass('')
  }

  return (
    <Card title="Sunshine en este PC" icon={<Monitor size={18} />}>
      {s.state === 'missing' && (
        <>
          <p className="card__text">
            Sunshine es el programa que retransmite tus juegos desde este PC. Es gratis y de código abierto. El launcher no lo instala por su cuenta:
            lo instalas tú.
          </p>
          {s.message && <p className="hint">{s.message}</p>}
          <div className="btn-row">
            <button type="button" className="btn btn--small btn--primary" disabled={busy === 'install'} onClick={() => void install()}>
              <Spin on={busy === 'install'}>
                <Download size={14} />
              </Spin>
              Instalar Sunshine
            </button>
            <button type="button" className="btn btn--small btn--ghost" onClick={() => void refresh()}>
              Ya está instalado
            </button>
          </div>
          <p className="hint">Se abre una ventana con winget: acepta sus condiciones, y Windows te pedirá permiso para instalar.</p>
        </>
      )}

      {s.state === 'offline' && (
        <>
          <div className="status-line status-line--bad">
            <CircleAlert size={17} />
            {s.message ?? 'Sunshine está instalado pero no responde.'}
          </div>
          {s.service === 'stopped' && (
            <p className="card__text">Su servicio («Sunshine Service») está parado. Ábrelo desde el menú Inicio o reinicia el PC.</p>
          )}
          <div className="btn-row">
            <button type="button" className="btn btn--small" onClick={() => void refresh()}>
              <RefreshCw size={14} />
              Reintentar
            </button>
          </div>
        </>
      )}

      {s.state === 'needs-user' && (
        <>
          <p className="card__text">
            Sunshine está recién instalado y aún no tiene usuario. Créalo aquí. El launcher lo guarda cifrado en este PC, y también te sirve para
            entrar en el panel de Sunshine.
          </p>
          <form className="remote-form" onSubmit={(ev) => void create(ev)}>
            <input className="input" placeholder="Usuario" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" spellCheck={false} />
            <input className="input" type="password" placeholder="Contraseña (8 o más)" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="new-password" />
            <input className="input" type="password" placeholder="Repítela" value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" />
            <button type="submit" className="btn btn--small btn--primary" disabled={!user.trim() || pass.length < 8 || !pass2 || busy === 'user'}>
              <Spin on={busy === 'user'}>
                <UserPlus size={14} />
              </Spin>
              Crear usuario
            </button>
          </form>
        </>
      )}

      {s.state === 'needs-login' && (
        <>
          <p className="card__text">{s.message ?? 'Escribe el usuario y la contraseña que pusiste en Sunshine.'}</p>
          <form className="remote-form" onSubmit={(ev) => void login(ev)}>
            <input className="input" placeholder="Usuario" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" spellCheck={false} />
            <input className="input" type="password" placeholder="Contraseña" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" />
            <button type="submit" className="btn btn--small btn--primary" disabled={!user.trim() || !pass || busy === 'user'}>
              <Spin on={busy === 'user'}>
                <LogIn size={14} />
              </Spin>
              Entrar
            </button>
          </form>
          <p className="hint">Se guardan cifrados en este PC.</p>
        </>
      )}

      {s.state === 'ready' && (
        <>
          <div className="status-line status-line--ok">
            <ShieldCheck size={17} />
            <span>
              Sunshine {s.version ?? ''} · entras como <b>{st.user ?? '?'}</b>
            </span>
          </div>
          {s.gamepads === false && (
            <div className="status-line status-line--bad">
              <Gamepad2 size={17} />
              Falta su controlador de mandos virtuales: sin él, el mando del Android no llega a los juegos. Vuelve a ejecutar el instalador de Sunshine
              y marca los mandos virtuales.
            </div>
          )}
          <div className="btn-row">
            <button type="button" className="btn btn--small btn--ghost" onClick={() => void act('panel', () => api.remoteOpenPanel())}>
              <ExternalLink size={14} />
              Abrir su panel
            </button>
            <button type="button" className="btn btn--small btn--ghost" onClick={() => void act('forget', () => api.remoteForget())}>
              Cambiar de usuario
            </button>
          </div>
        </>
      )}
    </Card>
  )
}

/* ------------------------------ solo red local ------------------------------ */

function LanCard({ st, busy, act, locked }: CardProps) {
  const net = st.host.addresses[0]
  return (
    <Card title="Solo en tu red local" icon={<ShieldCheck size={18} />} locked={locked}>
      <ul className="remote-checks">
        {st.lan?.checks.map((c) => (
          <li key={c.id} className={c.ok ? 'is-ok' : 'is-bad'}>
            {c.ok ? <Check size={16} /> : <X size={16} />}
            {c.label}
          </li>
        ))}
      </ul>
      {st.lan && !st.lan.ok ? (
        <>
          <div className="btn-row">
            <button type="button" className="btn btn--small btn--primary" disabled={busy === 'lan'} onClick={() => void act('lan', () => api.remoteLanOnly(), 'Listo: Sunshine solo funciona en tu red local.')}>
              <Spin on={busy === 'lan'}>
                <Lock size={14} />
              </Spin>
              Dejarlo solo en tu red local
            </button>
          </div>
          <p className="hint">Cambia esos ajustes de Sunshine y lo reinicia. El resto de su configuración se queda igual.</p>
        </>
      ) : (
        <p className="card__text">Sunshine solo escucha en tu red y no abre puertos en el router: el Android habla directamente con este PC.</p>
      )}
      {net && (
        <p className="remote-net">
          {net.wired ? <Cable size={15} /> : <Wifi size={15} />}
          {net.name} · <span className="mono">{net.address}</span>
          {!net.wired && <span className="hint"> · Por cable, el PC tendría menos latencia.</span>}
        </p>
      )}
    </Card>
  )
}

/* ------------------------------ tus juegos en Moonlight ------------------------------ */

function AppsCard({ st, busy, act, confirm, locked }: CardProps) {
  const apps = st.apps
  const any = !!apps && (apps.launcher || apps.games > 0)
  const sync = () => act('sync', () => api.remoteSync(), (n) => (n ? `Listo: Recomp Launcher y ${plural(n, 'juego', 'juegos')} en Moonlight.` : 'Listo: Recomp Launcher ya está en Moonlight.'))
  const clear = async () => {
    const r = await confirm({
      title: '¿Quitar tus juegos de Moonlight?',
      body: 'Se borran de Sunshine las entradas del launcher. Las demás aplicaciones de Sunshine no se tocan.',
      confirmLabel: 'Quitarlas',
      danger: true
    })
    if (r.ok) await act('clear', () => api.remoteClear(), 'Quitados de Moonlight.')
  }
  return (
    <Card title="Tus juegos en Moonlight" icon={<Gamepad2 size={18} />} locked={locked}>
      <p className="card__text">
        En Moonlight saldrá <b>Recomp Launcher</b>, que abre Big Picture para elegir con el mando, y cada juego instalado con su portada, que va
        directo al juego.
      </p>
      {any && apps && (
        <div className={apps.stale ? 'status-line status-line--warn' : 'status-line status-line--ok'}>
          {apps.stale ? <RefreshCw size={17} /> : <Check size={17} />}
          {`En Moonlight: ${apps.launcher ? 'Recomp Launcher y ' : ''}${plural(apps.games, 'juego', 'juegos')}`}
          {apps.stale ? ' · hay cambios sin pasar' : ''}
        </div>
      )}
      <div className="btn-row">
        <button type="button" className="btn btn--small btn--primary" disabled={busy === 'sync' || (any && !apps?.stale)} onClick={() => void sync()}>
          <Spin on={busy === 'sync'}>
            <Gamepad2 size={14} />
          </Spin>
          {!any ? 'Añadir a Moonlight' : apps?.stale ? 'Poner al día' : 'Al día'}
        </button>
        {any && (
          <button type="button" className="btn btn--small btn--ghost" disabled={busy === 'clear'} onClick={() => void clear()}>
            <Trash2 size={14} />
            Quitarlos de Moonlight
          </button>
        )}
      </div>
      <div className="row">
        <div className="row__main">
          <div className="row__label">Ponerlos al día solos</div>
          <div className="row__sub">Al instalar o quitar un juego.</div>
        </div>
        <Toggle on={st.syncGames} onChange={(v) => void act('auto', () => api.remoteSetSync(v))} label="Ponerlos al día solos" />
      </div>
      {st.games === 0 && <p className="hint">Aún no tienes juegos instalados: de momento irá solo Recomp Launcher.</p>}
    </Card>
  )
}

/* ------------------------------ emparejar ------------------------------ */

function PairCard({ st, busy, act, confirm, locked }: CardProps) {
  const [pins, setPins] = useState<Record<string, string>>({})
  const setPin = (key: string, v: string) => setPins((p) => ({ ...p, [key]: v.replace(/\D/g, '').slice(0, 4) }))
  const ip = st.host.addresses[0]?.address
  const pair = async (ev: FormEvent, id: string | null, name?: string) => {
    ev.preventDefault()
    const key = id ?? 'manual'
    const ok = await act(`pair:${key}`, () => api.remotePair(id, pins[key] ?? '', name), `Emparejado${name ? `: ${name}` : ''}. Ya puedes jugar desde Moonlight.`)
    if (ok) setPin(key, '')
  }
  const unpair = async (uuid: string, name: string) => {
    const r = await confirm({ title: `¿Quitar ${name}?`, body: 'Ese dispositivo tendrá que volver a emparejarse para jugar.', confirmLabel: 'Quitar', danger: true })
    if (r.ok) await act(`unpair:${uuid}`, () => api.remoteUnpair(uuid), 'Dispositivo quitado.')
  }

  const pinForm = (key: string, id: string | null, name?: string) => (
    <form className="remote-pinform" onSubmit={(ev) => void pair(ev, id, name)}>
      <input
        className="input remote-pin"
        inputMode="numeric"
        placeholder="PIN"
        aria-label={name ? `PIN de ${name}` : 'PIN de Moonlight'}
        value={pins[key] ?? ''}
        onChange={(e) => setPin(key, e.target.value)}
        autoComplete="off"
      />
      <button type="submit" className="btn btn--small btn--primary" disabled={(pins[key] ?? '').length !== 4 || busy === `pair:${key}`}>
        <Spin on={busy === `pair:${key}`}>
          <Smartphone size={14} />
        </Spin>
        Emparejar
      </button>
    </form>
  )

  return (
    <Card title="Emparejar tu Android" icon={<Smartphone size={18} />} locked={locked}>
      <ol className="remote-steps">
        <li>
          <span>
            Instala <b>Moonlight Game Streaming</b> en tu Android desde Google Play. Es gratis.
          </span>
        </li>
        <li>
          <span>
            Con el Android en tu misma red, ábrelo: saldrá <b>{st.host.name}</b>. Tócalo.
            {ip && (
              <>
                {' '}
                Si no sale, toca <b>+</b> y escribe <b className="mono">{ip}</b>.
              </>
            )}
          </span>
        </li>
        <li>
          <span>Moonlight te enseña un PIN de 4 cifras: escríbelo aquí.</span>
        </li>
      </ol>

      {st.pending === null ? (
        pinForm('manual', null)
      ) : st.pending && st.pending.length > 0 ? (
        st.pending.map((p) => (
          <div key={p.id} className="remote-request">
            <div className="remote-request__who">
              <div className="row__label">{p.name || 'Moonlight'}</div>
              <div className="row__sub mono">{p.address}</div>
            </div>
            {pinForm(p.id, p.id, p.name || undefined)}
            <button type="button" className="btn btn--small btn--ghost" aria-label="Rechazar" onClick={() => void act(`cancel:${p.id}`, () => api.remoteCancelPairing(p.id))}>
              <X size={14} />
            </button>
          </div>
        ))
      ) : (
        <p className="remote-waiting">Cuando toques el PC en Moonlight, aparecerá aquí.</p>
      )}

      {!!st.clients?.length && (
        <div className="card__rows">
          {st.clients.map((c) => (
            <div key={c.uuid} className="row">
              <div className="row__main">
                <div className="row__label">{c.name}</div>
                <div className="row__sub">Emparejado</div>
              </div>
              <button type="button" className="btn btn--small btn--ghost" disabled={busy === `unpair:${c.uuid}`} onClick={() => void unpair(c.uuid, c.name)}>
                Quitar
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

/* ------------------------------ consejos ------------------------------ */

function TipsCard() {
  return (
    <Card title="Para que vaya fino" icon={<Gauge size={18} />}>
      <ul className="remote-tips">
        <li>
          En los ajustes de Moonlight, empieza con <b>1080p a 60 FPS</b>. Si la imagen se ve borrosa y tu wifi aguanta, sube la tasa de bits
          (20–40 Mbps).
        </li>
        <li>
          Si tu Android lo admite, elige el códec <b>H.265 (HEVC)</b>: la misma calidad con menos datos.
        </li>
        <li>El Android, en la wifi de 5 GHz y cerca del router; el PC, mejor por cable.</li>
        <li>Mando: uno Bluetooth o USB conectado al Android. Moonlight también trae mando en pantalla.</li>
        <li>
          En los ajustes del juego, mejor la pantalla completa <b>sin bordes</b> («Borderless») que la exclusiva («Fullscreen»). Con la exclusiva,
          el juego se minimiza cada vez que pierde el foco y en el móvil ves el escritorio y la barra de tareas.
        </li>
        <li>
          Para terminar, en Moonlight mantén pulsado el juego y cierra la sesión: el launcher sale de Big Picture. El juego no se cierra solo, así
          que guarda y sal de él antes. Si solo sales de la app, todo sigue abierto en el PC.
        </li>
      </ul>
    </Card>
  )
}
