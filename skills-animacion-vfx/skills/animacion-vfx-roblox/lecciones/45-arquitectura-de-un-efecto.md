# 45 · Dibujar la vida entera de un efecto

Abrí la cuchilla de agua en F031. Mirá hasta F046 dos veces. En la primera seguí el filo casi blanco. En la segunda seguí el borde azulado más lejano. Si animás el conjunto con una sola curva de tamaño y transparencia, uno de los dos bordes va a llegar en un momento equivocado.

| V067 | Píxeles de la máscara brillante | Píxeles de la máscara amplia |
|---|---:|---:|
| F031 | 6.417 | 30.302 |
| F043 | 100 | 46.167 |
| F046 | 0 | 40.261 |

La máscara amplia incluye el núcleo y otras gotas. Leé las condiciones de la prueba antes de usar los números. Entre F031 y F043 la primera señal pierde un 98,4 % del área mientras la segunda crece un 52,4 %. Lo transferible a otra escena es que **el borde sigue abriéndose al apagarse la fuente**. Hay que volver a medir los tiempos en la escena propia.

## Empezá por un croquis en tres direcciones

En la vista superior poné un punto en el origen y trazá la dirección del empuje. En el perfil fijá la distancia al piso y la altura que alcanza. En la cámara final marcá qué parte de esa forma se ve detrás del cuerpo y cuál cruza por delante. Si la cámara gira y la forma apunta siempre hacia la pantalla, tenés que decidir si lo buscabas.

Para una onda apoyada, llamá `O` al origen, `N` a la normal del piso y `D` a la dirección del golpe. Obtené una dirección sobre el suelo con `U = normalizar(D − N · punto(D,N))` y la perpendicular `V = cruz(N,U)`. Si el golpe es vertical, usá una dirección de la baldosa para U. Con `N` unitaria, una sección de la onda puede dibujarse en

```text
P(a,t) = O + U r(t) cos(a) + V b(t) sin(a) + N h(a,t)
```

Separá los radios según el empuje. Dibujá el labio contra la dirección de salida con mayor altura. La zona más ancha debe dejar pasar el rostro o taparlo con intención. En Cambio de eje, la órbita revela el espesor. En la misma figura vista de canto, compará el cruce con la dispersión. Volvé al perfil después de cerrar la toma principal.

## Dibujá una línea de tiempo por material

| Parte | Primer dato que necesita | Cómo cambia | Qué conviene ver al final |
|---|---|---|---|
| La pieza que empuja | Última pose con aire | Se estira, encuentra resistencia, se aplasta y supera su eje | Regresa más tarde que el pecho o sale de cuadro |
| La tinta | Punto de máxima oposición | Alterna masa y corte. Conserva una muesca o una diagonal | La marca reaparece en el volumen o en el color |
| La luz | Posición del foco y qué superficies alcanza | Ataque corto, rebote de color, pérdida por distancia | Las sombras vuelven a separar los volúmenes |
| La lámina de aire o agua | Dos bordes distintos y una cara | Se curva, se abre y pierde continuidad por los huecos | La punta puede desaparecer antes que el pie de la figura |
| La materia grande | Dirección y velocidad al desprenderse | Pierde contacto con la pieza de origen. Gira y cae | Cambia el lugar donde el cuerpo va a aterrizar |
| El grano | Un borde que cede o una colisión secundaria | Viaja en familias con ritmos diferentes | Dos o tres motas guían la mirada o dejan el plano libre |
| El sonido | Punto dentro de la muestra que queremos hacer coincidir | Cresta seca, respuesta del lugar y residuo de material | Deja sitio para entender la próxima decisión |

**Tarea de boceto.** En seis tiras en blanco marcá en negro las zonas que ocultan al personaje. En cada fase indicá con un círculo la información irrenunciable. Probá una pasada exagerando el radio exterior al doble y otra duplicando sólo el grosor. Si el primer cambio da escala y el segundo tapa el contacto, ya sabés dónde invertir el detalle.

## Cinco caídas para controlar una sola idea

En V012 adelantá y retrocedé de uno en uno. En F203 ya asoma la primera laja. En F204 manda la vertical. En F205 el centro se vuelve estrella. La estrella marca el máximo gráfico. La baldosa da la primera noticia del choque.

