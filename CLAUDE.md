# Recomp Launcher — notas para trabajar en el proyecto

Launcher personal (Electron + React, interfaz en español) para recompilaciones de juegos de consola a PC: las instala y actualiza desde las releases de GitHub, las prepara (compila con la copia del jugador), lanza los juegos, guarda las partidas en un repositorio privado del usuario y trae mods cuando el juego los tiene, y logros siempre que se puede: los del juego o, si no tiene, los suyos. También deja jugar desde Android por la red local, con Sunshine en el PC y Moonlight en el móvil.

Hay versión para Linux (ver «Versión para Linux»): un AppImage, que vale también para la Steam Deck. De cada juego instala la versión para Linux, si su release la trae, y si no, la de Windows, que abre con Proton.

Aparte, hay una app para Android (ver «App Android»): instala y actualiza en el propio móvil las decompilaciones, recompilaciones y ports que publican un APK, sin pasar por el PC.

Y una página web pública (ver «Página web»), con los juegos del catálogo y la descarga del launcher.

## Regla fija: cada juego del catálogo se inspecciona a fondo

Ningún repositorio entra en `catalog/catalog.json` (ni se queda en él cuando cambia mucho) sin una inspección a fondo. El objetivo es que el launcher traiga **todo lo que se pueda traer de ese juego**, con la misma profundidad que Pokopia (Recompia): mods, logros, ajustes, partidas, preparación con barra de progreso, requisitos y enlaces.

1. **Inspección automática.** Ejecuta:
   ```
   node scripts/inspect-repo.mjs owner/repo --out <carpeta temporal>
   ```
   Sirve para ver las releases y sus ficheros. Lee el zip de Windows por rangos sin descargarlo entero, saca el `recomplauncher.json`, el README y la lista de ficheros, y propone el `asset`. Lee el `report.md` que genera.
   Si el repositorio está en un Gitea o un Forgejo, pásale el enlace (`https://git.magicbean.dev/MagicBeanDev/Longshot`). Lo consulta sin sesión y junta las estables que las preliminares dejan fuera.
   Mira también su apartado «Antivirus»: el enlace de VirusTotal del fichero y los issues que hablan de virus o antivirus. Lee esos issues y abre el enlace (ver «Antivirus» en «Límites que no se cruzan»).
   Para Linux, añade `--linux`: mira también el fichero de Linux que elegiría el launcher y, si es un zip, lo lee por rangos igual.
2. **Lectura a mano del código y la documentación.** Revisa el README, la wiki y los docs, el `recomplauncher.json` del repo y el del zip, y el script de preparación (qué imprime, qué escribe y si pasa el testigo a otro programa). Mira también:
   - dónde guarda las partidas y la configuración;
   - si tiene mods: formato, carpeta, cargador y comunidad (Thunderstore, GameBanana, catálogo propio);
   - si tiene logros y qué fichero escribe. Si no tiene, cómo es su partida y quién ha publicado su formato: con ella el launcher puede poner los suyos;
   - los ajustes del `.ini` o el `.toml`;
   - las opciones de gráficos (AVX2 o no, DLSS, FSR);
   - qué copia del juego pide (versión, actualización, DLC, keys), con sus CRC o SHA si los da;
   - los requisitos de PC;
   - la versión para Linux: qué fichero publica, qué abre, dónde guarda, cómo se prepara, qué pide y si hace falta Proton;
   - los issues abiertos que afectan a jugar.
3. **Informe del juego** en `catalog/inspecciones/<id>.md`. Sigue el mismo esquema que los que ya hay:
   - repositorio, licencia y fecha;
   - release, fichero, `asset` y manifiesto;
   - qué pone el jugador;
   - preparación;
   - partidas;
   - mods;
   - logros;
   - ajustes;
   - requisitos;
   - enlaces;
   - Linux, con su propio «qué hace ya el launcher y qué falta»;
   - qué hace ya el launcher y qué falta (con prioridad).
4. **Entrada del catálogo completa:**
   - `asset`: la variante normal, no la `noavx` ni la de depuración;
   - `releaseTag` si el repositorio publica nocturnas, una etiqueta que se mueve (`nightly`) u otro juego (`^ph-v` y `^st-v`): la expresión de las etiquetas de las releases de este juego. Si el `asset` no encaja con ningún fichero de una release, el launcher elige uno por su cuenta; con `releaseTag`, las demás releases ni se miran;
   - `requires`, `links` y `tags`;
   - `exe` y `saves` cuando el juego no trae manifiesto o el manifiesto no las dice;
   - `host` si el repositorio no está en GitHub sino en un Gitea o Forgejo (p. ej. `git.magicbean.dev`);
   - `sumsKey` si el proyecto firma el `SHA256SUMS` de sus releases (`SHA256SUMS.sig`): su clave pública, SPKI en base64, sacada del propio repositorio. Con ella solo se instala lo que nombra esa lista firmada;
   - `console`, con un id de `src/shared/consoles.ts`;
   - `art`, del catálogo público. Abre cada imagen antes de ponerla: puede ser un cartel de retirada por derechos de autor (el fondo de Age of Calamity) o llevar el título en otro idioma (el logo de Age of Imprisonment, en francés). Sin `hero`, el fondo es la carátula; sin `logo`, el nombre va en texto;
   - `trophies` si el juego guarda trofeos de PlayStation en sus ficheros, como Astro Bot: `lists`, dónde buscar el `trophy00.ucp` de la copia (vale el primero que exista; una ruta que pasa por un `.pkg` se busca en los metadatos del paquete), y `progress`, la carpeta de sus `.txt`. Un launcher que no lo conoce no lo mira y solo no enseña los trofeos: no hace falta `fromLauncher`;
   - `achievements`, los logros: los que guarda el propio juego y, si no guarda ninguno, los que pone el launcher leyendo su partida. Un juego sin ellos lleva en su informe el motivo. Tampoco hace falta `fromLauncher`. Ver «Los logros de cada juego»;
   - `linux`, si la versión para Linux necesita algo distinto (ver «El catálogo en Linux»);
   - si algún antivirus lo ha marcado, su aviso en la lista `antivirus` del catálogo (ver «Límites que no se cruzan»).

   Si la entrada necesita algo que la última versión publicada del launcher no sabe hacer (`releaseTag`, por ejemplo), no va en `recomps` sino en `fromLauncher`, en el grupo de la primera versión que sí lo sabe hacer. El catálogo llega desde `main` a todos los launchers, también a los viejos, y esos solo leen `recomps`: así no la ven ni la instalan mal (le pasaría a Savage Wind con su nocturna, y a Moonfall Curse, que instalaría Echoes of Time).

   Si el juego trae `recomplauncher.json`, el manifiesto manda; el catálogo solo completa lo que falte.

   Si no lo trae, el `manifest` de la entrada hace de manifiesto entero, y cada input lleva sus `formats` (una clave, `[{ "type": "file" }]`). El launcher solo añade un input que el juego no declara si tiene formatos (`manifestmerge.ts`): sin ellos se queda fuera, y su argumento no llega (le pasó a Wind Waker HD con sus dos claves). Las `extensions` van sin punto (`["3ds", "cci"]`), como en los manifiestos de los juegos: con punto, el launcher no reconoce el fichero elegido. En `texts`, una línea que se traduce a «» no se enseña, pero queda en el registro: sirve para el JSON que imprime un programa al acabar (Forge, en TriAevum). El motivo de un `wrong-input <id> <motivo>` también se traduce con ellos.

   Los ajustes salen en el orden del manifiesto del juego, y cada vez que cambia el grupo se pone su título: los de un mismo grupo tienen que ir seguidos. En `folders`, la clave `backups` es la carpeta de copias del propio juego (Gestionar → «Copias del juego»); la de las copias del launcher se pide como `launcher:backups`.
5. **Funciones propias del juego.** Lo que el informe marque como alcanzable (mods, logros leídos de los ficheros del propio juego, ajustes, variantes del ejecutable...) se implementa y se prueba, o queda apuntado como pendiente en el informe, con el motivo.
6. **Prueba** con una copia aislada antes de darlo por bueno (ver «Probar»).

Un repositorio que se añade desde la app (Descubrir → pegar el enlace) no pasa por esta regla. Si se queda en el catálogo curado, sí.

### Los logros de cada juego

El campo `achievements` de la entrada lleva `note`, lo que conviene saber de ellos (que vienen apagados, por ejemplo), y `sets`, una lista por juego que los tenga. Los tipos, en `AchievementSpec` (`src/shared/types.ts`). De cada lista:

- `folder`: una de las `folders` de su manifiesto, o dónde está, escrito como en ellas (`path` e `if`; vale la primera que toque);
- `unlocked`: dentro de esa carpeta, el fichero de lo conseguido. Con una línea `<id>=<segundos desde 1970>` por logro basta su ruta. Si no, un objeto con `file` y `format`:
  - `lines`: lo mismo, separado también por espacios o tabuladores;
  - `json`: una clave por logro. `in`, `at`, `done` y `progress` dicen dónde está cada dato;
  - `rsdk`: el `UData.bin` de los Sonic. `x360`: el `ACH-DATA` de Unleashed;
  - `save`: la partida, con el `reader` que la sabe leer. `file` puede llevar `*` y `?`, y ser varios;
- `list`: de dónde sale la lista.
  - Del código del juego, que es público: una tabla (`file` y `fields`, qué es cada valor de sus filas) o lo que casa con una expresión (`file` y `match`, con `id`, `name`, `detail`… como grupos con nombre). El launcher lo lee de su repositorio, en la etiqueta de la versión instalada; si ahí no está, en el commit `ref`, donde se comprobó. `texts`, lo mismo para los textos en español, si los tiene.
  - Del código del juego, pero repartida entre varios ficheros o escrita a su manera: con un `reader` propio en `ownlists.ts` (`totk` y `aoc`, el de Age of Calamity). Los ficheros que necesita cada uno están en `OWN_LISTS`, en `ownsets.ts`.
  - Del ejecutable del jugador (`xdbf`), en los de Xbox 360.
  - Del launcher (`items`), si el juego no tiene;
- y, si hace falta, `groups` (cada grupo, en español), `icons` (los que tenga el jugador), `hidden` (los que no se enseñan hasta conseguirlos), `id` y `label` (varias listas en un juego) y `only` (Sonic 1 o Sonic 2).

**Los nombres y las descripciones del juego nunca se copian al catálogo:** son del proyecto, con su licencia.

**Los logros que pone el launcher** van en `achievements`, al final del catálogo: una lista por juego original, que comparten sus ports (`oot` la usan tres).

- Son nuestros, en español. Se escriben sin mirar ni copiar las listas de RetroAchievements ni las de RecompLauncher.
- `need` dice qué pide cada uno: un dato de la partida y su mínimo. Los datos los saca su lector (`src/main/savereaders/`). `readers` deja fuera a los juegos cuya partida no apunta ese dato, y `at` es el dato con su fecha.
- Solo se ponen logros que la partida diga de verdad. Si no apunta que se ha terminado la aventura, no hay uno por terminarla.
- **Cómo es la partida** sale del código del port o de otros proyectos que la han documentado: dónde está cada dato, nunca su código. El informe dice de cuáles.
- **El lector comprueba que es una partida de ese juego** (su marca, su tamaño, su suma de control) y que lo que lee tiene sentido. Si no, no cuenta: mejor ninguno que uno falso.
- **Hay que probarlo con partidas de verdad** siempre que se pueda, y una de ellas completa. Las hechas a mano no bastan: el lector de Moonfall Curse fallaba con las de verdad por ocho bytes de cabecera, y el de Leyendas: Z-A, por dar por hecho lo que mide un bloque.
  - Hay quien publica las suyas en GitHub. Se bajan solo para probar: no entran en el repositorio ni se nombra a nadie.
  - Las del usuario solo se leen, en una copia, y no salen de su PC ni se nombran aquí.
  - Si no hay ninguna, queda apuntado en «Falta» del informe.
- **Si un logro no sale ni en una partida completa, se mira en el código.** Que la marca exista no quiere decir que el juego la guarde, y entonces ese logro no se pone. En Majora's Mask, la de entrar en la Luna no se pone nunca. Ship of Harkinian solo escribe que has terminado con su autoguardado, que viene apagado.

**Los ids no cambian una vez publicados** (el del logro, el de la lista y el del perfil): lo conseguido queda guardado con ellos.

**El catálogo llega a los launchers de antes.** La 0.8.0 se salta una lista con un `reader` que no conoce. Los de la 0.7.4 a la 0.7.9 solo entienden `unlocked` como ruta y `list` con `file` y `fields`, y se saltan cualquier otra forma. Un formato nuevo tiene que quedarse fuera igual: que no lo lean mal.

## Límites que no se cruzan

- **Copia del juego.** Nunca se descargan ficheros del juego base, actualizaciones ni keys: los pone siempre el jugador desde su propia copia.
  - Un proyecto cuyo zip trae el código del juego ya traducido y compilado solo entra si lo decide el usuario, aunque lo demás salga de su copia. Decidió que entren TriAevum y Moonfall Curse (2026-12-10), y PokePark Wiicompiled en los dos catálogos (2026-12-20). Otro proyecto así necesita otra vez su decisión.
- **Partidas.** Van solo a repositorios **privados** del usuario (`recomp-launcher-data`).
- **Credenciales.** No se extraen, no se imprimen y no se guardan en claro. Los códigos de un solo uso y las aprobaciones son del usuario. La sesión de GitHub solo va a GitHub: a un Gitea o un Forgejo se le pregunta siempre sin sesión.
- **Juego del usuario.** No se lanza, no se actualiza y no se cambia su configuración sin que el usuario lo decida. Las pruebas de mods se hacen sobre una copia temporal, nunca sobre la carpeta real del juego.
- **Mods.** El código de un mod nunca se permite solo: es siempre una acción explícita del usuario.
- **Antivirus.** Si algún antivirus marca una recomp (VirusTotal, Windows Defender, Smart App Control...), el launcher avisa, pero no la quita: instalarla o no lo decide el usuario.
  - El aviso va en la lista `antivirus` de `catalog/catalog.json`: repositorio, nombre, motivo, enlace a la prueba y fecha. Sus pruebas, en `catalog/antivirus.md`.
  - Cuenta aunque el proyecto diga que es un falso positivo. Si lo dice, el motivo también lo cuenta.
  - El motivo solo lleva hechos que se puedan comprobar: qué antivirus, qué versión y dónde se cuenta.
  - Se ve en la biblioteca, en la ficha, en Descubrir, al añadirla y antes de instalarla («Instalar igualmente»), también en big picture.
  - Para comprobarlo, el fichero marcado no se descarga, no se instala y no se ejecuta.
  - Un aviso solo se quita si lo decide el usuario.
- **Logros de RecompLauncher** (biblioteca «Recomp Achievements», canal `RL_SESSION`). Su licencia exige permiso por escrito para que otro launcher reciba esos mensajes o use sus listas. Hasta tenerlo, solo se leen los ficheros que escribe el propio juego. Los logros que pone el launcher tampoco salen de sus listas (ver «Los logros de cada juego»).
  - Un juego puede mandar a RecompLauncher los mismos logros que guarda en su propio fichero. El usuario decidió que se enseñen los de Breath of the Wild (Savage Wind), Chrono Trigger (Egg of Time), Kid Icarus: Uprising y Age of Calamity (2027-01-01): salen de su fichero y de su código, que es libre, nunca del canal ni de la lista que preparan para RecompLauncher. Otro juego así necesita otra vez su decisión.
