"""EJEMPLO 3, parte Blender: un zarpazo. Una lámina (tres garras de hilos) y una malla (las mismas tres garras, con volumen).
python3 herramientas/hace.py ejemplos/3-desde-cero/dibujos.py SALIDA --nombre zarpazo --receta ejemplos/3-desde-cero/receta.luau"""
from trazos import *

def garra(k):                                                        # k = número de cuadro: con otra semilla sale parecido pero no igual, y eso lo hace moverse
    escena(256, 256); R = np.random.default_rng(10 + k); L = []      # el cuadro va de -1 a 1 en los dos sentidos
    for g in (-1, 0, 1):                                             # tres garras, la del medio más larga
        largo = .80 if g == 0 else .64
        for i in range(80): 
            q = R.random() ** 1.8                                    # q = qué tan lejos del filo: casi todos cerca, pocos lejos
            u = np.linspace(-1, 1, 60) * R.uniform(.45, 1.); y = u * largo + .06 * g
            x = .40 * g + .22 * (1 - u ** 2) - .20 * q * (1 - u ** 2) + R.normal() * .004     # curva + cola que se abre hacia un lado
            gr = np.clip(1 - u ** 2, 0, 1) ** .7                     # gordo en el medio, nada en las puntas
            L.append((np.stack([x, y], 1), R.uniform(.003, .009) * gr * (1.6 - q), gr * (1.5 * np.exp(-(q / .09) ** 2) + .30 * R.uniform(.1, 1.8))))    # el filo se quema a blanco, la cola queda en color
    hilos(L); return borde(halo(rinde()))                            # rendir, sumar resplandor y apagar los bordes del cuadro

def zarpa(s):                                                        # s = 1 o 2: dos dibujos que se alternan
    R = np.random.default_rng(50 + s); roj, bla, osc = [], [], []
    def curva(g, ancho, corre=0.):                                   # media luna parada: v recorre el largo, u el ancho
        def f(u, v): a = -1.25 + 2.5 * v; r = 4.6 - abs(g) * .5; return np.stack([1.5 * g + u * ancho * np.sin(np.pi * v) ** .5, np.cos(a) * r - 3.2 + corre, np.sin(a) * r + u * ancho * .5], -1)
        return f
    for g in (-1, 0, 1):
        n = s * 100 + g * 10 + 10
        roj.append(trazo(curva(g, .62), n + 1, 1300, tono=lambda u, v, q: .42 + .2 * v, punta=(.6, .2), surcos=.42, H=360, W=52, largo=4))
        bla.append(trazo(curva(g, .34, .12), n + 2, 900, tono=.97, punta=(.6, .2), surcos=.35, H=360, W=44, largo=4))
        osc.append(trazo(curva(g, .85, -.35), n + 3, 400, tono=.1, punta=(.6, .2), H=200, W=36, largo=4))
    return dict(roj=junta(roj), bla=junta(bla), osc=junta(osc))      # los nombres dicen el tono: osc sombra, roj color, bla centro

HOJA = {'garra': (garra, [(0, 0, 256, 256), (256, 0, 256, 256)])}    # nombre: (función, lugar de cada cuadro en la hoja de 1024 x 1024)
MALLA = {'zarpa': zarpa}
