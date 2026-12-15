# Capítulo 4: «Fulgores»

Una partida de unos 30 minutos. Es historia y es sandbox a la vez: la pistola del capítulo 3 resulta ser el
**Moldeador**, una physgun como la de Garry's Mod. Con ella se resuelven salas de prueba con física de verdad, y al
final se desbloquea el **Taller** para construir lo que quieras.

## La historia

Lo que ya sabemos (capítulos 1 a 3):
- Tom Gómez, de 37 años, es científico, rico, casado y tiene hijos.
- La nota decía: «Primera prueba… tú elegiste estar aquí… tu esposa e hijos te extrañan».
- Dippy no entiende qué son los «fulgores».
- Del otro lado de la puerta negra está el domo de neuronas y la Sala 03, con la pistola.

Lo que revela este capítulo:
1. **El Moldeador** agarra, congela y crea cosas. Tom lo diseñó para sí mismo, antes de entrar.
2. **Los fulgores son recuerdos.** Cada uno abre un flashback en pixel art:
   - **Fulgor 1, «El laboratorio»:** de noche, Tom arma el prototipo del domo. «Diez minutos afuera serán años
     adentro.»
   - **Fulgor 2, «La cocina»:** sus hijos dibujan un domo celeste con una cama y un robotito: el Domo Aero y Dippy salen
     de un dibujo de sus hijos. «Les prometí volver antes de la cena.»
   - **Fulgor 3, «El mensaje»:** Tom se graba a sí mismo: «Si ves esto, algo salió mal. El Olvido no es un error…». La
     imagen se la comen cuadrados negros.
3. **El Olvido** (los cuadrados negros del portal) despierta y empieza a comerse el lugar. Tom escapa: es el gancho
   del capítulo 5.

## El recorrido y los tiempos

| # | Lugar | Qué se hace | Minutos |
|---|---|---|---|
| 0 | Sala 03 | Dippy reconoce el Moldeador. Cae un cubo del dispensador. Hay que agarrarlo y ponerlo sobre el botón para que se abra la salida | 3 |
| 1 | Ascensor | Charla: «los fulgores son recuerdos». Objetivo: encontrar los fulgores (0/3) | 1 |
| 2 | Sala 04, «El puente» | Un pozo de 8 m sobre el vacío. Hay que **congelar tablas en el aire** para cruzar. Si te caés, volvés al último punto | 4 |
| 3 | Pasillo | Ventanas al vacío de neuronas y más charla | 1 |
| 4 | Sala 05, «La escalera» | La salida está a 4,5 m. Hay que apilar y congelar cajas para subir, **saltando**. Hay un maniquí tirado (un muñeco de trapo) | 4 |
| 5 | **Fulgor 1** | Flashback del laboratorio | 1 |
| 6 | Sala 06, «La balanza» | Se cierra una jaula de vidrio con **Dippy adentro**. Hay que juntar 120 kg sobre la balanza: un cubo de un estante alto, cubos de un dispensador con botón de pared, el maniquí… | 6 |
| 7 | **Fulgor 2** | Flashback de la cocina | 1 |
| 8 | Sala 07, «El Taller» | El Moldeador aprende a **CREAR**. La salida está en un balcón a 7 m y no hay escalera: hay que construir el camino. Es juego libre: cubos, tablas, vigas, esferas, barriles, rampas, maniquíes, la cama, plantas, la tele… | 8 |
| 9 | **Fulgor 3** | Flashback del mensaje | 1 |
| 10 | Huida | El Olvido se come el Taller. Hay que correr por una pasarela de vidrio que se cae atrás tuyo, hasta un portal blanco | 1,5 |
| 11 | Fin | Cartel «Fin del capítulo 4» con el tiempo, los objetos creados y las caídas | 0,5 |

En total son unos 31 minutos. Al terminar, el menú ofrece **CONTINUAR** y **TALLER** (el sandbox suelto).

## El Moldeador (controles en el celular)

- **MOLDEAR**: un toque agarra lo que está en la mira y otro lo suelta.
- Con algo agarrado aparecen más botones:
  - **CONGELAR**: lo deja quieto en el aire;
  - **LANZAR**: lo suelta con fuerza;
  - **GIRAR**: el arrastre gira el objeto en vez de la cámara;
  - **+ / −**: lo alejan o lo acercan.
