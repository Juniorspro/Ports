# 8 · Continuidad del aura y apagado del golpe

Un aura tiene dos relojes. El anclaje recibe la posición actual del rig en cada cuadro. La forma acumula tiempo mientras el personaje corre, salta o ataca. Si reiniciás la forma con cada golpe, las puntas vuelven a nacer juntas y el aura parece respirar a golpes.

## Cómo decidir qué acompaña al personaje

| Elemento | Espacio de trabajo | Qué pasa al desplazarse |
|---|---|---|
| Raíz de llama y luz de rebote en el cuerpo | Local al rig | Siguen al personaje sin demora |
| Filamentos largos | Dirección de velocidad en ejes del rig | La cola se inclina y tarda en enderezarse |
| Pincel del guante | Posición y tangente del extremo líder | Recorta un arco desde el codo hasta la salida |
| Fractura, polvo, presión de contacto | Mundo o superficie golpeada | Permanecen en el sitio mientras el actor se aleja |
| Chispa desprendida | Mundo a partir del cuadro de salida | Hereda la velocidad inicial y cae |
| Acento de pantalla | Cámara del observador | Se corta al perder el objetivo o cancelar la toma |

Para apagar, cerrá la emisión y dejá terminar las colas que ya tienen trayectoria. Para abortar una prueba, desactivá también haces, luces, partículas y referencias al actor anterior. Si cambia la instancia del personaje, borrá el historial de velocidad antes de volver a seguirlo.

## Un golpe en otra experiencia

1. En una copia vacía, copiá la carpeta completa `ReplicatedStorage/VfxGolpes` del [ejemplo HD](../Fulgor/Fulgor41-HD.rbxl). Comprobá antes si ya existe una carpeta del mismo nombre. La carpeta del taller de dibujo corresponde a otra API.
2. Creá un LocalScript en StarterPlayer → StarterPlayerScripts y pegá [Contacto.luau](../Fulgor/Contacto.luau). Mirá hacia el punto (0, 4, 0), con la cara superior del piso a Y = 0, o usá las coordenadas de tu baseplate. Probá Play. Buscá `[ContactoHD] true` en la salida del cliente. El mensaje confirma la emisión. Para comprobar la imagen, mirá la toma.
3. En el juego, precargá la sesión una vez. Conectá la función de contacto al evento visual de un golpe confirmado. Pasá el punto real en el mundo, la dirección de salida y la altura de piso medida bajo ese punto. En el aire omití la huella. Cada cliente dibuja el efecto localmente. El servidor sigue validando daño, equipo y alcance.
4. Usá `Sesion.auto(2)` para un reloj automático. En una reproducción con pausa y avance propio usá `Sesion.iniciar(2)` y llamá una sola vez a `s:avanzar(dt)` por paso. El muestrario ya tiene ese controlador. Instalar un segundo reloj acelera los efectos.
5. La operación `s:limpiar()` limpia toda la sesión compartida. Reservala para terminar una demostración aislada o reiniciar el banco completo. Si dos golpes coinciden en una partida, dejá que cada emisión llegue a su final.

## Desarmar el tiempo de un golpe

En el laboratorio, T va al acento e incluye una pequeña demora artística después del disparo. Con el reloj local a 60 fps, el disparo queda en F24. Para Gancho el acento se redondea a F32. Volvé ocho cuadros con la coma y avanzá de a uno con el punto. La barra espaciadora pausa. V cambia cámara, L alterna velocidades, M mezcla tu aura y R reinicia. En pantalla táctil usá los controles del laboratorio.

| Ensayo | Qué observar | Si falla |
|---|---|---|
| Quieto → correr → frenar | La base está en los pies en los tres estados | Separá posición instantánea y cola filtrada |
| Gancho → Bloqueo en mitad del golpe | Desaparecen los trazos cancelados y queda el aura | Revisá la limpieza de la sesión de ensayo |
| Perfil → espalda en pausa | Cambia la oclusión sin cambiar el instante | Congelá ambos relojes antes de mover la cámara |
| Reaparecer lejos | Ninguna línea atraviesa el mapa | Vaciá las muestras del actor anterior |
| Repetir diez veces y dejar terminar | El número de trazos activos vuelve al de reposo | Diferenciá instancias reutilizables y trazos visibles |
| Abrir desde otro cliente | La paleta y los pares de imágenes están completos | Consultá el [diagnóstico de carga](07-publicar.md) |

Para comparar una revisión, registrá nombre, combinación de nueve dígitos, Llama, posición de cámara, cuadro, Bloom y estado HD. Cambiá una sola variable a la vez.

---

[Índice de la skill](../SKILL.md)  ·  [Anterior](07-publicar.md)
