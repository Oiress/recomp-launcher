# Jak and Daxter · Precursor (Android)

- Repositorio: thebardockgames/Precursor · Licencia: ISC, la de OpenGOAL («© OpenGOAL Team»); lo de `third-party/` conserva la suya ([R] `README.md` L125–126) · Inspeccionado: 2026-12-06
- Última release: v0.2.1-beta (2026-10-25) · Fichero: `Precursor-0.2.1-beta.apk` (51 488 183 bytes, sha256 `4f64c5a124f8dff03549deabe95f8a0680ae178e0a5d4609e696fcad7f792a26`) · `asset`: `^Precursor-[0-9][0-9.]*(-(alpha|beta|rc)([.][0-9]+)?)?[.]apk$`
  - 3 releases, las 3 con APK y ninguna marcada como preliminar: v0.1.0-beta y v0.2.0-beta (2026-10-22) y v0.2.1-beta. Un solo fichero por release, sin zip, sin variante de 32 bits y sin x86_64 [G].
  - La expresión cubre los 3 nombres. Deja fuera los APK con «dev» en el nombre, que el propio actualizador de la app también descarta ([R] `Versions.java` L84).
- APK: paquete `io.github.thebardockgames.precursor` · versión 0.2.1-beta (versionCode 20140) · SDK mínimo 28 (Android 9), objetivo 35 · ABIs arm64-v8a · OpenGL ES 3.2 · firma SHA-256 `88f5391fcd3f9ae97d9ecdfc05d552612dd3fbe5fcbe0fa2fc6e4638b005d806` (esquema v2) [APK].
  - **Firma estable**: la misma en v0.2.1-beta, v0.2.0-beta y v0.1.0-beta [APK]. Es una clave propia del autor (`O=thebardockgames, CN=Precursor unofficial powered by OpenGOAL`, válida hasta 2126), que vive fuera del repositorio ([A] `build.gradle` L54–63).
  - Las compilaciones de desarrollo anteriores a v0.1.0-beta iban firmadas con otra clave y había que desinstalarlas ([G] notas de v0.1.0-beta). No afecta a nada publicado en Releases.
  - **`versionCode`** sale de la versión: `((mayor·100 + menor)·100 + parche)·100 + etapa`, con alpha 20+N, beta 40+N, rc 60+N y final 99 ([A] `build.gradle` L33–45). Así que siempre sube: 1 (v0.1.0-beta, anterior a la fórmula), 20040 y 20140 [APK].
- Catálogo público (recomplauncher.com): ficha `precursor`, «Precursor» (juego «Jak and Daxter: The Precursor Legacy», ps2; solo android), versión 0.2.1-beta.
  - Coinciden paquete, firma, SDK mínimo, ABI y etiqueta (`android_tag` v0.2.1-beta, versionCode 20140). No trae `android_saves` ni etiquetas.
  - `ai`: `{"uses":["code"],"by":"store"}` [P].
- IA: el README lo dice claro. Claude, a través de Claude Code, escribe y revisa «buena parte del código, los diagnósticos y la documentación del port», dirigido y probado en móviles por el autor. Los commits llevan «(AI-assisted)» ([R] `README.md` L208–215 y L131–132).
- Mantenimiento: el último commit y la última release son del 2026-10-25, y ese día el autor cerró sus últimos issues. Desde entonces no ha contestado a ninguno: los 12 abiertos no tienen respuesta suya [G].
- Fuentes abreviadas:
  - **[R]** Precursor en `v0.2.1-beta` (`8c6f2c6`, que es también `master`). Las clases Java están en `scripts/android-port/apk/app/src/main/java/com/opengoalandroid/jak1/`; se citan solo por su nombre.
  - **[A]** la app Android, `scripts/android-port/apk/app/` de [R] (`build.gradle`, `src/main/AndroidManifest.xml`, `jni/`, `src/main/res/values-es/strings.xml`).
  - **[OG]** el código de OpenGOAL que trae [R] tal cual: `decompiler/extractor/`, `common/util/FileUtil.cpp`, `game/kernel/common/kmemcard.cpp`.
  - **[APK]** los APK de las 3 releases, leídos por rangos sin descargarlos enteros: manifiesto, firma, certificado y lista de ficheros.
  - **[G]** GitHub: releases, issues y comentarios con `gh api`, a 2026-12-06.
  - **[P]** catálogo público, `https://recomplauncher.com/pc-catalog-web.json`.
  - «L…» son líneas.

