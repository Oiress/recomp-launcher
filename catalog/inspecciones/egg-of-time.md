# Chrono Trigger · Egg of Time

> **Aviso de antivirus (2026-12-10).** En VirusTotal, 1 de 65 antivirus (Bkav Pro) marca como malware el zip de Windows de la v1.7.6 (`W32.Malware.FFB21431`). Ningún issue del proyecto habla de antivirus. Su README avisa de que SmartScreen puede bloquear el primer arranque porque el programa no va firmado. El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: power-pudu/egg-of-time · Licencia: MIT para `runtime/`, `tools/`, `scripts/` y los ficheros de compilación. Quedan fuera el juego, `config/` (la descripción del juego para el recompilador) y las piezas de terceros ([E] `LICENSE.md` L1–5 y L30–39). GitHub dice NOASSERTION · Inspeccionado: 2026-12-10
- Última release: v1.7.6, «Egg of Time v1.7.6: Android optimizations» (2026-12-10) · Fichero de Windows: `EggOfTime-v1.7.6-windows-x64.zip` (127,2 MB, sha256 `ee893d63db3ec46427daa2da019e3dd529bbca5841edc7152137bfb8bf5b695a`; 242 ficheros, 322,9 MB descomprimido, todo dentro de una carpeta `Egg of Time/`) · `asset`: `^EggOfTime-v[0-9][^/]*-windows-x64\.zip$` · `releaseTag`: `^v[0-9]`
- Manifiesto (`recomplauncher.json`): sí, en el zip y en el repositorio, iguales. Trae claves que el launcher no lee (ver «Qué debe hacer el launcher»).
- **Releases.** Hay 32, y 31 traen zip de Windows. Todos se llaman `EggOfTime-v<versión>-windows-x64.zip`, de v0.1.1 (2026-10-26) a v1.7.6, y la expresión los coge todos. Sus etiquetas son todas `v<a>.<b>.<c>`.
  - La única preliminar, `test-dual-screen` (2026-12-06), solo trae un APK de Android. El flujo de la release no compila Android: los APK se suben aparte.
  - **Por eso `releaseTag`.** Es una prueba con otra etiqueta. Hoy no molesta: el launcher deja fuera las preliminares (salvo que el jugador las encienda), y esta no trae nada para Windows. Pero si una prueba así trajera un zip de Windows (`EggOfTime-test-…-windows-x64.zip`), `asset` no lo cogería y el launcher elegiría ese zip por su cuenta ([L] `src/main/assetpick.ts`, `pickAssetDetail`). `^v[0-9]` deja fuera esas pruebas y deja pasar un `v2.0` o un `v1.8.0-hotfix`.
  - Hay `.tar.gz` de Linux desde v0.3.0, AppImage desde v0.4.0, macOS (arm64) desde v1.6.0 y un APK de Android (beta) desde v1.7.0.
  - Las publica `.github/workflows/release.yml` al subir una etiqueta `v*`. El zip se llama `EggOfTime-${GITHUB_REF_NAME}-windows-x64.zip` ([E] `release.yml` L7–9 y L74).
  - No publica `SHA256SUMS`: el launcher comprueba el SHA-256 que da GitHub.
- `main` es el mismo commit que v1.7.6.
- **IA.** El README dice que el proyecto se hizo con Claude (Anthropic) mediante Claude Code: el análisis, el recompilador, el runtime y la documentación ([E] `README.md` L24–26).
- **Fuentes abreviadas:**
  - **[E]** power-pudu/egg-of-time en `v1.7.6` (`5699038`);
  - **[RA]** el SDK de Recomp Achievements que trae en `third_party/rl_achievements/` (elripalda/RecompAchievements en `ba51afdb`, sin cambios);
  - **[SE]** power-pudu/eot-save-editor, su README en `main` (último cambio el 2026-11-28);
  - **[L]** este launcher.

  «L…» son líneas.
- El id `egg-of-time` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio, y de ahí salen las imágenes (`art`).

## Qué pone el jugador

- **ROM.** Chrono Trigger de Nintendo DS: un volcado sin modificar de una de estas tres versiones ([E] `README.md` L105–121; `runtime/game_build.c` L57–61):

  | Versión | Código | Idiomas | SHA-1 |
  |---|---|---|---|
  | EE. UU. | `YQUE` | inglés, francés | `11f9e8204e484eab42181b210c9f214584be75bf` |
  | Europa | `YQUP` | inglés, francés | `a6c69d789a6f2e31b27fba950423bea3c2f30a37` |
  | Japón | `YQUJ` | japonés, inglés | `afc91a3f1f6c1bd02845b76416239e4dabfae19f` |

