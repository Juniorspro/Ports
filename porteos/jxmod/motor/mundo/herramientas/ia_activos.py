#!/usr/bin/env python3
"""Las imágenes de IA (gpt-image-2 en Rezona: los pedidos están en las carpetas de la tanda, ver CAPITULO5.md) a
activos del juego:
  - los recuerdos rec{k}_{a,b}.png (k 1..6) → activos/recuerdo{k}_{a,b}.png: recortados a 16:9 y a 512×288;
  - las texturas → su nombre y su tamaño (las de las salas reemplazan a las hechas con código de capitulo3.py y
    capitulo4.py);
  - los recortes del dibujo (el domo, Dippy, la familia…): si la IA no dejó el fondo transparente, se le saca el blanco
    desde los bordes;
  - del capítulo 5, además, la versión gris de cada una (<nombre>_g.png): el dibujo sin colores, como lo dejó el Olvido.
Lo que todavía no llegó de la IA se deja como está (o, si no existe, una textura provisoria lisa, para que compile).
uso: ia_activos.py <carpeta_activos> <carpeta_ia> [<carpeta_ia> ...]"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter

act = sys.argv[1]; ias = sys.argv[2:]
def buscar(n):
    for c in ias:
        p = os.path.join(c, n + ".png")
        if os.path.exists(p): return p
    return None
def guardar(im, n): im.save(os.path.join(act, n + ".png")); print("listo", n, im.size)

def recorte_169(im, w, h):
    W, H = im.size; hh = W * 9 // 16
    if hh <= H: y0 = (H - hh) // 2; im = im.crop((0, y0, W, y0 + hh))
    else: ww = H * 16 // 9; x0 = (W - ww) // 2; im = im.crop((x0, 0, x0 + ww, H))
    return im.resize((w, h), Image.LANCZOS)

def sin_fondo(im):
    """deja transparente el fondo claro que toca los bordes (si la imagen no vino con alfa)"""
    im = im.convert("RGBA"); a = np.array(im)
    if (a[..., 3] < 250).mean() > 0.05: return im
    rgb = a[..., :3].astype(int); claro = (rgb.min(axis=2) > 226) & (rgb.max(axis=2) - rgb.min(axis=2) < 26)
    H, W = claro.shape; fuera = np.zeros_like(claro); pila = [(y, x) for y in (0, H - 1) for x in range(W)] + [(y, x) for x in (0, W - 1) for y in range(H)]
    while pila:
        y, x = pila.pop()
        if 0 <= y < H and 0 <= x < W and claro[y, x] and not fuera[y, x]:
            fuera[y, x] = True; pila += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    al = np.where(fuera, 0, 255).astype(np.uint8)
    al = np.array(Image.fromarray(al).filter(ImageFilter.MinFilter(3)))
    a[..., 3] = al; return Image.fromarray(a)

def gris(im, fuerza=0.8):
    """el dibujo sin colores: gris lápiz (el papel queda blanco); el cielo, más suave, para que no raye la vista"""
    a = np.array(im.convert("RGBA")).astype(np.float32)
    l = 0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]
    g = 255 - (255 - l) * fuerza; g = g * 0.96 + 2
    a[..., 0] = g; a[..., 1] = g; a[..., 2] = g * 1.02
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def encajar(im, tam, n):
    """un recorte: se corta a lo dibujado (el alfa) y se encaja en el tamaño sin deformarlo, apoyado abajo (lo que está
    parado en el papel) o centrado (las nubes, el sol, el pasto); el borde roto del agujero se estira entero"""
    bb = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bb: return im.resize(tam, Image.LANCZOS)
    m = max(2, (bb[2] - bb[0]) // 50); im = im.crop((max(0, bb[0] - m), max(0, bb[1] - m), min(im.width, bb[2] + m), min(im.height, bb[3] + m)))
    if n == "roto5": return im.resize(tam, Image.LANCZOS)
    W, H = tam; e = min(W / im.width, H / im.height); w, h = max(1, round(im.width * e)), max(1, round(im.height * e))
    lienzo = Image.new("RGBA", tam, (0, 0, 0, 0)); abajo = n not in ("nube5", "sol5", "pasto5")
    lienzo.paste(im.resize((w, h), Image.LANCZOS), ((W - w) // 2, H - h if abajo else (H - h) // 2)); return lienzo

# los recuerdos
for k in range(1, 7):
    for s in "ab":
        p = buscar(f"rec{k}_{s}")
        if p: guardar(recorte_169(Image.open(p).convert("RGB"), 512, 288), f"recuerdo{k}_{s}")
        elif not os.path.exists(os.path.join(act, f"recuerdo{k}_{s}.png")): guardar(Image.new("RGB", (512, 288), (20, 22, 30)), f"recuerdo{k}_{s}")

# las texturas: (de la IA, al activo, tamaño, recorte transparente, versión gris)
TEX = [
    ("cubo4_ia", "cubo4", (256, 256), False, False), ("tabla4_ia", "tabla4", (128, 128), False, False), ("barril4_ia", "barril4", (256, 128), False, False),
    ("puerta4_ia", "puerta4", (256, 256), False, False), ("boton4_ia", "boton4", (256, 256), False, False), ("esfera4_ia", "esfera4", (128, 128), False, False),
    ("panel_ia", "panel_a", (256, 256), False, False), ("piso_ia", "piso_sala", (512, 512), False, False), ("franja_ia", "franja", (128, 128), False, False),
    ("techo_ia", "techo", (128, 128), False, False), ("metal_ia", "metal", (128, 128), False, False),
    ("papel5", "papel5", (256, 256), False, True), ("pasto5", "pasto5", (256, 256), True, True), ("pasto5_lleno", "pasto5_lleno", (256, 256), False, True),
    ("casa5", "casa5", (256, 256), False, True), ("techo5", "techo5", (256, 256), False, True), ("colina5", "colina5", (256, 256), False, True),
    ("cielo5", "cielo5", (512, 256), False, True), ("agua5", "agua5", (256, 256), False, True), ("roto5", "roto5", (512, 256), True, False),
    ("domo5", "domo5", (512, 341), True, True), ("dippy5", "dippy5", (256, 256), True, True), ("familia5", "familia5", (512, 341), True, True),
    ("arbol5", "arbol5", (256, 256), True, True), ("nube5", "nube5", (512, 341), True, True), ("sol5", "sol5", (256, 256), True, True),
    ("regla5", "regla5", (256, 128), False, False), ("goma5", "goma5", (256, 256), False, False), ("lapiz5", "lapiz5", (256, 256), False, False),
]
for ia, n, tam, transp, g in TEX:
    p = buscar(ia); dst = os.path.join(act, n + ".png")
    if p:
        im = Image.open(p); im = sin_fondo(im) if transp else im.convert("RGB")
        if n == "franja":    # (la IA dibujó paneles blancos con la franja oscura abajo: sólo la franja, en un cuadrado)
            l = np.array(im.convert("L")).mean(axis=1); filas = np.where(l < 140)[0]
            if len(filas) > 20: y0, y1 = filas.min(), filas.max() + 1; im = im.crop((0, y0, y1 - y0, y1))
        if transp: im = encajar(im, tam, n)
        else: im = im.resize(tam, Image.LANCZOS)
        guardar(im, n)
        if n == "panel_a":   # (las otras dos clases de panel: la misma espejada y un poco más gris)
            guardar(im.transpose(Image.FLIP_LEFT_RIGHT), "panel_b")
            b = np.array(im.transpose(Image.FLIP_TOP_BOTTOM)).astype(np.float32) * 0.94 + 6; guardar(Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)), "panel_c")
    elif not os.path.exists(dst):
        guardar(Image.new("RGBA" if transp else "RGB", tam, (0, 0, 0, 0) if transp else (200, 200, 205)), n)
    if g and os.path.exists(dst): guardar(gris(Image.open(dst), 0.4 if n == "cielo5" else 0.8), n + "_g")
