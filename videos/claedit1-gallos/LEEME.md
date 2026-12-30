# Edit de gallos sobre «I Wonder» (@ClaEdit1)

Edit vertical de 36,5 s (1080 × 1920, 24 fps). Un gallo gigante canta en el cielo, un pollito lo mira y a los 5 s explota
el primer drop. En pantalla sólo hay palabras sueltas de la canción, puestas en el momento en que se cantan. Todo se
dibuja con WebGL2 en `m/` y sale de `cuadro(t)`: mismo tiempo, misma imagen.

## Estructura (pulso de 0,627 s; `B(k)` en `m/motor.js`)

| Tiempo | Pulso | Escena | Archivo |
|---|---|---|---|
| 0–5,2 s | 0–8 | El gallo canta en el cielo; la cámara entra en la pupila | `intro.js` |
| 5,2–15,2 s | 8–24 | Primer drop: alas y rayos, amanecer, tarjetas, corrida, cima, grito y frenada de cinta | `drop1.js` |
| 15,2–20,2 s | 24–32 | Respiro: el huevo se rompe, el pollito con sombra de gallo | `calma.js` |
| 20,2–22,7 s | 32–36 | El ojo se abre en frío y el canto trae el segundo drop | `respiro.js` |
| 22,7–32,8 s | 36–52 | Segundo drop: sol, corona, ejército bajo la luna, corrida nocturna, vuelo al amanecer | `drop2.js` |
| 32,8–36,5 s | 52– | Cierre en la cima | `drop2.js` |

Cada archivo conserva el tiempo original de la canción; `guion.js` lo corre con un desfase en pulsos por tramo.

## Cómo se arma

1. Poner el material en `orig/`, `vid/`, `clip/` y `ref/a.wav` (no está en el repo: es de terceros).
2. `py/recorta.py` recorta fotos (BiRefNet) y `py/plumas.py` separa plumas y grietas.
3. El gallo que canta: `py/canta.py` recorta cuadros clave, `py/sigue.py` los lleva al resto con flujo óptico y
   `py/arma_can.py` los guarda ya acomodados palabra por palabra al tiempo de la canción (`clip/map.json`).
4. `py/mez.py` empalma la canción por compases, agrega los efectos y deja la mezcla en −14 LUFS.
5. `node render.mjs edit.html hoja.jpg --hoja 1,2,3 --k .35 --n 3` para mirar; `./lanza.sh` y `./arma.sh 1080` para el final.
6. `py/rev.py` busca cuadros faltantes, negros o congelados y lista los cortes.

## Créditos del material

La canción es de Kanye West (muestra de Labi Siffre) y tiene derechos: al publicar conviene usar el sonido oficial.
El gallo que canta sale de un clip de TikTok de @rushisomos (acreditado en pantalla); la idea del gallo en el cielo, de un
video de @kaanomeg. Conviene pedirles permiso o etiquetarlos. Efectos de sonido y videos de rayos: Mixkit (clips 47948 y
47947; licencia gratuita de Mixkit). Nubes: las mismas de `../claedit1/LEEME.md`.

- `c495`: https://www.pexels.com/photo/close-up-of-a-crowing-rooster-in-action-31021442/
- `e10`: https://www.vecteezy.com/png/52388509-a-single-brown-egg-isolated-on-a-transparent-background-showcasing-its-smooth-texture-and-natural-coloring-egg-isolated-on-transparent-background
- `e109`: https://www.vecteezy.com/png/67215069-cracked-brown-egg-shell-png-against-transparent-background-for-food-design-culinary-projects-or-fragility-concept-art
- `e167`: https://www.vecteezy.com/free-png/cracked-egg-shell
- `f471`: https://www.vecteezy.com/free-photos/rooster-face
- `f549`: https://unsplash.com/photos/a-close-up-of-a-roosters-face-with-a-blurry-background-VQHpoevFZAg
- `g107`: https://www.vecteezy.com/png/65444897-stunning-black-rooster-standing-on-a-transparent-background
- `g227`: https://www.vecteezy.com/photo/60004317-aggressive-rooster-crowing-and-flapping-wings-on-dark-background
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
