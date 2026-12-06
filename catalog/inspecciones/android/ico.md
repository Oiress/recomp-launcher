# ICO · ico-pc (Android)

- Repositorio: nathanialf/ico-pc · Licencia: MIT, con un aviso de alcance que deja fuera el disco, el ELF y sus recursos ([R] `LICENSE` L1–39; por ese aviso GitHub la da como `NOASSERTION`) · Inspeccionado: 2026-12-06
- Última release: v0.12.0 (2026-12-03) · Fichero: `ico-pc-v0.12.0-android.apk` (16 081 660 bytes, sha256 `9ac93f7001bab69feb6b9c86c16867b26f6ab3c6ced9d9fc3dac854d3f122709`) · `asset`: `^ico-pc-v[0-9.]+-android\.apk$`
  - 65 releases, 60 con APK (de v0.4.1, del 2026-10-08, a v0.12.0). Todas se llaman igual, ninguna es preliminar y no hay zip, variante de 32 bits ni de x86_64 [G].
- APK: paquete `com.defnf.icopc` · versión v0.12.0 (versionCode 11872) · SDK mínimo 26 (Android 8; era 29 hasta v0.9.x) · objetivo 35 · ABIs arm64-v8a · Vulkan · firma SHA-256 `24a2d3f7a3f1f09e606d49769330091e0d36f2484856e8a1d4727cfddae464ac` (esquemas v1, v2 y v3).
  - **Firma estable**: la misma en v0.12.0, v0.11.16, v0.11.15, v0.10.0, v0.8.0 y v0.4.1, la primera con APK [A].
  - Se firma en el PC del autor con una clave «upload» que no está en el repositorio, y el APK va alineado para páginas de 16 KB ([R] `tools/package_android.sh` L5–7, L21–26 y L302–304).
  - `versionName` es la etiqueta tal cual («v0.12.0»). `versionCode` es el número de commits de la rama (`git rev-list --count HEAD`), así que siempre sube ([R] `android/app/build.gradle` L8–10 y L59–65).
- Catálogo público (recomplauncher.com): ficha `ico-pc`, «ICO PC» (ps2; windows, linux, macos y android), versión 0.12.0.
  - Coinciden paquete, firma, SDK mínimo, ABI y etiqueta (`android_tag` v0.12.0, versionCode 11872). No trae `android_saves`.
  - Etiquetas: Widescreen, Local Co-op, HD Textures, Mods, Keyboard & Mouse. `ai`: `{"uses":["code"],"by":"store"}` [P].
- IA: el README no dice nada. La marca del catálogo público la pone la tienda, no el autor. En el repositorio sí hay rastro de Claude Code: rutas `/tmp/claude-1005/-primary-dev-ico-pc/<sesión>/scratchpad/…` en `tools/native_frame_dumps.txt` L14–19, también en la etiqueta v0.12.0.
- Fuentes abreviadas:
  - **[R]** ico-pc en `main` (`bfe27a0`, 2026-12-03). Va 7 commits por delante de la etiqueta v0.12.0, que se compiló de `b25a043` (según `assets/VERSION.txt` del APK). Esos commits solo añaden documentación y comentarios: no cambian rutas ni formatos.
  - **[A]** el APK leído por rangos, sin descargarlo entero: `scripts/inspect-repo.mjs --android` y un lector por rangos para listar y leer ficheros sueltos.
  - **[G]** GitHub: releases e issues con `gh api`, consultados el 2026-12-06.
  - **[P]** catálogo público, `https://recomplauncher.com/pc-catalog-web.json`.
  - **[D]** la decompilación `nathanialf/ico` (su README).
  - «L…» son líneas.

## Qué pone el jugador

