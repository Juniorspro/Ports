# 21 · Catálogo de efectos por código (`vfx.py` y `fx_base.py`)

Para cuando las líneas `@ fx` no alcanzan. Se usan desde un script propio, como `escena.py` (mirá cómo llama a `fx_base.monta`).

```python
E = FX(CAM, cam, 'tex', 1280, 720, fin, pose)     # CAM y cam salen de camara(); pose(letra, pieza, cuadro) → (rotación, centro)
```

## Coordenadas

| Función | De → a |
|---|---|
| `E.pix(f, punto)` | mundo → (x, y en píxeles, distancia) |
| `E.piso(f, x, y)` | píxel → punto del suelo |
| `E.mundo(f, x, y, d)` | píxel a distancia d → mundo |
| `E.rayo(f, x, y)` | píxel → dirección |

## Piezas básicas (`VFX`)

| Función | Qué dibuja |
|---|---|
| `carta(tex, {cuadro: 'x,y ancho a<ángulo> o<opacidad> c<dibujo> b<brillo>'}, d, pal)` | imagen pegada a la cámara. Lo que no se dice se hereda de la clave anterior |
| `suelo(tex, {cuadro: (tamaño, opacidad, dibujo)}, centro)` | calcomanía en el piso |
| `aro({cuadro: (x, y, z, radio, alto, op)}, eje, color, haces)` | banda cilíndrica 3D; `haces` la rompe en rayos (pilar de luz) |
| `estela(fn, desde, hasta, ancho, vida, pal, lineas)` | cinta que sigue a `fn(cuadro) → punto` |
| `barrido(W, letra, piezas, cuadros, cortes, sin=…)` | smears |
| `trazo({cuadro: [(x, y, ancho)…]}, color)` | línea dibujada a mano en píxeles |
| `mancha({cuadro: [(x, y)…]}, color)` | polígono relleno |
| `contorno(muñecos, cuadros, px, color)` | borde alrededor de la silueta |
| `resalta(objetos, {cuadro: (cuánto, r, g, b)})` | como un `Highlight` |
| `texto(texto, fuente, {cuadro: 'x,y alto a<ángulo> o<op>'}, color, borde)` | letras 3D pegadas a la cámara |
| `cubitos(n, desde, hasta, punto, velocidad, color, tamaño, gravedad)` | escombros |
| `pegado(objeto, {cuadro: (x, y, tamaño, distancia)})` | cualquier objeto 3D fijo en pantalla |

## Compuestos (`FX`, en `fx_base.py`)

| Función | Qué |
|---|---|
| `sello(tex, punto, {cuadro: (ancho, alto, ángulo, op, dibujo, brillo)}, pal, delante, dirs)` | carta en el mundo que mira a cámara; `delante` la acerca; `dirs` la alinea con una dirección 3D |
| `golpe(f, punto, tamaño, pal, eje, chispas)` | estallido de 5 cuadros + brillo + aire + chispas + onda |
| `toque(f, punto, tamaño, k, pal)` | golpe de ráfaga; `k` cambia el dibujo |
| `onda(f, punto, eje, radio)` | anillo; `eje='Z'` para el piso |
| `polvo(f, punto, tamaño, n, dur)` | nubes |
| `fondo(f0, f1, color)` | fondo plano de cuadro de impacto (hay que esconder el piso) |
| `aura(g, muñeco, pieza, lado, {cuadro: fuerza}, pal, color)` | fuego del antebrazo |

## De ulti (`ulti_fx.py`, se escriben con `@ fx`)

La sintaxis exacta de cada uno está al principio de `ulti_fx.py`. Para elegir:

| Para | Usar |
|---|---|
| Que el cuerpo tenga poder | `poder` (fuego entero), `rayos`, `contorno`, `gigante` (guerrero de energía atrás) |
| Cargar | `espiral`, `piedras`, `estrella`, `brasas`, `ambiente` (se apaga el cielo) |
| Ir rápido | `viento`, `fantasma`, `estela`, `meteoro` |
| Pegar | `golpe`, `garra`, `rafaga`, `aros`, `impacto`, `luz` |
| Romper | `crater`, `onda`, `polvo`, `pilar`, `llamarada`, `esfera`, `torbellino`, `tornado` |
| Un animal | `alas`, `grulla`, `plumas`, `dragon`, `lobo` |
| Después | `lluvia`, `plumas`, `brasas` |

**Animales:** se arman pieza por pieza (plumas en capas, escamas, mechones), en el color del aura, y se los ve primero solos en una hoja, de frente, de costado y de tres cuartos. Si no se
reconoce la silueta en negro, todavía no está. El camino de la cabeza nunca pasa por delante de una cara.

## Texturas (`texturas.py`)

`python texturas.py carpeta [nombre…]` las dibuja de nuevo.

| Nombre | Dibujos | Qué es |
|---|---|---|
| `llama` | 24 | aura de costado: mano a la izquierda, cola a la derecha |
| `llama_frente` | 12 | aura de punta |
| `ignicion` | 8 | la llama que prende |
| `golpe` | 4 | núcleo con agujas → aro → aro hueco → aro fino |
| `chispazo`, `pinches` | 4 | estallidos con púas |
| `soplo` | 4 | onda de aire |
| `cristales` | 4 | triángulos largos |
| `tinta` | 3 | cono de tinta |
| `salpica` | 6 | salpicadura |
| `humo` | 6 | anillo con bucles |
| `nube`, `punto`, `estrella`, `estrella_negra`, `anillo`, `viento` | 1 | básicas |
| `vortice`, `grieta`, `garabato`, `astilla`, `cortes`, `disco` | 1 | para un momento especial |
| `rayones` | 3 | pincel seco |
| `caras`, `carita` | 12 / 1 | Doce expresiones en cuatro columnas por tres filas. Índices 0 a 11. |

Son **blanco y negro + transparencia**: el color lo pone la paleta. `CELDAS` en `vfx.py` dice cuántas columnas y filas tiene cada una.

## Agregar un efecto nuevo

1. Función en `texturas.py` que dibuje `n` cuadros y los junte con `tira(lista, columnas)`; agregala a la lista `F` del final.
2. Entrada en `CELDAS` de `vfx.py`: `nombre=(columnas, filas, usa_paleta)`.
3. `E.sello('nombre', punto, {30: (3, None, 0, 1, 0), 33: (4, None, 20, 0, 3)})`.
4. Miralo en los 5 cuadros que dura, sobre cielo **y** sobre piso.
