"""Modelos 3D del lobby: un GLB (generado con Higgsfield/Tripo) → un .bin chico para lobby_mapa.rs.
Formato: b'JXL1', nv, ni, largo de la textura (u32 c/u); pos f32×3, nor f32×3, uv f32×2 (por vértice); índices u32;
la textura en WebP (512). El modelo queda parado en y=0, centrado en x/z y con 1 m de alto.
uso: python3 herramientas/lobby_modelos.py <entrada.glb> <salida.bin> [lado_tex]"""
import sys, json, struct, io
import numpy as np
from PIL import Image

def glb(b):
    assert b[:4] == b'glTF'; o = 12; js = binc = None
    while o < len(b):
        n, t = struct.unpack_from('<II', b, o); d = b[o + 8:o + 8 + n]; o += 8 + n
        if t == 0x4E4F534A: js = json.loads(d)
        elif t == 0x004E4942: binc = d
    return js, binc

TIPOS = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
COMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(js, binc, i):
    a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; t = TIPOS[a['componentType']]; c = COMP[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0); isz = np.dtype(t).itemsize * c
    if st and st != isz:
        filas = [np.frombuffer(binc, t, c, off + k * st) for k in range(a['count'])]; v = np.array(filas)
    else: v = np.frombuffer(binc, t, a['count'] * c, off).reshape(a['count'], c)
    v = v.astype(np.float32) if t != np.uint32 else v
    if a.get('normalized') and t in (np.uint8, np.uint16): v = v / np.iinfo(t).max
    return v

def matriz(n):
    if 'matrix' in n: return np.array(n['matrix'], np.float64).reshape(4, 4).T
    t = n.get('translation', [0, 0, 0]); r = n.get('rotation', [0, 0, 0, 1]); s = n.get('scale', [1, 1, 1])
    x, y, z, w = r; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(s)[None, :]; M[:3, 3] = t; return M

def main(ent, sal, lado=512):
    js, binc = glb(open(ent, 'rb').read())
    P, N, U, I, img = [], [], [], [], None
    def nodo(k, M):
        n = js['nodes'][k]; M = M @ matriz(n); nonlocal img
        if 'mesh' in n:
            for pr in js['meshes'][n['mesh']]['primitives']:
                at = pr['attributes']; p = acc(js, binc, at['POSITION']).astype(np.float64)
                p = (M @ np.c_[p, np.ones(len(p))].T).T[:, :3]
                nn = acc(js, binc, at['NORMAL']) if 'NORMAL' in at else np.zeros_like(p)
                nn = (np.linalg.inv(M[:3, :3]).T @ nn.T).T; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
                uv = acc(js, binc, at['TEXCOORD_0']) if 'TEXCOORD_0' in at else np.zeros((len(p), 2))
                ix = acc(js, binc, pr['indices']).reshape(-1).astype(np.uint32) if 'indices' in pr else np.arange(len(p), dtype=np.uint32)
                base = sum(len(x) for x in P); P.append(p); N.append(nn); U.append(uv); I.append(ix + base)
                if img is None and 'material' in pr:
                    m = js['materials'][pr['material']]; t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture')
                    if t is not None:
                        im = js['images'][js['textures'][t['index']]['source']]; bv = js['bufferViews'][im['bufferView']]
                        o = bv.get('byteOffset', 0); img = Image.open(io.BytesIO(binc[o:o + bv['byteLength']])).convert('RGB')
        for h in n.get('children', []): nodo(h, M)
    for k in js['scenes'][js.get('scene', 0)]['nodes']: nodo(k, np.eye(4))
    p = np.concatenate(P); nn = np.concatenate(N); uv = np.concatenate(U); ix = np.concatenate(I)
    mn, mx = p.min(0), p.max(0); alto = mx[1] - mn[1]
    p = (p - np.array([(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2])) / alto
    if img is None: img = Image.new('RGB', (4, 4), (200, 200, 200))
    b = io.BytesIO(); img.resize((lado, lado), Image.LANCZOS).save(b, 'WEBP', quality=86, method=6); tex = b.getvalue()
    out = b'JXL1' + struct.pack('<III', len(p), len(ix), len(tex))
    v = np.c_[p.astype(np.float32), nn.astype(np.float32), uv.astype(np.float32)]
    out += v.astype('<f4').tobytes() + ix.astype('<u4').tobytes() + tex
    open(sal, 'wb').write(out)
    print(sal.split('/')[-1], 'vértices', len(p), 'triángulos', len(ix) // 3, 'caja', np.round((mx - mn) / alto, 2).tolist(), 'bytes', len(out))

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 512)
