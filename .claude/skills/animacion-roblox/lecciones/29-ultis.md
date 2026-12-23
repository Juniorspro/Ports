# 29 · Ultis cinemáticas (una por estilo)

Diez hechas y rendibles en `ejercicios/ultis/`: callejero, boxeo, karate, taekwondo, capoeira, muay thai, grulla, lucha, tambaleo y bestia. Cada guion dice arriba su
idea, su lugar, su lente y sus contactos. Para una nueva, copiar la más parecida.

## Que no se parezcan entre sí

Se decide en una tabla **antes** de animar. Dos ultis no pueden compartir ninguna columna:

| | Idea en una frase | Lugar | Aura | Cámara |
|---|---|---|---|---|
| Karate | una sola piña parte el mar | espejo de agua, sol rojo | plata | quieta y simétrica; se rompe en el golpe |
| Grulla | la grulla se lo lleva | lago con bruma | rosa | flota, lenta |
| Lucha | lo clava desde el espacio | cañón | violeta | desde el piso, pesada |
| Tambaleo | cada caída es un golpe | calle de faroles | esmeralda | borracha: se hamaca y el fov respira |
| Bestia | caza | bosque con luna | carmesí | de depredador; corta en negro en cada zarpazo |

El color se elige con `@ color` y manda en todo: aura, rayos, grietas, brasas y animal. **No todas rojas.**

## Estructura (200 cuadros, 6 a 7 segundos)

1. **0–17 presentación**: plano general, lugar y guardia propia (la espera renovada, exacta).
2. **18–70 tres o cuatro golpes**, cada uno con otra cámara y uno al menos pegado al cuerpo.
3. **70–107 carga**: silencio, cara, algo gigante que se arma atrás.
4. **108–112 el golpe**: 1 a 3 cuadros de impacto a dos tintas y congelado de 4 a 5.
5. **113–150 la escala**: corte a un plano enorme donde se ve lo que hizo (el mar partido, la luna rajada, el pueblo entero).
6. **150–206 aguante**: vuelve a su guardia, serio; el rival cae atrás.

## Lo que se aprendió haciéndolas

- **La silueta del contacto se mira en perfil.** Desde arriba o desde atrás, a dos tintas, es una mancha.
- **El brazo cercano a la cámara tapa.** Mirando a +X, el de la cámara es el derecho; mirando a −X, el izquierdo. El golpe grande va con el **otro**, o la cámara cruza.
- **La cámara no puede quedar adentro del cráter** ni detrás de la espalda del rival: revisar en la hoja cada cuadro de corte.
- **El animal gigante va de tres cuartos**, corrido para un costado del muñeco. De frente un hocico no se lee.
- Un efecto que representa algo real (ala, dragón, lobo) **se dibuja con su anatomía**, pieza por pieza y en el color del aura: `alas.py`, `dragon.py`, `lobo.py`.
- Lo gigante necesita algo chico al lado: el muñeco, un techo, un árbol.
- Cuadro negro de 1 a 3 cuadros antes de un corte fuerte (`@ negro`): vale más que otro destello.
- Sonido: silencio de .04 a .1 s justo antes del golpe grande.

## Revisar

Hoja con un cuadro por toma y **todos** los contactos, a 45 % y con el pase final. Preguntar en cada uno: ¿quién le pega a quién?, ¿se ve la cara?, ¿algo tapa?
