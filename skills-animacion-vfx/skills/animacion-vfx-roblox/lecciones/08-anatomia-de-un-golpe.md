# 08 · Anatomía de un golpe

## Las ocho partes

| # | Parte | Cuadros | Qué hace el cuerpo | Qué hace la cámara | Efectos |
|---|---|---|---|---|---|
| 1 | Aviso | 4–8 | la cabeza mira el objetivo, los pies se acomodan | quieta | — |
| 2 | Armado | 7–10 | raíz abajo y atrás, torso gira para el otro lado, brazo atrás | se acerca apenas | tela, polvo del pie |
| 3 | **Aguante** | 15–35 | deriva: todo un poco más atrás | acercamiento lento, se inclina | aura que crece |
| 4 | Golpe | 2–4 | torso primero, brazo 1 cuadro después | salta o gira con él | smear, estela |
| 5 | **Contacto** | 1 | torso y puño exactos, pasados del eje | se clava | cuadro de impacto, núcleo del estallido |
| 6 | Congelado | 4–5 | **nada** | **nada** (o tiembla) | el estallido sigue |
| 7 | Consecuencia | 10–25 | el que pegó sigue de largo y frena; el rival sale | sigue al rival tarde | anillo, chispas, polvo |
| 8 | Remate de pose | 20–40 | deriva mínima, brazo libre que cae al final | se aleja o se calma | humo que se disuelve |

Los golpes chicos usan sólo 2, 4, 5 y 7. Si todos los golpes tienen las ocho partes, ninguno es importante.

## El contacto, con precisión

1. **Elegí el cuadro.** En el motor va con `!`: `43 A O | t! … | d!> …`.
2. **Las dos claves caen juntas**: la del que pega y la del que recibe.
3. **El puño atraviesa** al rival medio stud. Que apenas lo toque se lee como que no llegó.
4. **La reacción empieza en el mismo cuadro**, no en el siguiente, y es del torso: se dobla alrededor del punto de contacto.
5. Las extremidades del rival van **para el lado contrario** y llegan 2 o 3 cuadros después.
6. La cabeza del rival latiguea: golpe a la panza → cabeza adelante; golpe a la cara → cabeza atrás y girada.

## Hacia dónde reacciona

| Golpe | Torso del rival | Cabeza | Brazos y piernas | Sale |
|---|---|---|---|---|
| Recto a la panza | se dobla adelante 30–40° | adelante y arriba | hacia adelante, sueltos | atrás, bajo |
| Recto a la cara | se arquea atrás | atrás y girada | adelante y arriba | atrás |
| Gancho | gira y ladea para el lado del golpe | gira **más** que el torso | en hélice | de costado, girando |
| Uppercut | se arquea atrás y se estira | mira al cielo | cuelgan | para arriba |
| Hacia abajo | se aplasta, z baja | se hunde | se abren en estrella | piso y rebote |
| Patada de costado | se quiebra en el punto | se queda atrás | la siguen tarde | de costado |

## Congelado del golpe (hit-stop)

221532 lo hace en estado puro: **cinco cuadros idénticos**. Es lo más barato y lo que más impacto agrega.

- **Cuántos**: 2 en golpes medianos, 4 o 5 en el fuerte, 8 a 12 en el final; 28 sólo si la pose es un cuadro para enmarcar (221537).
- **Qué se congela**: los dos personajes y la cámara. Los efectos pueden seguir.
- **Qué puede temblar**: el rival, 0,05 a 0,1 studs de lado a lado, un cuadro sí y uno no.

Tres maneras:
1. En el video: `haz.py … --congela 58:4` (repite el cuadro y corre el sonido).
2. En Blender o Moon: copiá la clave del contacto N cuadros más adelante y poné curva constante en el tramo.
3. En el juego: `track:AdjustSpeed(0)` en un marcador del contacto y `AdjustSpeed(1)` después (lección 24).

## Diagnóstico: «mi golpe no pega»

| Síntoma | Causa más común | Arreglo |
|---|---|---|
| Se siente débil | anticipación corta | duplicala |
| Se siente lento | demasiados cuadros entre armado y contacto | 2 o 3 |
| Pasa sin que se note | falta congelado | 4 cuadros |
| Parece que lo empuja | el rival arranca antes del contacto | `c` hasta el contacto |
| Parece un baile | los dos se mueven igual de rápido | mientras uno ataca, el otro casi quieto |
| No se entiende | brazo tapado | abrir el armado, mover la cámara |
| Parece de goma | el que pega vuelve enseguida a la guardia | que se quede 20 cuadros |
