---
name: animacion-vfx-roblox
description: Skill completa y práctica de animación R6, efectos (VFX) y gráficos para Roblox, con herramientas que corren. Poses codo→mano y rodilla→pie, peso, tiempo y smears; golpes, combos, reacciones, caídas, caminata y esperas; cámara y cinemáticas; impactos por capas, auras de fuego, polvo, tinta y destrucción; hojas de dibujos (atlas); luz, bloom y luz volumétrica; escenarios y modelado en Blender; rendimiento, carga, sonido, interfaz de celular y publicación por Open Cloud. Usar cuando pidan animar, mejorar, corregir o revisar algo de Roblox o Blender con personajes de bloques; cuando algo se vea robótico, duro, sin peso, plano, quemado de blanco o lento; o cuando pidan golpes, combos, auras, impactos, estelas, cámaras, iluminación u optimización.
---

# Animación, VFX y gráficos para Roblox

Todo lo que se hace acá se juzga **en movimiento y mirando la imagen**, no leyendo el código.

## Las diez reglas
1. **Brazo = codo → mano. Pierna = rodilla → pie.** Dos puntas y una torsión, nunca un palo desde el hombro o la cadera.
2. **Pesado en la carga, rápido en la descarga y nunca todo el cuerpo parado a la vez.**
3. Torso primero; después un brazo, el otro, la cabeza y la tela. Nunca dos en el mismo cuadro, salvo en el contacto.
4. El cuerpo llega al golpe; el brazo no se estira para alcanzar. Contacto a menos de 0,05 studs.
5. Un golpe son 8 a 10 capas y cada una tiene su reloj. Se escriben en función de los segundos desde el contacto.
6. Los efectos viven **en el mundo**, no pegados a la cámara. Lo grande va detrás del cuerpo y la cara siempre se ve.
7. Un solo dueño para la luz y el Bloom. Umbral mayor que 2. Se revisa con gráficos en 1 y en 10.
8. Nada se crea durante la pelea: se reserva y se recicla.
9. El movimiento va antes que el efecto. Un destello no salva un cuerpo duro.
10. Se mira la tira de cuadros antes de mostrar, y se dice qué se probó y dónde.

## Qué leer
| Pedido | Guía |
|---|---|
| Poses, medidas del rig, silueta | [01](referencias/01-cuerpo-r6.md) |
| Tiempo, peso, resortes, smears, chop | [02](referencias/02-tiempo-peso-smears.md) |
| Golpes, combos, reacciones, caídas | [03](referencias/03-golpes-y-combos.md) |
| Caminar, correr, saltar, esperar, sentarse | [04](referencias/04-caminar-esperar-saltar.md) |
| Cámara, cinemáticas, escenas en vivo | [05](referencias/05-camara-y-cinematica.md) |
| Impactos por capas, tajos, blanco y negro | [06](referencias/06-vfx-de-golpes.md) |
| Auras, fuego, identidad de un poder | [07](referencias/07-auras-y-fuego.md) |
| Polvo, humo, tinta, romper cosas, árboles | [08](referencias/08-polvo-tinta-y-destruccion.md) |
| Luz, bloom, cielo, clima, luz volumétrica | [09](referencias/09-luz-y-graficos.md) |
| Escenarios, objetos, modelado, exportar | [10](referencias/10-escenarios-y-modelado.md) |
| FPS bajos, carga lenta, niveles de gráficos | [11](referencias/11-rendimiento-y-carga.md) |
| KeyframeSequence, servidor y cliente, orden del cuadro | [12](referencias/12-roblox-por-dentro.md) |
| Subir imágenes, sonidos y versiones; la clave | [13](referencias/13-publicar-y-claves.md) |
| Sonido por capas y sincronía | [14](referencias/14-sonido.md) |
| Botones, táctil, pantalla | [15](referencias/15-pantalla-y-celular.md) |
| De texto a Blender y a video | [16](referencias/16-blender.md) |
| Estudiar un video sin copiarlo | [17](referencias/17-estudiar-referencias.md) |
| **Algo se ve mal** | [18 · síntoma → causa → arreglo](referencias/18-probar-y-corregir.md) |

Para ir a fondo en un solo tema están las [61 lecciones](lecciones/README.md). Las que mandan: [62](lecciones/62-animar-r6-goty.md) y [65](lecciones/65-suelto-pesado-y-rapido.md) (suelto, pesado y rápido), [05](lecciones/05-los-brazos.md) y [63](lecciones/63-las-piernas-canillas-sueltas.md) (brazos y piernas) y [64](lecciones/64-vfx-de-punta-a-punta.md) (VFX). Del resto, leé sólo la que haga falta.

