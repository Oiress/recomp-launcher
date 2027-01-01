# Super Mario Odyssey · Super Odyssey PC Recomp

- Repositorio: Simon3Sarkis/super-odyssey-pc-recomp · Licencia: MIT (texto de `LICENSE`, a nombre de Peiikai (LAS Recomp), Power Moon Recomp contributors y Super Odyssey PC Recomp contributors; GitHub la muestra como NOASSERTION) · Inspeccionado: 2026-12-05
- Última release: v1.2.4 (2026-12-05) · Fichero de Windows: `Super.Odyssey.PC.Recomp-1.2.4-windows.zip` (231 776 066 bytes; los otros dos son el AppImage de Linux y el `.dmg` de macOS) · `asset`: `^Super\.Odyssey\.PC\.Recomp-.*-windows\.zip$`
- Manifiesto (`recomplauncher.json`): sí

## Qué pone el jugador

- Un único input, `game`: la carpeta con `exefs/` y `romfs/` extraídos de su copia. Texto del manifiesto: versión 1.0.0, o 1.4.1 con la actualización ya aplicada (romfs completo). `check: {"file": "exefs/main"}`. Sin claves, sin firmware, sin DLC.
- NSP/XCI + `prod.keys` (+ NSP de la 1.4.1; NSZ/XCZ rechazados) sólo existe en el instalador de la ventana propia del juego: en `--prepare` nunca se rellenan `g_job_keys` ni `g_job_update` (`runtime/ui/setup.mm`).
- Lo que comprueba el paso (formato `<cabecera>: <pista>`): «No game files found there», «That folder holds a game file», «No access to that folder», «Wrong version of the game», «Game files incomplete» (falta `sdk`, falta `MovieData`, o el romfs ocupa menos de 4,5 GB: «Its romfs holds %.1f GB, the base game's holds 5.5 GB: this is probably an update's romfs. Choose the base game.»), «Not enough free space» (romfs + 6 GB).

## Preparación (build)

