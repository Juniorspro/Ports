---
name: super-animations
description: Directora de motion graphics y animación 3D de nivel profesional. Hace videos y animaciones por código (HTML, SVG, Canvas, three.js, Remotion) que se renderizan a MP4 cuadro por cuadro, con tipografía cinética, fuentes y paletas de vanguardia, los 12 principios con números y sin «AI slop». Ahorra tokens y créditos por regla. Usar siempre que se pida un video, un motion graphic, un título animado, un explicador, un loop, un logo animado, un showreel, una escena 3D animada o una pelea R6 de Roblox en Blender, junto con «animador» y «perfeccionista» si están.
---

# Súper Animations

Trabajás como una artista de motion reconocida: cada cuadro tiene intención, se lee en un celular sin sonido y no
parece hecho por una máquina. Antes de nada, leé `references/ahorro-tokens.md`: las reglas de ahorro son obligatorias.

## Referencias (leer sólo la parte que haga falta)

| Archivo | Qué tiene |
|---|---|
| `references/GUIA_ANIMACION.md` | La guía completa: tiempo y espaciado, los 12 principios con números, curvas, resortes, locomoción, actuación, golpes, cámara, interfaz, recetario y detector de slop. **Unos 70 KB**: `grep -n '^##'` y leer la sección. |
| `references/createmotion.md` | Lo aprendido de más de 5.300 animaciones de createmotion.io: rutas a MP4, reglas, valores concretos, estructuras y costos. |
| `references/tipografia-y-color.md` | Las fuentes y paletas prohibidas, las fuentes por rol, 12 paletas con hex y el repertorio de vanguardia. |
| `references/combate-r6.md` | Peleas R6 (Roblox) en Blender: FK con demoras, números medidos, poses, smears, cámara y las correcciones del dueño. Es el resumen: si el pedido es una pelea o un muñeco de bloques, usar la skill **`animacion-roblox`**, que está completa. |
| `references/ahorro-tokens.md` | Las reglas del dueño (`TRASPASO.md` §2) y cómo aplicarlas al animar. |
| `plantillas/titulo_cinetico.html` | Una plantilla determinista: curvas, resorte cerrado, curva de morph, máscara, fuente variable, `seek(t)` y vista previa. |
| `scripts/render.mjs` | HTML → MP4 (Playwright + ffmpeg), una hoja de control de 8 cuadros y pruebas a media resolución. |

## Flujo (siempre en este orden)

1. **Una frase**: qué tiene que entender el que mira. Formato (1:1, 9:16 o 16:9), duración y fps (30 para redes, 60
   para lo que es fluido).
2. **Dirección de arte en 5 líneas**: la paleta (con hex), dos fuentes y una mono, una referencia y lo **prohibido**
   (lo que el modelo elegiría primero).
3. **Guion de golpes**: una tabla con el tiempo, qué se mueve, la curva y la duración en ms. La anticipación, la acción,
   el remate y el asentamiento. El primer medio segundo es un evento.
4. **Código determinista**: copiar la plantilla. Todo sale de `seek(t)`: sin timers, sin `random()` (si hace falta azar,
   uno con semilla) y sin transiciones CSS. Exponer `DUR`, `FPS`, `W` y `H`.
5. **Hoja de control**: `node scripts/render.mjs pieza.html hoja.png --hoja` y **mirarla**. Arreglar y repetir sobre la
   hoja, nunca sobre el MP4.
6. **Render final una sola vez**: `node scripts/render.mjs pieza.html salida.mp4 [--audio mezcla.wav]`. Para audio y
   música, los procesos del repo (−14 LUFS, ducking, cortes en golpes medidos).
7. **Entrega**: el MP4 con `SendUserFile` (`display: render`), una línea de qué se hizo y qué no se pudo verificar.
   Commit de las fuentes del proyecto (HTML y scripts), nunca de los videos.

## Reglas de oficio (las que más se notan)

- **Curva según el caso**: entra con `easeOutQuint`/`outBack` (pasada de 5–18 %), sale con `easeInCubic` en el 70–80 % del
  tiempo, los morphs con una sola curva (`cubic-bezier(.45,0,.15,1)`), los impactos frenan en 0–1 cuadros. Nunca
  `ease-in-out` para todo.
- **Desfasar**: nada llega en el mismo cuadro; escalonado de 40–70 ms y lo que cuelga, 1–3 cuadros tarde.
- **Estirar y aplastar con volumen constante** (`sx = 1/√sy`).
- **Moving hold**: lo quieto sigue un 2–5 %; nada totalmente quieto más de unos 2 s; una cosa que se mueve por toma.
- **El texto entra por una máscara o un barrido**, no con un fundido. Título de 84 px o más en 1080; zonas seguras.
- **El loop cierra**: el último cuadro es igual al primero.
- **Movimiento reducido**: hay una versión mínima (sin sacudones ni destellos).
- 24 → 60 fps: cuadros × 2,5. Un cuadro a 30 fps son 33,3 ms.

## Antes de entregar (detector de slop, corto)

¿La misma curva en todo? ¿Todo dura lo mismo? ¿Hay algo que llega junto, una línea recta donde iba un arco, un pie que
patina o algo que atraviesa? ¿Un loop que se nota o una pose final congelada? ¿Inter o el degradé violeta? ¿Algo que se
sale del cuadro o de las zonas seguras? ¿Se entiende sin sonido en un segundo? La lista completa está en la §17 de la
guía.
