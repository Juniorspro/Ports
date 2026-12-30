# 30 · Del guion al juego: esperas, golpes, semiultis y ultis en vivo

Lo que se anima en Blender se puede tocar **tal cual** adentro de Roblox: mismos cuerpos, misma cámara, mismo fov,
mismos cuadros de impacto. No se vuelve a animar: se exporta. Todo está en `scripts/al_juego/`.

## Qué va a parar a dónde
| Cosa | Guion | Exporta | La toca |
|---|---|---|---|
| Esperas y golpes por estilo | `ejercicios/golpes/<estilo>.txt` | `golpes.py` + `exporta.py` | `R6Clip.luau` |
| Semiultis (54–76 cuadros) | `ejercicios/semis/<estilo>.txt` | `semis.py` + `exporta_ultis.py` | `Escena.luau` |
| Ultis | `ejercicios/ultis/*.txt` | `telones.py` + `exporta_ultis.py` | `Escena.luau` |

`JUEGO_SRC` es la carpeta de los `.luau` del juego y `ULTIS_BLEND` la de los `.blend` de las ultis.

## Reglas que salieron de hacerlo
1. **Una pose por dibujo, 30 por segundo, sin interpolar.** El juego corre a 60 o más; si se interpola, se pierde el
   chop. `R6Clip` devuelve el cuadro entero y listo.
2. **La pose va entera** (las seis piezas). Al cambiar de golpe, la última se funde en dos o tres dibujos; si hubo corte
   de cámara, no se funde nada.
3. **El cuerpo en 7 números por pieza** (lugar + giro), guardados de a 16 bits. Diez ultis con dos cuerpos entran en
   tres módulos.
4. **Las ultis se llevan al cielo**: la escena pasa miles de bloques arriba, con telones pintados en Blender (sin los
   muñecos) puestos detrás. Así cada una tiene su mundo y la ciudad no se cuela.
5. **Las semis pasan en la calle**, donde estés. Antes de arrancar se tantea con rayos que haya lugar; si no hay, sale el
   remate común. Nunca se mete la cámara adentro de una pared.
6. **Los fondos se abren antes**: cuando la barra pasa el 20 %, no al apretar el botón. Con el color del aura, igual.
7. **Al terminar se devuelve todo**: tamaños de los brazos estirados, luz, fov, vista, aura y contorno. Hay que probarlo
   cortando la escena a la mitad también.
8. **El golpe pega donde está el rival**, no donde estaba en Blender: el marco de la escena se arma con el piso bajo el
   héroe y se gira para que el guion camine hacia el rival.
9. **Cámara de la semi**: más atrás que en la ulti hasta el golpe final (`lejos` en `semis.py`), porque no hay cortes que
   salven un brazo tapando todo. En el último golpe se mete.
10. **Nadie a contraluz**: el sol de Roblox no se puede apuntar por escena, así que va una luz puntual del lado de la cámara
    y el ambiente nunca baja de 95. Sin eso, en los planos de noche los muñecos quedan negros.
11. **Los fondos se calientan**: una imagen que nunca se mostró tarda uno o dos cuadros en subir a la placa de video y en
    cada corte se ve un color liso. Los próximos ocho se muestran antes en puntitos de 2 píxeles casi transparentes.
12. **El fondo pintado no trae reflejos de los muñecos**: si el piso es agua, se ponen los dos cuerpos dados vuelta abajo
    del espejo (posición y giro reflejados). Una toma que mira sólo el reflejo, sin esto queda vacía. Van
    macizos y teñidos del color del agua: si son semitransparentes, la pintura del fondo los tapa y no se ven.
13. **El clima de la ciudad no entra** en la escena: ni lluvia ni rayos.
14. **Probar sin abrir el juego**: una simulación que corra las 20 escenas y mida saltos de lugar entre cuadros, distancia
    de la cámara, qué queda estirado y cuánta vida pierde el rival. Los números engañan si los cuerpos de mentira
    arrancan en el origen: hay que ponerlos donde van.

## Cuándo sale la semi
Dos remates con nombre conectados la cargan (los brazos quedan encendidos con el color del estilo). El remate siguiente,
si hay lugar, ya no es el común: es la semi.
