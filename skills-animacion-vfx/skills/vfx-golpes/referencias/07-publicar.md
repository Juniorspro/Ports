# 7 · Diagnosticar HD en una experiencia publicada

Abrir el lugar en el editor confirma una ruta de ejecución. Probar el cliente conectado a un servidor nuevo confirma otra. En Fulgor 4.1 se retiró la selección de calidad baja. El botón HD abre el estado de los recursos en el visor de auras. En Golpes muestra el detalle de las hojas o los pinceles. El número de auras y el de imágenes no coinciden porque las hojas se comparten.

## Si funciona en local y cambia al publicar

1. Identificá la experiencia y el lugar concretos. Una copia publicada como otro juego tiene ajustes propios. Entrá en un servidor recién iniciado.
2. Para imágenes dinámicas, revisá [Creator Dashboard](https://create.roblox.com/dashboard/creations), la experiencia, Configure → Settings → Enable Mesh / Image APIs. En Roblox Studio buscá Experience Settings → Security → Allow Mesh / Image APIs. La disponibilidad depende de la cuenta. Revisá las condiciones de Roblox antes de activar el ajuste. Más detalles en [EditableImage](https://create.roblox.com/docs/reference/engine/classes/EditableImage).
3. Con el permiso disponible, mirá el contador real. Siete pares de auras cargados no verifican los tres pares de ataques. Si un dispositivo se queda sin presupuesto de memoria, probá la vía de imágenes convencionales.
4. Si usás PNG, importá las dos imágenes de cada pareja con el creador correcto. Esperá la aceptación y revisá el acceso de la experiencia. Comprobá el ID de la imagen usada por el objeto. El número de la página de un decal puede ser diferente.
5. Aislá después luz, calidad gráfica del cliente y color del fondo. Un exceso de Bloom puede borrar las facciones incluso con todas las hojas cargadas.

## Lectura de fallos

| Indicio | Prueba siguiente |
|---|---|
| El contador todavía avanza | Esperá al estado final antes de grabar |
| Permiso bloqueado al crear una imagen | Revisá la experiencia o vinculá los PNG |
| Una parte de las hojas carga y el presupuesto se agota | Abrí la misma combinación por la vía de PNG en el mismo teléfono |
| En el modo PNG falla una sola hoja | Compará el par de nombres, permisos e ID |
| Las hojas están completas y la silueta se lava | Probá Bloom apagado en idéntica toma |

El archivo RBXL no cambia la configuración de seguridad de una cuenta. Los tiempos de un render local por software tampoco miden el rendimiento de un teléfono. Al entregar, distinguí pruebas en Play, fallos simulados y verificaciones reales en Roblox.

---

[Índice de la skill](../SKILL.md)  ·  [Anterior](06-atlas.md)  ·  [Siguiente](08-continuidad.md)
