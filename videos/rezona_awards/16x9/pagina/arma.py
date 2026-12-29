import os, html, json, re
B = 'https://juniorspro.github.io/Ports/'
V = [dict(n=1, a='he-ate-the-envelope', t='He ate the envelope', d=('El divertido. Rezo presenta la gala, pasan las categorías y se come el sobre.', 'The funny one. Rezo hosts the show, runs through the awards and eats the envelope.'), s='0:32', c='#B79BFF',
          p="He ate the envelope. 😭 Eleven awards. One live show.\nREZONA AWARDS 2026 · December 30, 19:00 (UTC+7)\n#Rezona #RezonaAwards"),
     dict(n=2, a='how-many-do-you-know', t='How many do you know?', d=('El de los fans. 12 juegos reales con sus creadores y un muro con 48.', 'The one for fans. 12 real games with their creators, then a wall of 48.'), s='0:28', c='#FFB52B',
          p="How many of these do you know? Every single one was made by one of you.\nREZONA AWARDS 2026 · December 30, 19:00 (UTC+7)\n#Rezona #RezonaAwards"),
     dict(n=3, a='one-line', t='One line', d=('El inspirador. Una línea de texto se vuelve un cubito que quiere tocar la luna.', 'The inspiring one. A single line of text becomes a little cube that wants to touch the moon.'), s='0:26', c='#5FE3D2',
          p="It started as one line. This year, you made whole worlds.\nREZONA AWARDS 2026 · December 30, 19:00 (UTC+7)\n#Rezona #RezonaAwards")]
Q = [(1080, '1920 × 1080'), (720, '1280 × 720'), (480, '854 × 480')]
mb = lambda f: f'{os.path.getsize(f) / 1e6:.0f} MB' if os.path.exists(f) else '— MB'
dos = lambda es, en: f'<span lang="es">{html.escape(es)}</span><span lang="en">{html.escape(en)}</span>'
cred = open('../entrega/textos_para_publicar.txt', encoding='utf8').read().split('the order means nothing)\n')[1].strip().split('\n')
T = ''
for v in V:
    f = lambda q: f"v/{v['a']}-{q}p60.mp4"
    T += f'''
  <article style="--c:{v['c']}" id="video-{v['n']}">
    <div class="marco"><video controls playsinline preload="none" poster="img/poster-{v['n']}.jpg" src="{f(720)}" width="1280" height="720" aria-label="{html.escape(v['t'])}"></video></div>
    <div class="cuerpo">
      <h2>{html.escape(v['t'])}</h2>
      <p>{dos(*v['d'])}</p>
      <h3 id="l{v['n']}">{dos('Ver en', 'Watch in')}</h3>
      <div class="ver" role="radiogroup" aria-labelledby="l{v['n']}">{''.join(f'<label><input type="radio" name="q{v["n"]}" value="{f(q)}"{" checked" if q == 720 else ""}><span>{q}p</span></label>' for q, _ in reversed(Q))}</div>
      <h3>{dos('Descargar', 'Download')}</h3>
      <ul class="bajar">{''.join(f'<li><a href="{f(q)}" download="{v["a"]}-{q}p60.mp4"><b>{q}p</b> <span>{d}</span> <i>{mb(f(q))}</i></a></li>' for q, d in Q)}</ul>
      <div class="extra"><a href="img/miniatura-{v['n']}.jpg" download="{v['a']}-thumbnail.jpg">{dos('Miniatura', 'Thumbnail')}</a><button type="button" data-t="{html.escape(v['p'])}">{dos('Copiar texto', 'Copy caption')}</button></div>
    </div>
  </article>'''
