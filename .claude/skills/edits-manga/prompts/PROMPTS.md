# Prompts

Lo que está entre llaves se cambia. Van en orden, pero cada uno sirve suelto.

## 1. Pedir el edit entero

> Usá la skill edits-manga. Quiero un edit de {personaje} como `referencias/video_referencia.mp4`, con todos los efectos:
> blanco y negro de manga, borde de luz de color, pasto, ciudad de noche, mar de nubes, puntos de semitono, destello en
> cada corte y final que se deshace. Música: {archivo}. 720 × 900 a 60 fps. Buscá {14} imágenes con poses distintas,
> separá pelo, brazos y manos en capas y animalas. Antes del render final mirá una hoja con un cuadro por toma y otra con
> los 16 cuadros de una transición, comparala con la referencia y corregí. Entregame el MP4 cuando esté revisado entero.

## 2. Animar una sola imagen

> Usá la skill edits-manga. Animá esta imagen: {archivo}. Seguí `imagenes/INSTRUCCIONES.md`: recorte, grilla, lazos,
> capas y `una.html`. Capas que quiero: {pelo, brazo derecho, puño, capa}. Mostrame la hoja de capas y la de movimiento,
> y después el MP4 con el texto {NOMBRE} y luz {verde}.

## 3. Buscar imágenes

Búsquedas que dieron las mejores (cambiar el personaje):

- `{goku} png transparent render full body` para figuras ya recortadas
- `{goku} {ultra instinct} render png hd`
- `{goku} punch towards camera art` para poses con profundidad
- `{goku} side profile manga panel`
- `{goku} manga black and white close up`
- `dark storm clouds photo`, `sea of clouds from above`, `cumulus black background` para los cielos

> Bajá {40} candidatas de {personaje}, armá una hoja con miniaturas y elegí {16}: 1000 px o más, pelo entero, una sola
> figura, sin texto encima. Que no se repita la pose: cara de frente, perfil, golpe a cámara, manos, cuerpo entero y de
> chico. Guardá la dirección y la página de cada una.

## 4. Dibujar los lazos

> Mirá `grilla.jpg` de {nombre}. Escribí `lazos/{nombre}.json` con {pelo, brazo_izq, mano_der}. Puntos en porcentaje, de
> atrás hacia adelante. Contra el fondo pasate 3 o 4 puntos; contra la cara y la ropa seguí la línea negra. Pivotes en las
> articulaciones. Después corré `manga.py` y `vercapas.py`, buscá restos en la capa cuerpo y corregí hasta que no queden.

## 5. Estudiar un video nuevo

> Sacá todos los cuadros de {video}. Marcá cada corte y medí cada cuánto caen. Para tres cortes distintos poné en una
> hoja los 4 cuadros de antes y los 6 de después, y escribí qué cambia en cada uno: brillo, desenfoque (dirección y
> centro), puntos, color, deformación, líneas. Después pasalo a curvas en `cuadro()` de `m/guion.js` y comparame las dos
> hojas, la del video y la nuestra.

## 6. Escenarios nuevos

> Agregá a `m/escenas.js` un escenario {desierto con rocas flotando}. Cielo de foto pasada a tonos con `nubes.py`, tres
> planos de profundidad con tarjetas, algo adelante que tape el borde de abajo de la figura ({arena que vuela}), polvo
> rojo y celeste, y blanco y negro salvo {un color}. Mostrame un cuadro al lado del pasto para ver que sean del mismo video.

## 7. La música

> Sacá el audio de {video}. Separá la voz con demucs. Si hay alguien hablando o gritando, decime en qué segundo, usá la
> versión sin voz sólo en ese pedazo y tapá el hueco con un golpe al revés y un barrido de ruido que termine justo en el
> pulso. Sacá el cierre de TikTok. Entregá MP3 y WAV a −9 LUFS sin saturar.

## 8. Corregir

| Decís | Se toca |
|---|---|
| "Parece una foto con filtro" | En `fig()`, subir la deriva: `u*9` en el giro, `u*.45` en `z`. En `camara()`, `-.34*u` |
| "La transición no pega" | En `cuadro()`: `exp` después del corte (3.4), `umb` (.62), `glow` (.7) |
| "Se ve muy blanco" | `destello`: bajar .97, o subir la velocidad `e(55)` a `e(80)` |
| "Más zigzag" | `onda` .030 → .040; `onF` cambia cuántas ondas entran |
| "Más puntos" | `trama` y `tramaT` (tamaño del punto) |
| "No se entiende la cara" | `luz` más alta en esa toma; `liso` 0 en los lazos |
| "El borde de luz no se ve" | `fuerza`, o un color de `R` más alto |
| "Se corta la cabeza" | Bajar `alto` o `y` en `D` |

## 9. Fondos o figuras con IA de imágenes

Sólo si no hay foto que sirva. En inglés rinde más:

> Black and white manga ink illustration, {character description, original design}, {pose reaching toward camera, strong
> foreshortening}, full hair visible, clean black outlines, flat cel shading in four grey tones, plain white background,
> no text, no watermark, high resolution

> Dramatic cumulus storm clouds at night, moonlit rim, pure black sky, black and white photograph, no ground, no text
