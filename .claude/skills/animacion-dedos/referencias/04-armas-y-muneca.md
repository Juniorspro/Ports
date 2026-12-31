# 04 · Armas y muñeca: que la espada no se vaya para atrás

El defecto típico: el brazo está bien, pero en la carga o al correr la hoja termina apuntando a la espalda, atraviesa el
hombro o la mano queda dada vuelta. No es de los dedos: es de la muñeca, y arruina la mano entera.

## Tres límites, en este orden

1. **Ángulo entre antebrazo y hoja:** entre **20° y 103°**. Menos de 20° es una lanza pegada al brazo; más de 103° es una
   muñeca rota. Se recorta la dirección de la hoja antes de armar la mano.
2. **La hoja no apunta hacia la espalda.** Con la hoja como vector unitario en el espacio de la cadera, su componente hacia
   atrás no pasa de **0,30**. Se corrige de forma continua (se acerca al límite de a poco), no de golpe.
3. **La torsión de la mano la decide la palma**, no la hoja: primero hacia dónde mira la palma, después se acomoda el mango.

La carga de un tajo va **arriba del hombro y hacia el costado**, con la hoja en diagonal. Al correr, la hoja va hacia adelante y
abajo, o recostada al costado. En la estocada la mano retrocede hasta la cadera y la punta sigue mirando al rival.

## Que el mango esté en la mano

- El mango cruza la palma en diagonal, unos **16°**: entra por la base del índice y sale por el talón de la mano. Perpendicular
  parece un martillo.
- `agarre.py radio inclinación` busca, dedo por dedo, los tres ángulos con que toca el mango sin meterse. Copialos en `espada`.
- Si cambia el arma y el mango es más grueso, se vuelve a correr. No se escala la pose a mano.
- El centro del mango queda a la distancia **palma + radio**. Si se ve aire, el error está ahí y no en los dedos.

## Tres controles con números

Recorré cada gesto a 60 cuadros por segundo y anotá:

| Medida | Bien |
|---|---|
| porcentaje de cuadros con la hoja hacia la espalda (más de 0,25) | 0 %, salvo un gesto que lo pida |
| ángulo máximo de la muñeca | hasta 103° |
| punta de la hoja bajo el piso | nunca, salvo que la clave |

En el trabajo de origen, antes de estos límites la hoja se iba para atrás en la carrera y en todas las cargas. Después, 0 % en
todos los gestos menos dos: 5 % en el tajo y 8 % al salir de la tierra, donde no se ve.

## El filo va adelante, nunca el plano

Lo que corrigió el dueño: «el filo siempre es hacia adelante, no se pega con la palma». Que la hoja apunte bien no alcanza:
también gira sobre su propio eje, y ese giro decide si corta o si da un planazo.

1. Tomá la velocidad de un punto a mitad de la hoja (no la de la mano) y quitale la parte que corre a lo largo de la hoja.
2. Esa dirección es adonde tiene que mirar el filo. El ángulo entre la normal del filo y ella es lo que falta girar:
   `giro = atan2((n × u) · eje, n · u)`.
3. Lo gira el antebrazo entero, no la mano sola: hasta unos 95° (1,65 rad). Si la espada tiene un solo filo y hacen falta más,
   está mal el recorrido, no la muñeca. Con doble filo, elegí el lado más cercano.
4. En la carga el filo ya apunta a donde va a entrar. Si gira recién durante el corte, se ve el plano justo en el golpe.
5. En primera persona escribí el recorrido desde los ojos (mano, hacia dónde apunta la hoja, hacia dónde queda el codo) y sacá
   el giro de ese mismo recorrido. Así nunca se contradicen.

| Medida en el cuadro del contacto | Bien |
|---|---|
| ángulo entre el filo y la dirección en que viaja la hoja | hasta 10° |
| en el resto del corte | hasta 25° |

En el trabajo de origen quedó en 6°, 0–2° y 2–3° en los tres tajos.

**La guardia en primera persona.** Mano abajo a la derecha y lejos (en studs desde el ojo: 1,5 al costado, 1,9 abajo, 2,3 adelante),
hoja casi vertical e inclinada unos 7° hacia adelante. Más cerca o más acostada, tapa los botones del celular.
