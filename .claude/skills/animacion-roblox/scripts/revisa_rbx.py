"""revisa_rbx.py archivo.rbxl|.rbxm|.rbxlx|.rbxmx [carpeta] : lista los scripts de un archivo de Roblox SIN ejecutarlos y marca lo raro (lección 41).
Con «carpeta», además guarda cada script como texto para leerlo. Correr con: python -I revisa_rbx.py …   (hace falta lz4 y zstandard)"""
import sys, struct, re, os
def partes(b):  # el formato binario: tipos (INST), propiedades (PROP) y quién cuelga de quién (PRNT)
    import lz4.block, zstandard
    i = 32
    while i + 16 <= len(b):
        n = b[i:i + 4]; c, u = struct.unpack('<II', b[i + 4:i + 12]); i += 16
        if c == 0: d = b[i:i + u]; i += u
        else:
            z = b[i:i + c]; i += c
            d = zstandard.ZstdDecompressor().decompress(z, max_output_size=u) if z[:4] == b'\x28\xb5\x2f\xfd' else lz4.block.decompress(z, uncompressed_size=u)
        yield n.rstrip(b'\0').decode('latin1'), d
        if n.startswith(b'END'): return
def texto(d, i): n = struct.unpack('<I', d[i:i + 4])[0]; return d[i + 4:i + 4 + n], i + 4 + n
def refs(d, i, n):  # enteros mezclados por byte, en zigzag y acumulados
    o = []; a = 0
    for k in range(n): v = (d[i + k] << 24) | (d[i + n + k] << 16) | (d[i + 2 * n + k] << 8) | d[i + 3 * n + k]; a += (v >> 1) ^ -(v & 1); o.append(a)
    return o, i + 4 * n
def binario(b):
    T = {}; O = {}; pa = {}
    for n, d in partes(b):
        if n == 'INST':
            t = struct.unpack('<I', d[:4])[0]; c, i = texto(d, 4); i += 1; m = struct.unpack('<I', d[i:i + 4])[0]; r, _ = refs(d, i + 4, m); T[t] = r
            for x in r: O[x] = {'clase': c.decode('latin1')}
        elif n == 'PROP':
            t = struct.unpack('<I', d[:4])[0]; p, i = texto(d, 4); p = p.decode('latin1'); tipo = d[i]; i += 1
            if tipo == 1 and p in ('Name', 'Source'):
                for x in T.get(t, []): v, i = texto(d, i); O[x][p] = v.decode('utf8', 'replace')
        elif n == 'PRNT':
            m = struct.unpack('<I', d[1:5])[0]; h, i = refs(d, 5, m); q, _ = refs(d, i, m); pa.update(zip(h, q))
    return O, pa
def equis(b):
    import xml.etree.ElementTree as E; O = {}; pa = {}
    def va(e, p):
        for it in e.findall('Item'):
            k = len(O); O[k] = {'clase': it.get('class')}; pa[k] = p; pr = it.find('Properties')
            for q in (pr if pr is not None else []):
                if q.get('name') in ('Name', 'Source'): O[k][q.get('name')] = q.text or ''
            va(it, k)
    va(E.fromstring(b), -1); return O, pa
RARO = [('getfenv/setfenv', r'\b[gs]etfenv\b'), ('loadstring', r'\bloadstring\b'), ('require con número', r'\brequire\s*\(\s*\d{5,}'), ('pide páginas de afuera', r'HttpService|HttpGet|GetAsync\s*\(\s*["\']http'), ('ofrece compras', r'Prompt\w*Purchase'), ('teletransporta', r'TeleportService')]
SIN_SCRIPTS = {'VideoService', 'Lighting', 'SoundService', 'Teams', 'MaterialService', 'TextChatService', 'Chat', 'InsertService', 'JointsService', 'TestService', 'LocalizationService'}
def mira(nom, src, camino):
    a = [t for t, r in RARO if re.search(r, src)]
    if re.fullmatch(r'(?=.*\d)(?=.*[a-z])(?=.*[A-Z])\w{16,}', nom): a.append('nombre al azar')
    if any(p in SIN_SCRIPTS for p in camino[:-1]): a.append('está en un lugar donde no van scripts')
    if src:
        L = src.split('\n')
        if max(map(len, L)) > 2500 and len(src) / len(L) > 400: a.append('código apretado o escondido')
        if len(re.findall(r'\\x?\d{2,3}', src)) > len(src) / 25: a.append('texto cifrado')
    return a
if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    b = open(sys.argv[1], 'rb').read(); O, pa = binario(b) if b[:8] == b'<roblox!' else equis(b); S = 0; malos = 0
    for k, o in O.items():
        if 'Script' not in o['clase'] or 'Source' not in o: continue
        c = [o.get('Name', '?')]; p = pa.get(k, -1); v = 0
        while p in O and v < 60: c.insert(0, O[p].get('Name') or O[p]['clase']); p = pa.get(p, -1); v += 1
        a = mira(o.get('Name', ''), o['Source'], c); S += 1; malos += len(a) > 1; print(('¡OJO!  ' if len(a) > 1 else 'mirar  ' if a else 'bien   ') + f"{o['clase']:13} {len(o['Source']):7} letras  {'/'.join(c)}" + ('   ← ' + ', '.join(a) if a else ''))
        if len(sys.argv) > 2: os.makedirs(sys.argv[2], exist_ok=True); open(os.path.join(sys.argv[2], f"{S:03}_{re.sub(r'[^A-Za-z0-9_-]', '_', o.get('Name', 'x'))[:40]}.txt"), 'w', encoding='utf8').write(o['Source'])
    print(f'{len(O)} objetos, {S} scripts, {malos} sospechosos. No se ejecutó nada. «bien» no es una garantía: leelos igual antes de publicar.')
