# 221539 · @gfxcomet · un menú principal animado

576×1024, 24 fps, 1281 cuadros. No es una pelea: es **interfaz de Roblox animada**. De 0 a 159 se ve el menú; de 159 a 583, el menú de cerca; en 589
muestra la publicación original (la firma `t3c.c`, animación de un menú que otra persona diseñó) y de 861 en adelante, la página de recursos de gfxcomet.

## La entrada del menú, cuadro por cuadro (24 fps)

| Cuadros | Qué pasa |
|---|---|
| 0–4 | Negro |
| 5–10 | Una **línea vertical** de luz crece desde el centro hacia arriba y abajo |
| 12 | Línea completa, con borde irregular; atrás empieza a aparecer un personaje en penumbra |
| 15–18 | La línea **se abre como una lente** blanca (3 a 4 cuadros) |
| 21–24 | Nacen rayitos finos del borde; el primer botón se dibuja: primero el relleno pegado a la lente, después el contorno |
| 27 | Segundo botón |
| 30 | Tercer botón; aparece el texto START en gris muy oscuro |
| 33 | Cuarto botón; START se aclara, CUSTOMIZE empieza |
| 36 | START blanco; ARENA empieza |
| 39–42 | ARENA blanco; SETTINGS empieza |
| 45 | Todo listo |
| 60–63 | El cursor pasa por START: una **flecha** entra por la izquierda, el botón se llena de blanco y se corre unos píxeles a la derecha |
| 105–110 y 125–130 | Sale el cursor (vuelve a contorno) y vuelve a entrar |

## Qué enseña

1. **Un botón cada 3 cuadros** (125 ms) y **su texto 6 a 8 cuadros después** que su forma. La cascada se lee como una sola ola.
2. **Todo nace del mismo lugar.** La lente es el origen: los botones salen de ella, no aparecen flotando.
3. **Primero la forma, después el texto.** El texto entra subiendo de gris a blanco en 6 cuadros, sin moverse.
4. **Los botones están inclinados** en abanico: parecen parte de la lente y rompen la grilla.
5. **El estado activo cambia tres cosas a la vez**: relleno, posición y una flecha. Con una sola se duda.
6. **El personaje del fondo está casi apagado**: acompaña y no compite.
7. **Quieto no está quieto**: el borde de la lente ondula todo el tiempo.

## Paso a paso en Roblox Studio

1. `ScreenGui` → `Frame` para cada botón, con `Rotation` propia (de −8 a +8).
2. Guardá la posición final y arrancá con `Size` X en 0 y el ancla del lado de la lente.
3. Animá con `TweenService`: `TweenInfo.new(.18, Enum.EasingStyle.Quint, Enum.EasingDirection.Out)`.
4. Entre botón y botón, `task.wait(.125)`; el texto (`TextTransparency` de 1 a 0) arranca 0,3 s después que su botón.
5. Al entrar el cursor: relleno en .12 s, posición +10 px, flecha desde −12 px con transparencia. Al salir, lo mismo al revés y más rápido (.08 s).
6. El borde vivo: una imagen con dos o tres versiones que se alternan, o un `UIGradient` cuyo `Offset` se mueve.

(Los pasos de Studio son conocimiento general de Roblox: acá se estudió el video, no se construyó el menú. Más en `lecciones/16-interfaz.md`.)
