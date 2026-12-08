# Arma «JXM Armas»: el pack propio de las armas de fuego del juego nativo, sacado de M9K (Workshop: Specialties
# 144982052, Assault Rifles 128089118, Small Arms 128093075, Heavy Weapons 128091208) con sólo lo que usan las 7 armas
# (su Lua, la base bobs_gun_base, los modelos v_/w_, las texturas que usan —achicadas, sin mapas de relieve— y los sonidos
# de sus guiones), con nuestra pintura ($color2 por arma en los materiales del arma, no en los de las manos) y la categoría
# «JXMod». Sale una carpeta y su .gma (los dos fuera del repo: ripped/, rip: Workshop M9K).
# uso: python3 -I armas_jxm.py CARPETA_DE_LOS_GMA SALIDA_CARPETA SALIDA.gma [lado_max_v=512] [lado_max_w=256]
import sys, os, re, struct, zlib, time, shutil

gmas, sal, sal_gma = sys.argv[1], sys.argv[2], sys.argv[3]
LADO_V = int(sys.argv[4]) if len(sys.argv) > 4 else 512
LADO_W = int(sys.argv[5]) if len(sys.argv) > 5 else 256
PACKS = ['144982052', '128089118', '128093075', '128091208']
# clase → pintura ($color2: multiplica la textura) — la de JXMod: grafito, arena, nogal oscuro, oliva, gris ártico
ARMAS = {
    'm9k_m92beretta': (0.78, 0.82, 0.92), 'm9k_coltpython': (0.92, 0.86, 0.74), 'm9k_mp7': (0.95, 0.88, 0.70),
    'm9k_ak47': (0.86, 0.76, 0.66), 'm9k_remington870': (0.80, 0.86, 0.70), 'm9k_intervention': (0.92, 0.94, 0.96),
    'm9k_rpg7': (0.78, 0.86, 0.72),
}
BASES = ['bobs_gun_base', 'bobs_scoped_base', 'bobs_shotty_base']

def leer(p):
    d = open(p, 'rb').read(); i = 4 + 1 + 8 + 8
    while d[i] != 0: i = d.index(b'\0', i) + 1
    i += 1
    def cs():
        nonlocal i; j = d.index(b'\0', i); s = d[i:j].decode('latin1'); i = j + 1; return s
    cs(); cs(); cs(); i += 4
    fs = []
    while True:
        n = struct.unpack_from('<I', d, i)[0]; i += 4
        if n == 0: break
        nom = cs(); sz = struct.unpack_from('<q', d, i)[0]; i += 8 + 4; fs.append((nom, sz))
    off = i; out = {}
    for nom, sz in fs: out.setdefault(nom.lower(), d[off:off + sz]); off += sz
    return out

todo = {}
for p in PACKS:
    for k, v in leer(os.path.join(gmas, p + '.gma')).items(): todo.setdefault(k, v)
salida = {}
def poner(k, v): salida[k.lower().replace('\\', '/')] = v
def txt(b): return b.decode('latin1')

# ---- Lua: las bases, las 7 armas (con nuestra categoría), los efectos y los guiones de sonido / convars de M9K ----
lua_armas = {}
for k, v in todo.items():
    m = re.match(r'lua/weapons/([^/.]+)(?:\.lua|/.*)$', k)
    if m and m.group(1) == 'bobs_scoped_base' and k.endswith('shared.lua'):
        # (las miras como Warzone: el juego dibuja el aumento dentro del lente —una segunda vista— y el arma se sigue viendo;
        # acá se saca el acercamiento de toda la pantalla, que no se esconda el arma y el dibujo negro de la mira de M9K)
        t = txt(v).replace('self.Owner:SetFOV( 75/self.Secondary.ScopeZoom, 0.15 )', 'self.Owner:SetFOV( 0, 0.15 )').replace('self.Owner:DrawViewModel(false)', 'self.Owner:DrawViewModel(true)')
        t = t.replace('function SWEP:DrawHUD()', 'function SWEP:DrawHUD() do return end', 1); v = t.encode('latin1')
    if m and (m.group(1) in ARMAS or m.group(1) in BASES):
        if m.group(1) in ARMAS:
            t = txt(v); t = re.sub(r'(SWEP\.Category\s*=\s*)"[^"]*"', r'\1"JXMod"', t); v = t.encode('latin1'); lua_armas[m.group(1)] = lua_armas.get(m.group(1), '') + t
        poner(k, v)
    elif k.startswith('lua/autorun/') or k.startswith('lua/effects/'): poner(k, v)
