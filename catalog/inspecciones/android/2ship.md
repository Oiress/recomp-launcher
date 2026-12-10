# Zelda: Majora's Mask · 2 Ship 2 Harkinian (Android)

- Repositorio: linkzenic/2ship2harkinian-Ports (antes `2ship2harkinian-Android`, que redirige aquí; port de 2ship2harkinian/2ship2harkinian, antes HarbourMasters/2ship2harkinian) · Licencia: CC0-1.0, como el oficial · Inspeccionado: 2026-12-06
- Última release: v5.0.1.ports.5 (2026-11-26) · Fichero: `2Ship-Android-v5.0.1.ports.5.apk` (36,9 MB, sha256 `4b5943cf400147a46b1f14f5c246c570bc58ac0644de906f0895ccd6a2abce5c`) · `asset`: `^2Ship-Android-.*\.apk$`
  - La release trae también dos `.ipa` sin firmar (iOS y tvOS), que la expresión deja fuera.
  - El nombre `2Ship-Android-<versión>.apk` se usa desde v4.0.2-android.3.6 (2026-07-29). Antes era `app-release.apk`; como no se va a instalar nada tan viejo, la expresión no lo cubre ([APK]).
- APK: paquete `com.twoshipfork.mm` · versión 5.0.1.ports.5 (versionCode 5001050) · SDK mínimo 24 (Android 7), objetivo 33 · ABIs solo arm64-v8a · OpenGL ES 3.0 · firma SHA-256 `f608b8ed8a09fd6c8890dee105f3268ad5577638ec3aa2544ff4618f399efd3e` ([APK]; [F] `Android/app/build.gradle` L25–31 y L42–43; `ports-release.properties`).
  - **Firma estable desde v1.3.0** (2026-05-26): las 19 releases desde entonces llevan la misma clave, que es la de SoH de linkzenic ([APK]; ver `soh.md`).
  - **Antes no:** v1.2.1, v1.2.2, v1.2.3 y v1.2.4 (2026-05-23 y 24) llevan cada una una clave distinta (`ac64fb11…`, `29abef76…`, `38de1845…`, `75a35ca3…`). Quien tenga una de esas tendrá que desinstalar una vez; las partidas no se pierden porque están en `2S2H` ([APK]).
  - El versionCode sale de `ports-release.properties` (`ANDROID_VERSION_CODE=5001050`) y sube siempre ([F]).
  - Si en la compilación no hay clave, firma con la de depuración ([F] `build.gradle` L53–66). Hasta ahora todas las releases van con la buena.
  - Permisos: `VIBRATE`, `MANAGE_EXTERNAL_STORAGE` y `READ/WRITE_EXTERNAL_STORAGE`. No pide `INTERNET` ([F] `Android/app/src/main/AndroidManifest.xml` L54–56; [APK]).
  - **No acepta ficheros de otras apps:** el filtro `VIEW` está comentado ([F] `AndroidManifest.xml` L101–108).
- Catálogo público (recomplauncher.com): ficha `2ship2harkinian-ports` «The Legend of Zelda: Majora's Mask» (n64), solo Android, versión 5.0.1.ports.5, 29.038 descargas. Coinciden paquete, firma, SDK mínimo y ABIs. Sin `tags` y sin campo `ai` ([CAT]).
  - **Su icono está mal:** apunta a `/media/pc-zelda64recomp-icon-9515132a.png`, el de Zelda 64: Recompiled. Propongo usar el del oficial, `/media/pc-2ship2harkinian-icon-74627781.png` (ficha `2ship2harkinian`), y las demás imágenes de la ficha del port.
- **Comparación con Waterdish/2ship2harkinian-Android** (el port original, del que sale este):

  | | linkzenic/2ship2harkinian-Ports | Waterdish/2ship2harkinian-Android |
  |---|---|---|
  | Versión de 2Ship | 5.0.1 (la última oficial, 2026-08-25) | 1.1.2 |
  | Última release | 2026-11-26 (25 releases desde 2026-05) | 2025-06-14 (parado desde entonces) |
  | Paquete | `com.twoshipfork.mm` | `com.dishii.mm` |
  | Firma | `f608b8ed…`, estable desde v1.3.0 | `92e4da94…`, estable |
  | ABIs | arm64-v8a | arm64-v8a, armeabi-v7a, x86, x86_64 |
  | Issues abiertos | 2 | 33 |
  | Estrellas | 112 | 379 |

  Se elige **linkzenic**: lleva la última versión de 2Ship (Waterdish se quedó cuatro versiones grandes atrás), publica a menudo y tiene los controles táctiles y el HUD trabajados para móvil ([README] L58–64; [R]). Lo único que tiene Waterdish y este no es la versión de 32 bits, pero es de hace año y medio.
  - Paquetes distintos, así que se pueden tener a la vez, pero **las dos usan `/storage/emulated/0/2S2H`** ([W] README L21; [MA] L307). Las partidas pasan de una a otra; el `mm.o2r` de una versión no le vale a la otra y el juego lo borra y vuelve a pedir la ROM ([F] `mm/2s2h/BenPort.cpp` L378 y L431–441).
  - El oficial no publica APK: sus releases solo traen Windows, macOS y Linux ([O]).
