# Pokémon Pokopia · Recompia

- Repositorio: Dittobyte/Recompia · Licencia: GPL-3.0 · Inspeccionado: 2026-12-05
- Última release: v0.23.1 (2026-12-05) · Fichero de Windows: `Recompia-0.23.1-windows-x64.zip` (199 134 921 bytes, SHA-256 `4662c6c3bc52982a7c239f4596c06411e9c2acb721d12fe412da89aad8a75e9b`; 8099 ficheros, 509,9 MB descomprimido, todo dentro de `Recompia-0.23.1/`) · `asset`: `^Recompia-.*-windows-x64\.zip$` (ya está en el catálogo)
- Manifiesto (`recomplauncher.json`): sí, en el primer nivel del zip (en el repositorio, `game-build/release_b/recomplauncher.json`). El catálogo ya pone `exe`, `saves`, `requires`, `tags`, Discord y `console: switch2`.

## Qué pone el jugador

- `game` (obligatorio, fichero `.nup`): «Your own dump of the game for Nintendo Switch 2, version 2.0.1a (update 655360), as one decrypted .nup file.» `check: {"nup_build_id": "76a489f3bd3642fa5e18bd83d32c98bacc5f7d0e"}`. Title ID `0400A3A01EE4C000` (README).
- `dlc1` (opcional, `role: dlc`, `.nsp`): «Optional: the decrypted add-on (DLC) .nsp.» Va a `[fs] aoc_dir` de `pkp.ini` (si no hay, `{install}\aoc`, que se escribe ahí), en `<aoc>\<id>\romfs` (`nsp.rs`, `import_dlc`).
- La orden admite más que el manifiesto: `--dump=` acepta `.nup`, `.nx` o una carpeta (`base` + `updates/<versión>`, o `exefs` + `romfs`) (`docs/command-line.md`, `cli.rs`). Un paquete se desempaqueta en `{install}\nup_dump`, y la elección se guarda en `%APPDATA%\org.pkp-recomp.launcher\launcher.json` (README).
- El paso comprueba (`pkp_build.py`, `verify`): que `exefs/main` sea un NSO descifrado, su build ID (offset 0x40), los ficheros recortados por copiarse en modo texto y el SHA-256 de cada fichero de `exefs` frente a la 2.0.1a.

## Preparación (build)

- Orden: `Recompia.exe --set-up --dump={input:game} --dlc={input:dlc1}` («Builds the game and its shaders from your dump»). Uso: `--set-up [--game <dir>] [--dump=<.nup/.nx file or dump folder>] [--dlc=<.nsp file>]`. Una opción vacía, repetida o desconocida da código 2 y `Usage: Recompia --set-up …` (`cli.rs`, `parse_install`).
- Formato (`cli_progress.rs`): `progress {:.2} <texto>`, con un porcentaje entero que nunca retrocede. Imprime al subir el porcentaje o al cambiar el texto, y repite la última línea tras 3 minutos de silencio («RecompLauncher stops a step that has printed nothing for an hour»).
  - Empieza con `progress 0.00 Checking setup options...` y acaba con `progress 1.00 Setup finished.` (código 0).
  - Fallo: `Setup failed: <motivo en una línea>` por stdout y código 1. Una pausa también sale así: «Setup paused. Set up again continues where it stopped.».
- Tramos de la barra (`WEIGHTS`) y lo que se imprime en cada uno en Windows (`cli.rs`, `setup_run.rs`, `pkp_build.py`, `shaders.rs`):

