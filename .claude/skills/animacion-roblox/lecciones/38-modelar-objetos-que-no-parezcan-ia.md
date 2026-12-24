# 38 · Modelar objetos y escenarios en Blender sin que parezcan hechos por una máquina

Correcciones: «Siguen viéndose muy Ai we mejor hacerlos especialmente aquellos asientos y la estatua», después «No era necesario tanto detalle pero está bien», y al final: «la estatua que hiciste bien modelada esa si podías usarla».

## Por qué se ve falso
Cajas y cilindros pegados, todos los cantos perfectos, el mismo grosor en todos lados, simetría total y nada que explique cómo está armado.

## Cómo se arregla
1. **Primero cómo se fabrica.** Un banco tiene listones, patas de fundición, tornillos y huecos entre las tablas. Si no sabés cómo se arma, buscá la foto antes de modelar.
2. **Curvas de verdad:** perfiles torneados, tubos que cambian de grosor, siluetas dibujadas y extruidas.
3. **Todos los cantos biselados** (1 a 1,5 cm) y normales suaves. Es lo que más cambia por menos.
4. **Uniones:** donde dos piezas se tocan hay un solape, una junta o una sombra. Nunca se rozan justo.
5. **Color por vértice según la forma:** canto gastado más claro, hueco más oscuro, veta en la madera, pátina en el bronce.
6. **Romper la simetría** en una o dos cosas: una almohada hundida, una tabla de otro tono.
7. **Frenar.** El detalle va donde se mira de cerca (0 a 3 m). Lejos manda la silueta.

`scripts/modelado/forja.py` trae las piezas: `caja` biselada, `torno`, `tubo`, `silueta`, `almohada`, `piedra_`, `letras`, `ruido`, `veta`. `asientos.py` es un ejemplo largo que las usa.

## Figuras (estatuas)
Pose con línea de acción, peso en una pierna y capa con pliegues que cuelgan de dos puntos. Siempre vestidas. Con la figura buena, el pedestal va simple.

## Escenarios de pelea
- Una arena redonda y despejada (20 a 30 studs de radio) con el borde rico: árboles, piedras, banderines.
- Árboles con pocas hojas grandes y buena silueta antes que miles de hojitas.
- Nada de lugares vacíos que no son nada: patio cerrado sin uso = lugar raro. O se le da un motivo o se saca.
- Los objetos cuentan de quién es el lugar: cada bando, sus materiales y su forma.

## Llevarlo al juego
Unir por material, repetir copias de la misma malla y tener una versión liviana para lejos. **La misma forma en las dos**: que no se note el cambio.
