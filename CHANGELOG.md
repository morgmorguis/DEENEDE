# Changelog de Di en Di

Todos los cambios de la app, del más reciente al más antiguo. Las versiones siguen el orden en que se
publicaron los APK en GitHub Actions.

## 0.37.0 · dic 2026 — Modo prueba del combate y sin PX

**Combate**
- **🧪 Modo prueba** (pestaña Combate del jugador, sin estar en una partida): un combate de mentira en el propio dispositivo, **igual que el de una partida** (aviso, antesala, «VS», tus acciones con **Impacta / He fallado / 💥 20 natural**, animaciones, sonidos y fin del combate). Arriba, una barra para **hacer de jugador o de DM** (añadir enemigos, que te ataquen, pasar turnos, terminar) y **Salir**: se borra la partida de prueba y **tu ficha vuelve a como estaba** antes de entrar. No usa ningún servidor ni la nube.
- **El jugador ya no puede empezar un combate**: lo lanza el DM desde su pantalla. (Desaparece el combate en solitario antiguo, que solo pedía el daño.)
- **Sin PX por combate**: ni en la pantalla de victoria, ni en «🏁 Fin del combate», ni en la dificultad del encuentro (que sigue diciendo si es baja, moderada, alta o mortal).
- **El daño o las curas que te hace el DM mientras tu móvil está desconectado** (pantalla apagada…) **ya no se pierden**: te llegan a la ficha en cuanto vuelves.

## 0.36.0 · dic 2026 — Animaciones del combate y subida de nivel por clase

**Combate**
- **Efectos en las bolitas** del orden de turnos, iguales para el DM, los jugadores y la tele: **golpe** (temblor, destello rojo y «−7»), **crítico** (sello «¡CRÍTICO!» con el daño en grande, destello, ondas, chispas y temblor de pantalla), **fallo** («¡Fallo!» y la bolita se aparta), **curación** (brillo verde y «+5»), **ensangrentado** (el retrato pasa a su versión herida con una salpicadura), **derrotado** (grieta, calavera y retrato en gris) y **su turno** (anillo dorado). Si te dan a ti, la pantalla se tiñe de rojo y el móvil vibra.
- **«¡Tu turno!»** cae desde arriba con tu cara y un brillo.
- **💥 20 natural**: si tiras con dados de verdad y escribes el total, marca este botón y el golpe cuenta como crítico (dobla los dados de daño).
- **Presentación «VS»** al empezar los turnos: el grupo a un lado, los enemigos al otro con sus retratos y el nombre del encuentro.
- **Pantalla de victoria** al terminar: **¡VICTORIA!** (o **DERROTA…** si cae todo el grupo) con las **bajas** y quién las tumbó, los **PX** de los enemigos derrotados (y cuántos tocan a cada uno, con un botón para sumarlos a tu ficha) y el **botín** (solo el DM). Si tienes PX por sumar, la pantalla no se cierra sola, y el botón también está en «🏁 Fin del combate» (aunque tengas las animaciones en «Ninguna»); solo se suman una vez.
- **Criaturas ocultas**: si una golpea (o falla, o tumba) a alguien que se ve, el jugador lo oye y lo ve al momento como «??? golpea a…», sin saber quién es; al revelarla, la línea pasa a decir su nombre y no se repite el golpe.
- **A 0 PG**, en tu turno ya no salen las acciones: sale un botón grande para **tirar la salvación contra la muerte**, que queda en el registro del combate.
- **Levantarse** quita «Derribado» (al jugador en su ficha y a enemigos y aliados en el combate).
- **Empezar ya**: a quien aún no tenga iniciativa se le tira sola (1d20 + Destreza) y no se queda sin turno.
- Un retrato que el servidor del PC aún no conoce (si la app es más nueva) ya no deja al enemigo sin cara.

**Subir de nivel**
- **Vida máxima bien calculada**: el diálogo, la tarjeta y la vida actual cuentan los extras por nivel (la dote Duro, la Dureza enana…). Antes la tarjeta decía «35 → 45» cuando eran «41 → 53». Lo mismo al cambiar el nivel a mano, en la antesala y en el orden de iniciativa.
- **Pantalla de tu clase**: su color y su símbolo, el número de nivel subiendo y **tarjetas** con lo que ganas (PG, competencia, rasgos y conjuros nuevos), sobre un **fondo pintado** de cada una de las 12 clases.

**Sonido**
- **El combate suena**: golpe, crítico, fallo (espadazo al aire), curación, ensangrentado, derrotado (uno de tres al azar, el **mismo para todos**) y **«tu turno»** (una espada que se desenvaina, solo en el móvil del jugador al que le toca). Si un conjuro afecta a varios, cada sonido suena una vez.
- **Presentación al empezar los turnos**: uno de tres sonidos épicos al azar, el **mismo para todos** los de la partida.
- **¡Victoria!** suena al ganar un combate (una de tres, la misma para todos), y la **subida de nivel** tiene su sonido.
- Se oye aunque las animaciones estén en «Ninguna». En la tele o en un móvil recién abierto hay que tocar la pantalla una vez (los navegadores no dejan sonar nada antes).

**Ajustes**
- **Sonido**: activar o desactivar **todo el sonido** o solo los **sonidos del combate**, **volumen** y botones para probar cada sonido.
- **Animaciones: Completas / Sencillas / Ninguna** (sencillas: sin temblores ni chispas; ninguna: tampoco las transiciones). Con «reducir movimiento» del sistema pasan a sencillas. Botones para **probar** cada efecto, la presentación, la victoria y la subida de nivel de cada clase.

## 0.35.0 · 11 dic 2026 — Retratos de los enemigos

**Combate**
- **Cada enemigo tiene cara**: en el orden de turnos su bolita lleva un **retrato pintado** (estilo de fantasía oscura) en vez del icono. Lo ven el DM, los jugadores, la vista para la tele y la lista de objetivos al atacar.
- **Versión herida**: cuando un enemigo queda **ensangrentado** (o cae), su retrato cambia por el mismo con heridas, sangre y la ropa rota.
- **Se pone solo**: al meter enemigos en el combate (del bestiario, de tus personajes o de un encuentro) cada uno recibe un retrato que encaja con lo que es («Bandido orco», «Esqueleto», «Lobo»…) y **sin repetir**: tres goblins, tres caras distintas.

**DM**
- **Biblioteca de 748 retratos**: 9 razas (humanos, elfos, drows, enanos, medianos, gnomos, orcos, tieflings y dracónidos) con hasta 10 papeles cada una (guerrero, caballero, bárbaro, bandido, explorador, mago, sectario, sacerdote, druida y bardo), y 20 grupos de criaturas: goblins, hobgoblins, osgos, kobolds, gnolls, hombres lagarto, sahuagin, licántropos, no muertos, bestias, gigantes, infernales, dragones, monstruos, aberraciones, elementales, constructos, feéricos y cienos. Incluye a **Boblin**, el goblin de la olla.
- **Elegir o cambiar el retrato**: toca un enemigo del combate → **Elegir / Cambiar**. Pestañas **Sugeridos**, **Biblioteca** (por raza y papel o por tipo de criatura, con filtro hombres/mujeres) y **Míos**; **🎲 Uno al azar** y **🎲 Otro parecido**.
- **Sube tus propios retratos**: en «Míos» → **📤 Subir**, encuadra la cara con el zoom y guárdala. Se quedan en tu dispositivo para usarlos cuando quieras; herido se tiñe de rojo.
- **También en lo preparado**: en **Personajes** cada aliado o enemigo puede llevar su retrato, y en **Encuentros** cada fila tiene su botón 🖼️ (si no eliges ninguno, se pone uno al meterlo en el combate).
- **«Sin color»** en el editor de un combatiente ya quita el color de verdad.

## 0.34.0 · 7 dic 2026 — Herramientas de combate del DM, resumen con la IA del PC y nube en reposo

**Combate (DM)**
- **Ataques de enemigos y aliados**: cada criatura del combate tiene su lista de ataques (los del bestiario, los de sus cajas de ataque y los que añadas). Al «Atacar» eliges cuál y su **tipo de daño** llega a la ficha del jugador, que aplica sola sus resistencias.
- **Ficha rápida de cada combatiente**: toca su icono para ver lo que tiene y **gastar** rasgos, conjuros (gastan espacio), objetos y recursos. En el móvil del jugador se marca como gastado y vuelve con el descanso que toque.
- **Explicación de los estados**: toca un estado (envenenado, ileso, herido, ensangrentado, derrotado…) para ver qué significa, también en la vista para la tele.