- **Jugar en Android (Sunshine).**
  - Solo por la red local: UPnP apagado, solo IPv4 y el panel de Sunshine cerrado fuera de la red. El launcher no abre puertos ni ofrece jugar por internet.
  - Sunshine no se instala solo: «Instalar Sunshine» abre winget en una ventana a la vista (o su página de descargas).
  - Su configuración solo cambia cuando el usuario pulsa «Dejarlo solo en tu red local», y solo esas tres claves. `POST /api/config` sustituye el fichero entero: se manda siempre todo lo demás tal cual.
  - De sus aplicaciones solo se tocan las que llevan la marca `recomp-launcher`.
  - Su usuario se guarda cifrado (`safeStorage`) y su API solo se llama en 127.0.0.1.
  - Al cerrar la sesión de Moonlight, el juego no se cierra: podría perder la partida.
- **Inicio de Windows.** El launcher solo se pone en el inicio de Windows si el usuario lo activa en Ajustes, y solo toca su propia entrada. Las pruebas usan otra, con su perfil en el nombre, y la quitan al acabar.
- **App del usuario.** No se cierra ni se sobrescribe la app empaquetada mientras está abierta (`release\win-unpacked`). `npm run dist` necesita que esté cerrada: se le pide antes.
- **Este repositorio es público** (`Oiress/recomp-launcher`), y sus releases también. No se sube nada privado: ni partidas, ni credenciales, ni datos de la cuenta. Lo privado va a `recomp-launcher-data`.
  - La tarea del índice de releases (`.github/workflows/indice-releases.yml`) solo lee releases públicas y solo escribe en la rama `releases-index`.

## Probar

- `npm run typecheck`: tipos del proceso principal, de la interfaz, de la app Android y de la página web.
- Las piezas sin Electron se prueban con Node directamente (Node 24 ejecuta `.ts`):
  - `src/main/build.ts`: seguimiento de la compilación;
  - `src/main/proctree.ts`: procesos;
  - `src/main/modtopia.ts` y `src/main/achievements.ts`;
  - `src/main/trophies.ts`, los trofeos de PlayStation: `node --import ./tests/ts-resolve.mjs tests/trofeos.mjs`. Con paquetes y `.txt` hechos a mano, nunca con ficheros del juego:
    - el UCP: los idiomas, los paquetes rotos y los nombres repetidos;
    - los metadatos de un `.pkg` de PS5: con nombres y sin ellos, cifrado, de PS4 y con la cabecera mal;
    - dónde se busca la lista (`findTrophyList`): una ruta directa, por dentro de un `.pkg`, un `.zar` (no se abre) y lo que no existe;
    - los ticks (contra la cuenta de .NET), los `.txt` y `.stats.txt` (rotos, varios usuarios), los ocultos, los progresivos y la caché.
  - `src/main/ownachievements.ts` y lo que usa, los logros que guarda el propio juego: `node --import ./tests/ts-resolve.mjs tests/logros.mjs`. Con juegos inventados, nunca con la lista de uno de verdad, y sin salir a internet:
    - las filas del código (`cRows`): comentarios, textos partidos, escapes y llaves con otra cosa dentro;
    - la lista y sus textos, de una tabla, de una expresión, de las metas de TotK, de los cuatro ficheros de Age of Calamity y de un ejecutable de Xbox 360: ids o números repetidos, un texto de menos, un fichero con otra forma;
    - de dónde se lee: la versión instalada, el commit comprobado, un corte a medias y el plazo;
    - lo conseguido, en cada formato, los iconos, la caché (rota, de otra versión, a medias) y el resumen de la biblioteca, que no espera a internet;
    - las entradas del catálogo con `achievements`, también leídas como las lee la 0.7.9.
  - `src/main/savefacts.ts` y `savereaders/`, los logros que pone el launcher: `node --import ./tests/ts-resolve.mjs tests/logros-partidas.mjs`. Con partidas hechas a mano, nunca con una de verdad:
    - cada lector, con una partida nueva, una a medias y una con todo. Con la nueva no sale ningún logro de su lista; con la última, todos;
    - ficheros rotos, cortados y con bytes cambiados: nunca un dato sin sentido, ni se queda colgado;
    - las listas del catálogo: ids y nombres sin repetir, los pasos en orden, y que cada lista y cada lector los usa algún juego;
    - las rutas con `*` y `?`, que una partida que no cambia no se vuelve a leer y que una que el juego tiene bloqueada se lee en cuanto se suelta.
  - `src/shared/earned.ts`, lo conseguido: `node --import ./tests/ts-resolve.mjs tests/conseguidos.mjs`. Apuntarlo (también con varios perfiles), juntarlo con lo de otro PC en cualquier orden, lo que llega roto, lo que se enseña sin el juego y el aviso al conseguir uno.
  - `src/main/inilines.ts`: leer y cambiar una clave de un INI o un TOML. Con un `settings.ini` como el de PokePark (un comentario detrás de cada valor y de algunas secciones): que lee el valor sin el comentario, que al cambiarlo el comentario se queda y que no repite secciones. Y que lo de los demás sigue igual: un `;` o un `#` sin espacio delante es parte del valor, y en TOML no cambia nada;
  - `src/main/assetpick.ts` y `src/main/exekind.ts`: qué fichero de la release se elige y qué es un `setup.exe` (`classifyExe` se prueba con ejecutables hechos a mano; `releaseExeKind`, con releases reales). `releasesOfEntry` (el `releaseTag`), con las releases reales de un repositorio con nocturna (Savage Wind) y de uno con dos juegos (TriAevum, Phantom Tracks).
  - `src/renderer/src/bigpicture/nav.ts`: `fit` y `beats`, a dónde va el foco con cada dirección. Se prueban con cajas medidas en la app.
  - Lo de Descubrir en big picture que no depende de la página: `node --import ./tests/ts-resolve.mjs tests/bigpicture.mjs`.
    - `bigpicture/shelfMath.ts`, las cuentas de la estantería: dónde va cada juego, en cuadrícula y en lista; que solo se pintan los que se ven y los de alrededor del foco, también con miles; dónde cae el foco tras el stick derecho, y que el elegido queda a la vista al cambiar de vista;
    - `bigpicture/catalogList.ts`: buscar sin tildes ni mayúsculas, el orden de las consolas, las del catálogo curado que no están en el público, delante en su consola, y cuándo se enseña el nombre del proyecto;
    - `lib/consoleArt.ts`: que cada consola de `consoles.ts` tiene su propio dibujo. Una consola nueva necesita el suyo.
  - Lo de la biblioteca y Descubrir en el escritorio que no depende de la página: `node --import ./tests/ts-resolve.mjs tests/escritorio.mjs`.
    - `lib/libraryList.ts`: el orden de los juegos y los dos grupos de la barra lateral, con el filtro y la búsqueda;
    - `bigpicture/catalogList.ts`: ordenar por descargas, por novedad y de la A a la Z (lo que no se sabe, al final; con miles, están todos y en su sitio), y que cada juego del catálogo curado se encuentra por su nombre;
    - `lib/format.ts`: los días (`daysAgo`) y las cifras cortas (`shortNumber`).
  - `src/shared/completed.ts`, los juegos completados:
    - los días: `parseDay` (solo los que existen, sin hora), `daysInMonth` y `validCompletionDay` (de 1970 a hoy);
    - `mergeCompleted`: gana el que cambió más tarde, también una marca de quitado; lo que llega roto se ignora y el original no se toca;
    - `completedList` (sin los quitados, del más reciente al más antiguo), `completedByYear` y `completedStats`;
    - los logros: los de ahora si llevas más, si no los de entonces.
  - `src/renderer/src/lib/gamepad.ts`: `padFamily`, el tipo de mando según su nombre (Xbox, PlayStation o Nintendo).
  - `src/shared/forge.ts`: `parseRepoInput` con lo que se pega en Descubrir (enlaces de GitHub, Gitea y Forgejo, aunque apunten a una página de dentro, SSH y «usuario/proyecto»), y `repoUrl`, `forgeName` y `repoLabel`.
  - `src/main/checksums.ts`: `parseSums`, `signatureOk` (con el `SHA256SUMS` y la firma reales de una release de Longshot, y con uno cambiado en un bit) y `expectedSha256` (con clave, sin clave, con el SHA-256 de GitHub).
  - `src/main/util.ts`: `compareReleases`, que ordena las estables por número y una nocturna contra una estable por fecha.
  - `src/shared/savesync.ts`:
    - `versionGap`: los tres primeros números, con `v` delante o sin ella, y nada si una de las dos no tiene números;
    - `labelVersion`: la versión del final de la etiqueta, aunque el nombre del equipo empiece por «v»;
    - `snapshotAssetName` y `parseSnapshotAsset`, ida y vuelta.
  - `src/shared/antivirus.ts`: `antivirusFor`, qué repositorio tiene aviso (sin distinguir mayúsculas, con su servidor, con enlaces que acaban en `.git`), y que la lista del catálogo se lee entera.
  - `src/shared/catalog.ts`: `curatedRecomps` con el catálogo de verdad (con la versión publicada no salen las entradas de `fromLauncher`; con la siguiente, sí), `curatedAndroidGames` (lo mismo con `fromApp` del catálogo de Android; una ficha de ahí con un id de `games` la completa: en `tests/partidas-android.mjs`) y `atLeast` (`0.10.0` va después de `0.9.9`). Importa `./forge` sin extensión: con Node hace falta un `--import` que registre un `resolve` que añada `.ts`.
  - `src/main/shortcutcore.ts`, lo de los accesos directos y del inicio de Windows que no necesita Electron:
    - `parseLaunchArgs`: el último `--rl-play` válido, y nada si es una sesión de Moonlight;
    - `relaunchArgs`, `startupName` y `shortcutCommand`, con comillas en las rutas con espacios;
    - `shortcutFileName`: caracteres prohibidos y nombres reservados de Windows;
    - `icoFromPngs`: la cabecera y dónde empieza cada imagen.

    Importa sin extensión: con el mismo `--import`.
  - `src/shared/releaseindex.ts` y `scripts/release-index.mjs`, el índice de releases:
    - el formato: qué se descarta al leerlo, cuándo es viejo (24 horas, también con los huecos reales entre una vez y otra de la tarea, de `gh run list --workflow indice-releases.yml`) y que `indexedReleases` manda a la API si el índice trae menos de las pedidas y el repositorio tiene más;
    - el script, contra un GitHub falso en 127.0.0.1 (`GITHUB_API_URL`), desde una copia con solo los ficheros del `sparse-checkout` de la tarea y un catálogo de prueba: qué repositorios entran en cada índice, sin borradores, notas solo de las más nuevas, la misma revisión si nada cambia, y que no escribe nada si falla más de un tercio.
      - El GitHub falso no puede vivir en el proceso que lanza el script con `spawnSync`: no contestaría. Usa `spawn`.
      - En Windows, si falla más de un tercio, sale con 0xC0000409 en vez de 1: libuv falla al salir con conexiones de `fetch` abiertas. Tampoco es 0, que es lo que mira la tarea; en ella (Linux) sale con 1;
    - la tarea: que su YAML se lee, cuándo se lanza (tras `linux.yml`, con su nombre exacto, y solo si la lanzó una release y acabó bien), que baja `main` y que su último paso, ejecutado tal cual con bash contra un repositorio local (con `url.<local>.insteadOf` y un `http.proxy` cerrado, para que nada llegue a GitHub), deja un solo commit en `releases-index`.
- **App de verdad, aislada.** Haz `npm run build` y arranca:
  ```
  node_modules\electron\dist\electron.exe . --user-data-dir=<carpeta de prueba> --remote-debugging-port=9333
  ```
  Llévala con `playwright-core` (`chromium.connectOverCDP`) y mira las capturas. Así no se toca el perfil del usuario.
  - **La nube, apagada en el perfil de prueba** (`cloud.enabled: false` y sin `repo` en su `settings.json`). La sesión de GitHub sale de `gh`, así que una prueba con la nube encendida subiría partidas, `data/library.json` y `data/achievements.json` al repositorio real del usuario.
    - Apagada no basta: el botón «Activar con un repositorio privado» de Nube la enciende con esa sesión y sube al momento la biblioteca de prueba. Pasó el 2026-12-29, con un script que pulsaba A sin mirar en qué pantalla estaba.
    - Por eso la app de prueba se arranca sin sesión, con GitHub CLI escondido (ver «El índice de releases, sin sesión de GitHub»), salvo que la prueba la necesite. Entonces, en Nube no se pulsa nada.
  - **La biblioteca, en una carpeta de prueba** (`libraryDir` en su `settings.json`). Sin ella, el perfil nuevo usa `D:\Games\Recomps` si existe `D:\Games` (`defaultLibraryDir`, en `paths.ts`), que puede ser la biblioteca de verdad del usuario: se instalaría encima de sus juegos.
  - **Las entradas de `fromLauncher`** solo salen si la versión de la app es la de su grupo o una más nueva. En la copia de prueba, sube la `version` de su `package.json`.
  - Cierra la app de prueba al acabar: abierta, sigue sincronizando. Cierra solo tus procesos, por su `--user-data-dir` en la línea de órdenes. Nunca todos los `electron.exe`: pueden ser la prueba de otra sesión.
  - **La X no la cierra**: «Seguir en segundo plano» viene activado y solo esconde la ventana. Ciérrala con `rl:quit`. Para ver desde fuera si se ve, `IsWindowVisible` de su ventana, buscándola por el id de su proceso; para pulsar la X, mándale `WM_CLOSE`.
  - **Accesos directos e inicio de Windows, en sitios de prueba.**
    - `RL_SHORTCUT_DIR=<carpeta>` deja los accesos directos en `<carpeta>\Escritorio` y `<carpeta>\Menu Inicio\Recomp Launcher`, no en los del usuario.
    - Con `--user-data-dir`, la entrada del inicio de Windows se llama «Recomp Launcher (<carpeta del perfil>)», y la del launcher de verdad no se toca. Al acabar, mira con `reg query HKCU\Software\Microsoft\Windows\CurrentVersion\Run` que no quede.
    - El juego falso es una copia de `node.exe` con el subsistema de ventanas (ver «Actualización del propio launcher»). Lleva su script en `launchArgs` y sus partidas en `savesOverride`.
    - Abre el acceso directo con `Start-Process <.lnk>` de dos maneras:
      - con el launcher abierto y escondido: vuelve la ventana y arranca el juego;
      - con él cerrado: lo abre y arranca el juego.

      Al cerrar el juego tiene que hacerse la copia de las partidas, también con la ventana escondida.
    - `--rl-startup` arranca sin ventana; sin «Seguir en segundo plano», con ella.
  - **Si otra sesión prueba a la vez** en esta carpeta, no le pises el `out/` ni el puerto CDP.
    - Compila aparte: `npx electron-vite build --outDir <carpeta>\out`.
    - En `<carpeta>` pon `package.json`, `catalog/` y en `node_modules/` las dependencias del proceso principal: `yauzl`, `yazl`, `7zip-bin`, `buffer-crc32` y `pend`.
    - Arranca `electron.exe <carpeta>` con otro puerto (9334).
  - **Big picture, con un mando falso.**
    - Las capturas se hacen con CDP (`Page.captureScreenshot`). El `page.screenshot` de Playwright las recorta mal por el zoom de big picture.
    - El mando se simula así:
      - se sustituye `navigator.getGamepads` por un mando `standard` con el nombre de uno de Xbox;
      - se sustituye `document.hasFocus`;
      - se activa `Emulation.setFocusEmulationEnabled`. Si la ventana no tiene el foco, big picture no hace caso del mando.
    - El mando se lee en cada fotograma. Si la ventana de prueba queda tapada por otras, Chromium le frena los fotogramas y el mando simulado pierde pulsaciones (el teclado no). Arráncala con `--disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling`.
    - Con `bigPicture.startIn: true` en el `settings.json` de prueba, la app arranca ya en big picture.
    - Si la página se cargó sin mando, big picture no lo lee hasta el aviso `gamepadconnected`. Tras sustituir `navigator.getGamepads`, lánzalo: `window.dispatchEvent(new Event('gamepadconnected'))`.
    - Tras pulsar y tras soltar cada botón, espera dos `requestAnimationFrame` de la página: con una espera fija, si la ventana va lenta la pulsación se pierde.
    - Pulsa, espera y suelta en una sola llamada a la página. Con una llamada para cada cosa, si el PC va cargado el botón queda pulsado más de 380 ms y salta la repetición: una pulsación cuenta como dos.
    - En la ficha de un juego sin instalar, el foco empieza en «Instalar»: A lo descarga de verdad (a la biblioteca de prueba). No basta con saber dónde debería estar el foco: si una pantalla tarda o falla, la A cae en otra. Que el script mire antes lo que haría la A (la leyenda y el botón enfocado) y no la pulse si instala, actualiza, prepara o juega.
    - El fondo tiene que ser siempre el del juego elegido, también al pasar a otro y volver enseguida, en la portada y en Completados. El del PC está en `lib/useBackdrop.ts` y el modo Deck tiene el suyo (`Backdrop`, en `deck/Deck.tsx`), que cambia igual: si tocas uno, mira el otro.
    - Sin conexión, Descubrir no da error: enseña solo los juegos del catálogo curado. Para ver el error y «Reintentar», haz que falle `discoverAll` en el `out/main/index.js` de la copia de prueba.
  - **El escritorio, sin que ninguna pulsación haga nada de verdad.** Arranca la app de prueba también con `--inspect=127.0.0.1:<puerto>` y, en su proceso principal, cambia los manejadores de `ipcMain._invokeHandlers`:
    - los que instalan, lanzan, borran, abren o salen a internet (`rl:play`, `rl:install`, `rl:openFolder`, `rl:previewAdd`…), por uno que solo apunta la llamada. Así se comprueba qué hace cada botón, tecla y botón del mando;
    - `rl:getState`, para añadir a lo que contesta lo que haga falta ver: un juego abierto, logros y mods, ninguno instalado, la biblioteca vacía;
    - las tareas y los avisos se mandan a la ventana con `webContents.send('rl:event', …)`.

    Hay que cubrir:
    - la lista con las flechas, Ctrl+F, el filtro y el doble clic; de la lista a la ficha y vuelta, con teclado y con mando;
    - todas las secciones con todos sus botones, y que al cambiar de una a otra la página no salta;
    - las ventanas: el foco entra en ellas, Escape las cierra y el foco vuelve a donde estaba;
    - Descubrir: cada orden, una consola, la búsqueda sin resultados, un enlace, el error y «Reintentar», y volver a donde lo dejaste;
    - el fondo, que es siempre el del juego elegido, también al pasar a otro y volver enseguida (con pausas de 60 a 800 ms). En big picture, igual;
    - ventanas de 1080×680 (la más pequeña) a 3440×1440: las secciones siguen en el centro y nada se sale ni se pisa.
