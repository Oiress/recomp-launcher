// El menú de Start en el modo Deck: ir a cada sección, buscar, versiones nuevas, sonidos y volver a la
// interfaz táctil.
import { useBindings } from '@renderer/bigpicture/keys'
import { Icon, type IconName } from '../components/ui'
import { toast, useApp } from '../lib/app'
import { checkUpdates, setSettings } from '../lib/actions'
import { useBack } from '../lib/back'
import { TABS, type Tab } from '../lib/nav'
import { useLayerFocus } from '../lib/spatial'

/** Volver a la interfaz táctil (desde este menú y desde el botón redondo de la portada). */
export function leaveDeck(): void {
  setSettings({ deck: 'off' })
  toast('Modo Deck apagado. Lo vuelves a encender en Ajustes → Modo Deck.')
}

export function DeckMenu({ tab, onClose, onTab, onSearch }: { tab: Tab; onClose: () => void; onTab: (t: Tab) => void; onSearch: () => void }) {
  const s = useApp()
  const panel = useLayerFocus<HTMLDivElement>()
  useBack(onClose)
  const bind = useBindings<HTMLDivElement>({ start: { label: 'Cerrar', run: onClose, sound: 'back' } })
  const items: { key: string; icon: IconName; label: string; hint?: string; on?: boolean; current?: boolean; run: () => void }[] = [
    ...TABS.map((t) => ({ key: t.id, icon: t.icon, label: t.label, current: t.id === tab, run: () => onTab(t.id) })),
    { key: 'search', icon: 'search', label: 'Buscar', hint: 'En Descubrir, con el teclado en pantalla', run: onSearch },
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
    {
      key: 'sounds',
      icon: 'spark',
      label: 'Sonidos',
      hint: 'Al moverte y al elegir',
      on: s.settings.deckSounds,
      run: () => setSettings({ deckSounds: !s.settings.deckSounds })
    },
    {
      key: 'touch',
      icon: 'phone',
      label: 'Usar la interfaz táctil',
      hint: 'El modo Deck se vuelve a encender en Ajustes',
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
        <h2 className="dk-menu__title">Menú</h2>
        {items.map((it) => (
          <button
            key={it.key}
            type="button"
            role={it.on === undefined ? 'menuitem' : 'menuitemcheckbox'}
            aria-checked={it.on}
            className={it.current ? 'dk-gtab is-on' : 'dk-gtab'}
            data-autofocus={it.current ? true : undefined}
            onClick={it.run}
          >
            <Icon name={it.icon} size={20} />
            <span className="dk-gtab__text">
              <b>{it.label}</b>
              {it.hint && <small>{it.hint}</small>}
            </span>
            {it.on !== undefined && <span className={it.on ? 'switch is-on' : 'switch'} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  )
}
