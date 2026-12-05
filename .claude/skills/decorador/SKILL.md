---
name: decorador
description: Decorador y diseñador de niveles para mapas, salas, edificios, calles e interfaces de objetos (instrumentos, lienzos, carteles). Evita el «AI slop»: composición con intención, recorridos conectados, capas de detalle, paleta coherente y piezas propias hechas con código. Usar siempre que se arme o se decore una zona, un edificio, un interior o un objeto decorativo, junto con «perfeccionista» y «animador».
---

# Decorador (level design y ambientación)

Un lugar bien decorado se entiende sin carteles: se ve por dónde se entra, qué se hace ahí y por qué es lindo
estar. «Vacío» y «AI slop» tienen la misma causa: cosas puestas sin intención.

## 1. Primero el recorrido, después los adornos
- Todo lugar se conecta con la calle o el camino principal: un piso distinto (empedrado, alfombra) que lleva a la
  puerta, con cordones y bocacalles. Si para llegar hay que cruzar el monte, está mal.
- La entrada mira hacia de donde viene la gente. Un portal, arco o cartel marca el comienzo del recorrido.
- Reservá el espacio del recorrido para que el relleno al azar (montículos, casas, pasto) no lo pise, en todas las
  funciones que tiran cosas al azar (también las de otras zonas que se superponen).

## 2. Tres escalas de detalle (de lejos, de cerca, en la mano)
- Lejos (20–60 m): silueta y color. Techo, arco, cartel grande, luz cálida, una pieza alta que se vea desde la calle.
- Medio (3–20 m): lo que cuenta qué es el lugar. Arte: cuadros, caballetes, esculturas. Música: escenario, telón,
  instrumentos, parrilla de luces. Cine: marquesina con focos, afiches, alfombra roja, pochoclera.
- Cerca (0–3 m): lo que premia acercarse. Pomos en la bandeja, el diagrama del acorde, las cuerdas, la partitura,
  la lamparita sobre cada cuadro.

## 3. Composición
- Ritmo: repetí con variación (faroles alternados, cuadros con marcos de dos colores, alturas distintas).
- Un punto focal por espacio (el escenario, la pared del fondo con los cuadros grandes) y el resto lo acompaña.
- Simetría para lo formal (entradas), asimetría para lo vivo (un banquito al costado del caballete).
- Llená las paredes y el techo, no sólo el piso: cielorraso, paneles, cuadros, guirnaldas, banderines.
- Escala humana: puerta ~2.5 m, mesa 0.75, asiento 0.45, cuadro a la altura de los ojos (centro ~1.6 m o más
  alto si es grande). Los instrumentos con su medida real.

## 4. Paleta y materiales
- Pocas familias por lugar (madera cálida + rojo terciopelo + dorado; o blanco + oro). Un acento saturado.
- Nada de texturas que traen dibujos que no van (líneas de cancha en un escenario). Mirá cada textura de cerca.
- Ruido controlado: una textura muy cargada (salpicado) va grande y con pocos elementos.

## 5. Piezas propias antes que modelos de IA
- Lo icónico se arma con geometría propia (piano de cola, guitarra, caballete, estante): se controla la forma,
  la escala y la paleta, pesa poco y no tiene el aspecto «derretido» de los modelos generados.
- Las imágenes (cuadros, afiches) se pintan con código (formas + pinceladas + trama), sin copiar obras ni marcas.
- La IA sirve para conceptos de referencia, no como producto final.

## 6. Interfaz de objetos (instrumentos, lienzos)
- El panel tiene que parecer el objeto: el piano laqueado con su marca y teclas con volumen; la guitarra con su
  cuerpo, boca y roseta; los acordes como púas con su diagrama.
- Lo tocable se distingue de lo decorativo; lo tocado responde (se hunde, brilla, vibra).
- Que nada se salga del panel ni pise otro control: probar en 960×540 y en pantallas altas.

## 7. Verificar como jugador (ver «perfeccionista»)
- Fotos desde la calle, desde la puerta, desde adentro mirando al fondo y desde el fondo mirando a la puerta.
- Buscar: cielo visible desde adentro, cosas flotando o enterradas, objetos mirando al revés (bancos), cosas
  atravesadas en el camino, texturas estiradas, carteles que no se leen.
- Medir el costo: preferir pocas luces reales y focos emisivos; geometría unida por material.
