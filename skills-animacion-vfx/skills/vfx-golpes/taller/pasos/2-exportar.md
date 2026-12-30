# 2. Exportar
```bash
python3 herramientas/hace.py MIS_DIBUJOS.py SALIDA --nombre nova --receta mi_receta.luau
```
Hace todo: rinde cada dibujo en un Blender aparte, los junta en una hoja de 1024 y escribe en SALIDA:

| Archivo | Qué es |
|---|---|
| `P_nova_h.luau` | la hoja, sólo opacidad, comprimida |
| `P_nova_m.luau` | las mallas, comprimidas |
| `hoja.jpg` | la hoja para mirarla; no va a Roblox |
| `dibujos/` | lo rendido, para no repetir: con `--solo garra` rehace uno y reusa el resto |

Si pasa de 190.000 letras lo parte solo (`P_nova_h_1`, `_2`...), porque un script de Roblox no admite más de 200.000. Van todas las partes juntas.

- `--nombre` en minúsculas y sin espacios. **No uses `golpes`, `uno` ni `dos`**: son las hojas de la biblioteca.
- `--receta` escribe los recortes dentro de tu receta, entre las marcas `-- RECORTES` y `-- FIN RECORTES`. Son dos renglones; en una receta nueva van seguidos y debajo `E.recorta(E.COR_)`, como en el ejemplo 3.
- Corta con un mensaje si faltan las marcas, si un nombre ya existe en la biblioteca, o si un dibujo toca el borde, se sale de la hoja, pisa a otro o pasa de 20.000 caras. Arreglá eso: no lo saltees.

**Por qué dos imágenes por hoja:** color y centro. El motor pinta la primera con el color del poder y la segunda casi blanca encima. Así un dibujo sirve para todos los héroes.
