# 63 · Las piernas de R6: canillas sueltas (rodilla → pie)

La hermana de la [lección 05](05-los-brazos.md). La regla, textual: *«las piernas r6 y brazos r6 se las toman de codo a mano y rodillas a pies»*. Y la otra mitad, también suya: *«la parte invisible de cadera a rodilla y hombros a codos sigue existiendo invisible»*.

![Todas las poses, con sus dos puntas](../ejemplos/laminas/poses-codo-mano-rodilla-pie.jpg)

**Mirá la lámina antes de seguir.** Punto blanco: codo o rodilla. Punto de color: mano o pie. Línea de puntos: el muslo o el brazo de arriba, que no se dibuja pero manda dónde puede estar la rodilla o el codo.

## La idea

El bloque de la pierna mide 2 studs. Si lo pensás como la pierna entera, el personaje camina como un compás. Si lo pensás como **la canilla**, la punta de arriba es **la rodilla** y la de abajo **el pie**. El muslo se imagina.

- La punta de arriba **no vive en la cadera**. Vive donde estaría la rodilla: adelante cuando la pierna se levanta, abajo de la panza cuando empuja de atrás.
- Una pierna se escribe con **rodilla + pie + torsión**. Nunca con un ángulo de cadera.
- El muslo invisible pone el límite: de la cadera a la rodilla hay **0,1 a 0,6 studs parado o tendido y 1,1 a 1,9 con la pierna levantada** (medido en las 13 poses). Si la rodilla se va más lejos sin ser un golpe, la pierna parece cortada. En el brazo es igual: hombro a codo, hasta 1,9.

## Las cuatro libertades, en piernas

| Libertad | Cuándo | Cuánto |
|---|---|---|
| **Despegarse** de la cadera | patada, zancada, salto | 0,2 a 0,5 studs; hasta 1,2 en el cuadro más rápido de una patada |
| **Meterse** en la panza | rodilla al pecho, agacharse | sólo la tapa de la rodilla; que se siga viendo volumen en dos vistas |
| **Girar sobre su eje** | patada lateral, pivote | −70° en la lateral; el pie apoyado gira 40 a 90° en la punta |
| **Estirarse** | 1 cuadro, el más rápido | hasta 1,34 y vuelve a 1 en el contacto |

## Biblioteca (afuera, arriba, adelante, en studs desde el centro del torso)

| Pose | Rodilla | Pie | Para qué |
|---|---|---|---|
| `medio` | .50 −.85 .55 | .52 −2.65 −.25 | parado vivo |
| `cuelga` | .50 −1.0 .10 | .55 −2.95 −.12 | en el aire, floja |
| `pliega` | .52 −.55 1.05 | .55 −2.05 −.18 | punto alto del salto |
| `hace` | .50 −.25 1.30 | .52 −1.55 −.15 | ovillo, voltereta |
| `rodilla` | .42 −.10 1.65 | .50 −1.75 .60 | armado de toda patada, rodillazo |
| `patea` | .35 −.45 1.10 | .20 −.05 3.05 | frontal |
| `pateaA` | .38 .05 1.05 | .25 1.55 2.40 | alta |
| `lado` | 1.05 −.65 .35 | 3.0 −.35 .45 | lateral, torsión −70 |
| `hacha` | .32 .55 .85 | .25 2.35 1.55 | hachazo, arriba de todo |
| `talon` | .40 −.60 1.05 | .35 −1.55 2.85 | clavar el talón, frenar |
| `atras` | .50 −1.15 −.05 | .58 −1.95 −1.80 | la que quedó atrás al correr |
| `estira` | .50 −1.25 −.35 | .55 −2.20 −2.10 | empuje final, vuelo largo |
| `encoge` | .55 −.35 1.15 | .60 −1.75 −.45 | esquive, recibir en el aire |

Están en `scripts/actuacion/puntos.py` (`PI`) y en `scripts/roblox/R6.luau` (`R6.PIERNA`). Un pie **apoyado** no se escribe así: se clava en el mundo con `w(x, z, giro, rodilla…)` y sólo se mueve la rodilla.

