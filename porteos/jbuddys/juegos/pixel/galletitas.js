// «Tren de galletitas»: cocina vista desde arriba. Deslizá para girar. Tu JBuddy lidera una fila de galletitas que crece; no choques con las paredes ni con tu propio tren. La leche te frena el tiempo.
import { ejecutar, W, H, spr, icono, mezcla, lienzo, contorno, PAL } from './motor.js';

const C = 18, COLS = 9, ROWS = 15, X0 = 9, Y0 = 56;
const DIRS = { izq: [-1, 0], der: [1, 0], arr: [0, -1], abajo: [0, 1] };
const rngDe = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const R = (x, c, X, Y, w, h) => { x.fillStyle = PAL[c] || c; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
const disco = (x, cx, cy, r, c) => { x.fillStyle = PAL[c] || c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r) x.fillRect(cx + i, cy + j, 1, 1); };

function fondo() {
  const c = lienzo(W, H), x = c.getContext('2d'), r = rngDe(3);
  // pared de azulejos arriba
  R(x, 'e', 0, 0, W, 46); for (let j = 0; j < 46; j += 10) for (let i = (j / 10) % 2 ? -6 : 0; i < W; i += 12) { R(x, 'w', i + 1, j + 1, 10, 8); R(x, 'l', i + 1, j + 8, 10, 1); R(x, 'c', i + 1, j + 1, 10, 1); R(x, 'e', i + 9, j + 1, 1, 8); }
  R(x, 'D', 0, 44, W, 4); R(x, 'd', 0, 44, W, 2); R(x, 'k', 0, 43, W, 1);
  // mesada de madera (todo el resto)
  R(x, 'T', 0, 48, W, H - 48);
  for (let j = 48; j < H; j += 9) { R(x, 'd', 0, j, W, 1); R(x, mezcla('T', 't', .35), 0, j + 1, W, 2); for (let i = (j * 17) % 47; i < W; i += 53) R(x, 'D', i, j + 4, 8 + (i % 5), 1); }
  // borde de la bandeja de madera
  const bw = COLS * C, bh = ROWS * C;
  R(x, 'k', X0 - 5, Y0 - 5, bw + 10, bh + 10); R(x, 'D', X0 - 4, Y0 - 4, bw + 8, bh + 8); R(x, 'd', X0 - 3, Y0 - 3, bw + 6, bh + 6); R(x, 'k', X0 - 1, Y0 - 1, bw + 2, bh + 2);
  R(x, 't', X0 - 3, Y0 - 3, bw + 6, 1);
  for (const yy of [Y0 + bh / 2 - 12]) { R(x, 'k', 1, yy, 6, 24); R(x, 'd', 2, yy + 1, 4, 22); R(x, 'k', W - 7, yy, 6, 24); R(x, 'd', W - 6, yy + 1, 4, 22); }
  // mantel de cuadros vichy
  const a = mezcla('c', 'i', .55), b = mezcla('c', 'i', .12), cc = mezcla('i', 'r', .3);
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const px = X0 + i * C, py = Y0 + j * C, par = (i + j) % 2; R(x, par ? a : b, px, py, C, C);
    if (par) { R(x, cc, px, py, C, 2); R(x, cc, px, py, 2, C); x.globalAlpha = .35; R(x, 'w', px + 3, py + 3, 3, 1); x.globalAlpha = 1; }
  }
  // (la trama de la tela: hilos más oscuros cada 3 px y un brillo suave; y la sombra del borde de la bandeja sobre el mantel)
  x.globalAlpha = .1; for (let j = Y0; j < Y0 + bh; j += 3) R(x, 'R', X0, j, bw, 1); for (let i = X0 + 1; i < X0 + bw; i += 3) R(x, 'w', i, Y0, 1, bh); x.globalAlpha = 1;
  for (let k = 0; k < 4; k++) { x.globalAlpha = .26 - k * .06; R(x, 'D', X0, Y0 + k, bw, 1); R(x, 'D', X0 + k, Y0, 1, bh); x.globalAlpha = 1; }
  // migas y granitos de azúcar sueltos sobre el mantel
  for (let k = 0; k < 70; k++) { const px = X0 + Math.floor(r() * (bw - 2)), py = Y0 + Math.floor(r() * (bh - 2)); R(x, [PAL.t, PAL.T, PAL.w, PAL.y, PAL.i][k % 5], px, py, 1 + (k % 7 === 0 ? 1 : 0), 1); }
  // cuadrícula sutil
  x.globalAlpha = .08; for (let i = 0; i <= COLS; i++) R(x, 'r', X0 + i * C, Y0, 1, bh); for (let j = 0; j <= ROWS; j++) R(x, 'r', X0, Y0 + j * C, bw, 1); x.globalAlpha = 1;
  // banda de abajo: frente de la mesada con frasco, jarra, rodillo y plato
  const yb = Y0 + bh + 6; R(x, 'k', 0, yb, W, 1);
  // frasco de galletitas (vidrio con galletas adentro)
  R(x, 'k', 6, yb + 2, 24, 26); R(x, mezcla('l', 's', .3), 7, yb + 3, 22, 24); R(x, 'l', 8, yb + 4, 2, 20); R(x, 'k', 4, yb - 1, 28, 5); R(x, 'a', 5, yb, 26, 3); R(x, 'e', 5, yb, 26, 1);
  for (const [px, py] of [[10, 20], [18, 17], [13, 12], [21, 9], [9, 6]]) { disco(x, 6 + px, yb + py, 4, 'k'); disco(x, 6 + px, yb + py, 3, 't'); R(x, 'D', 5 + px, yb + py - 1, 1, 1); R(x, 'D', 7 + px, yb + py + 1, 1, 1); }
  // jarra de leche
  R(x, 'k', 130, yb + 6, 16, 22); R(x, 'w', 131, yb + 7, 14, 20); R(x, 'l', 131, yb + 7, 2, 20); R(x, 'k', 132, yb + 1, 12, 6); R(x, 's', 133, yb + 2, 10, 4); R(x, 'b', 134, yb + 14, 8, 6); R(x, 'w', 136, yb + 16, 4, 2);
  // rodillo
  R(x, 'k', 40, yb + 12, 44, 8); R(x, 't', 42, yb + 13, 40, 6); R(x, 'T', 42, yb + 17, 40, 2); R(x, 'k', 34, yb + 14, 8, 4); R(x, 'k', 82, yb + 14, 8, 4); R(x, 'D', 35, yb + 15, 6, 2); R(x, 'D', 83, yb + 15, 6, 2);
  // plato con migas
  disco(x, 108, yb + 20, 9, 'k'); disco(x, 108, yb + 19, 8, 'w'); disco(x, 108, yb + 19, 5, 'e'); R(x, 'T', 105, yb + 17, 2, 1); R(x, 'T', 110, yb + 20, 2, 1);
  // cinta de la pared: carteles de recetas
  R(x, 'k', 8, 8, 24, 28); R(x, 'c', 9, 9, 22, 26); R(x, 'r', 11, 11, 18, 3); for (let q = 0; q < 4; q++) R(x, 'a', 11, 17 + q * 4, 18 - (q & 1) * 5, 1); R(x, 'y', 14, 29, 12, 3);
  R(x, 'k', W - 34, 8, 24, 28); R(x, mezcla('l', 's', .4), W - 33, 9, 22, 26); R(x, 'D', W - 23, 9, 2, 26); R(x, 'D', W - 33, 21, 22, 2); disco(x, W - 29, 14, 3, 'y');
  void r;
  return c;
}
const galletas = [
  () => icono(16, 16, (g) => { g.bola(8, 8, 6, 't', 'T', 'c'); g.r(6, 5, 2, 2, 'D'); g.r(10, 7, 2, 2, 'D'); g.r(5, 9, 2, 2, 'D'); g.r(9, 11, 2, 2, 'D'); }),
  () => icono(16, 16, (g) => { g.bola(8, 8, 6, 'i', 'r', 'w'); for (const [x, y, c] of [[5, 6, 'y'], [9, 5, 'b'], [10, 9, 'w'], [6, 10, 'y'], [8, 8, 'f']]) g.r(x, y, 2, 1, c); }),
  () => icono(16, 16, (g) => { g.bola(8, 8, 6, 'y', 'Y', 'c'); g.p(5, 6, 'O'); g.p(10, 6, 'O'); g.p(8, 9, 'O'); g.p(5, 10, 'O'); g.p(11, 10, 'O'); g.r(6, 4, 4, 1, 'o'); }),
  () => icono(16, 16, (g) => { g.bola(8, 8, 6, 'l', 'b', 'w'); g.r(5, 6, 6, 1, 'w'); g.r(4, 9, 8, 1, 'w'); g.r(6, 11, 4, 1, 'w'); g.p(8, 3, 'r'); }),
].map((f) => f());
const taza = () => icono(16, 14, (g) => { g.r(1, 3, 11, 10, 'k'); g.r(2, 4, 9, 8, 'w'); g.r(2, 4, 2, 8, 'l'); g.r(12, 5, 3, 5, 'k'); g.r(12, 6, 2, 3, 'e'); g.r(3, 4, 7, 2, 'd'); });
const tenedor = () => icono(5, 14, (g) => { g.r(2, 6, 1, 8, 'k'); g.r(0, 0, 1, 7, 'k'); g.r(2, 0, 1, 7, 'k'); g.r(4, 0, 1, 7, 'k'); g.r(0, 5, 5, 1, 'k'); g.r(1, 0, 1, 5, 'e'); g.r(3, 0, 1, 5, 'e'); g.r(2, 7, 1, 7, 'a'); });
const cuchara = () => icono(6, 15, (g) => { g.e(3, 3, 2.8, 3.2, 'k'); g.e(3, 3, 1.8, 2.3, 'e'); g.r(2, 5, 2, 9, 'k'); g.r(2, 6, 1, 8, 'a'); });
const espatula = () => icono(8, 16, (g) => { g.r(0, 0, 8, 6, 'k'); g.r(1, 1, 6, 4, 'o'); g.r(1, 1, 6, 1, 'y'); g.r(3, 6, 2, 9, 'k'); g.r(3, 6, 1, 8, 'd'); });
const batidor = () => icono(7, 16, (g) => { g.e(3.5, 5, 3, 5, 'k'); g.e(3.5, 5, 2, 4, 'e'); g.r(3, 4, 1, 3, 'k'); g.r(3, 10, 1, 6, 'k'); g.r(3, 11, 1, 4, 'a'); });

