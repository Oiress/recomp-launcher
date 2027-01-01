# Hyrule Warriors: Age of Calamity · Age of Calamity Recomp

> **Aviso de antivirus (2027-01-01).** SecureAge marca `AgeOfCalamityRecomp Setup.exe`, uno de los programas del zip de la v0.7.8-alpha, como «Malicious»: 1 de 70 en VirusTotal. El zip entero sale limpio (0 de 58), y este launcher no abre ese programa. Detalle en [antivirus.md](../antivirus.md).

- Repositorio: eliasm4r/AgeOfCalamityRecomp · Licencia: GPL-3.0-or-later, con permiso añadido para combinarlo con la biblioteca DLSS de NVIDIA ([R] `THIRD_PARTY_NOTICES.md` L110) · Inspeccionado: 2027-01-01
- Última release: v0.7.8-alpha (2026-12-29) · Fichero de Windows: `AgeOfCalamityRecomp-v0.7.8-alpha-Windows-x64.zip` (69,6 MB, sha256 `0f332d5a0f087e91184f75ebbd400b0129afe569dd4f46e530774c68675ab1aa`) · `asset`: `^AgeOfCalamityRecomp-.*-Windows-x64\.zip$`
- **El zip no trae código del juego.** Lleva el código fuente del proyecto (`installer/sources.zip`), Python 3.13, las licencias y dos herramientas ya compiladas, `hactool` (abre la copia) y `xlate` (traduce los shaders). El juego se compila en el PC con la copia del jugador.
- Manifiesto (`recomplauncher.json`): sí, en la raíz del zip y del repositorio. Pide la copia con el campo antiguo `game` (una carpeta), no con `inputs`; el launcher lo lee como el input `game`.
- Releases: 53, casi a diario y todas como definitivas, aunque su nombre diga «alpha». No hay nocturnas ni etiquetas que se muevan: no hace falta `releaseTag`.
- Hasta la 0.3.11, las carpetas del juego se llamaban `dist/windows` y `dist/steamdeck`. Al actualizar, la preparación las renombra con sus partidas ([R] `tools/make_build.py` L586–606).
- Fuentes abreviadas: **[R]** AgeOfCalamityRecomp en `v0.7.8-alpha` (`2f29edc`); **[L]** este launcher. «L…» son líneas.
- El id `ageofcalamityrecomp` es el del catálogo público de recomplauncher.com, y de ahí salen la carátula, el logo y el icono. **Sin fondo (`hero`):** la imagen de ese catálogo es un cartel que dice que la retiraron por una reclamación de derechos de autor. El launcher usa la carátula.
- Hay otro proyecto del mismo juego, `Azzulin/EXCUUUUSE-ME-PRINCESS-`, del que este salió. Solo llegaba a la primera batalla, y no entra.

## Qué pone el jugador

