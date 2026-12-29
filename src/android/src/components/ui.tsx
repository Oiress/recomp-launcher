import { useEffect, useState, type ReactNode } from 'react'
import type { AndroidEntry } from '@shared/android'
import { consoleInfo } from '@shared/consoles'
import { useLayerFocus } from '../lib/spatial'
import { useBack } from '../lib/back'

/* --------------------------------- iconos --------------------------------- */

const PATHS: Record<string, ReactNode> = {
  library: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.5 8.5 13.6 13.6 8.5 15.5 10.4 10.4Z" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.6 7.6 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4Z" />
    </>
  ),
  download: <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" />,
  play: <path d="M8 5.8v12.4a1 1 0 0 0 1.5.86l10-6.2a1 1 0 0 0 0-1.72l-10-6.2A1 1 0 0 0 8 5.8Z" />,
  refresh: <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.4-4.4" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  back: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  chevron: <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />,
  external: <path d="M14 4.5h5.5V10M19.5 4.5 11 13M17 13.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5.5" />,
  trash: <path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l1 12a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-12M9 7V4.5h6V7" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alert: <path d="M12 8.5v4.5M12 16.5v.5M10.3 4.2 2.9 17.5A2 2 0 0 0 4.6 20.5h14.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />,
  shield: <path d="M12 3.5 5 6v5.5c0 4.3 3 7.7 7 9 4-1.3 7-4.7 7-9V6Z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  spark: <path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5ZM18.5 15.5c.3 1.8 1.2 2.7 3 3-1.8.3-2.7 1.2-3 3-.3-1.8-1.2-2.7-3-3 1.8-.3 2.7-1.2 3-3Z" />,
  folder: <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z" />,
  puzzle: <path d="M9 4.5a2 2 0 0 1 4 0V6h3.5a1 1 0 0 1 1 1v3.5H19a2 2 0 0 1 0 4h-1.5V18a1 1 0 0 1-1 1H13v-1.5a2 2 0 0 0-4 0V19H5.5a1 1 0 0 1-1-1v-3.5H6a2 2 0 0 0 0-4H4.5V7a1 1 0 0 1 1-1H9Z" />,
  trophy: <path d="M8 4.5h8v5a4 4 0 0 1-8 0ZM8 6.5H5a2.5 2.5 0 0 0 3 3.5M16 6.5h3a2.5 2.5 0 0 1-3 3.5M12 13.5v3M8.5 20h7M9.5 16.5h5V20h-5Z" />,
  gamepad: <path d="M7.5 8.5h9a4.5 4.5 0 0 1 4.4 5.4l-.6 3a2.2 2.2 0 0 1-3.9 1L15 16H9l-1.4 1.9a2.2 2.2 0 0 1-3.9-1l-.6-3a4.5 4.5 0 0 1 4.4-5.4ZM8 11v3M6.5 12.5h3M15.5 12h.01M17.5 13.5h.01" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  github: (
    <path d="M12 3a9 9 0 0 0-2.85 17.54c.45.08.62-.2.62-.43v-1.6c-2.5.54-3.03-1.06-3.03-1.06-.41-1.04-1-1.32-1-1.32-.82-.56.06-.55.06-.55.9.07 1.38.93 1.38.93.8 1.38 2.11.98 2.62.75.08-.58.32-.98.57-1.2-2-.23-4.1-1-4.1-4.45 0-.98.35-1.79.93-2.42-.1-.23-.4-1.14.08-2.38 0 0 .76-.24 2.47.93a8.6 8.6 0 0 1 4.5 0c1.71-1.17 2.47-.93 2.47-.93.49 1.24.18 2.15.09 2.38.58.63.92 1.44.92 2.42 0 3.46-2.1 4.22-4.1 4.44.32.28.6.83.6 1.67v2.48c0 .24.17.52.63.43A9 9 0 0 0 12 3Z" />
  ),
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
  key: <path d="M14.5 9.5a4 4 0 1 1-1.2-2.8M13.3 6.7 20 13.5v3.5h-3v-2h-2v-2h-1.5" />,
  cloud: <path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.5 1.5 3.75 3.75 0 0 1-.4 7.5Z" />,
  monitor: <path d="M4.5 5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM9 20h6M12 16v4" />,
  save: <path d="M5.5 4h10.2L20 8.3v10.2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4ZM8 4v4.5h7V4M8 20v-6h8v6" />,
  box: <path d="M4 7.5 12 3.5l8 4v9l-8 4-8-4ZM4 7.5l8 4 8-4M12 11.5v9" />,
  menu: <path d="M5 7h14M5 12h14M5 17h14" />,
  list: <path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />,
  filter: <path d="M4 5.5h16l-6.3 7.4v5l-3.4 1.6v-6.6Z" />,
  nophone: <path d="M8.6 2.7h5.9a2.4 2.4 0 0 1 2.4 2.4v8.1M16.9 18v.9a2.4 2.4 0 0 1-2.4 2.4h-5a2.4 2.4 0 0 1-2.4-2.4V8.2M3.8 4.9l16.4 16.4" />
}

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  const filled = name === 'play' || name === 'github'
  return (
    <svg
      className={className ? `icon ${className}` : 'icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  )
}

/* -------------------------------- carátulas -------------------------------- */

function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !/^(the|of|and|de|del|la|el|los|las)$/i.test(w))
  return (
    words
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || name.slice(0, 2).toUpperCase()
  )
}

