import { Check } from 'lucide-react'
import type { MenuRequest } from './context'

/**
 * Menú de opciones (el botón Menú sobre un juego, o las opciones de un desplegable):
 * una columna de botones grandes, como el «Administrar juego» de Xbox.
 */
export function Menu({ req, onClose }: { req: MenuRequest; onClose: (id: string | null) => void }) {
  const first = req.items.find((i) => !i.disabled)
  const current = req.items.some((i) => i.id === req.current && !i.disabled) ? req.current : first?.id
  return (
    <div className="bp-menu" role="menu" aria-label={req.title}>
      <header className="bp-menu__head">
        <h2>{req.title}</h2>
        {req.subtitle && <p>{req.subtitle}</p>}
      </header>
      <div className="bp-menu__list" data-nav-center="y">
        {req.items.map((it) => (
          <button
            key={it.id}
            type="button"
            role={it.checked !== undefined ? 'menuitemradio' : 'menuitem'}
            aria-checked={it.checked}
            className={`bp-menu__item${it.danger ? ' is-danger' : ''}${it.checked ? ' is-checked' : ''}`}
            disabled={it.disabled}
            data-nav-default={it.id === current ? '' : undefined}
            onClick={() => onClose(it.id)}
          >
            {it.icon && <span className="bp-menu__icon">{it.icon}</span>}
            <span className="bp-menu__text">
              <span>{it.label}</span>
              {it.hint && <small>{it.hint}</small>}
            </span>
            {it.checked && <Check size={18} className="bp-menu__check" />}
          </button>
        ))}
      </div>
    </div>
  )
}
