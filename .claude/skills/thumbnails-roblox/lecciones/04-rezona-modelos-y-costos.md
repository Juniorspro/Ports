# 4 · Rezona: modelo, calidad, costo y fila

## Qué modelo
**Decirlo siempre: `gpt-image-2`.** Si no se nombra uno, el servicio usa el suyo por defecto, y ése puede estar caído. El 23 de
diciembre de 2026 pasó dos veces: trece pedidos sin modelo terminaron en `PROVIDER_UNAVAILABLE` o en `GENERATION_TIMEOUT` después
de varios minutos. No cobraron nada, pero ocuparon la fila. Un nombre mal escrito contesta en el acto
`GENERATION_MODEL_UNSUPPORTED` y tampoco cobra.

La lista de modelos con su precio está en `https://rezona.ai/tln/biz/models`.

## Tamaño y costo
La medida va en `size`, **siempre**:

```json
{"salida": "assets/pelea.png", "model": "gpt-image-2", "size": "1536x864", "prompt": "Scene:\n…"}
```

| Pieza | `size` | Lo que devolvió |
|---|---|---|
| Thumbnail 16:9 | `1536x864` | 1672×941 |

Si en lugar de `size` se manda `extra: {"aspect_ratio": "16:9"}`, la forma **no está asegurada**: del mismo lote, una pieza salió
1672×941 y otra casi cuadrada, 1323×1189.

**Costo medido:** las tres primeras imágenes descontaron 17 créditos en total, entre 4 y 9 cada una, aunque dos se pidieron con
`quality: high` y `resolution: 2K`. La lista de precios publicada da mucho más para esa calidad (hasta 556), así que conviene mirar el
saldo antes y después en vez de confiar en la cuenta.

## La fila
- Acepta **12 pedidos sin terminar** a la vez. El número 13 contesta `GENERATION_TOO_MANY_IN_FLIGHT`.
- **No se puede cancelar.** Por eso: primero **una** imagen para ver que el modelo responde; recién después el lote.
- `node scripts/rezona.mjs CARPETA llena lote.json 60` espera lugar, pide lo que falta y baja lo que sale.
- `failed` con `retryable: true` se puede volver a pedir. `PROVIDER_INPUT_REJECTED` no: hay algo mal en el pedido.

## Referencias
Se mandan como `source_urls`, con links públicos `https`. Lo que se sube queda **visible para cualquiera que tenga el link**: nada
privado, nada de otra persona sin permiso. En un proyecto subido, la ruta lleva `/dist/`: sin eso da 404.
- `ref:boceto.jpg` = un archivo propio de `CARPETA/dist`, ya subido con `sube`.
- `gen:assets/pelea-g1.png` = una imagen que ya se generó ahí. Es lo que se usa para corregir.