## Qué pone el jugador

- **La ISO de su disco de PS2** de uno de los tres juegos. Las versiones de PS3, PS4 y PS5 no sirven ([R] `README.md` L134–137; [A] `strings.xml` L41).
- **Ediciones admitidas**: las de la base de datos del extractor de OpenGOAL ([OG] `decompiler/extractor/extractor_util.cpp` L38–165):

  | Juego | Serie del ejecutable | Edición |
  |---|---|---|
  | Jak and Daxter: The Precursor Legacy | SCUS-97124 | EE. UU., etiqueta negra y su revisión (dos ejecutables) |
  | | SCES-50361 | Europa |
  | | SCPS-15021 | Japón |
  | | SCPS-56003 | Corea |
  | Jak II | SCUS-97265 | EE. UU., v1 y v2 |
  | | SCES-51608 | Europa («Renegade») |
  | | SCPS-15057 | Japón |
  | | SCKA-20010 | Corea |
  | Jak 3 | SCUS-97330 y SCUS-97516 | EE. UU. y Greatest Hits |
  | | SCES-52460 | Europa |
  | | SCKA-20040 | Corea |

  - Jak 3 de Japón no está en la lista, aunque la ayuda de la app hable de «NTSC, PAL y NTSC-J» en general ([A] `strings.xml` L41).
- **Cómo la reconoce**, en dos pasos:
  1. Antes de copiar nada lee solo el directorio de la ISO y su ejecutable (`XXXX_NNN.NN`). Busca la serie en la tabla y comprueba el XXH64 del ejecutable. Si la ISO es de otro juego de la trilogía, lo dice: «Esta ISO es de Jak II, pero seleccionaste Jak 1» ([A] `jni/iso_probe.h` L12–53).
  2. Tras extraerla comprueba el número de ficheros y un hash del contenido entero. Una ISO modificada falla con «La verificación de la ISO falló» ([A] `jni/installer.cpp` L84–96; [OG] `decompiler/extractor/main.cpp` L35–107).
  - No da hashes de la ISO entera que el launcher pueda comprobar: los de la tabla son XXH64 del ejecutable y del contenido extraído.
- **Formato**: imagen ISO 9660 de sectores de 2048 bytes y de más de 1 GB ([OG] `extractor_util.cpp` L278–294). No valen `.bin` en bruto, `.chd`, `.cso` ni comprimidos: salen «El archivo elegido no es una imagen ISO de PS2» o «La ISO está incompleta o no es válida» ([A] `strings.xml` L324 y L335; `InstallService.java` L107–115).
- **Tamaños que da la app** ([R] `LauncherActivity.java` L36): Jak 1, 1,46 GB; Jak II, 4,41 GB; Jak 3, 4,52 GB.

## Preparación

Todo ocurre en el móvil: **no hace falta un PC** ([R] `README.md` L47–49; [G] notas de v0.1.0-beta, «No hace falta una PC»).

1. **Elegir el juego y la ISO.** El inicio guiado pregunta qué juego tienes y abre el selector de Android (`ACTION_OPEN_DOCUMENT`, `*/*`, con permiso de lectura persistente) ([R] `LauncherActivity.java` L1002–1016).
   - Antes pide el permiso de notificaciones en Android 13 o posterior, para enseñar el avance y el botón de cancelar.
   - Cada juego se añade aparte, con su propia ISO («＋ Agregar ISO de …», [A] `strings.xml` L91).
