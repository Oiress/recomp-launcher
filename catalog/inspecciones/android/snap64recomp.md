# Pokémon Snap · Snap64 Recomp (Android)

- Repositorio: JackandBeans/Snap64Recomp · Licencia: GPL-3.0 · Inspeccionado: 2026-12-06
- Última release: v1.1.9 (2026-11-30) · Fichero: `Snap64Recomp-1.1.9-android.apk` (10,3 MB; 10 812 027 bytes, sha256 `89e30e4d8735728680b76b8d8166b761c49f523810321def9c140445e78af2cc`, igual que el `.apk.sha256` que va al lado) · `asset`: `^Snap64Recomp-\d+\.\d+\.\d+-android\.apk$`
  - La expresión deja fuera el `.apk.sha256`, un `-android-unsigned.apk` y las de prueba con etiqueta (`1.1.6-rc1`), que [S] `android/app/build.gradle` L25–29 y L124 puede generar.
  - Hay APK desde v1.1.6 (2026-10-23): v1.1.6, v1.1.7, v1.1.8 y v1.1.9. De v1.0.0 a v1.1.5 no hay. Las de prueba que se dieron en los issues (`v1.1.7-test4`, `v1.1.8-test1`) ya no están publicadas: hoy no hay ninguna preliminar ([GH] releases).
  - No hay variante de 32 bits ni zip: el APK va suelto.
- APK: paquete `io.github.jackandbeans.snap64recomp` · versión 1.1.9 (versionCode 10109) · SDK mínimo 29 (Android 10), objetivo 35 · ABIs arm64-v8a y x86_64 (esta, para el emulador) · firma SHA-256 `3bf45f49832f6a8b57c181c2838c5306d4ae4f69de01ad56ffa41c778fbcc1bb` (esquemas v2 y v3), **la misma en v1.1.6, v1.1.7, v1.1.8 y v1.1.9** ([APK]).
  - versionCode = mayor×10000 + menor×100 + parche: sube en cada versión ([S] `build.gradle` L30). versionName es el tag sin la «v».
  - El APK se firma en la máquina del autor con su clave, no en GitHub; las notas de v1.1.9 dicen que es «the same certificate as 1.1.8's» ([GH] notas de v1.1.9).
  - Gráficos: Vulkan 1.2. El manifiesto no lo declara (ningún `uses-feature` de Vulkan); el juego lo comprueba al arrancar ([S] `src/gpu_check.cpp` L381).
- Catálogo público (recomplauncher.com): ficha `snap64recomp` («Snap 64 Recomp», windows/linux/macos/android, versión 1.1.9, 19 064 descargas). Coinciden paquete, firma, SDK mínimo y ABIs. Trae `android_saves: ["{storage}/Snap64/saves"]` y `android_saves_shared: true`, que es correcto si el jugador da «Acceso a todos los archivos» (ver «Partidas»). `ai: {"uses":["code"],"by":"store"}`.
- No hay otro candidato: el mismo repositorio publica PC y Android, y no es un fork.
- **Hecho con IA.** El README lo dice en «Made with Claude Code»: el autor decide y prueba; Claude escribe el código, las herramientas y la documentación ([S] `README.md` L520–526). Los tres mods de Thunderstore llevan la categoría «AI Generated» ([TS]).
- Fuentes abreviadas:
  - **[S]** Snap64Recomp en `v1.1.9` (commit `0da4f8a`);
  - **[RT]** JackandBeans/N64ModernRuntime en `1079f7b` (submódulo `lib/N64ModernRuntime` de v1.1.9);
  - **[APK]** lectura por rangos de los APK de v1.1.6 a v1.1.9 (manifiesto, firma y lista de ficheros) con `scripts/inspect-repo.mjs --android` y un script propio sobre `scripts/apkparse.mjs`;
  - **[GH]** API de GitHub (releases, issues y discusiones, 2026-12-06);
  - **[TS]** API de Thunderstore (2026-12-06);
  - **[M]** releases de JackandBeans/Snap64RecompMods.
  - «L…» son líneas.

## Qué pone el jugador

