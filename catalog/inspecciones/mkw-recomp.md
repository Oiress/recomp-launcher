# Mario Kart World · MKW Recomp

> **Aviso de antivirus (2026-12-09).** Surfshark Antivirus puso en cuarentena el instalador de la v0.1.11 y de la v0.1.13 (#541). El launcher avisa en su portada, en su ficha, en Descubrir y antes de instalarlo, pero no lo quita del catálogo. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: adriadam10/mkw-recomp · Licencia: MIT · Inspeccionado: 2026-12-05
- Última release: v0.1.23 (2026-12-04). Saca versión casi a diario: de 0.1.20 a 0.1.23 en 6 días.
- Ficheros de Windows:
  - `mkw-recomp-0.1.23-windows-x64.zip`: 228 669 505 B, sha256 `6fab041cbe081675e23b99537ee0679afec3410df3069892cdfbeec46e51ffd9`.
  - `mkw-recomp-0.1.23-windows-x64-noavx2.zip`: 228 537 441 B.
- `asset`: `^mkw-recomp-.*-windows-x64\.zip$`; para CPU sin AVX2, `^mkw-recomp-.*-windows-x64-noavx2\.zip$`.
- Manifiesto (`recomplauncher.json`): sí. La fuente es `tools/build/recomplauncher.json`; el del zip añade a `prepare.args` `--runtime {install} --port 0.1.23`.
- Contenido del zip (todo dentro de `mkw-recomp/`; 23 380 ficheros, 733 MB): `mkw.exe`, `SDL3.dll`, `libopus-0.dll`, `libusb-1.0.dll`, `recomplauncher.json` y `setup/` (`clang`, `glslc`, `python`, `zig` y `src/tools/prepare/prepare.py`).

## Qué pone el jugador

- **Un solo input, `game`**, sin rol ni keys: el volcado va descifrado.
  - Etiqueta: «Decrypted Mario Kart World 1.0.0, 1.8.0 or 1.9.0 (.nup, .nx, or a folder with exefs and romfs)».
  - Formatos: fichero `nup`/`nx`, o carpeta; `check: {"file": "exefs/main"}`.
- **Versión.** Se identifica por el build id de `exefs/main` (`recomp/versions.py`): 1.0.0 = `9e244438c3d8ef1c` (RomFS de 205 660 ficheros), 1.8.0 = `d00e4f399e411d06` (206 202) y 1.9.0 = `f5d2aabbe31e639e` (206 332).
  - La RomFS necesita al menos el 99 % de esos ficheros (`ROMFS_MARGIN = 0.99`, `tools/prepare/gamesource.py`).
  - ExeFS y RomFS tienen que ser de la misma versión (error `mismatch`, #315).
  - En 1.8.0 y 1.9.0, la actualización debe ir fusionada en la RomFS (wiki, Installation).
- **Carpeta:** `exefs/` + `romfs/`, buscando hasta dos niveles por debajo.
- **`.nup` o `.nx`:**
  - Se verifican enteros con `mkw --verify` una vez por ruta, tamaño y fecha (unos 25 s para 23,5 GB con caché).
  - Un `.nx` se desempaqueta con `mkw --unpack`.
- **Errores.** No imprime nunca `wrong-input`, solo `error <código> <detalle>` (`tools/prepare/prepare.py`, `gamesource.py`, `gamecopy.py`):
  - Códigos: `nogame`, `encrypted`, `version`, `romfs`, `mismatch`, `source` (no hay preparación anterior; sale con 2), `moved` (la copia anterior ya no está), `space`, `failed` e `io`.

## Preparación (build)

**Configuración**
- Programa: `setup/python/python.exe`.
- Argumentos: `-I {install}/setup/src/tools/prepare/prepare.py --recomplauncher --source={input:game} --game {data} --romfs copy --runtime {install} --port 0.1.23`.
- Etiqueta: «Build the game and shaders from your dump»; `keeps_copy: true`.
- `done`: `{data}/recomplauncher-ready`, `{data}/exefs/main`, `{data}/romfs`, `{data}/mkwgame.dll`, `{data}/mkwgame.id` y `{data}/spirv/shaders.pack`.
- `{data}` es `{install}\recompdata`. `mkw.exe` lo toma de `RECOMPLAUNCHER_DATA` si no hay `MKW_GAME_DIR` (`runtime/core/base/cfg.c`, `cfg_init`); el launcher ya lo pasa al jugar y al preparar.
- `--recomplauncher` exige `--romfs copy` y no admite `--next`.
- Si hay otra preparación de la misma carpeta en marcha, espera a que termine (`hold_lock`).

**Pasos** (`STEPS` y `recomplauncher_progress` en `prepare.py`): ocho, y cada uno vale 1/8 de la barra.

| Paso | Texto | Empieza en | Avance dentro del paso |
|---|---|---|---|
| check | Checking your dump | 0 | el de `mkw --verify` (y `mkw --unpack` con `.nx`) |
| exefs | Preparing ExeFS | 0,125 | cada 500 ficheros (con `.nx`, el de `mkw --unpack`) |
| romfs | Copying RomFS | 0,25 | cada 500 ficheros (con `.nx`, el de `mkw --unpack`) |
| generate | Recompiling game code | 0,375 | ninguno: la salida de `gen.py` va solo a `setup.log` |
| compile | Building the game library | 0,5 | uno por objeto (~360 trozos + `modules.c` + enlace, `tools/prepare/gamecode.py`) |
| shaders | Translating shaders | 0,625 | cada 100 programas, pero sale sin traducir (ver abajo); la primera vez descarga las herramientas de NVIDIA (126 MB en Windows, verificadas con sha256) |
| warm | Warming the shader cache | 0,75 | solo `0/1` y `1/1`; `mkw --prewarm` puede durar hasta 1800 s (`WARM_TIMEOUT`) |
| cleanup | Finishing setup | 0,875 | ninguno; según un comentario de `prepare.py`, un segundo (unos 25 s la primera vez, por las fuentes de algunos idiomas) |

**Salida en stdout**
- Al empezar un paso, `step` da `progress <i/8 con 6 decimales> <texto>`; al saltarlo, `skip` da `(i+1)/8`.
- Un evento `progress d t` da `progress <(i+d/t)/8> <texto>`; el fin, `progress 1 Setup complete`.
- El resto sale tal cual: `version 1.9.0` (al comprobar) y `error <código> <detalle>`.
- Códigos de salida: 0 bien, 1 fallo, 2 línea de órdenes mal o sin copia.
- **Fallo en el paso shaders.** El avance de `tools/shaders/translate.py` pasa por `Beside.progress` → `emit(line)` con **un solo argumento**, así que sale sin traducir: `progress <n> <total>`, cada 100 programas (en #1108 se ve `progress 7600 11604`).
  - El `BuildTracker` actual lo lee como fracción 7600, que se recorta a 1 (barra al 100 %), y toma «11604» como texto del paso.
- **La barra puede retroceder.** Si `compile` encuentra un C generado dañado (`DamagedSource`), repite una vez `step generate` y `step compile` con la cuarta parte de los trabajos (#434), así que la barra vuelve a 0,375.

**Logs:** `{data}\logs\setup.log` se reescribe en cada preparación e incluye `machine: …` y `time: <paso> X s`. Si pasan 120 s sin eventos, vuelca las pilas de Python. También hay `{data}\logs\warm.log`.

**`done`**
- `recomplauncher-ready` se borra al empezar y se crea (`touch`) al terminar bien, así que **se reescribe siempre**.
- Los otros cinco **no se reescriben** cuando su paso se salta.
- Con `--recomplauncher`, si falta alguno, se descarta la clave de su paso y ese paso se rehace.
- **Nunca imprime «Already built».** Si no hay nada que hacer, corre check y cleanup y termina con `progress 1 Setup complete`.

**Sin la copia** (`keeps_copy`, sin `--source`)
- Usa la copia de la preparación anterior (`setup-state.json`).
- Si ya no existe y el modo es copy, usa la copia que hay en `{data}` (#501). Si no hay estado, da `error source`.

**Duración**
- Notas de release, apartado «Tested»: unos 19 min el build completo en un PC Windows de 6 hilos (1.0.0), en 0.1.20, 0.1.22 y 0.1.23; 21 min en 0.1.21. En Linux con 12 hilos, unos 12 min.
- Compilar los ~360 trozos tarda unos 9 min en ese mismo PC (comentario en `gamecode.py`).
- El enlace se corta a los 30 min.
- Una actualización solo recompila los trozos cuyo C cambió.

**CPU**
- El zip `-noavx2` trae `setup/cpu-level` con `v2`; también vale `MKW_SETUP_CPU=v2`. Así compila para x86-64-v2 con `runtime/cpu/fma.c`.
- El nivel forma parte de la clave de `compile`.
- El `mkw.exe` normal muestra un aviso y se cierra si la CPU no tiene AVX2 (CHANGELOG, #262).

**Requisitos** (wiki, Installation)
- Windows 10/11 x64; CPU con AVX2, FMA y BMI2, o el zip `-noavx2` (SSE4.2); Vulkan 1.3 (se recomienda `VK_EXT_mesh_shader`); 16 GB de RAM recomendados.
- Unos 30 GB libres: la copia de la RomFS ya ocupa 23 GB, más unos 3 GiB del build. Lo comprueba `check_space`, que da `error space`.

**Opciones:** el manifiesto no trae `prepare.options`. DLSS y FSR 3.1 los descarga el propio juego al elegirlos en F1 (`tools/prepare/libs.py`, versiones fijadas: DLSS v310.9.16 y FidelityFX v2.4.0).

## Partidas

- `saves: ["{data}/profile"]`, es decir, `{install}\recompdata\profile\`.
- **Dentro:** `account.uid` (da nombre a la carpeta de la partida, #1096), `players\<n>\` (las partidas de los demás jugadores) y `save-before-mods\<hora>` (copia que se hace al cambiar los mods).
- Las partidas de 1.0.0 y 1.8.0 tienen formatos distintos.
- **Migración:** desde 0.1.19 la carpeta del juego es `recompdata`. Desde 0.1.23, el primer arranque copia `{install}\profile` a `recompdata\profile` si este no tiene cuenta (`runtime/core/boot/main.c`).
  - #1096 sigue abierta: hay un jugador que en 0.1.23 aún pierde el progreso.
- El juego crea además `{data}\backups\` (zips de la pestaña Herramientas y del actualizador propio).

## Ajustes

**`{data}\mkw.ini`**
- Las secciones solo agrupan; el prefijo `MKW_` es opcional y las claves no distinguen mayúsculas.
- **Si una clave se repite, gana la última línea** (`cfg.c:519`).
- Las variables `MKW_*` del entorno mandan.
- `cfg_save` (F1) escribe la clave en su sección; las 7 del manifiesto van en `[display]`.
- `prepare.py` añade `romfs = romfs` al final del fichero.

**Ajustes del manifiesto** (sin sección; todos en `[display]` para el juego)
- `resolution` (original, 540, 720, 900, 1080, 1440, 2160, 2880), `fullscreen` (0/1), `aspect` (16:9, window, 21:9, 32:9, 48:9) y `fps` (auto, game, 60, 30).
- `vk_present` (mailbox, fifo, immediate), `upscaler` (bilinear, fsr) y `hdr` (auto, off).

**Otras útiles** (tabla de `cfg.c`)
- `[display]`:
  - `window_size = 1920x1080`, `perf_overlay` (off/fps/full), `logic_hz` (60/120/144/240), `vrr`
  - `framegen` (off/auto/2/3/4/120), `temporal` (off/dlss/fsr3), `temporal_quality`, `dlss_preset`, `reflex` (off/on/boost)
- `[graphics]`: `quality` (low…ultra/custom), `aniso`, `tex_quality`, `shadow_size`
- `[audio]`: `volume`, `audio_channels` (auto/2/6)
- `[language]`: `lang`, `menu_lang`, `operation_mode` (docked/handheld), `lan` (0/1) y `lan_ip`
- `[input]`: `button_icons`, `keyboard_mouse`, `switch2`, `dsu`, `wheel_*`
- `[launcher]`: `discord`, `start_screen` (auto/always/skip), `update_check` y `mods`

## Mods

- **Dónde van.** `{data}\mods\<nombre>\`, con `mod.json`; `romfs\` y su `manifest.tsv` (lo escribe `tools/mod/import.py` y lo lee el cargador); `exefs\` (`.ips`/`.pchtxt`, que se convierten en `image` y `patches` de `mod.json`); `plugin\` (`.dll` nativa; la página avisa) e `i18n\`.
- **Activación.** Lista en `mods = a,b` de `mkw.ini` (`[launcher]`); el último gana los conflictos.
  - `merge.py` fusiona los `.sarc.zs` en `mods\.merged\romfs`.
- **Instalación.** `import.py --game <data> --romfs <data>\romfs (--zip F | --folder D) [--name N] [--variant V]`.
  - Acepta zip, rar y 7z (con bsdtar).
  - Imprime `done <nombre> …` o `error <código> …`; códigos `layout`, `variants`, `name`, `io`, `big` y `unpack`.
- **Pantalla de inicio de MKW.** Gestiona todo: Mods, Get Mods (GameBanana 22152), conflictos y reconstrucción.
  - Con `MKW_START_SCREEN=skip` se salta, **salvo** que no esté preparado, falten ficheros, haya que preparar tras una actualización, haya **un mod de código que construir**, la última partida acabara en error o se mantenga View/Select (`runtime/ui/launcher/launcher.cpp`, `console_start`).
  - Cuando se salta, igualmente fusiona los mods y guarda la copia de la partida.
  - `mkw.exe --launcher` la abre (`runtime/core/boot/main.c`).
  - `mkw --play --mod <nombre>` activa un mod solo para esa partida.
- **Mods de código.** Hay que volver a generar y compilar: la clave de `generate` y `compile` incluye los mods (`code_mods` en `prepare.py`).
- **Origen.** GameBanana, juego 22152 (`GAME = 22152` en `tools/mod/gamebanana.py`): 182 mods.
  - Los más descargados: Performance Mod (738144), 30 FPS Lock Mod (734770) y 100% Save File (735210).

## Logros

- No encontrado. Lo único parecido es F1 → Hacks → «Unlock everything» (`runtime/core/hacks/unlock.c`), que se escribe en la partida.

## Extras

- **Multijugador:** pantalla partida de 2 a 4 jugadores (un mando por jugador) y juego en LAN (`lan = 1`, puertos UDP 49152 y 35000). **No hay online**: va en contra de las normas de CONTRIBUTING.
- **Otros:** volante, mandos de Switch 2 por USB (Zadig), giroscopio por DSU, temas, interfaz nueva en vista previa, perfil para Steam Deck, HDR y ultrawide.
- **Enlaces:** Discord https://discord.gg/8uYBkjQkEg (la portada del repo), wiki https://github.com/adriadam10/mkw-recomp/wiki (Installation, Settings-and-mkw.ini, Mods, FAQ, Troubleshooting, Writing-a-plugin) y Discussions Q&A.
- **Códigos de salida** (`runtime/core/boot/main.c`): 70, error fatal (por ejemplo, la GPU perdida, `FATAL: vk: ... failed (-4)`, o «Restart game»); 71, el gestor de cuelgues. En los issues aparece también -1073740791 (0xC0000409).
- **Logs:** con `RECOMPLAUNCHER=1`, el juego también escribe `{data}\logs\mkw.log` (#971, #993).
- **Issues abiertos:**
  - #1096: partidas con RecompLauncher.
  - #1108: la preparación falla en SteamOS en shaders; se arregla repitiéndola.
  - #457, #794, #1074, #1078 y #1130: código 71.
  - #927, #903, #1025 y #1032: 0xC0000409.

## Qué debe hacer el launcher

1. **Elegir bien el zip.**
   - Problema: el catálogo no tiene `asset`, así que `pickAsset` da la misma nota (19) a los dos zips de Windows. La API lista primero `-windows-x64-noavx2.zip` y, como el desempate se queda con el primero, **todos reciben la versión sin AVX2**, más lenta.
   - Arreglo:
     - Poner el `asset` de arriba.
     - Detectar AVX2, por ejemplo con PowerShell y `IsProcessorFeaturePresent(40)` (PF_AVX2_INSTRUCTIONS_AVAILABLE). En Windows 10 antiguos puede no reconocerse (no verificado): si da false, preguntar.
     - Usar `-noavx2` cuando falte y recordarlo en las actualizaciones (por `assetName`).
     - Cambiar de variante exige volver a preparar.
2. **Entender `progress <n> <total>`** (dos enteros sin texto).
   - Antes de `RL_PROGRESS`, detectar `^progress\s+(\d+)\s+(\d+)\s*$` y tratarlo como contador del paso «Translating shaders»: `p = 0.625 + 0.125·n/total`, con «n de total» de detalle.
   - En `generate` (0,375), que no imprime nada, y en `warm` (0,75), que solo marca el principio y el final, mostrar el tiempo transcurrido o una barra indeterminada.
   - No dejar que la barra retroceda con el reintento de `compile`: hoy `setProgress` (`build.ts`) acepta cualquier valor nuevo.
   - Traducir los 8 textos.
3. **Convertir `error <código> <detalle>` en `wrong-input game`**, con mensajes en español:
   - `nogame` «no es MKW ni una carpeta exefs/romfs», `encrypted` «exefs cifrado», `version` «versión no admitida (solo 1.0.0, 1.8.0 o 1.9.0)», `romfs` «RomFS incompleta», `mismatch` «exefs y romfs de versiones distintas», `source` y `moved` «vuelve a elegir tu copia».
   - `space` va aparte: «falta espacio».
4. **Con `keeps_copy`, quitar `--source=` si el fichero o la carpeta guardados ya no existen.** Si no, falla con `nogame`; sin ese argumento, `prepare.py` usa su copia en `recompdata` (#501).
5. **Espacio libre:** antes de preparar, comprobar unos 30 GB (hoy se exige 1 GB) y avisar de que la primera vez se descargan 126 MB de NVIDIA.
6. **`mkw.ini`:** las 7 claves sin sección las reescribe F1 en `[display]`. Hay que buscar la última línea activa en todo el fichero, igual que en DKB; si no, el duplicado de arriba no tiene efecto.
7. **Mods.**
   - Acción «Gestor de mods de MKW»: lanzar `mkw.exe --launcher` con `RECOMPLAUNCHER_DATA={data}` y `MKW_UPDATE_CHECK=0`, sin `MKW_START_SCREEN=skip`. Su pantalla de inicio instala desde GameBanana, importa, ordena, resuelve conflictos y reconstruye los mods de código.
   - Alternativa nativa: listar `{data}\mods\*\mod.json`, editar `mods =` e importar con `setup\python\python.exe -I setup\src\tools\mod\import.py`.
8. **Partidas.**
   - Copiar todo `profile\` con `account.uid` (ya cae dentro) y restaurar solo con el juego cerrado.
   - Si se restaura una copia sin `account.uid`, avisar (#1096).
9. **`exit_codes` en el catálogo:** 70 «error fatal (GPU perdida o reinicio fallido)» y 71 «el juego se cerró por un fallo». Abrir `{data}\logs\mkw.log`.

## Qué hace ya el launcher y qué falta

Hecho:

- **`asset` y `assetNoAvx2`.** El launcher mira si el procesador tiene AVX2 (`IsProcessorFeaturePresent(40)`). Si no lo tiene, baja la variante `-noavx2`.
- **Barra de progreso:**
  - el contador suelto `progress <n> <total>` de los shaders sale como «n de total»;
  - la barra no retrocede cuando `compile` se reintenta;
  - 10 textos traducidos.
- **Errores del paso.** Los `error <código>` marcan tu copia con el motivo en español (6 reglas); `error space` se explica aparte.
- **Reconstrucción sin la copia:** si la copia guardada ya no existe, no se pasa `--source=`.
- **Espacio:** pide 30 GB libres antes de una preparación completa.
- **`mkw.ini`:** las claves sin sección se escriben en su última línea activa, esté donde esté.
- **Herramienta «Gestor de mods de MKW».**
  - Lanza `mkw.exe --launcher` sin `MKW_START_SCREEN` y con `MKW_UPDATE_CHECK=0`.
  - Cuenta como una sesión de juego: al cerrarla se copian las partidas.
- **`exit_codes`** 70 y 71, y las carpetas de registros y mods.

Falta:

- **Probar el gestor de mods con el juego instalado** (prioridad alta). Solo se ha comprobado el entorno y los argumentos que recibe.
- **Aviso de la descarga de NVIDIA** (prioridad baja): la primera preparación baja 126 MB.
- **Partidas sin `account.uid`** (prioridad baja): avisar al restaurar una copia que no lo tenga (#1096).
- **Pestaña Mods propia** (prioridad baja): el gestor del propio juego ya cubre instalar, ordenar y reconstruir.

## Fuentes

- https://github.com/adriadam10/mkw-recomp: README.md, CHANGELOG.md (0.1.12–0.1.23, apartados «Tested») y releases v0.1.20–v0.1.23 con sus assets (orden de la API en `releases/latest`)
- `tools/build/recomplauncher.json` y `tools/prepare/README.md`
- `tools/prepare/`: `prepare.py`, `machine.py`, `beside.py`, `gamecode.py`, `gamesource.py`, `gamecopy.py`, `warmstep.py` y `shaderstep.py`
- `tools/shaders/translate.py`; `tools/mod/README.md`, `import.py` y `gamebanana.py`; `recomp/versions.py`
- `runtime/core/base/cfg.c`, `runtime/core/boot/main.c`, `runtime/ui/launcher/launcher.cpp` y `runtime/ui/launcher/mods.h`
- Wiki: Home, Installation, FAQ, Mods y Troubleshooting (raw.githubusercontent.com/wiki/adriadam10/mkw-recomp)
- Issues: #1096, #1108, #840, #971, #457, #794, #1074, #1078, #1130, #927, #903, #1025 y #1032
- GameBanana: https://gamebanana.com/apiv11/Game/22152/ProfilePage y `apiv11/Mod/Index` filtrado por juego 22152
- Launcher: `src/main/releases.ts` (`scoreAsset`, `pickAsset`), `src/main/build.ts`, `src/main/config.ts` y `src/main/launcher.ts`
