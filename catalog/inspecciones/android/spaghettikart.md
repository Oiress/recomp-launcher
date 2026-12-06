# Mario Kart 64 · SpaghettiKart (Android)

- Repositorio: izzy2lost/SpaghettiKart (port Android de HarbourMasters/SpaghettiKart) · Licencia: ninguna declarada, tampoco en el oficial · Inspeccionado: 2026-12-06
- Última release: 2.0.0 (2026-08-03) · Fichero: `app-release.apk` (32,6 MB, sha256 `530beca60c7d55a901e621ddfcbaf8ba32d87b88a718b6d7793fb9ee03f9d4e2`) · `asset`: `\.apk$`
  - Cada release trae un único fichero, el APK, y el nombre cambia: `SpaghettiKart-v1.0.0-release.apk` en v1.0.0 y `app-release.apk` en 2.0.0 ([R]). Por eso la expresión solo mira la extensión.
- APK: paquete `com.izzy.kart` · versión 2.0.0 (versionCode 7) · SDK mínimo 24 (Android 7), objetivo 36 · ABIs arm64-v8a y armeabi-v7a · OpenGL ES 3.0 · firma SHA-256 `062c9556cb5e493d73a29fd21157cf2deca4296fea7c283bf501202d8762a798` ([APK]; [F] `android/app/build.gradle.kts` L42–49).
  - **La firma cambió entre las dos releases.** v1.0.0 va firmada con `3d506bf10f9d5ee43398f7c8bddb86b3682a69dee9cb239013d7cb59a064b472` (clave de agosto de 2025) y 2.0.0 con otra clave creada el mismo día de la release ([APK]). El commit de ese día rehace la firma («Read release signing from key.properties…», `04fbcfd9`) ([F]).
    - Quien tenga v1.0.0 no puede actualizar encima: hay que desinstalar.
    - Con dos releases no se puede saber si la clave nueva va a durar. Es un riesgo.
  - **Las dos llevan versionCode 7** ([APK]; [F] `build.gradle.kts` L45). El launcher tiene que saber que hay versión nueva por la etiqueta (o por el SHA-256 del fichero), no por el versionCode.
  - Las dos son claves propias del autor, no de depuración ([APK]).
  - Permisos: solo `VIBRATE`. No pide almacenamiento ni `INTERNET`; `allowBackup="false"` ([F] `android/app/src/main/AndroidManifest.xml` L35 y L45).
  - **No acepta ficheros de otras apps** (ningún `VIEW` ni `SEND`) ([APK]).
- **De qué código sale.** De la rama `main` del fork en `9253aad` (2026-08-02): 137 commits por delante y 12 por detrás del `main` oficial, con base del 2026-08-02 ([F] frente a [O]). Es más nuevo que la última release oficial, 1.0.0 (2026-02-25). El oficial no publica APK: solo Windows, Linux, macOS y Switch ([O]).
  - **No hay otro candidato** con APK publicado. El fork tiene los **issues desactivados**: no hay sitio público para avisar de fallos de Android.
- Catálogo público (recomplauncher.com): ficha `spaghettikart-2` «Mario Kart 64» (n64), solo Android, versión 2.0.0, 71.341 descargas. Coinciden paquete, firma, SDK mínimo y ABIs. Sin `tags`; `ai: {uses: [code], by: store}` ([CAT]). La ficha del oficial (`spaghettikart`) también lleva `ai: code`.
- **Datos del juego dentro del APK: no.** Lleva `config.yml`, `yamls/` (las recetas de Torch), `meta/`, `mods/` y `spaghetti.o2r` (2,6 MB) ([APK]). `spaghetti.o2r` es del proyecto: shaders, la intro «Powered by libultraship», las piezas del editor de circuitos y el circuito propio «harbour» ([APK]). `mk64.o2r` se genera en el móvil con la ROM del jugador.
- **Uso de IA:** 9 de los commits Android de izzy2lost llevan «Co-authored-by: Claude», entre ellos el que rehace la app en Kotlin con la extracción en el móvil (`a64d42af`). También algunos del oficial ([F]). El catálogo público lo marca (`ai: code`).
- Fuentes abreviadas:
  - **[F]** izzy2lost/SpaghettiKart en `9253aad` (= 2.0.0). **[K]** su carpeta `android/app/src/main/java/com/izzy/kart/` (Kotlin).
  - **[README]** el README del fork. **[R]** notas de las releases.
  - **[APK]** lectura por rangos de los APK de v1.0.0 y 2.0.0, y de `spaghetti.o2r`.
  - **[O]** HarbourMasters/SpaghettiKart (oficial).
  - **[CAT]** catálogo público de recomplauncher.com (`pc-catalog-web.json`). «L…» son líneas.