# (las entidades que crean: el cohete del RPG y las cajas de munición que pueden caer)
ents = set(re.findall(r'ents\.Create\(\s*["\']([^"\']+)["\']', ''.join(lua_armas.values()))) | set(re.findall(r'Primary\.Round\s*=\s*\(?\s*"([^"]+)"', ''.join(lua_armas.values())))
for k, v in todo.items():
    m = re.match(r'lua/entities/([^/]+)/', k)
    if m and (m.group(1) in ents): poner(k, v)
print('entidades:', sorted(ents))

# ---- modelos: v_/w_ de cada arma y los que nombre el Lua de sus entidades ----
mdls = set()
for c, t in lua_armas.items():
    for r in re.findall(r'"(models/[^"]+\.mdl)"', t, re.I): mdls.add(r.lower())
for k in list(salida):
    if k.startswith('lua/entities/'):
        for r in re.findall(r'"(models/[^"]+\.mdl)"', txt(salida[k]), re.I): mdls.add(r.lower())
mdls = {m for m in mdls if m in todo}
print('modelos:', len(mdls))

def mdl_texturas(b):
    I = lambda o: struct.unpack_from('<i', b, o)[0]
    cad = lambda o: b[o:b.index(b'\0', o)].decode('latin1')
    nt, ti, nc, ci = I(204), I(208), I(212), I(216)
    texs = [cad(ti + k * 64 + I(ti + k * 64)) for k in range(nt)]
    dirs = [cad(I(ci + k * 4)) for k in range(nc)]
    return texs, dirs