## Herramientas
| Quiero | Corro |
|---|---|
| Ver o reusar una animación ya hecha (292, con guion, tira y clip `.rbxm`) | [`animaciones/README.md`](animaciones/README.md) |
| Recocinar la biblioteca | `python3 scripts/blender/biblioteca.py golpes:ka` · `python3 scripts/actuacion/nuevas.py boxeo` |
| Animar un golpe, combo, espera o caminata | copiá [`ejemplos/practica.py`](ejemplos/practica.py), cambialo y `python3 scripts/actuacion/horno.py mi_guion.py salida/` → tira `.jpg`, `.rbxmx`, `Clips.luau` y `medidas.txt` |
| Hojas de golpes con mis colores | `python3 scripts/atlas/golpes.py --juego azul --sale hojas/` |
| Hojas de fuego | `python3 scripts/atlas/llamas.py --juego azul --sale hojas/` |
| Ver todo junto en un lugar | `lune run ejemplos/arma_demo.luau Clips.luau ids.json demo.rbxl` |
| Subir hojas, sonidos o una versión | `python3 scripts/nube/nube.py --help` (sin `--si` es un ensayo) |
| Escena de Blender desde un texto | `python3 scripts/blender/escena.py guion.txt salida.blend` |
| Pasar esa escena a Roblox | `python3 scripts/blender/a_roblox.py guion.txt A salida.rbxmx` |
| Modelo orgánico liviano | `python3 scripts/modelado/suave.py salida.obj 2500` |
| Que todo compile | `lune run scripts/prueba/compila.luau scripts ejemplos` |
| Medir la fluidez de un video | `python3 scripts/prueba/fluidez.py video.mp4` |

Instalar: `pip install numpy opencv-python scipy scikit-image fast-simplification bpy` y [Lune](https://github.com/lune-org/lune/releases) 0.10.2 o más nuevo.

## Módulos de Roblox ([`scripts/roblox/`](scripts/roblox/))
`R6` cuerpo por puntas · `Clip` toca lo horneado · `Peso` resortes · `Smear` · `Dibujo` motor de dibujo que recicla · `Impacto` golpes por capas · `Aura` · `Polvo` · `Camara` golpe de cámara · `Luz` · `Volumetrica` · `Caida` gravedad y árboles · `Borde` · `Precarga`. Cada uno explica su uso arriba. El ejemplo que los junta es [`demo.client.luau`](ejemplos/demo.client.luau).

```lua
D.hojas(ids); local A = Aura.nueva("azul")
RunService.PreRender:Connect(function()
	local t, cam = os.clock(), workspace.CurrentCamera
	D.ini()
	Aura.dibuja(A, raiz.CFrame, piso, cam, t, 1)
	if t - tGolpe < 1.4 then Impacto.golpe(golpe, t - tGolpe, cam) end
	D.fin()
end)
```

## Cómo trabajar un pedido
1. **Entendé qué se pide** y mirá lo que ya existe. Trabajá sobre una copia. No toques daño, mapa ni controles si no lo pidieron.
2. **Escribí la intención** en una línea por tramo: quién, qué verbo, por qué.
3. **Cuerpo primero.** Torso solo, después apoyos, después brazos. Horneá y mirá la tira.
4. **Corregí la causa**, no el cuadro: si un brazo está duro, casi siempre falta desfase en toda la pieza.
5. **Efectos encima**, naciendo del contacto real. Primero la silueta grande, después las capas chicas.
6. **Luz y cámara.** Que se lean los dos personajes en el contacto.
7. **Medí**: contacto, pie apoyado, piezas por cuadro, FPS.
8. **Revisá** con la lista de la [guía 18](referencias/18-probar-y-corregir.md) y mostrá cuadros seguidos.

## Cuidados
- La clave de Roblox no va en código, capturas ni repositorios. No subas ni publiques nada sin permiso de quien es dueño de la cuenta.
- Sonidos, música, modelos y personajes: propios o con licencia. De una referencia se toman tiempos y principios, no el personaje.
- Destellos seguidos molestan y pueden hacer mal: uno o dos por golpe clave, y una opción para apagarlos.
- Un modelo de otro se revisa antes de abrirlo en un juego: buscá scripts escondidos.