**Resumen del combate (📖)**
- Antes de escribirlo pregunta **dónde** fue y el **ambiente**, y la historia ya no lleva números: cuenta la fuerza de cada golpe, los críticos y quién cae.
- **Gratis con la IA del PC del DM**: si el servidor de Windows tiene IA Local (Qwen), escribe el relato él mismo, sin gastar tu clave de Claude. Funciona en casa y en la nube. Claude y «sin IA» siguen disponibles.

**Jugador**
- Los rasgos que se gastan muestran **«Gastado»**: tócalo para marcarlo otra vez como disponible. Se recuperan solos con el descanso.

**Partida en la nube**
- **Nube en reposo para no gastar**: si en 30 minutos nadie está conectado por la nube, el servidor del PC la desconecta. En el panel del DM sale «🌙 en reposo» y el botón **⚡ Despertar la partida en la nube**; también se despierta al crear partida, código o sesión nueva.
- Si tu app ya estaba en la partida y no la encuentra (PC apagado o en reposo), **ya no te saca**: lo vuelve a intentar cada minuto y entras sola cuando el DM la despierta.

**Iconos**
- Todos los emojis de la app se dibujan con la letra pixelada de Di en Di.

## 0.33.0 · 6 dic 2026 — Combate en su pestaña, varios objetivos, estados con explicación y kill count del grupo

**Combate compartido (jugador)**
- **Todo el combate está en la pestaña ⚔️ Combate**: orden de turnos, tus acciones, tu magia y el registro. Al aceptar el combate la app te lleva allí; en Partida queda un aviso con un botón para ir.
- **Varios objetivos a la vez** con conjuros, ataques y curas: cada objetivo tiene su casilla de daño o curación y, en el daño, ✅ impacta · ½ supera la salvación · ❌ falla. Si dejas una casilla vacía se usa la cantidad de arriba.
- **Aliados y enemigos separados** al elegir objetivo. Al curar, los aliados salen primero (también los caídos) y se suma la vida que pongas a cada uno.
- **Ves cómo están los enemigos** (ileso, herido, ensangrentado, caído) sin ver su vida.
- **Tu magia al lanzar**: característica y modificador, ataque de conjuro, CD y espacios que te quedan. El conjuro trae sus dados (con el espacio que uses y tu nivel en los trucos) y su texto de las reglas de 2024. Con los de salvación (Manos ardientes, Risa horrible…) ya no se pide tirada de ataque.
- **Estados con explicación**: pasa el ratón por encima (o tócalo) de Incapacitado, Aturdido, Derribado… para ver qué implica.
- **🗗 Ventanita del registro**: el registro del combate en una ventana pequeña que se queda a la vista en cualquier pestaña.
- **Notas en el registro**: toca el ✏️ de una acción tuya para añadirle una nota que ve todo el grupo (el DM puede anotar cualquiera).

**Iniciativa**
- **Empates por Destreza**: si dos sacan lo mismo va antes quien tiene más Destreza, sea aliado o enemigo (los monstruos sin dato se calculan con su bonificador). También en el combate en solitario (nueva casilla «Destreza» al añadir a alguien).

**Conjuros 2024**
- Se reconocen los nombres del Manual de 2024 (Risa horrible de Tasha, Disco flotante de Tenser…) y las fichas antiguas se ponen al día al abrirlas (nivel, tiempo, alcance, componentes, concentración). La explicación enseña primero las reglas de 2024 y después tus notas.

**DM**
- **Toca la cara de un jugador** (Partida o 📜 en Grupo) para ver su ficha tal como entró en su último combate. Se sube sola al empezar cada combate.
- **Una caja por ataque** en los personajes preparados (Personajes → aliado o enemigo): empiezas con una y añades las que quieras con **＋ Añadir ataque** (o pulsando Intro); la ✕ quita una. En el combate cada ataque sale en su propia línea de las notas. Los personajes antiguos, con los ataques separados por «;», se reparten solos en cajas.

**Imágenes compartidas (DM)**
- En la pestaña **Campaña → 🖼️ Imágenes compartidas** el DM tiene todo lo que ya ha enseñado (o todas sus imágenes), con categorías y buscador: tócala para verla en grande, **🔁 Enseñar otra vez** a los mismos o **👥** para cambiar con quién. Ya no hay que subirla ni buscarla de nuevo.
- Cuando el DM vuelve a enseñar una imagen, a los jugadores les sale otra vez el aviso aunque ya la tengan en el diario (no se guarda dos veces).

**Kill count del grupo**
- Las bajas se apuntan para todos: un apartado por personaje (cada jugador y los aliados del DM, como Boblin) con su total, en **Partida** y en el **diario**. Al deshacer el turno se quitan. Las de enemigos ocultos solo las ve el DM.

## 0.32.0 · 24 nov 2026 — Tiradas del DM, inspiración, tablón de la campaña y tienda

**Tiradas**
- **El DM pide una tirada** (Partida o Combate → 🎲 Tiradas): salvación, habilidad o característica, con CD si quiere, una frase de lo que pasa y a todos o solo a algunos. Atajos para Percepción, Perspicacia, Sigilo, Investigación y las salvaciones más habituales.
- Al jugador le sale un aviso con su bonificador y si tiene ventaja o desventaja (p. ej. Sentido del peligro del bárbaro). Elige **🎲 Tira la app** o escribe lo que ha sacado en **su dado**; se le suma su bonificador. Puede dejarla para más tarde.
- El DM ve quién supera la CD (✅/❌), quién falta y el desglose de cada tirada. Se cierra sola cuando han respondido todos.
- **Tiradas secretas** 🤫: la app del jugador la tira sola sin enseñarle nada y solo el DM ve el resultado.
- **Tus dados** (DM): d4…d100 o cualquier expresión («2d6+3»), a la vista o **detrás de la pantalla**.
- **📜 Registro de tiradas** en Partida: las que pide el DM, las suyas a la vista y las del combate compartido.

**Inspiración heroica**
- El DM la da con el botón **✨** de cada jugador (Partida y Grupo). Llega a la ficha aunque el jugador esté desconectado; si ya la tiene, el botón lo dice.

**Campaña** (pestaña nueva del DM)
- **🗺️ Misiones** (en curso, cumplida o fallida, quién la encarga) y **👥 Personajes no jugadores** (actitud, dónde se les encuentra y un retrato de tus imágenes), cada uno con **notas secretas** que solo ve el DM. Los jugadores ven en Partida el **tablón de la campaña** con lo que marques como visible.
- **📖 En la sesión anterior…**: el DM prepara un resumen de la última sesión (combates y bajas, botín, crónicas, PNJ y misiones), como lista sin IA o como relato con Claude, lo revisa y lo comparte. A cada jugador le sale en grande al entrar y se guarda en su grimorio. Nunca cuenta lo oculto.

**Tienda**
- En **💰 Tesoro → 🏪 Tienda** el DM pone objetos del catálogo o propios con precio y existencias y la abre o la cierra. Los jugadores compran en Partida: se comprueba que les llega el dinero, el objeto va a su ficha y se les cobra al llegar. Las compras quedan en el registro de entregas.

## 0.31.1 · 23 nov 2026 — Cerrar la partida saca a todos

**Partida**
- **Al cerrar la partida salen todos los jugadores.** Antes de sacarlos, cada app guarda la ficha en su dispositivo (con las entregas, crónicas e imágenes pendientes) y se la manda al PC del DM. En el PC quedan todas juntas en `di-en-di-fichas/partida cerrada <fecha>.json`. Si un móvil no contesta en 8 s, sale igual.
- Sus personajes dejan el combate. Ya no hay casilla «Sacar también a los jugadores».

## 0.31.0 · 23 nov 2026 — Partida en casa o en la nube, solo con el código

