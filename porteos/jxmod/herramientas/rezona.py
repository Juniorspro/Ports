"""Cliente mínimo de Rezona Lab (la misma API que el CLI `rezona`): generar imágenes, modelos 3D, audio y sprites
en un proyecto y bajar los resultados. La clave vive en ~/.rezona/credentials.json (0600) y nunca se imprime.
uso: python3 herramientas/rezona.py saldo | proyecto NOMBRE | lote PEDIDOS.json CARPETA"""
import json, os, sys, time, urllib.request, urllib.error

def cred():
    c = json.load(open(os.path.expanduser('~/.rezona/credentials.json')))
    return c['token'], c.get('baseUrl', 'https://lab.rezona.ai/game/pgcserver').rstrip('/')

def pedir(metodo, ruta, cuerpo=None, timeout=60):
    tok, base = cred()
    req = urllib.request.Request(base + ruta, data=None if cuerpo is None else json.dumps(cuerpo).encode(), method=metodo,
                                 headers={'Authorization': 'Bearer ' + tok, **({} if cuerpo is None else {'Content-Type': 'application/json'})})
    try:
        r = urllib.request.urlopen(req, timeout=timeout); t = r.read()
    except urllib.error.HTTPError as e:
        t = e.read(); raise SystemExit(f'HTTP {e.code} {ruta}: {t[:300].decode(errors="replace")}')
    return json.loads(t) if t else None

def bajar(proyecto, ruta, destino):
    tok, base = cred(); ruta = ruta[len('assets/'):] if ruta.startswith('assets/') else ruta; url = f'{base}/api/projects/{urllib.request.quote(proyecto)}/files/assets/' + '/'.join(urllib.request.quote(p) for p in ruta.split('/'))
    r = urllib.request.urlopen(urllib.request.Request(url, headers={'Authorization': 'Bearer ' + tok}), timeout=300)
    os.makedirs(os.path.dirname(destino) or '.', exist_ok=True); open(destino, 'wb').write(r.read())

def proyecto(nombre):
    ps = pedir('GET', '/api/projects'); lst = (ps or {}).get('data') or ps
    if isinstance(lst, dict): lst = lst.get('items') or lst.get('projects') or []
    for p in lst or []:
        if p.get('name') == nombre: return p.get('id') or p.get('project_id') or p.get('slug')
    p = pedir('POST', '/api/projects', {'name': nombre}); d = p.get('data') or p
    return d.get('id') or d.get('project_id') or d.get('slug')

def mandar(proy, p):
    try:
        r = pedir('POST', f'/api/projects/{urllib.request.quote(proy)}/generations', {'type': p['tipo'], 'output_path': f"assets/jx/{p['nombre']}.{p['ext']}", p['tipo']: p['params']})
    except SystemExit as e:
        if '429' in str(e): return None
        print('rechazado', p['nombre'], str(e)[:200], flush=True); return False
    d = r.get('data') or r; return d.get('task_id'), d.get('output_path')

def lote(pedidos, carpeta, proy, limite=560, en_vuelo=10):
    """cola: hasta `en_vuelo` generaciones a la vez; guarda el avance en carpeta/tareas.json (se reanuda con el mismo comando)"""
    os.makedirs(carpeta, exist_ok=True); est = os.path.join(carpeta, 'tareas.json')
    tareas = json.load(open(est))['tareas'] if os.path.exists(est) else {}
    hecho = lambda p: os.path.exists(os.path.join(carpeta, f"{p['nombre']}.{p['ext']}"))
    mandados = {v[0]['nombre'] for v in tareas.values()}
    cola = [p for p in pedidos if not hecho(p) and p['nombre'] not in mandados]
    pend = {t: v for t, v in tareas.items() if not hecho(v[0])}; fin = time.time() + limite
    while (cola or pend) and time.time() < fin:
        while cola and len(pend) < en_vuelo:
            r = mandar(proy, cola[0])
            if r is None: break
            p = cola.pop(0)
            if r: pend[r[0]] = (p, r[1]); tareas[r[0]] = (p, r[1]); json.dump({'proyecto': proy, 'tareas': tareas}, open(est, 'w'))
        time.sleep(6)
        if not pend: continue
        r = pedir('POST', '/api/generations/status', {'task_ids': list(pend)}); d = r.get('data')
        for it in (d.get('items') if isinstance(d, dict) else d) or []:
            tid = it.get('task_id'); st = it.get('status')
            if tid not in pend: continue
            p, ruta = pend[tid]
            if st in ('succeeded', 'success', 'completed', 'ready', 'done'):
                dst = os.path.join(carpeta, f"{p['nombre']}.{p['ext']}")
                try: bajar(proy, it.get('output_path') or ruta, dst); print('listo', p['nombre'], flush=True)
                except Exception as e: print('error al bajar', p['nombre'], e, flush=True)
                del pend[tid]
            elif st in ('failed', 'error', 'canceled', 'cancelled'):
                print('falló', p['nombre'], str(it.get('error') or it.get('message'))[:200], flush=True); del pend[tid]
    print('quedan', len(cola) + len(pend), flush=True)

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'saldo': print(json.dumps(pedir('GET', '/api/credits/pat-balance'))[:400])
    elif a[0] == 'proyecto': print(proyecto(a[1]))
    elif a[0] == 'lote': lote(json.load(open(a[1])), a[2], str(proyecto(a[3] if len(a) > 3 else 'jxmod-lobby')))
    elif a[0] == 'estado': print(json.dumps(pedir('POST', '/api/generations/status', {'task_ids': a[1:]}))[:1500])
