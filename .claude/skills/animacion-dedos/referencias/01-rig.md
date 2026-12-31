# 01 · El rig de la mano

**Piezas por mano: 16.** Una palma y 15 falanges. La palma va aparte del antebrazo para que la muñeca pueda doblar.

- Mano derecha en reposo: los dedos bajan por **-y**, la palma mira a **-z**, el pulgar sale por **+x**. La izquierda es
  el espejo: cambia el signo de x en los nudillos, en la separación y en las direcciones del pulgar.
- Los nudillos **no están en línea recta**: forman un arco. El del medio es el más bajo y salido, el del meñique el más
  alto. Con los nudillos alineados la mano parece un peine.
- Largos que se leen bien (en studs, para una mano de 0,55): falanges .235 / .155 / .135, multiplicadas por dedo:
  índice .94, medio 1.05, anular .98, meñique .80. El pulgar: .17 / .135 / .125, un 12 % más grueso.
- Cada pieza se modela con el pivote **en la articulación** y crece hacia -y. Así un giro en x es doblar, nada más.

**Una pose son 25 números:**

| Lugar | Qué es |
|---|---|
| 1–12 | por dedo (índice, medio, anular, meñique): nudillo, media, punta, en radianes |
| 13–16 | cuánto se separa cada dedo hacia los costados |
| 17–25 | tres direcciones (x, y, z) para las tres falanges del pulgar |

El pulgar va con **direcciones** y no con ángulos: su base gira en dos ejes a la vez y con ángulos sueltos termina
apuntando a cualquier lado. Decir «esta falange mira para allá» se entiende y se corrige a ojo.

**En un R6 común** no hay mano: agregala como accesorio soldado al extremo del brazo, respetando que el bloque del brazo
va del codo a la mano. En primera persona usá la misma mano que se ve de afuera.

**Costo.** Las falanges no llevan colisión ni sombra. Con más de seis personajes: dedos a 60 cuadros sólo para los de cerca,
a 20 para los de la media distancia y pose fija más lejos.
