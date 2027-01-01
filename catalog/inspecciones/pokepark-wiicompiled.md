# PokéPark Wii: Pikachu's Adventure · PokePark Wiicompiled

> **Entra en los dos catálogos porque lo decidiste tú (2026-12-20), sabiendo lo que trae.** El zip de Windows trae el código del juego ya traducido y compilado: `PokePark.exe` (26.546.688 bytes, [Z]) lleva las 14.407 funciones de `main.dol` pasadas a C y compiladas ([S] `recomp/README.md` L3–5 y L27–31). El repositorio no guarda ese código (se genera en `build/`, sin subir: L9–11), pero la release sí lo lleva dentro. El APK hace lo mismo con `lib/arm64-v8a/libpokepark.so` (29.725.560 bytes, ver [A]).
>
> Del disco del jugador salen los gráficos, el sonido, los textos y el propio `main.dol`, que el juego carga al arrancar y comprueba por su SHA-1 ([S] `recomp/boot/boot.c` L675–677; `recomp/boot/disc_verify.h` L41–44). La primera regla de `CLAUDE.md` es que el juego sale siempre de la copia del jugador: aquí el código del juego llega con la descarga. Lo viste así y decidiste añadirlo igualmente, al catálogo de PC y al de Android. No es una excepción general: otro proyecto que haga lo mismo necesita otra vez tu decisión.

- Repositorio: MildRain479/PokePark-Wiicompiled · Licencia: CC0-1.0 · Inspeccionado: 2026-12-20
  - Creado el 2026-11-01, 33 estrellas, 4 forks. Tiene la wiki activada pero vacía (no existe `PokePark-Wiicompiled.wiki.git`), y no tiene discusiones ni web propia.
- Última release: `v0.2.0-beta` (2026-11-23, commit `339f9e3b`, que es también la punta de `main`) · Fichero de Windows: `PokePark-Wiicompiled-v0.2.0-beta-windows-x64.zip` (13,3 MB; 13.991.382 bytes, sha256 `b0375f1c36a40d10b1e71ff62a078eff1873ce42f7b5aacc8aae55240e0d1a31`, el `digest` de GitHub) · `asset`: `^PokePark-Wiicompiled-v[0-9][^/]*-windows-x64\.zip$`
  - 10 releases, de `v0.1.0-beta` (2026-11-03) a `v0.2.0-beta`. Todas llevan «-beta» en la etiqueta, pero **ninguna está marcada como preliminar** (`prerelease: false`), así que el launcher las ve como estables. Cada una trae el zip de Windows y el APK de Android, y nada más ([GH]).
  - No hay nocturnas ni otros juegos en el repositorio: no hace falta `releaseTag`.
  - No hay `SHA256SUMS` ni firma: no hay `sumsKey`. El launcher comprueba el SHA-256 de GitHub.
  - La expresión que propone el script (`^PokePark-Wiicompiled-.*-windows-x64\.zip$`) también valdría.
