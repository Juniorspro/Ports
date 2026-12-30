# 04 · Soltura: que no se sienta robótico

## Por qué se siente robótico

Se comparó la versión rechazada contra los clips y aparecieron tres causas, siempre las mismas:

1. **Todas las partes llegaban a la pose en el mismo cuadro.** Es lo que pasa por defecto si ponés todas las claves juntas.
2. **Los golpes estaban espaciados casi parejos.**
3. **La cámara miraba casi siempre de costado y plana.**

Y una cuarta, de método: los brazos estaban puestos con **IK** (la mano clavada en un punto), así que se movían duros y en línea recta.

## Los siete arreglos, en orden

### 1. FK, no IK
Rotá el brazo desde el hombro y la pierna desde la cadera. La mano llega a donde llega. Con FK las trayectorias salen en arco solas.
IK sólo sirve para **un pie apoyado** o una mano agarrada a algo fijo.

### 2. Primero el torso y la raíz
Animá la escena entera **sólo con el torso**, con los brazos colgando muertos. Si el torso solo ya cuenta el golpe, vas bien. Si no, ningún brazo lo
arregla.

### 3. Desfasar
| Parte | Demora |
|---|---|
| Torso | 0 |
| Antebrazo derecho | +1 a 2 cuadros |
| Antebrazo izquierdo | +2 a 3 |
| Cabeza | +2 a 4 |
| Tela, pelo, cadena | +3 a 6 |

En Moon o en el Animation Editor: seleccioná todas las claves del brazo derecho y corrélas 1 o 2 cuadros; las del izquierdo, 2 o 3; la cabeza al
final. **Es la mejora más grande por minuto invertido.**

**Excepción: el contacto.** En el cuadro del golpe, el brazo que pega y el torso llegan **juntos y exactos**. El desfase va antes y después.
**Otra excepción:** en una mirada o un susto, la cabeza va **primera** (221649, cuadro 1569).

### 4. Pasarse y volver
Ninguna parte frena en la pose: se pasa 10 a 25 %, vuelve, y asienta. A mano son dos claves más: la pasada (2 a 4 cuadros después) y el asentamiento (4 a 8
más).

### 5. Nada queda quieto
Un aguante de 30 cuadros con dos claves iguales se ve congelado. Poné la segunda un poco **más lejos en la misma dirección**: el torso 0,1 a 0,3 studs más,
los ángulos 3 a 8° más.

### 6. Contraposición
Si el hombro derecho va adelante, la cadera derecha va atrás; si el torso ladea a la derecha, la cabeza ladea a la izquierda. En R6 la cadera no existe:
la contraposición la hacen las piernas y la cabeza.

### 7. Las dos mitades del cuerpo, distintas
Un brazo cierra mientras el otro abre. Una pierna empuja y la otra cuelga. Si se puede espejar la pose, está mal.

## Cómo lo hace el motor (`rig.py`)

Cada parte es una **masa con resorte** que persigue la pose escrita. El resorte da las tres cosas a la vez: llega tarde, se pasa y vuelve.

| Parte | Frecuencia ω | Amortiguación ζ | Se siente |
|---|---|---|---|
| Giro del torso | 31 | 0,50 | firme, con una pasada chica |
| Cabeza | 21 | 0,42 | latigazo |
| Mano | 18 | 0,40 | floja, la que más se pasa |
| Codo | 25 | 0,46 | algo menos |
| Rolido del antebrazo | 16 | 0,45 | sigue girando después de frenar |
| Pie / cadera en vuelo | 34 / 44 | 0,50 / 0,60 | casi firme |

ω más grande = más rápido en llegar; ζ más chico = más rebote. Con ζ = 1 no se pasa nunca.

En los contactos (`!`) el resorte se anula: la pose escrita pesa 1 en ese cuadro, 0,72 y 0,35 en los dos anteriores, y 0,45 y 0,12 en los dos siguientes.
Así el golpe cae exacto y se suelta enseguida.

Además: `vaiven` suma un temblor lentísimo (menos de una décima de stud), el antebrazo **gira sobre su eje según la velocidad de la mano**, y se estira cuando
va muy rápido.

`soltura 0` apaga el vaivén y el giro agregado; `soltura 1` es lo normal; más de 1 agranda el temblor y el giro agregado.

## Las mismas cuentas, a mano

Valores de ejemplo para un brazo que va de 0° a 90° en el cuadro 20:

| Cuadro | Sin soltura | Con soltura |
|---|---|---|
| 16 | 0° | −8° (se va un poco para atrás) |
| 20 | 90° | 70° |
| 22 | 90° | 104° (se pasó) |
| 25 | 90° | 86° |
| 30 | 90° | 91° |
| 45 | 90° | 94° (deriva) |

## Prueba de soltura

1. Tapá los brazos del dibujo con la mano. ¿El torso cuenta la historia?
2. Poné la hoja de control de 1 en 1 en el golpe. ¿Hay algún par de cuadros donde se mueva todo el cuerpo y en el siguiente nada? Falta desfase.
3. Apagá el sonido y mirá la mano libre. ¿Hace algo?
4. ¿Los aguantes derivan?

## Cuando los dos extremos sí deben llegar juntos

En una defensa, fijá ambas superficies de contacto. Dejá que el pecho y el hombro absorban la carga. En una reacción que empieza por la mirada, colocá la clave de cabeza antes de la de torso y controlá si la demora automática la corrió. El sufijo `!` fija la fecha y el contacto. En una preparación larga, repartí el desfase sólo entre las piezas que están libres. Abrí P000, F76 a F84.
