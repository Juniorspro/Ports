// «Pesca en el lago»: mantené apretado para bajar el anzuelo, soltá para recoger. Cuando pique, tocá en lo verde de la barra. 60 segundos.
// La tarde avanza del sol de mediodía al atardecer; el lago tiene patos, velero, lirios, medusas, tortuga, cangrejo y un cofre.
import { ejecutar, W, H, pezSprite, icono, spr, mezcla, lienzo, contorno, PAL } from './motor.js';

const AGUA = 98, DUR = 60, PIE = AGUA - 1;
const TIPOS = {
  sardina: { w: 13, h: 8, c: ['s', 'l', 'b'], v: [42, 62], y: [124, 205], pts: 10, zona: 38, sp: 105 },
  perca: { w: 19, h: 11, c: ['f', 'n', 'g'], v: [26, 40], y: [190, 290], pts: 25, zona: 28, sp: 135 },
  carpa: { w: 28, h: 15, c: ['o', 'c', 'O'], v: [16, 26], y: [265, 365], pts: 50, zona: 20, sp: 165 },
  dorado: { w: 22, h: 11, c: ['y', 'c', 'Y'], v: [58, 78], y: [150, 350], pts: 120, zona: 13, sp: 195 },
};
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const R = (x, c, X, Y, w, h) => { x.fillStyle = PAL[c] || c; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };

