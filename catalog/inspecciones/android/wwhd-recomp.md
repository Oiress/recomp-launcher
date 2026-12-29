# Zelda: The Wind Waker HD · Wind Waker HD Recomp (Android)

- Repositorio: ZeldaWWHDRecomp/ZeldaWWHDRecomp · Licencia: MPL-2.0 para el código del proyecto; lo de terceros conserva la suya ([W] `README.md` L913–916) · Inspeccionado: 2026-12-06 · Partidas revisadas: 2026-12-29, con la v0.6.2
- Última release: v0.5.3 (2026-11-27) · Fichero: `WindWakerHD-v0.5.3-android-arm64.apk` (171 137 156 bytes, sha256 `1edb156c8370ac426c686ea882e2e3827c336705570a36d08fe83a5b801d285f`) · `asset`: `^WindWakerHD-v[0-9.]+-android-arm64\.apk$`
  - Hay 24 releases y 10 traen APK: de v0.2.12 (2026-10-10) a v0.5.3, más `devel-build`. Esta es preliminar y se rehace con cada cambio de la rama `devel`; la de hoy es `WindWakerHD-v0.5.3-devel.f72df244-android-arm64.apk`, del 2026-12-06 [G].
  - Cada release trae dos APK ([W] `docs/android.md` L108–109):
    - `android-arm64`, para móviles;
    - `android-x86_64`, para emuladores y Chromebooks.

    No hay variante de 32 bits ni zip.
  - La expresión que propone el script (`^WindWakerHD-.*-android-arm64\.apk$`) también casa con el APK de `devel-build`. La de arriba no.
  - v0.5.3 solo arregla la preparación en Windows: el juego es el mismo que en v0.5.2 ([W] `CHANGELOG.md` L10–23).
- APK: paquete `org.wwhdrecomp.wwhd` · versión 0.5.3 (versionCode 406) · SDK mínimo 33 (Android 13), objetivo 36 · ABIs arm64-v8a · Vulkan 1.3 · firma SHA-256 `7ff6d35e4e45115ee49365ef5b40c0eb83eaf76cc11ce967f2645c504f58b213` (esquema v2) [APK].
  - **Firma estable.** Es la misma en v0.5.3, v0.5.2, v0.5.1 y v0.2.12 (la primera con APK), en el x86_64 y en `devel-build` [APK].
    - La CI se niega a publicar un APK firmado con otro certificado o con más de un firmante ([W] `.github/workflows/release.yml` L836–837 y L965–969).
  - **`versionCode`** es el número de ejecución del flujo de releases (`github.run_number`, L941), y ese flujo es el mismo para las releases y para `devel-build`.
    - Por eso el `devel-build` de hoy lleva 446 (`0.5.3-devel.f72df244`), por encima de v0.5.3 (406). v0.2.12 llevaba 76 [APK].
    - La siguiente release estable tendrá un número mayor que cualquier `devel-build` anterior.
- Catálogo público (recomplauncher.com): ficha `zeldawwhdrecomp`, «Wind Waker HD Recomp» (wiiu; windows, linux, macos y android), versión 0.5.3.
  - Coinciden paquete, firma, SDK mínimo, ABI y etiqueta (`android_tag` v0.5.3, versionCode 406).
  - Etiquetas: Mods y Save States. `ai`: `{"uses":["code"],"by":"store"}` [P].
- IA: el README no dice nada. El CHANGELOG atribuye el renderizador Vulkan a «OpenAI Codex» ([W] `CHANGELOG.md` L2724). La marca del catálogo público la pone la tienda.
- Fuentes abreviadas:
  - **[W]**: ZeldaWWHDRecomp en `v0.5.3` (`ee0e94d`, 2026-11-27);
  - **[A]**: su app Android, `android/app/src/main/` de [W]. El Java está en `java/org/wwhdrecomp/wwhd/`;
  - **[RT]**: `runtime/src/` de [W];
  - **[N]**: el código de `v0.6.2` (`0ba6a4b`, 2026-12-10), leído el 2026-12-29 para las partidas. Los nombres de las carpetas son los mismos en v0.5.3, en la v0.6.3 (en `main`, aún sin publicar) y en `devel`;
  - **[PC]**: el informe de PC, `catalog/inspecciones/zeldawwhdrecomp.md`;
  - **[L]**: este launcher;
  - **[APK]**: los APK de v0.5.3 (arm64 y x86_64), v0.5.2, v0.5.1, v0.2.12 y `devel-build`, leídos por rangos sin descargarlos enteros: manifiesto, firma y lista de ficheros;
  - **[G]**: GitHub, releases e issues con `gh api`, a 2026-12-06;
  - **[P]**: `https://recomplauncher.com/pc-catalog-web.json`;
  - **[M]**: `ZeldaWWHDRecomp/ZeldaWWHDMods`, `index.json` de `main`, a 2026-12-06;
  - «L…» son líneas.

## Qué pone el jugador

- **Su copia de The Wind Waker HD de Wii U, versión 0**: la del disco o la de la eShop, sin la actualización. La app la reconoce por el ejecutable, y solo acepta estas tres ([W] `docs/builds.md` L12–18; `tools/recomp/builds.py` L174; `tools/recomp/builds/eu.json` L4 y `jp.json` L4; `docs/android-implementation.md` L110):

  | Región | Título | SHA-256 de `code/cking.rpx` |
  |---|---|---|
  | EE. UU. (la de referencia) | `00050000-10143500` | `c4f0ab300542e0bfc462696850534e71db2ad02288a7eb55e5a4cd4062f16153` |
  | Europa | `00050000-10143600` | `f9f461738949a09481dc1a31c01ad27db813c4c6058fdd7d015624a4146bbf0b` |
  | Japón | `00050000-10143400` | `91183a3dffade4931490ed143620ad4fe97cef5e1d24239ab4be215d1959de8f` |

