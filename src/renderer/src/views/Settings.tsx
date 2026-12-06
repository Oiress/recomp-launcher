import { useEffect, useState } from 'react'
import { Archive, Compass, HardDrive, Info } from 'lucide-react'
import { DEFAULT_LAUNCHER_REPO } from '@shared/launcher'
import type { Settings } from '@shared/types'
import { api } from '../lib/api'
import { useApp } from '../lib/context'
import { NumberField, Toggle } from '../components/ui'

export function SettingsView() {
  const { state, run, notify, openLauncherUpdate } = useApp()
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

  const save = (patch: Partial<Settings>) => run(() => api.saveSettings(patch))
  const pickLibrary = async () => {
    const p = await run(() => api.pickFolder('Carpeta para instalar recomps', s.libraryDir))
    if (p) await save({ libraryDir: p })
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
            <button type="button" className="btn btn--small" onClick={() => void pickLibrary()}>
              Cambiar
            </button>
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Versiones preliminares</div>
              <div className="row__sub">Ofrecer también las pre-releases de GitHub.</div>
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
              <div className="row__sub">Se crea una al cerrar cada partida, antes de actualizar y antes de restaurar.</div>
            </div>
            <NumberField value={s.keepBackups} min={1} max={100} onCommit={(n) => void save({ keepBackups: n })} label="Copias por juego en este PC" />
          </div>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Nombre de este PC</div>
              <div className="row__sub">Aparece en las copias que subes a la nube.</div>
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
            <Info size={18} />
            Acerca de
          </h3>
          <p className="card__text">
            Recomp Launcher <span className="mono">{state.version}</span> · catálogo del <span className="mono">{state.catalogUpdated ?? '—'}</span>
          </p>
          <div className="row">
            <div className="row__main">
              <div className="row__label">Buscar versiones nuevas al abrir</div>
              <div className="row__sub">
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
              <div className="row__sub">Se descarga desde aquí y se instala al reiniciar, sin tocar tus juegos ni tus partidas.</div>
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
          <p className="card__text">
            Entiende el formato abierto <span className="mono">recomplauncher.json</span> de RecompLauncher, así que las recomps que lo incluyen se preparan,
            se configuran y guardan sus partidas sin pasos extra.
          </p>
          <p className="card__text">Este launcher no descarga juegos: cada recomp necesita tu propia copia del juego original.</p>
        </section>
      </div>
    </div>
  )
}
