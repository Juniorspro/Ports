# 43 · Peso continuo: que no haga «pum pum pum»

Del dueño, textual, sobre una cinemática que ya no tenía cortes al ritmo: *«es muy pum pum pum no es nada realista en movimientos no hagas chop ahora»* y,
enseguida, *«que no sea tan lento robótico que se sigan usando smears entre otros es pesado pero hay rápidos»*.

Las dos frases juntas son la regla: **pesado en la carga, rápido en la descarga, y nunca todo el cuerpo parado a la vez**. Sacar los saltos de cuadro no
arregla nada si las poses siguen siendo paradas; ponerlo todo lento tampoco.

## Por qué hace «pum»

Medido en la pieza que se rechazó (28 s): en 13 de las 20 llegadas del torso de la primera parte, **dos o más piezas frenaban en el mismo cuadro**. Cada
clave estaba escrita como una pose completa (torso, cabeza, brazos y arma con el mismo número de cuadro), con el rebote y el asentamiento escritos a mano
en dos o tres claves más. El ojo lee: pose, freno, pose, freno. Es un problema de la **actuación**, no de los cuadros por segundo.

## La receta

### 1. Escribí intenciones, no paradas

- Una clave por **intención del cuerpo**: carga, sale, se hunde, sube. Si dos claves seguidas dicen lo mismo, sobra una.
- **No escribas rebotes, asentamientos ni latigazos.** Los pone la masa (punto 2). Al sacarlos, la tabla del torso queda más corta y se corrige más fácil.
- **Encadená por causa.** La rodilla cae y el peso sigue hasta la mano. El arma sale del piso y ese envión la vuelca y la mete en la vuelta. El tajo sigue
  de largo, arrastra el hombro y lo deja agachado para saltar. Si para ir de una acción a la otra hay que frenar, falta la causa.
- **Un solo accidente por frase.** Resbalar, enderezarse y volver a caer en 20 cuadros eran tres acentos. Quedó: empuja 35 cuadros, resbala, cae.
- **Lo pesado se resiste antes.** Primer tirón: el arma no se mueve y el cuerpo cede. Se hunde, engancha las piernas y ahí sale. Vale más que un gesto grande.

### 2. El cuerpo se simula y queda grabado

`scripts/juego/Peso.luau` (se comprueba con `prueba_peso.luau`) es el resorte de `rig.py` llevado a Luau. Lee las claves (curva que **pasa por ellas sin frenar**), simula a 240 pasos por segundo
desde el principio de cada tramo y guarda una cinta a 120. Después se puede pedir cualquier cuadro, en cualquier orden, y siempre da lo mismo.

| Pieza | Frecuencia | Amortiguación | Qué hace |
|---|---|---|---|
| Giro del torso | 30 | 0,50 | manda |
| Lugar del torso | 36 | 0,62 | casi pegado a lo escrito |
| Codo derecho / izquierdo | 25 / 23 | 0,46 | sigue al torso |
| Mano derecha / izquierda | 18 / 16 | 0,40 / 0,38 | llega después y se pasa |
| Cabeza | 20 | 0,42 | última, con latigazo |
| Pierna en el aire | 32 / 29 | 0,50 | cuelga |
| Punta del arma | 24 | 0,46 | sigue de largo |

- **Derecha e izquierda con números distintos**: nunca llegan en el mismo cuadro.
- Mano y codo se persiguen **en el mundo menos 0,8 del recorrido del torso**: por eso quedan atrás cuando el cuerpo sale.
- **Lo apoyado no se simula**: pie en el piso, mano que carga peso, arma clavada. Ahí manda la pose exacta y nada patina.
- **En el contacto la pose escrita se cumple justa** (peso 1; dos cuadros de 30 antes 0,72 y 0,35; después 0,45 y 0,12). Es lo único que llega junto.
- Un empujón de afuera (un latido, una onda) entra como **velocidad** y el cuerpo lo devuelve solo. No se le escribe pose.
- Respiración con su propia tabla (cuánto y a qué ritmo), sumando fase: después del esfuerzo jadea, antes del golpe la corta.

### 3. Los rápidos

- Ráfaga de 4 a 9 cuadros de 60 después de una carga de 20 a 40. El contraste es lo que hace fuerte al golpe.
- **Smears sólo ahí**: el bloque se deforma en franjas sobre el recorrido real de los últimos 3,6 cuadros de 60. Bajar un poco el umbral (1,1 studs en los
  brazos, 1,3 en el pecho) los sostiene durante toda la ráfaga en vez de un cuadro suelto.
- El cuerpo entero en franjas dura 2 a 3 cuadros de 60, en el salto y en la caída. Nada más.
- El antebrazo se estira hasta 32 % a lo largo de su camino y gira sobre su eje según cómo viaja la mano.

### 4. Sin saltos de cuadro

- **Es una decisión por pieza.** El dueño pidió chop en otras; en esta pidió que no. No lo pongas de memoria: miralo en el pedido.
- Continuo quiere decir todo: cuerpo, cámara, efectos y video a 60. Un efecto que preguntaba «¿es justo el cuadro 1470?» deja de aparecer: usá ventanas.
- El sacudón escrito para 24 dibujos por segundo a 60 se vuelve un zumbido. Bajale la frecuencia (de 2,7 a 1,3 radianes por cuadro) y dejá los pocos que importan.

## Medí antes de filmar

`scripts/juego/fluidez.py` lee las cajas calculadas a 60 y dice cuántas veces frena **todo** el cuerpo a la vez y cuántas llegadas del torso son acompañadas por
otras dos piezas en el mismo cuadro. Sirve para comparar dos versiones de la misma pieza, no como nota.

| Medida (misma pieza, 28 s) | Antes | Después |
|---|---|---|
| Frenadas de todo el cuerpo | 19 | 10 |
| Llegadas del torso con dos o más piezas en el mismo cuadro | 22 de 37 | 11 de 26 |
| Mayor corrimiento de un pie apoyado | 0,06 studs por 1/60 s | 0,04 |

Las 8 frenadas que quedan en la última parte son a propósito: la carga antes de cada ráfaga y la guardia final.

Después mirá la tira de cuadros en las ráfagas (cada 2) y en los aguantes (cada 6). En ninguna parte puede haber 20 cuadros iguales, y en ninguna ráfaga
puede faltar la carga anterior.

## Para no tropezar

- **El arma pesada no espera colgada.** Si después de arrancarla queda vertical 20 cuadros y recién ahí gira, se ve el cambio de clave. Que se vaya volcando
  desde que sale.
- **Un cuerpo flotando no es una estatua.** Gira despacio, se ladea y cada pierna cuelga distinto.
- **La mano que cruza la cara al levantarse** suelta el arma, viaja afuera y la vuelve a tomar.
- **El cuerpo entero hecho franjas necesita silueta**: lleno en la punta que avanza, afinado hacia la cola y curvado para el lado del envión. Con franjas
  parejas se ve un ladrillo de píxeles.
- **La simulación se graba al cargar**, no al tocar el botón: en la máquina de prueba tarda cerca de un segundo para 28 s de cuerpo completo. En un celular no
  se midió.
- A 60 cuadros por segundo se redibujan más efectos por segundo que a 24. Dejá la opción de bajar a dibujos para un teléfono justo, sin que sea lo normal.
