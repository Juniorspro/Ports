# 1 · Anatomía de un prompt de thumbnail

Un prompt no es una lista de palabras lindas. Es el **encargo a un ilustrador que no puede preguntarte nada**. Lo que no
decís lo decide el modelo, y decide lo más común: personaje parado, en el centro, de cuerpo entero, luz pareja.

## Las cinco secciones
En inglés, con el título de cada sección y un renglón en blanco entre una y otra:

```
Scene:
[lugar, hora, cielo, qué enmarca adelante, qué hay al fondo]

Subject:
[cuántos personajes; cuerpo de Roblox; y por cada uno: DÓNDE está en el cuadro, QUÉ TAMAÑO tiene, QUÉ hace, cara, pelo, ropa]

Important details:
[técnica, lente y cámara, de dónde viene cada luz, colores que mandan, qué línea lleva, qué queda desenfocado]

Use case:
[para qué es y a qué tamaño se tiene que entender]

Constraints:
[lo que no va: texto, logos, marcas de agua, dedos, gente de más]
```

## Los ocho datos que nunca faltan
1. **Tamaño en el cuadro**, con número: `filling more than half of the frame`, `one fifth of the hero's height`.
2. **Borde que lo corta**: `cropped by the left and bottom edges`. Sin esto sale entero y lejos.
3. **Lo que se viene encima**: `one enormous square fist at the lens, bigger than his head`.
4. **Cámara**: altura, lente y torcedura. `18 mm wide-angle lens at chest height, floor line tilted fifteen degrees`.
5. **Emoción de cada cara**, por separado y con la mueca descrita.
6. **Una luz por lado**, con color: `cyan rim light on the hero, orange rim light on the rival`.
7. **Colores que mandan**: uno o dos, y un acento con su lugar.
8. **Técnica**: `hand-drawn digital illustration, not a 3D render` o `Blender Cycles 3D render with Photoshop retouching`. Si no se
   elige una, sale una mezcla tibia.

## Hechos en lugar de elogios
| No dice nada | Dice algo |
|---|---|
| epic, amazing, masterpiece, 8K | `eighteen millimetre lens, the knee almost touches the camera` |
| beautiful lighting | `white-pink rim light along the right edge of the hair` |
| detailed hair | `hundreds of fine glossy strands with white highlights` |
| dynamic pose | `torso twisted, back leg stretched, front fist forward` |
| cool background | `burning palace under a pale moon, half dissolved in violet mist` |

## El cuerpo de Roblox
Los modelos tienden a dibujar gente común. Hay que describir el avatar **antes** que la ropa y decir las manos dos veces, en
`Subject` y en `Constraints`:

`Every character is a Roblox R6 avatar: boxy rectangular torso, rectangular block arms and legs with softly rounded edges,
square block hands without fingers, short cylindrical head.`

## Largo
Rezona acepta hasta 2.000 caracteres. Un prompt bueno de escena usa entre 1.300 y 1.950; un ícono, entre 800 y 1.100. Si no
entra, se saca primero el fondo, después los adornos y nunca la posición ni el tamaño de los personajes.

Fuentes de la estructura: la guía de prompts de GPT Image de OpenAI y la de fal para `gpt-image-2` (links en el `SKILL.md`).
