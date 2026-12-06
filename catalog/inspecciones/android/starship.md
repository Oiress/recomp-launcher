# Star Fox 64 · Starship (Android)

- Repositorio: izzy2lost/Starship (port Android de HarbourMasters/Starship) · Licencia: CC0-1.0, como el oficial · Inspeccionado: 2026-12-06
- Última release: v2.0.0 (2026-08-04) · Fichero: `starship-v2.0.0.apk` (23,1 MB, sha256 `092818cc7f3a6bef4207f1403db601b6ebd875a6e775b0f6a657df364fc985df`) · `asset`: `^starship-.*\.apk$`
  - La release trae también `checksums.txt`, con el mismo SHA-256 que da GitHub ([R]). La expresión lo deja fuera.
  - Mismo esquema de nombre en v1.0.0 (`starship-v1.0.0.apk`) ([R]).
- APK: paquete `com.starship.android` · versión 2.0.0 (versionCode 8) · SDK mínimo 24 (Android 7), objetivo 36 · ABIs arm64-v8a y armeabi-v7a · OpenGL ES 3.0 · firma SHA-256 `2c4df788694d3b60b078e6b87e459ed6a0322a8c05638d3eddd34531bea57fc7` ([APK]; [F] `android/app/build.gradle.kts` L136–147).
  - **Firma estable** en las dos releases (v1.0.0 y v2.0.0). Es una clave propia del autor, de agosto de 2025 y válida hasta 2052; no es de depuración ([APK]). Con solo dos releases, la estabilidad está poco probada.
  - El versionCode sube (7 → 8). Sale de una propiedad de la compilación, con 7 por defecto ([F] `build.gradle.kts` L143–144).
  - Si en la compilación no hay clave, firma con la de depuración ([F] `build.gradle.kts` L30 y L204). Hasta ahora no ha pasado.
  - Permisos: solo `VIBRATE`. No pide almacenamiento ni `INTERNET`; `allowBackup="false"` ([F] `android/app/src/main/AndroidManifest.xml` L35 y L46).
  - **No acepta ficheros de otras apps** (ningún `VIEW` ni `SEND`) ([APK]).
- **De qué código sale.** La etiqueta `v2.0.0` del fork es la heredada del oficial: apunta al commit `cb19785b` de mayo de 2025 y no tiene nada de Android. El APK se compiló desde la rama `android-upstream-sync` (`e38d373`, 2026-08-04), que va 111 commits por delante y 3 por detrás del `main` oficial (base del 2026-06-15) ([F] frente a [O]). Es más nuevo que la última release oficial, v2.0.0 (2025-05-25).
  - El oficial no publica APK: solo Windows, Linux y Switch ([O]). **No hay otro candidato.** El fork tiene los **issues desactivados**.
- Catálogo público (recomplauncher.com): ficha `starship-2` «Star Fox 64» (n64), solo Android, versión 2.0.0, 8.819 descargas. Coinciden paquete, firma, SDK mínimo y ABIs. Sin `tags` y sin campo `ai` ([CAT]).
- **Datos del juego dentro del APK: no.** `assets/gamedata.zip` lleva `config.yml`, las recetas YAML de Torch (103 ficheros) y `starship.o2r` (10 KB: flechas del HUD y shaders, del propio proyecto) ([APK]). `sf64.o2r` se genera en el móvil con la ROM del jugador.
- **Uso de IA:** los 4 commits Android de izzy2lost en la rama de la release llevan «Co-authored-by: Claude» (`dc4faf41`, `675f007c`, `75c16beb`, `e38d373d`), entre ellos el que genera `sf64.o2r` en el móvil ([F]). El catálogo público no pone `ai` en esta ficha.
- Fuentes abreviadas:
  - **[F]** izzy2lost/Starship, rama `android-upstream-sync` en `e38d373` (= v2.0.0). **[K]** su carpeta `android/app/src/main/java/com/starship/android/` (Kotlin). **[V1]** el `MainActivity.java` de la v1.0.0.
  - **[README]** el README del fork. **[R]** releases v1.0.0 y v2.0.0.
  - **[APK]** lectura por rangos de los APK de v1.0.0 y v2.0.0, y de `gamedata.zip`.
  - **[O]** HarbourMasters/Starship (oficial).
  - **[CAT]** catálogo público de recomplauncher.com (`pc-catalog-web.json`). «L…» son líneas.

## Qué pone el jugador

