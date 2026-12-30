# 26 · Lo que corrigió el dueño (manda sobre todo lo demás)

Cada corrección, qué significaba y dónde quedó aplicada. Si algo de esta skill la contradice, gana la corrección.

| Lo que dijo | Qué cambió |
|---|---|
| «Estudialas cuadro por cuadro si o si, tenés que verificar cada movimiento, cada vfx» | Nada de mirar por encima: hojas de 1 en 1 en los golpes y una ficha por video |
| «Los brazos en r6 se los trata más como codo a mano que brazo entero; muchas veces son sueltos y se giran sobre su eje; también atraviesan el cuerpo o se separan de él» | Lección 05. Es la base del motor |
| «Se siente robótico y muy armado; necesito que sean sueltos, dinamismo» | Lección 04: desfase, resortes, pasadas |
| «No veo eso en tus capturas; recordá lo estudiado, mejorá con cada paso» | Comparar siempre contra las referencias, no contra la versión anterior |
| «En Blender hacé esto para que se sienta más suelto, más anime» (con consejos de FK, torso primero, desfase de 2–3 cuadros, exagerar, curvas) | FK por defecto; orden torso → derecho → izquierdo → cabeza |
| «Estudiá los videos totalmente completos» | Hasta la tarjeta final, con el autor anotado |
| «Va re bien» | La dirección de la versión 2 es la buena: no volver a la 1 |
| «Falta mejorar esos estilos a algo más profesional con más movimientos y encima callejero todos se deben ver serios» | Las esperas pasaron de un gesto por ciclo a una coreografía por capas: pasos, amagues, cambios de guardia y mirada clavada en el rival (lección 12). Caras 8 a 11, serias; nadie sonríe |
| «el de 4 patas o patas abiertas no da busca una solución a eso para que no se vea tan así» | **Nunca bajar el cuerpo abriendo las piernas de costado.** La de adelante hace de canilla, la de atrás se va para atrás. La bestia va de pie y encorvada |
| «Y hacerlas diferentes en animaciones cinemáticas cámaras fov fondo etc» (las ultis) | Cada ulti tiene su escenario (`fondos.py`), su lente, su manera de mover la cámara y su final. Nada se repite entre estilos |
| «con mejores vfx exagerados y también a gran escalas más anime que dibujos son tanto estilo» | Efectos enormes con luz y resplandor (`ulti_fx.py` y el pase final `post.py`), no garabatos planos. Cada ulti tiene un momento a escala de ciudad, montaña o cielo |
| «No solamente eclipse todas las animaciones hasta la última de idle nos sirve para esto o sea ir aprendiendo» | Cada trabajo nuevo junta lo aprendido en todos los anteriores: la ulti arranca y termina en la espera de su estilo, con piernas en fila y mirada clavada |
| «Algo que falta son la exageración y el desgarre, aaa el smears eso te falta y los cambios de cámara con fov tipo alargado desde la pierna o zonas exactas etc» | **Todo golpe rápido se desgarra** en jirones del color de la pieza (`@ desgarre`), el brazo o la pierna llega estirado y gigante (`@ exagera`, `@ deforma`) y la cámara se pega a una zona exacta —pie, puño, hombro, piso— con lente de 80 a 118 (`@ toma`), más ojo de pez en el contacto (`@ lente`, `@ estiron`) |
| «Y también animación chop no tan bajos dos pero si note chop» / «No tan bajos pero de fps pero si que se note el chop siempre todas las animaciones chop che» / «Está muy bajo para ser chop subilo a 27-34fps» | **Siempre chop, a 30 dibujos por segundo** (`@ chop 1`, viene de fábrica; el rango pedido es 27 a 34). El primer intento clavaba cada pose 2 y 3 cuadros de 30 (15 y 10 dibujos por segundo): se veía trabado. El salto se nota por **contraste**, no por poner pocos dibujos: el video va a 60, la cámara y los efectos van fluidos, y los muñecos estrenan pose cada 2 cuadros de video sin nada en el medio. Los contactos caen siempre en pose nueva y ninguna curva mezcla dos tomas |
| «Que tengan diferentes auras hermano diferentes colores cada ulti, porque no todos van a tener rojo jeje» | Cada ulti tiene **un color propio** en todo lo que brilla (aura, estelas, golpes, rayos, luces, destello final): `@ color`. Callejero naranja, boxeo azul, karate plata, taekwondo turquesa, capoeira lima, muay thai dorado, grulla rosa, lucha violeta, tambaleo esmeralda, bestia carmesí |
| «Si vas a hacer vfx dibujarlas bien acá unas referencias de alas y animales también y de paso que sean rosa para que no queden mal» (con foto de unas alas de cigüeña y una cigüeña volando) | Un efecto que representa **algo** (alas, un animal) se dibuja con su anatomía, no con rayitas de luz: `scripts/alas.py`. El ala tiene hueso (hombro, codo, muñeca) y cinco capas de plumas, claras arriba y largas y oscuras abajo, con las de la mano abiertas como dedos; se abre desde plegada, la punta llega tarde. El ave tiene cuello, pico, corona, patas y cola. Todo sale del **color del aura**. Vale para cualquier animal que venga (garras, dragón, tigre): primero mirar cómo es de verdad |
| «coso la Cinemática el tipo se sube al revés» / «una vez en todo el juego te haga la Cinemática de subirte al auto después ya es normal y rápido te subís normalon en 3ra persona» | Toda animación con asiento **termina mirando a donde mira el asiento**, comprobado desde arriba. La versión larga se ve una vez y queda guardada; después, la corta con la cámara del jugador (lección 31) |
| «quiero que todas las animaciones que quedaron viejas las mejores con nuestra nueva skill y nuevo tipo de animación bien suelto etc esto aplica para todas las animaciones» | Cuando se sube el nivel de una animación se suben **todas**: héroe, gente, ladrones, autos y gimnasio. 85 guiones en `ejercicios/juego/` (lección 31) |
| «Por cierto están horribles los íconos sus contornos negros o gruesos les quedan faltal we hazlo más suave sin contorno» | Íconos de recorte plano, sin contorno grueso, ni bisel, ni borde dorado: el contorno tapa la forma y ensucia a tamaño chico. |
| «Pero mejores we eso es muy aislop» | Nada de volumen de arcilla, brillos y marcos repetidos en todos. Estilo de imprenta: pocas formas, color plano y una idea por ícono. |
| «hay efectos mallas especialmente que se ven de mala calidad no se ven en su full resolución» | Los dibujos se hacen al tamaño máximo en que se van a ver (lo que no entra se parte en dos) y las mallas curvas llevan más lados. |
| «Siguen viéndose muy Ai we mejor hacerlos especialmente aquellos asientos y la estatua» | Un objeto se modela entero, con curvas, espesores y uniones de verdad; nunca cajas y cilindros pegados. |
| «No era necesario tanto detalle pero está bien» | Primero la buena forma; el detalle, sólo donde se mira de cerca. |
| «la estatua que hiciste bien modelada esa si podías usarla XD no te dije que no, solo me sorprendió» | Un asombro no es una queja. Si algo quedó bien, se usa; ante la duda, se pregunta en una línea en vez de sacarlo. |
| «quita la camara lenta del juego» | En el juego, nunca. El congelado del golpe queda en 0,045 s como mucho y el peso lo dan la pose, el desgarro, el temblor y el sonido (lección 34). En una ulti o en un video, sí se puede. |
| «al llegar a un borde del edificio no me telestransporte abajo si es que simplemente camino al borde tampoco que me tire sino que deba saltar para eso» | Caminando se frena o se resbala a lo largo del borde; para bajar hay que saltar (lección 34, `scripts/juego/Borde.luau`). |
| «nada de sintentizados bocinas reales sonidos de autos reales» | Grabaciones de verdad para todo lo que suena en el juego: motores por clase de auto, bocinas, ambientes y música por momento (lección 36). |
| «los autos no deben tener turbo deben andar normal» / «cambia el manurio por las flechas si o si porque es incómodo» | Derrapar es por gusto, no da velocidad. En el celular se dobla con flechas (lección 34). |
| «Pero está como agachado cansado el personaje» → «bien parado pero con los brazos que se balancean cuidadosamente» | La guardia va erguida: el peso se nota en las rodillas y en los brazos que respiran, no en la espalda doblada. |
| «Las piernas llegan a atravesar su cuerpo también los brazos porque lo usan como codo» | Brazos y piernas pueden cruzar el cuerpo en el **viaje** (1 o 2 cuadros); en una pose que se sostiene, no. Se mide (lección 40). |
| «también ahorra tokens» / «Y como vas y por qué tan lento» | Pocas pasadas y avances cortos y seguidos. Nada de una hora de pruebas antes de mostrar algo (lección 42). |

## El pedido detrás de los pedidos

- **Anime, no simulación.** Prefiere una pose imposible y viva antes que una correcta y dura.
- **Movimiento antes que efectos.** Si está duro, no lo salva un destello.
- **Ver avances.** Mostrar cuadros seguidos (no poses sueltas) mientras se trabaja.
- **Esfuerzo máximo en la calidad, mínimo en lo que no se ve.**

