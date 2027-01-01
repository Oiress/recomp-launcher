# Super Mario 64 · sm64coopdx

> **Aviso de antivirus (2026-12-10).** Windows Defender marcaba el parcheador de la 0.2.3 (#71), y en 2025 VirusBarrier marcó la versión para Mac (#993). El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: coop-deluxe/sm64coopdx · Licencia: ninguna declarada (GitHub no reconoce ningún fichero de licencia) · Inspeccionado: 2026-12-10
- Última release: v1.5.1 (2026-06-01) · Fichero de Windows: `sm64coopdx_Windows.zip` (39,9 MB, sha256 `2a98c40acb2a46d30cde89f3072c039b641dbdf977985f9e82a040615f1b2381`) · `asset`: `^sm64coopdx_Windows\.zip$`
- Manifiesto (`recomplauncher.json`): no.
- Nombres de los ficheros de Windows:
  - desde v1.5 hay un solo zip, y el renderizador se elige dentro del juego;
  - de v1.3.2 a v1.4.1 había dos, `…_Windows_DirectX.zip` y `…_Windows_OpenGL.zip`;
  - antes llevaban también la versión (`sm64coopdx_v1.3.1_Windows_DirectX.zip`).
- Ramas: `main` está en el commit de v1.5.1 (`8cd6e59`). `dev` prepara la v1.6 (176 commits más, en `d3935b4`) y no cambia ni la partida ni sus rutas.
- Fuentes abreviadas: **[S]** sm64coopdx en `v1.5.1`; **[D]** su rama `dev` en `d3935b4`; **[A]** el port de Android, ManIsCat2/sm64coopdx en `Av1.5.1` (`99c8d21`); **[U]** coop-deluxe/coopdx-updater (rama `core`); **[L]** este launcher. «L…» son líneas.
- El id `sm64coopdx` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio, y de ahí salen las imágenes (`art`).

## Qué pone el jugador

- **ROM.** Solo la de N64, versión USA, en `.z64` (orden de bytes de la consola).
  - La reconoce por el MD5 `20b854b239203baf6c961b850a4a51a2`. Las de Europa, Japón y Shindou están comentadas en el código ([S] `src/pc/rom_checker.cpp` L31–37).
  - SHA-1 `9bef1128717f958171a4afac3ed78ee2bb4e86ce` ([S] `sm64.us.sha1`).
- **Formatos.** Compara el MD5 del fichero tal cual, así que un `.n64` o un `.v64` (otro orden de bytes) o un `.zip` no valen. Al buscar, solo mira los ficheros que acaban en `.z64` (`rom_checker.cpp` L81–89).
- **Dónde la busca** (`rom_checker.cpp` L96–108; `src/pc/pc_main.c` L543–551):
  - primero los `.z64` de la carpeta de datos y después los de la carpeta del exe;
  - si no hay ninguna válida, la pantalla de carga se queda en «No rom detected, drag & drop Super Mario 64 (U) [!].z64 on to this screen» ([S] `src/pc/loading.c` L190) hasta que se arrastra una a la ventana;
  - con `--hide-loading-screen` y sin ROM, sale con un error en la consola (`pc_main.c` L547–549).
- **Copia guardada.** La ROM válida se copia a `<datos>\baserom.us.z64` y desde entonces se usa esa (`rom_checker.cpp` L51–79).

## Preparación

- **No hay paso de preparación.** No compila ni extrae nada: se descomprime y se abre.
- **Contenido del zip.** 416 ficheros, 90,7 MB descomprimido, sin carpeta raíz ([S] `.github/workflows/build-coop.yaml` L112–115):
  - `sm64coopdx.exe` y `coopdx_updater.exe`;
  - `discord_game_sdk.dll` y `coop.map`;
  - `lang\`: 11 idiomas, con `Spanish.ini`;
  - `mods\`: los mods integrados;
  - `dynos\` y `palettes\`.
- **Dos programas.** Por eso la entrada lleva `exe`. Sin él, el launcher encontraría también `coopdx_updater.exe` y preguntaría cuál abrir ([L] `src/main/launcher.ts` L248–253).
- **Actualizador del propio juego** (desde v1.5):
  - Al arrancar, consulta `version.h` en la rama `main` de GitHub ([S] `src/pc/update_checker.c` L181–197; `pc_main.c` L479–481).
  - Si hay versión nueva y está `coopdx_updater.exe` junto al exe, abre una ventana para actualizar (`pc_main.c` L580–584; `src/pc/djui/djui.c` L156–165).
  - Aceptar lanza `coopdx_updater.exe --game-update` y cierra el juego con `exit(0)` ([S] `src/pc/utils/misc.c` L683–725).
  - El actualizador ([U], en C#) necesita el runtime de .NET 10 (su `README.md` L9–12):
    - se copia a `%TEMP%` y, si no puede escribir en la carpeta del juego, se vuelve a abrir como administrador (`runas`);
    - descarga `sm64coopdx_Windows.zip`, lo descomprime encima de la carpeta del juego y apunta la versión en `%LOCALAPPDATA%\coopdx-updater\version.txt` (`Updater.cs` L123–266);
    - vuelve a abrir `sm64coopdx.exe --skip-update-check`, ya fuera del launcher (`Utils.cs` L236–243).
  - Para el launcher es un problema: cambia la carpeta instalada sin que se entere y la sesión deja de estar a su cargo. Por eso se arranca siempre con `--skip-update-check`.
    - Con ese argumento no se hace la comprobación (`pc_main.c` L479), `gUpdateMessage` no se activa y la ventana no sale (`misc.c` L695–698).
    - Las versiones nuevas las trae el launcher, como en el resto de juegos.
- **Renderizador.** OpenGL por defecto (`configfile.c` L85).
  - En Windows, si OpenGL no vale, pasa solo a Direct3D 11.
  - `--backend opengl|directx` lo fuerza en ese arranque, sin guardarlo (`pc_main.c` L219–252; `src/pc/cliopts.c` L125–129).

## Partidas

- **Carpeta de datos (`<datos>`).** `%APPDATA%\sm64coopdx\`, en Roaming ([S] `src/pc/platform.c` L206–253). En Linux es `~/.local/share/sm64coopdx` y en macOS `~/Library/Application Support/sm64coopdx` (`docs/lua/lua.md` L3–9).
- **Carpeta antigua.**
  - Prueba en este orden `sm64coopdx`, `sm64ex-coop` y otra vez `sm64coopdx`, y se queda con la primera que exista y no esté vacía (`platform.c` L226–240).
  - Quien tenga `%APPDATA%\sm64ex-coop` de sm64ex-coop y nunca haya abierto sm64coopdx sigue usando esa carpeta.
  - No se migra nada: `legacy_folder_handler` solo renombra `tmp` a `.tmp` (`rom_checker.cpp` L39–49 y L92–94).
- **Sin modo portátil.** No lee ningún `portable.txt`.
  - Lo único es `--savepath <carpeta>`. En Windows pasa por `GetShortPathNameW`, así que la carpeta tiene que existir (`pc_main.c` L517–527).
  - La ayuda dice que `!` es la carpeta del exe (`cliopts.c` L20). En Windows no se ha probado.
- **Partida.** `<datos>\sm64_save_file.bin` ([S] `src/pc/fs/fs.h` L11). Es la EEPROM de 512 bytes de la consola:
  - 4 partidas, cada una con su copia de respaldo, y 2 copias de los datos del menú ([S] `src/game/save_file.h` L11–75);
  - firmas 0x4849 (partida) y 0x4441 (menú) (`save_file.c` L25–26). El tamaño se comprueba al compilar (L34).
- **Lectura y escritura.**
  - Se lee al arrancar (`save_file.c` L486–497).
  - Admite una EEPROM de N64 o de emulador en el otro orden de bytes: la detecta por las firmas y le da la vuelta (L381–405). Al guardar, la escribe en el orden del PC.
  - Se reescribe entera, 512 bytes con `fopen(…, "wb")`, sin `.bak` ni fichero temporal ([S] `src/pc/ultra_reimplementation.c` L149–169).
- **Romhacks.** Algunos mods integrados usan la copia de respaldo de cada partida como segunda partida, en el mismo fichero (`mods/sm74/main.lua` L8; `mods/star-road/hardmode.lua` L16, L27 y L80).
- **En línea.**
  - Quien se une a la partida de otro juega con la EEPROM del anfitrión en memoria y no toca su fichero (`gOverrideEeprom`: `ultra_reimplementation.c` L128–131 y L150–153; `src/pc/network/packets/packet_join.c`).
  - Avanza la partida del anfitrión, en su ranura `coop_host_save_slot` (por defecto 1, `configfile.c` L366).
- **Datos de los mods**, en `<datos>\sav\`:
  - `<mod>.sav`: texto INI (mINI), uno por mod, con la ruta del mod sin `.lua` ([S] `src/pc/mods/mod_storage.h` L13–14; `mod_storage.cpp` L63–69);
  - `<mod>.modfs`: un zip con `properties.json`, de 32 MB como mucho (`src/pc/mods/mod_fs.cpp` L125–133; `mod_fs.h` L10–12).
- **Qué no copiar:**
  - `sm64config.txt` y `sm64config-backup.txt`: son ajustes de este PC y guardan `coopnet_password` en claro (`configfile.c` L391). Una contraseña no se sube, tampoco al repositorio privado;
  - `baserom.us.z64`: es la ROM (8 MiB);
  - `mods\`, `dynos\`, `palettes\`, `mod.cache` y `.tmp\` (los mods que se descargan al unirse a una partida).

### Partida compartida con Android

- **Mismo código.** Estos ficheros son idénticos en [S] y en [A]: `ultra_reimplementation.c`, `game/save_file.h`, `game/save_file.c`, `fs/fs.h`, `fs/fs.c`, `mods/mod_storage.h`, `mods/mod_storage.cpp`, `mini.h`, `mods/mod_fs.cpp` y `network/packets/packet_join.c`.
- **Dónde está en el móvil.** En `<base>/user/` ([A] `src/pc/platform.c` L358–366). `<base>` es (L305–320):
  - `/storage/emulated/0/com.maniscat2.sm64coopdx` si la app tiene el permiso de almacenamiento, o sea, `{storage}/com.maniscat2.sm64coopdx/user/`;
  - si no lo tiene, `Android/data/com.maniscat2.sm64coopdx/files`. Desde la 0.6.1, la app copia también esa partida a GitHub, en su parte (`saves-android-sm64coopdx`), pero no la comparte con el PC.
- **Formato.** El mismo fichero de 512 bytes y el mismo orden de bytes (los dos son little-endian). Pasa **byte a byte** de un lado a otro, sin cambiarle el nombre.
- **Versiones.**
  - Hoy coinciden: v1.5.1 en el PC y Av1.5.1 en Android.
  - En [D] (la v1.6) solo cambian detalles del código de `save_file.c` (lo que devuelve `save_file_copy` y `WARP_CHECKPOINT`). `save_file.h`, `fs`, `ultra_reimplementation.c` y `mod_storage` siguen igual.
  - El fichero no lleva versión y no hay migración: con versiones distintas se lee igual.
- **`sav\`.** Mismo formato. Solo cambia el fin de línea de los `.sav`: el PC escribe `\r\n` y Android `\n` (`mini.h` L119–123). Los dos leen los dos, porque quitan el `\r` (L101–106). Lo que guarda cada mod depende del mod y de su versión.
- **`saves` del PC y su sitio en el móvil**, en este orden:

  | Posición | PC (`saves`) | Android (`crossSave`) | Tipo |
  |---|---|---|---|
  | 0 | `{appdata}/sm64coopdx/sm64_save_file.bin` | `{storage}/com.maniscat2.sm64coopdx/user/sm64_save_file.bin` | fichero, mismo nombre |
  | 1 | `{appdata}/sm64coopdx/sav` | `{storage}/com.maniscat2.sm64coopdx/user/sav` | carpeta |

- **Avisos:**
  - Hay que restaurar con el juego cerrado, en los dos lados: lee la partida al arrancar y la reescribe entera cada vez que guarda.
  - Restaurar `sav` sustituye la carpeta entera. Lo de un mod que solo esté en un lado desaparece del otro (queda en la copia que se hace antes de restaurar).
  - Los nombres de las ranuras (`save-name:` en `sm64config.txt`, `configfile.c` L566–588) no viajan.
  - En Android hace falta el permiso de almacenamiento («Acceso a todos los archivos»). Sin él, la partida está en `Android/data`: se copia a GitHub, pero no se comparte.
  - En el PC, quien siga en `%APPDATA%\sm64ex-coop` no tiene nada en esas rutas. Si se le restaura una copia, la carpeta `sm64coopdx` deja de estar vacía y el juego pasa a usarla en el siguiente arranque, sin los ajustes ni los mods de la antigua.

## Ajustes

- **Fichero.** `<datos>\sm64config.txt`, con una copia en `sm64config-backup.txt` ([S] `src/pc/configfile.h` L8–9). Lo lee al arrancar y, si falla, tira de la copia (`configfile.c` L681–686 y L892–898). Lo guarda al salir (`pc_main.c` L451–452).
- **Formato.** Una línea `clave valor` por opción (tabla en `configfile.c` L249–419). Lleva además líneas especiales:
  - `enable-mod:` (L483), `ban:` (L496) y `moderator:` (L509);
  - `dynos-pack:` (L561);
  - `save-name: <n> <nombre>`, el nombre de cada ranura (L566–588).
- **El launcher no lo puede editar.** `src/main/config.ts` solo entiende ini, toml y json, y su lector de ini necesita `=`. Por eso los ajustes de la entrada van como argumentos.
- **Claves principales:**

  | Clave | Por defecto | Valores |
  |---|---|---|
  | `fullscreen` · `vsync` | `false` · `true` | (`configfile.c` L74–76) |
  | `msaa` | 0 | 0, 2, 4, 8, 16 (`djui_panel_display.c` L49–54). 16 da problemas con OpenGL en Linux: issues #1369 y #1498 |
  | `graphics_backend` | 0 (OpenGL) | 0 OpenGL, 1 Direct3D 11 (L85 y L259) |
  | `texture_filtering` | 2 (trilineal) | 0 sin filtro, 1 bilineal, 2 trilineal (L86) |
  | `framerate_mode` · `frame_limit` | 0 (automático) · 60 | 0 automático, 1 a mano, 2 sin límite (L89–90; `configfile.h` L39–42) |
  | `interpolation_mode` | 1 | (L91) |
  | `coop_draw_distance` | 6 | (L92) |
  | `master_volume` | 80 | 0–127 (L94; `configfile.h` L12) |
  | `coop_host_port` | 7777 | (L202 y L365; `configfile.h` L16) |
  | `skip_intro` | `false` | (L376) |
  | `coop_player_name` · `language` | — | texto (L352 y L385) |
  | `coop_host_save_slot` | 1 | 1–4 (L366) |
  | `coopnet_password` | — | **en claro** (L391) |

- **Argumentos** ([S] `cliopts.c` L15–41 y L59–139):
  - `--console`, `--savepath`, `--configfile` y `--hide-loading-screen`;
  - `--fullscreen` y `--windowed`, `--width` y `--height`;
  - `--skip-intro`: se salta las intros de Peach y Lakitu con una partida sin estrellas;
  - `--server PORT`, `--client IP PORT`, `--coopnet PASSWORD`, `--playername`, `--playercount` y `--headless`;
  - `--skip-update-check`, `--no-discord`, `--disable-mods`, `--enable-mod MODNAME` y `--backend opengl|directx` (solo Windows).

## Mods

- **Mods de Lua.**
  - Los del jugador van en `<datos>\mods\` y los integrados en `<exe>\mods\` ([S] `src/pc/mods/mods.c` L265 y L279; `mods.h` L10–11).
  - Un mod es un `.lua` suelto o una carpeta con `main.lua`.
  - Se activan en el juego, al crear la partida. La lista va en las líneas `enable-mod:` de `sm64config.txt`.
  - Quien se une a una partida descarga los mods del anfitrión a `<datos>\.tmp\`, una carpeta oculta (`mods.c` L103–117).
- **Packs DynOS** (modelos y texturas). Van en `<datos>\dynos\packs\`, además de los de `<exe>\dynos\packs\` ([S] `data/dynos.h` L31–34; `data/dynos_gfx_init.cpp` L92 y L96).
- **Paletas** (`.ini`). Van en `<datos>\palettes\` (`src/pc/mods/mod_import.c` L58).
- **Instalar.** Se arrastra a la ventana un `.lua`, `.luac`, `.ini` (paleta) o `.zip` (`mod_import.c` L255–275):
  - un zip con `.tex`, `.png` o `.bin` se trata como pack DynOS (L126–137);
  - en una partida en línea solo deja las paletas (L261–263).
- **Botones del juego.** Abren la web de mods, la carpeta de mods y la de DynOS (`src/pc/djui/djui_panel_misc.c` L16; `djui_panel_dynos.c` L45).
- **Caché.** `<datos>\mod.cache` (`mod_cache.c` L15).
- **Comunidad.** https://mods.sm64coopdx.com. Es un foro XenForo sin API pública, así que el launcher solo puede enlazarlo. La guía de mods de Lua está en `docs/lua/lua.md`.

## Logros

- El juego no tiene. Las únicas menciones están en la cabecera del SDK de Discord y en nombres de variables del juego original (`src/game/level_update.c`).
- **Los pone el launcher: 21**, en español, con la lista `sm64` del catálogo: estrellas 7, castillo 8 y mundos 6. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `sm64_save_file.bin`, los 512 bytes de la memoria del cartucho, que solo se leen (`src/main/savereaders/mario.ts`, `sm64`): estrellas, gorras, llaves, monedas y las estrellas secretas. Mira las cuatro partidas. El formato, de su código (`src/game/save_file.h`).
  - Las estrellas de los mods que cambian los niveles también cuentan: usan la misma partida. El segundo hueco de cada una no se mira: es el de los modos difíciles de algunos (Star Road, SM74; `mods/star-road/hardmode.lua` L16, `mods/sm74/main.lua` L8).
  - Las estrellas que consigas en la partida de otra persona se quedan en la suya.
  - No hay uno por terminar la aventura: la partida no lo apunta.
- **Comprobado con partidas de verdad** del cartucho, también completas, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`). El port guarda los mismos 512 bytes.

