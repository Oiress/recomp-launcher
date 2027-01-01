# Avisos de antivirus

Recomps que algún antivirus ha marcado, con las pruebas de cada una. El launcher avisa de ellas, pero no las
quita: instalarlas o no lo decide quien juega. La regla está en `CLAUDE.md` («Límites que no se cruzan»,
«Antivirus»).

## Qué hace el launcher

- Cada aviso va en la lista `antivirus` de `catalog/catalog.json`: el repositorio, el nombre, el motivo en una o
  dos frases, el enlace a la prueba y la fecha.
  - La lista viaja con el catálogo. Un aviso nuevo llega a los launchers al abrir, sin esperar a otra versión.
  - Las versiones hasta la 0.4.0 no la leen.
- Vale para las recomps del catálogo curado, para las de Descubrir y para las que añades tú.
- Dónde se ve:
  - en la biblioteca, una marca en la carátula y el aviso en la portada del juego;
  - en su ficha, encima de las pestañas, y en la de big picture, arriba de cada pestaña;
  - en Descubrir, la marca en la carátula y «Antivirus» debajo;
  - al añadir un repositorio, en la vista previa;
  - antes de instalar: el launcher pregunta, y el botón dice «Instalar igualmente». Al actualizar no pregunta,
    porque el aviso ya está a la vista;
  - si el aviso le llega a un juego que ya tienes instalado, te lo cuenta una vez al abrir, y otra si el aviso
    cambia de fecha. Si lo instalaste aceptando el aviso, no te lo vuelve a contar.
- «Ver el aviso» abre la prueba en el navegador.

## Cómo se decide

- Las pruebas salen de dos sitios:
  - los issues y pull requests de cada repositorio;
  - el apartado «Antivirus» del informe de `scripts/inspect-repo.mjs`, que trae el enlace de VirusTotal del
    fichero y los issues que hablan de virus o antivirus.
- Cuenta cualquier antivirus que marque un fichero de la release, aunque el proyecto diga que es un falso
  positivo. Si lo dice, el aviso también lo cuenta.
- VirusTotal se mira por el SHA-256 que publica GitHub: se abre la página del fichero, sin subirlo ni
  descargarlo. Los avisos del 2026-12-09 no lo miraron directamente; los de después, sí.
- Para comprobarlo, nunca se descarga, se instala ni se ejecuta el fichero marcado.
- Un aviso solo se quita si lo decide el usuario.

## Avisos del 2026-12-09

### Skate 3 · Skate 3 Recomp (`mchughalex/skate3recomp`), en el catálogo

- VirusTotal marcó `Skate3Recomp-Windows.zip` de la v2.0.2 en 24 de 75 antivirus, como troyano. Lo avisó
  RecompLauncher en el issue #213.
- El autor contestó el 2 de diciembre: en la v2.1.0 quitó lo que, según él, disparaba los antivirus (el
  programa se cambiaba su propio icono en el disco), y Microsoft Defender da limpios sus programas nuevos.
  RecompLauncher cerró el issue el 8 de diciembre.
