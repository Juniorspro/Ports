# 1 · Un corte que tiene profundidad

**Prueba de entrada.** Encendé Voltaje. En el panel izquierdo dejá sólo Remolino. Mirá el frente, el perfil, la espalda y una vista casi cenital a la misma escala. Si el filo parece un paréntesis idéntico en cada vista, el centro puede estar orbitando bien mientras el dibujo sigue pegado a la pantalla.

## Dibujar la trayectoria

Fijá el origen a los pies. Con eje vertical Y, definí la cabeza del corte por un ángulo, un radio, un aplastamiento en profundidad y una altura. El ángulo de cada punto posterior se atrasa según su distancia a la punta. La órbita de los tobillos se puede abrir hacia afuera. La de las costillas debe trepar y quebrarse antes de cruzar la cara.

Para un tramo de parámetro u entre a y b, llamá P a la posición y T a su derivada. El ancho y la dirección son decisiones independientes. Obtené los cuatro controles de una Bézier cúbica así.

    A = P(a)
    B = A + T(a) × (b − a) / 3
    D = P(b)
    C = D − T(b) × (b − a) / 3

En Roblox, poné el eje X del primer Attachment en la dirección de B−A y el del segundo en D−C. Las magnitudes de esos dos vectores dan CurveSize0 y CurveSize1. Si una tangente mide casi cero, usá la cuerda del arco. Si tampoco hay cuerda, omití ese tramo. Una sola barra gigante tiende a plegarse al cambiar de cámara. Dividila cerca del mayor cambio de dirección.

## Caligrafía

- Reservá la superficie mayor al color medio. Interrumpí la sombra en la zona de compresión.
- Hacé que el vientre aparezca después de la punta. Abrí un diente hacia el interior y dejá que la línea caliente salga antes del final.
- Fijá la banda gruesa al plano de la órbita. Una costura fina orientada hacia cámara conserva un brillo al ver la banda de canto.
- Al soltar una astilla, dale la tangente de salida y un poco de caída. Dejá que envejezca mientras la cabeza continúa girando.

En Fulgor, la pista baja tarda aproximadamente 0,66 s en completar su ciclo de crecimiento en Voltaje. La segunda sube a otro ritmo. El período describe el cambio de forma. Una vuelta de 360° puede tardar otro tiempo. El giro continuo y la aceleración interna comparten un reloj. El código está en Efectos.luau, función rueda, y la construcción del Beam en Tinta.luau, función trazo.

**Criterio de aceptación.** En un lateral, la parte de atrás se oculta detrás de la pantorrilla y la delantera puede cruzar la espinilla. Al pausar, la punta, el ancho máximo y el desprendimiento se distinguen sin destello. Si al girar la cámara desaparece una línea entera, revisá los ejes del plano y la escala antes de duplicar el brillo.

---

[Índice de la skill](../SKILL.md)  ·  [Siguiente](02-auras.md)
