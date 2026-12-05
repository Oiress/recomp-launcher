import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, FileText, LoaderCircle, X } from 'lucide-react'
import type { TaskState } from '@shared/types'
import { clock, roughly } from '../lib/format'

/** Segundos desde `since`, actualizado cada segundo. */
function useElapsed(since?: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])
  return since ? Math.max(0, Math.round((now - since) / 1000)) : 0
}

/**
 * Progreso de una preparación (la compilación del juego con tu copia): porcentaje,
 * paso actual con su contador, tiempo, pasos ya hechos y lo que va imprimiendo.
 */
export function BuildProgress({ task, onCancel, onOpenLog }: { task: TaskState; onCancel?: () => void; onOpenLog?: (file: string) => void }) {
  const b = task.build
  const elapsed = useElapsed(b?.startedAt)
  const [showLog, setShowLog] = useState(false)
  const logRef = useRef<HTMLPreElement>(null)
  const tail = b?.tail ?? []

  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [showLog, tail.length, tail[tail.length - 1]])

  const pct = task.progress != null ? Math.round(task.progress * 1000) / 10 : null
  const handoff = b?.phase === 'handoff'
  const steps = b?.steps ?? []
  const current = steps[steps.length - 1]
  const previous = steps.slice(0, -1).slice(-4)
  const stepText = current?.text ?? task.detail ?? 'Empezando…'
  const count = b?.count
  const countPct = count ? Math.round((count.done / count.total) * 100) : null
  // Cuánto lleva el paso actual: en los largos (compilar, shaders) es lo que dice que sigue vivo.
  const stepElapsed = useElapsed(current?.at)

  return (
    <section className={`build${handoff ? ' is-handoff' : ''}`} aria-label={task.label}>
      <div className="build__head">
        <div className="build__pct mono" aria-hidden>
          {pct == null ? <LoaderCircle size={30} className="spin" /> : <>{pct >= 10 || pct === 0 ? Math.floor(pct) : pct.toFixed(1)}<small>%</small></>}
        </div>
        <div className="build__title">
          <b>{handoff ? 'Terminando de construir' : task.label}</b>
          <span className="build__times">
            <span className="mono">{clock(elapsed)}</span>
            {b?.eta != null && !handoff && <span>quedan {roughly(b.eta)}</span>}
            {b?.lastSeconds ? <span>la última vez tardó {roughly(b.lastSeconds)}</span> : null}
          </span>
        </div>
        {onCancel && (
          <button type="button" className="btn btn--small btn--ghost" onClick={onCancel}>
            <X size={15} />
            Cancelar
          </button>
        )}
      </div>

      <div
        className={`build__bar${pct == null ? ' is-indeterminate' : ''}`}
        role="progressbar"
        aria-label={task.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct ?? undefined}
        aria-valuetext={pct == null ? stepText : `${pct}% · ${stepText}`}
      >
        <span style={{ width: `${pct ?? 0}%` }} />
      </div>

      <div className="build__step">
        <span className="build__dot" aria-hidden />
        <span className="build__step-text" title={stepText}>
          {stepText}
        </span>
        {current && stepElapsed >= 60 && !handoff && (
          <span className="build__step-time mono" title="Tiempo en este paso">
            {clock(stepElapsed)}
          </span>
        )}
        {count && (
          <span className="build__count mono" title={`${count.done} de ${count.total}`}>
            <span className="build__minibar" aria-hidden>
              <span style={{ width: `${countPct}%` }} />
            </span>
            {count.done}/{count.total}
          </span>
        )}
      </div>
      {b?.lastLine && b.lastLine !== stepText && <div className="build__line mono">{b.lastLine}</div>}
      {handoff && (
        <div className="build__note">
          El programa de preparación ya ha terminado, pero ha dejado trabajando {b?.waitingFor?.length ? <b>{b.waitingFor.slice(0, 4).join(', ')}</b> : 'otro programa'}. Espero a que acabe.
        </div>
      )}

      {previous.length > 0 && (
        <ol className="build__steps">
          {previous.map((s, i) => {
            const next = steps[steps.length - 1 - previous.length + i + 1]
            const secs = next ? Math.max(0, Math.round((next.at - s.at) / 1000)) : 0
            return (
              <li key={`${s.at}-${i}`}>
                <Check size={13} />
                <span>{s.text}</span>
                <span className="mono">{clock(secs)}</span>
              </li>
            )
          })}
        </ol>
      )}

      <div className="build__foot">
        <button type="button" className={`link build__toggle${showLog ? ' is-open' : ''}`} onClick={() => setShowLog((v) => !v)} aria-expanded={showLog} disabled={!tail.length}>
          <ChevronDown size={14} />
          {tail.length ? (showLog ? 'Ocultar lo que imprime' : 'Ver lo que imprime') : 'Aún no ha imprimido nada más'}
        </button>
        {b?.logFile && onOpenLog && (
          <button type="button" className="link" onClick={() => onOpenLog(b.logFile!)}>
            <FileText size={14} />
            Registro completo
          </button>
        )}
      </div>
      {showLog && tail.length > 0 && (
        <pre className="log build__log" ref={logRef}>
          {tail.join('\n')}
        </pre>
      )}
    </section>
  )
}
