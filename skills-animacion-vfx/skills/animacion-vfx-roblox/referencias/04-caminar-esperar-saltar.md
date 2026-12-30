# 04 · Esperas, caminata, carrera y saltos

## Caminata (60 cuadros por ciclo, 1 s)
| Momento | Fase | Torso | Qué se ve |
|---|---|---|---|
| Contacto | 0 | 2,72 | talón adelante, piernas abiertas |
| Bajo | .12 | 2,60 | la rodilla recibe el peso |
| Pase | .25 | 2,76 | la rodilla libre cruza por delante |
| Alto | .38 | 2,86 | empuja la punta del pie |

- El pie de apoyo retrocede **parejo** (el 54 % del ciclo): es el piso el que se mueve. Si acelera, patina.
- El pie libre levanta **la rodilla** y el pie queda atrás.
- El torso se tuerce al revés de las piernas, unos 9°. Los brazos llegan 3 a 5 cuadros después y la cabeza, 4.
- Atá la velocidad del clip a la velocidad real: `velocidad del ciclo = studs por segundo / studs por ciclo`.

## Carrera
Dos contactos y dos vuelos. Inclinación 20–35° y sprint hasta 60°. Los brazos van doblados, con el codo atrás. Al arrancar el cuerpo se inclina **antes** de moverse, y al frenar se echa para atrás y resbala con polvo. Al doblar se inclina hacia adentro, en proporción a la velocidad.

## Saltos
Agacha (4–6 cuadros en juego) → estira (2–3) → pliega las piernas arriba → busca el piso con un pie → aterriza hundiendo el torso y vuelve pasándose apenas. En juego el salto responde ya: la carga se cuenta en los primeros cuadros **del aire**.

## Esperas
- Casi nada, pero viva: respiración de 2,5 a 4 s, y el peso pasa de un pie al otro cada 4 a 6 s.
- **Ningún período coincide entre piezas.** Si todo sube y baja junto, es un pistón.
- Guardia erguida: el peso se nota en las rodillas y en los brazos que respiran, no en la espalda doblada.
- Cada 6 a 12 s, un gesto chico: acomodar el pie, un amague, mirar.
- La mirada queda clavada en el rival aunque gire el torso.

## Bordes y paredes
Caminando se frena o se resbala a lo largo del borde; para bajar hay que saltar ([`Borde.luau`](../scripts/roblox/Borde.luau)). Contra una pared las manos se apoyan de verdad: medí la distancia y poné la punta ahí.

## Subirse, sentarse, agarrar
Toda animación con asiento termina mirando a donde mira el asiento. La mano llega al objeto **antes** de que el objeto se mueva. La versión larga se ve una vez; después, una corta.

**Ejemplos hechos:** [diez esperas](../animaciones/README.md#esperas) y [todo el cuerpo de un juego](../animaciones/README.md#juego).

Más: [esperas, giros y caminata](../lecciones/12-idles-giros-caminata-y-saltos.md) · [el jugador en la mano](../lecciones/34-el-jugador-en-la-mano.md) · [actuación fuera de la pelea](../lecciones/33-actuacion-fuera-de-la-pelea.md) · [apoyo y altura](../lecciones/49-apoyo-y-altura.md)
