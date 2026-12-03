// «Pesca en el lago»: mantené apretado para bajar el anzuelo, soltá para recoger. Cuando pique, tocá en lo verde de la barra. 60 segundos.
import { ejecutar, W, H, pezSprite, icono, mezcla, lienzo, contorno, PAL } from './motor.js';

const AGUA = 98, RX = 66, RY = 58;
const TIPOS = {
  sardina: { w: 13, h: 8, c: ['s', 'l', 'b'], v: [42, 62], y: [124, 205], pts: 10, zona: 38, sp: 105 },
  perca: { w: 19, h: 11, c: ['f', 'n', 'g'], v: [26, 40], y: [190, 290], pts: 25, zona: 28, sp: 135 },
  carpa: { w: 28, h: 15, c: ['o', 'c', 'O'], v: [16, 26], y: [265, 365], pts: 50, zona: 20, sp: 165 },
  dorado: { w: 22, h: 11, c: ['y', 'c', 'Y'], v: [58, 78], y: [150, 350], pts: 120, zona: 13, sp: 195 },
};
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

function fondo() {
  const c = lienzo(W, H), x = c.getContext('2d'), r = rng(31);
  const cie = 9; for (let i = 0; i < cie; i++) { x.fillStyle = mezcla('s', 'l', i / (cie - 1)); x.fillRect(0, Math.floor(i * AGUA / cie), W, Math.ceil(AGUA / cie) + 1); }
  x.fillStyle = PAL.y; for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) if (i * i + j * j <= 121) x.fillRect(142 + i, 30 + j, 1, 1);
  x.fillStyle = mezcla('y', 'c', .6); for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) if (i * i + j * j <= 64) x.fillRect(142 + i, 30 + j, 1, 1);
  // montañas y árboles lejanos
  for (let i = 0; i < W; i++) { const h = 20 + Math.sin(i / 19) * 9 + Math.sin(i / 7) * 3; x.fillStyle = mezcla('m', 's', .6); x.fillRect(i, Math.round(AGUA - h - 6), 1, h + 6); x.fillStyle = mezcla('f', 's', .45); x.fillRect(i, Math.round(AGUA - 9 - Math.sin(i / 11 + 2) * 3), 1, 12); }
  for (let k = 0; k < 14; k++) { const tx = 4 + k * 13 + Math.floor(r() * 6); x.fillStyle = mezcla('g', 's', .35); x.fillRect(tx, AGUA - 15, 5, 8); x.fillRect(tx + 1, AGUA - 18, 3, 4); }
  // agua en bandas de profundidad
  const prof = [['b', 's', .15], ['b', 's', .0], ['B', 'b', .5], ['B', 'b', .2], ['B', 'p', .3], ['B', 'p', .55], ['p', 'k', .15], ['p', 'k', .35]];
  const alto = Math.ceil((H - AGUA) / prof.length);
  prof.forEach(([a, b, t], i) => { x.fillStyle = mezcla(a, b, t); x.fillRect(0, AGUA + i * alto, W, alto + 1); if (i) { x.fillStyle = mezcla(...prof[i], 0) && mezcla(a, b, t); for (let k = i % 2; k < W; k += 2) x.fillRect(k, AGUA + i * alto - 1, 1, 1); } });
  // rayos de luz
  x.fillStyle = 'rgba(191,232,242,.08)'; for (let k = 0; k < 5; k++) { const bx = 40 + k * 34; for (let y = AGUA; y < 300; y++) x.fillRect(Math.round(bx + (y - AGUA) * .35), y, 7 + Math.floor((y - AGUA) / 30), 1); }
  // fondo: rocas y algas
  for (let k = 0; k < 6; k++) { const rx = k * 36 + 6, rh = 8 + Math.floor(r() * 10); x.fillStyle = PAL.p; x.fillRect(rx, H - rh, 28, rh); x.fillStyle = mezcla('p', 'm', .5); x.fillRect(rx + 2, H - rh, 22, 2); }
  x.fillStyle = mezcla('k', 'p', .4); x.fillRect(0, H - 8, W, 8);
  // peces lejanos (sombras)
  x.fillStyle = 'rgba(42,31,61,.22)'; for (let k = 0; k < 7; k++) { const fx = Math.floor(r() * 150), fy = 130 + Math.floor(r() * 220); x.fillRect(fx, fy, 9, 3); x.fillRect(fx + 9, fy - 1, 3, 5); x.fillRect(fx + 2, fy - 1, 4, 1); }
  return c;
}
const algas = (() => { const r = rng(4); return Array.from({ length: 9 }, (_, i) => ({ x: 6 + i * 21 + Math.floor(r() * 8), h: 18 + Math.floor(r() * 28), f: r() * 6 })); })();
const muelle = () => { const c = lienzo(66, 40), x = c.getContext('2d'); x.fillStyle = PAL.k; x.fillRect(0, 0, 66, 9); x.fillStyle = PAL.T; x.fillRect(0, 0, 65, 7); x.fillStyle = PAL.t; x.fillRect(0, 0, 65, 2); x.fillStyle = PAL.D; for (let i = 0; i < 66; i += 11) x.fillRect(i, 0, 1, 7); x.fillStyle = PAL.k; x.fillRect(0, 7, 65, 1); x.fillStyle = PAL.D; x.fillRect(4, 8, 5, 32); x.fillRect(52, 8, 5, 32); x.fillStyle = PAL.d; x.fillRect(4, 8, 2, 32); x.fillRect(52, 8, 2, 32); return c; };
const flotador = () => icono(7, 8, (g) => { g.d(3, 4, 3, 'k'); g.d(3, 4, 2, 'w'); g.r(1, 5, 5, 2, 'r'); g.r(2, 1, 3, 2, 'r'); g.p(3, 0, 'k'); });

