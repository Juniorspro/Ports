// «Atrapá la comida»: el JBuddy corre de lado y atrapa lo rico que cae; esquivá piedras y comida podrida. 3 vidas.
import { ejecutar, W, H, spr, icono, mezcla, lienzo, PAL } from './motor.js';

const GY = 352, SUELO = 334;
const BUENAS = ['manzana', 'banana', 'galleta', 'queso', 'zanahoria', 'pez'];

function capaCielo() {
  const c = lienzo(W, H), x = c.getContext('2d'), bandas = 9, alto = 300;
  for (let i = 0; i < bandas; i++) {
    const y0 = Math.floor(i * alto / bandas), y1 = Math.floor((i + 1) * alto / bandas), col = mezcla('s', 'l', i / (bandas - 1));
    x.fillStyle = col; x.fillRect(0, y0, W, y1 - y0 + 1);
    if (i < bandas - 1) { x.fillStyle = mezcla('s', 'l', (i + 1) / (bandas - 1)); for (let k = 0; k < W; k += 2) { x.fillRect(k, y1 - 2 + (k & 2 ? 0 : 0), 1, 1); x.fillRect(k + 1, y1 - 1, 1, 1); } }
  }
  x.fillStyle = PAL.l; x.fillRect(0, alto, W, H - alto);
  // sol
  const g = { d: (cx, cy, r, col) => { x.fillStyle = col; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r) x.fillRect(cx + i, cy + j, 1, 1); } };
  g.d(138, 62, 17, mezcla('y', 'l', .5)); g.d(138, 62, 13, PAL.y); g.d(134, 58, 4, PAL.c);
  return c;
}
function capaColinas(base, alt, fase, arboles) {
  const w = W + 30, c = lienzo(w, H), x = c.getContext('2d');
  for (let i = 0; i < w; i++) {
    const h = alt + Math.sin((i + fase) / 17) * 9 + Math.sin((i + fase) / 7) * 3, y = Math.round(SUELO - h);
    x.fillStyle = base; x.fillRect(i, y, 1, H - y);
    x.fillStyle = mezcla(base, '#ffffff', .22); x.fillRect(i, y, 1, 2);
  }
  if (arboles) for (let k = 0; k < 6; k++) {
    const tx = 12 + k * 29 + (k * 7 % 11), ty = Math.round(SUELO - alt - Math.sin((tx + fase) / 17) * 9 - Math.sin((tx + fase) / 7) * 3);
    x.fillStyle = PAL.D; x.fillRect(tx, ty - 6, 2, 7);
    for (const [dx, dy, r, col] of [[1, -12, 6, PAL.G], [-3, -9, 4, PAL.g], [5, -9, 4, PAL.g], [0, -14, 4, PAL.f]]) { x.fillStyle = col; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r) x.fillRect(tx + dx + i, ty + dy + j, 1, 1); }
  }
  return c;
}
function capaSuelo() {
  const c = lienzo(W, H), x = c.getContext('2d');
  x.fillStyle = PAL.f; x.fillRect(0, SUELO, W, H - SUELO);
  x.fillStyle = PAL.n; x.fillRect(0, SUELO, W, 3); x.fillStyle = PAL.g; for (let k = 0; k < W; k += 3) x.fillRect(k, SUELO + 3, 1, 1 + ((k * 7) % 3 === 0 ? 1 : 0));
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 90; k++) { const px = Math.floor(r() * W), py = SUELO + 6 + Math.floor(r() * (H - SUELO - 8)); x.fillStyle = r() < .5 ? PAL.g : PAL.n; x.fillRect(px, py, 1, 2); if (r() < .3) { x.fillRect(px - 1, py + 1, 1, 1); } }
  for (let k = 0; k < 16; k++) { const px = Math.floor(r() * (W - 4)) + 2, py = SUELO + 14 + Math.floor(r() * (H - SUELO - 22)), cs = [PAL.i, PAL.y, PAL.w, PAL.o][k & 3]; x.fillStyle = cs; x.fillRect(px, py, 1, 1); x.fillRect(px - 1, py + 1, 3, 1); x.fillRect(px, py + 2, 1, 1); x.fillStyle = PAL.y; x.fillRect(px, py + 1, 1, 1); }
  x.fillStyle = PAL.g; x.fillRect(0, H - 6, W, 6); x.fillStyle = PAL.G; for (let k = 0; k < W; k += 4) x.fillRect(k, H - 6, 2, 2);
  return c;
}
function nube(w) {
  return icono(w, Math.round(w * .45), (g) => { const h = Math.round(w * .45); g.e(w * .3, h * .62, w * .22, h * .34, 'w'); g.e(w * .55, h * .45, w * .26, h * .42, 'w'); g.e(w * .76, h * .65, w * .2, h * .3, 'w'); g.r(Math.round(w * .12), Math.round(h * .66), Math.round(w * .74), Math.round(h * .26), 'w'); g.r(Math.round(w * .12), Math.round(h * .86), Math.round(w * .74), 2, 'l'); });
}

