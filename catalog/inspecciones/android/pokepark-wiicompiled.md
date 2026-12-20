# PokéPark Wii: Pikachu's Adventure · PokePark Wiicompiled (Android)

> **Entra en los dos catálogos porque lo decidiste tú (2026-12-20), sabiendo lo que trae.** El APK trae el código del juego ya traducido y compilado: `lib/arm64-v8a/libpokepark.so` (29.725.560 bytes) lleva las funciones de `main.dol` pasadas a C y compiladas para arm64 ([S] `recomp/README.md` L3–11 y L476–479). Del disco del jugador salen los gráficos, el sonido, los textos y el `main.dol`, que el juego lee de la imagen y comprueba por su SHA-1. La primera regla de `CLAUDE.md` es que el juego sale siempre de la copia del jugador: aquí el código del juego llega con la descarga. Lo viste así y decidiste añadirlo igualmente, también al catálogo de PC ([PC]). No es una excepción general: otro proyecto que haga lo mismo necesita otra vez tu decisión.

- Repositorio: MildRain479/PokePark-Wiicompiled · Licencia: CC0-1.0 · Inspeccionado: 2026-12-20
- Última release: `v0.2.0-beta` (2026-11-23) · Fichero: `PokePark-Wiicompiled-v0.2.0-beta-android-arm64.apk` (28,5 MB; 29.924.860 bytes, sha256 `f3904cd4180a6a1c2b121145e5c68692f1015a05e1b8e0f4b1807d483c15a1a2`, el `digest` de GitHub) · `asset`: `^PokePark-Wiicompiled-v[0-9][^/]*-android-arm64\.apk$`
  - Las 10 releases (de `v0.1.0-beta`, 2026-11-03, a `v0.2.0-beta`) traen su APK con este mismo nombre, junto al zip de Windows. Llevan «-beta» en la etiqueta, pero ninguna está marcada como preliminar ([GH] releases).
  - No hay variante de 32 bits ni zip: el APK va suelto.
- APK: paquete `io.github.pokeparkrecomp` · versión 0.2.0 (versionCode 10) · SDK mínimo 30 (Android 11), objetivo 34 · ABI arm64-v8a · firma SHA-256 `d8114211e2fdf9b96f703147f746044cf5dde709512507621c3ec8f36d22a45b` (esquemas v1, v2 y v3), **la misma en las 10 releases** ([APK]).
  - versionCode sube de uno en uno: 1 en la 0.1.0 y 10 en la 0.2.0. versionName es la versión sin «-beta» (la 0.1.0 dice «0.1»).
  - **La firma es la clave de depuración del autor.** El certificado es «CN=Android Debug, O=Android, C=US» (RSA de 2048 bits, válido del 2026-10-06 al 2056-09-28) ([APK]). `build.py` firma con `~/.android/debug.keystore` del PC donde compila, y si no existe crea una nueva ([S] `tools/recomp/build.py` L430–441).
    - Ha sido la misma en las 10 versiones, así que se apunta `signature`.
    - Si el autor cambia de PC o borra esa carpeta, la siguiente versión saldrá con otra clave y no se podrá instalar encima.
  - No es depurable: la versión publicada se compila con `--public`, sin `--debug-mode` ([S] `build.py` L404–416).
  - Gráficos: Vulkan 1.3, declarado como obligatorio (`uses-feature android.hardware.vulkan.version 0x403000`, [S] `recomp/android/AndroidManifest.xml` L17–18). El juego lo comprueba al arrancar (ver «Requisitos»).
  - Permisos: solo `INTERNET` (la búsqueda de versiones nuevas) y `VIBRATE` (la vibración) (L12–15). **Ninguno de almacenamiento**: todo pasa por los selectores de Android.
  - Sin `allowBackup` (de serie, la copia de seguridad de Android está permitida) (L22–29).
  - Contenido: 107 ficheros. `libpokepark.so` es casi todo; además, `assets/prompts` (iconos de los botones) y `assets/licenses` (las licencias de nod y sus bibliotecas) ([APK]; [S] `recomp/README.md` L491–492).
