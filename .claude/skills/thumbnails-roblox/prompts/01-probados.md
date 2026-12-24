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

## D · Espadachina repintada, un solo color (ficha 1)
**Resultado:** muy bueno, dos de dos. Puño, filo y mirada mandan; el violeta se sostiene en toda la imagen.
**Cuidado:** la piel también se tiñe de magenta. Si se la quiere natural: `warm natural skin, only the light is magenta`.

```text
Scene:
Night. A palace with curved roofs burns under a gigantic pale moon, half dissolved in violet mist. Embers, black feathers and thin branching lightning fly across the frame.

Subject:
One swordswoman. Every character is a Roblox R6 avatar: boxy rectangular torso, rectangular block arms and legs with softly rounded edges, square block hands without fingers, short cylindrical head.
She lunges at the camera from the right side, torso twisted, filling two thirds of the frame. One huge square fist, larger than her head, grips a long katana whose blade sweeps toward the lens at the bottom left. Narrowed glowing magenta eyes leave two streaks of light, bold hair shadow over the forehead, small nose, clenched mouth. Very long black hair flies to the left in hundreds of fine glossy strands with white highlights. Torn dark kimono with angular folds, gold belt and gold sword guard.

Important details:
A 3D Roblox render fully repainted by hand with a digital brush, anime key visual finish. One colour family only: violet and magenta, from near-black purple shadows to blown-out pink-white highlights, with small gold accents. Strong white-pink rim light along the right edges of the hair, fist and blade. Black ink accents in the deepest folds, visible brush texture on the cloth, foreground debris out of focus. 20 mm lens, low camera, tilted frame.

Use case:
Premium character artwork for a Roblox sword game, 16:9.

Constraints:
No text, no letters, no logos, no watermark, no signature, no interface. All characters are original designs. Hands are single solid square blocks without fingers. Exactly the characters described, no extra people.
```

## E · Silueta contra la luna, con lugar para el título (ficha 2)
**Resultado:** muy bueno, dos de dos. El tercio izquierdo queda libre como se pidió.
**Cuidado:** es sobria: para YouTube conviene sumarle un acento cálido.

```text
Scene:
Night sky above a sea of soft layered clouds lit cyan from below. A gigantic full moon, almost pure white, sits right of centre and takes up most of the height of the frame.

Subject:
A small flat dark-navy silhouette of a Roblox R6 avatar (boxy torso, block arms and legs, short cylindrical head) floating in front of the moon, seen from the front, arms slightly open, one knee bent, scarf trailing. Large luminous feathered wings open behind the back. Only a thin rim of light describes the body.

Important details:
Digital airbrush illustration with precise thin line work. Around the moon turns a huge translucent clock ring with long thin spikes and small notches, crossed by sweeping arcs of light like planetary orbits. Colours limited to deep navy, periwinkle, cyan and white, with violet only in the shadows. Fine stars, three shooting stars with long tails, light glow around the silhouette. The left third of the frame is a smooth dark gradient with almost no stars, reserved for a title. The strongest contrast in the image is between the silhouette and the moon.

Use case:
Key art of a Roblox adventure game, 16:9.

Constraints:
No text, no letters, no logos, no watermark, no signature, no interface. All characters are original designs. Hands are single solid square blocks without fingers. Exactly the characters described, no extra people.
```

## F · Auto y explosión, dibujo a mano (ficha 4)
**Resultado:** muy bueno, dos de dos. Las caras graciosas se leen chicas.
**Cuidado:** la línea es gruesa, más de caricatura que de la referencia. Para acercarse: `thin varied line art, painterly shading`.

```text
Scene:
Rocky desert ridge at sunset. Pale lilac sky with torn clouds on the left. An enormous explosion fills the upper right, painted in layers: dark maroon smoke, then red, orange, yellow and white-hot cores, throwing jagged shards and burning debris outward.

Subject:
A battered dark red off-road car with a chrome grille like bared teeth and glowing yellow headlights leaps over the ridge toward the lower left, all four wheels off the ground, body tilted, dust trail behind, three-quarter perspective, front bumper close to the lens.
Two passengers. Every character is a Roblox R6 avatar: boxy rectangular torso, rectangular block arms and legs with softly rounded edges, square block hands without fingers, short cylindrical head.
DRIVER leaning out of the window: purple jacket, brown hair blown backwards, gritted teeth, one square fist on the door.
FRIEND standing through the sunroof looking back at the blast: spiky white hair, green goggles, comically huge eyes, mouth wide open.

Important details:
Hand-drawn digital illustration: confident ink line art, thick outer contours, thin inner lines, flat colour areas with hard-edged shadows, visible brush marks. Orange light from the blast rims the car and the characters, their front sides fall into cool violet shadow, red light bounces on the rocks. Blurred palm leaves in the near left corner. Smoke trails, sparks and speed lines all point toward the car. Both faces large and clear.

Use case:
YouTube thumbnail for a Roblox escape video, it must read at 168 pixels wide.

Constraints:
No text, no letters, no logos, no watermark, no signature, no interface. All characters are original designs. Hands are single solid square blocks without fingers. Exactly the characters described, no extra people.
```

