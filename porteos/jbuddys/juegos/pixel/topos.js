// «Tocá los bichitos»: 9 cuevas, bichitos que asoman un ratito. Tocalos antes de que se escondan, ¡pero no despiertes al dormilón! 45 segundos.
import { ejecutar, W, H, icono, mezcla, lienzo, contorno, PAL } from './motor.js';

const COLX = [32, 90, 148], FILY = [158, 240, 322], RX = 24, RY = 9, DUR = 45;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

function fondo() {
  const c = lienzo(W, H), x = c.getContext('2d'), r = rng(17);
  const n = 8; for (let i = 0; i < n; i++) { x.fillStyle = mezcla('s', 'l', i / (n - 1)); x.fillRect(0, Math.floor(i * 100 / n), W, Math.ceil(100 / n) + 1); }
  for (let i = 0; i < W; i++) { const h = 16 + Math.sin(i / 21) * 8 + Math.sin(i / 8) * 2; x.fillStyle = mezcla('f', 's', .5); x.fillRect(i, Math.round(104 - h), 1, h); }
  for (let k = 0; k < 8; k++) { const tx = 8 + k * 23 + Math.floor(r() * 8); x.fillStyle = PAL.G; x.fillRect(tx, 90, 8, 12); x.fillStyle = PAL.g; x.fillRect(tx + 1, 86, 6, 5); x.fillRect(tx - 1, 91, 10, 6); }
  // pasto
  x.fillStyle = PAL.f; x.fillRect(0, 104, W, H - 104);
  for (let j = 104; j < H; j += 16) { x.fillStyle = (j / 16) % 2 ? mezcla('f', 'n', .25) : PAL.f; x.fillRect(0, j, W, 16); }
  // cerca
  x.fillStyle = PAL.k; x.fillRect(0, 94, W, 14); for (let i = 0; i < W; i += 12) { x.fillStyle = PAL.c; x.fillRect(i + 1, 95, 9, 12); x.fillStyle = PAL.t; x.fillRect(i + 8, 95, 2, 12); x.fillStyle = PAL.w; x.fillRect(i + 1, 95, 9, 1); }
  x.fillStyle = PAL.d; x.fillRect(0, 99, W, 2); x.fillRect(0, 105, W, 1); x.fillStyle = PAL.G; x.fillRect(0, 108, W, 2);
  // matitas, flores
  for (let k = 0; k < 120; k++) { const px = Math.floor(r() * W), py = 112 + Math.floor(r() * (H - 118)); x.fillStyle = r() < .5 ? PAL.g : PAL.n; x.fillRect(px, py, 1, 2); x.fillRect(px + 1, py + 1, 1, 1); }
  for (let k = 0; k < 18; k++) { const px = Math.floor(r() * (W - 6)) + 2, py = 120 + Math.floor(r() * (H - 130)); if (FILY.some((fy, i) => Math.abs(py - fy) < 22) && COLX.some((cx) => Math.abs(px - cx) < 30)) continue; const cc = [PAL.i, PAL.y, PAL.w, PAL.o][k & 3]; x.fillStyle = cc; x.fillRect(px, py, 1, 1); x.fillRect(px - 1, py + 1, 3, 1); x.fillRect(px, py + 2, 1, 1); x.fillStyle = PAL.y; x.fillRect(px, py + 1, 1, 1); }
  // cuevas (parte de atrás)
  const el = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let y = -ry; y <= ry; y++) { const dx = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); x.fillRect(cx - dx, cy + y, dx * 2, 1); } };
  for (const cy of FILY) for (const cx of COLX) { el(cx, cy + 4, RX + 3, RY + 3, PAL.D); el(cx, cy + 3, RX + 3, RY + 2, PAL.d); el(cx, cy + 1, RX + 1, RY + 1, PAL.T); el(cx, cy + 1, RX - 1, RY - 1, PAL.k); el(cx, cy + 2, RX - 4, RY - 3, mezcla('k', 'p', .4)); }
  return c;
}
function bicho(c, osc, luz, tipo, est) {
  return contorno(icono(28, 29, (g) => {
    if (tipo === 0) { g.d(5, 7, 3, c); g.d(22, 7, 3, c); g.d(5, 7, 1, 'i'); g.d(22, 7, 1, 'i'); }
    if (tipo === 1) { g.r(8, 0, 1, 7, osc); g.r(19, 0, 1, 7, osc); g.d(8, 1, 1, 'y'); g.d(19, 1, 1, 'y'); }
    if (tipo === 2) { g.r(5, 3, 3, 6, luz); g.r(20, 3, 3, 6, luz); g.p(5, 2, luz); g.p(22, 2, luz); }
    g.e(14, 17.5, 12.2, 10.8, osc); g.e(14, 16.5, 12, 10.3, c); g.e(14, 22, 8, 4.2, luz);
    g.r(4, 12, 2, 1, luz); g.r(5, 11, 2, 1, luz);
    if (est === 'golpe') { for (let i = 0; i < 4; i++) { g.p(8 + i, 13 + i, 'k'); g.p(11 - i, 13 + i, 'k'); g.p(17 + i, 13 + i, 'k'); g.p(20 - i, 13 + i, 'k'); } g.r(12, 22, 4, 2, 'k'); g.r(13, 22, 2, 1, 'r'); }
    else if (est === 'dormido') { g.r(7, 16, 5, 1, 'k'); g.p(7, 15, 'k'); g.p(11, 15, 'k'); g.r(16, 16, 5, 1, 'k'); g.p(16, 15, 'k'); g.p(20, 15, 'k'); g.r(13, 21, 2, 2, 'k'); g.p(13, 20, 'k'); }
    else { g.r(7, 12, 4, 7, 'k'); g.r(17, 12, 4, 7, 'k'); g.r(7, 12, 2, 2, 'w'); g.r(17, 12, 2, 2, 'w'); g.p(9, 15, 'w'); g.p(19, 15, 'w'); g.p(12, 21, 'k'); g.p(13, 22, 'k'); g.p(14, 22, 'k'); g.p(15, 21, 'k'); if (tipo === 0) { g.r(13, 23, 2, 2, 'w'); } }
    g.r(3, 19, 3, 2, 'i'); g.r(22, 19, 3, 2, 'i');
    if (est === 'dormido') { g.r(5, 6, 18, 4, 'r'); g.r(8, 3, 12, 3, 'r'); g.r(12, 1, 6, 2, 'r'); g.r(5, 9, 18, 2, 'w'); g.d(18, 1, 2, 'w'); g.d(14, 7, 0, 'R'); g.r(10, 5, 2, 1, 'R'); g.r(16, 4, 2, 1, 'R'); }
  }), 'k');
}
const PIELES = [['i', 'R', 'c', 0], ['s', 'B', 'l', 1], ['n', 'g', 'c', 2], ['o', 'O', 'y', 0], ['f', 'G', 'n', 1]];