## Qué pone el jugador

- **ROM de N64 de Mario Kart 64 de EE. UU., en `.z64`.** Es la única que admite: SHA-1 `579c48e211ae952530ffc8738709f078d5dd215e` ([README] L16; [K] `GameAssets.kt` L29–30).
- **Se comprueba el SHA-1 del fichero tal cual** ([K] `LauncherActivity.kt` L127–133). Un `.n64` no pasa; el README remite a una web para convertirlo ([README] L18–20). Un `.zip` tampoco.

## Preparación

Todo lo hace una pantalla propia antes del juego, `LauncherActivity` ([README] L42–46):

1. **Desempaquetar** las recetas, `config.yml` y `spaghetti.o2r` a `Android/data/com.izzy.kart/files/` ([K] `GameAssets.kt` L61–104).
2. **La ROM.** Selector del sistema (`OpenDocument`) ([K] `LauncherActivity.kt` L36). Copia el fichero, comprueba el SHA-1 y lo guarda como `baserom.us.z64` en la carpeta de la app (L110–151). El texto de ayuda: «Select your own Mario Kart 64 (USA) .z64 ROM. It is verified, kept in this app's…» (L191–195).
3. **Conversión.** Torch genera `mk64.o2r` en el móvil; el código habla de «a minute or more on older hardware» ([K] `GameAssets.kt` L105–108).
4. **El juego arranca solo** al terminar.
- No necesita «Acceso a todos los archivos» ni ningún permiso. La ROM se queda guardada en la app: al actualizar no hay que volver a elegirla.

## Partidas

- **Carpeta:** `{data}`, es decir `Android/data/com.izzy.kart/files/`, directamente en la raíz ([K] `SaveStore.kt` L14–24):
  - `default.sav`: la EEPROM de 512 bytes con récords, fantasmas y ajustes;
  - `controllerPak_header.sav` y `controllerPak_file_N.sav`: el Controller Pak.
- **Otras apps no llegan** desde Android 11. **Al desinstalar se borran** (y con la firma cambiada entre releases, desinstalar es obligatorio).
- **Exportar e importar desde el juego:** botón **Mods** del mando táctil → **Saves** ([K] `MainActivity.kt` L161–162; `ModsActivity.kt` L112). Exporta una o todas en `spaghettikart-saves.zip` donde elija el jugador, e importa ese zip o un `.sav` ([K] `SaveStore.kt` L30, L52–74 y L79–123).

## Mods

- **Carpeta `{data}/mods/`**: `.o2r`, `.zip` sin comprimir o carpetas sueltas. **Los `.otr` no valen** ([README] L46 y L77–83; [K] `ModStore.kt` L13–28).
- **Gestor dentro de la app:** botón **Mods** → importar ficheros o una carpeta, ordenar, encender o apagar, exportar y reiniciar el juego ([K] `ModsActivity.kt` L37–60 y L110–138). Funciona igual que el de Ghostship (prefijo `NNN_` y `.disabled`).
- Formato `mods.toml` para describir un mod, y circuitos, personajes y texturas propias ([F] `docs/mods-toml.md`, `docs/modding.md`, `docs/textures-pack.md`).
- **Comunidad:** GameBanana tiene una sección oficial, «Spaghetti Hub» ([README] L79): https://gamebanana.com/games/22970. Documentación: https://harbourmasters.github.io/SpaghettiKart/.

## Logros

- No tiene ([F]: no hay ningún sistema de logros; `Trophy.cpp` es el trofeo de las copas).

## Ajustes

- **Fichero:** `{data}/spaghettify.cfg.json` ([F] `src/port/Engine.cpp` L86).
- **Menú:** el de SpaghettiKart; en Android se abre con el botón **Menu** del mando táctil, que manda «Escape» ([K] `MainActivity.kt` L213–230). Mientras está abierto, los controles táctiles dejan de mandar pulsaciones al juego para que los toques lleguen al menú.
- **Gráficos:** OpenGL ES 3.0.
- El juego va siempre en horizontal (`sensorLandscape`) ([F] `AndroidManifest.xml` L72).

## Controles