- **Formatos que acepta en el móvil** ([A] `res/values-es/strings.xml` L4–31; [W] `docs/android.es.md` L71–83):
  - **La carpeta del juego extraída**, con `code`, `content` y `meta` (de dumpling o de Cemu).
    - Tiene que ir dentro de una carpeta propia, por ejemplo `Download/WindWakerHD`: Android no deja elegir `Download` en sí, la raíz del almacenamiento ni `Android/data`.
    - Antes de copiar nada comprueba `code/cking.rpx` y `meta/meta.xml`. Si se elige la carpeta de encima, encuentra el juego dentro (strings L15–20).
  - **Un `.wua` de Cemu** («Convertir a archivo comprimido de Wii U»), que no necesita claves.
    - Si lleva también la actualización o DLC, usa solo el juego (versión 0) y lo apunta en el registro. Comprueba la suma del archivo antes de extraer ([W] `README.md` L94–99).
  - **Una imagen `.wud` o `.wux`**, con **la clave del disco** y **la clave común de Wii U**. El `keys.txt` de Cemu vale para las dos (strings L23–31).
    - Cada fichero de clave tiene que ocupar 4096 bytes o menos ([A] `SetupImport.java` L296).
    - Las claves pasan al proceso por la entrada estándar y no salen en los registros ([W] `docs/android-implementation.md` L55–58).
    - El proveedor de ficheros de la app nunca enseña `.key`, `keys.txt`, `otp.bin` ni `seeprom.bin` ([A] `GameFilesProvider.java` L68–72).
- **La actualización y los DLC no se usan**: el port está hecho para el código de la versión 0 ([W] `README.md` L94–99).
- **Partidas de una Wii U de verdad**: valen las de EE. UU. y Europa ([W] `docs/android.md` L20 y L193).
- El launcher no descarga nada de esto, tampoco las claves.

## Preparación

Todo ocurre en el móvil: **no hace falta un PC** ([W] `docs/android.md` L106–111; `CHANGELOG.md` L2181–2185). La app se llama «Wind Waker HD» ([A] `res/values/strings.xml` L2) y es a la vez el instalador y el juego.

1. **«Elegir mi juego»** abre el selector del sistema (SAF) en Descargas ([A] `SetupPicker.java` L8–23). La app guarda el permiso sobre lo elegido ([W] `docs/android-implementation.md` L55–58).
2. **«Empezar»** lo deja en manos del servicio en primer plano `SetupService`, que va en el proceso `:setup` con tipo `specialUse` («User-initiated local extraction, translation and compilation of a user-owned game dump…», [A] `AndroidManifest.xml` L72–76). Hace esto ([A] `SetupService.java` L249–336):
   - **Copia** lo elegido a su almacenamiento privado («Copiando tu juego…»). Antes comprueba que caben su tamaño y 1 GiB más de reserva ([A] `SetupImport.java` L25 y L286–287).
   - **Prepara las herramientas** que trae el APK ([W] `docs/android-implementation.md` L24–28 y L36–51):
     - CPython 3.14.8 embebido;
     - clang, lld y ar de LLVM 20.1.8 compilados para Android, como bibliotecas nativas `libwwhd-*-driver.so`.
   - **Extrae** el juego (`wwhd-extract`) y **traduce** el código PowerPC a C (`tools/android/ondevice_setup.py`).
   - **Compila y enlaza** la biblioteca del juego en el móvil.
     - Usa hasta 4 procesos según los núcleos, la RAM libre y la temperatura; uno solo con poca RAM o con el móvil ya caliente ([A] `SetupPolicy.java` L193–202).
     - La pantalla enseña el avance: «Compiling: 30/80 · about 12 min left» (L204–214).
   - **Activa** la versión nueva de golpe. Si falla, se quedan la anterior y las partidas ([W] `docs/android-implementation.md` L60–64 y L74–79).
3. **«Preparar los shaders de los modelos (recomendado)»** viene marcado.
   - El juego dibuja cada modelo y visita cada escenario detrás de la pantalla de progreso, para que luego haya menos tirones.
   - Tarda unos 40 minutos en un móvil reciente, con la pantalla encendida. «Cancelar» conserva lo hecho ([A] `res/values-es/strings.xml` L89–92; [W] `docs/android.md` L138–142).
4. **«Tu juego está listo» → «Jugar».**
   - Desde entonces el icono de la app abre el juego directamente.
   - La pantalla de instalación queda en el acceso directo «Configurar el juego», que sale al mantener pulsado el icono ([A] strings L57–60; `SetupActivity.java` L131–141; `res/xml/shortcuts.xml`).
   - La app ofrece además un icono en la pantalla de inicio con el dibujo del propio juego (strings L66–70).

- **Pausas** ([A] `SetupPolicy.java` L3–14 y L255–265; strings L48–54):
  - **Por calor** (estado térmico SEVERE, o batería a 45 °C): no sigue sola. Cuando el móvil se enfría hay que pulsar «Continuar»; también se puede pulsar «Continuar de todos modos».
  - **Por batería**: para al 20 % sin cargar y sigue sola al llegar al 30 % o al enchufarlo.
  - **«Pausar» a mano.**
  - Se puede salir de la app: la preparación sigue en segundo plano, con su notificación.
