# Recetas de efectos (propias, independientes del motor)

## Composición: 3 capas y un golpe
- **Anticipación** (0,1–0,4 s): algo que crece o se junta hacia el punto de acción (brillo que se carga, polvo que se
  aspira, la pose que se echa atrás). Avisa sin tapar la silueta.
- **Golpe** (1–3 cuadros): la capa principal. Un destello corto de alto contraste (cuadro de impacto: la pantalla en dos
  tonos 1–2 cuadros), forma clara (anillo, estrella, línea de velocidad) y la cámara que tiembla 2–6 cuadros.
- **Resto** (0,3–1,2 s): chispas que caen con gravedad, humo que se abre y se apaga, marcas en el piso. Siempre más
  apagado y más chico que el golpe.
- Una sola capa protagonista por momento; las otras son de apoyo (menos opacidad, menos tamaño, colores vecinos).

## Chispas / partículas
- Pool fijo creado al empezar; cada partícula: posición, velocidad, vida, tamaño, color. Nada de `new` por cuadro.
- Nacen en un cono hacia afuera del impacto, velocidad 3–8 m/s, gravedad 9,8, arrastre 2–4/s; se achican y se apagan
  con la vida (curva fácil-salida). Mezcla aditiva para lo que brilla, normal para polvo y humo.
- Estiradas en la dirección de la velocidad (líneas, no puntos) para que se lea el movimiento.

## Humo / polvo
- Pocas láminas grandes (8–20) con textura blanda, que crecen (×1,5–3) y rotan despacio, opacidad que sube rápido y baja
  lento. Color del entorno, nunca negro puro. Sin mezcla aditiva.

## Rayos / electricidad
- Desplazamiento del punto medio: segmento A→B, se corre el medio al costado ±largo·0,25, se repite 4–6 veces bajando el
  desvío a la mitad. Se regenera cada 2–3 cuadros (no cada cuadro: parpadea feo). Una rama corta cada tanto.
- Dos pasadas: núcleo blanco finito + halo del color ancho y transparente.

## Fuego
- Láminas que suben (1–2 m/s) con ruido lateral, de amarillo a naranja a rojo oscuro a humo; base ancha, punta fina.
  Una luz puntual que titila (8–12 Hz, ±20 %) vende más que muchas partículas.

## Estelas
- Cinta con los últimos N puntos (N = 12–20), ancho y opacidad que bajan hacia la cola; el color de la cabeza más claro.

## Aura (fases de evolución)
- Fase 2: un anillo suave en el piso que late + 6–10 motas que suben girando.
- Fase 3: lo anterior + llamas/rayos del color del personaje alrededor del cuerpo + un brillo de contorno (rim) que late.
- El aura nunca tapa la cara; menos intensa cuando hay un golpe en pantalla.

## Resplandor (bloom)
- Umbral → reducir a ½/¼/⅛ → difuminar separable → sumar. En celulares flojos: sólo ¼ y un difuminado de 5 lecturas.

## Calidades y movimiento reducido
- Bajo: la mitad de partículas, sin humo, sin temblor de cámara fuerte; el golpe se mantiene (es la información).
- Movimiento reducido: sin temblor ni destellos de pantalla completa; el golpe se marca con un anillo y un número.