- **Juego falso para la preparación.** Una carpeta con su `recomplauncher.json` y un `recomplauncher.cmd` que imprime `progress <0..1> <texto>`. Hay que cubrir cuatro casos: el normal, una compilación larga, uno que pasa el testigo a otro programa y uno que falla.
  - Y al actualizar: se vuelve a preparar solo con la copia de la otra vez; si ya no está donde estaba, avisa y la ventana de preparar sale rellenada.
- **Repositorios fuera de GitHub, con un Gitea falso** en 127.0.0.1 (el launcher solo usa http en este PC). Imita `/api/v1/repos/<o>/<r>`, `/releases?limit=N` (con `pre-release=false`), `/releases/tags/<tag>`, `/raw/<fichero>` y la descarga de los ficheros de la release.
  - En Descubrir se pega `http://127.0.0.1:<puerto>/<o>/<r>`.
  - Comprueba que ninguna petición lleva credenciales.
  - Ponle varias preliminares más nuevas que la estable, como las nocturnas de Longshot.
  - Publica en las releases un `SHA256SUMS`: uno bueno, y uno con el SHA-256 del zip mal (no se instala).
  - Con `sumsKey` en la entrada (en el `user-catalog.json` del perfil de prueba vale igual), firma su `SHA256SUMS` con una clave de prueba: una firma mala no se instala, ni se hace la copia de seguridad de antes; una buena, sí.
  - Contesta algún 429 (con `Retry-After`) antes de servir un fichero: el launcher espera y lo vuelve a pedir.
  - Al añadir un repositorio, cada fallo dice lo suyo: un 403 con una página (un bloqueo, como el de Cloudflare), un 403 con JSON (pide una cuenta), un 429, un 502, un 404 y una web cualquiera que contesta 200 con una página. Un servidor que bloquea al launcher no se intenta saltar.
- **El índice de releases, sin sesión de GitHub.**
  - Para que la app de prueba vaya sin sesión hay que esconderle GitHub CLI: fuera del `PATH` y con `LOCALAPPDATA` en una carpeta vacía. Con `GH_CONFIG_DIR` vacío no basta: `gh auth token` sigue dando la sesión que guarda Windows.
  - `RL_RELEASE_INDEX=http://127.0.0.1:<puerto>` lleva el índice a un servidor local que imite `releases-status.json` y `releases.json`, con ETag. Solo vale para localhost.
  - Las consultas a la API no se hacen de verdad: gastarían el cupo sin sesión de la conexión, que es también el del móvil. Sin empaquetar, `NODE_OPTIONS=--require <fichero>` carga un `fetch` que las apunta y contesta 403 con `x-ratelimit-remaining: 0`. Así se ve cuántas haría.
  - Hay que cubrir:
    - con el índice al día, ninguna consulta a la API al abrir ni con «Buscar novedades», y en la biblioteca la versión inventada del índice;
    - Versiones y «Buscar ahora» preguntan a GitHub y, si no contesta, enseñan lo del índice;
    - al volver a abrir, solo se pide el estado; con otra revisión, el índice con su ETag (un 304 vale);
    - con un estado de hace 10 horas o de 23, el índice se usa; con uno de hace más de 24, no, y cada juego pregunta a la API;
    - la app empaquetada, donde `NODE_OPTIONS` no vale: la búsqueda automática del launcher ve la versión del índice, y la descarga va por el enlace público y sin credenciales.
  - En la app del móvil, ver «El índice de releases» en el «Probar» de Android.
- **Avisos de antivirus, con un repositorio falso.** Nunca se pulsa «Instalar» en una recomp marcada de verdad, ni se abre su vista previa al añadirla: esa vista lee la cabecera de su `setup.exe`.
  - En el `catalog/catalog.json` de la copia de prueba, apunta en `antivirus` un repositorio del Gitea falso y otro de verdad.
  - El falso cubre la pregunta antes de instalar (cancelar no descarga nada; «Instalar igualmente» sí), la de Versiones y la vista previa al añadirlo.
  - Con el de verdad solo se mira: la marca en la lista de la biblioteca, la ficha y Descubrir, también en big picture.
  - Si el aviso le llega al falso cuando ya está instalado, sale una vez al abrir y no vuelve tras reiniciar. Si se instaló aceptando la pregunta, no sale.
  - Lo ya visto se guarda en el `localStorage`. Cierra la app de prueba con `rl:quit`, como «Salir»: si se mata el proceso, Chromium pierde lo último que se guardó y el aviso se repite.
- **Logros del propio juego, con un Phantom Tracks de mentira.** Una carpeta con `portable.txt`, un `PhantomTracks.exe` que no es un programa y su `achievements.txt` en `data\games\ph\saves`; en el `library.json` del perfil de prueba, su `tag`. Sin `portable.txt` leería los de `%APPDATA%\PhantomTracks`, que pueden ser los de verdad. Nunca se pulsa «Jugar».
  - La lista se lee de su repositorio público.
  - Los fallos de red, con un juego en el Gitea falso, que contesta `/raw/<fichero>?ref=<etiqueta>`: sin la lista, la pestaña dice cuántos llevas y por qué falta, y «Volver a leer» la trae cuando vuelve.
  - Al volver a abrir, la lista sale de `cache\achievements` del perfil, sin pedir nada.
  - En big picture, las listas de logros se recorren con el stick derecho, no con la cruceta: el mando falso necesita `axes[3]`.
- **Logros del launcher y lo conseguido en la nube, con dos PCs falsos y un GitHub falso** en 127.0.0.1, nunca con la cuenta del usuario. Un `arranque.cjs`, que hace de `main` en el `package.json` de la copia de prueba, cambia `fetch` para que `api.github.com` y `uploads.github.com` vayan al falso, con un token inventado, y pone `appData` y `documents` en carpetas de prueba. GitHub CLI, escondido. El falso imita `/user`, el repositorio privado, `contents/data/<fichero>` (con su `sha`; el contenido de más de 1 MB llega vacío y se pide a `git/blobs`) y las releases.
  - El juego es una copia de `node.exe` que cambia la partida por otra, hecha a mano, y se cierra.
  - Hay que cubrir:
    - al cerrar el juego, el aviso con los nuevos, y que quedan en `achievements.json` del perfil y en `data/achievements.json`;
    - la primera vez que se lee un juego, los que ya tenía: sin aviso y sin fecha;
    - borrar la partida, empezar otra, restaurar una copia y desinstalar el juego: lo conseguido sigue ahí;
    - los dos PCs, cada uno con lo suyo y sin conexión: al volver, los dos tienen lo de los dos, con la fecha más antigua;
    - un 409 al subir (el otro PC ha subido antes), un fichero roto en la nube y sin conexión: no se pierde nada;
    - el catálogo nuevo en las versiones publicadas: la biblioteca se lee entera y solo salen los logros que ya sabían leer.
- **Jugar en Android, con un Sunshine falso.** Nunca contra el Sunshine de verdad del usuario sin preguntarle: le cambiaría la configuración y las apps de Moonlight.
  - `src/main/remotecore.ts` y `src/main/sunshine.ts` se prueban con Node contra un servidor en 127.0.0.1 que imite la API de Sunshine:
    - Basic auth; sin usuario, 307 a `/welcome`, y `POST /api/password` funciona sin auth;
    - `POST /api/config` sustituye el fichero entero, y `POST /api/restart` lo deja unos segundos sin contestar;
    - `POST /api/apps` guarda el JSON tal cual (con la marca), `index` -1 añade y luego ordena por nombre; `DELETE /api/apps/<i>`;
    - `/api/pin` (GET, POST y DELETE), `/api/clients/list`, `/api/clients/unpair` y `/api/virtual-input/status`.
  - En la app, `RL_SUNSHINE_URL=http://127.0.0.1:<puerto>` la lleva a ese Sunshine falso. Solo vale para localhost.
  - La sesión se prueba como la abre Sunshine: su `detached` y el `undo` de `prep-cmd`, con `cmd /d /s /c "<línea>"`.
    - Con el launcher abierto, la segunda instancia sale y el launcher entra en Big Picture (y abre el juego si lleva `--rl-play`).
    - Con el launcher cerrado, `--rl-remote=start` lo abre y `--rl-remote=end` sale sin abrir nada.
- **Actualización del propio launcher.**
  - `src/main/updatecore.ts` se prueba con Node: elegir el zip, las comillas de Windows, el script que instala y cómo se arranca.
    - `startFailed` y `sameFailedUpdate`: qué resultado cuenta como «no arrancó» (otros fallos al instalar, no) y si la release trae el mismo fichero que no arrancó (con el SHA-256 de GitHub, o con el id si no lo da).
    - El arranque se prueba lanzándolo de verdad (`spawn` y luego `starterScript`), con rutas con espacios, comillas, `&` y `%`.
    - El instalador tiene que seguir vivo cuando sale quien lo lanzó.
    - Un PowerShell lanzado con `spawn({ detached: true })` no tiene consola y sale con 0 sin hacer nada. Por eso se arranca en dos pasos.
    - El script que instala (`APPLY_SCRIPT`) se prueba con launchers falsos:
      - son copias de `node.exe` llamadas `Recomp Launcher.exe`, con el subsistema de ventanas (2 en la cabecera PE, donde `node.exe` lleva 3) para que no abran consolas;
      - corren un script que reciben como primer argumento y hacen lo que diga el `resources\app.asar` de su carpeta (un JSON): arrancar y escribir el aviso, quedarse colgado con un hijo suelto o cerrarse sin avisar. Tras volver atrás, se portan como la anterior;
      - `-StartTimeout` y `-OthersTimeout` acortan los plazos.

      Casos:
      - la buena: instala, la abre con los mismos argumentos y borra `updates`;
      - la colgada: cierra ese proceso y su hijo, y la instalación queda byte a byte como estaba, sin lo que añadió;
      - la que se cierra sola: vuelve sin esperar el plazo;
      - otro abierto a mano desde la misma carpeta: no lo cierra, lo espera y luego vuelve;
      - un fichero que no se puede leer: sin copia no se toca nada;
      - uno que no se puede escribir: robocopy falla y vuelve atrás.
  - De punta a punta, sin tocar GitHub:
    1. Haz una copia vieja: `npx electron-builder --win dir -c.extraMetadata.version=0.1.0 "-c.directories.output=<carpeta temporal>"`.
    2. Haz el zip nuevo con `npm run release -- --solo-zip`.
    3. Haz otro roto, como el de la 0.5.1:
       - `npx electron-builder --win zip --publish never --config <fichero>`, con la configuración de `package.json`, `"!**/node_modules/pend/**"` en `files` y otra versión en `extraMetadata`;
       - mira con `@electron/asar` (`listPackage`) que de verdad le falta `pend`.
    4. Monta un servidor local que imite `/repos/<repo>/releases/latest` y sirva esos zips. Que se pueda cambiar cuál es la última.
    5. Arranca la copia vieja con `RL_UPDATE_FEED=http://127.0.0.1:<puerto>`. Solo vale para localhost y no manda la sesión de GitHub.
       - Ábrela fuera del job de la terminal, como la abriría el usuario: con `Invoke-CimMethod Win32_Process Create` y un `.cmd` que ponga la variable.
       - Si la terminal mata su árbol de procesos al acabar, se lleva también al instalador.

    Comprueba:
    - con la buena: que descarga, que instala al reiniciar, que vuelve a abrirse ya actualizada y que limpia `updates`;
    - con la rota:
      - que su proceso sigue vivo con el aviso de Electron y, al minuto, se cierra;
      - que la instalación queda como estaba (el SHA-256 de cada fichero);
      - que la anterior se abre con los mismos argumentos y avisa «No se pudo instalar la X (no arrancó). Sigues con la Y.»;
      - que luego no la vuelve a ofrecer sola, ni al abrir ni tras reiniciar, y que Ajustes → «Buscar ahora» sí la ofrece, con su aviso;
      - que si la release cambia su zip por otro (otro id y otro SHA-256 en el feed), la ofrece sola otra vez, y que al instalarla se borra `launcher-update.json`;
    - lo que hizo el instalador, en `logs\actualizacion.log` del perfil de prueba;
    - el aviso a través de otra instancia: con la app de prueba abierta, abre otra igual (el mismo ejecutable y `--user-data-dir`) con `RL_UPDATE_SIGNAL=<perfil>\updates\arrancado.txt`. Sale enseguida, y la que estaba abierta escribe el fichero.

