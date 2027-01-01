# Recomp Launcher

Launcher personal para **recompilaciones de juegos de consola a PC** (recomps). Descarga cada recomp desde las releases de GitHub (o de un servidor Gitea o Forgejo, como Codeberg), la prepara con tu propia copia del juego y guarda tus partidas: en tu PC y, si quieres, en un repositorio **privado** de tu GitHub.

> Este launcher **nunca descarga juegos**. Cada recomp necesita tu propia copia (dump) del juego original.

**[oiress.github.io/recomp-launcher](https://oiress.github.io/recomp-launcher/)**: cómo es por dentro, los juegos del catálogo con su descarga, y cómo instalarlo en Windows, Linux y Android.

## Qué hace

- **Biblioteca**: a la izquierda, tus juegos, todos o solo los instalados, con su carátula, su consola y lo que tienen pendiente. A la derecha, el que elijas: su portada, el botón de jugar, el aviso de antivirus si lo tiene y sus secciones (partidas, logros, mods, versiones, ajustes y gestionar). Los colores cambian con cada juego.
  - Con el teclado: `↑` `↓` para elegir juego, `Enter` para jugar, `→` para ir a sus botones, `Ctrl+F` para buscar y `Esc` para volver.
  - Con el mando: la cruceta para moverte, A para jugar, Y para ir a las secciones de la ficha y B para volver. LB y RB cambian de vista o, dentro de la ficha, de sección.
- **Big Picture**, para jugar en la tele con el mando, con el aspecto del menú HOME de la Switch y su tema negro. Todo el launcher se usa sin ratón, y abajo una leyenda dice qué hace cada botón, con los de tu mando o con las teclas. Ver [Big Picture](#big-picture).
- **Juegos completados**: marca los que terminas, con el día (luego lo puedes cambiar). La biblioteca tiene una sección «Completados», una vitrina por años con lo que te llevó cada uno, su consola y si sacaste todos los logros. Viajan con tu biblioteca a la nube, y se quedan aunque quites el juego.
- **Instala y actualiza desde GitHub, Gitea o Forgejo**: elige el fichero de Windows de la última release, comprueba su SHA-256 y copia tus partidas antes de actualizar. El SHA-256 es el que publica GitHub o el de la lista de sumas de la release; si el proyecto firma esa lista, como Longshot, también comprueba la firma, y sin ella no instala nada.
- **Avisos de antivirus**: si algún antivirus ha marcado una recomp, el launcher lo dice en tu biblioteca, en su ficha, en Descubrir y antes de instalarla, con el motivo y el enlace a la prueba. Es un aviso, no un bloqueo: decides tú. La lista y sus pruebas están en [catalog/antivirus.md](catalog/antivirus.md).
- **Tu copia del juego se elige una vez**: al actualizar, la recomp se vuelve a preparar sola con la copia que elegiste la otra vez. Solo te la pide de nuevo si ya no está donde estaba.
- **Entiende `recomplauncher.json`**, el formato abierto de RecompLauncher: preparación con tu dump, qué programa abrir, dónde se guardan las partidas, carpetas útiles y ajustes del juego (se editan desde el panel del juego).
- **Versiones**: lista todas las releases de la recomp con sus novedades y deja instalar cualquiera, más nueva o anterior (copia tus partidas antes).
- **Mods** (recomps con [Modtopia](https://github.com/Dittobyte/modtopia), como Pokopia): encender y apagar, orden de carga, ajustes de cada mod (generales o de tu perfil), permitir el código de un mod, quitar, y un catálogo para instalar y actualizar comprobando el SHA-256 de cada paquete. El código de un mod nunca se permite solo: lo decides tú.
- **Logros** en casi todos los juegos del catálogo: los que llevas, cuándo los conseguiste y lo que te falta para los demás.
  - Si el juego trae los suyos, como Tears of the Kingdom, Twilight Princess o los Sonic, el launcher lee el fichero donde los guarda. En Pokopia, los del mod Community Achievements, también con cuánta gente tiene cada uno.
  - Si no los trae, como Ocarina of Time, Super Mario 64 o Animal Crossing, los pone el launcher, en español, con lo que lee en tu partida.
  - Los que consigues quedan guardados en tu PC y en tu nube, aunque borres la partida o desinstales el juego.
- **Trofeos** (en Astro Bot): la lista de tu copia del juego, con el grado de cada uno, y los que llevas conseguidos.
- **«Ya lo tengo»**: incorpora una carpeta que ya tenías sin moverla ni borrar nada.
- **Copias de partidas** al cerrar el juego, antes de actualizar y antes de restaurar. Restaurar siempre guarda antes tu estado actual.
- **Nube privada**: crea el repositorio privado `recomp-launcher-data` en tu cuenta. Cada copia se sube como adjunto de una release `saves-<juego>` (no infla el historial de git), tu biblioteca va en `data/library.json` y tus logros, en `data/achievements.json`. Antes de jugar te avisa si hay una partida más reciente de otro PC. Si la partida es de otra versión del juego, te lo dice antes de restaurarla.
- **Partida compartida con la app para Android** en los juegos que están en los dos: la misma nube vale para el PC y el móvil (ver [App para Android](#app-para-android)).
- **Descubrir**: el catálogo público de RecompLauncher y los juegos revisados que no están en él, en una cuadrícula de carátulas con el icono de su consola. Una barra con todas las consolas los filtra, y se ordenan por descargas, por novedad o de la A a la Z. El buscador también admite el enlace de cualquier repositorio que encuentres: de GitHub, o de un servidor Gitea o Forgejo (Codeberg, git.magicbean.dev…). A esos servidores no se les manda tu cuenta de GitHub.
- **Jugar en Android**, por tu red local y sin pasar por internet: en el PC, [Sunshine]; en el móvil, la tableta o la tele, [Moonlight]. El launcher deja Sunshine listo, pone tus juegos en Moonlight con su portada y empareja el Android con un PIN. Al abrir una sesión, el launcher entra en Big Picture.
- **Se actualiza solo**: al abrir, y luego cada 6 horas, mira si hay una versión nueva del launcher. Si la hay, avisa arriba con sus novedades. La descarga, la comprueba con su SHA-256 y la instala al reiniciar.

## Descargar

Desde [su página](https://oiress.github.io/recomp-launcher/instalar/), con los pasos para Windows, Linux y Android, o a mano:

1. Descarga `RecompLauncher-<versión>-win-x64.zip` de la [última versión](https://github.com/Oiress/recomp-launcher/releases/latest).
2. Descomprímelo en una carpeta tuya, por ejemplo `D:\Recomp Launcher`. Evita `Archivos de programa`: para actualizarse, el launcher tiene que poder escribir en su carpeta.
3. Abre `Recomp Launcher.exe`.

Funciona en Windows 10 y 11 de 64 bits. El ejecutable no está firmado, así que la primera vez Windows puede avisar con «Windows protegió su PC»: pulsa **Más información → Ejecutar de todas formas**.

Las versiones siguientes llegan solas:

- Al abrir, el launcher avisa arriba si hay una nueva.
- Se instala al reiniciarlo, y tus juegos, partidas y ajustes no se tocan.
- Puedes apagarlo en **Ajustes → Acerca de**.
- Lo nuevo de cada versión está en [CHANGELOG.md](CHANGELOG.md) y en las [releases](https://github.com/Oiress/recomp-launcher/releases).

### Tu cuenta de GitHub

Para la nube y para descargar sin límites hace falta tu cuenta de GitHub, de una de estas dos formas:

- **GitHub CLI** (recomendado): `gh auth login`. El launcher usa esa sesión.
- **Token personal** con permiso `repo`: pégalo en la sección Nube. Se guarda cifrado con el almacén seguro de Windows.

## Big Picture

Es el launcher entero a pantalla grande, para usarlo en la tele con el mando. Se parece al menú HOME de la Switch con su tema negro:

- arriba, igual en todas las pantallas, la barra de secciones en el centro: Biblioteca, Descubrir, Completados, Nube, Android, Ajustes y Salir. A su izquierda, tu cuenta de GitHub; a su derecha, la conexión y la hora y, si hay un juego abierto, una tarea en marcha o una versión nueva, un botón que lo dice;
- en el centro de la pantalla, la fila de tus juegos, con sus carátulas (las mismas que en el escritorio) y el nombre del elegido encima en cian. Los que no tienes instalados salen apagados, con una nube;
- abajo, tras una raya, el mando y qué hace cada botón.

Detrás, el fondo del juego en el que estás: cambia al moverte por la fila, y también en su ficha y en Completados.

LB y RB pasan de una sección a otra desde cualquier pantalla, y subiendo con la cruceta se llega a la barra. B vuelve a la biblioteca.

- **Entrar.** Pulsa el botón Vista o Guía del mando, o ve a **Ajustes → Big picture**. Si el PC está conectado a la tele, activa «Abrir el launcher en big picture».
- **Salir.** Con el último botón de la barra, «Salir de big picture», o desde la guía, con «Volver al escritorio».

Tiene todo lo del escritorio: instalar, preparar, versiones, partidas, mods, logros, Descubrir, Nube, Android y Ajustes. Abajo, una leyenda dice qué hace cada botón donde estás. Usa los dibujos de tu mando (Xbox, PlayStation o Nintendo) o, si usas el teclado, sus teclas.

| Mando | Teclado | Qué hace |
| --- | --- | --- |
| Cruceta o stick izquierdo | Flechas | Moverse |
| Stick derecho | — | Desplazar los textos y las listas largas |
| Pulsar el stick derecho (RS) | V | En Descubrir, cambiar entre cuadrícula y lista |
| A | Intro o espacio | Aceptar |
| B | Retroceso | Atrás |
| X, Y | X, Y | Lo que diga la leyenda: la ficha, el filtro, buscar… |
| LB, RB | Q, E | Cambiar de sección o, en la ficha de un juego, de pestaña |
| LT, RT | Re Pág, Av Pág | En Descubrir, pasar de «Todos los juegos» a «Por consola»; en las demás pantallas, saltar una página en las listas largas |
| Menú | M | Opciones del juego elegido |
| Guía o Vista | Esc | La guía |

La guía tiene:

- lo que está abierto: el juego, con «Forzar cierre» por si se cuelga, y las descargas y preparaciones en curso;
- tus juegos recientes;
- la pantalla completa (también con F11);
- volver al escritorio;
- cerrar el launcher.

Para escribir sale un teclado en pantalla. Con el teclado del PC se escribe directamente: Intro acepta y Esc cancela. Para elegir una carpeta o un archivo, como tu copia del juego, sale un explorador que se maneja igual. Ese explorador solo lee nombres: no mueve ni sube nada.

Pulsar A sobre un juego que no tienes abre su ficha: nada se descarga por accidente.

**Descubrir.** Son dos secciones, y LT y RT pasan de una a otra:

- «Todos los juegos»: el catálogo entero, con los más descargados primero. Cada carátula lleva abajo a la izquierda el dibujo de su consola;
- «Por consola»: la lista de consolas. Al pulsar una salen sus juegos, y B vuelve a la lista.

Las dos se ven en cuadrícula o en lista, y se cambia pulsando el stick derecho. Y busca, también dentro de una consola, y X añade una recomp por el enlace de su repositorio.

**Completados.** El trofeo de la barra abre tus juegos terminados, por años. Arriba sale el elegido: cuándo lo terminaste, cuánto le echaste y sus logros. A abre su ficha y Menú deja cambiar el día o quitarlo. Para marcar uno, en su menú de opciones: «Marcar como completado».

## Jugar en Android

Funciona como Steam Link, pero solo por tu red local. El PC retransmite con [Sunshine] y el Android recibe con [Moonlight]; los dos son gratis y de código abierto. Todo se hace en la sección **Android** del launcher:

1. **Instala Sunshine en el PC.** «Instalar Sunshine» abre una ventana con `winget install LizardByte.Sunshine`, a la vista, o su página de descargas si no tienes winget. El launcher no lo instala por su cuenta: la ventana queda a la vista y Windows te pide permiso.
2. **Crea su usuario** o entra con el tuyo. Se guarda cifrado con el almacén seguro de Windows y solo se usa dentro del PC (127.0.0.1).
3. **Solo en tu red local.** El launcher comprueba que Sunshine no abre puertos en el router (UPnP), que escucha solo por IPv4 y que su panel solo se abre desde tu red. Si algo no está así, «Dejarlo solo en tu red local» lo corrige y reinicia Sunshine; el resto de su configuración se queda como estaba.
4. **Añade tus juegos a Moonlight.** Salen «Recomp Launcher», que abre Big Picture para elegir con el mando, y cada juego instalado, que va directo al juego. Con «Ponerlos al día solos», la lista cambia sola cuando instalas o quitas un juego. Las demás aplicaciones de Sunshine no se tocan.
5. **Empareja el Android.**
   - Instala **Moonlight Game Streaming** desde Google Play.
   - Ábrelo con el Android en tu red y toca el PC. Si no aparece, toca **+** y escribe la IP que enseña el launcher.
   - Escribe en el launcher el PIN de 4 cifras que te enseña Moonlight.

Al abrir una entrada en Moonlight, el launcher entra en Big Picture. Si abres un juego, lo lanza como siempre: comprueba la nube, lo prepara si hace falta y guarda tus partidas al cerrar.

Para terminar, en Moonlight mantén pulsada la entrada y cierra la sesión: el launcher sale de Big Picture. El juego no se cierra solo, así que guarda y sal de él antes. Si solo sales de la app de Moonlight, todo sigue abierto en el PC y puedes volver.

Para que vaya fino:

- Mejor el PC por cable y el Android en la wifi de 5 GHz.
- En Moonlight, empieza con 1080p a 60 FPS y, si tu Android lo admite, el códec H.265 (HEVC).
- El mando del Android llega a los juegos gracias al controlador de mandos virtuales de Sunshine. El launcher avisa si falta.
- En los ajustes del juego, mejor la pantalla completa sin bordes («Borderless») que la exclusiva («Fullscreen»). Con la exclusiva, el juego se minimiza cada vez que pierde el foco y en el móvil ves el escritorio y la barra de tareas.

## App para Android

Es una app aparte, para el móvil, la tablet o una consola Android (Retroid, AYN Odin, Anbernic…). Con ella, el juego va en el propio Android, sin el PC; para jugar desde el móvil a lo que tienes en el PC, mira [Jugar en Android](#jugar-en-android). Su catálogo solo tiene juegos que publican un APK para Android en GitHub:

- decompilaciones de juegos de consola;
- recompilaciones;
- ports de juegos de PC.

> Tampoco descarga juegos. Los que piden tu copia te dicen en su ficha qué tienes que poner y dónde.

- **Biblioteca**: lo que tienes instalado, con su versión y aviso si hay una nueva.
- **Instala y actualiza desde GitHub.** Elige el APK de la última release que vale para tu móvil, de 64 o de 32 bits. Antes de instalarlo comprueba:
  - que es el fichero que publica GitHub, con su SHA-256;
  - que es el paquete del catálogo;
  - que vale para tu versión de Android y tu procesador;
  - que va firmado con la misma clave que el que ya tienes.

  La instalación la confirmas siempre tú, en el diálogo de Android.
- **Si la firma cambia** (otro autor, o un juego que firma cada versión con una clave distinta), no lo instala encima. Te lo explica y te ofrece desinstalar el que tienes, con el aviso de que podrías perder sus partidas.
- **Ficha de cada juego**:
  - qué pones tú y dónde;
  - dónde guarda las partidas;
  - mods, logros y controles;
  - si va en tu móvil;
  - las novedades de cada versión y los enlaces.
- **Antes de desinstalar**, te dice si las partidas del juego se borran y si están a salvo en tu GitHub. Si falta subir la última, puedes subirla antes.
- **Descubrir**: los juegos revisados a fondo y el resto de proyectos con APK del catálogo público de RecompLauncher, agrupados por consola. También puedes pegar el enlace de cualquier repositorio de GitHub que publique un APK.
- **Partidas compartidas con el PC.** En los juegos que también están en el launcher de PC, la partida va y viene por la nube del launcher, en tu repositorio privado de GitHub. Son Ocarina of Time (Ship of Harkinian), Majora's Mask (2 Ship 2 Harkinian), Super Mario 64 (sm64coopdx), Banjo-Kazooie, Sonic 1 y 2, Sonic CD, Pokémon Snap, Pokopia (Recompia), Sonic Unleashed, PokéPark Wii y The Wind Waker HD.
  - Antes de jugar, si el PC subió una partida más reciente, te pregunta cuál usar. Al volver del juego, sube la tuya.
  - Antes de poner otra partida encima, guarda la de ahora en el móvil. Si es de otra versión del juego, te avisa.
  - Los ajustes no se comparten: cada equipo tiene los suyos. Cada juego te dice en su ficha qué pasa y qué no.
  - Hace falta iniciar sesión con GitHub (escribes un código en github.com) y dar a la app «Acceso a todos los archivos», para que llegue a las partidas de los juegos.
  - PokéPark Wii y The Wind Waker HD guardan en Android/data: con ellos, lo que hace falta es el acceso de Ajustes → «Partidas de Android/data», que se da una vez con la depuración inalámbrica.
- **Modo Deck, para jugar con mando.** Con un mando conectado, en una consola Android o en la tele, la app cambia a una interfaz como la de Big Picture en el PC:
  - con el aspecto del menú HOME de la Switch y su tema negro: tus juegos en una fila de carátulas, en el centro de la pantalla, con el fondo del que estás;
  - la barra de secciones siempre arriba, en el centro (LB y RB);
  - Descubrir en dos secciones, «Todos los juegos» y «Por consola» (LT y RT), en cuadrícula o en lista (pulsar el stick derecho), y cada carátula con el dibujo de su consola. Los filtros están en el menú de Start;
  - una ficha con su menú a un lado;
  - una leyenda que dice qué hace cada botón, con los dibujos de tu mando;
  - teclado en pantalla y sonidos.

  En Ajustes eliges si va solo con mando, siempre o nunca.
- **Con el dedo**, o con el mando si apagas el modo Deck: la cruceta mueve, A elige y B vuelve. LB/RB cambian de sección, Y busca y X busca versiones nuevas. En horizontal (consolas Android y tele), la barra pasa a la izquierda.
- **Token de GitHub, opcional.** Sin cuenta, GitHub deja mirar las versiones 60 veces por hora. Con un token tuyo sin ningún permiso, 5000. Se guarda cifrado con la clave del móvil.
- **Se actualiza sola** desde las releases de este repositorio (`RecompLauncher-<versión>-android.apk`), siempre que la firma sea la misma.

Para instalarla:

1. Desde el móvil, descarga `RecompLauncher-<versión>-android.apk` de la [última versión](https://github.com/Oiress/recomp-launcher/releases/latest).
2. Ábrelo. La primera vez, Android te pide permiso para instalar apps desde el navegador o el gestor de archivos.
3. Al instalar el primer juego, la app te pide ese mismo permiso para ella («Instalar apps desconocidas»).

Funciona en Android 8 o superior.

## Desde el código

Requisitos: Windows 10/11 y Node.js 22 o superior.

```powershell
npm install
npm run dev
```

Para crear el ejecutable:

```powershell
npm run dist           # carpeta release\win-unpacked
npm run dist:portable  # un único .exe portable en release\ (avisa de versiones nuevas, pero no se instala solo)
```

Para la app Android hacen falta además el JDK 21 y el SDK de Android. El script los busca en su sitio de siempre.

```powershell
npm run android:dev                 # la interfaz en el navegador, con un móvil imitado (puerto 5174)
npm run android -- install --abrir  # compila la versión de pruebas, la instala en el móvil por USB y la abre
npm run android -- clave            # crea tu clave de firma (una sola vez)
npm run android -- release          # el APK firmado, en release\publish
```

- La versión de pruebas es otra app, «Recomp Launcher (pruebas)», y no pisa la que tengas instalada.
- La clave de firma es tuya:
  - vive en `%USERPROFILE%\.recomp-launcher`, con la contraseña cifrada para tu usuario de Windows;
  - no entra en el repositorio;
  - **guarda una copia**: sin ella, los móviles no aceptan las versiones nuevas.

Para la página web (`src/site`):

```powershell
npm run site:dev      # en el navegador, y se recarga sola al cambiar algo (http://127.0.0.1:5180/recomp-launcher/)
npm run site:build    # la deja en dist\site, lista para publicar
npm run site:preview  # sirve dist\site como la serviría GitHub Pages
```

La publica sola la tarea «Página web» de GitHub Actions: al cambiar su código en `main` y cuando salen versiones nuevas de los juegos o del launcher.

Para publicar una versión hace falta GitHub CLI con tu sesión iniciada:

1. Sube `version` en `package.json` y escribe su apartado en `CHANGELOG.md`.
2. Haz commit y push.
3. Ejecuta `npm run release`.
   - Compila el zip y, si tienes tu clave de firma, el APK de Android.
   - Crea la release con esas notas.
   - Los launchers la ven al abrir.

## Añadir recomps

- Desde la app: **Descubrir → pega el enlace en el buscador** (`github.com/usuario/proyecto`). Lo que añades se guarda en tu biblioteca y, con la nube activada, se sincroniza entre PCs.
- En el catálogo incluido: `catalog/catalog.json`.
  - Va dentro de cada versión del launcher.
  - Al arrancar, la app trae además el más reciente de este repositorio, sin esperar a la siguiente versión y sin necesidad de cuenta de GitHub.
  - Si usas tu propia copia del repositorio, ponla en **Ajustes → Repositorio del launcher**: de ahí salen entonces el catálogo y las versiones nuevas.
- **Cada juego del catálogo se inspecciona a fondo antes de entrar** para traer todo lo que se pueda: mods, logros, ajustes, partidas, preparación y requisitos.
  - Primero, `node scripts/inspect-repo.mjs owner/repo` y la lectura del repositorio.
  - Después, un informe en `catalog/inspecciones/<id>.md`.
  - Los pasos completos están en `CLAUDE.md`.
- El catálogo de la app Android es otro, `catalog/android.json`:
  - se inspecciona con `node scripts/inspect-repo.mjs owner/repo --android`, que lee el APK sin descargarlo entero;
  - sus informes van en `catalog/inspecciones/android/`.

Campos principales de cada entrada:

| campo | para qué |
|---|---|
| `id`, `name`, `repo`, `console` | identidad del juego y repositorio `owner/name` |
| `requires` | qué copia del juego necesitas (se muestra antes de instalar) |
| `asset` | expresión regular para elegir el fichero de Windows si hay varios |
| `exe`, `saves` | programa y carpetas de partidas, solo si la recomp no trae `recomplauncher.json` |
| `art` | `cover`, `hero`, `logo`, `icon` y `accent` (color #rrggbb) |

## Dónde guarda las cosas

| qué | dónde |
|---|---|
| Ajustes, biblioteca y caché | `%APPDATA%\Recomp Launcher` |
| Copias locales de partidas | `%APPDATA%\Recomp Launcher\backups\<juego>` |
| Registros de preparación | `%APPDATA%\Recomp Launcher\logs` |
| Versión nueva del launcher, mientras se instala | `%APPDATA%\Recomp Launcher\updates` (se borra al abrir) |
| Portadas para Moonlight (las lee Sunshine) | `%APPDATA%\Recomp Launcher\remote\covers` |
| Usuario de Sunshine | en los ajustes, cifrado con el almacén seguro de Windows |
| Recomps instaladas | la carpeta de recomps (por defecto `D:\Games\Recomps`) |
| Juegos completados | con la biblioteca (`library.json`) y, en la nube, en `data/library.json` |
| Logros conseguidos | `%APPDATA%\Recomp Launcher\achievements.json` y, en la nube, en `data/achievements.json` |
| Nube | `github.com/<tú>/recomp-launcher-data` (privado) |
| App Android: biblioteca, ajustes y token (cifrado) | dentro de la propia app; se borran al desinstalarla |
| App Android: APK mientras se instala | caché de la app (se borra al instalarse) |

## Desarrollo

- `npm run typecheck`: comprueba tipos del proceso principal, de la interfaz, de la app Android y de la página web.
- `npm run dev:debug` arranca con depuración remota en el puerto 9222; con la app abierta, `npm run drive -- ss captura.png` hace capturas y `npm run drive -- click "<selector>"` pulsa botones (útil para pruebas).

Estructura: `src/main` (Electron: GitHub, instalación, partidas, nube, mods y logros), `src/preload` (puente seguro), `src/renderer` (React) y `src/shared/types.ts` (tipos comunes). La app Android está en `src/android` (su interfaz, en React) y `android/` (el proyecto nativo, con Capacitor); la página web, en `src/site`. `src/main/modtopia.ts` y `src/main/achievements.ts` no dependen de Electron: se pueden probar con Node sobre una copia de la carpeta de un juego.

## Créditos

- Formato `recomplauncher.json` y catálogo de descubrimiento: [RecompLauncher](https://recomplauncher.com).
- Mods y su catálogo: [Modtopia](https://github.com/Dittobyte/modtopia) (contrato para launchers en su `docs/HOST.md`).
- Inspiración visual: iiSU.
- Jugar en Android: [Sunshine] (LizardByte) en el PC y [Moonlight] en el móvil; el launcher solo los configura.
- Cada recomp pertenece a sus autores; consulta su licencia en su repositorio.

[Sunshine]: https://github.com/LizardByte/Sunshine
[Moonlight]: https://moonlight-stream.org
