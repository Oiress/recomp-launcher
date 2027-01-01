# Pokémon Snap · Snap64 Recomp

- Repositorio: JackandBeans/Snap64Recomp · Licencia: GPL-3.0 · Inspeccionado: 2026-12-10
- Última release: v1.1.9 (2026-11-30) · Fichero de Windows: `Snap64Recomp-1.1.9-win64.zip` (18,0 MB; 18 873 423 bytes, sha256 `2deee11e6d935c113e2fb67d9b11306b1e7612b103b3aefe7510a5cffa084b70`, el `digest` de GitHub; al lado va un `.zip.sha256`) · `asset`: `^Snap64Recomp-\d+\.\d+\.\d+-win64\.zip$`
  - 20 releases, de v1.0.0 (2026-09-05) a v1.1.9, todas estables y todas con zip de Windows. Desde v1.1.6 cada release trae también el APK de Android, que ya está en el catálogo Android (`snap64recomp`, informe `android/snap64recomp.md`).
  - La expresión deja fuera el `.zip.sha256` y las compilaciones de prueba, que llevan la etiqueta en el nombre (`<versión>-rc1` y parecidas: [S] `BUILDING.md` L422–426), igual que la del APK. La que propone el script (`^Snap64Recomp-.*-win64\.zip$`) también valdría hoy.
  - Los ficheros los compila GitHub desde la release siguiente a 1.1.0, con atestación de origen (`gh attestation verify`) ([S] `BUILDING.md` L378–379; `.github/workflows/release.yml` L1–9). No hay `SHA256SUMS` firmado: no hay `sumsKey`.
  - `main` lleva un commit más que v1.1.9, solo en `README.md`, `CHANGELOG.md` y `START HERE.txt`.
- Manifiesto (`recomplauncher.json`): no, ni en el repositorio ni en el zip.
- **Zip** ([Z]): 51 ficheros, 52,4 MB descomprimido, todo dentro de `Snap64Recomp-1.1.9-win64/`.
  - Programa: `Snap64Recomp.exe` (11,8 MB), con `SDL2.dll`, `dxcompiler.dll`, `dxil.dll` y `Snap64Recomp.map` (el mapa del enlazador, para los informes de cierres: [S] `docs/MANUAL.md` L115).
  - Datos propios: `gamecontrollerdb.txt`, `cache/rt64-seen-shaders.bin` (lista de 623 shaders), `menu_text/` (insignia «Recomp» y puntero), `steam_art/` (cuatro imágenes del autor para un acceso de Steam: [S] `CHANGELOG.md` L607–609), `mods/README.md` y `texture_packs/README.txt`.
  - Documentos: `README.md`, `CHANGELOG.md`, `NOTICE.md`, `LICENSE`, `START HERE.txt` y `licenses/`.
  - **Ni ROM, ni partidas, ni ajustes** ([S] `BUILDING.md` L361). El ejecutable lleva el código del juego traducido, como toda recompilación estática, y lee la ROM en cada arranque ([S] `NOTICE.md` L99–107).
- Catálogo público (recomplauncher.com): ficha `snap64recomp` (windows, linux, macos y android; v1.1.9; 19 594 descargas). No da rutas de partidas de PC. Sus imágenes son las de la entrada Android.
- **Hecho con IA.** El README lo dice en «Made with Claude Code»: el autor decide y prueba; Claude escribe el código y la documentación ([S] `README.md` L520–526).
- Fuentes abreviadas:
  - **[S]** Snap64Recomp en `v1.1.9` (commit `0da4f8a`);
  - **[RT]** JackandBeans/N64ModernRuntime en `1079f7b` (submódulo `lib/N64ModernRuntime` de v1.1.9);
  - **[Z]** el índice del zip de v1.1.9, leído por rangos con `scripts/inspect-repo.mjs` y un lector propio, sin descargarlo;
  - **[A]** el informe de Android, `catalog/inspecciones/android/snap64recomp.md`;
  - **[L]** este launcher.
  - «L…» son líneas.

## Qué pone el jugador

- **ROM.** Solo la del cartucho USA de N64. La japonesa, la europea y la australiana son otras compilaciones y no valen ([S] `README.md` L28–31).
  - SHA-1 `edc7c49cc568c045fe48be0d18011c30f393cbaf`, el de la decompilación ethteck/pokemonsnap ([S] `README.md` L150–155).
  - El juego la reconoce por XXH3-64 `0x73CBBC5C7DE9425C` y por el nombre interno `POKEMON SNAP` ([S] `src/main.cpp` L107–109).
- **Formatos.** `.z64`, `.v64` y `.n64`: el orden de bytes sale de los primeros bytes, no de la extensión. Un `.zip` o un `.7z` no vale ([A]; [RT] `librecomp/src/recomp.cpp` L220–280 y L345).
- **El juego la pide él mismo.** Si no hay `pokemonsnap.z64` junto al exe, un cuadro (en inglés) ofrece «Choose the file» o «Quit» y abre el diálogo de Windows con el filtro `z64,v64,n64` ([S] `src/rom_picker.cpp` L183–298, filtro en L234–235).
  - La comprueba y la copia como `<datos>\pokemonsnap.z64`, en orden big-endian ([RT] `recomp.cpp` L65 y L486). Solo pregunta una vez.
  - Una ROM equivocada se rechaza con los dos hashes, el esperado y el del fichero ([RT] `recomp.cpp` L282–368).
  - También vale copiarla a mano con ese nombre, en cualquier orden de bytes ([S] `docs/MANUAL.md` L142–155).
- **Nada más:** ni actualizaciones, ni claves, ni otros ficheros del juego.

## Preparación

- **No hay paso de preparación.** Se descomprime y se juega ([S] `README.md` L71–75).
- **Primer arranque.** RT64 compila los shaders de la lista de `cache/` durante los logos, así que tarda algo más; el resto se guarda en `cache/` ([S] `README.md` L83–87; `docs/MANUAL.md` L108).
- **Carpeta de trabajo.** No importa: el juego lee y escribe en la carpeta del exe, la abra quien la abra ([S] `src/paths.h` L3–10; `docs/MANUAL.md` L20–22).
- **Actualizar.** El zip no trae partidas, ajustes ni ROM, así que `moveOver` los deja como estaban ([L] `src/main/archive.ts` L128–147).
  - Sí pisa `cache/rt64-seen-shaders.bin`, `mods/README.md` y `texture_packs/README.txt`. No pasa nada: el juego vuelve a apuntar los shaders que encuentre.

