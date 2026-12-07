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
