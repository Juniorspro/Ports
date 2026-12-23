# 221531 · @selsegisvfx · combo de espada con remate a cámara

1024×576, 30 fps. 881 cuadros de contenido: la misma secuencia de ~280 cuadros aparece unas tres veces (los fogonazos blancos caen en 273,
553 y 832). Está capturado **dentro de Roblox**: piso de baldosas, cielo celeste, R6 con espada.

## Cuadro por cuadro (primera vuelta)

| Cuadros | Qué pasa | Detalle que importa |
|---|---|---|
| 0–44 | Quieto, lejos, cámara fija | Un segundo y medio de nada: contraste para lo que viene |
| 45–54 | Se tira a una estocada baja, brazo atrás; aguanta 48–54 | Baja en 3 cuadros y sostiene 6 |
| 56–58 | Sube de golpe | 2 cuadros |
| 60–80 | Gira parado sobre su eje | Anillo de salpicadura blanca en los pies en 62, 70 y 76 (cada 6 a 8 cuadros): marca cada vuelta |
| 82–84 | Salto con los brazos abiertos; cae en 84 con otra salpicadura | |
| 86–96 | Se arma agachado, espada atrás; **aguanta unos 10 cuadros** | El resorte se comprime |
| **97** | Suelta. El cuerpo entero es **celeste plano**, con un anillo blanco vertical y un arco en el piso | El destello es de cuerpo completo, no una luz |
| 98–103 | El celeste se va apagando mientras los brazos ya cambian de pose | El destello tarda 6 cuadros en irse |
| 97, 102, 106, 111, 115, 120 | Un anillo blanco **nuevo cada 4 o 5 cuadros** | Dura entero 1 cuadro y se desvanece en 1 o 2 |
| 98–150 | Ráfaga: silueta distinta cada 1 o 2 cuadros | Púas oscuras y astillas alrededor; el piso guarda un arco blanco |
| 150–176 | Los efectos se disuelven | Humo y pedacitos, sin golpes nuevos |
| 178–187 | Agarra al rival (armadura oscura, corona); medio anillo blanco y otro que viaja; rayas radiales grises | |
| 188–203 | Viñeta oscura; el cuerpo se da vuelta hacia cámara | |
| 204–227 | **Primerísimo primer plano sostenido ~24 cuadros**, con rayitos celestes que recorren la pieza | Aguante justo antes del final |
| 228–238 | Trazos curvos celestes, estallido blanco/negro/celeste, anillo; la cámara se va a vista de arriba | |
| 240, 248, 256, 264 | Cuatro golpes teletransportados, **uno cada 8 cuadros exactos** | Cada uno: 2–3 cuadros de estrella y la pantalla teñida de celeste; una cinta de plumas los une en arcos |
| 272–273 | Acercamiento y cuadro todo blanco | |
| 274–288 | Piña final **hacia la cámara**, en escorzo, con humo celeste que se despeja | |
| 288–322 | Se queda en la pose | Más de un segundo de silencio |

## Por qué funciona

1. **Quietud → ráfaga → quietud → ráfaga → final → quietud.** Nunca hay más de unos 50 cuadros seguidos de lo mismo.
2. **El aguante largo está justo antes del golpe que importa** (86–96 y 204–227).
3. **Los anillos marcan el pulso.** No acompañan cada pose: caen con regularidad y dejan que las poses cambien por debajo.
4. **El destello de cuerpo entero** reemplaza al cuadro de impacto: es barato en Roblox (`Highlight`) y se lee en un celular.
5. **El remate va hacia el que mira.** Todo el combo es de costado o de arriba; sólo el último golpe apunta a la cámara.

## Cómo llevarlo a tu animación

1. Elegí un pulso para la ráfaga (4 o 5 cuadros) y ponele un anillo en cada pulso.
2. Escribí poses distintas cada 2 cuadros sin que coincidan con los anillos.
3. En el primer cuadro de la ráfaga, `@ fx destello A 97:1 103:0 90 235 255`.
4. Antes del remate, 20 a 25 cuadros de primer plano casi quieto.
5. Último golpe: la mano a menos de 2 studs de la cámara y el cuerpo detrás, chico.

**No copiar:** la coreografía y el diseño de los efectos son de su autor. Lo que se usa es el ritmo y la estructura.
