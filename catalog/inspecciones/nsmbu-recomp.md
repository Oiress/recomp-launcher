# New Super Mario Bros. U · NSMBU Recomp

- Repositorio: nsmbu-recomp/nsmbu-recomp · Licencia: MPL-2.0 · Inspeccionado: 2026-12-05
- Última release: v0.12.0 (2026-11-29) · Fichero de Windows: `NSMBU-v0.12.0-windows-x86_64.zip` (21,6 MB, sha256 `1ec5d8a0554f4eb766473ecf827005bef76b3e90606af52ccf20e0fffb0a39f9`) · `asset`: `^NSMBU-v\d+\.\d+\.\d+-windows-x86_64\.zip$`
  - La pre-release `issue-98` (2026-12-04) trae `NSMBU-v0.12.0-test.issue-98.6062951a-windows-x86_64.zip`, y la regex suelta `^NSMBU-.*-windows-x86_64\.zip$` también la cogería. También hay builds `windows-arm64`.
- Manifiesto (`recomplauncher.json`): sí, con el formato nuevo. Trae 5 inputs, `done`, `keeps_copy`, una `config` ini con 11 ajustes, `folders`, `actions`, `exit_codes`, `looks` y `system`.
- Zip: `NSMBU-v0.12.0-windows-x86_64/` contiene `NSMBU.exe`, `installer\`, `recomp\`, `sdk\`, `tools\` (`python\python.exe`, `bin\nsmbu-extract.exe`, «Setup in a console window.bat»), `portable.txt`, `VERSION.txt` y `recomplauncher.json`.

## Qué pone el jugador

**Inputs del manifiesto v0.12.0:**

| id | rol | formatos | notas |
|---|---|---|---|
| `game` | — | `.wua` · carpeta · `.wud/.wux/.iso` con `"requires": ["common"]` | `check.file: code/red-pro2.rpx`; `check.ids`: `0005000010101d00`, `0005000010101e00`, `000500001014b700`, `000500001014b800` |
| `common` | `key`, `shared: "wiiu.common-key"` | sin `formats` | Clave común de Wii U; solo hace falta con imágenes de disco |
| `disc-key` | opcional | fichero | `.key`, 16 bytes, 32 hex o `keys.txt` de Cemu; si no se da, `<imagen>.key` |
| `update` | `update`, opcional | carpeta | Actualización 1.3.0 (`code`, `content`, `meta`) para disco o carpeta base |
| `luigi` | `dlc`, opcional | carpeta | New Super Luigi U: la carpeta del add-on (`content/0010`) |

**Versiones (README).**
- Soportadas: USA `00050000-10101d00` v64 (1.3.0) y v0; Europa `00050000-10101e00` v80 (1.3.0) y v0.
- Parciales: NSMBU+NSLU de USA (`1014b700`) y de Europa (`1014b800`).
- Japón (`10101c00`): no soportada.
- Setup recomienda la 1.3.0 para usar mods («recommended for mods»).

**Claves** (`installer/setup.py`).
- Común: `--common-key <fichero>`, la variable `WIIU_COMMON_KEY` (32 hex), o un `common.key` o `keys.txt` junto a la imagen o en la carpeta de la release.
- De disco: `--disc-key`, o `<imagen>.key` junto a la imagen.
- Las carpetas `update/` y `dlc/` que estén junto a la imagen se recogen solas.
- Mensajes literales: «The Wii U common key is not correct (it is the same 16 bytes on every Wii U).» y «The disc key does not match this disc image. It must be the key dumped together with this disc.»

**`dumps`** (CRC32; 25.025.314.816 B).
- v0.12.0: Europe `b2e2cb84` y Europe + New Super Luigi U `d069637e`.
- main (sin publicar) añade USA (Rev 2) `0813698f` y USA + New Super Luigi U `95ed507f`.
- En main, el propio setup ya para un `.iso`/`.wud` crudo que tenga el tamaño de un disco conocido y no coincida: «This disc image does not match a known copy of New Super Mario Bros. U: <file>.»

## Preparación

**Orden.** `NSMBU.exe --console-setup --launcher-progress --yes --no-launch --no-shortcuts --data-dir {install}/data --image={input:game} --disc-key={input:disc-key} --common-key={input:common} --update-dir={input:update} --dlc-dir={input:luigi}`, con `done: ["{install}/data/install.json"]` y `keeps_copy: true`.
- `--console-setup` ejecuta `tools\python\python.exe installer\setup.py <args>` con la stdio heredada (`installer/gui/console_setup_win.cpp`).
- Si la salida va a una tubería, usa `CREATE_NO_WINDOW` (sin ventana).
- Pone `PYTHONDONTWRITEBYTECODE=1` y devuelve el código de salida de Python.

**Qué hace** (`installer/setup.py`, `installer/toolchains.json`), en orden:
1. Comprueba la copia y las claves.
2. Descarga el compilador fijado `llvm-mingw-20260922-ucrt-x86_64.zip` (190.725.905 B, SHA-256 verificado) a `data\toolchain\`.
3. Extrae la imagen o el `.wua` a `data\game\`. Una carpeta ya extraída no se copia: «It is used where it is; nothing is copied.»
4. Traduce el código a C, compila y enlaza `data\bin\nsmbu.exe`.
5. Precompila los shaders.
6. Escribe `data\bin\portable.txt` y `data\install.json`. Las claves de `install.json` son `version`, `platform`, `exe`, `game_dir`, `portable`, `installed`, `toolchain` y `placeholder_code`.

**Formato** (`launcher_progress`): `progress %.2f <texto>`, siempre con 2 decimales y entre 0 y 1.
- Al empezar cada paso: `(n-1)/total` y el título del paso.
- Durante el paso: la fracción global y `<etiqueta>: <detalle>`, como mucho cada 0,2 s salvo que cambie el porcentaje.
- Etiquetas: `compiler`, `extracting`, `checking the archive`, `copying`, `translating`, `compiling`, `shaders`.

**Pasos de una imagen:**
```
progress 0.00 Checking the disc image and keys
progress 0.14 Getting the compiler
progress 0.29 Extracting the game files
progress 0.43 Translating the game code to C
progress 0.57 Compiling the game code (the longest step: several minutes)
progress 0.71 Building the game
progress 0.86 Precompiling shaders
Done. Saves are in <data>\nsmbu\save
progress 1.00 Done
```
- `.wua`: igual, pero el primer paso es «Checking the Cemu archive».
- Carpeta (sin copia): «Checking the game folder» en 0.00, y luego 0.17, 0.33, 0.50, 0.67 y 0.83.
- Ya extraída (actualización o reparación): 0.00, 0.20, 0.40, 0.60 y 0.80.

**Otras líneas sin `progress`:** «New Super Mario Bros. U - native PC port, setup <versión>», «Install folder: <data>», «  Downloading <url>», «  Disc key: found <x>.key».

**Errores.** «Setup stopped: <motivo>» y «Details are in <data>\setup.log», con código 1; Ctrl+C sale con 130. Nunca imprime `wrong-input`, tampoco en main. Motivos útiles:
- falta una clave: «missing … (non-interactive mode: pass it on the command line)»; ruta: si `{install}\data` pasa de 179 caracteres, «The install folder's path is too long for Windows …»;
- poco disco: «not enough free disk space in <data> for building (2 GB needed)», «… for the compiler (… needed)», «not enough free disk space in <data>: <n> needed» (copia + 1 GB).

**«Already built».** Sí lo imprime: `progress 1.00 Already built` cuando el juego ya está instalado, el modo no es interactivo y la `version` de `install.json` es la de la release. No compara la copia ni los inputs. Nuestro `BuildTracker` ya lo reconoce (`src/main/build.ts`, regex numérica y `/already built/i`).

**Trampa.** Si `data\game\` (o el `game_dir` de `install.json`) tiene ficheros válidos, setup reconstruye desde ahí. En ese caso ignora `--image`, `--update-dir` y `--dlc-dir`.

**Cuánto tarda.** «a few minutes», según el README y el manifiesto; no hay cifra exacta. La primera vez hay que sumar la descarga del compilador, unos 191 MB.

**Al jugar.** `NSMBU.exe --data-dir {install}/data` comprueba `install.json`: misma versión que `sdk/manifest.json`, y que existan el exe y `game/code/red-pro2.rpx`.
- Lanza `data\bin\nsmbu.exe --game <game_dir> --save <data>\nsmbu\save` desde la carpeta `data` (`installer/gui/setup_gui.cpp`).
- Con `RECOMPLAUNCHER` definida (y distinta de «0») espera y devuelve el código del juego.
- Shift o `--setup` abren el instalador.

## Partidas

- **Carpeta de usuario.** `data\bin\portable.txt` la fija en `{install}\data\nsmbu` (`host::config_dir()`, `runtime/src/platform/host.h`).
- **Partida.** `{install}\data\nsmbu\save\user\rp_personal_savedata.dat` y `{install}\data\nsmbu\save\common\rp_savedata.dat` (`save_dir`, `import_save` en setup.py).
- **Estados de guardado** (`runtime/src/save/savestate.cpp`, `docs/features/portable-save-states.md`), en `{install}\data\nsmbu\states\`:
  - `slotN.nsstate` (portátil, unos 90 KB, texto `clave = valor`, máx. 128 KB) o `slotN.bin` (completo, 270–300 MB, no compartible).
  - `auto\autoN.*` (Crash Recovery) y `full_save_states.cfg`. `NSMBU_STATE_DIR` cambia la carpeta.
- **Otros ficheros** en `{install}\data\nsmbu\`: `settings.ini`, `controls.json`, `mods.json`, `mods\`, `shadercache\` y `logs\`.
- **Manifiesto.** `saves` incluye `data/nsmbu/save`, `settings.ini` y `controls.json`, pero no `states\`.
- **Importar una partida de Cemu o Wii U.** Setup solo lo ofrece en modo interactivo.
  - Copia `rp_personal_savedata.dat` a `save\user\` y `rp_savedata.dat` a `save\common\`.
  - Antes mueve la partida anterior a `save.backup-<fecha>`.

## Ajustes

**`settings.ini`.** `{install}\data\nsmbu\settings.ini` (config `main`, ini), con estas claves:
- `tvFullScreen`; `resScale` (1/2/3); `aspect` (`16:9`, `window`, `16:10`, `21:9`, `32:9`).
- Fotogramas: `fps60`, `fpsCustom`, `interpFps`, `fpsUnlocked`.
- Presentación: `vkPresentMode` (0 = v-sync, 1 = baja latencia, 2 = off) con `vkPresentChosen`.
- `fxaa`; `aniso`; `drcMode` (`off`/`window`/`pip`/`auto`).
- `language` (0–11; el 5 es español); `audioVolume` (0–1); `audioMute`.

**Variables de entorno** (`docs/developer/env.md`):
- `NSMBU_INTERP_FPS`: tope de fotogramas; 30, 60, 120, 144, 165 o 240, o cualquier valor entre 60 y 1000.
- `NSMBU_INTERP=0/1`; `NSMBU_UNCAPPED=1`; `NSMBU_FULL_SAVE_STATES=0/1`.
- `NSMBU_LOG_FILE`: con `0` no escribe fichero.

**Opciones del juego** (README): `--renderer vulkan`, `--open W-C` (entra en un nivel y salta la intro), `--game` y `--save`.

**Controles.** F12 o R3 abren los ajustes; F11 o Alt+Intro, pantalla completa; Shift+F1–F5 guarda un estado y F1–F5 lo carga; F10, captura; M, silencio. Se guardan en `controls.json`.

## Mods

**Gestor dentro del juego** (`runtime/src/mods/packages.cpp` y `content.cpp`). Está en F12 > Mods.
- Raíz: `{install}\data\nsmbu\mods\<carpeta>\`, más `mods.json` (`format_version: 1`, `hot_reload`, `enabled{id: bool}`, `config`).
- Acepta `manifest.json`, packs gráficos de Cemu (id `cemu.<id>`) y packs de contenido (`rules.txt` + un único `content/`; id = nombre de la carpeta o `content.<slug>`).
- Rechaza `code`/`aoc`, `.asm`, `patches.txt`, `*_vs.txt`, `*_ps.txt`, `.glsl`, `.rpx`, `.rpl` y los packs cuyo `titleIds` o carpeta SDCafiine `00050000…` sea de otra versión o región.
- Los de contenido piden reiniciar el juego.
- CHANGELOG de v0.12.0: «Drop a folder with `rules.txt` and a `content/` tree into the mods folder, enable it in the Mods tab, then restart.» `docs/modding/mod-manager.md` y `cemu.md` siguen diciendo que se rechazan: están desfasados.

**Integración con el launcher.** Solo en main, sin publicar («A mod that the launcher turns on is on when the game starts.»).
- Carpeta extra: `{install}\mods\` si existe `{install}\portable.txt`, o la que diga `NSMBU_LAUNCHER_MODS`.
- `ModsDB.ini`: la ruta que ponga `[CPKREDIR] ModsDbIni=` en `{install}\cpkredir.ini`; si no, `{install}\mods\ModsDB.ini`.
- Formato: `[Main] ActiveModCount=N` y `ActiveMod0..N-1=<id>`; `[Mods] <id>=<ruta a mod.ini>`. Se empareja por la carpeta padre de esa ruta.
- Solo enciende mods (pone `enabled[<id>]=true`); nunca los apaga.
- main también añade al manifiesto `"mods": {"gamebanana": 6391, "loader": "hmm", "user": "NSMBU"}`.

**GameBanana.** «New Super Mario Bros. U / New Super Luigi U», id 6391: 73 mods (Full Mods, Skins, Levels, Saves). La #101 es un cierre (C0000005) al arrancar con un mod («OtherSMBU_HalloweenSpecial»); no dice de dónde salió.

## Logros

- El juego no tiene. Buscar «achievement» o «RL_SESSION» en el código no da nada, el árbol no tiene ficheros de logros y el manifiesto no los menciona. La Wii U no tenía logros de sistema.
- **Los pone el launcher: 19**, en español, con la lista `nsmbu` del catálogo: monedas estrella 6, mundos 10 y New Super Luigi U 3. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `{install}\data\nsmbu\save\common\rp_savedata.dat`, que solo se lee (`src/main/savereaders/mario.ts`, `nsmbu`): las monedas estrella de cada nivel y las vidas. Tiene seis partidas: las tres primeras, de la aventura de Mario; las otras tres, de New Super Luigi U. Antes comprueba la suma de control de cada una.
  - El formato, de [universal-save-editor](https://github.com/Lucasifium/universal-save-editor): los datos, no su código.
  - No hay uno por terminar la aventura: no se ha encontrado dónde lo apunta.
- **Comprobado con partidas de verdad** de la consola, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`). Una tiene las 246 monedas estrella de Mario y las 246 de Luigi, y salen exactas.
- RecompAchievements tendría otra vía, una lista «memory», pero su licencia exige permiso por escrito para launchers.

