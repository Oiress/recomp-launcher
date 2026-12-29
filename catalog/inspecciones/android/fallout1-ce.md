# Fallout · Fallout Community Edition (Android)

- Repositorio: alexbatalov/fallout1-ce · Licencia: Sustainable Use License 1.0: uso personal o no comercial, y se puede redistribuir solo gratis ([F] `LICENSE.md`; `README.md` L113–115). GitHub la marca como «NOASSERTION» · Inspeccionado: 2026-12-06
- Última release: v1.1.0 (2024-03-03) · Fichero: `fallout-ce-android.apk` (5.251.181 bytes, 5,0 MiB; GitHub no publica su sha256 porque es anterior a los digests) · `asset`: `^fallout-ce-android\.apk$`. No hace falta `apkInZip` ni `assetArm32`.
- APK: paquete `com.alexbatalov.falloutce` · versión **1.0.0 (versionCode 3) en las dos releases**, v1.0.0 y v1.1.0 ([A]; [F] `os/android/app/build.gradle` L12–13) · SDK mínimo 21 (Android 5.0), objetivo 32 · ABIs arm64-v8a, armeabi-v7a, x86 y x86_64 en el mismo APK · OpenGL ES 2.0 · firma v1 (`META-INF/CERT.RSA`) y v2, certificado SHA-256 `293cb4e650cf7bc27bde72aee8ddafdaedee73e0c3bf6fe4d1a234f026e54412` [A].
  - **Firma estable:** es la misma en v1.0.0 y v1.1.0, y la misma que la de Fallout 2 CE [A]. El proyecto firma con claves fijas para que se pueda actualizar sin problemas ([F] `build.gradle` L29–57).
  - **Versión congelada:** como el versionCode no cambia, el APK no dice si es la v1.0.0 o la v1.1.0. Instalar una encima de otra funciona: el versionCode no baja.
  - **Páginas de 16 KB:** `libfallout-ce.so` va alineada a 4 KB en todas las ABIs [A]. En un móvil con páginas de memoria de 16 KB puede no cargar, salvo que el sistema la abra en modo de compatibilidad. No se ha probado.
  - **Permisos:** solo `WRITE_EXTERNAL_STORAGE` (hasta Android 5.1) y `VIBRATE` ([F] `AndroidManifest.xml` L39 y L47).
  - **Sin datos del juego dentro:** el APK no tiene ningún fichero en `assets/` [A].
