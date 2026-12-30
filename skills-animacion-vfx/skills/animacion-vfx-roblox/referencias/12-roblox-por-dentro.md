# 12 · Llevarlo a Roblox

## Tres caminos para una animación
| Camino | Cuándo | Cómo |
|---|---|---|
| **KeyframeSequence** (`.rbxmx`) | animaciones de juego que se publican | `horno.py` la escribe → Studio → Animation Editor o guardarla en `AnimSaves` → publicar → `AnimationId` |
| **Clip horneado** (`Clips.luau`) | cinemáticas y combos con giros raros | viaja dentro del juego; lo toca [`Clip.luau`](../scripts/roblox/Clip.luau). No hay que subir nada |
| **Por cuenta** (`Peso.luau`, `R6.luau`) | esperas, inclinaciones, mirar, apoyos | se calcula en cada cuadro |

Se mezclan: el Animator hace la base y en PreSimulation se le suma lo propio.

## Dónde va cada cosa
- **Servidor**: daño, alcance, vida, tiempos de espera. Decide si pegó.
- **Quien pega**: animación, sonido y efecto **al instante**, sin esperar al servidor.
- **Los demás**: un RemoteEvent con lo mínimo (`quién, golpe, punto, dirección`) y cada uno dibuja lo suyo. Nunca mandes partículas ni CFrames por cuadro.
- Validá en el servidor distancia, ritmo y que el golpe exista. El cliente miente.

## Orden en un cuadro
`PreAnimation` (elegir) → Animator → `PreSimulation` (escribir Transform) → física → `PreRender` (cámara, efectos y todo lo que sigue al cuerpo). Un efecto que sigue a la mano desde Heartbeat va un cuadro atrasado.

## Soltar el cuerpo y devolverlo
Durante una cinemática: `HumanoidRootPart.Anchored = true`, `AutoRotate = false`, `PlatformStand` sólo si hace falta. Al terminar, todo vuelve en un `pcall` + vigía. Guardá el estado anterior; no asumas que era el de fábrica.

## Horneado con Lune
[`arma_demo.luau`](../ejemplos/arma_demo.luau) arma un `.rbxl` desde la terminal, sin abrir Studio: `lune run arma_demo.luau Clips.luau ids.json salida.rbxl`. Sirve para probar, comparar y entregar siempre el mismo archivo.

## Emulador
RuStudio (web.rustudio.org) corre un `.rbxl` en el navegador. Buena primera prueba de Luau, poses y capas. **No reemplaza** Studio ni un celular: cambian la luz, el Bloom, la memoria y los permisos de imágenes. La consola muestra `warn`, no siempre `print`, y se calla después de unas cien líneas.
