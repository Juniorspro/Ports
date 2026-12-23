# 25 · Caso: «Eclipse», animación propia

296 cuadros a 30 fps (9,87 s). Dos personajes, nueve tomas, coreografía original. Los archivos: `scripts/eclipse_poses.txt` (toda la actuación, en texto), `eclipse.py`, `eclipse_fx.py` y `sonido_eclipse.txt`. Avance en
`ejemplos/eclipse-avance.mp4`.

**Estado:** el movimiento, los efectos y el sonido están terminados y hay un avance de la pieza entera. El render final en 1080p quedó por la mitad (79 de 296 cuadros).

## La historia

| Toma | Cuadros | Qué pasa | Qué se practica |
|---|---|---|---|
| 1a | 0–12 | El rival viene corriendo, la cámara va pegada al piso y él la pasa | carrera de 4 cuadros por zancada |
| 1b | 13–24 | Desde atrás del protagonista, bien abajo; el rival salta y se arma como resorte | contrapicado, anticipación en el aire |
| 2 | 25–46 | Gancho al aire: da la vuelta entera de lo fuerte que tiró. El otro pasa por abajo y sale como cohete | errar también es un golpe |
| 3 | 47–77 | Ráfaga en el aire, pausa que flota, hachazo de talón | ritmo desparejo |
| 3b | 78–103 | Se estrella, rebota dos veces, frena con la mano | rebotes, arrastre |
| 4 | 104–135 | Cae blandito. **Se le suelta el antebrazo**, gira sobre su eje y tapa el sol | chiste, brazo separado llevado al extremo |
| 5 | 136–143 | La cara del rival | 8 cuadros de actuación |
| 6 | 144–168 | Se enrosca entero y **le pega a su propio antebrazo**, que sale como proyectil | anticipación grande |
| 7 | 169–191 | Aparece arriba dando la vuelta, silueta contra el eclipse | contraluz |
| 8 | 192–211 | Lo baja al piso | remate, cuadros de impacto en 194 y 195 |
| 9 | 212–295 | Se va canchero, le falta el brazo, chasquea los dedos, vuelve volando y se encastra | 84 cuadros de humor y calma |

La idea nació de la corrección del dueño: si en R6 los brazos son antebrazos sueltos, **que la historia sea esa**.

## Versión 1 → versión 2

La primera se rechazó: *«se siente robótico y muy armado»*.

| Problema | Qué se cambió |
|---|---|
| Mano clavada con IK | FK desde el hombro y la cadera |
| Todo llegaba junto | demoras por parte + resortes |
| Golpes parejos | 49, 52, 54, 56, 59, 61 … 73 |
| Cámara plana, de costado | 56–66°, baja, torcida y alternando |
| Torsos derechos | 40 a 100° de inclinación en la acción |
| Destellos gigantes | 3–5 studs, 3 a 5 cuadros |
| Quieto entre golpes | vaivén y deriva |
| Movimiento con huecos | smears donde pasa de 1,45 studs por cuadro |

El dueño lo volvió a mirar y dijo que iba «re bien».

Después de eso se aflojaron tres tramos más que seguían duros: 13–24 (la mano levantada parecía un poste), 96–103 (la frenada era simétrica) y 212–295 (la salida caminando).

## Trucos que vale la pena robar

1. **La ráfaga cambia de giro de verdad**: el rival pasa por 306°, 238°, 308°, 232°, 274° en golpes seguidos.
2. **La pausa antes del talón** (61 → 73): los dos flotan 12 cuadros.
3. **El sol y el contraluz se mueven por toma.**
4. **La tela con inercia** cuenta el movimiento que el cuerpo no puede.
5. **La toma más larga es la más tranquila** (84 cuadros): descansa y remata con un chiste.

## Volver a generarla

```
cd scripts
python eclipse.py tex eclipse.blend Anton.ttf        # Anton: fuente libre de Google Fonts (licencia OFL)
python eclipse.py tex maqueta.blend --simple         # sin efectos, para revisar movimiento
VER="A238 R2194" python eclipse.py tex m.blend --simple     # dónde está una pieza: letra, número de pieza, cuadro
REVISA=1 python eclipse.py tex m.blend --simple      # saltos raros
python rinde.py eclipse.blend cuadros -e 100 -s 3 0-295
python video.py cuadros eclipse.mp4 --audio sonido_eclipse.txt
```
