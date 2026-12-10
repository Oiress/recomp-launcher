# Zelda: Ocarina of Time · Ship of Harkinian (Android)

- Repositorio: linkzenic/Shipwright-Ports (antes `Shipwright-Android`; port de HarbourMasters/Shipwright) · Licencia: el fork no declara ninguna. El oficial solo tiene `ASSETS-LICENSE.md` (CC BY-NC 4.0 para los recursos propios de SoH, con permiso extra dentro de los «Ship projects»); el código no lleva licencia ([O]) · Inspeccionado: 2026-12-06
- Última release: v9.3.1-ports.2 (2026-10-30) · Fichero: `soh_release_v9.3.1-android.4.apk` (56,1 MB, sha256 `99f215007984b06adf0758256d044599f2079825af5e142b1c967215bd6bd267`) · `asset`: `^soh[-_](release[-_])?v?[0-9].*\.apk$`
  - La release trae también dos `.ipa` sin firmar (iOS y tvOS), que la expresión deja fuera.
  - La expresión cubre los dos nombres que ha usado (`soh-v9.2.3-android.14.apk` y `soh_release_v9.3.1-android.4.apk`). Deja fuera las variantes que ya no se publican (`sohcs-…` cel shading, `sohnei-…`, `sohfusion-…`), que son otras apps con otro paquete ([README] L5).
  - La etiqueta no coincide con la versión del APK (`v9.3.1-ports.2` lleva `9.3.1-android.4`). Para saber si hay versión nueva vale la etiqueta o el versionCode, que sube siempre (13 → 21 desde julio) ([APK]).
- APK: paquete `com.linkzenic.soh` · versión 9.3.1-android.4 (versionCode 21) · SDK mínimo 24 (Android 7), objetivo 33 · ABIs solo arm64-v8a · OpenGL ES 3.0 · firma SHA-256 `f608b8ed8a09fd6c8890dee105f3268ad5577638ec3aa2544ff4618f399efd3e` ([APK]; [F] `Android/app/build.gradle` L3, L21–26, L44–45).
  - **Firma estable:** la misma en las 17 releases, de v9.2.3-android.6 (2026-07-15) a v9.3.1-ports.2 ([APK]). Es una clave propia del autor (no de depuración), válida hasta 2053, y es la misma con la que firma 2 Ship ([APK]; ver `2ship.md`).
  - El propio README pide instalar encima, sin desinstalar ([README] L27), y las notas de la release lo repiten: «Saves, settings, and graphic packs are retained» ([R] v9.3.1-ports.2).
  - Permisos: `VIBRATE`, `INTERNET` («Required for Anchor network features»), `MANAGE_EXTERNAL_STORAGE` y `READ/WRITE_EXTERNAL_STORAGE` hasta API 32; `requestLegacyExternalStorage` ([F] `Android/app/src/main/AndroidManifest.xml` L53–61 y L76–80). Se compila con `-DBUILD_REMOTE_CONTROL=1` (funciones en red de SoH) ([F] `build.gradle` L44).
  - **No acepta ficheros de otras apps:** el filtro `VIEW` está comentado ([F] `AndroidManifest.xml` L106–113).
- Catálogo público (recomplauncher.com): ficha `shipwright-ports` «The Legend of Zelda: Ocarina of Time» (n64), solo Android, versión 9.3.1-ports.2, 35.432 descargas. Coinciden paquete, firma, SDK mínimo y ABIs. Sin `tags` y sin campo `ai` ([CAT]). La ficha del oficial (`shipwright`, solo escritorio) sí lleva `ai: {uses: [code]}`. Hay otra ficha Android, `shipwright-android`, que es la de Waterdish.
- **Comparación con Waterdish/Shipwright-Android** (el port original, del que sale este):

  | | linkzenic/Shipwright-Ports | Waterdish/Shipwright-Android |
  |---|---|---|
  | Versión de SoH | 9.3.1 (la última oficial, 2026-10-18) | 9.0.2 |
  | Última release | 2026-10-30 (17 releases desde 2026-07) | 2025-07-11 (parado desde entonces) |
  | Paquete | `com.linkzenic.soh` | `com.dishii.soh` |
  | Firma | `f608b8ed…`, estable | `92e4da94…`, estable |
  | ABIs | arm64-v8a | arm64-v8a (la P1 traía también 32 bits y x86) |
  | Issues abiertos | 11 | 91 |
  | Estrellas | 145 | 685 |

  Se elige **linkzenic**: va al día con el oficial, publica a menudo, contesta los issues y tiene controles táctiles mucho más trabajados ([README] L17–33). Waterdish lleva 17 meses sin publicar y su SoH es de hace cuatro versiones.
  - Las dos apps tienen paquete distinto, así que se pueden tener a la vez, **pero usan la misma carpeta** `/storage/emulated/0/SOH` ([W] README L23 y L31). Las partidas pasan de una a otra, pero el `oot.o2r` de una versión no le vale a la otra: SoH 9.3.1 lo borra y vuelve a pedir la ROM ([F] `soh/soh/OTRGlobals.cpp` L460–463 y L526–535). Conviene quitar la de Waterdish.
  - El oficial no publica APK: sus releases solo traen Windows, macOS y AppImage ([O]).