## Cómo usar una corrección nueva

1. Escribila textual en esta tabla.
2. Buscá la causa en general, no el cuadro puntual: «ese brazo está duro» casi siempre es «falta desfase en toda la pieza».
3. Arreglala **en todos lados**.
4. Mostrá antes y después del mismo tramo.


## Nueva corrección del taller · estudio de referencias

- El pedido insiste en «los movimientos sueltos, el smears» y en revisar cada video de a uno. Guardá el tiempo real de la preparación y cómo salen torso, mirada y secundarios del contacto.
- El criterio de parecido incluye la evolución completa del VFX. Un cuadro parecido sólo cuenta a favor de ese cuadro. Compará cada fase, documentá las diferencias y enseñá las imágenes que sostienen la conclusión.
- Conservá la corrección del usuario junto a la revisión que la originó. Un piloto que le gustó valida ese pase concreto. La reproducción de otra referencia requiere una prueba nueva.

## Antebrazo, apoyo y tiempo útil · correcciones al taller Órbita

El autor volvió a indicar «los brazos en las animaciones se usan como de codo a mano» y «las piernas también pueden atravesar el cuerpo pueden separarse». Si el armado todavía levanta un palo desde el hombro, cambiá la trayectoria de sus dos extremos. Componé primero el brazo ya recostado y el destino del puño. Decidí por qué arco llega el codo. Comprobá también la vista de espalda. Una penetración con lectura o una separación deliberada son recursos de dibujo. Verificá en la proyección si la pieza conserva pertenencia al personaje.

«Tus movimientos tienen muchos tiempos de espera y se mueven mucho sin hacer absolutamente nada». Antes de agregar respiración o cámara, escribí el verbo de cada tramo, qué peligro se resuelve y qué se está cargando. Cortá el tiempo que sólo devuelve todas las piezas a su lugar. En una posición de espera se puede preparar, medir o engañar. En plena ráfaga lo que se retira ya arma el siguiente ataque.

«Al agacharte la pierna derecha normalmente se arrodilla quedando un poco más planchada que la otra sobre el suelo». En el bloqueo inicial de **Rasante**, la derecha trasera quedaba demasiado vertical y el pecho casi arrastraba. Para esta esquiva se adelanta y planta la izquierda, cae la rodilla derecha, se tiende la canilla de atrás y se sigue el empuje al subir. Invertí los lados si cambia el apoyo. Comprobá el contacto con la sombra y el cambio de peso desde el perfil. Esta corrección de pose no exige un simulador de rodillas.

Para este encargo los referentes de control son el MP4 de la cuadrícula, `Resorte.mp4` (6/10 en la devolución del autor) y `idles_v2.mp4`, que coincide con las diez esperas del taller base. Se piden **piezas nuevas**, figuras simples y fondo simple, acción con intención, impacto de anime, manchas de velocidad exageradas y efectos generosos. Entregá un MP4 liviano a 720p. Una comparación justa incluye el movimiento sin destellos. Cada pieza del taller conserva su lugar y sus observaciones. El autor pidió que `Cambio de eje` siguiera junto a las demás.

### El cuerpo entero paga el giro

En **Rasante** la primera patada pasaba de lado mientras el pecho y la mirada se quedaban apuntando al rival. El autor detectó tres problemas encadenados. Primero faltaba inclinación del torso. Después faltaba arrastre de extremidades, incluso separadas. Por último, la pierna seguía rotando mientras el cuello fingía sostener la mirada durante la vuelta entera.

- En la entrada, incliná el torso desde el apoyo y orientá el canto de la cadera. Comprobá dónde quedan nuca, mentón y rodilla libre.
- En la rotación, llevá primero la raíz. Arrastrá con ella la parte alta del antebrazo y la canilla en distinta medida. Dejá que la punta llegue un poco después. Si está apoyada, mantené la huella.
- Si el talón sigue de largo, hay que ver pasar la espalda. Dejá de mirar al rival un instante. Volvé a buscarlo antes de que termine de acomodarse el pecho. En el otro tipo de patada, si hay bloqueo y retiro, la pierna vuelve por el mismo lado.
- Escribí los ángulos de una vuelta en una serie continua. Por ejemplo, en esta patada el rumbo escrito de pecho pasa por 179°, 234°, 289°, 343°, 382° y 406°. Medí después con las rotaciones realmente aplicadas. Mirá el giro de la cabeza respecto del torso. El tope cercano a 62° de este dúo es una decisión para ellos.
- No uses la pose más baja como guardia normal. Bajá sólo para esquivar, cargar, aterrizar o sostener el peso. La canilla de atrás se puede tender sin arrastrar el torso hasta el suelo.
- El extremo superior de la pierna admite que se esconda un trozo por detrás. Conservá el contorno delantero de la rodilla. Mirá el cruce por rebanadas además del volumen completo. Una tapa casi entera adentro puede ocupar poco volumen. En el pase revisado de `Rasante` la mayor sección que entra en la caja del pecho ronda el 76 % y el mayor volumen alrededor del 18 %, muestreados en una retícula 10 × 10 × 40. Son resultados de este plano y esta métrica geométrica. Que quede un cuarto afuera no garantiza que se vea desde cámara. Hacé la comprobación de perfil y en tres cuartos.

Los ejemplos en `ejemplos/Seis` guardan la vuelta, la altura y el repaso por dibujo. El brazo R6 representa el tramo del codo a la mano. Cuando el guante sale, tumbá el bloque y acercá la cara de golpe al blanco. En la recuperación volvé a esconder primero el codo. Evitá mover los dos brazos acompasados durante una espera vacía.

### Cinemática normal, no montaje al ritmo

Devolución de Determinación v4, textual: «Por qué tiene tanto ritmo y no es una Cinemática normal? Además está muy mal animado hay muchas inconsistencias con lo que habíamos aprendido».

**Causa general.** Se conservó el esqueleto de la versión anterior (27 cortes en 25,6 s, todos clavados a los acentos) y se agregaron efectos encima. Ninguna toma duraba lo suficiente para que el cuerpo terminara una acción, y nadie había medido la actuación contra las lecciones.

- **Escribí primero la acción continua** y después la cámara. Una toma cuenta una acción entera (se cae, intenta pararse, resbala, levanta la cara). Se corta cuando la acción termina o sobre un movimiento que sigue en la toma nueva. En la v5 quedaron 7 tomas y dos negros.
- **El acento musical no pide un corte.** Lo recibe el cuerpo, un efecto o un cambio de luz. Los contactos se escriben sobre la grilla de 24 dibujos por segundo, sin correr dibujos para alcanzarlos: con cámara larga, un reloj desparejo se ve como tirones.
- **Un aguante largo tiene que progresar.** El brazo levantado duraba 3 s quieto. Ahora pide, afloja, carga el pie y se va parando para alcanzar el arma.
- **No repitas la misma pose como comodín.** Había vuelto al mismo arrodillado cuatro veces. Después de levantarse, no vuelve al piso sin una causa.
- **El brazo de descanso no va en la cara.** El antebrazo cuelga cruzado sobre la rodilla, con el codo cerca del hombro. Con dos manos en un arma, el pecho gira hacia el arma y el antebrazo que cruza pasa por delante.
- **Rodilla plana = cadera baja.** Si la canilla está acostada, la base del torso va entre 1,0 y 1,3 studs; más arriba queda flotando. Para subir, la canilla se inclina y apunta a la cadera.
- **El final también es una acción.** Tres segundos en la misma guardia se leen como que se colgó. Afloja, levanta el arma, la apoya al lado y queda de frente: una causa y un cierre.
- **El telón de cielo pegado a la cámara corta el piso** cuando la cámara mira para abajo. En esa toma va lejos, a la altura del horizonte, y se acerca de a poco; prenderlo o apagarlo de golpe se ve como un salto.
- **Abrí el archivo que entregás, sin el armado de filmación.** Las imágenes editables tienen tope de memoria en el cliente: con 38 MB de láminas el emulador las rechazaba todas y se perdían el fuego, la cara y el pelo. Reservalas vacías primero y, si no entran, bajá todas a la mitad de resolución.
- **Medí antes de filmar** todos los dibujos: altura de cadera, corrimiento del pie apoyado, brazo estirado, mano contra la cara, volumen del brazo adentro del pecho y tramos quietos.

| Medida (dibujos visibles) | v4 | v5 |
|---|---|---|
| Tomas | 27 | 7 |
| Cadera baja con pie en el piso | 69 % | 45 % |
| Mano a menos de 1,6 studs de la cara | 25 % | 4 % |
| Pierna estirada más de 0,25 studs | 11 % | 0 % |
| Mayor corrimiento de un pie apoyado, por dibujo | 1,00 stud | 0,00 |

Son medidas de esta pieza hechas sobre las cajas calculadas, no una regla de porcentajes.

### Peso continuo, no «pum pum pum»