## Extras

- **Multijugador.** Hasta 16 jugadores (`include/types.h` L602): por CoopNet (salas públicas o con contraseña) o por conexión directa (UDP, puerto 7777 por defecto, `configfile.h` L16).
  - Hace falta la misma versión que el anfitrión.
  - Las salas públicas de CoopNet separan los clientes de Android de los de PC (ver la entrada de Android). Para jugar con el móvil sirven una sala privada con contraseña o la conexión directa.
- **Discord.** Presencia en Discord con `discord_game_sdk.dll`. `--no-discord` la quita.
- **Servidor sin ventana.** `--headless` con `--server`.

## Requisitos

- Windows de 64 bits: se compila en MSYS2 `mingw64` (`build-coop.yaml` L85–104).
- OpenGL 2.1 o superior ([S] `src/pc/gfx/gfx_opengl.c` L793–798 y L830–831) o Direct3D 11, con niveles de 11_0 a 9_1 (`gfx_direct3d11.cpp` L234–240).
- El actualizador necesita .NET 10, pero con el launcher no se usa.

## Enlaces

- Web: https://sm64coopdx.com
- Mods: https://mods.sm64coopdx.com
- Discord oficial: https://discord.gg/TJVKHS4 ([S] `README.md` L22)
- Guía de mods de Lua: https://github.com/coop-deluxe/sm64coopdx/blob/main/docs/lua/lua.md
- Wiki: https://github.com/coop-deluxe/sm64coopdx/wiki (alojar y unirse, compilar; nada sobre partidas)

