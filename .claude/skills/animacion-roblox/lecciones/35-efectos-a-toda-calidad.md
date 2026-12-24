# 35 · Efectos en Roblox a toda calidad

La biblioteca completa está en `companeras/vfx-roblox/` (dibujos, mallas, aura, clima, destrucción). Acá, lo que manda.

## Dos estilos, dos técnicas
- **Animación tipo cómic:** mallas por cuadro, 5 a 11 modelos distintos, uno prendido por vez.
- **Anime:** dibujos 2D en hojas de cuadros (llamas, destellos, humo, rayos). Si algo se ve «cartoon», es que faltaba esta.

## «No se ven en su full resolución»
1. El dibujo se hace al **tamaño máximo en que se va a ver**, no al que entra cómodo en la hoja. Una imagen de Roblox llega a 1024×1024: lo que no entra se parte en dos.
2. Las mallas curvas (aros, domos, hojas de tajo) llevan más lados cuanto más grandes en pantalla: 64 a 96 en un aro que llena la vista.
3. El borde de la imagen llega a transparente **antes** del límite, y los píxeles transparentes llevan el color del borde (si no, queda un halo gris).
4. Índice + transparencia, y el color se pone al cargar: una biblioteca sirve para 13 poderes sin pesar 13 veces.
5. Mirar siempre una captura al 100 %, no achicada.

## Que se vean caros (sacado de mirar efectos buenos por dentro)
- **Copia negra atrás** del destello claro: el mismo dibujo, 10 a 15 % más grande, oscuro y un cuadro atrasado. Contra el cielo hace toda la diferencia.
- **Sellos de piso cortos:** 0,3 s en total, con entrada, aguante y salida; no un degradé largo.
- **Dos hojas de cuadros alternadas** en el mismo lugar, corridas media fase: deja de verse el bucle.
- **Achicarse rápido en vez de desvanecerse.** Un destello que se afina se lee como dibujo; uno que se aclara, como humo.
- **Motas hacia adentro** en la carga, hacia afuera en el golpe.
- **Varios aros apilados** con giros y velocidades distintas, en vez de uno grande.

## Tamaño: la regla corregida
- **Golpe común:** 3 a 5 studs, 3 a 5 cuadros, sin tapar a nadie (lección 14).
- **Ulti y semiulti:** enormes. Pilar, ciudad, montaña o cielo; el cuerpo queda chico adentro del efecto y la cámara se aleja para que entre.
- Tope por **tamaño en pantalla**, no por studs: si el radio pasa del 36 % de la distancia a la cámara, se achica solo.

## Una cosa dibujada es esa cosa
Si el efecto es un ala, un lobo o un dragón, se dibuja con su anatomía (`scripts/alas.py`, `lobo.py`, `dragon.py`) y del color del aura. Rayitas con forma de ala no alcanzan.

## Lo que cuesta
Tope de piezas vivas por efecto, se reciclan las copias, todo muere aunque se corte la ulti a la mitad. Destellos de pantalla completa: 2 por segundo como mucho y con opción de apagarlos.
