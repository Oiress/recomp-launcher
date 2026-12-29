# Perfect Dark · Perfect Dark Android (Android)

- Repositorio: Mr4xd3mn/perfect-dark-android · Licencia: MIT (el `LICENSE` es el MIT del port de PC con un aviso añadido de Jamal Rjoob para la parte de Android; GitHub lo marca como «NOASSERTION» por ese texto) · Inspeccionado: 2026-12-06
- Última release: v1.3 (2026-10-26) · Fichero: `perfect-dark-android-v1.3.apk` (35,2 MB, sha256 `df2c09b4f5771c4b1fb055a5a023f5e8be21c8d2b8c29a1c03dc9e22c8d242fb`; desde v1.2 la release trae también `SHA256SUMS.txt`) · `asset`: `^perfect-dark-android-v[0-9.]+\.apk$`
- APK: paquete `org.sdl2.perfectdark` · versión 1.3 (versionCode 4) · SDK mínimo 24 (Android 7.0), objetivo 34 · ABIs arm64-v8a y armeabi-v7a en el mismo APK (no hay variante aparte de 32 bits) · firma v2, certificado SHA-256 `fa64481444339f10d8e8cb822cac7c277957b00d0225fb0294467299af3c9fd1`, **la misma en v1.0, v1.2 y v1.3** [A] · un solo permiso: `VIBRATE`.
- Catálogo público (recomplauncher.com): ficha `perfect-dark-android` («Perfect Dark Android», n64, solo Android, v1.3, 493 descargas). Paquete, firma, SDK mínimo y ABIs coinciden con el APK [P]. El otro candidato tiene su propia ficha, `perfect-dark-2`.
- Proyecto original: perfect-dark-pc-port/perfect_dark (antes fgsfdsfgs/perfect_dark), el port de PC de la decompilación n64decomp/perfect_dark. No publica APK: su única release es `ci-dev-build` (Windows, Linux, macOS, Switch y Flatpak). Su autor no quiere Android en su repositorio: «I'm not particularly interested in making mobile ports» (issue #749) y, en el #767, cerrado como «not planned», «I would rather keep Android (and AI-generated code) out of the tree».
- Fuentes abreviadas:
  - **[M]** Mr4xd3mn/perfect-dark-android en `v1.3` (`aae80f5d2f`, 2026-10-26).
  - **[I]** izzy2lost/perfect_dark, rama `android-features` (`289b835628`, 2026-08-27), de la que sale el APK 2.0.0. **[I0]** su rama `port` (`0bc2e28d14`), a la que apunta la etiqueta `2.0.0`.
  - **[U]** perfect-dark-pc-port/perfect_dark, rama `port` (`a4b58e6dd1`, 2026-10-27). **[W]** su wiki (`Modding.md`, `Config-variables.md`, `File-paths.md`).
  - **[A]** APK de las releases leídos por rangos (`scripts/inspect-repo.mjs --android` y un lector propio para las releases anteriores). **[N]** notas de las releases. **[P]** catálogo público de recomplauncher.com. «L…» son líneas.

## Comparación y elección

