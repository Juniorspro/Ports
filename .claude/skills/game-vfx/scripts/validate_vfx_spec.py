#!/usr/bin/env python3
"""Valida una ficha de efecto (references/vfx-spec.example.json): fases y capas sin repetir, tiempos positivos y en orden,
presupuestos finitos, total de partículas y dibujos dentro del presupuesto, difuminado acotado y movimiento reducido
cubierto. Es un control del diseño, no una medición de rendimiento."""
import json, math, sys

def validar(f):
    e = []; s = json.load(open(f))
    fases = s.get('fases') or []; capas = s.get('capas') or []; pres = s.get('presupuesto') or {}
    ids = [x.get('id') for x in fases]
    if len(set(ids)) != len(ids): e.append('fases repetidas')
    for x in fases:
        a, b = x.get('desde_s'), x.get('hasta_s')
        if not isinstance(a, (int, float)) or not isinstance(b, (int, float)) or a < 0 or b <= a: e.append(f"fase {x.get('id')}: tiempos inválidos")
    if s.get('duracion_s', 0) <= 0: e.append('duración no positiva')
    elif fases and max(x.get('hasta_s', 0) for x in fases) > s['duracion_s'] + 1e-6: e.append('una fase pasa la duración')
    cid = [x.get('id') for x in capas]
    if len(set(cid)) != len(cid): e.append('capas repetidas')
    for x in capas:
        if x.get('fase') not in ids: e.append(f"capa {x.get('id')}: fase desconocida")
    if sum(1 for x in capas if x.get('principal')) != 1: e.append('tiene que haber exactamente una capa principal')
    for k in ('particulas_max', 'dibujos_max', 'ms_max'):
        v = pres.get(k)
        if not isinstance(v, (int, float)) or not math.isfinite(v) or v <= 0: e.append(f'presupuesto {k} inválido')
    if sum(x.get('particulas', 0) for x in capas) > pres.get('particulas_max', 0): e.append('las partículas pasan el presupuesto')
    if sum(x.get('dibujos', 1) for x in capas) > pres.get('dibujos_max', 0): e.append('los dibujos pasan el presupuesto')
    if pres.get('difuminado_max_px', 0) > 20: e.append('difuminado mayor a 20 px sin medir')
    if not s.get('movimiento_reducido'): e.append('falta el movimiento reducido')
    if not s.get('calidad_baja'): e.append('falta la calidad baja')
    return e

if __name__ == '__main__':
    errs = validar(sys.argv[1])
    print('ok' if not errs else '\n'.join('✗ ' + x for x in errs)); sys.exit(1 if errs else 0)
