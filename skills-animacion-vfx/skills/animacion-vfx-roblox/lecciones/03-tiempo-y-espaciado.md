# 03 · Tiempo y espaciado, con números

**Tiempo** = cuántos cuadros dura. **Espaciado** = cuánto avanza en cada uno. Los ejemplos numéricos históricos se expresan a **30 cuadros por segundo** (33,333… ms).
A 24 fps multiplicá las duraciones en cuadros por 0,8. A 60, por 2. Redondeá cada límite desde el tiempo absoluto para evitar deriva. Si la cadencia cambia, conservá cada PTS. Ver 44.

## Tabla de duraciones (medidas en los videos)

| Qué | Cuadros | Dónde se vio |
|---|---|---|
| Salida de la embestida | 1–3 | 221534 (16–18), 221536 (110) |
| Piña, tajo, hachazo | **1–5** | 221534: 2 · 221537: 2 · 221535: 5 |
| Anticipación chica | 2–4 | ráfagas |
| Anticipación mediana | 8–14 | 221531 (86–96), 221537 (95–108) |
| Anticipación grande | **30–37** | 221534 (51–88) |
| Congelado del golpe (hit-stop) | **5** iguales; hasta 28 en una pose muy buena | 221532 (205–209), 221537 (16–44) |
| Cuadro de impacto | 1–2 | 221534 (258 y 259), 221540 (35–36) |
| Pose sostenida después de pegar | 8–32 | casi todos |
| Rival fuera de cuadro | 10–24 | 221536: 10 · 221534: 24 |
| Entre golpes de una ráfaga | 2–8 | 221531: 4–5 y 8 · 221538: 6 |
| Vuelta en el aire | 9–10 por vuelta | 221536 |
| Vuelta parada | 15–16 | 221534, 221535 |
| Media vuelta seca | 6–8 de giro + 3 de pasada + 5–10 de asentar | 221649 |
| Media vuelta cautelosa | 70 | 221649 |
| Alejamiento o acercamiento brusco de cámara | 1–3 | 221532 (88–90), 221540 (142) |
| Respiración (ciclo) | 60–72 | 221533 |
| Un paso caminando | 13–15 | ejercicio 05 |

## La regla que más cambia una animación

**Contraste.** Lo rápido se siente rápido por lo lento que tiene al lado.

- Principiante: 10 cuadros de anticipación, 5 de golpe, 10 de vuelta. Relación 2 a 1.
- Un caso estudiado usa **37 de anticipación, 2 de golpe, 22 de aguante**. Relación casi 20 a 1.

Si un golpe «no pega», no lo hagas más rápido: **alargá lo de antes y congelá lo de después**.

## Cómo se ve el espaciado

Imaginá la posición de la mano marcada en cada cuadro:

```
lento → rápido → lento      ||| |  |    |       |     |  | |||
sale disparado y frena      |         |      |   |  | || ||||||       curva O / o
acelera hasta el golpe      ||||| || |  |   |      |           |      curva i
parejo (robótico)           |   |   |   |   |   |   |   |   |         curva l
```

Las marcas de 221648 (viñeta 3) son exactamente esto: 1234 · 5 · 678.

## Qué curva usar

| Momento | Curva | En el motor | En Studio / Moon / Blender |
|---|---|---|---|
| Guardia, respiración, actuación | suave que pasa sin frenar | `s` | Bezier auto / Sine InOut |
| Golpe y salida disparada | arranca a fondo y frena | `O` (muy seco), `o` | Expo Out / Quart Out |
| Bajada de un arma, caída | arranca lento y acelera hasta el contacto | `i` | Cubic In |
| Traslado con dos poses quietas | lento-rápido-lento | `e` | Cubic InOut |
| Llegar pasado y volver | rebote elástico chico | `b` | Back Out |
| Cuerpo en vuelo (posición) | recta en horizontal, parábola en vertical | `l` | Linear |
| Teletransporte, quieto hasta X | escalón | `c` | Constant |

## Ritmos de ráfaga

Los golpes parejos suenan a máquina. Dos soluciones que se vieron:

1. **Desparejos**: 2, 3, 2, 2, 3, 2 cuadros, después una pausa de 12 y el golpe grande (una ulti de práctica, cuadros 49 a 73).
2. **Parejos pero con acento**: un golpe cada 8 cuadros exactos (221531, 240–264) con un estallido enorme en cada uno. Funciona porque son sólo cuatro y
   están pensados como tambores.

## Paso a paso para ajustar el tiempo de una animación existente

1. Escribí en una lista los cuadros de **contacto**. No los muevas de a uno: son el esqueleto.
2. Medí la distancia entre contactos. Si se repite el mismo número más de dos veces, cambiá una.
3. Elegí **un solo** golpe principal cada 3 o 4 segundos y dale 25 a 35 cuadros de anticipación.
4. A ese golpe sumale: 1–2 cuadros de impacto, 4–5 de congelado, 20 de aguante.
5. A los demás sacales todo eso.
6. Mirá la hoja de control del tramo: entre dos cuadros seguidos de un golpe la silueta tiene que ser **otra**; entre dos del aguante, **casi la misma pero no idéntica**.
7. Recién ahora tocá las curvas.

La tabla describe observaciones del archivo histórico. Un intervalo de F16 a F44 mide 28 pasos. Si se muestran ambos extremos, hay 29 cuadros visibles. Anotá por separado diferencia entre claves y duración en pantalla.

## Cuadros por segundo y «animar de a dos»

El archivo histórico combina distintas cadencias. Un dibujo puede ocupar varias exposiciones. Identificá primero qué cambia en el actor, en la cámara y en el efecto por separado. En una entrega de 60 fps, dos exposiciones por dibujo dan 30 dibujos por segundo. Elegí la retención para el gesto y el desplazamiento para la trayectoria. Ver 43 y 46.
