// Video 2: One Card — «How to lose a friend in 3 seconds». Western trap a 140 ppm, versión ágil (48 tiempos ≈ 20,6 s).
(() => {
const { NAR, AMA, TINTA, clamp, lerp, tramo, outQuint, inCubic, inOut, outBack, temblor, ancla, pon, etiqueta, crea, franjas, grito, ajusta, golpea, rayos } = UTIL;
const P = 60 / 140, F4 = [['Max', 'tu'], ['Kitty', 'kitty'], ['Toby', 'toby'], ['Rezo', 'rezo']], ROJO = '#FF3B30', ROSA = '#FF7AB6';
const base = new URLSearchParams(location.search).get('base') || '/tmp/claude-0/s/229433349297/scratchpad/pool', CARTAS = 'file://' + base + '/cartas/';
// ── partida ya empezada: quién juega y qué carta (0 rojo, 1 azul, 2 verde, 3 amarillo, 4 comodín). A Max le queda una ──
const M0 = [[0, 7], [3, 4], [3, 9], [2, 9], [2, 3]], JUGADAS = [[0, [2, 3]], [1, [2, '↺']], [3, [2, 6]], [0, [2, 9]], [2, [3, 9]], [0, [3, 9]], [1, [3, 4]], [0, [3, 4]], [2, [0, 4]]], PASO = .42, VUELO = .16;
const cards = o => ({ juego: 'cards', n: 4, t: 1, yo: 0, id: '140140', pila: [[0, 4]], manos: [[[0, 7]], [[1, 1], [2, 2]], [[1, 1], [1, 2], [1, 3]], [[4, '+4'], [4, '+4'], [4, '+4']]], turno: 0, ...o });
const partida = p => { const mano = M0.map(c => [...c]), cu = [5, 4, 4, 5], n = Math.min(Math.floor(p / PASO), JUGADAS.length); let pila = [2, 8]; for (let i = 0; i < n; i++) { const [q, c] = JUGADAS[i]; if (q === 0) { const j = mano.findIndex(m => m[0] === c[0] && m[1] === c[1]); if (j >= 0) mano.splice(j, 1); } else cu[q]--; pila = c; } return { mano, cu, n, pila, ant: n > 1 ? JUGADAS[n - 2][1] : [2, 8], u: (p - n * PASO) * P }; };
const larga = k => [[0, 7], ...Array.from({ length: Math.max(k - 1, 0) }, (_, i) => [[1, 2], [3, 6], [2, 1], [0, 3], [1, 9], [2, 7], [3, 1], [0, 9], [1, 6], [2, 4], [3, 8], [0, 2]][i])];
const palabras = (esc, L) => L.map(([s, t0, t1, x, y, tam, color, giro, ancho]) => { const el = ancla(esc, x, y, grito(s, { tam, color })); ajusta(el, ancho || 880); return { el, t0, t1, giro }; });
const mueve = (L, t, amp = 0) => L.forEach((v, i) => { const u = t - v.t0, [x, y] = temblor(t, amp, i); pon(v.el, u < 0 || t >= v.t1 ? { o: 0 } : { s: golpea(u, 1.9) * (1 + .03 * u), r: v.giro, x, y }); });
const barras = esc => [0, 1].map(i => crea(esc, `left:0;${i ? 'bottom' : 'top'}:0;width:1080px;height:330px;background:#0B0B12`));
const abre = (b, k) => b.forEach((d, i) => { d.style.transform = `translateY(${(i ? 1 : -1) * 330 * (1 - k)}px)`; });
const cartaImg = (esc, n, x, y, w) => ancla(esc, x, y, `<img src="${CARTAS}${n}.png" style="width:${w}px;display:block;filter:drop-shadow(18px 24px 0 rgba(0,0,0,.45))">`);
const tira = (partes, o = {}) => (x, p) => cards({ hueco: 1, partes, t: x, voz: null, ...o });
const toma = (dir, vel = 1, o = {}) => (x, p, i) => ({ dir, n: Math.floor(i * vel + .5), ...o });
const E = [];

// ── gancho: el duelo ──
E.push({ id: 'H1', a: 0, b: 2, tres: toma('O1'), arma(esc) { this.b = barras(esc); this.p = palabras(esc, [['THIS IS HOW', 0, .38, 510, 330, 190, '#fff', -3], ['YOU LOSE', .38, 9, 510, 330, 220, '#fff', 3]]); }, dibuja(x) { abre(this.b, .62); mueve(this.p, x); } });
E.push({ id: 'H2', a: 2, b: 3, tres: toma('O2', 1.6), arma(esc) { this.b = barras(esc); this.p = palabras(esc, [['A FRIEND', 0, 9, 510, 1480, 260, AMA, 3]]); }, dibuja(x) { abre(this.b, 1.25 - .25 * outQuint(clamp(x / .2))); mueve(this.p, x); } });
E.push({ id: 'H3', a: 3, b: 5, tres: toma('O3'), arma(esc) { this.b = barras(esc); this.p = palabras(esc, [['IN 3', .04, .40, 510, 1480, 300, '#fff', -3], ['SECONDS.', .40, 9, 510, 1480, 270, ROJO, -4]]); }, dibuja(x) { abre(this.b, (1.25 - .25 * outQuint(clamp(x / .2))) * (1 - inCubic(tramo(x, .66, .19)))); mueve(this.p, x, 4); } });

// ── la sala: todos listos, todos amigos ──
E.push({ id: 'L1', a: 5, b: 8, flash: [.6, .25],
  sala(x, p) { const z = inOut(tramo(p, 1.2, 1.5)); return cards({ lobby: [p > 1.5, p > .3, p > .7, p > 1.1], t: x, voz: 1, linea: 'Love you guys!', cam: [270, lerp(480, 400, z), 1 + .26 * z + .22 * Math.exp(-x * 14), 2 * z] }); },
  arma(esc) { this.h = ancla(esc, 510, 1250, etiqueta('best friends', { tam: 118, fondo: '#fff' })); this.c = ancla(esc, 510, 1410, etiqueta('since 2019', { tam: 90, fondo: TINTA, color: '#fff' })); },
  dibuja(x) { const u = x - .10, w = x - .46; pon(this.h, u < 0 ? { o: 0 } : { s: golpea(u, 1.6), r: -3 }); pon(this.c, w < 0 ? { o: 0 } : { s: golpea(w, 1.6), r: 2 }); } });

// ── partida real a mil: a Max se le van las cartas ──
E.push({ id: 'G1', a: 8, b: 12, flash: [.45],
  sala(x, p) {
    const g = partida(p), j = g.n > 0 ? JUGADAS[g.n - 1] : null, vol = j && g.u < VUELO, k = Math.exp(-((p % 1) * P) * 9), sig = JUGADAS[g.n] ? JUGADAS[g.n][0] : 3;
    return cards({ t: x, voz: Math.floor(p * 1.6) % 4, pila: [vol ? g.ant : g.pila], manos: [g.mano, larga(g.cu[1] + 1).slice(1), larga(g.cu[2] + 1).slice(1), larga(g.cu[3] + 1).slice(1)], turno: j && g.u < VUELO ? j[0] : sig, sentido: g.n > 1 ? -1 : 1, vuela: vol ? { de: j[0], carta: j[1], t: 7 + x - g.u * 3.3 } : null, T: 7 + x, lupa: [270, lerp(501, 565, tramo(p, 1.5, 2)), 1.02 + .06 * k + .24 * inOut(tramo(p, 1.4, 2)), Math.sin(p * 2.2) * 1.8] });
  },
  arma(esc) { this.n = [4, 3, 2, 1].map(n => ancla(esc, 510, 1235, grito(n + (n > 1 ? ' cards' : ' LEFT!'), { tam: n > 1 ? 180 : 290, color: n > 1 ? '#fff' : AMA }))); },
  dibuja(x, p) { const T0 = [0, 3, 5, 7].map(k => (k + 1) * PASO); let a = -1; T0.forEach((t, i) => { if (p >= t) a = i; }); this.n.forEach((e, i) => { const u = (p - T0[i]) * P; pon(e, i !== a ? { o: 0 } : { s: golpea(u, 2), r: i % 2 ? 4 : -4 }); }); } });

// ── «ONE!», y ya festeja ──
E.push({ id: 'U1', a: 12, b: 14, tres: toma('O5', 1.2), flash: [.8, .3], sala: tira('todo', { voz: 0, linea: 'ONE! One card left!' }),
  arma(esc) { this.r = rayos(esc, 540, 900, 600, 1300, 34, AMA, 30, 6); this.p = palabras(esc, [['ONE!', .0, 9, 510, 1400, 430, AMA, -6]]); },
  dibuja(x) { mueve(this.p, x, x < .4 ? 10 : 3); pon(this.r, x > .4 ? { o: 0 } : { r: Math.floor(x * 15) * 9, s: 1, sy: 1.4, o: .9 * (1 - x / .4) }); } });
E.push({ id: 'U2', a: 14, b: 16, tres: toma('O6'), sala: tira('todo', { voz: 0, linea: "I'm gonna WIN!" }), arma(esc) { this.p = palabras(esc, [["I'm gonna", 0, .26, 510, 1400, 200, '#fff', -3], ['WIN!', .26, 9, 510, 1400, 420, AMA, 4]]); }, dibuja(x) { mueve(this.p, x, 6); } });
E.push({ id: 'U3', a: 16, b: 18, tres: toma('O7', 1.25), sala: tira('todo', { voz: 3, linea: 'Are you, though?' }), arma(esc) { this.p = palabras(esc, [['are you,', .02, .50, 510, 1400, 190, '#fff', -2], ['though?', .50, 9, 510, 1400, 250, '#fff', 2]]); }, dibuja(x) { mueve(this.p, x); } });
E.push({ id: 'U4', a: 18, b: 20, tres: toma('O8', 1.35), arma(esc) { this.a = ancla(esc, 510, 330, grito('+4', { tam: 430, color: '#fff' })); this.b = ancla(esc, 510, 330, grito('+4 +4 +4', { tam: 330, color: ROJO })); ajusta(this.b, 960); }, dibuja(x) { const u = x - .22, w = x - .66, [a, b] = temblor(x, 14 * Math.exp(-Math.max(w, 0) * 8) * (w > 0), 2); pon(this.a, u < 0 || w >= 0 ? { o: 0 } : { s: golpea(u, 2.2), r: -5 }); pon(this.b, w < 0 ? { o: 0 } : { s: golpea(w, 2.2), r: -4, x: a, y: b }); } });
E.push({ id: 'U5', a: 20, b: 22, tres: toma('O9', 1, { quieto: 1 }), sala: tira('abajo', { voz: 0, linea: 'No, no, no, no!' }), arma(esc) { this.p = palabras(esc, [['no', 0, .26, 510, 380, 180, '#fff', -5], ['no', .26, .46, 510, 380, 250, AMA, 5], ['no', .46, .66, 510, 380, 330, '#fff', -5], ['NO!', .66, 9, 510, 380, 450, ROJO, 5]]); }, dibuja(x) { mueve(this.p, x, 4 + 14 * x); } });

// ── el +4 gigante → la sala real cuenta ──
const golpe4 = (id, a, b, de, a_, texto) => E.push({ id, a, b, flash: [.9, .5],
  sala(x, p) { const n = Math.round(lerp(de, a_, clamp((p - .55) / .7))), s = p > .5 ? temblor(x, 8 * Math.exp(-(p - .5) * 1.8), 3) : [0, 0]; return cards({ t: x, voz: 0, linea: texto, pila: [[4, '+4']], manos: [larga(n), [[1, 1], [2, 2]], [[1, 1], [1, 2], [1, 3]], Array.from({ length: a_ === 5 ? 2 : 0 }, () => [4, '+4'])], turno: 3, lupa: [270 + s[0], 600 + s[1], 1.12 + .1 * Math.exp(-Math.max(p - .5, 0) * 3), a_ === 5 ? 2 : -2] }); },
  arma(esc) { this.f = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:' + (a_ === 5 ? NAR : ROJO)); this.r = rayos(esc, 540, 960, 420, 1300, 40, '#fff', 40, a_); this.c = cartaImg(esc, 'mas4', 540, 960, 900); this.n = ancla(esc, 510, 640, grito(`${de} → ${a_}`, { tam: 330, color: a_ === 13 ? ROJO : AMA })); ajusta(this.n, 900); this.t = ancla(esc, 510, 1330, etiqueta(a_ === 5 ? 'plus four' : 'THIRTEEN cards', { tam: 110, fondo: TINTA, color: '#fff' })); ajusta(this.t, 860); },
  dibuja(x) { const f = x < .235, i = Math.floor(x * 30 + .01), [a, b_] = temblor(x, 46 * Math.exp(-x * 9), a_); [this.f, this.r, this.c].forEach(e => { e.style.visibility = f ? '' : 'hidden'; }); if (f) { pon(this.r, { r: i * 11, s: 1, o: 1 }); pon(this.c, { s: [1.9, 1.22, .94, 1.03, .99, 1, 1.02][Math.min(i, 6)], r: (a_ === 5 ? -7 : 7) + 2 * Math.sin(i * 2), x: a, y: b_ }); } const u = x - .24; pon(this.n, u < 0 ? { o: 0 } : { s: golpea(u, 2), r: -4 }); pon(this.t, u < .10 ? { o: 0 } : { s: golpea(u - .10, 1.6), r: 3 }); } });
golpe4('P1', 22, 24, 1, 5, 'NO!');
E.push({ id: 'U6', a: 24, b: 26, tres: toma('O10'), sala: tira('abajo', { voz: 0, linea: 'ANOTHER one?!' }), arma(esc) { this.p = palabras(esc, [['ANOTHER', .10, .44, 510, 330, 260, '#fff', -4], ['ONE?!', .44, 9, 510, 330, 340, AMA, 4]]); }, dibuja(x) { mueve(this.p, x, 6); } });
golpe4('P2', 26, 28, 9, 13, 'THREE?!');
E.push({ id: 'U7', a: 28, b: 32, tres: toma('O11', 1.6), flash: [.6], sala: tira('abajo', { voz: 0, linea: 'WHYYYYYYYY!' }), arma(esc) { this.r = rayos(esc, 540, 860, 640, 1300, 40, '#fff', 14, 12); this.l = [...'WHYYYYYYYY'].map((c, i) => ancla(esc, 0, 0, grito(c, { tam: 250, color: i < 3 ? '#fff' : AMA }))); }, dibuja(x) {
  this.l.forEach((e, i) => { const u = x - (i < 3 ? .02 : .10 + (i - 3) * .15), c = i % 5, [a, b] = temblor(x, 5 + 11 * tramo(x, 0, 1.5), i); pon(e, u < 0 ? { o: 0 } : { x: 160 + c * 176 + a, y: 250 + (i < 5 ? 0 : 235) - 40 * Math.sin(c * .9 + 1 + x * 3) + b, s: golpea(u, 2.2) * (1 + .12 * Math.sin(x * 9 + i)), r: (c - 2) * 5 }); });
  pon(this.r, { r: Math.floor(x * 15) * 7, s: 1.05, sy: 1.45, o: .55 }); } });
E.push({ id: 'U8', a: 32, b: 35, tres: toma('O12'), sala: tira('todo', { voz: 3, linea: 'Love you, bestie!' }), arma(esc) { this.p = palabras(esc, [['love you,', .04, .66, 510, 1325, 200, '#fff', -3], ['BESTIE!', .66, 9, 510, 1325, 290, ROSA, 3]]); }, dibuja(x) { mueve(this.p, x); } });

// ── resultado real ──
E.push({ id: 'R1', a: 35, b: 38,
  sala(x, p) { return cards({ t: x, voz: null, pila: [[4, '+4']], manos: [larga(13), [[1, 1]], [[1, 1], [1, 2]], []], fin: { orden: [3, 1, 2, 0], puntos: ['13 left', '1 left', '2 left', '0 left'], sube: outBack(tramo(x, 0, .26), 1.1) }, cam: [270, 480 + 60 * inOut(tramo(p, .8, 1.6)), 1 + .10 * inOut(tramo(p, .8, 1.6)), 0] }); },
  arma(esc) { this.p = palabras(esc, [['ZERO', .10, 9, 510, 290, 330, ROJO, -4], ['FRIENDS.', .44, 9, 510, 530, 250, '#fff', 3]]); },
  dibuja(x) { mueve(this.p, x, 3); } });

// ── cierre ──
E.push({ id: 'C1', a: 38, b: 48, flash: [.6, .2], tres: (x, p, i) => ({ dir: 'O13', sobre: 1, n: Math.min(Math.round((x % (4 * P)) * 30), 51) }),
  arma(esc) { const f = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:linear-gradient(180deg,#241263 0,#5B2496 26%,#B8337F 44%,#FF6F4E 58%,#FFB84D 66%,#A9577A 66.2%,#6A2A6B 100%)'); this.sol = crea(f, 'left:240px;top:760px;width:600px;height:600px;border-radius:50%;background:#FFE9A8;box-shadow:0 0 120px #FFD873'); crea(f, 'left:0;top:1267px;width:1080px;height:660px;background:linear-gradient(180deg,#A9577A,#5A2C6E)'); this.fr = franjas(f, [[-120, 60, 'rgba(255,255,255,.07)'], [260, 120, 'rgba(255,255,255,.06)'], [820, 60, 'rgba(255,255,255,.07)']]);
    this.a = ancla(esc, 510, 165, etiqueta('Rezona', { tam: 112, fondo: NAR, color: '#fff', sombra: '#fff' })); this.b = ancla(esc, 510, 400, grito('Voice', { tam: 270, color: '#fff' })); this.c = ancla(esc, 510, 620, grito('Room', { tam: 270, color: AMA })); this.et1 = ancla(esc, 510, 820, etiqueta('bring your friends…', { tam: 76 })); this.et2 = ancla(esc, 510, 938, etiqueta('leave with enemies.', { tam: 76, fondo: TINTA, color: '#fff', sombra: ROJO }));
    this.bt = ancla(esc, 510, 1075, `<div style="font:800 58px/1 PopVR;color:#fff;background:${NAR};border:6px solid #fff;border-radius:70px;padding:28px 54px;white-space:nowrap;box-shadow:0 12px 0 rgba(0,0,0,.35)">Open Rezona & jump in</div>`); },
  dibuja(x, p) { this.fr.style.transform = `translateX(${x * 40}px)`; this.sol.style.transform = `scale(${1 + .03 * Math.exp(-((p % 1) * P) * 9)})`; const T = [[this.a, 0, -4], [this.b, .42, -3], [this.c, .72, -3], [this.et1, 1.42, -2], [this.et2, 2.86, 2], [this.bt, 2.0, 0]]; T.forEach(([e, t0, r], i) => { const u = x - t0; pon(e, u < 0 ? { o: 0 } : { s: golpea(u, 1.8) * (i === 5 ? 1 + .045 * Math.exp(-((p % 1) * P) * 8) : 1), r }); }); } });

window.VIDEO = { ppm: 140, escenas: E, elenco: { c4: F4 }, juegos: { cards: ['One-Card', 'c4'] } };
})();
