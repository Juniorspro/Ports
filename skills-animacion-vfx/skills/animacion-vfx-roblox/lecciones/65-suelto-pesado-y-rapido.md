# 65 · Suelto, pesado y rápido: estilo GOTY

El pedido, textual: *«animaciones sueltas pesadas pero no lentas con smears y estilo goty»*. Y antes: *«que no sea tan lento robótico que se sigan usando smears entre otros es pesado pero hay rápidos»*.

**Las cuatro cosas van juntas.** Pesado sin rápido es lento. Rápido sin pesado es un parpadeo. Suelto sin causa es gelatina. El smear une la carga con el contacto.

## 1. Pesado NO es lento

El peso no está en cuánto tarda el golpe: está en **cuánto tarda en arrancar, cuánto cuesta frenarlo y qué arrastra**.

| | Pesado | Lento |
|---|---|---|
| Carga | larga, hundida, con el peso en un pie | larga y sin cambio de altura |
| Descarga | 4 a 9 cuadros, se come el espacio | repartida, pareja |
| Después del contacto | sigue de largo, el cuerpo se va atrás del golpe | frena en el contacto |
| Entre golpes | el envión de uno arma el otro | vuelve a la guardia y empieza de nuevo |

**Ejemplo para ver y tocar:** `ejemplos/pesado_no_lento.py`. Son **las mismas poses**, gancho y gancho de abajo, con dos relojes:

![Mismas poses, dos relojes](../ejemplos/laminas/pesado-contra-lento.jpg)

| Medido por `horno.py` | `pesado` | `lento` |
|---|---|---|
| Primer contacto | cuadro 33 (0,55 s) | cuadro 48 (0,80 s) |
| Segundo contacto | cuadro 55 (0,92 s) | cuadro 84 (1,40 s) |
| Descarga de cada golpe | 5 cuadros | 7 cuadros |
| Punta del primer golpe | 140 studs/s | 119 studs/s |
| Torso girando, primer golpe | 2460°/s | 1790°/s |
| Torso girando, segundo golpe | 2721°/s | 1864°/s |

La diferencia grande está en **el torso**: 37 % más rápido en el primero y 46 % en el segundo. La mano sola no alcanza para que se sienta el golpe.

## 2. Los tiempos (cuadros de 60)

| Tramo | En juego | En cinemática |
|---|---|---|
| Carga | 8–14 | 20–40 (hasta 70 la del final) |
| Aguante antes de soltar, derivando | 3–5 | 4–12 |
| **Descarga** | **4–7** | **4–9** |
| Contacto exacto | 1–2 | 2 |
| Pausa de impacto | hasta 0,045 s | la que pida la escena |
| Clavada, con algo moviéndose siempre | 5–8 | 8–10 |
| Recuperación | 10–16, y se corta con la entrada siguiente | 15–25 |

- **La carga dura al menos el doble que la descarga en juego y el triple o más en cinemática.** Si duran lo mismo, es lento aunque dure poco.
- En juego la respuesta es inmediata: el torso ya se mueve en el primer cuadro después del botón. La carga corta se compensa con más seguimiento.
- Ráfaga despareja (2-3-2-2-3-2), pausa que flota y recién ahí el fuerte. **Intervalos iguales = robot.**

## 3. Suelto

1. **Nada llega junto.** Torso → brazo derecho (+2 a 4) → izquierdo (+4 a 6) → cabeza (+4 a 8) → tela y pelo (+6 a 12). Excepciones: en el contacto torso y miembro llegan exactos; en un susto o una mirada la cabeza sale primero.
2. **Todo se pasa y vuelve** una vez. Dos veces es gelatina.
3. **Nunca el cuerpo entero quieto.** `horno.py` marca `← CONGELADO` si pasa más de 5 cuadros. El aguante deriva 0,1 a 0,3 studs y 3 a 8°, siempre a favor de la intención.
4. **Codo y rodilla recorren camino propio.** Apagá todo menos esas cuatro puntas: si no se mueven, el cuerpo es un palo ([05](05-los-brazos.md), [63](63-las-piernas-canillas-sueltas.md)).
5. **El bloque rueda sobre su eje**: 30 a 90° por golpe, hasta 200 en un recto.
6. **Un brazo nunca copia al otro.** El libre sale para el lado contrario en el mismo cuadro.
7. **Se escriben intenciones, no paradas:** carga, sale, se hunde, sube. El resorte pone el atraso.

| Pieza | Frecuencia (rad/s) | Amortiguación | Se siente |
|---|---|---|---|
| Torso | 14–20 | .75–.9 | masa |
| Cabeza | 11–15 | .55–.7 | llega tarde |
| Brazos libres | 10–14 | .5–.65 | sueltos |
| Tela, pelo | 6–9 | .35–.5 | cuelgan |

Más frecuencia = más liviano y nervioso. Menos amortiguación = más suelto. Un personaje grande baja la frecuencia del torso 20–30 % y **no** la velocidad de la descarga. En el contacto el resorte se apaga (`T.golpe(cuadro)`).

## 4. Smears

1. **Sólo en la descarga**, 2 o 3 cuadros de 60, y sólo si la punta corrió **más de 1,45 studs entre dos cuadros de 60**.
2. Es **el mismo bloque, del mismo color**, pasado por su camino real de los últimos 0,05 s: cabeza llena, cola que se afina. No es una línea recta ni una estela de luz.
3. El bloque se estira hasta **1,34** y en el contacto vuelve a 1.
4. **Nunca en el contacto**: ahí se tiene que ver el puño.
5. **Sin aguante no hay smear.** Si la mano empieza a moverse 10 cuadros antes, llega despacio. En `puntos.py`: `queda(T, desde, hasta)`.
6. Para cruzar la pantalla: el cuerpo entero en rayas de sus propios colores, 1 o 2 dibujos, y del otro lado ya en pose.