- Antes hubo otros issues sobre antivirus:
  - Windows Defender marcaba el exe de la v1.0.2 (#18);
  - «Trojan» (#160);
  - Smart App Control bloquea `rexruntime.dll` de la v2.0.0 y la v2.0.2 (#181, abierto).
- La v2.1.0 no se ha comprobado aquí en VirusTotal.

### Donkey Kong Bananza · DKB PC Recomp (`Lucas-blip-png/dkb-pc-recomp`), en el catálogo

- Windows Defender marcó `DKB-Setup.exe` de la v0.5.7 como `Trojan:Win32/Wacatac.H!ml` y lo puso en
  cuarentena. Lo cuenta el PR #651, que lo da por un falso positivo.
- Antes, el issue #355 avisaba de un virus en la 0.4.0: Windows no dejaba descargarla.

### Sonic Unleashed · Unleashed Recompiled (`hedge-dev/UnleashedRecomp`), en el catálogo

- Windows Defender detectaba el zip de la v1.0.2 como `Trojan:Script/Wacatac.B!ml` (#1166).
- En los primeros días ya hubo avisos de troyano (#552 y #761), y SmartScreen no dejaba abrirlo (#1378).
- Versión actual: v1.0.3. GitHub no publica su SHA-256, así que no hay enlace directo a VirusTotal.

### Mario Kart World · MKW Recomp (`adriadam10/mkw-recomp`), en el catálogo

- Surfshark Antivirus puso el instalador en cuarentena a mitad de la instalación, en la v0.1.11 y en la v0.1.13
  (`Drop.Win64.ScoreExpDrop`). En VirusTotal lo marcó 1 de 70. Issue #541.

### Zelda: Tears of the Kingdom · TotK Recomp (`valentderah/totk-pc-recomp`), en el catálogo

- Bitdefender puso en cuarentena el `totk.exe` que el instalador compila, al actualizar de la 0.3.12 a la 0.4.0
  (#1122).
- Smart App Control bloqueaba `hostcheck.exe`, del instalador (#875).

### Pokémon SoulSilver · SoulSilver Recomp (`ClickingMaster/ssrecomp`), solo en Descubrir

- VirusTotal marcó `ssrecomp-setup-windows-x86_64.exe` de la v0.4.2 en 4 de 75 antivirus; Symantec lo da como
  `Trojan.Gen.9`. Lo avisó RecompLauncher en el issue #16, abierto.
- No está en el catálogo curado: el proyecto está terminado (RecompLauncher lo marca «ended»).

## Avisos del 2026-12-10

Revisados al añadir siete juegos al catálogo de PC. Cuatro salen limpios en VirusTotal y sin issues de antivirus:
2 Ship 2 Harkinian, Banjo: Recompiled, Sonic CD y Snap64 Recomp. Banjo tiene una web falsa, banjorecomp.com, que
reparte malware: el launcher solo descarga de su GitHub, y nada enlaza a esa web (ver su informe).

### Zelda: Ocarina of Time · Ship of Harkinian (`HarbourMasters/Shipwright`), en el catálogo

- En 2022, un antivirus (el issue no dice cuál) marcó `OTRGui.exe` como `Gen:Variant.Lazy.257289` (#1861). El
  equipo lo dio por un falso positivo. Esa herramienta ya no viene: ahora el juego saca él mismo sus recursos.
- Su guía de instalación (shipofharkinian.com/setup-guide/windows) avisa de falsos positivos de SmartScreen y
  del antivirus.
- En VirusTotal, `SoH-Dewey-Charlie-Win64.zip` de la 9.3.2 sale limpio.

### Super Mario 64 · sm64coopdx (`coop-deluxe/sm64coopdx`), en el catálogo

- Windows Defender marcaba como virus el parcheador de la 0.2.3 (2024), y Windows 11 no dejaba descomprimirlo
  (#71). Un colaborador cuenta que Defender ya lo marcaba antes sin motivo y que se lo mandó a Microsoft.
- En 2025, VirusBarrier marcó la versión para Mac con ARM; otro antivirus, no (#993).
- En VirusTotal, `sm64coopdx_Windows.zip` de la v1.5.1 sale limpio.

### Sonic the Hedgehog 1 y 2 · RSDKv4 Decompilation (`RSDKModding/RSDKv4-Decompilation`), en el catálogo

- En VirusTotal, 1 de 67 antivirus marca `v4-windows-x64.zip` de la 1.3.3: Bkav Pro, como
  `W32.Malware.C05A20A5` (análisis del 2026-11-16). [Ver el análisis](https://www.virustotal.com/gui/file/e491bb9556b48bdb1fd656801a5bd7ce19dc0b7a31693bff754f619a9a8fa814/detection).
- El repositorio no tiene issues que hablen de virus ni de antivirus.
- El zip no se ha descargado para comprobarlo.

## Avisos del 2026-12-10 (DS, 3DS, Zelda y Pokémon)

Revisados al inspeccionar la primera tanda de `catalog/candidatos.md`. Cada fichero de Windows se buscó en
VirusTotal por el SHA-256 que da GitHub, sin subirlo ni descargarlo.

- Sin aviso, limpios en VirusTotal y sin issues que cuenten una detección: Uprising Recompiled, Let's Go Recomp,
  msr2ds y TriAevum (este no entra en el catálogo sin que lo decida el usuario).
- Let's Go avisa en el README de su zip de que algún antivirus puede poner en cuarentena `lasgen.exe`, y en msr2ds
  un jugador contó que su antivirus le paró la compilación (#45). Ninguno dice qué antivirus ni qué versión: sin un
  hecho comprobable, no llevan aviso. Si alguien cuenta una detección concreta, lo llevan.
- Savage Wind tiene un repositorio que se hace pasar por él (ver su apartado).

### Zelda: Twilight Princess · Dusklight (`TwilitRealm/dusklight`), en el catálogo

- Con Smart App Control de Windows 11 encendido, la v2.0.1 no abría. Windows bloqueaba sus DLL (primero
  `libpng16.dll`, luego `bz2.dll`) con «Bad Image», error 0xc0e90002, y el registro de Code Integrity apuntaba los
  eventos 3118 y 3077 (#2559).
  - Según quien lo cuenta, las DLL de terceros y `dusklight.exe` no van firmadas, y la v1.4.1 sí abría en ese PC.
  - Un miembro del equipo lo cerró: dice que es un choque entre la API de mods y Windows Defender, y que basta con
    reiniciar.
- El mismo 0xc0e90002 salió con `dxcompiler.dll` de la v1.3.0, y ponerlo en las exclusiones de Defender no sirvió
  (#1816). Con la v1.4.1 salió un error 0x0e90002 (#2136). El equipo los atribuyó a Defender.
- En mayo de 2026, a un jugador se le borraba el ejecutable en cada reinicio. El equipo apuntó a su antivirus, sin
  decir cuál (#980).
- No son detecciones: #1898 (un miembro del equipo pide pasar AMSI a los mods nativos), #1786 (trata de un dominio)
  y #1610 (la cuarentena de macOS).
- En VirusTotal, el zip `win32-x86_64` de la v2.0.3 sale limpio (0 de 65), y el de `win32-arm64` también (0 de 67),
  al mirarlos el 2026-12-10. [Ver el análisis](https://www.virustotal.com/gui/file/ac63514eeb13cd4e9bd22be02dabee4952d1331a78f0496326bba2b577b12caf/detection).
- Ningún fichero se ha descargado para comprobarlo.

### Zelda: The Wind Waker HD · Wind Waker HD Recomp (`ZeldaWWHDRecomp/ZeldaWWHDRecomp`), en el catálogo

- Windows Defender marcó `WindWakerHD-v0.2.1-windows-x86_64.zip` como `Trojan:Win32/Tecabans.STV!cl` y lo borró
  (issue #38, 2026-10-06). Un colaborador contesta que es un falso positivo.
- Al descargar el zip de Windows x86 de la v0.3.0, Windows Defender avisó de `Trojan:Script/Wacatac.H!ml`
  (issue #228, 2026-10-16, cerrado como repetido).
- En la v0.2.6, varios motores de VirusTotal la marcaron como troyano (issue #58). Según el proyecto, 7 de las 9
  detecciones eran `Gen:Variant.Lazy` (motor de BitDefender) y 58 de 67 motores la daban limpia.
  - El proyecto atribuye la detección a un script de PowerShell que, hasta la 0.2.6, quitaba la marca de descarga y
    bajaba Python. En la v0.2.7 lo quitó y pasó al Python embebible firmado.
  - Después, tres personas cuentan en #58 que Windows 11 borró el `.exe` de la v0.2.8 y de la v0.2.9.
- Otros issues sobre antivirus:
  - #84: v0.2.8, 8 de 66 en los ficheros de Windows, heurísticas genéricas;
  - #99: v0.2.10, la descarga se bloquea;
  - #139: v0.2.12, 1 de 67; el proyecto dice que es porque no está firmado;
  - #486: v0.5.1, «troyano» sin nombrar antivirus; el proyecto lo cierra por falta de datos.
- Cada release pasa por VirusTotal y adjunta `vt-report.json`, pero ese paso no frena la publicación. La nocturna
  `devel-build` no pasa por él.
- Durante la preparación, un antivirus puede poner en cuarentena ficheros del compilador que se descarga
  (llvm-mingw). Lo cuentan #388 y #997.
- En VirusTotal, el zip `windows-x86_64` de la v0.6.2 sale limpio (0 de 65), y el de ARM64 también (0 de 62), al
  mirarlos el 2026-12-10. [Ver el análisis](https://www.virustotal.com/gui/file/839946df50c00a8ad266a8e34e298c9ea82bf6044fce635597f01ee38728af34/detection).
- Ningún fichero se ha descargado para comprobarlo.

### Zelda: Link's Awakening · LAS Recomp (`peiikai/LASRecomp`), en el catálogo

- Windows Defender quitó `lasrecomp.exe` de la Beta 6 (v0.6.0) cuando un jugador fue a abrir el juego, después de
  prepararlo (#845, 2026-11-18). Ese jugador dio el nombre de la detección: `Trojan:Win32/Bearfoos.B!ml`. Quien abrió
  el issue solo había escrito «DETECTED».
- El autor lo da por un falso positivo: según él, el «!ml» es una suposición del aprendizaje automático, frecuente en
  programas nuevos sin firmar. Lo mandó a Microsoft, y el 19 de noviembre contó que Microsoft lo había dado por limpio
  y quitado de sus definiciones. El issue está cerrado con la etiqueta «status: resolved third party».
- Antes, Windows quitaba `lasrecomp.exe` de la Beta 5.4 al arrancarlo (#587, 2026-11-05). El autor vio en la captura
  del jugador que Defender lo marcaba como troyano; el nombre exacto solo está en la imagen.
- Otros issues nombran el antivirus sin contar una detección (#55, #337, #508, #704, #909).
- En VirusTotal, `LAS.Recomp-v0.6.2-windows.zip` de la v0.6.2 sale limpio (0 de 63, análisis de hacía 6 días al
  mirarlo el 2026-12-10). [Ver el análisis](https://www.virustotal.com/gui/file/df82e761edd28573bef537e5e69e0dca23f8eea42b803d234df41cde61dd73c9/detection).
- El zip no se ha descargado para comprobarlo.

### Pokémon Black y White · eidos (`Project-Holon/eidos`), en el catálogo

- En VirusTotal, 3 de 69 antivirus marcan `eidos-setup-windows.exe` de la v0.2.9, el instalador del launcher
  de escritorio del propio proyecto: Arctic Wolf («Unsafe»), SecureAge («Malicious») y Sophos («Generic ML PUA
  (PUA)»). Al mirarlo el 2026-12-10, el último análisis era de hacía tres días. [Ver el análisis](https://www.virustotal.com/gui/file/e5925d15ba946278f6487b3f53654049312ef0020a7d19946a40dc87679e9d59/detection).
- Este launcher no usa ese fichero: instala `eidos-standalone-0.2.9-windows.zip`, que sale limpio (0 de 67).
  [Ver el análisis](https://www.virustotal.com/gui/file/b442c5d5b53fa89cd1892503b15a9b35ac60ed23ae98b40e99afffe8252ef88c/detection).
- Ninguno de sus 85 issues y pull requests, ni de sus 145 comentarios, habla de virus ni de antivirus. Su README
  avisa de que las versiones no van firmadas: si SmartScreen salta, hay que pulsar «More info» y «Run anyway».
- El instalador no se ha descargado para comprobarlo.

### Chrono Trigger · Egg of Time (`power-pudu/egg-of-time`), en el catálogo

- En VirusTotal, 1 de 65 antivirus marca `EggOfTime-v1.7.6-windows-x64.zip` de la v1.7.6: Bkav Pro, como
  `W32.Malware.FFB21431` (análisis del 2026-12-10). [Ver el análisis](https://www.virustotal.com/gui/file/ee893d63db3ec46427daa2da019e3dd529bbca5841edc7152137bfb8bf5b695a/detection).
- El repositorio no tiene issues ni comentarios que hablen de virus ni de antivirus (108 issues y PR, y 175 comentarios, leídos el 2026-12-10).
- Su README avisa de que SmartScreen puede parar el primer arranque («Windows protected your PC») porque el programa no va firmado. Es un aviso del proyecto, no una detección.
- El zip no se ha descargado para comprobarlo.

### Zelda: Breath of the Wild · Savage Wind (`Revivedx/SavageWindRecomp`), en Descubrir y, desde la 0.5.2, en el catálogo

- En VirusTotal, 1 de 57 antivirus marca `SavageWind-0.7.1-beta.1-windows.zip` de la 0.7.1-beta.1: Zillya, como
  `Trojan.Stealer.Win64.2764`. VirusTotal lo resume como `trojan.stealer` (análisis de unas 10 horas antes de
  mirarlo, el 2026-12-10). [Ver el análisis](https://www.virustotal.com/gui/file/293353465b5aa458b77aa010e5cc15513dbfacb992967cde0286aec5de566e87/detection).
- Ningún issue del repositorio dice que un antivirus marque sus ficheros. Los que hablan de antivirus cuentan que
  puede poner en cuarentena el compilador o retener las partidas (#43, #567, #568, #755, #839, #1023 y #1084).
- En varios issues se publicaron comentarios que pedían pegar una orden de PowerShell que descarga un script y lo
  ejecuta (#1565, #1566, #1567, #1581, #1582 y #1584). Desde el PR #1568 (2026-12-09), un flujo del proyecto los
  borra solo y avisa.
- `savagewindrecomp/savagewind-recomp` se hace pasar por el proyecto: se creó el 2026-12-04, es el único
  repositorio de su cuenta y su web apunta a un zip propio. El launcher solo descarga de
  `Revivedx/SavageWindRecomp`, y nada enlaza a ese repositorio.
- La nocturna no se ha mirado en VirusTotal.
- El zip de la 0.7.1-beta.1 se descargó antes del aviso, solo para listar sus ficheros, y se borró sin ejecutar nada.
- Su entrada va en el grupo `fromLauncher` de la 0.5.2: solo la ven los launchers que leen `releaseTag` (ver
  `catalog/inspecciones/savagewindrecomp.md`). El aviso sale ya en todos, en Descubrir.

## Avisos del 2026-12-21

Revisado al añadir Astro Bot (AstroHybrid) al catálogo de PC, y otra vez el 2026-12-28.

### Astro Bot · AstroHybrid (`imnotsharingmyname/pcportastrobot`), en el catálogo

- El 2026-11-13, alguien que revisaba las releases contó en el issue #14 los análisis de VirusTotal que ya había:
  el zip de la v1.0.3 lo marcaban 4 de 59 antivirus, y su launcher clásico, 7 de 71.
  - El autor contestó que ningún antivirus lo había revisado y que él no había mandado nada. Dio una explicación,
    que dice que es suya y no de un antivirus: ningún fichero va firmado, y lo que hacen (un conversor que escribe
    un ejecutable de 260 MB, una DLL que carga el interposer de NVIDIA como cargador de Vulkan y un launcher
    pequeño de .NET que abre procesos) es lo que suelen marcar las heurísticas genéricas.
- El 2026-11-19, un jugador contó en el issue #159 que su antivirus (no dice cuál) daba por troyano la v1.2.5. El
  fichero era `Build\RunHybrid\AstroBot-NonRT-SoftAssert.exe`, que no viene en la descarga: lo crea la preparación
  con la copia del jugador. El autor dice que un ejecutable recién compilado y sin firmar como ese es un falso
  positivo habitual de Windows Defender.
- En VirusTotal, el 2026-12-21, el zip de la v1.2.41 salía limpio, 0 de 55. Mirado otra vez el 2026-12-28:
  - el zip de la v1.2.41 lo marca Bkav Pro, como `W32.Malware.FFD91BB5`: 1 de 58 (análisis del 2026-12-26).
    [Ver el análisis](https://www.virustotal.com/gui/file/7436ab255fae53d564ec3be2eaf9796e40fbf4c50e7a9c5912464326f40ec914/detection);
  - Bkav Pro da el mismo nombre a `tools/ps5pkgx.exe`, el programa del zip que lee los paquetes `.pkg`: 1 de 60.
    [Ver el análisis](https://www.virustotal.com/gui/file/c11b6eb7b1f615abeb29f521c62f39f51fcfc4379622cf5cda2f89ae082ef8ff/detection);
  - de los 142 ficheros del zip con análisis, 22 llevan alguna marca: `ps5pkgx.exe` y 21 bibliotecas de
    `Build/RunHybrid/libs`. Todos, de un solo antivirus, menos `mimalloc-redirect.dll`, de dos. `AstroHybrid.exe`,
    el launcher del proyecto, sale limpio: 0 de 62;
  - `mimalloc-redirect.dll` la marcan Cynet (`Malicious (score: 100)`) y Malwarebytes (`Malware.Heuristic.2503`):
    2 de 69. Es idéntica a la que publica Microsoft en
    [mimalloc](https://github.com/microsoft/mimalloc/tree/v3.7.2/bin) (la misma huella de git), así que ahí es un
    falso positivo. [Ver el análisis](https://www.virustotal.com/gui/file/bc3dfdf51fbc80b88cb62cdb6a6784ecc894164bdd4ae7f3885048d870809491/detection);
  - las otras dos que se abrieron las marcan antivirus distintos: `libc.prx`, Gridinsoft
    (`Trojan.Heur!.0220602E`), y `libSceAbstractTwitter.prx`, DeepInstinct (`MALICIOUS`);
  - el zip de la v1.0.3 lo sigue marcando Kingsoft, como `Malware.kb.c.993`: 1 de 64.
    [Ver el análisis](https://www.virustotal.com/gui/file/1b3067c34cb261dd858705d3ac3356fcb9b675613aadf7aa469aa00ee24e99e1/detection).
- El 2026-12-28, Windows Defender no encuentra nada en la carpeta de una v1.2.41 ya preparada con un `.pkg`, tampoco
  en los nueve programas que crea la preparación (uno es el del issue #159). Se miró con
  `MpCmdRun -Scan -ScanType 3 -DisableRemediation` y las definiciones de ese día.
- Otros issues y PR que nombran un antivirus:
  - en #428, un juego que no abría porque faltaba una DLL, el autor da como causa posible que el antivirus la haya
    quitado de `Build\RunHybrid`;
  - los demás no hablan de sus releases: en #132, Windows Defender puede quitar ficheros `.odx` al sacar la copia del
    juego; en #383, un jugador cuenta que excluyó la carpeta del juego, y en los PR #605, #656 y #697, Windows
    Defender bloqueó programas de prueba del desarrollo.
- Ningún fichero marcado se ha descargado ni ejecutado para comprobarlo. El zip de la v1.2.41 se leyó por rangos para
  la inspección el 2026-12-21, cuando salía limpio, y la carpeta que miró Windows Defender ya estaba instalada.

## Avisos del 2026-12-28

Revisado al añadir Phantom Tracks al catálogo de PC, y otra vez el 2026-12-29.

### Zelda: Phantom Hourglass y Spirit Tracks · Phantom Tracks (`dguillot-gh/phantom-tracks`), en el catálogo

- El 2026-12-18, un jugador contó en el issue #264 que BitDefender marcaba el programa de Windows como
  `Gen:Variant.Lazy.759997`, y que no era la primera vez que le pasaba al descargarlo.
  - El autor lo cerró el 2026-12-20: dice que es un falso positivo, porque el programa compila el juego en el PC la
    primera vez que se abre, y eso lo marcan algunas heurísticas.
- En VirusTotal, mirado el 2026-12-28, el `PhantomTracks.exe` de la `suite-v0.2.2` lo marca Trapmine, como
  `Malicious.high.ml.score`: 1 de 68.
  [Ver el análisis](https://www.virustotal.com/gui/file/508e4f4df8a5a1123385526e1180e8c1994ac19d1aa1baffb9954f54a5cb35b3/detection).
- El 2026-12-29, el de la `suite-v0.2.4` sigue igual: solo lo marca Trapmine, con el mismo nombre, 1 de 69.
  [Ver el análisis](https://www.virustotal.com/gui/file/11540059ab369bef4405c9633c32286437c75bb026243665a453f592cb38c874/detection).
  El de la `suite-v0.2.3` no está en VirusTotal.
  - El motivo del aviso habla ya de la 0.2.4, pero su fecha sigue siendo la del 28: es la misma marca, y con otra fecha
    se lo volvería a contar a quien ya la vio.
- El AppImage de Linux de la `suite-v0.2.4` sale limpio, 0 de 65 (2026-12-29). El de la `suite-v0.2.2` no estaba.
- Es el único issue que nombra un antivirus.
- El programa marcado no se ha descargado ni ejecutado para comprobarlo.

## Avisos del 2027-01-01

Revisados al añadir los dos Hyrule Warriors. Se miraron en VirusTotal el zip de cada release y, en su apartado
«Relations», los ficheros que lleva dentro.

### Hyrule Warriors: Age of Calamity · Age of Calamity Recomp (`eliasm4r/AgeOfCalamityRecomp`), en el catálogo

- El zip de la v0.7.8-alpha sale limpio: 0 de 58.
- De sus 180 ficheros, uno está marcado: `AgeOfCalamityRecomp Setup.exe`, el programa de instalación. SecureAge lo da por
  `Malicious`: 1 de 70.
  [Ver el análisis](https://www.virustotal.com/gui/file/f5bcf6f6af8d7a11e1c325182f741e5b7cbbf807834389a0ed216221953b6e77/detection).
- Este launcher no abre ese programa. Prepara el juego con el `python/python.exe` del mismo zip, que sale limpio, 0 de 69.
- Ningún issue cuenta que un antivirus marque sus ficheros como virus. Dos hablan de bloqueos: en el #41, Avast no dejaba
  que el juego escribiera sus partidas; en el #59, un antivirus o la protección de Windows no dejaba abrir el compilador.
- Su README avisa de que el programa de instalación no va firmado, y de qué hacer si Windows no lo deja abrir.

### Hyrule Warriors: Age of Imprisonment · Age of Decomp (`iCosiSenpai/age-of-decomp`), en el catálogo

- El zip de la v0.4.9 sale limpio: 0 de 33.
- De sus 199 ficheros, 197 tienen resultado y tres están marcados, cada uno por un antivirus:
  - `AgeOfDecomp.exe`, el programa que prepara y abre el juego: Trapmine, `Malicious.high.ml.score`, 1 de 70.
    [Ver el análisis](https://www.virustotal.com/gui/file/7c367c9a26baf1d5eedde12ff8e7ebd6b82642fff37352f77e62a70e3412c6bf/detection);
  - `engine/bin/ninja.exe`, la herramienta que reparte la compilación: Trapmine, `Suspicious.low.ml.score`, 1 de 68.
    [Ver el análisis](https://www.virustotal.com/gui/file/e52a7ad9538d9618c67a0bd777964e2eec8a30f68b810a2f6adce1f2daf847b8/detection);
  - `engine/translator/Ryujinx.Common.dll`, del traductor de shaders: SecureAge, `Malicious`, 1 de 70.
    [Ver el análisis](https://www.virustotal.com/gui/file/00384edd2c2610225c2cb68bf1a0d6282860c457184cb976248a0935d21ae28c/detection).
- Ningún issue habla de virus ni de antivirus.

Los ficheros marcados no se han descargado ni ejecutado para comprobarlo.
