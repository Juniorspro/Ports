# Plantilla para tu juego

Reemplazar lo que está entre corchetes. No borrar el orden ni la frase del cuerpo de Roblox. Máximo 2.000 caracteres.

```text
Scene:
[LUGAR DEL JUEGO, hora, cielo]. [Objeto que enmarca adelante, desenfocado].

Subject:
[QUÉ PASA, en pocas palabras]. Every character is a Roblox R6 avatar: boxy rectangular torso, rectangular block arms and legs with softly rounded edges, square block hands without fingers, short cylindrical head.
[HÉROE], [left/right] foreground, filling more than half of the frame and cropped by the [left/right] and bottom edges: [ACCIÓN], one enormous square fist at the lens, bigger than the head. [PELO], [ROPA Y COLORES], [CARA: cejas, ojos, boca].
[RIVAL O PREMIO], [upper right / centre background], [one quarter] of the hero's height: [QUÉ HACE], [PELO, ROPA], [CARA].

Important details:
[TÉCNICA: "Roblox GFX: Blender Cycles 3D render with Photoshop retouching" O "Hand-drawn digital illustration, not a 3D render, ink line art with variable thickness"]. 18 mm wide-angle lens, camera [low/high], horizon tilted fifteen degrees. [PELO Y TELA]. [LUZ 1 con color y lado], [LUZ 2 con color y lado]. [COLOR QUE MANDA] against [COLOR OPUESTO], [ACENTO] only on [OBJETO].

Use case:
Thumbnail of a Roblox [GÉNERO] game, it must read at 168 pixels wide.

Constraints:
No text, no letters, no logos, no watermark, no signature, no interface. All characters are original designs. Hands are single solid square blocks without fingers. Exactly the characters described, no extra people.
```

El mismo pedido, listo para `scripts/rezona.mjs`:

```json
[{"salida": "assets/mi-juego.png", "model": "gpt-image-2", "size": "1536x864", "prompt": "Scene:\n…"}]
```