- **La imagen de uno de los siete discos** ([R] `README.md` L28–48 y L217–266; `docs/ANDROID.md` L28–36). Los datos de cada uno están en [R] `port/data/discs.c` L664–707:

  | Disco | Número | Nombre de la imagen | SHA-1 de la imagen | Bytes | Datos extraídos |
  |---|---|---|---|---|---|
  | Europeo (DVD) | SCES-50760 | `Ico_PAL` | `1017b53f6e80f41f823369b0be1d8c69f7e16dc6` | 907 706 368 | `ico.o2r` |
  | Japonés (CD) | SCPS-11003 | `Ico_JPN` | `95ee72becbc7fba85e9c0f6aa6fc932c705b37b3` | 559 693 824 | `ico-jpn.o2r` |
  | Coreano (DVD) | SCPS-56001 | `Ico_KOR` | `156b63e5824b03e60e0d45c4e86fc424d9e1dd1b` | 873 332 736 | `ico-kor.o2r` |
  | Norteamericano (CD) | SCUS-97113 | `Ico_USA` | `28851296e5179b7209c2a36fb64005350c9843d6` | 556 095 488 | `ico-ntsc.o2r` |
  | Asiático (DVD) | SCPS-55001 | `Ico_CN` | `9bc77511b08a78dd9f7f3ddabde07fb5682c51b1` | 873 889 792 | `ico-cn.o2r` |
  | Preview de agosto de 2001 (CD) | sin número | `Ico_AUG6` | `59b31fd8086cc256516c2b0c90bfefedc4fb50b1` | 555 812 864 | `ico-aug6.o2r` |
  | Demo de revista de junio de 2001 (DVD) | SCUS-97158 | `Ico_JUN26` | no tiene: se reconoce por el ELF y `DATA.DF` | 4 386 521 088 | `ico-jun26.o2r` |

- **Cómo la acepta** ([R] `port/data/extract.h` L30–47):
  - por el SHA-1 de la imagen entera (en un `.chd` o un `.bin`, el del ISO que llevan dentro);
  - si no cuadra, por el SHA-1 del ELF de arranque y el CRC-32 de cada miembro de `DATA.DF`, que vale para un volcado con otro relleno;
  - lo demás se rechaza con «… is not a disc image this port plays. … Other editions do not work.» (L67–72).
- **Formatos** ([R] `docs/ANDROID.md` L28–34 y L79–87; `docs/TROUBLESHOOTING.md` L626–640):
  - `.iso`, `.chd` (completo, no uno hecho como diferencia de otro) o `.bin`;
  - con `.bin` y `.cue`, en Android se elige el `.bin`: un `.cue` solo no es el disco. Un `.cue` con varios ficheros no vale;
  - la demo de revista necesita la imagen del disco entero de la revista, no solo la parte de ICO.
- **Qué cambia de un disco a otro** ([R] `README.md` L223–266):
  - el texto: el europeo trae español, inglés, francés, alemán e italiano;
  - los botones: el japonés, el coreano y el asiático confirman con Círculo;
  - 50 o 60 Hz, solo en el europeo.
  - Los menús propios del port pueden ir en español en todos (L246–249).

## Preparación

Todo ocurre en el móvil: **no hace falta un PC** ([R] `docs/ANDROID.md` L66–113).

1. **«Starting ICO» y «Preparing graphics»**, con cuenta, barra y tiempo estimado. Prepara los gráficos de Vulkan, y en algunos móviles tarda unos minutos (L68–78).
   - Lo repite tras cada versión que cambia los gráficos. Si se cierra a medias, al volver a abrirlo sigue en pasos más pequeños (L408–414).
   - Lo guarda en la caché de la app, `pipelines.vkcache` ([R] `port/platform/android/android_paths.h` L26).
2. **Pide la imagen con el selector del sistema** ([R] `android/app/src/main/java/com/defnf/icopc/IcoActivity.java` L727–800):
   - `ACTION_OPEN_DOCUMENT` sin filtro de tipo (`*/*`); si ninguna app lo atiende, `ACTION_GET_CONTENT`;
   - no guarda permiso persistente sobre el fichero;
   - el selector enseña todos los ficheros: si se elige mal, lo dice y pregunta en el siguiente arranque (`docs/ANDROID.md` L627–628).