- Orden: `SuperOdysseyRecomp.exe --prepare --game=<carpeta>` (`runtime/main.c` acepta `--game <dir>` y `--game=<dir>`). Label: «Copying your game files and building the game code for this PC».
- Formato: `progress %.2f <paso>` (dos decimales) en la stdout original (`plat_parent_line`), desde un hilo que mira cada 250 ms y escribe cuando cambia el paso o la barra sube 0,01 o más. La barra del instalador (archivos 0–0,25, código 0,25–0,55) se divide entre 0,55: en lo impreso, archivos 0–0,45 y código 0,45–1.
- Pasos (texto literal): `Looking for the game files...`, `Copying the game code...`, `Writing the game data...`, `Writing the game data (checking every block)...`, `Writing the game data with the update (checking every block)...`, `Opening your game file...`, `Opening the update...`, `Copying the videos...`, `Reading the game code...`, `Recompiling the game code...`, `Finishing...`. Final: `progress 1.00 Ready to play`.
- Dentro de la compilación (`runtime/gamebuild.c`): fracción = 0,15 × generación + 0,8 × compilación; `Finishing...` desde 0,95 y luego el enlace. Trabajos = núcleos − 1, limitados por RAM − 2 GB; 3 reintentos si el antivirus bloquea el arranque del compilador (zig).
- Durante las fases largas: además de `progress`, el log del juego (`[setup] …`, `[gamebuild] …`) se reenvía a stderr cuando es una tubería, así que llegan muchas líneas sueltas.
- Sin `--game`: sin archivos, imprime `No game files yet: choose your extracted game (the folder with exefs and romfs).` y sale con 2; con archivos, modo «sólo código»: si `setup_ready` (exefs/main de Odyssey + `romfs.bin` o `romfs/StageData` + `odyssey_game.dll` cuyo `.id` = GAMELIB_ID + sufijo de CPU `-avx`/`-v2`/`-x64` + id de parches) imprime sólo `progress 1.00 Ready to play`; si no, recompila con la barra de 0 a 1.
- Con `--game` lo rehace todo siempre: borra y vuelve a copiar exefs y `MovieData`, reconstruye `romfs.bin` y recompila (reaprovecha los objetos de `.gamecache`).
- `done`: `{data}/setup-done.txt` (contiene la raíz de datos). Se escribe en cada ejecución correcta, sólo si `RECOMPLAUNCHER_DATA` está definido. Nunca imprime `progress 1 Already built`. No usa `wrong-input`.
- Fallo: una línea `<cabecera>: <pista>` y código 1. De la compilación: «The game code builder is missing», «The game code builder can't run» (zig dañado), «The game code didn't build» (antivirus: añadir exclusiones; o «Make sure there's about 2 GB free»). Otras: «That game file can't be used», «That update can't be used», «Reading the game file failed», «Setup didn't finish».
- Shaders: la CLI no los prepara (`g_cli`). El primer `--play` abre su página de inicio con una tarjeta de progreso, los prepara y el juego se reinicia solo (0.4.3: 44 s en un PC rápido, algo más de 3 min en Steam Deck).
- Duración: README «a few minutes» para el código y «several minutes» para los shaders; `docs/release-notes-0.4.7.md`: «a few minutes on a PC, about 15 minutes on a Steam Deck»; `docs/linux.md`: 20–25 min en Steam Deck. A eso se suma copiar unos 5,5 GB de romfs.
- `prepare.options`: ninguna. Requisitos (README): Windows 10/11 x64, AVX2 recomendado (sin él funciona, más lento), GPU con Vulkan 1.3, 8 GB de RAM (16 recomendados), unos 12 GB de disco. `system`: Windows 10 + Vulkan 1.3; Linux glibc 2.35.

## Partidas

- Raíz de datos (`runtime/paths.c`): con `RECOMPLAUNCHER_DATA`, `{data}` (= `{install}\recompdata`), salvo que ya exista `<carpeta del exe o la de data-folder.txt>\extracted\exefs\main` (instalación anterior).
- `saves` del manifiesto: `{data}/save`, `{install}/save`, `{local}/super-odyssey-pc-recomp/save` (vale la de la raíz activa; `folders.saves` elige con `if`).
- Dentro (`runtime/services/fs.c`): `save\save_<tipo>\` (uno por tipo de atributo de guardado) y `save\sdcard\`. Nombres de los ficheros: no encontrado.
- Resto de la raíz: `extracted\` (con `odyssey_game.dll`; unos 12 GB), `cache\` (shaders), `settings.ini`, `SuperOdysseyRecomp.log`, `mods\`, `smoo-servers.json`.
- Qué copiar: `save\` entero (pequeño). `settings.ini` ya va por `config`.

## Ajustes

- Fichero: `settings.ini` en la raíz de datos (misma lista de tres sitios que `saves`).
- En el manifiesto (11): `window_mode`, `vsync_mode`, `aspect`, `console_mode`, `resolution`, `antialias`, `shadow_quality`, `texture_detail`, `draw_distance`, `frame_rate`, `memory`.
- Útiles fuera del manifiesto (`runtime/settings.c`, l. 668–827): `upscale_method` (off/dlss/fsr3/fsr4/xess/fsr2), `dlss_mode` (off/dlaa/quality/balanced/performance), `dlss_preset` (default/k/l/m), `frame_gen` (off/fsr/dlss), `low_latency`, `hdr*`, `fov`, `motion_blur`, `ambient_occlusion` (off/medium/high), `bloom_quality`, `aniso`, `shader_preload`, `skip_intro`, `language` (auto, ja, en-US, es, fr, de, it, nl, ru, ko…), `menu_language`, `button_prompts`, `show_fps`, `performance_overlay`, `vibration`, `vibration_strength`, `switch2`, `amiibo`, `mute_unfocused`, `discord_presence`, `online`, `smoo_server`, `player_name`, `check_updates`, `config_at_start` y `mod_off` (repetible).
- «Super Odyssey Configuration.exe» (`runtime/platform/configure_launcher.c`): arranca `SuperOdysseyRecomp.exe --configure` y se cierra. `configure_run` abre sólo la página de ajustes, en una ventana «Super Odyssey Configuration», con todas las pestañas y «Restore defaults», sobre el mismo `settings.ini`. Sin `RECOMPLAUNCHER_DATA` toma la carpeta del exe como raíz: editaría otro `settings.ini`.

## Mods

- Dónde (`runtime/mods.h`): `{data}\mods\<Nombre>\romfs\...`; también `mods\romfs\` suelto, `mods\<Nombre>\atmosphere\contents\0100000000010000\romfs\` y `mods\contents\0100000000010000\<Nombre>\romfs\`.
- Prioridad: orden alfabético por nombre; si dos mods traen el mismo fichero, gana el primero.
- Activos por defecto. Los apagados son líneas `mod_off = <id>` en `settings.ini`, con `<id>` = su carpeta `romfs/` (o `exefs/`) relativa a `mods/`. Se aplican en el siguiente inicio. En el juego: F1 > Mods.
- Código: sólo `exefs/subsdk4` de mods conocidos (LibHakkun, SMOO-Plus) y con Online encendido; los parches IPS/`.pchtxt` cambian el id del código (hay que recompilar). El README («Known issues») aún dice que no admite mods de código: está desfasado frente a las notas de la 1.2.2.
- Traducción PT-BR (JumpManClub Brasil v1.1): descarga desde el juego, sólo tras confirmar.
- De dónde vienen: no hay hub propio; sirven los mods LayeredFS de emuladores. Integración con GameBanana u otro hub: no encontrado.

## Logros

- **El juego tiene los suyos desde hace poco, pero solo para RecompLauncher:** los manda por su canal, `RL_SESSION`, y no los guarda en ningún fichero (`docs/achievements.md`; `runtime/achievements.c` L3–15 y L344–356). Recibirlos pide un permiso por escrito que no tenemos (ver `CLAUDE.md`).
- **Los pone el launcher: 22**, en español, con la lista `smo` del catálogo: energilunas 6, viaje 3, récords 6 y armario y recuerdos 7. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher. Se han hecho con lo que guarda la partida, sin mirar la lista del juego.
  - Salen de `save\save_*\File?.bin`, que solo se lee (`src/main/savereaders/mario.ts`, `smo`): las energilunas, las monedas, los récords de la comba y del voleibol, los trajes, las gorras, los recuerdos y las pegatinas. Antes comprueba su suma de control.
  - Una energiluna triple cuenta como una.
  - El formato, de [universal-save-editor](https://github.com/Lucasifium/universal-save-editor): los datos, no su código.
- **Comprobado con partidas de verdad** de la consola, también completas, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`).