## Publicar una versión

1. Sube `version` en `package.json` y escribe su apartado `## <versión>` en `CHANGELOG.md`, en llano: es lo que el launcher enseña al avisar. Si ya hay un apartado `## Próxima versión` (lo que se ha ido apuntando sin subir la versión), ese pasa a ser el de la versión: `npm run release` solo busca `## <versión>`.
2. Haz commit y push. `npm run release` se niega si hay cambios sin guardar o si el commit no está subido.
3. Ejecuta `npm run release`:
   - compila en `release/publish`, nunca en `release\win-unpacked`;
   - de `out/` solo empaqueta lo del PC (`main`, `preload` y `renderer`): lo demás que haya ahí, como la app Android compilada antes, no entra;
   - comprueba que el `app.asar` lleva todas las dependencias de producción de `package-lock.json`, también las de las dependencias (`scripts/packdeps.mjs`). Si falta una, el launcher no arranca y tampoco puede actualizarse solo;
   - crea la release `v<versión>` con `RecompLauncher-<versión>-win-x64.zip` y esas notas;
   - GitHub publica el SHA-256 del zip, y el launcher lo comprueba al descargar.

Si publicas desde una copia aparte (un worktree), copia en ella `node_modules` de verdad. Con un enlace (junction), electron-builder deja fuera `pend` y `buffer-crc32`.

Los launchers la ven al abrir, o en 6 horas como mucho. Ajustes → «Buscar ahora» la busca al momento. Al publicarla se lanza también la tarea del índice de releases, así que los launchers sin sesión la ven igual: en unos minutos ya está en el índice (en Linux, cuando su tarea le ha añadido el AppImage).

Si una versión no arranca en el PC de alguien, su launcher vuelve solo a la que tenía y lo avisa (ver `selfupdate.ts` en «Dónde está cada cosa»). Pero quien instala es la versión que ya tienes: desde la 0.5.2 o antes se instala sin esa vuelta atrás. Prueba el zip (`--solo-zip`) antes de publicar.

La página web enseña la versión nueva sola, cuando esa tarea acaba (ver «Página web»).

El AppImage de Linux no lo hace `npm run release`. Al publicarse la release, la tarea de Linux (`.github/workflows/linux.yml`) lo compila desde esa etiqueta, lo prueba y lo sube, unos 15 minutos después; si sus pruebas fallan, no lo sube. Mientras no está, los launchers de Linux ven la versión nueva pero no la pueden instalar, y la vuelven a mirar en la siguiente búsqueda.

## Dónde está cada cosa

