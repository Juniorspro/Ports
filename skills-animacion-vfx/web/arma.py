"""arma.py : rehace todo el sitio desde los archivos de la carpeta (pip install markdown opencv-python-headless).
Deja index, animaciones, efectos, guias y archivos .html, y leer/ con cada guía y lección como página."""
import os,re,json,html,shutil,posixpath as px; from urllib.parse import unquote,quote; import markdown,cv2
W=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(W); os.chdir(R); S='skills/animacion-vfx-roblox/'; AN=S+'animaciones/'
URL='https://juniorspro.github.io/Ports/skills-animacion-vfx/'; CODI=('.py','.luau','.txt','.json','.html','.mjs','.js','.sha256','.toml','.md','.rbxmx')
lee=lambda p: open(p,encoding='utf8').read(); e=html.escape; TAM={}
def tam(p):
    if p not in TAM:
        i=cv2.imread(p,-1); TAM[p]=None if i is None else (i.shape[1],i.shape[0])
    return TAM[p]
hojaweb=lambda p: 'leer/'+re.sub(r'\.md$','.html',p[7:]) # skills/x/y.md → leer/x/y.html
peso=lambda b: f'{b/1e6:.0f} MB' if b>=1e7 else f'{b/1e6:.1f} MB'.replace('.',',') if b>=1e6 else f'{b/1e3:.0f} KB'
slug=lambda t,s='-': re.sub(r'\s',s,re.sub(r'[^\w\s-]','',re.sub(r'<.*?>','',t).strip().lower()))
def md(t,origen,desde):
    """origen: carpeta del .md; desde: carpeta de la página que se escribe"""
    t=re.sub(r'<details>','<details markdown="1">',t); t=re.sub(r'(?<=[^\n])\n(?=(?:[-*] |\d+\. ))','\n\n',t) if 0 else t
    t=re.sub(r'^((?!\s*(?:[-*+]|\d+\.) |\s*\||\s*$|\s{2,}|```).+)\n(?=(?:[-*] |\d+\. ))',r'\1\n\n',t,flags=re.M) # GitHub acepta una lista pegada al párrafo; esta librería, no
    h=markdown.markdown(t,extensions=['tables','fenced_code','sane_lists','md_in_html','toc'],extension_configs={'toc':dict(slugify=slug)},tab_length=2)
    def link(m):
        a,v=m[1],html.unescape(m[2])
        if re.match(r'https?:|mailto:|data:',v): return m[0]+(' rel="noopener"' if a=='href' else '')
        if v.startswith('#'): return m[0]
        p,_,an=v.partition('#'); p=px.normpath(px.join(origen,unquote(p))); 
        if a=='href':
            if os.path.isdir(p): d='archivos.html#'+quote(p)+'/'
            elif p=='README.md': d='index.html'+('#'+an if an else '')
            elif p.endswith('.md') and p.startswith('skills/'): d=quote(hojaweb(p))+('#'+an if an else '')
            elif p.endswith(CODI): d='archivos.html#'+quote(p)
            else: d=quote(p)
            if not os.path.exists(p): print('  enlace roto en',origen,v)
            f,_,h_=d.partition('#'); return f'{a}="{e(px.relpath(f,desde or "."))}{"#"+h_ if h_ else ""}"'
        return f'src="{e(quote(px.relpath(p,desde or ".")))}" data-o="{e(p)}"'
    h=re.sub(r'(?<=\s)(href|src)="([^"]*)"',link,h)
    def img(m):
        o=html.unescape(re.search(r'data-o="([^"]*)"',m[0])[1]); w=tam(o); x=re.sub(r' data-o="[^"]*"','',m[0]); x=x.replace('<img ',f'<img loading="lazy" decoding="async"{f" width={chr(34)}{w[0]}{chr(34)} height={chr(34)}{w[1]}{chr(34)}" if w else ""} ')
        return f'<div class="desliza" tabindex="0" role="group" aria-label="Tira de cuadros, se desliza">{x}</div>' if w and w[0]/w[1]>1.55 and '/tiras/' in o else x
    h=re.sub(r'<img [^>]*data-o=[^>]*>',img,h); h=re.sub(r'<p>(<div class="desliza".*?</div>(?:\s*<div class="desliza".*?</div>)*)</p>',r'\1',h,flags=re.S)
    return re.sub(r'<table>(.*?)</table>',r'<div class="ancha" tabindex="0" role="group" aria-label="Tabla"><table>\1</table></div>',h,flags=re.S)
