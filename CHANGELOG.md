# Novedades

Cada versión del launcher, de la más nueva a la más vieja. `npm run release` publica en GitHub la versión
de `package.json` con las notas de su apartado, y el launcher las enseña al avisar de que hay una nueva.

## Próxima versión

### En el PC

- **Dos juegos más en el catálogo, con sus logros:** Hyrule Warriors: Age of Calamity (Switch) y Hyrule Warriors: Age of
  Imprisonment (Switch 2). El launcher los prepara con tu copia, con la barra, los avisos y los ajustes en español, y guarda
  sus partidas. Si ya los habías añadido desde Descubrir, se ponen al día solos.
- **Age of Calamity trae los suyos:** 40, en español. **Age of Imprisonment no tiene, así que los pone el launcher:** 25, con
  lo que lee en tu partida. Lo que ya tenías hecho cuenta.
- **Los dos llevan aviso de antivirus.** Su ficha dice qué fichero está marcado y por qué antivirus.
- **Age of Calamity manda datos anónimos a su autor mientras juegas.** Se apaga en la sección «Ajustes» de su ficha, en
  «Compartir información».
- **Si un juego no acepta la copia que has elegido, su motivo sale en español** cuando su ficha lo traduce.
- **Gestionar → «Copias del juego» abre la carpeta de copias del propio juego,** si las hace. Antes abría la del launcher, que
  sigue en la sección «Partidas».

### App para Android

- Sin cambios.

## 0.8.0

### En el PC

- **Casi todos los juegos del catálogo tienen ya sus logros:** 31 de 33. Están en la sección «Logros» de su ficha, con
  los que llevas y lo que te falta para los demás.
- **Si el juego trae los suyos, salen esos:** en Tears of the Kingdom, Breath of the Wild, Twilight Princess, The Wind
  Waker HD, Sonic Unleashed, Sonic 1 y 2, Sonic CD, Kid Icarus: Uprising y Chrono Trigger. En Breath of the Wild y en The
  Wind Waker HD vienen apagados: se encienden dentro del juego, y su ficha dice dónde.
- **Si no los trae, los pone el launcher,** en español, con lo que lee en tu partida. Son 19 juegos, con entre 11 y 45
  logros cada uno: Ocarina of Time (las tres versiones), Majora's Mask (las tres), Link's Awakening, Super Mario 64, Super
  Mario Odyssey, New Super Mario Bros. U, Mario Kart World, Banjo-Kazooie, Metroid: Samus Returns, Animal Crossing: New
  Horizons, PokéPark, Pokémon Snap y los Pokémon Let's Go, Negro y Blanco, y Leyendas: Z-A. Lo que ya tenías hecho cuenta.
- **Los logros que consigues quedan guardados aparte,** como los juegos completados: en tu PC y, si usas la nube, en tu
  repositorio privado. Siguen ahí aunque borres la partida, empieces otra o desinstales el juego. Si juegas en varios PCs,
  se juntan los de todos.
- **Al cerrar un juego, el launcher te dice qué logros has conseguido.**
- **Los logros de Breath of the Wild van también en las copias de tus partidas.**
- **Skate 3 y Donkey Kong Bananza siguen sin ellos.** Sus proyectos no los guardan en ningún fichero, y nadie ha publicado
  cómo es su partida.

### App para Android

- Sin cambios: los logros son cosa del launcher para PC.

## 0.7.9

### App para Android

- **The Wind Waker HD comparte la partida con el PC**, con los logros y los estados guardados. Hace falta el acceso a
  Android/data (Ajustes → «Partidas de Android/data»). Si la del móvil es más nueva, el launcher del PC te pregunta cuál
  usar antes de jugar, también en Linux. Los ajustes y las partidas del randomizer y de los mods no se comparten.
- **De The Wind Waker HD se copian también a tu GitHub las partidas de los mods que guardan aparte**, con sus estados, y
  los logros. Antes, al desinstalar el juego se perdían.
- **Las copias que ya tenías de The Wind Waker HD siguen valiendo.** Están en «Copias», en «Solo del móvil», y al elegir
  una vuelve también la partida principal.
- **La pregunta de antes de jugar acierta más.** Si al móvil solo le faltan partidas que no se comparten con el PC, lo
  dice, en vez de decir que no tiene ninguna. Y si prefieres jugar sin ponerlas, no te lo vuelve a preguntar.
