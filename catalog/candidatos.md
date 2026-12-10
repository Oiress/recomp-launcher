# Candidatos para el catálogo: DS y 3DS a una pantalla, Zelda, Pokémon y mejoras gráficas

Revisión del 10 de diciembre de 2026. Es una criba: ningún juego de aquí entra en `catalog.json` sin su inspección a fondo (la «regla fija» de `CLAUDE.md`).

## Cómo se ha hecho

- **Catálogo público de recomplauncher.com** (2.846 apps), filtrado:
  - por consola (DS y 3DS);
  - por franquicia (Zelda y Pokémon);
  - por las etiquetas de mejoras (panorámico, alta resolución, más fps, texturas HD...).
- **Búsqueda fuera de ese catálogo**, en GitHub y en la web (ver «Fuera del catálogo público»).
- **`inspect-repo.mjs` sobre 80 repositorios.** Saca de cada uno:
  - la última release y su fichero de Windows;
  - lo que hay dentro del zip, leído por rangos;
  - el manifiesto;
  - los issues que hablan de antivirus.
- **Lectura a mano** del README de todos y de los issues de antivirus de los que tienen alguno.
- **No se ha descargado, instalado ni ejecutado nada.**
- Las estrellas (★) son las de GitHub a día de hoy.
- recomplauncher.com marca muchos de estos proyectos como hechos con ayuda de IA. No lo he usado para descartar.

Qué es cada cosa:

| Tipo | Qué quiere decir |
|---|---|
| **Recomp** | El código del juego se traduce a código nativo (estática o AOT), casi siempre en tu PC y desde tu copia. Puede imitar parte del hardware, como hace RT64 en las de N64. |
| **Port** | Se compila desde una decompilación del juego. |
| **Recreación** | El juego se ha reescrito desde cero y lee los datos de tu ROM. |
| **Emulador** | El juego corre dentro de un emulador modificado y empaquetado. |

## Lo que recomiendo

### Primera tanda

Son los que mejor cuadran con lo pedido, y el launcher ya sabe instalarlos (dos de ellos solo como preliminares). Van por orden. Lo que ha salido después en sus inspecciones a fondo (`catalog/inspecciones/`) va en cada fila.

**Cómo ha quedado (2026-12-10).** Las diez inspecciones están hechas, cada una con su informe.
- **En el catálogo, ocho:** Dusklight, Wind Waker HD, LAS Recomp, eidos, msr2ds, Uprising Recompiled, Let's Go Recomp y Egg of Time.
  - Cinco llevan aviso de antivirus: Dusklight, Wind Waker HD, LAS, eidos y Egg of Time.
  - Probadas en una copia aislada. Se instalaron de verdad msr2ds, Let's Go y Uprising (la 0.3.9, desde «Versiones»). De las que tienen aviso solo se miraron las marcas.
  - La preparación de Wind Waker HD se probó con un Gitea falso. La prueba encontró que sus dos claves no llegaban al programa: ya está arreglado en la entrada (ver su informe).
- **En el catálogo para la próxima versión del launcher, tres:** Savage Wind, TriAevum (Echoes of Time) y Moonfall Curse.
  - Van en el grupo `fromLauncher` de la 0.5.2, porque necesitan `releaseTag`. La 0.5.1 instalaría la nocturna de Savage Wind, o Echoes en lugar de Moonfall. Esa versión no lee el grupo, así que no las ve. Saldrán en cuanto se publique la siguiente.
  - TriAevum y Moonfall entran porque lo decidiste tú (2026-12-10), aunque su zip trae el código del juego ya traducido y compilado.
  - Probadas en una copia aislada: se instaló el zip de verdad de Echoes, y la preparación se probó con un Forge falso. La prueba encontró dos fallos de sus entradas, ya arreglados: las extensiones iban con punto, y el resultado de Forge, que es JSON con sangría, se habría visto debajo de la barra.
  - Savage Wind lleva su aviso de antivirus, que ya sale en Descubrir.
- **Lo que la prueba arregló en el launcher:**
  - `releaseTag`;
  - «Preparar de nuevo» solo con paso de preparación;
  - la portada ya no se mete debajo de la barra de arriba con un «qué pones tú» largo;
  - un juego añadido desde Descubrir que luego entra en el catálogo se ve con la entrada del catálogo;
  - `fromLauncher`, para las entradas que necesitan una versión más nueva que la publicada;
  - la línea de debajo de la barra sale traducida con `texts`, y las líneas que se traducen a «» no se enseñan;
  - una opción con un número se reconoce aunque el fichero lo escriba de otra manera (`1.0` y `1`).

