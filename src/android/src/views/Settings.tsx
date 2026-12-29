// Ajustes: el móvil, el modo Deck, el permiso de instalar, el token de GitHub (opcional, cifrado), la nube
// de partidas, las versiones preliminares, los catálogos, el espacio y la versión del propio launcher.
import { useContext, useEffect, useState, type ReactNode } from 'react'
import { androidVersion } from '@shared/android'
import { bytes } from '@renderer/lib/format'
import { Icon, Spinner, type IconName } from '../components/ui'

/** «6 de diciembre de 2026», de una fecha «2026-12-06». */
function dayDate(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
}
import { pickRelease } from '../lib/apkpick'
import { allEntries, setState, toast, useApp } from '../lib/app'
import { checkUpdates, loadReleases, refreshCatalogs, refreshDevice, setSettings } from '../lib/actions'
import { GhError, repoInfo, setToken } from '../lib/github'
import { install } from '../lib/installer'
import { errorText, openUrl, RecompNative } from '../lib/native'
import { isNewer, SELF, SELF_PACKAGE } from '../lib/self'
import { DeckCtx, deckOn } from '../deck/pad'
import type { Settings as SettingsData } from '../lib/app'
import { AccessCard, CloudCard } from './Cloud'
import { JobPanel } from './Game'

export function Settings() {
  const s = useApp()
  /** En el modo Deck, solo los textos que ayudan a decidir. */
  const deck = useContext(DeckCtx)
  const d = s.device
  const total = allEntries(s).length
  const curated = s.curated.length
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    try {
      await fn()
    } catch (e) {
      toast(errorText(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="view settings">
      <Card icon="phone" title="Tu móvil">
        {d ? (
          <dl className="facts">
            <Fact label="Modelo" value={`${d.manufacturer} ${d.model}`} />
            <Fact label="Android" value={`${androidVersion(d.sdk)} (API ${d.sdk})`} />
            <Fact label="Procesador" value={d.abis.join(', ')} />
            <Fact label="Memoria" value={bytes(d.ramBytes)} />
            <Fact label="Gráficos" value={`${d.vulkan ? `Vulkan ${d.vulkan} · ` : ''}OpenGL ES ${d.glEs}`} />
            <Fact label="Espacio libre" value={d.freeBytes >= 0 ? bytes(d.freeBytes) : '—'} />
          </dl>
        ) : (
          <p className="fine">No he podido leer los datos del móvil.</p>
        )}
      </Card>

      <DeckModeCard />

      <Card icon="shield" title="Instalar juegos">
        {d?.canInstall ? (
          <p className="ok">
            <Icon name="check" size={18} /> El launcher puede instalar juegos.{!deck && ' Android te enseña siempre su diálogo y decides tú.'}
          </p>
        ) : (
          <p>Android pide que le des permiso al launcher, una sola vez, para instalar los APK que descarga («Instalar apps desconocidas»).</p>
        )}
        <div className="buttons">
          <button
            type="button"
            className={d?.canInstall ? 'btn btn--ghost' : 'btn btn--primary'}
            onClick={() =>
              void run('perm', async () => {
                await RecompNative.openInstallPermission()
                await refreshDevice()
              })
            }
          >
            <Icon name="shield" /> {d?.canInstall ? 'Revisar el permiso' : 'Dar permiso'}
          </button>
        </div>
      </Card>

      <TokenCard hasToken={s.hasToken} />

      <CloudCard />
      <AccessCard />

      <Card icon="spark" title="Versiones">
        <Toggle
          label="Ofrecer versiones preliminares"
          hint="Las pre-releases de cada proyecto: más nuevas, pero pueden fallar."
          on={s.settings.prerelease}
          onChange={(v) => setSettings({ prerelease: v })}
        />
        <div className="buttons">
          <button type="button" className="btn btn--ghost" onClick={() => void run('updates', () => checkUpdates(true))} disabled={busy === 'updates'}>
            {busy === 'updates' ? <Spinner /> : <Icon name="refresh" />} Buscar versiones nuevas
          </button>
        </div>
      </Card>

      <Card icon="compass" title="Catálogo">
        {!deck && (
          <p>
            {curated} {curated === 1 ? 'juego revisado' : 'juegos revisados'} a fondo
            {s.curatedUpdated ? ` (al ${dayDate(s.curatedUpdated)})` : ''} y {total - curated} más del catálogo público y de los que
            has añadido.
          </p>
        )}
        <div className="buttons">
          <button type="button" className="btn btn--ghost" onClick={() => void run('catalog', refreshCatalogs)} disabled={busy === 'catalog'}>
            {busy === 'catalog' ? <Spinner /> : <Icon name="refresh" />} Actualizar los catálogos
          </button>
        </div>
      </Card>

      <Card icon="box" title="Espacio">
        {!deck && <p>Los APK se borran solos al instalarse. Si se quedó alguna descarga a medias, aquí se libera.</p>}
        <div className="buttons">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() =>
              void run('space', async () => {
                const { freed } = await RecompNative.clearDownloads()
                toast(freed ? `Liberados ${bytes(freed)}.` : 'No había nada que borrar.')
                await refreshDevice()
              })
            }
          >
            <Icon name="trash" /> Borrar descargas a medias
          </button>
        </div>
      </Card>

      <LauncherCard />
    </div>
  )
}

function TokenCard({ hasToken }: { hasToken: boolean }) {
  /** En modo Deck, Ⓐ en el campo (Intro) abre el teclado en pantalla: no lo guarda. */
  const deck = useContext(DeckCtx)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const save = async () => {
    if (!value.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      await setToken(value)
      await repoInfo(SELF.repo, true)
      setValue('')
      setState({ hasToken: true })
      toast('Token guardado y cifrado en este móvil.')
    } catch (e) {
      if (e instanceof GhError && e.kind === 'auth') {
        await setToken('')
        setState({ hasToken: false })
        setError('GitHub no acepta ese token. Revisa que lo has copiado entero y que no ha caducado.')
      } else setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    await setToken('')
    setState({ hasToken: false })
    toast('Token quitado.')
  }
  return (
    <Card icon="key" title="GitHub">
      {hasToken ? (
        <p className="ok">
          <Icon name="check" size={18} /> Tienes un token guardado, cifrado con la clave del móvil. Solo se manda a GitHub.
        </p>
      ) : (
        <p>
          Sin cuenta, GitHub deja mirar las versiones 60 veces por hora. Con un token tuyo (sin ningún permiso: solo lee proyectos públicos)
          el límite sube a 5000.
        </p>
      )}
      {!hasToken && (
        <>
          <input
            className="field"
            type="password"
            placeholder="Pega aquí tu token"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !deck && void save()}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          {error && <p className="error">{error}</p>}
        </>
      )}
      <div className="buttons">
        {hasToken ? (
          <button type="button" className="btn btn--ghost" onClick={() => void remove()}>
            <Icon name="trash" /> Quitar el token
          </button>
        ) : (
          <>
            <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={!value.trim() || busy}>
              {busy ? <Spinner /> : <Icon name="check" />} Guardar
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => openUrl('https://github.com/settings/personal-access-tokens/new')}>
              <Icon name="external" /> Crear un token
            </button>
          </>
        )}
      </div>
    </Card>
  )
}

