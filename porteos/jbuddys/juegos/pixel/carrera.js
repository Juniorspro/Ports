// «Carrera de vereda»: corredor infinito por una vereda de ciudad. Tocá = saltar (mantené = más alto), deslizá hacia abajo = agacharse.
import { ejecutar, W, H, spr, icono, mezcla, lienzo, PAL } from './motor.js';

const GY = 302, PX = 46, VER = 276, CORD = 318, CALLE = 324, ASFALTO = mezcla('p', 'k', .35);
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

function cielo(c0, c1, n = 10) {
  const c = lienzo(W, H), x = c.getContext('2d'), col = (k) => mezcla(c0, c1, Math.pow(k / (n - 1), 1.3));
  for (let i = 0; i < n; i++) {
    const y0 = Math.floor(i * 270 / n), y1 = Math.floor((i + 1) * 270 / n);
    x.fillStyle = col(i); x.fillRect(0, y0, W, y1 - y0 + 1);
    if (i < n - 1) { x.fillStyle = col(i + 1); for (let k = 0; k < W; k += 2) { x.fillRect(k, y1 - 2, 1, 1); x.fillRect(k + 1, y1 - 1, 1, 1); } }
  }
  x.fillStyle = c1; x.fillRect(0, 270, W, H - 270);
  return c;
}
const disc = (x, cx, cy, r, c) => { x.fillStyle = PAL[c] || c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r) x.fillRect(cx + i, cy + j, 1, 1); };
function astro(c1, c2, c3, r) { const s = r * 2 + 8, c = lienzo(s, s), x = c.getContext('2d'); disc(x, s / 2, s / 2, r + 3, c3); disc(x, s / 2, s / 2, r, c1); disc(x, s / 2 - 2, s / 2 - 2, Math.round(r * .55), c2); return c; }
function luna() { const s = 34, c = lienzo(s, s), x = c.getContext('2d'); disc(x, 17, 17, 14, '#fff1d6'); disc(x, 17, 17, 12, '#fff1d6'); x.fillStyle = '#d9cdb8'; for (const [i, j, r] of [[11, 12, 3], [21, 20, 4], [20, 9, 2]]) { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r) x.fillRect(i + a, j + b, 1, 1); } return c; }
function dirigible() { return icono(46, 20, (g) => { g.e(21, 9, 20, 7.5, 'k'); g.e(21, 9, 19, 6.5, 'r'); g.e(21, 12, 15, 3, 'R'); g.r(6, 8, 30, 1, 'i'); g.r(14, 4, 3, 1, 'i'); g.r(18, 16, 8, 3, 'k'); g.r(19, 16, 6, 2, 'd'); g.r(20, 17, 1, 1, 'y'); g.r(23, 17, 1, 1, 'y'); g.r(1, 5, 5, 3, 'k'); g.r(2, 5, 3, 2, 'R'); g.r(1, 11, 5, 3, 'k'); g.r(2, 11, 3, 2, 'R'); g.r(41, 8, 3, 2, 'k'); }); }
function tile(tw, fn) { const c = lienzo(tw, H), x = c.getContext('2d'), l = lienzo(tw, H), xl = l.getContext('2d'); fn(x, tw, xl); return { c, l }; }
const R = (x, c, X, Y, w, h) => { x.fillStyle = PAL[c] || c; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
function lejos() {
  return tile(360, (x, tw) => {
    const r = rng(11); let px = 0; const col = mezcla('s', 'm', .32), col2 = mezcla('s', 'm', .22);
    while (px < tw) { const w = Math.min(tw - px, 18 + Math.floor(r() * 18)), h = 100 + Math.floor(r() * 130); R(x, px % 2 ? col : col2, px, 262 - h, w, h); if (r() < .3) R(x, col, px + w / 2, 262 - h - 10, 1, 10); px += w; }
  });
}
function medio() {
  return tile(360, (x, tw, xl) => {
    const r = rng(23); let px = 0; const col = mezcla('m', 's', .45), osc = mezcla('m', 's', .3);
    while (px < tw) {
      const w = Math.min(tw - px, 26 + Math.floor(r() * 18)), h = 70 + Math.floor(r() * 100); R(x, col, px, 266 - h, w, h); R(x, osc, px + w - 4, 266 - h, 4, h); R(x, mezcla(col, '#ffffff', .2), px, 266 - h, w, 2);
      for (let j = 0; j < Math.floor(h / 10) - 1; j++) for (let i = 0; i < Math.floor((w - 6) / 7); i++) { const lit = r() < .22, ln = r() < .5; R(x, lit ? 'y' : mezcla(col, '#ffffff', .12), px + 3 + i * 7, 270 - h + j * 10 + 4, 3, 4); if (lit || ln) R(xl, 'y', px + 3 + i * 7, 270 - h + j * 10 + 4, 3, 4); }
      px += w + (r() < .3 ? 3 : 0);
    }
  });
}
function cerca() {
  return tile(540, (x, tw, xl) => {
    const r = rng(5), cols = ['i', 'y', 'l', 't', 'o', 'n'], toldos = ['r', 'b', 'f', 'o']; let px = 0, n = 0;
    while (px < tw) {
      const w = Math.min(tw - px, 56 + Math.floor(r() * 24)), h = 72 + Math.floor(r() * 26), c = mezcla(cols[n % cols.length], 'c', .25), top = 268 - h; n++;
      R(x, c, px, top, w, h); R(x, mezcla(c, '#000000', .18), px + w - 3, top, 3, h); R(x, 'k', px, top, w, 1); R(x, mezcla(c, '#000000', .3), px, top - 4, w, 4); R(x, 'k', px, top - 5, w, 1);
      const nv = r() < .5 ? 2 : 3, ww = Math.floor((w - 6) / nv);
      for (let i = 0; i < nv; i++) { const wx = px + 4 + i * ww; R(x, 'k', wx, top + 8, ww - 4, 15); R(x, 'l', wx + 1, top + 9, ww - 6, 13); R(x, 'w', wx + 2, top + 10, 2, 5); if (r() < .6) { R(xl, 'y', wx + 1, top + 9, ww - 6, 13); R(xl, 'c', wx + 1, top + 9, ww - 6, 2); } R(x, 'k', wx - 1, top + 23, ww - 2, 2); }
      // planta baja: puerta + toldo + vidriera
      const dx = px + 5 + Math.floor(r() * Math.max(1, w - 32)); R(x, 'k', dx, 268 - 36, 20, 36); R(x, 'D', dx + 1, 268 - 35, 18, 35); R(x, 'd', dx + 3, 268 - 32, 14, 12); R(x, 'd', dx + 3, 268 - 17, 14, 13); R(x, 'y', dx + 15, 268 - 19, 2, 2); R(x, mezcla(c, '#000000', .35), dx - 2, 268 - 2, 24, 2); R(xl, 'y', dx + 3, 268 - 32, 14, 12); R(xl, 'o', dx + 3, 268 - 32, 14, 2);
      // (la vidriera al lado de la puerta, a la altura de la gente)
      const vx = dx + 26 + 24 < px + w ? dx + 26 : dx - 28; if (vx >= px + 2) { R(x, 'k', vx, 268 - 30, 24, 22); R(x, 'l', vx + 1, 268 - 29, 22, 20); R(x, 'w', vx + 3, 268 - 27, 2, 9); R(x, 's', vx + 1, 268 - 12, 22, 4); R(xl, 'y', vx + 1, 268 - 29, 22, 20); R(x, 'k', vx - 1, 268 - 8, 26, 2); }
      const tc = toldos[n % toldos.length];
      const ta = 268 - 47; for (let k = 0; k < w; k += 4) { R(x, k % 8 ? 'w' : tc, px + k, ta, Math.min(4, w - k), 7); } for (let k = 0; k < w; k += 8) R(x, tc, px + k + 1, ta + 7, 3, 2);
      R(x, 'k', px, ta + 9, w, 1); R(xl, ['r', 'i', 's', 'n'][n & 3], px + 4, ta + 11, w - 8, 1); R(xl, ['r', 'i', 's', 'n'][n & 3], px + 2, ta - 1, w - 4, 1);
      px += w + 2;
    }
  });
}
function props() {
  return tile(300, (x) => {
    const base = 284;
    R(x, 'k', 58, base - 56, 3, 56); R(x, 'a', 59, base - 56, 1, 56); R(x, 'k', 54, base - 60, 12, 4); R(x, 'y', 56, base - 58, 8, 2); R(x, 'k', 57, base, 5, 3);
    R(x, 'D', 186, base - 22, 5, 24); R(x, 'k', 185, base - 22, 1, 24);
    for (const [dx, dy, r, c] of [[188, -38, 14, 'G'], [180, -32, 9, 'g'], [197, -32, 9, 'g'], [186, -44, 9, 'f'], [180, -40, 5, 'f']]) { x.fillStyle = PAL[c]; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r) x.fillRect(dx + i, base + dy + j, 1, 1); }
    R(x, 'k', 130, base - 8, 18, 2); R(x, 'd', 130, base - 11, 18, 3); R(x, 'k', 132, base - 6, 2, 6); R(x, 'k', 144, base - 6, 2, 6);
  });
}
const cono = () => icono(14, 18, (g) => { g.forma((c) => { c.moveTo(7, 1.5); c.lineTo(12.5, 14.5); c.lineTo(1.5, 14.5); c.closePath(); }, 'o'); g.r(4, 8, 6, 2, 'w'); g.forma((c) => c.rect(0.5, 15, 13, 2), 'O'); });
const caja = () => icono(18, 18, (g) => { g.forma((c) => c.rect(1.5, 1.5, 15, 15), 't'); g.r(2, 8, 14, 2, 'T'); g.r(2, 2, 14, 1, 'c'); for (let i = 0; i < 12; i++) { g.p(3 + i, 3 + i, 'T'); } g.r(2, 15, 14, 1, 'T'); });
const cajas = () => { const c = lienzo(18, 36), x = c.getContext('2d'); x.drawImage(caja(), 0, 0); x.drawImage(caja(), 0, 18); return c; };
const charco = () => icono(32, 6, (g) => { g.e(16, 3, 15.5, 3, 'B'); g.e(16, 3, 14, 2, 's'); g.r(8, 2, 6, 1, 'l'); g.r(20, 3, 3, 1, 'l'); });
const pajaro = (f) => icono(16, 12, (g) => {
  g.e(8, 7, 6, 3.6, 'k'); g.e(8, 7, 5, 2.8, 'a'); g.e(7, 8, 3, 1.5, 'e'); g.r(0, 6, 3, 2, 'k'); g.r(0, 6, 2, 1, 'o'); g.p(4, 5, 'k'); g.p(4, 4, 'w');
  if (f) { g.r(7, 0, 3, 5, 'k'); g.r(8, 1, 1, 4, 'e'); g.r(10, 5, 4, 1, 'a'); } else { g.r(8, 9, 4, 3, 'k'); g.r(9, 9, 2, 2, 'e'); }
  g.r(13, 6, 3, 2, 'k'); g.p(14, 6, 'a');
});
function auto(c1) { return icono(38, 17, (g) => { g.forma((c) => { c.moveTo(1.5, 12); c.lineTo(3, 7); c.lineTo(11, 5.5); c.lineTo(16, 1.5); c.lineTo(28, 1.5); c.lineTo(32, 6); c.lineTo(36.5, 8); c.lineTo(36.5, 12); c.closePath(); }, c1); g.r(14, 3, 6, 4, 'l'); g.r(21, 3, 6, 4, 'l'); g.r(7, 8, 28, 1, mezcla(c1, '#ffffff', .3)); g.d(9, 13, 3, 'k'); g.d(9, 13, 1, 'e'); g.d(29, 13, 3, 'k'); g.d(29, 13, 1, 'e'); g.r(35, 8, 2, 2, 'y'); }); }

