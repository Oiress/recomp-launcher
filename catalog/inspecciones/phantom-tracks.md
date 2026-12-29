# Zelda: Phantom Hourglass y Spirit Tracks · Phantom Tracks

- Repositorio: dguillot-gh/phantom-tracks · Licencia: GPL-3.0 · Inspeccionado: 2026-12-28
  - Creado el 2026-10-12; 222 estrellas, 18 forks y 44 issues y PR abiertos (2026-12-28). No tiene wiki, discusiones ni web propia.
- Última release: `suite-v0.2.2` (publicada el 2026-12-28, estable, commit `dad662e`) · Fichero de Windows: `PhantomTracks.exe` (180.801.024 bytes, sha256 `508e4f4df8a5a1123385526e1180e8c1994ac19d1aa1baffb9954f54a5cb35b3`, el `digest` de GitHub) · `asset`: `^PhantomTracks\.exe$` · `releaseTag`: `^suite-v`
  - **Una app con los dos juegos**, así que lleva una sola entrada. Hasta el 2026-12-14 cada juego tenía su propia app, y sus releases siguen en el repositorio:

    | Serie | Cuántas | Qué es |
    |---|---|---|
    | `suite-v` | 7 (una preliminar) | Phantom Tracks: los dos juegos |
    | `ph-v` y `st-v` | 5 y 5 | las apps sueltas, ya retiradas |
    | `v` | 12 | solo Phantom Hourglass, las primeras (hasta la v0.4.7) |
    | `test-` y `linux-test-` | 2 y 1 | pruebas, preliminares |

  - `releaseTag` deja solo la serie `suite-v`. Los launchers hasta el 0.5.1 no lo leen, pero aciertan igual: solo esas releases traen un `PhantomTracks.exe`. Por eso va en `recomps` y no en `fromLauncher`.
  - Trae `SHA256SUMS.txt` sin firma: no hay `sumsKey`. El launcher comprueba el SHA-256 de GitHub.
- Manifiesto (`recomplauncher.json`): **no**. El `manifest` de la entrada hace de manifiesto entero. El issue #9, abierto, pide que el proyecto añada el suyo.
- **Nada del juego en la descarga** ([S] `games/ph/README.md` L117, `games/st/README.md` L191): el programa traduce a C el código de la ROM del jugador y lo compila en su PC. No hace falta la decisión del usuario que pide `CLAUDE.md` («Copia del juego»).
- Catálogo público (recomplauncher.com): **no está**. Por eso no salía en Descubrir, que solo enseñaba ese catálogo (ver «Qué hace ya el launcher y qué falta»).
- Fuentes abreviadas:
  - **[S]** el repositorio en `suite-v0.2.2`. `suite` es `engine/launcher/pc_suite_main.cpp`, el programa de Windows y Linux;
  - **[GH]** la API de GitHub: releases, issues y PR (2026-12-28);
  - **[L]** este launcher, en `main` (`bff1ba9`).
  - «L…» son líneas.

## Qué pone el jugador

- **Su ROM (.nds) de uno de los dos juegos, o de los dos.** El programa sabe cuál es por su SHA-1, se llame como se llame el fichero. Un volcado limpio es el mejor: los controles con mando ya van en el programa, sin parches.
- **Phantom Hourglass** (64 MB) ([S] `games/ph/README.md` L154–171; `games/ph/game/known_roms.cpp`):

  | ROM | SHA-1 |
  |---|---|
  | EE. UU. | `4c8f52dd719918bbcd46e73a8bae8628139c1b85` |
  | EE. UU., en portugués de Brasil | `106ea240a9247d36dda67336439667898abbb98e` |
  | EE. UU., con el parche de cruceta | `7e0d26d143992f1eee182b24f1abb9e7f038eacf` |
  | EE. UU., con el parche de cruceta, en portugués | `2e61c66d449c64e4d79a4b8694712803f45878c1` |
  | EE. UU., con el parche «Button controls» | `8915d99da2dd99bd2c05bc7a79fd2660a5e8ce5e` |
  | Europa | `02be55db55cf254bd064d2b3eb368b92a5b4156d` |
  | Europa, de Wii U | `54741ac9ee867ec5022196d09e21d1ead8ccdadb` |
  | Europa, con el parche de cruceta | `8e3bbda6056c47f06fecf1a06d9f144a19283d88` |

