# 11 · Rendimiento y carga

## Medí antes de tocar
Abrí el MicroProfiler (Ctrl+F6 en PC; en celular, desde el menú de ajustes con la consola). Anotá: cuadros por segundo, el peor cuadro, draw calls, triángulos y memoria. Cambiá **una** cosa y volvé a medir en el mismo lugar.

| Objetivo | Celular medio | PC |
|---|---|---|
| Cuadro | 16,6 ms (60) o 33 ms (30) parejos | 16,6 ms |
| Draw calls | < 500 | < 1.500 |
| Triángulos a la vista | < 400 mil | < 2 millones |
| Partículas vivas | < 300 | < 1.500 |
| Piezas del efecto por golpe | < 100 | < 100 |

Un cuadro de 80 ms cada segundo se siente peor que 30 constantes.

## Lo que más gasta
1. **Crear y destruir durante la pelea.** Reservá todo antes y reciclá. `Dibujo.luau` lo hace solo.
2. **Transparente sobre transparente.** Pocas capas grandes antes que muchas. Recortá el aire de los dibujos.
3. **Imágenes grandes.** 1024×1024 ocupa unos 4 MB sin comprimir. Compartí hojas.
4. **Luces con sombra.** Una o dos a la vez. Las demás, sin sombra o fingidas con un dibujo.
5. **Física de cosas quietas.** `Anchored` y sin `CanTouch`/`CanQuery` si no hacen falta.
6. **Bucles en Heartbeat por objeto.** Un solo bucle que recorra una lista.
7. **Raycasts.** Repartilos: 9 por cuadro alcanzan para una grilla de 84.

## Según el nivel de gráficos
Sacá primero lo que no cambia la lectura: residuos → segunda masa → aros extra → chispas. Nunca el contacto. Si el promedio baja de 42 por segundo durante 3 s, apagá el extra más caro y no lo pruebes de nuevo hasta los 25 s.

## Carga que no falla ([`Precarga.luau`](../scripts/roblox/Precarga.luau))
- La lista es **lo que se usa de verdad**, no `game:GetDescendants()`. Recorrer todo mete miles de cosas y nunca termina.
- De a tandas de 20 a 40 con `ContentProvider:PreloadAsync`, y dos reintentos para lo que falla.
- Se sigue al 95 % o a los 25 s, lo que llegue primero. Nadie queda encerrado por una imagen.
- `PreloadAsync` baja la imagen, pero **no siempre la deja lista para dibujar**. Mostrala una vez, casi transparente (0,98) y dentro de la pantalla, durante la carga.
- La barra avanza por peso, no por cantidad.
- Lo esencial del poder elegido primero; lo demás, de fondo mientras se juega.

## Limpieza
Cada efecto tiene un final y una cancelación. Al morir, cambiar de poder o reaparecer se llama a `limpia()`. Contá las piezas antes y después de 50 golpes: tiene que dar lo mismo.
