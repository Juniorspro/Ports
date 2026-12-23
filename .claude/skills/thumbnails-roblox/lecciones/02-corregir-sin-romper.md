# 2 · Corregir sin romper lo que ya está bien

La primera imagen casi nunca es la final. Lo que separa una buena thumbnail de una del montón es **cómo se corrige**.

## Primero mirar, después pedir
Con la imagen al lado de la referencia, contestar en este orden:
1. ¿Se entiende la historia en medio segundo, con la imagen a 168 píxeles de ancho?
2. ¿El protagonista ocupa lo que pedí? ¿Lo corta el borde?
3. ¿Cuerpo de bloques y manos sin dedos?
4. ¿La cara tiene la emoción pedida, y los ojos están derechos?
5. ¿Pelo por mechones, ropa con pliegues, fondo con detalle?
6. ¿Manda un color? ¿Las luces vienen de donde dije?
7. ¿Hay algo que sobra: letras, dedos, un brazo de más, un logo?

Si falla 1 o 2, **se genera de nuevo** cambiando el prompt: el encuadre no se arregla retocando. Si falla de la 3 en adelante, se
**edita** la imagen que ya salió.

## Editar: una cosa por vez
Se manda la imagen como referencia y un prompt de tres partes:

```
Change:
[una sola cosa, con el lugar exacto]

Preserve:
Same composition, camera angle, characters, poses, faces, colours, lighting and background. Do not redesign anything else.

Constraints:
No text, no logos, no watermark. Do not change the aspect ratio.
```

La lista de `Preserve` se repite **entera en cada vuelta**. «Igual que antes» no alcanza: la imagen se va corriendo de a poco.
A la tercera o cuarta edición conviene volver a generar con todo lo aprendido en el prompt, porque cada pasada pierde nitidez.

## Varias imágenes de referencia
Se numeran y se dice para qué sirve cada una:

`Image 1: the composition to keep. Image 2: the character's outfit. Draw the scene of Image 1 with the outfit of Image 2.`

Sirve para tres cosas: mantener **el mismo personaje** en varias piezas, partir de **un boceto propio** o de una captura de Studio, y
usar **el avatar de alguien** con su permiso. No se suben cuadros de otros artistas para que la IA los copie.

## Variantes
Pedir dos versiones del mismo prompt antes de cambiarlo. Si las dos fallan en lo mismo, el problema es el prompt; si falla una sola,
fue suerte. Cambiar **una** idea por vez y anotar qué cambió.