## Extras

- **`looks`.** `allowed: false`, con el motivo «This port draws with its own Vulkan or Metal renderer, so the launcher's picture looks do not apply.» Nuestro launcher no tiene `looks`.
- **`actions`.** `saves` abre `data/nsmbu/save`; `logs` abre `data/nsmbu/logs` (o `data`); `cache`, «Clear shader cache», vacía `{install}\data\nsmbu\shadercache`.
- **`exit_codes`.** `"1"`: «The game closed because it could not start. Open Logs, or set the game up again from its page.»
- **`system`.** Windows 10 y Vulkan 1.1.
- **Cooperativo local.** Hasta 4 jugadores; en v0.12.0 solo el jugador 1 puede ser el GamePad y los demás son Pro Controller. En main (#98), con los discos originales v0 los jugadores 2 a 4 son un Wii Remote.
- **Logs** (`docs/user/logs.md`). Juego: `{install}\data\nsmbu\logs\nsmbu.log`, `nsmbu-previous.log`, `crash-AAAAMMDD-HHMMSS.log`. Setup: `{install}\data\setup.log` y `setup-window.log` (si no se puede escribir, `%TEMP%\NSMBU setup.log`).
- **Requisitos.** Windows 10/11 x64 con Vulkan. SmartScreen avisa porque no está firmado.
- **Enlaces.** El README enlaza a https://recomplauncher.com/game/nsmbu-recomp. Discord: no encontrado (las plantillas de issues no traen enlaces, `blank_issues_enabled: false`). Sin wiki ni Discussions.
- **Issues abiertas.** #98: el mando del jugador 2 falla con discos v0 (corregido en las builds de prueba `issue-98`, no en v0.12.0). #101: cierre con un mod. #99: el jefe final no lanza la escena (USA 1.3.0). #77: Bowser invisible. #69: sombras de nubes pixeladas.

## Qué debe hacer el launcher

1. **Pedir las claves de los discos.**
   - Si la copia es `.wud`, `.wux` o `.iso`, la clave común debe ser obligatoria: hay que respetar `formats[].requires` y guardarla una sola vez como `wiiu.common-key` para todos los juegos de Wii U.
   - La clave de disco hay que pedirla si no hay un `<imagen>.key` al lado.
   - Hoy `runPrepare` nunca exige inputs con `role: key` o `shared` (`src/main/launcher.ts`). Sin ellos, setup para con «missing … (non-interactive mode: pass it on the command line)».
2. **Rehacer de verdad al cambiar `game`, `update` o `luigi` después de preparar.**
   - Ahora setup contesta «Already built» o reconstruye desde `data\game\` sin aplicar el cambio.
   - Antes de repreparar hay que borrar `{install}\data\install.json`. Si la copia se extrajo, también `{install}\data\game\`; si era una carpeta usada en sitio, no.
3. **Pestaña Mods.**
   - Con v0.12.0: un botón «Abrir carpeta de mods» (`{install}\data\nsmbu\mods`). Para activar un mod: F12 > Mods y reiniciar, o escribir `enabled` en `mods.json` con el id que calcula el juego.
   - Con la próxima release: descargar de GameBanana 6391 a `{install}\mods\<carpeta>\`, con `rules.txt` y `content\` en la raíz, y escribir `{install}\mods\ModsDB.ini`.
   - Para apagar uno, borrar la carpeta o poner `false` en `mods.json`, porque el juego no apaga nada.
   - Avisar de que los mods con `.asm` o `patches.txt` no funcionan.
4. **Catálogo.** La `asset` estricta de arriba (deja fuera las `-test.issue-NN` y `arm64`) y `exe: ["NSMBU.exe"]`.
5. **Copias de partidas.**
   - Añadir `{install}\data\nsmbu\states\*.nsstate`. Los `slot*.bin` ya se saltan porque pasan de 64 MB.
   - Ofrecer «Importar partida de Cemu»: `rp_personal_savedata.dat` a `save\user\` y `rp_savedata.dat` a `save\common\`.
6. **Avisos de la preparación.** La primera vez baja unos 191 MB; necesita 2 GB libres para compilar, más el tamaño de la copia + 1 GB para extraerla; `{install}\data` no puede pasar de 179 caracteres.
   - Una carpeta elegida no se puede mover ni borrar, porque se usa en sitio. Ofrecer «Borrar compilador» (`{install}\data\toolchain\`).
7. **Ya está bien.** «Already built» se reconoce, `exit_codes` se aplica y una actualización conserva `data\` (`moveOver` no borra). No hace falta comprobar `dumps`: el setup de main ya lo hace.

## Qué hace ya el launcher y qué falta

Hecho:

- **Claves.**
  - La clave común es obligatoria con `.wud`, `.wux` o `.iso`, y se guarda una vez para todos los juegos de Wii U.
  - La del disco se pide si no hay `.key` al lado de la imagen.
- **Rehacer al cambiar de copia** (`reset_on_change`): se borran `data\install.json` y `data\game`.
- **Copias de partidas** con los estados `*.nsstate`.
- **Textos y errores:** 22 textos traducidos (espacio, ruta larga…), 4 reglas de `wrong_input` y `exit_codes` 1.
- **Carpetas** de partidas, registros, mods y estados, y la herramienta «Vaciar la caché de shaders».
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Mods de GameBanana** (prioridad media): con la próxima release (`{install}\mods` y `ModsDB.ini`).
- **Importar una partida de Cemu** (prioridad baja).
- **«Borrar el compilador»** (prioridad baja).
  - Motivo: falta comprobar con el juego que no usa `data\toolchain` al jugar, porque `install.json` guarda su ruta.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v0.16.0, del 2026-12-17; su zip de Linux, leído por rangos; el código, en la etiqueta `v0.16.0`). Este informe se escribió con la v0.12.0. Para Linux se ha mirado la v0.16.0.

### Fichero

- La release trae, para Linux:
  - `NSMBU-v0.16.0-linux-x86_64.zip` (44,8 MB);
  - `NSMBU-v0.16.0-linux-x86_64.AppImage` (34 MB);
  - y los dos de arm64 (inspección automática, `report.md`).
- El launcher elige el zip: el zip puntúa 10,5 y el AppImage 10, y los dos suman 2 por `x86_64` (`src/main/platformcore.ts`, l. 100-119). Es el bueno.
  - El zip lleva `portable.txt`: todo queda en `{install}/data`.
  - El AppImage no lo lleva, porque su montaje es de solo lectura. Así guarda en `~/.local/share/nsmbu` y `~/.config/nsmbu` (`installer/README.md`, l. 30-35).
- No hace falta `linux.asset`, aunque la ventaja del zip es de medio punto.
  - Un `linux.asset` solo de `x86_64` dejaría fuera a los PC con arm64, que la heurística sí atiende.
  - Con las preliminares encendidas, la heurística coge el zip de Linux de `devel-build`. En Windows pasa lo mismo cuando el `asset` no casa con nada.
- Dentro van una carpeta raíz, que el launcher quita (`src/main/archive.ts`, l. 179-187), y en ella:
  - `nsmbu-launcher`, `installer/`, `recomp/`, `sdk/` y `tools/`;
  - `portable.txt`, `NSMBU.desktop` y `recomplauncher.json`.

### Qué abre y preparación

- El zip trae su `recomplauncher.json`, y manda él. `start` y `prepare` nombran `nsmbu-launcher` primero, y en Linux se resuelve a ese (`src/main/manifest.ts`, l. 174-181). No hace falta `linux.exe`.
- La preparación es la de Windows: `nsmbu-launcher --console-setup --launcher-progress --yes --no-launch … --data-dir {install}/data`, con la misma barra (`progress`), `done` y `keeps_copy`.
- **En Linux necesita `python3` en el sistema.**
  - `--console-setup` hace `execvp("python3", … installer/setup.py …)`, sin otra salida (`installer/gui/setup_gui.cpp`, l. 2518-2533).
  - Sin él, para con «Setup could not start python3».
  - `setup.py` pide Python 3.8 o más nuevo (`installer/README.md`, l. 49 y 116-118).
  - El instalador en terminal (`tools/setup-in-terminal.sh`) sí baja un Python si no hay (l. 144-152), pero el launcher no lo usa.
- La primera vez baja el compilador: zig 0.16.0 para `x86_64-linux-gnu.2.35`, unos 55 MB, de ziglang.org (`installer/toolchains.json`; `installer/README.md`, l. 144-150). Lo deja en `{install}/data/toolchain/`. En Windows son unos 191 MB.
- Los textos de la preparación del catálogo valen igual. Los de Windows (ruta larga) no salen en Linux.

### Partidas

- Con `portable.txt`, todo va a `{install}/data`, como en Windows (`portable.txt`; `installer/README.md`, l. 9-21):
  - las partidas, en `{install}/data/nsmbu/save`;
  - `settings.ini`, `controls.json` y los estados `*.nsstate`, en `{install}/data/nsmbu/`.
- Las `saves` del manifiesto y el `saves_add` del catálogo valen tal cual. No hace falta `linux.saves`: con las mismas entradas, las copias van y vienen entre Windows y Linux (`src/main/saves.ts`, l. 83-96).
- Los ficheros de partida son los del juego de Wii U, los mismos en los dos sistemas. Que una copia de Windows se lea en Linux no se ha probado.

### Ajustes, mods y logros

- `settings.ini` en `{install}/data/nsmbu/`: los 11 ajustes del manifiesto valen en Linux.
- Mods: `{install}/data/nsmbu/mods`, como en Windows. GameBanana 6391 (`mods` del manifiesto).
- Logros: los del launcher, como en Windows (`{install}/data/nsmbu/save`).

### Requisitos y problemas

- x86-64 o arm64, glibc 2.35 o más nueva y un controlador con Vulkan 1.1 (`README.md`, l. 132; `system.linux` del manifiesto).
- El programa de instalación usa el SDL3 que va en el zip, en `sdk/runtime` (`installer/README.md`, l. 96-99).
- `python3` (3.8 o más nuevo) para prepararlo desde el launcher.
- Issues: ninguno abierto de Linux a 2026-12-18 (abiertos: #139, #137, #132, #131 y #69).
  - #55 (cerrado): se cerraba al abrir los ajustes en Linux. Era el montaje de solo lectura del AppImage.
  - #120 (cerrado): un segundo mando que no respondía en una Steam Deck. Lo mandó otro launcher, RecompLauncher (`[RL-135921]`).
- Proton: no hace falta.

### Qué hace ya el launcher en Linux y qué falta

- Ya:
  - elige el zip (no el AppImage) y abre `nsmbu-launcher`;
  - prepara con su barra;
  - copia `{install}/data/nsmbu/save`, los ajustes y los estados.
- Hecho (2026-12-19): una `note` en la entrada `linux` que dice que hace falta `python3`.
- Falta, prioridad baja:
  - comprobar `python3` antes de preparar;
  - fijar el zip, sin dejar fuera arm64, si cambia la puntuación.
- Sin probar en un Linux de verdad: no se ha preparado ni abierto el juego.

## Fuentes

- Releases: https://github.com/nsmbu-recomp/nsmbu-recomp/releases/tag/v0.12.0 · https://github.com/nsmbu-recomp/nsmbu-recomp/releases/tag/issue-98
- Manifiesto: https://github.com/nsmbu-recomp/nsmbu-recomp/blob/v0.12.0/recomplauncher.json (y el de `main`).
- Instalador (https://github.com/nsmbu-recomp/nsmbu-recomp/tree/v0.12.0/installer): `setup.py`, `toolchains.json`, `README.md`, `gui/console_setup_win.cpp`, `gui/setup_gui.cpp`; y `installer/setup.py` de `main`.
- Runtime: `runtime/src/mods/packages.cpp` (v0.12.0 y main), `runtime/src/mods/content.cpp` y `runtime/src/platform/host.h` (main), `runtime/src/save/savestate.cpp` (v0.12.0).
- Documentación (main): `README.md`, `CHANGELOG.md`, `docs/user/recomp-launcher.md`, `docs/user/logs.md`, `docs/features/portable-save-states.md`, `docs/developer/env.md`, `docs/modding/mod-manager.md`, `docs/modding/cemu.md`, `.github/ISSUE_TEMPLATE/config.yml`.
- Issues: https://github.com/nsmbu-recomp/nsmbu-recomp/issues/98 (29 comentarios leídos), #101, #99, #77, #69.
- GameBanana: https://gamebanana.com/games/6391 · https://api.gamebanana.com/Core/List/Like?itemtype=Game&field=name&match=New%20Super%20Mario%20Bros.%20U
- RecompAchievements: https://github.com/elripalda/RecompAchievements (README).
- Especificación: https://recomplauncher.com/schema/recomplauncher.json y el `DEVELOPERS.md` de RecompLauncher (la copia del encargo).
- Launcher (`E:\Github\Recomp-Launcher\src\main\`): `build.ts`, `launcher.ts` (`runPrepare`), `manifest.ts`, `saves.ts`, `mods.ts` (solo Modtopia), `achievements.ts` (solo Community Achievements).
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs nsmbu-recomp/nsmbu-recomp --linux`, que lee por rangos el zip de Linux de la v0.16.0: `recomplauncher.json`, `portable.txt`, `NSMBU.desktop`, `README.md`, `installer/README.md` e `installer/toolchains.json`;
  - `installer/gui/setup_gui.cpp` en la etiqueta `v0.16.0`;
  - issues #55 y #120 (cerrados) y la lista de abiertos;
  - launcher: `src/main/platformcore.ts` (`scoreLinuxAsset`), `archive.ts` (`unwrapRoot`), `manifest.ts` (`resolveProgram`) y `saves.ts` (`saveTargets`).
