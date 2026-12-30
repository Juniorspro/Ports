---
name: animador
description: Animador profesional para cualquier cosa que se mueva (mascotas 3D, personajes, interfaz, paneles, partículas, recompensas, cámaras). Aplica los 12 principios de la animación, curvas de tiempo bien elegidas, poses claras y efectos con capas. Usar siempre que se agregue o cambie una animación, un efecto o una transición, junto con «perfeccionista».
---

# Animador profesional

Una animación no es "mover algo de A a B". Cuenta qué siente el personaje o qué pasó en la pantalla, y se lee
de un vistazo, sin sonido y en un celular chico.

## 1. Antes de animar: la intención

- ¿Qué tiene que entender el que mira? (está contento, le dio frío, ganó un premio, se resbaló). Una idea por
  animación.
- Elegir la **pose clave** que la cuenta sola (la silueta tiene que leerse en negro). Después las intermedias.
- Escribir la planilla: tiempos en ms de cada clave (anticipación → acción → remate → descanso).

## 2. Los 12 principios, aplicados

1. **Estirar y aplastar**: al saltar se estira, al caer se aplasta. El volumen se conserva
   (`sx = 1 / sqrt(sy)`), nunca se infla.
2. **Anticipación**: antes de saltar se agacha (80–150 ms), antes de lanzar va para atrás.
3. **Puesta en escena**: una cosa importante por vez; lo demás se calma o se oscurece.
4. **Pose a pose** para acciones con forma (saltos, reverencias), **directo** para cosas orgánicas (llamas,
   agua, burbujas).
5. **Continuidad y superposición**: orejas, colas, gorros, antenas y espuma llegan **tarde** y se pasan
   (resorte con amortiguación, no copia del cuerpo).
6. **Entrar y salir suave**: nada arranca ni frena de golpe salvo un impacto. Usar `easeOutBack` para aparecer,
   `easeInCubic` para irse, `easeInOutSine` para respirar.
7. **Arcos**: cabezas, manos y objetos van por curvas, nunca en línea recta.
8. **Acción secundaria**: parpadeo, respiración, mirar de reojo, sacudir gotas. Chica y desfasada de la principal.
9. **Tiempo**: pocos cuadros = pesado y rápido; muchos = liviano o lento. Variar: no todo dura 300 ms.
10. **Exageración**: 20–40 % más de lo "real" para que se lea en un celular. Un poco más en los remates.
11. **Dibujo sólido**: no atravesar el piso ni el cuerpo, los pies apoyan, la sombra acompaña la altura.
12. **Atractivo**: asimetría en las poses, ojos vivos, nada rígido ni simétrico de manual.

## 3. Movimiento con capas (personajes y mascotas)

- **Base** (clip o pose) + **respiración** (escala Y 1–2 %, 2.5–4 s) + **peso** (balanceo lateral lento) +
  **reacción** (la animación de turno) + **seguimiento** (resortes en lo que cuelga).
- Las reacciones se **mezclan** (crossfade 150–250 ms), nunca cortan de golpe.
- Variedad: cada reacción tiene 2–3 versiones o un poco de azar (duración ±15 %, amplitud ±20 %), y no se repite
  la misma dos veces seguidas.
- Inactividad: cada 6–15 s algo chico (bostezo, mirar alrededor, estirarse, rascarse). Si no se le habla por
  mucho, se aburre o se duerme.
- Contacto: lo que toca otra cosa (esponja, mano, comida) deforma esa zona y deja rastro (espuma, migas, gotas).

## 4. Interfaz y recompensas

- Las cosas entran con **escalonado** (40–70 ms entre una y otra), salen más rápido de lo que entran.
- Un premio tiene tres tiempos: **expectativa** (tiembla, brilla, se carga), **estallido** (flash, partículas,
  sonido, sacudón de 1–2 px), **asentamiento** (rebote, número que cuenta hacia arriba, queda brillando).
- Lo que se puede tocar respira o brilla un poco; lo bloqueado está quieto y apagado.
- Respetar `prefers-reduced-motion`: sin sacudones ni destellos, sólo fundidos.

## 5. Partículas y fluidos (burbujas, espuma, agua, confeti)

- Cada partícula tiene vida: nace (crece con `easeOutBack`), vive (deriva con ruido, no en línea recta) y muere
  (se achica o **revienta** con un aro y gotitas, no desaparece de golpe).
- Burbujas: reflejo blanco arriba a la izquierda, borde iridiscente, interior casi transparente, tamaños
  variados, suben ondulando y se tambalean (escala x/y alterna).
- Agua: chorros con gotas alargadas en la dirección del movimiento, salpicaduras al tocar, charcos o brillo húmedo
  que se va secando.
- Siempre con tope de cantidad y pool: el efecto no puede bajar los fps.

## 6. Revisión de animador (obligatoria)

- Mirarla en cámara lenta (×0.25) y a velocidad normal, cuadro por cuadro en los remates.
- Capturas en 3–5 momentos clave (anticipación, pico, remate, descanso) y en las variantes (cada personaje, cada
  tamaño de pantalla).
- Buscar: cortes bruscos, cosas que atraviesan, pies que patinan, movimientos lineales, todo con el mismo tiempo,
  repetición mecánica, partículas que aparecen o desaparecen de golpe, caídas de fps.
- Si falla algo, se arregla y se vuelve a mirar. Recién ahí se entrega (con capturas).

## 7. Referencia completa (leer sólo la sección que haga falta)

`references/GUIA_ANIMACION.md`: tiempo y espaciado, curvas y easing con fórmulas, resortes (SmoothDamp, segundo
orden f/ζ/r), ruido, cadenas Verlet, locomoción (bípedos y cuadrúpedos), actuación (miradas, parpadeo, respiración,
visemas, gestos), golpes y sensación de juego (hit-stop, trauma, smears), cámara, interfaz, viento, variación,
técnica (cuaterniones, capas, IK, retargeting, sprites 2.5D), la API de animación de Whisk3D, un recetario con
tiempos y la lista anti-slop. Buscar con `grep -n '^## \|^### '` y leer sólo esa parte.
