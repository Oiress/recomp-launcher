import { ArrowDown, ArrowRight, LayoutGrid } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ConsoleIcon } from '@renderer/components/ConsoleIcon'
import { consoleInfo } from '@shared/consoles'
import { focusEl } from '../../../android/src/lib/spatial'
import { Backdrop } from '../components/Backdrop'
import { Cover } from '../components/Card'
import { GetLauncher, LauncherFacts } from '../components/Get'
import { PadButtonIcon } from '../components/Icons'
import { Viewer } from '../components/Viewer'
import type { Img } from '../data/types'
import { link } from '../lib/links'
import { useArrows, usePadFamily } from '../lib/pad'
import { count } from '../lib/text'
import type { ConsoleTile, Featured, View } from '../view'

export function Home({ launcher, featured, consoles, total, shots }: Extract<View, { page: 'home' }>) {
  return (
    <>
      <Hero launcher={launcher} featured={featured} total={total} />
      <Viewer shots={shots} />
      <Consoles consoles={consoles} total={total} />
      <section className="final">
        <h2>Instálalo y juega</h2>
        <p>Gratis y con el código a la vista. Las versiones nuevas le llegan solas.</p>
        <GetLauncher launcher={launcher} />
        <LauncherFacts launcher={launcher} />
      </section>
    </>
  )
}

/**
 * La portada es el menú del launcher en la tele: los juegos en una fila, el elegido con el cursor de la Switch y su nombre
 * encima, y detrás su imagen. El color de toda la página es el suyo.
 */
function Hero({ launcher, featured, total }: Pick<Extract<View, { page: 'home' }>, 'launcher' | 'featured' | 'total'>) {
  const [id, choose] = useState(() => featured.find((g) => g.only !== 'android')!.id)
  const heroes = useMemo(() => Object.fromEntries(featured.map((g) => [g.id, g.hero])) as Record<string, Img>, [featured])

  // En un móvil salen otros: los que van en él.
  useEffect(() => {
    if (document.documentElement.dataset.so === 'android') choose(featured.find((g) => g.only !== 'pc')!.id)
  }, [featured])
  useEffect(() => {
    const accent = featured.find((g) => g.id === id)?.accent
    if (accent) document.documentElement.style.setProperty('--accent', accent)
  }, [featured, id])

  return (
    <section className="hero" aria-labelledby="titulo">
      <Backdrop id={id} heroes={heroes} className="fondo--hero" />
      <div className="hero__text">
        <h1 id="titulo">
          Juegos de consola, nativos en tu <span className="no-android">PC</span>
          <span className="so--android">móvil</span>
        </h1>
        <p className="hero__sub no-android">
          Recompilaciones y decompilaciones hechas por la comunidad. El launcher las descarga, las prepara con tu copia del juego y las tiene al
          día.
        </p>
        <p className="hero__sub so--android">
          Recompilaciones y decompilaciones hechas por la comunidad. La app las instala, te dice qué poner de tu copia del juego y las tiene al
          día.
        </p>
        <GetLauncher launcher={launcher} />
        <LauncherFacts launcher={launcher} />
      </div>
      <Row games={featured} chosen={id} choose={choose} total={total} />
      <Legend />
    </section>
  )
}

