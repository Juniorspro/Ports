"""escena.py guion.txt salida.blend [carpeta_texturas] : arma una escena R6 completa a partir de un solo archivo de texto.

El guion tiene dos tipos de línea:
  poses     → «cuadro quién curva | canal números | …» (ver el encabezado de rig.py)
  ajustes   → empiezan con «@»:
    @ fin 90                          último cuadro (30 por segundo)
    @ tamano 1280 720                 resolución al 100 %
    @ cortes 30 52                    cuadros donde arranca una toma nueva (la cámara salta y los resortes se reinician)
    @ cortes_camara 30 52             la cámara salta, los resortes y el arco de los personajes siguen
    @ trayecto B 39-47 58-61          interpola sólo el viaje del torso en vuelo. Conservar poses en doses, no usar en apoyos
    @ muneco A Azul limbo .66 .62 .57 torso .05 .05 .06 soltura 1        (y si hace falta: piernas r g b, guantes r g b)
    @ cielo dia|ocaso|noche           clima fijo
    @ fondo callejon rompe 104 4 3 4  escenario con decorado y luces (ver fondos.py)
    @ humo .4                         cuánto se oscurece el polvo (escenas de noche)
    @ sol x y z fuerza                de dónde viene la luz
    @ sacudon 38:1.1 49:.5            temblor de cámara al golpe (cuadro:fuerza)
    @ pulso .5                        cuánto tiembla la cámara en mano (0 = trípode)
    @ bufanda A                       cadena de tela con inercia en el cuello
    @ arma A martillo                 martillo | hacha | espada, colgada del antebrazo derecho
    @ cara A 0:0 20:1                 cuadro:cara (0 serio 1 esfuerzo 2 pícaro 3 duda 4 furia 5 dolor 6 susto 7 nocaut 8 serio de pelea 9 mirada fija 10 dientes apretados 11 concentrado)
    @ chop 1                          los muñecos estrenan pose cada tantos cuadros del guion y en el medio no hay nada: 1 = 30 dibujos por segundo (viene así de fábrica), «2 3» = 15 en la acción y 10 en lo quieto (muy bajo), 0 = fluido. El video va a 60: la cámara y los efectos no saltan, por eso el salto se nota
    @ smear A R sin 38 39             gota de movimiento donde una pieza va muy rápido (menos esos cuadros)
    @ fx golpe 38 A2 4 9              cuadro, lugar, tamaño en studs, paleta
    @ fx toque 38 A2 3 9              golpe chico de ráfaga
    @ fx onda 38 A2 3                 anillo de aire que se abre
    @ fx polvo 44 R4 1.6              nubes bajas en el piso
    @ fx chispas 38 A2 12             pedacitos con tiro parabólico
    @ fx estela A2 34 40 .5 9         cinta que deja la punta: pieza, desde, hasta, ancho, paleta
    @ fx destello R 38:1 40:0 255 255 255       el cuerpo entero se tiñe (Highlight)
    @ fx impacto 38 255 255 255 0 0 0           cuadro de impacto: color de fondo y color de los muñecos
    @ fx aura A2 60:0 64:1 90:0 0     fuego en un antebrazo: pieza, cuadro:fuerza…, paleta
Lugar = letra y número de pieza (0 torso 1 cabeza 2 antebrazo D 3 antebrazo I 4 pierna D 5 pierna I; toma la punta) o «x,y,z».
Los efectos de ulti (poder, crater, garra, alas, tornado, ambiente…) están explicados al principio de ulti_fx.py.
Paletas: 0 azul 1 violeta 2 rojo-amarillo 3 cian 4 blanco 5 carmín 6 rojo puro 7 ocaso 8 crema 9 dorado."""
import sys
from rig import *
from fx_base import FX, aura
import desgarre, ulti_fx, fondos

COLORES = dict(A=('Azul', (.66, .62, .57), (.045, .06, .16)), R=('Rojo', (.115, .125, .165), (.33, .035, .045)), B=('Verde', (.60, .60, .60), (.05, .20, .10)))
CLIMAS = dict(dia={}, ocaso=dict(OCASO=.7, AMBIENTE=.9), noche=dict(NOCHE=.94, VIOLETA=.3, AMBIENTE=.35))