## Partidas

- **Carpeta de datos (`<datos>`).** En Windows es **siempre la carpeta del exe**, `{install}` ([S] `src/paths.cpp` L101–113, `SDL_GetBasePath`).
  - No hay modo portátil ni carpeta en `%APPDATA%`. Linux pasa a la carpeta de configuración de XDG si la del programa no se puede escribir, y macOS usa `~/Library/Application Support/Snap64 Recomp/` (L44–56 y L73–99); Windows no.
  - Desde la primera versión, partidas, ajustes y ROM van junto al exe ([S] `docs/MANUAL.md` L118–121).
  - `SNAP_DATA_DIR=<ruta absoluta>` la mueve en todas las plataformas, para lanzadores que separan perfiles (`paths.cpp` L27–43; `CHANGELOG.md` L2865–2871). El launcher no la necesita.
- **Partida.** `{install}\saves\pokemonsnap.bin`: la memoria FlashRAM del cartucho en bruto, 0x20000 bytes (128 KiB) ([RT] `librecomp/src/pi.cpp` L118, L126–132, L332–336 y L405–408; [S] `src/main.cpp` L1819 y L1895; `docs/MANUAL.md` L106).
  - Todo el progreso está en ese fichero, con la generación anterior en `.bak`. También dos opciones del propio juego, Z Button y Control Stick, que no van en los ajustes del port ([S] `docs/MANUAL.md` L72–76 y L510–514).
- **Escritura segura** ([RT] `librecomp/src/files.cpp` L18–19, L136–165, L184–205 y L222–231):
  - escribe `<f>.temp`, pasa el anterior a `<f>.bak` y renombra;
  - al leer exige el tamaño exacto y, si no, usa el `.bak`;
  - si hay partida pero no se puede leer (antivirus, OneDrive, un fichero recortado), esa sesión no guarda nada y lo dice antes de jugar ([RT] `pi.cpp` L377–397).
- **Partidas 2 a 4** (Options > Game > Save File, desde 1.1.3): `saves\pokemonsnap-2.bin` a `-4.bin`, cada una en su fichero, que empieza vacío ([S] `src/save_file.cpp` L28–41; `CHANGELOG.md` L1155–1163).
  - Cuál se juega lo dice `save_file` en los ajustes, no la carpeta de partidas.