3. **«Copying the disc image into the app»**: la copia a su carpeta como `Ico_PAL.iso` (o el nombre de su disco y su extensión). Con una imagen grande, unos minutos (L88–92; [R] `port/platform/android/iso_import.c`).
4. **«Opening the disc image», «Checking the disc image»** (calcula el SHA-1), **«Preparing the game's data»** y **«Finishing the game's data»** (L93–95).
   - Extrae a `{data}/ico.o2r` (o el `.o2r` de su disco, ver la tabla) los ficheros del disco que usa el juego.
   - Es un zip sin comprimir con un `meta.json` ([R] `port/data/archive.h` L1–30; `extract.h` L10–28).
5. **Borra su copia de la imagen** al terminar; el fichero del jugador no se toca (`docs/ANDROID.md` L112–113).
   - `keep_image=1` en `ico-pc.ini`, o `keep_image = true` en `[paths]` de `config.toml`, la conserva (L122–140; [R] `docs/OPTIONS.md` L1405–1409).

- **Cuánto tarda**: «a minute or two» la extracción ([R] `README.md` L193), más la copia de la imagen y la preparación de gráficos.
- **Espacio** (`docs/ANDROID.md` L37–42):
  - mientras se prepara, el tamaño de la imagen más 1,2 GB (con el disco europeo, unos 2,1 GB);
  - después, alrededor de 1 GB por disco preparado;
  - la demo de revista: unos 5,6 GB mientras se prepara y 280 MB después;
  - si no hay sitio, dice cuánto necesita y cuánto hay (L105–106).
- **Se puede parar** con Atrás mientras sale «Press Back to stop»: borra la copia y la próxima vez vuelve a preguntar (L108–110).
- **Sin selector**: si `Ico_PAL.iso` (o `.chd` o `.bin`, o el nombre de otro disco) ya está en `Android/data/com.defnf.icopc/files`, la usa sin preguntar y luego la borra (L115–120).
  - Para dejarla ahí hace falta un cable USB y un PC: desde Android 13, las apps de archivos del móvil no abren esa carpeta (L150–153).
- **Permisos**: ninguno de almacenamiento, ni «Acceso a todos los archivos». Solo `VIBRATE` y `DETECT_SCREEN_RECORDING` ([R] `android/app/src/main/AndroidManifest.xml` L27–36; [A]).
  - Los dos son normales y se conceden al instalar.
  - El segundo sirve para que el registro diga si se estaba grabando la pantalla cuando un fotograma se retrasó (Android 15+).
- **No acepta ficheros de otras apps**: su única actividad, `IcoActivity`, solo tiene MAIN/LAUNCHER, sin VIEW ni SEND (L82–96).
  - Tampoco lee argumentos de arranque: no sobrescribe `getArguments` de SDL (`IcoActivity.java` L45–49).
- **El APK no lleva datos del juego** ([A]; [R] `docs/LEGAL.md` L72–143):
  - 114 ficheros, 36,8 MB descomprimido. El grande es `lib/arm64-v8a/libmain.so` (25,6 MB).
  - Las 73 tablas de datos del juego (`ico2000.a`) van vacías en el binario y se rellenan al arrancar desde el ELF del disco del jugador.
  - `assets/state_legacy/<versión>-android/` son tablas de versiones anteriores del propio port: sus símbolos, los textos de su `.rodata` y los hashes de sus funciones. Sirven para cargar estados guardados con esas versiones ([R] `port/platform/state_legacy.h` L1–50).
  - `assets/libmain.syms.gz` son los símbolos del port, para los informes de fallo (`tools/package_android.sh` L8–12).
  - El código del juego es la decompilación de `nathanialf/ico`, que reconstruye byte a byte el ELF de los siete discos [D]. Es una decompilación (`kind: decomp`).
- **Actualizar**: el juego no tiene actualizador ni permiso de Internet. Se instala la versión nueva encima y las partidas se quedan (`docs/ANDROID.md` L54–59).
  - Una versión de prueba (`-rc`) que el autor pase en un issue puede impedir instalar encima la release. Entonces hay que desinstalarla, y eso borra las partidas (L61–64).

## Partidas

