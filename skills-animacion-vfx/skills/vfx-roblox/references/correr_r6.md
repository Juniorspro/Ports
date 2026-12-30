# Caminar, correr y sprint R6 (calcado de videos)

## Qué hace que una corrida R6 se vea bien
- **Las piezas se corren de su enganche.** El brazo o la pierna no gira sólo desde el hombro o la cadera: se mete en el torso
  (hasta ~1 stud) o se despega. A veces el brazo entero hace de **codo a mano** y no de hombro a codo: así parece que se dobla
  aunque el R6 no tenga codos. Lo mismo la pierna que vuelve: entra en la cadera y parece una rodilla levantada.
  Guardar siempre posición + giro de cada pieza, nunca sólo el giro.
- **Torso muy inclinado y torciéndose**: caminar 3°, correr 46° (gira ±23°, ladea ±14°), sprint 52° (gira ±30°, ladea ±26°).
- **Cabeza quieta mirando adelante**: compensa el torso (queda a unos −15°, con apenas un 15–18 % de su giro).
- **Brazos anchos y casi horizontales** en los extremos, el de atrás a la altura del hombro. Contrarios a las piernas.
- **La pierna que vuelve queda casi horizontal** para atrás; la de adelante cae recta. Hay un momento en el aire.
- **Tiempos** (medidos a 30 fps): caminar .97 s por ciclo · correr .656 s · sprint .465 s. Un ciclo = dos pasos espejados.
- Caminar: tronco firme, brazos apenas abiertos (2–5°) con ±25°, piernas ±35°, el cuerpo sube y baja .14 stud.
- Los pies patinan un poco respecto del piso y está bien: se elige el ritmo por cómo se ve, no por el largo del paso.

## Cómo calcar una animación de un video (scripts/calco_r6)
1. Cuadros con ffmpeg. Buscar el período comparando cuadros (si el video es un bucle, varias vueltas = más fases distintas).
2. `r6.py`: muñeco de 6 cajas por trazado de rayos (numba) y 36 parámetros: torso (posición y giro), giro de cada pieza y
   **corrimiento de cada pieza**. Sin los corrimientos el error quedó en 175; con ellos bajó a 91 y calzó.
3. Costo: fondo contra muñeco + color. Rig de un solo color: sombreado lineal según la normal (`loteA`). Rig con las caras de
   colores (B azul, F rojo, U celeste, D naranja, L amarillo, R verde): cuál cara se ve (`loteB`), mucho más seguro.
4. Primer cuadro: 5 o 6 puntos marcados a mano (cabeza, manos, pies) para no caer en una pose equivocada. Después `cma()`.
5. Seguir cuadro por cuadro, y luego una segunda pasada en la que cada cuadro prueba las poses de la misma fase en otras vueltas.
6. **Trampa: las piernas se cambian de dueño al cruzarse** (una «rebota» en vez de pasar). Mirar pie adelante/atrás a lo largo del
   ciclo; si las dos nunca se cruzan, intercambiarlas en media vuelta (`cruza.py`) y volver a calcar.
7. Cerrar el bucle: curvas periódicas (5–6 armónicos) robustas por pieza, y sumar los datos espejados a media vuelta: lo que
   tapa el cuerpo de un lado se ve del otro. Alternar «ciclo suave» y «volver a calcar» con un tirón cada vez más flojo.
8. Comparar siempre lado a lado (video arriba, muñeco abajo) antes de exportar.
9. Personaje con ropa oscura y poca forma (la caminata): a mano con senos y encimando las cajas en líneas sobre el video.

## En el juego (Paso6.luau)
- Las 6 cajas van directo a los Motor6D (sin pasar por los huesos virtuales) y se mezclan por peso con el resto del movimiento.
- Mezcla por velocidad: caminar → correr entre 7 y 15 studs/s; correr → sprint entre 25 y 36. Las tres alineadas en fase.
- El peso baja a 0 si pelea, se agacha, camina para atrás o de costado, frena o hay techo bajo.
- Curva: se inclina todo el cuerpo; pendiente: acompaña al 45 %. La pieza más baja nunca queda abajo del piso.
