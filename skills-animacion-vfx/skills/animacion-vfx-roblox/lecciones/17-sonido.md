# 17 · Sonido

> **Corregido por quien dirige:** esto sirve para maquetar un video. En el juego terminado van **grabaciones reales** (lección 36). Las reglas de abajo valen igual para las dos cosas.

`scripts/sonido.py` fabrica todos los efectos desde cero (ruido filtrado y ondas): nada grabado ni bajado, así que se puede usar sin pedir permiso.

```
sonido.py guion.txt salida.wav segundos [fps]
```

Una línea por evento: `cuadro tipo [fuerza 0–1,5] [lado −1…1] [largo en segundos] [tono]`. Lo que va después de `//` se ignora.

| Tipo | Suena a | Uso |
|---|---|---|
| `golpe` | puñetazo con cuerpo grave | contactos; tono < 1 más pesado |
| `tajo` | filo que corta | armas, patadas rápidas |
| `aire` | soplido que pasa | el brazo antes de pegar, algo que vuela |
| `tela` | roce corto | armarse, frenar |
| `paso` | pisada | pies, segundo rebote |
| `retumbe` | grave largo | caídas, debajo de un golpe fuerte |
| `trueno` | estallido grande con cola | el golpe final |
| `fuego` | llama | auras |
| `subida` | crece y corta | carga antes del final |
| `brillo` | campanita metálica | destellos, filo |
| `viento` | ambiente | fondo |
| `zumbido` | eléctrico | poder, tensión |
| `silencio` | **apaga todo** un instante | justo antes del golpe grande |

## Un golpe no es un sonido, son cuatro

```
41 aire 0.8        2 cuadros antes: el brazo que viene
43 golpe 1.35      el contacto exacto
43 retumbe .5      el peso, debajo
47 aire .5 .3 .4   el rival que sale, hacia la derecha
```

## Reglas

1. **El sonido cae en el cuadro del contacto**, no uno después. Si dudás, 1 cuadro **antes** (se percibe junto).
2. **Silencio antes del grande**: 50 a 80 ms de nada. Hace más que subir el volumen.
3. **Variá el tono** ±15 % entre golpes iguales.
4. **Panea** según la posición en pantalla.
5. Los golpes de una ráfaga, a 0,5–0,8; el final a 1,4.
6. Las caídas, **más graves** que los golpes.
7. El golpe suena entero sobre la imagen quieta. Con `--audio partitura.txt`, `video.py --congela` conserva el evento del contacto y desplaza los posteriores. Un WAV o FLAC debe traer las pausas incluidas.
8. Volumen final: −14 LUFS integrados (`video.py` normaliza a −14 con objetivo de pico verdadero en −1,5 dBTP). una ulti de práctica quedó en −12,1 LUFS con pico en −1,0 dBFS.

## Error que ya pasó

La primera línea del guion no puede empezar con `#` si se llama a `sonido.py` directo (espera números). Con `video.py --audio guion.txt` los `#` se limpian solos.

Los guiones aceptan comentarios con `#` o `//`. Fijá el chasquido, la caída grave y la resonancia en pistas distintas. Una entrada, un máximo local y una cola de campana pueden ocurrir en tres instantes diferentes. Medí la mezcla codificada con `ffmpeg -i salida.mp4 -af ebur128=peak=true -f null -`. Un pico por cuadro o el RMS mono del lector no son LUFS.
