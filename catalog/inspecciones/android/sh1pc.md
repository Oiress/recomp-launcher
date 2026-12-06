# Silent Hill · sh1pc (Android)

- Repositorio: SlickAmogus/sh1pc (antes `SlickAmogus/silent-hill-decomp`; GitHub redirige el nombre viejo) · Licencia: GPL-3.0, solo para el port; la decompilación no tiene licencia ([R] `COPYRIGHT.md` L12–62) · Inspeccionado: 2026-12-06
- Última release:
  - la «latest» de GitHub es `crossplatform-beta` (2026-09-04, no preliminar). Su APK bueno es `SHAndroid_101226b.apk` (10 788 315 bytes, sha256 `be221e22079e3e0343ef496ab41818f2ac09a097f855a36059c5a733aa329c84`, subido el 2026-10-12). Al lado sigue `SHAndroid_100926_OLD.apk`, y las notas empiezan con «THIS VERSION IS OUT OF DATE» ([REL]);
  - la que recomienda el autor es `realtime` (preliminar, se reescribe en cada push a `android-port`): `SilentHill-android.apk` (14 272 891 bytes, sha256 `a6802e38ceb956f0870497c9799efe3bce9e4c4a03de6ff6e466391ef742f2eb`, subido el 2026-12-04 a las 05:29 UTC, etiqueta `build eaa0d19a…`) ([REL] notas de `realtime`; `README.md` L2 de la rama `pc-port`);
  - `asset`, solo si algún día entra: `^SilentHill-android\.apk$` con `prerelease: true`. No hace falta `apkInZip` ni `assetArm32`.
- APK: paquete `com.silenthill.port` · versión `0.1-android` (versionCode 1) **en todas las builds** · SDK mínimo 21 (Android 5.0), objetivo 34 · ABIs arm64-v8a y armeabi-v7a en el mismo APK · OpenGL ES 3.0 · firma SHA-256 `2a3786e1b2ae8065ff744d6b44dfc059a49110942711b643fad454cadb428abe`, estable ([APK]; [R] `android_port/app/build.gradle` L28–32 y L49).
  - Es un certificado de depuración: «CN=Android Debug, O=Android, C=US», válido del 2026-08-14 al 2056 ([APK], `META-INF/CERT.RSA` del `_OLD`). La CI firma con esa misma clave y no publica un APK con otra ([R] `.github/workflows/build-android.yml` L86–91 y L138–156).
  - Es la misma firma en `_OLD`, `101226b`, `realtime` y el historial (`SilentHill-android_2026.11.25-0095552d0.apk`), así que se instala uno encima de otro.
- Catálogo público (recomplauncher.com): ficha `silent-hill-decomp` («Silent Hill Decomp», `ps1`).
  - Coinciden paquete, firma, SDK mínimo 21 y ABIs.
  - Apunta a `crossplatform-beta`, con `android_version` «0.1-android (1)», que es igual en todas las builds y no distingue unas de otras.
  - Etiquetas: Widescreen, High FPS, Mods, HD Textures y Achievements; `ai: {"uses":["code"],"by":"store"}` ([P]).
- IA: el README de Android dice «Development is heavily AI-assisted (Claude Opus 4.6, 4.7 and the newer Fable model)» ([R] `README.md` L5), y los commits llevan `Co-Authored-By: Claude …` ([C]).
- Fuentes abreviadas:
  - **[R]**: `SlickAmogus/sh1pc`, rama `android-port`, en `eaa0d19` (2026-12-04): el commit del APK de `realtime`;
  - **[PX]**: `SlickAmogus/PsyCross` en `c7fd18c` (submódulo `pc_port/PsyCross`);
  - **[REL]**: releases y notas (`crossplatform-beta`, `realtime`, `realtime-history`, `qol-mods`) vía `gh api`, el 2026-12-06;
  - **[APK]**: lectura por rangos, sin descargarlos, de `SHAndroid_100926_OLD.apk`, `SHAndroid_101226b.apk`, `SilentHill-android.apk` y `SilentHill-android_2026.11.25-0095552d0.apk`;
  - **[C]**: commits de `pc-port`, por su hash;
  - **[P]**: `https://recomplauncher.com/pc-catalog-web.json`;
  - **[I]**: issues de GitHub, a 2026-12-06;
  - **[L]**: este launcher. «L…» son líneas.

## Veredicto: no entra (de momento)

