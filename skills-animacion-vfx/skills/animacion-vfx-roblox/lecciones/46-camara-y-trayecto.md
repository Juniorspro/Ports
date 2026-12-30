# 46 · El cuerpo cae y la imagen sube

En una sala de montaje se puede diagnosticar como «cámara nerviosa» un problema de exposición del cuerpo. En Hora Cero, buscá el apartado de la caída y avanzá cuadro a cuadro. El círculo representa el centro del torso. La cámara viaja en todos los cuadros. La pose cambia una vez por par.

| Cuadro de salida | Dibujo | Y de un torso clavado | Y en la escena corregida |
|---|---:|---:|---:|
| F426 | 209 | 269,26 | 269,26 |
| F427 | 209,5 | 245,91 | 279,71 |
| F428 | 210 | 292,30 | 292,30 |
| F429 | 210,5 | 267,73 | 305,62 |
| F430 | 211 | 321,31 | 321,31 |

La Y de imagen crece hacia abajo. Durante el primer medio paso el torso clavado sube 23,35 px. Al cuadro siguiente baja 46,39 px. El ciclo se repite ocho veces en las diecisiete exposiciones. En el pase corregido se conservaron la cámara y las poses extremas. Durante el vuelo avanza la **traslación del torso** entre dibujos. Los ángulos conservan el escalonado.

## Diagnóstico con tres marcas

Elegí el centro del pecho, una esquina inmóvil del lugar y la punta del miembro libre. En una toma sin cortes poné una marca cada exposición en un lienzo del tamaño de salida.

- Si retroceden a la vez esquina y pecho, probá quitar la vibración o fijar la ruta de cámara. Comprobá además si la esquina que elegiste pertenece al fondo o a algo suelto.
- Si la esquina viaja en una dirección y el torso alterna, mirá la relación entre el calendario de poses y el de la lente.
- Si sólo oscila la punta, revisá la ruta del hombro, el codo, el giro longitudinal y el cambio de lado. Una punta puede invertir bien si carga, suelta o choca.
- Si el torso pasa una cresta, dividí la prueba allí. Un cambio de signo en el ápice está previsto.
- Si la cámara corta, terminá una curva y comenzá la siguiente. La distancia entre la última coordenada y el primer punto del plano siguiente mide montaje.

En V068 ambas caras desplazan la misma cantidad frente a F000, unos 7 px a la derecha y 1 hacia abajo. El cinturón arroja saltos verticales de hasta 10 px. Usar sólo el cinturón habría confundido el brillo interno con el viaje común.

## Medición reproducible en Blender

```sh
python scripts/proyecta.py ejemplos/HoraCero/HoraCero.blend Ascua_torso 209 217 viaje.csv --offset 8 --direccion abajo
python pruebas/vuelo.py
```

El primer comando evalúa el archivo en medios cuadros, sin renderizar. El segundo comprueba las 17 posiciones contra las medidas del piloto. En la salida extensa compará cuatro columnas en **F441**, justo antes de aterrizar.

| Variante | Qué proyecta con la cámara del instante | Y en F441 |
|---|---|---:|
| `clavada` | La misma posición 3D del último dibujo entero | 482,91 |
| `trasladada` | La marca más la mitad del viaje de la raíz en el mundo | 598,28 |
| `solo_location` | Sólo la traslación de `location`. Los ajustes de apoyo conservan su tiempo | 608,68 |
| `evaluada` | Lo que devuelve la escena en esa media muestra | 608,68 |

La diferencia de **10,40 px** tiene una causa concreta. En G217 aparece una elevación de 0,14137 unidades en `delta_location` para apoyar el traje. Si interpolamos entre las posiciones finales ya corregidas, adelantamos parte de esa elevación a G216,5. A esa altura el cuerpo aún está en vuelo. Separamos los dos canales. Que la curva sea monótona no basta para comprobar el aterrizaje.

El script usa resolución completa, antes del recorte y del acabado. La etiqueta `muestra` es dos veces el dibujo más el desplazamiento opcional. El tiempo `seg_escena` pertenece al reloj de Blender. El montaje de este ejercicio suma ocho exposiciones antes de la caída. Con pausas dentro del intervalo, hacé dos consultas o consultá el mapa de montaje.

**Para otro personaje.** Indicá el nombre real de la pieza y, si corresponde, `--raiz Nombre_del_torso`. La marca se mide en coordenadas locales. En los bloques del motor toma por defecto el centro C1. Usá `--marca 0 0 0` para el origen u otras tres coordenadas para una suela o una punta. Una marca dentro del rectángulo puede estar detrás de una pared. La prueba de oclusión se hace mirando la imagen o con rayos. El cálculo `solo_location` está disponible para una raíz sin padres ni restricciones que se pueda describir como posición más corrección.

## Cuándo usar el ajuste

En el guion de [la lección 20](20-motor-de-poses.md), agregá por ejemplo `@ trayecto R 209-217` con `@ chop 1`. El primer cambio ocurre en 209,5 y el último en 216,5. Por diseño se omite el enlace que entra en un corte. Los trazos independientes identificados como pincel, desgarre o barrido pueden recibir la misma traslación. Un trazo ya sujeto a un padre puede heredarla. Comprobá que no la reciba dos veces.

**Práctica.** Hacé un segundo pase con una bota plantada. Medí un punto del taco en el mundo. Si el pie resbala, terminá el intervalo en el primer apoyo o resolvé la planta con una restricción. En un agarre de dos actores, medí primero la distancia entre los dos puntos de contacto. El centro de uno solo puede verse perfecto mientras la mano se despega del otro.

## Cambiar de cámara sin inventar movimiento

1. **Elaborá el gesto de perfil.** Elegí una marca en el piso y otra en el cuerpo. Asegurá que se vea el último hueco. En V062 la misma cuña entra en F033, F510 y F986. El brazo no pesa igual en las tres proyecciones.
2. **Probá la vista trasera.** Adelantá la cabeza o desplazá el codo hasta que la dirección de salida tenga una flecha visible. Si el primer plano ocupa todo el encuadre, buscá otra pista en la sombra o en la cara del receptor.
3. **Probá un extremo de lente.** Para agrandar la suela respecto de la cabeza, acercá la cámara a la bota y abrí el ángulo para conservar el cuerpo. Cambiar sólo la focal con el mismo centro óptico conserva la proporción de perspectiva. En una cámara rectilínea, ángulo = `2 atan(tamaño_del_sensor / (2 focal))` en el eje del sensor que estés usando. Grados de campo y milímetros de focal tienen sentidos opuestos.
4. **Girale alrededor.** En V093, las parejas de momentos se separan por 186 o 187 exposiciones. Marcá una señal local en cada vista antes de medir un espesor. El contorno de un efecto puede necesitar su propio calendario.
5. **Volvé al paso real.** Si al cambiar de costado el rival parece viajar hacia el origen, agregá una referencia que cruce el eje en plano o intercalá una vista neutral y medí el nuevo signo en pantalla. El polvo que queda del lado anterior y el cuerpo que recupera el nuevo pueden explicar el corte, como en V057.

En el montaje final controlá el recorrido en la imagen ya deformada por la lente y en el MP4. Una marca del render previo puede haber salido del marco con la estabilización o el recorte final.
