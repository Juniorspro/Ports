# 3. Importar en Roblox

## A. Modelo del taller en una escena vacía
1. Studio > carpeta **ReplicatedStorage** > clic derecho > **Insert from File...** (según la versión, **Import Roblox Model**) > `VfxGolpes.rbxmx`. (Con un golpe tuyo, generalo con `modelo.py ... --extra SALIDA --receta mi_receta.luau`.)
2. Revisá [los permisos de imágenes de la experiencia](../../referencias/07-publicar.md) antes de publicar. Si tu cuenta no muestra esa opción, usá el flujo de archivos del apartado B.
3. Tocar **Play**. La carpeta trae `Demo`: aparecen botones arriba, uno por efecto (los tuyos también), y otro para el color. Cuando dice «Listo» ya está todo armado.
4. **Borrar `Demo`** antes de publicar.

El modelo de dibujo crea recursos locales al entrar. Para revisar una exportación a resolución completa, usá el nivel 2 del taller.

## B. Subiendo los archivos
Sirve si no querés activar ese permiso. Los archivos salen de `python3 herramientas/modelo.py VfxGolpes.rbxmx --subir para-subir` (sumá `--extra` y `--receta` si hiciste un golpe tuyo): dos `.png` por hoja y `mallas.fbx`. Las subidas quedan en tu cuenta y Roblox las modera.
1. Imágenes: ventana **Asset Manager** > importar los `.png`. Copiar el número de cada una.
2. Mallas: pestaña **Home > Import 3D** > `mallas.fbx`. Dejar los nombres como están y **no unir** las piezas. Guardar todo en una carpeta `Mallas` dentro de `VfxGolpes`.
3. En vez de `Carga.arma(...)`:
```lua
Carga.subidas(E, {
	uno = { color = 111, centro = 222 }, dos = { color = 333, centro = 444 }, golpes = { color = 555, centro = 666 },
}, caja:WaitForChild("Mallas"))
```
El tamaño y el lugar salen de `Medidas.luau`, no de cómo las dejó el importador. Si una malla quedó acostada, reimportar con **Y hacia arriba**.

## Integración

Abrí una copia de tu juego. Si ya existe una carpeta VfxGolpes, cotejá las APIs antes de importar. Conservá el módulo y los datos de la misma versión. Para usar la edición actual consultá la [prueba de integración en HD](../../referencias/08-continuidad.md).
