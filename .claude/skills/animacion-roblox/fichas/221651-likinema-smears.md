# 221651 · likinema · «Diarios de animación, día 23»: los smears

253 cuadros, voz en español. Dice, en esencia, que los *smears* son **fotogramas deformados que dan velocidad y fluidez al movimiento sin dibujar cada paso
intermedio**.

## Qué se ve

- Una pelota recorre un **arco** y una **recta**, con las marcas de espaciado a la vista.
- Primero están todas las posiciones superpuestas: juntas en las puntas y separadas en el medio (218 en adelante, una por una).
- En las puntas (lento) la pelota es un **círculo normal**.
- En el medio (rápido) se convierte en una **gota**: la cabeza redonda en la posición nueva y una cola que apunta a la vieja, a veces **con jirones**.
- En el arco, la gota **se curva siguiendo la trayectoria** (230 y 238–240).

| Zona | Distancia entre posiciones | Dibujo |
|---|---|---|
| Arranque | chica | círculo |
| Aceleración | media | gota corta (228) |
| Máxima velocidad | grande | gota larga con cola (230, 240) |
| Frenada | media | gota corta o jirones |
| Llegada | chica | círculo |

## Reglas que salen de ahí

1. El smear aparece **sólo donde el hueco entre posiciones es más grande que el objeto**.
2. La parte llena está **adelante** (donde está ahora); la cola, donde estuvo.
3. La cola sigue el arco, no la recta.
4. Dura **1 cuadro por posición**. Si se queda 3, parece una mancha pegada.
5. Mismo color que el objeto: es el objeto deformado, no un efecto encima.

En R6 las piezas son bloques: la gota se arma con una malla aparte del mismo material (`VFX.barrido`, `@ smear A R` en un guion) o con un
bloque estirado. Detalle en `lecciones/07-exageracion-y-smears.md`.
