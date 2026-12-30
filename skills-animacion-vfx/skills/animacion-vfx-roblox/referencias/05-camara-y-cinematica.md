# 05 · Cámara y cinemáticas

## Orden de trabajo
1. **Primero la acción continua, después la cámara.** Una toma cuenta una acción entera y se corta cuando termina, o sobre un movimiento que sigue en la toma nueva.
2. Antes de animar, escribí el verbo de cada tramo y qué se está cargando. Lo que no tiene verbo se corta.
3. El acento de la música no pide un corte. Lo recibe el cuerpo, un efecto o la luz.
4. Cada escena tiene un final: una causa y un cierre. Tres segundos en la misma pose se leen como que se colgó.

## Encuadre
| Quiero que se sienta | FOV | Dónde |
|---|---|---|
| Pesado, épico | 28–40 | lejos y con zoom, cámara baja |
| Normal | 50–65 | a la altura del pecho |
| Rápido, cerca | 80–100 | pegada al puño o al pie, 1 a 3 cuadros |
| Enorme | 30–45 | personaje chiquito y lo gigante a su distancia real |

- La línea entre los dos personajes no se cruza sin un plano que lo cuente.
- Dejá aire hacia donde va el golpe.
- En el contacto **los dos** tienen que verse. Probá de perfil antes de elegir otra cosa.
- El último cuadro de una toma y el primero de la siguiente no pueden parecerse: cambiá el tamaño o el ángulo más de 30°.

## Golpe de cámara
Un envión **hacia donde va el golpe** y una vuelta que se pasa una vez. Temblar al azar molesta y no pesa. [`Camara.luau`](../scripts/roblox/Camara.luau): `golpe(.25)` toque, `golpe(.5)` golpe, `golpe(1)` remate. Quieta antes del impacto: el movimiento se siente porque venía quieta.

## Que no entre en paredes
Se acerca **ya** y se aleja despacio. Usá `Spherecast` desde el pecho, no `Raycast`: el rayo finito pasa por las rendijas.

## Escenas en vivo dentro del juego
- Toda la escena es una función del segundo: `escena(t)`. Se puede frenar, saltar y revisar cualquier cuadro.
- Si tiene música, `t` sale de `Sound.TimePosition`, no de sumar `dt`. Una sola pista manda sobre imagen y sonido.
- **Primero se junta y se valida todo, después se apaga el juego** (botones, control, enemigos). Y siempre un vigía que devuelva el control si algo falla en 2,6 s.
- La escena termina en la pose y la cámara exactas en las que sigue el juego. Se mide.
- Dejá siempre un botón para saltarla y recordá que ya se vio.

## Fondos
Un telón pegado a la cámara tapa todo lo que está más lejos que él. Si algo va a 100 studs, el telón y la niebla se alejan durante esa toma. Prenderlo o apagarlo de golpe se ve como un salto.

**Ejemplos hechos:** [diez semiultis](../animaciones/README.md#semis) y [diez ultis](../animaciones/README.md#ultis), con su lugar, sus lentes y sus contactos anotados.

Más: [cámara](../lecciones/13-camara.md) · [cámara y trayecto](../lecciones/46-camara-y-trayecto.md) · [recuerdos y escala](../lecciones/56-camara-recuerdos-y-escala.md) · [del guion al juego](../lecciones/30-del-guion-al-juego.md)
