# ClaEdit1 · edit de bloques

Un edit vertical de 37,5 s (900 cuadros a 24 fps) en un mundo de bloques propio. El 3D se hace en Blender (bpy, Cycles por
CPU) y los efectos, las transiciones y los textos en WebGL2. Todo sale del número de cuadro: se puede cortar y retomar.

Todo lo que se ve es original: el atlas de bloques se dibuja por código (`tex.py`) y las dos skins también (`pj.py`).
No se usó ninguna textura, personaje ni archivo de otro juego.

## Las skins

- **Gira**: pelo castaño desmechado, auriculares naranjas, buzo crema con un girasol y zapatillas amarillas.
- **Noa**: pelo plateado largo que se mueve, una luna en el pelo, buzo lavanda, mangas a rayas y botas claras.
- Cada parte se pinta píxel por píxel con una rampa de cinco tonos (`rampa`): sombra fría, luz cálida.
- Codos y rodillas se doblan solos según el ángulo del hombro o la cadera (clase `Sk`).
- Para hacer otra: copiar `gira()` y cambiar colores, dibujo del pecho y largos del flequillo. `foto.py` y `pru.py` la muestran.

## Archivos

| Archivo | Qué hace |
|---|---|
| `tex.py`, `vox.py` | atlas de texturas propio y mallas de bloques |
| `pj.py`, `comun.py` | skins, bicho, plantas, poses, cámara y curvas |
| `esc1.py` … `esc4.py`, `esc.txt` | las 17 escenas y sus cuadros |
| `tira.py`, `lanza.sh` | render por tramos (`./lanza.sh r 810 1440 8 4 11`) |
| `m/` | montaje: `plano.js` (efectos), `piezas.js` (textos y gráficos), `guion.js` (línea de tiempo) |
| `monta.sh`, `arma.sh` | cuadros con efectos y video final (`1080` o `720`) |
| `ver.sh`, `hj.sh`, `todo.py`, `rev.py` | hojas de control y búsqueda de errores |
| `mez.py` | mezcla de audio a −14 LUFS |

## Lo que falta en esta carpeta (a propósito)

- La canción y los sonidos (`aud/`, y la ruta que usa `mez.py`): no se suben, son de sus dueños.
- La fuente Pixelify Sans (licencia OFL): `@fontsource/pixelify-sans` de npm, en `fu/`.
- Los cuadros y los videos.

## Aprendido

- Los golpes reales de la batería caían unos 40 ms antes de la grilla de 65 pulsos: conviene medir y mover el cero.
- 810×1440 a 8 muestras con limpieza de ruido, ampliado en el montaje, rinde casi igual que 1080 y tarda la mitad.
- Una boca con las puntas para arriba en una cara de 8 píxeles se lee como bigote: mejor dos píxeles y nada más.
- Al levantar los brazos, abrirlos: rectos hacia arriba tapan la cara.
