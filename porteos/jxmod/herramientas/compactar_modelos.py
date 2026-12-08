"""Compacta los .bin de lobby_modelos.py (JXL1, todo en f32) a JXL2: posición en u16 dentro de su caja, normal en i8,
UV en u16 (0..1) e índices en u16 si alcanzan. uso: python3 herramientas/compactar_modelos.py ARCHIVO.bin..."""
import sys, struct
import numpy as np
for f in sys.argv[1:]:
    b = open(f, 'rb').read()
    if b[:4] != b'JXL1': continue
    nv, ni, nt = struct.unpack_from('<III', b, 4); v = np.frombuffer(b, '<f4', nv * 8, 16).reshape(nv, 8)
    ix = np.frombuffer(b, '<u4', ni, 16 + nv * 32); tex = b[16 + nv * 32 + ni * 4:]
    p, n, uv = v[:, :3], v[:, 3:6], np.clip(v[:, 6:8], 0, 1)
    mn = p.min(0); tam = np.maximum(p.max(0) - mn, 1e-6)
    pq = np.round((p - mn) / tam * 65535).astype('<u2'); nq = np.clip(np.round(n * 127), -127, 127).astype('i1')
    uq = np.round(uv * 65535).astype('<u2'); corto = nv < 65536
    vert = np.zeros(nv, dtype=[('p', '<u2', 3), ('n', 'i1', 3), ('x', 'i1'), ('u', '<u2', 2)]); vert['p'] = pq; vert['n'] = nq; vert['u'] = uq
    out = b'JXL2' + struct.pack('<IIII', nv, ni, nt, 1 if corto else 0) + mn.astype('<f4').tobytes() + tam.astype('<f4').tobytes() + vert.tobytes() + ix.astype('<u2' if corto else '<u4').tobytes()
    out += b'\0' * ((4 - len(out) % 4) % 4) + tex
    open(f, 'wb').write(out); print(f.split('/')[-1], len(b), '→', len(out))
