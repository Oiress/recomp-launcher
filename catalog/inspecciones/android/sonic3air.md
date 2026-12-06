# Sonic 3 & Knuckles · Sonic 3 A.I.R. (Android)

> **Conclusión: no entra en el catálogo por la regla.** El APK lleva dentro recursos de juegos de SEGA:
> - música de Sonic 1 y Sonic 2 en OGG, la voz «SEGA» y los sonidos del Super Peel Out de Sonic CD;
> - diez temas sacados de la ROM del prototipo de Sonic 3;
> - gráficos de Sonic 3 (fuentes, vistas previas de las zonas, fondos del título).
>
> Lo demás encaja: firma propia y estable, ROM elegida dentro de la app y mods. Queda documentado por si el usuario decide hacer una excepción.

- Repositorio: Eukaryot/sonic3air · Licencia: GPL-3.0 para el código. El README recuerda que los personajes, el arte y la música de Sonic son de SEGA y prohíbe el uso comercial ([S] `README.md` L8–17) · Inspeccionado: 2026-12-06
- Última release con APK: v26.03.28.0-stable (2026-03-28) · Fichero: `sonic3air_game.apk` (41,7 MB, sha256 `915fbf525efadfff06ed27923f8aead490ff29723b87445fbf172e1a4b476838`) · `asset` (si entrara): `^sonic3air_game\.apk$`
  - Las dos releases más nuevas (v26.07.12.1-test y v26.08.15.0-test) son preliminares y no traen APK. El launcher las salta: busca la release más nueva que tenga el fichero, y la ficha no pide preliminares.
- APK: paquete `org.eukaryot.sonic3air` · versión 26.03.28.0 (versionCode 1, igual en todas) · SDK mínimo 23 (Android 6), objetivo 29 · ABIs arm64-v8a, armeabi-v7a, x86 y x86_64 en el mismo APK · OpenGL ES 2.0 · permisos: `WRITE_EXTERNAL_STORAGE` (con `requestLegacyExternalStorage`), `INTERNET`, `BLUETOOTH` y `VIBRATE` ([S] `AndroidManifest.xml` L44–50 y L63–69; `build.gradle` L17–24).
- **Firma estable y propia del autor** [A]:
  - v1 y v2, certificado «CN=Eukaryot» (de 2020, válido hasta 2045), SHA-256 `340b403e3078f04fbd27f242eeebe9ccbe5bbd2137509f6b318ac38eba4a2aea`;
  - la misma en las seis releases con APK que he mirado, de v22.09.10.0 (2022) a v26.03.28.0 (hay ocho con APK).
- Catálogo público (recomplauncher.com): ficha `sonic3air` («Sonic 3 & Knuckles», genesis; Windows, Linux, macOS y Android; 1.970.718 descargas). Paquete, firma y SDK mínimo coinciden [P]. Tiene icono, carátula, fondo y logo propios, y responden.
- Qué es: un remaster de Sonic 3 & Knuckles hecho por fans, con motor propio (Oxygen Engine). Ejecuta la lógica del juego traducida a su lenguaje de scripts y saca de la ROM los gráficos, los niveles y la música. No es una decompilación: en el catálogo sería `port`.
- Fuentes abreviadas:
  - **[S]** Eukaryot/sonic3air en `e2891d6` (2026-12-05). Las rutas cortas son de `Oxygen/sonic3air/` y `Oxygen/oxygenengine/`.
  - **[W]** sonic3air.org: portada, FAQ y página de Android, leídas el 2026-12-06.
  - **[A]** APK de las releases leídos por rangos. De los paquetes `audiodata.bin` y `gamedata.bin` del APK de v26.03.28.0 solo he mirado los nombres de los ficheros que llevan.
  - **[P]** catálogo público de recomplauncher.com. **[G]** GitHub (PR y ajustes del repositorio). «L…» son líneas.

## Por qué no entra

