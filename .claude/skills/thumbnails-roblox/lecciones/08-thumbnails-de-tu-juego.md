# 8 · Thumbnails e íconos de tu propio juego

Una thumbnail linda que muestra otra cosa trae gente que se va al minuto. Primero el juego, después el dibujo.

## La ficha del juego (llenarla antes del prompt)
```
Nombre y género:
Qué hace el jugador, en un verbo:            (escapa, junta, pelea, construye…)
El momento más divertido:                    (la escena de la thumbnail sale de acá)
Lugar reconocible del juego:                 (colores, piso, cielo, un objeto único)
Personaje o mascota principal:               (pelo, ropa, colores, arma)
Rival o peligro:
Cómo se pelea:                               (a golpes, espadas, poderes, armas… y qué NO hay)
Dos colores del juego:
```
Si hay capturas del juego, se miran primero y la ficha se llena con lo que se ve, no con lo que uno imagina.

## Del juego al prompt
| Dato | Sección |
|---|---|
| Lugar y colores | `Scene` |
| Verbo y momento | la acción del personaje en `Subject` |
| Personaje | pelo, ropa y colores en `Subject`, siempre con **las mismas palabras** en todas las piezas |
| Rival | segundo personaje, con su tamaño en relación al primero |

## Qué mostrar según el género
| Género | Escena que funciona | Emoción |
|---|---|---|
| Pelea anime | dos poderes que chocan, uno enorme adelante y otro chico | confianza contra furia |
| Obby, parkour | salto hacia la cámara, el vacío abajo, algo que persigue | susto divertido |
| Héroes que suben de poder | el mismo héroe en cuatro etapas, de gris y chico a enorme y con aura; o el despertar, con la calle rota y cosas flotando | orgullo, sorpresa |
| Simulador, mascotas | el jugador diminuto al lado de una mascota gigante y brillante | asombro |
| Tycoon | antes chico y gris a la izquierda, después enorme y dorado a la derecha | orgullo |
| Terror | cara iluminada desde abajo, algo mal enfocado detrás | miedo |
| Carreras | auto en el aire en tres cuartos, estela, rival pegado atrás | adrenalina |
| Defensa de torres | un héroe de espaldas frente a una ola de enemigos | valentía |

Son ideas de arranque: se cambia todo lo que el juego tenga de propio.

## El juego completo de piezas
1. **Ícono**: la cara del personaje o la mascota (lección 6).
2. **Thumbnail 1**: la acción principal.
3. **Thumbnail 2**: el lugar o el premio más deseado.
4. **Thumbnail 3**: algo gracioso o la última actualización.

Para que sea el **mismo personaje** en todas: generar primero su imagen de frente, entero, sobre fondo liso, y mandarla como referencia
en las demás con `Image 1: the character to preserve. Keep the same face, hair, outfit and colours. Do not redesign the character.`

**Lo que se probó:** repetir palabra por palabra la descripción del personaje en cada prompt alcanzó para que se reconozca en ocho escenas, sin
mandar imagen de referencia. Lo que se corre son los detalles chicos: dibujos de la ropa, y si un puño lleva guante o no.

## Que el héroe no sea el de una serie
Error cometido y corregido por el dueño de un juego: pelo dorado en punta más aura de fuego dorada es, para cualquiera, un personaje
muy conocido, aunque el prompt no lo nombre. Con anime la IA cae sola en esos moldes. Antes de pedir, elegir **tres rasgos que no vayan
juntos en ningún famoso** y repetirlos siempre: `soft jet-black hair falling over the forehead with one teal streak, small bandage on the
nose, fists wrapped in white cloth bandages`. El aura también se cambia de forma, no sólo de color:
`smoke-like waves curling upward like slow water, thin bright core, ink-black outer edges`.

Segundo error de la misma vez: se agregaron arco, escudo y guante a un juego de puños. Si se pelea a mano limpia, decirlo:
`Everyone fights bare-handed, hands hold nothing.`

## Lo que no se promete
No mostrar cosas que el juego no tiene. No usar personajes ni logos de series, películas u otros juegos: Roblox lo modera y puede bajar
la imagen.