- Catálogo público (recomplauncher.com): ficha `pokepark-wiicompiled` («PokePark Wiicompiled», windows y android, 0.2.0-beta). Coinciden paquete, firma, SDK mínimo y ABIs. `ai: {"uses":["code"],"by":"store"}`.
- No hay otro candidato: el mismo repositorio publica PC y Android, y no es un fork.
- **Hecho con IA.** Los 83 commits del repositorio llevan «Co-Authored-By: Claude Opus 5.5» ([GH] commits).
- Fuentes abreviadas:
  - **[S]** el repositorio en `v0.2.0-beta` (commit `339f9e3b`), leído con la API de GitHub;
  - **[APK]** lectura por rangos de los 10 APK, de v0.1.0-beta a v0.2.0-beta (manifiesto y firma), con `scripts/inspect-repo.mjs --android` y un script propio sobre `scripts/apkparse.mjs`;
  - **[GH]** la API de GitHub: releases, issues y commits (2026-12-20);
  - **[GB]** la API de GameBanana (2026-12-20);
  - **[PC]** el informe de PC, [pokepark-wiicompiled.md](../pokepark-wiicompiled.md);
  - **[L]** este launcher, en la rama `sergio/android-copias-partidas` (sobre `f9b8b5a`).
  - «L…» son líneas.

## Qué pone el jugador

