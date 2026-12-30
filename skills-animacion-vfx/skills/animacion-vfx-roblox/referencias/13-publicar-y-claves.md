# 13 · Publicar: imágenes, sonidos, versiones y claves

Todo con [`nube.py`](../scripts/nube/nube.py). Sin `--si` sólo cuenta lo que haría.

## La clave
1. Entrá a **create.roblox.com → Open Cloud → API Keys → Create**.
2. Dale **sólo** los permisos que vas a usar y sólo sobre tu experiencia:

| Para | Permiso |
|---|---|
| Imágenes, mallas, sonidos | Assets: Read + Write |
| Subir una versión del lugar | universe-places: Write |
| Correr Luau en la nube | luau-execution-sessions: Write |
| Productos y pases | developer-product y game-pass: Read + Write |

3. Guardala fuera del proyecto: `mkdir -p ~/.roblox && chmod 700 ~/.roblox`, pegala en `~/.roblox/clave` y `chmod 600 ~/.roblox/clave`. También sirve la variable `ROBLOX_CLAVE`.
4. **Nunca** en el código, en un `.rbxl`, en una captura ni en un repositorio. Una clave publicada en GitHub la encuentran robots en minutos y pueden subir cosas a tu nombre. Si se filtró: se borra y se hace otra, no alcanza con borrar el commit.
5. Poné vencimiento y, si trabajás siempre desde el mismo lugar, restringila por IP.

## Imágenes
- PNG de 1024×1024 como mucho. Más grande se achica solo y pierde filo.
- Margen transparente de 8 a 16 px entre celdas, y el color extendido bajo el transparente: si no, aparece un borde negro.
- `python3 nube.py imagenes hojas/ --creador TU_ID --ids ids.json --si`. Anota de a una, así que si se corta sigue donde quedó.
- `ids.json` se pasa a `Dibujo.hojas(ids)`.
- La moderación tarda de segundos a horas. Mientras tanto la imagen no se ve: `python3 nube.py estado ID`.

## Sonidos
OGG o MP3, menos de 7 minutos. **Un sonido subido sólo suena en las experiencias que tengan permiso**: Creator Hub → el sonido → Permissions → agregá tu experiencia. Es la causa más común de «en Studio suena y publicado no». Subí únicamente audio tuyo, con licencia o de la biblioteca de Roblox.

## Versiones
`nube.py lugar juego.rbxl --universo U --lugar P --si` **guarda** sin que nadie lo vea. `--publicar` la ven todos. Bajá una copia del lugar antes. La API reemplaza el lugar entero: lo que hayas editado en Studio y no esté en el archivo, se pierde.

## Se ve en Studio y publicado no
1. ¿La imagen pasó la moderación? 2. ¿Es del mismo creador que la experiencia? 3. ¿Usa `EditableImage`/`EditableMesh`? Necesita cuenta verificada y activarlo en Game Settings → Security. 4. ¿El id es de la **imagen** y no del Decal? 5. ¿Memoria? En el celular prueba con la mitad de hojas.

## Referencias
[Assets API](https://create.roblox.com/docs/cloud/guides/usage-assets) · [Place Publishing](https://create.roblox.com/docs/cloud/guides/usage-place-publishing) · [Luau Execution](https://create.roblox.com/docs/cloud/reference/features/luau-execution) · [API Keys](https://create.roblox.com/docs/cloud/auth/api-keys)