## Parado y en guardia
1. La de adelante hace de canilla: casi vertical, rodilla un poco adelantada. La de atrás se tiende: rodilla debajo de la panza y pie atrás.
2. **Nunca se baja el cuerpo abriendo las piernas de costado.** Menos de 20° vistas de frente.
3. La guardia no es la pose más baja (2,6 a 2,75). Si ya está hundida, no queda nada para cargar.
4. El peso cambia de pie cada 4 a 6 s: se ve en las dos rodillas, que no se mueven igual.

## Caminar
El pie de apoyo retrocede parejo (54 % del ciclo). El otro **levanta la rodilla y deja el pie colgado atrás**; recién al final el pie pasa y busca el piso con el talón.

| Momento | Fase | Torso | Rodilla de la que pasa | Pie de la que pasa |
|---|---|---|---|---|
| Contacto | 0 | 2,72 | | talón 1,35 adelante |
| Bajo | .12 | 2,60 | la de apoyo cede 0,1 | |
| Pase | .25 | 2,76 | arriba y adelante (−.4, +1.0) | atrás, a 0,9 del piso |
| Alto | .38 | 2,86 | baja | se estira y busca |

## Correr
8 cuadros de 60 por zancada, dos contactos y dos vuelos.

| Cuadro | Torso | Pierna que va adelante | Pierna que queda atrás |
|---|---|---|---|
| 0 · empuja | incl. 35–62°, alto 2,15–2,6 | `rodilla`: rodilla al pecho, pie colgado | `estira`: empuja con la punta |
| 2 · vuela | sube 0,3–0,5 | la rodilla baja y el pie sale | `atras`: el talón sube solo |
| 4 · empuja | igual al 0, del otro lado | | |

Los antebrazos van doblados, suben y bajan **rodando** sobre su eje; no se hamacan enteros desde el hombro.

## Una patada, paso a paso
1. **Pie de apoyo**: pivotea en la punta 40 a 90° *antes* de que salga la otra pierna. Es lo que deja girar a la cadera.
2. **Rodilla primero**: `rodilla`. El pie todavía está abajo y atrás. 5 a 9 cuadros, y ahí un aguante de 3 a 5 que deriva.
3. **Torso al revés**: se tira para atrás 15 a 25° y los dos brazos salen para el lado contrario del pie.
4. **Sale el pie**: la rodilla casi no se mueve, el pie recorre todo. 4 a 7 cuadros, con smear si pasa de 1,45 studs por cuadro.
5. **Contacto exacto** en un punto del cuerpo del otro: la punta se escribe en el mundo y se acerca la cadera, no se estira la pierna.
6. **Vuelve por la rodilla**: se dobla y baja, o sigue de largo y se convierte en el paso siguiente. No vuelve por el mismo camino.

## Saltar y caer
Agacha (rodillas adelante, torso baja) → estira en 2–3 cuadros (`estira`) → pliega (`pliega`) → una canilla busca el piso (`talon`) → pies clavados y **el torso sigue bajando 6 cuadros** con las rodillas que se adelantan → vuelve pasándose apenas. Una rodilla al piso es canilla **acostada** y base del torso entre 1,0 y 1,3.

## Errores → arreglo
| Se ve | Es | Arreglo |
|---|---|---|
| Camina como un compás | la rodilla no sale de la cadera | escribir rodilla y pie; en el pase, rodilla a +1,0 adelante |
| «Piernas cortas» o metidas en el torso | cadera muy baja para la pose | subir el torso; doblar el pecho, no bajar la cadera |
| La patada sale de costado como una tabla | el pie y la rodilla viajan juntos | rodilla primero, pie después |
| La pierna parece despegada | rodilla a más de 2 studs de la cadera en una pose quieta | acercarla; la separación grande dura 1 o 2 cuadros |
| El pie resbala | el pie está escrito en el cuerpo y no en el mundo | `w(...)`; corrimiento máximo 0,12 studs |
| El bloque da un latigazo raro | rodilla y pie se cruzaron entre dos claves | clave intermedia; más de 52° por cuadro es error |

Comprobalo con `python3 scripts/actuacion/horno.py guion.py salida/`: marca `← PATINA`, `← ALTO` y `← NO LLEGA`, y dibuja la tira de cuadros.
