# Aura de dibujos 2D (la de los juegos de pelea anime)

**Lo que el ojo ve:** el fuego sale de atrás del personaje y el cuerpo lo tapa; encima del cuerpo pasan manchas planas,
rayitos con centro negro y gotas de tinta. **No son mallas 3D ni una capa pegada a la pantalla:** son dibujos animados
que miran a la cámara, puestos a la profundidad del cuerpo.

## Cómo leer un video de referencia (hacerlo siempre primero)
1. `ffmpeg` a cuadros sueltos, recortar al personaje y armar hojas de 9 cuadros seguidos.
2. Ampliar ×5 una zona chica durante 24 cuadros seguidos: así se ve la VIDA de un solo dibujo (nace, se abre, muere).
3. Anotar por separado cada tipo de dibujo: forma, colores del centro al borde, tamaño en studs (brazo R6 = 1), cuánto
   vive, si va detrás o delante. Un aura «compleja» son 4 o 5 dibujos simples mezclados.
4. Comparar lado a lado con la referencia, con el mismo color y encuadre, antes de pasar a los colores del juego.

## Los dibujos (carpeta `scripts/aura2d/`)
| tipo | cómo se hace | dónde va | por segundo | vida (s) | tamaño (studs) |
|---|---|---|---|---|---|
| `ll` llamita | humo simulado de verdad (`humo.py`, Navier-Stokes 2D): blanco → claro → color → oscuro → negro; al final el negro se enrula y se parte | detrás, pegada al borde (0–.2) | 122 | .40–.66 | 1,1–1,75 |
| `ll` teñida de negro | la misma llamita con `ImageColor3` casi negro: bocanadas de humo | detrás de todo, más afuera (.25–.55) | 17 | .40–.62 | 1,3–2,1 |
| `ma` mancha | el mismo humo rasgado, un solo color, transparencia despareja y halo suave | **masa pegada al cuerpo** que junta las llamitas (78 %), sueltas (22 %) y velo por delante | 48 + 16 delante | .36–.60 | 1,3–2,6 · delante 1,9–3,3 |
| `ci` cinta | mancha que serpentea (`cintas.py`), también rasgada | 15 % de las manchas | – | igual | igual |
| `br` corazón | mancha irregular blanca con brillo de color (4 distintas) | detrás, encima de las llamitas, justo en el borde | 34 | .18–.38 | .8–1,55 |
| `ha` halo | círculo de color muy suave: imita el brillo del juego | detrás de todo, grande; y puntitos por delante (no en la cara) | 11 + 9 delante | .45–.75 | 3,2–4,6 · chicos .35–.95 |
| `ra` rayito | línea quebrada con curvas, centro negro o de color; crece, se queda y se corta en pedazos | detrás y delante | 7 + 7 | .22–.42 | 1,8–3 |
| `go` gota | círculo chico negro o de color que sale volando | detrás y delante | 18 | .5–1,1 | .16–.36 |

**Orden de atrás para adelante:** halo · bocanadas negras · llamitas · masa de color · corazones · rayos · gotas · CUERPO · velo · puntitos · rayos.
La masa de color encima de las llamitas es lo que hace que el borde se vea continuo y no como bolitas sueltas.

- Se guardan como **índice de color + transparencia** (2 bytes por punto): la misma hoja sirve para cualquier color, se
  pinta al cargar con la tabla de la clase (`M.CLASES[x].t` = color oscuro y color pleno).
- 3 hojas de 1024×1024 con celdas de 128: 192 cuadros. Comprimidas pesan ~650 KB en total.
- 12 cuadros por llamita alcanzan: se ve «dibujado», no como un video.

## En el juego (`Aura.luau`)
- **Tres carteles** (`BillboardGui`, `AlwaysOnTop=false`, `LightInfluence=0`) con todas las `ImageLabel` adentro. Uno detrás
  de lo más lejano del cuerpo, uno delante de lo más cercano y uno a la altura de las piernas.
- Cada partícula vive **en el mundo** (posición y velocidad) y se proyecta al plano que le toca, corrigiendo tamaño por
  perspectiva. Así deja estela al correr y gira bien con la cámara.
- Al correr hereda el 93 % de la velocidad del cuerpo y esa parte se frena despacio (.4/s); el envión propio se frena rápido (1.3/s). Con menos
  herencia el aura queda desparramada en bolitas. Además nace corrida hacia atrás,
  y se le resta lo que avanza en el cuadro en que nace: si no, corriendo el fuego aparece adelante del personaje.
- El plano de las piernas va pegado a ellas: si queda atrás, **el piso corta el fuego en línea recta**.
- Nacen al azar en las seis partes del cuerpo y salen hacia afuera **en el plano de la cámara**: se aprovechan todas en la
  silueta en vez de gastarlas tapadas.
- El cuerpo se tiñe con `Highlight` (relleno ~25 %, borde claro al 45 % de transparencia) y una luz suave del mismo color. Sin esto parece pegado.
- Mientras pega: delante 72 % transparente y detrás 30 %, para que se lea la pelea.
- Costo medido: ~110 dibujos vivos, ~1 a 1,5 ms por cuadro en el emulador lento, 3 texturas.

## Uso
```lua
Aura.armar(carpeta, { Vfx = { hl = highlight, nivel = 2, cal = 1 }, Fx = nil })
Aura.pon(personaje, "normal", intensidad) -- 0 apaga; clases: normal, fuego, sombra, rayo, natura, hielo
Aura.paso(dt, camara, primeraPersona, { p = pies, off = Vector3.zero, vr = velocidad, esc = 1, est = "suelo", gol = golpeando })
```
Hojas: `python3 humo.py $(seq 1 24)`, `python3 cintas.py`, `python3 empaca.py` (menos de 1 minuto). Lugar de prueba: `python3 arma.py Prueba`
(sale `.rbxlx`). `python3 arma.py Prueba gira` arma la escena automática para grabar.

## Errores ya cometidos (no repetir)
- Aura de mallas 3D (conos, fundas de fuego): se ve dura y plástica; al usuario no le gustó dos veces.
- Un cartel único que tapa al personaje o que siempre queda encima: parece una capa sobre la cámara.
- Demasiado agujero y encaje negro: subir el calor, bajar el remolino (`gir`, `conf`) y comer el borde más tarde.
- Todo igual de blanco: el blanco es sólo el corazón de las llamitas recién nacidas.
- Llamitas con borde negro cada una por su lado: parecen células. Falta la masa de color y los halos.
- Manchas lisas tipo «lámpara de lava»: usar el humo rasgado para casi todas y pocas cintas.
- Cuadros cortados en el borde de la celda: `encaja()` centra y achica toda la vida del dibujo.
- `ParticleEmitter` no acepta imágenes hechas con `EditableImage`: por eso el sistema propio.
