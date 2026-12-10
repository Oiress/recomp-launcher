# Banjo-Kazooie · Banjo: Recompiled for Android (Android)

- Repositorio: AurelioB/BanjoRecomp-Android · Licencia: GPL-3.0 (`COPYING`) · Inspeccionado: 2026-12-06
  - Es un fork de BanjoRecomp/BanjoRecomp, el proyecto de PC, que no publica APK. Rama por defecto `android`; 119 estrellas; sin wiki ([GH]).
  - Frente al original va 67 commits por delante y 20 por detrás (base común `400792b`, 2026-05-17). Le falta todo lo de PC v1.0.2 (2026-07-31): arreglos de cámara (#301, #304, #307), copias de tiles de RT64 (#306), audio (#308), guardar los Jinjos (#240, #310), exportar las notas (#241) y la alineación de 16 bytes en ARM64 que necesitan los romhacks (#300) ([GH] comparación `main...android`).
- Última release: `android-v0.1.2` (2026-07-13, **preliminar**) · Fichero: `BanjoRecompiled-v0.1.2-Android-ARM64.apk` (8,5 MiB; 8 921 758 bytes, sha256 `4c2a5e57c41119bb6149ffcfb6b012d44466460b29ca54ae81008afc5d13f5ac`; al lado va su `.sha256`) · `asset`: `^BanjoRecompiled-v.+-Android-ARM64\.apk$`
  - La última estable es `android-v0.1.1` (2026-06-14, «Dual Screen edition!»): `BanjoRecompiled-v0.1.1-Android-ARM64.apk` (8,3 MiB; 8 718 192 bytes, sha256 `0d9b5a72de34ea4fa5f2d6175cbe7bb801ecc011c935a9472368d6c886944d8f`), con 15 262 descargas. La 0.1.2 lleva 6 170.
  - La expresión deja fuera el `.sha256` y los APK de desarrollo, que el flujo llama `BanjoRecomp-android-<versión>-<modo>-<tipo>.apk` ([B] `.github/workflows/android-apk.yml` L214–221).
  - Hay etiquetas sin release: `android-v0.1.0`, y `v1.0.0` y `v1.0.1`, que vienen del original.
  - **Parado desde julio.** Último push el 2026-07-13; la última respuesta del autor en los issues es del 2026-07-15. Los 21 issues siguen abiertos y los 3 PR de otros (#10, #20, #24), sin integrar ([GH]).
- APK: paquete `com.aure.banjorecomp` · versión 0.1.2 (versionCode 102) · SDK mínimo 24 (Android 7.0), objetivo 36 · solo arm64-v8a · firma SHA-256 `e49ebdad718b4621a57512c196382922add5617b6fc200ec0e050c75b26fbe60` (esquema v2), **la misma en 0.1.1 y 0.1.2** ([APK]).
  - versionCode = mayor×10000 + menor×100 + parche, sacado de la etiqueta en GitHub Actions. Un sufijo (`-rc1`) no cuenta: una preliminar y su versión final tendrían el mismo ([B] `android-apk.yml` L180–198).
  - Lo firma GitHub Actions con la clave del autor, guardada como secreto ([B] `docs/android-apk-distribution.md` L34–42). Para compilar usa ficheros de un repositorio privado del autor (`AurelioB/BanjoRecomp-private-inputs`), así que el APK no se puede rehacer solo con lo público (L44).
  - Manifiesto: etiqueta «Banjo Recompiled»; actividad `io.github.banjorecomp.BanjoSDLActivity`, horizontal y `singleTask`; sin permisos; `allowBackup="false"`. No tiene más filtro que el de abrir la app: no acepta «Abrir con» ni «Compartir», y no sale en el lanzador de Android TV ([APK]; [B] `android/app/src/main/AndroidManifest.xml` L4–20).
  - Dentro van:
    - `libmain.so` (16,9 MB, el juego recompilado) y `libSDL2.so`;
    - las bibliotecas de AdrenoTools para cargar otro driver de gráficos (desde 0.1.2);
    - en `assets/program/`: dibujos SVG del propio proyecto (Banjo, Kazooie, piezas de puzle, nubes, logo), fuentes (Inter, Noto Emoji, Suplexmentary Comic NC), iconos de botones, `recomp.rcss` y `recompcontrollerdb.txt`.
  - **Ni ROM ni datos sacados del juego.** El flujo de publicación comprueba que no entren (`baserom`, `decompressed`, `.z64`, `.n64`, `.v64`, `RecompiledFuncs`…) ([APK]; [B] `tools/ci/verify_android_apk.sh` L18–38). La variante que mete ROMs de prueba (`-PbanjoBundleDevRoms`) solo se compila en local ([B] `android/README.md` L15–19; `android/app/build.gradle` L207–221).
- Catálogo público (recomplauncher.com): ficha `banjorecomp-android` («Banjo Recomp-Android», solo android, versión `android-v0.1.1`, 21 405 descargas). Coinciden paquete, firma, SDK mínimo, ABIs y versionCode (101). Solo sigue las estables. No trae `android_saves`, ni etiquetas, ni `ai` ([P]).
  - El de PC es `banjorecomp` (BanjoRecomp/BanjoRecomp 1.0.2). El catálogo curado de escritorio del launcher no tiene Banjo.
- **Otro candidato.** No hay otro APK de Banjo: Recompiled. Para Banjo-Kazooie en Android, el catálogo público tiene `lighthouse-2`: izzy2lost/Lighthouse 1.0.2, port a Android de Lighthouse (HarbourMasters), que es una decompilación ([P]).
  - Datos: `com.lighthouse.android`, arm64 y armv7, Android 7 o más; issues cerrados en el repositorio.
  - Lleva `assets/gamedata.zip` (527 KB): hay que abrirlo para descartar datos del juego.
  - En el issue #1 de este repositorio lo recomiendan quienes tienen pantalla negra.
  - Necesita su propia inspección.
- **Hecho con ayuda de IA**, aunque el README no lo dice ([B] `.hermes.md` L1–3; `docs/plans/android-port-plan.md` L3):
  - el repositorio trae `.hermes.md`, instrucciones para un agente («Hermes Project Context»);
  - los planes empiezan con «For Hermes: Use subagent-driven-development skill…»;
  - los commits van a nombre del autor, sin marcas de IA.
- Fuentes abreviadas:
  - **[B]** AurelioB/BanjoRecomp-Android en `android-v0.1.2` (commit `2966e05`, 2026-07-12);
  - **[RT]** AurelioB/N64ModernRuntime en `3fc2e30` (submódulo de esa versión);
  - **[FE]** AurelioB/RecompFrontend en `497fbdd` (menús);
  - **[PL]** AurelioB/plume en `2073b04` (Vulkan de RT64);
  - **[U]** el proyecto original: su README está copiado en [B] como `README.original.md`; `BUILDING.md` de BanjoRecomp/BanjoRecomp en `main`;
  - **[DK]** decompilación banjo.decomp/banjo-kazooie (GitLab, `7b6a4c4`): sumas de las ROM;
  - **[APK]** lectura por rangos de los APK de 0.1.1 y 0.1.2 (manifiesto, firma y lista de ficheros) con un script propio sobre `scripts/apkparse.mjs`;
  - **[GH]** API de GitHub (releases, issues, comentarios y comparación, 2026-12-06); **[I#n]**, el issue n;
  - **[TS]** API de Thunderstore (2026-12-06);
  - **[P]** catálogo público de recomplauncher.com (`pc-catalog-web.json`, 2026-12-06).
  - «L…» son líneas.

## Qué pone el jugador

- **La ROM.** Solo la del cartucho USA 1.0 (NTSC-U) de N64 ([U] `README.original.md` L47 y L109).
  - SHA-1 de la `.z64`: `1fe1632098865f639e22c11b9a81ee8f29c75d7a` ([DK] README L7). Es el que da hoy el `BUILDING.md` del original (L39).
  - El `BUILDING.md` de este fork aún trae `d6133ace…`, que es el de Majora's Mask; el original lo corrigió en #191 ([B] `BUILDING.md` L39).
  - No valen la USA 1.1 (`ded6ee16…`), la japonesa (`90726d7e…`) ni la europea (`bb359a75…`) ([DK] L8–10). Con la 1.1 el juego sabe que es la versión equivocada, pero en Android no lo dice (ver «Preparación»).
  - El juego la reconoce por XXH3-64 `0x1B67585D56E07F8C`, nombre interno `Banjo-Kazooie` e id `bk.n64.us.1.0` ([B] `src/main/main.cpp` L768–784).
- **Formatos.** `.z64`, `.n64` o `.v64`: detecta el orden de bytes y la pasa a `.z64` ([U] `README.original.md` L109; [RT] `librecomp/src/recomp.cpp` L360–408).
  - Un `.zip` no vale. Lo añadiría el PR #24, sin integrar.
- **Nada más**: ni actualizaciones, ni claves, ni otros ficheros del juego.
- **Opcional (desde 0.1.2):** un driver Vulkan Turnip en `.zip` para GPU Adreno. No es del juego; lo pone el jugador si quiere (ver «Ajustes»).

## Preparación

No hay nada que compilar en el móvil: el juego recompilado ya va en `libmain.so`.

- **Primer arranque.** Copia lo de `assets/program/` a `files/program` (fuentes, dibujos, estilos y la base de mandos). Lo vuelve a copiar cuando cambia el APK ([B] `BanjoSDLActivity.java` L102 y L1184–1202).
- **La ROM.** El menú principal tiene «Load ROM», «Settings», «Mods» y «Exit» ([FE] `recompui/src/base/ui_launcher.h` L33–37).
  - «Load ROM» abre el selector de documentos del sistema (`ACTION_OPEN_DOCUMENT`, de cualquier tipo) ([B] L399–419).
  - La app copia el fichero a su caché (`cache/rom-imports/<nombre>`). El runtime lo comprueba y lo guarda como `{internal}/data/bk.n64.us.1.0.z64`. La opción pasa a «Start Game» ([B] L732–740 y L1011–1036; [RT] `recomp.cpp` L63–64 y L408).
  - Cada vez que se elige la ROM queda otra copia en la caché, que usa la segunda pantalla ([B] L116–119 y L992–1009).
  - En cada arranque vuelve a comprobar la ROM guardada; si no cuadra, la borra y la pide otra vez ([RT] `recomp.cpp` L197–234).
- **Errores mudos.** Si la ROM no es la buena, el juego tiene su mensaje («requires the NTSC-U N64 version»), pero en Android solo va al log ([FE] `recompui/src/base/ui_launcher.cpp` L411–436; `ui_state.cpp` L906–915).
  - El jugador elige la ROM y no pasa nada. Es lo que cuentan #6 y #23, los dos con la 1.1 (Rev 1).
- **Segunda pantalla.** En consolas de dos pantallas (AYN Thor), la de abajo enseña vidas, notas, huevos, plumas, piezas, Jinjos y el nivel ([B] `README.md` L27–35; `BanjoSpriteThemeExtractor.java`).
  - Los dibujos y las letras los saca en el momento de la ROM del jugador; nada de eso va en el APK.
  - Un doble toque la enciende o la apaga (0.1.2).
- No pide permisos ni pregunta nada más.

## Partidas

- **Dónde.** En `{internal}/data/saves/bk.n64.us.1.0.bin`, con `{internal}` = `getFilesDir()`. Es decir: `/data/user/0/com.aure.banjorecomp/files/data/saves/bk.n64.us.1.0.bin` ([B] `BanjoSDLActivity.java` L95 y L113; `main.cpp` L1126; [RT] `librecomp/src/pi.cpp` L109 y L303).
  - Es la EEPROM tal cual: 2 048 bytes. El port usa la de 16 Kbit en vez de la de 4 Kbit, para tener sitio para datos extra ([B] `main.cpp` L776; `BanjoSDLActivity.java` L48).
  - El runtime deja al lado copias `.bak` y `.temp`. Un mod puede pasar a otro fichero, `saves/<id del mod>/<nombre>.bin` ([RT] `files.cpp`; `mod_config_api.cpp` L83–91).
  - Tiene el mismo nombre y formato que en PC, `%LOCALAPPDATA%\BanjoRecompiled\saves\bk.n64.us.1.0.bin` ([U] `README.original.md` L103–106). Llevarla de uno a otro debería valer, pero no está probado: PC 1.0.2 guarda además cosas que esta versión no tiene (los Jinjos, #240 y #310).
  - Nadie más llega ahí. Con `allowBackup="false"` no hay copia de Google ni `adb backup`. **Desinstalar la borra.**
- **Save Management (desde 0.1.2).** Es una página de Settings ([FE] `recompui/src/config/ui_config_tab_saves.cpp` L40–66; [B] `BanjoSDLActivity.java` L440–700; `README.md` L21–25; `src/android/save_storage_manager.cpp`):
  - **«Import Save» y «Export Save»** leen o escriben un fichero con el selector del sistema. Al importar, comprueba que mida lo mismo que la partida activa.
  - **«Choose Save Folder»** pide una carpeta (`ACTION_OPEN_DOCUMENT_TREE`, con permiso que se guarda).
    - Tiene que estar sin partidas. Si ya hay `banjo-kazooie.bin`, `bk.n64.us.1.0.bin` o sus `.bak`, no la cambia y pide importar ese fichero a mano (L587–594 y L644–657).
    - Si está vacía, copia allí la partida activa como `banjo-kazooie.bin` (L595–606).
    - **Desde entonces manda la de la carpeta.** En cada arranque en frío la copia dentro, si mide 2 048 bytes; la que había queda como `bk.n64.us.1.0.bin.pre-external*.bak`. Cada vez que el juego pasa a segundo plano, escribe encima la partida activa (L213–214, L611–628 y L663–696).
    - Si falta el fichero o no mide 2 048 bytes, sigue con la copia interna y lo dice en «Last Operation».
  - **«Reset to App Storage»** deja de sincronizar; no borra nada.
  - Exportar, importar y elegir carpeta fallan hasta que se empieza una partida, porque antes no hay ninguna cargada ([I#17]; [RT] `pi.cpp` L355–384).
- **Carpeta recomendada: `Documents/BanjoRecompiled`**, nueva y vacía, en el almacenamiento compartido.
  - Es la que pone la ficha (`{storage}/Documents/BanjoRecompiled/banjo-kazooie.bin`) y la que el launcher puede pedir por SAF.
  - Solo existe si el jugador la crea y la elige en el juego.
- **Cuidado al tocarla desde fuera.**
  - Solo con el juego cerrado del todo (quitado de Recientes). El juego lee la carpeta al arrancar y escribe encima al salir: un cambio hecho con el juego abierto se pierde.
  - Riesgo leído del código, sin probar: con un romhack que use su propia partida, la carpeta recibiría la del romhack, y en el siguiente arranque esa pasaría a ser la principal (quedaría el `.bak`).

## Partidas compartidas con el PC

- **Con la nube del juego de PC `banjorecomp`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-banjorecomp` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [banjorecomp.md](../banjorecomp.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/Documents/BanjoRecompiled/banjo-kazooie.bin` (fichero) con `{local}/BanjoRecompiled/saves/bk.n64.us.1.0.bin` del PC; en el PC se llama `bk.n64.us.1.0.bin`.
- **Lo demás del PC** (posiciones 1, 2 y 3) no se toca en el móvil, y restaurar en el PC una copia del móvil no lo vacía.
- **Versiones:** el port numera las suyas a su manera, así que no se comparan con las del PC (`versions: "own"`) y las copias del móvil no la llevan.
- **Solo con la carpeta `Documents/BanjoRecompiled`** elegida en el juego (ver «Partidas»). En el móvil el fichero se llama `banjo-kazooie.bin`, y en la copia va con el nombre del PC.
- **Lo que lee el jugador** (`note`): «Primero elige en el juego la carpeta Documents/BanjoRecompiled, vacía (Settings → Save Management → «Choose Save Folder»), y cambia de partida con el juego cerrado del todo. En el móvil los jinjos no se recuerdan, pero la partida no los pierde: al volver al PC siguen ahí.»

## Mods

- **Formato.** Mods de código (`.nrm`) y packs de texturas (`.rtz`) de N64: Recompiled, en `.zip`. Se bajan de Thunderstore a mano; r2modman no sirve ([U] `README.original.md` L66–71).
- **Instalar en Android.** Mods → «Install Mods» abre el selector del sistema (varios a la vez, `.zip` o binario) ([B] `BanjoSDLActivity.java` L375–397 y L719–730; `main.cpp` L173; [RT] `recomp.cpp` L92–98).
  - La app los copia a `cache/mod-imports` y el juego los instala como en PC, en `{internal}/data/mods`.
  - «Open Mods Folder» solo explica que la carpeta es privada ([FE] `recompui/src/composites/ui_mod_menu.cpp` L331–358).
- **Qué funciona** ([I#15], [I#12]; [B] `README.md` L46–49):
  - **Packs de texturas:** sí. BK Reloaded es el único que ha probado el autor.
  - **Mods de código:** en muchos móviles cierran el juego al arrancar (memoria no ejecutable: `SIGSEGV SEGV_ACCERR`, `protect()` con `EACCES`).
    - Hay un arreglo propuesto (PR #20 y AurelioB/N64ModernRuntime#1), sin integrar.
    - En AYN Thor, un usuario dice que le van casi todos.
  - **Romhacks:** los tres grandes (Jiggies of Time, Nostalgia 64, Banjo-Dreamie) se cierran por la alineación de 16 bytes en ARM64. El original lo arregló (#300); este port, no.
  - **Traducciones** (castellano, alemán, ruso…): dependen de Asset Expansion Pak, que es de código, así que corren la misma suerte (#12).
  - **Mods con biblioteca nativa:** en Android tendría que ser `.so` ([RT] `mods.cpp` L178). Los de Thunderstore la traen para PC (por ejemplo, RecompExternalPython, de 208 MB).
  - En el #15, un tercero colgó un APK de depuración con los arreglos. No se usa: va con otra firma y fuera de las releases.
- **Thunderstore** (`banjo-recompiled`, 2026-12-06) ([TS]):
  - 72 paquetes: 12 retirados y ninguno NSFW. Entre los vigentes, 44 son mods, 6 «Misc», 3 modpacks, 2 bibliotecas y 2 herramientas.
  - Los más bajados: Asset Expansion Pak (21 218), BK Reloaded (20 296) y ExtendedDrawDistance (18 277).
  - Los packs grandes pesan mucho: BK Reloaded, 375 MB; BKHD Loulof, 265 MB.

## Logros

No tiene: ni el port ni el original, y en Thunderstore no hay mods de logros ([U]; [TS]). No usa la biblioteca Recomp Achievements.

## Ajustes

Todo va en `{internal}/data`, en JSON, y nadie llega desde fuera ([B] `main.cpp` L1126; [FE] `recompui/src/util/file.cpp` L131–133). Se cambian desde los menús del juego, con el mando.

- **General** (`general.json`; [B] `src/game/config.cpp` L24–142 y L245–255):
  - guardar las notas (activado) y cámara analógica (desactivada), con su sensibilidad (1–10, por defecto 3);
  - invertir la cámara: en tercera persona (X), en primera persona (Y) y al volar o nadar (Y);
  - vibración (activada). No hay giroscopio ni ratón.
- **Gráficos** (`graphics.json`; L161–175):
  - los de RT64: resolución, ventana, relación de aspecto, HUD, MSAA, fotogramas, framebuffer de alta precisión…;
  - el propio del juego: escenas recortadas a 16:9 (por defecto) o al aspecto original.
  - **Driver de gráficos (0.1.2)** ([FE] `recompui/include/recompui/config.h` L79–84; [B] `main.cpp` L140–153; `BanjoSDLActivity.java` L53–66 y L742–792):
    - «Select Custom Driver...» importa un `.zip` con un driver Vulkan (Turnip, para Adreno) a `{internal}/gpu-drivers`;
    - «Reset to System Driver» vuelve al del sistema;
    - los dos piden reiniciar.
    - Es experimental: el autor no lo ha probado en un Adreno de verdad, y los drivers importados no se pueden borrar ([B] `docs/android-port.md` L104 y L132).
    - Rescate: abrir la actividad con el extra booleano `banjo_force_system_driver` ignora el driver elegido en ese arranque ([B] `BanjoSDLActivity.java` L67 y L152–167; `src/android/custom_driver_manager.cpp` L430–464).
- **Sonido** (`sound.json`; L144–159): volumen general y de la música (100).
- **Controles** (`controls.json`): ver «Controles».
- **Save Management** y **Mods**: ver más arriba.

## Controles

- **Solo mando**, por SDL; `recompcontrollerdb.txt` va en el APK. Los botones se pueden cambiar. Por defecto: LB → C-abajo, RB → C-arriba, Y → C-izquierda, B → C-derecha y R3 → L ([B] `config.cpp` L177–243).
- **Sin controles táctiles.** El plan los deja para más adelante, y #11 los pide ([B] `docs/plans/android-port-plan.md` L82, L452 y L539).
- El autor lo prueba en una AYN Thor (Snapdragon 8 Gen 2, Android 13) ([B] `README.md` L19; `.hermes.md` L90).
- Problemas abiertos:
  - el salto se corta (#5);
  - salen letras de botones equivocadas en la Thor (#4);
  - la barra de navegación no se quita de la pantalla de abajo (#8);
  - con HDMI, el monitor enseña las estadísticas y el juego sigue en la consola (#14).

## Requisitos

- Android 7.0 (API 24) o posterior.
- Solo 64 bits (arm64-v8a): ni armv7 ni x86 (#13).
- Vulkan 1.2, lo que pide el proyecto ([U] `README.original.md` L34; [PL] `plume_vulkan.cpp` L4575). El APK no lo declara ni lo comprueba antes de arrancar.
- Un mando.
- Espacio: APK de 8,5 MiB (más de 17 MB instalado). La ROM, de 16 MiB, se guarda al menos dos veces. Aparte, los mods.
- RAM: no la dice.
- **Móviles** (issues, 2026-12-06):
  - **Se juega** en AYN Thor (la del autor), AYN Odin 2 y Odin 2 Portal Pro, Oppo Find N6 y otros con Adreno 830 ([I#14], [I#15]). En Galaxy S23 y S25 Ultra llega al menú; allí el fallo era la ROM 1.1 ([I#6], [I#23]). Todos llevan Snapdragon 8 Gen 2 o posterior.
  - **Se cierran o se quedan en negro al abrir** ([I#1], [I#16], [I#19], [I#21], [I#22]):
    - Snapdragon 865 / Adreno 650 (Retroid Pocket 5, Mini V2, Flip 2);
    - Poco X5 Pro, Moto g06 y MagicX One 35;
    - Mali G52, al cargar la ROM;
    - también algún Galaxy S24 Ultra.
  - En un Moto G56 va a tirones y la imagen sale mal ([I#3]).
  - **Gráficos rotos con Mali**: blanco y negro o sin texturas (Galaxy A54, Huawei Mate 80, RG476H, Retroid Pocket 4 Pro) ([I#7], [I#18]); texturas con fallos en Dimensity 8300 y Pixel 8 Pro ([I#9]).
  - Para Adreno 650 hay un arreglo propuesto (PR #24), sin integrar.

## Enlaces

- Repositorio y releases: https://github.com/AurelioB/BanjoRecomp-Android · https://github.com/AurelioB/BanjoRecomp-Android/releases
- Proyecto original (PC): https://github.com/BanjoRecomp/BanjoRecomp
- Mods: https://thunderstore.io/c/banjo-recompiled/ · plantilla para hacer mods: https://github.com/BanjoRecomp/BKRecompModTemplate
- Discord de N64: Recompiled: https://discord.gg/AWZThJ4dPf · Discord de modding: https://discord.gg/Z8Nbm455D4
- Sumas de las ROM (decompilación): https://gitlab.com/banjo.decomp/banjo-kazooie

## Qué hace ya el launcher y qué falta

**Entra en el catálogo.** El APK solo lleva el código recompilado, SDL, fuentes y dibujos del propio proyecto. La segunda pantalla saca sus dibujos de la ROM del jugador al momento.

**`prerelease: true`.** Motivos:

- La 0.1.2 es la última versión y lleva cinco meses publicada.
- Es la única con Save Management: la única forma de que la partida salga del espacio privado y, por tanto, lo único con lo que el launcher puede guardarla.
- Trae también el cargador de drivers, que puede ayudar con Adreno.
- Va con la misma firma y un versionCode mayor (102 > 101): quien tenga la 0.1.1 actualiza sin perder nada.
- No hay quejas propias de la 0.1.2: los cierres al abrir pasan con las dos (#1).
- Riesgo: si el autor vuelve y sube una de prueba, el launcher también la ofrecerá.

Lo que hará la primera versión:

- **Instalar y actualizar.**
  - Elige el APK con `^BanjoRecompiled-v.+-Android-ARM64\.apk$`, preliminares incluidas.
  - Comprueba el paquete `com.aure.banjorecomp` y la firma `e49ebdad…`, la misma en las dos versiones. Puede comprobar también el SHA-256 contra el `digest` de GitHub o el `.sha256` de al lado.
  - Para saber si hay versión nueva, mejor la etiqueta que el versionCode: el sufijo no cuenta, y `android-v0.1.3-rc1` y `android-v0.1.3` darían los dos 103.
- **Abrir el juego** por su actividad principal.
- **Desinstalar, avisando antes.** Se borran la partida, la ROM, los mods y los ajustes. Solo se salva la copia de la carpeta de Save Management, si la hay; si no, que exporte antes con «Export Save».
- **Enseñar** los requisitos, los pasos (con la carpeta recomendada), dónde están las partidas, los avisos de GPU y los enlaces.

Pendiente y alcanzable:

1. **Partidas por la carpeta de Save Management** (prioridad alta).
   - Cómo: el launcher pide con `ACTION_OPEN_DOCUMENT_TREE` la misma carpeta (`Documents/BanjoRecompiled`) y guarda el permiso. Con eso lee y escribe `banjo-kazooie.bin`.
   - Copia y nube: subir `banjo-kazooie.bin` al repositorio privado del usuario (`recomp-launcher-data`), como las de PC. Tiene el mismo formato que `bk.n64.us.1.0.bin` de PC: se podría compartir la partida entre PC y Android, después de probarlo.
   - Restaurar:
     - solo con el juego cerrado del todo. Hay que pedírselo al jugador, porque Android no deja ver si otra app sigue abierta;
     - solo un fichero de 2 048 bytes.
     - En el siguiente arranque el juego la carga y guarda la anterior como `.bak`.
   - Si la carpeta aún no existe: explicar que hay que elegirla en el juego, vacía y después de empezar una partida. El launcher no puede elegirla por el juego.
   - Sin carpeta: dejar el fichero en Descargas y que el jugador use «Import Save».
2. **Comprobar el móvil antes de instalar** (prioridad alta).
   - Que sea arm64, con Android 7 o más y Vulkan 1.2 (`FEATURE_VULKAN_HARDWARE_VERSION` ≥ `0x00402000`).
   - Avisar si el chip es de los que fallan (Snapdragon 865/Adreno 650, Mali). En Android 12 o más, `Build.SOC_MODEL` dice el chip.
3. **Comprobar la ROM** (prioridad media), porque el juego no avisa.
   - El launcher lee la ROM que elija el jugador con el selector del sistema, la pasa a `.z64` en memoria y compara el SHA-1 con los cuatro de la decompilación.
   - Dice «USA 1.0: vale» o «es la USA 1.1 / europea / japonesa: no vale».
   - No la copia ni la sube. Tampoco se la puede pasar al juego (no acepta «Abrir con»): luego hay que elegirla en «Load ROM».
4. **Mods de Thunderstore** (prioridad media).
   - Listar los de `banjo-recompiled` (API `https://thunderstore.io/c/banjo-recompiled/api/v1/package/`).
   - Bajar a Descargas el `.zip` que elija el jugador y explicarle que lo añada en Mods → «Install Mods». Siempre por decisión del jugador.
   - Avisar: los packs de texturas van; los de código pueden cerrar el juego; los romhacks no arrancan; y los packs grandes pesan cientos de MB.
5. **Abrir con el driver del sistema** (prioridad baja). Un botón de rescate que abre el juego con `banjo_force_system_driver=true`, por si un driver importado no le deja arrancar. Después, en el juego, «Reset to System Driver».
6. **Explicar el driver propio** (prioridad baja): qué es y dónde está la opción. El launcher no baja drivers: son binarios de terceros, y el autor no ha probado la función.

No alcanzable:

- **Poner la ROM, los mods o los ajustes en su sitio, o leer el log.** Todo va en el espacio privado de la app (`/data/user/0/com.aure.banjorecomp`): nada en `Android/data`, sin «Abrir con» y con `allowBackup="false"`.
- **Leer o cambiar los ajustes** (`*.json`): son privados.
- **Logros:** no tiene.
- **Controles táctiles, 32 bits o jugar por HDMI:** dependen del port (#11, #13, #14).
- **Arreglar los cierres y los gráficos:** depende del autor (PR #20 y #24, sin integrar).

## Fuentes

- Releases: https://github.com/AurelioB/BanjoRecomp-Android/releases (`android-v0.1.1` y `android-v0.1.2`) · lista: `gh api repos/AurelioB/BanjoRecomp-Android/releases`.
- Código del port (https://github.com/AurelioB/BanjoRecomp-Android/tree/android-v0.1.2):
  - Android: `android/app/src/main/AndroidManifest.xml`, `android/app/build.gradle`, `android/README.md`;
  - Android (Java, en `android/app/src/main/java/io/github/banjorecomp/`): `BanjoSDLActivity.java`, `BanjoSpriteThemeExtractor.java`, `DualScreenStatsManager.java`;
  - `src/main/main.cpp`, `src/game/config.cpp`, `src/android/save_storage_manager.cpp`, `src/android/custom_driver_manager.cpp`, `include/banjo_config.h`;
  - `.github/workflows/android-apk.yml`, `tools/ci/verify_android_apk.sh`;
  - `README.md`, `README.original.md`, `BUILDING.md`, `.hermes.md`, `docs/android-apk-distribution.md`, `docs/android-port.md`, `docs/android-port-findings.md`, `docs/plans/android-port-plan.md`, `docs/plans/android-save-storage.md`.
- Runtime (https://github.com/AurelioB/N64ModernRuntime/tree/3fc2e30): `librecomp/src/recomp.cpp`, `pi.cpp`, `files.cpp`, `mods.cpp`, `mod_config_api.cpp`.
- Menús (https://github.com/AurelioB/RecompFrontend/tree/497fbdd): `recompui/src/base/ui_launcher.h`, `ui_launcher.cpp`, `ui_state.cpp`; `recompui/src/composites/ui_mod_menu.cpp`; `recompui/src/config/ui_config_tab_saves.cpp`, `ui_config_tab_graphics.cpp`; `recompui/include/recompui/config.h`; `recompui/src/util/file.cpp`.
- Vulkan: AurelioB/plume en `2073b04`, `plume_vulkan.cpp`.
- Original: https://github.com/BanjoRecomp/BanjoRecomp (`BUILDING.md` de `main`; comparación `main...AurelioB:android`).
- Decompilación: https://gitlab.com/banjo.decomp/banjo-kazooie (`README.md`, sumas de las ROM).
- Issues #1 a #24 y sus comentarios: https://github.com/AurelioB/BanjoRecomp-Android/issues
- Thunderstore: `https://thunderstore.io/c/banjo-recompiled/api/v1/package/`, consultado el 2026-12-06.
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json, fichas `banjorecomp-android`, `banjorecomp` y `lighthouse-2`.