// bancos de la vereda: baldosas con luz arriba y junta oscura (pre-renderizada, se repite cada 30 px)
function vereda() {
  const c = lienzo(W + 30, CORD - VER + 8), x = c.getContext('2d'), h = CORD - VER;
  R(x, 'e', 0, 0, W + 30, h); R(x, 'w', 0, 0, W + 30, 2); R(x, 'a', 0, 3, W + 30, 1);
  for (let i = 0; i < W + 30; i += 30) { R(x, 'a', i, 4, 1, h - 4); R(x, 'w', i + 1, 4, 1, h - 4); R(x, mezcla('e', 'a', .35), i + 2, h - 6, 27, 1); }
  R(x, mezcla('e', 'a', .5), 0, 22, W + 30, 1); R(x, 'w', 0, 23, W + 30, 1);
  for (let k = 0; k < 26; k++) R(x, 'a', (k * 37) % (W + 30), 6 + (k * 13) % (h - 10), 1, 1);
  // cordón
  R(x, 'w', 0, h, W + 30, 1); R(x, 'a', 0, h + 1, W + 30, 3); R(x, 'm', 0, h + 4, W + 30, 2); R(x, 'k', 0, h + 6, W + 30, 2);
  return c;
}
const OBS = { cono: [14, 18], caja: [18, 18], cajas: [18, 36], charco: [32, 6], pajaro: [16, 12] };

