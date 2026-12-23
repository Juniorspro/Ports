---
name: voice-room-shorts
description: Hace videos cortos verticales de meme (18 a 23 s, 1080×1920, en inglés) para promocionar Rezona Voice Room u otra sala de juegos con chat de voz. Mezcla la interfaz real, recortes 2D absurdos, caras deformadas y planos 3D de Blender, con voces actuadas, música a tempo exacto y sonidos de meme. Usar cuando pidan un video, un short, un TikTok o un meme de Voice Room, de sus seis juegos o de sus personajes (Max, Rezo, Kitty, Toby, Bunny, Froggy, Gary), o cuando pidan «ese estilo de edición».
---

# Voice Room Shorts

Una historia tonta contada rapidísimo, con la interfaz real a la vista. Si se puede explicar en una frase, sirve.
Para movimiento, curvas y tipografía en general, usar también `super-animations`.

## La fórmula (siete videos hechos así)

| Tiempo | Qué pasa |
|---|---|
| 0–1,3 s | **Gancho dicho y escrito**: quién y qué quiere. «He needed ONE gold.» «This is Gary.» Sin logo ni presentación. |
| 1,3–5 s | La interfaz real muestra lo que está en juego: zoom, círculo y flecha rojos. Un amigo comenta por el chat de voz. |
| 5–10 s | **Escalada**: cada plano es más exagerado que el anterior. Entra lo que no tiene nada que ver (otros juegos, el espacio, ventanas de error). |
| 10–14 s | **Fracaso** y silencio: se corta la música y un solo sonido remata. |
| 14–17 s | Rezo gana sin esfuerzo, o llega el remate triste. |
| últimos 3,5 s | Cierre: «Rezona Voice Room», una frase de dos golpes («Miss… together!») y el botón. |

- **Una sola idea por video** y un solo objetivo. Si hacen falta dos frases para explicarlo, sobra algo.
- **Un corte cada 0,8 a 1,6 s**, siempre en un pulso. Sólo el fracaso y el entierro duran más.
- Las voces cuentan la historia; el texto repite **las palabras clave**, de a una a tres, en el instante en que se dicen.
- Mitad 2D y mitad 3D. **El 3D es para los momentos fuertes**; lo absurdo sale mejor y más barato en 2D.
- Todo en inglés. No promocionar funciones que la app todavía no tiene (los stickers con audio son sólo un chiste).

## Flujo

1. **Guion por pulsos**: tabla `escena | pulso inicial–final | qué se ve | qué se oye`. Pulso = 60 / ppm. 48 a 60 pulsos.
2. **Voces y música** con Rezona: *decir antes cuántos créditos cuesta y esperar el sí*. Un archivo por personaje, con
   pausas entre líneas. Pedir emoción concreta («whispering, terrified»), no «natural».
3. **Medir antes de montar**: en qué segundo empieza y termina cada línea, y el tempo real de la música. Lo que declara
   el generador suele errar hasta 3 %: estirar la pista al tempo exacto y buscar el pulso del golpe fuerte.
4. **Planos 3D**: primero la hoja de control de todos los planos, después el render.
5. **Montaje 2D** (`2d/vN.js`), mirar una hoja de cuadros, corregir y recién ahí renderizar todo.
6. **Mezcla** (`audio/vN.py`) y verificación. No se entrega sin la lista de abajo.

Los comandos y las piezas están en `references/taller.md`. Los chistes que funcionaron, en `references/humor.md`.

## Reglas que salieron de errores reales

- **Texto que se corta**: al entrar con rebote mide casi el doble. Ponerle tope al ancho desde el primer cuadro.
- **Cara derretida que no se reconoce** deja de ser graciosa: deformar de la nariz para abajo y dejar los ojos.
- **Boca gigante, cabeza de alien, cabecita y remolino** dan más risa que una deformación suave. Exagerar.
- **No tapar lo que se cuenta**: la cara que comenta va en una esquina y la ficha, la bolita o el dibujo quedan libres.
- **Fondo que cambia de color**: como mucho cada 0,25 s. Más rápido molesta y puede hacer mal.
- **Voz acelerada**: hasta 1,35 se entiende bien; más de 1,5 sólo en frases que además están escritas.
- **Meme encima de la voz**: correrlo 0,3 a 0,7 s o bajarlo. Si el transcriptor no entiende la línea, la gente tampoco.
- **Letra que parpadea**: un canvas dibuja con la fuente del sistema hasta que la suya termina de cargar, y
  `document.fonts.ready` no alcanza. Pedir cada peso con `document.fonts.load` antes del primer cuadro.
- **Los planos con rayos o estrellas luminosas** tardan el doble en Blender si cada pieza cuenta como lámpara: apagar
  el muestreo de emisión en esos materiales.

## Antes de entregar

- [ ] Hoja con todos los planos mirada de verdad (nada cortado, tapado ni vacío).
- [ ] Sin tramos negros ni congelados.
- [ ] Volumen cerca de −14 LUFS y pico menor a −1 dB.
- [ ] Transcripción automática de la **mezcla final**: se entiende cada línea.
- [ ] Cantidad de cuadros = duración × 30, 1080×1920, con audio.
- [ ] Avisar que los sonidos de meme y los clips ajenos tienen dueño: para una cuenta oficial, que alguien los apruebe.