- Manifiesto (`recomplauncher.json`): **sí**, en el zip y en el repositorio, y son el mismo fichero ([S] `recomplauncher.json`; [Z]). Formato 1, con el campo `game` antiguo, que el launcher lee como el input `game` ([L] `src/main/manifest.ts` L32–52). Lo trajo el PR #4 de Xarishark (recomplauncher.com): en GitHub se cerró sin fusionar, pero el autor lo metió a mano en la 0.2.0 y lo cuenta en sus notas ([GH] PR #4 y notas de v0.2.0-beta).
- **Zip** ([Z]): 105 ficheros, 39.959.794 bytes descomprimido, **sin carpeta raíz** (los nombres van con `\`; el launcher los convierte: [L] `src/main/archive.ts` L40).
  - `PokePark.exe` (26.546.688 bytes; programa de consola, subsistema 3), `SDL3.dll` (4.160.952) y `vcruntime140.dll` (119.888).
  - `tools\dtk.exe` (8.965.120, decomp-toolkit, que lee las imágenes de disco) con su licencia.
  - `prompts\`: 96 iconos PNG de teclas y botones (Icons8) y un README.
  - `README.txt`, `recomplauncher.json` y `sdl3_license.txt`.
  - **Ni disco, ni partidas, ni ajustes.**
- Catálogo público (recomplauncher.com): ficha `pokepark-wiicompiled` («PokePark Wiicompiled», windows y android, 0.2.0-beta, 4056 descargas), con icono, portada, fondo y logo. Coinciden paquete, firma, SDK mínimo y ABIs del APK. `ai: {"uses":["code"],"by":"store"}`.
- Ya lo tienes instalado desde Descubrir con este mismo id. Con la entrada en el catálogo curado se verá con ella ([L] `src/main/catalog.ts`, `allEntries`).
- **Hecho con IA.** Los 83 commits del repositorio llevan «Co-Authored-By: Claude Opus 5.5» ([GH] commits), y el catálogo público lo marca (`ai.uses: code`).
- Fuentes abreviadas:
  - **[S]** el repositorio en `v0.2.0-beta` (commit `339f9e3b797306fe7e38f07acd261889c04a0cd7`), leído con la API de GitHub;
  - **[Z]** el índice del zip de v0.2.0-beta y la cabecera PE de sus dos `.exe`, leídos por rangos sin descargarlo;
  - **[A]** el informe de Android, `catalog/inspecciones/android/pokepark-wiicompiled.md`;
  - **[GH]** la API de GitHub: releases, issues, el PR #4 y los commits (2026-12-20);
  - **[GB]** la API de GameBanana (2026-12-20);
  - **[L]** este launcher, en la rama `sergio/android-copias-partidas` (sobre `f9b8b5a`). Lo de Linux, con la 0.6.0 ya unida (`4a9babe`).
  - «L…» son líneas.

## Qué pone el jugador

- **Su imagen del disco de EE. UU., R8AE01, revisión 0.** Redump: CRC32 `26e533d5`, SHA-1 `c9a6f7601fd54b5e21a0909084839d30874a9a37`. El `main.dol` tiene que tener el SHA-1 `8c241f2aa9869a2ffc6d8f68eb55fcd0b6cdf9c8` ([S] `recomp/boot/disc_verify.h` L41–44).
  - Formatos: ISO, RVZ, WBFS, WIA, CISO, GCZ y NFS (el filtro del selector del juego: `recomp/boot/import_win32.c` L271; [S] `README.md` L25–29).
  - Una WBFS o una ISO sin relleno («scrubbed») valen. Fuera del launcher, el juego avisa antes («Use it anyway?»); con el launcher, no pregunta (`import_win32.c` L183–184).
  - **No valen** ([S] `disc_verify.c` L39–63, L70–75 y L104–124):
    - otro juego, otra región (P europea, J japonesa, K coreana, W taiwanesa) u otra revisión;
    - una NKit (`.nkit.iso`);
    - una imagen a medias (copiada o descargada en parte);
    - un `main.dol` parcheado o modificado.
  - La europea (R8AP01) y la japonesa (R8AJ01) no sirven para jugar (issue #11, abierto: es así a propósito). Sí sirven, dentro del juego, para hacer los paquetes de idioma (ver «Ajustes»).
- **El launcher no comprueba la copia.** De `check.ids` y `dumps.crc32` del manifiesto no mira nada (`dumps` ni se lee: [L] `manifest.ts` L36–47; `src/main/copycheck.ts`). La comprueba el propio juego al preparar.
  - Ojo: con el launcher, el juego da por hecho que este ya la ha leído entera y no pregunta por una copia que no es exacta (comentario «Nobody to ask: the launcher has read the whole copy already», `import_win32.c` L183). Este launcher no lo hace, así que una copia dañada pasa sin aviso si su `main.dol` está bien.
  - El CRC32 de Redump es el de la ISO entera: con una RVZ o una WBFS no se podría comparar sin descomprimirla.
- **Nada más:** ni actualizaciones, ni claves, ni otros ficheros del juego.

## Preparación

- **Qué lanza el launcher:** `PokePark.exe --prepare --game <imagen>`, con `timeout` 900 ([S] `recomplauncher.json`). Sin `done` ni `texts`.
- **Qué hace** ([S] `recomp/boot/import_win32.c` L157–190 y L224–263; `boot.c` L435–470 y L617–620):
  1. Comprueba la imagen: tamaño y NKit (`check_file`), y luego `dtk disc info` (id, región y revisión).
  2. `dtk disc verify` la lee entera («hasta un minuto»). Con el launcher, el resultado no cuenta (ver arriba).
  3. Borra lo que dejara un intento anterior en `R8AE01\disc` y extrae el disco entero ahí con `dtk disc extract -q`, sin ventana (L73–94; «uno o dos minutos»).
  4. Mira que `R8AE01\disc\sys\boot.bin` diga R8AE01 y que el `main.dol` extraído tenga el SHA-1 bueno.
  5. Lo copia a `R8AE01\sys\main.dol`, que es donde el juego lo busca al arrancar.
  - Si algo falla, borra `R8AE01\disc` y escribe el motivo en la salida de error. Sale con 0 si ha ido bien y con 1 si no (`boot.c` L459–469 y L620).
- **Lo que imprime** (`import_win32.c` L42–48, `progress <0-1> <texto>`):

  | Avance | Texto |
  |---|---|
  | 0.02 | `Reading the disc image` |
  | 0.10 | `Checking the disc image is complete` |
  | 0.30 | `Setting the game up from the disc image` |
  | 0.90 | `Checking the game's code` |
  | 1.00 | `The game is set up` |

- **Mensajes de error**, en inglés, en una línea de la salida de error (`boot.c` L459–469; `disc_verify.c` L41–63, L73–74 y L113–122; `import_win32.c` L175–176, L202, L239–245 y L258):
  - `That disc image is another game (…)`;
  - `That's the European release of PokePark Wii (R8AP01). This needs the USA release, R8AE01.` (o la japonesa, coreana o taiwanesa);
  - `That's revision N of PokePark Wii (USA)…`;
  - `That file couldn't be read as a disc image…` y `The disc image's game code couldn't be read. Is the file complete?`;
  - `That disc image's game code isn't the original's: it has been patched or modded…`;
  - `That disc image is an NKit ISO (.nkit.iso)…`;
  - `That disc image is incomplete: it has X of its Y MB…`;
  - `That disc isn't PokePark Wii…`;
  - `Couldn't start tools\dtk.exe…` y `The disc image was read, but main.dol couldn't be copied…`.
- **Espacio.** El disco se extrae entero en `{install}\R8AE01\disc`: solo las películas THP ya son 667 MB ([S] `recomp/README.md` L80). No he podido medir el total sin el disco. Un disco de Wii de una capa lleva como mucho 4,7 GB.
  - El launcher pide 1 GB libre si el manifiesto no dice otra cosa ([L] `src/main/launcher.ts` L436–441). Si el disco se llena a mitad, `dtk` falla y el juego dice «That file couldn't be read as a disc image», que culpa a la imagen sin serlo. Por eso conviene `min_free_gb`.
- **Al actualizar se vuelve a extraer todo.** El manifiesto no trae `done`, así que el launcher prepara otra vez en cada versión ([L] `manifest.ts` L169–182), y `--prepare` siempre extrae de nuevo (`boot.c` L620).
  - El autor no lo necesita: sus notas dicen «unzip over your old folder (your saves and settings are kept)» ([GH] notas de cada versión). El zip no trae `R8AE01\`, así que `moveOver` no lo toca.
  - Con `done` (`R8AE01\sys\main.dol` y `R8AE01\disc\sys\boot.bin`) y `keep_on_update`, el launcher se ahorraría ese paso (ver «Qué debe hacer el launcher»).
- **Al jugar:** `PokePark.exe --game <imagen>` ([S] `recomplauncher.json`).
  - Si el juego ya está preparado, no usa la imagen: busca `R8AE01\sys\main.dol` junto al exe y en cada carpeta de más arriba (`boot.c` L412–433 y L621).
  - Si no lo está, lo prepara sin ventana y, si falla, enseña el motivo en un cuadro y sale con 2.
  - Sin el input elegido, el launcher quita `{game}` y deja `--game` solo. El juego lo toma por la ruta de `main.dol`, no la carga y sale con 2 sin decir nada (`boot.c` L446–451 y L675–677). Es un caso raro: el launcher pide la copia antes de preparar.

## Partidas

- **Dónde.** En la NAND de la Wii, que el juego guarda en `R8AE01\nand` junto al exe, al lado de `R8AE01\disc` ([S] `boot.c` L681–720; `recomp/patches/hle_nand.c` L1–4). La partida es **`{install}\R8AE01\nand\title\00010000\52384145\data`**, como en una Wii ([S] `README.md` L87–89 y L116–121; `recomp/patches/hle_ios.c` L162–169).
  - Ficheros: `GD0` a `GD3` (las cuatro partidas), `GWD`, `Pic0` a `Pic3` (las fotos del álbum de cada partida) y `banner.bin` (el icono para el menú de la Wii) ([S] `README.md` L129–131; `recomp/boot/wii_save.c` L601–606).
  - Unos 12 MB, casi todo ceros: los huecos de las fotos sin usar (`wii_save.c` L644–646).
  - **Es el formato de la Wii y de Dolphin**: la carpeta pasa tal cual a la carpeta de Dolphin (`Wii\title\00010000\52384145\data`) y al revés ([S] `README.md` L87–89 y L129–137).
- **Cómo escribe.** Directamente sobre cada fichero (`fopen r+b`, `fwrite` y `fflush`), sin temporales ni copias `.bak` ([S] `hle_nand.c` L94–124). El juego no usa `NANDSafeOpen` (no está entre sus símbolos: [S] `config/R8AE01/symbols.txt`).
  - No hay nada que excluir dentro de `data`.
  - Un cierre a mitad de escritura podría dejar un fichero a medias. Nadie lo ha contado.
- **Autoguardado** (Options > Gameplay > Autosave, apagado de serie): guarda como el Save del PokéPark Pad al hacer un amigo o al entrar en otra zona, y espera a que acabe una escena ([S] `recomp/patches/hle_autosave.c` L1–20; `README.md` L262–264).
- **Importar y exportar** (Options > Gameplay, solo desde la pantalla de partidas: `recomp/boot/options.c` L156–180 y L337):
  - **Import Wii save** acepta el `data.bin` de una Wii, los ficheros de la carpeta de Dolphin o un zip de ellos ([S] `README.md` L91–99; `wii_save.c` L211–253 y L511–581).
    - Escribe primero en `52384145\data importing`, guarda la de antes como `52384145\data before import` (borrando la que hubiera de otra vez) y luego renombra (`wii_save.c` L312–345). Las dos quedan **al lado** de `data`, no dentro.
    - Después reinicia el juego con la misma línea de órdenes y sale con 0 (`recomp/boot/save_import_win32.c` L97–109). El launcher sigue la sesión: espera a que no quede ningún programa de la carpeta del juego ([L] `launcher.ts` L281–300).
  - **Export Wii save** guarda un zip con los ficheros de la partida donde diga el jugador (`wii_save.c` L842–884).
- **Junto a la partida, en `{install}`** (nada de esto es partida):
  - `R8AE01\disc\` (el disco extraído) y `R8AE01\sys\main.dol`: **son la copia del jugador**;
  - `R8AE01\nand\shared2\sys\SYSCONF` y `R8AE01\nand\title\00000001\00000002\data\setting.txt`: los ajustes de sistema de una Wii de EE. UU., que el juego crea o completa al arrancar ([S] `hle_nand.c` L35–40, L372–419 y L440–464);
  - `settings.ini` y `vk_pipelines.bin` (la caché de Vulkan, escrita como `.new` y renombrada) ([S] `recomp/boot/settings.c` L251–269; `recomp/gpu/vk_backend.c` L2578–2595);
  - `languages\<Idioma>\`: paquetes de idioma hechos con los discos europeo o japonés del jugador. **Llevan datos de ese disco** (archivos de texto reconstruidos y el archivo de sonido `Delhi.brsar`) ([S] `recomp/boot/langpack.c` L1–20). Mientras se hace uno, el otro disco se extrae en `languages\.disc` y luego se borra (`recomp/boot/langpack_win32.c` L65–76 y L103);
  - `textures\`: packs de texturas (ver «Mods»);
  - la caché de recursos de los Pokémon que el juego hace en la NAND al arrancar ([S] `recomp/README.md` L93–94). No he visto dónde la deja: la decide el código del juego, no el del port. En `data` no está (los ficheros de `data` son solo los diez de arriba), así que no entra en la copia.
- **Fotos exportadas.** Copiar fotos a la tarjeta SD desde el álbum de Misdreavus pide una carpeta cada vez (recuerda la última; la primera vez, Imágenes) y guarda cada foto como JPEG (`R8A_0001.JPG`…), fuera del juego. La tarjeta en sí no se guarda: empieza vacía en cada arranque ([S] `recomp/patches/hle_sd.c` L1–11; `recomp/boot/sdcard_win32.c` L1–6; `README.md` L257–259).
- **Qué no copiar:** el disco (`R8AE01\disc` y `R8AE01\sys`), lo que se genera solo (`SYSCONF`, `setting.txt`, `vk_pipelines.bin`), los paquetes de idioma (salen de otro disco del jugador), los packs de texturas, `prompts\` y `tools\`.
- **Entrada:** la del manifiesto, que manda.
  - `saves: ["{install}/R8AE01/nand/title/00010000/52384145/data", "{install}/settings.ini"]`, con `folders.saves` en la misma carpeta y la acción «Saves», que la abre.
  - No hace falta `saves` en el catálogo ni `saves_exclude`.
  - Las copias que ya tengas en `saves-pokepark-wiicompiled` siguen valiendo: el orden es el mismo.

### Partida compartida con Android

**Se puede.** El móvil escribe la misma carpeta con el mismo código.

- **En el móvil.** La partida está en `{data}/R8AE01/nand/title/00010000/52384145/data`, es decir, `Android/data/io.github.pokeparkrecomp/files/R8AE01/nand/...` ([S] `README.md` L121; `recomp/gpu/window_android.c` L16–21 y L463–501).
  - Con el disco elegido en el selector, el juego apunta `main.dol` a `{data}/R8AE01/sys/main.dol` aunque no exista, y la NAND queda en `{data}/R8AE01/nand` (`window_android.c` L491–494; `boot.c` L664–666 y L717–720).
  - Este launcher llega ahí con su servicio de partidas de `Android/data` (depuración inalámbrica). Detalles en [A].
- **Mismo formato.** `hle_nand.c`, `hle_ios.c`, `wii_save.c` y `hle_autosave.c` son los mismos en Windows y en Android: solo cambia la carpeta raíz. La partida es la de la Wii, así que también vale la de Dolphin o la de una Wii.
  - El propio autor lo propone: Export Wii save hace «a zip that Dolphin, or this game on another device, can use» ([GH] notas de v0.1.6-beta).
- **Versiones.** Las dos salen de la misma release: `v0.2.0-beta` en el PC y versionName `0.2.0` en el APK. El launcher compara los tres primeros números (`versionGap`), que coinciden: no avisa ([L] `src/shared/savesync.ts` L149–158). No hace falta `versions: "own"`.
  - El formato es el de la Wii, y no depende de la versión del port. Las notas de cada versión dicen que las partidas se conservan al actualizar.
  - Las fotos hechas con la 0.1.0 se guardaron revueltas y siguen así; las demás, bien ([GH] notas de v0.1.1-beta).
- **Qué se comparte:** la carpeta `data` entera.
  - **No los ajustes.** `settings.ini` lleva claves de cada sistema, y el juego reescribe el fichero entero con las suyas: las del otro se perderían. En el móvil, además, está en los datos privados de la app (ver «Ajustes»).
- **Emparejamiento:** índice 0 del PC (`{install}/R8AE01/nand/title/00010000/52384145/data`) con `{data}/R8AE01/nand/title/00010000/52384145/data` (carpeta), sin exclusiones.
  - El índice 1 (`settings.ini`) se queda solo en el PC.
  - Las huellas no coinciden nunca, porque la del PC incluye `settings.ini`. El launcher no lo necesita: decide por el nombre de la última copia que subió o bajó cada equipo ([L] `savesync.ts` L174–186).
- **Restaurar con el juego cerrado.** El juego lee las partidas solo al arrancar (`save_import_win32.c` L1–5) y escribe al guardar. En el PC, el launcher ya restaura con el juego cerrado. En el móvil, el juego se queda en pausa en segundo plano: hay que quitarlo de Recientes.

## Ajustes

- **Fichero:** `{install}\settings.ini`, junto al exe (o donde diga `RECOMP_SETTINGS`) ([S] `settings.c` L251–269).
  - Se reescribe entero con cada cambio (`fopen "w"`, sin temporal) ([S] `settings.c` L275–368). Si no existe, el juego lo crea con los valores de serie (L381–415).
  - Una sección que no conoce se ignora y desaparece al guardar.
- **Menú propio:** Options, en el PokéPark Pad y en la pantalla de partidas, con el mando, el teclado o el ratón (en el móvil, también con el dedo). Los cambios valen al momento ([S] `README.md` L254–256; `options.c` L1–17 y L56–150).
- **El manifiesto declara 23 ajustes**, en grupos Display, Audio, Controls, Gameplay y Updates:
  - ventana o pantalla completa, resolución (×1 a ×6 o la de la ventana), fotogramas (30, 60, 120, 144, 165 y 240), imagen (4:3, 16:9, 16:10, 21:9), antialiasing, filtrado anisótropo, campo de visión (80 a 150 %), API gráfica (Vulkan u OpenGL) y pack de texturas;
  - volumen de música, efectos y gritos;
  - sensibilidad del ratón, invertir la cámara y vibración;
  - velocidad del texto, bayas, precios, daño hecho, daño recibido, velocidad de los que persigues y autoguardado;
  - la búsqueda de versiones nuevas.
- **Lo que no está en el manifiesto** ([S] `settings.c` L318–366; `recomp/runtime/host_settings.h` L55–98):

  | Clave | Por defecto | Qué hace |
  |---|---|---|
  | `[language] text` | `english` | idioma de los textos; hace falta su paquete en `languages\`. Cuenta al siguiente arranque |
  | `[audio] cries` | `english` | idioma de los gritos (japonés, francés o alemán, del paquete) |
  | `[mouse] invert_turn` | 0 | invertir el giro de la cámara |
  | `[controller] dead_zone` · `camera_speed` | 24 · 1.00 | zona muerta de los sticks · velocidad de la cámara con el stick derecho |
  | `[controller] icons` · `nintendo_layout` | 0 · 0 | iconos de los botones (automático, Xbox, PlayStation, Nintendo) · cambiar A/B y X/Y |
  | `[controller] gyro_aim` · `gyro_speed` · `gyro_steer` | 0 · 1.00 · 0 | giroscopio para apuntar y para dirigir en los minijuegos (DualSense, DualShock 4 y mandos de Switch) |
  | `[keyboard]` y los botones de `[controller]` | | dos teclas y dos botones por acción |

  - Todos tienen su fila en Options. El idioma solo tiene sentido con su paquete hecho, así que es mejor dejarlo en el juego.
- **Gráficos.** Vulkan 1.3 de serie, y OpenGL 3.3 si Vulkan no arranca ([S] `README.md` L163–164). No hay DLSS ni FSR. El build no pide AVX: no hay variante `noavx` ([S] `tools/recomp/build.py`, sin `/arch`).
- **En la ficha del launcher salen 18 de los 23.** Los 5 deslizadores (campo de visión, los tres volúmenes y la sensibilidad del ratón) no salen: el launcher aún no enseña deslizadores ([L] `src/main/config.ts` L216).
- **El launcher leía mal casi todos** hasta este cambio (probado con sus `lineGet` y `lineSet`, copiados tal cual, sobre un `settings.ini` escrito como lo escribe el juego):
  - El juego pone un comentario detrás de casi cada valor (`scale = 0 ; internal resolution: 0 fits the window, or 1-6`) y de dos secciones (`[audio] ; volumes in percent…`, `[controller] ; XInput buttons…`) ([S] `settings.c` L280–366). El suyo los quita al leer (L420).
  - El del launcher toma el comentario como parte del valor y no reconoce una sección con comentario ([L] `src/main/config.ts` L21–22).
  - Resultado: de los 18, solo «Window» enseña siempre bien su opción. Quince no enseñan ninguna, y debajo sale «Valor actual: 0 ; internal resolution: …» (`GameSheet.tsx` L434–437). «Rumble» (en `[controller]`) enseña siempre «Normal», el valor de serie. La cámara invertida va bien mientras está apagada.
  - Cambiarlos sí funciona. En `[display]`, `[gameplay]`, `[updates]` y `[mouse]`, el launcher cambia el valor y quita el comentario. Para `[controller]` añade al final otra sección `[controller]`, y el juego se queda con la última. Al guardar desde Options, el juego reescribe el fichero limpio.
  - **Arreglado en el launcher** (`src/main/inilines.ts`, que sale de `config.ts`): en un INI, un «;» con un espacio delante es un comentario, como en inih. Al leer no cuenta, una sección con comentario cuenta como sección, y al cambiar un valor el comentario se queda. Probado con Node con un `settings.ini` como el de este juego (los 20 valores, cambiar sin repetir `[controller]`) y con lo de los demás INI (un `;` o un `#` sin espacio delante sigue siendo parte del valor; en TOML no cambia nada).
- **Grupos sin traducir.** El launcher traduce Display, Audio, Controls y Gameplay, pero no «Updates» ([L] `src/renderer/src/components/GameSheet.tsx` L514–533). Las etiquetas de los ajustes salen en inglés.
- **No se comparte con Android** ([S] `settings.c` L282–305, L329–342, L347–350 y L359–362):
  - solo PC: `[display] fullscreen` y `renderer`, `[mouse]` y `[keyboard]`;
  - solo Android: `[dual_screen]`, `[controller] invert_tilt`, `invert_turn` y `touch_controls`;
  - de cada equipo: la resolución, el antialiasing y los fotogramas, que dependen de la gráfica.

## Mods

- **Packs de texturas de Dolphin**, tal cual ([S] `README.md` L159–162; `recomp/boot/texpack.c` L1–22 y L168–181):
  - la carpeta del pack va dentro de `{install}\textures\`;
  - nombres de Dolphin (`tex1_<ancho>x<alto>[_m]_<hash>[_<paleta>]_<formato>.png`); los `.dds` no se leen;
  - una caché de 256 MB ([S] `recomp/README.md` L136–147);
  - Options > Display > Texture pack los enciende y apaga.
- **Comunidad: GameBanana**, juego 10593 ([GB]):
  - «PokePark - Pikachu's Adventure - USA HD Textures» (mods/558970, 2024-12-28, 334 descargas): 3056 texturas reescaladas con IA, unos 3,2 GB en tres `.rar`. Es para R8AE01, la del port;
  - mods/535980 (2024-08-18, 901 descargas, unos 3,2 GB en cuatro `.rar`): la misma idea para el disco europeo (R8AP01). No es para el de EE. UU.;
  - también hay una partida al 100 % (mods/668627), una música cambiada (sounds/86234) y un trabajo a medias.
  - Ninguno se ha probado con el port.
- **Nada más.** Las funciones del juego que el port cambia por C escrito a mano (`recomp/patches/hooks.txt`) van compiladas dentro del exe. No carga mods de código ni tiene cargador.

## Logros

- El juego no tiene. No hay código de logros en [S]. El PR #4 lo sugería («Recomp Achievements»), pero no se hizo.
- **Los pone el launcher: 22**, en español, con la lista `pokepark` del catálogo: prisma 4, amigos 6, atracciones 5, entrenamiento 5 y parque 2. Los nombres y los textos son nuestros, no de RetroAchievements ni de RecompLauncher.
  - Salen de `GD0` a `GD3`, las cuatro partidas, que solo se leen ([L] `src/main/savereaders/pokemon.ts`, `pokepark`). Antes comprueba su suma de control. Una ranura sin usar no cuenta, y `GWD` (el modo atracciones) no se mira.
  - **El formato no estaba publicado entero.** Cada partida son 14912 bytes, big-endian:
    - `0x3A20`: el CRC-32 normal de todo lo de delante;
    - `0x40`: las marcas de la historia, del bit más alto al más bajo. De cuatro bits, hasta dónde ha subido cada entrenamiento (132 el Rayo, 136 la carrera, 140 la vida, 144 la Cola Férrea). De uno, la doble carrera (246) y las paradas del taxi de Drifblim (280 a 287);
    - `0x1A4`, de 20 en 20 bytes: los Pokémon. El bit `0x80` del primer byte dice si es tu amigo. El 0 es Pikachu; del 1 al 193, los amigos (el 170, Mew);
    - `0x1144`, de `0x144` en `0x144`: las atracciones. El trozo del prisma es el bit 2 del entero de `0x4`, y cada marca superada, un 1 en `0x18`, de 12 en 12 bytes, una por cada Pokémon que participa (26 en la de Bulbasaur y 16 en las demás).
  - Dónde está cada cosa se ha sacado de los nombres de [pokepark-wii-decomp](https://github.com/SephDB/pokepark-wii-decomp) (CC0) y de lo que mira en la memoria el [mundo de PokéPark para Archipelago](https://github.com/Mekurushi/Archipelago_Pokepark): los datos, no su código.
- **Comprobado con una partida de verdad** (sus amigos, su trozo del prisma, sus marcas y su parada del taxi) y con partidas hechas a mano (`tests/logros-partidas.mjs`).

## Extras

- **Busca versiones nuevas** al abrir, si `[updates] check` está a 1, que es lo de serie ([S] `recomp/boot/update.c` L1–10 y L32–36).
  - Pregunta a `api.github.com/repos/MildRain479/PokePark-Wiicompiled/releases/latest` sin sesión (gasta una consulta del cupo de tu conexión), y si hay una nueva lo dice en la pantalla de partidas.
  - Options > Display > Updates abre la página de la release. No descarga nada.
  - El propio manifiesto dice que, con un launcher que lo actualiza, se puede apagar (ajuste `update_check`: «RecompLauncher updates it for you, so this can stay off»). Apagarlo lo decide el jugador.
- **Códigos de salida** ([S] `boot.c`):
  - 0: cerrar la ventana (`recomp/gpu/window_win32.c` L25), «Close game» en Options (`options.c` L517) o el reinicio tras importar una partida;
  - 2: no encontró el juego, no pudo prepararlo desde la imagen (con un cuadro) o no pudo cargar `main.dol` (L621, L647 y L675–677);
  - 3: un fallo de memoria o una excepción sin tratar (L130–151 y L155–185);
  - 4: solo con un tiempo límite en la línea de órdenes, para pruebas (L367).
- **Sin registro.** Todo lo que cuenta (incluido el motivo de un cierre) va a la salida de error, y el launcher abre los juegos con `stdio: 'ignore'` ([L] `launcher.ts` L281). Un cierre con 3 no deja rastro.
- **Una consola que se cierra sola.** `PokePark.exe` es un programa de consola ([Z], subsistema 3). El launcher lo abre suelto (`detached`) y con `windowsHide: false` ([L] `launcher.ts` L281), así que Windows le da una consola, que el juego cierra al momento con `FreeConsole` (`boot.c` L626–639). Puede verse un parpadeo. Es una deducción del código: no lo he probado.
- **Varias copias a la vez.** No hay ningún candado de una sola instancia (ni `CreateMutex` ni nada parecido en [S]).
- **Sin firma.** Ni `PokePark.exe` ni `tools\dtk.exe` llevan firma Authenticode ([Z], directorio de seguridad vacío).
- **Calidad de vida** ([S] `README.md` L252–271): arranque en unos 7 s, saltar películas (mantener + medio segundo), desbloquear las siete contraseñas con un botón, 60 Hz en vez de 59,94.

## Requisitos

- **Windows 10 u 11 de 64 bits** con una gráfica con **Vulkan 1.3 u OpenGL 3.3** ([S] `README.md` L33–34). Cualquier CPU x86-64: el build no pide AVX. No hay que instalar nada: SDL3 y el runtime de Visual C++ van en el zip.
- **Espacio:** el zip ocupa 40 MB descomprimido, y el disco extraído, 1,4 GB (`R8AE01`, medido en una instalación ya preparada).
- **Mandos:** Xbox, PlayStation, Switch Pro, 8BitDo y casi todos, por USB o Bluetooth, con SDL3 (desde la 0.1.8). Teclado y ratón, con cámara al ratón ([S] `README.txt` del zip; `README.md` L166–206).
- **Steam Deck:** sin versión de Linux. Con Proton debería ir, pero no está probado (`README.md` L64–83).
- **Probado** en un PC ([S] `README.md` L325–326).
- **Lo que falta** ([S] `README.md` L316–326):
  - algunos efectos gráficos poco usados (operaciones lógicas, z-texturas, líneas y puntos);
  - el altavoz del Wii Remote;
  - el puntero del Wii Remote y el Nunchuk, que el juego no necesita.
- **Issues abiertos** (3, a 2026-12-20; [GH]):
  - #9 (Windows): parpadeos, texto mal dibujado y cierres en algunos diálogos con una Intel HD 620 (i3-7020U). El autor pidió los datos del equipo, el que lo abrió los dio el 2026-12-07, y desde entonces no hay respuesta ni arreglo;
  - #11: no acepta los discos europeo ni japonés. Es a propósito;
  - #10 (Android): mejoras de los controles táctiles.
  - Cerrados y arreglados: sin sonido (#5, en la 0.1.7), mandos que no se reconocían (#6, SDL3 en la 0.1.8), idiomas europeos (#7, en la 0.2.0), tirones de los controles táctiles (#8). La pantalla negra al volver al título de #8 no se ha podido reproducir.

## Enlaces

- Repositorio: https://github.com/MildRain479/PokePark-Wiicompiled (releases: https://github.com/MildRain479/PokePark-Wiicompiled/releases).
- Traer una partida de la Wii o de Dolphin: https://github.com/MildRain479/PokePark-Wiicompiled#bringing-over-a-save-from-a-wii-or-dolphin
- Idiomas: https://github.com/MildRain479/PokePark-Wiicompiled#language-and-audio
- Lo que falta: https://github.com/MildRain479/PokePark-Wiicompiled#known-gaps
- Issues: https://github.com/MildRain479/PokePark-Wiicompiled/issues
- Packs de texturas: https://gamebanana.com/games/10593
- Decompilación de la que salen los símbolos: https://github.com/SephDB/pokepark-wii-decomp
- Ficha pública: https://recomplauncher.com/game/pokepark-wiicompiled (la enlazan las notas de v0.2.0-beta).
- No tiene Discord, wiki con páginas ni web propia.

## Antivirus

- **VirusTotal** del zip de v0.2.0-beta: https://www.virustotal.com/gui/file/b0375f1c36a40d10b1e71ff62a078eff1873ce42f7b5aacc8aae55240e0d1a31. Abierto el 2026-12-20: **0 de 66** antivirus lo marcan (su último análisis era de hacía 25 días). Sus etiquetas de comportamiento (`contains-pe`, `detect-debug-environment`, `long-sleeps`) no son avisos. No va en la lista `antivirus`.
- Ningún issue habla de virus ni de antivirus (11 leídos, 2026-12-20).
- `PokePark.exe` no va firmado (ver «Extras»). Puede salir SmartScreen la primera vez; el README no lo cuenta.

## Qué debe hacer el launcher

1. **Entrar en el catálogo de PC** (`catalog/catalog.json`, en `recomps`). No necesita nada que no sepa hacer la 0.5.5 (ni la 0.6.0). El manifiesto manda: el catálogo solo añade los textos en español, la preparación sin repetir y los códigos de salida.
   ```json
   {
     "id": "pokepark-wiicompiled",
     "name": "PokéPark Wii: Pikachu's Adventure",
     "project": "PokePark Wiicompiled",
     "repo": "MildRain479/PokePark-Wiicompiled",
     "console": "wii",
     "description": "PokéPark Wii recompilado de forma estática a un programa nativo de Windows: panorámico (también 16:10 y 21:9), hasta 6 veces la resolución de la Wii, de 30 a 240 fps, teclado y ratón o mando, packs de texturas de Dolphin, opciones de dificultad y los idiomas de tus discos europeo o japonés. Es una beta.",
     "requires": "Tu imagen del disco de PokéPark Wii: Pikachu's Adventure de EE. UU. (R8AE01, revisión 0; CRC32 26e533d5 si es copia exacta), en .iso, .rvz, .wbfs, .wia o .ciso. La europea (R8AP01) y la japonesa (R8AJ01) no valen para jugar, solo para añadir sus idiomas dentro del juego; una NKit o una copia con el código parcheado tampoco. Windows 10 u 11 de 64 bits y una tarjeta gráfica con Vulkan 1.3 u OpenGL 3.3.",
     "tags": ["Ultrapanorámico", "Hasta 240 fps", "Teclado y ratón", "Texturas HD"],
     "asset": "^PokePark-Wiicompiled-v[0-9][^/]*-windows-x64\\.zip$",
     "links": [
       { "label": "Traer una partida de la Wii o de Dolphin", "url": "https://github.com/MildRain479/PokePark-Wiicompiled#bringing-over-a-save-from-a-wii-or-dolphin" },
       { "label": "Idiomas", "url": "https://github.com/MildRain479/PokePark-Wiicompiled#language-and-audio" },
       { "label": "Lo que aún falta", "url": "https://github.com/MildRain479/PokePark-Wiicompiled#known-gaps" },
       { "label": "Issues", "url": "https://github.com/MildRain479/PokePark-Wiicompiled/issues" },
       { "label": "Packs de texturas en GameBanana", "url": "https://gamebanana.com/games/10593" }
     ],
     "art": {
       "cover": "https://recomplauncher.com/media/pc-pokepark-wiicompiled-cover-c75ba8d3.jpg",
       "hero": "https://recomplauncher.com/media/pc-pokepark-wiicompiled-hero_web-7d7c7248.jpg",
       "logo": "https://recomplauncher.com/media/pc-pokepark-wiicompiled-logo-eda79dce.png",
       "icon": "https://recomplauncher.com/media/pc-pokepark-wiicompiled-icon-d6598443.png"
     },
     "manifest": {
       "inputs": [
         {
           "id": "game",
           "label": "Tu imagen del disco de PokéPark Wii (EE. UU., R8AE01)",
           "help": "Una ISO, RVZ, WBFS, WIA o CISO de tu disco, revisión 0. Una WBFS o una ISO sin relleno valen. La europea y la japonesa no sirven para jugar (dentro del juego, sí para sus idiomas), y una NKit o una copia con el código parcheado tampoco."
         }
       ],
       "prepare": {
         "label": "Sacar los ficheros del juego de tu imagen del disco (unos minutos)",
         "done": ["{install}/R8AE01/sys/main.dol", "{install}/R8AE01/disc/sys/boot.bin"],
         "keep_on_update": true,
         "min_free_gb": 2,
         "texts": {
           "Reading the disc image": "Leyendo tu imagen del disco…",
           "Checking the disc image is complete": "Comprobando que la imagen está completa (hasta un minuto)…",
           "Setting the game up from the disc image": "Sacando los ficheros del juego de la imagen (uno o dos minutos)…",
           "Checking the game's code": "Comprobando el código del juego…",
           "The game is set up": "El juego está listo",
           "/^Couldn't start tools.dtk\\.exe.*$/": "No se pudo abrir tools\\dtk.exe, que lee las imágenes de disco: reinstala el juego.",
           "/^The disc image was read, but main\\.dol couldn't be copied.*$/": "La imagen se leyó, pero no se pudo copiar main.dol: mira si la carpeta del juego es de solo lectura."
         },
         "wrong_input": [
           { "match": "is another game|isn't PokePark Wii", "input": "game", "reason": "Esa imagen no es de PokéPark Wii: Pikachu's Adventure. Elige la de tu disco de EE. UU. (R8AE01)." },
           { "match": "This needs the USA release", "input": "game", "reason": "Esa imagen es de otra región. Para jugar hace falta el disco de EE. UU. (R8AE01); el europeo o el japonés sirven después, dentro del juego, para sus idiomas." },
           { "match": "^That's revision \\d+ of PokePark", "input": "game", "reason": "Esa imagen es de otra revisión del disco: hace falta la primera (revisión 0)." },
           { "match": "patched or modded", "input": "game", "reason": "El código del juego de esa imagen está modificado: usa una copia sin parches de tu disco." },
           { "match": "NKit ISO", "input": "game", "reason": "Es una NKit, que no se puede leer: devuélvela a una imagen completa (en NKit, «Recover to ISO») o usa tu .rvz, .iso o .wbfs." },
           { "match": "is incomplete: it has", "input": "game", "reason": "La imagen está incompleta: se copió o se descargó a medias. Cópiala entera otra vez." },
           { "match": "couldn't be read as a disc image|game code couldn't be read", "input": "game", "reason": "Ese fichero no se puede leer como imagen de disco: elige una ISO, RVZ, WBFS, WIA o CISO de tu disco." }
         ],
         "exit_codes": {
           "1": "No se pudo preparar el juego con esa imagen: el motivo está en las últimas líneas."
         }
       },
       "folders": {
         "texturas": [{ "path": "{install}/textures" }]
       },
       "exit_codes": {
         "2": "El juego no encontró sus ficheros o no pudo cargar su código (R8AE01\\sys\\main.dol). Vuelve a prepararlo con tu imagen del disco.",
         "3": "El juego se cerró por un fallo. No deja registro: si se repite, cuéntalo en los issues del proyecto, con lo que estabas haciendo y tu tarjeta gráfica."
       }
     }
   }
   ```
   - `done` y `keep_on_update`: el juego sigue igual que si se descomprime encima, como dice el autor. Si una versión futura pidiera algo más del disco, el juego no lo vería solo (con `R8AE01\sys\main.dol` presente, no prepara). Hay que mirarlo en cada versión nueva.
   - `min_free_gb`: 2. El disco extraído (`R8AE01`) ocupa 1,4 GB en una instalación ya preparada, medido el 2026-12-20; el resto es margen.
   - Los `texts` solo traducen la barra. Los errores que dicen que la imagen no vale van en `wrong_input`, que marcan el input.
   - `folders.texturas` se suma a `folders.saves` del manifiesto. El launcher crea la carpeta al abrirla.
   - Fuera, a propósito: los paquetes de idioma (salen de otro disco del jugador) y traducir los 23 ajustes (ver «Qué falta»).
2. **Partida compartida en la entrada Android** (`catalog/android.json`, `pokepark-wiicompiled`), en `fromApp`, desde la 0.6.1: las apps publicadas (hasta la 0.6.0) solo comparten partidas de `{storage}` ([L] `git show f9b8b5a:…/SaveFiles.kt` L31).
   ```json
   "crossSave": {
     "pc": "pokepark-wiicompiled",
     "entries": [
       { "index": 0, "path": "{data}/R8AE01/nand/title/00010000/52384145/data", "kind": "dir" }
     ],
     "note": "…"
   }
   ```
   El texto de `note` y la entrada entera están en [A].

## Prueba en una copia aislada (paso 6)

Hecha el 2026-12-20 con el launcher de esta rama, un perfil de prueba (nube apagada) y la biblioteca en una carpeta temporal. No se ha tocado tu perfil, tu biblioteca ni tu carpeta del juego.

- **Instalar:** desde la portada. Eligió el zip de Windows y dejó sus 105 ficheros en `{install}`, sin carpeta raíz, con `prompts\` y `tools\` como carpetas.
- **Portada y ficha:** en español, con «Preparar» y la versión `0.2.0-beta`. En Gestionar salen las carpetas Juego, Partidas y Texturas.
- **Preparar:** la ventana sale con el texto en español del input. No se ha preparado: hace falta tu imagen del disco, y con un fichero que no fuera un disco se ejecutaría igualmente el programa del juego. Los motivos de `wrong_input` se han probado con Node contra los mensajes de verdad del juego.
- **Ajustes:** con un `settings.ini` escrito como lo escribe el juego (con sus comentarios), cada ajuste enseña su valor (Resolution 3x, Frame rate 120, Rumble Strong…). Al cambiar Resolution y Rumble solo cambia el número: el comentario se queda y `[controller]` no se repite.
- **Partidas:** «Copiar ahora», con ficheros falsos, guarda `e0` (los cuatro de `data`) y `e1` (`settings.ini`). `data before import`, al lado, no entra.
- **Sin probar aquí:**
  - actualizar sin volver a preparar (`keep_on_update`);
  - restaurar una copia del móvil: va por el mismo camino que la de los demás juegos, que sí se ha probado;
  - preparar y abrir el juego, que necesitan tu copia.

## Qué hace ya el launcher y qué falta

Ya lo hace, con el manifiesto del juego (lo tienes instalado desde Descubrir):

- **Instalar y actualizar** el zip, con el SHA-256 de GitHub. Actualizar no toca `R8AE01\` ni `settings.ini` (`moveOver`).
- **Preparar** con tu imagen, con la barra de cinco pasos (en inglés).
- **Jugar** con `PokePark.exe --game <imagen>`, siguiendo la sesión también si el juego se reinicia al importar una partida.
- **Copias y nube** de la partida y de `settings.ini`.
- **18 de los 23 ajustes** en la ficha y en big picture (los 5 deslizadores no salen), y el botón de la carpeta de partidas. Con el arreglo de `inilines.ts`, enseñan bien su valor de ahora, y al cambiarlos el comentario del juego se queda (ver «Ajustes»).

Con la entrada del catálogo:

- **Ficha en español** (descripción, requisitos, etiquetas, enlaces y arte).
- **No volver a extraer el disco en cada versión** (`done` y `keep_on_update`).
- **Errores de la preparación en español**, marcando el input cuando la imagen no vale, y espacio libre suficiente antes de extraer.
- **Partida compartida con el móvil** (índice 0), con la entrada Android en `fromApp`.
- **Logros**, con la lista del launcher y lo que dicen las partidas (ver «Logros»).

Falta:

- **Deslizadores** (prioridad media): el campo de visión, los volúmenes y la sensibilidad están en el manifiesto con `slider`, y el launcher aún no los enseña. Motivo: es una función general del launcher, no de este juego.
- **Preparar y jugar en la copia aislada** (prioridad media), con tu imagen del disco: lo decides tú. Lo demás del paso 6 está hecho.
- **Traducir los ajustes** (prioridad baja): `label` y `help` por id en `manifest.settings`, y el grupo «Updates» en `GROUP_LABELS`. Motivo: se entienden en inglés y el juego tiene su menú.
- **Ajustes que no están en el manifiesto** (prioridad baja): iconos de los botones, disposición de Nintendo y giroscopio. Motivo: están en el menú del juego.
- **Packs de texturas de GameBanana** (prioridad baja): bajar el pack de R8AE01 a `{install}\textures\`, por decisión del jugador. Motivo: son 3,2 GB en `.rar` y nadie los ha probado con el port.
- **Registro del juego** (prioridad baja): darle una salida a un fichero para que un cierre con 3 deje rastro. Es lo mismo que en `snap64recomp.md`, para cualquier juego que escriba en la salida de error.

## Linux

- Inspeccionado para Linux: 2026-12-20 · Release mirada: `v0.2.0-beta` · Modo: **proton** (no hay versión para Linux).

### Fichero

- Ninguna de las 10 releases trae nada para Linux: solo el zip de Windows y el APK de Android ([GH]; `node scripts/inspect-repo.mjs MildRain479/PokePark-Wiicompiled --linux`). El launcher instala el zip de Windows y lo abre con Proton.
- El README lo dice igual: no hay versión para Linux, la de Windows «should run through Proton», y no se ha probado ([S] `README.md` L64–83).
- `mode: "proton"` lo mantiene en la de Windows aunque un día salga un fichero de Linux, hasta volver a inspeccionarlo.

### Qué se abre y preparación

- **Lo mismo que en Windows:** `PokePark.exe --game <imagen>`, con `proton waitforexitandrun`, en un prefijo propio: `~/.local/share/recomp-launcher/proton/pokepark-wiicompiled` ([L] `src/main/platformcore.ts` L308–320; `src/main/platform.ts` L72 y L207).
- **Con Proton, el manifiesto del juego va tal cual** ([L] `src/main/manifest.ts` L57), así que se queda la preparación: `PokePark.exe --prepare --game <imagen>`.
  - La ruta de la imagen le llega como la ve Windows (`Z:\…`), y también `TEMP`, `TMP` y `RECOMPLAUNCHER_DATA` ([L] `manifest.ts` L121; `launcher.ts` L458–462).
  - `PokePark.exe` es un programa de consola ([Z]). Con Wine, lo que escribe sale por la salida del proceso, así que las líneas `progress` deberían llegar a la barra. Sin probar.
  - Para leer la imagen y extraer el disco abre `tools\dtk.exe` (decomp-toolkit, de Windows), también dentro de Proton. Sin probar.

### Partidas

- **Donde en Windows,** junto al exe ([S] `boot.c` L681–720; `settings.c` L251–269). Con Proton, `{install}` es la misma carpeta de Linux, vista como `Z:\…`, y en el prefijo no queda nada del juego.
- Las `saves` del manifiesto valen tal cual, sin `linux.saves`. Las copias van y vienen entre Windows y Linux, y la partida también al móvil:

  | index | Windows y Linux (Proton) | kind |
  |---|---|---|
  | 0 | `{install}/R8AE01/nand/title/00010000/52384145/data` | dir |
  | 1 | `{install}/settings.ini` | file |

- Restaurar en la Steam Deck una copia del PC trae también su `settings.ini`, con la imagen y la resolución del PC. Luego hay que volver a poner 16:10.

### Ajustes, mods y logros

- **Ajustes:** el mismo `settings.ini`, con las mismas claves. Los 18 de la ficha valen igual.
  - «Renderer»: Vulkan llega al controlador de Linux a través de Wine, y OpenGL también.
  - En la Steam Deck, el README pide «Aspect ratio» en 16:10 y pantalla completa ([S] `README.md` L64–83). Los dos están en la ficha («Aspect ratio» y «Window»), y la `note` lo dice.
- **Mods:** los packs de texturas, en `{install}\textures\`, igual.
- **Logros:** los del launcher, de la misma partida (ver «Logros»).
- **Diálogos de Windows**, que con Proton son los de Wine, con las carpetas de Linux en la unidad `Z:`: «Import Wii save», «Export Wii save» y copiar fotos a la tarjeta SD.
  - La primera vez, las fotos van a Imágenes, que con Proton seguramente es la del prefijo, no la tuya. Sin probar.

### Requisitos

- Un Proton: el estable más nuevo de Steam, o el que elijas en Ajustes. El launcher no lo instala.
- Una gráfica con Vulkan 1.3 en Linux, u OpenGL 3.3. No pide AVX.
- El mismo espacio que en Windows: 1,4 GB del disco extraído, en `{install}`.

### Issues

- Ninguno habla de Linux, Proton ni la Steam Deck (buscados en título y texto, abiertos y cerrados, 2026-12-20; [GH]).

### Qué hace ya el launcher en Linux y qué falta

- Ya: con `linux.mode: proton` y su `note`, instala el zip de Windows, lo prepara y lo abre con Proton en su prefijo, y copia las partidas de `{install}`.
- Falta, prioridad media: probarlo en un Linux de verdad. Preparar con Proton (que lleguen las líneas `progress` y que `dtk.exe` extraiga el disco), jugar, guardar y restaurar. No lo ha probado nadie: ni el proyecto ni el launcher.
- Falta, prioridad baja: si las fotos de la tarjeta SD van al prefijo, decirlo en la `note`.

## Fuentes

- Releases: https://github.com/MildRain479/PokePark-Wiicompiled/releases (10, todas con zip y APK) · `gh api repos/MildRain479/PokePark-Wiicompiled/releases`. Índice del zip y cabecera PE de `PokePark.exe` y `tools\dtk.exe`: lectura por rangos del zip de v0.2.0-beta.
- Código (https://github.com/MildRain479/PokePark-Wiicompiled/tree/v0.2.0-beta):
  - `README.md`, `recomplauncher.json`, `recomp/README.md`, `config/R8AE01/symbols.txt`, `tools/recomp/build.py`;
  - `recomp/boot/`: `boot.c`, `import_win32.c`, `disc_verify.c` y `.h`, `settings.c`, `wii_save.c` y `.h`, `save_import_win32.c`, `sdcard_win32.c`, `langpack.c`, `langpack_win32.c`, `texpack.c`, `update.c`, `options.c`;
  - `recomp/patches/`: `hle_nand.c`, `hle_ios.c`, `hle_sd.c`, `hle_autosave.c`;
  - `recomp/gpu/`: `window_win32.c`, `window_android.c`, `vk_backend.c`; `recomp/runtime/host_settings.h`.
- Issues y PR: https://github.com/MildRain479/PokePark-Wiicompiled/issues (3 abiertos: #9, #10 y #11) · PR #4 (soporte de RecompLauncher), consultados el 2026-12-20.
- GameBanana: `https://gamebanana.com/apiv11/Game/10593/Subfeed` y las fichas de los mods 558970, 535980 y 668627, consultados el 2026-12-20.
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json (id `pokepark-wiicompiled`, vía `scripts/inspect-repo.mjs`), de donde salen las imágenes.
- Launcher: `src/main/manifest.ts` (`normalizeManifest`, `needsPrepare`), `manifestmerge.ts`, `launcher.ts`, `installer.ts`, `archive.ts`, `copycheck.ts`, `catalog.ts`; `src/shared/savesync.ts`; `src/renderer/src/components/GameSheet.tsx`.