H = f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rezona Awards 2026: 3 videos</title>
<meta name="description" content="Three videos for Rezona Awards 2026. Watch or download in 480p, 720p and 1080p at 60 fps.">
<meta name="theme-color" content="#1D0B2E">
<meta property="og:type" content="website"><meta property="og:title" content="Rezona Awards 2026: 3 videos"><meta property="og:description" content="Watch or download in 480p, 720p and 1080p at 60 fps."><meta property="og:url" content="{B}"><meta property="og:image" content="{B}img/compartir.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%23FF7315'/%3E%3Cpath d='M12 9.5v13l11-6.500z' fill='%23fff'/%3E%3C/svg%3E">
<link rel="preload" href="f/Unbounded-900.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{{font-family:U;src:url(f/Unbounded-900.woff2) format("woff2");font-weight:900;font-display:swap}}
@font-face{{font-family:U;src:url(f/Unbounded-600.woff2) format("woff2");font-weight:600;font-display:swap}}
:root{{--t:#1D0B2E;--a:#FFE14A;--n:#FF7315}}
*{{box-sizing:border-box;margin:0}}
html:lang(es) [lang=en],html:lang(en) [lang=es]{{display:none}}
body{{background:var(--t);color:#fff;font:400 1rem/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:clamp(16px,4vw,48px);padding-bottom:64px}}
.hoja{{max-width:1360px;margin:0 auto}}
header{{display:grid;grid-template-columns:1fr auto;gap:12px 20px;align-items:start;margin-bottom:clamp(24px,4vw,44px)}}
h1{{font:900 clamp(1.4rem,6vw,4rem)/1.04 U,sans-serif;letter-spacing:-.02em;text-wrap:balance}}
h1 em{{font-style:normal;color:var(--a);display:block}}
header p{{grid-column:1/-1;font-size:clamp(1rem,1.6vw,1.15rem);color:#E4D8F2;max-width:60ch}}
.idioma{{display:flex;background:#38204F;border-radius:99px;padding:4px}}
.idioma button{{border:0;background:none;color:#fff;font:600 .75rem U,sans-serif;min-width:44px;height:40px;border-radius:99px;cursor:pointer}}
.idioma button[aria-pressed=true]{{background:#fff;color:var(--t)}}
main{{display:grid;gap:clamp(18px,2.4vw,32px)}}
article{{background:var(--c);color:var(--t);border-radius:36px;padding:12px;display:grid;grid-template-columns:minmax(0,2.05fr) minmax(290px,1fr);align-items:center}}
.marco{{border-radius:26px;overflow:hidden;background:#000;aspect-ratio:16/9}}
video{{display:block;width:100%;height:100%;object-fit:cover;background:#000}}
.cuerpo{{padding:14px 14px 14px 26px}}
h2{{font:900 clamp(1.15rem,1.9vw,1.5rem)/1.12 U,sans-serif;letter-spacing:-.015em;text-wrap:balance;margin-bottom:8px}}
h3{{font:600 .8rem/1 U,sans-serif;padding:0;margin:18px 0 9px}}
.ver{{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:rgb(29 11 46/.16);border-radius:18px;padding:4px}}
.ver label{{cursor:pointer;position:relative}}
.ver input{{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;margin:0}}
.ver span{{display:grid;place-items:center;height:44px;border-radius:14px;font:600 .9rem U,sans-serif}}
.ver input:checked+span{{background:#fff}}
.bajar{{list-style:none;padding:0;display:grid;gap:8px}}
.bajar a{{display:flex;align-items:center;gap:8px;background:var(--t);color:#fff;text-decoration:none;border-radius:18px;min-height:50px;padding:0 18px;transition:transform .15s cubic-bezier(.2,.8,.2,1)}}
.bajar li:first-child a{{background:var(--n);color:var(--t)}}
.bajar a:active{{transform:scale(.98)}}
.bajar b{{font:900 1.05rem U,sans-serif}}
.bajar i{{margin-left:auto;font-style:normal;font-variant-numeric:tabular-nums;font-weight:600}}
.extra{{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}}
.extra a,.extra button{{display:grid;place-items:center;text-align:center;min-height:48px;border:2px solid var(--t);border-radius:18px;background:none;color:var(--t);font:600 .78rem/1.2 U,sans-serif;text-decoration:none;cursor:pointer;padding:4px 8px}}
@media(hover:hover){{.bajar a:hover{{transform:translateY(-2px)}}.extra a:hover,.extra button:hover,.idioma button:hover:not([aria-pressed=true]){{background:rgb(255 255 255/.35)}}}}
:focus-visible,.ver input:focus-visible+span{{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 6px var(--t)}}
details{{margin-top:clamp(28px,4vw,48px);background:#2B1442;border-radius:28px;padding:6px 24px}}
summary{{font:600 1rem/1.4 U,sans-serif;cursor:pointer;padding:18px 0}}
details p{{color:#E4D8F2;max-width:65ch;margin-bottom:16px}}
details ul{{columns:3 260px;column-gap:28px;padding:0 0 22px;list-style:none;font-size:.95rem}}
details li{{break-inside:avoid;padding:4px 0;overflow-wrap:anywhere}}
details li span{{color:#FFB37A}}
@media(max-width:980px){{article{{grid-template-columns:minmax(0,1fr)}}.cuerpo{{padding:20px 10px 10px}}h2{{font-size:clamp(1.25rem,5vw,1.7rem)}}}}
@media(prefers-reduced-motion:reduce){{*{{transition:none!important}}}}
</style>
</head>
<body>
<div class="hoja">
<header>
  <h1>Rezona Awards 2026 <em>{dos('3 videos para la gala', '3 videos for the show')}</em></h1>
  <div class="idioma" role="group" aria-label="Idioma / Language"><button type="button" data-l="es" aria-pressed="true">ES</button><button type="button" data-l="en" aria-pressed="false">EN</button></div>
  <p>{dos('La gala es el 30 de diciembre a las 19:00 (UTC+7), en vivo. Los tres videos están a 60 fps: elegí la calidad para verlos o descargalos directo.', 'The show is live on December 30 at 19:00 (UTC+7). All three videos run at 60 fps: pick a quality to watch, or download the files.')}</p>
</header>
<main>{T}
</main>
<details><summary>{dos('Los 48 juegos y sus creadores', 'The 48 games and their creators')}</summary>
<p>{dos('Aparecen en los videos 2 y 3. El orden no significa nada: ninguno es ganador ni nominado.', 'They appear in videos 2 and 3. The order means nothing: none of them is a winner or a nominee.')}</p>
<ul>{''.join('<li>' + html.escape(c.rsplit(' by ', 1)[0]) + ' <span>by ' + html.escape(c.rsplit(' by ', 1)[1]) + '</span></li>' for c in cred)}</ul></details>
</div>
<script>
const h=document.documentElement,B=[...document.querySelectorAll('.idioma button')],L=l=>{{h.lang=l;B.forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===l));try{{localStorage.l=l}}catch{{}}}};
let g;try{{g=localStorage.l}}catch{{}}L(g||(/^es/i.test(navigator.language)?'es':'en'));B.forEach(b=>b.onclick=()=>L(b.dataset.l));
const V=[...document.querySelectorAll('video')];V.forEach(v=>v.addEventListener('play',()=>V.forEach(o=>o!==v&&o.pause())));
document.querySelectorAll('.ver input').forEach(i=>i.onchange=()=>{{const v=i.closest('article').querySelector('video'),t=v.currentTime,p=!v.paused&&!v.ended;v.src=i.value;if(t>0||p){{v.addEventListener('loadedmetadata',()=>{{v.currentTime=t;if(p)v.play().catch(()=>{{}})}},{{once:true}});v.load()}}}});
document.querySelectorAll('.extra button').forEach(b=>b.onclick=async()=>{{b.o??=b.innerHTML;let ok=1;try{{await navigator.clipboard.writeText(b.dataset.t)}}catch{{const a=document.createElement('textarea');a.value=b.dataset.t;document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}}b.textContent=ok?(h.lang==='es'?'¡Copiado!':'Copied!'):(h.lang==='es'?'No se pudo copiar':'Could not copy');clearTimeout(b.x);b.x=setTimeout(()=>b.innerHTML=b.o,1600)}});
</script>
</body></html>'''
open('index.html', 'w', encoding='utf8').write(H); print(len(H))