// dos versiones (mediodía y atardecer) de cielo y de tierra+agua; se mezclan con el paso del tiempo
function cielo(cols) {
  const c = lienzo(W, AGUA + 2), x = c.getContext('2d'), n = cols.length;
  for (let i = 0; i < n; i++) { const y0 = Math.floor(i * AGUA / n); R(x, cols[i], 0, y0, W, Math.ceil(AGUA / n) + 1); if (i) { x.fillStyle = cols[i]; for (let k = i % 2; k < W; k += 2) x.fillRect(k, y0 - 1, 1, 1); } }
  return c;
}
function tierra(tarde) {
  const c = lienzo(W, H), x = c.getContext('2d'), r = rng(31), tn = (col, a = .3) => (tarde ? mezcla(col, 'm', a) : col);
  // montañas y bosque lejano (dos capas)
  const m1 = tarde ? mezcla('p', 'm', .45) : mezcla('m', 's', .6), m2 = tarde ? mezcla('p', 'g', .35) : mezcla('f', 's', .45), m3 = tarde ? mezcla('k', 'g', .35) : mezcla('g', 's', .35);
  for (let i = 0; i < W; i++) { const h = 20 + Math.sin(i / 19) * 9 + Math.sin(i / 7) * 3; R(x, m1, i, Math.round(AGUA - h - 6), 1, h + 6); if (h > 26) R(x, mezcla(m1, '#ffffff', tarde ? .12 : .25), i, Math.round(AGUA - h - 6), 1, 2); R(x, m2, i, Math.round(AGUA - 9 - Math.sin(i / 11 + 2) * 3), 1, 12); }
  for (let k = 0; k < 15; k++) { const tx = 3 + k * 12 + Math.floor(r() * 6), th = 8 + Math.floor(r() * 5); R(x, m3, tx, AGUA - 7 - th, 4, th); R(x, m3, tx - 1, AGUA - 5 - th, 6, 3); R(x, m3, tx + 1, AGUA - 10 - th, 2, 4); }
  // orilla con juncos
  R(x, tarde ? 'G' : 'g', 0, AGUA - 3, W, 3);
  // agua en bandas de profundidad
  const prof = [['b', 's', .15], ['b', 's', .0], ['B', 'b', .5], ['B', 'b', .2], ['B', 'p', .3], ['B', 'p', .55], ['p', 'k', .15], ['p', 'k', .35]];
  const alto = Math.ceil((H - AGUA) / prof.length);
  prof.forEach(([a, b, t], i) => { const col = tarde ? mezcla(mezcla(a, b, t), i < 3 ? 'i' : 'm', i < 3 ? .3 : .2) : mezcla(a, b, t); R(x, col, 0, AGUA + i * alto, W, alto + 1); if (i) { x.fillStyle = col; for (let k = i % 2; k < W; k += 2) x.fillRect(k, AGUA + i * alto - 1, 1, 1); } });
  // rayos de luz bajo el agua
  x.fillStyle = tarde ? 'rgba(244,150,74,.08)' : 'rgba(191,232,242,.08)'; for (let k = 0; k < 5; k++) { const bx = 40 + k * 34; for (let y = AGUA; y < 300; y++) x.fillRect(Math.round(bx + (y - AGUA) * .35), y, 7 + Math.floor((y - AGUA) / 30), 1); }
  // fondo: arena, rocas, corales y el cofre
  R(x, mezcla('k', 'p', .4), 0, H - 8, W, 8); R(x, mezcla('t', 'k', .6), 0, H - 4, W, 4);
  for (let k = 0; k < 6; k++) { const rx = k * 36 + 6, rh = 8 + Math.floor(r() * 10); R(x, 'p', rx, H - rh, 28, rh); R(x, mezcla('p', 'm', .5), rx + 2, H - rh, 22, 2); }
  for (const [cx, col] of [[16, 'r'], [92, 'i'], [150, 'o'], [58, 'm']]) { const hh = 10 + (cx % 7); R(x, mezcla(col, 'p', .35), cx, H - 8 - hh, 2, hh); R(x, mezcla(col, 'p', .35), cx - 3, H - 8 - hh + 3, 2, 5); R(x, mezcla(col, 'p', .35), cx + 3, H - 8 - hh + 1, 2, 6); R(x, col, cx - 3, H - 8 - hh + 3, 1, 2); R(x, col, cx + 4, H - 8 - hh + 1, 1, 2); R(x, col, cx, H - 8 - hh, 2, 2); }
  // cofre del tesoro
  R(x, 'k', 132, H - 22, 26, 16); R(x, 'D', 133, H - 21, 24, 14); R(x, 'd', 133, H - 21, 24, 5); R(x, 'k', 132, H - 15, 26, 1); R(x, 'y', 143, H - 19, 4, 7); R(x, 'k', 144, H - 16, 2, 3); R(x, 'Y', 133, H - 12, 24, 1); R(x, 'y', 133, H - 20, 24, 1);
  R(x, 'y', 138, H - 8, 2, 2); R(x, 'c', 150, H - 7, 2, 1); R(x, 'y', 160, H - 8, 3, 2);
  return c;
}
const algas = (() => { const r = rng(4); return Array.from({ length: 9 }, (_, i) => ({ x: 6 + i * 21 + Math.floor(r() * 8), h: 18 + Math.floor(r() * 28), f: r() * 6 })); })();
const muelle = () => { const c = lienzo(66, 40), x = c.getContext('2d'); x.fillStyle = PAL.k; x.fillRect(0, 0, 66, 9); x.fillStyle = PAL.T; x.fillRect(0, 0, 65, 7); x.fillStyle = PAL.t; x.fillRect(0, 0, 65, 2); x.fillStyle = PAL.D; for (let i = 0; i < 66; i += 11) x.fillRect(i, 0, 1, 7); x.fillStyle = PAL.k; x.fillRect(0, 7, 65, 1); x.fillStyle = PAL.D; x.fillRect(4, 8, 5, 32); x.fillRect(52, 8, 5, 32); x.fillStyle = PAL.d; x.fillRect(4, 8, 2, 32); x.fillRect(52, 8, 2, 32); return c; };
const flotador = () => icono(7, 8, (g) => { g.d(3, 4, 3, 'k'); g.d(3, 4, 2, 'w'); g.r(1, 5, 5, 2, 'r'); g.r(2, 1, 3, 2, 'r'); g.p(3, 0, 'k'); });
const velero = () => icono(20, 22, (g) => { g.forma((c) => { c.moveTo(10, 1.5); c.lineTo(10, 15); c.lineTo(2.5, 15); c.closePath(); }, 'w'); g.forma((c) => { c.moveTo(11.5, 4); c.lineTo(11.5, 15); c.lineTo(17.5, 15); c.closePath(); }, 'c'); g.r(10, 1, 1, 18, 'k'); g.forma((c) => { c.moveTo(1.5, 16); c.lineTo(18.5, 16); c.lineTo(15.5, 20.5); c.lineTo(4.5, 20.5); c.closePath(); }, 'r'); g.p(10, 0, 'y'); });
const lirio = () => icono(14, 7, (g) => { g.e(7, 4.5, 6.5, 2.2, 'k'); g.e(7, 4.5, 5.5, 1.6, 'f'); g.p(10, 4, 'g'); g.p(9, 2, 'i'); g.p(10, 2, 'w'); g.p(10, 1, 'i'); g.p(4, 4, 'n'); });
const medusa = () => icono(14, 18, (g) => { g.e(7, 6, 6, 5, 'i'); g.r(1, 6, 12, 2, 'i'); g.e(7, 5, 4, 3, 'w'); for (const x of [2, 5, 8, 11]) g.r(x, 9, 1, 8, 'm'); g.p(5, 5, 'k'); g.p(9, 5, 'k'); });
const tortuga = () => icono(30, 16, (g) => { g.e(14, 7, 10, 6, 'k'); g.e(14, 7, 9, 5, 'g'); g.e(14, 6, 6, 3, 'f'); g.r(11, 3, 2, 1, 'n'); g.r(16, 6, 2, 1, 'n'); g.e(25, 7, 4, 3, 'k'); g.e(25, 7, 3, 2, 'f'); g.p(27, 6, 'k'); g.r(6, 11, 5, 3, 'k'); g.r(7, 11, 3, 2, 'f'); g.r(17, 11, 5, 3, 'k'); g.r(18, 11, 3, 2, 'f'); g.r(5, 6, 4, 2, 'f'); });
const cangrejo = () => icono(16, 10, (g) => { g.e(8, 6, 6, 3.5, 'k'); g.e(8, 6, 5, 2.5, 'r'); g.r(1, 0, 3, 3, 'k'); g.r(2, 1, 1, 2, 'r'); g.r(12, 0, 3, 3, 'k'); g.r(13, 1, 1, 2, 'r'); g.r(5, 3, 1, 2, 'w'); g.r(10, 3, 1, 2, 'w'); for (const x of [2, 5, 10, 13]) g.r(x, 8, 1, 2, 'R'); });
const estrellaMar = () => icono(10, 10, (g) => { g.forma((c) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 2 : 4.6, a = -Math.PI / 2 + i * Math.PI / 5; c[i ? 'lineTo' : 'moveTo'](5 + Math.cos(a) * r, 5.4 + Math.sin(a) * r); } c.closePath(); }, 'o'); g.p(5, 4, 'y'); });
const molde = (c1) => contorno(icono(8, 4, (g) => { g.r(0, 1, 5, 2, c1); g.r(5, 0, 3, 4, c1); }), 'k');

