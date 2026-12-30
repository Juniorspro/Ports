# Lo que enseñaron 30 videos cortos de VFX de pelea (y cómo pasarlo a Roblox)

Los videos son guía visual: nada de ellos (dibujos, logos, audio) va al juego. Estudio: hoja de contacto por video y,
en los golpes, un cuadro de cada uno (30 fps). Si un sitio pide comprobar que sos humano, se deja ese sitio.

## Ritmo de un golpe final (lo que se repite en casi todos)
1. **Antes** (2–4 cuadros): fondo negro con las siluetas en rojo o blanco y rayas que apuntan al punto de contacto.
2. **Contacto** (1–3 cuadros por dibujo, 3 a 5 dibujos): blanco con tinta negra → negro con un destello de 4 puntas →
   color plano con trama. Nunca dos seguidos con el mismo fondo.
3. **Salida**: la víctima vuela por un túnel de rayas; la cámara la sigue por detrás, con FOV de 90 a 100 que baja.
4. **Choque** contra pared o piso: columna de luz + aro en el suelo + humo redondo + rocas. Es más grande que el golpe.
5. **Descanso** (0,5–0,8 s): polvo que cae y nada más. Sin descanso no se siente grande.

## Trucos concretos
- **Chupar antes de explotar**: todo se achica a un punto en 0,2–0,4 s, 1–2 cuadros planos, y recién ahí estalla.
- **Destello de 4 puntas** muy fino y ancho, chico al lado del cuerpo: más caro que una esfera enorme.
- **Manchas de tinta y triángulos** en primer plano, desenfocados o cortados por el borde de la pantalla.
- **Tinte rojo de la víctima**: blanco 1 cuadro, rojo al 60 % y se va; si queda pleno, tapa la ropa.
- Tope de tamaño según la distancia a la cámara: `min(tam, dist * .7 / base)`. Si no, el destello tapa la pelea.

## Pantalla por nivel del jugador
Novato: sólo aro y humo blancos, sin dibujos de impacto. Cada escalón agrega UNA cosa (color, dibujo, rayos, columna,
cámara). Así el progreso se ve sin leer números.

## Errores que ya pasaron
- Un módulo armado con su propia tabla no recibe lo nuevo: si `D.Remate` es nil no falla, simplemente nunca se llama.
  Después de sumar un sistema, comprobar en la grabación que **arranca**.
- Autos: el choque lateral tiene que ignorar lo que mide menos que una rueda (cordones, tapas) o no aceleran.
- En escenas de llegada, cámara al costado y a 8–10 studs; pegada a la espalda sólo se ve una espalda.

## Que el efecto no tape al héroe (aprendido grabando la beta 6)
- **Tope por tamaño en pantalla, no en studs.** Cada efecto grande (nova, garra, tajo, corona, polvareda…) se achica solo si su
  radio pasa del 36 % de la distancia a la cámara (`r > d * .36 → s *= d * .36 / r`). Un estallido de 9 studs se ve bien a 25
  studs y es una mancha negra a 6. En escenas con cámara propia (ulti, remate) el tope se apaga (`Fx.libre`).
- **Cámara al hombro mientras dura el poder:** desplazada ~4,4 studs a la derecha, +4,5 de distancia y un poco más alta. Con la
  cámara justo atrás, lo que sale hacia adelante queda escondido por la espalda. Entra rápido (11/s) y vuelve lento (3,5/s).
- **Subiendo una pared**, el foco se adelanta con la velocidad (`v.Y * .055`), la cámara se aleja 6 y mira hacia arriba .30 rad;
  si no, el cuerpo se va por el borde de arriba.
- **Primeros planos en lugares con gente:** nunca fijar el ángulo. Probar 15 ángulos × 3 distancias y puntuar: pared en el medio
  (−20), gente cerca de la línea cámara→objetivo (−5 por stud), lejanía del ángulo ideal. Elegir el mejor al empezar el plano.
- **Mallas pensadas para otra escala** (la fogata del aura mide como un edificio): mirar el tamaño nativo antes de usarlas en un
  poder; varias chicas repartidas quedan mejor que una enorme.
- **Luz de alarma roja:** con intensidad 4 deja todo monocromo; 1,5 a 2 alcanza y la ropa sigue teniendo color.