**Partida**
- **Las partidas se crean solo en «Di en Di - Servidor» (el PC del DM).** Al pulsar **🎲 Crear partida** eliges:
  - **🏠 En casa**: todos en la misma Wi-Fi que el PC, sin Internet. El código (8 letras) lleva dentro la dirección del PC y la app la encuentra sola.
  - **🌍 En la nube**: cada uno desde donde quiera. El PC se conecta solo con la nube; si su entrada caduca, pide otra sin decir nada.
- **Los jugadores solo escriben el código.** Fuera «Otro servidor», «Soy el DM», las direcciones de «Invitar jugadores», la clave de la nube y «Mis partidas».
- **Sin Tailscale ni ngrok**: el servidor ya no publica nada en Internet por su cuenta, y la ventana negra solo enseña lo necesario.
- Si una partida en casa no aparece, la app explica por qué (otra Wi-Fi o abierta desde la web en lugar de la app).

## 0.30.0 · 23 nov 2026 — Partidas desde la app, cobrar, garabatos en los mapas y emojis medievales

**Partida**
- **El DM crea la partida desde la app con un botón** (Partida → 🎲 Soy el DM → Crear partida), en Android, Windows o el navegador: se crea en la nube y los jugadores entran solo con el código. Sin clave ni PC. «Mis partidas» guarda las tuyas para volver a entrar.
- Las partidas creadas desde la app **se borran de la nube tras 5 días sin uso**, pero el dispositivo del DM guarda una copia y las **restaura** con un toque (código nuevo, todo lo preparado intacto).
- **El servidor del PC se enlaza solo con la nube** al crear la partida: el código sirve desde cualquier sitio sin copiar ninguna clave.
- **👋 Sacar a un jugador** de la partida desde la lista de la party (sale también del combate).
- En la lista de la party, **la cara del personaje** en lugar de la bola verde (borde verde si está conectado, gris si no).

**Tesoro**
- **💸 Cobrar al jugador**: al darle algo, el DM puede quitarle el valor que diga de sus monedas (con cambio; si no le llega, se le avisa). También sin darle nada.
- **Lo que recibes va a su sitio**: munición y consumibles a «Munición y consumibles» (sumando a lo que tengas); armas, armaduras y escudos, aunque estén escritos a mano, quedan listos para equipar con un botón 🛡️ Equipar en el aviso.
- Entre compañeros también se pueden pasar **munición y consumibles**.
- En una partida, los objetos los da el DM: el jugador ya no los crea ni los edita (sí equiparlos, cambiar la cantidad, darlos o borrarlos).

**Imágenes**
- **Categorías**: el DM las marca como mapas, personajes, lugares, pistas, objetos u otros, y el jugador las filtra en Partida y en el grimorio.
- El aviso de imagen nueva tiene **✕ para salir** y **🔍 Ver en grande** con zoom, aunque el mapa sea enorme.
- **✒️ Pluma**: garabatea encima de un mapa en negro, verde o azul, como en un mapa de papel. Solo lo ves tú y se guarda en tu dispositivo.

**Aspecto**
- **Emojis propios de estilo medieval** en toda la app: pixel art de grimorio iluminado hecho con la IA local, con objetos de época (el guardado es un cofre con candado, la papelera un cubo de madera con una piel de plátano…).

## 0.29.0 · 18 nov 2026 — El diario se convierte en grimorio

- **El diario es ahora un grimorio**, con el aspecto de un libro antiguo: tapas de cuero con filete dorado, páginas de pergamino, letras capitulares y el botón 📖 para abrirlo.
- **Índice con capítulos**: Compartido conmigo, Nombres, Lugares, Misiones, Objetos, Crónicas y los que crees, numerados como en un libro, con cuántas notas tiene cada uno y los títulos de las últimas. Toca un capítulo o el título de una nota para ir directo a ella.
- **Dentro de cada capítulo se lee todo**: título, fecha y contenido de cada nota a la vista (y la imagen, si la tiene), sin tener que abrirlas una por una. En el móvil la letra es algo más pequeña para que quepa.
- **⛶ Más grande**: el grimorio ocupa toda la pantalla. En el PC o la tablet en horizontal se abre como un libro, con el índice a la izquierda y el capítulo a la derecha. Se acuerda del tamaño que elegiste.
- **🤝 Compartido conmigo está siempre** (también en las fichas antiguas, y no se puede borrar) y separa lo que el DM te ha mandado **🔒 solo a ti** de lo que es **👥 para todo el grupo**: cartas, mapas e imágenes, crónicas, informes de combate y entregas.
- **El DM puede escribir notas a un jugador, a varios o a todo el grupo** (Partida → ✉️ Notas para los jugadores): una carta, una pista o un secreto que llega al grimorio de quien la recibe, aunque ahora no esté conectado. Las privadas no salen en el registro que ven los demás.
- Escribir una nota, grabar la sesión, el kill count y exportar a Markdown o PDF siguen en el grimorio: en el índice, o dentro de cada capítulo para ese capítulo.

## 0.28.0 · 18 nov 2026 — La partida del PC del DM, con el código desde cualquier sitio

- **El código del servidor de tu PC ya sirve en la nube.** Si llevas la partida con «Di en Di - Servidor.exe», en la pestaña Partida pones **una vez** la clave del DM de tu servidor de la nube (🌐 Partida en la nube). Desde entonces, al pulsar **🎲 Crear partida** el PC se enlaza con la nube y los jugadores entran **solo con el código**, desde cualquier sitio (otra casa, datos del móvil), sin escribir ninguna dirección.
- La partida sigue entera en tu PC (lugares, personajes, imágenes, registro, fichas sincronizadas): la nube solo hace de puerta. Los mapas compartidos llegan a los jugadores igual que antes.
- La tarjeta dice si está **🌐 enlazada**, enlazándose, si la clave no es buena o si no llega a la nube (entonces el código sirve en tu Wi-Fi, como antes). En «📨 Invitar jugadores» aparece el enlace de la nube.
- Si la nube corta la conexión (lo hace cada hora) el PC se vuelve a enlazar solo y los jugadores vuelven a entrar sin hacer nada.
- La pantalla Partida del jugador ya no muestra los apartados del DM («Prepara el botín» y «Monta el servidor»). Los botines se preparan sin conexión en la pantalla del DM (su enlace /dm), antes de entrar; ya dentro, en Tesoro → Botines preparados.
- Al cerrar la partida, el enlace se mantiene mientras quede algún jugador conectado por la nube y 10 minutos más; luego se corta (la nube no gasta).

## 0.27.0 · 18 nov 2026 — Crear la partida con un código y listas del DM en Excel

**Partida**
- **El DM prepara la sesión a solas y luego crea la partida.** Una partida nueva empieza cerrada: nadie puede unirse mientras preparas lugares, personajes, tesoro e imágenes. **🎲 Crear partida** genera el código (en grande, se copia al tocarlo). Luego puedes **🔁 cambiar el código** o **🔒 cerrar la partida**; la próxima sesión la vuelves a crear con un código nuevo y todo lo preparado sigue ahí. Las partidas que ya teníais siguen abiertas como estaban.
- **Unirse solo con el código.** En la app basta escribir el código del DM: busca la partida en el servidor de la nube o en el último que usaste, y te quedas en la app (no se abre el navegador; en el navegador, en la misma pestaña). La dirección solo hace falta, una vez, si el DM usa su propio servidor en casa («Otro servidor»).
- Si intentas entrar antes de que el DM cree la partida, la app te lo explica en vez de decir que el código está mal.
- El informe del combate ya no termina con el turno que empezó justo antes de acabar.

**🤝 Compartido conmigo (jugador)**
- Todo lo que el DM te comparte queda en tu diario, en la carpeta **🤝 Compartido conmigo**, en tu dispositivo y **aunque la partida haya terminado o el DM la cierre**: los **mapas e imágenes** (enteros, a su resolución original; en la nota va una miniatura), las **crónicas**, el **informe de cada combate** (se guarda solo al terminar) y **lo que te dan** (el DM u otro jugador).
- En **Partida**, también sin conexión, el apartado «🤝 Compartido conmigo» resume lo que tienes, con las miniaturas de los mapas y un botón para abrirlo en el diario.
- Las imágenes se ven a pantalla completa con **🔍 zoom** para leer los mapas y **⬇️ Guardar** para tenerlas como archivo.
- Si el DM cierra la partida te avisa («🔒 El DM ha cerrado la partida») y te recuerda dónde está lo compartido. Al volver a unirte con otro código ya no te vuelven a saltar las imágenes que ya viste.
- Arreglado: al exportar el diario a Markdown o PDF se perdían las imágenes del DM.

