# 17 · Estudiar un video sin copiarlo

1. Una pregunta por video: ¿cómo frena?, ¿qué pasa el cuadro anterior al golpe?, ¿cuánto dura la mancha?
2. Miralo entero a velocidad normal, después al 50 % y después **cuadro por cuadro** en los golpes: `ffmpeg -i v.mp4 -vf "select=between(n\,120\,150),tile=6x5" -vsync 0 hoja.jpg`.
3. Ojo con el reloj: muchos videos son de 60 pero dibujan a 24 o 30. Contá los cuadros que **cambian**.
4. Anotá por separado: cuerpo, cámara, efecto, luz y sonido. Por cada uno: cuándo nace, cuándo es máximo y cuándo muere.
5. Separá lo que ves de lo que suponés.
6. Rehacelo con otro personaje, otra dirección y otra cámara. Si funciona, aprendiste la regla; si no, copiaste el dibujo.
7. Guardá la medida, no la imagen: «carga 14 cuadros, golpe 2, se pasa 30°, mancha 6 cuadros».

Lo que se puede tomar: tiempos, ritmo, orden de capas, tipos de lente, principios. Lo que no: personajes, trajes, voces, música, logos y coreografías enteras de otros. Con tiempos medidos y diseño propio el resultado además se distingue.

Más: [estudiar un video](../lecciones/18-estudiar-un-video.md) · [una decisión por referencia](../lecciones/60-una-decision-por-referencia.md)
