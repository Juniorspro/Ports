#!/usr/bin/env python3
"""El atlas de letras finas del HUD (Inter Display Medium, licencia SIL OFL): ASCII 32..126 y las de castellano
(EXTRA: tildes, eñe, ¿ ¡, puntos suspensivos, raya y las del portugués: ã õ ç ê â ô à) en celdas de 64x64
(16 columnas), cada letra con su ancho de avance (proporcional, no monoespaciado). Escribe activos/letras.png y src/letras.rs.
uso: letras.py <carpeta_activos> <archivo_rs>"""
import sys
from PIL import Image, ImageDraw, ImageFont
act, rs = sys.argv[1:3]
F = ImageFont.truetype("/usr/share/fonts/opentype/inter/InterDisplay-Medium.otf", 46)
C = 64; IZQ = 8; BASE = 48
EXTRA = "áéíóúñÁÉÍÓÚÑ¿¡üÜ…—ãõçêâôàÃÕÇÊÂÔÀ"
letras = [chr(c) for c in range(32, 127)] + list(EXTRA)
img = Image.new("RGBA", (16 * C, 8 * C), (255, 255, 255, 0)); d = ImageDraw.Draw(img); av = []
for k, c in enumerate(letras):
    x, y = (k % 16) * C, (k // 16) * C
    d.text((x + IZQ, y + BASE), c, font=F, fill=(255, 255, 255, 255), anchor="ls")
    av.append(round(F.getlength(c)))
img.save(f"{act}/letras.png")
open(rs, "w").write("//! (generado por herramientas/letras.py) el avance de cada letra (ASCII 32..126 y después EXTRA) en el atlas de 64 px\n"
                    f"pub const AVANCE: [u8; {len(av)}] = {av};\npub const EXTRA: &str = \"{EXTRA}\";\npub const CELDA: f32 = {C}.0;\npub const IZQ: f32 = {IZQ}.0;\npub const BASE: f32 = {BASE}.0;\npub const TAM: f32 = 46.0;\n")
print("letras:", len(av))