1. **El APK lleva recursos de SEGA.** Van en `assets/data/audiodata.bin` y `assets/data/gamedata.bin` [A], los paquetes de la carpeta `data/` del repositorio:
   - **Música y sonidos de otros juegos** (`data/audio/original/`, [S] `audio_default.json` L57–58, L112, L349 y L353–354):
     - `sonic1_boss.ogg` y `sonic2_boss.ogg`: la música de los jefes de Sonic 1 y Sonic 2;
     - `supertheme_sonic2.ogg`: la de Super Sonic de Sonic 2;
     - `sfxFF_sega.ogg`: la voz «SEGA» del arranque;
     - `scd_peelout_charge.ogg` y `scd_peelout_release.ogg`: el Super Peel Out de Sonic CD.
   - **Diez temas del prototipo de Sonic 3** en formato SMPS (`proto07_cnz1.smps`…`proto2E_unused.smps`). Cada uno lleva un comentario con la posición de la ROM del prototipo de la que sale (L135–157).
   - **Gráficos y datos de Sonic 3** [A]:
     - las fuentes del juego (`sonic3_fontB.png` y `sonic3_fontC.png`);
     - 51 vistas previas de las zonas (`sprites/zone_preview`);
     - los fondos y el título de la pantalla de inicio, y fondos de Death Egg;
     - trozos de mapa de Marble Garden y los de varias zonas (`rawdata/zone*/layout_act*.bin`).
   - Otra parte es obra de los fans (el Drop Dash, los menús, los logros), pero lo de arriba es de SEGA o sale de sus juegos.
   - Con la regla del catálogo (un APK con datos del juego con copyright no entra), no entra. Hacer una excepción lo decide el usuario: es, con diferencia, el más descargado de este grupo.
2. **Su comunidad no quiere launchers.** El PR #59 («Add RecompLauncher support», 2026-11-11) añadía un `recomplauncher.json` y un argumento `-game=` para pasarle la ROM [G]:
   - tuvo tres comentarios en contra: por el uso de IA y porque no ven que aporte nada al juego;
   - sigue abierto, sin respuesta de Eukaryot.
   - Este launcher no necesita nada del repositorio para instalarlo, pero conviene saberlo.

## Qué pone el jugador

- **La ROM de Steam de «Sonic 3 & Knuckles»:** `Sonic_Knuckles_wSonic3.bin`, de 4 MiB (4.194.304 bytes).
  - Está en la carpeta «uncompressed ROMs» de «SEGA Mega Drive & Genesis Classics» en Steam [W].
  - Se retiró de la tienda en mayo de 2022; la web enlaza otras formas legales de conseguirla [W].
  - Hace falta un PC o un Mac para sacarla de Steam [W].
- **El juego la comprueba** ([S] `ConfigurationImpl.cpp` L33–46; `ResourcesCache.cpp` L265–279):
  - mira el tamaño;
  - cambia un byte en `0x2001F0` y calcula su hash propio (Murmur2 de 64 bits), que tiene que dar `0x344983ffcfeff8cb`.
  - Otra ROM de Sonic 3 & Knuckles no vale si no es idéntica a la de Steam.
- **El APK no lleva la ROM**, pero sí los recursos de «Por qué no entra».

## Preparación

1. Instalar y abrir la app. La primera pantalla puede tardar 15 segundos o más en negro antes del aviso legal [W].
2. Sale un aviso de que hace falta la ROM de Steam. Al pulsar «OK» se abre el selector de ficheros de Android (`ACTION_OPEN_DOCUMENT`) ([S] `GameLoader.cpp` L78–84; `GameActivity.java` L286–298).
3. Elegir `Sonic_Knuckles_wSonic3.bin`, copiada antes al móvil. Da igual dónde: la web propone `Download` [W].

- **Si no sale en el selector**, se abre desde un gestor de archivos o desde Google Drive con «Abrir con» → Sonic 3 A.I.R. [W]:
  - la app acepta ficheros `application/octet-stream` en `IntentReceiverActivity` ([S] `AndroidManifest.xml` L102–109; `GameActivity.java` L66–75 y L223–228);
  - funciona mejor con el juego cerrado.
- **La ROM se queda copiada** en `{data}/Sonic_Knuckles_wSonic3.bin`, con el byte cambiado, y no se vuelve a pedir ([S] `ResourcesCache.cpp` L287–299).
- **El launcher podría dársela.** Bastaría un `ACTION_VIEW` con la ROM, tipo `application/octet-stream` y permiso de lectura: la app la lee igual que si llegara de un gestor de archivos (lee como mucho 4 MiB).

