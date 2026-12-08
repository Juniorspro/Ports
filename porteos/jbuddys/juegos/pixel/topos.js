// «Tocá los bichitos»: huerta al amanecer. 9 cuevas, bichitos que asoman un ratito. Tocalos antes de que se escondan, ¡pero no despiertes al dormilón! 45 segundos.
// El sol sale mientras jugás: molino, globo aerostático, espantapájaros, flores que se mecen, abejas y mariposas.
import { ejecutar, W, H, icono, mezcla, lienzo, contorno, PAL } from './motor.js';

const COLX = [32, 90, 148], FILY = [148, 228, 308], RX = 24, RY = 9, DUR = 45, PISO = 386;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const R = (x, c, X, Y, w, h) => { x.fillStyle = PAL[c] || c; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
const disco = (x, cx, cy, r, c) => { x.fillStyle = PAL[c] || c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r) x.fillRect(cx + i, cy + j, 1, 1); };

function cielo(cols) {
  const c = lienzo(W, 112), x = c.getContext('2d'), n = cols.length;
  for (let i = 0; i < n; i++) { const y0 = Math.floor(i * 104 / n); R(x, cols[i], 0, y0, W, Math.ceil(104 / n) + 1); if (i) { x.fillStyle = cols[i]; for (let k = i % 2; k < W; k += 2) x.fillRect(k, y0 - 1, 1, 1); } }
  return c;
}
// colinas, árboles, cerca, pasto, flores y la parte de atrás de las cuevas (lo de arriba es transparente para ver el cielo)
function suelo(amanecer) {
  const c = lienzo(W, H), x = c.getContext('2d'), r = rng(17), tn = (col, a = .35) => (amanecer ? mezcla(col, 'm', a) : col);
  for (let i = 0; i < W; i++) { const h = 16 + Math.sin(i / 21) * 8 + Math.sin(i / 8) * 2; R(x, tn(mezcla('f', 's', .5)), i, Math.round(104 - h), 1, h); R(x, tn(mezcla('f', 's', .2), .2), i, Math.round(104 - h * .55), 1, h * .55); }
  for (let k = 0; k < 8; k++) { const tx = 8 + k * 23 + Math.floor(r() * 8); R(x, 'k', tx - 1, 85, 10, 14); R(x, tn(PAL.G, .2), tx, 90, 8, 12); R(x, tn(PAL.g, .2), tx + 1, 86, 6, 5); R(x, tn(PAL.g, .2), tx - 1, 91, 10, 6); if (k % 3 === 0) { R(x, 'r', tx + 2, 92, 2, 2); R(x, 'r', tx + 6, 95, 2, 2); } }
  R(x, tn(PAL.f, .12), 0, 104, W, H - 104);
  // (el pasto con profundidad: más claro y con bruma al fondo, más saturado adelante; franjas de cortadora en diagonal y
  // tramado de píxel entre los tonos)
  { const hx = (c0) => { const h = (PAL[c0] || c0).replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); };
    const lejos = hx(tn(mezcla('n', 'l', .35), .12)), cercaC = hx(tn(mezcla('f', 'g', .45), .12)), claro = hx(tn(mezcla('n', 'f', .4), .12));
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], y0 = 104, img = x.createImageData(W, H - y0), d = img.data;
    for (let y = y0; y < H; y++) for (let i = 0; i < W; i++) { const k = (y - y0) / (H - y0), b = (B[(y & 3) * 4 + (i & 3)] + .5) / 16;
      const q = Math.min(1, Math.floor(k * 6 + b) / 6), fr = Math.floor((i + (y - y0) * .55) / 18) % 2, base = lejos.map((v, n) => v + (cercaC[n] - v) * q);
      const col = fr && b < .55 ? base.map((v, n) => v + (claro[n] - v) * .35) : base; const o = ((y - y0) * W + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; }
    x.putImageData(img, 0, y0);
    // (matas de pasto que crecen hacia adelante, piedritas y tréboles)
    for (let k = 0; k < 320; k++) { const py = 110 + Math.floor(r() * (H - 112)), px = Math.floor(r() * W), e = (py - 104) / (H - 104), al = 1 + Math.round(e * 3);
      for (let b2 = -1; b2 <= 1; b2++) R(x, b2 ? tn(PAL.g, .12) : tn(PAL.G, .12), px + b2 * (e > .5 ? 2 : 1), py - al + Math.abs(b2), 1, al); R(x, tn(PAL.n, .12), px, py - al, 1, 1); }
    for (let k = 0; k < 26; k++) { const py = 116 + Math.floor(r() * (H - 122)), px = Math.floor(r() * W), e = (py - 104) / (H - 104); if (e > .4) { R(x, 'a', px, py, 2 + Math.round(e), 1); R(x, 'e', px, py - 1, 1 + Math.round(e), 1); } }
    // (la sombra de la cerca sobre el pasto)
    x.globalAlpha = .22; R(x, 'G', 0, 108, W, 5); x.globalAlpha = 1; }
  // cerca
  R(x, 'k', 0, 94, W, 14); for (let i = 0; i < W; i += 12) { R(x, 'k', i, 93, 11, 1); R(x, 'c', i + 1, 95, 9, 12); R(x, 't', i + 8, 95, 2, 12); R(x, 'w', i + 1, 95, 9, 1); }
  R(x, 'd', 0, 99, W, 2); R(x, 'd', 0, 105, W, 1); R(x, 'G', 0, 108, W, 2);
  for (let k = 0; k < 120; k++) { const px = Math.floor(r() * W), py = 112 + Math.floor(r() * (H - 118)); R(x, r() < .5 ? 'g' : 'n', px, py, 1, 2); R(x, r() < .5 ? 'g' : 'n', px + 1, py + 1, 1, 1); }
  // flores fijas lejos de las cuevas
  for (let k = 0; k < 18; k++) { const px = Math.floor(r() * (W - 6)) + 2, py = 120 + Math.floor(r() * (H - 130)); if (FILY.some((fy) => Math.abs(py - fy) < 22) && COLX.some((cx) => Math.abs(px - cx) < 30)) continue; const cc = [PAL.i, PAL.y, PAL.w, PAL.o][k & 3]; R(x, cc, px, py, 1, 1); R(x, cc, px - 1, py + 1, 3, 1); R(x, 'y', px, py + 1, 1, 1); R(x, 'g', px, py + 2, 1, 2); }
  // hileras de huerta entre cuevas (lechugas y repollos)
  for (const cy of [FILY[0] + 46, FILY[1] + 40]) for (let i = 4; i < W; i += 12) { if (COLX.some((cx) => Math.abs(i - cx) < 6)) continue; disco(x, i, cy, 3, 'k'); disco(x, i, cy, 2, i % 24 ? 'f' : 'n'); R(x, 'n', i - 1, cy - 1, 1, 1); R(x, 'D', i - 5, cy + 3, 10, 1); }
  // cuevas (parte de atrás)
  const el = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let y = -ry; y <= ry; y++) { const dx = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); x.fillRect(cx - dx, cy + y, dx * 2, 1); } };
  for (const cy of FILY) for (const cx of COLX) { el(cx, cy + 4, RX + 3, RY + 3, PAL.D); el(cx, cy + 3, RX + 3, RY + 2, PAL.d); el(cx, cy + 1, RX + 1, RY + 1, PAL.T); el(cx, cy + 1, RX - 1, RY - 1, PAL.k); el(cx, cy + 2, RX - 4, RY - 3, mezcla('k', 'p', .4)); }
  return c;
}
function labio() {
  const c = lienzo(64, 28), x = c.getContext('2d'), cx = 32;
  const el = (ex, ey, rx, ry, col) => { x.fillStyle = PAL[col] || col; for (let y = 0; y <= ry; y++) { const dx = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); x.fillRect(ex - dx, ey + y, dx * 2, 1); } };
  el(cx, 1, RX + 1, RY + 1, 'T'); el(cx, 4, RX + 3, RY + 2, 'd'); el(cx, 7, RX + 2, RY, 'D'); R(x, 'c', cx - 22, 2, 44, 1); R(x, 't', cx - 12, 3, 5, 1);
  return c;
}
const molino = () => icono(22, 34, (g) => { g.forma((c) => { c.moveTo(4, 33); c.lineTo(18, 33); c.lineTo(15, 12); c.lineTo(7, 12); c.closePath(); }, 'c'); g.r(8, 20, 6, 13, 'e'); g.r(9, 26, 4, 7, 'D'); g.r(10, 17, 2, 3, 'l'); g.forma((c) => { c.moveTo(5, 12); c.lineTo(11, 3); c.lineTo(17, 12); c.closePath(); }, 'r'); });
const globo = () => icono(22, 32, (g) => { g.e(11, 10, 10, 10, 'k'); g.e(11, 10, 9, 9, 'o'); g.r(9, 1, 4, 18, 'y'); g.e(11, 10, 4, 9, 'y'); g.r(4, 5, 2, 1, 'w'); g.r(5, 4, 2, 1, 'w'); g.r(6, 19, 1, 6, 'k'); g.r(15, 19, 1, 6, 'k'); g.r(6, 25, 10, 6, 'k'); g.r(7, 26, 8, 4, 'd'); g.r(7, 26, 8, 1, 't'); });
const espantapajaros = () => icono(24, 34, (g) => { g.r(11, 12, 2, 22, 'D'); g.r(1, 15, 22, 2, 'D'); g.r(7, 12, 10, 12, 'k'); g.r(8, 13, 8, 10, 'b'); g.r(8, 17, 8, 2, 'r'); g.d(12, 8, 4, 'k'); g.d(12, 8, 3, 't'); g.p(11, 7, 'k'); g.p(13, 7, 'k'); g.r(11, 10, 3, 1, 'D'); g.r(6, 3, 12, 2, 'k'); g.r(8, 0, 8, 4, 'k'); g.r(9, 1, 6, 2, 'D'); g.r(0, 14, 3, 3, 'y'); g.r(21, 14, 3, 3, 'y'); });
const abeja = (f) => icono(7, 5, (g) => { g.r(1, 1, 5, 3, 'k'); g.r(2, 1, 1, 3, 'y'); g.r(4, 1, 1, 3, 'y'); g.p(0, 2, 'k'); g.r(2, f ? 0 : 4, 2, 1, 'w'); g.r(4, f ? 0 : 4, 2, 1, 'w'); });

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
  metas: [130, 330, 620],
  luz: { sol: [40, 70], radio: 170, tono: '#ffd9a0', rayos: 7, largo: 330, abajo: '#d8f5a0', bruma: [120, 20, '#ffe0d0'] },
  crear(M) {
    const cieloD = cielo(['s', mezcla('s', 'l', .2), mezcla('s', 'l', .4), mezcla('s', 'l', .6), mezcla('s', 'l', .8), 'l', mezcla('l', 'c', .4), mezcla('l', 'c', .7), mezcla('l', 'c', .9)]);
    const cieloA = cielo([mezcla('B', 'm', .4), mezcla('m', 'b', .3), 'm', mezcla('m', 'i', .5), 'i', mezcla('i', 'o', .5), 'o', mezcla('o', 'y', .4), mezcla('y', 'c', .5)]);
    const lab = labio(), aspasF = M.aspas(13), sD = suelo(false), sA = suelo(true), mol = molino(), glo = globo(), esp = espantapajaros(), ab = [abeja(0), abeja(1)];
    const sp = PIELES.map(([c, o, l, t]) => ({ n: bicho(c, o, l, t, 'normal'), g: bicho(c, o, l, t, 'golpe') }));
    const dorado = { n: bicho('y', 'Y', 'c', 1, 'normal'), g: bicho('y', 'Y', 'c', 1, 'golpe') };
    const dormi = { n: bicho('m', 'p', 'a', 0, 'dormido'), g: bicho('m', 'p', 'a', 0, 'golpe') };
    const am = M.ambiente([
      { tipo: 'nubes', n: 4, y: [4, 70], vel: [3, 7], w: [24, 46], par: 0, alpha: .95 },
      { tipo: 'pajaros', n: 4, y: [14, 70], vel: [18, 32], col: 'k', pausa: 3 },
      { tipo: 'hojas', n: 7, rect: [0, 70, W, 280], col: ['f', 'n', 'g'], viento: 8 },
      { tipo: 'mariposas', n: 4, rect: [0, 112, W, 250], col: ['i', 'y', 'o', 'w'] },
      { tipo: 'polvo', n: 14, rect: [0, 112, W, 250], col: ['y', 'c'], alpha: .7 },
    ]);
    const flores = Array.from({ length: 16 }, (_, i) => ({ x: 6 + ((i * 53) % 168), y: 118 + ((i * 97) % 236), c: [PAL.i, PAL.y, PAL.w, PAL.o][i & 3], ph: i * .7 })).filter((f) => !FILY.some((fy) => Math.abs(f.y - fy) < 22) || !COLX.some((cx) => Math.abs(f.x - cx) < 30));
    const abejas = [{ ph: 0, cx: 60, cy: 190 }, { ph: 2, cx: 130, cy: 280 }];
    const S = { h: Array.from({ length: 9 }, (_, i) => ({ i, cx: COLX[i % 3], cy: FILY[Math.floor(i / 3)], est: 'vacio', t: 0, vida: 0, alt: 0, tipo: 'n', sk: 0 })), tiempo: DUR, spawn: .6, combo: 0, mult: 1, mart: { on: false, x: 0, y: 0, t: 0 }, golpes: 0, fallos: 0, tick: 99, urg: 0, px: 90, ptx: 90, aviso: false, escapes: 0 };
    // el JBuddy alienta desde abajo y corre hacia la columna donde pegaste
    const A = M.actor(64), med = A.med; A.polvoCol = 'n'; A.polvoCol2 = 'g';
    const martillo = (x, y) => { const m = S.mart; m.on = true; m.x = x; m.y = y; m.t = 0; };
    const dif = () => Math.min(1, M.t / 38);
    function aparecer() {
      let n = 0, h = null; for (const q of S.h) if (q.est === 'vacio') { n++; if (Math.random() < 1 / n) h = q; }
      if (!h) return; const d = dif(), r = Math.random();
      h.tipo = M.t > 7 && r < .08 ? 'dorado' : r < .26 ? 'dormi' : 'n'; h.sk = M.entero(0, sp.length - 1);
      h.vida = M.lerp(1.2, .62, d) * (h.tipo === 'dorado' ? .75 : h.tipo === 'dormi' ? 1.5 : 1) * M.azar(.9, 1.1); h.est = 'sube'; h.t = 0; h.alt = 0;
      M.chispas(h.cx, h.cy + 2, ['d', 'D', 't', 'T'], 7, { vel: 40, ang: -1.57, abre: 1.8, grav: 160, vida: .4 });
      if (h.tipo === 'dorado') { M.sfx('campana'); M.anunciar('¡DORADO!', 'y'); }
    }
    function golpear(h) {
      martillo(h.cx, h.cy - 8); S.ptx = M.clamp(h.cx, Math.max(26, Math.ceil(med.w / 2) + 2), W - Math.max(26, Math.ceil(med.w / 2) + 2));
      M.anillo(h.cx, h.cy - 4, 'w', 24, .3); M.chispas(h.cx, h.cy + 2, ['d', 'D', 't', 'g'], 9, { vel: 70, ang: -1.57, abre: 2.6, grav: 200, vida: .45 });
      if (h.tipo === 'dormi') {
        M.puntos = Math.max(0, M.puntos - 15); S.tiempo = Math.max(0, S.tiempo - 2); S.combo = 0; S.mult = 1; M.sfx('error'); M.sacudir(4, .3); M.flash('#e5566b', .25); A.reaccion('susto', .7); M.sfx('susto');
        M.flota('-15  -2 SEG', h.cx, h.cy - 40, 'r', 2); M.estallido(h.cx, h.cy - 14, ['m', 'a', 'e'], 12, 75, 18); S.fallos++;
      } else {
        S.combo++; S.mult = Math.min(4, 1 + Math.floor(S.combo / 4)); const rapido = h.t < .5 ? 5 : 0;
        const pts = h.tipo === 'dorado' ? 50 : (10 + rapido) * S.mult; M.puntos += pts; S.golpes++; M.frenar(.035); M.sacudir(h.tipo === 'dorado' ? 3 : 1.2, .15);
        M.sfx(h.tipo === 'dorado' ? 'ganar' : 'pop', 1 + Math.min(.4, S.combo * .03)); if (h.tipo === 'dorado') { M.sfx('moneda'); M.flash('#fff1d6', .3); A.reaccion('festejo', .9); A.emote('corazon', .9); } else A.golpe(1.2, .82);
        M.flota('+' + pts, h.cx, h.cy - 42, h.tipo === 'dorado' ? 'c' : 'y', h.tipo === 'dorado' || S.mult > 2 ? 2 : 1); M.estallido(h.cx, h.cy - 16, h.tipo === 'dorado' ? ['y', 'c', 'w'] : ['y', 'w', 'i', 's'], 12, 90, 20);
        if (S.combo > 0 && S.combo % 4 === 0) { M.anunciar('¡COMBO X' + S.mult + '!', 'y'); M.sfx('combo'); if (h.tipo !== 'dorado') A.reaccion('festejo', .7); }
      }
      h.est = 'golpeado'; h.t = 0;
    }
    return {
      S, A,
      bajar(x, y) {
        let mejor = null, md = 1e9;
        for (const h of S.h) {
          if (x < h.cx - 29 || x > h.cx + 29 || y < h.cy - 50 || y > h.cy + 22) continue; const d = Math.abs(x - h.cx) + Math.abs(y - (h.cy - 12)) * .6;
          if ((h.est === 'sube' || h.est === 'arriba') && h.alt > .3) { if (d < md) { md = d; mejor = h; } }
        }
        if (mejor) { golpear(mejor); return; }
        // tocó en vacío
        let cerca = null, cd = 1e9; for (const h of S.h) { const d = Math.abs(x - h.cx) + Math.abs(y - h.cy); if (d < cd && Math.abs(x - h.cx) < 32 && y > h.cy - 52 && y < h.cy + 24) { cd = d; cerca = h; } }
        if (cerca) { martillo(cerca.cx, cerca.cy - 8); M.sfx('clic'); }
        if (S.combo > 0) { S.combo = 0; S.mult = 1; M.flota('FALLASTE', x, y - 8, 'e'); A.emote('gota', .7); }
        M.chispas(x, y, ['g', 'n', 'd'], 5, { vel: 36 });
      },
      actualizar(dt) {
        S.tiempo -= dt; if (S.mart.on) { S.mart.t += dt; if (S.mart.t > .3) S.mart.on = false; }
        const dx = S.ptx - S.px;
        if (Math.abs(dx) > 1.5 && !A.reac) { A.modo = 'corre'; A.flip = dx < 0; S.px += Math.sign(dx) * Math.min(Math.abs(dx), 120 * dt); if (Math.random() < dt * 9) M.polvo(S.px - Math.sign(dx) * med.w * .3, PISO, 1, { col: 'n', col2: 'g', vel: 14 }); }
        else { if (A.modo === 'corre') A.golpe(1.12, .9); A.modo = 'quieto'; }
        S.spawn -= dt; const d = dif();
        let activos = 0; for (const q of S.h) if (q.est !== 'vacio') activos++; const maxS = 1 + Math.floor(d * 2.6);
        if (S.spawn <= 0 && activos < maxS) { aparecer(); S.spawn = M.lerp(.85, .34, d) * M.azar(.75, 1.25); }
        else if (S.spawn <= 0) S.spawn = .15;
        for (const h of S.h) {
          if (h.est === 'vacio') continue; h.t += dt;
          if (h.tipo === 'dorado' && h.est === 'arriba' && Math.random() < dt * 16) M.chispas(h.cx + M.azar(-12, 12), h.cy - M.azar(10, 36), ['y', 'w'], 1, { vel: 6, grav: -14, vida: .4, forma: 'cruz' });
          if (h.est === 'sube') { h.alt = Math.min(1, h.t / .13); if (h.alt >= 1) { h.est = 'arriba'; h.t = 0; } }
          else if (h.est === 'arriba') { h.alt = 1; if (h.t >= h.vida) { h.est = 'baja'; h.t = 0; if (h.tipo === 'n') { if (S.combo > 0) { S.combo = 0; S.mult = 1; } if (++S.escapes % 3 === 0 && !A.reac && !A.emo) A.emote('pregunta', .7); } } }
          else if (h.est === 'baja') { h.alt = Math.max(0, 1 - h.t / .16); if (h.alt <= 0) { h.est = 'vacio'; } }
          else if (h.est === 'golpeado') { h.alt = Math.max(0, 1 - Math.max(0, h.t - .12) / .2); if (h.t > .32) h.est = 'vacio'; }
        }
        if (S.tiempo < 8 && S.tiempo > 0) { const sg = Math.ceil(S.tiempo); if (sg !== S.tick) { S.tick = sg; M.sfx('alerta'); } if (!S.aviso) { S.aviso = true; A.emote('exclama', .7); } S.urg = Math.min(1, S.urg + dt * 3); } else S.urg = Math.max(0, S.urg - dt * 3);
        if (S.tiempo <= 0) { S.tiempo = 0; M.sfx('ganar'); M.terminar(); }
      },
      dibujar(ctx) {
        const t = M.reloj, kd = Math.max(0, Math.min(1, M.t / 30));
        ctx.drawImage(cieloA, 0, 0); if (kd > 0) { ctx.globalAlpha = kd; ctx.drawImage(cieloD, 0, 0); ctx.globalAlpha = 1; }
        // sol que sale detrás de las colinas
        const sy = Math.round(94 - kd * 62), sx = 140; ctx.globalAlpha = .22 + .06 * Math.sin(t * 2); M.disco(sx, sy, 18, kd < .5 ? 'o' : 'y'); ctx.globalAlpha = 1;
        M.disco(sx, sy, 12, kd < .45 ? 'o' : 'y'); M.disco(sx, sy, 9, kd < .45 ? 'y' : 'c'); M.disco(sx - 3, sy - 3, 3, 'w');
        am.dibujar(ctx, 0);
        // globo aerostático que cruza
        const gx = Math.round(W + 30 - ((t * 5) % (W + 80))); M.dib(glo, gx, 22 + Math.round(Math.sin(t * .9) * 3));
        ctx.drawImage(sA, 0, 0); if (kd > 0) { ctx.globalAlpha = kd; ctx.drawImage(sD, 0, 0); ctx.globalAlpha = 1; }
        // molino y espantapájaros sobre la colina
        M.dib(mol, 12, 70); M.dibAspas(aspasF, 23, 74, t, 1.1);
        M.dib(esp, 150, 66, 1, false); M.rect(150 + 1 + (Math.floor(t * 3) & 1), 66 + 14, 3, 3, 'y');
        // pasto y flores que se mecen
        for (let i = 0; i < W; i += 7) { const sw = Math.round(Math.sin(t * 2.3 + i * .35)); M.rect(i + sw, 111, 1, 3, 'n'); M.rect(i + 3 - sw, 110, 1, 4, 'f'); }
        for (const f of flores) { const sw = Math.round(Math.sin(t * 2 + f.ph) * 1.4); M.rect(f.x, f.y + 2, 1, 4, 'g'); M.rect(f.x + sw - 1, f.y, 3, 1, f.c); M.rect(f.x + sw, f.y - 1, 1, 3, f.c); M.rect(f.x + sw, f.y, 1, 1, 'y'); }
        // abejas
        for (const a of abejas) { const bx = a.cx + Math.sin(t * .9 + a.ph) * 40 + Math.sin(t * 3.1) * 3, by = a.cy + Math.sin(t * 1.7 + a.ph * 2) * 18; M.dib(ab[Math.floor(t * 20) & 1], bx, by, 1, Math.cos(t * .9 + a.ph) < 0); }
        for (const h of S.h) {
          if (h.est !== 'vacio') {
            const imgs = h.tipo === 'dorado' ? dorado : h.tipo === 'dormi' ? dormi : sp[h.sk], img = h.est === 'golpeado' ? imgs.g : imgs.n;
            const sube = Math.round((1 - (h.est === 'golpeado' ? Math.min(1, h.alt) : h.alt)) * 30), squash = h.est === 'golpeado' && h.t < .12 ? .78 : 1;
            ctx.save(); ctx.beginPath(); ctx.rect(h.cx - 34, h.cy - 70, 68, 70 + 2); ctx.clip();
            const bob = h.est === 'arriba' ? Math.round(Math.sin(M.reloj * 10 + h.i) * 1) : 0, estira = h.est === 'sube' ? 1.12 : 1;
            const ih = img.height, sy2 = Math.round(h.cy + 2 - ih * squash * estira + sube + bob); ctx.drawImage(img, Math.round(h.cx - img.width / 2), sy2, img.width, Math.round(ih * squash * estira));
            ctx.restore();
            if (h.tipo === 'dormi' && h.alt > .6) { const k = (M.reloj * 1.2 + h.i) % 1; M.texto('Z', h.cx + 12 + k * 6, h.cy - 36 - k * 14, { color: 'l', esc: k > .5 ? 1 : 2 }); }
            if (h.tipo === 'dorado' && h.alt > .6) { ctx.globalAlpha = .2 + .1 * Math.sin(t * 9); M.disco(h.cx, h.cy - 14, 18, 'y'); ctx.globalAlpha = 1; }
            // estrellitas que giran sobre el golpeado
            if (h.est === 'golpeado' && h.t > .05) { for (let q = 0; q < 3; q++) { const a = h.t * 18 + q * 2.09; M.rect(h.cx + Math.cos(a) * 14 - 1, h.cy - 34 + Math.sin(a) * 4, 3, 1, 'y'); M.rect(h.cx + Math.cos(a) * 14, h.cy - 35 + Math.sin(a) * 4, 1, 3, 'y'); } }
          }
          // labio delantero de la cueva (pre-renderizado)
          ctx.drawImage(lab, h.cx - 32, h.cy);
        }
        // martillo
        if (S.mart.on) { const m = S.mart, k = Math.min(1, m.t / .08); ctx.globalAlpha = m.t > .2 ? 1 - (m.t - .2) / .1 : 1; const hx = m.x + 8 - k * 8, hy = m.y - 46 + k * 36;
          M.linea(hx + 6, hy + 2, hx + 18 - k * 4, hy - 26, 'k'); M.linea(hx + 7, hy + 2, hx + 19 - k * 4, hy - 26, 'D'); M.linea(hx + 8, hy + 2, hx + 20 - k * 4, hy - 26, 'd');
          M.rect(hx - 12, hy - 8, 26, 16, 'k'); M.rect(hx - 11, hy - 7, 24, 14, 'r'); M.rect(hx - 11, hy - 7, 24, 3, 'i'); M.rect(hx - 11, hy + 4, 24, 3, 'R'); ctx.globalAlpha = 1;
          if (k >= 1 && m.t < .2) { ctx.fillStyle = PAL.w; for (let q = 0; q < 5; q++) { const a = -2.6 + q * .55; ctx.fillRect(Math.round(m.x + Math.cos(a) * 20), Math.round(m.y - 4 + Math.sin(a) * 10), 3, 1); } } }
        // JBuddy
        if (M.petEnJuego) { const px = Math.round(S.px); A.sombra(ctx, px, PISO); A.dibujar(ctx, px, PISO); }
        if (kd < .6) { ctx.globalAlpha = (1 - kd / .6) * .1; ctx.fillStyle = PAL.o; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
        if (S.urg > 0) { ctx.globalAlpha = S.urg * (.25 + .2 * Math.sin(t * 10)); ctx.strokeStyle = PAL.r; ctx.lineWidth = 3; ctx.strokeRect(1, 1, W - 2, H - 2); ctx.globalAlpha = 1; }
        // HUD
        if (!M.conHud) return;
        M.hudPuntos(); M.hudTiempo(S.tiempo, DUR, 8);
        if (S.combo >= 2) { const w = M.hudChip(3, 27, null, 'COMBO ' + S.combo + (S.mult > 1 ? ' X' + S.mult : ''), S.mult > 1 ? 'y' : 'c'); M.rect(5, 38, Math.round((w - 4) * ((S.combo % 4) / 4)), 1, 'o'); }
        if (M.t < 5 && M.estado === 'jugando') { const w = M.ancho('TOCÁ A LOS BICHITOS') + 10; M.panel(W / 2 - w / 2, 46, w, 13, .9, 'y'); M.texto('TOCÁ A LOS BICHITOS', W / 2, 49, { alinear: 'centro', color: 'k' }); }
      },
    };
  },
});
