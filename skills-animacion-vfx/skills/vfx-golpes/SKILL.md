---
name: vfx-golpes
description: Diseñar, animar y probar efectos de combate anime en Roblox Studio, RuStudio o Blender. Usá esta skill para auras volumétricas, cortes curvos, golpes, bloqueos, impactos en blanco y negro, pinceladas, flipbooks, mezclas de color, carga HD y diagnóstico de diferencias entre el editor y Roblox publicado. Incluye el taller de dibujo y el ejemplo Fulgor HD para R6.
---

# VFX de golpes y auras · Fulgor HD 4.1

El resultado se juzga en movimiento. En el contacto tiene que leerse quién golpea, dónde recibe el rival y en qué dirección sale la fuerza. Al terminar, el golpe desaparece y el aura sigue al actor.

## Elegí una entrada

| Para trabajar en… | Empezá acá |
|---|---|
| Cortes que se vean de canto y por detrás | [Curvas en profundidad](referencias/01-cortes.md) |
| Identidad, escala, paleta y seguimiento del rig | [Nueve capas de aura](referencias/02-auras.md) |
| Gancho, patada, bloqueo o golpes de poder | [Doce impactos](referencias/03-impactos.md) |
| Continuidad entre el puño, el smear y el trazo | [Anclaje al cuerpo](referencias/04-anclaje.md) |
| Cámara, oclusiones y exposición | [Lectura en movimiento](referencias/05-camara.md) |
| Pintura animada, contornos y brillo | [Atlas HD](referencias/06-atlas.md) |
| HD que funciona en el editor y falla al publicar | [Diagnóstico de carga](referencias/07-publicar.md) |
| Mantener el efecto entre acciones | [Pruebas de continuidad](referencias/08-continuidad.md) |
| Dibujar en Blender y exportar recursos | [Taller de dibujo](taller/GUIA.md) |
| Probar el resultado o consultar el Luau | [Fulgor HD](Fulgor/LEEME.md) |

## Método de trabajo

1. **Ubicá el impacto.** Si recibís un proyecto, trabajá sobre una copia. Rastreá desde el botón o evento de combate hasta el módulo que se ejecuta en Play. Una carpeta de plantillas desactivadas no demuestra qué ve el jugador. Guardá un cuadro base, el punto de contacto y el sentido de salida. Mantené intactos daño, alcance, equipos, mapa, controles y tiempos de juego salvo pedido explícito.
2. **Estudiá la referencia.** Anotá los cuadros de preparación, primera luz, máxima compresión, salida, rotura y final. Por cada capa anotá origen, dirección, escala, profundidad, aceleración y duración. Separá observación, hipótesis y decisión de diseño. Para razonar sobre volumen, compará el mismo gesto desde dos ángulos.
3. **Probá la silueta.** Dibujá primero la forma grande, con huecos alrededor de la mirada y una orientación dominante. Reservá un lado con menos información. En la vista lateral, la capa posterior debe pasar detrás del cuerpo. En el piso, la huella debe quedar en el lugar del impacto.
4. **Construí por capas.** Combiná núcleo breve, masa de color, borde de tinta, presión de aire, rebote de suelo y residuo. Si el contacto ocurre en el aire, sustituí la marca de piso por un desgarro de presión. Cada elemento sigue su propio reloj. Evitá coronas de triángulos equidistantes, anillos completos repetidos y niebla de pantalla entera.
5. **Exagerá con dirección.** Llevá el extremo más lejos, ensanchá el vientre y rompé el borde con un corte secundario. El blanco se concentra en la cresta. El color saturado y la sombra describen el volumen. Aumentá el área pintada antes de subir el Bloom. En golpes clave reservá uno o dos cuadros de contraste, preferentemente en blanco y negro, y recuperá color con inercia. Evitá secuencias de flashes repetidos.
6. **Sincronizá.** El efecto nace del puño, del pie o del contacto real entre cuerpos. El bloque R6 que hace de antebrazo se orienta de codo a mano. Deformá momentáneamente el gesto veloz si hace falta y devolvé su forma en la pose legible. Para un golpe común probá entre 0,20 y 0,50 s de acción. Sólo polvo y fisuras necesitan acercarse a 1,30 s. Las auras tienen un ciclo independiente.
7. **Afiná la publicación.** Usá los pares Tinta y Brillo de 1024 × 1024. En la edición HD de este taller, no ofrezcas Lite ni sustituyas en silencio una carga fallida por otra de menor resolución. Explicá el error real. Si el destino carece de permiso para imágenes dinámicas, usá la ruta de [PNG publicados](Fulgor/Publicar/LEEME.txt). Una hoja y un golpe son unidades distintas.
8. **Verificá lo que entregás.** Probá la cámara normal, perfil, espalda y cenital. Compará el cuadro previo al contacto, la máxima fuerza, la salida y el apagado. Repetí a velocidad normal y al 35 %. Alterná de aura, usá pausa y un cuadro, cancelá el ataque, repetilo y revisá que se liberen trazos y luces. Indicá qué corriste en simulación, qué comprobaste en Play y qué requiere un servidor publicado o un teléfono real.

## Archivos de trabajo

- El ejemplo de [Play HD](Fulgor/Fulgor41-HD.rbxl) incluye 16 auras, 12 golpes y cuatro técnicas. Es un lugar de estudio. Para trabajar sobre otro juego, extraé sólo lo necesario.
- [Motor de capas](Fulgor/Fuente/FulgorPlay/Motor.luau), [pincel 3D](Fulgor/Fuente/FulgorPlay/Tinta.luau), [efectos](Fulgor/Fuente/FulgorPlay/Efectos.luau), [trazos de combate](Fulgor/Fuente/VfxGolpes/Trazos.luau) y [sesión de impactos](Fulgor/Fuente/VfxGolpes/Sesion.luau) son fuentes del ejemplo. Necesitan las plantillas y carpetas de datos incluidas en el lugar.
- Las láminas de [auras](Fulgor/Capturas/Auras-HD.jpg), [golpes](Fulgor/Capturas/Fulgor41-Golpes.jpg) e [invocación y técnicas](Fulgor/Capturas/Fulgor41-Especiales.jpg) sirven para elegir una dirección visual. Comprobá el movimiento en el lugar antes de cerrar.
- [Pruebas y límites](PRUEBAS.md) registra las comprobaciones de esta edición. Para un proyecto nuevo, actualizá ese registro con lo que efectivamente probaste.

