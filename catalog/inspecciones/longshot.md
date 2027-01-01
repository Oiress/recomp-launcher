# Zelda: Ocarina of Time · Longshot

- Repositorio: `MagicBeanDev/Longshot` en **git.magicbean.dev** (Forgejo 17.0.2, API de Gitea 1.22; **no está en GitHub**) · Licencia: GPL-3.0-or-later (README, «License»; la API no la da) · Creado el 2026-11-12, continuación de Hookshot · Inspeccionado: 2026-12-06
- Última estable: v4.0.0 (2026-12-06, «Rebuilt in Rust»). Hay 63 releases: 5 estables (v3.0.0 a v4.0.0), 8 rc y las 50 nocturnas más recientes (`nightly-NNNN-<sha>`, preliminares; entre el 1 y el 6 de diciembre salieron de 4 a 20 al día; la más nueva, nightly-1227-568c1307).
- Fichero de Windows: `longshot-builder-v4.0.0-windows-x64-recomplauncher.zip` (159 697 320 bytes, SHA-256 `d7ddef65a20f434d1cdf2ae56194779345fba7236b33141e669bae5cbaef6669`, sacado de `SHA256SUMS`, que va firmado).
  - Leído por rangos: 2 ficheros guardados sin comprimir y sin carpeta raíz, `Longshot.exe` (159 682 863 bytes) y `recomplauncher.json` (14 221 bytes), con fecha fija 2026-01-01.
  - Las nocturnas traen lo mismo (nightly-1227: 159 783 925 bytes).
- `asset` propuesto: `^longshot-builder-.*-windows-x64-recomplauncher\.zip$`.
  - Probado con las 63 releases: casa con v4.0.0 y con las 50 nocturnas. Las v3.x traen otro formato (ver «Releases, firmas y parches delta»).
  - No vale el `.exe` suelto (es el programa de consola y no lleva manifiesto), ni el de Linux, ni `-symbols.tar.xz`, ni los `.zst-patch`.
- Manifiesto (`recomplauncher.json`): sí, en el zip. Es idéntico al de la raíz del repositorio y al de nightly-1227.
  - Trae `inputs`, `start`, `prepare` con 3 casillas, `exit_codes`, `config`, `saves`, `folders`, 15 ajustes y 2 acciones: el catálogo no necesita `exe` ni `saves`.
  - Lo prueba el propio repositorio (`tests/test_recomplauncher_json.py`) y pide RecompLauncher 0.90 Beta 68 o posterior (`docs/dev/reference/releases.md`, «RecompLauncher»).

## Qué pone el jugador

- `game` (obligatorio, fichero o carpeta, `role: game`): «Your game dump for Nintendo Switch 2, version 131072 (build e0f3ccfa): one .nup file, or the folder that holds its romfs and exefs. The game reads it where it is: keep it there.» `check: {"nup_build_id": "e0f3ccfa"}`.
- El juego: *The Legend of Zelda: Ocarina of Time* de Switch 2, programa `0400486024DEC000`, actualización v131072, build `e0f3ccfa` (`game-files/src/title.rs`, `known_name`; `checks.rs`, `SUPPORTED_BUILD`; `docs/user/requirements.md`). Consola: `switch2`.
- Formatos (`docs/user/getting-started.md`): un `.nup` o un `.nx`, que son el volcado descifrado de Switch 2 con cabecera `NUP\x01` (`nup.rs`), o una carpeta con `romfs` y `exefs`.
  - No da CRC ni SHA del volcado. Comprueba el build ID de `exefs/main` (el principio del ID del NSO) y que el romfs tenga ciertos ficheros (`checks.rs`).
- No pide DLC, ni keys aparte, ni la actualización suelta: el `.nup` ya la lleva. Todas las v4 y todas las nocturnas piden la misma build.
- No se copia nada: el juego lee el `.nup` (o la carpeta) **en su sitio** cada vez que arranca.
  - Si se mueve, el juego no arranca (`nup_moved`) y hay que preparar otra vez (`docs/dev/reference/build.md`, «When a build stops»).
  - La ruta del `.nup` no puede pasar de 1023 bytes (`nup_path_too_long`).

## Preparación (build)

- Orden: `Longshot.exe build --game {input:game} --profile {config}/Longshot --output recomplauncher --compile-shaders most`, y detrás los argumentos de las casillas marcadas.
  - `Longshot.exe` es el builder (`longshot-builder`) hecho programa de ventana: solo cambian los 2 bytes del subsistema PE (`releases.md`).
  - El perfil `{config}/Longshot` es `%APPDATA%\Longshot`. En su `profile.json` el builder guarda la copia (`game`), las escaladoras y las licencias aceptadas.
  - El juego se monta en `{install}/builds/default`.
- Casillas (`prepare.options`):
  - `all_shaders`, apagada: añade `--compile-shaders all` («about 40% longer»).
  - `dlss`, solo con NVIDIA y con licencia («NVIDIA RTX SDKs license»): `--upscaler dlss --accept-licenses nvidia`.
  - `xess`, solo en Windows y con licencia («Intel Simplified Software License»): `--upscaler xess --accept-licenses intel`.
  - **FSR 4 no está**, aunque el builder lo admite (`--upscaler fsr4 --accept-licenses amd`): baja las dos DLL de AMD (`docs/user/advanced.md`, «AMD FSR 4»; `build-driver/src/runtimes.rs`). La añade el catálogo.
- Salida (`--output recomplauncher`; `build-core/src/report.rs`, `launcher_line`):
  - `progress <0..1, con 3 decimales> <paso>`, como mucho una línea por cada milésima de avance;
  - `error <texto en una línea>`, al fallar;
  - todo lo demás es registro (`compile: N of M units to build`, `warning: …`, `supported (build e0f3ccfa): …`).
- La compilación ocupa la barra hasta 0,9 y los shaders, el resto. Acaba con `progress 1.000 Done`.

| Tramo | Fase | Texto |
|---|---|---|
| 0 | herramientas | `Unpacking the builder's tools (once for this release)` (`longshot-builder/src/main.rs`) |
| 0–0,135 | read | `Reading your game files`, `Indexing the game's romfs` (`build-driver/src/build.rs`) |
| 0,135–0,234 | lift | `Translating the game's code` (`lift/src/whole/mod.rs`) |
| 0,234–0,783 | compile | `Compiling the game` |
| 0,783–0,9 | finish | `Putting the game folder together` |
| 0,9–1 | shaders | `Preparing the shaders` (`build-driver/src/shaders.rs`), y al final `Done` |

- Duración:
  - El manifiesto dice «10 to 20 minutes the first time»; la guía, «about 10 minutes on a fast PC».
  - Lo medido por ellos (`build.md`, «Build times»): 180 s de compilación en un Ryzen 9 7900X y unos 5 minutos de shaders en una RTX 3090 con `most`.
  - Una actualización sin cambios tarda unos 2 s (ver el apartado siguiente).
- `done`: `{install}/builds/default/longshot_build.json`, el registro de la carpeta.
- No pasa el testigo: los compiladores y la preparación de shaders son hijos del builder y acaban antes que él.
  - Con `--output recomplauncher` no abre ventanas, y si tuviera que preguntar algo, toma la respuesta como un no (`confirm_declined`).
