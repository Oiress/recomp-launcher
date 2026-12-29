// El menú de Start en el modo Deck: en Descubrir, los filtros, la vista y añadir un repositorio; y siempre,
// buscar, versiones nuevas, sonidos y volver a la interfaz táctil. Las secciones están en la barra de arriba.
import { useBindings } from '@renderer/bigpicture/keys'
import { Icon, type IconName } from '../components/ui'
import { toast, useApp } from '../lib/app'
import { checkUpdates, setSettings } from '../lib/actions'
import { useBack } from '../lib/back'
import { useLayerFocus } from '../lib/spatial'
import { DECK_FILTERS, setBrowse, useBrowse } from './browse'

/** Volver a la interfaz táctil (desde este menú y desde la barra de arriba). */
export function leaveDeck(): void {
  setSettings({ deck: 'off' })
  toast('Modo Deck apagado. Lo vuelves a encender en Ajustes → Modo Deck.')
}

interface Item {
  key: string
  icon: IconName
  label: string
  /** Un interruptor, y si está encendido. */
  on?: boolean
  run: () => void
}

export function DeckMenu({
  discover,
  onClose,
  onSearch,
  onAdd
}: {
  /** Abierto en Descubrir: lleva también lo de esa pantalla. */
  discover: boolean
  onClose: () => void
  onSearch: () => void
  onAdd: () => void
}) {
  const s = useApp()
  const { filter } = useBrowse()
  const panel = useLayerFocus<HTMLDivElement>()
  useBack(onClose)
  const bind = useBindings<HTMLDivElement>({ start: { label: 'Cerrar', run: onClose, sound: 'back' } })
  const list = s.settings.deckView === 'list'
  const items: Item[] = [
    ...(discover
      ? [
          {
            key: 'view',
            icon: list ? ('library' as const) : ('list' as const),
            label: list ? 'Ver en cuadrícula' : 'Ver en lista',
            run: () => {
              onClose()
              setSettings({ deckView: list ? 'grid' : 'list' })
            }
          },
          { key: 'add', icon: 'plus' as const, label: 'Añadir un repositorio', run: onAdd }
        ]
      : []),
    { key: 'search', icon: 'search', label: 'Buscar', run: onSearch },
    {
      key: 'updates',
      icon: 'refresh',
      label: 'Buscar versiones nuevas',
      run: () => {
        onClose()
        toast('Buscando versiones nuevas…')
        void checkUpdates(true)
      }
    },
    { key: 'sounds', icon: 'spark', label: 'Sonidos', on: s.settings.deckSounds, run: () => setSettings({ deckSounds: !s.settings.deckSounds }) },
    {
      key: 'touch',
      icon: 'phone',
      label: 'Usar la interfaz táctil',
      run: () => {
        onClose()
        leaveDeck()
      }
    }
  ]
  return (
    <div
      className="dk-menu-backdrop"
      data-layer
      ref={bind}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dk-menu" ref={panel} role="menu" aria-label="Menú">
        {discover && (
          <div className="dk-filter" role="group" aria-label="Qué enseñar" data-nav-wall="x" data-nav-entry="">
            {DECK_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="menuitemradio"
                aria-checked={filter === f.id}
                className={filter === f.id ? 'dk-pill is-on' : 'dk-pill'}
                data-autofocus={filter === f.id ? true : undefined}
                data-nav-active={filter === f.id ? '' : undefined}
                onClick={() => {
                  onClose()
                  setBrowse({ filter: f.id })
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
        {items.map((it) => (
          <button
            key={it.key}
            type="button"
            role={it.on === undefined ? 'menuitem' : 'menuitemcheckbox'}
            aria-checked={it.on}
            className="dk-gtab"
            onClick={it.run}
          >
            <Icon name={it.icon} size={20} />
            <span className="dk-gtab__label">{it.label}</span>
            {it.on !== undefined && <span className={it.on ? 'switch is-on' : 'switch'} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  )
}