Todo va en la carpeta de la app, `{data}` = `/storage/emulated/0/Android/data/com.defnf.icopc/files` (`SDL_GetAndroidExternalStoragePath`). Si el almacenamiento compartido no se puede escribir, usa `{internal}` (`/data/user/0/com.defnf.icopc/files`), al que no llega nadie ([R] `port/platform/android/host_android.c` L76–112; `android_paths.h` L1–31; `docs/ANDROID.md` L219–221).

- **`{data}/memcard/<carpeta del disco>/`**: la tarjeta de memoria, en el formato de carpeta de PCSX2 (`icon.sys`, `boy_blk.ico`, el fichero de producto y `game.000`…) ([R] `docs/port/SAVES.md` L47–53).
  - Carpetas: `BESCES-50760ico` (europeo), `BISCPS-11003ico` (japonés), `BISCPS-56001ico` (coreano), `BISCPS-55001ico` (asiático), `BASCUS-97113ico` (norteamericano) y `BISCUS-97113ico` (demo de junio) (`docs/ANDROID.md` L164–168).
- **`{data}/memcard-preview/BASCUS-97113ico/`**: las del preview de agosto, aparte (L174–176).
- **`{data}/states/<disco>/slotN.ics`** y `slotN.png`: estados guardados (`android_paths.h` L17). Uno de otra versión puede volver al último punto de control en vez de seguir donde se guardó ([R] `docs/PORTABLE_MODE.md` L25–28).
- **`{data}/difficulty.toml`**: la dificultad de cada partida y los viajes de Permadeath acabados (`docs/PORTABLE_MODE.md` L46–48).
- **`{data}/achievements.toml`** (logros) y **`{data}/config.toml`** (ajustes).
- **Quién llega a ellas**:
  - ninguna otra app, desde Android 11;
  - las apps de archivos del propio móvil tampoco, desde Android 13;
  - un PC con cable USB, sí (`docs/ANDROID.md` L150–153).
- **Copia del propio juego**: Opciones > Extras > «Back up your data» ([R] `docs/OPTIONS.md` L1045–1071; `port/platform/backup.h` L1–60; `backup.c` L1084).
  - Guarda `ico-pc-backup-AAAA-MM-DD.zip` donde elija el jugador con `ACTION_CREATE_DOCUMENT` (Descargas, una tarjeta o la nube).
  - Lleva `memcard*`, `states/`, `config.toml`, `achievements.toml`, `difficulty.toml` y un manifiesto, `backup.txt`, que empieza por «ICO PC backup 1».
  - No lleva los datos extraídos, los registros, los packs ni `ico-pc.ini`.
  - «Restore from a backup» la vuelve a poner: el juego se cierra y la aplica al volver a abrirlo.
- **Copia del sistema** (copia de seguridad de Android y paso a otro móvil): `memcard/`, `memcard-preview/`, `config.toml`, `ico-pc.ini` y `achievements.toml`. Deja fuera los estados y `difficulty.toml` ([R] `android/app/src/main/res/xml/backup_rules.xml` y `data_extraction_rules.xml`).
- **Desinstalar borra la carpeta entera**, partidas incluidas (`docs/ANDROID.md` L223–226).
- **Compatibles con el PC**: es la misma tarjeta que en la versión de escritorio y que las tarjetas en carpeta de PCSX2 ([R] `docs/PORTABLE_MODE.md` L32–36). `mc_import`, que solo va en las descargas de PC, importa tarjetas `.ps2`, `.bin` y `.psu` (L130–177).

## Mods

- **Packs de texturas** ([R] `docs/TEXTURE_PACKS.md` L1–76):
  - los de PCSX2 valen tal cual (DDS o PNG, con los nombres de PCSX2);
  - van en `{data}/textures/<número>/replacements/`, con el número del disco (`SCUS-97113` también para el preview). La del disco que se juega la crea el juego (`docs/ANDROID.md` L192–200);
  - se encienden en Opciones > Picture > Texture pack;
  - en Android, el pack puede usar un octavo de la RAM y nunca más de 512 MB (L154–155).
