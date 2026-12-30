# 15 · Pantalla y celular

- `ScreenGui.ScreenInsets = None` para fondos y franjas de borde a borde. Los botones van en otra capa que sí respeta el recorte de la cámara.
- Áreas de toque de 44 puntos o más, separadas 8. Los de pelea, a la derecha y en abanico alrededor del pulgar.
- Un toque se cuenta en `InputBegan`. Si esperás a `InputEnded`, todo se siente lento.
- **Arrastrar con el dedo**: guardá el `InputObject` que empezó y compará con él. Si escuchás cualquier movimiento, el otro pulgar mueve lo que arrastrás. Al arrastrar, apagá el scroll del contenedor.
- El stick no puede quedar debajo de un menú invisible: `Visible = false`, no sólo transparente.
- Texto con piso de 12 y `TextScaled` con `UITextSizeConstraint`. Probalo en 960×540 y en 20:9.
- Entradas de 150–300 ms que frenan suave y salidas más cortas. Listas escalonadas 40 ms.
- Nada de emojis como íconos. Una sola familia, plana, sin contorno grueso.
- Los efectos no tapan los botones ni al rival. Aviso de golpe enemigo: siempre arriba de todo.
- Opciones que tienen que estar: destellos, temblor de cámara y nivel de efectos.

Los tres dedos a la vez existen: caminar, girar la cámara y pegar. Probalo en un teléfono, no en el simulador.
