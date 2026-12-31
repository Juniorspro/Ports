---
name: animacion-dedos
description: Animar manos y dedos de verdad en Roblox, Blender o por código (R6 con mano agregada, esqueletos, monstruos, primera persona). Trae el rig de palma + 5 dedos con 3 falanges, 14 poses resueltas, el orden en que cierran y abren los dedos, agarre medido contra el mango real, pinza que cierra, líneas de tiempo por gesto, dedos con vida propia, límites de muñeca y de arma, y scripts para mirar y medir la mano sin abrir Studio. Usar siempre que se vea una mano, un puño, un agarre, un arma en la mano, alguien que señala, toma, suelta, se rasca o lanza algo; cuando digan «los dedos están duros», «parece un tenedor», «la mano atraviesa la espada» o «la espada se va para atrás». Va junto con «animacion-roblox» y «perfeccionista».
---

# Animación de dedos

La cara dice qué siente el personaje; la mano dice si es verdad. Una mano quieta y abierta en un cuerpo bien animado
se lee como un guante de goma. Esta skill sale de un trabajo real: calaveras con espada y con pólvora, 24 gestos,
que el dueño rechazó dos veces («los dedos no se animan», «la espada se va para atrás») hasta que quedó bien.

![las 14 poses](laminas/poses.jpg)

## Memoria · las once reglas

1. **Los cuatro dedos nunca hacen lo mismo a la vez.** Distinto ángulo, distinto momento. Si los cuatro nudillos dan
   igual, es un tenedor.
2. **Al cerrar entra primero el meñique; al abrir sale primero el índice.** El pulgar cierra último y abre primero.
3. **La punta no se mueve sola**: dobla unas 2/3 partes de lo que dobla la articulación del medio.
4. **La mano se abre antes de llegar** y más grande que el objeto: la apertura máxima cae cerca del 60 % del viaje.
   Después cierra mientras termina de llegar. Nunca llega y recién ahí abre.
5. **Todo agarre se resuelve contra el objeto real** (radio e inclinación del mango), no a ojo.
6. **La muñeca manda y los dedos llegan tarde.** Los de afuera (anular y meñique), más tarde y con más rebote.
7. **En reposo la palma mira al cuerpo** y los dedos caen en escalera: el índice casi derecho, el meñique más cerrado.
8. **Cada gesto lleva su línea de tiempo de mano**, escrita aparte de la del cuerpo, con 4 a 8 cambios.
9. **Una pose se sostiene, no se congela**: respira, tamborilea sobre el mango, aprieta un poco antes del golpe.
10. **Se mira de cerca, en tira de cuadros, y se mide.** De lejos todas las manos parecen buenas.
11. **El filo va adelante, nunca el plano.** El giro de la hoja sale de hacia dónde viaja, no de la pose de la mano (04).

## Camino de trabajo

1. **Rig.** Palma separada del antebrazo y 15 falanges (`referencias/01-rig.md`). Con un solo bloque «mano» no hay nada
   que animar: primero se cambia el modelo.
2. **Poses.** Partí de las 14 de `scripts/poses.json`. Antes de inventar una nueva, mirá si es una de esas con un dedo
   cambiado: `referencias/02-poses.md`.
3. **Contacto.** ¿Hay un mango? `agarre.py radio inclinación`. ¿Hay algo chico? `mano.py pinza grosor`.
4. **Línea de tiempo.** `{ instante, "pose", cuánto tarda }` por mano. Recetas en `referencias/03-tiempos.md`.
5. **Vida.** `Dedos.vida` agrega atraso, respiración y tamborileo encima, sin tocar las claves.
6. **Mirar.** `mano.py tira` para la mano suelta; después el gesto entero con la cámara pegada a la mano.
7. **Medir.** `mano.py mide`, y con arma los tres controles de `referencias/04-armas-y-muneca.md`.

## Scripts

Todo corre con Python (numpy y opencv) desde `scripts/`.

| Archivo | Para qué |
|---|---|
| `Dedos.luau` | Módulo listo para Roblox, sin dependencias: poses, mezcla escalonada, línea de tiempo, vida propia y la cuenta final de las 15 falanges |
| `poses.json` | Las mismas 14 poses en números, para Blender u otro motor |
| `mano.py poses salida.jpg` | Lámina de todas las poses, palma y dorso |
| `mano.py tira salida.jpg "abierta .3 .18; pinza .66 .2; susto 1.2 .05"` | Una línea de tiempo en cuadros seguidos |
| `mano.py mide` | Rangos humanos, regla de la punta, dedos que se pisan, hueco de la pinza |
| `mano.py pinza .05` | Busca los ángulos para que índice y pulgar toquen algo de ese grosor |
| `agarre.py .07 16` | Busca cómo envuelve cada dedo un mango de ese radio, inclinado esos grados |

Uso en el juego, por cuadro y por mano:

```lua
local D = require(Dedos)
local linea = { { .30, "abierta", .18 }, { .66, "pinza", .20 }, { 5.08, "susto", .05 } } -- cuándo, qué, cuánto tarda
local q = D.lee(linea, t, D.P.floja, {})           -- pose del instante t (o la de base antes de la primera clave)
q = D.vida(st, "d", q, nil, t, dt, muneca, 1, true) -- 1 derecha · -1 izquierda · true: puede tamborilear
D.arma(q, falanges, 0, muneca, 1)                   -- falanges[1..15] = CFrame de cada pieza, en el orden de D.PZ
```

## Antes de entregar

- ¿Se entiende qué hace la mano tapando el resto del cuerpo?
- ¿Se ve entrar primero un dedo y después los otros, o cierran como una compuerta?
- ¿La mano ya venía abierta cuando llegó al objeto? ¿El objeto se mueve recién cuando los dedos lo tocan?
- ¿Algún dedo atraviesa el mango, la palma u otro dedo? ¿Queda aire entre el mango y la palma?
- ¿La muñeca dobla más de lo que puede? ¿El arma apunta hacia la espalda en algún cuadro?
- ¿Las dos manos hacen cosas distintas?
- ¿A más de 60 studs se apaga el cálculo de los dedos? Nadie los ve y son 30 piezas por personaje.

## Referencias

- [01 · El rig de la mano](referencias/01-rig.md)
- [02 · Las 14 poses y cómo hacer una nueva](referencias/02-poses.md)
- [03 · Tiempos y recetas por gesto](referencias/03-tiempos.md)
- [04 · Armas y muñeca: que la espada no se vaya para atrás](referencias/04-armas-y-muneca.md)
- [05 · Errores que ya pasaron](referencias/05-errores.md)
- [06 · Fuentes](referencias/06-fuentes.md)