| # | Juego | Proyecto | Por qué |
|---|---|---|---|
| 1 | Zelda: Twilight Princess | TwilitRealm/dusklight | El que más estrellas tiene de todos (★6.656). Tiene mods y D3D12/Vulkan. Ya está en el catálogo de Android y sus partidas de GameCube son el mismo fichero en el PC: es el candidato natural a compartir partida con el móvil. |
| 2 | Zelda: Wind Waker HD | ZeldaWWHDRecomp/ZeldaWWHDRecomp | Recomp de Wii U a Vulkan, con randomizer. Ya está en Android. |
| 3 | Zelda: Link's Awakening (Switch) | peiikai/LASRecomp | Recomp muy usada (★2.705), con Vulkan y randomizer. Todavía es beta. En ella se basan Let's Go, SkywardRecomp y las dos de Leyendas: Arceus. |
| 4 | Zelda: Breath of the Wild | Revivedx/SavageWindRecomp | ★5.827. Se acaba de principio a fin y trae un manifiesto completo. Es una beta (solo preliminares) y compilar pide unos 35 GB. Su zip de la 0.7.1-beta.1 lo marca 1 antivirus de 57 en VirusTotal: va con aviso. Publica también una nocturna, que su entrada se salta con `releaseTag`. |
| 5 | Zelda: Ocarina of Time 3D (3DS) | coccofresco/TriAevum | A una pantalla y con un renderer propio: luces, sombras y MXAO. Es lo más vistoso de 3DS. Es beta (solo preliminares) y ocupa 1,2 GB. **Entra porque lo decidiste tú (2026-12-10):** desde septiembre, su zip trae el código del juego ya traducido y compilado (una DLL de 177 MB), y la preparación solo lo activa con tu copia. Lo mismo Moonfall Curse (Majora's Mask 3D), que entra también. Las dos, para la próxima versión del launcher. |
| 6 | Pokémon Negro y Blanco (DS) | Project-Holon/eidos | Port nativo con un modo a una pantalla que adapta la interfaz. Trae manifiesto. Su `eidos-setup-windows.exe` lo marcan 3 antivirus de 69 en VirusTotal: va con aviso, aunque el zip que instala el launcher sale limpio. |
| 7 | Metroid: Samus Returns (3DS) | gminustwo/msr2ds | Port nativo a una pantalla, con HDR y escalado. Va por la 2.5.7. |
| 8 | Kid Icarus: Uprising (3DS) | Angle-Brackets/UprisingRecompiled | Recomp con Vulkan: menús y HUD a una pantalla, hasta 16× de resolución y 240 fps, y juego en línea. Su manifiesto es de los más completos. |
| 9 | Pokémon: Let's Go (Switch) | raulzrrs/letsgo-recomp | La de Pokémon con más mejoras gráficas: FSR 3.1, SSAO e iluminación indirecta. Aún sin terminar. |
| 10 | Chrono Trigger (DS) | power-pudu/egg-of-time | «Hecho para una pantalla». Trae manifiesto (con RetroAchievements) y 31 releases. Su zip de la 1.7.6 lo marca 1 antivirus de 65 en VirusTotal (Bkav Pro): va con aviso. |

### Segunda tanda

Son buenos, pero más verdes, con algún reparo o fuera del centro de lo pedido.

- **Zelda**:
  - Skyward Sword HD (SkywardRecomp, con el pack 4K);
  - Echoes of Wisdom (ReTri);
  - Wind Waker de GameCube (bluewake);
  - A Link Between Worlds: elegir uno de los tres tras inspeccionarlos;
  - Zelda II (z2rs);
  - Age of Calamity.
- **Pokémon**:
  - gen1recomp (el más popular, ★4.251, pero es una recreación en Lua y no una recomp);
  - Leyendas: Arceus (PokeL-ARecomp);
  - XD (Pokemon-XD-PC-Port);
  - Platino (cybervisi0n/pokeplatinum);
  - Mundo Misterioso: Exploradores del Cielo (SkyRecompiled).
- **DS y 3DS a una pantalla**:
  - Super Mario 3D Land (3DNewLand, creado hace tres días);
  - Castlevania: Dawn of Sorrow;
  - FF Crystal Chronicles: Echoes of Time;
  - Fire Emblem Fates (Haiku);
  - Metroid Prime Hunters (SecondHunt).
- **Gráficos**:
  - Super Mario 3D World + Bowser's Fury (Super3D);
  - Sonic 06 (MarathonRecomp, hecho sobre el trabajo de Unleashed Recompiled);
  - Star Fox 64, Mario Kart 64 y Super Mario 64 de HarbourMasters (los tres ya están en Android);
  - Animal Crossing (Nookery).

### Lo que no entra hoy

| Motivo | Proyectos |
|---|---|
| Solo publican un instalador `.exe` | Kingdom Hearts 358/2 Days, Super Mario Galaxy (nebula), Diamante Brillante (strahlender), pokeheartgold-single-screen |
| Son un lanzador que baja el juego por su cuenta | Colosseum/XD (orre-launcher), Super Mario Sunshine (sms-launcher), Zelda-3-Launcher, Triforce |
| Formato que el launcher no abre | Super Mario 3D Land de Okxmir (`.rar`), The Minish Cap (`.tar.gz`), Lake-Trio (un zip dentro de otro) |
| Ya hay otro del mismo juego en el catálogo | Ocarina of Time de Switch 2 (HeyListen, ocarina-recomp, NX2navi/Triforce: está Longshot), Tears of the Kingdom (ultratears), Banjo-Kazooie (Lighthouse) |
| Emulador empaquetado (decides tú) | DekUI, ReMasked y SariaUI (Azahar), fulldex (melonDS), The Oracles Project (SameBoy/mGBA) |

## Antes de elegir: lo que el launcher todavía no sabe hacer

1. **Instaladores.** En `main` no se instala un `.exe` de NSIS o Inno Setup; la rama que los instala no se ha juntado. Con ella entrarían KH Days, nebula y strahlender.
   - De pokeheartgold-single-screen hay que mirar antes si su `setup.exe` es un instalador o un programa como el de ssrecomp.
   - Los `win-portable.exe` de orre-launcher y sms-launcher son lanzadores que se bajan el juego: no encajan aunque se instalen.
2. **Formatos.** Ni `.rar` ni `.tar.gz`, ni un zip con otro dentro.
3. **Manifiesto.** El launcher no lee estas claves:
   - `games` (gen1recomp y AlolaHawaiCpp). Funcionan sin ella porque sus ROM son opcionales y el juego trae su propio menú; con ella, cada juego tendría su botón.
   - `looks` (Uprising, Super3D, Castlevania), `system` y `retroachievements` (Egg of Time).
4. **Dos juegos en un repositorio.** TriAevum publica Ocarina («Echoes of Time») y Majora's Mask 3D («Moonfall Curse»), y Phantom Tracks, Phantom Hourglass y Spirit Tracks. Con el `asset` solo no bastaba: si no encaja con ningún fichero de una release, el launcher elige uno por su cuenta, y Moonfall Curse habría instalado el zip de Ocarina. Ahora cada entrada lleva un `releaseTag` con las etiquetas de su juego (`^moonfall-curse-v`, `^ph-v`, `^st-v`). Probado con las releases reales.
5. **Nocturnas.** SavageWind tiene una release `nightly` que cambia cada día, y por lo mismo el launcher la habría instalado aunque el `asset` no la nombre. Su entrada lleva `releaseTag: "^v\\d"`.
6. **`asset` con la versión dentro.** El que propone la inspección no sirve para la siguiente versión (DK64: `…-Release-1-0-3.zip`). Hay que generalizarlo.
7. **Tamaño.** Va en `requires`:
   - TriAevum ocupa 1,2 GB descomprimido y HeyListen 1,5 GB;
   - SavageWind pide unos 35 GB libres para compilar y Let's Go más de 20 minutos.

## Avisos de antivirus que habría que poner

Por la regla de `CLAUDE.md`, el aviso se pone aunque el proyecto diga que es un falso positivo. Al añadir el juego, cada uno va a la lista `antivirus` y sus pruebas a `antivirus.md`. Lo de abajo sale de los issues de cada proyecto.

| Proyecto | Qué se ha contado | Dónde |
|---|---|---|
| Dusklight | Smart App Control bloqueó las DLL de la 2.0.1 («Bad Image», 0xc0e90002) | #2559 |
| Wind Waker HD Recomp | Defender: `Trojan:Script/Wacatac.H!ml` en el zip de la 0.3.0. Más avisos hasta la 0.5.1 | #228, #38, #58, #84, #99, #486 |
| LAS Recomp | Defender borró `lasrecomp.exe` de la 0.6.0; antes, el de una beta. El autor dice que es un falso positivo | #845, #587 |
| bluewake | Defender: `Trojan:Win32/Tecabans.STV!cl` en el zip de la 0.8.0 | #422 |
| Ghostship | Defender: troyano grave en `Ghostship.exe`. VirusTotal en la versión Mary-Celeste | #269, #254, #221, #203 |
| Starship | VirusTotal: Kingsoft, `Script.Ks.Malware.21182`, en una compilación de Linux | #127 |
| SymphonyRecomp | Defender borra `Silk.NET.Vulkan.dll` | #64 |
| Metroid Prime Hunters Recomp | Defender marca algunas builds oficiales | #40 |
| nebula | Defender: `Trojan:Win32/Sabsik.FL.A!ml` en la 1.01; enlace de VirusTotal de la 1.0.2 | #43, #40, #26, #18, #47 (abierto) |
| SkywardRecomp | `skywardextract.exe` marcado como `Gen:Suspicious.Cloud.15.2.TDZ` (no dice qué antivirus) | #40 (abierto) |
| HeyListen | Malwarebytes | #33 |
| NX2navi | El `Setup` 0.10.1, marcado como troyano; Defender con dos detecciones | #929, #832 (abiertos) |
| Super Mario Bros. Remastered | Defender: troyano | #818, #817 |
| Super Mario Strikers | Defender | #3 |
| Perfect Dark (port) | Defender: `Bearfoos` en `pd.exe` | #129 |
| ssrecomp | Ya está en la lista | — |
| SavageWind | VirusTotal: Zillya, `Trojan.Stealer.Win64.2764`, en el zip de la 0.7.1-beta.1 (1 de 57) | VirusTotal, 2026-12-10 |
| eidos | VirusTotal: Arctic Wolf («Unsafe»), SecureAge («Malicious») y Sophos («Generic ML PUA») en `eidos-setup-windows.exe` de la 0.2.9 (3 de 69). El zip `eidos-standalone`, 0 de 67 | VirusTotal, 2026-12-10 |
| Egg of Time | VirusTotal: Bkav Pro, `W32.Malware.FFB21431`, en el zip de la 1.7.6 (1 de 65) | VirusTotal, 2026-12-10 |

**VirusTotal de la primera tanda** (2026-12-10). Se buscó cada fichero de Windows por el SHA-256 que da GitHub, sin subir ni descargar nada. Además de los tres de arriba, salen limpios:

- Dusklight 2.0.3, 0 de 65 (y 0 de 67 el de ARM64);
- Wind Waker HD 0.6.2, 0 de 65 (y 0 de 62 el de ARM64);
- LAS Recomp 0.6.2, 0 de 63;
- TriAevum 0.8.0-beta.2, 0 de 44, y Moonfall Curse 0.5.0-alpha.1, 0 de 42;
- msr2ds 2.5.7, 0 de 65; UprisingRecompiled 0.3.9, 0 de 67; letsgo-recomp 0.7.8, 0 de 60.

Dusklight, Wind Waker HD y LAS llevan aviso igualmente, por sus issues.

Sin ningún issue de antivirus entre los que se leyeron: TriAevum, eidos, Egg of Time, UprisingRecompiled, letsgo-recomp, SavageWind (de 1.591 issues), DekUI, fulldex, albw-native y PokeL-ARecomp.

En msr2ds hay un issue (#47, cerrado) en el que `Python could not be unpacked`, pero no habla de ningún antivirus.

## 1. DS y 3DS a una pantalla

### 3DS

| Juego | Proyecto (★ · licencia) | Qué es | Release | Pone el jugador | Encaje |
|---|---|---|---|---|---|
| Ocarina of Time 3D | coccofresco/TriAevum «Echoes of Time» (791 · GPL-3.0) | Recomp AOT sobre piezas de Azahar, SoH, libultraship y NVIDIA NRI. Una pantalla, interfaz HD, luces, sombras y MXAO | v0.8.0-beta.2, preliminar. Zip de 520 MB (1,2 GB) | Volcado descifrado EUR o USA (`.3ds`, `.cci`) | Solo si lo decides tú: trae el código del juego ya compilado (ver su informe) |
| Majora's Mask 3D | coccofresco/TriAevum «Moonfall Curse» (mismo) | Lo mismo, en su primera alfa | moonfall-curse-v0.5.0-alpha.1, preliminar | Volcado descifrado europeo | Lo mismo que Echoes of Time. Entra con `prerelease`, su `asset` y `releaseTag` |
| Ocarina of Time 3D | OTPR26/Ocarina-ReTuned (175 · sin licencia) | Fork de TriAevum: HUD a una pantalla, 60 fps, packs de texturas, también Android | v0.9.2, preliminar. 217 MB (756 MB, con compilador) | Volcado descifrado | Dudoso: fork de un GPL-3.0 sin licencia |
| Metroid: Samus Returns | gminustwo/msr2ds (332 · GPL-2.0) | Port nativo («ya no usa emulación»). Una pantalla (Start abre la de abajo), HDR, escalado, modo 3DS opcional | v2.5.7, 9 MB | Volcado descifrado USA, EUR o JPN (`.3ds`, `.cci`, `.cxi`, `.zcci`) | Entra ya. Manifiesto en el repositorio |
| Super Mario 3D Land | gminustwo/3DNewLand (120 · GPL-2.0) | Recomp a una pantalla: de 16:9 a 32:9 y hasta 144 fps | v0.1.5, 10 MB. Creado el 7-12-2026 | Volcado USA rev 1 | Entra ya (manifiesto). Muy nuevo |
| Super Mario 3D Land | Okxmir/super-mario-3d-land-recompiled (176 · MIT) | Recomp: 60 fps arriba, escalado 4×, packs 1080p/4K de Henriko Magnifico | v1.1.11: Windows en `.rar` (1 MB). El zip grande es el pack de texturas con ReShade | ROM europea | No entra: `.rar` |
| Kid Icarus: Uprising | Angle-Brackets/UprisingRecompiled (150 · sin especificar) | Recomp AOT con Vulkan. Menús y HUD a una pantalla (F2 enseña la de abajo), ultrawide, hasta 16× y 240 fps, en línea | v0.3.9, 12 MB | Volcado descifrado USA o EUR | Entra ya (manifiesto completo) |
| Mario Kart 7 | nvd123-YT/MK7Recomp (119 · GPL-3.0) | Recomp AOT sobre un runtime HLE (Zakuro). Dos pantallas, mods en zip | v1.2.2, 78 MB (193 MB, con ffmpeg) | Volcado EUR o USA | Entra ya (manifiesto). No es a una pantalla |
| A Link Between Worlds | spacestate1/albw-native (347 · MIT) | Port de la decompilación con SDL3 y OpenGL. Las dos pantallas | v0.4.1 «experimental», 20 MB | Volcado descifrado europeo (SHA-1 fijo) | Entra ya (manifiesto) |
| A Link Between Worlds | PaceTea/world-across (55 · MIT) | Recomp estática con renderer Vulkan: MSAA, FSR 3, DLSS y generación de fotogramas. Trae gcc y Python | v0.1.5, 31 MB | Volcado descifrado | Entra ya (sin manifiesto) |
| A Link Between Worlds | Azrapha3l/lorule (4 · MIT) | Fork de albw-native para Windows: modo a una pantalla e importar packs de texturas | v0.3.0, 14 MB | Volcado descifrado USA | Entra ya (manifiesto). Casi sin uso |
| Fire Emblem Fates | tyle-beep/Haiku (107 · sin especificar) | Recomp con renderer Vulkan propio. La pantalla de abajo, en el mismo monitor; ultrawide, más fps, mods y randomizer | v1.4.4 (`Haiku.zip`), 46 MB | Volcado USA, EUR o JPN | Entra ya (sin manifiesto) |
| Monster Hunter 4 Ultimate | khorne-hub/4u-native (180 · GPL-3.0) | Recomp pensada para Android, con versión de Windows (Vulkan) | v1.0.2.7, 9 MB | Su copia | Entra ya (sin manifiesto) |
| Pokémon Sol, Luna, Ultrasol y Ultraluna | 1iokjamfdjoiasd/AlolaHawaiCpp (1 · GPL-2.0) | Mixto: código recompilado con el renderer Vulkan y los servicios HLE de Azahar | v0.5.0-alpha, 60 MB | Volcados descifrados | Demasiado pronto: una estrella y en alfa |

**Mi elección en 3DS:** msr2ds y Uprising. TriAevum (las dos entradas) entra también, porque lo decidiste tú (2026-12-10).

A Link Between Worlds tiene tres caminos y conviene inspeccionar los tres antes de elegir:

- albw-native es el que más se usa;
- world-across es el de más gráficos;
- lorule es el único a una pantalla y con la versión USA.

### DS

| Juego | Proyecto (★ · licencia) | Qué es | Release | Pone el jugador | Encaje |
|---|---|---|---|---|---|
| Pokémon Negro y Blanco | Project-Holon/eidos (165 · MIT) | Port nativo de la decompilación aletheia. A una pantalla con la interfaz adaptada (mapa, combates, menús, C-Gear), o las dos | v0.2.9 (`eidos-standalone`), 15 MB | ROM de Negro o de Blanco | Entra ya (manifiesto: dos ROM; partidas en `{appdata}/eidos/profiles`) |
| Pokémon Platino | cybervisi0n/pokeplatinum (170 · sin licencia) | Decompilación + libntr. 60 fps, 3D hasta 20×, cursor táctil con el stick derecho | v0.2.6 (`release_win64.zip`), 42 MB | ROM USA (el código es el de la USA) | Entra ya (sin manifiesto). Avisa de cuelgues. Su `firmware.bin` no es un firmware de verdad |
| Pokémon Platino | Royal2-4/Lake-Trio (32 · GPL-3.0) | Fork de xgcModding/platinum: «One Screen S» (la imagen más grande posible a 4:3), hasta 11× | V2.5.1-B | — | No entra: zip dentro de zip |
| Pokémon Platino | xgcModding/platinum (26 · sin licencia) | Port de la decompilación con mods en Lua y fps sin límite | 0.3, 41 MB | ROM USA o EUR | Entra ya. Muy poco uso |
| Pokémon SoulSilver | ClickingMaster/ssrecomp (148 · GPL-3.0) | A una pantalla; melonDS pone el hardware. Compila de 20 a 40 minutos con MSYS2 | v0.4.2 (`setup.exe`) | ROM de SoulSilver | El launcher ya lo descarga. Está en la lista de antivirus |
| Pokémon HeartGold y SoulSilver | ClickingMaster/pokeheartgold-single-screen (106 · MIT) | La decompilación a una pantalla en la que se basa ssrecomp. Su autor dice que es mejor | v0.1.4: solo un `setup.exe` | — | Mirar qué es su `setup.exe` |
| Mundo Misterioso: Exploradores del Cielo | DarthMDev/pmd-sky-recomp «SkyRecompiled» (29 · GPL-3.0) | Recomp (ndsrecomp). Panorámico de 16:10 a 21:9 y una sola ventana con la otra pantalla pequeña | v0.2.3, 4 MB. Arranca con un `.bat` | ROM | Entra ya (sin manifiesto) |
| Mundo Misterioso: Exploradores del Cielo | AiODillen/SkyPC (3 · GPL-3.0) | Recomp + melonDS. Panorámico y HUD propio | v0.6.9-3-alpha, preliminar, 90 MB | ROM europea (C2SP) | Entra con `prerelease` (manifiesto). Casi sin uso |
| Chrono Trigger | power-pudu/egg-of-time (161 · sin especificar) | Recomp «hecha para una pantalla»: panorámico, alta resolución, más fps, mods y editor de partidas. La otra pantalla, en otro monitor si se quiere | v1.7.6, 127 MB (con LLVM). 31 releases | ROM USA, EUR o JPN (SHA-1 en el README) | Entra ya (manifiesto) |
| FF Crystal Chronicles: Echoes of Time | JonathanDC64/FFCCEOT-Recomp (41 · GPL-3.0) | Recomp. Una pantalla por defecto, con la otra en miniatura y táctil. Hasta 16× y en línea | v0.3.1-alpha, preliminar, 88 MB | ROM USA o EUR | Entra con `prerelease` |
| Metroid Prime Hunters | mstan/MetroidPrimeHuntersRecomp (294 · MIT) | Recomp con disposiciones de pantalla, controles «Prime» y HD | v0.8.3, 109 MB | ROM USA rev 0 | Solo si lo decides tú: sus notas de la v0.8.3 dicen que trae «precompiled native-code libraries», como TriAevum. Aviso de Defender |
| Metroid Prime Hunters | BountyHunterKanden/SecondHunt (70 · sin especificar) | Reconstrucción (fork de MphRead): panorámico de verdad a 60 fps, doble stick, en línea hasta 8 y contenido nuevo | v0.6.2-beta, 81 MB | ROM USA 1.0 o 1.1 | Entra ya |
| Castlevania: Dawn of Sorrow | Neguchads/cdos-nintendods-recomp (51 · sin licencia) | Recomp AOT con D3D12 y Vulkan: shaders HD-2D, escaladores y varias disposiciones de pantalla | v1.4.1, 73 MB | ROM USA (ACVE, con su SHA-1) | Entra ya (manifiesto completo) |
| Kingdom Hearts 358/2 Days | Yokimitsuro/khdays-port (261 · MIT) | Port de la decompilación: modo a una pantalla, panorámico, texturas HD | v0.1.5: solo `Setup.exe` | ROM | Necesita el instalador |
| New Super Mario Bros. DS | xcoffeetommyx/NSMB-DS-VanillaPlus-Releases (34 · sin licencia) | Constructor de un hack «Vanilla+» (xdelta), sin código | native-v1.7, 242 MB | ROM USA | No: es un hack sin código fuente |

**Mi elección en DS:** eidos y Egg of Time.

Después vendrían Platino (cybervisi0n), Dawn of Sorrow, Echoes of Time, Exploradores del Cielo (SkyRecompiled) y SecondHunt.

### Con emulador dentro

Cumplen lo de la pantalla única, pero el juego corre en un emulador. Entran si quieres.

| Juego | Proyecto (★ · licencia) | Qué hace | Release |
|---|---|---|---|
| Majora's Mask 3D | tgacquin/mm3d-dekui (340 · GPL-2.0) | Azahar modificado: una pantalla (la de abajo ya no hace falta), 60 fps por interpolación, panorámico y FOV, opciones de Project Restoration | v1.1.0, 82 MB |
| Majora's Mask 3D | OTPR26/ReMasked (72 · GPL-2.0) | Sobre DekUI: modelos de Link adulto (de tu Ocarina 3D) y de TP (de tu disco de GameCube), pack 4K, HUD estilo Wii U | v0.4.7, 98 MB |
| Ocarina of Time 3D | tgacquin/oot3d-sariaui (61 · GPL-2.0) | Azahar modificado: una pantalla, hasta 120 fps, randomizer. Pide la USA Rev1 | v1.0.0, 74 MB |
| Pokémon DS, GBA y 3DS | mamesj/fulldex (1.661 · GPL-3.0) | Núcleo de melonDS con su propio menú de juegos: panorámico a 60 fps y romhacks. El 3DS va con 3dsrecomp | v1.9.1, 98 MB |
| Oracle of Ages y Seasons | thibautbus/top (181 · MIT) | SameBoy o mGBA con vista panorámica de verdad, atajos, RetroAchievements y mods en Lua | v1.5.0, 4 MB |

## 2. Zelda

**Ya en el catálogo:**

- Tears of the Kingdom (totk-pc-recomp);
- Majora's Mask (Zelda64Recomp y 2 Ship 2 Harkinian);
- Ocarina of Time (Ship of Harkinian, y la de Switch 2 con Longshot).

**Solo en Android:** Twilight Princess (Dusklight), Wind Waker HD y A Link to the Past (moonpearl, que no tiene versión de Windows).

| Juego | Proyecto (★ · licencia) | Qué es | Release | Pone el jugador | Encaje |
|---|---|---|---|---|---|
| Twilight Princess | TwilitRealm/dusklight (6.656 · CC0) | Port de la decompilación con arreglos y mejoras; D3D12, Vulkan o Metal; mods | v2.0.3, 53 MB (126 MB) | Su disco de GameCube (GZ2E01, P01 o J01) o de Wii | Entra ya. En Android ya está, y la partida de GameCube es el mismo fichero |
| Wind Waker HD | ZeldaWWHDRecomp/ZeldaWWHDRecomp (1.933 · MPL-2.0) | Recomp de Wii U a Vulkan (Metal en Mac); randomizer; opción «Classic Wind Waker» | v0.6.2, 86 MB (270 MB) | Su volcado de Wii U; con imagen de disco, también su disc key y la common key | Entra ya. En Android ya está |
| Wind Waker | chrissotraidis/bluewake (718 · GPL-3.0) | Recomp estática del de GameCube: hasta 4×, texturas HD, Better Wind Waker, «Smooth Motion» | v0.13.0, 222 MB (479 MB) | Imagen de disco USA | Entra ya |
| Link's Awakening (Switch) | peiikai/LASRecomp (2.705 · sin especificar) | Recomp a Vulkan con randomizer | v0.6.2, 96 MB (291 MB) | Carpeta con `exefs` y `romfs` de la 1.0.0, 1.0.1 o 1.1.0 | Entra ya |
| Breath of the Wild | Revivedx/SavageWindRecomp (5.827 · sin especificar) | Recomp de la 1.9.0. Beta: se acaba entera. Manifiesto completo y su propio programa de ajustes | v0.7.1-beta.1 y una «nightly» diaria, todas preliminares. 123 MB; compilar pide unos 35 GB | Carpeta con `exefs` y `romfs` de la 1.9.0 (y los DLC si los tiene) | Entra con `prerelease` y un `asset` que salte la nocturna |
| Skyward Sword HD | Ramasanjaya22/SkywardRecomp (79 · sin especificar) | Recomp derivada de LAS Recomp, con Vulkan y el pack 4K de Henriko Magnifico | v0.9.0, 161 MB (380 MB) | Su `.nsp` o `.xci` de la 1.0.0 y sus `prod.keys` | Entra ya (manifiesto). Aviso de antivirus abierto |
| Echoes of Wisdom | peiikai/ReTri (157 · sin especificar) | Recomp del autor de LAS Recomp, con Vulkan | v0.2.1, 77 MB (241 MB) | Carpeta con `exefs` y `romfs` | Entra ya (manifiesto) |
| Hyrule Warriors: Age of Calamity | eliasm4r/AgeOfCalamityRecomp (187 · GPL-3.0) | Recomp de la 1.3.0 a Vulkan | v0.5.12-alpha, 69 MB | Juego base y actualización, de su Switch | Entra ya (manifiesto) |
| Tears of the Kingdom | kuraeow/ultratears (1.002 · GPL-3.0) | Otra recomp de la 1.4.3. Prepara los shaders al compilar | v0.4.0, 153 MB (443 MB) | Carpeta con `exefs` y `romfs` de la 1.4.3 | Ya hay otra: compararlas |
| Ocarina of Time (Switch 2) | Sacrappy/HeyListen (341 · GPL-3.0) | Fork de Hookshot centrado en el rendimiento, con DLSS | v0.4.4, 466 MB (1,5 GB) | Su copia (versión 131072) | Ya está Longshot |
| Ocarina of Time (Switch 2) | sostenesfreitas/ocarina-recomp (1.262 · GPL-3.0) | Recomp con instalador en portugués. Desde noviembre de 2026, el propio proyecto recomienda Hookshot (NotRexed/Hookshot) y le pasa sus arreglos | v0.3.0, 111 MB | Su copia | Ya está Longshot |
| Ocarina of Time (Switch 2) | tangerineturtle1/NX2navi → Triforce (4.339 · MIT) | Se ha unido a Triforce, que se baja de su web. Su forja (git.triforceproject.com) no tiene releases | v0.12.0 solo abre el instalador de Triforce | — | No entra. Dos avisos de antivirus abiertos |
| A Link to the Past | snesrev/zelda3 (5.054 · sin especificar) | Reimplementación en C: panorámico, MSU-1, cambio rápido de objetos | v0.3, de 2023, 2 MB | ROM USA | Entra ya. Parado desde 2023 |
| The Minish Cap | 999sian/tmc (578 · sin especificar) | Port de la decompilación | v0.9.6: Windows solo en `.tar.gz` | ROM USA, EUR o JP | No entra: `.tar.gz` |
| Oracle of Ages y Seasons | kirby-letsgo/oracles-decomp (145 · GPL-3.0) | Port nativo: panorámico y estados. Sincroniza partidas con un servicio del autor | v1.0.15, 11 MB (un `.exe`) | ROM USA o EUR | Entra ya. Su autor dice que no prueba la de Windows |
| Zelda II | troyedwardsjr/z2rs (224 · MIT) | Reconstrucción en Rust: panorámico con escenario de verdad en los lados, randomizer | v0.6.0, 14 MB | ROM | Entra ya |
| The Legend of Zelda | mstan/LegendOfZeldaNESRecomp (74 · sin especificar) | Recomp de NES, como «vista previa». Mods (Seamless Overworld) | v1.12.5, 9 MB | ROM USA | Entra ya. Vista previa |

A Link Between Worlds, Ocarina 3D y Majora's Mask 3D están en la sección de 3DS.

**Mi elección en Zelda:** Dusklight, Wind Waker HD, LAS Recomp y SavageWind. Luego, SkywardRecomp, ReTri y z2rs.

## 3. Pokémon

**Ya en el catálogo:** Pokopia (Recompia) y Leyendas Z-A (pokez-arecomp).

| Juego | Proyecto (★ · licencia) | Qué es | Release | Pone el jugador | Encaje |
|---|---|---|---|---|---|
| Let's Go, Eevee y Pikachu | raulzrrs/letsgo-recomp (344 · sin especificar) | Recomp sobre LAS Recomp: hasta 4K, SMAA, TAA o FSR 3.1, SSAO, iluminación indirecta, filtrado 16× | v0.7.8, 88 MB (271 MB). La primera vez compila 20 minutos o más | Carpeta con `exefs` y `romfs` de la 1.0.0 (Eevee, también la 1.0.2) | Entra ya. Aún no se ha jugado entero |
| Leyendas: Arceus | fabioschmidt01/PokeL-ARecomp (144 · sin especificar) | Recomp: 30 o 60 fps y generación de fotogramas | v0.27.3, 246 MB (561 MB) | `.nsp` o `.xci`, la actualización 1.1.1 y sus `prod.keys` | Entra ya (manifiesto) |
| Leyendas: Arceus | CarlosExabyte/Arceuszada (152 · sin especificar) | «Proyecto amateur», con `.bat` en portugués | v1.1.1, 92 MB | Carpeta con `exefs` y `romfs` | Peor que PokeL-ARecomp |
| Rojo a Esmeralda (generaciones 1 a 3) | bryanthaboi/gen1recomp (4.251 · sin especificar) | Recreación en Lua y LÖVE2D de 11 juegos. Su Discord tiene los mods (el voxel 3D salió en Polygon y Kotaku) | v0.4.10, 38 MB | Las ROM que tenga, todas opcionales | Entra ya (manifiesto con `games`). Su licencia (`LICENSE.MD`, rama dev) pide que cualquier launcher que lo arranque o lo elija enseñe su crédito, a la vista. La web gen1recomp.com no es suya: se hace pasar por ellos |
| Oro, Plata, Cristal y romhacks | UNDERdecoded/Gen2Recomped (488 · sin especificar) | Fork de gen1recomp con Polished Crystal, Prism y Renegade Platinum, traducción a 25 idiomas y su propia nube | v0.8.66, 72 MB | ROM | Dudoso: su licencia es «source-available» y prohíbe redistribuirlo. El launcher lo bajaría de su release, sin redistribuirlo |
| XD: Tempestad Oscura | imyourhuckleberryponcho/Pokemon-XD-PC-Port (142 · MIT) | Port nativo. Se juega «con fallos conocidos» | v0.9.1, 62 MB (192 MB) | Disco USA (GXXE01) | Entra ya (manifiesto). También en Android |
| Colosseum y XD | chasem-dev/orre-launcher (236 · MIT) | Lanzador que se baja sus herramientas | v0.7.0 (`win-portable.exe`) | Disco USA | No encaja. Además, la primera preparación baja por defecto unos 2 GB de texturas HD (7.498 texturas del juego reescaladas) |
| Esmeralda | mstan/EmeraldRecomp (68 · sin especificar) | Recomp de GBA (gbarecomp) | v0.1.9, 102 MB | ROM USA | Entra ya |
| Esmeralda HD-2D | marcoscodas/bravely-emerald (146 · sin especificar) | Esmeralda reimaginada al estilo HD-2D de Square Enix. Su constructor baja el código y compila | v1.0.3, 54 MB | ROM | Entra ya (manifiesto) |
| Diamante Brillante | Veemyu/strahlender-xnu (172 · MIT) | Recomp | installer-v0.1.6 (`.exe`) | Juego y keys | Necesita el instalador. Tiene fallos abiertos al preparar en Windows |

Negro y Blanco, Platino, HeartGold y SoulSilver, Mundo Misterioso y Sol y Luna están en la sección de DS y 3DS.

**Mi elección en Pokémon:** eidos (DS), Let's Go y, si te vale una recreación, gen1recomp. Luego, PokeL-ARecomp y XD.

## 4. Mejoras gráficas pulidas

**Lo más vistoso de las secciones anteriores:**

- **TriAevum**: luces, sombras y MXAO nuevas en Ocarina 3D;
- **Let's Go**: FSR 3.1, SSAO e iluminación indirecta;
- **World Across**: FSR 3, DLSS y generación de fotogramas en ALBW;
- **Uprising**: hasta 16× y 240 fps;
- **Dusklight**, **Wind Waker HD**, **SavageWind** y **LAS Recomp**;
- **SkywardRecomp**: con el pack 4K;
- **Castlevania**: shaders HD-2D.

Otros:

| Juego | Proyecto (★ · licencia) | Qué tiene | Release | Encaje |
|---|---|---|---|---|
| Super Mario 3D World + Bowser's Fury | vfjoo888/Super3D (250 · MIT) | Recomp de NVN a Vulkan: hasta 240 fps, de 16:9 a 32:9 | v0.7.0, 141 MB (498 MB) | Entra ya (manifiesto completo) |
| Sonic the Hedgehog (2006) | sonicnext-dev/MarathonRecomp (1.048 · GPL-3.0) | Recomp de Xbox 360, hecha sobre el trabajo de Unleashed Recompiled. Pide AVX y D3D12 o Vulkan | v1.0.1, 38 MB | Entra ya. Pide los ficheros de tu Xbox 360 |
| Animal Crossing (GameCube) | flyngmt/Nookery (1.630 · sin especificar) | Port con pack de texturas HD opcional | v1.0.0, 31 MB | Entra ya. Disco USA |
| Star Fox 64 | HarbourMasters/Starship (2.166 · CC0) | Port: más fps, panorámico, mods | v2.0.0 (de 2025), 4 MB. GitHub no da su SHA-256 | Entra ya. En Android ya está (un fork) |
| Mario Kart 64 | HarbourMasters/SpaghettiKart (2.524 · sin licencia) | Port: fps sin límite, panorámico, mods | 1.0.0, 7 MB | Entra ya. En Android ya está (un fork) |
| Super Mario 64 | HarbourMasters/Ghostship (973 · MIT) | Port | 3.0.0, 19 MB | Entra ya. En Android ya está. En PC ya está sm64coopdx |
| Paper Mario | HarbourMasters/PaperBoat (595 · CC0) | Port de Paper Mario DX | 1.0.3, 26 MB | Entra ya |
| Castlevania: Symphony of the Night | BlackLabelHQ/SymphonyRecomp (1.226 · sin licencia) | Recomp con RecompOne | v1.3.0p, 70 MB | Entra ya. Pide el bin/cue USA con nombres exactos |
| Super Mario Galaxy | keepvaibin/nebula (707 · GPL-3.0) | Port de la decompilación (Nebula 2). Pide AVX2 y D3D12 | v2.0.0-beta.1 (`Setup.exe`, 181 MB) | Necesita el instalador |
| Super Mario Sunshine | chasem-dev/sms-launcher (670 · MIT) | Lanzador que se baja el port | v1.2.0 (`win-portable.exe`) | No encaja |
| Super Mario Strikers | new-coke/strikers (445 · sin licencia) | Port: más fps, panorámico, en línea con rollback | v2.0.0, 29 MB | Entra ya |
| Perfect Dark | perfect-dark-pc-port/perfect_dark (2.131 · MIT) | Port | Solo «ci-dev-build», de 2024 | Con reparo. En Android ya está |
| Sonic 3 A.I.R. | Eukaryot/sonic3air (703 · GPL-3.0) | Remaster del motor | v26.03.28.0, 16 MB | Entra ya. ROM de Sonic 3 & Knuckles |
| Super Mario Bros. Remastered | JHDev2006/Super-Mario-Bros.-Remastered-Public (3.373 · GPL-3.0) | Remake en Godot con editor de niveles | 1.1, 73 MB | Entra ya |
| Donkey Kong 64, Goemon, Dinosaur Planet, Harvest Moon 64, Bomberman 64, Mario Kart 64 y Star Fox 64 (sonicdcer) | N64: Recompiled | Lo de siempre: panorámico y más fps | Releases de 2025 y 2026 | Entran ya |

**Mi elección en gráficos:** las de la primera tanda, más Super3D y MarathonRecomp.

## También en Android

Estos publican además un APK en su última release (o en una de las seis últimas). Serían candidatos para `catalog/android.json`, con su propia inspección (`inspect-repo.mjs --android`).

Si un juego entra en los dos catálogos, se puede compartir la partida (`crossSave`). Para eso el móvil tiene que guardarla en el almacenamiento compartido, y eso se ve al inspeccionarlo.

- **De la primera tanda:**
  - Dusklight y Wind Waker HD: ya están en Android;
  - eidos y msr2ds;
  - Egg of Time (su APK es beta);
  - LAS Recomp: solo en las nocturnas.
- **Del resto:**
  - 3DNewLand, gen1recomp, Gen2Recomped, Pokémon XD y EmeraldRecomp;
  - Nookery, z2rs, oracles-decomp, The Oracles Project, SecondHunt y MH4U;
  - Sonic 3 A.I.R., nebula, Ocarina-ReTuned, ReMasked y fulldex;
  - ReTri: solo en las nocturnas;
  - albw-native: un APK viejo de 32 bits (v0.2.32);
  - The Minish Cap: en Android sí publica APK, aunque en Windows solo `.tar.gz`.

## Fuera del catálogo público

Proyectos que recomplauncher.com no tiene, buscados en GitHub y en la web. Los datos de GitHub (estrellas, releases, ficheros) se han comprobado el 10 de diciembre; no se ha descargado nada. Codeberg rechazó las búsquedas por exceso de carga, y en Reddit no salió nada útil.

**Lo que más merece la pena:**

1. **Phantom Hourglass y Spirit Tracks (DS): dguillot-gh/phantom-tracks** (★157 · GPL-3.0). Es lo mejor que ha salido para DS a una pantalla y para Zelda.
   - Un repositorio con dos juegos y dos series de releases: `ph-v0.5.0` y `st-v0.6.0` (8 de diciembre). Cada juego publica su `.exe` suelto (140 y 143 MB) y su APK. Hay además una `suite-v0.1.0-pre1`, preliminar, que junta los dos.
   - El código ARM9 se recompila a C en tu PC desde tu volcado, en un minuto más o menos; melonDS hace el resto de la consola.
   - Pantallas: una cada vez (Tab o F2 cambia, y la táctil sale mientras usas el puntero) o las dos lado a lado. En Android, una con un minimapa de la otra.
   - Gráficos: hasta 8× de resolución, 16:9 y 21:9, y texto HD con fuente vectorial. Phantom Hourglass trae 67 logros sin conexión.
   - Su issue #9, abierto, pide justo que lo añada RecompLauncher.
   - **Encaje: entra ya.** El launcher instala un `.exe` suelto tal cual. Irían dos entradas, cada una con su `asset` (`^PhantomHourglass\.exe$` y `^SpiritTracks\.exe$`) y su `releaseTag` (`^ph-v` y `^st-v`). Con `releaseTag`, el launcher mira las 50 últimas releases, así que las tres series casi diarias no dejan fuera la última de cada juego. Hasta que se publique la versión que lee `releaseTag`, irían en `fromLauncher`, como TriAevum.
2. **Ocarina of Time, remake de Switch 2: pixl27/ProjectReLink** (★603 · GPL-3.0).
   - v0.7.9.5 (7 de diciembre): un zip de 479 MB que, según su README, trae un `recomplauncher.json`.
   - Pide el remake con su actualización (`.nup` o carpetas `romfs`/`exefs`), AVX2 y una GPU con Vulkan 1.3 y mesh shaders (RTX 20 o más nueva).
   - Gráficos: FSR 4, FSR 3.1, DLSS/DLAA (lo recompila con el SDK de DLSS que baja de NVIDIA), HDR10 y ultrapanorámico.
   - Antivirus: en el #50 (abierto), VirusTotal marca `Relink.exe` y el setup como `Trojan:Win32/Wacatac.B!ml`; el autor dice que es la heurística `!ml` de Defender. En el #225 (abierto), un usuario cuenta una infección tras bajar DLSS; otros responden que no viene del proyecto.
   - **Encaje:** es el port del remake con más mejoras gráficas, pero ese juego ya está en el catálogo con Longshot, e iría con aviso de antivirus.
3. **Monster Hunter XX y Generations (3DS): khorne-hub/xx-native** (★34 · GPL-3.0).
   - v1.0.2.7 (10 de diciembre): `MHXX-PC-1.0.2.7.zip` (10 MB) y un APK, cada uno con su `.sha256`.
   - El repositorio tiene tres días, pero es el cuarto port del mismo autor: 4u-native, 3u-native y gu-native ya están en recomplauncher.com.
   - Modo a una pantalla: los menús de la táctil salen sobre la principal cuando el juego abre uno.
   - Hasta 240 fps sin cambiar la velocidad del juego, de 4:3 a 21:9 sin estirar el 2D, FSR 1, generación de fotogramas y packs de texturas.
   - Pide MH XX japonés con la actualización 1.4 y la traducción de la comunidad ya aplicada, o MH Generations USA.
   - **Encaje: entra ya.** Cuadra con una pantalla y con gráficos.
4. **Mario Kart DS: AlonsoTlol/DS-Kart-Recompiled** (★90 · MIT en su `LICENSE`).
   - v1.1.2: el zip de su lanzador (50 MB). La primera vez baja Python y un compilador y compila el juego desde tu cartucho europeo (AMCP).
   - No es del todo de una pantalla: las dos lado a lado, o la de arriba grande con la táctil pequeña.
   - 3D a 2×, 3× o 4×, hasta 240 fps interpolados, y en línea para 8 jugadores (beta) en un servidor del proyecto.
5. **Majora's Mask 3D: Volpe34/MM3D-PC** (★67 · GPL-3.0). v0.1.9 (24 de octubre), zip de 34 MB. A una pantalla y con mando. El autor no sabe si seguirá con él. Parte del runtime de TriAevum: con Moonfall Curse en el catálogo, sobra.
6. **Fable II: Fable2Recomp/Fable-Return-to-Albion** (★710 · sin licencia declarada). Solo una `nightly` preliminar (zip de 360 MB, y un APK de 585 MB). HDR, materiales PBR, luz dinámica, niebla volumétrica, más de 120 fps y 21:9 o 32:9. Su README es muy promocional: hay que ver cuánto funciona de verdad.

**Zelda, con reparos:**

| Juego | Proyecto (★ · licencia) | Qué tiene | Release | Encaje |
|---|---|---|---|---|
| Ocarina of Time (N64) | JonB-Dev/oot-recompiled (13 · GPL-3.0) | Recomp con RT64: luz con trazado de rayos, 21:9 y hasta 240 Hz | Ninguna en GitHub: se baja de ootrecompiled.com | No encaja: no publica releases |
| Tri Force Heroes (3DS) | Tillundmausi/Triforce-Recompiled (4 · GPL-2.0) | A una pantalla; en solitario, Tab maneja a los Doppel. Hasta 10× | v0.2.0, 10 MB | Entra ya, pero es muy nuevo y se presenta como hecho con IA |
| Tears of the Kingdom, Switch 2 Edition | conongnang/totk-sw2-recomp (21 · GPL-3.0) | Hasta 240 fps, ultrapanorámico y HDR10 | v0.3.0 (hoy): solo un `Setup…exe` de 218 MB | Habría que mirar qué clase de `.exe` es. Ya está TotK Recomp |
| A Link to the Past | YeOldPress/alttp-dx (30 · sin declarar) | Panorámico, 7 filtros CRT por GPU y 49 logros | v1.8.1, 4 MB | Entra ya. Hay otros ports de ALttP |
| Ocarina of Time, remake de Switch 2 | TechHookDev/Ocarune (3 · GPL-3.0) | FSR y generación de fotogramas | v1.0.0 (`Ocarune-Setup.zip`), parado desde noviembre | No: ya está Longshot |
| Wind Waker (GameCube) | AH64-dll/DeepSea (10 · GPL-3.0) y MaskeZenY/WindowWaker (37 · MIT, fork para Windows de centollOS/SwitchWaker) | 60 fps interpolados y 16:9; WindowWaker, también 4K | Parados desde septiembre y octubre | Ya está bluewake |
| Twilight Princess HD (Wii U) | buasfe/twilight-princess-hd-recomp-windows (37 · MPL-2.0) | Vulkan, 21:9 y 60 fps | Vista previa preliminar de noviembre, 19 MB | Muy verde. Ya está Dusklight |
| Tears of the Kingdom 1.0.0 | daniel-madrid-07/weeping-of-the-empire (356 · MIT) | 240 fps, DLSS y XeSS. Su descripción dice que lo escribieron sobre todo agentes de IA | v0.1.10.1: solo un `Setup.exe` | No. En el #113 (abierto), más de diez antivirus lo marcan en VirusTotal; se denunció a GitHub y el autor no contesta en 17 comentarios |

**DS y 3DS, con reparos:**

| Juego | Proyecto (★) | Qué tiene | Encaje |
|---|---|---|---|
| Sonic Rush | Fantasy003/rush05-recomp (2) | Una pantalla que sigue a la activa, texturas HD, 16:9 y 21:9 | A medias. Según su README, lo hizo ChatGPT guiado por el dueño |
| Golden Sun: Oscuro Amanecer | BoneyKK/Bright-Dawn (21) | Quiere ser de una pantalla; hoy pone las dos | Solo preliminares; se juega el principio |
| Super Mario 64 DS | mstan/supermario64dsrecomp (26) | HD a 4× | No es de una pantalla. Su release es un `nds-recomp.exe` ya compilado que solo pide el cartucho, y su README dice que la carátula del lanzador es de Nintendo. Sin comprobar si lleva dentro código del juego: habría que mirarlo antes de pensar en él |
| Juegos de 3DS en general | zeranemesis/ctrnative (54) | Un motor para muchos juegos: una pantalla, de 1× a 4× y mods de GameBanana | Más cerca de un emulador. No encaja en un catálogo que va juego a juego |
| Professor Layton y el legado de los ashalanti | Mujaca/Professor-Layton-Azran-Recompilation (2) | Dos pantallas en una ventana | Se juega hasta el primer puzle |
| Animal Crossing: New Leaf | Lucas4411/ACNL-Recomp (1) | Una pantalla, como opción | Es un lanzador para Zakuro y 3dsrecomp, hecho con un agente de IA |
| Pokémon X/Y y Zafiro Alfa | Recoi1/RE-DEX (1), Louka2b/BlueOrb (4) y jhounson77/PokemonX-RecompAndroid (12, solo Android) | Escala, panorámico y mods | Muy nuevos y con poca comunidad |

**Pokémon, otros:** pmd-green (Mundo Misterioso: Equipo de Rescate Rojo, de GBA; v0.1.0, sin mejoras gráficas) y 35mmIsle (Pokémon Snap sobre libultraship; ya está Snap64Recomp).

**Gráficos, otros:** Hot Shots Golf: World Invitational (PS3; 4K, 240 fps y texturas HD; ★7) y Project Ouroboros (Xenoblade Chronicles 3 de Switch 2, con DLSS y FSR 3; vista previa de dos días).

**Sin build pública,** para seguirles la pista: Vagrant Story con trazado de rayos (noprompt/rood-boi), Sonic the Fighters con path tracing, varios de Pokémon (Frigate, para Negro 2 y Blanco 2; opendpr...) y algunos de Zelda que no se han mirado a fondo.

**Mi elección de aquí:** Phantom Tracks primero (las dos entradas) y luego xx-native. ReLink, con su aviso de antivirus, solo si quieres otro port del remake de Ocarina además de Longshot.

## Siguiente paso

Cada juego elegido necesita su inspección a fondo (informe en `catalog/inspecciones/<id>.md`, entrada completa y prueba con una copia aislada). Se puede hacer uno por sesión, en paralelo, porque tocan ficheros distintos, salvo `catalog.json`, que conviene juntar al final.

La primera tanda ya está (ver arriba). Lo siguiente con más sentido es Phantom Tracks (Phantom Hourglass y Spirit Tracks, a una pantalla): el launcher ya puede instalarlo, con `releaseTag` `^ph-v` y `^st-v`. Hasta que se publique la versión que lee `releaseTag`, sus entradas irían en `fromLauncher`.