- **Super Mario 64 y Sonic Unleashed:** la ficha decía que el launcher no llega a su partida de Android/data. Sí llega, y
  la copia a tu GitHub, aunque esa no se comparte con el PC.

### En el PC

- Sin cambios: esta versión es para la app de Android. Para compartir la partida de The Wind Waker HD no hace falta
  actualizar el launcher del PC.

## 0.7.8

### En el PC

- **Al añadir un repositorio de fuera de GitHub, el launcher dice qué ha fallado.** Si su servidor no lo deja entrar,
  está caído o pide una cuenta, ahora lo cuenta. Hasta ahora decía siempre «No encuentro ese repositorio», aunque
  estuviera ahí.
- **En Descubrir ya no salen los proyectos que han desaparecido.** Eran diez, con el repositorio borrado o
  retirado: al añadirlos daban error.

### App para Android

- Sin cambios: esta versión trae dos arreglos del launcher para PC.

## 0.7.7

### App para Android

- **Modo Deck, con la barra de secciones arriba.** Como big picture en el PC: Biblioteca, Descubrir y Ajustes están
  siempre en el centro de arriba, en todas las pantallas, y tus juegos quedan centrados. LB y RB cambian de sección, y
  también se llega a la barra subiendo con la cruceta. Los botones redondos de debajo de los juegos desaparecen.
- **Descubrir en modo Deck, rehecho.** Tiene dos secciones, y LT y RT pasan de una a otra: «Todos los juegos», con los
  del catálogo del launcher delante, y «Por consola», con la lista de consolas; al pulsar una salen sus juegos. Cada
  carátula lleva abajo a la izquierda el dibujo de su consola. Pulsar el stick derecho (RS) cambia entre cuadrícula y
  lista. Los filtros están en el menú de Start, y dentro de una consola también se puede buscar.
- **Menos texto en modo Deck.** Fuera las explicaciones y los contadores que no aportaban nada, también en la ficha y en
  Ajustes. En la interfaz táctil siguen.
- **En modo Deck, el fondo es siempre el del juego elegido.** Si pasabas a otro juego y volvías enseguida, se quedaba el
  fondo del otro.
- **Con un mando, mantener un botón cuenta una sola vez.** Antes se repetía sin parar: con Start, por ejemplo, el menú se
  abría y se cerraba. LB y RB sí se repiten, para pasar varias secciones. Y pulsar el stick izquierdo ya no hace de A.
- **Antes de desinstalar un juego, la app te dice qué pasa con sus partidas.** Si no se pierden, lo dice. Si se borran
  con el juego, te enseña si la última está a salvo en tu GitHub, y si falta, puedes subirla y desinstalar con un solo
  botón. Si el launcher no puede copiarlas, te recuerda cómo exportarlas, cuando el juego lo permite. También sale
  cuando una versión nueva obliga a desinstalar la que tienes.
- **«Tu partida» acierta más.** Dice si un juego aún no tiene ninguna copia, y si su partida puede estar en sus datos
  privados, donde el launcher no llega.

### En el PC

- Sin cambios: esta versión trae el modo Deck nuevo de la app para Android.

## 0.7.6

### En el PC

- **La biblioteca del escritorio, rehecha.** A la izquierda, la lista de tus juegos, con su carátula, su consola y lo que
  tienen pendiente: una versión nueva, una descarga o que falta prepararlos. Se filtra por instalados y se busca por
  juego, proyecto o consola. A la derecha, el juego elegido en una sola página: su portada, el botón de jugar con tus
  horas y tus logros, el aviso de antivirus si lo tiene y, debajo, sus secciones (partidas, logros, mods, versiones,
  ajustes y gestionar). La ficha ya no se abre en un panel aparte.
- **Descubrir en el escritorio, rehecho.** Arriba, una barra con todas las consolas, que se desplaza con la rueda; al
  pulsar una salen solo sus juegos. Debajo, el catálogo entero en una cuadrícula, por descargas, por novedad o de la A a
  la Z. Cada carátula lleva abajo a la izquierda el icono de su consola. El mismo campo busca un juego y añade el enlace
  de un repositorio.
- **Las secciones del escritorio (Biblioteca, Descubrir, Nube, Android y Ajustes) pasan arriba, al centro**, igual que en
  big picture.
