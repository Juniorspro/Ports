// «Salto a las nubes»: rebotás solo sobre nubes; arrastrá para mover de lado (la pantalla da la vuelta). Hay nubes que se mueven, que se rompen, resortes y monedas.
import { ejecutar, W, H, icono, mezcla, lienzo, contorno, PAL } from './motor.js';

const G = 720, REBOTE = 385, RESORTE = 640, PW = 18;
const PARADAS = [[0, '#bfe8f2'], [1200, '#8fd0ea'], [3000, '#4a7fc1'], [5500, '#4b3566'], [9000, '#2a1f3d']];
function colorEn(a) { for (let i = 1; i < PARADAS.length; i++) if (a <= PARADAS[i][0]) { const [a0, c0] = PARADAS[i - 1], [a1, c1] = PARADAS[i]; return mezcla(c0, c1, (a - a0) / (a1 - a0)); } return PARADAS[PARADAS.length - 1][1]; }
const TABLA = []; for (let a = 0; a <= 12000; a += 20) TABLA.push(colorEn(a));
const colAlt = (a) => TABLA[Math.max(0, Math.min(TABLA.length - 1, Math.floor(a / 20)))];

const nubeG = (arriba, abajo, grieta) => contorno(icono(38, 14, (g) => {
  g.e(11, 8, 8, 5, abajo); g.e(25, 8, 10, 5, abajo); g.r(8, 8, 24, 5, abajo);
  g.e(11, 7, 8, 5, arriba); g.e(20, 5, 9, 5, arriba); g.e(28, 7, 9, 5, arriba); g.r(8, 7, 24, 5, arriba);
  g.r(8, 12, 24, 1, abajo); g.p(14, 3, 'w'); g.p(15, 3, 'w'); g.p(19, 1, 'w'); g.p(20, 1, 'w');
  if (grieta) { for (const [x, y] of [[17, 4], [18, 5], [17, 6], [18, 7], [19, 8], [18, 9], [26, 3], [25, 4], [26, 5], [27, 6]]) g.p(x, y, 'm'); }
}), 'B');
const resorte = () => icono(10, 10, (g) => { g.r(1, 8, 8, 2, 'k'); g.r(2, 8, 6, 1, 'a'); for (let i = 0; i < 3; i++) { g.r(2, 4 + i * 2 - (i ? 0 : 0), 6, 1, 'k'); g.r(3, 5 + i * 2 - 0, 4, 1, 'a'); } g.r(0, 1, 10, 3, 'k'); g.r(1, 1, 8, 2, 'r'); g.p(2, 1, 'i'); g.p(3, 1, 'i'); });
const resorteC = () => icono(10, 6, (g) => { g.r(1, 4, 8, 2, 'k'); g.r(2, 4, 6, 1, 'a'); g.r(0, 0, 10, 3, 'k'); g.r(1, 0, 8, 2, 'r'); g.p(2, 0, 'i'); g.p(3, 0, 'i'); });
function nubeDeco(w) { const h = Math.round(w * .42); return icono(w, h, (g) => { g.e(w * .3, h * .65, w * .22, h * .32, 'w'); g.e(w * .55, h * .5, w * .26, h * .42, 'w'); g.e(w * .77, h * .66, w * .2, h * .3, 'w'); g.r(Math.round(w * .12), Math.round(h * .7), Math.round(w * .76), Math.round(h * .26), 'w'); }); }

