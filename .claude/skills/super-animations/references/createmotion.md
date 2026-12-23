# Lo aprendido de createmotion.io (motif, «The Motion Index»)

Es un archivo con más de 5.300 animaciones hechas con Claude, de unos 3.800 creadores, con guías, prompts (904 tienen el
prompt) y tutoriales. Leído en diciembre de 2026. Las cifras son las que publican los creadores; el sitio no las
comprobó.

## La idea de fondo

Claude no genera video filmado: **escribe código** (HTML, CSS, SVG, Canvas, three.js, React) que se reproduce como
animación. El MP4 sale de renderizar ese código: cuadro por cuadro en un navegador sin ventana + ffmpeg, Remotion,
HyperFrames o Claude Motion.

## Rutas para sacar video

| Ruta | Qué necesita | Para qué |
|---|---|---|
| HTML suelto + `scripts/render.mjs` (Playwright + ffmpeg) | Node y ffmpeg (ya están en el entorno) | Lo de todos los días: loops, títulos, explicadores |
| Remotion (`npx skills add remotion-dev/skills`) | Node; revisar la licencia antes de un uso comercial | Proyectos de video largos y versionados en React |
| HyperFrames (HeyGen, Apache-2.0) | Node 22+, ffmpeg | Video desde HTML con su propio flujo |
| Claude Motion (beta) | Sólo los planes Team y Enterprise | Exportar a MP4 sin salir de Claude |
| Lottie (skill text-to-lottie o el MCP de LottieFiles) | — | Logos e íconos animados livianos para apps |
| Blender (conector oficial y MCP) | Blender abierto | 3D de verdad: nubes de puntos, luces y render |

## Reglas que repiten todos los buenos

1. **Cada cuadro es una función del tiempo.** `seek(t)` o `renderFrame(ctx, frame)`: sin timers, sin `random()` que
   cambie entre renders, sin transiciones CSS (en un render cuadro por cuadro no se ven bien). El índice del cuadro es el
   único reloj.
2. **Guion de golpes antes del código.** Escena, qué se mueve, cuánto dura. Se aprueba y recién ahí se anima.
3. **Hoja de control antes del render.** Cuadros sueltos o una hoja con 8 momentos; los errores aparecen ahí y no
   después de un render largo. El modelo no puede ver el movimiento: sólo cuadros y mediciones de audio.
4. **Números, no adjetivos.** «Suave y pulido» da el tiempo por defecto y rebote en todo. Se dan ms, curvas, retrasos
   del escalonado y porcentaje de pasada.
5. **Pocos elementos y pausas más largas.** Los primeros borradores siempre son rápidos y amontonados.
6. **Una sola cosa por escena:** lo que el espectador tiene que notar primero. No armar una página web: es un video.
7. **Material real.** En videos de producto, las pantallas y los componentes reales, no una interfaz inventada.
8. **Cambiar una cosa por vuelta** («más lento un 25 % y sostener el último cuadro 1 s; el resto igual»).
9. **El loop cierra:** el último cuadro es igual al primero.
10. **Movimiento reducido** y nada de destellos fuertes.

## Valores concretos sacados de los prompts publicados

- **Pasadas (overshoot):** apariciones con un 18 % de pasada; aplastado de 9 cuadros (8 % más ancho y 10 % más bajo) en
  los cambios de pose.
- **Inactividad:** balanceo de 0,5° y respiración de 0,6 % de escala; nada quieto más de unos 2 s.
- **Subtítulos:** cada renglón sube 24 px y aparece en 9 cuadros. El texto sube por una máscara, no aparece con un
  fundido.
- **Cámara:** cada estado ocupa un 60 % del cuadro; un acercamiento lento del 100 % al 104 %; un golpe de zoom del 7 % en
  el remate.
- **Una sola curva para todos los morphs:** `cubic-bezier(.45,0,.15,1)`. Resortes cerrados con poca pasada para lo que
  aparece; amortiguamiento crítico para asentar.
- **Pausas:** 400–700 ms; el último cuadro, 1,2 s. Una imagen nueva cada 2,2 s como mucho (pizarra); etiquetas en
  0,3–0,8 s; títulos en 1,2–3 s.
- **Desenfoque de movimiento:** promediar 4 subcuadros por cuadro.
- **Música:** grilla de 120 BPM; si el tema no coincide, se corrige el tiempo una vez (`t × 12 / 12,81`) en vez de mover
  las claves. Los golpes se ubican con los tiempos **medidos**, no con el BPM declarado: el BPM declarado se corre unos
  0,7 s por minuto y lo detectado queda a menos de 30 ms.
- **Audio:** −14 LUFS para la web (−23 para TV); la voz con picos de −3 dBFS y los efectos a la mitad; un pasabajos de
  4,5 kHz a la música y los efectos; la música bajo la voz (ducking); narración a unas 2,4 palabras por segundo, con
  0,1–0,2 s entre frases.
- **Seguridad en 9:16:** el texto clave a 80 px de los costados y a 100 px de arriba y de abajo; títulos de 84 px como
  mínimo. En TikTok (`rodaje`): arriba 180 px, abajo 420 y a la derecha 150.
- **Formatos:** un mismo componente en 16:9, 9:16 y 1:1, con un ajuste de diagramación por formato, sin recortar.
- **Capas con transparencia:** para editores, ProRes 4444 con `yuva444p10le`.

## Estructuras que funcionan

- **Explicador:** el gancho en los primeros 4 s (el primer medio segundo ya es un evento) → título → 4–5 golpes, una
  imagen por golpe → un remate de una línea.
- **Promo de producto (menos de 40 s):** problema → la forma vieja → el producto en acción → procesando → resultado →
  adónde va → la frase de valor.
- **Showreel con una forma:** una sola forma negra que se transforma en grabación, onda, transcripción, lista,
  calendario y aviso; el último cuadro coincide con el primero.
- **Lanzamiento:** el changelog pasa a guion de golpes; gancho, presentación, 2–3 funciones y cierre en 15–25 s.
- **Kinetic type de un discurso:** ventanas de tiempo explícitas, cada una con su función retórica; una serif de alto
  contraste para el discurso, una grotesca pesada para las palabras que cargan peso y una mono para los indicadores.

## Estilos probados (mismo prompt, sólo cambia la línea de estilo)

Pop art, VHS glitch (separar en tres colores para el corrimiento), mosaico, mundo de caramelo, risografía (capas de
tinta en multiplicar), pizarra, libro de cuentos, rayos X, vóxel 3D y bordado. Nueve salieron al primer intento.

## Por qué los videos de IA se ven genéricos

Sin un brief, gana lo que el modelo usa por defecto: las mismas fuentes, las mismas curvas, rebote en todo y frases de IA
(«cada X tiene el mismo Y»). Se arregla con una guía de estilo hecha a partir de referencias, el material real, una idea
por escena, nada de afirmaciones inventadas y una lista de cosas prohibidas (las fuentes, la paleta y la diagramación
que el modelo elegiría primero).

## Datos de costo publicados

- Un explicador de 30 s con Fable 5.2 lleva unos 12–15 minutos.
- Un video de 30 s con narración costó unos US$0,31 de API.
- Una web 3D con scroll llevó 25–45 minutos y unos 500 mil tokens.
- Un aviso de 53 s con Opus 5.5 en el plan Pro gastó un 12–13 % de una sesión de 5 horas; Fable 5.2 gastó un 30–35 %.

Para lo diario conviene el modelo mediano; el grande queda para lo difícil (ver `ahorro-tokens.md`).
