# 09 · Luz, cielo y gráficos

## Un solo dueño
Una sola función escribe Lighting, Bloom y corrección de color. Dos scripts peleando son la causa número uno de las pantallas blancas. [`Luz.luau`](../scripts/roblox/Luz.luau) tiene una base (`Luz.dia("tarde")`) y una capa de escena (`Luz.escena({...})`) que al sacarla vuelve exacto a lo de antes.

## Bloom sin quemar
- **Umbral mayor que 2.** Sólo brilla lo que se pintó para brillar; piel y paredes claras quedan afuera. Intensidad .3–.4, tamaño 14–20.
- Tope de brillo en los dibujos: 2,2. El color sale del dibujo, no del brillo.
- Muchas capas aditivas juntas suman blanco. Bajá la opacidad de cada una cuando hay más de tres encima.
- Una luz a menos de 5 studs quema la piel. Va detrás del cuerpo y baja.
- Revisá **cada** escena con los gráficos al máximo: ahí es donde explota. En nivel bajo no hay Bloom y todo parece bien.
- Una capa oscura muy fina en pantalla (92–95 % transparente) baja los blancos sin tocar el color.

## Bases que funcionan
| | Hora | Brightness | Sol | Densidad del aire |
|---|---|---|---|---|
| Día | 14,2 | 2,1 | 255 246 226 | .22 |
| Tarde | 17,1 | 2,3 | 255 214 164 | .28 |
| Noche | 21,5 | 1,1 | 170 190 255 | .30 |

Sombra fría y luz cálida. El ambiente nunca es gris neutro. Un sol bajo y de costado da más forma que uno alto. Technology: Future para sombras de luces; ShadowMap si el celular sufre.

## Tres planos
Frente oscuro, medio con contraste, fondo claro y con niebla del color del cielo. El personaje se separa por **valor** (claro contra oscuro) antes que por color. Mirá la escena en gris: si no se lee, el color no la salva.

## Luz volumétrica ([`Volumetrica.luau`](../scripts/roblox/Volumetrica.luau))
Una grilla clavada en el mundo tira rayos al sol. Donde llega nace un haz; donde algo lo tapa, el haz se corta y abajo queda la franja de sombra.
- Los haces se ven en el **borde** entre sol y sombra. En un campo pelado no hay nada que mostrar.
- Contra el sol se ven mucho más: `m³` del producto entre la mirada y el sol.
- A menos de medio ancho de la cámara se apagan, si no lavan la pantalla.
- Nueve rayos por cuadro, repartidos. 84 celdas de 12 studs.
- **Sólo con la barra al máximo**, y descansa 25 s si baja de 42 cuadros por segundo.
- Probalo con árboles: la sombra la hace la copa, no el tronco.

## Niveles de gráficos
`UserSettings():GetService("UserGameSettings").SavedQualityLevel.Value`: 0 es automático. Se lee cada segundo, porque el jugador lo cambia en vivo. 1–3 sin Bloom, sin sombras lejanas y mitad de partículas · 4–7 normal · 8–10 todo. **Que cambie la riqueza, no la lectura**: el golpe se entiende igual en nivel 1.

## Cielo y clima
Un cielo pintado (seis caras o una cúpula) da más carácter que el de fábrica. Clima = luz + niebla + partículas + sonido + suelo mojado, y todo cambia junto en 3 a 6 s. La lluvia no cae bajo techo: un rayo hacia arriba desde la cámara lo resuelve.

Más: [luz y color](../lecciones/15-luz-color-y-cuadros-de-impacto.md) · [efectos a toda calidad](../lecciones/35-efectos-a-toda-calidad.md)