## Issues abiertos que afectan a jugar (89 abiertos)

- #1498 y #1369: en Linux, `msaa 16` hace que OpenGL falle al abrir. #1498 viene de otro launcher («RecompLauncher 0.90.0-beta.63»).
- #1362 (duplicado de #1307): el menú de opciones de mods se cierra al cambiar de página.
- #1049: con el escalado de Windows distinto de 100 %, el ratón solo llega a la esquina de arriba a la izquierda de los menús.
- #1088 y #902: el nombre del jugador no se guarda si lleva caracteres japoneses.
- #903 y #1159: cierres, y salas que salen cerradas cuando no lo están.
- #1073: los ports de Star Road y SM74 están anticuados.
- #968: propuesta de cambiar las ranuras de partida (una carpeta por romhack). Si llega, cambiaría el formato.

## Antivirus

- **VirusTotal** (consultado el 2026-12-10): ningún antivirus marca `sm64coopdx_Windows.zip` de la v1.5.1.
- **#71 (2024, cerrado):** Windows Defender marcaba como virus el parcheador de la 0.2.3, y Windows no dejaba descomprimirlo. Un colaborador cuenta que Defender ya lo había marcado antes y que se lo mandó a Microsoft para que lo revisara.
- **#993 (2025, cerrado):** VirusBarrier marcó la versión para Mac con ARM; otro antivirus, no.
- **Lleva aviso**, aunque el proyecto lo achaque al antivirus (ver el aviso de arriba y [antivirus.md](../antivirus.md)).

