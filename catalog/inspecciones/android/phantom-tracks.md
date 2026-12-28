# Zelda: Phantom Hourglass y Spirit Tracks · Phantom Tracks (Android)

- Repositorio: dguillot-gh/phantom-tracks · Licencia: GPL-3.0 · Inspeccionado: 2026-12-28
- Última release: `suite-v0.2.2` (2026-12-28) · Fichero: `PhantomTracks.apk` (84,0 MB; 88.075.580 bytes, sha256 `b0f6b6ca1af889b5167533bf2e9465c31715b04b0ef55f2e8eed326abe8cd347`, el `digest` de GitHub) · `asset`: `^PhantomTracks\.apk$`
  - Las 7 releases `suite-v` (de la 0.1.0-pre1, preliminar del 2026-12-07, a la 0.2.2) traen su APK con este mismo nombre ([GH] releases).
  - **El repositorio publica más APK, y ninguno se llama igual:**

    | Releases | APK | Paquete | Qué es |
    |---|---|---|---|
    | `test-282-gl2d` y `test-282-gl2d-2`, preliminares | `PhantomTracks-test-282.apk` y `PhantomTracks-test-282b.apk` | `com.phantomtracks.app` | pruebas para un fallo de la Retroid Pocket 5 |
    | `v0.1.0` a `v0.4.7` y `ph-v0.4.8` a `ph-v0.5.3` | `PhantomHourglass.apk` | `com.phrecomp.ph` | la app suelta de antes, retirada |
    | `st-v0.5.8` a `st-v0.6.3` | `SpiritTracks.apk` | `com.strecomp.st` | la app suelta de antes, retirada |

  - **El formato `AndroidEntry` no tiene `releaseTag`, y aquí no hace falta.** Con `asset`, la app salta la release que no trae ese fichero y mira la siguiente ([L] `apkpick.ts`).
    - Probado con las 32 releases de verdad: elige siempre la `suite-v` más nueva, con las preliminares activadas o sin ellas, y ninguna si solo hay de las otras. Sin `asset`, el 14 de diciembre habría elegido la app suelta de Spirit Tracks.
    - El límite: la app mira las 20 últimas releases ([L] `github.ts`). Solo dejaría de ver la última `suite-v` si detrás salieran 20 sin `PhantomTracks.apk`.
  - No hay variante de 32 bits (la pide el issue #328, abierto) ni zip: el APK va suelto.
- APK: paquete `com.phantomtracks.app` · versión 0.2.2 (versionCode 519935) · SDK mínimo 26 (Android 8), objetivo 35 · ABI arm64-v8a · firma SHA-256 `d37a20996aa8eec0a672d9e4b8ef11027322e462574551da2051c862600a7cd7` (esquema v2), **la misma en las 7 releases `suite-v`** y en las dos de prueba ([APK]).
  - La CI saca la clave de un secreto del repositorio, y una release `suite-v` sin ella falla ([S] `.github/workflows/build-suite.yml` L168–184).
  - Es también la firma de la app suelta de Phantom Hourglass. La de Spirit Tracks llevaba otra (`7d5e91f1…`).
  - versionCode son los minutos desde el 1 de enero de 2026 hasta que se compila (L172), así que siempre sube.
  - **Es una compilación de depuración:** la CI publica `app-debug.apk` con otro nombre (L229–235 y L254), y su manifiesto lleva `debuggable=true` ([APK]). Con la depuración USB, sus datos privados se pueden leer con `run-as`. El launcher no lo hace (ver «No alcanzable o fuera de los límites»).
  - Gráficos: el manifiesto solo declara OpenGL ES 2.0, pero el juego usa OpenGL ES 3.2 o, si no lo hay, 3.0 con el dibujo por software ([S] `engine/frontend/src/gl_present.cpp` L194–207).
  - Permisos: `INTERNET` y `REQUEST_INSTALL_PACKAGES` (sus versiones nuevas), `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_DATA_SYNC` y `POST_NOTIFICATIONS` (compilar en segundo plano) y `VIBRATE`. **Ninguno de almacenamiento:** todo pasa por los selectores de Android ([S] `engine/android/src/main/AndroidManifest.xml` L9–23).
  - `allowBackup="true"`, con reglas propias (ver «Partidas»).
  - Contenido: 75 ficheros, 230 MB sin comprimir. Casi todo son los compiladores que usa en el móvil (`libLLVM.so`, 127 MB; `libclang-cpp.so`, 60 MB) y los dos programas (`libph_main.so` y `libst_main.so`, 12 MB cada uno) ([APK]).
- Catálogo público (recomplauncher.com): no está.
- No es un fork: el mismo repositorio publica Windows, Linux y Android.
- **IA:** ninguno de los últimos 200 commits lleva una IA como coautora, pero su `CLAUDE.md` da reglas para «people and AI assistants alike» ([GH]; [S]).
- Fuentes abreviadas:
  - **[S]** el repositorio en `suite-v0.2.2` (commit `dad662e`). Las clases de Java que van sin carpeta están en `engine/android/src/main/java/com/ntrrecomp/engine/`;
  - **[APK]** lectura por rangos de los 31 APK de las releases (manifiesto, contenido y firma), con `scripts/inspect-repo.mjs --android` y un script propio sobre `scripts/apkparse.mjs`;
  - **[GH]** la API de GitHub: releases, issues y commits (2026-12-28);
  - **[PC]** el informe de PC, [phantom-tracks.md](../phantom-tracks.md);
  - **[L]** este launcher, en `src/android/src/lib/`.
  - «L…» son líneas.

## Qué pone el jugador

- **Su ROM (.nds) de uno de los dos juegos, o de los dos**, sin comprimir. La app la reconoce por su SHA-1, se llame como se llame el fichero ([S] `NtrLauncherActivity.java` L883–898).
- **Valen las mismas que en el PC**: las 19 de la app son las 19 de los README, y sus SHA-1 están en [PC], «Qué pone el jugador» ([S] `suite/android/app/src/main/java/com/phantomtracks/app/SuiteApplication.java` L16–51).
  - No valen las japonesas (issue #180) ni la Rev 1 de EE. UU. de Spirit Tracks.
  - La europea de Spirit Tracks está en pruebas: el README dice que no la han probado con una ROM de verdad ([S] `games/st/README.md` L111–113), y en Android le faltan ayudas de la flauta (issue #471).
- **Mejor las de EE. UU.** Solo con ellas van la cámara libre, el menú de aventura, la rueda de objetos, el viaje rápido y navegar sin dibujar la ruta ([S] `docs/CONTROLS.md` L132–135, L225, L256 y L298), y con ellas están hechos y comprobados los logros (ver «Logros»).
- **Idiomas:** las de EE. UU. traen inglés, francés y español; las europeas, además, alemán e italiano ([S] `GameMenu.java` L1038–1042). El menú de la app está en inglés.
- **Nada más:** ni BIOS, ni firmware, ni claves.

## Preparación

Todo ocurre en el móvil: no hace falta un PC.

1. **Elegir el juego** arriba, Phantom Hourglass o Spirit Tracks (con un mando, L1 y R1), y pulsar **«Choose ROM (.nds)…»** ([S] `LauncherLook.java` L561 y L635; `NtrLauncherActivity.java` L207–219). El README lo llama «Choose game ROM (.nds)…» ([S] `suite/README.md` L20–23).
   - Abre el selector de Android (`ACTION_OPEN_DOCUMENT`, cualquier tipo) ([S] `NtrLauncherActivity.java` L443–448).
   - La app se queda con su propia copia de la ROM, en `{internal}/games/<ph|st>/rom/`. El fichero elegido no se toca y deja de hacer falta.
2. **Se compila sola** al acabar la copia ([S] `NtrLauncherActivity.java` L497–500): traduce el código de la ROM a C («Recompiling your ROM…») y lo compila («Compiling the game with clang…») ([S] `OptimizeService.java` L43 y L105–111).
   - Lo hace un servicio en primer plano, con notificación: se puede salir de la app (L18–23).
   - Si clang falla, compila con TinyCC, que tarda segundos pero deja el juego más lento (L112–119).
3. **Cuánto tarda, medido por el proyecto:**

   | Móvil | Phantom Hourglass | Spirit Tracks |
   |---|---|---|
   | Moto G Stylus 2025 | 383 s | 518 s |
   | Pixel 8 | 365 s | 369 s |

   Las de Phantom Hourglass son del total; las de Spirit Tracks, solo de compilar ([S] `games/ph/docs/TESTED.md` L39–42; `games/st/TESTING.md` L39–40). El README dice «about a minute», pero en el móvil son **de 6 a 9 minutos por juego**.
   - Compila hasta 6 ficheros a la vez, uno por cada 1,3 GB de RAM ([S] `GameOptimizer.java` L69–80). Con poca RAM tardará más.
4. **Qué ocupa cada juego:** el compilado, 42 MB (Phantom Hourglass) o 55 MB (Spirit Tracks) ([S] `TESTED.md` L41; `TESTING.md` L81), la copia de la ROM (64 o 128 MB) y una caché para no compilar todo otra vez, sin medir.
   - Mientras compila, además, de 76 a 100 MB de código C, que borra al acabar ([S] `TESTED.md` L36; `TESTING.md` L39; `GameOptimizer.java` L215).
5. **Al actualizar la app**, vuelve a compilar cada juego la primera vez que lo enseña, sin pedir la ROM ([S] `NtrLauncherActivity.java` L304–306). Aprovecha lo que no ha cambiado (`GameOptimizer.java` L113–147).
6. **Desde las apps sueltas:** «Move from standalone app» trae las partidas, los estados y los ajustes. Con la de Phantom Hourglass los copia directamente, también la ROM, porque la firma es la misma; en la de Spirit Tracks hay que hacer antes un `.zip` con «Move to suite», que no lleva la ROM ([S] `suite/README.md` L28–30).

## ¿Lleva datos del juego?

- **No.** `NOTICE.md` lo dice («It contains **no** game code or data»), y la inspección no encontró ficheros del juego: los `assets` son 36 ficheros de texto (5,1 MB), con cabeceras de C y listas de direcciones de funciones ([APK]). El código sale de la ROM del jugador, en su móvil.
- Las imágenes de la app (el reloj de arena, el tren) son dibujos del propio proyecto.

## Ficheros de otras apps (VIEW)

- **Ninguno.** `LauncherActivity` solo tiene `MAIN` y `LAUNCHER`, y `GameActivity` no está exportada ([S] `suite/android/app/src/main/AndroidManifest.xml` L33–52). La ROM y la partida se eligen siempre desde la app.

## Partidas

- **En los datos privados de la app: `{internal}/games/<ph|st>/`** ([S] `GameRegistry.java` L59–75; `suite/README.md` L65):
  - `saves/azee.sav` (512 KB, Phantom Hourglass) y `saves/bkie.sav` (1 MB, Spirit Tracks), con esos nombres también con una ROM europea ([S] `SuiteApplication.java` L77–81 y L138–142);
  - `saves/achievements.txt`: los logros de Phantom Hourglass;
  - `states/`: 12 estados de guardado, el punto donde lo dejaste (`resume.*`) y los tres últimos guardados automáticos.
- **Android no deja que otra app llegue a ellas.** El servicio de partidas de este launcher tampoco las toca: solo va a `Android/data`. No hay copia en GitHub.
- **Exportar e importar, a mano y con el juego elegido arriba:** Settings → Files → «Save file (.sav)» → Manage ([S] `LauncherLook.java` L1266; `NtrLauncherActivity.java` L377–391 y L900–934).
  - «Export…» guarda `PhantomHourglass.sav` o `SpiritTracks.sav` donde elijas. No exporta los estados.
  - «Import…» acepta un `.sav` de melonDS del tamaño exacto. La partida de antes se queda como `.bak-<fecha>`, y aparta el punto donde lo dejaste, que traería otra vez la partida vieja.
- **Se borran al desinstalar la app.** «Uninstall <juego>», dentro de la app, las conserva si no marcas «Also delete saves and save states» ([S] `NtrLauncherActivity.java` L616–639).
- **La copia de seguridad de Android**, si está activada, incluye las partidas y los ajustes y deja fuera la ROM y lo compilado ([S] `suite/android/app/src/main/res/xml/data_extraction_rules.xml`). No está comprobado que las devuelva al reinstalar.
- **Actualizar** las conserva: el APK nuevo se instala encima ([GH] notas de cada versión).

## Partidas compartidas con el PC

- **No, sin `crossSave`:** las del móvil están en `{internal}`.
- **A mano sí pasan**, porque son el mismo fichero en los dos lados (el `.sav` de melonDS):
  - del PC al móvil: `%APPDATA%\PhantomTracks\games\ph\saves\azee.sav` (`azep.sav` con la ROM europea) o `…\st\saves\bkie.sav`, con «Import…»;
  - del móvil al PC: con «Export…» y, con el juego del PC cerrado, encima de ese mismo fichero. Hay que apartar además `states\resume.*`, o «Continue» traería la partida vieja ([S] `games/ph/README.md` L152; `games/st/README.md` L240).
  - No está probado: es lo que dicen el código y los README.

## Mods

- **No tiene en Android.** Los paquetes de texturas del issue #476, abierto y parado, son solo para PC («There is no phone version»).
- Los parches de las ROM (cruceta, mejoras de d0k3) van en la propia ROM: valen los de la lista de SHA-1.

## Logros

- **Phantom Hourglass, 67**, sin conexión ni cuenta: los del conjunto 14323 de RetroAchievements, en `{internal}/games/ph/saves/achievements.txt` ([S] `games/ph/frontend/src/achievements.hpp` L1–3).
  - Se ven en Settings → Gameplay → Achievements y en la pestaña TROPHIES del menú del juego ([S] `LauncherLook.java` L1158–1159; `GameMenu.java` L1858–1866).
  - Leen la memoria del juego en direcciones comprobadas para la ROM de EE. UU. ([S] `achievements.cpp` L20–28). El código no los apaga con la europea, pero el proyecto no dice si van bien con ella.
- **Spirit Tracks:** todavía no («coming soon»).
- El launcher no llega a ese fichero: no puede enseñarlos.

## Ajustes

- **Dos menús, los dos en inglés:** el de la pantalla de inicio (Settings) y el del juego (Select + Start, o el botón ≡). Los avisos que pinta el juego, como los de los logros, salen en español si el juego está en español (`GameMenu.java` L1049).
- **Pantallas:** Touch screen, Top screen, Both, Single (las dos en una sola imagen) o Auto ([S] `GameMenu.java` L1166). También de pie, con las dos como en la DS (`NtrGameActivity.java` L158).
- **Gráficos:** Software u OpenGL, el de serie; 1x, 2x o 4x; 4:3, 16:10, 16:9 o 21:9 (con OpenGL) ([S] `GameMenu.java` L1225, L1253 y L1297). Compute se quitó, por los fallos que daba ([GH] #296).
- **Otros:** el idioma y un guardado automático cada 5 a 30 minutos, apagado de serie (L1038–1058), y los textos en HD (L1470).
- **Dónde:** en las preferencias de la app (`ph_pad`, `st_pad` y `suite_prefs`). El launcher no llega: ni los enseña ni los copia.
- **Busca versiones nuevas**, como mucho una vez cada 6 horas, y las descarga y las pasa al instalador de Android si lo pides. Viene encendido, y se apaga en Settings → Launcher → «Check GitHub for updates» ([S] `UpdateCheck.java` L30–64; `LauncherLook.java` L1251).
  - Convive con el launcher: es la misma firma.
  - Pregunta sin sesión: gasta una consulta del mismo cupo de la conexión que usa el launcher.

## Controles

- **Táctil:** el dedo es el lápiz de la DS. Hay botones en pantalla que se mueven y cambian de tamaño, con cruceta o joystick (fijo o donde pongas el pulgar), y MIC, BLOW y LID para el micrófono, soplar y cerrar la tapa ([S] `games/st/README.md` L116–127 y L145–146).
  - Tumbado, un minimapa de la otra pantalla: se toca para cambiarlas y se arrastra para moverlo.
- **Mando** Bluetooth o USB para casi todo, con los botones reasignables ([S] `docs/CONTROLS.md`): el stick derecho mueve el puntero, L3 cambia de pantalla y R3 sopla. Con las ROM de EE. UU., cruceta arriba abre el menú de aventura y cruceta abajo, la rueda de objetos.
- **Pantalla doble** (AYN Thor, Ayaneo Pocket DS) o una tele: una pantalla de la DS en cada una. El proyecto dice que no lo ha probado ([S] `games/st/README.md` L124–127), pero en el issue #296 lo usan en una AYN Thor Max.

## Requisitos

- **Android 8** o más nuevo (API 26), en un aparato de **64 bits (arm64)**.
- **OpenGL ES 3.2** para dibujar con la GPU. Sin él, el dibujo por software, a la resolución de la DS.
- **Probado por el proyecto** en Moto G Stylus 2025, Pixel 8 y LG V30 ([S] `games/st/TESTING.md` L5–9).
  - En móviles de hace años que se calientan puede bajar de 60 fps en el tren de Spirit Tracks: un Galaxy S10+ hace de 56 a 58 de media ([GH] notas de la 0.2.0 y la 0.2.1).
- **Espacio:** alrededor de 1 GB para los dos juegos, calculado y sin medir: unos 300 MB la app instalada (el APK y las bibliotecas que Android saca de él), de 100 a 200 MB cada juego, su caché y lo que usa mientras compila.
- **Internet:** solo para buscar versiones nuevas.
- **Issues de Android** (a 2026-12-28; [GH]):
  - #471, abierto: con la Spirit Tracks europea no van soplar solo la flauta (Auto Blow), los dúos (Auto Duet) ni tocar sola una canción (Flute Auto Play). El autor dice que necesita una ROM europea para portarlo;
  - #282, abierto, pero **arreglado en la 0.2.1**: los menús y dibujos en 2D salían estirados en la Retroid Pocket 5 (Adreno 650). Un jugador con esa consola lo confirmó con la versión de prueba;
  - #328, abierto: pide una versión de 32 bits;
  - #296, abierto: pide estirar la imagen y que vuelva Compute.
- **Antivirus:** el APK no está en VirusTotal (buscado por su SHA-256 el 2026-12-28, sin subir nada). El aviso de `catalog/antivirus.md` es del programa de Windows.

## Enlaces

- Repositorio: https://github.com/dguillot-gh/phantom-tracks
- Controles: https://github.com/dguillot-gh/phantom-tracks/blob/main/docs/CONTROLS.md
- Qué ROM valen: https://github.com/dguillot-gh/phantom-tracks/blob/main/games/ph/README.md#what-you-need y https://github.com/dguillot-gh/phantom-tracks/blob/main/games/st/README.md#which-versions-work
- Discord: https://discord.gg/DAjg98HDd
- Issues: https://github.com/dguillot-gh/phantom-tracks/issues

## Qué hace ya el launcher y qué falta

Con la entrada, en cualquier versión de la app (va en `games`, no en `fromApp`):

- **Instalar y actualizar** `PhantomTracks.apk`, comprobando el SHA-256 de GitHub, el paquete, la firma, Android 8 y arm64. Las releases de prueba y las apps sueltas no salen.
- **Abrir** la app por su pantalla de inicio, y **desinstalar**.
- **Enseñar** los requisitos, los pasos, dónde están las partidas y los enlaces. «Tu partida» dice que no se puede copiar ni compartir, y las notas, cómo exportarla.

Pendiente y alcanzable:

1. **Avisar al desinstalar** (prioridad alta, para todo el catálogo): si las partidas están en `{internal}`, desinstalar las borra. Hoy lo dicen «Tu partida», los pasos y las notas de la ficha, pero no el botón «Desinstalar» ([L] `actions.ts`, `uninstall`).
2. **Partidas a la nube con la exportación de la propia app** (prioridad media), como se propone en [precursor.md](precursor.md): que el jugador exporte el `.sav` a una carpeta fija del almacenamiento compartido y el launcher lo suba. Serviría también para pasarlas al PC, porque es el mismo fichero. No es automático: exportar e importar los pulsa el jugador.
3. **Abrir un juego concreto, o seguir donde lo dejaste** (prioridad baja): `LauncherActivity` acepta `game` (`ph` o `st`), `continue` y `start`, y el proyecto lo documenta ([S] `suite/README.md` L48; `NtrLauncherActivity.java` L144–173). Motivo: el launcher abre las apps sin datos extra, y `AndroidEntry` no tiene dónde ponerlos.
4. **Probarlo en un móvil** (prioridad media): instalarlo, compilar un juego, y pasar una partida del PC al móvil y al revés. No se ha instalado en ninguno.

No alcanzable o fuera de los límites:

- **Leer sus partidas con `run-as`.** El APK es depurable, así que el servicio de partidas del launcher, que corre con los permisos de la depuración, podría intentarlo. No se hace: `CLAUDE.md` dice que nunca se tocan los datos privados de otra app. Además, dejaría de valer el día que el proyecto publique una versión que no sea de depuración.
- **Pasarle la ROM:** no acepta ficheros de otras apps, y es la copia del jugador.
- **Ajustes y logros:** están en sus datos privados.
- **Mods:** no hay.

## Fuentes

- Releases: https://github.com/dguillot-gh/phantom-tracks/releases (32; 31 con APK). Manifiesto y firma de los 31: lectura por rangos.
- Código (https://github.com/dguillot-gh/phantom-tracks/tree/suite-v0.2.2):
  - la app: `suite/android/app/src/main/` (`AndroidManifest.xml`, `SuiteApplication.java`, `res/xml/`) y `engine/android/src/main/` (`AndroidManifest.xml`, `NtrLauncherActivity.java`, `NtrGameActivity.java`, `LauncherLook.java`, `GameMenu.java`, `GameRegistry.java`, `GameOptimizer.java`, `OptimizeService.java`, `UpdateCheck.java`);
  - común: `engine/frontend/src/gl_present.cpp`, `games/ph/frontend/src/achievements.cpp`;
  - documentación: `suite/README.md`, `games/ph/README.md`, `games/st/README.md`, `docs/CONTROLS.md`, `games/ph/docs/TESTED.md`, `games/st/TESTING.md`, `NOTICE.md`;
  - compilación y firma: `.github/workflows/build-suite.yml`.
- Issues: https://github.com/dguillot-gh/phantom-tracks/issues (#180, #282, #296, #328, #471 y #476), consultados el 2026-12-28.
- Launcher: `src/shared/android.ts`, `src/android/src/lib/apkpick.ts`, `github.ts`, `actions.ts` y `savegroups.ts`.
