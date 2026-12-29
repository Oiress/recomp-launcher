import { Compass, Download, Gamepad2, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { link, REPO } from '../lib/links'
import type { Section } from '../view'
import { GithubIcon } from './Icons'

const SECTIONS: { id: Section; name: string; icon: LucideIcon; href: string }[] = [
  { id: 'home', name: 'Launcher', icon: Gamepad2, href: link.home },
  { id: 'games', name: 'Juegos', icon: Compass, href: link.games },
  { id: 'install', name: 'Instalar', icon: Download, href: link.install }
]

function Sections({ on, className }: { on?: Section; className: string }) {
  return (
    <nav className={className} aria-label="Secciones">
      {SECTIONS.map(({ id, name, icon: Icon, href }) => (
        <a key={id} className="sec" href={href} aria-current={on === id ? 'page' : undefined}>
          <Icon size={17} strokeWidth={2.2} aria-hidden />
          <span>{name}</span>
        </a>
      ))}
    </nav>
  )
}

export function Shell({ on, version, children }: { on?: Section; version: string; children: ReactNode }) {
  return (
    <>
      <a className="saltar" href="#contenido">
        Ir al contenido
      </a>
      <header className="top">
        <a className="marca" href={link.home} aria-label="Recomp Launcher: portada">
          <span className="marca__name">
            <b>Recomp</b> Launcher
          </span>
          <small>v{version}</small>
        </a>
        <Sections on={on} className="top__secs" />
        <a className="btn btn--glass btn--small top__git" href={REPO}>
          <GithubIcon />
          GitHub
        </a>
      </header>
      <main id="contenido" data-nav-main>
        {children}
      </main>
      <Foot />
      <Sections on={on} className="abajo" />
    </>
  )
}

function Foot() {
  return (
    <footer className="pie">
      <div className="pie__in">
        <p>
          Aquí no hay juegos para descargar. Cada recompilación necesita tu propia copia, y es de quienes la hacen: su licencia está en su
          repositorio.
        </p>
        <p>
          Recomp Launcher es un proyecto personal, sin relación con Nintendo, Sony, Microsoft ni Sega. Tampoco con{' '}
          <a href="https://recomplauncher.com">RecompLauncher</a>, de cuyo catálogo público salen las carátulas y los fondos.
        </p>
        <nav aria-label="El proyecto">
          <a href={REPO}>Código</a>
          <a href={`${REPO}/releases`}>Versiones</a>
          <a href={`${REPO}/issues`}>Avisar de un fallo</a>
        </nav>
      </div>
    </footer>
  )
}
