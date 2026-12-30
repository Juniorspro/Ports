# Destrucción: ciudad que se rompe y vuelve sola

Código: `scripts/destruccion/` (`JuegoRompe.luau` motor, `JuegoTrapo.luau` choque en primera persona, `roto3d.py` mallas rotas,
`rompe.luau` prueba de la física sin abrir el juego).

## 1. Las piezas
- **Muebles**: cada uno trae de fábrica sus mallas partidas (`roto3d.mueble`) con centro de masa y puntos de apoyo ya calculados.
  Se saca el entero, se ponen los pedazos en el mismo lugar y recién ahí se les da velocidad: no se nota el cambio.
- **Árboles**: tocón con astillas (queda quieto) + tronco y copa (cuerpo que gira desde el corte). Las hojas estallan al tocar el piso.
- **Suelo**: losas con pavimento arriba y tierra abajo, cráter, redes de grietas (planas, a 0,03 del piso) y paredes de tierra.
  Una versión por tipo de piso (asfalto, vereda, pasto, arena). Pocas mallas, muchas copias con otro tamaño y giro.
- **Autos**: la malla abollada se calcula una vez moviendo los vértices según su lugar en el auto (trompa hundida o todo aplastado) y se guarda.
- **Pedacitos**: Parts y WedgeParts en un banco que se reusa. Papeles y hojas caen planeando.

## 2. Física propia (barata)
- Un cuerpo = centro, giro, velocidad, giro por segundo y 7 a 12 puntos de apoyo. Sin restricciones ni piezas sueltas del motor.
- Contacto: impulso normal **acumulado** y nunca negativo, más roce limitado por ese impulso, repasado 5 veces por pasito.
  Con una sola pasada los cuerpos apoyados tiemblan para siempre.
- Dormir: si en 0,3 s no se movió 0,16 ni giró 3°, se congela. Medir velocidad no sirve: siempre queda un resto.
- Si no encuentra piso, usar el último que tuvo: si no, cae al infinito.
- Al lanzar algo que estaba quieto, borrar las marcas de «quieto»: si no, la malla no se actualiza y parece congelado en el aire.

## 3. La onda
- Fuerza por distancia `q·(1-(d/R)^1.6)` y **retraso d/105 s**: las cosas saltan una detrás de otra y se ve viajar la onda.
- Umbrales distintos: papelera .07, banco .12, auto se corre .13, auto vuela .33, árbol se parte .36.
- Todo con tope por nivel de gráficos (cuerpos, autos, losas, pedacitos, fuegos, luces, paredes).
- Paredes de tierra: base angosta, dientes desparejos y costra del piso arriba; no más altas que dos personajes o tapan la escena.
- Vuelve sola: se repone lejos o cuando nadie mira; losas y paredes se hunden temblando y se desvanecen.

## 4. Choque en primera persona
1. Pausa de 50 ms, vidrio que estalla, sale con 60 % de la velocidad y algo para arriba.
2. Muñeco de trapo: tronco con física y miembros que cuelgan (péndulo con límite de ángulo contra el tronco).
3. Cámara en los ojos: los primeros 0,3 s mira a donde va y después pasa a seguir a la cabeza. Si sigue la cabeza desde el principio, marea y no se entiende.
4. Tirado 1,3 s (párpados, desenfoque, oído tapado) → se levanta en 2,7 s mezclando la pose en la que quedó con el clip → la cámara vuelve en 0,85 s.
5. Al soltar: hacia adelante si hay lugar por arriba; si es una pared, bordeándola.

## Cráteres que no quedan flotando (corregido por el usuario)
El usuario lo dijo así: «las grietas que quedan incompletas por ejemplo en la punta deja tipo un suelo flotante nada que ver».
- Antes de poner nada, tirar un rayo para abajo en 16 direcciones alrededor del golpe y anotar hasta dónde hay piso a la misma altura. Ese largo recorta losas, grietas y marcas en esa dirección.
- La calcomanía redonda entera sólo si las 16 direcciones llegan. Si falta alguna, el centro se arma con rajas sueltas que salen del punto.
- Si hay menos de 2 studs de piso (punta de cono, baranda, tanque), no hay cráter: sólo polvo y piedritas que caen por el borde.
- Medirlo: simular unos 450 golpes en techos, bordes y puntas, y contar esquinas de piezas sin piso debajo. De 14 % se bajó a 1 %.
- Error escondido: si las consultas de choque marcan «ya visto» en una tabla compartida, nunca consultar con una copia del mundo que comparta esa tabla: la consulta siguiente se saltea bloques.
- Lo pesado (colectivos, camiones) no sale volando con el golpe: se sacude y suena a chapa. Todo objeto nuevo sin clase propia cae en la clase liviana, así que hay que revisar la lista.
