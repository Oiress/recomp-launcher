# Sonic CD (2011) · RSDKv3 Decompilation (Android)

- Repositorio: RSDKModding/RSDKv3-Decompilation (antes Rubberduckycooly/Sonic-CD-11-Decompilation; GitHub redirige el nombre viejo) · Licencia: propia, «RSDKv3/v4 Decompilation Source Code License v2» (GitHub: «NOASSERTION»). Pide que no haya uso comercial, que los ejecutables salgan con el DLC apagado y que no se repartan datos del juego ([V3] `LICENSE.md`) · Inspeccionado: 2026-12-06
- Última release: 1.3.3 (2025-11-02) · Fichero: `v3-android.zip` (2,4 MB, sha256 `4d420b8fb3214deb30da9647ababc261b4cbdd52298272d9431a12b87fed3a75`) · `asset`: `^v3-android\.zip$` · `apkInZip`: `^app-debug\.apk$` (dentro van `debug/app-debug.apk`, de 6,5 MB, y `debug/output-metadata.json`)
- APK: paquete `com.decomp.rsdkv3` · versión 1.3.3 (versionCode 1, igual en todas) · SDK mínimo 23 (Android 6), objetivo 29 · ABIs arm64-v8a y armeabi-v7a en el mismo APK · OpenGL ES 2.0 · permisos: almacenamiento (`READ`/`WRITE_EXTERNAL_STORAGE` con `requestLegacyExternalStorage`), `BLUETOOTH` y `VIBRATE` (sin internet).
- **Firma: cambia** [A]:
  - 1.3.1 (`RSDKv3.apk`) y 1.3.2: `a0ea2a7299b4bc489e1dbb77df7e4b990513ecfd69152c60061e87d1af49567f` (la misma que RSDKv4 entonces);
  - 1.3.3: `675518a46c52292f9703f134c05b4e12875f9af01b20c2a7ebc86f102a40e427`.
  - Igual que en RSDKv4: la 1.3.3 sale de GitHub Actions con `assembleDebug` en una máquina nueva ([V3] `.github/workflows/build.yml` L70–119), así que lo normal es que cada release futura traiga otra firma.
- Catálogo público (recomplauncher.com): no está. Hay otra ficha de Sonic CD para Android, «Sonic CD RSDKv2 OUYA» (Moonfire2560/RSDKv2-Decompilation-OUYA), que es otro motor y otra versión.
- Qué es: la decompilación del Retro Engine v3 con el que se hizo Sonic CD (2011), la versión rehecha para PC, consolas y móvil. No es el juego de Mega-CD: hace falta el paquete de datos de la versión de 2011.
- Consola en el catálogo: `genesis`. El Mega-CD es un añadido de la Mega Drive y `consoles.ts` no tiene un id propio para él.
- Fuentes abreviadas:
  - **[V3]** RSDKModding/RSDKv3-Decompilation en `2a7fd8b` (2026-10-25).
  - **[A]** APK de las releases 1.3.1, 1.3.2 y 1.3.3 leídos por rangos. **[I]** issues de GitHub. **[G]** guías que enlaza el README: <https://rsdkmodding.com/Guides/Games/SonicCD/Datapack/> y GameBanana. «L…» son líneas.

## Qué pone el jugador

- **`Data.rsdk` de su copia oficial de Sonic CD.** Copias que valen ([V3] `README.md` L5–17):
  - **Steam**: la versión original de 2011, o la de Sonic Origins;
  - Epic y Switch, con Sonic Origins;
  - **iOS y Android** (Google Play o Amazon): ya no se venden, pero quien las compró puede volver a descargarlas.
- **Cómo sacarlo** de tu copia: la guía oficial [G] lo explica para cada versión.
- **Vídeos.** Solo valen los `.ogv` de la versión original de Steam; los de móvil y los de Origins no funcionan ([V3] `README.md` L17; `FAQ.md`). En Android van en `RSDK/v3/videos/` ([V3] `RSDKv3/Video.cpp` L47–88). Sin ellos, el juego funciona, pero sin las escenas de vídeo.
- **Con los datos de móvil** ([V3] `FAQ.md`):
  - las versiones «Sega Forever» pausan con B; se arregla con los scripts decompilados (RSDKv3-Script-Decompilation), como mod;
  - los logos de SEGA y Christian Whitehead se ven a baja resolución con el renderizador por software; se arregla con `HardwareRenderer=true`.