1. Alineá los cinco máximos ámbar en F050, F131, F205, F304 y F389. En cada ventana de diez exposiciones, medí hasta qué paso sigue por encima de 1 % en el campo reducido.
2. La lectura da +3, +4, +1, +3, +3 contando el máximo como cero. El pelo y la escala cambian el porcentaje. Comprobalo contra los cuadros.
3. En cada vista mirá el primer instante sin ámbar y señalá qué siguió moviéndose. Contraponele V066, quinto golpe. Allí queda un bloque contra el cielo 14 y 16 exposiciones después de las dos entradas.
4. En una toma propia guardá un dibujo con la primera grieta, otro con el núcleo, otro con la expansión y otro con el último fragmento visible. Agregá el tramo entero. Si sólo funciona la cresta, adelantá la rotura o prolongá la caída por separado.

### Un emisor que sabe soltar

```text
En el instante en que una gota abandona la punta
    guardar P0 y la velocidad de la punta en coordenadas del mundo
    sumar un impulso normal y un pequeño desvío lateral
    fijar radio, color inicial, orientación, edad máxima y semilla
En cada muestra de la vida de la gota
    t = tiempo actual menos tiempo de desprendimiento
    centro = P0 + v0 * t + gravedad * t² / 2
    orientar la forma a la tangente v0 + gravedad * t
    al cruzar la altura del piso, localizar el primer cruce del tramo
    crear allí un rebote menor o dos ondas que permanecen en el suelo
```

Usá segundos y unidades de escena coherentes. Si tu herramienta usa cuadros, convertí las velocidades y la aceleración. A 60 fps, una aceleración por segundo al cuadrado se divide por 3.600 para usarla por cuadro al cuadrado. La semilla sigue a la gota. Generarla otra vez cada exposición produce saltos. En agua.py leé `regadera` y `vuelo` para encontrar esa separación. En `brochazo` seguí el ancho de la lámina y los trozos que la abandonan.

## Agrandar abriendo huecos

En V070 el ancho de la caja crece de 43,95 % a 56,74 % mientras el rojo medido baja de 65.433 a 12.458 píxeles. En V088 la señal azul se ensancha del 24,06 % al 69,06 % y pierde unos 4.370 píxeles. En ambos casos la cámara también se mueve. Hacé el siguiente ensayo con cámara fija para retirar esa incertidumbre.

Dibujá el perímetro del cuerpo grande cuando se abre al máximo. Volvé atrás y resolvé cómo salen **tres vacíos** desde el interior hacia los bordes. Cortá cada unión en un momento distinto. Conservá dos zonas pesadas, después una sola que cambia de forma. En V002, F052–065, el cielo reaparece entre lóbulos. Ese hueco de cielo aporta más información sobre la rotura que un fundido.

## Una prueba por fallo

- **El fuego parece goma.** Dejá la base sujeta, adelantá el remolino, retrasá dos hebras y acortá la punta que ya salió. Compará los dos fuegos y la rotura de un filamento.
- **La esfera parece una moneda.** Pasá un arco primero por detrás y después por delante. Ocultá el tramo que atraviesa la masa. Revisá el perfil y un fondo gris como en V090.
- **La estela parece una calcomanía.** Conservá la misma cámara. Ajustá el mejor molde rígido que puedas a la curva en otro instante. En P000 la punta inferior vuelve sobre sí misma. Mirá qué parte del ojal falta al molde.
- **El golpe sólo se percibe por el destello.** Desactivá la emisión y dejá únicamente silueta, trazos y luz ambiente. Retirá luego los trazos. Si se pierde la decisión, volvé al torso y a la guardia. En la mesa de Rayo compará F341, F343, F358 y F360.
- **Todo golpe parece el último.** Hacé que sólo uno cambie la escala del espacio. Reservá el techo, el rebote de luz o la segunda oleada para ese momento. En el siguiente plano mostrá una consecuencia concreta.

Al cerrar, entregá el origen, la salida y la cola a la misma escala y con los mismos tiempos en los dos pases. Revisá el MP4 resultante. Una referencia con blancos rápidos se puede estudiar en pausa. Para el nuevo montaje probá también inversión local, dibujo sobre tono medio o cambio de silueta.