def tapa(t): # saca la ficha de arriba de un SKILL.md
    m=re.match(r'---\n(.*?)\n---\n',t,re.S); return (t[m.end():],m[1]) if m else (t,'')
MARCA='<svg viewBox="0 0 26 26" aria-hidden="true"><rect width="26" height="26" rx="6" fill="#2457D6"/><path d="M5 17.500h16M6.5 17.500v-3M11 17.500v-5M15.5 17.500v-3" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><circle cx="19" cy="9" r="3.4" fill="#F2563F"/></svg>'
NAV=[('animaciones.html','Animaciones'),('efectos.html','Efectos'),('guias.html','Guías'),('archivos.html','Archivos')]
def pagina(sale,titulo,desc,cuerpo,act='',js=('sitio',),pie=True):
    up='../'*sale.count('/'); os.makedirs(os.path.dirname(sale) or '.',exist_ok=True)
    nav=''.join(f'<a href="{up}{h}"{" aria-current=page" if h==act else ""}>{t}</a>' for h,t in NAV)
    open(sale,'w',encoding='utf8').write(f'''<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(titulo)}</title><meta name="description" content="{e(desc)}"><meta name="theme-color" content="#0E131F">
<meta property="og:type" content="website"><meta property="og:title" content="{e(titulo)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{URL}{'' if sale=='index.html' else quote(sale)}"><meta property="og:image" content="{URL}web/compartir.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{up}web/icono.svg"><link rel="preload" href="{up}web/archivo.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{up}web/estilo.css">
{''.join(f'<script type="module" src="{up}web/{j}.js"></script>' for j in js)}</head><body>
<a class="salta" href="#cuerpo">Ir al contenido</a><nav class="barra" aria-label="Principal"><a class="marca" href="{up}index.html" aria-label="Inicio">{MARCA}<span>Animación y VFX R6</span></a>{nav}</nav>
{cuerpo}
{f'<footer class="pie"><p>Las animaciones son originales y se pueden usar y cambiar. No hay personajes, música ni videos de otros. <a href="{up}index.html#clave">La clave de Roblox no está acá</a>: esta página es pública.</p></footer>' if pie else ''}</body></html>''')
open(W+'/icono.svg','w').write(MARCA.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))
# ─── datos de los grupos para la biblioteca
T=lee(AN+'README.md'); G={}; h2=h3=''; NUE={'Veloz':'veloz','Boxeo':'boxeo','Tranquilo':'tranquilo','Tridente':'tridente'}; F2={'Esperas':'esperas','Golpes':'golpes','Cuerpo de un juego':'juego','Semiultis':'semis','Ultis cinemáticas':'ultis'}
for l in T.split('\n'):
    if l.startswith('## '): h2=l[3:].strip(); h3=''
    elif l.startswith('### '): h3=l[4:].strip()
    if h2 not in F2 and h2!='Combos nuevos': continue
    f=F2.get(h2) or NUE.get(h3)
    if not f: continue
    n=re.match(r'(.+?) «',h3); k=f'{f}|{n[1].upper()}' if n and f in('semis','ultis') else f'{f}|{h3 or h2}'; g=G.setdefault(k,{}); g.setdefault('t',(f'{h3} · combos nuevos' if h2=='Combos nuevos' else h3 or h2).split(' «')[0])
    ruta=lambda v: px.normpath(px.join(AN,unquote(v)))
    if 'guion' not in g and (m:=re.search(r'\]\(((?:guiones/|\.\./scripts/blender/poses)[^)]+\.(?:txt|py|luau))\)',l)): g['guion']=ruta(m[1])
    if m:=re.search(r'!\[[^\]]*\]\((tiras/[^)]+)\)',l): g.setdefault('tira',ruta(m[1]))
    if 'nota' not in g and l and l[0] in '*' or (h2=='Combos nuevos' and 'nota' not in g and re.match(r'[A-ZÁÉÍÓÚ]',l)): g['nota']=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',re.sub(r'`([^`]+)`',r'\1',e(re.sub(r'\]\([^)]*\)','',l).replace('[',''))))
G.setdefault('esperas|Esperas',{}).setdefault('guion',S+'scripts/blender/poses_estilos.py'); G['juego|Marchas calculadas'].setdefault('guion',S+'scripts/blender/movidas.py')
C=json.load(open(W+'/clips.json',encoding='utf8')); C['grupos']=G; C.pop('notas',None); json.dump(C,open(W+'/clips.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
for c in C['clips']: assert f"{c['f']}|{c['g']}" in G,c
# ─── páginas de lectura
shutil.rmtree('leer',ignore_errors=True); tit=lambda t: re.sub(r'[`*]','',re.search(r'^# (.+)',t,re.M)[1]) if re.search(r'^# (.+)',t,re.M) else ''
ls=lambda d: [f'{d}/{x}' for x in sorted(os.listdir(d)) if x.endswith('.md')]; K='skills/'
SEC=[('Las 18 guías','Cortas y con números. Empezá por acá.',ls(S+'referencias')),('Las 61 lecciones','Para ir a fondo en un solo tema.',[S+'lecciones/README.md']+[x for x in ls(S+'lecciones') if 'README' not in x]),('La skill y la biblioteca','Lo que lee Claude, y las 292 animaciones tira por tira.',[S+'SKILL.md',AN+'README.md'])]
for n,d in (('vfx-golpes','Auras y golpes HD, y el taller para dibujarlos.'),('vfx-roblox','Efectos en malla por cuadro, climas, cielos y destrucción.'),('animador','Los doce principios para cualquier cosa que se mueva.'),('perfeccionista','Revisar antes de entregar.'),('decorador','Lugares con recorrido, foco y detalle.'),('game-vfx','Planificar un efecto con presupuesto.'),('super-animations','Motion graphics y video por código.')):
    L=[os.path.join(a,x) for a,_,F in sorted(os.walk(K+n)) for x in sorted(F) if x.endswith('.md')]; L.sort(key=lambda p:(not p.endswith('SKILL.md'),p)); SEC.append((n,d,L))
