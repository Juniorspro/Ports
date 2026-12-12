# Domo Aero: todas las técnicas de animación

Cómo se mueve todo en Domo Aero (FindIt), con las fórmulas y los números reales del código. El juego corre en un Moto
G1 (GLES2, 1 GB de RAM), así que no hay esqueletos ni editor de animación: todo se arma con estas piezas.

- curvas de tiempo y resortes;
- ruido hecho con senos;
- sprites por cuadros (2.5D);
- partículas;
- un shader de pantalla.

> **Idea central:** cada animación es una **función del tiempo** (`cine_camara(t)`, `parpado(t)`, `tom_cuadro(e)`…).
> Con el mismo `t` siempre da lo mismo. Así se puede sacar una foto de cualquier instante con `examples/foto.rs`,
> revisar cuadro por cuadro y medir.

---

## 1. Curvas de tiempo (easing)

| Función | Fórmula | Para qué | Dónde |
|---|---|---|---|
| `suave` (smoothstep) | `u²(3 − 2u)` | entrar y salir suave | `juego.rs` |
| `tramo(t, a, b)` | `suave((t − a) / (b − a))` | una rampa de 0 a 1 entre dos tiempos: **el ladrillo de todo** | `juego.rs` |
| `sale` (ease-out cúbica) | `1 − (1 − u)³` | lo que entra (textos, la mano que sube) | `cap3.rs`, HUD |
| `rebota` (ease-out back) | `1 + 2.7(u − 1)³ + 1.7(u − 1)²` | aparece y se pasa un poco (botones, la barra) | `cap3.rs`, `juego.rs` |
| `curva` | smootherstep `u³(u(6u − 15) + 10)` + `0.06·sin(πu)·u` | giros de cámara: acelera suave y **se pasa un poquito** al final | `camara.rs`, `cap3.rs` |
| onda triangular | `2·|frac(u) − 0.5|` | rebote de ida y vuelta (el NO SIGNAL de la tele) | `decor.rs` |
| seguir exponencial | `x += (obj − x)·(1 − e^(−dt·k))` | perseguir un valor sin depender de los fps | cámara de la charla, Dippy |

### Fotogramas clave sin editor: la suma de tramos
Una curva con varias claves se escribe como **una suma de rampas**: cada término es una clave. Por ejemplo, los
párpados al despertar (`parpado`, 1 = cerrados) se escriben así:

```rust
1.0 - 0.55*tramo(t,1.0,1.6) + 0.55*tramo(t,1.85,2.2) - tramo(t,2.6,3.5)     // intenta abrir, se cierran, abre
    + 0.3*tramo(t,3.9,4.2) - 0.3*tramo(t,5.5,5.9)                          // entrecerrados al frotarse
    + tramo(t,7.0,7.1) - tramo(t,7.12,7.3)                                 // un parpadeo
```

Lo mismo se usa para el desenfoque de los ojos, la cámara de la cinemática, los fundidos y la caída de espaldas.

---

## 2. La «cámara viva» (`src/camara.rs`)

Es el estilo de cámara de todo el juego: una cámara **en mano y procedural**. Fue lo que gustó en el giro al cruzar la
puerta y en el susto del robot. Le suma tres capas a la cámara rígida.

### 2.1 Las tres capas

| Capa | Cómo | Cuánto |
|---|---|---|
| **Respiración** | `sin(1.05·t)` | alto del ojo ±5 mm y cabeceo ±0,14° |
| **Mano** (deriva orgánica) | `ruido(t, semilla)` = `0.52·sin(0.91t+s) + 0.30·sin(2.27t+1.7s) + 0.18·sin(5.13t+3.3s)` | yaw 0,32°, pitch 0,28°, roll 0,5°, corrimiento 4 mm |
| **Paso** | atada a la fase del caminar | roll `0.85·sin(paso)`, yaw `0.45·cos(paso/2)`, por `min(vel/4, 1.3)` |

El «ruido» de la mano son tres senos de frecuencias que no cuadran entre sí (0,91, 2,27 y 5,13). Funciona como un
Perlin 1D barato y **nunca se repite igual**.