Los APK de ahora llevan ficheros sacados de los discos de Konami, aunque el README y `COPYRIGHT.md` digan que no ([R] `README.md` L16; `COPYRIGHT.md` L8 y L120–122). Lo cuentan sus propios commits y herramientas. Todo sale de `pc_port/assets`, que Gradle mete en el APK tal cual ([R] `android_port/app/build.gradle` L76):

| Fichero del APK | Qué es | Fuente | En |
|---|---|---|---|
| `assets/gamedata/title/us.tim` (154 368 B) y `title/pal.tim` (15 616 B) | La pantalla de título del disco USA y el logo del disco PAL | «the port ships the two images a disc can lack as plain TIMs» ([C] `ab6b2c891`; [R] `pc_port/src/pc_title_style.c` L14–26 y L165–166) | `101226b`, `realtime` |
| `assets/gamedata/font/eur16.tim` (12 544 B) | La tabla de letras de la versión PAL | «Import the PAL font atlas… the port now carries it» ([C] `6a3ff6b9b`; [R] `pc_port/src/font_region.c` L100–130) | `101226b`, `realtime` |
| `assets/gamedata/lang/de, fr, es, it.lang` | Los textos oficiales alemán, francés, español e italiano del disco PAL | «Those four lived on the PAL disc only… make_eur_packs.py lifts it into the pack format» ([C] `6beb372b0`) | `101226b`, `realtime` |
| `assets/gamedata/lang/ja.lang` y `en_pal.lang` | Los textos del disco japonés (1345 mensajes y 56 cadenas de menú) y el inglés PAL | [C] `6dac7c539`, `682799786` y `5e8ada96d` | `101226b`, `realtime` |
| `assets/gamedata/builtin/CHARA/*.glb` (9 ficheros, unos 2,6 MB) | Torso y cabeza de Harry, Lisa, Dahlia, Kaufmann, Cybil y otros, con su textura | Se generan del `CHARA/<NOMBRE>.ILM`, el `.ANM` y el `.TIM` del disco extraído ([R] `pc_port/tools/chara_face/README.md` L1–16) | solo `realtime` (y el historial) |

Más dudas, que por sí solas no bastarían para dejarlo fuera:

- `sound/achievement.wav`, `steam.wav` y `trophy.wav`: los avisos de logro de Microsoft, Valve y Sony, sin licencia («no license is granted… Scheduled for replacement», [R] `COPYRIGHT.md` L99–107). Van en los tres APK.
- `gamedata/hires.dat` (386 KB, solo `realtime`): son texturas «redrawn at a higher resolution» ([R] `pc_port/docs/Modding_And_Extraction_Guide.md` L689) y van ofuscadas ([R] `pc_port/tools/pack_builtin_hires.py`). No se han abierto.

El único APK sin datos del disco es `SHAndroid_100926_OLD.apk` (2026-10-09). Trae `pl.lang` y `zh.pack` (traducciones de fans), fuentes OFL, símbolos de RetroAchievements y los sonidos de arriba ([APK]). Pero el autor lo marca como viejo, no tiene sucesor limpio y la regla del catálogo no debe cogerlo.

**Cuándo mirarlo otra vez:** cuando `pc_port/assets/gamedata/{title, font/eur16.tim, lang/{de,fr,es,it,ja,en_pal}.lang, builtin}` desaparezcan del APK. Por ejemplo, si se sacan del disco del propio jugador en el primer arranque, que es lo que ya hace con todo lo demás. Basta con volver a pasar `inspect-repo.mjs --android` y listar `assets/gamedata/`.

## Qué fichero elegir (si entrara)

| | `SHAndroid_100926_OLD.apk` | `SHAndroid_101226b.apk` | `SilentHill-android.apk` |
|---|---|---|---|
| Release | `crossplatform-beta` (estable) | `crossplatform-beta` (estable) | `realtime` (preliminar, se reescribe) |
| Subido | 2026-10-09 | 2026-10-12 | 2026-12-04 (build `eaa0d19`) |
| Ficheros y tamaño sin comprimir | 34, 20,6 MB | 48, 22,5 MB | 70, 28,5 MB |
| Permisos | INTERNET, READ_EXTERNAL_STORAGE, **MANAGE_EXTERNAL_STORAGE** | los mismos | INTERNET, VIBRATE, READ_EXTERNAL_STORAGE (hasta API 29) |
| Datos del disco | no | título, letras PAL y textos PAL y JP | lo mismo, más los modelos de cara |
| Versión | 0.1-android (1) | 0.1-android (1) | 0.1-android (1) |