Devolución de Determinación v5, textual: «Mejoralo, porque es muy pum pum pum no es nada realista en movimientos no hagas chop ahora tipo no sé algo tiene que no me convence con lo que veníamos haciendo Lee la skill que teníamos nosotros y mejora y agrega esas mejoras a la skill actual». Y enseguida: «También que no sea tan lento robótico que se sigan usando smears entre otros es pesado pero hay rápidos».

**Causa general.** La v5 sacó los cortes al ritmo, pero cada clave seguía siendo una pose completa: torso, cabeza, manos y arma con el mismo cuadro y el rebote escrito a mano. En 22 de las 37 llegadas del torso, dos o más piezas frenaban en el mismo cuadro. Y yo dejaba el chop por costumbre: es una decisión de cada pieza.

- Se escriben intenciones y la masa pone el atraso, el rebote y el asentamiento. Receta completa: `lecciones/61`, motor en `scripts/juego/Peso.luau`.
- Las acciones se encadenan por causa: el envión de arrancar el arma la mete en la vuelta y el final del tajo carga el salto.
- Cargas de 20 a 40 cuadros de 60 y descargas de 4 a 9. Los smears van sólo en la descarga.
- Sin chop, cuerpo, cámara, efectos y video van a 60.


### Lo que se invoca se gana: vacío, caída real y silencio

Devolución de Determinación v6, textual: «Lo amé, esta vez si que salió hermoso, el tema es que cuando llama al tridente el hueco se debe abrir más arriba bien srriba y gigante y de ahí aparecer el tridente no verse ya el tridente y debe haber una vista de cámara bien épica para el tridente apareciendo y cayendo y cuando cae en la mano hace un corte en negro y aparece la cara del player mira hacia un costado y con ángulo limpio ve el tridente en su brazo y ahí si sigue todo lo demás». Y enseguida: «Y que caiga realista bien rápido y god, porque si te das cuenta cae re lento ya estando a un metro Masomenos del brazo».

**Causa general.** El arma bajaba con claves escritas a mano desde 17 studs y frenaba antes de la mano. Lo grande estaba cerca y ya se veía lo que tenía que aparecer.

- Un objeto que cae no lleva claves: lleva gravedad. `y = mano + ½·g·(T² − t²)` con g = 196,2 studs/s². Desde 117 studs tarda 1,09 s y llega a unos 210 studs/s. El último metro dura un cuadro.
- Lo gigante se construye a su distancia real (acá, un disco acostado a 124 studs) y con el personaje chiquito en el mismo cuadro. El arma atraviesa el disco de verdad: lo tapa la profundidad, no una transparencia.
- Orden: hueco vacío, algo empuja, asoma pesado, se traba, se suelta. El objeto no existe hasta que asoma.
- La cámara está quieta cuando el arma le pasa al lado y recién ahí se tira atrás. La sensación de velocidad la dan aros, jirones de nube y marcas de piso que quedan quietos.
- Después del golpe más fuerte va silencio: negro de medio segundo, cara, mirada, objeto. Es una escena aparte con su propio reloj, y la música espera en el mismo punto para no perder los golpes siguientes.
- La escena agregada termina en la pose y la cámara exactas de la toma que sigue. Se mide: acá, 0,000 studs en el cuerpo y 0,02 en la cámara.
- Un telón pegado a la cámara tapa lo que está más lejos que él. Si algo va a 100 studs, el telón y la niebla se alejan durante esa toma.

### El avatar de cualquiera, en 3D y en pixel art

Pedidos sobre la semiulti de Determinación v8, textuales y en orden: «Pero el tema es que cualquier personaje al estar en Roblox debería poder verse así con esa skin o sea la suya propia y en blanco y negro como solucionamos esto», «Yo quería que el tridente sea el modelo 3D que todo sea modelo 3D pero en blanco y negro etc» y «Si pero que se vena pixel art también».

**Causa general.** Se había dibujado un personaje fijo. Un efecto de juego tiene que salir de los datos del jugador, no de un dibujo de una sola persona.

- Las tres cosas se cumplen juntas con un dibujante propio de baja resolución: cajas R6 y arma leídas de sus mallas, pintadas con profundidad en un lienzo de 426×240, con dos tintas, trama en la sombra y borde. El lienzo se muestra con `ResampleMode` pixelado.
- Las animaciones son las mismas claves de siempre, horneadas. No se redibuja nada por skin.
- Si las fotos del avatar no llegan, cada uno sale con sus colores y una cara simple. Nunca con el dibujo de otra persona.
- El lienzo pide su memoria antes que el resto de las imágenes. Después puede no quedar lugar.
- Medido fuera de Roblox: 12,7 ms por cuadro en promedio y 25,4 el peor. Falta medirlo en un teléfono.

### Combos: el cuerpo llega al golpe, no el golpe al cuerpo

- Cada combo guarda en qué cuadro y a qué distancia pega de verdad (se mide sobre el clip horneado). El juego corrige el avance para que ese punto caiga en el rival, y si ya está encima, retrocede un paso en vez de atravesarlo.
- Al pasar de una pierna en el aire a una apoyada, el pie se limita a la distancia que la pierna puede alcanzar. Sin ese tope se despegaba de la cadera.
- Los sonidos de pelea salen de la biblioteca pública de Roblox con su ID: no hay que subir nada. Una sola tabla alimenta al juego y al MP3, así no se desfasan.

### El fuego de un aura tiene su propio reloj

Pedido para el modo poder oculto, textual: «la aura no debe desaparecer tampoco parecer aura que rebota tipo no debe rebotar ni detenerse ni ir despacio o más rápido de la nada siempre constante».

**Causa general.** El fuego usaba el tiempo de la actuación, que se estira y se comprime en cada toma. Encima, el alto, el ancho y la inclinación de cada llama llevaban senos y una curva de «respiración» atada a los golpes. Al pasar a jugar, el aura directamente no se dibujaba.

- El aura avanza con un reloj propio de tiempo real que nunca se frena, ni en las pausas del golpe ni cuando se corrige la música.
- Cada llama tiene lugar, tamaño e inclinación fijos. Sólo se mueve su dibujo, a 30 por segundo exactos. Con otros ritmos los dibujos se repiten de forma despareja y se nota como tirones.
- Se mide que la tira cierre: la diferencia entre el último dibujo y el primero tiene que ser igual a la de dos vecinos.
- El aura sigue al cuerpo con un filtro corto, sin copiar el balanceo de la cadera.
- Para jugar va a la mitad del tamaño de la cinemática. Más grande tapa al rival.
- El encendido y el apagado son los únicos cambios de tamaño, y dependen de la canción.

### Una sola pista manda

Si la cinemática y el modo son un sonido ya mezclado, la imagen sale de la posición de esa pista, incluso el corte a negro. Una ulti en el medio la pausa y después sigue desde el mismo punto.

## Modo Asgore en BloxHaven: primera prueba en Roblox real (29/12)

> «al estar en fase asgore tenés que tener almenos un estilo de pelea y poder propio de asgore en este caso el poder propio solamente dura ese estado del cuerpo y el estilo de pelea es con la lanza así que eso arregla porque se mezcla con el estilo y el poder que lleva el usuario aún al estar peleando también se detiene el juego al hacer otra ulti con la fase asgore después de haber hecho otra.»
> «hay cosas que flotan y quedan sin textura al destruirse también quiero que optimices más eso»

### Un modo es un personaje completo

- Mientras dura, todo sale del modo: espera, golpes, patadas, poder, íconos, color de los ecos, escudo y estela. Al terminar vuelve lo del jugador tal como estaba, con su carga de ulti.
- La mezcla venía de un enganche que nunca se conectó: el módulo de combos preguntaba por una tabla que nadie le pasaba y seguía con el estilo del jugador, sin dar error. Una condición «si existe» calla la falla. Se comprueba con el nombre de la animación que está sonando, no con que «no hubo errores».

### Si algo se congela, buscar qué se apagó antes del error

- La segunda ulti escondía los botones y frenaba al rival antes de averiguar su ropa. Con algunos ladrones ese dato era un modelo y no una tabla: el código moría ahí y nadie volvía a prender nada.
- Primero se junta y se valida todo, después se apaga el juego. Y siempre un vigía que devuelva el control si la pantalla no abrió en 2,6 segundos.
- Probar la acción tres veces seguidas y contra rivales distintos. Una sola vez no prueba nada.

### Romper cosas sin que queden raras

- Lo fino (caños, cantos, zócalos) nunca se parte a lo largo: se corta en tramos cortos, con la tapa oscura en el corte.
- Un pedazo que no es una caja no se reemplaza por una caja lisa gigante: se rompe en trozos chicos de su mismo color y material.
- Lo que pierde el apoyo se cae. Al final de cada golpe se revisa si quedó una tira parada o una losa en el aire.
- La ciudad trae la luz pintada en cada cara. El color de un pedazo se lee de su cara más clara: si se toma una cualquiera puede tocar la de abajo, en sombra, y el pedazo sale de otro color.
- Un caño recto se mide por su caja y cae como cilindro con las tapas oscuras. Si se lo trata como «barra» cae como un prisma cuadrado y más gordo.
- Rinde más: los pedazos quietos se anclan y se despiertan si los golpean; los chicos no hacen sombra; hay topes por nivel de gráficos y duran menos.