- **Con el teclado y con el mando**, al cerrar una ventana vuelves a donde estabas. Ctrl+F lleva al buscador.
- **En big picture, el fondo es siempre el del juego elegido.** Si pasabas a otro juego y volvías enseguida, se quedaba
  el fondo del otro.

## 0.7.5

### En el PC

- **Big picture, con la barra de secciones arriba.** Biblioteca, Descubrir, Completados, Nube, Android y Ajustes están
  siempre en el centro de arriba, en todas las pantallas, y tus juegos quedan centrados. LB y RB cambian de sección, y
  también se llega a la barra subiendo con la cruceta.
- **Descubrir en big picture, rehecho.** Tiene dos secciones, y LT y RT pasan de una a otra: «Todos los juegos», con el
  catálogo entero, y «Por consola», con la lista de consolas; al pulsar una salen sus juegos. Cada carátula lleva abajo a
  la izquierda el dibujo de su consola. Pulsar el stick derecho (RS) cambia entre cuadrícula y lista.
- **Menos texto en big picture.** Fuera las explicaciones, los títulos y los contadores que no aportaban nada, también en
  la ficha, la guía, Ajustes, el teclado en pantalla y el explorador de archivos. En el escritorio siguen.
- **Al entrar en big picture desde el escritorio**, la carátula del juego elegido ya no sale cortada.

## 0.7.4

### En el PC

- **Los logros de Phantom Hourglass, en el launcher.** La ficha de Phantom Tracks tiene una pestaña «Logros» con los
  67, en español: los que llevas, cuándo conseguiste cada uno, su grupo y sus puntos. También salen en la biblioteca y
  en big picture. Lo conseguido sale de lo que guarda el juego, y la lista, de su repositorio: la primera vez hace
  falta internet. Los iconos salen si ya los tienes en el juego. Spirit Tracks todavía no tiene logros.

### App para Android

- **Nuevo en el catálogo: Zelda: Phantom Hourglass y Spirit Tracks** (Phantom Tracks), los dos juegos de DS en una
  sola app, que los compila en el propio móvil con tus ROM. Guarda las partidas en sus datos privados: el launcher
  no puede copiarlas ni compartirlas con el PC, y al desinstalarla se borran. La ficha dice cómo exportarlas antes.

## 0.7.3

### En el PC

- **Los trofeos de Astro Bot, en el launcher.** La ficha tiene una pestaña «Trofeos» con la lista de tu copia del
  juego: sus iconos, el grado de cada uno (platino, oro, plata y bronce), cuándo conseguiste cada uno y cuánto te
  falta en los que van por pasos. Los ocultos siguen ocultos hasta que los consigues. También salen en la biblioteca
  y en big picture. La lista sale de tu copia, también de un paquete .pkg, y lo conseguido, de lo que guarda el
  juego.

## 0.7.2

### En el PC

- **Descubrir enseña también los juegos revisados que no están en el catálogo público de RecompLauncher**, los
  primeros de su consola. Así salen también Sonic CD y Sonic 1 y 2, que hasta ahora solo estaban en la biblioteca.
- **Nuevo en el catálogo: Zelda: Phantom Hourglass y Spirit Tracks** (Phantom Tracks), los dos juegos de DS en una
  sola app y en una sola pantalla, con tus ROM. Lleva un aviso de antivirus.
- **Un juego revisado que quitaste vuelve con su ficha completa** al añadirlo otra vez desde Descubrir o con su
  enlace. Algunos, como Sonic CD o Ship of Harkinian, volvían sin sus ajustes ni sus imágenes.
- **Si falla una preparación, las últimas líneas ya no repiten la misma frase.**
- **Sin cuenta de GitHub, el fichero de versiones ya no caduca a las 6 horas.** GitHub no lo pone al día cada
  cuarto de hora, como decían las notas de la 0.5.5, sino cada pocas horas. Pasadas 6, el launcher lo daba por viejo
  y volvía a gastar las consultas de GitHub. Ahora lo usa mientras tenga menos de un día.
- **Las versiones nuevas del launcher llegan a ese fichero en cuanto se publican**, sin esperar a la siguiente
  puesta al día. En Linux, en cuanto se añade su AppImage, unos minutos después.
