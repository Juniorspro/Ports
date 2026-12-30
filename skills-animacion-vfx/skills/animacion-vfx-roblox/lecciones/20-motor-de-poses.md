# 20 · El motor: escribir una animación en texto

Una animación entera es **un archivo de texto**. `haz.py` lo convierte en escena de Blender, cuadros, hoja de control y video.

Índice: [Instalar](#instalar) · [Un paso](#un-paso) · [Líneas de pose](#líneas-de-pose) · [Curvas](#curvas) · [Canales](#canales) · [Sufijos](#sufijos) ·
[Cámara](#cámara) · [Ajustes](#ajustes-) · [Efectos](#efectos--fx) · [Qué agrega solo](#qué-agrega-solo) · [Retocar en Blender](#retocar-en-blender) · [Problemas](#problemas)

## Instalar

Para el taller completo se probaron Python 3.13, FFmpeg 7.1 y ffprobe. No hace falta abrir Blender: se usa como biblioteca.

```
python -m venv v && v/bin/pip install bpy==5.3.1 numpy scipy opencv-python-headless numba pillow
```
(`bpy` pide exactamente la versión de Python con la que fue compilado; si `pip` no lo encuentra, cambiá la versión de Python. `numba` sólo hace falta para la recreación de la lección 19.)

En Windows: `v\Scripts\python`.

## Un paso

```
python scripts/haz.py ejercicios/03-pina-con-anticipacion.txt salida -e 50 -s 3 --audio ejercicios/03-pina-con-anticipacion.sonido.txt --congela 43:4
```

| Opción | Qué |
|---|---|
| `-e 50` | porcentaje de la resolución |
| `-s 3` | muestras por píxel: 1 para probar, 3 a 6 para entregar |
| `-c 30-60:2` | sólo esos cuadros (no arma video) |
| `-p 4` | procesos en paralelo |
| `--audio` | guion de sonido o un .wav |
| `--congela 43:4,60:2` | hit-stop |
| `--solo-escena` | sólo el .blend |

La primera vez dibuja las texturas en `scripts/tex/` (alrededor de un minuto).

`haz.py` compara el guion, el motor, las texturas y la calidad antes de reanudar. Cuando cambia la receta, mueve los cuadros anteriores a una carpeta con prefijo `anteriores-`. Usá una carpeta de salida aparte para cualquier escena retocada a mano. Un pase parcial actualiza la hoja y puede dejar un video completo de una pasada anterior. Revisá la fecha del MP4.

| Opción nueva | Efecto |
|---|---|
| `--fps 60` | Predeterminado. Dos exposiciones por dibujo, con medios cuadros de cámara y viaje. |
| `--fps 30` | Una exposición por dibujo. |
| `-c 40-46:.5` | Hoja con trece muestras. La última es 46. |
| `--sin-post` | Revisar el render previo al acabado del motor. |
| `--sin-normalizar` | Para una mezcla ya masterizada. |

## Líneas de pose

```
cuadro quién [curva] | canal números | canal números …     # comentario
43     A     O       | t! 1.25 0 2.22 132 26 -14 | d!> 92 6 200 .2 .9 .1
```

- **quién**: una letra. `A`, `R`, `B` son muñecos; `C` es la cámara.
- **Lo que no se nombra no se clava.** Podés poner una línea sólo con la cabeza en un cuadro y sólo con el brazo en otro. Así cada parte llega a su tiempo.
- El orden de las líneas no importa.

## Curvas

La curva va **desde esa clave hasta la próxima** de cada canal nombrado en la línea.

| Letra | Qué hace | Uso |
|---|---|---|
| `s` | pasa sin frenar, suave (por defecto) | casi todo |
| `l` | recta | vuelo horizontal, caminata |
| `c` | escalón: se queda y salta | esperar sin moverse, cortes |
| `o` | sale rápido y frena | salidas, frenadas |
| `O` | lo mismo, más seco | golpes |
| `i` | arranca lento y acelera | armado → contacto, caídas |
| `e` | lento-rápido-lento | traslados |
| `b` | se pasa y vuelve | gestos |

**Error clásico:** la `O` se pone en la clave de **llegada** del golpe pensando que manda la entrada. Manda la **salida**. Para que el golpe acelere hasta el contacto,
la clave de armado lleva `i`.

## Canales

| Canal | Números | Qué es |
|---|---|---|
| `t` | x y z giro inclina ladea | torso. **De él cuelga todo** |
| `h` | giro inclina ladea [x y z] | Cabeza respecto del torso, con desplazamiento local opcional. |
| `d` `i` | p a r [s f u] | antebrazo derecho / izquierdo, respecto del torso |
| `D` `I` | s f z [giro] | pie clavado: al costado, adelante, altura (0 = piso) |

- `s f u`: cuánto se despega el codo hacia **afuera, adelante y arriba**.
- El pie clavado se calcula respecto de dónde está el torso **en el cuadro de esa clave** y después no se mueve hasta la siguiente. Entre dos claves da un paso: levanta el pie en arco.

## Sufijos

Se pegan a la letra: `t!`, `d>!`, `D^`.

| Sufijo | Qué |
|---|---|
| `!` | **contacto**: la pose se cumple exacta en ese cuadro, sin demora ni resorte |
| `^` | pierna suelta: `p a [r s f u]` igual que un brazo. Para volar, patear, caer |
| `>` | apuntado: en vez de `p a`, **rumbo y elevación en el mundo** (0 = −Y, 90 = +X; elevación + arriba). Ideal para golpes con el torso volcado |
| `@` | suelto en el mundo: mano x y z, codo x y z, rolido. Para un antebrazo que se va volando |
| `+` | suma a la clave anterior en vez de reemplazar |

## Cámara

`C` con `p x y z` (posición), `q x y z` (a dónde mira), `f` (ángulo vertical en grados), `r` (inclinación del encuadre). La cámara típica está en y negativa y los personajes se pegan a lo largo de X.

## Ajustes (`@`)

| Línea | Qué |
|---|---|
| `@ fin 90` | **obligatoria**: último cuadro |
| `@ tamano 1280 720` | resolución al 100 % |
| `@ boceto torsos` | Oculta piezas del rig. Opciones `torsos`, `pies`, `cabezas`, `todo`. Para una silueta limpia omití accesorios y VFX. |
| `@ apoyo 0` | Suelo Z mundial para las extremidades, con control de vértices y contactos precisos. |
| `@ zancada A 90 .9` | Rumbo y peso entre 0 y 1 para el eje de apoyo. Requiere `@ apoyo`. |
| `@ cortes_camara 30 52` | Corta la lente. Requiere posición y objetivo de cámara en cada inicio. Conserva el impulso corporal. |
| `@ trayecto R 83-96 154-176` | Mueve la raíz en las medias muestras de esos vuelos sin alterar los gestos. Incompatible con `@ chop 0`. |
| `@ pincel R4 en 66 68 largo 1.9 ancho .43` | Malla barrida basada en la pieza. Ver 07. |
| `@ desgarre A3 en 35 37 limpio` | Sólo la pieza A3 en dos dibujos y sin jirones sobrantes. |
| `@ cortes 30 52` | cuadros donde empieza otra toma: los resortes se reinician |
| `@ muneco A Prota limbo .66 .62 .57 torso .05 .05 .06 soltura 1` | nombre, colores (0–1) y soltura; opcionales: `piernas r g b` (pantalón) y `guantes r g b` (la punta de la mano) |
| `@ cielo dia` | `dia`, `ocaso`, `noche` |
| `@ sol -.45 -.55 .70 2.3` | de dónde viene y con cuánta fuerza |
| `@ sacudon 38:1.1 49:.5` | temblor en esos cuadros |
| `@ pulso .4` | cámara en mano |
| `@ bufanda A` | tela con inercia |
| `@ arma A martillo` | `martillo`, `hacha`, `espada` |
| `@ cara A 0:0 20:1` | 0 serio, 1 esfuerzo, 2 pícaro, 3 duda, 4 furia, 5 dolor, 6 susto, 7 nocaut; serios: 8 de pelea, 9 mirada fija, 10 dientes apretados, 11 concentrado |
| `@ smear A R sin 38 58` | smears, salvo en esos cuadros |
| `@ chop 1` | pose nueva cada tantos cuadros y clavada en el medio. 1 = 30 dibujos por segundo (de fábrica); `2 3` = 15 y 10 (se ve trabado); `0` = fluido |
| `@ desgarre A R fuerza 1.6 desde .9 sin 64` | smear roto en jirones (lección 07) |
| `@ exagera A 1.4` | todas las poses de A se pasan un 40 % |
| `@ deforma A2 96:1,1 98:1.9,2.3` | largo y ancho de una pieza, cuadro por cuadro |
| `@ toma 58 66 en A4 .3 -.6 .2 mira R1 fov 70 95 giro 0 12 sigue .8` | cámara atada a una pieza del cuerpo: desde la pierna, el puño, la nuca. Entre los dos cuadros abre o cierra el fov |
| `@ color rosa` | color de la ulti: naranja, azul, plata, turquesa, lima, dorado, rosa, violeta, esmeralda, carmesi. Es la paleta 6 en todo |
| `@ fondo bosque corta 110` | lugar armado: callejon, estadio, mar, azotea, playa, templo, estanque, canon, faroles, bosque (cada uno con su destrucción, ver `fondos.py`) |

**Pase final** (`post.py`, después de rendir): `@ lente`, `@ estiron`, `@ radial` (hasta .4), `@ croma`, `@ destello`, `@ barras`, `@ negro`, `@ vineta`, `@ tono`, `@ brillo`. La sintaxis está al principio del archivo.

**Entrega a 60 fps con poses a 30.** El último dibujo de un guion que termina en G208 necesita muestras hasta G208,5. `haz.py` las incluye. Para un pase manual completo usá `0-208.5:.5`. El archivo `tiempos.csv` relaciona el MP4 con el tiempo del guion, incluidas las pausas. Revisá el vuelo con 46 antes de cambiar todas las curvas a lineal.

En un corte (`@ cortes`), poné claves de **todos** los canales en el primer cuadro de la toma, y la cámara de la toma anterior con curva `c`.

## Efectos (`@ fx`)

Lugar = `A2` (punta de la pieza 2 de A) o `x,y,z` sin espacios. Piezas: 0 torso, 1 cabeza, 2 antebrazo derecho, 3 izquierdo, 4 pierna derecha, 5 izquierda.
Paletas: 0 azul, 1 violeta, 2 rojo-amarillo, 3 cian, 4 blanco, 5 carmín, 6 rojo puro (o el de `@ color`), 7 ocaso, 8 crema, 9 dorado.

| Línea | Qué |
|---|---|
| `@ fx golpe 43 A2 4.2 9` | estallido completo: cuadro, lugar, tamaño, paleta |
| `@ fx toque 10 A2 2.6 9` | golpe chico de ráfaga, 3 cuadros |
| `@ fx onda 43 A2 3` | anillo de aire |
| `@ fx polvo 58 R0 1.8` | nubes en el piso, debajo de ese lugar |
| `@ fx chispas 43 A2 14` | pedacitos con gravedad |
| `@ fx estela A2 40 46 .45 9` | cinta: pieza, desde, hasta, ancho, paleta |
| `@ fx destello R 43:1 47:0 255 255 255` | cuerpo teñido: cuadro:cuánto y color |
| `@ fx impacto 58 255 255 255 12 10 14` | cuadro de impacto: fondo y personajes |
| `@ fx aura A2 34:0 40:.7 58:0 9` | fuego en un antebrazo (sólo piezas 2 y 3) |

Los de ulti (fuego de cuerpo entero, cráter, tornado, zarpazo, alas, dragón, lobo, cúpula, meteoro…) están en la lección 21.

## Qué agrega solo

1. **Demoras**: torso 0, derecho 1, izquierdo 2, cabeza 2 cuadros. Se mantienen los contactos y los arranques de toma. Si dos fechas coinciden al retrasarlas, el motor reduce la demora disponible respetando el orden original.
2. **Resortes** en cada parte (tabla en la lección 04).
3. **Rolido por velocidad**: el antebrazo gira más cuanto más rápido va.
4. **Estirón** de hasta 42 % en los cuadros más rápidos.
5. **Vaivén**: nada queda del todo quieto.
6. **Paso en arco** de los pies.
7. **Claves livianas**: al terminar, saca las que no aportan, para que el .blend se pueda retocar.

## Retocar en Blender

El .blend queda **editable**: cada pieza es un objeto con sus curvas, colgando del torso con el pivote del Motor6D; cámara con recorrido y sacudón por separado; cada efecto es un objeto en
la colección *Efectos* con propiedades animables `op` (opacidad), `cel` (dibujo del flipbook), `pal` (paleta) y `bri` (brillo).

## Problemas

| Pasa | Porque |
|---|---|
| Un brazo da una vuelta de más | dos claves con más de 180° de diferencia; acercá los números o poné una intermedia |
| El puño termina en el piso | torso volcado; usá `>` |
| El rival se mueve antes del golpe | su última clave antes del contacto necesita `c` |
| El pie patina | faltan claves `D`/`I` o la cuenta de la caminata no cierra |
| No aparece un muñeco | todas sus claves están después del cuadro que mirás |
| Todo tiembla | `@ pulso` alto o `soltura` mayor a 1 |
| `KeyError` con una letra de cámara | falta `p` o `q` en alguna clave de `C` |