- `src/main/`
  - `launcher.ts`: lanzar y preparar, con barra de progreso y espera del testigo. Tras actualizar, `prepareAfterUpdate` vuelve a preparar solo con la copia que se eligió la otra vez;
  - `build.ts` y `proctree.ts`: compilación y procesos;
  - `manifest.ts`: el formato `recomplauncher.json`;
  - `config.ts` e `inilines.ts`: los ajustes de cada juego, en su INI, TOML o JSON. `inilines.ts` lee y cambia una clave línea a línea, sin tocar comentarios, orden ni claves desconocidas; en un INI, un «;» con un espacio delante es un comentario, como en inih. No depende de Electron;
  - `catalog.ts`: catálogo curado, la lista de Descubrir y añadir un repositorio. Descubrir enseña el catálogo público de recomplauncher.com, menos los proyectos que esa web da por desaparecidos (`project_gone`), y los del curado que esa web no tiene. Al añadir un repositorio del curado (uno que quitaste), vuelve su entrada del catálogo. La lista va entera de una vez (`discoverAll`), con lo justo de cada juego (también sus descargas y el día de su primera versión), y cada interfaz la busca, la reparte y la ordena. Las del curado que esa web no tiene van con `unlisted`: no se sabe cuánto se descargan, y el día de su primera versión sale del índice de releases. Al leer el catálogo pone a cada entrada su aviso de antivirus, si lo tiene; también en Descubrir y al añadir. Un repositorio que añadiste desde Descubrir y que luego entra en el catálogo curado, con el mismo id, se ve con la entrada del catálogo (`allEntries`). Las de `fromLauncher` entran solo desde la versión de su grupo (`curatedCatalog`);
  - `releases.ts`, `cloud.ts`, `modtopia.ts`, `achievements.ts`;
  - `trophies.ts`: los trofeos de PlayStation que guarda el propio juego (Astro Bot), para las entradas con `trophies`.
    - La lista, los textos y los iconos salen del `trophy00.ucp` de la copia, también de los metadatos de un `.pkg` si no van cifrados. Lo conseguido, de sus `.txt` y `.stats.txt`.
    - `mods.ts` los usa en lugar de Community Achievements, y la pestaña de logros pasa a llamarse «Trofeos», con el grado de cada uno.
    - No depende de Electron: los iconos se achican en `mods.ts`, con `nativeImage`;
  - `ownachievements.ts`: los logros de las entradas con `achievements`, los del juego y los del launcher. Solo lee.
    - La lista de los del juego está en su código, que es público. Se baja sin tu sesión, de la versión instalada, y queda en `cache\achievements` del perfil. Con otra versión del juego se vuelve a leer; sin conexión, vale la que había.
    - La biblioteca no espera a esa descarga: la pide mientras tanto y se pone al día al llegar.
    - Tampoco depende de Electron, ni lo que usa. Los iconos se achican en `mods.ts`, como los de los trofeos;
    - `ownsets.ts` pasa de lo que dice el catálogo a las rutas de este equipo, y deja fuera lo que no sabe leer;
    - `ownlists.ts` (con `csource.ts`) lee la lista del código del juego, y `xdbf.ts`, la de un ejecutable de Xbox 360;
    - `ownprogress.ts` lee lo conseguido en cada formato;
    - `savefacts.ts` lee las partidas para los del launcher, con un lector por juego en `savereaders/`: `zelda.ts`, `mario.ts`, `pokemon.ts` y `more.ts`. Una que no ha cambiado no se vuelve a leer;
  - `earned.ts`: apunta lo conseguido cada vez que se leen los logros, sean de donde sean, y lo junta con lo de la nube (ver `src/shared/earned.ts`). Al cerrar un juego, `launcher.ts` avisa de los nuevos;
  - `releaseindex.ts`: el índice de releases en el PC (ver `src/shared/releaseindex.ts`).
    - Sin sesión de GitHub, las versiones de los juegos del catálogo y las del launcher salen de él, sin gastar las 60 consultas por hora. Con sesión se pregunta a la API como siempre, y al índice si no contesta.
    - Al instalar, en Versiones (por las notas) y con «Buscar ahora» se pregunta a GitHub: el índice puede ir horas por detrás (ver la tarea, en `scripts/release-index.mjs`).
    - Sin sesión, el catálogo se baja de raw.githubusercontent.com, y la versión nueva del launcher, por su enlace público;
  - `saves.ts`: las copias de partidas. Al restaurar, una entrada que la copia no trae no se vacía: puede venir del móvil, que no la tiene;
  - `forge.ts`: repositorios en un Gitea o un Forgejo (Codeberg, git.magicbean.dev…). Su API, `/api/v1`, contesta las releases con los mismos campos que GitHub. Se le pregunta siempre sin sesión;
  - `checksums.ts`: el SHA-256 con que se comprueba lo descargado. Puede ser el de GitHub o el del `SHA256SUMS` de la release; si el catálogo da `sumsKey`, solo el de ese fichero firmado. `download.ts` espera y lo vuelve a pedir si el servidor contesta 429;
  - `assetpick.ts` y `exekind.ts`: qué fichero de la release se descarga. Con `releaseTag`, solo de las releases de ese juego. Un `.exe` con «setup» o «installer» en el nombre solo se elige si ninguna release trae otra cosa para Windows. Antes de descargarlo se mira qué es (solo la cabecera, con peticiones Range): un programa, como el de ssrecomp, que compila el juego con tu copia, se instala tal cual; un instalador (NSIS, Inno Setup, WiX, autoextraíble), no, y se explica;
  - `selfupdate.ts` y `updatecore.ts`: versiones nuevas del propio launcher (buscar al abrir, descargar, instalar al reiniciar). Si la nueva no arranca, se vuelve sola a la anterior:
    - el instalador (`APPLY_SCRIPT`, un PowerShell aparte) guarda antes en `updates\copia-anterior` todo lo de la instalación que la nueva sustituye, y apunta lo que añade. Sin esa copia no instala:
      - el ejecutable y el `app.asar` van juntos: el ejecutable lleva la huella del asar;
      - con otro Electron cambian también sus DLL, sus `.pak` y `locales`;
    - abre la nueva con `RL_UPDATE_SIGNAL` y espera a que escriba `updates\arrancado.txt`:
      - la nueva lo escribe cuando ya se ve su ventana y la interfaz ha pedido sus datos (`launcherStarted`);
      - si se encuentra otra instancia abierta, le pasa el encargo (`additionalData` del candado de instancia única), y avisa esa;
      - no basta con ver el proceso: con un error al cargar, Electron enseña «A JavaScript error occurred in the main process» y el proceso sigue vivo, sin ventana;
    - si el aviso no llega en 60 s, o la nueva se cierra sin darlo:
      - cierra ese proceso, solo ese (por su id, con sus hijos);
      - deja la instalación como estaba y abre la anterior con los mismos argumentos;
      - en `resultado.txt` queda «no arrancó»;
      - si hay otro launcher abierto desde la misma carpeta, no lo cierra: lo espera;
    - la versión que no arrancó no se ofrece sola otra vez:
      - se apunta en `launcher-update.json` del perfil, con su fichero (id y SHA-256, de `updates\instalando.json`);
      - solo sale si la buscas en Ajustes → «Buscar ahora», y la ventana avisa de que la última vez no arrancó;
      - vuelve a ofrecerse sola si sale otra versión o si en la release cambian el zip por otro;
      - el apunte se borra cuando ya tienes esa versión o una más nueva;
    - al volver a abrirlo, con la nueva o con la anterior, van los mismos argumentos menos los de una sola vez (`relaunchArgs`: `--rl-play`, `--rl-remote` y `--rl-startup`). Así no vuelve a lanzar un juego;
    - lo que hizo, paso a paso, queda en `logs\actualizacion.log`;
    - `RL_UPDATE_SIGNAL` y `arrancado.txt` son un contrato con los launchers ya instalados: si una versión deja de escribirlo, todos vuelven a la anterior;
  - `rawfs.ts`: el `fs` sin asar (`original-fs`). Lo que pueda ser un `.asar` se escribe, se mira y se borra con él: el `fs` normal de Electron lo trata como un paquete (`Invalid package`, `EBUSY`);
  - `remote.ts`, `remotecore.ts` y `sunshine.ts`: jugar en Android (Sunshine y Moonlight). `remotecore.ts` (las apps de Moonlight, solo red local, argumentos `--rl-remote`) y `sunshine.ts` (su API) no dependen de Electron;
  - `background.ts`: seguir en segundo plano y abrir al iniciar Windows.
    - Con «Seguir en segundo plano» (Ajustes, activado de serie), la X esconde la ventana. El launcher sigue junto al reloj y hace la copia de las partidas al cerrar el juego, y sus avisos salen como avisos de Windows.
    - «Salir», en el menú de su icono, pregunta antes si hay un juego abierto o una tarea en marcha.
    - La entrada del inicio de Windows (la clave `Run` del usuario) lo abre con `--rl-startup`: sin ventana si sigue en segundo plano. Solo cuenta como activada si abre este mismo launcher, no otra copia ni una carpeta de antes;
  - `shortcuts.ts` y `shortcutcore.ts`: el acceso directo de cada juego (Gestionar → «Acceso directo»).
    - Abre el launcher con `--rl-play=<id>`. Si ya está abierto, la segunda instancia se lo pasa, y la interfaz lo juega con el flujo normal (nube, preparar…).
    - Su icono es un `.ico` hecho con el icono del juego o con su carátula, en `icons\` del perfil.
    - Un acceso directo que no es nuestro y se llama igual no se pisa: el nuestro va con otro nombre.
    - `shortcutcore.ts` no depende de Electron;
  - `invocation.ts`: cómo se arranca este launcher (ejecutable, app y perfil). Lo usan los accesos directos, el inicio de Windows y las apps de Moonlight;
  - `assets/`: imágenes que viajan con la app, como la portada de «Recomp Launcher» para Moonlight y el icono junto al reloj (`tray-16`, `-24` y `-32`). Se importan con `?asset`. Lo que esté fuera de `src/` no se empaqueta.
  - `bigpicture.ts`: la ventana en big picture. Pone la pantalla completa y un zoom que deja la interfaz en 720 px lógicos de alto, sea cual sea la pantalla;
  - `browse.ts`: lo que enseña el explorador de archivos de big picture (sitios, unidades con su espacio libre y carpetas). Solo lee nombres, tamaños y fechas, nunca el contenido;
- `src/shared/`:
  - `types.ts` y `consoles.ts` (consolas, marcas y orden de Descubrir);
  - `forge.ts`: dice dónde vive el repositorio de un juego (`host`, sin él GitHub), lee los enlaces pegados y da sus enlaces y nombres;
  - `antivirus.ts`: qué repositorio tiene aviso de antivirus;
  - `catalog.ts`: qué entradas del catálogo curado sabe usar cada versión del launcher (`fromLauncher`) y de la app Android (`fromApp`);
  - `savesync.ts`: el formato de las copias de partidas, el mismo en el PC y en el móvil. Da sus nombres y etiquetas, la huella, cuál es más nueva y el aviso de versión.
  - `releaseindex.ts`: el formato del índice de releases, el mismo en el PC y en el móvil. Las releases de cada juego de los dos catálogos y las del launcher, en un fichero que no gasta consultas a la API.
  - `completed.ts`: los juegos completados, con el día y lo de entonces (versión, horas y logros).
    - Van en `library.json` y, con la biblioteca, a la nube (`data/library.json`).
    - Al juntar gana el cambio más nuevo. Quitar uno deja una marca (`removed`), para que no vuelva con una copia vieja.
    - Siguen ahí aunque se quite el juego de la biblioteca.
  - `earned.ts`: los logros y trofeos conseguidos, apuntados aparte de la partida.
    - Van en su propio fichero, `achievements.json` del perfil y `data/achievements.json` en la nube. En `library.json` no: los launchers hasta la 0.6 lo reescriben sin lo que no conocen.
    - Lo apuntado no se quita nunca: ni al borrar la partida, ni al desinstalar el juego, ni al juntarlo con otro PC. De cada uno vale la fecha más antigua.
    - Si el juego no dice cuándo se consiguió, lleva la fecha de la partida en la que apareció. Los que ya estaban la primera vez que este PC lee el juego, o al restaurar una copia, se quedan sin ella.
- `src/renderer/src/`:
  - `App.tsx`: el armazón. Lleva la vista, el juego elegido, la sección abierta de su ficha y las ventanas, y en el escritorio atiende al teclado y al mando. La cruceta hace lo mismo que las flechas donde está el foco; si nadie las usa, pasa al control siguiente;
  - vistas del escritorio:
    - `Library.tsx`: la biblioteca, al estilo de Steam. A la izquierda, tus juegos (`Sidebar`), con su buscador, el filtro Todos/Instalados y «Completados»; el elegido lleva su propio arte de fondo. A la derecha, su página (`GamePage`): la portada, la barra de jugar con sus datos, el aviso de antivirus y las secciones de su ficha. Detrás, su imagen, que se apaga al bajar. Su estilo, en `styles/library.css`. La lista, en `lib/libraryList.ts`;
      - las consultas de contenedor (`container-type`) no van en `.gp`, que es quien se desplaza: Chromium la devuelve arriba del todo cuando cambia lo de dentro;
    - `Discover.tsx`: Descubrir. Arriba, la barra de consolas, que se desplaza con la rueda o con las flechas; debajo, sus juegos en una cuadrícula que solo pinta los que se ven, con las cuentas de `shelfMath.ts`. Se ordena por descargas, por novedad (el día de la primera versión) o de la A a la Z. El mismo campo busca y añade un enlace. Mientras el launcher siga abierto, recuerda dónde estabas. Su estilo, en `styles/discover.css`;
    - Nube, Android (`Remote.tsx`) y Ajustes;
  - componentes:
    - `Chrome.tsx`: la barra de arriba del escritorio, con las secciones en el centro exacto. Si no caben, los botones de los lados se quedan en su icono;
    - `GameSheet.tsx`: las secciones de la ficha. `gameTabs` dice cuáles tiene cada juego; `GameSections` las pone en la página del escritorio, y big picture usa las mismas en su menú. Al recorrer la lista deprisa no se cargan hasta que te paras;
    - `PrimaryAction.tsx`: el botón principal de un juego (Jugar, Preparar, Instalar…) o su progreso, el mismo en las dos interfaces;
    - `ui.tsx`: las piezas comunes. `Modal` se queda con el foco mientras está abierta y lo devuelve a donde estaba (en big picture lo hace `nav.ts`);
    - `BuildProgress.tsx` es la barra de compilación; `Antivirus.tsx`, el aviso de antivirus, la marca de las carátulas y la pregunta antes de instalar; `Completed.tsx`, los completados: la vitrina de la biblioteca, el sello de las carátulas, la ventana del día y la celebración (`lib/celebrate.ts`), con su estilo en `styles/completed.css`;
  - `lib/useDiscoverList.ts`: la lista de Descubrir para las dos interfaces. Se pide una vez y se guarda mientras el launcher siga abierto;
  - `lib/useBackdrop.ts`: la imagen de fondo del juego elegido, con su fundido, también para las dos;
  - `lib/useRemote.ts`: al empezar una sesión de Moonlight entra en Big Picture y abre el juego pedido; al acabar, sale.
  - `bigpicture/`: big picture, la interfaz para la tele y el mando.
    - `BigPicture.tsx`: el armazón. Lleva la sección abierta (con LB/RB), la leyenda de botones y las capas, y atiende al mando, al teclado y al ratón. Detrás de todo pone el fondo del juego elegido (`Backdrop`): el de la fila, el de Completados o, más apagado, el de su ficha.
    - `TopBar.tsx`: la barra de arriba, igual en todas las pantallas: tu cuenta, las secciones en el centro exacto, y la conexión, la batería y la hora. Si pasa algo, un solo botón con lo más importante (el juego abierto, una tarea o la versión nueva), porque en 16:10 (la Steam Deck) no cabe más; la guía lo enseña todo.
    - `nav.ts`: el foco.
      - Se mueve por la pantalla con las reglas de Android (`fit` y `beats`).
      - Cada capa devuelve el foco a donde estaba al cerrarse.
      - Cada grupo recuerda dónde estabas.
      - Si desaparece lo que lo tenía, se queda en el contenido (`data-nav-main`). Si ahí no hay nada porque está cargando, espera en la sección abierta de la barra y entra cuando lo haya.
      - Con `data-nav-wall="x"`, izquierda y derecha no salen de esa fila (la de la portada, las de cada año en Completados, las de Descubrir y la barra).
      - Con `data-nav-speed`, el stick derecho desplaza más deprisa (las listas de Descubrir).
    - `keys.ts`: lo que hace cada botón donde está el foco (`useBindings`). Sirve a la vez para actuar y para la leyenda. Con `data-bp-keys` en la raíz de una pantalla, sus botones valen también con el foco en la barra de arriba.
    - Pantallas:
      - `Home.tsx`: la portada, como el menú HOME de la Switch (la fila de carátulas, las mismas que en el escritorio, centrada en la pantalla y con el nombre del elegido encima), y la pantalla de Completados;
      - `GamePage.tsx`: la ficha, con un menú a la izquierda como el de Xbox;
      - `Discover.tsx`: Descubrir. «Todos los juegos» y «Por consola» (LT y RT), en cuadrícula o en lista (pulsar el stick derecho). Se apoya en dos piezas que usa también el modo Deck de la app Android:
        - `Shelf.tsx`, una estantería que solo pinta lo que se ve: son más de tres mil juegos. Sus cuentas, en `shelfMath.ts`;
        - `catalogList.ts`: buscar, repartir por consolas y ordenar. También la usa el escritorio;
      - `Guide.tsx`: la guía;
      - `Menu.tsx`: el menú de opciones;
      - `Keyboard.tsx`: el teclado en pantalla;
      - `FileBrowser.tsx`: el explorador de archivos.
    - `Glyph.tsx`: los botones de cada mando, o las teclas.
    - `sounds.ts`: los sonidos, sintetizados al momento.
    - Las vistas, las pestañas de la ficha y los diálogos de escritorio se usan dentro tal cual. Lo que se añada ahí tiene que poder usarse con el mando: un botón, no solo un `title` o un clic derecho.
    - Los textos, los justos. Big picture esconde el título de cada vista (`.page__head`) y lo que lleve la clase `only-desk`: las explicaciones que solo hacen falta en el escritorio.
  - `components/ConsoleIcon.tsx` y `lib/consoleArt.ts`: el dibujo de cada consola, en un solo color. Son dibujos nuestros, no logotipos.
  - `lib/gameActions.ts`: las acciones de un juego que piden confirmación (forzar cierre, desinstalar y quitar). Son las mismas en la ficha de escritorio y en big picture.
  - `lib/gamepad.ts`: lee el mando (repetición al mantener, sticks y tipo de mando).
  - `styles/bigpicture.css`: el estilo de big picture, como el menú HOME de la Switch con el tema negro. Va sobre un lienzo de 720 px, con margen de seguridad para la tele y el foco en el marco cian de la Switch.
- `scripts/inspect-repo.mjs`: inspección de un repositorio (paso 1 de la regla).
- `scripts/release.mjs`, `scripts/packdeps.mjs` y `CHANGELOG.md`: publicar una versión (ver «Publicar una versión»).
- `scripts/release-index.mjs` y `.github/workflows/indice-releases.yml`: el índice de releases.
  - La tarea está programada cada cuarto de hora, pero GitHub la lanza cuando puede: en diciembre de 2026, cada 2 a 11 horas (14 la primera vez). Por eso los launchers aceptan un índice de hasta 24 horas (`RELEASE_INDEX_MAX_AGE`). Además se lanza:
    - cuando cambia el catálogo en `main`: un juego nuevo del catálogo entra solo;
    - cuando se publica, se retira, se cambia o se borra una release del launcher: los launchers sin sesión ven la versión nueva enseguida;
    - cuando la versión para Linux (`linux.yml`) acaba bien en una release: le ha añadido el AppImage unos minutos después, y esa subida, hecha con el `GITHUB_TOKEN`, no lanza ninguna tarea. Las de cada push a `main` salen como saltadas.
  - Lee siempre el catálogo de `main`, también cuando la lanza una release (si no, cogería el de su etiqueta).
  - No se vuelve a lanzar sola con `workflow_dispatch`: para esperar entre una vez y otra habría que tener un runner ocupado todo el día, y sin esperar sería un bucle.
  - Lo deja en la rama `releases-index`, en tres ficheros: `releases-status.json` (cuándo y qué revisión), `releases.json` (todos) y `releases-android.json` (los del catálogo de Android y el launcher).
  - GitHub apaga las tareas programadas de un repositorio público tras 60 días sin actividad. Entonces el índice se queda viejo y, al día, los launchers vuelven a preguntar a la API; se vuelve a encender en la pestaña Actions del repositorio.
- `catalog/catalog.json` y `catalog/inspecciones/`: catálogo curado y un informe por juego. `catalog/antivirus.md`: las recomps con aviso de antivirus y sus pruebas.
- Lo de Linux: ver «Dónde está cada cosa» en «Versión para Linux».
- Lo de la página web: ver «Dónde está cada cosa» en «Página web».

## Versión para Linux

Es la misma app, empaquetada como AppImage (`RecompLauncher-<versión>-linux-x86_64.AppImage`), y vale también para la Steam Deck. De cada juego instala la versión para Linux, si su release la trae, y si no, la de Windows, que abre con Proton. Jugar en Android con Sunshine solo está en Windows: en Linux no sale.

- **Qué fichero se instala** (`pickLinuxAsset`, en `src/main/platformcore.ts`): un AppImage, un `.tar.*` o un `.zip` de Linux x86_64, o su variante sin AVX2 si la CPU no lo tiene. Los Flatpak, los `.deb` y los de ARM no se eligen.
  - Un zip con un solo `.tar.*` dentro, como el de Zelda 64, se abre hasta el final.
  - Los enlaces simbólicos de un zip se rehacen si apuntan dentro de la carpeta del juego (`safeLinkTarget`, en `archive.ts`); los demás no se crean. En Windows siguen siendo ficheros de texto.
  - Un AppImage se deja tal cual, con el nombre de la release. El `recomplauncher.json` que lleve dentro no se lee: lo que haga falta va en `linux.manifest`.
- **Carpetas:** `{config}` es `~/.config` y `{local}`, `~/.local/share` (o lo que digan `XDG_CONFIG_HOME` y `XDG_DATA_HOME`). Con Proton, las del prefijo del juego.
- **Proton** (`platform.ts` y `platformcore.ts`):
  - el de Steam (en todas sus bibliotecas), los de `compatibilitytools.d` (GE-Proton) y los de las carpetas que se añadan en Ajustes. En Ajustes se elige cuál usar; si no, el estable más nuevo de Steam;
  - cada juego tiene su prefijo, en `~/.local/share/recomp-launcher/proton/<id>`, y ahí quedan sus partidas;
  - se abre con `proton waitforexitandrun`, `STEAM_COMPAT_DATA_PATH`, `STEAM_COMPAT_CLIENT_INSTALL_PATH` y `SteamAppId=0`. Un `.cmd` va por `cmd /c`.
- **Los AppImage de los juegos** (`appImageMounts`) se montan si hay `/dev/fuse`, un `fusermount` o `fusermount3` con setuid y, con el runtime antiguo, libfuse2. Si no, se abren con `APPIMAGE_EXTRACT_AND_RUN=1`, que los descomprime en cada arranque.
- **El entorno de los juegos** va sin lo que puso el AppImage del launcher: `APPIMAGE`, `APPDIR`, `ARGV0`, `OWD` y sus carpetas en `PATH` y `LD_LIBRARY_PATH` (`withoutAppImageEnv`). Con ellas, un juego que no es un AppImage cree que lo es. Lo demás, también lo de Steam, llega tal cual.
- **El manifiesto** (`gameManifest`, en `manifest.ts`):
  - el del juego se junta con el del catálogo y con `linux.manifest`, y luego otra vez con `linux.manifest`, sin añadir nada: así corrige también lo que solo trae el del juego;
  - la preparación se quita si su programa es de Windows;
  - una acción con `run` se queda si no lleva programa (se abre con el de jugar) o si el suyo es de Linux;
  - un ajuste que no vale en Linux se esconde con `"choices": []`.
- **Partidas:** con `linux.saves`, cada entrada de las `saves` del PC va, por su posición, a su sitio en Linux, y las copias valen en los dos sistemas. Sin él, una copia de otro sistema solo se restaura en las entradas con la misma ruta: las del móvil, en ninguna.
- **Accesos directos e inicio de sesión:** ficheros `.desktop`. Los de los juegos, en el escritorio o en `~/.local/share/applications`; el del inicio, en `~/.config/autostart`.
- **Actualización del propio launcher:** busca en la release su AppImage (`pickLauncherAsset`). El instalador (`LINUX_APPLY_SCRIPT`, en `updatecore.ts`) espera a que se cierre el launcher, guarda el AppImage de antes, pone el nuevo y lo abre. Si no avisa a tiempo de que ha arrancado (`RL_UPDATE_SIGNAL`, como en Windows), vuelve al de antes.
  - Solo se actualiza desde su AppImage: sin `APPIMAGE` no sabe qué fichero cambiar.
  - El instalador se lanza sin lo que heredaría del launcher (`linuxInstallerCommand`): con bash cierra los descriptores que Chromium deja abiertos al lanzar otro programa, y va sin las variables del AppImage. Si no, el AppImage viejo seguiría montado mientras viva el nuevo, y el nuevo no podría abrir los mismos puertos.
- **El AppImage del launcher** lleva el runtime de siempre de electron-builder, que necesita libfuse2 (en Ubuntu 24.04, el paquete `libfuse2t64`); sin ella se abre con `--appimage-extract-and-run`. Su AppRun añade `--no-sandbox` si el sistema no deja usar el sandbox de Chromium. electron-builder tiene otro runtime que no necesita libfuse2, aún en pruebas: está pendiente decidir si se usa.

### El catálogo en Linux

Si la versión para Linux de un juego necesita algo distinto, su entrada lleva `linux` (`LinuxSpec`, en `src/shared/types.ts`):
- `mode`: `native` (solo la versión para Linux) o `proton` (siempre la de Windows, con Proton). Sin él, la de Linux si la release la trae, y si no, Proton. `proton` es para cuando la de Linux no vale o el launcher no la sabe instalar (un Flatpak, un instalador);
- `asset`: la expresión del fichero de Linux, si la elección automática no acierta;
- `exe`: los programas de la versión para Linux, como `exe`;
- `saves`: dónde guarda la versión para Linux cada entrada de las `saves` del PC, por su posición (`index`, `spec`, `path` y `kind`; si hace falta, `pcName` y `exclude`). Si el juego comparte la partida con Android, van también cuando las rutas son las de Windows (Wind Waker HD): sin ellas, las copias del móvil no se pueden poner;
- `manifest`: lo que cambia en Linux (preparación, carpetas, ajustes, acciones, textos, `start`). Un `start`, un `prepare` o unas `folders` sustituyen enteros a los de arriba;
- `note`: lo que conviene saber al jugarlo en Linux. Se enseña en la ficha.

La inspección del juego (paso 1 de la regla) mira también Linux con `--linux`. El informe lleva un apartado `## Linux`: fichero, qué abre, preparación, partidas, ajustes y mods, requisitos, Proton, y qué hace ya el launcher y qué falta.

### Límites propios de Linux