- **Cuánto tarda**: «unos minutos» la versión normal ([A] strings L4; [W] `CHANGELOG.md` L2181–2185), más unos 40 minutos de shaders de modelos.
  - El proyecto no ha medido el pico de espacio ni el de memoria con el juego completo ([W] `docs/android-implementation.md` L167–168).
- **Espacio**: «unos pocos GB libres» ([W] `docs/android.md` L72–73), y además todo esto, que se queda ([A] `SetupActivity.java` L698):
  - **La copia privada de lo elegido.** Solo se borra al elegir otro juego.
    - Con una carpeta, esa copia es ya el juego (unos 1,7 GB) ([W] `tools/android/ondevice_setup.py` L127–144; `README.md` L85–88).
    - Con un `.wua` o una imagen hay que contar además el juego extraído, unos 1,7 GB.
    - Una `.wud` es el disco entero, unos 25 GB. Por eso conviene elegir la carpeta o el `.wua`.
  - El código C y la biblioteca compilada.
  - Las herramientas. El APK instalado, con sus bibliotecas desempaquetadas, rondaba los 0,35 GB en la prueba del proyecto (con un APK de 157 MB). Al prepararse saca Python (unos 97 MB) y el compilador (unos 215 MB) ([W] `docs/android-implementation.md` L151 y L160).
- **Mods de código.** El interruptor «Mods de código» vuelve a compilar el juego con soporte para mods ([A] strings L86–87; [W] `docs/setup-code-mods.md` L27–40).
  - Tarda como la primera instalación, y mientras tanto se puede seguir jugando.
  - Las dos versiones se quedan en el móvil.
- **Versión decomp (experimental).** Compila el juego con el código de la decompilación `ZeldaWWHDDecomp/wwhd` ([A] `res/values/strings.xml` L131–132; [W] `CHANGELOG.md` L314–315).
  - Baja unos 17 MB de GitHub y necesita unos 4 GB.
  - Tarda una hora o más: entre 1,5 y 2 horas en un Xiaomi 14.
- **Aleatorizador integrado** (TWWHD Randomizer 1.2.0, MIT): crea un juego aleatorio a partir del tuyo, con partidas aparte ([A] `AndroidRandomizer.java` L21–27).
- **Al actualizar el APK.** Si la versión nueva lo necesita, el juego se vuelve a preparar solo y en segundo plano nada más instalarse (`MY_PACKAGE_REPLACED`) ([A] `SetupRecoveryReceiver.java` L14–28; `AndroidManifest.xml` L94–99).
  - Aprovecha lo que no ha cambiado y solo recompila lo cambiado ([W] `CHANGELOG.md` L97; `docs/android-implementation.md` L74–79).
  - Mientras tanto, el icono abre la pantalla de instalación ([A] `SetupActivity.java` L131–133).
  - Al reiniciar el móvil (`BOOT_COMPLETED`), reanuda una preparación que estaba a medias, salvo si se pausó a mano.
- **Ruta con PC (opcional)**: compilar en el PC un APK con el juego dentro (`libmain.so`) e instalarlo por USB ([W] `docs/android.md` L144–151 y L179–184).
  - Ese APK va firmado con otra clave y no se puede compartir.
  - Antes de instalar el oficial hay que exportar la partida y desinstalarlo (L113–114).
- **El APK no lleva datos del juego.**
  - Son 218 ficheros, 302,5 MB descomprimido. Lo grande es el compilador para Android (clang y lld, unos 150 MiB) y Python con sus módulos [APK].
  - **No lleva `libmain.so`, el juego compilado.** La CI nunca tiene el juego: compila con código de relleno, borra ese `libmain.so` y comprueba que no queda ([W] `.github/workflows/release.yml` L1–8, L911 y L953–954).
  - `tools/release/guard.py` rechaza todo esto ([W] `tools/release/guard.py` L1–15):
    - código del juego y ficheros del juego;
    - partidas;
    - cachés de shaders;
    - cadenas con forma de clave.
  - `assets/rando-data` es del aleatorizador (MIT): su lógica, sus propios parches y paletas de colores. No son ficheros del juego [APK].
  - La plantilla de shaders (`template.bin`) viene de un repositorio privado del proyecto y se mete con Python si la build la tiene ([W] `tools/android/prepare_python.py` L118–120).
    - Solo lleva hashes de programas, valores de registros y estados, sin código de shaders. El guard la valida aparte ([W] `tools/shadercache/README.md` L1–24; `tools/release/guard.py` L11–12).