**Listas del DM**
- **📊 Listas en Excel** (un .xlsx de verdad) y **📝 Listas en Markdown**: personajes preparados, lugares y encuentros, **tesoro de cada enemigo** y **de cada grupo** con su valor en oro, botín pendiente, entregas y registro. La pestaña «Encuentros» se vuelve a importar.
- **📤 Exportar a Excel** de los encuentros ya es un .xlsx (antes, CSV).
- La **copia de la campaña** puede llevar las **fichas completas de tus PNJ** (las fichas de tu app) y al restaurarla vuelven.
- **Ficha en Excel o Markdown**: 📄 Exportar en la hoja ofrece Excel, Markdown y el PDF oficial; sirve para cualquier ficha, también la de un PNJ.

## 0.26.1 · 17 nov 2026 — Sesión nueva y cambiar el código de la partida

- **🔁 Sesión y código de la partida** (DM, pestaña Partida): **cambiar el código** (quien ya está dentro sigue conectado; los nuevos necesitan el código nuevo) o **empezar una sesión nueva**: código nuevo, sin combate y, si quieres, sin jugadores (vuelven a unirse con el código nuevo) y sin el registro de combates. Se conservan los lugares y encuentros, personajes preparados, imágenes, crónicas, entregas y el botín pendiente.
- Al jugador que sale por una sesión nueva le llega un aviso para que pida el código nuevo; su ficha no cambia.
- Quien ya estaba en la partida se reconecta aunque el DM haya cambiado el código.

## 0.26.0 · 17 nov 2026 — Ficha en PDF oficial, notas en Markdown o PDF e iconos de goblin

**Exportar**
- **📄 Exportar PDF** en la hoja: rellena la **hoja de personaje oficial de 2024** con todo (características, salvaciones y habilidades con su competencia, ataques, rasgos, especie, dotes, conjuros preparados, espacios, equipo, monedas…). La hoja oficial la eliges tú una vez y se guarda solo en tu dispositivo.
- **Notas en Markdown o PDF** desde el diario: todas o las de una categoría, ordenadas por categoría y fecha, con las imágenes del DM.
- El archivo de guardado apunta la **versión de la app** que lo creó y avisa si lo abres en una versión más antigua.

**Combate**
- El aviso de «¡Comienza un encuentro!» trae una **frase de batalla al azar** (75 frases).
- Al preparar un combate ya se puede dejar el nombre vacío.

**Iconos**
- Vuelve el **goblin** como icono de la app, ahora al estilo de 0.24 (marco dorado y luna roja).
- El **portal del DM** tiene su propio icono: el goblin tras una pantalla de master. Se ve en el enlace `/dm` del navegador, en la barra del modo DM y en «Di en Di - Servidor.exe».

## 0.25.0 · 17 nov 2026 — Preparar y lanzar el combate, antesala y botín de los enemigos

**Enlaces**
- **Enlace propio del DM** (`…/dm`): solo pide la clave del DM y la recuerda. El de los jugadores sigue siendo `…/?join=CÓDIGO` y no da acceso a la pantalla del DM. El tuyo está en Partida → Invitar jugadores → 🔑 Tu enlace de DM.

**El DM prepara el combate**
- **🛠️ Preparar combate** a solas: los jugadores no ven nada hasta que pulsas **🚀 Lanzar combate**. Le pones nombre («Taberna Malandra»), eliges de tus listas cuántos de cada enemigo entran, añades del bestiario y ajustas a cualquiera.
- **Encuentros y lugares**: listas con los enemigos posibles de cada sitio, **importadas de Excel** (.xlsx, una pestaña por lugar), de CSV o **pegadas** desde la hoja de cálculo, con plantilla de ejemplo y exportación a Excel.
- Cada enemigo puede **llevar monedas y objetos**. Al terminar el combate pasan al **💰 botín pendiente**, que repartes entre los jugadores que elijas con vista previa.

**Los jugadores**
- Al lanzar el combate llega un **aviso pequeño, «¡Comienza un encuentro!»**, que hay que aceptar. Después, la **antesala**: tu estado (vida, CA, equipo, espacios, recursos; solo lo ves tú), tu iniciativa y **✅ ¡Listo!**. El combate empieza cuando están listos todos los jugadores (el DM ya no tiene que marcar «Listo»).
- En el combate, **de los enemigos solo sabes qué son** y si han caído (el DM puede mostrar la vida de uno). De tus compañeros, su estado.
- **Cartel «¡Tu turno!»** arriba (y vibración) cuando te toca, estés en la pestaña que estés.
- Al terminar, **vuelves solo a tu ficha** con el **informe del combate** ordenado por rondas, con el daño y las bajas de cada uno: guardarlo en el diario, descargarlo o copiarlo. Sigues conectado a la partida.

**Dar oro y objetos (DM)**
- En Tesoro puedes elegir **varios jugadores o todos**, y dar **lo mismo a cada uno** o **repartirlo entre ellos**, viendo antes lo que recibe cada uno. Botón 🎁 en cada jugador de la pestaña Grupo.

## 0.24.0 · 16 nov 2026 — Fondos nuevos, ocho paletas, fondos de batalla e iconos

**Aspecto**
- **Fondos nuevos** pintados con IA local al estilo de una portada de fantasía de los 90. Tres estilos en Ajustes → Estilo visual: **Pixel** (pixel art detallado, el de por defecto), **Retro 16-bit** (pixel gordo e interfaz cuadrada) y **Pintado** (óleo y aerógrafo, con títulos en letra de portada de libro).
- **Ocho paletas de color** (antes cuatro): Básico, Verdoso, Grises, Azules y las nuevas **Carmesí**, **Arcano**, **Otoño** y **Escarcha**. Cada una tiene su escena, y el selector enseña una miniatura de cada fondo.
- Cada fondo tiene una versión **vertical** para el móvil y otra **horizontal** para Windows, tablets y el móvil girado: ya no se recorta a lo bruto en pantallas anchas.
- **Fondos de batalla**: al empezar un combate el fondo cambia a una de **15 escenas** del momento antes de la lucha (ejércitos al amanecer, la guarida del dragón, un puente en ruinas, el cementerio con niebla, el salón del trono…). En partida compartida **todos ven la misma**, cada uno en su estilo; la transición «¡COMBATE!» la deja asomar entre las barras.
- **Iconos nuevos** en pixel art para la barra inferior (hoja, aspecto, combate, partida, asistente, reglas, ajustes, grupo, personajes y tesoro) y un punto verde o rojo cuando estás conectado o en combate.
- **Icono de la app nuevo**: un d20 carmesí sobre un escudo con espadas bajo la luna roja (Android, Windows y el servidor).

## 0.23.0 · 7 nov 2026 — Turnos de verdad, resumen narrativo y encuentros del DM

**Combate compartido**
- Una vez fijada la iniciativa, **cada jugador solo juega su turno**: ya no puede pasar el turno de otro, solo «Terminar mi turno». Después es **espectador** hasta que le vuelva a tocar. Solo el DM avanza el turno o juega por otra criatura (y juega el turno de los enemigos). El servidor lo comprueba.
- **Todas las acciones de 2024** en tu turno: Atacar (con tus armas o sin armas), Magia (gasta el espacio en tu ficha), Correr, Destrabarse, Esquivar, Ayudar, Esconderse, Influir, Preparar, Buscar, Estudiar, Utilizar, Agarrar, Empujar, Curar, acción adicional, poción, levantarse, interactuar, moverse y hablar, con la economía de acciones a la vista.
- Al atacar eliges **arma y objetivo**, tiras o escribes tu tirada y marcas **✅ Impacta** o **❌ He fallado**. El 20 natural es crítico (dobla los dados). Con Magia, varios objetivos con «mitad si salva», curar o solo efecto.
- **Reacción** fuera de tu turno, una por ronda: ataque de oportunidad, conjuro de reacción u otra.
- El DM puede **cambiar el color** de cada enemigo; los jugadores lo ven en el orden y al elegir objetivo.
- **Pestaña ⚔️ Combate del DM**: orden de turnos y registro a la vez, con el panel para jugar la criatura del turno. Los monstruos del bestiario traen su ataque ya puesto.