- Proton no se descarga ni se instala: se usa el que tenga el usuario. Si no hay ninguno, se le explica cómo instalarlo.
- Las pruebas van en carpetas con su propio `HOME`: nunca contra la Steam, los Proton ni los juegos de verdad del usuario.

### Probar

- **En este PC, sin Linux:** `node --import ./tests/ts-resolve.mjs tests/linux/unidad.mjs`. Prueba lo que no necesita Linux:
  - las carpetas XDG y del prefijo, qué fichero de la release se baja (con los nombres reales de las releases del catálogo), los Proton de un Steam falso y su orden, la orden de Proton, `/proc` y el entorno de los juegos;
  - los `.desktop`, el fichero del launcher para cada sistema y su instalador;
  - el runtime de los AppImage, los enlaces simbólicos de los zip (descomprimir uno de verdad, solo en Linux) y el manifiesto en Linux.
- **En Linux, con GitHub Actions** (`.github/workflows/linux.yml`, en Ubuntu 24.04). Compila el AppImage y pasa:
  - `unidad.mjs`;
  - `instalador.mjs`: el instalador de las versiones nuevas, con launchers falsos;
  - `app.mjs`: el AppImage de verdad con xvfb, contra un Gitea falso con cuatro juegos (uno nativo, un zip con un tar dentro, un AppImage y uno solo de Windows, con dos Proton falsos). También usa la interfaz del escritorio, con las ayudas de `comun.mjs` (`connect`, `goTo`, `openGame`): si cambias la barra de arriba, la lista de la biblioteca o la ficha, míralas antes de publicar. Si esta prueba falla, la release se queda sin AppImage;
  - `actualizar.mjs`: la actualización de punta a punta, también una que no arranca.

  Se lanza al subir a `main` o a una rama `linux/**` cambios del código o de las pruebas, al publicar una release y a mano. Deja las capturas y el AppImage como artefactos. Subir una rama para que se lance es publicar en el repositorio público: se le pregunta antes al usuario.
- En un Linux con pantalla, las de punta a punta se lanzan también a mano (`xvfb-run`): cómo, en la cabecera de cada fichero.

### Dónde está cada cosa

- `src/main/platformcore.ts`: lo de Linux que no depende de Electron. Carpetas XDG, el prefijo de Proton, qué fichero de la release se instala, los Proton instalados y su orden, `/proc`, el runtime de un AppImage y el entorno de los juegos.
- `src/main/platform.ts`: abrir un juego (nativo, AppImage o con Proton), sus procesos y el Proton elegido.
- `src/main/appicon.ts`: el icono del launcher para los `.desktop`.
- `src/main/archive.ts`: también los enlaces simbólicos de los zip.
- `src/main/shortcutcore.ts`, `shortcuts.ts` y `background.ts`: los `.desktop` de los accesos directos y del inicio de sesión.
- `src/main/updatecore.ts` y `selfupdate.ts`: también la actualización del AppImage.
- `src/renderer/src/lib/os.ts`: los textos que cambian de un sistema a otro.
- `build/icon.png`: el icono del AppImage.
- `tests/linux/` y `.github/workflows/linux.yml`: las pruebas.

## App Android

Es otra app, hecha con Capacitor: la interfaz está en `src/android` (React con Vite) y el proyecto nativo en `android/`, con el plugin `RecompNative` en Kotlin. Con la de escritorio comparte:

- los tipos (`src/shared/android.ts` y `consoles.ts`), `format.ts`, `markdown.tsx` y el catálogo;
- el formato de las copias de partidas (`src/shared/savesync.ts`);
- de big picture, lo que no depende del escritorio:
  - `keys.ts`, `sounds.ts` y `padFamily` (`lib/gamepad.ts`);
  - la estantería (`Shelf.tsx` y `shelfMath.ts`) y `catalogList.ts`;
  - los dibujos de las consolas (`components/ConsoleIcon.tsx` y `lib/consoleArt.ts`).

Un fichero de `src/renderer` que use la app se importa con `@renderer/` y se apunta en `tsconfig.android.json`. Si cambias uno, prueba las dos.

No tiene que ver con jugar en Android por la red local (`remote.ts`, `Remote.tsx` y Sunshine): eso lo hace la de escritorio, retransmitiendo desde el PC.

- **Catálogo**: `catalog/android.json` (formato `AndroidEntry` de `src/shared/android.ts`). Viaja dentro del APK, y la app trae el de `main` si es igual o más nuevo. Las fichas de `fromApp` solo las ve la app de la versión de su grupo o una más nueva. Si su id ya está en `games`, lleva solo lo que cambia y completa esa ficha.
- **Descubrir** añade los proyectos con APK del catálogo público de recomplauncher.com que vienen de una consola. Los de PC solo entran por el catálogo curado.
- **Partidas compartidas con el PC.** Un juego que está en los dos catálogos usa la nube del de PC. Va a la misma release, `saves-<id del PC>`, del repositorio privado `recomp-launcher-data`, con el mismo formato de copia. Su entrada Android lo dice con `crossSave` (ver «Entrada completa»).
  - Se inicia sesión con la app de GitHub del launcher: el usuario escribe un código en github.com/login/device.
    - Esa app de GitHub la registra el usuario; no se registra por él.
    - Su id de cliente y su nombre van en `src/android/src/lib/config.ts`. Son públicos, no son ninguna contraseña. Vacíos, la app no ofrece la nube.
    - Lleva marcadas «Enable Device Flow» y «Expire user authorization tokens», sin webhook. Su único permiso es «Contents: Read and write». No lleva client secret ni clave privada.
    - La sesión dura 8 horas, y la app la renueva sola con el token de renovar (dura unos 6 meses). Para renovarla no hace falta el client secret, porque se inició con el código.
    - Cada token de renovar vale una sola vez. Si hay varias llamadas a la vez, todas esperan a la misma renovación.
  - Para leer y escribir las partidas de otra app, el usuario da a esta «Acceso a todos los archivos» en los ajustes de Android. Con eso llega a las del almacenamiento compartido. Las de `Android/data`, con el servicio de partidas (ver «Partidas de Android/data»).
  - Antes de jugar, si la nube tiene una partida más nueva, pregunta cuál usar. Al volver del juego, sube la del móvil si ha cambiado. Las dos cosas se apagan en Ajustes.
  - Antes de poner otra partida encima, guarda la de ahora en el móvil.
  - Si la copia es de otra versión del juego, avisa antes de restaurar, también en el PC. Compara los tres primeros números (`versionGap`).
- **Copias de todas las partidas.** No solo las compartidas: el móvil sube a `recomp-launcher-data` todo lo que alcanza de cada juego instalado, para no perder nada.
  - Cada juego se parte en dos (`groupsOf` en `lib/savegroups.ts`):
    - lo que comparte con el PC (`crossSave`), en la release del PC, `saves-<id del PC>`;
    - el resto de sus `saves`, en `saves-android-<id>`, con `meta.gameId` `android-<id>`. El PC no la mira.
  - Lo de `{storage}` y `{data}`. Lo de `{internal}` no: no llega nadie, y la ficha lo dice. Una ruta a medias del catálogo (`<tu carpeta>`) tampoco.
  - Se suben solas al abrir la app, al volver a ella (como mucho cada 10 minutos), al volver de un juego y al iniciar sesión. Con «Subir las partidas solas» apagado, no.
  - Antes de jugar se mira también la parte del móvil: tras reinstalar un juego, ofrece poner la copia de GitHub. Si al móvil solo le falta esa parte, la pregunta lo dice, y si juegas sin ponerla no vuelve a salir por la misma copia (`leaveCopy`).
  - Un juego puede empezar a compartir con el PC cuando ya tiene copias del móvil (Wind Waker HD). Esas copias llevan también lo que ahora va en la parte del PC (`beforeSharing` y `oldPart`):
    - si el jugador elige una en «Copias», o si en el móvil no hay nada de lo compartido, se pone entera;
    - si no, solo lo de la parte del móvil: lo compartido puede ser más nuevo que la copia;
    - si lo que trae sigue en el móvil, no pregunta nada (`nothingMissing`).
  - Al borrar copias viejas, nunca la última de cada equipo (`pruneSnapshots`, también en el PC).
- **«Tu partida» en la ficha**, bien a la vista, en la interfaz táctil (justo después de los botones) y en una pestaña del modo Deck:
  - «En GitHub»: si la partida del móvil está a salvo (verde), sin subir (ámbar), solo en GitHub (azul) o sin copia (rojo, con el motivo y el botón que lo arregla);
  - «Cross-save con el PC»: si la comparte y cómo va;
  - debajo, cada parte con sus carpetas, y subir, comprobar, copias y restaurar.
- **Antes de desinstalar, la app pregunta** (`useUninstall`, en `views/Uninstall.tsx`). Es la misma pregunta en la ficha táctil y en el modo Deck.
  - Dice qué pasa con las partidas (`savesOnUninstall`):
    - en `{storage}`, no se pierden;
    - en `{data}`, se borran. Enseña si la última está en GitHub y, si falta, ofrece subirla antes: solo desinstala si todo ha quedado subido;
    - en `{internal}`, se borran, y el launcher no puede copiarlas.
  - Si no están a salvo, recuerda el paso de la ficha para no perderlas (`keepHint`).
  - Al aceptar sale el diálogo de Android, que confirma el usuario. Cancelar, también a mitad de la subida, no desinstala nada.
  - Sale también al desinstalar para instalar una versión con otra firma, salvo si las partidas no se pierden.
- **Partidas de Android/data**: lo que hace Shizuku, dentro del launcher (`AdbAccess.kt`). Ver «Límites propios de Android».
  - Se empareja una vez con la depuración inalámbrica: el código se escribe en un aviso del launcher (`PairingService.kt`), porque la ventana del código tiene que seguir abierta.
  - Luego, por adb en 127.0.0.1, arranca con `app_process` un servicio con los permisos de la depuración (`SaveServer.kt`). Copia y restaura solo las carpetas de partidas.
  - Se para al reiniciar el móvil o al actualizar el launcher. Con la depuración inalámbrica encendida, vuelve a arrancar solo al abrir la app; no hace falta emparejar otra vez.
  - Hace falta Android 11 o más nuevo (Android 11, solo si deja exportar la clave de TLS). En Android 17 pide además el permiso de red local.
- **Modo Deck**: la interfaz para el mando, como big picture en el PC (`src/android/src/deck/`).
  - Se enciende sola con un mando conectado (también el de una consola Android) o en una tele con Android TV. En Ajustes se pone «Siempre» o «Nunca».
  - Funciona como big picture: lo que hace cada botón sale de `useBindings`, y la leyenda también.
  - Y se ve como él: el menú HOME de la Switch con el tema negro.
    - La barra de secciones está fija en el centro de arriba, en todas las pantallas, con LB y RB. En la ficha de un juego, LB y RB son de sus pestañas.
    - La fila de carátulas va centrada en la pantalla y, detrás, el fondo del juego elegido.
    - Descubrir tiene dos secciones, «Todos los juegos» y «Por consola» (LT y RT), en cuadrícula o en lista (pulsar el stick derecho). Los del catálogo del launcher van delante, y en «Todos los juegos» cada carátula lleva el dibujo de su consola.
    - En Descubrir, Y busca (dentro de la consola, si hay una abierta), X añade un repositorio y los filtros están en el menú de Start.
  - Lo que tiene su botón en el mando se alcanza también sin él: en la tele, sin mando, se usa con el mando a distancia (solo cruceta, OK y atrás), y siempre se puede tocar la pantalla. Lo que no cabe en la barra está en el menú, que se abre también desde ella.
  - El foco se mueve con `lib/spatial.ts` y lo cuida `deck/focus.ts`, para que no se pierda. Lo que se escribe va con su teclado en pantalla (`deck/Keyboard.tsx`).
  - Ajustes, la nube y los diálogos son los de la interfaz táctil. Lo que se añada ahí tiene que poder usarse con el mando. Un campo que se envía con Intro no lo hace en modo Deck: ahí Intro es A, que abre el teclado en pantalla.
  - Los textos, los justos. Las explicaciones que en modo Deck sobran se esconden ahí con `useContext(DeckCtx)` (`deck/pad.ts`), y en la interfaz táctil siguen.

### Cada juego del catálogo Android se inspecciona a fondo

Es la misma regla que en el escritorio, con estos cambios:

1. **Inspección automática:**
   ```
   node scripts/inspect-repo.mjs owner/repo --android --out <carpeta temporal>
   ```
   Lee el APK por rangos, sin descargarlo, también si va dentro de un zip. Saca:
   - paquete, versión, SDK mínimo y ABIs;
   - permisos y si es para la tele;
   - la firma (esquemas v1 a v3.1);
   - los ficheros grandes.

   Lo compara con el catálogo público.
2. **A mano:**
   - qué pide y dónde se pone en el móvil: si la app lo pide al abrir, si va a una carpeta de `Android/data` o al almacenamiento compartido, o si se prepara en el PC con otra herramienta;
   - dónde guarda las partidas: `{storage}`, `{data}` o `{internal}`. Las dos últimas se borran al desinstalar;
   - mods, logros, mando y controles táctiles, y gráficos (Vulkan, GLES);
   - los issues de Android abiertos;
   - **si la firma es estable** entre releases. Si cada release va firmada con otra clave, no se apunta `signature` y se avisa en `notes`;
   - **si el juego también está en el catálogo de PC:**
     - qué ficheros de partida son los mismos en los dos;
     - con qué versiones valen;
     - dónde los guarda el móvil: en el almacenamiento compartido o en `Android/data` se pueden compartir; en sus datos privados, no.
3. **Informe** en `catalog/inspecciones/android/<id>.md`, con el mismo esquema que los del escritorio.
4. **Entrada completa:**
   - `asset`, más `apkInZip` si el APK va en un zip y `assetArm32` si hay variante de 32 bits;
   - `package`, `signature` (solo si es estable), `minSdk` y `abis`;
   - `kind`, `requires` y `setup`;
   - `saves`, `data`, `mods`, `achievements`, `controls` y `notes`. Si desinstalar borra las partidas y el juego deja sacarlas, lo explica un paso de `setup` («Antes de desinstalar, exporta tus partidas en…») o lo dicen las `notes` («Desinstalar borra las partidas: expórtalas antes desde…»). De ahí lo saca la pregunta de antes de desinstalar (`keepHint`); lo que sale de cada ficha se apunta en `tests/desinstalar.mjs`. Las copias del móvil van por la posición en `saves`: las que hay no se mueven ni se quitan, y lo nuevo va al final;
   - `crossSave`, si el juego también está en el catálogo de PC:
     - `pc`: su id en el catálogo de PC;
     - `entries`: cada entrada de las `saves` del PC que tiene sitio en el móvil, por su posición. En `{storage}` o en `{data}` (con el servicio de partidas), con `pcName` si el fichero se llama de otra manera y `exclude` como `saves_exclude`. Lo que no sale aquí se sube en la parte del móvil, si está en sus `saves`;
     - `note`: lo que lee el jugador;
     - `versions: "own"` si el port numera sus versiones a su manera (Banjo, Unleashed): entonces no se comparan con las del PC.

     En el informe del juego, y en el del PC, va un apartado con lo que se comparte;
   - `links`, `console` y `art`.

   Si la ficha necesita algo que la última app publicada no sabe hacer (una partida en `{data}`, por ejemplo), no va en `games` sino en `fromApp`, en el grupo de la primera versión que sí lo sabe hacer, como `fromLauncher` en el PC. Las apps viejas solo leen `games`. Si el juego ya está en `games`, su ficha se queda ahí y en `fromApp` va su id solo con lo nuevo, como el `crossSave` de Wind Waker HD: así las apps viejas no lo pierden. Para verla en la app de prueba, compílala con esa `version` en su `package.json`, y devuélvelo luego como estaba.