- **Datos del juego dentro del APK: no.** Lleva `soh.o2r` (4,2 MB), con los recursos propios de SoH (botones, fuentes, objetos de la Trifuerza del Randomizer, el título de SoH, presets en JSON) y `assets/` (las recetas YAML con las que Torch convierte la ROM) ([APK]). El `oot.o2r` sale de la ROM del jugador en el móvil. La carpeta `roms/` del repositorio solo tiene un `README.md` y un `.gitignore`.
- **Uso de IA:** los commits propios del port (linkzenic) no llevan marcas de IA. Entre los 100 últimos de la rama de trabajo hay 2 con «Co-authored-by: Claude», y son de SoH oficial (PR #7260 y #7263) ([F]). El catálogo público marca el oficial con `ai: code`.
- Fuentes abreviadas:
  - **[F]** linkzenic/Shipwright-Ports en la etiqueta `v9.3.1-ports.2` (`b422527`, 2026-10-29). **[MA]** su `Android/app/src/main/java/com/dishii/soh/MainActivity.java`.
  - **[README]** el README de la rama por defecto (2026-12-06). **[R]** notas de las releases. **[I]** issues abiertos del fork.
  - **[APK]** lectura por rangos de los APK de las 17 releases (manifiesto, firma, lista de ficheros) y de `soh.o2r`.
  - **[O]** HarbourMasters/Shipwright (oficial). **[W]** Waterdish/Shipwright-Android.
  - **[CAT]** catálogo público de recomplauncher.com (`pc-catalog-web.json`). «L…» son líneas.

## Qué pone el jugador

- **ROM de N64 de Ocarina of Time.** Valen casi todas ([F] `docs/supportedHashes.json`, con su SHA-1):
  - NTSC 1.0, 1.1 y 1.2 de EE. UU. y de Japón;
  - PAL 1.0 y 1.1;
  - las de GameCube (EE. UU., Japón, PAL y la Collector's Edition japonesa) y las Master Quest (EE. UU., Japón, PAL);
  - las de depuración (PAL GC y MQ).
  - El README remite a la web https://ship.equipment/ para comprobar la ROM ([README] L15).
- **Formatos.** `.z64`, `.n64` y `.v64`: al leerla la pasa al orden normal ([F] `soh/soh/Extractor/Extract.cpp` L424–435). Comprueba el CRC contra la lista de buenas (L446–463). Un `.zip`, `.rar` o `.7z` no vale: lo detecta por la cabecera y lo rechaza (L466–486).
- **Master Quest es aparte.** Con una ROM normal se genera `oot.o2r`; con una Master Quest, `oot-mq.o2r`. Tras la primera pregunta «ROM Extracted. Extract another?» y pide la otra ([F] `OTRGlobals.cpp` L800–830).

## Preparación

Orden del primer arranque:

1. **Permiso.** En Android 11 o más nuevo abre el ajuste del sistema «Acceso a todos los archivos» para la app; en Android 7 a 10 pide el permiso normal de almacenamiento ([MA] L486–512). Si se deniega: «The app needs file access to create and update the SOH folder» y no sigue ([MA] L864–865).
2. **Carpeta de datos.** Por defecto `/storage/emulated/0/SOH` ([MA] L67–68 y L227). Si hay tarjeta SD, ofrece también `<raíz de la SD>/SOH` ([MA] L258–270). Se puede cambiar después en Settings → General → «Change Data Folder»: copia lo que haga falta (sin sobrescribir), deja la vieja en su sitio y pide reiniciar ([MA] L294–300 y L369–370; [README] L31).
   - El motor usa esa carpeta para todo gracias a un parche de libultraship (`sAndroidDataRootPath`) ([F] `CMake/patches/libultraship-android.patch` L168–192).
3. **«Preparing Data Folder».** Copia los ficheros de apoyo del APK a la carpeta: `soh.o2r`, las recetas de Torch (`assets/`, unos 70 MB) y las fuentes. Avisa de que en una SD puede tardar unos minutos ([MA] L575–581). Lo repite cuando cambia la versión de esos ficheros (marca `.android_support_files_version` = `soh-9.3.1-torch-support-2`, [MA] L79–81).
4. **La ROM.** El juego pregunta «No O2R files found. Generate one now?» ([F] `OTRGlobals.cpp` L709–724):
   - si ya hay una ROM en la carpeta `SOH`, ofrece usarla («ROMs found in application directory», L743–749);
   - si no, abre el selector del sistema (`ACTION_OPEN_DOCUMENT`, cualquier tipo) ([MA] L837–841);
   - copia lo elegido a `SOH/OOT.z64` y se lo pasa a Torch ([MA] L749–790).
5. **Conversión.** Torch genera `oot.o2r` (o `oot-mq.o2r`) en una carpeta temporal y lo copia a `SOH` ([F] `Extract.cpp` L755–777). Ni el README ni el código dicen cuánto tarda.
   - La copia `SOH/OOT.z64` se queda ahí; el juego ya no la necesita una vez hecho el `.o2r`.
6. **Después de actualizar.** Si el `oot.o2r` se hizo con una versión incompatible, lo borra, avisa con «Outdated ROM Archives» y vuelve a pedir la ROM ([F] `OTRGlobals.cpp` L526–535).

## Partidas

- **Carpeta:** `{storage}/SOH/Save/` (o `<SD>/SOH/Save/` si se eligió la tarjeta).
  - `file1.sav`, `file2.sav` y `file3.sav`, en JSON ([F] `soh/soh/SaveManager.cpp` L134–136);
  - `global.sav` (ajustes globales de partida) (L568–571);
  - copias `fileN-<fecha unix>.bak` cuando una partida no se puede leer (L684–686).
- **Otras apps llegan:** está en el almacenamiento compartido. Con SAF se puede pedir acceso a la carpeta `SOH` (no es raíz ni `Android/data`). Al desinstalar, la carpeta se queda.
- **Versiones viejas:** las primeras versiones de este fork guardaban en `Android/data/com.linkzenic.soh/files/Save`. Al arrancar, la actual mueve esas partidas a la carpeta `SOH` ([MA] L695–714).
- Es el mismo formato que SoH de PC: la `SaveManager.cpp` del fork solo se aparta de la oficial 9.3.1 en tres bloques para iOS (iCloud) ([F] frente a [O]). Las partidas sirven en los dos.

## Partidas compartidas con el PC

- **Con la nube del juego de PC `soh`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-soh` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [soh.md](../soh.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/SOH/Save` (carpeta, sin `*.temp`) con `{install}/Save` del PC.
- **Versiones:** antes de restaurar, el launcher avisa si la copia es de otra versión (compara los tres primeros números).
- **Lo que lee el jugador** (`note`): «Las partidas normales, de Master Quest y de speedrun pasan del PC al móvil y al revés. Las del randomizer, solo con la misma versión de Ship of Harkinian en los dos. Los ajustes no se comparten: cada equipo tiene los suyos. Cambia de partida con el juego cerrado.»

## Mods

- **Packs `.otr` y `.o2r` en `SOH/mods/`.** El juego la crea si no existe ([F] `OTRGlobals.cpp` L410–428; [README] L75).
- Los recursos alternativos (los de los mods) se encienden y apagan en el menú; la opción se guarda como `AltAssets` (L982–983).
- No hay gestor dentro de la app Android: se copian a mano con un explorador de archivos.
- Comunidad: la de SoH, en el Discord de HarbourMasters. Las herramientas para hacer packs son retro y fast64 ([O] README). No se ha comprobado ninguna web de mods concreta, así que no se enlaza.

## Logros

- No tiene ([F]: no hay ningún sistema de logros en el código).

## Ajustes

- **Fichero:** `SOH/shipofharkinian.json` ([F] `OTRGlobals.cpp` L296). Es el mismo formato que en PC.
- **Menú:** con el gesto o botón Atrás de Android, o con el botón de menú del mando ([README] L33).
  - Settings → General: carpeta de datos activa y cambiarla.
  - Settings → Controls: el mando. Settings → Touch Controls: los controles táctiles.
  - Las mejoras (Enhancements), el Randomizer y los presets son los de SoH; los presets vienen en `soh.o2r` ([APK]).
- **Gráficos:** solo OpenGL ES 3.0 (`-DUSE_OPENGLES=ON`) ([F] `build.gradle` L44).
- **Red:** permiso `INTERNET` para Anchor (el juego en red de SoH) ([F] `AndroidManifest.xml` L56–57).

## Controles

- Cuatro esquemas táctiles: Classic, N64, GameCube y Modern. Tiene un editor para mover, redimensionar y ocultar cada control, salto manual, botones de objeto extra y stick flotante ([README] L19–22).
- Mando físico por SDL, configurable en Settings → Controls.
- Las notas de v9.3.1-ports.2 arreglan la ocarina y el stick derecho en los esquemas nuevos ([R]).

## Requisitos

- Android 7 o más nuevo, 64 bits (arm64-v8a) y OpenGL ES 3.0 ([README] L31; [APK]).
- No hay versión de 32 bits: está pedida en el issue #26, sin respuesta ([I]).
- Espacio: 56 MB del APK, unos 70 MB de ficheros de apoyo en `SOH`, la copia de la ROM y el `oot.o2r`.

## Problemas conocidos

Issues abiertos que afectan a jugar ([I], 2026-12-06):

- **#25 El menú no responde al tacto** (v9.3.1, esquema Classic): los controles táctiles se comen los toques del menú. El autor lo reproduce y da un apaño: ocultar los controles con el botón del ojo antes de usar el menú. El arreglo va en la próxima versión.
- **#30 El stick fijo del esquema Classic se queda en la esquina.**
- **#28 Se cierra al terminar de generar el `.o2r`** (un Motorola Edge S30) y **#22 «Setup Failed» tras preparar la carpeta** (Helio G85, Android 15). Sin respuesta.
- **#33 El giroscopio no va en vertical**, **#24 salto manual con objetos en la mano**, **#16 mando del AYN Odin 2**.
- **#26 Sin versión de 32 bits.**

## Enlaces

- Repositorio: https://github.com/linkzenic/Shipwright-Ports
- Releases: https://github.com/linkzenic/Shipwright-Ports/releases
- Proyecto original: https://github.com/HarbourMasters/Shipwright
- Web oficial: https://www.shipofharkinian.com/ ([README] L84)
- Comprobar la ROM: https://ship.equipment/ ([README] L15)
- Discord de HarbourMasters: https://discord.com/invite/harbourmasters ([O] README L5)

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión de la app:

- **Instalar y actualizar** el APK de la última release comprobando el paquete `com.linkzenic.soh` y la firma `f608b8ed…`. Como la firma no ha cambiado, se instala encima y conserva todo.
- **Abrir y desinstalar.** Al desinstalar, avisar de que la carpeta `SOH` (partidas, ajustes, ROM y `.o2r`) se queda en el móvil.
- **Enseñar** los requisitos (64 bits, OpenGL ES 3.0), los pasos (permiso «Acceso a todos los archivos», carpeta, ROM), dónde están las partidas y los enlaces.
- **Avisos:**
  - que tras algunas actualizaciones el juego vuelve a pedir la ROM (cuando el `.o2r` deja de valer);
  - que, mientras no salga el arreglo de #25, oculte los controles táctiles con el ojo para usar el menú.

Alcanzable después:

- **Copia de las partidas con SAF** (prioridad alta). Pedir una vez la carpeta `SOH` y copiar `Save/*.sav` (y `shipofharkinian.json` si se quiere) al repositorio privado. Es el mismo formato que en PC: se podría compartir con SoH de escritorio.
- **Detectar a Waterdish** (prioridad media). Si está instalada `com.dishii.soh`, avisar de que comparte la carpeta `SOH` y ofrecer desinstalarla (las partidas no se pierden: están en `SOH`).
- **Estado de preparación** (prioridad media). Con la carpeta `SOH` concedida, mirar si existen `oot.o2r` y `oot-mq.o2r` para decir «listo» o «falta la ROM».
- **Mods con SAF** (prioridad media). Copiar a `SOH/mods/` un `.otr` o `.o2r` que elija el jugador, siempre como acción suya.
- **Dejar la ROM en la carpeta** (prioridad baja). Si el jugador elige su ROM en el launcher, copiarla a `SOH/`: el juego pregunta «ROMs found in application directory» y la usa. Aporta poco: el propio juego ya abre el selector.

No alcanzable:

- **Pasarle la ROM o un mod a la app:** no acepta `VIEW` ni `SEND`.
- **Logros:** el juego no tiene.
- **Versión de 32 bits:** el repositorio no la publica.

## Fuentes

- Fork: https://github.com/linkzenic/Shipwright-Ports/tree/v9.3.1-ports.2
  - `Android/app/build.gradle`, `Android/app/src/main/AndroidManifest.xml` y `Android/app/src/main/java/com/dishii/soh/MainActivity.java`;
  - `CMake/patches/libultraship-android.patch`;
  - `soh/soh/Extractor/Extract.cpp`, `soh/soh/OTRGlobals.cpp` y `soh/soh/SaveManager.cpp`;
  - `docs/supportedHashes.json` y `roms/`.
- README de la rama por defecto y notas de las releases v9.2.3-android.6 a v9.3.1-ports.2. APK leídos por rangos: los de las 17 releases.
- Issues abiertos: #16, #21, #22, #24, #25, #26, #28, #29, #30, #32 y #33.
- Oficial: https://github.com/HarbourMasters/Shipwright (releases, README y `ASSETS-LICENSE.md`).
- Waterdish: https://github.com/Waterdish/Shipwright-Android (README, releases y APK de v9.0.2, v9.0.2P1 y v9.0.2P2).
- Catálogo público: fichas `shipwright-ports`, `shipwright-android` y `shipwright` de recomplauncher.com (imágenes comprobadas, responden).
