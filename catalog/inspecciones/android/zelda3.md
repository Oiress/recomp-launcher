# The Legend of Zelda: A Link to the Past · Moon Pearl (Android)

- Repositorio: DoutorRaposo/moonpearl · Licencia: MIT (el código de Android; zelda3 también es MIT) · Inspeccionado: 2026-12-06
- Última release: v1.0.0 (2026-10-07) · Fichero: `moonpearl-1.0.0.apk` (10,6 MB, sha256 `4d65448b89df4cee4e8aa43c2895f55d83b3168fce7dca7c63eeded9ca93d2b1`) · `asset`: `^moonpearl-[0-9.]+\.apk$`
- APK: paquete `io.github.doutorraposo.moonpearl` · versión 1.0.0 (versionCode 10000) · SDK mínimo 26 (Android 8), objetivo 36 · ABIs arm64-v8a y x86_64 (no hay versión de 32 bits) · firma v2, certificado SHA-256 `f134e83bc236438a70ca5ac6151820ce8c3b336b08c4277097d694ba98ff885a`, **la misma en v0.4.0, v0.5.0, v0.6.0 y v1.0.0** [A]. Es una clave de release de verdad: la CI firma con un almacén de claves guardado en los secretos del repositorio ([M] `.github/workflows/release.yml` L51–62; `app/build.gradle.kts` L20–26 y L80–100) · un solo permiso: `VIBRATE` · OpenGL ES 2.0.
- Catálogo público (recomplauncher.com): ficha `moonpearl` («Moonpearl», snes, solo Android, 1.0.0, 2.718 descargas). Paquete, firma, SDK mínimo y ABIs coinciden con el APK [P]. La carátula, el fondo y el logo son suyos; el icono (un dibujo de píxeles) es el mismo que usa la ficha de «Zelda 3 Launcher» (`pc-zelda-3-launcher-icon-…`). Los uso los cuatro, porque es lo que enseña recomplauncher.com para esta ficha, y los cuatro responden.
- Proyecto original: snesrev/zelda3, la reimplementación en C de A Link to the Past. No publica nada para Android.
- Fuentes abreviadas:
  - **[M]** DoutorRaposo/moonpearl, rama principal en `ed2c8da` (2026-10-07, el día de v1.0.0). Las cadenas de la interfaz salen de `app/src/main/res/values/strings.xml`.
  - **[Z]** snesrev/zelda3 en `45a149d` (2026-10-03).
  - **[W]** Waterdish/zelda3-android en `d4c184a` (2024-06-02).
  - **[A]** APK de las releases leídos por rangos (`scripts/inspect-repo.mjs --android` y un lector propio para las cuatro releases). **[I]** issues de GitHub. **[P]** catálogo público de recomplauncher.com. «L…» son líneas.

## Comparación y elección

