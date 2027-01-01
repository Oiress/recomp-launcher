# Metroid: Samus Returns · msr2ds

- Repositorio: gminustwo/msr2ds · Licencia: GPL-2.0 según GitHub. `native/` (de Woohoo! Flight School) es GPL-3.0-or-later, y `src/` y `tools/`, GPL-2.0-or-later ([M] `README.md` L794–802) · Inspeccionado: 2026-12-10
- Última release: v2.5.7 (2026-12-09) · Fichero de Windows: `msr2ds-2.5.7-windows-x64.zip` (9,1 MB, 9 128 561 bytes, sha256 `82b26c3f260ca53b7fe6851b4a0686ed5b7d278d51a8931f01c30224a4bc58b6`; 37 ficheros, 23 MB descomprimido (22 959 836 bytes), dentro de una carpeta raíz, `msr-native-2.5.7-windows-x64/`) · `asset`: `^.+-windows-x64\.zip$` · `releaseTag`: `^v?([2-9]|[1-9]\d+)\.`
- Manifiesto (`recomplauncher.json`):
  - en el zip, no ([Z]);
  - en la raíz del repositorio, sí: 979 bytes, igual en v2.5.7 y en `main`. Lo añadió el PR #65 (fusionado el 2026-11-14).
  - El launcher solo lee el de la carpeta instalada ([L] `src/main/manifest.ts` L16–30, `loadManifest`), así que el `manifest` del catálogo hace de manifiesto. Ver «Qué debe hacer el launcher».
- **Releases.** Hay 25, de v1.0 (2026-10-29) a v2.5.7. 18 traen zip de Windows, siempre con el nombre `msr2ds-<versión>-windows-x64.zip`: `msr2ds-1.0.0-…`, `msr2ds-1.1.0-pre-…`, `msr2ds-2.0-…`, `msr2ds-2.5.7-…`. Junto a él suelen ir el APK de Android, el zip de macOS y los AppImage de Linux.
  - **La serie 1.x** (v1.0, v1.1.0-pre y v1.1.1-pre) iba sobre un emulador, con zips de unos 79 MB. La 2.0 es otro programa, con su propia carpeta de usuario ([M] `README.md` L181–190). GitHub marca v1.1.1-pre como preliminar, pero v1.1.0-pre como estable.
  - **Sin fichero de Windows:** v2.0.1 (solo Mac) y de v2.5.1 a v2.5.6 (solo el APK de Android, seis seguidas entre el 2 y el 3 de diciembre).
  - **Nombre.** El paquete se crea como `msr-native-<versión>-windows-x64.zip` ([M] `tools/package/windows.py` L1 y L28) y se sube como `msr2ds-…`. El actualizador del propio juego solo mira el final, `-windows-x64.zip` ([M] `native/runtime/msr/launcher.cpp` L2027 y L2071–2072; `README.md` L785–792).
- `main` lleva 4 commits más que v2.5.7 (hasta `6dbdc2f`): un botón de Buy Me a Coffee en el launcher del juego y una etiqueta de pruebas «2.5.7a». No cambian nada de esta entrada.
- No hay wiki: `msr2ds.wiki.git` no existe, aunque el repositorio tiene la wiki activada.
- El id `msr2ds` es el mismo que usa el catálogo público de recomplauncher.com para este repositorio, y de ahí salen las imágenes (`art`).
- **Fuentes abreviadas:**
  - **[M]** msr2ds en `v2.5.7` (`736786bf`);
  - **[N]** las notas de las releases (v2.0, v2.0.2 y v2.5.7);
  - **[Z]** el zip de v2.5.7, leído por rangos con `scripts/inspect-repo.mjs`: la lista de ficheros y su `README.txt`;
  - **[I]** los issues y PR del repositorio, leídos el 2026-12-10;
  - **[RL]** el catálogo público de recomplauncher.com (id `msr2ds`);
  - **[L]** este launcher en `e09b69e`, más el cambio de `releaseTag` del 2026-12-10, aún sin commit (`src/main/assetpick.ts`, `src/main/releases.ts` y `src/shared/types.ts`).

  «L…» son líneas.

## Qué pone el jugador

- **Su volcado descifrado** de Metroid: Samus Returns, de Estados Unidos, Europa o Japón ([M] `README.md` L99–106; [Z] `README.txt` L10–11).
  - Programas `00040000001BB200` (EE. UU.), `00040000001BFB00` (Europa) y `00040000001BFC00` (Japón) ([M] `tools/msr/recomp/README.md` L116; `native/runtime/dump.c` L237). El formulario de fallos los llama CTR-P-A9AE, A9AP y A9AJ ([M] `.github/ISSUE_TEMPLATE/bug_report.yml` L90).
  - **Formatos:** `.3ds`, `.cci` o `.cxi`, o comprimido por Azahar (`.zcci`, `.zcxi`), que se lee tal cual. También vale uno descifrado por una herramienta que dejó puesta la marca de cifrado. Los cifrados se rechazan (README L99–102).
- **Cómo lo comprueba.**
  - Al elegirlo, el launcher del juego mira que el fichero exista, que mida al menos 16 MiB, que sea un juego de 3DS, que sea este juego y que no esté cifrado ([M] `launcher.cpp` L650–672, `CheckGame`).
  - Al compilar, mira el SHA-256 del `.code` descomprimido, que tiene que ser uno de estos tres ([M] `tools/msr/recomp/build_module.py` L7–10 y L68–76):
    - EE. UU.: `669090e6caeef405aaf4d2b884749460f8f0b868ecd158c7f1943ac235c102c6`;
    - Europa: `41ec2b6ac078aed182dfae809aec2d0fce899009a705cec6fabc816e3abc1c31`;
    - Japón: `c7deb58ed9c6abef1a5aff0b2ccf0d618f09e1f367e846b233e954e24908a4d4`.
  - No da el hash del fichero entero, así que el jugador no puede comprobar su copia antes.
- **Actualización y DLC.** No pide ninguna. Como solo acepta esos tres `.code`, una copia con otro código no vale (`build_module.py` L68–76).
- **Idiomas.** La copia europea trae seis: inglés, francés, alemán, español, italiano y neerlandés. La japonesa va en japonés (README L102–104).
  - Alemán, italiano y neerlandés solo salen si la consola es de Europa, y el juego dice serlo al elegirlos ([M] `src/msr/overlay.h` L116–131; README L347–348).
- **Partidas y región.** Las partidas valen con las tres. El código nativo, en cambio, se compila para la que se elige, y cambiar de copia pide compilar otra vez (README L104–106).
- **Dónde queda la copia.** El juego guarda su ruta en `user\msr\game-path.txt` y la lee de allí en cada arranque (README L260; [M] `native/runtime/main.c` L966–970).
  - No se copia: si se mueve, el juego no arranca y abre su launcher para elegirla otra vez ([M] `launcher.cpp` L3600–3611).

## Preparación

- **Qué es.** Desde la 2.0 no hay emulador ([M] `README.md` L21 y L686–699).
  - El código ARM del juego se recompila de antemano a una biblioteca nativa, en el PC del jugador y desde su copia.
  - Lo que la rodea es un runtime pequeño, adaptado del de Woohoo! Flight School.
- **Dónde se hace.** En el launcher del propio juego (`msr-native.exe`), pestaña Game: se elige la copia en «Game file» (Browse… o escribiendo la ruta) y se pulsa «Build the native code» (README L127–131).
  - **No hay modo sin ventana** ni argumento para compilar. `msr-native.exe` solo entiende `--launcher` y `--direct`, más los argumentos del proceso del juego ([M] `main.c` L926–928 y L942–962).
  - El PR #65 le pidió al proyecto un `--game <ruta>` y un `--prepare` sin ventana que imprima `progress 0.4 Texto` ([I] #65). No están en v2.5.7.
- **Qué descarga** en Windows ([M] `launcher.cpp` L490–509):
  - Python 3.12.10 embeddable para amd64, de python.org (`python-3.12.10-embed-amd64.zip`, 11 133 606 bytes, 11,1 MB), guardado como `python.zip`;
  - Zig 0.15.2 para Windows x86-64, de ziglang.org (`zig-x86_64-windows-0.15.2.zip`, 92 614 574 bytes, 92,6 MB);
  - capstone 5.0.9, el wheel `win_amd64` de files.pythonhosted.org (PyPI), de 1 273 459 bytes (1,3 MB).
  - En total, 105 021 639 bytes: los «unos 105 MB» del README (L109–110).
  - **Cómo.** Con el `curl.exe` de Windows, que viene con Windows 10 y 11 (L550–560 y L1196–1201). Cada fichero se compara con un SHA-256 fijo en el código, y si no coincide se borra y se para (L1205–1209).
  - Una descarga que ya está y cuadra no se repite (L1195).