### Probar en el emulador sin placa de video

- La consola se calla después de unas cien líneas. Parece colgado y no lo está: hay que silenciar avisos repetidos e imprimir poco.
- Dibujar sólo cuando se saca la foto acelera muchísimo la prueba y las fotos salen con todas las texturas.

## 29/12 — Bloxhaven Órbita 10: campo abierto no es campo vacío

Lo que pidió el dueño, tal cual:

> «Cambiaremos todo, saquemos los bandos, saquemos las islas de los bandos, dejemos la ciudad agreguemos más campos abiertos quitemos los tipos de pelea y los poderes bases, haremos algo mejor si dejemos la tarjeta de vida pero arriba en la esquina porfavor.»

> «Che y que la ciudad ya no sea tanta sino que sea un campo más abierto y una ciudad más abierta también pocos edificios y espacios más para pelear y que ya no haya plata ni mar sino muros invisibles»

> «Algo así puede ser la nueva de carga también la barra ya no me gusta que tenga así tipo cortaduras que sea una directa y plana»

Y al ver la primera versión:

> «Soy yo o arruinaste mucho la esencia tipo dejaste muchas zonas sin árboles y las zonas abiertas están vacías»

- «Más abierto» quiere decir menos edificios, no menos vida. Al sacar algo se repone la misma cantidad de cosas para mirar. Se mide: si la cuadra vieja tenía unas 200 piezas, el campo nuevo también.
- Cada zona abierta necesita un lugar con motivo (rosedal, feria, huerto, picnic, caravana, colmenar, círculo de cristales, hongos gigantes) y, entre uno y otro, claros limpios para pelear.
- Los árboles van en arboledas con sotobosque y manchones de flores, no salpicados parejo. Las calles, con árbol, árbol, farol, árbol y banco.
- El lugar donde uno aparece se revisa primero: es lo que se ve antes que nada.
- Mirar el mapa entero desde arriba antes de entregar. Lo pelado salta a la vista en dos segundos.
- Barra de carga: una sola pieza, plana, sin cortes.

### Suelo con lomas

- Una búsqueda por mitades que corta «cuando está bien cerca» tiene que devolver ese punto, no el extremo viejo del tramo. Si no, según el redondeo, el personaje atraviesa el piso.
- Eso no se ve en una foto. Se encuentra soltando al personaje en cien puntos al azar y haciéndolo caminar, sobre todo en los bordes entre calle y pasto.
- Siempre un rescate: si alguien queda debajo del suelo, vuelve arriba solo.
- La pantalla de carga de verdad también se prueba. Si la prueba la saltea, puede quedar pidiendo el mapa viejo sin que nadie se entere.

> «Son muy chotas las zonas me gustaría que agregues más zonas con construcciones más épicas la speleas con calles y eso»

> «Por cierto te olvidaste de la plaza central esa si estaba buena para el spawner»

- Una zona de pelea necesita una construcción que se reconozca de lejos (coliseo, castillo, pirámide, titanes caídos, portal) y una calle que entre hasta el medio. Con canteros y bancos solos no alcanza.
- Adentro: piso limpio para pelear, alturas para subirse y algo atrás que dé escala. Se recorre a pie, con el personaje de verdad, por cada escalera y cada pasillo.
- Lo que al dueño ya le gustaba se nombra en la entrega y se muestra en la foto del mapa. Si no lo ve, cree que se perdió.
- La carga nunca puede depender de que llegue absolutamente todo: con el 95 % listo y 25 s sin avanzar se entra y lo demás baja atrás. Se prueba trabando una malla a propósito.

## Poder oculto «INSTINTO»: despertar y ulti (escenas largas dentro de Roblox)

Lo que pidió el dueño, tal cual:

> «A parte de todo esto te dejo la parte del poder oculto del ultra instinto: Una es la Cinemática entera de cuando se despierta ese poder y otra la últi de esa transformación o sea es todo golpe obviamente en el anime no lo mata en esa parte pero la idea es que si lo mate en el juego o sea después de matarlo se mira las manos y el otro tirado atrás etc bien épico todo los movimientos iguales pero siempre con nuestro estilo de animación y también vfx super mega épico hermano hasta la iluminación el cielo todo y me das un rbxl a parte de esto luego obviamente»

- Primero la escena en cajas (poses, cámaras y tiempos) al lado de la hoja de cuadros de la referencia. Recién cuando coincide plano por plano se pintan los efectos.
- Toda la escena es una función del segundo: `escena(t)` pone cuerpos, cámara, luz y efectos. Así se puede congelar en cualquier momento, sacar una foto de cada plano en un minuto y comparar.
- Los efectos se dibujan de nuevo en cada cuadro desde un depósito de piezas (cartel, malla, haz, pantalla). No queda nada colgado al cortar o saltar la escena.
- Aura: dieciséis dibujos a 30 por segundo, una llama atrás, otra violeta más grande y puntos que suben. El ritmo no depende de lo que haga el cuerpo.
- Cielo: una cúpula pintada que gira despacio. La niebla de Roblox también la tapa: `FogEnd` tiene que quedar varias veces más lejos que la cúpula.
- El humo pintado como bolas con sombra dura parece piedra. Se pinta bolita por bolita, de atrás para adelante, con luz suave y borde que se deshace.
- Una columna de luz hecha con un rectángulo repetido muestra los bordes. Va una imagen con el centro blanco y lenguas que se apagan a los costados.
- Una luz azul cerca de la cara deja la piel blanca. El azul va atrás, como filo; adelante, una luz cálida y muy baja.
- Los tajos de viento van alrededor del cuerpo que gira, no estirados sobre toda la pantalla.
- La explosión se mide contra el personaje: hongo de más de diez cuerpos de alto, aro, estrella, cascotes y polvo bajo en redondo.
- Después del golpe final, silencio: humo que se abre, el rival tirado, y el héroe se mira las manos.
- Botones propios en el celular: más arriba que el de saltar de Roblox.
- Una luz puntual a menos de cinco studs del cuerpo quema la piel. Se comprueba apagando de a una: brillo general, resplandor, corrección de color y luces. La que cambia la cara es la culpable.
- Para pasar una escena de Roblox a video: reloj fijo por cuadro, marca de número en una esquina y la cámara de afuera guarda sólo cuando cambia la marca. En cada corte de plano se dibuja dos veces, porque lo que aparece de golpe tarda un cuadro.
- El audio que se le da al dueño sale del video original en estéreo, nunca de la copia chica que se usó para analizar.
- «Todo en HD we xd la acabo de ver y le faltan las capas le falta animación buena le falta tooooodo está muy chotito hasta las animaciones de los npcs deben ser buenas» (INSTINTO v1). Causa general: dibujos chicos estirados (30 a 40 puntos por stud), aura de una sola lámina que no toca los miembros, piso y rocas de un solo color, gente sin ropa ni cara y público que sólo se balancea. Arreglo:
  - Medir los puntos por stud de cada dibujo en el plano más cercano. Lo que llena la pantalla necesita 1024 o más.
  - El aura lleva seis capas: resplandor, fuego blando violeta, lenguas que nacen en cada miembro, borde de luz pegado al cuerpo, lenguas finas adelante, luz y anillos en el piso.
  - Cada persona del público tiene un papel: uno aguanta, otro se tapa, otro protege a un compañero. Cambia de cara, el viento le mueve el pelo y la ropa, y no hay dos con el mismo ritmo.
  - Todo plano tiene tres distancias: algo oscuro muy cerca, el personaje y un fondo con menos contraste que él.
- Un dibujo acostado en el piso va en la cara Front de una pieza girada, no en la cara Top: así se sabe dónde queda el arriba y cuatro cuartos encajan.
- Un cartel alto que mira a la cámara se apoya por abajo: centro = base + arriba de la cámara × alto/2. Si se lo centra en vertical del mundo, la base se corre hacia la cámara cuando ésta mira para abajo.

## INSTINTO: tubo de luz, dos vistas y aura (sobre la v2)

- «La idea es que sea mi skin nomás no todo el pelo así feo acordate que cada jugador la tendrá y solo se usará su skin no otras caras o pelos». El héroe es siempre el avatar del jugador, sin nada dibujado encima. Sólo el rival y el público son gente dibujada.
- «ya no sigas el anime o sea copy paste o sea si pero ahora agrega movimientos bien fluidos y gotys». La referencia da el momento y la intención; los movimientos son propios.
- «Me gustaría también que el despertar el tubo blanco destello se viera así y hayan dos vistas en la parte una en la que se ve de cerca y otra de lejos». Causa general: un efecto grande contado desde una sola distancia no muestra su tamaño.
  - De cerca: cámara baja, casi blanco y negro, cintas que cruzan pegadas al lente. De lejos: el tubo entero contra el cielo, con color, anillos de polvo y gente o rocas que den la escala.
  - El tubo se dibuja en láminas paradas en el mundo, no en carteles que miran a la cámara: así se afina hacia arriba.
  - Las cintas son `Beam` curvas con vida corta: la cabeza sale rápido y la cola la alcanza.
  - Nada sólido entre la cámara baja y el efecto. Las placas del cráter tapaban la luz; se ven recién en la toma de lejos.
