# 37 · Interfaz del juego e íconos

Las curvas y tiempos están en la lección 16. Acá, cómo se ve y qué se corrigió.

## Íconos
Correcciones: «están horribles los íconos sus contornos negros o gruesos», «hazlo más suave sin contorno», «Pero mejores we eso es muy aislop».

**Sí:** recorte plano, 2 o 3 tonos, una idea por ícono, silueta que se entienda a 48 píxeles, sombra hecha con un corte o con trama de imprenta, ángulo de tres cuartos con energía.
**No:** contorno negro, bisel, brillo blanco arriba, volumen de arcilla o plástico, borde dorado, marco repetido, destellitos.

Si se generan con IA, el pedido tiene que **prohibir** todo eso con nombre y apellido, pedir una grilla exacta («10 objetos en 5 columnas y 2 filas, nada se toca, fondo transparente») y después se recorta cada celda. Probar tres direcciones de arte distintas antes de elegir.

    ART DIRECTION: contemporary animated-superhero-film print style with NO linework: every object is built only from
    flat overlapping color planes with confident angular-yet-smooth cut shapes; shadow side rendered with a clean
    halftone dot pattern; limited palette of deep indigo, warm red, cream and one accent per object.
    STRICTLY FORBIDDEN: outlines, black contour lines, clay or plastic look, glossy 3D render, emoji look, bevels,
    inner glow, sparkles, metallic gold rims, white sticker borders, text, drop shadows, tiles or frames.

## Pantalla de pelea en el celular
- Pocos botones: lo que se puede hacer solo, se hace solo (sprint con el joystick, golpe al piso con doble salto + golpe).
- Botones chicos, con dibujo y sin palabras. Los pulgares no tapan al personaje.
- Un medidor de carga nunca es un anillo de rayitas: es un dibujo que se llena cuadro por cuadro.
- Lo que no hace falta, se esconde: en la ulti y en las escenas se apaga todo y vuelve al terminar.

## Paneles con una sola familia
Un módulo con las piezas (panel, cinta de título, botón, barra) y todos los menús lo usan. Papel claro, tinta oscura, sombra dura corrida, título torcido 2°, trama de puntos en una esquina, silueta de la ciudad abajo. **Un color por panel**, no cinco.

## Minimapa
- El dibujo sale **de los mismos datos que la ciudad**, no de una captura.
- Norte fijo arriba y la que gira es la flecha del jugador: en Roblox un recorte redondo no recorta imágenes giradas.
- Lo importante que queda afuera se pega al borde del círculo; lo demás desaparece.

## Tres idiomas
Todo texto va en una tabla `{ es, en, pt }` desde el primer día. El portugués y el español son un 20 a 30 % más largos: dejar lugar o achicar la letra con un mínimo.
