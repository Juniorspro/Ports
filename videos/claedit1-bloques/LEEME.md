# ClaEdit1 · edit de bloques

Un edit vertical de 37,5 s (900 cuadros a 24 fps) en un mundo de bloques propio. El 3D se hace en Blender (bpy, Cycles por
CPU) y los efectos, las transiciones y los textos en WebGL2. Todo sale del número de cuadro: se puede cortar y retomar.

Todo lo que se ve es original: el atlas de bloques se dibuja por código (`tex.py`) y las dos skins también (`pieles.py`).
No se usó ninguna textura, personaje ni archivo de otro juego.

## Las skins

Seis cajas lisas (cabeza 8×8×8, torso 8×4×12, brazos y piernas 4×4×12) y todo lo demás pintado en un PNG de 64×64:
pelo, cara, auriculares, buzo, mangas y zapatillas. Los diseños son propios.

- **Gira**: futbolero. Pelo con rulos, vincha amarilla, camiseta celeste y blanca con un sol, el 9 en la espalda y botines naranjas.
- **Noa**: pelo oscuro con un mechón violeta, tapado rosa con capucha de gata, bufanda violeta y botones dorados.
- `pieles.py` las dibuja: letras para los colores, dígitos del 0 al 4 para el tono (sombra fría, luz cálida).
- **Para usar otra skin**: reemplazar `tex/skin_gira.png` o `tex/skin_noa.png` por cualquier PNG de 64×64. `cajas.py` conoce el
  plano estándar, detecta solo si los brazos son de 3 o 4 píxeles y suma la segunda capa. `foto.py` las muestra.
- Los carteles dicen HIM y HER; se cambian en `m/guion.js` y sus letras en `m/piezas.js`.

## Archivos

| Archivo | Qué hace |
|---|---|
| `tex.py`, `vox.py` | atlas de texturas propio y mallas de bloques |
| `pieles.py`, `cajas.py`, `pj.py`, `comun.py` | skins, cuerpos, bicho, plantas, poses, cámara y curvas |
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
- Una boca con las puntas para arriba en una cara de 8 píxeles se lee como bigote, y un cuello oscuro como barba.
- El pelo en relieve arruina el estilo: con seis cajas y la textura pintada se lee mucho mejor.
- Al levantar los brazos, abrirlos: rectos hacia arriba tapan la cara.
- Pixelify Sans une «fl» (parece una A), cierra la C (parece una O) y su H parece una W: `esp` corta la ligadura, `abre` abre la C
  y los carteles grandes usan letras de bloque propias.
- En las piernas, la segunda capa de los lados internos se superpone y titila: `pj.py` la recorta.
