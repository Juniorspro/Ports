// Kit de caos 2D para los videos 4 a 7: deformaciones de la imagen entera, imagen quemada, ventanas de error, «COOKED», expulsado al espacio, flecha roja…  Todo determinista.
(() => {
const { NAR, AMA, TINTA, clamp, lerp, tramo, outQuint, inCubic, inOut, outBack, temblor, ancla, pon, etiqueta, crea, franjas, grito, ajusta, golpea, rayos } = UTIL;
const base = new URLSearchParams(location.search).get('base') || '/tmp/claude-0/s/229433349297/scratchpad/pool', RUTA = 'file://' + base + '/', FOTO = RUTA + 'sala/';
const ROJO = '#FF3B30', ROSA = '#FF7AB6', VERDE = '#14C376', AZUL = '#3FA9FF';
const azar = s => { let a = Math.imul(s + 1, 0x9E3779B1) | 0; return () => { a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; };

// ── deformar: d = lista de {tipo, k, x, y, r, t} en píxeles de la imagen. Devuelve la imagen remuestreada (bilineal) ──
const DEF = {
  pez: d => (x, y, o) => { const a = x - d.x, b = y - d.y, q = Math.sqrt(a * a + b * b) / d.r; if (q < 1) { const s = 1 - d.k * (1 - q * q) * (1 - q * q); o[0] += a * (s - 1); o[1] += b * (s - 1); } },          // k>0 infla, k<0 chupa
  remolino: d => (x, y, o) => { const a = x - d.x, b = y - d.y, q = Math.sqrt(a * a + b * b) / d.r; if (q < 1) { const g = d.k * (1 - q) * (1 - q), c = Math.cos(g), s = Math.sin(g); o[0] += a * c - b * s - a; o[1] += a * s + b * c - b; } },
  ola: d => (x, y, o) => { o[0] += d.k * Math.sin(y / (d.r || 60) + d.t * 9); o[1] += d.k * .5 * Math.sin(x / (d.r || 60) * .8 + d.t * 7); },
  derrite: d => { const c = [0, 1, 2, 3, 4, 5].map(i => [Math.sin(i * 12.9) * 43.7, .006 * (1 + i * .8)]); return (x, y, o) => { let s = 0; for (const [f, w] of c) s += Math.sin(x * w + f); const v = clamp((y - d.y) / d.r); o[1] -= d.k * v * v * (1.15 + s * .42); o[0] += d.k * .10 * v * Math.sin(y * .012 + d.t * 3); }; },
  ancho: d => (x, y, o) => { const v = Math.exp(-(((y - d.y) / d.r) ** 2)); o[0] += (x - d.x) * (1 / (1 + d.k * v) - 1); },                         // ensancha una franja
  estira: d => (x, y, o) => { const v = Math.exp(-(((x - d.x) / d.r) ** 2)); o[1] += (y - d.y) * (1 / (1 + d.k * v) - 1); },
  glitch: d => { const f = Math.floor(d.t * 15), R = azar(f), B = Array.from({ length: 48 }, () => R() < .38 ? (R() - .5) * 2 : 0); return (x, y, o) => { o[0] += d.k * B[(y / 40) | 0]; }; },
};
function deforma(cx, L, W = 1080, H = 1920) {
  L = L.filter(d => d && d.k); if (!L.length) return; const A = cx.getImageData(0, 0, W, H), a = new Uint32Array(A.data.buffer), B = cx.createImageData(W, H), b = new Uint32Array(B.data.buffer), F = L.map(d => DEF[d.tipo](d)), o = [0, 0];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    o[0] = o[1] = 0; for (const f of F) f(x, y, o); let u = x + o[0], v = y + o[1]; u = u < 0 ? 0 : u > W - 2 ? W - 2 : u; v = v < 0 ? 0 : v > H - 2 ? H - 2 : v;
    const x0 = u | 0, y0 = v | 0, fx = ((u - x0) * 256) | 0, fy = ((v - y0) * 256) | 0, j = y0 * W + x0; if (!(fx | fy)) { b[i] = a[j]; continue; }
    const p = a[j], q = a[j + 1], r = a[j + W], s = a[j + W + 1], k3 = (fx * fy) >> 8, k1 = fx - k3, k2 = fy - k3, k0 = 256 - fx - fy + k3;
    b[i] = ((((p & 0xff00ff) * k0 + (q & 0xff00ff) * k1 + (r & 0xff00ff) * k2 + (s & 0xff00ff) * k3) >>> 8) & 0xff00ff) | (((((p >>> 8) & 0xff00ff) * k0 + ((q >>> 8) & 0xff00ff) * k1 + ((r >>> 8) & 0xff00ff) * k2 + ((s >>> 8) & 0xff00ff) * k3)) & 0xff00ff00);
  }
  cx.putImageData(B, 0, 0);
}
const quemada = k => `contrast(${1 + 1.9 * k}) saturate(${1 + 4.5 * k}) brightness(${1 + .12 * k})`;                                   // «deep fried»
const gris = k => `grayscale(${k}) contrast(${1 + .25 * k}) brightness(${1 - .12 * k})`;

// ── textos y caras ──
const palabras = (esc, L) => L.map(([s, t0, t1, x, y, tam, color, giro, ancho]) => { const el = ancla(esc, x, y, grito(s, { tam, color })); ajusta(el, ancho || 900); const w = el.firstElementChild ? el.firstElementChild.getBoundingClientRect().width || 600 : 600; return { el, t0, t1, giro, tope: 2 * Math.min(x, 1080 - x) * 1.03 / w }; });
const mueve = (L, t, amp = 0) => L.forEach((v, i) => { const u = t - v.t0, [x, y] = temblor(t, amp, i); pon(v.el, u < 0 || t >= v.t1 ? { o: 0 } : { s: Math.min(golpea(u, 1.9) * (1 + .03 * u), v.tope), r: v.giro, x, y }); });
const cara = (esc, k, x, y, d, color, redonda = 1) => ancla(esc, x, y, `<div style="width:${d}px;height:${d}px;border-radius:${redonda ? 50 : 6}%;overflow:hidden;border:${Math.round(d * .034)}px solid ${color};box-shadow:0 0 0 8px #fff,14px 20px 0 rgba(0,0,0,.35);box-sizing:border-box"><img src="${FOTO}${k}.jpg" style="width:100%;height:100%;display:block;object-fit:cover"></div>`);
// cara deformable: lienzo propio con la foto; cara.pinta(lista de deformaciones en 0–1)
const _fotos = {}; const foto = k => _fotos[k] ||= new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = k.includes('/') ? RUTA + k : FOTO + k + '.jpg'; });
async function goma(esc, k, x, y, d, { borde = NAR, redonda = 1, res = 360 } = {}) {
  const im = await foto(k), el = ancla(esc, x, y, `<div style="width:${d}px;height:${d}px;border-radius:${redonda ? 50 : 5}%;overflow:hidden;${borde ? `border:${Math.round(d * .034)}px solid ${borde};box-shadow:0 0 0 8px #fff,14px 20px 0 rgba(0,0,0,.35);` : ''}box-sizing:border-box"><canvas width="${res}" height="${res}" style="width:100%;height:100%;display:block"></canvas></div>`), cx = el.querySelector('canvas').getContext('2d', { willReadFrequently: true });
  return { el, pinta(L = []) { cx.drawImage(im, 0, 0, res, res); deforma(cx, L.map(e => ({ ...e, x: (e.x ?? .5) * res, y: (e.y ?? .5) * res, r: (e.r ?? .5) * res, k: ['ola', 'derrite', 'glitch'].includes(e.tipo) ? e.k * res : e.k })), res, res); } };
}

// muecas listas: MUECA.boca('toby', k) → lista para cara.pinta (0 = normal, 1 = ridículo)
const _BOCA = { toby: [.56, .62], kitty: [.53, .70], bunny: [.5, .68], froggy: [.5, .66], rezo: [.40, .55], tu: [.5, .60] }, MUECA = {
  boca: (c, k) => { const [x, y] = _BOCA[c] || [.5, .68]; return [{ tipo: 'ancho', x, y, r: .16, k: 1.0 * k }, { tipo: 'pez', x, y, r: .52, k: .80 * k }]; },
  ojos: (c, k) => [{ tipo: 'pez', x: .30, y: .42, r: .30, k: .85 * k }, { tipo: 'pez', x: .70, y: .42, r: .30, k: .85 * k }],
  chupa: (c, k) => [{ tipo: 'pez', x: .5, y: .55, r: .62, k: -1.6 * k }], alien: (c, k) => [{ tipo: 'pez', x: .5, y: .30, r: .60, k: .75 * k }, { tipo: 'pez', x: .5, y: .80, r: .42, k: -1.3 * k }],
  vuelta: (c, k) => [{ tipo: 'remolino', x: .5, y: .55, r: .62, k: 3.2 * k }], larga: (c, k) => [{ tipo: 'estira', x: .5, y: .35, r: .30, k: 1.6 * k }],
  cae: (c, k, t = 0) => [{ tipo: 'derrite', y: .46, r: .5, k: .30 * k, t }],
};

// ── ventana de error (diseño propio) en cascada ──
const ventana = (tit, txt, w = 640) => `<div style="width:${w}px;border-radius:14px;overflow:hidden;background:#ECE9D8;border:5px solid #1B4FD6;box-shadow:16px 18px 0 rgba(0,0,0,.35);font:600 ${Math.round(w * .058)}px/1.2 PopVR,Poppins,sans-serif;color:#15131F"><div style="background:linear-gradient(180deg,#4C8BFF,#1B4FD6);color:#fff;padding:${w * .016}px ${w * .03}px;display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:${w * .05}px"><span>${tit}</span><span style="background:#E5402A;border:3px solid #fff;border-radius:9px;width:${w * .07}px;height:${w * .07}px;line-height:${w * .056}px;text-align:center">×</span></div><div style="display:flex;gap:${w * .04}px;align-items:center;padding:${w * .05}px ${w * .045}px"><div style="flex:none;width:${w * .13}px;height:${w * .13}px;border-radius:50%;background:#E5402A;color:#fff;font-weight:900;font-size:${w * .1}px;line-height:${w * .125}px;text-align:center">×</div><div>${txt}</div></div><div style="text-align:center;padding-bottom:${w * .04}px"><span style="display:inline-block;background:#fff;border:3px solid #1B4FD6;border-radius:8px;padding:${w * .012}px ${w * .09}px;font-weight:800">OK</span></div></div>`;
const cascada = (esc, n, tit, txts, { x0 = 330, y0 = 330, dx = 34, dy = 62, w = 620 } = {}) => Array.from({ length: n }, (_, i) => ancla(esc, x0 + (i * dx) % 420, y0 + (i * dy) % 1250, ventana(tit, txts[i % txts.length], w)));
const salen = (L, t, paso = .06, t0 = 0) => L.forEach((e, i) => { const u = t - t0 - i * paso; pon(e, u < 0 ? { o: 0 } : { s: golpea(u, 1.25) }); });

// ── cartel de derrota estilo juego: franja y texto ──
const cocinado = (esc, txt = 'COOKED', color = '#D92B2B', y = 925) => { const f = crea(esc, `left:0;top:${y - 165}px;width:1080px;height:330px;background:linear-gradient(90deg,transparent,rgba(0,0,0,.82) 18%,rgba(0,0,0,.82) 82%,transparent)`), a = ancla(esc, 540, y, `<span style="font:900 250px/1 PopVR;letter-spacing:-6px;color:${color};-webkit-text-stroke:14px #14060A;paint-order:stroke fill;white-space:nowrap">${txt}</span>`); ajusta(a, 840); return { pon(u) { const k = outQuint(clamp(u / .25)); f.style.opacity = u < 0 ? 0 : k; f.style.transform = `scaleY(${k})`; pon(a, u < 0 ? { o: 0 } : { s: (1.35 - .35 * k + .02 * u) * .84 }); } }; };
// ── «fue expulsado»: estrellas que pasan, texto a máquina ──
const espacio = (esc, sem = 3) => { const d = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:#05030C;overflow:hidden'), R = azar(sem), S = Array.from({ length: 130 }, () => { const z = .3 + R() * .7, r = 2 + z * z * 5, e = crea(d, `left:0;top:0;width:${r}px;height:${r}px;border-radius:50%;background:${R() < .15 ? '#FFD9A0' : '#fff'};opacity:${.35 + .65 * z}`); return [e, R() * 1200, R() * 1920, z]; }); return { d, pinta(t, v = 260) { for (const [e, x, y, z] of S) e.style.transform = `translate(${((x - t * v * z) % 1200 + 1200) % 1200 - 60}px,${y}px)`; } }; };
const maquina = (esc, txt, y, tam = 74, color = '#fff') => { const e = ancla(esc, 540, y, `<span style="font:700 ${tam}px/1.25 PopVR;color:${color};white-space:pre;letter-spacing:1px"></span>`), s = e.querySelector('span'); return { e, pinta(u, cps = 22) { s.textContent = txt.slice(0, Math.max(0, Math.floor(u * cps))); } }; };
// ── flecha y círculo rojos de miniatura ──
const flecha = (esc, x, y, giro, d = 300) => ancla(esc, x, y, `<svg width="${d}" height="${d}" viewBox="0 0 100 100" style="overflow:visible;transform:rotate(${giro}deg)"><path d="M10 38H55V18L94 50 55 82V62H10Z" fill="${ROJO}" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>`);
const circulo = (esc, x, y, d, g = 16) => ancla(esc, x, y, `<div style="width:${d}px;height:${d}px;border-radius:50%;border:${g}px solid ${ROJO};box-shadow:0 0 0 5px #fff,inset 0 0 0 5px #fff;box-sizing:border-box"></div>`);
const imagen = (esc, src, x, y, w, css = '') => ancla(esc, x, y, `<img src="${src.startsWith('file') ? src : RUTA + src}" style="width:${w}px;display:block;${css}">`);
// ── cierre de marca común ──
const boton = txt => `<div style="font:800 58px/1 PopVR;color:#fff;background:${NAR};border:6px solid #fff;border-radius:70px;padding:28px 54px;white-space:nowrap;box-shadow:0 12px 0 rgba(0,0,0,.35)">${txt}</div>`;
const cierre = (id, a, b, P, { fondo, franja, e1, e2, t, tres, extra }) => ({ id, a, b, flash: [.6, .2], tres,
  arma(esc) { const f = crea(esc, `left:0;top:0;width:1080px;height:1920px;background:${fondo}`); this.fr = franjas(f, franja || [[-120, 90, 'rgba(255,255,255,.09)'], [240, 160, 'rgba(255,255,255,.12)'], [820, 90, 'rgba(255,255,255,.09)']]); this.dd = crea(f, 'left:-60px;top:0;width:1200px;height:1267px;background-image:radial-gradient(rgba(255,255,255,.20) 5px,transparent 6px);background-size:60px 60px');
    this.L = [[ancla(esc, 510, 165, etiqueta('Rezona', { tam: 112, fondo: NAR, color: '#fff', sombra: '#fff' })), t[0], -4], [ancla(esc, 510, 400, grito('Voice', { tam: 270, color: '#fff' })), t[1], -3], [ancla(esc, 510, 620, grito('Room', { tam: 270, color: AMA })), t[2], -3], [ancla(esc, 510, 820, etiqueta(e1, { tam: 80 })), t[3], -2], [ancla(esc, 510, 942, etiqueta(e2, { tam: 80, fondo: TINTA, color: '#fff', sombra: ROSA })), t[4], 2], [ancla(esc, 510, 1080, boton('Open Rezona & jump in')), t[5], 0]]; if (extra) this.ex = extra.arma(esc); },
  dibuja(x, p, i) { this.fr.style.transform = `translateX(${x * 40}px)`; this.dd.style.transform = `translate(${-x * 14 % 60}px,${-x * 20 % 60}px)`; const q = Math.exp(-(((p + .5) % 1) * P) * 9); this.L.forEach(([e, t0, r], j) => { const u = x - t0; pon(e, u < 0 ? { o: 0 } : { s: golpea(u, 1.8) * (j === 5 ? 1 + .045 * q : 1), r }); }); if (extra) extra.dibuja(this.ex, x, p, i); } });
window.CAOS = { MUECA, ROJO, ROSA, VERDE, AZUL, RUTA, FOTO, azar, deforma, quemada, gris, palabras, mueve, cara, goma, ventana, cascada, salen, cocinado, espacio, maquina, flecha, circulo, imagen, cierre, boton };
})();
