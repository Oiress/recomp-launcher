# Super Smash Bros. · BattleShip (Android)

- Repositorio: JRickey/BattleShip · Licencia: MIT, solo para la capa del port; GitHub dice «NOASSERTION» porque el `LICENSE` añade notas de alcance: la decompilación de `decomp/` (VetriTheRetri/ssb-decomp-re) no publica licencia ([B] `LICENSE` L1–3 y L24–41) · Inspeccionado: 2026-12-06
- Última release: v1.6 (2026-08-12) · Fichero: `BattleShip-android.apk` (123,9 MB, sha256 `310f2ff55454faf6b8cfb9a3088beba3ef98cefb75b92c7b6bc8183a108648b8`) · `asset`: `^BattleShip-android\.apk$`
  - Variante de 32 bits, aparte desde v1.5: `BattleShip-android-armeabi-v7a.apk` (107,1 MB, sha256 `21d9965ed694af5142edade56e094dc8e125f6819a60b2913b09646d4099ebe1`) · `assetArm32`: `^BattleShip-android-armeabi-v7a\.apk$`.
  - Desde v1.5, cada release trae también `SHA256SUMS.txt` con los mismos SHA-256 que da GitHub ([R] v1.5–v1.6).
  - Ojo: en v1.6 el de 32 bits tiene más descargas que el de 64 (10 547 frente a 7 136): mucha gente coge el que no es. El launcher debe elegir solo.
- APK: paquete `com.jrickey.battleship` · versión «0.1.0-spike» (versionCode 1) **en todas las releases** · SDK mínimo 24 (Android 7.0) desde v1.5.1; 26 (Android 8.0) de v1.1 a v1.5 · objetivo 34 · ABIs arm64-v8a (y armeabi-v7a en el otro APK) · OpenGL ES 3.0 obligatorio · firma SHA-256 `fcf996399e5f2e81e88d2070515cb0424a3e355e7bd6ca0775a16d2d4ffafa2e`.
  - La firma es la misma en las 8 releases con APK (v1.1, v1.2, v1.3, v1.4, v1.4.1-hotfix, v1.5, v1.5.1 y v1.6) y en los dos APK. Es un certificado propio: «CN=BattleShip, O=JRickey, C=US», válido de 2026-05-24 a 2126 ([APK]). Se puede actualizar encima sin perder nada.
  - La CI firma con un almacén de claves guardado en los secretos del repo y, si faltara, con la clave de depuración ([B] `.github/workflows/release.yml` L325–355). Hasta hoy no ha pasado.
  - versionName y versionCode no cambian nunca ([B] `android/app/build.gradle.kts` L138–139): el APK instalado no dice qué versión es.
- Catálogo público (recomplauncher.com): ficha `battleship` «Super Smash Bros.» (n64), Windows, Linux, macOS y Android, versión 1.6, 80 156 descargas.
  - Coinciden el paquete, la firma, el SDK mínimo (24) y las ABIs (arm64-v8a). Versión Android «0.1.0-spike (1)».
  - Sus etiquetas «Online» y «Netplay» no son ciertas: el juego en línea está «Work in progress» ([B] `README.md` L101–103). «Mods» en Android son solo packs de texturas.
  - `ai: {uses: [code], by: store}`.