- **Una carpeta** con su copia de Switch: el juego base (`01002B00111A2000`), la actualización 1.3.0, su `prod.keys` y, si los tiene, los DLC (`01002B00111A3…`) ([R] `README.md`; `tools/make_build.py` L1–47).
- **Formatos:** NSP, XCI, NSZ o XCZ. Los nombres dan igual: reconoce cada paquete por dentro.
- **Actualización:** solo la 1.3.0 (v327680). La 1.4.1 no vale todavía (issues #23, #54 y #60).
- **`prod.keys`:** vale también `prod.keys.txt`, como lo deja el Bloc de notas. El proyecto no enseña ninguna clave, y el launcher tampoco: solo pasa la ruta de la carpeta.
- No cambia la copia ni la mueve. Una vez preparado, se juega sin ella; el launcher la vuelve a pedir para prepararlo otra vez.

## Preparación

- **La orden:** `python/python.exe -u installer/setup.py --prepare --no-shaders --game-dir <carpeta> [--shaders]`.
  - `setup.py` descomprime las fuentes y lanza `tools/make_build.py`, que hace el trabajo ([R] `setup/setup.py` L1172; `tools/make_build.py` L1409–1500).
  - Sus pasos: comprobar la copia, herramientas, sacar el juego, sus datos, los DLC, traducir y compilar el código, montar la carpeta, los iconos de los botones, DLSS y, si se pide, los shaders.
- **La barra:** imprime `progress <0..1> <paso> (about n min left)` ([R] `tools/make_build.py` L384–396).
- **Qué descarga,** la primera vez:
  - MSYS2 con su compilador: una base con la versión y el SHA-256 fijados, y sus paquetes de los servidores de MSYS2 ([R] `tools/make_build.py` L66–70 y L864–905). Unos 3 GB en `toolchain/msys64` o, si la ruta tiene espacios, acentos o más de 100 caracteres, en `C:\AgeOfCalamityRecomp-tools`. Si ya hay un `C:\msys64`, lo usa;
  - `nvngx_dlss.dll`, solo con una tarjeta RTX: del repositorio de NVIDIA, con su SHA-256 comprobado ([R] L1277–1320).
- **Cuánto tarda:** de 20 a 30 minutos la primera vez, y horas en un PC antiguo. Una actualización solo rehace lo que cambia ([R] `README.md`).
- **Cuánto ocupa:** unos 50 GB mientras se prepara por primera vez y unos 30 después ([R] `README.md`). Antes de empezar comprueba el espacio, y dice cuánto falta (L530–575). En FAT32 no se puede.
- **Los shaders** van aparte, porque pueden ser horas. Sin ellos se juega antes, pero hay tirones la primera vez que sale cada efecto.
- **El programa de instalación** (`AgeOfCalamityRecomp Setup.exe`) es el que marca un antivirus. Este launcher no lo abre: usa `python/python.exe`, que sale limpio.
- **Cómo se abre:** `python/pythonw.exe installer/setup.py --play`. Si lo compilado es de una versión anterior, abre su propia ventana para rehacerlo ([R] `setup/setup.py` L1197). Con el launcher no suele pasar: tras actualizar, lo vuelve a preparar él.
- **Códigos al cerrarse:** 70, el juego se ha parado por un error; 71, un fallo ([R] `runtime/dispatch.c` L42–60; `runtime/main.c` L225–263). Su manifiesto no los explica; la entrada, sí.

## Partidas

- En la carpeta del juego, `dist/AgeOfCalamityRecomp/profile/` ([R] `runtime/fs_host.c` L9–18):

  | Ruta | Qué es |
  | --- | --- |
  | `save/00000000000000010000000000000001/svdt` | La partida, 1 MiB. Ahí se puede poner una de la Switch o de un emulador, de la 1.3.0 o anterior |
  | `achievements.txt` | Los logros conseguidos |
  | `save-tx` y `temp` | De paso, mientras guarda |
  | `save-backup` | Las copias del juego: las diez últimas y la última de cada uno de los siete días anteriores. Se vuelve a una desde F1 → Game → Saves |
  | `cache` | Se rehace sola |

- Su manifiesto guarda `save`, para Windows y para la Steam Deck. La entrada añade `achievements.txt`: sin él, los logros se perderían al desinstalar.
- El nombre de la carpeta de la partida es siempre el mismo desde la 0.5.16. Antes cada instalación se ponía el suyo, y una copia de otro PC no la encontraba (#51).
- `save-backup` no entra en las copias del launcher: son las del juego, y se abren desde Gestionar → «Copias del juego».

## Ajustes

- **Fichero:** `settings.ini`, junto al programa. Lo crea la preparación, con una línea de comentario ([R] `tools/make_build.py` L1253). El juego solo reescribe las claves que cambias y deja el resto como está ([R] `runtime/cfg.c` L1–9).
- **Los 31 de su manifiesto,** en español. Se ven 24; los otros 7 son deslizadores (sombras suaves, brillo, contraste, saturación, gamma, volumen y zona muerta) y el launcher aún no los enseña. Están en el menú del juego, F1.
- **Uno añadido por la entrada:** «Compartir información» (`share_info`, en `[diagnostics]`). Ver «Extras».
- **Los nombres de las opciones** se quedan como en el juego (Off, On, Game…): la ayuda de cada ajuste los explica.
- Solo en su menú: las teclas, los mandos de cada jugador, amiibo, la generación de fotogramas y el HDR.

## Mods

- **Carpeta:** `dist/AgeOfCalamityRecomp/mods/<nombre>/`, con `romfs/`, `exefs/` (`.ips` y `.pchtxt`, no `subsdk*`) o `cheats/` dentro. Vale también la estructura de Atmosphere ([R] `runtime/mods.c` L1–24).
- **Se encienden y se ordenan en el juego,** en F1 → Mods. Lo guarda en `settings.ini` (`mods_order` y `mods_disabled`).
- **Trucos:** los del propio juego, en `cheats/*.txt`. Los que cambian código hacen que el juego se recompile una vez.
- **Comunidad:** GameBanana (https://gamebanana.com/games/8483). Hay una traducción al portugués de Brasil hecha por aficionados.
- **En el launcher:** el botón de la carpeta. No instala ni ordena mods.

## Logros

- **Del propio juego,** desde la 0.7.4: 40, con 730 puntos, en diez grupos. 35 son del juego base y 5, del pase de expansión ([R] `runtime/achievements.c` L136–215).
  - Los saca de la partida, al acabar cada misión: cuenta también lo que ya tenías hecho (L1–10).
  - Cada uno es de bronce, plata, oro o diamante: 5, 10, 25 o 50 puntos (L69).
- **Fichero:** `achievements.txt`, con una línea `<nombre> <segundos desde 1970>` por logro. Lleva también líneas `cheated <SHA-256 de la partida>`: con un truco encendido, esa partida no consigue más logros, y los que tenía se quedan. El launcher se salta esas líneas.
- **El launcher los enseña:** la lista sale del código del juego, que es libre (GPL-3.0), en la versión instalada y sin copiarla aquí: los ids y los puntos, de `runtime/achievements.c`; qué texto lleva cada uno, de `runtime/ui/achievements_page.cpp`; y los textos, ya en español, de `runtime/ui_text.h` y `runtime/ui_text.c`. El lector es `aoc` ([L] `src/main/ownlists.ts`).
- **RecompLauncher:** el juego también le manda estos logros, si se abre desde él (`RL_SESSION`). Este launcher no abre ese canal ni usa `achievements.json`, el de la raíz del repositorio, que es la lista que aloja RecompLauncher. Enseñar los de su propio fichero lo decidió el usuario (2027-01-01; ver «Límites que no se cruzan», en `CLAUDE.md`), como con Breath of the Wild, Chrono Trigger y Kid Icarus: Uprising.

## Extras

- Dos jugadores en pantalla partida: se pulsa el stick izquierdo en el mapa.
- 21:9, 32:9 y 16:10, generación de fotogramas, HDR (Windows tiene que tenerlo encendido), amiibo y giroscopio.
- F1, menú; F8, marcar un momento en el registro; F9, quitar el marcador en la batalla; F10, el panel de rendimiento; F11, pantalla completa; F12, captura.
- **Datos anónimos, activados de serie.** Un minuto después de abrirse, y luego cada 5, el juego manda a su autor un número al azar de esa sesión, el sistema, la versión, los fps medios, la resolución y la escala. Su servidor añade el país ([R] `runtime/census.c` L1–9). Se quita en Ajustes → «Compartir información» o en el juego, F1 → Avanzado. La preparación lo avisa al acabar.

## Requisitos

- Windows 10 2004 o más nuevo, u 11. Gráfica con Vulkan 1.3. Procesador con SSE4.2; con AVX2 va más rápido. 8 GB de RAM, 16 recomendados ([R] `README.md`).
- Internet la primera vez, para las herramientas.
- Con Smart App Control encendido, Windows 11 puede no dejar que se abra lo compilado: el proyecto no firma sus programas. La preparación lo avisa.

## Enlaces

- Discord: https://discord.gg/QynX7J6JFU
- Mods: https://gamebanana.com/games/8483
- Mods y trucos, y preguntas frecuentes, en su README.

## Issues que afectan a jugar (1 abierto de 74)

- **#75** (abierto, 2027-01-01): la preparación se para con el código 1 en una ROG Ally, con la 0.7.8.
- **#63 y #65:** se cierra con el código 70 en la última batalla, con una RTX 3080 a 21:9. Están cerrados, pero su autor dice que aún no está arreglado. Quien lo contó terminó el juego.
- **#74:** pantalla en negro al acabar una misión, en la 0.7.8. **#73, #67 y #64:** otras pantallas en negro; la de la escala 3D alta se arregló en la 0.7.8.
- **#59:** la preparación falla con el código 254 porque un antivirus, o la protección contra vulnerabilidades de Windows, no deja abrir los programas de MSYS2. La entrada lo traduce.
- **#41:** Avast no dejaba que el juego escribiera sus partidas.

## Antivirus

- **VirusTotal** (2027-01-01, buscado por el SHA-256 de GitHub, sin subir ni descargar nada):
  - el zip, 0 de 58;
  - de sus 180 ficheros, uno marcado: `AgeOfCalamityRecomp Setup.exe`, por SecureAge, «Malicious», 1 de 70. https://www.virustotal.com/gui/file/f5bcf6f6af8d7a11e1c325182f741e5b7cbbf807834389a0ed216221953b6e77/detection
  - `python/python.exe`, el que usa este launcher, 0 de 69.
- **Issues:** ninguno cuenta que un antivirus los marque como virus. Dos hablan de bloqueos (#41 y #59).
- **Lleva aviso.**

## Qué hace ya el launcher y qué falta

Con su entrada en el catálogo:

- **Instalar, actualizar y volver a preparar** desde las releases, con la barra y sus mensajes en español.
- **Los fallos de la copia,** explicados en español: qué falta, qué versión no vale.
- **Copias** de la partida y de los logros.
- **Los 40 logros,** con sus puntos y sus grupos.
- **25 ajustes** en español, también el de no mandar datos.
- **Carpetas:** partidas, copias del juego, mods y registros.
- **Si el juego se cierra por un error,** lo dice y adónde mirar.

Falta:

- **Probarlo con una copia de verdad** (prioridad alta). Solo se ha probado con un juego de mentira.
- **Los deslizadores** (prioridad media, launcher): 7 de este juego y 16 de Age of Imprisonment. Hoy se cambian en el menú del juego.
- **Encender y ordenar mods desde el launcher** (prioridad baja). Son dos claves de `settings.ini`, pero habría que saber leer cada carpeta, y el menú del juego ya lo hace.
- **Traducir las opciones** (prioridad baja): habría que copiar sus valores a la entrada, y se quedarían viejos si el juego los cambia.

## Prueba en una copia aislada (paso 6)

**Hecha (2027-01-01), con un juego de mentira.** El zip de verdad no se ha instalado: uno de sus programas está marcado, y la regla es no descargarlo ni abrirlo para comprobarlo. Se preparó un sustituto que imprime y escribe lo mismo que dice su código.

- Preparar: la barra en español, los fallos de la copia con su motivo y volver a preparar.
- Jugar: al cerrarlo avisa de los logros nuevos, con su fecha, y la copia lleva la partida y `achievements.txt`.
- La lista de logros, la de verdad, leída de su repositorio: los 40, en español.
- Los 25 ajustes dicen lo que vale ahora y se escriben en su sección, sin tocar el comentario.
- Cada carpeta abre la suya. «Copias del juego» abría las del launcher, y ya está arreglado.
- Los códigos 70 y 71 dan su motivo, y la copia se hace igual.
- Con el catálogo nuevo, la 0.7.4, la 0.7.9 y la 0.8.0 también lo enseñan y lo preparan. Sus logros, desde la 0.8.1.

## No comprobado

- El juego de verdad: ni instalado, ni preparado, ni abierto.
- Un logro conseguido jugando. El fichero de la prueba estaba hecho a mano.
- Cuánto tarda y cuánto ocupa: es lo que dice su README.

## Linux

### Fichero

- `AgeOfCalamityRecomp-v0.7.8-alpha-Linux-x64.tar.gz` (6,1 MB, 887 ficheros, sha256 `d963f43b8b9d653a406becb7b4cc9b042bdfb7660b354ffc2831385aa83c1b0e`). El launcher lo elige solo.

### Qué abre y preparación

- **Preparar:** `setup.sh`, que con `--prepare` llama directamente a `tools/make_build.py` ([R] `setup.sh`). Necesita `python3`.
  - Las herramientas las instala con el gestor de paquetes del sistema, y pide la contraseña. En SteamOS y Bazzite, que no dejan, las mete en un contenedor de distrobox, `acr-build`.
  - Usa también `~/AgeOfCalamityRecomp-build` y `~/.venvs/AgeOfCalamityRecomp`, unos 6 GB.
  - Los shaders y DLSS son solo de Windows.
- **Jugar:** la entrada abre `dist/AgeOfCalamityRecomp-SteamDeck/AgeOfCalamityRecomp.sh`, no `setup.sh`. Ese necesita `tkinter` para todo lo que no sea preparar, y muchos sistemas no lo traen.
  - Lo que se pierde: que el juego se recompile solo tras añadir un truco de código. Se arregla volviendo a preparar.
- **Steam Deck:** el proyecto propone compilarlo en un PC y copiarle la carpeta (los datos del juego son 10,9 GiB).

### Partidas

- Las mismas, en `dist/AgeOfCalamityRecomp-SteamDeck/profile/`. Con `linux.saves`, las copias valen en los dos sistemas.

### Ajustes, mods y logros

- Iguales, en `dist/AgeOfCalamityRecomp-SteamDeck/`. El «Perfil» de la Deck trae sus propios valores de serie.

### Requisitos y problemas

- Linux de 64 bits con `python3` ([R] `README.md`). Lo demás, como en Windows.
- La 0.7.x arregló el suelo y los personajes invisibles en la AMD BC-250, y la 0.5.19, la preparación en Bazzite y otros sistemas de solo lectura ([R] `CHANGELOG.md`).

### Qué hace ya el launcher en Linux y qué falta

- Hecho: elige el fichero, prepara, juega, y guarda y restaura las partidas del PC.
- Falta: **probarlo en un Linux de verdad** (prioridad alta). Solo están probadas las partes que no lo necesitan.

## Fuentes

- https://github.com/eliasm4r/AgeOfCalamityRecomp, etiqueta `v0.7.8-alpha`: `README.md`, `CHANGELOG.md`, `THIRD_PARTY_NOTICES.md`, `recomplauncher.json`, `setup.sh`, `setup/setup.py`, `tools/make_build.py`, `runtime/` (`achievements.c`, `census.c`, `cfg.c`, `dispatch.c`, `fs_host.c`, `main.c`, `mods.c`, `ui_text.h`, `ui_text.c`, `ui/achievements_page.cpp`) y sus 74 issues.
- Inspección automática (`scripts/inspect-repo.mjs`), para Windows y para Linux.
- VirusTotal, con los enlaces de arriba.