export const jugar = (args) => ejecutar(args, {
  id: 'pesca', titulo: 'Pesca en el lago',
  ayuda: ['Mantené apretado para bajar el anzuelo, soltá para subirlo.', 'Cuando pique un pez, tocá justo en lo verde de la barra.'],
  plata: (p) => p / 10,
  crear(M) {
    const bg = fondo(), mu = muelle(), flot = flotador();
    const sp = {}; for (const k in TIPOS) { const t = TIPOS[k]; sp[k] = pezSprite(t.w, t.h, ...t.c); }
    const S = { hx: 100, hy: AGUA + 4, vy: 0, peces: [], tiempo: 60, spawn: 0, bite: null, subiendo: null, atrapados: 0, anim: '', animT: 0, burbujas: [], mant: false, nuevo: 1.2, ondas: [] };
    const nuevoPez = () => {
      const r = Math.random(); const tipo = M.t > 6 && r > .91 ? 'dorado' : r < .4 ? 'sardina' : r < .72 ? 'perca' : 'carpa', T = TIPOS[tipo];
      const dir = Math.random() < .5 ? 1 : -1;
      S.peces.push({ tipo, T, x: dir > 0 ? -T.w : W + T.w, y: M.azar(T.y[0], T.y[1]), by: 0, dir, v: M.azar(T.v[0], T.v[1]), ph: M.azar(6.28), est: 'nada', t: 0 });
      S.peces[S.peces.length - 1].by = S.peces[S.peces.length - 1].y;
    };
    for (let i = 0; i < 4; i++) { nuevoPez(); const p = S.peces[i]; p.x = M.azar(20, W - 20); }
    const mantiene = () => S.mant || M.teclas.accion || M.teclas.abajo;
    function fallar() {
      const p = S.bite.pez; p.est = 'huye'; S.bite = null; M.sfx('error'); S.anim = 'cae'; S.animT = .7; M.sacudir(1.5, .2); M.flota('¡SE ESCAPÓ!', S.hx, S.hy - 12, 'r');
      M.chispas(S.hx, S.hy, ['s', 'l', 'w'], 6, { vel: 40 });
    }
    function acertar() {
      const b = S.bite, p = b.pez, c = b.c, zc = b.zc, perfecto = Math.abs(c - zc) < 3.2;
      p.est = 'colgado'; S.subiendo = { pez: p, perfecto }; S.bite = null; M.sfx('pop');
      M.chispas(S.hx, S.hy, ['s', 'l', 'w'], 8, { vel: 45 });
    }
    return {
      S,
      bajar() {
        if (S.bite) { if (S.bite.t < .25) return; const b = S.bite; if (Math.abs(b.c - b.zc) <= b.zw / 2) acertar(); else fallar(); return; }
        S.mant = true;
      },
      soltar() { S.mant = false; },
      tecla(k, on) { if (k === 'accion' && on && S.bite) { if (S.bite.t < .25) return; const b = S.bite; if (Math.abs(b.c - b.zc) <= b.zw / 2) acertar(); else fallar(); } },
      actualizar(dt) {
        if (S.animT > 0) S.animT -= dt;
        if (!S.bite) S.tiempo -= dt;
        const t = M.t;
        // peces
        S.spawn -= dt; if (S.spawn <= 0 && S.peces.length < 6 + Math.min(2, t / 25)) { nuevoPez(); S.spawn = M.azar(.8, 1.8); }
        for (let i = S.peces.length - 1; i >= 0; i--) {
          const p = S.peces[i]; p.t += dt;
          if (p.est === 'nada') {
            p.x += p.dir * p.v * dt; p.y = p.by + Math.sin(p.t * 1.6 + p.ph) * 5;
            if (Math.abs(p.x - S.hx) < 46 && Math.abs(p.by - S.hy) < 70 && !S.subiendo) p.by += Math.sign(S.hy - p.by) * 16 * dt; // curiosidad
            if ((p.dir > 0 && p.x > W + 40) || (p.dir < 0 && p.x < -40)) { S.peces.splice(i, 1); continue; }
            if (!S.bite && !S.subiendo && S.hy > AGUA + 8) {
              const hx = S.hx + 1, hy = S.hy + 5;
              if (Math.abs(p.x - p.dir * p.T.w * .35 - hx) < p.T.w * .5 + 3 && Math.abs(p.y - hy) < p.T.h * .5 + 4) {
                p.est = 'pica'; const zw = p.T.zona; S.bite = { pez: p, c: 0, d: 1, t: 0, zw, zc: M.azar(24 + zw / 2, 100 - 24 - zw / 2), sp: p.T.sp * (1 + Math.min(.3, M.t / 200)) };
                M.sfx('pop'); M.flota('¡PICÓ!', S.hx, S.hy - 12, 'c'); M.chispas(S.hx, S.hy, ['w', 'l'], 5, { vel: 30 });
              }
            }
          } else if (p.est === 'pica') { p.x += (S.hx - p.dir * p.T.w * .35 - p.x) * 8 * dt; p.y += (S.hy + 3 - p.y) * 8 * dt + Math.sin(M.reloj * 40) * .15; }
          else if (p.est === 'huye') { p.x += p.dir * 200 * dt; if (p.x < -50 || p.x > W + 50) S.peces.splice(i, 1); }
        }
        // anzuelo
        if (S.bite) {
          const b = S.bite; b.t += dt; b.c += b.d * b.sp * dt; if (b.c > 100) { b.c = 100; b.d = -1; } else if (b.c < 0) { b.c = 0; b.d = 1; }
          S.vy = 0; if (b.t > 3.2) fallar();
        } else if (S.subiendo) {
          S.vy = -230; S.hy += S.vy * dt; const p = S.subiendo.pez; p.x += (S.hx - p.dir * p.T.w * .35 - p.x) * 10 * dt; p.y = S.hy + 3;
          if (S.hy <= AGUA + 3) {
            S.hy = AGUA + 3; const base = p.T.pts, pts = base * (S.subiendo.perfecto ? 2 : 1); M.puntos += pts; S.atrapados++; S.tiempo = Math.min(60, S.tiempo); // sin tiempo extra
            M.sfx(p.tipo === 'dorado' ? 'ganar' : 'moneda'); S.anim = 'salta'; S.animT = .8;
            M.flota('+' + pts + (S.subiendo.perfecto ? ' ¡PERFECTO!' : ''), S.hx, AGUA - 22, S.subiendo.perfecto ? 'c' : 'y');
            M.chispas(S.hx, AGUA, ['y', 'c', 'w', 's'], 14, { vel: 80, ang: -1.57, abre: 2.4, arriba: 20 });
            S.peces.splice(S.peces.indexOf(p), 1); S.subiendo = null; M.sfx('splash');
            S.ondas.push({ x: S.hx, t: 0 });
          }
        } else {
          const ob = mantiene() ? 88 : -165; S.vy += (ob - S.vy) * Math.min(1, 10 * dt); S.hy = Math.max(AGUA + 4, Math.min(H - 14, S.hy + S.vy * dt));
          if (M.ptr.abajo) S.hx += (Math.max(76, Math.min(W - 12, M.ptr.x)) - S.hx) * Math.min(1, 3.5 * dt);
          const dir = (M.teclas.der ? 1 : 0) - (M.teclas.izq ? 1 : 0); S.hx = Math.max(76, Math.min(W - 12, S.hx + dir * 70 * dt));
        }
        if (Math.random() < dt * 5) S.burbujas.push({ x: M.azar(W), y: H - 10, v: M.azar(14, 34), s: Math.random() < .3 ? 2 : 1 });
        for (let i = S.burbujas.length - 1; i >= 0; i--) { const b = S.burbujas[i]; b.y -= b.v * dt; b.x += Math.sin(b.y / 7) * .15; if (b.y < AGUA + 3) S.burbujas.splice(i, 1); }
        for (let i = S.ondas.length - 1; i >= 0; i--) { S.ondas[i].t += dt; if (S.ondas[i].t > .7) S.ondas.splice(i, 1); }
        if (S.tiempo <= 0) { S.tiempo = 0; M.sfx('ganar'); M.terminar(); }
      },
      dibujar(ctx) {
        ctx.drawImage(bg, 0, 0);
        // nubes
        for (let i = 0; i < 3; i++) { const cx = ((i * 70 + M.reloj * (3 + i)) % (W + 50)) - 25, cy = 14 + i * 17; M.disco(cx, cy, 5, 'w'); M.disco(cx + 8, cy + 1, 6, 'w'); M.disco(cx - 8, cy + 2, 4, 'w'); M.rect(cx - 10, cy + 2, 24, 4, 'w'); }
        // ondas de la superficie
        for (let x = 0; x < W; x += 3) { const o = Math.round(Math.sin(x / 9 + M.reloj * 2.4) * 1); M.rect(x, AGUA + o, 3, 1, 'l'); M.rect(x, AGUA + 1 + o, 3, 1, 's'); }
        // algas
        for (const a of algas) for (let k = 0; k < a.h; k += 3) { const sw = Math.round(Math.sin(M.reloj * 1.6 + a.f + k / 9) * (1 + k / 12)); M.rect(a.x + sw, H - 8 - k, 3, 3, k % 6 ? 'g' : 'f'); }
        // peces
        for (const p of S.peces) { const im = sp[p.tipo], tilt = p.est === 'pica' ? Math.round(Math.sin(M.reloj * 30) * 1) : 0; M.dib(im, p.x - im.width / 2, p.y - im.height / 2 + tilt, 1, p.dir > 0, 1); }
        for (const b of S.burbujas) { M.rect(b.x, b.y, b.s, b.s, 'l'); }
        for (const o of S.ondas) { ctx.globalAlpha = 1 - o.t / .7; M.rect(o.x - o.t * 30, AGUA - 1, o.t * 60, 1, 'w'); ctx.globalAlpha = 1; }
        // muelle (la parte bajo el agua va oscurecida)
        M.dib(mu, 0, AGUA - 2); ctx.globalAlpha = .35; M.rect(4, AGUA + 6, 5, 32, 'k'); M.rect(52, AGUA + 6, 5, 32, 'k'); ctx.globalAlpha = 1;
        // JBuddy + caña
        const anim = S.animT > 0 ? S.anim : 'quieto';
        M.pet.dibujar(ctx, M.pet.f(anim, M.reloj), 28, AGUA - 1, false);
        M.linea(40, 82, RX, RY, 'D'); M.linea(40, 83, RX, RY + 1, 'd'); M.rect(RX - 1, RY - 1, 2, 2, 'k');
        const hx = Math.round(S.hx), hy = Math.round(S.hy);
        // hilo
        const sag = Math.min(8, Math.abs(hx - RX) / 8);
        ctx.fillStyle = PAL.e; let px = RX, py = RY;
        for (let i = 1; i <= 24; i++) { const k = i / 24, X = RX + (hx - RX) * k, Y = RY + (hy - RY) * k + Math.sin(k * Math.PI) * sag * (hy < AGUA + 10 ? 1 : .3); M.linea(px, py, X, Y, 'e'); px = Math.round(X); py = Math.round(Y); }
        // anzuelo
        M.rect(hx, hy, 1, 4, 'e'); M.rect(hx + 1, hy + 4, 1, 1, 'e'); M.rect(hx + 2, hy + 3, 1, 1, 'e'); M.rect(hx - 1, hy + 4, 1, 1, 'e'); M.rect(hx + 3, hy + 2, 1, 1, 'e'); M.rect(hx, hy + 5, 2, 1, 'e'); M.rect(hx - 1, hy + 6, 1, 2, 'r');
        if (S.hy < AGUA + 16) M.dib(flot, hx - 3, AGUA - 6);
        // pez colgado: dibujado sobre el agua
        if (S.subiendo) { /* ya se dibuja con los peces */ }
        // HUD
        M.placa(3, 4, 140, 36);
        M.texto(M.puntos, 7, 8, { esc: 2, color: 'w' });
        const tc = S.tiempo < 10 && Math.floor(M.reloj * 4) % 2 ? 'r' : S.tiempo < 20 ? 'o' : 'y';
        M.texto(Math.ceil(S.tiempo), 138, 8, { esc: 2, color: tc, alinear: 'der' });
        const fr = Math.max(0, S.tiempo / 60); M.rect(6, 29, 134, 7, 'k'); M.rect(7, 30, 132, 5, 'p'); M.rect(7, 30, Math.round(132 * fr), 5, S.tiempo < 10 ? 'r' : S.tiempo < 20 ? 'o' : 'f'); M.rect(7, 30, Math.round(132 * fr), 1, 'w');
        // barra de timing
        if (S.bite) {
          const b = S.bite, bx = 30, by = 336, bw = 120; M.placa(bx - 8, by - 24, bw + 16, 46, .55);
          M.texto('¡TOCÁ EN LO VERDE!', W / 2, by - 17, { alinear: 'centro', color: 'c' });
          M.rect(bx - 1, by - 1, bw + 2, 16, 'k'); M.rect(bx, by, bw, 14, 'p');
          const sc = bw / 100, zx = bx + (b.zc - b.zw / 2) * sc; M.rect(zx, by, b.zw * sc, 14, 'f'); M.rect(zx, by, b.zw * sc, 3, 'n'); M.rect(bx + b.zc * sc - 1, by, 2, 14, 'y');
          const cx = Math.round(bx + b.c * sc); M.rect(cx - 2, by - 3, 5, 20, 'k'); M.rect(cx - 1, by - 2, 3, 18, 'w');
        } else if (M.t < 7 && M.estado === 'jugando' && S.hy < AGUA + 30) M.texto('MANTENÉ PARA BAJAR', W / 2, 150, { alinear: 'centro', color: 'c' });
        if (S.atrapados > 0) { M.placa(3, 44, 54, 11); M.texto('PECES ' + S.atrapados, 7, 47, { color: 'c' }); }
      },
    };
  },
});