- Para descongelar algo, se lo agarra de nuevo.
- **SALTAR**: aparece desde la Sala 05.
- **CREAR** y **BORRAR**: desde el Taller.
- El haz es una curva de luz cian, del caño al punto agarrado, como el de Garry's Mod.

## Cómo está hecho

| Parte | Archivo |
|---|---|
| Física de cuerpos rígidos (XPBD, cajas, esferas, uniones), jugador de cápsula con salto y rayos | `juego/src/fisica.rs`, `mundo.rs` y `jugador.rs`, los mismos de JXMod, incluidos por ruta en `src/lib.rs` |
| El Moldeador | `src/moldeador.rs` (la Physics Gun de `nativo/src/armas.rs`, adaptada) |
| Los objetos y el maniquí | `src/props.rs` |
| Las salas: geometría, choques, botones, puertas, dispensadores | `src/complejo.rs` |
| La historia, los puzzles, los diálogos y la huida | `src/cap4.rs` |
| Los flashbacks | `src/recuerdos.rs` + `herramientas/capitulo4.py` |
| Los sonidos (sintetizados) | `herramientas/sonidos4.py` |

## Decisiones que salieron de probarlo

- **Trepar objetos.** El jugador de JXMod trepa bordes saltando contra ellos, pero sólo los del mapa fijo. Para
  Domo Aero se agregó `Jugador::trepa_objetos` (apagado por defecto, así JXMod no cambia), que también ve lo
  congelado. Por eso la Sala 05 se resuelve con dos cubos grandes congelados de escalones de 1,5 m (1,5 → 3,0 → la
  repisa a 4,5): se salta contra cada borde y se trepa.
- **Tablas de 0,9 m de ancho**, no de 0,5: con el dedo, cruzar un puente de 50 cm era injusto.
- **La balanza pesa la pila entera** (todo lo que está sobre la placa hasta 4 m, menos lo congelado y lo agarrado),
  como una de verdad: apilar los dos cubos grandes también vale.
- **El final:** el portal está sobre una plataforma fija y el final se dispara un poco antes, así el impulso no te tira
  al vacío después de ganar.
- **El gesto de reposo de la pistola** sólo aparece quieto, sin nada agarrado y fuera de la huida.

## Cómo se prueba

Todo desde `porteos/jxmod/motor` (con `CARGO_TARGET_DIR=/tmp/claude-0/jxm_target`):

```bash
# un bot juega el capítulo entero con el Moldeador: pone el cubo en el botón, baja por el tubo, arma el puente,
# trepa la escalera, libera a Dippy, construye la escalera del Taller y escapa (BOT4=<etapa> empieza más adelante;
# VIDEO=1 AUDIO=1 guarda los cuadros y el sonido)
BOT4=0 cargo run --release -p jx-mundo --example foto -- /tmp/c4 640 360
# fotos de cada sala; el Moldeador agarrando y congelando; el menú de crear
FOTOS4=1 cargo run --release -p jx-mundo --example foto -- /tmp/c4 960 540
# cuánto tarda el paso (física + jugador + lógica) con el Taller lleno
BENCH4=1 cargo run --release -p jx-mundo --example foto -- /tmp/c4 320 180
```

Medido en la compu (llvmpipe): con 34 objetos y 3 maniquíes, el paso tarda 0,17 ms de promedio (0,5 ms el p95). En
un Moto G1 sería unas 10 a 15 veces más lento, unos 2 a 6 ms, dentro del cuadro. El bot termina el capítulo en unos
3 minutos con juego perfecto; una persona, entre los diálogos, pensar cada puzzle y construir en el Taller, unos 30.

## Activos

- `herramientas/capitulo4.py`: cubos, tablas, esferas, pelota, barril, vidrio, puertas, botones, carteles, íconos.
- `herramientas/recuerdos.py`: las 3 escenas de los recuerdos, en capas.
- `herramientas/sonidos4.py`: los 28 sonidos del capítulo.
