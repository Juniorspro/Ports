# 4 · Rezona: modelo, calidad, costo y fila

## Qué modelo
**Decirlo siempre: `gpt-image-2`.** Si no se nombra uno, el servicio usa el suyo por defecto, y ése puede estar caído. El 23 de
diciembre de 2026 pasó dos veces: trece pedidos sin modelo terminaron en `PROVIDER_UNAVAILABLE` o en `GENERATION_TIMEOUT` después
de varios minutos. No cobraron nada, pero ocuparon la fila. Un nombre mal escrito contesta en el acto
`GENERATION_MODEL_UNSUPPORTED` y tampoco cobra.

La lista de modelos con su precio está en `https://rezona.ai/tln/biz/models`.

## Calidad y tamaño
Van dentro de `extra`:

```json
{"salida": "assets/pelea.png", "model": "gpt-image-2",
 "extra": {"quality": "high", "resolution": "2K", "aspect_ratio": "16:9"},
 "prompt": "Scene:\n…"}
```

| Calidad | 1K | 2K | 4K | Para qué |
|---|---|---|---|---|
| `low` | 8 | 15 | 26 | probar encuadres, muchas ideas baratas |
| `medium` | 68 | 139 | 231 | elegir entre dos o tres prompts |
| `high` | 274 | 556 | 924 | la pieza final |

Son créditos por imagen, calculados con la fórmula publicada (`tokens × 30 / 1.000.000 × 1298,7`). Diez créditos son un centavo de
dólar según esa misma página. Antes de un lote: contar piezas × precio y decirlo.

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
