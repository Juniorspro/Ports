# 22 · Render y entrega

## Orden que ahorra tiempo

1. **Maqueta sin efectos**, 18–25 % de tamaño, 1 muestra. En la máquina de prueba (4 núcleos) salen decenas de cuadros en pocos segundos.
2. **Hoja de control** de los golpes de 1 en 1 y del resto de 3 en 3. **Se mira siempre.** Se corrige acá.
3. Efectos y luz, 40 %, sólo los cuadros con efectos.
4. **Corto entero en chico** (40–50 %) con sonido. Se muestra y se escucha la opinión del que lo pidió.
5. **Final una sola vez**: 100 %, 3 a 6 muestras.

Lo caro es repetir el final. Todo lo que se pueda decidir en chico se decide en chico.

## Ajustes de Cycles que se usan (en `base.limpia`)

- 1 a 6 muestras **con reducción de ruido**: el estilo es plano, no hace falta más.
- 3 rebotes de luz en total, sin difusos.
- 24 capas de transparencia (los efectos son cartas apiladas). Si se ven cuadrados negros dentro de un estallido, faltan capas.
- Color `Standard`, no `Filmic`/`AgX`: los colores planos quedan lavados con esos.
- `use_persistent_data`: no vuelve a cargar todo en cada cuadro.

## En paralelo y sin perder nada

- Un proceso por núcleo, cada uno con **un hilo** (`HILOS=1`). Medí el consumo de RAM en una escena grande y reducí `-p` si hace falta.
- Cuadros repartidos salteados (0, 4, 8… / 1, 5, 9…): los pesados se reparten parejo.
- **PNG sueltos**, nunca video directo: si se corta, se retoma. `rinde.py` saltea lo que ya existe.
- `TOPE=80` corta cada tanda a los 80 segundos.

## Armar el video

`python scripts/video.py cuadros video.mp4 --audio sonido.txt --congela 58:4`

H.264, CRF 16, `yuv420p` (si no, no abre en muchos celulares), `faststart`, audio AAC cuando corresponde, con objetivo de −14 LUFS salvo que se indique `--sin-normalizar`. Volvé a medir el resultado.

## Revisar antes de entregar

- [ ] Cantidad de cuadros y duración correctas; audio y video miden lo mismo.
- [ ] Volumen −14 a −12 LUFS, pico por debajo de −1 dB.
- [ ] Primer cuadro: ya pasa algo. Último: no termina de golpe.
- [ ] Hoja del video **final**, no de los cuadros.
- [ ] En un celular: ¿se entiende en chico y sin sonido?
- [ ] Texturas empaquetadas dentro del .blend.
- [ ] Decir qué se probó y qué no.

## Formatos

| Destino | Tamaño |
|---|---|
| TikTok, Shorts, Reels | 1080×1920; acción en el centro, lejos de los 300 px de abajo y 120 de la derecha |
| YouTube, showcase | 1920×1080 |
| Discord | 720p liviano |
| Loop | sin sonido, 1:1 |

## Prueba de reloj

`python pruebas/montaje.py -v` genera dos secuencias numeradas, comprime y vuelve a leer el orden de los cuadros. También prueba una pausa de cuatro dibujos a 30 sobre una entrega a 60, un hueco en la numeración y un ataque sonoro después de la pausa. Con `--fin` se exige la última media muestra a 60 fps. Al deducir el final sin `--fin` se conserva el comportamiento de completar el último par si termina en un dibujo entero. Evitá esa ambigüedad especificando el final.