- **ROM de N64 de Star Fox 64 de EE. UU.**, versión 1.0 o 1.1, **en `.z64`**. Valen cuatro SHA-1 ([K] `GameAssets.kt` L37–51; [README] L20–24):
  - 1.1: `09f0d105f476b00efa5303a3ebc42e60a7753b7a`, o la descomprimida `f7475fb11e7e6830f82883412638e8390791ab87`;
  - 1.0: `d8b1088520f7c5f81433292a9258c1184afa1457`, o la descomprimida `63b69f0ef36306257481afc250f9bc304c7162b2`.
- **Se comprueba el SHA-1 del fichero tal cual** ([K] `LauncherActivity.kt` L128–135). Un `.n64` no pasa; el README remite a una web para convertirlo ([README] L30–31).
- Las ROM japonesa, europea y china no valen aquí: no dan el juego base, solo las voces en otro idioma (ver «Mods») ([K] `GameAssets.kt` L38–44).

## Preparación

Todo lo hace una pantalla propia antes del juego, `LauncherActivity`:

1. **Desempaquetar** las recetas, `config.yml` y `starship.o2r` a `Android/data/com.starship.android/files/` ([K] `GameAssets.kt` L78–142).
2. **La ROM.** Selector del sistema (`OpenDocument`) ([K] `LauncherActivity.kt` L36). Copia el fichero, comprueba el SHA-1 y lo guarda como `baserom.us.rev1.z64`, sea la revisión que sea (L111–154; `GameAssets.kt` L31–35). El texto de ayuda: «Select your own Star Fox 64 (US) .z64 ROM…» (`LauncherActivity.kt` L203–207).
3. **Conversión.** Torch genera `sf64.o2r` en el móvil; el código habla de «a minute or more on older hardware» ([K] `GameAssets.kt` L144–149).
4. **El juego arranca solo** al terminar.
- No necesita ningún permiso. La ROM se queda guardada en la app: al actualizar no hay que volver a elegirla.
- **v1.0.0 funcionaba distinto:** no convertía la ROM. Pedía un `sf64.o2r` hecho con Torch en otra parte y una carpeta elegida con SAF, y lo guardaba todo en la memoria interna de la app (`/data/data/com.starship.android/files`) ([V1] L59–66 y L185–236).

## Partidas

- **Carpeta:** `{data}`, es decir `Android/data/com.starship.android/files/`. Star Fox 64 solo guarda en la EEPROM: un único `default.sav` de 512 bytes con medallas, récords y ajustes ([K] `SaveStore.kt` L14–23).
- **Otras apps no llegan** desde Android 11. **Al desinstalar se borra.**
- **Exportar e importar desde el juego:** botón **Mods** del mando táctil → **Saves** ([K] `MainActivity.kt` L162–163; `ModsActivity.kt` L112). Exporta en `starship-saves.zip` donde elija el jugador e importa ese zip o un `.sav` ([K] `SaveStore.kt` L29, L52 y L72).
- **De v1.0.0 a v2.0.0:** la v1 guardaba en la memoria interna ([V1] L59–66) y la v2 en `Android/data`, sin código que mueva nada ([K]). Lo más probable es que, al actualizar, la partida de la v1 no aparezca. No se ha comprobado en un móvil.

## Mods

- **Carpeta `{data}/mods/`**: `.o2r`, `.otr`, `.zip` y carpetas sueltas ([README] L70–75; [K] `ModStore.kt` L13–28).
- **Gestor dentro de la app:** botón **Mods** → importar ficheros o una carpeta, ordenar, encender o apagar, exportar y reiniciar el juego ([K] `ModsActivity.kt` L37–60 y L110–140). Funciona igual que el de Ghostship.
- **Voces en otro idioma:** Starship puede poner las voces japonesas o europeas (Lylat) encima del juego de EE. UU. Se sacan de esas ROM y van como mod (`mods/sf64jp.o2r` y parecidos) ([README] L26–28; [K] `GameAssets.kt` L38–44). En el móvil no se pueden generar, porque la app solo acepta ROM de EE. UU. Habría que hacerlas en PC e importarlas (no comprobado).
- Herramientas: retro; fast64 todavía no sirve para Star Fox 64 ([README] L73–75). Comunidad: el Discord de HarbourMasters.

## Logros

- No tiene ([F]: no hay ningún sistema de logros en el código).

## Ajustes