2. **Espacio.** La app pide unas tres veces el tamaño de la ISO más 3 GB ([R] `LauncherActivity.java` L326–327 y L810; `InstallService.java` L194):
   - unos 8 GB para Jak 1 y 17 GB para Jak II o Jak 3;
   - si no conoce el tamaño (algunos proveedores en la nube), pide 20 GB.
3. **Preparar.** Lo hace un servicio en primer plano, en su propio proceso (`:installer`), con notificación y botón de cancelar ([A] `AndroidManifest.xml` L102–105; [R] `InstallService.java` L36–70):
   - desempaqueta las herramientas (`assets/toolchain.zip`) en `{internal}/tools/<sha256>/`, una vez por versión de la app (L155–180);
   - copia la ISO a `{internal}/install-work/input.iso`, con barra en MB (L190–217 y L249);
   - la extrae y la verifica, borra la copia, convierte escenarios, texturas y audio y compila el código del juego para ARM64 con `goalc` ([A] `jni/installer.cpp` L76–121);
   - deja el juego en `{internal}/library/<juego>-<uuid>/` y borra lo intermedio: `iso_data` (salvo `buildinfo.json`), `decompiler_out` y `out/<juego>/obj` ([R] `InstallService.java` L255–266; `LauncherStore.java` L97–116).
   - La ISO original no se toca, y al acabar suelta el permiso sobre ella (L275).
4. **Duración.** La app solo dice «varios minutos» y que puedes salir: avisa al terminar ([A] `strings.xml` L48; [G] notas de v0.1.0-beta). No da cifras por juego ni por móvil.
   - Retiene la CPU hasta 6 horas (`WAKE_LOCK`). Si Android corta el servicio por tiempo, sale «Android detuvo la instalación por tiempo límite» ([R] `InstallService.java` L63–65 y L370–372).
