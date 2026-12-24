# 34 · Lo que se siente en la mano: movimiento, bordes, cámara y congelados

Una animación linda en un control malo se siente mal. Esto se aprendió con el dueño jugando de verdad.

## Nada de cámara lenta en el juego
«quita la camara lenta del juego». En un **video**, la cámara lenta y 4 o 5 cuadros congelados venden el golpe. En el **juego**, le sacan el control al que está jugando.

| | Video o ulti | Jugando |
|---|---|---|
| Congelado del golpe | 4 a 5 cuadros | **0,045 s como mucho** (menos de 3 cuadros), sólo los dos cuerpos |
| Cámara lenta | sí, en el remate | **nunca** |
| Lo que lo reemplaza | | temblor corto, desgarro, sonido con silencio antes y el rival doblado en ese cuadro |

Los efectos corren en tiempo real, aparte del congelado.

## Los bordes: caminando nadie se cae
«al llegar a un borde del edificio no me telestransporte abajo si es que simplemente camino al borde tampoco que me tire sino que deba saltar para eso»

1. Antes de mover, mirar si hay piso debajo del lugar **nuevo** (hasta 7 studs, o agua cerca).
2. Si no hay, pero sí hay piso un paso más adelante (1,7 studs), es una **rendija**: pasa derecho y conserva la altura.
3. Si es un vacío, probar el mismo paso girado 26°, 49°, 69° y 83° a cada lado: el jugador **resbala a lo largo del borde**.
4. Si ningún lado sirve, frena. A los 0,2 s de empujar, brazos en balanza: se entiende que ahí hay que saltar.
5. Saltar, rodar en el aire o que te peguen sí te puede tirar.
6. Las barandas bajas con vacío detrás se trepan sólo saltando.

`scripts/juego/Borde.luau` es esa idea suelta, con su prueba. En el juego se midió con 597 casos (caminar, trotar, correr, sprint, rodar, deslizarse; a 20, 30 y 60 cuadros; escaleras, tarimas, rendijas): 0 fallas.

## Correr
- Sin botón de sprint: el joystick al máximo durante un rato acelera solo.
- Los pasos por segundo salen de la velocidad (lección 31): si no, patina.
- Doblar inclina el cuerpo; frenar lo tira para atrás. Nunca al revés.

## Cámara
- No atraviesa techos ni paredes: se acerca, y si queda adentro del cuerpo, el cuerpo se vuelve transparente.
- En combos largos baja al hombro. En el aire se aleja un poco.
- **Las animaciones no le roban la cámara al jugador**, salvo la ulti y lo que pasa una sola vez en la vida.

## Autos
- Andan normal: sin turbo ni premio de velocidad por derrapar («los autos no deben tener turbo»).
- En el celular se dobla con **flechas**, no con un volante en pantalla.
- El freno de mano abre el derrape y lo sostiene hasta 2 segundos; si doblás para el otro lado, se encadena.
- Subirse largo y con película, una sola vez en todo el juego; después, menos de 2 segundos.

## Que ande igual a cualquier velocidad
Todo se multiplica por `dt`, las suavizadas son `1 - exp(-k*dt)` y los choques se parten en pasos cortos. Se prueba a 20, 30 y 60 cuadros por segundo con el mismo recorrido: tiene que terminar en el mismo lugar.