### 2.2 El golpe
`golpe(e, fuerza, hz)` es un sacudón que se apaga solo:
- dura `0.35 + 0.9·fuerza` segundos;
- la envolvente es `(1 − e/dur)²·fuerza`;
- yaw, pitch y roll tiemblan con amplitudes 1,5°, 1,9° y 2,4° y frecuencias `hz`, `1.3·hz` y `0.8·hz`, desfasadas,
  así no tiemblan juntos;
- el ojo baja 4 cm.

| Evento | Fuerza | Hz |
|---|---|---|
| Susto del robot | 1,15 | 7,5 |
| Caída de espaldas | 0,8 | 6 |
| Portazo de la puerta de metal | 1,0 | 9 |

Se dispara con `self.sacudir(fuerza, hz)`.

### 2.3 Cuánta cámara en mano según el momento
| Momento | Nivel |
|---|---|
| menú, imagen apagada | 0 |
| cruce del portal | 0 (tiene su propia cámara) |
| mirar algo de cerca | 0,22 |
| cinemática | 0,42 |
| charla | 0,5 |
| jugando | 1 |

### 2.4 El caminar
- La fase del paso avanza `dt·v·2.2` (v = 4 m/s, ×1,7 corriendo).
- El ojo baja `0.035·sin(2·paso)` m: una bajada por cada pisada.
- Cada vez que la fase cruza un múltiplo de π suena un paso. Se alternan dos sonidos (pasto, piso o vidrio según dónde
  estés), con el tono al azar entre 0,94 y 1,06.

---

## 3. Cinemáticas guionadas

### 3.1 Despertar (18,8 s; `cine_camara`, `cine_tom`, `parpado`, `cine_borroso`, `cine_manos`)
**Toma 1 (0–8 s), tercera persona:**
- la cámara se desliza de costado a la cama y después se acerca a la cara (dos `tramo`);
- Tom duerme en una lámina 2.5D de 4 cuadros, entrecortada como stop-motion;
- el ciclo de respiración dura 3,45 s: suelta el aire 1,4 s, inspira 0,55 s, se queda lleno 0,9 s y suelta 0,6 s;
- termina con un fundido a negro.

**Toma 2, primera persona acostado:**
- La cámara está **ladeada 90°** y se endereza con `90·(1 − suave(1.15·a))` al sentarse.
- Párpados: un primer intento a medias, se cierran, se abren, se entrecierran al frotarse y parpadea.
- Desenfoque del shader: se aclara de a poco, vuelve un poco al frotarse y se va.
- Las dos manos se frotan los ojos (atlas de 2×2):
  - suben en 0,45 s;
  - frotan alternando 2 cuadros cada 0,2 s, más un círculo chiquito (`cos/sin(9.5·t)`, 1,4 % de la pantalla);
  - bajan abiertas.
- La cabeza acompaña las manos: yaw `1.5°·sin(9t)` y pitch −3°.
- Se sienta y se para con dos `tramo` encadenados (7,4–9,2 s y 9,2–10,8 s).

### 3.2 La charla con Dippy (`charla_paso`)
- **Respirar** (el botón de los pulmones):
  - `respiro(t) = tramo(0, 2.6) − 0.7·tramo(3.6, 5.6)`;
  - la cámara mira 22° arriba y el campo visual baja 8°;
  - la imagen brilla un 16 % más.
- **Gestos de Tom** en primera persona, con la cabeza:

  | Gesto | Cómo |
  |---|---|
  | asiente | `−5°·max(0, sin 9t)` |
  | niega | `9°·sin(13t)`, que se apaga en 1,4 s |
  | mira alrededor | una onda entera de ±22° |
  | se mira las manos | −28° |
  | se encoge de hombros | un roll chico |

- **El susto y la caída de espaldas:**
  - el ojo baja de 1,7 a 0,58 m con `u²` (acelera como la gravedad) y va hacia atrás con `√u`;
  - roll de 7°;
  - temblor `2.2·sin(61t)` y `2.8·cos(47t)` que se apaga en 0,5 s;
  - más dos golpes de cámara.