- Al instalar, en Versiones y con «Buscar ahora», el launcher sigue preguntando a GitHub, para tener lo último al
  momento.

### App para Android

- **Lo mismo en el móvil.** Sin token, el fichero de versiones vale mientras tenga menos de un día. «Buscar
  versiones nuevas» sigue preguntando a GitHub.

## 0.7.1

### En el PC

- **Big picture, con las carátulas de siempre.** La fila de tus juegos vuelve a usar las mismas carátulas que el
  escritorio, en lugar de los iconos cuadrados. También en Completados y junto al título de la ficha.
- **Detrás, el fondo del juego en el que estás.** Cambia al moverte por la fila, con un fundido. En su ficha y en
  Completados sale más apagado, para que el texto se lea. Descubrir, Ajustes y las demás pantallas siguen en gris.
- En Completados, izquierda y derecha ya no se salen de los juegos de ese año.

### App para Android

- **El modo Deck, como big picture:** con el aspecto del menú HOME de la Switch y su tema negro. Tus juegos van en
  una fila de carátulas, con el nombre del elegido encima, y debajo hay botones redondos para Descubrir, Ajustes y
  volver a la interfaz táctil.
- **Detrás, el fondo del juego en el que estás**, como en el PC. En su ficha sale más apagado.
- Cada pantalla se abre con su icono y su nombre arriba, y el cursor es el marco cian de la Switch.

## 0.7.0

### En el PC

- **Big picture, como el menú HOME de la Switch**, con su tema negro. Tus juegos van en una fila de iconos
  grandes, con el nombre del elegido encima, y debajo están los botones redondos de Descubrir, Completados, Nube,
  Android, Ajustes y Salir. El cursor es el marco cian de la Switch, y cada pantalla se abre como una de sus
  aplicaciones, con su icono y su nombre arriba. B te devuelve al botón del que saliste.
- **Tus juegos completados.** Marca los que terminas, con el día (luego lo puedes cambiar), y míralos en la nueva
  sección «Completados» de la biblioteca: una vitrina por años, con lo que te llevó cada uno, su consola y si
  sacaste todos los logros. En big picture, en el botón redondo del trofeo.
- **Los completados viajan con tu biblioteca a la nube** y se quedan aunque quites el juego. Las versiones
  anteriores del launcher no los conocen: si lo tienes en otro equipo, actualízalo también.

### App para Android

- Sin cambios.

## 0.6.1

### En el PC

- **Los ajustes de más juegos se ven bien en la ficha.** Algunos juegos, como PokePark Wiicompiled, escriben un
  comentario detrás de cada valor en su fichero de ajustes. El launcher lo tomaba como parte del valor: la ficha no
  enseñaba la opción elegida y, al cambiar algunos ajustes, repetía secciones del fichero. Ahora lee el valor sin el
  comentario y, al cambiarlo, deja el comentario donde estaba.
- **Al borrar copias viejas de tus partidas, se guarda siempre la última de cada equipo.** Antes se quedaban solo
  las más nuevas, y varias seguidas del móvil podían dejar al PC sin la suya (o al revés).
- **Nuevo en el catálogo: PokéPark Wii** (PokePark Wiicompiled), con tu disco y con la partida compartida con el
  móvil. También lo ve la versión anterior. En Linux va con Proton.

### App para Android

- **Todas tus partidas, a salvo en tu GitHub privado.** Antes solo se subían las que compartes con el PC. Ahora la
  app sube todo lo que alcanza de cada juego instalado: al abrirla, al volver a ella y al volver de un juego. Se
  apaga en Ajustes, con «Subir las partidas solas».
- **También las partidas de Android/data**, que desde Android 11 ninguna otra app puede leer. Se empareja una vez
  con la depuración inalámbrica, en Ajustes → «Partidas de Android/data», sin instalar nada más. Después de
  reiniciar el móvil, basta con tener encendida la depuración inalámbrica y abrir la app: no hay que emparejar otra
  vez.
- **«Tu partida», en la ficha de cada juego**, también en el modo Deck: si tu partida está a salvo en GitHub, sin
  subir o sin copia (con el motivo y el botón que lo arregla), y si la compartes con el PC.