- **ROM.** Solo la del cartucho USA de N64. Las versiones japonesa, europea y australiana son otras compilaciones del juego y no valen ([S] `README.md` L29–31).
  - SHA-1 `edc7c49cc568c045fe48be0d18011c30f393cbaf`, el que publica la decompilación ethteck/pokemonsnap ([S] `README.md` L150–155).
  - El juego la reconoce por XXH3-64 `0x73CBBC5C7DE9425C` de la imagen en orden big-endian, con nombre interno `POKEMON SNAP` e id `pokemonsnap` ([S] `src/main.cpp` L107–109 y L1812–1818).
- **Formatos.** `.z64`, `.v64` y `.n64`: el orden de bytes se detecta por los 4 primeros, no por la extensión ([S] `src/rom_picker.cpp` L37–49).
  - Un fichero vacío o de más de 64 MiB se rechaza (L125–127). Un `.zip` o un `.7z` no vale: se lee en bruto y sale «not an N64 ROM» (L136–139).
  - Si no cuadra el hash, lo dice con los dos valores, el esperado y el del fichero (L141–146).
- **Nada más:** ni actualizaciones, ni claves, ni otros ficheros del juego.

## Preparación

**Primera pantalla: la carpeta del juego** ([S] `android/.../Snap64Launcher.java` L72–111; `docs/ANDROID.md` L36–43).

- Pregunta en inglés si usar Almacenamiento interno > `Snap64`, que necesita «Acceso a todos los archivos» (`MANAGE_EXTERNAL_STORAGE`; en Android 10, `WRITE_EXTERNAL_STORAGE`):
  - **Allow** abre la página del sistema para concederlo. Al volver, con permiso usa `Snap64` y sin él usa la carpeta propia (L113–126 y L255–269).
  - **Not now** usa la carpeta propia, `Android/data/io.github.jackandbeans.snap64recomp/files`, y pregunta otra vez en el siguiente arranque.
  - **Don't ask again** se queda en la carpeta propia para siempre (hasta conceder el permiso a mano en Ajustes del sistema).
  - Tocar fuera no la cierra; Atrás cierra la app sin respuesta y vuelve a preguntar.
- Con la carpeta propia, en cada arranque sale un aviso: «Game folder: the app's own, in Android/data» (L158–162).
- Si más tarde se concede el permiso, el siguiente arranque copia la carpeta propia a `Snap64` (partidas, fotos, ajustes y la ROM incluidos) sin sobrescribir lo que ya hubiera; los logs no se copian (L169–246; `docs/ANDROID.md` L64–71).
- El juego crea `Snap64` si no existe (L283–289).

**La ROM** ([S] `src/rom_picker.cpp` L183–298; `Snap64Activity.java` L147–188).

- Si en la carpeta del juego no hay `pokemonsnap.z64`, un cuadro ofrece «Choose the file» o «Quit».
- «Choose the file» abre el selector de documentos del sistema (`ACTION_OPEN_DOCUMENT`, cualquier tipo). La app copia el elegido a su caché, lo comprueba, lo escribe como `pokemonsnap.z64` en big-endian (primero como `.part` y luego renombrado) y borra la copia de la caché.
- Si es otro fichero, lo explica y ofrece «Choose again» o «Quit». Solo pregunta una vez: con la ROM en su sitio no vuelve a preguntar.
- **También vale copiarla a mano** a `Snap64/pokemonsnap.z64` (con un gestor de archivos o desde el PC por USB) ([S] `docs/ANDROID.md` L44–48).
  - Sirve en cualquier orden de bytes, porque el runtime la pasa a big-endian en memoria sin tocar el fichero ([RT] `librecomp/src/recomp.cpp` L253–280).
  - Si la que se pone a mano no es la buena, no se borra. El juego enseña «Could not load the ROM…» con los dos hashes y no arranca ([RT] `recomp.cpp` L282–368; [S] `src/main.cpp` L941–950).
- Ningún cuadro está traducido: todo está en inglés.

**Primer arranque.**

