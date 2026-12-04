// «Memoria pixel»: cuarto de juegos de noche. Tablero de 4×4 con comidas y juguetes: dalos vuelta de a dos y encontrá las parejas; el combo suma puntos.
import { ejecutar, W, H, spr, icono, NOMBRES_ICONOS, mezcla, lienzo, PAL } from './motor.js';

const LUCES = ['r', 'y', 'b'];
const CW = 38, CH = 46, GX = 6, GY_ = 6, X0 = 5, Y0 = 92, DUR = 75, PISO = 381;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const R = (x, c, X, Y, w, h) => { x.fillStyle = PAL[c] || c; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
const elip = (x, cx, cy, rx, ry, col) => { x.fillStyle = PAL[col] || col; for (let y = -ry; y <= ry; y++) { const dx = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); x.fillRect(cx - dx, cy + y, dx * 2, 1); } };

// ventana grande con la noche afuera (cielo, ciudad lejana) + cortinas + marco
function ventana() {
  const c = lienzo(W, 70), x = c.getContext('2d'), r = rng(5), n = 10;
  for (let i = 0; i < n; i++) { x.fillStyle = mezcla('k', 'p', i / (n - 1) * .75); x.fillRect(0, Math.floor(i * 66 / n), W, Math.ceil(66 / n) + 1); }
  // colinas y casitas con ventanas prendidas
  for (let i = 0; i < W; i++) { const h = 14 + Math.sin(i / 17) * 5 + Math.sin(i / 6) * 2; R(x, mezcla('p', 'k', .4), i, 66 - h, 1, h); }
  for (let k = 0; k < 11; k++) { const bx = 4 + k * 16 + Math.floor(r() * 6), bh = 10 + Math.floor(r() * 16), bw = 9 + Math.floor(r() * 5); R(x, mezcla('k', 'p', .55), bx, 66 - bh, bw, bh); R(x, mezcla('k', 'p', .75), bx, 66 - bh, bw, 1); for (let j = 0; j < bh / 6 - 1; j++) for (let i = 0; i < 2; i++) if (r() < .45) R(x, 'y', bx + 2 + i * 4, 66 - bh + 3 + j * 6, 2, 2); }
  // marco: travesaños y borde
  R(x, 'k', 0, 0, W, 2); R(x, 'D', 0, 2, W, 1); R(x, 'k', 88, 0, 4, 66); R(x, 'D', 89, 0, 2, 66); R(x, 'k', 0, 32, W, 3); R(x, 'D', 0, 33, W, 1);
  R(x, 'k', 0, 66, W, 1);
  // cortinas
  const cort = (x0, dir) => { for (let i = 0; i < 24; i++) { const ox = dir > 0 ? x0 + i : x0 - i; const ancho = 1; const f = (i % 6 < 3); const col = f ? PAL.r : PAL.R; R(x, col, ox, 0, ancho, 62 - (i > 14 ? (i - 14) * 2 : 0) + ((i % 6) === 5 ? 2 : 0)); } for (let i = 0; i < 24; i += 6) R(x, 'i', dir > 0 ? x0 + i : x0 - i, 0, 1, 20); R(x, 'y', dir > 0 ? x0 + 22 : x0 - 22, 28, 3, 3); R(x, 'k', 0, 0, 0, 0); };
  cort(0, 1); cort(W - 1, -1);
  R(x, 'k', 0, 0, W, 4); R(x, 'T', 0, 1, W, 2); R(x, 'c', 0, 1, W, 1);
  return c;
}
function paredYSuelo() {
  const c = lienzo(W, H), x = c.getContext('2d'), r = rng(9);
  // pared con papel de rayas finas y estrellitas
  const a = mezcla('i', 'c', .55), b = mezcla('i', 'c', .72);
  for (let i = 0; i < W; i += 12) { x.fillStyle = (i / 12) % 2 ? a : b; x.fillRect(i, 70, 12, 266); }
  x.fillStyle = mezcla('i', 'c', .3); for (let j = 70; j < 336; j += 14) for (let i = (j / 14) % 2 ? 6 : 0; i < W; i += 12) x.fillRect(i + 5, j + 4, 2, 2);
  // alféizar
  R(x, 'k', 0, 66, W, 8); R(x, 'T', 0, 67, W, 5); R(x, 't', 0, 67, W, 1); R(x, 'D', 0, 72, W, 2);
  // zócalo y piso de tablas
  R(x, 'd', 0, 336, W, 6); R(x, 't', 0, 336, W, 2);
  for (let j = 342; j < H; j += 12) { x.fillStyle = (j / 12) % 2 ? PAL.t : mezcla('t', 'T', .4); x.fillRect(0, j, W, 12); x.fillStyle = PAL.T; x.fillRect(0, j, W, 1); for (let i = ((j / 12) % 2) * 20 + 8; i < W; i += 40) x.fillRect(i, j, 1, 12); }
  // alfombra redonda con flecos
  elip(x, 90, 372, 66, 14, 'R'); elip(x, 90, 372, 63, 12, 'r'); elip(x, 90, 372, 50, 9, 'i'); elip(x, 90, 372, 47, 8, 'r'); elip(x, 90, 372, 30, 5, 'y');
  x.fillStyle = PAL.R; for (let i = -64; i <= 64; i += 4) { R(x, 'R', 90 + i, 372 + Math.round(14 * Math.sqrt(Math.max(0, 1 - (i / 66) ** 2))), 1, 2); }
  // tapete de juego (fieltro verde con borde de madera)
  x.fillStyle = PAL.D; x.fillRect(0, 82, W, 222); x.fillStyle = PAL.d; x.fillRect(0, 83, W, 220); x.fillStyle = PAL.g; x.fillRect(2, 86, W - 4, 214); x.fillStyle = PAL.G;
  for (let j = 86; j < 300; j += 4) for (let i = (j / 4) % 2 ? 0 : 2; i < W; i += 4) x.fillRect(i + 2, j, 1, 1);
  R(x, 'f', 2, 86, W - 4, 1); R(x, 'G', 2, 298, W - 4, 2); R(x, 'k', 0, 304, W, 1);
  // lámpara de pie (a la izquierda, sobre el piso)
  R(x, 'k', 6, 318, 4, 62); R(x, 'a', 7, 318, 2, 62); R(x, 'k', 1, 378, 14, 5); R(x, 'a', 2, 378, 12, 2);
  return c;
}
function carta(kind) {
  const c = lienzo(CW, CH), x = c.getContext('2d');
  R(x, 'k', 0, 0, CW, CH);
  if (kind === 'dorso') {
    R(x, 'm', 1, 1, CW - 2, CH - 2); R(x, 'p', 2, 2, CW - 4, CH - 4); x.fillStyle = PAL.m;
    for (let j = 0; j < 11; j++) for (let i = 0; i < 9; i++) if ((i + j) % 2 === 0) x.fillRect(3 + i * 4, 3 + j * 4, 2, 2);
    R(x, 'k', 7, 14, 24, 18); R(x, 'y', 8, 15, 22, 16);
    // signo de pregunta a mano (5x7)
    x.fillStyle = PAL.Y; for (const [i, j] of [[1, 0], [2, 0], [3, 0], [0, 1], [4, 1], [4, 2], [3, 3], [2, 4], [2, 6]]) x.fillRect(14 + i * 2 + 1, 17 + j * 2 + 1, 2, 2);
    x.fillStyle = PAL.k; for (const [i, j] of [[1, 0], [2, 0], [3, 0], [0, 1], [4, 1], [4, 2], [3, 3], [2, 4], [2, 6]]) x.fillRect(14 + i * 2, 17 + j * 2, 2, 2);
  } else {
    const base = kind === 'hecha' ? mezcla('c', 'n', .55) : kind === 'error' ? mezcla('c', 'r', .35) : 'c';
    R(x, base, 1, 1, CW - 2, CH - 2); R(x, kind === 'hecha' ? mezcla('c', 'n', .8) : mezcla('c', 't', .4), 1, CH - 4, CW - 2, 3);
  }
  return c;
}
const osito = () => icono(16, 18, (g) => { g.d(4, 3, 2, 'd'); g.d(12, 3, 2, 'd'); g.bola(8, 11, 6, 't', 'T', 'c'); g.bola(8, 6, 5, 't', 'T', 'c'); g.d(8, 8, 2, 'c'); g.p(8, 8, 'k'); g.p(6, 5, 'k'); g.p(10, 5, 'k'); g.r(3, 16, 3, 2, 'T'); g.r(10, 16, 3, 2, 'T'); });
const bloques = () => icono(20, 22, (g) => { g.r(0, 12, 10, 10, 'k'); g.r(1, 13, 8, 8, 'r'); g.r(10, 12, 10, 10, 'k'); g.r(11, 13, 8, 8, 'b'); g.r(5, 2, 10, 10, 'k'); g.r(6, 3, 8, 8, 'y'); g.r(3, 15, 4, 2, 'w'); g.r(13, 15, 4, 2, 'w'); g.r(8, 5, 4, 2, 'O'); });
const trompo = (f) => icono(12, 16, (g) => { g.r(2, 2, 8, 4, 'k'); g.r(3, 3, 6, 2, f ? 'r' : 'b'); g.forma((c) => { c.moveTo(1.5, 5); c.lineTo(10.5, 5); c.lineTo(6, 15); c.closePath(); }, f ? 'b' : 'r'); g.r(5, 0, 2, 3, 'k'); g.p(6, 1, 'y'); });
const reloj = () => icono(14, 14, (g) => { g.d(7, 7, 6, 'k'); g.d(7, 7, 5, 'c'); g.d(7, 7, 4, 'w'); g.p(7, 3, 'k'); g.p(7, 11, 'k'); g.p(3, 7, 'k'); g.p(11, 7, 'k'); g.r(7, 7, 1, 1, 'k'); g.r(2, 0, 3, 2, 'y'); g.r(9, 0, 3, 2, 'y'); });
const planta = () => icono(14, 20, (g) => { g.r(2, 12, 10, 8, 'k'); g.r(3, 13, 8, 6, 'O'); g.r(3, 13, 8, 2, 'o'); g.forma((c) => { c.moveTo(7, 12); c.quadraticCurveTo(0, 8, 2, 1); c.quadraticCurveTo(7, 4, 7, 12); }, 'f'); g.forma((c) => { c.moveTo(7, 12); c.quadraticCurveTo(14, 7, 12, 0.5); c.quadraticCurveTo(8, 3, 7, 12); }, 'g'); });
const luna = () => icono(20, 20, (g) => { g.d(10, 10, 8, '#fff1d6'); g.d(14, 8, 7, '#2a1f3d'); g.d(10, 10, 8, '#fff1d6'); g.d(15, 7, 6, mezcla('k', 'p', .2)); });