- Queda sentado con una respiración mínima; se levanta con un `tramo` de 1,5 s.
- La cámara sigue a Dippy con un seguimiento exponencial: lento (k = 2,2) en una línea, rápido (k = 7) en el susto y
  3,2 en el resto.

### 3.3 Cruzar el portal (capítulo 3, `c3_cruce_paso`)
1. Entra un paso (`sale` en 0,9 s).
2. Gira 180° con `curva` en 2 s, con 6° de más en el medio (la inercia).
3. Retrocede con `curva` en 2,5 s, bamboleando el paso: `|sin(8·atrás)|·4 cm`.
4. Se inclina al girar (roll −5°) y cabecea un poco.
5. Mientras la puerta arde, tiembla: `0.35·sin(31t)` y `cos(27t)`.
6. Antes del negro mira para abajo (`curva`, −34°) y la imagen se funde a negro.
7. **Corte a tercera persona:**
   - la cámara baja, a −0,28 m del piso, en contrapicado;
   - campo visual de 52°;
   - barras de cine del 11 % del alto;
   - la cámara se acerca despacio y sube cuando Tom mira arriba.
8. Dippy le da una vuelta a Tom: `curva` de 2,8 s, mirando la tangente, subiendo 12 cm en el medio (un arco).
9. Una partícula enorme pasa por la cámara (4 cuadros, 0,14 s) y **se prende el domo de neuronas**.

### 3.4 El menú
- 5 tomas de 7,5 s cada una: la cámara va de un punto a otro mirando un objetivo fijo.
- Fundido a negro en el 6 % de cada punta de la toma.
- El título entra creciendo un 6 % y flota ±4 px con `sin(1.1t)`.

---

## 4. Dippy: un robot procedural con resortes (`dippy_animar`, `decor.rs`)

La pose tiene estas partes:
- los brazos (hacia adelante y al costado), el giro de cada brazo y los codos;
- el cuerpo (2 ángulos) y la cabeza (3 ángulos);
- `estira` (estirar y aplastar) y `sube`.

### 4.1 La base: flotar
- Cada parte se mueve con su propio seno, de frecuencias 1,3, 1,1, 1,05, 0,9, 0,7 y 0,43, desfasadas. Así los dos
  brazos nunca se mueven igual.
- Sube y baja 7 cm (`sin 1.8t`) y además dibuja **un ocho**: x `0.05·sin(0.9t)`, y `0.035·sin(1.8t)`. Flota en
  arcos, no sólo arriba y abajo.
- **Estirar y aplastar**, sincronizado con el flotar: `estira += 0.035·|cos 1.8t| − 0.05·max(0, −sin 1.8t)²`. Se
  estira al subir rápido y se aplasta abajo al frenar.
- El volumen se conserva: alto `×(1 + s)` y ancho `÷√(1 + s)`. La cabeza se deforma la mitad.

### 4.2 Gestos por línea del guion
| Línea | Gesto |
|---|---|
| ríe | manos a la panza, el cuerpo rebota con `sin 14t` |
| se asusta | manos a la cara, el cuerpo va para atrás |
| saluda | el brazo arriba, el antebrazo de lado a lado (`78° + 30°·sin 8t`) |
| señala | el brazo derecho estirado, el codo casi recto |
| se agarra la cabeza | los dos brazos a 140° y los codos a 118° |
| «vivito y coleando» | saca músculo con los dos codos alternados |
| piensa | la mano en el mentón |
| «ni idea» | las palmas arriba, y después señala el domo |

### 4.3 Hablar
- `boca` es la amplitud de su voz en ese momento.
- El brazo derecho acompaña la voz: `+18° + 25°·boca`.
- Se estira con la voz y asiente con las sílabas fuertes (cabeza `+8°·boca`).
- La cara abre la boca según la amplitud: a medias si `boca > 0.18` y abierta si `boca > 0.5`. Es una sincronía de
  labios por volumen.

### 4.4 La acción secundaria
Cada 5,5 s, cuando está quieto, hace algo sin que nadie se lo pida. Lo elige con un hash pseudoazar:

