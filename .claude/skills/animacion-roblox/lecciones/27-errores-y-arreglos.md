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

## De estudio

| Error | Arreglo |
|---|---|
| Decir que algo cae «cada 9 cuadros» mirando de 2 en 2 | los golpes se miran de 1 en 1 |
| No anotar al autor | ver la tarjeta final |
| Confundir cuadros repetidos con cámara lenta | medir con `analiza.py` |

## Límite conocido

Todo se juzgó con **cuadros quietos en hojas** y con mediciones, nunca viendo el video correr. El ritmo se deduce contando. Por eso la opinión de una persona mirando el
avance es parte del proceso, no un trámite.

## Prueba «Tiza contra Teja» (hecha con un modelo más chico y menos esfuerzo)

| Falló | Por qué | Arreglo |
|---|---|---|
| El puño parecía no llegar nunca | llegaba (medía bien), pero quedaba enterrado dentro del cuerpo del rival, del lado de atrás | después del contacto la punta tiene que salir del lado de la cámara; `revisa.py` avisa «TAPADO». A ojo se diagnosticó mal («llega tarde»): medir antes de arreglar |
| La pasada de «solo torsos» se cortaba con `IndexError` | un muñeco sin ninguna clave de `h d i D I` | arreglado en `rig.py`: lo no escrito queda colgando |
| El desgarre deshacía los dos cuerpos y tapaba el esquive | `@ desgarre A R` parte todo lo que se mueve rápido, piernas incluidas | ponerlo sólo en quien pega y sólo 2 o 3 cuadros (todos los demás van en `sin`) |
| En la espera el rival tapaba la cabeza del que carga | los brazos del rival colgaban hacia adelante | en la espera, los brazos del que está encima van hacia atrás; mirar que se vean las DOS cabezas |
| El brazo «cargado» parecía señalar para el costado | estaba echado atrás pero horizontal | cargar un gancho desde abajo: el codo baja (`u` entre -1.0 y -1.2) |

## Poses para copiar (brazos `p a r [afuera adelante arriba]`; `p` 0 = colgando, 90 = al frente, 180 = arriba, negativo = atrás)

| Pose | Derecho `d` | Izquierdo `i` |
|---|---|---|
| Guardia | `100 -4 20 .1 .3 .1` | `96 -4 -30 .1 .5 .15` |
| Cargar gancho desde abajo | `124 -36 70 .2 .4 .2` (cubre la cara) | `-40 34 70 .35 -.3 -1.2` |
| Gancho al mentón (contacto) | `-38 40 -30 .35 -.2 .1` (se va atrás) | `>! -112 46 0 -.2 1.3 -.1` |
| Molinete del que perdió el equilibrio | `226 46 180 .2 .1 .3` | `148 56 -80 .3 .2 .2` |

## Segunda prueba «Miel contra Ceniza»

| Falló | Arreglo |
|---|---|
| La patada quedaba a 1.6 studs de la cabeza | `revisa.py` dice la distancia; se corrige moviendo el torso esa diferencia (no los ángulos al azar) |
| Llegaba, pero la pierna no se leía | despegar la pierna hacia adelante (`D^>! rumbo elevación .1 1.0 0`), inclinar el torso al otro lado y `@ exagera A 1.7` |
| En la carga no se notaba la vuelta | dar la espalda (giro ~130-165) antes de girar; la cabeza mira por el hombro |
| Al final, la cara tapada por el propio antebrazo | `revisa.py` lo avisa («no se ve ninguna cara») |

Flujo corto: copiar `ejercicios/00-plantilla.txt` → `python scripts/revisa.py guion.txt` hasta TODO BIEN → `python scripts/haz.py guion.txt salida -e 20 -s 1 -c 0-96:4` para mirar → `python scripts/final.py guion.txt salida --audio son.txt --congela 46:4`.
`@ desgarre A fuerza .8 en 45-45` lo limita a esos cuadros (ya no hace falta `sin …`).
