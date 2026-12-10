#!/usr/bin/env python3
"""Las manos foto (generadas con gpt-image-2 en Rezona Lab, sobre fondo blanco) a cuadros para el HUD: saca el fondo
(relleno desde los bordes, así no se come los brillos de la piel), alinea la muñeca (el brazo sale siempre por el mismo
lugar, abajo a la derecha) y guarda 512x512 RGBA.
uso: manos_foto.py <carpeta_entrada> <carpeta_salida>   (entrada: foto_abierta, foto_media, foto_puno, foto_agarra)"""
import sys, os, numpy as np
from collections import deque
from PIL import Image, ImageFilter
ent, sal = sys.argv[1:3]; os.makedirs(sal, exist_ok=True)

def sin_fondo(img):
    a = np.asarray(img.convert("RGB"), np.float32); H, W = a.shape[:2]; q = 4
    chico = a[::q, ::q]; blanco = chico.min(2) > 232; h, w = blanco.shape
    fondo = np.zeros((h, w), bool); cola = deque()
    for y in range(h):
        for x in (0, w - 1):
            if blanco[y, x] and not fondo[y, x]: fondo[y, x] = True; cola.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if blanco[y, x] and not fondo[y, x]: fondo[y, x] = True; cola.append((y, x))
    while cola:
        y, x = cola.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            b, c = y + dy, x + dx
            if 0 <= b < h and 0 <= c < w and blanco[b, c] and not fondo[b, c]: fondo[b, c] = True; cola.append((b, c))
    m = Image.fromarray(((~fondo) * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)
    # (el borde: además de la máscara, lo que es casi blanco se vuelve transparente de a poco)
    cerca = np.clip((255 - a.min(2)) / 40.0, 0, 1)
    al = np.asarray(m.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.5)), np.float32) / 255 * np.maximum(cerca, np.asarray(m, np.float32) / 255 * 0.0 + (np.asarray(m.filter(ImageFilter.MinFilter(9)), np.float32) / 255))
    al = np.clip(al, 0, 1)
    # (los huecos blancos entre los dedos no tocan el borde: lo casi blanco también es fondo)
    al *= np.clip((247.0 - a.min(2)) / 9.0, 0, 1)
    # (sin halo blanco: en el borde, el color se toma de la piel de al lado —promedio pesado por el alfa—)
    def suave(x, r): return np.asarray(Image.fromarray(x.astype(np.float32), "F").filter(ImageFilter.BoxBlur(r)) if False else x)
    pesos = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)), np.float32) / 255
    rel = np.zeros_like(a)
    for k in range(3):
        num = np.asarray(Image.fromarray(np.clip(a[..., k] * pesos, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), np.float32)
        den = np.asarray(Image.fromarray((pesos * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), np.float32) / 255
        rel[..., k] = num / np.maximum(den, 1e-3)
    borde = (al < 0.98)[..., None]
    a = np.where(borde, rel, a)
    return np.dstack([a, al * 255]).astype(np.uint8)

L = 1024
LISTA = [("foto_abierta", ["mano_0"])] + [(f"cuadro_{k}", [f"mano_{k}"]) for k in range(1, 7)] + [("foto_agarra", ["mano_toca"])]
for ent_n, sal_ns in LISTA:
    if not any(x.startswith(ent_n) for x in os.listdir(ent)): print("falta", ent_n); continue
    f = [x for x in os.listdir(ent) if x.startswith(ent_n)][0]
    rgba = sin_fondo(Image.open(os.path.join(ent, f))); H, W = rgba.shape[:2]
    fila = rgba[H - 3, :, 3] > 128; xs = np.nonzero(fila)[0]; xw = xs.mean() if len(xs) else W / 2
    # (la ventana cuadrada: la muñeca al 78% del ancho, apoyada abajo)
    x0 = int(round(xw - 0.78 * L)); y0 = H - L
    lienzo = np.zeros((L, L, 4), np.uint8)
    sx0, sx1 = max(x0, 0), min(x0 + L, W); lienzo[:, sx0 - x0:sx1 - x0] = rgba[y0:H, sx0:sx1]
    # el antebrazo sigue más abajo (la foto lo corta en el borde): se extiende la última fila en la dirección del brazo,
    # así el corte queda siempre fuera de la pantalla aunque la mano suba o gire
    E = 320; al = lienzo[..., 3] > 128
    def izq(y): xs = np.nonzero(al[y])[0]; return xs.min() if len(xs) else None
    x0f, x1f = izq(L - 121), izq(L - 1); pend = ((x1f - x0f) / 120.0) if (x0f is not None and x1f is not None) else 0.0
    ult = lienzo[L - 1].astype(np.float32); xl = x1f if x1f is not None else L // 2
    seg = ult[xl:].copy(); n = len(seg); ext = np.zeros((E, L, 4), np.uint8)
    ultimo = seg[0, :3].copy()
    for k in range(n):                                                       # (lo transparente a la derecha: la piel de al lado)
        if seg[k, 3] > 128: ultimo = seg[k, :3].copy()
        else: seg[k, :3] = ultimo
    for r in range(E):
        xr = int(round(xl + pend * (r + 1))); xr = min(max(xr, 0), L - 2); m = L - xr
        # (la fila: el tramo de piel de la última fila estirado desde el borde izquierdo nuevo hasta la derecha)
        idx = np.clip((np.arange(m) / max(m - 1, 1) * (n - 1)).round().astype(int), 0, n - 1)
        ext[r, xr:] = seg[idx].astype(np.uint8); ext[r, xr:, 3] = 255
        ext[r, xr, 3] = 128
    lienzo = np.concatenate([lienzo, ext], 0)
    im = Image.fromarray(lienzo, "RGBA").resize((512, 512 * (L + E) // L), Image.LANCZOS)
    for n in sal_ns:
        im.save(os.path.join(sal, n + ".png"))
        # (la versión PS1: 128 px de ancho, color de 15 bits con el tramado 4x4 de la consola y el borde duro)
        if n.startswith("mano_") and n[5:].isdigit():
            ch = np.asarray(im.resize((128, 168), Image.BOX), np.float32)
            bay = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
            umb = np.tile(bay, (168 // 4 + 1, 128 // 4 + 1))[:168, :128, None]
            rgb = np.floor(ch[..., :3] / 255 * 31 + umb) / 31 * 255
            a = (ch[..., 3] > 128) * 255
            Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a]).astype(np.uint8), "RGBA").save(os.path.join(sal, "mano_ps1_" + n[5:] + ".png"))
    print(ent_n, "muñeca en x =", int(xw))