- Catálogo público (recomplauncher.com): ficha `fallout1-ce` («fallout1-ce», juego «Fallout 1», `pc`), para Windows, Linux, macOS y Android, versión 1.1.0 y 97.727 descargas. Coinciden paquete, firma, SDK mínimo y ABIs; `android_version` «1.0.0 (3)», con `android_tag` v1.1.0. No tiene etiquetas ni campo `ai` [P].
- Estado del proyecto: el último commit de `main` es del 2025-01-15 y la última release, del 2024-03-03. En Fallout 2 CE, del mismo autor, un issue de 2026 dice que ya no se mantiene ([I] fallout2-ce #522).
- Uso de IA: no hay rastro. Ningún commit tiene coautoría de IA (búsqueda en GitHub de «co-authored-by», «claude», «copilot», «chatgpt» y «openai»).
- Fuentes abreviadas:
  - **[F]**: alexbatalov/fallout1-ce en `v1.1.0` (`a8c37ea`, 2024-03-03). `main` (`0609bcf`, 2025-01-15) no cambia ni `os/android` ni el README. Lo de Android está en `os/android/app/` y el motor, en `src/`;
  - **[A]**: los APK de v1.0.0 y v1.1.0, leídos por rangos (manifiesto, firma, ABIs, `assets/` y cabeceras ELF);
  - **[I]**: issues de GitHub, a 2026-12-06;
  - **[P]**: el catálogo público de recomplauncher.com.
  - «L…» son líneas.

## Qué pone el jugador

- **De su Fallout para Windows (GOG o Steam):** `master.dat`, `critter.dat` y la carpeta `data` ([F] `README.md` L9 y L67).
  - El README pide los nombres en minúsculas (L67 y L85).
  - El motor busca los ficheros sin distinguir mayúsculas ([F] `src/platform_compat.cc` L289), pero mejor seguir el consejo.
- **Versión.** CE reproduce el ejecutable 1.1 (noviembre de 1997). El soporte de idiomas de la 1.2 está pendiente ([F] `README.md` L109), así que lo seguro es una copia en inglés.
  - Hay un issue abierto con la versión alemana de GOG: no encuentra los datos y no guarda ([I] #250).
- **Hashes:** el proyecto no publica ninguno. La app solo mira que existan `master.dat` y `critter.dat`.
- **GOG.** El instalador se llama `setup_fallout_2.1.0.18.exe`. En el PC se saca con `innoextract … -I app` (README L19–25). En el móvil no hay una vía documentada: lo normal es copiar la carpeta de una instalación de Windows.
- **Música.** El motor la busca en `sound\music\` si no se le dice otra cosa ([F] `src/game/gconfig.cc` L100–101).
  - En la copia de GOG está en `DATA/SOUND/MUSIC/`, y su `fallout.cfg` la apunta con barras invertidas. Hay quien se queda sin música en Linux, Mac y Android.
  - El remedio que da la gente: `music_path1=DATA/SOUND/MUSIC/` y `music_path2=DATA/SOUND/MUSIC/` en `fallout.cfg` ([I] #107 y #17; README L87).
  - En Android hay que hacerlo **antes** de importar, en la carpeta de origen. No se ha probado.

## Preparación

- **Antes de abrir el juego.** El jugador copia esos ficheros al móvil, en una carpeta propia, por ejemplo `Download/Fallout` ([F] `README.md` L67).
  - Mejor solo lo necesario: la importación copia la carpeta entera.
  - Desde Android 11, el selector no deja elegir la raíz de Descargas: tiene que ser una subcarpeta.
- **Resolución (opcional, pero recomendable).** Sin `f1_res.ini`, el juego va a 640×480 a pantalla completa ([F] `src/game/game.cc` L146–150). El README recomienda, para móviles, un alto de 480 y el ancho según la proporción de la pantalla: 1067 en una 20:9 (README L89–103).
  - Las claves son `[MAIN]` `SCR_WIDTH` (640 como mínimo), `SCR_HEIGHT` (480 como mínimo), `WINDOWED` y `SCALE_2X` ([F] `src/game/game.cc` L152–178).
  - No hay menú para esto («right now you have to do it manually», README L103).
  - El `f1_res.ini` tiene que estar en la carpeta de origen antes de importar: luego queda en `Android/data`.
- **Primer arranque** ([F] `MainActivity.java` L17–30):
  1. Si en la carpeta de la app no hay `fallout.cfg` y falta `master.dat` o `critter.dat`, la app abre directamente el selector de carpetas de Android (`ACTION_OPEN_DOCUMENT_TREE`), sin ninguna explicación ([F] `ImportActivity.java` L20).
  2. El jugador entra en la carpeta y pulsa «Usar esta carpeta» y luego «Permitir».
  3. Sale «PLEASE STAND BY / Copying files…», sin barra y sin poder cancelar ([F] `ImportActivity.java` L64–72; `res/values/strings.xml` L3–4). Copia la carpeta entera, con subcarpetas y con sus nombres, a la carpeta de la app ([F] `FileUtils.java` L15–55).
  4. Al terminar, arranca el juego solo. Tarda unos 30 segundos (README L71).
- **Si se cancela el selector,** la app se cierra, y en el siguiente arranque vuelve a pedirlo ([F] `ImportActivity.java` L24–42).
- **Si falla la copia de un fichero,** la copia se para ahí, pero el juego arranca igual ([F] `FileUtils.java` L19–21; `ImportActivity.java` L51–53). Lo previsible es un error tipo «Could not find the master datafile» ([F] `src/game/game.cc` L1249).
- **La importación es de un solo uso.** En cuanto el juego crea `fallout.cfg`, al salir o al cambiar opciones ([F] `src/game/game.cc` L424; `src/game/options.cc` L1711), ya no se vuelve a ofrecer.
  - Para repetirla hay que borrar los datos de la app en los ajustes de Android, y eso **borra también las partidas**.
- **Un `fallout.cfg` en la carpeta de origen se copia también.** Si apunta a rutas de un CD (por ejemplo, `D:\`), el juego no encontrará los datos. Conviene revisarlo antes. Se deduce del código: no se ha probado.
- **Lo que no tiene.**
  - No pide «Acceso a todos los archivos».
  - No acepta ficheros de otras apps: el filtro VIEW está comentado ([F] `AndroidManifest.xml` L87–94).
  - `ImportActivity` no está exportada (L97–99): solo la abre la propia app.
- **Después.** Cuando funcione, se puede borrar la copia de `Download/Fallout`: el juego usa la suya.
- **Release y depuración.** Las compilaciones de depuración son otra app, con sus propios datos y partidas; el README pide quedarse con la release (README L65). El launcher instala la release.

## Partidas

- **Dónde.** En `{data}`, es decir, `Android/data/com.alexbatalov.falloutce/files/`. El motor se coloca ahí al arrancar ([F] `src/plib/gnw/winmain.cc` L55–59).

  | Ruta | Qué es | Fuente |
  |---|---|---|
  | `data/SAVEGAME/SLOT01` … `SLOT10` | Las partidas: una carpeta por hueco, dentro de la carpeta de parches `data` | [F] `src/game/loadsave.cc` L351 y L1513–1516; `src/game/gconfig.cc` L59 |
  | `fallout.cfg` | Ajustes y rutas | [F] `src/game/gconfig.h` L9 |
  | `f1_res.ini` | Resolución, si el jugador lo puso | [F] `src/game/game.cc` L154 |
  | `master.dat`, `critter.dat` y el resto de `data/` | La copia del juego | — |

- **Quién llega.** Desde Android 11, ninguna otra app; el launcher, tampoco. Por cable desde un PC suele verse.
- **Copia de Google: en la práctica, no hay.** La app la permite sin reglas (`allowBackup="true"`, [F] `AndroidManifest.xml` L62), así que entraría todo `Android/data/…/files`, con los `.dat`.
  - Eso pasa con mucho del tope de 25 MB por app, y según la documentación de Android entonces no se sube nada. No se ha probado.
- **Desinstalar** borra las partidas y la copia del juego. «Borrar datos», también.

## Mods

- No tiene sistema de mods.
- El motor busca cada fichero primero suelto en `data/` y luego en el `.dat` ([F] `src/plib/db/db.cc` L586–620). Por eso un mod de datos copiado en `data/` antes de importar debería cargarse. No está documentado para CE y no se ha probado.
- Los mods conocidos de Fallout 1 (Fixt y otros) están pensados para el ejecutable original.

## Logros

- No tiene: no hay código de logros.

## Ajustes

- **Menú del juego:** las preferencias originales (dificultad, violencia, subtítulos, brillo, velocidad del texto y del ratón). Se guardan en `fallout.cfg` ([F] `src/game/options.cc` L1711, L1736 y L1807).
- **`fallout.cfg`** ([F] `README.md` L85–87; `src/game/gconfig.cc` L56–101):
  - `[system]`: `master_dat`, `critter_dat`, `master_patches`, `critter_patches` y `language`;
  - `[sound]`: `music_path1` y `music_path2`.
- **`f1_res.ini`:** la resolución (ver «Preparación»).
- **Desde fuera, no.** En Android 11 o posterior, el launcher no puede tocar ninguno: solo antes de importar, en la carpeta de origen.

## Controles

- **Táctil, como un trackpad** ([F] `README.md` L59–63):
  - un dedo mueve el cursor;
  - un toque es clic izquierdo;
  - un toque con dos dedos es clic derecho, que cambia el modo del cursor;
  - arrastrar con dos dedos desplaza la vista, el mapa o las listas.
- **Ratón:** USB o Bluetooth. Hay quejas abiertas ([I] #170).
- **Mando:** no hay. No hay código de mando en el motor; en Fallout 2 CE está pedido ([I] fallout2-ce #144).
- **Por qué el táctil va así.** El motor apaga la traducción táctil ↔ ratón de SDL y usa sus propios gestos ([F] `src/plib/gnw/winmain.cc` L56–57).

## Requisitos

- **Android 5.0 (API 21) o posterior** ([F] `build.gradle` L10). Pero en Android 5.1 hay un fallo abierto, «Failure initializing input devices», en los dos juegos ([I] #73).
- **Arquitecturas:** arm64-v8a, armeabi-v7a, x86 o x86_64 (L17).
- **Gráficos:** OpenGL ES 2.0 ([F] `AndroidManifest.xml` L9).
- **Páginas de 16 KB:** riesgo (ver arriba).
- **Espacio:**
  - 5 MB del APK;
  - la copia del juego, varios cientos de MB;
  - durante la importación, el doble, hasta borrar la copia de origen.

## Issues abiertos que afectan a jugar

- **#69:** en un móvil, el selector del sistema no dejaba entrar en las carpetas ni elegir una. Con el gestor de archivos del sistema desactivado, el juego se cierra al arrancar.
- **#73:** Android 5.1, «Failure initializing input devices».
- **Combate:**
  - #126: se entra en combate pero no se puede atacar;
  - #165: el personaje se mueve solo.
- **#132:** «Tell me about…» parece no funcionar. Hay que cerrar el teclado en vez de pulsar Intro.
- **#169 y #170:** problemas de interfaz y de ratón.
- **Música:** #107 y #17 (ver «Qué pone el jugador»).
- **#250:** la versión alemana de GOG.
- En total hay 108 issues abiertos.

## Enlaces

- Repositorio: https://github.com/alexbatalov/fallout1-ce
- Instrucciones para Android (README): https://github.com/alexbatalov/fallout1-ce#android
- Configuración (`fallout.cfg` y `f1_res.ini`): https://github.com/alexbatalov/fallout1-ce#configuration
- Problemas conocidos: https://github.com/alexbatalov/fallout1-ce/issues
- Comprar el juego: https://www.gog.com/game/fallout · https://store.steampowered.com/app/38400
- No tiene ni Discord ni web propia.

## Qué hace ya el launcher y qué falta

Hará en la primera versión:

- **Instalar y actualizar.**
  - Desde la release, con `asset` `^fallout-ce-android\.apk$`, comprobando el paquete `com.alexbatalov.falloutce` y la firma `293cb4e6…`.
  - Como el APK dice 1.0.0 (3) en todas las releases, **la versión instalada se sabe por la etiqueta que guarde el launcher**, no por el APK.
- **Abrir el juego.** La primera vez, la app pide la carpeta.
- **Desinstalar, preguntando antes.** Dice que las partidas se borran y si la última está en GitHub. Si falta, ofrece subirla antes.
- **Enseñar la ficha:** requisitos, pasos, dónde están las partidas y enlaces.

Falta o se puede añadir:

- **Guardar la etiqueta instalada** (alta). Sin ella, el launcher no sabe si hay actualización: el versionCode es 3 en las dos releases.
  - Si el juego se instaló fuera del launcher, se puede ofrecer «reinstalar la v1.1.0»: la firma es la misma y no se pierden datos.
- **Aviso al «borrar datos»** (alta): en los ajustes de Android, borra las partidas igual que desinstalar, y no hay copia de Google que las salve. El launcher solo puede avisar antes de abrirlos desde la ficha («Ajustes de Android»).
- **Explicar el primer arranque** (alta). El selector sale sin explicación y solo una vez. El launcher debe decir, antes de abrir el juego:
  - que hay que elegir la carpeta que tiene `master.dat`;
  - que tarda;
  - que, para repetirlo, se borran las partidas.
- **Revisar la carpeta antes de importarla** (media). Con `ACTION_OPEN_DOCUMENT_TREE` sobre la carpeta que el jugador ya copió al móvil, el launcher puede:
  - comprobar que están `master.dat`, `critter.dat` y `data/`;
  - avisar de mayúsculas, de un `fallout.cfg` con rutas de CD o de la música en `DATA/SOUND/MUSIC`;
  - y, **solo si el jugador lo decide**, escribir ahí un `f1_res.ini` con el ancho calculado para su pantalla (alto 480) y corregir `music_path1` y `music_path2`.

  Motivo: después de importar ya no se puede tocar nada sin borrar las partidas.
- **Abrir los ajustes de la app** (media). Un botón que abra `ACTION_APPLICATION_DETAILS_SETTINGS`, para borrar los datos y repetir la importación, con el aviso de que se pierden las partidas.
- **Android 10 o anterior** (baja). Ahí sí se puede escribir en `Android/data` de otra app: copiar las partidas o poner `f1_res.ini` después de importar. Solo sirve en móviles antiguos.

No alcanzable:

- **Leer o copiar partidas, o cambiar `fallout.cfg` o `f1_res.ini`, después de importar:** desde Android 11, `Android/data/com.alexbatalov.falloutce` es inaccesible para otras apps.
- **Pasarle la carpeta directamente:** no acepta VIEW ni SEND, y `ImportActivity` no está exportada.
- **Mando:** el juego no lo tiene.
- **Arreglar las páginas de 16 KB:** habría que recompilar.
- **Logros:** no aplica.
