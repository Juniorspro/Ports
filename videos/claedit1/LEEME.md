# Edit de @ClaEdit1: «See You Again»

34 s, 1080 × 1920, 24 cuadros por segundo («chop»). Une tres estilos en un solo edit: collage de girasoles y cielo, tipografía
con cámara 3D, e inversiones duras en blanco y negro. Todo sale de `cuadro(t)`: el mismo tiempo da siempre la misma imagen.

| Archivo | Qué hace |
|---|---|
| `js/motor.js` | Capas en perspectiva, texto en aro, trama de puntos, sombras, neón, desenfoque de movimiento por acumulación y acabado (párpado, pantalla curva, zoom, grano). |
| `js/base.js` | Letras, abeja con alas separadas, girasoles, sol, paredes de texto. |
| `js/acto1.js` | 0 a 6,26 s: blanco y negro, ojos de girasol. |
| `js/acto2.js` | 6,26 a 13,95 s: beso, tarjetas 3D, columnas, manos. |
| `js/acto3.js` | 13,95 a 34 s: inversiones, ojo de buey, cielo, atardecer, marca. |
| `render.mjs` | `node render.mjs edit.html hoja.jpg --hoja 1,2,3 --k .4` para revisar; `lanza.sh` para el render completo. |
| `py/` | Recortes, texturas, empalme y volumen de la música. |

Pulso de la canción: un golpe cada 0,38215 s, el primero en 0,1875 s. Los cortes salen de ahí (`B(n)`).

No están en el repo las imágenes, los videos, las fuentes ni la música: son de terceros. Fuentes tipográficas: Anton,
Archivo, Bodoni Moda y Abril Fatface (paquetes `@fontsource`).

## Créditos

- Estilos que lo inspiraron: @predossousa, @tom07val_ae y @hlxvjaime (TikTok). No se usó ningún cuadro de sus videos.
- Canción: *See You Again*, Tyler, The Creator con Kali Uchis.
- Obras: *Psique reanimada por el beso del amor* (Canova), *La creación de Adán* (Miguel Ángel), Apolo de Belvedere.
- Videos: Mixkit (36474, 4680, 25215).
- Fotos: Pexels (18692011, 15439299, 34567436, 2097628, 31808266, 37144017, 29908765, 27868695 y búsquedas
  «hand holding sunflower», «cumulus clouds», «rose garden»), pxhere (751085, 1506523).
- Recortes: pngplay, pngmart (47348, 182103), freepngimg (112295), rawpixel (28306199), Vecteezy (57552108, 59250735,
  47921003, 49884221, 21888200 y nubes), 1stdibs, MutualArt y Lapham's Quarterly.
