// «Atrapá la comida»: picnic en el prado. El JBuddy corre de lado y atrapa lo rico que cae; esquivá piedras y comida podrida. 3 vidas.
// El día avanza de la mañana al atardecer mientras jugás (el sol baja, el cielo se pone naranja, aparecen luciérnagas).
import { ejecutar, W, H, spr, icono, mezcla, lienzo, PAL } from './motor.js';

const GY = 358, SUELO = 334;
const BUENAS = ['manzana', 'banana', 'galleta', 'queso', 'zanahoria', 'pez'];
const rngDe = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const R = (x, c, X, Y, w, h) => { x.fillStyle = PAL[c] || c; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
const disco = (x, cx, cy, r, c) => { x.fillStyle = PAL[c] || c; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r) x.fillRect(cx + i, cy + j, 1, 1); };

// cielo en bandas con trama entre banda y banda (dithering)
function cielo(colores, alto) {
  const c = lienzo(W, H), x = c.getContext('2d'), n = colores.length;
  for (let i = 0; i < n; i++) {
    const y0 = Math.floor(i * alto / n), y1 = Math.floor((i + 1) * alto / n);
    x.fillStyle = colores[i]; x.fillRect(0, y0, W, y1 - y0 + 1);
    if (i < n - 1) { x.fillStyle = colores[i + 1]; for (let k = 0; k < W; k += 2) { x.fillRect(k, y1 - 2, 1, 1); x.fillRect(k + 1, y1 - 1, 1, 1); } }
  }
  x.fillStyle = colores[n - 1]; x.fillRect(0, alto, W, H - alto);
  return c;
}
const altoColina = (alt, fase, i) => alt + Math.sin((i + fase) / 17) * 9 + Math.sin((i + fase) / 7) * 3;
function capaColinas(base, alt, fase, arboles, luz) {
  const w = W + 30, c = lienzo(w, H), x = c.getContext('2d');
  for (let i = 0; i < w; i++) {
    const y = Math.round(SUELO - altoColina(alt, fase, i));
    x.fillStyle = base; x.fillRect(i, y, 1, H - y); x.fillStyle = mezcla(base, '#ffffff', luz || .22); x.fillRect(i, y, 1, 2);
    if ((i + Math.floor(y / 2)) % 5 === 0) { x.fillStyle = mezcla(base, '#000000', .12); x.fillRect(i, y + 5, 2, 1); }
  }
  if (arboles) {
    const r = rngDe(arboles);
    for (let k = 0; k < 7; k++) {
      const tx = 8 + k * 25 + Math.floor(r() * 9), ty = Math.round(SUELO - altoColina(alt, fase, tx)), tipo = k % 3;
      if (tipo === 2) { // pino: triángulos apilados con borde
        R(x, 'D', tx, ty - 6, 2, 8);
        for (let row = 0; row < 22; row++) { const ww = 2 + Math.floor(row * .62) + (row % 6 > 3 ? 2 : 0), yy = ty - 28 + row, cc = Math.floor(row / 6) % 2 ? 'g' : 'G'; R(x, 'k', tx + 1 - ww / 2 - 1, yy, ww + 2, 1); R(x, cc, tx + 1 - ww / 2, yy, ww, 1); if (row % 6 === 0) R(x, 'f', tx + 1 - ww / 2, yy, ww, 1); }
      } else {
        R(x, 'D', tx, ty - 8, 2, 9); R(x, 'd', tx, ty - 8, 1, 9);
        const copa = tipo ? [[1, -15, 7, 'G'], [-4, -11, 5, 'g'], [6, -11, 5, 'g'], [1, -17, 5, 'f'], [-2, -14, 3, 'n']] : [[1, -14, 7, 'G'], [-4, -10, 5, 'g'], [6, -10, 5, 'g'], [0, -16, 4, 'f'], [4, -13, 2, 'n']];
        for (const [dx, dy, r, col] of copa) disco(x, tx + dx, ty + dy, r + (col === 'G' ? 1 : 0), col === 'G' ? 'k' : col);
        for (const [dx, dy, r, col] of copa) disco(x, tx + dx, ty + dy, r, col);
        if (tipo === 1) { for (const [dx, dy] of [[-3, -12], [4, -9], [0, -17], [6, -14]]) R(x, 'r', tx + dx, ty + dy, 2, 2); } // frutitas
      }
    }
  }
  return c;
}
function capaSuelo() {
  const c = lienzo(W, H), x = c.getContext('2d'), r = rngDe(7);
  R(x, 'f', 0, SUELO, W, H - SUELO); R(x, 'n', 0, SUELO, W, 3);
  for (let k = 0; k < W; k += 3) R(x, 'g', k, SUELO + 3, 1, 1 + ((k * 7) % 3 === 0 ? 1 : 0));
  // franjas de césped cortado
  for (let j = SUELO + 12; j < H - 8; j += 20) { x.globalAlpha = .13; R(x, 'n', 0, j, W, 10); x.globalAlpha = 1; }
  for (let k = 0; k < 110; k++) { const px = Math.floor(r() * W), py = SUELO + 6 + Math.floor(r() * (H - SUELO - 8)); R(x, r() < .5 ? 'g' : 'n', px, py, 1, 2); if (r() < .3) R(x, 'g', px - 1, py + 1, 1, 1); }
  // valla de madera
  R(x, 'k', 0, SUELO - 8, W, 1); R(x, 'D', 0, SUELO - 7, W, 2); R(x, 'd', 0, SUELO - 7, W, 1); R(x, 'k', 0, SUELO - 2, W, 1); R(x, 'D', 0, SUELO - 1, W, 2);
  for (let i = 4; i < W; i += 18) { R(x, 'k', i - 1, SUELO - 14, 6, 15); R(x, 'd', i, SUELO - 13, 4, 14); R(x, 't', i, SUELO - 13, 1, 14); R(x, 'k', i, SUELO - 14, 4, 1); R(x, 'D', i + 3, SUELO - 12, 1, 12); }
  // manta de picnic a cuadros + canasta (atrás del JBuddy)
  const bx = 106, by = 366;
  R(x, 'k', bx - 1, by - 1, 62, 20); for (let j = 0; j < 18; j++) for (let i = 0; i < 60; i++) R(x, ((i >> 3) + (j >> 3)) & 1 ? 'r' : 'c', bx + i, by + j, 1, 1);
  R(x, 'R', bx, by + 15, 60, 3);
  R(x, 'k', bx + 4, by - 7, 16, 10); R(x, 'd', bx + 5, by - 6, 14, 8); R(x, 't', bx + 5, by - 6, 14, 2); for (let i = 0; i < 14; i += 3) R(x, 'D', bx + 5 + i, by - 3, 1, 5); R(x, 'k', bx + 7, by - 12, 10, 1); R(x, 'k', bx + 6, by - 11, 1, 5); R(x, 'k', bx + 17, by - 11, 1, 5);
  R(x, 'y', bx + 30, by + 4, 7, 4); R(x, 'Y', bx + 30, by + 7, 7, 1); R(x, 'k', bx + 38, by + 2, 5, 8); R(x, 'w', bx + 39, by + 3, 3, 6); // sándwich + vaso
  // flores fijas
  for (let k = 0; k < 14; k++) { const px = Math.floor(r() * (W - 6)) + 2, py = SUELO + 24 + Math.floor(r() * (H - SUELO - 44)); if (py > 360 && px > 100 && px < 168) continue; R(x, [PAL.i, PAL.y, PAL.w, PAL.o][k & 3], px, py, 1, 1); R(x, [PAL.i, PAL.y, PAL.w, PAL.o][k & 3], px - 1, py + 1, 3, 1); R(x, 'g', px, py + 2, 1, 2); }
  R(x, 'g', 0, H - 6, W, 6); for (let k = 0; k < W; k += 4) R(x, 'G', k, H - 6, 2, 2);
  return c;
}
function solSprite(c1, c2, c3) { const s = 44, c = lienzo(s, s), x = c.getContext('2d'); disco(x, 22, 22, 20, c3); disco(x, 22, 22, 17, c1); disco(x, 22, 22, 13, c2); disco(x, 18, 18, 4, '#ffffff'); return c; }
function rayos(fase) { const s = 72, c = lienzo(s, s), x = c.getContext('2d'); x.fillStyle = '#ffffff'; for (let k = 0; k < 12; k++) { const a = (k + fase * .5) / 12 * 6.2832, l = k % 2 ? 6 : 12; for (let q = 26; q < 26 + l; q++) x.fillRect(Math.round(36 + Math.cos(a) * q), Math.round(36 + Math.sin(a) * q), 2, 2); } return c; }
function molino() {
  return icono(14, 26, (g) => { g.forma((c) => { c.moveTo(3, 25); c.lineTo(11, 25); c.lineTo(9.5, 8); c.lineTo(4.5, 8); c.closePath(); }, 'c'); g.r(5, 13, 4, 12, 'e'); g.r(6, 18, 2, 7, 'D'); g.forma((c) => { c.moveTo(3.5, 8); c.lineTo(7, 2); c.lineTo(10.5, 8); c.closePath(); }, 'r'); });
}

