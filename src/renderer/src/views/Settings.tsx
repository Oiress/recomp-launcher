import { useEffect, useState } from 'react'
import { Archive, Compass, Cpu, HardDrive, Info, MonitorPlay, Power } from 'lucide-react'
import { DEFAULT_LAUNCHER_REPO } from '@shared/launcher'
import type { BigPictureSettings } from '@shared/types'
import { api, type SettingsPatch } from '../lib/api'
import { useApp } from '../lib/context'
import { NumberField, Stepper, Toggle } from '../components/ui'

const PAD_LAYOUTS: { id: BigPictureSettings['buttons']; label: string }[] = [
  { id: 'auto', label: 'Según el mando' },
  { id: 'xbox', label: 'Xbox' },
  { id: 'playstation', label: 'PlayStation' },
  { id: 'nintendo', label: 'Nintendo' }
]

export function SettingsView() {
  const { state, run, notify, openLauncherUpdate, mode, setBigPicture } = useApp()
  const s = state.settings
  const lu = state.launcherUpdate
  const [device, setDevice] = useState(s.deviceName)
  const [repo, setRepo] = useState(s.launcherRepo ?? '')
  const [checking, setChecking] = useState(false)
  const [checked, setChecked] = useState(false)
  const checkNow = async () => {
    setChecking(true)
    try {
      const found = await run(() => api.launcherCheck())
      if (found) openLauncherUpdate()
      else if (found === null) {
        setChecked(true)
        notify('success', `Tienes la última versión (${state.version}).`)
      }
    } finally {
      setChecking(false)
    }
  }
  useEffect(() => setDevice(s.deviceName), [s.deviceName])
  useEffect(() => setRepo(s.launcherRepo ?? ''), [s.launcherRepo])

  const save = (patch: SettingsPatch) => run(() => api.saveSettings(patch))
  const bp = s.bigPicture
  const layoutIndex = Math.max(0, PAD_LAYOUTS.findIndex((l) => l.id === bp.buttons))
  const pickLibrary = async () => {
    const p = await run(() => api.pickFolder('Carpeta para instalar recomps', s.libraryDir))
    if (p) await save({ libraryDir: p })
  }
  const linux = state.platform.os === 'linux'
  const protons = state.platform.protons ?? []
  const protonIndex = Math.max(0, protons.findIndex((p) => p.dir === state.platform.proton?.dir))
  const [rescanning, setRescanning] = useState(false)
  const rescan = async () => {
    setRescanning(true)
    try {
      const info = await run(() => api.rescanProton())
      if (info) notify('success', info.protons?.length ? `Proton: ${info.protons.length} encontrados.` : 'No encuentro ningún Proton.')
    } finally {
      setRescanning(false)
    }
  }

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">Ajustes</h1>
          <p className="page__lead">Dónde se instalan las recomps, cuántas copias de tus partidas se guardan y de dónde sale el catálogo.</p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h3 className="section__title">
            <HardDrive size={18} />
            Instalación
          </h3>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Carpeta de recomps</div>
              <div className="path">{s.libraryDir}</div>
            </div>
            <button type="button" className="btn btn--small" data-nav-default="" onClick={() => void pickLibrary()}>
              Cambiar
            </button>
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Versiones preliminares</div>
              <div className="row__sub only-desk">Ofrecer también las pre-releases de GitHub.</div>
            </div>
            <Toggle on={s.includePrereleases} onChange={(v) => void save({ includePrereleases: v })} label="Versiones preliminares" />
          </div>
        </section>

        <section className="card">
          <h3 className="section__title">
            <Archive size={18} />
            Copias de partidas
          </h3>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Copias por juego en este PC</div>
              <div className="row__sub only-desk">Se crea una al cerrar cada partida, antes de actualizar y antes de restaurar.</div>
            </div>
            <NumberField value={s.keepBackups} min={1} max={100} onCommit={(n) => void save({ keepBackups: n })} label="Copias por juego en este PC" />
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Nombre de este PC</div>
              <div className="row__sub only-desk">Aparece en las copias que subes a la nube.</div>
            </div>
            <input
              className="input input--short"
              value={device}
              onChange={(ev) => setDevice(ev.target.value)}
              onBlur={() => {
                const v = device.trim()
                if (v && v !== s.deviceName) void save({ deviceName: v })
                else setDevice(s.deviceName)
              }}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter') ev.currentTarget.blur()
              }}
            />
          </div>
        </section>

        <section className="card">
          <h3 className="section__title">
            <Compass size={18} />
            Catálogo
          </h3>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Usar datos de RecompLauncher</div>
              <div className="row__sub">Carátulas y fichas del catálogo público de recomplauncher.com al descubrir y añadir recomps.</div>
            </div>
            <Toggle on={s.useRecompLauncherMetadata} onChange={(v) => void save({ useRecompLauncherMetadata: v })} label="Usar datos de RecompLauncher" />
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Repositorio del launcher</div>
              <div className="row__sub">
                De aquí salen el catálogo actualizado (catalog/catalog.json) y las versiones nuevas del launcher (sus releases). Si lo dejas vacío, se usa {DEFAULT_LAUNCHER_REPO}.
              </div>
              <input
                className="input input--mono input--block"
                placeholder={DEFAULT_LAUNCHER_REPO}
                value={repo}
                spellCheck={false}
                onChange={(ev) => setRepo(ev.target.value)}
                onBlur={() => {
                  const v = repo.trim()
                  if (v !== (s.launcherRepo ?? '')) void save({ launcherRepo: v || undefined })
                }}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter') ev.currentTarget.blur()
                }}
              />
            </div>
          </div>
        </section>

        <section className="card">
          <h3 className="section__title">
            <MonitorPlay size={18} />
            Big picture
          </h3>
          <div className="row">
            <div className="row__main">
              <div className="row__label">{mode === 'bigpicture' ? 'Estás en big picture' : 'Para la tele y el mando'}</div>
              <div className="row__sub only-desk">
                Todo el launcher a pantalla grande y con el mando. También se entra con el botón Vista o Guía del mando, y se sale desde la guía.
              </div>
            </div>
            <button type="button" className="btn btn--small" onClick={() => setBigPicture(mode !== 'bigpicture')}>
              {mode === 'bigpicture' ? 'Volver al escritorio' : 'Entrar'}
            </button>
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Abrir el launcher en big picture</div>
              <div className="row__sub only-desk">Útil si el PC está conectado a la tele.</div>
            </div>
            <Toggle on={bp.startIn} onChange={(v) => void save({ bigPicture: { startIn: v } })} label="Abrir el launcher en big picture" />
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Pantalla completa</div>
              <div className="row__sub only-desk">Al entrar en big picture. Al salir, la ventana vuelve como estaba.</div>
            </div>
            <Toggle on={bp.fullscreen} onChange={(v) => void save({ bigPicture: { fullscreen: v } })} label="Pantalla completa en big picture" />
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Sonidos</div>
              <div className="row__sub only-desk">Un toque suave al moverte y al elegir.</div>
            </div>
            <Toggle on={bp.sounds} onChange={(v) => void save({ bigPicture: { sounds: v } })} label="Sonidos de big picture" />
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Botones del mando</div>
              <div className="row__sub">Con la de Nintendo, la A (la de la derecha) acepta, como en la consola.</div>
            </div>
            <Stepper
              label="Botones del mando"
              choices={PAD_LAYOUTS.map((l) => l.label)}
              index={layoutIndex}
              onChange={(i) => void save({ bigPicture: { buttons: PAD_LAYOUTS[i].id } })}
            />
          </div>
        </section>

        {linux && (
          <section className="card">
            <h3 className="section__title">
              <Cpu size={18} />
              Proton
            </h3>
            <p className="card__text">
              En Linux se instala la versión para Linux de cada juego. Si un juego solo la tiene para Windows, se abre con Proton, el de Steam o GE-Proton.
            </p>
            {protons.length ? (
              <div className="row">
                <div className="row__main">
                  <div className="row__label">Proton para los juegos de Windows</div>
                  <div className="row__sub mono">{state.platform.proton?.dir}</div>
                </div>
                <Stepper
                  label="Proton para los juegos de Windows"
                  choices={protons.map((p) => p.name)}
                  index={protonIndex}
                  onChange={(i) => void save({ proton: { ...(s.proton ?? {}), dir: protons[i].dir } })}
                />
              </div>
            ) : (
              <p className="card__text">
                No encuentro ninguno. Instálalo desde Steam (en la biblioteca, «Herramientas»: Proton) o pon GE-Proton en compatibilitytools.d, y
                pulsa «Volver a buscar».
              </p>
            )}
            <div className="row">
              <div className="row__main">
                <div className="row__sub">Lo busca en Steam (también en el de Flatpak y en tus otras bibliotecas) y en compatibilitytools.d.</div>
              </div>
              <button type="button" className="btn btn--small" disabled={rescanning} onClick={() => void rescan()}>
                {rescanning ? 'Buscando…' : 'Volver a buscar'}
              </button>
            </div>
          </section>
        )}

        <section className="card">
          <h3 className="section__title">
            <Power size={18} />
            Segundo plano
          </h3>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Seguir en segundo plano al cerrar</div>
              <div className="row__sub">
                Al cerrar la ventana, el launcher se queda junto al reloj y guarda tus partidas cuando cierras el juego. Para salir del todo: clic derecho en su
                icono y «Salir».{linux ? ' En Linux hace falta que el escritorio enseñe los iconos de la bandeja (KDE y el modo escritorio de la Steam Deck lo hacen).' : ''}
              </div>
            </div>
            <Toggle on={s.closeToTray} onChange={(v) => void save({ closeToTray: v })} label="Seguir en segundo plano al cerrar" />
          </div>
          {state.startup.available && (
            <div className="row">
              <div className="row__main">
                <div className="row__label">{linux ? 'Abrir al iniciar sesión' : 'Abrir al iniciar Windows'}</div>
                <div className="row__sub">
                  {state.startup.disabledInWindows
                    ? linux
                      ? 'Tu escritorio lo tiene desactivado en sus aplicaciones de inicio. Actívalo aquí para permitirlo otra vez.'
                      : 'Windows lo tiene desactivado en el Administrador de tareas («Aplicaciones de arranque»). Actívalo aquí para permitirlo otra vez.'
                    : s.closeToTray
                      ? 'Se abre sin ventana, junto al reloj, listo para guardar tus partidas.'
                      : 'Se abre con su ventana al iniciar sesión.'}
                </div>
              </div>
              <Toggle
                on={state.startup.on && !state.startup.disabledInWindows}
                onChange={(v) => void run(() => api.setOpenAtLogin(v))}
                label={linux ? 'Abrir al iniciar sesión' : 'Abrir al iniciar Windows'}
              />
            </div>
          )}
        </section>

        <section className="card">
          <h3 className="section__title">
            <Info size={18} />
            Acerca de
          </h3>
          <p className="card__text">
            Recomp Launcher <span className="mono">{state.version}</span> · catálogo del <span className="mono">{state.catalogUpdated ?? '—'}</span>
          </p>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Buscar versiones nuevas al abrir</div>
              <div className={lu || checked ? 'row__sub' : 'row__sub only-desk'}>
                {lu
                  ? `Hay una nueva: la ${lu.version}.`
                  : checked
                    ? `Tienes la última versión (${state.version}).`
                    : 'Mira la última release del repositorio del launcher en GitHub, y luego cada 6 horas.'}
              </div>
            </div>
            <Toggle on={s.checkLauncherUpdates} onChange={(v) => void save({ checkLauncherUpdates: v })} label="Buscar versiones nuevas al abrir" />
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Versión del launcher</div>
              <div className="row__sub only-desk">Se descarga desde aquí y se instala al reiniciar, sin tocar tus juegos ni tus partidas.</div>
            </div>
            {lu ? (
              <button type="button" className="btn btn--small" onClick={openLauncherUpdate}>
                Ver la {lu.version}
              </button>
            ) : (
              <button type="button" className="btn btn--small" disabled={checking} onClick={() => void checkNow()}>
                {checking ? 'Buscando…' : 'Buscar ahora'}
              </button>
            )}
          </div>
          <p className="card__text only-desk">
            Entiende el formato abierto <span className="mono">recomplauncher.json</span> de RecompLauncher, así que las recomps que lo incluyen se preparan,
            se configuran y guardan sus partidas sin pasos extra.
          </p>
          <p className="card__text only-desk">Este launcher no descarga juegos: cada recomp necesita tu propia copia del juego original.</p>
        </section>
      </div>
    </div>
  )
}