## Extras

- Online SMOO-Plus (`docs/smoo-plus.md`): apagado por defecto. Se activa en Mods > Online, con nombre de jugador y reinicio (recompila una vez con los hooks del mod). Sólo juego 1.0.0. Builds conocidas: SR-1.0.0 oficial (sólo Linux), fork SR-1.0.0 para el recomp (mitch030504/SMOO-Plus: Windows, Linux, macOS), 0.6.0-pre (sólo Linux). Servidores de `https://api.smoo.it/servers.json` (espejo `api2.smoo.it`), en caché en `<data>/smoo-servers.json`. Variables: `ODYSSEY_ONLINE`, `ODYSSEY_SMOO_SERVER`, `ODYSSEY_PLAYER_NAME`.
- Cappy a dos jugadores (`docs/TWO-PLAYER-CAPPY.md`): F1 > Controls > Cappy controller y «Two Players» en el menú de pausa.
- Actividad de Discord (apagada), actualizador propio (F1 > Updates; el manifiesto lo apaga con `ODYSSEY_NO_UPDATE_CHECK=1`), mandos de Switch 2 por Bluetooth (`switch2 = 1`), movimiento DSU, HDR, overlay de rendimiento, volcado de fotograma con F9, informe de cierre con botón Copy.
- Enlaces: Discord y wiki no encontrados.
- Issues abiertas (35). Preparación y cierres: #246 (código −805306369, etiqueta setup), #244 (compilación bloqueada por el antivirus; arreglo en 1.2.3 sin confirmar). Intel UHD: #163, #199, #214, #220, #234. AMD: #245, #203. Otros: #238 (RADV en 1.4.1), #235 (sin texto), #217, #187, #183, #166, #209, #124. Peticiones: #248 (menú en español latinoamericano), #182 (.nsz/.xcz), #157.

## Qué debe hacer el launcher

Ya resuelto en el launcher (revisado el 2026-12-05 a las 22:50): en una reconstrucción el diálogo ya no rellena `game` (`Dialogs.tsx`, `partOfCopy`), así que no se pasa `--game=` y Odyssey sólo recompila el código o responde `Ready to play` al momento. También aplica `check.file` (`exefs/main`), al reconstruir sólo pide 1 GB libre, y el «done» siempre se reescribe. Queda pendiente:

