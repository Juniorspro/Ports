# 12 · Esperas, giros, caminata, carrera y saltos

## Espera (idle)

Ver ficha 221533 y `ejercicios/01-respirar.txt`.

1. La personalidad está en la pose. 2. Ciclo de 60 a 72 cuadros. 3. El torso baja 0,1 studs y vuelve; inclina 3° más al bajar. 4. Brazos 4 cuadros tarde; cabeza 8.
5. Última clave igual a la primera.

Para que no canse: cada 3 o 4 ciclos, un gesto (mirar al costado, acomodar el hombro). En el juego se hace con una segunda animación que se dispara al azar.

### Diez esperas de estilos de pelea (`scripts/poses_estilos.py`)

`python3 scripts/poses_estilos.py carpeta [estilo …]` escribe los guiones; `python3 scripts/mide_espera.py [estilo …]` los revisa con números sin rendir nada (unos segundos).

**Una espera profesional se arma por capas**, no con una pose que respira:

| Capa | Qué | Números |
|---|---|---|
| 1. Coreografía | torso y brazos con 10 a 14 claves por ciclo | ciclos de 112 a 160 cuadros, dos o tres ideas por ciclo |
| 2. Onda | bote (boxeo, taekwondo) o respiración, sumada al torso | bote 0,17 a 0,22 cada 14 a 16 cuadros; respiración 0,02 a 0,055 |
| 3. Mirada | la cabeza compensa el giro del torso (94 %) y queda clavada en el rival | sólo se escribe la diferencia |
| 4. Pasos | el pie viaja en arco en 6 o 7 cuadros; el resto del tiempo no se mueve | medio paso: 0,4 studs |
| 5. Amague | anticipación que carga (`i`), 4 a 5 cuadros, frena (`o`) | la onda se apaga mientras dura |

**Piernas: nunca abiertas de costado.** La pierna R6 mide 2 y no dobla la rodilla, así que al bajar el cuerpo sobra pierna. Es el mismo truco que los brazos:

- **La de adelante hace de canilla:** pie a 0,7 o más adelante, casi parada, con la punta de arriba delante del cuerpo.
- **La de atrás mete la rodilla debajo de la panza** y el pie queda atrás. La punta de arriba no cruza la línea del medio.
- En el guion: `D@ x y z giro s f u`; los tres últimos corren la punta de arriba respecto de la cadera.
- Límite medido: menos de 20° de costado, visto de frente.

**Además:**

1. **Todos serios.** Caras 8 a 11.
2. **Bien parado no es quieto.** Relajado: torso en 2,8 a 3,0. Agazapado, hasta 2,5 y con las piernas en fila.
3. **Un brazo que apunta a la cámara se lee como un cubo.** De frente o de espaldas, alejarse de p 70 a 110 o abrirlo más de 25°.
4. **Los dos brazos nunca iguales**, tampoco en reposo.
5. **Ciclos de distinto largo:** si varios esperan juntos, no se mueven a coro.
6. **Para que el bucle cierre con resortes**, escribir tres ciclos y usar el segundo, sin soltura al azar.
7. **Guantes y pantalón** de otro color: se entiende qué punta es la mano. `@ muneco A Nombre … piernas r g b guantes r g b`.

## Girar para mirar

Dos versiones en `ejercicios/02-giro-lento-y-seco.txt`.

**Seco (reacción), 24 pasos hasta el asiento:**

| Cuadro | Qué |
|---|---|
| 0 | quieto |
| +2 | **la cabeza ya giró** 50–70° |
| +4 | el torso a mitad de camino, **0,45 más abajo**, inclinado 24°, ladeado 14; brazos pegados |
| +8 | del otro lado, pasado; los brazos se abren |
| +14 | vuelve |
| +24 | asentado, un poco más bajo que al principio (ahora está alerta) |

**Cauteloso, 70 cuadros:** cabeza primero (30 cuadros), torso después (30), pies al final. La altura casi no cambia.

En combate, para girar **atacando**, el orden se invierte: torso, brazo, cabeza última.

## Caminar

`ejercicios/05-caminata.txt`: un paso cada 14 cuadros, 2,4 studs por paso.

| Fase | Cuadro | Torso (z) | Piernas | Brazos |
|---|---|---|---|---|
| Contacto | 0 | 2,72 | una adelante 1,2, otra atrás 1,2 | al revés que las piernas |
| Bajo | 3 | **2,56** | la de adelante recibe el peso | |
| Pase | 7 | 2,78 | se cruzan | cuelgan |
| Alto | 11 | **2,90** | empuja la de atrás | |
| Contacto | 14 | 2,72 | espejado | |

- **El pie apoyado no se mueve en el mundo.** Si el torso avanza 2,4 en un paso, el pie que estaba a +1,2 pasa a −1,2: la cuenta tiene que cerrar o patina.
- El torso gira ±8° **en contra** de la pierna que avanza y ladea ±4°.
- La cabeza compensa el giro: mira siempre adelante.
- Ánimo: triste = z más bajo, cabeza −, pasos de 1,6 en 20 cuadros. Enojado = inclina 14, pasos de 2,8 en 11, brazos amplios. Contento = más diferencia entre
  bajo y alto.

## Correr

De la entrada de una ulti de práctica (0–12):

| Cuadro | Torso | Piernas | Brazos |
|---|---|---|---|
| 0 | giro −122, inclina 62, z 2,15 | una a 104°, otra a −6° | −72 y −30 |
| 2 | giro −92, inclina 56, **z 2,65** | se cruzan | |
| 4 | giro −58, inclina 62, z 2,15 | al revés | al revés |

- **4 cuadros por zancada**, unos 5 studs. Inclinación de 55 a 62°.
- El torso gira ±32° de una zancada a otra. La cabeza mira para arriba para no perder al rival (−46 respecto del torso).
- Hay cuadros sin ningún pie en el piso.
- La cámara va baja y lo acompaña, y él la pasa.

## Embestida

Agacharse 6 cuadros → **1 a 3 cuadros de viaje**, estirado y casi horizontal → aparecer ya en la pose del golpe. En el medio: smear, o directamente nadie.

## Saltar

1. Agacharse 6 a 10 cuadros (z 1,8), brazos atrás.
2. Estirarse en 2: brazos arriba, piernas rectas.
3. Punto alto: juntar todo y **flotar** (más cuadros arriba que en la subida).
4. Bajar acelerando.
5. Aterrizar (lección 10).

## Volver a la espera

No en línea recta. Se pasa: baja de más, sube de más, asienta. 15 a 25 cuadros, y que quede una huella: la guardia más baja, la respiración más rápida.