- Mando táctil propio: stick, A, B, X, Y, LB, RB, Z, cruceta, Start y Back, más los botones **Menu**, **Mods** y uno para ocultar los controles ([F] `android/app/src/main/res/layout/touchcontrol_overlay.xml`).
- Mando físico por SDL; asignación por defecto en [README] L57–60.

## Requisitos

- Android 7 o más nuevo, OpenGL ES 3.0. Sirve en 64 bits (arm64-v8a) **y en 32 bits** (armeabi-v7a) ([APK]).
- Espacio: 33 MB del APK, unos 11 MB de ficheros de apoyo, la copia de la ROM (12 MB) y `mk64.o2r`.

## Problemas conocidos

- No hay issues públicos: están desactivados en el fork. El oficial no da soporte a Android.
- El README del fork es el del oficial con un apartado Android añadido ([README] L42–46). No avisa del cambio de firma.

## Enlaces

- Repositorio: https://github.com/izzy2lost/SpaghettiKart
- Releases: https://github.com/izzy2lost/SpaghettiKart/releases
- Proyecto original: https://github.com/HarbourMasters/SpaghettiKart
- Web y documentación: https://harbourmasters.github.io/SpaghettiKart/
- Mods: https://gamebanana.com/games/22970
- Discord de HarbourMasters: https://discord.com/invite/harbourmasters (el del README, `discord.com/invite/shipofharkinian`, ya no es válido)

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión de la app:

- **Instalar y actualizar** el APK comprobando el paquete `com.izzy.kart` y el SHA-256 que publica GitHub. La firma `062c9556…` **no se fija en el catálogo**: cambió entre sus dos releases (la segunda clave se creó el mismo día), así que no se puede dar por estable. El aviso va en `notes`.
  - **Versión:** por etiqueta de la release (o SHA-256 del fichero), no por versionCode, que no ha subido entre v1.0.0 y 2.0.0.
  - **Si el instalado lleva otra firma** (la de v1.0.0, o una futura): no instalar encima. Explicar que hay que exportar las partidas desde el juego (Mods → Saves), desinstalar, instalar e importarlas, y que habrá que elegir otra vez la ROM.
- **Abrir y desinstalar.** Al desinstalar, avisar de que se borran partidas, récords, fantasmas, mods y la copia de la ROM.
- **Enseñar** los requisitos (también 32 bits), los pasos (ROM de EE. UU. en `.z64`), dónde están las partidas, cómo exportarlas y los enlaces (GameBanana incluido).

Alcanzable después:

- **Copia de las partidas a través del juego** (prioridad alta). Igual que en Ghostship: el jugador exporta `spaghettikart-saves.zip` a una carpeta compartida que el launcher tiene con SAF, y el launcher lo sube al repositorio privado. Para restaurar, al revés, importándolo desde **Saves**.
- **Mods de GameBanana** (prioridad baja). El launcher no puede escribir en `mods/`, pero podría dejar un mod que elija el jugador en una carpeta compartida para que lo importe desde **Mods → Import mod**. Siempre como acción suya.

No alcanzable:

- **Nada de `Android/data/com.izzy.kart`** desde Android 11, ni con SAF.
- **Pasarle la ROM, un mod o una partida a la app:** no acepta `VIEW` ni `SEND`.
- **Logros:** el juego no tiene.

## Fuentes

- Fork: https://github.com/izzy2lost/SpaghettiKart/tree/9253aad8
  - `android/app/build.gradle.kts`, `android/app/src/main/AndroidManifest.xml` y `android/app/src/main/res/layout/touchcontrol_overlay.xml`;
  - `android/app/src/main/java/com/izzy/kart/`: `LauncherActivity.kt`, `GameAssets.kt`, `MainActivity.kt`, `ModsActivity.kt`, `ModStore.kt` y `SaveStore.kt`;
  - `src/port/Engine.cpp`, `README.md`, `docs/mods-toml.md`, `docs/modding.md` y `docs/textures-pack.md`.
- Releases v1.0.0 y 2.0.0, con sus APK leídos por rangos (manifiesto, firma y certificado).
- Historial: commits de `main` (`04fbcfd9`, `a64d42af` y los demás de la parte Android) y comparación con el `main` oficial.
- Oficial: https://github.com/HarbourMasters/SpaghettiKart (releases y README).
- GameBanana y la web de documentación (responden). Invitaciones de Discord comprobadas con la API pública de invitaciones.
- Catálogo público: fichas `spaghettikart-2` y `spaghettikart` de recomplauncher.com (imágenes comprobadas, responden).