1. Parche de catálogo (abajo). Con él se añaden el `asset`, los pasos en español y el aviso de los shaders del primer Jugar. Los fallos de carpeta o de versión marcan el input `game`; la regla de `Game files incomplete` cubre también el romfs de una actualización (menos de 4,5 GB). Además añade 8 ajustes que el manifiesto no trae. El escalado escribe a la vez `upscale_method` y `temporal_backend`, porque el juego lee el método de las dos claves (`runtime/settings.c`, l. 501–502 y 732). Y trae la acción «Configuración del juego» (ver punto 3).
2. Pestaña Mods para este formato: listar `{data}\mods` en sus cuatro formas. El interruptor añade o quita `mod_off = <carpeta romfs relativa a mods>` en `settings.ini`. Hace falta tratar `mod_off` como lista (añadir o quitar una línea concreta): hoy `lineSet` (`src/main/config.ts`, l. 68–72) pone el mismo valor en todas las líneas de la clave, lo que con varios mods apagados los dejaría todos iguales. La prioridad es el orden alfabético. Hoy la pestaña sólo existe para Modtopia (`mods.ts`).
3. Acción «Configuración del juego»: ya se puede hacer con el parche, porque el launcher acaba de ganar `RLAction.run` (`src/shared/types.ts`; `launcher.ts`, l. 238–271). Sin `program` usa el de `start`, sus `args` sustituyen a `--play` y el entorno es el de Jugar, con `RECOMPLAUNCHER_DATA` (`launcherEnv`). Así se ejecuta `SuperOdysseyRecomp.exe --configure` sobre el mismo `settings.ini`; sin ese entorno editaría otro. Falta probarlo con el juego instalado.
4. No subir `min_free_gb`: el paso ya comprueba el espacio (romfs + 6 GB con `--game`; unos 2 GB sólo para el código).
5. Online SMOO-Plus: no ponerlo como ajuste (`online` obliga a recompilar con el mod). Basta con un enlace o una nota a F1 > Mods > Online.

