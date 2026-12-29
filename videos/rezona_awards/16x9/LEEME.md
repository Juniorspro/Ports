# Rezona Awards 2026 · versión horizontal 16:9

Los tres videos en 1920 × 1080 a 60 fps, hechos con three.js cuadro por cuadro (sin timers ni azar suelto: todo sale de `cuadro(t)`).
Acá están sólo los scripts. El material de Rezona (tapas, personajes, música, voces y fuentes) y los renders no se suben.

| Archivo | Qué hace |
|---|---|
| `motor.js` | Motor: 8 muestras por cuadro (sombra de área, luz de domo, profundidad de campo, antialias y obturador de 1/60 s), pisos espejo, brillo, curva de película y grano |
| `sets.js` | Escenografía: luces, ciclorama, arcos, podios, haces, platea, títulos 3D apilados, cortes por capas y contador en pantalla |
| `gala.js`, `cierre.js`, `cubo.js`, `utileria.js` | Teatro, cierre común, el cubito con su luna, y los accesorios de Rezo |
| `v1.js`, `v2.js`, `v3.js` | Los tres videos |
| `mini.js` | Las tres miniaturas |
| `hs.sh`, `render.mjs` | Hojas de control y render por cuadros |
| `congela.sh`, `cola.sh`, `arma169.sh` | Copia congelada, cola de render y salida en 1080p, 720p y 480p |
| `audio/` | Mezcla a −14 LUFS a partir de los eventos que exporta cada video (`evs.mjs`) |
| `pagina/` | Generador de la página pública y su prueba de reproducción |
