# 5. Armar un golpe (la receta)
Una receta es un módulo `return function(E, G) ... return M end`, con `M.nombre(c, p, d, k, o)` y `M.LISTA = { "nombre" }`. Mirá `ejemplos/2-sin-blender/receta.luau`: 20 renglones.

`c` color (de `E.paleta`), `p` punto del contacto, `d` hacia dónde va (largo 1), `k` fuerza 1 a 3, `o` opciones: `o.y` altura del piso (puede faltar), `o.e` tamaño, `o.ajeno` golpe de otro. Con `o.impacto = k > 2` antes de `centro`, el remate lleva su destello en blanco y negro.

## Piezas del motor
| Pieza | Qué es | Campos propios |
|---|---|---|
| `E.cartel{}` | dibujo que siempre mira a la cámara | `p`, `tam` (alto, o `{ancho, alto}`), `rot` grados, `z` hacia la cámara |
| `E.plano{}` | dibujo fijo en el mundo, se ve de los dos lados | `cf` (mira por su eje Z), `tam` |
| `E.malla{}` | pinceladas con volumen | `v = {"arco_roj_1", "arco_roj_2"}`, `cf`, `esc` (número o Vector3), `gira` |
| `E.luz{}` | luz de verdad | `p`, `r` alcance, `b`, `col` |
| `E.acto(T, f, ret)` | código durante T segundos: `f(u, dt, x)` | |

Comunes: `c` color, `h` nombre del dibujo, `T` cuánto dura, `ret` espera antes de salir, `b` brillo (1 a 3), `fps` cuadros del dibujo por segundo (13 a 17; con 1 queda quieto), `k` por cuál cuadro empieza, `frio = true` para que al irse quede en color y no gris, `tinte` un color fijo sin centro blanco.
`al(u, t)` da la opacidad y `f(u, t, x)` mueve la pieza en cada cuadro (`x.cf`, `x.tam`, `x.esc`, `x.p`, `x.rot`). `u` va de 0 a 1 en la vida de la pieza.

Curvas: `E.sale(u)` arranca rápido y frena (para crecer). `E.sua(a, b, u)` sube suave entre a y b (para irse: `1 - E.sua(.5, 1, u)`).

## Orientar una malla
`E.hacia(p, d, giro)`: marco con el +Y de la malla hacia `d`; `giro` la rota sobre ese eje. Si el golpe tiene izquierda y derecha, armá el marco vos:
```lua
local lado = d:Cross(Vector3.yAxis).Unit                        -- la derecha del que pega (si d no es vertical)
local cf = CFrame.fromMatrix(p, lado, d, lado:Cross(d))         -- X derecha, Y hacia adelante. Z siempre es X:Cross(Y); si no, sale espejado
```

## Ayudas (`G.ayudas`)
`centro(c, p, z, T, o)` fogonazo + sombra + resplandor + luz · `puas(c, p, d, z)` · `aro(c, marco, corre, r0, r1, T, ret, "onda", brillo)` (`corre`: Vector3, cuánto avanza en studs mientras crece; `r0` y `r1`: tamaño al empezar y al terminar) · `polvo(c, p, d, z, cuántas, T, piso)` · `chispas(c, p, d, n)` · `rayos(c, T, cada, function() return lugar end, min, max)` · `talla(p, k, e)` tamaño con tope de pantalla · marcos: `acostado(p, y, giro)` en el piso (con `giro = math.atan2(-d.X, -d.Z)` lo de arriba del dibujo apunta a d), `contra(p, normal, giro)` en una superficie, con el arriba del dibujo para arriba, `axial(p, d)` con la derecha del dibujo hacia d y mirando a la cámara · `perfil(d)` da 1 de costado y 0 mirando a lo largo de d: multiplicá por eso la opacidad de lo `axial`, así no se ve de canto desde atrás · `brota(x, base, alto, grados)` cartel volcado con la base clavada.

## Dibujos que ya hay
- **Láminas:** chorro, corte, rotura, escudo, onda, pique, polvo, filo · media0, media1, media2 (tajos curvos), aro, salpica, alta (llama), niebla, rayas (redonda, del piso; estirada con `tam = {ancho, alto}` marca dirección), grieta, rayo, lazo, destello, halo, veta.
- **Mallas** (cada una con `_roj_`, `_bla_`, `_osc_` y `1`, `2`): arco, helice, corona, cono, estrella (la sombra es `_neg_`). Sueltas: `astillas_osc_1`, `astillas_roj_1`, `motas_1`, `rayom_1` a `4`.

## Orden de un golpe
| Momento | Capa |
|---|---|
| 0 | contacto: `centro` y `puas` |
| 0 a .03 | **masa**: lo que hace único al golpe. Crece con `sale` en los primeros .1 s |
| .02 a .05 | aire: un `aro`, uno solo y más tenue que la masa |
| .03 a .07 | piso: `rotura` o `rayas` |
| todo | rayos sueltos; al final polvo y chispas |

- La malla se va **afinándose**, no transparentándose: `esc` a .05 en su ancho si es una cinta (arco, zarpa); parejo en los tres ejes si envuelve (corona, frente), porque aplastada parece un peine.
- Sombra primero y más grande (1,1), color, y el blanco más chico y que muera antes.
- Revisá la silueta de las láminas y la profundidad de los pinceles por separado antes de combinarlos en HD.

## Cómo está hecho cada uno
| Golpe | La masa |
|---|---|
| gancho | 3 `chorro` desde el mismo punto (derecho y volcados 22°) + medialunas que suben + `helice` finita |
| barrida | malla `arco` que gira 2,6 radianes y frena, sombra atrasada, `filo` por el borde |
| clavada | `corte` parado que baja .05 s antes, `corona` despareja, `rotura` que queda, `astillas` |
| rafaga | un `pique` cada .034 s en lugares distintos y luz pareja, así no titila; cierra con uno grande |
| taladro | malla `helice` girando a 24 rad/s y `cono_bla` adentro como corazón |
| corte | dos `corte` en cruz con .075 s de diferencia, un respiro, y revienta a los .17 s |
| choque | `rotura` pegada a la pared, `cono` corto para afuera, `astillas` que caen, `polvo` |
| bloqueo | `escudo` de costado; visto desde atrás se cambia solo por dos medialunas |