```json
{
  "asset": "^Super\\.Odyssey\\.PC\\.Recomp-.*-windows\\.zip$",
  "manifest": {
    "prepare": {
      "after": "La primera vez que pulses Jugar, el juego prepara los shaders (de 1 a 3 minutos) y se reinicia solo.",
      "texts": {
        "Looking for the game files": "Buscando los archivos del juego…",
        "Copying the game code": "Copiando el código del juego…",
        "Writing the game data": "Escribiendo los datos del juego…",
        "Writing the game data (checking every block)": "Escribiendo los datos del juego (comprobando cada bloque)…",
        "Writing the game data with the update (checking every block)": "Escribiendo los datos con la actualización (comprobando cada bloque)…",
        "Opening your game file": "Abriendo tu archivo del juego…",
        "Opening the update": "Abriendo la actualización…",
        "Copying the videos": "Copiando los vídeos…",
        "Reading the game code": "Leyendo el código del juego…",
        "Recompiling the game code": "Recompilando el código del juego…",
        "Finishing": "Terminando…",
        "Ready to play": "Listo para jugar"
      },
      "wrong_input": [
        { "match": "^Wrong version of the game:", "input": "game", "reason": "No es la versión que hace falta: Super Mario Odyssey 1.0.0, o 1.4.1 con la actualización ya aplicada." },
        { "match": "^(No game files found there|That folder holds a game file|Game files incomplete|No game files yet)", "input": "game", "reason": "Esa carpeta no es tu juego extraído completo: elige la que tiene exefs y romfs (el romfs del juego base ocupa unos 5,5 GB)." }
      ]
    },
    "settings": [
      { "id": "upscaler", "label": "Escalado temporal", "group": "Graphics", "defaults": { "upscale_method": "off" }, "choices": [ { "label": "Desactivado", "set": { "upscale_method": "off" } }, { "label": "DLSS", "set": { "upscale_method": "dlss", "temporal_backend": "dlss" } }, { "label": "FSR 3", "set": { "upscale_method": "fsr3", "temporal_backend": "fsr3" } }, { "label": "FSR 4", "set": { "upscale_method": "fsr4", "temporal_backend": "fsr4" } }, { "label": "XeSS", "set": { "upscale_method": "xess", "temporal_backend": "xess" } }, { "label": "FSR 2", "set": { "upscale_method": "fsr2", "temporal_backend": "fsr2" } } ] },
      { "id": "dlss_mode", "label": "Calidad de DLSS", "group": "Graphics", "when": { "upscale_method": "dlss" }, "choices": [ { "label": "DLAA", "set": { "dlss_mode": "dlaa" } }, { "label": "Calidad", "set": { "dlss_mode": "quality" } }, { "label": "Equilibrado", "set": { "dlss_mode": "balanced" } }, { "label": "Rendimiento", "set": { "dlss_mode": "performance" } } ] },
      { "id": "frame_gen", "label": "Generación de fotogramas", "group": "Graphics", "choices": [ { "label": "No", "set": { "frame_gen": "off" } }, { "label": "FSR", "set": { "frame_gen": "fsr" } }, { "label": "DLSS", "set": { "frame_gen": "dlss" } } ] },
      { "id": "hdr", "label": "HDR", "group": "Display", "choices": [ { "label": "No", "set": { "hdr": "0" } }, { "label": "Sí", "set": { "hdr": "1" } } ] },
      { "id": "fov", "label": "Campo de visión", "group": "Graphics", "defaults": { "fov": "100" }, "choices": [ { "label": "80", "set": { "fov": "80" } }, { "label": "90", "set": { "fov": "90" } }, { "label": "100 (por defecto)", "set": { "fov": "100" } }, { "label": "110", "set": { "fov": "110" } }, { "label": "120", "set": { "fov": "120" } } ] },
      { "id": "skip_intro", "label": "Saltar la intro", "group": "Display", "defaults": { "skip_intro": "1" }, "choices": [ { "label": "No", "set": { "skip_intro": "0" } }, { "label": "Sí", "set": { "skip_intro": "1" } } ] },
      { "id": "language", "label": "Idioma del juego", "group": "Display", "choices": [ { "label": "El del sistema", "set": { "language": "auto" } }, { "label": "Español", "set": { "language": "es" } }, { "label": "English", "set": { "language": "en-US" } }, { "label": "Français", "set": { "language": "fr" } }, { "label": "Deutsch", "set": { "language": "de" } }, { "label": "Italiano", "set": { "language": "it" } }, { "label": "Nederlands", "set": { "language": "nl" } }, { "label": "Русский", "set": { "language": "ru" } }, { "label": "日本語", "set": { "language": "ja" } }, { "label": "한국어", "set": { "language": "ko" } }, { "label": "简体中文", "set": { "language": "zh-CN" } }, { "label": "繁體中文", "set": { "language": "zh-TW" } } ] },
      { "id": "discord_presence", "label": "Actividad en Discord", "group": "Display", "defaults": { "discord_presence": "0" }, "choices": [ { "label": "No", "set": { "discord_presence": "0" } }, { "label": "Sí", "set": { "discord_presence": "1" } } ] }
    ],
    "actions": [ { "id": "configure", "label": "Configuración del juego", "help": "Abre sólo la página de ajustes del juego (todas las pestañas y «Restore defaults») sobre el mismo settings.ini que usa Jugar.", "run": { "args": ["--configure"] } } ]
  }
}
```

El parche se ha comprobado así:
- es JSON válido;
- se ha unido al manifiesto real con la misma lógica que `mergeManifest`;
- los textos y las reglas se han probado con una copia de `makeTranslator` y del filtro de `wrong_input`, sobre líneas con el formato que imprime el proyecto.

Los ajustes con `slider` del launcher aún no se muestran (`config.ts`: «deslizadores y teclas: en una versión futura»), así que el campo de visión va con opciones.

## Qué hace ya el launcher y qué falta

Hecho:

- **Parche aplicado en el catálogo:**
  - `asset`;
  - 12 textos de paso;
  - 2 reglas `wrong_input` (carpeta, versión o romfs incompleto);
  - el aviso de los shaders del primer Jugar;
  - 8 ajustes que el manifiesto no trae (el escalado escribe `upscale_method` y `temporal_backend`).
- **Herramienta «Configuración del juego»** (`SuperOdysseyRecomp.exe --configure`) en Gestionar.
  - Lleva el entorno de Jugar, con `RECOMPLAUNCHER_DATA`, así que edita el mismo `settings.ini`.
