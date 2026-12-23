# Prompts probados

Cada uno se pidió con `gpt-image-2` y se miró el resultado. Cambiar personajes, lugar y colores por los del juego; dejar el orden.

## A · Pelea anime, agua contra fuego (ficha 5)
**Resultado:** muy bueno. 1672×941, 9 créditos. Escorzo fuerte, pelo por mechones, tela pintada, se entiende a 120 píxeles.
**Lo que cambió solo:** el rival salió con pelo rojo oscuro; no se había dicho otro color. La mano que tira el agua quedó abierta en dos bloques en vez de uno.

```text
Hand-painted digital illustration for a Roblox game thumbnail, 16:9, drawn by a professional Roblox GFX artist in ibisPaint, anime key visual quality. Two stylized Roblox avatars fighting: block-shaped limbs with squared fists and no fingers, but drawn with muscle, weight and flowing cloth, not a plain 3D render. FOREGROUND LEFT, huge, cropped by the frame, filling more than half the image: a young fighter seen from behind his shoulder in extreme foreshortening, giant bent knee and boot almost touching the lens at the bottom left, messy black layered hair with fine strands and white highlights, smirking face in three-quarter view with sharp anime eyes, dark navy coat with dozens of deep painted folds. His open palm throws a spiral of bright cyan water. BACKGROUND RIGHT, much smaller, diving toward him from the sky: a spiky-haired rival in torn crimson robes inside a circular vortex of red, orange and yellow fire. Water ribbons and fire ribbons swirl through the whole frame and collide in the middle with white spray, sparks and a violet glow. Tilted camera, strong diagonal composition, leaning broken pillars and dark leaves framing the top left corner, blue sky with painted clouds. Lighting: cyan rim light on the hero, orange rim light on the rival, white hot core where the powers meet. Line art with variable thickness, thin inside and thick outside, textured brush shading, rich saturated blue versus red-orange, strong value separation, crisp details on both faces. Original characters. No text, no logo, no watermark, no signature.
```

## B · GFX 3D para YouTube, persecución (ficha 3)
**Resultado:** muy bueno. 1672×941, cerca de 4 créditos. Tela con trama y costuras, puño a cámara, tres caras distintas.
**Cuidado:** la escena está muy cerca de la referencia de @anahalter. Sirve para aprender; para publicar, cambiar lugar, personajes y objetos.

```text
Scene:
Inside a bright white arena. Walls, blocks and floor are made of large square white tiles with a small dark plus sign at every corner. Deep blue sky with thin clouds in the upper right.

Subject:
A chase. Every character is a Roblox R6 avatar: boxy rectangular torso, rectangular block arms and legs with softly rounded edges, square block hands without fingers, short cylindrical head.
RUNNER, left foreground, filling almost half of the frame and cropped by the left and bottom edges: he runs at the camera in panic and thrusts one enormous square fist at the lens, the fist is bigger than his head. Black hoodie with a small grey pattern, black cap, fluffy black hair in fine strands falling over one eye, mouth wide open, red tongue visible.
CHASER ONE, centre, half his size: spiky red hair, grey tracksuit with red lines, big closed-teeth grin, holding a red and yellow toy blaster.
CHASER TWO, right, half his size: black beanie, purple mirrored sunglasses, dark t-shirt, mischievous smile, reaching forward with one arm.

Important details:
Roblox GFX: Blender Cycles 3D render with Photoshop retouching. 18 mm wide-angle lens at chest height, floor line tilted fifteen degrees. Visible cloth weave, stitching and soft wrinkles. Warm skin, thin white rim light around each character, contact shadows on the floor, ambient occlusion in the folds. Background slightly out of focus. Large blurred cyan light dots and small cyan shards near the lens. Dark clothes against white walls so each silhouette is clear.

Use case:
YouTube thumbnail for a Roblox video, it must read at 168 pixels wide.

Constraints:
No text, no letters, no logos, no watermark, no signature, no interface. All characters are original designs. Hands are single solid square blocks without fingers. Exactly the characters described, no extra people.
```

## C · La misma pelea, por secciones
**Resultado:** el dibujo está bien, pero salió casi cuadrada (1323×1189) porque se pidió la forma con `aspect_ratio` y sin `size`. Con `size: "1536x864"` se evita. Pierde contra la A en escorzo: la rodilla ya no se viene encima.

```text
Scene:
Sky battlefield in daylight. Pale blue sky with painted clouds, leaning broken stone pillars and dark leaves framing the top left corner as black foreground shapes.

Subject:
Two fighters. Every character is a Roblox R6 avatar: boxy rectangular torso, rectangular block arms and legs with softly rounded edges, square block hands without fingers, short cylindrical head.
HERO, foreground left, huge, cropped by the left and bottom edges, filling more than half of the frame: camera is behind his shoulder looking up past his bent knee, the knee and boot almost touching the lens at the bottom left. Messy layered black hair, face turned back in three-quarter view with sharp anime eyes and a confident smirk. Dark navy long coat with dozens of angular folds blowing in the wind. His open square palm releases a spiral of cyan water.
RIVAL, upper right, one fifth of the hero's height, diving head first toward him: spiky white hair, torn crimson robes, shouting, inside a circular vortex of red, orange and yellow fire.

Important details:
Hand-drawn digital illustration, not a 3D render: ink line art with variable thickness, thick outer contours and thin inner lines, textured brush shading, cel shadows with soft secondary gradients. The limbs stay blocky but have muscle, weight and heavy cloth. Water ribbons and fire ribbons swirl through the whole frame and collide in the centre in white spray with a violet glow. The swirls pass behind both heads, faces stay clean. Horizon tilted twenty degrees. Cyan rim light on the hero, orange rim light on the rival. Dark foreground, mid-tone hero, light sky. Blue against red-orange, saturated.

Use case:
Cover thumbnail of a Roblox fighting game, it must read at 168 pixels wide.

Constraints:
No text, no letters, no logos, no watermark, no signature, no interface. All characters are original designs. Hands are single solid square blocks without fingers. Exactly the characters described, no extra people.
```
