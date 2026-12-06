import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Cloud, CloudDownload, CloudUpload, ListTree, TriangleAlert, X } from 'lucide-react'
import type { CatalogEntry, SyncVerdict, TaskState } from '@shared/types'
import { artUrl } from '../lib/art'
import { bytes, consoleInfo, speed } from '../lib/format'

export const cssVars = (vars: Record<string, string>): CSSProperties => vars as CSSProperties

export function Modal({ children, onClose, wide, labelledBy }: { children: ReactNode; onClose: () => void; wide?: boolean; labelledBy?: string }) {
  return (
    <div
      className="modal-layer"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className={wide ? 'modal modal--wide' : 'modal'} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>
  )
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={on ? 'toggle is-on' : 'toggle'}
      onClick={() => onChange(!on)}
    />
  )
}

/** Selector estilo consola: ‹ opción ›. */
export function Stepper({
  choices,
  index,
  onChange,
  disabled,
  label
}: {
  choices: string[]
  index: number
  onChange: (i: number) => void
  disabled?: boolean
  label: string
}) {
  const n = choices.length
  const value = index >= 0 && index < n ? choices[index] : 'Personalizado'
  const go = (d: number) => {
    if (!n) return
    const base = index >= 0 ? index : d > 0 ? -1 : 0
    onChange((base + d + n) % n)
  }
  const off = disabled || n === 0 || (n < 2 && index >= 0)
  // Se enfoca entero y cambia con ← →: con el teclado y en big picture con el mando.
  return (
    <div
      className="stepper"
      role="group"
      aria-label={label}
      tabIndex={off ? -1 : 0}
      data-nav-value=""
      onKeyDown={(e) => {
        if (off || e.target !== e.currentTarget) return
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          go(e.key === 'ArrowLeft' ? -1 : 1)
        }
      }}
    >
      <button type="button" tabIndex={-1} aria-label="Opción anterior" disabled={off} onClick={() => go(-1)}>
        <ChevronLeft size={16} />
      </button>
      <span className="stepper__value" title={value}>
        {value}
      </span>
      <button type="button" tabIndex={-1} aria-label="Opción siguiente" disabled={off} onClick={() => go(1)}>
        <ChevronRight size={16} />
      </button>
    </div>
  )
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={o.id === value} className={o.id === value ? 'is-on' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function NumberField({ value, min, max, onCommit, label }: { value: number; min: number; max: number; onCommit: (n: number) => void; label: string }) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const commit = () => {
    const n = Math.round(Number(text))
    if (!Number.isFinite(n)) return setText(String(value))
    const c = Math.min(max, Math.max(min, n))
    setText(String(c))
    if (c !== value) onCommit(c)
  }
  return (
    <input
      className="input input--num mono"
      inputMode="numeric"
      aria-label={label}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
    />
  )
}

/** Carátula con respaldo (nombre sobre el color de la consola) si no hay imagen. */
export function Cover({ entry, className }: { entry: CatalogEntry; className?: string }) {
  const src = artUrl(entry.art?.cover)
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (!src || failed) {
    return (
      <span className="tile__fallback" style={cssVars({ '--c': entry.art?.accent ?? consoleInfo(entry.console).color })}>
        {entry.name}
      </span>
    )
  }
  return <img className={className} src={src} alt="" draggable={false} loading="lazy" onError={() => setFailed(true)} />
}

export function ConsolePill({ id }: { id: string }) {
  const c = consoleInfo(id)
  return (
    <span className="console-pill" style={cssVars({ '--c': c.color })} title={c.name}>
      {c.short}
    </span>
  )
}

export function ProgressPill({ task, onCancel, onOpen }: { task: TaskState; onCancel?: () => void; onOpen?: () => void }) {
  const pct = task.progress != null ? Math.round(task.progress * 100) : null
  const count = task.build?.count
  const detail =
    (task.detail && count && !/\d+\s*(?:of|de|\/)\s*\d+/i.test(task.detail) ? `${task.detail} · ${count.done}/${count.total}` : task.detail) ??
    (task.total ? `${bytes(task.bytes)} de ${bytes(task.total)}${task.speed ? ` · ${speed(task.speed)}` : ''}` : '')
  return (
    <div className="progress-pill" role="progressbar" aria-label={task.label} aria-valuenow={pct ?? undefined} aria-valuemin={0} aria-valuemax={100}>
      <span className={pct == null ? 'progress-pill__fill is-indeterminate' : 'progress-pill__fill'} style={{ width: `${pct ?? 0}%` }} />
      <span className="progress-pill__text">
        <span>
          {task.label}
          {pct != null && <span className="mono"> · {pct}%</span>}
        </span>
        {detail && <small>{detail}</small>}
      </span>
      {onOpen && (
        <button type="button" className="icon-btn" title="Ver el progreso" aria-label="Ver el progreso" onClick={onOpen}>
          <ListTree size={16} />
        </button>
      )}
      {onCancel && (
        <button type="button" className="icon-btn" title="Cancelar" aria-label="Cancelar" onClick={onCancel}>
          <X size={16} />
        </button>
      )}
    </div>
  )
}

export function VerdictLine({ verdict }: { verdict: SyncVerdict }) {
  switch (verdict.kind) {
    case 'in-sync':
      return (
        <div className="status-line status-line--ok">
          <CircleCheck size={17} />
          Sincronizado con tu GitHub
        </div>
      )
    case 'local-newer':
      return (
        <div className="status-line status-line--info">
          <CloudUpload size={17} />
          Este PC tiene cambios sin subir
        </div>
      )
    case 'cloud-newer':
      return (
        <div className="status-line status-line--warn">
          <CloudDownload size={17} />
          Hay una partida más reciente en la nube ({verdict.snapshot.device})
        </div>
      )
    case 'conflict':
      return (
        <div className="status-line status-line--bad">
          <TriangleAlert size={17} />
          Este PC y la nube han cambiado por separado
        </div>
      )
    case 'no-cloud':
      return (
        <div className="status-line status-line--info">
          <Cloud size={17} />
          Aún no hay partidas en la nube
        </div>
      )
    case 'error':
      return (
        <div className="status-line status-line--bad">
          <CircleAlert size={17} />
          {verdict.message}
        </div>
      )
  }
}
