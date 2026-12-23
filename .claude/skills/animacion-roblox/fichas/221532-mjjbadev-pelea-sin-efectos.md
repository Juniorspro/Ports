# 221532 · @mjjbadev · pelea larga sin un solo efecto

1376×576, 30 fps, 552 cuadros de contenido. Fondo de mar y cielo, dos R6 con sombrero cónico. **No hay destellos, estelas ni sacudones**:
todo el impacto sale de las poses, del timing y de la cámara. Es el mejor video de los quince para aprender animación pura.

## Cuadro por cuadro

| Cuadros | Qué pasa |
|---|---|
| 0–30 | Entra desde arriba, con los pies primero |
| 35–45 | Mortal |
| 60–69 | Patada giratoria; la pierna queda horizontal en 67–69 (3 cuadros para que se lea) |
| 70–75 | La cámara gira y **descubre** al rival, que no se había visto |
| 83–87 | Agarre, muy cerca |
| 88–90 | **La cámara se aleja muchísimo en 3 cuadros** (el pico de energía más alto de esa parte) |
| 90–200 | Intercambio visto de lejos: silueta nueva cada ~5 cuadros |
| 196–203 | Se acercan |
| 204 | Contacto de la patada |
| **205–209** | **Cinco cuadros idénticos: el hit-stop.** Nada se mueve, ni la cámara |
| 210–212 | Se suelta: el rival sale despedido (pico en 211) |
| 213–225 | En el piso; tramo quieto |
| 226–235 | Levanta las piernas |
| 235–300 | Primer plano del que está cabeza abajo, pateando con las piernas |
| 302–320 | Corre hacia la cámara |
| 320–332 | Alejamiento enorme |
| 334–346 | Uno lanza al otro para arriba |
| 348–425 | Pelea subido a los hombros |
| 428–480 | Ruedan |
| 482–494 | Otra vez lejos |
| 494–520 | El sombrero gigante en escorzo, pegado al lente; se sostiene ~20 cuadros |
| 524–552 | Pose de pie y fundido a negro |

## Por qué funciona

1. **El hit-stop son cuadros repetidos.** Ni cámara lenta ni pausa con temblor: 5 cuadros iguales y después el movimiento más grande de la toma.
2. **La cámara cuenta quién manda.** Lejos cuando es un intercambio parejo, cerca cuando uno domina.
3. **Cambio de escala brusco** entre 88 y 90 y entre 320 y 332: refresca la vista sin cortar.
4. **La patada queda horizontal 3 cuadros.** Si la pose extrema dura 1 solo cuadro, el que mira no la registra.
5. **La primera persona aparece recién en el cuadro 70.** Esconder algo y revelarlo con la cámara es un golpe más.

## Cómo llevarlo a tu animación

1. Animá primero sin efectos. Si así no se entiende el golpe, ningún efecto lo arregla.
2. Contacto exacto con `!` en el torso y en el brazo que pega.
3. Hit-stop: `haz.py … --congela 204:5`, o en Studio copiá la clave del contacto 5 cuadros más adelante con curva constante.
4. Después del hit-stop, que el rival recorra en 2 cuadros más de lo que recorrió en los 10 anteriores.
5. Reservá un alejamiento de 3 cuadros para el momento en que la pelea cambia de tamaño.
