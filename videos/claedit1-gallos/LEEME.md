# Edit de gallos: «Find your dreams» (@ClaEdit1)

Edit vertical de 44 s (1080 × 1920, 24 fps) con gallinas y gallos, motivacional y en inglés, sobre un recorte por
compases de *I Wonder*. Todo se dibuja con WebGL2 en `m/` y sale de `cuadro(t)`: mismo tiempo, misma imagen.

## Estructura (pulso de 0,627 s; `B(k)` en `m/motor.js`)

| Tiempo | Pulso | Escena |
|---|---|---|
| 0–15,2 s | 0–24 | Calma: los ojos, «They called you chicken», el huevo, la sombra de gallo, «wake up» |
| 15,2–25,2 s | 24–40 | Primer drop: RISE, BEFORE THE SUN, tarjetas, corrida en stop-motion, frenada de cinta |
| 25,2–30,2 s | 40–48 | Respiro: caer, que te miren, y el canto del gallo que trae el segundo drop |
| 30,2–40,3 s | 48–64 | Segundo drop: THE ROOSTER WAKES THE SUN, la corona, el ejército, el vuelo |
| 40,3–44 s | 64–70 | Cierre: amanecer en la cima |

## Cómo se arma

1. Poner el material en `orig/`, `vid/` y `ref/a.wav` (no está en el repo: es de terceros).
2. `py/recorta.py` recorta fotos (BiRefNet), `py/recvid.py` recorta un clip, `py/plumas.py` separa plumas y grietas.
3. `py/mez.py` empalma la canción por compases, agrega los efectos y deja la mezcla en −14 LUFS.
4. `node render.mjs edit.html hoja.jpg --hoja 1,2,3 --k .35 --n 3` para mirar; `./lanza.sh` y `./arma.sh 1080` para el final.
5. `py/rev.py` busca cuadros faltantes, negros o congelados y lista los cortes.

## Créditos del material

La canción es de Kanye West (muestra de Labi Siffre) y tiene derechos: al publicar conviene usar el sonido oficial.
Efectos de sonido y videos de rayos y gallo: Mixkit (clips 47948, 47947 y 49044; licencia gratuita de Mixkit).
Nubes: las mismas de `../claedit1/LEEME.md`. No se quitaron marcas de agua: las imágenes que la traían se descartaron.

- `c495`: https://www.pexels.com/photo/close-up-of-a-crowing-rooster-in-action-31021442/
- `e10`: https://www.vecteezy.com/png/52388509-a-single-brown-egg-isolated-on-a-transparent-background-showcasing-its-smooth-texture-and-natural-coloring-egg-isolated-on-transparent-background
- `e109`: https://www.vecteezy.com/png/67215069-cracked-brown-egg-shell-png-against-transparent-background-for-food-design-culinary-projects-or-fragility-concept-art
- `e167`: https://www.vecteezy.com/free-png/cracked-egg-shell
- `f471`: https://www.vecteezy.com/free-photos/rooster-face
- `f518`: https://www.pinterest.com/pin/vibrant-rooster-photography--7529524370469237/
- `f549`: https://unsplash.com/photos/a-close-up-of-a-roosters-face-with-a-blurry-background-VQHpoevFZAg
- `g107`: https://www.vecteezy.com/png/65444897-stunning-black-rooster-standing-on-a-transparent-background
- `g227`: https://www.vecteezy.com/photo/60004317-aggressive-rooster-crowing-and-flapping-wings-on-dark-background
- `g332`: https://wallpapers.com/portrait
- `g87`: https://www.vecteezy.com/png/51753672-full-body-of-rooster-isolated-on-transparent-background
- `k107`: https://www.vecteezy.com/free-png/baby-chick
- `m301`: https://www.vecteezy.com/free-png/cliff
- `m336`: https://www.vecteezy.com/png/57459723-vibrant-minimalist-rocky-mountain-peak-rugged-terrain-grey-stone-isolated-exclusive
- `m382`: https://www.vecteezy.com/free-png/mountains-png
- `n24`: https://www.vecteezy.com/png/48379943-single-brown-egg-nestled-in-bed-of-straw-facing-forward-on-transparent-background-ai-generative
- `p41`: https://www.vecteezy.com/png/47116472-hen-on-transparent-background
- `p53`: https://www.vecteezy.com/png/47116475-hen-on-transparent-background
- `v14`: https://www.vecteezy.com/png/47827007-flying-hen-on-transparent-background
- `v19`: https://www.vecteezy.com/png/47827022-flying-hen-on-transparent-background
- `v30`: https://www.vecteezy.com/png/47827019-flying-hen-on-transparent-background
- `v32`: https://www.vecteezy.com/png/47827023-flying-hen-on-transparent-background
- `v42`: https://www.vecteezy.com/png/47827029-flying-hen-on-transparent-background
- `v443`: https://www.vecteezy.com/png/68186769-a-rooster-with-wings-spread-wide-in-flight-isolated-on-transparent-background
- `v55`: https://www.vecteezy.com/png/47827002-flying-hen-on-transparent-background
- `v75`: https://www.vecteezy.com/png/47827011-flying-hen-on-transparent-background
- `v80`: https://www.vecteezy.com/png/47827003-flying-hen-on-transparent-background
- `v83`: https://www.vecteezy.com/png/47827011-flying-hen-on-transparent-background
- `v91`: https://www.vecteezy.com/png/47827025-flying-hen-on-transparent-background
- `v95`: https://www.vecteezy.com/png/47827004-flying-hen-on-transparent-background
- `w203`: https://www.vecteezy.com/png/46812054-gold-crown-on-transparent-background
- `x397`: https://www.nicepng.com/ourpic/u2q8a9u2o0w7u2a9_falling-feathers-floating-feather/