- Códigos de salida del paso (`build-events.md`, «Exit status»): 0 hecho, 1 parado (lo explica la línea `error`), 2 orden no válida, 123 perfil en uso.
- Errores de la copia, con su texto exacto (`checks.rs`, `nup.rs`):
  - «This is build X. Longshot supports build e0f3ccfa.»
  - «… is not a .nup package. Choose the .nup file your dumper wrote.» y «Choose your .nup, or the dump's exefs folder.»
  - «This .nup has no game executable (no exefs/main).» y «… is not a game executable.»
  - «The .nup file is incomplete…», «The .nup file ends early…», «The romfs folder … does not hold the game's files…» y «The game dump still has N damaged files with no replacement…»
  - «Could not open your .nup file …»
  - «… another program has that part of the file locked…» (un programa de copias de seguridad, de sincronización o el antivirus).
- Caché (`longshot-builder/src/main.rs`, `installation_cache`; `build.md`, «Where things are»):
  - En una instalación nueva de Windows está en `%LOCALAPPDATA%\Longshot\cache\longshot-builder`: carpeta de trabajo, almacenes de objetos y de lifts, runtimes de las escaladoras y shaders.
  - `{install}/cache` solo se usa si ya existe y tiene datos. `releases.md` aún dice que va en `{install}/cache`; manda el código.
  - Se queda en 12 GB como mucho, borrando lo que lleva más tiempo sin usarse. La primera compilación necesita unos 5 GB libres, y el builder avisa por debajo de 3 GB (`low_disk_space`).
- Requisitos (`docs/user/requirements.md`):
  - Windows 10 u 11 de 64 bits.
  - Procesador de 4 núcleos x86-64-v3, con **AVX2** obligatorio. Sin él, la release no compila (`cpu_too_old`) y solo queda el canal «Main» del Longshot Launcher, que compila desde el código.
  - Gráfica con Vulkan 1.3 y 6 GB (GTX 1060 6 GB o 1660, RX 5500 XT). Recomiendan mesh shaders y 8 GB (RTX 3060, RX 6600 XT); con 4 GB puede ir con el preset Minimum.
  - 12 GB de RAM (16 recomendados) y 10 GB libres aparte de la copia, mejor en un SSD.
