# 19 · Caso: recrear un video entero (221540)

El dueño pidió recrear uno lo más fiel posible. Se eligió «Black Flash» (@kraftyy1232) porque tiene de todo. El resultado (`ejemplos/recreacion-black-flash.mp4`, el `.blend` y
la comparación lado a lado) es **para estudio personal**: la coreografía es de su autor, no se publica como propia.

## El problema

Un video es una imagen plana. Hay que recuperar, por cada cuadro: posición, giro y lente de la cámara, y 36 números por personaje (6 piezas × rotación y posición).

## Lo que no funcionó

1. **Buscar poses a ciegas** con un optimizador desde una pose neutra: se perdía. Hay demasiadas poses que dan casi la misma mancha.
2. **Colores mal medidos**: las piezas en sombra son mucho más azules de lo que parecen. Con los colores equivocados el ajuste confundía cuerpo y piso.
3. **Primera pose mal de escala**: sin una referencia de tamaño, un muñeco chico cerca es igual a uno grande lejos.

## Lo que funcionó, paso a paso

1. **Calibrar la cámara** con lo que se conoce: las baldosas del piso son de 4 studs y el horizonte da la inclinación. (`piso.py` sigue las baldosas cuadro a cuadro.)
2. **Marcar poses clave a mano** en un texto: extremos de cada pieza en píxeles y hacia dónde mira (`marcas_black_flash.txt`, leído por `claves.py`).
3. **Ajuste por síntesis** (`ajusta.py`): dibuja los bloques con esos parámetros, compara con el cuadro real y corrige. La pose marcada es un **ancla**: si se aleja, se penaliza.
4. **Interpolar** entre claves (`mezcla.py`) y comprobar contra el video.
5. **Afinar los cuadros rápidos** (`afina.py`) partiendo de la interpolación. Se acepta sólo si mejora de verdad.
6. **Antebrazos a mano** (`brazos.py`): a partir de la corrección del dueño, cada antebrazo se midió codo → mano, con su rolido, permitiendo que se separe del cuerpo o lo atraviese. Ahí empezó a
   parecerse.
7. **Primeros planos aparte** (`de_cerca.py`): cuando una pieza llena la pantalla se da la esquina visible y sus dos bordes.
8. **Escena en Blender** (`black_flash.py`): 223 poses clave, cámara, luces por momento, sombras.
9. **Efectos** (`efectos.py`): cada uno anotado cuadro por cuadro (dibujo, píxel, tamaño, ángulo, opacidad) y redibujado desde cero.
10. **Buscar saltos raros** entre cuadros con un programa antes del render final.
11. **Sonido propio** sincronizado (`sonido_black_flash.txt`).
12. **Comparar** los dos videos cuadro por cuadro en una hoja.

## Lo que se aprendió haciéndolo

- La cámara del combo largo se corre **0,38 studs por cuadro**: no se percibe mirando, se descubre midiendo.
- Muchas poses «imposibles» eran **antebrazos separados** 0,5 a 1 stud del hombro.
- La llama no aparece hecha: prende en 2 + 4 cuadros.
- La mayor parte del parecido la dan la cámara y los torsos. Los efectos vienen después.
- Recrear uno enseña más que mirar diez.

## Para repetirlo con otro video

Las herramientas están atadas a ese clip (tomas, recorte, colores). Para otro:

1. `analiza.py` y hojas de 1 en 1.
2. Cambiar en `mezcla.py` la lista `TOMAS`; en `claves.py` y `afina.py`, el recorte de la imagen; en `ajusta.py`, los colores medidos.
3. Marcar 1 pose cada 5 a 10 cuadros, más todos los contactos.
4. Seguir los pasos 3 a 12.

Es trabajo de horas. Si el objetivo es **aprender**, alcanza con recrear 2 segundos a mano con el motor de poses (lección 20), copiando tiempos de la ficha.