def separa(texto):
    """Devuelve (lista de ajustes ya partidos en palabras, texto que queda para rig.lee)."""
    ajustes, poses = [], []
    for l in texto.split('\n'):
        l = l.split('#')[0].strip()
        (ajustes if l.startswith('@') else poses).append(l)
    return [l[1:].split() for l in ajustes], '\n'.join(poses)


def pares(palabras):
    """«38:1.1 49:.5» → {38: 1.1, 49: .5}"""
    return {int(a): float(b) for a, b in (p.split(':') for p in palabras if ':' in p)}


def temblor(golpes):
    """Sacudón: arranca fuerte en el cuadro del golpe y se apaga solo en unos 12 cuadros."""
    def fn(fin):
        S = {}
        for f in range(fin + 1):
            x = y = g = 0.
            for k, a in golpes.items():
                s = f - k
                if 0 <= s < 16:
                    e = a * .10 * math.exp(-s / 4.2)
                    x += e * math.cos(s * 2.6 + k); y += e * math.sin(s * 3.1 + k * 2) * (1 if s else -1.4); g += e * .12 * math.sin(s * 2.2 + k)
            S[f] = (x, y, g)
        return S
    return fn


def arma(m, tipo):
    """Arma pesada pegada al antebrazo derecho: el mango sale por la mano y la cabeza queda lejos, así pesa."""
    acero, madera = mat_plastico('Arma_acero', (.30, .31, .34)), mat_plastico('Arma_mango', (.16, .08, .04)); P = []
    def pieza(n, h, c, mat, b=.06):
        o = obj(f'Arma_{n}', bloque(f'Arma_{n}', h, c, b), 'Arma'); o.data.materials.append(mat); props(o, res=0., rr=1., rg=0., rb=0., noche=0.); o.parent = m.O[2]; o.location = (-.5, 0, -1.45); P.append(o)
    # en reposo el arma sale hacia el frente del muñeco (−Y), perpendicular al antebrazo
    if tipo == 'martillo': pieza('mango', (.13, 2.6, .13), (0, -1.6, 0), madera); pieza('cabeza', (.62, .62, 1.15), (0, -4.3, 0), acero, .12)
    elif tipo == 'hacha': pieza('mango', (.12, 2.3, .12), (0, -1.3, 0), madera); pieza('filo', (.10, .75, .95), (0, -3.2, -.65), acero, .04)
    else: pieza('mango', (.11, .45, .11), (0, -.1, 0), madera); pieza('guarda', (.13, .10, .50), (0, -.6, 0), acero); pieza('hoja', (.06, 2.3, .22), (0, -2.95, 0), acero, .03)
    return P


def cortes_cuerpo(AJ,fin):
    cortes={int(x) for a in AJ if a[0]=='cortes' for x in a[1:]}
    if any(not 0<=k<=fin for k in cortes):raise ValueError('cortes fuera del guion')
    cortes.update(c for a in AJ if a[0]=='toma' for c in (int(a[1]),int(a[2])+1) if 0<c<=fin)
    return tuple(sorted(cortes))

def pulso_cuerpo(AJ):
    ch=next((list(map(int,a[1:])) for a in AJ if a[0]=='chop'),[1])
    if not (1<=len(ch)<=2) or (ch!=[0] and min(ch)<1):
        raise ValueError('chop admite 0 solo o uno o dos enteros positivos.')
    return ch

def opciones_actor(AJ,l):
    """Opciones de actuación compartidas por la escena y el exportador R6."""
    so=1.
    for a in AJ:
        if a[:2]==['muneco',l]:
            so=float(a[a.index('soltura')+1]) if 'soltura' in a else 1.
    suelo=next((float(a[1]) for a in AJ if a[0]=='apoyo'),None)
    linea=next((a[2:] for a in AJ if a[:2]==['zancada',l]),None)
    if linea is not None:
        if not 1<=len(linea)<=2 or suelo is None:raise ValueError('zancada requiere letra, rumbo, peso opcional y @ apoyo z')
        linea=float(linea[0]),float(linea[1]) if len(linea)==2 else .9
        if not 0<=linea[1]<=1:raise ValueError('peso fuera de 0..1')
    if not math.isfinite(so) or (suelo is not None and not math.isfinite(suelo)) or (linea and not math.isfinite(linea[0])):
        raise ValueError('Los parámetros de actuación deben ser finitos.')
    return dict(soltura=so,suelo=suelo,linea=linea)