### Límites propios de Android

- **Instalar.**
  - Se instala siempre con el diálogo de Android (`PackageInstaller` con `USER_ACTION_REQUIRED`).
  - El permiso «Instalar apps desconocidas» lo da el usuario en los ajustes de Android.
  - Esos diálogos, y el de desinstalar, nunca se pulsan por él, tampoco con `adb shell input`.
- **Antes de instalar se comprueba el APK:**
  - que es, byte a byte, el fichero que publica GitHub: su SHA-256 viene en la release (`digest`). Si no coincide, se borra sin instalar;
  - que su paquete es el del catálogo;
  - que vale para su versión de Android y sus ABIs;
  - que su firma es la del catálogo. Si no lo es, se le pregunta;
  - que su firma es la de la versión instalada. Si no lo es, no se instala encima: se explica, se ofrece desinstalar y se avisa de las partidas.
- **El plugin** solo lee y borra ficheros dentro de las carpetas de la propia app (`safeFile`). Solo descarga por https y solo abre enlaces https.
  - La única excepción son las partidas de los juegos (`SaveFiles.kt`).
    - Solo se tocan las rutas de partidas del catálogo (`saves` y `crossSave`): en el almacenamiento compartido (`{storage}`) y en `Android/data/<paquete>/files` del propio juego (`{data}`). Nunca `Android/obb`, nunca otra parte de `Android/data` y nunca los datos privados de otra app.
    - Para `{storage}`, hace falta que el usuario haya dado «Acceso a todos los archivos». Ese interruptor de Android nunca se pulsa por él.
  - Al restaurar, una entrada que la copia no trae no se vacía: puede que el otro equipo no la tenga (los perfiles de Recompia, por ejemplo). En el PC (`saves.ts`), igual.
- **El acceso a Android/data** (depuración inalámbrica):
  - Las opciones de desarrollador, la depuración inalámbrica y el código de vinculación son del usuario. El launcher nunca los enciende ni escribe el código, tampoco con `adb shell input`. El código no se guarda.
  - La clave de adb se crea en el móvil, va cifrada con el Android Keystore (`Secrets.kt`) y no entra en la copia de seguridad de Android. Nunca se imprime.
  - Solo se conecta al adb de 127.0.0.1, el del propio móvil, y solo a los puertos que anuncia este móvil.
  - El servicio escucha solo en 127.0.0.1. Él y la app se demuestran quiénes son con ficheros en la carpeta de la propia app en `Android/data` (otra app no llega ahí), y no ofrece una consola: solo listar, copiar y restaurar carpetas de partidas.
  - Se cierra si desaparece su APK (al actualizar o desinstalar el launcher). Deja su registro en `/data/local/tmp/rl-saves/`.
- **Las sesiones de GitHub** van cifradas con una clave del Android Keystore (`Secrets.kt`) y no entran en la copia de seguridad de Android. Lo demás sí: al reinstalar la app o en un móvil nuevo, Android pone la nube como estaba, pero sin la sesión. Entonces la app no la da por iniciada y Ajustes ofrece iniciarla otra vez.
  - **El token para las releases** es opcional. Solo se manda a `api.github.com`; las descargas de las releases van sin él.
  - **La sesión de la nube de partidas** sale de iniciar sesión con la app de GitHub del launcher.
    - El token de acceso solo se manda a `api.github.com` y `uploads.github.com`. El de renovarlo, solo a `github.com/login/oauth/access_token`.
    - La copia se baja de la dirección firmada que da GitHub, sin la sesión.
    - El código de inicio de sesión lo escribe el usuario en github.com.
  - Las partidas solo van a su repositorio privado `recomp-launcher-data`. Si es público, la app no sube nada y pide que lo haga privado.
- **La clave de firma de la app publicada es del usuario.**
  - Vive en `~/.recomp-launcher/android-release.jks`, con la contraseña cifrada con DPAPI.
  - La crea él con `npm run android -- clave`, y la contraseña la escribe él.
  - Nunca entra en el repositorio ni se imprime.
  - Si se pierde, los móviles no aceptan las actualizaciones: hay que guardar una copia.
- **En el móvil del usuario**, la app de pruebas es otra: `io.github.oiress.recomplauncher.debug`, «Recomp Launcher (pruebas)». No se instala ningún juego ni se desinstala nada sin que él lo pida.

### Probar

- `npm run typecheck` incluye `tsconfig.android.json`.
- `src/android/src/lib/savegroups.ts`, qué se copia de cada juego y en qué parte: `node --import ./tests/ts-resolve.mjs tests/partidas-android.mjs`. Con juegos inventados y con los dos catálogos de verdad:
  - lo compartido va solo en la parte del PC, lo demás en la del móvil sin repetirlo, nada de `{internal}` ni de `Android/obb`, y cada parte con sus números sin repetir;
  - las copias de antes de compartir un juego (`beforeSharing` y `oldPart`);
  - Wind Waker HD con las carpetas que crea el juego: entran las del randomizer y las de los mods, y no las copias que hace él;
  - `curatedAndroidGames`, con las fichas de `fromApp` que completan una de `games`.
- `src/android/src/lib/uninstall.ts`, lo que se dice antes de desinstalar: `node --import ./tests/ts-resolve.mjs tests/desinstalar.mjs`. Con juegos inventados y con el `catalog/android.json` de verdad: si las partidas se pierden, según dónde estén, y el paso para no perderlas que sale de cada ficha.
- `npm run android:dev` abre la interfaz en el navegador, en el puerto 5174, con el plugin imitado (`native-web.ts`):
  - la descarga es simulada y la instalación se confirma con `confirm`;
  - lo instalado se guarda en `localStorage`;
  - recomplauncher.com va por el proxy `/rlcom` de Vite.
  - Hay que probar con tamaño de móvil (375×812) y de consola apaisada (854×480) y, en modo Deck, también de tele (1280×720).
  - El mando se prueba con las teclas que manda `MainActivity` por cada botón: flechas, Intro (A), Escape (B), F2 (X), F3 (Y), RePág y AvPág (LB y RB), F7 y F8 (LT y RT), F6 (pulsar el stick derecho), F10 (Start) y F9 (Select). Que el mando las mande solo se ve en un móvil.
  - **Modo Deck.** Para que se encienda solo, se simula un mando:
    - se pone en `localStorage` `rl-mock-pads`, con la lista (`[{"id":1,"name":"Xbox Wireless Controller","vendor":1118,"product":2835}]`);
    - y luego `window.dispatchEvent(new Event('rl-mock-pads'))`.
    - Sin mando y con `rl-mock-tv` a `1`, es una tele con su mando a distancia: solo flechas, Intro y Escape.
    - Hay que cubrir, solo con el mando:
      - que el foco no se pierde: al cambiar de sección, también varias veces seguidas; al volver de una ficha, de una consola o del menú, que cae donde estaba; y cuando desaparece lo que lo tenía («Instalar», «Iniciar sesión»);
      - que lo enfocado siempre se ve: al volver de jugar, el juego pasa a ser el primero de la fila;
      - que el fondo es el del juego elegido, también al pasar a otro y volver enseguida;
      - LT, RT, RS, X e Y con el foco en la barra de arriba;
      - sin juegos instalados, instalando uno, con versión nueva y con uno que no va en el móvil.
    - Va bien pulsar botones al azar unos segundos, mirando `document.activeElement` en cada fotograma. Que se salte A en «Usar la interfaz táctil», «Nunca» y lo que abre enlaces, y que cierre los `confirm`.
    - La interfaz táctil no tiene que cambiar por algo del modo Deck: se comparan sus capturas de antes y de después, sin animaciones ni imágenes de fuera. Entre dos pasadas iguales ya cambian algunos píxeles, en 1 o 2 niveles de 255.
  - **El modo Deck, también de pie** (375×812): con un mando por Bluetooth se juega con el móvil de pie. Ahí la leyenda va en dos filas, la ficha en una columna (A en una pestaña entra en su apartado) y, en la lista de Descubrir, el proyecto va debajo del nombre.
  - **Partidas compartidas, contra un GitHub falso** en 127.0.0.1.
    - `rl-dev-github` en `localStorage` (`http://127.0.0.1:<puerto>`) lleva allí el inicio de sesión, la API y las subidas. Solo vale en `npm run android:dev`; en el móvil, nunca.
    - Con `npm run android:dev`, la CSP deja pasar `http://127.0.0.1:*`. En el APK, no.
    - Hay que imitar:
      - `/login/device/code` y `/login/oauth/access_token`, también para renovar (`grant_type=refresh_token`): tokens que caducan y un token de renovar que vale una sola vez;
      - `/user` y `/repos/<usuario>/recomp-launcher-data`, privado;
      - sus releases, y subir y bajar sus ficheros.
    - El almacenamiento compartido imitado es `rl-mock-storage` (ruta → texto), con `rl-mock-storage-ok` a `1` para el permiso.
    - El panel del navegador de la app de escritorio no llega a otros puertos de 127.0.0.1. Se prueba con Playwright y Edge sin ventana (`chromium.launch({ channel: 'msedge' })`).
    - Hay que cubrir:
      - restaurar una copia del PC y subir la del móvil;
      - el aviso de versión;
      - renovar la sesión tras un 401 y antes de que caduque, al subir y al bajar también;
      - varias llamadas a la vez, que renuevan una sola vez;
      - un token de renovar rechazado: se cierra la sesión y se pide iniciarla otra vez;
      - lo mismo en el modo Deck.
  - **Copias de todas las partidas y «Tu partida»,** con el mismo GitHub falso. El acceso a `Android/data` imitado es `rl-mock-privileged` (vacío, `paired` o `running`) con `rl-mock-wireless` a `1`; `{data}` va en `rl-mock-storage` como `Android/data/<paquete>/files/…`. Hay que cubrir:
    - al iniciar sesión, una release por parte: la del PC y la del móvil (`saves-android-<id>`), con los ficheros de cada una;
    - un patrón en el último trozo (`save-randomizer-*`): entran las carpetas que casan y no las demás, también al restaurar;
    - los colores de las dos marcas: a salvo, sin subir, solo en GitHub tras borrar la partida, sin copia sin el acceso y «No se puede» con `{internal}`;
    - antes de jugar sin partida en el móvil, la pregunta de ponerla. Si solo falta la parte del móvil, que lo diga y que no vuelva a salir tras decir que no;
    - un juego que empieza a compartir con el PC (`wwhd-recomp`), pasando desde la app publicada con sus copias ya hechas: no pregunta nada, sube lo compartido a la parte del PC, y una copia de antes elegida en «Copias» devuelve también la partida principal. Y la app publicada, con el catálogo nuevo: sigue copiándolo todo y sin errores;
    - emparejar desde Ajustes (el código se pide con `prompt`) y que luego se suban;
    - la pestaña «Tu partida» del modo Deck, apaisado y de pie.
  - **La pregunta de antes de desinstalar,** con el mismo GitHub falso y un juego de cada tipo (`soh`, `ico` y `precursor`), en las dos interfaces. El diálogo de Android es aquí un `confirm`: con Playwright, `page.on('dialog')` dice si ha llegado a salir. Hay que cubrir:
    - cancelar con el botón, con B, tocando fuera y a mitad de la subida: no sale el de Android;
    - «Subir y desinstalar»: sale cuando la copia ya está en GitHub. Si la subida falla, no sale;
    - sin sesión, sin el acceso a `Android/data` y sin conexión: dice por qué no hay copia y deja desinstalar;
    - un juego con partidas en dos sitios (`snap64recomp`) y uno que puede guardar en sus datos privados (`banjorecomp`);
    - que quepa en un móvil apaisado (812×375 y 640×360), también con la leyenda del modo Deck.
  - **El índice de releases.** `rl-dev-index` en `localStorage` (`http://127.0.0.1:<puerto>`) lo pide a un servidor local que imite `releases-status.json` y `releases-android.json`, con CORS. Solo vale en `npm run android:dev`.
    - Las consultas a `api.github.com` se cortan con Playwright (`context.route`), contestando 403 con `x-ratelimit-remaining: 0`: así no se gasta el cupo de la conexión.
    - Hay que cubrir: sin token, las releases salen del índice sin consultar la API; al pedirlas a mano (`force`) se pregunta a GitHub, y si no contesta, el índice; un repositorio que no está en él, a GitHub; al volver a abrir, solo el estado; y un índice de hace 10 horas o de 23 se usa, pero uno de hace más de 24, no.
- **Pruebas de Kotlin**, en `android/app/src/test/` (`gradlew testDebugUnitTest`).
  - `PadTriggers`: los gatillos como botón, como eje y de las dos maneras a la vez, llegue antes uno u otro. Cada vez que se aprieta uno cuenta una sola pulsación, aunque el dedo tiemble, y rozarlo no cuenta.
  - `SaveFiles`:
    - que solo valen el almacenamiento compartido y, con el servicio, `Android/data/<paquete>/files` (nunca `Android/obb`);
    - que cuenta los ficheros como el PC, también `auto` y `match`;
    - restaurar una copia del PC y del móvil;
    - que una entrada vacía no vacía su carpeta;
    - y que un `../` dentro del zip no sale de su carpeta.
  - `SaveServer`: la prueba mutua (otra app, un servicio falso), listar, copiar y restaurar `{data}`, y que no sale de `files`.
  - `adb/`:
    - el SPAKE2 y el protocolo de emparejamiento, contra valores conocidos y entre sí;
    - la conexión, contra un adbd falso con TLS (CNXN, STLS y `shell:`), y que otra clave no entra;
    - el emparejamiento de verdad contra el `adb pair` del PC: `AdbPairingTest` lo salta si no está el relevo de prueba (`pair-relay.mjs`, con un certificado de prueba hecho con openssl). Borra luego `%USERPROFILE%\.android\adb_known_hosts.pb` si lo crea.
- **En el móvil:** `npm run android -- install --abrir`. Hace falta la depuración USB activada y el PC autorizado; `npm run android -- devices` lista los móviles.
  - La WebView de la app de pruebas se depura por CDP: `adb forward tcp:9335 localabstract:webview_devtools_remote_<pid>`. Solo contesta con el móvil desbloqueado y la app delante: Android congela las apps en segundo plano.
  - Capturas: `adb exec-out screencap -p > captura.png`.
  - **El mando, sin tener uno.** `adb shell uinput -` crea un mando virtual en el móvil, que desaparece al cerrarlo. Lee órdenes en JSON: `register` (nombre, `vid`, `pid`, botones y ejes) e `inject` (los eventos de Linux).
    - Android reparte los botones según el `vid` y el `pid`. Con cuatro se cubren todas las maneras de mandar los gatillos: Xbox por Bluetooth (045e:0b13, solo los ejes 10 y 9), PlayStation 5 (054c:0ce6, los ejes 2 y 5 y los botones 312 y 313), Switch Pro (057e:2009, solo los botones) y uno sin marca (los ejes 10 y 9 y los botones).
    - Las teclas que recibe la página se apuntan por CDP. Cada vez que se aprieta un gatillo tiene que llegar una sola, también si tiembla o se mantiene. Mantener un botón cuenta una vez, salvo LB y RB, y pulsar el stick izquierdo no hace nada.
    - Antes de cada tanda se mira que la app de pruebas esté delante, y A no se pulsa: puede abrir un juego del usuario.
  - Una instalación de verdad la confirma el usuario en el diálogo de Android. Se sigue sin tocar el móvil con `adb logcat -T 1`, filtrando las llamadas al plugin (`pluginId: RecompNative, methodName:` download, fileSha256, apkInfo, install) y las líneas de `PackageManager` con el paquete del juego.
  - **El acceso a Android/data.** El emparejamiento lo hace el usuario (Ajustes → «Partidas de Android/data»). Sin tocar el móvil se ve con `adb shell run-as io.github.oiress.recomplauncher.debug cat shared_prefs/recomp-launcher-adb.xml` (si está emparejado y en qué puerto) y `ps -A | grep rl-saves:` (el servicio). Mientras se empareja, la app está detrás: la WebView no contesta por CDP.