5. **Memoria.** Prepara los escenarios por tandas según la RAM libre: un pico base de unos 2 GB más 256 MB por cada escenario a la vez, y uno solo en los móviles de poca RAM ([R] `InstallService.java` L280–298).
   - Desde v0.2.1-beta, en un móvil de 12 GB el pico bajó de 3,7 a 2,4 GB, y un Poco X3 de 6 GB termina Jak 1 ([G] notas de v0.2.1-beta).
   - Jak 3 sigue cerrándose por falta de RAM al 94 % (enlazado, 7,3 GB) en móviles de 11 y 12 GB ([G] #18).
6. **Qué ocupa luego**: no lo documenta. Quedan el juego compilado con sus escenarios y audio, y las herramientas de la versión actual («unos cientos de MB»; las de versiones anteriores se borran cuando ya no las usa ningún juego) ([R] `LauncherStore.java` L144–167).
7. **Actualizar la app y volver a preparar** ([R] `LauncherStore.java` L129–141; [A] `build.gradle` L46–50; `strings.xml` L215–225):
   - si una versión cambia el compilador o el motor (`GAME_DATA_VERSION`), el juego queda «⚠ Vuelve a prepararlo para jugar» y hay que elegir otra vez la ISO;
   - si solo cambia el código del juego, sale «↻ Hay mejoras: vuelve a prepararlo» y se puede seguir jugando;
   - preparar otra vez conserva partidas y ajustes, y antes hace una copia ([R] `InstallService.java` L224).
8. **Ficheros de otras apps.** No acepta VIEW ni SEND: el filtro VIEW está comentado en el manifiesto, y el servicio de preparación no está exportado ([A] `AndroidManifest.xml` L102–105 y L134–141). No pide «Acceso a todos los archivos» ni ningún permiso de almacenamiento [APK].

## Partidas

- **Ruta**: `{internal}/config/<juego>/OpenGOAL/<juego>/saves/BASCUS-<serie>AYBABTU!/bank0.bin` a `bank7.bin`, con `<juego>` = `jak1`, `jak2` o `jak3` y la serie 97124, 97265 o 97330 ([R] `GameSaves.java` L67–81 y L109–113; [OG] `kmemcard.cpp` L71–92 y L110–112).
  - El juego se arranca con `--config-path {internal}/config/<juego>`, y OpenGOAL añade `OpenGOAL/<juego>/saves` ([R] `Jak1Activity.java` L195–217; [OG] `FileUtil.cpp` L101–109).
  - 4 huecos, cada uno con 2 bancos que se alternan: 67 584 bytes cada banco en Jak 1, 133 120 en Jak II y 124 928 en Jak 3 ([R] `GameSaves.java` L18–19 y L64).
- **Ninguna otra app llega a ellas**: es el almacenamiento interno de la app, y `allowBackup="false"` deja fuera también la copia de Android ([A] `AndroidManifest.xml` L79).
- **Exportar e importar**, por hueco, en «Partidas y opciones › Partidas» ([R] `GameOptionsActivity.java` L282–358):
  - exportar crea con SAF un zip con los dos bancos (`jak1-slot1-<escenario>.zip`);
  - importar acepta ese zip o un banco suelto. Comprueba la cabecera y la suma igual que el juego, guarda el anterior como `.bak` y lo repone si falla ([R] `GameSaves.java` L183–239).
- **Mismo formato que OpenGOAL en PC**: allí van en `%APPDATA%\OpenGOAL\<juego>\saves\BASCUS-…AYBABTU!\bankN.bin` ([OG] `FileUtil.cpp` L71–109). Así que una partida de PC sirve en el móvil y al revés, metida en un zip.
  - El repositorio trae además `scripts/android-port/package_saves_for_launcher.py`, que empaqueta bancos sacados de una tarjeta de PS2, Vita o PS3 para importarlos.
- **Copias propias** en `{internal}/backups/<aaaammdd-hhmmss-mmm>_<motivo>/config/`, de toda la carpeta `config` (partidas y ajustes) ([R] `Backups.java` L9–60):
  - se hacen antes de actualizar con su propio actualizador, de volver a preparar, de borrar un juego o de restaurar, y a mano en «Ajustes › Copias»;
  - guarda las 5 últimas. Deja fuera `crash.txt`, los `.log`, los `.tmp` y lo que pase de 32 MB.
  - Están en el mismo almacenamiento interno, así que **desinstalar también las borra**.
- **Borrar un juego** desde la app conserva partidas y ajustes; para volver a jugar hay que elegir la ISO otra vez ([A] `strings.xml` L189–192).

## Mods

- **Formato**: un `.zip` con `mod.json` y los ficheros que sustituye ([R] `ModManager.java` L101–152):
  - `id` (`[a-z0-9][a-z0-9-]{1,63}`), `game` (`jak1`, `jak2` o `jak3`), `name`, `description` opcional y `files: [{"path": "<ruta dentro del juego instalado>", "entry": "<fichero del zip>"}]`, por ejemplo `out/jak1/iso/GAME.CGO`.
- **Dónde**: `{internal}/mods/<juego>/packages/<id>/`, con los originales en `originals/` y el estado en `state.json` (L39–56).
- **Cómo**: «Partidas y opciones › Mods › Importar un mod (.zip)», con el selector de Android; luego Activar o Desactivar, con el juego cerrado ([R] `GameOptionsActivity.java` L362–417; [A] `strings.xml` L161–163).
  - Activar copia los ficheros encima del juego instalado; desactivar repone los originales. Dos mods que cambian el mismo fichero no pueden estar activos a la vez ([R] `ModManager.java` L175–237).
  - Volver a preparar o borrar el juego olvida los mods activos (L95–99; `LauncherStore.java` L109).
- **Son código ya compilado**: un mod cambia el `GAME.CGO` del juego. Hay que compilarlo para ARM64 en un PC, con `scripts/android-port/mod_recipe.py` y `goalc --arch arm64`. La app nunca compila mods ([R] `ModManager.java` L9–19).
  - Por eso los mods de OpenGOAL para PC (jakmods.dev, el launcher de mods de OpenGOAL) no sirven: «The package has no mod.json» ([G] #16).
  - El único ejemplo del repositorio es una receta de Jak 1, `scripts/android-port/mod-recipes/jak1-orbless-min.json`. No hay catálogo ni comunidad de mods para Precursor.

## Logros

- No tiene: no hay nada de logros en la app ([R] búsqueda de «achiev», «trophy» y «logro» en el Java y los textos). OpenGOAL tampoco los trae.

## Ajustes

- **Del juego**: el menú de opciones de OpenGOAL dentro del juego. Se guarda en `{internal}/config/<juego>/OpenGOAL/<juego>/settings/pc-settings.gc`, junto con los JSON de pantalla y de controles de OpenGOAL ([OG] `FileUtil.cpp` L92–99; `game/settings/settings.cpp`).
- **Idioma**: el de Precursor (español, inglés, francés, alemán, italiano o portugués de Brasil; si no se elige, el del móvil). Antes de cada arranque escribe `text-language` y `subtitle-language` en `pc-settings.gc` ([R] `Language.java` L21–38 y L95–122). Las voces dependen del disco.
- **De Precursor, por juego** («Partidas y opciones › Gráficos» y «Controles»), en sus preferencias privadas (`precursor`) ([R] `GameOptionsActivity.java` L27–48 y L419–478):
  - resolución interna al 100, 75, 67 o 50 %;
  - contador de FPS;
  - «Rendimiento estable» (el modo de rendimiento sostenido de Android);
  - controles táctiles «Automáticos», siempre visibles u «Ocultos»;
  - «Ocultar los botones MANDO y MENÚ y el contador de FPS».
- **Actualizaciones**: «Ajustes › Actualizaciones», canal Estable o Alpha (este también coge las preliminares) y búsqueda automática cada 20 horas ([R] `Updater.java` L17–46; `LauncherActivity.java` L137).
- **Controles**:
  - **Táctiles**: dos sticks («Mover» y «Cámara»), cruceta, ✕ ○ □ △, L1, R1, L2, R2, L3, R3, Select y Start, más los botones MANDO y MENÚ ([R] `TouchControlsState.java` L10–13; `TouchControlsView.java`). En «Automáticos» se esconden al conectar un mando y vuelven al quitarlo ([R] `Jak1Activity.java` L130–146).
  - **Mando**: todo el launcher se maneja con mando, y enseña los botones de Xbox, PlayStation o Nintendo según el fabricante ([R] `Gamepad.java` L50–70; `README.md` L69–71).
  - **En el juego**: Atrás (botón o gesto), MENÚ o Select + Start abren el menú para volver a Precursor; Start sigue abriendo la pausa del juego ([R] `Jak1Activity.java` L222–260).
  - Siempre en horizontal, siguiendo el sensor ([A] `AndroidManifest.xml` L125).

## Requisitos

- Android 9 o posterior y procesador de 64 bits (arm64-v8a) ([A] `build.gradle` L92 y L106; [G] notas de v0.2.1-beta).
- **GPU con OpenGL ES 3.2.** El manifiesto la declara obligatoria, y si el móvil no la tiene la app avisa antes de jugar, aunque deja seguir ([A] `AndroidManifest.xml` L8; [R] `LauncherActivity.java` L1113–1117).
- **Espacio**: unos 8 GB libres para Jak 1 y 17 GB para Jak II o Jak 3 mientras se prepara.
- **RAM** (no hay una cifra oficial):
  - Jak 1 se prepara con 6 GB (Poco X3, desde v0.2.1-beta);
  - Jak 3 se cierra por falta de memoria con 11 y 12 GB ([G] #18: AYANEO Pocket EVO y Konkr Pocket Fit).
- **Estado de cada juego** ([R] `README.md` L92–102; [G] notas de v0.2.1-beta):
  - Jak 1: el más avanzado, a unos 60 FPS. Desde v0.2.1-beta ya no se cierra en Sentinel Beach, y abre en Adreno 6xx antiguas como la 618;
  - Jak II: se cierra en algunas zonas;
  - Jak 3: se queda en blanco tras la primera cinemática.
- **Issues abiertos que afectan a jugar** (12, más 1 PR de dependabot) [G]:
  - Jak 1:
    - #11 y #14: no se puede coger la célula de energía que tira el pelícano en Sentinel Beach. Impide el 100 %;
    - #13: no se pueden coger el eco verde ni algunos orbes;
    - #7: la ISO de EE. UU. no termina de extraerse en algún móvil;
    - #9: solo un registro de la preparación y una captura, sin descripción;
    - #10: los controles táctiles dejan de responder en «Press Start» (con mando sí funciona).
  - Jak II: #12, se cierra jugando en una Anbernic RG Slide (Mali-G57, 8 GB).
  - Jak 3: #4, pantalla negra tras la primera cinemática; #18, la preparación se cierra por falta de RAM.
  - Otros:
    - #15: mapear mandos USB genéricos;
    - #16: los mods de OpenGOAL para PC no se pueden importar;
    - #17: piden que los reportes no se guarden en Descargas.
  - Cerrado: #19, DualSense en un POCO X6 Pro (lo cerró quien lo abrió, sin respuesta del autor).

## Enlaces

- Repositorio: https://github.com/thebardockgames/Precursor · releases: https://github.com/thebardockgames/Precursor/releases · issues: https://github.com/thebardockgames/Precursor/issues
- Proyecto original: OpenGOAL, https://github.com/open-goal/jak-project · https://opengoal.dev
  - El README pide no reportar los fallos de Precursor a OpenGOAL, ni en su repositorio ni en su Discord ([R] `README.md` L128–130).
- No tiene Discord, web ni wiki propios. Los reportes de la app se comparten «por Discord o correo», sin un enlace concreto ([A] `strings.xml` L128).

## Qué hace ya el launcher y qué falta

Con la primera versión de la app Android:

- **Instalar y actualizar**: la expresión cubre los 3 APK, el paquete y la firma no han cambiado nunca y el `versionCode` siempre sube, así que instalar encima funciona.
  - La app tiene su propio actualizador (cada 20 horas, con el instalador de Android). Convive con el del launcher porque la firma es la misma. No conviene pedir la propiedad de las actualizaciones (Android 14): su actualizador pasaría a mostrar un aviso más.
- **Abrir** (`com.opengoalandroid.jak1.LauncherActivity`).
- **Desinstalar, preguntando antes.** Dice que las partidas se borran, que el launcher no puede copiarlas y dónde exportarlas («Partidas y opciones › Partidas»). No dice que también se borran los juegos preparados, los ajustes, los mods y las copias de la propia app.
- **Enseñar** requisitos, pasos, dónde están las partidas y enlaces.

Falta, por prioridad:

1. **Comprobar el móvil antes de instalar** (alta; sirve para todo el catálogo): arm64-v8a, Android 9 y `reqGlEsVersion` ≥ 0x30002. Avisar del espacio (8 o 17 GB) y de que Jak 3 hoy no termina de prepararse ni con 12 GB de RAM.
   - Motivo: instalado a mano, el APK entra igual y la app solo avisa de la GPU al jugar.
2. **Aviso al actualizar** (media): guardar la ISO, porque una versión que cambia el compilador obliga a volver a prepararlo con ella; partidas y ajustes se conservan.
   - Al actualizar desde el launcher, la app no hace su copia previa (`Backups.UPDATE`, [R] `UpdateFlow.java` L133). El riesgo es bajo: instalar encima no toca `{internal}`.
3. **Partidas a la nube privada con la exportación de la propia app** (media):
   - pedir con SAF una carpeta del almacenamiento compartido (por ejemplo, `Documents/Recomp Launcher/Jak`);
   - que el jugador exporte ahí cada hueco y subir esos zip a `recomp-launcher-data`;
   - al revés, dejar el zip en esa carpeta para «Importar».
   - No es automático: lo pulsa el jugador dentro de la app.
   - El mismo zip sirve para pasar partidas de OpenGOAL en PC al móvil y al revés (baja).
4. **Abrir un juego concreto** (baja; hoy no recomendable): `LauncherActivity` está exportada y acepta el extra `launchGame` (`jak1`, `jak2` o `jak3`), que abre ese juego directamente ([R] `LauncherActivity.java` L31, L107, L146–149 y L1086–1093).
   - Motivo para no usarlo aún: ese camino se salta los avisos de «vuelve a prepararlo» y de OpenGL ES 3.2 (`startGameWhenClosed` → `launchFresh`, L1203–1211), y no está documentado.

No alcanzable:

- **Leer o escribir partidas, ajustes, mods o copias**.
  - Motivo: todo está en el almacenamiento interno de la app, sin proveedor de documentos y con `allowBackup="false"`.
- **Pasarle la ISO o un mod**.
  - Motivo: no acepta VIEW ni SEND, y el servicio de preparación no está exportado. Lo elige siempre el jugador con el selector de la app.
- **Comprobar la ISO en el launcher**.
  - Motivo: la app ya la comprueba antes de copiarla (serie y XXH64 del ejecutable) y el launcher no podría entregársela.
- **Mods**: no hay de dónde traerlos.
  - Motivo: hay que compilarlos para ARM64 en un PC y no existe un catálogo para Precursor.

## Fuentes

- Releases: https://github.com/thebardockgames/Precursor/releases (v0.2.1-beta, v0.2.0-beta y v0.1.0-beta, con sus notas). Firma y certificado comprobados en los tres APK.
- App Android (https://github.com/thebardockgames/Precursor/tree/v0.2.1-beta/scripts/android-port/apk/app):
  - `build.gradle`, `src/main/AndroidManifest.xml`, `jni/installer.cpp`, `jni/iso_probe.h`, `src/main/res/values-es/strings.xml`;
  - `src/main/java/com/opengoalandroid/jak1/`: `LauncherActivity.java`, `InstallService.java`, `LauncherStore.java`, `Jak1Activity.java`, `GameSaves.java`, `GameOptionsActivity.java`, `ModManager.java`, `Backups.java`, `Updater.java`, `UpdateFlow.java`, `Versions.java`, `Language.java`, `Gamepad.java`, `TouchControlsState.java`, `TouchControlsView.java`.
- Scripts: `scripts/android-port/mod_recipe.py`, `mod-recipes/jak1-orbless-min.json`, `package_saves_for_launcher.py`.
- OpenGOAL dentro de [R]: `decompiler/extractor/extractor_util.cpp`, `decompiler/extractor/main.cpp`, `common/util/FileUtil.cpp`, `game/kernel/common/kmemcard.cpp`, `game/settings/settings.cpp`.
- Contenido de `toolchain.zip` según `build.gradle` L171–210 (`goal_src`, `decompiler/config`, `game/assets`, los shaders, `custom_assets` y `LICENSE`, sin `jakx` ni `user`). Revisado en el árbol de [R]: son fuentes, textos de subtítulos, fuentes tipográficas, parches `.xd3` de texto y modelos de prueba del propio OpenGOAL. Ningún dato del disco.
- README: https://github.com/thebardockgames/Precursor/blob/master/README.md
- Issues: https://github.com/thebardockgames/Precursor/issues (abiertos y cerrados, con comentarios, consultados el 2026-12-06).
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json (ficha `precursor`; imágenes en `/media/pc-precursor-*`, comprobadas: responden 200).