## Partidas

Todo va en `{data}` (`Android/data/org.eukaryot.sonic3air/files/`, la ruta que da `SDL_AndroidGetExternalStoragePath`; [S] `EngineMain.cpp` L367–375):

| Fichero | Qué es |
|---|---|
| `storage/s3air_saveslots.bin` | Las ranuras de partida (claves `SRAM_Saveslots` y `SRAM_SaveslotsExt`; [S] `scripts/general/saveslots.lemon` L395–396) |
| `storage/s3air_competitionmode.bin` | Récords del modo competición (L356) |
| `storage/s3air_bluesphere.bin` | Progreso de Blue Sphere (`scripts/general/bluesphere/bluespheregame.lemon` L1054) |
| `storage/s3air_achievements.bin` y `storage/s3air_unlocks.bin` | Logros, secretos desbloqueados y actos terminados ([S] `PlayerProgress.cpp` L101–106 y L152–175) |
| `savestates/` | Estados de guardado ([S] `EngineMain.cpp` L544) |
| `settings.json` y `settings_input.json` | Ajustes y controles (L451–452) |
| `Sonic_Knuckles_wSonic3.bin` | La copia de la ROM |
| `mods/` | Mods |
| `logfile.txt` | Registro (L250) |

- Los `.bin` de `storage/` usan el formato «OXY.PDATA» de Oxygen: una cabecera y luego pares de clave y datos ([S] `_master_image_template/doc/misc/PersistentDataFormat.txt`).
- **Desde otra app no se llega:** Android 11 y posteriores cierran `Android/data` a las demás apps. Desde el PC por cable, sí.
- **Desinstalar lo borra todo**, también la copia de la ROM.
- `allowBackup="true"` sin reglas: la copia de seguridad de Google puede llevárselo ([S] `AndroidManifest.xml` L66).
- La versión de PC guarda los mismos ficheros en su carpeta `Sonic3AIR` ([S] `EngineDelegate.cpp` L47), así que las partidas se pueden pasar de uno a otro con el cable.

## Mods

- **Formato propio de Oxygen.** Cada mod es una carpeta o un `.zip` en `{data}/mods/`, y los activos se apuntan en `mods/active-mods.json` ([S] `ModManager.cpp` L27–36 y L99). La app crea `mods/` la primera vez ([S] `GameActivity.java` L55–64).
- Traen scripts (lemonscript, que interpreta el motor), sprites, sonidos y ajustes. **No traen código nativo.**
- **Instalarlos en Android** (Opciones → Sistema → explorador de archivos del juego [W]):
  - «Import file...» abre el selector de Android y copia el fichero elegido, hasta 1 GB, a la carpeta en la que esté el explorador ([S] `ImGuiFileBrowser.cpp` L322–335; `GameActivity.java` L159);
  - los `.zip` de `mods/` se cargan sin descomprimirlos (L75–95);
  - después se activan en el menú de mods del juego.