- **`realtime`** es la que el autor manda usar: «Latest release is here» ([R] `README.md` L2 en `pc-port`; [REL] notas de `crossplatform-beta`). La app también se actualiza desde ahí.
- **La versión no sirve para saber si hay otra nueva.** `versionCode 1` y `versionName '0.1-android'` están fijos en `build.gradle` (L31–32). La app sabe qué build es por la etiqueta del asset, `SilentHill-android.apk (build <sha>, <hora unix>)`, que pone la CI ([R] `AppUpdate.java` L42–45 y L127–166; `build-android.yml` L182–186).
  - Para el launcher, una actualización sería que cambie el `digest` (sha256) del asset o su etiqueta.
  - Un patrón `^SilentHill-android\.apk$` con `prerelease` solo encaja en `realtime`. Los del historial se llaman `SilentHill-android_<fecha>-<commit>.apk`, y se guardan los 15 últimos ([REL] notas de `realtime-history`).
- **Si se quedara en `crossplatform-beta`**, el patrón sería `^SHAndroid_\d+[a-z]?\.apk$`, que no coge el `_OLD`. Pero esa release ya no se actualiza.

## Qué pone el jugador

- **Disco.** Su imagen del disco de Silent Hill para PlayStation en `.bin`: solo el `.bin`, con cualquier nombre y sin `.cue` ([R] `README.md` L40–46; `pc_port/src/main_pc.c` L2211–2216).
- **Regiones.** Valen USA (SLUS-00707), Europa (SLES-01514) y Japón (SLPM-86192). El manifiesto que va dentro del APK (`assets/recomplauncher.json`) dice lo mismo ([APK]).
  - La búsqueda automática también reconoce SLPM-87270 («Konami The Best») y SLES-02538 («Europe, budget re-release») ([R] `SetupActivity.java` L802–808).
  - La región sale del nombre del ejecutable de arranque: SLUS, SLES, SLPM o SLPS ([R] `main_pc.c` L593–624). Las dos revisiones japonesas se distinguen por el CRC32 de los primeros 4 KiB del ejecutable (L771–776).
- **Hash.** No hay un hash del disco entero: ni lo publica el proyecto ni lo comprueba el juego.
- **Tamaño.** La búsqueda solo acepta `.bin` de 200 MiB a 1 GiB («A PSX disc image is ~500-750 MB», `SetupActivity.java` L62–64).
- **Elegido a mano.** «Choose file...» acepta cualquier fichero sin mirar el código del disco, para traducciones, discos parcheados o ediciones no listadas (L798–800).
- **Formatos.** El audio XA se lee directamente de los sectores del `.bin` ([R] `android_port/README.md` L94–99). Un `.chd`, `.pbp` o `.iso` no lo encuentra la búsqueda, y con «Choose file...» no se ha probado.

## Preparación

Todo ocurre en el móvil, sin PC. No compila ni extrae nada: el juego lee el `.bin` directamente.

1. **Dónde van los datos.**
   - Si hay más de un volumen (una SD), al abrirla pregunta «Where should the game keep its data?». La SD sale la primera y es la opción por defecto, y no se puede cancelar ([R] `SetupActivity.java` L270–299; `StorageLocations.java` L56–112; `README.md` L43).
   - La carpeta de datos es `Android/media/com.silenthill.port/` en el volumen elegido: `getExternalMediaDirs()` (`StorageLocations.java` L61–79).
   - Si no hay carpeta media, usa `/sdcard/SilentHill` (L86–90). Como último recurso, `Android/data/com.silenthill.port/files` (L95–100).
   - Quien venga de una versión vieja con datos en `Android/data/…` ve «Move your game data?»; con «Leave it» se quedan ahí (`SetupActivity.java` L112–150).
2. **Pantalla «Silent Hill - Setup»** (solo si aún no hay disco). Tiene dos botones:
   - **«Find my disc»**, en Android 11 o más:
     - abre el selector de carpetas del sistema (`ACTION_OPEN_DOCUMENT_TREE`, empezando en Download) y busca `.bin` de Silent Hill hasta dos niveles por debajo (L491–600);
     - copia el que encuentra a la carpeta de datos con su nombre y **borra el original** (`DocumentsContract.deleteDocument`, L614–635);
     - con más de un disco, pregunta cuál.
   - **«Find my disc»**, en Android 10 o menos: pide leer el almacenamiento y busca en Download, Downloads, Documents, ROMs, Games y la raíz (L729–749). Lo **mueve**, o lo copia y borra el original (L854–879).
   - **«Choose file...»** (`ACTION_OPEN_DOCUMENT`, cualquier tipo): lo copia como `disc.bin` y deja el original. Mientras tanto ocupa el doble (L637–646 y L881–905).
   - **Otros `.bin`.** Al terminar, los que no son Silent Hill se renombran a `<nombre>.not-silent-hill` (L706–726).