- **Nuevo en el catálogo: PokéPark Wii** (PokePark Wiicompiled), con la partida compartida con el PC.
- Tras reinstalar la app, o en un móvil nuevo, ya no dice que tienes la sesión de GitHub iniciada sin tenerla:
  Ajustes te ofrece iniciarla.

## 0.6.0

### En Linux

- **Recomp Launcher, también en Linux y en la Steam Deck.** Sale en cada versión como AppImage, junto al zip de
  Windows. Descárgalo, dale permiso para ejecutarse y ábrelo. Necesita libfuse2: en Ubuntu 24.04, el paquete
  `libfuse2t64`.
- **Cada juego, en su versión para Linux si la tiene.** Si no la tiene, o la suya no vale, se instala la de Windows
  y se abre con Proton: el de Steam o GE-Proton, el que elijas en Ajustes. Cada juego va en su propio prefijo.
- **Tus partidas van y vienen con el PC**, aunque en Linux el juego las guarde en otra carpeta.
- **Lo demás, como en Windows:** preparar con su barra, ajustes, mods, accesos directos, abrir al iniciar sesión,
  seguir en segundo plano y big picture. El icono junto al reloj sale si tu escritorio lo enseña (en GNOME, con la
  extensión AppIndicator). Jugar en Android con Sunshine, de momento, solo en Windows.
- **Se actualiza solo**, y si una versión nueva no arranca, vuelve a la anterior.
- En la ficha de cada juego, una nota con lo que conviene saber en Linux: qué pide, dónde guarda y cómo se prepara.

### En Windows

- Sin cambios a la vista: esta versión trae la de Linux.
- En Eidos, el ajuste «Juego al abrir» ya abre el juego que eliges.

### App para Android

- Sin cambios.

## 0.5.5

### En el PC

- **Sin cuenta de GitHub ya no se acaban las consultas.** Las versiones de los juegos del catálogo y las del propio
  launcher salen ahora de un solo fichero, que se pone al día cada cuarto de hora y no cuenta para el límite de
  GitHub (60 consultas por hora sin cuenta). Antes, el launcher hacía una consulta por juego cada media hora y se
  acababan enseguida.
- **Con tu cuenta de GitHub conectada, todo sigue como antes.** Y si GitHub no contesta, el launcher tira de ese
  fichero.
- Al instalar, en Versiones y con «Buscar ahora», el launcher sigue preguntando a GitHub, para tener lo último al
  momento.

### App para Android

- **Lo mismo en el móvil.** Sin token, las versiones salen de ese fichero, así que el móvil ya no gasta las
  consultas que comparte con el PC de tu misma red. «Buscar versiones nuevas» sigue preguntando a GitHub.

## 0.5.4

### En el PC

- **Accesos directos de cada juego.** En su ficha, Gestionar → «Acceso directo», lo pones en el escritorio o en el
  menú Inicio, con el icono del juego. Con doble clic se abre el launcher y arranca el juego, así se guardan tus
  partidas al salir. Si el launcher ya estaba abierto, vuelve su ventana y arranca el juego.
- **Seguir en segundo plano.** Al cerrar la ventana, el launcher se queda junto al reloj y, cuando cierras el juego,
  hace la copia de tus partidas y la sube a tu nube. Viene activado, así que la X ya no lo cierra: se cambia en
  Ajustes → «Segundo plano». Para salir del todo: clic derecho en su icono y «Salir».
- **Abrir al iniciar Windows.** También en Ajustes → «Segundo plano». Se abre sin ventana, junto al reloj, listo para
  guardar tus partidas.

### App para Android

- Sin cambios: esta versión trae los accesos directos y el segundo plano del launcher del PC.

## 0.5.3

### En el PC

- **Si una actualización del launcher no llega a abrirse, se deshace sola y vuelves a la versión que tenías.**
  Antes de instalarla, el launcher guarda lo que va a sustituir. Si la versión nueva no arranca en un minuto, la
  cierra, lo deja todo como estaba, abre la que tenías y te avisa de que no se pudo instalar.
- **Esa versión ya no se te vuelve a ofrecer sola.** Solo sale si la buscas en Ajustes → «Buscar ahora», y te avisa
  de que la última vez no arrancó. Se vuelve a ofrecer sola cuando sale otra versión o si cambian su descarga por
  una buena.
- **Vale para las actualizaciones que instale esta versión.** La que te trae a la 0.5.3 la instala todavía la que
  tienes ahora.