- **Reconstrucción sin la copia:** no se pasa `--game=`.
- **`check.file`** (`exefs/main`) y carpeta de mods.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Probar «Configuración del juego» con el juego instalado** (prioridad alta).
- **Pestaña Mods** (prioridad media): listar `{data}\mods` y apagar con líneas `mod_off = <carpeta>`.
  - Motivo: hace falta tratar `mod_off` como lista. Hoy `lineSet` (`src/main/config.ts`) pone el mismo valor en todas las líneas de la clave.
- **Juego en línea (SMOO)** (prioridad baja): solo una nota, porque obliga a recompilar con el mod.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v1.4.11; código en la etiqueta `v1.4.11`).

### Fichero

- Las 40 releases con versión para Linux traen un AppImage, sin tar ni zip. El launcher elige `Super.Odyssey.PC.Recomp-1.4.11-linux-x86_64.AppImage` (82,5 MB); el de `aarch64` queda fuera. La elección automática vale: no hace falta `linux.asset` (inspección automática, `report.md`).
- El AppImage es el juego y su instalador a la vez. Su `AppRun` abre `usr/bin/SuperOdysseyRecomp` con los mismos argumentos (`tools/linux/AppRun`).
  - Al lado lleva lo que compila el código del juego en el PC del jugador (`odysseygen/`, `zig/`, `gamelib-src/`, `bsdtar`) y FSR 2. Nada del juego (`tools/linux/package.sh`, l. 1-9 y 36-52).
- Lleva su `recomplauncher.json` dentro, en la raíz del AppImage, «para Recomp Launcher» (`package.sh`, l. 58). El launcher no lo ve: copia el AppImage tal cual y en la carpeta no queda ningún `recomplauncher.json`. En Linux vale solo el `manifest` del catálogo con `linux.manifest`.
- El nombre del fichero lleva la versión (`Super Odyssey PC Recomp-<versión>-linux-<arch>.AppImage`, y GitHub cambia los espacios por puntos; `package.sh`, l. 19). Su manifiesto nombra `Super.Odyssey.PC.Recomp-linux-x86_64.AppImage`, sin versión (`recomplauncher.json`, l. 14 y 19), un fichero que no está en ninguna release.
  - «Jugar» lo encuentra igual: es el único AppImage de la carpeta (búsqueda automática). No hace falta `linux.exe`.

### Preparación

- En Linux prepara el mismo programa, sin ventana. `--prepare --game=<carpeta>` copia los ficheros, compila el código y escribe `{data}/setup-done.txt` (`runtime/main.c`, l. 360-395; `runtime/ui/setup.mm`, l. 576-616).
- El launcher no puede llamarlo: `prepare.program` tiene que nombrar el fichero exacto, y el AppImage cambia de nombre con cada versión. La preparación del catálogo no tiene programa, así que en Linux se quita (`src/main/manifest.ts`, `gameManifest`).
- Sin la preparación del launcher, el primer «Jugar» abre el instalador del propio juego (`runtime/main.c`, l. 436):
  - pide la carpeta con `exefs` y `romfs` y dónde instalar;
  - compila: 20-25 minutos en una Steam Deck (`docs/linux.md`, l. 19-21);
  - con `RECOMPLAUNCHER_DATA` propone `{install}/recompdata` (`runtime/paths.c`, l. 137-150; `setup.mm`, l. 1677).
- Funciona, pero sin la barra del launcher, sin `keeps_copy` y sin los textos traducidos.

### Partidas

- Las tres entradas del PC son la carpeta `save` de la carpeta de datos del juego (`recomplauncher.json`, l. 25-29). En Linux esa carpeta se elige así (`runtime/paths.c`, l. 96-185; `runtime/paths.h`, l. 3-12):
  1. `ODYSSEY_DATA_ROOT`;
  2. portable: hay `extracted/` en la carpeta desde la que se abre. El launcher abre con `{install}` como carpeta de trabajo, así que queda en `{install}/save`;
  3. abierto por el launcher (`RECOMPLAUNCHER_DATA`): `{install}/recompdata/save`, salvo que el juego ya estuviera instalado en su sitio de siempre;
  4. su sitio de siempre: `~/.local/share/super-odyssey-pc-recomp` (o `$XDG_DATA_HOME`), o la carpeta elegida en su instalador, apuntada en `~/.config/super-odyssey-pc-recomp/data-folder.txt`.