- **Fichero:** `{data}/starship.cfg.json` ([F] `src/port/Engine.cpp` L69).
- **Menú:** la barra de menú de Starship, que en PC sale con F1. En Android, el botón **Menu** del mando táctil manda F1 ([K] `MainActivity.kt` L262–286). Mientras está abierta, los controles táctiles dejan de mandar pulsaciones al juego.
- **Gráficos:** OpenGL ES 3.0. Siempre en horizontal (`sensorLandscape`) ([F] `AndroidManifest.xml` L79).

## Controles

- Mando táctil propio: stick, A, B, X, Y, LB, RB, Z, cruceta, Start y Back, más **Menu**, **Mods** y un botón para ocultarlos ([F] `android/app/src/main/res/layout/touchcontrol_overlay.xml` L61–234).
- Mando físico por SDL.

## Requisitos

- Android 7 o más nuevo, OpenGL ES 3.0. Sirve en 64 bits (arm64-v8a) **y en 32 bits** (armeabi-v7a) ([APK]).
- Espacio: 23 MB del APK, menos de 1 MB de recetas, la copia de la ROM (12 MB) y `sf64.o2r`.

## Problemas conocidos

- No hay issues públicos: están desactivados en el fork. El oficial no da soporte a Android.
- El README del fork es el del oficial y no tiene apartado de Android.
- Las partidas de v1.0.0 seguramente no pasan a v2.0.0 (ver «Partidas»).

## Enlaces

- Repositorio: https://github.com/izzy2lost/Starship
- Releases: https://github.com/izzy2lost/Starship/releases
- Proyecto original: https://github.com/HarbourMasters/Starship
- Discord de HarbourMasters: https://discord.com/invite/harbourmasters (el del README, `discord.com/invite/shipofharkinian`, ya no es válido)

## Qué hace ya el launcher y qué falta

Lo que hará la primera versión de la app:

- **Instalar y actualizar** el APK comprobando el paquete `com.starship.android` y la firma `2c4df788…`. El versionCode sube, pero conviene comparar también por etiqueta.
- **Abrir y desinstalar.** Al desinstalar, avisar de que se borran la partida (medallas y récords), los mods y la copia de la ROM, y de que antes se puede exportar desde el juego (Mods → Saves).
- **Enseñar** los requisitos (también 32 bits), los pasos (ROM de EE. UU. 1.0 o 1.1 en `.z64`), dónde está la partida, cómo exportarla y los enlaces.
- **Avisar** a quien venga de v1.0.0 de que su partida vieja seguramente no aparece.

Alcanzable después:

- **Copia de la partida a través del juego** (prioridad alta). Igual que en Ghostship: el jugador exporta `starship-saves.zip` a una carpeta compartida que el launcher tiene con SAF, y el launcher lo sube al repositorio privado. Para restaurar, al revés.
- **Mods** (prioridad baja). Dejar un mod que elija el jugador (por ejemplo, unas voces hechas en PC) en una carpeta compartida para que lo importe desde **Mods → Import mod**. Siempre como acción suya.

No alcanzable:

- **Nada de `Android/data/com.starship.android`** desde Android 11, ni con SAF.
- **Pasarle la ROM, un mod o una partida a la app:** no acepta `VIEW` ni `SEND`.
- **Logros:** el juego no tiene.

## Fuentes

- Fork: https://github.com/izzy2lost/Starship/tree/e38d373d
  - `android/app/build.gradle.kts`, `android/app/src/main/AndroidManifest.xml` y `android/app/src/main/res/layout/touchcontrol_overlay.xml`;
  - `android/app/src/main/java/com/starship/android/`: `LauncherActivity.kt`, `GameAssets.kt`, `MainActivity.kt`, `ModsActivity.kt`, `ModStore.kt` y `SaveStore.kt`;
  - `src/port/Engine.cpp` y `README.md`.
- v1.0.0: `MainActivity.java` de esa versión.
- Releases v1.0.0 y v2.0.0 (con `checksums.txt`), con sus APK leídos por rangos (manifiesto, firma y certificado).
- Historial: commits de `android-upstream-sync` y comparación con el `main` oficial; la etiqueta `v2.0.0`.
- Oficial: https://github.com/HarbourMasters/Starship (releases y README).
- Invitaciones de Discord comprobadas con la API pública de invitaciones.
- Catálogo público: fichas `starship-2` y `starship` de recomplauncher.com (imágenes comprobadas, responden).
