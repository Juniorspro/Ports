---
name: animacion-roblox
description: Animación de personajes R6 de Roblox estilo anime, de principio a fin. Peleas, combos, golpes con impacto, lanzamientos, armas pesadas, idles, giros, caminatas, cámara, efectos (VFX), cuadros de impacto, smears, sonido real, interfaz animada, control del jugador, objetos y escenarios en Blender y trampas de Roblox. Trae 43 lecciones paso a paso, 15 fichas de videos estudiados cuadro por cuadro, más de 130 animaciones hechas (golpes, semiultis, diez ultis, esperas y todo el cuerpo de un juego) y scripts que convierten un guion de texto en escena de Blender, video y KeyframeSequence para Studio. Usar siempre que se pida animar, corregir o estudiar algo de Roblox, R6, Moon Animator o Blender con muñecos de bloques; cuando digan que una animación se siente robótica, dura, armada, lenta o sin impacto; o cuando pasen un video de una pelea para aprender o recrear, aunque no nombren esta skill.
---

# Animación de Roblox (R6, estilo anime)

## MEMORIA · antes de animar cualquier cosa

**Leé entera [62 · Cómo se anima un R6 GOTY](lecciones/62-animar-r6-goty.md).** Es obligatoria para toda pelea, ulti, espera o caminata, y manda sobre cualquier costumbre. En dos líneas:

- El bloque de la pierna es **de la rodilla al pie** y el del brazo **del codo a la mano**. Se definen por sus dos puntas y una torsión, nunca con ángulos desde la cadera o el hombro. Si el motor no permite eso, se cambia el motor antes de animar.
- Pesado en la carga, rápido en la descarga, nunca todo el cuerpo parado a la vez, y **la tira de cuadros se mira con los ojos** antes de entregar.

## Lo primero: seis reglas que mandan

Salen de las correcciones del dueño y de medir 15 videos cuadro por cuadro. Si hay que elegir, van en este orden.

1. **Suelto antes que correcto.** Nada llega junto: torso, 1–2 cuadros después el antebrazo derecho, 2–3 el izquierdo, y la cabeza al final. Cada parte se pasa y vuelve.
2. **El brazo de R6 es un antebrazo**, de codo a mano. Se despega del hombro, gira sobre su eje y atraviesa el cuerpo.
3. **FK y torso primero.** Si la escena no se entiende sólo con los torsos, los brazos no la salvan. IK sólo para pies apoyados.
4. **Contraste de tiempo.** Hasta 37 cuadros de espera, 1 a 5 de golpe, 4 o 5 congelados, 20 de aguante (a 30 por segundo).
5. **Exagerar dos veces**, y después mirarlo en movimiento.
6. **Los efectos explican el golpe, no lo reemplazan.** Se agregan al final: chicos en un golpe común, gigantes en una ulti.

Y si es para **jugar** y no para un video: nada de cámara lenta, y el congelado del golpe dura menos de 3 cuadros (`lecciones/34`).

## Qué leer según lo que pidan

No leas todo: abrí la lección que corresponde.

| Pedido | Leer |
|---|---|
| Animar una pelea o un combo desde cero | `lecciones/23` (paso a paso), después `09` y `08` |
| «Se siente robótico / duro / armado» | `lecciones/04` y `05` |
| «El golpe no pega» | `lecciones/08` (tabla de diagnóstico) y `03` |
| Poses flojas, no se entiende | `lecciones/06`, `07` |
| Lanzamiento, caída, rebote | `lecciones/10` |
| Manos, dedos, agarres, un arma en la mano | la skill [animacion-dedos](../animacion-dedos/SKILL.md) |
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
| Golpes de principiante, niveles, que se note el progreso | `lecciones/32`, `ejercicios/golpes/nv.txt` |
| Menú, vitrina de ropa, historieta 3D, escena de nacer | `lecciones/33`, `scripts/al_juego/actuar/` |
| Cómo se siente en la mano: bordes, correr, cámara, autos | `lecciones/34`, `scripts/juego/Borde.luau` |
| Efectos en Roblox a toda calidad, aura, clima, destrucción | `lecciones/35`, `companeras/vfx-roblox/` |
| Sonidos reales, motores, música, ambientes | `lecciones/36`, `scripts/sonido_real/` |
| Íconos, menús, minimapa | `lecciones/37` |
| Objetos y escenarios que no parezcan hechos por una IA | `lecciones/38`, `scripts/modelado/` |
| «No se ve», «anda en Studio y publicado no», errores de Luau | `lecciones/39` |
| Probar y medir sin abrir Studio | `lecciones/40` |
| Usar o estudiar un archivo de otro | `lecciones/41`, `scripts/revisa_rbx.py` |
| Un proyecto largo | `lecciones/42` |
| «Muy pum pum pum», robótico, sin peso, movimiento continuo sin chop | `lecciones/43`, `scripts/juego/Peso.luau`, `scripts/juego/fluidez.py` |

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
- ¿El efecto es del tamaño que toca (3 a 5 studs en un golpe, enorme en la ulti) y del color del personaje?
- Si es para jugar: ¿el jugador perdió el control en algún momento? ¿Algo quedó en cámara lenta?

