import { ShieldAlert } from 'lucide-react'
import { ConsoleIcon } from '@renderer/components/ConsoleIcon'
import { projectOf } from '@renderer/bigpicture/catalogList'
import { consoleInfo } from '@shared/consoles'
import { PLATFORMS, type GameCard } from '../data/types'
import { link } from '../lib/links'
import { SYSTEM } from '../lib/system'
import { SystemIcon } from './Icons'
import { Pic } from './Pic'

/** La carátula de un juego, con el dibujo de su consola. Sin imagen, su nombre sobre el color de la consola. */
export function Cover({ game, sizes, first }: { game: Pick<GameCard, 'name' | 'console' | 'cover'>; sizes: string; first?: boolean }) {
  const c = consoleInfo(game.console)
  if (game.cover) return <Pic className="cara" img={game.cover} sizes={sizes} first={first} />
  return (
    <span className="cara cara--sin" style={{ '--c': c.color } as React.CSSProperties} aria-hidden>
      {game.name}
    </span>
  )
}

/** Un juego de la cuadrícula. */
export function Card({ game, sizes, first }: { game: GameCard; sizes: string; first?: boolean }) {
  return (
    <a className="carta" href={link.game(game.id)}>
      <span className="carta__cara">
        <Cover game={game} sizes={sizes} first={first} />
        <span className="sello">
          <ConsoleIcon id={game.console} size={22} title={consoleInfo(game.console).name} />
        </span>
        {game.antivirus && (
          <span className="marca-av" title="Tiene un aviso de antivirus">
            <ShieldAlert size={16} strokeWidth={2.4} aria-label="Tiene un aviso de antivirus" />
          </span>
        )}
      </span>
      <span className="carta__name">{game.name}</span>
      <span className="carta__pie">
        <span className="carta__project">{projectOf(game) ?? consoleInfo(game.console).name}</span>
        <span className="carta__so">
          {PLATFORMS.filter((p) => game.platforms.includes(p)).map((p) => (
            <SystemIcon key={p} id={p} size={15} title={SYSTEM[p]} />
          ))}
        </span>
      </span>
    </a>
  )
}