// montañas lejanas con nieve (capa de más atrás)
function montanas() {
  const c = lienzo(W + 40, H), x = c.getContext('2d'), base = mezcla('s', 'm', .38), luz = mezcla('s', 'w', .35), sombra = mezcla('s', 'p', .45);
  const pico = (cx, alto, ancho) => {
    for (let i = -ancho; i <= ancho; i++) {
      const h = Math.round(alto * (1 - Math.abs(i) / ancho) + Math.sin(i * .7) * 1.5), y = SUELO - 38 - h;
      x.fillStyle = i < 0 ? base : sombra; x.fillRect(cx + i, y, 1, SUELO - y);
      if (h > alto * .72) { x.fillStyle = i < 0 ? '#ffffff' : luz; x.fillRect(cx + i, y, 1, Math.round((h - alto * .72) * .9) + 1); }
    }
  };
  pico(30, 64, 46); pico(96, 82, 52); pico(170, 58, 44);
  return c;
}
// árbol grande a la izquierda (enmarca la escena, va detrás de lo que cae)
function arbolGrande() {
  const c = lienzo(64, SUELO + 2), x = c.getContext('2d', { willReadFrequently: true }), r = rngDe(41);
  const T0 = 196;
  R(x, 'k', 9, T0, 14, SUELO - T0 + 1); R(x, 'D', 10, T0, 12, SUELO - T0); R(x, 'd', 10, T0, 4, SUELO - T0); R(x, 'T', 11, T0, 1, SUELO - T0);
  for (let j = T0 + 8; j < SUELO; j += 9) R(x, 'k', 17 + (j % 3), j, 1, 4);
  R(x, 'k', 4, SUELO - 4, 24, 5); R(x, 'D', 5, SUELO - 4, 22, 3); // raíces
  R(x, 'k', 20, T0 + 12, 18, 4); R(x, 'D', 21, T0 + 13, 16, 2); // rama
  const copa = [[18, 170, 24], [42, 184, 16], [2, 186, 16], [24, 146, 18], [48, 160, 13], [6, 156, 15], [32, 200, 10]];
  for (const [cx, cy, rr] of copa) disco(x, cx, cy, rr + 1, 'k');
  for (const [cx, cy, rr] of copa) disco(x, cx, cy, rr, 'G');
  for (const [cx, cy, rr] of copa) disco(x, cx - 2, cy - 3, rr - 3, 'g');
  for (const [cx, cy, rr] of copa) disco(x, cx - 4, cy - 6, Math.max(2, rr - 9), 'f');
  for (let k = 0; k < 50; k++) { const px = Math.floor(r() * 60), py = 130 + Math.floor(r() * 76); if (x.getImageData(px, py, 1, 1).data[3]) R(x, r() < .5 ? 'n' : 'G', px, py, 1, 1); }
  for (const [px, py] of [[12, 158], [32, 176], [44, 156], [20, 190], [6, 176], [28, 142]]) { R(x, 'k', px - 1, py - 1, 5, 5); R(x, 'r', px, py, 3, 3); R(x, 'i', px, py, 1, 1); }
  return c;
}
const ICONO_VIDA = 'corazonCh';

