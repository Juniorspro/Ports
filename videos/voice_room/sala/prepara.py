"""Convierte los HTML de demostración de la sala (los del equipo) en copias controlables cuadro por cuadro.
uso: python -I prepara.py CARPETA_ZIP CARPETA_SALIDA     (las copias NO van al repo)"""
import sys, os, re
ANTES = """<script>(()=>{let t=0,s=7;window.__reloj=v=>{t=v};window.__semilla=n=>{s=n>>>0};performance.now=()=>t*1000;
Math.random=()=>{s=s+0x6D2B79F5|0;let q=Math.imul(s^s>>>15,1|s);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};window.requestAnimationFrame=()=>0})()</script>"""
DESPUES = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mando.js'), encoding='utf8').read()
ent, sal = sys.argv[1:3]; os.makedirs(sal, exist_ok=True)
for f in sorted(os.listdir(ent)):
    if not f.endswith('.html'): continue
    t = open(os.path.join(ent, f), encoding='utf8').read()
    assert t.count("</script><script>\n'use strict';") == 1 and t.count('  scene(){') + t.count('\n  scene(){') >= 1, f
    t = t.replace("</script><script>\n'use strict';", '</script>' + ANTES + "<script>\n'use strict';")
    t = re.sub(r"getContext\('2d',\s*\{[^}]*\}\)", "getContext('2d')", t)                 # con transparencia, para poner la interfaz sobre el 3D
    t = t.replace('  scene(){', '  scene(){if(window.__esc){eval(window.__esc);return}', 1)
    t = t.replace('</script></html>', '</script><script>' + DESPUES + '</script></html>'); assert DESPUES in t
    open(os.path.join(sal, f), 'w', encoding='utf8').write(t); print(f, 'listo')
