# 44 · Cómo estudiar una referencia de principio a fin

En V001, F026 el rojo del guante ya está delante. El blanco llega dos exposiciones después. Si elegís sólo la imagen más luminosa, colocás el primer acento con 33 milisegundos de retraso. Y si llamás «contacto» a la llegada del rojo, estás afirmando más de lo que se ve desde atrás.

**Producto de la lectura.** Una secuencia de decisiones que se pueda volver a mirar, discutir y ensayar en una pieza propia. Al final otra persona debe poder abrir el plano, localizar cada observación, repetir la medición y saber qué quedó oculto.

## Una vuelta para cada pregunta

1. **¿Qué sucedió?** Hacé una pasada continua a velocidad normal. Escribí tres frases de memoria sobre la intención, el cambio y la consecuencia. Al volver, anotá qué te habías perdido. Si sólo disponés de planchas, dejá constancia de ese método. Respetá las advertencias de destellos y volumen.
2. **¿Fue otro golpe o el mismo?** Marcá dónde cambia la escena, la distancia, el rótulo, la velocidad o el punto de partida. Una repetición es otra observación. Sumala aparte al contar acciones. Seguí hasta la última exposición. En V001, F1029 desaparecen los cuerpos y cambia la altura del horizonte. Queda la placa dos exposiciones.
3. **¿Qué se apoyó?** Quitá el sonido. Por cada segundo describí origen, dirección, escala y resultado. Sumá cabeza, apoyo y mano si cambian en momentos distintos. Buscá el último hueco, la oposición de fuerzas, la primera salida y el nuevo apoyo de [43](43-ritmo-y-legibilidad.md). Si la toma tapa el encuentro, fechá los dos extremos del intervalo.
4. **¿Qué hizo la cámara?** Seguí primero una esquina fija y un objeto lejano. Después mirá al actor. En un recorte sin suelo, la escala del cuerpo puede variar por la lente, por el avance o por una deformación. Guardá las explicaciones que aún encajen.
5. **¿Qué se dibujó?** Avanzá de uno en uno desde el primer cambio hasta la desaparición de la cola. Dibujá el hueco que conserva la forma principal y elegí un fragmento que se distinga entre los demás. Si se tapa, interrumpí la trayectoria. En [45](45-arquitectura-de-un-efecto.md) hay un ejercicio con cinco caídas.
6. **¿Qué se escuchó?** Escuchá el pasaje sin imagen y marcá la entrada, el máximo que percibís, la duración y el aire que deja. Después sumá la imagen. Si hay diálogo o música mezclados, indicá qué ocultan. Un pico en una mezcla puede ser una consonante.
7. **¿Qué puedo llevar a otro plano?** Elegí dos casos, definí una variable, probá dos valores en el mismo encuadre y guardá el resultado. Una hipótesis sin ensayo queda en pendientes. Si el cambio mejora el fondo y empeora la silueta, registrá ambos.
8. **¿Qué cambiaría al reproducir?** Mirá a velocidad normal, a mitad y de uno en uno. Ensayá el tamaño de pantalla y cadencia de entrega. En las tres pasadas de V096 el mismo acontecimiento deja dibujos distintos. Compará el tiempo de exposición antes de proponer más partículas.

Cada vuelta puede corregir la anterior. La tabla de medidas y alcance identifica qué pasadas se realizaron en esta biblioteca y qué datos se midieron a escala reducida.

## Seguir practicando con el paquete

- **Un punto.** Abrí Lente en V012 y cargá el ejemplo de piedra. Compará F062–063 con F069–070. Activá la superposición sobre el anterior. Hacé tu propia segunda pasada tomando una esquina de la piedra. El centro y la esquina no siguen la misma curva cuando gira.
- **Dos versiones.** Abrí V052 alrededor del cambio. F249 conserva la postura anterior. F250 ya muestra la nueva guardia. Escribí qué te haría adelantarlo un cuadro. Recién entonces mirá la reseña.
- **Dos preguntas sobre el mismo metraje.** V001 y V031 tienen archivos de distinta firma y la misma secuencia decodificada. Una lectura trata las fuerzas y el punto de vista, la otra la cadencia. Al buscar confirmación independiente, contalas una sola vez.

## Incorporar el próximo video

Los lectores de HTML entregados ya contienen los datos. Para **producir** fichas nuevas se usaron Python 3.13, NumPy 2.5, OpenCV 5.1, FFmpeg y FFprobe 7.1 en Linux. Usá un entorno Python aislado con `numpy` y `opencv-python-headless`. Comprobá `ffmpeg -version` y `ffprobe -version` fuera de Python. Ejecutá desde la raíz del paquete en una copia de trabajo. Mantené separado el ZIP de archivo.