export const jugar = (args) => ejecutar(args, {
  id: 'atrapa', titulo: 'Atrapá la comida',
  ayuda: ['Arrastrá el dedo para mover a tu JBuddy.', 'Atrapá lo rico. ¡Esquivá las piedras y lo podrido!'],
  plata: (p) => p / 22,
  metas: [180, 450, 900],
  luz: { sol: [138, 54], radio: 150, tono: '#fff1d6', rayos: 7, largo: 300, abajo: '#d8f5a0', bruma: [262, 26, '#e8f6ff'] },
  crear(M) {
    const dia = cielo([mezcla('s', 'b', .25), mezcla('s', 'b', .1), 's', mezcla('s', 'l', .35), mezcla('s', 'l', .7), 'l', mezcla('l', 'c', .5), mezcla('l', 'c', .8), mezcla('l', 'c', .9)], 300);
    const tarde = cielo([mezcla('B', 'p', .2), mezcla('m', 'b', .3), 'm', mezcla('m', 'i', .45), 'i', mezcla('i', 'o', .4), 'o', mezcla('o', 'y', .4), mezcla('y', 'c', .5), mezcla('y', 'c', .75)], 300);
    const mont = montanas(), arbol = arbolGrande();
    const lejos = capaColinas(mezcla('#5fbf6e', '#7ec4e8', .32), 40, 5, 0, .3), medio = capaColinas(mezcla('#5fbf6e', '#2f7d5b', .5), 28, 33, 0, .25), cerca = capaColinas(mezcla('#5fbf6e', '#2f7d5b', .25), 20, 60, 5, .22), suelo = capaSuelo();
    const solD = solSprite('y', mezcla('y', 'c', .5), mezcla('y', 'l', .5)), solT = solSprite('o', mezcla('o', 'y', .5), mezcla('i', 'o', .5)), ray = [rayos(0), rayos(1)];
    const aspasF = M.aspas(13), mol = molino(), molX = 134, molY = Math.round(SUELO - altoColina(40, 5, molX + 15) - 24);
    const am = M.ambiente([
      { tipo: 'nubes', n: 4, y: [14, 90], vel: [2, 4], w: [18, 28], par: .1, alpha: .9 },
      { tipo: 'nubes', n: 3, y: [30, 130], vel: [6, 9], w: [34, 52], par: .25 },
      { tipo: 'pajaros', n: 3, y: [40, 150], vel: [22, 34], col: 'k', pausa: 5 },
      { tipo: 'hojas', n: 9, rect: [0, 150, W, 190], col: ['f', 'n', 'g', 'o'], viento: 8 },
      { tipo: 'mariposas', n: 3, rect: [0, 270, W, 70], col: ['i', 'y', 'o', 'w'] },
      { tipo: 'polvo', n: 12, rect: [0, 200, W, 150], col: ['y', 'c'], alpha: .8 },
      { tipo: 'luciernagas', n: 9, rect: [0, 250, W, 100], col: ['y', 'w'], capa: 'frente', alpha: 1 },
    ]);
    const flores = Array.from({ length: 11 }, (_, i) => ({ x: 8 + i * 16 + (i * 7 % 6), y: SUELO + 14 + ((i * 29) % 11) * 2, c: [PAL.i, PAL.y, PAL.w, PAL.o][i & 3], ph: i * .9 }));
    // el JBuddy (celda de 64: 32×2 o 64×1) y su caja real para atrapar
    const A = M.actor(64), med = A.med, MW = Math.min(42, Math.max(16, Math.round(med.w * .9))), MX = Math.max(Math.ceil(MW / 2) + 2, Math.ceil(med.w / 2) + 1);
    A.polvoCol = 'c'; A.polvoCol2 = 'n';
    // pool de cosas que caen (nada se crea durante el juego)
    const items = Array.from({ length: 24 }, () => ({ on: false, x: 0, y: 0, vy: 0, tipo: 'manzana', malo: false, ph: 0, t: 0 }));
    const S = { px: W / 2, vx: 0, cara: false, items, vidas: 3, combo: 0, mejorCombo: 0, inv: 0, spawn: 1.1, base: 0, drag0: 0, polvoT: 0, vidasSac: 0, rafaga: 18, rafagaN: 0, tiempoRaf: 0, flashV: 0, dirAnt: 0, activos: 0 };

    const mult = () => Math.min(4, 1 + Math.floor(S.combo / 5));
    function aparece(tipoForzado, x) {
      const it = items.find((q) => !q.on); if (!it) return;
      const dif = Math.min(1, M.t / 100), malo = tipoForzado ? false : Math.random() < .2 + dif * .18;
      it.on = true; it.tipo = tipoForzado || (malo ? (Math.random() < .55 ? 'piedra' : 'podrida') : (Math.random() < .07 ? 'torta' : M.elegir(BUENAS)));
      it.malo = malo; it.x = x === undefined ? M.azar(14, W - 14) : x; it.y = -10; it.vy = M.azar(.88, 1.15) * (58 + dif * 100); it.ph = M.azar(6.28); it.t = 0;
    }
    function atrapar(it) {
      if (it.malo) {
        S.combo = 0; S.vidas--; S.inv = 1.2; S.vidasSac = .5; S.flashV = .25;
        M.sfx('golpe'); M.sacudir(4, .35); M.frenar(.07); M.flash('#e5566b', .3);
        if (it.tipo === 'piedra') { A.reaccion('mareo', 1); M.sfx('mareo'); } else { A.reaccion('asco', .9); M.sfx('asco'); }
        M.estallido(it.x, it.y, it.tipo === 'piedra' ? ['a', 'e', 'k', 'w'] : ['g', 'n', 'G', 'f'], 14, 80, 16); M.flota(it.tipo === 'piedra' ? '¡AY!' : '¡PUAJ!', S.px, GY - med.h - 22, 'r', 2);
        if (S.vidas <= 0) { M.sfx('triste'); A.reaccion('triste', 2); M.terminar(); }
      } else {
        S.combo++; S.mejorCombo = Math.max(S.mejorCombo, S.combo);
        const gorda = it.tipo === 'torta', pts = (gorda ? 30 : 10) * mult(); M.puntos += pts;
        M.sfx(gorda ? 'moneda' : 'comer', 1 + Math.min(.3, S.combo * .015));
        if (gorda) { A.reaccion('festejo', .8); M.sfx('festejo'); } else if (!A.reac || A.reac === 'comer') A.reaccion('comer');
        M.estallido(it.x, it.y, gorda ? ['y', 'c', 'w', 'i'] : ['y', 'c', 'o', 'i'], gorda ? 14 : 8, 62, gorda ? 22 : 14); M.flota('+' + pts, it.x, it.y - 10, gorda ? 'i' : (mult() > 1 ? 'c' : 'y'), mult() > 2 || gorda ? 2 : 1);
        if (gorda) { M.flash('#fff1d6', .25); M.sacudir(1, .12); }
        if (S.combo > 0 && S.combo % 5 === 0) { M.anunciar('¡COMBO X' + mult() + '!', 'y'); M.sfx('combo'); M.anillo(S.px, GY - med.h / 2, 'y', 34, .45); A.emote('nota', .8); }
      }
    }
    function mover(dt) {
      const dir = (M.teclas.der ? 1 : 0) - (M.teclas.izq ? 1 : 0); let obj;
      if (M.ptr.abajo && M.estado === 'jugando') obj = Math.max(MX, Math.min(W - MX, S.base + (M.ptr.x - S.drag0) * 1.35));
      else if (dir) obj = S.px + dir * 400 * dt; else obj = S.px;
      const nuevo = S.px + Math.max(-420 * dt, Math.min(420 * dt, (obj - S.px) * .5 * 60 * dt));
      const cl = Math.max(MX, Math.min(W - MX, nuevo)); S.vx = (cl - S.px) / dt; S.px = cl;
      const d = S.vx > 25 ? 1 : S.vx < -25 ? -1 : 0;
      if (d && d !== S.dirAnt) { // giro: anticipación y polvito
        if (S.dirAnt) { A.golpe(.86, 1.1); M.polvo(S.px - d * 6, GY, 2, { col: 'c', col2: 'n', dir: -d, vel: 22 }); }
        S.dirAnt = d;
      }
      if (Math.abs(S.vx) > 20) S.cara = S.vx < 0;
    }
    return {
      S, A,
      bajar(x) { S.base = S.px; S.drag0 = x; },
      actualizar(dt) {
        mover(dt); const dif = Math.min(1, M.t / 100);
        if (S.inv > 0) S.inv -= dt; if (S.vidasSac > 0) S.vidasSac -= dt; if (S.flashV > 0) S.flashV -= dt;
        const corre = Math.abs(S.vx) > 25 && A.reac !== 'mareo';
        A.modo = corre ? 'corre' : 'quieto'; A.ritmo = Math.max(.7, Math.min(1.7, Math.abs(S.vx) / 170)); A.flip = S.cara;
        S.polvoT -= dt; if (S.polvoT <= 0 && Math.abs(S.vx) > 120) { S.polvoT = .1; M.polvo(S.px - Math.sign(S.vx) * med.w * .3, GY, 1, { col: 'c', col2: 'n', dir: -Math.sign(S.vx), vel: 16 }); }
        S.spawn -= dt; if (S.spawn <= 0) { aparece(); S.spawn = M.lerp(1.0, .42, dif) * M.azar(.8, 1.2); if (M.t < 3 && S.activos === 0) S.spawn = .2; }
        // lluvia de comida: de vez en cuando cae una tanda de cosas ricas en fila
        if (M.t > S.rafaga && S.rafagaN === 0) { S.rafagaN = 6; S.tiempoRaf = 0; M.anunciar('¡LLUVIA DE COMIDA!', 'c'); M.sfx('campana'); S.rafaga = M.t + M.azar(20, 28); A.reaccion('susto', .5); }
        if (S.rafagaN > 0) { S.tiempoRaf -= dt; if (S.tiempoRaf <= 0) { aparece(M.elegir(BUENAS), 20 + (6 - S.rafagaN) * 28 + M.azar(-4, 4)); S.rafagaN--; S.tiempoRaf = .16; } }
        // caja de atrapar: el ancho y la altura del JBuddy real (manos y cabeza)
        const cx0 = S.px - MW / 2, cy0 = GY - med.h, cy1 = GY - med.h * .3;
        S.activos = 0;
        for (const it of items) {
          if (!it.on) continue; S.activos++;
          it.t += dt; it.y += it.vy * dt; it.vy += 18 * dt;
          if (it.tipo === 'torta' && Math.random() < dt * 22) M.chispas(it.x + M.azar(-5, 5), it.y + M.azar(-4, 4), ['y', 'w'], 1, { vel: 8, grav: -20, vida: .35, forma: 'cruz' });
          else if (it.tipo === 'podrida' && Math.random() < dt * 8) M.chispas(it.x + M.azar(-4, 4), it.y - 4, ['n', 'g'], 1, { vel: 6, grav: -26, vida: .5 });
          if (it.x + 6 > cx0 && it.x - 6 < cx0 + MW && it.y + 6 > cy0 && it.y - 6 < cy1) {
            if (it.malo && S.inv > 0) { M.chispas(it.x, it.y, 'e', 5, { vel: 40 }); M.sfx('clic'); } else atrapar(it);
            it.on = false; continue;
          }
          if (it.y > GY - 6) {
            if (!it.malo) { S.combo = 0; M.chispas(it.x, GY - 4, ['t', 'T', 'c'], 6, { vel: 38, ang: -1.57, arriba: 30 }); M.flota('...', it.x, GY - 14, 'e'); if (!A.reac) A.emote('gota', .6); } else { M.estallido(it.x, GY - 4, ['a', 'e'], 6, 40, 8); M.polvo(it.x, GY, 2, { col: 'e', col2: 'a' }); }
            it.on = false;
          }
        }
      },
      dibujar(ctx) {
        const px = (S.px - W / 2) / W, k = Math.max(0, Math.min(1, (M.t - 8) / 85)), t = M.reloj;
        ctx.drawImage(dia, 0, 0);
        if (k > 0) { ctx.globalAlpha = k; ctx.drawImage(tarde, 0, 0); ctx.globalAlpha = 1; }
        // sol que baja y se vuelve naranja, con rayos que giran
        const sy = Math.round(54 + k * 92), sx = 138;
        ctx.globalAlpha = .45 + .15 * Math.sin(t * 3); ctx.drawImage(ray[Math.floor(t * 3) & 1], sx - 36, sy - 36); ctx.globalAlpha = 1;
        ctx.drawImage(solD, sx - 22, sy - 22); if (k > 0) { ctx.globalAlpha = k; ctx.drawImage(solT, sx - 22, sy - 22); ctx.globalAlpha = 1; }
        am.dibujar(ctx, px * -20);
        ctx.drawImage(mont, Math.round(-20 - px * 4), 0);
        if (k > 0) { ctx.globalAlpha = k * .35; M.rect(0, 180, W, SUELO - 180, 'm'); ctx.globalAlpha = 1; }
        const lx = Math.round(-15 - px * 8);
        ctx.drawImage(lejos, lx, 0);
        // molino con aspas girando (en el espacio de la colina lejana)
        const mx = lx + molX, my = molY; ctx.drawImage(mol, mx - 7, my);
        M.dibAspas(aspasF, mx, my + 4, t, 1.3);
        ctx.drawImage(medio, Math.round(-15 - px * 13), 0); ctx.drawImage(cerca, Math.round(-15 - px * 18), 0);
        ctx.drawImage(arbol, Math.round(-14 - px * 24), 0);
        ctx.drawImage(suelo, 0, 0);
        // pasto y flores que se mecen
        for (let i = 0; i < W; i += 6) { const sw = Math.round(Math.sin(t * 2.4 + i * .3)); M.rect(i + sw, SUELO - 2, 1, 2, 'n'); M.rect(i + 2 - sw, SUELO - 3, 1, 3, 'f'); }
        for (const f of flores) { const sw = Math.round(Math.sin(t * 2 + f.ph) * 1.4); M.rect(f.x, f.y + 2, 1, 4, 'g'); M.rect(f.x + sw - 1, f.y, 3, 1, f.c); M.rect(f.x + sw, f.y - 1, 1, 3, f.c); M.rect(f.x + sw, f.y, 1, 1, 'y'); }
        // sombras de lo que cae (crecen al acercarse al piso)
        for (const it of items) { if (!it.on) continue; const q = Math.max(0, Math.min(1, it.y / GY)); M.sombraE(it.x, GY, 2 + q * 5, .15 + q * .2); }
        for (const it of items) {
          if (!it.on) continue;
          const sxw = .82 + .18 * Math.cos(it.t * 6 + it.ph), yy = it.y + Math.sin(it.t * 7 + it.ph) * .8;
          if (it.tipo === 'torta') { ctx.globalAlpha = .22 + .1 * Math.sin(t * 9); M.disco(it.x, it.y, 12, 'y'); ctx.globalAlpha = .3; M.disco(it.x, it.y, 9, 'c'); ctx.globalAlpha = 1; }
          M.dibSS(spr(it.tipo), it.x, yy + 8, it.malo ? 1 : sxw, 1);
          if (it.malo && it.y < 56) { const par = Math.floor(t * 8) % 2; M.dib(spr('exclama'), it.x - 2, 2 + par); } // aviso
        }
        // JBuddy (parpadea transparente mientras es invencible)
        if (M.petEnJuego) {
          const x = Math.round(S.px), parp = S.inv > 0 && Math.floor(t * 14) % 2 === 0 && S.vidas > 0;
          A.sombra(ctx, x, GY);
          A.dibujar(ctx, x, GY, parp ? { alpha: .45 } : undefined);
        }
        // un poco de calidez al atardecer + luciérnagas al frente
        if (k > 0) { ctx.globalAlpha = k * .14; ctx.fillStyle = PAL.o; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
        if (k > .55) { ctx.globalAlpha = (k - .55) / .45; am.dibujar(ctx, px * -10, 'frente'); ctx.globalAlpha = 1; }
        if (S.flashV > 0) { ctx.globalAlpha = S.flashV * 1.2; ctx.strokeStyle = PAL.r; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4); ctx.globalAlpha = 1; }
        // HUD
        if (!M.conHud) return;
        M.hudPuntos();
        const sac = S.vidasSac > 0 ? Math.round(Math.sin(S.vidasSac * 60) * 2) : 0;
        M.panel(3 + sac, 26, 39, 13); M.corazones(S.vidas, 3, 6 + sac, 28);
        if (S.combo >= 2) { M.hudChip(45, 26, spr('estrellita'), 'COMBO ' + S.combo + (mult() > 1 ? ' X' + mult() : ''), mult() > 2 ? 'o' : 'y'); const p = S.combo >= 15 ? 1 : (S.combo % 5) / 5; M.barra(45, 40, 60, 4, p, mult() > 2 ? 'r' : 'o'); }
        if (M.t < 6 && M.estado === 'jugando') {
          const a = Math.round(Math.sin(t * 5) * 5); M.texto('<', S.px - MW / 2 - 12 - a, GY - med.h / 2 - 4, { color: 'w', borde: 'k' }); M.texto('>', S.px + MW / 2 + 7 + a, GY - med.h / 2 - 4, { color: 'w', borde: 'k' });
          M.texto('¡ARRASTRÁ PARA MOVERTE!', W / 2, 250, { alinear: 'centro', color: 'c', borde: 'k' });
        }
      },
    };
  },
});