- **Datos del juego dentro del APK: no.**
  - `2ship.o2r` (2,1 MB) lleva los recursos propios de 2Ship: iconos, título, objetos de la Trifuerza, textos de accesibilidad, shaders y las imágenes del HUD de mando (`controller-hud/`) ([APK]).
  - `assets/` (1.334 ficheros, 9,4 MB) son las descripciones XML con las que ZAPD convierte la ROM, y las fuentes ([APK]).
  - La compilación se niega a meter `mm.o2r` en el APK: «must not be bundled. It is generated on-device from the user's own game file» ([F] `build.gradle` L113–125).
  - **Duda menor:** el HUD de mando lleva arte de fans: el atlas HD de Project Restoration (con una pieza de ReMasked) y los botones estilo Wind Waker HD de Hyrule Hysteria, «included with permission» ([F] `docs/controller-hud.md` L23–31; `mm/assets/custom/controller-hud/CREDITS.txt`). No sale de la ROM ni del APK de otro juego. El atlas de objetos de Majora's Mask 3D es opcional y lo tiene que exportar el propio jugador (L33–37).
- **Uso de IA:** ninguno de los 100 últimos commits del fork lleva marcas de IA; los «Co-authored-by» son de personas ([F]). El catálogo público no pone `ai` ni en esta ficha ni en la del oficial.
- Fuentes abreviadas:
  - **[F]** linkzenic/2ship2harkinian-Ports en la etiqueta `v5.0.1.ports.5` (`f4c9201`, 2026-11-26). **[MA]** su `Android/app/src/main/java/com/twoshipfork/mm/MainActivity.java`.
  - **[README]** el README del fork. **[R]** notas de las releases. **[I]** issues abiertos del fork.
  - **[APK]** lectura por rangos de los APK de las 23 releases que lo traen, y de `2ship.o2r`.
  - **[O]** 2ship2harkinian/2ship2harkinian (oficial). **[W]** Waterdish/2ship2harkinian-Android.
  - **[CAT]** catálogo público de recomplauncher.com (`pc-catalog-web.json`). «L…» son líneas.

## Qué pone el jugador

- **ROM de N64 de Majora's Mask de EE. UU.** Solo dos ([F] `docs/supportedHashes.json`; `mm/2s2h/Extractor/Extract.cpp` L65–75):
  - NTSC-U 1.0: SHA-1 `d6133ace5afaa0882cf214cf88daba39e266c078`;
  - NTSC-U de GameCube: SHA-1 `9743aa026e9269b339eb0e3044cd5830a440c1fd`.
  - Las europeas y japonesas no valen.
- **Formatos.** `.z64`, `.n64` y `.v64`: al leerla la pasa al orden normal ([F] `Extract.cpp` L424). Un `.zip`, `.rar` o `.7z` no vale (L372–389), y el tamaño tiene que ser 32, 54 o 64 MiB (L391–396).

## Preparación

Orden del primer arranque ([README] L43–48):

1. **Permiso.** En Android 11 o más nuevo abre «Acceso a todos los archivos» para la app; en Android 7 a 10, el permiso normal ([MA] L640–642). Si se deniega: «The app needs file access to create and update the 2S2H folder» ([MA] L916).
2. **Carpeta de datos.** «Choose where 2S2H stores saves, mods, settings, and support files.» ([MA] L396). Por defecto `/storage/emulated/0/2S2H` ([MA] L61 y L307); si hay tarjeta SD, también `<raíz de la SD>/2S2H` ([MA] L340–352). Se cambia luego en Settings → General ([README] L54).
3. **«Preparing Data Folder».** Copia `2ship.o2r`, las descripciones XML y las fuentes. Avisa de que en una SD puede tardar unos minutos ([MA] L677–678).
4. **La ROM.** «No O2R files found. Generate one now?» ([F] `BenPort.cpp` L659–660). Con «Yes»:
   - si ya hay una ROM en la carpeta `2S2H`, ofrece usarla («ROMs found in application directory», L689–691);
   - si no, abre el selector del sistema (`ACTION_OPEN_DOCUMENT`, cualquier tipo) ([MA] L926–927);
   - copia lo elegido a `2S2H/MM.z64` ([MA] L857–877) y ZAPD genera `mm.o2r` en la carpeta (`BenPort.cpp` L714).
   - Ni el README ni el código dicen cuánto tarda. Después, «Subsequent launches should start directly into the game» ([README] L48).
