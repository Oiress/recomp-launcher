# Sonic Mania · RSDKv5 Decompilation (Android)

- Repositorio: RSDKModding/RSDKv5-Decompilation · Licencia: propia, «RSDKv5(U) Decompilation Source Code License v2.1» (GitHub: «NOASSERTION»). Pide que no haya uso comercial, que todo ejecutable salga con el DLC apagado, que se cite a los autores y que no se repartan datos del juego ([V5] `LICENSE.md` L10–20) · Inspeccionado: 2026-12-06
- Última release: v1.1.1 (2025-11-01) · Fichero: `v5-android.zip` (15,3 MB, sha256 `611e4ed6934186a56aaab663c638615a603f6ad77633cd5f9bc57d57415873a6`) · `asset`: `^v5-android\.zip$` · `apkInZip`: `^rsdkv5_mania\.apk$`
- Qué hay en el zip [A]:
  - `rsdkv5_mania.apk` (7,7 MB): RSDKv5 con Sonic Mania dentro, compilado con `RETRO_REVISION=2`;
  - `rsdkv5u_mania.apk` (8,1 MB): lo mismo sobre RSDKv5U (`RETRO_REVISION=3`), la revisión del motor de Sonic Origins, que además carga juegos de v3 y v4 (Sonic CD, Sonic 1 y 2) ([V5] `FAQ.md`). Para Mania basta la primera;
  - `mods/`: `MTC` (controles táctiles), `UWM` (Mania panorámico, hasta 510 píxeles de ancho), `GLShaders` y un `modconfig.ini` que activa los tres.
  - Los dos APK tienen el mismo paquete y la misma firma: instalar uno sustituye al otro [A].
- APK: paquete `org.rems.rsdkv5` · versión 1.1.1 (versionCode 100) · SDK mínimo 21 (Android 5.0), objetivo 33 · ABIs arm64-v8a y armeabi-v7a · OpenGL ES 2.0 (lo comprueba al abrir) · permisos declarados: almacenamiento (incluido `MANAGE_EXTERNAL_STORAGE`) y `BLUETOOTH`, aunque los ficheros los abre por SAF y no pide esos permisos.
- **Firma estable, pero no prueba nada:**
  - v2, certificado SHA-256 `be55f5dcb20b5c43788de9de3b77afa87c70792c21cf2198184c6c1b0865fce9`, el mismo en v1.1.0 y v1.1.1 [A];
  - la clave está **dentro del repositorio** (`android/release-key.jks`), con la contraseña `retroengine` escrita en `android/app/build.gradle` L32–45. Cualquiera puede firmar un APK con ella: la firma solo dice que viene de alguien que tiene el repositorio, que es público.
  - v1.0.0 (2022) publicaba un `Android.rar`, no un APK.
- Catálogo público (recomplauncher.com): no está.
- **El repositorio de Sonic Mania no hace falta.** RSDKModding/Sonic-Mania-Decompilation no publica nada para Android. La compilación de Android de RSDKv5 ya mete la lógica de Mania en el APK: su CI descarga ese repositorio y lo compila como `libGame.so` ([V5] `.github/workflows/build.yml` L104–178). La versión de Mania es la 1.06, la última de Steam (Plus) ([MD] `README.md`, `GAME_VERSION`).
- Consola en el catálogo: `pc`. Salió a la vez en PC y consolas, y los datos que se pueden usar salen de la versión de PC.
- Fuentes abreviadas:
  - **[V5]** RSDKModding/RSDKv5-Decompilation en `191d7ae` (2026-10-04).
  - **[MD]** RSDKModding/Sonic-Mania-Decompilation (README y `SonicMania/Objects`, leídos en GitHub el 2026-12-06).
  - **[A]** el zip de v1.1.0 y v1.1.1 y sus dos APK, leídos por rangos (los `mod.ini` y el `modconfig.ini`, leídos dentro del zip). **[I]** issues de GitHub. **[N]** notas de la release v1.1.1. «L…» son líneas.

## Qué pone el jugador

- **`Data.rsdk` de su copia oficial de Sonic Mania (Plus)** ([MD] `README.md` L1–12):
  - de **Steam o Epic**: está en la carpeta del juego;
  - de Switch, PS4 o Xbox One, si sabe sacarlo de su consola.
- **La versión de Netflix no vale**, y no va a valer: el FAQ de Mania lo descarta ([MD] `README.md` L12 y su FAQ).
- **Mania Plus (Encore, Mighty y Ray) no se puede jugar con la release**, aunque el jugador tenga el DLC.
  - La licencia obliga a que los ejecutables que se reparten salgan con el DLC apagado, y el CI compila con `RETRO_DISABLE_PLUS` ([V5] `LICENSE.md` L10–14; `.github/workflows/build.yml` L155 y L158; [N]).
  - Para activarlo hay que compilarlo uno mismo.
- No hay hashes publicados.

## Preparación

