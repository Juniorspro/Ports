# 18 · Estudiar una animación cuadro por cuadro

Es la habilidad que más rinde. No se copia la coreografía: se aprende el ritmo.

## 1. Medir

```
python scripts/analiza.py video.mp4 salida.csv
```
Da tamaño, cuadros por segundo, dónde termina el contenido (antes de la tarjeta final), **cuadros repetidos** (hit-stop o animación «de a dos»), **cortes**, **picos de energía** (golpes,
saltos de cámara), **tramos quietos** (aguantes) y si hay **loop**.

## 2. Mirar en tres pasadas

```
python scripts/hoja_video.py video.mp4 hoja.jpg desde hasta paso columnas ancho [x0,y0,x1,y1]
```

| Pasada | Paso | Para qué |
|---|---|---|
| 1. Todo | cada 6 a 30 | la historia y las tomas |
| 2. Tramos | cada 2 a 5 | poses y tiempos |
| 3. Golpes | **de 1 en 1**, recortado | espaciado, smears, impacto |

Usá el recorte: en un video vertical la animación ocupa un tercio del cuadro.

## 3. Anotar una tabla

`cuadros | qué pasa | cuánto dura | cámara | efecto`. Describí lo que **se ve**, no lo que suponés. Si una mano no se distingue, escribilo.

## 4. Sacar los números

- ¿Cuántos cuadros de anticipación, golpe, congelado y aguante tiene el golpe principal?
- ¿Cada cuánto cae un golpe en la ráfaga?
- ¿Cuánto tiempo está el rival fuera de cuadro?
- ¿Cuántos cuadros sin acción hay en total? (Suele ser **más de la mitad**.)

## 5. Buscar la sorpresa

Preguntate qué hace este animador que vos no harías. En 221534 son los 24 cuadros de piso vacío. En 221532, los cinco cuadros iguales. En 221535, que el cuerpo
siga después del golpe.

## 6. Probarlo en algo propio

Una idea por vez, en una animación de menos de 3 segundos. Es lo que hacen los ejercicios.

## Errores de estudio

- Mirar sólo cada 10 cuadros: los golpes duran 2 y no aparecen. Así se dijo primero que los anillos de 221531 caían «cada 9 cuadros»; de 1 en 1 se vio que son cada 4 o 5.
- Creer que el cuadro lindo es el importante. El importante suele ser el anterior.
- Contar los cuadros repetidos como movimiento lento: a veces es sólo un video de 24 exportado a 30.
- Ignorar la tarjeta final: el autor está ahí. **Siempre se le da crédito.**
