---
name: animacion-roblox
description: Animación de personajes R6 de Roblox estilo anime, de principio a fin. Peleas, combos, golpes con impacto, lanzamientos, armas pesadas, idles, giros, caminatas, cámara, efectos (VFX), cuadros de impacto, smears, sonido e interfaz animada. Trae 31 lecciones paso a paso, 15 fichas de videos estudiados cuadro por cuadro, siete ejercicios hechos y scripts que convierten un guion de texto en escena de Blender, video y KeyframeSequence para Studio. Usar siempre que se pida animar, corregir o estudiar algo de Roblox, R6, Moon Animator o Blender con muñecos de bloques; cuando digan que una animación se siente robótica, dura, armada, lenta o sin impacto; o cuando pasen un video de una pelea para aprender o recrear, aunque no nombren esta skill.
---

# Animación de Roblox (R6, estilo anime)

## Lo primero: seis reglas que mandan

Salen de las correcciones del dueño y de medir 15 videos cuadro por cuadro. Si hay que elegir, van en este orden.

1. **Suelto antes que correcto.** Nada llega junto: torso, 1–2 cuadros después el antebrazo derecho, 2–3 el izquierdo, y la cabeza al final. Cada parte se pasa y vuelve.
2. **El brazo de R6 es un antebrazo**, de codo a mano. Se despega del hombro, gira sobre su eje y atraviesa el cuerpo.
3. **FK y torso primero.** Si la escena no se entiende sólo con los torsos, los brazos no la salvan. IK sólo para pies apoyados.
4. **Contraste de tiempo.** Hasta 37 cuadros de espera, 1 a 5 de golpe, 4 o 5 congelados, 20 de aguante (a 30 por segundo).
5. **Exagerar dos veces**, y después mirarlo en movimiento.
6. **Los efectos explican el golpe, no lo reemplazan.** Se agregan al final.

## Qué leer según lo que pidan

No leas todo: abrí la lección que corresponde.

| Pedido | Leer |
|---|---|
| Animar una pelea o un combo desde cero | `lecciones/23` (paso a paso), después `09` y `08` |
| «Se siente robótico / duro / armado» | `lecciones/04` y `05` |
| «El golpe no pega» | `lecciones/08` (tabla de diagnóstico) y `03` |
| Poses flojas, no se entiende | `lecciones/06`, `07` |
| Lanzamiento, caída, rebote | `lecciones/10` |
| Una ulti cinemática | `lecciones/29` y `ejercicios/ultis/` |
| Martillo, hacha, espada | `lecciones/11` |
| Idle, giro, caminata, carrera, salto | `lecciones/12` |
| Cámara | `lecciones/13` |
| Efectos y texturas | `lecciones/14`; por código, `21` |
| Luz, clima, cuadros de impacto | `lecciones/15` |
| Menú o interfaz de Roblox | `lecciones/16` |
| Sonido | `lecciones/17` |
| Pasan un video para estudiar | `lecciones/18` y `fichas/00-como-leer-las-fichas.md` |
| Recrear un video | `lecciones/19` |
| Sintaxis del motor | `lecciones/20` |
| Render, formato y entrega | `lecciones/22` |
| Llevarlo a Studio | `lecciones/24` |
| Algo salió mal | `lecciones/27` |
| Palabra desconocida | `lecciones/28` |
| Pasar golpes, semiultis y ultis a un juego | `lecciones/30` |
| Rehacer todo el cuerpo del juego: marchas, saltos, autos, gente | `lecciones/31`, `ejercicios/juego/` |

Bases: `01` (el cuerpo R6 y las coordenadas), `02` (los 12 principios en R6), `03` (tiempo y espaciado). Caso completo: `25`. **Antes de decidir algo de gusto, leer `26`**: es lo que ya corrigió el dueño.

## Flujo

1. **Una frase** y **la tabla de contactos**: cuadro, quién, con qué, dónde pega, para dónde sale. Huecos desparejos.
2. **Buscar una referencia** en `fichas/` que resuelva algo parecido y copiar sus **tiempos**, no su coreografía.
3. **Guion de texto** (copiar el ejercicio más cercano). Sólo torsos → pies → cabezas → brazos → aguantes con deriva.
4. **Maqueta**: `python scripts/haz.py guion.txt salida -e 25 -s 1`. **Abrir `hoja.jpg` y mirarla.** En los golpes, de 1 en 1:
   `python scripts/hoja.py salida/cuadros golpe.jpg 6 320 38 39 40 41 42 43 44 45 46 47 48 49`.