- **Partidas de mods.** Un mod puede cambiar de fichero con `change_save_file`, que guarda en `saves\<subcarpeta>\<nombre>.bin` ([RT] `pi.cpp` L126–132 y L416–422). Quedan dentro de `saves\`.
- **Autoguardado** (Options > Game > Autosave, apagado por defecto): guarda con la rutina del propio juego al abrir el laboratorio ([S] `src/autosave.cpp` L1–12; `docs/MANUAL.md` L855).
- **Qué no copiar** (todo está en `{install}`, junto al exe):
  - `pokemonsnap.z64`, la ROM: es la copia del jugador;
  - `cache\`, `snap64.log`, `snap64.prev.log`, las marcas `snap64.running`, `snap64.starting` y `snap64.gpu_failed`, y `snapstation.job` ([S] `src/mod_installer.cpp` L498 y L578);
  - `mods\`, `mod_config\`, `mods.json` y `texture_packs\`: se instalan aparte en cada equipo;
  - `photos\` (fotos exportadas en PNG) y `stickers\` (hojas de la Snap Station): son del jugador, pero no son partida ([S] `src/photo_export.cpp` L253; `src/snap_station.cpp` L99–101).
  - `snapsettings.json`: ver «Ajustes».
- **Entrada propuesta:** `"saves": ["{install}/saves"]`, con `saves_exclude: ["*.temp"]` (un `.temp` solo queda tras un cierre a mitad de escritura, y el juego nunca lo lee).

### Partida compartida con Android

**Se puede.** El móvil escribe los mismos ficheros con el mismo formato.

- **En el móvil.** Con «Allow» y «Acceso a todos los archivos» en la primera pregunta, la carpeta del juego es `{storage}/Snap64` y la partida, `{storage}/Snap64/saves/pokemonsnap.bin` ([S] `Snap64Launcher.java` L271–273; `Snap64Activity.java` L55–63, que pasa la carpeta como `SNAP_DATA_DIR`).
  - Según el propio port, esa carpeta tiene lo mismo que la del exe en el PC: la ROM, `saves/`, `photos/`, `mods/`, `texture_packs/`, `snapsettings.json` y `snap64.log`. Sigue ahí al desinstalar ([S] `docs/ANDROID.md` L59–62).
  - Sin ese permiso usa `Android/data/io.github.jackandbeans.snap64recomp/files/saves`, adonde ninguna otra app llega desde Android 11, y se borra al desinstalar ([S] `paths.cpp` L57–72). Si más tarde se concede el permiso, el juego copia esa carpeta a `Snap64` sin pisar nada ([S] `docs/ANDROID.md` L64–71).
- **Mismo formato.** La partida es la imagen de la FlashRAM del cartucho, escrita por el mismo runtime y el mismo código en las dos plataformas.
  - `pi.cpp`, `save_file.cpp` y `autosave.cpp` no tienen código distinto por plataforma. `files.cpp` solo cambia, en Windows, la llamada que escribe y renombra (`CreateFileW` y `MoveFileExW`), no lo que se escribe ([RT] `files.cpp` L56–66 y L120–134). Lo demás que cambia es la carpeta (`paths.cpp`).
  - El port no añade nada a la partida: avanzar rápido o a cámara lenta deja las mismas puntuaciones y la misma partida ([S] `README.md` L191–193).
- **Versiones.** Las dos versiones que instala el launcher salen de la misma release (hoy, v1.1.9 con el runtime `1079f7b`), porque cada versión publica los seis ficheros a la vez ([S] `tools/release/page.py` L27).
  - El formato es el del cartucho y no ha cambiado desde 1.0.0. Las partidas 2 a 4 existen desde 1.1.3, y el APK desde 1.1.6.
- **Qué se comparte:** solo la carpeta `saves/`, con sus `.bak` y las cuatro partidas.
  - **No los ajustes.** `snapsettings.json` mezcla claves de cada equipo: ver «Ajustes».
  - La partida elegida (`save_file`) va en los ajustes. Cada equipo juega la que tenga elegida, y la cambia en Options > Game > Save File.
- **Emparejamiento:** índice 0 del PC (`{install}/saves`) ↔ `{storage}/Snap64/saves` (carpeta), con la misma exclusión `*.temp` en los dos lados para que la huella cuadre.
- **Restaurar con el juego cerrado.** El runtime guarda en su propio hilo, y al salir espera a que acabe ([RT] `pi.cpp` L177–182 y L426–432).

## Ajustes

- **Fichero:** `{install}\snapsettings.json` (+ `.bak`), JSON con las claves de `struct Settings` ([S] `src/settings.cpp` L47 y L466; `docs/MANUAL.md` L827–834).
  - Se escribe unos 750 ms después de cada cambio, y al salir si quedó algo sin guardar. Un fichero cambiado a mano con el juego abierto no se pisa si no hay cambios ([S] `src/settings.cpp` L67; `src/main.cpp` L1938–1944; `docs/MANUAL.md` L830).
  - Si falta una clave, usa la de por defecto y reescribe el fichero ([S] `src/settings.cpp` L241–248).
- **Casi todo está en el menú del juego** (Esc o Select): Graphics, Sound, Controls, Mods y Game ([S] `docs/MANUAL.md` L479–520).
- **Lo que no tiene fila en el menú** ([S] `docs/MANUAL.md` L854–885):

  | Clave | Por defecto | Valores |
  |---|---|---|
  | `graphics_api` | 0 | 0 Direct3D 12, 1 Vulkan (poco probada en Windows: `docs/KNOWN-ISSUES.md` L68–72; sirve si D3D12 falla). Cuenta al reiniciar |
  | `interpolate_camera` | `true` | interpola también la vista a más fps; tecla F4 |
  | `snap_station` | `false` | deja la impresora de la Snap Station en el puerto 4 desde el título, en cada arranque |
  | `pad_enabled` | `true` | `false`: no abre ningún mando y sigue con teclado y ratón |
  | `ubershaders_only` | `false` | diagnóstico |

- **Teclas y mando.** `keys` es una tabla de nombres de SDL, que también se cambia en Controls > Button Setup ([S] `docs/MANUAL.md` L876; `src/settings.cpp` L222–239).
- **Si la gráfica no puede.** Un ajuste gráfico que tumba el arranque se apunta en `snap64.gpu_failed` y el siguiente arranque lo baja ([S] `docs/MANUAL.md` L841 y L878; `CHANGELOG.md` L336–338).
- **No se comparte con Android** (`src/settings.cpp` L125–217):
  - solo PC: `graphics_api`, `fullscreen`, `window_maximized`, `mouse_*` y las teclas de `keys`;
  - solo Android: `touch_controls`, `touch_size`, `touch_opacity`, `touch_mirror`, `touch_fade` y `touch_layout`;
  - de cada equipo: `msaa`, `downsample`, `resolution_scale` y `fps_mode`, que dependen de la gráfica (con el antialiasing a 8x, un móvil con Exynos 2400 se cerraba en cada arranque: #39, [S] `CHANGELOG.md` L319–340); `pad_presets` (por mando), `gyro_*`, `save_file` y `autosave`.

## Mods

- **Formato.** `.nrm` de N64Recomp, para el id `pokemonsnap` ([S] `src/main.cpp` L1817–1818).
  - Solo código de N64, en todas las plataformas: el port rechaza las bibliotecas nativas (`.dll`, `.so`, `.dylib`) y los `.offline.nrm` ([S] `docs/MODS.md` L9–16). Por eso el mismo mod vale en el PC y en el móvil.
- **Carpetas,** en `{install}`: `mods\`, `mod_config\` (ajustes de cada mod) y `mods.json` (cuáles están encendidos) ([RT] `recomp.cpp` L95–98). Los packs de texturas de RT64 (`.rtz` o carpeta con `rt64.json`) van en `texture_packs\` ([S] `docs/MANUAL.md` L747–750).
- **Cómo se instalan** ([S] `docs/MODS.md` L31–45):
  - soltando el `.nrm` o el zip de Thunderstore sobre la ventana;
  - con Options > Mods > **Install Mods…**, que abre un selector;
  - o copiándolo a `mods\`. Un zip dejado ahí se descomprime en el siguiente arranque y se renombra a `.zip.installed`.
  - Saca cada `.nrm` y `.rtz` del zip esté donde esté, y comprueba que es de este juego y de esta versión.
- **Activar.** Options > Mods los enciende y apaga; cuenta al reiniciar (Options > Mods > Restart Game). Si la sesión anterior acabó mal con mods, pregunta si apagarlos ([S] `docs/MODS.md` L47–67).
- **Comunidad.** Thunderstore, `pokemon-snap-recompiled`. A 2026-12-10 hay 3 paquetes, todos del autor, sin dependencias, en «Mods» y «AI Generated»: Unlock_Everything 1.0.2, Unlimited_Film 1.0.2 e Island_Skies 1.1.2 (de 72 a 799 KiB; de 35 a 46 descargas). Están también, con su `.nrm` suelto, en las releases de JackandBeans/Snap64RecompMods ([S] `docs/MODS.md` L20–27).
  - Ningún pack de texturas. Las llamadas a su API son las de `zelda64recomp.md`, con esta comunidad.
- **Para crear mods:** plantilla (Snap64RecompModTemplate) y símbolos (Snap64RecompSyms) ([S] `docs/MODS.md` L77–88).

## Logros

- El juego no tiene: no hay código de logros en [S] ni en [RT], ni ningún paquete de logros en Thunderstore.
- **Los pone el launcher: 24**, en español, con la lista `snap` del catálogo: recorridos 5, equipo 4, informe 8 y retratos 7. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `pokemonsnap.bin` y `pokemonsnap-?.bin`, la memoria del cartucho, que solo se lee (`src/main/savereaders/pokemon.ts`, `snap`): el informe de fotos con sus puntos, los recorridos abiertos, el equipo y los créditos.
  - El formato, de la decompilación ([ethteck/pokemonsnap](https://github.com/ethteck/pokemonsnap)).
- **Comprobado con partidas de verdad** del cartucho, una de ellas completa, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`). Las de los emuladores llevan los bytes al revés, de cuatro en cuatro; las de este port, no.