1. Instalar y abrir la app. Pide «Please set the path the game should run in» y abre el selector de carpetas de Android (`ACTION_OPEN_DOCUMENT_TREE`) ([V5] `android/app/src/main/java/org/rems/rsdkv5/Launcher.java` L147–176 y L223–230).
2. Elegir una carpeta del almacenamiento compartido, por ejemplo una nueva `Download/SonicMania` o `Documents/SonicMania`.
3. Poner en esa carpeta:
   - `Data.rsdk`;
   - **la carpeta `mods/` del zip de la release**: sin ella no hay controles táctiles ni modo panorámico, y los vídeos y filtros no funcionan con OpenGL ([V5] `FAQ.md`; los responsables lo recuerdan en el #335: «make sure to replace the mods folder as well»).
4. Volver a abrir la app. Cada vez enseña «Game will start in <carpeta> in 5 seconds…», con un botón «Change Path» (L108–112, L180–215).

- Guarda el permiso de la carpeta (`takePersistableUriPermission`) y su dirección en `{internal}/basePathStore` (L48 y L203).
- La primera vez crea `.nomedia` en esa carpeta (L188–189).
- Al arrancar, escribe un `log.txt` allí mismo ([V5] `RSDK.java` L110–117).
- No acepta ficheros de otras apps (sin VIEW ni SEND).

## Partidas

Todo en la carpeta elegida, dentro de `{storage}` (`userFileDir`, [V5] `RSDKv5/RSDK/User/Core/UserStorage.cpp` L1027–1040):

| Fichero | Qué es |
|---|---|
| `SaveData.bin` | Partidas de Mania ([MD] `SonicMania/Objects/Global/SaveGame.c` L199–223) |
| `Options.bin` | Opciones del menú del juego ([MD] `SonicMania/Objects/Helpers/Options.c` L116–142) |
| `Achievements.bin` | Logros ([V5] `RSDKv5/RSDK/User/Core/UserCore.cpp` L131 y L189) |
| `Settings.ini` | Ajustes del motor (L287) |
| `log.txt` | Registro |

- **Traer la partida de PC:** «you can just copy your savedata into the folder containing the decompilation» ([MD] `README.md` L17).
- Un mod puede llevarse las partidas a otra carpeta (redirección de partidas del cargador de mods, [V5] `README.md` L12).
- **Desinstalar no las borra:** la carpeta es del jugador. Sí se pierde el permiso guardado: al reinstalar hay que volver a elegirla.

## Mods

- **Cargador propio, en `mods/` dentro de la carpeta elegida.** Cada mod lleva un `mod.ini`, y los activos se apuntan en `mods/modconfig.ini`, sección `[Mods]`, con `<carpeta>=y` [A].
- **En Android, solo mods de datos** (sprites, paletas, XML…).
  - Si un mod trae código (`LogicFile`), el motor solo carga bibliotecas que vengan dentro del propio APK: quita la ruta y busca `lib<nombre>.so` entre las suyas ([V5] `RSDKv5/RSDK/Core/Link.hpp` L445–455; `ModAPI.cpp` L700–760).
  - Por eso MTC y UWM funcionan: su código va en el APK (`libManiaTouchControls.so` y `libUltrawideMania.so`) y su carpeta solo los activa.
  - Ningún mod descargado puede ejecutar código nativo.
- **Los de la release** (ver «Qué hay en el zip»): `MTC` (de Ducky), `UWM` (de chuliRMG) y `GLShaders`, que lleva los shaders de `RSDKv5/Shaders/OGL` ([V5] `FAQ.md`, «Why aren't videos/filters working while using GL?»).
- **Comunidad:** GameBanana, Sonic Mania (<https://gamebanana.com/games/6045>).
  - Muchos mods de allí son para el cargador de la versión de Steam (con DLL) y no sirven aquí; sirven los hechos para la decompilación que solo traen datos.
  - Ejemplos oficiales: <https://github.com/RSDKModding/RSDKv5-Example-Mods>.
- No hay catálogo con API.

## Logros

- 18, los de Mania, con su nombre registrado en el motor: «No Way? No Way!», «Full Medal Jacket», «Magnificent Seven»… «Professional Hedgehog» ([V5] `RSDKv5/RSDK/User/Core/UserCore.cpp` L108–125).
- Al conseguir uno, sale un aviso en pantalla ([V5] `UserAchievements.cpp` L111–186). No hay un menú para verlos todos.
- Se guardan en `Achievements.bin`, en la carpeta elegida: 256 enteros de 4 bytes y, en orden, 1 si se ha conseguido (L127–135 y L180–190).
- **El launcher puede leerlos** con acceso SAF a esa misma carpeta: son ficheros que escribe el propio juego.

## Ajustes

- **`Settings.ini`, en la carpeta elegida.** Desde v1.1.1 se crea siempre en Android, «for easier modification» [N]. Claves ([V5] `RSDKv5/RSDK/User/Core/UserCore.cpp` L287–400):

| Sección | Claves |
|---|---|
| `[Game]` | `language` (0 inglés … **4 español**; `RetroEngine.hpp` L38–48), `dataFile`, `devMenu`, `region`, `faceButtonFlip`, `disableFocusPause`, `fastForwardSpeed`, `txtScripts`, `gameType`, `username` |
| `[Video]` | `vsync`, `tripleBuffering`, `pixWidth`, `refreshRate`, `shaderSupport`, `screenShader`, `maxPixWidth` |
| `[Audio]` | `streamsEnabled`, `streamVolume`, `sfxVolume` |
| `[Keyboard Map N]` | Teclas |

- **`Options.bin`** guarda lo que se cambia en el menú de opciones de Mania (idioma, filtro de pantalla, volumen…).

## Controles

- **Táctiles:** solo con el mod `MTC` de la release («A full set of touch controls for Sonic Mania») [A].
- **Mando:** Bluetooth o USB.
- La pantalla va en horizontal (`sensorLandscape`).

## Requisitos

- Android 5.0 o más nuevo; ARM de 32 o 64 bits.
- OpenGL ES 2.0: si no lo tiene, la app lo dice y se cierra ([V5] `Launcher.java` L74–89).
- Una carpeta del almacenamiento compartido con sitio para `Data.rsdk`. No puede ser la raíz del almacenamiento ni la de `Download`, ni nada dentro de `Android/data`: el selector de carpetas de Android no deja elegirlas desde Android 11.

## Issues abiertos que afectan a jugar

32 abiertos; los que tocan a Android [I]:
- **#335 (2026-10-09): tirones en algunos móviles.** Los responsables no lo reproducen; probar con la pantalla a 60 Hz no lo arregla. Abierto.
- **#174 (2023):** en un Galaxy A33, con los datos de Steam, se cierra justo después de «Mod loading done!». Los comentarios apuntan a los shaders (su carpeta pasó de `GL3` a `OGL`). Sigue abierto.
- **#46:** se cierra al conectar o desconectar un teclado físico.
- **#296:** si se gira la pantalla con el diálogo de inicio abierto, pasan cosas raras.

## Enlaces

- Repositorio y releases: <https://github.com/RSDKModding/RSDKv5-Decompilation>
- FAQ: <https://github.com/RSDKModding/RSDKv5-Decompilation/blob/master/FAQ.md>
- Decompilación de Sonic Mania: <https://github.com/RSDKModding/Sonic-Mania-Decompilation>
- Mods de ejemplo (MTC, UWM): <https://github.com/RSDKModding/RSDKv5-Example-Mods>
- Mods: <https://gamebanana.com/games/6045>

## Qué hace ya el launcher y qué falta

Hará en la primera versión:

- **Instalar y actualizar.**
  - Descarga `v5-android.zip`, saca `rsdkv5_mania.apk` con `apkInZip` `^rsdkv5_mania\.apk$` y comprueba el paquete `org.rems.rsdkv5` y la firma `be55f5dc…`.
  - Ojo: si no casara ningún nombre, `extractApk` cogería el primer APK del zip.
- **Abrir, desinstalar y enseñar la ficha:** pasos (incluida la carpeta `mods/`), sitio de las partidas y enlaces.

Falta o se puede añadir:

- **Preparar la carpeta** (alta). Es lo que más falla hoy. Pedir con SAF la misma carpeta que el jugador va a elegir en el juego (o crearla desde el selector), y luego:
  - copiar ahí el `Data.rsdk` que elija el jugador;
  - copiar la carpeta `mods/` del zip de la release (el launcher ya lo descarga) y su `modconfig.ini`.
  - Esto último, con un botón y la explicación de qué es cada mod: los activa la propia release, pero conviene que sea una acción del jugador.
  - Al actualizar, ofrecer cambiar `mods/` por la de la versión nueva, como piden los responsables en el #335.
- **Copias de partidas** (alta). `SaveData.bin`, `Options.bin`, `Achievements.bin` y `Settings.ini`, con esa carpeta.
- **Logros leídos del fichero del juego** (media). Leer `Achievements.bin` y enseñar los 18 con su nombre; el juego no tiene una lista.
- **Ajustes** (media). `language=4`, `vsync`, `pixWidth` y `screenShader` en `Settings.ini`, a petición del jugador y con el juego cerrado.
- **Elegir la variante** (baja). Ofrecer `rsdkv5u_mania.apk` como opción avanzada: el motor v5U, que también carga juegos de v3 y v4. Es el mismo paquete y la misma firma, así que se cambia de una a otra sin desinstalar.
- **Mods de la comunidad** (baja). Copiar a `mods/` una carpeta o un `.zip` de datos y activarlo; avisar de que los que traen DLL no sirven. Sin catálogo con API.
- **Plus: no se puede.** Las releases lo llevan apagado por licencia.
