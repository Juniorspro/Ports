---
name: vfx-roblox
description: Efectos de pelea y movimiento estilo anime/cómic para Roblox, modelados con código (o Blender) como mallas por cuadro y tocados desde Luau. Incluye la biblioteca de 35 efectos, el exportador, el reproductor, las recetas de golpe (frame impact, cámara lenta, destellos, salto cargado), el aura de dibujos 2D (llamas, manchas y rayos detrás y delante del cuerpo, cualquier color) cómo copiar un efecto de un video de referencia, cómo armar una ulti cinemática (cámaras, esqueleto, fondo cómico, desintegración), y cómo calcar animaciones R6 (caminar, correr, sprint, golpes) cuadro por cuadro. Usar cuando se pidan animaciones R6, VFX, golpes, combos, auras, impactos, estelas o «frames impact» en Roblox, junto con «animador» y «perfeccionista».
---

# VFX para Roblox

## 1. Idea
Un efecto = 5 a 11 **cuadros modelados** (mallas), cada cuadro con capas de color liso: tinta, índigo, lavanda, blanco,
grises y casco de contorno. No hay partículas ni texturas: se prende un cuadro y se apaga el anterior (12 a 24 por
segundo, «a saltos» como dibujo animado). Se ve dibujado a mano, pesa poco y no tiene sobredibujo de humo.

## Qué técnica usar
| pedido | técnica |
|---|---|
| golpes, tajos, ondas, impactos, estelas | mallas por cuadro (este archivo) |
| **aura, fuego, humo, energía que rodea al cuerpo** | dibujos 2D animados → leer `references/aura_2d.md` y usar `scripts/aura2d/` |
| poses y ritmo de pelea R6 | leer `references/pelea_r6.md` |
| caminar, correr y sprint R6, o calcar cualquier animación R6 de un video | leer `references/correr_r6.md`; scripts en `scripts/calco_r6/` |
| «hacelo como este video» | primero leer el video cuadro por cuadro (pasos en `references/aura_2d.md`), recién después elegir técnica |

**Si piden «anime» o dicen que parece cartoon:** dibujos 2D animados para todo → `references/anime_dibujos.md`. **Sonidos para todo el juego:** `references/sonido_todo.md`. **Cielos pintados tipo película de animación:** `references/cielos_pintados.md`. **Climas (niebla, lluvia, charcos que reflejan, tormenta):** `references/climas.md`, código en `scripts/climas/`.

## 2. Hacer un efecto nuevo (5 pasos)
1. En `scripts/fx.py` escribir `def nombre(t,k,N)`: `t` va de 0 a 1, devuelve una `Malla`. Piezas listas: `hoja` (cinta
   con erosión), `cuchilla` (hoja quebrada), `huso3` (púa maciza), `astilla`, `nube`, `ico`, `rejilla`+`corta`.
2. Anotarlo en `FX={'nombre':(nombre,cuadros,bucle)}`. Convención: radio 1, frente hacia −Z, pisos en y=0.
3. Copiar `scripts/` a una carpeta de trabajo. `python3 nuevos.py nombre` lo calcula (sin nombre: los que falten); `python3 vista.py salida.png nombre:az:el:zoom` lo muestra sin abrir Blender.
4. Mirar **todos** los cuadros. El 1 ya tiene que ser enorme; el del medio, abierto; el último, astillas.
5. `python3 exporta.py carpeta` arma `Fx_*.luau` y `FxD.luau` (van junto a `Fx.luau`); en el juego: `Fx.toca("nombre", cframe, tamaño, tiempo, {pal=Fx.MAG})`.

## 3. Receta de golpe (en ms, tiempo real)
| momento | qué pasa |
|---|---|
| −120 a −60 | anticipación: el cuerpo va para atrás, un destello chico en el puño |
| −40 a 0 | estela (`tajo` o `lanza`) siguiendo el dibujo del golpe: recto, de costado, de abajo, de arriba o giro |
| 0 | contacto: **pausa** de 50 (jab), 90 (fuerte) o 140 (remate); `erizo`+`nova`+`destello` en el punto, no en el cuerpo |
| 0 a 60 | la cámara se acerca 6–12 % y tiembla en la dirección del golpe |
| 60 a 200 | onda (`aros`, `corona`, `piso`), esquirlas, palabra de cómic |
| 200 a 600 | sólo quedan humo y grietas; la pantalla se limpia para que se lea el próximo golpe |

