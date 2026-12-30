# 14 · Sonido

El sonido vende la mitad del golpe. Un golpe bueno son **cuatro capas**, no un archivo:

| Capa | Rango | Cuándo |
|---|---|---|
| Aire (silbido) | 1–6 kHz | 60–120 ms **antes** del contacto |
| Chasquido | 2–5 kHz | justo en el contacto |
| Cuerpo | 80–250 Hz | en el contacto, 80–150 ms |
| Cola (tierra, eco, zumbido) | todo | después, 300–900 ms |

## Sincronizar
- Lo que cuenta es **el acento**, no el principio del archivo. Medí en qué muestra está el pico y arrancá antes: `Sound.TimePosition` o atrasá la imagen.
- El MP3 agrega 25–50 ms de silencio al inicio. Para golpes usá OGG y verificá el archivo **ya codificado**.
- Si la pieza tiene música, el tiempo de todo sale de `Sound.TimePosition`.
- Si no terminó de cargar, no arranques la escena: esperá `Sound.IsLoaded` con un tope de tiempo.

## Que no canse
Tres o cuatro versiones por golpe, tono ±6 % y volumen ±10 %, y nunca la misma dos veces seguidas. Un golpe fuerte baja la música 4–6 dB durante 0,3 s. Después del más fuerte va **silencio**: 0,3 a 0,5 s.

## En el mundo
Sonidos dentro de una pieza, `RollOffMode = InverseTapered`, 10 a 120 studs. Un aura se escucha según la distancia de **la cámara**. Dos bucles del mismo sonido desfasados zumban: que haya un solo dueño.

## Volumen
Dejá el máximo en −1 dB y las capas en −6 dB: cuatro capas a tope saturan. Grupos: música, efectos, ambiente y voces, cada uno con su control.

## De dónde sacarlos
Grabaciones propias, biblioteca de Roblox o librerías con licencia clara. Anotá origen y licencia de cada uno en una tabla.

Más: [sonido de verdad](../lecciones/36-sonido-de-verdad.md) · [la muestra que pega](../lecciones/57-la-muestra-que-pega.md)
