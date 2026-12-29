import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Img } from '../data/types'
import { useLayers } from '../lib/layers'
import { link } from '../lib/links'
import { Pic } from './Pic'

interface Shot {
  id: string
  name: string
  title: string
  text: string
  alt: string
}

const SHOTS: Shot[] = [
  {
    id: 'biblioteca',
    name: 'Biblioteca',
    title: 'Todos tus juegos, en un sitio',
    text: 'Cada uno con sus horas, sus partidas, sus logros y sus mods. Un solo botón lo instala, lo prepara y lo abre.',
    alt: 'La biblioteca del launcher: a la izquierda, la lista de juegos; a la derecha, la ficha de Pokémon Pokopia con el botón Jugar.'
  },
  {
    id: 'descubrir',
    name: 'Descubrir',
    title: 'Más de tres mil proyectos, por consola',
    text: 'Busca el tuyo, mira qué necesita e instálalo. Si no está, pega el enlace de su repositorio.',
    alt: 'Descubrir, con los juegos de Nintendo 64 en una cuadrícula de carátulas.'
  },
  {
    id: 'preparar',
    name: 'Preparar',
    title: 'Se compila con tu copia, sin consola',
    text: 'Eliges tu juego una vez. El launcher hace el resto, te dice cuánto falta y lo repite solo en cada actualización.',
    alt: 'La ventana de preparar un juego, con la barra al 72 % y los pasos ya hechos.'
  },
  {
    id: 'partidas',
    name: 'Partidas',
    title: 'Tus partidas, a salvo',
    text: 'Guarda una copia cada vez que cierras el juego, en tu PC y en un repositorio privado tuyo de GitHub.',
    alt: 'Las copias de las partidas de un juego, en el PC y en GitHub, con su botón de restaurar.'
  },
  {
    id: 'completados',
    name: 'Completados',
    title: 'Los que ya te has pasado',
    text: 'Una vitrina con el día en que terminaste cada uno, las horas que te llevó y los logros que tenías.',
    alt: 'La vitrina de juegos completados, por años.'
  },
  {
    id: 'big-picture',
    name: 'Big Picture',
    title: 'Para la tele y el mando',
    text: 'Conecta un mando y se convierte en el menú de una consola, con tus juegos en fila y a pantalla completa.',
    alt: 'Big Picture: una fila de carátulas con Super Mario Odyssey elegido y su imagen de fondo.'
  },
  {
    id: 'android',
    name: 'Android',
    title: 'También en el móvil y en tu consola portátil',
    text: 'Una app aparte para los juegos que van en el propio Android. En los que comparten la partida, sigues donde la dejaste en el PC.',
    alt: 'La app para Android en un móvil y, con mando, en una consola portátil.'
  }
]

/** Una captura, tal cual o dentro del aparato en que se ve. */
function Picture({ shot, shots, sizes, onLoad }: { shot: Shot; shots: Record<string, Img>; sizes: string; onLoad?: () => void }) {
  if (shot.id !== 'android') return <Pic img={shots[shot.id]} alt={shot.alt} sizes={sizes} onLoad={onLoad} />
  return (
    <span className="aparatos">
      <span className="portatil">
        <Pic img={shots['android-mando']} alt={shot.alt} sizes={sizes} onLoad={onLoad} />
      </span>
      <span className="movil">
        <Pic img={shots.android} sizes="(max-width: 700px) 30vw, 330px" />
      </span>
    </span>
  )
}

const thumbOf = (shot: Shot, shots: Record<string, Img>): Img => shots[shot.id === 'android' ? 'android-mando' : shot.id]

/** Su luz: ella misma, diminuta y ya desenfocada (scripts/site-art.mjs). */
const lightOf = (img: Img): string => link.file(`${img.src}-luz.webp`)

