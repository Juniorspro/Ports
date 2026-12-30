# 07 · Auras, fuego y energía

## Lo que suele salir mal
Un dibujo grande detrás del personaje que gira con la cámara. De costado se ve plano, de atrás tapa y al moverse parece una calcomanía.

## Receta: un anillo de fogatas clavadas en el mundo ([`Aura.luau`](../scripts/roblox/Aura.luau))
1. De 12 a 16 llamas anchas en círculo, a 1,7–1,9 studs del centro. La base arranca un poco enterrada.
2. **La altura depende de dónde está cada una respecto de la cámara**: atrás 1 · costados .87 · adelante .15 a .20. Así rodea sin tapar la cara ni las manos.
3. Cada placa gira sobre su eje vertical: `ancho = y:Cross(haciaLaCámara)`. Se queda en su lugar, no sigue la cámara y no cruza el cuerpo.
4. Cada llama tiene su reloj, su largo de vida y su familia de dibujos. Dos vecinas nunca muestran lo mismo.
5. Ocho dibujos por llama: nace, crece, se corta y se va. La base se despega antes de apagarse.
6. Colores: borde hondo, cuerpo saturado y corazón claro. El blanco es una hebra.
7. Brasas que suben frenándose y una luz baja **detrás** del cuerpo.
8. Si bajan los cuadros por segundo, se sacan llamas de los costados. Las de atrás, al final.

## Reglas de comportamiento
- **Reloj propio y constante.** El fuego no se frena con la pausa del golpe, no rebota y no respira con el cuerpo. Tamaño fijo; sólo cambia al encender y al apagar.
- La alimentación sigue al cuerpo con un filtro corto; las puntas se atrasan y lo que se soltó queda en el mundo.
- Para jugar, la mitad del tamaño de la cinemática.
- Cenital: altura pareja, si no el anillo se ve cortado.
- La tira tiene que cerrar: la diferencia entre el último dibujo y el primero es igual a la de dos vecinos.

## Identidad de cada poder
No alcanza con cambiar el color. Cambiá **cómo se mueve**: hebras finas y altas (veloz), mechones anchos y bajos (pesado), anillos lentos (control), rayos que saltan por la ropa (tensión), pétalos u hojas (calma). Dos rasgos fuertes por poder y el resto en silencio.

## Capas para sumar, de a una
Resplandor en el piso · lazos rotos que cambian de forma · descargas pegadas a la ropa · medias lunas a distintas alturas · tinta oscura que sube · distorsión de color en el borde. Cada capa se prueba sola sobre fondo claro y oscuro.

## Fuego dibujado
[`llamas.py`](../scripts/atlas/llamas.py) pinta 3 familias de 8 dibujos, 512×1024, con la paleta que le pases. Trabaja con distancia más ruido que sube: la forma se rompe en hebras de verdad, no se vuelve transparente.

Más: [aura con volumen](../lecciones/53-aura-con-volumen.md) · [fuego que se rompe](../lecciones/54-fuego-que-se-rompe.md)