**Registro y resumen**
- El registro anota fallos, armas, conjuros, críticos y reacciones.
- **📖 Resumen narrativo** del combate en pasado («Brakka golpeó con fuerza al goblin y lo derrotó…»), sin IA o con Claude, editable. El DM lo comparte y a cada jugador se le guarda en el diario, en la nueva carpeta **🤝 Compartido**. Las criaturas que siguen ocultas no aparecen.
- Las **imágenes** que comparte el DM también se guardan en esa carpeta del diario.

**Para el DM**
- **Encuentros preparados**: listas de enemigos (del bestiario, de tus personajes o a mano) con cantidad, vida, CA, iniciativa, color y **ocultos**, que se cargan en el combate con un toque.
- **Bestiario de casi 100 criaturas**, todas con su ataque habitual; los personajes del DM ahora tienen **ataques**, **equipo**, color y **potencia** (Débil, Normal, Fuerte, Élite).
- **Copia de la campaña**: exporta en un archivo todo lo del DM (personajes, encuentros, entregas, registro, crónicas, imágenes, ajustes, botines y plantillas) y restáuralo en cualquier servidor sin duplicar.
- Los jugadores ya no ven la entrada de un monstruo oculto en el registro aunque el combate haya terminado.

**Estilo**
- **Clásico** ahora tiene fondos en **pixel art detallado** (paleta propia por escena y tramado), en el móvil y en Windows. El **Retro 16-bit** también estrena fondos pixel mejores. Los pósteres pintados siguen disponibles como estilo **Póster**.

## 0.22.2 · 7 nov 2026 — El servidor comprueba que es él quien responde

- En Windows, otro programa (por ejemplo una IA local) puede escuchar solo en `127.0.0.1` en el mismo puerto y «tapar» al servidor sin que el sistema avise; entonces el túnel de Tailscale publicaba ese programa. Ahora el servidor comprueba que quien responde en `127.0.0.1:puerto` es él; si no, se cambia solo de puerto (3001, 3002…). Con `--port` fijo no publica nada en Internet y avisa.
- Tailscale Funnel apunta explícitamente a `http://127.0.0.1:puerto` del servidor.

## 0.22.1 · 7 nov 2026 — Puerto libre automático en el servidor

- Si el puerto 3000 ya lo usa otro programa del PC (por ejemplo una IA local), el servidor busca solo el siguiente libre (3001, 3002…) y publica en Internet **ese** puerto. Así el túnel de Tailscale nunca expone otro programa por error.
- Con `--port` se respeta el puerto pedido; si está ocupado, la ventana avisa de cómo abrirlo con otro y no se cierra de golpe.
- La ventana del servidor muestra el puerto que está usando.

## 0.22.0 · 7 nov 2026 — Partida en Internet, Grupo e imágenes del DM y estilo Retro 16-bit

**Servidor**
- **Publicación automática en Internet** al abrir el servidor, con dirección fija y HTTPS y sin Cloudflare: Tailscale Funnel si está instalado (por defecto) o ngrok con dominio fijo gratuito. La red local sigue funcionando. Configuración en `di-en-di-servidor.json`; explicación y alternativas (DuckDNS, playit.gg, zrok…) en `PUBLICAR.txt`. `--no-publish` para no publicar.
- El código de la partida ya no se ve en `/api/info` sin la clave del DM (importante ahora que el servidor está en Internet).
- **Iconos en Windows**: «Di en Di.exe» con el goblin y «Di en Di - Servidor.exe» con el goblin y un icono de conexión (wifi) en la esquina, con nombre y versión en las propiedades.

**Para el DM**
- Pestaña **👥 Grupo**: estado de cada jugador siempre a la vista (vida, temporales, CA, pasiva, velocidad, oro, dados de golpe, espacios, recursos, condiciones, concentración, inspiración, agotamiento, objetos) y totales del grupo.
- **📨 Invitar jugadores**: enlaces de Internet y de la red local con el código, para copiar.
- **🖼️ Imágenes para la mesa**: arrastrar y soltar, compartir con todos o con algunos, dejar de compartir, renombrar y borrar. Se guardan en el servidor (`di-en-di-imagenes`) y solo las descarga quien puede verlas.
- Los **botines preparados** se ven en Tesoro aunque aún no haya jugadores conectados.

**Para los jugadores**
- **Conexión discreta**: al unirte fuera de combate vuelves a tu ficha; la app solo te interrumpe si el DM hace algo.
- Las **imágenes del DM** llegan como aviso y quedan en Partida → Imágenes del DM. La tele muestra la última compartida.
- El oro, los objetos y los recursos de los compañeros son privados (solo los ve el DM).

**Estilo visual**
- Nuevo estilo **Retro 16-bit** (Ajustes → Estilo visual), sin quitar el **Clásico**: fondos pixel art con las mismas escenas, transiciones de RPG clásico para combate y subida de nivel, botones más cuadrados e icono pixel. Botones para probar las transiciones.
- Herramientas para tu IA local: `scripts/retro/comfy_generar.py` (genera todas las imágenes en ComfyUI con FLUX + LoRAs de pixel art o de fantasía 80-90) e `import-ai-art.cjs` (las pixela e incorpora). Guía en `docs/arte-retro/LEEME.md`.

## 0.21.1 · 6 nov 2026 — Monedas explicadas

- En el recuadro **Monedas**, cada casilla lleva su nombre (cobre, plata, electro, oro, platino) y al tocar la abreviatura (PC, PP, PE, PO, PPT) o «ℹ️ ¿Qué vale cada moneda?» se abre la explicación: qué es cada pieza, cuánto vale, ejemplos de lo que se compra con ella (una antorcha 1 pc, raciones 5 pp, espada larga 15 po…), la tabla de equivalencias y el peso (50 monedas = 1 libra).
- **Cambiar monedas** sin comisión (p. ej. 200 pc → 2 po), solo cuando sale exacto.
- Junto al total en oro se muestra cuánto pesan tus monedas.
- En Reglas, nueva entrada «Monedas y dinero».

## 0.21.0 · 6 nov 2026 — Vida máxima temporal, todo explicado y reglas de armas

**Vida máxima temporal**
- Tocando la vida → «Vida máxima temporal»: sube (Ayuda nivel 2/3/4, Banquete de héroes 2d10) o baja (Drenaje de vida y otros daños necróticos) los PG máximos, con su origen y duración (hasta descanso largo o hasta que lo quites). Ayuda sube también los PG actuales; si el máximo llega a 0, mueres (reglas 2024).
- El máximo de la barra de vida sale en verde o rojo cuando está cambiado.

**Cada modificador explicado**
- Al tocar PG máximos, velocidad, bonificador de competencia, percepción pasiva, CD y ataque de conjuros o un arma se ve cada sumando con su origen: característica (y el objeto que la cambia), competencia, rasgos ✦, objetos + azul, efectos ✨ (Bendición, Perdición… que se tiran aparte) y agotamiento.
- Salvaciones, habilidades e iniciativa muestran también los dados de efectos y el agotamiento.
- Percepción pasiva con ventaja (+5) o desventaja (−5) según las reglas 2024.

**Reglas**
- **Armas**: las 38 armas de 2024 con daño, propiedades, maestría, si permiten **ataques no letales** (solo cuerpo a cuerpo), dos armas, bajo el agua y límites; con tu ficha, si tienes competencia y si tendrías desventaja por ser Pesada. Ataque sin armas y armas improvisadas.
- **Puedes / no puedes**: qué cabe en el turno, un espacio de conjuro por turno, conjuros con armadura sin entrenamiento, componentes, ataques de oportunidad, moverse entre criaturas, esconderse, ataques en situaciones especiales, objetos y armaduras, saltos, respiración, caídas, descansos, visión y sorpresa.
- **Propiedades de armas** explicadas una a una.

## 0.20.0 · 6 nov 2026 — Equipo, intercambios y archivo de guardado

