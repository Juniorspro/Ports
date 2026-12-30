# 10 · Escenarios, objetos y modelado

## El escenario se arma para la cámara
Elegí las tomas y construí lo que se ve. Un fondo entero que nadie mira pesa igual que uno mirado. Tres distancias: silueta (lejos), qué es el lugar (medio) y lo que premia acercarse (cerca).

- Para pelear: suelo despejado de 40 a 60 studs, bordes con cosas que se rompen y un punto alto que oriente.
- Campo abierto no es campo vacío: lomas suaves, grupos de árboles desparejos, caminos que llevan a algún lado.
- Los caminos **conectan**: ninguno termina en la nada y ninguna calle corta la entrada de un edificio.

## Objetos que no parecen de IA
1. Un objeto se modela entero, con curvas, espesores y uniones. No cajas y cilindros pegados.
2. Primero la silueta en negro. Después, tres tamaños de forma: grande, mediana y chica.
3. Los cantos llevan bisel (2–4 % del tamaño): ahí pega la luz.
4. El desgaste va donde se toca o donde cae agua, no parejo.
5. Una textura con variación de valor y tono, sin ruido uniforme.
6. El detalle, sólo donde se mira de cerca.

## Presupuesto de malla
| Pieza | Triángulos |
|---|---|
| Objeto chico | 100–600 |
| Arma en mano | 800–2.500 |
| Vehículo | 4.000–12.000 en varias partes |
| Edificio | 1.500–6.000 |
| Personaje o animal | 3.000–8.000 |

Tope de importación: 20.000 por malla (Studio). Menos piezas y más grandes rinde más que muchas chicas. Una textura de 1024 compartida entre varios objetos vale más que diez de 256.

## Piel suave con volúmenes (animales, criaturas, ropa)
1. Sumá formas simples con distancia (cápsulas, elipsoides) y unilas con **mínimo suave** (`k` .1–.4). Ejemplo: [`suave.py`](../scripts/modelado/suave.py).
2. Marching cubes → suavizado → decimar.
3. Cortá la piel **por hueso** con un poco de solape. Cada trozo es un MeshPart y el solape tapa la unión al doblar.
4. La ropa son cáscaras: la misma distancia más un espesor, recortada donde termina la prenda.

## Accesorios
Para un personaje R6 busqué accesorios del catálogo (`InsertService`/`AvatarEditorService`) antes que modelar: ya vienen con su Attachment y su escala. Lo propio se modela con el origen en el Attachment (`HatAttachment`, `RightGripAttachment`).

## Exportar de Blender
Escala aplicada, transformaciones en cero, frente −Z en Roblox (en Blender es +Y), normales hacia afuera, un material por textura, sin caras internas. FBX con escala 0,01 o GLB en metros, y comprobá el tamaño del primero antes de mandar veinte.

Más: [modelar objetos](../lecciones/38-modelar-objetos-que-no-parezcan-ia.md) y la skill compañera `decorador`.
