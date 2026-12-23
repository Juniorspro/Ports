# 221535 · @hovark_ · el martillo gigante

648×576, 30 fps. De 0 a 412 se ve como en juego; en 413 corta a **la misma animación dentro del editor**, con la línea de tiempo a la vista
(claves muy juntas en todas las partes); en 682, tarjeta final. Un solo personaje y un arma más grande que él.

La idea entera cabe en una frase: **el arma manda y el cuerpo la sigue.**

## Cuadro por cuadro

| Cuadros | Qué pasa | Velocidad |
|---|---|---|
| 0–10 | Martillo horizontal a la izquierda | |
| 12–20 | Pasa por encima de la cabeza | rápido (pico en 14) |
| 20–34 | Da la vuelta y baja | |
| 36–43 | Colgado en el punto más bajo; **aguanta 8 cuadros** | lento |
| 44–49 | Arma el golpe: atrás (47), arriba (48), encima en escorzo (49) | |
| **50** | **Golpe al piso.** El arco entero tardó ~5 cuadros | la cámara baja con él |
| 51 | El cuerpo rebota | |
| 52–60 | **El cuerpo sube haciendo palanca sobre el mango** | el martillo no se mueve |
| 62–73 | Queda cabeza abajo, estirado del todo; aguanta 12 | casi quieto |
| 74–84 | Cae | acelera |
| 84–96 | Agachado | |
| 98–110 | Se para | |
| 112–148 | Se acomoda | lento |
| 153–173 | Gira con el martillo | |
| 178 | Barrido | |
| 183–193 | Lo levanta | |
| 198–203 | Lo deja caer | |
| 203–268 | Vueltas repetidas del cuerpo, unos 15 cuadros cada una y **cada vez más rápidas** | acelera |
| 273 | Salta | |
| 278–318 | Vueltas en el aire | |
| ~327 | Segundo golpe al piso | |
| 328–353 | Otra palanca | |
| 358–408 | Cae, se agacha, se para | |

## Qué enseña

1. **Peso = tiempo.** El martillo tarda en arrancar y tarda en parar. Lo que pesa no cambia de dirección en 2 cuadros.
2. **El cuerpo compensa.** Si el martillo va a la derecha, la cadera va a la izquierda. Si no, el muñeco parece de cartón.
3. **La acción sigue después del golpe.** El golpe ocurre en 1 cuadro; las consecuencias, en 60.
4. **El arma queda clavada** mientras el cuerpo gira alrededor: se invierte quién está fijo.
5. **La sombra en el piso** dice a qué altura está. Sin ella, el salto se confunde con acercarse a la cámara.
6. **Las vueltas aceleran.** Repetir el mismo giro a la misma velocidad se lee como un loop; acortarlo cada vez, como una carga.
7. **La mano no está pegada con pegamento.** El mango se corre dentro del puño y se separa en los cuadros más rápidos.

## Cómo llevarlo a tu animación

1. Animá primero **sólo el arma** como si nadie la tuviera: un arco limpio, con la punta dibujada cuadro por cuadro.
2. Después colgá el cuerpo del mango. El torso llega 1 o 2 cuadros antes en la anticipación y 1 o 2 después en la bajada.
3. En el golpe, clavá el arma y girá el cuerpo.
4. Comprobá la altura de la cabeza del martillo cuadro por cuadro: tiene que quedar apoyada, no flotando ni enterrada.

Ejercicio listo: `ejercicios/06-martillo.txt`. Ahí la primera versión tenía el martillo flotando a 3 studs durante la palanca; se
corrigió subiendo el cuerpo a 5,5 studs e inclinándolo 150° para que el mango quedara en diagonal y la cabeza en el piso.
