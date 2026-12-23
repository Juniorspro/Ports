"""jota.py : imagen BGR (lados múltiplos de 16) → sólo los datos comprimidos de un JPEG común (4:2:0, tablas fijas). Las tablas van una sola vez, en Jota.luau"""
import cv2, numpy as np
Q = 42
def partes(I):
    b = cv2.imencode('.jpg', I, [cv2.IMWRITE_JPEG_QUALITY, Q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, 0x221111])[1].tobytes(); i = 2; T = []
    while True:
        m, L = b[i + 1], b[i + 2] * 256 + b[i + 3]; T.append((m, b[i + 4:i + 2 + L])); i += 2 + L
        if m == 0xda: return T, b[i:-2]
def cierra(I): return partes(I)[1].replace(b'\xff\x00', b'\xff') + b'\0\0\0\0'
def tablas():                                                        # las tablas que van en Jota.luau
    T, _ = partes(np.random.default_rng(1).integers(0, 255, (64, 64, 3), np.uint8)); q = [list(d[1:]) for m, d in T if m == 0xdb]; h = [(d[0], list(d[1:17]), list(d[17:])) for m, d in T if m == 0xc4]; return q, h
if __name__ == '__main__':
    q, h = tablas(); f = lambda L: '{ ' + ', '.join(map(str, L)) + ' }'; print(f'local QT = {{ {f(q[0])}, {f(q[1])} }}'); print('local HT = { ' + ', '.join(f'[{c}] = {{ {f(b)}, {f(v)} }}' for c, b, v in h) + ' }')
