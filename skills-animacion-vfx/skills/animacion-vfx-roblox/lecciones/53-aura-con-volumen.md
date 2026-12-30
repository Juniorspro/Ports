# 53 · El aura viaja con el personaje

V003 · V048 · V088 · Umbral con efectos de sonido

Dibujá el aura primero sobre negro y después sobre una pared clara. Definí su altura, dos puntas reconocibles y una zona sin pintar. En V088, entre F70 y F82 el ancho de la caja pasa aproximadamente del 24 % al 69 % mientras disminuye el área pintada. Podés ampliar una presencia sin tapar más personaje.

| Estrato | Dónde se mueve | Qué probar |
|---|---|---|
| Masa posterior | Sigue a la raíz. Las puntas se inclinan con retardo. | Al desplazarse el actor, el punto de alimentación sigue en el cuerpo. |
| Laterales rotos | Nacen en varias profundidades. | El perfil ocupa espacio y hay huecos distintos en cada ángulo. |
| Recortes anteriores | Pasan por delante sólo en acentos. | Se leen cara, mano y contacto en los cuadros importantes. |
| Reflejo y suelo | Dependen de distancia y plano receptor. | En salto se separan del cuerpo sin convertirse en otra aura. |
| Brasas liberadas | Nacen en mundo y continúan por su cuenta. | No vuelven a la espalda cuando cambia la orientación. |

## Corrección de arrastre

Guardá la posición del origen actual. Para un filamento retené una posición anterior y calculá su diferencia con la actual. Limitá ese desplazamiento para que ni un desplazamiento rápido ni una bajada de FPS despeguen la raíz. Tras una teletransportación reiniciá el historial. La masa principal persiste mientras el poder esté activo, aunque caduquen las partículas individuales.

Probá un giro de 90°, una carrera y una parada. Observá de frente, de costado y desde atrás, primero sin resplandor. Si la cámara arrastra el dibujo del suelo o si todas las lenguas comparten el mismo borde, falta profundidad. Compará un frame con el actor quieto y otro mientras se mueve a la misma altura de poder.