- La actividad copia a la carpeta del juego lo que trae el APK en `assets/snap64/`, solo lo que falte: `menu_text/` (insignia «Recomp» y puntero, del propio port), `cache/rt64-seen-shaders.bin` (lista de 623 shaders), `gamecontrollerdb.txt`, los README de `mods/` y `texture_packs/` y las licencias ([S] `Snap64Activity.java` L101–108 y L230–282; `build.gradle` L172–197).
- Compila esos shaders durante los logos, así que el primer arranque «takes longer». No da cifra ([GH] notas de v1.1.9, «First start»).

**¿Lleva datos del juego?** No.

- El APK lleva `libmain.so` (el código recompilado del juego, que es lo normal en una recompilación estática), SDL2, `classes.dex`, los iconos y lo de `assets/snap64/` citado arriba ([APK] lista de ficheros de v1.1.9).
- `NOTICE.md` lo dice así ([S] `NOTICE.md` L97–107):
  - ningún fichero del repositorio lleva bytes de la ROM;
  - el ejecutable sí lleva el código del juego traducido por N64Recomp y el microcódigo de audio;
  - la tipografía del menú se recorta en tiempo de ejecución de la ROM del jugador.
- `tools/release_check.py` comprueba que el APK no lleva ROM ([S] `BUILDING.md`, paso 16).

**Ficheros de otras apps (VIEW).** Acepta `VIEW`, no `SEND` ([S] `AndroidManifest.xml` L62–84).

- Admite `content:` y `file:` con tipo zip u `octet-stream`, o con nombre acabado en `.nrm`, `.rtz`, `.zip`, `.z64`, `.v64` o `.n64`.
- Qué hace con el fichero:
  1. `Snap64Launcher` lo copia a `cache/open/<nombre>`, con el nombre de `DISPLAY_NAME` ([S] `Snap64Launcher.java` L290–345).
  2. Se lo pasa al juego como `SNAP_OPEN_FILE`.
  3. En el primer fotograma el juego lo «suelta» sobre la ventana, igual que al arrastrar un fichero en PC ([S] `src/main.cpp` L749–768 y L844–851). Si el juego ya estaba abierto, le llega por `onNewIntent` ([S] `Snap64Activity.java` L137–145).
- **Solo sirve para mods.** El instalador acepta `.nrm`, `.rtz` y `.zip` que los contengan. Una `.z64` se rechaza con «not a mod» ([S] `src/mod_installer.cpp` L345–369).
  - El comentario del manifiesto y `BUILDING.md` dicen que también vale para la ROM, pero el código no lo hace (leído del código, no probado). Con «Abrir con» la ROM no queda instalada: el juego la vuelve a pedir con su selector.
- **Extras.** Todo extra del intent se convierte en variable de entorno del juego ([S] `Snap64Activity.java` L55–81). Con eso, `SNAP_DATA_DIR` cambia la carpeta y `SNAP_ROM_PICK` contesta al selector de la ROM ([S] `src/paths.cpp` L34–43; `src/rom_picker.h` L13–14). Son para pruebas: el launcher no debe usarlos.

## Partidas

- **Fichero.** `saves/pokemonsnap.bin` es la memoria FlashRAM del cartucho en bruto: 0x20000 bytes (128 KiB) ([RT] `librecomp/src/pi.cpp` L118–132, L332–336 y L409; [S] `docs/MANUAL.md` L106).
  - Escribe primero `.temp` y guarda la versión anterior como `.bak`. Si al leer falla el principal, usa el `.bak` ([RT] `librecomp/src/files.cpp` L18–19; `pi.cpp` L349–402).
  - Options > Game > Save File (`save_file`) añade las partidas 2 a 4: `saves/pokemonsnap-2.bin` a `-4.bin`, cada una en su propio fichero, que empieza vacío ([S] `src/save_file.cpp` L28–41; `MANUAL.md` L854).
  - Autosave está apagado por defecto (`autosave`). Encendido, guarda al abrir el laboratorio si hay algo sin guardar ([S] `src/autosave.cpp` L1–33; `MANUAL.md` L855).
