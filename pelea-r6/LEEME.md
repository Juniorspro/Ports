# Pelea R6 en Blender

- `pelea_r6.mp4` : la pelea terminada, 1080p a 60 cuadros por segundo, con sonido.
- `pelea_r6.blend` : la escena editable (guardada con Blender 5.1; las texturas van adentro).

## Cómo están armados los cuerpos
Seis bloques por peleador. Cada **brazo es solo el antebrazo (codo a mano)** y cada **pierna es solo la canilla (rodilla a pie)**.
El origen de cada bloque está en el codo o en la rodilla, así que si rotás `Claro_antebrazo_D` gira desde el codo; nada cuelga del hombro ni de la cadera.
Hay una clave por cuadro en lugar, giro y escala. Los golpes están marcados en la línea de tiempo.

Colecciones: `Claro`, `Oscuro`, `Bordes` (contornos), `Smears`, `Efectos`, `Sombras`, `Escenario`, `Luces`, `Camara`.

## Rehacer todo desde los scripts
Hace falta Python 3.13 con `bpy numpy scipy opencv-python-headless`, y `ffmpeg`.

| archivo | qué hace |
|---|---|
| `coreografia.py` | la pelea: poses, pasos y contactos |
| `toma.py` | congelados del golpe, cámara lenta, cámara y sacudones |
| `maqueta.py` | vista rápida y medidas (contactos, patinadas, giros bruscos) |
| `cruces.py` | busca bloques metidos dentro de otros |
| `escena.py` | arma el `.blend` (cuerpos, tela, smears, efectos, escenario, luces) |
| `rinde.py` | rinde cuadros sueltos; se puede repartir en varios procesos y retomar |
| `sonido.py` | sonido sintetizado, clavado a los mismos cuadros |

```
python escena.py pelea_r6.blend
python rinde.py pelea_r6.blend cuadros 0 1 1600 4 0 516 1
python sonido.py pelea.wav
ffmpeg -framerate 60 -i cuadros/%04d.png -i pelea.wav -vf "scale=1920:1080:flags=lanczos" -af loudnorm=I=-14:TP=-1.5 -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 256k -ar 48000 pelea_r6.mp4
```

`motor/puntos.py`, `motor/horno.py`, `motor/base.py` y las texturas de `motor/tex` salen del paquete `skills-animacion-vfx`; `puntos.py` tiene un agregado para devolver las 240 muestras por segundo.