export const jugar = (args) => ejecutar(args, {
  id: 'topos', titulo: 'Tocá los bichitos',
  ayuda: ['Tocá a los bichitos antes de que se escondan.', '¡No despiertes al dormilón del gorrito! El dorado vale más.'],
  plata: (p) => p / 20,
  crear(M) {
    const bg = fondo();
    const sp = PIELES.map(([c, o, l, t]) => ({ n: bicho(c, o, l, t, 'normal'), g: bicho(c, o, l, t, 'golpe') }));
    const dorado = { n: bicho('y', 'Y', 'c', 1, 'normal'), g: bicho('y', 'Y', 'c', 1, 'golpe') };
    const dormi = { n: bicho('m', 'p', 'a', 0, 'dormido'), g: bicho('m', 'p', 'a', 0, 'golpe') };
    const S = { h: Array.from({ length: 9 }, (_, i) => ({ i, cx: COLX[i % 3], cy: FILY[Math.floor(i / 3)], est: 'vacio', t: 0, vida: 0, alt: 0, tipo: 'n', sk: 0 })), tiempo: DUR, spawn: .6, combo: 0, mult: 1, anim: '', animT: 0, mart: null, golpes: 0, fallos: 0 };
    const dif = () => Math.min(1, M.t / 38);
    function aparecer() {
      const libres = S.h.filter((h) => h.est === 'vacio'); if (!libres.length) return;
      const h = M.elegir(libres), d = dif(), r = Math.random();
      h.tipo = M.t > 7 && r < .08 ? 'dorado' : r < .26 ? 'dormi' : 'n'; h.sk = M.entero(0, sp.length - 1);
      h.vida = M.lerp(1.2, .62, d) * (h.tipo === 'dorado' ? .75 : h.tipo === 'dormi' ? 1.5 : 1) * M.azar(.9, 1.1); h.est = 'sube'; h.t = 0; h.alt = 0;
    }
    function golpear(h, x, y) {
      S.mart = { x: h.cx, y: h.cy - 8, t: 0 };
      if (h.tipo === 'dormi') {
        M.puntos = Math.max(0, M.puntos - 15); S.tiempo = Math.max(0, S.tiempo - 2); S.combo = 0; S.mult = 1; M.sfx('error'); M.sacudir(3, .3); S.anim = 'cae'; S.animT = .8;
        M.flota('-15  -2S', h.cx, h.cy - 40, 'r'); M.chispas(h.cx, h.cy - 14, ['m', 'a', 'e'], 10, { vel: 70 }); S.fallos++;
      } else {
        S.combo++; S.mult = Math.min(4, 1 + Math.floor(S.combo / 4)); const rapido = h.t < .5 ? 5 : 0;
        const pts = h.tipo === 'dorado' ? 50 : (10 + rapido) * S.mult; M.puntos += pts; S.golpes++;
        M.sfx(h.tipo === 'dorado' ? 'ganar' : 'pop'); if (h.tipo === 'dorado') M.sfx('moneda'); S.anim = 'salta'; S.animT = .5;
        M.flota('+' + pts, h.cx, h.cy - 42, h.tipo === 'dorado' ? 'c' : 'y'); M.chispas(h.cx, h.cy - 16, h.tipo === 'dorado' ? ['y', 'c', 'w'] : ['y', 'w', 'i', 's'], 12, { vel: 90, arriba: 20 });
        if (S.combo > 0 && S.combo % 4 === 0) M.flota('COMBO X' + S.mult, W / 2, 76, 'c');
      }
      h.est = 'golpeado'; h.t = 0;
    }
    return {
      S,
      bajar(x, y) {
        let mejor = null, md = 1e9;
        for (const h of S.h) {
          if (x < h.cx - 29 || x > h.cx + 29 || y < h.cy - 50 || y > h.cy + 22) continue; const d = Math.abs(x - h.cx) + Math.abs(y - (h.cy - 12)) * .6;
          if ((h.est === 'sube' || h.est === 'arriba') && h.alt > .3) { if (d < md) { md = d; mejor = h; } }
        }
        if (mejor) { golpear(mejor, x, y); return; }
        // tocó en vacío
        let cerca = null, cd = 1e9; for (const h of S.h) { const d = Math.abs(x - h.cx) + Math.abs(y - h.cy); if (d < cd && Math.abs(x - h.cx) < 32 && y > h.cy - 52 && y < h.cy + 24) { cd = d; cerca = h; } }
        if (cerca) { S.mart = { x: cerca.cx, y: cerca.cy - 8, t: 0 }; M.sfx('clic'); }
        if (S.combo > 0) { S.combo = 0; S.mult = 1; }
        M.chispas(x, y, ['g', 'n'], 4, { vel: 30 });
      },
      actualizar(dt) {
        S.tiempo -= dt; if (S.animT > 0) S.animT -= dt; if (S.mart) { S.mart.t += dt; if (S.mart.t > .3) S.mart = null; }
        S.spawn -= dt; const d = dif();
        const activos = S.h.filter((h) => h.est !== 'vacio').length, maxS = 1 + Math.floor(d * 2.6);
        if (S.spawn <= 0 && activos < maxS) { aparecer(); S.spawn = M.lerp(.85, .34, d) * M.azar(.75, 1.25); }
        else if (S.spawn <= 0) S.spawn = .15;
        for (const h of S.h) {
          if (h.est === 'vacio') continue; h.t += dt;
          if (h.est === 'sube') { h.alt = Math.min(1, h.t / .13); if (h.alt >= 1) { h.est = 'arriba'; h.t = 0; } }
          else if (h.est === 'arriba') { h.alt = 1; if (h.t >= h.vida) { h.est = 'baja'; h.t = 0; if (h.tipo === 'n') { if (S.combo > 0) { S.combo = 0; S.mult = 1; } } } }
          else if (h.est === 'baja') { h.alt = Math.max(0, 1 - h.t / .16); if (h.alt <= 0) { h.est = 'vacio'; } }
          else if (h.est === 'golpeado') { h.alt = Math.max(0, 1 - Math.max(0, h.t - .12) / .2); if (h.t > .32) h.est = 'vacio'; }
        }
        if (S.tiempo <= 0) { S.tiempo = 0; M.sfx('ganar'); M.terminar(); }
      },
      dibujar(ctx) {
        ctx.drawImage(bg, 0, 0);
        for (let i = 0; i < 3; i++) { const cx = ((i * 75 + M.reloj * (4 + i * 2)) % (W + 60)) - 30, cy = 20 + i * 24; M.disco(cx, cy, 6, 'w'); M.disco(cx + 9, cy + 2, 7, 'w'); M.disco(cx - 9, cy + 3, 5, 'w'); M.rect(cx - 11, cy + 3, 27, 5, 'w'); }
        const el = (cx, cy, rx, ry, col) => { ctx.fillStyle = PAL[col] || col; for (let y = 0; y <= ry; y++) { const dx = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); ctx.fillRect(cx - dx, cy + y, dx * 2, 1); } };
        for (const h of S.h) {
          if (h.est !== 'vacio') {
            const imgs = h.tipo === 'dorado' ? dorado : h.tipo === 'dormi' ? dormi : sp[h.sk], img = h.est === 'golpeado' ? imgs.g : imgs.n;
            const sube = Math.round((1 - (h.est === 'golpeado' ? Math.min(1, h.alt) : h.alt)) * 30), squash = h.est === 'golpeado' && h.t < .12 ? .78 : 1;
            ctx.save(); ctx.beginPath(); ctx.rect(h.cx - 34, h.cy - 70, 68, 70 + 2); ctx.clip();
            const bob = h.est === 'arriba' ? Math.round(Math.sin(M.reloj * 10 + h.i) * 1) : 0;
            const ih = img.height, sy = Math.round(h.cy + 2 - ih * squash + sube + bob); ctx.drawImage(img, Math.round(h.cx - img.width / 2), sy, img.width, Math.round(ih * squash));
            ctx.restore();
            if (h.tipo === 'dormi' && h.alt > .6) { const k = (M.reloj * 1.2 + h.i) % 1; M.texto('Z', h.cx + 12 + k * 6, h.cy - 36 - k * 14, { color: 'l', esc: k > .5 ? 1 : 2 }); }
            if (h.tipo === 'dorado' && h.alt > .6 && Math.floor(M.reloj * 8) % 2) { M.rect(h.cx - 16, h.cy - 34, 1, 3, 'w'); M.rect(h.cx - 17, h.cy - 33, 3, 1, 'w'); M.rect(h.cx + 14, h.cy - 26, 1, 3, 'y'); M.rect(h.cx + 13, h.cy - 25, 3, 1, 'y'); }
          }
          // labio delantero de la cueva
          el(h.cx, h.cy + 1, RX + 1, RY + 1, 'T'); el(h.cx, h.cy + 4, RX + 3, RY + 2, 'd'); el(h.cx, h.cy + 7, RX + 2, RY, 'D'); M.rect(h.cx - 22, h.cy + 2, 44, 1, 'c'); M.rect(h.cx - 12, h.cy + 3, 5, 1, 't');
        }
        // martillo
        if (S.mart) { const m = S.mart, k = Math.min(1, m.t / .08); ctx.globalAlpha = m.t > .2 ? 1 - (m.t - .2) / .1 : 1; const hx = m.x + 8 - k * 8, hy = m.y - 46 + k * 36;
          M.linea(hx + 6, hy + 2, hx + 18 - k * 4, hy - 26, 'k'); M.linea(hx + 7, hy + 2, hx + 19 - k * 4, hy - 26, 'D'); M.linea(hx + 8, hy + 2, hx + 20 - k * 4, hy - 26, 'd');
          M.rect(hx - 12, hy - 8, 26, 16, 'k'); M.rect(hx - 11, hy - 7, 24, 14, 'r'); M.rect(hx - 11, hy - 7, 24, 3, 'i'); M.rect(hx - 11, hy + 4, 24, 3, 'R'); ctx.globalAlpha = 1; }
        // mascota
        const anim = S.animT > 0 ? S.anim : 'quieto'; M.pet.dibujar(ctx, M.pet.f(anim, M.reloj), 90, 384, false);
        // HUD
        M.placa(3, 4, 140, 36); M.texto(M.puntos, 7, 8, { esc: 2, color: 'w' });
        const tc = S.tiempo < 8 && Math.floor(M.reloj * 4) % 2 ? 'r' : S.tiempo < 15 ? 'o' : 'y'; M.texto(Math.ceil(S.tiempo), 138, 8, { esc: 2, color: tc, alinear: 'der' });
        const fr = Math.max(0, S.tiempo / DUR); M.rect(6, 29, 134, 7, 'k'); M.rect(7, 30, 132, 5, 'p'); M.rect(7, 30, Math.round(132 * fr), 5, S.tiempo < 8 ? 'r' : S.tiempo < 15 ? 'o' : 'f'); M.rect(7, 30, Math.round(132 * fr), 1, 'w');
        if (S.combo >= 2) { M.placa(3, 44, 78, 12); M.texto('COMBO ' + S.combo + (S.mult > 1 ? ' X' + S.mult : ''), 7, 47, { color: 'y' }); }
        if (M.t < 5 && M.estado === 'jugando') M.texto('TOCÁ A LOS BICHITOS', W / 2, 70, { alinear: 'centro', color: 'c' });
      },
    };
  },
});
