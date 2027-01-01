# Donkey Kong Bananza · DKB PC Recomp

> **Aviso de antivirus (2026-12-09).** Windows Defender puso en cuarentena como troyano el `DKB-Setup.exe` de la v0.5.7; el proyecto lo da por un falso positivo (PR #651). El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: Lucas-blip-png/dkb-pc-recomp (rama por defecto `bananza`) · Licencia: GPL-3.0, más `LICENSE-MIT` para lo heredado de TotK · Inspeccionado: 2026-12-05
- Última release: v0.5.7 (2026-12-02) · Fichero de Windows: `DKB-Setup-0.5.7+024891d-windows.zip` (132 338 218 B, sha256 `7646a020122cd86e61293aa55889b700085d4ed036241d12a4dd233177c91138`) · `asset`: `^DKB-Setup-.*-windows\.zip$`
- La release trae además `DKB-Launcher.exe` (el actualizador del propio proyecto: **no instalarlo**), `dkb-release.txt` y paquetes para Linux y macOS.
- Manifiesto (`recomplauncher.json`): sí. La fuente es `tools/release/recomplauncher.json`.
  - `tools/make_release.py` cambia `program`/`start` a `DKB-Setup.exe` en el zip de Windows.
  - El zip va todo dentro de `DKB-Setup/`: `DKB-Setup.exe`, `bin/dkb_xlate.exe`, `bin/ninja.exe`, `llvm/`, `python/`, `installer/`, `recomp/`, `runtime/`, `tools/`, `dkb.ini.example` y `VERSION` (7167 ficheros, 452 MB).
- **La rama `bananza` ya tiene un manifiesto nuevo, que saldrá en la próxima release** (PR #651, cerrado; commits 2eb3ce2 y 5cc1547 del 2026-12-05). Este documento distingue entre v0.5.7 y HEAD.

## Qué pone el jugador

| id | rol | formatos | ¿obligatorio? | notas |
|---|---|---|---|---|
| `game` | (sin rol) | `.nup` o carpeta | sí | `.nup` base 1.0.0, con o sin 3.2.0 y DLC dentro; o una carpeta con `exefs/` (`main`, `sdk`, `rtld`, `main.npdm`) y `romfs/` (suelto, o `romfs.bin` + `index.json`) |
| `update` | update | `.nup` | no | 3.2.0 volcada aparte |
| `dlc` | dlc | `.nup` | no | DLC volcado aparte |

- **Sin keys:** el `.nup` no va cifrado. Para `.nx` existe `tools/extract_nx.py`, pero el manifiesto no acepta esa extensión.
- **Versiones válidas:** 1.0.0 (`dkb100`) y 3.2.0 (versión de título 458752, `dkb458752`); cualquier otra se rechaza (`dkb.nup_version`). Pasar una instalación de 1.0.0 a 3.2.0 exige una carpeta nueva (`docs/recomp-launcher.md`).
- **RomFS:** se rechaza si falta más del 1 % de los ficheros; con menos faltas, solo avisa.
- **Mensajes de error:**
  - v0.5.7: el error solo sale como texto de un `progress`, sin `wrong-input`.
  - HEAD: `wrong-input game|update|dlc <motivo>` y después el motivo como última línea normal (COPY_ERRORS en `installer/events.py`).
- **Cambios en HEAD:** `check.ids: ["040074A01BF12000","040074A01BF12800"]`; `--update=` y `--dlc=` por separado, para poder decir qué fichero falla; y `dkb.addon_needs_copy` si se elige un update o DLC nuevo sin la copia original.
- **Versión del launcher oficial** (`docs/recomp-launcher.md`): RecompLauncher 0.90 Beta 24 o posterior para update y DLC opcionales; Beta 68 o posterior para un build completo, porque las anteriores cortaban el build a los 5 minutos.

## Preparación (build)

**Configuración en v0.5.7 (lo que hay en el zip)**
- `program: DKB-Setup.exe`
- `args: --prepare --source={input:game} --nup={input:update} --nup={input:dlc} --dest {install}/game`
- `done: {install}/game/dkb.exe`; sin `keeps_copy`.
- Etiqueta: «Building the game from your copy (it compiles everything on this computer and takes a while)».

**Configuración en HEAD**
- `args: --prepare --source={input:game} --update={input:update} --dlc={input:dlc} --dest {install}/game`
- `done: {install}/game/.dkb-setup-done`; `keeps_copy: true`.
- `folders.game/logs/mods`, acción «Open Mods Folder» y `system` (windows 10 + vulkan 1.3).

**`DKB-Setup.exe`** (`installer/launcher/launcher.c`)
- Si recibe una opción de instalación (`--dest`, `--source`, `--prepare`, `--nup`, `--exefs`, `--romfs`, `--update`, `--clean`, `--uninstall`, `--play`…), le pasa sus manejadores estándar a `python\pythonw.exe -m installer.gui`, espera y devuelve el código.

**Salida con `--prepare`** (`LauncherReporter`, `installer/events.py`)
- **Solo** imprime `progress <fracción con 3 decimales> <texto>`, con textos de `installer/text/en.json`.
  - Cada paso planificado tiene la misma porción de la barra y la barra nunca retrocede.
  - Solo hay avance fino en dos casos: `check.dkb_hash` (ficheros i/N) y las descargas de DLSS, FSR4 y RenHDrum (bytes).
- Los avisos no imprimen nada.
- Al terminar bien: `progress 1.000 done`. **Nunca imprime «Already built».**
- Códigos de salida: 0, 1, 2 y 3 (bien, fallo, línea de órdenes mal, cancelado).
- **Mientras compila, no sale nada por stdout:**
  - `run_tool` manda la salida de la herramienta solo al log y emite un único `progress(step,'dkb_run')`.
  - El log de ninja (`[n/m]`, `build_game: N generated files…, J jobs`, `compile: X s`, `link: X s`) está en `{install}\temp\dkb-game-<sha256(str(dest).lower())[:12]>\logs\compile.log` (`work_folder` en `installer/bananza.py`; en Windows `layout.temp` es `<release>\temp`).
  - Hay más logs en la misma carpeta: `lift.log`, `dkb_shaders.log` e `install-*.log`.

**Pasos** (`installer/bananza.py`)

| Paso | Texto (en.json) |
|---|---|
| `check` | fases «Checking the ExeFS checksums» y «Checking the RomFS source files» |
| `dkb_data` | Copying ExeFS and verifying packed RomFS / Packing the RomFS |
| `dkb_translator` | Preparing the shader translator |
| `lift` | Translating the game code to C |
| `compile` | Compiling dkb.exe |
| `dkb_shaders` | Translating the game's shaders (once, a few minutes) |
| `dkb_wide` | Preparing ultrawide backgrounds and HUD layouts |
| `dkb_prompts` | Preparing controller button prompts |
| `dkb_fsr4` | AMD FSR 4 (optional download from AMD) |
| `dkb_dlss` | NVIDIA DLSS (optional download from NVIDIA) |
| `dkb_renhdrum` | RenHDrum controller haptics (small download from GitHub) |
| `dkb_verify` | Checking the completed installation (ejecuta `dkb.exe --selftest`) |
| `cleanup` | (sin texto propio) |

**`done`**
- v0.5.7: `dkb.exe` solo se reescribe si corre `compile`.
- HEAD: `.dkb-setup-done` se borra al empezar un `--prepare` y se escribe al final, con tmp + `os.replace`. Se reescribe en cada ejecución correcta.

**Duración:** el paso de shaders tarda «a few minutes» y ocupa unos 3 GB; la duración total no está en la documentación (no encontrado).

**Opciones** (el manifiesto no tiene `prepare.options`)
- `--dlss accept|off`: DLSS v310.9.16, licencia https://github.com/NVIDIA/DLSS/blob/v310.9.16/LICENSE.txt
- `--fsr4 accept|off`: FidelityFX SDK v2.4.0, licencia https://github.com/GPUOpen-LibrariesAndSDKs/FidelityFX-SDK/blob/v2.4.0/docs/license.md
- La aceptación se guarda en el estado por release: si cambia la versión fijada, hay que volver a aceptar.
- Otras opciones:
  - `--jobs` (6 por defecto), `--romfs-in-place`, `--nup-package latest|base`
  - `--clean`, `--uninstall` (conserva `profile/`, `dkb.ini` y `mods/`), `--delete-saves`
  - `--no-update-check` (o `DKB_NO_UPDATE_CHECK=1`)

**Requisitos** (`docs/requirements.md`)
- Windows 10/11 x64. CPU de 4 núcleos/8 hilos con AVX2 (se recomiendan 8/16); sin AVX2, la preparación compila sola para x86-64-v2 (más lento). **Un solo zip.**
- RAM: 16 GB más un archivo de paginación grande (se recomiendan 32 GB). GPU: Vulkan 1.3 con 4 GB de VRAM (se recomiendan 8 GB). Disco: unos 15 GB en SSD, más el volcado mientras dura la preparación.

## Partidas

- `saves: ["{install}/game/profile"]`.
- Dentro hay `account.uid` y `save/` (`docs/controls.md`, «input recording»).
- `--uninstall` respeta `profile/`, `dkb.ini` y `mods/`.
- Al reconstruir con `--prepare` o al actualizar se conserva `profile/` (`docs/installer.md`).

## Ajustes

**`game\dkb.ini`**
- Lo crea la preparación a partir de `dkb.ini.example` (todo comentado) y activa `lang = <idioma>` en `[language]` (`installer/ini.py`).
- Comentarios con `#` o `;`; las secciones solo agrupan; las claves no distinguen mayúsculas.
- **Si una clave se repite, gana la última línea** (`runtime/cfg.c:307`).
- Las variables `DKB_*` del entorno mandan sobre el fichero.
- Desde el juego (F1), `cfg_save` reescribe la última línea activa de la clave o la inserta tras la línea de ejemplo de **su sección**.

**Claves del manifiesto** (sin sección) y la sección donde las escribe el juego:
- `[display]`: `perf_overlay` (off/fps/counter/full/breakdown), `hdr` (0/1) y, en HEAD, `window_mode` y `preset` (custom/recommended/1–5).
- `[input]`: `mouse_camera` (0/1).
- `[frame rate]` (solo HEAD): `fps_limit` (30/40/60/120/display) y `realtime`.

**Otras útiles** (`dkb.ini.example`):
- `fps_limit` admite de 30 a 360, `display` o `unlimited`; por encima de 60 necesita `realtime = 1`.
- `window_size = 1920x1080`, `vk_present = mailbox`
- `upscaler = fsr|fsr3|fsr4|dlss`, `dlss_mode = auto`, `scene_res = auto`, `frame_gen = off`
- `fov = 100`, `volume = 100`, `menu_lang`, `renhdrum = off`, `antilag = 0`
- `amiibo =` y `amiibo_dir`

**En la línea de órdenes:** `dkb.exe --set CLAVE=VALOR` vale para una sola ejecución; una clave desconocida sale con 2.

## Mods

Fuente: `docs/mods.md` (HEAD).
- **Dónde van.** `{install}\game\mods\`; el juego la crea al primer arranque. `romfs_mods` en `[files]` (o `DKB_ROMFS_MODS`) apunta a otra carpeta, y `DKB_ROMFS_MODS=0` desactiva los mods.
- **Estructura.** Cada carpeta es un mod. Como raíz RomFS vale lo primero que exista:
  1. `<mod>/romfs/`
  2. `atmosphere/contents/<titleid>/romfs/`
  3. `contents/<titleid>/romfs/`
  4. la propia carpeta del mod
- **Ficheros sueltos.** Las carpetas con nombre de raíz RomFS y los ficheros sueltos forman el mod «loose», que tiene la prioridad más baja.
- **`mod.toml`** (opcional): `name`, `author`, `version` y `description`.
- **Orden.** En `[files]`: `mods_order` (de mayor a menor prioridad) y `mods_disabled`. Se gestiona desde F1 > Mods; los cambios valen al siguiente arranque.
- **Parches de código.** `exefs/` con `.ips`/IPS32 o `.pchtxt`. Los aplica **la preparación**: hay que volver a ejecutarla y vuelve a generar y compilar todo (el tiempo de un build completo).
- **Zips.** Un `.zip` dejado en `mods/` lo descomprime la siguiente preparación, o `python -m installer --dest <carpeta> --add-mod Foo.zip`.
  - Después se mueve a `mods/.zips/`.
  - Límites: 200 000 entradas y 8 GiB.
- **Origen.** GameBanana, juego 23092 (https://gamebanana.com/games/23092): 11 mods.
  - Los más descargados: DualSense/PlayStation Prompts (739119), Ultrawide + HUD Fix (737486) y Arabic (738129).

## Logros

- **El juego tiene los suyos desde la v0.7.3, pero solo para RecompLauncher:** los manda por su canal, `RL_SESSION`, y no los guarda en ningún fichero (`runtime/achievements.c` L3, L88–90 y L921–936). Recibirlos pide un permiso por escrito que no tenemos (ver `CLAUDE.md`).
- **El launcher tampoco puede poner los suyos**, leídos de la partida, como hace con otros juegos (2027-01-01): no se ha encontrado ninguna descripción pública de lo que guarda.

## Extras

- **Juego:**
  - Amiibo desde volcados propios (F1 > Amiibo, `docs/amiibo.md`).
  - Cooperativo local con un segundo mando como Pauline (#240).
  - HDR, FSR 3.1/4, DLSS y generación de fotogramas.
  - Hápticos RenHDrum, presets (`recommended`, 1–5) y perfiles para portátiles (Deck, Legion Go, Ally, Claw).
  - Online: no encontrado.
- **Arranque:** `start: DKB-Setup.exe --play {install}/game` espera al juego y devuelve su código; devuelve 1 si no hay instalación terminada. El log está en `game\logs\dkb.log`.
- **Enlaces:** Discord https://discord.gg/kCkDsqu37y, Ko-fi https://ko-fi.com/lucasblippng, GitHub Sponsors y Discussions.
- **Issues sobre el launcher:**
  - #586 (cerrado): código 120 por `OSError` al vaciar stdout, arreglado por #590.
  - #591 (abierto): el launcher abría la versión vieja tras un build cortado a los 5 min; arreglado con #609 y Beta 68.
  - #651 (cerrado): el manifiesto nuevo.
  - Cierres con 70 (#642) y 71 (#573, #562); rendimiento: #660 y #655.

## Qué debe hacer el launcher

1. **Barra de progreso real mientras compila.** En stdout no hay nada entre «Compiling dkb.exe» y el paso siguiente.
   - Con el paso en `compile` (texto «Compiling dkb.exe»), leer `[n/m]` del fichero más reciente de `{install}\temp\dkb-*\logs\compile.log`.
   - Calcular la fracción dentro del paso: `p = p0 + (p1-p0)·n/m`, donde `p0` es el `progress` del inicio de `compile` y `p1 = p0 + 1/k`, con `k` el número de pasos planificados. `k` se deduce de los saltos iguales entre pasos.
   - Si no, mostrar «n de m» con una subbarra.
   - En `lift` y `dkb_shaders` no hay contadores en stdout: mostrar el tiempo transcurrido.
2. **Mostrar el motivo de los fallos en v0.5.7.** El error llega solo como texto de `progress`, y `lastLines` descarta esas líneas.
   - Con salida distinta de 0, usar el último texto de `progress` como motivo.
   - HEAD ya imprime `wrong-input …` y una línea normal al final.
3. **Ajustes de `dkb.ini`: buscar las claves sin sección en todo el fichero.**
   - Problema: `config.ts` solo las busca antes de la primera sección, así que inserta un duplicado arriba. En cuanto F1 escribe `hdr = 1` en `[display]`, ese duplicado pierde («la última línea gana») y el ajuste del launcher no hace nada.
   - Arreglo: para INI planos (DKB, TotK, MKW), reescribir la última línea activa de la clave esté donde esté, o usar la sección de la lista de claves de arriba.
4. **Preparar el cambio a HEAD.**
   - `.dkb-setup-done` como `done`.
   - Con `keeps_copy`, quitar `--source=` cuando la copia guardada ya no exista: la documentación dice que el launcher «runs it without `--source` once the copy is gone».
   - Si el paso responde `wrong-input game` (`dkb.addon_needs_copy`), volver a pedir la copia.
5. **DLSS y FSR 4 como opciones del catálogo**, porque el manifiesto no las declara.
   - Casilla desmarcada con enlace a la licencia; al marcarla, se añade `--dlss accept` (GPU RTX) o `--fsr4 accept` (AMD).
   - Sin ellas, `upscaler = dlss|fsr4` no tiene DLL.
6. **Pestaña Mods.**
   - Listar `game\mods\*`, leer `mod.toml` y editar `mods_order` y `mods_disabled` en `[files]`.
   - Instalar zips de GameBanana 23092 dejándolos en `mods\` y ejecutando `DKB-Setup.exe --dest {install}\game --add-mod <zip>` (HEAD), o descomprimirlos en `mods\<nombre>\`.
   - Si un mod trae `exefs/`, avisar de que hace falta reconstruir (build completo).
7. **Traducir los textos de paso de la tabla y poner `exit_codes` en el catálogo**: 70 «error fatal», 71 «el juego se cerró por un fallo» y 1 al jugar «no hay instalación terminada, prepara de nuevo».

## Qué hace ya el launcher y qué falta

Hecho:

- **«N de M» mientras compila**, leído de `compile.log` (`progress_logs`).
- **Fallos de la v0.5.7:** si el paso solo habló por `progress`, su último texto es el motivo.
- **`dkb.ini`:** las claves sin sección se escriben en su última línea activa.
- **Reconstrucción sin la copia** y la regla `wrong-input game` del propio paso.
- **Casillas DLSS (RTX) y FSR 4 (Radeon)**, desmarcadas y con su licencia: `--dlss accept` y `--fsr4 accept`.
- **15 textos traducidos** y `exit_codes` 1, 70 y 71.
- **Ajustes:** escalado, límite de fotogramas y campo de visión, además de los del manifiesto.

Falta:

- **Pestaña Mods** (prioridad media).
  - Qué haría: `game\mods\*`, `mod.toml`, `mods_order` y `mods_disabled`, e instalar de GameBanana con `DKB-Setup.exe --add-mod`.
  - Motivo: el mismo que en TotK; falta el formato de mods por juego.
- **Aviso de reconstruir** (prioridad media, con la pestaña Mods): cuando un mod trae `exefs/`.
- **`.dkb-setup-done` como `done`** (cuando salga la release): hoy la release usa `{install}/game/dkb.exe`.
- **Logros** (prioridad media). Motivo: el juego solo los manda a RecompLauncher, y no se sabe cómo es su partida. Hace falta una de dos cosas: el permiso por escrito, o que el juego los guarde en un fichero.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v0.7.1; código en la etiqueta `v0.7.1`). Tiene aviso de antivirus: de sus releases solo se han mirado los nombres y los tamaños, sin descargar ni leer ningún fichero. Lo demás sale del código, la documentación y los issues.

### Fichero

- Hay dos ficheros para Linux, y ninguno es el juego: los dos lo compilan en el PC del jugador con su copia.
  - `DKB-Setup-<versión>-linux-x86_64.tar.gz` (4,7 MB): el paquete de fuentes. Lleva el código, el instalador de línea de órdenes, `setup.sh`, `play.sh` y `recomplauncher.json`, sin ningún binario. Compila con los paquetes del sistema (`tools/make_release_posix.py`, l. 1-10; `docs/installer.md`, l. 469-476; `README.md`, l. 266-268). Sale en las 17 releases.
  - `DKB-Setup-<versión>-x86_64.AppImage` (215 MB): el instalador con todo dentro (Python, LLVM, el sysroot de Steam Runtime 3 y la biblioteca del runtime ya compilada). Su `AppRun` abre la ventana de instalación (`tools/make_release_linux.py`, l. 1-12 y 508-524; `docs/installer.md`, l. 507-511). Sale desde la v0.4.0, también en la última.
  - Fuentes: inspección automática (`report.json`) y `.github/workflows/dkb-release.yml`, l. 4, 75, 100 y 147-159.
- **La elección automática (el `.tar.gz`) es la buena hoy.** Es el único que el launcher sabe preparar (ver abajo). No hace falta `linux.asset`.

### Qué trae y qué se abre

- El `.tar.gz` lleva en su raíz el `recomplauncher.json` de `tools/release/` tal cual (`tools/make_release.py`, l. 497-511; `docs/recomp-launcher.md`, l. 17-28):
  - prepara con `setup.sh --prepare --source={input:game} --update={input:update} --dlc={input:dlc} --dest {install}/game`, con `done` en `{install}/game/.dkb-setup-done` y `keeps_copy` (`tools/release/recomplauncher.json`, l. 28-34);
  - juega con `play.sh`, que abre `game/dkb` desde su carpeta, o sale con 1 si aún no está compilado (l. 35-37; `tools/release/play.sh`, l. 1-12);
  - partidas, carpetas, `dkb.ini` y ajustes, como en Windows (l. 38-49 y 55-134).
- El launcher lo usa tal cual: `setup.sh` (el primero de la lista) y `play.sh` son programas de Linux. Como el manifiesto dice qué abrir, no hace falta `exe`.
- El AppImage lleva otro manifiesto: prepara y juega con el `setup.sh` de dentro del AppImage (`--play {install}/game`) (`tools/make_release.py`, l. 506-511; `tools/make_release_linux.py`, l. 517-524 y 799). Está hecho para un launcher que lo descomprime, como RecompLauncher. Este launcher lo deja como un fichero y no vería nada de eso.

### Preparación

- `setup.sh` comprueba antes lo que hace falta. Si falta algo, lo dice y sale con 1 sin empezar (`tools/release/setup.sh`, l. 67-100 y 196-205; `docs/recomp-launcher.md`, l. 45-49):
  - Linux 6.7 o más nuevo, en x86-64;
  - clang, lld, ninja, las cabeceras de SDL3, Opus, libvpx, zstd y Vulkan, spirv-tools y git;
  - uv y el SDK de .NET 10: si solo faltan esos dos, los baja a `build/tools` y comprueba su SHA (uv, unos 20 MB; .NET, unos 200 MB) (l. 150-171).
- Con `RECOMPLAUNCHER=1` deja el Python de uv, su caché y las carpetas de .NET y NuGet en `build/`, dentro del juego (`setup.sh`, l. 207-218; `docs/recomp-launcher.md`, l. 41-43). Luego crea `.venv` con Python 3.12, instala sus paquetes y abre `python -m installer --game bananza` (l. 219-228). Necesita internet.
- El instalador es el de Windows, con las mismas líneas `progress` y `wrong-input` (`docs/installer.md`, l. 490-498).
  - Los textos del catálogo valen, menos uno: en Linux el paso de compilar empieza con «Compiling dkb», sin `.exe`, y esa línea sale en inglés hasta la siguiente, «Compiling dkb.exe», que sí está traducida (`installer/events.py`, l. 200-204; `installer/bananza.py`, l. 49 y 2259; `installer/text/en.json`, l. 5 y 321).
- **El registro de la compilación está en otro sitio.** En el paquete de fuentes, la carpeta temporal es `build/install-temp` (`installer/layout.py`, l. 149-163; `docs/recomp-launcher.md`, l. 58-59). El de la compilación queda en `{install}/build/install-temp/dkb-game-<huella>/logs/compile.log` (`installer/bananza.py`, l. 916, 1407, 1954-1963 y 2203). El `progress_logs` del catálogo (`{install}/temp/dkb-*/…`) es el de Windows: `linux.manifest` pone el de Linux.
- **Casillas.**
  - DLSS: en Linux, `--dlss accept` también baja el modelo, `libnvidia-ngx-dlss.so.310.9.16`, junto al juego (`installer/dlss.py`, l. 1-12 y 34-36; `installer/cli.py`, l. 196-198). La casilla del catálogo es `os: ["windows"]`: `linux.manifest` la abre también a Linux.
  - FSR 4: `--fsr4 accept` baja las bibliotecas de Windows. En Linux, AMD no publica la suya, y hay que poner aparte una para Vulkan (`docs/dkb-dlss.md`, l. 257-269). La casilla sigue solo en Windows.
  - Solo en Linux: `--fsr4fi accept` hace el paquete de la generación de fotogramas FSR 4 con la biblioteca de AMD (`docs/dkb-framegen.md`, l. 107-111; `installer/cli.py`, l. 186-190). Queda pendiente.
- En la Steam Deck faltan los paquetes de compilar y el sistema es de solo lectura: con el `.tar.gz`, la preparación se para en la comprobación.

### Partidas

- `{install}/game/profile`, igual que en el PC: todo va junto al ejecutable, en `game/` (`tools/release/recomplauncher.json`, l. 38; `docs/recomp-launcher.md`, l. 53 y 77-79).
- Dentro, la misma estructura en los dos sistemas: `save/<usuario>/`, `save-tx/`, `save-backup/`, `temp/` y `cache/` (`runtime/fs_host.c`, l. 4-17). La ruta es la misma con `{install}`: las copias van y vienen sin `linux.saves` (sin probar entre sistemas).

### Ajustes, mods y logros

- `{install}/game/dkb.ini` y `{install}/game/mods`, como en Windows (`tools/release/recomplauncher.json`, l. 39-49).
- El juego guarda la caché de shaders de Mesa en `game/mesa-cache` y le sube el límite a 10 GiB (`docs/installer.md`, l. 537-540).
- Escalado en Linux: FSR 3.1 va dentro; DLSS necesita una RTX con el controlador propietario de NVIDIA, no nouveau ni NVK (`docs/dkb-dlss.md`, l. 9-15); FSR 4, la biblioteca para Vulkan que pone el jugador (l. 257-269). `linux.manifest` lo explica en la ayuda de «Escalado».
- Logros: no se pueden enseñar (ver «Logros»).

### Requisitos y problemas

- Linux 6.7 o más nuevo (la protección contra escritura de `userfaultfd`), x86-64 y un controlador de Vulkan 1.3 con `VK_EXT_external_memory_host` (`tools/make_release_posix.py`, l. 63-66; `tools/release/recomplauncher.json`, l. 52). Además, los paquetes de la preparación.
- Es una versión preliminar: la compilación desde las fuentes está comprobada en AMD y NVIDIA, pero las partidas largas no (`tools/make_release_posix.py`, l. 60; `README.md`, l. 266-268).
- El AppImage pide otra cosa: glibc 2.34 para la preparación, y el juego que hace, 2.31 (`docs/installer.md`, l. 527-532).
- No hay issues abiertos de Linux que impidan jugar. Abiertos que salen en Linux o la Steam Deck: #524 y #571 (partículas que aparecen donde no deben), y #3 (pruebas en otras GPU).
- El proyecto no dice nada de Wine ni de Proton.

### Qué hace ya el launcher en Linux y qué falta

- Ya: baja el `.tar.gz`, lo descomprime con sus permisos, lee su manifiesto, lo prepara con `setup.sh` (barra, textos y errores) y lo abre con `play.sh`. Partidas, ajustes y mods, como en el PC.
- Con `linux.manifest`: la cuenta «[n/m]» mientras compila (leída del registro de Linux), la casilla de DLSS en Linux y la ayuda del escalado.
- Falta, prioridad alta: probar la preparación entera en Linux, con los paquetes instalados y una copia de prueba.
- Falta, prioridad media (launcher): poder nombrar en el manifiesto un `*.AppImage` aunque el fichero lleve la versión en el nombre. Así valdría el AppImage, que lo trae todo y sirve también en la Steam Deck: su preparación escribe en `--dest` y deja ahí dentro su carpeta temporal (`docs/installer.md`, l. 533-536; `docs/recomp-launcher.md`, l. 65-73).
- Falta, prioridad baja:
  - la casilla de la generación de fotogramas FSR 4 (`--fsr4fi accept`), solo en Linux, y el ajuste para usarla;
  - «Compiling dkb» en los `texts` del catálogo (vale para todos: en Windows no sale).

## Fuentes

- https://github.com/Lucas-blip-png/dkb-pc-recomp: README.md y release v0.5.7, con sus assets y sha256
- `tools/release/recomplauncher.json` (v0.5.7 y HEAD) y `tools/make_release.py`
- `installer/events.py`, `installer/bananza.py` (`run_tool`, `work_folder`, pasos), `installer/cli.py`, `installer/ini.py`, `installer/text/en.json`, `installer/launcher/launcher.c`, `installer/dlss.py`, `installer/fsr4.py` y `installer/renhdrum.py`, en las etiquetas v0.5.7 y `bananza`
- `docs/recomp-launcher.md`, `docs/mods.md`, `docs/requirements.md`, `docs/installer.md`, `docs/controls.md`, `docs/amiibo.md`, `dkb.ini.example` y `runtime/cfg.c`
- Issues y PR: #586, #590, #591, #595, #609, #651, #642, #573, #562, #660, #655 y #669
- GameBanana: https://gamebanana.com/apiv11/Game/23092/ProfilePage y `apiv11/Mod/Index` filtrado por juego 23092
- Launcher: `src/main/build.ts` (`BuildTracker`), `src/main/config.ts` y `src/main/launcher.ts`
- Linux (2026-12-18), en la etiqueta v0.7.1: `tools/make_release_posix.py`, `tools/make_release_linux.py`, `tools/make_release.py` (`build_sources`), `tools/release/setup.sh`, `tools/release/play.sh` y `tools/release/recomplauncher.json`; `.github/workflows/dkb-release.yml` y `dkb-linux.yml`
- Linux: `installer/bananza.py` (`work_folder`, `nested_work`, `run_tool`), `installer/layout.py`, `installer/events.py` (`LauncherReporter`), `installer/cli.py`, `installer/dlss.py`, `installer/fsr4.py`, `installer/text/en.json` y `runtime/fs_host.c`
- Linux: `README.md`, `docs/installer.md` («Linux release» y «Bananza Linux and macOS packages»), `docs/recomp-launcher.md`, `docs/requirements.md`, `docs/dkb-dlss.md` y `docs/dkb-framegen.md`; issues abiertos #3, #524 y #571, y búsquedas de linux, appimage, steam deck, setup.sh y proton
- Linux, del launcher: `src/main/manifestmerge.ts`, `src/main/manifest.ts` (`visibleOptions`), `src/main/build.ts` (`makeTranslator`), `src/main/launcher.ts` (`progress_logs`), `src/main/installer.ts` y `src/main/archive.ts`