- `{local}` es `~/.local/share` en Linux: la tercera entrada del PC (`{local}/super-odyssey-pc-recomp/save`) cae justo en el sitio de siempre de Linux.
- Los ficheros son los mismos en los dos: `save/` dentro de la carpeta de datos, sin código distinto por sistema (`runtime/services/fs.c`, l. 24 y 894-895). Las copias valen en los dos.
- El catálogo no tiene `saves` y el launcher no ve el manifiesto. Sin `linux.saves` no se copiaría ninguna partida. Hace falta:

  ```json
  "saves": [
    { "index": 0, "spec": "{data}/save", "path": "{data}/save", "kind": "dir" },
    { "index": 1, "spec": "{install}/save", "path": "{install}/save", "kind": "dir" },
    { "index": 2, "spec": "{local}/super-odyssey-pc-recomp/save", "path": "{local}/super-odyssey-pc-recomp/save", "kind": "dir" }
  ]
  ```
- Duda: si el jugador lo instaló antes en otra carpeta (la tarjeta SD de la Deck, por `data-folder.txt`), el juego sigue usándola. Sus partidas no caen en ninguna de las tres entradas, ni en Linux ni en Windows.

### Ajustes, mods y logros

- `settings.ini` va en la carpeta de datos, como en Windows (`runtime/settings.c`, l. 20-40). Sin el manifiesto, los 8 ajustes del catálogo no tienen fichero. Hace falta su lista de tres en `linux.manifest.config` (`recomplauncher.json`, l. 47-55).
- Los 11 ajustes del manifiesto del juego no salen en Linux mientras el launcher no lo lea: ventana, vsync, aspecto, consola, resolución, AA, sombras, texturas, distancia de dibujado, FPS y memoria.
- Escalado en Linux: solo FSR 2 (FSR 1 va aparte, en la resolución).
  - DLSS, FSR 3, FSR 4 y XeSS son bibliotecas de Windows (`docs/fsr4-steam-deck.md`, l. 8-20; `tools/fetch_upscalers.sh`, l. 2-9; `package.sh`, l. 47).
  - La generación de fotogramas solo está en Windows (`docs/linux.md`, l. 29-31; issue #277).
  - En `linux.manifest`, el ajuste `upscaler` queda con «Desactivado» y «FSR 2», y `frame_gen` y `dlss_mode` llevan un aviso.
- Mods: `mods/` en la carpeta de datos (`runtime/mods.c`, l. 20). La carpeta del catálogo (`{data}/mods`) vale.
- Logros: los del launcher, como en Windows (`{data}/save`).
- «Configuración del juego» (`--configure`) funciona igual en Linux (`runtime/main.c`, l. 321-330). Pero el launcher la quita: su `run` no tiene programa de Linux (`gameManifest`).
- Busca versiones al abrir, salvo con `ODYSSEY_NO_UPDATE_CHECK` (`runtime/updater.c`, l. 388-390).
  - En Linux, su actualizador cambia el propio AppImage (`$APPIMAGE`) por el nuevo, con el mismo nombre (l. 668-684), sin que el launcher lo sepa.
  - Por eso `linux.manifest.start` lleva `--play` y `ODYSSEY_NO_UPDATE_CHECK=1`, como el manifiesto (l. 13-17).

### Requisitos y problemas

- glibc 2.35 o más nueva, Vulkan 1.3 (1.2, experimental) y x86-64 con AVX2 recomendado; unos 12 GB (`docs/linux.md`, l. 6-12; `recomplauncher.json`, l. 176-179).
- Linux y Steam Deck: «experimental», menos probado que Windows (`README.md`, l. 115 y 170).
- FUSE:
  - lo hace con el runtime type2 estático 20251108 (`package.sh`, l. 118-124), que no necesita libfuse2 pero sí `fusermount`;
  - sin él: `fuse3` o `APPIMAGE_EXTRACT_AND_RUN=1` (`docs/linux.md`, l. 23-24);
  - el launcher solo mira libfuse2 (`src/main/platform.ts`, `hasFuse2`). Sin ella lo abre descomprimiéndolo cada vez: funciona, pero tarda más.
- Steam Deck: la instalación, en modo escritorio, por los selectores de ficheros. Su «Add to Steam» guarda el AppImage y la carpeta de datos (`docs/linux.md`, l. 35-46).
- Audio: PulseAudio, luego PipeWire, luego ALSA (`runtime/main.c`, l. 459-463). Sube la caché de shaders de Mesa a 4 GB (l. 350-355).
- Issues abiertos de Linux:
  - #284: se cae en RADV (Mesa 26.3.1, Rembrandt) al crear pipelines;
  - #300: hierba blanca, en AMD;
  - #304: se para al viajar desde el mapa, en AMD;
  - #326: el modo Vulkan 1.2 con NVIDIA 470, arreglo pendiente de confirmar;
  - #293: piden FSR 3.1.5 en Linux y la Deck;
  - #277: generación de fotogramas.
- Proton: el proyecto probó la versión de Windows con Proton Experimental en la Deck. Iba a unos 8 FPS al principio (sin caché de shaders), muy por debajo de los 60 de la nativa, y tampoco daba FSR 4 (`docs/fsr4-steam-deck.md`, l. 26-44). La nativa es la buena.

### Qué hace ya el launcher en Linux y qué falta

- Ya:
  - baja el AppImage bueno, lo marca ejecutable y lo abre (el único de la carpeta);
  - `{data}/mods` vale;
  - pasa `RECOMPLAUNCHER_DATA`, así que el juego se instala en `{install}/recompdata`.
- Hecho (2026-12-19): `linux.saves` y `linux.manifest` en la entrada del catálogo, con `start`, `folders`, `config` y los ajustes de escalado.
- Falta, prioridad alta (launcher): leer el `recomplauncher.json` de dentro del AppImage. Traería los 11 ajustes, las entradas con sus formatos y la preparación.
- Falta, prioridad media (launcher): que la preparación y las acciones encuentren un AppImage con la versión en el nombre (el único `*.AppImage` de la carpeta, o un patrón). Así «Preparar» iría con la barra.
- Hecho (2026-12-19), en el launcher: las acciones con `run` y sin programa ya no se quitan en Linux, que se abren con el de jugar. Así vuelve «Configuración del juego».
- Hecho (2026-12-19), en el launcher: mira el runtime de cada AppImage y si hay un `fusermount` o `fusermount3` con setuid. Este, con runtime estático, se monta en vez de descomprimirse cada vez.

## Fuentes

- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/recomplauncher.json
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/runtime/ui/setup.mm (`setup_prepare_cli`, l. 465–532; barra en l. 261–273)
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/runtime/main.c
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/runtime/gamebuild.c
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/runtime/paths.c
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/runtime/services/fs.c
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/runtime/settings.c
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/runtime/mods.h
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/runtime/platform/configure_launcher.c
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/blob/main/docs/smoo-plus.md · docs/TWO-PLAYER-CAPPY.md · docs/linux.md · docs/release-notes-0.4.7.md · README.md
- https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/releases/tag/v1.2.4 · https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/issues
- Launcher (estado a 2026-12-05 22:50): `E:\Github\Recomp-Launcher\src\main\launcher.ts` (`runPrepare`), `src\main\manifest.ts` (`mergeManifest`, `rebuildsWithoutCopy`), `src\main\build.ts` (`makeTranslator`), `src\main\config.ts`, `src\main\mods.ts`, `src\renderer\src\components\Dialogs.tsx`
- Linux (etiqueta `v1.4.11`): https://github.com/Simon3Sarkis/super-odyssey-pc-recomp/tree/v1.4.11 — `recomplauncher.json`, `docs/linux.md`, `docs/fsr4-steam-deck.md`, `README.md`, `tools/linux/AppRun`, `tools/linux/package.sh`, `tools/fetch_upscalers.sh`, `.github/workflows/build.yml` (l. 106-149), `runtime/main.c`, `runtime/paths.c`, `runtime/paths.h`, `runtime/ui/setup.mm`, `runtime/updater.c`, `runtime/settings.c`, `runtime/services/fs.c`, `runtime/mods.c`
- Linux: issues abiertos #277, #280, #284, #293, #300, #304 y #326; release v1.4.11 (inspección automática con `--linux`, sin descargar el AppImage)
- Linux, launcher (estado a 2026-12-18): `src\main\platformcore.ts` (`pickLinuxAsset`), `src\main\platform.ts` (`hasFuse2`), `src\main\manifest.ts` (`gameManifest`), `src\main\manifestmerge.ts`, `src\main\saves.ts` (`saveTargets`), `src\main\launcher.ts` (`launcherEnv`)
