# Super Mario 64 · sm64coopdx (Android)

- Repositorio: ManIsCat2/sm64coopdx (fork de coop-deluxe/sm64coopdx) · Licencia: ninguna declarada (tampoco el oficial) · Inspeccionado: 2026-12-06
- Última release: Av1.5.1 (2026-06-01) · Fichero: `sm64coopdx.apk` (148,0 MB, sha256 `5ab94f400893657588d45a9941666a7ede869f538123f719ebb6d640de3f36d8`) · `asset`: `^sm64coopdx\.apk$`
  - El APK va suelto (sin zip). No hay variante de 32 bits: se quitó en Av1.3 ([R] Av1.3).
  - Las releases Av0.1–Av1.0 publicaban zips con otros nombres; la expresión cubre de Av1.1 en adelante, que es lo que interesa.
- APK: paquete `com.maniscat2.sm64coopdx` · versión 1.5.1 (versionCode 42) · SDK mínimo 24 (Android 7), objetivo 33 · ABIs arm64-v8a y x86_64 · OpenGL ES 3.0 · firma SHA-256 `bed31c3f1591322059422343d7b7e8c9a52e052c3fb67821a0eb7e1302f05636` ([APK]).
  - **Firma estable** desde Av1.1 (2025-02) hasta Av1.5.1: misma en Av1.1, Av1.2.1.1, Av1.3, Av1.3.2, Av1.4, Av1.4.1, Av1.5 y Av1.5.1 ([APK]).
  - **Pero la clave privada está publicada** en el repositorio: `platform/android/key.pk8` junto a `platform/android/certificate.pem`, cuyo SHA-256 es justo `bed31c3f…` (sujeto por defecto de OpenSSL, «Internet Widgits Pty Ltd», válido de 2022 a 2050) ([F]; el `Makefile` L1616 firma con ellas). Cualquiera puede firmar un APK que se instale encima de este.
  - **El versionCode no sube en las versiones de corrección:** Av1.3 y Av1.3.2 = 40, Av1.4 y Av1.4.1 = 41, Av1.5 y Av1.5.1 = 42 ([APK]; [F] `platform/app/build.gradle` L21–22). Android deja instalar encima con el mismo versionCode, pero el launcher tiene que saber que hay versión nueva por la etiqueta (o por el SHA-256 del fichero), no por el versionCode. La rama en desarrollo ya lleva 43 / «1.6» ([FD] `platform/app/src/main/AndroidManifest.xml` L6–7).
  - El APK se compiló desde `99c8d21`, la punta de la rama `android` ([APK] `META-INF/version-control-info.textproto`). La CI del fork no compila Android: el APK se hace a mano con Gradle y se firma después ([F] `.github/workflows/build-coop.yaml`; [R] Av1.4).