| Gesto | Cómo |
|---|---|
| mira a un costado | 38° |
| salta | se aplasta 0,18 s (anticipación), se estira y sube 16 cm |
| se estira | los brazos arriba |

### 4.5 La anticipación automática
Si la pose nueva difiere mucho de la anterior (más de 40 sumando los grados de todas las partes), primero **empuja la
velocidad para el otro lado** y lo aplasta:
- brazos: `−2.2 × la diferencia`;
- cuerpo: `−1.6 ×`;
- estirón: `−1.6`.

Así hace la anticipación solo: va un poco al revés, el resorte lo lleva y se pasa.

### 4.6 Los resortes de segundo orden
Cada parte se mueve así:

```
v += (ω²·(objetivo − x) − 2ζω·v)·h
x += v·h
```

Usa sub-pasos de 1/60 s (hasta 4 por cuadro). ω es la rapidez de la parte y ζ cuánto rebota: menos ζ, más rebote.

| Parte | ω | ζ | Cómo se siente |
|---|---|---|---|
| brazos | 13 | 0,42 | rápidos y elásticos |
| cuerpo | 8 | 0,5 | llega primero |
| cabeza | 6,5 | 0,48 | **atrasada** (seguimiento) |
| estirón | 17 | 0,28 | tiembla al asentarse |
| sube | 11 | 0,45 | |
| giro del brazo | 9 | 0,6 | |
| codos | 10 | 0,5 | entre 0 y 150°: si el resorte se pasa, el codo **se traba** como uno de verdad |

Como cada parte llega a su tiempo, hay **acción superpuesta** sin programarla aparte.

### 4.7 La cara en pixel art (`Cara::cuadro`, `caras_pixel.py`)
- Es un atlas de 8×4 cuadros de 48×36 píxeles, agrandados con píxeles duros.
- **Parpadea cada 3,4 s**: medio cerrado 0,05 s, cerrado 0,06 s y medio 0,05 s.
- Cada expresión alterna 2 cuadros a su propio ritmo:

  | Expresión | Cambia cada |
  |---|---|
  | feliz | 0,28 s |
  | risa | 0,13 s |
  | confundida | 0,42 s (el «?» sube y baja) |
  | piensa | 0,9 s |
  | triste | 0,7 s |
  | corazones | 0,3 s |

- Al prenderse pasa 4 cuadros de 0,16 s: una raya, la raya que se abre, los ojos y «hola».

### 4.8 Seguirte
- **Con histéresis:** sale a buscarte si te alejás más de 7 m y se queda cuando está a menos de 2,6 m. Así no titubea.
- Vuela con un seguimiento exponencial (k = 1,6).
- Al volar se inclina hasta 12°, con los brazos 25° atrás y los codos más rectos.
- Al alcanzarte saluda 1,8 s con cara feliz.
- Cada 6,5 s pone otra cara por 1,6 s: feliz, piensa, guiño o corazones.

---

## 5. Personajes 2.5D por cuadros: Tom

El estilo es el de los videos de Vick Vacilo: una persona realista recortada dentro del mundo 3D, con pocos cuadros
y entrecortada.

### 5.1 Cómo se arman los cuadros (`tom_hoja.py`, `tom_rasca.py`)
1. **Una sola imagen de IA con todos los cuadros** (hoja de 4 columnas y 1 o 2 filas, fondo verde). Al salir de la
   misma imagen, la cara, la ropa y la luz son iguales en todos.
2. Se saca el verde, con un borde suave y sin el reflejo verde en la piel.
3. **Se alinea cada cuadro con el primero** (la IA los corre unos píxeles) y se recortan todos con **la misma caja**.
4. Se alinean por los pies, así Tom no salta al cambiar de cuadro.
5. Se pixelan y se arma el atlas.

