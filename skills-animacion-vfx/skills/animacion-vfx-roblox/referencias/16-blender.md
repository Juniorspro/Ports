# 16 · De un guion de texto a Blender (y a Roblox)

[`scripts/blender/`](../scripts/blender/) convierte un `.txt` en una escena de Blender con cuerpos R6, cámara y efectos. Sirve para cinemáticas, videos y estudio. Para combos de juego es más directo [`horno.py`](../scripts/actuacion/horno.py), que no usa Blender.

```bash
pip install bpy opencv-python numpy        # Blender como módulo de Python
python3 scripts/blender/escena.py ejemplos/blender/05-caminata.txt caminata.blend
python3 scripts/blender/a_roblox.py ejemplos/blender/05-caminata.txt A caminata.rbxmx --loop
```

## El guion
```
@ fin 84                         último cuadro (30 por segundo)
@ tamano 960 540
0 C l | p 6.5 -10.5 2.4 | q -.6 0 2.5 | f 36      cámara: posición, a dónde mira, lente
0 A l | t 0 0 2.72 98 6 3 | h -8 -4 0 | d -34 8 0 | i 38 8 0 | D .45 1.2 0 | I .45 -1.2 0
```
`A` y `R` son los dos personajes. `t` es el torso (x y z, rumbo, inclinación, lado), `h` la cabeza, `d`/`i` los brazos y `D`/`I` los pies. La letra después del nombre es la curva: `l` lineal, `b` suave, `o` frena, `i` acelera, `k` corta. El formato completo está en la cabecera de `escena.py`.

## Para que quede bien
- Lineal o constante mientras probás el tiempo; curvas al final.
- Rotaciones continuas: 170 → 190, no 170 → −170.
- Mirá una hoja de cuadros seguidos, no un cuadro lindo.
- El eje cambia: en Blender el frente es +Y y arriba es +Z; en Roblox el frente es −Z y arriba +Y. `a_roblox.py` lo resuelve.
- Render en PNG sueltos y después video: si se corta, sigue donde quedó.

Más: [motor de poses](../lecciones/20-motor-de-poses.md) · [render y entrega](../lecciones/22-render-y-entrega.md) · [pasarlo a Roblox](../lecciones/24-pasarlo-a-roblox.md)