```sh
python scripts/ingresa.py toma-propia.mp4 estudios
```

Leé el ID que devuelve. En una copia intacta un archivo distinto será **V097**. Cambiá ese ID en los comandos siguientes por el que te haya tocado. La operación guarda una copia byte a byte, el reloj, las propuestas de cambio, el campo medido, planchas contiguas y un borrador. Una segunda ejecución comprueba la copia y retoma las planchas incompletas en fichas que siguen en preparación. Un medio con el mismo contenido devuelve su carpeta anterior. Evitá dos escrituras simultáneas.

```sh
python scripts/estudio.py hoja estudios/originales/V097.mp4 estudios/V097 --cuadros 0-7 --lado 480 --columnas 2 --filas 4
```

Para un clip de menos de ocho imágenes, reemplazá 7 por el último índice. Sin `--cuadros` se recorre todo el metraje. En una secuencia de cientos de miles de imágenes dividí antes la tarea en pasajes con una planilla de continuidad. Reservá espacio para los originales y las hojas.

### El cuaderno editable

Usá este ejemplo completo como referencia de formato. Editá `borrador.txt` en UTF-8. Cada sección termina con un renglón que contiene sólo `#`, excepto la última. Dentro de una sección usá un renglón por registro. Reservá la barra vertical para separar campos.

| Sección | Contenido |
|---|---|
| Cabecera | Seis renglones. Título, firma que se ve o un guion, resumen, escucha, tramos, lupas. |
| Segundos | Número de segundo desde cero, espacio y observación. También `3-4` si se sostiene la misma situación. Incluí el último segundo parcial. |
| Claves | Número F sin prefijo, espacio, fase `\|` pose `\|` cámara `\|` efecto `\|` lectura `\|` prueba. Un séptimo campo opcional agrega una escucha puntual. |
| Hallazgos | Lista de índices de claves separados por comas, tema, visible, hipótesis, ensayo, resultado y límite. Separá los siete campos con barras verticales. |
| Pendientes | Sección opcional con una comprobación pendiente por línea. |

La línea de tramos tiene el formato `0a Salida|16d Pie|42r Repetición|63n Cierre`. Usá `a` para acción, `d` para detalle, `r` para repetición, `e` para explicación y `n` para otro. La que sigue contiene lupas inclusivas como `1-10 Tobillo|16-29 Aire`, hasta 240 exposiciones cada una. Ajustá todos los índices al material real. El compilador requiere una clave en cada tramo de acción. Revisá también las repeticiones y los detalles.

```sh
python scripts/cuaderno.py estudios/V097 --texto estudios/V097/borrador.txt
python scripts/cuaderno.py estudios/V097 --texto estudios/V097/borrador.txt --guardar
python scripts/cuaderno.py estudios/V097 --comprobar
```

El primer paso valida. El segundo guarda la lectura aceptada en `cuaderno.txt` y regenera la reseña, el visor y el índice. Para la siguiente revisión editá una copia del cuaderno aceptado. El tercero vuelve a compilar y compara con la ficha publicada. Un texto coherente puede describir mal el dibujo. Volvé a abrir los cuadros citados.

Para actualizar Lente con fuentes H.264 `avc1` compatibles, usá `python scripts/lente.py estudios indice-local.json`. El índice debe incluir todas las fichas V anotadas. Con otras codificaciones quedan disponibles el visor, las hojas y el MP4 según el reproductor. Conservá el índice de entrega si tenés una fuente incompatible. La cuenta editorial de esta edición vive en MEDIDAS. Consultá `estudios/INDICE.md` para ver las incorporaciones locales.

## Comparar a tiempos iguales

```sh
python scripts/estudio.py comparar estudios/originales/V001.mp4 ejemplos/Cancha/Pulso/A-contratiempo.mp4 registro-1 --anclas 140 343 --ms=-100,-50,-33,0,17,34,67,150,284
```

La primera ancla es una llegada de color vista de espaldas. La segunda es un encuentro programado de dos guantes. Examiná qué información se conserva al avanzar los mismos milisegundos. En `pares.csv` están el tiempo pedido y el comienzo de la exposición que realmente estaba visible. Un instante fuera de la toma queda vacío. Usá una carpeta nueva en cada ensayo. Este contraste responde una pregunta de ritmo. La coincidencia de dos números no certifica equivalencia de energía o de calidad.
