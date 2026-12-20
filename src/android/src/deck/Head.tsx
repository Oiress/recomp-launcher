// La cabecera de cada pantalla del modo Deck, como las aplicaciones de la Switch: su icono en un círculo
// gris (o la carátula del juego) y su nombre, con una raya debajo (deck.css). Y la hora, arriba a la derecha.
import { useEffect, useState, type ReactNode } from 'react'
import type { AndroidEntry } from '@shared/android'
import { Art, Icon, type IconName } from '../components/ui'

/** El color de cada pantalla: el de su icono, dentro del círculo gris (los colores, en deck.css). */
export type AppTone = 'library' | 'discover' | 'settings' | 'touch'

export function AppHead({
  icon,
  tone,
  entry,
  title,
  sub,
  onBack
}: {
  icon?: IconName
  tone?: AppTone
  /** En la ficha, la carátula del juego en pequeño en vez del icono de la pantalla. */
  entry?: AndroidEntry
  title: string
  sub?: ReactNode
  onBack: () => void
}) {
  return (
    <div className="dk-head">
      {/* Volver, solo con el dedo: con el mando es Ⓑ. */}
      <button type="button" className="dk-head__back" aria-label="Atrás" onClick={onBack}>
        <Icon name="back" size={22} />
      </button>
      {entry ? (
        <Art entry={entry} kind="cover" named className="dk-head__art" eager />
      ) : (
        icon && (
          <span className={`dk-head__icon dk-app--${tone ?? 'library'}`}>
            <Icon name={icon} size={22} />
          </span>
        )
      )}
      <span className="dk-head__text">
        <h1 className="dk-head__title">{title}</h1>
        {sub && <span className="dk-head__sub">{sub}</span>}
      </span>
    </div>
  )
}

export function Clock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(t)
  }, [])
  return <span className="dk-clock">{now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
}