const dsc = (x, cx, cy, r, c) => { x.fillStyle = PAL[c] || c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r) x.fillRect(cx + i, cy + j, 1, 1); };
function arcoiris() {
  const w = 176, h = 92, c = lienzo(w, h), x = c.getContext('2d'), cols = ['r', 'o', 'y', 'f', 'b', 'm'];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = Math.sqrt((i - 88) ** 2 + (j - 90) ** 2), k = Math.floor((84 - d) / 4); if (k >= 0 && k < 6) { x.fillStyle = PAL[cols[k]]; x.fillRect(i, j, 1, 1); } }
  return c;
}
function rayosLuz() {
  const c = lienzo(W, H), x = c.getContext('2d'); x.fillStyle = '#ffffff';
  for (const [x0, ww] of [[60, 16], [100, 9], [150, 22], [10, 8]]) for (let j = 0; j < H; j++) x.fillRect(Math.round(x0 + j * .55), j, ww + Math.floor(j / 30), 1);
  return c;
}
function planeta() {
  const w = 64, h = 40, c = lienzo(w, h), x = c.getContext('2d');
  const anillo = (frente) => { x.fillStyle = PAL.c; for (let a = 0; a < 360; a += 2) { const r = a * Math.PI / 180, px = 32 + Math.cos(r) * 29, py = 21 + Math.sin(r) * 7; if ((Math.sin(r) > 0) === frente) { x.fillRect(Math.round(px), Math.round(py), 2, 2); } } x.fillStyle = PAL.Y; for (let a = 0; a < 360; a += 2) { const r = a * Math.PI / 180, px = 32 + Math.cos(r) * 25, py = 21 + Math.sin(r) * 5.5; if ((Math.sin(r) > 0) === frente) x.fillRect(Math.round(px), Math.round(py), 1, 1); } };
  anillo(false); dsc(x, 32, 20, 13, 'k'); dsc(x, 32, 20, 12, 'o'); dsc(x, 35, 23, 10, 'O'); dsc(x, 28, 16, 6, mezcla('o', 'y', .5)); x.fillStyle = PAL.y; x.fillRect(24, 16, 3, 1); x.fillRect(36, 21, 6, 1); anillo(true);
  return c;
}
const ovni = () => icono(30, 16, (g) => { g.e(15, 5, 7, 5.5, 's'); g.e(15, 5, 5, 3.5, 'l'); g.e(15, 10, 14, 4.5, 'k'); g.e(15, 10, 13, 3.5, 'a'); g.r(3, 11, 24, 1, 'e'); g.p(5, 10, 'y'); g.p(10, 11, 'r'); g.p(20, 11, 'y'); g.p(25, 10, 'r'); });
const avion = () => icono(26, 11, (g) => { g.e(12, 5, 11, 3.2, 'k'); g.e(12, 5, 10, 2.4, 'w'); g.r(20, 1, 4, 5, 'k'); g.r(21, 1, 2, 4, 'r'); g.r(9, 6, 8, 3, 'k'); g.r(10, 6, 6, 2, 'e'); g.r(5, 4, 2, 1, 'b'); g.r(8, 4, 2, 1, 'b'); g.r(11, 4, 2, 1, 'b'); g.p(1, 5, 'o'); });
const globo = (c1, c2) => icono(18, 26, (g) => { g.e(9, 8, 8, 8, 'k'); g.e(9, 8, 7, 7, c1); g.r(8, 1, 2, 14, c2); g.e(9, 8, 3, 7, c2); g.r(4, 4, 2, 1, 'w'); g.r(5, 3, 2, 1, 'w'); g.r(5, 15, 1, 5, 'k'); g.r(12, 15, 1, 5, 'k'); g.r(5, 20, 8, 5, 'k'); g.r(6, 21, 6, 3, 'd'); g.r(6, 21, 6, 1, 't'); });
const satelite = () => icono(18, 12, (g) => { g.r(7, 4, 5, 5, 'k'); g.r(8, 5, 3, 3, 'a'); g.r(0, 3, 6, 6, 'k'); g.r(1, 4, 4, 4, 'b'); g.r(13, 3, 5, 6, 'k'); g.r(14, 4, 3, 4, 'b'); g.p(9, 6, 'y'); g.r(9, 1, 1, 3, 'k'); g.p(9, 0, 'r'); });

