# Qué se probó en VFX de golpes 4.1 HD

## Fulgor

Se usó RuStudio para Linux en una copia local del lugar. El recorrido automático del muestrario tomó pasos fijos de 1/60 s. Las [láminas de referencia](Fulgor/Capturas/Auras-HD.jpg) ilustran algunos instantes de Play local. La lámina de auras se tomó con el dibujo HD de la versión 4. La de [golpes](Fulgor/Capturas/Fulgor41-Golpes.jpg) y la de [técnicas](Fulgor/Capturas/Fulgor41-Especiales.jpg) corresponden a la edición 4.1.

| Control | Resultado local |
|---|---|
| Lugar principal | 7 pares de atlas de aura de 1024 px, 3 pares de golpes y 39 pinceles de volumen |
| Plantilla PNG | Con imágenes de prueba vinculadas localmente se cargaron los 7 pares de aura y los 3 de golpes. Esta ruta prescinde del relieve de malla dinámica |
| Ciclo en ambas rutas | Se recorrieron 16 combinaciones, 12 ataques y 4 técnicas. Se comprobaron trazos activos al emitir y limpieza del pincel de combate por ataque |
| Fallos simulados | Se forzaron permiso denegado, falta de memoria inicial y agotamiento parcial tras 3 hojas de aura. Se verificó la indicación del fallo |
| Vinculador | Pruebas con nombres e ID simulados, grupos de 14, 6 y 20 imágenes, recarga y nueve entradas inválidas rechazadas sin escritura |
| Integración | Se quitó el muestrario en una copia y se usó [Contacto.luau](Fulgor/Contacto.luau). La emisión registró `[ContactoHD] true HD 3D` |
| Fuentes | Se compilaron los 23 scripts del lugar y se compararon las fuentes con la copia incluida |

En RuStudio los avisos de animación del avatar predeterminado de la plataforma pueden aparecer con el personaje local de sustitución. Los actores de la demostración se construyen con sus propios módulos. Las pruebas automáticas controlan estado lógico y emisión. El aspecto se revisa en Play. El paso fijo permite inspeccionar cuadros y no mide la velocidad de un teléfono.

## Taller original adaptado

El simulador de recetas ahora se ejecuta con Lune 0.11.2 y el código fuente incluido. Se recorrieron 864 casos de las ocho recetas base, con diferentes fuerzas, orientaciones y niveles históricos. También se generaron dos láminas de Gancho, de costado y espalda, y el modelo local de ocho recetas. Esta prueba es independiente del recorrido de los doce ataques de Fulgor.

## Alcance y reproducción

La comprobación en una experiencia pública, la moderación de imágenes, la memoria disponible y el rendimiento del teléfono dependen del destino. La [guía de publicación](referencias/07-publicar.md) muestra cómo aislarlos. La plantilla de PNG requiere imágenes publicadas y vinculadas por el creador. Para revisar la integridad de la copia, ejecutá `python3 verificar.py` en la carpeta de la skill. Para repetir la prueba de movimiento, seguí [Continuidad](referencias/08-continuidad.md).

La escena tiene destellos breves. Para evitar la reproducción, podés consultar primero las capturas estáticas.
