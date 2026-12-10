# Sonic the Hedgehog 1 y 2 (2013) · RSDKv4 Decompilation (Android)

- Repositorio: RSDKModding/RSDKv4-Decompilation (antes Rubberduckycooly/Sonic-1-2-2013-Decompilation; GitHub redirige el nombre viejo) · Licencia: propia, «RSDKv3/v4 Decompilation Source Code License v2» (GitHub: «NOASSERTION»). Pide que no haya uso comercial, que los ejecutables salgan con el DLC apagado y que no se repartan datos del juego ([V4] `LICENSE.md`) · Inspeccionado: 2026-12-06
- Última release: 1.3.3 (2025-11-02) · Fichero: `v4-android.zip` (2,8 MB, sha256 `1807a029bf9254518dc4eb6e14622c09827baa3bafbe03ef79c5cea617f6dc55`) · `asset`: `^v4-android\.zip$` · `apkInZip`: `^app-debug\.apk$` (dentro van `debug/app-debug.apk`, de 7,9 MB, y `debug/output-metadata.json`; el launcher compara solo el nombre del fichero)
- APK: paquete `com.decomp.rsdkv4` · versión 1.3.3 (versionCode 1, igual en todas) · SDK mínimo 23 (Android 6), objetivo 29 · ABIs arm64-v8a y armeabi-v7a en el mismo APK · OpenGL ES 2.0 · permisos: almacenamiento (`READ`/`WRITE_EXTERNAL_STORAGE` con `requestLegacyExternalStorage`), `INTERNET`, `BLUETOOTH` y `VIBRATE`.
- **Firma: cambia** [A]:
  - 1.3.1 (`RSDKv4.apk`) y 1.3.2: `a0ea2a7299b4bc489e1dbb77df7e4b990513ecfd69152c60061e87d1af49567f`, la misma que RSDKv3 en esas versiones;
  - 1.3.3: `cf241f69b92b1b55dbd26e47dffe3c9422ae07983c4a08e57e214b360571b815`.
  - La 1.3.3 sale de GitHub Actions con `assembleDebug` en una máquina nueva ([V4] `.github/workflows/build.yml` L70–118). Cada compilación crea su propia clave de depuración, así que **lo normal es que cada release futura venga con otra firma** y no se pueda instalar encima.
- Catálogo público (recomplauncher.com): no está.
- Qué es: la decompilación del Retro Engine v4 y de los menús de Sonic 1 y Sonic 2 (2013), las versiones rehechas para móvil. No es la ROM de Mega Drive: hace falta el paquete de datos de esas versiones.
- Fuentes abreviadas:
  - **[V4]** RSDKModding/RSDKv4-Decompilation en `af95198` (2026-10-28).
  - **[A]** APK de las releases 1.3.1, 1.3.2 y 1.3.3 leídos por rangos. **[I]** issues de GitHub. **[G]** guías que enlaza el README: <https://rsdkmodding.com/Guides/Games/Sonic1-2/Datapack/> y GameBanana. «L…» son líneas.

## Qué pone el jugador

- **`Data.rsdk` de su copia oficial** de Sonic 1 o de Sonic 2 (2013). Copias que valen, según el README ([V4] `README.md` L5–17):
  - **Android (Google Play o Amazon)** o iOS. Ya no se venden, pero quien los compró puede volver a descargarlos desde su historial.
  - **Sonic Origins** (Steam, Epic o Switch).
- **De la versión de móvil.** La guía oficial explica cómo sacar el paquete de datos de tu copia: en la app de Android va dentro del propio APK del juego, con otro nombre, y basta con sacarlo y llamarlo `Data.rsdk` [G].
  - Con las versiones «Sega Forever», B pausa el juego y se empieza con una vida en vez de tres. Se arregla con los scripts decompilados (RSDKv4-Script-Decompilation), que se ponen como mod ([V4] `FAQ.md`).