TODOS=[p for _,_,L in SEC for p in L]; falt={os.path.join(a,x) for a,_,F in os.walk('skills') for x in F if x.endswith('.md')}-set(TODOS); assert not falt,falt
TIT={}; SUB={}
for p in TODOS:
    t,fi=tapa(lee(p)); n=os.path.basename(p)[:-3]; q=tit(t) or (re.search(r'^name: *(.+)',fi,re.M) or [0,n])[1]
    if p.endswith('SKILL.md') and p!=S+'SKILL.md': q=f'{q}' if q!='SKILL' else p.split('/')[1]
    TIT[p]=re.sub(r'^\d+ *[·.–-] *','',q); SUB[p]=' '.join(re.sub(r'[`*\[\]]|\(.*?\)','',x) for x in re.findall(r'^##+ (.+)',t,re.M))
def num(p): m=re.match(r'(\d+)-',os.path.basename(p)); return m[1] if m else ''
for ns,ds,L in SEC:
    for i,p in enumerate(L):
        t,fi=tapa(lee(p)); sale=hojaweb(p); des=os.path.dirname(sale); cu=md(t,os.path.dirname(p),des)
        if '<h1' not in cu: cu=f'<h1>{e(TIT[p])}</h1>'+cu
        if fi and (m:=re.search(r'^description: *>?-? *(.+)',fi,re.M)): cu=re.sub(r'(</h1>)',lambda z:z[1]+f'<p class="intro">{e(m[1].strip(chr(34)))}</p>',cu,count=1)
        r=lambda q: e(quote(px.relpath(hojaweb(q),des))); ind=''.join(f'<a href="{r(q)}"{" aria-current=page" if q==p else ""}>{num(q)} {e(TIT[q])}</a>' for q in L)
        ant=f'<a href="{r(L[i-1])}"><small>Anterior</small>{e(TIT[L[i-1]])}</a>' if i else ''; sig=f'<a href="{r(L[i+1])}"><small>Siguiente</small>{e(TIT[L[i+1]])}</a>' if i+1<len(L) else ''; up='../'*sale.count('/')
        pagina(sale,TIT[p]+' · Animación y VFX R6',re.sub(r'<.*?>','',re.search(r'<p>(.*?)</p>',cu,re.S)[1])[:180] if '<p>' in cu else TIT[p],f'<div class="lector"><nav class="indice" aria-label="{e(ns)}"><b>{e(ns)}</b>{ind}</nav><main class="t" id="cuerpo"><p class="migas"><a href="{up}guias.html">Guías</a> / {e(ns)} · <a download href="{up}{quote(p)}">bajar el .md</a></p>{cu}<div class="sigue">{ant}{sig}</div></main></div>','guias.html')