**Equipar objetos**
- En **Objetos**, toca un objeto y pulsa **🛡️ Equipar**: armaduras (CA según tipo y DES, requisito de Fuerza, desventaja en Sigilo, desventaja sin entrenamiento), escudos, capa y anillo de protección, piedra de la suerte, brazales de defensa, guanteletes de poder de ogro, diadema del intelecto, amuleto de salud (sube los PG)… Los que requieren sintonización solo funcionan sintonizados.
- Lo que cambia un objeto se marca con un **+ azul** en CA, características, salvaciones, habilidades, velocidad, PG y ataques, con el objeto que lo da.
- Al equipar un arma se crea su fila de ataque (daño, tipo, alcance y maestría); las **armas +1/+2/+3** suman a la fila que elijas.
- **⚙️ Efectos al equipar** en la plantilla de objetos (también para el DM): armadura base, CA, salvaciones, pruebas, característica fija o sumada, velocidad, ataque y daño. Nuevas armaduras en el catálogo (acolchada, pieles, escamas, semiplacas, anillas, bandas) y armadura +1/+2.

**Dotes y rasgos con números**
- Se suman solos (con un + dorado): **Duro** (+2 PG por nivel), **Dureza enana** (+1 PG por nivel), **Veloz** (+10 pies), estilo **Defensa** (+1 CA con armadura), **Tiro con arco** (+2 a distancia) y Maestro en armaduras intermedias. Si ya estaban sumados a mano, se desmarcan tocando el + de los PG o la velocidad.

**Partida**
- **La vida de los compañeros está oculta por defecto**: cada jugador ve su vida y, de los demás, solo su estado. El DM puede mostrarla con una casilla.
- **Intercambio entre jugadores**, dentro o fuera de combate: «🤝 Dar a un compañero» quita monedas u objetos de tu ficha y los suma a la del otro (aunque esté desconectado). El DM lo ve en su registro.
- **Botines preparados del DM**: se preparan sin conexión (Partida → Prepara el botín) y luego se usan en Tesoro con un toque; también «💾 Guardar para luego».

**Notas y guardado**
- Al escribir una nota eliges su **categoría** o creas una nueva; los diálogos para crear y renombrar ya no usan las ventanas del navegador (que no funcionaban en Android).
- El borrador de la nota se guarda en el dispositivo aunque se cierre la app.
- **Archivo de guardado multiplataforma**: el mismo `.json` en Android, Windows y el navegador, con fichas, notas y categorías, historial, plantillas de objetos y botines. Botón **💾 Guardar archivo** también en el diario.

**Arreglos**
- **Pantalla en negro al entrar en combate en Android**: la transición «¡COMBATE!» ya no usa el desenfoque que fallaba en algunos móviles, y se cierra sola en 4 segundos como mucho.
- Si una pantalla falla, ahora se muestra el error con un botón para volver y otro para copiarlo, en vez de quedarse en negro.
- Todos los «¿Seguro?» usan el diálogo propio de la app.

## 0.19.0 · 4 nov 2026 — Bonificadores de clase, especie y dotes

**Habilidades, salvaciones e iniciativa con las reglas 2024**
- Además de competencia o pericia, se suman solos los rasgos de tu clase, subclase, especie y dotes (marcados con ✦ en la hoja):
  - **Clérigo Taumaturgo**: + SAB (mín. +1) a Arcanos y Religión. **Druida Mago**: + SAB a Arcanos y Naturaleza.
  - **Bardo 2** Aprendiz de todo: + mitad de la competencia en habilidades sin competencia.
  - **Paladín 6** Aura de protección: + CAR a las salvaciones. **Monje 14** y **pícaro 15**: competencia en salvaciones.
  - **Errante feérico**: + SAB a las pruebas de Carisma. **Acechador en la penumbra**: + SAB a la iniciativa. Dote **Alerta**: + competencia a la iniciativa.
  - **Ventaja**: Sentido del peligro (bárbaro 2), Instinto salvaje (bárbaro 7), Atleta excepcional (Campeón), Asesinar (Asesino), Astucia gnoma, Conocimiento primigenio en Furia.
  - Al tirar: **Talento fiable** (pícaro 7: un 9 o menos cuenta como 10), **Suerte del mediano** (repite los 1) y **Poder indomable** (bárbaro 18).
  - Recordatorios de lo que depende de la situación: Valiente, Linaje feérico, Resistencia enana, Constitución poderosa, Mente táctica, Indomable, Afortunado, Lanzador de guerra, Mente sobrenatural, Presagio, Mareas del caos…
- Al tocar una habilidad, salvación, característica o la iniciativa se ve el cálculo completo. Cada regla se puede **desmarcar**, y **＋ Añadir otro bonificador** suma un número y/o el modificador de una característica (p. ej. «+ SAB») con una nota.
- Las pruebas de característica sin habilidad y la iniciativa (también en la partida compartida) usan estos bonificadores.
- La especie se reconoce también en femenino («Enana», «Alta elfa», «Mediana»…).

## 0.18.0 · 3 nov 2026 — Tesoro: el DM reparte oro y objetos

**Para el DM (pestaña 💰 Tesoro)**
- **Dar oro y objetos a un jugador concreto**: monedas (ppt, po, pe, pp, pc) con atajos +10/+25/+50/+100/+250 po, objetos y una nota.
- **Catálogo** con los objetos más comunes: pociones de curación (todas), pociones y pergaminos de conjuro, armas, escudos y munición +1/+2/+3, bolsa de contención, capas, anillos, botas, varitas, piedras de mensaje, gemas y objetos de arte, armas, armaduras y equipo con los precios del Player’s Handbook 2024. Buscador en español e inglés y filtro por rareza.
- **Plantilla para crear objetos**: nombre, rareza, tipo, valor, peso, cantidad, sintonización y descripción, con el precio orientativo de la DMG 2024 por rareza (consumibles a mitad). Se pueden guardar en **Mis plantillas** para reutilizarlos.
- **Registro de entregas** guardado en el servidor: qué se dio, a quién y cuándo, si ya está en su ficha o pendiente (lo pendiente se puede anular) y el total por jugador (monedas, objetos y valor aproximado en oro).

**Para los jugadores**
- Lo que da el DM llega solo a la ficha con un aviso: **las monedas se suman al total** y los objetos aparecen en la nueva lista **Objetos** del recuadro Equipo. Si estabas desconectado, te llega al volver; nunca se suma dos veces.
- **Objetos** en la hoja: rareza con color, cantidad, valor, descripción, editar y borrar, y **sintonizarse** (máximo 3, reglas 2024). También se pueden añadir desde el catálogo o la plantilla sin estar en una partida.
- Valor total de tus monedas en oro bajo el recuadro Monedas.
- En **Partida**, «Lo que te ha dado el DM».

## 0.17.0 · 3 nov 2026 — Todos los conjuros, rasgos según la clase y mejor importación

**Conjuros**
- **Base completa**: los 339 conjuros del SRD 5.2 y los del Player’s Handbook 2024 que no están en él (castigos, Hex, Armadura de Agathys, invocaciones de criaturas…): 392 en total, con las listas de cada clase. Nombre y resumen en español; en inglés, el texto oficial del SRD.
- Cada clase tiene todos sus trucos de 2024 (bardo 13, clérigo 9, druida 13, hechicero 20, brujo 11, mago 20).

**Rasgos de clase**
- **Al cambiar de clase** (o quitar una de la multiclase) se quitan solos los rasgos y conjuros que ya no te corresponden, con un aviso de lo que se ha quitado. Lo escrito a mano que la app no reconoce se conserva.
- **Límites con contador**: Estilo de combate, Invocaciones, Metamagia, opciones de clase, Subclase y Dotes («1/2»), en la hoja y en «Disponibles», que ya no deja pasar del máximo.

**Subir de nivel**
- Botón **ℹ️** en cada apartado y en cada rasgo nuevo que explica la regla: de dónde salen los PG, por qué ganas ese rasgo, las mejoras de característica, la subclase, los estilos, la metamagia, las invocaciones y los conjuros nuevos.