- **Permisos** ([A] `AndroidManifest.xml`):
  - ninguno de almacenamiento;
  - `RECORD_AUDIO`: el micrófono para mods de código (Mod SDK `wwhd_mic_*`), y solo se pide al encender una opción de cantar (L21–22);
  - `RECEIVE_BOOT_COMPLETED`: reanudar la preparación tras reiniciar (L29 y L94–99);
  - `INTERNET` (L24), para dos cosas:
    - el catálogo de mods y sus descargas ([RT] `overlay/mods_tab.h` L71);
    - el código de la versión decomp;
  - `POST_NOTIFICATIONS`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE` y `WAKE_LOCK`: la preparación en segundo plano (L25–28);
  - OpenXR y Oculus: la pantalla flotante en Meta Quest (L11–19).
- **No acepta ficheros de otras apps**: ninguna actividad tiene VIEW ni SEND con datos [APK].
  - Se pueden abrir por su nombre, porque están exportadas y no piden permiso:
    - `WwhdActivity` (el juego);
    - `ExportSaveActivity`;
    - `ImportSaveActivity`.

    Fuente: [A] `AndroidManifest.xml` L129–137 y L149–163.

## Partidas

`{data}` = `/storage/emulated/0/Android/data/org.wwhdrecomp.wwhd/files`.

- El juego entra en esa carpeta (`chdir`) y pone `XDG_CONFIG_HOME={data}/config`, así que su configuración va en `{data}/config/wwhd` ([RT] `main.cpp` L521–527; [W] `README.md` L403–407).
- Lo de la preparación va en `{internal}`: `no_backup/ondevice` (el juego preparado), `no_backup/toolchains` y `no_backup/embedded-python` ([A] `AndroidGame.java` L157; `AndroidToolchain.java` L68; `EmbeddedPython.java` L41).
- `{data}/game` solo lo usa la ruta del PC ([A] `WwhdActivity.java` L428–436 y L572–579).

Dónde va cada cosa:

- **`{data}/save/`**: la partida, `user/cking.sav`, y las fotos de la Picto Box. Tiene la misma estructura que la carpeta `save/` del PC ([A] `SaveFiles.java` L16–32).
- **`{data}/save-randomizer-<sha>/`**: las de cada juego aleatorio, aparte ([RT] `randomizer_identity.h` L16–29; `mods/save_profile.h` L179–182).
- **`{data}/save-mod-<proveedor>-<sha256>/`**: la de un mod de código que declara partida propia, el perfil del mod ([N] `runtime/src/mods/save_profile.h` L138 y L183–199).
  - Sus copias van en `save-backups-mod-<proveedor>-<sha256>/`, y sus estados, en `config/wwhd/states-mod-<proveedor>-<sha256>/` ([N] `runtime/src/savestate.cpp` L2240–2256).
  - En `config/wwhd/save-profiles/<perfil>/` solo queda la carpeta de partidas elegida en ese equipo.
  - No se pueden exportar ni importar, y se borran al desinstalar ([W] `docs/mod-manager.md` L516–520).
- **`{data}/save-backups/<fecha>-<motivo>/`**: copias que hace el juego antes de cambios con mods experimentales ([RT] `mods/save_backup.h` L4–6; [W] `docs/mod-manager.md` L334).
- **`{data}/config/wwhd/states/`**: estados guardados ([RT] `savestate.cpp` L297).
  - `slotN.wwstate` y `last_session.wwstate` son texto de pocos KB y se pueden compartir. Con mods de historia, su `.records` va al lado ([N] `docs/portable-save-states.md` L5–13).
  - «Last session» se guarda solo al salir del juego y al pasar a segundo plano ([N] `runtime/src/save_convenience.h` L95–100; `gfx/vulkan/backend.cpp` L2182–2189).
  - `autosave/autosaveN.wwstate`, el guardado automático, va apagado de serie (`save_convenience.h` L43).
  - Los completos, `slotN.bin`, ocupan unos 270 MB y van apagados de serie. Llevan código y datos del juego: no se comparten nunca.
- **Escritura segura.** Importar cambia `save/` entera de golpe, renombrando carpetas (`.wwhd-save-stage` y `.wwhd-save-previous`). La anterior se guarda como `{data}/save-backup-<ms>-<uuid>` ([A] `TransactionalSaveStore.java` L17–37 y L77).

Cómo sacarlas y meterlas:

- **«Exportar partida»** (mantener pulsado el icono) deja `Download/WWHD-save-<aaaaMMdd-HHmmss>.zip` con `save/` y abre el menú de compartir ([A] `ExportSaveActivity.java` L14–55).
- **«Importar partida»** pide un zip, de «Exportar» o de la carpeta `save/` del PC, que tenga `user/cking.sav` ([A] `ImportSaveActivity.java` L12–25).
- Las dos se niegan con el juego abierto («Choose Settings › Quit Game before importing or exporting saves.»), y no lo cierran ([A] `SessionLease.java` L13 y L52–54).
- **«Wind Waker HD» en el gestor de archivos del sistema.** Un proveedor de documentos (`org.wwhdrecomp.wwhd.files`) enseña `{data}` entera ([A] `GameFilesProvider.java` L19–41 y L176–178; `AndroidManifest.xml` L50–57).
  - Partidas, `config` y mods se pueden escribir. `game` y las cachés de shaders son de solo lectura.
  - Su raíz admite elegir carpetas (`FLAG_SUPPORTS_IS_CHILD`).
  - Si se cambia la partida con el juego abierto, el juego la lee en el siguiente arranque (L29).
- **Copia de seguridad de Android** (cuenta de Google y paso a otro móvil): solo `save/` y `config/wwhd/settings.ini` ([A] `res/xml/data_extraction_rules.xml` L5–13; `full_backup_content.xml`).
- **Por USB**, desde un PC ([RT] `main.cpp` L521–523).
- **Desinstalar borra `{data}`**, partidas incluidas: antes hay que usar «Exportar partida» ([W] `docs/android.md` L113–114).
- **Compatibles con el PC**: el zip tiene la estructura de la carpeta `save/` del PC ([A] `ExportSaveActivity.java` L14–15). El launcher las comparte solo (ver «Partidas compartidas con el PC»).
- **En la v0.6.3, aún sin publicar:** «Keep a copy in a sync folder» (#1064) deja una copia de las partidas en la carpeta que elija el jugador, por ejemplo una de Syncthing. Va apagada de serie y no cambia dónde guarda el juego. Lo que sustituye en el móvil queda en `{data}/save-sync-backups/`.

Qué copia el launcher a GitHub, con su servicio de partidas de `Android/data`. Son las `saves` de la ficha:

| Posición | Ruta | Qué |
|---|---|---|
| 0 | `{data}/save` | la partida |
| 1 | `{data}/save-randomizer-*` | la de cada juego aleatorio |
| 2 | `{data}/config/wwhd/states` | los estados |
| 3 | `{data}/save-mod-*` | la de cada perfil de mods |
| 4 | `{data}/config/wwhd/states-mod-*` | los estados de cada perfil de mods |
| 5 | `{data}/config/wwhd/achievements.json` | los logros |

- **Las posiciones no se cambian**: las copias del móvil van por posición. Lo nuevo, siempre al final.
- **Las copias del propio juego se quedan fuera.** Ni `save-mod-*` ni `save-randomizer-*` casan con `save-backups`, `save-backups-<perfil>`, `save-backup-<ms>-<uuid>` ni `save-sync-backups`.
- **Los estados completos, también**: el launcher no copia ficheros de más de 64 MB.

## Partidas compartidas con el PC

- **Con la nube del juego de PC `zeldawwhdrecomp`** (`crossSave` en `catalog/android.json`). Las copias van a la release `saves-zeldawwhdrecomp` del repositorio privado del jugador, con el mismo formato que las del PC. El lado del PC está en [PC], «Partida compartida con Android».
- **Qué pasa de un lado al otro**, por su posición en las `saves` del PC:
  - 0: `{data}/save` con `{install}/data/save` (la carpeta entera).
  - 1 y 2, `settings.ini` y `controls.json`: no. Los ajustes y los controles son de cada equipo.
  - 3: `{data}/config/wwhd/achievements.json` con `{install}/data/user/achievements.json`.
  - 4: `{data}/config/wwhd/states/*.wwstate*` con `{install}/data/user/states/*.wwstate*`.
- **Mismo formato.**
  - La partida la escribe el mismo código en todas las plataformas, en `user/` y `common/` ([N] `runtime/src/hle/fs.cpp` L490–496). La del móvil tiene «the same layout as the save/ folder of the PC version» ([A] `SaveFiles.java` L16–17).
  - `cking.sav` no lleva la región: la de EE. UU. y la de Europa valen en los dos ([N] `tools/savegame/README.md` L41–42 y L208; `docs/android.md` L20 y L243). De la japonesa no lo dice.
  - Los estados `.wwstate` cargan en «any session of the same game, any build» ([N] `docs/portable-save-states.md` L11). El juego rechaza los de otra región y los de otro perfil de partida ([N] `savestate.cpp` L1541–1544).
  - Los logros son el mismo fichero, en la carpeta de configuración ([N] `mods/achievements.cpp` L77–81).
- **Versiones.** El APK y el zip del PC salen en la misma release, con el mismo número. No hace falta `versions: "own"`: si la copia es de otra versión, el launcher avisa.
- **Lo que se queda en la parte del móvil** (`saves-android-wwhd-recomp`): lo del randomizer, lo de los perfiles de mods y, de `states/`, lo que no es un `.wwstate` suelto (las imágenes `slotN.png`, los `.cfg`, `autosave/` y `randomizer-<sha>/`).
- **Hace falta el servicio de partidas de `Android/data`**: emparejar una vez con la depuración inalámbrica (Ajustes → «Partidas de Android/data»).
- **Con el juego cerrado del todo** (Settings → Quit Game). En segundo plano sigue vivo, y al guardar pondría encima su partida de antes.
- **En `fromApp`, desde la 0.7.9.** La ficha entera sigue en `games`, para no quitársela a nadie, y en `fromApp` va su id solo con `crossSave`: la app nueva lo suma a la ficha, y las viejas no lo ven. Con `crossSave` en `games`:
  - las apps de la 0.5.0 a la 0.6.0 enseñarían un error en la ficha, porque solo saben compartir lo de `{storage}`;
  - las de la 0.6.1 a la 0.7.8 compartirían, pero no podrían poner la partida principal de las copias hechas antes, que está en la parte del móvil.
- **Las copias de antes de compartir** siguen en «Copias» → «Solo del móvil». Al elegir una, la 0.7.9 pone también la partida principal ([L] `beforeSharing` y `oldPart`, en `src/android/src/lib/savegroups.ts`).
- **Lo que lee el jugador** (`note`): «La partida, los logros y los estados guardados pasan tal cual entre el PC y el móvil (los estados, solo con la misma región del juego). Hace falta el acceso a Android/data (Ajustes → «Partidas de Android/data»). Abre el juego una vez en el móvil antes de la primera copia, y cambia de partida con el juego cerrado del todo (Settings → Quit Game). No se comparten los ajustes ni las partidas del randomizer y de los mods. Si en el PC elegiste otra carpeta («Save folder»), esa partida no se comparte.»
- **Probado** (2026-12-29) en el navegador, con un GitHub falso y ficheros inventados: poner la copia del PC, subir la del móvil, lo de los perfiles de mods en la parte del móvil, reinstalar, conflictos y pasar desde la 0.7.8, la 0.7.6 y la 0.6.1. Las copias del móvil las pone también el código del launcher de PC, en Windows y en Linux. **Sin probar en un móvil**, ni restaurar antes de abrir el juego por primera vez (por eso la nota lo pide).

## Mods

- **Gestor dentro del juego**, en Ajustes › Mods ([W] `docs/mod-manager.md` L30–55).
  - Se guarda en `{data}/config/wwhd/ModManager/`: `Mods/<id>/manifest.json` y `profiles.json` ([RT] `mods/packages.cpp` L879; [W] `docs/mod-manager.md` L386–389).
  - **Integrados**, todos apagados de serie: cámara directa, trepar paredes, velocidad al correr y al navegar, saltar en cualquier sitio, textos instantáneos y más.
  - **Comunidad**: el catálogo es `ZeldaWWHDRecomp/ZeldaWWHDMods` (`index.json` de `main`, [RT] `overlay/mods_tab.h` L71).
    - Hoy tiene 15 mods, todos de código («guest») y 11 de ellos experimentales.
    - Solo valen para las copias de EE. UU. y Europa, y cada uno se compila para tu instalación [M].
  - **«Instalar desde un archivo o carpeta»**: un `.wwhdmod` (un zip con `manifest.json`) o una carpeta, con el selector del sistema ([W] `docs/mod-manager.md` L246–256 y L526–532).
  - **Packs gráficos de Cemu**, **modelos de GameCube** y traducciones de aficionados (L605, L676 y L698).
- **Mods de código.**
  - Necesitan el juego compilado con soporte para mods: el interruptor «Mods de código» o Ajustes › Mods › Use code mods. Se compilan en el móvil al arrancar ([W] `docs/setup-code-mods.md` L27–40).
  - Al encender uno, el juego pide confirmación una vez por versión: «Contains code that runs on your computer with the game's permissions…» ([W] `docs/mod-manager.md` L257–275).

## Logros

- **Mod integrado «Achievements»**, apagado de serie (Ajustes › Mods › Integrados) ([W] `CHANGELOG.md` L445–450; [RT] `mods/achievements_goals.h` L112).
  - Son 99 logros leídos de la partida, para todas las partidas juntas y para cada una.
  - Con trucos se pausan, salvo con «Earn with cheats». Cargar un estado no quita ninguno.
- **Fichero**: `{data}/config/wwhd/achievements.json`, nunca dentro de la partida ([RT] `mods/achievements.cpp` L1–4 y L79–80).
  - Formato: `{"format":1,"all":{…},"files":{"<n>:<nombre>":{…}}}` ([RT] `mods/achievements_store.h` L68–89).
- Es un fichero del propio juego, no de Recomp Achievements: leerlo no choca con la regla de `RL_SESSION`.
- El launcher lo copia a GitHub y lo comparte con el PC, pero no enseña los logros.

## Ajustes

- **Menú del juego**: con Atrás, o con mando manteniendo Select o pulsando Home ([RT] `platform/input_sdl.cpp` L1001–1003; [W] `README.md` L409–414).
- **`{data}/config/wwhd/settings.ini`** (líneas `clave=valor`) ([RT] `gfx/vulkan/overlay_sdl.cpp` L2–4 y L51). Claves (L230–256):
  - imagen: `resScale`, `scaleFilter`, `fxaa`, `aniso`, `aoMode` y `aoHires`;
  - efectos: `bloomStrength`, `grassDistance`, `horizonHaze`, `cloudShadows`, `cloudStyle` y `fullLight`;
  - fotogramas: `fps60`, `interpFps`, `fpsGenerated`, `fps60Paced`, `fpsHighPaced` y `heatGuard`;
  - Vulkan: `vkPresentMode` y `vkDevice`.
- **`{data}/env.txt`**: opciones `WWHD_*`, una por línea ([W] `README.md` L403–407).
- **Lo más útil en el móvil** ([W] `docs/android.md`):
  - Frame rate: 30, 40 (necesita pantalla de 40, 80 o 120 Hz) o 60 y más con interpolación (L22–39);
  - Heat guard (Normal, Relaxed u Off): con calor baja a 30 fps estables sin perder velocidad (L75–91);
  - Dynamic resolution: apagado, hasta el 75 % o hasta el 50 % (L41–57);
  - con menos de 3,8 GB de RAM arranca a 1× como mucho ([W] `CHANGELOG.md` L622).
- **Controladores de GPU propios (Adreno).** En Graphics se instalan, eligen y quitan paquetes zip de AdrenoTools, como Mesa Turnip ([W] `docs/android-gpu.md` L121–130; `docs/android.md` L18–19).
  - Se eligen con el selector del sistema, sin permiso de almacenamiento.
- **Controles** ([W] `docs/android.md` L11–20 y L93–102; `README.md` L409–414):
  - **Táctiles.** Dos estilos: Flexible (el de serie) o Clásico. Tienen editor de disposición, forma, opacidad, y exportar o importar la disposición.
  - **Mando** Bluetooth o USB. Esconde los táctiles mientras está conectado.
  - **Giroscopio** del móvil para apuntar, y vibración.
  - **Botón de vista** (arriba a la izquierda): TV con el GamePad en una esquina, solo GamePad o solo TV. Mantenido, cambia los 60 fps.
  - **La pantalla del GamePad** puede ir en una segunda pantalla: portátiles dobles, plegables o una pantalla externa ([W] `docs/android-implementation.md` L81–106).
  - **Meta Quest**: pantalla flotante (vista previa), y se juega con mando ([W] `docs/android.md` L153–175).

## Requisitos

- Android 13 o superior (API 33), de 64 bits (arm64-v8a). El APK x86_64 es solo para emuladores y Chromebooks ([A] `build.gradle` L16–21; [W] `docs/android.md` L72–73 y L108–109).
- **Vulkan 1.3**, por el rendering dinámico. El manifiesto lo marca obligatorio (`0x403000`) ([A] `AndroidManifest.xml` L5–6).
  - En un Adreno con controlador viejo, la app ofrece instalar uno propio, como Mesa Turnip ([W] `docs/android.md` L18 y L72).
- **Espacio**: unos pocos GB, más la copia privada de lo elegido (ver «Preparación»).
- **RAM**: no da mínimo.
- **Móviles probados** ([W] `docs/android.md` L59–70):

  | Móvil | SoC / GPU | Resultado |
  |---|---|---|
  | Galaxy S25 Ultra | Snapdragon 8 Elite, Adreno 830 | unos 59 fps, a toda velocidad |
  | Galaxy Z Fold 8 | SM8850, Adreno 840 | 60 fps (30 con calor), en las dos pantallas |
  | Lenovo Legion Tab | Snapdragon 8 Gen 3, Adreno 750 | 30 fps estables |
  | OnePlus 8 Pro | Snapdragon 865, Adreno 650 (Mesa Turnip) | 30 fps; un cierre de la GPU aún en estudio |
  | Galaxy Tab S6 Lite | Snapdragon 720G, Adreno 618 (Mesa Turnip), 4 GB | 15–24 fps, a media velocidad |

- **GPU con problemas**:
  - Qualcomm con su controlador anterior a la v700 (el de serie de los Snapdragon 855, 865 y 870) no tiene texturas BC. El juego las decodifica en la CPU, y eso cuesta algo al cargar zonas ([W] `docs/android-gpu.md` L23–32).
  - Mali y PowerVR: sin probar (L75).
- **Issues abiertos** (24 [G]). Uno es de Android: #849, en una Retroid Pocket Nova. Al salir con el atajo «Quit Game» del mando, el juego acaba con un error de Vulkan y ofrece el informe de fallo; jugar, va bien.
  - #876 (el estado «Last session» a veces no se guarda al salir) no es solo de Android.

## Enlaces

- Repositorio: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp
- Guía de Android en español: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/blob/main/docs/android.es.md
- Releases: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/releases
- Discord: https://discord.gg/dhFYzCJUAm ([W] `README.md` L3; la invitación funciona)
- Mods: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDMods
- Decompilación: https://github.com/ZeldaWWHDDecomp/wwhd ([W] `README.md` L16)
- Problemas: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/issues

## Qué hace ya el launcher y qué falta

Con la primera versión de la app Android:

- **Instalar y actualizar** el APK `android-arm64` de la última release estable, comprobando el paquete `org.wwhdrecomp.wwhd` y la firma `7ff6d35e…b213`, la misma en todas.
  - `versionName` es la etiqueta sin la «v» (0.5.3), así que se compara directamente.
- **Abrir**: el arranque normal entra en `SetupActivity`. Abre el juego si está listo, y la instalación si no.
- **Desinstalar, preguntando antes.** Dice que las partidas se borran y si la última está en GitHub, también la de los perfiles de mods. Si falta, ofrece subirla antes. Si no hay copia, recuerda «Exportar partida».
- **Copiar las partidas** a GitHub, con las del randomizer, las de los perfiles de mods, los estados y los logros, desde la 0.6.1.
- **Compartir con el PC** la partida, los logros y los estados que se pueden compartir, desde la 0.7.9.
- **Enseñar** requisitos, pasos, dónde están las partidas y enlaces.

Falta, por prioridad:

1. **Comprobar el móvil antes de instalar** (alta; sirve para todo el catálogo): arm64-v8a, API 33 o más, y `FEATURE_VULKAN_HARDWARE_VERSION` de 0x403000 o más.
   - Motivo: el APK pesa 171 MB y, instalado a mano, entra aunque el móvil no llegue.
   - Si falta Vulkan 1.3 en un Adreno, avisar en vez de impedirlo: el juego ofrece un controlador propio.
2. **Aviso al actualizar** (media). Tras instalar encima, el móvil puede volver a compilar el juego en segundo plano durante minutos, con su calor y su batería. Mejor hacerlo cargando.
3. **Versiones `devel-build` y APK hechos en un PC** (media).
   - Nunca ofrecer `devel-build`.
   - Si el APK instalado tiene un `versionCode` mayor que el de la release (por ejemplo, 446 frente a 406), explicar que no se puede instalar encima: hay que esperar a la siguiente estable, o exportar la partida y desinstalar.
   - Si la firma es otra (un APK compilado en un PC), explicar lo mismo.
4. **Avisar antes de restaurar si el juego sigue abierto** (media; sirve para todo el catálogo). Con el servicio de partidas se puede ver si su proceso vive; hoy solo lo dice la nota.
5. **Botones «Exportar partida» e «Importar partida»** (baja). El launcher ya copia y restaura las partidas sin ellos: serían para quien no quiera la depuración inalámbrica o la nube.
   - Abren `org.wwhdrecomp.wwhd/.ExportSaveActivity` e `.ImportSaveActivity` por su nombre (están exportadas). Solo sirven para la partida principal.
   - Exportar deja el zip en `Download/` y abre el menú de compartir. Con el juego abierto las dos se niegan, pero no lo cierran.
6. **Acceso a la carpeta del juego con SAF** (baja, por probar en un móvil). Las partidas, los estados y los logros ya se alcanzan con el servicio de partidas.
   - Se pide con `ACTION_OPEN_DOCUMENT_TREE` sobre la raíz «Wind Waker HD» del proveedor `org.wwhdrecomp.wwhd.files`, que admite elegir carpetas.
   - Daría lo que el servicio no toca: los ajustes (`config/wwhd/settings.ini`) y los mods. Y las partidas, a quien no quiera la depuración inalámbrica.
   - Hay que hacerlo con el juego cerrado: si se cambia la partida con el juego abierto, el juego puede volver a escribir encima la suya.
7. **«Abrir la instalación»** (baja). Es `SetupActivity` con el extra `org.wwhdrecomp.wwhd.SHOW_SETUP` a `true`, igual que el acceso directo «Configurar el juego». Desde ahí se puede:
   - elegir otro juego;
   - encender los mods de código;
   - pasar a la versión decomp;
   - usar el aleatorizador.
8. **Enseñar los logros** (baja). `config/wwhd/achievements.json` ya se copia con las partidas. Falta leerlo y la lista de los 99, que está en el código del juego.
9. **x86_64** (baja): `WindWakerHD-v…-android-x86_64.apk`, para Chromebooks y emuladores. `AndroidEntry` no tiene campo para esa variante.

No alcanzable:

- **Preparar el juego desde el launcher.** La copia, la traducción y la compilación las hace el servicio de la propia app, con su selector y su almacenamiento privado.
  - Motivo: no acepta VIEW ni SEND, y su `{internal}` es privado.
- **Escribir directamente en `Android/data/org.wwhdrecomp.wwhd/files`**: dejar `game/`, mods o `env.txt`.
  - Motivo: está cerrado desde Android 11, y el servicio del launcher solo toca las partidas. Para lo demás solo se llega por su proveedor (punto 6).
- **Instalar o encender mods.** Se instalan desde el gestor del juego, que pide confirmación para el código.
  - Con el punto 6 se podría copiar un `.wwhdmod`, pero encenderlo sigue siendo cosa del jugador dentro del juego. Así lo pide además la regla del proyecto: el código de un mod nunca se permite solo.
- **Seguir el avance de la preparación.**
  - Motivo: va en su almacenamiento privado y en su notificación.

## Fuentes

- Releases: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/releases/tag/v0.5.3 y `devel-build`. Lista: `gh api repos/ZeldaWWHDRecomp/ZeldaWWHDRecomp/releases` (24 releases).
- App Android (https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/tree/v0.5.3/android/app):
  - `build.gradle`, `src/main/AndroidManifest.xml`;
  - `res/xml/` (`shortcuts.xml`, `data_extraction_rules.xml`, `full_backup_content.xml`) y `res/values*/strings.xml`;
  - `SetupActivity`, `SetupService`, `SetupPolicy`, `SetupImport`, `SetupPicker` y `SetupRecoveryReceiver`;
  - `GameFilesProvider`, `SaveFiles`, `SaveSession`, `SessionLease` y `TransactionalSaveStore`;
  - `ExportSaveActivity`, `ImportSaveActivity`, `WwhdActivity` y `AndroidRandomizer`.
- Runtime (`runtime/src/`):
  - `main.cpp`, `savestate.cpp`, `randomizer_identity.h`;
  - `mods/` (`save_profile.h`, `save_backup.h`, `achievements.cpp`, `achievements_goals.h`, `achievements_store.h`, `packages.cpp`);
  - `overlay/mods_tab.h`, `gfx/vulkan/overlay_sdl.cpp`, `platform/input_sdl.cpp`.
- Herramientas:
  - `tools/android/ondevice_setup.py`, `tools/android/prepare_python.py`;
  - `tools/release/guard.py`, `tools/shadercache/README.md`;
  - `tools/recomp/builds.py`, `tools/recomp/builds/*.json`;
  - `.github/workflows/release.yml`.
- Documentación:
  - `README.md`, `CHANGELOG.md`;
  - `docs/android.md`, `docs/android.es.md`, `docs/android-implementation.md`, `docs/android-gpu.md`;
  - `docs/builds.md`, `docs/mod-manager.md`, `docs/setup-code-mods.md`.
- Issues: https://github.com/ZeldaWWHDRecomp/ZeldaWWHDRecomp/issues (abiertos, a 2026-12-06).
- Partidas (2026-12-29): el código de la etiqueta `v0.6.2` y de `main` (`861b440`, la v0.6.3 sin publicar), sin descargar ninguna release: `docs/portable-save-states.md`, `docs/mod-manager.md`, `docs/android.md`, `tools/savegame/README.md`, `CHANGELOG.md`, `SaveSync.java` y, en `runtime/src/`, `savestate.cpp`, `save_convenience.h`, `hle/fs.cpp`, `mods/save_profile.h` y `mods/achievements.cpp`. Issues #973 (abierto) y #1064 (cerrado).
- Catálogo público: https://recomplauncher.com/pc-catalog-web.json (ficha `zeldawwhdrecomp`; imágenes en `/media/pc-zeldawwhdrecomp-*`).
- Mods: https://raw.githubusercontent.com/ZeldaWWHDRecomp/ZeldaWWHDMods/main/index.json
