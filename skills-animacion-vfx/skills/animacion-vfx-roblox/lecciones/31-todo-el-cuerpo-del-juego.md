# 31 · Todo el cuerpo del juego: que ninguna animación quede vieja

Pasa siempre: las peleas quedan sueltas y el resto (caminar, saltar, subirse a un auto, la gente de la calle) sigue duro. El
ojo lo nota porque el cambio pasa en el mismo cuerpo. Acá está cómo se rehicieron las 85 animaciones restantes de un juego.

Los guiones están en `ejercicios/juego/` (`heroe.txt`, `gente.txt`, `autos.txt`) y se cocinan con `scripts/al_juego/movidas.py`:

    MOVS_SAL=<carpeta> python3 scripts/al_juego/movidas.py hoja x_entra,x_sube salida.jpg   # hoja de cuadros rápida
    MOVS_SAL=<carpeta> python3 scripts/al_juego/movidas.py todo                             # todas, y los módulos para Roblox

## Cómo se escriben
1. **Un ciclo se escribe tres veces y queda la vuelta del medio.** Los resortes (cabeza, brazos) ya vienen andando y el
   ciclo cierra solo, sin tirón.
2. **La segunda mitad de una marcha es la primera en espejo**, pero sólo las piernas y la cadera: los brazos llevan una
   diferencia propia para que uno no copie al otro.
3. **Lo que maneja el juego con un número** (agacharse, ir de costado, colgar del borde) se cocina muy lento: si no, la
   pose trae arrastre de una velocidad que en el juego no existe.
4. **Los pasos por segundo salen de la velocidad**, no del reloj: 4,7 studs/s → 1,03 vueltas; 10 → 1,32; 22 → 1,52; 32 → 1,82;
   50 → 2,15. Así ningún pie patina, ni el del héroe, ni el del ladrón, ni el de la cinta del gimnasio.
5. **El que camina en la calle no es el que corre más lento**: marcha propia, con el torso atrás y los brazos cansados.

## Subirse a un auto (y a cualquier cosa con asiento)
- **«El tipo se sube al revés».** La causa: el cuerpo entraba girado al revés del asiento y la animación terminaba mirando la
  luneta. Regla: **la animación termina mirando a donde mira el asiento** (giro final = 0 respecto del auto) y se
  comprueba con un dibujo desde arriba, con y sin chofer, de los dos lados.
- Dos maneras de entrar: *cola primero* (se sienta de costado y mete las piernas) y *pierna primero*. La primera va cuando
  hay que ocupar el lugar que quedó libre recién; la segunda, con el auto vacío.
- **La película, una sola vez.** Lo largo y lindo se ve la primera vez y se guarda. Después es corto (menos de 2 s), en
  tercera persona y con la cámara del jugador quieta donde estaba: correr a la puerta, abrir, sacar al que maneja, meterse.
- **El sonido sale del cuadro**, no de un reloj aparte: el martillazo suena cuando la mano llega.
- Los brazos de un R6 son anchos: sentado, el cuerpo mide 4,2 de hombro a hombro. O el asiento va más al centro o la mano
  atraviesa la puerta.

## Probar sin abrir el juego
Una simulación recorre todos los estados (parado, sprint, cornisa, barra, barrotes, agua, picada, voltereta, borde…) y mide
tres cosas en cada cuadro: cuánto salta cada pieza entre un cuadro y el siguiente, cuánto se hunde en el piso y si el
animador nuevo se quedó sin dibujo. Los números encuentran el error; la hoja de cuadros dice si es lindo.

## Errores que aparecieron
- Un salto mientras corría repetía el aterrizaje: cada dibujo de una sola pasada necesita saber que ya terminó.
- Un muñeco sin su dibujo cargado se caía entero: siempre una pose de reserva.
- Dos fases con el mismo nombre («sube» en la película y en la entrada rápida) le robaban la cámara a la otra.