**Importar fichas**
- Texto y Word: nombre sin etiqueta («Ficha de Thalia»), subclase entre paréntesis, especie en la línea de clase, salvaciones y habilidades sin «:», **armas** («Hacha de batalla +6, 1d8+3 cortante»), **conjuros por nivel con sus espacios**, rasgos y **monedas**.
- PDF con texto (Word, D&D Beyond…): se lee directamente sin OCR.
- PDF rellenable de 2014: clase y subclase, competencias deducidas de los bonificadores y conjuros.
- Fotos: la imagen se amplía y se le sube el contraste antes del OCR, se toleran letras mal leídas en los títulos y se leen mejor el nombre, la clase, el dado de golpe y la tabla de armas.

**Ajustes**
- Interruptor **🎨 Editor de aspecto (experimental)** para mostrar la pestaña oculta.

## 0.16.1 · 3 nov 2026 — Trucos de 2024 y editor de aspecto oculto

- **Trucos de 2024 que faltaban**: Elementalismo, Resistencia, Destello estelar, Látigo de espinas y Palmada atronadora (druida), Estallido hechicero, Astilla mental, Toque de difuntos, Impacto certero, Protección contra armas, Amistad, Luces danzantes y Palabra radiante, cada uno en las listas de sus clases. Con esto, cada clase ya tiene todos sus trucos de 2024 en «Disponibles».
- El **editor de aspecto** (pestaña 🎨 Aspecto) queda **oculto** mientras se rehace; el código se conserva. Los retratos que ya hubieras puesto en la hoja se mantienen y puedes seguir subiendo una imagen propia.

## 0.16.0 · 3 nov 2026 — Pósteres de fantasía oscura, retrato de busto y límite de conjuros

**Conjuros**
- **Límite de trucos y conjuros preparados** según las tablas de clase de 2024 (también multiclase, caballero arcano y embaucador arcano, y opciones que dan trucos extra como Taumaturgo o Guerrero bendito). Debajo de la tabla: «Trucos 3/3 · Preparados 4/6». En «Disponibles» no se puede pasar del máximo y la hoja avisa si ya tenías de más. Los de la especie y los marcados como «siempre preparado» no cuentan.
- **Icono de usos** en cada conjuro: ♾️ a voluntad, ✨ espacios que te quedan de su nivel con 🌙 (descanso largo) o ⛺ (descanso corto, brujo), 1×🌙 para los de la especie; en rojo si no te quedan espacios.

**Hoja**
- Los textos largos (atributos de especie, dotes, equipo, historia, idiomas…) tienen un botón **⤢** para abrirlos **a pantalla completa**.
- En móviles estrechos se oculta la columna «Tiempo» de los conjuros para que el nombre se lea entero.

**Fondos**
- Adiós al pixel: cada paleta tiene ahora un **póster de fantasía oscura de los 90** pintado de antemano (sin títulos): ocaso de sangre con la torre del nigromante, ruinas del bosque con un druida, la puerta de los reyes enanos y el abismo estelar con su catedral. Hay cuatro más (mar del kraken, mazmorra, ciudadela del desierto y cripta) para el retrato.

**Personaje**
- Nuevo estilo de **fantasía oscura**: línea fina, luz lateral cálida, sombras profundas, textura pintada y grano, con uno de los pósteres de fondo.
- **El retrato de la hoja es solo el busto** (cabeza, hombros y pecho); en el editor se sigue viendo el cuerpo entero.
- Se quita el «toque pixel».

## 0.15.0 · 3 nov 2026 — Retrato de cuerpo entero estilo años 70 y conjuros futuros

**Editor de aspecto**
- Nuevo **retrato de cuerpo entero** al estilo de las ilustraciones de fantasía de los 70 (tinta marrón, colores planos con sombra, cielos por bandas, soles a rayas), con un **toque pixel** leve que se puede quitar o marcar más.
- **10 rostros**, **10 complexiones**, **10 peinados**, 6 barbas y **10 ropajes por clase** (120 en total), cada uno con su arma y su tocado.
- Colores cambiables: piel o escamas, ojos, pelo y tres colores del ropaje (principal, capa y pantalón, detalles), con muestras y un selector libre.
- 8 fondos: atardecer, castillo, bosque, lunas gemelas, mar, mazmorra, desierto y cosmos.
- Rasgos de especie: orejas puntiagudas, cuernos, colmillos, cabeza de dragón y aureola; los pequeños se ven más bajos.
- «Usar como retrato» pone la ilustración en la hoja y **su cara** en la barra de arriba.

**Conjuros disponibles**
- Salen también los que hayas quitado de la hoja, y con «Ver también los que conseguirás al subir de nivel» aparecen los de niveles más altos con 🔒 y el nivel de clase al que se desbloquean (lanzadores completos, medios, brujo y caballero arcano o embaucador arcano). La lista crece sola al subir de nivel.

**Estilo**
- **Fondos de la app al estilo de los 70**: atardecer con castillo de agujas y cipreses (Básico), bosque de árboles-seta con torre del mago (Verdoso), cordillera nevada con aurora y ciudadela (Grises) y mar nocturno con faro y velero (Azules).

## 0.14.2 · 2 nov 2026 — Conjuros y rasgos disponibles sin escribir

- Botón **📖 Disponibles** en «Trucos y conjuros preparados»: lista todos los conjuros que puedes tener según tus clases (y multiclase), tu nivel, tu subclase y tu especie o linaje, con filtro por nivel y por nombre. Toca uno para leerlo y **+ Añadir** para ponerlo en la hoja; los que ya tienes salen marcados.
- El mismo botón en «Rasgos de clase»: rasgos de tus clases hasta tu nivel, opciones a elegir (estilos de combate, invocaciones, metamagia…), subclases, rasgos de especie y dotes, agrupados por origen.

## 0.14.1 · 2 nov 2026 — Actualizar sin desinstalar

- Los APK se firman ahora siempre con la misma clave: a partir de esta versión, las siguientes se **instalan encima** sin desinstalar y sin perder los datos (esta todavía necesita desinstalar la anterior una última vez).
- Cada APK tiene un número de versión mayor que el anterior, para que Android lo acepte como actualización.
- **Ajustes → Acerca de** muestra la versión, el commit y la fecha de compilación, para comprobar qué versión tienes instalada.

## 0.14.0 · 2 nov 2026 — Origen al crear el personaje, editor de aspecto y paisajes nuevos

**Creación del personaje (nivel 1)**
- Botón **🎓 Origen y habilidades** en la hoja (resaltado a nivel 1): eliges el **trasfondo** (16 de las reglas 2024, con sus habilidades, herramienta, dote de origen y características) y solo ves las **habilidades que puedes escoger** según tu clase, en el número correcto, más las de tu especie (elfo y humano), la dote *Habilidoso*, la pericia del pícaro, el estilo de combate del guerrero y las órdenes del clérigo y del druida.
- **Conflictos**: si una habilidad ya te la da otra fuente aparece tachada con el motivo y tienes que elegir otra; las duplicadas se marcan en rojo en «⚠️ Conflictos».
- El trasfondo de la cabecera es ahora un selector (o texto libre).

**Editor de aspecto (pestaña 🎨 Aspecto)**
- Piel o escamas, ojos, orejas, cuernos, colmillos, hocico, aureola, cicatriz, parche, pintura de guerra, pecas, peinado y color, barba, ropa y color, tocado y fondo.
- Genera un **retrato pixel art** al momento; empieza según tu especie y tiene 🎲 Aleatorio.
- **Usar como retrato** lo pone en la hoja y arriba junto al nombre.
- Datos físicos (edad, altura, peso, ojos, pelo, piel) y descripción libre; salen en el recuadro «Aspecto» de la hoja.

**Hoja**
- **Papelera** en cada rasgo, arma y conjuro, con el aviso «¿Seguro que quieres borrar…?» (también al borrar munición y desde las ventanas de edición).
- **Munición y consumibles**: la lista se ve limpia; con **✏️ Editar** sumas, restas, añades y borras, y **✓ Listo** lo guarda y cierra.

**Ajustes**
- **📖 Manual**: la guía ilustrada se abre dentro de la app, también sin internet.

**Estilo**
- **Paisajes nuevos** más detallados, estilo RPG de los 90 con el cielo por bandas: castillo con banderas, torre del mago y dragón (Básico); cabaña de bruja, círculo de piedras y setas que brillan (Verdoso); aurora y puerta enana iluminada (Grises); faro, barco de vela, torre élfica y estrella fugaz (Azules).
- La barra inferior admite 7 pestañas en móviles estrechos (en pantallas pequeñas «Asistente» se acorta a «Chat»).

