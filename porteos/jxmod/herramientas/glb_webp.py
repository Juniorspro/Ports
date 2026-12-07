#!/usr/bin/env python3
"""Pasa las imágenes PNG de un GLB a WebP (EXT_texture_webp) y lo vuelve a escribir: los personajes que exporta
motor/personajes_prueba/examples/glb.rs para el mundo abierto de JBuddys. Uso: glb_webp.py ENTRADA.glb SALIDA.glb [calidad]"""
import io, json, struct, sys
from PIL import Image

ent, sal = sys.argv[1], sys.argv[2]
q = int(sys.argv[3]) if len(sys.argv) > 3 else 82
b = open(ent, 'rb').read()
assert b[:4] == b'glTF'
n = struct.unpack_from('<I', b, 12)[0]
J = json.loads(b[20:20 + n])
o = 20 + n
nb = struct.unpack_from('<I', b, o)[0]
B = b[o + 8:o + 8 + nb]
# las vistas que son imágenes se reemplazan; el resto se copia igual
img_v = {im['bufferView']: k for k, im in enumerate(J.get('images', []))}
nuevo = bytearray(); vistas = []
for i, v in enumerate(J['bufferViews']):
    d = B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    if i in img_v:
        im = Image.open(io.BytesIO(d))
        opaca = im.mode != 'RGBA' or im.getchannel('A').getextrema()[0] >= 250
        if opaca: im = im.convert('RGB')
        s = io.BytesIO(); im.save(s, 'WEBP', quality=q, method=6); d = s.getvalue()
        J['images'][img_v[i]]['mimeType'] = 'image/webp'
    while len(nuevo) % 4: nuevo.append(0)
    nv = dict(v); nv['byteOffset'] = len(nuevo); nv['byteLength'] = len(d); nuevo += d; vistas.append(nv)
while len(nuevo) % 4: nuevo.append(0)
J['bufferViews'] = vistas; J['buffers'] = [{'byteLength': len(nuevo)}]
if J.get('images'):
    for t in J['textures']:
        t['extensions'] = {'EXT_texture_webp': {'source': t.pop('source')}}
    J['extensionsUsed'] = ['EXT_texture_webp']; J['extensionsRequired'] = ['EXT_texture_webp']
js = json.dumps(J, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(nuevo)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(nuevo)) + b'BIN\0' + bytes(nuevo)
open(sal, 'wb').write(out)
print(sal, len(b) // 1024, '→', len(out) // 1024, 'KB')
