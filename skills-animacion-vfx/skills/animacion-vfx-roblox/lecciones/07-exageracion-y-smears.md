# 07 · Exageración y smears

> Las cifras de acá son por **dibujo de 30**. A 60 cuadros el umbral es 1,45 studs por cuadro y dura 2 o 3 cuadros: [lección 65](65-suelto-pesado-y-rapido.md).

## Exagerar (de 221650, comprobado en una ulti de práctica)

La animación puede verse deformada cuando la pausás. No importa: se mira en movimiento. Lo que en una foto parece demasiado, en 1/30 de segundo apenas se nota.

**Método de los dos empujones**

1. Pose correcta. 2. Empujón del 30 al 50 % en la dirección de la fuerza. 3. Otro igual. 4. Mirá la secuencia. 5. Si se ve *roto* (no exagerado: roto),
retrocedé la mitad del último.

| Qué | Correcto | Primer empujón | Segundo |
|---|---|---|---|
| Torso atrás en la anticipación | −6° | −12° | −18° |
| Giro pasado del objetivo | 0° | 25° | 45° |
| Altura de la carga | 2,6 | 2,3 | 1,95 |
| Codo adelantado en el golpe | 0 | 0,5 | 0,9–1,6 |
| Distancia que vuela el rival | 3 studs | 6 | 10–13 |
| Pie de atrás | 0,8 | 1,2 | 1,6 |

**Exagerá también el tiempo**: más espera antes, menos cuadros en el golpe, más quieto después.

**Y las caras.** Un cambio de expresión en el cuadro exacto del golpe (esfuerzo → sonrisa; furia → dolor) vale más que un efecto. En los clips son
texturas que cambian de golpe, sin transición.

## Smears: cuadros deformados

Un smear es **la pieza deformada durante 1 cuadro** para tapar el hueco entre dos posiciones muy separadas (221651). No es desenfoque ni es una estela: es sólido y
del mismo color que la pieza.

### Cuándo sí
- La pieza avanzó más de **1,4 studs en un cuadro, vista desde la cámara**. Si la cámara la acompaña, no hay hueco y no va smear.
- En el cuadro del golpe rápido o el inmediatamente anterior.

### Cuándo no
- En los cuadros de impacto (tapan la silueta).
- En los contactos, si ocultan el puño.
- En más de 2 cuadros seguidos.
- En el torso, salvo que recorra más de 2,5 studs: se come al personaje.

### Forma
1. Una **gota**: del tamaño de la pieza en la posición nueva, fina hacia la vieja.
2. La cola sigue el **arco** (se usan tres posiciones: la de ahora, la de antes y la de dos antes).
3. Largo: 92 % del recorrido, con un tope de 2,9 studs. Más largo parece un palo.
4. **Tres o cuatro jirones** finos que salen de la cola, desparejos.
5. Mismo material, mismas luces. Sin sombra propia.

### En el motor
`@ smear A R sin 43 58` arma los de A y R en toda la animación, salvo en esos cuadros. Por dentro es `VFX.barrido` (umbral 1,45; 2,5 para torso y cabeza).

### Desgarre (lo que pidió quien dirige: «el desgarre, el smear, eso te falta»)
`@ desgarre A R fuerza 1.6 desde .9 sin 64 65` reemplaza al smear liso: la pieza se rompe en jirones de su mismo color a lo largo del arco. `desde` = cuánto tiene que avanzar en un
cuadro. En `sin` van los cuadros donde se mueven los dos juntos muchísimo (caídas, revoleos, cortes): ahí ensucia. Se dibuja un dibujo sí y uno no; en todos sería una mancha.

### Piezas gigantes y poses pasadas
- `@ exagera A 1.4`: todas las poses de A se pasan un 40 %. Entre 1.2 (rival) y 1.5.
- `@ deforma A2 96:1,1 98:1.9,2.3 101:1,1`: largo y ancho de una pieza. Sólo 2 a 4 cuadros y en la mano que pega. **Más de 1.5 en un cuadro de impacto tapa todo.**

### En Studio (conocimiento general, sin probar acá)
- La versión barata: durante 1 cuadro, poné una `Part` del mismo color, estirada entre las dos posiciones y con una cuña en la cola.
- O una malla de gota importada, orientada con `CFrame.lookAt(posVieja, posNueva)`, visible 1 cuadro (`Heartbeat`).
- `Trail` **no** es un smear: es una estela que queda atrás. Sirve, pero cumple otra función.

## Estirar la pieza

Alternativa más suave: alargar el antebrazo en el sentido del movimiento 10 a 40 % en 1 o 2 cuadros, y afinarlo (`ancho = 1 / √largo`). El motor lo hace solo. Las
poses de Roblox no guardan tamaño, así que esto **no viaja** al exportar.

## Resumen de cuál usar

| Velocidad vista | Recurso |
|---|---|
| < 0,7 studs por cuadro | nada |
| 0,7–1,4 | estirar la pieza |
| > 1,4 | smear |
| Arco largo de arma o puño | smear + estela |
| Distancia enorme (teletransporte) | desaparecer 1–3 cuadros |

## Acotar un trazo al dibujo que lo necesita

```text
@ desgarre A3 en 35 37 fuerza 1.45 desde .58 limpio sin 36
@ pincel R4 en 66 68 largo 1.9 ancho .43 punta .74 arco .47 camara .24 hacia .25 paleta 1A0E27 781439 FF3229 FFC868
```

Las fechas después de `en` forman una lista. Cada número es un dibujo del guion. `limpio` quita los jirones residuales. `sin` protege fechas sensibles. En un golpe con contacto en 67 podés pintar la entrada en 66, inspeccionar la mano desnuda en 67 y decidir si conviene otra cola en 68.

El pincel recorre una fracción de la trayectoria anterior. Probá `camara 0` y `camara 1` manteniendo la pieza y la lente. En una órbita el fondo también se barre. Mirá dónde comienza la línea en ambos casos. Revisá el espacio delante de la mirada y el ancho en el cambio de dirección. Si el puño está quieto o hay un corte, la línea puede quedar vacía. El ejemplo P000 enseña el resultado en F76–80 y F124–137.