- «Y así es el aura del ultra instinto base básicamente normalonea sobre el cuerpo pero podés agregar llamas si deseas». El aura abraza el cuerpo: por cada pieza, un velo azul ancho, uno celeste más pegado y un borde casi blanco, con hebras que suben. Las llamas son finas y nacen del contorno.
- «Además no es pa que reutilices las auras de asgore sino que te bases en ellas para hacer nuevas». Cada poder lleva dibujos propios. Cambiarle el color al fuego de otro poder es reutilizar.
- Una pieza que se crea durante la escena nace guardada lejos. Si no, queda en el centro del mapa: pasó con la cara de un personaje escondido y con el borde de luz de la cabeza.
- Ante una mancha rara, listar lo que hay en pantalla (nombre, lugar, tamaño) antes de suponer la causa. Dos suposiciones a ojo fallaron; la lista la encontró.
- «No me digas que sacaste la parte épica donde en blanco y negro se iba levantando … yo solamente te mandé el video porque me gusta el destello blanco al principio por eso nomás encima te lo aclaré». Causa general: extender una referencia a momentos que nadie pidió. Un video de referencia vale sólo para lo que el dueño nombra. Lo demás queda igual que en la versión que ya le gustaba, y se comprueba comparando el código y las fotos de las dos versiones.

## 29/12 — La pelea de la ulti de INSTINTO: volví a animar palos enteros

> «HERMANO LA PELEA EN LA ILTI ES MUY CHOTA MIRA PUE LO WUE VENISMOS HACIENDO MIRA TODAS LAS REFERENCIAS DE LA SKILL DE ANIMACIONES Y FIJATE LA MIERDA QUE ES ESTA ANIMACIONES QUE HACES AHORA LITERALMENTE NO SEGUIS LO QUE VENISMOS DICIENDO DE RODILLA A PIE SON LAS PIERNAS NO PIERNA COMOLETA Y CODO A MANO SE LOS TRATA A LOS BRAZOS Dios santo parece todo png movimientos robóticos literalmente quiero movimientos fluidos y gods como un remake a la animación de dbs»

> «Pero no solamente esos vídeos sabes que te exijo que releeas las skill que teníamos desde cero aprendas denuevo más estos vídeos y aprendas de verdad de una vez por todas y te fijes y guardes en tu memoria como se anima r6 goty»

- **Causa general.** El guion guardaba tres ángulos por miembro medidos en el hombro y la cadera. Con ese formato cada bloque sólo puede girar como un palo. La regla estaba escrita desde el principio y la herramienta la volvía imposible.
- **Arreglo.** Motor nuevo que define cada bloque por sus dos puntas y su torsión (`scripts/instinto/puntos.py`), y todo lo aprendido junto en la lección 62, enlazada arriba de todo en SKILL.md.
- **Remake no es calco.** Se queda el nervio de la escena original y sus acentos de sonido; los movimientos son propios y encadenados.

## 29/12 · «está goty la pelea nueva te recomiendo que ese tipo de animación también tenga en el despertar»

- **Causa general.** Mejoré la actuación sólo en la parte que se había criticado y dejé el resto de la misma pieza con el sistema viejo.
- **Arreglo.** El despertar entero (protagonista, rival y los seis que miran) pasó al motor de puntos: lección 62, última parte. Cuando una herramienta nueva gusta, se pasa toda la pieza, no una escena.

## 29/12 · Una ulti adentro del juego pasa en el lugar de la pelea

> «Acordate que al agregarlo en bloxhaven la últis deben ser con el entorno del juego donde se esté peleando ahí se hace la ulti no se cambia el fondo capaz se hace más oscuro para todos etc según el despertar que hayan en el mundo etc»

- **Causa general.** Una escena probada en un escenario propio arrastra su cielo, su piso, su niebla y sus telones. Al llevarla al juego, todo eso tapa el mundo del jugador.
- **Arreglo (`Escenas.luau`, `S.ciudad = true`).** Los ambientes dejan de tocar la iluminación y sólo dicen cuánta noche piden (`S.noche`, de 0 a 2) y qué corrección de color. El cielo del juego la aplica, igual para todos. Telones al 30 %, sin rocas de primer plano, cráter más chico.
- **El blanco y negro no necesita fondo blanco.** Saturación −1, contraste .8 y brillo .4 dejan el lugar real casi en papel, y las siluetas negras siguen negras.
- **Una sola corrección de color.** Con dos `ColorCorrectionEffect` el emulador usa uno solo. La escena entrega sus valores y los suma el que ya maneja el cielo.
- **Elegir dónde y hacia dónde.** Antes de empezar se prueban rumbos y lugares cercanos con rayos a los puntos por donde pasan los cuerpos y la cámara. El piso inclinado se resuelve apoyando la escena entera en el plano que mejor calza.
- **La cámara no entra en las paredes.** Rayo desde el actor hasta la cámara en cada décima de segundo; si algo corta, se acerca por la misma línea y abre un poco el lente. Se promedia sólo dentro de la misma toma.
- **Los demás también la ven.** Mismos cuerpos y efectos con la cámara de quien mira, sin nada pegado a la pantalla.
- **Al probar:** si faltan mallas o dibujos, mirar primero si el banco de pruebas cortó la descarga. Pasó: había un tope de recursos y parecía un error del juego.

## 29/12 · Un golpe es una pila de capas, cada una con su reloj

**Lo que dijo, tal cual:** «Los vfx de golpes están muy chotos leete bien la skill necesitan más capas entre muchas más cosas son muy choteras los golpes».

**Causa general:** el golpe era una estrella y un corte estirados. Todo nacía junto, moría junto y salía del centro, sin dirección. Aumentar el tamaño o el brillo no lo arregla: faltaban capas con tiempos distintos.

**Arreglo (sirve para cualquier golpe, `scripts/instinto/lugar/Impacto.luau`):**

| Capa | Nace | Muere | Dónde va |
|---|---|---|---|
| Tajo pintado del miembro | 80 ms antes | 300 ms | plano que pasa por tres puntos reales del puño o del pie; se suelta y queda en el aire |
| Tinta con filo + núcleo blanco | 0 | 50–115 ms | tinta detrás, núcleo delante; sólo en golpes fuertes |
| Masa de color | 0 y 35 ms | 380 ms | detrás del cuerpo, hacia donde sale la fuerza |
| Aros de aire | 15, 80 y 150 ms | 340 ms | parados en el mundo, viajan con el golpe, nunca de canto |
| Descarga | 30 ms | 330 ms | sobre el rival, cambia de dibujo cada dos cuadros |
| Chispas largas y destellos | 0–50 ms | 0,5–0,9 s | con peso; una de cada cuatro rebota hacia atrás |
| Piso | 20 ms | 1,3 s | sólo si el contacto está cerca del suelo y el golpe es fuerte |
| Humo | 70 ms | 700 ms | se abre en anillo y se deshace de a bocanadas |

- Los dibujos son hojas de 8 cuadros pintadas de nuevo en cada cuadro (`bloxhaven/dib.py`), no un dibujo que se agranda.
- La dirección sale de la animación: velocidad del puño en el contacto más hacia dónde vuela el rival.
- La luz del impacto va detrás de los cuerpos y es baja. Si no, quema la ropa del jugador de blanco.
- Con la cámara encima, el dibujo se achica (`distancia / 15`): se tiene que ver la pelea.
- El blanco y negro queda para el último golpe del combo: 50 ms.
- Si un poder tiene ese problema, los otros también: se corrige en todos, y cada uno con sus dibujos (`BRASA=1 python3 dib.py` pinta el juego del tridente, con tajo de tres filos).
- La cámara al hombro pegada al personaje esconde el golpe. Para combos con efectos grandes va a unos 9 studs, abierta en tres cuartos, con los dos cuerpos en cuadro.
- Una foto con una capa sola suele ser un error de código, no de gusto: se leen los errores del registro antes de tocar tamaños.

## Órbita 12: combos por toque, menús con identidad y nada de relleno

**Lo que dijo, tal cual:**
- «La idea era que con un toque haga un golpe, y si pasa un segundo, 1,5 segundos sin hacer otro golpe, vuelve a hacer el mismo golpe […] Si toca los 3, y ahí se repite el combo como un combo normal, no que se quede ahí pegando infinitamente».
- «El menú está bueno, pero el botón jugar no tiene el estilo del juego en sí. Tienes que agregar tipo que el jugar tenga el estilo como el del logo».
- «básicamente va a ir rotando, no va a rotar, sino que va a ir cambiando normal en ese mismo lugar el tipo de poder y arriba el porcentaje».
- «Obviamente aún no tenemos más poderes ocultos solo dos así que no intentes aparentar más».