| | **DoutorRaposo/moonpearl** (elegido) | Waterdish/zelda3-android |
|---|---|---|
| Paquete | `io.github.doutorraposo.moonpearl` | `com.dishii.zelda3` |
| Releases | 4: v0.4.0, v0.5.0 y v0.6.0 (2026-10-06) y v1.0.0 (2026-10-07) | 3: v1.0.0 (2023-08-20), v1.0.1 (08-22) y v1.0.2 (08-23) |
| Actividad | Último commit el 2026-10-07; 2 issues abiertos | Último commit el 2024-06-02; 11 issues abiertos sin respuesta del autor, entre ellos el #14, «Will this ever be updated?» [I] |
| Firma | `f134e83b…` en las cuatro [A] | `92e4da94…` en las tres [A] |
| Versión | El versionCode sube (400, 500, 600 y 10000) | versionCode 1 siempre; el APK de la release v1.0.2 dice «1.0.1» |
| SDK mínimo y ABIs | 26; arm64-v8a y x86_64 | 23; arm64-v8a, armeabi-v7a, x86 y x86_64 |
| Permisos | Solo `VIBRATE` | `VIBRATE` y almacenamiento, incluido `MANAGE_EXTERNAL_STORAGE` |
| Preparación | Se elige la ROM en la app, que crea los datos en el móvil ([M] `README.md` L28–30) | Hay que crear `zelda3_assets.dat` con el Python de zelda3 (en el PC o con Pydroid en el móvil) y copiarlo a `Android/data/com.dishii.zelda3/files` ([W] `README.md` L6–7 y L21–32) |
| Controles | Táctiles y mando | Solo mando: «Controller only. No touch controls yet» ([W] `README.md` L11) |
| Partidas | `{internal}`, con exportación e importación (.srm y .zip) | `{data}/saves/` |
| Ajustes | Pantallas propias | Editar `zelda3.ini` a mano en `Android/data` ([W] `README.md` L13–14) |
| Issues | Un cierre al elegir la ROM en una Retroid Pocket Classic (#1) | Cierres al abrir en Retroid Pocket 2+ (#17), Ayaneo Pocket Air (#10) y Android 17 (#18); a 120 Hz va al doble de velocidad (#15); el MSU en .opuz no carga (#6) [I] |
| Licencia | MIT | Sin fichero de licencia (zelda3 es MIT) |
| IA | No lo declara; ningún commit lleva coautoría de una IA | Igual |
| Popularidad | 48 estrellas, 2.718 descargas [P] | 216 estrellas, 33.227 descargas [P] |

**Se elige Moon Pearl** porque:
- se prepara sin PC: el jugador elige su ROM y la app crea los datos del juego en el móvil;
- no pide ningún permiso de almacenamiento ni de internet («The app has no internet permission», [M] `README.md` L73);
- tiene controles táctiles y de mando, exportación de partidas y la firma no ha cambiado;
- el versionCode sube con cada release, así que se actualiza encima sin problemas;
- está vivo; el de Waterdish lleva dos años y medio sin cambios y acumula cierres sin respuesta.

Lo que se pierde frente a Waterdish: los móviles de 32 bits y Android 6–7, y que las partidas estén en una carpeta visible desde el PC.

Otros dos proyectos con APK que no estaban entre los candidatos y no he inspeccionado a fondo:
- **samyost1/zelda3-android**: fork del de Waterdish con doble pantalla para la AYN Thor (v2.0, 2026-07-24). Hereda su preparación con `zelda3_assets.dat` a mano.
- **drizztdourden08/relic-of-the-past**: launcher multiplataforma de zelda3, más centrado en el randomizer y Archipelago. Publica varias versiones al día (tres el 2026-12-05). Su APK es `rotp-android.apk` (`com.relicofthepast.app`, SDK mínimo 24, solo arm64) [P].

## Qué pone el jugador

- **ROM de Super Nintendo, versión de EE. UU.** ([M] `README.md` L81–92):
  - 1 MiB (1.048.576 bytes); si trae la cabecera de copiadora de 512 bytes, la app la quita sola ([M] `GameData.kt` L120–121);
  - CRC32 `777AAC2F`;
  - `.sfc` o `.smc`, sueltas o dentro de un `.zip` (coge el primer `.sfc`, `.smc` o `.dat` que encuentre; como mucho 16 MiB, L127–139 y L150–152).
- **Otras regiones y traducciones no valen.** La app avisa si la ROM no es la esperada y enseña el CRC que ha encontrado ([M] `GameData.kt` L45–52). Hay un issue abierto que pide poder usar una ROM traducida al portugués (#2).
- **También vale un `zelda3_assets.dat` ya hecho** con la versión de PC ([M] `README.md` L91–92; `GameData.kt` L38–41).
- **Cómo crea los datos.** Aplica a la ROM el parche `zelda3_assets.bps` del proyecto original, igual que hace zelda3 en PC ([Z] `src/main.c` L811–826; [M] `Bps.kt` L5–9). El resultado es `zelda3_assets.dat`. La ROM no se guarda ([M] `README.md` L28–30).
- **El APK no lleva datos del juego.** Lleva:
  - ese parche, de 14.378 bytes, que no sirve sin la ROM porque comprueba su CRC antes de aplicarse ([M] `Bps.kt` L35–39);
  - las partidas de referencia de zelda3 (`saves/ref`, una por capítulo, las mismas que reparte el proyecto original);
  - shaders y el `zelda3.ini` de serie.

## Preparación

1. Abrir Moon Pearl y pulsar «Select ROM». Sale el selector de ficheros de Android (`OpenDocument`), así que no hace falta ningún permiso.
2. La app comprueba la ROM y crea `zelda3_assets.dat` en su almacenamiento privado, en unos segundos.
3. Pulsar «Play».

- No hay que copiar nada a ninguna carpeta ni tocar `Android/data`.
- Si el juego se cierra por un error, la pantalla de inicio enseña el mensaje (lo deja en `last_error.txt`; [M] `README.md` L135–137; `GameData.kt` L101–105).
- La app no acepta ficheros de otras apps (sin VIEW ni SEND): el launcher no puede darle la ROM, solo explicar los pasos.

## Partidas

Todo está en `{internal}` (`Context.filesDir`, `/data/data/io.github.doutorraposo.moonpearl/files/`) ([M] `GameData.kt` L11–21):

| Fichero | Qué es |
|---|---|
| `saves/sram.dat` | Las tres partidas del juego, 8 KiB ([M] `SaveManager.kt` L13–17; `Sram.kt` L9) |
| `saves/sram.bak` | Copia de `sram.dat` antes de importar o borrar (L42, L55 y L61–65) |
| `saves/save1.sav` … `save9.sav` y `saveN.png` | 9 estados de guardado con su captura ([M] `SaveStates.kt` L8–22) |
| `saves/ref/` | Partidas de referencia para saltar a cada capítulo |
| `zelda3.ini`, `zelda3_assets.dat` | Ajustes y datos del juego |

- **Se guarda sola.** Con «Resume where you left off» (activado de serie) guarda cada vez que la app pasa a segundo plano ([M] `README.md` L34–35; `Autosave=1` en `GameData.kt` L114–118).
- **Copias desde la app** («Manage saves», [M] `SavesActivity.kt` L123–139, L181 y L236–239):
  - exportar las partidas como `moonpearl.srm` e importar un `.srm` de Snes9x, RetroArch y parecidos ([M] `README.md` L116–118);
  - exportar una copia completa, `moonpearl-saves-<fecha>.zip` (`sram.dat` y los estados), y restaurarla ([M] `SaveManager.kt` L70–110).
  - El jugador elige dónde guardarla con el selector de Android.
- **Copia de Android.** `allowBackup="true"` sin reglas ([M] `AndroidManifest.xml` L13): la copia de seguridad de Google puede llevarse estos ficheros.
- **Desinstalar lo borra todo.** Ninguna otra app llega a esa carpeta.
- **Desde el de Waterdish.** Sus partidas están en `Android/data/com.dishii.zelda3/files/saves/sram.dat`. Es la misma SRAM de 8 KiB de zelda3, así que, copiada desde el PC y renombrada a `.srm`, en principio entra con «Import .srm».

## Mods

- **Aspecto de Link.** Sprites `.zspr` de la galería de la comunidad (<https://snesrev.github.io/sprites-gfx/snes/zelda3/link/>), con vista previa. Se eligen con el selector y la app los copia ([M] `LinkSpritesActivity.kt` L81 y L111; `LinkSprites.kt` L28–49).
- **Bandas sonoras MSU-1.** Packs en PCM u OPUZ, incluido MSU Deluxe. Se elige la carpeta (acceso SAF a la carpeta) y los ficheros se leen allí mismo, sin copiarlos ([M] `README.md` L45–47 y L126–129; `SettingsActivity.kt` L276–286). Sirven los packs hechos para la versión de EE. UU.
- **Shaders.** Filtros propios (CRT, LCD, xBR, OmniScale) y shaders GLSL de RetroArch, importando su carpeta ([M] `ShaderSettings.kt` L60–73). Si uno cuelga el juego, la app lo quita y avisa ([M] `README.md` L131–134).
- **Trucos.** Vida, magia y objetos infinitos, atravesar paredes y códigos Pro Action Replay que cambian la RAM (`7Exxxx:yy`). Los Game Genie no funcionan, porque cambian el código del juego, que aquí no se ejecuta ([M] `README.md` L56–57 y L120–122).
- **Mejoras de zelda3**, todas apagadas de serie: cambiar de objeto con L/R, girar al correr, el espejo también lleva al Mundo Oscuro, recoger objetos con la espada, romper vasijas con la espada, quitar el pitido de vida baja, saltar la intro, cartera de 9.999 rupias, cuatro bombas a la vez, unos 40 arreglos de fallos y uno que cambia el juego, y cancelar el viaje en pájaro ([M] `strings.xml`).
- No hay cargador de mods con código ni ningún catálogo con API: la galería de sprites es una página web.

## Logros

No tiene: ni zelda3 ni la app llevan logros.

## Ajustes

- **Dónde.** En el `zelda3.ini` de serie de zelda3, dentro de `{internal}` ([M] `README.md` L182). La app le pone `Fullscreen=1`, `Autosave=1` y una relación de aspecto según la pantalla ([M] `GameData.kt` L114–118).
- **Pantallas de la app** ([M] `strings.xml`):
  - Pantalla: relación de aspecto (hasta 18:9), llenar la pantalla, filtros y HUD panorámico;
  - Controles: táctiles, atajos del menú y mandos;
  - Juego: punto de reanudación, rebobinado, aspecto de Link y mejoras;
  - Audio: MSU-1;
  - App: idioma (inglés y portugués de Brasil), datos del juego y «Acerca de».
- **Avance rápido** a 2×, 3× o al máximo, y **rebobinado** del último minuto ([M] `README.md` L53–55).
- Desde fuera no se pueden leer ni cambiar: están en el almacenamiento privado.

## Controles

([M] `README.md` L94–108)

| En pantalla | Mando | Qué hace |
|---|---|---|
| Cruceta, L y R | Cruceta, LB y RB | Como en el original |
| A, B, X e Y | Botones por posición, como en el original (en uno de Xbox: B, A, Y, X) | Como en el original |
| Start y Select | Start y Back/View | Como en el original |
| Botón ⋯ (o doble toque, si se activa) | Botón Guide o R3 | Abre el menú |
| Botón de rebobinar (opcional) | LT+RT | Rebobinar |
| Botón de avance rápido (opcional) | L3 | Avance rápido |

- Táctiles con multitáctil, cruceta de 8 direcciones, deslizar entre botones, vibración y opacidad. Cada botón se mueve y se cambia de tamaño.
- Detecta solos los mandos de Xbox, PlayStation, Switch Pro y casi todos los demás; los táctiles se ocultan mientras se usa uno. Los botones se pueden reasignar.
- La pantalla se queda en horizontal (`sensorLandscape`).

## Requisitos

- Android 8.0 o más nuevo en un móvil de 64 bits ([M] `README.md` L78–79; `app/build.gradle.kts` L41 y L52).
- OpenGL ES 2.0. Algunos shaders son pesados para un móvil ([M] `README.md` L131–134).
- Sin internet: la app no tiene ese permiso.

## Issues abiertos que afectan a jugar

- **#1 (2026-10-08): se cierra al elegir la ROM en una Retroid Pocket Classic** (Android 14) y después no vuelve a abrir. Sin respuesta.
- **#2 (2026-11-04):** pide poder jugar en portugués o con una ROM traducida. Hoy no se puede: solo vale la ROM de EE. UU.

## Enlaces

- Repositorio y releases: <https://github.com/DoutorRaposo/moonpearl>
- Proyecto original: <https://github.com/snesrev/zelda3>
- Galería de sprites de Link: <https://snesrev.github.io/sprites-gfx/snes/zelda3/link/>
- Avisar de un fallo: <https://github.com/DoutorRaposo/moonpearl/issues>

## Qué hace ya el launcher y qué falta

Hará en la primera versión:

- **Instalar y actualizar.**
  - Desde la release, con `asset` `^moonpearl-[0-9.]+\.apk$`, que cubre los cuatro nombres publicados.
  - Comprobará el paquete `io.github.doutorraposo.moonpearl` y la firma `f134e83b…`.
  - El versionCode sube en cada release y la propia app dice que las actualizaciones se instalan encima sin perder datos ([M] `README.md` L75).
- **Abrir el juego.** Abre `LauncherActivity`, la única exportada.
- **Desinstalar, preguntando antes.** Dice que las partidas se borran, que el launcher no puede copiarlas y cómo sacarlas («Manage saves → Export», una copia `.zip`). No dice que también se borran los estados, los ajustes y los datos creados con la ROM.
- **Enseñar la ficha:** requisitos (ROM de EE. UU. con su CRC32), los tres pasos, dónde están las partidas (sin acceso) y enlaces.

Falta o se puede añadir:

- **Aviso de que es otra app** (media). El de Waterdish (`com.dishii.zelda3`) es otra app: puede convivir con esta y sus partidas se pueden pasar como `.srm`.
- **Comprobar la ROM antes de jugar** (media). El launcher puede pedirla con el selector, quitar la cabecera de 512 bytes, mirar el tamaño y el CRC32 `777AAC2F`, y explicar en castellano si es europea, japonesa o traducida.
  - Motivo de que no sea alta: la app ya avisa, aunque en inglés y solo con el CRC.
  - No puede dársela a la app: no acepta ficheros de otras, y su selector está dentro.
- **Guardar las copias de partidas** (baja). Pedir con SAF una carpeta compartida (por ejemplo, `Documents/RecompLauncher/zelda3`), decir al jugador que exporte allí desde «Manage saves» y recoger el `.zip` desde esa carpeta.
  - Motivo de la prioridad baja: depende de que el jugador exporte a mano.
- **Mods** (baja): solo enlazar la galería de sprites. Los sprites, los MSU-1 y los shaders se eligen con los selectores de la propia app.
- **Partidas y ajustes directos: no se puede.** Están en `/data/data/…`, fuera del alcance de SAF y de cualquier otra app.
- **Logros: no aplica.** El juego no tiene.