- **Packs de modelos** ([R] `docs/MODEL_PACKS.md` L13–60 y L120–142): glTF (`.glb`, o `.gltf` con su `.bin`) con un código de 16 caracteres como nombre. Van en `{data}/models/<número>/replacements/`, y esas carpetas las crea el jugador (`docs/ANDROID.md` L205–210).
- **Exportar texturas**: Opciones > Extras > Export textures las deja en `textures/<número>/dumps`; ocupan unos 160 MB las del disco europeo (L201–204).
- **Comunidad**: no hay web de mods ni cargador de código. El pack conocido es «ICO PAL HD», de Sad Origami, en Ko-fi ([R] `README.md` L381). ReShade es solo para Windows (`docs/RESHADE.md` L7).
- **En Android** los packs solo se pueden copiar con un cable USB desde un PC, o con un gestor de archivos que llegue a `Android/data`.
- **Traducciones de aficionados** ya integradas: dos al ruso y una al portugués de Brasil (`README.md` L360–369).

## Logros

- **30 logros propios del port**, 2 de ellos secretos, en Opciones > Achievements ([R] `port/game/achievements.c` L302–337; `docs/OPTIONS.md` L960–973).
  - Grupos: historia (15), sombras y Yorda (6), sofás (2), armas (3) y retos (4).
  - Uno secreto no se puede conseguir en el disco norteamericano, el preview ni la demo.
- **Fichero**: `{data}/achievements.toml`, con `version = 2`, `[stats]` (enemigos, tiempo de la mano, guardados, partidas acabadas, sofás y fases visitadas) y `[unlocked.<id>]` con `time = "AAAA-MM-DDTHH:MM:SSZ"` y `play_time` en segundos (`achievements.c` L412–418).
  - Los ids no cambian nunca (L293).
- No cuentan con el modo desarrollador ni con las pocas opciones de Gameplay que cambian el juego (`docs/OPTIONS.md` L594–599).
- Es un fichero del propio juego, no de RecompAchievements: leerlo no choca con la regla de `RL_SESSION`.

## Ajustes

- **Menú del juego** (Opciones, en la portada y en la pausa): Display, Picture, Effects, Graphics, Graphics driver (solo en Adreno con Android 9+), Audio, Controls, Gameplay, Difficulty, Language, Achievements, Extras, Save states y Photo mode ([R] `docs/OPTIONS.md`).
- **Ficheros**:
  - `{data}/config.toml` (TOML, con notas) ([R] `docs/OPTIONS.md` L1322–1409; `docs/ANDROID.md` L342–346 y L372–374):
    - `[video]`: `backend`, `gpu_driver` (solo Android), `show_fps`, `upscaling` (`off`, `fsr1` o `fsr3`), efectos, CRT…;
    - `[input]`: `rumble`, `button_pictures`…;
    - `[game]`: `achievements`, `circle_back`;
    - `[paths]`: `keep_image` (Android);
    - `[dev]`: `frame_rate_pin`, `present_fallback`;
    - y además `[photo]`, `[characters]` y `[touch]`.
  - `{data}/ico-pc.ini` (`clave=valor`, propio del dispositivo): `keep_image`, `dump_every`… En Android, `portable=` no se usa ([R] `docs/PORTABLE_MODE.md` L70–72).
- **Lo más útil en el móvil** (`docs/ANDROID.md` L283–319):
  - Frame rate: en Android arranca a 60. Original es lo más ligero. Con un número, pide a la pantalla esa frecuencia (Android 11+).
  - Resolution: 1x es lo más ligero. Auto baja sola de 3x a 1x si el móvil no llega.
  - Aspect ratio Auto llena las pantallas anchas.
  - Gameplay > Analogue stick fix: correr en cualquier dirección.
  - Graphics driver: paquetes de controladores de la comunidad para Adreno, en zip (L516–611).
