# 6 · Pintura HD de dos canales

El pincel de color conserva bordes, vacíos y textura interior. El segundo canal contiene las crestas emisivas. Si aumentás la exposición para obtener una silueta más ancha, los dos canales se funden. Ganá anchura en la forma pintada y limitá el blanco al acento.

## Distribución reproducible

Fulgor usa diez hojas de 1024 × 1024, cada una con Tinta y Brillo. Los veinte PNG son RGBA. Las siete hojas de auras son Arista, Trueno, Vaho, Tizon, Pleamar, Ceniza y Chorro. Los tres grupos del laboratorio son uno, dos y golpes. Los nombres de archivo se conservan exactamente para vincularlos.

Una hoja puede contener varias familias. No recorras toda la cuadrícula a ciegas. En una secuencia de ancho w, alto h, origen (x,y) y k cuadros, el índice n se limita al rango de 0 a k−1. Cuando las filas arrancan en el borde de una hoja de ancho 1024, el rectángulo se calcula así.

    p = x + n × w
    izquierda = p módulo 1024
    arriba = y + piso(p / 1024) × h

Revisá los rectángulos reales en Marea.luau, función recorte. Para una animación con margen interno ajustá el paso y el tamaño útil por separado. Comprobá con un fondo claro y otro oscuro que la interpolación no traiga un píxel de la celda contigua.

## Reloj y volumen

Para una llama cíclica, el cuadro se obtiene de la fase del gesto. Para un contacto de un solo uso, limitá el índice al final y apagá la forma. Si se cambia de 60 a 30 fps, la trayectoria tiene que conservar su duración. El dibujo puede sostenerse dos exposiciones mientras el centro y la orientación siguen interpolando.

Las capas de relleno pueden mirar a cámara. Para la parte que pasa detrás del actor usá un plano orientado en el mundo, con el reverso correcto, o una cinta cuya profundidad se calcule punto por punto. Los bordes que cambian con la perspectiva se construyen como en [la guía de curvas](01-cortes.md).

**Ensayo técnico.** Mirá Tinta y Brillo por separado. Después probá la mezcla sin Bloom. Una figura vacía en la primera pasada suele indicar un conflicto de transparencia o un recorte equivocado. Un bloque blanco en la segunda suele indicar que el halo se pintó también en la zona de máximo brillo.

---

[Índice de la skill](../SKILL.md)  ·  [Anterior](05-camara.md)  ·  [Siguiente](07-publicar.md)