- **Formato.** Un `.nds`, sin convertir. La ventana de elegir solo enseña `*.nds` (`game_build.c` L354–376).
- **Comprobación.** El juego calcula el SHA-1. Si no es uno de los tres, dice «This is not the right ROM» y la vuelve a pedir (L402–413).
  - Una ROM ya parcheada (una traducción, un hack) no vale. Las traducciones van como parche en `mods\translation\` (ver «Mods»).
- **Copia guardada.** La ROM elegida se copia a `rom\CT.nds`, en la carpeta del juego, y desde ahí se carga (L414–427). Las partidas van a su lado.
- **Cambiar de versión.** Se borra `rom\CT.nds` (o se abre el juego con otra ROM como argumento), y el juego se compila otra vez. `rom\CT.sav` se queda. El README aconseja guardar una copia si se va y se vuelve entre versiones (README L115–118).
- **RetroAchievements** solo reconoce los volcados que lista su colección (README L235–236; `runtime/cheevos.c` L11–13).
- **La versión de Steam, si se tiene (opcional).** El juego lee de ella bordes de las salas para el panorámico, vídeos, música, sonidos y traducciones, sin copiar nada (README L150–172). Ver «Extras».

## Preparación

- **No hay paso de preparación aparte.** El juego se compila a sí mismo en el primer arranque, dentro de su ventana ([E] `runtime/game_build.c` L1–24; README L39–48).
  - No tiene un modo de solo compilar. Un paso `prepare` que lo abriera arrancaría el juego entero.
- **Qué hace** (`game_build.c` L660–752 y L866–945):
  1. Busca `rom\CT.nds`. Si no está, abre la ventana de Windows para abrir ficheros, con «Choose your Chrono Trigger ROM» detrás. Si se cancela, enseña «No ROM chosen» con dos opciones, «Choose ROM» y «Exit game» (L343–376).
  2. «Reading the game from the ROM»: `kit\dsd\dsd.exe rom extract` → `game\build\extract`.
  3. «Translating the game's code to C»: `kit\python\python.exe -I kit\recomp\recomp.py … --region <código>` → `game\build\gen`.
  4. «Compiling the game»: un `kit\llvm\bin\clang.exe` por núcleo lógico, de 1 a 64 a la vez (L704–711), con `-O1` (L624).
  5. «Linking the game»: `game\eggoftime_game.dll`, enlazada con `kit\lib\libeggoftime.a`.
  6. Escribe `game\build.id` y borra `game\build\`. `build.id` lleva el `kit\kit.id` y el SHA-1 de la ROM (y el de la ROM parcheada, si hay traducción).
- **Qué enseña.** Solo en su ventana: «Building Egg of Time from your ROM», «(first start only; this takes a few minutes)», el paso y «N / M», con una barra (L784–791).
  - **No imprime nada por la salida estándar**, así que el launcher no puede enseñar su barra.
- **Registros.**
  - La salida de las herramientas va a `game\build.log` (README L46–48).
  - `eggoftime.log`, en la carpeta del juego, se escribe de nuevo en cada arranque ([E] `runtime/main.c` L135–170). Apunta «build done after N s» o «build failed after N s».
- **Si falla**, sale una ventana «Building the game failed. The details are in …\game\build.log», y el juego se cierra con código 1 (`game_build.c` L803–810; `main.c` L468).
- **Si se cierra la ventana a medias**, para las herramientas y sale (L768–773). Esc, o cerrar la ventana, en las pantallas de antes de jugar también cierra el juego.
- **Descargas.** Ninguna: las herramientas van en `kit\` (README L46–48).
- **Tiempo.** Unos 3 minutos en el PC del autor y, después, unos 2 segundos (DESIGN.md L1333–1334). En Linux midió 120 s.
- **Espacio.**
  - El zip descomprimido ocupa 322,9 MB; de eso, el `kit\` son 171 MB (DESIGN.md L1333–1334).
  - Durante la compilación, `game\build\` guarda lo extraído, el C generado y los objetos. En una compilación de desarrollo, el C generado son unos 60 MB (L1378–1380).
  - No se ha medido cuánto ocupa `game\` al acabar.
- **Cuándo vuelve a compilar.** Cuando `game\build.id` ya no cuadra (DESIGN.md L1298–1310; `scripts/package.py` L18 y L288–290):
  - otra ROM, o un parche de traducción distinto;
  - una release con otro `kit.id` (un hash del recompilador, su configuración y las cabeceras del runtime).

  Una actualización que no los cambia arranca enseguida (README L61–62).
- **Argumentos.** El único es la ruta de la ROM: `"Egg of Time.exe" [rom.nds]` (`main.c` L468).
  - Si esa ruta no carga, no prueba `rom\CT.nds`: abre la ventana de elegir (`game_build.c` L379–383 y L403).
  - Si la ROM no es ya `rom\CT.nds`, la copia allí en **cada** arranque (L414–427).
- **Variables de entorno.** Las que lee son `EGG_*` de pruebas, más `EGG_STEAM_DIR` (la carpeta de la copia de Steam). No lee ninguna `RECOMPLAUNCHER*`.
- **Código de salida.** 0 al salir del juego. 1 si se cierra antes de empezar la partida: sin ROM, con una ROM que no vale, al cerrar la ventana en la compilación o en la pregunta de seguir, o si falla la compilación (`main.c` L449–479 y el final de `main`; `runtime/resume.c` L91–118).

## Partidas

- **Carpeta de datos.** En Windows es la del exe (`SDL_GetBasePath`). Solo un `.app` de macOS o un AppImage usan otra, con `SDL_GetPrefPath("", "EggOfTime")` ([E] `runtime/main.c` L101–123; `runtime/rt.h` L16–19).
  - Así que todo va en la carpeta del juego, `{install}` (README L50–58). No hay modo portátil: ya lo es.
- **Partida.** `rom\CT.sav`: la imagen de la EEPROM de 64 KB de la tarjeta, como en la DS (DESIGN.md L1432). Se llama como la ROM, con `.sav` (`runtime/boot.c` L35), y la ROM siempre es `rom\CT.nds`.
  - Tiene tres ranuras, en 0x0028, 0x2828 y 0x5028, cada una con su suma de comprobación ([E] `docs/save-points.md` L14).
  - Al abrir, lee los primeros 64 KB del fichero. Sin fichero, la tarjeta empieza vacía (`runtime/card.c` L79–91).
  - Al guardar, reescribe el fichero entero en su sitio, sin fichero temporal (L93–99).
- **Partidas de emulador.** El autor dice que el formato es el de la DS y el de algunos emuladores, y que una de melonDS debería valer copiándola a la carpeta del juego (#95, 2026-12-10). Tiene que llamarse `rom\CT.sav`. DESIGN.md cuenta cómo guarda el tiempo de juego una partida de otro emulador (L1385–1388).
- **Estado de guardado.** `rom\CT.state`, una sola ranura, con F5 y F7 (README L263–268).
  - Guarda la memoria y los registros del juego emulado ([E] `runtime/state.c` L1–14).
  - Se escribe en `.tmp` y se renombra. Sigue valiendo tras actualizar.
- **Punto de reanudación.** `rom\CT.resume` y `rom\CT.resume.sav-id` ([E] `runtime/resume.c` L1–14).
  - Se escribe cuando el juego guarda, cada minuto de juego y al salir. Al abrir, pregunta si seguir ahí o ir al título.
  - Si el `.sav` cambió por fuera (una copia restaurada, una partida traída de otro sitio), el punto se aparta como `*.old`, con un aviso. Restaurar una copia no lo rompe.
  - Con `resume = off` no se escribe ni se ofrece (L91–92; README L269–271).
- **Ajustes.** `eggoftime.ini` (pantalla y juego) y `controls.ini` (botones), en la carpeta del juego (README L50–58; `runtime/controls.c` L1–5 y L118–119).
- **Logros del propio juego.** `local_achievements.ini` (ver «Logros»).
- **Sesión de RetroAchievements.** `retroachievements.ini`, con el nombre y el token en claro (ver «Logros»). **No se copia nunca.**
- **Qué copiar:** `rom\*.sav`, `eggoftime.ini`, `controls.ini` y `local_achievements.ini`.
- **Qué no copiar:**
  - `retroachievements.ini`: lleva el token de la sesión;
  - `rom\CT.nds` (la ROM), `game\` (el juego compilado) y `cache\` (insignias descargadas);
  - `rom\CT.state` y `rom\CT.resume`, que guardan la memoria del juego. El README pide no compartir lo que sale de la ROM: `rom/`, `extract/`, `game/` y el código generado (L22–23);
  - `mods\`.
- **El manifiesto del juego** pone cuatro rutas:
  - `{install}/rom/*.sav` y `{install}/eggoftime.ini`;
  - `{local}/EggOfTime/rom/*.sav` y `{local}/EggOfTime/eggoftime.ini`, que en Windows no existen nunca (ver arriba). No estorban.

  El patrón `*.sav` no coge la ROM ni `CT.resume.sav-id`: el launcher lo compara entero, sin distinguir mayúsculas ([L] `src/shared/savesync.ts` L67–70).
- **`eggoftime.ini` lleva rutas del PC:** `steampath` (la carpeta de la copia de Steam) y `secondplace` (dónde estaba la segunda ventana) (`display.c` L493–506).
  - Si al restaurar en otro PC esa carpeta no está, el juego busca la copia de Steam en el registro (`runtime/steam_edges.c` L301–327).
- **Android.** El APK guarda en la carpeta `EggOfTime/` del almacenamiento compartido, con la misma `rom/CT.sav` (ver «Extras»).

## Ajustes

- **Fichero.** `eggoftime.ini`, en la carpeta del juego ([E] `runtime/display.c` L1479–1484). Sin secciones: una línea `clave = valor` por ajuste (L457–491).
  - Lee cada línea con `" %31[a-z] = %n"`: la clave en minúsculas, con espacios alrededor del `=` o sin ellos.
  - Los valores tienen que ser exactos, con sus minúsculas (`lookup`, L446–451). Uno que no conoce se ignora, y queda el de por defecto.
  - Lo reescribe entero en cada cambio de su menú: un comentario arriba, `swap`, `secondplace` y `steampath`, y luego todas las claves (L493–506).
  - En el juego se cambia en «System Settings»: F1 en cualquier momento, o SELECT en el menú del título (README L206–213).
- **Claves** (`display.c` L149–223; en negrita, el valor por defecto en PC):

  | Clave | Valores | Qué es |
  |---|---|---|
  | `window` | `windowed`, **`borderless`**, `fullscreen` | Ventana. F11 la cambia |
  | `layout` | **`top`**, `stacked`, `side` (`portrait`, solo en Android) | Pantallas de la DS. F2 la cambia y F3 las intercambia |
  | `secondscreen` | **`off`**, `on` | La otra pantalla en una ventana aparte, para un segundo monitor |
  | `resolution` | **`auto`**, `1` … `11` | Resolución interna, de 256 × 192 a 2816 × 2112 |
  | `aspect` | `original`, `5x3`, **`16x9`**, `ultrawide`, `fit` | Formato: 4:3, 5:3, 16:9, 21:9 o el de la ventana |
  | `zoomout` | **`off`**, `90`, `85`, `77` | Alejar la cámara. Con más de 60 fps, `77` se enseña como 80 % (L1811) |
  | `zoomtext` | **`smaller`**, `original` | Los textos, con la cámara alejada |
  | `fillsides` | **`no`**, `yes` | Rellenar los lados de las salas estrechas |
  | `minimap` / `minimapsize` / `minimapbg` | **`on`**, `off` / `big`, **`medium`**, `small` / `off`, `on` (pergamino), **`shadow`** | Minimapa |
  | `framerate` | `30`, **`60`**, `90`, `120`, `144`, `unlimited` | Fotogramas por segundo. El juego sigue a 60 |
  | `vsync` | `off`, **`on`** | V-Sync |
  | `frameskip` | **`off`**, `auto`, `1`, `2`, `3` | Saltar fotogramas (en Android, `auto` por defecto) |
  | `filter` | `pixel`, **`sharp`**, `smooth`, `lcd` | Filtro. F4 lo cambia |
  | `shader` | **`off`**, o un shader de `mods\shaders` | Shader de RetroArch |
  | `color` | `ds`, **`light`**, `moderate`, `strong` | Color: el de la DS o tres como los de SNES |
  | `mods` | `off`, **`on`** | Mods de vídeo, música, sonido y gráficos |
  | `fontbig` / `fontsmall` | **`default`**, `3` … `14` | Tamaño de las letras de una fuente de `mods\graphics\fonts` |
  | `ffmusic` / `ffsound` | **`fast`**, `normal` / **`all`**, `music` | Música y sonido al acelerar |
  | `skiplogos` / `skipintro` | **`off`**, `on` | Saltar los logos y el vídeo del principio |
  | `resume` | `off`, **`on`** | Punto de reanudación |
  | `language` | **`english`**, `french` | Idioma con la ROM de EE. UU. o la europea. Pide reiniciar |
  | `languagejp` | **`japanese`**, `english` | Idioma con la ROM japonesa |
  | `steamedges`, `steamachievements`, `steammovies`, `steammusic`, `steamsounds` | `no`, **`yes`** | Con la copia de Steam: bordes, logros, vídeos, música y sonidos |
  | `steamtext` / `steamlang` | **`no`**, `yes` / un idioma de la copia | Traducción de Steam |
  | `cheatexp` / `cheattp` | **`off`**, `2`, `4`, `8`, `10` | Trucos: multiplicar la EXP y los TP |
  | `cheathp` / `cheatmp` / `cheatgold` | **`off`**, `on` | Trucos: vida, magia y dinero infinitos |
  | `padsize`, `padopacity`, `padsave`, `padload`, `padmenu`, `padff` | | El mando táctil de Android |

- Además: `swap` (`0` o `1`, pantallas intercambiadas), `secondplace` (`x, y, ancho, alto` de la segunda ventana) y `steampath` (L457–491).
- **`controls.ini`.** Una línea por acción, `key.<acción> = <tecla de SDL>` y `pad.<acción> = <botón o eje de SDL>`, o `none` ([E] `runtime/controls.c` L1–5).
  - Acciones: `a`, `b`, `x`, `y`, `l`, `r`, `start`, `select`, `up`, `down`, `left`, `right`, `fastforward`, `savestate`, `loadstate` y `exitgame` (L20–37).
  - Por defecto, los botones de la DS van por posición, como en un mando de Nintendo: A es el de la derecha (L38–55; README L273–289).
- **El manifiesto del juego no trae `settings`.** El catálogo pone 14, todos con los valores y los de por defecto de esta tabla (ver «Qué debe hacer el launcher»).

## Mods

- **Sin cargador ni comunidad.** Son ficheros sueltos en las carpetas de `mods\`, cada una con un `readme.txt` que dice qué nombres usar ([E] README L185–204; `res/mods/*/readme.txt`). No hay web de mods, ni Thunderstore, ni GameBanana.
- **Vídeos** (`mods\cutscenes\`): un MP4, H.264 o H.265 hasta 4K, con el nombre del vídeo que sustituye: `op_ds.mp4` (la intro), `m1_ds.mp4` … `m7_ds.mp4`, `enosp1_ds.mp4` y `enosp2_ds.mp4`.
- **Música** (`mods\music\`): `BGM_xx` en OGG, Opus, FLAC, MP3, WAV o M4A, con `LOOPSTART` y `LOOPEND`, o `.pcm` de MSU-1. El `readme.txt` lista las pistas con su número del Music Box.
- **Sonidos** (`mods\sounds\`): `SE_000` … `SE_1FF`, o muestras de instrumentos en `WAVE_xx\nnn.wav`. «Dump audio», en el menú del juego, los saca todos a `mods\sounds\dump`.
- **Gráficos** (`mods\graphics\`): PNG en la misma ruta que les da «Dump graphics» (`sheets`, `frames`, `screens`), al tamaño original o de 2x a 8x. También fuentes, en `fonts` ([E] `runtime/gfx_mod.c` L1; `res/mods/graphics/readme.txt`).
- **Shaders** (`mods\shaders\glsl\` y `slang\`): shaders y presets de RetroArch. Necesitan OpenGL 3.3, y sustituyen al filtro y a la resolución interna ([E] `runtime/shader.c` L1–4; `display.c` L1508–1516; `res/mods/shaders/readme.txt`).
- **Traducciones** (`mods\translation\`): parches IPS, BPS, xdelta (`.xdelta`, `.vcdiff`, `.xdelta3`) o xdelta 1 (`.delta`) ([E] `runtime/translation.c` L1–41; `res/mods/translation/readme.txt`).
  - Se aplican en orden de nombre al compilar. `rom\CT.nds` se queda sin tocar, y cambiar un parche vuelve a compilar.
  - Con la ROM de EE. UU. o la europea, vale un parche hecho para otra versión si se pone al lado el volcado de esa versión (`.nds`). Con la japonesa, solo los hechos para ella.
  - Una traducción de fans al español (ChronoSP) funciona así: un `.xdelta` sobre la ROM europea sin tocar (#22, cerrado).
- **Interruptor.** `mods = off` apaga los vídeos, la música, los sonidos y los gráficos (`main.c` L473; `runtime/movie.c` L502; `runtime/music.c` L430). Las traducciones se aplican igual.
- **Carpetas.** En Windows vienen ya en el zip, con sus `readme.txt`. El juego solo las crea donde la carpeta de datos es otra (`main.c` L56–74; `CMakeLists.txt` L315–336).

## Logros

- **RetroAchievements** ([E] `runtime/cheevos.c` L1–18; README L223–236).
  - Usa rcheevos (`rc_client`), solo en modo normal (softcore): los estados de guardado, acelerar y los mods siguen valiendo (L464).
  - **La sesión la inicia el jugador dentro del juego**, en System Settings > Achievements, con su nombre y su contraseña.
  - Sin teclado, el README propone escribir `username = …` y `password = …` en `retroachievements.ini`. El siguiente arranque cambia la contraseña por un token (README L227–234).
  - **Se guarda en `retroachievements.ini`**, en la carpeta del juego: `username = …` y `token = …`, en claro (L130–139 y L469). La contraseña no se guarda: se borra de la memoria al iniciar sesión (L481).
  - Un token rechazado se quita del fichero (L416), y cerrar la sesión lo vacía (L551–559).
  - Las insignias se descargan a `cache\badges\` (L470).
  - El juego se identifica por el hash de rcheevos de la ROM (L433).
- **Logros del propio juego** ([E] `runtime/local_achievements.c` L1–21 y L88–120; README L238–245).
  - Son 31: 10 de la historia, 8 de misiones secundarias y los 13 finales. Suman 325 puntos.
  - Solo cuentan con la sesión de RetroAchievements cerrada.
  - Se guardan en `local_achievements.ini`, una línea `<id> = <hora unix>` por logro (L9). Se escribe en `.tmp` y se renombra (L210–227).
  - Una partida ya avanzada los desbloquea al cargarse.
  - Los ids van de `story_yakra` a `story_epoch_wings`, de `side_fiona` a `side_black_omen`, y de `ending01` a `ending13`. Cada uno lleva su título, su descripción y sus puntos, en inglés (L88–120).
- **Recomp Achievements (canal `RL_SESSION`).**
  - El juego trae la biblioteca de RecompLauncher sin cambios ([RA] `README.md` L1–6). Si lo abre RecompLauncher, le manda esos mismos logros como eventos (`local_achievements.c` L16–21 y L229–265). Sin `RL_SESSION`, no hace nada ([RA] `rl_achievements.h` L5–6).
  - La lista de RecompLauncher es `recomp_achievements.json`, en la raíz del repositorio.
  - Su licencia pide permiso por escrito para que otro launcher reciba esos mensajes o use sus listas ([RA] `LICENSE` L25–30). Este launcher no pone `RL_SESSION` ([L] `src/main/launcher.ts` L55–68), y no debe usar `recomp_achievements.json`.
- **Logros de Steam.** Con la copia de Steam conectada, cada final visto desbloquea su logro en Steam (ver «Extras»).
- **Lo que lee hoy el launcher** son los ficheros de Community Achievements ([L] `src/main/achievements.ts`). Este juego no los escribe, así que no sale la pestaña Logros.

## Extras

- **Una sola pantalla** (README L125–142).
  - Los logos, el título, los ajustes de partida y la entrada de nombres caben en una pantalla.
  - Las partidas nuevas usan el combate «Classic», el de una pantalla, como en SNES.
  - Las vistas de dos pantallas siguen ahí (F2): una encima de otra o una al lado de otra.
- **Segundo monitor** (`secondscreen = on`): la otra pantalla de la DS en su propia ventana. Si esa ventana se lleva al otro monitor, se pone allí en pantalla completa, y el juego enseña las dos pantallas como la DS (README L133–142).
- **Minimapa**: el mapa de la pantalla de abajo, en pequeño, arriba a la izquierda (README L134–137).
- **Gráficos** (README L144–183): panorámico (16:9 por defecto; 5:3, 21:9 o el de la ventana), cámara alejada, resolución de 1x a 11x, de 30 a 144 fps o sin límite (con la cámara suavizada por encima de 60), filtros, color y ventana.
- **Acelerar** (mantener Mayús izquierda o el gatillo derecho: el doble de rápido), **combate automático** (X en combate) y **trucos** en el menú del juego (README L247–262; `display.c` L218–222).
- **Teclas** (README L291–296): F1 ajustes, F2 pantallas, F3 intercambiarlas, F4 filtro, F11 pantalla completa y F5/F7 estado de guardado.
  - Para salir se mantiene Esc 3 segundos, o Back en el mando (`main.c` L527–529; `controls.c` L54).
- **Mandos**: funcionan sin configurar, con SDL3 (README L275).
- **Editor de partidas** (EoT Save Editor, [SE]), del mismo autor y enlazado en el README (L28–30).
  - Es una web en React que se abre en local con `npm run dev`: no tiene releases ni web publicada.
  - Abre un `.sav` (y el `.dsv` de DeSmuME o el `.dst`/`.duc` de Action Replay). Cambia las tres ranuras, los personajes, los objetos y el dinero, y recalcula la suma de comprobación.
  - Licencia GPL-3.0, según su README (GitHub dice NOASSERTION). El README da otro nombre para clonarlo, `egg-of-time-save-editor`.
- **Versión de Steam** (opcional; README L150–172; `runtime/steam_edges.c` L1–29 y L301–327).
  - En cada arranque, el juego busca la copia de Steam (`display.c` L1496), en este orden:
    1. la carpeta de `steampath`;
    2. `EGG_STEAM_DIR`;
    3. la instalación de Steam que dice el registro (`HKCU\Software\Valve\Steam\SteamPath` y otras) y sus bibliotecas de `libraryfolders.vdf`, en `steamapps\common\Chrono Trigger`.
  - Si la encuentra, lee de ella bordes de las salas, vídeos HD, música, sonidos y traducciones (chino, japonés y coreano incluidos). No copia nada.
- **`egg-steam.exe`** ([E] `tools/steam_helper/egg_steam.c` L1–13 y L124–175; `runtime/steam_presence.c` L1–12 y L58–115; `CMakeLists.txt` L305–312).
  - Es un programa de 32 bits del propio proyecto, compilado desde `tools/steam_helper/` junto con el juego.
  - El juego lo abre, sin ventana, solo si encuentra una copia de Steam (`main.c` L463).
  - Carga el `steam_api.dll` de **esa copia**, que es de 32 bits y el juego (de 64) no puede cargar, y arranca la API de Steam como esa app (su `steam_appid.txt`).
  - Así Steam enseña al jugador jugando a Chrono Trigger y cuenta el tiempo. Cada final visto desbloquea su logro en Steam (con `steamachievements = yes`, que es lo normal).
  - Va en un *job object* que lo cierra con el juego, y también se cierra cuando el juego cierra su entrada estándar. No se queda abierto.
  - Para el launcher: la sesión es la de `Egg of Time.exe`, y `egg-steam.exe` es un hijo suyo que acaba con él.
- **Android (candidato para el catálogo Android).** Publica `EggOfTime-v<versión>-android-beta.apk` desde v1.7.0. El de v1.7.6 ocupa 12,2 MB, sha256 `6cc4c3d3816624f19726d0bfa571df102f9ffd24f47fa32c766bc75648be21a8`.
  - Paquete `org.eggoftime`, Android 8.0 o más nuevo (`minSdkVersion` 26). Vale para la tele (`leanback`, opcional) ([E] `android/AndroidManifest.xml` L4–18).
  - Compila el juego en el propio móvil, con TinyCC. El primer arranque tardó 18 s en un J7 (DESIGN.md L1336–1350).
  - Guarda en la carpeta `EggOfTime/` del almacenamiento compartido, con «Acceso a todos los archivos» (DESIGN.md L1352–1366). La partida es la misma `rom/CT.sav`, así que es candidato a partida compartida con el PC (`crossSave`, posición 0).
  - El catálogo de recomplauncher.com le da ABIs `arm64-v8a` y `armeabi-v7a`, versionCode 10706 y una firma. Su script firma todas las releases con una sola clave (`android/build_apk.py` L169–174). Nada de esto se ha comprobado aquí: le toca a la inspección Android.
  - Issues abiertos solo de Android: #58, #59 y #81.

## Requisitos

- **Windows 10 o más nuevo, de 64 bits.** El manifiesto pone `system.windows.version: "10"`, y el zip es `x64`. No hay versión de Windows para ARM64.
- **Una carpeta donde se pueda escribir.** El README pide no usar `Program Files` (L41), porque todo se escribe junto al exe. La biblioteca del launcher ya cumple.
- **CPU x86-64.** La compilación lanza un `clang` por núcleo lógico, así que con más núcleos tarda menos (`game_build.c` L707).
- **Gráficos.** El renderizador que elija SDL3. Con un shader, OpenGL 3.3 ([E] `display.c` L1508–1516). El README no pide ninguna GPU.
- **Disco.** 322,9 MB del zip descomprimido, más la ROM copiada, `game\` y lo temporal de la compilación (sin medir).
- **RAM.** El README no dice nada.
- **SmartScreen.** El exe no va firmado, y Windows puede pararlo en el primer arranque: «Windows protected your PC» → «More info» → «Run anyway» (README L32–37).

## Enlaces

Solo los del proyecto. No tiene web, Discord ni wiki: el repositorio no tiene página de inicio, y su wiki no existe.

- Releases: https://github.com/power-pudu/egg-of-time/releases
- Cómo poner mods: https://github.com/power-pudu/egg-of-time#mods
- Si Windows no deja abrirlo: https://github.com/power-pudu/egg-of-time#playing-on-windows
- Editor de partidas: https://github.com/power-pudu/eot-save-editor (README L28–30)

## Issues abiertos que afectan a jugar (28 abiertos, ningún PR)

- #60: en la pregunta de seguir, «Go to the title screen» con un mando sigue la partida en vez de ir al título (v1.7.3 y v1.7.4, con un DualSense; con el ratón va bien). El autor pidió más datos. Con `resume = off` no sale esa pregunta.
- #82: con la copia de Steam conectada, en una pantalla y con la cámara sin alejar, el texto se corta (v1.7.5, Windows 11, ROM de EE. UU. y japonesa).
- #90: cambiar de idioma con las traducciones de Steam (del inglés al coreano o al chino) hace desaparecer textos de objetos. Una vez, el juego se cerró.
- #108: en una pantalla, se cortan textos de la tercera pestaña del bestiario (v1.7.6).
- #48: unos fotogramas con gráficos rotos en los bordes al cerrarse una puerta del tiempo (v1.7.0 a v1.7.3).
- #86: parpadeo en el Planar Interstice, también en el texto, a 120 fps (v1.7.5).
- **Panorámico y cámara alejada:** #63, #67, #74, #85, #87, #88, #89, #91, #92, #93, #94, #96, #97, #98, #99, #100, #101, #102 y #103. Fallos gráficos en salas y escenas concretas: tiles fuera de sitio, saltos y cortes. Según cada issue, salen en panorámico o con la cámara alejada (en #94, una parte también sin alejar).
- Solo de Android: #58 (la segunda pantalla del AYANEO Pocket DS), #59 (su mando no responde) y #81 (modo tele; ya funciona y queda otra petición).

## Antivirus

- **VirusTotal** (consultado el 2026-12-10 por su SHA-256, sin subir ni descargar el fichero): 1 de 65 antivirus marca `EggOfTime-v1.7.6-windows-x64.zip` de la v1.7.6. Es Bkav Pro, que lo llama `W32.Malware.FFB21431`. Análisis del 2026-12-10: https://www.virustotal.com/gui/file/ee893d63db3ec46427daa2da019e3dd529bbca5841edc7152137bfb8bf5b695a/detection
- **Issues.** Ninguno de los 108 issues y PR, ni de sus 175 comentarios, habla de virus, antivirus, Defender, troyanos, SmartScreen, Smart App Control, malware, VirusTotal, cuarentena, Bkav o falsos positivos (leídos el 2026-12-10).
- **SmartScreen.** El README avisa de que Windows puede bloquear el primer arranque porque el exe no va firmado con un certificado de pago (L32–37). Es un aviso del proyecto, no una detección.
- **Qué hay en el zip.** El exe del juego, `egg-steam.exe` (ver «Extras») y, en `kit\`, herramientas de otros: dsd, CPython 3.11 embebido, clang y ld.lld de llvm-mingw, y xdelta3. El flujo de la release las descarga de sus páginas oficiales (`release.yml` L33–45). No se sabe a qué fichero del zip se refiere Bkav.
- **Lleva aviso** (ver el de arriba y [antivirus.md](../antivirus.md)). El zip no se ha descargado para comprobarlo.

## Qué debe hacer el launcher

1. **Añadir la entrada al catálogo** (`catalog/catalog.json`, en `recomps`):
   ```json
   {
     "id": "egg-of-time",
     "name": "Chrono Trigger",
     "project": "Egg of Time",
     "repo": "power-pudu/egg-of-time",
     "console": "ds",
     "description": "Chrono Trigger de Nintendo DS como juego nativo de PC, pensado para una sola pantalla: panorámico, alta resolución, hasta 144 fps o sin límite, mods, estados de guardado y logros de RetroAchievements.",
     "requires": "Tu ROM de Chrono Trigger para Nintendo DS (.nds), sin modificar: la de EE. UU. (YQUE), la europea (YQUP) o la japonesa (YQUJ). SHA-1: 11f9e8204e484eab42181b210c9f214584be75bf (EE. UU.), a6c69d789a6f2e31b27fba950423bea3c2f30a37 (Europa) y afc91a3f1f6c1bd02845b76416239e4dabfae19f (Japón). El juego te la pide la primera vez que lo abres y se compila con ella en unos minutos; algunas actualizaciones lo vuelven a compilar. Windows 10 u 11 de 64 bits.",
     "tags": ["Panorámico", "Ultrapanorámico", "Alta tasa de fps", "Mods", "Logros", "Estados de guardado"],
     "asset": "^EggOfTime-v[0-9][^/]*-windows-x64\\.zip$",
     "releaseTag": "^v[0-9]",
     "links": [
       { "label": "Editor de partidas", "url": "https://github.com/power-pudu/eot-save-editor" },
       { "label": "Cómo poner mods", "url": "https://github.com/power-pudu/egg-of-time#mods" },
       { "label": "Si Windows no deja abrirlo", "url": "https://github.com/power-pudu/egg-of-time#playing-on-windows" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-egg-of-time-cover-2d2157fd.jpg",
       "hero": "https://recomplauncher.com/media/pc-egg-of-time-hero_web-afccb5e1.jpg",
       "logo": "https://recomplauncher.com/media/pc-egg-of-time-logo-730a461e.png",
       "icon": "https://recomplauncher.com/media/pc-egg-of-time-icon-b47cf2c9.png"
     },
     "manifest": {
       "saves_add": [
         "{install}/local_achievements.ini",
         "{install}/controls.ini"
       ],
       "folders": {
         "mods": "{install}/mods",
         "build": "{install}/game"
       },
       "config": [
         { "id": "main", "format": "ini", "file": "{install}/eggoftime.ini" }
       ],
       "exit_codes": {
         "1": "El juego se cerró antes de empezar la partida: sin ROM, con una ROM que no vale, al cerrar su ventana o porque falló la compilación. Si falló la compilación, el motivo está en game\\build.log (botón «Compilación» de Carpetas)."
       },
       "settings": [
         {
           "id": "window",
           "label": "Ventana",
           "in": "main",
           "group": "Pantalla",
           "help": "F11 cambia entre ventana y pantalla completa mientras juegas.",
           "defaults": { "window": "borderless" },
           "choices": [
             { "label": "Sin bordes", "set": { "window": "borderless" } },
             { "label": "Pantalla completa", "set": { "window": "fullscreen" } },
             { "label": "En ventana", "set": { "window": "windowed" } }
           ]
         },
         {
           "id": "layout",
           "label": "Pantallas de la DS",
           "in": "main",
           "group": "Pantalla",
           "help": "El juego está pensado para una sola pantalla. F2 lo cambia mientras juegas y F3 intercambia las dos.",
           "defaults": { "layout": "top" },
           "choices": [
             { "label": "Solo la de arriba", "set": { "layout": "top" } },
             { "label": "Una encima de otra", "set": { "layout": "stacked" } },
             { "label": "Una al lado de otra", "set": { "layout": "side" } }
           ]
         },
         {
           "id": "secondscreen",
           "label": "Segunda pantalla en otra ventana",
           "in": "main",
           "group": "Pantalla",
           "help": "Para un segundo monitor: la otra pantalla de la DS en una ventana aparte, que se puede llevar a ese monitor.",
           "defaults": { "secondscreen": "off" },
           "choices": [
             { "label": "No", "set": { "secondscreen": "off" } },
             { "label": "Sí", "set": { "secondscreen": "on" } }
           ]
         },
         {
           "id": "aspect",
           "label": "Formato de imagen",
           "in": "main",
           "group": "Gráficos",
           "help": "En panorámico se ve más mundo sin estirar nada. Los menús y los textos se quedan en el centro, en 4:3.",
           "defaults": { "aspect": "16x9" },
           "choices": [
             { "label": "16:9", "set": { "aspect": "16x9" } },
             { "label": "Original (4:3)", "set": { "aspect": "original" } },
             { "label": "5:3", "set": { "aspect": "5x3" } },
             { "label": "Ultrapanorámico (21:9)", "set": { "aspect": "ultrawide" } },
             { "label": "Como la ventana", "set": { "aspect": "fit" } }
           ]
         },
         {
           "id": "zoomout",
           "label": "Alejar la cámara",
           "in": "main",
           "group": "Gráficos",
           "help": "Más mundo a la vista, más pequeño. Solo con una pantalla. La mayoría de los fallos gráficos abiertos salen en panorámico o con la cámara alejada.",
           "defaults": { "zoomout": "off" },
           "choices": [
             { "label": "No", "set": { "zoomout": "off" } },
             { "label": "90 %", "set": { "zoomout": "90" } },
             { "label": "85 %", "set": { "zoomout": "85" } },
             { "label": "77 %", "set": { "zoomout": "77" } }
           ]
         },
         {
           "id": "resolution",
           "label": "Resolución interna",
           "in": "main",
           "group": "Gráficos",
           "help": "Con un shader elegido en el juego, no cuenta.",
           "defaults": { "resolution": "auto" },
           "choices": [
             { "label": "Automática", "set": { "resolution": "auto" } },
             { "label": "1x (256 × 192)", "set": { "resolution": "1" } },
             { "label": "2x (512 × 384)", "set": { "resolution": "2" } },
             { "label": "3x (768 × 576)", "set": { "resolution": "3" } },
             { "label": "4x (1024 × 768)", "set": { "resolution": "4" } },
             { "label": "5x (1280 × 960)", "set": { "resolution": "5" } },
             { "label": "6x (1536 × 1152)", "set": { "resolution": "6" } },
             { "label": "7x (1792 × 1344)", "set": { "resolution": "7" } },
             { "label": "8x (2048 × 1536)", "set": { "resolution": "8" } },
             { "label": "9x (2304 × 1728)", "set": { "resolution": "9" } },
             { "label": "10x (2560 × 1920)", "set": { "resolution": "10" } },
             { "label": "11x (2816 × 2112)", "set": { "resolution": "11" } }
           ]
         },
         {
           "id": "framerate",
           "label": "Fotogramas por segundo",
           "in": "main",
           "group": "Gráficos",
           "help": "Por encima de 60, la cámara se suaviza entre fotogramas. El juego sigue a 60: el ritmo, el sonido y los controles no cambian.",
           "defaults": { "framerate": "60" },
           "choices": [
             { "label": "30", "set": { "framerate": "30" } },
             { "label": "60", "set": { "framerate": "60" } },
             { "label": "90", "set": { "framerate": "90" } },
             { "label": "120", "set": { "framerate": "120" } },
             { "label": "144", "set": { "framerate": "144" } },
             { "label": "Sin límite", "set": { "framerate": "unlimited" } }
           ]
         },
         {
           "id": "vsync",
           "label": "Sincronización vertical (V-Sync)",
           "in": "main",
           "group": "Gráficos",
           "defaults": { "vsync": "on" },
           "choices": [{ "label": "Sí", "set": { "vsync": "on" } }, { "label": "No", "set": { "vsync": "off" } }]
         },
         {
           "id": "filter",
           "label": "Filtro",
           "in": "main",
           "group": "Gráficos",
           "help": "F4 lo cambia mientras juegas. Con un shader elegido en el juego, no cuenta.",
           "defaults": { "filter": "sharp" },
           "choices": [
             { "label": "Nítido", "set": { "filter": "sharp" } },
             { "label": "Píxeles, sin filtro", "set": { "filter": "pixel" } },
             { "label": "Suave", "set": { "filter": "smooth" } },
             { "label": "LCD de la DS", "set": { "filter": "lcd" } }
           ]
         },
         {
           "id": "color",
           "label": "Color",
           "in": "main",
           "group": "Gráficos",
           "help": "Los colores de la DS se ven apagados en un monitor. Los de SNES se acercan a los de esa versión.",
           "defaults": { "color": "light" },
           "choices": [
             { "label": "SNES suave", "set": { "color": "light" } },
             { "label": "SNES medio", "set": { "color": "moderate" } },
             { "label": "SNES intenso", "set": { "color": "strong" } },
             { "label": "Original de la DS", "set": { "color": "ds" } }
           ]
         },
         {
           "id": "resume",
           "label": "Seguir donde lo dejaste",
           "in": "main",
           "group": "Juego",
           "help": "Guarda dónde estabas cada minuto y al salir, y al abrir pregunta si seguir ahí. Con «No» empieza siempre en el título. Con un mando, «Go to the title screen» sigue la partida en vez de ir al título (issue #60).",
           "defaults": { "resume": "on" },
           "choices": [{ "label": "Sí", "set": { "resume": "on" } }, { "label": "No", "set": { "resume": "off" } }]
         },
         {
           "id": "mods",
           "label": "Mods",
           "in": "main",
           "group": "Juego",
           "help": "Vídeos, música, sonidos y gráficos de la carpeta mods. Las traducciones se aplican al compilar, aunque esté en «No».",
           "defaults": { "mods": "on" },
           "choices": [{ "label": "Sí", "set": { "mods": "on" } }, { "label": "No", "set": { "mods": "off" } }]
         },
         {
           "id": "skiplogos",
           "label": "Saltar los logos del principio",
           "in": "main",
           "group": "Juego",
           "advanced": true,
           "defaults": { "skiplogos": "off" },
           "choices": [{ "label": "No", "set": { "skiplogos": "off" } }, { "label": "Sí", "set": { "skiplogos": "on" } }]
         },
         {
           "id": "skipintro",
           "label": "Saltar el vídeo del principio",
           "in": "main",
           "group": "Juego",
           "advanced": true,
           "defaults": { "skipintro": "off" },
           "choices": [{ "label": "No", "set": { "skipintro": "off" } }, { "label": "Sí", "set": { "skipintro": "on" } }]
         }
       ]
     }
   }
   ```
   - Sin `exe` ni `saves`: los pone el manifiesto del juego.
   - `releaseTag: "^v[0-9]"`: solo las releases con etiqueta `v…` (ver «Releases», arriba). Con él, el launcher pide 50 releases en vez de 15 ([L] `src/main/releases.ts` L87–88).
   - Sin `prerelease`: todas sus versiones son estables.
   - Las copias van por posición: 0 a 3, las del manifiesto, y 4 y 5, las de `saves_add`. Si el juego cambia su lista de `saves`, se mueven: hay que mirarlo al revisar la entrada.
   - **No usar `{install}/*.ini`**: cogería `retroachievements.ini`, con el token de RetroAchievements.
   - Los ajustes se escriben en `eggoftime.ini` con el juego cerrado. Si el fichero no existe, el launcher lo crea con líneas `clave=valor`, y el juego las lee igual ([L] `src/main/config.ts` L49–97). El juego lo reescribe entero cuando se cambia algo en su menú.
   - `exit_codes`: el 1 sale en cualquier cierre antes de empezar la partida (ver «Preparación»).
2. **Añadir el aviso de antivirus** a la lista `antivirus` del catálogo, y su apartado en `catalog/antivirus.md`.
3. **Lo que el launcher no lee del manifiesto del juego** ([L] `src/shared/types.ts` L239–260; `src/main/manifest.ts`):
   - `$schema`, `retroachievements: true` y `system` (`windows.version: "10"`, `macos.version: "13"`) no están en `RecompManifest`: se ignoran.
   - `start.program`: en Windows solo vale `Egg of Time.exe`, porque `resolveProgram` solo coge `.exe`, `.bat` y `.cmd` (L113–120).
   - `inputs` (la ROM, con `check.ids: ["YQUE", "YQUP", "YQUJ"]`) y `start.args: ["{input:game}"]`.
     - El launcher solo pide ficheros en la ventana de preparar, y el manifiesto no tiene `prepare`. Así que nunca pide la ROM: `{input:game}` se queda sin valor y no se pasa ([L] `launcher.ts` L256–261). La pide el juego.
     - `check.ids` tampoco se lee: solo `check.file` y `check.nup_build_id` (`launcher.ts` L388–392; `copycheck.ts`).
   - `saves` 2 y 3 (`{local}/EggOfTime/…`): en Windows no existen nunca.
   - Las variables `RECOMPLAUNCHER*` que pone el launcher al jugar (`launcher.ts` L55–68), el juego no las lee.
4. **No tocar nunca la sesión de RetroAchievements.** El launcher no lee, no copia, no sube, no imprime ni guarda `retroachievements.ini`. Tampoco ofrece escribir en él el nombre y la contraseña, aunque el README lo proponga para jugar sin teclado. La sesión se inicia dentro del juego.
5. **No poner `RL_SESSION`** ni usar `recomp_achievements.json` (ver «Logros»).
6. **Pedir la ROM desde el launcher** (ver «Falta»).

## Qué hace ya el launcher y qué falta

Hecho, con su entrada en el catálogo:

- **Instalar y actualizar** desde las releases, comprobando el SHA-256 que publica GitHub. El launcher quita la carpeta `Egg of Time/` de arriba del zip ([L] `src/main/archive.ts` L104–112).
- **Solo las releases `v…`**, con `releaseTag`: la prueba `test-dual-screen` no sale ni en Versiones.
- **Al actualizar**, hace antes una copia de las partidas y sustituye fichero a fichero (`archive.ts` L128–147). Se quedan `rom\`, `game\`, los `.ini` y lo que haya en `mods\`. Si la release trae otro `kit.id`, el juego se vuelve a compilar al abrirlo.
- **Jugar** con `Egg of Time.exe`, desde la carpeta del juego. El launcher crea en ella una carpeta `recompdata\` vacía, que el juego no usa (`launcher.ts` L278).
- **Copias de las partidas** y nube: `rom\*.sav` y `eggoftime.ini` del manifiesto, más `local_achievements.ini` y `controls.ini`. Nunca la ROM, `game\`, `retroachievements.ini`, el estado de guardado ni el punto de reanudación.
- **Ajustes**: 14, en `eggoftime.ini`.
- **Carpetas**: la del juego, Mods y Compilación (`game\`, con `build.log`).
- **Aviso de antivirus**, con su entrada en la lista.
- **Sin pestañas Mods ni Logros**: solo salen con Modtopia o con ficheros de Community Achievements.
- **Sin «Preparar de nuevo»** en la ficha (2026-12-10). Antes salía porque el manifiesto pide la ROM (`inputs`), y al pulsarlo daba «Este recomp no tiene paso de preparación». Ahora la ficha solo lo ofrece si el manifiesto tiene `prepare` (`hasPrepare`, [L] `manifest.ts` y `GameSheet.tsx`).
- **`asset` con cualquier sufijo de versión** (revisión del 2026-12-10): `^EggOfTime-v[0-9][^/]*-windows-x64\.zip$` también encaja con `EggOfTime-v1.8.0-beta1-windows-x64.zip` o una corrección `-hotfix`, para que el launcher no tenga que elegir el fichero por su cuenta. Lo de otras series ya lo deja fuera `releaseTag`.

Falta:

- **Probarlo en una copia aislada** (paso 6, prioridad alta).
  - El zip está marcado, y `CLAUDE.md` no deja pulsar «Instalar» en una recomp marcada de verdad. Habría que probar con un repositorio falso que imite su estructura, o pedírselo al usuario.
  - Sin la ROM no se puede probar la compilación.
- **Pedir la ROM desde el launcher** (prioridad media).
  - Motivo: el juego la pide con la ventana de Windows para abrir ficheros, que no se maneja con el mando (big picture, o jugando desde el móvil con Moonlight).
  - Dos formas: pedir los `inputs` también sin `prepare` cuando `start.args` los usa, o copiar la ROM a `{install}/rom/CT.nds` después de comprobarla.
  - Si se pasa la ROM en cada arranque, el juego la copia a `rom\CT.nds` cada vez. Mejor copiarla una vez, o pasarla solo si `rom\CT.nds` no está.
  - Para comprobarla: el código del juego en 0x0C de la cabecera (`check.ids`) y el SHA-1 de la tabla.
- **Leer `check.ids`** (prioridad baja): los 4 bytes de 0x0C de un `.nds`. Va con lo anterior.
- **Logros del propio juego** (prioridad baja).
  - Leer `local_achievements.ini` (`<id> = <hora unix>`), con los nombres de la tabla de `runtime/local_achievements.c` (MIT).
  - Duda: los títulos son los mismos que los de la lista de Recomp Achievements (`recomp_achievements.json`). Antes de enseñarlos, hay que confirmar que sacarlos del código MIT no choca con su licencia.
  - Con la sesión de RetroAchievements iniciada no cuentan, y el launcher no debe mirar esa sesión.
- **Barra de progreso de la primera compilación** (prioridad baja).
  - Hoy solo se ve en la ventana del juego, y `game\build.log` no lleva el avance.
  - Haría falta que el juego tuviera un modo de solo compilar que imprima `progress <0..1> <texto>`. Eso es cosa del proyecto.
- **Avisar de que vuelve a compilar** tras una actualización que cambie `kit.id` (prioridad baja): son unos minutos con la ventana del juego en «Building…».
- **Cambiar de versión de la ROM** (prioridad baja): habría que borrar solo `rom\CT.nds`. Las acciones `clear` vacían una carpeta entera, y en `rom\` están las partidas.
- **Añadirlo al catálogo Android** (prioridad baja): inspeccionarlo con `--android`, mirar si la firma es estable y preparar la partida compartida (`rom/CT.sav`).

## Prueba en una copia aislada (paso 6)

**Hecha (2026-12-10), sin instalarlo: tiene aviso de antivirus.**
- Se miró la marca en la carátula, la portada y Descubrir, también en big picture.
- Lo de «Preparar de nuevo» se probó con un juego falso como este, servido desde un Gitea falso: pide una ROM y no tiene paso de preparación. Ya no ofrece «Preparar de nuevo», que antes salía y fallaba («Este recomp no tiene paso de preparación»).

## No comprobado

- No se ha abierto el juego ni se ha descargado el zip. Solo se han leído el zip por rangos (con `inspect-repo`) y el código de la etiqueta.
- El tiempo y el espacio de la compilación en Windows. Los 3 minutos son del PC del autor (DESIGN.md L1333–1334), y no se sabe cuánto ocupa `game\`.
- Qué renderizador elige SDL3 en Windows, y si hace falta alguna GPU concreta.
- Si dsd, Python y clang aceptan una carpeta con letras fuera del ASCII (por ejemplo, un usuario con tilde). El juego los abre con `SDL_CreateProcessWithProperties`, que sí pasa bien esas rutas.
- Las partidas de emulador. Solo lo dice el autor en #95, y el código lee los primeros 64 KB. No se ha probado ninguna, ni un `.dsv` de DeSmuME.
- Si las partidas valen entre versiones (EE. UU., Europa y Japón). El README aconseja guardar una copia al cambiar.
- Qué pasa si el juego se corta mientras escribe `rom\CT.sav`, que se reescribe en su sitio.
- En qué sistema pasa #60: el autor lo preguntó, y no hay respuesta.
- El APK: la firma, las ABIs y el versionCode salen del catálogo de recomplauncher.com, no de leerlo.
- Si se pueden enseñar los títulos de los logros sin chocar con la licencia de Recomp Achievements.
- A qué fichero del zip se refiere Bkav Pro: solo se miró el resultado del zip entero en VirusTotal.
- La búsqueda de antivirus con la API de búsqueda de GitHub se cortó por el límite de peticiones tras cuatro términos. Se hizo entera sobre los 108 issues y PR y los 175 comentarios descargados. No se leyeron los comentarios de revisión de código de los 3 PR.

## Linux

- Inspeccionado para Linux: 2026-12-18 · Release mirada: `v1.8.1` (2026-12-18) · Modo: **native** (la release trae un `.tar.gz` de Linux con el juego entero, y el launcher ya lo elige solo).
- Fuentes abreviadas: **[E]** power-pudu/egg-of-time en `v1.8.1` (`de29de9`); **[R]** la inspección automática para Linux (`inspect-repo.mjs --linux`, su `report.md`); **[I]** los issues, leídos el 2026-12-18; **[L]** este launcher. «L…» son líneas. (Más arriba, [E] es la v1.7.6.)
- **Aviso de antivirus:** de la release no se ha descargado ni leído ningún fichero, tampoco los de Linux (la inspección también los salta [R]). Lo que llevan sale del script que los hace, [E] `scripts/package.py`, y del workflow de la release, [E] `.github/workflows/release.yml`.

### Fichero

- La v1.8.1 trae para Linux `EggOfTime-v1.8.1-linux-x64.tar.gz` (130 573 772 bytes, sha256 `3240ea0e2efdd82b6d01f24a5cb25af9d23817ba7420c544cf284e1245494b6f` según GitHub) y `EggOfTime-v1.8.1-x86_64.AppImage` (119 949 816 bytes), con su `.zsync` [R]. 28 releases traen fichero de Linux: el `.tar.gz` desde la v0.3.0 y el AppImage desde la v0.4.0.
- Los hace la CI de la release en `ubuntu-22.04`, con `package.py --tar … --appimage …` [E] `release.yml` L82–131 (L120–122).
- **El launcher elige el `.tar.gz`, y es el bueno:**
  - un archivo con «linux» en el nombre vale 11 y «x64» suma 2 (13); el AppImage, 10 + 2 (12); el `.zsync` se descarta [L] `src/main/platformcore.ts` L82–92 y L100–121;
  - con él, el juego guarda todo en su carpeta, como en Windows (ver «Partidas», abajo), y valen las rutas `{install}` del catálogo;
  - lleva en su raíz el `recomplauncher.json` del juego [E] `scripts/package.py` L345–346, y el launcher lo lee de `{install}` [L] `src/main/manifest.ts` L19–29.
- **El AppImage no conviene:**
  - guarda en `~/.local/share/EggOfTime/`, no a su lado [E] `README.md` L73–75: las rutas `{install}` del catálogo no valdrían;
  - el launcher no ve su manifiesto, que va dentro;
  - se llama `EggOfTime-v1.8.1-x86_64.AppImage`, y el manifiesto espera `EggOfTime-x86_64.AppImage` [E] `recomplauncher.json` L16.
- No hace falta `linux.asset`.

### Qué trae y qué se abre

- Una sola carpeta, `Egg of Time/` [E] `package.py` L430–433, que el launcher quita al instalar [L] `src/main/installer.ts` L148–150. Dentro [E] `package.py` L20–28 y L323–408:
  - `Egg of Time`, el programa, con SDL3 dentro y las bibliotecas de FFmpeg al lado (RPATH `$ORIGIN`) [E] `release.yml` L82–84; `CMakeLists.txt` L331–336;
  - `librashader.so` (shaders, solo OpenGL) [E] `release.yml` L109–113;
  - `mods/*/readme.txt`, `README.txt` (el de Linux), `LICENSE.md` y `recomplauncher.json`;
  - `kit/`: `dsd`, `xdelta3`, Zig 0.17.1 (`kit/zig/zig`, el compilador de C, con sus cabeceras), `include`, `recomp`, `config` y `kit.id` [E] `release.yml` L96–104. Python no: usa el del sistema.
- Los permisos de ejecución van en el `.tar.gz` [E] `package.py` L159–161, y el launcher los vuelve a poner a los ELF [L] `src/main/archive.ts` L142–162.
- **Qué se abre:** el manifiesto dice `["Egg of Time.exe", "EggOfTime-x86_64.AppImage", "Egg of Time.app", "Egg of Time"]`, con `["{input:game}"]` [E] `recomplauncher.json` L15–18. En Linux se saltan el `.exe` y el `.app`, el AppImage no está, y se abre `Egg of Time` [L] `src/main/manifest.ts` L41–44 y L174–182; `src/main/launcher.ts` L255.
  - `{input:game}` se queda sin valor y no se pasa, como en Windows: el launcher no pide la ROM porque el manifiesto no tiene `prepare` (ver «Qué debe hacer el launcher», más arriba) [L] `src/main/manifest.ts` L254–255; `src/main/launcher.ts` L265–267.
- No hace falta `linux.exe`: el manifiesto ya nombra el programa, y no hay otro que se pueda confundir con él.

### Preparación

- **La hace el propio juego al abrirlo, como en Windows.** La primera vez pide la ROM (o la recibe como argumento), la copia a `rom/CT.nds` y compila el juego en `game/`, con su barra [E] `runtime/game_build.c` L379–429 y L866–945; `res/release/README-linux.txt` L19–22.
- Con qué compila [E] `game_build.c` L13–17 y L476–515:
  - `kit/zig/zig` como compilador de C, porque SteamOS no trae compilador ni `/usr/include`;
  - el `python3` del `PATH`. Sin él, enseña «Python 3 is needed» con cómo instalarlo y se cierra (L510–514);
  - las cachés de Zig van a `game/build/zig-cache` (L480–485).
- No descarga nada [E] `README-linux.txt` L24–25. Tarda unos dos minutos [E] `README.md` L79; en WSL con Ubuntu 24.04, 120 s [E] `DESIGN.md` L1360.
- **La ROM.** Como el launcher no se la pasa, el juego busca `rom/CT.nds` en su carpeta y, si no está, abre el cuadro de SDL para elegirla [E] `game_build.c` L55, L354–376 y L379–429. En Linux ese cuadro necesita xdg-desktop-portal o zenity [E] `README.md` L83; `README-linux.txt` L27. Sin ninguno de los dos, vale dejarla como `rom/CT.nds` en la carpeta del juego, o poner su ruta en «Argumentos extra» de la ficha [L] `src/renderer/src/components/GameSheet.tsx` L472; `src/main/launcher.ts` L271.
- Una versión nueva vuelve a compilar si cambia `kit/kit.id` [E] `package.py` L407–408; `game_build.c` L866–945. No hace falta `prepare`, igual que en Windows.

### Partidas

- **Carpeta de datos:** la del programa (`SDL_GetBasePath`). Solo dentro de un AppImage (el programa bajo `$APPDIR`) usa `SDL_GetPrefPath("", "EggOfTime")`, es decir, `~/.local/share/EggOfTime/` [E] `runtime/main.c` L106–127; `runtime/rt.h` L16–19.
  - Con el `.tar.gz`, todo queda en `{install}`, como en Windows [E] `README.md` L76–77; `README-linux.txt` L29–30.
  - El launcher también es un AppImage y pasa su entorno a los juegos [L] `src/main/launcher.ts` L60–74. A este no le afecta: un `APPDIR` heredado no cuenta si el programa no está dentro [E] `main.c` L114–117.
- Las `saves` del PC son las cuatro del manifiesto del juego y las dos que añade el catálogo (`saves_add`). En Linux el manifiesto es el mismo fichero [E] `package.py` L346, así que las posiciones no cambian:

| index | PC | Linux (`.tar.gz`) | kind |
| --- | --- | --- | --- |
| 0 | `{install}/rom/*.sav` | `{install}/rom/*.sav` | glob |
| 1 | `{install}/eggoftime.ini` | `{install}/eggoftime.ini` | file |
| 2 | `{local}/EggOfTime/rom/*.sav` | `~/.local/share/EggOfTime/rom/*.sav`: la del AppImage, vacía con el `.tar.gz` | glob |
| 3 | `{local}/EggOfTime/eggoftime.ini` | `~/.local/share/EggOfTime/eggoftime.ini`: ídem | file |
| 4 | `{install}/local_achievements.ini` | `{install}/local_achievements.ini` | file |
| 5 | `{install}/controls.ini` | `{install}/controls.ini` | file |

- **No hace falta `linux.saves`.** Sin él, el launcher usa estas mismas rutas con las carpetas de Linux, y una copia de otro equipo se restaura en las entradas de igual ruta, que son las `{install}/…` [L] `src/main/saves.ts` L68–96.
- **Los ficheros son los mismos:**
  - `rom/CT.sav` es la EEPROM de la tarjeta, igual en todos los sistemas (ver «Partidas», arriba);
  - los estados de guardado también valen entre Windows y Linux [E] `DESIGN.md` L1502–1506;
  - `eggoftime.ini`, `controls.ini` y `local_achievements.ini` los escribe el mismo código en la carpeta de datos [E] `display.c` L1498–1504; `controls.c` L119; `local_achievements.c` L231.
- `eggoftime.ini` guarda la carpeta de la versión de Steam que elegiste (`steampath`), una ruta de ese PC [E] `display.c` L482 y L507. Con una copia de Windows no vale en Linux, y el juego busca Steam en `~/.steam/steam`, `~/.local/share/Steam` y el de Flatpak [E] `steam_edges.c` L339–370 (L357–364).

### Ajustes, mods y logros

- **En las mismas rutas que en Windows,** en `{install}`: `eggoftime.ini` (los 14 ajustes del catálogo), `controls.ini`, `mods/`, `game/` (la compilación, con `build.log`) y `eggoftime.log` [E] `README-linux.txt` L24–33; `runtime/main.c` L53–79 y L140–175.
  - El `config`, las `folders` (`mods` y `build`) y los `settings` del catálogo valen tal cual: no hace falta `linux.manifest`.
  - Ninguno de los 14 ajustes es solo de Windows.
- **Logros:**
  - los del propio juego, en `{install}/local_achievements.ini`, como en Windows;
  - RetroAchievements: `retroachievements.ini` y `cache/badges` en la misma carpeta [E] `cheevos.c` L532–533, con la libcurl del sistema [E] `CMakeLists.txt` L64–73 y L322–326;
  - los de Steam, solo en Windows: fuera de Windows no sale «Trigger Steam achievements» [E] `display.c` L1780–1782; `steam_presence.c` L1–12.
- **Shaders:** `librashader.so` junto al programa; con un shader, el juego usa OpenGL 3.3 [E] `display.c` L1522–1535.

### Requisitos y problemas

- x86-64 con glibc 2.35 o más nueva (Ubuntu 22.04, Debian 12, Fedora 36 y posteriores): se compila en `ubuntu-22.04` [E] `README.md` L81–82; `release.yml` L82–86.
- `python3` del sistema [E] `README.md` L66–71. SteamOS y casi todas las distribuciones lo traen.
- `libcurl.so.4` del sistema, para RetroAchievements [E] `CMakeLists.txt` L64–73; `package.py` L20–21.
- Para el cuadro de la ROM, xdg-desktop-portal o zenity [E] `README.md` L83.
- Con el `.tar.gz` no hace falta FUSE. (El AppImage lleva el runtime estático de tipo 2 y tampoco pide FUSE 2 [E] `DESIGN.md` L1355–1357; `release.yml` L100–101.)
- **Steam Deck:** Zig va en la release porque SteamOS no tiene compilador [E] `DESIGN.md` L1342–1360; `game_build.c` L13–15. El autor lo jugó en Bazzite [I] #2.
- **Issues de Linux:** todos cerrados [I] (#2, #3, #4, #5 y #28).
  - #4 (con escalado de pantalla, el compositor de Wayland estiraba la ventana) se cerró sin comentario 24 minutos después del commit «Add HiDPI support» (`a91be63`), que parece su arreglo. Quien lo abrió usaba `SDL_VIDEO_WAYLAND_SCALE_TO_DISPLAY=1` como apaño.
  - Ninguno de los 7 abiertos es de Linux (#48, #63, #124, #125, #130, #131 y #132).

### Proton

- No hace falta: va en «native», con versión oficial para Linux.
- Ni los issues ni la documentación hablan de Wine o Proton [I] (búsquedas `proton`, `wine`, `steam deck`, `steamos`, `appimage` y `flatpak`).

### Entrada `linux` del catálogo

```json
{
  "note": "La primera vez se compila con el python3 de tu sistema (SteamOS y casi todas las distribuciones lo traen) y tarda unos 2 minutos. Para elegir la ROM hace falta xdg-desktop-portal o zenity; si no, ponla como rom/CT.nds en la carpeta del juego."
}
```

- Sin `mode`: hay versión para Linux. Sin `asset` ni `exe`: lo automático y el manifiesto del juego bastan. Sin `saves` ni `manifest`: las rutas son las de Windows.

### Qué hace ya el launcher en Linux y qué falta

- Hecho (sin probar en Linux):
  - elige el `.tar.gz`, lo descomprime, quita su carpeta y marca los ejecutables;
  - lee el manifiesto del juego y abre `Egg of Time` (la ROM la pide el propio juego);
  - las copias de partidas van y vienen entre Windows y Linux: las rutas `{install}` son las mismas;
  - los 14 ajustes, las carpetas `mods` y `build` y los logros del propio juego valen tal cual;
  - la `note` de Linux en la entrada (2026-12-19).
- Falta:
  - **Probarlo en un Linux de verdad** (prioridad alta), con una copia aislada. Tiene aviso de antivirus: instalarlo para probar lo decide el usuario.
  - **El aviso del código 1** (prioridad baja): nombra `game\build.log`, con la barra de Windows.
  - **Si un día solo trajera AppImage** (prioridad baja): todo iría a `~/.local/share/EggOfTime/`, y harían falta `linux.manifest` y `linux.saves` con esas rutas.

## Fuentes

- **Releases:**
  - https://github.com/power-pudu/egg-of-time/releases/tag/v1.7.6;
  - lista: `gh api repos/power-pudu/egg-of-time/releases`;
  - inspección: `node scripts/inspect-repo.mjs power-pudu/egg-of-time`, que lee el zip por rangos.
- **Código del juego** (https://github.com/power-pudu/egg-of-time/tree/v1.7.6):
  - `README.md`, `DESIGN.md`, `LICENSE.md`, `docs/save-points.md`, `recomplauncher.json` y `recomp_achievements.json`;
  - `runtime/game_build.c`, `main.c`, `rt.h`, `boot.c`, `card.c`, `state.c`, `resume.c`, `resume_files.c`, `display.c`, `controls.c`, `cheevos.c`, `local_achievements.c`, `steam_presence.c`, `steam_edges.c`, `translation.c`, `gfx_mod.c`, `shader.c`, `movie.c`, `music.c` y `system_menu.c`;
  - `tools/steam_helper/egg_steam.c`, `CMakeLists.txt`, `scripts/package.py` y `.github/workflows/release.yml`;
  - `res/mods/*/readme.txt`;
  - `android/AndroidManifest.xml` y `android/build_apk.py`.
- **Recomp Achievements:** `third_party/rl_achievements/README.md`, `LICENSE` y `rl_achievements.h`.
- **Issues:** `gh api "repos/power-pudu/egg-of-time/issues?state=all"` y `…/issues/comments`, leídos el 2026-12-10 (en especial #1, #22, #28, #48, #58–#60, #63, #67, #74, #81, #82, #85–#108).
- **Editor de partidas:** https://github.com/power-pudu/eot-save-editor (su README).
- **Catálogo público:** https://recomplauncher.com/pc-catalog-web.json (id `egg-of-time`).
- **VirusTotal:** https://www.virustotal.com/gui/file/ee893d63db3ec46427daa2da019e3dd529bbca5841edc7152137bfb8bf5b695a/detection, consultado el 2026-12-10.
- **Launcher:**
  - `src/main/`: `manifest.ts`, `manifestmerge.ts`, `launcher.ts`, `installer.ts`, `archive.ts`, `saves.ts`, `config.ts`, `achievements.ts`, `releases.ts`, `assetpick.ts`, `copycheck.ts` e `ipc.ts`;
  - `src/shared/`: `types.ts`, `savesync.ts` y `consoles.ts`;
  - `src/renderer/src/components/GameSheet.tsx` (carpetas y grupos de ajustes).
- **Linux (2026-12-18):**
  - código en https://github.com/power-pudu/egg-of-time/tree/v1.8.1: `README.md` («Playing on Linux»), `res/release/README-linux.txt`, `recomplauncher.json`, `DESIGN.md`, `CMakeLists.txt`, `scripts/package.py`, `.github/workflows/release.yml`, `runtime/main.c`, `rt.h`, `game_build.c`, `display.c`, `controls.c`, `local_achievements.c`, `cheevos.c`, `steam_edges.c` y `steam_presence.c`;
  - release https://github.com/power-pudu/egg-of-time/releases/tag/v1.8.1: solo la lista de ficheros (`gh api repos/power-pudu/egg-of-time/releases`). Por el aviso de antivirus no se descargó ni se leyó ninguno; la inspección automática con `--linux` tampoco los lee;
  - issues https://github.com/power-pudu/egg-of-time/issues/2, /3, /4, /5 y /28, y los 7 abiertos, de las búsquedas «linux», «steam deck», «steamos», «proton», «wine», «appimage» y «flatpak»; el commit `a91be63` («Add HiDPI support»);
  - launcher: `src/main/platformcore.ts` (`pickLinuxAsset`), `installer.ts`, `archive.ts` (`markExecutables`), `manifest.ts` (`loadManifest`, `resolveProgram`, `needsPrepare`), `launcher.ts` (`launcherEnv`, `play`) y `saves.ts` (`saveTargets`); `src/renderer/src/components/GameSheet.tsx` («Argumentos extra»).