## G · Escape en la azotea, escena propia (ficha 3)
**Resultado:** muy bueno a la primera. Es la prueba de que la técnica de la ficha 3 anda con otra historia.
**Cuidado:** el guardia quedó oscuro; si importa, pedirle más luz de borde.

```text
Scene:
Rooftop of a neon night market in the rain. Wet concrete reflects pink and teal light, paper lanterns and tangled cables hang above, tall dark buildings with blurred glowing windows fill the background.

Subject:
A rooftop escape. Every character is a Roblox R6 avatar: boxy rectangular torso, rectangular block arms and legs with softly rounded edges, square block hands without fingers, short cylindrical head.
COURIER, right foreground, filling more than half of the frame and cropped by the right and bottom edges: she leaps toward the camera over a gap, one enormous square hand reaching at the lens, bigger than her head. Teal bob hair in fine wet strands, orange rain jacket with visible seams, yellow goggles on the forehead, messenger bag flying behind, eyes wide, excited open smile.
GUARD, left background, one quarter of her height: huge broad robot-like avatar in black armour with one red eye, crashing through a sign, sparks around him, reaching after her.

Important details:
Roblox GFX: Blender Cycles 3D render with Photoshop retouching. 16 mm wide-angle lens below her, looking up, horizon tilted eighteen degrees. Visible wet cloth, stitching, soft wrinkles, water beads on the jacket. Pink rim light on the left side, teal rim light on the right side, warm lantern light on her face. Orange jacket against dark blue night so the silhouette is clear. Rain streaks, large blurred light dots near the lens, background out of focus.

Use case:
YouTube thumbnail for a Roblox parkour video, it must read at 168 pixels wide.

Constraints:
No text, no letters, no logos, no watermark, no signature, no interface. All characters are original designs. Hands are single solid square blocks without fingers. Exactly the characters described, no extra people.
```

## H · Ícono: cara y puño con rayos
**Resultado:** muy bueno, dos de dos.
**Cuidado:** pelo dorado, en punta y con aura recuerda a un personaje de anime muy conocido. Para un juego propio, cambiar color o peinado.

```text
Scene:
Plain deep violet background with a radial burst of light behind the head and a few sparks.

Subject:
Close-up of one Roblox avatar: short cylindrical head tilted ten degrees and one raised square block fist without fingers next to the cheek. The head and hair fill eighty percent of the square. Fluffy spiky golden hair in fine strands, red headband, large anime eyes with sharp brows, wide open battle cry showing teeth and tongue.

Important details:
Roblox GFX: glossy 3D render with painted finishing. Cyan lightning wraps the fist and lights the left side of the face, warm orange light on the right side, thin white rim light around the hair. Dark navy outline separating the hair from the background. Few shapes, big contrast.

Use case:
Square Roblox game icon, it must be recognisable at 50 pixels.

Constraints:
No text, no letters, no logos, no watermark, no signature, no interface. All characters are original designs. Hands are single solid square blocks without fingers. Exactly the characters described, no extra people.
```

## I · Ícono: mascota con huevo
**Resultado:** muy bueno a la primera.
**Cuidado:** volvió con las esquinas transparentes; `revisa.py exporta` las rellena. Mejor pedir `opaque background to every corner`.

```text
Scene:
Plain sunny background, yellow at the centre to orange at the edges, with soft rays and five small gold sparkles.

Subject:
One chubby baby dragon made of soft rounded shapes hugs a cracked golden egg that glows from inside. Teal body, cream belly, tiny golden horns, very large shiny eyes, happy open mouth with one small tooth. It fills eighty percent of the square, centred, seen slightly from above.

Important details:
Glossy 3D cartoon render, smooth vinyl material, soft studio light from the top left, white rim light, warm light from the egg on the belly and chin, soft contact shadow under the feet. Teal against orange for maximum separation. Few shapes.

Use case:
Square icon of a Roblox pet game, it must be recognisable at 50 pixels.

Constraints:
No text, no letters, no logos, no watermark, no border. One creature only. Original design.
```

## J · Primerísimo plano repintado, neón (ficha 1, la versión que más se acerca)
**Resultado:** es la pieza con más parecido a la referencia. Un solo personaje, un puño, sin lugar de fondo.
**Falló antes:** el puño pedido casi blanco parecía un cubo de hielo, y agregó sangre sola. Las dos cosas ya están corregidas abajo.
**Cambiar:** la descripción entre corchetes y los colores que se nombran.

