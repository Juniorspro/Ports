# 39 · Trampas de Roblox y Luau que ya costaron tiempo

## Mallas e imágenes hechas por código
- Hace falta **Allow Mesh / Image APIs** en la configuración del juego (Security). En Studio anda igual y publicado no: es lo primero que hay que mirar si «no se ve nada».
- Imagen editable: 1024×1024 como máximo. Lo más grande se parte.
- Hay un presupuesto de memoria. Crear → `CreateDataModelContentAsync` → `Destroy()` del editable, y seguir con el contenido. Si falla, esperar 0,1 s y reintentar.
- Una imagen que nunca se mostró tarda uno o dos cuadros en aparecer: precalentarla en un punto de 2 píxeles.
- Descomprimir de a poco, 4 a 12 ms por cuadro, y en orden de uso.

## Aspecto
- `Material.Glass` esconde lo transparente que tiene atrás. Para vidrios: `SmoothPlastic` con transparencia.
- `Neon` aclara los tonos medios: corregir el color antes.
- `ClipsDescendants` no recorta hijos girados.
- El sol no se apunta por escena: para una cinemática, luz puntual del lado de la cámara.

## Luau
- 200 variables locales como máximo por función: las tablas grandes, a un módulo.
- `--` en el medio de una línea larga comenta **todo el resto**.
- Un `pcall` que se traga el error es un efecto que muere en silencio: anotar siempre el fallo.
- En una tabla que tiene una función guardada en `x.f`, no usar `x.f` para otra cosa.

## Jugadores y datos
- Forzar R6 para todos, y probar con avatares altos, bajos y con accesorios grandes.
- El cliente propone, el servidor decide: topes por segundo a la experiencia y a la plata.
- Si la lectura de datos **falla**, no guardar encima: se borra el progreso de alguien.
- Todo texto que escribe un jugador pasa por el filtro (`FilterStringAsync`) antes de que lo vea otro.
- Compras: un solo `ProcessReceipt` por juego y cada recibo se anota para no darlo dos veces.

## Peso
Archivo del lugar por debajo de 100 MB. Las animaciones y dibujos comprimidos adentro de módulos entran de sobra: 85 animaciones del cuerpo + 10 ultis + ciudad ≈ 57 MB.