### 5.2 Dónde se usan
- **Tom acostado:** una lámina fija en la cama, la respiración de 3,45 s.
- **Tom en el capítulo 3:** un cartel que gira sobre su eje vertical para mirar siempre a la cámara.
  - Su guion de cuadros (`tom_cuadro`):

    | Tiempo | Qué hace |
    |---|---|
    | 0–1 s | quieto |
    | 1–1,3 s | levanta la mano |
    | 1,3–3,3 s | se rasca, 2 cuadros alternados cada 0,27 s |
    | 3,3–3,7 s | mira al frente |
    | 3,7–4,9 s | mira a la izquierda |
    | 4,9–6,2 s | mira a la derecha |
    | después | vuelve al frente y, cuando se prende el domo, mira arriba |

  - Respira con escala: ancho `1 − 0.3r` y alto `1 + r`, con `r = 0.008·sin(1.7t)`.
- **La pistola tirada** gira 95°/s: un **falso 3D** que escala el cartel en x por `cos(ángulo)`, con un mínimo de 0,08
  para que no desaparezca de canto. Flota ±8 cm.

---

## 6. Las manos en primera persona (sprites 2.5D en la pantalla)

### 6.1 La mano de siempre (`mano_una`)
- **7 poses de fotos de IA**, pedidas con guías de silueta hechas por código (`guias_mano.py`):
  - los dedos van desfasados: el índice adelante y el meñique atrás (acción superpuesta);
  - las poses se juntan cerca de los extremos (entrada y salida suaves).
- **Loop de 12 cuadros** con su duración cada uno: abierta 0,7 s, cada cuadro intermedio entre 0,07 y 0,09 s y el
  puño 0,42 s. La vuelta usa las mismas poses al revés. Las pausas en los extremos son el ease-in/out hecho con
  **tiempos de cuadro**.
- Las capas de movimiento:

  | Capa | Cómo |
  |---|---|
  | vaivén | dos senos lentos (0,9 y 0,37) de costado y uno (1,3) vertical |
  | **balanceo en U al caminar** (como Quake) | x `a·sin(paso)·0.7`, y `a·|cos(paso)|`, con `a = min(vel/4, 1.3)·3.5 %` del alto |
  | **inercia al girar** | se corre `−giro·0.0007`, con tope ±7 % |
  | giro | `2.2°·sin(0.9t)` alrededor de la muñeca (abajo a la derecha, fuera de la pantalla) |
  | entrada | sube desde abajo en 1,1 s al terminar la cinemática |

- **Una sola paleta de 32 colores para todos los cuadros**: así no titila al animarse (`mano_pixel.py`).
- Las posiciones se redondean al píxel.

### 6.2 La mano que sostiene el cuadro (`mano_cuadro`)
- Tiene las mismas capas que la mano de siempre.
- Cada 5,2 s inclina el cuadro a un lado, al otro y vuelve. La curva es suave, pero **se toma a saltos de 1/8 s**
  (`floor(t·8)/8`), así se ve como un sprite de 8 poses por segundo.
- La selfie va en el hueco: sus cuatro esquinas se midieron en la imagen, donde estaba pintado de magenta.

### 6.3 La pistola (`c3_pistola`, `arma_video.py`)
- **Quieta:** apunta a la mira, se mece al caminar y al girar, y respira.
- **Sacarla y guardarla:**
  - lo que hay baja en 0,3 s (`u²`, acelera);
  - lo nuevo sube en 0,45 s con `rebota`;
  - gira hasta 24° alrededor de la muñeca.
- **Gestos de reposo:** cada 10 a 15 s hace uno de tres, al azar y sin repetir el último:
  - la gira en el dedo;
  - la mira de costado;
  - la mira de un lado y del otro.
- **Los gestos salen de videos de IA**, convertidos a cuadros con `arma_video.py`:
  1. se sacan los cuadros a 8–12 por segundo;
  2. se recortan las puntas quietas (se deja un cuadro);
  3. se saca el verde;
  4. todos se recortan con **la caja que une a todos**, así no saltan;
  5. **la caja se guarda respecto del cuadro 0** (la pose de sostenerla): el gesto arranca justo donde está la mano
     quieta, sin «pop».

  En el juego se pasan a 12 cuadros por segundo.

### 6.4 Empujar la puerta
La mano entra en 0,3 s (`sale`), empuja (`curva`, 0,45 s, se achica un 16 %: se aleja) y vuelve.

