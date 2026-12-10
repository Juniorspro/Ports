#!/usr/bin/env python3
"""La mano en primera persona más pixelada (el estilo PS1 del juego): las 7 imágenes de activos/mano_k.png (de
herramientas/manos_foto.py) a 128 px de ancho y una sola paleta de 32 colores para todas (así no titila al animarse),
sin tramado, con el borde duro (alfa 0 o 1). Si ya están a 128 px no hace nada.
uso: mano_pixel.py <carpeta_activos>"""
import sys
from PIL import Image
A = sys.argv[1] if len(sys.argv) > 1 else "activos"; ANCHO = 128
ims = [Image.open(f"{A}/mano_{k}.png").convert("RGBA") for k in range(7)]
if ims[0].width <= ANCHO: print("mano: ya está a", ims[0].width, "px"); sys.exit()
alto = round(ims[0].height * ANCHO / ims[0].width)
chicas = []
for im in ims:
    # (premultiplicado al achicar: el borde no se oscurece ni se aclara)
    pm = Image.alpha_composite(Image.new("RGBA", im.size, (0, 0, 0, 0)), im)
    c = im.resize((ANCHO, alto), Image.LANCZOS); chicas.append(c)
tira = Image.new("RGB", (ANCHO * 7, alto))
for i, c in enumerate(chicas): tira.paste(c.convert("RGB"), (i * ANCHO, 0), c.getchannel("A").point(lambda v: 255 if v >= 128 else 0))
pal = tira.quantize(32, method=Image.Quantize.MEDIANCUT)
for k, c in enumerate(chicas):
    q = c.convert("RGB").quantize(palette=pal, dither=Image.Dither.NONE).convert("RGBA")
    q.putalpha(c.getchannel("A").point(lambda v: 255 if v >= 128 else 0))
    q.save(f"{A}/mano_{k}.png")
print(f"mano: 7 cuadros de {ANCHO}x{alto}, 32 colores")