- **Su imagen del disco de EE. UU., R8AE01, revisión 0**, como en el PC ([PC] «Qué pone el jugador»): RVZ, ISO, WBFS, WIA, CISO y parecidas ([S] `README.md` L42–44).
  - El juego la comprueba al elegirla: que esté completa y no sea una NKit, el id del disco, la partición del juego y el SHA-1 de `main.dol` ([S] `recomp/boot/disc_image_android.c` L46–85). Si algo no vale, lo dice (en inglés) y la vuelve a pedir ([S] `recomp/gpu/window_android.c` L447–461).
  - La europea y la japonesa no sirven para jugar (issue #11). Sí sirven, dentro del juego, para hacer los paquetes de idioma (ver «Ajustes»).
- **Nada más:** ni actualizaciones, ni claves, ni otros ficheros del juego.

## Preparación

- **No hay nada que preparar fuera del juego.** Al abrirlo la primera vez, la app enseña un cuadro «PokePark» con el texto «PokePark plays from your own copy of the game: a disc image of PokePark Wii: Pikachu's Adventure (USA)…» y dos botones, «Choose disc image» y «Quit» ([S] `window_android.c` L393–395 y L491–500; `PokeParkActivity.java` L389–412).
  - «Choose disc image» abre el selector de Android (`ACTION_OPEN_DOCUMENT`, cualquier tipo). Vale un fichero de la nube: lo abre en otro hilo (L630–656).
  - **Juega directamente desde la imagen**: no extrae nada. nod lee la partición del juego, descifrada y descomprimida, por el descriptor que da Android ([S] `recomp/README.md` L484–492; `disc_image_android.c` L1–8).
  - La app guarda el permiso para leerla y la recuerda. Si la mueves o la borras, la vuelve a pedir ([S] `README.md` L42–44; `PokeParkActivity.java` L97–106).
- **Antes de pedirla, mira la GPU.** Sin Vulkan 1.3 y lo que usa su renderizador, dice «PokePark needs a GPU with Vulkan 1.3…», nombra lo que falta y solo deja cerrar ([S] `window_android.c` L424–429 y L482–486; `PokeParkActivity.java` L372–387).
- **Un juego extraído** en `{data}/R8AE01/sys` y `{data}/R8AE01/disc` (con `adb push`, como lo pondría el autor) se usa en lugar de la imagen ([S] `recomp/README.md` L494–505; `window_android.c` L351–362). No hace falta, y el launcher no debe ponerlo.

## ¿Lleva datos del juego?

- **El código del juego, sí**, traducido y compilado en `libpokepark.so` (ver arriba). Es lo que decidiste aceptar.
- **Datos del disco, no.** Ni gráficos, ni sonido, ni textos, ni el propio `main.dol`: la inspección no encontró ficheros de datos del juego, y los `assets` son solo iconos de botones y licencias ([APK]).

## Ficheros de otras apps (VIEW)

- **Ninguno.** La única actividad, `.PokeParkActivity`, solo tiene `MAIN` y `LAUNCHER` ([S] `AndroidManifest.xml` L30–41). La imagen del disco, el otro disco para los idiomas, la partida que se importa, el zip que se exporta y la carpeta de las fotos se eligen siempre con los selectores de Android, desde el juego.

## Partidas

- **Ficheros.** Los de la Wii, como en el PC: `GD0` a `GD3`, `GWD`, `Pic0` a `Pic3` y `banner.bin`, unos 12 MB casi todo ceros ([S] `README.md` L129–131; `recomp/boot/wii_save.c` L601–606 y L644–646).
  - Se escriben directamente sobre cada fichero, sin temporales ni `.bak` ([S] `recomp/patches/hle_nand.c` L94–124).
  - El autoguardado (apagado de serie) guarda al hacer un amigo o al entrar en otra zona ([S] `recomp/patches/hle_autosave.c` L1–20).
- **Ruta: `{data}/R8AE01/nand/title/00010000/52384145/data`**, es decir, `Android/data/io.github.pokeparkrecomp/files/R8AE01/nand/…` ([S] `README.md` L121–125; `window_android.c` L464 y L491–494; `recomp/boot/boot.c` L717–720).
  - La carpeta aparece al abrir el juego la primera vez ([S] `README.md` L128).
  - Desde Android 11 no llega ninguna otra app, salvo este launcher con su servicio de partidas de `Android/data` ([L] `AdbAccess.kt` y `SaveServer.kt`). El README propone un gestor de archivos que pida acceso a esa carpeta (CX File Explorer) o el PC por USB (L122–126).
  - **Se borra al desinstalar.**
  - La copia de seguridad de Google podría guardarla (la app no la prohíbe), pero no está comprobado. Tiene un tope de 25 MB por app, y la misma carpeta puede llevar paquetes de idioma y de texturas.
- **Importar y exportar**, como en el PC, en Options > Gameplay desde la pantalla de partidas ([PC] «Partidas»):
  - **Import Wii save** pide el `data.bin` de una Wii, los ficheros de la carpeta de Dolphin (varios a la vez) o un zip de ellos ([S] `PokeParkActivity.java` L452–471). Deja la de antes en `52384145/data before import`, al lado, y reinicia el juego en otro proceso (L566–578; `wii_save.c` L312–345).
  - **Export Wii save** pide dónde guardar «PokePark Wii save.zip» ([S] `PokeParkActivity.java` L479–496).
  - Si Android cierra el juego mientras el selector está abierto, la importación se termina al volver a abrirlo ([S] `recomp/boot/save_import_android.c` L1–14; `boot.c` L721–723).
- **Junto a la partida, en `{data}`** (nada de esto es partida):
  - `R8AE01/nand/shared2/sys/SYSCONF` y `R8AE01/nand/title/00000001/00000002/data/setting.txt`: los ajustes de sistema que el juego crea o completa al arrancar ([S] `hle_nand.c` L35–40);
  - `languages/<Idioma>/`: los paquetes de idioma hechos con tu otro disco. **Llevan datos de ese disco** ([S] `recomp/boot/settings.c` L91–112; `recomp/boot/langpack.c` L1–20);
  - `textures/`: packs de texturas (ver «Mods»);
  - `env.txt` y `env_test.txt`, si los hay: variables para pruebas del autor, que el juego lee al arrancar ([S] `window_android.c` L364–387). **El launcher nunca debe escribirlos**;
  - un juego extraído en `R8AE01/sys` y `R8AE01/disc`, si alguien lo puso.
- **En los datos privados de la app (`{internal}`)**: `settings.ini` y la caché de Vulkan (`vk_pipelines.bin`) ([S] `window_android.c` L476–477; `recomp/gpu/vk_backend.c` L2578–2595). No llega nadie, y se borran al desinstalar.
- **Fotos.** Copiar fotos a la tarjeta SD desde el álbum de Misdreavus pide una carpeta cada vez, empezando en la de la otra vez, y guarda allí cada foto como JPEG ([S] `recomp/boot/sdcard_android.c` L1–8; `PokeParkActivity.java` L414–450). Esas sobreviven a la desinstalación.
- **Qué no copiar:** `languages/`, `textures/`, `R8AE01/disc` y `R8AE01/sys`, `SYSCONF`, `setting.txt` y `env*.txt`.
- **Actualizar.** El APK nuevo se instala encima y las partidas se quedan: lo dicen las notas de cada versión («install over the old app; your saves are kept») ([GH]).

## Partidas compartidas con el PC

- **Con la nube del juego de PC `pokepark-wiicompiled`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-pokepark-wiicompiled` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [PC], «Partida compartida con Android».
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{data}/R8AE01/nand/title/00010000/52384145/data` (carpeta, sin exclusiones) con `{install}/R8AE01/nand/title/00010000/52384145/data` del PC.
  - 1, `{install}/settings.ini`: no. Lleva claves de cada sistema y el juego reescribe el fichero entero con las suyas ([S] `settings.c` L275–368). En el móvil, además, está en `{internal}`.
- **Mismo formato.** `hle_nand.c`, `hle_ios.c` y `wii_save.c` son los mismos en Windows y en Android: solo cambia la carpeta raíz. Es la partida de la Wii, así que también vale la de Dolphin o la de una Wii.
- **Versiones.** El APK dice `0.2.0` y la release del PC `v0.2.0-beta`: los tres primeros números coinciden y el launcher no avisa ([L] `src/shared/savesync.ts` L149–158). No hace falta `versions: "own"`. El formato no depende de la versión del port.
- **Hace falta el servicio de partidas de `Android/data`**: emparejar una vez con la depuración inalámbrica (Ajustes → «Partidas de Android/data»). Pide Android 11, como el juego.
- **Con el juego cerrado del todo.** El juego lee las partidas solo al arrancar. En segundo plano se queda en pausa ([S] `recomp/README.md` L524–525), y al guardar escribiría encima su partida de antes. Hay que quitarlo de Recientes antes de cambiar de partida.
- **En `fromApp`, desde la 0.6.1.** Las apps publicadas (hasta la 0.6.0) solo comparten partidas de `{storage}` ([L] `git show f9b8b5a:…/SaveFiles.kt` L31), y ni siquiera leen `fromApp`. La entrada va en el grupo de la primera versión que sabe usar `{data}`.
- **Lo que lee el jugador** (`note`): «La partida pasa tal cual entre el PC y el móvil (también vale la de Dolphin o la de una Wii). Hace falta el acceso a Android/data (Ajustes → «Partidas de Android/data»). Abre el juego una vez en el móvil antes de la primera copia, y cambia de partida con el juego cerrado del todo (quítalo de Recientes): si sigue en segundo plano, guardaría encima la de antes. Los ajustes no se comparten.»

## Mods

- **Packs de texturas de Dolphin**, en `{data}/textures/<pack>` ([S] `README.md` L159–162; `recomp/boot/texpack.c` L168–181). Options > Display > Texture pack los enciende y apaga. Usa una caché de 256 MB.
  - Se ponen con un gestor de archivos que llegue a `Android/data` o desde el PC por USB. El servicio del launcher solo toca carpetas de partidas: no los pone.
  - En GameBanana está el pack HD de R8AE01 (mods/558970): 3056 texturas reescaladas con IA, unos 3,2 GB en tres `.rar` ([GB]). En un móvil pesa mucho, y nadie lo ha probado con el port.
- **Nada más:** no carga mods de código.

## Logros

- No tiene ([PC] «Logros»).

## Ajustes

- **Menú propio:** Options, en el PokéPark Pad y en la pantalla de partidas. Se abre tocando la pestaña Options del Pad o el botón Options de la pantalla de partidas, y se maneja con el dedo o con el mando ([S] `input_android.c` L16–18; `recomp/boot/options.c` L1–17).
  - Secciones: Display, Controller, Gameplay, Audio y, solo en portátiles con dos pantallas, Dual screen ([S] `options.c` L52–58).
- **Fichero:** `{internal}/settings.ini` ([S] `window_android.c` L476–477). El launcher no llega: ni los enseña, ni los cambia, ni los copia.
- **Claves que valen en Android** ([S] `settings.c` L281–366):

  | Sección | Claves |
  |---|---|
  | `[display]` | `scale` (0 ajusta a la pantalla, o 1 a 6), `msaa`, `frame_rate` (30, 60, 120, 144, 165, 240), `fov` (80–150), `aniso`, `aspect` (4:3, 16:9, 16:10, 21:9), `texture_pack` |
  | `[dual_screen]` | `on`, `swap`, `minimap_top`, `friends_list`: solo en portátiles con dos pantallas |
  | `[gameplay]` | `text_speed`, `berries`, `prices`, `damage_dealt`, `damage_taken`, `chase_speed`, `autosave` |
  | `[language]` · `[audio]` | `text` · `music`, `effects`, `cries_volume`, `cries` |
  | `[updates]` | `check` (1 de serie) |
  | `[controller]` | `rumble`, `dead_zone`, `camera_speed`, `invert_tilt`, `invert_turn`, `icons`, `nintendo_layout`, `gyro_aim`, `gyro_speed`, `gyro_steer`, `touch_controls` y dos botones por acción |

- **Lo que no hay en Android:** pantalla completa (siempre la llena), elegir la API gráfica (solo Vulkan), teclado y ratón ([S] `recomp/README.md` L514–516).
- **Idiomas.** Options > Gameplay > Language pack pide la imagen del disco japonés o europeo y hace el paquete en unos minutos, mientras juegas ([S] `README.md` L219–233; `PokeParkActivity.java` L498–521). Language y Cries language cuentan al siguiente arranque.
- **Busca versiones nuevas** al arrancar, si `[updates] check` está a 1 (de serie). Pregunta a la API de GitHub sin sesión desde la parte Java de la app ([S] `recomp/boot/update.c` L1–10; `PokeParkActivity.java` L115–125). Gasta una consulta del mismo cupo sin sesión que usa el launcher en esa conexión. No descarga nada: Options > Display > Updates abre la página.

## Controles

- **Táctil** ([S] `input_android.c` L1–21; `README.md` L46–49):
  - a la izquierda, un stick (las direcciones de la cruceta y el movimiento libre);
  - abajo a la derecha, 2 (saltar), 1 (correr), A (Impactrueno), B (cámara), Shake y Shake 2;
  - arriba a la izquierda, −, + y View (primera persona);
  - arrastrar en el resto de la pantalla gira la cámara.
  - Se ocultan al usar un mando, o siempre con Options > Controller > Touch controls apagado.
  - El issue #10 (abierto) pide mejoras del menú de opciones con el dedo.
- **Mando** Bluetooth o USB, con los botones reasignables (dos por acción) y los iconos del mando que uses ([S] `README.md` L171–185).
  - Vibración (desde la 0.2.0): la del mando que se pulsó el último, o la del propio portátil ([S] `input_android.c` L496–503; `AndroidManifest.xml` L14–15).
- **Giroscopio** del propio móvil o portátil, para apuntar y para dirigir en los minijuegos. Viene apagado (Options > Controller) ([S] `input_android.c` L625–679; `README.md` L194–199).
- **Sin teclado ni ratón** ([S] `input_android.c` L1–4).
- **Atrás** del móvil no hace nada: no sale del juego (sí el gesto de Inicio). El Atrás de un mando cuenta como B ([S] `input_android.c` L73 y L184–191).
- **Pantalla doble** (AYN Thor): la segunda pantalla hace de PokéPark Pad, con la lista de amigos y el mapa ([S] `README.md` L51–58).
  - Solo en aparatos sin teléfono, con un mando y con una segunda pantalla integrada ([S] `PokeParkActivity.java` L229–239).
  - El Dual Screen Add-On de Retroid debería ir igual, pero no está probado.
- **Pantalla:** solo apaisada (`sensorLandscape`), sin ventana partida ([S] `AndroidManifest.xml` L33–34). Mientras juegas, la pantalla no se apaga ([S] `window_android.c` L475).

## Requisitos

- **Android 11** o más nuevo (API 30), en un móvil o portátil de **64 bits (arm64)** ([S] `README.md` L60–62).
- **GPU con Vulkan 1.3** y lo que usa su renderizador ([S] `window_android.c` L424–429).
  - El `uses-feature` solo filtra en Google Play: instalado a mano, el APK se instala igual, y el juego lo dice al arrancar.
  - La ficha del launcher ya enseña el Vulkan del móvil junto al que pide el juego ([L] `src/android/src/views/Game.tsx` L348). No impide instalar.
- **Probado** en un móvil con Adreno 830 y en el AYN Thor ([S] `README.md` L60–62 y L325–326).
- **Espacio:** el APK ocupa 28,5 MB. El disco se lee en su sitio, sin copiarlo. Los paquetes de idioma y de texturas suman aparte.
- **Internet:** solo para buscar versiones nuevas.
- **Lo que falta del juego** ([S] `README.md` L316–326): algunos efectos gráficos poco usados, el altavoz del Wii Remote, y el puntero y el Nunchuk (que el juego no necesita).
- **Issues** (a 2026-12-20; [GH]):
  - abiertos: #10 (Android: el menú de opciones con el dedo) y #11 (los discos europeo y japonés no valen, a propósito). El #9 es de Windows;
  - cerrado: #8, los tirones de los controles táctiles, arreglados en la 0.2.0. La pantalla negra al volver al título que contaba el mismo issue no se pudo reproducir.

## Enlaces

- Repositorio: https://github.com/MildRain479/PokePark-Wiicompiled
- Jugar en Android: https://github.com/MildRain479/PokePark-Wiicompiled#playing-on-android
- Traer una partida de la Wii o de Dolphin: https://github.com/MildRain479/PokePark-Wiicompiled#bringing-over-a-save-from-a-wii-or-dolphin
- Idiomas: https://github.com/MildRain479/PokePark-Wiicompiled#language-and-audio
- Issues: https://github.com/MildRain479/PokePark-Wiicompiled/issues
- Packs de texturas: https://gamebanana.com/games/10593
- No tiene Discord, wiki con páginas ni web propia.

## Qué hace ya el launcher y qué falta

Con la entrada, desde la versión de la app que sabe usar `{data}` (va en `fromApp`):

- **Instalar y actualizar.**
  - Elige el APK con `^PokePark-Wiicompiled-v[0-9][^/]*-android-arm64\.apk$` y comprueba el SHA-256 contra el `digest` de GitHub.
  - Comprueba el paquete `io.github.pokeparkrecomp`, la firma `d8114211…` (la clave de depuración del autor, estable desde la 0.1.0), el Android 11 y el arm64.
  - versionCode sube en cada versión (10 = 0.2.0).
- **Abrir el juego** por su actividad principal (`.PokeParkActivity`).
- **Desinstalar**, avisando antes: se borran las partidas (están en `Android/data`), los ajustes, los paquetes de idioma y los de texturas. La imagen del disco y las fotos se quedan.
- **Enseñar** los requisitos, los pasos, dónde está la partida y los enlaces.
- **Copias de la partida** en GitHub y **partida compartida con el PC**, con el servicio de partidas de `Android/data`.

Pendiente y alcanzable:

1. **Probar en el móvil la partida compartida** (prioridad alta), con la app de pruebas y sin tocar el juego del usuario sin que él lo pida:
   - que, tras restaurar una copia del PC, el juego la abra y pueda guardar encima. Los ficheros los escribe el servicio, no la app del juego, y el juego los abre para escribir (`r+b`);
   - qué pasa si se restaura antes del primer arranque, cuando la carpeta aún no existe;
   - que el PC ponga la copia que subió el móvil.

   En un móvil con Android 16, con la app de pruebas, ya se ha visto (2026-12-20):
   - emparejar con la depuración inalámbrica y que el servicio arranque solo al abrir la app, también tras actualizarla;
   - que el servicio lee la carpeta `data` sin cambiarla: las fechas de los ficheros siguen siendo las de cuando guardó el juego;
   - que la copia llega a `saves-pokepark-wiicompiled` del repositorio privado en cuanto se inicia sesión, con los 10 ficheros iguales byte a byte (el SHA-256 de cada uno);
   - que la ficha dice «A salvo» y «Sí · El PC ya puede usarla», en verde.

   En el navegador, con el plugin imitado y un GitHub falso, ya se ha visto (2026-12-20):
   - la copia va a la release del PC (`saves-pokepark-wiicompiled`) y solo lleva la carpeta `data`, en `e0`. No entran `env.txt`, `languages`, `textures` ni `shared2`;
   - la ficha dice «A salvo» y «Sí», en verde;
   - sin el acceso dice «Sin copia» y «⚠ Sí», con el botón «Configurar el acceso». También en el modo Deck, apaisado y de pie.
2. **Avisar antes de restaurar si el juego sigue abierto** (prioridad media). Con el servicio de partidas se puede ver si su proceso vive; hoy solo lo dice la nota. Vale para cualquier juego: el que esté en pausa en segundo plano guardaría encima la partida de antes. La del móvil no se pierde (el launcher la guarda antes de restaurar), pero la restaurada no llegaría al juego.
3. **Avisar de la clave de depuración** (prioridad media): va en `notes`. Si un día cambia, el launcher no podrá instalar encima, y desinstalar borra la partida. Antes, una copia en GitHub o Export Wii save.
4. **Avisar antes de instalar si el móvil no tiene Vulkan 1.3** (prioridad baja). Hoy la ficha lo enseña sin impedir nada, y el juego lo dice al arrancar con un mensaje claro.

No alcanzable o fuera de los límites:

- **Los ajustes** (`{internal}/settings.ini`): no llega nadie.
- **El disco**: es la copia del jugador. El juego lo lee de donde él lo tenga y el launcher no lo toca.
- **Paquetes de idioma**: salen del otro disco del jugador. No se suben ni se copian.
- **Packs de texturas**: el servicio solo toca carpetas de partidas.
- **`env.txt` y `env_test.txt`**: cambian cómo arranca el juego. El servicio podría escribirlos, pero nunca debe.
- **Logros:** el juego no tiene.

## Fuentes

- Releases: https://github.com/MildRain479/PokePark-Wiicompiled/releases (10, todas con APK) · `gh api repos/MildRain479/PokePark-Wiicompiled/releases`. Manifiesto y firma de los 10 APK: lectura por rangos.
- Código del port (https://github.com/MildRain479/PokePark-Wiicompiled/tree/v0.2.0-beta):
  - Android: `recomp/android/AndroidManifest.xml`, `recomp/android/java/io/github/pokeparkrecomp/PokeParkActivity.java`, `recomp/gpu/window_android.c`, `recomp/boot/disc_image_android.c`, `input_android.c`, `sdcard_android.c`, `save_import_android.c`, `langpack_android.c`;
  - común: `README.md`, `recomp/README.md`, `recomp/boot/boot.c`, `settings.c`, `options.c`, `wii_save.c`, `update.c`, `texpack.c`, `langpack.c`, `recomp/patches/hle_nand.c`, `hle_ios.c`, `hle_autosave.c`, `recomp/gpu/vk_backend.c`;
  - compilación y firma: `tools/recomp/build.py`.
- Issues: https://github.com/MildRain479/PokePark-Wiicompiled/issues (abiertos: #9, #10 y #11), consultados el 2026-12-20.
- GameBanana: `https://gamebanana.com/apiv11/Game/10593/Subfeed` y la ficha de mods/558970, consultadas el 2026-12-20.
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json (id `pokepark-wiicompiled`).
- Launcher: `src/shared/android.ts`, `src/shared/savesync.ts`, `src/shared/catalog.ts` (`fromApp`), `src/android/src/lib/savegroups.ts`, `src/android/src/views/Game.tsx`, `android/app/src/main/java/io/github/oiress/recomplauncher/SaveFiles.kt` (en `HEAD` y en la copia de trabajo).
