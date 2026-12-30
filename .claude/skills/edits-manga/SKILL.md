---
name: edits-manga
description: Hace edits de anime estilo manga en blanco y negro (los de TikTok con cortes al ritmo, destellos, puntos de semitono, borde de luz de color, pasto, ciudad de noche y mar de nubes) a partir de imágenes quietas. Separa cada imagen en capas vectoriales (pelo, brazos, manos, cuerpo), las anima en 2.5D y saca un MP4 de 720 × 900 a 60 fps con música sincronizada. Trae el motor completo, el edit de Goku de ejemplo, el video de referencia estudiado cuadro por cuadro, prompts e instrucciones para animar una sola imagen. Usar siempre que pidan un edit, un AMV, un video de un personaje con beats, "animá esta imagen", "dividila en capas o vectores", "hacé que se le mueva el pelo", "copiá los efectos de este edit" o pasen un video de TikTok para imitar, aunque no nombren esta skill.
---

# Edits de manga

De fotos quietas a un edit con ritmo. Todo sale de código: el mismo segundo da siempre el mismo cuadro, así que se
puede revisar en hojas, corregir un plano y volver a sacar sólo ese pedazo.

## Qué hay en cada carpeta

| Carpeta | Para qué | Empezar por |
|---|---|---|
| `referencias/` | El video que hay que imitar, el edit terminado, los dos audios y las comparaciones cuadro por cuadro | `referencias/ESTUDIO.md`: qué pasa en cada cuadro de la transición y con qué número se logra |
| `prompts/` | Textos listos para pedir el edit, buscar imágenes, dibujar los lazos, corregir y cambiar de personaje | `prompts/PROMPTS.md` |
| `imagenes/` | Las 18 imágenes de Goku, las nubes, de dónde salió cada una y el taller que las anima | `imagenes/INSTRUCCIONES.md`: animar una sola imagen, paso a paso |

El taller (`imagenes/taller/`) es el proyecto entero y anda tal cual. Los comandos se corren parados ahí.

## Qué camino seguir

- **"Animá esta imagen"**: `imagenes/INSTRUCCIONES.md`. Una imagen, cuatro o cinco lazos, y `una.html` arma 3,4 s con los
  tres escenarios y todas las transiciones.
- **"Haceme un edit de otro personaje"**: repetir los pasos 1 a 5 de esas instrucciones con 12 a 18 imágenes y después
  escribir las tomas en `m/guion.js`.
- **"Copiá los efectos de este video"**: leer `referencias/ESTUDIO.md`, estudiar el video nuevo con el mismo método
  (sacar los cuadros y mirar los 8 que rodean un corte) y cambiar las curvas en `cuadro()` de `m/guion.js`.
- **"Cambiá algo del de Goku"**: tocar la toma en `m/guion.js`, mirar una hoja y sacar otra vez sólo esos cuadros.

## Orden de trabajo

1. **Música primero.** Medir el pulso. Los cortes van en el pulso, 0,02 s después del golpe. Acá son 118 por minuto:
   un corte cada 0,508 s.
2. **Imágenes.** Una pose distinta por corte, y que alternen: cara, golpe a cámara, cuerpo entero, perfil. Anotar de
   dónde sale cada una. No borrar firmas de artistas.
3. **Recorte, lazos y capas.** Mirar siempre la hoja de capas antes de seguir (`vercapas.py`). Un resto de brazo pegado
   al cuerpo se nota mucho cuando el brazo se mueve.
4. **Un cuadro quieto por toma** (`render.mjs --hoja`). Corregir encuadre: la cabeza entera, los bordes cortados de la
   foto fuera de cuadro o tapados por el pasto o las nubes.
5. **La transición, cuadro por cuadro.** Sacar los 16 cuadros alrededor de un corte y compararlos con la referencia.
   Es lo que hace que un edit parezca edit.
6. **Render final una vez** con `render.sh`, y mirar el MP4 terminado de punta a punta.

## Lo que más se nota

- El personaje **no para de moverse** durante el plano: entra rápido, frena y sigue. Si llega y se queda quieto, parece
  una foto con filtro.
- La imagen se rompe **antes** del corte (carga de 0,125 s) y se recompone **después** (0,25 s). El corte justo en el
  medio, tapado por el blanco.
- El blanco tiene bordes oscuros y franjas grises. Un blanco parejo parece un error.
- El borde de luz cambia de color en cada corte del pasto y se queda en celeste en la ciudad y las nubes.
- Las figuras quedan hundidas en algo (pasto o nubes). Así no se ve dónde termina la foto.
- El video tiene destellos fuertes. Avisarlo donde se publique.

## Requisitos

Node 18 o más con Playwright y Chromium, ffmpeg y Python 3 con
`pip install numpy opencv-python pillow vtracer resvg-py scipy onnxruntime`. No hace falta placa de video.
En una máquina de 4 núcleos, el edit de 12,5 s tarda unos 20 minutos a tamaño final.

## Derechos

Dragon Ball es de Akira Toriyama, Shueisha y Toei Animation, y varias imágenes son de artistas que las publicaron en
internet (`imagenes/FUENTES.md`). La música es la del video de referencia. Sirve para un edit de fans sin venta; para
algo comercial hay que cambiar imágenes y música por material con permiso.

## En este repositorio

Acá están los textos y los programas. Los videos, las imágenes de Goku, las capas y las texturas de nubes van sólo en el
zip de la skill, porque son material de otras personas. Sin ellas, el taller pide las propias: seguir
`imagenes/INSTRUCCIONES.md` y crear las nubes con `nubes.py`.
