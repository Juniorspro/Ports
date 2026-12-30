# 01 · El cuerpo R6 y sus poses

## La regla que manda
En R6 hay seis bloques. **El del brazo es el antebrazo (codo → mano) y el de la pierna es la canilla (rodilla → pie).** El brazo de arriba y el muslo no se dibujan: se imaginan. Si un bloque gira como un palo desde el hombro o la cadera, se ve de juguete.

Cada miembro se escribe con **dos puntas y una torsión**. Si la herramienta sólo deja escribir ángulos, primero se cambia la herramienta: [`puntos.py`](../scripts/actuacion/puntos.py) y [`R6.luau`](../scripts/roblox/R6.luau) trabajan así.

- El codo viaja: abajo y afuera en la guardia, atrás en la carga, adelante en el golpe.
- La rodilla viaja: sube y se adelanta antes de que salga el pie.
- El bloque se despega del cuerpo entre 0,2 y 0,5 studs (hasta 1,6 en un golpe grande). Puede cruzar el torso 1 o 2 cuadros de paso; en una pose sostenida, no.
- Gira sobre su eje de 30° a 90° por golpe, y de 70° a 200° en un recto. Sin ese giro parece una imagen pegada.
- Largo: 1 es normal y 1,34 es el tope. Para llegar más lejos **se acerca el cuerpo**, no se estira el brazo.

## Medidas
Torso 2×2×1 · cabeza 1,2 · brazos y piernas 1×2×1 · parado, el centro del torso está a 3 studs del piso. El frente es −Z.

| Situación | Altura del torso | Inclinación |
|---|---|---|
| Parado | 3,0 | 0–5° |
| Guardia | 2,6–2,75 | 8–12° |
| Carga grande | 1,9–2,2 | −14 a −18°, con 60–95° de giro hacia atrás |
| Contacto | 2,1–2,6 | 16–34°, el giro pasa 30–45° del blanco |
| Carrera | 2,6–2,9 | 20–35°; sprint 55–62° |
| Caída / tirado | 1,5 / 0,5 | libre |

La guardia no es la pose más baja. Si el cuerpo ya está hundido, no queda nada para cargar.

## Biblioteca de poses
Números: (afuera, arriba, adelante) en studs desde el centro del torso. La izquierda se espeja sola. Es la misma tabla de `puntos.py` (`BR`, `PI`) y de `R6.luau` (`R6.BRAZO`, `R6.PIERNA`).

| Brazo | Codo | Mano | Giro |
|---|---|---|---|
| cae | 1.52 .92 −.02 | 1.56 −1.05 .22 | 8 |
| guarda | 1.4 −.42 .5 | .88 .95 1.95 | 40 |
| carga | 1.62 .42 −1.15 | 1.42 −.3 .68 | 70 |
| cargaL (larga) | 1.75 .62 −1.75 | 1.5 −.1 .05 | 80 |
| recto | .85 .5 1.22 | .3 .55 3.15 | 200 |
| gancho | 1.85 .45 .95 | .15 .62 2 | 110 |
| upper | 1 −.35 1.35 | .45 1.35 2.35 | 150 |
| codo | .55 .85 1.75 | 1.75 .35 .25 | 90 |
| atras | 1.62 .45 −.35 | 1.85 −.75 −1.85 | −20 |
| abre | 1.62 .7 .05 | 3.35 1.05 −.55 | −40 |
| cubre | 1.05 0 1.05 | .35 1.55 1.95 | 80 |

| Pierna | Rodilla | Pie |
|---|---|---|
| medio | .5 −.85 .55 | .52 −2.65 −.25 |
| cuelga | .5 −1 .1 | .55 −2.95 −.12 |
| rodilla (al pecho) | .42 −.1 1.65 | .5 −1.75 .6 |
| pliega (salto) | .52 −.55 1.05 | .55 −2.05 −.18 |
| patea | .35 −.45 1.1 | .2 −.05 3.05 |
| pateaA (alta) | .38 .05 1.05 | .25 1.55 2.4 |
| lado | 1.05 −.65 .35 | 3 −.35 .45 |
| hacha | .32 .55 .85 | .25 2.35 1.55 |
| atras | .5 −1.15 −.05 | .58 −1.95 −1.8 |
| encoge | .55 −.35 1.15 | .6 −1.75 −.45 |

## Silueta
- Escribí primero el torso solo. Si no se entiende quién pega y quién recibe, los brazos no lo van a salvar.
- Línea de acción: C cerrada (carga) → recta en diagonal (golpe) → C al revés (sigue de largo). Tres poses con la misma línea son una sola pose.
- Mostrá dos caras de cada bloque. De frente o de canto exacto queda plano.
- Pose correcta → empujala 30 % → volvé a empujarla. Primero el torso, después los pies y al final el brazo contrario.
- **Nunca bajes el cuerpo abriendo las piernas de costado.** La de adelante hace de canilla y la de atrás se va para atrás.
- Rodilla al piso: canilla acostada y base del torso entre 1,0 y 1,3 studs. Más arriba, flota.

## La cuenta en Roblox
`Part1.CFrame = Part0.CFrame · C0 · Transform · C1⁻¹`, así que `Transform = C0⁻¹ · Part0⁻¹ · Part1 · C1`. Se escribe en **PreSimulation**: el Animator pisa Transform en cada cuadro y si escribís antes, se pierde. El torso se escribe primero, porque los demás cuelgan de él.

Más a fondo: [rig](../lecciones/01-rig-r6-y-coordenadas.md) · [brazos](../lecciones/05-los-brazos.md) · [silueta](../lecciones/06-poses-silueta-y-linea-de-accion.md) · [memoria de R6](../lecciones/62-animar-r6-goty.md)