- **Dónde va.** A `user\msr\recomp-kit\` (L635), primero en `downloads\`:
  - Python se descomprime en `python\` con el `tar.exe` de Windows y, si falla, con `Expand-Archive` de PowerShell (L1212–1241). Lo segundo es el arreglo de #47, desde 2.0.6.
  - Zig y capstone los descomprime `build_module.py --setup-kit` en `zig\` y `site\` (L1250–1252). De Zig quita las partes de otros sistemas ([M] `build_module.py` L489–537).
  - Al final escribe `kit.json` y borra `downloads\` ([M] `launcher.cpp` L1253–1254).
- **La compilación** ([M] `launcher.cpp` L1256–1305):
  - Ejecuta `python -I -B build_module.py --dump <copia> --user <user> --kit <kit> --jobs <hilos> --port-version 2.5.7`.
  - Usa tantos trabajos como hilos tenga el procesador. `MSR_BUILD_JOBS` lo cambia (L1275–1276).
  - Con una copia comprimida, primero descomprime el principio de la imagen en `user\msr\recomp-image-start.cci`, y lo borra al acabar (L1258–1274).
- **Cinco pasos** ([M] `build_module.py` L5–18 y L457–484; `tools/msr/recomp/README.md` L115–120):
  1. comprobar la copia (el SHA-256 del `.code`);
  2. leer el código;
  3. recompilarlo a C++;
  4. compilarlo con `zig c++` (`-O1`, x86-64-v2), en paralelo, y enlazarlo;
  5. instalar `user\msr\recomp\msr_aot.dll` y `module.json` (README L261).
- **Limpieza.** Al acabar borra el código generado y los objetos (`user\msr\recomp-build\`) y la caché local de Zig. La caché global se queda en `recomp-kit\cache\` (`build_module.py` L177–179 y L477–483; `tools/msr/recomp/README.md` L131–132).
- **Qué imprime.** `build_module.py` habla por la salida estándar con `@step <n> <total> <texto>`, `@progress <hechos> <total>`, `@done <json>` y `@error <texto>` (`build_module.py` L40–41 y L115–116).
  - El launcher del juego lo enseña en su propia barra, como «Step 4 of 5: Compiling, n of m files» ([M] `launcher.cpp` L1292–1303).
  - Escribe todo lo demás en `user\msr\recomp-build.log`, menos las líneas `@progress` (L1097–1115).
  - No pasa el testigo a otro programa: todo ocurre en la ventana del juego, que sigue abierta al acabar, con «Play».
- **El launcher no ve nada de esto.** No lanza la compilación, y su barra entiende otras cosas: `progress <0..1> <texto>`, `progress <n> <total>`, `[n/m]`, `[ nn%]`, porcentajes y «n of m» ([L] `src/main/build.ts` L18–26).
  - `progress_logs` tampoco serviría, porque el registro no lleva el contador.
- **Cuánto tarda.** El README dice unos minutos, una vez (L129–130).
  - El proyecto midió 156 s en un i9-14900K ([M] `tools/msr/recomp/README.md` L137–138).
  - En una Steam Deck o un PC lento, más de 30 minutos (README L92).
- **Cuánto ocupa.** Pide 1 GB libre para la primera compilación (README L109; [N] v2.0). No se ha medido lo que queda al final: el kit, la caché de Zig y la biblioteca.
- **Fallos conocidos.**
  - Si el programa se cierra solo mientras instala, hay que volver a abrirlo, y debería funcionar (README L93).
  - Con mucha carga, Zig a veces sale en Windows con el código 5 (acceso denegado) y sin mensaje. Esos ficheros se compilan otra vez, uno a uno (`build_module.py` L157–158 y L391–392; `tools/msr/recomp/README.md` L133–134). Ver «Antivirus».
  - #47 (cerrado): «Python could not be unpacked» en 2.0.4. Ver «Antivirus».
- **Al actualizar.** Todo esto vive en `user\`, que el zip no trae, así que actualizar encima no lo toca ([L] `src/main/archive.ts` L128–147, `moveOver`).
  - El código nativo compilado con 2.0 a 2.5.x sigue valiendo con 2.5.7 ([N] v2.5.7).
  - Si una versión cambia `aot_runtime.h`, el juego pide compilar otra vez ([M] `launcher.cpp` L1848–1849; `tools/msr/recomp/README.md` L135–136).
- **Arranque.** `msr-native-direct.exe` arranca `msr-native.exe --direct` desde su carpeta, con el mismo entorno, y espera a que acabe. Devuelve su código de salida ([M] `native/runtime/win/direct.c` L1–6 y L11–38).
  - Si todo está listo, juega directamente.
  - Abre el launcher del juego en su lugar si falta la copia o el código nativo, si hay una actualización esperando, si el juego acaba con error o si se elige «Quit to the launcher» ([M] `launcher.cpp` L3594–3644; README L138–148).
  - El zip ya lo trae ([I] #42), y el launcher del juego lo vuelve a escribir junto a `msr-native.exe` al compilar (`direct.c` L1–3).
  - Procesos: `msr-native-direct.exe`, luego `msr-native.exe --direct` y luego `msr-native.exe --play …`, el juego. Todos son de la carpeta del juego y heredan el entorno (`direct.c` L26; `launcher.cpp` L392 y L3050–3103).

## Partidas

- **Carpeta de usuario (`<user>`).** Es `user\` junto a `msr-native.exe`, o `%LOCALAPPDATA%\msr-native\user` si allí no se puede escribir ([M] `README.md` L246–247; `launcher.cpp` L224–254, `DataRoot`).
  - La variable `MSR_NATIVE_HOME` la cambia (`launcher.cpp` L19–21 y L235).
  - Al abrir, el programa crea `user\msr` y se pone en esa carpeta: sus rutas son relativas, `user\…` (L3388–3393).
- **Partida.** Los tres ficheros, A, B y C, son las carpetas `<user>\native-save\savedata\profile0`, `profile1` y `profile2`. Cada una lleva `samus.bmssv`, `common.bmssv` y `pkprfl.bmssv` (README L257 y L467–469; [M] `main.c` L989–992; `native/runtime/fs.c` L1–4 y L48–50).
  - `PWR_SAVE_DIR` cambia `native-save` (`main.c` L989–992).
  - El mismo `native-save` puede tener `extdata\` y `sdmc\`, si el juego los usa (`fs.c` L84–86).
- **Copias que hace el propio juego.** Al importar partidas o al cargar un estado, guarda las que sustituye en `<user>\msr\save-backups\<fecha-hora>\`, con las 10 últimas (README L471–486 y L488–493).
- **Estado rápido.** F5 y F8 guardan y cargan `<user>\states\native-quick.state` (README L488–493; [M] `native/README.md` L313–315):
  - ocupa unos 13 MiB;
  - lleva las partidas dentro;
  - no vale con otra copia ni con otros mods.
- **Ajustes.** `<user>\msr\settings.ini` (README L259; `main.c` L996). Ver «Ajustes».
- **Más ficheros de `<user>`** (README L255–266):
  - `msr\game-path.txt`;
  - el código nativo, en `msr\recomp\`;
  - las herramientas, en `msr\recomp-kit\`;
  - los mods, en `mods\game\`, y los packs de texturas, en `mods\textures\`;
  - los registros: `logs\` (uno por sesión, los 10 últimos), `launcher.log`, `msr\recomp-build.log` y `msr\update.log`.
- **Sincronización propia.** El juego puede mantener `savedata` igual en varios equipos con un servidor del propio jugador (recomp-saves), por la red ([M] `native/runtime/msr/save_sync.cpp` L1–11; `native/runtime/recomp_saves/recomp_saves_client.h` L50–56).
  - Solo se enciende si existe `<user>\save_server.json`, con la dirección, el nombre del equipo y un token.
  - Sin ese fichero no hace nada, y `RECOMP_SAVES_OFF=1` lo apaga.
- **Importar.** «Import saves…» trae partidas de una 3DS (copias de Checkpoint o JKSM), de Citra, Lime3DS, Azahar o de la 1.x (README L471–486).
- **El manifiesto del repositorio** pone en `saves` las dos `savedata`, la de la carpeta del juego y la de `%LOCALAPPDATA%`. La entrada propuesta pone las mismas, en el mismo orden.
- **Qué no se copia:**
  - el estado rápido: 13 MiB atados a la copia y a los mods;
  - `msr\recomp\`: se compila desde la copia del jugador, y el README pide no compartirlo (L268);
  - `recomp-kit\`;
  - `settings.ini`: guarda la resolución y la API gráfica de cada PC, y el manifiesto del repositorio tampoco lo copia.
- **Desinstalar** borra la carpeta del juego con `user\` dentro: la partida, los ajustes, los mods y el código nativo. Antes, el launcher guarda una copia de la partida ([L] `src/main/installer.ts` L246–263).

## Ajustes

- **Fichero.** `<user>\msr\settings.ini`, en el formato INI de QSettings, con dos secciones ([M] `native/runtime/msr/settings.cpp` L19–105 y L107–169; `native/runtime/msr/overlay_host.cpp` L282–323):
  - `[General]`: lo del jugador (pantalla, HUD, controles, idioma, extras y trucos);
  - `[native]`: el vídeo y el sonido que el launcher del juego le pasa al juego.
  - También `[game_mods]` y `[texture_packs]`, con las listas `order` y `disabled` ([M] `native/runtime/msr/mods.cpp` L77–97, L279 y L356).
- **Cómo lo lee y lo escribe** ([M] `native/runtime/msr/ini.cpp`):
  - un valor va entre comillas solo si lleva `;`, `,` o `=`, o espacios al principio o al final (L70–100);
  - al leer, gana la primera línea que encaje, y lo que va antes de la primera sección cuenta como `[General]` (L186–198);
  - al escribir, sustituye la línea que ya hay o añade `clave=valor` al final de su sección; un fichero nuevo empieza por `[General]` (L200–237);
  - los booleanos se escriben `true` y `false` (y se aceptan `1` y `0`), y los números enteros, sin decimales (L246–251 y L272–285).
- **Con el launcher.** Escribe `sección/clave` en su sitio y edita la línea que ya hay ([L] `src/main/config.ts` L16–97), así que los dos se entienden.
  - Comprobado con Node, con el editor del launcher y el del juego pasado de `ini.cpp`: 130 combinaciones de los 22 ajustes propuestos, sobre un fichero vacío y sobre uno escrito como lo escribe el juego.
  - El juego lee cada valor que escribe el launcher, no hay claves repetidas y el valor sigue ahí después de que el juego guarde todo.
- **Cuándo cuentan.**
  - El launcher del juego lee `[native]` al lanzar el juego y se lo pasa como argumentos ([M] `launcher.cpp` L3050–3070). El juego lee `[General]` al arrancar (`main.c` L996–997).
  - La API gráfica, el tamaño de los packs y el modo 3DS cuentan desde el siguiente arranque (`overlay.h` L84–86, L219 y L221–222).
- **Presets de vídeo** (Minimum, Medium, High y Ultra). No se guardan: el juego los deduce de la resolución, el filtrado, el escalado, los fps, `wide_culling` y `power_saving` ([M] `overlay.h` L166–186; `src/msr/overlay.cpp` L1801–1803).
  - Si el launcher pone valores que no son de ningún preset, el juego los enseña como «Custom» y los recuerda (`overlay.cpp` L2242–2256).
- **Claves de `[native]`** (valores por defecto de `launcher.cpp` L3052–3069 y L3468–3471, y de `overlay_host.cpp` L275–279 y L391–394):

  | Clave | Valores | Por defecto |
  | --- | --- | --- |
  | `resolution` | `0` (como la ventana) a `10`; 9 es 4K | `4` (en Android depende de la gráfica, L854–880) |
  | `aniso` | `1` (no), `2`, `4`, `8`, `16` | `1` |
  | `filter` | `fsr`, `linear` | `fsr` |
  | `vsync` | `true`, `false` | `true` |
  | `fullscreen` | `true`, `false` (sin bordes) | `false` |
  | `renderer` | `auto`, `vulkan`, `opengl` | `auto` |
  | `texture_detail` | `1`, `2`, `4` (entero, mitad, cuarto) | `1` |
  | `volume` | `0` a `100` | `100` |
  | `power_saving` | `true`, `false` | `true` con 4 hilos o menos (`overlay.h` L189–192) |
  | `bottom_display` | `true`, `false` (segunda pantalla de una consola de mano) | `false` |

- **Claves de `[General]`** (`overlay.h` L30–114; `settings.cpp` L19–105):

  | Clave | Valores | Por defecto |
  | --- | --- | --- |
  | `widescreen` | `true`, `false` | `true` |
  | `ultrawide` | `true`, `false` (sin `widescreen` queda apagado, `settings.cpp` L26–27) | `true` |
  | `fill_16_10` | `true`, `false` | `true` |
  | `aspect_4_3` | `true`, `false` | `false` |
  | `original_3ds` | `true`, `false` (modo 3DS) | `false` |
  | `camera_zoom` | `0.7` a `1.5` | `1` |
  | `wide_culling` | `true` (dibuja toda la vista ancha), `false` (solo la de la 3DS) | `true` |
  | `frame_rate` | `30`, `60`, `90`, `120`, `144` (otro valor pasa a 60, `settings.cpp` L53–56) | `60` |
  | `show_fps`, `hdr`, `fxaa`, `smooth_packs`, `sharp_ui` | `true`, `false` | `false` |
  | `bloom` | `0` a `1` | `0.75` |
  | `stereo` | `0` (no), `1`, `2` (lado a lado, mitad o entero) | `0` |
  | `language` | `1` inglés, `2` francés, `5` español, `3` alemán, `4` italiano, `8` neerlandés (otro pasa a 1, `settings.cpp` L86–89) | `1` |
  | `discord_presence` | `true`, `false` | `true` |
  | `unlock_hard_mode`, `unlock_fusion_mode`, `unlock_galleries` | `true`, `false` | `true` |
  | `fusion_suit` | `true`, `false` | `false` |
  | `infinite_energy`, `infinite_missiles`, `infinite_aeion` | `true`, `false` | `false` |
  | `damage_taken`, `damage_dealt` | `25`, `50`, `75`, `100`, `150`, `200` (recibido) y `50`, `100`, `150`, `200`, `300`, `400` (hecho) (`src/msr/cheats.h` L44–47) | `100` |
  | `touch_controls` | `0`, `1` (automático), `2` | `1` |
  | `skip_launcher` | `true`, `false` | `false` |
  | `randovania_lan` | `true`, `false` (Randovania desde otros equipos) | `false` |

  Además hay tamaños y opacidades del HUD y del mapa, brillo, contraste y saturación, y los valores «Custom» de los presets (`custom_*`).
- **Los que propone la entrada** (22): resolución interna, fps, escalado, filtrado anisótropo, FXAA, HDR, sincronización vertical, API gráfica, tamaño de los packs y «Dibujar solo la vista de la 3DS» (estos dos, avanzados); pantalla completa, panorámico, ultrapanorámico, modo 4:3, modo 3DS y contador de FPS; idioma y presencia en Discord; y los cuatro extras.
  - Los nombres de cada opción salen del juego: resoluciones (`overlay.h` L151–153), filtrado (L156) e idiomas (L124–131).
  - Las ayudas salen del README (L345–463 y L495–510) y de `src/msr/frame_rate.h` L5–10.
  - Panorámico y ultrapanorámico van con `when`: se quedan quietos con el modo 4:3 o el modo 3DS, como en el juego (README L363–364 y L374–375).
- **Los que se quedan fuera:**
  - los deslizadores (volumen, zoom de cámara, bloom, HUD, brillo, etc.): el launcher aún no enseña ajustes con `slider` ([L] `src/main/config.ts` L205);
  - `power_saving`: su valor por defecto depende del procesador, y un `defaults` fijo enseñaría uno falso en la mitad de los PC;
  - el 3D estereoscópico, los trucos, los controles y `skip_launcher` (la entrada ya arranca `msr-native-direct.exe`);
  - `touch_controls` y `bottom_display`, que son para móviles y consolas de mano.

## Mods

- **Mods del juego** en `<user>\mods\game\`, una carpeta por mod, como los toman Citra y Azahar ([M] `README.md` L577–589):
  - `romfs\`, con ficheros que sustituyen o añaden;
  - `romfs_ext\`, con `.stub` para quitar un fichero y `.ips` o `.bps` para parchearlo;
  - `exheader.bin`, `code.bin`, `code.ips` o `code.bps`, también dentro de `exefs\`.
  - Un mod que cambia el código no pide compilar otra vez: esas funciones van por un intérprete (L586–588).
- **Orden y activación.** En la pestaña Mods del juego. El primero de la lista gana, y se guarda en `settings.ini` (`[game_mods]`: `order` y `disabled`) (README L585; [M] `mods.cpp` L77–97, L279 y L356).
- **La carpeta de mods de Azahar** (`%APPDATA%\Azahar\load\mods\<programa>\`) sale también en la lista, apagada hasta que se encienda (README L588–589; `mods.cpp` L227–239).
- **Randovania** (randomizer). Una semilla es un mod (README L591–616):
  - en Windows se exporta para Azahar y se enciende «Azahar's mods folder», o se elige una carpeta dentro de `mods\game`;
  - se juega desde una partida nueva;
  - su rastreador y el multiworld se conectan al juego por el puerto 42069. Desde otro equipo hace falta «Randovania from other devices» (`randovania_lan`).
- **Música.** Un mod puede cambiar la música con pistas `.ogg`, `.wav`, `.mp3` o `.flac` en `romfs\sounds\streams\music\`. El juego las convierte una vez y las guarda en `user\msr\music-cache` (README L618–643).
- **Packs de texturas** en `<user>\mods\textures\`, una carpeta por pack (README L512–573):
  - texturas con los nombres de Azahar (`tex1_WxH_HASH_FMT`, en `.png`, `.dds` o `.ktx`) y un `pack.json` opcional, así que los packs de Azahar y Citra valen tal cual (L545–554);
  - el primero de la lista gana, y el orden va en `[texture_packs]` (`mods.cpp` L77–97, L279 y L356);
  - «Dump game textures» guarda las texturas del juego en `<user>\dump\textures\<programa>\` (L562–573);
  - el README habla de un «HD Texture Pack» enlazado arriba, pero ese enlace no está (L516).
- **Comunidad.** El proyecto no enlaza ningún sitio de mods (ni GameBanana ni Thunderstore). Tiene su Discord.
- **En el launcher.** El botón Mods abre `user\mods`. La pestaña Mods es solo para Modtopia, y aquí no aplica ([L] `src/main/mods.ts` L230–253).

## Logros

- El juego no tiene. El PR #65 le propuso Recomp Achievements, y v2.5.7 no trae nada parecido: ni `RL_SESSION` ni otro canal ([M], buscado en todo el código).
- **Los pone el launcher: 23**, en español, con la lista `samus` del catálogo: habilidades 12, Metroids 5 y mejoras 6. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `profile?\common.bmssv` y, si está al lado, de `samus.bmssv`, que solo se leen (`src/main/savereaders/more.ts`, `samus`): las habilidades, los rayos, la energía Aeion, los Metroids, los tanques y la munición. Cuentan los tres perfiles.
  - El formato, de [mercury-engine-data-structures](https://github.com/randovania/mercury-engine-data-structures) (MIT) y [BMSSV.IO](https://github.com/KhaosVoid/BMSSV.IO) (BSD-3). Los nombres de cada dato van como su CRC-32.
- **Comprobado con partidas de verdad** de la consola, también completas, publicadas en GitHub por quien las hizo, y con partidas hechas a mano (`tests/logros-partidas.mjs`).

## Extras

- **Modo 3DS** (`original_3ds`, apagado). Las dos pantallas como en la consola, en 5:3, con el HUD, el mapa y los menús en la de abajo. El ratón hace de lápiz (README L356–364).
- **Presencia en Discord** (`discord_presence`, encendida). Con la app de Discord abierta, el perfil enseña la zona y los Metroids que quedan (README L350–352).
- **Informes de fallos** desde la pestaña REPORT ([M] `README.md` L645–655; `native/CMakeLists.txt` L15–18):
  - el jugador inicia sesión en GitHub con un código, en la app de GitHub del proyecto;
  - el juego sube el registro como gist y abre el issue a su nombre;
  - el token solo vive en memoria ([M] `launcher.cpp` L618);
  - lo decide el jugador dentro del juego, y el launcher no interviene.
- **Actualizador propio.** El launcher del juego busca releases nuevas en GitHub al abrirse (y mientras se juega desde el arranque directo) y ofrece «Update now». Eso sustituye los ficheros de la carpeta del juego ([M] `launcher.cpp` L1831–1850 y L2110–2137; README L150–156).
  - Con `MSR_UPDATE_URL=off` no busca nada (L2114–2115 y L2134). La entrada lo pone, para que las versiones las lleve el launcher.
  - El juego no hace caso de `RECOMPLAUNCHER=1` para eso: solo lo anota en el registro de la sesión ([M] `native/runtime/log.c` L603–620).
- **Saltar el launcher del juego** (`skip_launcher`, apagado). Con él, `msr-native.exe` juega directamente, como `msr-native-direct.exe` (README L138–148).
- **Más cosas** (README L40–68 y L340–463): estados de guardado (experimentales), trucos, 3D estereoscópico (solo con Vulkan), HUD configurable, zoom de cámara, preset para Steam Deck, mando o teclado y ratón, e iconos de botones de Xbox, PlayStation o Nintendo.

## Requisitos

- **Gráfica.** Con Vulkan 1.3 ([M] `README.md` L107; [N] v2.0), o con OpenGL 3.3 ([N] v2.5.7).
  - Con la API automática, usa Vulkan si la gráfica tiene la 1.3; si no, OpenGL, y si tampoco, Vulkan en un modo 1.1. OpenGL es para gráficas sin Vulkan, como las Intel anteriores a la 6.ª generación en Windows, o sin la 1.3 ([M] `native/README.md` L450–454; `native/CMakeLists.txt` L171–175).
  - Con OpenGL no hay HDR ni 3D estereoscópico, y FSR necesita OpenGL 4.0 (`native/README.md` L459–460; README L431–432).
  - Si no puede abrir su ventana con ninguna, sale con el código 1 y lo explica en `<user>\launcher.log` ([M] `launcher.cpp` L3481–3485).
- **Procesador** x86-64 con SSE4.2: el programa y el código nativo se compilan para x86-64-v2 ([M] `build_module.py` L180–183).
- **Memoria.** El proyecto midió, jugando a 2x con la gráfica integrada de un Ryzen, unos 1,8 GB reservados y 0,9 GB en RAM. Investigó cierres en un i3-1215U con 3,7 GB de RAM (#70) ([M] `native/README.md` L791–800).
- **Disco.** 1 GB libre para la primera compilación (README L109), más el juego: 23 MB descomprimido ([Z]).
- **Internet**, la primera vez, para descargar las herramientas (README L109–110).
- **Windows de 64 bits**, con el `curl.exe` y el `tar.exe` que traen Windows 10 y 11 (`launcher.cpp` L553). Sin `curl` no puede compilar (L1196–1197). El proyecto no da una versión mínima.
- **Mando o teclado y ratón** (README L270–294).

## Enlaces

- Discord: https://discord.gg/u5SzfU66ZJ ([M] `README.md` L5 y L27)
- Randovania (randomizer): https://randovania.org/games/samus_returns/ (README L593)
- La 1.x, sobre un emulador, en la rama `emu_ver`: https://github.com/gminustwo/msr2ds/tree/emu_ver (README L184–185). No va en la entrada.
- Donaciones, en Buy Me a Coffee (README L6). Tampoco va en la entrada.

## Issues abiertos que afectan a jugar (12 abiertos y un PR)

- **#118** (2026-12-09, Windows, zip 2.4.0). A veces el juego se congela al usar un tanque de reserva, sobre todo los de misiles y Aeion. Fue en una semilla de Randovania.
  - GitHub cuenta un comentario, pero la API no devuelve ninguno.
- **#108** (Linux): tirones. El proyecto lo da por arreglado en 2.5.7 y espera al jugador.
- **#107**: el Steam Controller nuevo necesita SDL3 fuera de Steam. Es una petición.
- **Solo Android:** #117, #116, #114, #100, #76 y #37.
- **Peticiones:** #115, #102 y #82. PR #112: turbo para los botones.
- **Problemas conocidos del README** (L90–93):
  - a veces parpadean elementos de la pantalla de abajo;
  - la primera instalación tarda más de 30 minutos en una Steam Deck o un PC lento;
  - si el programa se cierra al instalar, hay que volver a abrirlo.
- **Cerrados que importan:**
  - #42: `msr-native-direct.exe` viene en el zip desde 2.0.3;
  - #45 y #47: ver «Antivirus»;
  - #92: cierre con Mesa RADV en Linux, arreglado en 2.4.0.

## Antivirus

- **VirusTotal** (2026-12-10, buscado por el SHA-256 de GitHub, sin subir ni descargar nada): 0 de 65 antivirus marcan `msr2ds-2.5.7-windows-x64.zip`, con el último análisis de unas 10 horas antes. https://www.virustotal.com/gui/file/82b26c3f260ca53b7fe6851b4a0686ed5b7d278d51a8931f01c30224a4bc58b6
- **#45** (2026-11-07, cerrado el mismo día), «The build failed» ([I] #45).
  - El jugador puso una captura (no se ha visto) y dijo que había probado varias versiones.
  - Lo cerró él mismo: su antivirus había bloqueado la compilación, y después pudo compilar.
  - No dice qué antivirus, qué fichero ni qué versión.
  - En #47, otro jugador lo resume como que el antivirus bloqueó la descarga de Python, pero #45 no lo dice.
- **#47** (2026-11-08, cerrado el 2026-11-14), «Python could not be unpacked» en 2.0.4 ([I] #47). **No es de antivirus:**
  - el jugador miró el historial de Windows Defender y no había nada;
  - el proyecto lo achacó al `tar.exe` de Windows, que lee los argumentos en la página de códigos del sistema;
  - 2.0.6 lo reintenta con `Expand-Archive` ([M] `launcher.cpp` L1226–1238).
- **En el código.** Cuando Zig sale con el código 5 (acceso denegado), los ficheros se compilan otra vez. El comentario lo achaca, con un «probablemente», a un antivirus que retiene un fichero recién hecho ([M] `build_module.py` L391–392). Es una suposición del proyecto, no una detección.
- **Búsqueda.** Issues abiertos y cerrados con virus, antivirus, defender, trojan, smartscreen, «smart app control», malware, virustotal y quarantine, y con nombres de antivirus.
  - Solo salen #45 y #47. #52 y #5 coinciden en una palabra, pero no van de eso.
  - Ni el README, ni la documentación, ni las notas de las releases hablan de antivirus o SmartScreen.
- **Sin aviso** (2026-12-10). VirusTotal sale limpio, y #45 no dice qué antivirus ni qué fichero. Lo que se bloqueó fue la compilación en el PC del jugador, con lo que el juego descarga y genera, no un fichero de la release. Sin esos datos no se puede escribir un motivo con hechos comprobables (`CLAUDE.md`, «Antivirus»). Si alguien cuenta una detección concreta, lleva aviso, aunque el proyecto la llame error.

## Qué debe hacer el launcher

1. **Entrada del catálogo** (`catalog/catalog.json`). El zip no trae `recomplauncher.json`, así que su `manifest` hace de manifiesto entero:
   ```json
   {
     "id": "msr2ds",
     "name": "Metroid: Samus Returns",
     "project": "msr2ds",
     "repo": "gminustwo/msr2ds",
     "console": "3ds",
     "description": "Metroid: Samus Returns de 3DS como juego nativo de PC, compilado en tu equipo a partir de tu copia: una sola pantalla, panorámico y ultrapanorámico, hasta 144 fps, HDR, modo 3DS opcional, packs de texturas y mods.",
     "requires": "Tu copia descifrada de Metroid: Samus Returns para 3DS, de Estados Unidos, Europa o Japón: un .3ds, .cci o .cxi, o comprimida por Azahar (.zcci o .zcxi). Las cifradas no valen. La primera vez, «Jugar» abre el launcher del propio juego: elige tu copia en «Game file» y pulsa «Build the native code». Tarda unos minutos y necesita internet: descarga unos 105 MB de herramientas (Python, Zig y capstone) de python.org, ziglang.org y PyPI. El juego lee la copia desde donde está: no la muevas. Gráfica con Vulkan 1.3 u OpenGL 3.3, procesador con SSE4.2 y 1 GB libre.",
     "tags": ["Pantalla única", "Panorámico", "Ultrapanorámico", "Hasta 144 fps", "HDR", "Texturas HD", "Mods", "Randomizer"],
     "asset": "^.+-windows-x64\\.zip$",
     "releaseTag": "^v?([2-9]|[1-9]\\d+)\\.",
     "exe": ["msr-native-direct.exe", "msr-native.exe"],
     "saves": ["{install}/user/native-save/savedata", "{local}/msr-native/user/native-save/savedata"],
     "links": [
       { "label": "Discord", "url": "https://discord.gg/u5SzfU66ZJ" },
       { "label": "Randovania (randomizer)", "url": "https://randovania.org/games/samus_returns/" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-msr2ds-cover-7e8941fd.jpg",
       "hero": "https://recomplauncher.com/media/pc-msr2ds-hero_web-433e0345.jpg",
       "logo": "https://recomplauncher.com/media/pc-msr2ds-logo-a97e3fd6.png",
       "icon": "https://recomplauncher.com/media/pc-msr2ds-icon-bff4f38a.png"
     },
     "manifest": {
       "start": { "env": { "MSR_UPDATE_URL": "off" } },
       "folders": {
         "user": [
           { "path": "{install}/user", "if": "{install}/user" },
           { "path": "{local}/msr-native/user", "if": "{local}/msr-native/user" },
           { "path": "{install}/user" }
         ],
         "saves": [
           { "path": "{install}/user/native-save/savedata", "if": "{install}/user" },
           { "path": "{local}/msr-native/user/native-save/savedata", "if": "{local}/msr-native/user" },
           { "path": "{install}/user/native-save/savedata" }
         ],
         "mods": [
           { "path": "{install}/user/mods", "if": "{install}/user" },
           { "path": "{local}/msr-native/user/mods", "if": "{local}/msr-native/user" },
           { "path": "{install}/user/mods" }
         ],
         "logs": [
           { "path": "{install}/user/logs", "if": "{install}/user" },
           { "path": "{local}/msr-native/user/logs", "if": "{local}/msr-native/user" },
           { "path": "{install}/user/logs" }
         ]
       },
       "exit_codes": {
         "1": "msr2ds no ha podido abrirse: no encontró una gráfica con Vulkan u OpenGL 3.3 (el motivo está en launcher.log, en su carpeta «Datos de usuario») o no pudo arrancar msr-native.exe."
       },
       "config": [
         {
           "id": "main",
           "format": "ini",
           "file": [
             { "path": "{install}/user/msr/settings.ini", "if": "{install}/user" },
             { "path": "{local}/msr-native/user/msr/settings.ini", "if": "{local}/msr-native/user" },
             { "path": "{install}/user/msr/settings.ini" }
           ]
         }
       ],
       "settings": [
         {
           "id": "resolution",
           "label": "Resolución interna",
           "in": "main",
           "group": "Gráficos",
           "help": "Empieza en 4x (960p); 9x es 4K. Si la gráfica no llega, bájala.",
           "defaults": { "native/resolution": "4" },
           "choices": [
             { "label": "Como la ventana", "set": { "native/resolution": "0" } },
             { "label": "1x (240p)", "set": { "native/resolution": "1" } },
             { "label": "2x (480p)", "set": { "native/resolution": "2" } },
             { "label": "3x (720p)", "set": { "native/resolution": "3" } },
             { "label": "4x (960p)", "set": { "native/resolution": "4" } },
             { "label": "5x (1200p)", "set": { "native/resolution": "5" } },
             { "label": "6x (1440p)", "set": { "native/resolution": "6" } },
             { "label": "7x (1680p)", "set": { "native/resolution": "7" } },
             { "label": "8x (1920p)", "set": { "native/resolution": "8" } },
             { "label": "9x (2160p, 4K)", "set": { "native/resolution": "9" } },
             { "label": "10x (2400p)", "set": { "native/resolution": "10" } }
           ]
         },
         {
           "id": "frame_rate",
           "label": "Fotogramas por segundo",
           "in": "main",
           "group": "Gráficos",
           "help": "El juego va a la misma velocidad con cualquiera. Por encima de 60 hace falta una pantalla que llegue a esa frecuencia.",
           "defaults": { "General/frame_rate": "60" },
           "choices": [
             { "label": "30 (como la consola)", "set": { "General/frame_rate": "30" } },
             { "label": "60", "set": { "General/frame_rate": "60" } },
             { "label": "90", "set": { "General/frame_rate": "90" } },
             { "label": "120", "set": { "General/frame_rate": "120" } },
             { "label": "144", "set": { "General/frame_rate": "144" } }
           ]
         },
         {
           "id": "filter",
           "label": "Escalado",
           "in": "main",
           "group": "Gráficos",
           "help": "Lineal es más ligero para gráficas viejas en pantallas grandes.",
           "defaults": { "native/filter": "fsr" },
           "choices": [
             { "label": "FSR 1", "set": { "native/filter": "fsr" } },
             { "label": "Lineal", "set": { "native/filter": "linear" } }
           ]
         },
         {
           "id": "aniso",
           "label": "Filtrado anisótropo",
           "in": "main",
           "group": "Gráficos",
           "defaults": { "native/aniso": "1" },
           "choices": [
             { "label": "No", "set": { "native/aniso": "1" } },
             { "label": "2x", "set": { "native/aniso": "2" } },
             { "label": "4x", "set": { "native/aniso": "4" } },
             { "label": "8x", "set": { "native/aniso": "8" } },
             { "label": "16x", "set": { "native/aniso": "16" } }
           ]
         },
         {
           "id": "fxaa",
           "label": "Antialiasing (FXAA)",
           "in": "main",
           "group": "Gráficos",
           "defaults": { "General/fxaa": "false" },
           "choices": [{ "label": "No", "set": { "General/fxaa": "false" } }, { "label": "Sí", "set": { "General/fxaa": "true" } }]
         },
         {
           "id": "hdr",
           "label": "HDR",
           "in": "main",
           "group": "Gráficos",
           "help": "Con «Usar HDR» encendido en la configuración de pantalla de Windows. Con OpenGL no hay HDR.",
           "defaults": { "General/hdr": "false" },
           "choices": [{ "label": "No", "set": { "General/hdr": "false" } }, { "label": "Sí", "set": { "General/hdr": "true" } }]
         },
         {
           "id": "vsync",
           "label": "Sincronización vertical",
           "in": "main",
           "group": "Gráficos",
           "defaults": { "native/vsync": "true" },
           "choices": [{ "label": "Sí", "set": { "native/vsync": "true" } }, { "label": "No", "set": { "native/vsync": "false" } }]
         },
         {
           "id": "renderer",
           "label": "API gráfica",
           "in": "main",
           "group": "Gráficos",
           "help": "Automática usa Vulkan si la gráfica tiene Vulkan 1.3 y, si no, OpenGL 3.3. Con OpenGL no hay HDR ni 3D estereoscópico. Cuenta desde el siguiente arranque.",
           "defaults": { "native/renderer": "auto" },
           "choices": [
             { "label": "Automática", "set": { "native/renderer": "auto" } },
             { "label": "Vulkan", "set": { "native/renderer": "vulkan" } },
             { "label": "OpenGL", "set": { "native/renderer": "opengl" } }
           ]
         },
         {
           "id": "texture_detail",
           "label": "Tamaño de los packs de texturas",
           "in": "main",
           "group": "Gráficos",
           "advanced": true,
           "help": "Para gráficas con 2 GB o menos, o que comparten la memoria del PC. Nunca baja del tamaño de las texturas del juego. Cuenta desde el siguiente arranque.",
           "defaults": { "native/texture_detail": "1" },
           "choices": [
             { "label": "Entero", "set": { "native/texture_detail": "1" } },
             { "label": "La mitad", "set": { "native/texture_detail": "2" } },
             { "label": "Un cuarto", "set": { "native/texture_detail": "4" } }
           ]
         },
         {
           "id": "only_3ds_view",
           "label": "Dibujar solo la vista de la 3DS",
           "in": "main",
           "group": "Gráficos",
           "advanced": true,
           "help": "Para PC lentos. Con el panorámico, el ultrapanorámico o la cámara alejada, el juego dibuja solo lo que enseñaría la pantalla de la 3DS, y lo de los bordes aparece al entrar en ella. Cambia al momento.",
           "defaults": { "General/wide_culling": "true" },
           "choices": [
             { "label": "No", "set": { "General/wide_culling": "true" } },
             { "label": "Sí", "set": { "General/wide_culling": "false" } }
           ]
         },
         {
           "id": "fullscreen",
           "label": "Pantalla completa",
           "in": "main",
           "group": "Pantalla",
           "help": "Sin bordes. Dentro del juego se cambia con F11.",
           "defaults": { "native/fullscreen": "false" },
           "choices": [
             { "label": "No", "set": { "native/fullscreen": "false" } },
             { "label": "Sí", "set": { "native/fullscreen": "true" } }
           ]
         },
         {
           "id": "widescreen",
           "label": "Panorámico (16:9)",
           "in": "main",
           "group": "Pantalla",
           "help": "Enseña más nivel a los lados. Apagado, se ve lo mismo que en la consola.",
           "when": { "General/aspect_4_3": "false", "General/original_3ds": "false" },
           "defaults": { "General/widescreen": "true" },
           "choices": [
             { "label": "Sí", "set": { "General/widescreen": "true" } },
             { "label": "No", "set": { "General/widescreen": "false" } }
           ]
         },
         {
           "id": "ultrawide",
           "label": "Ultrapanorámico (hasta 32:9)",
           "in": "main",
           "group": "Pantalla",
           "help": "Llena una ventana más ancha que 16:9. Solo con el panorámico.",
           "when": { "General/widescreen": "true", "General/aspect_4_3": "false", "General/original_3ds": "false" },
           "defaults": { "General/ultrawide": "true" },
           "choices": [
             { "label": "Sí", "set": { "General/ultrawide": "true" } },
             { "label": "No", "set": { "General/ultrawide": "false" } }
           ]
         },
         {
           "id": "aspect_4_3",
           "label": "Modo 4:3",
           "in": "main",
           "group": "Pantalla",
           "help": "Una vista 4:3 con más nivel arriba y abajo, para pantallas 4:3. Mientras está encendido, el panorámico espera.",
           "when": { "General/original_3ds": "false" },
           "defaults": { "General/aspect_4_3": "false" },
           "choices": [
             { "label": "No", "set": { "General/aspect_4_3": "false" } },
             { "label": "Sí", "set": { "General/aspect_4_3": "true" } }
           ]
         },
         {
           "id": "original_3ds",
           "label": "Modo 3DS (las dos pantallas)",
           "in": "main",
           "group": "Pantalla",
           "help": "Las dos pantallas como en la consola, en 5:3, con el HUD, el mapa y los menús del juego en la de abajo. El ratón hace de lápiz. Cuenta desde el siguiente arranque.",
           "defaults": { "General/original_3ds": "false" },
           "choices": [
             { "label": "No", "set": { "General/original_3ds": "false" } },
             { "label": "Sí", "set": { "General/original_3ds": "true" } }
           ]
         },
         {
           "id": "show_fps",
           "label": "Contador de FPS",
           "in": "main",
           "group": "Pantalla",
           "defaults": { "General/show_fps": "false" },
           "choices": [
             { "label": "No", "set": { "General/show_fps": "false" } },
             { "label": "Sí", "set": { "General/show_fps": "true" } }
           ]
         },
         {
           "id": "language",
           "label": "Idioma",
           "in": "main",
           "group": "Juego",
           "help": "Alemán, italiano y neerlandés ponen la consola en la región de Europa, que el juego necesita para ellos. Con la copia japonesa, el juego va en japonés.",
           "defaults": { "General/language": "1" },
           "choices": [
             { "label": "English", "set": { "General/language": "1" } },
             { "label": "Français", "set": { "General/language": "2" } },
             { "label": "Español", "set": { "General/language": "5" } },
             { "label": "Deutsch", "set": { "General/language": "3" } },
             { "label": "Italiano", "set": { "General/language": "4" } },
             { "label": "Nederlands", "set": { "General/language": "8" } }
           ]
         },
         {
           "id": "discord_presence",
           "label": "Presencia en Discord",
           "in": "main",
           "group": "Juego",
           "help": "Con la app de Discord abierta en el PC, tu perfil enseña que juegas, la zona y los Metroids que quedan.",
           "defaults": { "General/discord_presence": "true" },
           "choices": [
             { "label": "Sí", "set": { "General/discord_presence": "true" } },
             { "label": "No", "set": { "General/discord_presence": "false" } }
           ]
         },
         {
           "id": "unlock_hard_mode",
           "label": "Modo Difícil desde el principio",
           "in": "main",
           "group": "Extras",
           "help": "Una partida nueva ofrece Normal, Difícil y Fusion. Apagado, Difícil solo sale tras terminar el juego.",
           "defaults": { "General/unlock_hard_mode": "true" },
           "choices": [
             { "label": "Sí", "set": { "General/unlock_hard_mode": "true" } },
             { "label": "No", "set": { "General/unlock_hard_mode": "false" } }
           ]
         },
         {
           "id": "unlock_fusion_mode",
           "label": "Modo Fusion sin amiibo",
           "in": "main",
           "group": "Extras",
           "defaults": { "General/unlock_fusion_mode": "true" },
           "choices": [
             { "label": "Sí", "set": { "General/unlock_fusion_mode": "true" } },
             { "label": "No", "set": { "General/unlock_fusion_mode": "false" } }
           ]
         },
         {
           "id": "unlock_galleries",
           "label": "Galerías de amiibo",
           "in": "main",
           "group": "Extras",
           "help": "En cualquier partida, Opciones > Galería enseña el arte de Metroid II, el arte conceptual y la música.",
           "defaults": { "General/unlock_galleries": "true" },
           "choices": [
             { "label": "Sí", "set": { "General/unlock_galleries": "true" } },
             { "label": "No", "set": { "General/unlock_galleries": "false" } }
           ]
         },
         {
           "id": "fusion_suit",
           "label": "Traje de Fusion en cualquier dificultad",
           "in": "main",
           "group": "Extras",
           "help": "Normal y Difícil mantienen su daño. Con una semilla de Randovania se queda apagado.",
           "defaults": { "General/fusion_suit": "false" },
           "choices": [
             { "label": "No", "set": { "General/fusion_suit": "false" } },
             { "label": "Sí", "set": { "General/fusion_suit": "true" } }
           ]
         }
       ],
       "actions": [
         {
           "id": "launcher",
           "label": "Launcher del juego",
           "help": "Su propia ventana: elegir otra copia, volver a compilar el código nativo, ajustes, mods, packs de texturas, trucos e informes de fallos.",
           "run": { "program": "msr-native.exe", "args": ["--launcher"] }
         }
       ]
     }
   }
   ```
   - **`asset`.** Coge cualquier fichero que acabe en `-windows-x64.zip`, la misma regla que el actualizador del juego. Así sigue valiendo si un día se sube con el nombre del paquete (`msr-native-…`).
   - **`releaseTag`** deja fuera la serie 1.x (v1.0, v1.1.0-pre y v1.1.1-pre). Es otro programa, sobre un emulador, que esta entrada no describe.
     - Acepta `v2.…` a `v9.…`, `v10.…` y siguientes, también sin la «v».
     - Con él, `latestRelease` mira 50 releases y no 15 ([L] `src/main/releases.ts` L85–106; `src/main/assetpick.ts` L19–32, `releasesOfEntry`). Ayuda aquí: el proyecto ya publicó seis seguidas solo para Android, y con 15 bastarían quince seguidas sin Windows para que el launcher no viera la última con zip.
     - Las de solo Android o solo Mac llevan etiquetas `v2.…`, así que el filtro no las separa. No hace falta: `pickAssetDetail` no elige ni el `.apk` ni el zip de macOS, y esas releases se saltan.
     - Simulado con Node, con `assetpick.ts` y las 25 releases reales:
       - la última es v2.5.7, con `msr2ds-2.5.7-windows-x64.zip`;
       - en Versiones salen de v2.5.7 a v2.0 (v2.5.1 a v2.5.6 y v2.0.1, sin fichero de Windows);
       - la 1.x queda fuera.
   - **`exe`.**
     - Primero `msr-native-direct.exe`: si todo está listo, juega directamente; si no, abre el launcher del juego (ver «Preparación»).
     - `msr-native.exe` queda detrás por si falta el otro: sin argumentos abre el launcher del juego.
     - Todos los procesos son de la carpeta del juego, así que el launcher sabe cuándo acaba la sesión.
   - **`saves`**, igual que el manifiesto del repositorio. Si un día el zip lo trae, las copias no cambian de forma.
   - **`start.env`: `MSR_UPDATE_URL=off`.** Apaga el actualizador del juego, también en la acción, porque el launcher pasa `start.env` a todo ([L] `src/main/launcher.ts` L267–277). Llega a todos los procesos (ver «Extras»).
   - **`folders` y `config`** siguen la regla del juego:
     - `{install}\user` si existe;
     - si no, `%LOCALAPPDATA%\msr-native\user` si existe;
     - si no, `{install}\user`, que es la que elige el juego la primera vez, si se puede escribir en ella.
     - El botón «Partidas» abre siempre la primera entrada de `saves` ([L] `src/main/ipc.ts` L188–192).
   - **`settings`**: 22 ajustes de `[General]` y `[native]`, con sus claves y valores reales (ver «Ajustes»).
     - No hay `power_saving`: depende del procesador.
     - Los `when` cuentan con los `defaults` de los demás ajustes cuando la clave aún no está en el fichero ([L] `src/main/config.ts` L200–229).
   - **`actions`**: «Launcher del juego» abre `msr-native.exe --launcher`, para elegir otra copia, compilar otra vez, los mods y los informes de fallos.
   - **`exit_codes`** solo explica el 1. Ese código sale si el juego no puede abrir su ventana o si `msr-native-direct.exe` no puede arrancar `msr-native.exe` (`launcher.cpp` L3481–3485; `direct.c` L26–32).
   - **Sin `prepare` ni `inputs`.** No hay modo sin ventana para compilar ni forma de pasarle la copia. La primera vez, «Jugar» abre el launcher del juego, y el jugador hace allí los dos pasos.
   - **Comprobado:**
     - con `tsc`, contra `CatalogEntry`;
     - con `mergeManifest`, sin manifiesto del juego: quedan los 22 ajustes, la acción, la configuración, las cuatro carpetas y `start.env`.
2. **Compilar desde el launcher, con su barra** (prioridad media). Hay dos caminos:
   - **Pedírselo al proyecto:** un `--prepare` sin ventana que imprima `progress <0..1> <texto>` y salga con 0, y un `--game <ruta>`. Ya se lo propuso el PR #65.
   - **Hacerlo el launcher:** descargar el kit y lanzar `build_module.py` traduciendo `@step` y `@progress`. Supondría que el launcher descarga Python y Zig, y habría que seguir cada cambio de versión del kit (`KitVersion`, `launcher.cpp` L498). No se recomienda.
3. **Pasar la copia elegida** (prioridad media). Hoy no se puede: el juego no tiene `--game`, y `MSR_DUMP` solo llega al proceso del juego, no al launcher que decide si está listo ([M] `main.c` L936; `launcher.cpp` L3600–3611).
   - Escribir `user\msr\game-path.txt` haría falta una capacidad nueva del manifiesto, porque no es INI, TOML ni JSON.
4. **Aviso de antivirus** (si se decide; ver «Antivirus»).

## App Android (candidata, solo nota)

- La release trae `msr2ds-2.5.7-android-arm64.apk` (5 245 723 bytes, sha256 `5c05a59d5a249d544b31edbfd29a01c0428cea2078b736bf92678ccb3aba9487`).
- Según [RL]:
  - paquete `io.github.gminustwo.msrnative`, versión 2.5.7 (versionCode 20507);
  - SDK mínimo 29 (Android 10), solo `arm64-v8a`;
  - firma `328ac3958227b8e15aa187e61305f2bcd87650602c4ba6a230767c9fbc771ac6`.
- **Firma.** Va firmada con una clave de depuración y no se actualiza sola ([N] v2.5.7). Las notas dicen que instala encima de las 2.5.x, pero no se ha comprobado que la firma sea la misma en todas.
- **Aviso del proyecto.** Una versión que se firme después con una clave propia no se instalará encima: habrá que desinstalar antes, y eso borra su carpeta de usuario, con la copia del juego, el código nativo y las partidas ([N] v2.0.2).
- **Necesita el PC.** El código nativo del móvil no se compila en el móvil: lo hace el launcher del PC con «Build for Android», y se copia al móvil por USB, con la copia del juego ([M] `launcher.cpp` L25–29; [N] v2.0.2 y v2.5.7).
- **Requisitos.** Las notas piden Vulkan 1.1; el `README.txt` del zip, Vulkan 1.3.
- **Partidas.** Viven en `Android/data/io.github.gminustwo.msrnative/files/user` (README L252–253), es decir, en `{data}`. No se pueden compartir con el PC (`crossSave` solo va en `{storage}`).
- **Releases de solo Android:** de v2.5.1 a v2.5.6.
- Falta la inspección con `--android`.

## Prueba en una copia aislada (paso 6)

**Hecha (2026-12-10).** Instalado de verdad en una carpeta de prueba, sin abrir el juego:
- se descarga `msr2ds-2.5.7-windows-x64.zip`, con su SHA-256, y sus 18 ficheros quedan en la raíz;
- la ficha:
  - no ofrece «Preparar de nuevo»;
  - tiene la acción «Launcher del juego»;
  - lleva las dos rutas de partidas;
  - en «Versiones» van de la v2.5.7 a la v2.0, sin la serie 1.x. Las releases solo de Android o de Mac salen sin fichero.
- Un ajuste de `[native]` («Escalado» a Lineal) se escribió en `{install}\user\msr\settings.ini`, como `[native] filter=linear`. Antes se comprobó que `%LOCALAPPDATA%\msr-native` no existe en este PC, y sigue sin existir.

Del plan de abajo se ha hecho «Instalar», «Versiones» y un ajuste de `[native]`. Lo demás sigue pendiente: pide abrir el juego, y en la prueba no se ejecuta lo descargado.

- **Instalar.** Elige `msr2ds-2.5.7-windows-x64.zip`, comprueba el SHA-256 de GitHub, quita la carpeta raíz y deja `msr-native.exe` y `msr-native-direct.exe` en la carpeta del juego.
- **Versiones.** No sale la 1.x. De v2.5.1 a v2.5.6 y v2.0.1 salen sin fichero de Windows.
- **Primer «Jugar»:**
  - abre el launcher del juego, porque no hay copia;
  - no ofrece «Update now» (`MSR_UPDATE_URL=off`);
  - crea `user\` en la carpeta del juego.
  - No hace falta compilar: basta con ver que se abre y cerrarlo, sin copia.
- **Ajustes.**
  - Cambiados antes del primer arranque, crean `user\msr\settings.ini` en la carpeta del juego, con `[General]` y `[native]`.
  - Después de que el juego guarde, el launcher sigue leyendo los valores bien.
- **Partidas.** Con ficheros falsos en `user\native-save\savedata\profile0`, la copia los lleva. El botón «Partidas» abre esa carpeta.
- **Herramientas.** «Launcher del juego» abre su ventana, y la sesión acaba al cerrarla.
- **Código de salida 1.** Sin gráfica válida no se puede forzar en una prueba normal: se queda sin probar.
- `recompdata\` aparece en la carpeta del juego y el juego no la usa.

## Qué hace ya el launcher y qué falta

Con la entrada del catálogo (probada en parte; ver el paso 6):

- **Instalar y actualizar** desde las releases:
  - comprueba el SHA-256 de GitHub;
  - quita la carpeta raíz;
  - conserva `user\`, que el zip no trae.
- **Jugar** con `msr-native-direct.exe`, con el actualizador del juego apagado.
- **Versiones** sin la serie 1.x (`releaseTag`).
- **Copias de la partida** (`savedata`), igual que el manifiesto del repositorio. Sin el estado rápido, el código nativo ni el kit.
- **Ajustes:** 22, de vídeo, pantalla, juego y extras.
- **Carpetas** de usuario, partidas, mods y registros, con la variante de `%LOCALAPPDATA%`.
- **Acción** «Launcher del juego».
- **Logros**, con la lista del launcher y lo que dicen las partidas (ver «Logros»).
- **Sin pestaña Mods:** sus mods no son de Modtopia, lo único que lleva esa pestaña ([L] `src/main/mods.ts`).

Falta:

- **Terminar la prueba en una copia aislada** (prioridad alta, paso 6): el primer «Jugar», un ajuste de `[General]`, las partidas y «Launcher del juego».
- **Compilar desde el launcher, con barra de progreso** (prioridad media).
  - Motivo: hoy la compilación se hace en la ventana del juego, sin que el launcher la vea.
  - Depende del proyecto (un `--prepare`). Ver «Qué debe hacer el launcher», punto 2.
- **Pasar la copia elegida** (prioridad media). Depende de un `--game` del proyecto o de que el manifiesto pueda escribir `game-path.txt`.
- **Big picture** (prioridad media).
  - El primer arranque pide la copia con «Browse…» del juego o escribiendo la ruta, y con solo un mando puede no ser cómodo.
  - Además, el juego no lee `RECOMPLAUNCHER_MODE`: para ir a pantalla completa hay que tener puesto su ajuste «Pantalla completa».
- **Deslizadores** (prioridad baja): volumen, zoom de cámara, bloom, HUD, brillo… cuando el launcher enseñe `slider`.
- **Ahorro de energía** (prioridad baja): `power_saving`. Su valor por defecto sale del procesador, y haría falta un `defaults` que lo calcule.
- **Orden de mods y packs** (prioridad baja): `[game_mods]` y `[texture_packs]` son listas, y el launcher no sabe editarlas.
- **Fijar `user\` con `MSR_NATIVE_HOME={install}`** (prioridad baja).
  - Hoy, si queda un `%LOCALAPPDATA%\msr-native\user` de otra copia, el launcher lo cogería hasta el primer arranque.
  - Con la variable, el juego y el launcher irían siempre a la carpeta del juego. Pero si ahí no se pudiera escribir, el juego no tendría a dónde ir.
- **Pedir al proyecto** (prioridad baja) que su actualizador no actúe con `RECOMPLAUNCHER=1`. Así no haría falta `MSR_UPDATE_URL`.
- **El actualizador del juego fuera del launcher** (prioridad baja). Si el jugador abre `msr-native.exe` por su cuenta, el juego puede actualizarse solo, y el launcher seguiría creyendo que tiene la versión anterior.
- **Inspeccionar el APK para el catálogo Android** (prioridad baja). Ver «App Android».

## No comprobado

- La captura de #45, ni qué antivirus era.
- No se ha ejecutado nada de la release: ni el juego ni la compilación.
  - Tampoco se ha descargado el zip entero.
  - No se sabe cuánto tarda ni cuánto ocupa de verdad: ni `msr_aot.dll`, ni el kit, ni la caché de Zig.
- La versión mínima de Windows.
- Si el juego escribe algo en `native-save\extdata` o en `sdmc`. El README y su sincronización solo cuentan `savedata`.
- Qué pasa con una copia que lleve una actualización del juego. Se deduce del SHA-256 del `.code`, pero no se ha probado.
- Que se pueda escribir siempre en `{install}\user`, por ejemplo con el acceso controlado a carpetas de Windows.
- El comentario de #118, que la API no devuelve.
- El enlace al «HD Texture Pack» que el README da por puesto.
- Del APK: si la firma es la misma en todas las releases, sus permisos y sus ficheros (falta `--android`).

## Linux

- Inspeccionado para Linux: 2026-12-18 · Release mirada: `v2.5.8` (2026-12-12) · Modo: **native** (la release trae un AppImage de Linux x86_64, y el launcher ya lo elige solo).
- Fuentes abreviadas: **[M]** gminustwo/msr2ds en `v2.5.8` (`01f49fa`); **[N]** las notas de las releases v2.5.7 y v2.5.8; **[R]** la inspección automática para Linux (`inspect-repo.mjs --linux`, su `report.md`); **[I]** los issues, leídos el 2026-12-18; **[L]** este launcher. «L…» son líneas. (Más arriba, [M] es la v2.5.7.)
- El AppImage no se ha descargado ni abierto. Lo que lleva sale del script que lo hace, [M] `tools/package/appimage.sh`, y del código.
- `main` lleva 7 commits más que la v2.5.8: las tablas de iluminación, un hilo propio para los comandos gráficos con 4 núcleos o menos, las etiquetas de prueba «2.5.8a» y «2.5.8b» y un workflow que filtra comentarios (`gh api repos/gminustwo/msr2ds/compare/v2.5.8...main`). No cambian nada de la entrada `linux`.

### Fichero

- La v2.5.8 trae `msr2ds-2.5.8-x86_64.AppImage` (4 585 976 bytes, sha256 `6975176e1cd90b72f473b4fd9704d0dbd7da921a5c8161f939961567b5c47fa4` según GitHub) y `msr2ds-2.5.8-aarch64.AppImage` [R]. No hay `.tar.*` ni zip de Linux.
- 19 releases traen AppImage. De la v2.5.1 a la v2.5.6 solo salió el APK de Android [R].
- **El launcher elige el de x86_64, y es el bueno:** un AppImage vale 10 y «x86_64» suma 2; el de ARM64 se descarta en un PC x86-64 [L] `src/main/platformcore.ts` L100–146. No hace falta `linux.asset`.
- El `releaseTag` del PC (`^v?([2-9]|[1-9]\d+)\.`) también deja fuera la serie 1.x en Linux: se aplica antes de elegir el fichero [L] `src/main/releases.ts` L150–160.
- No lo hace una CI (en la v2.5.8 no hay `.github/workflows`): el autor lo compila en WSL, con Ubuntu 24.04 y linuxdeploy [M] `tools/package/appimage.sh` L1–11 y L62–68; `README.md` L746–756.
- El script lo llama `msr-native-<versión>-<arch>.AppImage` [M] `appimage.sh` L63, y la release lo sube como `msr2ds-…`. El actualizador del juego solo mira el final, `-x86_64.AppImage` [M] `README.md` L801–808.

### Qué trae y qué se abre

- El AppImage lleva [M] `appimage.sh` L8–11 y L30–68:
  - el programa, `usr/bin/msr-native`, que es a la vez el launcher del juego y el juego;
  - el recompilador (`usr/share/msr-native/recomp/`, en Python), que hace el código nativo con la copia del jugador;
  - el `.desktop`, el icono y las licencias. Nada del juego;
  - las bibliotecas que reúne linuxdeploy, salvo el cargador de Vulkan. glibc, X11, Wayland y el sonido son los del sistema.
- No trae `recomplauncher.json`: el script no copia el del repositorio, y el launcher solo lee el de `{install}` [L] `src/main/manifest.ts` L19–29. Vale el `manifest` del catálogo, con `linux.manifest`.
- **Qué se abre.** El `start` del catálogo no nombra programa (solo `env`), y su `exe` (`msr-native-direct.exe`, `msr-native.exe`) no cuenta en Linux. Así que el launcher busca, encuentra el AppImage y lo abre [L] `src/main/launcher.ts` L254–261; `manifest.ts` L205–225.
  - **Sin argumentos** abre el launcher del juego, o el juego si el jugador encendió «Skip the launcher» [M] `native/runtime/main.c` L938; `native/runtime/msr/launcher.cpp` L3757–3768.
  - **Con `--direct`** juega directamente, como `msr-native-direct.exe` en Windows. Si falta la copia o el código nativo, si hay una versión nueva o si el juego se cierra con error, abre el launcher del juego [M] `main.c` L940; `launcher.cpp` L3648–3692 y L3770–3776; `README.md` L139–148. `linux.manifest` se lo pone en `start.args`.
  - `--direct` tiene que ir solo (`argc == 2`) [M] `main.c` L938–940. Con otro argumento («Argumentos extra» de la ficha), el programa no lo reconoce y sale con 2 [M] `main.c` L954–974. Antes crea `user/logs` en la carpeta en que se abre, que es `{install}` [M] `main.c` L942; `native/runtime/log.c` L312–327 y L393–397; [L] `launcher.ts` L269–272 y L288. Eso lo pasa a modo portátil (ver «Partidas»).
- **El `msr-native-direct.sh`.** Con el código nativo listo, el juego escribe junto al AppImage (la carpeta de `$APPIMAGE`) un `msr-native-direct.sh` que hace `exec '<nombre del AppImage>' --direct`. Lo reescribe cada vez que se abre, si ha cambiado [M] `launcher.cpp` L754–779, L2917–2940 y L2958–3038. El README lo propone para el modo juego de Steam [M] `README.md` L162–168.
  - Desde entonces, la búsqueda encuentra dos programas, el AppImage y el `.sh`. El launcher pregunta cuál abrir y lo recuerda [L] `launcher.ts` L257–260; `src/renderer/src/components/Dialogs.tsx` L469–500; `src/main/ipc.ts` L306–308.
  - Al actualizar, el launcher pone el AppImage nuevo, con la versión en el nombre, y borra el anterior [L] `src/main/installer.ts` L133–136 y L155–156. Pero no olvida el programa elegido [L] `installer.ts` L160–169; `launcher.ts` L254:
    - si se eligió el AppImage, ya no existe, y «Jugar» da error;
    - si se eligió el `.sh`, apunta al AppImage borrado hasta que el juego lo reescriba, y eso solo pasa cuando el juego se abre. Falla sin aviso: el launcher solo explica los códigos de `exit_codes` [L] `launcher.ts` L162–196.
  - `linux.exe` no lo arregla: lleva nombres exactos, y el del AppImage cambia con cada versión [L] `manifest.ts` L174–182. Ver «Falta».

### Preparación

- **La hace el launcher del propio juego, como en Windows** (ver «Preparación», más arriba). En su pestaña Game se elige la copia, con «Browse...» o escribiendo la ruta, y se pulsa «Build the native code» [M] `README.md` L128–132; `launcher.cpp` L1–8.
- Con `--direct`, si falta la copia o el código nativo, se abre ese launcher [M] `launcher.cpp` L3648–3659. «Jugar» la primera vez lleva a él, igual que en Windows.
- En Linux [M] `launcher.cpp` L538–562, L1145–1159 y L1182–1300:
  - usa el Python 3 del sistema (3.8 o más nuevo, con `lzma`, `zipfile`, `tarfile` y `concurrent.futures`). Si no lo hay, descarga Python 3.12 (python-build-standalone);
  - descarga Zig 0.15.2 (53,7 MB) y capstone 5.0.9 (1,5 MB), comprobados con su SHA-256, en `user/msr/recomp-kit/`;
  - descarga con el `curl` del sistema y descomprime con su `tar`.
- El código nativo se compila para glibc 2.28 y x86-64-v2 (SSE4.2), y las cachés de Zig van al kit [M] `tools/msr/recomp/build_module.py` L175–183.
- **Cuánto tarda:** «unos minutos» [M] `README.md` L130–131; en la Steam Deck o en equipos lentos, más de media hora (L91–93).
- **El cuadro para elegir la copia** necesita `zenity` o `kdialog`. Sin ellos, se escribe la ruta [M] `launcher.cpp` L1365–1374 y L1422–1491; `README.md` L128–129.
- No hace falta `prepare` en el catálogo: en Windows tampoco lo tiene.

### Partidas

- **Carpeta de usuario en Linux** [M] `launcher.cpp` L19–21 y L235–269 (`DataRoot`); `README.md` L250–261:
  - la de `MSR_NATIVE_HOME`, si está;
  - si no, `user/` junto al AppImage, **solo si esa carpeta ya existe** (modo portátil);
  - si no, `$XDG_DATA_HOME/msr-native` o `~/.local/share/msr-native`: la carpeta de usuario es `~/.local/share/msr-native/user`.
- En Windows es distinto: `user\` junto al programa se crea si se puede escribir, y por eso allí va en `{install}` [M] `launcher.cpp` L252–256.
- Al abrir, el programa crea `<raíz>/user/msr` y se pone en `<raíz>`. El juego usa rutas relativas, `user/…` [M] `launcher.cpp` L3433–3439; `main.c` L978–1009.
- Con el launcher, la carpeta del juego no tiene `user/`. **La partida va a `~/.local/share/msr-native/user/native-save/savedata`**, no a `{install}/user/…` como en Windows.
- **Los ficheros son los mismos:** `profile0` a `profile2`, con `samus.bmssv`, `common.bmssv` y `pkprfl.bmssv`, del mismo código en todos los sistemas [M] `README.md` L263–274 (ver «Partidas», más arriba). Las copias valen en los dos sentidos.

| index | PC | Linux | kind |
| --- | --- | --- | --- |
| 0 | `{install}/user/native-save/savedata` | `{local}/msr-native/user/native-save/savedata` | dir |
| 1 | `{local}/msr-native/user/native-save/savedata` (si `{install}` no se puede escribir) | no se usa: en Linux sería la misma carpeta | — |

- **Hace falta `linux.saves`.** Sin él, el launcher usa las rutas del PC con las carpetas de Linux, y solo restaura entre entradas de igual ruta [L] `src/main/saves.ts` L82–96:
  - una copia de Windows trae la partida en la entrada 0, y se restauraría en `{install}/user/native-save/savedata`. Eso crea `{install}/user`, y el juego pasaría a modo portátil, sin la copia elegida ni el código nativo, que están en `~/.local/share`: habría que volver a compilar;
  - una copia de Linux la traería en la entrada 1, que en Windows va a `%LOCALAPPDATA%`, donde el juego no mira.
- Con `linux.saves`, la entrada 0 va a `{local}/msr-native/…`, y la 1 se queda fuera [L] `saves.ts` L68–81.
- Abrir la carpeta de partidas usa la primera entrada, y la crea si no existe [L] `src/main/ipc.ts` L244–248 y L329–345. Sin `linux.saves`, crearía `{install}/user/native-save/savedata`, con el mismo efecto.
- No se copian, como en Windows: el estado rápido, `msr/recomp/`, `recomp-kit/` y `settings.ini`.

### Ajustes, mods y logros

- Todo va en la carpeta de usuario, con las mismas rutas que en Windows: `msr/settings.ini`, `mods/game/`, `mods/textures/`, `logs/` y `launcher.log` [M] `README.md` L263–274 y L678–683.
- Las listas de `folders` y `config` del catálogo prueban `{install}/user`, luego `{local}/msr-native/user`, y si no existe ninguna, `{install}/user` [L] `src/main/manifest.ts` L183–195 (`resolvePathEntries`). En Linux, antes de la primera partida, eso es `{install}/user`:
  - abrir una carpeta desde la ficha la crea [L] `ipc.ts` L329–345;
  - cambiar un ajuste escribe `{install}/user/msr/settings.ini` [L] `src/main/config.ts` L132–135 y L170–173.

  Las dos cosas crean `{install}/user` y pasan el juego a modo portátil. `linux.manifest` cambia el último paso por `{local}/msr-native/user`. La mezcla sustituye cada carpeta y la ruta del `config` [L] `src/main/manifestmerge.ts` L35 y L38.
- Al jugar, el launcher no escribe `settings.ini`: el `config` del catálogo no tiene `new`, `ensure` ni `always` [L] `config.ts` L286–303.
- **Ajustes:** de los 22 del catálogo, el README solo da por de Windows el HDR [M] `README.md` L179–182 y L388. `linux.manifest` esconde `hdr` con `"choices": []`, porque el launcher se salta los ajustes sin opciones [L] `manifestmerge.ts` L22 y L39; `config.ts` L218.
  - Discord Rich Presence también va en Linux, por su socket [M] `native/runtime/msr/discord.cpp` L1–5 y L168–184.
- **Mods:** `mods/game/` y `mods/textures/`, como en Windows. Para Randovania, en Linux, una carpeta propia dentro de `mods/game` (la de Azahar es solo de Windows) [M] `README.md` L606–610.
- **Logros:** los del launcher, de la misma partida (ver «Logros», más arriba).
- **La acción «Launcher del juego»** abre `msr-native.exe --launcher`. En Linux se quita, porque su programa es de Windows [L] `gameManifest`, `src/main/manifest.ts`. Para volver a ponerla basta un `run` sin programa, que se abre con el de jugar, pero hoy ese puede ser el `.sh`. Ver «Falta».
- **El actualizador del juego:** `MSR_UPDATE_URL=off`, del `start.env` del catálogo, también lo apaga en Linux [M] `launcher.cpp` L2131–2134. `linux.manifest.start` solo añade `args`, y la mezcla conserva el `env` [L] `manifestmerge.ts` L28.

### Requisitos y problemas

- x86-64 (o ARM64, con su AppImage) y un procesador con SSE4.2 [M] `build_module.py` L180–183.
- Gráfica con Vulkan 1.3 [M] `README.md` L108. Con «Automática», sin Vulkan 1.3 usa OpenGL 3.3 (ver «Ajustes», más arriba); sin ninguno de los dos no abre ventana y sale con 1 [M] `launcher.cpp` L3526–3531. El cargador de Vulkan es el del sistema [M] `appimage.sh` L68.
- X11 o Wayland, los del sistema [M] `appimage.sh` L8–9.
  - Desde la 2.5.7 dibuja a los píxeles de la pantalla en Wayland con escalado (#105) [N] v2.5.7.
  - Su ritmo de fotogramas sigue el refresco de la pantalla, con un controlador que tenga el «present wait» de Vulkan (#108) [N] v2.5.7.
- Para la primera compilación: internet, `curl` y `tar`, y 1 GB libre [M] `README.md` L110–111; `launcher.cpp` L1197–1225. Python 3.8 o más nuevo, o lo descarga. Para «Browse...», `zenity` o `kdialog`.
- **Duda: la glibc.** Se compila en Ubuntu 24.04 (glibc 2.39), y el AppImage usa la del sistema [M] `appimage.sh` L2 y L8–9. Sin leerlo no se sabe cuál pide.
- **FUSE.** linuxdeploy lo empaqueta con su propio runtime [M] `appimage.sh` L63–68. No hace falta saber cuál: el launcher lo mira, y si no puede montarlo lo abre con `APPIMAGE_EXTRACT_AND_RUN=1` [L] `appImageMounts`, `src/main/platform.ts`.
- **Steam Deck:** el juego empieza con «Steam Deck: 60 FPS with texture packs» (3x, 60 FPS y V-Sync) [M] `README.md` L162–168. Para el modo juego, el README propone añadir `msr-native-direct.sh` a Steam. Desde el launcher no hace falta.
- **La 2.5.8 pasó a SDL 3** y no se probó en Linux [N] v2.5.8.
- **Issues abiertos de Linux** [I]:
  - #125 (2026-12-13): con la 2.5.8, en KDE Wayland a 2560×1440 y 240 Hz, la imagen se queda en 1280×720 y se ve borrosa; con OpenGL, peor. Con la 2.5.7 iba bien. Lo abrió alguien que usa «recomplauncher», otro launcher.
  - #131 (2026-12-18): en un portátil con Intel UHD 615 (Debian 13, KDE), de 10 a 20 FPS con Vulkan y 1 FPS con OpenGL. Usa RecompLauncher 0.95.0-beta.2, también el otro.
- **Cerrados de Linux** [I]:
  - #56: la gráfica dedicada, con `PWR_VK_DEVICE` (2.0.7);
  - #86, #89, #91 y #92: Vulkan con RADV de Mesa 26.3 (2.4.0);
  - #105 y #108 (2.5.7);
  - #127: el aspecto tras alt-tab, cerrado como cosa del controlador;
  - #60 (ARM64), #94 (dos pantallas con gamescope), y #15 y #27 (la Steam Deck en la 1.x).
- Ningún issue habla de FUSE, Wine, Proton, Bazzite, zenity ni kdialog.

### Proton

- No hace falta: hay versión para Linux, y es la que el proyecto propone para la Steam Deck [M] `README.md` L119–120.
- Ni los issues ni la documentación hablan de Wine o Proton [I].

### Entrada `linux` del catálogo

```json
{
  "saves": [
    { "index": 0, "spec": "{install}/user/native-save/savedata", "path": "{local}/msr-native/user/native-save/savedata", "kind": "dir" }
  ],
  "manifest": {
    "start": { "args": ["--direct"] },
    "folders": {
      "user": [{ "path": "{install}/user", "if": "{install}/user" }, { "path": "{local}/msr-native/user" }],
      "saves": [{ "path": "{install}/user/native-save/savedata", "if": "{install}/user" }, { "path": "{local}/msr-native/user/native-save/savedata" }],
      "mods": [{ "path": "{install}/user/mods", "if": "{install}/user" }, { "path": "{local}/msr-native/user/mods" }],
      "logs": [{ "path": "{install}/user/logs", "if": "{install}/user" }, { "path": "{local}/msr-native/user/logs" }]
    },
    "config": [
      { "id": "main", "file": [{ "path": "{install}/user/msr/settings.ini", "if": "{install}/user" }, { "path": "{local}/msr-native/user/msr/settings.ini" }] }
    ],
    "settings": [{ "id": "hdr", "choices": [] }],
    "exit_codes": {
      "1": "msr2ds no ha podido abrir su ventana: no encontró una gráfica con Vulkan 1.3 u OpenGL 3.3. El motivo está en launcher.log, en su carpeta «Datos de usuario».",
      "2": "msr2ds no ha reconocido algún argumento. En Linux se abre con --direct, que tiene que ir solo: quita los «Argumentos extra» de la ficha."
    }
  },
  "note": "La primera vez se abre el launcher del juego: elige tu copia (con «Browse...», que necesita zenity o kdialog, o escribiendo la ruta) y pulsa «Build the native code». Descarga sus herramientas con curl, y en la Steam Deck puede tardar más de media hora."
}
```

- Sin `mode` ni `asset`: el AppImage es el bueno. Sin `exe`: no hay un nombre fijo que poner (ver «Falta»).
- Las carpetas y el ajuste siguen al juego: `{install}/user` si existe (modo portátil) y, si no, `~/.local/share/msr-native/user`.
- **Otra forma, descartada:** poner `MSR_NATIVE_HOME={install}` en `start.env`, junto a `MSR_UPDATE_URL`, lo dejaría todo en `{install}/user`, como en Windows. Así valdrían las rutas del PC, sin `linux.saves` ni carpetas. Pero se aparta de lo que el juego hace y explica en Linux, y quien ya lo jugaba fuera del launcher tendría que volver a compilar.

### Qué hace ya el launcher en Linux y qué falta

- Hecho (sin probar en Linux):
  - elige el AppImage de x86_64, lo deja tal cual y lo marca ejecutable; al actualizar, borra el anterior;
  - lo abre montado o, si no se puede, con `APPIMAGE_EXTRACT_AND_RUN=1`. Hasta la primera compilación es el único programa;
  - `MSR_UPDATE_URL=off` apaga el actualizador del juego también en Linux;
  - con la entrada `linux` del catálogo (2026-12-19), las partidas, las carpetas, los ajustes y `--direct`;
  - no le pasa las variables del AppImage del launcher (`withoutAppImageEnv`, 2026-12-19).
- Falta:
  - **El programa tras la primera compilación** (prioridad alta, launcher): el juego escribe `msr-native-direct.sh` junto al AppImage, el launcher pregunta cuál abrir y lo recuerda, y tras actualizar lo recordado ya no vale (ver «Qué trae y qué se abre»). Arreglos posibles:
    - que en Linux la búsqueda solo cuente los programas de la release (los `files` del marcador de la instalación);
    - que se olvide un programa recordado que ya no existe;
    - o que `linux.exe` acepte comodines (`msr2ds-*-x86_64.AppImage`).
  - **Probarlo en un Linux de verdad** (prioridad alta), con una copia aislada: el AppImage no se ha abierto.
  - **La acción «Launcher del juego»** (prioridad media): el launcher ya abre en Linux las acciones sin `program` con el de jugar (2026-12-19). Falta ponerla en `linux.manifest` (`{ "id": "launcher", "run": { "args": ["--launcher"] } }`) cuando se arregle lo del programa tras la primera compilación: hoy se abriría con el programa recordado, que puede ser el `.sh`.
  - **Big picture y el modo juego de la Deck** (prioridad media): la primera vez hay que usar el launcher del juego y su «Browse...». Falta ver si se puede con el mando y dentro de gamescope.
  - **«Argumentos extra»** (prioridad baja, launcher): con `--direct`, cualquier argumento más hace que el juego salga con 2 y cree `{install}/user/logs` (modo portátil). El código 2 de `exit_codes` lo explica; mejor sería no añadirlos, o avisar en la ficha.
  - **El modo portátil** (prioridad baja): si alguien crea `user/` junto al AppImage, el juego guarda allí, y `linux.saves` no lo sigue (no tiene `if`).
  - **El actualizador del juego fuera del launcher** (prioridad baja): abierto desde Steam con el `.sh`, el juego busca versiones y puede actualizarse solo. Pone la nueva con el nombre del AppImage viejo [M] `launcher.cpp` L1849–1850; `README.md` L153–157, y el launcher seguiría creyendo que tiene la anterior.
  - **Volver a mirarlo con la próxima versión** (prioridad baja): la 2.5.8 es la primera con SDL 3, no se probó en Linux y tiene #125 abierto.

## Fuentes

- **Releases:**
  - https://github.com/gminustwo/msr2ds/releases/tag/v2.5.7, https://github.com/gminustwo/msr2ds/releases/tag/v2.0.2 y https://github.com/gminustwo/msr2ds/releases/tag/v2.0;
  - lista: `gh api repos/gminustwo/msr2ds/releases`;
  - inspección: `node scripts/inspect-repo.mjs gminustwo/msr2ds`, que lee el zip por rangos.
- **Código del juego** (https://github.com/gminustwo/msr2ds/tree/v2.5.7):
  - `README.md`, `recomplauncher.json`, `license.txt` y `.github/ISSUE_TEMPLATE/bug_report.yml`;
  - `native/runtime/main.c`, `fs.c`, `dump.c`, `log.c` y `win/direct.c`;
  - `native/runtime/msr/launcher.cpp`, `settings.cpp`, `ini.cpp`, `overlay_host.cpp`, `mods.cpp` y `save_sync.cpp`;
  - `native/runtime/recomp_saves/recomp_saves_client.h`;
  - `native/CMakeLists.txt` y `native/README.md`;
  - `src/msr/overlay.h`, `overlay.cpp`, `frame_rate.h` y `cheats.h`;
  - `tools/msr/recomp/build_module.py` y `README.md`, y `tools/package/windows.py`.
- **El zip de v2.5.7:** su lista de ficheros y su `README.txt`.
- **Issues y PR** (https://github.com/gminustwo/msr2ds/issues, leídos el 2026-12-10):
  - abiertos: #37, #76, #82, #100, #102, #107, #108, #114, #115, #116, #117 y #118, y el PR #112;
  - cerrados: #5, #19, #42, #45, #47, #52 y #92;
  - el PR #65.
- **Catálogo público:** https://recomplauncher.com/pc-catalog-web.json (id `msr2ds`).
- **Launcher** (`src/main/`):
  - `manifest.ts` (`loadManifest`, `resolveProgram`, `resolvePathEntries`, `saveSpecs`) y `manifestmerge.ts`;
  - `launcher.ts` (`play`, `launcherEnv`), `config.ts` (`lineSet`, `readGameSettings`), `saves.ts` y `ipc.ts` (`savesFolder`);
  - `releases.ts` (`latestRelease`, `releaseList`) y `assetpick.ts` (`pickAssetDetail`, `releasesOfEntry`);
  - `installer.ts` y `archive.ts` (instalar, actualizar, desinstalar) y `build.ts`;
  - `src/shared/types.ts` (`CatalogEntry`, `RLConfig`, `RLSetting`).
- **Linux (2026-12-18):**
  - código en https://github.com/gminustwo/msr2ds/tree/v2.5.8: `README.md`, `recomplauncher.json`, `tools/package/appimage.sh`, `native/runtime/main.c`, `log.c`, `native/runtime/msr/launcher.cpp`, `discord.cpp` y `tools/msr/recomp/build_module.py`; lo que trae `main` de más, con `gh api repos/gminustwo/msr2ds/compare/v2.5.8...main`;
  - release https://github.com/gminustwo/msr2ds/releases/tag/v2.5.8, sus notas y las de https://github.com/gminustwo/msr2ds/releases/tag/v2.5.7; lista `gh api repos/gminustwo/msr2ds/releases` e inspección automática con `--linux`. El AppImage no se descargó;
  - issues https://github.com/gminustwo/msr2ds/issues/125 y /131 (abiertos), y /15, /27, /56, /60, /86, /89, /91, /92, /94, /105, /108 y /127 (cerrados), de las búsquedas «linux», «appimage», «steam deck», «wayland», «fuse», «proton», «wine», «bazzite», «zenity» y «kdialog»;
  - launcher: `src/main/platformcore.ts` (`pickLinuxAsset`), `releases.ts`, `installer.ts`, `platform.ts` (`spawnGameProgram`), `manifest.ts` (`gameManifest`, `findExecutables`, `resolveProgram`, `resolvePathEntries`), `manifestmerge.ts`, `launcher.ts` (`play`, `launcherEnv`, `endSession`), `saves.ts` (`saveTargets`), `config.ts` e `ipc.ts`; `src/renderer/src/components/Dialogs.tsx` (`PickExeDialog`) y `GameSheet.tsx`; `src/shared/types.ts` (`RLAction`).
