# 08 · Polvo, humo, tinta y destrucción

## Tres cosas distintas
| | Nace | Se mueve | Muere |
|---|---|---|---|
| **Golpe seco** | aro bajo en el contacto | corre por el piso y se frena | 0,5–1,1 s |
| **Arrastre** | donde pasó el pie | queda atrás | 0,6 s |
| **Humo** | después del golpe | sube y se abre | se deshace por huecos |

[`Polvo.luau`](../scripts/roblox/Polvo.luau) trae los dos primeros. El color sale **del suelo** (`raycast.Instance.Color`). Usá hojas pintadas, no el humo de fábrica: su borde redondo se reconoce enseguida.

## Tinta
Manchas negras con borde claro, 2 o 3 cuadros. En 3D funcionan bien varias esferas achatadas y juntas: se unen en una sola silueta y no dependen del ángulo. Sirve para separar un efecto claro de un cielo claro.

## Romper cosas sin que queden raras
- Se rompe en **trozos de su mismo color y material**. El color se lee de la cara más clara.
- Lo fino (caños, cantos) se corta en tramos cortos con la tapa oscura en el corte; nunca a lo largo.
- Lo que pierde el apoyo se cae. Al final de cada golpe revisá si quedó algo flotando.
- El pedazo original desaparece **en el mismo cuadro** en que nacen los trozos. Con él se van su sombra y su choque.
- Los trozos salen en la dirección del golpe, con 20–30 % de dispersión, y giran según su tamaño: los chicos, más.
- Los quietos se anclan. Se despiertan si los golpean. Los chicos no hacen sombra.

## Árboles y postes
Se parten arriba de la base, vuelcan **sobre ella** y tardan en arrancar: `α = 3·g·sen(a) / 2H`. Golpean, rebotan apenas (16 %) y levantan polvo a lo largo, no en un punto. [`Caida.luau`](../scripts/roblox/Caida.luau) hace la cuenta y avisa con `alTocar`.

## Cráteres y grietas
Cortalos en el borde del piso: una grieta flotando en la esquina de un techo delata todo. Rayá hacia abajo en cada punta y si no hay suelo, no se dibuja. Escombros en anillo desparejo, los más grandes cerca del centro.

## Presupuesto
| Nivel de gráficos | Trozos vivos | Duran |
|---|---|---|
| 1–3 | 25 | 3 s |
| 4–7 | 60 | 5 s |
| 8–10 | 120 | 8 s |

Nada en cola: lo que no entra, no nace.
