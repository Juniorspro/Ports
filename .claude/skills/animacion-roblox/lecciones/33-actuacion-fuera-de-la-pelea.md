# 33 · Actuar fuera de la pelea: menú, vitrina, historieta y nacimiento

Un juego tiene más minutos de menú que de ulti. Si ahí el muñeco está quieto, se siente barato.

## Reaccionar a la ropa (vitrina)
Cinco prendas, cinco actuaciones **distintas**. No sirve una sola animación de «mirarse» repetida.

| Prenda | Qué hace |
|---|---|
| Remera | salta del susto con los brazos abiertos, baja la mirada, se la mira de un lado y del otro, la estira del pecho y la suelta de golpe |
| Zapatillas | estira el pie, lo gira sobre el taco para verla de los dos lados, saltito de prueba, choque de tacos |
| Pantalón | se agarra la cintura, se lo sube de un envión en puntas de pie, menea para acomodarlo, palmada en la rodilla y sentadilla |
| Cara | se palpa los cachetes, sacude la cabeza, se acerca a la cámara a mirar fijo, sale con el mentón arriba |
| Cabello | manotazo a la cabeza, lo palpa, se lo peina con el brazo entero y remata con un latigazo de cabeza |

Reglas: **los ojos llegan primero** a la prenda; la primera reacción es grande y rápida (3 a 7 cuadros) y la segunda, chica y curiosa; dura 3,5 a 4 segundos; termina en la espera para poder encadenar. Si el jugador cambia de prenda en el medio, se corta y arranca la nueva: nunca se hace cola.

Entre medio, esperas con vida: se estira y hace sonar el cuello; tira uno-dos al aire. Una cada 8 a 14 segundos.

## Contar una historia con viñetas 3D
La historieta de comienzo son escenas armadas con muñecos R6 de verdad, no dibujos sueltos:
- **Una idea por viñeta** y una sola acción: lo acuna, se agarra la cabeza, corre con una toalla de capa, cierra el puño.
- El muñeco **actúa en bucle** adentro del cuadro (2 a 6 s), con un remate que se lee aunque lo mires tarde.
- Momentos delicados (un nacimiento) se cuentan por lo de alrededor: la luz, el padre nervioso, el llanto y el abrazo.
- La cámara va de viñeta en viñeta con frenada; cada parada dura lo que se tarda en leer el texto **dos veces**.
- Un piso blanco que refleja: los objetos se duplican dados vuelta abajo del piso, un poco lavados. No gasta reflejos de verdad.

## Escena de «nacer» (o de despertar un poder)
Agazapado → se mira la mano → los símbolos le giran alrededor → se cubre → el suyo le pega en el pecho → se lo aguanta encogido (**47 cuadros**: es la espera lo que lo hace grande) → revienta de brazos abiertos → baja y se mira. Diez segundos en total.

## Guiones
`scripts/al_juego/actuar/`: `ponerse.py` (vitrina, esperas y nacimiento), `inicio_poses.py` (menú y bandos), `histo_poses.py` (historieta).