- **Rutas:**
  - **`{storage}/Snap64/saves/`**, con «Acceso a todos los archivos» (`Environment.getExternalStorageDirectory()/Snap64`; [S] `Snap64Launcher.java` L271–273). La ven un gestor de archivos, el PC por USB y otra app con SAF. **Sobrevive a la desinstalación** ([S] `docs/ANDROID.md` L59–63).
  - **`{data}/saves/`** (`Android/data/io.github.jackandbeans.snap64recomp/files/saves`), sin ese permiso (`SDL_AndroidGetExternalStoragePath`; [S] `src/paths.cpp` L57–72).
    - Desde Android 11, ninguna otra app llega a ella.
    - **Se borra al desinstalar.**
    - `android:allowBackup="false"` deja fuera también la copia de seguridad de Android ([S] `AndroidManifest.xml` L29).
- **Junto a las partidas, en la misma carpeta:**
  - `snapsettings.json` (+ `.bak`);
  - `photos/`, las fotos exportadas como `snap_AAAAMMDD_HHMMSS_<recorrido>_NN.png` ([S] `MANUAL.md` L709–720);
  - `snap64.log` y `snap64.prev.log`;
  - `mods/`, `mod_config/`, `mods.json` y `texture_packs/`;
  - `cache/`;
  - **la ROM**, `pokemonsnap.z64`.
- **Qué no copiar:**
  - **la ROM**: es la copia del juego del jugador y no puede salir de su móvil;
  - `cache/`, los logs y `snap64.running`.
- **Actualizar.** El APK nuevo se instala encima y las partidas se quedan ([S] `docs/ANDROID.md` L50–55).

## Partidas compartidas con el PC

- **Con la nube del juego de PC `snap64recomp`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-snap64recomp` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [snap64recomp.md](../snap64recomp.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/Snap64/saves` (carpeta, sin `*.temp`) con `{install}/saves` del PC.
- **Versiones:** antes de restaurar, el launcher avisa si la copia es de otra versión (compara los tres primeros números).
- **Solo si el juego guarda en `Snap64`**, en la memoria interna: en su primera pregunta hay que contestar «Allow» y darle «Acceso a todos los archivos».
- **Lo que lee el jugador** (`note`): «Solo si Snap64 Recomp guarda en la memoria interna, en la carpeta Snap64: en su primera pregunta, contesta «Allow» y dale «Acceso a todos los archivos». Se comparten las partidas, no los ajustes: cada equipo juega la ranura que tenga elegida en Options → Game → Save File.»

## Mods

- **Formato.** `.nrm` de N64Recomp, para el id `pokemonsnap` ([S] `mods/README.md` L3–10).
  - Solo código de N64. El port rechaza las bibliotecas nativas (`.dll`, `.so`, `.dylib`) y los `.offline.nrm`, y no los saca de un zip ([S] `docs/MODS.md` L9–16; `src/mod_installer.cpp` L309–313).
  - No tiene recompui (menús propios de un mod): un mod que la importe no carga. `recompdata.h` sí está ([S] `docs/MODS.md` L149–156).
- **Carpetas**, en la del juego: `mods/`, `mod_config/` (ajustes de cada mod) y `mods.json` (qué mods están encendidos y en qué orden) ([RT] `recomp.cpp` L95–98; [S] `MANUAL.md` L110).
- **Packs de texturas.** Los de RT64 (`.rtz`, o una carpeta con `rt64.json`) van en `texture_packs/` ([S] `texture_packs/README.txt`; `docs/MODS.md` L158–164).
  - Se leen al arrancar, por orden alfabético; si dos cambian la misma textura, gana el último.
  - Hoy no hay ninguno para este juego.
- **Cómo se instalan en Android:**
  - copiando el `.nrm` a `mods/`. Un `.zip` dejado ahí se descomprime en el siguiente arranque y se renombra a `.zip.installed` ([S] `docs/MODS.md` L43–45; `mod_installer.cpp` L432–476);
  - con «Abrir con» desde un gestor de archivos (ver VIEW arriba) ([S] `docs/ANDROID.md` L190–196);
  - en Options > Mods > **Install Mods…**, que abre el selector del sistema. En Android no se ha probado.
  - De un zip saca cada `.nrm` y `.rtz` esté donde esté y comprueba que es para este juego y para esta versión. El `.rtz` va a `texture_packs/` ([S] `mod_installer.cpp` L1–26 y L272–343).
