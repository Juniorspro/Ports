# 32 · Golpes de principiante y cómo se ve el progreso

Si el jugador arranca con todo encendido, no tiene a dónde crecer. El primer nivel es gris, torpe y pesado a propósito, y cada escalón agrega **una** cosa.

## El novato, en una frase
No sabe pegar, pero pega con todo el cuerpo: mucha carga, un latigazo apurado y se va de largo.

| Parte | Novato | Formado |
|---|---|---|
| Carga | 7 a 9 cuadros, exagerada, el brazo se va atrás de todo | 2 a 4 |
| Golpe | 1 o 2 cuadros, con desgarro gris | 1 o 2, con el color del estilo |
| Después | se pasa, trastabilla, tarda 12 a 16 cuadros en acomodarse | vuelve a la guardia en 6 a 8 |
| Guardia | casi no tiene: brazos bajos, mira a los costados | la espera de su estilo |
| Efectos | polvo y aro blanco, nada más | estela, chispas, color, cuadros de impacto |

**Lento no es blando.** El golpe tarda más en salir, pero cuando sale tiene que ser igual de rápido que el de un experto. Lo que cambia es la espera, no el latigazo.

Los guiones están en `ejercicios/golpes/nv.txt` (tres trompadas, dos patadas y tres remates) y se cocinan con `scripts/al_juego/golpes.py nv`.

## Escalera que funcionó
1. **Niveles 1 y 2:** todo gris, sin aura. Ocho golpes comunes a todos.
2. **Nivel 3:** despierta el estilo que tocó al nacer. Aparece el color.
3. **Después:** un agregado por escalón (estela → chispas → rayos sueltos → columna → cuadros de impacto → semiulti → ulti).
4. La velocidad de golpe sube de a poco, y nunca se acorta el contacto: se acorta la espera.

## Cada estilo atado a un poder
Una sola tabla dice estilo → color → sonido → efectos → ulti. Si el color vive en dos lugares, tarde o temprano no coinciden.