---

## 7. Partículas (`cap3.rs`)

- Son carteles del motor de dos tipos: `EF_PART_ALFA` (transparencia normal) y `EF_PART_SUMA` (aditiva, para que
  brillen).
- Usan un atlas de 2×2 con píxeles duros: chispa, polvo, baldosa y lengua de fuego.
- Cada partícula tiene posición, velocidad, vida, tamaño y color de inicio y de fin, gravedad y roce.
- La física de cada cuadro es `v.y −= grav·dt`, `v *= (1 − roce·dt)` y `p += v·dt`.
- El tope es de **1400**: si se pasa, se borran las más viejas.
- **Vida en escalones:** el color y el tamaño cambian en 4 saltos (`floor(4u)/4`), no de forma continua. Es lo que la
  hace ver pixel art. La excepción es el polvo que cae, que se funde suave.
- **Emisores con tasa fraccionaria:** `n = tasa·dt + azar`, así 9 partículas por segundo a 60 fps salen parejas.

| Efecto | Cómo |
|---|---|
| chispas del portal | nacen en las celdas del borde y corren **a lo largo del borde** (la tangente) y hacia el centro; algunas saltan hacia el jugador. Salen 480/s mientras se abre y 110/s después. Colores: blanco 50 %, rosa, cian y violeta |
| camino de baldosas | se prende una fila cada 0,09 s; cada baldosa larga 4 partículas que suben. Suena una campanita cada 4 filas, cada vez más aguda |
| pisadas | la baldosa brilla (se apaga con `e^(−1.6t)`) y suelta 7 motas cian que caen a la nada |
| aura de la pistola | 9 por segundo, más un resplandor que late (`0.8 + 0.2·sin 3t`) |
| polvo que se vuelve cian | 16 por segundo; nace gris, se vuelve cian y brilla al bajar |
| motas del vacío | 44 motas metidas en un cubo de 16 m que **se repite alrededor de la cámara** (con módulo): un campo infinito gratis |
| burbujas del domo | suben en un ciclo de 7,5 m meciéndose; nacen creciendo (0,6 s) y se apagan achicándose (0,8 s) |

---

## 8. El fuego del DOOM de PSX (la puerta que arde)

1. La puerta es una grilla de **32 × 54 celdas**.
2. Cada celda se prende a su tiempo: `C_QUEMA + 1.55·(h/5.4)^0.85 + 0.35·(umbral − 0.6)`. Arde de abajo hacia arriba
   con el borde desparejo del ruido.
3. A **30 Hz**, las celdas que arden ponen calor (hasta 36).
4. **La propagación** es la del DOOM de PSX: de abajo hacia arriba, cada celda **copia su calor a la de arriba, corrida
   0 a 2 celdas** (el viento), y se enfría 0 o 1. Así se forman **lenguas enteras**, no un granulado.
5. **La paleta** va del negro a los rojos, naranjas, amarillo y blanco. Cada celda es una partícula aditiva y su
   transparencia depende del calor.
6. **Lo quemado se carboniza** a negro de golpe, sin medias tintas. Si se fundiera suave, las celdas encimadas dejaban
   ver la grilla.
7. Encima salen:
   - llamas: 190 por segundo;
   - chispas: 70 por segundo;
   - **cenizas**: 95 por segundo y después 30. Son copos grises que caen despacio meciéndose a la nada.

---

## 9. El portal: disolución por umbral

1. El cuadrado negro está partido en las mismas 32×54 celdas. Cada una tiene un **umbral**:
   `distancia elíptica al centro·0.85 + ruido de valor (2 octavas)·0.5`.
2. El avance es `1.08·curva(t/2.6)`.
3. Una celda sigue negra mientras `umbral − avance > 0.085`.
4. **En la franja del borde (0 a 0,085)**:
   - el filo es blanco, después rosa y después violeta;
   - titila con `0.85 + 0.15·sin(23t + posición)`;
   - tiene un **halo iridiscente** que pasa de rosa a cian a lo largo del borde y con el tiempo.