**Causa general:** en los cuatro casos hice algo parecido a lo pedido y rellené lo que faltaba con lo primero que servía: un combo que corría solo, un botón genérico, una tira que gira y diez personajes armados con estilos viejos que ya se habían sacado del juego.

**Regla:**
- Un toque es un golpe. El índice del combo vuelve a 1 a los 1,5 s sin tocar y también después del último golpe. Se mide contando impactos por toque, no mirando la animación.
- Lo que más se toca (JUGAR, TIRAR, DESPERTAR) se dibuja como el logo: mismas letras, cortes, canto y llamas. El texto común con una caja no alcanza.
- «Cambia en el mismo lugar» es un solo escenario quieto donde se reemplaza el contenido, cada vez más despacio. Nada se desplaza.
- El catálogo muestra sólo lo que existe y se puede jugar. Si hay dos poderes, hay dos miniaturas. Lo que falta para completar la probabilidad se muestra como lo que es: una tirada sin poder. Que el sistema aguante cincuenta no es motivo para mostrar cincuenta.

### Lucky Power: cómo se escribe la suerte y los nombres
- «En el signo de pregunta debería ir el 1 xD me confundí y después del / debe ir su probabilidad no hay signos de preguntas ahí» → arriba va **1 / 3,5** y **1 / 1.000.000** (el 1 en crema, el número en el color de su rareza). El «?» vive sólo en el centro de la silueta negra.
- «A Goku ponelo como Goku UI de verdad y a tridente cámbialo a Asgore» → en Bloxhaven los dos poderes se llaman **Goku UI** y **Asgore** en todos los textos. Adentro del código siguen siendo `instinto` y `tridente` para no romper lo guardado.
- Nada pegado al borde de abajo: en un celular ancho la última fila necesita 30 px libres sobre 720.

### Órbita 13: Gojo, el arrastre y «sin caras»
- «No quiero caras siempre serán con mi skin nomás pero si buenos vfx y animaciones» → nada de ojos, caras ni personas dibujadas en ninguna escena. Los recuerdos los actúa el mismo avatar del jugador; lo dibujado es paisaje, luz y energía.
- «Cuando quiero mover el que me salió a una casilla así, moviéndole nomás con el dedo, no me deja, tipo se vuelve al primer lugar nomás» → en el celular `InputBegan` de un botón también salta cuando un dedo ya apoyado ENTRA en ese botón. El origen del arrastre se guarda sólo con `UserInputState.Begin` y no se vuelve a escribir hasta soltar. Se prueba simulando el dedo cruzando las casillas del medio.
- Un dibujo que falla deja pegado el último cuadro: si ese cuadro era un destello, la pantalla queda blanca un segundo entero. Antes de tocar los efectos, mirar el registro de errores de la escena (cada error distinto se avisa una vez) y recorrer la escena entera de punta a punta.
- Un paisaje cuadrado que se agranda y gira muestra los bordes. Para túneles, sólo dibujos redondos con transparencia.

## 30 de diciembre de 2026 · la ulti del vacío, calcada, y la advertencia de Roblox

> «El vacío infinito imitalo a la perfección bro si o si toda la Cinemática menos la animación esa si hacela vos a mano»

Regla: cuando piden calcar una cinemática, se copia toma por toma: cortes, encuadre, cámara, color, fondo, efectos y tiempos. Lo único propio es el movimiento de los cuerpos. Primero la lista de cortes con su segundo; después cada toma al lado de la referencia, mirando dónde cae cada cosa en la pantalla.

> «No pongas letra como así infinito. Acuérdate que el juego es especialmente en inglés. ¿Sí? No hay subtítulos.»

Regla: ni carteles ni subtítulos dentro de las cinemáticas. El juego va principalmente en inglés; todo texto de menú pasa por la tabla de idiomas.

> «Ten cuidado» (con la captura de una advertencia de Roblox por «Contenido violento y derramamiento de sangre»)
> «Solo la sangre ten cuidado las auras están bien fue solamente por el de gojo el sangre»

Regla: nada que pueda leerse como sangre, aunque sea tinta y aunque el video de referencia lo tenga. Cuentan como sangre: manchas rojas o bordó con salpicaduras, chorros que salen de un cuerpo o de una cabeza, gotas que caen después de un golpe. El golpe se cuenta con luz: destello, rayas y manchas violetas, celestes o doradas. Los fuegos, sellos y auras rojas están bien. El que sube imágenes las revisa antes y frena las rojas salpicadas; una imagen subida la mira un moderador aunque nunca se vea en el juego. Después de una advertencia no se sube nada más hasta que el dueño avise.

Técnica que quedó:
- El motor ordena los carteles por la distancia de su centro a la cámara. Un cartel corrido del medio queda más lejos que otro de la misma profundidad y se tapa. Se lo acerca sobre su propio rayo hasta la distancia de su capa, achicándolo igual: se ve idéntico y el orden es el pedido.
- Las piezas 3D transparentes se dibujan detrás de los carteles de fondo. Los bordes de los cuerpos van macizos (transparencia 0) y más finos.
- Fondos grandes en pedazos de 1024 con 2 px de margen repetido: nítidos en un teléfono de 2700 px.
- Rayas que se amplían quedan borrosas: la imagen da la masa de color y encima van 60 líneas finas (un halo estirado por línea).

### 30 de diciembre: zona de códigos e idioma
- «hace una zona de código que al yo poner [código] me den todos los personajes»: el código se compara en el servidor, vive en un guión de ServerScriptService que se arma recién al compilar y **nunca se escribe en el repo**. Completa la mochila sin pisar nada (el lugar 1 al final, que ahí caen las tiradas), no duplica, ignora mayúsculas y frena un minuto a los 6 errores.
- El cuadro para escribir va arriba de todo: el teclado del celular tapa la mitad de abajo.
- Idioma: `JuegoMenu.len` está vacío hasta que alguien elige en ajustes. Nunca `len or 1` (deja español fijo): `len or D.Tx.cual()`. Sacar siempre una foto en inglés.

### 30 de diciembre: efectos con cuerpo, polvo real y pantalla completa
- «Esas franjas negras y los layers a los costados se ve aún el fondo todo eso debes arreglar»: toda `ScreenGui` de cinemática lleva `ScreenInsets = None` (con `IgnoreGuiInset` solo, el teléfono con recorte deja los costados afuera). Y una placa de fondo que **gira** deja de tapar: a 90° una lámina 16:9 mide de ancho lo que medía de alto. La placa calcula sola su tamaño según el giro, el corrimiento y la forma de la pantalla. Probar en 2,2 : 1 o más ancho.
- «los vfx los hiciste horribles son puras imágenes no son capas reales que se hacen uno con el entorno … deben verse bien de todos las direcciones y sin repetirse»: un cartel que mira a la cámara no es un efecto, es un adorno. El cuerpo del efecto se arma con mallas, tiras curvas orientadas en el mundo y partículas con volumen; el dibujo queda para el fondo lejano. Un cartel grande con la textura a medio cargar se ve como un **cuadrado**: cuantas menos texturas de 1024, menos riesgo.
- «Son muy cutres y simples tus vfx»: por efecto, no menos de seis capas con reloj propio (núcleo, masa de color, borde, presión de aire, reacción del suelo, residuo) y luz de verdad sobre los cuerpos.
- «El polvo me gustaría que fuera polvo real … no cartoon dibujao»: textura de humo fotográfica, toma la luz del lugar, nace del color del suelo que pisa, sale a ras empujado por el aire, sube, se frena y se deshace despacio. Sin contorno ni color plano.
- «El aura … es horrible la falta anime no tenés que copiar exactamente las auras de los vídeos … usa nuestro propio estilo»: manto tenue ancho, cuerpo de color, corazón blanco, lenguas que nacen del contorno del cuerpo y dejan ver al personaje. Un contorno oscuro en una lengua 3D la vuelve caricatura.
- «el aura es muy fuerte el sonido y debe sonar más solamente si te acercas la cámara al personaje»: el volumen sale de la distancia entre la **cámara** y el cuerpo, no entre los jugadores.
- Tinta con volumen: una mancha dibujada se convierte en 190 bolas (centro y radio sacados de la distancia al borde). Queda el mismo dibujo, con profundidad, y no hace falta cargar la imagen.
- `F.plano` y toda función de dibujo que pide recorte: si falta el recorte se corta la toma entera. Barrer la escena completa buscando errores antes de entregar.
- **Aura en escena oscura y con mucho contraste**: las llamas que suman luz se queman en blanco y se pierde el dibujo. Usar la versión de noche (casi sin suma, colores más hondos) y mirar siempre la toma en su propia luz, no sólo en el laboratorio.
- **Buscar todos los lugares**: cuando se cambia un aura, revisar cada toma de la escena; quedaba una hoguera vieja a los 22 s.
- **Cinemática limpia**: también se van los contadores de golpes, no sólo los botones.
- **Astillas de luz cerca de la cámara**: con grosor fijo parecen papelitos; el grosor baja con la distancia a la cámara.

