# 01 · El cuerpo R6 y las coordenadas

## Las seis piezas

Un R6 son seis bloques unidos por cinco articulaciones (`Motor6D`). No tiene codos, rodillas, cintura ni manos. **Un stud es la unidad.**

| N.º | Pieza | Medida (studs) | Cuelga de | Articulación | Pivote en el torso | Del pivote al centro de la pieza |
|---|---|---|---|---|---|---|
| 0 | Torso | 2 × 1 × 2 | raíz | RootJoint | — | — |
| 1 | Cabeza | cilindro de radio 0,64 y alto 1,28 | torso | Neck | (0, 0, +1) | (0, 0, +0,5) |
| 2 | Brazo derecho | 1 × 1 × 2 | torso | Right Shoulder | (−1, 0, +0,5) | (−0,5, 0, −0,5) |
| 3 | Brazo izquierdo | 1 × 1 × 2 | torso | Left Shoulder | (+1, 0, +0,5) | (+0,5, 0, −0,5) |
| 4 | Pierna derecha | 1 × 1 × 2 | torso | Right Hip | (−1, 0, −1) | (+0,5, 0, −1) |
| 5 | Pierna izquierda | 1 × 1 × 2 | torso | Left Hip | (+1, 0, −1) | (−0,5, 0, −1) |

Pivotes escritos en los ejes de Blender que se usan acá (abajo). Fijate en dos cosas:

- El pivote del hombro está **en el costado del torso y medio stud debajo del borde**, no en la esquina. Por eso al levantar el brazo el
  hombro no sube: la pieza rota alrededor de un punto metido en el cuerpo.
- El pivote de la cadera está en el **costado**, no en el medio de la pierna. Al abrir las piernas parece que se separan de más. Es normal.

De pie: piernas de 0 a 2, torso de 2 a 4 (centro en **z = 3**), cabeza hasta ~5,2.

## Ejes: Blender y Roblox

| | Blender (scripts de esta skill) | Roblox |
|---|---|---|
| Arriba | +Z | +Y |
| Hacia dónde mira el personaje sin girar | −Y | −Z |
| Su derecha | −X | +X |
| Piso | z = 0 | la altura del piso de cada lugar |

Conversión de un punto: `x_roblox = −x`, `y_roblox = z`, `z_roblox = y`. La hace sola `scripts/a_roblox.py`.

## Los ángulos que se usan para escribir poses

| Palabra | Qué es | Positivo |
|---|---|---|
| **giro** | rotación del cuerpo alrededor del eje vertical | 0 mira a −Y (a la cámara típica), 90 mira a +X (derecha de la pantalla), 180 de espaldas |
| **inclina** | volcarse hacia adelante o atrás | adelante |
| **ladea** | caerse de costado | hacia su **izquierda** (medido en la escena: baja el hombro izquierdo y sube el derecho) |
| **p** (brazos y piernas) | balanceo de adelante hacia atrás | 0 cuelga, 90 adelante, 180 arriba, −60 atrás |
| **a** | abrir | hacia afuera; negativo cruza el cuerpo |
| **r** | rolido: girar el bloque sobre su propio eje | |

## Tres consecuencias que cambian cómo se anima

1. **No hay codo: cada brazo es una línea.** La única manera de mostrar flexión es rotar toda la pieza y mover el hombro con el torso. El
   dueño lo resume así: el brazo de R6 se trata como **antebrazo, de codo a mano** (lección 05).
2. **No hay cintura: el torso es una caja.** Todo lo que un cuerpo real hace con la columna, acá lo hacen la inclinación del torso, la cabeza que
   compensa y las piernas que se abren.
3. **Son bloques: se leen por sus caras.** Una caja vista exactamente de frente es un cuadrado sin información. Girala 15 o 20° para que se vean dos
   caras y aparece el volumen.

## Lo que R6 sí permite y un cuerpo real no

- Las piezas **se atraviesan** sin que quede mal: en movimiento nadie lo nota y muchas veces da la mejor silueta.
- Las piezas **se separan** del torso. En Studio, `Motor6D` guarda posición además de rotación; alcanza con mover la pieza.
- Las piezas **giran sobre su eje** cuantas vueltas haga falta.

## Comprobar las medidas en tu propio juego

En la barra de comandos de Studio, con el rig seleccionado:

```lua
for _, m in game.Selection:Get()[1]:GetDescendants() do if m:IsA("Motor6D") then print(m.Name, m.C0, "|", m.C1) end end
```

Los valores de la tabla son los del R6 estándar. Un rig modificado (tamaños cambiados, armas con su propio `Motor6D`) puede tener otros.
