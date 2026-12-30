# 40 · Probar sin Studio, medir y decir la verdad

## Tres capas
1. **Sintaxis y carga:** compilar todos los módulos con un intérprete de Luau (`lune`). Segundos.
2. **Simulación:** el código real del cuerpo, contra un mundo de cajas, sin gráficos. Miles de casos en menos de un minuto.
3. **Imagen:** hojas de cuadros seguidos y capturas en el juego. Los números encuentran el error; el ojo dice si es lindo.

## Qué medir en cada cuadro
Los números son una guía para saber dónde mirar, no una ley.

| Qué | Alarma |
|---|---|
| Salto de cada pieza entre un cuadro y el siguiente | más de 1,2 studs fuera de un golpe |
| Piso | algo por debajo de −0,1 |
| Pie apoyado | se mueve más de 0,05 |
| Piernas y brazos dentro del torso | más de 0,3 de solape sostenido |
| Cambio de una animación a otra | salto mayor a 0,6 |
| Final de un asiento, puerta o barra | mira para otro lado que el asiento |

`scripts/mide_espera.py` y `scripts/al_juego/ve.py` lo hacen para esperas y recorridos.

## Armar los casos
Cruzar todo con todo: estado × dirección (16 rumbos) × cuadros por segundo (20, 30, 60) × lugar (borde, escalera, rendija, techo). Y agregar siempre **lo que tiene que seguir andando** (saltar sí te tira, la escalera sí baja): si no, el arreglo rompe otra cosa. Cuando algo da mal, primero dudar de la prueba: la mitad de las veces estaba mal el caso.

## Comparar con la versión anterior
Guardar una copia de la versión vieja y correr el mismo examen en las dos. «Funciona» no alcanza: tiene que ser igual o mejor.

## Al entregar
Tres listas cortas: **qué comprobé** (y cómo), **qué no pude comprobar** (cómo se siente en la mano, cómo suena, cuántos cuadros da en el teléfono) y **qué falta**. Nunca «quedó perfecto».