/** Las capturas del launcher: la elegida, en grande y con su luz alrededor; al lado (en el móvil, debajo), las demás. */
export function Viewer({ shots }: { shots: Record<string, Img> }) {
  // En un móvil, primero la app que va en él.
  const [phone, setPhone] = useState(false)
  useEffect(() => setPhone(document.documentElement.dataset.so === 'android'), [])
  const list = SHOTS.filter((s) => shots[s.id]).sort((a, b) => (phone ? Number(b.id === 'android') - Number(a.id === 'android') : 0))
  const [at, setAt] = useState(0)
  const [big, setBig] = useState(false)
  const shot = list[at]
  const tabs = useRef<HTMLDivElement>(null)
  const { layers, loaded } = useLayers(shot.id, 0)

  const go = (i: number, focus: boolean) => {
    const n = (i + list.length) % list.length
    setAt(n)
    const tab = tabs.current?.children[n] as HTMLElement | undefined
    // Solo se desplaza la tira, no la página (en el móvil: en el escritorio cabe entera, de pie).
    if (tab && tabs.current) tabs.current.scrollTo({ left: tab.offsetLeft - (tabs.current.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' })
    if (focus) tab?.focus({ preventScroll: true })
  }
  const keys = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: list.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    go(to, true)
  }

  return (
    <section className="visor" id="dentro" aria-labelledby="visor-title">
      <div className="wrap">
        <header className="visor__cab" aria-live="polite">
          <h2 id="visor-title">{shot.title}</h2>
          <p>{shot.text}</p>
        </header>
        <div className="visor__cuerpo">
          <div className="visor__in">
            <div className="visor__marco" id="visor-panel" role="tabpanel" aria-labelledby={`visor-${shot.id}`}>
              <div className="visor__luz" aria-hidden>
                {layers.map((l) => (
                  <img key={l.key} src={lightOf(thumbOf(list.find((s) => s.id === l.id)!, shots))} alt="" className={l.ready ? 'is-ready' : undefined} loading="lazy" />
                ))}
              </div>
              {/* Un solo botón, y las capturas cambian dentro: así el foco no se va con la que se quita. */}
              <button type="button" className="ampliar" onClick={() => setBig(true)} aria-label={`Ampliar: ${shot.name}`}>
                {layers.map((l) => (
                  <span key={l.key} className={l.ready ? 'toma is-ready' : 'toma'}>
                    <Picture shot={list.find((s) => s.id === l.id)!} shots={shots} sizes="(max-width: 1260px) 94vw, 1180px" onLoad={() => loaded(l.key)} />
                  </span>
                ))}
              </button>
            </div>
            <div className="tira" role="tablist" aria-label="Capturas del launcher" ref={tabs} onKeyDown={keys} data-nav-entry>
              {list.map((s, i) => (
                <button
                  key={s.id}
                  id={`visor-${s.id}`}
                  type="button"
                  role="tab"
                  className="tira__item"
                  aria-selected={i === at}
                  aria-controls="visor-panel"
                  tabIndex={i === at ? 0 : -1}
                  data-nav-active={i === at ? '' : undefined}
                  onClick={() => go(i, false)}
                  title={s.name}
                >
                  <Pic img={thumbOf(s, shots)} sizes="150px" />
                  <span>{s.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Lightbox open={big} onClose={() => setBig(false)} shot={shot} shots={shots} go={(d) => go(at + d, false)} />
    </section>
  )
}

/** La captura a pantalla completa. */
function Lightbox({ open, onClose, shot, shots, go }: { open: boolean; onClose: () => void; shot: Shot; shots: Record<string, Img>; go: (d: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!open || !el || el.open) return
    el.showModal()
    el.querySelector<HTMLElement>('[data-autofocus]')?.focus()
  }, [open])
  return (
    <dialog
      className="ampliada"
      ref={ref}
      onClose={onClose}
      aria-label={shot.name}
      data-layer={open ? '' : undefined}
      onClick={(e) => (e.target as HTMLElement).closest('button, img') === null && ref.current?.close()}
      onKeyDown={(e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
        if (d) go(d)
      }}
    >
      {open && (
        <>
          <div className="ampliada__in" key={shot.id}>
            <Picture shot={shot} shots={shots} sizes="100vw" />
          </div>
          <button type="button" className="redondo ampliada__prev" onClick={() => go(-1)} aria-label="Anterior">
            <ChevronLeft size={24} />
          </button>
          <button type="button" className="redondo ampliada__next" onClick={() => go(1)} aria-label="Siguiente">
            <ChevronRight size={24} />
          </button>
          <button type="button" className="redondo ampliada__x" onClick={() => ref.current?.close()} aria-label="Cerrar" data-autofocus>
            <X size={22} />
          </button>
        </>
      )}
    </dialog>
  )
}
