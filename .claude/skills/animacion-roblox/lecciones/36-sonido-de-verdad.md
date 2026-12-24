# 36 · Sonido de verdad: nada sintetizado

«nada de sintentizados bocinas reales sonidos de autos reales». `scripts/sonido.py` (lección 17) sirve para **maquetar** un video y elegir los momentos. En el juego terminado van grabaciones.

## De dónde
La tienda de Roblox tiene miles de grabaciones oficiales que se usan **dentro de Roblox** por su número, sin subir nada. Se buscan en inglés, con la palabra técnica: `honda cbr idle`, `chevelle rev`, `body fall gravel`, `crowd stadium`. Nunca bajar canciones o efectos de videos ajenos.

## Elegir midiendo
Una máquina no escucha, pero mide. Por cada archivo: dónde empieza de verdad, volumen parejo, largo, brillo, y si el nombre es lo que dice. Se descartan los que traen ambiente, voces o cortes. **Y se avisa**: «elegido por nombre y medición; falta un oído». La última palabra es de una persona.

## Un golpe son cuatro capas
Aire (2 cuadros antes) + golpe seco en el contacto + cuerpo grave + lo del estilo (tela, hueso, metal, elemento). Antes del grande, 50 a 80 ms de silencio. Variar el tono ±6 a 15 % en cada repetición, y no repetir el mismo archivo dos veces seguidas.

## Motores
1. Un archivo por clase de auto: común, de lujo, ocho cilindros, pesado, moto, chopper.
2. Buscar el **bucle sin costura**: dos puntos del archivo donde la onda se parece (`scripts/sonido_real/une.py`; dio parecidos de 0,67 a 1). En Roblox: `PlaybackRegionsEnabled = true` y `LoopRegion`.
3. El tono sigue a las vueltas; el volumen, al acelerador. Ralentí y marcha son dos sonidos que se cruzan.
4. Las bocinas, también por clase, y con varios toques distintos (corto, largo, enojado).

## Música
Una lista por momento (menú, historia, vitrina, ciudad con silencios, pelea, jefe). Cruce de 1 a 2 s (la de pelea se apaga más rápido); en la ulti baja y vuelve. La de pelea no se corta apenas terminás: espera unos segundos, porque si entra y sale en cada roce, cansa. Con control de volumen propio en ajustes.

## Ambientes
Cada zona tiene el suyo (bosque, puerto con gaviotas, tribuna, salón) y se cruza por distancia. Los pasos dependen del suelo: pasto, vereda, madera, agua. El mapa del suelo sale **del mismo plano que la ciudad**: si la ciudad cambia y el mapa no, los pasos suenan mal y nadie sabe por qué (pasó).
