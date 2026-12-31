# 05 · Los brazos de R6: antebrazos sueltos

El brazo de R6 se trata de codo a mano, no como brazo entero. Muchas veces va suelto, gira sobre su eje, cruza el cuerpo o se separa de él. Mirando los clips cuadro por cuadro se confirma en todos.

## La idea

El bloque del brazo mide 2 studs. Si lo pensás como un brazo entero, el personaje tiene brazos cortos y duros. Si lo pensás como **el antebrazo**, el
extremo de arriba es **el codo**, el de abajo es **la mano**, y el brazo de arriba no se dibuja: se imagina.

Entonces el extremo de arriba **no tiene por qué estar en el hombro**. Puede estar donde estaría el codo.

> Las piernas tienen la misma regla, de **rodilla a pie**: [lección 63](63-las-piernas-canillas-sueltas.md).

## Las cuatro libertades

| Libertad | Cuándo se usa | Cuánto |
|---|---|---|
| **Separarse** del hombro | golpe largo, brazos arriba, guardia | 0,2 a 0,5 studs normal; hasta 1 o 1,6 en el golpe grande |
| **Atravesar** el torso o la cabeza | cruzar un gancho, guardia cerrada, envolver | sin límite; la silueta manda |
| **Girar sobre su eje** | cuando la orientación aclara el viaje | 30 a 90° por golpe; varias vueltas en un lanzamiento |
| **Estirarse** | 1 cuadro, el más rápido | hasta 40 %, afinándolo |

En el cuadro del contacto y en los aguantes largos, la separación baja: si no, se lee como un brazo cortado.

## Poses de antebrazo que funcionan

Los números son `p a r [s f u]` (balanceo, abrir, rolido, y cuánto se despega **el codo** hacia afuera, adelante y arriba). Son del motor de texto. Las mismas poses escritas por codo y mano, dibujadas, están en la [lámina](../ejemplos/laminas/poses-codo-mano-rodilla-pie.jpg) y en `scripts/actuacion/puntos.py` (`BR`).

| Pose | Antebrazo | Lectura |
|---|---|---|
| Colgado natural | `4 10 0` | nunca exactamente 0: 4 a 10° afuera |
| Guardia de boxeo | `148 -8 25 .05 .70 -.35` | codo adelante y abajo, puño a la altura de la cara |
| Guardia baja, abierta | `100 -6 -35 .1 .55 .1` | más agresiva |
| Armado de piña recta | `-82 54 72 .4 -.25 .42` | atrás, abierto para que se vea en silueta |
| Armado por encima de la cabeza | `190 34 90 .4 -.5 .7` | hachazo, talón |
| Piña recta | `>! 92 6 200 .2 .9 .1` | apuntada al mundo, codo 0,9 adelante, puño girado |
| Gancho | `-28 26` → `70 30` → `130 -30` | tres poses: atrás abajo, costado, cruzado |
| Uppercut | `-44 30 50` → `150 -10 210` | de atrás abajo a arriba adelante |
| Brazo libre al pegar | `-56 40 -88 .28 -.15 .1` | **se va para el lado contrario** y gira al revés |
| Relajado con intención | `28 32 34` | apenas adelante y abierto |

## Los errores típicos

1. **Los dos brazos en cruz.** Pasa cuando se abren a 90° los dos: parece un espantapájaros. Un brazo nunca copia al otro.
2. **El brazo hacia la cámara.** Se vuelve un cubo gigante que tapa todo. Movelo sobre todo en el plano que ve la cámara. Un cuadro o dos hacia la cámara
   es un efecto buenísimo; diez son un estorbo.
3. **Con el torso volcado, «90°» no es horizontal.** El brazo está puesto respecto del torso: si el torso inclina 40°, un brazo a 90 apunta 40° para abajo y
   el puño termina en el piso. Sumá la inclinación, o usá `>` que apunta al mundo.
4. **El hombro clavado.** Si el extremo de arriba no se mueve nunca del hombro, el brazo rota como una aguja de reloj.
5. **Rolido cero.** El bloque siempre muestra la misma cara y parece pegado. Probá 20 a 40° en guardia y conservá el plano de la palma al sostener algo.

## Paso a paso: una piña con antebrazo suelto

1. **Torso** en la pose armada: girado hacia el lado del brazo, hundido, inclinado atrás.
2. **Antebrazo que pega**: atrás y **abierto** (que se vea separado del cuerpo), codo despegado 0,4, rolido 70°.
3. **Antebrazo libre**: adelante, apuntando al rival. Es la mira.
4. Contacto: el torso gira 130° en 3 o 4 cuadros. El antebrazo va **detrás del torso** 1 cuadro y llega junto en el contacto.
5. En el contacto, el codo se adelanta 0,9 studs: la mano llega más lejos de lo que el cuerpo permite, y nadie lo cuestiona.
6. El rolido pasa de 70 a 200: el puño entra girando.
7. El libre sale disparado hacia atrás **al mismo tiempo**: es lo que le da torsión.
8. Después: el que pegó sigue de largo, baja y cruza el cuerpo; el libre tarda 3 cuadros más en frenar.

Está escrito en `ejercicios/03-pina-con-anticipacion.txt`.

## En Studio y en Moon

- Para separar el brazo, **mové la pieza**, no sólo la rotes. La pose guarda la posición.
- Para girar sobre su eje, rotá en el eje largo de la pieza en espacio **local**.
- Más de media vuelta entre dos claves: Studio toma el camino corto. Poné una clave intermedia cada 120° como mucho.
