# Fallout 2 · Fallout 2 Community Edition (Android)

- Repositorio: alexbatalov/fallout2-ce · Licencia: Sustainable Use License 1.0: uso personal o no comercial, y se puede redistribuir solo gratis ([F2] `LICENSE.md`; `README.md` L101–103). GitHub la marca como «NOASSERTION» · Inspeccionado: 2026-12-06
- Última release: v1.3.0 (2024-04-21) · Fichero: `fallout2-ce-android.apk` (6.486.987 bytes, 6,2 MiB; GitHub no publica su sha256 porque es anterior a los digests) · `asset`: `^fallout2-ce-android\.apk$` (el mismo nombre desde la v1.0.3; las v1.0.0–v1.0.2 no traían APK). No hace falta `apkInZip` ni `assetArm32`.
- APK: paquete `com.alexbatalov.fallout2ce` · versión 1.3.0 (versionCode 4) · SDK mínimo 21 (Android 5.0), objetivo 32 · ABIs arm64-v8a, armeabi-v7a, x86 y x86_64 en el mismo APK · OpenGL ES 2.0 · firma v1 (`META-INF/CERT.RSA`) y v2, certificado SHA-256 `293cb4e650cf7bc27bde72aee8ddafdaedee73e0c3bf6fe4d1a234f026e54412` [A].
  - **Firma estable:** es la misma en v.1.1.0 (versionCode 2), v1.2.0 (3) y v1.3.0 (4), y la misma que la de Fallout 1 CE [A]. El proyecto firma con claves fijas para que se pueda actualizar sin problemas ([F2] `os/android/app/build.gradle` L29–31).
  - El versionCode sube en cada release, y el versionName coincide con la etiqueta.
  - **Páginas de 16 KB:** `libfallout2-ce.so` va alineada a 4 KB en todas las ABIs [A]. En un móvil con páginas de memoria de 16 KB puede no cargar, salvo que el sistema la abra en modo de compatibilidad. No se ha probado.
  - **Permisos:** solo `WRITE_EXTERNAL_STORAGE` (hasta Android 5.1) y `VIBRATE` ([F2] `AndroidManifest.xml` L39 y L47).
  - **Sin datos del juego dentro:** el APK no tiene ningún fichero en `assets/` [A].
- Catálogo público (recomplauncher.com): ficha `fallout2-ce` («fallout2-ce», juego «Fallout 2», `pc`), para Windows, Linux, macOS y Android, versión 1.3.0 y 98.302 descargas. Coinciden paquete, firma, SDK mínimo y ABIs; `android_version` 1.3.0 (4). No tiene etiquetas ni campo `ai` [P].
  - En [P] hay además dos forks solo para Android, que no se han inspeccionado:
    - `fallout2-ce-mobile` (imbaner/fallout2-ce-mobile, «every screen rebuilt for touch»): paquete `io.github.imbaner.fallout2ce`, SDK mínimo 24 y solo arm64;
    - `fallout2ce-dualscreen-android` (sirbilliams): su paquete acaba en `.debug`.