export const jugar = (args) => ejecutar(args, {
  id: 'memoria', titulo: 'Memoria pixel',
  ayuda: ['Dá vuelta dos cartas y encontrá las parejas.', 'Con cada pareja seguida sube el combo. ¡Mirá bien al principio!'],
  plata: (p) => p / 22,
  metas: [350, 900, 1700],
  luz: { sol: [90, -30], radio: 200, tono: '#fff1d6', rayos: 4, largo: 420, fuerza: .8, abajo: '#ffb0c8' },
  crear(M) {
    const cDorso = carta('dorso'), cFrente = carta('frente'), cFrenteH = carta('hecha'), cFrenteE = carta('error');
    const ventanaC = ventana(), bg = paredYSuelo(), os = osito(), bl = bloques(), tr = [trompo(0), trompo(1)], rl = reloj(), pl = planta(), lunaS = luna();
    const am = M.ambiente([
      { tipo: 'estrellas', n: 40, rect: [8, 4, W - 16, 52], col: ['w', 'l', 'y'] },
      { tipo: 'fugaz', n: 1, rect: [10, 5, W - 20, 30], col: 'w', alpha: 1 },
      { tipo: 'polvo', n: 14, rect: [0, 300, 70, 70], col: ['y', 'c'], alpha: .9 },
      { tipo: 'polvo', n: 8, rect: [70, 90, 100, 200], col: ['c', 'w'], alpha: .35 },
    ]);
    // el JBuddy mira el tablero desde la alfombra y corre debajo de la carta que tocás
    const A = M.actor(64), med = A.med; A.polvoCol = 'R'; A.polvoCol2 = 'i';
    const S = { cartas: [], sel: [], lock: 0, tiempo: DUR, combo: 0, mejorCombo: 0, parejas: 0, tablero: 0, peek: 0, repart: 0, limpio: 0, tick: 99, urg: 0, shine: 0, px: W / 2, ptx: W / 2, aviso: false, ociosoT: 0 };
    const cartas = Array.from({ length: 16 }, () => ({ ic: '', c: 0, f: 0, p: 1, obj: 1, hecha: false, salto: 0, nac: 0, sacude: 0, brillo: 0, caeY: -120, aterrizo: false }));
    const RECT = { x: 0, y: 0, w: CW, h: CH };
    const rect = (k) => { RECT.x = X0 + k.c * (CW + GX); RECT.y = Y0 + k.f * (CH + GY_); return RECT; };
    function repartir() {
      const nombres = [...NOMBRES_ICONOS].sort(() => Math.random() - .5).slice(0, 8), mazo = nombres.concat(nombres).sort(() => Math.random() - .5);
      for (let i = 0; i < 16; i++) { const k = cartas[i]; k.ic = mazo[i]; k.c = i % 4; k.f = Math.floor(i / 4); k.p = 1; k.obj = 1; k.hecha = false; k.salto = 0; k.nac = -i * .045 - .1; k.sacude = 0; k.brillo = 0; k.caeY = -120; k.aterrizo = false; }
      S.cartas = cartas; S.sel.length = 0; S.parejas = 0; S.peek = 1.8 + (S.tablero ? 0 : .3); S.lock = S.peek; S.tablero++; S.limpio = 0;
      A.emote('exclama', .8); S.ptx = W / 2;
    }
    repartir();
    const LIM = Math.max(26, Math.ceil(med.w / 2) + 2), mirar = (k) => { const r = rect(k); S.ptx = M.clamp(r.x + CW / 2, LIM, W - LIM); };
    function resolver() {
      const [a, b] = S.sel;
      if (a.ic === b.ic) {
        a.hecha = b.hecha = true; a.salto = b.salto = .45; S.combo++; S.mejorCombo = Math.max(S.mejorCombo, S.combo); S.parejas++;
        const pts = Math.min(150, 50 + 25 * (S.combo - 1)); M.puntos += pts; S.tiempo += 2;
        S.tiempo = Math.min(99, S.tiempo); M.sfx('moneda'); const ra = rect(a), cx = ra.x + CW / 2, cy = ra.y; M.flota('+' + pts, cx, cy - 4, 'y', 2); M.flota('+2', W - 43, 28, 'n');
        for (const k of [a, b]) { const r = rect(k); k.brillo = .6; M.estallido(r.x + CW / 2, r.y + CH / 2, ['y', 'c', 'i', 'n'], 12, 74, 22); }
        A.reaccion('festejo', S.combo >= 3 ? 1 : .6); S.sel.length = 0; S.lock = .15;
        if (S.combo >= 3) { M.anunciar('¡COMBO X' + S.combo + '!', 'y', 52); M.sfx('combo'); }
        if (S.parejas === 8) {
          M.puntos += 200; S.tiempo = Math.min(99, S.tiempo + 15); M.sfx('ganar'); M.anunciar('¡TABLERO!', 'c', 52); M.flota('+200', W / 2, 62, 'c', 2); S.limpio = 1.5; S.lock = 9; M.confeti(40); M.flash('#fff1d6', .35);
          for (const k of S.cartas) k.salto = .5 + k.c * .05 + k.f * .05;
          A.reaccion('festejo', 1.5); M.sfx('festejo'); S.ptx = W / 2;
        }
      } else {
        const perdio = S.combo >= 3; S.combo = 0; M.sfx('error'); a.obj = b.obj = 0; a.sacude = b.sacude = .4; S.sel.length = 0; S.lock = .12; M.sacudir(1.5, .15);
        if (perdio) { A.reaccion('triste', .9); M.sfx('triste'); } else { A.golpe(1.2, .8); A.emote('pregunta', .8); }
        for (const k of [a, b]) { const r = rect(k); M.chispas(r.x + CW / 2, r.y + CH / 2, ['r', 'R', 'a'], 6, { vel: 40 }); }
      }
    }
    return {
      S, A, rect,
      bajar(x, y) {
        if (S.lock > 0 || S.sel.length >= 2) return;
        for (const k of S.cartas) {
          const r = rect(k);
          if (!k.hecha && k.obj === 0 && k.nac >= 0 && x >= r.x - 2 && x < r.x + r.w + 2 && y >= r.y - 2 && y < r.y + r.h + 2) {
            k.obj = 1; S.sel.push(k); M.sfx('carta'); M.chispas(r.x + CW / 2, r.y + 4, ['w', 'c'], 4, { vel: 30, ang: -1.57, abre: 2 }); mirar(k); S.ociosoT = 0;
            if (S.sel.length === 2) S.lock = .55; else A.golpe(.9, 1.1);
            break;
          }
        }
      },
      actualizar(dt) {
        if (S.peek > 0) { S.peek -= dt; if (S.peek <= 0) { for (const k of S.cartas) k.obj = 0; S.lock = .3; M.sfx('whoosh'); } }
        else S.tiempo -= dt;
        S.shine += dt; if (S.lock > 0 && !S.limpio) { S.lock -= dt; }
        if (S.sel.length === 2 && S.lock <= 0 && S.sel[0].p >= 1 && S.sel[1].p >= 1) resolver();
        for (const k of S.cartas) {
          if (k.nac < 0) { k.nac += dt; if (k.nac >= 0) { k.caeY = -120; } }
          else if (k.caeY < 0 || !k.aterrizo) { k.caeY = Math.min(0, k.caeY + 520 * dt); if (k.caeY >= 0) { k.caeY = 0; if (!k.aterrizo) { k.aterrizo = true; const r = rect(k); M.chispas(r.x + CW / 2, r.y + CH, ['G', 'g'], 2, { vel: 20, ang: -1.57, abre: 2, grav: 60, vida: .25 }); if (k.c === 0) M.sfx('tic', 1.2 + k.f * .1); } } }
          const d = k.obj - k.p; if (d) k.p = Math.max(0, Math.min(1, k.p + Math.sign(d) * dt / .16)); if (k.salto > 0) k.salto -= dt; if (k.sacude > 0) k.sacude -= dt; if (k.brillo > 0) k.brillo -= dt;
        }
        if (S.limpio > 0) { S.limpio -= dt; if (S.limpio <= 0) { S.lock = 0; repartir(); M.sfx('whoosh'); } }
        // el JBuddy corre hasta debajo de la carta elegida
        const dx = S.ptx - S.px;
        if (Math.abs(dx) > 1.5 && !A.reac) { A.modo = 'corre'; A.flip = dx < 0; S.px += Math.sign(dx) * Math.min(Math.abs(dx), 110 * dt); if (Math.random() < dt * 9) M.polvo(S.px - Math.sign(dx) * med.w * .3, PISO, 1, { col: 'R', col2: 'i', vel: 14 }); }
        else { if (A.modo === 'corre') A.golpe(1.12, .9); A.modo = 'quieto'; }
        // si no tocás nada un rato, mira para los costados
        S.ociosoT += dt; if (S.ociosoT > 3.5 && S.peek <= 0 && !S.limpio) { S.ociosoT = 0; A.flip = !A.flip; if (Math.random() < .4) A.emote('pregunta', .7); }
        // cuenta final: tic cada segundo, borde rojo, el JBuddy se asusta una vez
        if (S.peek <= 0 && S.tiempo < 10 && S.tiempo > 0) {
          const sg = Math.ceil(S.tiempo); if (sg !== S.tick) { S.tick = sg; M.sfx('alerta'); }
          if (!S.aviso) { S.aviso = true; A.reaccion('susto', .6); M.sfx('susto'); }
          S.urg = Math.min(1, S.urg + dt * 3);
        } else S.urg = Math.max(0, S.urg - dt * 3);
        if (S.tiempo <= 0) { S.tiempo = 0; M.sfx('error'); A.reaccion('triste', 2); M.terminar(); }
      },
      dibujar(ctx) {
        const t = M.reloj;
        ctx.drawImage(ventanaC, 0, 0);
        M.dib(lunaS, 112 + Math.round(Math.sin(t * .07) * 4), 8);
        am.dibujar(ctx, 0);
        M.rect(88, 0, 4, 66, 'k'); M.rect(89, 0, 2, 66, 'D'); M.rect(0, 32, W, 3, 'k'); M.rect(0, 33, W, 1, 'D');
        ctx.drawImage(bg, 0, 0);
        // hilo de luces colgado + foquitos
        for (let i = 0; i <= 12; i++) {
          const bx = 4 + i * 14, by = 38 + Math.round(Math.sin(i / 12 * Math.PI) * 5 + 2), k = Math.floor(t * 2.4 + i) % 3, cc = LUCES[(i + k) % 3];
          M.rect(bx, by - 1, 1, 2, 'k'); ctx.globalAlpha = .28 + .12 * Math.sin(t * 6 + i); M.disco(bx, by + 3, 5, cc); ctx.globalAlpha = 1; M.rect(bx - 1, by + 1, 3, 4, 'k'); M.rect(bx, by + 2, 1, 2, cc); M.rect(bx, by + 2, 1, 1, 'w');
        }
        M.dib(bl, 24, 44); M.dib(os, 62, 46); M.dib(tr[Math.floor(t * 3) & 1], 104, 48 + Math.round(Math.abs(Math.sin(t * 2.4)) * -1)); M.dib(rl, 128, 50); M.dib(pl, 150, 44);
        ctx.globalAlpha = .06; ctx.fillStyle = '#ffffff'; const sx = ((S.shine * 30) % 300) - 60; for (let j = 0; j < 4; j++) ctx.fillRect(Math.round(sx + j * 6), 86, 5, 214); ctx.globalAlpha = 1;
        // cartas
        for (let n = 0; n < 16; n++) {
          const k = cartas[n];
          if (k.nac < 0) continue;
          const r = rect(k), cx = r.x + CW / 2, ry = r.y;
          const sc = Math.abs(Math.cos(Math.PI * k.p)), w = Math.max(2, Math.round(CW * sc)), arriba = k.p > .5;
          const sal = k.salto > 0 ? -Math.round(Math.sin(Math.min(1, k.salto / .45) * Math.PI) * 6) : 0, shk = k.sacude > 0 ? Math.round(Math.sin(k.sacude * 70) * 2 * (k.sacude / .4)) : 0;
          const x = Math.round(cx - w / 2) + shk, y = ry + sal + Math.round(k.caeY);
          M.sombra(cx, ry + CH + 1, w * .9 + 4, .35);
          M.rect(x, y + 2, w, CH, 'G');
          if (w > 4) {
            if (arriba) {
              ctx.drawImage(k.hecha ? cFrenteH : k.sacude > 0 ? cFrenteE : cFrente, 0, 0, CW, CH, x, y, w, CH);
              const ic = spr(k.ic), iw = Math.max(2, Math.round(32 * sc)); ctx.drawImage(ic, 0, 0, 16, 16, Math.round(cx - iw / 2) + shk, y + 7 + (k.hecha ? Math.round(Math.sin(t * 5 + n) * 1) : 0), iw, 32);
              if (k.hecha && w > 20) { ctx.globalAlpha = .55 + .45 * Math.sin(t * 6 + n); M.rect(x, y, w, 1, 'y'); M.rect(x, y + CH - 1, w, 1, 'y'); M.rect(x, y, 1, CH, 'y'); M.rect(x + w - 1, y, 1, CH, 'y'); ctx.globalAlpha = 1; for (let q = 0; q < 5; q++) M.rect(x + w - 10 + Math.round(q * 1.5), y + 4 + Math.round([2, 3, 2, 1, 0][q] * 1.5), 2, 2, 'g'); }
              if (k.brillo > 0) { ctx.globalAlpha = k.brillo / .6 * .6; M.rect(x + 1, y + 1, w - 2, CH - 2, 'w'); ctx.globalAlpha = 1; }
            } else {
              ctx.drawImage(cDorso, 0, 0, CW, CH, x, y, w, CH);
              const ph = (S.shine * 1.2 - (k.c + k.f) * .22) % 3; if (ph > 0 && ph < .35 && sc > .7) { ctx.globalAlpha = .5; ctx.fillStyle = '#ffffff'; const gx = x + 2 + Math.round(ph / .35 * (w - 8)); for (let j = 0; j < CH - 6; j += 2) ctx.fillRect(gx + (CH - j) / 10 | 0, y + 3 + j, 2, 2); ctx.globalAlpha = 1; }
            }
          }
        }
        // luz cálida de la lámpara
        ctx.globalAlpha = .1 + .02 * Math.sin(t * 2.2); M.disco(8, 330, 54, 'y'); ctx.globalAlpha = .1; M.disco(8, 330, 30, 'c'); ctx.globalAlpha = 1;
        M.rect(0, 312, 17, 8, 'k'); M.rect(1, 313, 15, 6, 'y'); M.rect(1, 313, 15, 1, 'c'); M.rect(3, 311, 11, 1, 'k');
        // JBuddy sobre la alfombra
        if (M.petEnJuego) { const px = Math.round(S.px); A.sombra(ctx, px, PISO); A.dibujar(ctx, px, PISO); }
        if (S.urg > 0) { ctx.globalAlpha = S.urg * (.25 + .2 * Math.sin(t * 10)); ctx.strokeStyle = PAL.r; ctx.lineWidth = 3; ctx.strokeRect(1, 1, W - 2, H - 2); ctx.globalAlpha = 1; }
        // HUD
        if (!M.conHud) return;
        M.hudPuntos(); M.hudTiempo(S.tiempo, DUR);
        const tuto = S.peek <= 0 && S.sel.length === 0 && M.t < 7 && S.parejas === 0 && M.estado === 'jugando';
        if (tuto) { const w = M.ancho('TOCÁ UNA CARTA') + 10; M.panel(W / 2 - w / 2, 69, w, 13, .9, 'y'); M.texto('TOCÁ UNA CARTA', W / 2, 72, { alinear: 'centro', color: 'k' }); }
        M.hudChip(3, 27, null, 'PAREJAS ' + S.parejas + '/8', 'c');
        if (S.combo > 1) M.hudChip(W - 3, 27, null, 'COMBO X' + S.combo, Math.floor(t * 6) % 2 && S.combo >= 3 ? 'w' : 'y', 'der');
        if (S.peek > 0 && M.estado === 'jugando') { const w = M.ancho('¡MEMORIZÁ!') + 10; M.panel(W / 2 - w / 2, 69, w, 13); M.texto('¡MEMORIZÁ!', W / 2, 72, { alinear: 'centro', color: Math.floor(t * 4) % 2 ? 'y' : 'w' }); }
      },
    };
  },
});
