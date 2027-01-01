# Zelda: Ocarina of Time · Ship of Harkinian

> **Aviso de antivirus (2026-12-10).** En 2022, un antivirus marcó el `OTRGui.exe` que traía entonces, y el equipo lo dio por un falso positivo (#1861). Su guía de instalación avisa de falsos positivos de SmartScreen y del antivirus. El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: HarbourMasters/Shipwright · Licencia: el código no declara ninguna (GitHub: NOASSERTION); `ASSETS-LICENSE.md` pone los recursos propios de SoH bajo CC BY-NC 4.0 · Inspeccionado: 2026-12-10
- Última release: 9.3.2 «Dewey Charlie» (2026-12-07) · Fichero de Windows: `SoH-Dewey-Charlie-Win64.zip` (73,0 MB, sha256 `25c77e30379113426a5afb9fa7b365a1584b450d2dbf36261cf40f07044c5605`; 20 358 ficheros, 261,6 MB descomprimido, sin carpeta raíz) · `asset`: `^SoH-.+-Win64\.zip$`
- Manifiesto (`recomplauncher.json`): no, ni en el zip ni en el repositorio.
- **Releases.** Hay 40, y 33 traen zip de Windows. Se llaman `SoH-<nombre en clave>-<Alfa|Bravo|Charlie…>-Win64.zip`, y la expresión los cubre todos menos dos, de 1.0.0 y 2.0.0 (`SoH-Deckard-Alfa.zip` y `SoH-Roy-Alfa.zip`, sin `Win64`). Esos dos los sigue encontrando la heurística.
  - Tres son especiales y salen como estables: `let-it-snow-2024` (`SoH-Holiday-2024-Win64.zip`, 2024-12-18), `8.0.3-letitsnow` (`SoH-Holiday-2023-Win64.zip`, 2023-12-01) y `6.1.1-aprilfools` (`SoH-Greg-Alfa-Win64.zip`).
  - Ver «Falta».
- **Fuentes abreviadas:**
  - **[S]** Shipwright en `9.3.2` (`682e2695`);
  - **[S1]** Shipwright en `9.3.1` (`f0599f96`);
  - **[LUS]** kenix3/libultraship en `da6daf1a`, el submódulo de las dos;
  - **[F]** linkzenic/Shipwright-Ports en `v9.3.2-ports.1`, el port de Android del catálogo (`soh` en `catalog/android.json`);
  - **[L]** este launcher.

  «L…» son líneas.

## Qué pone el jugador

- **ROM.** Ocarina of Time de N64 o de los discos de GameCube. Admite 17 volcados ([S] `docs/supportedHashes.json`):

  | Versión | SHA-1 |
  |---|---|
  | NTSC 1.0 (EE. UU.) | `ad69c91157f6705e8ab06c79fe08aad47bb57ba7` |
  | NTSC 1.1 (EE. UU.) | `d3ecb253776cd847a5aa63d859d8c89a2f37b364` |
  | NTSC 1.2 (EE. UU.) | `41b3bdc48d98c48529219919015a1af22f5057c2` |
  | NTSC 1.0 (Japón) | `c892bbda3993e66bd0d56a10ecd30b1ee612210f` |
  | NTSC 1.1 (Japón) | `dbfc81f655187dc6fefd93fa6798face770d579d` |
  | NTSC 1.2 (Japón) | `fa5f5942b27480d60243c2d52c0e93e26b9e6b86` |
  | PAL 1.0 | `328a1f1beba30ce5e178f031662019eb32c5f3b5` |
  | PAL 1.1 | `cfbb98d392e4a9d39da8285d10cbef3974c2f012` |
  | GameCube EE. UU. | `b82710ba2bd3b4c6ee8aa1a7e9acf787dfc72e9b` |
  | GameCube Japón | `0769c84615422d60f16925cd859593cdfa597f84` |
  | GameCube Japón (Collector's Edition) | `2ce2d1a9f0534c9cd9fa04ea5317b80da21e5e73` |
  | GameCube PAL | `0227d7c0074f2d0ac935631990da8ec5914597b4` |
  | Master Quest EE. UU. | `8b5d13aac69bfbf989861cfdc50b1d840945fc1d` |
  | Master Quest Japón | `dd14e143c4275861fe93ea79d0c02e36ae8c6c2f` |
  | Master Quest PAL | `f46239439f59a2a594ef83cf68ef65043b1bffe2` |
  | GameCube PAL de depuración | `cee6bc3c2a634b41728f2af8da54d9bf8cc14099` |
  | Master Quest PAL de depuración | `079b855b943d6ad8bd1eb026c0ed169ecbdac7da`, `50bebedad9e0f10746a52b07239e47fa6c284d03` o `cfecfdc58d650e71a200c81f033de4e6d617a9f6` |

- **Cómo la reconoce.** Primero mira el CRC de la cabecera (offset 0x10) para saber la versión ([S] `soh/soh/Extractor/Extract.cpp` L60–85 y L346–357). Después calcula el CRC32C de la ROM entera y lo busca en su lista (L367–384).
- **Formatos.** `.z64`, `.n64` y `.v64` (filtro del diálogo, L294). La pasa a big-endian (L346–357).
  - Rechaza un zip, un rar o un 7z por la cabecera (L386–408).
  - Rechaza los tamaños distintos de 32, 54 o 64 MiB (L410–415).
- **Master Quest.** Una segunda ROM, de Master Quest, crea `oot-mq.o2r`. Las dos pueden estar a la vez, y se elige al crear la partida.
- **Comprobador:** https://ship.equipment/. El README remite a él y a `supportedHashes.json`.

## Preparación

- **La hace el propio juego, en cada arranque.** `InitOTR` llama a `RunExtract` ([S] `soh/soh/OTRGlobals.cpp` L1549–1554 y L411–750):
  1. `soh.o2r` viene en el zip y tiene que ser de esa misma versión. Si no, sale «Missing soh.o2r» o «soh.o2r is outdated» y el juego se cierra (L281–285 y L491–517).
  2. Comprobaciones de Windows:
     - no se abre desde la carpeta temporal (L519–544);
     - prueba que puede escribir creando `text.txt` y `test/` en su carpeta (L545–571);
     - **se cierra si la ruta del exe contiene «OneDrive»** (L572–583).
  3. Sin `oot.o2r` ni `oot-mq.o2r`, pregunta «No O2R files found. Generate one now?».
     - Luego abre el diálogo «Open Rom», que no cambia la carpeta de trabajo (`OFN_NOCHANGEDIR`, `Extract.cpp` L292–294).
     - Con Torch, genera `oot.o2r` (u `oot-mq.o2r`) en su carpeta, con barra de progreso (L642–700; `Extract.cpp` L656–694).
     - Al acabar pregunta «ROM Extracted. Extract another?», que sirve para añadir la Master Quest.
  4. Si encuentra ROM en su carpeta, las ofrece: «ROMs found in application directory. Would you like to process them?» (L673).
- **Con argumentos.** `soh.exe <rom> [<rom>…]` extrae esas ROM y pregunta «All files have been processed. Run SoH?» (L592–640). Así el launcher podría pasarle la ROM, pero el juego enseña igual sus ventanas.
- **Necesita `assets/`** junto al exe: son los `.yml` de Torch para cada versión de la ROM (L459–463). Vienen en el zip.
- **Al actualizar.**
  - `oot.o2r` vale mientras no cambie la versión mayor (`VerifyArchiveVersion`, L1511–1512).
  - De 9.x a 10.x, el juego lo borra y vuelve a pedir la ROM (L464–476). Dentro de 9.x se conserva.
- **Requisitos de PC.** Ni el README ni la guía de instalación dan mínimos. Del código:
  - Windows de 64 bits: solo se publica el zip `Win64`.
  - DirectX 11, que es el que usa por defecto, u OpenGL.
    - DirectX 11 crea el dispositivo sin exigir un nivel mínimo.
    - Por debajo del nivel 10.1 no hay MSAA ([LUS] `src/fast/backends/gfx_direct3d11.cpp` L122–123 y L868).
  - No hace falta el paquete de Visual C++: el runtime va dentro (`MultiThreaded`, [S] `CMakeLists.txt` L307).
- **La guía de instalación** (shipofharkinian.com/setup-guide/windows) avisa de:
  - no ponerlo en `C:\Windows`, en `C:\Program Files` ni en una carpeta de la nube;
  - no abrirlo desde dentro del zip;
  - SmartScreen y el antivirus dan falsos positivos.

## Partidas

- **Carpeta de datos: la de trabajo.**
  - En Windows, libultraship devuelve «.» ([LUS] `src/ship/Context.cpp` L546–591).
  - `SHIP_HOME` solo se lee en Linux y macOS.
  - No hay modo portátil que cambiar: `NON_PORTABLE` está apagado por defecto ([LUS] `CMakeLists.txt` L10) y la CI no lo enciende ([S] `.github/workflows/generate-builds.yml` L229).
  - El launcher lo abre con `cwd` en la carpeta del exe ([L] `src/main/launcher.ts` L281), así que todo queda en `{install}`.
  - Desde un acceso directo con otro «Iniciar en», las partidas irían a esa otra carpeta.
- **Ficheros**, en `{install}\Save\` ([S] `soh/soh/SaveManager.cpp`):
  - `file1.sav`, `file2.sav` y `file3.sav`: una por ranura, en JSON (`GetFileName` L126–129; tres ranuras, `SaveManager.h` L154).
  - `global.sav`: audio, fijado de blancos (Z) e idioma (`SaveGlobal` L1345–1356; lo crea `Init`, L551–610).
  - `file<N>-<unix>.bak`: partidas que el juego aparta (randomizer de otra versión, L667–689; error al cargar, L1423–1436). No las borra.
  - `<fichero>.temp`: solo mientras escribe. `WriteFileSafely` escribe el `.temp`, lo vuelca a disco y lo renombra (L63–100).
  - El formato antiguo, `oot_save.sav` en la carpeta del juego, se convierte y queda como `oot_save.bak` (L556–566).
- **Formato** (L1264–1312): `{"version": 1, "fileType": n, "sections": {"<nombre>": {"version": v, "data": {…}}}}`.
  - `fileType`: 0 normal, 1 randomizer y 4 speedrun ([S] `soh/soh/util.h` L8–14).
  - Secciones en 9.3.2, con su versión:
    - `base` 4, que también lee las versiones 1 a 3 (L183–187);
    - `randomizer` 1 (L189–190);
    - `sohStats`, `speedrun`, `hintTrackerData`, `itemTrackerData` y `trackerData`: 1.
- **Al cargar** (`LoadFile`, L1358–1436):
  - Se salta una sección que no conoce: puede ser de un mod (L1390–1395).
  - Una sección que conoce, pero con una versión que no sabe leer, termina en `assert(false); continue;` (L1398–1407).
    - En Release ese `assert` no hace nada, así que se salta la sección.
    - Al guardar otra vez, la reescribe con la versión de este ejecutable.
  - Si falla, la renombra a `file<N>-<unix>.bak` y avisa con «Error loading save file».
  - Si al arrancar no puede leer el JSON, la ranura sale vacía y no toca el fichero («Unreadable Save», L612–631).
- **Las del randomizer van atadas a la versión exacta** (L618–689).
  - Al arrancar, cada partida de randomizer debe llevar el mismo `major.minor.patch` que el ejecutable.
    - Lo lleva en `sections.sohStats.data.buildVersionMajor`, `…Minor` y `…Patch`.
    - Se apunta al crear la partida ([S] `soh/soh/Enhancements/gameplaystats.cpp` L738–742).
  - Si no coincide, la renombra a `.bak` con «Outdated Randomizer Save».
  - Por eso, al actualizar SoH, una semilla a medias deja de abrirse también en un solo equipo.
- **Qué no copiar:**
  - `oot.o2r` y `oot-mq.o2r`, que salen de la ROM;
  - `soh.o2r`, `mods/`, `logs/` y `shipofharkinian.json`;
  - `Randomizer/`, los registros de soluciones `<hash>.json` ([S] `soh/soh/Enhancements/randomizer/3drando/spoiler_log.cpp` L326–347). La partida lleva su propia sección `randomizer`;
  - `presets/` (`Presets.cpp` L627), `SoHTimeSplitData.json`, `usergamepadmappings.txt` y `speedrun_settings_backup.json`.

## Partidas compartidas con Android

- **El port de Android** es `soh` en `catalog/android.json` (linkzenic/Shipwright-Ports, `com.linkzenic.soh`). Guarda en `{storage}/SOH/Save` (ver `android/soh.md`).
- **Es el mismo código.**
  - El `SaveManager.cpp` de [F] es el de [S] más bloques `#if defined(__IOS__)` (iCloud, Nearby y la carpeta de usuario).
  - Mismos ficheros (`Save/file<N>.sav` y `global.sav`; [F] L135 y L568), mismo formato y mismas versiones de sección.
  - Apunta la misma versión: `project(Ship VERSION 9.3.2 …)` ([F] `CMakeLists.txt` L23; [S] L9), que pasa por `soh/src/boot/build.c.in`, igual en los dos.
- **Compatibilidad:**
  - **Normales, Master Quest y speedrun** pasan en los dos sentidos. 9.3.1 y 9.3.2 escriben igual; 9.3.2 solo añade tolerancia al leer partidas antiguas (PR #7434).
  - **Randomizer:** solo con la misma versión exacta en los dos.
    - El PC instalaría 9.3.2.
    - **La app Android se queda en 9.3.1-ports.2.** La v9.3.2-ports.1 (2026-12-07) cambió el nombre del APK a `Ship-of-Harkinian-9.3.2-ports.1-Android.apk`, y el `asset` `^soh[-_](release[-_])?v?[0-9].*\.apk$` no lo coge. Paquete y firma son los mismos (versionCode 22).
    - Con `^(soh[-_](release[-_])?v?[0-9].*|Ship-of-Harkinian-.*-Android)\.apk$` coge los dos nombres y sigue dejando fuera los `.ipa` y las variantes `sohcs-`, `sohnei-` y `sohfusion-`. Así los dos quedarían en 9.3.2.
  - **Cuidado con las partidas que el juego aparta.** El equipo con la otra versión renombra la partida a `file<N>-<unix>.bak`.
    - Si ese equipo sube luego su copia, el otro recibe el `.bak` y se queda sin `file<N>.sav`.
    - Se recupera renombrándolo.
  - **A futuro:** si una versión de SoH sube la versión de una sección (hoy `base` va en la 4), la versión anterior se la salta al cargar y la pisa con su formato al guardar.
- **Ajustes: cada equipo, los suyos.** No se comparte `shipofharkinian.json`. Guarda cosas de cada equipo:
  - tamaño, posición y pantalla completa de la ventana;
  - el renderizador (`Window/Backend/Id`: DirectX 11, el 1, no existe en Android);
  - los CVars de gráficos, los mandos asignados y la lista de mods activados.

  En Android, los controles táctiles van en las SharedPreferences `com.dishii.soh.prefs`, no en el JSON.
- **`global.sav` viaja con las partidas** (audio, Z e idioma). Es pequeño y no molesta. Para no compartir el idioma: `saves_exclude: ["global.sav"]`.
- **Recomendado:**
  - `"saves": ["{install}/Save"]`, con `saves_exclude: ["*.temp"]` en el manifiesto integrado;
  - la entrada 0 va con `{storage}/SOH/Save` en Android;
  - una sola entrada, en este orden.

## Ajustes

**`shipofharkinian.json`**, en `{install}` ([S] `OTRGlobals.cpp` L279; [LUS] `Context.cpp` L205).
- Libultraship lo maneja aplanado y lo guarda como JSON anidado ([LUS] `src/ship/config/Config.cpp` L23–35 y L214–220).
- Para el launcher las claves van con «/».

| Clave | Qué es |
|---|---|
| `Window/Backend/Id` · `Window/Backend/Name` | 1 = `"DirectX 11"`, 2 = `"OpenGL"` (3 = Metal, solo Mac). Solo se lee el `Id`. Si falta o no vale, usa el primero disponible: DirectX 11 ([LUS] `src/ship/window/Window.cpp` L123–147; `src/fast/Fast3dWindow.cpp` L32–39 y L396–401; `include/fast/Fast3dWindow.h` L22–26) |
| `Window/Fullscreen/Enabled` | pantalla completa al abrir; `false` por defecto. F11 la cambia y la guarda (`Fast3dWindow.cpp` L86–93) |
| `Window/Width` · `Height` · `PositionX` · `PositionY` | la ventana ([LUS] `src/fast/backends/gfx_dxgi.cpp` L168–171) |
| `Game/Main Archive` · `Game/Patches Archive` | dónde busca los `.o2r` y los mods. Por defecto, la carpeta del juego y `mods` (`Context.cpp` L241–242) |
| `CVars/gSettings/EnabledMods` | mods activados, por nombre sin extensión y separados por `\|` ([S] `soh/soh/Enhancements/mod_menu.cpp` L53 y L67) |
| `CVars/gSettings/AltAssets` | «Enable Mods»: 1 por defecto, y Tab lo alterna (`mod_menu.cpp` L568–569; `OTRGlobals.cpp` L872) |
| `CVars/gSettings/InterpolationFPS` | fotogramas por segundo; 20 por defecto, los de la consola ([S] `soh/soh/SohGui/SohMenuSettings.cpp` L381–384) |
| `ConfigVersion` | 7. Al arrancar se aplican las actualizaciones que falten ([S] `soh/soh/config/ConfigUpdaters.cpp` L1481–1493). Con un fichero casi vacío no tocan el renderizador ni la pantalla completa |

- **Menú del juego** (Esc). En Settings → Graphics (`SohMenuSettings.cpp` L335–433):
  - «Internal Resolution», MSAA, «Current FPS» y «Match Refresh Rate»;
  - «Renderer API (Needs reload)»;
  - Vsync y «Windowed Fullscreen»;
  - «Texture Filter».

  El audio está en L289–326. «Open App Files Folder» abre la carpeta (L196–202).
- **El README está desfasado.** Para pasar a OpenGL dice que se cambie `gfxbackend:""` por `sdl`, y esa clave ya no existe.
- **Qué aporta el launcher.** El menú del juego es enorme. Al launcher le basta con lo que sirve cuando no se llega a ese menú:
  - el renderizador, por si DirectX 11 cierra el juego al abrirlo (#7495);
  - la pantalla completa al abrir, útil desde Big Picture y Moonlight.

  Se escribe con el juego cerrado.

## Mods

- **Carpeta:** `{install}\mods\`. El juego la crea al arrancar, con `custom_mod_files_go_here.txt` (`OTRGlobals.cpp` L377–390). Busca también en las subcarpetas (`mod_menu.cpp` L212–275).
- **Formatos:**
  - `.o2r` y `.otr`: el juego se compila con `INCLUDE_MPQ_SUPPORT` ([S] `CMakeLists.txt` L188 y L377; `mod_menu.cpp` L194–206);
  - `.zip` se ignora a propósito: es como se distribuyen los mods, y dentro van los `.o2r`;
  - `.ootrs`, packs de música del randomizer de OoT: un zip con `.seq` y `.meta`. Se montan aparte, por orden de nombre (`mod_menu.cpp` L208–210 y L266–267; `soh/soh/Enhancements/audio/OotrsArchive.cpp`).
- **Activar y ordenar.** Desde el menú de mods del juego.
  - Lo nuevo que encuentra al arrancar lo activa y lo pone al final; lo que ya no está, lo quita (L249–264).
  - La lista queda en `CVars/gSettings/EnabledMods`.
- **Música propia** ([S] `docs/CUSTOM_MUSIC.md`): secuencias de Seq64 empaquetadas con Retro en un `.otr` dentro de `mods`.
- **Herramientas** (README): Retro (genera `.otr` y `.o2r`) y fast64 (Blender).
- `docs/MODDING.md` trata de mods de código: hacer un fork y compilar.
- **Comunidad.** GameBanana, «Ship of Harkinian (Ocarina of Time PC Port)»: https://gamebanana.com/games/16121, con 434 mods a 2026-12-10.
  - El recuento sale de `apiv11/Mod/Index` con `_aFilters[Generic_Game]=16121`.
  - No se ha mirado cómo van empaquetados: no se ha descargado ninguno.

## Logros

- El juego no tiene: la búsqueda de código de «achievement» en el repositorio da 0 resultados. #7579 (2026-12-07) pide RetroAchievements. RecompAchievements no aplica: no es una recompilación.
- **Los pone el launcher: 41**, en español, con la lista `oot` del catálogo: historia 12, canciones 5, objetos 9 y colección 15. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `Save\file?.sav`, que solo se lee (`src/main/savereaders/zelda.ts`, `soh`): un JSON por partida, con los objetos, las piedras, los medallones, las canciones, las mejoras, las Skulltulas y las marcas de la historia.
  - No hay uno por terminar la aventura, como en Longshot. El juego lo apunta en memoria (`sohStats.gameComplete`), pero solo lo escribe si está encendido su autoguardado, que viene apagado.
  - Las partidas del aleatorizador no cuentan (`fileType` 1): ahí los objetos están en otro sitio. Las normales y las cronometradas, sí.
- **Comprobado con 33 partidas de verdad** de este port, una por cada punto de la aventura y otra con todo, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`).

## Extras

- **Teclas** (README L46–54):
  - Esc: menú; F2: capturar el ratón; F9: texto a voz;
  - F5, F6 y F7: guardar, cambiar de ranura y cargar estados de guardado;
  - F11: pantalla completa; Tab: recursos alternativos; Ctrl+R: reiniciar.
- **Otros ficheros junto al exe:**
  - `logs/Ship of Harkinian.log` ([LUS] `Context.cpp` L175);
  - `presets/`, `Randomizer/`, `SoHTimeSplitData.json`, `usergamepadmappings.txt` y `speedrun_settings_backup.json`;
  - `text.txt` y `test/`, de la prueba de permisos.
- **Red.** Se compila con `BUILD_REMOTE_CONTROL` (Anchor y CrowdControl).
- **`debug/soh.pdb`** (164 MB) viene en el zip y no hace falta para jugar.
- **Issues abiertas que afectan a jugar:**
  - #7495: se cierra en el primer arranque, quizá por un nombre de usuario con caracteres especiales. 9.3.2 trae «fix UTF-8 paths on Windows» (PR #7446), pero no está confirmado que lo arregle.
  - #7569: se congela de 10 a 20 s y se desconecta el mando.
  - #7407: se cierra al reiniciar con el menú de partidas mejorado.
  - #7499: se cierra en Kakariko, y el mando de Xbox deja de responder al apagarlo y encenderlo.
  - #7371: un 8BitDo SN30 Pro con cable lo deja casi parado.
  - Peticiones: #7587 (Vulkan) y #7394 (copia automática de `shipofharkinian.json`).

## Antivirus

- **VirusTotal** (consultado el 2026-12-10): ningún antivirus marca `SoH-Dewey-Charlie-Win64.zip` de la 9.3.2.
- **La guía de instalación** avisa de que SmartScreen y el antivirus dan falsos positivos (ver «Preparación»).
- **#1861 (2022, cerrado):** un antivirus marcó `OTRGui.exe` como `Gen:Variant.Lazy.257289`, y el equipo lo dio por un falso positivo. Esa herramienta ya no viene en la release: ahora los recursos los saca el propio juego al arrancar (ver «Preparación»).
- **Lleva aviso**, aunque el proyecto lo dé por un falso positivo (ver el aviso de arriba y [antivirus.md](../antivirus.md)).

## Qué debe hacer el launcher

1. **Añadir la entrada al catálogo** (`catalog/catalog.json`, en `recomps`):
   ```json
   {
     "id": "soh",
     "name": "Zelda: Ocarina of Time",
     "project": "Ship of Harkinian",
     "repo": "HarbourMasters/Shipwright",
     "console": "n64",
     "description": "Ocarina of Time como juego nativo de PC, hecho desde su decompilación: panorámico, más fotogramas, randomizer y un menú enorme de mejoras.",
     "requires": "Tu ROM de The Legend of Zelda: Ocarina of Time de N64 (NTSC 1.0, 1.1 o 1.2, o PAL 1.0 o 1.1) o de los discos de GameCube (también Master Quest), en .z64, .n64 o .v64 (no dentro de un .zip). El juego te la pide la primera vez que lo abres: contesta «Yes» a «Generate one now?». Puedes comprobarla en ship.equipment.",
     "tags": ["Panorámico", "Alta tasa de fps", "Mods", "Randomizer", "Estados de guardado"],
     "asset": "^SoH-.+-Win64\\.zip$",
     "exe": ["soh.exe"],
     "saves": ["{install}/Save"],
     "links": [
       { "label": "Web y guía", "url": "https://www.shipofharkinian.com/setup-guide" },
       { "label": "Comprobar la ROM", "url": "https://ship.equipment/" },
       { "label": "Mods en GameBanana", "url": "https://gamebanana.com/games/16121" },
       { "label": "Discord", "url": "https://discord.com/invite/harbourmasters" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-shipwright-cover-e4775e61.jpg",
       "hero": "https://recomplauncher.com/media/pc-shipwright-hero_web-a676439f.jpg",
       "logo": "https://recomplauncher.com/media/pc-shipwright-logo-d1aaa3a0.png",
       "icon": "https://recomplauncher.com/media/pc-shipwright-icon-842eaae7.png"
     },
     "manifest": {
       "saves_exclude": ["*.temp"],
       "folders": {
         "data": "{install}",
         "saves": "{install}/Save",
         "mods": "{install}/mods",
         "logs": "{install}/logs"
       },
       "config": [{ "id": "main", "format": "json", "file": "{install}/shipofharkinian.json" }],
       "settings": [
         {
           "id": "backend",
           "label": "API gráfica",
           "in": "main",
           "group": "Gráficos",
           "help": "Si el juego se cierra nada más abrirlo, prueba OpenGL. Se aplica la próxima vez que lo abras; dentro del juego está en Settings → Graphics.",
           "defaults": { "Window/Backend/Id": "1", "Window/Backend/Name": "DirectX 11" },
           "choices": [
             { "label": "DirectX 11", "set": { "Window/Backend/Id": "1", "Window/Backend/Name": "DirectX 11" } },
             { "label": "OpenGL", "set": { "Window/Backend/Id": "2", "Window/Backend/Name": "OpenGL" } }
           ]
         },
         {
           "id": "fullscreen",
           "label": "Pantalla completa al abrir",
           "in": "main",
           "group": "Gráficos",
           "help": "Dentro del juego se cambia con F11.",
           "defaults": { "Window/Fullscreen/Enabled": "false" },
           "choices": [
             { "label": "No", "set": { "Window/Fullscreen/Enabled": "false" } },
             { "label": "Sí", "set": { "Window/Fullscreen/Enabled": "true" } }
           ]
         }
       ]
     }
   }
   ```
   - El arte es el de la versión de PC en el catálogo público de recomplauncher.com (`pc-catalog-web.json`, id `shipwright`). El de `android.json` es el del port.
   - `saves` solo lleva lo que comparten PC y Android, y en el mismo orden.
2. **Corregir el `asset` de `soh` en `catalog/android.json`:** `^(soh[-_](release[-_])?v?[0-9].*|Ship-of-Harkinian-.*-Android)\.apk$`.
3. **Comprobar la versión antes de restaurar** una copia de otro equipo:
   - con `SnapshotMeta.version`, comparando los tres primeros números (`9.3.2` contra `9.3.2-android.1`);
   - o mejor, leyendo en las partidas de la copia `fileType` (1 = randomizer) y `sections.sohStats.data.buildVersion*`.
   - Si no coinciden, avisar antes de que el juego aparte la partida.
4. **Avisar de OneDrive.** Si la carpeta de instalación tiene «OneDrive» en la ruta, el juego se cierra en cada arranque. Hay que avisar antes de instalar y al jugar.
5. **No ofrecer las releases especiales** (`let-it-snow-*`, `*-letitsnow`, `*-aprilfools`) como actualización.

## Qué hace ya el launcher y qué falta

Hecho, con su entrada en el catálogo:

- **Instalar y actualizar** desde las releases, comprobando el SHA-256 que publica GitHub.
- **Al actualizar**, hace una copia de seguridad antes y sustituye fichero a fichero ([L] `src/main/installer.ts` L63–150; `src/main/archive.ts` L128–147). Se quedan `Save/`, `oot.o2r`, `mods/` y `shipofharkinian.json`.
- **Partidas** en la nube y compartidas con Android, con `saves` y `saves_exclude`.
- **Aviso de versión al restaurar**, en el PC y en el móvil: si la copia es de otra versión (los tres primeros números), lo dice antes.
- **Ajustes** «API gráfica» y «Pantalla completa al abrir», y botones de carpetas (datos, partidas, mods y registros), con el manifiesto integrado.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»). **Sin pestaña Mods:** es solo para Modtopia.

Falta:

- **Mirar dentro de la copia** (prioridad baja): leer `fileType` y `buildVersion*` de sus partidas, para avisar solo si hay una de randomizer de otra versión. Hoy se avisa siempre que la versión no coincide.
- **Aviso de OneDrive** (prioridad media).
  - La biblioteca por defecto es `D:\Games\Recomps` o `%USERPROFILE%\Games\Recomps` (`src/main/paths.ts` L24–27), que no suelen estar en OneDrive.
  - Pero el jugador puede elegir otra, y hoy el launcher no mira la ruta.
- **Releases especiales** (prioridad media; la última salió el 2024-12-18).
  - El `asset` no basta para dejarlas fuera:
    - `latestRelease` ordena por fecha;
    - si la expresión no coge nada, `pickAssetDetail` cae en la heurística y elige igual `SoH-Holiday-…-Win64.zip` (`src/main/releases.ts` L85–104; `src/main/assetpick.ts` L71–86);
    - `compareReleases` compara por fecha una etiqueta que no empieza por número.
  - Hace falta un filtro por etiqueta en la entrada (por ejemplo `tagPattern: "^\\d+\\.\\d+\\.\\d+$"`), o que una expresión de `asset` que no coge nada salte esa release.
- **Mods de GameBanana** (prioridad media). Habría que:
  - listar los mods por API;
  - descargarlos;
  - sacar del archivo solo los `.o2r`, `.otr` y `.ootrs` y ponerlos en `mods\`.

  Motivo: la pestaña Mods de hoy es solo para Modtopia, y no se ha mirado cómo van empaquetados (zip, 7z o rar).
- **Preparar la ROM desde el launcher** (prioridad baja): con `soh.exe <rom>`.
  - Motivo: el juego la pide él mismo en el primer arranque, así que no bloquea; y aunque se le pase, sigue preguntando.
- **No instalar `debug/`** (prioridad baja): son 164 MB que no hacen falta para jugar.
- **Instalarlo en una copia aislada del launcher** (prioridad alta, paso 6 de la regla). Probado ya, en la app Android del navegador y con un GitHub falso: poner en `SOH/Save` una copia del PC y subir la del móvil.

## Linux

Inspeccionado para Linux: 2026-12-18 (release 9.3.2; código en la etiqueta `9.3.2` y libultraship `da6daf1a`). Tiene aviso de antivirus: de sus releases no se ha leído ni descargado nada. Lo que lleva el AppImage sale del código y de la CI.

### Fichero

- Desde la 9.3.0, la release trae el AppImage suelto: `SoH-Dewey-Charlie.appimage` (26,7 MB) en la 9.3.2. Hasta la 9.2.3 venía dentro de un `SoH-<nombre>-Linux.zip` (inspección automática, `report.md`; PR #7252).
- El launcher lo elige solo y lo deja tal cual, con permiso de ejecución (`src/main/installer.ts`, l. 133-136). Al actualizar borra el AppImage anterior, que lleva otro nombre (l. 155-156). No hace falta `linux.asset`.
- Se compila en Ubuntu 22.04 con gcc 12 y un SDL2 2.30.3 hecho aparte (`.github/workflows/generate-builds.yml`, l. 89-168). linuxdeploy mete en el AppImage `soh.elf`, `soh.o2r`, `assets/` y `gamecontrollerdb.txt` (`CMakeLists.txt`, l. 380-387; `CMake/Packaging.cmake`, l. 43-85; `soh/CMakeLists.txt`, l. 255-257, 748 y 765).

### Qué abre y preparación

- Hay un solo AppImage en la carpeta y la búsqueda automática lo encuentra (`src/main/manifest.ts`, `findExecutables`). No hace falta `linux.exe`.
- No hay preparación, como en Windows: la primera vez pide la ROM y crea `oot.o2r`.
  - En Linux no pasa por los avisos de Windows (carpeta temporal, permisos, OneDrive): va directo a extraer, y también acepta la ROM como argumento (`soh/soh/OTRGlobals.cpp`, l. 492-498).
  - Busca ROMs dentro del AppImage y en su carpeta de datos, y pregunta si las procesa (l. 664-674). Con `SHIP_HOME={install}` (ver «La carpeta de datos»), esa carpeta es la del juego: basta con dejar ahí el `.z64` antes de abrirlo.
  - Para elegirla en una ventana usa el diálogo del sistema: hace falta `zenity` (GNOME, Xfce…) o `kdialog` (KDE). Sin ninguno, avisa y pide dejar la ROM en la carpeta y volver a abrir (`soh/soh/Extractor/Extract.cpp`, l. 321-333).

### La carpeta de datos

- libultraship, en Linux: la carpeta de datos es la de `SHIP_HOME` si existe; si no, la carpeta desde la que se abre. Las releases no llevan `NON_PORTABLE` (`src/ship/Context.cpp`, l. 574-591).
- **Desde la 9.3.0** (PR #7252), abierto como AppImage y sin `SHIP_HOME`, usa `~/.local/share/soh` (o `$XDG_DATA_HOME/soh`). Salvo que la carpeta desde la que se abre ya tenga `shipofharkinian.json`, `oot.o2r` u `oot-mq.o2r` (`OTRGlobals.cpp`, l. 1515-1552; `README.md`, l. 23-26).
- Con el launcher eso es una trampa, porque abre el juego desde `{install}` (`src/main/launcher.ts`, l. 288):
  - la primera vez, todo iría a `~/.local/share/soh`, no a `{install}`, que es lo que dicen `saves`, `folders` y `config` del catálogo;
  - al cambiar un ajuste en el launcher se crea `{install}/shipofharkinian.json`, y desde el arranque siguiente el juego pasaría a `{install}`: pediría la ROM otra vez y no vería las partidas.
- Arreglo: `SHIP_HOME={install}` en `linux.manifest.start.env`. El juego lo respeta (l. 1519) y todo queda en la carpeta del juego, como en Windows. El launcher pasa esas variables al abrirlo (`launcher.ts`, l. 275-279).

### Partidas

- Con `SHIP_HOME={install}`, en `{install}/Save`, como en Windows (`soh/soh/SaveManager.cpp`, l. 127): los mismos ficheros JSON, del mismo código.
- No hace falta `linux.saves`. Con la misma entrada, las copias van y vienen entre el PC y Linux (`src/main/saves.ts`, l. 83-96, `sameSpecOnly`). `saves_exclude` (`*.temp`) vale igual.
- Quien ya jugaba con el AppImage a mano tiene sus partidas en `~/.local/share/soh/Save`: hay que copiarlas a `{install}/Save` con el juego cerrado.

### Ajustes, mods y logros

- `shipofharkinian.json`, `mods/` y `logs/` van en la carpeta de datos (`Context.cpp`, l. 175, 205 y 241-242; `OTRGlobals.cpp`, l. 377-391). Con `SHIP_HOME={install}`, las carpetas y la `config` del catálogo valen tal cual.
- «API gráfica»: en Linux solo hay OpenGL (`src/fast/Fast3dWindow.cpp`, l. 31-39). Si el ajuste dice DirectX 11, libultraship coge el primero que hay (`src/ship/window/Window.cpp`, l. 134-147): no rompe nada, pero confunde. Se esconde en Linux con `{ "id": "backend", "choices": [] }` en `linux.manifest.settings`: el launcher no enseña un ajuste sin opciones (`src/main/config.ts`, l. 218).
- «Pantalla completa» vale. En el modo juego de Steam Deck (gamescope), libultraship la pone siempre, de serie a 1280×800 (`Fast3dWindow.cpp`, l. 60-92).
- Logros: los del launcher, como en Windows: salen de la misma partida.

### Requisitos y problemas

- glibc: se compila en Ubuntu 22.04, así que seguramente pide la 2.35 o una más nueva. Es una deducción de la CI: el AppImage no se ha leído.
- OpenGL. Si no puede montar el AppImage, el launcher lo abre con `APPIMAGE_EXTRACT_AND_RUN=1`. Para montarlo hace falta `/dev/fuse`, un `fusermount` o `fusermount3` con setuid y, con el runtime antiguo, libfuse2 (`appImageMounts`, `src/main/platform.ts`).
- Issues abiertos de Linux:
  - #6301: poner `zenity` en las instrucciones. En Arch, sin él, el AppImage se cerraba sin decir nada. La 9.3.2 ya avisa (ver «Qué abre y preparación»);
  - #7569: se congela de 10 a 20 s y el mando se desconecta (9.3.1, AppImage);
  - #5404: los modelos de bomba de los mods no cargan en Steam Deck;
  - #7355: no deja apagar la pantalla (Windows y Linux);
  - #6289: alguien prueba a hacer un Flatpak con el AppImage. El proyecto no publica ninguno.
- Proton: no hace falta.

### Qué hace ya el launcher en Linux y qué falta

- Ya: elige el AppImage, lo instala y lo actualiza (borrando el anterior); lo abre montado o descomprimido, según lo que pida su runtime; copia `{install}/Save`.
- Hecho (2026-12-19), en la entrada `linux`: `SHIP_HOME={install}` en `linux.manifest.start.env`, «API gráfica» escondida y una `note` que dice que la ROM se deja en la carpeta del juego, o que hace falta `zenity` o `kdialog`.
- Falta, prioridad baja: traer las partidas de `~/.local/share/soh` de quien ya jugaba con el AppImage.
- Sin probar en un Linux de verdad: no se ha abierto el juego.

## Fuentes

- **Releases:**
  - https://github.com/HarbourMasters/Shipwright/releases/tag/9.3.2;
  - lista: `gh api repos/HarbourMasters/Shipwright/releases`;
  - inspección: `node scripts/inspect-repo.mjs HarbourMasters/Shipwright`, que lee el zip por rangos.
- **Código del juego** (https://github.com/HarbourMasters/Shipwright/tree/9.3.2, y `9.3.1` para comparar):
  - `soh/soh/OTRGlobals.cpp`, `SaveManager.cpp` y `SaveManager.h`, `util.h`;
  - `soh/soh/Extractor/Extract.cpp`;
  - `soh/soh/Enhancements/mod_menu.cpp`, `audio/OotrsArchive.cpp`, `gameplaystats.cpp`, `Presets/Presets.cpp`, `randomizer/3drando/spoiler_log.cpp`;
  - `soh/soh/SohGui/SohMenuSettings.cpp` y `soh/soh/config/ConfigUpdaters.cpp`;
  - `soh/src/boot/build.c.in`, `CMakeLists.txt` y `.github/workflows/generate-builds.yml`;
  - `docs/supportedHashes.json`, `docs/MODDING.md`, `docs/CUSTOM_MUSIC.md`, `ASSETS-LICENSE.md` y el `readme.txt` del zip.
- **libultraship** (https://github.com/kenix3/libultraship/tree/da6daf1a50a5e46d6641408d52227e31e85e46df):
  - `src/ship/Context.cpp`, `src/ship/config/Config.cpp`, `src/ship/window/Window.cpp`;
  - `src/fast/Fast3dWindow.cpp`, `include/fast/Fast3dWindow.h`;
  - `src/fast/backends/gfx_direct3d11.cpp`, `gfx_dxgi.cpp` y `gfx_sdl2.cpp`;
  - `CMakeLists.txt`.
- **Port de Android** (https://github.com/linkzenic/Shipwright-Ports/tree/v9.3.2-ports.1): `soh/soh/SaveManager.cpp`, `soh/src/boot/build.c.in` y `CMakeLists.txt`. Más su release y `catalog/inspecciones/android/soh.md`.
- **Guía:** https://www.shipofharkinian.com/setup-guide/windows, consultada el 2026-12-10.
- **GameBanana:** `https://gamebanana.com/apiv11/Util/Search/Results?_sModelName=Game&_sSearchString=harkinian` y `…/apiv11/Mod/Index?_aFilters[Generic_Game]=16121`, consultadas el 2026-12-10.
- **Issues:** https://github.com/HarbourMasters/Shipwright/issues (#7371, #7394, #7407, #7495, #7499, #7569, #7579 y #7587, consultadas el 2026-12-10).
- **Catálogo público:** https://recomplauncher.com/pc-catalog-web.json (id `shipwright`).
- **Launcher** (`src/main/`):
  - `launcher.ts` (`cwd`), `installer.ts` y `archive.ts` (actualizar);
  - `releases.ts` (`latestRelease`), `assetpick.ts` (`pickAssetDetail`) y `util.ts` (`compareReleases`);
  - `config.ts` (`jsonSet`), `saves.ts` y `paths.ts` (`defaultLibraryDir`);
  - `src/shared/savesync.ts` (`SnapshotMeta`, `excludeRe`).
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs HarbourMasters/Shipwright --linux` (lista de releases; con aviso de antivirus no lee los ficheros);
  - código en la etiqueta `9.3.2`: `README.md`, `soh/soh/OTRGlobals.cpp` y `OTRGlobals.h`, `soh/soh/Extractor/Extract.cpp`, `soh/soh/SaveManager.cpp`, `CMakeLists.txt`, `CMake/Packaging.cmake` y `Packaging-2.cmake`, `soh/CMakeLists.txt`, `scripts/linux/appimage/soh.desktop` y `.github/workflows/generate-builds.yml`;
  - PR #7252 (commit `b939163c`): el AppImage sin zip y la carpeta `~/.local/share/soh`;
  - libultraship `da6daf1a`: `src/ship/Context.cpp`, `src/ship/window/Window.cpp`, `src/fast/Fast3dWindow.cpp` e `include/fast/Fast3dWindow.h`;
  - issues abiertos #6301, #7569, #5404, #7355 y #6289;
  - launcher: `src/main/installer.ts`, `launcher.ts`, `manifest.ts` (`findExecutables`), `saves.ts` (`saveTargets`), `config.ts`, `manifestmerge.ts`, `platform.ts` y `platformcore.ts`.