export const jugar = (args) => ejecutar(args, {
  id: 'galletitas', titulo: 'Tren de galletitas',
  ayuda: ['Deslizá el dedo para girar a tu JBuddy.', 'Juntá galletitas para alargar el tren. ¡La leche te frena el tiempo!'],
  plata: (p) => p / 9,
  metas: [90, 240, 480],
  luz: { sol: [10, -10], radio: 260, tono: '#fff1d6', rayos: 5, largo: 460, fuerza: .75, giro: -.35 },
  crear(M) {
    const bg = fondo(), leche = spr('leche'), gal = spr('galleta'), tz = taza(), utens = [tenedor(), cuchara(), espatula(), batidor(), cuchara(), tenedor()];
    const galMini = icono(9, 9, (g) => { g.bola(4, 4, 4, 't', 'T', 'c'); g.p(3, 3, 'D'); g.p(5, 5, 'D'); });
    const lecheMini = icono(7, 10, (g) => { g.r(0, 2, 7, 8, 'k'); g.r(1, 3, 5, 6, 'w'); g.r(1, 6, 5, 2, 'b'); g.r(2, 0, 3, 3, 'k'); g.r(3, 1, 1, 2, 's'); });
    const am = M.ambiente([
      { tipo: 'polvo', n: 16, rect: [X0, Y0, COLS * C, ROWS * C], col: ['w', 'c'], alpha: .5 },
      { tipo: 'polvo', n: 8, rect: [0, 300, 36, 54], col: 'w', alpha: .9, capa: 'frente' },
    ]);
    const yb = Y0 + ROWS * C + 6;
    // la cabeza del tren es el JBuddy (celda 32: 1× con las skins de 32 px, versión reducida con las de 64)
    const A = M.actor(32); A.polvoCol = 'c'; A.polvoCol2 = 't';
    const MAXN = COLS * ROWS + 2;
    const S = { cuerpo: [{ x: 4, y: 9 }, { x: 3, y: 9 }, { x: 2, y: 9 }], prev: Array.from({ length: MAXN }, () => ({ x: 0, y: 0 })), prevN: 3, dir: [1, 0], cola: [], crece: 0, t: 0, paso: .22, comidas: 0, galleta: { x: 7, y: 9 }, leche: null, lecheV: { x: 0, y: 0, vida: 0 }, lecheT: 12, lento: 0, muerto: 0, giro: 0, pulso: -9, racha: 0, ultima: -99, edad: 0, mira: false };
    for (let i = 0; i < 3; i++) { S.prev[i].x = S.cuerpo[i].x; S.prev[i].y = S.cuerpo[i].y; }
    const ocupada = (x, y) => { for (const c of S.cuerpo) if (c.x === x && c.y === y) return true; return (S.galleta.x === x && S.galleta.y === y) || (S.leche && S.leche.x === x && S.leche.y === y); };
    function libre(o) { for (let n = 0; n < 300; n++) { const x = M.entero(0, COLS - 1), y = M.entero(0, ROWS - 1); if (!ocupada(x, y)) { o.x = x; o.y = y; return o; } } o.x = 0; o.y = 0; return o; }
    const cx_ = (c) => X0 + c.x * C + C / 2, cy_ = (c) => Y0 + c.y * C + C / 2;
    function girar(d) {
      const v = DIRS[d]; if (!v || S.muerto) return;
      const ult = S.cola.length ? S.cola[S.cola.length - 1] : S.dir; if (ult[0] === v[0] && ult[1] === v[1]) return; if (ult[0] === -v[0] && ult[1] === -v[1]) return;
      if (S.cola.length < 2) { S.cola.push(v); S.giro = .12; M.sfx('tic'); A.golpe(.84, 1.14); }
    }
    function morir() {
      S.muerto = .01; M.sfx('golpe'); M.sfx('mareo'); M.sacudir(5, .45); M.flash('#e5566b', .3); M.frenar(.08);
      const h = S.cuerpo[0]; M.estallido(cx_(h), cy_(h), ['t', 'T', 'D', 'c'], 18, 100, 22); A.modo = 'quieto'; A.reaccion('mareo', 1.4);
      for (let i = 1; i < S.cuerpo.length; i++) { const c = S.cuerpo[i]; M.chispas(cx_(c), cy_(c), ['t', 'T', 'c'], 3, { vel: 90, tam: 2, grav: 160 }); }
    }
    function paso() {
      if (S.cola.length) S.dir = S.cola.shift();
      if (S.dir[0]) S.mira = S.dir[0] < 0;
      const h = S.cuerpo[0], nx = h.x + S.dir[0], ny = h.y + S.dir[1];
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) { morir(); return; }
      const lim = S.crece > 0 ? S.cuerpo.length : S.cuerpo.length - 1;
      for (let i = 0; i < lim; i++) if (S.cuerpo[i].x === nx && S.cuerpo[i].y === ny) { morir(); return; }
      S.prevN = S.cuerpo.length; for (let i = 0; i < S.prevN; i++) { S.prev[i].x = S.cuerpo[i].x; S.prev[i].y = S.cuerpo[i].y; }
      let seg; if (S.crece > 0) { seg = { x: nx, y: ny }; S.crece--; } else { seg = S.cuerpo.pop(); seg.x = nx; seg.y = ny; }
      S.cuerpo.unshift(seg);
      const cx = cx_(seg), cy = cy_(seg);
      if (Math.random() < .5) M.polvo(cx - S.dir[0] * 6, cy + C / 2 - 1, 1, { col: 'c', col2: 't', vel: 10 });
      if (nx === S.galleta.x && ny === S.galleta.y) {
        S.crece++; S.comidas++; S.pulso = 0;
        const rapido = M.t - S.ultima < 2.4; S.racha = rapido ? S.racha + 1 : 1; S.ultima = M.t;
        const pts = 10 + Math.floor(S.cuerpo.length / 8) * 2 + Math.min(5, S.racha - 1) * 2; M.puntos += pts; M.sfx('comer', 1 + Math.min(.5, S.racha * .06)); M.flota('+' + pts, cx, cy - 22, S.racha > 2 ? 'c' : 'y', S.racha > 3 ? 2 : 1);
        M.estallido(cx, cy, ['t', 'T', 'c', 'y'], 10, 64, 16); A.reaccion('comer');
        if (S.racha === 3 || S.racha === 6 || S.racha === 10) { M.anunciar('¡RACHA X' + S.racha + '!', 'y', cy < 200 ? 262 : 84); M.sfx('combo'); A.emote('nota', .9); }
        libre(S.galleta); S.edad = 0; S.paso = Math.max(.095, .21 - S.comidas * .0035);
        if (!S.leche && S.comidas >= 4 && S.lecheT <= 0) { S.leche = libre(S.lecheV); S.leche.vida = 7; S.lecheT = M.azar(10, 18); M.sfx('campana'); }
      } else if (S.leche && nx === S.leche.x && ny === S.leche.y) {
        S.leche = null; S.lento = 6; M.puntos += 50; M.sfx('ganar'); M.flota('¡LECHE! +50', cx, cy - 22, 'l'); M.estallido(cx, cy, ['w', 'l', 's'], 16, 85, 26); M.flash('#bfe8f2', .3); M.anunciar('¡LECHE: SÚPER LENTO!', 'l', cy < 200 ? 262 : 84);
        A.reaccion('festejo', .6); A.emote('corazon', .9);
      }
    }
    return {
      S, A, COLS, ROWS,
      deslizar(d) { girar(d); },
      tecla(k, on) { if (on) girar(k); },
      actualizar(dt) {
        S.edad += dt;
        if (S.pulso > -5) { S.pulso += 26 * dt; if (S.pulso > S.cuerpo.length + 3) S.pulso = -9; }
        if (S.muerto) { S.muerto += dt; if (S.muerto > 1) M.terminar(); return; }
        A.modo = 'corre'; A.ritmo = .22 / (S.paso * (S.lento > 0 ? 1.7 : 1)) * .8;
        if (S.giro > 0) S.giro -= dt;
        if (S.lento > 0) S.lento -= dt;
        S.lecheT -= dt; if (S.leche) { S.leche.vida -= dt; if (S.leche.vida <= 0) S.leche = null; }
        const st = S.paso * (S.lento > 0 ? 1.7 : 1);
        S.t += dt; while (S.t >= st && !S.muerto) { S.t -= st; paso(); }
      },
      dibujar(ctx) {
        const t = M.reloj;
        ctx.drawImage(bg, 0, 0);
        // reloj de pared, utensilios colgados que se mecen
        const cxr = 112, cyr = 17; M.disco(cxr, cyr, 12, 'k'); M.disco(cxr, cyr, 10, 'w'); M.disco(cxr, cyr, 9, 'c');
        for (let q = 0; q < 12; q++) { const a = q / 12 * 6.283; M.rect(cxr + Math.cos(a) * 8, cyr + Math.sin(a) * 8, 1, 1, 'k'); }
        const am_ = t * 6.283 / 60 - 1.5708, ah = t * 6.283 / 720 - 1.5708; M.linea(cxr, cyr, cxr + Math.cos(ah) * 5, cyr + Math.sin(ah) * 5, 'k'); M.linea(cxr, cyr, cxr + Math.cos(am_ * 12) * 7, cyr + Math.sin(am_ * 12) * 7, 'k'); M.linea(cxr, cyr, cxr + Math.cos(t * 6.283 - 1.5708) * 8, cyr + Math.sin(t * 6.283 - 1.5708) * 8, 'r');
        M.rect(0, 31, W, 2, 'a'); M.rect(0, 31, W, 1, 'e'); for (let q = 0; q < 6; q++) { const ux = 24 + q * 26, sw = Math.round(Math.sin(t * 1.6 + q * 1.3) * 1.4); M.rect(ux + 2, 32, 1, 2, 'k'); M.dib(utens[q], ux + sw - 1, 33); }
        am.dibujar(ctx, 0);
        ctx.globalAlpha = .07 + .02 * Math.sin(t * .6); ctx.fillStyle = '#fff1d6'; for (let q = 0; q < 3; q++) for (let j = 0; j < 12; j++) ctx.fillRect(Math.round(30 + q * 56 + j * 12 + Math.sin(t * .3) * 6), 58 + j * 23, 20, 26);
        ctx.globalAlpha = 1;
        M.dib(tz, 62, yb + 8); ctx.globalAlpha = .6; for (let q = 0; q < 3; q++) { const k2 = (t * .8 + q * .33) % 1; M.rect(68 + Math.round(Math.sin(t * 3 + q * 2) * 2), yb + 6 - Math.round(k2 * 14), 1, 2, 'w'); } ctx.globalAlpha = 1;
        const st = S.paso * (S.lento > 0 ? 1.7 : 1), p = S.muerto ? 1 : Math.min(1, S.t / st);
        { const g = S.galleta, cx = cx_(g), cy = cy_(g), b = Math.round(Math.sin(t * 5) * 1.2), pop = S.edad < .25 ? S.edad / .25 * 1.25 : 1 + Math.max(0, (.4 - S.edad)) * .5; M.sombra(cx, cy + 6, 10, .22); ctx.globalAlpha = .18 + .08 * Math.sin(t * 6); M.disco(cx, cy, 9, 'y'); ctx.globalAlpha = 1; M.dibSS(gal, cx, cy + b + 7, pop, pop); if (Math.floor(t * 3) % 3 === 0) { M.rect(cx + 5, cy - 7, 1, 1, 'w'); M.rect(cx + 4, cy - 6, 3, 1, 'w'); M.rect(cx + 5, cy - 5, 1, 1, 'w'); } }
        if (S.leche) { const cx = cx_(S.leche), cy = cy_(S.leche); if (S.leche.vida > 2 || Math.floor(t * 8) % 2) { M.sombra(cx, cy + 6, 10, .22); ctx.globalAlpha = .25; M.disco(cx, cy, 10, 'l'); ctx.globalAlpha = 1; M.dibC(leche, cx, cy - 1 + Math.round(Math.sin(t * 6) * 1.5)); } }
        // tren: de la cola a la cabeza, con una onda que lo recorre al comer
        const n = S.cuerpo.length;
        for (let i = n - 1; i >= 1; i--) {
          const a = S.prev[Math.min(i, S.prevN - 1)], b = S.cuerpo[i], x = M.lerp(a.x, b.x, p), y = M.lerp(a.y, b.y, p);
          const cx = X0 + x * C + C / 2, cy = Y0 + y * C + C / 2 + Math.round(Math.sin(t * 9 - i * .9) * 1), dp = Math.abs(i - S.pulso), g = dp < 1.6 ? 1.28 - dp * .15 : 1;
          M.sombra(cx, cy + 6, 10, .2);
          M.dibSS(galletas[(n - i) % 4], Math.round(cx), Math.round(cy + 7), g, g);
        }
        const a = S.prev[0], b = S.cuerpo[0], x = M.lerp(a.x, b.x, p), y = M.lerp(a.y, b.y, p), cx = Math.round(X0 + x * C + C / 2), cy = Math.round(Y0 + y * C + C / 2);
        if (M.petEnJuego) { A.flip = S.mira; A.sombra(ctx, cx, cy + C / 2 - 2, 0, .3); A.dibujar(ctx, cx, cy + C / 2 - 2); }
        if (S.lento > 0) { ctx.globalAlpha = Math.min(.14, S.lento * .06); ctx.fillStyle = PAL.s; ctx.fillRect(X0, Y0, COLS * C, ROWS * C); ctx.globalAlpha = 1; for (let q = 0; q < 4; q++) M.rect(X0 + ((t * 30 + q * 41) % (COLS * C)), Y0 + ((t * 20 + q * 67) % (ROWS * C)), 1, 1, 'w'); }
        am.dibujar(ctx, 0, 'frente');
        // HUD
        if (!M.conHud) return;
        M.hudPuntos();
        let hx = 3; hx += M.hudChip(hx, 27, galMini, 'X' + S.comidas, 'y') + 2;
        if (S.racha >= 2 && M.t - S.ultima < 2.4) { const w = M.hudChip(hx, 27, null, 'RACHA X' + S.racha, 'c'); M.rect(hx + 2, 38, Math.round((w - 4) * (1 - (M.t - S.ultima) / 2.4)), 1, 'o'); }
        if (S.lento > 0) { M.panel(W - 54, 27, 51, 13); M.dib(lecheMini, W - 51, 28); M.barra(W - 42, 30, 36, 7, S.lento / 6, 'l'); }
        if (M.t < 5 && M.estado === 'jugando') { const sw = Math.round(Math.sin(t * 6) * 3), w = M.ancho('DESLIZÁ PARA GIRAR') + 10; M.panel(W / 2 - w / 2, Y0 + ROWS * C - 24, w, 13, .9); M.texto('DESLIZÁ PARA GIRAR', W / 2, Y0 + ROWS * C - 21, { alinear: 'centro', color: 'c' }); M.dib(spr('flecha'), cx + 12 + sw, cy - 4); }
      },
    };
  },
});
