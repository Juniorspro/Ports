# Animación y movimiento orgánico: la guía completa

> De la intención al cuadro. Cómo hacer que algo se mueva con peso, con vida y con intención, en vez de deslizarse
> como un robot o "flotar" como un video generado. Sirve para personajes, criaturas, cámaras, interfaz, efectos y
> movimiento procedural en código (Whisk3D, three.js, el motor de JXMod, los videos).

---

## Índice

0. [Lo que ya tenemos (inventario de los repos)](#0-lo-que-ya-tenemos)
1. [Por qué algo se ve robótico (o "hecho por IA")](#1-por-qué-algo-se-ve-robótico)
2. [Tiempo y espaciado: el corazón de todo](#2-tiempo-y-espaciado)
3. [Los 12 principios, con números](#3-los-12-principios-con-números)
4. [Curvas: leer y escribir el movimiento](#4-curvas)
5. [Movimiento procedural: resortes, suavizado, ruido y cadenas](#5-movimiento-procedural)
6. [Locomoción: caminar, correr, girar, frenar (bípedos y cuadrúpedos)](#6-locomoción)
7. [Actuación: poses, peso, miradas, parpadeo, respiración, habla](#7-actuación)
8. [Golpes, peleas y sensación de juego](#8-golpes-peleas-y-sensación-de-juego)
9. [Cámara](#9-cámara)
10. [Interfaz y motion design](#10-interfaz-y-motion-design)
11. [Naturaleza y elementos secundarios: viento, agua, tela, pelo, partículas](#11-naturaleza-y-elementos-secundarios)
12. [Variación: que nada se repita igual](#12-variación)
13. [El método profesional: de la referencia al pulido](#13-el-método-profesional)
14. [Técnica: rotaciones, mezclas, capas, IK, retargeting, sprites](#14-técnica)
15. [En Whisk3D, concretamente](#15-en-whisk3d)
16. [Recetario: tiempos listos para usar](#16-recetario)
17. [Detector de "slop": la lista negra](#17-detector-de-slop)
18. [Glosario](#18-glosario)
19. [Bibliografía y fuentes reales](#19-bibliografía)

Convenciones: los tiempos van en **cuadros a 24 fps** (el estándar del cine y de casi todos los libros) y en
**milisegundos**. Para pasar a 60 fps: `cuadros60 = cuadros24 × 2,5`. Un cuadro a 24 fps son 41,7 ms; a 30 fps,
33,3 ms; a 60 fps, 16,7 ms.

---

## 0. Lo que ya tenemos

Antes de inventar, esto es lo que ya existe y funciona en los proyectos. Esta guía lo junta, lo ordena y lo
completa.

### En `Ports` (rama `claude/ports-continuation-dm754a`)

| Qué | Dónde | Lo útil |
|---|---|---|
| Skill **animador** | `.claude/skills/animador/SKILL.md` | Los 12 principios aplicados, capas de movimiento (base + respiración + peso + reacción + seguimiento), crossfades de 150–250 ms, inactividad cada 6–15 s, recompensas en tres tiempos, revisión a ×0,25. |
| Skill **game-vfx** | `.claude/skills/game-vfx/SKILL.md` | Efectos por ciclo de vida (`idle → charging → casting → impact → dissipating`), una capa dominante, el golpe visual sincronizado con el sonido, presupuestos de partículas y fallback de movimiento reducido. |
| Skill **perfeccionista** | `.claude/skills/perfeccionista/SKILL.md` | La revisión obligatoria con capturas antes de entregar. |
| **JXMod** (motor en Rust) | `porteos/jxmod/motor/` | Personajes con 56 huesos (en OpenGL ES 2 la piel se deforma en la CPU), posturas de GMod (`male_anims`), ragdolls, ejecuciones de BSMod, peleas de JBuddys con brazos, piernas y torso animados, efectos de pelea estilo anime con formas dibujadas. |
| **JBuddys** | `porteos/jbuddys/` | Vick 2.5D: láminas de fotos que miran a la cámara (8 giros × 5 alturas), caminata en 8 direcciones y 9 animaciones (hablar, saludar, correr, patear y 5 bailes). Interfaz viva: barras de vida anime, nombre con pincelazo, botones que se mecen. |
| **Cortos (TikTok)** | `porteos/jxmod/pruebas/EFECTOS.md` | La deformación procedural *encima* de la animación (`CO.pose`, `CO.deformar` en `poseExtra`), y la velocidad que llega a la animación para que elija sola caminar o correr (`CO.mueve`). |

### En `te-quiero-mucho`

| Qué | Dónde | Lo útil |
|---|---|---|
| **48 minis 3D** | `minis/modelos3d/` (rama `ccr-5c70e5b1-5dae2l`) | 9 clips por personaje (`correr`, `patear`, `saludar`, 5 bailes, `hablar`). Retargeting copiando rotaciones **en espacio mundo** y escalando el desplazamiento de la cadera por la altura (`retarget.mjs`). Cara de dos piezas (ojos cerrados / boca abierta) que se prende y apaga por escala: parpadea cada 2–3 s, habla, canta en los bailes y jadea al correr. Objetos sin esqueleto animados por código (giro, rebote, meneo, salto, twist). |
| **Montaje pintado** | `tiktok/memes/ESTILO_PINTADO.md` (rama `ccr-08a4bfdf-gctizd`) | Cortes cada 0,4 s **en el golpe** de la música (150 BPM = 12 cuadros a 30 fps), un elemento que se mueve en cada toma, tomas de 0,4–0,8 s, actuación con `animar(t, {mirar, boca, cejas, cabeceo, giro, ladeo, brazos, codos, adelante, sentado})`, línea de tinta que "hierve" cambiando cada 3 cuadros, cámaras en el sistema del personaje (`rel(P, x, y, z)`). |
| **HABILIDADES.md** | misma rama | Contadores animados, alineación palabra por palabra (`alinear.py`) para que textos y animaciones caigan justo en la voz. |

### En Whisk3D (el editor)

Línea de tiempo con dope sheet y editor de curvas; interpolación constante, lineal o Bezier; manijas libre,
alineada, vector, automática y auto limitada; **modificadores de curva** (Ciclos, Ruido, Escalonado, Suavizado);
Auto Key; motion trail; esqueletos con Pose Mode, tiras tipo NLA en las cinemáticas y animación de vértices;
desde Lua, `animClip`, `animTransition`, `animLayer` (16 capas con peso y modo), `bonePoint` y `animate`; física
propia con ragdolls, IK de dos huesos y FABRIK. Detalle en la [sección 15](#15-en-whisk3d).

---

## 1. Por qué algo se ve robótico

Lo robótico y lo "slop" tienen síntomas concretos. Si reconocés el síntoma, sabés qué arreglar.

| Síntoma | Por qué pasa | Arreglo |
|---|---|---|
| Todo se mueve a velocidad constante | Interpolación lineal entre claves | Espaciado con aceleración: arranque y frenado. Lineal solo para máquinas, cintas y ciclos ya armados. |
| Todas las partes llegan a la vez | Todas las claves en el mismo cuadro | **Desfasar**: la cadera primero, el torso 1–2 cuadros después, la cabeza 1–2 más, las manos y lo que cuelga al final. |
| Pose simétrica, brazos iguales | Copiar de un lado al otro | Asimetría: un hombro más alto, el peso en una pierna, una mano distinta de la otra. Pensar en "contrapposto". |
| Se desliza sin peso | El cuerpo no baja al recibir el peso ni se carga para empujar | Hundir la cadera en el apoyo, anticipar, y que la velocidad venga de un empuje visible. |
| Se ve "flotante" | Curvas demasiado suaves (todo `ease-in-out`), sin impactos | Contrastar: rápido contra lento, duro contra suave. Los impactos frenan en 1–2 cuadros, no "aterrizan" en curva. |
| Tiembla todo el tiempo sin causa | Ruido sumado "para que parezca vivo" | El ruido va donde hay una causa (respiración, cansancio, frío, mano sosteniendo peso) y con amplitud chica. |
| Repite exactamente igual | Un solo clip en loop | Variantes, azar en rangos, no repetir dos veces seguidas, desfasar a los personajes ([sección 12](#12-variación)). |
| Gira raro, da vueltas de más | Interpolar ángulos de Euler | Cuaterniones y `slerp`, o curvas Euler sin saltos de 360° ([sección 14](#14-técnica)). |
| Los pies patinan | La distancia del paso no coincide con la velocidad del cuerpo | Largo del paso = velocidad × duración del paso; o IK que clava el pie. |
| Todo dura 300 ms | Un valor por defecto para todo | El tiempo cuenta el peso y la emoción: un mosquito no tarda lo que un elefante. |
| Llega y queda congelado | La pose final sin "moving hold" | Que después de llegar siga un 2–5 % (el cuerpo se asienta, respira, la ropa termina de caer). |
| Mueve la boca con cualquier sonido | Boca abierta por volumen de audio | Bocas por sonido (visemas), cerrar en M/B/P, anticipar 1–2 cuadros ([sección 7.6](#76-habla-y-sincronía-labial)). |
| La cámara se mueve sin motivo | "Ken Burns" automático en todo | Movimiento de cámara motivado (seguir algo, revelar algo, un golpe) o cámara quieta ([sección 9](#9-cámara)). |

La regla de fondo: **el movimiento orgánico es la consecuencia de fuerzas**. Hay masa que tiene que acelerar,
músculos que empujan, cosas que cuelgan y llegan tarde, y una intención (alguien quiere algo). Si animás las
causas, el resultado se ve vivo; si animás solo el resultado (ir de A a B), se ve mecánico.

---

## 2. Tiempo y espaciado

Es lo más importante de la guía. Los principios, las curvas y los resortes son maneras de controlar dos cosas:

- **Tiempo (timing):** cuántos cuadros tarda una acción. Cuenta el **peso** y la **emoción**.
- **Espaciado (spacing):** cuánto se mueve de un cuadro al siguiente. Cuenta la **velocidad** y la **aceleración**.

### 2.1 El espaciado es la aceleración

Mirá dónde está el objeto en cada cuadro. Si las distancias son iguales, la velocidad es constante (robot). Si las
distancias crecen, acelera; si achican, frena.

```
Lineal (constante):    |    |    |    |    |    |
Sale suave (ease out del reposo = acelera):   ||  |   |    |     |      |
Llega suave (frena hacia el final):   |      |     |    |   |  ||
Suave en los dos:      || |   |     |   | ||
Impacto (llega rápido y frena en seco):   |  |   |    |     |      |█
```

En el lenguaje de los animadores de lápiz, la regla de espaciado de Richard Williams: dibujás las claves, y entre
ellas marcás dónde van los intermedios "cargados" hacia una clave (**favoring**). Un intermedio a 1/3 en lugar de a
1/2 ya es un frenado.

### 2.2 El tiempo es el peso

| Lo mismo, distinto peso | Tiempo de una caída de 1 m (física) | Lo que se ve |
|---|---|---|
| Física real | √(2·1/9,81) = 0,45 s ≈ 11 cuadros | La referencia |
| Algo liviano (globo, hoja) | no cae libre: 1–3 s, con deriva | Liviano, con aire |
| Personaje de dibujo pesado | 8–10 cuadros + aplaste de 2–3 en el piso | Más pesado que lo real |

Truco de oficio: lo pesado **tarda en arrancar y tarda en frenar**, pero una vez en marcha va rápido. Lo liviano
cambia de dirección enseguida. Un yunque no "anticipa" mucho; una pluma no frena en seco.

### 2.3 Unos, dos, tres (cuántas veces cambia la imagen)

- **En unos (on 1s):** una pose distinta por cuadro. Suave. Lo normal en 3D y en juegos.
- **En dos (on 2s):** cada pose dura 2 cuadros (12 por segundo a 24 fps). Lo clásico del dibujo animado y el anime.
  Da "carácter", más golpe.
- **En tres (on 3s):** 8 por segundo. Anime de presupuesto, o elección estética (la tinta del montaje pintado
  cambia cada 3 cuadros).
- **Mezclado:** acciones rápidas en unos, lo lento en dos. El anime hace exactamente eso.

En 3D, el modificador **Escalonado** de Whisk3D (o redondear el tiempo en código: `t = floor(t * 12) / 12`) da el
look "en dos" sin rehacer nada. Ojo: la cámara en dos con el personaje en unos marea; se escalonan juntos o la
cámara va en unos.

### 2.4 Holds (pausas) y moving holds

Una pausa total (todo quieto) se ve muerta después de ~6–8 cuadros en 3D. El **moving hold** es una pausa que sigue
moviéndose apenas: entre la pose A y su copia A' hay un 2–5 % de diferencia (asienta el peso, la cabeza se inclina
un poco, la mano termina de caer). Toda pose importante dura lo suficiente para leerse: **mínimo 6–12 cuadros**
(250–500 ms) si el espectador tiene que entenderla.

---

## 3. Los 12 principios, con números

Vienen de *The Illusion of Life* (Frank Thomas y Ollie Johnston, Disney, 1981). Acá van con valores de partida
y los errores típicos.

### 3.1 Estirar y aplastar (squash & stretch)

- Lo que se deforma conserva el **volumen**: si el alto se multiplica por `s`, el ancho y el fondo por `1/√s`.
- Valores: pelota de goma 0,6–1,4 de escala en el impacto; personaje cartoon 0,85–1,15; personaje realista
  0,97–1,03 (en la carne: panza, mejillas, no en los huesos).
- Estirar en la dirección del movimiento cuando va rápido (el estirón es "motion blur dibujado"); aplastar
  **contra** la superficie del impacto, 1–3 cuadros, y volver con un pequeño rebote.
- Error: aplicarlo a todo por igual, o deformar lo rígido (una espada, un casco).

```lua
-- volumen constante: sy es el estirón vertical
local sy = 1.25
local sxz = 1 / math.sqrt(sy)
setScale(obj, sxz, sxz, sy)   -- Whisk3D: Z es arriba
```

### 3.2 Anticipación

- Antes de una acción, un movimiento chico en la dirección **contraria**: agacharse antes de saltar, llevar el
  brazo atrás antes de tirar, abrir los ojos antes de hablar.
- Duración: 15–40 % de la acción. Para un salto de 1 s, la agachada son 6–10 cuadros (250–400 ms).
- En juegos se acorta mucho para que el control responda (ver [8.1](#81-respuesta-contra-anticipación)).
- Cuanto más grande la acción, más grande la anticipación. Una sorpresa no tiene anticipación (por eso sorprende).

### 3.3 Puesta en escena (staging)

- Una idea por vez. Si hay dos cosas importantes, una espera.
- La silueta tiene que leerse en negro: brazos separados del cuerpo, perfil o tres cuartos, nunca de frente plano
  para una acción.
- Lo que no importa se calma (menos movimiento, menos contraste).

### 3.4 Directo o pose a pose

- **Pose a pose:** claves primero, después intermedios. Control de tiempos y de lectura. Para acciones con forma
  (golpes, saltos, actuación).
- **Directo:** cuadro tras cuadro desde el principio. Espontáneo. Para fuego, agua, humo, pelo, caos.
- En 3D se combinan: el cuerpo pose a pose y lo secundario (cola, pelo, tela) simulado o directo.

### 3.5 Continuidad y superposición (follow-through & overlapping action)

- **Follow-through:** cuando el cuerpo frena, lo que cuelga sigue (pelo, orejas, capa, panza) y vuelve.
- **Overlapping:** las partes no llegan juntas. Cada articulación sale y llega con un desfase.
- **Drag y "successive breaking of joints"** (Williams): en un latigazo, el hombro lleva, el codo se arrastra, la
  muñeca se arrastra más; las articulaciones se "rompen" una tras otra.
- Desfase típico entre eslabones: **1–3 cuadros** por articulación a 24 fps. Una cola de 5 segmentos llega 5–15
  cuadros después que la cadera.
- En código: resortes o cadenas con retraso ([sección 5](#5-movimiento-procedural)).

### 3.6 Entrar y salir suave (slow in, slow out)

- Lo que tiene masa acelera y frena. Pero **no todo lleva ease-in-out**:
  - De reposo a movimiento: `ease-in` (acelera).
  - De movimiento a reposo: `ease-out` (frena).
  - Contra algo duro: **sin** frenado (el impacto frena en 0–1 cuadro).
  - Ciclos (caminata, respiración): suaves en los extremos, rápidos en el medio, que es lo que ya hace una seno.

### 3.7 Arcos

- Casi nada vivo se mueve en línea recta: cabeza, manos, pies, cola, la punta de una espada. Revisá la trayectoria
  (motion trail) y que dibuje curvas limpias, sin picos ni zigzag.
- Excepción: lo mecánico, y los golpes muy rápidos (un jab sale casi recto, pero vuelve en arco).
- Un arco "roto" (un cuadro fuera de la curva) se ve como un tirón. Es el error más común en la etapa de pulido.

### 3.8 Acción secundaria

- Apoya a la principal sin competir: parpadear, respirar, rascarse, acomodarse el pelo mientras habla.
- Más chica, desfasada y con otro ritmo que la principal. Si llama más la atención que la principal, sobra.

### 3.9 Tiempo (timing)

Ver la [sección 2](#2-tiempo-y-espaciado). Varía siempre: si todo dura lo mismo, el ojo deja de leer.

### 3.10 Exageración

- En pantalla chica (un celular) se lee menos: exagerá un 20–40 % las poses clave y los remates.
- Se exagera la **idea**, no el ruido: más curvatura en la línea de acción, una anticipación más clara, una
  pausa más larga antes del remate.
- Realismo no es "sin exageración": incluso el realismo de cine exagera un poco los tiempos y las poses.

### 3.11 Dibujo sólido (solid drawing)

- Volumen y peso creíbles: los pies apoyan (sin atravesar el piso), el centro de masa queda sobre el apoyo cuando
  está quieto, nada atraviesa el cuerpo, y la sombra acompaña la altura.
- Evitar el "twinning": brazos o piernas haciendo exactamente lo mismo en espejo.

### 3.12 Atractivo (appeal)

- Formas claras, simplificadas; contraste de formas (curva contra recta), ojos con vida.
- Atractivo no es "lindo": un villano tiene que tener appeal (que se quiera mirar).

---

## 4. Curvas

En 3D el movimiento se escribe con curvas valor/tiempo. Saber leerlas es saber animar.

### 4.1 Leer una curva

- **Pendiente** = velocidad. Pendiente plana = quieto. Pendiente constante = velocidad constante (robot).
- **Curvatura** = aceleración. Una curva que se dobla mucho en un lugar = cambio brusco de velocidad.
- Un pico agudo = impacto o cambio de dirección instantáneo (bien para un rebote, mal para una mano que saluda).
- Un "sobre-pico" pasado el valor final (overshoot) y vuelta = se pasa y se asienta.

### 4.2 Tipos de manija (las de Whisk3D y Blender)

| Manija | Para qué |
|---|---|
| Automática | Arranque rápido; suaviza, pero puede pasarse del valor (overshoot no buscado). |
| Auto limitada | Igual, pero nunca se pasa en los extremos: la buena para empezar el spline. |
| Alineada | Manijas en línea, editables: control fino manteniendo la suavidad. |
| Libre | Quiebra la tangente: impactos, rebotes, cambios de dirección secos. |
| Vector | Apunta a la clave vecina: tramos rectos y esquinas. |

### 4.3 El flujo de trabajo en curvas

1. **Blocking escalonado** (interpolación constante): solo las poses, en sus cuadros. Se juzga el tiempo y la lectura
   sin la "papilla" de la interpolación.
2. **Breakdowns:** las poses intermedias que definen el arco y el espaciado (no son el promedio: son la elección
   de cómo se pasa de una pose a otra).
3. **Spline** (Bezier auto limitada): todo se vuelve continuo. Aparecen los problemas: flotar, pasarse, perder los
   impactos.
4. **Pulido de curvas:** arreglar arcos, desfasar canales (rotación del torso 2 cuadros después de la cadera), poner
   tangentes libres en los impactos, limpiar los pasados de valor no buscados.

### 4.4 Easing en código

Funciones de entrada `t ∈ [0,1]`, salida `[0,1]`. Las fórmulas son las estándar (Robert Penner, 2001).

| Función | Fórmula | Para qué |
|---|---|---|
| `easeInSine` | `1 - cos(t·π/2)` | Arranque muy suave |
| `easeOutSine` | `sin(t·π/2)` | Frenado muy suave |
| `easeInOutSine` | `-(cos(π·t) - 1)/2` | Respirar, flotar, péndulos lentos |
| `easeInQuad` / `easeOutQuad` | `t²` / `1-(1-t)²` | Suave genérico |
| `easeInCubic` | `t³` | Irse, salir de pantalla, caer |
| `easeOutCubic` | `1-(1-t)³` | Llegar (la más usada en interfaz) |
| `easeOutQuint` | `1-(1-t)⁵` | Llegar con mucho impulso inicial, frenado largo |
| `easeInOutCubic` | `t<.5 ? 4t³ : 1-(-2t+2)³/2` | Traslados largos de A a B |
| `easeOutExpo` | `t==1 ? 1 : 1-2^(-10t)` | Entradas enérgicas, zoom de cámara |
| `easeOutBack` | `1 + c3(t-1)³ + c1(t-1)²`, `c1 = 1.70158`, `c3 = c1+1` | Aparecer pasándose un poco (pop) |
| `easeInBack` | `c3·t³ - c1·t²` | Tomar envión antes de irse |
| `easeOutElastic` | `2^(-10t)·sin((10t - 0.75)·2π/3) + 1` | Resortes caricaturescos (con cuidado) |
| `easeOutBounce` | por tramos (rebotes 1, ¾, ⅞…) | Caer y rebotar en el piso |

```lua
-- Whisk3D (Lua): la caja de herramientas mínima
local function outCubic(t) local u = 1 - t; return 1 - u * u * u end
local function inCubic(t) return t * t * t end
local function inOutSine(t) return -(math.cos(math.pi * t) - 1) / 2 end
local function outBack(t, s)            -- s = cuánto se pasa (1.70158 = ~10 %)
  s = s or 1.70158; local u = t - 1
  return 1 + (s + 1) * u * u * u + s * u * u
end
local function lerp(a, b, t) return a + (b - a) * t end
```

```js
// three.js / web: las mismas, más cubic-bezier para igualar CSS
const outCubic = t => 1 - (1 - t) ** 3;
const outBack = (t, s = 1.70158) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
```

**Cuidado con el slop de easing:** poner `easeInOut` a todo es la firma de lo automático. Cada movimiento
merece su curva según de dónde viene y adónde va ([3.6](#36-entrar-y-salir-suave-slow-in-slow-out)).

---

## 5. Movimiento procedural

Cuando el movimiento depende del juego (seguir al jugador, reaccionar a un golpe, colgar de algo que se mueve),
no hay clave que valga: se calcula. Estas son las herramientas que separan lo vivo de lo robótico.

### 5.1 Suavizado exponencial (independiente de los fps)

El error clásico: `x = lerp(x, objetivo, 0.1)` en cada cuadro. Depende de los fps (a 30 fps va la mitad de rápido
que a 60). La forma correcta:

```lua
-- lambda: qué tan rápido llega (4 = tranquilo, 10 = ágil, 25 = casi pegado)
local function damp(actual, objetivo, lambda, dt)
  return actual + (objetivo - actual) * (1 - math.exp(-lambda * dt))
end
```

Sirve para cámaras, miradas, barras de vida, cualquier valor que "persigue" a otro. No se pasa nunca (no tiene
overshoot): es un frenado suave puro.

### 5.2 Resorte críticamente amortiguado (SmoothDamp)

Como el anterior pero con **velocidad** (arranca suave, no de golpe). Es el `SmoothDamp` de Unity, de *Game
Programming Gems 4* ("Critically Damped Ease-In/Ease-Out Smoothing", Thomas Lowe):

```lua
-- tiempo: más o menos cuánto tarda en llegar (s). Devuelve el valor nuevo y la velocidad nueva.
local function smoothDamp(actual, objetivo, vel, tiempo, dt)
  local omega = 2 / tiempo
  local x = omega * dt
  local e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  local cambio = actual - objetivo
  local temp = (vel + omega * cambio) * dt
  vel = (vel - omega * temp) * e
  return objetivo + (cambio + temp) * e, vel
end
```

### 5.3 Dinámica de segundo orden (el resorte con personalidad)

Un resorte con tres perillas que se entienden sin física (formulación popularizada por t3ssel8r, *Giving
Personality to Procedural Animations using Math*, 2022):

- `f` (Hz): **frecuencia**, qué tan rápido responde.
- `z` (zeta): **amortiguación**. `0` = vibra para siempre; `0,3–0,6` = se pasa y rebota (vivo, caricaturesco);
  `1` = llega justo sin pasarse; `>1` = llega lento.
- `r`: **respuesta inicial**. `0` = arranca suave; `1` = arranca con el objetivo; `>1` = se pasa al principio
  (anticipa al revés: "latigazo"); `<0` = **anticipa** (sale para el otro lado primero, como un mecanismo).

```lua
-- y + k1·y' + k2·y'' = x + k3·x'
local Resorte = {}
Resorte.__index = Resorte
function Resorte.new(f, z, r, x0)
  local s = setmetatable({}, Resorte)
  s.k1 = z / (math.pi * f)
  s.k2 = 1 / ((2 * math.pi * f) ^ 2)
  s.k3 = r * z / (2 * math.pi * f)
  s.xp = x0; s.y = x0; s.yd = 0
  return s
end
function Resorte:paso(dt, x)
  local xd = (x - self.xp) / dt; self.xp = x
  -- k2 estable: que no explote con dt grandes
  local k2 = math.max(self.k2, dt * dt / 2 + dt * self.k1 / 2, dt * self.k1)
  self.y = self.y + dt * self.yd
  self.yd = self.yd + dt * (x + self.k3 * xd - self.y - self.k1 * self.yd) / k2
  return self.y
end

-- ejemplos de carácter
-- local oreja = Resorte.new(3.0, 0.35, 0, 0)  -- se pasa y rebota: orejas, antenas, gorros
-- local camara = Resorte.new(1.2, 1.0, 0, 0)  -- sigue sin rebotar
-- local robot = Resorte.new(4.0, 0.8, -1.5, 0) -- anticipa: brazo mecánico
```

Para vectores, uno por eje (o la misma ecuación con vectores). Para rotaciones, aplicalo al ángulo o a un vector
"mirada" y reconstruí la rotación; no a los componentes de un cuaternión.

### 5.4 Ruido bien usado

- **Ruido de Perlin / simplex** (Ken Perlin, 1985 y 2002): valores suaves y no periódicos. Para temblor de cámara en
  mano, balanceo de un barco, respiración irregular, nerviosismo.
- **Capas (fBm):** sumar octavas con el doble de frecuencia y la mitad de amplitud. Dos o tres alcanzan.
- **Nunca `random()` por cuadro** para movimiento: es estática, no temblor.
- Sin Perlin a mano: **senos con frecuencias que no se divisan entre sí** (irracionales) se sienten como ruido y no
  repiten:

```lua
local function casiRuido(t, semilla)
  local s = semilla or 0
  return (math.sin(t * 1.000 + s) * 0.50 +
          math.sin(t * 2.317 + s * 1.3) * 0.30 +
          math.sin(t * 5.123 + s * 2.1) * 0.20)
end
```

Valores de partida: cámara en mano a 0,3–1,5 Hz con 0,2–0,8° de giro; personaje nervioso 4–8 Hz con amplitud
mínima; balanceo de barco 0,1–0,25 Hz.

### 5.5 Cadenas: colas, pelo, sogas, antenas (Verlet)

Cada punto recuerda dónde estaba; la velocidad es la diferencia. Después se corrige el largo entre puntos.
Barato, estable y orgánico.

```lua
-- puntos: lista de {x, y, z, px, py, pz}; el 1 va pegado al cuerpo
local function cadena(puntos, largo, dt, gravedad, amort)
  for i = 2, #puntos do
    local p = puntos[i]
    local vx, vy, vz = (p.x - p.px) * amort, (p.y - p.py) * amort, (p.z - p.pz) * amort
    p.px, p.py, p.pz = p.x, p.y, p.z
    p.x, p.y, p.z = p.x + vx, p.y + vy, p.z + vz - gravedad * dt * dt
  end
  for it = 1, 4 do                       -- restricciones de largo (más vueltas = más rígida)
    for i = 2, #puntos do
      local a, b = puntos[i - 1], puntos[i]
      local dx, dy, dz = b.x - a.x, b.y - a.y, b.z - a.z
      local d = math.sqrt(dx * dx + dy * dy + dz * dz); if d < 1e-6 then d = 1e-6 end
      local k = (d - largo) / d
      if i == 2 then b.x, b.y, b.z = b.x - dx * k, b.y - dy * k, b.z - dz * k
      else
        a.x, a.y, a.z = a.x + dx * k * 0.5, a.y + dy * k * 0.5, a.z + dz * k * 0.5
        b.x, b.y, b.z = b.x - dx * k * 0.5, b.y - dy * k * 0.5, b.z - dz * k * 0.5
      end
    end
  end
end
-- amort 0.96-0.99 (1 = sin pérdida); para una cola "con músculo", sumá un resorte hacia la pose de reposo
```

### 5.6 Superposición barata: retraso por eslabón

Si no querés física: cada hueso de una cadena copia la rotación del anterior **con un retraso** (un buffer de los
últimos cuadros) o con un resorte cada vez más blando. La "ola" que recorre la cola sale sola.

```lua
-- fase desplazada por eslabón: ondulación de una cola o un tentáculo
for i = 1, #huesos do
  local ang = amplitud * (i / #huesos) * math.sin(t * frecuencia - i * 0.6)
  setRotation(huesos[i], 0, 0, ang)
end
```

### 5.7 Péndulo natural

El período de un péndulo de largo `L` es `T = 2π·√(L/g)`. Un brazo de 0,7 m oscila naturalmente con `T ≈ 1,7 s`;
una oreja de 10 cm, con `T ≈ 0,63 s`. Si una parte cuelga, darle una frecuencia proporcional a `1/√L` hace que "pese
lo que mide". Lo largo es lento; lo corto, rápido.

---

## 6. Locomoción

### 6.1 La caminata, cuadro por cuadro

Un **paso** es medio ciclo (un pie). Un **ciclo** son dos pasos. Las cinco poses de un paso (Williams):

1. **Contacto:** el talón delantero toca, las piernas abiertas al máximo, los brazos en su máximo opuesto.
2. **Bajada (down):** el peso cae sobre la pierna delantera, la rodilla se flexiona: **la cadera en su punto más
   bajo**.
3. **Pasaje (passing):** la pierna libre pasa al lado de la de apoyo; la de apoyo casi recta.
4. **Subida (up):** se empuja con los dedos del pie de atrás: **la cadera en su punto más alto**.
5. **Contacto** del otro pie.

| Velocidad | Cuadros por paso (24 fps) | Sensación |
|---|---|---|
| Lenta, triste, cansada | 16–20 | Pesada, arrastrada |
| Normal | 12 ("en doces") | La caminata natural de referencia |
| Apurada | 8–10 | Decidida |
| Trote / carrera | 6–8 | Hay un momento sin pies en el piso |
| Sprint | 4–5 | Inclinado hacia adelante |

Una persona camina a unos 100–120 pasos por minuto (0,5–0,6 s por paso): por eso 12 cuadros a 24 fps es la
referencia.

**Las partes del cuerpo en la caminata:**

- **Cadera:** sube y baja 2 veces por ciclo (2–5 cm en una persona). Gira de 5 a 10° alrededor del eje vertical
  (hacia la pierna que avanza) y se inclina de costado de 3 a 6° (baja del lado de la pierna libre).
- **Torso y hombros:** giran **en contra** de la cadera. Los brazos van opuestos a las piernas.
- **Brazos:** péndulos que llegan 1–2 cuadros **tarde** respecto del hombro; el codo un poco más tarde que el
  hombro; la mano todavía más. Nunca rectos y simétricos.
- **Cabeza:** se estabiliza: compensa parte del sube y baja y del giro (los ojos buscan quedar quietos). Llega
  1–2 cuadros después que el torso en los cambios.
- **Pie:** talón → planta → punta. El pie de atrás despega en punta. En el pasaje, la punta se levanta apenas para
  no tropezar.
- **Peso lateral:** el centro de masa se corre hacia la pierna de apoyo.

**Que no patinen:** `largo de paso = velocidad × duración del paso`. Si el personaje acelera, o se acelera la
reproducción del clip en proporción, o se mezclan clips de distintas velocidades (blend tree 1D, ver
[14.3](#143-mezclas-capas-y-máquinas-de-estado)).

### 6.2 Personalidad en la caminata

| Caminata | Qué cambia |
|---|---|
| Feliz | Más rebote vertical, pasos más cortos y rápidos, brazos más amplios, cabeza arriba |
| Triste | Poco rebote, pasos lentos y arrastrados, hombros caídos, cabeza abajo, brazos casi quietos |
| Sigilosa | Muy flexionada, el pie apoya antes de cargar el peso, pausas, cabeza adelante |
| Pesada / gorda | Más tiempo en el apoyo, balanceo lateral grande, brazos separados |
| Liviana / chica | Rápida, poco apoyo, saltitos |
| Orgullosa | Pecho adelante, cadera adelante, pasos amplios |
| Cansada | Arrastra los pies (la punta no sube), cabeza colgada, ritmo irregular |
| Apurada | Inclinación hacia adelante, brazos cortos y rápidos |

El torso cuenta la emoción; las piernas, la velocidad.

### 6.3 Correr

- Hay **fase de vuelo** (ningún pie apoyado). Cuanto más rápido, más vuelo y menos apoyo.
- La cadera más baja ocurre justo después del contacto (absorbe el impacto); la más alta, en el vuelo.
- Inclinación del torso hacia adelante proporcional a la aceleración, no a la velocidad: un corredor a velocidad
  constante va casi derecho; uno que arranca va muy inclinado.
- Brazos flexionados unos 90°, más cortos y más rápidos.

### 6.4 Arrancar, frenar, girar

- **Arranque:** el cuerpo se inclina antes de que el pie se mueva (cae hacia adelante y la pierna "lo ataja").
- **Frenado:** el cuerpo se va para atrás, el último paso es más largo y con la pierna adelante como freno; lo de
  arriba (cabeza, brazos, pelo) sigue de largo y vuelve (follow-through).
- **Giro:** mira primero (ojos → cabeza → torso → cadera → pies), se inclina hacia adentro de la curva. Inclinación
  física en una curva: `tan(θ) = v² / (r·g)`. A 5 m/s en una curva de 3 m de radio, θ ≈ 40°: un personaje de dibujo
  usa una fracción de eso, pero tiene que inclinarse.
- **Giro en el lugar:** 2–3 pasos chicos que pivotan, no una rotación sobre un pie (eso es patinar).

### 6.5 Cuadrúpedos (mascotas, criaturas, los JBuddys animales)

Fuente clásica: Eadweard Muybridge, *Animals in Motion* (1899).

| Paso | Ritmo | Orden de las patas |
|---|---|---|
| Caminata | 4 tiempos | Trasera izq., delantera izq., trasera der., delantera der. (secuencia lateral) |
| Trote | 2 tiempos | Diagonales juntas (delantera izq. + trasera der.) |
| Ambladura (pace) | 2 tiempos | Las dos del mismo lado juntas (camellos, jirafas, algunos perros) |
| Galope corto (canter) | 3 tiempos | Una trasera, después la diagonal, después la delantera opuesta |
| Galope | 4 tiempos + vuelo | La columna se flexiona y se estira; el vuelo con las patas recogidas |

- La columna **ondula**: en el galope se dobla (patas juntas debajo) y se estira (patas abiertas).
- La cabeza de un caballo sube y baja con el paso; la de un gato casi no se mueve (es depredador: estabiliza la
  vista).
- La cola contrapesa los giros y llega tarde (ver [5.5](#55-cadenas-colas-pelo-sogas-antenas-verlet)).

### 6.6 Pies en el piso: IK procedural

1. Tirar un rayo desde arriba de cada pie hacia el suelo (`colGround` o `physicsRay` en Whisk3D).
2. Mover el objetivo del IK de la pierna a ese punto; girar el pie según la normal del suelo.
3. Bajar la cadera lo que haga falta para que la pierna más baja llegue (si no, una pierna queda estirada en el aire
   en las pendientes).
4. Suavizar todo con `damp` (5.1) para que no tiemble con los triángulos del suelo.

Para pasos procedurales (criaturas de muchas patas): cada pie se queda clavado hasta que el cuerpo se aleja más que
un umbral; entonces el pie "salta" a un punto adelantado con un arco (parábola de 3–6 cuadros). Patas en grupos
alternados para que nunca se levanten todas. Es la técnica de David Rosen (*Animation Bootcamp: An Indie Approach
to Procedural Animation*, GDC 2014) y de muchas arañas de juegos.

---

## 7. Actuación

### 7.1 Línea de acción y silueta

- La **línea de acción** es la curva imaginaria que recorre el cuerpo (de la cabeza al pie de apoyo). Una C o una S
  clara se lee a distancia; una línea recta es una tabla.
- Silueta: si al pintarla de negro no se entiende qué hace, la pose falla.
- **Contrapposto:** el peso en una pierna, la cadera inclinada hacia ese lado, los hombros inclinados al revés.
  Es la diferencia entre "parado" y "estatua".

### 7.2 Peso y equilibrio

- Quieto, el centro de masa cae **sobre la base de apoyo**. Si no, está cayéndose (y entonces es una acción).
- Para levantar algo pesado: se flexiona, se acerca al objeto, la cadera atrás como contrapeso, el esfuerzo antes
  del movimiento (anticipación larga), y el objeto sube **lento** al principio.
- Para tirar o empujar: el cuerpo se inclina contra la fuerza.

### 7.3 Miradas: los ojos mandan

- Orden al girar hacia algo: **ojos → cabeza → torso → cadera**. Los ojos se adelantan 2–4 cuadros a la cabeza.
- Los ojos se mueven a saltos (**sacadas**: 2–5 cuadros, muy rápidas) y después se quedan; no se deslizan, salvo
  que sigan algo que se mueve.
- **Parpadeo en los giros de cabeza:** un parpadeo durante un giro grande de cabeza es natural y suaviza el corte.
- La mirada fija (sin micro-movimientos) se ve muerta: cada 1–3 s un pequeño cambio de punto (cara, ojos, boca de
  quien escucha).

### 7.4 Parpadeo

- 10–20 parpadeos por minuto en reposo (más con nervios o pantalla; menos con concentración).
- Cierre rápido (1–2 cuadros), cerrado 0–1, apertura más lenta (2–4 cuadros). Total ~100–400 ms.
- Variar: a veces doble parpadeo, a veces medio cerrado. Nunca a intervalo fijo: azar entre 2 y 6 s.
- En los minis: parpadeo cada 2–3 s con la pieza de ojos cerrados prendida por escala (de a saltos). Funciona porque
  el parpadeo real es casi instantáneo.

```lua
local proximo = 2 + math.random() * 4
local fase = -1
function parpadeo(dt)
  proximo = proximo - dt
  if proximo <= 0 and fase < 0 then fase = 0 end
  if fase >= 0 then
    fase = fase + dt
    local cierre
    if fase < 0.05 then cierre = fase / 0.05              -- se cierra rápido
    elseif fase < 0.08 then cierre = 1                     -- un instante cerrado
    elseif fase < 0.20 then cierre = 1 - (fase - 0.08) / 0.12   -- abre más lento
    else cierre = 0; fase = -1; proximo = 2 + math.random() * 4
      if math.random() < 0.15 then proximo = 0.18 end      -- a veces, doble parpadeo
    end
    return cierre
  end
  return 0
end
```

### 7.5 Respiración e inactividad

- Adultos en reposo: 12–20 respiraciones por minuto (un ciclo de 3–5 s). Inhalar es un poco más corto que exhalar.
- Se nota en el pecho (o la panza) con un 1–2 % de escala, los hombros suben apenas y la cabeza acompaña.
- Agitado (después de correr): 1–1,5 s por ciclo, más amplio, boca abierta (los minis jadean al correr).
- **Idle con vida:** respiración + peso que se reparte lento de una pierna a otra (cada 4–10 s) + miradas +
  parpadeo + cada 6–15 s una acción chica (acomodarse, rascarse, mirar el reloj). Los "idle breakers" tienen que
  ser variados y no repetirse seguidos.

### 7.6 Habla y sincronía labial

- No se anima cada letra: se animan los **sonidos que se ven** (visemas). Un juego básico: reposo, A (abierta),
  E/I (estirada), O (redonda), U/W (adelante), M/B/P (labios cerrados, **obligatorio**), F/V (labio sobre dientes),
  L/T/D (lengua).
- La boca se **adelanta 1–2 cuadros** al sonido (lo que se ve tiene que llegar antes de lo que se oye para que se
  sienta sincronizado).
- La mandíbula se mueve menos que los labios; en el habla rápida se "comen" posiciones: mejor menos formas y bien
  puestas que todas temblando.
- Los acentos de la frase llevan un movimiento de cabeza o de cejas.
- Las palabras ya están alineadas en el tiempo (`alinear.py` de los videos): los visemas se generan desde ahí.

### 7.7 Gestos

- Los gestos tienen tres fases: **preparación, golpe (stroke), retracción** (David McNeill, *Hand and Mind*, 1992).
  El golpe cae en la sílaba acentuada.
- Una persona no gesticula en cada frase: alternar gestos con manos quietas.
- Gestos con **asimetría**: una mano lleva, la otra acompaña o descansa.

### 7.8 Emociones en el cuerpo (de un vistazo)

| Emoción | Postura | Tiempo |
|---|---|---|
| Alegría | Abierta, pecho arriba, brazos lejos del cuerpo | Rápido, rebotes |
| Tristeza | Cerrada, hombros y cabeza abajo | Lento, sin rebote |
| Miedo | Encogida, se aleja, manos que protegen | Movimientos bruscos y luego congelado |
| Enojo | Hacia adelante, tensa, puños | Rápido y cortante, pausas tensas |
| Sorpresa | Se va para atrás y se abre (cejas, ojos, boca) | Instantáneo, después se asienta |
| Vergüenza | Gira la cara, se toca, se achica | Lento, evita mirar |
| Confianza | Vertical, quieta, ocupa espacio | Lento y sin apuro |

---

## 8. Golpes, peleas y sensación de juego

### 8.1 Respuesta contra anticipación

En un juego el jugador manda: si al tocar el botón el personaje tarda 300 ms en anticipar, se siente que "no
responde". Hasta ~100 ms de demora se percibe como inmediato.

- Acciones del jugador frecuentes (saltar, golpe rápido): anticipación **mínima** (0–3 cuadros a 60 fps), o
  directamente empezar en la pose de acción y poner la anticipación "dentro" de la acción.
- Acciones pesadas que el jugador elige a sabiendas (golpe cargado, ulti): pueden tener anticipación larga,
  porque es parte del costo (y del suspenso).
- La anticipación de los **enemigos** sí es larga y clara: es el aviso (telegraph) para que el jugador reaccione.
  Tiempo de reacción humano: ~200–250 ms; un aviso de 300–600 ms es justo.

### 8.2 Anatomía de un golpe (las tres fases)

| Fase | Qué hace | Duración típica a 60 fps |
|---|---|---|
| **Startup** (preparación) | Anticipa y sale | 3–12 cuadros (rápido) / 15–40 (pesado) |
| **Active** (activo) | El tramo que pega | 2–6 cuadros |
| **Recovery** (recuperación) | Vuelve a la guardia, vulnerable | 8–30 cuadros |

El golpe se "siente" en el contraste: startup que carga, active casi instantáneo (smear), recovery con
follow-through.

### 8.3 Hit-stop (congelar al pegar)

- Al impactar, el atacante y la víctima se congelan unos cuadros: 2–4 (golpe flojo) a 8–15 (golpe fuerte) a
  60 fps. Es la diferencia entre "atravesar" y "pegar".
- La víctima tiembla durante el congelado (2–4 px), el atacante no.
- El sonido y el destello caen en el primer cuadro del congelado.

### 8.4 Sacudón de pantalla con "trauma"

La técnica de Squirrel Eiserloh (*Juicing Your Cameras With Math*, GDC 2016): cada golpe suma **trauma** (0–1), que
baja solo con el tiempo, y el sacudón es proporcional a `trauma²` (los golpes chicos casi no sacuden, los grandes
mucho). Se usa **ruido** (no `random`), así el sacudón es continuo.

```lua
local trauma = 0
function golpe(cuanto) trauma = math.min(1, trauma + cuanto) end   -- flojo 0.2, fuerte 0.5, explosión 0.9
function sacudon(dt, t)
  trauma = math.max(0, trauma - dt * 1.2)       -- se va en ~1 s
  local k = trauma * trauma
  local dx = 0.25 * k * casiRuido(t * 25, 1)    -- metros (cámara 3D) o ×40 px en 2D
  local dy = 0.25 * k * casiRuido(t * 25, 7)
  local giro = 3.0 * k * casiRuido(t * 25, 13)  -- grados (el giro "vende" más que el corrimiento)
  return dx, dy, giro
end
```

En pantalla de celular, menos: un sacudón de 1–2 px en la interfaz ya alcanza. Y con **movimiento reducido**
activado, el sacudón se reemplaza por un destello o se apaga.

### 8.5 Smears, impact frames y multiples (lenguaje del anime)

- **Smear:** en el cuadro más rápido, el objeto se estira o se dibuja como una mancha a lo largo de la trayectoria.
  En 3D: escalar el miembro a lo largo del movimiento 1 cuadro, o una malla de "estela" que dura 1–2 cuadros.
- **Multiples:** varias copias del miembro en el mismo cuadro (puños, pies).
- **Impact frame:** 1–3 cuadros de imagen invertida, en blanco y negro o en alto contraste en el momento del impacto
  (los cortos y las ultis de JBuddys ya usan impact frames).
- **Líneas de velocidad** y fondo que se "congela" o se vuelve abstracto durante el golpe.
- **Pose de remate** sostenida (6–12 cuadros) con un temblor sutil después de un golpe especial.

### 8.6 Retroceso y caídas

- El que recibe: el impacto mueve primero la parte golpeada (cabeza, pecho) y el resto sigue (follow-through).
- Retroceso con `easeOutExpo` o un resorte de amortiguación alta: sale rápido y frena largo.
- Caer: si hay ragdoll, mezclar de la animación al ragdoll en 2–6 cuadros (no de golpe) y, para levantarse, volver
  del ragdoll a una pose de "levantarse" mezclando en 10–20 cuadros desde la pose real del cuerpo en el piso.

### 8.7 Saltar bien (plataformas)

- Gravedad **mayor al caer** que al subir (×1,5–2,5): se siente controlado, no flotante. Fuente: Kyle Pittman,
  *Math for Game Programmers: Building a Better Jump* (GDC 2016).
- Altura variable: si suelta el botón antes, se corta la subida (multiplicar la velocidad de subida por 0,4–0,5).
- **Coyote time:** se puede saltar hasta ~80–120 ms después de dejar el borde.
- **Buffer de salto:** si toca el botón ~100 ms antes de tocar el piso, salta al aterrizar.
- Animación: estirarse en la subida, "colgarse" en el punto más alto (2–4 cuadros más lentos), recogerse al caer,
  aplastarse 2–3 cuadros al aterrizar con polvo y un sonido.

### 8.8 Juice (jugo) con criterio

*Juice it or lose it* (Martin Jonasson y Petri Purho, 2012) y *The Art of Screenshake* (Jan Willem Nijman, 2013)
muestran cómo partículas, sacudones, sonidos y deformaciones convierten algo correcto en algo que se siente. La
trampa: jugo en **todo** es ruido. El jugo va donde hay una consecuencia que el jugador causó.

---

## 9. Cámara

- **Cada movimiento de cámara tiene un motivo:** seguir a alguien, revelar algo, acompañar una emoción, un golpe.
  Si no hay motivo, cámara quieta (o con un respiro mínimo de cámara en mano).
- Seguir con **retraso** y **anticipación**: la cámara llega tarde (resorte, 5.3) y mira un poco hacia adonde va el
  personaje (look-ahead proporcional a la velocidad), así hay espacio delante.
- **Paneos:** arranque y frenado suaves (`easeInOutSine` o `easeInOutCubic`); los paneos rápidos (whip pan)
  pueden ser transición entre tomas.
- **Dolly vs. zoom:** acercarse con la cámara cambia la perspectiva (se siente "entrar"); el zoom solo agranda
  (se siente "observar"). El "dolly zoom" (acercarse y abrir el zoom a la vez) es el vértigo de Hitchcock.
- **Cámara en mano:** ruido de 0,3–1,5 Hz, giro más que corrimiento, y un poco más de amplitud al caminar. No
  temblor de alta frecuencia (eso es una cámara rota).
- **Cortes:** cortar **en la acción** (el movimiento empieza en un plano y termina en el otro) oculta el corte.
  Respetar el eje de 180°. En los montajes, el corte cae en el golpe de la música (150 BPM → un golpe cada 0,4 s
  → 12 cuadros a 30 fps, como en el montaje pintado).
- **Primera persona:** suavizar el mouse no (latencia), pero sí el sube y baja del caminar (2–4 cm, sincronizado
  con los pasos) y un pequeño giro en los giros rápidos. Un "aterrizaje" de la cámara al caer de altura (baja y
  vuelve con resorte).

---

## 10. Interfaz y motion design

### 10.1 Duraciones

| Qué | Duración |
|---|---|
| Cambios de estado chicos (hover, toque, un ícono) | 80–150 ms |
| Elementos medianos (tarjeta, menú, toast) | 200–300 ms |
| Paneles grandes, pantalla completa | 300–500 ms |
| Transiciones narrativas (revelar un premio) | 600–1200 ms, en etapas |

Material Design 3 (Google) agrupa sus duraciones en cortas (50–200 ms), medias (250–400 ms), largas (450–600 ms) y
extra largas (700–1000 ms). Regla práctica: **más grande o más lejos, más tiempo**, pero casi nunca más de 500 ms
para algo que el usuario está esperando.

### 10.2 Curvas para interfaz

| Caso | Curva |
|---|---|
| Entra a pantalla | Desacelera: `easeOutCubic`/`easeOutQuint`, o `cubic-bezier(0.05, 0.7, 0.1, 1)` (la "emphasized decelerate" de Material 3) |
| Sale de pantalla | Acelera: `easeInCubic`, o `cubic-bezier(0.3, 0, 0.8, 0.15)` ("emphasized accelerate") |
| Se mueve dentro de la pantalla | Estándar: `cubic-bezier(0.2, 0, 0, 1)` |
| Aparece con personalidad (pop) | `easeOutBack` con un sobrepaso del 5–10 % |
| Se arrastra y se suelta | Resorte que arranca con **la velocidad del dedo** (no desde cero) |

- **Sale más rápido de lo que entra** (70–80 % del tiempo de entrada): lo que se va ya no importa.
- **Escalonado (stagger):** 30–70 ms entre elementos de una lista, y un tope total (más de 8–10 elementos, el resto
  entra junto).
- **Coreografía:** un solo foco por vez; los elementos relacionados se mueven juntos, en la misma dirección.
- **Continuidad espacial:** si una tarjeta se abre en un panel, el panel sale **desde** la tarjeta.
- **Contadores:** los números cuentan con `easeOutCubic` (rápido al principio, despacio al final) y terminan con un
  pequeño "pop" de escala.
- **Movimiento reducido** (`prefers-reduced-motion` en la web; la opción del sistema en Android): fundidos cortos en
  lugar de desplazamientos, sin sacudones, sin parallax, sin destellos.

### 10.3 Lo táctil

- Respuesta en el mismo cuadro del toque: el botón se hunde (escala 0,95–0,97) al tocar, no al soltar.
- Al soltar, vuelve con un resorte corto (`z ≈ 0,5–0,7`).
- Un elemento arrastrado sigue el dedo **sin suavizado** (si se retrasa, se siente roto); el suavizado va solo al
  soltar.

---

## 11. Naturaleza y elementos secundarios

### 11.1 Viento en pasto y árboles

- Balanceo por capas: un seno lento (0,3–0,8 Hz) + uno más rápido y chico (1,5–3 Hz) + ráfagas.
- **Fase según la posición** para que no se muevan todas juntas, y **ráfagas que viajan**: la fase depende de
  `dot(posición, direcciónDelViento) / velocidadDelViento`, así se ve la ola pasar por el campo.
- La amplitud crece con la altura (la base no se mueve: peso por vértice `h²`).
- Árboles por niveles: el tronco casi nada (0,5–1°, muy lento), las ramas más, las hojas tiemblan rápido y poco.

```glsl
// sombreador de vértices: pasto
float h = clamp(altura / alturaMax, 0.0, 1.0);
float fase = dot(posMundo.xy, dirViento) * 0.15 - tiempo * velRafaga;
float rafaga = 0.5 + 0.5 * sin(fase) * sin(fase * 0.37 + 1.3);
float balanceo = sin(tiempo * 1.7 + posMundo.x * 0.9 + posMundo.y * 0.7) * 0.25 + rafaga;
posMundo.xy += dirViento * balanceo * h * h * fuerza;
```

### 11.2 Agua, fuego, humo

- **Agua:** olas como suma de ondas con distinta dirección y longitud (las de Gerstner para el mar); las gotas se
  estiran en la dirección del movimiento y salpican al tocar.
- **Fuego:** sube acelerando, se afina y se apaga arriba; muchas partículas cortas con ruido, colores de blanco
  amarillo (base) a rojo y humo (arriba). Nunca en loop corto visible.
- **Humo:** crece y se enfría (más grande, más transparente, más lento), deriva con el viento, gira apenas.

### 11.3 Tela, pelo, colgantes

- Simulación (Verlet, 5.5) o resortes por hueso. Lo importante: que **reaccione al cuerpo** con retraso y que
  termine de asentarse después de la acción (follow-through).
- Pelo largo = cadena; pelo corto = un resorte por mechón con amortiguación alta.
- Ropa ajustada casi no se mueve; ropa suelta llega tarde y se pasa.

### 11.4 Partículas con ciclo de vida

Del skill `animador`: cada partícula nace (crece con `easeOutBack`), vive (deriva con ruido, no en línea recta) y
muere (se achica o revienta, no desaparece de golpe). Con tope de cantidad y pool. Del skill `game-vfx`: el efecto
completo como una máquina de fases con una capa dominante y el golpe visual en el mismo cuadro que el sonido.

### 11.5 Alas y bichos

| Qué | Aleteo |
|---|---|
| Colibrí | 50–80 Hz (se ve como mancha: smear) |
| Insecto chico | Mancha permanente, solo se ve el cuerpo |
| Mariposa, polilla | 5–12 Hz, vuelo errático (sube con cada aleteo, cae entre medio) |
| Paloma | 5–8 Hz |
| Pájaro grande, gaviota | 2–3 Hz, con planeos |

- El cuerpo sube cuando el ala baja (empuje) y baja un poco cuando el ala sube.
- El ala baja más rápido de lo que sube (el golpe es el que empuja).
- Las puntas llegan tarde (la pluma se dobla).

---

## 12. Variación

Lo que delata lo artificial es la repetición idéntica. La naturaleza no repite.

- **Rangos, no valores:** duración ±10–15 %, amplitud ±15–20 %, retraso de arranque 0–200 ms al azar entre varios
  personajes.
- **Variantes:** 2–3 versiones de cada reacción frecuente; elegir al azar **sin repetir la última**.
- **Velocidad de reproducción:** varios personajes con el mismo clip, cada uno a 0,95–1,05 de velocidad y con un
  desfase de fase al azar. La multitud deja de bailar en sincronía.
- **Idle breakers** distintos, con pesos (el más común más seguido), y nunca dos iguales seguidos.
- **Ruido sobre lo grabado:** una capa aditiva de ruido muy suave en la cabeza y el torso hace que un loop parezca
  más largo de lo que es.
- **Loops largos:** si un ciclo es inevitable, que dure 8–20 s en vez de 2, o combinar dos ciclos de duraciones
  coprimas (por ejemplo, 3,1 s y 4,7 s) que tardan mucho en volver a coincidir.

```lua
local ultima = nil
local function elegirSinRepetir(lista)
  local i
  repeat i = math.random(#lista) until #lista == 1 or lista[i] ~= ultima
  ultima = lista[i]; return ultima
end
```

---

## 13. El método profesional

### 13.1 Referencia (siempre)

- **Filmate.** Con el celular, actuando la acción varias veces. Se mira cuadro por cuadro: dónde está el peso, qué
  llega primero, cuánto dura cada parte. La referencia no se calca (se ve rotoscopiado y rígido): se estudia y se
  exagera.
- **Video de referencia** de deportes, animales, gente real. Muybridge para locomoción.
- **Referencia de animación:** para estilo (cómo resuelve el anime un golpe, cómo Pixar resuelve una mirada).

### 13.2 Planificar

- **Una frase:** qué tiene que entender el que mira. Una idea por animación.
- **Thumbnails:** muñequitos de 10 segundos cada uno para encontrar las poses clave y la línea de acción.
- **Planilla de tiempos:** las claves con su cuadro o sus ms (anticipación → acción → remate → asentamiento).

### 13.3 Las pasadas

1. **Blocking** (escalonado): poses clave y extremos, con el tiempo final. Se aprueba acá o no se avanza.
2. **Breakdowns:** las poses que definen cómo se pasa de una clave a otra (arcos, ritmos).
3. **Spline:** interpolación suave. Se arreglan flotes y pasados de valor.
4. **Pulido:** desfases (overlap), arcos, contactos (pies, manos), dedos, cara, ojos, acción secundaria,
   follow-through.
5. **Revisión** (abajo).

### 13.4 Revisar como profesional

- A velocidad normal **y** a ×0,25; cuadro por cuadro en los remates.
- **Espejado:** voltear la imagen horizontalmente; los errores que el ojo ya "aprendió" aparecen de nuevo.
- **Silueta:** en negro, ¿se entiende?
- **En contexto:** con la cámara final, el fondo, el sonido y los otros personajes. Algo que se ve bien solo puede
  sobrar en la escena.
- **En el dispositivo real** (celular chico, a los fps reales).
- Lista: arcos limpios, nada atraviesa, pies que no patinan, nada lineal salvo lo mecánico, tiempos variados, nada
  repetido idéntico, transiciones sin cortes, partículas que no aparecen ni desaparecen de golpe, fps estables.
- Capturas de 3–5 momentos clave como evidencia (lo que pide el skill `perfeccionista`).

---

## 14. Técnica

### 14.1 Rotaciones sin sorpresas

- **Euler** (X, Y, Z en grados): cómodos para editar a mano, pero se traban (gimbal lock) y al interpolar pueden dar
  vueltas de más. Cuidar que la curva no salte de 179° a -179°.
- **Cuaterniones:** para interpolar y mezclar. `slerp` da velocidad angular constante; `nlerp` (interpolar los
  componentes y normalizar) es más barato y en ángulos chicos es igual. Antes de mezclar dos cuaterniones, si
  `dot(a, b) < 0`, invertir uno (si no, va por el camino largo).
- Mezclar varias rotaciones con pesos: suma ponderada con signos corregidos y normalizar (para pesos parecidos
  funciona bien).

### 14.2 Mirar algo (look-at) con naturalidad

- Calcular la rotación que mira al objetivo, **limitarla** (el cuello gira ±70–80° horizontal, ±40° vertical) y
  repartirla: ojos 100 %, cabeza 60 %, cuello 30 %, torso 15 %.
- Suavizar con un resorte (los ojos con `f` alto, la cabeza más bajo, el torso más bajo todavía): sale el orden ojos
  → cabeza → torso solo.
- Si el objetivo queda detrás (más de ~110°), en lugar de torcer el cuello, girar el cuerpo.

### 14.3 Mezclas, capas y máquinas de estado

- **Crossfade:** al cambiar de clip, mezclar 150–250 ms (más corto para acciones rápidas, más largo para idle →
  caminar).
- **Blend tree 1D:** idle ↔ caminar ↔ correr según la velocidad; los clips tienen que estar **sincronizados por
  fase** (el pie izquierdo apoya en el mismo porcentaje del ciclo) para que la mezcla no "baile".
- **Blend tree 2D:** dirección de movimiento (adelante, costado, atrás) para caminar sin girar el cuerpo (strafe).
- **Capas:** el cuerpo de abajo corre y el de arriba dispara (máscara por huesos). **Capas aditivas:** se suma la
  diferencia respecto de una pose base (respirar, estar herido, cansancio) sobre cualquier clip.
- **Root motion vs. en el lugar:** con root motion, la animación mueve al personaje (los pies nunca patinan, pero el
  control es menos inmediato); en el lugar, el código lo mueve y la animación se adapta a la velocidad.
- **Motion matching:** en vez de máquina de estados, buscar en una base de datos de movimiento grabado el cuadro que
  mejor sigue (Simon Clavet, *Motion Matching and The Road to Next-Gen Animation*, GDC 2016). Es lo de los juegos
  AAA modernos; con pocos clips, el blend tree alcanza.

### 14.4 Cinemática inversa (IK)

- **Dos huesos** (brazo, pierna): solución analítica con la ley del coseno. Un "polo" (vector de rodilla o de
  codo) decide hacia dónde se dobla.
- **FABRIK** (Aristidou y Lasenby, 2011): para cadenas largas (cola, tentáculo, columna). Iterativo, simple y
  estable.
- Usos: pies en el suelo, manos que agarran algo, mirar, apuntar con un arma.
- Siempre con **peso** (0–1) para mezclar con la animación, y suavizado.

### 14.5 Retargeting (pasar animaciones entre esqueletos)

Lo que hicimos con los 48 minis (`retarget.mjs`):

1. Emparejar huesos por nombre (o un mapa a mano).
2. Copiar las rotaciones **en espacio mundo** respecto de la pose de descanso (así no importa que los ejes locales
  de cada esqueleto sean distintos).
3. Escalar la **traslación de la cadera** según la altura del personaje (un personaje de la mitad de alto camina la
  mitad).
4. Revisar pies (que apoyen) y manos (que no atraviesen la cabeza en cuerpos cabezones).

### 14.6 Caras: formas, piezas y huesos

- **Formas (morph targets / blend shapes):** cada expresión es una malla; se mezclan por peso. La más expresiva.
- **Piezas que se prenden y apagan** (los minis: ojos cerrados y boca abierta): baratísimo y con carácter de
  dibujo.
- **Huesos faciales:** mandíbula, cejas, párpados. Bien para personajes estilizados.
- Las cejas cuentan más que la boca; la boca sin ojos no actúa.

### 14.7 Sprites y 2.5D (Vick)

- Láminas por dirección: elegir la vista según el ángulo cámara-personaje, con **histéresis** (no cambiar de vista
  hasta pasar el límite por unos grados), si no parpadea entre dos vistas.
- Con varias alturas de cámara (Vick tiene 5), elegir también por el ángulo vertical.
- Animación en dos o en tres (cada dibujo dura 2–3 cuadros del juego): se ve "dibujado". Interpolar sprites se ve
  peor que no interpolar.
- Sombra en el piso que acompaña la altura del salto: es lo que más "pega" un sprite al mundo 3D.

### 14.8 Lo procedural encima de lo grabado

El orden que ya usamos en los cortos (`poseExtra` después de la animación):

```
pose del clip  →  capas aditivas (respirar, herido)  →  look-at / IK  →  deformaciones (CO.deformar)  →  resortes de lo que cuelga
```

Cada capa con su peso. Así la animación hecha a mano manda y lo procedural la adapta al momento.

### 14.9 Rendimiento

- Las poses se calculan una vez por personaje por cuadro; los huesos de lo que no se ve no se actualizan (o se
  actualizan a menos fps lejos: 30, 15, 10).
- En celulares viejos con OpenGL ES 2, la piel se deforma en la CPU (como en JXMod): menos huesos por personaje
  (≤ 30), menos influencias por vértice (Whisk3D tiene "Optimizar grupos de vértices" a 1 hueso).
- Las partículas con pool y tope (el skill `game-vfx` da los números de partida).

---

## 15. En Whisk3D

### 15.1 Línea de tiempo

- **Dope sheet** (hoja de claves) y **editor de curvas**; Auto Key (en rojo graba claves solo).
- `T` cambia la interpolación (**Constante** para el blocking, **Lineal**, **Bezier**); `V` el tipo de manija
  (libre, alineada, vector, automática, auto limitada).
- Mover, rotar (manijas) y escalar claves con `G`, `R`, `S`; escalar en el tiempo para retimear una acción entera.
- **Motion trail** para revisar arcos.

### 15.2 Modificadores de curva (los más útiles para no ser robótico)

| Modificador | Uso |
|---|---|
| **Ciclos** con *Repetir con desplazamiento* | Una caminata que avanza: el ciclo se repite sumando el avance. *Repetir en espejo* para ir y volver (péndulos, puertas que se mecen). |
| **Ruido** (modo Sumar, escala grande, fuerza chica) | Cámara en mano, respiración irregular, un farol que se mece. Con *Restringir rango de cuadros* y entrada/salida graduales, el temblor aparece y se va suave. |
| **Escalonado** | El look "en dos" o "en tres" sin tocar las claves. |
| **Suavizado** | Limpiar una curva grabada o con ruido. |

### 15.3 Esqueletos

- Pose Mode, deformación de mallas, pesos (weight paint).
- En las cinemáticas (animación de escena), cada esqueleto toca sus clips como **tiras tipo NLA**, con escala de
  tiempo (2 = media velocidad, 0,5 = el doble).

### 15.4 Desde Lua (en el juego)

| Función | Para qué |
|---|---|
| `animClip(esq, "caminar", true)` | Tocar un clip en loop. |
| `animTransition(esq, cuadros, fps)` | Fija cuánto dura la mezcla del próximo cambio de clip (por defecto 8 cuadros a 30 fps). Se llama antes de `animClip`: es el crossfade de 14.3. |
| `animSpeed(esq [, v])` | Velocidad del clip (y la devuelve): igualarla a la velocidad del personaje para que no patine. |
| `animLayer(esq, n, clip [, peso, modo, loop, reiniciar])` | Capas (1 a 16) con peso 0–1. Modo `"mix"` (mezcla), `"add"` (**aditiva**: respirar, estar herido, cansancio encima de cualquier clip) o `"subtract"`. |
| `animFinished(esq)` | Saber si terminó (para encadenar). |
| `bonePoint(esq, "Hand.R")` | Dónde está un hueso (poner un objeto en la mano). |
| `lookAt(obj, x, y, z)` | Orienta un objeto (una cámara de juego) para que mire un punto, sin rolido. |
| `animate(malla, n, cuadro)` | Animación de vértices (caras, banderas). |
| `animObject(raiz, "clip")` | Clips de objetos sin esqueleto (puertas, máquinas). |
| `physicsRay`, `colGround` | Rayos al suelo para pies con IK (6.6). |
| `getConfig` / `saveConfig` | Guardar preferencias (por ejemplo, movimiento reducido). |

Recordatorio de los límites (`lua/limites-y-consejos.md`): `update` solo corre en objetos visibles; buscar los
objetos una vez en `start`; no hay `os.time` (usar `clockMs` o acumular `dt`).

### 15.5 Una caminata con peso, completa (Lua)

```lua
-- en el personaje: elige el clip según la velocidad, lo sincroniza, inclina en las curvas y respira
properties = { esqueleto = "object", vMax = 4.0 }

local esq, estado = nil, "quieto"
local vel, velSuave, inclin = 0, 0, 0
local yaw, yawPrev = 0, 0
local t = 0

local function damp(a, b, l, dt) return a + (b - a) * (1 - math.exp(-l * dt)) end

function start()
  esq = object("esqueleto")
  animClip(esq, "quieto", true)
end

function update(dt)
  t = t + dt
  local yo_ = self()
  -- entrada (teclado o palanca)
  local ix, iy = stick("left")
  if key("up") then iy = -1 end
  if key("down") then iy = 1 end
  if key("left") then ix = -1 end
  if key("right") then ix = 1 end
  local mag = math.min(1, math.sqrt(ix * ix + iy * iy))
  local objetivo = mag * property("vMax")
  -- aceleración con masa: arranca y frena suave
  vel = damp(vel, objetivo, objetivo > vel and 6 or 9, dt)
  if mag > 0.1 then yaw = math.deg(math.atan(ix, -iy)) end
  -- clip según la velocidad, con transición
  local nuevo = (vel < 0.15 and "quieto") or (vel < 2.2 and "caminar") or "correr"
  if nuevo ~= estado then animTransition(esq, 6, 30); animClip(esq, nuevo, true); estado = nuevo end   -- mezcla de 0,2 s
  -- que no patine: el clip va a la velocidad del cuerpo (caminar grabado a 1.4 m/s, correr a 4)
  if estado == "caminar" then animSpeed(esq, vel / 1.4) elseif estado == "correr" then animSpeed(esq, vel / 4.0) end
  -- inclinarse en las curvas: proporcional a velocidad × velocidad de giro
  local dyaw = (yaw - yawPrev) / math.max(dt, 1e-3); yawPrev = yaw
  inclin = damp(inclin, math.max(-15, math.min(15, -dyaw * vel * 0.02)), 8, dt)
  setRotation(yo_, 0, inclin, yaw)
  -- respirar (más rápido si corrió)
  velSuave = damp(velSuave, vel, 0.5, dt)
  local ritmo = 0.25 + velSuave * 0.15                  -- ciclos por segundo
  local r = 1 + (0.012 + velSuave * 0.004) * math.sin(t * ritmo * 2 * math.pi)
  setScale(yo_, 1, 1, r)
  move(yo_, ix * vel * dt, iy * vel * dt, 0)
end
```

Las funciones son las del motor (Lua 5.4, ejes de Lua con Z arriba). Los nombres de los clips (`quieto`, `caminar`,
`correr`) y las velocidades a las que se grabaron (1,4 y 4 m/s) son los de tu esqueleto: cambialos por los tuyos.

---

## 16. Recetario

Tiempos de partida a **24 fps** (entre paréntesis, ms). Ajustar al personaje: más pesado, más largo.

### Salto en el lugar (personaje)

| Parte | Cuadros |
|---|---|
| Anticipación (se agacha, brazos atrás) | 6–8 (250–330) |
| Despegue (se estira, brazos arriba) | 2–3 (80–125) |
| Subida | 6–8 |
| Cuelgue arriba (más lento) | 3–4 |
| Caída (más rápida que la subida) | 5–6 |
| Aterrizaje (aplasta, rodillas) | 2–3 |
| Recuperación (se asienta, follow-through) | 6–10 |

### Pelota que rebota

- Cada rebote llega a ~60–70 % de la altura anterior (coeficiente de restitución `e`: altura × `e²`, tiempo de vuelo
  × `e`).
- Estirada en las caídas rápidas, aplastada 1 cuadro en el piso, redonda en el punto más alto.
- Arcos parabólicos (no semicírculos); la parábola se afina en cada rebote.

### Saludo con la mano

- Anticipación: el brazo baja un poco y el hombro sube (3–4 cuadros).
- Sube el brazo (5–6), con la mano llegando tarde.
- Agita: 2–3 vaivenes de 6–8 cuadros cada uno, la muñeca desfasada 1–2 cuadros respecto del antebrazo.
- Baja (6–8) con follow-through de la mano. La cabeza se inclina hacia el saludado.

### Asentir / negar

- Asentir: 2–3 cabeceos, el primero más grande; cada uno 6–8 cuadros; los ojos parpadean en el primero.
- Negar: 2–3 giros de 8–10 cuadros, más lentos que el sí; los ojos llegan antes que la cabeza en cada cambio.

### Golpe de puño (juego, 60 fps)

| Fase | Cuadros a 60 fps |
|---|---|
| Startup | 4–6 (hombro atrás, cadera gira primero) |
| Activo | 3 (smear en el cuadro más rápido) |
| Hit-stop al pegar | 4–8 |
| Recovery | 10–14 (el puño vuelve en arco, el cuerpo a la guardia) |

### Patada (juego, 60 fps)

Startup 8–12 (la rodilla sube primero, el torso compensa hacia atrás), activo 3–4, recovery 14–20 (bajar la pierna
cuesta: es más pesada que el brazo).

### Levantar algo pesado

Agacharse 8–10, ajustar el agarre 4–6 (moving hold), esfuerzo con temblor 8–12 (sin subir), subida lenta al
principio 10–16, asentarse 6–8 con el peso del objeto bajando un poco al llegar.

### Sentarse

El cuerpo se inclina adelante **antes** de bajar (contrapeso), la cadera baja buscando la silla (12–16 cuadros), al
tocar se hunde un poco y rebota (2–4), los brazos llegan tarde, y el torso se acomoda hacia atrás (6–8).

### Tropiezo

El pie se traba (1 cuadro), el cuerpo sigue (2–4 cuadros más rápido que el pie), los brazos se abren tarde (es
reflejo: ~150–200 ms), un paso de recuperación largo y torpe, y un moving hold de alivio.

### Susto

Sin anticipación: 2–3 cuadros de salto hacia atrás con los hombros arriba y los ojos abiertos, sostener tenso 8–16
cuadros (casi quieto, con un temblor mínimo), relajarse lento (12–24). Si es cómico, más grande y con un
"congelado" en el aire.

### Puerta que se abre

Un empujón (anticipación del picaporte 2–4 cuadros), la puerta acelera, frena con un sobrepaso de 2–5° y vuelve
(resorte con `z ≈ 0,4`). Si es pesada, arranca más lento y casi no se pasa.

### Moneda o ítem que se junta

Sube 6–8 cuadros con `easeOutBack`, gira, destello en el pico, se achica hacia el contador en 6–8 cuadros con
`easeInCubic`, el contador hace "pop" (escala 1,15 → 1 en 6 cuadros) y suma con `easeOutCubic`.

### Premio (del skill animador)

Expectativa (tiembla, brilla, se carga) → estallido (destello, partículas, sonido, sacudón de 1–2 px) →
asentamiento (rebote, número que cuenta, queda brillando).

### Toast / notificación

Entra en 250 ms (`easeOutCubic`, desde 8–16 px abajo + fundido), se queda 2–4 s, sale en 180 ms (`easeInCubic`).

### Cola de mascota contenta

Ondulación con fase desplazada por eslabón (5.6), 2–3 Hz, la amplitud crece hacia la punta; si se emociona, más
rápido y la cadera acompaña.

### Mascota que respira dormida

Ciclo de 4–6 s, inhalar 40 % / exhalar 60 %, escala del cuerpo 2–3 %, y cada tanto (20–60 s) un suspiro más grande o
un movimiento de oreja.

---

## 17. Detector de "slop"

Antes de entregar cualquier animación, revisá esta lista. Cada sí es un problema.

- [ ] ¿Todo usa la misma curva (casi siempre `ease-in-out`)?
- [ ] ¿Todo dura lo mismo (300 ms, 1 s)?
- [ ] ¿Las partes del cuerpo llegan todas en el mismo cuadro?
- [ ] ¿Hay movimiento sin causa (flotar, tambalearse, respirar exagerado) "para que parezca vivo"?
- [ ] ¿Algo se mueve en línea recta cuando debería ir en arco?
- [ ] ¿Los pies patinan, o algo atraviesa el piso o el cuerpo?
- [ ] ¿Hay un loop corto que se nota que se repite?
- [ ] ¿Varios personajes hacen lo mismo en sincronía perfecta?
- [ ] ¿La boca se mueve con el volumen y no con los sonidos?
- [ ] ¿La cámara se mueve sin motivo (zoom lento automático, paneo eterno)?
- [ ] ¿Los impactos "aterrizan" en curva suave en lugar de frenar en seco?
- [ ] ¿Hay jugo (partículas, sacudones, destellos) en cosas que el jugador no causó?
- [ ] ¿La pose final queda congelada, sin asentarse?
- [ ] ¿Se entiende la acción sin sonido, en un celular, en un segundo?
- [ ] ¿Está respetado el movimiento reducido?

---

## 18. Glosario

| Término | Qué es |
|---|---|
| Clave (key) | Pose o valor fijado en un cuadro. |
| Extremo | La clave en el punto máximo de un movimiento. |
| Breakdown | La pose intermedia que define cómo se va de una clave a otra. |
| Intermedio (inbetween) | Los cuadros entre claves y breakdowns. |
| Spacing | Cuánto se mueve de un cuadro a otro. |
| Timing | Cuántos cuadros dura. |
| Favoring | Cargar los intermedios hacia una de las claves (frenar o arrancar). |
| Hold / moving hold | Pausa / pausa que sigue moviéndose apenas. |
| Overshoot | Pasarse del valor final y volver. |
| Settle | Asentarse después del overshoot. |
| Overlap | Partes que no llegan juntas. |
| Follow-through | Lo que sigue moviéndose cuando el cuerpo frena. |
| Drag | Una parte que se arrastra detrás de la que la mueve. |
| Smear | Estirón o mancha en el cuadro más rápido. |
| Line of action | La curva que organiza la pose. |
| Contrapposto | Peso en una pierna, cadera y hombros inclinados al revés. |
| Twinning | Partes simétricas haciendo lo mismo (error). |
| Root motion | La animación mueve al personaje en el mundo. |
| Blend tree | Mezcla de clips según parámetros (velocidad, dirección). |
| Aditiva | Capa que suma una diferencia sobre otra animación. |
| IK / FK | Cinemática inversa (se mueve la punta y la cadena sigue) / directa (se gira cada hueso). |
| Hit-stop | Congelar unos cuadros al impactar. |
| Telegraph | El aviso visible de un ataque enemigo. |
| Coyote time | Margen para saltar después de dejar el borde. |
| Visema | La forma de la boca de un sonido. |
| Sacada | Movimiento rápido de los ojos entre dos puntos. |

---

## 19. Bibliografía

Libros:

- Frank Thomas y Ollie Johnston, *The Illusion of Life: Disney Animation* (1981). Los 12 principios.
- Richard Williams, *The Animator's Survival Kit* (2001). Caminatas, espaciado, actuación. El libro de cabecera.
- Eadweard Muybridge, *The Human Figure in Motion* (1901) y *Animals in Motion* (1899). Referencia fotográfica de
  locomoción.
- Jonathan Cooper, *Game Anim: Video Game Animation Explained* (2019). Animación para juegos, de punta a punta.
- Steve Swink, *Game Feel* (2008). Por qué un control se siente bien.
- David McNeill, *Hand and Mind* (1992). Los gestos al hablar.

Charlas y artículos:

- Squirrel Eiserloh, *Math for Game Programmers: Juicing Your Cameras With Math* (GDC 2016). Trauma y sacudones.
- Kyle Pittman, *Math for Game Programmers: Building a Better Jump* (GDC 2016). Saltos.
- David Rosen, *Animation Bootcamp: An Indie Approach to Procedural Animation* (GDC 2014). Animación procedural
  con pocas poses.
- Simon Clavet, *Motion Matching and The Road to Next-Gen Animation* (GDC 2016).
- Martin Jonasson y Petri Purho, *Juice it or lose it* (2012).
- Jan Willem Nijman, *The Art of Screenshake* (2013).
- t3ssel8r, *Giving Personality to Procedural Animations using Math* (2022). La dinámica de segundo orden.
- Thomas Lowe, "Critically Damped Ease-In/Ease-Out Smoothing", *Game Programming Gems 4* (2004). SmoothDamp.
- Ken Perlin, "An Image Synthesizer" (SIGGRAPH 1985) e "Improving Noise" (SIGGRAPH 2002).
- Andreas Aristidou y Joan Lasenby, "FABRIK: A fast, iterative solver for the Inverse Kinematics problem" (2011).
- Robert Penner, *Programming Macromedia Flash MX* (2002): las funciones de easing.
- Material Design 3, sección *Motion* (Google): duraciones y curvas de interfaz.

En los repos: `Ports/.claude/skills/animador/SKILL.md`, `Ports/.claude/skills/game-vfx/SKILL.md`,
`te-quiero-mucho/minis/modelos3d/README.md`, `te-quiero-mucho/tiktok/memes/ESTILO_PINTADO.md`, y el manual de
Whisk3D (`docs/manual/es/lua/api-animacion.md`, `editor/linea-de-tiempo.md`, `editor/modificadores-de-curva.md`,
`editor/esqueletos.md`, `editor/restricciones.md`).