- **Controles** (`docs/ANDROID.md` L234–281; [R] `docs/CONTROLS.md` L5–12 y L385–557):
  - táctil, como un mando de PlayStation, que se desvanece; tamaño, opacidad y «Edit layout» para cada forma de sujetar o doblar el móvil; en los plegables se aparta del pliegue; L3 y R3 según las opciones;
  - mando Bluetooth o USB con vibración (el táctil se esconde), y teclado (Esc hace de Atrás);
  - Atrás abre la pausa; sin mando, vibra el móvil;
  - dos jugadores: tras acabar el juego, Gameplay > Players; un segundo mando lleva a Yorda.

## Requisitos

- Android 8 o superior (API 26), de 64 bits (arm64-v8a). No hay versión de 32 bits ([A]; `docs/ANDROID.md` L11–20).
- **Vulkan 1.1, o 1.0 con `VK_KHR_maintenance1`** ([R] `docs/TROUBLESHOOTING.md` L653–656; `AndroidManifest.xml` L9–19).
  - El manifiesto marca `android.hardware.vulkan.version` 0x400003 (1.0.3) como obligatorio, pero eso solo filtra en las tiendas.
  - Si el controlador del móvil no puede, en Adreno con Android 9+ ofrece elegir un paquete de controlador (`docs/ANDROID.md` L583–611).
- **Espacio**: el tamaño de la imagen más 1,2 GB al prepararlo; luego, alrededor de 1 GB por disco.
- **RAM**: no la dice.
- **Dispositivos con registro** ([R] `docs/port/evidence/android/DEVICES.md`, añadido a `main` después de v0.12.0):
  - Pixel 10 Pro Fold (el del autor, PowerVR);
  - Retroid Pocket 6 y Odin 2 Portal (Adreno 740), Galaxy A36 (Adreno 710) y uno con Adreno 810;
  - moto g24 (Mali-G52), lento: de 8 a 16 fps en las escenas pesadas; Moto G54 (PowerVR); Galaxy A12 (Mali-G52), alrededor de 1 fps en v0.7.8;
  - un Adreno 505 con Android 8 no arrancaba en v0.9.6;
  - ningún Xclipse, Immortalis ni Mali-G31 ha mandado registro;
  - el Logitech G Cloud (Android 11, Adreno 618) está sin confirmar (`docs/ANDROID.md` L21–27).
- Va más lento que en un PC (L613–630).
- **Issues abiertos** (15 [G]): ninguno de Android.
  - #201 (OpenGL ES para los Mali-G31 de las consolas Linux) no es de Android; #168 recoge opiniones sobre plataformas.
  - Los de Android de los últimos meses están cerrados: #161 (se quedaba en «Preparing graphics» al actualizar en un Retroid Pocket 6; arreglado en 0.9.5 y 0.9.6), #158 (Android 8, desde 0.10.0), #145 (Android 11, Vulkan 1.1), #123 (Adreno 740) y #179 (moto g24, cerrado el 2026-12-03).

## Enlaces

- Repositorio: https://github.com/nathanialf/ico-pc
- Guía de Android: https://github.com/nathanialf/ico-pc/blob/main/docs/ANDROID.md
- Página de descargas: https://nathanialf.github.io/ico-pc/
- Decompilación original: https://github.com/nathanialf/ico
- Pack de texturas ICO PAL HD (Sad Origami): https://ko-fi.com/s/7c0e3e044f
- Problemas: https://github.com/nathanialf/ico-pc/issues
- No tiene Discord. La wiki está activada pero vacía.

## Qué hace ya el launcher y qué falta

Con la primera versión de la app Android:

- **Instalar y actualizar**: la expresión cubre las 60 APK y el paquete y la firma no han cambiado nunca, así que instalar encima funciona.
  - El juego no se actualiza solo, y publica muy a menudo (60 versiones en 56 días): el aviso del launcher es el único que va a tener el jugador.
  - Para saber si está al día basta comparar la etiqueta con `versionName`, que es igual («v0.12.0»).
- **Abrir** (`IcoActivity`) y **desinstalar**.
- **Enseñar** requisitos, pasos, dónde están las partidas y enlaces.

Falta, por prioridad:

