// «Memoria pixel»: tablero de 4×4 con comidas y juguetes. Dalos vuelta de a dos y encontrá las parejas; el combo suma puntos.
import { ejecutar, W, H, spr, NOMBRES_ICONOS, mezcla, lienzo, PAL } from './motor.js';

const CW = 38, CH = 46, GX = 6, GY_ = 6, X0 = 5, Y0 = 94;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

function fondo() {
  const c = lienzo(W, H), x = c.getContext('2d'), r = rng(9);
  const a = mezcla('i', 'c', .55), b = mezcla('i', 'c', .72);
  for (let i = 0; i < W; i += 12) { x.fillStyle = (i / 12) % 2 ? a : b; x.fillRect(i, 0, 12, 336); }
  x.fillStyle = mezcla('i', 'c', .3); for (let j = 0; j < 336; j += 14) for (let i = (j / 14) % 2 ? 6 : 0; i < W; i += 12) { x.fillRect(i + 5, j + 4, 2, 2); }
  // estante con juguetes arriba
  x.fillStyle = PAL.D; x.fillRect(0, 70, W, 3); x.fillStyle = PAL.T; x.fillRect(0, 68, W, 2);
  // zócalo y piso
  x.fillStyle = PAL.d; x.fillRect(0, 336, W, 6); x.fillStyle = PAL.t; x.fillRect(0, 336, W, 2);
  for (let j = 342; j < H; j += 12) { x.fillStyle = (j / 12) % 2 ? PAL.t : mezcla('t', 'T', .4); x.fillRect(0, j, W, 12); x.fillStyle = PAL.T; x.fillRect(0, j, W, 1); for (let i = ((j / 12) % 2) * 20 + 8; i < W; i += 40) x.fillRect(i, j, 1, 12); }
  // alfombra
  const el = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let y = -ry; y <= ry; y++) { const dx = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); x.fillRect(cx - dx, cy + y, dx * 2, 1); } };
  el(90, 372, 62, 13, PAL.R); el(90, 372, 59, 11, PAL.r); el(90, 372, 46, 8, PAL.i); el(90, 372, 43, 7, PAL.r);
  // tapete de juego
  x.fillStyle = PAL.D; x.fillRect(0, 84, W, 226); x.fillStyle = PAL.d; x.fillRect(0, 85, W, 224); x.fillStyle = PAL.g; x.fillRect(2, 88, W - 4, 218); x.fillStyle = PAL.G;
  for (let j = 88; j < 306; j += 4) for (let i = (j / 4) % 2 ? 0 : 2; i < W; i += 4) x.fillRect(i + 2, j, 1, 1);
  return c;
}

