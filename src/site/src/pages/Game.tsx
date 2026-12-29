import { ArrowRight, Download as DownloadIcon, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { projectOf } from '@renderer/bigpicture/catalogList'
import { ConsoleIcon } from '@renderer/components/ConsoleIcon'
import { consoleInfo } from '@shared/consoles'
import { repoLabel, repoUrl } from '@shared/forge'
import { AntivirusDialog, AntivirusNotice, useAsk } from '../components/Antivirus'
import { Card } from '../components/Card'
import { Get } from '../components/Get'
import { SystemIcon } from '../components/Icons'
import { Pic } from '../components/Pic'
import type { Download, SiteGame, SiteLink } from '../data/types'
import { link } from '../lib/links'
import { useDownloads } from '../lib/live'
import { SYSTEM } from '../lib/system'
import { day, size } from '../lib/text'
import type { View } from '../view'

type Props = Extract<View, { page: 'game' }>

export function Game({ game, art, more, sameConsole, generatedAt }: Props) {
  const { downloads, proton } = useDownloads(game, generatedAt)
  const { ask, open, close } = useAsk()
  const c = consoleInfo(game.console)
  const flagOf = (d: Download) => (d.platform === 'android' ? game.android?.antivirus : game.pc?.antivirus)
  // La del PC y la de Android pueden ser del mismo repositorio: un solo aviso.
  const flags = [...new Map([game.pc?.antivirus, game.android?.antivirus].flatMap((f) => (f ? [[f.repo.toLowerCase(), f] as const] : []))).values()]
  const get = (e: React.MouseEvent, d: Download) => {
    const flag = flagOf(d)
    if (!flag) return
    e.preventDefault()
    open({ download: d, flag })
  }
  const hrefOf = (d: Download) => (flagOf(d) ? '#antivirus' : d.url)

  return (
    <article className="juego">
      {art.hero ? (
        <div className="fondo fondo--juego" aria-hidden>
          <Pic img={art.hero} sizes="100vw" first className="is-ready" />
        </div>
      ) : (
        art.cover && (
          <div className="fondo fondo--juego fondo--cara" aria-hidden>
            <Pic img={art.cover} sizes="100vw" first className="is-ready" />
          </div>
        )
      )}
      <div className="wrap">
        <header className="juego__cab">
          {art.logo ? (
            <h1 className="juego__logo">
              <Pic img={art.logo} alt={game.name} sizes="(max-width: 520px) 80vw, 440px" first />
            </h1>
          ) : (
            <h1 className="juego__title">{game.name}</h1>
          )}
          <p className="juego__from">
            <a className="juego__consola" href={link.console(game.console)}>
              <ConsoleIcon id={game.console} size={24} />
              {c.name}
            </a>
            {projectOf(game) && <span>{game.project}</span>}
          </p>
        </header>

        <Bar game={game} downloads={downloads} proton={proton} hrefOf={hrefOf} onGet={get} />
        {flags.length > 0 && (
          <div className="avisos" id="antivirus">
            {flags.map((f) => (
              <AntivirusNotice key={f.repo} flag={f} />
            ))}
            {/* Sin JavaScript no hay pregunta: tras leer el aviso, los ficheros están aquí. */}
            <noscript>
              <p>
                {downloads.filter(flagOf).map((d) => (
                  <a key={d.platform} href={d.url}>
                    Descargar igualmente para {SYSTEM[d.platform]}
                  </a>
                ))}
              </p>
            </noscript>
          </div>
        )}

        <div className="juego__cols">
          <div className="juego__main">
            {game.description && <p className="juego__lead">{game.description}</p>}
            <Needs game={game} />
            <Files game={game} downloads={downloads} proton={proton} hrefOf={hrefOf} onGet={get} />
            {game.android && <OnAndroid game={game} />}
          </div>
          <aside className="juego__lado">
            <WithLauncher game={game} />
            <Links game={game} />
          </aside>
        </div>

        {more.length > 0 && (
          <section className="otros" aria-labelledby="otros">
            <header className="cab">
              <h2 id="otros">Más de {c.name}</h2>
              {sameConsole > more.length + 1 && (
                <a className="mas" href={link.console(game.console)}>
                  Ver los {sameConsole} <ArrowRight size={17} strokeWidth={2.4} aria-hidden />
                </a>
              )}
            </header>
            <ul className="rejilla rejilla--fila">
              {more.map((g) => (
                <li key={g.id}>
                  <Card game={g} sizes="(max-width: 560px) 42vw, 180px" />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <AntivirusDialog ask={ask} onClose={close} />
    </article>
  )
}

interface FilesProps {
  game: SiteGame
  downloads: Download[]
  proton?: boolean
  hrefOf: (d: Download) => string
  onGet: (e: React.MouseEvent, d: Download) => void
}

/** La barra de jugar del launcher, aquí para descargar: el botón de tu sistema y, a su lado, los datos de ese fichero. */
function Bar({ game, downloads, hrefOf, onGet }: FilesProps) {
  const repo = game.pc?.source ?? game.android!.source
  if (!downloads.length)
    return (
      <div className="barra">
        <a className="btn btn--primary" href={`${repoUrl(repo)}/releases`}>
          Ver sus descargas <ExternalLink size={18} aria-hidden />
        </a>
        <p className="barra__nota">Se descarga desde {repoLabel(repo)}.</p>
      </div>
    )
  return (
    <div className="barra">
      <Get downloads={downloads} hrefOf={hrefOf} onGet={onGet} />
      <div className="barra__datos">
        {downloads.map((d) => (
          <dl key={d.platform} className={`hechos hechos--${d.platform}`}>
            <div>
              <dt>Versión</dt>
              <dd title={d.tag}>{d.tag.replace(/^v(?=\d)/i, '')}</dd>
            </div>
            <div>
              <dt>Publicada</dt>
              <dd>{day(d.date)}</dd>
            </div>
            <div>
              <dt>Tamaño</dt>
              <dd>{size(d.size)}</dd>
            </div>
          </dl>
        ))}
      </div>
    </div>
  )
}

/** Qué copia del juego hace falta. El port de Android puede pedir otra cosa. */
function Needs({ game }: { game: SiteGame }) {
  const pc = game.pc?.requires
  const phone = game.android?.requires
  return (
    <section>
      <h2>Qué pones tú</h2>
      {pc && phone && pc !== phone ? (
        <>
          <p>
            <b className="etq">PC</b> {pc}
          </p>
          <p>
            <b className="etq">Android</b> {phone}
          </p>
        </>
      ) : (
        <p>{pc ?? phone}</p>
      )}
    </section>
  )
}

function Files({ game, downloads, proton, hrefOf, onGet }: FilesProps) {
  if (!downloads.length) return null
  const hashes = downloads.filter((d) => d.sha256)
  return (
    <section>
      <h2>Descargas</h2>
      <ul className="ficheros">
        {downloads.map((d) => (
          <li key={d.platform}>
            <a className="fichero" href={hrefOf(d)} onClick={(e) => onGet(e, d)}>
              <SystemIcon id={d.platform} size={24} />
              <span className="fichero__que">
                <b>
                  {SYSTEM[d.platform]}
                  {d.platform === 'android' && game.android?.min && <small>{game.android.min} o más nuevo</small>}
                </b>
                <code>{d.file}</code>
              </span>
              <span className="fichero__dato">
                {size(d.size)}
                <small>
                  {d.tag} · {day(d.date)}
                </small>
              </span>
              <DownloadIcon size={20} strokeWidth={2.2} aria-hidden />
            </a>
          </li>
        ))}
        {proton && (
          <li className="fichero fichero--nota">
            <SystemIcon id="linux" size={24} />
            <span className="fichero__que">
              <b>Linux y Steam Deck</b>
              <span>No tiene versión propia. El launcher instala la de Windows y la abre con Proton.</span>
            </span>
          </li>
        )}
      </ul>
      {game.pc?.linuxNote && (
        <p className="nota">
          <b className="etq">Linux</b> {game.pc.linuxNote}
        </p>
      )}
      {hashes.length > 0 && (
        <details className="sha">
          <summary>SHA-256 de cada fichero</summary>
          {hashes.map((d) => (
            <p key={d.platform}>
              {d.file}
              <code>{d.sha256}</code>
            </p>
          ))}
        </details>
      )}
    </section>
  )
}

function OnAndroid({ game }: { game: SiteGame }) {
  const a = game.android!
  const facts: [string, string | undefined][] = [
    ['Mando', a.controls],
    ['Mods', a.mods],
    ['Logros', a.achievements],
    ['Partida compartida con el PC', a.crossSave],
    ['Conviene saber', a.notes]
  ]
  return (
    <section>
      <h2>
        En Android{a.project && <small>{a.project}</small>}
      </h2>
      {a.setup.length > 0 && (
        <ol className="pasos">
          {a.setup.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
      <dl className="cosas">
        {facts.map(
          ([name, text]) =>
            text && (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            )
        )}
      </dl>
    </section>
  )
}

/** Lo que hace el launcher por ti con este juego. */
function WithLauncher({ game }: { game: SiteGame }) {
  return (
    <section className="conlauncher">
      <h2>Con el launcher es más fácil</h2>
      <p>
        {game.pc
          ? 'Lo descarga, lo prepara con tu copia, guarda tus partidas y lo actualiza. Búscalo en Descubrir.'
          : 'La app para Android lo instala, comprueba el fichero y avisa de cada versión nueva. Búscalo en Descubrir.'}
      </p>
      <a className="btn btn--glass" href={game.pc ? link.install : link.steps('android')}>
        Instalar el launcher
      </a>
    </section>
  )
}

function Links({ game }: { game: SiteGame }) {
  const [all, setAll] = useState(false)
  const repos = [game.pc?.source, game.android?.source].flatMap((s) => (s ? [{ label: repoLabel(s), url: repoUrl(s) }] : []))
  // El repositorio va siempre el primero; si el catálogo ya lo trae con otro nombre, no se repite.
  const seen = new Set<string>()
  const links = [...repos, ...(game.pc?.links ?? []), ...(game.android?.links ?? [])].filter((l: SiteLink) => {
    const key = l.url.replace(/\/+$/, '').toLowerCase()
    return !seen.has(key) && !!seen.add(key)
  })
  const shown = all ? links : links.slice(0, 7)
  return (
    <section className="enlaces">
      <h2>Enlaces</h2>
      <ul>
        {shown.map((l) => (
          <li key={l.url}>
            <a href={l.url}>
              {l.label}
              <ExternalLink size={14} aria-hidden />
            </a>
          </li>
        ))}
      </ul>
      {links.length > shown.length && (
        <button type="button" className="mas" onClick={() => setAll(true)}>
          Ver los {links.length}
        </button>
      )}
    </section>
  )
}
