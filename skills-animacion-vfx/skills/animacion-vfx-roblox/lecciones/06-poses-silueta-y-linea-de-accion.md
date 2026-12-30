# 06 · Poses: silueta, línea de acción y peso

## La prueba de la silueta

Pintá los dos personajes de negro. ¿Se entiende quién pega, con qué y a dónde? Si no, ningún efecto lo salva.
En el motor: `@ fx impacto 30 255 255 255 0 0 0` en el cuadro que quieras revisar y renderizá ese solo cuadro.

Reglas que salen de los clips:

1. **El brazo que pega se ve entero**, separado del torso, contra el cielo o contra el piso liso.
2. **Hueco entre los cuerpos** en el contacto: se tocan en un solo punto.
3. **Silueta nueva cada 2 cuadros** en la acción (221531 la cambia cada 1 o 2; 221532, cada 5 en los intercambios lejanos).
4. **La cabeza se ve**: si el hombro la tapa, inclinala o girala.

## La línea de acción

Una sola curva desde la cabeza hasta el pie de apoyo. En R6 se arma con cuatro cosas:

| Parte | Qué aporta |
|---|---|
| Cabeza | sigue la curva o la quiebra a propósito (mirar para atrás) |
| Torso (`inclina`, `ladea`) | el tramo del medio, el más importante |
| Pierna de atrás | la continuación recta |
| Pierna de adelante | el contrapeso |

- **C**: el cuerpo entero se curva hacia un lado. Anticipación, recibir un golpe en la panza.
- **Arco al revés**: pecho afuera, cabeza y piernas atrás. Justo antes de pegar para abajo; recibir un uppercut.
- **Recta en diagonal**: el golpe en sí, la embestida.
- **S**: relajado, canchero.

**La fuerza está en el cambio de una a otra.** Anticipación en C → golpe en recta diagonal → remate en C invertida. Si las tres poses tienen la misma línea, no
hay golpe aunque el brazo se mueva.

## Números de torso que funcionan

| Situación | altura z | giro respecto del rival | inclina | ladea |
|---|---|---|---|---|
| De pie, neutro | 2,9 | 0–20° | 2–6 | 2–4 |
| Guardia | 2,6 | 20–40° | 8–12 | 4 |
| Anticipación grande | 1,9–2,2 | 60–95° para atrás | −14 a −18 | 18–24 |
| Contacto de piña | 2,1–2,3 | **30–45° pasado** | 24–32 | −14 |
| Aguante después | 2,0–2,2 | 45–55° pasado | 28–34 | −16 |
| Corriendo | 2,1–2,7 | 0 | 55–62 | ±12 |
| Agachado de caída | 1,5 | libre | 40–50 | libre |
| Volando para atrás | 3,5–5 | 180° del atacante | −20 a −70 | 20–40 |
| En el piso | 0,52 | | ±90 | 3 |

Los principiantes dejan el torso entre 0 y 15° de inclinación. En los clips pasa la mayor parte de la acción **entre 30 y 70**.

## Peso y apoyo

1. El centro del torso cae **entre los dos pies** si está quieto, y **fuera** de ellos si se está moviendo o por caerse.
2. Los pies apoyados no patinan. En el motor: `D` / `I` clavan el pie en el piso.
3. En la anticipación el peso va al pie de atrás; en el contacto, al de adelante, y el de atrás se despega o se arrastra.
4. Cuanto más ancha la base (0,9–1 a los lados, 1,4–1,6 atrás), más fuerte el golpe.

## Asimetría

Revisá cuatro pares: brazos, piernas, inclinación (un eje vertical también puede ser una decisión) y cabeza contra torso. Con tres distintos ya alcanza.

## Paso a paso para construir una pose fuerte

1. Escribí la intención en una palabra: *cargar*, *aplastar*, *burlarse*.
2. Dibujá la línea de acción.
3. Torso: altura primero, después inclinación, después giro, después ladeo.
4. Pies: dónde se apoyan para que eso no se caiga (o para que se caiga).
5. Cabeza: a dónde mira. Casi siempre al rival, aunque el cuerpo vaya para otro lado.
6. Brazo que manda.
7. Brazo libre, **en contra** del que manda.
8. Rolido de los dos antebrazos.
9. Prueba de silueta. Si falla, corregí el torso, no el brazo.
10. Empujala un 30 % más (lección 07).