export const jugar = (args) => ejecutar(args, {
  id: 'atrapa', titulo: 'Atrapá la comida',
  ayuda: ['Arrastrá el dedo para mover a tu JBuddy.', 'Atrapá lo rico. ¡Esquivá las piedras y lo podrido!'],
  plata: (p) => p / 22,
  crear(M) {
    const cielo = capaCielo(), lejos = capaColinas(mezcla('#5fbf6e', '#7ec4e8', .55), 40, 5, false), cerca = capaColinas(mezcla('#5fbf6e', '#2f7d5b', .25), 20, 60, true), suelo = capaSuelo();
    const nubes = [0, 1, 2, 3].map((i) => ({ x: i * 50, y: 24 + (i * 37) % 120, v: 3 + i * 1.4, spr: nube(26 + (i % 3) * 12) }));
    const S = { px: W / 2, vx: 0, cara: false, items: [], vidas: 3, combo: 0, mejorCombo: 0, inv: 0, spawn: 1.1, animT: 0, anim: '', base: 0, drag0: 0 };

    const mult = () => Math.min(4, 1 + Math.floor(S.combo / 5));
    function aparece() {
      const dif = Math.min(1, M.t / 100), malo = Math.random() < .22 + dif * .18;
      const tipo = malo ? (Math.random() < .55 ? 'piedra' : 'podrida') : (Math.random() < .07 ? 'torta' : M.elegir(BUENAS));
      S.items.push({ x: M.azar(14, W - 14), y: -10, vy: M.azar(.88, 1.15) * (60 + dif * 100), tipo, malo, ph: M.azar(6.28) });
    }
    function atrapar(it) {
      if (it.malo) {
        S.combo = 0; S.vidas--; S.inv = 1.1; S.anim = 'cae'; S.animT = .45;
        M.sfx('golpe'); M.sacudir(3, .3); M.chispas(it.x, it.y, ['a', 'e', 'k'], 12, { vel: 70 });
        if (S.vidas <= 0) { S.animT = 9; M.sfx('error'); M.terminar(); }
      } else {
        S.combo++; S.mejorCombo = Math.max(S.mejorCombo, S.combo);
        const pts = (it.tipo === 'torta' ? 30 : 10) * mult(); M.puntos += pts;
        M.sfx(it.tipo === 'torta' ? 'moneda' : 'comer'); S.anim = 'salta'; S.animT = .22;
        M.chispas(it.x, it.y, ['y', 'c', 'o', 'i'], 9, { vel: 60, arriba: 40 }); M.flota('+' + pts, it.x, it.y - 8, it.tipo === 'torta' ? 'i' : 'y');
        if (S.combo > 0 && S.combo % 5 === 0) { M.flota('COMBO X' + mult(), W / 2, 90, 'c'); M.sfx('ganar'); }
      }
    }
    function mover(dt) {
      let dir = (M.teclas.der ? 1 : 0) - (M.teclas.izq ? 1 : 0), obj;
      if (M.ptr.abajo && M.estado === 'jugando') obj = Math.max(14, Math.min(W - 14, S.base + (M.ptr.x - S.drag0) * 1.35));
      else if (dir) obj = S.px + dir * 400 * dt; else obj = S.px;
      const nuevo = S.px + Math.max(-420 * dt, Math.min(420 * dt, (obj - S.px) * .5 * 60 * dt));
      const cl = Math.max(14, Math.min(W - 14, nuevo)); S.vx = (cl - S.px) / dt; S.px = cl;
      if (Math.abs(S.vx) > 20) S.cara = S.vx < 0;
    }
    return {
      S,
      bajar(x) { S.base = S.px; S.drag0 = x; },
      actualizar(dt) {
        mover(dt); const dif = Math.min(1, M.t / 100);
        if (S.inv > 0) S.inv -= dt; if (S.animT > 0) S.animT -= dt;
        S.spawn -= dt; if (S.spawn <= 0) { aparece(); S.spawn = M.lerp(1.0, .42, dif) * M.azar(.8, 1.2); if (M.t < 3 && S.items.length === 0) S.spawn = .2; }
        const caja = { x: S.px - 11, y: GY - 28, w: 22, h: 18 };
        for (let i = S.items.length - 1; i >= 0; i--) {
          const it = S.items[i]; it.y += it.vy * dt; it.vy += 18 * dt;
          if (M.choca({ x: it.x - 6, y: it.y - 6, w: 12, h: 12 }, caja)) {
            if (it.malo && S.inv > 0) { /* invulnerable: la piedra rebota sin daño */ M.chispas(it.x, it.y, 'e', 5, { vel: 40 }); } else atrapar(it);
            S.items.splice(i, 1); continue;
          }
          if (it.y > GY - 6) {
            if (!it.malo) { S.combo = 0; M.chispas(it.x, GY - 4, ['t', 'T'], 5, { vel: 35, ang: -1.57, arriba: 30 }); } else M.chispas(it.x, GY - 4, ['a', 'e'], 6, { vel: 40, ang: -1.57 });
            S.items.splice(i, 1);
          }
        }
        for (const n of nubes) { n.x -= n.v * dt; if (n.x < -50) n.x = W + 10; }
      },
      dibujar(ctx) {
        const px = (S.px - W / 2) / W;
        ctx.drawImage(cielo, 0, 0);
        for (const n of nubes) ctx.drawImage(n.spr, Math.round(n.x), n.y);
        ctx.drawImage(lejos, Math.round(-15 - px * 8), 0); ctx.drawImage(cerca, Math.round(-15 - px * 18), 0); ctx.drawImage(suelo, 0, 0);
        // sombras de lo que cae
        ctx.fillStyle = 'rgba(42,31,61,.28)';
        for (const it of S.items) { const k = Math.max(0, Math.min(1, it.y / GY)); ctx.fillRect(Math.round(it.x - 2 - k * 3), GY - 2, Math.round(4 + k * 6), 2); }
        for (const it of S.items) M.dibC(spr(it.tipo === 'torta' ? 'torta' : it.tipo), it.x, it.y);
        // JBuddy
        const x = Math.round(S.px); ctx.fillStyle = 'rgba(42,31,61,.3)'; ctx.fillRect(x - 9, GY - 2, 18, 3);
        const anim = S.animT > 0 ? S.anim : Math.abs(S.vx) > 25 ? 'corre' : 'quieto', f = M.pet.f(anim, M.reloj);
        const parp = S.inv > 0 && Math.floor(M.reloj * 14) % 2 === 0 && S.vidas > 0;
        if (!parp) M.pet.dibujar(ctx, f, x, GY, S.cara);
        // HUD
        M.placa(3, 4, 78, 38); M.placa(3, 4, 78, 15, .2);
        M.corazones(S.vidas, 3, 6, 7);
        M.texto(M.puntos, 6, 24, { esc: 2, color: 'w' });
        if (S.combo >= 2) { M.placa(3, 44, 78, 12); M.texto('COMBO ' + S.combo + (mult() > 1 ? ' X' + mult() : ''), 6, 47, { color: 'y' }); }
        if (M.t < 6 && M.estado === 'jugando') M.texto('¡ARRASTRÁ PARA MOVERTE!', W / 2, 300, { alinear: 'centro', color: 'c' });
      },
    };
  },
});
