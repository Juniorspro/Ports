# 05 · Errores que ya pasaron

| Lo que se veía | Por qué | Arreglo |
|---|---|---|
| «Los dedos no se animan» aunque había poses | la mano era una pieza con los dedos esculpidos | palma + 15 falanges |
| Mano de tenedor | los cuatro dedos con los mismos ángulos | escalera y un dedo aparte |
| Compuerta: cierra toda junta | un solo valor de mezcla para los cuatro | atraso de 16 % por dedo |
| La pinza no tocaba | se armó a ojo desde adelante | `mano.py pinza`: el hueco entre yemas, a cero |
| Palmas hacia adelante en reposo | se copió la pose en T | en reposo la palma mira al muslo |
| Se rascaba con el brazo | la mano estaba quieta y el codo iba y venía | alternar dos garras y dejar quieto el brazo |
| El objeto saltaba a la mano | se pegaba en el instante equivocado | se pega cuando cerró el último dedo |
| La espada atravesaba el hombro | la muñeca copiaba el giro del antebrazo | los tres límites de la 04 |
| Dedos que vibran | resorte sin tope de paso de tiempo | paso máximo de .03 s y recorte del rebote |
| Corte seco al cambiar de gesto | cada gesto arrancaba de cero | se guarda la diferencia con la pose anterior y se apaga en .2 s |
| El puño con el pulgar metido adentro | las direcciones del pulgar pasaban por el índice | la primera falange sale hacia la palma y la segunda cruza |
| La espada pega de plano, como con la palma | se animó hacia dónde apunta la hoja y no el giro sobre su eje | «El filo va adelante» en la 04 |
