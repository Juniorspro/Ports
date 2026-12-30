# 15 · Luz, color y cuadros de impacto

Contá por separado dibujo y exposición. En P000 un mismo contacto usa un dibujo en tinta oscura dos veces y su variante clara dos veces. La cámara se vuelve a mover antes del cambio de pose. Mirá la secuencia completa a brillo moderado y ofrecé un pase de menor contraste si los destellos distraen. Una cuenta de fotogramas por sí sola no garantiza seguridad frente a destellos.

## Cuadros de impacto

Un cuadro (o dos) donde la imagen deja de ser «real»: fondo plano, personajes en silueta, rayones.

| Video | Qué hace |
|---|---|
| 221534 (258, 259) | blanco con rayones negros y después **el inverso** |
| 221540 (35–36) | negro con garabatos blancos |
| 221540 (242) | una extremidad entera azul plana |
| 221531 (273) | todo blanco |
| 221531 (97) | cuerpo celeste plano |

**Reglas**
1. 1 o 2 cuadros. El segundo es el opuesto del primero.
2. Sólo en los **2 o 3 golpes** que importan de toda la pieza.
3. Tiene que verse la **silueta** de los dos en el contacto: por eso no van smears ese cuadro.
4. **Sin piso**: fondo parejo.
5. Van **en** el contacto y el siguiente; el estallido normal aparece en el tercero.
6. Cuidado con los destellos: varios fogonazos de pantalla completa por segundo pueden hacer mal a personas con epilepsia fotosensible. No más de 3 por segundo, y en
   un juego, con opción para apagarlos.

En el motor: `@ fx impacto 58 255 255 255 12 10 14` (fondo blanco, personajes casi negros) y `@ fx impacto 59 12 10 14 255 240 200`.
En Studio: `Highlight` negro en los dos personajes + `ColorCorrectionEffect` con `Brightness` 1 y `Contrast` alto durante 1/30 s, o una esfera blanca enorme sin luz alrededor.

## Luz

- **Tres luces**: sol (principal), relleno del cielo (azulado), contraluz (separa del fondo). La mayoría de los R6 «feos» no tienen contraluz.
- El sol se acomoda **por toma**.
- **La sombra en el piso es información**: dice la altura. No la apagues.
- Plástico de Roblox: mate, sin brillo. La cara en sombra es bastante **más azul** que la iluminada, no sólo más oscura. (Al recrear 221540, el ajuste automático
  no distinguía piso de cuerpo hasta que se corrigió ese azul.)

## Clima como efecto

221540 cambia de día a noche **en un corte** para el golpe final: es el efecto más grande de la pieza y cuesta una clave. Orden que usa: celeste → negro con silueta
roja → violeta → rojo → noche → atardecer.

| Clima | Cielo | Sol | Ambiente | Sirve para |
|---|---|---|---|---|
| Día | celeste con horizonte claro | fuerte | alto | pelea pareja |
| Atardecer | gris verdoso con mancha dorada | de costado, cálido | medio | final, nostalgia |
| Noche | casi negro, azul | apagado | muy bajo + contraluz de color | poder, último golpe |
| Contraluz nocturno | noche + corona dorada | contraluz dorado fuerte | bajo | silueta |

Que la noche no se coma a los personajes: contraluz de color y 30 % de ambiente como mínimo. **Silueta clara sobre oscuro** o al revés; silueta negra sobre disco
negro no se lee.

## Color por personaje

- Cada peleador tiene **valor** distinto (uno claro, otro oscuro), no sólo otro color. En blanco y negro se tienen que distinguir.
- Un color de poder para cada uno: azul contra rojo (221540), dorado contra rojo (una ulti de práctica).
- El escenario, apagado. Si el piso compite, se pierde la silueta.

## Texto en pantalla

221540 muestra «BLACK FLASH!!» 16 cuadros. Enorme, inclinado, con borde, **entra ya grande** y tiembla. Va **delante** de la acción pero no sobre la cara. Fuente condensada
y pesada. Una vez por pieza.
