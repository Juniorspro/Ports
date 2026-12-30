# 59 · Integrar una mejora sin perder el juego


La prueba más útil antes de tocar un lugar es poder abrir una copia sin cambios y reconocer el mismo juego. Contá las instancias y los scripts activos, pero revisá también las rutas de entrada. Encontrar una textura antigua no demuestra que alguien la use. Seguí la cadena que va desde el botón o la tecla hasta el módulo, el efecto instanciado y su limpieza.

## Una corrección delimitada

Supongamos que un aura se queda quieta cuando un personaje se desplaza. Definí primero qué parte debe seguirlo. Medí origen de la masa, coordenadas de la cola y tiempo de vida de los restos. Cambiá el vínculo de la masa y repetí el trayecto. Si el fallo se resolvió, no hace falta reemplazar el mapa, la cámara, el cuerpo ni el inventario.

| Caso | Qué conservar | Qué observar |
|---|---|---|
| Toque sobre cámara y arrastre sobre un botón | Propietario del puntero inicial | El gesto conserva su función. Otro dedo puede atacar. |
| Salto cargado y cancelación | Controles y cámara habituales | Desaparecen capa, sonido, luz y estado de carga. |
| Acción a mitad de carga del recurso | Avatar, ropa y entorno | Una presentación mínima aparece desde el primer uso. |
| Acción compartida | Reloj y resolución del servidor | Un espectador recibe el ambiente, los participantes reciben la cámara indicada. |
| Efectos simultáneos | Valores iniciales y orden de capas | Terminar un efecto no cancela el resto ni restaura un estado ya superado. |
| Actor eliminado | Control y objetivo de cámara actual | No quedan conexiones vivas apuntando a piezas destruidas. |

## Entrega honesta

Un lector de XML puede contar claves, comprobar tiempos y detectar referencias rotas. Una prueba en Blender sirve para el arco de movimiento y la cámara. Ninguna de esas dos observaciones certifica la reproducción en Roblox móvil. Anotá por separado lo que abriste, lo que ejecutaste y lo que falta medir. Ante un pedido de cambios puntuales, una gran diferencia sin explicación en el número de scripts, objetos, colores o sistemas activos obliga a revisar la copia antes de entregar.