- IA: el autor cuenta que lo hizo «solo, con Claude» hasta la v0.3-beta y que ya no es un proyecto «puramente de IA» ([B] `README.md` L109). El repo trae un `CLAUDE.md` con instrucciones para agentes, y hay PR marcados «[codex]» (#226, [R] v1.3).
- Otros candidatos: no hay. El propio proyecto publica el APK (no es un port de otro repo). La base es la decompilación VetriTheRetri/ssb-decomp-re, con libultraship y Torch modificados (forks en JRickey/libultraship y JRickey/Torch, rama `ssb64`).
- Actividad:
  - Última release: v1.6 (2026-08-12).
  - Último commit de una persona en `main`: 2026-09-28. Desde entonces solo hay commits automáticos de las gráficas del README.
  - El arreglo del error de arranque de #259 está en `main` desde el 2026-08-31, sin publicar.
  - En los issues se pregunta si está abandonado (#281, #282).
- Fuentes abreviadas:
  - **[B]**: JRickey/BattleShip en la etiqueta `v1.6` (78069c1).
  - **[Bm]**: la rama `main` en ca4e636 (2026-12-05).
  - **[L]**: JRickey/libultraship en cdb279c, el submódulo de v1.6.
  - **[APK]**: lectura por rangos de los APK publicados (manifiesto, firma, lista de ficheros, `assets/config.yml` y el contenido de `assets/f3d.o2r`).
  - **[R]**: notas de las releases.
  - **[I#n]**: issue n.
  - «L…» son líneas. Las rutas Java van bajo `android/app/src/main/java/com/jrickey/battleship/`.

## Qué pone el jugador

- **ROM de Super Smash Bros. para N64, versión USA (NTSC-U v1.0)**: código `NALE`, nombre interno `SMASH BROTHERS`.
  - SHA-1 `e2929e10fccc0aa84e5776227e798abc07cedabf` y MD5 `f7c52568a31aadf26e14dc2b6416b2ed` ([B] `README.md` L22–24; `docs/architecture.md` L47–50).
  - Torch elige la configuración por el SHA-1 de la ROM ([APK] `assets/config.yml`).
- **Formatos**: `.z64`, `.v64` y `.n64`. Torch pasa la ROM a big-endian en memoria antes de calcular el hash, así que vale cualquier orden de bytes ([Bm] `docs/bugs/android_torch_silent_failure_2026-08-31.md`).
  - El selector acepta cualquier fichero (`*/*`) ([B] `BootActivity.java` L272–277).
  - Un `.zip` o `.7z` no vale: se lee el fichero tal cual.
  - Tampoco valen las ROM v1.1, iQue, recortadas, con cabecera o sobredumpeadas ([Bm] mismo documento).
- **Solo la USA en Android.**
  - El APK se compila únicamente para la USA ([B] `CMakeLists.txt` L104–112; `.github/workflows/release.yml` L275–279 y L477–478), y la pantalla de bienvenida pide la «(US) ROM» ([B] `BootActivity.java` L260–268).
  - El puente de Torch usa direcciones fijas de la USA v1.0 ([B] `port/android_torch_bridge.cpp` L41–43).
  - El `config.yml` del APK también lleva el hash japonés (`4b71f0e01878696733eefa9c80d11c147ecb4984`), así que la extracción no rechaza la ROM japonesa. Pero el juego está compilado para la USA: no está soportado.
  - La versión japonesa solo existe para escritorio (`BattleShip-JP-*`).
- No pide nada más: ni BIOS ni otros ficheros.

## Preparación

1. **Primer arranque.** `BootActivity` es la actividad del icono ([B] `AndroidManifest.xml` L50–66). Copia del APK a `{data}` (`Android/data/com.jrickey.battleship/files`) tres cosas ([B] `AssetExtractor.java` L46–94):
   - `f3d.o2r`: los shaders de Fast3D;
   - `config.yml`;
   - `yamls/`.

   Ninguno de los tres son datos del juego:
   - `f3d.o2r` (20 KB) solo trae ficheros `shaders/…` en GLSL, HLSL y Metal ([APK]);
   - los `yamls/us` y `yamls/jp` son tablas de desplazamientos y tamaños de la ROM ([B] `yamls/us/*.yml`);
   - la regla de compilación dice: «NEVER bundle anything ROM-derived» ([B] `android/app/build.gradle.kts` L64–71).
2. **La ROM la pide la propia app.** Enseña el botón «Choose your SSB64 ROM (.z64)» ([B] `BootActivity.java` L128–131).
   - Abre el selector de Android (SAF, `ACTION_OPEN_DOCUMENT`).
   - Copia la ROM elegida a la caché como `user_rom.z64` ([B] `RomImporter.java` L43–66).
   - Ejecuta Torch (`libtorch_runner.so`), que escribe `{data}/BattleShip.o2r` ([B] `BootActivity.java` L218–254 y L279–300).
   - Saca también los iconos de los escenarios extra a `{data}/assets/css_icons/` ([B] `port/android_torch_bridge.cpp` L406–418).
   - Al acabar borra la copia de la ROM (L233–235) y arranca el juego (L367–371).
   - `BattleShip.o2r` ocupa unos 12 MB (12 114 884 bytes en la extracción de prueba del documento de #259). Tarda «unos segundos»: unos 5 en el emulador ([B] `docs/android_port_status_2026-05-01.md` L12–17).
3. **Permisos.** No pide «Acceso a todos los archivos» ni ningún permiso de almacenamiento: solo `VIBRATE` ([B] `AndroidManifest.xml` L28; [APK]).
4. **Ficheros de otras apps.** No los acepta. El filtro `VIEW` de `BootActivity` no lleva `<data>`: solo está para los accesos directos ([B] `AndroidManifest.xml` L73–77).
   - El extra `ssb64.dev_rom` (ruta absoluta de una ROM) funciona también en la versión publicada ([B] `BootActivity.java` L198–202). Pero la app solo puede leer sus propias carpetas, así que otra app no puede usarlo para darle la ROM.
5. **Si la ROM no es la buena.** En v1.6 sale «[Phase 4.4] Torch returned success but BattleShip.o2r is not in /storage/emulated/0/Android/data/com.jrickey.battleship/files» y la pantalla se queda ahí ([I#259], abierto). Al volver a abrir la app, pide la ROM de nuevo (`BattleShip.o2r` no existe).
   - En `main` (sin publicar) sale «That file isn't a supported ROM…» y vuelve a enseñar el selector ([Bm] `BootActivity.java`, `switch (rc)`).
   - Ese texto dice que vale también la japonesa, y en Android no es así.
6. **Volver a extraer.** Hay tres maneras:
   - el acceso directo «Re-extract ROM», manteniendo pulsado el icono: arranca `BootActivity` con `ssb64.repick=true`, que borra `BattleShip.o2r` y vuelve a pedir la ROM ([B] `res/xml/shortcuts.xml` L13–29; `BootActivity.java` L146–161);
   - en el juego, «Assets → Extraction → Schedule Re-extract» ([B] `port/gui/PortMenu.cpp` L1338–1351);
   - si se cancela el selector, la app vuelve a pedir la ROM al abrirla.
7. **Al actualizar no se vuelve a extraer nada.**
   - En Android, el juego no comprueba con qué versión se extrajo `BattleShip.o2r` ([B] `port/first_run.cpp` L370–375). En escritorio, sí ([B] `CMakeLists.txt` L552–575).
   - La copia de `f3d.o2r`, `config.yml` y `yamls/` solo se repite si cambia el versionCode ([B] `AssetExtractor.java` L52–60), y es siempre 1.
   - De v1.1 a v1.6, los `yamls/`, `config.yml`, Torch y los shaders son idénticos (mismos hashes de árbol en git), así que por ahora no ha causado fallos. Pero `main` ya lleva otro Torch.
   - Si una versión futura cambia el formato, en Android habrá que volver a extraer a mano. Ni así se renovarían `yamls/` ni `config.yml`: haría falta borrar los datos de la app.

## Partidas

- **Partida**: `{data}/ssb64_save.bin`, la SRAM del cartucho en bruto ([B] `port/port_save.cpp` L13–29 y L45).
  - `{data}` es `SDL_AndroidGetExternalStoragePath()`, es decir, `getExternalFilesDir(null)` = `/storage/emulated/0/Android/data/com.jrickey.battleship/files` ([L] `src/ship/Context.cpp` L517–523; [I#259]).
- **Ajustes**: `{data}/BattleShip.cfg.json` ([B] `port/port.cpp` L667–671). También `{data}/imgui.ini` y los registros en `{data}/logs/`.
  - `ssb64.log` va a los datos privados (`SDL_GetPrefPath`, [B] `port/port.cpp` L1217–1229).
- **Otras apps no pueden llegar** desde Android 11: la partida está en `Android/data` de otro paquete.
- **Copia de seguridad de Google.** La app tiene `allowBackup` y solo incluye `ssb64_save.bin`, tanto en la copia en la nube como al pasar a otro móvil ([B] `res/xml/backup_rules.xml` L26; `res/xml/data_extraction_rules.xml` L17–25).
  - Es la única copia fuera del móvil, y solo si el jugador tiene activada la copia de seguridad de Android.
- **Desinstalar borra la partida** junto con todo `{data}`. Actualizar encima no la toca: misma firma y mismo paquete.

## Mods

- **Mods de código (TinyCC) y de recursos (`.o2r`/carpetas con `manifest.json`): no hay en Android.**
  - `DISABLE_SCRIPTING` va forzado en Android ([B] `CMakeLists.txt` L13–20) y el menú «Script Mods» se oculta ([B] `port/gui/PortMenu.cpp` L1458).
  - El README lo dice: «Desktop only; scripting is disabled on Android» ([B] `README.md` L88).
- **Packs de texturas HD: sí.** Son packs de PNG con nombres al estilo GLideN64, que se leen dentro del `.zip` sin descomprimir ([B] `README.md` L87; `port/hires/HiResPack.cpp` L432–447).
  - **Dónde van:** `{data}/mods/`.
  - **Cómo se meten:** manteniendo pulsado el icono → «Import texture pack» (`ssb64.import_pack=true`). Abre el selector de Android, copia el `.zip` a `{data}/mods/` y comprueba que es un zip válido de hasta 1 GB («Real packs are ~200 MB») ([B] `res/xml/shortcuts.xml` L31–47; `PackImporter.java` L48–50 y L94–160).
  - **Copiarlo a mano no vale:** un fichero puesto en `Android/data/…` por otra app es de otro usuario y el juego no puede leerlo ([B] `PackImporter.java` L22–27).
  - **Se activa en el menú.** En Android viene **apagado**: Assets → Mods → «Hi-Res Texture Pack», CVar `gHiResTextures.Enabled` ([B] `port/hires/HiResPack.h` L42–51; `PortMenu.cpp` L1365–1385).
  - **Límites en Android:** caché de 128 MB (`gHiResTextures.CacheBudgetMB`) y como mucho 2048×2048 por textura ([B] `HiResPack.h` L53–75).
- **Comunidad:** el README recomienda el pack «SSB Reloaded» de GhostlyDark (https://evilgames.eu/texture-packs/ssb-reloaded.htm#pc). No hay catálogo de mods propio ni comunidad en Thunderstore o GameBanana para Android.
- El PR #270 (abierto) prepara mods `.o2r` «drop-in». No hay nada que indique que llegarán a Android.

## Logros

- No tiene: no hay código de logros en [B] ni en [L].

## Ajustes

- **Fichero:** `{data}/BattleShip.cfg.json` (CVars de libultraship). Desde Android 11 no se puede tocar desde fuera.
- **Menú del juego:** es el de libultraship (ImGui). Se abre con:
  - el botón ≡ arriba a la izquierda;
  - el botón Atrás de Android;
  - Select del mando ([B] `BattleShipActivity.java` L74–119; `TouchOverlay.java` L196–197).
- **Settings → Graphics** ([B] `PortMenu.cpp` L880–1053):
  - resolución interna, «Low Resolution Mode», MSAA y filtro de texturas;
  - Vsync y «Renderer API»: en Android solo hay OpenGL ES;
  - «Widescreen» (`gEnhancements.Widescreen`, encendido por defecto) y recorte de overscan;
  - «Enhanced Framerate (Interpolated)» (`gEnhancedFps`): 60, 120, 180 o 240 fps interpolados. La lógica sigue a 60 Hz (L966–978).
  - En Android no están los shaders de posproceso ni el descargador de shaders (L940–956), ni la pantalla completa en ventana (L980).
- **Settings → Gameplay** (L1054–1153):
  - sin peligros de escenario y reglas de competición;
  - Z-Cancel automático y aviso de Z-Cancel fallido;
  - arrancar en la selección de personaje, Clásico cooperativo (con fuego amigo) y saltar resultados;
  - CPU nivel 9, música aleatoria o elegida, y ocultar el HUD.
- **Settings → Cheats:** desbloquear todo o cada personaje y extra (`gCheats.*`, L1293–1309).
- **Settings → Audio:** volúmenes general, música, efectos y voces, y silenciar al perder el foco.
- **Lo que no hay en Android** ([B] `CMakeLists.txt` L470–484; `PortMenu.cpp` L861–866 y L1670–1673):
  - el actualizador integrado: las actualizaciones son cosa del launcher;
  - Discord Rich Presence.

## Controles

- **Mando** ([B] `README.md` L92; `TouchOverlay.java` L264–330):
  - por Bluetooth o USB, con SDL2;
  - hasta 4 mandos (multijugador local) y vibración;
  - al conectar uno, los controles táctiles y el botón ≡ se ocultan.
  - El adaptador de GameCube y el de Raphnet son de escritorio.
- **Táctil** ([B] `TouchOverlay.java` L20–46 y L171–197):
  - stick fijo en la mitad izquierda;
  - A, B y Start;
  - Z y R arriba a la derecha;
  - ≡ arriba a la izquierda.
  - No hay botones C, cruceta ni L ([I#241]), ni editor de posiciones ([I#242]).
- **Pantalla:** siempre en horizontal ([B] `BattleShipActivity.java` L52–72).

## Requisitos

- **Android:** 7.0 o superior (API 24) desde v1.5.1. Antes pedía 8.0 ([B] `android/app/build.gradle.kts` L127–136; `docs/bugs/android_v7a_minsdk_too_high_2026-07-10.md`).
- **Procesador:** arm64-v8a, o armeabi-v7a con su APK aparte. No hay x86 ni x86_64.
- **Gráficos:** OpenGL ES 3.0 obligatorio ([B] `AndroidManifest.xml` L17). No usa Vulkan.
- **Espacio:**
  - el APK: 124 MB, o 107 MB el de 32 bits;
  - `BattleShip.o2r`: unos 12 MB;
  - la copia temporal de la ROM en la caché;
  - los packs HD: hasta 1 GB.
- **RAM:** el proyecto no la dice. Los packs HD vienen apagados en Android para no agotar la memoria ([B] `HiResPack.h` L42–51).
- **Probado en:**
  - el emulador de Android: el autor solo tenía eso en v1.1 ([R] v1.1);
  - mejoras para dispositivos reales de un colaborador ([R] v1.5);
  - el código menciona la Odin 2 ([B] `BattleShipActivity.java` L80).
  - El catálogo público lo da por bueno en portátiles (`handheld.ok`, 3 votos), sin modelos.
- **Android TV:** no tiene entrada `LEANBACK_LAUNCHER`, así que no sale en la pantalla de inicio de una tele, aunque el de 32 bits está pensado también para cajas Android TV ([B] `docs/android_armeabi_v7a_2026-06-20.md`). Se puede abrir desde otra app.

## Issues abiertos que afectan a jugar

- **#259** (2026-08-13): «Cannot boot game on Android». Ver «Preparación», punto 5. Hay dos personas más con el mismo fallo y una pregunta si habrá release.
- **#258**: el desplegable de «Input Mapping» para el táctil («SSB64 Touch Overlay (SDL)») no se puede tocar, así que no se puede remapear.
- **#250**: el stick táctil sale descolocado en una tableta de 1920×1200.
- **#241** y **#242**: piden botones C, cruceta y L, y un editor del táctil. El autor quitó el recentrado del stick en v1.5.
- **#282**: tirones en el modo Clásico (contra el equipo de polígonos) y en la selección de personaje.
- **#281** y un comentario de #282 preguntan si el proyecto está parado. En #281 se comenta que se ha anunciado una recompilación de Smash 64.
- No hay wiki (el repositorio de la wiki no existe). Las Discussions están activadas.

## Enlaces

- Repositorio: https://github.com/JRickey/BattleShip
- Discord: https://discord.gg/bAE73kxKXY (la web del repositorio).
- Pack HD «SSB Reloaded» (GhostlyDark): https://evilgames.eu/texture-packs/ssb-reloaded.htm#pc
- Decompilación de base: https://github.com/VetriTheRetri/ssb-decomp-re
- Documentación: `BUILDING.md`, `docs/architecture.md` y `docs/modding.md` (los mods son de escritorio).
- Imágenes del catálogo público:
  - https://recomplauncher.com/media/pc-battleship-icon-6232fae8.png
  - https://recomplauncher.com/media/pc-battleship-cover-5bfadec3.jpg
  - https://recomplauncher.com/media/pc-battleship-hero_web-faa33250.jpg
  - https://recomplauncher.com/media/pc-battleship-logo-3936ee07.png

  Las cuatro responden 200.

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión:

- **Instalar y actualizar.**
  - El APK de 64 bits con `^BattleShip-android\.apk$`; el de 32 bits con `^BattleShip-android-armeabi-v7a\.apk$`, solo si el móvil no tiene ABIs de 64 bits.
  - Comprueba el paquete `com.jrickey.battleship` y la firma `fcf99639…`, que es estable, así que actualizar encima conserva `{data}`.
  - Android deja instalar encima con el mismo versionCode: solo rechaza bajarlo.
- **Abrir y enseñar** requisitos, pasos, dónde está la partida y enlaces.
- **Desinstalar, preguntando antes.** Dice que la partida (`ssb64_save.bin`) se borra y si la última está en GitHub. Si falta, ofrece subirla antes. No dice que también se borra `BattleShip.o2r`, que se vuelve a sacar de la ROM.

Alcanzable:

- **Saber qué versión hay instalada** (prioridad alta). El APK no lo dice: «0.1.0-spike» y versionCode 1 siempre.
  - Guardar la etiqueta y el SHA-256 del APK al instalarlo.
  - Para lo instalado por otra vía, calcular el SHA-256 del `base.apk` instalado (`ApplicationInfo.sourceDir` se puede leer; hace falta declarar el paquete en `<queries>`) y compararlo con el `digest` de cada release o con su `SHA256SUMS.txt`.
  - Nunca decidir si hay actualización por versionCode o versionName.
- **Elegir bien el APK** (prioridad alta): arm64 si `Build.SUPPORTED_64_BIT_ABIS` no está vacío. Muchos jugadores bajan hoy el de 32 bits sin necesidad.
- **Explicar el error de la ROM de v1.6** (prioridad alta): ponerlo en los pasos, porque el texto del juego confunde (#259).
- **Botón «Volver a extraer la ROM»** (prioridad media): abrir `com.jrickey.battleship/.BootActivity` (exportada) con el extra booleano `ssb64.repick=true`.
  - Sirve para cambiar de ROM o tras una actualización que cambie el formato, porque Android no vuelve a extraer solo.
  - Avisar de que borra `BattleShip.o2r` antes de abrir el selector.
- **Botón «Importar pack de texturas»** (prioridad media): la misma actividad con `ssb64.import_pack=true`. Abre el selector del propio juego.
  - Recordar que hay que encenderlo en Assets → Mods.
  - Enlazar el pack de GhostlyDark.
- **Abrirlo en Android TV** (prioridad baja): como no sale en la pantalla de inicio de la tele, el launcher puede ser la forma de abrirlo.

No alcanzable:

- **Darle la ROM al juego.** No acepta `VIEW` ni `SEND` con ficheros. `ssb64.dev_rom` pide una ruta que el juego pueda leer, y sin permisos de almacenamiento solo lee sus carpetas. El launcher tampoco puede escribir en su `Android/data`. El jugador la elige en el juego.
- **Copiar la partida o tocar los ajustes.** Están en `{data}` (Android 11+), y SAF no sirve: el juego no tiene carpeta en `{storage}` ni un `DocumentsProvider` propio.
- **Mods de código o de recursos.** Están desactivados en Android: solo hay packs de texturas.
- **Logros.** El juego no tiene.
- **Juego en línea.** Aún no existe («Work in progress»). No ponerlo como etiqueta.
