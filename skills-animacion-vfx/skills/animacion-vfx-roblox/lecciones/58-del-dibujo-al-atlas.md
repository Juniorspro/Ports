# 58 · Del dibujo a una superficie jugable

Abrir la plancha cálida · Abrir la plancha azul · Ver las coordenadas

Conservá el tamaño de la ventana y el mismo pivote para todos los cuadros. Un recorte que rodea justo los píxeles opacos en cada dibujo suele producir un salto de origen al reproducir. Si recortás por economía, registrá el desplazamiento hacia el marco común. Anotá también la diferencia entre una celda de imagen y la celda completa con margen.

## La plancha incluida

Los ocho dibujos ocupan cuatro columnas y dos filas. La imagen útil mide 360 × 210. La guarda mide cuatro píxeles por lado. Una celda con guarda mide 368 × 218 y el atlas completo 1472 × 436. El punto fijo está en (178, 182) dentro del recorte útil, medido desde arriba a la izquierda.

Para el índice i desde cero, tomá x = 4 + 368 × (i módulo 4) e y = 4 + 218 × piso(i / 4). La plancha se entrega como fuente de edición. Comprobá qué dimensiones recibió el motor después de importar. Si el servicio remuestrea, prepará una versión común reducida y volvé a comprobar el pivote.

## Original y reconstrucción

El generador verifica que cada recorte del atlas da el mismo RGBA que su PNG correspondiente. El RGB bajo alfa cero se prolonga desde el borde para reducir el halo oscuro del filtrado. En alfa recto aplicá la cobertura sólo una vez. Probá el mismo borde sobre negro, blanco y un fondo con color. Compará tanto los píxeles como la impresión en movimiento.

Las masas de al menos 12 píxeles por encima del umbral de alfa 64 dan 1, 2, 2, 6, 2, 10, 30 y 20. El octavo cuadro tiene muchos fragmentos pequeños y sólo 642 píxeles sobre el umbral. En la paleta fría el alfa coincide exactamente. Esto aísla cambio de color y cambio de forma.

## Reproducción en Roblox

Una superficie con ImageLabel puede mostrar un recorte mediante ImageRectOffset e ImageRectSize. Para un plano orientado en el mundo, elegí dónde queda su cara respecto de la cámara. Si son necesarias varias capas, repartí el dibujo por delante y detrás del personaje con oclusión coherente. El índice temporal se obtiene del tiempo transcurrido en la acción. Ante una caída de FPS, saltá al paso que corresponde y no acumules dibujos atrasados. La escena de juego debe conservar una presentación mínima mientras carga la textura. Al interrumpir, devolvé las superficies a la reserva y soltá conexiones. El taller no incluye un identificador publicado ni presupone una prueba en Studio.
