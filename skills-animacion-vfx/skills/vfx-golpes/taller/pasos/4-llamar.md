# 4. Llamar los efectos desde un script
Siempre del lado del jugador (LocalScript). El servidor sólo avisa «este golpe conectó acá» y cada jugador lo dibuja. Código completo: `ejemplos/1-usar/ejemplo.luau`.
```lua
local caja = game.ReplicatedStorage:WaitForChild("VfxGolpes")
local E = require(caja.Energia); local Carga = require(caja.Carga)
E.armar(workspace); E.nivel = 2; Carga.nivel = 2                  -- 2 alto, 1 medio, 0 bajo
local G = require(caja.GolpesR)(E); local R = require(caja.EnergiaR)(E)
task.spawn(Carga.arma, E, caja.Biblioteca)
game:GetService("RunService").RenderStepped:Connect(function(dt) if E.vivos > 0 or E.pend then E.paso(math.min(dt, .05)) end end)
local azul = E.paleta("azul", Color3.fromRGB(60, 140, 255))       -- un color alcanza: de ahí salen los cinco tonos
G.gancho(azul, contacto, Vector3.yAxis, 3, { y = alturaDelPiso })
```
`E.armar`, la carga y el `RenderStepped` van **una sola vez**. Sin `E.paso` en cada cuadro no se ve nada.

## Los ocho golpes: `G.nombre(color, p, d, fuerza, opciones)`
| Nombre | Para | `p` | `d` |
|---|---|---|---|
| gancho | uppercut, lo que levanta | contacto | hacia arriba |
| barrida | patada giratoria | **cintura del que pega** | donde termina la patada; `r` alcance, `gira` 1 o -1 |
| clavada | martillazo al piso | contacto | hacia abajo |
| rafaga | seguidilla entera | contacto | del que pega al golpeado; `T` duración |
| taladro | lo que atraviesa | **de dónde sale** | hacia dónde va; `L` largo |
| corte | zarpazo, espada | contacto | del que pega al golpeado |
| choque | contra pared, auto o piso | **punto en la superficie** | **la normal** (`rayo.Normal`) |
| bloqueo | la guardia aguanta | adelante del que se cubre | hacia el que pega |

- `fuerza`: 1 común, 2 fuerte, 3 remate (con el 3 hay un destello en blanco y negro de .045 s; `E.sinImpacto = true` lo apaga).
- `opciones`: `y` altura del piso (sin eso no dibuja en el piso), `e` tamaño, `ajeno = true` si el golpe es de otro jugador.
- Seguidilla atada a los golpes de verdad: `G.pique(color, p, d, tamaño)` en cada contacto, en vez de `rafaga`.

## Los de antes: `R`
`R.golpe(color, p, d, fuerza, {y=})` · `R.estallido(color, p, radio, {y=})` · `R.disparo(color, function() return mano end, d, segundos, {y=})` · `local apaga = R.aura(color, { p = pies, v = velocidad, I = 1, y = piso })`: actualizá esa tabla en cada cuadro y llamá `apaga()` para cortarla.

## Un golpe tuyo
```lua
local Mio = require(caja.Receta)(E, G)
Mio.zarpazo(azul, contacto, direccion, 2, { y = piso })
```
`Receta` es el módulo que mete `modelo.py --receta`. Tus dibujos (`P_zarpazo_h` y `P_zarpazo_m`) se cargan solos por estar en `Biblioteca`.