Es el clásico shader de *dissolve*, pero hecho con celdas de partículas: anda en GLES2 sin un shader nuevo.

---

## 10. Ondas que se prenden

| Qué | Cómo |
|---|---|
| **red de neuronas** | los grupos están ordenados por distancia a donde aparece Tom, y el grupo `g` se prende a los `0.42·g` s: una **onda** que se aleja. Al prenderse **titila** 0,35 s (los cuadros en que `floor(e·26) % 3 == 1` bajan al 15 %), después baja al 65 % y respira (`0.08·sin`). El brillo va en 10 escalones de material, así no se crea ningún material nuevo por cuadro |
| **pulsos** | 70 pulsos recorren las líneas a 3–8 unidades/s, cada uno con una cabeza y 2 de estela (transparencia 1, 0,55 y 0,25). Al llegar, **el soma brilla** y se apaga con `e^(−3t)` |
| **tubos del techo** | cada tubo tiene su tabla de parpadeo (3 patrones, como un fluorescente que arranca) y se prenden de a uno cada 0,42 s desde la puerta; después se asientan con un `tramo` de 0,8 a 1,15 s |
| luz en triángulo | parpadea 0,35 s y queda prendida |
| domo de neuronas | 6 escalones de brillo |

---

## 11. Objetos mecánicos

- **La puerta de metal:**
  - se abre pesada: `0.62·sale((t − 0.45)/3)`, hasta 100° en su bisagra;
  - se cierra **de golpe**: `0.62·(1 − u²)` en 0,32 s (ease-in, acelera hasta pegar);
  - después hace **un traqueteo**: `0.025·e^(−9t)·|sin 40t|`;
  - y con el golpe vienen la cámara (fuerza 1, 9 Hz) y el sonido en el mismo cuadro.
- **La tele que flota:**
  - sube y baja 7 cm (`sin 1.25t`);
  - gira 2,5° (`sin 0.62t`) y se ladea 1,5° (`sin 0.9t`);
  - el cartel NO SIGNAL rebota con ondas triangulares de 0,11 y 0,135 por segundo. Como no cuadran, el recorrido no se
    repite.
- **Los molinos:** cada rotor gira a su velocidad, con su fase.

---

## 12. Interfaz

| Pieza | Cómo |
|---|---|
| **máquina de escribir** | 40 letras por segundo (0,025 s). Pausas: `. ? ! …` 0,24 s y `, :` 0,1 s. Los renglones se cortan con la frase entera, así las palabras no saltan de renglón mientras se escriben |
| **objetivo** | la etiqueta aparece en 0,45 s, la raya crece de derecha a izquierda (0,55 s) y el texto entra deslizándose 46 px (`sale`). Al cumplirse se **tacha** (0,45 s) y se va deslizándose y apagándose |
| **botón de los pulmones** | entra con `rebota` (0,55 s), **respira** cada 3,2 s (+4,5 %, fundido entre los pulmones quietos y con aura) y suelta **una onda** que crece 1,5 veces y se apaga al cuadrado: invita a tocarlo. El botón de la mano hace lo mismo cada 1,6 s |
| **el cuadro de la barra** (al agarrar la pistola) | **se reconstruye**: 40 píxeles del marco salen desparramados y llegan volando, cada uno a su tiempo (de 0,08 a 0,63 s) con una chispa; después brilla cian (0,7–0,85 s) y vuelve a blanco a los 1,6 s |
| la barra | se despliega con `rebota` en 0,32 s y se cierra con `sale` en 0,22 s: **sale más rápido de lo que entra** |
| botones | quedan apretados 0,22 s |

---

## 13. Efectos de pantalla (shader `FS_FINAL`, `pantalla.rs`)

- **El apagón de tele vieja** (al tocar la puerta negra):
  1. de 0 a 0,6 la imagen se aplasta en vertical hasta **una raya** (alto × 0,004);
  2. de 0,6 a 1 se aplasta en horizontal hasta **un punto** (ancho × 0,002);
  3. se blanquea hasta un 85 % y se apaga a negro.

  Al volver hace lo mismo al revés.