export const jugar = (args) => ejecutar(args, {
  id: 'saltos', titulo: 'Salto a las nubes',
  ayuda: ['Rebotás solo. Arrastrá el dedo para moverte de lado.', 'Las nubes grises se rompen y los resortes te lanzan muy alto.'],
  plata: (p) => p / 26,
  metas: [90, 260, 520],
  crear(M) {
    const sN = nubeG('w', 'l'), sM = nubeG('l', 's'), sR = nubeG('e', 'a', true), sRes = resorte(), sResC = resorteC();
    const deco = [nubeDeco(26), nubeDeco(40), nubeDeco(18)];
    const arco = arcoiris(), rayosL = rayosLuz(), plan = planeta(), ovn = ovni(), avi = avion(), sat = satelite(), globos = [globo('r', 'c'), globo('b', 'y'), globo('f', 'c')];
    const cfgPaj = { tipo: 'pajaros', n: 4, y: [60, 330], vel: [20, 34], col: 'k', pausa: 3, alpha: 1 }, cfgFug = { tipo: 'fugaz', n: 1, rect: [0, 10, W, 160], col: 'w', alpha: 0 };
    const am = M.ambiente([cfgPaj, cfgFug]);
    const globosP = [{ alt: 520, x: 30, c: 0, v: 3 }, { alt: 1900, x: 120, c: 1, v: -2.5 }, { alt: 2800, x: 70, c: 2, v: 2 }];
    let sem = 3; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const decoN = Array.from({ length: 9 }, (_, i) => ({ x: rnd() * W, y: rnd() * 600, s: i % 3, p: .22 + (i % 3) * .12 }));
    const estrellas = Array.from({ length: 50 }, () => ({ x: Math.floor(rnd() * W), y: Math.floor(rnd() * H), t: rnd() * 6 }));
    const S = { x: W / 2, y: 336, vx: 0, vy: -300, cam: 0, plats: [], monedas: [], tope: 350, maxH: 0, y0: 336, nmon: 0, cara: false, base: 0, drag0: 0, tilt: 0, resT: 0, ult: 'n', muerto: false, estela: 0, mAnt: 0, zona: 0, dip: 0, hist: new Float32Array(6), histx: new Float32Array(6), hh: 0 };
    const alt = () => Math.max(0, S.y0 - S.cam);
    function nueva() {
      const h = Math.max(0, (S.y0 - S.tope)), dif = Math.min(1, h / 5500), gap = M.lerp(44, 80, dif) * M.azar(.82, 1);
      S.tope -= gap;
      let tipo = 'n', r = Math.random();
      if (h > 350 && r < .12 + dif * .2) tipo = 'm'; else if (h > 800 && r < .3 + dif * .22 && S.ult !== 'r') tipo = 'r';
      if (S.ult === 'r' && tipo === 'r') tipo = 'n';
      const p = { x: M.azar(PW + 2, W - PW - 2), y: S.tope, tipo, ph: M.azar(6.28), amp: M.azar(22, 48), vel: M.azar(.8, 1.6), cx: 0, res: tipo === 'n' && Math.random() < .09 && h > 150, rompe: 0, cae: 0 };
      p.cx = p.x; S.ult = tipo; S.plats.push(p);
      if (!p.res && Math.random() < .22) S.monedas.push({ x: p.x, y: p.y - 22, t: Math.random() });
    }
    S.plats.push({ x: W / 2, y: 350, tipo: 'n', ph: 0, amp: 0, vel: 0, cx: W / 2, res: false, rompe: 0, cae: 0, base: true });
    while (S.tope > -200) nueva();
    const gamma = (e) => { if (typeof e.gamma === 'number') S.tilt = e.gamma; };
    window.addEventListener('deviceorientation', gamma);
    return {
      S,
      destruir() { window.removeEventListener('deviceorientation', gamma); },
      bajar(x) { S.base = S.x; S.drag0 = x; },
      actualizar(dt) {
        const t = M.t;
        // movimiento lateral
        let vx = 0; const dir = (M.teclas.der ? 1 : 0) - (M.teclas.izq ? 1 : 0);
        if (M.ptr.abajo) { const tx = S.base + (M.ptr.x - S.drag0) * 1.7; vx = Math.max(-300, Math.min(300, (tx - S.x) * 14)); }
        else if (dir) vx = dir * 210; else if (Math.abs(S.tilt) > 3) vx = Math.max(-240, Math.min(240, S.tilt * 9));
        S.vx += (vx - S.vx) * Math.min(1, 14 * dt); S.x += S.vx * dt; if (Math.abs(S.vx) > 12) S.cara = S.vx < 0;
        if (S.x < -8) { S.x += W + 16; S.base += W + 16; } else if (S.x > W + 8) { S.x -= W + 16; S.base -= W + 16; }
        // vertical
        const yAnt = S.y; S.vy += G * dt; S.y += S.vy * dt;
        for (const p of S.plats) { if (p.tipo === 'm') p.x = M.clamp(p.cx + Math.sin(t * p.vel + p.ph) * p.amp, PW, W - PW); if (p.cae) { p.cae += dt; p.y += 260 * dt; } }
        if (S.vy > 0) {
          for (const p of S.plats) {
            if (p.cae) continue; const dx = Math.abs(S.x - p.x), dxw = Math.min(dx, W + 16 - dx);
            if (dxw < PW + 5 && yAnt <= p.y + 1 && S.y >= p.y) {
              S.y = p.y; const sy_ = p.y - S.cam; p.dip = .16;
              if (p.res) { S.vy = -RESORTE; M.sfx('boing'); S.resT = .25; p.resT = .25; M.pet.golpe(.7, 1.4); M.estallido(S.x, sy_, ['r', 'y', 'w'], 12, 70, 24); M.flota('¡BOING!', S.x, sy_ - 14, 'y', 2); M.sacudir(2, .18); M.flash('#bfe8f2', .2); S.estela = .6; }
              else { S.vy = -REBOTE; M.sfx('salto'); M.pet.golpe(1.3, .7); M.chispas(S.x, sy_ + 2, ['w', 'l', 'w'], 7, { vel: 34, ang: 1.57, abre: 2.4, grav: 60 }); M.anillo(S.x, sy_ + 2, 'w', 12, .22); }
              if (p.tipo === 'r') { p.cae = .001; M.sfx('golpe'); M.chispas(p.x, sy_, ['e', 'a', 'w', 'a'], 16, { vel: 55, grav: 220 }); M.sacudir(1, .1); }
              break;
            }
          }
        }
        for (let i = S.monedas.length - 1; i >= 0; i--) { const m = S.monedas[i]; if (Math.abs(m.x - S.x) < 12 && Math.abs(m.y - (S.y - 14)) < 16) { S.monedas.splice(i, 1); S.nmon++; M.sfx('moneda'); M.estallido(m.x, m.y - S.cam, ['y', 'c', 'w'], 8, 55, 14); M.flota('+5', m.x, m.y - S.cam - 8, 'y'); } }
        // cámara
        if (S.y - S.cam < 170) S.cam = S.y - 170;
        S.maxH = Math.max(S.maxH, S.y0 - S.y); M.puntos = Math.floor(S.maxH / 10) + S.nmon * 5;
        while (S.tope > S.cam - 120) nueva();
        S.plats = S.plats.filter((p) => p.y < S.cam + H + 40); S.monedas = S.monedas.filter((m) => m.y < S.cam + H + 20);
        if (S.resT > 0) S.resT -= dt;
        if (S.y - S.cam > H + 34) { M.sfx('error'); M.sfx('golpe'); M.sacudir(4, .35); M.flash('#e5566b', .35); M.terminar(); }
        if (S.dip) S.dip = 0;
        for (const p of S.plats) if (p.dip > 0) p.dip -= dt;
        if (S.estela > 0) S.estela -= dt;
        // aviso de zonas y de cada 100 metros
        const mAct = Math.floor(S.maxH / 1000); if (mAct > S.mAnt) { S.mAnt = mAct; if (mAct > 0) { M.anunciar(mAct * 100 + ' M', 'c'); M.sfx('combo'); M.confeti(10); } }
        const zona = S.maxH > 5500 ? 3 : S.maxH > 3000 ? 2 : S.maxH > 1200 ? 1 : 0; if (zona > S.zona) { S.zona = zona; M.anunciar(['', 'NUBES ALTAS', 'CIELO ALTO', 'ESPACIO'][zona], 'l'); M.sfx('campana'); }
        S.hist[S.hh] = S.y - S.cam; S.histx[S.hh] = S.x; S.hh = (S.hh + 1) % 6;
      },
      dibujar(ctx) {
        const cam = Math.round(S.cam), a = Math.max(0, S.y0 - S.cam), t = M.reloj, mapa = (wy, p) => Math.round(H * .5 + (wy - (S.cam + H * .5)) * p);
        for (let y = 0; y < H; y += 8) { M.rect(0, y, W, 8, colAlt(S.y0 - cam - y - 4)); }
        // rayos de sol (abajo) y sol
        if (a < 2600) { const k = 1 - a / 2600; ctx.globalAlpha = k * (.1 + .04 * Math.sin(t * 1.5)); ctx.drawImage(rayosL, 0, 0); ctx.globalAlpha = k; M.disco(142, 52 + Math.round(a * .02), 14, 'y'); M.disco(142, 52 + Math.round(a * .02), 11, 'c'); M.disco(139, 49 + Math.round(a * .02), 4, 'w'); ctx.globalAlpha = 1; }
        // arco iris anclado al suelo de salida
        if (a < 1100) { const ry = mapa(S.y0 - 60, .45) - 92; ctx.globalAlpha = (1 - a / 1100) * .6; ctx.drawImage(arco, 2, ry); ctx.globalAlpha = 1; }
        if (a > 4800) { const k = Math.min(1, (a - 4800) / 2500); for (const e of estrellas) { if (Math.sin(M.reloj * 2 + e.t) > -.6 * (1 - k * .5)) { ctx.globalAlpha = k; M.rect(e.x, (e.y + cam * .08) % H, 1, 1, 'w'); if (e.t > 5.4 && Math.sin(M.reloj * 3 + e.t) > .6) { M.rect(e.x - 1, (e.y + cam * .08) % H, 3, 1, 'w'); M.rect(e.x, ((e.y + cam * .08) % H) - 1, 1, 3, 'w'); } } } ctx.globalAlpha = 1; }
        // aurora entre la atmósfera y el espacio
        if (a > 3200 && a < 7800) { const k = Math.min(1, (a - 3200) / 1200) * Math.min(1, (7800 - a) / 1500); ctx.globalAlpha = k * .32; for (let b = 0; b < 3; b++) { ctx.fillStyle = [PAL.f, PAL.s, PAL.m][b]; for (let x = 0; x < W; x += 4) ctx.fillRect(x, 60 + b * 14 + Math.round(Math.sin(x / 19 + t * (.7 + b * .2) + b) * 9 + Math.sin(x / 7 - t) * 2), 4, 18 - b * 3); } ctx.globalAlpha = 1; }
        cfgFug.alpha = Math.max(0, Math.min(1, (a - 4200) / 1500)); cfgPaj.alpha = Math.max(0, 1 - a / 1600);
        if (a > 7000) { const k = Math.min(1, (a - 7000) / 1500); ctx.globalAlpha = k; M.disco(140, 70, 12, 'c'); M.disco(145, 66, 10, mezcla('#2a1f3d', '#4b3566', .6)); ctx.globalAlpha = 1; }
        if (a > 5600) { const k = Math.min(1, (a - 5600) / 1800); ctx.globalAlpha = k; M.dib(plan, 6, mapa(S.y0 - 6400, .15) - 20); ctx.globalAlpha = 1; M.dib(sat, Math.round((t * 9) % (W + 40)) - 20, mapa(S.y0 - 7600, .1) + Math.round(Math.sin(t) * 3)); }
        if (a > 6200) { const k = Math.min(1, (a - 6200) / 1500); ctx.globalAlpha = k; const ox = Math.round(W + 40 - ((t * 16) % (W + 90))); M.dib(ovn, ox, 110 + Math.round(Math.sin(t * 2) * 4)); if (Math.floor(t * 5) & 1) { M.rect(ox + 5, 126 + Math.round(Math.sin(t * 2) * 4), 20, 1, 'y'); } ctx.globalAlpha = 1; }
        // nubes de fondo
        for (const n of decoN) { const yy = ((n.y - S.y0 * 0 + cam * n.p) % 700 + 700) % 700 - 40, xx = (n.x + M.reloj * (3 + n.s * 2)) % (W + 60) - 30; if (a < 7500) M.dib(deco[n.s], xx, yy, 1, false, a > 4000 ? Math.max(.15, 1 - (a - 4000) / 3500) : 1); }
        // globos aerostáticos y avión
        for (const g of globosP) { if (Math.abs(a - g.alt) > 1100) continue; g.x += g.v * 1 / 60; if (g.x > W + 30) g.x = -30; if (g.x < -30) g.x = W + 30; const gy = mapa(S.y0 - g.alt, .6) - 13 + Math.round(Math.sin(t * 1.2 + g.alt) * 3); M.dib(globos[g.c], Math.round(g.x) - 9, gy); }
        if (a > 1200 && a < 4200) { const px = Math.round(W + 30 - ((t * 18) % (W + 90))), py = mapa(S.y0 - 2300, .5) + Math.round(Math.sin(t) * 2); if (px > -40) { ctx.globalAlpha = .5; M.rect(px + 22, py + 5, 70, 1, 'w'); ctx.globalAlpha = .3; M.rect(px + 22, py + 6, 70, 1, 'w'); ctx.globalAlpha = 1; M.dib(avi, px, py); } }
        am.dibujar(ctx, 0);
        // marcas de altura cada 100 M
        for (let k = 1; k < 90; k++) { const wy = S.y0 - k * 1000, sy = wy - cam; if (sy < -10) break; if (sy > H) continue; ctx.globalAlpha = .55; for (let x = 0; x < W; x += 6) M.rect(x, sy, 3, 1, 'w'); ctx.globalAlpha = 1; M.texto(k * 100 + ' M', W - 4, sy - 9, { alinear: 'der', color: 'w' }); }
        // suelo inicial
        const gy = 372 - cam; if (gy < H) { M.rect(0, gy, W, H - gy + 4, 'f'); M.rect(0, gy, W, 3, 'n'); M.rect(0, gy + 6, W, H, 'g'); for (let x = 3; x < W; x += 11) { const sw = Math.round(Math.sin(t * 2 + x) * 1); M.rect(x + sw, gy - 2, 1, 3, 'n'); M.rect(x, gy + 4, 2, 1 + (x % 3), 'g'); } }
        for (const p of S.plats) {
          const dip = p.dip > 0 ? Math.round(p.dip / .16 * 2) : 0, sy = Math.round(p.y - cam) - 4 + dip; if (sy < -20 || sy > H + 10) continue;
          const img = p.tipo === 'm' ? sM : p.tipo === 'r' ? sR : sN; let ox = 0;
          if (p.cae) { ctx.globalAlpha = Math.max(0, 1 - p.cae * 2.2); ox = Math.round(Math.sin(p.cae * 60) * 1); }
          if (p.base) { M.dib(sN, p.x - 20, sy); }
          else M.dib(img, p.x - 20 + ox, sy);
          if (p.tipo !== 'r' && !p.cae) { const par = Math.floor(t * 1.1 + p.ph * 3) % 4 === 0; M.rect(p.x - 6, sy + 8, 2, par ? 1 : 3, 'k'); M.rect(p.x + 4, sy + 8, 2, par ? 1 : 3, 'k'); if (p.tipo === 'm') { M.rect(p.x - 2, sy + 12, 5, 1, 'k'); } else { M.rect(p.x - 1, sy + 12, 3, 1, 'k'); } }
          if (p.res) M.dib(p.resT > 0 ? sResC : sRes, p.x - 5, p.resT > 0 ? sy + 2 : sy - 3);
          ctx.globalAlpha = 1;
        }
        for (const m of S.monedas) { const my = m.y - cam; ctx.globalAlpha = .25 * (.6 + .4 * Math.sin(t * 8 + m.t * 6)); M.disco(m.x, my, 8, 'y'); ctx.globalAlpha = 1; M.moneda(m.x, my, M.reloj + m.t); }
        // JBuddy: estela cuando sale disparado, y estiramiento según la velocidad
        const anim = S.vy < -60 ? 'salta' : S.vy > 80 ? 'cae' : 'quieto', f = M.pet.f(anim, M.reloj), sy = S.y - cam;
        const est = Math.min(.28, Math.abs(S.vy) / 1900), sxx = 1 - est * .55, syy = 1 + est;
        if (S.estela > 0) for (let q = 1; q <= 5; q++) { const idx = (S.hh - q + 12) % 6; ctx.globalAlpha = .3 * (S.estela / .6) * (1 - q / 6); M.pet.dibujar(ctx, f, S.histx[idx], S.hist[idx], S.cara, 1, ctx.globalAlpha, sxx, syy); ctx.globalAlpha = 1; }
        const dib = (x) => M.pet.dibujar(ctx, f, x, sy, S.cara, 1, 1, sxx, syy);
        dib(S.x); if (S.x < 18) dib(S.x + W + 16); else if (S.x > W - 18) dib(S.x - W - 16);
        // HUD
        M.panel(3, 4, 84, 20); M.puntaje(7, 8, 2);
        M.panel(3, 26, 44, 13); M.moneda(9, 32, M.reloj); M.texto('X' + S.nmon, 17, 29, { color: 'y' });
        // barra de altura a la derecha
        const hh = Math.min(1, S.maxH / 9000); M.rect(W - 8, 30, 4, 300, 'k'); M.rect(W - 7, 31, 2, 298, 'p'); M.rect(W - 7, 31 + Math.round(298 * (1 - hh)), 2, Math.round(298 * hh), hh > .6 ? 'y' : 'f'); M.rect(W - 9, 28 + Math.round(298 * (1 - hh)), 6, 4, 'w');
        if (M.t < 5 && M.estado === 'jugando') M.texto('ARRASTRÁ PARA MOVERTE', W / 2, 250, { alinear: 'centro', color: 'c' });
      },
    };
  },
});