- **Activar.** Options > Mods enciende, apaga y ordena los mods y abre sus opciones. Los cambios se guardan en `mods.json` y valen **al reiniciar** (Options > Mods > Restart Game) ([S] `docs/MODS.md` L47–64).
  - Si la última sesión acabó mal con mods encendidos, el siguiente arranque pregunta si apagarlos.
- **Comunidad.** Thunderstore, comunidad `pokemon-snap-recompiled`. A 2026-12-06 hay 3 paquetes, todos del autor, sin dependencias ni obsoletos, en las categorías «Mods» y «AI Generated» ([TS]):

  | Paquete | Versión | Tamaño | Descargas |
  |---|---|---|---|
  | `JackandBeans-Unlock_Everything` | 1.0.2 | 72 KiB | 35 |
  | `JackandBeans-Unlimited_Film` | 1.0.2 | 77 KiB | 28 |
  | `JackandBeans-Island_Skies` | 1.1.2 | 799 KiB | 36 |

  - Los mismos tres están en las releases de JackandBeans/Snap64RecompMods (v1.0.8, 2026-11-13), cada uno como `.nrm` y como zip de Thunderstore ([M]).
  - Las llamadas a la API son las mismas que en `catalog/inspecciones/zelda64recomp.md` (listado v1: `https://thunderstore.io/c/pokemon-snap-recompiled/api/v1/package/`).
- **Para crear mods.** Hay plantilla (JackandBeans/Snap64RecompModTemplate) y símbolos (JackandBeans/Snap64RecompSyms) ([S] `docs/MODS.md` L75–90).

## Logros

- No tiene: no hay código de logros en [S] ni en [RT], y no hay ningún paquete de logros en Thunderstore.

## Ajustes

- **Menú propio**, dentro de la pantalla Options del juego. Se abre con Select del mando, Esc del teclado o el dedo. Páginas: Graphics, Sound, Controls, Mods y Game ([S] `README.md` L173–176).
  - Desde v1.1.9, Graphics empieza con «Preset»:
    - **Original** deja el juego como el cartucho;
    - **Enhanced** enciende de una vez panorámico, Wide HUD, Cutscene Fix, Photo Detail, Pokemon Detail, antialiasing 8x y la frecuencia de la pantalla;
    - **Custom** sale en cuanto se cambia una fila.
    - No se guarda en el fichero: sale de las demás filas ([S] `CHANGELOG.md` L3–12).
- **Fichero.** `snapsettings.json` (+ `.bak`), en la carpeta del juego ([S] `MANUAL.md` L827–833).
  - Se escribe unos 750 ms después de cada cambio y al salir. Para tocarlo desde fuera, el juego tiene que estar cerrado.

  Claves que más importan en Android ([S] `MANUAL.md` L836–885; `src/settings.h` L314–328; `docs/ANDROID.md` L143–145):

  | Clave | Por defecto | Qué hace |
  |---|---|---|
  | `touch_controls` | 0 | 0 automático (se esconde al usar mando o teclado), 1 siempre, 2 nunca |
  | `touch_size` · `touch_opacity` | 100 · 60 | tamaño de 50 a 150 % · opacidad de 20 a 100 % |
  | `touch_mirror` · `touch_fade` · `touch_layout` | `false` · `false` · `""` | modo zurdo · se atenúan tras 4 s · posiciones de «Move Buttons» |
  | `widescreen` · `wide_hud` · `hud` | `false` · `false` · 0 | panorámico de verdad (más campo de visión) · contador a la derecha · 0 original, 1 solo carrete, 2 nada |
  | `msaa` · `downsample` · `resolution_scale` | 0 · 1 · 0 | antialiasing 0/2/4/8 · superresolución 1–8 · tope de escala |
  | `fps_mode` · `fps_manual_target` | 0 · 120 | 0 original (30), 1 pantalla, 2 manual |
  | `gyro_aim` · `gyro_sensitivity` | 0 · 1.0 | 0 no, 1 en recorrido, 2 solo con zoom · velocidad |
  | `save_file` · `autosave` | 1 · `false` | partida 1–4 · autoguardado |
  | `intro_fix` · `photo_detail` · `pokemon_detail` · `jynx_vc` | `false` | arreglos y mejoras opcionales |

