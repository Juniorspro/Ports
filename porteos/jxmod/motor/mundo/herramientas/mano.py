#!/usr/bin/env python3
"""La mano en primera persona (2.5D, como en Lucid Blocks o los shooters viejos): un dibujo plano con contorno grueso y
sombreado de dos tonos, la manga celeste con puño blanco, entrando desde abajo a la derecha. Tres poses: quieta, saluda
y toca (el índice estirado). Sale en 512x512 RGBA; el juego la mueve (balanceo al caminar, inercia al girar, respiración).
uso: mano.py <carpeta_salida>"""
import sys, os, math
from PIL import Image, ImageDraw, ImageFilter, ImageChops
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
E = 2; N = 512 * E                                                             # se dibuja al doble y se achica
PIEL, PIEL_S, PIEL_L = (250, 208, 180), (226, 170, 146), (255, 228, 208)
MANGA, MANGA_S, PUNO = (120, 196, 228), (86, 160, 200), (244, 250, 252)
LINEA = (60, 44, 52)

def cap(d, a, b, r, fill):
    """cápsula de a a b (radio r)"""
    (x0, y0), (x1, y1) = a, b; dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy) or 1; nx, ny = -dy / l * r, dx / l * r
    d.polygon([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], fill=fill)
    d.ellipse([x0 - r, y0 - r, x0 + r, y0 + r], fill=fill); d.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=fill)

def P(x, y): return (x * E, y * E)

def dedo(base, ang, largo, r, curva=0.0):
    """un dedo: dos falanges (la segunda doblada `curva` radianes)"""
    a = math.radians(ang); m = (base[0] + math.cos(a) * largo * 0.55, base[1] + math.sin(a) * largo * 0.55)
    a2 = a + curva; p = (m[0] + math.cos(a2) * largo * 0.45, m[1] + math.sin(a2) * largo * 0.45)
    return [(base, m, r), (m, p, r * 0.94)]

def pose(nombre):
    # la palma (centro, girada) y los dedos según la pose
    palma_c = (250, 268); rot = -28
    if nombre == "quieta":
        dedos = [dedo((205, 212), -118, 92, 19, -0.5), dedo((238, 196), -100, 104, 19, -0.45), dedo((272, 194), -84, 98, 18, -0.4), dedo((300, 206), -66, 82, 16, -0.35)]
        pulgar = dedo((180, 286), -168, 78, 19, 0.35)
    elif nombre == "saluda":
        dedos = [dedo((200, 210), -132, 112, 19, -0.08), dedo((236, 192), -108, 124, 19, -0.04), dedo((272, 190), -84, 118, 18, 0.02), dedo((302, 204), -58, 98, 16, 0.08)]
        pulgar = dedo((178, 282), -182, 92, 19, 0.15); palma_c = (250, 262); rot = -20
    elif nombre == "media":                                                     # cerrándose: los dedos doblados a la mitad
        dedos = [dedo((205, 214), -112, 80, 19, -1.0), dedo((238, 200), -96, 88, 19, -0.95), dedo((272, 200), -82, 84, 18, -0.9), dedo((300, 212), -66, 70, 16, -0.85)]
        pulgar = dedo((182, 284), -158, 70, 19, 0.6); palma_c = (250, 272)
    elif nombre == "puno":                                                      # apretada: los nudillos y el pulgar cruzado
        dedos = [[((208, 222), (300, 230), 25)]]
        pulgar = [((186, 280), (232, 250), 19), ((232, 250), (262, 248), 18)]; palma_c = (250, 276); rot = -30
    else:                                                                       # toca: el índice estirado, los demás cerrados
        dedos = [dedo((206, 214), -122, 150, 19, 0.0), [((236, 214), (296, 222), 23)]]
        pulgar = dedo((186, 282), -150, 72, 19, 0.6)
    return palma_c, rot, dedos, pulgar