- **Estado del proyecto:** sin mantenimiento.
  - El último commit de `main` es del 2025-02-16 y la última release, del 2024-04-21.
  - Un issue de julio de 2026 dice que este repositorio «is not being maintained anymore». Remite a dos forks activos: `fallout2-ce/fallout2-ce` y `cambragol/fission-ce` ([I] #522).
  - Ninguno de los dos publica hoy una release estable para Android: el primero solo saca `fallout2-ce-android-debug.zip` en la preliminar `continious`, y el segundo, `fallout-fission-android.zip` en betas preliminares casi diarias [F]. Habría que inspeccionarlos aparte.
- Uso de IA: no hay rastro. Los 14 commits con «Co-authored-by» llevan como coautor al propio autor (son PR de otras personas, varias de sfall), y la búsqueda de «claude», «copilot», «chatgpt» y «openai» no da nada.
- Fuentes abreviadas:
  - **[F2]**: alexbatalov/fallout2-ce en `v1.3.0` (`9fb917c`, 2024-04-21). En `main` (`e97087b`, 2025-02-16), `os/android` es igual, y el README solo añade Epic y los pasos con innoextract. Lo de Android está en `os/android/app/` y el motor, en `src/`;
  - **[A]**: los APK de v.1.1.0, v1.2.0 y v1.3.0, leídos por rangos (manifiesto, firma, ABIs, `assets/` y cabeceras ELF);
  - **[F]**: las releases de los forks `fallout2-ce/fallout2-ce` y `cambragol/fission-ce`, vía `gh api`, el 2026-12-06;
  - **[I]**: issues de GitHub, a 2026-12-06;
  - **[P]**: el catálogo público de recomplauncher.com.
  - «L…» son líneas.

## Qué pone el jugador

- **De su Fallout 2 para Windows (GOG, Steam o Epic):** `master.dat`, `critter.dat`, `patch000.dat` y la carpeta `data` ([F2] `README.md` L53; Epic, en `main` L11).
  - El README pide los nombres en minúsculas (L53 y L71).
  - El motor busca los ficheros sin distinguir mayúsculas, pero mejor seguir el consejo.
- **Hashes:** el proyecto no publica ninguno. La app solo mira que existan `master.dat` y `critter.dat`.
- **GOG.** El instalador se llama `setup_fallout2_2.1.0.18.exe`. En el PC se saca con `innoextract … -I app` (README de `main`, L21–28). En el móvil no hay una vía documentada: lo normal es copiar la carpeta de una instalación de Windows.
- **Otros idiomas.** La clave `language` de `fallout2.cfg` elige el idioma ([F2] `src/game_config.cc` L65; `src/game.cc` L1394–1398).
  - Hay un fallo abierto con una copia alemana de Steam en Android 15 ([I] #450), aunque no está claro que sea por el idioma.
- **Música.** CE la encuentra sola si está en `data/sound/music/` ([F2] `src/game_config.cc` L127–141). Aquí no hace falta el arreglo de Fallout 1.

## Preparación

- **Antes de abrir el juego.** El jugador copia esos ficheros al móvil, en una carpeta propia, por ejemplo `Download/Fallout2` ([F2] `README.md` L53).
  - Mejor solo lo necesario: la importación copia la carpeta entera.
  - Desde Android 11, el selector no deja elegir la raíz de Descargas: tiene que ser una subcarpeta.
- **Mods y parches**, si se quieren, se ponen en esa carpeta **antes** de importar (ver «Mods»).
- **Resolución (opcional, pero recomendable).** Sin `f2_res.ini`, el juego va a 640×480. El README recomienda, para móviles, un alto de 480 y el ancho según la proporción de la pantalla: 1067 en una 20:9 (README L75–89).
  - Las claves son `[MAIN]` `SCR_WIDTH`, `SCR_HEIGHT`, `WINDOWED` y `SCALE_2X`. Además, `[IFACE]` `IFACE_BAR_MODE`, `IFACE_BAR_WIDTH`, `IFACE_BAR_SIDE_ART` y `IFACE_BAR_SIDES_ORI`, para la barra de la interfaz en pantalla ancha ([F2] `src/svga.cc` L107–140).
  - No hay menú para esto (README L89). El fichero tiene que estar en la carpeta de origen antes de importar.
- **Primer arranque.** El código de Android es el de Fallout 1 CE; solo cambian el nombre del fichero de ajustes y la biblioteca ([F2] `MainActivity.java` L17–30; `ImportActivity.java`, igual):
  1. Si en la carpeta de la app no hay `fallout2.cfg` y falta `master.dat` o `critter.dat`, la app abre directamente el selector de carpetas de Android (`ACTION_OPEN_DOCUMENT_TREE`), sin ninguna explicación.
  2. El jugador entra en la carpeta y pulsa «Usar esta carpeta» y luego «Permitir».
  3. Sale «PLEASE STAND BY / Copying files…», sin barra y sin poder cancelar. Copia la carpeta entera, con subcarpetas, a la carpeta de la app ([F2] `FileUtils.java`).
  4. Al terminar, arranca el juego solo.
  - Tarda unos 30 segundos. Con un mod de conversión total o una versión traducida con muchos ficheros sueltos en `data`, **hasta 20 minutos** (README L57).
- **Si se cancela el selector,** la app se cierra, y en el siguiente arranque vuelve a pedirlo.
- **Si falla la copia de un fichero,** la copia se para ahí, pero el juego arranca igual (mismo código que Fallout 1 CE).
- **La importación es de un solo uso.** En cuanto existe `fallout2.cfg`, ya no se vuelve a ofrecer.
  - Para repetirla (por ejemplo, para añadir un mod o `f2_res.ini`) hay que borrar los datos de la app en los ajustes de Android, y eso **borra también las partidas**.
- **Un `fallout2.cfg` en la carpeta de origen se copia también.** Si apunta a rutas de un CD, el juego no encontrará los datos. Conviene revisarlo antes. Se deduce del código: no se ha probado.
- **Lo que no tiene.**
  - No pide «Acceso a todos los archivos».
  - No acepta ficheros de otras apps: el filtro VIEW está comentado en el manifiesto.
  - `ImportActivity` no está exportada: solo la abre la propia app.
- **Release y depuración.** Las compilaciones de depuración son otra app, con sus propios datos y partidas (README L51). El launcher instala la release.

## Partidas

- **Dónde.** En `{data}`, es decir, `Android/data/com.alexbatalov.fallout2ce/files/`. El motor se coloca ahí al arrancar ([F2] `src/win32.cc` L59–63).

  | Ruta | Qué es | Fuente |
  |---|---|---|
  | `data/SAVEGAME/SLOT01` … `SLOT10` | Las partidas: una carpeta por hueco, dentro de la carpeta de parches `data` | [F2] `src/loadsave.cc` L384 y L1541; `src/game_config.cc` L62 |
  | `fallout2.cfg` | Ajustes y rutas | [F2] `src/game_config.h` L8 |
  | `f2_res.ini` y `ddraw.ini` | Resolución y ajustes de sfall, si el jugador los puso | [F2] `src/svga.cc` L109; `src/sfall_config.h` L8 |
  | `master.dat`, `critter.dat`, `patch000.dat` y `data/` | La copia del juego | — |

- **Quién llega.** Desde Android 11, ninguna otra app; el launcher, tampoco. Por cable desde un PC suele verse.
- **Copia de Google: en la práctica, no hay.** La app la permite sin reglas (`allowBackup="true"`, [F2] `AndroidManifest.xml` L62), así que entraría la carpeta entera, con los `.dat`.
  - Eso pasa con mucho del tope de 25 MB por app, y según la documentación de Android entonces no se sube nada. No se ha probado.
- **Desinstalar** borra las partidas y la copia del juego. «Borrar datos», también.
- **Huecos extra de sfall:** no los hay. Siguen siendo 10 ([I] #469).

## Mods

- **Lo que carga:**
  - **ficheros sueltos en `data/`**, que tienen prioridad sobre los `.dat`;
  - **paquetes `patch000.dat` … `patch999.dat`**, o con el nombre que diga `PatchFile` en `ddraw.ini`;
  - **`f2_res.dat`**, el de la interfaz en alta resolución ([F2] `src/game.cc` L1366–1383).
- **sfall, en parte.** `ddraw.ini` admite una parte de sus opciones: es para modders y usuarios avanzados, y «only a small subset» está hecho ([F2] `README.md` L91; unas 70 claves en `src/sfall_config.h`). Hay:
  - scripts globales (`GlobalScriptPaths`);
  - arrays, opcodes y metarreglas de sfall;
  - `AutoQuickSave`, tablas de críticos, libros, ascensores y karma.

  Faltan:
  - los «hook scripts» ([I] #375);
  - los huecos extra de guardado (#469);
  - muchas opciones de interfaz (#382 y #383).
- **Mods grandes.** Hay problemas abiertos con los que dependen de sfall entero:
  - Restoration Project: #398 y #521;
  - Fallout Et Tu: #166;
  - Fallout Nevada: #510 y #441;
  - Wasteland Merc 2: #494.
- **En Android,** el mod tiene que estar ya en la carpeta que se importa. Luego no se puede añadir sin borrar los datos de la app, y con ellos las partidas.
- **Comunidad:** no hay catálogo. Los mods vienen de sitios como Nexus Mods o NMA, y cada uno dice si va con CE.

## Logros

- No tiene: no hay código de logros.

## Ajustes

- **Menú del juego:** las preferencias originales (dificultad, violencia, subtítulos, brillo, velocidad del texto, del ratón y del jugador, y volúmenes). Se guardan en `fallout2.cfg` ([F2] `src/settings.cc`).
- **`fallout2.cfg`** ([F2] `README.md` L71–73; `src/game_config.cc` L58–104):
  - `[system]`: `master_dat`, `critter_dat`, `master_patches`, `critter_patches` y `language`;
  - `[sound]`: `music_path1` y `music_path2`.
- **`f2_res.ini`:** resolución y barra de la interfaz.
- **`ddraw.ini`:** la parte de sfall que admite CE.
- **Desde fuera, no.** En Android 11 o posterior, el launcher no puede tocar ninguno: solo antes de importar, en la carpeta de origen.

## Controles

- **Táctil, como un trackpad** ([F2] `README.md` L45–49):
  - un dedo mueve el cursor;
  - un toque es clic izquierdo;
  - un toque con dos dedos es clic derecho, que cambia el modo del cursor;
  - arrastrar con dos dedos desplaza la vista, el mapa o el inventario.
  - El motor apaga la traducción táctil ↔ ratón de SDL y usa sus propios gestos ([F2] `src/win32.cc` L60–61; `src/touch.cc`).
- **Ratón:** USB o Bluetooth, con quejas abiertas ([I] #153, #345, #112 y #184).
- **Mando:** no hay. No hay código de mando en el motor. Está pedido desde 2022, y el autor dijo «It's on the radar» ([I] #144).
- **Lápiz:** está pedido (#286).

## Requisitos

- **Android 5.0 (API 21) o posterior** ([F2] `build.gradle` L10). Pero en Android 5.1 hay un fallo abierto, «Failure initializing input devices», en los dos juegos ([I] fallout1-ce #73).
- **Arquitecturas:** arm64-v8a, armeabi-v7a, x86 o x86_64 (L17).
- **Gráficos:** OpenGL ES 2.0 ([F2] `AndroidManifest.xml` L9).
- **Páginas de 16 KB:** riesgo (ver arriba).
- **Espacio:**
  - 6 MB del APK;
  - la copia del juego, varios cientos de MB, más los mods;
  - durante la importación, el doble, hasta borrar la copia de origen.

## Issues abiertos que afectan a jugar

- **#450** (2025-01-29): en Android 15, se cierra al arrancar. Pasó en un Pixel 7 Pro con una copia alemana de Steam, y no tiene respuesta.
- **#447:** la imagen se ve mal en los menús y en las escenas.
- **#365:** con una resolución ancha se ve lo que hay fuera del mapa. Según un comentario, el fork `fallout2-ce/fallout2-ce` lo arregla con un ajuste.
- **#394:** se cierra al hablar con Sulik, Marcus o Myron.
- **Ratón:** #153, #345, #112 y #184.
- **Mando:** #144.
- **Mods y sfall:** #166, #375, #398, #469, #494, #510 y #521.
- **#522:** el repositorio ya no se mantiene.
- En total hay 119 issues abiertos.

## Enlaces

- Repositorio: https://github.com/alexbatalov/fallout2-ce
- Instrucciones para Android (README): https://github.com/alexbatalov/fallout2-ce#android
- Configuración (`fallout2.cfg`, `f2_res.ini` y `ddraw.ini`): https://github.com/alexbatalov/fallout2-ce#configuration
- Problemas conocidos: https://github.com/alexbatalov/fallout2-ce/issues
- Comprar el juego: https://www.gog.com/game/fallout_2 · https://store.steampowered.com/app/38410 · https://store.epicgames.com/p/fallout-2
- Forks mantenidos, sin inspeccionar: https://github.com/fallout2-ce/fallout2-ce · https://github.com/cambragol/fission-ce
- No tiene ni Discord ni web propia.

## Qué hace ya el launcher y qué falta

Hará en la primera versión:

- **Instalar y actualizar.** Desde la release, con `asset` `^fallout2-ce-android\.apk$`, comprobando el paquete `com.alexbatalov.fallout2ce` y la firma `293cb4e6…`. El versionCode sube en cada release (2, 3 y 4).
- **Abrir el juego.** La primera vez, la app pide la carpeta.
- **Desinstalar, preguntando antes.** Dice que las partidas se borran y si la última está en GitHub. Si falta, ofrece subirla antes.
- **Enseñar la ficha:** requisitos, pasos, dónde están las partidas y enlaces.

Falta o se puede añadir:

- **Aviso al «borrar datos»** (alta): en los ajustes de Android, borra las partidas igual que desinstalar, y no hay copia de Google que las salve. El launcher solo puede avisar antes de abrirlos desde la ficha («Ajustes de Android»).
- **Explicar el primer arranque** (alta). El selector sale sin explicación y solo una vez. El launcher debe decir, antes de abrir el juego:
  - que hay que elegir la carpeta que tiene `master.dat`;
  - que los mods y `f2_res.ini` van dentro antes;
  - que con mods puede tardar hasta 20 minutos;
  - que, para repetirlo, se borran las partidas.
- **Revisar la carpeta antes de importarla** (media). Con `ACTION_OPEN_DOCUMENT_TREE` sobre la carpeta que el jugador ya copió al móvil, el launcher puede:
  - comprobar que están `master.dat`, `critter.dat`, `patch000.dat` y `data/`;
  - avisar de mayúsculas o de un `fallout2.cfg` con rutas de CD;
  - y, **solo si el jugador lo decide**, escribir ahí un `f2_res.ini` con el ancho calculado para su pantalla (alto 480).

  Motivo: después de importar ya no se puede tocar nada sin borrar las partidas.
- **Abrir los ajustes de la app** (media). Un botón que abra `ACTION_APPLICATION_DETAILS_SETTINGS`, para borrar los datos y repetir la importación, con el aviso de que se pierden las partidas.
- **Ayudar a montar un mod en la carpeta de origen** (baja). Descomprimir un `.zip` que elija el jugador dentro de su carpeta (`data/` o `patchNNN.dat`) antes de importar.
  - Motivo de la prioridad: no hay catálogo de mods con API, y la compatibilidad de los mods grandes con CE es parcial.
- **Android 10 o anterior** (baja). Ahí sí se puede escribir en `Android/data` de otra app: copiar las partidas o poner `f2_res.ini` y mods después de importar. Solo sirve en móviles antiguos.
- **Valorar un fork mantenido** (baja, fuera de esta ficha). Si `fallout2-ce/fallout2-ce` o `fission-ce` sacan una release estable con APK firmado, habría que inspeccionarlos con la misma regla.

No alcanzable:

- **Leer o copiar partidas, o cambiar `fallout2.cfg`, `f2_res.ini` o `ddraw.ini`, después de importar:** desde Android 11, `Android/data/com.alexbatalov.fallout2ce` es inaccesible para otras apps.
- **Pasarle la carpeta directamente:** no acepta VIEW ni SEND, y `ImportActivity` no está exportada.
- **Mando:** el juego no lo tiene.
- **Arreglar las páginas de 16 KB:** habría que recompilar.
- **Logros:** no aplica.