- **Lo que no vale en Android:**
  - `graphics_api`: solo hay Vulkan;
  - la fila «Fullscreen»: el juego siempre va a pantalla completa ([S] `docs/ANDROID.md` L253–254).
- **Si la GPU no puede.** Cuando un ajuste gráfico tumba el arranque, se apunta en `snap64.gpu_failed` y el siguiente arranque lo baja solo ([S] `MANUAL.md` L878). Así se arregló el bucle del issue #39.
- Las herramientas de juego del móvil (Game Mode de Android 13) no pueden bajar la resolución ni cambiar los fotogramas ([S] `res/xml/game_mode_config.xml`).

## Controles

- **Táctil** ([S] `docs/ANDROID.md` L82–155; `src/touch_controls.cpp` L1–41):
  - Los botones del N64 se dibujan en las barras negras: A, B y Start siempre; en un recorrido, también Z, R y los cuatro C.
  - Se apunta arrastrando el dedo sobre la imagen. Un pulgar apoyado no apunta.
  - Z y R se quedan pulsados con un toque y se sueltan con otro; con una pulsación larga van como en el N64.
  - Cada botón tiene una zona de al menos 48 dp, vibra y no pisa el gesto Atrás ni la cámara.
  - En Options > Controls: Touch Controls, Touch Size, Touch Opacity, Left-Handed, Idle Fade y Move Buttons.
  - **No hay botón L ni botón para exportar la foto** (leído del código). Sin mando no se pueden guardar fotos en `photos/`.
- **Giroscopio del móvil.** Options > Controls > Gyro Aim, en «Zoomed» (solo con zoom) u «On», con Gyro Speed. Solo se ha probado con los sensores virtuales del emulador ([S] `docs/ANDROID.md` L157–176).
- **Mando Bluetooth o USB.** Va como en PC: Select abre las opciones, R3 guarda la foto y se pueden reasignar los botones en Button Setup ([S] `docs/ANDROID.md` L178–188; `README.md` L254–266).
  - Solo se ha probado con un mando virtual del emulador y con los controles integrados de un AYN Odin 3 Pro, en el informe de un jugador ([S] `docs/ANDROID.md` L218–224).
- **Atrás** abre el cuadro para salir ([S] `AndroidManifest.xml` L37; `docs/ANDROID.md` L75–80). Salir a Inicio o apagar la pantalla deja el juego en pausa, sin que avance su reloj.

## Requisitos

