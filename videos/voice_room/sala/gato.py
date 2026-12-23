"""El «gato» horrible: trazos compartidos por la sala (Draw Guess) y por el modelo 3D. Escribe gato.json: [[lapicera, grosor, x,y,x,y…]…] en 482×355."""
import json, math, os, random
random.seed(4)
def curva(P, cerrada=False, n=14, temb=1.1):                 # Catmull-Rom con pulso nervioso
    Q = [P[-1]] + P + P[:2] if cerrada else [P[0]] + P + [P[-1]]; S = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for k in range(n):
            t = k / n; f = lambda j: .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); S.append((f(0), f(1)))
    S.append(P[0] if cerrada else P[-1]); return [(x + random.uniform(-temb, temb), y + random.uniform(-temb, temb)) for x, y in S]
def circ(x, y, r, k=1.): return curva([(x + r * math.cos(a) * k, y + r * math.sin(a)) for a in [i * math.tau / 9 for i in range(9)]], True, 6, .8)
CUERPO = [(108, 196), (98, 150), (122, 112), (160, 104), (196, 116), (232, 132), (292, 126), (344, 142), (372, 184), (352, 226), (296, 238), (236, 230), (176, 240), (128, 228)]
T = {
 'cuerpo': [0, 8, CUERPO and curva(CUERPO, True)],
 'oreja1': [0, 8, curva([(116, 120), (108, 58), (150, 104)], False, 10)], 'oreja2': [0, 8, curva([(176, 106), (190, 86), (200, 116)], False, 8)],
 'ojo1': [0, 7, circ(132, 156, 21)], 'pupila1': [0, 10, circ(138, 160, 3.5)], 'ojo2': [0, 6, circ(181, 147, 10)], 'pupila2': [0, 7, circ(180, 148, 2)],
 'nariz': [2, 10, curva([(150, 178), (162, 178), (156, 186), (150, 178)], False, 5, .5)],
 'boca': [0, 6, curva([(122, 194), (140, 210), (160, 203), (182, 212), (202, 190)], False, 8)], 'diente': [0, 5, curva([(150, 206), (151, 221), (163, 221), (163, 205)], False, 6, .6)],
 'bigote1': [0, 5, curva([(104, 176), (64, 166), (40, 172)], False, 8)], 'bigote2': [0, 5, curva([(106, 188), (70, 192), (36, 206)], False, 8)], 'bigote3': [0, 5, curva([(212, 172), (246, 160), (262, 166)], False, 8)],
 'pata1': [0, 8, curva([(140, 232), (136, 278), (142, 312), (120, 318)], False, 9)], 'pata2': [0, 8, curva([(178, 238), (190, 262), (182, 290), (206, 294)], False, 9)],
 'pata3': [0, 8, curva([(238, 230), (236, 290), (240, 328), (262, 330)], False, 9)], 'pata4': [0, 8, curva([(292, 238), (300, 262), (296, 276), (318, 280)], False, 9)], 'pata5': [0, 8, curva([(338, 230), (352, 268), (346, 306), (372, 312)], False, 9)],
 'cola': [0, 8, curva([(368, 172), (412, 176), (430, 140), (400, 118), (420, 84), (452, 96), (444, 52)], False, 10)],
 'manchas': [4, 14, curva([(262, 160), (284, 182), (266, 200)], False, 6)], 'mancha2': [4, 14, curva([(310, 164), (330, 184), (314, 206)], False, 6)],
}
json.dump({k: [p, w, [[round(x, 1), round(y, 1)] for x, y in L]] for k, (p, w, L) in T.items()}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gato.json'), 'w'))