En el juego lo hace solo `scripts/roblox/Smear.luau`. `horno.py` lo dibuja en la tira y dice en qué cuadros va («cuadros con smear: 31, 32, 53, 54»). Más formas: [07](07-exageracion-y-smears.md) y [51](51-smear-del-cuerpo.md).

## 5. La receta de un golpe pesado y rápido

| Cuadro | Qué | Cuánto |
|---|---|---|
| 0–2 | sale de la guardia: primero la cadera | ya se mueve |
| 2–18 | **carga**: baja, gira hacia atrás y se le ve la espalda | altura −0,4 · giro −56° · inclina −6° |
| 18–27 | aguante que deriva: sigue bajando y girando un poco más | −0,08 · −6° |
| 27–33 | **descarga**: el torso arrastra, el codo sigue y la mano llega última y exacta | 138° de torso · smear en 31 y 32 |
| 33 | **contacto**: exacto y sin smear | mano a 0,00 studs del blanco |
| 33–49 | sigue de largo: gira 49° más y se hunde. **Es la carga del segundo** | altura 2,02 |
| 49–55 | sube con todo: piernas, torso, codo, mano | +1,0 de altura en 6 cuadros |
| 55–63 | flota arriba, abierto | deriva 0,1 |
| 63–92 | baja y vuelve a la guardia pasándose apenas | |

**Lo que lo hace encadenar:** el giro de más del primero deja el hombro izquierdo cargado. Nadie vuelve a la guardia entre golpes.

El que recibe: se dobla **en el mismo cuadro y donde le pegaron**, la cabeza hace latigazo, los brazos salen al revés y llegan tarde. Si vuela, es con gravedad (`y = y₀ + v·t − ½·g·t²`): nada de subir y bajar parejo. Toca primero un costado y rebota una vez.

## 6. Recetas cortas

| Acción | Carga | Descarga | El detalle que la vende |
|---|---|---|---|
| Recto | 8–12, codo atrás | 4–5 | el puño rueda 70 → 200° |
| Gancho | 10–16, espalda visible | 5–6 | el cuerpo gira de más |
| De abajo | se hunde a 2,0 | 5–6 | suben las piernas primero |
| Patada | 7–12, rodilla al pecho | 4–7 | pivote antes; brazos al revés |
| Hachazo | 12–20 | 5–7 | el pie se clava y el torso sigue |
| Martillo, hacha | 14–24, manda el arma | 5–6 | el arma no frena en el aire |
| Embestida | 6 agachado | 1–3 de viaje | aparece ya en pose |
| Esquive | 0–2 | 3–5 | la cabeza primero, los brazos quedan |
| Aterrizaje | | pies en 1 | el torso baja 6 cuadros más |
| Espera | | | ningún período coincide entre piezas |

## 7. Qué lo hace «GOTY»
- **Causa.** Cada movimiento sale del anterior. Si se puede cortar un pedazo sin que se note, sobraba.
- **Contraste.** Alto y bajo, abierto y cerrado, quieto y rayo. Tres poses con la misma línea son una.
- **Silueta.** Se entiende en negro y a tamaño de teléfono.
- **Contacto real.** El puño entra 0,3 a 0,5 studs en el lugar exacto y el otro responde ahí.
- **Las figuras ocupan media pantalla.** Si son chiquitas no hay animación que valga.
- **Los efectos salen de la fuerza** y llegan después de la animación aprobada ([64](64-vfx-de-punta-a-punta.md)).
- **Todo el cuerpo del juego al mismo nivel.** Un golpe nuevo al lado de una caminata vieja empeora los dos.

## 8. Diagnóstico

| Dicen | Pasa | Arreglo |
|---|---|---|
| «Lento» | la descarga dura más de 9 cuadros o la carga no tiene altura | acortar la descarga; hundir y girar más la carga |
| «Robótico» | dos o más piezas frenan en el mismo cuadro | escalonar; resortes |
| «Pum pum pum» | cada clave es una pose completa con parada | intenciones encadenadas ([61](61-peso-continuo-en-el-motor.md)) |
| «Png» | bloque que no rueda o visto de canto | torsión; mostrar dos caras |
| «Sin peso» | no baja antes, no sigue de largo después | carga −0,3 a −0,6 de altura; pasarse 30–45° |
| «Gelatina» | todo rebota dos o tres veces | subir la amortiguación; una sola vuelta |
| «Flota» | cae parejo o los pies no apoyan | gravedad; pies clavados en el mundo |
| «No pega» | falta el hueco con aire o el que recibe tarda | un cuadro con aire antes; reacción en el mismo cuadro |
| «Se teletransporta» | descarga rápida sin smear | aguante + smear |

## 9. Chop
No es costumbre: **es una decisión de cada pieza**. Si no se pide, cuerpo, cámara y efectos van a 60. Si se pide «chop», 27 a 34 dibujos por segundo en los muñecos y 60 en todo lo demás.

## 10. Cómo se trabaja
1. Escribí el guion con `puntos.py` (mirá `ejemplos/practica.py` y `pesado_no_lento.py`).
2. `python3 scripts/actuacion/horno.py guion.py salida/` → tira de cuadros, medidas, `.rbxmx` para Studio y `Clips.luau` para el juego.
3. Leé las medidas: que no diga `CONGELADO`, `PATINA`, `ALTO` ni `NO LLEGA`.
4. **Mirá la tira con los ojos.** Las medidas encuentran errores; no dicen si es linda.
5. Recién ahí, smears en el juego, efectos y sonido.