| Tramo | Fase | Texto |
|---|---|---|
| 0–0,10 | import | `Unpacking your game files...` (sólo con `--dump=` de un paquete), `Checking your game files...` |
| 0,10–0,13 | dlc | `Unpacking the add-on (DLC)...`, `Add-on (DLC) added: <ids>.` |
| 0,13–0,24 | check, tools | `Checking the setup tools...` (tools no imprime nada en Windows: las herramientas van en el zip, `host_tools.rs`) |
| 0,24–0,26 | verify | `Checking your game files: <fichero>`, `Game files match 2.0.1a` |
| 0,26–0,39 | lift | `Checking the mods' hook points`, `Translating the game code: <módulo> (k of n)[, <pasada>]`, `Game code translated` o `Game code unchanged` |
| 0,39–0,62 | compile | `Compiling: <hechos> of <total>` |
| 0,62–0,65 | link, finish | `Linking pkp.exe`, `pkp.exe built`, `Removing the build files`, `pkp.exe is ready (<s> s)` |
| 0,65–0,77 | extract, recheck | `Finding the game's shaders in your game files...`, `Scanning game files: d of t`, `Checking the shaders an earlier version translated...` (y `: d of t`) |
| 0,77–0,95 | translate | `Translating shaders: d of t`; al acabar, `Cleaning up...` (sigue en 0,95) |
| 0,95–0,99 | linkdata, warmup | los textos de extract y translate; luego `Running the game once in the background to collect the shaders it builds while it runs (about 60 s)...` o `Checking the shaders the game builds while it runs...` |

- `--set-up` usa las opciones de la ventana guardadas en `launcher.json`, sin poder cambiarlas desde la orden (`gamebuild.rs`, `setup_run.rs`):
  - `optimized_build`, apagada por defecto: añade `Optimized build: … (step 1|2|3 of 3)` entre 0,26 y 0,65. El paso 2 juega una sesión automática con una copia de la partida, y la primera vez tarda unas 2,5 veces más (CHANGELOG).
  - `tune_cpu`, `gentle_build` («Use fewer cores») y `loose_shaders`.
