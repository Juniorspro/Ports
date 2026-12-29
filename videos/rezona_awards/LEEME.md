# Rezona Awards: tres videos verticales en 3D

Tres cortos de 26 a 32 s (1080×1920, 30 fps) y sus miniaturas, hechos por código con three.js y renderizados cuadro
por cuadro en Chromium. Acá están los scripts; las tapas, los personajes, la música, las fuentes y los videos no se
suben porque son material de Rezona o de otras personas.

| Archivo | Qué hace |
|---|---|
| `js/motor.js` | Motor: luces, sombras, brillo, texto extruido, tarjetas redondeadas, transiciones con máscara, `cuadro(t)` determinista. |
| `js/comun.js` | Piezas compartidas: logo 3D, sobre, confeti, globos, pastillas. |
| `js/juegos.js` | Juegos y créditos («by»), tapas en 3D y personajes inflados. |
| `js/v1.js` · `v2.js` · `v3.js` | Los tres guiones. Cada uno publica `DUR` y `EV` (los golpes para el sonido). |
| `js/mini.js` | Las tres miniaturas. |
| `js/render.mjs` | Hoja de control (`--hoja t1,t2`) o cuadros finales (`--cuadros a b`, retoma donde quedó). |
| `js/evs.mjs` | Exporta `DUR` y `EV` a JSON para la mezcla. |
| `audio/pulso.py` | Mide el tempo real de una pista. |
| `audio/guion.py` · `mezcla.py` | Lleva la música a la grilla de cortes, sintetiza los efectos, nivela las voces y deja −14 LUFS. |
| `rezo/*.py` | Pasa la animación de la mascota de Blender a mallas por cuadro. |

## Lo aprendido

- **El tempo que da `beat_track` está redondeado a sus casilleros** (129,2 cuando era 126). Ajustar una recta a todos
  los pulsos y estirar con `rubberband`; si no, a los 15 s el corte ya no cae en el golpe.
- **Terminar con el final de la pista**, no con un fundido: la tarjeta de cierre se alinea con el último golpe.
- **Mirar la hoja de cuadros finales antes de codificar**: ahí se ven las tomas flojas sin gastar otro render.
- **Con varios procesos a la vez, un archivo temporal con nombre fijo se pisa**: sumar el número de proceso al nombre.
- **Brillo**: umbral por encima de 2,5 para que sólo se enciendan las luces; con 1,7 se lavan los blancos.
- **Miniatura vertical**: todo lo importante dentro del recorte 3:4 del centro, dos líneas de texto y una sola idea.
