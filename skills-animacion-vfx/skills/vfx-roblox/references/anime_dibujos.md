# Biblioteca de dibujos anime (la técnica del aura para TODO)
Cuando el efecto con mallas se ve «cartoon», pasar a **dibujos 2D animados** (hojas de cuadros) en `ImageLabel` adentro de `BillboardGui`.
- Tipos que hacen falta: destello, impacto, raya, explosión, humo, onda, rayo, pilar, chorro, esfera, vórtice, tajo, cristal, grieta. Cada uno con 2 o 3 variantes y 6 a 12 cuadros (`scripts/anime/dib.py`, `sim.py`, `humo.py`, `cintas.py`).
- Se guardan en **índice + transparencia** y se colorean al cargar con la rampa del poder: blanco → claro → medio → oscuro → negro. Una sola biblioteca sirve para 13 poderes.
- Cantidad: un golpe suave ≈ 15 dibujos, un remate ≈ 80, un poder 150 a 300 repartidos en 1,5 a 3 s. Lo que da «anime» son capas con tiempos distintos: destello (80 ms) → impacto (.25 s) → rayas → bocanadas de fuego → humo → anillos → rayitos sueltos.
- Siempre **núcleo blanco**, borde de color saturado y algún trazo **negro** (el 10–15 %): sin negro se lava.
- Recetas en `scripts/anime/AuraFx.luau`: `golpe(p, dir, 1..3)`, `explota(p, r)`, `rayo`, `pilar`, `onda`, `tajo`, `orbe`, `haz`, `disco`. `hace(nombre, …)` traduce los nombres de las mallas viejas.
- Error ya pagado: en un «acto» (tabla `x` con `x.f` = función) no guardar datos en `x.f`, `x.t` ni `x.T`: pisa la función y el poder muere a la mitad sin que se note a simple vista. **Mirar cada poder filmado hasta el final y contar los golpes.**
