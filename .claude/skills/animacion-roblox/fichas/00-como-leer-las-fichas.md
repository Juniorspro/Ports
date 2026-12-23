# Fichas: los 15 videos, cuadro por cuadro

Cada ficha cuenta **qué pasa en cada cuadro**, **por qué funciona** y **cómo llevarlo a una animación propia**.
Los números de cuadro son los del archivo de video (el primero es el 0). A 30 fps un cuadro dura 33 ms; a 24 fps, 42 ms.

| Ficha | Autor (sale en el propio video) | Qué es | Para qué abrirla |
|---|---|---|---|
| [221531](221531-selsegisvfx-espada-y-remate.md) | @selsegisvfx | Combo de espada en juego, con VFX | Ráfagas con efectos, destello de cuerpo, remate a cámara |
| [221532](221532-mjjbadev-pelea-sin-efectos.md) | @mjjbadev | Pelea larga sin ningún efecto | Que la animación se sostenga sola; hit-stop; cámara |
| [221533](221533-cesscret-cuatro-idles.md) | @cesscret | Cuatro poses de espera | Idles con personalidad |
| [221534](221534-hovark-una-de-las-mejores.md) | @hovark_ | Una piña, un lanzamiento y una caída | Anticipación, retención, cuadros de impacto, el vacío |
| [221535](221535-hovark-martillo.md) | @hovark_ | Martillo gigante | Peso, arrastre, arcos |
| [221536](221536-hovark-lanzar-y-recibir.md) | @hovark_ | Agarre, lanzamiento y dos piñas | Rival fuera de cuadro, tijeras de cámara |
| [221537](221537-tuuurex-hacha-en-loop.md) | @tuuurex | Hachazo en loop de 166 cuadros | Loops, congelar el golpe, rebotes |
| [221538](221538-hovark-combo-en-la-pared.md) | @hovark_ | Combo contra una pared, tres cámaras | Ráfagas largas, coreografía de a dos |
| [221539](221539-gfxcomet-menu-animado.md) | @gfxcomet | Menú principal animado | Animación de interfaz en Roblox |
| [221540](221540-kraftyy1232-black-flash.md) | @kraftyy1232 | Pelea completa «Black Flash» | Todo junto: clima, cámara, VFX, texto, remate |
| [221647](221647-ershariumus-12-principios.md) | @ershariumus | Los 12 principios en una lámina | Repaso rápido |
| [221648](221648-balamakesgames-12-principios.md) | @balamakesgames | Los 12 principios, bien contra mal | Ver qué rompe cada principio |
| [221649](221649-weenocks-timing-en-r6.md) | @weenocks | Timing y movimiento, en un R6 | Separación de claves, el giro seco |
| [221650](221650-drawlikeasir-exageracion.md) | drawlikeasir | Exageración | Empujar la pose |
| [221651](221651-likinema-smears.md) | likinema | Smears | Cuadros deformados |

## Cómo se miraron

1. `scripts/analiza.py video.mp4` midió tamaño, cuadros por segundo, cuadros repetidos, cortes, picos de energía y tramos quietos.
2. `scripts/hoja_video.py` armó hojas de contacto con el número de cada cuadro. Primero todo el video cada 6 a 30 cuadros y después
   acercamientos de 1 en 1 o de 2 en 2 donde había golpes.
3. Se anotó lo que se veía. Donde algo no se distingue (por ejemplo, qué mano pega en un cuadro borroso) la ficha lo dice.

En el .zip están los videos en `videos/` y las hojas en `hojas/` (mismo número que la ficha). En el repositorio público no van:
son de sus autores.

**Límite que hay que saber:** se juzgó sobre cuadros quietos y mediciones, no viéndolos correr. La sensación de ritmo sale de contar cuadros.