export const jugar = (args) => ejecutar(args, {
  id: 'memoria', titulo: 'Memoria pixel',
  ayuda: ['Dá vuelta dos cartas y encontrá las parejas.', 'Con cada pareja seguida sube el combo. ¡Mirá bien al principio!'],
  plata: (p) => p / 22,
  crear(M) {
    const bg = fondo();
    const S = { cartas: [], sel: [], lock: 0, tiempo: 75, combo: 0, mejorCombo: 0, parejas: 0, tablero: 0, peek: 0, anim: '', animT: 0, repart: 0, limpio: 0 };

    function repartir() {
      const nombres = [...NOMBRES_ICONOS].sort(() => Math.random() - .5).slice(0, 8), mazo = nombres.concat(nombres).sort(() => Math.random() - .5);
      S.cartas = mazo.map((ic, i) => ({ ic, c: i % 4, f: Math.floor(i / 4), p: 1, obj: 1, hecha: false, salto: 0, nac: -i * .035 - .1 }));
      S.sel = []; S.parejas = 0; S.peek = 1.5 + (S.tablero ? 0 : .3); S.lock = S.peek; S.tablero++; S.limpio = 0;
    }
    repartir();
    const rect = (k) => ({ x: X0 + k.c * (CW + GX), y: Y0 + k.f * (CH + GY_), w: CW, h: CH });
    function resolver() {
      const [a, b] = S.sel;
      if (a.ic === b.ic) {
        a.hecha = b.hecha = true; a.salto = b.salto = .4; S.combo++; S.mejorCombo = Math.max(S.mejorCombo, S.combo); S.parejas++;
        const pts = Math.min(150, 50 + 25 * (S.combo - 1)); M.puntos += pts; S.tiempo += 2;
        M.sfx('moneda'); M.flota('+' + pts, W / 2, 80, 'y');
        for (const k of [a, b]) { const r = rect(k); M.chispas(r.x + CW / 2, r.y + CH / 2, ['y', 'c', 'i', 'n'], 10, { vel: 70 }); }
        S.anim = 'salta'; S.animT = .6; S.sel = []; S.lock = .15;
        if (S.parejas === 8) {
          M.puntos += 200; S.tiempo += 15; M.sfx('ganar'); M.flota('¡TABLERO!  +200', W / 2, 62, 'c'); S.limpio = 1.3; S.lock = 9;
          for (let i = 0; i < 40; i++) M.chispas(M.azar(10, W - 10), M.azar(80, 200), ['y', 'r', 'b', 'n', 'i'], 1, { vel: 90, arriba: 100, vida: 1.1 });
        }
      } else {
        S.combo = 0; M.sfx('error'); a.obj = b.obj = 0; S.sel = []; S.lock = .12; S.anim = 'cae'; S.animT = .6; M.sacudir(1, .15);
      }
    }
    return {
      S,
      bajar(x, y) {
        if (S.lock > 0 || S.sel.length >= 2) return;
        for (const k of S.cartas) {
          const r = rect(k);
          if (!k.hecha && k.obj === 0 && x >= r.x - 2 && x < r.x + r.w + 2 && y >= r.y - 2 && y < r.y + r.h + 2) { k.obj = 1; S.sel.push(k); M.sfx('flip'); if (S.sel.length === 2) S.lock = .55; break; }
        }
      },
      actualizar(dt) {
        if (S.peek > 0) { S.peek -= dt; if (S.peek <= 0) { for (const k of S.cartas) k.obj = 0; S.lock = .3; } }
        else S.tiempo -= dt;
        if (S.animT > 0) S.animT -= dt;
        if (S.lock > 0 && !S.limpio) { S.lock -= dt; }
        if (S.sel.length === 2 && S.lock <= 0 && S.sel.every((k) => k.p >= 1)) resolver();
        for (const k of S.cartas) { if (k.nac < 0) { k.nac += dt; } const d = (k.obj - k.p) * 1; if (d) k.p = Math.max(0, Math.min(1, k.p + Math.sign(d) * dt / .16)); if (k.salto > 0) k.salto -= dt; }
        if (S.limpio > 0) { S.limpio -= dt; if (S.limpio <= 0) { S.lock = 0; repartir(); } }
        if (S.tiempo <= 0) { S.tiempo = 0; M.sfx('error'); M.terminar(); }
      },
      dibujar(ctx) {
        ctx.drawImage(bg, 0, 0);
        // cartas
        for (const k of S.cartas) {
          if (k.nac < 0) continue;
          const r = rect(k), cx = r.x + CW / 2, nac = Math.min(1, (k.nac + .1 + 0) < 0 ? 0 : 1);
          const sc = Math.abs(Math.cos(Math.PI * k.p)), w = Math.max(2, Math.round(CW * sc)), arriba = k.p > .5, sal = k.salto > 0 ? -Math.round(Math.sin(k.salto / .4 * Math.PI) * 5) : 0, x = Math.round(cx - w / 2), y = r.y + sal;
          M.rect(x, y + 2, w, CH, 'G');
          M.rect(x, y, w, CH, 'k');
          if (w > 4) {
            if (arriba) {
              M.rect(x + 1, y + 1, w - 2, CH - 2, k.hecha ? mezcla('c', 'n', .55) : 'c'); M.rect(x + 1, y + CH - 4, w - 2, 3, k.hecha ? mezcla('c', 'n', .8) : mezcla('c', 't', .4));
              const ic = spr(k.ic), iw = Math.max(2, Math.round(32 * sc)); ctx.drawImage(ic, 0, 0, 16, 16, Math.round(cx - iw / 2), y + 7, iw, 32);
              if (k.hecha && w > 20) { for (const [i, j] of [[0, 2], [1, 3], [2, 2], [3, 1], [4, 0]]) { M.rect(x + w - 10 + i * 1.5, y + 4 + j * 1.5, 2, 2, 'g'); } }
            } else {
              M.rect(x + 1, y + 1, w - 2, CH - 2, 'm'); M.rect(x + 2, y + 2, w - 4, CH - 4, 'p');
              ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 3, w - 6, CH - 6); ctx.clip(); ctx.fillStyle = PAL.m;
              for (let j = 0; j < 11; j++) for (let i = 0; i < 9; i++) if ((i + j) % 2 === 0) ctx.fillRect(r.x + 3 + i * 4, y + 3 + j * 4, 2, 2);
              ctx.restore();
              if (w > 14) { const bw = Math.max(4, Math.round(24 * sc)); M.rect(cx - bw / 2, y + 14, bw, 18, 'k'); M.rect(cx - bw / 2 + 1, y + 15, bw - 2, 16, 'y'); if (bw > 14) M.texto('?', cx, y + 19, { alinear: 'centro', esc: 1, color: 'k', sombra: 'Y' }); }
            }
          }
        }
        // mascota
        const anim = S.animT > 0 ? S.anim : 'quieto';
        M.pet.dibujar(ctx, M.pet.f(anim, M.reloj), 90, 376, false);
        // HUD
        M.placa(3, 4, 140, 36);
        M.texto(M.puntos, 7, 8, { esc: 2, color: 'w' });
        const t = Math.ceil(S.tiempo), tc = S.tiempo < 10 && Math.floor(M.reloj * 4) % 2 ? 'r' : S.tiempo < 20 ? 'o' : 'y';
        M.texto(t, 138, 8, { esc: 2, color: tc, alinear: 'der' });
        const frac = Math.max(0, Math.min(1, S.tiempo / 75)); M.rect(6, 29, 134, 7, 'k'); M.rect(7, 30, 132, 5, 'p'); M.rect(7, 30, Math.round(132 * frac), 5, S.tiempo < 10 ? 'r' : S.tiempo < 20 ? 'o' : 'f'); M.rect(7, 30, Math.round(132 * frac), 1, 'w');
        M.placa(3, 44, W - 6, 14, .35);
        M.texto('PAREJAS ' + S.parejas + '/8', 8, 48, { color: 'c' });
        if (S.combo > 1) M.texto('COMBO X' + S.combo, W - 8, 48, { color: 'y', alinear: 'der' });
        if (S.peek > 0 && M.estado === 'jugando') M.texto('¡MEMORIZÁ!', W / 2, 68, { alinear: 'centro', color: 'w', esc: 1 });
        if (S.peek <= 0 && S.sel.length === 0 && M.t < 7 && S.parejas === 0 && M.estado === 'jugando') M.texto('TOCÁ UNA CARTA', W / 2, 322, { alinear: 'centro', color: 'c' });
      },
    };
  },
});
