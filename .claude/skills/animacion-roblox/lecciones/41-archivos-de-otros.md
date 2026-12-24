# 41 · Archivos de otros: estudiar sin copiar y sin contagiarse

## Modelos gratis con sorpresa
Pasó: un auto de ejemplo traía, adentro de `VideoService`, un script escondido con un nombre al azar y 15 KB de código ofuscado. Es el truco clásico de los modelos gratis: abre puertas traseras, vende cosas o mete anuncios en **tu** juego.

Antes de abrir un archivo en Studio:

    python -I scripts/revisa_rbx.py archivo.rbxl

Lista cada script con su lugar y tamaño y marca lo raro: `getfenv`, `loadstring`, `require(` con un número, nombres al azar, scripts en servicios donde no va nada, líneas larguísimas, mucho `string.char`. **No ejecuta nada**, sólo lee.

Si aparece algo así: no insertarlo, no publicarlo y avisar. Sirve igual para mirar cómo están armados los efectos.

## Aprender de un efecto
Anotar cada capa: textura (qué dibujo es), vida, cantidad, tamaño en el tiempo, transparencia, color, brillo, orden. Buscar **la idea** (copia negra atrás, dos hojas alternadas) y rehacerla con dibujos propios. No se copian texturas, mallas ni scripts.

## Aprender de un video
Se estudia con hojas (lección 18), se nombra al autor y se copia el **tiempo**, no la coreografía. Una recreación sirve para aprender y no se publica como propia. Los clips no se suben a ningún lado.

## Personajes y marcas
«Estilo película de araña» es color, trama y cuadros por segundo. No es el traje, el logo ni el nombre. Todo lo que se ve en el juego es propio.
