# Sonido para todo el juego (sin subir nada)
1. **Buscar** en la biblioteca oficial de Roblox (`scripts/sonido7/busca7.py`): los nombres son en inglés y terminan en «(SFX)»; con palabras genéricas salen pocos oficiales.
2. **Medir** cada archivo (`mide7.py`): dónde empieza de verdad, pico, dónde termina, brillo. Casi todas traen silencio adelante o varias tomas pegadas.
3. **Generar** la tabla `{ id, inicio, ganancia, largo }` (`genera7.py`) para que todas queden parejas. En Roblox: `TimePosition` antes de `Play()`, y fundido de 160 ms al cortar.
4. **Capas**: ningún momento suena con una sola grabación. Golpe = seco + cuerpo + grave + elemento del poder. Puerta de auto = manija + bisagra + chapa.
5. **Sonido automático**: cada receta de dibujo avisa `(tipo, lugar, tamaño, demora)` y una tabla por poder decide las capas (`JuegoSon.luau`). Así ningún efecto queda mudo. Con tope por tipo (30–140 ms) y bajando el volumen cuando hay muchos juntos.
6. **Mezcla**: `CompressorSoundEffect` en el grupo (−15 dB, 4:1), menos volumen con la distancia, y en cámara lenta 28 % más grave con los agudos apagados.
7. **Ambiente** en bucle según el lugar (tránsito, pájaros, mar, viento en la altura, grillos de noche) con un mapa chico de suelos; pasos distintos en calle, pasto y madera.
8. **Escuchar sin Roblox**: el juego anota cada sonido (`Sonido.log`) y `mezcla.py` arma el audio del video con las mismas grabaciones.
9. Rustudio deja de anotar después de **60 mensajes** por partida: juntar todos los sonidos en un solo `warn` al final y apagar los avisos de rutina.
