# Taller de dibujo de golpes

Esta sección conserva la biblioteca de ocho golpes y el exportador del taller original. Usala para dibujar y probar una receta en aislamiento. Para las 16 auras, los 12 ataques y las técnicas de la edición HD, empezá en [Fulgor 4.1](../Fulgor/LEEME.md). Los dos ejemplos usan el nombre VfxGolpes. Mantenelos en proyectos de prueba diferentes.

La prueba de escritorio usa [Lune](https://lune-org.github.io/docs/) en el PATH o la variable LUNE con su ruta. La versión probada del intérprete es 0.11.2. El simulador viene como código fuente. La vista previa en imágenes usa OpenGL por EGL. Las recetas se ejecutan como código, así que revisá cada archivo antes de usarlo. La vista previa del taller es una aproximación independiente del cliente de Roblox.

## Elegí el paso
| Pedido | Archivo |
|---|---|
| Meterlos en un juego | [pasos/3-importar.md](pasos/3-importar.md) y [pasos/4-llamar.md](pasos/4-llamar.md) |
| Golpe nuevo con los dibujos que ya hay (sin Blender) | [pasos/5-armar-un-golpe.md](pasos/5-armar-un-golpe.md) + `ejemplos/2-sin-blender/receta.luau` |
| Golpe nuevo con dibujos propios | pasos [1](pasos/1-dibujar.md), [2](pasos/2-exportar.md) y [5](pasos/5-armar-un-golpe.md) + los dos archivos de `ejemplos/3-desde-cero/` |
| Se ve mal o no aparece | [pasos/6-arreglar.md](pasos/6-arreglar.md) |

Evitá volcar por completo `biblioteca/`, `VfxGolpes.rbxmx` ni `herramientas/roblox-falso.luau`: son datos y llenan el contexto. De `codigo/GolpesR.luau` leé sólo la función que vayas a tocar (`grep -n "function M\." codigo/GolpesR.luau`).

## El camino entero (desde la carpeta taller, en Linux)
Esto corre el ejemplo 3. Para un golpe tuyo, copiá sus dos archivos a una carpeta **fuera de la skill** (`E`) y elegí dónde sale todo (`S`).
```bash
python3 -m pip install bpy numpy scipy opencv-python-headless moderngl
lune --version
E=ejemplos/3-desde-cero
S=$(mktemp -d)
python3 herramientas/hace.py $E/dibujos.py $S --nombre zarpazo --receta $E/receta.luau          # 1 y 2: dibuja y empaqueta
python3 herramientas/mira.py zarpazo $S/ver.jpg --receta $E/receta.luau --extra $S               # mirar cuadros quietos (hoja.jpg muestra las láminas)
python3 herramientas/mira.py zarpazo - --receta $E/receta.luau --extra $S                        # probar que no falle en ningún nivel
python3 herramientas/modelo.py $S/VfxGolpes.rbxmx --extra $S --receta $E/receta.luau             # 3: lo que se arrastra a Studio
```


## Dirección de arte

1. Separá contacto, masa, aire, respuesta del entorno y residuo.
2. Repartí los cortes con ritmos y anchos irregulares. Mantené un hueco junto al brazo conductor.
3. Al morir la pincelada, estrechala desde la cola. Evitá convertir todo el color en gris.
4. Reservá el blanco a la cresta del impacto y al rebote de luz en el piso.
5. Ensayá un golpe de 0,20 a 0,50 s. La marca de rotura y el polvo pueden seguir hasta los 1,30 s.
6. Conservá el alcance, el daño y los controles del juego.

## Antes de entregar

Probá el efecto en HD con las opciones siguientes del simulador. Compará contra [las ocho recetas base](laminas/los-ocho.jpg).

~~~bash
python3 herramientas/mira.py gancho /tmp/gancho.jpg --cam costado --nivel 2
python3 herramientas/mira.py gancho /tmp/gancho-espalda.jpg --cam atras --nivel 2
python3 herramientas/mira.py gancho -
~~~

En el simulador de escritorio el barrido de compatibilidad recorre niveles históricos del motor de dibujo. Fulgor 4.1 en Play usa los atlas HD. Para decidir sobre el brillo y el rendimiento final, probá la publicación en el equipo de destino.