| | **Mr4xd3mn/perfect-dark-android** (elegido) | izzy2lost/perfect_dark |
|---|---|---|
| Paquete | `org.sdl2.perfectdark` | `com.perfectdark.port` |
| Releases | 3: v1.0 (2026-10-20), v1.2 (10-23) y v1.3 (10-26) | 2: 1.0 (2025-08-20) y 2.0.0 (2026-08-27) |
| Firma | `fa644814…` en las tres [A] | **cambió**: 1.0 `f5d3c6e6…`, 2.0.0 `3a5dc98b…` [A]. El autor perdió la clave y quien tenía la 1.0 tuvo que desinstalar y copiar `eeprom.bin` a mano desde `Android/data/com.perfectdark.port/files/` [N 2.0.0] |
| Código publicado | Las etiquetas apuntan al código de cada APK | La etiqueta `2.0.0` apunta a [I0], que es el código de la 1.0 (2025-08-20). El APK sale de la rama `android-features` [I], sin fusionar |
| Base del port de PC | [U] del 2026-08-13 (`32a1cb9f26`, PR #747). [U] solo tiene un commit más, de CI | [U] del 2025-08-10 (`19541418b0`) más la rama `port-net`: 77 commits por detrás de [U] |
| Nombre del fichero | Estable (`perfect-dark-android-vX.apk`) | Cambia (`perfectdark.apk` → `app-release.apk`) |
| SDK mínimo y ABIs | 24; arm64-v8a y armeabi-v7a | 21; arm64-v8a, armeabi-v7a, x86 y x86_64 |
| Gráficos | ES 3.0 en la práctica (declara 2.0) | ES 3.0 (declarado) |
| Permisos | `VIBRATE` | `INTERNET` y `ACCESS_NETWORK_STATE` |
| ROM | La pide el juego al pulsar Play y la copia a su almacenamiento interno; comprueba tamaño y cabecera | Botón «Select ROM» en su pantalla de inicio; la copia a `Android/data/…/files/data/` y comprueba el MD5 (1.1, 1.0 o «Play anyway») ([I] `LauncherActivity.java` L43–47, L122–124 y L217–227) |
| Partidas | `{internal}`: nadie más llega | `{data}` (`Android/data/com.perfectdark.port/files/`) ([I] `port/src/fs.c` L162; `system.c` L282) |
| Mods | Importa una carpeta (selector SAF) a una copia privada; uno activo | Importa un `.zip` a `Android/data/…/files/mods/<nombre>/`; uno activo |
| Táctil | Stick flotante y zona para mirar (estilo PC), con mando a la vez | Un solo stick estilo N64 y botones C; se oculta al conectar un mando |
| Red | No | Netplay de la rama `port-net` («untested should work over local wifi, I think», [N 2.0.0]) |
| Issues | Abiertos: 3, uno de hoy | **Desactivados**. Un PR abierto (#2, 2026-11-28) dice que en 2.0.0 `pd.ini` nunca se guarda en Android, que los sticks van mal en solitario y cooperativo y que el mando a distancia de la tele se queda con plazas de jugador |
| IA | No lo declara; no hay rastro en los commits | 10 de los 14 commits Android de 2026 llevan «Co-Authored-By: Claude Opus 5» |
| Popularidad | 12 estrellas, 493 descargas [P] | 112 estrellas, 19.995 descargas [P] |

**Se elige Mr4xd3mn** porque:
- se puede actualizar encima: la firma no ha cambiado;
- el código de cada release está bajo su etiqueta;
- va al día con el port de PC: le falta un commit de CI, frente a 77 commits de arreglos en el otro;
- tiene issues abiertos y un autor que responde: tres releases en una semana;
- no pide permisos (solo `VIBRATE`) y tiene buenos controles táctiles y de mando;
- su CI comprueba que no se cuele ninguna ROM en el APK ([M] `.github/workflows/android.yml` L85–92).

Lo que se pierde frente a izzy2lost: el juego en red, Android 5–6, x86 y la comprobación del MD5 antes de jugar. Además es un proyecto muy joven (octubre de 2026) y con poca gente detrás.

## Qué pone el jugador

- **ROM de N64, versión USA 1.1** (`ntsc-final`, «US Rev 1»).
  - MD5 `e03b088b6ac9e0080440efed07c1e40f`. En el arranque pone «NTSC version 8.7 final» ([U] `README.md` L6–8; [M] `android/PLAY_ON_ANDROID.md`).
  - El APK se compila solo para esta versión: `-DROMID=ntsc-final` ([M] `.github/workflows/android.yml` L55; `CMakeLists.txt` L43).
- **USA 1.0** (`ntsc-1.0`, MD5 `7f4171b0c8d17815be37913f535e4e93`): arranca, pero no se recomienda ([U] `README.md` L9–11; [M] `android/README.md`, «The ROM»).
- **PAL y japonesa: no.** PAL es MD5 `d9b5cd305d228424891ce38e71bc9213` y la japonesa, `538d2b75945eae069b29c46193e74790`. Necesitan otra compilación ([M] `android/README.md`; `README.md` L14–19).
- **Qué comprueba el juego** ([M] `port/src/romdata.c` L30–38 y L225–235). No mira el MD5:
  - que no sea un `.zip`, `.rar` ni `.7z` (mira los primeros bytes);
  - que mida exactamente 33.554.432 bytes (32 MiB);
  - que en 0x20 ponga «Perfect Dark» y en 0x3B, «NPDE».
  - Por eso solo vale el orden de bytes `.z64`: un `.v64` o un `.n64` falla con «Wrong ROM file… ROM header does not match… in z64 format» (L182–193). El nombre da igual: la app la renombra.
- **ROM de Game Boy Color (opcional en PC).** `pd.gbc`, de 4 MiB, emula el Transfer Pak para desbloquear trucos (L57–58 y L451–471).
  - En Android no hay forma prevista de ponerla. El juego la busca en `data/` dentro del APK o en la carpeta del mod ([M] `port/src/fs.c` L118–133 y L139–172), y la app no tiene botón para ella.

## Preparación

- **Nada que copiar a una carpeta.** El jugador solo necesita la ROM en algún sitio que se vea desde el selector del sistema: Descargas, la tarjeta SD, Drive…
- **Primer arranque.**
  1. Se abre una pantalla de inicio propia con Play, «Choose mod folder» y «Disable mod» ([M] `LauncherActivity.java` L42–64).
  2. Al pulsar Play, la actividad del juego (`:game`, otro proceso) llama a `androidRomEnsure` ([M] `port/src/main.c` L119). Si no hay ROM, abre `ACTION_OPEN_DOCUMENT` con tipo `*/*` ([M] `SDLActivity.java` L185–207).
  3. Copia lo elegido a `getFilesDir()/pd.ntsc-final.z64`, es decir, a `/data/data/org.sdl2.perfectdark/files/` (L280–306).
  - Si se cancela, vuelve a ofrecer el selector, sin límite de tiempo; Exit o Atrás cierran la app (L243–274).
  - No extrae ni genera nada: lee los datos de la ROM al jugar. Lo único que tarda es copiar 32 MiB, unos segundos.
- **Una ROM equivocada se queda atascada.** La app copia el fichero sin mirarlo; la comprobación llega después, en `romdataLoadRom`. Si falla, `sysFatalError` enseña el error y sale con `exit(1)` ([M] `port/src/system.c` L190–215).
  - Ningún código borra la copia mala, y en cada arranque `androidRomPath` solo mira que el fichero exista ([M] `port/src/android_rom.c` L114–132). La guía dice que la pide otra vez, pero eso solo pasa si no hay fichero.
  - Salida: borrar el almacenamiento de la app en los ajustes de Android, o reinstalarla.
- **Permisos.** No pide «Acceso a todos los archivos» ni ningún permiso de almacenamiento: todo va por SAF ([M] `AndroidManifest.xml` L25; [A]).
- **Ficheros de otras apps.** No acepta ninguno: no tiene filtros VIEW ni SEND [A]. Solo la pantalla de inicio está exportada, y la del juego no (`exported="false"`, [M] `AndroidManifest.xml` L35–55).

## Partidas

- **Dónde.** Todo va en `{internal}`, que aquí es `/data/data/org.sdl2.perfectdark/files/` (`getFilesDir()` = `SDL_AndroidGetInternalStoragePath()`). Es la carpeta de guardado `$S` del port en Android ([M] `port/src/fs.c` L147–156).

  | Fichero | Qué es | Fuente |
  |---|---|---|
  | `eeprom.bin` | La partida: EEPROM de 16 kbit, 2.048 bytes. Se escribe cada vez que el juego guarda | [M] `port/src/libultra.c` L16–18 y L327 |
  | `mpsetups.bin` y `mpsetups-ext.bin` | Partidas de Combat Simulator guardadas | [M] `port/src/mpsetups.c` L28–30 |
  | `exported/` | Partidas de combate exportadas | [M] `port/src/mpsetups.c` L28 |
  | `pd.ini` | Ajustes, botones y diseño táctil | [M] `port/include/config.h` L5–6 |
  | `pd.ntsc-final.z64` | La copia de la ROM: no es partida y no se copia | [M] `port/src/android_rom.c` L118–123 |
  | `mods/mod-<uuid>/` | Copias de los mods importados | [M] `ModStorage.java` L50–52 |

- **Otras apps no llegan.** Ni el launcher ni un gestor de archivos ven ese directorio, ni con SAF ni con permisos. Solo las copias de seguridad de Android, porque la app tiene `allowBackup="true"` ([M] `AndroidManifest.xml` L31).
  - Desinstalar borra la partida.
  - El juego no exporta partidas.
- **`pd.ini` se escribe solo al salir.** Lo escribe `cleanup()` al salir con normalidad ([M] `port/src/main.c` L91–95): Atrás cuando el juego no lo usa, o la salida del propio juego, que llega como `SDL_QUIT` → `exit(0)` ([M] `port/fast3d/gfx_sdl2.cpp` L324–325).
  - Según el código, si Android mata la app (por ejemplo, al cerrarla desde recientes), se pierden los cambios de ajustes de esa sesión. No se ha probado.
  - La partida no corre ese riesgo: `eeprom.bin` se escribe al guardar.
- **Pasar partidas desde izzy2lost: no se puede.** Es otra app (`com.perfectdark.port`) y las dos pueden convivir. Sus partidas están en `Android/data/com.perfectdark.port/files/eeprom.bin` y la de Mr4xd3mn está en el almacenamiento interno, donde ningún explorador puede escribir.

## Mods

- **Formato.** Son los mods de datos del port de PC: una carpeta que se superpone a los ficheros de la ROM ([W] `Modding.md`). Puede llevar:
  - `files/`: ficheros del juego, recomprimidos con `rarezip` si hace falta;
  - `textures/xxxx.bin`;
  - `animations/xxxx.bin` y `xxxx.txt`;
  - `sequences/xxxx.bin`: música;
  - `segs/`: segmentos de la ROM, como fuentes o bancos de sonido;
  - `modconfig.txt`, con bloques `stage N { … }` para cambiar fondos, música y más de cada fase.
- **Cómo se ponen en Android** ([M] `LauncherActivity.java` L49–64; `ModStorage.java` L54–92):
  1. Se descomprime el mod en el móvil.
  2. «Choose mod folder» abre `ACTION_OPEN_DOCUMENT_TREE`.
  3. La app copia la carpeta entera a `files/mods/mod-<uuid>/`, con un máximo de 2 GB, 20.000 entradas y 32 niveles. Exige `modconfig.txt` o alguna de las carpetas `files`, `textures`, `animations`, `sequences` o `segs`.
  4. Guarda cuál está activo (preferencias `mods`) y se lo pasa al juego con `--moddir` ([M] `SDLActivity.java` L61–76; `port/src/fs.c` L157–168).
  - «Disable mod» vuelve al juego normal.
  - Solo hay un mod activo a la vez y no se importan `.zip`.
  - Si el mod cambia, hay que importarlo otra vez.
- **Qué no vale.** Los mods que piden otro ejecutable u otra rama, como la de netplay ([N v1.2]; [M] `android/README.md`, «Mods»).
- **Comunidad.** No hay catálogo ni gestor. Son niveles y mods sueltos: el ejemplo de la wiki es «G5 Car Park», de N64 Vault ([W] `Modding.md`, «Example mod»). El autor del otro candidato dice que encontró pocos compatibles [N 2.0.0].

## Logros

- No tiene. No hay código de logros en [M] ni en [U]: en [U] son una petición abierta, la #435.

## Ajustes

- **Fichero.** `pd.ini`, en el almacenamiento interno, con formato INI por secciones ([W] `Config-variables.md`). El launcher no puede leerlo ni cambiarlo.
- **Menú propio.** Options → Extended Options, con las páginas Video, Audio, Mouse, Touch, Controller, Game y Key Bindings ([M] `port/src/optionsmenu.c`).
  - **Video:** antialiasing, vsync, límite de fotogramas, «Uncap Tickrate», contador de FPS, filtrado de texturas (normal, ninguno o de tres puntos), anisotrópico, texturas de detalle, centrado del HUD, fogonazos al estilo GoldenEye, temblor de explosiones, brillo del reflejo y sobreexposición ([M] `port/src/video.c` L620–639).
  - **Game:** campo de visión, mira (color, tamaño y balanceo), modo de agacharse y recarga con tecla.
  - **Touch:**
    - claves `Touch.Enabled`, `ShowGamepad`, `Layout` (0 Gamepad, 1 Arc, 2 Minimal), `Haptics`, `ShowZones`, `Opacity`, `StickSize`, `Deadzone`, `LookSensX` y `LookSensY`, `AimSensitivity` y `ButtonScale`;
    - posición de cada botón: `Touch.BtnN.X` y `Touch.BtnN.Y` ([M] `port/src/touch.c` L292–308; `port/include/touch.h` L99–101).
- **Fuera del menú, solo en `pd.ini`:**
  - `Audio.BufferSize` y `Audio.QueueLimit`, útiles contra los chasquidos ([M] `port/src/audio.c` L73–74);
  - `Game.MemorySize`, 16 MB por defecto ([M] `port/src/main.c` L27).
  - En Android no se pueden tocar.
- **Estilo de control forzado.** En Android el juego impone en cada arranque el estilo «PC» (`ExtendedControls=1`): la segunda palanca mueve y el ratón o la zona táctil apuntan ([M] `port/src/main.c` L132–142 y L210–219).
- **Registro.** Solo las compilaciones de depuración escriben `pd.log`; la release no ([M] `SDLActivity.java` L67–74; `port/src/system.c` L53–54).

## Controles

- **Táctil** ([M] `android/PLAY_ON_ANDROID.md`, «Controls»):
  - la mitad izquierda es el stick, que aparece bajo el dedo;
  - en la mitad derecha se arrastra para mirar, sin tope de giro;
  - botones: Z dispara, A usa, B cambia de arma, R apunta, L es el disparo alternativo, START pausa y RELOAD recarga;
  - en los menús aparecen una cruceta, OK y BACK;
  - hay editor de posiciones, tamaño y opacidad, y vibración al pulsar.
- **Mando.** Bluetooth o USB, con los controles de PC y a la vez que el táctil. La v1.3 arregla que el táctil le quitase el stick derecho al mando [N v1.3]. Lleva vibración (rumble) y HIDAPI (SDL2).
- **Atrás.** Hace de Escape: cierra menús o pausa. Si el juego no lo usa en 90 fotogramas, cierra la app ([M] `port/src/android_input.c` L30 y L124).
- **Giroscopio y diseño para zurdos:** no hay; están pedidos en los issues #3 y #2.

## Requisitos

- Android 7.0 (API 24) o posterior, con arm64-v8a o armeabi-v7a ([M] `android/app/build.gradle` L26 y L34).
- **Gráficos: OpenGL ES 3.0** en la práctica. El manifiesto declara ES 2.0 ([M] `AndroidManifest.xml` L6) y la guía dice «ES 2.0 or newer», pero:
  - el único contexto ES que intenta crear es el 3.0 ([M] `port/fast3d/gfx_sdl2.cpp` L150–158);
  - compila los shaders como GLSL «300 es» ([M] `port/fast3d/gfx_opengl.cpp` L999–1002);
  - el README del port de PC pide «OpenGL 3.0/ES3.0» ([U] `README.md` L75).
- **Memoria y espacio.** Necesita poca memoria: carga la ROM entera (32 MiB) y un montón de 16 MB. De espacio: 35 MB del APK, 32 MiB de la copia de la ROM y lo que ocupen los mods.
- **Dispositivos.** El autor no publica ninguna lista de dispositivos probados. Las pruebas automáticas del repo corren en emulador ([M] `android/README.md`, «Mod import tests»).

## Issues abiertos que afectan a jugar

- [M] #5 (2026-12-06), «Audio sizzles on Android»: chasquidos de audio en una Retroid Pocket 6. Aún sin respuesta.
  - En [U] hay un fallo parecido abierto: el #222, «Audio buffers improperly without clear cause».
  - El remedio de PC, `Audio.BufferSize`, no se puede cambiar en Android.
- [M] #2 (diseño para zurdos) y #3 (apuntar con giroscopio): mejoras pendientes.
- Del port de PC, que también afectan aquí:
  - [U] #634: MSAA a 16 deja la pantalla en negro;
  - #685: pausar justo al morir congela el juego;
  - #718: el filtrado de tres puntos se ve mal;
  - #713: el mando 8BitDo 64 por Bluetooth no va bien.

## Enlaces

- Repositorio: https://github.com/Mr4xd3mn/perfect-dark-android
- Guía para jugar en Android: https://github.com/Mr4xd3mn/perfect-dark-android/blob/main/android/PLAY_ON_ANDROID.md
- Port de PC original: https://github.com/perfect-dark-pc-port/perfect_dark
- Wiki del port (mods, `pd.ini` y rutas): https://github.com/perfect-dark-pc-port/perfect_dark/wiki
- Decompilación: https://github.com/n64decomp/perfect_dark
- Ni Discord ni web propia, ni en el port de Android ni en el de PC.
- Uso de IA: no lo declara (ni el README ni el campo `ai` de [P]) y no hay coautorías de IA en los commits.

## Qué hace ya el launcher y qué falta

Hará en la primera versión:

- **Instalar y actualizar.**
  - Desde la release, con `asset` `^perfect-dark-android-v[0-9.]+\.apk$`, que cubre los tres nombres publicados y deja fuera `SHA256SUMS.txt`.
  - Comprobará el paquete `org.sdl2.perfectdark` y la firma `fa644814…`.
  - El versionCode sube en cada release (1, 3 y 4) y el versionName coincide con la etiqueta.
- **Abrir el juego.** Abre la pantalla de inicio de la app, la única exportada; el jugador pulsa Play.
- **Desinstalar, preguntando antes.** Dice que la partida se borra y que el launcher no puede copiarla: no hay otra copia. No dice que también se borran los ajustes, los mods importados y la copia de la ROM, que están en el mismo sitio.
- **Enseñar la ficha:** requisitos, pasos (incluido cómo salir de una ROM equivocada), dónde están las partidas (sin acceso) y enlaces.

Falta o se puede añadir:

- **Aviso de que es otra app** (alta): el Perfect Dark de izzy2lost (`com.perfectdark.port`) es otra app. Las partidas no pasan de una a otra, y si el jugador ya lo tiene, conviene decirle que puede conservarlo.
- **Comprobar la ROM antes de jugar** (media). El launcher puede pedirla con SAF y comprobar el tamaño, la cabecera y el MD5 (1.1 o 1.0), y explicar en castellano si no vale.
  - Si es `.v64` o `.n64`, puede pasarla a `.z64` y guardarla en Descargas (MediaStore) para que el jugador la elija luego desde el juego.
  - Motivo: el juego la copia sin mirarla y, si no vale, se queda atascado hasta borrar sus datos.
  - No puede dársela directamente: la app no acepta ficheros de otras (sin VIEW ni SEND) y su selector está dentro del juego.
- **Preparar un mod** (baja). Descomprimir un `.zip` que elija el jugador en una carpeta del almacenamiento compartido (por ejemplo, `Download/PerfectDark/<mod>`), lista para «Choose mod folder».
  - Motivo de la prioridad baja: no hay ningún catálogo de mods con API, y la app ya importa carpetas.
- **Partidas y ajustes: no se puede.**
  - Están en `/data/data/org.sdl2.perfectdark/files/`, fuera del alcance de SAF y de cualquier otra app, y el juego no las exporta. Copiarlas, subirlas a la nube o editar `pd.ini` (por ejemplo, `Audio.BufferSize` para el #5) no es alcanzable.
  - Se podría pedir al autor una exportación por SAF, como la que tienen otros ports.
- **Logros: no aplica.** El juego no tiene.
- **Juego en red: no aplica.** Esta app no lo tiene; solo el otro candidato, y sin probar.