- **Comunidad:** GameBanana, Sonic 3 A.I.R. (<https://gamebanana.com/games/6878>):
  - unos 6.500 mods sumando sus categorías, sobre todo skins y mods de scripts;
  - 11.600 suscriptores.
- **Documentación:** `Modding.pdf` y mods de ejemplo en `_master_image_template/doc/` [S].

## Logros

- 18 propios de A.I.R. («Attracted to shiny things», «Double dose of stars», «Going Hyper»…; [S] `SharedDatabase.h` L137–154; `SharedDatabase.cpp` L57–74). Se ven dentro del juego, en Extras ([S] `menu/ExtrasMenu.cpp`).
- También hay secretos que se desbloquean jugando: Blue Spheres, modo competición, modo de depuración, Drop Dash, Super Peel Out, Knuckles & Tails, selección de nivel y velocidad del juego (los nombres de `images/secrets` [A]).
- Se guardan en `{data}/storage/s3air_achievements.bin` (clave `Achievements`). El launcher no llega a esa carpeta.

## Ajustes

- **Dónde.** `{data}/settings.json` y `settings_input.json`, que escribe el juego. Claves ([S] `Configuration.cpp` L478–598):
  - `RenderMethod` (OpenGL por hardware, OpenGL por software o software), `Fullscreen` y `FrameSync`;
  - `Upscaling`, `Backdrop`, `Filtering` y `Scanlines`;
  - `Volume`, `MusicVolume` y `SoundVolume`;
  - `PerformanceDisplay`;
  - y las opciones de juego del menú.
- **Renderizador.** La web recomienda dejar OpenGL por hardware y cambiarlo solo si hay fallos gráficos [W].
- **Banda sonora remasterizada.** No va en el APK:
  - se descarga desde las opciones del juego, de sonic3air.org: `audioremaster.bin`, 131,7 MB;
  - va a `{data}/data/` ([S] `RemasteredMusicDownload.cpp` L45–51; `GameActivity.java` L333–347).
  - Por esto y por el aviso de versiones nuevas (`gameserver.sonic3air.org`, [S] `ConfigurationImpl.cpp` L52–53 y L86–87) pide internet.
- Desde fuera no se pueden leer ni cambiar: están en `{data}`.

## Controles

- **Táctiles:** mando virtual en pantalla. Los botones se pueden colocar desde las opciones ([S] `OptionsMenu.cpp` L614 y L680).
- **Mando:** por SDL, Bluetooth o USB.
- Los menús solo se manejan con el mando virtual o con uno de verdad: tocar las opciones no hace nada [W].
- Solo en horizontal ([S] `AndroidManifest.xml` L83).

## Requisitos

- Android 6 o más nuevo; ARM o x86, de 32 o 64 bits.
- OpenGL ES 2.0.
- Unos 45 MB instalado, más los 4 MiB de la copia de la ROM y, si se quiere, 132 MB de la banda sonora remasterizada.
- En móviles poco potentes puede no llegar a 60 fps [W].
- Un PC o un Mac para sacar la ROM de Steam [W].

## Issues abiertos que afectan a jugar

- El repositorio tiene los issues desactivados [G]; el soporte va por el Discord oficial [W].
- La web avisa de dos cosas: la pantalla negra de 15 segundos o más al arrancar y el rendimiento en móviles modestos [W].

## Enlaces

- Repositorio y releases: <https://github.com/Eukaryot/sonic3air>
- Web: <https://sonic3air.org/>
- Android: <https://sonic3air.org/android/android.html>
- Manual (PDF): <https://sonic3air.org/Manual.pdf>
- Mods: <https://gamebanana.com/games/6878>
- Discord: <https://dc.railgun.works/s3air>

## Qué hace ya el launcher y qué falta

- **Nada: no se añade**, por la regla (recursos de SEGA dentro del APK).
- **Si el usuario hace una excepción,** con la ficha que acompaña a este informe el launcher ya:
  - instala y actualiza `sonic3air_game.apk` de la última release estable (salta las de prueba, que no traen APK);
  - comprueba el paquete y la firma `340b403e…`, que no ha cambiado desde 2022. Con el versionCode siempre en 1, actualiza encima porque la firma es la misma;
  - reconoce «v26.03.28.0-stable» como la versión 26.03.28.0 que tiene instalada;
  - abre, desinstala y enseña la ficha.
- **Y faltaría:**
  - **Darle la ROM** (alta). Elegirla con el selector del launcher, mirar que tiene 4 MiB y pasársela con `ACTION_VIEW` (`application/octet-stream`). Es lo único de la preparación que el launcher puede hacer por el jugador. Comprobar el hash de A.I.R. también se puede (Murmur2 de 64 bits sobre la ROM con el byte cambiado).
  - **Aviso al desinstalar** (alta). Todo está en `{data}` y se borra con la app. Para guardarlo, copiar `Android/data/org.eukaryot.sonic3air/files/storage` desde un PC.
  - **Partidas, logros, ajustes y mods: no se puede.** Están en `{data}`, fuera del alcance de las demás apps desde Android 11. Solo cabe enlazar GameBanana y explicar «Import file...».