3. **Ficheros del port.** Copia los del APK a `gamedata/` y `licenses/` de la carpeta de datos, con un registro en `gamedata/.bundled_assets` ([R] `BundledAssets.java` L44–47; `SilentHillActivity.java` L166–182).
   - Si una versión nueva trae otros, pregunta «Update game files?». Lo que tenía el jugador se guarda en `replaced_files/` (`SetupActivity.java` L1113–1160).
4. **Espacio.** Hace falta el `.bin` (500–750 MB) más unos 30 MB. Con «Choose file...» el disco está dos veces hasta que el jugador borra el suyo.
5. **Permisos.**
   - La build de `realtime` no pide «Acceso a todos los archivos»: solo READ_EXTERNAL_STORAGE hasta Android 10. El manifiesto explica: «All-files access was dropped: Play Protect flags a sideloaded app that holds it» ([R] `AndroidManifest.xml` L30–35).
   - Los APK de `crossplatform-beta` sí piden MANAGE_EXTERNAL_STORAGE ([APK]).
6. **Ficheros de otras apps.** No los acepta: no tiene VIEW ni SEND. Solo responde a MAIN/LAUNCHER y a `USB_DEVICE_ATTACHED` ([APK]; `AndroidManifest.xml` L45–72).
7. **Se actualiza sola.**
   - Al abrir, si `check_updates` no es 0 en `config.cfg`, consulta `api.github.com/repos/SlickAmogus/silent-hill-decomp/releases/tags/realtime`. Si la etiqueta del APK es de un commit más nuevo, ofrece descargarlo con el navegador: «Yes», «No» o «Don't ask again» ([R] `AppUpdate.java` L42–47 y L63–166; `SetupActivity.java` L1026–1083).
   - Solo busca si el APK lleva la marca del commit (`GIT_COMMIT_TIME`, [R] `build.gradle` L16–34). En los APK de `crossplatform-beta` no se ha comprobado.

## Partidas

- **Memorias.** Son memory cards de PS1 en bruto, de 128 KB: `gamedata/save/0.MCD` (tarjeta 1) y `8.MCD` (tarjeta 2) dentro de la carpeta de datos ([PX] `src/psx/libapi.c` L660–687; [R] `pc_port/docs/Save_Format_And_Converter.md`, «Card numbering»).
- **Rutas:**
  - lo normal: `{storage}/Android/media/com.silenthill.port/gamedata/save/`;
  - con la SD: `/storage/<id de la SD>/Android/media/com.silenthill.port/gamedata/save/`;
  - instalaciones viejas que no se movieron: `{data}/gamedata/save/` (`Android/data/com.silenthill.port/files`);
  - sin carpeta media: `{storage}/SilentHill/gamedata/save/`.
- **Quién llega.** `Android/media/<paquete>` se abre con cualquier gestor de archivos y no pide permisos ([R] `README.md` L46; `StorageLocations.java` L14–28). El selector SAF deja conceder esa carpeta: desde Android 11 solo bloquea la raíz de cada volumen, Download, `Android/data` y `Android/obb` (documentación de Android sobre `ACTION_OPEN_DOCUMENT_TREE`).
- **Compatibles.** Son el mismo formato que DuckStation (`.mcd`) y que una tarjeta real. El nombre de cada partida siempre es el de USA (`BASLUS-00707SILENTnn`) ([R] `Save_Format_And_Converter.md`).
- **Qué no copiar.** `config.cfg` lleva el usuario y el token de RetroAchievements (`ra_username`, `ra_token`) ([R] `pc_port/include/pc_config.h` L594–606). No debe ir a la nube ni copiarse tal cual.
- **Copia de la app.** `allowBackup="false"` (`AndroidManifest.xml` L40): Android no la incluye en sus copias de seguridad.

## Mods

