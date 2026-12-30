# 02 · Tiempo, peso y smears

**Pesado en la carga, rápido en la descarga y nunca todo el cuerpo parado a la vez.**

## Tiempos que funcionan (cuadros de 60)
| Tramo | Cuadros |
|---|---|
| Carga de un golpe común | 8–14 en juego · 20–40 en cinemática |
| Aguante antes de soltar | 4–6, derivando |
| Descarga | 4–9 |
| Contacto | 1–2 exactos |
| Clavada | 5–10, siempre moviéndose algo |
| Recuperación | 10–20; en juego se puede cortar con la entrada siguiente |
| Pausa de impacto en juego | hasta 0,045 s. Cámara lenta sólo en cinemáticas |

- **Intervalos iguales = robot.** Ráfaga despareja (2-3-2-2-3-2), pausa que flota y recién ahí el golpe fuerte.
- **La salida de un golpe es la entrada del siguiente.** Si para encadenar hay que frenar, falta la causa.
- Un aguante deriva de 0,1 a 0,3 studs y de 3 a 8° en todas las piezas, siempre a favor de la intención.
- Sin aguante no hay smear: si la mano empieza a moverse 10 cuadros antes, llega despacio. En `puntos.py` está `queda(T, desde, hasta)`.

## Orden de llegada
Torso → brazo derecho (+2 a 4) → izquierdo (+4 a 6) → cabeza (+4 a 8) → tela y pelo (+6 a 12). Nunca dos en el mismo cuadro. Dos excepciones: en el **contacto** torso y miembro llegan juntos y exactos; en un **susto o una mirada** la cabeza sale primero.

## El peso lo pone la masa
Escribí intenciones (carga, sale, se hunde, sube) y dejá que un resorte agregue atraso, rebote y asentamiento. [`Peso.luau`](../scripts/roblox/Peso.luau) hace eso en el juego y `puntos.py` lo hace al hornear.

| Pieza | Frecuencia (rad/s) | Amortiguación | Se siente |
|---|---|---|---|
| Torso | 14–20 | .75–.9 | masa |
| Cabeza | 11–15 | .55–.7 | llega tarde y se pasa apenas |
| Brazos libres | 10–14 | .5–.65 | sueltos |
| Tela, pelo | 6–9 | .35–.5 | cuelgan |

En el cuadro del contacto el resorte se apaga (`T.golpe(cuadro)`): ahí la mano está exactamente donde tiene que estar.

## Qué se cae y cómo
Un objeto que cae no lleva claves, lleva gravedad: `y = destino + ½·g·(T² − t²)`. Con g = 196,2 studs/s² (la de Roblox) desde 117 studs tarda 1,09 s. El último metro dura un cuadro. [`Caida.luau`](../scripts/roblox/Caida.luau) trae el vuelco de un árbol sobre su base y el arco de algo que se tira.

## Smear: el cuerpo se deforma, no deja luz
1. Sólo en la descarga, 2 o 3 cuadros, y sólo si la punta corrió más de 1,45 studs entre cuadros de 60.
2. Es **el mismo bloque, del mismo color**, pasado por donde estuvo en los últimos 0,05 s. [`Smear.luau`](../scripts/roblox/Smear.luau) lo hace solo.
3. El bloque llega hasta 1,34 de largo y vuelve a su medida en el contacto.
4. La estela de luz es otra capa, va aparte y es más fina.

## Chop (animar a saltos)
Es una decisión de cada pieza, no una costumbre. Si se pide, 27 a 34 dibujos por segundo se nota sin trabarse. Cámara y efectos siguen a 60. Si la pieza busca peso realista, todo va a 60.

Más: [tiempo y espaciado](../lecciones/03-tiempo-y-espaciado.md) · [soltura](../lecciones/04-soltura.md) · [smears](../lecciones/07-exageracion-y-smears.md) · [peso continuo](../lecciones/61-peso-continuo-en-el-motor.md) · [smear del cuerpo](../lecciones/51-smear-del-cuerpo.md)