- **Spirit Tracks** (128 MB) ([S] `games/st/README.md` L154–187):

  | ROM | SHA-1 |
  |---|---|
  | EE. UU. 1.0 | `1f0921b5e99db9d92d24710f1b004e4f3c997b73` |
  | EE. UU. 1.0, con el parche de cruceta | `6a63d88702c34da626e273dfca4931d52ac4551b` |
  | EE. UU. 1.0, con el parche de cruceta y mejoras | `6896c1db2b3a725cb991f711a875fc2228b7620e` |
  | Europa | `9e99cc803a14ce038eb908db585431f8254f09ee` |
  | Europa, en portugués (y con el parche de cruceta) | `25754d08acf6d38b1faf79d2817a798e740dacd1`, `573c95f60bc0a1e6d00076066dbf84cbd2cf52c5` |
  | Europa Rev 1 | `dcb221a89acb894503a461c2c7d4cfdad9a06b68` y otros cuatro |

- **No valen** las japonesas (issue #180) ni la Rev 1 de EE. UU. de Spirit Tracks (`9953bce6ce32c35d084300c32b555b40aa013047`): «No, not supported».
- **Mejor las de EE. UU.** Solo con ellas van la cámara libre, el menú de aventura, la rueda de objetos, el viaje rápido y navegar sin dibujar la ruta, con su piloto automático ([S] `docs/CONTROLS.md` L132, L135, L225, L256 y L298). Los logros están hechos para ellas (ver «Logros»). La Spirit Tracks europea es una versión de prueba, y el README dice que nadie la había probado con una ROM de verdad.
- **Idiomas:** las de EE. UU. traen inglés, francés y español; las europeas, además, alemán e italiano ([S] `games/st/README.md` L108).
- **Nada más:** ni BIOS, ni firmware, ni claves.

## Preparación

- **Qué lanza el launcher:** `PhantomTracks.exe --install <rom>`, sin ventana ([S] `suite/README.md`, «Command Line»). Existe en todas las releases `suite-v`, desde la 0.1.0.
  - Una ROM en cada llamada. Para tener los dos juegos: preparar con una y luego Gestionar → «Preparar de nuevo» con la otra.
- **Qué hace:** copia la ROM a `games\<ph|st>\rom\`, saca las herramientas para compilar, traduce la ROM a C, la compila y deja el juego en `games\<ph|st>\game\`. Tarda «about a minute (longer on slow machines)».
  - En Windows compila con Clang (`-O2`) y, si falla, con TinyCC. En Linux, siempre con TinyCC.
- **Qué imprime** ([S] `suite` L489–529):
  - `Building <juego>`; luego `Unpacking the build toolchain N%`, `Recompiling the ROM to C N%`, `Compiling (Clang -O2) N%` y `Linking 100%`, de diez en diez; y `<juego> is built (63 s).`;
  - por la salida de errores: `Build failed: …`, `Cannot read …`, `Copy failed: …`, `clang failed, TinyCC instead: …` y `That file is not a supported Phantom Hourglass or Spirit Tracks ROM.`, seguido del SHA-1 del fichero.
  - Cada fase vuelve a contar desde 0: la barra también.
- **Códigos de salida:** 0, bien; 2, una opción que no conoce; 3, no se ha podido instalar, compilar o abrir. Al jugar, además, los del propio juego.
- **`done` es el propio programa** (`{install}/PhantomTracks.exe`), aunque ya esté ahí al instalar. Lo que crea la preparación está en la carpeta de datos, que cambia de sitio si hay un `portable.txt`: con una ruta de `%APPDATA%` en `done`, una copia portátil se quedaría siempre en «Preparar». El launcher pide preparar una vez, porque `preparedTag` aún no existe, y si falla lo sabe por el código de salida.
- **Al actualizar no hace falta repetirla** (`keep_on_update`): al pulsar Jugar, el programa vuelve a compilar solo un juego que hizo otra versión.

## Partidas

- **Dónde** ([S] `engine/frontend/src/suite_paths.hpp` L23–48 y L239; `suite` L1435):

  | Sistema | Carpeta de datos |
  |---|---|
  | Windows | `%APPDATA%\PhantomTracks` |
  | Linux | `~/.local/share/PhantomTracks` (o `$XDG_DATA_HOME`) |
  | Portátil, con un `portable.txt` junto al programa | `data\`, junto al programa |

- **Qué hay:** `shared.ini` (los ajustes de la app) y, en `games\<ph|st>\`: `rom\`, `game\`, `saves\` (en Phantom Hourglass, también los logros), `states\` (12 ranuras, `autosave-1..3` y `resume.*`), `settings.ini` y `trophy-icons\`.
- **Las `saves` son ocho:** `saves` y `states` de cada juego, en `%APPDATA%` y en `data\`. Una carpeta que no existe no cuenta.
  - **Los estados van con las partidas.** «Continuar» abre `resume.state`: si se restaurara solo la partida, volvería la vieja.
  - Un estado sirve en otra versión, pero solo con la misma ROM.
  - Se quedan fuera `*.part` y `*.tmp`, que son ficheros a medias.
- **Nunca van a la nube** ni la ROM, ni el juego compilado, ni la clave de RetroAchievements, que está en los ajustes de la app y no en `saves` ni en `states`.
- **De las apps sueltas:** al abrirse, Phantom Tracks ofrece copiar sus partidas («Import existing»). No borra ni pisa nada ([S] `suite/README.md`, «Moving Existing Installs»; `suite` L725 y L1675).

## Ajustes

- **31 en la ficha**, 16 de Phantom Hourglass y 15 de Spirit Tracks, en el `settings.ini` de cada juego. Los grupos llevan el nombre del juego.
  - **Los dos:** pantallas de la DS (la táctil, **una sola pantalla**, automática, las dos o la de arriba), pantalla completa, formato (4:3, 16:10, 16:9 y 21:9), resolución 3D (2x a 8x), fluidez del 3D (hasta 240 fps), textos en HD, idioma, autoguardado y cámara libre. En «Avanzados»: el menú de aventura, el filtro de texturas y el de pantalla.
  - **Phantom Hourglass:** velocidad del barco, resolver solos los puzles táctiles, ayuda para pescar y dibujar solo el reloj de arena.
  - **Spirit Tracks:** soplar solo la flauta, tocar solos los dúos y cómo se mueve a Zelda.
- «Una sola pantalla» necesita el dibujado con OpenGL, que es el de fábrica.
- Issue #280, abierto: con la fluidez del 3D por encima de 30 fps, plantas y rocas parpadean. El arreglo no está en la 0.2.2: el ajuste lo dice.
- Issue #471, abierto (en Android): con la ROM europea de Spirit Tracks no van soplar solo la flauta ni los dúos. Los ajustes lo dicen.
- **El programa no avisa de versiones nuevas por su cuenta** (`update_auto=0` en `shared.ini`, con `ensure`): cambiaría su propio `.exe` y el launcher ya no sabría qué versión tienes. Si lo enciendes en su menú (Settings), el launcher lo respeta.
- **Lo que no está en la ficha** se cambia en el menú del juego: los botones, el volumen, el tamaño de la pantalla pequeña, el dibujado (OpenGL, Compute o por software)…
  - En `main` hay ajustes que la 0.2.2 no tiene (`beep_volume`, `contact_shadows`, `glow`, `music_volume`, `mute_background`, `rt_light` y `sfx_volume`): no se ponen hasta que salgan en una release.

## Mods

- **No tiene.** El issue #476, abierto, pide paquetes de texturas en PC.

## Logros

- **67 logros sin conexión, solo en Phantom Hourglass**: los del conjunto 14323 de RetroAchievements ([S] `games/ph/README.md` L41; `games/ph/frontend/src/achievements.cpp` L82 y L376).
  - Están hechos para la ROM de EE. UU.: el código lee la memoria de esa versión del juego (`achievements.cpp` L21). Con una ROM europea no los apaga, pero el proyecto no dice si ahí funcionan, y no está probado.
  - Lo conseguido queda en `games\ph\saves\achievements.txt`: una cabecera con `#` y líneas `id=fecha` (segundos desde 1970). Va con las partidas a las copias y a la nube.
  - Los nombres y las descripciones solo están en el código del juego, que los enseña en su menú, en «Trophies»: `games/ph/frontend/src/achievements.cpp` (id, nombre, descripción, puntos y grupo; 534 puntos en total) y, desde la `suite-v0.2.0`, `achievements_es.hpp`, en español y en el mismo orden. La lista es la misma en la 0.1.0, la 0.2.3 y la 0.2.4, y los textos en español, de la 0.2.0 a la 0.2.4.
  - **Iconos:** el juego no los trae. Con tu clave de RetroAchievements los baja él («Trophies» → «Icons & reset») a `games\ph\trophy-icons\<número>.png` ([S] `engine/frontend/src/trophy_icons.hpp`).
  - Lo que llevas de los que van por pasos («6 de 20») no lo guarda en ningún fichero: solo se ve dentro del juego.
- **Spirit Tracks aún no tiene:** sus menús dicen «Coming soon» ([S] `games/st/frontend/src/st_game.cpp`, `suite-v0.2.4`).
- **El launcher los enseña en la pestaña «Logros»** ([L] `src/main/ownachievements.ts`), con el campo `achievements` de la entrada:
  - los que llevas y cuándo los conseguiste, de `achievements.txt`, también en la copia portátil y en Linux;
  - los nombres en español, los puntos y el grupo, del código del juego. Los lee de su repositorio, en la etiqueta de la versión instalada, y los guarda en su caché. En el catálogo solo va dónde están, nunca los textos: son del proyecto, que es GPL-3.0;
  - los iconos, si ya los tienes. El launcher no los baja.
- **Cuando Spirit Tracks los tenga,** basta con añadir su lista (otro elemento de `sets`) a la entrada, si guarda igual lo conseguido.

## Extras

- **Mando, o teclado y ratón**, casi sin tocar la pantalla táctil ([S] `docs/CONTROLS.md`). En Phantom Hourglass, con la ROM de EE. UU., el barco va también hacia donde apuntas con el stick, sin dibujar la ruta (L298).
- **Atajos:** F11 o Alt + Intro, pantalla completa; F2, una pantalla o las dos; Tab, cambiar de pantalla (o ver el mapa); F5 y F8, guardar y cargar un estado; F7, la ranura; F9, continuar; F12, captura; `` ` ``, avanzar rápido.
- **Cuatro botones en Gestionar:** continuar cada juego, y abrirlo desde el título, sin pasar por el menú de Phantom Tracks (`--game <ph|st> --continue` y `--start`).

## Requisitos

- Windows 10 u 11 de 64 bits (o Linux) y una gráfica con OpenGL 3.3.
- Los README piden también «about 10 GB of disk», en la misma lista que el cable USB para Android. Parece lo que hace falta para compilar el proyecto entero, no para jugar. No está comprobado cuánto ocupa un juego preparado.

## Enlaces

- Repositorio: https://github.com/dguillot-gh/phantom-tracks (releases: https://github.com/dguillot-gh/phantom-tracks/releases).
- Discord: https://discord.gg/DAjg98HDd (el del README principal).
- Controles: https://github.com/dguillot-gh/phantom-tracks/blob/main/docs/CONTROLS.md
- Qué ROM valen: https://github.com/dguillot-gh/phantom-tracks/blob/main/games/ph/README.md#what-you-need y https://github.com/dguillot-gh/phantom-tracks/blob/main/games/st/README.md#which-versions-work
- Imágenes: las del propio repositorio (`suite/frontend/res/`, en `a90f300`): el reloj de arena para la carátula, el tren para el fondo y el icono. No hay logo de los dos juegos juntos.

## Antivirus

- **Sí va en la lista `antivirus`** (2026-12-28). Las pruebas, en `catalog/antivirus.md`:
  - issue #264 (2026-12-18): BitDefender marcó el programa de Windows como `Gen:Variant.Lazy.759997`. El autor dice que es un falso positivo;
  - VirusTotal: el de la 0.2.2, 1 de 68 (Trapmine, el 2026-12-28), y el de la 0.2.4, 1 de 69 (también Trapmine, el 2026-12-29). El AppImage de la 0.2.4 sale limpio, 0 de 65.
- El programa no va firmado: puede salir SmartScreen la primera vez ([S] `games/st/README.md` L197).

## Prueba en una copia aislada (paso 6)

Hecha el 2026-12-28 con el launcher de `main` y los cambios de abajo, un perfil de prueba (nube apagada) y la biblioteca en una carpeta temporal. Como el programa de verdad tiene un aviso de antivirus, ni se ha descargado ni se ha ejecutado: en su lugar, un programa falso que imprime lo mismo, lee los `.ini` como él y apunta con qué lo llaman, servido por un Gitea falso.

- **Con las releases de verdad:** elige `PhantomTracks.exe` de la `suite-v0.2.2`, también con la lógica de la 0.5.1, con las preliminares activadas y con una release suelta más nueva. En Linux, el AppImage.
- **Portada, ficha, Descubrir y big picture**, con la entrada de verdad y solo mirando: las imágenes, los textos y el aviso. En Descubrir sale el primero de Nintendo DS, y se encuentra por el juego, por el proyecto y por la consola.
- **Quitarlo de la biblioteca y volver a añadirlo:** sigue en Descubrir, con «Añadir», y vuelve con sus ajustes.
- **Instalar:** pregunta antes por el aviso. «Cancelar» no descarga nada; «Instalar igualmente», sí.
- **Preparar:** sin ROM, la pide. Con una que no vale, marca el campo y dice por qué. Si falla al compilar, enseña el motivo en español y no culpa a la ROM. Con una buena, la barra va en español y termina bien. Con la otra ROM, quedan los dos juegos.
- **Ajustes:** los 31 se escriben en su `settings.ini` y el programa los lee.
- **Jugar y los cuatro botones:** las órdenes son las correctas, y `update_auto` se respeta si lo enciendes.
- **Partidas:** al cerrar, la copia lleva las partidas y los estados de los dos juegos, sin ficheros a medias. Restaurar los devuelve.
- **Portátil:** ajustes, partidas y `shared.ini` van a `data\`, no pide preparar otra vez y actualizar no toca esa carpeta.
- **Actualizar** de la 0.2.1 a la 0.2.2: no vuelve a preparar.
- **Logros** (2026-12-28, con la entrada de verdad y la lista leída de su repositorio): con una carpeta portátil de mentira, sin su programa. Salen los 67 en español, con los conseguidos, su fecha, sus puntos y sus iconos, en la biblioteca, la ficha y big picture. Al volver a abrir no se pide la lista otra vez, y el Phantom Tracks de este PC no se ha tocado.
- **Sin probar:** compilar, jugar y conseguir un logro de verdad, que necesitan tu ROM; y Linux.

## Qué hace ya el launcher y qué falta

Ya lo hace, con la entrada del catálogo: instalar, actualizar, preparar con tu ROM, jugar, abrir cada juego directamente, copiar y restaurar las partidas con sus estados, los 31 ajustes, los logros de Phantom Hourglass y el aviso de antivirus.

Los logros salen desde la 0.7.4. Una versión anterior no lee el campo `achievements`, y la ficha no tiene esa pestaña: por eso la entrada sigue en `recomps`.

Cambios en el launcher al añadirlo (hacen falta en la versión que se publique; la entrada funciona también con la 0.7.1):

- **Descubrir enseña también los juegos del catálogo curado que recomplauncher.com no tiene**, los primeros de su consola ([L] `src/main/catalog.ts`, `discover`). Son tres: Phantom Tracks, Sonic CD y Sonic 1 y 2. Con la 0.7.1, Phantom Tracks sale en la biblioteca, pero no en Descubrir.
- **Un juego revisado que quitaste vuelve con su ficha** al añadirlo otra vez desde Descubrir o con su enlace (`previewAdd`). A Phantom Tracks no le pasaba, pero sí a los que tienen en el catálogo otro id que en GitHub, como Sonic CD.
- **Las últimas líneas de un fallo ya no se repiten** (`launcher.ts`): un paso que imprime su porcentaje daba la misma frase una y otra vez al traducirla.

Falta:

- **Compartir la partida con la app de Android** (prioridad media). La app ya está en el catálogo de Android, con su informe en [android/phantom-tracks.md](android/phantom-tracks.md). Motivo: guarda en sus datos privados y el launcher no llega, así que no hay `crossSave`. A mano se puede pasar el `.sav`.
- **El tiempo que queda, por fases** (prioridad baja): la barra vuelve a 0 en cada fase y el cálculo sale largo (81 s cuando quedaban 43). Motivo: es una función general del launcher.
- **No volver a pedir la ROM si ya usabas Phantom Tracks por tu cuenta** (prioridad baja): el launcher pide preparar una vez, y el programa vuelve a compilar.

## Linux

- Inspeccionado para Linux: 2026-12-28 · Release mirada: `suite-v0.2.2` · Modo: el nativo (sin `linux.mode`).
- **Fichero:** `PhantomTracks-x86_64.AppImage` (18.098.680 bytes, sha256 `ca2596a038299eae209d2860778bd3e787991669abcf88fdf1077252c25856e6`) · `linux.asset`: `^PhantomTracks-x86_64\.AppImage$`. El README lo llama «a test build» ([S] `README.md` L4).
- **Qué se abre y preparación:** el propio AppImage, con las mismas órdenes que en Windows. Compila con **TinyCC**, porque Clang solo va en el de Windows. En las pruebas del proyecto con móviles, el código del juego hecho con Clang gasta un tercio del procesador que gasta el de TinyCC ([S] `games/ph/docs/PROFILE-2026-11-25.md` L70).
- **Partidas:** las ocho entradas, en `~/.local/share/PhantomTracks/games/…` y en `data/`. Son los mismos ficheros: las copias valen en los dos sistemas.
- **Ajustes:** los mismos, en `~/.local/share/PhantomTracks`.
- **Requisitos:** glibc 2.35 o más nueva (se compila en Ubuntu 22.04) y OpenGL 3.3. Para elegir la ROM en su propio menú hace falta zenity; con la preparación del launcher, no.
- **Proton:** no hace falta.
- **Issues:** #488, abierto: en la Steam Deck, Spirit Tracks chasquea al entrar en los edificios y al salir. Lo dice la nota de la entrada.
- **Qué hace ya el launcher:** instalarlo, prepararlo, abrirlo, sus ajustes y sus partidas.
- **Qué falta** (prioridad media): probarlo en un Linux de verdad.

## Fuentes

- Releases: https://github.com/dguillot-gh/phantom-tracks/releases · `node scripts/inspect-repo.mjs dguillot-gh/phantom-tracks` (también con `--linux` y `--android`).
- Código (https://github.com/dguillot-gh/phantom-tracks/tree/suite-v0.2.2): `README.md`, `suite/README.md`, `games/ph/README.md`, `games/st/README.md`, `docs/CONTROLS.md`, `engine/launcher/pc_suite_main.cpp`, `engine/frontend/src/` (`suite_paths.hpp`, `suite_settings.hpp`, `pc_updater.cpp`, `game_compile.cpp`, `pc_optimizer.cpp`), `games/ph/frontend/src/achievements.cpp` y `.github/workflows/`. Para los logros, también `achievements_es.hpp` y `engine/frontend/src/trophy_icons.hpp`, en la `suite-v0.2.3` y la `suite-v0.2.4`.
- Issues: https://github.com/dguillot-gh/phantom-tracks/issues (#9, #180, #264, #280, #471, #476 y #488), consultados el 2026-12-28.
- VirusTotal, por el SHA-256 del programa de Windows, el 2026-12-28. El AppImage no está en VirusTotal.
- Launcher: `src/main/manifest.ts`, `manifestmerge.ts`, `launcher.ts`, `build.ts`, `config.ts`, `inilines.ts`, `assetpick.ts`, `catalog.ts`, `achievements.ts` y `ownachievements.ts`.