def main(guion, salida, tex):
    main.imp = {}
    AJ, poses = separa(open(guion, encoding='utf-8-sig').read()); uno = lambda k, d: next((a[1:] for a in AJ if a[0] == k), d)
    T = lee(poses); fin = int(uno('fin', [max(f for K in T.values() for f in K)])[0]); w, h = map(int, uno('tamano', [1280, 720])); cortes=cortes_cuerpo(AJ,fin)
    CORTES.clear(); CORTES.update(cortes); [ulti_fx.color(a[1]) for a in AJ if a[0] == 'color']; esc = limpia(); esc.frame_start, esc.frame_end = 0, fin; esc.render.resolution_x, esc.render.resolution_y = w, h; FR = range(fin + 1)
    M, GUA = {}, {}; ch = pulso_cuerpo(AJ); PASO = saltos(T, fin, cortes, ch[0], ch[-1]); RITMO = saltos(T, fin, cortes, max(2, ch[0]), max(3, ch[-1])); flu = ch[0] == 0      # RITMO: cada cuánto se desgarra una pieza (uno sí, uno no: si fuera en todos los cuadros sería una mancha)
    for l in sorted({q for q, _ in T if q != 'C'}):                 # muñecos
        nom, li, to = COLORES.get(l, COLORES['B'])
        for a in AJ:
            if a[0] == 'muneco' and a[1] == l:
                nom = a[2]; v = lambda k, d: tuple(map(float, a[a.index(k) + 1:a.index(k) + 4])) if k in a else d
                li, to = v('limbo', li), v('torso', to)
        M[l]=Muneco(l,nom,T,tex,li,to,fin,cortes,paso=PASO,fluido=flu,**opciones_actor(AJ,l))
        for a in AJ:
            if a[0] == 'muneco' and a[1] == l:
                co = lambda k: tuple(map(float, a[a.index(k) + 1:a.index(k) + 4]))
                if 'piernas' in a: [o.data.materials.__setitem__(0, mat_plastico(nom + '_piernas', co('piernas'))) for o in M[l].O[4:6]]
                if 'guantes' in a: [o.data.materials.__setitem__(0, mat_plastico(nom + '_brazos', li, punta=(co('guantes'), min(v.co.z for v in o.data.vertices) + .62))) for o in M[l].O[2:4]]; GUA[l] = (mat_plastico(nom + '_solo_guante', co('guantes')), mat_plastico(nom + '_solo_brazo', li))
    for c, d in (('r', [0.]), ('f', [40.])): T.setdefault(('C', c), {0: ('', d, 's')})
    MUN = {k: v for m in M.values() for k, v in m.W.items()}; LISO = {k: v for m in M.values() for k, v in m.Wr.items()}; fija = lambda l, i, f: LISO[l, i, min(max(int(f), 0), fin)][1] + LISO[l, i, min(max(int(f), 0), fin)][0] @ np.array([0, 0, -1. if i > 1 else 0.])      # la cámara y las estelas siguen el movimiento fluido, no el salto
    # Al cortar sólo la óptica no se pierde el impulso de la actuación.
    cc = {int(x) for a in AJ if a[0] == 'cortes_camara' for x in a[1:]}
    if any(not 0<k<=fin for k in cc): raise ValueError('cortes_camara fuera del guion')
    CORTES.update(cc)
    for k in sorted(cc):
        for canal in 'pqfr':
            J=T['C',canal]
            if k not in J:
                if canal in 'pq':raise ValueError(f'Falta {canal} de cámara al cortar en {k}')
                continue
            prev=max((x for x in J if x<k),default=None)
            if prev is not None:J[prev]=(*J[prev][:2],'c')
    cam, CAM = camara(T, fin, temblor(pares(uno('sacudon', []))), vertical=h, pulso=float(uno('pulso', [1])[0]), tomas=desgarre.tomas([a[1:] for a in AJ if a[0] == 'toma'], fija, fin))
    CORTES.difference_update(cc-set(cortes))
    pi_ = piso(); s_ = [float(x) for x in uno('sol', [-.45, -.55, .70, 2.3])]; su = sol(s_[:3], s_[3]); cie = cielo(); cl = uno('cielo', ['dia'])[0]
    for k, v in CLIMAS[cl].items(): cie[k].outputs[0].default_value = v
    TODO = [o for m in M.values() for o in m.O]
    for a in AJ:
        if a[0] == 'bufanda': TODO += bufanda(M[a[1]], fin, cortes=cortes)
        if a[0] == 'arma': TODO += arma(M[a[1]], a[2])
        if a[0] == 'cara':
            mc = mat_carta('Caras', tex + '/caras.png', 4, 3); m = M[a[1]]; m.cara.data.materials[0] = mc; clave(m.cara, '["cel"]', pares(a[2:]))
    if cl == 'noche':
        su.data.energy *= .15
        for o in TODO + [pi_]: o['noche'] = .85
        pi_['hori'] = .3
    def pose(l, i, f): return MUN[l, i, min(max(int(f), 0), fin)]
    def punta(l, i, f): R, C = pose(l, i, f); return tuple(C + R @ np.array([0, 0, -1. if i > 1 else 0.]))
    def lugar(t, f): return tuple(map(float, t.split(','))) if ',' in t else punta(t[0], int(t[1]), f)
    def rumbo(t, f):                                                # hacia dónde iba la pieza al pegar: para ahí salen la onda y las chispas
        if ',' in t: return (0, 0, 1)
        v = np.array(punta(t[0], int(t[1]), f)) - np.array(punta(t[0], int(t[1]), f - 2)); n = np.linalg.norm(v); return tuple(v / n) if n > .05 else (0, 0, 1)
    E = FX(CAM, cam, tex, w, h, fin, pose); oculta = {}
    g = dict(CAM=CAM, cam=cam, TEX=tex, MUN=MUN, FR=FR); ROCAS = []; E.oscuro = float(uno('humo', [0])[0]); LUG = []
    for a in AJ:
        if a[0] == 'fondo': lu_ = fondos.arma_fondo(a[1], a[2:], E, cie, pi_, fin); LUG += lu_.O; pi_.hide_render = lu_.sin_piso
    for a in AJ:
        if a[0] == 'desgarre':
            k = lambda n, d: float(a[a.index(n) + 1]) if n in a else d; sin = tuple(int(x) for x in a[a.index('sin') + 1:]) if 'sin' in a else ()
            # Usar piezas concretas y exposición exacta cuando importan los arcos.
            # Los cuadros de impacto quedan sin tiras, incluso las rezagadas.
            sin=set(sin)|{int(x[2]) for x in AJ if x[:2]==['fx','impacto']}
            cuando=None
            if 'en' in a:
                cuando=set()
                for v in a[a.index('en')+1:]:
                    if not v.isdigit(): break
                    cuando.add(int(v))
                if not cuando:raise ValueError('Faltan cuadros tras en')
            for l in M:
                partes={i for i in range(6) if l+str(i) in a[1:]}
                if l not in a[1:] and not partes:continue
                TODO+=desgarre.desgarra(E,MUN,l,M[l].O,GUA.get(l),FR,tuple(sorted(cc|set(cortes))),k('fuerza',1.4),k('desde',1.),sin,RITMO if cuando is None else None,None if l in a[1:] else partes,cuando,'limpio' not in a)
        if a[0] == 'smear':
            sin = tuple(int(x) for x in a[a.index('sin') + 1:]) if 'sin' in a else ()
            sin=set(sin)|{int(x[2]) for x in AJ if x[:2]==['fx','impacto']}
            for l in (a[1:a.index('sin')] if 'sin' in a else a[1:]): TODO += E.barrido(MUN, l, M[l].O, FR, tuple(sorted(cc|set(cortes))), sin=sin)[0]
        if a[0] != 'fx': continue
        t, r = a[1], a[2:]; n = [float(x) for x in r[2:] if ':' not in x] if t in ('golpe', 'toque', 'onda', 'polvo', 'chispas') else []
        if t == 'golpe': f = int(r[0]); E.golpe(f, lugar(r[1], f), *(n[:1] or [4.]), pal=(n + [4, 9])[1] if len(n) > 1 else 9., eje=rumbo(r[1], f))
        elif t == 'toque': f = int(r[0]); E.toque(f, lugar(r[1], f), *(n[:1] or [3.]), k=f, pal=n[1] if len(n) > 1 else 9.)
        elif t == 'onda': f = int(r[0]); E.onda(f, lugar(r[1], f), rumbo(r[1], f), *(n[:1] or [3.]))
        elif t == 'polvo': f = int(r[0]); p = lugar(r[1], f); E.polvo(f, (p[0], p[1], 0), *(n[:1] or [1.6]))
        elif t == 'chispas': f = int(r[0]); E.cubitos(int((n or [12])[0]), f, min(f + 16, fin), lugar(r[1], f), tuple(np.array(rumbo(r[1], f)) * 9), (255, 190, 50), .07, 22., f, (1, 0), 1.5)
        elif t == 'estela': l, i = r[0][0], int(r[0][1]); E.estela(lambda f, l=l, i=i: tuple(fija(l, i, f)), int(r[1]), int(r[2]), *(map(float, r[3:4])), pal=float(r[4]) if len(r) > 4 else 4.)
        elif t == 'destello': c = [float(x) for x in r[1:] if ':' not in x] or [255, 255, 255]; E.resalta(M[r[0]].O, {f: (v, *c) for f, v in pares(r[1:]).items()})
        elif t == 'impacto':
            f = int(r[0]); c = [int(x) for x in r[1:]]; E.fondo(f, f, tuple(c[:3])); oculta[f] = 1.; oculta.setdefault(f + 1, 0.)
            for o in TODO:                                          # los muñecos quedan en un solo color plano
                for i, k in enumerate(('res', 'rr', 'rg', 'rb')): o[k] = float(o.get(k, 0.))
            IMP = getattr(main, 'imp', {}); IMP[f] = c[3:6]; main.imp = IMP
        elif t == 'aura': l, i = r[0][0], int(r[0][1]); K = pares(r[1:]); aura(g, M[l], i, 'D' if i == 2 else 'I', K, pal=float(([x for x in r[1:] if ':' not in x] or [9])[0]))
        else: ulti_fx.extra(t, r, E, M, pose, punta, lugar, pares, ROCAS)
    DF = {}
    for a in AJ:
        if a[0] == 'exagera': [DF.setdefault((a[1], i), {}).update(K) for i, K in desgarre.exagera(T, a[1], float((a[2:] or [1.3])[0])).items()]
    for a in AJ:
        if a[0] == 'deforma':
            K = desgarre.pares2(a[2:]); q = DF.setdefault((a[1][0], int(a[1][1])), {}); [q.pop(f) for f in list(q) if min(K) <= f <= max(K)]; q.update(K)
    for (l, i), K in DF.items(): desgarre.deforma(M[l].O[i], MUN, l, i, K, fin, PASO, flu)
    for a in AJ:
        if a[0] == 'ambiente': ulti_fx.ambiente(a[1:], E, su, cie, TODO + ROCAS + LUG, pi_)
    if getattr(main, 'imp', None):
        [clave(o, 'hide_render', {0: 0., **{k: v for k, v in oculta.items()}}) for o in ([] if pi_.hide_render else [pi_]) + LUG if 'propio' not in o]; fs = sorted(main.imp); K = {0: (0., 0, 0, 0)}
        for f in fs:
            K[f] = (1., *main.imp[f])
            if f + 1 not in main.imp: K[f + 1] = (0., 0, 0, 0)
        for o in TODO:
            if not (o.animation_data and o.animation_data.action and any(c.data_path == '["res"]' for c in curvas(o))): E.resalta([o], K)
    if any(a[0]=='pincel' for a in AJ):
        import pincel
        pincel.dibuja(AJ,E,M,esc,cc|set(cortes),fin)
    import trayecto
    trayecto.resuelve(AJ,M,esc,cc|set(cortes),flu)
    boceto=uno('boceto', ['todo'])[0]
    if boceto not in ('todo','torsos','pies','cabezas'): raise ValueError('boceto: torsos, pies, cabezas o todo')
    if boceto!='todo':
        visibles={'torsos':{0},'pies':{0,4,5},'cabezas':{0,1,4,5}}[boceto]
        for m in M.values():
            for i,o in enumerate(m.O):o.hide_render = i not in visibles
            m.cara.hide_render = 1 not in visibles
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(salida), compress=True); print('listo', salida, 'objetos', len(bpy.data.objects), 'cuadros', fin + 1)
    return M


if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    aqui = os.path.dirname(os.path.abspath(__file__)); tex = os.path.abspath(sys.argv[3] if len(sys.argv) > 3 else os.path.join(aqui, 'tex'))
    if not os.path.exists(tex + '/caras.png'):
        import subprocess; os.makedirs(tex, exist_ok=True); print('generando texturas en', tex); subprocess.run([sys.executable, os.path.join(aqui, 'texturas.py'), tex], check=True)
    main(sys.argv[1], sys.argv[2], tex)