- **Carpetas.** Al arrancar, el juego crea `gamedata/load/` y `gamedata/texturemods/` y escribe una guía en `gamedata/load/README.txt` ([R] `main_pc.c` L1094–1157). En Android los mods vienen encendidos; se apagan en Options > Graphics > Load Mods ([R] `README.md` L97–110).
  - **Sueltos:** `gamedata/load/<CARPETA>/<NOMBRE>` con los nombres del disco.
    - Texturas: `.png` o `.dds`, o un `.TIM`.
    - Modelos: `.TMD`, `.ILM` o `.IPD`, y `.glb` para objetos.
    - Sonidos: `SND/<BANCO>.VAB` o `.wav`.
    - Voces: `XA/…wav`.
    - Textos: `text_overrides.txt`.
  - **Paquetes de texturas** al estilo DuckStation en `gamedata/texturemods/`, como carpeta o `.zip`.
  - Los vídeos sustitutos (FMV) no funcionan en Android.
- **Descargas desde el propio juego**, desde la release `qol-mods` ([R] `pc_port/src/pc_qol_mods.c` L1–40; `pc_chara_dl.c` L30–40; [REL] `qol-mods`):
  - «Install QoL Mods»: fuente HD EU y US, mapas HD, «HD Reimagined Images» (reescalado con IA) y «No Subtitles»;
  - «Additional Characters»: más de 60 paquetes de personajes (`characters.json`). Muchos son de otras sagas: Halo, Devil May Cry, Resident Evil, Sonic, Pokémon, FNAF, GTA, Persona… Son modelos de terceros, no se han descargado y el launcher no debe ofrecerlos.
- **Herramientas.** Las de modding (extraer el disco, TIM ↔ PNG, ILM ↔ OBJ) están en el launcher de PC. Los mods se preparan en el PC y se copian a `gamedata/` ([R] `README.md` L109).
- **Comunidad.** El Discord del proyecto. No hay Thunderstore ni GameBanana propios.

## Logros

- **RetroAchievements**, solo en modo softcore. Usa el conjunto oficial de Silent Hill para PS1, reconocido por el hash del disco del jugador ([R] `pc_port/src/pc_retroachievements.c` L1–21; `pc_port/CMakeLists.txt` L235–256).
- **Inicio de sesión.** Se entra desde Options > System > Achievements con usuario y contraseña. La contraseña se cambia una vez por un token: «never stored. Softcore only.» ([R] `SilentHillActivity.java` L71–130).
- **Token.** Queda en `config.cfg` (`ra_username`, `ra_token`), en la carpeta compartida ([R] `pc_config.h` L594–606).
- **Pantalla de logros.** Hay una en el juego (`pc_ach_screen.c`). El aviso al desbloquear suena a Xbox, PlayStation o Steam (`ra_sfx`).
- **Fichero local.** No escribe ninguno que el launcher pueda leer: el estado vive en los servidores de RetroAchievements.

## Ajustes

- **Fichero.** `config.cfg`, con líneas `clave = valor`, en la carpeta de datos. El de serie trae unas 154 claves ([R] `pc_port/config.cfg`).
- **Claves propias del móvil** ([R] `pc_port/src/pc_config.c` L1346–1412; `pc_config.h` L66–79, L272 y L345–370):

| Clave | Valores |
|---|---|
| `touch_controls` | 0 apagado, 1 automático (se aparta con mando), 2 siempre |
| `touch_style` | 0 contextual (stick flotante), 1 mando virtual fijo, 2 contextual fijo |
| `touch_look_sensitivity` | de 0,1 a 4,0 |
| `touch_quicksave_buttons` | 0/1 |
| `gyro_aim` · `gyro_movement` | 0/1: el giroscopio mueve la cámara, o inclinar el móvil hace de stick |
| `render_scale` | de 0,25 a 1,0: la resolución interna, lo que más ayuda en una GPU floja |
| `check_updates` | 0 apaga la búsqueda de versiones nuevas |
| `preferred_controller` · `one_button_combat` | mando que manda; combate con un botón |

- **Gráficos, idioma y región**, comunes con PC: `region`, `disc_image`, `language` (auto, en_us, en_pal, de, fr, es, it y paquetes como pl, pt, ru o zh), `widescreen_mode`, `fps_cap`, `use_pgxp`, `dithering`, `builtin_hires`, `allow_loose_files`, `enable_debug_log`…
- **Menús propios.** Options, con páginas de Android, y un menú rápido (gráficos, HUD, audio y trucos) que se abre con un botón en pantalla ([R] `README.md` L26).
- **Registros.** `SilentHill_<fecha>_<hora>.log` en la carpeta de datos ([R] `main_pc.c` L423–444).

## Controles

