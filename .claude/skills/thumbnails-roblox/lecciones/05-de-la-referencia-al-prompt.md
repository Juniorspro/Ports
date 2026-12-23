# 5 · De la referencia al prompt

Cuando dicen «quiero algo así», no alcanza con mirar la imagen y sacar una idea general. Se la **desarma por escrito**.

## Si es un video
Sacar cuadros y mirarlos en hojas, nunca el video entero de corrido:

```
ffmpeg -i ref.mp4 -vf "fps=1,scale=360:-1,tile=6x5" hoja_%02d.jpg     # uno por segundo
ffmpeg -ss 46 -i ref.mp4 -frames:v 1 final.png                        # la pieza terminada, en grande
```

Anotar qué aparece en cada segundo. El orden en que trabaja el artista dice qué le importa: si a los 28 segundos pasa todo a grises,
los claros y oscuros son parte del estilo.

## Las diez preguntas
Contestar cada una con una frase que se pueda pegar en el prompt:
1. ¿Es 3D, 3D repintado, dibujo a mano o gráfico plano?
2. ¿Qué parte del cuadro ocupa el protagonista? ¿Qué borde lo corta?
3. ¿Qué está más cerca de la cámara? ¿Cuánto más grande que la cabeza?
4. ¿Dónde está la cámara, cuánto se tuerce el horizonte?
5. ¿De qué tamaño es el segundo personaje, comparado con el primero?
6. ¿Qué hace cada cara? Boca, cejas, ojos, por separado.
7. ¿Cómo es el pelo: mechones finos, puntas grandes, brillos dónde?
8. ¿Cómo es la tela: textura real, pliegues pintados, lisa?
9. ¿Qué color manda, cuál es el acento y en qué objeto está?
10. ¿De dónde viene cada luz y de qué color? ¿Qué parte está casi negra y cuál casi blanca?

Con esas diez respuestas el prompt está casi escrito: 1 y 7–10 van en `Important details`; 2–6, en `Subject`.

## Qué se cambia siempre
Los personajes, la ropa y la escena son **propios**. Se toma el encuadre, la luz y la técnica. Si el resultado se confunde con la obra
del artista, está mal aunque sea lindo.

## La comparación
Poner las dos al lado, del mismo tamaño, y escribir una tabla corta: pelo, tela, caras, línea, cuerpo, encuadre, fondo. En cada fila,
quién gana y por qué. Lo que pierde es la lista de correcciones. Es lo que hay que hacer **antes** de mandarla.