## Extras

- **Snap Station.** Imprimir reinicia el exe dos veces con `CreateProcessW`, escribe `stickers\<fecha>\sheet.png` y abre esa carpeta en el Explorador ([S] `src/snap_station.cpp` L370–399, L593–596, L1055 y L1136–1144; `docs/SNAP-STATION.md` L28–62).
  - El launcher sigue la sesión, porque espera a que no quede ningún programa de la carpeta del juego ([L] `src/main/launcher.ts` L147–154).
  - Antes de imprimir conviene copiar `saves\` ([S] `docs/MANUAL.md` L72–76).
- **Una sola copia.** Un mutex (`Local\Snap64Recomp.instance`) hace que una segunda copia espere 25 s y, si la primera sigue, avise y salga con 0 ([S] `src/main.cpp` L1735–1741).
- **Registro.** `snap64.log` y `snap64.prev.log` junto al exe. No abre consola ([S] `docs/MANUAL.md` L38–43).
  - **Pero solo si nadie le da una salida.** Si al arrancar ya tiene una (una tubería, un fichero, un dispositivo), escribe ahí y no toca `snap64.log`; si su padre tiene consola, escribe en ella ([S] `src/main.cpp` L1274–1301).
  - El launcher abre los juegos con `stdio: 'ignore'` ([L] `src/main/launcher.ts` L281), que en Windows les da NUL como salida. `GetFileType` de NUL no es `FILE_TYPE_UNKNOWN`, así que abierto desde el launcher, este juego mandaría su registro a NUL y no dejaría `snap64.log`. Es una deducción del código: no se ha probado.
- **Códigos de salida** ([S] `src/main.cpp`):
  - 1: el juego no pudo arrancar (casi siempre la gráfica). Antes de cerrarse, un cuadro dice el motivo y propone actualizar el controlador o cambiar `graphics_api` (L1925–1935). También sale con 1 si falla SDL (L225–231) o si no se puede registrar el juego (L1825–1828);
  - 0: lo demás. Elegir «Quit» en vez de la ROM sale con 0 (L1899–1901), y también una segunda copia, tras avisar de que ya hay una abierta (L1735–1741).
- **Arte de Steam.** Solo si se arranca desde un acceso de Steam que nombre al juego. Entonces escribe sus cuatro imágenes en la carpeta `config/grid` de Steam, sin pisar las que haya; se apaga con `SNAP_NO_STEAM_ART=1` ([S] `CHANGELOG.md` L607–624). Desde el launcher no se activa (deducción).
- **Sin red.** No abre ninguna conexión ni pide cuenta ([S] `README.md` L36–40).
- Variables de entorno de depuración (`SNAP_WINDOW`, `SNAP_STATS`…): `docs/MANUAL.md` L889–907.

## Requisitos

- **Windows 10 (1809 o posterior) u 11, de 64 bits** ([S] `README.md` L135–137; `docs/MANUAL.md` L126–145):
  - GPU con Direct3D 12 y Shader Model 6.3 (cualquier controlador desde finales de 2018); Vulkan 1.2 si se elige Vulkan;
  - con un controlador más viejo, el juego lo dice al arrancar.
- **CPU x86-64 con SSE4.1** (Intel desde 2008, AMD desde 2011). No pide AVX, así que no hay variante `noavx` ([S] `README.md` L148–149; `CMakeLists.txt` L381–383).
- **Nada que instalar:** el runtime de Visual C++ va dentro del exe.
- **Probado** en una AMD RX 9060 XT, una NVIDIA RTX 4070 Ti Super, una Intel UHD 630 y la Steam Deck. Nadie ha medido la gráfica más vieja que sirve ([S] `README.md` L158–165).
- **SmartScreen.** El exe no está firmado: la primera vez sale «Windows protected your PC» («More info» y «Run anyway») ([S] `README.md` L378–383).
- **Issues abiertos:** 0 (2026-12-10; los 15 que ha tenido están cerrados). Hay 21 discusiones.

## Enlaces

- Repositorio: https://github.com/JackandBeans/Snap64Recomp (releases: https://github.com/JackandBeans/Snap64Recomp/releases).
- Manual: https://github.com/JackandBeans/Snap64Recomp/blob/main/docs/MANUAL.md
- Mods: https://github.com/JackandBeans/Snap64Recomp/blob/main/docs/MODS.md · Thunderstore: https://thunderstore.io/c/pokemon-snap-recompiled/ · mods del autor: https://github.com/JackandBeans/Snap64RecompMods
- Discusiones: https://github.com/JackandBeans/Snap64Recomp/discussions
- Decompilación: https://github.com/ethteck/pokemonsnap
- No tiene Discord, wiki ni web propia: la página del repositorio apunta a la última release.

## Antivirus

- **VirusTotal** (consultado el 2026-12-10): ningún antivirus marca `Snap64Recomp-1.1.9-win64.zip` de la v1.1.9.
- El repositorio no tiene issues que hablen de virus ni de antivirus.

## Qué debe hacer el launcher

1. **Entrar en el catálogo de PC** (`catalog/catalog.json`), con el mismo id que en Android:
   ```json
   {
     "id": "snap64recomp",
     "name": "Pokémon Snap",
     "project": "Snap64 Recomp",
     "repo": "JackandBeans/Snap64Recomp",
     "console": "n64",
     "description": "Pokémon Snap de N64 recompilado de forma estática a un programa nativo de PC: juega como el cartucho y trae, si quieres, panorámico, más fotogramas, ratón y giroscopio para apuntar, exportar fotos y mods.",
     "requires": "Tu ROM de Pokémon Snap de N64, versión USA (SHA-1 edc7c49cc568c045fe48be0d18011c30f393cbaf), en .z64, .v64 o .n64, sin comprimir. Las versiones japonesa, europea y australiana no valen. El juego te la pide la primera vez que lo abres.",
     "tags": ["Ultrapanorámico", "Alta tasa de fps", "Teclado y ratón", "Mods"],
     "asset": "^Snap64Recomp-\\d+\\.\\d+\\.\\d+-win64\\.zip$",
     "exe": ["Snap64Recomp.exe"],
     "saves": ["{install}/saves"],
     "links": [
       { "label": "Manual", "url": "https://github.com/JackandBeans/Snap64Recomp/blob/main/docs/MANUAL.md" },
       { "label": "Mods en Thunderstore", "url": "https://thunderstore.io/c/pokemon-snap-recompiled/" },
       { "label": "Mods del autor", "url": "https://github.com/JackandBeans/Snap64RecompMods/releases" },
       { "label": "Discusiones", "url": "https://github.com/JackandBeans/Snap64Recomp/discussions" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-snap64recomp-cover-35d746b2.jpg",
       "hero": "https://recomplauncher.com/media/pc-snap64recomp-hero_web-916efe65.jpg",
       "logo": "https://recomplauncher.com/media/pc-snap64recomp-logo-cb0c0f75.png",
       "icon": "https://recomplauncher.com/media/pc-snap64recomp-icon-86fb5b5f.png"
     },
     "manifest": {
       "saves_exclude": ["*.temp"],
       "folders": {
         "saves": [{ "path": "{install}/saves" }],
         "mods": [{ "path": "{install}/mods" }],
         "screenshots": [{ "path": "{install}/photos" }]
       },
       "exit_codes": {
         "1": "El juego no pudo arrancar. Suele ser la tarjeta gráfica: actualiza su controlador o prueba la otra API gráfica en Ajustes. El motivo lo dijo el propio juego en un cuadro antes de cerrarse."
       },
       "config": [{ "id": "main", "format": "json", "file": "{install}/snapsettings.json" }],
       "settings": [
         {
           "id": "graphics_api", "label": "API gráfica", "in": "main", "group": "Gráficos",
           "help": "El juego no la ofrece en su menú. Direct3D 12 es la normal; Vulkan está poco probada en Windows y sirve si Direct3D 12 falla. Cuenta desde el siguiente arranque.",
           "defaults": { "graphics_api": "0" },
           "choices": [
             { "label": "Direct3D 12", "set": { "graphics_api": "0" } },
             { "label": "Vulkan", "set": { "graphics_api": "1" } }
           ]
         },
         {
           "id": "snap_station", "label": "Snap Station siempre conectada", "in": "main", "group": "Juego",
           "help": "Deja la impresora de la Snap Station conectada desde el menú del título en cada arranque. Sin esto, se elige cada vez en el título. Imprimir reinicia el juego dos veces.",
           "defaults": { "snap_station": "false" },
           "choices": [
             { "label": "No", "set": { "snap_station": "false" } },
             { "label": "Sí", "set": { "snap_station": "true" } }
           ]
         },
         {
           "id": "pad_enabled", "label": "Usar mandos", "in": "main", "group": "Controles", "advanced": true,
           "help": "No: el juego no abre ningún mando y sigue con teclado y ratón. Sirve si un mando no le deja arrancar.",
           "defaults": { "pad_enabled": "true" },
           "choices": [
             { "label": "Sí", "set": { "pad_enabled": "true" } },
             { "label": "No", "set": { "pad_enabled": "false" } }
           ]
         }
       ]
     }
   }
   ```
   - `saves` solo lleva `saves/`: es lo que comparte con el móvil, y así la huella es la misma en los dos lados. Como el juego aún no está en el catálogo, ninguna copia de un jugador depende de este orden.
   - Fuera, a propósito: la ROM, los ajustes, `photos\` y `stickers\`. Restaurar vacía la carpeta antes de rellenarla, así que con `photos\` dentro se irían a la copia «antes de restaurar» las fotos exportadas en el otro equipo desde la última vez.
2. **Partida compartida en la entrada Android** (`catalog/android.json`, `snap64recomp`), con el formato `crossSave`:
   ```json
   "crossSave": {
     "pc": "snap64recomp",
     "entries": [{ "index": 0, "path": "{storage}/Snap64/saves", "kind": "dir", "exclude": ["*.temp"] }],
     "note": "Solo si Snap64 Recomp guarda en Almacenamiento interno > Snap64 («Allow» y «Acceso a todos los archivos» en su primera pregunta). Se comparten las partidas, no los ajustes: cada equipo juega la partida que tenga elegida en Options > Game > Save File."
   }
   ```
3. **Mods de Thunderstore** (la misma tarea que en `zelda64recomp.md`): `.nrm` y `.rtz` al primer nivel de `mods\` y `texture_packs\`, y `mods.json`. Aquí es más sencillo: no hay `.dll`, y los paquetes pesan menos de 1 MB.
4. **Preparar la ROM antes del primer arranque** (opcional): comprobar el SHA-1 y dejarla como `{install}\pokemonsnap.z64`. Hoy la pide el propio juego, en inglés.

## Prueba en una copia aislada (paso 6)

Hecha el 2026-12-10, igual que la de `2ship.md`: el launcher 0.5.0 (`02fcead`) compilado aparte, un perfil de prueba con la nube apagada y la biblioteca en una carpeta temporal, con el catálogo de `main` (el de la 0.5.0). No se abrió el juego ni se puso ninguna ROM.

- **Instalar.** Eligió `Snap64Recomp-1.1.9-win64.zip` (18 873 423 bytes), no el `.zip.sha256`.
  - El SHA-256 del fichero descargado es `2deee11e…4b70`: el `digest` de GitHub y el de este informe.
  - El launcher quita la carpeta raíz del zip: `Snap64Recomp.exe` queda en `{install}`, con los 51 ficheros y la marca.
  - Sale «Jugar»: no hay preparación.
- **Partidas.** La ficha enseña `{install}\saves`.
  - Con ficheros falsos (`pokemonsnap.bin`, su `.bak` y un `.temp`), la copia lleva los dos primeros: `saves_exclude` deja fuera el `.temp`.
  - Restaurada sobre una partida cambiada, la deja como en la copia, y antes guarda la de ese momento («Antes de restaurar»). El `.temp` se queda donde estaba.
- **Ajustes.** Salen «API gráfica», «Snap Station siempre conectada» y, en los avanzados, «Usar mandos». Cambiados los tres, el launcher crea `snapsettings.json` con `{"graphics_api": 1, "snap_station": true, "pad_enabled": false}`: número y booleanos, como en `struct Settings`.
- **Gestionar.** Carpetas Juego, Partidas, Mods y Capturas (`photos`), y los cuatro enlaces.

## Qué hace ya el launcher y qué falta

Con su entrada en el catálogo, sin código nuevo:

- **Probado en una copia aislada** (paso 6, 2026-12-10): instalar, partidas, copia, restaurar y ajustes, sin abrir el juego. Ver «Prueba en una copia aislada».
- **Instalar y actualizar** con `asset` y el SHA-256 de GitHub. Actualizar conserva partidas, ajustes, ROM y mods (`moveOver`).
- **Jugar** con `Snap64Recomp.exe`, siguiendo la sesión aunque la Snap Station reinicie el juego.
- **Copias y nube** de `saves\`, sin la ROM.
- **Partida compartida con Android:** `saves\` del PC con `Snap64/saves` del móvil (`crossSave`).
- **Ajustes** que el juego no ofrece en su menú: API gráfica, Snap Station y mandos.
- **Carpetas** de partidas, mods y fotos, y el texto del código de salida 1.
- **Logros**, con la lista del launcher y lo que dice la partida (ver «Logros»).

Falta:

- **Abrir el juego desde el launcher** (prioridad media): jugar con la ROM, guardar y ver si deja `snap64.log`. El resto del paso 6 está hecho. Motivo: la prueba no abre juegos ni usa la copia del jugador; lo tiene que hacer el usuario.
- **Mods de Thunderstore** (prioridad media). Va con la tarea de Zelda.
- **El registro del juego** (prioridad media). Abierto desde el launcher, con la salida a NUL, no dejaría `snap64.log` (ver «Extras»), que es lo primero que pide el autor en un fallo. Primero hay que comprobarlo con una copia aislada. Si se confirma, `launcher.ts` tendría que darle otra salida: por ejemplo, un fichero de su carpeta. Puede pasar con otros juegos que hagan lo mismo.
- **Preparar la ROM** (prioridad baja).
  - Motivo: el juego ya la pide en su primera pantalla, así que no bloquea.
- **Fotos exportadas en la copia** (prioridad baja): se podrían añadir al final como índice 1, en los dos lados, sin romper las copias anteriores.
  - Motivo: no son partida, y restaurar borraría las del otro equipo.

## Linux

- Inspeccionado para Linux: 2026-12-18 · Release mirada: `v1.1.9` (2026-11-30) · Modo: **native** (la release trae un tar de Linux x86_64 con el juego entero, y el proyecto lo ha jugado en una Steam Deck).
- Fuentes abreviadas: **[S]** JackandBeans/Snap64Recomp en `v1.1.9` (`0da4f8a`); **[I]** la inspección automática para Linux (`inspect-repo.mjs --linux`, su `report.md`); **[L]** este launcher. «L…» son líneas.

### Fichero

- La v1.1.9 trae para Linux un tar de x86_64 (`Snap64Recomp-1.1.9-linux-x86_64.tar.gz`, 9,4 MB), otro de ARM64, un Flatpak y un `.sha256` de cada uno [I].
- El launcher elige el tar de x86_64, y es el bueno: las sumas y el Flatpak quedan fuera, y ARM64 pierde frente a x86_64 [I]; [L] `src/main/platformcore.ts` L100–125 (`scoreLinuxAsset`, `pickLinuxAsset`). No hace falta `linux.asset`.
- Lo traen las 19 releases de la v1.0.1 a la v1.1.9, con el mismo nombre salvo la versión. La v1.0.0 no trae nada para Linux (`gh api repos/JackandBeans/Snap64Recomp/releases`).
- Lo hace la CI de la release: Ubuntu 24.04, Clang y `cpack -G TGZ`, con atestación de GitHub [S] `.github/workflows/build.yml` L137–151, L165, L207–210 y L226–239; `.github/workflows/release.yml`.

### Qué trae y qué se abre

- 49 ficheros (23,1 MB) dentro de una carpeta `Snap64Recomp-1.1.9-linux-x86_64/`, que el launcher quita al instalar [I]; [S] `CMakeLists.txt` L806–819.
- Es la misma carpeta que el zip de Windows, sin las DLL [S] `BUILDING.md` L457–460: el programa `Snap64Recomp` y, al lado, `cache/`, `menu_text/`, `mods/`, `texture_packs/`, `steam_art/`, `licenses/`, `gamecontrollerdb.txt`, los dos iconos `.png`, `START HERE.txt` y los textos de licencia y cambios [I].
- No trae `recomplauncher.json` [I]. Vale el `manifest` del catálogo con `linux.manifest`.
- `Snap64Recomp` es el único ejecutable [I], y la búsqueda automática lo abre: no hace falta `linux.exe` [L] `src/main/launcher.ts` L255–260; `src/main/manifest.ts` L205 (`findExecutables`).
- Al primer arranque escribe `Snap64Recomp.desktop` en su carpeta [S] `docs/STEAM-DECK.md` L158–164. No es un ELF: la búsqueda no lo coge.
- La 1.2.0 traerá su `recomplauncher.json`: pedirá la ROM, abrirá el juego y dirá dónde está la partida; los ajustes se quedan en el menú del juego (issue #45, respuesta del autor del 2026-12-16). Falta ver si va también en el tar de Linux.

### Preparación

- No tiene, tampoco en Windows: el catálogo no trae `prepare` ni `inputs` (ver «Preparación», más arriba).
- Como en Windows, la primera vez el juego pide la ROM, la comprueba y la copia a su carpeta como `pokemonsnap.z64` [S] `START HERE.txt` L5–16 (el del tar); `src/rom_picker.cpp` L189–252.
- En Linux, el cuadro para elegirla es el de nativefiledialog-extended que trae RT64, con GTK 3 [S] `CMakeLists.txt` L528–538; `BUILDING.md` L457–458.
- Duda: si ese cuadro se ve bien en el modo juego de la Steam Deck. El proyecto no lo dice.

### Partidas

- La carpeta de datos es la del programa si se puede escribir en ella. Si no, `$XDG_CONFIG_HOME/Snap64Recomp` (`~/.config/Snap64Recomp`). `SNAP_DATA_DIR` manda sobre las dos [S] `src/paths.cpp` L24–116 (Linux, L73–99); `BUILDING.md` L500–506; `docs/STEAM-DECK.md` L62–68.
- El launcher instala en su biblioteca, donde se puede escribir: la partida queda en `{install}/saves`, como en Windows [S] `README.md` L359–364.
- Los ficheros son los mismos: `saves/pokemonsnap.bin` (y `-2` a `-4`), escritos por el mismo código, que solo cambia las llamadas de Windows (ver «Partida compartida con Android»). Las copias valen en los dos sentidos, y también con el móvil.

  | index | PC | Linux | kind |
  | --- | --- | --- | --- |
  | 0 | `{install}/saves` | `{install}/saves` | dir |

- No hace falta `linux.saves`. Sin él, el launcher usa `{install}/saves` también en Linux, y una copia de otro equipo se restaura porque la ruta es la misma [L] `src/main/saves.ts` L57–97 y L336. `saves_exclude` (`*.temp`) vale igual.
- Duda: si la carpeta no se pudiera escribir (no pasa en la biblioteca del launcher), la partida iría a `~/.config/Snap64Recomp/saves` y la copia no la vería.

### Ajustes, mods y logros

- `snapsettings.json`, `saves/`, `mods/` y las cachés van en la misma carpeta de datos [S] `src/paths.h` L6–10; `README.md` L361–364. El `config` y las `folders` del catálogo (`{install}/…`) valen tal cual.
- `graphics_api` (Direct3D 12 o Vulkan) no hace nada en Linux, donde solo hay Vulkan [S] `BUILDING.md` L475–476; `docs/STEAM-DECK.md` L94–95.
  - `linux.manifest` lo esconde con `"choices": []`: la mezcla deja el ajuste sin opciones, y el launcher se salta los que no tienen [L] `src/main/manifestmerge.ts` L22 y L39; `src/main/config.ts` L218.
- El aviso del código de salida 1 del catálogo dice «prueba la otra API gráfica en Ajustes». En Linux no hay otra, y el juego tampoco la propone [S] `src/main.cpp` L1918–1935 (L1927–1933). `linux.manifest.exit_codes` lo cambia.
- Registro: `snap64.log` en la carpeta de datos, en cada arranque. Una sola copia abierta a la vez (`flock` sobre `snap64.lock`) [S] `BUILDING.md` L488–493.
- Snap Station: en Linux reabre el juego con `execv` en el mismo proceso, así que el launcher sigue viéndolo abierto. La carpeta de la hoja se abre con `xdg-open` [S] `BUILDING.md` L493–499.
- Arte de Steam: en cada arranque busca accesos de Steam que nombren «snap64» y les pone sus imágenes, sin pisar las que hay. Sin accesos así, no escribe nada; `SNAP_NO_STEAM_ART=1` lo apaga [S] `src/main.cpp` L1784–1785; `src/steam_art.cpp` L7–13, L102–111 y L431–462.
- Mods: los mismos que en Windows. Solo llevan código de N64, y el port rechaza las bibliotecas nativas en todas las plataformas (ver «Mods»). Logros: los del launcher, de la misma partida.

### Requisitos y problemas

- Pide glibc 2.39 o más nueva (la de la máquina que lo compila; SteamOS 3.8 trae la 2.41), SDL2 2.26 o más nueva del sistema, GTK 3 y un controlador con Vulkan 1.2. El C++ va dentro [S] `BUILDING.md` L461–467; `docs/STEAM-DECK.md` L92–95; `README.md` L138–140; `CMakeLists.txt` L560–567.
  - Así no arranca en distribuciones con una glibc más vieja, como Ubuntu 22.04 (2.35) o Debian 12 (2.36).
  - Duda: qué ve el jugador entonces. El cargador de glibc sale con 127 cuando falta una biblioteca o su versión; no lo he probado con este juego.
- Es «experimental»: se ha jugado en WSL y en una Steam Deck (modo escritorio y modo juego), y en ningún Linux de escritorio todavía [S] `README.md` L138–140, L281–292 y L430–431; `docs/STEAM-DECK.md` L49–59.
- Steam Deck:
  - arranca a pantalla completa (por `SteamDeck=1` o la placa de Valve) y, dentro de gamescope, pide el tamaño de la pantalla [S] `BUILDING.md` L507–520;
  - pone `RADV_DEBUG=nonggc`, para un triángulo del cielo que Mesa recortaba [S] `docs/STEAM-DECK.md` L53–59;
  - los ports con RT64 dan tirones de vez en cuando en SteamOS, a la mitad de la frecuencia de la pantalla [S] `docs/STEAM-DECK.md` L41–45.
- En un Linux de escritorio, Steam Input puede no ver el mando: problema conocido de toda la familia de ports fuera de la Deck [S] `docs/STEAM-DECK.md` L95–98.
- Issues: ninguno abierto de Linux (consultado el 2026-12-18). Los de la Deck están cerrados: #30 (gráficos del Flatpak, arreglado en la 1.1.7) y #11 (se quedaba parado en una Deck LCD con la 1.0.3; cerrado sin registro). El único abierto es #45, el de RecompLauncher.

### Proton

- No hace falta: va en «native».
- Aun así, el proyecto lo da por bueno: la versión de Windows con Proton «funciona muy bien» en la Deck (un jugador), y la partida, los ajustes y el registro se quedan en la carpeta del programa, no en el prefijo [S] `docs/STEAM-DECK.md` L16–34; `README.md` L283–286.
- Con Wine pone `SDL_GAMECONTROLLER_ALLOW_STEAM_VIRTUAL_GAMEPAD` para ver el mando virtual de Steam, y el registro dice `host: Wine (Proton)` [S] `BUILDING.md` L521–522; `docs/STEAM-DECK.md` L36–40.
- Con Proton la partida también estaría en `{install}/saves`. Sería la salida si la glibc no llega, pero el launcher no deja elegir Proton para un juego (ver «Falta»).

### Entrada `linux` del catálogo

```json
{
  "manifest": {
    "settings": [{ "id": "graphics_api", "choices": [] }],
    "exit_codes": {
      "1": "El juego no pudo arrancar. En Linux solo usa Vulkan: actualiza el controlador de tu gráfica (Mesa o NVIDIA). El motivo lo dijo el propio juego en un cuadro antes de cerrarse, y queda en snap64.log, en la carpeta del juego.",
      "127": "El juego no ha podido arrancar en este Linux: pide glibc 2.39 o más nueva (Ubuntu 24.04, SteamOS 3.8 o posteriores), SDL2 2.26 o más nueva y GTK 3."
    }
  },
  "note": "La versión para Linux es experimental y solo usa Vulkan; pide glibc 2.39 o más nueva (SteamOS 3.8 vale), SDL2 2.26 o más nueva y GTK 3. La partida va en la carpeta del juego, como en Windows, así que las copias valen en los dos."
}
```

### Qué hace ya el launcher en Linux y qué falta

- Hecho:
  - baja el tar de x86_64, quita su carpeta y abre `Snap64Recomp`;
  - la partida queda en `{install}/saves`, y las copias valen igual que en Windows, sin `linux.saves`;
  - `{install}/snapsettings.json` y las carpetas del catálogo valen tal cual;
  - con la entrada `linux` del catálogo (2026-12-19), «API gráfica» escondida, los avisos de los códigos 1 y 127 y la `note` con lo que pide.
- Falta:
  - **Volver a inspeccionarlo con la 1.2.0** (prioridad media): traerá su `recomplauncher.json` (#45).
  - **Mirar la glibc antes de instalar** (prioridad media, launcher): el tar pide la 2.39. En una distribución más vieja no arranca, y el launcher no deja pasar ese juego a Proton.
  - **Esconder ajustes por sistema** (prioridad baja, launcher): `"choices": []` funciona por cómo se mezclan los manifiestos. Un campo `os` en los ajustes, como el de las opciones de preparación, sería más claro.

## Fuentes

- Releases: https://github.com/JackandBeans/Snap64Recomp/releases/tag/v1.1.9 · lista: `gh api repos/JackandBeans/Snap64Recomp/releases` (20 releases). Índice del zip: lectura por rangos de `Snap64Recomp-1.1.9-win64.zip`.
- Código del port (https://github.com/JackandBeans/Snap64Recomp/tree/v1.1.9):
  - `src/paths.cpp`, `src/paths.h`, `src/main.cpp`, `src/save_file.cpp`, `src/autosave.cpp`, `src/settings.cpp`, `src/settings.h`, `src/rom_picker.cpp`, `src/photo_export.cpp`, `src/snap_station.cpp`, `src/mod_installer.cpp`;
  - Android: `android/app/src/main/java/io/github/jackandbeans/snap64recomp/Snap64Launcher.java` y `Snap64Activity.java`;
  - `README.md`, `START HERE.txt`, `NOTICE.md`, `BUILDING.md` (pasos 13 y siguientes), `CHANGELOG.md`, `docs/MANUAL.md`, `docs/MODS.md`, `docs/ANDROID.md`, `docs/SNAP-STATION.md`, `docs/KNOWN-ISSUES.md`, `.github/workflows/release.yml`, `tools/release/page.py`, `CMakeLists.txt`.
- Runtime (https://github.com/JackandBeans/N64ModernRuntime/tree/1079f7bc9b6f81db89a94ab5d86bb9ac01d6e2fc): `librecomp/src/pi.cpp`, `files.cpp`, `recomp.cpp`.
- Issues y discusiones: https://github.com/JackandBeans/Snap64Recomp/issues (0 abiertos) · https://github.com/JackandBeans/Snap64Recomp/discussions (21), consultados el 2026-12-10.
- Thunderstore: `https://thunderstore.io/c/pokemon-snap-recompiled/api/v1/package/`, consultado el 2026-12-10.
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json (ficha `snap64recomp`).
- Launcher (`E:\Github\Recomp-Launcher\src\main\`): `saves.ts` (copias por posición), `manifest.ts` (`saveSpecs`, `expand`), `manifestmerge.ts`, `config.ts` (`jsonSet`), `archive.ts` (`unwrapRoot`, `moveOver`), `installer.ts` (`uninstall` hace una copia antes de borrar) y `launcher.ts` (`waitForGameToClose`).
- Linux (2026-12-18):
  - código en https://github.com/JackandBeans/Snap64Recomp/tree/v1.1.9: `README.md`, `BUILDING.md` (paso 14), `docs/STEAM-DECK.md`, `src/paths.cpp`, `src/paths.h`, `src/main.cpp`, `src/rom_picker.cpp`, `src/steam_art.cpp`, `CMakeLists.txt`, `.github/workflows/build.yml` y `release.yml`;
  - release https://github.com/JackandBeans/Snap64Recomp/releases/tag/v1.1.9 y lista `gh api repos/JackandBeans/Snap64Recomp/releases`; inspección automática con `--linux`, que lee el tar por rangos (de ahí `START HERE.txt`);
  - issues https://github.com/JackandBeans/Snap64Recomp/issues/45, /30 y /11, de las búsquedas «linux», «steam deck», «proton», «wine», «glibc» y «flatpak»;
  - launcher: `src/main/platformcore.ts` (`pickLinuxAsset`), `manifest.ts` (`gameManifest`, `findExecutables`), `manifestmerge.ts`, `config.ts` (`readGameSettings`), `saves.ts` (`saveTargets`) y `launcher.ts` (`play`); `src/renderer/src/components/GameSheet.tsx` (la variante solo se enseña).
