import { useEffect, useState, type ReactNode } from 'react'
import { GetLauncher, LauncherFacts } from '../components/Get'
import { SystemIcon } from '../components/Icons'
import type { Download, LauncherInfo, Platform } from '../data/types'
import { link, REPO } from '../lib/links'
import { SYSTEM } from '../lib/system'
import { day } from '../lib/text'

export function Install({ launcher }: { launcher: LauncherInfo }) {
  const [started, setStarted] = useState<Download>()

  // Se llega aquí al pulsar «Descargar» en otra página: la descarga empieza ahora, con los pasos ya a la vista. Se quita
  // de la dirección antes de nada, para que al recargar no empiece otra vez.
  useEffect(() => {
    const so = new URLSearchParams(location.search).get('descarga')
    const d = launcher.downloads.find((x) => x.platform === so)
    if (!d) return
    history.replaceState(history.state, '', `${location.pathname}#${d.platform}`)
    setStarted(d)
    document.getElementById(d.platform)?.scrollIntoView({ block: 'start' })
    location.assign(d.url)
  }, [launcher])

  const file = (so: Platform) => launcher.downloads.find((d) => d.platform === so)
  const hashes = launcher.downloads.filter((d) => d.sha256)
  return (
    <div className="instalar wrap">
      <header className="instalar__cab">
        <h1>Instalar el launcher</h1>
        <div className="barra">
          <GetLauncher launcher={launcher} here />
          <LauncherFacts launcher={launcher} />
        </div>
        {started && (
          <p className="empezada" role="status">
            La descarga de <code>{started.file}</code> ha empezado. Si no, <a href={started.url}>descárgalo aquí</a>.
          </p>
        )}
      </header>

      <div className="guias">
        <Guide so="windows" file={file('windows')}>
          <li>
            <b>Descomprime el zip en una carpeta tuya</b>, por ejemplo <code>D:\Recomp Launcher</code>. En «Archivos de programa» no: para
            actualizarse tiene que poder escribir en su carpeta.
          </li>
          <li>
            <b>
              Abre <code>Recomp Launcher.exe</code>.
            </b>{' '}
            La primera vez, Windows avisa de que no lo conoce, porque no está firmado. Pulsa «Más información» y luego «Ejecutar de todas formas».
            <SmartScreen />
          </li>
          <li>
            <b>Entra en Descubrir y elige un juego.</b> Te dirá qué copia necesita.
          </li>
        </Guide>
        <Guide so="linux" file={file('linux')}>
          <li>
            <b>Dale permiso para ejecutarse.</b> En la Steam Deck, en modo escritorio: clic derecho en el fichero, «Propiedades», «Permisos», «Es
            ejecutable».
          </li>
          <li>
            <b>Ábrelo.</b> Si no arranca, le falta libfuse2. En Ubuntu 24.04 es este paquete:
            <pre>
              <code>sudo apt install libfuse2t64</code>
            </pre>
          </li>
          <li>
            <b>Ten un Proton instalado</b> (el de Steam o GE-Proton) para los juegos que solo salen para Windows. El launcher los abre con él.
          </li>
        </Guide>
        <Guide so="android" file={file('android')}>
          <li>
            <b>Descarga el APK desde el móvil y ábrelo.</b> Android te pedirá permiso para instalar apps desde el navegador.
          </li>
          <li>
            <b>Al instalar el primer juego, dale ese mismo permiso al launcher</b> («Instalar apps desconocidas»).
          </li>
          <li>
            <b>Con un mando conectado</b>, en una consola Android o en la tele, cambia solo a su interfaz para el mando.
          </li>
        </Guide>
      </div>

      <section className="despues">
        <h2>Y después</h2>
        <div className="despues__cols">
          <div>
            <h3>Se actualiza solo</h3>
            <p>
              Avisa cuando hay una versión nueva y la instala al reiniciar. Tus juegos, partidas y ajustes no se tocan.{' '}
              <a href={launcher.page}>Novedades de la {launcher.version}</a>, del {day(launcher.date)}.
            </p>
          </div>
          <div>
            <h3>Los juegos los pones tú</h3>
            <p>
              El launcher no descarga juegos, actualizaciones ni claves. Descarga la recompilación, y tú le dices dónde está tu copia. En{' '}
              <a href={link.games}>cada juego</a> pone cuál vale.
            </p>
          </div>
          <div>
            <h3>Comprueba el fichero</h3>
            <details className="sha">
              <summary>SHA-256 de cada descarga</summary>
              {hashes.map((d) => (
                <p key={d.platform}>
                  {d.file}
                  <code>{d.sha256}</code>
                </p>
              ))}
            </details>
            <p>
              También puedes compilarlo tú: el <a href={REPO}>código</a> es público.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

function Guide({ so, file, children }: { so: Platform; file?: Download; children: ReactNode }) {
  return (
    <section className={`guia guia--${so}`} id={so} aria-labelledby={`${so}-title`}>
      <header>
        <SystemIcon id={so} size={34} />
        <h2 id={`${so}-title`}>{SYSTEM[so]}</h2>
        {file && <a href={file.url}>{file.file}</a>}
      </header>
      <ol className="pasos">{children}</ol>
    </section>
  )
}

/** El aviso de Windows, dibujado: qué hay que pulsar en él. */
function SmartScreen() {
  return (
    <figure className="smart" aria-label="El aviso de Windows: «Más información» está debajo del texto.">
      <div aria-hidden>
        <p className="smart__title">Windows protegió su PC</p>
        <p>Microsoft Defender SmartScreen evitó el inicio de una aplicación no reconocida.</p>
        <p className="smart__more">Más información</p>
      </div>
    </figure>
  )
}

