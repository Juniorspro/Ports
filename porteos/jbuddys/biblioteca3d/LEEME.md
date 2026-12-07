# Biblioteca 3D

Modelos propios, hechos con código, para reusar en cualquier escena (JBuddys, los cortos del grabador o JXMod).

Cada modelo está en dos formas:
- **Fuente JS**: una función `(kit, opciones) → THREE.Group`. El kit (`comun.js`) agrega, si se pide, el temblor de vértices estilo PS1.
- **GLB**: el modelo listo para cualquier motor (three.js, Blender, JXMod en Rust). Se regeneran abriendo `exportar.html`.

Todo es original: las marcas de los productos son inventadas y ninguna textura sale de otro juego.

## Tienda (`tienda/`)
| Modelo | Fuente | GLB |
|---|---|---|
| Minimercado completo (local, fachada, galería, góndolas, mostrador, heladeras, luces) | `minimercado.js` → `minimercado()` | `minimercado.glb` |
| Góndola de doble cara con mercadería | `tienda.js` → `gondola()` | `gondola.glb` |
| Estantería de pared | `gondola({ doble: false })` | `estanteria_pared.glb` |
| Mostrador (vidriera de golosinas, caja, exhibidor) | `mostrador()` | `mostrador.glb` |
| Caja registradora | `cajaRegistradora()` | `caja_registradora.glb` |
| Vidriera de golosinas | `vidrieraGolosinas()` | `vidriera_golosinas.glb` |
| Heladera de bebidas (puertas de vidrio, luz) | `heladera()` | `heladera_bebidas.glb` |
| Estantes colgados de pared | `estanteColgado()` | `estante_colgado.glb` |
| Aire acondicionado split | `aireSplit()` | `aire_split.glb` |
| Puertas corredizas empañadas (con `abrir(k)`) | `puertasCorredizas()` | `puertas_corredizas.glb` |
| Galería de la entrada (máquinas de chicles, cartelera, planta) | `galeria()` | `galeria_entrada.glb` |
| Cartel colgante de pasillo | `cartelPasillo(texto)` | `cartel_pasillo.glb` |

## Vehículos (`vehiculos/`, fuente en `exterior/exterior.js`)
| Modelo | Fuente | GLB |
|---|---|---|
| Sedán PS1 | `auto({ tipo: 'sedan' })` | `sedan.glb` |
| Hatchback PS1 | `auto({ tipo: 'hatch' })` | `hatchback.glb` |
| Camioneta PS1 | `auto({ tipo: 'camioneta' })` | `camioneta.glb` |

## Vegetación (`vegetacion/`, fuente en `exterior/exterior.js`)
| Modelo | Fuente | GLB |
|---|---|---|
| Pino (se mueve con el viento) | `pino()` | `pino.glb` |
| Árbol de hoja (se mueve con el viento) | `arbol()` | `arbol.glb` |
| Bosque al azar | `bosque()` | — |

## Exterior (`exterior/`)
| Modelo | Fuente | GLB |
|---|---|---|
| Farola de estacionamiento con luz de sodio | `farola()` | `farola.glb` |
| Estacionamiento (asfalto, líneas, topes) | `estacionamiento()` | `estacionamiento.glb` |
| Cielo de noche (estrellas, Vía Láctea, luna) | `cieloNoche()` | — (es un shader) |

El viento de los árboles y el cielo funcionan en las fuentes JS. En los GLB, árboles y cielo quedan quietos.

## Texturas de foto (`texturas/`, generadas con Rezona Lab)
Para que los modelos se vean reales, en vez de colores pintados:
- `interior/`: piso de baldosas, techo de placas, pared.
- `tienda/`: estanterías llenas (snacks, bebidas, almacén, limpieza), la pared de atrás de la caja, la vidriera de golosinas y la heladera de bebidas.
- `exterior/`: asfalto y vereda.
- `vegetacion/`: pinos, árboles y arbustos con alfa, para usarlos de lámina.
- `vehiculos/`: sedán, hatchback y camioneta de atrás en tres cuartos, con alfa.
- `cielos/`: noche con la Vía Láctea y el bosque en el horizonte.

Uso:
- `minimercado(kit, { fotos: { piso, techo, pared, vereda, snacks, bebidas, almacen, limpieza, heladera, atras, vidriera } })`.
- `gondola(kit, { foto })`, `heladera(kit, { foto })` y `estacionamiento(kit, { foto })`.
- `lamina(kit, foto, { alto })` para árboles y autos, y `cieloFoto(kit, foto)` para el cielo.