- Catálogo público (recomplauncher.com): ficha `sm64coopdx-2` «Super Mario 64» (n64), solo Android, versión Av1.5.1, 534.420 descargas. Coinciden paquete, firma, SDK mínimo y ABIs. Sin `tags`, sin `android_saves` y sin campo `ai`. El oficial tiene su propia ficha (`sm64coopdx`, solo escritorio).
- **Comparación con el oficial.** coop-deluxe/sm64coopdx no publica APK: sus 16 releases solo traen Linux, macOS, SteamOS y Windows, y ni su README ni su wiki hablan de Android ([O]; [WO]). Este fork es el port que reconoce el propio proyecto:
  - la FAQ de sm64coopdx.com dice que hay un port a Android en desarrollo de xLuigiGamerx y ManIsCat2, y enlaza este repositorio ([WEB]);
  - los colaboradores del oficial mandan los fallos de Android a este fork o a su Discord, «CoopDX Android» ([IO] #1054, #1072 y #684);
  - ManIsCat2 y xLuigiGamerx también colaboran en el oficial ([O] notas de v1.5.1).
  - Hay otras compilaciones sueltas (una de 32 bits se menciona en [IO] #1473), pero ninguna con releases comparables. Se elige este.
- Fuentes abreviadas:
  - **[F]** ManIsCat2/sm64coopdx, rama `android` en `99c8d21` (= Av1.5.1). **[FD]** su rama `android-dev` (sin publicar; 191 commits por delante).
  - **[O]** coop-deluxe/sm64coopdx (oficial). **[WO]** su wiki. **[W]** la wiki del fork.
  - **[APK]** lectura por rangos de los APK publicados. **[ZIP]** lectura por rangos de `sm64coopdx_Windows.zip` v1.5.1 del oficial.
  - **[R]** notas de las releases del fork. **[PR]** pull requests del fork (los issues están desactivados). **[IO]** issues del oficial.
  - **[WEB]** sm64coopdx.com y mods.sm64coopdx.com, consultadas el 2026-12-06. «L…» son líneas.

## Qué pone el jugador

- **ROM.** Solo la de N64 de Super Mario 64, versión **USA**, tal cual (`.z64`, orden de bytes normal), de 8 MiB.
  - El juego la reconoce por MD5 `20b854b239203baf6c961b850a4a51a2` ([F] `src/pc/rom_checker.cpp` L31–36). El SHA-1 del proyecto es `9bef1128717f958171a4afac3ed78ee2bb4e86ce` ([F] `sm64.us.sha1`).
  - Las entradas de la europea, la japonesa y la Shindou están comentadas: no valen (`rom_checker.cpp` L32–34).
  - Un `.n64` o `.v64` (bytes cambiados) no vale: no hay conversión y el MD5 no cuadra. Un `.zip` tampoco.
  - El nombre da igual si se elige con el selector. Si se deja en la carpeta, tiene que acabar en `.z64` (`rom_checker.cpp` L81–88).
- **El APK no lleva datos del juego.**
  - El ejecutable se compila sin ROM: texturas, vértices, colisiones, animaciones, sonidos y textos se leen de la ROM del jugador en cada arranque («Loading ROM Assets») ([F] `src/pc/rom_assets.h`; `src/pc/pc_main.c` L490–492).
  - `assets/` (412 ficheros, 28,3 MB) solo trae `lang/` (11 idiomas, español incluido), `palettes/` (5 `.ini`), `dynos/packs/` (Coop Cafe Pipe y Fixed Smoke) y `mods/` integrados: arena, cheats, day-night-cycle, faster-swimming, hide-and-seek, personal-starcount-ex, sm74 y star-road ([APK]).
  - Son **los mismos 412 ficheros que trae el zip oficial de Windows v1.5.1**. Los binarios (`.lvl`, `.bin`, `.tex`, `.m64`, `.ogg`, `.bhv`, `.col`) miden lo mismo; solo cambian de tamaño los `.lua` y `.ini` por los saltos de línea ([ZIP]).
  - `libmain.so` (53 MB) es del tamaño del `sm64coopdx.exe` oficial (55,9 MB) ([APK]; [ZIP]).
  - Zona gris: sm74 y star-road son conversiones de romhacks (Super Mario 74 y Star Road) con sus niveles, texturas y música. Es lo mismo que distribuye el oficial, pero no se ha comprobado textura a textura que ninguna venga del juego original.

## Preparación

Orden del primer arranque ([F] `src/pc/pc_main.c` L517–607):

1. **Permiso de almacenamiento.** Decide dónde vive todo ([F] `src/pc/platform.c` L305–320):
   - en Android 7 a 10 pide el permiso normal de almacenamiento;
   - en Android 11 o más nuevo abre la pantalla del sistema «Acceso a todos los archivos» para la app ([F] `platform/app/src/main/java/org/libsdl/app/SDLActivity.java` L1796–1830);
   - **concedido:** carpeta `/storage/emulated/0/com.maniscat2.sm64coopdx/` (almacenamiento compartido; [FD] `platform.c` confirma que es `Environment.getExternalStorageDirectory()`);
   - **denegado:** carpeta `Android/data/com.maniscat2.sm64coopdx/files/`, a la que el jugador no llega desde Android 11.
   - Si el permiso cambia después, el juego cambia de carpeta y las partidas «desaparecen» (siguen en la otra).
   - En la rama en desarrollo, en Android 11+, el juego **no sigue hasta que se concede** el acceso a todos los archivos ([FD] `src/pc/platform.c`, `request_all_files_permission`).
2. **Copia del contenido integrado.** Copia `lang`, `mods`, `dynos` y `palettes` del APK a esa carpeta, unos 28 MB ([F] `pc_main.c` L528; `SDLActivity.java` L1885–1930).
   - Solo copia cada carpeta si no existe ya (`SDLActivity.java` L1919), así que **al actualizar no se renuevan**. El propio código lo deja como pendiente (`pc_main.c` L527).
   - Consecuencia: tras actualizar, los mods integrados se quedan en su versión vieja. Los textos de menú nuevos que no estén en los `.ini` antiguos salen con su nombre interno (`src/pc/djui/djui_language.c` L23–37).
   - Para renovarlos hay que borrar esas cuatro carpetas (no `user/`) y abrir el juego.
3. **La ROM.**
   - Primero busca un `.z64` válido en `user/` y en la carpeta del juego ([F] `rom_checker.cpp` L96–99).
   - Si no hay, enseña «No rom detected, select Super Mario 64 (U) [!].z64 in the file picker» y abre el selector del sistema (`ACTION_OPEN_DOCUMENT`, cualquier tipo) ([F] `src/pc/loading.c` L187–205; `SDLActivity.java` L912–917).
   - Copia lo elegido a `files/baserom.tmp` (privado), comprueba el MD5 y lo guarda como **`user/baserom.us.z64`** ([F] `SDLActivity.java` L1845–1866; `rom_checker.cpp` L51–79). No la vuelve a pedir.
   - Si no vale, añade un aviso en amarillo y reabre el selector al segundo y medio (90 fotogramas) ([F] `rom_checker.cpp` L102–112; `loading.c` L201–203).
4. **Carga.** Lee de la ROM lo que necesita y carga los mods; no genera cachés grandes. No se ha medido cuánto tarda.
5. **Idioma.** La primera vez se abre el selector de idioma ([F] `src/pc/djui/djui.c` L140–145). Después está en Opciones → Otros → Idioma.

- **Ficheros de otras apps:** no acepta. El filtro `VIEW` de «soltar fichero» está comentado en el manifiesto ([F] `platform/app/src/main/AndroidManifest.xml` L102–109), y también en [FD]. Tampoco hay `SEND`.
- **Al desinstalar:**
  - si se concedió el permiso, la carpeta `com.maniscat2.sm64coopdx` (partidas, ajustes y la copia de la ROM) **se queda** en el almacenamiento;
  - si no, se borra con la app.
- **Otros detalles.** Crea `.nomedia` (como carpeta) para que la galería no la indexe ([F] `pc_main.c` L523). En cada arranque mira si el oficial tiene versión nueva leyendo su `version.h` de GitHub ([F] `src/pc/update_checker.c` L14). Solo avisa: no actualiza.

## Partidas

Carpeta del juego = `<base>`:
- `{storage}/com.maniscat2.sm64coopdx` con el permiso concedido;
- `{data}` (= `Android/data/com.maniscat2.sm64coopdx/files`) sin él.

Todo lo del jugador va en `<base>/user/` ([F] `src/pc/platform.c` L354–364; `src/pc/fs/fs.c` L245–251).

| Qué | Dónde | Fuente |
|---|---|---|
| Partida (4 casillas del juego) | `user/sm64_save_file.bin`, la imagen EEPROM en bruto de 512 bytes | [F] `src/pc/fs/fs.h` L11; `src/pc/ultra_reimplementation.c` L127–170 |
| Datos guardados por mods (`mod_storage`) | `user/sav/<mod>.sav` | [F] `src/pc/mods/mod_storage.h` L13–14; `mod_storage.cpp` L63–69 |
| Ajustes | `user/sm64config.txt` y `user/sm64config-backup.txt` | [F] `src/pc/configfile.h` L8–9 |
| Copia de la ROM | `user/baserom.us.z64` | [F] `rom_checker.cpp` L62 |
| Caché de mods y mods del anfitrión | `user/mod.cache` y `user/.tmp/<sesión>/` | [F] `mod_cache.c` L15; `mods.c` L106–135 |

- **Escritura.** La partida se escribe entera de golpe, con `fopen("wb")`, sin copia de seguridad (`ultra_reimplementation.c` L161–166).
- **Mismo formato y nombre que en PC.** En escritorio está en `%APPDATA%\sm64coopdx\sm64_save_file.bin` ([F] `docs/lua/lua.md` L3–9), así que una partida pasa de PC a Android y al revés copiando el fichero.
- **Quién llega a ellas.**
  - En `{storage}`: cualquier gestor de archivos y SAF. Es una subcarpeta de la raíz, no una de las prohibidas para `ACTION_OPEN_DOCUMENT_TREE`.
  - En `{data}`: desde Android 11, el jugador no. El launcher sí, desde la 0.6.1, con su acceso a Android/data.
- **Qué no copiar nunca:** `user/baserom.us.z64` (es la ROM), `user/.tmp/` ni las carpetas `mods/`, `lang/`, `dynos/` y `palettes/` de `<base>`.

## Partidas compartidas con el PC

- **Con la nube del juego de PC `sm64coopdx`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-sm64coopdx` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [sm64coopdx.md](../sm64coopdx.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/com.maniscat2.sm64coopdx/user/sm64_save_file.bin` (fichero) con `{appdata}/sm64coopdx/sm64_save_file.bin` del PC.
  - 1: `{storage}/com.maniscat2.sm64coopdx/user/sav` (carpeta) con `{appdata}/sm64coopdx/sav` del PC.
- **Versiones:** antes de restaurar, el launcher avisa si la copia es de otra versión (compara los tres primeros números).
- **Hace falta que el juego tenga «Acceso a todos los archivos».** Sin él guarda en `Android/data` (ver «Preparación»). A esa partida el launcher llega desde la 0.6.1, con la depuración inalámbrica: la copia a GitHub en la parte del móvil (`saves-android-sm64coopdx`), pero no la comparte con el PC.
- **Lo que lee el jugador** (`note`): «La partida pasa tal cual entre el PC y el móvil. Usa la misma versión en los dos y cambia de partida con el juego cerrado. Dale al juego el permiso de almacenamiento: sin él guarda en Android/data, y esa partida se copia a tu GitHub, pero no se comparte con el PC. Los ajustes (y tu contraseña de CoopNet) no se comparten.»

## Mods

- **Formato** ([F] `src/pc/mods/mod.c` L547–570 y L353–392; `docs/lua/lua.md` L3–17):
  - un `.lua` (o `.luac`) suelto, o una carpeta con `main.lua` y más scripts;
  - subcarpetas opcionales: `actors/` (`.bin`, `.col`), `data/` (`.bhv`), `textures/` (`.tex`), `levels/` (`.lvl`) y `sound/`;
  - cabecera en comentarios: `-- name:`, `-- description:`, `-- incompatible:`, `-- category:` y `-- pausable:` (L468–489).
- **Carpetas:**
  - mods del jugador en `<base>/user/mods/`; los integrados, en `<base>/mods/`. Carga los dos sitios ([F] `src/pc/mods/mods.c` L261–284);
  - packs DynOS (modelos y texturas) en `<base>/user/dynos/packs/` o `<base>/dynos/packs/` ([F] `data/dynos.h` L31–34). Un colaborador del oficial indica `com.maniscat2.sm64coopdx/dynos/packs` ([IO] #684);
  - paletas (`.ini`) en `<base>/user/palettes/`.
- **Cómo se instalan en Android.**
  - En escritorio se arrastran a la ventana: `.lua`, `.zip` con mod o pack DynOS, o `.ini` de paleta ([F] `src/pc/mods/mod_import.c` L255–275; `src/pc/gfx/gfx_sdl.c` L341). En Android no hay forma de soltar ficheros.
  - Hay que copiarlos con un gestor de archivos, cosa que solo es práctica si el juego usa `{storage}`.
  - Un `.zip` hay que descomprimirlo antes.
- **Gestor del juego.**
  - Al crear partida: Crear → Mods, para activarlos y desactivarlos. Se guardan como líneas `enable-mod:` en `sm64config.txt` ([F] `configfile.c` L567).
  - Los packs DynOS se activan en la pausa → «Packs de DynOS».
  - Quien se une descarga solo los mods del anfitrión en `user/.tmp/`.
- **Comunidad.** mods.sm64coopdx.com, un foro XenForo con categorías como Rom Hacks, Game Modes, Custom Characters (Character Select, DynOS), Movesets o Audio ([WEB]).
  - No hay API pública: solo RSS del foro.
  - La wiki (wiki.sm64coopdx.com) pide iniciar sesión.
  - No se ha comprobado si las descargas piden cuenta.
- **Documentación** para hacer mods: `docs/lua/` del oficial (API de Lua completa desde v1.5.1, [O] notas de v1.5.1).
- **Paquetes de texturas «a lo sm64ex»:** no. Las texturas se cambian con packs DynOS.

## Logros

No tiene: no hay código de logros en [F]. Lo que aparece es la API de Discord, que en Android ni se compila (`DISCORD_SDK := 0`, [F] `Makefile` L150), y comentarios de la documentación de Lua.

## Ajustes

- **Fichero:** `<base>/user/sm64config.txt`, con una opción por línea (`clave valor`).
  - También lleva líneas `enable-mod:`, `dynos-pack:`, `save-name:`, `ban:` y `moderator:` ([F] `src/pc/configfile.c` L1005–1020 y L567–670).
  - Conviene tocarlo con el juego cerrado: lo reescribe al salir ([F] `pc_main.c` L460).
- **Valores propios de Android** ([F] `configfile.c`):
  - pantalla completa forzada; la opción no sale ni en el fichero ni en el menú (L86 y L303–305);
  - cámara libre (`bettercam_enable`) y giro con el dedo (`bettercam_mouse_look`) activados (L199–211);
  - `djui_scale` = 3, es decir, menús a x1.0 (L283; opciones Auto, x0.5, x0.75, x1.0 y x1.5 en `djui_panel_menu_options.c` L145);
  - sin «silenciar al perder el foco» (L327).
- **Opciones útiles:**
  - `framerate_mode` (0 automático, 1 manual, 2 sin límite), `frame_limit` (60) e `interpolation_mode` (L102–104);
  - `texture_filtering` (0 cercano, 1 bilineal, 2 trilineal), `msaa`, `vsync` y `coop_draw_distance` (6);
  - volúmenes: `master_volume`, `music_volume`, `sfx_volume` y `env_volume`;
  - `language`, que vacío es inglés ([F] `djui_language.c` L22);
  - jugador: `coop_player_name`, `coop_player_model` y `coop_player_palette_*`;
  - red: `coop_host_port` (7777), `coop_join_ip`, `coop_network_system` y `amount_of_players` (hasta 16, [F] `include/types.h` L602);
  - controles táctiles: `touch_*`, uno por botón, más `touch_autohide` y `touch_slide` (L444–467).
- **Menú propio, en español** (Opciones):
  - Jugador, Cámara, Controles (con «Control Táctil»), Pantalla, Sonido y Otros;
  - en Otros están Idioma y «Opciones del menú», con el tamaño de los menús ([F] `lang/Spanish.ini`; `djui_panel_misc.c` L44–70).

## Controles

- **Táctiles** ([F] `src/pc/djui/djui_panel_touch_controls.c` L9–19; `src/pc/controller/controller_touchscreen.h`):
  - Opciones → Controles → Control Táctil, con un editor de posición y tamaño para cada botón («Editar Controles Táctiles»), esconderlos solos, «slide touch» e ignorar toques fantasma;
  - elementos: stick, zona para girar la cámara, A, B, X, Y, Start, L, R, Z, botones C, cruceta, chat, lista de jugadores y consola;
  - siempre en horizontal ([F] `gfx_sdl.c` L137; manifiesto L91).
- **Mando:** por Bluetooth o USB, vía SDL (`HIDDevice*` en el APK). El acelerómetro no afecta al juego desde Av1.3.2 ([R]). Se reasigna en Controles → Botones de N64 y Extras.
- **Teclado y ratón:** sí. Declara `android.hardware.type.pc` como opcional.
- **Android TV:** sale en el lanzador de TV (`LEANBACK_LAUNCHER` y banner; [F] manifiesto L96; [PR] #34).

## Multijugador

- **CoopNet** (salas en servidor del proyecto) o **conexión directa** (UDP, puerto 7777 por defecto; [W] «Hosting and joining»; [F] `configfile.h` L16).
- **Salas públicas, solo entre Android.** Las crea y las busca con el nombre `sm64coop-android` ([F] `src/pc/network/version.h` L30–31; `coopnet/coopnet.c` L35–41 y L227–231; [R] Av1.4).
- **Para jugar con PC:** sala privada de CoopNet (con contraseña, que usa el nombre `sm64coopdx`) o conexión directa.
- **Misma versión que el anfitrión.** La versión de red es la del oficial (`v1.5.1`, [F] `version.h` L4). Cuando el oficial saque otra, los de Android no podrán unirse a partidas de PC con la nueva hasta que el fork se ponga al día.
- **Sin Discord.** No hay invitaciones de Discord (SDK desactivado) ni Mumble ([F] `Makefile` L147–152; `pc_main.c` L505–507).
- **Rival en las salas públicas.** Las compilaciones no oficiales necesitan aprobación manual para entrar en las salas públicas de CoopNet ([IO] #1391). Este port tiene su propia lista.

## Requisitos

- Android 7.0 o más nuevo (API 24) ([APK]).
- Móvil de 64 bits, arm64-v8a o x86_64 ([APK]). Sin 32 bits desde Av1.3: el oficial tampoco lo da ([R] Av1.3; [IO] #1199).
- OpenGL ES 3.0, obligatorio en el manifiesto y en el contexto que pide ([F] manifiesto L12; `gfx_sdl.c` L150–153). Sin Vulkan.
- Unos 150 MB del APK, más 28 MB de contenido copiado y 8 MiB de la copia de la ROM. Internet para jugar en línea.
- No hay lista de dispositivos probados ni de RAM.

## Problemas conocidos

- **Menús que no caben.** Con los menús a x1.0 no se puede pulsar «Acepto» en las normas de CoopNet: el texto tapa los botones ([IO] #1159, abierto; #1338 y #1339 cerrados como duplicados).
  - Arreglo: Opciones → Otros → Opciones del menú → Tamaño de DJUI a x0.75 o x0.5.
- **Stick táctil.** Prefiere las diagonales y solo responde si se toca el centro ([PR] #39, abierto desde 2026-08-02, sin fusionar).
- **Saltos de fotogramas** ocasionales, también en Android ([IO] #933, abierto).
- **Actualizaciones.** No se renuevan los mods ni los idiomas integrados (ver Preparación).
- **Carpeta según el permiso.** Si se deniega el permiso, todo va a `Android/data` y no se puede poner mods a mano.
- **Sin issues en el fork.** Están desactivados: los fallos se cuentan en el Discord «CoopDX Android» ([IO] #1054 y #684).
- **La próxima versión** ([FD], sin publicar) pasa a SDL3, cambia el selector de ROM y bloquea el juego en Android 11+ hasta conceder «Acceso a todos los archivos».

## Enlaces

- Repositorio: https://github.com/ManIsCat2/sm64coopdx (releases: https://github.com/ManIsCat2/sm64coopdx/releases).
- Discord del port, «CoopDX Android» (4.293 miembros; enlace válido y sin caducidad a 2026-12-06): https://discord.gg/WzQSRfHh6g. Lo dan los colaboradores del oficial ([IO] #1072 y #684).
- Discord oficial, «Coop Central»: https://discord.gg/TJVKHS4 ([F] `README.md`).
- Web oficial: https://sm64coopdx.com. Mods: https://mods.sm64coopdx.com.
- Proyecto original: https://github.com/coop-deluxe/sm64coopdx. Documentación de Lua: https://github.com/coop-deluxe/sm64coopdx/blob/main/docs/lua/lua.md
- Wiki del fork (compilar en Termux y crear o unirse a partidas): https://github.com/ManIsCat2/sm64coopdx/wiki
- Licencia: ni el fork ni el oficial tienen licencia; GitHub no detecta ninguna y no hay `LICENSE` en la raíz. Solo los componentes de terceros llevan la suya (miniz, SDL, herramientas de `tools/`).
- IA: no consta. Ni el README ni el catálogo público lo dicen, y los 40 últimos commits de `android-dev` no llevan coautores de IA.

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión de la app:

- **Instalar y actualizar** `sm64coopdx.apk` comprobando paquete y firma, con dos avisos:
  - **Versión.** Comparar por etiqueta de la release (o por el SHA-256 del fichero), no por versionCode, que se repite en las versiones de corrección. Al instalar, aceptar un versionCode igual al instalado.
  - **Firma.** Como la clave privada es pública, la firma no basta para saber que el APK es el bueno. Hay que comprobar también el SHA-256 del fichero contra el `digest` que da GitHub (lo hay desde Av1.4) y descargar solo de las releases de este repositorio.
- **Abrir y desinstalar.** Al desinstalar, avisar de que `com.maniscat2.sm64coopdx` (partidas, ajustes y copia de la ROM) se queda en el almacenamiento si se concedió el permiso, o se borra con la app si no.
- **Enseñar** requisitos, pasos (permiso, ROM USA `.z64`, idioma), dónde están las partidas, los avisos de multijugador y los enlaces.

Alcanzable después:

- **Partidas al repositorio privado:** hecho, sin SAF (ver «Partidas compartidas con el PC»). Nunca `user/baserom.us.z64` ni `user/.tmp/`.
- **Mods y packs DynOS con SAF** (prioridad media).
  - Con la misma carpeta, poner en `user/mods/` un `.lua` o una carpeta con `main.lua` (descomprimiendo el `.zip`), en `user/dynos/packs/` los packs y en `user/palettes/` las paletas.
  - Siempre a partir de ficheros que elige el jugador y como acción explícita suya: es código Lua.
  - mods.sm64coopdx.com no tiene API, así que no hay catálogo dentro del launcher: como mucho, un botón para abrir la web.
- **«Renovar contenido integrado» tras actualizar** (prioridad media). Borrar `lang/`, `mods/`, `dynos/` y `palettes/` de la raíz de la carpeta (nunca `user/`) para que el juego los copie de nuevo al abrirse.
- **Avisos de multijugador** (prioridad baja): salas públicas solo entre Android; con PC, sala privada o conexión directa y la misma versión. Avisar también cuando el oficial saque una versión que el fork aún no tiene.
- **Detectar el permiso denegado** (prioridad baja). Si la carpeta no existe en el almacenamiento compartido, explicar que el juego está usando `Android/data` y que hay que darle «Acceso a todos los archivos» (y que entonces empieza de cero en la otra carpeta).

No alcanzable:

- **Los mods y los ajustes de `Android/data/com.maniscat2.sm64coopdx`** (desde Android 11), si el jugador denegó el permiso: ahí el launcher solo toca las partidas.
- **Pasarle la ROM o un mod a la app:** no acepta `VIEW` ni `SEND`. Tampoco hace falta para la ROM: la pide ella con el selector.
- **Logros:** el juego no tiene.

## Fuentes

- Fork: https://github.com/ManIsCat2/sm64coopdx/tree/99c8d21abe4d24649b508d0f216c4359ed5d2a7a
  - `src/pc/platform.c`, `pc_main.c`, `rom_checker.cpp`, `rom_assets.h` y `loading.c`;
  - `src/pc/configfile.c` y `.h`, `fs/fs.c` y `.h`, `ultra_reimplementation.c` y `update_checker.c`;
  - `src/pc/mods/` (`mods.c`, `mod.c`, `mod_import.c`, `mod_storage.cpp` y `.h`, `mod_cache.c`);
  - `src/pc/network/version.h` y `.c`, `src/pc/network/coopnet/coopnet.c`;
  - `src/pc/djui/` (`djui.c`, `djui_language.c`, `djui_panel_misc.c`, `djui_panel_menu_options.c`, `djui_panel_touch_controls.c`, `djui_panel_controls.c`);
  - `src/pc/gfx/gfx_sdl.c`, `data/dynos.h`, `include/types.h` y `lang/Spanish.ini`;
  - `platform/app/build.gradle`, `platform/app/src/main/AndroidManifest.xml`, `platform/app/src/main/java/org/libsdl/app/SDLActivity.java` y `platform/android/certificate.pem`;
  - `Makefile`, `sm64.us.sha1`, `README.md`, `docs/lua/lua.md` y `.github/workflows/build-coop.yaml`.
- Rama en desarrollo: `src/pc/platform.c` y `platform/app/src/main/AndroidManifest.xml` en `android-dev` (consultada el 2026-12-06).
- Releases: https://github.com/ManIsCat2/sm64coopdx/releases (notas de Av0.1 a Av1.5.1). APK leídos por rangos: Av1.1, Av1.2.1.1, Av1.3, Av1.3.2, Av1.4, Av1.4.1, Av1.5 y Av1.5.1.
- Oficial: https://github.com/coop-deluxe/sm64coopdx/releases/tag/v1.5.1 (`sm64coopdx_Windows.zip`, solo su índice). Issues #684, #685, #719, #933, #1054, #1072, #1159, #1199, #1338, #1339, #1391 y #1473.
- Pull requests del fork: #34, #39, #40 y #41.
- Wikis: https://github.com/ManIsCat2/sm64coopdx/wiki y https://github.com/coop-deluxe/sm64coopdx/wiki
- Web: https://sm64coopdx.com (FAQ) y https://mods.sm64coopdx.com. Invitaciones de Discord comprobadas con la API pública de invitaciones.
- Catálogo público: ficha `sm64coopdx-2` de recomplauncher.com (imágenes comprobadas, responden 200).