### App para Android

- Sin cambios: esta versión trae la vuelta atrás de las actualizaciones del launcher del PC.

## 0.5.2

### En el PC

- **Tres juegos que llegan con esta versión**: Zelda: Ocarina of Time 3D y Majora's Mask 3D (TriAevum, a una
  sola pantalla) y Zelda: Breath of the Wild (Savage Wind). Cada uno instala solo sus propias versiones: ni las
  nocturnas ni las del otro juego del mismo proyecto.
- **Ocho juegos más en el catálogo**, que también ve la versión anterior: Zelda: Twilight Princess (Dusklight),
  The Wind Waker HD, Link's Awakening (LAS Recomp), Pokémon Negro y Blanco (eidos), Pokémon: Let's Go (Let's Go
  Recomp), Metroid: Samus Returns (msr2ds), Kid Icarus: Uprising (Uprising Recompiled) y Chrono Trigger DS (Egg of
  Time). Los de DS y 3DS se pueden jugar a una sola pantalla.
- **Avisos de antivirus** en Dusklight, Wind Waker HD, LAS Recomp, eidos, Egg of Time y Savage Wind. Como los
  demás, son avisos: instalarlos o no lo decides tú.
- **Al preparar un juego, el texto de debajo de la barra sale en español** si su ficha lo traduce. Antes solo se
  traducía cuando algo fallaba.
- **«Preparar de nuevo» solo sale en los juegos que se preparan.** En los demás fallaba.
- **La portada ya no se mete debajo de la barra de arriba** cuando lo que pones tú del juego es un texto largo.
- **Un juego que añadiste desde Descubrir y que luego entra en el catálogo se ve con su ficha completa**: ajustes,
  avisos e imágenes. Tu instalación sigue igual.

### App para Android

- Sin cambios: esta versión trae juegos nuevos y arreglos para el PC.

## 0.5.1

### App para Android

- **Ya puedes iniciar sesión con GitHub en el móvil** (Ajustes → Partidas en la nube) para compartir la partida
  con el PC. Escribes un código en la web de GitHub, sin poner tu contraseña en el móvil.
- **Luego le das acceso solo a tu repositorio privado de partidas** (`recomp-launcher-data`, el mismo que usa el
  launcher del PC). La app de GitHub del launcher no llega a nada más.
- **En los nueve juegos que comparten partida con el PC**, la ficha tiene «Partida con el PC». Antes de jugar te
  pregunta cuál usar si el PC subió una partida más nueva, y al volver del juego sube la del móvil. Las dos cosas
  se apagan en Ajustes.
- **La sesión se renueva sola**: no tendrás que volver a iniciarla, salvo que pases unos seis meses sin usar la
  nube.
- Para leer las partidas de los otros juegos, Android pide «Acceso a todos los archivos». Lo das tú, en sus
  ajustes.

### En el PC

- Sin cambios: esta versión trae el inicio de sesión de la app para Android.

## 0.5.0

### En el PC

- **Siete juegos nuevos en el catálogo**: Zelda: Ocarina of Time (Ship of Harkinian), Zelda: Majora's Mask
  (2 Ship 2 Harkinian), Super Mario 64 (sm64coopdx), Banjo-Kazooie (Banjo: Recompiled), Sonic the Hedgehog
  1 y 2, Sonic CD y Pokémon Snap (Snap64 Recomp), cada uno con sus ajustes y sus partidas.
- **Avisos de antivirus** también en Ship of Harkinian, sm64coopdx y Sonic 1 y 2. Como los demás, son
  avisos: instalarlos o no lo decides tú.
- **Antes de restaurar una partida de otra versión del juego, te avisa**: hay juegos que no abren las
  partidas de otra versión.
- **Restaurar una copia ya no vacía lo que esa copia no trae**: eso se queda como estaba.
- **Pokémon Pokopia** guarda también en sus copias el cooperativo y los perfiles.

### App para Android

- **Modo Deck, para jugar con mando**: una interfaz como big picture en el PC. Se enciende sola con un mando
  conectado o en una tele con Android TV, y en Ajustes puedes ponerlo en «Siempre» o «Nunca».
