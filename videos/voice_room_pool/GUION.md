# «Tirazo papi» — meme para Voice Room de Rezona

9:16, 1080×1920, 30 cps, 28,9 s. Jazz a 172,27 ppm: **1 pulso = 0,3483 s**. Todo corte cae en un pulso; hay cambio cada 0,7–1,4 s.
Mandan los guiones de `/home/user/Ports/.claude/skills/super-animations` (SKILL.md y `references/GUIA_ANIMACION.md`).

| Plano | Pulsos | Seg | Qué se ve | Audio |
|---|---|---|---|---|
| S1 | 0–6 | 0,00–2,09 | 2D plano: el avatar en pose T, igual a la imagen; saltan los 6 amigos con globos de voz | voz: «En este Voice Room todos saben jugar al pool…» |
| S2 | 6–9 | 2,09–3,13 | barrido: el dibujo se vuelve 3D | «…excepto él.» |
| S3 | 9–11 | 3,13–3,83 | 3D, boliche, general: apuntando | jazz |
| S4 | 11–13 | 3,83–4,53 | primer plano de la mano puente y el taco que desliza | roce de tiza |
| S5 | 13–15 | 4,53–5,22 | primer plano de la cara, brillo en los lentes | |
| S6 | 15–22 | 5,22–7,66 | 2.5D: el video «tirazo papi» parado al borde de la mesa 3D | v74 12,45–14,6 «creo que ahí es el tiro» |
| S7 | 22–24 | 7,66–8,36 | el golpe, a ras de paño | golpe |
| S8 | 24–31 | 8,36–10,80 | la 8 rueda en cámara lenta, el video al borde | v74 16,95–19,05 «a ver si va» ×3 |
| S9 | 31–34 | 10,80–11,85 | la 8 entra; «¡TIRAZO!» | v74 22,05–23,1 |
| S10 | 34–39 | 11,85–13,58 | 3D girando en 3 poses | v85 0,30–1,9 huss ×6 |
| S11 | 39–43 | 13,58–14,98 | Rezo confundido con su taco | efecto |
| S12 | 43–45 | 14,98–15,68 | huss otra vez, más cerca | huss ×3 |
| S13 | 45–53 | 15,68–18,46 | 2D desde arriba: la blanca sigue rodando… y cae (pulso 51 = 17,76) | se corta el jazz; efecto al caer |
| S14 | 53–59 | 18,46–20,55 | panel «QUEDASTE EN SEGUNDO PUESTO LUGAR» | violín |
| S15 | 59–65 | 20,55–22,64 | la sala: entran 2, 3, 4, 5, 6 jugadores, uno por pulso | vuelve el jazz |
| S16 | 65–71 | 22,64–24,73 | los 6 minijuegos, uno por pulso | |
| S17 | 71–75 | 24,73–26,12 | lluvia de stickers con audio de memes | memes |
| S18 | 75–83 | 26,12–28,91 | cierre: Rezona · Voice Room · «Abrí Rezona y sumate» | |

## Mundo 3D (metros)

Origen en el centro del paño; **x** derecha, **y** hacia arriba de la pantalla del juego, **z** arriba; piso z=0, paño z=0,80. Área de juego 1,12 × 2,24. Radio de bola 0,0286.
Mesa vertical en pantalla: el jugador está del lado **−y** (abajo) y apunta hacia +x +y.

Jugada (medida de la grabación; t=0 es el golpe):

blanca: 0 (−.393,−1.068) · .035 (−.331,−.981) · .084 (−.182,−.777) · .133 (−.022,−.553) · .182 (.121,−.357) · .231 (.276,−.144) · .275 (.410,.050) · .330 (.524,.034) · .377 (.514,−.064) · .425 (.505,−.157) · .476 (.500,−.243) · .526 (.493,−.317) · .574 (.492,−.393) · .622 (.490,−.462) · .720 (.489,−.574) · .820 (.489,−.698) · .916 (.489,−.846) · 1.015 (.488,−.974) · 1.110 (.490,−1.086) · 1.160 (.522,−1.090) · 1.210 (.560,−1.120) · 1.260 cae en la tronera de abajo a la derecha (.590,−1.150)

negra (8): quieta en (.442,.139) hasta .275 · .330 (.464,.355) · .377 (.486,.560) · .425 (.507,.760) · .476 (.528,.960) · .520 cae en la tronera de arriba a la derecha (.590,1.150)

## Marca

Naranja #F97316, amarillo #FBBF24, tinta #0B0B12, crema #FFF4E6. Poppins 800/700 (en `$S/pool/fuentes`). Etiquetas blancas o negras inclinadas −3° con borde/sombra naranja; franjas diagonales naranja, amarilla y marrón #7C2D12. Sin emojis: los dibujos son SVG o imágenes.

## Versión final (inglés)
- Todo el texto y la voz están en inglés; el audio de «qué tirazo papi» queda en español (es el meme) con subtítulos en inglés.
- Los stickers son sólo un chiste («Your friends after that shot:»): no se anuncian como función.
- Cómo se arma: `3d/planos3d.py` (cuadros 3D) → `3d/avatar.py` (avatar 2D/3D) → `audio/narracion.sh` + `audio/mezcla.py` → `2d/render.mjs CARPETA salida.mp4 mezcla.wav`.