5. **Después de actualizar.** Si `mm.o2r` es de una versión incompatible, lo borra, avisa con «Outdated ROM Archive» y vuelve a pedir la ROM ([F] `BenPort.cpp` L378 y L431–441).
- Si se cierra nada más abrir, el README aconseja borrar `mm.o2r` y volver a generarlo ([README] L66–68).

## Partidas

- **Carpeta:** `{storage}/2S2H/saves/` (o `<SD>/2S2H/saves/`) ([F] `mm/2s2h/SaveManager/SaveManager.cpp` L43).
  - `file1.json`, `file2.json` y `file3.json` (L225–236);
  - `file1backup.json` y siguientes: la copia de respaldo que el juego original ya hacía de cada ranura (L259 y L437–440);
  - `global.json` (L269);
  - si una partida no se puede leer, la renombra a `<nombre>_invalid_<fecha unix>.json` y sigue (L210–215).
- **Otras apps llegan:** está en el almacenamiento compartido; con SAF se puede pedir la carpeta `2S2H`. Al desinstalar, se queda.
- **Versiones viejas:** guardaban en `Android/data/com.twoshipfork.mm/files/saves`; la actual las mueve a `2S2H` al arrancar ([MA] L797–832).
- Mismo formato que 2Ship de PC: la `SaveManager.cpp` del fork solo se aparta de la oficial 5.0.1 en lo de iOS (iCloud) y en cómo calcula la ruta ([F] frente a [O]).

## Partidas compartidas con el PC

- **Con la nube del juego de PC `2ship`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-2ship` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [2ship.md](../2ship.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/2S2H/saves` (carpeta) con `{install}/saves` del PC.
- **Versiones:** antes de restaurar, el launcher avisa si la copia es de otra versión (compara los tres primeros números).
- **Lo que lee el jugador** (`note`): «Las partidas pasan del PC al móvil y al revés, también las del randomizer, si los dos tienen la misma versión. La 5.1.0 cambiará el formato: una versión anterior no abrirá sus partidas. Los ajustes no se comparten. Cambia de partida con el juego cerrado.»

## Mods

- **Packs `.o2r` y `.otr` en `2S2H/mods/`**, que el juego crea si no existe ([F] `BenPort.cpp` L352–355; [README] L56).
- **Música propia:** secuencias y audio en streaming empaquetados como mods, y el editor de audio dentro del juego ([F] `docs/CUSTOM_SEQUENCED_MUSIC.md` y `docs/CUSTOM_STREAMED_MUSIC.md`).
- **Presets** de ajustes en `2S2H/presets/` ([README] L56; [F] `mm/2s2h/PresetManager/PresetManager.cpp`).
- **HUD de mando:** el atlas opcional de Majora's Mask 3D va en `2S2H/controller-hud/restoration-instruments.png` ([F] `docs/controller-hud.md` L33–37).
- No hay gestor de mods en la app: se copian a mano.
- Comunidad: la de 2Ship, en su Discord. No se ha comprobado una web de mods propia, así que no se enlaza ninguna.

## Logros

- No tiene ([F]: no hay ningún sistema de logros en el código).

## Ajustes

- **Fichero:** `2S2H/2ship2harkinian.json` ([F] `BenPort.cpp` L218).
- **Menú:** con Atrás, Select o «−» del mando, o con el gesto o botón Atrás de Android ([README] L50).
  - Settings → General: carpeta de datos y tamaño del menú (Menu Scale) ([README] L54 y L78–80).
  - Settings → Touch Controls: esquemas y «Disable Touch Controls» (L74–76).
  - Settings → Controls: el mando (L70–72).
  - Settings → Controller HUD: Original, Project Restoration o Wind Waker HD, con o sin las asignaciones de botones de cada uno ([F] `docs/controller-hud.md` L3–21).
- Desde v5.0.1-android.3 ajusta solo el tamaño de la caché de texturas según la RAM del móvil ([R]).
- **Gráficos:** solo OpenGL ES 3.0 (`-DUSE_OPENGLES=ON`) ([F] `build.gradle` L42).

## Controles