## 0.13.0 · 2 nov 2026 — Hoja a mano con ayudas, multiclase y mejoras del DM

**Hoja de personaje**
- Selector de **clase**: al elegirla se aplican su dado de golpe, salvaciones, competencias, recursos, espacios de conjuro y rasgos (lo añadido a mano se conserva).
- Selector de **subclase** con las de tu clase; se puede escribir otra a mano.
- **Multiclase**: clases adicionales con su nivel y subclase. Los espacios de conjuro se calculan con la tabla de multiclase y los dados de golpe se muestran mezclados («3d12 + 2d6»).
- Selector de **especie y linaje**: alto elfo, drow, elfo de los bosques, dracónido de cada color, gnomo de los bosques o de las rocas, ascendencia gigante del goliat y legado infernal del tiefling. Pone velocidad, tamaño, resistencias, rasgos y trucos.
- **Texto predictivo** al escribir conjuros y rasgos: solo sugiere lo que tu personaje puede tener según clases, nivel, subclase, especie y dotes.
- **Munición y consumibles** con cantidad; se detectan en el texto del equipo («20 flechas, 2 pociones»).

**Subir de nivel**
- Eliges en qué clase subes o empiezas una nueva, con el aviso de los requisitos de multiclase (13 en la característica principal).

**Combate**
- «Usar 1» para munición y consumibles. Al terminar se recupera la mitad de la munición gastada, se recogen las armas arrojadizas y los consumibles se descuentan.

**Partida compartida (DM)**
- Condiciones y efectos con **duración en rondas** por criatura; bajan solas al acabar su turno.
- **Contadores**: acciones legendarias (vuelven en su turno), resistencias legendarias u otros.
- **Dificultad del encuentro** con el presupuesto de PX de 2024.
- **Daño en área** a varios objetivos, con «mitad» para quien supera la salvación.
- Se ve quién se está **concentrando** y las **salvaciones contra la muerte** de cada jugador.
- **Vista para la tele** (`?view=CÓDIGO`): orden de turnos, estados y últimos sucesos, sin nada oculto.

**Arreglos**
- Al cambiar de clase se quita la subclase anterior.

## 0.12.0 · 1 nov 2026 — Paisajes pixel y kill count
- Arreglado el menú lateral en PC: los botones se colocaban en horizontal encima de la hoja. Revisado de 360 a 1920 px que nada se solape.
- Cada paleta de colores tiene su **paisaje pixel art**: bosque otoñal con castillo (Básico), bosque encantado con luciérnagas (Verdoso), montañas nevadas (Grises) y lago nocturno con luna (Azules).
- **Kill count** en el diario: se apunta el golpe final de tu personaje en el combate local y en la partida compartida, y se quita si el DM deshace el turno.

## 0.11.0 · 1 nov 2026 — DM en el móvil, «Listo» y estilo retro
- El DM puede entrar desde el móvil o la tablet con su clave: **modo DM sin ficha**, con las pestañas Partida y **Personajes** (aliados y enemigos preparados con nivel, vida, CA, iniciativa y notas).
- **Preparación del combate**: cada jugador introduce iniciativa y vida, ve las de sus aliados y pulsa **Listo** (se puede quitar). Empieza cuando están todos y el DM.
- **Transiciones** a pantalla completa estilo encuentro retro: «¡COMBATE!», «¡A LUCHAR!», «¡SUBES DE NIVEL!», «¡NIVEL N!».
- **Estilo D&D noventero**: paneles con esquinas doradas, fuente pixel incluida en la app.
- **App para Windows** (`Di en Di.exe`) para jugar sin ser el DM.

## 0.10.0 · 1 nov 2026 — Partida compartida
- **Servidor para Windows** (`Di en Di - Servidor.exe`) que corre en el PC del DM y guarda la partida.
- Conexión por la Wi-Fi de casa o a distancia con **Tailscale Funnel** (sin Cloudflare).
- **Party** con el resumen de cada ficha y **combate por turnos compartido** en tiempo real.
- Monstruos con vida «?» y estado visible (**Ileso, Herido, Ensangrentado, Derrotado**); el DM ve la vida exacta.
- Cada jugador anota daño, curación, daño recibido u otras acciones; el daño recibido se aplica en su ficha con sus resistencias.
- **Deshacer último turno**, que también revierte las fichas.
- **Pantalla del DM**: monstruos del SRD 5.2, grupos, ocultos y revelar, PNJ, notas privadas, iniciativa.
- **Registro del combate** exportable al diario.

## 0.9.0 · 31 oct 2026 — Resumen al subir de nivel y competencias
- Resumen de cómo quedará la ficha antes de pulsar LVL UP.
- Rasgos marcados con su **recarga** (descanso corto, largo, espacio de conjuro o a voluntad).
- Conjuros con sus **componentes V, S, M** y marcas de concentración y ritual.
- Conjuros que un rasgo da siempre preparados (Castigo divino, Encontrar corcel, Encontrar familiar).
- Avisos de **competencias de clase** (armaduras, armas, herramientas, salvaciones, habilidades) con botón **Corregir**.
- Combate: «Otra acción» (hablar, moverse, esquivar…) y últimas acciones en el panel del turno.

## 0.8.0 · 31 oct 2026 — Subir de nivel guiado
- Botón **Subir de nivel** con la progresión 2024 de cada clase (1-20): rasgos explicados, subclases, mejoras de característica y dotes, dones épicos, estilos de combate, pericias, metamagia, invocaciones y conjuros nuevos.
- **PG temporales** sumados a la vida mostrada.
- Tocar un conjuro o un rasgo muestra qué hace, con botón para editarlo.
- Combate sin la sección de armas: vida de compañeros y enemigos y acciones por turno sin dados (tiradas a mano opcionales).

## 0.7.0 · 30 oct 2026 — Copia de seguridad
- Exportar todas las fichas (con progreso, notas y crónicas) o solo la actual a un archivo, y restaurarlas añadiendo o reemplazando.

## 0.6.0 · 30 oct 2026 — Traducción, burbuja de información y avisos
- Al importar una ficha se traducen equipo, armas, idiomas, competencias, especie, conjuros y rasgos; Claude traduce los textos largos si hay clave.
- **Mantener pulsado 1,5 s** cualquier habilidad, conjuro, arma o rasgo muestra qué hace y qué te limita ahora.
- **Avisos de la ficha** con su motivo y opción de ignorarlos.

## 0.5.0 · 29 oct 2026 — Di en Di
- La app pasa a llamarse **Di en Di**.
- Voz: el botón de parar responde y la escucha sobrevive a los silencios.

## 0.4.0 · 29 oct 2026 — Icono e iniciativa
- Icono de **goblin pixel art** lanzando dados hacia la cámara.
- Orden de iniciativa con **burbujas** que se reordenan arrastrando, compañeros y enemigos; la app pregunta la iniciativa en vez de tirarla sola.

## 0.3.0 · 29 oct 2026 — Importar sin IA, temas y tablet
- Importar fichas **sin conexión**: PDF rellenable de la hoja oficial, Word, texto y fotos con OCR en el móvil.
- **Temas de color**: Básico, Verdoso, Grises y Azules.
- Diseño para **tablets** de hasta 16".

## 0.2.0 · 29 oct 2026 — Hoja oficial e inglés
- Hoja con el diseño de la **hoja oficial 2024**, retrato del personaje.
- **Español / inglés** en toda la app.
- **Importar ficha** desde foto, PDF o Word (con Claude).
- **Carpetas** en el diario (Nombres, Lugares, Misiones, Objetos, Crónicas).
- Tirar dados al tocar una estadística pasa a ser opcional (desactivado por defecto).

## 0.1.0 · 29 oct 2026 — Primera versión
- Hoja de personaje interactiva para D&D 2024 con habilidades explicadas y limitaciones actuales.
- **Asistente** en lenguaje natural: «un goblin me hace 7 de daño cortante» aplica resistencias, PG temporales, concentración y muerte.
- Beneficios y perjuicios con duración en rondas.
- **Diario** abatible con grabación de voz convertida en crónica.
- **Modo combate** con acción, acción adicional, reacción y movimiento.
- APK generado en GitHub Actions.
