// Video 1, versión larga: «Except HIM». Jazz 172,27 ppm.
(() => {
const { NAR, AMA, TINTA, MARRON, VERDE, clamp, lerp, tramo, outQuint, outCubic, inCubic, inOut, outBack, resorte, temblor, ancla, pon, etiqueta, crea, franjas, grito, ajusta, golpea, rayos, subtitulos, mueveSubtitulos, cargaImagen } = UTIL;
const F6 = [['PoolGod', 'tu'], ['Kitty', 'kitty'], ['Toby', 'toby'], ['Bunny', 'bunny'], ['Foxy', 'foxy'], ['Froggy', 'froggy']];
const P = 60 / 172.265625, gx = x => 270 + x * 301.8, gy = y => 518 - y * 244.6, BL = [gx(-.393), gy(-1.068)], OCHO = [gx(.442), gy(.139)];
// recorrido real de la blanca después del tiro (tiempo, x, y) — el mismo del 3D
const VIA = [[.526, .493, -.317], [.574, .492, -.393], [.622, .490, -.462], [.720, .489, -.574], [.820, .489, -.698], [.916, .489, -.846], [1.015, .488, -.974], [1.110, .490, -1.086], [1.160, .515, -1.090], [1.210, .545, -1.115], [1.260, .565, -1.125]];
const en = t => { let i = 1; while (i < VIA.length - 1 && VIA[i][0] < t) i++; const [a, x0, y0] = VIA[i - 1], [b, x1, y1] = VIA[i], k = clamp((t - a) / (b - a)); return [gx(lerp(x0, x1, k)), gy(lerp(y0, y1, k))]; };
const pool = o => ({ juego: 'pool', n: 2, t: 1, T: 7 + (o.t || 0) % 4, id: '777777', ...o }), tira = (partes, o = {}) => (x, p) => pool({ hueco: 1, partes, t: x, voz: null, ...o });
const toque = `(c,e,h)=>{const k=e.dedo;if(k==null)return;const u=k<.5?k*2:2-k*2;c.globalAlpha=.85*Math.min(1,k*8,(1-k)*8);h.dot(270,826,34-10*u,'#ffffff66','#ffffff',4);c.globalAlpha=.6*(1-k);if(k>.45)h.dot(270,826,30+90*(k-.45),null,'#ffffff',4);c.globalAlpha=1}`;
const cae = `(c,e,h)=>{const k=e.hundida;if(k==null)return;const x=lerp2(433,439,k),y=lerp2(786,793,k);function lerp2(a,b,k){return a+(b-a)*k}
  const z=500/540,X=20+x*z,Y=149-190*z+y*z;c.save();c.beginPath();c.arc(X+(.0)*z,Y,40,0,7);c.clip();h.dot(20+439*z,149-190*z+792*z,18*z,'#091b25');c.globalAlpha=1-Math.max(0,(k-.55)/.45);h.dot(X,Y+4*k,14*z*(1-.45*k),'#e8eef0');h.dot(X-3,Y-3+4*k,6*z*(1-.45*k),'#ffffff');c.restore()}`;
const palabras = (esc, L) => L.map(([s, t0, t1, x, y, tam, color, giro, ancho]) => { const el = ancla(esc, x, y, grito(s, { tam, color })); ajusta(el, ancho || 880); return { el, t0, t1, giro }; });
const muevePalabras = (L, t, amp = 0) => L.forEach((v, i) => { const u = t - v.t0, [x, y] = temblor(t, amp, i); pon(v.el, u < 0 || t >= v.t1 ? { o: 0 } : { s: golpea(u, 1.9), r: v.giro, x, y }); });

const E = [];
E.push({ id: 'S1', a: 0, b: 9, viejo: 'S1' }, { id: 'S2', a: 9, b: 12, viejo: 'S2' });

// ── sala de espera real ──
E.push({ id: 'L1', a: 12, b: 21, flash: [.5, .2],
  sala(x, p) {
    const T1 = [142, 70, 2.35], T2 = [150, 345, 2.15], F = [270, 480, 1], a = inOut(tramo(x, .95, .42)), b = inOut(tramo(x, 2.28, .3)), m = (A, B, k) => A.map((v, i) => lerp(v, B[i], k));
    let cam = m(m(T1, T2, a), F, b); cam[2] *= 1 + .35 * Math.exp(-x * 14) + .02 * Math.sin(x * 3) * (1 - b); if (x > 1.77 && x < 2.3) cam[2] *= 1 + .16 * Math.exp(-(x - 1.77) * 12);
    const toca = 2.72, listo = x >= toca; cam.push(lerp(-4, 3, a) * (1 - b));
    return pool({ t: x, lobby: [listo, true], voz: x < 2.3 ? null : 1, cam, dedo: x > toca - .22 && x < toca + .26 ? (x - toca + .22) / .48 : null, encima: toque });
  },
  arma(esc) {
    this.r = rayos(esc, 455, 905, 330, 900, 26, AMA, 26, 5);
    this.s = subtitulos(esc, [[.12, .5, [['He', .12], ['named', .27]]], [.5, 1.7, [['himself…', .5]]]], 1500, 210);
    this.p = palabras(esc, [['POOL', 1.77, 2.62, 510, 1230, 330, '#fff', -5], ['GOD', 2.08, 2.62, 510, 1500, 380, AMA, 4]]);
    this.l = ancla(esc, 510, 1330, etiqueta('real lobby. real friends.', { tam: 70, fondo: TINTA, color: '#fff', sombra: NAR }));
  },
  dibuja(x) { mueveSubtitulos(this.s, x); const g = x > 2.08 ? 2.08 : 1.77; muevePalabras(this.p, x, 20 * Math.exp(-(x - g) * 10)); const u = x - 1.77; pon(this.r, u < 0 || x > 2.62 ? { o: 0 } : { r: u * 60, s: lerp(.8, 1.05, outQuint(clamp(u / .2))), o: .8 }); pon(this.l, { o: 0 }); },
});

// ── la partida real, apuntando ──
E.push({ id: 'L2', a: 21, b: 27,
  sala(x, p) {
    const k = clamp(x / 1.25), ang = -.864 + .42 * (1 - k) * Math.sin(x * 6.2 + .6), z = tramo(x, 1.72, .37), d = inCubic(z);
    return pool({ t: x, voz: x > .15 && x < 2.02 ? 1 : null, linea: x > .15 ? 'Bro, he is LOCKED in!' : '', blanca: BL, bolas: [[8, ...OCHO]], angulo: ang, fuerza: lerp(520, 1500, outCubic(tramo(x, .5, 1.1))) + 40 * Math.sin(x * 9), lupa: [lerp(270, 160, d), lerp(501, 693, d), 1 + .06 * x + .35 * Math.exp(-x * 16) + 3.4 * d, -10 * d] });
  } });

// ── el 3D sale de la tarjeta del juego ──
E.push({ id: 'S3', a: 27, b: 29, tres: 'S3', sala: x => pool({ hueco: inOut(tramo(x, .1, .42)), t: x, voz: 1, linea: 'Bro, he is LOCKED in!' }) });
E.push({ id: 'S4', a: 29, b: 31, tres: 'S4', sala: tira() }, { id: 'S5', a: 31, b: 33, tres: 'S5', viejo: 'C5', sala: tira() });
E.push({ id: 'S6', a: 33, b: 40, tres: 'S6', viejo: 'C6', sala: tira('todo', { voz: 0 }) }, { id: 'S7', a: 40, b: 42, tres: 'S7', viejo: 'C7' });
E.push({ id: 'S8', a: 42, b: 49, tres: 'S8', viejo: 'C8', sala: tira('abajo', { voz: 0 }) }, { id: 'S9', a: 49, b: 52, tres: 'S9', viejo: 'C9', flash: [.75] });
E.push({ id: 'S10', a: 52, b: 57, tres: 'S10', viejo: 'C10', flash: [.75] }, { id: 'S11', a: 57, b: 61, tres: 'S11', viejo: 'C11' }, { id: 'S12', a: 61, b: 63, tres: 'S12', viejo: 'C12' });

// ── la blanca sigue rodando… en la mesa real ──
const W0 = 7.3 * P, WAIT = [[0, 'wait.'], [.87, 'wait'], [1.33, 'wait'], [1.72, 'wait'], [2.0, 'WAIT!']], CAE = 14.4 * P;
E.push({ id: 'B1', a: 63, b: 84, flash: [.35],
  sala(x, p) {
    const tj = x < 11 * P ? lerp(.53, 1.11, Math.pow(p / 11, .85)) : x < 13.6 * P ? lerp(1.11, 1.17, (p - 11) / 2.6) : lerp(1.17, 1.26, inCubic(clamp((p - 13.6) / .8))), b = en(tj), h = x >= CAE ? clamp((x - CAE) / .3) : null;
    const X = 20 + b[0] * .9259, Y = 149 - 175.9 + b[1] * .9259, k1 = inOut(tramo(p, 2.6, 2.4)), k2 = inOut(tramo(p, 7.2, 6.4)), fuera = p >= 16.6, g = x - CAE;
    let z = 1.0 + .75 * k1 + 1.9 * k2 + (g > 0 ? .9 * Math.exp(-g * 9) : 0), cxy = [lerp(270, X, Math.max(k1 * .8, k2)), lerp(501, Y, Math.max(k1 * .85, k2))], giro = -5 * k2 + (g > 0 ? 3 * Math.exp(-g * 6) * Math.sin(g * 60) : 0);
    if (fuera) { z = 1; cxy = [270, 501]; giro = 0; } const s = p > 7 && !fuera ? temblor(x, 1.2 * k2 + (g > 0 ? 9 * Math.exp(-g * 3) : 0), 2) : [0, 0];
    const tu = p > .9 && p < 7.2, ella = x >= W0 && x < CAE;
    return pool({ t: x, voz: tu ? 0 : ella ? 1 : g > 0 && !fuera ? (Math.floor(g * 9) % 2) : fuera ? 1 : null, linea: tu ? (p > 4.2 ? 'The white ball.' : 'Uh… guys?') : ella ? 'Wait. Wait, wait, wait, WAIT!' : fuera ? '' : g > 0 ? 'NOOOOOO!' : '', blanca: b, adentro: h != null ? 1 : 0, hundida: h, bolas: [], rodando: 1, turno: 0,
      lupa: [cxy[0] + s[0], cxy[1] + s[1], z, giro], encima: cae, regalo: p > 17.2 ? [1, 0, 4, 1] : null });
  },
  arma(esc) {
    this.a = palabras(esc, [['uh…', 1 * P, 2.6 * P, 510, 640, 190, '#fff', -4], ['guys?', 2.6 * P, 4.3 * P, 510, 640, 230, '#fff', 3], ['the white', 4.3 * P, 5.9 * P, 510, 640, 180, '#fff', -3], ['BALL.', 5.9 * P, 7.3 * P, 510, 640, 260, AMA, 3]]);
    this.w = WAIT.map(([t, s], i) => ({ el: (() => { const e = ancla(esc, 510, 700 + (i % 2 ? 70 : -40), grito(s, { tam: 170 + i * 45, color: i === 4 ? '#FF4B3E' : i % 2 ? AMA : '#fff' })); ajusta(e, 500 + i * 100); return e; })(), t0: W0 + t, t1: i < 4 ? W0 + WAIT[i + 1][0] : CAE, giro: i % 2 ? 5 : -5 }));
    this.r = rayos(esc, 540, 900, 520, 1300, 40, '#fff', 20, 8); this.n = ancla(esc, 510, 860, grito('NOOOO', { tam: 330, color: '#FF4B3E' })); ajusta(this.n, 900);
    this.g = ancla(esc, 510, 1010, etiqueta('…she sent a gift', { tam: 92 })); ajusta(this.g, 800);
    this.neg = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:#000;opacity:0');
  },
  dibuja(x, p) {
    muevePalabras(this.a, x); muevePalabras(this.w, x, p > 7.2 ? 3 + 9 * tramo(x, W0, 2.4) : 0); const g = x - CAE - .06, [sx, sy] = temblor(x, 20, 3);
    pon(this.n, g < 0 || p >= 16.6 ? { o: 0 } : { s: golpea(g, 2.6) * (1 + .12 * g), r: -6, x: sx, y: sy }); pon(this.r, g < 0 || p >= 16.6 ? { o: 0 } : { r: Math.floor(g * 15) * 7, s: 1, sy: 1.4, o: .8 });
    const u = x - 17.9 * P; pon(this.g, u < 0 ? { o: 0 } : { s: golpea(u, 1.6), r: -3 });
  } });

// ── resultado real ──
E.push({ id: 'R1', a: 84, b: 94,
  sala(x, p) { const k = outBack(tramo(x, 0, .42), 1.1), z = inOut(tramo(p, 3.6, 1.6)), z2 = p >= 6 ? .1 * Math.exp(-(p - 6) * 2.5) : 0; return pool({ t: x, voz: null, blanca: [0, 0], adentro: 1, rodando: 1, bolas: [], fin: { orden: [1, 0], sube: k }, cam: [270, lerp(480, 640, z), 1 + .16 * z + .012 * p + z2, -2 * z] }); },
  arma(esc) {
    this.v = ancla(esc, 510, 400, grito('SECOND PLACE…', { tam: 200, color: '#fff' })); ajusta(this.v, 900);
    this.o = ancla(esc, 520, 1500, etiqueta('…OUT OF 2', { tam: 190, fondo: NAR, color: '#fff', sombra: TINTA })); ajusta(this.o, 860);
  },
  dibuja(x, p) { const u = x - 1.2 * P, w = x - 6 * P, [a, b] = temblor(x, 24 * Math.exp(-Math.max(w, 0) * 11) * (w > 0), 1); pon(this.v, u < 0 ? { o: 0 } : { s: golpea(u, 1.6), r: -3, o: 1 }); pon(this.o, w < 0 ? { o: 0 } : { s: golpea(w, 3), r: -7, x: a, y: b }); } });
E.push({ id: 'S17', a: 94, b: 99, viejo: 'S17', tiempo: x => x * .8 });

// ── Rezona Voice Room ──
const tel = (esc, w, x, y) => { const h = w * 16 / 9, a = ancla(esc, x, y, `<div style="width:${w}px;height:${h}px;border-radius:${w * .09}px;border:${Math.max(6, w * .022)}px solid #1b1b22;box-shadow:0 0 0 3px #4a4a55,${w * .05}px ${w * .07}px 0 rgba(0,0,0,.45);overflow:hidden;background:#000"><canvas width="${Math.min(1080, w * 1.6) | 0}" height="${(Math.min(1080, w * 1.6) * 16 / 9) | 0}" style="width:100%;height:100%;display:block"></canvas></div>`); a.cv = a.querySelector('canvas'); return a; };
E.push({ id: 'M1', a: 99, b: 103, flash: [.6, .2],
  arma(esc) { this.f = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:' + NAR); this.fr = franjas(this.f, [[-80, 210, MARRON], [170, 90, AMA], [800, 90, AMA], [930, 260, MARRON]]); this.t = tel(esc, 640, 540, 1180);
    this.a = ancla(esc, 510, 215, etiqueta('Rezona', { tam: 120, fondo: TINTA, color: '#fff', sombra: AMA })); this.b = ancla(esc, 510, 405, grito('Voice Room', { tam: 230, color: '#fff' })); ajusta(this.b, 930); },
  async dibuja(x, p) { this.fr.style.transform = `translateX(${x * 60}px)`; const u = tramo(x, 0, .3); this.t.style.transform = `perspective(1600px) translateY(${lerp(900, 0, outBack(u, 1.5))}px) rotateY(${lerp(-60, -14 + 9 * x, outCubic(u))}deg) rotateZ(${lerp(14, 3, u)}deg)`;
    await miniSala(this.t.cv, 'cards', { n: 4, t: x, lobby: [p > 2.6, p > .4, p > 1, p > 1.7], voz: Math.floor(p * 1.5) % 4 });
    pon(this.a, { s: golpea(x, 1.6), r: -4 }); const w = x - .40; pon(this.b, w < 0 ? { o: 0 } : { s: golpea(w, 2), r: -3 }); } });
const SEIS = [['pool', '8-Ball Pool', 4.4], ['cards', 'One Card', 4.6], ['draw', 'Draw Guess', 7.2], ['dom', 'Dominoes', 7.4], ['jack', 'Jackaroo', 5.2], ['knife', 'Knife Challenge', 5.4]];
E.push({ id: 'M2', a: 103, b: 106,
  arma(esc) { const f = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:' + TINTA); this.fr = franjas(f, [[-60, 200, MARRON], [300, 60, NAR], [760, 60, NAR], [900, 240, MARRON]]);
    this.t = SEIS.map(([k, n, t0], i) => { const x = 195 + (i % 3) * 345, y = 760 + (i / 3 | 0) * 690, a = tel(esc, 316, x, y); return { a, k, t0, x, y }; }); this.h = ancla(esc, 510, 225, grito('6 GAMES', { tam: 260, color: AMA })); ajusta(this.h, 860); },
  async dibuja(x, p) { this.fr.style.transform = `translateX(${-x * 60}px)`; pon(this.h, { s: golpea(x - .02, 1.7), r: -3 });
    for (const [i, o] of this.t.entries()) { const u = p - i * .3; pon(o.a, u < 0 ? { o: 0 } : { s: lerp(.4, 1, outBack(tramo(u, 0, .7), 2)), r: (i % 2 ? 2.5 : -2.5) + 2 * Math.sin(p * 2 + i), y: 0 }); if (u >= 0) await miniSala(o.a.cv, o.k, { n: { pool: 2, cards: 4, draw: 6, dom: 4, jack: 4, knife: 6 }[o.k], libre: 1, t: x, T: o.t0 + x, voz: (i + Math.floor(p)) % 2, artista: 1 }); } } });
E.push({ id: 'M3', a: 106, b: 110,
  sala(x, p) { const q = Math.floor(p * 2 + .001), n = clamp(2 + q, 2, 6), g = p - q / 2; return { juego: 'cards', n, t: x, lobby: Array.from({ length: 6 }, (_, i) => i < n - (p < 2.9 ? 1 : 0)), voz: n - 1, cam: [270, 480, 1 + .02 * x + (q < 5 ? .05 * Math.exp(-g * 8) : 0), 0] }; },
  arma(esc) { this.a = ancla(esc, 510, 1282, etiqueta('up to', { tam: 92, fondo: NAR, color: '#fff', sombra: TINTA })); this.n = [2, 3, 4, 5, 6].map(i => ancla(esc, 510, 1475, grito(i + ' friends', { tam: 220, color: i === 6 ? AMA : '#fff' }))); this.n.forEach(e => ajusta(e, 860)); },
  dibuja(x, p) { pon(this.a, { r: -3, s: golpea(x, 1.4) }); const n = clamp(Math.floor(p * 2 + .001), 0, 4); this.n.forEach((e, i) => { const u = x - i * P / 2; pon(e, i !== n ? { o: 0 } : { s: golpea(u, 1.5) * (i === 4 ? 1.06 : 1), r: i % 2 ? 2 : -3 }); }); } });
E.push({ id: 'M4', a: 110, b: 114,
  async arma(esc, r) { const im = await cargaImagen(r.amigos); this.c = Array.from({ length: 6 }, (_, i) => { const c = i % 2, f = i / 2 | 0, d = crea(esc, `left:${c * 540}px;top:${f * 640}px;width:540px;height:640px;overflow:hidden`), k = 1.02, X = (i % 3) * 683, Y = (i / 3 | 0) * 1024, h = crea(d, `left:-80px;top:-180px;width:${683 * k}px;height:${1024 * k}px;transform-origin:50% 48%;background:url('${im.src}') ${-X * k}px ${-Y * k}px/${2048 * k}px auto no-repeat`); return h; });
    this.a = ancla(esc, 510, 640, grito('EVERYBODY', { tam: 210, color: '#fff' })); this.b = ancla(esc, 510, 960, grito('YELLING', { tam: 330, color: AMA })); this.d = ancla(esc, 510, 1280, grito('AT ONCE!', { tam: 270, color: '#fff' })); [this.a, this.b, this.d].forEach((e, i) => ajusta(e, [880, 960, 900][i])); },
  dibuja(x, p) { this.c.forEach((h, i) => { const u = p * 2 + i * .37, k = Math.exp(-(u % 1) * 3.2), [a, b] = temblor(x, 10 + 14 * tramo(p, 1, 3), i); h.style.transform = `translate(${a}px,${b}px) scale(${1.06 + .16 * k + .05 * p},${1.06 + .26 * k + .05 * p}) rotate(${(i % 2 ? 1 : -1) * 5 * k}deg)`; });
    [[this.a, .02, -4], [this.b, .38, 3], [this.d, .95, -3]].forEach(([e, t0, r], i) => { const u = x - t0, [a, b] = temblor(x, 7, i + 3); pon(e, u < 0 ? { o: 0 } : { s: golpea(u, 2.2), r, x: a, y: b }); }); } });
E.push({ id: 'S18', a: 114, b: 122, viejo: 'S18', tres: (x, p, i) => ({ dir: 'S18', n: Math.min(i, 82), sobre: 1 }) });

window.VIDEO = { ppm: 172.265625, escenas: E, elenco: { pool: F6.slice(0, 2), seis: F6 }, juegos: { pool: ['8-Ball-Pool', 'pool'], cards: ['One-Card', 'seis'], draw: ['Draw-Guess', 'seis'], dom: ['Dominoes', 'seis'], jack: ['Jackaroo', 'seis'], knife: ['Knife-Challenge', 'seis'] },
  rutas: { amigosS1: 3.6, subsS1: [[0, [['In', 0], ['this', .16]]], [.44, [['Voice', .44, 1], ['Room', .72, 1]]], [1.32, [['everyone', 1.32], ['can', 1.71]]], [2.09, [['play', 2.09]]], [2.35, [['pool…', 2.35, 1]]]] } };
})();