def dibujar(nombre):
    palma_c, rot, dedos, pulgar = pose(nombre)
    # máscaras: piel (palma, dedos, pulgar) y manga
    piel = Image.new("L", (N, N), 0); dp = ImageDraw.Draw(piel)
    manga = Image.new("L", (N, N), 0); dm = ImageDraw.Draw(manga)
    # la manga: del borde de abajo a la derecha hasta la muñeca, con el puño
    cap(dm, P(318, 380), P(470, 570), 84 * E, 255)
    # el puño: una banda cruzada en la boca de la manga (elipse angosta a lo largo del brazo, ancha de costado)
    puno = Image.new("L", (N, N), 0); ImageDraw.Draw(puno).ellipse([P(308 - 26, 362 - 78), P(308 + 26, 362 + 78)], fill=255)
    puno = puno.rotate(-38, center=P(308, 362), resample=Image.BICUBIC)
    # la palma: un óvalo girado
    pal = Image.new("L", (N, N), 0); ImageDraw.Draw(pal).ellipse([P(palma_c[0] - 78, palma_c[1] - 70), P(palma_c[0] + 78, palma_c[1] + 70)], fill=255)
    pal = pal.rotate(rot, center=P(*palma_c), resample=Image.BICUBIC)
    cap(dp, P(palma_c[0] + 30, palma_c[1] + 40), P(300, 350), 62 * E, 255)  # la muñeca
    for fal in dedos + [pulgar]:
        for a, b, r in fal: cap(dp, P(*a), P(*b), r * E, 255)
    piel = ImageChops.lighter(piel, pal)
    todo = ImageChops.lighter(ImageChops.lighter(piel, manga), puno)
    # el contorno: todo agrandado en el color de la línea
    lienzo = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    borde = todo.filter(ImageFilter.MaxFilter(13))
    lienzo.paste(Image.new("RGBA", (N, N), LINEA + (255,)), mask=borde)
    # la piel con dos tonos: claro arriba a la izquierda, sombra abajo a la derecha (y una línea entre dedos)
    grad = Image.linear_gradient("L").rotate(-35, resample=Image.BICUBIC).resize((N, N))
    luz = Image.composite(Image.new("RGBA", (N, N), PIEL_S + (255,)), Image.new("RGBA", (N, N), PIEL + (255,)), grad.point(lambda v: 255 if v > 150 else 0))
    lienzo.paste(luz, mask=piel)
    d = ImageDraw.Draw(lienzo)
    for fal in dedos:
        for a, b, r in fal:
            (x0, y0), (x1, y1) = P(*a), P(*b); dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy) or 1; nx, ny = -dy / l * r * E, dx / l * r * E
            d.line([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny)], fill=LINEA + (255,), width=4 * E)
            d.ellipse([x1 - r * E * 0.5, y1 - r * E * 0.75, x1 + r * E * 0.35, y1 - r * E * 0.1], fill=PIEL_L + (255,))   # la uña clarita
    # la palma encima (tapa las bases de los dedos) con su brillo
    lienzo.paste(Image.new("RGBA", (N, N), PIEL + (255,)), mask=pal.filter(ImageFilter.MinFilter(5)))
    brillo = Image.new("L", (N, N), 0); ImageDraw.Draw(brillo).ellipse([P(palma_c[0] - 50, palma_c[1] - 46), P(palma_c[0] - 4, palma_c[1] - 14)], fill=255)
    lienzo.paste(Image.new("RGBA", (N, N), PIEL_L + (255,)), mask=brillo.rotate(rot, center=P(*palma_c)).filter(ImageFilter.GaussianBlur(6 * E)))
    # el pulgar encima de la palma, con su contorno
    pm = Image.new("L", (N, N), 0)
    for a, b, r in pulgar: cap(ImageDraw.Draw(pm), P(*a), P(*b), r * E, 255)
    lienzo.paste(Image.new("RGBA", (N, N), LINEA + (255,)), mask=pm.filter(ImageFilter.MaxFilter(9)))
    lienzo.paste(Image.new("RGBA", (N, N), PIEL + (255,)), mask=pm)
    # la manga (dos tonos) y el puño blanco, con su contorno
    lienzo.paste(Image.new("RGBA", (N, N), LINEA + (255,)), mask=ImageChops.lighter(manga, puno).filter(ImageFilter.MaxFilter(9)))
    lienzo.paste(Image.composite(Image.new("RGBA", (N, N), MANGA_S + (255,)), Image.new("RGBA", (N, N), MANGA + (255,)), grad.point(lambda v: 255 if v > 140 else 0)), mask=manga)
    lienzo.paste(Image.new("RGBA", (N, N), LINEA + (255,)), mask=puno.filter(ImageFilter.MaxFilter(9)))
    lienzo.paste(Image.new("RGBA", (N, N), PUNO + (255,)), mask=puno)
    lienzo.resize((512, 512), Image.LANCZOS).save(f"{out}/mano_{nombre}.png")

for n in ("quieta", "media", "puno", "saluda", "toca"): dibujar(n)
print("mano: quieta, saluda, toca")