## Órbita 16 — auras y golpes de todos los poderes

- «sigue siendo una imagen bruh mira estás referencias son todos capas que rodean son 3D simulado y es hermoso»: un aura no es un cartel con llamas detrás del cuerpo. Son capas que lo **rodean**: aros y cintas que pasan por delante y por detrás, lenguas plantadas en círculo, remolino, piedras que flotan, luz en el piso. Se prueba girando la cámara.
- «Acordate que si o si debe ser más alto y alargado según el poder»: cada poder tiene su altura y su silueta; el alto no es decorativo, dice cuánto pesa ese poder.
- «aura de llamas como las de antes combinadas con esta pero también que no sean una imagen nomás el de asgore es el ejemplo más bonito»: fuego de verdad (hojas que se turnan en varios puntos alrededor del cuerpo) **más** las capas 3D. Lo que ya le gusta se conserva tal cual y se le suma alrededor.
- «Hablo de todos así que tenés que arreglarlos en todos luego»: una corrección de un poder se aplica a todos.
- Golpe **largo**: un haz de 10 a 12 cuerpos que en el primer cuadro está entero, se parte en 3 a 5 hebras, queda una línea fina y termina en estrellitas. Golpe **corto**: medias lunas incompletas que giran alrededor del cuerpo. **Contacto**: conos blancos y negros alternados, de 1 a 4 cuadros.
- **Cerca de la cámara todo efecto es una pantalla blanca**: haces, lenguas, destellos y luces se achican o se apagan según la distancia al ojo. Con la cámara pegada al cuerpo, la luz fuerte quema la piel.
- **Cintas armadas por tramos**: si cada tramo tiene textura con puntas difuminadas, se ve como baldosas o poste de barbería. Tramos de color entero, finos y varios, trenzados a distinta profundidad.
- **Humo claro de día**: el humo toma la luz del lugar; el que de noche apenas se nota, al mediodía lava la escena. Probar cada toma con sol y sin sol.
- **La espalda del rival**: si la cámara recorre un cuerpo de cerca y la ropa es negra, el cuadro queda negro. Distancia mínima al cuerpo.
- Estela del arma: ocho filos curvos (interpolados) con aire entre medio, nunca una banda maciza.

## Órbita 17 — la carga

- «También hace una pantalla de carga que a parte también cargue completamente todos los assets de los despertares y últis y esas cosas por cierto creo que actualmente se están cargando cosas innecesarias porque aún hay más de 9000 cargándose fíjate eso»: el catálogo de carga se arma de lo que el juego **usa**, no de lo que el proyecto **tiene**. Cada vez que se saca una zona, un estilo o un poder, hay que rehacer la lista; si no, queda bajando cosas que nadie va a ver.
- Cómo se encontró: cruzar tres listas — lo que pide el plano del mapa, lo que los guiones piden por nombre y lo que se pide de verdad jugando (un registro que anota cada pedido). Lo que no aparece en ninguna de las tres, afuera. Queda la descarga a pedido como red de seguridad.
- De paso apareció lo contrario: los recursos de los poderes **no estaban** en la lista, y por eso el primer despertar entraba a medio cargar. Sobrar y faltar se revisan juntos.
- Un recurso está listo sólo cuando Roblox lo confirma (bajado y armado), no cuando se pidió. Un paso que «espera hasta 8 segundos y sigue igual» deja entrar con el menú vacío: sacar una foto del **primer instante** después de la carga, no de siete segundos más tarde.
- La segunda pantalla adelanta trabajo: su descarga arranca con la primera, así que casi siempre dura unos segundos. Siempre con salida («ENTRAR IGUAL») por si la conexión no ayuda.

## Órbita 17 — calles, árboles y cosas que «vuelan sólo de apariencia»

> «Por cierto hay autos transitando lugares nada que ver y calles cortadas slarboles que caen como si no tuviesen masa vuelan en vez de quebrarse y otros objetos que vuelan nomás su apariencia y su ser queda donde estaba porque hace sombra xd todo eso arregla para entregarme el rbxl»

- **Autos por el pasto.** El mapa mezclaba calles de dos anchos (las viejas y las nuevas) y el tránsito usaba un solo ancho para todas: la mitad de los carriles caía afuera. Causa general: cuando cambia el mapa hay que volver a sacar los carriles de la malla que se ve, no del plano viejo. Cómo se comprueba: dibujar el asfalto real en una imagen y pasar por encima cada carril y cada giro.
- **Calles cortadas.** En las esquinas donde la calle dobla contra el campo faltaba el cuarto de afuera. Se rellena con una loza de asfalto, su rampa y su cordón, y la altura del auto la tiene en cuenta.
- **Árboles sin masa.** Un golpe fuerte les daba velocidad hacia arriba. Un árbol nunca sale disparado: gira sobre su pie, arranca despacio, acelera por el peso, pega, rebota apenas y queda. Más fuerza significa que cae más rápido y con más astillas, no que vuela.
- **Fantasmas.** Las familias nuevas de plantas y muebles caían en la clase «bicicleta»: volaban enteras y su choque seguía en el lugar. Además, el temblor guardaba cada vez la posición ya corrida y la forma se iba alejando. Al agregar objetos al mapa hay que decir qué son (planta, árbol, mueble pesado, poste, construcción) y al sacarlos hay que sacar también sus choques y su sombra.
- **Pedazos blancos.** Las mallas pintadas con textura tienen color blanco: el color de los pedazos sale del material, no de la malla.

### Órbita 18 · «Mucho bloom, extremadamente alto en gráficos al máximo y da lag la cantidad de auras recuerda que no necesariamente deben seguir la cámara o sea fíjate las auras que hacíamos antes la de asgore cosas así rodean y son gotys hay que encontrar el punto justo y que no estorbe tampoco el aura perfecto para todo»
- **Brillo.** Con los gráficos al máximo todo lo que pasa de 1 explota en blanco. Se teñía el fuego rojo de azul subiéndole el brillo a 26, cada poder sumaba su propio bloom con umbral 1 y la cabeza llevaba una copia blanca encendida. Causa general: el brillo se decide en un solo lugar (el pincel) y ahí tiene techo; el color sale del dibujo, nunca del brillo. Un solo bloom en todo el juego, con umbral mayor que 2.
- **Lag.** Un aura llegaba a 199 dibujos y 243 cintas. Más piezas no es más lindo: con 7 llamas y unas 30 cintas se lee mejor. Contar las piezas antes de entregar.
- **Forma.** Lo que funcionó: una gota de tela que sube sola y envuelve el cuerpo, llamas paradas en ronda (altas atrás, bajitas adelante) y un resplandor suave en el piso. Las llamas quedan fijas en el mundo; la cámara sólo decide cuáles son bajas.
- **Cintas (Beam).** El primer punto es la parte de arriba del dibujo: para que una llama suba, el punto 0 va arriba y la velocidad de la textura es negativa.
- **Lugares dibujados.** Si la escena pasa en un gimnasio o en el mar, la lluvia de la calle se apaga.

## Órbita 18 · auras: ni 400 piezas ni tres

> «Se ven algo simplonas esas auras»

Pasó porque, para sacar el lag, se recortó la riqueza en vez de recortar el costo. Son cosas distintas.

- **Dónde estaba el costo:** en piezas sueltas (199 dibujos + 243 cintas) que se recalculaban todas. Un panel con tres capas de fuego adentro cuesta como uno y se ve como tres.
- **Capas que no se sacan:** cuerpo de fuego grande detrás, anillo de llamas, anillo interior que gira al revés, lenguas que se sueltan, llamitas en los brazos, espirales, piso, polvo de luz. Con eso alcanzan unos 65 dibujos y 60 cintas.
- **Que no tape:** las llamas quedan fijas alrededor del cuerpo (no miran a la cámara), casi nada delante del pecho y las que se ven de canto se apagan solas.
- **Que no dé lag:** si el juego baja de 40 cuadros por segundo, el aura pasa sola a la versión liviana y vuelve cuando se recupera.

> «Necesito flamas hermosas divinas astrales todo eso bueno depende del poder por ejemplo Goku y asgore con gojo si pero ippo ya es nivel de fuerza bajo ya 500 nomás ah si, según su porcentaje de que te salgaz será su fuerza base»

- **La rareza se ve y se siente.** El más raro lleva lo divino (remolino, espirales, estrellas, piedras que flotan); el común lleva fuego terrenal, más bajo y sin adornos.
- **La fuerza base sale de la probabilidad con una sola fórmula**, no de números puestos a mano: `log(N) / log(500)`, con techo en 6. Un poder nuevo queda ubicado solo.

## Órbita 19 · auras con masa, desde todas las direcciones
> «Le falta más cariño logra buenas auras flamas ya estilo AAA goty»
> «Sigue siendo exageradamente flaco y raro , estas auras si que daban aura pero el tema es lograrlo bien en todas las direcciones» (con una captura del aura de la cinemática: pared de fuego de tinta)