def vtf_achicar(b, lado):
    if b[:4] != b'VTF\0': return b
    vm, hs, w, h = struct.unpack_from('<I', b, 8)[0], struct.unpack_from('<I', b, 12)[0], struct.unpack_from('<H', b, 16)[0], struct.unpack_from('<H', b, 18)[0]
    frames = struct.unpack_from('<H', b, 24)[0]; fmt = struct.unpack_from('<i', b, 52)[0]; nmip = b[56]
    lfmt = struct.unpack_from('<i', b, 57)[0]; lw, lhh = b[61], b[62]
    bpb = {13: 8, 20: 8, 14: 16, 15: 16}.get(fmt); bpp = {0: 4, 12: 4, 16: 4, 2: 3, 3: 3, 4: 2, 17: 2, 19: 2, 5: 1, 8: 1, 6: 2, 22: 2}.get(fmt)
    if (bpb is None and bpp is None) or max(w, h) <= lado or nmip < 2: return b
    def tam(mw, mh):
        mw, mh = max(1, mw), max(1, mh)
        return ((mw + 3) // 4) * ((mh + 3) // 4) * bpb if bpb else mw * mh * bpp
    # (dónde empiezan los mapas en alta: 7.3+ con su tabla de recursos; antes, después de la miniatura)
    if vm >= 3:
        nres = struct.unpack_from('<I', b, 68)[0]; hi = None
        for k in range(nres):
            tag = b[80 + k * 8: 80 + k * 8 + 3]; off = struct.unpack_from('<I', b, 80 + k * 8 + 4)[0]
            if tag == b'\x30\x00\x00': hi = off
        if hi is None: return b
    else:
        hi = hs + (((lw + 3) // 4) * ((lhh + 3) // 4) * 8 if lfmt == 13 and lw else 0)
    total = sum(tam(w >> m, h >> m) * frames for m in range(nmip))
    if hi + total != len(b): return b
    quitar = 0
    while max(w >> quitar, h >> quitar) > lado and nmip - quitar > 1: quitar += 1
    keep = sum(tam(w >> m, h >> m) * frames for m in range(quitar, nmip))   # (de la más chica a la más grande: se quedan las primeras)
    nb = bytearray(b[:hi]) + b[hi:hi + keep]
    struct.pack_into('<H', nb, 16, max(1, w >> quitar)); struct.pack_into('<H', nb, 18, max(1, h >> quitar)); nb[56] = nmip - quitar
    return bytes(nb)

def vmt_limpio(t, tinte):
    # (sólo la textura de base: sin relieve, máscaras ni detalle —pesan y el motor no los necesita—; y la pintura)
    fuera = ('$bumpmap', '$normalmap', '$envmapmask', '$phongexponenttexture', '$detail', '$lightwarptexture', '$selfillummask', '$basetexture2')
    lin = [l for l in t.splitlines() if not any(l.strip().strip('"').lower().startswith(f) for f in fuera)]
    t = '\n'.join(lin)
    if tinte:
        t = re.sub(r'\s*"?\$color2"?\s+"[^"]*"', '', t)
        t = t.replace('{', '{\n\t"$color2" "[%.2f %.2f %.2f]"' % tinte, 1)
    return t

def textura_base(t):
    # (con o sin espacio entre la clave y el valor: «"$basetexture""models\..."» también)
    m = re.search(r'"?\$basetexture"?\s*"([^"]+)"', t, re.I) or re.search(r'"?\$basetexture"?\s+([^\s"]+)', t, re.I)
    return m.group(1).strip().lower().replace('\\', '/') if m else None

mats = 0
clase_de = {}
for c, t in lua_armas.items():
    for r in re.findall(r'"(models/[^"]+\.mdl)"', t, re.I): clase_de[r.lower()] = c
for m in sorted(mdls):
    b = todo[m]; poner(m, b)
    base = m[:-4]
    for ext in ('.vvd', '.dx90.vtx', '.phy'):
        if base + ext in todo: poner(base + ext, todo[base + ext])
    if base + '.dx90.vtx' not in todo and base + '.vtx' in todo: poner(base + '.vtx', todo[base + '.vtx'])
    texs, dirs = mdl_texturas(b)
    vista = '/v_' in m
    tinte = ARMAS.get(clase_de.get(m, ''), None)
    for tx in texs:
        for dd in dirs:
            k = ('materials/' + dd + tx + '.vmt').lower().replace('\\', '/').replace('//', '/')
            if k not in todo: continue
            t = txt(todo[k])
            mano = any(x in k for x in ('hand', 'arm', 'glove', 'sleeve', 'skin', 'phoenix'))
            poner(k, vmt_limpio(t, None if mano else tinte).encode('latin1')); mats += 1
            bt = textura_base(t)
            if bt:
                kv = 'materials/' + bt + ('' if bt.endswith('.vtf') else '.vtf')
                if kv in todo and kv not in salida: poner(kv, vtf_achicar(todo[kv], LADO_V if vista else LADO_W))
            break
print('materiales:', mats)

# ---- sonidos: los de los guiones que nombran las armas y las animaciones de sus modelos ----
guiones = {}
for k in salida:
    if k.startswith('lua/autorun/'):
        t = txt(salida[k])
        for bloque in re.findall(r'sound\.Add\s*\(\s*\{(.*?)\}\s*\)', t, re.S):
            n = re.search(r'name\s*=\s*"([^"]+)"', bloque)
            s = re.search(r'sound\s*=\s*(\{[^}]*\}|"[^"]+")', bloque)
            if n and s: guiones[n.group(1).lower()] = [x.lower().replace('\\', '/') for x in re.findall(r'"([^"]+)"', s.group(1))]
usados = set()
textos = ''.join(lua_armas.values()).lower() + ''.join(txt(todo[m]) for m in mdls).lower()
for n in guiones:
    if n in textos: usados.add(n)
sonidos = 0
for n in usados:
    for s in guiones[n]:
        k = 'sound/' + s.lstrip('*#@^)(<>!?')
        if k in todo and k not in salida: poner(k, todo[k]); sonidos += 1
print('guiones de sonido usados:', len(usados), '· archivos:', sonidos)

# ---- la carpeta y el .gma ----
if os.path.isdir(sal): shutil.rmtree(sal)
for k, v in salida.items():
    p = os.path.join(sal, k); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(v)
open(os.path.join(sal, 'addon.json'), 'w').write('{"title": "JXM Armas", "type": "weapon", "tags": ["fun"]}\n')
arch = sorted((k, v) for k, v in salida.items())
with open(sal_gma, 'wb') as o:
    o.write(b'GMAD' + bytes([3]) + struct.pack('<QQ', 0, int(time.time())) + b'\0')
    for s in ('JXM Armas', 'Las armas de fuego de JXMod (de M9K, uso personal)', 'JXMod'): o.write(s.encode('utf-8') + b'\0')
    o.write(struct.pack('<i', 1))
    for i, (k, v) in enumerate(arch, 1): o.write(struct.pack('<I', i) + k.encode('utf-8') + b'\0' + struct.pack('<qI', len(v), zlib.crc32(v)))
    o.write(struct.pack('<I', 0))
    for k, v in arch: o.write(v)
    o.write(struct.pack('<I', 0))
crudo = os.path.getsize(sal_gma); comp = len(zlib.compress(open(sal_gma, 'rb').read(), 9))
print('%d archivos · %.1f MB · comprimido %.1f MB' % (len(arch), crudo / 1048576, comp / 1048576))
por = {}
for k, v in arch: e = k.rsplit('.', 1)[-1]; por[e] = por.get(e, 0) + len(v)
print({e: round(t / 1048576, 2) for e, t in sorted(por.items(), key=lambda x: -x[1])})