- **La interferencia** al acercarse a la puerta negra crece con `tramo(−d, −34, −3)^1.6`:
  - 30 bandas que se corren de costado y cambian 14 veces por segundo;
  - ondulación y saltos verticales;
  - aberración cromática;
  - ruido, rayas oscuras y los canales de color cambiados.
- **El desenfoque** al abrir los ojos promedia 8 direcciones a 2 distancias.
- **El temblor PS1**: los vértices se pegan a una grilla de 320 líneas, el color va a 15 bits con tramado Bayer y hay
  grano que cambia en cada cuadro. Es una «animación» constante del look.

---

## 14. El sonido, en el mismo cuadro

- Cada golpe visual tiene su sonido en el mismo instante. `cruza(a)` detecta cuándo el tiempo pasa una marca.
- Los pasos van atados a la fase del paso.
- La boca de Dippy sigue la amplitud de su voz.
- La campanita del camino sube de tono fila por fila.
- La voz de Dippy es un TTS de formantes propio (`robot_voz.rs`). Las duraciones se multiplican por 0,75 en español y
  en inglés y por 0,95 en portugués: medido con un reconocedor de voz, el portugués se entiende peor si se apura más.

---

## 15. Cómo se revisa

Con `examples/foto.rs` se sacan fotos en tiempos exactos. Tiene un modo por cada parte:
- `CAP3`, `SOLO_PORTAL`, `SOLO_CRUCE`, `SOLO_ARMA`, `CAMINAR`, `CHARLA` y `MANO` para cada escena;
- `BENCH3` para medir los ms por cuadro.

Después se arman hojas de contacto y videos con ffmpeg. Como todo es una función del tiempo, se puede mirar cuadro
por cuadro cualquier momento.

---

## 16. Las reglas que salieron de las correcciones

1. **Nada lineal:** todo pasa por una curva. Los giros de cámara llevan un poco de rebote (`curva`).
2. **Nunca dos veces igual:**
   - senos de frecuencias que no cuadran;
   - gestos al azar que no repiten el último;
   - el rascarse la cabeza no se repite: se rasca y **mira a los lados**, y el entorno se prende de a poco.
3. **Los cuadros de IA, anclados:** el cuadro 0 es la pose quieta y todos usan la misma caja, así no hay saltos.
4. **Una sola paleta** para todos los cuadros de un sprite, así no titila.
5. **El look de pixel art también se anima:** las partículas en 4 escalones, las posiciones redondeadas al píxel, las
   texturas con píxeles duros y algunas curvas tomadas a saltos (8 o 12 por segundo).
6. **Barato para el Moto G1:**
   - los materiales en escalones en vez de crear uno por cuadro;
   - las motas que se repiten alrededor de la cámara;
   - el tope de partículas;
   - el fuego a 30 Hz.

### Dónde aparece cada uno de los 12 principios de la animación
| Principio | En Domo Aero |
|---|---|
| estirar y aplastar | el flotar y los saltitos de Dippy, con el volumen parejo |
| anticipación | Dippy va para el otro lado antes de un cambio grande; la pistola baja antes de subir lo nuevo |
| puesta en escena | barras de cine, contrapicado, desenfoque del fondo al mirar algo de cerca |
| pose a pose / directo | la mano y Tom son pose a pose; el fuego, las chispas y las cenizas son directo |
| seguimiento y acción superpuesta | resortes con distinta ω, la cabeza atrasada, los codos que se arrastran |
| entrar y salir suave | `suave`, `curva`, las pausas largas de la mano en los extremos |
| arcos | el ocho de Dippy, su vuelta alrededor de Tom, el balanceo en U de la mano |
| acción secundaria | Dippy mira, salta o se estira; Tom respira; la cámara respira |
| tiempo | el portazo en 0,32 s contra la puerta que se abre en 3 s; los cuadros de la mano de 0,07 s contra 0,7 s |
| exageración | el susto con golpe de cámara de 1,15; la caída con temblor |
| dibujo sólido | Tom alineado por los pies; el codo que no se dobla para atrás |
| atractivo | las caras de Dippy, cada brazo con su ritmo, nada simétrico |