- Abajo, una leyenda dice qué hace cada botón, con los de tu mando (Xbox, PlayStation o Nintendo). Lleva
  teclado en pantalla, y con el móvil de pie la leyenda va en dos filas.
- **Compartir la partida con el PC aún no está en esta versión.** Los nueve juegos que lo tendrán ya lo dicen
  en su ficha, en «Partida con el PC».

## 0.4.1

### Avisos de antivirus

- **Si un antivirus ha marcado una recomp, el launcher te avisa**, pero no la quita: instalarla o no lo decides
  tú. El aviso dice qué antivirus fue y en qué versión y, si el proyecto lo ha contestado, qué dice. «Ver el
  aviso» abre la prueba.
- **Lo ves en su portada, en su ficha y con una marca en la carátula**, también en Descubrir, al añadir un
  repositorio y en big picture.
- **Antes de instalarla te pregunta**, con el botón «Instalar igualmente». Al actualizar una que ya tienes no
  vuelve a preguntar: el aviso sigue a la vista.
- **Si ya la tenías instalada**, te lo cuenta una vez al abrir.
- **Tienen aviso** Skate 3 Recomp, DKB PC Recomp, Unleashed Recompiled, MKW Recomp, TotK Recomp y SoulSilver
  Recomp. Los motivos y las pruebas, en
  [catalog/antivirus.md](https://github.com/Oiress/recomp-launcher/blob/main/catalog/antivirus.md).
- **Los avisos nuevos llegan con el catálogo**, sin esperar a otra versión del launcher.

### App para Android

- No cambia en esta versión.

## 0.4.0

### App para Android, nueva

- **Una app aparte para el móvil, la tableta o una consola Android** (Retroid, AYN Odin, Anbernic…). Instala y
  actualiza los juegos que publican un APK para Android en GitHub: decompilaciones, recompilaciones y ports de
  juegos de PC. El juego va en el propio Android, sin el PC.
- **23 juegos revisados a fondo**, entre ellos Zelda: Ocarina of Time, Majora's Mask, Twilight Princess y The
  Wind Waker HD, Super Mario 64, Mario Kart 64, Star Fox 64, Perfect Dark, Banjo-Kazooie, Jak and Daxter, ICO,
  Sonic Unleashed, Pokémon Pokopia, Sonic Mania, Diablo y Fallout 1 y 2.
- **Descubrir** trae también el resto de proyectos con APK del catálogo público de RecompLauncher, por consola.
  Y puedes pegar el enlace de cualquier repositorio de GitHub que publique un APK.
- **Como en el PC, nunca descarga juegos**: los que piden tu copia te dicen en su ficha qué tienes que poner y
  dónde.
- **Antes de instalar, lo comprueba**: que el APK es el que publica GitHub (con su SHA-256), que es el paquete
  del catálogo, que vale para tu versión de Android y tu procesador, y que va firmado con la misma clave que el
  que ya tienes. La instalación la confirmas siempre tú, en el diálogo de Android.
- **Si la firma cambia**, no lo instala encima: te lo explica y te avisa de si perderías las partidas al
  desinstalar el que tienes.
- **Con el dedo o con mando**: la cruceta mueve, A elige, B vuelve y LB/RB cambian de sección. En horizontal,
  la barra pasa a la izquierda.
- **Para instalarla**, descarga desde el móvil `RecompLauncher-0.4.0-android.apk` y ábrelo. Funciona en
  Android 8 o superior. Las versiones siguientes se instalan desde la propia app, en Ajustes.

### En el PC

- El launcher de escritorio no cambia en esta versión.

## 0.3.0

### Big Picture, para la tele y el mando

- **Todo el launcher a pantalla grande**, para jugar en la tele con el mando, como el menú de una consola:
  instalar, preparar, versiones, partidas, mods, logros, Descubrir, Nube, Android y Ajustes.
- Abajo, una leyenda dice qué hace cada botón donde estás, con los dibujos de tu mando (Xbox, PlayStation o
  Nintendo) o con las teclas.
- Entra con el botón Vista o Guía del mando, o desde Ajustes → Big picture. Si el PC está conectado a la tele,
  activa «Abrir el launcher en big picture».
- Para escribir sale un teclado en pantalla, y para elegir tu copia del juego, un explorador que se maneja
  con el mando.
- Pulsar A sobre un juego que no tienes abre su ficha: nada se descarga por accidente.

### Jugar en Android, por tu red local

- **Como Steam Link, pero sin salir de tu red local**: el PC retransmite con Sunshine y el móvil, la tableta o
  la tele reciben con Moonlight. Todo se hace en la nueva sección Android.
- El launcher deja Sunshine solo para tu red local (no abre puertos en el router), pone tus juegos en
  Moonlight con su portada y empareja el Android con un PIN.
- Sunshine no se instala solo: «Instalar Sunshine» abre su instalación a la vista.
- Al abrir una sesión en Moonlight, el launcher entra en Big Picture, y al cerrarla, sale. El juego no se
  cierra solo: guarda y sal de él antes.

### Recomps de Gitea y Forgejo

- **Además de GitHub, servidores Gitea y Forgejo** (Codeberg, git.magicbean.dev…): pega en Descubrir el
  enlace de cualquier repositorio suyo. A esos servidores no se les manda tu cuenta de GitHub.
- **Nuevo en el catálogo: Zelda: Ocarina of Time** (Longshot), con tu copia de Switch 2.
- Si un servidor pide esperar porque le llegan demasiadas consultas, el launcher espera y lo vuelve a pedir.

### Tu copia del juego, una sola vez

- **Al actualizar una recomp, se vuelve a preparar sola** con la copia del juego que elegiste la otra vez.
  Solo te la pide si ya no está donde estaba, y entonces la ventana de preparar sale rellenada.
- Las versiones nocturnas se comparan por fecha con las estables, así que el aviso de versión nueva también
  acierta con ellas.

### Descargas comprobadas

- Lo descargado se comprueba con el SHA-256 que publica GitHub o con la lista de sumas de la release
  (`SHA256SUMS`). Si el proyecto firma esa lista, como Longshot, también se comprueba la firma, y sin ella
  no se instala nada.
- **Recomps que solo traen un setup.exe**, como ssrecomp (Pokémon SoulSilver): si es un programa que prepara
  el juego con tu copia, se instala; si es un instalador (NSIS, Inno Setup…), no lo instala y te explica
  por qué.

## 0.2.1

- **El catálogo se actualiza solo**, sin cuenta de GitHub y sin tocar Ajustes. Al abrir, el launcher trae
  los juegos nuevos del catálogo sin esperar a la siguiente versión.
- En Ajustes, «Repositorio del launcher» dice cuál se usa si lo dejas vacío. Si usas tu propia copia del
  repositorio, ponla ahí: de ella salen el catálogo y las versiones nuevas.

## 0.2.0

La primera versión publicada. Si aún no tienes el launcher, descarga `RecompLauncher-0.2.0-win-x64.zip`,
descomprímelo donde quieras y abre `Recomp Launcher.exe`. Las siguientes versiones llegan solas.

### El launcher se actualiza solo

- Al abrir, y luego cada 6 horas, mira si hay una versión nueva en GitHub. Si la hay, aparece un botón
  arriba con sus novedades.
- La descargas, se comprueba y se instala al reiniciar el launcher. Tus juegos, partidas y ajustes no se tocan.
- En Ajustes puedes apagarlo o buscar a mano.

### Cada juego del catálogo, a fondo

- Todos los juegos del catálogo están inspeccionados a fondo: qué copia pide, cómo se prepara, dónde guarda
  las partidas, sus mods, logros, ajustes y requisitos.
- De cada uno trae sus textos en español, sus ajustes, sus herramientas y qué significa cada fallo.
- Con una copia de Switch de otra versión, dice cuál es y cuál hace falta.

### Descubrir, por consola

- Las recomps se agrupan por marca y por consola, de la más nueva a la más vieja. La búsqueda también.

### Preparar, con barra de progreso

- Porcentaje, el paso actual con su contador, los pasos hechos con lo que tardó cada uno, lo que va
  imprimiendo y el tiempo que falta.
- Espera al programa que deja trabajando y, si algo falla, lo explica con el código y las últimas líneas.

### Y además

- Herramientas del juego en su ficha: abrir sus programas (como el gestor de mods de Mario Kart World) y
  vaciar cachés, preguntando antes.
- «Forzar cierre» para un juego colgado.
- Logros, mods y versiones en la ficha de cada juego.
- Con el juego abierto no se restaura, no se actualiza ni se prepara.