- **Táctil.** Arrastrar a la izquierda mueve (al borde, corre); arrastrar a la derecha mira; un toque es la acción. Hay botones Aim (mantener), Item, Map, Start y el del menú rápido ([R] `README.md` L48–57; `pc_port/include/pc_touch.h` L1–20).
- **Mandos.** Bluetooth y USB; el táctil se aparta. Se reasignan en Options > Controller Config. Con varios conectados se elige cuál manda ([R] `README.md` L23). Siempre en horizontal ([R] `AndroidManifest.xml` L61; `main_pc.c` L1275).

## Requisitos

- **Sistema.** Android 5.0 o más (API 21), OpenGL ES 3.0 obligatorio y arm64-v8a o armeabi-v7a ([R] `README.md` L42; `AndroidManifest.xml` L8; `build.gradle` L49).
- **Memoria.** Reserva unos 195 MB de `.bss` para los 43 mapas. Se ocupa a medida que se visitan y no se libera, así que en un aparato de 1 GB Android puede cerrarlo en una sesión larga ([R] `README.md` L35; `android_port/README.md` L128–144).
- **Dispositivos.** Lo hicieron pensando en las máquinas Arcade1Up (MT8163, Mali-T720) y en móviles actuales ([R] `android_port/README.md` L3–4). En las Mali conviene `spu_renderer = authentic` (L161–172).
- **No disponible en Android:** vídeos sustitutos, sonido envolvente y el launcher de PC ([R] `README.md` L31–38).
- **Issues abiertos** ([I]):
  - ninguno es propio de Android. Los cerrados de Android (#136, #139, #153, #225) eran cierres, bloqueos y el puzle del piano;
  - abiertos generales, sobre todo de aspecto: tramado y niebla (#217, #219, #223, #231, #233), campo de visión en 4:3 (#228) y menús ilegibles a baja resolución (#236);
  - #238 pide un `recomplauncher.json`; está marcado «todo» y el APK de `realtime` ya lo lleva (el de escritorio).

## Enlaces

- Repositorio: https://github.com/SlickAmogus/sh1pc (rama de Android: `android-port`)
- Builds de cada push: https://github.com/SlickAmogus/sh1pc/releases/tag/realtime
- Web: https://sh1pc.com · versión para navegador: https://sh1pc.com/play/
- Discord: https://discord.gg/JWuNzVsQbr ([R] `README.md` L7–10)
- Decompilación original: https://github.com/shdecompilations/silent-hill-decomp
- Mods del autor: https://github.com/SlickAmogus/sh1pc/releases/tag/qol-mods
- Multijugador en línea (otro repositorio, no inspeccionado): https://github.com/SlickAmogus/silenthill-online

## Qué hace ya el launcher y qué falta

Hoy: **nada, y así debe quedarse**. Por lo del «Veredicto», no hay que añadirlo a `catalog/android.json`. Lo que sigue vale para si deja de llevar datos del disco.

Lo que haría la primera versión de la app:

- Instalar y actualizar desde `realtime`, comprobando paquete y firma (la firma es estable), abrir, desinstalar y enseñar requisitos, pasos y dónde están las partidas.
- **Detectar actualizaciones por el `digest` del asset, no por la versión** (alta). Todas las builds dicen `0.1-android` (1).
  - Comparar la versión nunca vería una nueva. Con `versionCode` igual, Android instala encima sin problema.
  - Además el propio juego avisa y descarga con el navegador. Conviene decir que da igual quién lo actualice.

Alcanzable después:

- **Copiar el `.bin` del jugador a la carpeta del juego** (media). Con SAF, el jugador concede `Android/media/com.silenthill.port/` y el launcher deja ahí el `.bin`.
  - El juego coge cualquier `.bin` de esa carpeta (`SetupActivity.java` L957–990; `main_pc.c` L812–843 y L933).
  - Así se evita que «Find my disc» borre el original.
  - Con SD, la carpeta está en la SD: hay que preguntar cuál.
- **Copias de las partidas** (media): `gamedata/save/*.MCD` por SAF, la misma carpeta. Nunca `config.cfg`, que lleva el token de RetroAchievements.
- **Ajustes** (baja): editar `config.cfg` con SAF, por ejemplo `render_scale` o `touch_controls`.
  - Motivo: el juego lo reescribe desde su menú, y solo se podría con el juego cerrado.

No alcanzable:

- Escribir en `Android/data/com.silenthill.port` (instalaciones viejas que no se movieron): Android 11 no lo deja. Allí solo puede enseñarse la ruta.
- Pasarle el disco con VIEW o SEND: la app no lo acepta.
- Logros: son de RetroAchievements, sin fichero local, y el launcher no debe tocar el token.
