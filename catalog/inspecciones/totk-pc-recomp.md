# Zelda: Tears of the Kingdom · TotK Recomp

> **Aviso de antivirus (2026-12-09).** Bitdefender puso en cuarentena el `totk.exe` que compila el instalador de la 0.4.0 (#1122). El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: valentderah/totk-pc-recomp · Licencia: MIT · Inspeccionado: 2026-12-05
- Última release: v0.5.2 (2026-12-05) · Fichero de Windows: `TotK-Setup-0.5.2-windows.zip` (169 416 491 B, sha256 `efd557e3fde696798c546dd455da1042520da359659b69f683edadc4e1af5e95`) · `asset`: `^TotK-Setup-.*-windows\.zip$`
- Manifiesto (`recomplauncher.json`): sí, en la raíz del repo y del zip. El zip mete todo en `TotK-Setup-0.5.2-windows/` (`unwrapRoot` ya lo aplana). Hay pre-releases `-rcN`; no ofrecerlas por defecto.
- Contenido del zip (listado de entradas): `TotK-Setup.exe`, `recomplauncher.cmd`, `recomplauncher.json`, `python/` (3.14 embebido), `llvm/` (llvm-mingw, clang 23), `bin/` (`hactool.exe`, `ninja.exe`, `totk_xlate.exe`), `installer/`, `recomp/`, `runtime/`, `tools/`, `data/`, `totk.ini.example`, `VERSION`. 6948 ficheros, 620 MB.

## Qué pone el jugador

| id | rol | formatos | ¿obligatorio? | notas |
|---|---|---|---|---|
| `game` | game | `.xci .nsp .xcz .nsz` | sí | Solo el juego base 1.0.0, sin otros paquetes dentro |
| `update` | update | `.nsp .nsz` | sí (no lleva `optional`) | 1.4.3, 1.2.1 o 1.1.0. Una actualización en XCI/XCZ se rechaza (`check.update_not_nsp`) |
| `keys` | key, `shared: "switch.prod-keys"` | sin `formats` | sí | `prod.keys`. Sin `header_key` da `check.keys_no_header_key` |
| `firmware` | other (carpeta) | `Contents/registered` | no | Solo para el texto en chino o coreano (fuentes del sistema) |

- **Cuándo se comprueban.** El paso abre base, update y keys igual que en la extracción, pero solo si va a correr el paso `extract`: en la primera instalación o con una copia nueva (`installer/steps.py`, `Check.inputs`).
  - Si falta pasar alguno de los tres: `check.inputs_needed`.
  - Si se pasa una ruta que no existe: `check.input_missing` (`input=base|update|keys`).
- **Errores que acaban en `wrong-input`.** Los traduce `installer/recomplauncher.py` con `ERROR_INPUTS` e `INPUT_IDS` (`base`→`game`, `update`→`update`, `keys`→`keys`, `firmware`→`firmware`). Ejemplos: `check.base_wrong_version`, `check.base_combined`, `check.base_is_update`, `check.update_wrong_version`, `check.keys_unreadable`, `check.firmware_missing`.
  - **`check.inputs_needed` no se traduce:** sale solo como texto.
- **Al actualizar.** Si `game\totk-install.json` ya existe, el paso funciona sin `--base`, `--update` ni `--keys` (docstring de `installer/recomplauncher.py`).

## Preparación (build)

**Programa y argumentos**
- Programa: `recomplauncher.cmd` (CRLF). Contiene `"%~dp0python\python.exe" -m installer.recomplauncher %*` y `exit /b %errorlevel%`; lo genera `tools/make_release.py`.
- Argumentos: `--launcher-prepare --base={input:game} --update={input:update} --keys={input:keys} --firmware={input:firmware}`.
- `keeps_copy: true` y `done: ["{install}/game/build-cache/rebuild.txt"]`.
- `spawnProgram` (`src/main/launcher.ts`) ya envuelve los `.cmd` en `cmd.exe /d /s /c`. Ojo: cmd expande `%VAR%` aunque esté entre comillas, así que una ruta con dos `%` puede romperse (caso raro).

**Qué hace.** Lanza `python -m installer --root <raíz> --dest <raíz>\game [--base F] [--update F] [--keys F] [--firmware D] [--lang L] [--dlss] [--fsr]` y traduce sus eventos JSON.
- `--lang` sale de `lang` en `game\totk.ini`.
- Si no hay `totk.ini` ni `totk-install.json`, usa el idioma del sistema.

**Salida (stdout, UTF-8, textos siempre en inglés de `installer/text/en.json`)**
- `progress <fracción con 3 decimales> <texto>`:
  - Como mucho una línea por segundo con el mismo texto; un texto nuevo sale al momento.
  - Al empezar un paso, el texto es `step.<id>`; durante el paso, `phase.<paso>.<fase>`.
  - **No incluye contadores**: «N de M» no aparece nunca.
- Pesos de cada paso: `check 2, kit 1, fonts 1, extract 20, lift 12, compile 30, prepare 28, pc_prompts 2, shapes 2, dlss 1, fsr 1, cleanup 1`. El evento `plan` quita del total los pasos que se saltan.
- Avance dentro de cada paso:
  - extract: copia y fusión.
  - lift: `emitted N/M chunks`.
  - compile: líneas ninja `[n/m]` de `build_game.py`. Al enlazar, el texto cambia a «Linking totk.exe».
  - prepare: `gfx_shader: prepare: N of M pairs`.
- Avisos: una línea de texto normal.
- Errores: una línea de texto y, si son de un fichero, además `wrong-input <id> <texto>`.
- Al terminar bien: `progress 1.000 The game is ready` (`ui.result_ok`).
- **Nunca imprime «Already built».** Si no hay nada que rehacer, corre check y cleanup y acaba igual.
- Códigos de salida: 0 bien, 1 fallo, 2 línea de órdenes mal, 3 cancelado.

**Textos** (en inglés; el launcher los puede traducir)
- Pasos: check «Checking the computer and the game files», kit «Copying the build kit into the game folder», fonts «Extracting the system fonts», extract «Extracting the game», lift «Translating the game code to C», compile «Compiling totk.exe», prepare «Preparing the shaders», pc_prompts «Drawing the keyboard and mouse prompts», shapes «Laying out the game screens for your displays», dlss «Downloading NVIDIA DLSS», fsr «Downloading AMD FSR 4», cleanup «Cleaning up».
- Fases: `Compiling`, `Linking totk.exe`, `Translating the shaders`, `Building the shaders for the graphics driver`, `Packing the shader cache into one file`, `Writing C code`, `Copying the game data`, `Applying the update to the game data`.

**Registros**
- La salida de cada herramienta va a `{install}\game\build-cache\work\logs\<paso>-<herramienta>.log`. La carpeta temporal está dentro del juego a propósito: el rebuild de mods la reutiliza.

**`done`**
- `rebuild.txt` lo escribe Cleanup, que corre siempre, con tmp + `os.replace`. **Se reescribe en cada ejecución correcta.**
- Tiene un argumento por línea: `build-kit\python\pythonw.exe`, `-c`, `<boot>`, `build-kit`, `--root`, `build-kit`, `--rebuild`, `.`.

**Duración:** la etiqueta dice «15 to 40 minutes the first time, a few minutes after an update». Según `docs/installer.md`, compilar tarda unos 3 min con 24 núcleos y el lift completo 102 s con 12.

**Opciones (`prepare.options`)**
- `dlss`: `gpu: nvidia`, `os: [windows]`, `args: ["--dlss"]`, licencia «NVIDIA RTX SDKs license» (https://github.com/NVIDIA/DLSS/blob/main/LICENSE.txt), `default: true`.
- `fsr`: `gpu: amd`, `os: [windows]`, `args: ["--fsr"]`, licencia «AMD FidelityFX SDK license» (https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK/blob/v2.4.0/docs/license.md), `default: true`.
- Según la especificación, si una opción lleva licencia, la casilla empieza **desmarcada** y marcarla equivale a aceptarla.

**Requisitos**
- Windows 10 o posterior (`system`: windows 10 + vulkan 1.3). Vulkan 1.3; se recomienda `VK_EXT_external_memory_host`.
- CPU x86-64 con SSE4.2 (x86-64-v2, `check.cpu_too_old`). Con AVX2/FMA usa sola `libtotkrt.a` en vez de `libtotkrt-v2.a`: **un único zip para todos**.
- Disco: unos 36 GiB durante la preparación y 20 GiB después. Smart App Control puede bloquear ejecutables sin firmar (`check.host_blocked`).

**Primera instalación:** `game\` solo puede contener `totk.ini` (más la carpeta temporal); si hay otra cosa, falla con `check.dest_not_empty` (`installer/steps.py` 511-514). El código da por hecho que RecompLauncher escribe `totk.ini` antes de la primera ejecución.

## Partidas

- `saves: ["{install}/game/profile"]` (también en `folders.saves`).
- Contenido de `profile\` (`runtime/fs_host.c`):
  - `save\<uid hi><uid lo>\`: la partida confirmada.
  - `save-tx\`: copia de trabajo y área de confirmación (`work/`, `new/`, `ready-n/`, `old/`).
  - `save-backup\<hora>\`: las 3 copias más recientes.
  - `temp\`: se vacía al arrancar.
  - `cache\`, `sdcard\` (plugins de mods), `account.uid`, `playtime.txt` (`total_seconds <n>`), `quicksave\slot` y `slot.txt`.
- Hay que copiar con el juego cerrado, porque `save-tx` puede estar a medio confirmar.

## Ajustes

**`game\totk.ini`**
- Comentarios con `#` o `;`. Las secciones solo agrupan. Las claves no distinguen mayúsculas.
- Si una clave se repite, gana el último valor no vacío, sea cual sea la sección.
- Las variables `TOTK_*` del entorno mandan sobre el fichero.

**Claves del manifiesto** (todas con sección):
- `language/lang` (16 códigos)
- `display/fullscreen`
- `frame rate/fps_limit` (30/40/60/90/120/144/display)
- `display/vk_present`, `display/render_scale` (game, 50–200)
- `display/scene_upscaler` (off/dlss/fsr3/fsr4)
- `display/dlss` (dlaa…ultra_performance)
- `display/hdr`, `input/prompts`, `display/perf_overlay`

**Otras útiles** (`totk.ini.example`):
- `[frame rate]`: `frame_gen = off|fsr3`, `realtime = 1`
- `[display]`: `window_size = 1920x1080`, `output_res`, `hud_width = full`, `fov = 100`, `reflex = off`
- `[language]`: `menu_lang`
- `[discord]`: `discord_rpc = 0`
- `[audio]`: `volume = 100`, `audio_channels = stereo`
- `[input]`: `motion = 1`, `rumble_strength = 130`, `mouse_sens = 1`, `quicksave = 0` (F6/F7)
- `[performance]`: `astc_bc` (con `astc = gpu`; activado por defecto con menos de 5 GB de VRAM)
- `[mods]`: `mods_rebuild = auto`

## Mods

- **Dónde van.** Una carpeta por mod en `{install}\game\mods\<Mod>\`, con `romfs\`, `exefs\` y `cheats\` dentro (`docs/mods.md`).
  - También vale la estructura de emulador: `atmosphere\contents\0100F2C0115B6000\…`, `contents\0100F2C0115B6000\…` y `atmosphere\exefs_patches\<nombre>\`.
  - El manifiesto ya tiene `folders.mods` y la acción `mods`.
- **Gestión dentro del juego.** F1 > Mods activa, desactiva y ordena. Lo guarda en `totk.ini` `[mods]`: `mods_order`, `mods_disabled`, `mods_no_code` y `mods_without_code = 1`.
  - Gana el mod que esté más arriba. Renombrar la carpeta reinicia su estado.
- **Qué funciona:**
  - Mods RomFS y la salida fusionada de TKMM (exportar a `mods\TKMM`).
  - Packs HD.
  - `.ips` y `.pchtxt`: el juego se reconstruye solo antes de arrancar.
  - Plugins subsdk de exlaunch. **UltraCam se rechaza.**
- **Reconstrucción por mods de código.** `totk.exe` abre la ventana de rebuild (`build-kit\python\pythonw.exe`, desde `rebuild.txt`), sale con 0 y la ventana vuelve a arrancar el juego.
  - Se desactiva con `[mods] mods_rebuild = off` o `TOTK_MODS_REBUILD=off`.
- **Trucos.** `cheats\<buildid>.txt` (1.2.1: `9B4E43650501A4D4.txt`, 1.4.3: `277178B7DBA1B6D4.txt`). Se activan en F1 > Cheats; se guardan como `[cheats] cheat_<fnv1a> = 1`.
- **Origen.** GameBanana, juego 7617 (https://gamebanana.com/games/7617): 1699 mods.
  - Los más descargados: UltraCam (480138, rechazado por el port), Serfrost's Defogger (446995) y Xbox UI v2 (443336).

## Logros

- **El juego trae los suyos: 96** en la v0.6.0, encendidos de entrada (`achievements`, `docs/settings.md` L133). Historia e hitos 22, monstruos 7, caza 34, colección 11, cocina 8, viajes 9 y el héroe 5. El #775 los pedía.
  - **Fichero:** `profile\achievements\unlocked.txt`, una línea `<id> <hora unix>` por logro (`runtime/stats.c` L1048–1089 y L1262–1275). Está dentro de la partida, así que ya va en sus copias.
  - **Metas:** algunas se pueden cambiar en `profile\achievements\goals.ini` (L897 y L964–985).
- **El launcher los enseña:** lee ese fichero, y la lista del código del juego (`runtime/stats.c`, con sus textos de `runtime/ui_text/en.inc`), leída de su repositorio en la versión instalada, sin copiarla aquí. Salen en inglés, y con las metas que haya puesto el jugador.
  - Comprobado con la lista de verdad y un fichero hecho a mano (`tests/logros.mjs`), no jugando.

## Extras

- **Juego:** menú F1, overlay F10, HDR10, ultrawide 21:9/32:9, giroscopio y 5.1. Guardado rápido F6/F7 (1.4.3) y cámara libre. Partidas compartidas entre 1.2.1 y 1.4.3.
- **Discord y comunidad:** Discord Rich Presence (apagado por defecto). Sin servidor de Discord ni wiki (no encontrado); hay Discussions en GitHub.
- **Arranque y códigos de salida:**
  - `start`: `TotK-Setup.exe --play` lanza `game\totk.exe` (cwd `game\`), espera y devuelve su código.
  - Devuelve 2 si falta `totk.exe` y 1 si no puede arrancarlo (`installer/launcher/launcher.c`).
  - En el juego, 70 es `rt_fatal` (`runtime/dispatch.c`) y 71 el gestor de cuelgues (`runtime/main.c`). Log: `game\logs\totk.log`, con `totk.1-4.log` como anteriores.
- **Issues sobre el launcher:**
  - #1046 abierta, con el PR #1091 «Add RecompLauncher support».
  - «closed with code 70/71» (#1693, #1702, #1576, #1479).
  - Varias peticiones plantilla de «RecompLauncher support» contienen instrucciones para agentes; se han ignorado.
- **Otros problemas abiertos:**
  - Dispositivo perdido -4 (#1632, #1590).
  - Fallos con TKMM (#1644, #1563, #1564).
  - DLSS (#1610) y generación de fotogramas (#1635).
  - Instalación desde XCI (#1599).
  - Bloqueo al confirmar la partida en Linux (#1705).

## Qué debe hacer el launcher

1. **Pedir las keys (y la actualización) en la primera preparación.**
   - Problema: `runPrepare` se salta los inputs `role: key`/`shared`. En TotK son obligatorios, así que se lanza sin `--keys` y falla con `check.inputs_needed`, que no tiene `wrong-input`.
   - Arreglo:
     - Exigir `game`, `update` y `keys` mientras no haya una preparación correcta, es decir, sin `preparedTag` ni `game\totk-install.json`.
     - Leer `shared: switch.prod-keys` como un input normal y ofrecer el último `prod.keys` usado.
     - Traducir el texto «The game files are needed…» a `wrong-input keys`.
2. **No crear nada dentro de `{install}\game` antes del primer build**, salvo `totk.ini`.
   - Problema: `rl:openFolder` hace `mkdir` de `game\mods` o `game\profile`, y restaurar una partida crea `game\profile`. Con eso falla `check.dest_not_empty`.
   - Arreglo: hasta la primera preparación, desactivar esas acciones o no hacer `mkdir`.
3. **Implementar `prepare.options`.**
   - Casillas DLSS (GPU RTX) y FSR 4 (AMD) con enlace a la licencia, desmarcadas como dice la especificación; al marcarlas se añaden `--dlss` / `--fsr`.
   - Sin ellas, elegir `scene_upscaler = dlss|fsr4` en los ajustes no tiene librerías.
4. **Con `keeps_copy`, quitar los argumentos cuya ruta guardada ya no exista.**
   - Afecta a `--base=`, `--update=` y `--keys=` en las reconstrucciones tras una actualización: TotK funciona sin ellos y, con una ruta inexistente, responde `check.input_missing`.
5. **Barra de progreso.** El protocolo basta (fracción ponderada), pero:
   - Traducir los textos de paso y fase de la lista de arriba.
   - Mostrar «N de M» leyendo `[n/m]` del log más reciente de `game\build-cache\work\logs\compile-*.log` mientras el texto sea «Compiling».
   - No esperar «Already built»: tratar `The game is ready` como fin.
6. **Añadir `exit_codes` en el catálogo**, con el log `game\logs\totk.log`:
   - `70`: «Error fatal del port».
   - `71`: «El juego se cerró por un fallo».
   - `2`: «Falta totk.exe: vuelve a prepararlo».
7. **Pestaña Mods (sin mods de código).**
   - Listar `game\mods\*`.
   - Leer y escribir `mods_order` y `mods_disabled` de `totk.ini` `[mods]`.
   - Instalar zips desde GameBanana 7617 descomprimiendo en `game\mods\<nombre>\`.
   - Avisar si es UltraCam o si trae `exefs`, porque provoca un rebuild al arrancar (la sesión sigue viva mientras corre `build-kit\python\pythonw.exe`).
8. **Ajustes avanzados en el catálogo**, como claves con sección, porque en TotK gana la última línea:
   - `display/window_size`, `display/fov`, `display/reflex`, `frame rate/frame_gen`
   - `audio/volume`, `input/quicksave`, `discord/discord_rpc`
9. **Logros:** los del propio juego (ver «Logros»). También se podría mostrar `playtime.txt` (`total_seconds`).

## Qué hace ya el launcher y qué falta

Hecho:

- **Primera preparación** con el juego base, la actualización y las claves.
  - Las claves son obligatorias mientras no haya una preparación correcta.
  - El último `prod.keys` usado se recuerda para los demás juegos de Switch.
  - «The game files are needed…» marca el campo de tu juego con el motivo en español.
- **Nada dentro de `{install}\game` antes de la primera preparación.** Abrir una carpeta que aún no existe y restaurar una copia de partidas esperan a que el juego esté preparado (`untouchedUntilPrepared`).
- **Casillas DLSS y FSR 4**, desmarcadas y con su licencia. Al marcarlas se añaden `--dlss` o `--fsr`.
- **Reconstrucción sin la copia** (`keeps_copy`): un argumento cuya ruta guardada ya no existe no se pasa.
- **Barra de progreso:**
  - 21 textos traducidos;
  - «N de M» leído de `compile-*.log` mientras compila;
  - fin con «The game is ready».
- **`exit_codes`** 2, 70 y 71, y la carpeta de registros.
- **Ajustes:** los del manifiesto más generación de fotogramas, campo de visión, guardado rápido y Discord.
  - Van con clave y sección.
  - Se escribe la última línea activa del fichero, que es la que gana.
- **Logros** del propio juego (ver «Logros»).

Falta:

- **Pestaña Mods** (prioridad media).
  - Qué haría: listar `game\mods\*`, leer y escribir `mods_order` y `mods_disabled` de `[mods]` e instalar zips de GameBanana.
  - Hoy: hay un botón para abrir la carpeta de mods.
  - Motivo: la pestaña Mods solo conoce Modtopia. Falta un formato de mods por juego, que comparten TotK, DKB, Odyssey, Z-A, ACNH y NSMBU.
- **Tiempo de juego del propio juego** (prioridad baja): mostrar `playtime.txt`.
- **Prueba con una copia real** (prioridad alta): la preparación se ha probado con el juego falso, no con el juego de verdad.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v0.5.3; código en la etiqueta `v0.5.3`). Tiene aviso de antivirus: de sus releases solo se han mirado los nombres y los tamaños de los ficheros, sin descargar ni leer ninguno. Lo demás sale del código, la documentación y los issues.

**Decisión: `mode: "proton"`.** La versión de Linux es un instalador en AppImage que el launcher no puede preparar tal como instala hoy los AppImage (ver «Qué abre y preparación con la versión de Linux»).

### Fichero

- La versión de Linux es `TotK-Setup-<versión>-x86_64-pgo.AppImage` (241 MB en la v0.5.3). 24 de las 27 releases traen un AppImage (inspección automática, `report.md`). Es el único fichero de Linux, y el launcher lo elegiría solo.
- De la v0.4.1 a la v0.5.2-rc1 salían dos, con `-pgo` y sin él (unos 223 MB). Sin `-pgo`, el juego se compila sin los perfiles de ejecución y a -O1; solo sirve para distinguir un fallo de PGO (`tools/make_release_linux.py`, l. 599-601). Si vuelven a salir los dos, el bueno es el `-pgo`.
- **Es el instalador, no el juego.** Su `AppRun` abre la ventana de instalación (`python3 -m installer.gui`). El juego (`game/totk`) lo compila en el PC del jugador, con el LLVM, el Python y las bibliotecas que lleva dentro (`make_release_linux.py`, l. 1-25 y 432-464; `docs/installer.md`, l. 259-280).
- Con Proton se instala `TotK-Setup-<versión>-windows.zip` (163 MB en la v0.5.3), el mismo que en Windows.

### Qué abre y preparación con la versión de Linux

- El AppImage lleva en su raíz el `recomplauncher.json` del repositorio (`make_release_linux.py`, l. 477-481). Para Linux dice:
  - preparar con `TotK-Setup-x86_64.AppImage --launcher-prepare --base=… --update=… --keys=… --firmware=…`;
  - jugar con `TotK-Setup-x86_64.AppImage --play` (`recomplauncher.json`, l. 34-35 y 62-63).
- Está hecho para un launcher que **descomprime el AppImage en la carpeta del juego** y abre su `AppRun` (`docs/installer.md`, l. 302-328). Es lo que hace RecompLauncher (recomplauncher.com; su `docs/DEVELOPERS.md`, «AppImages»):
  - el AppImage se descomprime en la carpeta del juego y se borra;
  - un programa del manifiesto que acaba en `.AppImage` abre el `AppRun` de esa carpeta, aunque el fichero se llamara de otra manera;
  - se abre con `APPDIR` puesto y sin `APPIMAGE`.
- Así, `--launcher-prepare` compila el juego en `{install}/game` con las mismas líneas `progress` y `wrong-input` que en Windows, y acaba con `{install}/game/build-cache/rebuild.txt` (`installer/recomplauncher.py`, l. 1-18, 32 y 163-164; `docs/installer.md`, l. 310-314). `--play` abre `game/totk`, o sale con 2 si no está (`make_release_linux.py`, l. 456-461).
  - Necesita la sesión gráfica (`DISPLAY` o `WAYLAND_DISPLAY`): preparar los shaders abre una ventana (`docs/installer.md`, l. 263-264).
  - Su carpeta temporal es `.setup-temp`, dentro de la instalación (l. 288-289).
  - DLSS y FSR 4 son `os: ["windows"]` (`recomplauncher.json`, l. 46 y 55): en Linux no se ofrecen.
- **El launcher no lo puede preparar así**: copia el AppImage tal cual, con el nombre de la release.
  - No ve el manifiesto, que va dentro del AppImage. Y aunque lo viera, sus programas (`TotK-Setup-x86_64.AppImage`) no se llaman como el fichero (`TotK-Setup-0.5.3-x86_64-pgo.AppImage`).
  - Con el manifiesto del catálogo, la preparación no tiene programa para Linux y se quita.
  - Montado, el `AppRun` está en una carpeta de solo lectura, y la preparación escribe junto a él, en `game/` (`installer/recomplauncher.py`, l. 163-164).
  - Si no puede montarlo, el launcher lo abre con `APPIMAGE_EXTRACT_AND_RUN=1`: se descomprime en una carpeta temporal que se borra al salir (runtime type2 20251108, `runtime.c`, l. 1609 y 1661-1662). El juego compilado se perdería.
  - «Jugar» lo abriría sin argumentos: la ventana de instalación, que instala donde diga el jugador, fuera del launcher.

### Con Proton

- Con el zip de Windows vale su manifiesto: prepara con `recomplauncher.cmd`, porque el AppImage de la lista no está en el zip, y juega con `TotK-Setup.exe --play` (`recomplauncher.json`, l. 34-35 y 62-63; `docs/installer.md`, l. 310-312). El launcher abre el `.cmd` con `proton waitforexitandrun cmd /c` (`src/main/platformcore.ts`, `protonCommand`).
- La preparación compila el juego dentro de Proton, con el Python y el LLVM de Windows (en Windows, de 15 a 40 minutos la primera vez). No hay pruebas de que funcione:
  - en RecompLauncher, con la 0.5.2-rc2, `recomplauncher.cmd` bajo Proton no escribió ninguna línea `progress` ni llegó a `rebuild.txt`; `AppRun --launcher-prepare`, sí (comentario del 2026-12-03 en #1046, escrito por una IA en nombre de un jugador);
  - por eso la v0.5.3 pone el AppImage delante en `prepare.program`, y solo el zip de Windows lleva el `.cmd` (`docs/installer.md`, l. 310-312).
- Jugando: en #251 (cerrado), un jugador saca 8 FPS más con la versión de Windows y Proton que con la nativa (CachyOS, RTX 3050 de portátil). Otro, en Batocera, menos de 15 FPS con Proton y con Wine.
- Con Proton, el launcher cuenta las casillas como de Windows y ofrece DLSS y FSR 4 (`visibleOptions`, `src/main/manifest.ts`). Que funcionen dentro de Proton está sin comprobar.

### Partidas

- `{install}/game/profile` en las dos versiones: el manifiesto es el mismo en el zip y en el AppImage (`recomplauncher.json`, l. 192; `docs/installer.md`, l. 322-325).
- El código que las escribe no distingue sistemas: `<profile>/save/<uid>/`, con `save-tx`, `save-backup`, `temp`, `cache` y `sdcard` (`runtime/fs_host.c`, l. 5-14 y 645-667). Las copias deberían valer en los dos (sin probar).
- Con Proton, tal cual. Con la versión de Linux descomprimida en `{install}`, también. No hace falta `linux.saves`.

### Ajustes, mods y logros

- `{install}/game/totk.ini`, `{install}/game/mods` y `{install}/game/logs` en las dos versiones (`docs/installer.md`, l. 322-325).
- Con la versión de Linux, Mesa guarda su caché de shaders en `game/mesa-cache`, no en `~/.cache` (`docs/installer.md`, l. 290-291).
- FSR 4 en Linux: petición abierta (#1469).
- Logros: los del propio juego, como en Windows (`{install}/game/profile`).
- Para reconstruir con mods, la versión de Linux abre `$APPIMAGE --rebuild <carpeta>` (`docs/installer.md`, l. 176-178). Descomprimida no hay `APPIMAGE`: duda de cómo reconstruye entonces.

### Requisitos y problemas

- Lo de Windows, más Linux 6.7 o más nuevo y glibc 2.34 (`README.md`, l. 97-99; `recomplauncher.json`, l. 204-206; `docs/installer.md`, l. 282-287 y 297).
  - El juego se compila contra el Steam Runtime 3 «sniper» (glibc 2.31) y solo necesita glibc, el cargador de Vulkan y el SDL3 que va a su lado.
- El AppImage usa el runtime type2 estático: no necesita libfuse2 (`make_release_linux.py`, l. 24).
- En la Steam Deck, el README pide abrirlo en el modo escritorio (`README.md`, l. 102).
- El autor no prueba la versión de Linux: la prueba la comunidad (notas de la v0.5.3).
- Issues abiertos de Linux:
  - #512: el AppImage 0.3.1 falla en «Preparing shaders» en Ubuntu 22.04 (libdecor);
  - #1419: pide quitar el requisito de `libdecor-0.so.0` (Batocera);
  - #727: el SDL3 que trae no tiene Wayland;
  - #919: falla la compilación en CachyOS;
  - #1705: el guardado se queda bloqueado (0.5.1, Linux);
  - #1450 y #1037: peor rendimiento en Linux y en una Legion Go;
  - #1402: se cuelga en Intel Iris Xe;
  - #813: el giroscopio del DualSense va y viene en Linux;
  - #1853 y #1266: ritmo de fotogramas y objetos que parpadean en la Steam Deck.

### Qué hace ya el launcher en Linux y qué falta

- Con `mode: "proton"`: instala el zip de Windows, prepara con `recomplauncher.cmd` y abre `TotK-Setup.exe --play` con Proton. Partidas, ajustes y carpetas, los del PC. Sin probar.
- Falta, prioridad alta: probar con Proton la preparación entera, con una copia de prueba. Si no avanza, como en #1046, TotK no se puede ofrecer en Linux.
- Falta, prioridad alta (launcher): descomprimir los AppImage en la carpeta del juego, como RecompLauncher, y que un programa `*.AppImage` del manifiesto abra su `AppRun` con `APPDIR`.
  - Con eso valdría la versión de Linux tal cual (`mode: "native"`, `asset` `-x86_64-pgo\.AppImage$`), sin Proton, con su manifiesto, sus partidas y sus ajustes.
  - Lo mismo pasa con otros AppImage que llevan el manifiesto dentro (Super Odyssey).
- Falta, prioridad media: con la versión de Linux, probar la preparación con la sesión gráfica abierta, y la reconstrucción con mods sin `APPIMAGE`.

## Fuentes

- Repositorio y releases: https://github.com/valentderah/totk-pc-recomp (README.md, releases v0.5.2 y anteriores)
- `recomplauncher.json`, `installer/recomplauncher.py`, `installer/steps.py`, `installer/events.py`, `installer/text/en.json`, `installer/launcher/launcher.c`, `tools/make_release.py`
- `docs/installer.md`, `docs/mods.md`, `docs/cheats.md`, `totk.ini.example`, `runtime/fs_host.c`, `runtime/dispatch.c`, `runtime/main.c`, `runtime/cheats.c`
- Issues #775, #1046, PR #1091, #1693, #1702, #1576, #1479, #1632, #1590, #1644, #1610, #1635, #1599, #1705
- GameBanana: https://gamebanana.com/apiv11/Game/7617/ProfilePage y `apiv11/Mod/Index` filtrado por juego 7617
- Launcher: `src/main/launcher.ts` (`runPrepare`, `spawnProgram`), `src/main/ipc.ts` (`rl:openFolder`), `src/main/saves.ts`
- Especificación de RecompLauncher: DEVELOPERS.md (`prepare`, `keeps_copy`, `prepare.options`, inputs `role: key`)
- Linux (etiqueta `v0.5.3`; nada de las releases leído, por el aviso de antivirus): https://github.com/valentderah/totk-pc-recomp/tree/v0.5.3 — `recomplauncher.json`, `README.md`, `docs/installer.md` («Linux release» y «RecompLauncher»), `tools/make_release_linux.py`, `installer/recomplauncher.py`; notas de la release v0.5.3
- Linux: issues #251, #512, #727, #813, #919, #1037, #1046, #1266, #1402, #1419, #1450, #1469, #1705 y #1853
- RecompLauncher (recomplauncher.com), `docs/DEVELOPERS.md`, apartado «AppImages» (https://github.com/elripalda/RecompLauncher, commit 9c9ced0301 del 2026-12-18)
- Linux, launcher (estado a 2026-12-18): `src/main/platformcore.ts`, `src/main/installer.ts`, `src/main/manifest.ts` (`gameManifest`)