- **Con los de Origins: complicado.** Van cifrados como paquetes de RSDKv5, no traen música ni sonidos, Knuckles y Amy no se pueden elegir y el DLC va apagado en las releases. El FAQ manda a una guía de GameBanana (<https://gamebanana.com/tuts/16686>).
- Para el launcher, lo razonable es recomendar la versión original de Steam o la de móvil.
- No hay hashes publicados: hay varias versiones válidas.

## Preparación

1. Instalar y abrir la app una vez. Pide el permiso de archivos y crea la carpeta `RSDK/v3` en el almacenamiento interno ([V3] `android/app/src/main/java/com/decomp/rsdkv3/RSDKv3.java` L37–44).
2. Copiar `Data.rsdk` (y, si es de Steam, la carpeta `videos`) a `RSDK/v3/`, con un gestor de archivos o desde el PC por cable.
3. Volver a abrirla.

- Funciona en Android 11 y posteriores por lo mismo que RSDKv4: objetivo en API 29 con `requestLegacyExternalStorage` ([V3] `AndroidManifest.xml` L33–34 y L52).
- No hay selector de ficheros ni acepta ficheros de otras apps (sin VIEW ni SEND).
- Sin internet: no tiene ese permiso.

## Partidas

Todo en `{storage}/RSDK/v3/`:

| Fichero | Qué es |
|---|---|
| `SData.bin` | Partidas. Si no existe, lee `SGame.bin` ([V3] `RSDKv3/Userdata.cpp` L100–161) |
| `UData.bin` | Logros y marcadores (L881–925 y L970–978) |
| `settings.ini` | Ajustes |

- Un mod puede llevarse las partidas a su carpeta (redirección de partidas del cargador de mods, [V3] `README.md` L30).
- **Desinstalar no las borra.** Están en el almacenamiento compartido, así que sobreviven a reinstalar cuando cambie la firma.
- Con `UseSteamDir`, la versión de Windows lee las partidas de Steam; en Android no aplica.

## Partidas compartidas con el PC

- **Con la nube del juego de PC `sonic-cd`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-sonic-cd` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [sonic-cd.md](../sonic-cd.md).
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{storage}/RSDK/v3/SData.bin` (fichero) con `{install}/SData.bin` del PC.
  - 1: `{storage}/RSDK/v3/UData.bin` (fichero) con `{install}/UData.bin` del PC.
- **Versiones:** antes de restaurar, el launcher avisa si la copia es de otra versión (compara los tres primeros números).
- **Lo que lee el jugador** (`note`): «La partida y los logros pasan tal cual entre el PC y el móvil. Si en el móvil tu partida se llama SGame.bin (la de las apps oficiales), cámbiale el nombre a SData.bin. Cambia de partida con el juego cerrado.»

## Mods

- **Cargador propio** ([V3] `README.md` L30):
  - cada mod va en `RSDK/v3/mods/<carpeta>/` con su `mod.ini`, y los activos se apuntan en `mods/modconfig.ini`;
  - permite redirigir las partidas y datos de GameConfig en XML.
  - El menú de mods está dentro del menú de desarrollo ([V3] `RSDKv3/Debug.cpp` L95 y L569), que en el móvil no se abre sin teclado: en la práctica se activan en `modconfig.ini`.
- **Son scripts y datos que interpreta el motor, sin código nativo.**
- **Comunidad:**
  - GameBanana: Sonic CD (2011) (<https://gamebanana.com/games/6108>);
  - el tutorial de montaje y mods que enlaza el FAQ (<https://gamebanana.com/tuts/14111>);
  - los scripts decompilados (<https://github.com/RSDKModding/RSDKv3-Script-Decompilation>).
- No hay catálogo con API.

## Logros

- 12, con el nombre puesto en el motor: «88 Miles Per Hour», «Just One Hug is Enough», «Paradise Found», «Take the High Road», «King of the Rings», «Statue Saviour», «Heavy Metal», «All Stages Clear», «Treasure Hunter», «Dr Eggman Got Served», «Just In Time» y «Saviour of the Planet» ([V3] `RSDKv3/Userdata.cpp` L736–747).
- **El juego no los enseña.** Los botones de Achievements y Leaderboards necesitaban código online que no se ha hecho, «though they are still saved in the Udata.bin file» ([V3] `FAQ.md`).
- Se guardan en `RSDK/v3/UData.bin`: 64 enteros de 4 bytes con el progreso de cada uno (100 = conseguido) y después los marcadores (L921–923 y L978).
- **El launcher puede leerlos** con acceso SAF a la carpeta: es justo lo que el juego no enseña.

## Ajustes

`RSDK/v3/settings.ini`, que crea el juego la primera vez, con comentarios ([V3] `RSDKv3/Userdata.cpp` L341–376 y L780–791):

| Sección | Claves |
|---|---|
| `[Dev]` | `DevMenu`, `EngineDebugMode`, `TxtScripts`, `FastForwardSpeed`, `UseSteamDir`, `UseHQModes`, `DataFile` |
| `[Game]` | `Language` (0 inglés … **4 español**; `RetroEngine.hpp` L212); `GameType` (0 original, 1 Origins); `OriginalControls` (estilo del spindash: -1 según la partida, 0 Sonic 2, 1 Sonic CD); `DisableTouchControls`; `DisableFocusPause`; `Platform` (0 PC y consola, 1 móvil) |
| `[Window]` | `VSync`, `ScalingMode`, `ScreenWidth`, `RefreshRate`, `DimLimit`, `HardwareRenderer` (apagado de serie) |

- En Android el motor arranca en modo móvil (`RETRO_GAMEPLATFORM`, [V3] `RSDKv3/RetroEngine.hpp` L128–134); `Platform` lo cambia.
- Como en RSDKv4, la lógica va atada a los fotogramas: con más hercios va más rápido, y se arregla quitando `VSync` o bajando la frecuencia ([V3] `FAQ.md`).

## Controles

- **Táctiles:** la cruceta y el botón los dibujan los scripts del juego (`Data/Sprites/Global/DPad.gif`). `DisableTouchControls` los oculta ([V3] `RSDKv3/Drawing.cpp` L5019–5022).
- **Mando:** por SDL, configurable en `settings.ini` («Controls are completely remappable», [V3] `README.md` L21).

## Requisitos

- Android 6 o más nuevo; 32 o 64 bits.
- OpenGL ES 2.0.
- El permiso de archivos, para la carpeta `RSDK/v3`.

## Issues abiertos que afectan a jugar

7 abiertos; los que tocan a jugar en Android [I]:
- **#180 (2022):** en móviles muy panorámicos, con el renderizador por hardware no se ven las opciones del menú y los tiles se cortan. Sigue pasando con builds de 2023. Con `HardwareRenderer=false` (el valor de serie) no aplica.
- **#229:** parpadeo en los fundidos.
- Los demás son de Windows o de Flatpak (#237, #230 y #272).

## Enlaces

- Repositorio y releases: <https://github.com/RSDKModding/RSDKv3-Decompilation>
- FAQ: <https://github.com/RSDKModding/RSDKv3-Decompilation/blob/master/FAQ.md>
- Cómo sacar los datos de tu copia: <https://rsdkmodding.com/Guides/Games/SonicCD/Datapack/>
- Montaje y mods (GameBanana): <https://gamebanana.com/tuts/14111>
- Mods: <https://gamebanana.com/games/6108>
- Scripts decompilados: <https://github.com/RSDKModding/RSDKv3-Script-Decompilation>

## Qué hace ya el launcher y qué falta

Hará en la primera versión:

- **Instalar** `v3-android.zip` → `debug/app-debug.apk`, comprobando el paquete `com.decomp.rsdkv3`. **La ficha no lleva `signature`**, porque la firma cambia de una release a otra; se explica en `notes`.
- **Actualizar: pedirá desinstalar** cuando cambie la firma. Es seguro, porque los datos y las partidas viven en `RSDK/v3`.
- **Abrir, desinstalar y enseñar la ficha.**

Falta o se puede añadir (lo mismo que en Sonic 1 y 2, con su carpeta):

- **Aviso de desinstalar a medida** (alta). La ficha ya va sin `signature` y con una nota; falta que el aviso de «firmada con otra clave» explique que aquí es lo normal y que las partidas no se pierden.
- **Preparar la carpeta** (alta).
  - Con SAF sobre `RSDK/v3`: copiar el `Data.rsdk` que elija el jugador y, si los tiene, los vídeos `.ogv` de Steam a `videos/`.
  - Aquí no hay firma de paquete que comprobar: el motor de v3 no la mira.
- **Copias de partidas** (alta). `SData.bin`, `UData.bin` y `settings.ini`.
- **Logros leídos del fichero del juego** (alta). Leer `UData.bin` y enseñar los 12 con su nombre. Es la única forma de verlos, porque el juego no los enseña.
- **Ajustes** (media). Idioma (`Language=4`), `OriginalControls`, `DisableTouchControls`, `HardwareRenderer` y `VSync`, a petición del jugador y con el juego cerrado.
- **Mods** (baja). Copiar una carpeta o un `.zip` a `RSDK/v3/mods/` y activarlo en `modconfig.ini`; enlazar GameBanana y los scripts decompilados.