Remate (cuarto botón): 3 a 6 **cuadros de impacto** de 40–90 ms cada uno, siempre distintos: silueta blanca sobre
negro, negativo, primer plano del puño, duelo de siluetas de costado, líneas al centro. Después, cámara lenta al 20 % por
300 ms y vuelta de golpe a velocidad normal.

## 4. Exagerar sin que sea un pastiche
- Un solo protagonista por golpe; los demás efectos van a la mitad del tamaño y 1–2 cuadros más tarde.
- El tamaño crece con el combo: 1×, 1,2×, 1,5× y remate 2,5×. Si todo es enorme, nada es enorme.
- Un color por combo (paleta de 2 tonos + blanco + tinta). El aura cambia el contorno del personaje.
- El efecto apunta hacia donde sale despedido el rival; nunca queda mirando a cámara porque sí.
- **Destellos de pantalla completa: 2 por segundo como máximo** y opción para apagarlos (fotosensibilidad).

## 5. Lo que ya se aprendió de Roblox
- `EditableMesh` sin subir archivos: hace falta «Allow Mesh / Image APIs» en Game Settings → Security. Las mallas del
  propio juego no lo necesitan si el lugar no está publicado.
- Muy pocas `EditableMesh` abiertas a la vez: `CreateDataModelContentAsync` → `Destroy()` → `CreateMeshPartAsync`.
- Armar de a poco (4 ms por cuadro) y poner primero los efectos que se usan primero.
- Material Neon aclara los tonos medios: los colores se corrigen con la tabla de `neo()` en `Fx.luau`.
- Las copias comparten malla (`:Clone()`); se crea un fondo fijo de copias por efecto y se recicla la más vieja.
- Los efectos usan tiempo **real**, así no se congelan con la pausa del golpe.
- Cuadros de impacto: `ViewportFrame` con las piezas del avatar en un color plano; sirve con cualquier skin.

## 6. Controles antes de entregar
- Fotos en contacto, +60, +200 y +500 ms, en tercera y primera persona, de día y contra el cielo.
- ¿Se entiende quién pega y a quién? ¿Se ve la cara del rival? ¿Los botones siguen legibles?
- Pegar 20 veces seguidas: la cantidad de piezas no puede crecer. Medir fps antes y durante el remate.
- Con efectos en «pocos» el golpe todavía se siente: quedan pausa, sonido y sacudón.

## Interfaz con efectos (botones que cargan, medidores)

- Nada de anillos de rayitas ni degradés violetas: se dibuja a tinta, cuadro por cuadro, con `scripts/boton_tinta.py`
  (9 cuadros de carga, 7 del tope, 4 rayos sueltos enteros y quebrándose; hojas de 1024×1024 y 1024×512).
- Un motivo solo (el rayo) que se llena; al tope su silueta se repite en ecos y lo que corre es el color, un lugar por
  cuadro, para que el ciclo cierre justo.
- Contorno grueso con esquinas en punta, sombra de tinta corrida, puntos de imprenta y 14 cuadros por segundo.
- En el juego: una sola `ImageLabel` que cambia `ImageRectOffset`, más unas pocas para los rayos. El botón común se
  esconde mientras tanto.
- En primera persona: sólo manos y piernas a la vista, y los efectos más cerca que los ojos se cortan.

## Ulti cinemática, sonido y HUD
- Copiar una escena de un video con su misma cámara y FOV: `references/calco_con_camara.md` y `scripts/calco_camara/`.
- Sonido de aura parecido a una referencia y botones con ícono: `references/sonido_y_hud.md`.
- Ritmo de los golpes finales, trucos de 30 videos y efectos que crecen con el nivel: `references/estudio_30_videos.md`.
- Onda expansiva que abolla y hace volar autos, parte árboles, revienta el piso y choque con muñeco de trapo en primera persona: `references/destruccion.md` y `scripts/destruccion/`.

## Escenas de Blender tocadas en vivo (ultis y semiultis)
- La receta completa (guion → cuerpos por dibujo, cámara, fov, telones pintados, efectos, aura del color del estilo) está
  en la skill `animacion-roblox`, `lecciones/30-del-guion-al-juego.md` y `scripts/al_juego/`.
- Ultis: arriba de todo, con telones de Blender como fondo. Semis: en la calle, sólo si los rayos dicen que hay lugar.
- Luz de los muñecos: ambiente nunca menor a 95 y una luz puntual del lado de la cámara; si no, de noche quedan negros.
- Durante una escena se apagan las barras de vida, el contorno y la interfaz; al terminar se devuelve todo.
- Si el fondo todavía no se abrió, va un color liso del mismo plano: la escena nunca espera.
