# MonkeyHand con las manos de JX Hand

Le cambia a MonkeyHand (native-preview-4) el rastreo de manos: saca MediaPipe y pone el motor de JX Hand 3.0. El juego
(mapa, física, fuerza, alcance, saltos) queda igual. La APK del juego **no está en el repo**: se le pasa a `armar.py`.

    export JXHAND_SDK=…  JXHAND_SMALI=…      # build-tools y android.jar; los .jar de smali/baksmali
    python3 -I armar.py ORIGINAL.apk SALIDA.apk --so …/aarch64-linux-android/release/libjxhand.so

Sale con otro paquete (`games.monkeyhand.nativegame.jx`, «MonkeyHand JX») y otra firma: se instala al lado de la original.

## Qué cambia

- `NativeHandTracker` (reescrito, misma forma de usarlo): la cámara a 640×480 va directo al motor, sin convertir a RGB ni
  achicar a 320×240. Usa el foco real de la lente y sabe en qué momento se sacó cada foto (la mitad de la exposición).
- `ManosJX`: el motor. Si el modelo completo tarda más de 5 ms por mano en ese celular, pasa solo al liviano.
- `RastreoJX`: de las manos del motor a las del juego. La distancia de cada punto viene del motor (antes salía del tamaño de la
  palma); cada mano conserva su lugar por su número; el adelanto cuenta lo que tardó cada foto y que la mano frena; una
  corrección grande se reparte en vez de saltar; y una mano tapada por la otra no se suelta (hasta 15 cuadros).
- En el motor (`motor/src/motor.rs`): cuando se cruzan una izquierda y una derecha, manda el lado que ve la red, y la que
  queda atrás se busca desde el último cuadro en que se la vio bien.
- 5 parches en el código del juego (`armar.py`; cada uno tiene que encontrar su lugar exactamente una vez o no arma nada).

## Medido (en la PC, con el código del juego de verdad; `prueba/`)

Las dos versiones con la misma demora de cámara (52 ms). Error y temblor en % del largo de la mano, modelo completo.

| | antes | ahora |
|---|---|---|
| mano lenta, error | 5,5 | 4,6 |
| mano normal, error | 15,2 | 7,1 |
| mano muy rápida, error | 32,9 | 14,8 |
| quieta, temblor por paso | 0,093–0,098 | 0,040–0,061 |
| manos de verdad (HanCo), encontradas | 377 de 444 | 434 de 444 |
| · desvío de la distancia | 26,7 % | 13,7 % |
| mano lejos: 45 px / 36 px de largo, parte del tiempo que está | 59 % / 0 % | 95 % / 69 % |
| izquierda y derecha que se cruzan: el juego tiene las dos | 90–100 % | 100 % |
| · se cambian de lugar | en 1 de 3 clips | en ninguno |
| sin manos, parte del tiempo con una falsa | 7,1 % | 6,4 % |

Con el liviano: error 4,8 / 6,6 / 15,2 y temblor 0,070–0,085 (más un acomodo, una sola vez, cuando termina de medir la mano).

Lo que no mejora: la mano que pasa por atrás de la otra tarda más en volver a su lugar exacto (lejos de la verdad 27–40 % del
tiempo del clip contra 13–14 %; no se suelta, pero queda en un lugar estimado). Dos manos del mismo lado se pueden confundir.

**No está probado en un celular**: acá no hay. La cámara, el giro de la cabeza y la velocidad real no se midieron.

`prueba/pc.sh` compila para la PC; `PruebaMotor` pasa los clips de `banco/medir` por el motor, `PruebaJuego` corre las manos del
juego a 60 por segundo, y `medir*.py` comparan contra la verdad.