## Scripts

Requisitos e instalación: `lecciones/20`. Todos muestran su uso si se los llama sin argumentos o en las primeras líneas del archivo.

| Script | Qué hace |
|---|---|
| `haz.py` | guion → escena, cuadros, hoja y video |
| `escena.py` | guion → .blend |
| `rinde.py` | .blend → cuadros (saltea los hechos) |
| `hoja.py`, `hoja_video.py` | hojas de control de cuadros o de un video |
| `video.py` | cuadros → MP4 con sonido y hit-stop |
| `sonido.py` | guion de sonido → .wav sintetizado: sirve para maquetar, no para el juego final (lección 36) |
| `analiza.py` | mide un video: golpes, aguantes, cortes, repetidos, loop |
| `a_roblox.py` | guion → `KeyframeSequence` (.rbxmx) |
| `texturas.py` | dibuja las texturas de efectos desde cero |
| `fondos.py` | diez lugares para ultis, con su destrucción |
| `alas.py`, `dragon.py`, `lobo.py` | animales y alas dibujados pieza por pieza |
| `desgarre.py`, `ulti_fx.py`, `post.py` | smears rotos, efectos a gran escala y pase final (lente, estirón, radial, croma, barras, negro) |
| `poses_estilos.py` | las diez esperas, una por estilo |
| `mide_espera.py` | mide si las piernas o los brazos se meten en el cuerpo |
| `revisa_rbx.py` | lista los scripts de un .rbxl/.rbxm sin ejecutarlos y marca lo sospechoso |
| `al_juego/` | del guion al juego: `golpes.py`, `novato.py`, `semis.py`, `movidas.py`, `exporta*.py`, `telones.py`, `ve.py` y los reproductores en Luau |
| `al_juego/actuar/` | reacciones a la ropa, menú, historieta, nacimiento |
| `juego/Borde.luau` | caminando nadie se cae del techo; con su prueba |
| `sonido_real/` | mide motores y busca el bucle sin costura |
| `modelado/` | taller de objetos finos en Blender y los asientos de ejemplo |
| `rig.py`, `base.py`, `vfx.py`, `eclipse_fx.py` | motor de poses, escena y efectos |
| `eclipse*.py/txt` | el caso «Eclipse» completo |
| `ajusta`, `claves`, `mezcla`, `piso`, `afina`, `brazos`, `retoca`, `unir`, `de_cerca`, `black_flash`, `efectos` | la recreación de la lección 19 |

## Ejercicios

`ejercicios/ultis/`: diez ultis completas con su sonido (lección 29). `ejercicios/01` a `07`: respirar, giro, piña, lanzamiento, caminata, martillo y combo. Están terminados, sirven de plantilla y cada uno explica adentro qué cambiar. `08` es un esquive con patada de mula hecho desde cero. `ejercicios/golpes/` (diez estilos y el novato), `ejercicios/semis/` (diez semiultis) y `ejercicios/juego/` (85 movimientos del cuerpo entero).

## Material (sólo en el zip, no en el repositorio)

- `hojas/`: los 15 clips estudiados en cuadros numerados (`221534-b.jpg` va con la ficha 221534) y, en `hojas/mediciones/`, lo que midió `analiza.py`.
- `ejemplos/`: lo ya animado, en video, .blend y .rbxmx: «Black Flash», «Eclipse», los ejercicios, las **diez ultis**, las **diez esperas** y la prueba de la patada de mula.
- `companeras/`: otras skills que se usan junto con esta (`vfx-roblox`, `super-animations`, `animador`, `perfeccionista`).
- Los 15 clips originales son de sus autores y no vienen en este paquete público: ver `LEEME.md`.

## Honestidad

- Las hojas son cuadros quietos: el ritmo se **deduce**. Decir que falta el ojo de una persona viendo el video.
- El camino al juego por módulos (`al_juego/`) ya corrió en Roblox de verdad, jugado por el dueño. El `.rbxmx` suelto está comprobado con números y nadie confirmó todavía haberlo abierto en el Animation Editor.
- Lo que suena se eligió por nombre y medición: falta un oído.
- Los videos estudiados son de sus autores. Dar crédito, no publicar una recreación como propia y no subir los clips a un repositorio público.
