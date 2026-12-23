# 13 · Cámara

En los videos la cámara es un tercer personaje. 221534 cuenta 11 segundos **sin un solo corte**, sólo moviéndola.

## Lente y altura

| Ángulo vertical | Se siente | Cuándo |
|---|---|---|
| 24–36° | chato, elegante, «teleobjetivo» | esperas, revisar poses, primer plano de cara |
| 38–46° | normal | intercambios |
| **56–66°** | dramático, exagera distancias | peleas; un puño a cámara se vuelve enorme |

- **Baja** (0,5 a 1,5 studs) para que el que ataca parezca grande. **Alta** o cenital para el que perdió, o para mostrar un recorrido (221531, 234–270).
- Cerca con gran angular ≠ lejos con teleobjetivo, aunque el personaje mida igual en pantalla: el primero agranda lo que se acerca.

## Encuadre torcido

Inclinar la cámara 5 a 20° sube la tensión. Reglas:
1. **Cambia de lado en cada toma.** 2. Aumenta durante la anticipación y **salta al otro lado** en el golpe. 3. Vuelve a 0 cuando se calma.

## Movimientos que aparecen en los clips

| Movimiento | Cuadros | Para qué | Dónde |
|---|---|---|---|
| Alejamiento brusco | 1–3 | la pelea cambia de escala; refresca sin cortar | 221532 (88–90), 221540 (142) |
| Acercamiento lento | 20–35 | acompaña el aguante | 221540 (178–200) |
| Salto de eje en el golpe | 1 | que el golpe «dé vuelta» el plano | 221534 (89–90) |
| Seguimiento lateral | constante | combo que avanza | 221540: 0,38 studs por cuadro |
| Revelar | 4–6 | descubrir al rival | 221532 (70–75) |
| Quedarse | 10–24 | el rival se va y la cámara no lo sigue | 221536 (60–70) |
| Fija | todo | loop, animación honesta | 221537 |

## Cámara en mano

Nunca del todo quieta: 0,05 a 0,07 studs de deriva muy lenta (periodo de 1 a 3 segundos) y medio grado de giro. En el motor es `@ pulso` (0 trípode, 0,4 tranquilo, 1 nervioso).

## Sacudón

- Arranca **en el cuadro del contacto**, no antes, con el golpe más fuerte hacia abajo.
- Se apaga en unos **12 cuadros**, exponencial (`e^(−cuadros/4)`).
- Amplitud: 0,05–0,2 studs, o 10 a 40 píxeles en 1080p.
- Proporcional a la importancia: `@ sacudon 38:.5 58:1.8`. Si todos los golpes sacuden igual, ninguno cuenta.
- Va en un nodo **aparte** del recorrido (en Blender, la cámara es hija de un vacío): así se puede retocar o apagar sin tocar nada más.

## Reglas de lectura

1. Los dos personajes siempre del mismo lado de la pantalla durante un intercambio, salvo que el cruce **sea** el golpe.
2. El que se mueve necesita aire adelante.
3. Si una pieza tapa la acción más de 2 cuadros, mové la cámara, no la pose.
4. En un corte, cambiá **distancia y ángulo** a la vez (más de 30°). Si no, parece un salto por error.
5. Cortá **en movimiento**, 1 o 2 cuadros después de que empieza la acción.
6. El sol también es de la cámara: acomodalo por toma para que haya contraluz.

## Paso a paso

1. Con la maqueta hecha, elegí para cada toma **qué cuadro es la foto** y poné la cámara para ese cuadro.
2. Poné la del comienzo de la toma, más lejos o más baja.
3. Curva suave que pasa sin frenar. Si la cámara para en cada clave, se nota.
4. En el golpe, una clave exacta y otra 6 cuadros después, ya siguiendo al rival.
5. Sumá la inclinación. 6. Sumá el sacudón. 7. Mirá todo en miniatura.

En el motor: `C` con `p` posición, `q` a dónde mira, `f` ángulo, `r` inclinación.

```
0 C s   | p 1.0 -11.5 2.6 | q 1.4 0 2.5 | f 36 | r 0
38 C o  | p .6 -10.2 2.0  | q 1.2 0 2.5 | f 34 | r -3     acercamiento durante el aguante
44 C o  | p 2.6 -10.8 1.7 | q 3.0 0 2.6 | f 40 | r 4      salta para el otro lado con el golpe
```

En Roblox: `Camera.CameraType = Scriptable`, `Camera.CFrame` y `FieldOfView` con `TweenService` o por cuadro en `RenderStepped` (conocimiento general).