- **Causa general:** armar el aura con tiras sueltas. Muchas llamas finas nunca suman masa: se leen como cintas. El aura que «da aura» es una PARED: unas 2,2 veces el ancho del cuerpo y más del doble de alto, maciza, con borde y huecos de tinta.
- **Cómo se logra desde cualquier lado:** una ronda de fogatas ANCHAS plantadas en puntos fijos del mundo alrededor del cuerpo. Cada una gira sólo sobre su propio eje vertical para mostrar la cara (`an = y:Cross(haciaLaCamara)`). No siguen a la cámara: al girar hay paralaje de verdad y nunca hay un dibujo de canto.
- **Que se vea el cuerpo:** la altura depende de la posición respecto de la cámara. Atrás, el máximo; a los costados, 0,87; adelante, 0,15 a 0,2 (hasta la rodilla). La caída del frente tiene que ser rápida o tapa los brazos.
- **Desde arriba:** los dibujos se abren hacia afuera (0,55 × cuánto mira para abajo la cámara) y queda una flor de fuego con el cuerpo en el medio.
- **Profundidad:** fondo oscuro con borde vivo atrás de todo (radio 3), tinta en el medio (2,4), acentos afuera (3,1 a 3,7), falda baja en el piso (3,3). Si el fondo va más cerca que la tinta, le tapa los huecos negros y todo queda de un solo color.
- **El rojo necesita naranja y oro.** Una pared roja sola, vista desde arriba, parece una mancha de sangre. Fuego de tres tonos debajo de la tinta y nada de discos rojos en el piso.
- **Corriendo se achica un tercio y se tira para atrás,** para no tapar el camino.
- **Al probar:** fotografiar siempre con la cámara quieta. Si se congela el juego justo después de mover la cámara, los dibujos quedan mirando a la anterior y parece que faltan.

### «Que no se vea como papel recuerda que no debe ser solamente un Sprite sino muchas capas»

**Por qué parecía papel:** cada dibujo terminaba con un borde nítido y parejo, todo en un mismo plano, y algunos atravesaban el cuerpo o el piso en línea recta.

**Regla general para cualquier aura o muro de fuego:**

1. La punta se deshace en el aire y el pie nace de la luz (transparencia por altura). Nunca un corte parejo.
2. Detrás de cada llama va una copia más grande, un poco adelantada en el tiempo y casi transparente: ablanda el contorno.
3. Las llamas del fondo van más oscuras que las del frente. Esa diferencia de luz es la que da profundidad.
4. Entre los dibujos suben corrientes: cintas 3D que se doblan con una onda que viaja del pie a la punta.
5. Hay luz adentro, bruma al ras del piso y llamitas que se sueltan de la punta y suben.
6. Ninguna capa atraviesa el cuerpo: va entera por detrás o entera por delante, y al cambiar de lado se apaga un instante.
7. La que se inclina hacia la cámara sube un poco, para que el piso no la corte en línea recta.
8. El aura propia se abre en el medio al moverse o pegar, porque se juega con la cámara atrás. Quieto, arde entera. Los demás la ven siempre entera.
9. Con muchas auras juntas, las ajenas llevan menos capas.

## Órbita 20 · escenarios aparte con modelado, materiales y luz de verdad

> «Arreglaste lo del bloom y eso en el de ippo y otros? También el de ippo y aquellos que usen escenarios a parte por ejemplo los de boxeo y eso si detalles mejor esas zonas con buena iluminación etc texturas buenas y modelado quedaría muy god»

Qué estaba mal: los lugares de los recuerdos eran bloques lisos dibujados cuadro a cuadro, sin sombra ni material. Un personaje bien animado delante de una pared plana se ve barato.

1. El escenario se arma una sola vez con piezas fijas, material de Roblox y sombras. Se guarda y sólo entra al mundo en su toma. Lo que se mueve cuadro a cuadro es la acción, no la pared.
2. Se modela para la cámara que lo va a mirar: primero se saca la lista de posiciones y lentes de cada toma, después se decide qué lleva detalle y qué es silueta.
3. Tres planos siempre: algo cerca que se corta con el borde, el lugar de la acción, y un fondo con forma propia (ventanal, tribuna, faro, lomas).
4. Cada lugar cuenta su oficio con objetos: guantes colgados, copas, mancuernas, banquito y balde en el rincón, sogas con fundas, remos con apoyo.
5. Cada lugar tiene su luz: dirección del sol, color de la sombra y bruma. Se cambia sólo para quien mira la escena y se devuelve al terminar.
6. En un corte nuevo se vuelve a apuntar la luz según la cámara. La luz de tres cuartos dibuja el volumen; la de frente lo aplana.
7. El rojo muy saturado se come el sombreado. El cuero va oscuro y la luz lo sube.
8. Un cielo amarillo multiplicado por una noche azul da verde oliva. Para la noche de estadio, bruma azul.
9. Tinta blanca hecha con esferas: si cada esfera recibe luz parecen uvas. Se pinta el tono según el lugar que ocupa en la masa: arriba clara y adelante, abajo violeta y atrás.
10. Tope del blanco: una capa finita oscura sobre la imagen. El negro queda igual y el blanco nunca llega a 255, tenga el celular el bloom que tenga. Sirve también para las escenas en blanco y negro, sin tocarlas.
11. Sentado en un bote, el pie apoya en el piso del bote: se gira la pierna desde la rodilla, no se la deja atravesar el casco.

12. **Medir hasta el último golpe.** El remate de la ulti de Gojo (44,6 s) seguía 83 % quemado cuando todo lo anterior ya daba 0–3 %: los cuadros de impacto en blanco se miden aparte. Se arregla con un tope de pantalla (capa azul noche fina), no sacando la escena.

## Órbita 21 · pistolero propio, yegua y accesorios de verdad

Palabras del dueño: «No es necesario que sea literalmente un entorno nuevo puede ser el mismo que el mundo del bloxhaven y el cura puede ser un R6 y vos buscas los accesorios no hagas procedural». Y sobre el sombrero: que lo modele yo en Blender y lo pase.

- **Las escenas pasan donde está parado el jugador.** Nada de decorados nuevos en el cielo: el lugar lo elige el código (piso parejo, cámara sin paredes) y sólo se suma lo que el personaje usa (acá, un banco).
- **Los personajes secundarios son R6 de Roblox vestidos con el catálogo**, armados por el servidor con `HumanoidDescription` (camisa, pantalón) y con pelo, barba y anteojos puestos como mallas del catálogo. Barba o pelo hechos con óvalos se ven baratos. Para encanecer un pelo del catálogo: misma malla, sin textura y con el color de la pieza.
- **Un animal no se arma con óvalos sueltos.** Se modela como un solo volumen sobre el esqueleto en reposo (sumas suaves + piel lisa), se corta por hueso con un poco de solape y cada pieza lleva las normales del volumen entero. Así no se ven las uniones. Lo que se mueve suelto no se lleva pliegues del vecino (si no, al galope aparecen solapitas en la garganta y en los codos).
- **La ropa sale del cuerpo:** manta, montura y correas son cáscaras a pocos centímetros de la piel. Los dibujos tejidos van en cuadros parejos con color por cara; el color por vértice sobre una malla reducida los borronea. Los bordes (ribete) van como un cordón aparte.
- **Original antes que copia:** si piden un personaje, su sombrero o su escena de otro juego, se hace uno propio con otra forma, otros colores y otra historia, y se avisa al principio.
- Toda tabla «por poder» necesita su fila para el poder nuevo: faltó la del volumen del aura y eso apagó el dibujo entero (sombrero, revólver y yegua invisibles).
- Los estados del jugador no se cortan por reloj de pared: un tirón de un segundo hacía que la yegua «abandonara» al jinete. Se cuentan cuadros sin mando con el paso limitado a 0,05 s.
- Adentro de una cinemática no salen números de daño, aunque un disparo de la escena toque a alguien.
- La ropa del catálogo puede tardar: el cuerpo de abajo va del color de la ropa, así nunca se lo ve desnudo.

### «Quiero que añadas en gráficos altos o sea máximos, iluminación volumétrica con sombras volumétricas»

- Va sólo con la barra de gráficos entera (`SavedQualityLevel` 10) y se apaga sola 25 s si el teléfono baja de 42 cuadros.
- **La luz con cuerpo se corta de verdad:** una grilla clavada en el mundo (no en la cámara) mira hacia el sol desde cada punto del piso. Si llega, nace un haz; si algo tapa, el haz termina en lo que tapa y abajo queda la franja de sombra en el aire. Las celdas de borde (una con luz al lado de una sin luz) pesan más: ahí el ojo lee el volumen.
- Contra el sol se ve mucho más que de espaldas; cerca de la cámara cada haz se apaga para no tapar.
- La ciudad no responde a `workspace:Raycast` (`CanQuery` apagado): se mira con sus cajas de choque (`Choque.rayo`). La gente se mira como cápsulas.
- Las luces de una escena: cálidas pero casi blancas. Un naranja saturado convierte la piel en naranja.
