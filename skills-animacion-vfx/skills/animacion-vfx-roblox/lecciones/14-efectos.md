# 14 · Efectos: qué son y cómo se arman

> El recorrido completo y actualizado está en la [lección 64](64-vfx-de-punta-a-punta.md). Esta queda como catálogo.

## Primero, la regla

**El efecto explica el golpe, no lo reemplaza.** 221532 no tiene ninguno y es de los mejores. Se agregan al final, con el movimiento aprobado.

## El estallido de un golpe, cuadro por cuadro

| Cuadro | Capa | Tamaño | Opacidad |
|---|---|---|---|
| 0 | núcleo blanco con **agujas** desparejas + brillo grande detrás | 1 | 1 |
| 1 | las agujas crecen, el núcleo se vacía; nace la onda de aire | 1,05 | 0,8 |
| 2 | anillo grueso | 1,2 | 0,4 |
| 3 | anillo fino | 1,3 | 0,15 |
| 4 | nada (quedan chispas y humo) | | 0 |
| 4–12 | chispas que caen en parábola; humo que crece y se aclara | | baja |

**Un golpe chico muere en 3 cuadros.** Si los estallidos se superponen, se vuelve una mancha.

## Catálogo visto en los clips

| Efecto | Cómo es | Duración | Uso |
|---|---|---|---|
| Destello de cuerpo | la silueta entera de un color plano | 1 pleno, 3–6 de apagado | arranque de ráfaga, golpe recibido |
| Anillo de aire | medialuna fina, a veces doble | 3–8 | golpes medianos |
| Anillo en el piso | banda baja que se abre | 6–10 | caídas, embestidas |
| Estela de mano | cinta con líneas finas adentro | vida 4–7 | arco del golpe |
| Arco en el piso | media luna blanca | 10–20 | giros y barridos |
| Aura | llama que sale de la mano hacia el codo | ciclo de 24 dibujos | personaje cargado |
| Encendido | mancha plana → jirones → llama | 2 + 4 | una sola vez |
| Rajadura | piso negro con red de venas brillantes | aparece en 1, queda 15 | caída fuerte |
| Pilar de luz | cilindro translúcido hecho de rayos verticales | 5–6 | caída o invocación |
| Tinta | salpicadura con dedos | 3–6 dibujos | golpe crítico |
| Cristales | triángulos largos desde el centro | 4 | final |
| Humo en anillo | bucles | 6 dibujos | rebote, después del estallido |
| Líneas de velocidad | rayas negras o blancas hacia el centro | 1–3 | embestida, primer plano |
| Escombros | piedritas con gravedad | 12–25 | siempre que algo toque fuerte el piso |
| Rayitos | líneas quebradas que cambian cada 2 cuadros | mientras dure la carga | aguante |

## Cómo se construye una textura desde cero

Todas las de esta skill salen de `texturas.py` (sin imágenes ajenas):

1. **Un solo canal de tono** (0 negro a 1 blanco) + **transparencia**. El color se pone después con una rampa: la misma textura sirve azul, dorada o roja.
2. **Ruido fractal** corrido en el tiempo → lenguas de fuego, humo.
3. **Ruido umbralizado** (blanco o nada) → pinta de dibujo, no de foto.
4. **Polar**: dibujar en ángulo y radio → anillos, agujas, vórtices.
5. **Tira de cuadros** (flipbook): 4 a 24 dibujos en una sola imagen.
6. **El borde tiene que llegar a cero** antes del límite de la imagen (26 píxeles de margen). Si no, se ve el rectángulo.

## Color

Rampa de 4 a 5 pasos: negro → oscuro saturado → medio → claro → casi blanco. El centro siempre casi blanco; el borde, el color. Dos colores por personaje
como mucho, y distintos entre rivales.

## Colocación

- **Anclado en 3D**, no en la pantalla: a la mano, al punto de contacto, al piso.
- **1,5 studs hacia la cámara** desde el contacto, para que el cuerpo no lo corte.
- **Un anillo nunca se ve de canto**: inclinale el eje hacia la cámara.
- Tamaño del estallido en un golpe común: 3 a 5 studs. Más de 5 tapa a los personajes (pasó en la primera versión de una ulti de práctica). **En una ulti la regla se da vuelta**: efectos gigantes, con la cámara más lejos (lecciones 29 y 35).
- El puño y la cara tienen que verse aunque sea en 1 de cada 2 cuadros.

## Aura en un antebrazo

1. Una carta con la llama cuya base está en la mano y la cola apunta al codo. Gira alrededor del eje del brazo para mirar a la cámara.
2. Otra carta **de frente** (disco con borde de fuego) para cuando el brazo apunta a cámara. Se funden según el ángulo.
3. Una luz puntual chiquita del mismo color, que ilumina el cuerpo.
4. De día se baja a la mitad: el fuego contra cielo claro se lava.

## En Roblox Studio (los objetos de siempre; lo que se probó de verdad está en la lección 35 y en `companeras/vfx-roblox/`)

| Efecto | Objeto |
|---|---|
| Destello de cuerpo | `Highlight` con `FillTransparency` 0 → 1 en 0,15 s |
| Estela | `Trail` entre dos `Attachment`, `Lifetime` 0,12–0,2 |
| Estallido | `ParticleEmitter` con flipbook, `Emit(1)`, `Speed` 0, `LockedToPart` |
| Chispas | `ParticleEmitter`, `Emit(15)`, `Acceleration` (0, −60, 0) |
| Anillo | malla de anillo con textura; `Size` y `Transparency` con `TweenService` |
| Aura | `ParticleEmitter` con flipbook de llama + `PointLight` |
| Rajadura | `Decal` o malla plana en el piso |
| Rayos | `Beam` con textura que se desplaza, o `Trail` cortos |

Emitir con código en el **marcador** del contacto de la animación (lección 24), no con un `task.wait` a ojo.