- **De Sonic Origins: complicado.**
  - Sus ficheros van cifrados como paquetes de RSDKv5: hay que reempaquetarlos o usar el modo de carpeta de datos.
  - No traen música ni sonidos: hay que añadir los de la versión de móvil.
  - Les faltan recursos de los menús, y sin ellos se cierra al abrir el menú principal o la pausa.
  - Amy no se puede elegir y el DLC va apagado en las releases.
  - Todo esto está en el FAQ, con una guía de GameBanana (<https://gamebanana.com/tuts/16686>). Para el launcher, lo razonable es recomendar la versión de móvil.
- **Un juego por instalación.** La app solo lee `RSDK/v4/Data.rsdk`. Para cambiar de Sonic 1 a Sonic 2 hay que cambiar ese fichero. Hay un issue abierto que pide poder elegir (#429).
- No hay hashes publicados: hay varias versiones válidas (anteriores a Sega Forever, Sega Forever y Origins).

## Preparación

1. Instalar y abrir la app una vez. Al arrancar pide el permiso de archivos y crea la carpeta `RSDK/v4` en el almacenamiento interno ([V4] `android/app/src/main/java/com/decomp/rsdkv4/RSDKv4.java` L37–44).
2. Copiar `Data.rsdk` a `RSDK/v4/`, con un gestor de archivos o desde el PC por cable.
3. Volver a abrirla.

- Funciona en Android 11 y posteriores: con el objetivo en API 29, Android sigue respetando `requestLegacyExternalStorage`, y con el permiso concedido la app lee y escribe en `RSDK/v4` ([V4] `AndroidManifest.xml` L33–34 y L55).
- No hay selector de ficheros ni acepta ficheros de otras apps (sin VIEW ni SEND).
- Si falta `Data.rsdk`, el motor no arranca y no avisa en el móvil. En PC deja un `usage.txt` con instrucciones, pero lo escribe en una ruta relativa que en Android no es esa carpeta ([V4] `RSDKv4/RetroEngine.cpp` L480–520).

## Partidas

Todo en `{storage}/RSDK/v4/` (`/storage/emulated/0/RSDK/v4/`):

| Fichero | Qué es |
|---|---|
| `SData.bin` | Las ranuras de partida. Si no existe, lee `SGame.bin`, el nombre de las versiones de móvil ([V4] `RSDKv4/Userdata.cpp` L45–115) |
| `UData.bin` | Logros (64 enteros) y marcadores (128) (L798–850 y L886) |
| `settings.ini` | Ajustes (L226–232) |

- **Traer la partida de la app oficial.** El README lo explica para las versiones anteriores a Sega Forever: copiar `Android/data/com.sega.sonic1` (o `sonic2`) `/SGame.bin` a la carpeta de la decompilación con el nombre `SData.bin` ([V4] `README.md` L19).
- **Un mod puede llevarse las partidas a su carpeta** (`RedirectSaveRAM` en su `mod.ini`; [V4] `RSDKv4/ModAPI.cpp` L136–138 y L215).
- **Desinstalar no las borra.** `RSDK/v4` está en el almacenamiento compartido, así que sobreviven a reinstalar (lo que hará falta cuando cambie la firma).
- **Ojo al cambiar de juego.** Sonic 1 y Sonic 2 usarían los mismos `SData.bin` y `UData.bin`: hay que apartarlos antes de cambiar `Data.rsdk`.

## Partidas compartidas con el PC

- **Con la nube del juego de PC `sonic-1-2`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-sonic-1-2` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [sonic-1-2.md](../sonic-1-2.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/RSDK/v4/SData.bin` (fichero) con `{install}/SData.bin` del PC.
  - 1: `{storage}/RSDK/v4/UData.bin` (fichero) con `{install}/UData.bin` del PC.
- **Versiones:** antes de restaurar, el launcher avisa si la copia es de otra versión (compara los tres primeros números).
- **Lo que lee el jugador** (`note`): «La partida y los logros pasan tal cual entre el PC y el móvil. En los dos tiene que estar el mismo juego, Sonic 1 o Sonic 2: usan los mismos nombres de fichero. Si en el móvil tu partida se llama SGame.bin (la de las apps oficiales), cámbiale el nombre a SData.bin. Cambia de partida con el juego cerrado.»

## Mods

- **Cargador propio** ([V4] `README.md` L22–23; `RSDKv4/ModAPI.cpp` L58–100 y L160–220):
  - cada mod va en `RSDK/v4/mods/<carpeta>/` con su `mod.ini`;
  - los activos se apuntan en `mods/modconfig.ini`, sección `[mods]`, que también escribe el propio motor (L350–356);
  - permite llevar las partidas aparte, logros propios, datos de GameConfig en XML, forzar Sonic 1 y saltar el menú de inicio (L200–223).
- **Son scripts y datos que interpreta el motor, sin código nativo:** un mod no ejecuta nada fuera del juego.
- **Comunidad:**
  - GameBanana: Sonic the Hedgehog (2013) (<https://gamebanana.com/games/6620>) y Sonic 2 (2013) (<https://gamebanana.com/games/6526>);
  - el tutorial de montaje y mods que enlaza el FAQ (<https://gamebanana.com/tuts/14066>);
  - los scripts decompilados (<https://github.com/RSDKModding/RSDKv4-Script-Decompilation>), que arreglan los fallos de los datos de Sega Forever y de las pantallas muy anchas.
- No hay catálogo con API ni instalador de mods dentro del juego para Android.

## Logros

- 12 por juego, definidos en el propio motor: «Ramp Ring Acrobatics»… «Beat The Clock» en Sonic 1, y «Quick Run»… «Beat the Clock» en Sonic 2 ([V4] `RSDKv4/RetroEngine.cpp` L448–474).
- Se ven dentro del juego: menú principal → Achievements. El botón sale porque `onlineActive` está activado de serie ([V4] `NativeObjects/MenuControl.cpp` L30–37; `RetroEngine.hpp` L389).
- Se guardan en `RSDK/v4/UData.bin`: 64 enteros de 4 bytes con el progreso de cada uno (100 = conseguido) y después 128 marcadores ([V4] `RSDKv4/Userdata.cpp` L826–845, L886 y L897–905).
- **Los escribe el propio juego en el almacenamiento compartido:** el launcher puede leerlos si el jugador le da acceso a la carpeta con SAF.

## Ajustes

`RSDK/v4/settings.ini`, que crea el juego la primera vez ([V4] `RSDKv4/Userdata.cpp` L234–330):

| Sección | Claves |
|---|---|
| `[Dev]` | `DevMenu`, `EngineDebugMode`, `TxtScripts`, `FastForwardSpeed`, `UseHQModes`, `DataFile` (y `DataFile2`–`4`) |
| `[Game]` | `Language` (0 inglés … **4 español**; `RetroEngine.hpp` L240–252), `GameType`, `SkipStartMenu`, `DisableFocusPause` |
| `[Network]` | `Host`, `Port` (el 2P VS por red de Sonic 2, [V4] `README.md` L24) |
| `[Window]` | `VSync`, `ScalingMode`, `ScreenWidth`, `RefreshRate`, `DimLimit` |
| `[Audio]` | `BGMVolume`, `SFXVolume` |
| `[Controller 1]` | Botones del mando y zonas muertas |

- El FAQ avisa de que la lógica va atada a los fotogramas: con una frecuencia de pantalla más alta, el juego va más rápido. Se arregla quitando `VSync` o bajando la frecuencia ([V4] `FAQ.md`).
- Con pantallas muy anchas, algunos actos pueden atascar o matar al personaje al final; se arregla con los scripts decompilados ([V4] `FAQ.md`).

## Controles

- **Táctiles:** los del propio juego. Sonic 1 y 2 (2013) se hicieron para móvil y sus scripts dibujan la cruceta y el botón.
- **Mando:** por SDL, configurable en `settings.ini`.

## Requisitos

- Android 6 o más nuevo; 32 o 64 bits (arm64-v8a o armeabi-v7a).
- OpenGL ES 2.0.
- El permiso de archivos, para la carpeta `RSDK/v4`.

## Issues abiertos que afectan a jugar

16 abiertos; los que tocan a Android [I]:
- **#429:** no se puede cambiar de juego (un `Data.rsdk` por instalación). Los responsables querían traer el sistema de carpetas de RSDKv5, pero no se hizo; sigue abierto como petición.
- **#460:** menús de tamaño raro con un paquete de datos de Sega Forever, aunque jugando desde Winlator, no desde esta app.
- **#422:** compatibilidad con Android 4.2, que no aplica (el SDK mínimo es 23).

## Enlaces

- Repositorio y releases: <https://github.com/RSDKModding/RSDKv4-Decompilation>
- FAQ: <https://github.com/RSDKModding/RSDKv4-Decompilation/blob/main/FAQ.md>
- Cómo sacar los datos de tu copia: <https://rsdkmodding.com/Guides/Games/Sonic1-2/Datapack/>
- Montaje y mods (GameBanana): <https://gamebanana.com/tuts/14066>
- Mods: <https://gamebanana.com/games/6620> (Sonic 1) y <https://gamebanana.com/games/6526> (Sonic 2)
- Scripts decompilados: <https://github.com/RSDKModding/RSDKv4-Script-Decompilation>

## Qué hace ya el launcher y qué falta

Hará en la primera versión:

- **Instalar.**
  - Descarga `v4-android.zip`, saca `debug/app-debug.apk` con `apkInZip` `^app-debug\.apk$` y comprueba el paquete `com.decomp.rsdkv4`.
  - **La ficha no lleva `signature`**: la firma cambia de una release a otra, así que se explica en `notes`.
  - El versionCode es siempre 1: Android deja instalar encima con el mismo número si la firma coincide.
- **Actualizar: casi siempre pedirá desinstalar.**
  - Si la release nueva trae otra firma, el launcher ya lo detecta y pide desinstalar antes.
  - Aquí es seguro: los datos y las partidas están en `RSDK/v4`, fuera de la app, y no se borran.
- **Abrir, desinstalar y enseñar la ficha:** requisitos, pasos, `RSDK/v4` como sitio de las partidas y enlaces.

Falta o se puede añadir:

- **Aviso de desinstalar a medida** (alta). Ya está decidido: la ficha va sin `signature` y con una nota. Falta que el aviso de «firmada con otra clave» diga que aquí es lo normal y que las partidas no se pierden, porque están en `RSDK/v4`. El texto genérico avisa de lo contrario.
- **Preparar la carpeta** (alta).
  - Pedir con SAF acceso a `RSDK/v4`. Si no existe, el jugador puede crearla desde el propio selector, o abrir el juego una vez.
  - Que el jugador elija su `Data.rsdk` con el selector, y copiarlo allí.
  - Antes de copiarlo, comprobar que empieza por `RSDKvB`, que es lo que mira el motor ([V4] `RSDKv4/Reader.cpp` L40–46). Un paquete de Origins sin reempaquetar no lo cumple, y así se puede explicar por qué no vale.
  - Es lo que más cuesta a un jugador hoy: no hay selector dentro de la app.
- **Copias de partidas** (alta). Con esa misma carpeta, guardar y restaurar `SData.bin`, `UData.bin` y `settings.ini`. Sirve también para cambiar entre Sonic 1 y Sonic 2 sin mezclar partidas (apartar y traer los de cada juego).
- **Logros leídos del fichero del juego** (media). Leer `UData.bin` (64 enteros) y enseñar cuáles hay, con los nombres que trae el motor. Es un fichero que escribe el propio juego, así que entra en lo permitido.
- **Ajustes** (media).
  - Idioma (`Language=4`, español), `VSync`, `ScreenWidth`, `SkipStartMenu` y volumen en `settings.ini`, con SAF.
  - Solo cuando el jugador lo pida, y con el juego cerrado (el juego lo reescribe al salir).
- **Mods** (baja).
  - Copiar a `RSDK/v4/mods/` una carpeta o un `.zip` que elija el jugador y apuntarlo en `modconfig.ini`.
  - Dejar a mano los scripts decompilados para los datos de Sega Forever.
  - Sin catálogo con API: solo enlaces a GameBanana.
- **Pasar el paquete de datos desde la app oficial: no se puede.** El APK del juego oficial instalado no es accesible para el launcher; el jugador tiene que darle el fichero.
