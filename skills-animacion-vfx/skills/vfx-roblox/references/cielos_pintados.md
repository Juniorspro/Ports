# Cielos pintados (estilo película de animación, sin ser cómic)
- `scripts/cielos/pinta.py`: 1) imagen buscada = degradé por altura + nubes de ruido 3D con luz + sol o luna; 2) se **pinta encima a pinceladas** de lo grueso a lo fino (150, 74, 36 y 18 px), siguiendo los bordes y sólo donde todavía no se parece; 3) 9–16 % de pinceladas con un color vivo ajeno (cian, magenta, amarillo) mezclado al 10–34 %: eso es lo que da el «estilo»; 4) tonos rojo y azul corridos 1–2 px.
- Paletas que funcionan: noche violeta (`0b0a2c`→`2a1a78`→`a838b0`→`ff8a9a`), atardecer neón (`0f2a78`→`1fa0c0`→`c04ac8`→`ff4f8e`→`ffd06a`), acuarela lavanda/rosa/menta, día azul con nubes enormes, remolino.
- Sin subir imágenes: 2048×768 en dos mitades de 1024, comprimidas en bloques de 4×4 (786 KB cada cielo), sobre una cúpula de **8 piezas** de radio 2040 (material Neon) que sigue a la cámara (`JuegoCielo.luau`).
- **Error ya pagado:** con piezas lejanas (radio 4000, 44 piezas) el cielo no aparecía: con gráficos bajos el motor no dibuja lo que está lejos (en Rustudio, ~700 studs). Solución: cada pieza es un octavo de esfera cuya caja llega hasta la cámara, así su distancia es 0 y nunca se corta. Tope por pieza: 2048 por lado.
- Debajo del horizonte se espeja la foto (`el < -5 → -10 - el`); si se repite la última fila salen rayas.
- Mover la cúpula cada 2 studs (cada 20 se nota el salto).
- La cúpula también recibe la niebla: bajar `Atmosphere.Density` a ~.05 o el cielo se lava. Cada cielo cambia ambiente, sol y tono general; el cambio se hace en 1,8 s, de abajo hacia arriba.
- El sol o la luna pintados van en la dirección de la luz del juego para que las sombras coincidan.