- Cuatro esquemas táctiles: Classic, Modern, GameCube y N64. Se puede tocar el menú con los controles a la vista ([R] v5.0.1-android.4).
- Cámara libre con el dedo ([I] #18) y giroscopio ([F] `docs/controller-hud.md` L8).
- Mando físico por SDL.

## Requisitos

- Android 7 o más nuevo, 64 bits (arm64-v8a), OpenGL ES 3.0. Probado en Android 13 ([README] L39–41; [APK]).
- Espacio: 37 MB del APK, unos 10 MB de ficheros de apoyo en `2S2H`, la copia de la ROM y `mm.o2r`.

## Problemas conocidos

- Del README ([README] L82–86):
  - la orientación no se puede bloquear del todo, por SDL;
  - recortes de geometría con la cámara pegada a una pared.
- Issues abiertos ([I], 2026-12-06):
  - **#17 Los botones táctiles no responden**, sin detalles ni respuesta;
  - **#18 La cámara libre táctil se siente lenta**, como un joystick invisible, aunque se suba la sensibilidad.

## Enlaces

- Repositorio: https://github.com/linkzenic/2ship2harkinian-Ports
- Releases: https://github.com/linkzenic/2ship2harkinian-Ports/releases
- Proyecto original: https://github.com/2ship2harkinian/2ship2harkinian
- Discord de 2Ship: https://discord.com/invite/sxrPyuh697 ([O] README L8)
- HUD de mando y créditos: https://github.com/linkzenic/2ship2harkinian-Ports/blob/main/docs/controller-hud.md

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión de la app:

- **Instalar y actualizar** el APK de la última release comprobando el paquete `com.twoshipfork.mm` y la firma `f608b8ed…`.
  - Si el instalado lleva otra firma (alguna de v1.2.x), explicar que hay que desinstalar una vez y que las partidas siguen en `2S2H`.
- **Abrir y desinstalar.** Al desinstalar, avisar de que la carpeta `2S2H` se queda.
- **Enseñar** los requisitos (64 bits, OpenGL ES 3.0), los pasos (permiso, carpeta, ROM de EE. UU.), dónde están las partidas y los enlaces.
- **Avisar** de que solo vale la ROM de EE. UU. (N64 o GameCube) y de que tras algunas actualizaciones el juego vuelve a pedirla.

Alcanzable después:

- **Copia de las partidas con SAF** (prioridad alta). Pedir una vez la carpeta `2S2H` y copiar `saves/*.json` al repositorio privado. Es el mismo formato que en PC.
- **Detectar a Waterdish** (prioridad media). Si está instalada `com.dishii.mm`, avisar de que comparte `2S2H` y ofrecer desinstalarla.
- **Estado de preparación** (prioridad media). Con la carpeta concedida, mirar si existe `mm.o2r`.
- **Mods y presets con SAF** (prioridad media). Copiar a `2S2H/mods/` o `2S2H/presets/` lo que elija el jugador, siempre como acción suya.
- **Dejar la ROM en la carpeta** (prioridad baja). Copiar la ROM que elija el jugador a `2S2H/`: el juego pregunta «ROMs found in application directory». Aporta poco.

No alcanzable:

- **Pasarle la ROM o un mod a la app:** no acepta `VIEW` ni `SEND`.
- **Logros:** el juego no tiene.
- **Versión de 32 bits:** no se publica. La única es la de Waterdish (2Ship 1.1.2, de 2025).

## Fuentes

- Fork: https://github.com/linkzenic/2ship2harkinian-Ports/tree/v5.0.1.ports.5
  - `Android/app/build.gradle`, `Android/app/src/main/AndroidManifest.xml` y `Android/app/src/main/java/com/twoshipfork/mm/MainActivity.java`;
  - `ports-release.properties`;
  - `mm/2s2h/BenPort.cpp`, `mm/2s2h/Extractor/Extract.cpp`, `mm/2s2h/SaveManager/SaveManager.cpp` y `mm/2s2h/PresetManager/PresetManager.cpp`;
  - `docs/supportedHashes.json`, `docs/controller-hud.md`, `docs/CUSTOM_SEQUENCED_MUSIC.md`, `docs/CUSTOM_STREAMED_MUSIC.md` y `mm/assets/custom/controller-hud/CREDITS.txt`.
- README del fork y notas de las releases v1.2.1 a v5.0.1.ports.5. APK leídos por rangos: los de las 23 releases que lo traen.
- Issues abiertos: #17 y #18.
- Oficial: https://github.com/2ship2harkinian/2ship2harkinian (releases, README y `SaveManager.cpp` de 5.0.1).
- Waterdish: https://github.com/Waterdish/2ship2harkinian-Android (README, releases y APK de v1.0.0 a v1.1.2P1).
- Catálogo público: fichas `2ship2harkinian-ports` y `2ship2harkinian` de recomplauncher.com (imágenes comprobadas, responden).