1. **Aviso al desinstalar** (alta): desinstalar borra `Android/data/com.defnf.icopc/files`, partidas incluidas. Antes, abrir el juego y hacer «Back up your data».
2. **Comprobar el móvil antes de instalar** (alta; sirve para todo el catálogo): arm64-v8a y `FEATURE_VULKAN_HARDWARE_VERSION` ≥ 0x400003.
   - Motivo: instalado a mano, el APK entra igual y el juego solo avisa al arrancar.
3. **Aviso al actualizar** (media):
   - cerrar las demás apps, porque el primer arranque vuelve a preparar los gráficos durante unos minutos;
   - guardar en la tarjeta antes, porque los estados guardados de la versión anterior pueden volver al último punto de control.
4. **Partidas a la nube privada con la copia del propio juego** (media):
   - pedir con SAF una carpeta del almacenamiento compartido (por ejemplo, `Documents/Recomp Launcher/ICO`);
   - que el jugador guarde ahí «Back up your data» y subir ese zip a `recomp-launcher-data`;
   - al revés, dejar el zip en esa carpeta para «Restore from a backup».
   - No es automático: lo pulsa el jugador dentro del juego.
5. **Logros a partir de esa copia** (baja): leer `achievements.toml` del zip (30 ids fijos). Es un fichero del propio juego.
6. **Versiones `-rc`** (baja): si el APK instalado tiene el mismo paquete pero un `versionCode` mayor que el de la release, explicarlo en vez de fallar al instalar.

No alcanzable:

- **Escribir o leer en su carpeta**: dejar la imagen del disco con su nombre, instalar packs de texturas o de modelos, dejar paquetes de controladores en `drivers`, o tocar `config.toml`, `ico-pc.ini` y `achievements.toml`.
  - Motivo: todo está en `Android/data` de otro paquete, cerrado desde Android 11.
- **Pasarle la imagen o un pack a la app**.
  - Motivo: no acepta VIEW ni SEND, y no lee argumentos de arranque.
- **Comprobar la imagen en el launcher**.
  - Motivo: el juego ya la comprueba (SHA-1, o ELF y `DATA.DF`) y el launcher no podría entregársela.

## Fuentes

- Releases: https://github.com/nathanialf/ico-pc/releases/tag/v0.12.0 · lista: `gh api repos/nathanialf/ico-pc/releases` (65 releases). Firma comprobada en los APK de v0.12.0, v0.11.16, v0.11.15, v0.10.0, v0.8.0 y v0.4.1.
- Android (https://github.com/nathanialf/ico-pc/tree/main/android):
  - `app/src/main/AndroidManifest.xml`, `app/build.gradle`;
  - `app/src/main/java/com/defnf/icopc/IcoActivity.java`;
  - `app/src/main/res/xml/backup_rules.xml`, `data_extraction_rules.xml`.
- Código (https://github.com/nathanialf/ico-pc/tree/main/port):
  - `platform/android/host_android.c`, `android_paths.h`, `iso_import.c`;
  - `data/discs.c`, `data/archive.h`, `data/extract.h`;
  - `game/achievements.c`, `platform/backup.h`, `platform/backup.c`, `platform/state_legacy.h`.
- Herramientas: `tools/package_android.sh`, `tools/native_frame_dumps.txt`.
- Documentación (https://github.com/nathanialf/ico-pc/tree/main/docs):
  - `README.md`, `LICENSE`, `ANDROID.md`, `OPTIONS.md`, `CONTROLS.md`, `PORTABLE_MODE.md`;
  - `TEXTURE_PACKS.md`, `MODEL_PACKS.md`, `RESHADE.md`, `TROUBLESHOOTING.md`, `FAQ.md`, `LEGAL.md`;
  - `port/SAVES.md`, `port/evidence/android/DEVICES.md`.
- Issues: https://github.com/nathanialf/ico-pc/issues (abiertos y cerrados de Android, consultados el 2026-12-06).
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json (ficha `ico-pc`; imágenes en `/media/pc-ico-pc-*`).
- Decompilación original: https://github.com/nathanialf/ico (README).
