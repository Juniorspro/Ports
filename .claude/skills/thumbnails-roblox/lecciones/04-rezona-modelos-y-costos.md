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
| Thumbnail 16:9 | `1536x864` | 1672×941 casi siempre; a veces unos 1608×978, que se recorta |
| Ícono | `1024x1024` | 1254×1254 |

Si en lugar de `size` se manda `extra: {"aspect_ratio": "16:9"}`, la forma **no está asegurada**: una pieza salió casi cuadrada,
1323×1189. Escribir también `16:9` en `Use case` ayuda.

**Costo medido:** 34 imágenes gastaron 246 créditos, **unos 7 cada una**, con y sin `quality: high`. La lista de precios publicada da
mucho más para esa calidad (hasta 556), así que conviene mirar el saldo antes y después en vez de confiar en la cuenta.

**Tiempo medido:** muy variable. El mismo día, a la tarde, cada imagen esperó 25 minutos; dos horas después, menos de uno.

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