- **Android 10** o más nuevo (API 29), en un móvil o consola portátil de **64 bits (arm64)**. Un móvil de 32 bits no puede, y el x86_64 es solo para el emulador ([S] `docs/ANDROID.md` L13–26; `build.gradle` L85–91).
- **GPU con Vulkan 1.2.** Con menos, el juego lo dice al arrancar, nombrando la GPU ([S] `docs/ANDROID.md` L15–22; `src/gpu_check.cpp` L381).
- No dice RAM mínima. El APK ocupa 10,3 MB y unos 26 MB descomprimido ([APK]).
- **Probado** ([S] `docs/ANDROID.md` L198–246; [GH] issues #36 y #39; notas de v1.1.9):
  - Galaxy S25 Ultra (Snapdragon 8 Elite, Adreno 830, Android 15), en el laboratorio remoto de Samsung, con 1.1.6, antes de los controles táctiles;
  - AYN Odin 3 Pro (1.1.6, informe de un jugador);
  - AYN Thor (Adreno 740, Android 13): 1.1.6 y 1.1.7 se cerraban al empezar a dibujar; está arreglado en 1.1.8 (#36);
  - un móvil con Exynos 2400: 1.1.7 entraba en bucle con el antialiasing 8x; está arreglado en 1.1.8 (#39);
  - v1.1.9, solo en el emulador (Android 15).
- **Sin probar:** Mali (casi todos los Exynos antiguos y los Pixel), PowerVR, otras Adreno, Android 10 a 12 y 14, y cualquier mando Bluetooth o USB.
- **Limitaciones:**
  - la impresión de la Snap Station no existe en Android: en PC el port se reinicia dos veces para ella ([S] `docs/ANDROID.md` L250–252);
  - todo el juego está en inglés.
- **Issues abiertos:** 0 (comprobado con la API el 2026-12-06).
  - Los dos de Android (#36 y #39) están cerrados y arreglados.
  - Hay 21 discusiones, ninguna con un problema abierto de Android. La #1, «What's next», pide pruebas en más móviles, con mando y con GPU Mali.
  - `docs/KNOWN-ISSUES.md` L90–99 está algo desfasado: dice que los controles táctiles no tienen filas en Options, y las tienen desde 1.1.7.

## Enlaces

- Repositorio: https://github.com/JackandBeans/Snap64Recomp (releases: https://github.com/JackandBeans/Snap64Recomp/releases).
- Guía de Android: https://github.com/JackandBeans/Snap64Recomp/blob/main/docs/ANDROID.md
- Manual: https://github.com/JackandBeans/Snap64Recomp/blob/main/docs/MANUAL.md
- Mods: https://github.com/JackandBeans/Snap64Recomp/blob/main/docs/MODS.md · Thunderstore: https://thunderstore.io/c/pokemon-snap-recompiled/ · mods del autor: https://github.com/JackandBeans/Snap64RecompMods
- Discusiones: https://github.com/JackandBeans/Snap64Recomp/discussions
- Decompilación de la que depende: https://github.com/ethteck/pokemonsnap
- No tiene Discord, wiki ni web propia.

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión:

- **Instalar y actualizar.**
  - Elige el APK con `^Snap64Recomp-\d+\.\d+\.\d+-android\.apk$` y comprueba el paquete y la firma `3bf45f49…`, estable desde v1.1.6.
  - Puede comprobar también el SHA-256 contra el `digest` de GitHub o el `.apk.sha256`.
  - versionCode sube en cada versión (10109 = 1.1.9).
- **Abrir el juego** por su actividad principal (`.Snap64Launcher`).
- **Desinstalar**, avisando antes: si el jugador no dio «Acceso a todos los archivos», sus partidas están en `Android/data` y se borran con la app. Las de `Snap64` se quedan.
- **Enseñar** los requisitos, los pasos, dónde están las partidas (las dos rutas) y los enlaces.

Pendiente y alcanzable:

1. **Explicar en castellano la primera pregunta** (prioridad alta). Está en inglés y decide dónde va todo: recomendar «Allow». El launcher no puede conceder ese permiso; solo el jugador, en los ajustes del sistema.
2. **Comprobar el móvil antes de instalar** (prioridad alta):
   - que sea arm64 (`Build.SUPPORTED_64_BIT_ABIS`);
   - que tenga Android 10 o más;
   - que tenga Vulkan 1.2 (`PackageManager.FEATURE_VULKAN_HARDWARE_VERSION` ≥ `0x00402000`).
   - Si falla algo, avisar en lugar de instalar algo que no arranca.
3. **Mods de Thunderstore con «Abrir con»** (prioridad alta). Es lo que mejor funciona, porque vale con las dos carpetas.
   - Cómo: descargar el zip o el `.nrm` y mandárselo a `io.github.jackandbeans.snap64recomp/.Snap64Launcher` con un `ACTION_VIEW` explícito, una URI `content://` de nuestro FileProvider y `FLAG_GRANT_READ_URI_PERMISSION`.
    - El nombre que dé `DISPLAY_NAME` tiene que acabar en `.zip`, `.nrm` o `.rtz`.
    - En Android 11+ hace falta `<queries>` con el paquete.
   - El juego lo instala, enseña un cuadro (en inglés) y lo carga al reiniciar.
   - Siempre por decisión del jugador, porque un mod es código.
   - Hoy solo hay 3 mods y ningún pack de texturas.
4. **Carpeta `Snap64` con SAF** (prioridad media). Se pide con `ACTION_OPEN_DOCUMENT_TREE`, que en Android 11+ admite una carpeta de la raíz, aunque no la raíz misma.
   - Con ella se puede:
     - copiar y restaurar `saves/` (`pokemonsnap*.bin` y `.bak`) con el juego cerrado;
     - dejar la ROM como `pokemonsnap.z64`, tras comprobar el SHA-1 de la imagen pasada a big-endian; la ROM no se sube nunca a la nube;
     - poner `.nrm` en `mods/` y `.rtz` en `texture_packs/`;
     - leer `snap64.log` para un informe de fallo;
     - enseñar `photos/`.
   - Solo sirve si el juego usa `Snap64`, es decir, si tiene «Acceso a todos los archivos».
5. **Editar `snapsettings.json` por SAF** (prioridad baja). Por ejemplo, para los controles táctiles, el panorámico o los fotogramas, siempre con el juego cerrado.
   - Motivo de la prioridad: el juego ya tiene sus propias páginas de ajustes, que valen con el dedo y con el mando.

No alcanzable:

- **Nada de `Android/data/io.github.jackandbeans.snap64recomp/files`** desde Android 11: ni las partidas, ni la ROM, ni los mods, si el jugador dijo «Not now» o «Don't ask again». Los mods sí pueden llegar con «Abrir con» (punto 3).
- **Pasar la ROM con «Abrir con».** El juego la trata como un mod y la rechaza («not a mod»), así que la vuelve a pedir con su selector (leído del código, no probado).
- **Extras de prueba** (`SNAP_DATA_DIR`, `SNAP_ROM_PICK`). Funcionarían, pero cambian la carpeta del jugador o son para pruebas: no se usan.
- **Logros:** el juego no tiene.
- **Snap Station:** en Android no imprime.
- **Aviso para el futuro.** La firma usa v3, que permite rotar la clave.
  - Si el autor la rota, Android aceptaría la actualización, pero el SHA-256 que compara el launcher cambiaría y el launcher la rechazaría.
  - Hay que vigilarlo en cada versión; hoy los certificados v2 y v3 son el mismo.

## Fuentes

- Releases: https://github.com/JackandBeans/Snap64Recomp/releases (v1.1.6 a v1.1.9, con APK) · lista: `gh api repos/JackandBeans/Snap64Recomp/releases`.
- Código del port (https://github.com/JackandBeans/Snap64Recomp/tree/v1.1.9):
  - Android: `android/app/src/main/AndroidManifest.xml`, `android/app/build.gradle`, `android/app/src/main/res/xml/game_mode_config.xml`;
  - Android (Java, en `android/app/src/main/java/io/github/jackandbeans/snap64recomp/`): `Snap64Launcher.java`, `Snap64Activity.java`;
  - `src/paths.cpp`, `src/rom_picker.cpp`, `src/rom_picker.h`, `src/main.cpp`, `src/mod_installer.cpp`, `src/save_file.cpp`, `src/autosave.cpp`, `src/settings.h`, `src/settings.cpp`, `src/touch_controls.cpp`, `src/gpu_check.cpp`, `src/android_thermal.h`;
  - `README.md`, `NOTICE.md`, `BUILDING.md` (paso 16), `CHANGELOG.md`, `docs/ANDROID.md`, `docs/MANUAL.md`, `docs/MODS.md`, `docs/KNOWN-ISSUES.md`, `mods/README.md`, `texture_packs/README.txt`.
- Runtime (https://github.com/JackandBeans/N64ModernRuntime/tree/1079f7bc9b6f81db89a94ab5d86bb9ac01d6e2fc): `librecomp/src/recomp.cpp`, `pi.cpp`, `files.cpp`.
- Issues #36 y #39, y la discusión #33 (copia falsa del port en otro repositorio, ya borrada): https://github.com/JackandBeans/Snap64Recomp/issues/36 · https://github.com/JackandBeans/Snap64Recomp/issues/39 · https://github.com/JackandBeans/Snap64Recomp/discussions/33
- Thunderstore: `https://thunderstore.io/c/pokemon-snap-recompiled/api/v1/package/`, consultado el 2026-12-06.
- Mods del autor: https://github.com/JackandBeans/Snap64RecompMods/releases
- Catálogo público: recomplauncher.com, ficha `snap64recomp` (vía `scripts/inspect-repo.mjs --android`).