/** Imagen de un juego con su plan B: si no hay o no carga, un degradado del color de su consola. */
export function Art({
  entry,
  kind,
  className,
  eager,
  named
}: {
  entry: AndroidEntry
  kind: 'cover' | 'hero' | 'icon'
  className?: string
  eager?: boolean
  /** Sin imagen, el nombre entero en vez de las iniciales: el modo Deck, que no lo pone debajo. */
  named?: boolean
}) {
  const art = entry.art ?? {}
  const order = kind === 'cover' ? [art.cover, art.hero] : kind === 'hero' ? [art.hero, art.cover] : [art.icon, art.cover]
  const sources = order.filter((x): x is string => !!x && /^https:\/\//i.test(x))
  const [i, setI] = useState(0)
  useEffect(() => setI(0), [entry.id])
  const color = art.accent ?? consoleInfo(entry.console).color
  const src = sources[i]
  return (
    <span className={`art art--${kind} ${className ?? ''}`} style={{ '--tint': color } as React.CSSProperties}>
      {src ? (
        <img
          src={src}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setI((n) => n + 1)}
        />
      ) : named ? (
        <span className="art__name">{entry.name}</span>
      ) : (
        <span className="art__initials">{initials(entry.name)}</span>
      )}
    </span>
  )
}

export function ConsoleChip({ id }: { id: string }) {
  const c = consoleInfo(id)
  return (
    <span className="chip chip--console" style={{ '--c': c.color } as React.CSSProperties}>
      {c.short}
    </span>
  )
}

export function Progress({ value, indeterminate }: { value?: number; indeterminate?: boolean }) {
  const pct = Math.max(0, Math.min(1, value ?? 0)) * 100
  return (
    <div className={indeterminate ? 'progress is-indeterminate' : 'progress'} role="progressbar" aria-valuenow={Math.round(pct)}>
      <div className="progress__bar" style={{ width: indeterminate ? undefined : `${pct}%` }} />
    </div>
  )
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />
}

/* --------------------------------- capas --------------------------------- */

/** Hoja a pantalla completa (la ficha de un juego). B, Escape o atrás la cierran. */
export function Sheet({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  const ref = useLayerFocus<HTMLDivElement>()
  useBack(onClose)
  return (
    <div className="sheet" data-layer role="dialog" aria-modal="true" aria-label={label} ref={ref}>
      {children}
    </div>
  )
}

/** Diálogo pequeño, centrado. */
export function Dialog({
  title,
  children,
  onClose,
  actions
}: {
  title: string
  children: ReactNode
  onClose: () => void
  actions: ReactNode
}) {
  const ref = useLayerFocus<HTMLDivElement>()
  useBack(onClose)
  return (
    <div className="dialog-backdrop" data-layer onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <h2 className="dialog__title">{title}</h2>
        <div className="dialog__body">{children}</div>
        <div className="dialog__actions">{actions}</div>
      </div>
    </div>
  )
}

/** Los avisos que ya se vieron: al cambiar de interfaz (táctil y modo Deck), no vuelven a salir. */
const toastsDone = new Set<number>()

export function Toast({ text, id }: { text: string; id: number }) {
  const [shown, setShown] = useState(!toastsDone.has(id))
  useEffect(() => {
    if (toastsDone.has(id)) return setShown(false)
    setShown(true)
    const t = window.setTimeout(() => {
      toastsDone.add(id)
      setShown(false)
    }, 3600)
    return () => window.clearTimeout(t)
  }, [id])
  return (
    <div className={shown ? 'toast is-shown' : 'toast'} role="status" aria-live="polite">
      {text}
    </div>
  )
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty__icon">
        <Icon name={icon} size={34} />
      </div>
      <h2>{title}</h2>
      {children}
    </div>
  )
}
