# Capítulo 5: «El dibujo»

Del otro lado del portal blanco, Tom cae **adentro del dibujo de sus hijos**: el que estaba en la heladera. Es un
mundo de papel y crayón, armado como un libro desplegable. El Olvido le borró los colores y todo está gris. Si el
dibujo se olvida del todo, Tom se olvida de su familia.

## La historia

| Momento | Qué pasa | Recuerdo (imagen de IA) |
|---|---|---|
| Llegada | Tom cae del cielo al papel. Dippy explica que acá **no se puede congelar** (el papel no tiene aire), pero que el Moldeador aprendió **UNIR** | — |
| El río | Hay que soldar reglas para cruzar un río de crayón que se lleva todo lo que cae. Del otro lado está el **crayón azul** | 4. **La playa:** Tom con su hija en los hombros y un castillo de arena con forma de domo |
| La casa | La puerta está dibujada en el segundo piso (a 4,2 m). Hay que armar una torre de gomas pegada al papel y trepar. Adentro está el **crayón verde** | 5. **La discusión:** su esposa no quería que entrara; «Siempre es la última prueba» |
| El sol | Se sube la colina por los escalones dibujados. Hay un agujero en el papel (abajo se ve el Olvido) y una **goma gigante** que lo barre cada 30 s y borra lo que encuentra. Hay que pegar una regla al borde y soldar reglas en voladizo hasta la isla, entre pasada y pasada. Ahí está el **crayón amarillo** | 6. **La visita:** su familia junto a la máquina donde Tom duerme; la hija le pone el dibujo en el pecho |
| Final | Vuelven todos los colores y el sol se abre como una puerta. Dippy: «Del otro lado estás vos. El de verdad». Tom: «¿Y vos?». Dippy: «Siempre voy a estar donde ellos me dibujen». Mientras hablan, la cámara se da vuelta despacio y se ve el dibujo entero pintándose | — |

Cada crayón devuelve el color de su zona: el azul, el cielo y el río; el verde, el pasto, los árboles y la casa; el
amarillo, el sol y lo demás.

## La herramienta nueva: UNIR (la soldadura de Garry's Mod)

- Se apoya lo agarrado contra otra cosa (a menos de 35 cm) y se toca **UNIR**: quedan pegadas, rígidas, como una sola
  pieza. Es una unión de la física de JXMod sin libertad de giro.
- **Lo soldado no choca entre sí**, como en Garry's Mod. Si chocara, el choque y la soldadura se pelean y el par se
  sacude solo.
- **UNIR contra el papel** (el piso o una pared) pega la cosa ahí: queda fija. Así se arman torres firmes y voladizos,
  pero nada se puede dejar flotando en el aire.

## Cómo está hecho

| Parte | Archivo |
|---|---|
| El mundo de papel: piso, río, casa, colina, agujero, isla, recortes y cielo, cada pieza con su material gris y el de color | `src/dibujo.rs` |
| La lógica: la llegada, la corriente del río, los crayones, los colores, la goma gigante y el final | `src/cap5.rs` (usa todo lo del capítulo 4: física, jugador, Moldeador, diálogos, recuerdos) |
| UNIR y pegar al papel | `src/moldeador.rs` |
| Regla, goma y lápiz | `src/props.rs` |
| Las imágenes de IA a texturas (recortes a 16:9, sacar el fondo, la versión gris) | `herramientas/ia_activos.py` |
| Los sonidos (soldar, el crayón, la caída al papel, la goma) | `herramientas/sonidos4.py` |

### Las imágenes de IA

Las imágenes son de gpt-image-2 en Rezona: los 6 recuerdos de los capítulos 4 y 5 (dos tomas cada uno), las texturas
de las salas y de los objetos, y todo el papel, el crayón y los recortes del dibujo. Para que Tom sea el mismo, se usa
como referencia la imagen pública de Tom de antes. Los recuerdos tienen personas, así que **no van al repo** (están en
`.gitignore`, como las otras imágenes de Tom).

## Decisiones que salieron de probarlo

- **Pegar al papel con UNIR.** Una torre de gomas sólo soldadas entre sí se caía cuando el jugador la trepaba, porque
  el jugador empuja lo que se mueve. Pegada al papel, aguanta.
- **El puente del sol en voladizo.** Girar una viga de 11 m arriba de una colina de 8 m era casi imposible. Ahora se
  pega una regla al borde y se van soldando las demás hacia la isla.
- **La goma barre sólo el agujero**, durante 8 s cada 30, y quedan 22 s para construir y cruzar.

## Cómo se prueba

```bash
# un bot juega el capítulo 5 entero (BOT5=<etapa>: 7 la llegada, 9 la casa, 10 el sol; VIDEO=1 AUDIO=1 guarda todo; VER_REC=1 mira los recuerdos enteros)
BOT5=7 cargo run --release -p jx-mundo --example foto -- /tmp/c5 640 360
# fotos del dibujo y de los 6 recuerdos
FOTOS5=1 cargo run --release -p jx-mundo --example foto -- /tmp/c5 960 540
# la soldadura con el Moldeador, como un jugador
UNIR2=1 cargo run --release -p jx-mundo --example foto -- /tmp/c5 320 180
```

El bot termina el capítulo en unos 2 minutos: suelda el puente del río, la torre de la casa y el voladizo del sol.
Una persona tarda más, entre los diálogos, los recuerdos y pensar cada puzzle.
