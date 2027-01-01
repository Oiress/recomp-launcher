# Pokémon Black y White (Negro y Blanco) · eidos

> **Aviso de antivirus (2026-12-10).** En VirusTotal, 3 de 69 antivirus marcan `eidos-setup-windows.exe` de la v0.2.9, el instalador del launcher de escritorio del propio proyecto: Arctic Wolf («Unsafe»), SecureAge («Malicious») y Sophos («Generic ML PUA (PUA)»). Este launcher no usa ese fichero: instala `eidos-standalone-0.2.9-windows.zip`, que sale limpio (0 de 67). Ningún issue habla de virus ni de antivirus. El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: Project-Holon/eidos · Licencia: MIT · Inspeccionado: 2026-12-10
- Última release: v0.2.9 «eidos 0.2.9» (2026-12-06) · Fichero de Windows: `eidos-standalone-0.2.9-windows.zip` (15,4 MB, 16 133 843 bytes, sha256 `b442c5d5b53fa89cd1892503b15a9b35ac60ed23ae98b40e99afffe8252ef88c`; 8 ficheros, 49,7 MB descomprimido, sin carpeta raíz) · `asset`: `^eidos-(standalone-)?\d.*-windows\.zip$`
- Manifiesto (`recomplauncher.json`): sí, en la raíz del zip y en la del repositorio, los dos iguales (4033 bytes). Lo trae desde la v0.2.8 ([R] `CHANGELOG.md` L24, issue #49).
- **Releases.** Hay 21, todas con zip de Windows. Solo una es preliminar (v0.2.0-pre.1), con los mismos ficheros que la v0.2.0. Los nombres han cambiado dos veces:
  - v0.1.0 a v0.1.5: `eidos-<versión>-windows.zip` y una copia sin versión, `eidos-windows.zip`. Su launcher: `eidos-launcher-<versión>-windows-setup.exe` y `eidos-launcher-windows-setup.exe`.
  - v0.1.6 a v0.2.6: `eidos-<versión>-windows.zip` y `eidos-launcher-windows-setup.exe`.
  - Desde v0.2.7: `eidos-standalone-<versión>-windows.zip` y `eidos-setup-windows.exe` (el launcher). Además vienen `eidos-android.apk`, `eidos-ios.ipa`, Linux, macOS, Switch, Vita, `latest.json` (las actualizaciones de su launcher) y `SHA256SUMS`, sin firma.
  - La expresión elige el zip bueno en las 21. La heurística del launcher sola, también, y nunca elige un `setup.exe` mientras haya un zip ([L] `src/main/assetpick.ts` L39–41 y L86–101; probado con `pickAssetDetail` sobre los ficheros de cada release).
  - El proyecto cuida que ningún fichero de su launcher encaje con `eidos-*-windows.zip`, porque su launcher busca los zips así ([R] `docs/launcher.md` L98–106).
  - **No hace falta `releaseTag`.** Las 21 etiquetas son `v<versión>`, todas del mismo programa, y no hay nocturnas, ni etiquetas que se muevan, ni releases de otra serie (los mods se publican en katalogos, y el APK va en la misma release).
    - Cada release sale de una etiqueta `v*` y lleva todas las plataformas: se crea con todo lo de `dist/` ([R] `.github/workflows/release.yml` L1–28 y L1076).
    - Las de prueba se etiquetan `v<versión>-pre.<n>` y salen como preliminares. El launcher ya las salta, porque la entrada no lleva `prerelease`, salvo que el jugador active las preliminares en Ajustes ([L] `src/main/releases.ts` L85–90). Hoy solo hay una, v0.2.0-pre.1.
    - Si algún día publicaran otra serie en este repositorio, bastaría con `"releaseTag": "^v\\d+\\.\\d+\\.\\d+$"`.
- `main` lleva 14 commits más que v0.2.9 (del 6 al 8 de diciembre). Arreglan, entre otros, #73, #74, #75 y #76 y un caso de Bad Egg. El changelog dice que la próxima versión será la 0.3.0.
- **Fuentes abreviadas:**
  - **[R]** eidos en `v0.2.9` (`5a0ea3f`);
  - **[M]** eidos en `main` (`279f671`, 2026-12-08);
  - **[Z]** el zip `eidos-standalone-0.2.9-windows.zip`, leído como datos: la lista de ficheros, `README.txt`, `recomplauncher.json` y la cabecera PE de `eidos.exe` y `SDL3.dll`, sin extraer ni ejecutar nada;
  - **[K]** Project-Holon/katalogos en `main` (`3d4553b`), el índice de mods;
  - **[RL]** el catálogo público de recomplauncher.com (copia del 2026-12-10);
  - **[L]** este launcher en `e09b69e`, más el cambio de `releaseTag` del 2026-12-10, aún sin commit, en `assetpick.ts`, `releases.ts` y `types.ts`. Las líneas de esos tres ficheros son las de ese cambio.

  «L…» son líneas.
- El id `eidos` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio. Allí la entrada lleva `games` con `black` y `white` ([RL]).
- **Imágenes (`art`).** Las cuatro de recomplauncher.com (carátula, fondo, logo e icono) son de Pokémon Black 2 y White 2, otro juego: Kyurem Negro y «Black Version 2» (miradas el 2026-12-10). La entrada solo lleva el icono del propio proyecto, `assets/icon-256.png`, fijado a su commit `46abe5c`. Su banner (`docs/banner.png`, 1500×500) se probó como fondo de la portada y no vale: el «EIDOS» gigante queda debajo de la estantería. Sin carátula, la biblioteca enseñaba el nombre sobre el color de la DS.
  - **Carátula, desde el 2026-12-10:** la del propio proyecto en recomplauncher.com (`project_cover`, `pc-eidos-cover-ecc9b756.jpg`, 600×900), con Reshiram y Zekrom, que sí son de Black y White. De ese mismo juego de imágenes no se usan el fondo (684×228, con la marca de agua de Game Freak) ni el logo (el japonés). Sin fondo, la portada usa la carátula difuminada.

## Qué pone el jugador

- **ROM.** La de Pokémon Negro o la de Pokémon Blanco de Nintendo DS, el `.nds` ([Z] `recomplauncher.json`, `inputs`). Basta una: cada juego tiene sus propios datos y su propio perfil ([R] `docs/installer.md` L266–283).
- **Idiomas.** Valen la inglesa (código `IRBO` o `IRAO`, «USA/Europe»), la francesa, la alemana, la italiana y la española. La japonesa y la coreana, todavía no ([R] `README.md` L50; `install/ndsrom.c` L438–452 y L488–494).
- **Volcados buenos conocidos.** Todos miden 268 435 456 bytes, 256 MiB ([R] `install/ndsrom.c` L253–271; `install/install.h` L130–131):

  | Código | Juego e idioma | SHA-1 |
  |---|---|---|
  | `IRBO` | Negro, inglés | `26ad0b9967aa279c4a266ee69f52b9b2332399a5` |
  | `IRAO` | Blanco, inglés | `bc696a0dfb448c7b3a8a206f0f8214411a039208` |
  | `IRBF` | Negro, francés | `a559da54839663d8f8f3f03382e5665a61873d22` |
  | `IRAF` | Blanco, francés | `28f075915dd445cbfd902f1e1a94d5048b03a095` |
  | `IRBD` | Negro, alemán | `f5688bd617be7e67a150732f42cfae6ae104b2cb` |
  | `IRAD` | Blanco, alemán | `fb752b211351f8480e3e1949e11a1d7741f05f5a` |
  | `IRBI` | Negro, italiano | `699f8c6a8390b5e30236b6c386bc3c4bd7bdc44e` |
  | `IRAI` | Blanco, italiano | `2e33164d26236dd499f75d1de3123d85e822d502` |
  | `IRBS` | Negro, español | `68b55b82f5a033f9e9666c232f429e31ed658e54` |
  | `IRAS` | Blanco, español | `4cc963ca925409ff0f12f3c417d1cbe1094bf934` |

- **Recortados.** Valen si solo les falta el relleno `0xFF` del final ([R] `docs/installer.md` L91–93).
- **Modificados** (un hack, una traducción u otra revisión) de un idioma admitido: arrancan desde la 0.2.8, con un aviso de que «some parts may not work» ([R] `CHANGELOG.md` L26; `install/ndsrom.c` L509–515).
- **Formato.** El `.nds` suelto. Un `.zip`, `.7z`, `.rar` o `.gz` se rechaza: hay que descomprimirlo antes ([R] `install/ndsrom.c` L178–183; `docs/installer.md` L77–79). El launcher no acepta otra extensión ([Z] `formats`; [L] `src/main/launcher.ts` L386–387).
- **Nada más.** Ni BIOS ni firmware de la DS: el juego carga lo que necesita de la ROM ([R] `README.md` L3). El `firmware.bin` de la carpeta de partidas lo escribe el propio eidos ([R] `docs/installer.md` L338–345).
- **Mejor no mover la ROM.** eidos apunta su ruta en `config.txt` (`rom=`) y la vuelve a usar si tiene que rehacer los datos ([R] `docs/installer.md` L254–265; `engine/platform/wizard.c` L1027–1032). El launcher también la usa al volver a preparar tras una actualización ([L] `src/main/launcher.ts` L703–716).

## Preparación

- **Qué ejecuta.** `eidos.exe --no-window --rom=<ROM de Negro> --rom=<ROM de Blanco>` ([Z] `prepare`). El launcher quita el argumento de la ROM que no se ha elegido ([L] `src/main/launcher.ts` L406–410).
- **Solo saca una ROM.** `--rom` guarda una sola ruta, así que con dos gana la última, la de Blanco ([R] `install/setup.c` L696–709). La de Negro se ignora sin avisar. El juego la pide después, al cambiar de juego ([R] `docs/distribution.md` L165–172).
- **Qué hace.** Comprueba la ROM (su SHA-1 contra la tabla) y escribe sus datos ([R] `install/setup.c` L1182–1197).
- **Qué imprime.**
  - Por la salida estándar, con `RECOMPLAUNCHER` puesta ([R] `install/setup.c` L982–1023 y L1187–1196; `docs/installer.md` L287–292):
    - `eidos: making the game data from <ROM>`;
    - `progress <0 a 0,5> Checking your ROM` y `progress <0,5 a 1> Writing the game data`, un punto por cada 1 %;
    - `eidos: the game data is in <carpeta>`;
    - y siempre al final `progress 1.00 The game data is ready`. Si los datos ya estaban, no escribe nada y la barra salta de la mitad al final.
  - Por la de errores: una barra con `\r` y los fallos, como `eidos: <motivo>`, en inglés.
- **Mensajes de una ROM que no vale** ([R] `install/ndsrom.c` L160–199 y L476–515; `install/setup.c` L865–933):

  | Caso | Qué dice (empieza así) |
  |---|---|
  | Comprimida | `<ruta> is <tipo de archivo>, not a cartridge image: unpack it and choose the .nds file inside` |
  | No es de DS | `This file is not a Nintendo DS cartridge image (its header checksum does not match)` |
  | Otro juego de DS | `This is a DS game, but not Pokemon Black or White: its title is …` |
  | Japonesa o coreana | `This is the Japanese release of Pokemon Black (game code IRBJ). eidos plays the English, French, German, Italian and Spanish releases for now.` |
  | Cabecera dañada | `This looks like Pokemon Black, but its header is damaged` |
  | Recortada de más | `This dump of Pokemon Black is shorter than the cartridge` |
  | Sin sitio | `There is not enough free space for the game data in <carpeta>: <n> MB are needed and <n> MB are free.` |

- **Qué escribe.**
  - Los datos, en `%LOCALAPPDATA%\eidos\extract` si es Negro en inglés, y en `extract-<código>` si es otra (`extract-IRAO` es Blanco en inglés). Dentro deja `eidos_manifest.json` ([R] `docs/installer.md` L67 y L229–274; `install/location.c` L77–93).
  - `%LOCALAPPDATA%\eidos\config.txt`, con `data_root=`, `rom=` y, con los dos juegos, `played=`, `game.black=`, `game.white=` y `rom.<código>=` ([R] `docs/installer.md` L254–265).
  - Antes de mirar la ROM, prepara la carpeta del perfil de ese juego en `%APPDATA%\eidos\profiles` ([R] `demo/eidos_boot.c` L4053–4092, L3975–4035 y L4996). Se deduce del código; no se ha visto en un PC.
  - Como en cada arranque, copia `handler_params.json` y `features.json` de la carpeta del juego a `%APPDATA%\eidos`, si han cambiado. Son las tablas que lee kenon, el editor de mods ([R] `demo/eidos_boot.c` L3934–3966 y L5000–5001).
  - Con `portable.txt` junto a `eidos.exe`, todo eso va a la carpeta del juego ([R] `install/setup.c` L119–126; `docs/installer.md` L247–252).
- **No descarga nada ni pasa el testigo.** Acaba con estado 0 ([R] `demo/eidos_boot.c` L5195–5198). Si falla, con 1 ([R] `engine/platform/wizard.c` L998–1016).
- **Tiempo y disco.**
  - Unos 3 s para comprobar y 3 s para escribir en el equipo del autor ([R] `docs/installer.md` L40–43).
  - Los datos ocupan unos 210 MB, el 80 % de la ROM. Pide libre el tamaño de la ROM más 16 MB ([R] `docs/installer.md` L221–223; `install/location.c` L83–84).
- **Sin ninguna ROM elegida** queda `eidos.exe --no-window`:
  - sin datos de antes, acaba con 1 y `eidos: no playable game data (looked in …)` ([R] `install/setup.c` L1255–1261);
  - con datos de antes, ejecuta el juego 600 fotogramas sin ventana y acaba ([R] `demo/eidos_boot.c` L125, L5153–5161 y L5221–5222).
- **Sin `done`.** El manifiesto no dice qué deja hecho la preparación, así que el launcher pide preparar otra vez tras cada actualización. Lo hace solo, con la ROM de la otra vez ([L] `src/main/manifest.ts` L170–181; `src/main/launcher.ts` L703–716). Si los datos ya están al día, no escribe nada.
- **Sin preparar**, eidos pide la ROM él mismo en su ventana la primera vez ([R] `demo/eidos_boot.c` L5177–5193; `engine/platform/wizard.c` L1012–1033). Pero el launcher no deja jugar sin preparar ([L] `src/main/launcher.ts` L211).
- **Actualizaciones.** eidos no las busca: la comprobación al arrancar está «still to build» ([R] `docs/distribution.md` L85–88).

## Partidas

- **Dónde.** En `%APPDATA%\eidos\profiles\Black\` y `%APPDATA%\eidos\profiles\White\` ([M] `README.md` L144–147; [R] `demo/eidos_boot.c` L4017–4022; `install/profiles.h` L6–15). En cada perfil:

  | Ruta | Qué es |
  |---|---|
  | `saves\pokeblack.sav` | La partida del hueco 1: los 512 KiB de la memoria flash del cartucho, tal cual. En Blanco se llama igual ([R] `install/profiles.h` L24; `docs/installer.md` L343) |
  | `saves\slots\save<n>.sav` | Los huecos 2 en adelante. No hay límite ([R] `sdk/save_slots.h` L7–11; `README.md` L62) |
  | `saves\games\game<k>.sav`, `saves\games\games.ini` | Las partidas del multijugador ([R] `sdk/save_slots.h` L10; `sdk/save_tidy.h` L9–10) |
  | `saves\slot.txt` | El hueco en uso |
  | `saves\firmware.bin`, `saves\firmware.ini` | El firmware de la consola (usuario y Wi-Fi), 256 KiB ([R] `docs/installer.md` L338–345) |
  | `saves\mods\<mod>\<partida>.bin` | Lo que guarda cada mod en cada partida ([R] `docs/distribution.md` L151–154) |
  | `saves\modfiles\<mod>\` | Ficheros de cada mod, comunes a sus partidas, hasta 16 MiB ([R] `docs/mod-services.md` L976–983) |
  | `saves\mods.ini` | Los mods del jugador: cuáles están encendidos y en qué orden ([R] `sdk/mod_menu.h` L47–53) |
  | `saves\unreadable\`, `saves\tidy.txt` | Lo que aparta el ordenado de partidas ([R] `docs/distribution.md` L135–142) |
  | `settings.ini` | Los ajustes (ver «Ajustes») |
  | `mods\`, `mods-disabled\` | Los mods instalados y los apagados ([R] `demo/eidos_boot.c` L4019–4020; `sdk/mod_catalog.c` L35) |
  | `katalogos-cache\`, `.katalogos-download\` | Las descargas del gestor de mods ([R] `sdk/mod_catalog.c` L39–40, L763–764 y L979–983) |

- **No se mezclan.** La ventana SAVES rechaza una partida de Blanco en Negro, y al revés ([R] `docs/distribution.md` L146–150).
- **Partidas de antes de la 0.2.7.** Estaban en `%APPDATA%\eidos\saves`. Se copian una vez al perfil de su juego y queda `copied-to-profiles.txt` ([R] `docs/distribution.md` L126–134; `CHANGELOG.md` L199).
- **Modo portátil.** Con `portable.txt` junto a `eidos.exe`, las partidas van a `<carpeta del juego>\saves` y los perfiles a `<carpeta del juego>\profiles` ([R] `sdk/plat_save.c` L49–77; `demo/eidos_boot.c` L3900–3929; `docs/installer.md` L319).
- **Compatibles con emuladores.** `pokeblack.sav` es la imagen de 512 KiB que usan los emuladores; un `.dsv` de DeSmuME también se lee ([R] `docs/installer.md` L343).
  - La ventana SAVES del menú de inicio importa y exporta `.sav`. Si la partida tiene datos de mods, exporta un `.zip` ([R] `docs/distribution.md` L143–164).
  - Importar añade siempre un hueco nuevo, sin pisar nada ([R] `README.md` L62).
  - La ventana solo está en la interfaz de una pantalla.
- **En el manifiesto:** `saves: ["{appdata}/eidos/profiles"]` ([Z]). Es la carpeta entera, así que también lleva:
  - los mods instalados, que pueden ser paquetes de hasta 4 GiB ([R] `sdk/mod_bw.h` L23–24);
  - y la sesión de RetroAchievements (`login.txt`, ver «Logros»).

  Por eso la entrada propone `saves_exclude` (ver «Qué debe hacer el launcher»). Probados con `excludeRe` ([L] `src/shared/savesync.ts` L73–81):
  - `*/mods` deja fuera `Black/mods/…`, pero no `Black/saves/mods/…`, que son los datos de los mods en cada partida;
  - `*/saves/modfiles/*/login.txt` deja fuera la sesión, pero no el resto de ficheros del mod.
- **Los datos sacados de la ROM** (`%LOCALAPPDATA%\eidos\extract*`) no son partidas: no van en las copias.

## Ajustes

- **Fichero.** `settings.ini`, uno en cada perfil: `profiles\Black\settings.ini` y `profiles\White\settings.ini` ([R] `demo/eidos_boot.c` L4021–4033).
  - Son un único juego de ajustes: cada vez que eidos guarda, escribe los dos ([R] `docs/distribution.md` L117–125).
  - Un perfil sin `settings.ini` empieza con el del otro juego ([R] `install/profiles.h` L83–84).
- **Formato.** INI: `[Sección]` y `clave = valor`, con el nombre de la opción en minúsculas o un número ([R] `engine/platform/settings.c` L2417–2423).
  - Hay también `[keys]` y `[pad]` (los controles), `[network]` (el relay, sus puertos y el nombre del jugador), `[input]` y `[avatar]` (L6–7 y L2427–2469).
  - Una clave que no conoce la ignora, con un aviso (L2270–2391).
- **Claves** ([R] `engine/platform/settings.c` L45–118). Las de tamaño y posición de la ventana no salen en el menú.

  | Sección | Clave | Valores | Por defecto |
  |---|---|---|---|
  | `Display` | `mode` | `windowed`, `fullscreen`, `borderless` | `windowed` |
  | `Display` | `pixel_scale` | `0` (auto) a `10` | `0` |
  | `Display` | `resolution_3d` | `0` (auto) a `6` | `0` |
  | `Display` | `outlines` | `off`, `thin` | `off` |
  | `Display` | `gpu_2d` | `off`, `on` | `on` |
  | `Display` | `renderer` | `opengl`, `native` (Direct3D 12 con SDL3 GPU; vale al volver a abrir) | `opengl` |
  | `Display` | `vsync` | `off`, `on` | `on` |
  | `Display` | `width`, `height`, `maximized` | tamaño de la ventana (ocultas) | `0`, `0`, `off` |
  | `Layout` | `arrangement` | `vertical`, `horizontal`, `one` (una pantalla) | `vertical` |
  | `Layout` | `swap_screens` | `off`, `on` | `off` |
  | `Layout` | `gap` | `0` a `128` (px) | `0` |
  | `Layout` | `ui_theme` | `kosmos`, `plasma`, `harmonia` | `kosmos` |
  | `Sound` | `volume` | `0` a `100`, de 5 en 5 | `50` |
  | `Extras` | `instant_text` | `off`, `on` | `off` |
  | `Extras` | `battle_backdrop` | `real map`, `original` | `real map` |
  | `Extras` | `battle_platforms` | `off`, `on` | `off` |
  | `Extras` | `move_colours`, `effect_colours` | `off`, `on` | `on` |
  | `Extras` | `transitions` | `original`, `fast`, `seamless` | `original` |
  | `Extras` | `weather_haze` | `off`, `on` | `off` |
  | `Controls` | `button_icons` | `auto`, `xbox360`, `xboxone`, `ps3`, `ps4`, `ps5`, `switch`, `gamecube`, `steamdeck` | `auto` |
  | `Controls` | `fast_forward_mode` | `hold`, `toggle` | `hold` |
  | `Controls` | `fast_forward_speed` | `2x`, `4x`, `max` | `2x` |

  - La velocidad del texto, la escena de combate, el estilo de combate y el sonido son opciones del propio juego: van en la partida, no en el INI (L119–129 y L565–569).
  - `renderer` y su vuelta a OpenGL: [R] `docs/graphics-backends.md` L63–67.
- **Por la línea de órdenes** ([R] `engine/platform/settings.c` L2680–2736):
  - `--windowed`, `--fullscreen`, `--borderless`;
  - `--layout vertical|horizontal|one`;
  - `--two-screens`: solo cambia algo si lo guardado es `one`, y entonces pone `vertical`;
  - `--swap-screens`;
  - `--resolution N` (0 a 6), `--pixel-scale N` (0 a 10), `--gap N` y `--volume N`. Valen `auto` y `3x` (L2060–2108).

  Lo que llega así no se guarda (L2591–2609). Si el jugador lo cambia en el menú, pasa a ser su elección y sí se guarda (L572).
- **Lo que trae el manifiesto** ([Z] `settings`): `window` y `layout`, los dos con `in: "args"`, en inglés.
  - El launcher manda por defecto la primera opción ([L] `src/main/config.ts` L291–300).
  - En `layout` la primera es «Remaster (one screen)», o sea `--layout one` en cada arranque. Así, la disposición que se guarde dentro del juego no se usa hasta que se elige «Game's option».
  - Es lo mismo que hace el launcher de eidos: su botón principal es Remaster ([R] `docs/launcher.md` L75–83).
- **Por qué no se propone `config`.** Hay dos `settings.ini`, y eidos los reescribe los dos cada vez que guarda. El launcher solo escribe en un fichero por cada `config`. Un cambio hecho en el de Negro no lo vería Blanco, y el siguiente guardado desde Blanco lo borraría. Lo que se puede pasar por argumentos va por argumentos, que no tocan los ficheros.
- **Atajos** ([M] `README.md` L149–159): Tab (×2), Tab + F (×4), Mayús izquierda + Tab (sin límite), Alt+Intro (pantalla completa) y F12 (captura). Los controles se cambian dentro del juego.

## Mods

- **Formato.** Un mod es una carpeta con la misma estructura que los datos del juego, con un `eidos_mod.txt` (`clave = valor`: `name`, `order` y, si lleva reglas o código, `api`, `port`, `code`, `state`, `override`, `rule` y `settings`) ([R] `docs/mods.md` L49–75; `docs/modding.md` L9–24).
  - También puede ser un paquete `.bw`: un zip con el comentario `eidos-mod bw 1` y `eidos_mod.txt` como primer fichero ([R] `sdk/mod_bw.h` L1–30).
  - Puede cambiar ficheros enteros o miembros de un NARC, escribir reglas en un lenguaje sencillo o traer código, que se ejecuta dentro del juego ([R] `docs/modding.md` L14–24).
- **Carpeta.** `profiles\<Juego>\mods\`: cada juego tiene la suya ([R] `demo/eidos_boot.c` L4019–4020). Los apagados van a `mods-disabled\`. La lista del jugador está en `saves\mods.ini`.
  - Un mod nuevo que aparece en la carpeta entra encendido ([R] `docs/mod-services.md` L741–744).
- **Cargador.** Va dentro de eidos.
  - Con `--standalone` (lo pasa el manifiesto) o sin el launcher del proyecto, el menú de inicio trae el gestor de mods: el botón MODS, arriba a la izquierda ([R] `demo/eidos_boot.c` L4981–4984; `docs/distribution.md` L25).
  - Ese gestor instala, actualiza y quita los mods del índice oficial que valen para el juego cargado (Negro o Blanco).
  - Descarga por https y comprueba el tamaño y el SHA-256 ([R] `docs/distribution.md` L184–213).
  - Solo está en la interfaz de una pantalla (L162–164).
- **Índice: katalogos** ([K] `README.md` e `index.json`; MIT).
  - Oficiales:
    - Nuzlocke 1.1.2;
    - Soul Link 1.1.1, un Nuzlocke para varios jugadores;
    - Exp. Share 1.0.1;
    - Smart Trainers 0.3.1;
    - RetroAchievements 0.1.2;
    - arkhipelagos, un randomizer que también se conecta a Archipelago (en su propio repositorio).
  - No oficiales: las conversiones de Blaze Black y Volt White de Drayano, en «Full» y «Clean», de OukilIl.
  - El índice comprueba el formato de cada mod, no su contenido. Un mod con código (`has_code`) se ejecuta dentro del juego: el propio índice pide instalarlo solo si te fías del autor ([K] `README.md`, «What a listing means»).
- **El launcher no instala mods de eidos.** Lo hace el jugador desde el gestor del juego, siempre a mano. El launcher no debe dejar mods en esa carpeta por su cuenta: entrarían encendidos (ver «Límites que no se cruzan» en `CLAUDE.md`).

## Logros

- **eidos no tiene logros propios.**
- **Los pone el launcher: 16**, en español, con la lista `unova` del catálogo: historia 4 y Pokédex 12. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de las partidas de todos los huecos de cada perfil, `profiles\*\saves\pokeblack.sav` y `profiles\*\saves\slots\save*.sav`, que solo se leen (`src/main/savereaders/pokemon.ts`, `unova`): las medallas, la Pokédex, los dragones y si se ha terminado la historia. Cuentan las de Blanco y las de Negro.
  - Antes comprueba las sumas de control de la propia partida. También entiende las de Blanco 2 y Negro 2.
  - El formato, de [PKHeX](https://github.com/kwsch/PKHeX) (`SaveBlockAccessor5BW.cs`, `Zukan5.cs` y `Misc5.cs`): los datos, no su código.
- **Comprobado con partidas de verdad** de Pokémon Negro, una de ellas con 648 especies, y con partidas hechas a mano (`tests/logros-partidas.mjs`).
- **RetroAchievements**, con el mod oficial `retroachievements` 0.1.2, que pide eidos 0.2.7 ([K] `mods/retroachievements/README.md` y `mod/eidos_mod.txt`).
  - Se inicia sesión en su pestaña de Ajustes, dentro del juego.
  - La contraseña no se guarda. Guarda una sesión en `login.txt`, en la carpeta del mod de tu perfil: `saves\modfiles\retroachievements\login.txt` según [R] `docs/mod-services.md` L976 (sin comprobar en un PC).
  - El modo hardcore se apaga si hay otro mod que cambia el juego.
  - **El launcher no puede leerlos.** Quedan en la cuenta de RetroAchievements, y el juego no escribe ningún fichero de logros. No es la biblioteca «Recomp Achievements», y no tienen que ver con los del launcher.
  - La sesión es una credencial, así que la entrada la deja fuera de las copias de partidas (`saves_exclude`).

## Extras

- **Multijugador en línea (experimental).** Hasta 16 jugadores en el mismo mundo, intercambios y combates del Union Room y Regalo Misterioso. Todo pasa por un relay ([R] `README.md` L54 y L63).
  - La dirección del relay se pone al compilar, desde una variable del repositorio ([R] `.github/workflows/release.yml` L53 y L219).
  - Las invitaciones son `eidos://join/<código>` o `--join <código>` ([R] `docs/distribution.md` L73–75). Sin su launcher, eidos aún no registra esos enlaces (L89).
- **Una pantalla o dos.** Remaster pone el juego en una pantalla panorámica, con menús rehechos y los combates sobre el propio mapa. Clásico deja las dos pantallas de la DS ([R] `README.md` L56–57). Hay tres estilos de interfaz: Kosmos, Plasma y Harmonia ([R] `CHANGELOG.md` L346).
- **Los dos juegos en una instalación.** El botón VERSION del menú de inicio cambia al otro juego sin cerrar. Si faltan sus datos, pide su ROM ([R] `docs/distribution.md` L165–172). Desde fuera: `--game black|white` (L178–182).
- **Herramientas.** `--import-old-saves` y `--tidy-saves <carpeta>` hacen su trabajo y salen ([R] `docs/distribution.md` L126–142). `--console` abre una consola con los mensajes ([R] `host/main.c` L121–137).
- **Cierres.** Un fallo escribe el motivo en la salida de errores y sale con el código 3 ([R] `host/main.c` L284–333). En Windows, esa salida no se ve: no hay consola.
- **Android.** La release trae `eidos-android.apk` (16,4 MB): candidato para `catalog/android.json`.
  - No se ha inspeccionado.
  - Según el catálogo público: paquete `org.projectholon.eidos`, versionCode 209, SDK mínimo 26, solo `arm64-v8a` ([RL]).
  - Su README dice que en Android los perfiles van a `Documents/eidos`, en el almacenamiento compartido, si se da acceso a todos los archivos ([R] `README.md` L36). Así que la partida podría compartirse con el PC.

## Requisitos

- **Windows de 64 bits.** `eidos.exe` es un programa x64 de ventana, sin consola ([Z] cabecera PE). Se compila con MinGW-w64 (xPack GCC 14.2.0-1) ([R] `.github/workflows/release.yml` L105–236).
- **Procesador.** No pide AVX: se compila con `-O2` sin `-march` ([R] `tools/build64.py` L34 y L147). El proyecto no da un mínimo.
- **Gráfica.** OpenGL 3.3 por defecto ([R] `docs/graphics-backends.md` L12–16 y L63–67).
  - Sin OpenGL 3.3, dibuja con el renderizador de SDL, por software y más lento.
  - El renderizador «Native» usa Direct3D 12 en Windows.
- **Windows 10 1803 o posterior** para que vaya fino: desde la 0.2.9 usa su temporizador de alta resolución (notas de v0.2.9). En `main`, un sistema sin él se queda con un tic de 1 ms (`adaa808`, #71).
- **Disco.** 49,7 MB del programa y unos 210 MB de datos ([R] `docs/installer.md` L221–223).
- **Memoria.** El proyecto no la dice.
- **Red.** Solo para el multijugador, el gestor de mods y RetroAchievements.
- **Steam Deck**, con su README ([R] `README.md` L28). El catálogo público lo da por bueno en Steam Deck ([RL] `handheld`).

## Enlaces

- Discord de Project Holon: https://discord.gg/5s46T9XbZm ([M] `README.md` L7 y L163). En v0.2.9 era `https://discord.gg/Fpyemx4qp`: se cambió el 2026-12-08.
- Índice de mods (katalogos): https://github.com/Project-Holon/katalogos
- Guía de mods: https://github.com/Project-Holon/eidos/blob/main/docs/modding.md
- La decompilación en la que se basa, aletheia: https://github.com/Project-Holon/aletheia ([R] `README.md` L3)
- No tiene web, ni wiki, ni Discussions.

## Issues abiertos que afectan a jugar (19 abiertos, más 4 pull requests)

- **#84** (2026-12-08): en la Ruta 4, en Blanco, los Pokémon que se debilitan durante la tormenta de arena se convierten en Bad Egg y se pierden. Otro jugador dice que le pasa lo mismo (2026-12-10).
  - En `main` hay un arreglo que habla de lo mismo (`19ba700`: un Pokémon que se debilita atrapado ya no se convierte en Bad Egg ni cierra el juego de 64 bits). Aún no hay release con él.
- **#76** (2026-12-07): cierre con el código 3 al empezar un combate de gimnasio, en la v0.2.9. Se abrió desde RecompLauncher 0.95.0-beta.1, el de recomplauncher.com.
  - Arreglado en `main` (`e997721`), sin release.
- **#81** (2026-12-08): dormir a un Pokémon no le impide atacar.
- **#75** (2026-12-06): en los combates rotatorios, con el mando no se llega a los botones de rotar (con el ratón sí). Arreglado en `main` (`c7c7dde`).
- **#55** (2026-11-25): pulsaciones dobles en los menús con el mando, también en Steam Deck. Quien lo abrió dice que sigue pasando tras actualizar.
- **#78** (2026-12-07): los menús de la caja del PC son liosos y en parte no van. El autor dice que los va a rehacer.
- **#77** (2026-12-07): al cambiar Pokémon con un NPC, o al darle un masaje, la elección sale a dos pantallas aunque se juegue con una.
- **#74**: el «sí / no» del mote no resalta la opción buena. Arreglado en `main` (`82de1cc`).
- **#33** (2026-11-10): cierre tras usar dos Pociones, y otros fallos en el mismo hilo. Los comentarios del 12 de noviembre dan las gracias por los arreglos, pero sigue abierto.
- **#48**: mantener A o B al abrir un menú acelera el juego hasta que carga.
- Fallos de imagen menores: #73, #80 y #83.
- Peticiones, no fallos: #47 (más de 60 fps) y #40 (la pantalla de abajo en una segunda pantalla).
- De otras plataformas: #56 (Android), #67 y #68 (Switch), #79 y #82 (PS4), #85 (Vita).

## Antivirus

- **VirusTotal**, consultado el 2026-12-10, por el SHA-256 y sin subir nada:
  - `eidos-setup-windows.exe` de la v0.2.9 (sha256 `e5925d15ba946278f6487b3f53654049312ef0020a7d19946a40dc87679e9d59`, según su `SHA256SUMS`): 3 de 69 antivirus lo marcan. Arctic Wolf dice «Unsafe», SecureAge «Malicious» y Sophos «Generic ML PUA (PUA)». El último análisis tenía tres días. https://www.virustotal.com/gui/file/e5925d15ba946278f6487b3f53654049312ef0020a7d19946a40dc87679e9d59
  - `eidos-standalone-0.2.9-windows.zip`, el que instala este launcher: 0 de 67. https://www.virustotal.com/gui/file/b442c5d5b53fa89cd1892503b15a9b35ac60ed23ae98b40e99afffe8252ef88c
- **Issues:** ninguno habla de virus ni de antivirus.
  - Se buscó virus, antivirus, defender, trojan, smartscreen, «smart app control», malware, virustotal y quarantine.
  - Se miraron los 85 issues y pull requests (abiertos y cerrados) y sus 145 comentarios, y también con la búsqueda de GitHub. Ninguno sale.
- **README:** las versiones no van firmadas. Si SmartScreen avisa, hay que pulsar «More info» y «Run anyway» ([R] `README.md` L23–25).
- **Lleva aviso**, por el instalador marcado, aunque el zip que usa el launcher salga limpio (ver arriba y [antivirus.md](../antivirus.md)).
- Ni el instalador ni ningún otro `setup.exe` del proyecto se han descargado para esta inspección.

## Qué debe hacer el launcher

1. **Añadir la entrada al catálogo** (`catalog/catalog.json`, en `recomps`):
   ```json
   {
     "id": "eidos",
     "name": "Pokémon Black y White",
     "project": "eidos",
     "repo": "Project-Holon/eidos",
     "console": "ds",
     "description": "Pokémon Black y White como juego nativo de PC, hecho desde la decompilación aletheia: una pantalla panorámica o las dos de la DS, combates sobre el propio mapa, avance rápido, mods y multijugador en línea.",
     "requires": "Tu ROM de Pokémon Black (Edición Negra) o de Pokémon White (Edición Blanca) de Nintendo DS, en .nds (no dentro de un .zip): la inglesa, la francesa, la alemana, la italiana o la española. La japonesa y la coreana aún no valen. eidos la compara con los volcados buenos conocidos; una ROM modificada (un hack o una traducción) también arranca, aunque puede fallar en partes. Saca de ella unos 210 MB de datos. Windows de 64 bits y una gráfica con OpenGL 3.3.",
     "tags": [
       "Panorámico",
       "Dos pantallas",
       "Mods",
       "Multijugador en línea",
       "Avance rápido"
     ],
     "asset": "^eidos-(standalone-)?\\d.*-windows\\.zip$",
     "links": [
       {
         "label": "Discord de Project Holon",
         "url": "https://discord.gg/5s46T9XbZm"
       },
       {
         "label": "Mods (índice oficial)",
         "url": "https://github.com/Project-Holon/katalogos"
       },
       {
         "label": "Guía de mods",
         "url": "https://github.com/Project-Holon/eidos/blob/main/docs/modding.md"
       }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-eidos-cover-ecc9b756.jpg",
       "icon": "https://raw.githubusercontent.com/Project-Holon/eidos/46abe5c92c5fead1fb72ef4d89281097b7d1ce85/assets/icon-256.png"
     },
     "manifest": {
       "inputs": [
         {
           "id": "rom-black",
           "label": "Tu ROM de Pokémon Black (.nds)",
           "help": "El .nds de tu cartucho, no el .zip en que venga: inglés, francés, alemán, italiano o español. Elige una sola ROM, la del juego al que vas a jugar: si eliges las dos, eidos solo saca los datos de la de White. El otro juego te pide su ROM la primera vez que lo abras.",
           "optional": true
         },
         {
           "id": "rom-white",
           "label": "O tu ROM de Pokémon White (.nds)",
           "help": "El .nds de tu cartucho, no el .zip en que venga: inglés, francés, alemán, italiano o español. Si ya has elegido la de Black, deja esta vacía.",
           "optional": true
         }
       ],
       "prepare": {
         "label": "Sacando los datos del juego de tu ROM",
         "texts": {
           "Checking your ROM": "Comprobando tu ROM",
           "Writing the game data": "Escribiendo los datos del juego",
           "The game data is ready": "Los datos del juego están listos"
         },
         "wrong_input": [
           {
             "match": "release of Pokemon Black \\(game code",
             "input": "rom-black",
             "reason": "Esa ROM de Pokémon Black es de una versión que eidos aún no admite (la japonesa o la coreana). Elige la inglesa, la francesa, la alemana, la italiana o la española."
           },
           {
             "match": "release of Pokemon White \\(game code",
             "input": "rom-white",
             "reason": "Esa ROM de Pokémon White es de una versión que eidos aún no admite (la japonesa o la coreana). Elige la inglesa, la francesa, la alemana, la italiana o la española."
           },
           {
             "match": "looks like Pokemon Black, but its header is damaged|dump of Pokemon Black is shorter than the cartridge",
             "input": "rom-black",
             "reason": "Tu ROM de Pokémon Black está dañada o le falta un trozo: vuelve a volcar el cartucho, sin recortarla."
           },
           {
             "match": "looks like Pokemon White, but its header is damaged|dump of Pokemon White is shorter than the cartridge",
             "input": "rom-white",
             "reason": "Tu ROM de Pokémon White está dañada o le falta un trozo: vuelve a volcar el cartucho, sin recortarla."
           }
         ],
         "exit_codes": {
           "1": "eidos no ha podido sacar los datos de tu ROM. El motivo está en las líneas de abajo, en inglés. Si dice «no playable game data», no has elegido ninguna ROM. Si dice que no es un cartucho de DS o que no es Pokémon Black ni White, elige el .nds de tu volcado. Si habla de espacio libre, deja unos 300 MB libres en el disco de tu usuario."
         },
         "after": "Para jugar al otro juego, elígelo en «Juego al abrir» o con VERSION en el menú de inicio de eidos. La primera vez, eidos te pide su ROM."
       },
       "settings": [
         {
           "id": "window",
           "label": "Ventana",
           "group": "Gráficos",
           "help": "Vale para esa partida y no cambia los ajustes de eidos. Con «La de los ajustes de eidos» se abre como la tengas allí. Alt+Intro pasa a pantalla completa mientras juegas.",
           "choices": [
             {
               "label": "La de los ajustes de eidos",
               "args": []
             },
             {
               "label": "En ventana",
               "args": [
                 "--windowed"
               ]
             },
             {
               "label": "Pantalla completa",
               "args": [
                 "--fullscreen"
               ]
             },
             {
               "label": "Pantalla completa sin bordes",
               "args": [
                 "--borderless"
               ]
             }
           ]
         },
         {
           "id": "layout",
           "label": "Pantallas",
           "group": "Gráficos",
           "help": "Remaster: el juego en una sola pantalla panorámica, con los menús rehechos. Clásico: las dos pantallas de la DS. Estas dos mandan en cada arranque, aunque lo cambies dentro de eidos; con «La de los ajustes de eidos», manda lo que elijas allí. Los gestores de mods y de partidas (MODS y SAVES) solo están con una pantalla.",
           "choices": [
             {
               "label": "Remaster (una pantalla)",
               "args": [
                 "--layout",
                 "one"
               ]
             },
             {
               "label": "Clásico (dos pantallas)",
               "args": [
                 "--two-screens"
               ]
             },
             {
               "label": "La de los ajustes de eidos",
               "args": []
             }
           ]
         },
         {
           "id": "game",
           "label": "Juego al abrir",
           "group": "Inicio",
           "help": "Sin elegir, eidos abre el último al que jugaste. Si aún no tiene los datos de ese juego, te pide su ROM.",
           "choices": [
             {
               "label": "El último al que jugaste",
               "args": []
             },
             {
               "label": "Pokémon Black",
               "args": [
                 "--game=black"
               ]
             },
             {
               "label": "Pokémon White",
               "args": [
                 "--game=white"
               ]
             }
           ]
         }
       ],
       "folders": {
         "data": [
           {
             "path": "{install}",
             "if": "{install}/portable.txt"
           },
           {
             "path": "{appdata}/eidos"
           }
         ]
       },
       "saves_add": [
         "{install}/profiles"
       ],
       "saves_exclude": [
         "*/mods",
         "*/mods-disabled",
         "*/katalogos-cache",
         "*/.katalogos-download",
         "*/saves/modfiles/*/login.txt",
         "*.tmp",
         "tidy.lock"
       ],
       "exit_codes": {
         "3": "eidos se ha cerrado por un fallo (código 3). Si se repite en el mismo sitio, cuéntalo en sus issues de GitHub o en su Discord, con lo que estabas haciendo."
       }
     }
   }
   ```
   - **El manifiesto del zip manda; el parche solo completa** ([L] `src/main/manifestmerge.ts` L14–43):
     - `inputs`: se marcan las dos como opcionales y se traducen. El manifiesto las pide las dos, y el launcher no dejaría preparar sin las dos ROM ([L] `src/main/launcher.ts` L373–382; `src/main/manifest.ts` L233–241).
     - `prepare`: se traduce y se le añaden los textos de la barra, las ROM malas y el código 1. Se quedan el programa y los argumentos del juego.
     - `settings`: `window` y `layout` se traducen con sus mismas opciones, en el mismo orden y con los mismos argumentos. `game` es nuevo: hace con `--game=` lo que el `games` del manifiesto, que el launcher no lee.
     - `saves_add`: el modo portátil.
     - `saves_exclude`: deja fuera los mods instalados, las descargas del gestor y la sesión de RetroAchievements (ver «Partidas»).
     - `exit_codes`: el 3 es un cierre por fallo ([R] `host/main.c` L284–333).
   - **Sin `exe` ni `saves`:** los da el manifiesto. **Sin `prerelease`:** hay estables. **Sin `releaseTag`:** todas sus releases son del mismo programa (ver la cabecera). **Sin `sumsKey`:** su `SHA256SUMS` no va firmado; el launcher comprueba el SHA-256 de GitHub, que es el mismo.
   - **El arte** es el de la entrada `eidos` del catálogo público, no el del proyecto (`project_*`).
   - **El `asset`** coge el zip de las 21 releases, y no coge `eidos-windows.zip` (la copia sin versión de v0.1.0 a v0.1.5) ni ningún `setup.exe`.
2. **Añadir el aviso a la lista `antivirus`** de `catalog/catalog.json` y su apartado en `catalog/antivirus.md` (ver «Antivirus»).
3. **Revisar el parche en cada versión nueva.** Si eidos cambia las opciones de `window` o `layout`, el parche las taparía con las de ahora.

## Prueba en una copia aislada (paso 6)

**Hecha (2026-12-10), sin instalarlo: tiene aviso de antivirus.** En la copia aislada:
- se miró el aviso en la carátula, la portada y Descubrir, también en big picture;
- las imágenes de recomplauncher.com resultaron ser de Black 2 y White 2, y se cambiaron por el icono del proyecto (ver arriba);
- la carátula de Black y White del propio proyecto (`project_cover`) se ve en la biblioteca, en la portada (difuminada, de fondo) y en big picture (2026-12-10);
- un eidos añadido antes desde Descubrir se ve ahora con la entrada del catálogo (`allEntries`, mismo id y mismo repositorio). Antes la tapaba.

Lo demás sigue pendiente. Conviene:

- Poner `APPDATA` y `LOCALAPPDATA` en carpetas temporales, para que `{appdata}` y `{local}` no lleguen a las de verdad.
- Comprobar que instala `eidos-standalone-0.2.9-windows.zip` (16 133 843 bytes, sha256 `b442c5d5…ef88c`) y no el `setup.exe`.
- Mirar la ventana de preparar: las dos ROM opcionales, con sus textos.
- Mirar los tres ajustes y que «Pantallas» empiece en «Remaster».
- Con ficheros falsos en `profiles`, ver qué entra en la copia de partidas y qué no.
- Sin ROM no se puede preparar de verdad. Sí se puede ver el mensaje del código 1: prepara sin elegir nada, con la carpeta de datos vacía.

## Qué hace ya el launcher y qué falta

Con la entrada del catálogo (sin instalarla; ver el paso 6):

- **Instalar y actualizar** desde las releases, con el SHA-256 de GitHub ([L] `src/main/installer.ts` L47–162). Al actualizar, hace antes una copia de las partidas y sustituye fichero a fichero, sin borrar lo que el zip no trae ([L] `src/main/archive.ts` L128–147). Así se queda lo del modo portátil (`portable.txt`, `profiles`, `extract`).
- **Elegir el zip**, nunca el instalador marcado ([L] `src/main/assetpick.ts` L86–101), y saltar la release de prueba (v0.2.0-pre.1) ([L] `src/main/releases.ts` L85–90).
- **Leer el manifiesto del zip:**
  - preparar con su barra (`progress`), traducida;
  - arrancar con `--standalone --window`, que trae el gestor de mods y la ventana de partidas del propio juego;
  - los ajustes por argumentos ([L] `src/main/config.ts` L291–300).
- **Volver a preparar tras actualizar**, con la ROM de la otra vez ([L] `src/main/launcher.ts` L703–716).
- **Copias de partidas** en el repositorio privado, sin los mods instalados ni la sesión de RetroAchievements, también en modo portátil.
- **Aviso de antivirus**, con su entrada en la lista.
- **Carpeta de datos**, con su variante portátil.
- **Logros**, con la lista del launcher y lo que dicen las partidas (ver «Logros»). Los de RetroAchievements siguen en su cuenta.
- **Sin pestaña Mods:** los mods van por el gestor del juego.

Falta:

- **Probarlo en una copia aislada** (prioridad alta, paso 6 de la regla). Ver el apartado anterior.
- **«Al menos una de las dos»** en los inputs (prioridad media).
  - Con las dos opcionales, el launcher deja preparar sin ninguna ROM ([L] `src/renderer/src/components/Dialogs.tsx` L133 y L150–170).
  - Sin datos de antes, eidos acaba con 1 y el mensaje lo explica.
  - Con datos de antes, ejecuta el juego 600 fotogramas sin ventana (ver «Preparación»).
  - Haría falta una regla nueva en el formato, del tipo «uno de estos inputs».
- **Las dos ROM en una sola preparación** (prioridad media). Hoy solo se saca la última, por cómo eidos lee `--rom`. Se puede arreglar de dos maneras:
  - que el launcher entienda el `games` del manifiesto y prepare cada juego por separado;
  - o que eidos acepte varias `--rom` en una sola ejecución.

  Mientras tanto, la ayuda de los inputs dice que se elija una.
- **Guardar la salida del juego en un registro** (prioridad media).
  - eidos solo cuenta por qué se ha cerrado en su salida de errores, y el launcher la tira ([L] `src/main/launcher.ts` L281, `stdio: 'ignore'`).
  - El launcher de recomplauncher.com sí la guarda: el issue #76 la copia de su `game-output\eidos.log`.
- **Entender `games`** (prioridad baja): dos juegos en una entrada, con sus argumentos y sus partidas. Hoy lo cubre el ajuste «Juego al abrir».
- **Ajustes del `settings.ini`** (prioridad baja). Haría falta un `config` que escriba en varios ficheros a la vez (los dos perfiles). Mientras tanto, se ajusta dentro del juego.
- **Leer la cabecera de la ROM antes de preparar** (prioridad baja).
  - El código del juego está en el byte `0x0C` del `.nds` ([R] `install/ndsrom.c` L306–325).
  - Con él, el launcher diría antes de ejecutar nada si la ROM es de Negro o de Blanco, y de qué idioma.
  - También avisaría si se ha puesto la de Blanco en el hueco de Negro.
- **App Android** (prioridad baja). Inspeccionar `eidos-android.apk` para `catalog/android.json` y ver si la partida se puede compartir con el PC (`Documents/eidos/profiles`).

## No comprobado

- No se ha abierto el juego ni se ha preparado con una ROM: no se ha ejecutado nada de la release. Lo de «Preparación» sale del código y de la documentación de v0.2.9.
- **Tras preparar:** si la preparación ya crea la carpeta del perfil, y qué juego abre eidos después de preparar una ROM cuando ya se había jugado al otro (la clave `played=` de `config.txt`).
- **La sesión de RetroAchievements:** la ruta exacta de su `login.txt` (deducida de [K] y [R] `docs/mod-services.md` L976).
- **El menú de inicio con dos pantallas:** si trae VERSION. MODS y SAVES no los trae ([R] `docs/distribution.md` L162–164).
- **Las capturas de F12:** dónde se guardan.
- **Requisitos:** el proyecto no da un mínimo de procesador ni de memoria.
- **Versiones anteriores a la 0.2.8,** si se instalan desde «Versiones». No traen manifiesto, así que el launcher no tendría preparación ni `start`, pero sí los ajustes del parche (`--layout one`, `--game=`). No se ha mirado si esas versiones aceptan esos argumentos.
- **El APK de Android:** no se ha inspeccionado. Sus datos son los del catálogo público.
- **El relay del multijugador:** su dirección va en una variable del repositorio que no es pública.
- **`eidos-setup-windows.exe`:** no se ha descargado ni mirado, porque está marcado.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v0.2.9; código en la etiqueta `v0.2.9`). Tiene aviso de antivirus: de sus releases solo se han mirado los nombres y los tamaños, sin descargar ni leer ningún fichero. Lo demás sale del código, la documentación y los issues.

### Fichero

- Cada release trae dos AppImage para Linux:
  - `eidos-standalone-<versión>-linux-x86_64.AppImage` (17 MB): **el juego**, la versión portátil, la que se usa sin su launcher (`README.md`, l. 30; `tools/package_release.py`, l. 13-26 y 302-336). Hasta la v0.2.6 se llamaba `eidos-<versión>-linux-x86_64.AppImage`.
  - `eidos-linux-x86_64.AppImage` (85 MB): el launcher del propio proyecto, que se actualiza solo (`README.md`, l. 15 y 21-27; `docs/launcher.md`, l. 100-106; `.github/workflows/release.yml`, l. 548-560 y 649-650). Hasta la v0.2.6 se llamaba `eidos-launcher-linux-x86_64.AppImage`.
- **La elección automática no vale:** coge el launcher del proyecto, no el juego (inspección automática, `report.md`).
- `linux.asset`: `^eidos-(standalone-)?\d.*-linux-x86_64\.AppImage$`. Probada con los ficheros de las 21 releases: elige el juego en las 15 que traen Linux, y nunca el launcher.

### Qué trae y qué se abre

- El AppImage lleva dentro `AppRun`, que abre `usr/bin/eidos`, y `recomplauncher.json` en su raíz (`tools/package_release.py`, l. 295-300 y 323). Es el mismo manifiesto del repositorio y del zip de Windows (`recomplauncher.json`, l. 58-84):
  - prepara con `--no-window --rom={input:rom-black} --rom={input:rom-white}`;
  - juega con `--standalone --window`;
  - sus programas son `eidos.exe`, `eidos` y `eidos.AppImage`.
- El launcher no lee ese manifiesto (va dentro del AppImage) y deja el fichero con su nombre de la release, con la versión. Por eso no hay en Linux un programa que pueda nombrar para preparar.
- Abre el juego sin problema: es el único AppImage de la carpeta. `linux.manifest` le pone los argumentos de Windows, `--standalone --window`.
  - `--standalone` da el gestor de mods y la ventana de partidas del propio juego (`demo/eidos_boot.c`, l. 3870-3883 y 4626-4629).

### Preparación

- **En Linux, el launcher no prepara.** La preparación del catálogo no dice programa (lo pone el manifiesto del zip), y en Linux se quita. Sin ella, se juega directamente.
- **La primera vez, eidos pide la ROM en su propia ventana**: se elige con el selector de archivos o se arrastra encima. Luego saca los datos (`README.md`, l. 142; `engine/platform/wizard.c`, l. 1-20; `docs/installer.md`, l. 350-353). Es lo mismo que hace su launcher en Linux, que nunca lee la ROM (`docs/launcher.md`, l. 92-93).
- El selector de Linux usa el portal de escritorio, luego `zenity` y luego `kdialog`. Su documentación dice que está escrito pero sin probar (`docs/installer.md`, l. 355-359).
- Los datos (unos 210 MB) y `config.txt` van en `$XDG_DATA_HOME/eidos` o, si no, en `~/.local/share/eidos` (`install/location.c`, l. 212-223; `docs/installer.md`, l. 239-243). `linux.manifest` pone ahí la carpeta de datos, `{local}/eidos`.
- El modo portátil (`portable.txt` junto al ejecutable) existe en Linux para los datos (`docs/installer.md`, l. 247-252), pero el ejecutable va dentro del AppImage: no se puede usar.

### Partidas

- En `$XDG_DATA_HOME/eidos/profiles` o, si no, en `~/.local/share/eidos/profiles`, con `Black/` y `White/` (`README.md`, l. 144-147; `sdk/plat_save.c`, l. 138-173; `demo/eidos_boot.c`, l. 3898-3927). Para el launcher, `{local}/eidos/profiles`.
- La misma carpeta y los mismos ficheros que en el PC (`%APPDATA%\eidos\profiles`, la entrada 0). `pokeblack.sav` es la imagen de la memoria del cartucho tal cual (ver «Partidas»).
- La entrada 1 del PC (`{install}/profiles`, el modo portátil) no existe en Linux: allí las partidas solo tienen modo portátil en Windows (`sdk/plat_save.c`, l. 49-66).
- `linux.saves`: la entrada 0 en `{local}/eidos/profiles`, con `spec` `{appdata}/eidos/profiles`. Sin `spec`, las copias no casarían con las del PC: ni el catálogo ni la entrada dicen `saves`, y el manifiesto que las dice es el del zip.
- Los `saves_exclude` del catálogo (mods, descargas del gestor, sesión de RetroAchievements) valen también aquí.

### Ajustes, mods y logros

- `settings.ini` en cada perfil, como en el PC (ver «Ajustes»).
- Los ajustes del catálogo van por argumentos. El `in: "args"` de «Ventana» y «Pantallas» lo pone el manifiesto del zip, que en Linux no se lee, y `linux.manifest` se lo pone. «Juego al abrir» lo lleva en el `manifest` del catálogo.
- Renderizador: OpenGL 3.3 por defecto; «Native» usa Vulkan en Linux, con SDL3 (`docs/graphics-backends.md`, l. 11-15 y 65; `CHANGELOG.md`, l. 391).
- Mods: el gestor del propio juego (MODS en el menú de inicio, con `--standalone`). Los mods de código también van en Linux (`CHANGELOG.md`, l. 624).
- Logros: los del launcher, de las partidas de `~/.local/share/eidos`, y los de RetroAchievements, con la cuenta dentro del juego, como en el PC.

### Requisitos y problemas

- x86-64 y glibc 2.35 o más nueva: se compila en Ubuntu 22.04, «the oldest glibc we ship against» (`.github/workflows/release.yml`, l. 243). linuxdeploy mete dentro las bibliotecas (`tools/package_release.py`, l. 340-347).
- SDL3 compilado con X11 y Wayland, PulseAudio y ALSA (`.github/workflows/release.yml`, l. 282).
- OpenGL 3.3; sin él, dibuja con el renderizador de SDL, más lento (`docs/graphics-backends.md`, l. 11-15).
- Steam Deck: su README da cómo jugar con su launcher, como juego que no es de Steam, en modo juego y con el mando «Gamepad». En el modo escritorio, Steam manda el mando también como teclas (`README.md`, l. 28).
  - Las pulsaciones dobles del modo escritorio se arreglaron en la 0.2.5 (#30, #32; `CHANGELOG.md`, l. 341 y 380). Pero #55, abierto, cuenta que en la Steam Deck los menús aún registran a veces dos pulsaciones.
- No hay más issues de Linux: ninguno de los 72 (título y texto, sin los comentarios) habla de Linux, de AppImage, de Wayland ni de Proton.
- Antes de cada release, el AppImage se prueba en WSL, en una distribución limpia (`docs/distribution.md`, l. 235).

### Qué hace ya el launcher en Linux y qué falta

- Con `linux.asset`, `linux.manifest` y `linux.saves`: instala el AppImage del juego y lo abre con `--standalone --window` y los ajustes por argumentos. Hace las copias de los perfiles, con las mismas exclusiones, y abre la carpeta de datos.
- Falta, prioridad alta: probarlo en Linux. La primera vez con la ventana de eidos, y una copia de partidas del PC a Linux y al revés.
- Falta, prioridad media (launcher): leer el `recomplauncher.json` de dentro de un AppImage, o abrir el instalado con el nombre que dice el manifiesto (`eidos.AppImage`). Así se prepararía desde el launcher, con la ROM, como en Windows.
- Hecho (2026-12-19): «Juego al abrir» lleva `in: "args"` en el `manifest` del catálogo, así que también llega al juego en Windows.

## Fuentes

- **Releases:**
  - https://github.com/Project-Holon/eidos/releases/tag/v0.2.9 y su `SHA256SUMS`;
  - la lista: `gh api repos/Project-Holon/eidos/releases`;
  - la inspección: `node scripts/inspect-repo.mjs Project-Holon/eidos`, que lee el zip por rangos.
- **El zip** de v0.2.9, descargado y comprobado (SHA-256), y leído sin extraer: lista de ficheros, `README.txt`, `recomplauncher.json`, `features.json` y la cabecera PE.
- **Código y documentación** (https://github.com/Project-Holon/eidos/tree/v0.2.9):
  - `README.md`, `CHANGELOG.md`, `recomplauncher.json`;
  - `docs/installer.md`, `docs/distribution.md`, `docs/launcher.md`, `docs/graphics-backends.md`, `docs/mods.md`, `docs/modding.md` y `docs/mod-services.md`;
  - `demo/eidos_boot.c` (argumentos, perfiles, ventana y preparación), `host/main.c` (consola y cierres);
  - `install/setup.c`, `install/ndsrom.c`, `install/install.h`, `install/location.c` e `install/profiles.h`;
  - `engine/platform/settings.c` y `platform.h`, y `engine/platform/wizard.c`;
  - `sdk/plat_save.c`, `sdk/save_slots.h`, `sdk/save_tidy.h`, `sdk/mod_menu.h`, `sdk/mod_catalog.c` y `sdk/mod_bw.h`;
  - `tools/build64.py` y `.github/workflows/release.yml`.
- **`main`** (`279f671`): `README.md` y la lista de commits desde v0.2.9 (`gh api repos/Project-Holon/eidos/compare/v0.2.9...main`).
- **katalogos** (https://github.com/Project-Holon/katalogos, `main`): `README.md`, `index.json`, `docs/publishing.md` y `mods/retroachievements/` (`README.md`, `mod/eidos_mod.txt`, `mod/settings.txt` y `src/ra_host.c`).
- **Issues y comentarios:** https://github.com/Project-Holon/eidos/issues, todos (85 entre issues y pull requests, 145 comentarios), consultados el 2026-12-10. También la búsqueda de GitHub con las palabras de «Antivirus».
- **VirusTotal**, consultado el 2026-12-10 (ver «Antivirus»).
- **Catálogo público:** https://recomplauncher.com/pc-catalog-web.json (id `eidos`), copia del 2026-12-10.
- **Launcher** (`e09b69e`, más el cambio de `releaseTag` aún sin commit):
  - `src/main/`: `manifest.ts`, `manifestmerge.ts`, `launcher.ts`, `config.ts`, `saves.ts`, `installer.ts`, `archive.ts` (`moveOver`), `assetpick.ts`, `releases.ts` y `build.ts`;
  - `src/shared/`: `types.ts`, `savesync.ts` y `consoles.ts`;
  - `src/renderer/src/components/Dialogs.tsx`.
- **Linux** (2026-12-18), en la etiqueta v0.2.9:
  - `README.md`, `CHANGELOG.md`, `recomplauncher.json`, `docs/installer.md`, `docs/launcher.md`, `docs/distribution.md` y `docs/graphics-backends.md`;
  - `tools/package_release.py` (`package_linux`) y `.github/workflows/release.yml` (trabajos `linux` y `launcher-unix`);
  - `demo/eidos_boot.c` (`boot_user_dir`, `--standalone`, `--window`), `install/location.c`, `install/profiles.h`, `sdk/plat_save.c` y `engine/platform/wizard.c`;
  - los nombres y tamaños de los ficheros de las 21 releases (`node scripts/inspect-repo.mjs`, sin leer ninguno), y los 72 issues (título y texto);
  - del launcher: `src/main/manifest.ts` (`gameManifest`, `resolveProgram`, `findExecutables`, `expand`), `src/main/manifestmerge.ts`, `src/main/launcher.ts`, `src/main/config.ts` (`settingArgs`), `src/main/saves.ts` (`saveTargets`), `src/main/installer.ts` y `src/main/platformcore.ts`.
