# Qué cambió desde la primera versión

La primera tenía 28 lecciones y siete ejercicios. No se borró ninguna lección, ficha, ejercicio ni script.

## Se agregó
- **14 lecciones** (29 a 42): ultis, del guion al juego, todo el cuerpo de un juego, golpes de principiante y progreso, actuación fuera de la pelea, control del jugador, efectos a toda calidad, sonido real, interfaz e íconos, objetos en Blender, trampas de Roblox, probar sin Studio, archivos de otros y proyectos largos.
- **Guiones:** un esquive con patada de mula, golpes de diez estilos y del novato, diez semiultis, diez ultis con su sonido y 85 movimientos de héroe, gente y autos.
- **Ejemplos:** las diez ultis y las diez esperas en video, `.blend` y `.rbxmx`, con su hoja de cuadros.
- **Scripts:** fondos con destrucción, desgarros, alas, lobo y dragón dibujados, efectos gigantes, pase final de lente, cocinadores de golpes, semis y movimientos, exportadores y reproductores para Roblox, reacciones a la ropa, historieta, taller de objetos en Blender, medidor de motores y bucles, freno en los bordes y detector de scripts escondidos.
- **`companeras/`:** la skill completa de efectos para Roblox y tres más que se citan.
- 24 correcciones textuales nuevas en la lección 26, con lo que cambió por cada una.

## Se corrigió
| Antes decía o hacía | Ahora | Por qué |
|---|---|---|
| Estallidos de 5 studs como máximo, siempre | en golpes comunes; en una ulti, gigantes | el dueño los pidió a gran escala |
| Efectos de sonido sintetizados | sólo para maquetar; en el juego, grabaciones | «nada de sintetizados» |
| Congelado de 4 o 5 cuadros y cámara lenta | en video; jugando, menos de 3 cuadros y nunca cámara lenta | al jugador se le iba el control |
| Poses clavadas 2 o 3 cuadros | 30 dibujos por segundo | se veía trabado |
| El cocinador de golpes tenía una carpeta fija adentro | anda desde cualquier lado | sólo funcionaba en una computadora |
| Una tabla partida en la lección 27 | entera | se leía cortada |
| «No probado en Roblox» en varias lecciones | dice qué se probó de verdad y qué no | ya corrió en un juego |

## Peso continuo
- **Lección 43**: qué hace que una cinemática se sienta «pum pum pum» y cómo se le da masa al cuerpo sin volverla lenta: intenciones en vez de paradas, resortes por pieza, contactos exactos, ráfagas con smears y cuándo no usar chop.
- **`scripts/juego/Peso.luau`**, con su prueba: los resortes de `rig.py` en Luau, grabados al cargar.
- **`scripts/juego/fluidez.py`**: mide si todo el cuerpo frena junto.
