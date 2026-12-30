# 11 · Armas pesadas (y livianas)

De 221535 (martillo), 221537 (hacha) y 221531 (espada).

## Quién manda

| Arma | Quién manda | Cómo se nota |
|---|---|---|
| Daga, espada corta | la mano | el arma sigue al brazo 1 cuadro tarde |
| Espada larga, hacha | mitad y mitad | el torso arranca, el arma llega 2 o 3 tarde, **arrastra** al final |
| Martillo gigante | **el arma** | el cuerpo se inclina en contra y va a donde ella lo lleva |

## Señales de peso

1. **Tarda en arrancar.** 8 a 18 cuadros para levantarla.
2. **No frena en el aire.** Si no golpea algo, da la vuelta.
3. **El cuerpo compensa**: cadera y torso para el lado opuesto.
4. **Los pies se acomodan** antes de cada esfuerzo.
5. **Las vueltas aceleran**: cada una 2 cuadros más corta que la anterior.
6. **Sacarla cuesta**: tirón de 2 cuadros después de haberla clavado (221537, 46–48).
7. **Las dos manos**, una sola en los cuadros más rápidos.

## El arco

Dibujá la punta del arma cuadro por cuadro. Tiene que ser una curva suave que **se acelera hacia el golpe**: en 221535 los puntos están a 47 (atrás), 48
(arriba), 49 (encima) y 50 (piso). El arco entero tarda 5 cuadros, el armado 8 a 18.

## Después del golpe: la palanca

El truco del martillo: el arma queda clavada y **el cuerpo sigue**. Sube por encima del mango, queda cabeza abajo estirado 12 cuadros y cae del otro lado.
En números (ejercicio 06):

| Cuadro | Torso | Antebrazo | Martillo |
|---|---|---|---|
| 24–30 | inclina −20 a −26, z 2,7 | por encima de la cabeza (196–208°) | atrás, cerca del piso |
| 34 | se endereza | | justo arriba |
| **35** | inclina 56, z 2,05 | 66° | **horizontal, cabeza en el piso** |
| 38 | inclina 84, z 3,2 | 78° | no se mueve |
| 46–54 | **inclina 148–152, z 5,5** | 96–99° | en diagonal, apoyado |
| 60 | inclina 104, z 4,2 | 92° | apoyado |
| 65 | inclina 46, z 1,95: cae | 52° | horizontal |

La cuenta que evita que flote: **ángulo del mango respecto del piso = p − inclina**. Con p = 98 e inclina = 148, el mango baja 50°; si mide 4,3 studs, la mano
está a 0,6 + 4,3 · sen 50° ≈ 3,9 de altura, y de ahí sale dónde va el cuerpo.

## Cómo se pone un arma

- **En el motor**: `@ arma A martillo` (o `hacha`, `espada`). Cuelga del antebrazo derecho, perpendicular a él.
- **En Studio**: el mango es una `Part` unida con un `Motor6D` llamado, por ejemplo, `Handle`, con `Part0` = brazo derecho. Si es `Motor6D` y no
  `WeldConstraint`, el arma **se puede animar** en el editor (girar en la mano, deslizarse, soltarse).
- Animala separada en los cuadros rápidos: 0,2 a 0,4 studs fuera de la mano.

## Estela

Una estela en la punta, no en el mango. Vida 4 a 7 cuadros. Sólo en el arco del golpe: si está siempre, deja de significar velocidad.