```text
Scene:
No real scenery: swirling painted energy in electric cyan, blue and violet fills the background, with loose brush hints of city towers.

Subject:
Extreme close-up of one character. Roblox avatar: short cylindrical head, rectangular block arms, hand is one flat square block without fingers.
[YOUR HERO: hair, eyes, one odd detail on the face, clothes, what is on the fists]. His head fills the right half of the frame, cropped at the top. One gigantic square fist pushes into the lens on the left, as big as the head, its flat front face is warm peach skin in creamy brush strokes, bandage strips crossing its lower half, pure white only along the top edge. Chin down, one eye hidden in shadow, the other eye a white-hot cyan flare that leaves a streak, clenched teeth.

Important details:
Extreme hand-made overpaint of a Roblox render. Thick visible airbrush and smudge strokes on skin, hair, cloth and background. Colours pushed to maximum neon saturation. Highlights burn out to pure white and bleed over the neighbouring shapes. Shadows are saturated deep colour, never grey, never plain black. Coloured uneven contour lines, some edges melt into the light. Heavy bloom, slight red and cyan fringing on edges, white scratch strokes and small sparks flying across. Mature manga face painted over the blocky head: sculpted nose, cheekbones, lips, strong half-shadow. The black hair is painted in deep blue and violet strands with a blown-out white glow on top. Dominant colour electric cyan and blue, violet in the shadows, small yellow-orange accents only on the skin and the jacket buttons.

Use case:
16:9 Roblox fighting game thumbnail, readable at 168 pixels wide.

Constraints:
No text, no letters, no logos, no watermark, no signature. Bare-handed, no weapons, no blood, no wounds. Fingerless square block hand. Original character designs.
```

## K · Roblox de verdad, captura del juego (ficha 6)
**Resultado:** el que menos parece hecho por IA. Los muñecos salen rígidos y con cara plana en casi todas.
**Falló antes:** con una ciudad genérica parecía un juego de juguete; con el mapa descrito pieza por pieza quedó como el juego.
**El aura:** `flat jagged sprites` la deja como cartón recortado; `layered see-through flame sprites` con `white-hot core and soft fading edges` la arregló.

```text
Scene:
[THE MAP OF THE GAME, ten concrete things: wall material, windows, shopfronts, towers, road, cars, trees, sky, weather]. In the middle [WHAT IS BROKEN AND HOW IT LOOKS IN THE GAME].

Subject:
Characters are Roblox R6 avatars: box torso, cylinder head, each arm and leg ONE straight rigid block with a flat square end, never bent. Flat sticker face: simple black cartoon eyes, brows, thin mouth, no nose. One-piece chunky mesh hair. Clothes are flat printed textures.
HERO: [skin, hair, printed clothes]. Centre, two thirds of the frame height, low tilted camera, legs wide, straight arms down and outward, angry face.

Important details:
Raw unedited screenshot of a real Roblox game, real-time engine: hard-edged meshes, tiled brick and concrete textures, matte plastic, jagged edges, everything in focus. [AURA COLOUR] aura of layered see-through flame sprites up to the top edge, long streaks toward the camera, floating debris, grey smoke puffs.

Use case:
16:9 thumbnail of a real Roblox fighting game.

Constraints:
No text, no logos, no watermark, no weapons, no blood. No bent limbs, no realistic skin, no painting, no cinematic lighting, no blurred background.
```

## L · Pintado nocturno con manos de cubo (ficha 7)
**Resultado:** tela con trama e hilos, borde azul y rojo, energía con tinta negra y puños sin dedos en las tres primeras pruebas.
**Falló:** pedir la espada «barriendo el primer plano» la dobló en V. Se pide `one single straight line from guard to tip`.

```text
Scene:
[NIGHT PLACE FROM THE GAME'S MAP], [WEATHER], a thin orange band at the horizon, [WARM LIGHTS BELOW].

Subject:
[NAME], [skin, hair, eyes], [ONE UNIQUE OBJECT ON THE HEAD], [torn clothes with one pattern], [one armour piece]. [ACTION CAUGHT HALFWAY], body twisted. [ONE WEAPON] is one single straight line from guard to tip, crossing the frame from lower left to upper right, tip close to the lens. [COLOUR] lightning with white core and ink-black tendrils crawls along it.

Finish:
Hand-painted anime key art over real Roblox R6 block anatomy. Head is a rounded box with small nose, thin tense mouth, narrow glowing irises. Each arm and leg is one thick block. Hands are solid bevelled cubes with rounded edges: no fingers, no thumbs, no knuckles. Thin dark ink outline of varying weight. Hair in dozens of sharp clumps with painted strands, lighter at the tips. Heavy cloth with visible weave, deep folds, frayed hems with loose threads. Scuffed metal, dusty wraps. Cool blue rim light on the left edges, hot red rim light on the right edges, dark core shadows. Background softer, muted and less contrasted. Tiny orange embers, floating stone chips.

Title:
EXACT TEXT "[TITLE]", rendered once, lower right corner, a quarter of the frame wide: bladed serif letters, chrome upper half, crimson lower half, dark bevel, thin electric arcs.

16:9 game thumbnail, face readable at 168 pixels wide. No other text, no watermark, no blood. Two arms, two legs, one weapon. Original character, not from any existing series.
```
