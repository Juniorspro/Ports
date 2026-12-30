# Calcar una escena R6 de un video CON su cámara y su FOV

Sirve cuando el video tiene cámara en movimiento y el pedido es «igual al video». Scripts en `scripts/calco_camara/`.

1. **Cuadros**: `ffmpeg -i v.mp4 cuadros/%03d.png` (30 por segundo). Anotar los cortes y los tramos «a saltos» (varios cuadros iguales).
2. **FOV primero**: buscar algo de posición fija (el sol, el horizonte, un cartel). Con el FOV bueno el sol queda a la misma
   altura en todos los cuadros aunque la cámara gire (`solc.py`). Aquel video daba 88° verticales; con 70° nada cerraba.
3. **Cámara por cuadro**: el horizonte da cabeceo y rolido; la sombra (`sombra.py`) y el sol dan el giro; el tamaño del cuerpo, la distancia.
   Las baldosas no sirven solas: se repiten cada 90°.
4. **Poses por esquinas**: marcar a mano las esquinas visibles de cada caja R6 en los cuadros clave (`marcas.py`, `golpe.py`) y
   resolver las 6 cajas (`esq.py`, `resu88.py`). Meta: mediana < 1,5 px. Una caja vista de frente puede dar dos profundidades: agregar una pista de `z`.
5. **Prueba**: dibujar el alambre sobre el video (`sobre.py`). Si no calza ahí, no va a calzar en el juego.
6. **Exportar** (`exporta.py`): por cuadro, 6 piezas + cámara en el marco del héroe (origen en el piso, −Z hacia el rival): posición ×1000 y cuaternión ×10000.
7. **En Roblox**: `s.gol.d6` = 6 CFrames en el mundo que pisan la animación (`Paso6.luau`); la cámara sale de la misma tabla, con FOV fijo,
   sin temblor propio y sin barras negras (recortan el encuadre). Comparar con `lado.py` (video chico arriba, juego abajo).

Errores que ya costaron tiempo
- Efectos pensados para cámara lejana tapan todo con la cámara a 5 studs y 88°: rayos de 0,7–1,3 studs, nada de coronas ni discos.
- Usar el **número de cuadro redondeado** (`floor(t*30+.5)`) para lo que dura un cuadro (rayas de salida); con `t >= x` se corre uno.
- Si la escena salta al cielo, sumar el desplazamiento una sola vez (la raíz ya lo suma).
- Un comentario `--` pegado en medio de una línea larga anula todo lo que sigue.