function Row({ games, chosen, choose, total }: { games: Featured[]; chosen: string; choose: (id: string) => void; total: number }) {
  const ref = useArrows<HTMLUListElement>('x')
  const touch = useRef(false)

  // Las flechas mueven la fila nada más llegar, sin tener que entrar en ella: arriba del todo no sirven para otra cosa.
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
      if (!dir || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || document.activeElement !== document.body) return
      if (window.scrollY > window.innerHeight * 0.6) return
      e.preventDefault()
      const items = shown(ref.current)
      const at = items.findIndex((el) => el.dataset.id === chosen)
      focusEl(items[Math.max(0, Math.min(items.length - 1, at + dir))])
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [chosen, ref])

  // Con el dedo no hay cursor que mover: el elegido es el que queda a la izquierda al deslizar la fila.
  const onScroll = () => {
    const ul = ref.current
    if (!ul || !touch.current) return
    const items = shown(ul).filter((el) => el.dataset.id)
    const left = ul.getBoundingClientRect().left + (parseFloat(getComputedStyle(ul).scrollPaddingLeft) || 0)
    const id = items.find((el) => el.getBoundingClientRect().right > left + el.offsetWidth * 0.5)?.dataset.id
    if (id && id !== chosen) choose(id)
  }

  return (
    <ul
      className="fila"
      ref={ref}
      onScroll={onScroll}
      onTouchStart={() => (touch.current = true)}
      onWheel={() => (touch.current = false)}
      data-nav-wall="x"
      data-nav-entry
      aria-label="Actualizados hace poco"
    >
      {games.map((g, i) => (
        <li key={g.id} style={{ '--i': Math.min(i, 7) } as React.CSSProperties} className={g.only && (g.only === 'pc' ? 'no-android' : 'so--android')}>
          <a
            className={g.id === chosen ? 'ficha is-on' : 'ficha'}
            href={link.game(g.id)}
            data-id={g.id}
            data-nav-active={g.id === chosen ? '' : undefined}
            onPointerEnter={(e) => e.pointerType === 'mouse' && choose(g.id)}
            onFocus={() => {
              touch.current = false
              choose(g.id)
            }}
          >
            <span className="ficha__name">{g.name}</span>
            <Cover game={g} sizes="(max-width: 720px) 170px, 231px" first={i < 6 && g.only !== 'android'} />
          </a>
        </li>
      ))}
      <li style={{ '--i': 7 } as React.CSSProperties}>
        <a className="ficha ficha--todos" href={link.games}>
          <LayoutGrid size={34} strokeWidth={1.8} aria-hidden />
          Ver los {total}
        </a>
      </li>
    </ul>
  )
}

/** Las carátulas de la fila que se ven en este sistema. */
const shown = (ul: HTMLElement | null): HTMLElement[] => [...(ul?.querySelectorAll<HTMLElement>('.ficha') ?? [])].filter((el) => el.offsetParent)

/** Abajo, como en big picture, lo que hace cada botón: los de tu mando si hay uno o las teclas. */
function Legend() {
  const pad = usePadFamily()
  return (
    <div className="leyenda">
      <a className="leyenda__mas" href="#dentro">
        <ArrowDown size={17} strokeWidth={2.4} aria-hidden />
        Así es por dentro
      </a>
      <ul aria-hidden>
        {pad ? (
          <>
            <li>
              <PadButtonIcon b="dpad" family={pad} /> Elegir
            </li>
            <li>
              <PadButtonIcon b="a" family={pad} /> Ficha
            </li>
            <li>
              <PadButtonIcon b="y" family={pad} /> Buscar
            </li>
            <li>
              <PadButtonIcon b="lb" family={pad} />
              <PadButtonIcon b="rb" family={pad} /> Secciones
            </li>
          </>
        ) : (
          <>
            <li>
              <kbd>←</kbd>
              <kbd>→</kbd> Elegir
            </li>
            <li>
              <kbd>Intro</kbd> Ficha
            </li>
          </>
        )}
      </ul>
    </div>
  )
}

function Consoles({ consoles, total }: { consoles: ConsoleTile[]; total: number }) {
  return (
    <section className="consolas wrap" aria-labelledby="consolas">
      <header className="cab">
        <h2 id="consolas">Elige tu consola</h2>
        <a className="mas" href={link.games}>
          Ver los {total} juegos <ArrowRight size={17} strokeWidth={2.4} aria-hidden />
        </a>
      </header>
      <ul className="consolas__lista">
        {consoles.map((c) => {
          const info = consoleInfo(c.id)
          return (
            <li key={c.id}>
              <a className="consola" href={link.console(c.id)} style={{ '--c': info.color } as React.CSSProperties}>
                <ConsoleIcon id={c.id} size={36} />
                <b title={info.name}>{info.short}</b>
                <span>{count(c.count, 'juego', 'juegos')}</span>
                <span className="consola__caras" aria-hidden>
                  {c.games.map((g) => (
                    <Cover key={g.name} game={g} sizes="92px" />
                  ))}
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