## Qué debe hacer el launcher

1. **Entrada del catálogo** (`catalog/catalog.json`):
   ```json
   {
     "id": "sm64coopdx",
     "name": "Super Mario 64",
     "project": "sm64coopdx",
     "repo": "coop-deluxe/sm64coopdx",
     "console": "n64",
     "description": "Super Mario 64 en línea para hasta 16 jugadores en el mismo mundo, con mods de Lua, romhacks y personajes nuevos. Continúa sm64ex-coop.",
     "requires": "Tu ROM de Super Mario 64 de N64, versión USA, en .z64 sin cambiar el orden de bytes (MD5 20b854b239203baf6c961b850a4a51a2, SHA-1 9bef1128717f958171a4afac3ed78ee2bb4e86ce). No valen la europea, la japonesa ni la Shindou, ni un .n64, .v64 o .zip. El juego la pide la primera vez: arrástrala a su ventana o déjala en su carpeta de datos.",
     "tags": ["Multijugador en línea", "Mods de Lua", "Romhacks", "Hasta 16 jugadores"],
     "asset": "^sm64coopdx_Windows\\.zip$",
     "exe": ["sm64coopdx.exe"],
     "saves": ["{appdata}/sm64coopdx/sm64_save_file.bin", "{appdata}/sm64coopdx/sav"],
     "links": [
       { "label": "Mods", "url": "https://mods.sm64coopdx.com" },
       { "label": "Web de sm64coopdx", "url": "https://sm64coopdx.com" },
       { "label": "Discord de sm64coopdx", "url": "https://discord.gg/TJVKHS4" },
       { "label": "Guía de mods de Lua", "url": "https://github.com/coop-deluxe/sm64coopdx/blob/main/docs/lua/lua.md" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-sm64coopdx-cover-1c100008.jpg",
       "hero": "https://recomplauncher.com/media/pc-sm64coopdx-hero_web-d488db4f.jpg",
       "logo": "https://recomplauncher.com/media/pc-sm64coopdx-logo-ac786273.png",
       "icon": "https://recomplauncher.com/media/pc-sm64coopdx-icon-560f2e30.png"
     },
     "manifest": {
       "start": { "program": ["sm64coopdx.exe"], "args": ["--skip-update-check"] },
       "folders": {
         "data": "{appdata}/sm64coopdx",
         "mods": "{appdata}/sm64coopdx/mods",
         "dynos": "{appdata}/sm64coopdx/dynos/packs"
       },
       "actions": [
         { "id": "open_data", "label": "Abrir la carpeta de datos", "help": "Ahí van la partida, los ajustes y tu ROM. Si dejas tu .z64 en esta carpeta, el juego la encuentra solo.", "open": "data" },
         { "id": "open_mods", "label": "Abrir la carpeta de mods", "help": "Cada mod es un .lua suelto o una carpeta con main.lua. Se activan en el juego al crear la partida.", "open": "mods" },
         { "id": "open_dynos", "label": "Abrir la carpeta de packs DynOS", "open": "dynos" }
       ],
       "settings": [
         {
           "id": "backend",
           "label": "Renderizador",
           "group": "Gráficos",
           "in": "args",
           "help": "El juego usa OpenGL y pasa solo a DirectX 11 si OpenGL no funciona. Elegirlo aquí vale para cada arranque y no cambia lo que tengas en el juego.",
           "choices": [
             { "label": "El del juego", "args": [] },
             { "label": "OpenGL", "args": ["--backend", "opengl"] },
             { "label": "DirectX 11", "args": ["--backend", "directx"] }
           ]
         },
         {
           "id": "window",
           "label": "Ventana",
           "group": "Gráficos",
           "in": "args",
           "choices": [
             { "label": "Como la dejaste", "args": [] },
             { "label": "Pantalla completa", "args": ["--fullscreen"] },
             { "label": "En ventana", "args": ["--windowed"] }
           ]
         },
         {
           "id": "skip_intro",
           "label": "Saltar las intros",
           "group": "Inicio",
           "in": "args",
           "help": "Se salta las intros de Peach y Lakitu en una partida sin estrellas.",
           "choices": [
             { "label": "No", "args": [] },
             { "label": "Sí", "args": ["--skip-intro"] }
           ]
         },
         {
           "id": "discord",
           "label": "Presencia en Discord",
           "group": "Inicio",
           "in": "args",
           "advanced": true,
           "choices": [
             { "label": "Sí", "args": [] },
             { "label": "No", "args": ["--no-discord"] }
           ]
         }
       ]
     }
   }
   ```
   - `--skip-update-check` va siempre, en `start.args`: ver «Preparación».
   - `exe` hace falta por `coopdx_updater.exe`.