function LauncherCard() {
  const s = useApp()
  const d = s.device
  const rel = s.releases[SELF.repo]
  const job = s.jobs[SELF.id]
  const testBuild = !!d && d.packageName !== SELF_PACKAGE
  useEffect(() => {
    if (!testBuild) void loadReleases(SELF)
  }, [testBuild])
  const latest = rel?.list && d ? pickRelease(rel.list, SELF, d.abis, false) : null
  const newer = latest && d ? isNewer(latest.release.tag, d.appVersion) : false
  return (
    <Card icon="cloud" title="Recomp Launcher">
      <p>
        Versión {d?.appVersion ?? __APP_VERSION__}
        {testBuild ? ' (de pruebas: se actualiza desde el PC con npm run android)' : ''}.
      </p>
      {!testBuild && job && <JobPanel entry={SELF} job={job} />}
      {!testBuild && !job && (
        <>
          {rel?.loading && <Spinner />}
          {rel?.error && <p className="error">{rel.error}</p>}
          {latest && !newer && <p className="ok">Tienes la última versión.</p>}
          {!latest && rel?.list && <p className="fine">Aún no hay ninguna versión del launcher para Android publicada en GitHub.</p>}
          {latest && newer && (
            <div className="buttons">
              <button type="button" className="btn btn--primary" onClick={() => void install(SELF)}>
                <Icon name="download" /> Actualizar a {latest.release.tag} <small>{bytes(latest.asset.size)}</small>
              </button>
            </div>
          )}
        </>
      )}
      <div className="buttons">
        <button type="button" className="btn btn--ghost" onClick={() => openUrl(`https://github.com/${SELF.repo}`)}>
          <Icon name="github" /> El proyecto en GitHub
        </button>
      </div>
    </Card>
  )
}

const DECK_MODES: { id: SettingsData['deck']; label: string }[] = [
  { id: 'auto', label: 'Automático' },
  { id: 'on', label: 'Siempre' },
  { id: 'off', label: 'Nunca' }
]

/** Cuándo va el modo Deck (la interfaz para el mando) y sus sonidos. */
function DeckModeCard() {
  const s = useApp()
  const deck = useContext(DeckCtx)
  const mode = s.settings.deck
  const pads = s.pads.map((p) => p.name).join(', ')
  return (
    <Card icon="gamepad" title="Modo Deck">
      {(!deck || mode === 'auto') && (
        <p>
          {!deck && 'La interfaz para jugar con mando: carátulas en grande, LB y RB para cambiar de sección y los botones de tu mando en pantalla.'}
          {mode === 'auto' && ' En automático se enciende al conectar un mando, y siempre en una tele.'}
        </p>
      )}
      <div className="choice" role="radiogroup" aria-label="Cuándo se usa">
        {DECK_MODES.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={mode === o.id}
            className={mode === o.id ? 'pill is-on' : 'pill'}
            onClick={() => setSettings({ deck: o.id })}
          >
            {o.label}
          </button>
        ))}
      </div>
      {!deck && (
        <p className="fine">
          {pads ? `Mando conectado: ${pads}.` : s.device?.tv ? 'Estás en una tele con Android TV.' : 'Ahora no hay ningún mando conectado.'}{' '}
          {deckOn(s) ? 'El modo Deck está encendido.' : 'Ahora estás en la interfaz táctil.'}
        </p>
      )}
      <Toggle
        label="Sonidos"
        hint={deck ? undefined : 'Un toque al moverte y al elegir, como en las consolas.'}
        on={s.settings.deckSounds}
        onChange={(v) => setSettings({ deckSounds: v })}
      />
    </Card>
  )
}

export function Card({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <section className="panel">
      <h2 className="panel__title">
        <Icon name={icon} size={20} /> {title}
      </h2>
      {children}
    </section>
  )
}

export function Fact({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  )
}

export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="toggle" onClick={() => onChange(!on)}>
      <span className="toggle__text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      <span className={on ? 'switch is-on' : 'switch'} aria-hidden="true" />
    </button>
  )
}
