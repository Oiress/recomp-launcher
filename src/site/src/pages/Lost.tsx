import { link } from '../lib/links'

export function Lost() {
  return (
    <div className="perdida wrap">
      <h1>Esta página no existe</h1>
      <p>Puede que el juego haya cambiado de dirección o que ya no esté en el catálogo.</p>
      <div className="gets">
        <a className="btn btn--primary" href={link.games}>
          Ver los juegos
        </a>
        <a className="btn btn--glass" href={link.home}>
          Ir a la portada
        </a>
      </div>
    </div>
  )
}
