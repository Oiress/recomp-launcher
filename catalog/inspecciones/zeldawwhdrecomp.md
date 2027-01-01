# Zelda: The Wind Waker HD · Wind Waker HD Recomp

> **Aviso de antivirus (2026-12-10).** Windows Defender marcó como troyano el zip de Windows de la v0.2.1 (#38) y el de la v0.3.0 (#228). En la v0.2.6 lo marcaron varios antivirus de VirusTotal (#58). El proyecto dice que son falsos positivos. En esta inspección, los ficheros de sus releases no se han descargado, instalado ni ejecutado: solo se han leído por rangos. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: ZeldaWWHDRecomp/ZeldaWWHDRecomp · Licencia: MPL-2.0 · Inspeccionado: 2026-12-10 · Partida compartida con Android: 2026-12-29
- Última release: v0.6.2 (2026-12-10) · Fichero de Windows: `WindWakerHD-v0.6.2-windows-x86_64.zip` (85,5 MB, 89 685 438 bytes, sha256 `839946df50c00a8ad266a8e34e298c9ea82bf6044fce635597f01ee38728af34`) · `asset`: `^WindWakerHD-v\d+\.\d+\.\d+-windows-x86_64\.zip$` · `releaseTag`: `^v\d+\.\d+\.\d+$`
- Manifiesto (`recomplauncher.json`): no, ni en el zip ni en el repositorio (`main` y `devel` dan 404) ([I]; [G]).
  - Tampoco imprime el protocolo `progress`: el código no tiene `--launcher-progress` ni lee `RECOMPLAUNCHER` (búsqueda en [W]).
- Zip ([I]): 1821 ficheros y 270 MB descomprimido, dentro de `WindWakerHD-v0.6.2-windows-x86_64/`.
  - Lleva `Wind Waker HD.exe`, `portable.txt`, `VERSION.txt`, `runtime\`, `sdk\` y `third-party-licenses\`.
  - En `tools\`: «Setup in a console window.bat», `bin\wwhd-extract.exe`, `bin\wwhd-rando.exe` y `python\` (el Python embebible oficial).
- Releases ([G]): 27. Las estables se etiquetan `v<X.Y.Z>`, de v0.1.0 (2026-10-05) a v0.6.2.
  - Su zip de Windows siempre se ha llamado `WindWakerHD-v<versión>-windows-x86_64.zip`. Desde v0.2.13 hay también `windows-arm64`, y desde v0.2.12, APK de Android. Cada release trae `SHA256SUMS.txt` y `vt-report.json`.
  - `devel-build` es una preliminar nocturna con la etiqueta fija. Cada noche (a las 02:23 UTC, si `devel` ha cambiado) se borra con su etiqueta y se vuelve a crear ([W] `.github/workflows/release.yml` L38–41, L49–62 y L1303–1311). Hoy trae `WindWakerHD-v0.6.1-devel.67f8f1ca-windows-x86_64.zip`.
  - `appimage-runtime-8f39b89` (2026-10-12) es una release estable que no es del juego («build input, not a game release»): `runtime-aarch64`, `runtime-x86_64` y una licencia.
  - Por las dos, la entrada lleva `releaseTag` (ver «Qué debe hacer el launcher»).
- Fuentes abreviadas: **[W]** ZeldaWWHDRecomp en `v0.6.2` (`0ba6a4b`); **[RN]** las notas de la release v0.6.2; **[M]** ZeldaWWHDRecomp/ZeldaWWHDMods, su `index.json` en `82b0ca4`; **[A]** el informe del port de Android (`android/wwhd-recomp.md`); **[I]** la inspección automática (`scripts/inspect-repo.mjs`) del 2026-12-10; **[G]** la API de GitHub el 2026-12-10 (releases e issues); **[L]** este launcher. «L…» son líneas. Las rutas sin prefijo son de [W].
- Comparado con NSMBU Recomp (`nsmbu-recomp.md`): el mismo tipo de port de Wii U y el mismo instalador (`setup.py` con el Python de la release, `--console-setup`, el mismo compilador fijado y todo en `data\`).
  - Aquí no hay manifiesto ni protocolo `progress`.
  - Una copia elegida expresamente siempre manda: no está la «trampa» de NSMBU.
- El id `zeldawwhdrecomp` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio, y de ahí salen las imágenes (`art`).

## Qué pone el jugador

- **Juego.** The Wind Waker HD de Wii U, versión 0: la del disco o la eShop, sin la actualización (`README.md` L94–106). Valen las tres regiones (`docs/builds.md` L12–18; `tools/recomp/builds.py` L173–174; `tools/recomp/builds/eu.json` y `jp.json` L3–4):

| Región | Título | SHA-256 de `code/cking.rpx` |
|---|---|---|
| USA | `00050000-10143500` | `c4f0ab300542e0bfc462696850534e71db2ad02288a7eb55e5a4cd4062f16153` |
| Europa | `00050000-10143600` | `f9f461738949a09481dc1a31c01ad27db813c4c6058fdd7d015624a4146bbf0b` |
| Japón | `00050000-10143400` | `91183a3dffade4931490ed143620ad4fe97cef5e1d24239ab4be215d1959de8f` |

- **Comprobación.** Setup compara ese SHA-256 antes de traducir. Si no coincide con ninguno, explica qué usar; por ejemplo, ante una carpeta con la actualización copiada encima (README L102–106; `tools/installer/setup.py` L1459–1496).
  - El proyecto da las sumas de `cking.rpx`. No he encontrado sumas de las imágenes `.wud` o `.wux`, como las que da NSMBU.
- **Formatos** (README L85–99; `setup.py` L3920–3925):
  - una imagen de disco `.wux` o `.wud`, con sus claves;
  - un archivo de Cemu `.wua`, sin claves. Setup solo usa el juego, versión 0: la actualización y los DLC que lleve dentro no se usan. Comprueba la suma del archivo antes de extraer;
  - una carpeta ya extraída con `code`, `content` y `meta` (de dumpling o de Cemu), o su `code/cking.rpx`. Se usa donde está, sin copiarla.
  - Una imagen o un `.wua` se extraen en `{install}\data\game`, unos 1,7 GB (README L86–88; `tools/installer/README.md` L15).
  - Una carpeta hecha con un randomizer no vale: setup la rechaza y pide importar la semilla (`setup.py` L3924–3925 y L4196–4199; ver «Extras»).
- **Claves.** Solo con una imagen de disco (README L89–93; `setup.py` L679–728 y L4407–4421):
  - **La del disco.** Un `<imagen>.key` junto a la imagen se usa solo. Si no, `--disc-key` con su fichero o con el `keys.txt` de Cemu.
  - **La común de Wii U.** 16 bytes, la misma en todas las consolas. Vale un fichero, el `keys.txt` de Cemu, la variable `WIIU_COMMON_KEY` o un `common.key` junto a la imagen o en la carpeta de la release.
  - **Qué lee de los ficheros** (L679–728): 16 bytes tal cual, o 32 cifras hexadecimales (sin contar espacios, `0x` ni guiones). Del `keys.txt` de Cemu, las líneas que empiezan por 32 cifras hexadecimales, con comentarios `#`, `;` y `//`. Como mucho 1 MiB. Un fichero con varias claves puede dar las dos.
  - Setup comprueba las claves antes de extraer nada. No las guarda ni las escribe en ningún registro (README L91–93).
  - Su ventana manda una clave pegada por una tubería, nunca en la línea de órdenes (`tools/installer/gui/setup_gui.cpp` L15–16). El launcher solo le pasa la ruta del fichero que elige el jugador.
- **Mensajes de las claves y la copia** (`setup.py` L1306–1308, L3523, L4423–4432, L4481 y L4498):
  - «The Wii U common key is not correct (it is the same 16 bytes on every Wii U).» y «That is not a Wii U common key: it must be 16 raw bytes or 32 hex digits.»;
  - «You entered the Wii U common key as the disc key. …»;
  - «The disc key does not match this disc image. It must be the key dumped together with this disc.», «No valid disc key was supplied. …» y «The disc key is needed: …»;
  - «This file is not a readable Wii U disc image (.wux or .wud).», «This file is not a readable Cemu Wii U archive (.wua).» y «The disc image is damaged.»;
  - «this disc is not The Wind Waker HD (title id …)».
- **Idiomas.** Solo los que trae la copia: la de USA, inglés, francés y español; la europea, también alemán e italiano; la japonesa, japonés (README L106–109 y L441–446).

## Preparación

- **Qué hace.** La release no trae código del juego. La primera vez, el juego se prepara con tu copia: extrae, traduce el código a C y lo compila con un compilador fijado. Según el README, unos dos minutos. Después, cada arranque abre el juego directamente (README L57–62 y L101).
- **El programa.** `Wind Waker HD.exe` es la ventana de preparación (SDL3 y Dear ImGui) y también el que abre el juego. Todo el trabajo lo hace `tools\installer\setup.py` con el Python de la release (`setup_gui.cpp` L1–13).
  - Sin argumentos, si el juego está preparado, lo abre y sale con 0; si no, abre la ventana (`setup_gui.cpp` L2474–2550). Preparado quiere decir que la `version` de `data\install.json` es la de `sdk\manifest.json` y que existen el exe y `game\code\cking.rpx`.
  - El juego se abre así: `data\bin\wwhd.exe --game <game_dir> --save <data>\save`, desde la carpeta `data`, sin esperarlo (`setup_gui.cpp` L362–392). El launcher lo sigue por sus procesos dentro de la carpeta del juego ([L] `src/main/launcher.ts` L281 y L298–300).
  - Mayús al abrirlo, o `--setup`, abren la ventana aunque esté preparado (README L111–113).
  - `--console-setup <args>` tiene que ser el primer argumento. Ejecuta `tools\python\python.exe -X utf8 tools\installer\setup.py <args>` con la entrada y la salida que recibe, sin ventana si no hay consola y con `PYTHONDONTWRITEBYTECODE=1`. Devuelve el código de salida de Python (`tools/installer/gui/console_setup_win.cpp` L95–144; installer README L173–176).
- **Orden para el launcher**, sin ventana:
  ```
  Wind Waker HD.exe --console-setup --yes --no-launch --no-shortcuts (--image=<.wux, .wud o .wua> | --game-dir=<carpeta>) [--common-key=<fichero>] [--disc-key=<fichero>]
  ```
  - `--yes`: sin preguntas (`setup.py` L3978). Lo que preguntaría toma su valor por defecto: no importa partidas (L3067–3071), no crea accesos directos, deja el compilador (L4348–4365) y, en una instalación nueva, no activa los mods de código (L3929 y L3325–3400).
  - `--image`: `.wux` o `.wud`. Un `.wua` se toma como `--archive` (L3920–3921 y L4192–4193). Una carpeta pasada como `--image` falla con «disc image not found» (L3509).
  - `--game-dir`: la carpeta extraída (L3924).
  - `--no-launch` y `--no-shortcuts` (L3979–3980).
  - No hace falta `--data-dir`: el `portable.txt` de la raíz de la release pone todo en `{install}\data` (`setup.py` L70–73 y L759–763; installer README L8–21).
- **Pasos** (`setup.py` L3215–3243). Cada uno empieza con una línea vacía y `[n/total] <título>` (L323–329):

| Copia | Pasos |
|---|---|
| Imagen (7) | `Checking the disc image and keys`, `Getting the compiler`, `Extracting the game files`, `Translating the game code to C`, `Compiling the game code (the longest step: several minutes)`, `Building the game` y `Preparing shaders` |
| `.wua` (7) | igual, pero el primero es `Checking the Cemu archive` |
| Carpeta (6) | `Checking the game folder`, el compilador, traducir, compilar, `Building the game` y los shaders. Con `portable.txt` no copia la carpeta |
| Ya extraída (5): actualizar o reparar | el compilador, traducir, compilar, `Building the game` y los shaders |

- **Avance dentro de cada paso** (`Progress`, L332–363). Sin terminal, imprime `  <etiqueta> <n>% <detalle>` cada vez que cambia la decena, y cada línea sale al momento (L314–320 y L354–355):
  - `compiler` (la descarga, con los MB) y `Unpacking the compiler` («4,200 of 10,412 files»);
  - `extracting`, `checking the archive` y `copying`;
  - `compiling` («N of M files») y `Preparing shaders`.
- **Otras líneas:**
  - al empezar: «The Legend of Zelda: The Wind Waker HD - native PC port, setup <versión>», «This release contains no game files. …» e «Install folder: <data>» (L4137–4145);
  - «  Downloading <url>» (L856–880) y «  Getting the compiler (…, … download, once).» (L1193–1262);
  - «  Using the game files in <carpeta> (not copied)» (L3572), «  Linking...» y «  Built <exe>» (L3631–3645);
  - al acabar: «Done. Saves are in <data>\save» (L4363).
- **Qué descarga.** En Windows, solo el compilador (`tools/installer/toolchains.json` L8–14):
  - `llvm-mingw-20260922-ucrt-x86_64.zip`, 190 725 905 bytes, SHA-256 `e3ad77d117a4bea19a7a3b333341824d79a5a371004a10e25b8504e7b3047666`, de las releases de GitHub de mstorsjo/llvm-mingw;
  - lo baja a `data\toolchain\`, comprueba el SHA-256, lo descomprime (unos 10 400 ficheros) y borra el zip (`setup.py` L1193–1262; installer README L184–196). Antes pide libre seis veces su tamaño;
  - hace 6 intentos (L830). Si fallan, explica cómo bajarlo con el navegador y ponerlo en la carpeta del juego (L816–827). Un zip puesto así, con el SHA-256 correcto, se usa (L800–813; #113);
  - Python no lo descarga nunca en Windows: usa el de la release (L939–950).
  - El compilador se queda en `data\toolchain\` para reparar y para los mods de código (installer README L20). El README dice que se puede borrar al final y que se vuelve a bajar al reparar (L130–133).
- **Qué deja** (installer README L11–21; `setup.py` L3644–3648):
  - `data\bin\wwhd.exe` y `data\bin\portable.txt`, y `data\game\` si extrajo la copia;
  - `data\install.json` (`version`, `platform`, `exe`, `data_dir`, `game_dir`, `portable`, `installed`, `toolchain`, `placeholder_code` y `code_mods`) y `data\setup.log`;
  - las cachés `data\code-translations\` y `data\code-objects\` (installer README L77–114) y la de shaders, `data\user\shader-prebuild\` (README L860–861).
- **Espacio y ruta** (`setup.py`):
  - extraer pide lo que ocupa el juego más 1 GB (L1570–1580); compilar, 2 GB (L3597); el compilador, seis veces su zip (L1193–1262);
  - la carpeta `data` no puede pasar de 180 caracteres (L108 y L180–198; #144). Lo mira antes de descargar nada (L3194–3197);
  - en total, unos 5 GB con una imagen. Es una estimación: el proyecto no da la cifra.
- **Cuando falla** (L4008–4031):
  - imprime «Setup stopped: <motivo>» y «Details are in <data>\setup.log», y sale con 1. Ctrl+C sale con 130, y unas opciones que no entiende, con 2;
  - sin `--image` ni `--game-dir` y sin juego preparado, con `--yes` para con «missing What do you have? (non-interactive mode: pass it on the command line)» (L4240–4250 y L455–490).
- **Ya preparado** (L4233–4237). Con la misma versión, imprime «Already installed (0.6.2).», sale con 0 y no toca nada. El launcher lo da por bueno porque `data\install.json` sigue ahí ([L] `launcher.ts` L612–640).
- **Una copia elegida siempre manda** (L4181–4199). `--image`, un `.wua` o `--game-dir` van antes que lo ya preparado: cambiar de copia rehace el juego con la nueva. Si se dan una imagen y una carpeta, gana la imagen.
- **Actualizar** (L4238–4239 y L3202). Con otra versión y sin copia, reconstruye desde el `game_dir` de `install.json`: la carpeta del jugador o `data\game`.
  - Tarda casi como la primera vez. Casi todas las versiones cambian el traductor o las cabeceras del runtime, y las cachés sirven de poco (respuesta del proyecto en #1028, 2026-12-10).
  - El README aconseja descomprimir cada versión en otra carpeta y traerse `data\game`, las partidas y los ajustes (L149–155).
  - Setup también sabe actualizar en la misma carpeta: «update to <versión> (keeps your game files and saves)» (L4204–4209). Para pasar de una carpeta a otra está `--update-from` (L3973–3976).
- **Versión «decomp».** Otra forma de construirlo, opcional y solo con la copia de USA: usa el código de la decompilación donde está verificado. El proyecto recomienda la normal (`docs/decomp-build.md` L1–25; `setup.py` L3935–3946). El launcher no la necesita.

## Partidas

- **Todo va en `{install}\data`**: el juego, la copia extraída, las partidas, los ajustes, las cachés y los registros. Nada va a las carpetas del usuario, salvo que se marque «add a shortcut» (README L149–155).
  - El juego usa `<carpeta del exe>\..\user` como carpeta de usuario si hay un `portable.txt` junto al exe. Con `data\bin\portable.txt`, es `data\user`. Si no, `%APPDATA%\WWHD`; `WWHD_USER_DIR` la cambia (`runtime/src/platform/host.h` L198–257).
- **Partida: `data\save\`**, porque el juego se abre con `--save <data>\save` (`setup_gui.cpp` L362–392; `setup.py` L2791):
  - `user\cking.sav`, las fotos (`user\cking_pic<N>_<M>.sav` y `user\cking_pic_order<N>.sav`) y `user\cking_playlog.sav` (`runtime/src/mods/save_folder.h` L153–161);
  - `common\`, lo común de la consola (`runtime/src/hle/fs.cpp` L492–494).
- **Carpeta de usuario `data\user\`:**
  - `settings.ini` (ver «Ajustes»); `controls.json`, con mandos, teclas y atajos (`runtime/src/input_map.cpp` L1916; README L529–531); `achievements.json` (ver «Logros»);
  - `states\`, los estados de guardado (`runtime/src/savestate.cpp` L306–325);
  - `shadercache\` (`vk-*.bin`; `runtime/src/gfx/vulkan/backend.cpp` L473–479) y `shader-prebuild\` (README L860–861);
  - `screenshots\` (`runtime/src/screenshot.cpp` L201–212);
  - `ModManager\` (ver «Mods»), `save-folder.json` y `save-profiles\`.
- **Estados de guardado** (README L588–608):
  - 5 ranuras. Mayús+F1 a F5 guardan; F2 a F5 cargan, y F6 carga la 1;
  - `slotN.wwstate` ocupa pocos KB y se puede compartir. Con mods de historia, `slotN.wwstate.records` va al lado;
  - los completos, `slotN.bin`, ocupan unos 270 MB y van apagados de serie. Llevan código y datos del juego: «never share them»;
  - Crash Recovery, apagado de serie, guarda en `states\auto\` (unos 260 MB cada uno).
- **Copias del propio juego:** `data\save-backups\<AAAA-MM-DD_HH-MM-SS>-<motivo>\`. Guarda las 10 últimas automáticas (`runtime/src/mods/save_backup.h` L4–9, L37 y L107).
- **Otras partidas:**
  - las del randomizer, en `data\save-randomizer-<sha256>\user\` (`setup.py` L2931–2940; `runtime/src/randomizer_identity.h` L18);
  - las de un mod con su propio perfil de partida, en `data\save-<clave>\`, con sus copias en `data\save-backups-<clave>\` y sus preferencias en `data\user\save-profiles\<clave>\` (`runtime/src/mods/save_profile.h` L179–199).
- **Carpeta en la nube** (Settings → Saves → Save folder; README L783–811):
  - allí solo va la partida. Lo apunta `data\user\save-folder.json` (`folder`, `copy_from`, `had_save`), y vale solo para ese PC (`save_folder.h` L5 y L55–75);
  - mientras se juega, el juego deja `wwhd-playing.lock` en esa carpeta (L280 y L728–741);
  - el `--save` con la carpeta de la propia instalación no cuenta como elección (`runtime/src/main.cpp` L820–831). Con una carpeta elegida, la partida no está en `data\save` y el launcher no la ve.
- **Traer una partida.** La ventana de preparación ofrece traer una carpeta con `cking.sav` (de Cemu o de una Wii U), un `.gci` de GameCube (convertido a HD) o las partidas y ajustes de otra instalación, copiados y no movidos (README L101–106; `setup_gui.cpp` L1–6). Sin preguntas (`--yes`) no lo ofrece (`setup.py` L3067–3071).
  - El conversor de GameCube es `tools/savegame/gc2hd.py`, probado con 167 partidas (README L813–828).
- **Registros.** `data\setup.log` (`setup.py` L3186–3191) y `data\captures\`: los informes de fallo y, con `logFile=1`, `wwhd.log` y `wwhd-previous.log` (`main.cpp` L392–416). El juego corre en `data` (installer README L17).
- **Qué copiar.** Las cinco entradas de `saves` de la entrada propuesta, en este orden:

| Posición | Ruta | Qué |
|---|---|---|
| 0 | `{install}/data/save` | la partida (carpeta) |
| 1 | `{install}/data/user/settings.ini` | los ajustes |
| 2 | `{install}/data/user/controls.json` | mandos, teclas y atajos |
| 3 | `{install}/data/user/achievements.json` | los logros del mod integrado |
| 4 | `{install}/data/user/states/*.wwstate*` | los estados que se pueden compartir, con sus `.records` |

- **Qué no copiar:**
  - los `slotN.bin` (llevan código y datos del juego), `states\auto\`, las cachés de shaders y `save-backups`;
  - `ModManager\`. Su `profiles.json` guarda qué mods de código se han aprobado (`native_trust`, `docs/mod-manager.md` L276–301): traerlo de otro equipo los aprobaría sin preguntar.
- **Qué no se puede copiar hoy:** `save-randomizer-*` y `save-<clave>` son carpetas, y en `saves` un `*` solo coge ficheros ([L] `src/main/saves.ts` L65 y L107).

### Partida compartida con Android

**Se comparte desde la app 0.7.9**: la entrada de Android lleva `crossSave`.

- **En el móvil.** La partida está en `Android/data/org.wwhdrecomp.wwhd/files/save` (`{data}`), con la misma forma que `data\save` del PC (`android/app/src/main/java/org/wwhdrecomp/wwhd/SaveFiles.java` L16–31). Lo de `data\user\` está en `{data}/config/wwhd` (`runtime/src/main.cpp` L527–532).
  - Este launcher llega ahí con su servicio de partidas de `Android/data` (depuración inalámbrica). Detalles en [A], «Partidas compartidas con el PC».
- **Qué se comparte**, por su posición en las `saves`:

| Posición | PC | Móvil |
|---|---|---|
| 0 | `{install}/data/save` | `{data}/save` |
| 3 | `{install}/data/user/achievements.json` | `{data}/config/wwhd/achievements.json` |
| 4 | `{install}/data/user/states/*.wwstate*` | `{data}/config/wwhd/states/*.wwstate*` |

- **Qué no:** los ajustes y los controles (posiciones 1 y 2), que son de cada equipo, y los estados completos (`slotN.bin`), que llevan código y datos del juego. Lo del randomizer y lo de los perfiles de mods, el móvil lo copia en su parte y el PC no lo copia (ver arriba).
- **Mismo formato.**
  - La partida la escribe el mismo código en todas las plataformas, en `user\` y `common\` (`runtime/src/hle/fs.cpp` L490–496). `cking.sav` no lleva la región: la de EE. UU. y la de Europa valen en los dos (`tools/savegame/README.md` L41–42 y L208).
  - Los estados `.wwstate` cargan en «any session of the same game, any build» (`docs/portable-save-states.md` L11). El juego rechaza los de otra región y los de otro perfil de partida (`runtime/src/savestate.cpp` L1541–1544).
  - Los logros son el mismo fichero (`runtime/src/mods/achievements.cpp` L77–81).
- **Versiones.** El APK y el zip salen en la misma release, con el mismo número. No hace falta `versions: "own"`.
- **Con una carpeta elegida en el juego** (Settings → Saves → Save folder), la partida del PC no está en `data\save`: ni se copia ni se comparte. En la v0.6.3, aún sin publicar, los estados pueden ir también a esa carpeta (#1124).
- **La carpeta en el almacenamiento del móvil ya no hace falta.** #973, que la pide, sigue abierto. La v0.6.3 trae otra cosa: una copia de las partidas en la carpeta que elija el jugador (#1064), sin cambiar dónde guarda el juego.
- **Probado** (2026-12-29) con el código del launcher y ficheros inventados: el PC pone la copia del móvil, en Windows y en Linux, sin tocar los ajustes, los controles, las imágenes ni los estados completos, y antes guarda la que había. Con el juego de verdad, sin probar.

## Ajustes

- **Fichero:** `data\user\settings.ini`, o el de `WWHD_SETTINGS` (`runtime/src/gfx/vulkan/overlay_sdl.cpp` L1–6 y L51–80).
  - Una línea `clave=valor` por ajuste, sin secciones; `#` empieza un comentario. Corta en el primer `=` sin quitar espacios. El launcher ya escribe `clave=valor` sin espacios ([L] `src/main/config.ts` L49–97).
  - Lo lee al arrancar (`load_saved_options`, L300–356). Cuando algo cambia en el juego, lo vuelve a leer y lo escribe entero, con la cabecera «# Wind Waker HD settings (settings overlay, Esc or F1)», a través de un fichero temporal (L51–80 y L225–230).
  - Una variable `WWHD_*` gana al valor guardado, y entonces no se guarda (L223–230).
  - Con el juego abierto, el launcher no cambia los ajustes ([L] `src/main/ipc.ts` L472).
- **Claves que ofrece la entrada:**

| Clave | Por defecto | Valores | Fuente |
|---|---|---|---|
| `tvFullScreen` | `0` | `0`, `1`. En el juego, F11 o Alt+Intro, y recuerda la última | `overlay_sdl.cpp` L370–383 y L400–434; README L263–265 |
| `drcMode` | `window` | `window`, `pip`, `auto`, `off`, `gamepad`. No cuenta en el modo juego de gamescope | `gfx/display_modes.h` L27; `display_modes.cpp` L52–56; `overlay_sdl.cpp` L272–283 y L352–356 |
| `resScale` | `1` | `1`, `1.5`, `2`, `3` (de 1280x720 a 3840x2160); admite de 1 a 4 | `gfx/vulkan/surfaces.cpp` L118–151; `settings.cpp` L67; `overlay/overlay.cpp` L1168 |
| `fps60` | `0` | `0` (30 fps), `1` (fotogramas intercalados). Un `2` antiguo pasa a 60 | `interp.cpp` L322–340; `overlay_sdl.cpp` L255 y L335 |
| `interpFps` | `60` | `40`, `60`, `90`, `120`, `240`. 40 pide una pantalla de 40, 80 o 120 Hz; 90, una de 90 o 180 Hz o con VRR | `interp.cpp` L153–171 y L296–315 |
| `fpsGenerated` | `0` | `0`, `1` («60 fps (generated)»). Se lee después de `fps60`, que lo apaga | `overlay_sdl.cpp` L259 y L336 |
| `vkPresentMode` | `0` | `0` FIFO («Vsync (smooth)»), `1` MAILBOX («Low latency»), `2` IMMEDIATE («Off (may tear)») | `gfx/vulkan/settings.h` L27; `settings.cpp` L28–40; `overlay.cpp` L1513 |
| `fxaa` · `aniso` | `0` · `0` | `0`, `1`: FXAA y filtrado anisotrópico 16x | `settings.cpp` L22–23; `overlay.cpp` L1432–1436 |
| `aoMode` | `2` | `0` «AO: original», `1` «AO: centre fix», `2` «AO: centre + noise fix» | `settings.cpp` L13; `overlay.cpp` L1383 |
| `scaleFilter` | `0` | `0` «Smooth», `1` «Sharp», `2` «Integer scale (pixel exact)» | `settings.cpp` L24; `overlay.cpp` L2030–2036 |
| `language` | `1` | `0` ja, `1` en, `2` fr, `3` de, `4` it, `5` es (hasta 11). Uno que el disco no trae pasa a inglés, o al primero del disco. Se lee una vez al arrancar | `hle/coreinit_misc.cpp` L104–160; `overlay.cpp` L3764–3797 |
| `logFile` | `0` | `0`, `1`: escribe `data\captures\wwhd.log` | `main.cpp` L392–416; `overlay.cpp` L1690–1699 |

- **Otras claves, que la entrada no ofrece** (`overlay_sdl.cpp` L225–268):
  - `language_region` (`eu` o `jp`): los paquetes de idioma, experimentales. La entrada cambia `language` y no la toca;
  - `aoHires`, `bloomStrength`, `grassDistance`, `horizonHaze`, `cloudShadows`, `fullLight`, `sharpText`, `shadowEdges`, `shadowRims`, `cloudStyle`, `sharpen`, `vibrance`, `fps60Paced`, `fpsHighPaced` y `displayVrr`;
  - `vkDevice`, la gráfica elegida (vacío: la automática). Si la elegida no puede enseñar la imagen, el juego vuelve a la automática (`gfx/vulkan/gpu_start_guard.h` L1–40).
- **HDR y 3D.** El HDR (Vulkan y scRGB; en Windows hace falta «Use HDR») y el 3D estereoscópico (experimental) están en el menú del juego (README L547–564). No he buscado sus claves.
- **Controles.** Van en `controls.json`, con los atajos (README L529–531). F1 abre los ajustes del juego (README L438). El launcher no los toca.
- **Atajos de gráficos** (README L534–539 y L263–270): 6 (60 fps), R (resolución), 8 (FXAA), O (oclusión), N (anisotrópico), F10 (captura) y Ctrl+G (pantalla del GamePad).

## Mods

- **Gestor dentro del juego:** F1 → Mods (README L720–746; `docs/mod-manager.md` L28–60).
  - Built-in: una lista fija (cámara, escalar, velocidad, puertas rápidas, avance rápido…), todos apagados.
  - Community: el catálogo, los mods importados (`.wwhdmod` o carpetas) y los packs gráficos de Cemu.
  - More: perfiles, el soporte de mods de código, el juego de GameCube para mods y el modo Speedrun «Classic Wind Waker».
- **Carpeta:** `data\user\ModManager\`, con `Mods\<id>\manifest.json` y `profiles.json` (`docs/mod-manager.md` L414–418).
- **Mods de código** (`docs/mod-manager.md` L88–103 y L276–301):
  - el primero pide recompilar el juego con el soporte de mods de código (unos 5 minutos), y el juego se reinicia solo. Usa el compilador de `data\toolchain`;
  - antes enseña qué hace el mod y pide confirmarlo. Lo aprobado queda en `profiles.json` (`native_trust`).
- **Catálogo de la comunidad:** ZeldaWWHDRecomp/ZeldaWWHDMods, con su `index.json` (`format_version` 1). El juego lo lee de la dirección de `runtime/src/overlay/mods_tab.h` L72. En `82b0ca4` ([M]):
  - 16 mods, todos de código (`kind: guest`) y para las copias de USA y Europa, no para la japonesa;
  - piden la versión 0.5.2 o más (`sky-island`, la 0.6.2). Licencia MPL-2.0 (`hd-minimap`, también MIT);
  - 7 son experimentales (`dark-link`, `dragon`, `enemy-hp-bars`, `haunted-sea`, `phantom-stalker`, `rito-letter` y `story-chart`), y 5 necesitan `story-notebook`;
  - cada uno es un zip de las releases de ese repositorio, con su tamaño y su SHA-256;
  - `gc-minimap` pide el Wind Waker de GameCube del jugador (`gc_wind_waker`) y ejecuta su `tools/prepare.py` (`docs/mod-manager.md` L305–318).
- **Qué hace el launcher:** enseñar la carpeta. Instalar mods y aprobar los de código lo hace el juego, con su propia confirmación. Así, el código de un mod solo se activa si lo decide el jugador.

## Logros

- **Mod integrado «Achievements»**, apagado de serie. Sale del fork de GreenNaugahyde (`db65d60`) (`runtime/src/mods/achievements.cpp` L1–20).
- **Fichero:** `data\user\achievements.json`, o el de `WWHD_ACHIEVEMENTS_FILE` (L74–80).
  - Formato: `{"format":1,"all":{<logro>:<ms>},"files":{"<n.º de partida>:<nombre>":{<logro>:<ms>}}}`, en milisegundos desde 1970 (`runtime/src/mods/achievements_store.h` L1–13 y L60–104; `achievements.cpp` L422).
- **99 logros** en seis grupos: Story, Items, Songs, Quests, Collect y Gallery (`runtime/src/mods/achievements_goals.h` L120–236).
- No es RecompAchievements: es un fichero que escribe el propio juego.
- **El launcher los enseña:** lee `achievements.json`, y los nombres, las descripciones y los puntos (722 en total) de `achievements_goals.h`, de su repositorio en la versión instalada. No se copian aquí, así que van al día solos. Salen en inglés.
  - Cuenta lo conseguido en todas las partidas (`all`).
  - La ficha dice que el mod viene apagado y que se enciende en los mods del juego. El launcher no lo enciende.
  - Comprobado con la lista de verdad y un fichero hecho a mano (`tests/logros.mjs`), no jugando.

## Extras

- **Randomizer** (`docs/randomizer-experiment.md`):
  - trae TWWHD Randomizer 1.2.0 (MIT) como `tools\bin\wwhd-rando.exe`. Las semillas oficiales son solo para la copia de USA (L1–9);
  - se usa en el juego, en Settings › Randomizer: preajustes, permalink, Customize, «Make this game» e «Import seed» (L13–43). También en la ventana de preparación (L68–80);
  - una semilla tarda unos 10 s, y su primera compilación, como la del juego. Cada una ocupa unos 500 MB. La versión decomp no las hace (L62–66);
  - sus partidas van aparte, en `save-randomizer-<sha256>` (L111–115). No admite carreras ni plando (L151–159);
  - «Windows gameplay is untested» (L166–170);
  - por línea de órdenes: `--randomize` con `--rando-preset beginner|standard|everything`, `--rando-permalink`, `--rando-settings`, `--rando-seed` o `--rando-new-seed`; también `--import-seed`, `--list-seeds` (JSON), `--play-seed <id>|vanilla` y `--delete-seed` (`setup.py` L3949–3963; doc L176–192). Las semillas quedan en `data\randomizer\seeds\<id>\`.
  - **¿Lo puede ofrecer el launcher?** Con la línea de órdenes, sí, pero las acciones no tienen campos para pedir un permalink ni unos ajustes, y correrían como una sesión de juego, sin barra de progreso. El juego ya lo hace todo en su página. Se deja allí, y en la acción «Ventana de preparación del juego».
- **Paquetes de idioma** (experimentales): la ventana de preparación añade los idiomas de una copia europea o japonesa (`setup.py` L4220–4229; README L444–446; `docs/language-packs.md`).
- **Dos ventanas:** la tele y el GamePad. Cerrar la de la tele cierra el juego; cerrar la del GamePad solo la esconde (README L263–270 y L435–436).
- **Hasta 240 fps**, sin pasar de lo que da la pantalla (README L928–932). Mandos de Xbox, PlayStation, Switch Pro y MFi (README L610).

## Requisitos

- Windows 10 1903 o más nuevo, u 11, en x86-64. El zip `windows-arm64` solo funciona en ARM64 (README L69–73).
- Una gráfica con Vulkan 1.3, o 1.1 o 1.2 con `VK_KHR_dynamic_rendering` (README L70–71).
- CPU y RAM: el proyecto no da mínimos. Ningún `CMakeLists.txt` ni `.cmake` pide `-march`, `-mavx` ni `x86-64-v*` (búsqueda en [W]).
- Disco: unos 5 GB libres al preparar con una imagen (ver «Preparación»).
- No está firmado: SmartScreen avisa la primera vez («More info › Run anyway») (README L130–131).
- La ruta de `data` no puede pasar de 180 caracteres (`setup.py` L108). Hasta v0.6.2, una carpeta con `[ ]` en el nombre rompía la versión decomp (#997; `CHANGELOG.md` L77–86).

## Enlaces

- Discord: https://discord.gg/dhFYzCJUAm (README L3)
- Mods: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDMods (`overlay/mods_tab.h` L72)
- Discussions: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/discussions ([G]). No tiene wiki ni web propia.
- La decompilación que usa la versión decomp, https://github.com/ZeldaWWHDDecomp/wwhd (`docs/decomp-build.md` L5–6), es de otra organización: no va en `links`.

## Issues abiertos que afectan a jugar (25 abiertos)

- #836: en Windows, con una RX 9070 XT, `VK_ERROR_DEVICE_LOST` al navegar cerca de un punto de rescate. Son dos fallos. Uno se arregló vaciando las cachés (los `vk-*.bin` del juego y la del controlador de AMD); el otro, solo a 30 fps, sigue abierto.
- #1029: invertir la cámara solo vale fuera de la primera persona, y en primera persona va al revés (v0.6.2).
- #1026: la ventana de preparación no se desplaza en pantallas pequeñas y esconde los botones. Está arreglado en devel, que además se maneja con el mando.
- #1028: actualizar recompila casi todo y tarda casi como instalar.
- #178: rendimiento en Steam Deck (76 comentarios).
- Solo de Android: #988 (el control de saturación no hace nada) y #973 (carpeta de partidas elegida).
- El resto son peticiones: #1033, #1023, #1016, #950, #937, #848, #843, #841, #828, #764, #588, #556, #500, #468, #444, #286, #132 y #57.
- Cerrados que importan: #997, #999 y #1001 (setup, arreglados en v0.6.2); #388 (descomprimir el compilador con un antivirus); #144 (ruta larga); #113 (descarga del compilador).

## Antivirus

- **Avisos en los issues** ([G], leídos el 2026-12-10):
  - #38 (2026-10-06): Windows Defender, `Trojan:Win32/Tecabans.STV!cl`, en `WindWakerHD-v0.2.1-windows-x86_64.zip`; lo borró. Un colaborador contesta que es un falso positivo.
  - #58 (2026-10-07): la v0.2.6, marcada como troyano por varios motores de VirusTotal. El proyecto: 7 de las 9 detecciones son `Gen:Variant.Lazy` (del motor de BitDefender), y 58 de 67 motores la dan limpia. En v0.2.7 quitó PowerShell, pasó al Python embebible firmado y añadió los datos de versión; desde entonces, cada release pasa por VirusTotal. Después, tres personas cuentan que Windows 11 borró el `.exe` de la v0.2.8 y de la v0.2.9.
  - #84 (2026-10-08): la v0.2.8; Windows no deja descargarla. El proyecto: Linux y macOS, 0 detecciones; los ficheros de Windows, 8 de 66, todas heurísticas genéricas.
  - #99 (2026-10-09): la v0.2.10, la descarga se bloquea. El proyecto remite a #38, #58 y #84.
  - #139 (2026-10-11): la v0.2.12, el navegador cancela la descarga por un virus. El proyecto: falso positivo, porque no está firmado; 1 de 67 motores marca el zip de Windows.
  - #228 (2026-10-16): Windows Defender, `Trojan:Script/Wacatac.H!ml`, al descargar el zip de Windows x86 de la v0.3.0. Cerrado como repetido.
  - #486 (2026-11-09): alguien dice que la v0.5.1 trae un troyano, sin nombrar antivirus ni detección. El proyecto lo ve «very unlikely» y lo cierra por falta de datos.
- **Qué lo provocaba, según el proyecto** (installer README L176–180): hasta la 0.2.6, un script de PowerShell con `-ExecutionPolicy Bypass` quitaba la marca de descarga a los ficheros y bajaba Python, y los antivirus lo tomaban por un dropper (#58).
- **VirusTotal según las notas de v0.6.2** ([RN] L135–153):
  - zip de Windows x86-64, 0 de 65; zip de ARM64, 0 de 60; `Wind Waker HD.exe`, 0 de 68 y 0 de 70; AppImage de Linux x86-64, 1 de 61;
  - «Detections on the Windows files are generic heuristics on an unsigned program (Tencent), reported to the vendors as false positives; see issue #58.»
  - Cada release adjunta `vt-report.json`. El análisis solo vigila: no frena la publicación (`.github/workflows/release.yml` L1205–1245). La nocturna `devel-build` no pasa por VirusTotal (L1303–1311).
- **El compilador.** Un antivirus puede bloquear o poner en cuarentena ficheros de llvm-mingw al descomprimirlo; el proyecto aconseja excluir la carpeta `data` (installer README L184–196; #388). Desde v0.6.2, si falta un fichero del compilador, setup lo dice y lo vuelve a bajar (#997; `CHANGELOG.md` L77–86).
- **VirusTotal del fichero de esta inspección** (2026-12-10, buscado por el SHA-256 de GitHub, sin subir ni descargar nada): 0 de 65 antivirus marcan `WindWakerHD-v0.6.2-windows-x86_64.zip`, y 0 de 62 el de ARM64, con el último análisis de unas 9 horas antes. https://www.virustotal.com/gui/file/839946df50c00a8ad266a8e34e298c9ea82bf6044fce635597f01ee38728af34
- **Aviso:** sí. La propuesta está en «Qué debe hacer el launcher».

## Qué debe hacer el launcher

1. **Entrada del catálogo** (`catalog/catalog.json`). El juego no trae manifiesto, así que la entrada hace de manifiesto, como la de NSMBU:
   ```json
   {
     "id": "zeldawwhdrecomp",
     "name": "Zelda: The Wind Waker HD",
     "project": "Wind Waker HD Recomp",
     "repo": "ZeldaWWHDRecomp/ZeldaWWHDRecomp",
     "console": "wiiu",
     "description": "Port nativo de The Wind Waker HD compilado en tu PC a partir de tu copia de Wii U: hasta 240 fps, hasta 4K, HDR, randomizer, estados de guardado y mods.",
     "requires": "Tu Zelda: The Wind Waker HD de Wii U (USA, Europa o Japón), versión 0, sin la actualización: un .wua de Cemu, la carpeta extraída (con code, content y meta) o una imagen .wux o .wud con la clave común de Wii U y la del disco. La primera preparación descarga un compilador de 190 MB y tarda unos minutos. Unos 5 GB libres y una gráfica con Vulkan 1.3.",
     "tags": ["Alta tasa de fps", "Mods", "Randomizer", "Estados de guardado", "HDR"],
     "asset": "^WindWakerHD-v\\d+\\.\\d+\\.\\d+-windows-x86_64\\.zip$",
     "releaseTag": "^v\\d+\\.\\d+\\.\\d+$",
     "exe": ["Wind Waker HD.exe"],
     "saves": [
       "{install}/data/save",
       "{install}/data/user/settings.ini",
       "{install}/data/user/controls.json",
       "{install}/data/user/achievements.json",
       "{install}/data/user/states/*.wwstate*"
     ],
     "links": [
       { "label": "Discord", "url": "https://discord.gg/dhFYzCJUAm" },
       { "label": "Mods", "url": "https://github.com/ZeldaWWHDRecomp/ZeldaWWHDMods" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-zeldawwhdrecomp-cover-50fd118a.jpg",
       "hero": "https://recomplauncher.com/media/pc-zeldawwhdrecomp-hero_web-59136fd3.jpg",
       "logo": "https://recomplauncher.com/media/pc-zeldawwhdrecomp-logo-7adbed8e.png",
       "icon": "https://recomplauncher.com/media/pc-zeldawwhdrecomp-icon-c6e80f15.png"
     },
     "manifest": {
       "inputs": [
         {
           "id": "game",
           "label": "Tu copia: una imagen de disco (.wux o .wud) o un archivo de Cemu (.wua)",
           "help": "The Wind Waker HD de Wii U de USA, Europa o Japón, versión 0 (el disco o la eShop, sin la actualización). Se extrae en la carpeta del juego (unos 1,7 GB). Si tienes la carpeta extraída, elígela en el campo siguiente.",
           "optional": true,
           "formats": [
             { "type": "file", "extensions": ["wux", "wud"], "requires": ["common"] },
             { "type": "file", "extensions": ["wua"] }
           ]
         },
         {
           "id": "folder",
           "label": "O la carpeta extraída del juego (con code, content y meta)",
           "help": "Se usa donde está, sin copiarla: no la muevas ni la borres. Tiene que ser la versión 0, sin los ficheros de la actualización copiados encima.",
           "optional": true,
           "formats": [{ "type": "folder" }],
           "check": { "file": "code/cking.rpx" }
         },
         {
           "id": "common",
           "label": "La clave común de Wii U",
           "help": "Solo con imágenes de disco. Un fichero con sus 16 bytes o con sus 32 cifras hexadecimales, o el keys.txt de Cemu (de ahí también puede salir la clave del disco). Es la misma en todas las Wii U: se recuerda para los demás juegos de Wii U.",
           "role": "key",
           "shared": "wiiu.common-key",
           "formats": [{ "type": "file" }]
         },
         {
           "id": "disc-key",
           "label": "La clave de tu disco",
           "help": "Solo con imágenes de disco, si junto a la imagen no hay un .key con su mismo nombre y no va en el keys.txt de arriba.",
           "role": "key",
           "optional": true,
           "formats": [{ "type": "file" }]
         }
       ],
       "prepare": {
         "program": ["Wind Waker HD.exe"],
         "args": [
           "--console-setup",
           "--yes",
           "--no-launch",
           "--no-shortcuts",
           "--image={input:game}",
           "--game-dir={input:folder}",
           "--common-key={input:common}",
           "--disc-key={input:disc-key}"
         ],
         "label": "Preparando el juego con tu copia (unos minutos; la primera vez descarga un compilador de 190 MB)",
         "done": ["{install}/data/install.json"],
         "keeps_copy": true,
         "min_free_gb": 5,
         "texts": {
           "/^\\[(\\d+)\\/(\\d+)\\] Checking the disc image and keys$/": "[$1/$2] Comprobando la imagen del disco y las claves",
           "/^\\[(\\d+)\\/(\\d+)\\] Checking the Cemu archive$/": "[$1/$2] Comprobando el archivo de Cemu",
           "/^\\[(\\d+)\\/(\\d+)\\] Checking the game folder$/": "[$1/$2] Comprobando la carpeta del juego",
           "/^\\[(\\d+)\\/(\\d+)\\] Getting the compiler$/": "[$1/$2] Descargando el compilador",
           "/^\\[(\\d+)\\/(\\d+)\\] Extracting the game files$/": "[$1/$2] Extrayendo los archivos del juego",
           "/^\\[(\\d+)\\/(\\d+)\\] Translating the game code to C$/": "[$1/$2] Traduciendo el código del juego a C",
           "/^\\[(\\d+)\\/(\\d+)\\] Compiling the game code.*$/": "[$1/$2] Compilando el código del juego (el paso más largo: varios minutos)",
           "/^\\[(\\d+)\\/(\\d+)\\] Building the game$/": "[$1/$2] Construyendo el juego",
           "/^\\[(\\d+)\\/(\\d+)\\] Preparing shaders$/": "[$1/$2] Preparando los shaders",
           "/^Setup stopped: not enough free disk space in (.*) for building \\(2 GB needed\\)$/": "No hay espacio suficiente en $1 para compilar: hacen falta 2 GB.",
           "/^Setup stopped: not enough free disk space for the compiler \\((.*) needed\\)$/": "No hay espacio suficiente para el compilador: hacen falta $1.",
           "/^Setup stopped: not enough free disk space in (.*): (.*) needed$/": "No hay espacio suficiente en $1: hacen falta $2.",
           "/^Setup stopped: (This folder's|The install folder's) path is too long for Windows \\((\\d+) characters, at most (\\d+) work\\).*$/": "La ruta de la carpeta del juego es demasiado larga para Windows ($2 caracteres; caben $3). Instálalo en una carpeta más corta.",
           "/^Setup stopped: download failed: (.*)$/": "La descarga ha fallado: $1",
           "/^Run setup again \\(it resumes where it stopped\\)\\. If it keeps failing, download (\\S+) in your browser, put (\\S+) in the Wind Waker HD folder and run setup again\\.$/": "Vuelve a preparar: sigue donde lo dejó. Si vuelve a fallar, descarga $1 con el navegador, pon $2 en la carpeta del juego y prepara otra vez.",
           "/^Setup stopped: missing What do you have\\?.*$/": "Falta tu copia: elige la imagen de disco, el .wua de Cemu o la carpeta extraída.",
           "/^Setup stopped: (.*)$/": "La preparación se ha parado: $1",
           "/^Details are in (.*)$/": "Los detalles están en $1"
         },
         "wrong_input": [
           {
             "match": "missing What do you have",
             "input": "game",
             "reason": "Elige tu copia: la imagen de disco (.wux o .wud), el .wua de Cemu o, en el campo siguiente, la carpeta extraída."
           },
           {
             "match": "not a readable Wii U disc image|The disc image is damaged",
             "input": "game",
             "reason": "Esta imagen no se puede leer como un disco de Wii U (.wux o .wud), o está dañada."
           },
           {
             "match": "not a readable Cemu Wii U archive|cannot read the Cemu archive",
             "input": "game",
             "reason": "Este fichero no se puede leer como un archivo .wua de Cemu."
           },
           {
             "match": "this disc is not The Wind Waker HD|version of The Wind Waker HD \\(title",
             "input": "game",
             "reason": "Esta copia no es The Wind Waker HD de USA, Europa o Japón."
           },
           {
             "match": "Wii U common key is not correct|is not a Wii U common key|Wii U common key is needed",
             "input": "common",
             "reason": "La clave común de Wii U no es correcta: son 16 bytes, los mismos en todas las Wii U (o sus 32 cifras hexadecimales, o el keys.txt de Cemu)."
           },
           {
             "match": "common key as the disc key",
             "input": "disc-key",
             "reason": "Has elegido la clave común como clave del disco. La del disco es otra: la que se volcó con esta imagen."
           },
           {
             "match": "disc key does not match this disc image|No valid disc key was supplied|The disc key is needed",
             "input": "disc-key",
             "reason": "Falta la clave de este disco o no es la suya: tiene que ser la que se volcó junto con esta imagen (un .key o el keys.txt de Cemu)."
           },
           {
             "match": "does not contain an extracted game|extracted game is not complete|The port needs The Wind Waker HD",
             "input": "folder",
             "reason": "Esta carpeta no es el juego extraído entero en su versión 0: tiene que tener code, content y meta, sin la actualización copiada encima."
           }
         ],
         "exit_codes": {
           "1": "La preparación se ha parado. El motivo está en las últimas líneas y en data\\setup.log, dentro de la carpeta del juego.",
           "2": "El programa de preparación no ha aceptado sus opciones: puede que esta versión las haya cambiado. Prueba con «Ventana de preparación del juego»."
         },
         "after": "Listo. En el juego, F1 abre sus ajustes: gráficos, mandos, idioma, estados de guardado, mods y randomizer. Para traer una partida de Cemu, de una Wii U o de GameCube, usa «Ventana de preparación del juego»."
       },
       "config": [{ "id": "settings", "format": "ini", "file": "{install}/data/user/settings.ini" }],
       "settings": [
         {
           "id": "fullscreen",
           "label": "Pantalla completa al abrir",
           "in": "settings",
           "group": "Pantalla",
           "help": "La ventana de la tele. En el juego, F11 o Alt+Intro, y el juego recuerda lo último que elegiste.",
           "defaults": { "tvFullScreen": "0" },
           "choices": [
             { "label": "No", "set": { "tvFullScreen": "0" } },
             { "label": "Sí", "set": { "tvFullScreen": "1" } }
           ]
         },
         {
           "id": "drcMode",
           "label": "Pantalla del GamePad",
           "in": "settings",
           "group": "Pantalla",
           "help": "Dónde se ve la pantalla del GamePad (mapa, objetos y menús). En el juego, Ctrl+G la enseña o la esconde.",
           "defaults": { "drcMode": "window" },
           "choices": [
             { "label": "En otra ventana", "set": { "drcMode": "window" } },
             { "label": "En una esquina de la tele", "set": { "drcMode": "pip" } },
             { "label": "En una esquina, solo con los menús del GamePad", "set": { "drcMode": "auto" } },
             { "label": "No", "set": { "drcMode": "off" } },
             { "label": "Solo el GamePad, en la ventana de la tele", "set": { "drcMode": "gamepad" } }
           ]
         },
         {
           "id": "resScale",
           "label": "Resolución interna",
           "in": "settings",
           "group": "Gráficos",
           "defaults": { "resScale": "1" },
           "choices": [
             { "label": "1x (1280x720)", "set": { "resScale": "1" } },
             { "label": "1,5x (1920x1080)", "set": { "resScale": "1.5" } },
             { "label": "2x (2560x1440)", "set": { "resScale": "2" } },
             { "label": "3x (3840x2160)", "set": { "resScale": "3" } }
           ]
         },
         {
           "id": "fps",
           "label": "Fotogramas por segundo",
           "in": "settings",
           "group": "Gráficos",
           "help": "Más de 30 con fotogramas intercalados: por dentro, el juego sigue a 30. No pasa de lo que da tu pantalla; 40 pide una de 40, 80 o 120 Hz, y 90, una de 90 o 180 Hz o con VRR.",
           "defaults": { "fps60": "0", "interpFps": "60", "fpsGenerated": "0" },
           "choices": [
             { "label": "30, como la consola", "set": { "fps60": "0", "fpsGenerated": "0" } },
             { "label": "40", "set": { "fps60": "1", "interpFps": "40", "fpsGenerated": "0" } },
             { "label": "60", "set": { "fps60": "1", "interpFps": "60", "fpsGenerated": "0" } },
             { "label": "90", "set": { "fps60": "1", "interpFps": "90", "fpsGenerated": "0" } },
             { "label": "120", "set": { "fps60": "1", "interpFps": "120", "fpsGenerated": "0" } },
             { "label": "240", "set": { "fps60": "1", "interpFps": "240", "fpsGenerated": "0" } }
           ]
         },
         {
           "id": "vkPresentMode",
           "label": "Sincronización vertical",
           "in": "settings",
           "group": "Gráficos",
           "help": "Solo valen los modos que ofrece el controlador de tu gráfica.",
           "defaults": { "vkPresentMode": "0" },
           "choices": [
             { "label": "Sí (suave)", "set": { "vkPresentMode": "0" } },
             { "label": "Baja latencia", "set": { "vkPresentMode": "1" } },
             { "label": "No (la imagen puede cortarse)", "set": { "vkPresentMode": "2" } }
           ]
         },
         {
           "id": "fxaa",
           "label": "Suavizado de bordes (FXAA)",
           "in": "settings",
           "group": "Gráficos",
           "defaults": { "fxaa": "0" },
           "choices": [{ "label": "No", "set": { "fxaa": "0" } }, { "label": "Sí", "set": { "fxaa": "1" } }]
         },
         {
           "id": "aniso",
           "label": "Filtrado anisotrópico 16x",
           "in": "settings",
           "group": "Gráficos",
           "defaults": { "aniso": "0" },
           "choices": [{ "label": "No", "set": { "aniso": "0" } }, { "label": "Sí", "set": { "aniso": "1" } }]
         },
         {
           "id": "aoMode",
           "label": "Oclusión ambiental",
           "in": "settings",
           "group": "Gráficos",
           "advanced": true,
           "defaults": { "aoMode": "2" },
           "choices": [
             { "label": "La original", "set": { "aoMode": "0" } },
             { "label": "Con el arreglo del centro", "set": { "aoMode": "1" } },
             { "label": "Con los arreglos del centro y del ruido", "set": { "aoMode": "2" } }
           ]
         },
         {
           "id": "scaleFilter",
           "label": "Escalado de la imagen",
           "in": "settings",
           "group": "Gráficos",
           "advanced": true,
           "defaults": { "scaleFilter": "0" },
           "choices": [
             { "label": "Suave", "set": { "scaleFilter": "0" } },
             { "label": "Nítido", "set": { "scaleFilter": "1" } },
             { "label": "Entero (píxel exacto)", "set": { "scaleFilter": "2" } }
           ]
         },
         {
           "id": "language",
           "label": "Idioma",
           "in": "settings",
           "group": "Juego",
           "help": "Solo los que trae tu copia: la de USA, inglés, francés y español; la europea, también alemán e italiano; la japonesa, japonés. Uno que tu copia no trae sale en inglés (en la japonesa, en japonés). Los idiomas que añadas de otra copia en la ventana de preparación también valen. Cuenta desde el siguiente arranque.",
           "defaults": { "language": "1" },
           "choices": [
             { "label": "Inglés", "set": { "language": "1" } },
             { "label": "Español", "set": { "language": "5" } },
             { "label": "Francés", "set": { "language": "2" } },
             { "label": "Alemán (copia europea)", "set": { "language": "3" } },
             { "label": "Italiano (copia europea)", "set": { "language": "4" } },
             { "label": "Japonés (copia japonesa)", "set": { "language": "0" } }
           ]
         },
         {
           "id": "logFile",
           "label": "Escribir un registro",
           "in": "settings",
           "group": "Juego",
           "advanced": true,
           "help": "En data\\captures\\wwhd.log, dentro de la carpeta del juego; el de la vez anterior queda como wwhd-previous.log. Sirve para informar de un fallo.",
           "defaults": { "logFile": "0" },
           "choices": [{ "label": "No", "set": { "logFile": "0" } }, { "label": "Sí", "set": { "logFile": "1" } }]
         }
       ],
       "folders": {
         "saves": [{ "path": "{install}/data/save" }],
         "states": [{ "path": "{install}/data/user/states" }],
         "mods": [{ "path": "{install}/data/user/ModManager/Mods" }],
         "screenshots": [{ "path": "{install}/data/user/screenshots" }],
         "config": [{ "path": "{install}/data/user" }],
         "logs": [{ "path": "{install}/data/captures", "if": "{install}/data/captures" }, { "path": "{install}/data" }]
       },
       "actions": [
         {
           "id": "setup",
           "label": "Ventana de preparación del juego",
           "help": "La ventana de preparación del propio juego, la misma que sale al abrirlo con Mayús pulsada: traer partidas de Cemu, de una Wii U o de GameCube, hacer y elegir partidas del randomizer, añadir los idiomas de una copia europea o japonesa, reparar o cambiar de copia. En esta versión se maneja con ratón y teclado, no con el mando.",
           "run": { "program": ["Wind Waker HD.exe"], "args": ["--setup"] },
           "exit_codes": { "0": "ok" }
         }
       ]
     }
   }
   ```
   - **`releaseTag`.** El repositorio publica la nocturna `devel-build`, con la etiqueta fija y rehecha cada noche, y una release estable que no es del juego (`appimage-runtime-8f39b89`).
     - Con las preliminares activadas en Ajustes, una nocturna más nueva que la estable no encaja con `asset`, y entonces el launcher elige un fichero por su cuenta: cogería `WindWakerHD-v0.6.1-devel.67f8f1ca-windows-x86_64.zip` ([L] `src/main/releases.ts` L85–106; `src/main/assetpick.ts` L44–60).
     - Además, las dos saldrían en «Versiones» (`releases.ts` L109–121).
     - `^v\d+\.\d+\.\d+$` deja solo las estables.
     - Los launchers hasta la 0.5.1 no leen `releaseTag`. Con las preliminares apagadas, que es lo normal, cogen la estable de todos modos; con ellas activadas, cogerían la nocturna en cuanto sea más nueva que la estable (comprobado con las releases reales del 2026-12-10, adelantando la nocturna a esa noche). Por eso la entrada entra ya, y no espera como la de Savage Wind, que lleva `prerelease: true`.
   - **`asset`.** La que propone la inspección automática, `^WindWakerHD-.*-windows-x86_64\.zip$`, también coge el zip de la nocturna. La estricta, no.
   - **Las dos claves llevan `formats`** (`[{ "type": "file" }]`, cualquier fichero). El zip no trae manifiesto, y al juntar el del catálogo con nada el launcher solo añade los inputs que tienen formatos (`src/main/manifestmerge.ts`): sin ellos, `common` y `disc-key` se quedaban fuera, `--common-key` no llegaba nunca y una imagen `.wux` o `.wud` fallaba con «a Wii U common key is needed». Lo encontró la prueba aislada con un Gitea falso (2026-12-10).
   - **Dos campos para la copia.** `--image` no acepta carpetas, y una entrada no puede dar un argumento distinto según el formato. Por eso la imagen o el `.wua` van en `game` (`--image`) y la carpeta en `folder` (`--game-dir`).
     - Si se dan los dos, gana la imagen (`setup.py` L4192–4199): para pasar a la carpeta, hay que vaciar el campo de la imagen.
     - Si no se da ninguno, setup para, y la regla de `wrong_input` señala `game`.
   - **`common` sin `optional`.** Solo se pide cuando el formato elegido la nombra en `requires` (`.wux` o `.wud`), como en NSMBU ([L] `src/main/manifest.ts` L238–244).
   - **Al actualizar.** El launcher no vuelve a pasar la copia ni las claves, porque no han cambiado (`keeps_copy`; [L] `launcher.ts` L345–360 y L703–716), y setup reconstruye desde el `game_dir` de `install.json`.
     - No lleva `folders.game`. Con una carpeta usada donde está, `data\game` no existe, y el launcher pediría la copia otra vez ([L] `manifest.ts` L266–270).
     - No lleva `reset_on_change`: una copia nueva siempre manda en setup.
   - **`texts`.** Traducen la línea de debajo de la barra y, si algo falla, las últimas líneas ([L] `src/main/build.ts`; `launcher.ts` L593–595). Hasta el 2026-12-10, la línea de debajo de la barra salía tal cual, en inglés.
   - **La barra.** Las líneas `[n/m]` se toman como las de ninja, así que va un paso por delante: llega al 100 % al empezar los shaders. Las de porcentaje (`compiling 40% …`) no la mueven, porque valen menos ([L] `build.ts` L23, L29 y L168–176).
   - **`exe`.** `Wind Waker HD.exe` abre `data\bin\wwhd.exe` y sale. El launcher sigue los procesos de la carpeta del juego hasta que se cierra ([L] `launcher.ts` L298–300).
   - **`saves`.** Las posiciones no se deben cambiar después: las copias van por posición.
2. **Aviso de antivirus**, en la lista `antivirus` del catálogo, y sus pruebas en `catalog/antivirus.md`:
   ```json
   {
     "repo": "ZeldaWWHDRecomp/ZeldaWWHDRecomp",
     "name": "Wind Waker HD Recomp",
     "reason": "Windows Defender marcó como troyano el zip de Windows de la v0.2.1 (Trojan:Win32/Tecabans.STV!cl, issue #38) y el de la v0.3.0 (Trojan:Script/Wacatac.H!ml, issue #228). El proyecto dice que son falsos positivos de heurísticas genéricas (issue #58).",
     "url": "https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/issues/228",
     "date": "2026-12-10"
   }
   ```
3. **Partida compartida en la entrada de Android** (`wwhd-recomp`, en `catalog/android.json`): `crossSave` con las posiciones 0, 3 y 4, en `fromApp`, desde la 0.7.9 (ver «Partida compartida con Android»). El motivo de que vaya en `fromApp` está en [A].

## Prueba en una copia aislada (paso 6)

**Hecha (2026-12-10) con un Gitea falso**: el zip de verdad tiene aviso de antivirus. El repositorio falso (`fake/wwhd`) tenía:
- una estable `v9.9.9` y una preliminar `devel-build` más nueva;
- la misma entrada del catálogo, con `Wind Waker HD.cmd` en vez del `.exe`. El `.cmd` imprime las líneas de `setup.py` y escribe `data\install.json`.

Resultado:
- Con «Incluir versiones preliminares» encendido, `releaseTag` deja la `v9.9.9` y se salta la nocturna. El zip se comprobó con su `SHA256SUMS`, y ninguna petición llevó credenciales.
- **Encontró un fallo de la entrada, ya arreglado.** `common` y `disc-key` no tenían `formats`, y el launcher no los añadía, así que `--common-key` no llegaba nunca (ver «Qué debe hacer el launcher»). Con los formatos, todo esto funciona:
  - sin clave común, el launcher la pide antes de empezar;
  - con una mala, señala ese campo con el motivo, y las últimas líneas salen traducidas;
  - sin copia, señala `game`;
  - con imagen y clave buenas, la barra avanza por pasos, acaba, queda preparado (`preparedTag`) y recuerda la copia.
- Se vio lo que ya estaba apuntado en «Qué hace ya el launcher y qué falta»:
  - la línea de debajo de la barra salía en inglés, porque `texts` solo se aplicaba a las últimas líneas si fallaba. Arreglado el mismo día: ahora también se traduce esa línea, y `[1/7] Checking the disc image and keys` sale «[1/7] Comprobando la imagen del disco y las claves» (probado con Node, con los `texts` de la entrada);
  - la barra llega al 100 % al empezar los shaders, y no se mueve dentro de un paso.
- «Preparar de nuevo» sale en «Gestionar».

Del plan de abajo sigue pendiente lo que no sale arriba: el `.wua` y la carpeta, la clave del disco mala, «Already installed», una versión nueva, los ajustes y las partidas. La release de verdad no se instala, porque está marcada (ver «Antivirus»).

- **Un Gitea falso** que sirva un zip con la misma forma (`WindWakerHD-v9.9.9-windows-x86_64.zip`, etiqueta `v9.9.9`) y una preliminar `devel-build` más nueva. Con las preliminares activadas, `releaseTag` tiene que dejarla fuera, también en «Versiones».
- **Un `Wind Waker HD.cmd` falso.** Solo en la copia de prueba del catálogo, `program` y `exe` apuntan a ese `.cmd`. Imprime las líneas reales de setup (ver «Preparación») y escribe `data\install.json`. Casos:
  - una imagen con las dos claves, un `.wua` y una carpeta;
  - sin copia: «Setup stopped: missing What do you have? …», código 1, y `wrong_input` en `game`;
  - la clave común mala, en `common`; la del disco mala, en `disc-key`;
  - «Already installed (…)», con código 0 y `install.json` ya escrito;
  - una versión nueva: vuelve a preparar sin pasar `--image`, `--game-dir` ni las claves.
- **Ajustes:** un `data\user\settings.ini` con la cabecera del juego. El launcher solo cambia sus líneas, sin espacios.
- **Partidas:** las cinco entradas de `saves`, con ficheros falsos. Entran `slot1.wwstate` y `slot1.wwstate.records`; no entran `slot1.bin` ni `states\auto\`.

## Qué hace ya el launcher y qué falta

Con la entrada del catálogo (probada en parte; ver el paso 6):

- **Instalar y actualizar** solo desde las estables `v<X.Y.Z>`, con su zip de Windows x86-64.
- **Preparar** con una imagen y sus claves, un `.wua` o una carpeta. La clave común se pide una vez para todos los juegos de Wii U. Los errores salen traducidos y con el campo que falla señalado.
- **Volver a preparar al actualizar**, sin pedir la copia.
- **Copias** de la partida, los ajustes, los controles, los logros y los estados que se pueden compartir.
- **Partida compartida con el móvil**, con los logros y los estados que se pueden compartir, desde la app 0.7.9.
- **Ajustes:** pantalla completa, pantalla del GamePad, resolución, fotogramas, sincronización, FXAA, anisotrópico, oclusión, escalado, idioma y registro.
- **Carpetas** de partidas, estados, mods, capturas, configuración y registros, y la acción «Ventana de preparación del juego».
- **Aviso de antivirus.**
- **Logros** del mod integrado «Achievements» (ver «Logros»).

Falta:

- **Probar en una copia aislada** (prioridad alta): ver el paso 6.
- **La barra de la preparación** (prioridad media). Va un paso por delante. El detalle ya sale en español: desde el 2026-12-10, `texts` también traduce la línea de debajo de la barra. Hay dos caminos:
  - pedir al proyecto `--launcher-progress`, como el de NSMBU;
  - o que el launcher tome `[n/m] <título>` como el principio del paso n.
- **Las partidas en carpetas de nombre variable** (prioridad media): `save-randomizer-*` y `save-<clave>`. Hace falta que `saves` admita carpetas con `*`.
- **Un argumento por formato** (prioridad baja). Con él bastaría un solo campo `game` con los tres formatos, como en NSMBU.
- **La carpeta en la nube del juego** (prioridad baja): si el jugador elige una, seguir `save-folder.json` para copiar la partida de allí.
- **Vaciar la caché de shaders** (prioridad baja): `data\user\shadercache` y `data\user\shader-prebuild`.
  - El juego ya tiene «Rebuild shader cache», y luego hay que reparar.
  - En #836, un fallo se arregló vaciándola.
- **Saltarse los shaders al preparar** (prioridad baja): `--skip-shader-prebuild` como opción. Ahorra tiempo, pero luego hay tirones.
- **Randomizer** (prioridad baja): se queda en el juego (ver «Extras»).
- **Mods:** no hace falta más. El juego los instala y pide confirmar los de código.

## No comprobado

- No se ha descargado, instalado ni ejecutado nada de la release, porque está marcada. Lo del zip sale de leerlo por rangos.
- `--console-setup` con las tuberías del launcher, de punta a punta: lo dice el código, pero no se ha probado. Tampoco que el launcher acepte «Already installed».
- Cuánto ocupa todo al acabar, y cuánto el compilador descomprimido.
- Cuánto tardan los shaders en Windows: las «tens of seconds» del README son de un Mac (README L832–835).
- Si los fotogramas generados (`fpsGenerated`) funcionan en Windows.
- La CPU mínima (la compilación no pide AVX, pero el `sdk\manifest.json` del zip no se ha leído) y la RAM.
- Las claves del HDR y del 3D en `settings.ini`.
- Jugar al randomizer en Windows: el propio proyecto dice que no lo ha probado.
- Cómo queda la ficha con dos campos para la copia.
- Que el proyecto no publique en otro sitio sumas de las imágenes de disco.
- Que la regla de `wrong_input` de `folder` acierte siempre. «The port needs The Wind Waker HD, …» sale con cualquier copia de otra versión; con una imagen es raro, porque el disco es la versión 0.

## Linux

Inspeccionado para Linux: 2026-12-18 (release v0.6.2; código en la etiqueta `v0.6.2`, `0ba6a4b`). Tiene aviso de antivirus: de los ficheros de Linux solo se han mirado el nombre y el tamaño.

### Fichero

- Para Linux x86-64, la v0.6.2 trae `WindWakerHD-v0.6.2-linux-x86_64.zip` (414,6 MB) y `WindWakerHD-v0.6.2-linux-x86_64.AppImage` (355,7 MB), más los de aarch64 (inspección automática, `report.md`).
- El launcher elige solo el zip, y es el que conviene:
  - el zip es una carpeta portátil, con `portable.txt`: todo queda en `{install}/data`, como en Windows (`tools/release/package.py`, l. 19-21 y 754-757; README, l. 149-155);
  - el AppImage quita `portable.txt` y escribe en `~/.local/share/wwhd` y `~/.config/wwhd` (README, l. 157-165).
- El `releaseTag` del catálogo deja fuera la nocturna `devel-build` y `appimage-runtime-8f39b89` también en Linux.
- VirusTotal, según las notas de la v0.6.2 (l. 137-147): el zip de Linux x86-64, 0 de 52 antivirus; el AppImage, 1 de 61.

### Qué abre y preparación

- En la raíz del zip, el programa es `wind-waker-hd` (la ventana de preparación, que luego abre el juego), con `Wind Waker HD.desktop` (`package.py`, l. 131-163). La búsqueda automática lo encuentra. `linux.exe: ["wind-waker-hd"]`, por si acaso: el zip no se ha podido ver.
- Jugar: `wind-waker-hd` abre el juego (`data/bin/wwhd`) con `execv`, en el mismo proceso y desde `data/` (`tools/installer/gui/setup_gui.cpp`, l. 360-391).
- Preparación:
  - `--console-setup` solo existe en Windows (`setup_gui.cpp`, l. 23-25 y 2507-2512). En Linux, la ventana ejecuta `/bin/sh tools/setup-in-terminal.sh` (l. 2376), que es el script para preparar en una terminal (`package.py`, l. 754; README, l. 174-175);
  - el script ejecuta `tools/installer/setup.py` con el Python 3.8 o más nuevo del sistema. Si no lo hay, descarga uno de unos 75 MB a `data/python`, comprobado con su SHA-256 (`tools/installer/install-linux.sh`, l. 1-27);
  - así que en Linux el programa es `tools/setup-in-terminal.sh`, con los argumentos de Windows menos `--console-setup` (`setup.py`, l. 3920-3981). El launcher abre los `.sh` con `/bin/sh` (`src/main/platform.ts`, l. 172);
  - el compilador que descarga es zig 0.16.0, de 55 MB, para glibc 2.35 (`tools/installer/toolchains.json`, l. 23-29). En Windows es llvm-mingw, de 190 MB;
  - lo demás de la preparación del catálogo vale tal cual: `done`, las entradas, `texts` y `wrong_input`. El registro va a `data/setup.log` (`setup.py`, l. 3191).
- «Ventana de preparación del juego»: en Linux no se abre con Mayús, sino con `--setup` (`setup_gui.cpp`, l. 393-401; README, l. 111-113). Su programa pasa a ser `wind-waker-hd`.

### Partidas

- Con el zip, el juego guarda donde en Windows:
  - las partidas, en `data/save`, que le pasa `--save` (`setup_gui.cpp`, l. 364);
  - con `data/bin/portable.txt`, todo lo demás en `data/user` (`runtime/src/platform/host.h`, l. 198-239 y 245-258; `setup.py`, l. 3795-3803).
- Las cinco `saves` del catálogo valen tal cual, y las copias van y vienen entre Windows y Linux.
- `linux.saves` repite esas cinco rutas. Hace falta para las copias del móvil, que llevan otras: sin él, en Linux solo se ponen las entradas con la misma ruta ([L] `src/main/saves.ts`, `sameSpecOnly`), y el launcher las rechazaría.
- Sin `portable.txt` (con el AppImage, por ejemplo), los ajustes irían a `$XDG_CONFIG_HOME/wwhd` o `~/.config/wwhd` (`host.h`, l. 241-244 y 257).

### Ajustes, mods y logros

- Los mismos que en Windows y en la misma carpeta (`data/user/settings.ini`, `ModManager/Mods` y `achievements.json`). `config` y `folders` del catálogo valen.
- Con NVIDIA en Wayland, el juego pone solo `__NV_DISABLE_EXPLICIT_SYNC=1`. Si la ventana se cierra, el README aconseja `SDL_VIDEO_DRIVER=x11` (l. 143-147).

### Requisitos y problemas

- glibc 2.35 o más nueva (Ubuntu 22.04+, Debian 12+, Fedora 36+, Arch, SteamOS 3) y Vulkan 1.3, o 1.1/1.2 con `VK_KHR_dynamic_rendering` (README, l. 75-78; notas de la v0.6.2, l. 15-19).
- Python 3.8 o más nuevo para preparar, o la descarga de arriba.
- Steam Deck, en el modo juego: el menú del juego se abre manteniendo «View» medio segundo, y los atajos de los estados de guardado se ponen en los botones traseros con Steam Input (README, l. 708-718).
- Steam: con Proton forzado en el acceso, el juego no arranca. Un colaborador aconseja quitarlo y, si no basta, `env -u LD_PRELOAD -u LD_LIBRARY_PATH` (#107, cerrado).
- Issues abiertos:
  - #178: rendimiento en la Deck (82 comentarios; sigue el 2026-12-15);
  - #1091: a veces se cierra al cambiar ajustes gráficos, en Windows y en la Deck;
  - #1045: pide `handoff.json`.
- Proton: no hace falta.

### Qué hace ya el launcher en Linux y qué falta

- Ya: elige el zip (no el AppImage), lo descomprime y marca los ejecutables. Las partidas, los ajustes y las carpetas del catálogo valen tal cual.
- Hecho (2026-12-19): `linux.manifest` con la preparación por `tools/setup-in-terminal.sh` y la acción `setup` con `wind-waker-hd`. Sin él, el launcher quitaría la preparación, porque su programa es `Wind Waker HD.exe`.
- Hecho (2026-12-19), en el launcher: ya no pasa a los juegos las variables de su AppImage (`APPIMAGE`, `APPDIR`, `ARGV0` y `OWD`) ni sus carpetas de `PATH` y `LD_LIBRARY_PATH` (`withoutAppImageEnv`, `src/main/platformcore.ts`). Así `setup.py` no apunta el AppImage del launcher en `data/install.json`.
- Hecho (2026-12-29): `linux.saves`, para poder poner en Linux las copias del móvil.
- Sin probar en un Linux de verdad, y sin ver el zip.

## Fuentes

- Releases: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/releases/tag/v0.6.2 (notas, `SHA256SUMS.txt`, `vt-report.json`) · https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/releases/tag/devel-build · https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/releases/tag/appimage-runtime-8f39b89
- Documentación en `v0.6.2` (`0ba6a4b`): `README.md`, `CHANGELOG.md`, `docs/builds.md`, `docs/mod-manager.md`, `docs/randomizer-experiment.md`, `docs/decomp-build.md` y `docs/language-packs.md`.
- Instalador: `tools/installer/setup.py`, `README.md` y `toolchains.json`; `tools/installer/gui/setup_gui.cpp` y `console_setup_win.cpp`; `tools/recomp/builds.py` y `builds/*.json`; `.github/workflows/release.yml`.
- Runtime (`runtime/src/`): `main.cpp`, `interp.cpp`, `screenshot.cpp`, `savestate.cpp`, `input_map.cpp`, `platform/host.h`, `hle/fs.cpp`, `hle/coreinit_misc.cpp`, `gfx/display_modes.h` y `.cpp`, `gfx/vulkan/overlay_sdl.cpp`, `settings.h` y `.cpp`, `surfaces.cpp`, `backend.cpp`, `gpu_start_guard.h`, `overlay/overlay.cpp`, `overlay/mods_tab.h`, `mods/achievements.cpp`, `achievements_store.h`, `achievements_goals.h`, `save_folder.h`, `save_backup.h`, `save_profile.h` y `randomizer_identity.h`.
- Android: `android/app/src/main/java/org/wwhdrecomp/wwhd/SaveFiles.java`.
- Partida compartida (2026-12-29): `docs/portable-save-states.md`, `tools/savegame/README.md` y, en `runtime/src/`, `main.cpp`, `hle/fs.cpp`, `savestate.cpp` y `mods/achievements.cpp`, en `v0.6.2`; el `CHANGELOG.md` de `main` (`861b440`, la v0.6.3 sin publicar); issues #973 (abierto), #1064 y #1124.
- Mods: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDMods (`index.json` en `82b0ca4`).
- Issues: #38, #58, #84, #99, #139, #228 y #486 (antivirus); #836, #1026, #1028, #1029, #973, #988, #178, #997, #999, #1001, #388, #144 y #113; la lista de abiertos del 2026-12-10.
- recomplauncher.com: el catálogo público de PC (las imágenes de `zeldawwhdrecomp`).
- Launcher (`E:\Github\Recomp-Launcher\`): `src/main/launcher.ts`, `build.ts`, `manifest.ts`, `releases.ts`, `assetpick.ts`, `saves.ts`, `config.ts` e `ipc.ts`; `src/shared/savesync.ts` y `types.ts`; `catalog/android.json` y `catalog/inspecciones/android/wwhd-recomp.md`.
- **Linux** (consultado el 2026-12-18):
  - inspección: `node scripts/inspect-repo.mjs ZeldaWWHDRecomp/ZeldaWWHDRecomp --linux` (solo el nombre y el tamaño de los ficheros: aviso de antivirus); notas de la release v0.6.2;
  - código en la etiqueta `v0.6.2`: `README.md`, `tools/release/package.py`, `tools/release/appimage.py`, `tools/installer/install-linux.sh`, `tools/installer/setup.py`, `tools/installer/toolchains.json`, `tools/installer/README.md`, `tools/installer/gui/setup_gui.cpp` y `runtime/src/platform/host.h`;
  - issues #178, #1091 y #1045 (abiertos), y #107, #231, #309 y #55 (cerrados);
  - launcher: `src/main/platformcore.ts` (`pickLinuxAsset`), `platform.ts`, `archive.ts` (`markExecutables`), `manifest.ts` (`gameManifest`, `findExecutables`), `manifestmerge.ts`, `launcher.ts` y `saves.ts`.
