# Sonido de aura y botones con ícono

## Sonido parecido a una referencia
1. Medir la referencia: curva de volumen por banda, tono y ritmo (`scripts/sonido/mide.py`).
2. Buscar en la biblioteca de Roblox y ordenar por parecido (`busca.py`), mezclar 2–3 capas y ajustar volumen/EQ (`ajusta.py`, `mezcla.py`).
3. El volumen depende de la distancia de la **cámara** al personaje y de la fuerza del aura, no de la del jugador.
4. Si piden el sonido exacto: extraer el audio, sacar el jingle, cerrar el bucle, que él lo suba a su cuenta y poner los ID en
   `AuraSon.M.PROPIO`. Avisar que Roblox puede rechazar audio de otros.

## Íconos en vez de palabras
- `scripts/iconos/iconos.py` dibuja los íconos y arma una sola hoja; `Iconos.luau` la abre y recorta (`Ic.nuevo(clave, padre, tamaño, color, z)`).
- Botones táctiles: el que más se usa 76 px, golpes 54–62, secundarios 38–50; arriba, fichas redondas de 38 px.
- La ulti se llena con un aro alrededor del botón; el texto sólo queda en los carteles de ayuda.
- Los carteles de vida: `BillboardGui.DistanceLowerLimit` (≈15) para que no crezcan sin fin cuando la cámara está pegada.