import unicodedata; pal=lambda t: ' '.join(sorted({w for w in re.findall(r'[a-z0-9]{3,}',unicodedata.normalize('NFD',re.sub(r'\]\([^)]*\)','',t).lower()).encode('ascii','ignore').decode()) if len(w)<22}))
json.dump({hojaweb(p):pal(lee(p)) for p in TODOS},open(W+'/palabras.json','w'),separators=(',',':'))
fila=lambda p,up='': f'<li data-b="{e((TIT[p]+" "+SUB[p]).lower())}"><a href="{quote(hojaweb(p))}"><b>{num(p)} {e(TIT[p])}</b>{f"<span>{DE[p]}</span>" if p in DE else ""}</a></li>'
RM=lee('README.md'); DE={S+m[1]:re.sub(r'`','',m[2]) for m in re.finditer(r'\| \d\d \| \[[^\]]+\]\('+re.escape(S)+r'([^)]+)\) \| (.+?) \|',RM)}
pagina('guias.html','Guías y lecciones de animación R6 y VFX','18 guías, 61 lecciones y las skills de apoyo, para leer acá mismo.',f'''<main class="s" id="cuerpo"><div class="c"><h1>Guías y lecciones</h1><p class="intro" style="margin-top:14px">Todo se lee acá. Buscá un tema o el síntoma de lo que se ve mal.</p>
<label class="busca" style="max-width:560px;margin:22px 0 8px"><i data-i="busca"></i><input id="busca" type="search" placeholder="patada, aura, bloom, celular…" aria-label="Buscar en las guías" autocomplete="off"></label><p class="nada" id="nada" hidden>No hay guías con esas palabras. Probá con una sola.</p>
{''.join(f'<section class="tema" style="margin-top:44px"><div class="dos guia"><div><h2>{e(n)}</h2><p class="intro">{e(d)}</p></div><ul class="lista">{"".join(map(fila,L))}</ul></div></section>' for n,d,L in SEC)}</div></main>
<script type="module">import{{$,$$}}from'./web/sitio.js';const s=t=>t.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase(),L=$$('[data-b]').map(e=>[e,s(e.dataset.b+' '+e.textContent)]);let X;const bus=$('#busca');bus.onfocus=()=>X??=fetch('web/palabras.json').then(r=>r.json()).then(j=>{{for(const l of L)l[1]+=' '+(j[decodeURI($('a',l[0]).getAttribute('href'))]||'');bus.value&&bus.oninput({{target:bus}})}});bus.oninput=e=>{{const q=s(e.target.value).split(/\\s+/).filter(Boolean);let n=0;for(const[l,t]of L)n+=!(l.hidden=!q.every(w=>t.includes(w)));for(const t of $$('.tema'))t.hidden=!$('[data-b]:not([hidden])',t);$('#nada').hidden=n>0}}</script>''','guias.html')
# ─── portada
im=lambda p,t: f'<figure><a href="{p}"><img loading="lazy" src="{p}" width="{tam(p)[0]}" height="{tam(p)[1]}" alt="{e(t)}"></a><figcaption>{e(t)}</figcaption></figure>'
sec=lambda a: re.sub(r'^## .+\n','',re.search(rf'<a id="{a}"></a>\n(.*?)(?=\n<a id=|\n## Qué no hay|\Z)',RM,re.S)[1],flags=re.M).strip(); Z=lambda n: peso(os.path.getsize('descargas/'+n)); M=lambda a: md(sec(a),'','')
REG=re.search(r'## Las diez reglas\n(.*?)\n## ',lee(S+'SKILL.md'),re.S)[1]; REG=re.sub(r'<ol>','<ol class="reglas">',md(re.search(r'(1\. .*?\n10\. [^\n]+)',REG,re.S)[1],S[:-1],''),count=1)
ZIP='descargas/Skill-Animacion-Roblox-GOTY-completa.zip'; TRAE=[('animacion-roblox','La principal: 65 lecciones, las cuatro reglas, láminas y las lecturas de las 96 referencias'),('animacion-vfx-roblox','Las 292 animaciones con su clip, 18 guías y 81 hojas de dibujos'),('vfx-golpes','16 auras, 12 golpes y 4 técnicas en HD, con su lugar de Roblox'),('vfx-roblox','35 efectos en malla con su reproductor'),('animacion-dedos','Manos y dedos con falanges, y agarre de armas'),('De apoyo','animador, perfeccionista, decorador, game-vfx y super-animations')]
baja=lambda h,t,d,p: f'<li><a download href="{h}"><b>{t}</b><span>{d}</span><i class="peso" data-i="baja">{p}</i></a></li>'
v=lambda h,t,d: f'<li><a href="{h}"><b>{t}</b><span>{d}</span></a></li>'
pagina('index.html','Animación, VFX y gráficos para Roblox','292 animaciones R6 para mirar en 3D, efectos por capas, 18 guías, 61 lecciones y todo el código. Para leer acá o bajar entero.',f'''<header class="portada"><canvas aria-label="Muñeco R6 peleando con efectos, se gira arrastrando" role="img"></canvas><button type="button" class="redondo pausa" aria-label="Pausar la animación"></button><div class="texto"><h1>Animación, VFX y gráficos para Roblox</h1><p>292 animaciones R6, golpes por capas, auras, luz y todo el código que los hace. Miralo acá o bajátelo entero.</p><div class="fila"><a class="b" href="#bajar" data-i="baja">Copiar el prompt y bajar <small>{Z(ZIP[10:])}</small></a><a class="b suave" href="animaciones.html" style="background:rgb(230 235 247/.16);color:#fff">Ver las animaciones</a></div></div></header>
<main id="cuerpo"><section class="s" id="bajar"><div class="c"><h2>1. Copiá el prompt</h2><p class="intro">Se pega en Claude o en otra IA junto con el zip. Al final escribís tu pedido.</p><div class="pedido"><pre><code class="language-txt">{e(lee("PROMPT.txt").strip())}</code></pre></div>
<h2 id="zip" style="margin-top:44px">2. Bajá el zip</h2><p class="intro">Un solo archivo con las diez skills. Las 96 referencias van en texto y medidas; si también querés ver los videos, están abajo.</p><div class="baja"><div class="principal"><h3>Skill completa, estilo GOTY</h3><p>Brazos de codo a mano y piernas de rodilla a pie. Movimiento suelto y pesado, nunca lento, con smears. Y todos los VFX.</p><p>Diez carpetas, listas para instalar.</p><a class="b" download href="{ZIP}" data-i="baja">Bajar todo <small>{Z(ZIP[10:])}</small></a></div>
<ul class="lista trae">{"".join(f"<li><div><b>{t}</b><span>{d}</span></div></li>" for t,d in TRAE)}</ul></div><div class="videos"><div><h3>Los videos de las 96 referencias</h3><p>El estudio completo, con los clips, las escenas de Blender y los visores. Sólo si los querés mirar: para animar alcanza con el zip de arriba. Si se corta, la descarga sigue donde quedó.</p></div><a class="b suave" href="https://animacion-roblox.holasoyjuniors365.workers.dev/animacion-roblox-orbita.zip" data-i="baja">Bajar los videos <small>1,48 GB</small></a></div></div></section>
<section class="s" id="instalar"><div class="c"><h2>Instalar</h2><div class="pasos"><div><h3>En un chat</h3><p>Subí el zip y pegá el prompt. Si no te deja por el tamaño, descomprimilo y subí sólo la carpeta <b>animacion-roblox</b>.</p></div><div><h3>En Claude Code</h3><pre><code class="language-bash">mkdir -p ~/.claude/skills
cd ~/.claude/skills
unzip ~/Downloads/{ZIP[10:]}</code></pre></div><div><h3>En Roblox Studio</h3><p>Las 292 animaciones están en <b>animacion-vfx-roblox/animaciones/clips</b>. Clic derecho en el Explorer → <b>Insert from File</b> → Todas.rbxm. Los <a href="#modulos">módulos</a> van en ReplicatedStorage. Sin Claude también sirve todo.</p></div></div></div></section>
<section class="s"><div class="c dos"><div><h2>Mirá las 292 en movimiento</h2><p class="intro">Girás la cámara, vas cuadro por cuadro y ves dónde cae cada contacto. Las diez ultis traen su cámara de cine.</p><ul class="lista">{v("animaciones.html#veloz-b1","Combos nuevos","30: veloz, boxeo, tranquilo y tridente")}{v("animaciones.html#golpes-g-cruz","Golpes de once estilos","120, del principiante a la bestia")}{v("animaciones.html#juego-m-recto","Cuerpo de un juego","112: moverse, volar, manejar, gente y emotes")}{v("animaciones.html#ultis-karate","Semiultis y ultis","20 secuencias de a dos")}{v("animaciones.html#esperas-capoeira","Esperas","10 maneras de estar en guardia")}</ul></div><div><h2>Desarmá un golpe</h2><p class="intro">Un golpe es una pila de capas y cada una tiene su reloj. Prendelas y apagalas para ver qué aporta cada una.</p><a href="efectos.html"><img loading="lazy" src="web/golpe.webp" width="1200" height="800" alt="Un golpe con todas sus capas en el laboratorio de efectos"></a><p style="margin-top:14px"><a class="b suave" href="efectos.html">Abrir el laboratorio</a></p></div></div></section>
<section class="s" id="reglas"><div class="c"><h2>Las diez reglas</h2>{REG}</div></section>
<section class="s" id="guias"><div class="c dos guia"><div><h2>Las 18 guías</h2><p class="intro">Cortas, con números y con el arreglo de cada problema.</p><p><a class="b suave" href="guias.html">Ver también las 61 lecciones</a></p></div><ul class="lista">{"".join(map(fila,SEC[0][2]))}</ul></div></section>
<section class="s" id="graficos"><div class="c"><h2>Gráficos, modelado y Blender</h2><p class="intro">De un guion de texto salen la escena, el video y la animación para Roblox. La luz y los modelos tienen su guía y su código.</p><div class="galeria par">{im("imagenes/bl.webp","Cuatro cuadros hechos con el camino de Blender")}<div>{im("imagenes/perro.webp","Modelo orgánico liviano: 2.500 triángulos y cerrado")}<ul class="lista" style="margin-top:18px">{fila(S+"referencias/16-blender.md")}{fila(S+"referencias/09-luz-y-graficos.md")}{fila(S+"referencias/10-escenarios-y-modelado.md")}<li><a href="archivos.html#{S}scripts/modelado/suave.py"><b>suave.py</b><span>El código que arma y alisa el modelo</span></a></li></ul></div></div></div></section>
<section class="s" id="herramientas"><div class="c dos"><div class="t"><h2 style="margin-top:0">Herramientas</h2>{M("herramientas")}</div><div class="t" id="modulos"><h2 style="margin-top:0">Módulos de Luau</h2>{M("modulos")}</div></div></section>
<section class="s t" id="clave"><div class="c"><h2>La clave de Roblox</h2>{M("clave")}</div></section>
<section class="s" id="pruebas"><div class="c dos"><div class="t"><h2 style="margin-top:0">Skills de apoyo</h2>{M("apoyo")}</div><div class="t"><h2 style="margin-top:0">Qué se probó y qué no</h2>{M("pruebas")}</div></div></section></main>''',js=('sitio','inicio'))
# ─── biblioteca, efectos y archivos
pagina('animaciones.html','Las 292 animaciones R6 en movimiento','Mirá cada animación en 3D, cuadro por cuadro, y bajá su clip para Roblox Studio.','''<main class="biblio" id="cuerpo"><div class="panel"><div class="escena"><canvas id="visor" role="img" aria-label="Animación en 3D, se gira arrastrando"></canvas><div id="mandos"></div><div class="ficha" id="ficha"></div></div></div><div class="estante"><label class="busca"><i data-i="busca"></i><input id="busca" type="search" placeholder="Buscar: patada, correr, salto…" aria-label="Buscar una animación" autocomplete="off"></label><div class="filtros" role="group" aria-label="Grupo"></div><p class="nota" id="cuantas" aria-live="polite"></p><div id="estante"></div></div></main>''','animaciones.html',('sitio','animaciones'),False)
H=[('nucleo','Núcleo','El destello del contacto',8),('tinta','Tinta','Dos cuadros de contraste',4),('masa','Masa de color','Marca la dirección',8),('onda','Aro de aire','Presión, viaja con el golpe',8),('tajo','Tajo','El arco del puño o del pie',8),('rayo','Descarga','Cambia cada dos cuadros',4),('brillos','Destellos','Titilan mientras caen',4),('humo','Humo','Se deshace de a bocanadas',8),('suelo','Piso','Rajaduras y resplandor',4),('llama1','Llama 1','Aura, dibujo largo',8),('llama2','Llama 2','Aura, dibujo enroscado',8),('llama3','Llama 3','Aura, dibujo cortado',8)]
bt=''.join(f'<button type="button" class="punto" style="--p:{c}" data-col="{k}" aria-label="{t}" aria-pressed="{"true" if k=="azul" else "false"}"></button>' for k,c,t in (('azul','#5B8BFF','Azul'),('brasa','#FF6A33','Brasa'),('jade','#35D6A0','Jade')))
im=lambda p,t: f'<figure><a href="{p}"><img loading="lazy" src="{p}" width="{tam(p)[0]}" height="{tam(p)[1]}" alt="{e(t)}"></a><figcaption>{e(t)}</figcaption></figure>'
pagina('efectos.html','Un golpe por dentro: VFX por capas','Prendé y apagá las diez capas de un golpe anime, mirá las hojas animadas y bajá cada dibujo.',f'''<main id="cuerpo"><section class="s"><div class="c"><h1>Un golpe por dentro</h1><p class="intro" style="margin-top:14px">Diez capas, cada una con su reloj. Apagá una y vas a ver qué aportaba. Es la misma cuenta que hace <a href="archivos.html#{S}scripts/roblox/Impacto.luau">Impacto.luau</a> en el juego.</p>
<div class="labo"><div class="escena"><div><canvas id="golpe" role="img" aria-label="Golpe en 3D, se gira arrastrando"></canvas><div id="mandos"></div></div><div class="capas"><div class="teclas" style="margin-bottom:12px"><div class="grupo" id="fuerza" role="group" aria-label="Fuerza del golpe"><button type="button" data-z=".7" aria-pressed="false">Toque</button><button type="button" data-z="1" aria-pressed="true">Golpe</button><button type="button" data-z="1.4" aria-pressed="false">Remate</button></div><button type="button" class="perilla" id="todas">Prender o apagar todas</button></div><div class="escalas"><div></div><div></div></div><div class="pistas"></div></div></div></div></div></section>
<section class="s"><div class="c"><h2>Las hojas, dibujo por dibujo</h2><p class="intro">Cada efecto son cuatro u ocho dibujos hechos con código, nada de imágenes ajenas. Los PNG son de 1024 px, listos para subir a Roblox.</p><div class="escena" style="background:none;overflow:visible;margin-top:16px"><div class="grupo" id="colores" role="group" aria-label="Color de las hojas">{bt}</div></div>
<div class="hojas">{"".join(f"""<figure data-hoja="{k}" data-n="{n}" data-h="{4 if k.startswith("llama") else n//4}"{' class="alta"' if k.startswith("llama") else ''}><canvas width="256" height="{512 if k.startswith("llama") else 256}" role="img" aria-label="{t}"></canvas><figcaption>{t}<small>{d}</small><span class="bajas"></span></figcaption></figure>""" for k,t,d,n in H)}</div><p style="margin-top:20px">¿Querés otro color? <a href="archivos.html#{S}scripts/atlas/golpes.py">golpes.py</a> y <a href="archivos.html#{S}scripts/atlas/llamas.py">llamas.py</a> las vuelven a pintar con el tuyo. <a href="index.html#bajar">Las 81 vienen en el zip</a>.</p></div></section>
<section class="s"><div class="c dos"><div class="escena"><canvas id="aura" style="height:min(60svh,480px)" role="img" aria-label="Aura en 3D, se gira arrastrando"></canvas><div id="mandos-aura"></div></div><div class="t"><h2 style="margin-top:0">El aura rodea, no tapa</h2><p>Son dieciséis fogones plantados en ronda. Los de atrás son altos y los de adelante bajos, así el cuerpo se ve siempre. Giralo: hay fuego de verdad en todo el contorno.</p><p>Cada llama nace, crece, se corta y se va por su cuenta. Por eso nunca se nota la vuelta.</p><ul class="lista">{fila(S+"referencias/07-auras-y-fuego.md")}{fila(S+"referencias/06-vfx-de-golpes.md")}{fila(S+"referencias/08-polvo-tinta-y-destruccion.md")}{fila(S+"referencias/09-luz-y-graficos.md")}</ul></div></div></section>
<section class="s"><div class="c"><h2>En el juego</h2><p class="intro">Fotos del emulador de Roblox, no de este visor.</p><div class="galeria">{im("imagenes/demo.webp","Golpes, aura, luz y polvo de la skill principal")}</div><div class="galeria par">{im("imagenes/golpes-fulgor.webp","Los doce golpes de Fulgor HD")}{im("imagenes/especiales.webp","Las cuatro técnicas de Fulgor HD")}{im("imagenes/auras.webp","Las dieciséis auras de Fulgor HD")}{im("imagenes/los-ocho.webp","Láminas del taller de dibujo")}</div><p style="margin-top:22px" class="fila"><a class="b" href="index.html#bajar" data-i="baja">Viene en el zip <small>{Z(ZIP[10:])}</small></a><a class="b suave" href="{quote(hojaweb(K+"vfx-golpes/SKILL.md"))}">Leer cómo se usa</a></p></div></section></main>''','efectos.html',('sitio','efectos'))
A={os.path.join(a,x):os.path.getsize(os.path.join(a,x)) for r in('skills','descargas','imagenes') for a,_,F in os.walk(r) for x in F}; json.dump(dict(sorted(A.items())),open(W+'/archivos.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
pagina('archivos.html','Todos los archivos','Explorá, leé y bajá cada archivo: código, guiones, clips, hojas y texturas.',f'''<main class="archivos" id="cuerpo"><div class="arbol"><h1>Todos los archivos</h1><label class="busca" style="margin-bottom:14px"><i data-i="busca"></i><input id="busca" type="search" placeholder="Buscar entre {len(A)} archivos" aria-label="Buscar un archivo" autocomplete="off"></label><p class="migas"></p><div id="lista"></div></div><div class="visto" id="visto"><p class="intro">Tocá un archivo para verlo acá. El código se puede copiar entero; los clips se abren en movimiento.</p></div></main>''','archivos.html',('sitio','archivos'))
print(len(TODOS),'páginas de lectura ·',len(A),'archivos ·',len(G),'grupos')