- **Compilar:** `npm run android`. Hacen falta el JDK 21 y el SDK de Android. El script los busca y pone `JAVA_HOME` y `ANDROID_HOME` solo para Gradle.

### Publicar

- `npm run release` añade `RecompLauncher-<versión>-android.apk` si existe la clave de firma; `--sin-android` lo salta.
- La versión del APK sale de `package.json`: 0.3.1 da el versionCode 301.
- La app busca las versiones nuevas en Ajustes y se actualiza con su propio instalador. Si la firma no es la misma, no se instala.

### Dónde está cada cosa

- `src/android/src/`:
  - `App.tsx`: las secciones, atrás y el mando. Elige entre la interfaz táctil y el modo Deck (`deckOn`, de `deck/pad.ts`);
  - `views/`:
    - `Library`, `Discover`, `Game` (la ficha) y `Settings`;
    - `Cloud`: la nube de partidas. Sus tarjetas de Ajustes (la nube y «Partidas de Android/data»), «Tu partida» en la ficha (`SaveCard`) y la pregunta antes de jugar (`usePlayer`);
    - `Uninstall`: la pregunta de antes de desinstalar (`useUninstall`);
  - `deck/`: el modo Deck.
    - `Deck.tsx`: el armazón. Lleva las secciones (con LB y RB), la leyenda y las capas, y atiende al mando. Detrás de todo pone el fondo del juego elegido (`Backdrop`): el de la portada o, más apagado, el de su ficha;
    - `TopBar.tsx`: la barra de arriba, igual en todas las pantallas: las secciones en el centro, el menú y la hora a la derecha y, si hay instalaciones en marcha, cuántas;
    - `focus.ts`: quien guarda el foco.
      - Al abrir algo entra en ello, y al cerrarlo vuelve a donde estaba.
      - Si la pantalla aún está cargando, espera en la barra y entra cuando haya dónde.
      - Si desaparece lo que lo tenía, va a lo que haya en su sitio: su misma fila o su misma tarjeta;
    - `Home.tsx`, `GamePage.tsx` y `Discover.tsx`: las pantallas;
    - `browse.ts`: dónde estás en Descubrir (la sección, la consola, lo que buscas y el filtro). Lo comparten la pantalla, el menú y buscar;
    - `Menu.tsx`: el menú de Start. En Descubrir lleva los filtros, la vista y añadir un repositorio;
    - `Keyboard.tsx` (el teclado en pantalla) y `Glyph.tsx` (los botones de cada mando);
    - `pad.ts`: cuándo va el modo Deck y qué mando hay;
  - `components/ui.tsx`;
  - `styles/`: `android.css` y `deck.css`;
  - `lib/`:
    - `native.ts` y `native-web.ts`: el plugin y su imitación;
    - `app.ts`: el estado;
    - `cloud.ts`: la nube de partidas. Inicia sesión, compara con la nube, restaura, y sube al volver del juego y las de todos (`backupAll`);
    - `savegroups.ts`: qué se sube de cada juego (`groupsOf`), lo que comparte con el PC y lo del móvil, y qué llevan las copias de antes de compartirlo. No depende de Capacitor;
    - `uninstall.ts`: qué pasa con las partidas al desinstalar y el paso de la ficha para no perderlas. No depende de Capacitor;
    - `config.ts`: la app de GitHub de la nube y el nombre del repositorio de datos;
    - `nav.ts`: las secciones, las mismas en las dos interfaces;
    - `actions.ts`: arrancar, paquetes instalados, versiones, jugar, desinstalar y añadir un repositorio;
    - `installer.ts`: descargar, comprobar e instalar;
    - `github.ts`: releases con caché y ETag, y el token;
    - `releaseindex.ts`: el índice de releases del móvil (`releases-android.json`). Sin token, las releases salen de él; «Buscar versiones nuevas» e instalar preguntan a GitHub, y al índice si no contesta;
    - `http.ts`: CapacitorHttp en el móvil;
    - `catalog.ts`;
    - `apkpick.ts`: qué APK de la release se descarga;
    - `self.ts`: la propia app;
    - `spatial.ts`: el foco con la cruceta.
      - Con `data-nav-wall="x"`, izquierda y derecha no salen de esa fila (las de la portada y la barra); con `"y"`, subir y bajar no salen de esa columna (las dos de la ficha).
      - Con `data-nav-entry`, al volver a una fila desde fuera, el foco va al elegido (`data-nav-active`).
      - Lo que lleva `data-nav-main`, el contenido, se recorre entero antes de subir a la barra.
      - Por lo que lleva `data-nav-skip` no pasa: ya tiene su botón en el mando.
      - En un diálogo que no cabe entero, arriba y abajo desplazan su texto;
    - `back.ts`: atrás;
    - `store.ts`: Preferences y cachés.
- `android/app/src/main/java/io/github/oiress/recomplauncher/`:
  - `MainActivity.kt`: convierte el mando en teclas. Mantener un botón lo resuelve aquí: la página no puede, porque en la WebView `KeyboardEvent.repeat` va siempre a `false`;
  - `PadTriggers.kt`: LT y RT. Unos mandos los mandan como botones, otros como ejes y muchos de las dos maneras a la vez: los junta para que no se repitan. No depende de Android;
  - `RecompNativePlugin.kt`;
  - `SaveFiles.kt`: lee, copia y restaura las partidas de otras apps, en el almacenamiento compartido y (en el servicio) en `Android/data`;
  - `AdbAccess.kt`: el acceso a `Android/data`. La clave, emparejar, arrancar y parar el servicio;
  - `PairingService.kt`: el aviso donde se escribe el código de vinculación;
  - `SaveServer.kt`: el servicio de partidas, que corre con `app_process` y los permisos de la depuración;
  - `adb/`: el emparejamiento (`Spake2.kt`, `AdbPairingProtocol.kt` y `AdbPairing.kt`), la conexión (`AdbConnection.kt` y `AdbKey.kt`) y los puertos por mDNS (`AdbMdns.kt`). Siguen el adb de AOSP y Shizuku (Apache 2.0), y el SPAKE2 de BoringSSL;
  - `InstallResultReceiver.kt`;
  - `Secrets.kt`.
- `android/app/src/test/`: las pruebas de Kotlin.
- `scripts/`:
  - `android.mjs`: compilar, instalar y firmar;
  - `apkparse.mjs`: leer APKs para la inspección.
- `vite.android.config.mts`, `tsconfig.android.json` y `capacitor.config.ts`.

## Página web

La web pública del launcher: https://oiress.github.io/recomp-launcher/. Enseña cómo es, con capturas; deja explorar y descargar los juegos de los dos catálogos, e instalar el launcher en Windows, Linux y Android. La sirve GitHub Pages: páginas ya hechas, sin servidor ni cuentas, como el launcher.

- **Está hecha con lo mismo que el launcher** (React, Vite, TypeScript, sus letras, sus colores y sus iconos) y usa su código para lo que tiene que salir igual:
  - qué fichero de la release se descarga en cada sistema: `assetpick.ts`, `platformcore.ts` y `apkpick.ts`;
  - qué juegos del catálogo se ven (`src/shared/catalog.ts`), los avisos (`antivirus.ts`), las consolas y sus dibujos, y buscar sin tildes (`catalogList.ts`);
  - el foco y el mando: `spatial.ts` y `gamepad.ts`.

  Si cambias uno de esos ficheros, prueba también la web.
- **De dónde salen los juegos.** De `catalog/catalog.json` y `catalog/android.json`; sus versiones y las del launcher, del índice de releases. Para que salga un juego nuevo basta con ponerlo en el catálogo.
  - Un juego que está en los dos catálogos es una sola página: se juntan por `crossSave`, por el repositorio o por el original del port (`mergeGames`).
  - Los de `fromLauncher` y `fromApp` salen cuando está publicada la versión de su grupo.
  - Si al abrir una ficha el índice tiene más de dos horas, la página pregunta a GitHub por la última versión, sin sesión, y guarda la respuesta media hora. Si no contesta, se queda lo del índice.
- **Cada página se pinta al compilar** (`server.tsx`), y el navegador solo le añade lo que se mueve. Sin JavaScript se ve todo y se descarga igual.
  - Los dos tienen que pintar lo mismo, así que al pintar no se mira la hora, el idioma ni el sistema. Los botones de los tres sistemas están siempre, y el CSS pone delante el de quien la visita (`html[data-so]`, que decide un script al empezar la página).
  - La regla que activa la transición entre páginas va dentro de cada página, no en la hoja de estilos: si el navegador tiene que pedir la hoja, decide antes de aplicarla y no hay transición.
- **Su aspecto es el del launcher.** La portada es big picture (la fila de carátulas, el cursor de la Switch y el fondo del juego elegido) y lo demás, el escritorio. Los textos, los justos.

### Límites propios de la web

- Solo salen los juegos del catálogo curado, no los miles del catálogo público de recomplauncher.com: es de otro proyecto, y su lista no se republica.
- No tiene ficheros de juegos ni enlaza ninguno: solo las releases de cada proyecto, y cada ficha dice qué copia pone el jugador.
- Una recomp con aviso de antivirus lo lleva en su carátula y en su ficha, y la web pregunta antes de descargarla.
- Sin cookies, sin analítica y sin nada de terceros. Lo único que se pide fuera es `api.github.com`, y su CSP no deja pasar otra cosa.
- Las carátulas, los fondos y los logos salen de las direcciones del catálogo. Al compilar se reducen y van solo en lo publicado, nunca en el repositorio. El pie dice de dónde salen.
- Las capturas (`src/site/capturas`) son del launcher de verdad, con una biblioteca inventada: nunca con la del usuario, ni con su cuenta ni sus carpetas.

### Probar

- `npm run typecheck` incluye `tsconfig.site.json`.
- `node --import ./tests/ts-resolve.mjs tests/web.mjs`, lo que no necesita navegador:
  - qué se descarga de cada juego en cada sistema, con releases inventadas: preliminares, `releaseTag`, Proton, ficheros a medio subir y APK dentro de un zip;
  - los dos catálogos juntos, sin páginas repetidas, y cada aviso de antivirus en su repositorio;
  - el fichero del launcher para cada sistema, también mientras la versión nueva no tiene su AppImage;
  - lo que cambia al preguntar a GitHub (`refreshed`), los filtros y su dirección, y los textos;
  - los catálogos de verdad.
- `npm run site:build` y luego `node tests/web-navegador.mjs` (con `--solo <texto>`, solo las pruebas que lo llevan en el nombre). Usa Edge sin ventana y no sale a internet: apunta y corta las descargas, y contesta como si fuera GitHub. Cubre:
  - enlaces, imágenes y anclas rotos, y que ninguna página da errores ni se sale por los lados, de 320 a 1920 px;
  - la fila de la portada con el teclado, el ratón y el mando, y que el fondo es siempre el del elegido, también al pasar a otro y volver enseguida;
  - el botón de cada sistema, las capturas, los filtros y volver atrás;
  - qué fichero baja cada botón, y la pregunta de antivirus: cancelar no descarga nada;
  - la transición al pulsar un enlace, y que el foco vuelve a su sitio al cerrar una captura ampliada;
  - sin JavaScript, con «reducir movimiento» y con GitHub sin contestar.

  Si una página deja un error en la consola, falla la prueba que la tenía abierta.
- `npm run site:dev` para verla mientras se cambia, en http://127.0.0.1:5180/recomp-launcher/. Con `-- --puerto <n>`, en otro puerto; con `-- --indice <carpeta>`, el índice (`releases.json` y `releases-status.json`) sale de ahí.
- Lo que cambia de aspecto se mira también a 1080×680, a 3440×1440 y en un móvil de pie y tumbado (390×844, 360×640 y 640×360), con fondos claros como el de Ocarina of Time.

### Publicar

- La compila, la prueba y la publica la tarea «Página web» (`.github/workflows/web.yml`), sola:
  - cuando se renueva el índice de releases, que se lanza también al cambiar el catálogo y al publicar una versión. Si la web publicada ya es de ese índice y de ese commit (`version.json`), no hace nada;
  - al subir a `main` cambios de su código, también del que comparte con el launcher;
  - a mano, desde la pestaña Actions.
- Si falla una prueba, se queda la web que había.
- El trabajo que publica es el único con permiso para hacerlo, y no ejecuta nada del repositorio ni de sus paquetes.
- En Settings → Pages, el origen tiene que ser «GitHub Actions».
- **Las capturas se cambian a mano**, cuando el launcher cambia mucho. Se hacen con la app aislada (ver «App de verdad, aislada»), sin sesión de GitHub y con una biblioteca inventada, por CDP y a doble resolución: 1440×900 el escritorio y 1600×900 big picture. Las de Android, con `npm run android:dev`: 412×892 y, en modo Deck, 854×480. Se guardan en WebP y sin metadatos.

### Dónde está cada cosa

- `scripts/site.mjs`: compilarla, servirla y saber si la publicada se ha quedado atrás (`nuevo`). `scripts/site-art.mjs`: reducir las imágenes, sacar el color de cada juego y la luz de cada captura. Lo reducido se guarda en `dist/.site/arte`; si cambias cómo se hace, sube `RECIPE`.
- `src/site/src/`:
  - `server.tsx`: qué páginas hay y el HTML de cada una. `main.tsx`, el arranque en el navegador; `view.ts`, lo que lleva dentro cada página;
  - `data/`: `site.ts` (los juegos de los dos catálogos), `downloads.ts` (qué se descarga) y `browse.ts` (los filtros y su dirección). No dependen de la página;
  - `pages/`: `Home`, `Games`, `Game`, `Install` y `Lost` (la de error);
  - `components/`: `Get` (los botones de descarga), `Antivirus`, `Viewer` (las capturas), `Backdrop` (el fondo), `Card`, `Pic`, `Icons` y `Shell` (la cabecera y el pie);
  - `lib/`: `live.ts` (preguntar a GitHub), `layers.ts` (el fundido de los fondos y las capturas), `pad.ts` (teclado y mando), `system.ts` (qué sistema es), `links.ts` y `text.ts`;
  - `styles/`: un fichero por página, más `base.css` y `shell.css`.
- `tests/web.mjs` y `tests/web-navegador.mjs`: las pruebas.
- `vite.site.config.mts` y `tsconfig.site.json`.