export const jugar = (args) => ejecutar(args, {
  id: 'pesca', titulo: 'Pesca en el lago',
  ayuda: ['Mantené apretado para bajar el anzuelo, soltá para subirlo.', 'Cuando pique un pez, tocá justo en lo verde de la barra.'],
  plata: (p) => p / 10,
  metas: [110, 280, 560],
  luz: { sol: [132, 42], radio: 150, tono: '#fff1d6', rayos: 7, largo: 280, bruma: [150, 18, '#e8f6ff'] },
  crear(M) {
    const cieloD = cielo(['s', mezcla('s', 'l', .2), mezcla('s', 'l', .4), mezcla('s', 'l', .6), mezcla('s', 'l', .8), 'l', mezcla('l', 'c', .4), mezcla('l', 'c', .7), mezcla('l', 'c', .9)]);
    const cieloT = cielo([mezcla('B', 'p', .3), mezcla('m', 'b', .3), 'm', mezcla('m', 'i', .5), 'i', mezcla('i', 'o', .5), 'o', mezcla('o', 'y', .4), mezcla('y', 'c', .5)]);
    const tD = tierra(false), tT = tierra(true), mu = muelle(), flot = flotador(), vel = velero(), lir = lirio(), med_ = medusa(), tor = tortuga(), can = cangrejo(), est = estrellaMar(), pato = spr('patito');
    const sp = {}; for (const k in TIPOS) { const t = TIPOS[k]; sp[k] = pezSprite(t.w, t.h, ...t.c); }
    const icPez = contorno(pezSprite(10, 6, 's', 'l', 'b'), 'k');
    const franja = (per, w, fn) => { const c = lienzo(w + per, 4), x = c.getContext('2d'); for (let i = 0; i < w + per; i++) fn(x, i, Math.round(Math.sin(i * 6.2832 / per))); return c; };
    const olasA = franja(56, W, (x, i, o) => { x.fillStyle = PAL.l; x.fillRect(i, 1 + o, 1, 1); x.fillStyle = PAL.s; x.fillRect(i, 2 + o, 1, 1); });
    const olasB = franja(30, W, (x, i, o) => { if (i % 5 < 3) { x.fillStyle = PAL.l; x.fillRect(i, 1 + o, 1, 1); } });
    const escuelaF = molde('k'), escuelaV = (() => { const c = lienzo(escuelaF.width, escuelaF.height), x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(escuelaF, 0, 0); return c; })();
    const rayosC = (() => { const c = lienzo(W + 16, 260), x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.1)'; for (let q = 0; q < 4; q++) { const bx = 30 + q * 44; for (let y = AGUA + 2; y < 250; y++) x.fillRect(Math.round(bx + (y - AGUA) * .3), y, 6 + Math.floor((y - AGUA) / 25), 1); } return c; })();
    const cfgLuci = { tipo: 'luciernagas', n: 9, rect: [70, 60, 110, 50], col: ['y', 'w'], capa: 'frente' };
    const am = M.ambiente([
      { tipo: 'nubes', n: 4, y: [6, 52], vel: [2, 5], w: [24, 42], par: 0, alpha: .95 },
      { tipo: 'pajaros', n: 4, y: [16, 70], vel: [18, 30], col: 'k', pausa: 3 },
      { tipo: 'mariposas', n: 3, rect: [70, 70, 110, 24], col: ['s', 'l', 'f'] },
      { tipo: 'brillos', n: 16, rect: [0, AGUA + 1, W, 7], col: 'w', alpha: .85 },
      { tipo: 'burbujas', n: 16, rect: [0, AGUA + 10, W, H - AGUA - 24], col: 'l', alpha: .8 },
      { tipo: 'polvo', n: 20, rect: [0, AGUA + 6, W, 220], col: ['l', 's', 'c'], alpha: .4 },
    ]);
    const amFrente = M.ambiente([cfgLuci]);
    // el JBuddy en la punta del muelle con la caña; la mano y la punta de la caña salen de su tamaño real
    const A = M.actor(64), med = A.med; A.polvoCol = 't'; A.polvoCol2 = 'T';
    const PX = Math.max(28, Math.ceil(med.w / 2) + 3); // los anchos no se salen de la pantalla
    const MX = Math.round(PX + med.w * .36), MY = Math.round(PIE - med.h * .42);
    const RX = Math.max(74, MX + 26), RY = Math.max(30, MY - 22), HX0 = RX + 2;
    const peces = Array.from({ length: 10 }, () => ({ on: false, tipo: 'sardina', T: TIPOS.sardina, x: 0, y: 0, by: 0, dir: 1, v: 0, ph: 0, est: 'nada', t: 0 }));
    const ondas = Array.from({ length: 6 }, () => ({ on: false, x: 0, t: 0 })); let ondaI = 0;
    const onda = (x) => { const o = ondas[ondaI]; ondaI = (ondaI + 1) % ondas.length; o.on = true; o.x = x; o.t = 0; };
    const S = { hx: 100, hy: AGUA + 4, vy: 0, peces, tiempo: DUR, spawn: 0, bite: null, subiendo: null, atrapados: 0, mant: false, vuelo: null, dentro: false, racha: 0, tick: 99, ocio: 0, aviso: false };
    const vivos = () => { let n = 0; for (const p of peces) if (p.on) n++; return n; };
    const nuevoPez = () => {
      const p = peces.find((q) => !q.on); if (!p) return null;
      const r = Math.random(), tipo = M.t > 6 && r > .91 ? 'dorado' : r < .4 ? 'sardina' : r < .72 ? 'perca' : 'carpa', T = TIPOS[tipo], dir = Math.random() < .5 ? 1 : -1;
      p.on = true; p.tipo = tipo; p.T = T; p.dir = dir; p.x = dir > 0 ? -T.w : W + T.w; p.y = p.by = M.azar(T.y[0], T.y[1]); p.v = M.azar(T.v[0], T.v[1]); p.ph = M.azar(6.28); p.est = 'nada'; p.t = 0;
      return p;
    };
    for (let i = 0; i < 4; i++) { const p = nuevoPez(); p.x = M.azar(20, W - 20); }
    const mantiene = () => S.mant || M.teclas.accion || M.teclas.abajo;
    function fallar() {
      const p = S.bite.pez; p.est = 'huye'; S.bite = null; M.sfx('error'); M.sacudir(1.5, .2); M.flota('¡SE ESCAPÓ!', S.hx, S.hy - 12, 'r'); S.racha = 0;
      A.modo = 'quieto'; A.reaccion('triste', .9); M.sfx('triste');
      M.chispas(S.hx, S.hy, ['s', 'l', 'w'], 8, { vel: 40 });
    }
    function acertar() {
      const b = S.bite, p = b.pez, perfecto = Math.abs(b.c - b.zc) < 3.2;
      p.est = 'colgado'; S.subiendo = { pez: p, perfecto }; S.bite = null; M.sfx('pop');
      A.modo = 'quieto'; A.golpe(.8, 1.22); A.emote('exclama', .5);
      M.estallido(S.hx, S.hy, ['s', 'l', 'w'], 10, 50, 14); if (perfecto) { M.flash('#ffffff', .2); M.flota('¡PERFECTO!', S.hx, S.hy - 18, 'c'); }
    }
    const tocar = () => { if (S.bite.t < .25) return; const b = S.bite; if (Math.abs(b.c - b.zc) <= b.zw / 2) acertar(); else fallar(); };
    return {
      S, A,
      bajar() { if (S.bite) { tocar(); return; } S.mant = true; },
      soltar() { S.mant = false; },
      tecla(k, on) { if (k === 'accion' && on && S.bite) tocar(); },
      actualizar(dt) {
        if (!S.bite) S.tiempo -= dt;
        const t = M.t;
        // peces
        S.spawn -= dt; if (S.spawn <= 0 && vivos() < 6 + Math.min(2, t / 25)) { nuevoPez(); S.spawn = M.azar(.8, 1.8); }
        for (const p of peces) {
          if (!p.on) continue; p.t += dt;
          if (p.est === 'nada') {
            p.x += p.dir * p.v * dt; p.y = p.by + Math.sin(p.t * 1.6 + p.ph) * 5;
            if (p.tipo === 'dorado' && Math.random() < dt * 14) M.chispas(p.x - p.dir * 8, p.y, ['y', 'w'], 1, { vel: 6, grav: -10, vida: .45, forma: 'cruz' });
            if (Math.abs(p.x - S.hx) < 46 && Math.abs(p.by - S.hy) < 70 && !S.subiendo) p.by += Math.sign(S.hy - p.by) * 16 * dt; // curiosidad
            if ((p.dir > 0 && p.x > W + 40) || (p.dir < 0 && p.x < -40)) { p.on = false; continue; }
            if (!S.bite && !S.subiendo && S.hy > AGUA + 8) {
              const hx = S.hx + 1, hy = S.hy + 5;
              if (Math.abs(p.x - p.dir * p.T.w * .35 - hx) < p.T.w * .5 + 3 && Math.abs(p.y - hy) < p.T.h * .5 + 4) {
                p.est = 'pica'; const zw = p.T.zona; S.bite = { pez: p, c: 0, d: 1, t: 0, zw, zc: M.azar(24 + zw / 2, 100 - 24 - zw / 2), sp: p.T.sp * (1 + Math.min(.3, M.t / 200)) };
                M.sfx('alerta'); M.flota('¡PICÓ!', S.hx, S.hy - 12, 'c', 2); M.estallido(S.hx, S.hy, ['w', 'l'], 6, 36, 12);
                A.reaccion('susto', .45); if (p.tipo === 'dorado') M.anunciar('¡PEZ DORADO!', 'y', 150);
              }
            }
          } else if (p.est === 'pica') { p.x += (S.hx - p.dir * p.T.w * .35 - p.x) * 8 * dt; p.y += (S.hy + 3 - p.y) * 8 * dt + Math.sin(M.reloj * 40) * .15; }
          else if (p.est === 'huye') { p.x += p.dir * 200 * dt; if (p.x < -50 || p.x > W + 50) p.on = false; }
        }
        // anzuelo
        if (S.bite) {
          const b = S.bite; b.t += dt; b.c += b.d * b.sp * dt; if (b.c > 100) { b.c = 100; b.d = -1; } else if (b.c < 0) { b.c = 0; b.d = 1; }
          S.vy = 0; if (!A.reac) A.modo = 'agachado'; // se planta y tira
          if (b.t > 3.2) fallar();
        } else if (S.subiendo) {
          S.vy = -230; S.hy += S.vy * dt; const p = S.subiendo.pez; p.x += (S.hx - p.dir * p.T.w * .35 - p.x) * 10 * dt; p.y = S.hy + 3;
          if (S.hy <= AGUA + 3) {
            S.hy = AGUA + 3;
            S.vuelo = { x0: p.x, y0: AGUA, t: 0, perfecto: S.subiendo.perfecto, tipo: p.tipo };
            M.sfx('splash'); M.estallido(S.hx, AGUA, ['s', 'l', 'w'], 14, 70, 16); M.chispas(S.hx, AGUA, ['w', 'l'], 10, { vel: 80, ang: -1.57, abre: 1.4, grav: 240, vida: .6 });
            onda(S.hx); p.on = false; S.subiendo = null;
          }
        } else {
          const ob = mantiene() ? 88 : -165; S.vy += (ob - S.vy) * Math.min(1, 10 * dt); S.hy = Math.max(AGUA + 4, Math.min(H - 14, S.hy + S.vy * dt));
          if (M.ptr.abajo) S.hx += (Math.max(HX0, Math.min(W - 12, M.ptr.x)) - S.hx) * Math.min(1, 3.5 * dt);
          const dir = (M.teclas.der ? 1 : 0) - (M.teclas.izq ? 1 : 0); S.hx = Math.max(HX0, Math.min(W - 12, S.hx + dir * 70 * dt));
        }
        // vuelo del pez capturado hasta las manos del JBuddy
        const DX = PX + 4, DY = PIE - Math.round(med.h * .5);
        if (S.vuelo) {
          const v = S.vuelo; v.t += dt; const k = Math.min(1, v.t / .55);
          if (Math.random() < dt * 30) M.chispas(v.x0 + (DX - v.x0) * k, v.y0 + (DY - v.y0) * k - Math.sin(k * Math.PI) * 40, ['w', 'l'], 1, { vel: 8, grav: 40, vida: .3 });
          if (k >= 1) {
            const base = TIPOS[v.tipo].pts, pts = base * (v.perfecto ? 2 : 1); M.puntos += pts; S.atrapados++; S.racha++; S.ocio = 0;
            M.sfx(v.tipo === 'dorado' ? 'ganar' : 'moneda'); A.reaccion('festejo', v.tipo === 'dorado' || v.perfecto ? 1.1 : .6); if (v.tipo === 'dorado') A.emote('corazon', 1.1);
            M.flota('+' + pts + (v.perfecto ? ' X2' : ''), Math.max(DX + med.w * .5 + 22, 74), DY - 8, v.perfecto ? 'c' : 'y', 2);
            M.estallido(DX, DY, v.tipo === 'dorado' ? ['y', 'c', 'w'] : ['y', 'c', 'w', 's'], 14, 80, 24); if (v.tipo === 'dorado') { M.flash('#fff1d6', .35); M.confeti(24); M.sfx('festejo'); }
            if (S.racha >= 3 && S.racha % 3 === 0) { M.anunciar('¡RACHA X' + S.racha + '!', 'y', 150); M.sfx('combo'); }
            S.vuelo = null;
          }
        }
        if (!S.bite && A.modo === 'agachado') A.modo = 'quieto';
        // espera: silba de vez en cuando
        S.ocio += dt; if (S.ocio > 6 && !S.bite && !S.vuelo && !A.reac) { S.ocio = 0; A.emote(Math.random() < .7 ? 'nota' : 'zeta', 1.1); }
        // chapuzón al entrar y al salir
        const dentro = S.hy > AGUA + 6; if (dentro !== S.dentro) { S.dentro = dentro; M.sfx('agua'); M.chispas(S.hx, AGUA, ['w', 'l'], 7, { vel: 55, ang: -1.57, abre: 1.6, grav: 220, vida: .5 }); onda(S.hx); }
        for (const o of ondas) if (o.on) { o.t += dt; if (o.t > .7) o.on = false; }
        if (S.tiempo < 10 && S.tiempo > 0) { const sg = Math.ceil(S.tiempo); if (sg !== S.tick) { S.tick = sg; M.sfx('alerta'); } if (!S.aviso) { S.aviso = true; A.emote('exclama', .7); } }
        if (S.tiempo <= 0) { S.tiempo = 0; M.sfx('ganar'); M.terminar(); }
      },
      dibujar(ctx) {
        const t = M.reloj, k = Math.max(0, Math.min(1, (M.t - 6) / 52));
        ctx.drawImage(cieloD, 0, 0); if (k > 0) { ctx.globalAlpha = k; ctx.drawImage(cieloT, 0, 0); ctx.globalAlpha = 1; }
        const sx = 142, sy = Math.round(30 + k * 52);
        ctx.globalAlpha = .22 + .06 * Math.sin(t * 2); M.disco(sx, sy, 17, k > .5 ? 'o' : 'y'); ctx.globalAlpha = 1;
        M.disco(sx, sy, 11, k > .5 ? 'o' : 'y'); M.disco(sx, sy, 8, k > .5 ? 'y' : 'c'); M.disco(sx - 3, sy - 3, 3, 'w');
        am.dibujar(ctx, 0);
        ctx.drawImage(tD, 0, 0); if (k > 0) { ctx.globalAlpha = k; ctx.drawImage(tT, 0, 0); ctx.globalAlpha = 1; }
        const vx = Math.round(((t * 3.2) % (W + 60)) - 30); M.dib(vel, vx, AGUA - 22 + Math.round(Math.sin(t * 1.3)));
        ctx.drawImage(olasA, -(Math.floor(t * 22) % 56), AGUA - 1); ctx.globalAlpha = .45; ctx.drawImage(olasB, -(Math.floor(t * -14 + 600) % 30), AGUA + 3); ctx.globalAlpha = 1;
        if (sy < 88) { for (let j = 0; j < 14; j++) { const hw = 3 + j * .8; for (let i = 0; i < 4; i++) { const dx = Math.sin(t * 2 + j * 1.7 + i * 2.1) * hw; ctx.globalAlpha = Math.max(0, .55 - j * .035) * (.6 + .4 * Math.sin(t * 5 + i + j)); M.rect(sx + dx - 2, AGUA + 3 + j * 3, 2 + (i & 1) * 2, 1, k > .5 ? 'y' : 'c'); } } ctx.globalAlpha = 1; }
        for (let i = 0; i < 2; i++) { const px = Math.round(((t * (5 + i * 2) + i * 90) % (W + 40)) - 20); ctx.globalAlpha = .35; M.rect(px - 10, AGUA + 1, 10, 1, 'w'); M.rect(px - 16, AGUA + 2, 8, 1, 'l'); ctx.globalAlpha = 1; M.dib(pato, px - 8, AGUA - 14 + Math.round(Math.sin(t * 3 + i * 2)), 1, false); }
        for (let i = 0; i < 3; i++) M.dib(lir, 88 + i * 34, AGUA - 5 + Math.round(Math.sin(t * 1.4 + i * 2)));
        ctx.globalAlpha = .55 + .35 * Math.sin(t * 1.1); ctx.drawImage(rayosC, Math.round(Math.sin(t * .5) * 6), 0); ctx.globalAlpha = 1;
        for (const a of algas) for (let q = 0; q < a.h; q += 3) { const sw = Math.round(Math.sin(t * 1.6 + a.f + q / 9) * (1 + q / 12)); M.rect(a.x + sw, H - 8 - q, 3, 3, q % 6 ? 'g' : 'f'); }
        for (let i = 0; i < 2; i++) { const mx = 40 + i * 70 + Math.round(Math.sin(t * .4 + i * 3) * 14), my = 180 + i * 80 + Math.round(Math.sin(t * .9 + i) * 8), pul = .85 + .2 * Math.sin(t * 2.6 + i * 2); ctx.globalAlpha = .16; M.disco(mx, my + 2, 12, 'i'); ctx.globalAlpha = 1; M.dibSS(med_, mx, my + 18 * pul, 1, pul); }
        const tx = Math.round(W + 40 - ((t * 7) % (W + 120))); M.dib(tor, tx, 262 + Math.round(Math.sin(t * 1.5) * 3), 1, false); if (tx > -30 && tx < W) M.rect(tx + 24, 262 + 7 + (Math.floor(t * 4) & 1) * 2, 4, 1, 'f');
        const cx = 40 + Math.round(Math.sin(t * .5) * 34), cf = Math.floor(t * 6) & 1; M.dib(can, cx, H - 17 + cf, 1, Math.cos(t * .5) < 0); M.dib(est, 112, H - 17);
        ctx.globalAlpha = .22; for (let g = 0; g < 3; g++) for (let q = 0; q < 4; q++) { const fx = Math.round(((t * (10 + g * 4) + g * 70 + q * 12) % (W + 40)) - 20), fy = 150 + g * 80 + Math.round(Math.sin(t * 1.5 + q + g) * 4) + (q & 1) * 6; ctx.drawImage(escuelaV, fx, fy); } ctx.globalAlpha = 1;
        if (Math.floor(t * 1.2) % 2 === 0) { const q = Math.floor(t * 1.2) % 3; M.rect(143 + q * 4, H - 24 - q, 1, 3, 'w'); M.rect(142 + q * 4, H - 23 - q, 3, 1, 'w'); }
        // peces
        for (const p of peces) { if (!p.on) continue; const im = sp[p.tipo], tilt = p.est === 'pica' ? Math.round(Math.sin(M.reloj * 30) * 1) : 0; if (p.tipo === 'dorado') { ctx.globalAlpha = .2 + .1 * Math.sin(t * 8); M.disco(p.x, p.y, 10, 'y'); ctx.globalAlpha = 1; } M.dib(im, p.x - im.width / 2, p.y - im.height / 2 + tilt, 1, p.dir > 0, 1); }
        for (const o of ondas) { if (!o.on) continue; ctx.globalAlpha = 1 - o.t / .7; M.rect(o.x - o.t * 30, AGUA - 1, o.t * 60, 1, 'w'); M.rect(o.x - o.t * 18, AGUA + 1, o.t * 36, 1, 'l'); ctx.globalAlpha = 1; }
        // muelle (la parte bajo el agua va oscurecida), farol
        M.dib(mu, 0, AGUA - 2); ctx.globalAlpha = .35; M.rect(4, AGUA + 6, 5, 32, 'k'); M.rect(52, AGUA + 6, 5, 32, 'k'); ctx.globalAlpha = 1;
        M.rect(60, AGUA - 14, 2, 12, 'k'); M.rect(58, AGUA - 18, 6, 5, 'k'); M.rect(59, AGUA - 17, 4, 3, 'y'); ctx.globalAlpha = .25 + .1 * Math.sin(t * 4); M.disco(61, AGUA - 15, 8, 'y'); ctx.globalAlpha = 1;
        const hx = Math.round(S.hx), hy = Math.round(S.hy);
        // JBuddy con la caña (la caña se dobla cuando pica)
        const tiro = S.bite ? 5 + Math.round(Math.sin(t * 40)) : 0, rx = RX - Math.round(tiro * .6), ry = RY + tiro;
        if (M.petEnJuego) { A.sombra(ctx, PX, PIE, 0, .3); A.dibujar(ctx, PX, PIE); }
        const mx = MX + (A.ox || 0), my = MY - Math.round(A.hop || 0);
        if (M.petEnJuego) {
        M.linea(mx, my, rx, ry, 'D'); M.linea(mx, my + 1, rx, ry + 1, 'd'); M.rect(mx - 1, my - 1, 3, 3, 'k'); M.rect(mx, my, 1, 1, 'r'); M.rect(rx - 1, ry - 1, 2, 2, 'k');
        // hilo
        const sag = Math.min(8, Math.abs(hx - rx) / 8);
        let px = rx, py = ry;
        for (let i = 1; i <= 12; i++) { const q = i / 12, X = rx + (hx - rx) * q, Y = ry + (hy - ry) * q + Math.sin(q * Math.PI) * sag * (hy < AGUA + 10 ? 1 : .3); M.linea(px, py, X, Y, 'e'); px = Math.round(X); py = Math.round(Y); }
        // anzuelo y flotador
        M.rect(hx, hy, 1, 4, 'e'); M.rect(hx + 1, hy + 4, 1, 1, 'e'); M.rect(hx + 2, hy + 3, 1, 1, 'e'); M.rect(hx - 1, hy + 4, 1, 1, 'e'); M.rect(hx + 3, hy + 2, 1, 1, 'e'); M.rect(hx, hy + 5, 2, 1, 'e'); M.rect(hx - 1, hy + 6, 1, 2, 'r');
        }
        if (S.hy < AGUA + 16) { M.dib(flot, hx - 3, AGUA - 6 + (S.bite ? 3 : Math.round(Math.sin(t * 3)))); }
        // pez volando hacia el JBuddy
        if (S.vuelo) { const v = S.vuelo, q = Math.min(1, v.t / .55), DX = PX + 4, DY = PIE - Math.round(med.h * .5), fx = v.x0 + (DX - v.x0) * q, fy = v.y0 + (DY - v.y0) * q - Math.sin(q * Math.PI) * 40, im = sp[v.tipo]; M.dib(im, fx - im.width / 2, fy - im.height / 2 + Math.round(Math.sin(q * 40) * 1), 1, false); if (v.tipo === 'dorado') { ctx.globalAlpha = .3; M.disco(fx, fy, 10, 'y'); ctx.globalAlpha = 1; } }
        if (k > 0) { ctx.globalAlpha = k * .12; ctx.fillStyle = PAL.o; ctx.fillRect(0, 0, W, AGUA + 1); ctx.globalAlpha = 1; }
        if (k > .5) { ctx.globalAlpha = (k - .5) * 2; amFrente.dibujar(ctx, 0, 'frente'); ctx.globalAlpha = 1; }
        // HUD
        if (!M.conHud) return;
        M.hudPuntos(); M.hudTiempo(S.tiempo, DUR);
        if (S.atrapados > 0) M.hudChip(W - 3, 27, icPez, 'X' + S.atrapados, 'c', 'der');
        // barra de timing
        if (S.bite) {
          const b = S.bite, bx = 30, by = 336; M.panel(bx - 8, by - 24, 136, 46, .9);
          M.texto('¡TOCÁ EN LO VERDE!', W / 2, by - 17, { alinear: 'centro', color: Math.floor(t * 6) % 2 ? 'c' : 'y' });
          M.rect(bx - 1, by - 1, 122, 16, 'k'); M.rect(bx, by, 120, 14, '#3a2952');
          const sc = 1.2, zx = bx + (b.zc - b.zw / 2) * sc; M.rect(zx, by, b.zw * sc, 14, 'f'); M.rect(zx, by, b.zw * sc, 3, 'n'); M.rect(bx + b.zc * sc - 1, by, 2, 14, 'y');
          const cx2 = Math.round(bx + b.c * sc); M.rect(cx2 - 2, by - 3, 5, 20, 'k'); M.rect(cx2 - 1, by - 2, 3, 18, 'w');
          if (Math.floor(t * 8) % 2) M.dib(spr('exclama'), hx - 2, AGUA - 24);
        } else if (M.t < 7 && M.estado === 'jugando' && S.hy < AGUA + 30) M.texto('MANTENÉ PARA BAJAR', W / 2, 150, { alinear: 'centro', color: 'c', borde: 'k' });
      },
    };
  },
});
