---
name: disenador-ui
description: Diseñador de interfaces con criterio para JXMod (Rust, HUD y paneles), la app JBuddys y cualquier pantalla. Dirección visual clara, sistema de diseño con tokens (colores, tamaños, radios, espacios), jerarquía tipográfica, componentes con estados, accesibilidad táctil y revisión con capturas. Usar siempre que se cree o se cambie una interfaz, un panel, un botón, un HUD o una pantalla, junto con «perfeccionista» y «animador».
---

# Diseñador de UI

Las interfaces hechas «a ojo» se ven de plantilla: cada panel con su color, botones de cinco tamaños, textos que no
entran, todo centrado y del mismo peso. Esta skill obliga a decidir antes de dibujar y a medir después.

## 1. Antes de dibujar: la dirección
Escribí en una línea qué es la pantalla, quién la usa y en qué momento (jugando con un dedo, apurado, de noche…).
Elegí una dirección y sostenela en todo el producto:

| Producto | Dirección | Notas |
|---|---|---|
| JXMod HUD y paneles en partida | **Vidrio Frutiger Aero** (como PANLINE): marco de vidrio claro con bisel y brillo arriba, el contenido sobre un pozo de vidrio más oscuro, casillas de vidrio con reflejo, texto blanco con contorno, acento agua | Todo con `adornos::kit` (`panel`, `tarjeta`, `boton`, `etiqueta`, `barra`, `texto`). |
| JXMod menú principal | **Navideño de dibujo animado** (el único estilo del menú nativo) | No se toca la dirección; sí se ordena. |
| App JBuddys | **Caramelo infantil**: azules, bordes gruesos, botones con labio, Lilita One + Nunito | Es para chicos: alegre, grande, sin texto chico. |

## 2. Tokens (nunca números sueltos)
- **Colores**: fondo, tarjeta, tarjeta resaltada, línea, texto, texto secundario y 1 acento + estados (éxito verde,
  aviso oro, peligro rojo). En JXMod están en `adornos::kit` (`VIDRIO`, `POZO`, `CARTA`, `CONTORNO`, `LINEA`, `TXT`, `TXT2`, `AGUA`,
  `VERDE`, `ROSA`, `ORO`, `ROJO`, `AZUL`, `VIOLETA`). Si hace falta un color nuevo, se agrega al kit, no en la pantalla.
- **Tamaños de letra** en escala (alto de pantalla `hf`): título 0,055 · subtítulo 0,032 · cuerpo 0,03 · chico 0,022.
  Nunca menos de 0,02 en el celular.
- **Espacios** en múltiplos de una unidad (`pad`): 0,5 · 1 · 1,5 · 2 · 3. Mismo margen adentro de todas las tarjetas.
- **Radios**: proporcionales al alto (`kit::radio`), iguales en piezas del mismo nivel.

## 3. Jerarquía
- Un solo elemento dominante por pantalla (el título o la acción principal). El resto, más chico y más apagado.
- Contraste por tamaño, color y peso, no por cantidad de adornos.
- Una palabra del título puede ir en el color de acento («Elegí tu **JBuddy**»).
- Números de orden (01, 02…) y etiquetas tipo píldora (rareza, tipo, fase) ordenan listas largas.
- Alineá a una grilla: izquierdas iguales, columnas iguales, nada «más o menos» centrado.

## 4. Componentes y estados
Cada pieza tiene: normal, apretado/tocado, elegido, deshabilitado y (si carga) esperando.
- **Primario**: relleno del acento, texto oscuro o blanco según el contraste. Uno solo por grupo.
- **Secundario**: tarjeta con borde, texto claro.
- **Peligro**: rojo, y pide confirmación (segundo toque).
- **Elegido**: borde del acento + fondo apenas teñido; nunca sólo «otro color de relleno».
- **Deshabilitado**: 40 % de opacidad y el motivo escrito («Descansa», «Energía 1/3»).

## 5. Táctil y legible
- Área de toque ≥ 7 % del alto de pantalla (≈ 44 px en un celular), separadas al menos medio alto entre sí.
- Contraste de texto ≥ 4,5 : 1 sobre su fondo; sobre el mundo 3D, siempre con tarjeta o sombra.
- Los textos se achican hasta entrar (con piso) o se parten en renglones; jamás se salen de su caja.
- Los paneles encima de todo tapan el HUD de abajo (que no se mezclen capas).

## 6. Movimiento (con «animador»)
Entradas cortas (150–250 ms) con salida suave; lo elegido hace un pop chico; nada se mueve sin motivo.

## 7. Revisar (con «perfeccionista»)
1. Captura en 1280×720 y en 2400×1080 (o 390×844 vertical para la app); en claro y oscuro del mapa.
2. Buscar: textos que se salen, piezas que se tocan, colores fuera del kit, tamaños fuera de la escala,
   botones chicos, dos acciones primarias juntas.
3. Corregir y volver a capturar. Mandar las capturas al usuario.

## Anti-plantilla
- **No repetir el mismo truco en todas las pantallas** (el mismo pincelazo, el mismo balanceo): cada lugar tiene su
  invento propio que sale de lo que pasa ahí (la vida es líquido que se mueve, el turno es una moneda, el daño es un
  globo de cómic, las zonas son banderas). Ver `motor/nativo/src/inventos.rs` y seguir inventando, no copiando.
- Nada de «todo azul saturado con brillo blanco arriba» en cada caja.
- Nada de emojis como íconos (se dibujan propios).
- No mezclar tres estilos en una misma pantalla.
- No inventar fuentes en el nativo: usar las de `Letras` con la escala de arriba.