5. **Corregir con la lista de abajo** y repetir (borrando `salida/cuadros`).
6. Cámara → impacto y congelado → efectos → caras y luz → sonido.
7. **Mostrarle al dueño el corto en chico** (`-e 50`), con cuadros seguidos. Esperar su corrección; anotarla en `lecciones/26`.
8. **Final una vez** (`-e 100 -s 6`), video, .blend y, si lo piden, `a_roblox.py`.

## Lista de control (mirar la hoja y contestar)

- ¿Cambia la silueta cada 2 cuadros en la acción?
- ¿Hay dos partes que frenan en el mismo cuadro? Desfasar.
- ¿El hombro se mueve? ¿El antebrazo gira?
- ¿Un brazo copia al otro? ¿El torso está derecho?
- ¿El puño **atraviesa** al rival en el contacto, y él se dobla en ese mismo cuadro?
- ¿El golpe fuerte tuvo una espera larga antes?
- ¿El rival cae por partes y rebota?
- ¿Los pies apoyados quedan clavados?
- ¿Algún destello o brazo tapa la acción más de 2 cuadros?
- ¿Los aguantes derivan?
- ¿Se nota el **chop**? 30 dibujos por segundo, siempre; más bajo se ve trabado.
- ¿Están serios y con las piernas cerradas?

## Scripts

Requisitos e instalación: `lecciones/20`. Todos muestran su uso si se los llama sin argumentos o en las primeras líneas del archivo.

| Script | Qué hace |
|---|---|
| `haz.py` | guion → escena, cuadros, hoja y video |
| `escena.py` | guion → .blend |
| `rinde.py` | .blend → cuadros (saltea los hechos) |
| `hoja.py`, `hoja_video.py` | hojas de control de cuadros o de un video |
| `video.py` | cuadros → MP4 con sonido y hit-stop |
| `sonido.py` | guion de sonido → .wav, sintetizado |
| `analiza.py` | mide un video: golpes, aguantes, cortes, repetidos, loop |
| `a_roblox.py` | guion → `KeyframeSequence` (.rbxmx) |
| `texturas.py` | dibuja las texturas de efectos desde cero |
| `fondos.py` | diez lugares para ultis, con su destrucción |
| `alas.py`, `dragon.py`, `lobo.py` | animales y alas dibujados pieza por pieza |
| `desgarre.py`, `ulti_fx.py`, `post.py` | smears rotos, efectos a gran escala y pase final (lente, estirón, radial, croma, barras, negro) |
| `poses_estilos.py` | las diez esperas, una por estilo |
| `rig.py`, `base.py`, `vfx.py`, `eclipse_fx.py` | motor de poses, escena y efectos |
| `eclipse*.py/txt` | el caso «Eclipse» completo |
| `ajusta`, `claves`, `mezcla`, `piso`, `afina`, `brazos`, `retoca`, `unir`, `de_cerca`, `black_flash`, `efectos` | la recreación de la lección 19 |

## Ejercicios

`ejercicios/ultis/`: diez ultis completas con su sonido (lección 29). `ejercicios/01` a `07`: respirar, giro, piña, lanzamiento, caminata, martillo y combo. Están terminados, sirven de plantilla y cada uno explica adentro qué cambiar.

## Material (sólo en el zip, no en el repositorio)

- `videos/`: los 15 clips estudiados. El número coincide con el de la ficha.
- `hojas/`: esos clips en cuadros numerados (`221534-b.jpg` va con la ficha 221534) y, en `hojas/mediciones/`, lo que midió `analiza.py`.
- `ejemplos/`: lo ya animado en Blender, en video y .blend: «Black Flash», «Eclipse» y los ejercicios.

## Honestidad

- Las hojas son cuadros quietos: el ritmo se **deduce**. Decir que falta el ojo de una persona viendo el video.
- El `.rbxmx` está comprobado con números, no abierto en Studio.
- Los videos estudiados son de sus autores. Dar crédito, no publicar una recreación como propia y no subir los clips a un repositorio público.
