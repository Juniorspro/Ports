# 27 · Errores que ya se cometieron, y cómo se arreglaron

## De movimiento

| Error | Causa | Arreglo |
|---|---|---|
| Robótico | todo llega junto, IK | FK + desfase + resortes |
| Puño al piso con el torso volcado | el ángulo es relativo al torso | apuntar al mundo (`>`) |
| Brazo que tapa la pantalla | abierto hacia la cámara | moverlo en el plano de la vista, o correr la cámara |
| Mano levantada como un poste | mismo ángulo 12 cuadros | tres poses distintas + rolido |
| Martillo flotando durante la palanca | el cuerpo subía y el arma con él | cuenta `p − inclina`; comprobar la altura cuadro por cuadro |
| Rival caído encima del atacante | aterrizaba a 0,6 studs | alejar la caída a 4 o más |
| Rival fuera de encuadre al final | la cámara no lo siguió | segunda clave 25 cuadros después |
| Espantapájaros al terminar | los dos brazos colgando iguales | torso a 3/4, un brazo adelante y otro atrás |
| Tela que se da vuelta sobre la cabeza | poca amortiguación | más freno, más gravedad, y no dejarla plegarse |
| Un brazo que cuelga aparece levantado al lado de la cabeza | el torso ladeado para el otro lado: `ladea +` cae hacia su **izquierda** y sube el hombro derecho | para bajar el hombro derecho, `ladea` negativo |
| El rival sube derecho como un cohete | recorre más en alto que en largo en los 2 primeros cuadros y ya no está doblado | la clave de +2 cuadros sigue doblada (`inclina` 34) y avanza más en x que en z |
| No se ve dónde pegó | la guardia del rival, del lado de la cámara, tapa el contacto | en el susto, que ese brazo quede abajo; cubrirse con el otro |
| Esquive que es una pelota de brazos | los dos cuerpos a la misma altura y el brazo cercano cruzado | separar en altura (1,2 contra 2,9), el brazo cercano colgando y sostener el puño pasado 3 cuadros |
| Las piernas se meten en el torso en las posturas bajas | la pierna mide 2 y la cadera quedó a menos de 2 del pie | subir el torso o abrir los pies; medirlo con `scripts/mide_espera.py` |

## De efectos

| Error | Arreglo |
|---|---|
| Destellos que tapan a los personajes | 3–5 studs como mucho, 3 a 5 cuadros |
| El halo muestra un rectángulo | la transparencia llega a cero 26 píxeles antes del borde |
| Estallido colocado en la mano cuando ya se había ido | en los golpes con cuadros de impacto, dar el lugar en coordenadas del mundo |
| Fuego que cubre medio brazo | elegir la carta (costado o frente) según el valor **absoluto** del ángulo con la cámara |
| Fuego lavado de día | bajar la intensidad a la mitad |
| Anillo que se ve como una línea | inclinar el eje hacia la cámara |
| Smears en los cuadros de impacto | excluirlos (`sin`) |
| Rayo del color equivocado | un color de poder por personaje, definido una sola vez |
| Texto tapado por el protagonista | revisar el texto con la pose de ese cuadro |

## De herramientas

| Error | Arreglo |
|---|---|
| `sonido.py` falla con la primera línea `#` | sacar el comentario o usar `video.py --audio` |
| Un valor inválido deja mudo todo el audio | una potencia de un número negativo diminuto da NaN: `max(0, …)` y comprobar que todo sea finito |
| Cambié el guion y el video sale igual | borrar la carpeta `cuadros` |
| Reemplazo de texto que no encuentra la línea | los espacios varían: buscar por cuadro y personaje |
| Búsqueda de loop que tarda minutos | comparar miniaturas de 20×16, no el cuadro entero |
| Optimizador que se pierde | darle una pose de partida marcada a mano |
| Un proceso con 4 hilos rinde menos que 4 procesos con 1 | uno por núcleo |
| **El cocinador de golpes sólo andaba en una computadora** | tenía una carpeta fija escrita adentro. Todo camino sale de donde está el archivo, y antes de entregar se prueba desde una copia en otra carpeta |
| El guion dice una cosa y el juego toca otra | había dos copias del dato. Una sola fuente y el resto se genera |

## Del juego

| Error | Arreglo |
|---|---|
| Caminar hasta el borde del techo te tira o te teletransporta | mirar el piso del lugar nuevo antes de mover (lección 34) |
| Una rendija de un metro frena al jugador | si hay piso un paso más adelante, se pasa |
| El auto te deja mirando la luneta | la animación termina con el giro del asiento |
| El aterrizaje se repite al saltar corriendo | cada animación de una pasada avisa que terminó |
| De noche los muñecos quedan negros | luz puntual del lado de la cámara y ambiente mínimo 95 |
| Suelo o grietas flotando en la punta de un edificio | recortar el dibujo contra el borde real de la superficie |
| Se atraviesan techos en punta y colectivos | la caja de choque sale de la malla, no de una caja a ojo |
| Los pasos suenan a pasto en la vereda | el mapa de suelos se genera del mismo plano que la ciudad |
| Un efecto nuevo nunca aparece y no hay error | el módulo cargó pero nadie lo llama: anotar cuando arranca |

## De estudio

| Error | Arreglo |
|---|---|
| Decir que algo cae «cada 9 cuadros» mirando de 2 en 2 | los golpes se miran de 1 en 1 |
| No anotar al autor | ver la tarjeta final |
| Confundir cuadros repetidos con cámara lenta | medir con `analiza.py` |

## Límite conocido

Todo se juzgó con **cuadros quietos en hojas** y con mediciones, nunca viendo el video correr. El ritmo se deduce contando. Por eso la opinión de una persona mirando el
avance es parte del proceso, no un trámite.

## Pruebas nuevas de diagnóstico

| Síntoma | Comprobación | Ajuste |
|---|---|---|
| El golpe pierde un dibujo al comprimir | Decodificá el MP4 numerado con `pruebas/montaje.py` | Usá `video.py` con frecuencia de entrada explícita |
| El torso retrocede medio cuadro en cada paso de cámara | Proyectá un punto en la imagen final | Usá `trayecto` en vuelo o corregí el seguimiento de la cámara |
| Dos canales caen juntos al aplicar demora | Revisá fechas antes y después de `retrasa` | Separá las claves libres y conservá el anclaje |
| El rizo desaparece al exportar | Compará el alfa a 63, 127 y 191 | Cambiá ancho y forma antes de aumentar el halo |
| La patada al aire parece un acierto | Quitá fogonazo, congelado y acento de choque | Revisá la distancia, el sonido y la cabeza que esquiva |
| Las filas del reloj difieren del encabezado | Revisá PTS, último cuadro visible y lista de edición | Informá ambas cuentas y anotá los cuadros presentados |