- El calentamiento es `pkp.exe --headless --max-seconds 60` (`shaders.rs`): un hijo del paso, no un testigo.
- Duración (README): unos 7 minutos de compilación y de 1 a 2 horas de shaders la primera vez. Tras una versión que cambia el código, «from a few minutes to an hour». Los pesos no siguen el tiempo: la compilación (23 %) dura minutos y los shaders (18 %), horas.
- «Ya construido»: nunca imprime `Already built` (`setup_run.rs`, `run_windows`). Con `pkp.exe` al día (`gamebuild::is_built`) salta la compilación y no reescribe `build/done.json`; con la caché completa y de este romfs, salta los shaders. `linkdata` sale enseguida si ya tiene su marca, y `warmup` corre siempre.
- `done`: `{install}/build/done.json` (lo escribe `pkp_build.py` al final, con `exe_sha256`, los tiempos y la fecha) y `{install}/shader_cache/spirv/results.tsv`. `keeps_copy: true`: sin `--dump=` usa la elección guardada («RecompLauncher runs it so after the player has deleted the package», `cli.rs`).
- Errores que conviene reconocer (`pkp_build.py`, `cli.rs`, `setup_run.rs`):
  - De la copia: «Choose a .nup or .nx game package or a dump folder. X is not one of these.» · «Choose your game files in the launcher or pass their path with --dump=.» · «Choose usable game files first. …» · «Choose the decrypted add-on (DLC) .nsp file. X is not a file.»
  - De la versión: «exefs/main is not a decrypted NSO. …» · «These game files are from an older version. Update the game on your Switch 2 to 2.0.1a, then dump again.» · «This is a different version of the game (main build ID …)» · «exefs/X is N bytes shorter than its own header says: the dump was copied in text mode…»
  - Del PC: «Translating X stopped: one of its worker processes ended abruptly (out of memory, or a crash of an unstable CPU: Intel 13th/14th generation CPUs need the BIOS with Intel's microcode fix)…» · «Another Set up is building this game folder already (process N).»
- Requisitos:
  - `system` del manifiesto: Windows 10 y Vulkan 1.3.
  - README: Windows 10/11; unos 14 GB libres con los shaders empaquetados (por defecto) o 31 GB sueltos (los shaders sueltos ocupan unos 26 GB); BIOS al día en los Intel de 13.ª y 14.ª generación.
  - Smart App Control apagado: «The game (pkp.exe) is compiled on your own PC during setup, so it can never carry a signature».
  - Mínimos de CPU, RAM y GPU: no encontrado. El paso comprueba el espacio, Vulkan, la memoria y el procesador.

## Partidas

- `saves`: `{install}/save` (manifiesto y catálogo). Es el `[fs] save_dir` que Set up escribe en `pkp.ini` si está vacío (`settings.rs`, `ensure_play_paths`: «relative: the saves move with the folder»). Si se quedara vacío, el juego usaría `%APPDATA%\PokopiaRecompPC\save`. `NXRT_FS_SAVE_DIR` y Settings > Save folder lo cambian.
- Dentro, una clave por perfil: `save\account\<clave>\` (la partida, con `B00`, `G00` y `S00`) y `save\account\<clave>.meta`. Lo que está a medio escribir no se copia: `<clave>.commit`, `<clave>.journal.<pid>`, `<clave>.work.<n>` (`savebackup.rs`).
- Perfiles (`profile_store.rs`): `{install}\profiles.json` (versión 2) y `{install}\profiles\<id>\{profile.json, controls.ini, player.ini}`.
- Cooperativo (`coop.rs`, `coop_save.rs`): `{install}\coop-saves\<id>\`, junto a la carpeta de partidas, con `coop.marker`, `coop.json`, `account\…` y `stamp.json`.
- Copias propias (`docs/save-backups.md`): `{install}\save-backups\<cuenta>\<aaaammdd-hhmmss>-<tipo>\`, según `[backup]` en `pkp.ini` (`interval_minutes` 0 = no, `keep` 10, `on_exit` 1). Las hace Jugar, en la ventana y con `--play` (`play_run.rs`).
- La cuenta de Cloud Islands está fuera de la carpeta del juego (`%LOCALAPPDATA%\PokopiaLauncher`, `docs/cloud-island/README.md`): no se copia.
- **Copias del launcher** (manifiesto integrado del catálogo): `save` y, con `saves_add`, también `coop-saves`, `profiles.json` y `profiles`. Se quedan fuera lo que está a medio escribir (`*.commit`, `*.journal.*` y `*.work.*`) y `coop-uid.txt` y `uuid-backup`, que son de cada equipo (`saves_exclude`).
- **Compartidas con Android** (`crossSave` de `recompia-android`): `save` (posición 0) y `coop-saves` (posición 1). Los perfiles son solo del PC, y restaurar en el PC una copia del móvil no los vacía. Detalle en [android/recompia-android.md](android/recompia-android.md).

## Ajustes

- `config`: `main` = `{install}/controls.ini` y `game` = `{install}/pkp.ini`, los dos con `if`. `pkp.ini` lo crea Set up; `controls.ini`, el juego (F1).
- En el manifiesto hay 25 ajustes, todos con `choices`:
  - Display: `window_mode`, `aspect`, `keep_aspect`, `vsync`, `fps_show`;
  - Graphics: `upscale_mode`, `upscale_quality`, `uniform_snapshot`;
  - Audio: `mute_unfocused`;
  - Controls: `invert_x`, `invert_y`, `prompt_style`;
  - Gameplay, 13 claves de `[pkp]`: `jump_momentum`, `camera_aim`, `camera_aim_reach`, `inventory_sort`, `inventory_autosort`, `box_tabs`, `box_tab_pages`, `big_box_tabs`, `craft_search`, `save_now`, `item_editor`, `pokemon_cap_50`, `pokemon_cap_limit`.
- Ámbito `player` (`runtime/docs/CONFIG.md`): las 13 de Gameplay, `pkp/online_events`, `mouse/invert_x`, `mouse/invert_y` y `prompts/style`. Con perfiles, `[play] player_ini` y `player_controls` de `pkp.ini` apuntan a `profiles\<id>\player.ini` y `controls.ini`, y lo que esos ficheros dicen gana a `pkp.ini`.
- Fuera del manifiesto:
  - `[time] event_preset` (`off`, `hoppip`, `copycat`, `bulbasaur`, `sableye`). Es «launcher only»: en cada Jugar pone `NXRT_TIME_CLOCK_OFFSET` y `NXRT_TIME_CLOCK_SCOPE=all` sólo para `pkp.exe` (`events.rs`, `play_run.rs`).
  - `pkp/online_events` (1): «Nothing is sent: online services still fail».
  - `[fs] romfs_mod` y `[backup]`.
- Escalado (README): FSR 1 y NVIDIA Image Scaling van bien; FSR 3 y DLSS/DLAA «don't look good yet… Leave them off for now».
- DLSS necesita `nvngx_dlss.dll`, que no va en el zip por su licencia (`dlss.rs`, `fetch_dlss.py`). La ventana enseña la licencia y luego ejecuta `tools\python\python.exe -I -B tools\build\fetch_dlss.py --dir upscalers\streamline`, que lo baja de `https://raw.githubusercontent.com/NVIDIA/DLSS/v310.9.16/lib/Windows_x86_64/rel/nvngx_dlss.dll` (58 956 912 bytes, SHA-256 `d00b5b0ab29c3ca101b70c3a5ecb3a01b7ef33766a3383a28a18623083e6123e`).

## Mods

- Modtopia (`mods.rs`): los mods van en `{install}\mods\`, con `modtopia.toml` y `.modtopia\`; sus ajustes, en `{install}\config\<id>.toml`. El código de un mod necesita el sí del jugador.
  - Recompia escribe el plan de enganches `mods\.modtopia\hooks.tsv` antes de Jugar, antes de Set up y tras cada cambio.
  - Si un mod pide puntos que `pkp.exe` no tiene, hay que repetir Set up.
- Mod de romfs: `[fs] romfs_mod` en `pkp.ini` (README, «Mods and translations»). Es una carpeta con la forma del `romfs` (con `LD_C0_R.BIN`). No valen los mods que cambian shaders.
- La 0.23.1 añade la pestaña «Native mods», con las mismas casillas que Settings > Gameplay.

## Logros

- Community Achievements, un mod de Modtopia (`achievements.rs`). La ventana usa la lista que trae, el `earned.tsv` del mod y los recuentos de `https://achievements.pokopia-native.workers.dev/api/stats`.
- Nuestro launcher ya los lee de `{install}\config\community_achievements\accounts\<perfil>\achievements.json` (`src/main/achievements.ts`).

## Extras

- `Recompia.exe --play [--profile <nombre>]` juega sin la ventana, con las comprobaciones de Jugar: evento, shaders pendientes, sus copias y Discord (`play_run.rs`). Devuelve el código del juego, o 1 si no arranca. Sólo la presencia en línea y minimizar la ventana se quedan fuera (`play.rs`).
- Link Play: visitas en red local o por internet, con juego cruzado con pokopia-native, y relé propio `Recompia.exe --host` en el puerto 47610. Cooperativo («Recompia: Co-op») por relé, con invitaciones `XXX-XXX` (6 h) o `PKCOOP1.` (README, `docs/link-play.md`).
- La ventana trae además Cloud Islands (experimental, con cuenta), importación desde Eden o Ryujinx, el editor PokoHex, temas, «Add to Steam» (un acceso por perfil) y presencia en Discord y en línea.
- También gestiona Zonith y Crest, dos juegos más de Dittobyte (`zonith.rs`, `crest.rs`). Crest se maneja sin ventana con `--status`, `--prepare --json` y `--describe-settings` (según su `docs/HOSTING.md`). Son candidatos al catálogo, sin inspeccionar.
- Con `RECOMPLAUNCHER=1` no se actualiza sola, y su carpeta es la del juego (`managed.rs`, `paths.rs`). Registros: `{install}\pkp.log`, `setup.log`; tras un cierre, `pkp_crash.txt`, `pkp_freeze.txt` o `pkp_fatal.txt`.
- Enlaces: Discord https://discord.gg/VyRcUUQNKH (ya en el catálogo) · https://github.com/Dittobyte/modtopia · https://github.com/xFractals/pokopia-native.
- Issues abiertas (68):
  - preparación: #1190 (Set up parado en el 22 %), #1186 (zlib de llvm-profdata), #675 (reanudar a mano los shaders), #1147 (ocultar mensajes de shaders);
  - cómo se lanza: #1159 (menú en el juego para que RecompLauncher lo arranque directamente), #1146 (dónde va el DLC), #642 (ajustes por usuario);
  - gráficos y cierres: #988 (cierre −1073740791), #959 y #976 (parpadeo con DLSS), #736 (menú HDR10 invisible);
  - mods: #879 (`mod.toml` 2.0.1a frente a 2.0.1).

## Lo que la ventana de Recompia hace y nuestro launcher no

| Ventana de Recompia | Nuestro launcher hoy |
|---|---|
| Set up con pausa, «Use fewer cores», compilación optimizada, «Tune for this CPU», shaders empaquetados o sueltos | `--set-up` con barra real; esas opciones salen de `launcher.json` y no se ven |
| Jugar: evento, shaders pendientes, copias, Discord | Jugar abre la ventana; con el parche, también «Jugar directamente» (`--play`) |
| Perfiles: partida y ajustes por jugador, `--profile` | Copia todo `save` (con el parche, también `profiles`); escribe los ajustes de jugador sólo en `pkp.ini` y `controls.ini` |
| Mods (Modtopia, hub, votos) y Logros | Pestañas Mods y Logros: sí |
| Link Play, cooperativo, Cloud Islands | No: desde la ventana |
| Copias por tiempo, importación desde emuladores, PokoHex | Copia local y en GitHub privado al cerrar; lo demás, no |
| DLSS con licencia, temas, «Add to Steam», presencia en línea | No |

## Qué debe hacer el launcher

Revisado el 2026-12-05 a las 22:50. Ya funciona con este juego:
- Barra real, texto de paso y `done`; el latido de 3 minutos evita la regla de una hora.
- «Ya construido»: `done.json` existe y no queda nada vivo, así que el juego queda preparado (`launcher.ts`, l. 603–616).
- Reconstrucción sin copia (`keeps_copy`, `folders.game` = `{install}/nup_dump`): no pasa `--dump=` ni repite el mismo `--dlc=` (`Dialogs.tsx`, `partOfCopy`; `launcher.ts`, l. 293–306).
- Mods (Modtopia), Logros y `RECOMPLAUNCHER=1`.

Pendiente, por prioridad:

1. Parche de catálogo (abajo):
   - 29 textos de paso;
   - una etiqueta que avisa de las 1–2 h de shaders, porque mientras compila la estimación lineal se queda corta;
   - 5 reglas `wrong_input` y `exit_codes` 1 y 2;
   - `saves_add` (perfiles y cooperativo) y `saves_exclude` (ficheros a medio escribir);
   - ayuda en `upscale_mode`;
   - los ajustes `event_preset`, `online_events` y «Al pulsar Jugar» (`in: "args"`: ventana o `--play`).
2. Ajustes de jugador con perfiles: si `pkp.ini` tiene valor en `[play] player_ini` o `player_controls`, leer y escribir las 17 claves de ámbito `player` en ese fichero. Hoy el launcher cambia `pkp.ini` y el valor de `player.ini` gana sin avisar.
3. Partidas: leer `[fs] save_dir` de `pkp.ini` (relativa a `{install}` o absoluta) en vez de dar por hecho `{install}/save`. `coop-saves` va a su lado.
4. Perfil al jugar directamente: leer `{install}\profiles.json` (`order`, y los nombres de `profiles\<id>\profile.json`) y añadir `--profile <nombre>`. Para eso los ajustes `args` necesitan opciones calculadas al momento; hoy son fijas.
5. Mods de código: tras activar o quitar uno en nuestra pestaña, avisar de que quizá haga falta «Preparar otra vez». Recompia lo sabe por `hooks.tsv`; nosotros no calculamos el plan.
6. DLC sin la copia: Recompia lo admite (`--dlc=` sin `--dump=` usa la elección guardada, `cli.rs`), pero `launcher.ts` (l. 304–305) pide también la copia. Permitirlo por juego.
7. `check.nup_build_id` con `.nup`: leerlo obliga a abrir el paquete; mientras tanto basta la regla de versión. `system` no se aplica en ningún juego.
8. DLSS (baja; «Leave them off for now»): una acción `run` con `tools\python\python.exe` y `fetch_dlss.py`, sólo tras enseñar y aceptar la licencia de NVIDIA. `RLAction` aún no tiene licencia.
9. Detalle: `GROUP_LABELS` (`GameSheet.tsx`) no traduce `Gameplay` (13 ajustes).

```json
{
  "manifest": {
    "saves_add": ["{install}/coop-saves", "{install}/profiles.json", "{install}/profiles"],
    "saves_exclude": ["*.commit", "*.journal.*", "*.work.*"],
    "prepare": {
      "label": "Compilando el juego (unos 7 minutos) y traduciendo sus shaders (de 1 a 2 horas la primera vez)",
      "texts": {
        "Checking setup options": "Comprobando las opciones…",
        "Unpacking your game files": "Desempaquetando tus archivos del juego…",
        "Checking your game files": "Comprobando tus archivos del juego…",
        "Unpacking the add-on (DLC)": "Desempaquetando el DLC…",
        "/^Add-on \\(DLC\\) added: (.*?)\\.?$/": "DLC añadido: $1",
        "Checking the setup tools": "Comprobando las herramientas…",
        "/^Checking your game files: (.+)$/": "Comprobando tus archivos del juego: $1",
        "/^Game files match (.+)$/": "Tus archivos coinciden con la versión $1",
        "Checking the mods' hook points": "Comprobando los puntos de enganche de los mods",
        "/^Translating the game code: (.+?) \\((\\d+) of (\\d+)\\).*$/": "Traduciendo el código del juego: $1 ($2 de $3)",
        "Game code translated": "Código del juego traducido",
        "Game code unchanged": "El código del juego no ha cambiado",
        "/^Compiling: (\\d+) of (\\d+)$/": "Compilando: $1 de $2",
        "/^Linking (.+)$/": "Enlazando $1",
        "/^(\\S+) built$/": "$1 compilado",
        "Removing the build files": "Borrando los archivos de compilación",
        "/^(\\S+) is ready \\((\\d+) s\\)$/": "$1 listo ($2 s)",
        "Optimized build: building the test version (step 1 of 3)": "Compilación optimizada: compilando la versión de prueba (paso 1 de 3)",
        "Optimized build: playing a short automatic session (step 2 of 3)": "Compilación optimizada: jugando una sesión automática corta con una copia de tu partida (paso 2 de 3)",
        "Optimized build: building with the profile (step 3 of 3)": "Compilación optimizada: compilando con el perfil (paso 3 de 3)",
        "Finding the game's shaders in your game files": "Buscando los shaders en tus archivos del juego…",
        "/^Scanning game files: (\\d+) of (\\d+)$/": "Revisando archivos del juego: $1 de $2",
        "Checking the shaders an earlier version translated": "Revisando los shaders de una versión anterior…",
        "/^Checking the shaders an earlier version translated: (\\d+) of (\\d+)$/": "Revisando los shaders de una versión anterior: $1 de $2",
        "/^Translating shaders: (\\d+) of (\\d+)$/": "Traduciendo shaders: $1 de $2",
        "Cleaning up": "Recogiendo los ficheros temporales…",
        "/^Running the game once in the background.*about (\\d+) s.*$/": "Ejecutando el juego una vez en segundo plano para recoger shaders (unos $1 s)…",
        "Checking the shaders the game builds while it runs": "Comprobando los shaders que crea el juego al ejecutarse…",
        "Setup finished": "Preparación terminada"
      },
      "wrong_input": [
        { "match": "These game files are from an older version|This is a different version of the game|does not match the supported", "input": "game", "reason": "Ese volcado no es la versión 2.0.1a (update 655360): actualiza el juego en tu Switch 2 y vuelve a volcarlo." },
        { "match": "is not a decrypted NSO", "input": "game", "reason": "Ese volcado no está descifrado: elige el .nup descifrado con tus propias claves." },
        { "match": "copied in text mode", "input": "game", "reason": "El volcado está dañado (se copió en modo texto): vuelve a copiarlo." },
        { "match": "Choose a \\.nup or \\.nx game package|Choose your game files in the launcher|Choose usable game files first", "input": "game", "reason": "Elige el .nup descifrado del juego (la copia desempaquetada de nup_dump ya no está o no vale)." },
        { "match": "Choose the decrypted add-on", "input": "dlc1", "reason": "Elige el .nsp descifrado del DLC." }
      ],
      "exit_codes": { "1": "La preparación no ha terminado: el motivo está en la línea «Setup failed: …». Si dice «Setup paused», al preparar otra vez sigue donde se quedó.", "2": "Recompia no ha entendido una opción de la orden (--set-up, --dump=, --dlc=): lo dice la línea anterior a «Usage»." }
    },
    "settings": [
      { "id": "upscale_mode", "help": "FSR 3, DLSS y DLAA aún no se ven bien (README de Recompia): mejor dejarlos apagados. DLSS y DLAA necesitan una NVIDIA RTX y el fichero nvngx_dlss.dll, que se descarga aparte desde la página Game files de la ventana de Recompia." },
      { "id": "event_preset", "label": "Evento activo", "group": "Gameplay", "in": "game", "help": "Al pulsar Jugar en la ventana de Recompia, el reloj del juego se pone en la fecha de ese evento (2026, a las 9:00) sólo para esa partida; el reloj normal no cambia.", "defaults": { "time/event_preset": "off" }, "choices": [ { "label": "Ninguno", "set": { "time/event_preset": "off" } }, { "label": "Hoppip (12 mar 2026)", "set": { "time/event_preset": "hoppip" } }, { "label": "Copycat (2 abr 2026)", "set": { "time/event_preset": "copycat" } }, { "label": "Bulbasaur (21 abr 2026)", "set": { "time/event_preset": "bulbasaur" } }, { "label": "Sableye (1 may 2026)", "set": { "time/event_preset": "sableye" } } ] },
      { "id": "online_events", "label": "Eventos que piden conexión", "group": "Gameplay", "in": "game", "help": "El juego cree que tiene internet para que empiecen eventos como Apples to Applin. No se envía nada y los servicios en línea siguen sin funcionar. Cuenta desde el siguiente arranque.", "defaults": { "pkp/online_events": "1" }, "choices": [ { "label": "No", "set": { "pkp/online_events": "0" } }, { "label": "Sí", "set": { "pkp/online_events": "1" } } ] },
      { "id": "play_mode", "label": "Al pulsar Jugar", "group": "Inicio", "in": "args", "help": "Directamente: Recompia.exe --play arranca el juego con tus mods y el perfil activo, con las mismas comprobaciones que su Jugar (evento activo, shaders pendientes, sus copias de seguridad), y el launcher sabe cuándo terminas. Link Play, el cooperativo, cambiar de perfil y el resto de páginas siguen en la ventana.", "choices": [ { "label": "Abrir la ventana de Recompia", "args": [] }, { "label": "Jugar directamente", "args": ["--play"] } ] }
    ]
  }
}
```

Comprobación: es JSON válido y se ha unido al manifiesto real con una copia de `mergeManifest`. Quedan 28 ajustes, y `upscale_mode` conserva su etiqueta y sus 7 opciones. Los 29 textos se han probado con una copia de `makeTranslator` sobre 31 líneas reales, sin ninguno sin traducir, y las 5 reglas sobre los errores de arriba.

## Qué hace ya el launcher y qué falta

Hecho:

- **Parche aplicado en el catálogo.**
  - 31 textos de paso, comprobados con las líneas de una preparación real del 5/12. Incluye «Setup failed» y «Setup paused».
  - 5 reglas `wrong_input` y `exit_codes` 1 y 2.
  - `saves_add` (perfiles y cooperativo) y `saves_exclude` (ficheros a medio escribir).
  - Ayuda en `upscale_mode`, y los ajustes «Evento activo», «Eventos que piden conexión» y «Al pulsar Jugar» (ventana o `--play`).
- **Estimación de tiempo honesta** (`prepare.eta_span: [0.77, 0.95]`).
  - Mientras compila no se muestra, porque esa parte de la barra no sigue el tiempo.
  - En los shaders se estima entre saltos enteros de la barra y hasta el 0,95: en la prueba dio 73 min cuando quedaban 75.
- **«Tiempo en este paso»** junto al texto del paso a partir del primer minuto: en las horas de shaders es lo que dice que sigue vivo.
- **El grupo `Gameplay`** sale como «Juego».

Falta:

- **Ajustes de jugador con perfiles** (prioridad media).
  - Cuando `pkp.ini` tenga `[play] player_ini` o `player_controls`, las 17 claves de jugador hay que escribirlas en ese fichero.
  - Motivo: las rutas de `config` son fijas y esta sale de otro fichero de ajustes.
  - Hoy no afecta: en la instalación del jugador no hay `profiles.json` ni `[play]`.
- **`[fs] save_dir`** (prioridad baja): leerlo en vez de dar por hecho `{install}/save`. Hoy coincide (`save_dir = save`).
- **Perfil al jugar directamente** (prioridad baja): `--profile <nombre>`.
  - Motivo: los ajustes `args` tienen opciones fijas; hacen falta opciones calculadas al momento.
- **Aviso de reconstruir tras activar o quitar un mod de código** (prioridad media).
  - Motivo: Recompia lo sabe por `hooks.tsv`; el launcher no calcula el plan de enganches.
- **Añadir el DLC sin la copia** (prioridad baja): Recompia lo admite, pero el launcher pide también la copia en todos los juegos. Falta una opción por juego.
- **`check.nup_build_id` con `.nup`** (prioridad baja): ya se lee en carpetas. En un `.nup` hay que abrir el paquete; mientras tanto, la regla de versión marca la copia equivocada.
- **DLSS** (prioridad baja; el README pide dejarlo apagado): una acción con licencia. `RLAction` aún no tiene licencia.

## Fuentes

- https://github.com/Dittobyte/Recompia/tree/main/game-build/release_b: `recomplauncher.json`, `pkp_build.py`, `fetch_dlss.py`, `README.txt`
- https://github.com/Dittobyte/Recompia/tree/main/launcher/src-tauri/src: `cli.rs`, `cli_progress.rs`, `setup_run.rs`, `gamebuild.rs`, `shaders.rs`, `host.rs`, `host_tools.rs`, `nsp.rs`, `paths.rs`, `managed.rs`, `settings.rs`, `profile_store.rs`, `events.rs`, `savebackup.rs`, `coop.rs`, `coop_save.rs`, `saveedit.rs`, `play_run.rs`, `play.rs`, `mods.rs`, `achievements.rs`, `dlss.rs`, `online.rs`, `presence.rs`, `steam.rs`, `themes.rs`, `zonith.rs`, `crest.rs`
- https://github.com/Dittobyte/Recompia/blob/main/runtime/docs/CONFIG.md · runtime/docs/pkp_ini_schema.json · runtime/games/pkp/core/pkp_settings_table.h
- https://github.com/Dittobyte/Recompia/blob/main/README.md · docs/command-line.md · docs/save-backups.md · docs/link-play.md · docs/multiplayer/README.md · docs/cloud-island/README.md · PRIVACY.md · CHANGELOG.md
- https://github.com/Dittobyte/Recompia/releases/tag/v0.23.1 · https://github.com/Dittobyte/Recompia/issues (títulos consultados el 2026-12-05)
- Launcher a las 22:50: `src/main/launcher.ts` (`runPrepare`, `done`, `RLAction.run`), `src/main/config.ts` (`settingArgs`), `src/main/manifest.ts`, `src/main/build.ts` (`makeTranslator`, `estimate`), `src/main/achievements.ts`, `src/main/modtopia.ts`, `src/shared/types.ts`, `src/renderer/src/components/Dialogs.tsx` y `GameSheet.tsx`