- No está firmado, y Defender suele tomarlo por `Trojan:Win32/Wacatac.H!ml`, un falso positivo (`common-issues.md`; guía en https://longshot.magicbean.dev/help/antivirus/).

## Actualizar sin volver a pedir la copia

**Sí se puede. Longshot está hecho para recompilar cada versión nueva con la misma copia, sin volver a pedirla.**

1. **No hay nada que guardar de la copia, porque nunca se extrae.**
   - El juego lee el `.nup` en su sitio, al compilar y al jugar. Por eso el manifiesto no lleva `keeps_copy` («nothing of it is copied, and there is no `keeps_copy`», `releases.md`).
   - La copia tiene que seguir donde estaba de todas formas: sin ella, el juego tampoco arranca.
2. **La ruta queda guardada en dos sitios:**
   - en nuestro launcher, en `game.inputs.game` (`runPrepare` la guarda al terminar bien);
   - en Longshot, en `%APPDATA%\Longshot\profile.json` (clave `game`). `build --profile` sin `--game` usa esa («each kept from the file when not given; a new one needs `--game`», `build.md`, tabla de opciones).

   Además, el `Longshot.exe --profile …` de Jugar hace una comprobación rápida y, si hace falta, se recompila solo con esa ruta.
3. **El builder aprovecha casi todo de una versión a otra** (`build.md`, «What builds again» y «Build times»):
   - la lectura se hace siempre (alrededor de 1 s);
   - el lift se salta si su clave no cambia;
   - un objeto solo se recompila si cambió su compilador, sus flags o su fuente («a new builder version that lifts the same units compiles nothing of the game»), y el enlazado se salta si nada cambió;
   - una actualización sin cambios tarda unos 2 s;
   - los shaders se guardan por el sello del traductor y el driver (`<cache>/shaders/<sello>/<driver>/`). v4.0.0 y nightly-1227 tienen los mismos sellos (`compiler ec3d8c63…`, `translator 407dae40774453a4`, en sus `-windows-x64.json`), así que entre ellas no se vuelven a preparar.

   Todo esto vale porque la caché se queda donde está: nuestro launcher instala encima (`installer.ts`), sin tocar `builds/default` ni la caché de `%LOCALAPPDATA%`.
4. **Nuestro launcher ya lo hace solo:** `prepareAfterUpdate` (`launcher.ts`, l. 701–714), sin commit en el momento de esta inspección.
   - Al terminar la actualización, `installer.ts` (l. 143) vuelve a lanzar la preparación en segundo plano, con su barra y sin abrir ninguna ventana: `build --game <la misma ruta>`, con las mismas casillas.
   - Antes comprueba que la ruta sigue existiendo (`runPrepare`).
   - En el último commit (HEAD) esto no está: después de actualizar, el juego se queda en «Falta prepararlo» y hay que abrir «Preparar», aunque la copia ya sale rellenada.

**Cuándo vuelve a pedir la copia:**
- si el `.nup` se movió, se borró o su disco no está conectado (y entonces el juego tampoco arrancaría);
- si el juego nunca se preparó desde nuestro launcher, por ejemplo una carpeta incorporada, porque `game.inputs` está vacío. Se arregla leyendo `game` de `profile.json` (ver «Falta»);
- si alguna versión futura pidiera otra build del juego. Hoy todas piden `e0f3ccfa`.

**Lo que no hay que poner:**
- `keeps_copy`. `expand` quitaría `{input:game}` y dejaría `--game` sin valor. El builder tomaría `--profile` por la copia y saldría con código 2. Tampoco admite `--game=<ruta>`: solo acepta esa forma en `--output=` (`main.rs`, `parse`).
- `keep_on_update`. La recompilación pasaría al momento de Jugar, dentro de la ventana de progreso de Longshot y sin nuestra barra. En Big Picture, ni siquiera se vería.

**Lo que de verdad cuestan las nocturnas es la descarga:** unos 160 MB por versión, cuando sus parches ocupan de 0,4 a 28 MB (ver «Parches»).

## Partidas

- `saves` del manifiesto:
  - `{config}/Longshot/saves/save`: las partidas de ahora, en `save\5a3c9e1f0b7d24680000000000000001\slot_NN\`. El ID de usuario es siempre el mismo (`saves.md`).
  - `{local}/longshot/save` y `{local}/longshot/mouse_sens.txt`: es la ruta de Linux; en Windows no suele existir.
  - `{config}/Longshot/save` y `{config}/Longshot/mouse_sens.txt`: las del Longshot Launcher 1.x, y las del juego arrancado sin perfil.
  - `folders.saves` abre la primera que exista.
- `save-work\`, al lado de `save\`, es la partida mientras se escribe; el juego la pasa a `save\` al confirmar. No se copia, y está bien que no se copie.
- Lo que guardan los mods de cada partida va en otro sitio: `{config}/Longshot/saves/modstore/save/<uid>/slot_NN/` (`saves.md`, `profiles.md`). Hoy no se copia, y conviene un `saves_add`.
  - Las partidas propias de un mod (`save/.profiles/<nombre>/`) ya están dentro de `save`.
  - Lo global de los mods (`%APPDATA%\Longshot\modstore\`) no es de ninguna partida.
- El Longshot Launcher guarda sus perfiles aparte, en `%LOCALAPPDATA%\Longshot\data\profiles\<perfil>\saves\save\`, y sus copias en `%LOCALAPPDATA%\Longshot\save-backups\` (`updates-and-saves.md`).
  - Quien venga de él no verá aquí sus partidas: tiene que copiarlas a `%APPDATA%\Longshot\saves\save\` con el juego cerrado.
  - Es el mismo choque que cuenta el issue #3352 (`play --profile` frente a los perfiles de su launcher).
- Mientras el juego corre, Longshot bloquea las partidas con `<perfil>/.longshot-save-transfer.lock` (`build.md`, «The saves held while the game runs»).
  - Un launcher que cambie una partida lo coge mientras tanto. Si sigue cogido 5 s cuando el juego arranca, el juego no arranca (121, `saves_busy`).
  - El nuestro no lo usa: restaura siempre con el juego cerrado.

## Ajustes

- `config`: `main` = `{config}/Longshot/settings/launcher.ini` (ini, claves sin sección). Es un fichero solo para RecompLauncher (`releases.md`, «RecompLauncher settings»).
  - Cada vez que arranca, el juego aplica sobre `settings/settings.toml` las líneas de ese fichero que han cambiado desde la última vez que lo leyó (`settings_now.rs`, `read_launcher`).
  - Por eso, lo que se cambie en el juego se queda hasta que se cambie esa fila en el launcher, y nuestra pestaña puede enseñar un valor viejo.
  - `build --profile` crea `settings\` antes del primer arranque.
- Los 15 ajustes del manifiesto, todos con `choices`:
  - `quality_preset` (0–6: Custom, Minimum 4 GB … Ultra 16 GB+, Auto), `fullscreen`, `frame_generation` y `frame_generation_multiplier` (2x–8x), `frame_pacing`;
  - `resolution` (Auto, 100 % … 50 %), `output_res` (2048x1152, 2560x1440, 3840x2160), `upscaling` (Off, Catmull-Rom, Lanczos), `sharpness`;
  - `handheld_profile`, `ultrawide` (16:9 o la forma del monitor; por defecto, 1), `fps_counter`;
  - `game_speed` (Per frame, Real time), `text_speed`, `controller_in_background` y `mouse_camera` (As the stick, Native, Off).
  - Las etiquetas y las ayudas están en inglés.
- El menú del juego (F1 o Insert) tiene muchas más filas (`docs/user/graphics-and-controls.md`, «Every setting»):
  - gráficos: Upscaler (FSR 3.1 siempre; DLSS, FSR 4 y XeSS si la compilación los trae), DLSS model, FSR 4 model, Anti-aliasing, Game frame rate cap (60 por defecto), V-Sync, HDR, NVIDIA Reflex, AMD Anti-Lag 2, filtro CRT, ReShade, sombras, niebla volumétrica y trazado de rayos (experimental);
  - audio;
  - juego: Field of view, Skip opening, Skip title screen, Discord status…

  Sus IDs y sus índices están en las declaraciones `settings` de los mods de sistema (`game/mods/*/mod.toml`), que no he leído.
- Variables del juego: `longshot_env.txt` en el perfil (`advanced.md`, «Switches»).
- Idioma:
  - Se elige con `--language <código>` al compilar, o con `language` en `profile.json`. Sin eso, toma el del sistema por `LC_*` y `LANG`; está por ver cómo lo elige en Windows.
  - No forma parte de la clave de la compilación (`build.md`).

## Mods

- Los carga el propio juego, sin un cargador aparte (`docs/user/using-mods.md`, `docs/dev/reference/mods.md`). Hay dos clases:
  - **Mods de Longshot.** Están escritos en TypeScript con su API y vienen en `.lsmod`, en `.zip` o en una carpeta con `mod.toml`.
    - Van aislados: cada cosa que pueden hacer es un permiso que el jugador concede en la pestaña Mods.
    - Los que traen sus propios enganches, usan el nivel «unsafe» o llevan parches de ExeFS salen marcados como **Unsafe**.
  - **Mods en formato de emulador:** `romfs` (ficheros), `exefs` (parches `.ips` y `.pchtxt`, que se compilan dentro del juego) y `cheats` (Atmosphère).
- Dónde van:
  - Los que pone el jugador, en el perfil: `%APPDATA%\Longshot\mods\`, de uno a cuatro niveles por debajo.
  - Los que vienen de un repositorio, en el almacén del builder (`<cache>/mods/`).
  - El orden y si están encendidos, en `"mods"` de `profile.json`. Lo aceptado, en `trust.json`.
- Un mod copiado a mano **empieza apagado**: se enciende en el juego, en F1 → Mods.
- La carpeta `mods` de la carpeta del juego no se lee. La ayuda de la acción «Game folder» del manifiesto («with its log and mods folder») confunde.
- Encender o apagar un mod de código obliga a recompilar. El juego pide al builder que lo reinicie con `args.build`, como mucho 3 veces seguidas (`build.md`, «Building again for the game»), y el builder recompila al Jugar, con su propia ventana.
- Comunidad:
  - No hay tienda central. Los autores publican repositorios de mods firmados, que se añaden en el Longshot Launcher («Manage repositories»).
  - La documentación trae decenas de mods de ejemplo (`docs/modding/README.md`).
  - En los issues salen un aleatorizador (Kaepora, #3128) y una cámara libre (#3316).
- El builder trae un comando `mod` (`Longshot.exe --profile … mod …`): las herramientas de la API, con `--output json` y códigos 0, 1, 2 y 77.
  - Daría para una pestaña de Mods propia, pero no he leído `mod-ops.md`.
- Issues abiertos sobre mods:
  - #3348 (alta): con el ratón no se aplica lo elegido en los desplegables de la pestaña Mods.
  - #3316: no se puede conceder el permiso del mod Freecam.
  - #3128 (alta): se cierra al entrar en el Dominio Zora con el aleatorizador Kaepora.
  - #2953 (alta, en Linux): un parche de ExeFS detiene la compilación.
  - #2616: vuelve a preparar los shaders después de cambiar un mod.

## Logros

- El juego no tiene. Ningún fichero, documento ni ruta de los 6590 del repositorio habla de «achievement» o «trophy». El #3348 nombra un mod de desarrollo con avisos que no está publicado.
- **Los pone el launcher: 36** de los 42 de la lista `oot` del catálogo, en español. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `*\slot_*\progress.sav`, que solo se lee (`src/main/savereaders/zelda.ts`, `longshot`). La partida es una tabla con el resumen del nombre de cada dato y su valor. Los nombres, de la documentación del proyecto (`docs/dev/reference/saves.md`, `docs/modding/reference.md` y `docs/modding/items.md`).
  - Busca la carpeta donde la tenga el juego: `{config}\Longshot\saves\save`, `{local}\longshot\save` o `{config}\Longshot\save`.
  - Faltan seis, porque no se ha encontrado dónde los apunta: las seis pruebas del castillo, las ranas, las cuatro botellas y los tres de las Skulltulas doradas (10, 50 y 100).
- **Comprobado con partidas de verdad**, también las de ejemplo del proyecto, y con partidas hechas a mano (`tests/logros-partidas.mjs`). Todos los nombres que usa el lector están en ellas, también los de lo que aún no se tiene.

## Releases, firmas y parches delta

- **Forgejo, no GitHub:**
  - La API está en `https://git.magicbean.dev/api/v1/repos/MagicBeanDev/Longshot/…`. Va sin sesión y devuelve como mucho 50 por página (`limit`).
  - Con tantas nocturnas, la última estable sale pronto de la primera página. `?pre-release=false` funciona: lo he probado y devuelve v4.0.0, v3.2.0, v3.1.1, v3.1.0 y v3.0.0.
  - Los ficheros de una release no traen `digest`.
  - `browser_download_url` redirige (302) a `git-cdn.magicbean.dev`, que admite rangos (206).
  - Cloudflare corta con «error code: 1015» si se piden varias cosas seguidas: me pasó con 4 ficheros pedidos sin pausa. El launcher, ante un 429, usa lo que ya sabía de la API y, al descargar, espera y lo vuelve a pedir (2, 5 y 10 s, o lo que diga `Retry-After`).
  - El issue #74 de Longshot pide justo esto a RecompLauncher («can only install from GitHub releases: ask its makers for Forgejo or manifest-URL support»). `releases.md` reconoce que su formato no dice de dónde sale el programa ni admite deltas.
- **`SHA256SUMS` y `SHA256SUMS.sig`** (967 y 97 bytes en v4.0.0):
  - Una línea `<sha256>  <nombre>` por cada fichero de la release: el zip de RecompLauncher, el `.exe`, el `.json`, los de Linux, los símbolos, `tools.lock` y los parches.
  - La firma es ECDSA P-256 con SHA-256, en DER y base64, sobre los bytes exactos del fichero. La clave pública está en `scripts/release_keys.json` (SPKI; el SHA-256 de la clave es `5e18330371d7f5aaf089317806d64ccb255a5fea3a7cb063ce03a2d8de41b48c`) y es la misma que lleva el Longshot Launcher.
  - **Comprobado con `crypto.verify` de Node: la firma es válida en v4.0.0 y en nightly-1227.**
  - Sirve para comprobar la descarga. El launcher la comprueba con esa clave, fijada en el catálogo (`sumsKey`), antes de bajar el zip (ver «Qué hace ya el launcher»).
- **`longshot-builder-<v>-windows-x64.json`** (401 bytes en v4.0.0):
  - Trae `channel` (`stable` o `nightly`), `full` (nombre, SHA-256 y tamaño del `.exe` de consola), `deltas` (`from`, `from_sha256`, `long: 30`, `name`, `sha256`, `size`), `platform`, `stamps` (`compiler` y `translator`, los de las cachés), `v: 1` y `version`.
  - Su propio SHA-256 está en `SHA256SUMS`.
  - v4.0.0 no tiene deltas, porque viene de las v3. nightly-1227 tiene 4: desde 1217, desde 1219, desde 1226 y desde v4.0.0.
- **Parches `.zst-patch`**: se hacen con `zstd --patch-from=<.exe de consola anterior> --long=30` (`releases.md`).
  - Hay uno desde cada una de las 3 releases anteriores del canal y, en las nocturnas, otro desde la última estable.
  - Ocupan de 0,4 a 28 MB, frente a los 160 MB del zip. El de 1226 a 1227 son 404 805 bytes: un frame de zstd de un solo segmento cuyo tamaño de contenido (159 769 468) es el del `.exe` nuevo.
  - Parchean el `.exe` de consola, no el zip. Para usarlos:
    1. Pasar a consola el `Longshot.exe` instalado: subsistema 3, en 2 bytes en la posición de la cabecera PE + 92.
    2. Comprobar que su SHA-256 es `from_sha256`.
    3. Descomprimir el parche usando el `.exe` viejo como diccionario, con `windowLogMax` 30.
    4. Comprobar que el resultado da `full.sha256`.
    5. Volver a poner el subsistema 2.
    6. Leer por rangos el `recomplauncher.json` nuevo del zip (14 KB).
  - El zstd de Node 24 admite la opción `dictionary`: una prueba de ida y vuelta con datos inventados salió bien, pero no lo he probado con un parche real.
  - El builder hace lo mismo con su orden `fetch` (cadenas de hasta 5 parches y, si algo falla, el fichero entero), pero eso es ejecutar el builder para que se actualice.
- **Las v3.x tienen otro formato**: `LongshotBuilder-<v>-windows-x64.zip`, de `make_game.py`, con otro manifiesto.
  - El `asset` propuesto no casa con ellas, pero `pickAssetDetail` acaba eligiendo ese zip por puntuación.
  - Así, la pestaña Versiones ofrecería «volver» a una v3 encima de una v4.
- **Enlaces**:
  - Discord: https://discord.gg/magicbean
  - Web y guía: https://longshot.magicbean.dev/ (requisitos en `/requirements/`, ajustes en `/settings/`, partidas en `/saves/` y antivirus en `/help/antivirus/`).
  - La wiki tiene 17 páginas, todas para desarrolladores.
- **707 issues abiertos** (98 críticos, 138 de prioridad alta y 264 de baja). Los que afectan a jugar desde aquí:
  - Instalar y actualizar:
    - #1674 (crítico): al actualizar del rc7 al rc8 no compilaba, y desde cero sí; con su propio launcher.
    - #2469: la actualización se queda en el 0 %.
    - #3079: la nightly-1022 rompe clang.
    - #1906: en Linux, la caché de objetos no se aprovecha de una nocturna a otra.
  - Partidas: #3338 (crítico: se cierra al cargar la partida más reciente) y #3352.
  - Cierres y gráficos: #3351 (GTX 1660 Ti), #3224 (Templo del Agua), #3170 (gráfica integrada de Intel), #3145 (RX 5500 XT), #2982 (GTX 960M) y #3353 (canal Main en una GTX 1650, `0xc000001d`).
  - Mods: los de arriba.

## Qué debe hacer el launcher

La entrada está en `catalog/catalog.json` desde el 2026-12-06. Sin el parche del manifiesto (abajo), es esta:

```json
{
  "id": "longshot",
  "name": "Zelda: Ocarina of Time",
  "project": "Longshot",
  "repo": "MagicBeanDev/Longshot",
  "host": "git.magicbean.dev",
  "console": "switch2",
  "description": "Ocarina of Time de Switch 2 recompilado a un programa nativo de Windows con Vulkan a partir de tu copia: cualquier resolución, ultrapanorámico, más de 60 fps, DLSS, FSR o XeSS, trazado de rayos experimental y mods.",
  "requires": "Tu copia de The Legend of Zelda: Ocarina of Time para Switch 2 (programa 0400486024DEC000) con la actualización v131072 (build e0f3ccfa): un .nup o .nx descifrado, o una carpeta con romfs y exefs. El juego lee sus archivos de tu copia: déjala donde está. Procesador con AVX2, gráfica Vulkan 1.3 con 6 GB, 12 GB de RAM y unos 10 GB libres.",
  "tags": ["Ultrapanorámico", "Más de 60 fps", "DLSS / FSR / XeSS", "Mods"],
  "asset": "^longshot-builder-.*-windows-x64-recomplauncher\\.zip$",
  "sumsKey": "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE5PKAyo4V9MLugswS3bMuUstnNAeNqaQBHbrDfpyhHu58osA/N8hEFI7WXqMwFh1oUFYfLaCe+AkTQ5IlTWirCQ==",
  "links": [
    { "label": "Discord", "url": "https://discord.gg/magicbean" },
    { "label": "Web y guía", "url": "https://longshot.magicbean.dev/" },
    { "label": "Si el antivirus lo bloquea", "url": "https://longshot.magicbean.dev/help/antivirus/" }
  ],
  "art": {
    "cover": "https://recomplauncher.com/media/pc-hookshot-cover-1fae90af.jpg",
    "icon": "https://git.magicbean.dev/MagicBeanDev/Longshot/raw/branch/main/assets/longshot-window.png"
  }
}
```

- **`host`**: el repositorio está en git.magicbean.dev. Solo lo entiende el launcher que trae Gitea y Forgejo (el siguiente a la 0.2.1).
  - Un launcher anterior buscaría `MagicBeanDev/Longshot` en GitHub, no lo encontraría y no podría instalarlo.
  - Los launchers leen el catálogo del repositorio en cuanto sale. **Hay que publicar a la vez esta entrada y la versión nueva.**
- **`sumsKey`**: la clave pública de `scripts/release_keys.json` (SPKI en base64; el SHA-256 de la clave es `5e18330371d7f5aaf089317806d64ccb255a5fea3a7cb063ce03a2d8de41b48c`).
  - Con ella, el launcher solo instala lo que nombra el `SHA256SUMS` firmado de la release.
  - Si Longshot cambia de clave, las versiones nuevas no se instalarán hasta poner aquí la nueva. Se ve en ese archivo del repositorio y en `docs/dev/reference/releases.md`, «Signing».
- No lleva `exe` ni `saves`, porque el manifiesto ya los trae.
- No lleva `prerelease`: por defecto, la estable. Las nocturnas se activan en Ajustes con las versiones preliminares, o se eligen en Versiones.
- Imágenes: el proyecto solo tiene logotipos cuadrados, que valen para `art.icon` y `art.logo` pero no para carátula ni fondo (`assets/branding/PROVENANCE.txt`).
  - `assets/longshot-window.png`, de 256 px, aprobado por el dueño de la marca: es el icono.
  - `assets/branding/longshot-hero.png`, de 619 px.
  - La carátula es la de Hookshot, de la que Longshot es la continuación. Es la misma que pone el catálogo de RecompLauncher a Longshot.
  - Sin `hero` ni `logo`: los de Hookshot llevan su nombre.

Parche del manifiesto, que va en la misma entrada:

```json
{
  "manifest": {
    "inputs": [
      { "id": "game", "label": "Tu copia de Ocarina of Time para Switch 2, versión 131072 (build e0f3ccfa): un .nup (o .nx), o la carpeta que tiene su romfs y su exefs.", "help": "Longshot no copia tu juego: lo lee de ahí cada vez que compilas y cada vez que juegas. Déjalo donde está; si lo mueves, prepara otra vez eligiéndolo en su sitio nuevo." }
    ],
    "saves_add": ["{config}/Longshot/saves/modstore"],
    "folders": { "mods": [{ "path": "{config}/Longshot/mods" }] },
    "exit_codes": {
      "120": "Longshot aún no está compilado. Pulsa «Preparar» para compilarlo con tu copia del juego.",
      "121": "Longshot no ha podido compilar, actualizar o arrancar el juego. El motivo está en logs\\longshot_update.log, dentro de la carpeta del juego (botón «Carpeta del juego»).",
      "123": "Longshot ya está abierto con este perfil. Cierra el juego, o espera a que acabe su compilación, y vuelve a abrirlo."
    },
    "prepare": {
      "label": "Compilando el juego con tu copia (de 10 a 20 minutos la primera vez)",
      "texts": {
        "Unpacking the builder's tools (once for this release)": "Desempaquetando las herramientas de compilación (una vez por versión)",
        "Reading your game files": "Leyendo los archivos de tu juego",
        "Indexing the game's romfs": "Indexando el romfs del juego",
        "/^Translating\\b.*$/": "Traduciendo el código del juego",
        "Compiling the game": "Compilando el juego",
        "Putting the game folder together": "Montando la carpeta del juego",
        "Preparing the shaders": "Preparando los shaders",
        "Done": "Listo"
      },
      "wrong_input": [
        { "match": "This is build [0-9a-f]+\\. Longshot supports build", "input": "game", "reason": "Esa copia no es la versión que pide Longshot: hace falta la actualización v131072 (build e0f3ccfa). Actualiza el juego en tu Switch 2 y vuelve a volcarlo." },
        { "match": "is not a \\.nup package|Choose your \\.nup, or the dump's exefs folder", "input": "game", "reason": "Eso no es una copia del juego: elige el .nup (o .nx) que escribió tu volcador, o la carpeta que tiene romfs y exefs." },
        { "match": "has no game executable|is not a game executable", "input": "game", "reason": "A esa copia le falta el ejecutable del juego (exefs/main) o no está descifrada: vuelve a volcarla." },
        { "match": "\\.nup file is incomplete|\\.nup file ends early|does not hold (all of )?the game's files|damaged files? with no replacement", "input": "game", "reason": "Tu copia está incompleta o dañada: espera a que termine de copiarse, o vuelve a volcar el juego y elige el volcado completo." },
        { "match": "Could not open your \\.nup file", "input": "game", "reason": "No puedo abrir tu .nup: quizá lo moviste, lo borraste o su disco no está conectado. Elígelo otra vez." },
        { "match": "another program has that part of the file locked", "input": "game", "reason": "Windows no deja leer tu .nup: un programa de copias de seguridad, de sincronización o el antivirus lo tiene bloqueado. Ciérralo y prepara otra vez, o copia el .nup a otra carpeta." }
      ],
      "exit_codes": {
        "1": "Longshot no ha podido compilar el juego: el motivo está en la línea «error …» de abajo. Si es un fallo del propio compilador, el registro completo es build.log, en la carpeta work de su caché (normalmente %LOCALAPPDATA%\\Longshot\\cache\\longshot-builder\\work).",
        "2": "Longshot no ha entendido la orden de preparación: la línea de abajo dice qué opción no conoce.",
        "123": "Longshot ya está abierto o compilando con este perfil. Cierra el juego, o espera a que acabe esa compilación, y prepara otra vez."
      },
      "eta_span": [0.9, 1],
      "min_free_gb": 3,
      "options": [
        { "id": "all_shaders", "label": "Compilar todos los shaders", "note": "Prepara también los pipelines previstos: tarda un 40 % más, por pipelines que casi nunca se usan al jugar." },
        { "id": "dlss", "label": "NVIDIA DLSS y generación de fotogramas", "note": "Descarga los ficheros de DLSS de NVIDIA durante la compilación para que el menú del juego ofrezca DLSS. No compartas nunca la carpeta del juego." },
        { "id": "xess", "label": "Intel XeSS", "note": "Descarga la biblioteca XeSS de Intel durante la compilación para que el menú del juego ofrezca XeSS, pensada para las gráficas Intel Arc. No compartas nunca la carpeta del juego." },
        { "id": "fsr4", "label": "AMD FSR 4", "note": "Descarga durante la compilación las dos DLL de FSR 4 de AMD para que el menú del juego ofrezca FSR 4. No compartas nunca la carpeta del juego.", "gpu": "amd", "os": ["windows"], "args": ["--upscaler", "fsr4", "--accept-licenses", "amd"], "license": { "name": "AMD FSR SDK license", "url": "https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK/blob/7539ae8b6568ad29ed78a753404351daf3b5cca7/Kits/FidelityFX/docs/license.md" } }
      ]
    },
    "settings": [
      { "id": "preset", "label": "Calidad", "help": "Ajusta a la vez la resolución, el escalado, la generación de fotogramas y los límites de memoria de vídeo para una gráfica con esa memoria. Si cambias a mano casi cualquier otra fila, vuelve a Custom." },
      { "id": "fullscreen", "label": "Pantalla completa", "help": "Llena la pantalla con el juego, sin el borde de la ventana." },
      { "id": "framegen", "label": "Generación de fotogramas", "help": "Crea fotogramas extra entre los del juego para que el movimiento sea más suave. Añade un poco de retraso a los controles y en los movimientos rápidos pueden verse defectos." },
      { "id": "pacing", "label": "Ritmo de fotogramas", "help": "Muestra cada fotograma a intervalos iguales: menos tirones, a cambio de hasta un fotograma de retraso." },
      { "id": "resolution", "label": "Resolución del 3D", "help": "Con qué nitidez se dibuja el 3D. Auto deja que el juego la baje cuando la gráfica va justa." },
      { "id": "output", "label": "Resolución de salida", "help": "El tamaño del fotograma entero antes de escalarlo a tu ventana. Cuenta al volver a abrir el juego." },
      { "id": "upscaling", "label": "Filtro de escalado", "help": "El filtro que escala la imagen a tu ventana. Lanczos es el más nítido." },
      { "id": "sharpness", "label": "Nitidez", "help": "Enfoca la escena 3D, no el HUD, los menús ni los vídeos. Demasiada deja halos en los bordes." },
      { "id": "handheld", "label": "Perfil portátil", "help": "Ejecuta el juego como si la consola estuviera fuera de la base: menos resolución y menos carga para la gráfica. Cuenta al volver a abrir el juego." },
      { "id": "ultrawide", "label": "Relación de aspecto", "help": "La forma de la imagen: la de tu monitor (por defecto; más ancha en un ultrapanorámico, más estrecha en 4:3 o 16:10) o el 16:9 del juego. Cuenta al volver a abrir el juego." },
      { "id": "fps", "label": "Contador de FPS", "help": "Muestra los fotogramas por segundo en la esquina superior derecha." },
      { "id": "speed", "label": "Velocidad del juego", "help": "Per frame ralentiza el juego cuando va por debajo de 60 fps. Real time mantiene la velocidad normal hasta 15 fps." },
      { "id": "text", "label": "Velocidad del texto", "help": "Lo rápido que aparecen los diálogos. Instant enseña cada página de golpe." },
      { "id": "background", "label": "Mando en segundo plano", "help": "El mando sigue funcionando aunque otra ventana tenga el foco." },
      { "id": "mousecam", "label": "Cámara con el ratón", "help": "Native gira la cámara con el ratón uno a uno. As the stick usa el ratón como si fuera el stick derecho." }
    ],
    "actions": [
      { "id": "saves", "label": "Partidas", "help": "Dónde se guardan tus partidas." },
      { "id": "game", "label": "Carpeta del juego", "help": "El juego compilado y sus registros (logs). Los mods no van aquí." },
      { "id": "mods", "label": "Carpeta de mods", "help": "Los mods de tu perfil (%APPDATA%\\Longshot\\mods). Un mod que copies aquí empieza apagado: actívalo en el juego, menú F1, pestaña Mods.", "open": "mods" }
    ]
  }
}
```

Comprobación:
- El JSON es válido y se ha unido al manifiesto real con `mergeManifest`.
  - Quedan igual el programa, los argumentos, `done`, `start`, `saves`, los formatos y `check`.
  - Los 15 ajustes conservan sus `choices` y sus `defaults`.
  - Las 3 casillas conservan `args`, `license`, `gpu` y `os`.
  - Se añaden FSR 4, `folders.mods` y la acción «Carpeta de mods».
- Los 8 textos se han probado con `makeTranslator` sobre todos los textos de paso que imprime el builder, sin que quede ninguno sin traducir.
  - El del paso de traducir es una expresión: el código dice «Translating the game's code» en `lift/src/whole/mod.rs` y «Translating the game to PC code» en el ejemplo de `build-core/src/report.rs`, y así valen los dos.
- Las 6 reglas reconocen 14 errores reales y no saltan con 13 líneas normales, entre ellas `supported (build e0f3ccfa): This is the version Longshot supports…`.
- Con el `asset` se eligen `…v4.0.0-windows-x64-recomplauncher.zip` y `…nightly-1227-568c1307-windows-x64-recomplauncher.zip`.
- Las opciones de los ajustes se quedan en inglés (Off, On, Custom…). Traducirlas obliga a copiar sus `set`, que son índices del menú del juego y cambiarían con él.
- `eta_span: [0.9, 1]`. La compilación mueve la barra al ritmo del tiempo, pero los shaders (el último 10 %) tardan tanto como ella o más. Fuera de ese tramo no se estima.
- `min_free_gb: 3` es el límite con el que avisa el builder. El launcher lo mide en el disco del juego, y la caché está en C:.

## Qué hace ya el launcher y qué falta

Hecho (2026-12-06, sin publicar todavía):

- **La entrada del catálogo**, con el parche del manifiesto de arriba.
- **Releases de Forgejo con `host`.**
  - Lista las releases de 50 en 50, con `pre-release=false` para la estable, y en Versiones añade las estables que las nocturnas dejan fuera.
  - No manda la sesión de GitHub, tampoco al descargar (`download.ts` no envía cabeceras de la cuenta).
  - Descubrir acepta el enlace: `parseRepoInput("https://git.magicbean.dev/MagicBeanDev/Longshot")` da `{repo, host}` (probado).
  - El catálogo de RecompLauncher nombra estos repositorios con el servidor delante (`git.magicbean.dev/MagicBeanDev/Longshot`): Descubrir los entiende y sabe si ya los tienes.
- **Descarga comprobada** (`checksums.ts`).
  - Antes de bajar el zip, lee `SHA256SUMS` y `SHA256SUMS.sig`, y comprueba la firma con `sumsKey`.
  - Si la firma no cuadra, falta o no nombra el zip, no instala nada, ni siquiera la copia de seguridad previa.
  - El zip se comprueba con el SHA-256 de esa lista.
  - Probado con las firmas reales de la 4.0.0 y de nightly-1227: un solo bit cambiado ya no vale.
- **Paciencia con Cloudflare**:
  - ante un 429 de la API, el launcher usa lo que ya sabía;
  - al descargar, espera y lo vuelve a pedir;
  - las sumas y la firma se piden una detrás de otra.
- **`RECOMPLAUNCHER_MODE=bigpicture`** al jugar desde Big Picture (también desde Moonlight). Así Longshot no abre encima su ventana de progreso ni sus avisos (`output.rs`, `decide`). Vale para todos los juegos que lean el contrato.
- **Nocturnas contra estables**: si alguna de las dos versiones no es un número, se comparan por fecha de publicación (`compareReleases`). Quien esté en una nocturna ve la estable siguiente como actualización.
- **El fichero correcto** con el `asset` propuesto, probado con las 63 releases.
- **Todo el manifiesto**:
  - la entrada de fichero o carpeta;
  - `start`, y `prepare` con su barra (`progress`) y `done`;
  - las casillas con `gpu`, `os` y licencia;
  - `exit_codes`, los ajustes en `launcher.ini` (claves sin sección), `saves` con `if` y las acciones que abren carpetas.
- **`check.nup_build_id` en carpetas** (`copycheck.ts`).
- **Recompilar tras actualizar con la misma copia, sin preguntar** (`prepareAfterUpdate`).
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Publicar** (prioridad alta): la entrada del catálogo y la versión del launcher con Gitea y Forgejo, a la vez (ver `host` arriba).
- **Probarlo con el builder de verdad** (prioridad alta, con el permiso del usuario).
  - La prueba aislada usa la carpeta de Longshot con su `recomplauncher.json` real y un `Longshot.exe` falso: portada, versiones del Forgejo, «Ya lo tengo», ventana de preparar, casillas, copia equivocada, ajustes y enlaces.
  - Lo que no cubre: compilar de verdad, jugar y las partidas.
  - Motivo: el builder escribiría en el `%APPDATA%\Longshot` real y en la caché de `%LOCALAPPDATA%`, porque `{config}` siempre es `app.getPath('appData')`, incluso con `--user-data-dir`. Además, hace falta un volcado propio del juego.
  - Para probarlo sin tocar nada del usuario, haría falta un catálogo de prueba que:
    - cambie `prepare.program` y `start.program` por un `.cmd` que imprima las líneas de arriba y escriba `builds/default/longshot_build.json`;
    - cambie `{config}` por una carpeta del perfil de prueba en `args`, `config` y `saves`.
- **Si falta la ruta de la copia, leerla de `game` en `%APPDATA%\Longshot\profile.json`** (prioridad baja). Puede ser una extensión del catálogo, por ejemplo `prepare.copy_from: {file, key}`.
  - Qué arreglaría: con una instalación incorporada, o si el launcher pierde su estado, pide la copia aunque Longshot ya sepa dónde está.
  - Por qué ahora es baja: el launcher ya recuerda la copia y la reutiliza al actualizar. Solo serviría la primera vez tras «Ya lo tengo», y obliga a leer el perfil de otro programa.
- **Elegir canal en cada juego, estable o nocturnas** (prioridad baja). Hoy se elige para todos los juegos a la vez (`includePrereleases`) o lo fija el catálogo (`prerelease`).
- **Licencias al actualizar** (prioridad baja).
  - El launcher repite el `--accept-licenses` de las casillas de la vez anterior. Si una versión nueva fija otro SDK, Longshot volvería a preguntar («an update asks again after the builder moves to a new pin»), y nosotros lo aceptamos sin enseñarlo.
  - Motivo: en el manifiesto, el `license.url` de DLSS apunta a `main`, no a la versión fijada. Habría que guardar la URL aceptada y volver a preguntar cuando cambie, al menos con XeSS y FSR 4, que sí la fijan.
- **Parches delta** (prioridad baja): los pasos de «Parches `.zst-patch`».
  - Ahorran unos 150 MB por nocturna.
  - Motivo de que sea baja: hacen falta zstd con diccionario y `windowLogMax` 30, cambiar el subsistema PE y leer el manifiesto del zip. Si algo falla, se descarga el zip entero.
- **`check.nup_build_id` en un `.nup`** (prioridad baja).
  - Habría que leer la tabla del paquete: la cabecera `NUP\x01`, el título de versión más alta y el ID de `exefs/main` en 0x40.
  - Motivo de que sea baja: el builder ya lo dice en el primer segundo y la regla `wrong_input` marca la copia. Serviría también para Recompia.
- **Más ajustes del menú del juego** (prioridad baja): límite de fps, V-Sync, HDR, campo de visión, saltar la intro, estado de Discord.
  - Motivo: hacen falta sus IDs y sus índices de `game/mods/*/mod.toml`, que no he leído. Además, las opciones del escalado dependen de lo que traiga cada compilación (`choicesFrom`).
- **Una pestaña de Mods para Longshot** con `Longshot.exe mod … --output json` (prioridad baja; no he leído `mod-ops.md`).
  - Encender un mod de código tiene que ser siempre una acción explícita del jugador, y obliga a recompilar.
- **La caché al desinstalar** (prioridad baja).
  - Se quedan hasta 12 GB en `%LOCALAPPDATA%\Longshot\cache\longshot-builder`.
  - Se podría ofrecer vaciarla, o añadir una acción `clear`: `clearTarget` ya permite vaciar carpetas de `%LOCALAPPDATA%`.
- **No ofrecer las v3.x en Versiones** encima de una v4 (prioridad baja). Con `asset`, si la release no trae ese fichero, no pasar a elegir por puntuación, al menos en este juego.
- **Importar las partidas del Longshot Launcher** (prioridad baja): de `%LOCALAPPDATA%\Longshot\data\profiles\<perfil>\saves\save\` a `%APPDATA%\Longshot\saves\save\`. Al restaurar, coger su `.longshot-save-transfer.lock`.
- **Por comprobar en una compilación real:** los registros pueden estar en `builds\default\diagnostics\logs\` y no en `logs\` (`profiles.md`). El manifiesto y el código 121 dicen `logs`.
- **Los seis logros que no salen** (prioridad baja): las pruebas del castillo, las ranas, las cuatro botellas y las Skulltulas. Motivo: no se ha encontrado dónde los apunta la partida.

## Linux

Inspeccionado para Linux: 2026-12-18 (estable v4.1.0, del 2026-12-08; su manifiesto, leído del zip de Linux; la documentación, de `main`). Este informe se escribió con la v4.0.0. Para Linux se ha mirado la v4.1.0.

### Fichero

- `longshot-builder-v4.1.0-linux-x64-recomplauncher.zip` (177,3 MB). Dentro van `Longshot`, con permiso de ejecución, y `recomplauncher.json` (inspección automática, `report.md`). Las nocturnas traen el suyo (unos 198 MB).
- El launcher lo elige solo: los demás ficheros de Linux de la release se descartan (`src/main/platformcore.ts`, l. 82-119):
  - el builder suelto, sin extensión;
  - `-symbols.tar.xz`, el `.json` y los `.zst-patch`.

  No hace falta `linux.asset`.
- El `SHA256SUMS` firmado nombra también los ficheros de Linux (ver «Releases, firmas y parches delta»). Con `sumsKey`, la descarga se comprueba igual que en Windows.

### Qué abre y preparación

- El manifiesto del zip es el de Windows. Nombra `["Longshot.exe", "Longshot"]` para jugar y para preparar, y en Linux vale `Longshot` (`src/main/manifest.ts`, l. 38-44 y 174-181). La preparación se queda, porque nombra un programa de Linux (l. 58-62). No hace falta `linux.exe`.
- El perfil es `--profile {config}/Longshot`, en Linux `~/.config/Longshot`. Es el que el propio Longshot dice que le daban a RecompLauncher hasta ahora en Linux (`docs/dev/reference/releases.md`, l. 555-556).
- Casillas de la preparación (`visibleOptions`, `manifest.ts`, l. 393-397):
  - DLSS sale en Linux con NVIDIA: el manifiesto le pone `os: ["windows", "linux"]`;
  - XeSS y la de FSR 4 del catálogo, no: son solo de Windows.
- El builder trae su compilador y sus herramientas (`docs/user/requirements.md`, l. 48-49). En Linux son clang, un sysroot con glibc 2.35 y el runtime de GCC 13, ffmpeg, SDL y OpenXR (`releases.md`, l. 97 y 357). No hay que instalar nada más.
- La caché, en una instalación nueva de Linux, está en `~/.cache/longshot/longshot-builder` (`docs/dev/reference/build.md`, l. 1035 y 1242-1243). El texto del catálogo para el código 1 dice `%LOCALAPPDATA%\Longshot\cache\…`.
- Sus avisos en ventana usan `zenity` o `kdialog` en Linux, si están, y nunca en Big Picture (`releases.md`, l. 584-585). Al preparar (`--output recomplauncher`) no abre ventanas.

### Partidas

- Las `saves` del manifiesto ya cuentan con Linux:
  - `{config}/Longshot/saves/save`: las del perfil, en `~/.config/Longshot/saves/save`;
  - `{local}/longshot/save` y `{local}/longshot/mouse_sens.txt`: la carpeta de usuario de Linux (`~/.local/share/longshot`), la de un arranque sin perfil (`docs/dev/reference/saves.md`, l. 43-47);
  - y el `saves_add` del catálogo, `{config}/Longshot/saves/modstore`.
- En Linux, el launcher da a `{config}` y `{local}` las carpetas XDG (`src/main/platformcore.ts`, l. 21-34). No hace falta `linux.saves`: con las mismas entradas, las copias van y vienen entre Windows y Linux (`src/main/saves.ts`, l. 83-96).
- Los ficheros son los mismos: las partidas del juego de Switch (`account.sav`, `option.sav` y `slot_NN/progress.sav`), con el mismo ID de usuario en todas las compilaciones. El proyecto dice que se pasan byte a byte (`saves.md`, l. 14-22 y 41-43).
- **A vigilar, también en Windows.** En `main` (PR #4129, 2026-12-16), el perfil pasa a `{install}/profile`:
  - las `saves` añaden `{install}/profile/saves/save` delante, y las demás bajan un puesto;
  - una copia hecha con la v4.1.0 no casaría por posición con la siguiente estable;
  - el `saves_add` y la carpeta de mods del catálogo (`{config}/Longshot/…`) se quedarían viejos.

  Hay que revisarlo cuando salga esa estable.

### Ajustes, mods y logros

- Ajustes: `{config}/Longshot/settings/launcher.ini`, o sea `~/.config/Longshot/settings/launcher.ini`. Valen igual.
- Mods: `{config}/Longshot/mods`, o sea `~/.config/Longshot/mods`. La carpeta vale, pero la ayuda de la acción del catálogo dice `%APPDATA%\Longshot\mods`.
- Logros: los del launcher, como en Windows (`{config}/Longshot`).

### Requisitos y problemas

- Linux de 64 bits con glibc 2.35 o más nueva, procesador con AVX2 y gráfica con Vulkan 1.3 (`requirements.md`, l. 8-10).
  - Mesa o el controlador de NVIDIA. Ubuntu 22.04, Debian 12, Fedora, Arch y SteamOS van (l. 45-46).
- Steam Deck (`docs/user/steam-deck-playbook.md`):
  - hay que compilarlo en la propia Deck: se compila para el procesador del PC que lo compila (l. 29-31);
  - mejor jugar desde el modo juego, a través de Steam. En el modo escritorio, la plantilla de escritorio de Steam puede mandar teclas además del mando (l. 90-93).
- Issues abiertos de Linux en su Forgejo:
  - #3808: no arranca en niri, con «Wayland display connection closed by server (fatal)»;
  - #3650 (crítico): «device lost» con RADV en Bazzite;
  - #3409: se cierra con el código 137;
  - #3581: no importa las partidas de Longshot 3.2.0 (Bazzite);
  - #3545, #3717, #3406, #3661 y #3951: rendimiento y gráficos;
  - Steam Deck: #716, #1522, #3579 y #3854 (el mando DualSense en el modo juego).
- Se cerraron el 2026-12-12 #2953 (un parche de ExeFS paraba la compilación en Linux) y #1906 (la caché de objetos no se aprovechaba entre nocturnas).
- Proton: no hace falta.

### Qué hace ya el launcher en Linux y qué falta

- Ya:
  - elige el zip de Linux y lo comprueba con el `SHA256SUMS` firmado;
  - prepara y abre `Longshot`, con su barra;
  - copia las partidas de `{config}` y `{local}`;
  - los ajustes de `launcher.ini` y la casilla de DLSS con NVIDIA.
- Hecho (2026-12-19), en la entrada `linux`: textos que no hablan de rutas de Windows (la ayuda de la acción `mods`, el código 121 y los de la preparación, con sus tres códigos) y una `note` con los requisitos.
- Falta, prioridad media (también en Windows): repasar `saves_add`, `folders.mods` y las posiciones de las partidas cuando salga la estable con `{install}/profile`.
- Falta, prioridad baja: explicar lo del modo juego en una Steam Deck.
- Sin probar en un Linux de verdad: ni compilar ni jugar.

## Fuentes

- https://git.magicbean.dev/MagicBeanDev/Longshot: `README.md`, `recomplauncher.json`, `tests/test_recomplauncher_json.py`, `scripts/release_keys.json` y `assets/branding/PROVENANCE.txt`.
- `docs/user/`: `requirements.md`, `getting-started.md`, `updates-and-saves.md`, `graphics-and-controls.md`, `advanced.md`, `common-issues.md` y `using-mods.md`.
- `docs/dev/reference/`: `releases.md`, `build.md`, `builder.md`, `build-events.md`, `profiles.md`, `saves.md`, `mods.md`, `mod-store.md`, `shader-preparation.md`, `switches.md` y `settings-declarations.md`.
- `builder/crates/`:
  - `longshot-builder/src/`: `main.rs`, `output.rs` y `progress.rs`;
  - `build-core/src/report.rs`;
  - `build-driver/src/`: `build.rs`, `folder.rs`, `shaders.rs`, `runtimes.rs`, `stages.rs` y `read.rs`;
  - `lift/src/whole/mod.rs`;
  - `game-files/src/`: `checks.rs`, `nup.rs` y `title.rs`.
- Releases v4.0.0 y nightly-1227-568c1307:
  - `SHA256SUMS`, `SHA256SUMS.sig` y `-windows-x64.json`;
  - el índice y el manifiesto del `-recomplauncher.zip`, leídos por rangos;
  - los 32 primeros bytes de un `.zst-patch`.
- API de Forgejo:
  - `/api/v1/version`, el repositorio y las releases (las tres páginas, y con `pre-release=false`);
  - el árbol de `main` (6590 rutas);
  - los issues abiertos (707, consultados el 2026-12-06);
  - la wiki (17 páginas, y la página «Links»).
- El launcher, en el árbol de trabajo del 2026-12-06:
  - `src/main/`: `releases.ts`, `forge.ts`, `checksums.ts`, `installer.ts`, `launcher.ts`, `manifest.ts`, `manifestmerge.ts`, `build.ts`, `copycheck.ts`, `config.ts`, `ipc.ts`, `util.ts`, `download.ts` y `assetpick.ts`;
  - `src/shared/`: `forge.ts` y `types.ts`;
  - `src/renderer/src/components/Dialogs.tsx`.
- **Linux** (consultado el 2026-12-18, sin sesión):
  - inspección: `node scripts/inspect-repo.mjs https://git.magicbean.dev/MagicBeanDev/Longshot --linux`, que lee por rangos el zip de Linux de la v4.1.0 y su `recomplauncher.json`;
  - el `recomplauncher.json` de `main` y el commit `52c9fdf8` (PR #4129);
  - `docs/user/requirements.md`, `updates-and-saves.md` y `steam-deck-playbook.md`; `docs/dev/reference/releases.md`, `build.md`, `saves.md` y `profiles.md`, de `main`;
  - issues #3808, #3650, #3409, #3581, #3545, #3717, #3406, #3661, #3951, #716, #1522, #3579, #3854, #2953 y #1906;
  - launcher: `src/main/platformcore.ts`, `manifest.ts` (`resolveProgram`, `gameManifest`, `visibleOptions`), `manifestmerge.ts`, `saves.ts` (`saveTargets`) y `checksums.ts`.