export const jugar = (args) => ejecutar(args, {
  id: 'carrera', titulo: 'Carrera de vereda',
  ayuda: ['Tocá para saltar: mantené para saltar más alto.', 'Deslizá hacia abajo para agacharte. ¡Juntá monedas!'],
  plata: (p) => p / 25,
  metas: [150, 380, 750],
  luz: { sol: [128, 120], radio: 140, tono: '#ffe7b0', rayos: 6, largo: 260, bruma: [262, 22, '#f0e6ff'] },
  crear(M) {
    const skyD = cielo(mezcla('s', 'l', .1), mezcla('i', 'c', .55)), skyO = cielo(mezcla('B', 'm', .5), mezcla('o', 'y', .55)), skyN = cielo(mezcla('k', 'p', .35), mezcla('p', 'm', .45));
    const capas = [{ ...lejos(), f: .06, o: 0, y: 12 }, { ...medio(), f: .16, o: 0, y: 10 }, { ...cerca(), f: .42, o: 0, y: 8 }], capaProps = { ...props(), f: 1, o: 0 };
    const sol = astro('y', 'c', mezcla('y', 'l', .5), 13), luna_ = luna(), blimp = dirigible(), ver = vereda();
    const cfgEstr = { tipo: 'estrellas', n: 46, rect: [0, 4, W, 190], col: ['w', 'l', 'y'], alpha: 0 }, cfgLluvia = { tipo: 'lluvia', n: 40, col: 'l', alpha: 0 }, cfgFugaz = { tipo: 'fugaz', n: 1, rect: [0, 10, W, 120], col: 'w', alpha: 0 };
    const am = M.ambiente([cfgEstr, cfgFugaz, { tipo: 'nubes', n: 4, y: [14, 120], vel: [3, 7], w: [22, 40], par: .1, alpha: .92 }, { tipo: 'pajaros', n: 3, y: [30, 150], vel: [26, 40], col: 'k', pausa: 4 }]);
    const amLluvia = M.ambiente([cfgLluvia]);
    const lin = Array.from({ length: 9 }, (_, i) => ({ x: (i * 53) % W, y: 30 + (i * 37) % 230, l: 14 + (i * 11) % 18 }));
    const cono_ = cono(), caja_ = caja(), cajas_ = cajas(), charco_ = charco(), pj = [pajaro(0), pajaro(1)];
    const autos = ['r', 'b', 'y', 'f'].map(auto), autosI = autos.map(M.espejo);
    // el JBuddy: celda 64 (32×2 o 64×1); la caja de choque sale de su tamaño real
    const A = M.actor(64), med = A.med, HW = Math.min(11, Math.max(7, Math.round(med.w * .3))), HH = Math.round(med.h * .84), HA = Math.round(med.h * .48);
    A.polvoCol = 'w'; A.polvoCol2 = 'a';
    const PAJ_Y = GY - Math.round(med.h * .78); // pájaros a la altura de la cabeza: hay que agacharse
    // pools fijos
    const obs = Array.from({ length: 12 }, () => ({ on: false, x: 0, tipo: 'cono', w: 14, h: 18, y: 0 }));
    const monedas = Array.from({ length: 30 }, () => ({ on: false, x: 0, y: 0, t: 0 }));
    const coches = Array.from({ length: 6 }, () => ({ on: false, x: 0, y: 0, k: 0, v: 0, dir: 1 }));
    const S = { y: GY, vy: 0, suelo: true, aguanta: false, pend: -1, agach: 0, v: 90, dist: 0, prox: 120, obs, monedas, muerto: 0, nmon: 0, off: 0, coy: 0, buf: 0, cochesT: 2, px: PX, polvoT: 0, avisoVel: 0, racha: 0 };
    const libre = (arr) => { for (const o of arr) if (!o.on) return o; return null; };

    function saltar() {
      S.vy = -340; S.suelo = false; S.aguanta = true; S.agach = 0; M.sfx('salto'); A.golpe(.72, 1.32);
      M.polvo(PX, GY, 3, { col: 'w', col2: 'a', vel: 30 }); M.anillo(PX, GY, 'e', 12, .25);
    }
    function presionar() { if (S.muerto) return; if (S.suelo || S.coy > 0) S.pend = .04; else S.buf = .14; S.aguanta = true; }
    function soltarSalto() { S.aguanta = false; if (!S.suelo && S.vy < -140) S.vy = -140; }
    function agacharse() {
      if (S.muerto) return;
      S.pend = -1; S.buf = 0;
      if (S.suelo) { if (S.agach <= 0) { A.golpe(1.25, .8); M.polvo(PX + 6, GY, 2, { col: 'w', col2: 'a', dir: 1, vel: 26 }); } S.agach = .6; } else { S.vy = Math.max(S.vy, 520); S.agach = .6; }
    }
    function obst(X, tipo, y) { const o = libre(obs); if (!o) return; const d = OBS[tipo]; o.on = true; o.x = X; o.tipo = tipo; o.w = d[0]; o.h = d[1]; o.y = y || 0; }
    function moneda(X, Y) { const m = libre(monedas); if (!m) return; m.on = true; m.x = X; m.y = Y; m.t = Math.random(); }
    function patron() {
      const x0 = W + 24; let ancho = 20;
      const arco = (X, n, alto) => { for (let i = 0; i < n; i++) moneda(X + i * 11, GY - 14 - Math.sin(Math.PI * (i + .5) / n) * alto); };
      const hilo = (X, n, y = GY - 14) => { for (let i = 0; i < n; i++) moneda(X + i * 12, y); };
      const dif = Math.min(1, S.dist / 3500), r = Math.random(), op = r < .16 ? 0 : r < .32 ? 1 : r < .44 ? 2 : r < .6 ? 3 : r < .74 ? 4 : r < .85 ? 5 : r < .93 ? 6 : 7;
      if (S.dist < 150) { obst(x0, 'cono'); return 20; }
      switch (op) {
        case 0: obst(x0, 'cono'); arco(x0 - 14, 4, 40); ancho = 40; break;
        case 1: obst(x0, 'caja'); arco(x0 - 16, 4, 46); ancho = 44; break;
        case 2: obst(x0, 'cajas'); arco(x0 - 20, 5, 66); ancho = 56; break;
        case 3: obst(x0, 'charco'); arco(x0 - 6, 4, 36); ancho = 44; break;
        case 4: obst(x0, 'pajaro', PAJ_Y); hilo(x0 + 26, 3, GY - 10); ancho = 40; break;
        case 5: obst(x0, 'cono'); obst(x0 + 26, 'cono'); arco(x0 - 8, 5, 50); ancho = 64; break;
        case 6: obst(x0, 'caja'); obst(x0 + 46 + dif * 8, 'cono'); ancho = 70; break;
        default: hilo(x0, 5); ancho = 56; break;
      }
      return ancho;
    }
    function morir(causa) {
      S.muerto = .01; M.sfx(causa === 'charco' ? 'splash' : 'golpe'); M.sfx('mareo'); M.sacudir(4, .4); M.frenar(.08);
      M.chispas(PX, S.y - med.h * .5, causa === 'charco' ? ['s', 'l', 'w'] : ['y', 'o', 'e', 'w'], 16, { vel: 90, arriba: 30 });
      S.vy = -220; S.suelo = false; A.reaccion('mareo', 2.5); A.modo = 'aire';
    }
    return {
      S, A,
      bajar() { presionar(); },
      soltar() { soltarSalto(); },
      deslizar(d) { if (d === 'abajo') agacharse(); },
      tecla(k, on) { if (k === 'arr' || k === 'accion') { if (on) presionar(); else soltarSalto(); } else if (k === 'abajo' && on) agacharse(); },
      actualizar(dt) {
        const mueve = (v) => { for (const o of obs) if (o.on) o.x -= v * dt; for (const m of monedas) if (m.on) m.x -= v * dt; for (const l of capas) l.o += v * l.f * dt; S.off += v * dt; };
        if (S.muerto) {
          S.muerto += dt; S.vy += 1100 * dt; S.y = Math.min(GY, S.y + S.vy * dt);
          if (S.y >= GY && !S.suelo) { S.y = GY; S.vy = 0; S.suelo = true; A.modo = 'quieto'; A.golpe(1.35, .65); M.polvo(PX, GY, 4, { col: 'w', col2: 'a', vel: 34 }); M.sfx('aterriza'); }
          S.v = Math.max(0, S.v - 220 * dt); mueve(S.v);
          if (S.muerto > 1.1) M.terminar(); return;
        }
        S.v = Math.min(215, 92 + M.t * 2.2); const v = S.v; S.dist += v * dt; mueve(v);
        // entrada diferida (para poder distinguir el salto del gesto de agacharse)
        if (S.pend >= 0) { S.pend -= dt; if (S.pend <= 0) { S.pend = -1; if (S.suelo || S.coy > 0) saltar(); else S.buf = .14; } }
        if (M.teclas.abajo) S.agach = Math.max(S.agach, .1);
        if (S.agach > 0) S.agach -= dt;
        // física
        if (!S.suelo) {
          S.vy += (S.aguanta && S.vy < 0 ? 720 : 1080) * dt; S.y += S.vy * dt;
          if (S.y >= GY) {
            S.y = GY; S.vy = 0; S.suelo = true; A.reaccion('aterriza'); M.sfx('aterriza');
            M.polvo(PX, GY, 4, { col: 'w', col2: 'a', vel: 30 });
            if (S.buf > 0 && S.aguanta) saltar();
          }
        } else S.coy = 0;
        if (S.buf > 0) S.buf -= dt;
        const agach = S.agach > 0 && S.suelo;
        A.modo = !S.suelo ? 'aire' : agach ? 'agachado' : 'corre'; A.ritmo = v / 120;
        // generar
        if (S.dist >= S.prox) { const a = patron(); S.prox = S.dist + a + Math.max(150, v * 1.0) + M.azar(0, 70); }
        // choque con la caja real del JBuddy
        const alto = agach ? HA : HH, bx0 = PX - HW, bx1 = PX + HW, by0 = S.y - alto, by1 = S.y;
        for (const o of obs) {
          if (!o.on) continue; if (o.x < -60) { o.on = false; continue; }
          const oy = o.tipo === 'pajaro' ? o.y - o.h / 2 : GY - o.h, ins = 3, ox0 = o.x - o.w / 2 + ins, ox1 = o.x + o.w / 2 - ins, oy0 = oy + (o.tipo === 'charco' ? 1 : ins), oy1 = oy + o.h - (o.tipo === 'pajaro' ? ins : 0);
          if (bx0 < ox1 && bx1 > ox0 && by0 < oy1 && by1 > oy0) { morir(o.tipo); return; }
          // casi: pasó rozando → festejo chiquito
          if (!o.paso && o.x < PX - 14) { o.paso = true; S.racha++; if (S.racha % 5 === 0) { A.emote('nota', .8); M.flota('¡BIEN!', PX + 10, S.y - med.h - 10, 'n'); } }
        }
        for (const m of monedas) {
          if (!m.on) continue; if (m.x < -10) { m.on = false; continue; }
          if (Math.abs(m.x - PX) < HW + 5 && m.y > by0 - 5 && m.y < by1 + 2) { m.on = false; S.nmon++; M.sfx('moneda', 1 + Math.min(.4, (S.nmon % 10) * .04)); M.chispas(m.x, m.y, ['y', 'c'], 6, { vel: 50 }); M.flota('+10', m.x, m.y - 6, 'y'); }
        }
        M.puntos = Math.floor(S.dist / 12) + S.nmon * 10;
        S.polvoT -= dt * v / 120; if (S.suelo && !agach && S.polvoT <= 0) { S.polvoT = .16; M.polvo(PX - 6, GY, 1, { col: 'w', col2: 'a', dir: -1, vel: 18, r1: 2 }); }
        for (const l of lin) { l.x -= v * 2.4 * dt; if (l.x < -30) { l.x = W + M.azar(0, 40); l.y = M.azar(20, 262); } }
        if (v > 160 && !S.avisoVel) { S.avisoVel = 1; M.anunciar('¡MÁS RÁPIDO!', 'o'); M.sfx('alerta'); A.reaccion('susto', .5); }
        S.cochesT -= dt; if (S.cochesT <= 0) { S.cochesT = M.azar(2.2, 5); const c = libre(coches); if (c) { c.on = true; c.dir = Math.random() < .5 ? 1 : -1; c.k = M.entero(0, 3); c.y = c.dir > 0 ? 350 : 376; c.x = c.dir > 0 ? W + 30 : -40; c.v = M.azar(50, 110); } }
        for (const c of coches) { if (!c.on) continue; c.x -= (c.dir > 0 ? v + c.v : v - c.v - 160) * dt; if (c.x < -60 || c.x > W + 60) c.on = false; }
      },
      dibujar(ctx) {
        const t = M.reloj, ph = ((S.dist / 3600 + .02) % 1);
        const bump = (c, w) => Math.max(0, 1 - Math.abs(ph - c) / w), sm = (a, b2, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b2 - a))); return q * q * (3 - 2 * q); };
        const noche = ph < .5 ? sm(.36, .46, ph) : 1 - sm(.74, .9, ph), ocaso = Math.max(bump(.34, .11), .7 * bump(.93, .06)) * (1 - noche * .8);
        const lluv = Math.max(0, Math.min(1, (Math.sin(S.dist / 1500 + 1.2) - .6) * 4)); cfgLluvia.alpha = lluv * .7;
        ctx.drawImage(skyD, 0, 0);
        if (ocaso > .01) { ctx.globalAlpha = ocaso; ctx.drawImage(skyO, 0, 0); ctx.globalAlpha = 1; }
        if (noche > .01) { ctx.globalAlpha = noche; ctx.drawImage(skyN, 0, 0); ctx.globalAlpha = 1; }
        // sol que baja detrás de la ciudad y luna que sube
        const sd = sm(.16, .44, ph), sy = Math.round(110 + sd * 150);
        if (noche < .98 && ph < .6 && lluv < .98) { ctx.globalAlpha = (1 - noche) * (1 - lluv); ctx.drawImage(sol, 128 - sol.width / 2, sy - sol.height / 2); ctx.globalAlpha = 1; }
        if (noche > .02) { const my = Math.round(250 - 180 * sm(.36, .62, ph) + 90 * sm(.74, .95, ph)); ctx.globalAlpha = noche; ctx.drawImage(luna_, 44 + Math.round(Math.sin(ph * 6) * 6) - 17, my - 17); ctx.globalAlpha = 1; }
        // (con lluvia el cielo se tapa de nubes grises: nada de sol con lluvia) y la luz del escenario se apaga
        if (lluv > .02) { ctx.globalAlpha = lluv * .62; ctx.fillStyle = mezcla('a', 'p', .45); ctx.fillRect(0, 0, W, 272); ctx.globalAlpha = 1; }
        this.luzAlfa = (1 - noche) * (1 - lluv) * (1 - ocaso * .3);
        cfgEstr.alpha = noche * .95 * (1 - lluv); cfgFugaz.alpha = noche * (1 - lluv);
        am.dibujar(ctx, 0);
        // dirigible que cruza
        const bx = Math.round(W + 60 - ((t * 7) % 360)); if (bx > -50 && bx < W + 10) { M.dib(blimp, bx, Math.round(48 + Math.sin(t * .8) * 3)); M.rect(bx + 43 + (Math.floor(t * 20) & 1), 57, 1, 3, 'e'); }
        capas.forEach((l) => M.capaH(l.c, l.o, l.y));
        M.rect(0, VER - 1, W, 1, 'k');
        // vereda (baldosas que corren) + calle
        M.capaH(ver, S.off, VER);
        M.rect(0, CALLE, W, H - CALLE, 'p'); for (let y = CALLE; y < H; y += 4) M.rect(0, y, W, 1, ASFALTO);
        const d = Math.floor(S.off) % 40; for (let x = -d; x < W; x += 40) M.rect(x, 362, 22, 3, 'y');
        M.rect(0, CALLE, W, 2, '#3a2952');
        // props de vereda (farola, árbol, banco) a la misma velocidad que el suelo
        M.capaH(capaProps.c, S.off, 8);
        // (los autos a escala de la gente —el doble—: primero el carril de atrás)
        ctx.imageSmoothingEnabled = false;
        for (const fila of [1, -1]) for (const c of coches) if (c.on && c.dir === fila) { M.sombraE(c.x, c.y + 9, 34, .32); const s = c.dir > 0 ? autos[c.k] : autosI[c.k]; ctx.drawImage(s, Math.round(c.x - s.width), Math.round(c.y - s.height * 2 + 10), s.width * 2, s.height * 2); }
        // (la calle mojada: reflejos que corren)
        if (lluv > .02) { ctx.globalAlpha = lluv * .35; const o = Math.floor(S.off * 1.2) % 60; for (let k = 0; k < 6; k++) for (let x0 = -o + k * 13; x0 < W; x0 += 60) M.rect(x0, CALLE + 6 + k * 10, 16 + (k % 3) * 6, 1, 'l'); ctx.globalAlpha = 1; }
        // tinte del momento del día sobre todo el escenario
        if (ocaso > .01) { ctx.globalAlpha = ocaso * .16; ctx.fillStyle = PAL.o; ctx.fillRect(0, 0, W, H); }
        if (noche > .01) { ctx.globalAlpha = noche * .46; ctx.fillStyle = PAL.p; ctx.fillRect(0, 0, W, H); }
        if (lluv > .02) { ctx.globalAlpha = lluv * .16; ctx.fillStyle = PAL.p; ctx.fillRect(0, 0, W, H); }
        ctx.globalAlpha = 1;
        // luces de ventanas, carteles, farolas y faros (de noche)
        if (noche > .02) {
          ctx.globalAlpha = noche * (.9 + .1 * Math.sin(t * 9));
          M.capaH(capas[1].l, capas[1].o, capas[1].y); M.capaH(capas[2].l, capas[2].o, capas[2].y); M.capaH(capaProps.l, S.off, 8);
          ctx.globalAlpha = 1;
          const po = Math.floor(S.off) % 300;
          for (let k = 0; k < 3; k++) {
            const lx = 60 - po + k * 300; if (lx < -40 || lx > W + 40) continue;
            ctx.globalAlpha = noche * .16; ctx.fillStyle = PAL.y; for (let j = 0; j < 66; j += 1) ctx.fillRect(Math.round(lx - j * .45 - 2), 236 + j, Math.round(j * .9 + 5), 1);
            ctx.globalAlpha = noche * .3; M.disco(lx, 234, 11, 'y'); ctx.globalAlpha = noche * .5; M.disco(lx, 234, 6, 'c'); ctx.globalAlpha = 1;
          }
          for (const c of coches) { if (!c.on) continue; const fx = c.dir > 0 ? c.x - 19 - 26 : c.x + 19; ctx.globalAlpha = noche * .35; M.rect(fx, c.y - 5, 26, 6, 'y'); ctx.globalAlpha = 1; }
        }
        if (lluv > .02) amLluvia.dibujar(ctx, 0);
        // líneas de velocidad
        if (S.v > 120) { ctx.globalAlpha = Math.min(.5, (S.v - 120) / 160); ctx.fillStyle = PAL.w; for (const l of lin) ctx.fillRect(Math.round(l.x), Math.round(l.y), l.l, 1); ctx.globalAlpha = 1; }
        // obstáculos y monedas
        for (const o of obs) {
          if (!o.on) continue;
          if (o.tipo !== 'pajaro' && o.tipo !== 'charco') M.sombraE(o.x, GY, o.w / 2 + 1, .3);
          if (o.tipo === 'cono') M.dib(cono_, o.x - 7, GY - 18);
          else if (o.tipo === 'caja') M.dib(caja_, o.x - 9, GY - 18);
          else if (o.tipo === 'cajas') M.dib(cajas_, o.x - 9, GY - 36);
          else if (o.tipo === 'charco') { M.dib(charco_, o.x - 16, GY - 4); if (Math.floor(t * 3) % 2) M.rect(o.x - 6 + Math.floor(t * 9) % 10, GY - 2, 2, 1, 'w'); }
          else { M.sombraE(o.x, GY, 6, .18); M.dib(pj[Math.floor(t * 8) & 1], o.x - 8, o.y - 6 - Math.round(Math.sin(t * 8))); }
        }
        for (const m of monedas) { if (!m.on) continue; ctx.globalAlpha = .25 * (.6 + .4 * Math.sin(t * 8 + m.t * 6)); M.disco(m.x, m.y, 8, 'y'); ctx.globalAlpha = 1; M.moneda(m.x, m.y, t + m.t); }
        // JBuddy
        if (M.petEnJuego) {
          const agach = S.agach > 0 && S.suelo && !S.muerto;
          A.sombra(ctx, PX, GY, GY - S.y);
          A.dibujar(ctx, PX, Math.round(S.y), agach ? { sx: 1.08, sy: .72 } : undefined);
        }
        // HUD
        if (!M.conHud) return;
        M.hudPuntos(); M.hudChip(3, 26, 'moneda', 'X' + S.nmon, 'y');
        const vel = Math.min(1, (S.v - 90) / 125); M.panel(W - 64, 3, 42, 21); M.texto('VEL', W - 60, 6, { color: 'l' }); M.barra(W - 60, 15, 34, 5, vel, vel > .7 ? 'r' : vel > .4 ? 'o' : 'f');
        if (M.t < 5 && M.estado === 'jugando') { M.panel(14, 196, W - 28, 30, .9); M.texto('TOCÁ: SALTAR', W / 2, 202, { alinear: 'centro', color: 'c' }); M.texto('DESLIZÁ ABAJO: AGACHARSE', W / 2, 214, { alinear: 'centro', color: 'c' }); }
      },
    };
  },
});