2. **Partida compartida con Android.** En la entrada `sm64coopdx` de `catalog/android.json`:
   ```json
   "crossSave": {
     "pc": "sm64coopdx",
     "entries": [
       { "index": 0, "path": "{storage}/com.maniscat2.sm64coopdx/user/sm64_save_file.bin", "kind": "file" },
       { "index": 1, "path": "{storage}/com.maniscat2.sm64coopdx/user/sav", "kind": "dir" }
     ],
     "note": "La partida pasa tal cual entre el PC y el móvil. Usa la misma versión en los dos y cambia de partida con el juego cerrado. Dale al juego el permiso de almacenamiento: sin él guarda en Android/data, y esa partida se copia a tu GitHub, pero no se comparte con el PC. Los ajustes (y tu contraseña de CoopNet) no se comparten."
   }
   ```
3. **Poner la ROM antes del primer arranque.** El juego la pide arrastrándola a la ventana, y eso no se puede hacer con el mando.
   - Pedir el `.z64` y comprobar el MD5 o el SHA-1.
   - Copiarlo a `%APPDATA%\sm64coopdx\baserom.us.z64`, o a la carpeta antigua si es la que se usa.
4. **Ajustes de `sm64config.txt`.** Haría falta un formato «clave valor» en `config.ts`, que respete las líneas especiales y nunca enseñe ni copie `coopnet_password`. Darían fila a `framerate_mode` y `frame_limit`, `msaa`, `texture_filtering`, `coop_draw_distance` e `interpolation_mode`.
5. **Mods.** Instalar un `.lua`, una carpeta de mod o un zip en `<datos>\mods\`, y un pack DynOS en `<datos>\dynos\packs\`. Se activan en el juego. La web de mods no tiene API, así que no se puede listar desde el launcher.

## Qué hace ya el launcher y qué falta

Con su entrada en el catálogo:

- **Instalar y actualizar** desde las releases, sin el actualizador del juego (`--skip-update-check`).
- **Copias de la partida** y de los datos de los mods, sin los ajustes (que llevan una contraseña en claro) ni la ROM.
- **Partida compartida con Android** (posiciones 0 y 1).
- **Carpetas** de datos, mods y packs DynOS.
- **Ajustes por argumentos:** renderizador, ventana, saltar las intros y Discord.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Poner la ROM desde el launcher** (prioridad alta). Sin ella, en big picture hay que salir a dejar el `.z64` en la carpeta.
- **Editar `sm64config.txt`** (prioridad media): necesita un formato nuevo en `config.ts`.
- **Instalar mods** (prioridad media): copiar a `mods\` y `dynos\packs\`. La web no tiene API.
- **Instalarlo en una copia aislada del launcher** (prioridad alta, paso 6 de la regla).
- **Carpeta antigua `sm64ex-coop`** (prioridad baja): avisar si es la que se usa, porque entonces las copias no encuentran la partida.

## No comprobado

- No se ha abierto el juego ni se ha descargado el zip entero.
- `--savepath !` en Windows.
- Que las salas públicas de CoopNet separen PC y Android: sale de la entrada de Android, no se ha vuelto a mirar aquí.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v1.5.1; código en la etiqueta `v1.5.1`). Tiene aviso de antivirus: de sus releases no se ha leído ni descargado nada. Lo que trae el zip sale de la CI.

### Fichero

- `sm64coopdx_Linux.zip` (52,8 MB) es el que elige el launcher (inspección automática, `report.md`). Está bien: no hace falta `linux.asset`.
- Se compila en Ubuntu 22.04 y se comprime sin carpeta raíz (`.github/workflows/build-coop.yaml`, l. 11-41). Lleva `sm64coopdx`, `coopdx_updater`, `libdiscord_game_sdk.so`, `dynos/`, `lang/`, `mods/` y `palettes/` (l. 35).
- La release trae también `sm64coopdx_SteamOS.zip`: el mismo juego, compilado con `HANDHELD=1` (l. 43-73). Solo cambia la interfaz:
  - el tema no va centrado (`src/pc/configfile.c`, l. 232-236);
  - no está la casilla «desactivar mandos» (l. 307-309; `src/pc/djui/djui_panel_controls.c`, l. 40-42);
  - no está el botón que abre la carpeta de datos (`src/pc/djui/djui_panel_misc.c`, l. 31-37 y 63-69).

  Las partidas son las mismas, y el launcher no lo elige (no lleva «linux» en el nombre). En una Steam Deck vale el normal.

### Qué abre y preparación

- En la raíz hay dos programas ELF: `sm64coopdx` y `coopdx_updater`. La búsqueda automática solo deja fuera nombres como `updater` a secas (`src/main/manifest.ts`, `NOT_GAME_LINUX`), así que preguntaría cuál abrir.
  - El `start.program` del catálogo (`sm64coopdx.exe`) no vale en Linux (`manifest.ts`, l. 38-44 y 174-181).
  - Hace falta `linux.exe: ["sm64coopdx"]`, como el `exe` de Windows (`src/main/launcher.ts`, l. 254-259).
- `--skip-update-check` vale igual en Linux (`src/pc/cliopts.c`, l. 108). Sin él, el juego ofrecería actualizarse con `./coopdx_updater --game-update` (`src/pc/utils/misc.c`, l. 683-723; `Makefile`, l. 946).
- La biblioteca de Discord se busca en la carpeta desde la que se abre el juego (`-Wl,-rpath .`, `Makefile`, l. 930). El launcher lo abre desde la carpeta del juego (`launcher.ts`, l. 288), así que la encuentra. Que desde otra carpeta no arranque es una deducción del `rpath`: no se ha probado.
- No hay preparación. La ROM, como en Windows:
  - la busca primero en la carpeta de datos y luego en la del programa (`src/pc/rom_checker.cpp`, l. 96-98);
  - la copia a `<datos>/baserom.us.z64` (l. 62-72);
  - también se puede arrastrar a la ventana.

### Partidas

- La carpeta de datos es `SDL_GetPrefPath("", "sm64coopdx")` (`src/pc/platform.c`, l. 298-328; `src/pc/pc_main.c`, l. 526). En Linux es `~/.local/share/sm64coopdx` (`docs/lua/lua.md`, l. 3-9). También prueba `sm64ex-coop`, como en Windows.
- Para el launcher eso es `{local}`, no `{appdata}`: en Linux, `{appdata}` es `~/.config` (`src/main/platformcore.ts`, l. 21-34). Con la entrada de hoy, las copias mirarían en `~/.config/sm64coopdx` y saldrían vacías (`src/main/saves.ts`, l. 83-96).
- Hace falta `linux.saves`:

  | Posición | PC (`saves`) | Linux | Tipo |
  |---|---|---|---|
  | 0 | `{appdata}/sm64coopdx/sm64_save_file.bin` | `{local}/sm64coopdx/sm64_save_file.bin` | fichero, mismo nombre |
  | 1 | `{appdata}/sm64coopdx/sav` | `{local}/sm64coopdx/sav` | carpeta |

- Los ficheros son los mismos.
  - La partida es la misma EEPROM de 512 bytes, escrita con el mismo código y en el mismo orden de bytes (x86).
  - Los `.sav` se leen con fin de línea de Windows o de Linux (ver «Partida compartida con Android»).
  - Pasan tal cual entre Windows, Linux y el móvil.

### Ajustes, mods y logros

- `sm64config.txt`, `mods/`, `dynos/packs/`, `palettes/` y `sav/` van en la misma carpeta de datos.
- Las carpetas del catálogo usan `{appdata}`. En Linux van con `{local}`, en `linux.manifest.folders`: `data`, `mods` y `dynos`.
- Renderizador: en Linux solo hay OpenGL.
  - `--backend` solo existe en Windows (`cliopts.c`, l. 124-131; `pc_main.c`, l. 219-249). En Linux no hace nada.
  - Se esconde con `{ "id": "backend", "choices": [] }`.
- Los argumentos de ventana, intros y Discord valen en Linux (`cliopts.c`, l. 80-110).
- Logros: los del launcher, de la misma partida (`~/.local/share/sm64coopdx`).

### Requisitos y problemas

- Usa las bibliotecas del sistema: SDL2, libGL, libcurl y zlib (`Makefile`, l. 736, 755, 856 y 862). La de Discord va en el zip. GLEW solo se usa en Windows y en Mac (l. 727 y 733).
- glibc: se compila en Ubuntu 22.04, así que seguramente pide la 2.35 o una más nueva. No se ha leído el binario (aviso de antivirus).
- Los errores salen en una ventana de SDL (`platform.c`, l. 386-391): no hace falta `zenity`.
- Issues abiertos de Linux:
  - #1105: no arranca en algunas distribuciones (Mint 22.2, Fedora 44) por un error al compilar un shader de OpenGL; en Kubuntu 26.04 va. Un responsable lo achaca a publicar el binario suelto, sin AppImage ni Flatpak (2026-10-11);
  - #1369: con MSAA 16x, «opengl version 0»;
  - #698: no puede ser anfitrión con IPv6 apagado en el kernel (Arch);
  - #1112 y #1440: piden Flathub y RetroDECK.
- Proton: no hace falta.

### Fuentes (Linux)

- Inspección: `node scripts/inspect-repo.mjs coop-deluxe/sm64coopdx --linux` (lista de releases; con aviso de antivirus no lee los ficheros).
- Código en la etiqueta `v1.5.1`: `.github/workflows/build-coop.yaml`, `Makefile`, `src/pc/platform.c`, `pc_main.c`, `cliopts.c`, `configfile.c`, `rom_checker.cpp`, `utils/misc.c`, `djui/djui_panel_misc.c` y `djui/djui_panel_controls.c`; `docs/lua/lua.md`.
- Issues abiertos #1105, #1369, #698, #1112 y #1440 (consultados el 2026-12-18).
- Launcher: `src/main/platformcore.ts`, `manifest.ts` (`resolveProgram`, `findExecutables`), `launcher.ts`, `saves.ts` (`saveTargets`), `config.ts` y `manifestmerge.ts`.

### Qué hace ya el launcher en Linux y qué falta

- Ya: elige el zip, lo descomprime y lo abre desde su carpeta (lo necesita la biblioteca de Discord), con `--skip-update-check`.
- Hecho (2026-12-19), en la entrada `linux`: `exe` y `saves`; las carpetas en `{local}`; el renderizador escondido; una `note` con las bibliotecas del sistema; y el aviso del código 127, que da el cargador de Linux si falta una biblioteca.
- Sin probar en un Linux de verdad: no se ha abierto el juego.
