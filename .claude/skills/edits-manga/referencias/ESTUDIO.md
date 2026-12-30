# El video de referencia, cuadro por cuadro

`video_referencia.mp4`: edit de @eyhurtie, 576 × 720, 30 cuadros por segundo, 12,3 s útiles (después viene el cierre de
TikTok). La música va a 118 pulsos por minuto y hay un corte por pulso: cada 0,508 s, unos 15 cuadros.

`goku-edit-720p60.mp4` es la versión propia, hecha entera por código con imágenes de Goku.

## Estructura

| Segundos | Escenario | Qué pasa |
|---|---|---|
| 0 a 3,4 | Pasto | 7 personajes, uno por pulso, cada uno con otro color de borde. El anterior queda chico atrás |
| 3,4 a 3,74 | Chorro | La imagen se estira en vertical y se vuelve líneas de color |
| 3,74 a 4,1 | Pasto oscuro | El personaje cae y aparece detrás de una grilla de puntos que se va |
| 4,1 a 6,1 | Ciudad | 4 planos. Clones en negativo, blancos, con una grilla fina en las luces |
| 6,1 | Panel | El plano se aplasta a una franja en el centro y a los costados asoma el siguiente, espejado |
| 6,1 a 8,15 | Nubes | 4 planos. Figuras hundidas en el mar de nubes, una sube desde abajo |
| 8,15 a 10,2 | Ciudad | Otra vuelta con otro personaje |
| 10,2 a 12,2 | Nubes | 4 planos |
| 12,2 a 12,55 | Final | El último golpe se deshace en puntos, tiembla y corta a negro |

## La transición

Es lo que define el estilo. `c` es el cuadro del corte, contando a 30 por segundo.

| Cuadro | Referencia | Cómo se hace (`cuadro()` en `m/guion.js`) |
|---|---|---|
| c−4, c−3 | Sube el brillo, la cámara retrocede de golpe, desenfoque hacia el centro | `p1`: `exp`, `desZ`; `sal` en `camara()` |
| c−2 | Todo pasa a blanco o negro puro, con grilla de puntos y bordes naranja y celeste | `p2`: `umb`, `trama`; los tres colores leen la grilla corridos |
| c−1 | Igual, con el primer velo blanco y rayas curvas | `p3`: `destello`, `bruma`, `rayas` |
| c | Blanco con las esquinas oscuras y franjas horizontales grises | `destello` .97 en uno de cada tres cortes, .34 en el resto; `franja()` en `m/motor.js` |
| c+1 | Ya es el plano nuevo: brillo quemado, negros bien negros, mucho resplandor, zigzag vertical en el centro | `exp` +3,4 que cae, `umb` .62, `glow` +.7, `onda` .030 |
| c+2 a c+4 | Queda el zigzag, el desenfoque baja, la imagen gira y se endereza | `e(12.5)` para la onda, `e(19)` para el desenfoque, `rota` |
| c+5 a c+7 | Limpio, pero todavía moviéndose | `fig()`: deriva de cada capa; `camara()`: avance lento |

`comparacion_transicion.jpg` tiene las dos, una arriba de la otra.

## Cómo está hecho cada efecto

- **Look de manga.** El color de la imagen se tira. Se separa en pelo, piel y ropa, cada uno con su escala de grises, y
  las líneas negras del dibujo se respetan. La ropa va casi negra para que el borde de luz resalte.
- **Borde de luz.** Se mira dónde termina la silueta completa en la dirección de la luz, no cada capa por separado. Así
  no aparecen bordes brillantes en el medio del pecho.
- **Imagen que se mueve.** Cada parte es una malla: gira sobre su articulación, crece y se acerca a la cámara. El pelo
  lleva una onda que crece hacia la punta.
- **Pasto.** Miles de hojas en 3D, atrás y adelante de la figura, con viento.
- **Humo y nubes.** Fotos de nubes pasadas a grises, en varios planos, que se deforman despacio.
- **Desenfoque de movimiento.** Cada cuadro es el promedio de 14 momentos. Sin eso, a 60 fps se ve a saltitos.
- **Terminación.** Resplandor en tres tamaños, destello horizontal celeste, separación de color en los bordes, esquinas
  oscuras, grano y contraste.

## El audio

`musica_original.mp3` es el audio del video tal cual. `musica_limpia.mp3` es la del edit: se sacó el grito que hay entre
3,33 y 4,05 s separando la voz, se tapó el hueco con el golpe siguiente al revés y un barrido de ruido, y se cortó el
cierre de TikTok.
