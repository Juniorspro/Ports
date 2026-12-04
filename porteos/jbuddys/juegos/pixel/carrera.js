// «Carrera de vereda»: corredor infinito por una vereda de ciudad. Tocá = saltar (mantené = más alto), deslizá hacia abajo = agacharse.
import { ejecutar, W, H, spr, icono, mezcla, lienzo, PAL } from './motor.js';

const GY = 292, PX = 46, ASFALTO = mezcla('p', 'k', .35);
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
      const dx = px + 5 + Math.floor(r() * (w - 28)); R(x, 'k', dx, 268 - 24, 16, 24); R(x, 'D', dx + 1, 268 - 23, 14, 23); R(x, 'y', dx + 11, 268 - 12, 2, 2); R(xl, 'y', dx + 3, 268 - 21, 10, 14); R(xl, 'o', dx + 3, 268 - 21, 10, 2);
      const tc = toldos[n % toldos.length];
      for (let k = 0; k < w; k += 4) { R(x, k % 8 ? 'w' : tc, px + k, top + 30, Math.min(4, w - k), 7); }
      R(x, 'k', px, top + 37, w, 1); R(xl, ['r', 'i', 's', 'n'][n & 3], px + 4, top + 39, w - 8, 1); R(xl, ['r', 'i', 's', 'n'][n & 3], px + 2, top + 29, w - 4, 1);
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

export const jugar = (args) => ejecutar(args, {
  id: 'carrera', titulo: 'Carrera de vereda',
  ayuda: ['Tocá para saltar: mantené para saltar más alto.', 'Deslizá hacia abajo para agacharte. ¡Juntá monedas!'],
  plata: (p) => p / 25,
  crear(M) {
    const skyD = cielo(mezcla('s', 'l', .1), mezcla('i', 'c', .55)), skyO = cielo(mezcla('B', 'm', .5), mezcla('o', 'y', .55)), skyN = cielo(mezcla('k', 'p', .35), mezcla('p', 'm', .45));
    const capas = [{ ...lejos(), f: .06, o: 0 }, { ...medio(), f: .16, o: 0 }, { ...cerca(), f: .42, o: 0 }], capaProps = { ...props(), f: 1, o: 0 };
    const sol = astro('y', 'c', mezcla('y', 'l', .5), 13), luna_ = luna(), blimp = dirigible();
    const cfgEstr = { tipo: 'estrellas', n: 46, rect: [0, 4, W, 190], col: ['w', 'l', 'y'], alpha: 0 }, cfgLluvia = { tipo: 'lluvia', n: 40, col: 'l', alpha: 0 }, cfgFugaz = { tipo: 'fugaz', n: 1, rect: [0, 10, W, 120], col: 'w', alpha: 0 };
    const am = M.ambiente([cfgEstr, cfgFugaz, { tipo: 'nubes', n: 4, y: [14, 120], vel: [3, 7], w: [22, 40], par: .1, alpha: .92 }, { tipo: 'pajaros', n: 3, y: [30, 150], vel: [26, 40], col: 'k', pausa: 4 }]);
    const amLluvia = M.ambiente([cfgLluvia]);
    const lin = Array.from({ length: 9 }, (_, i) => ({ x: (i * 53) % W, y: 30 + (i * 37) % 230, l: 14 + (i * 11) % 18 }));
    const campo = { ocaso: 0, noche: 0, lluvia: 0 };
    const cono_ = cono(), caja_ = caja(), cajas_ = cajas(), charco_ = charco(), pj = [pajaro(0), pajaro(1)];
    const autos = ['r', 'b', 'y', 'f'].map(auto);
    const S = { y: GY, vy: 0, suelo: true, aguanta: false, pend: -1, saltoT: -1, agach: 0, v: 90, dist: 0, prox: 120, obs: [], monedas: [], muerto: 0, nmon: 0, off: 0, coy: 0, buf: 0, cochesT: 2, coches: [], px: PX, rot: 0 };

    function saltar() { // salto real
      S.vy = -315; S.suelo = false; S.aguanta = true; S.saltoT = M.t; S.agach = 0; M.sfx('salto'); M.pet.golpe(.74, 1.3); M.anillo(PX, GY, 'e', 12, .25); M.chispas(PX, GY, ['e', 'w', 'a'], 7, { vel: 34, ang: -1.57, abre: 2.4, grav: 60 });
    }
    function presionar() {
      if (S.muerto) return;
      if (S.suelo || S.coy > 0) S.pend = .04; else S.buf = .12;
      S.aguanta = true;
    }
    function soltarSalto() { S.aguanta = false; if (S.pend >= 0 && S.suelo) { /* tap muy corto antes del despegue: salto corto */ } if (!S.suelo && S.vy < -130) S.vy = -130; }
    function agacharse() {
      if (S.muerto) return;
      S.pend = -1; S.buf = 0;
      if (S.suelo) { S.agach = .6; } else { S.vy = Math.max(S.vy, 520); S.agach = .6; }
    }
    function patron() {
      const x0 = W + 24, v = S.v; let ancho = 20;
      const c = (X, tipo) => { const dim = { cono: [14, 18], caja: [18, 18], cajas: [18, 36], charco: [32, 6] }[tipo]; S.obs.push({ x: X, tipo, w: dim[0], h: dim[1] }); };
      const arco = (X, n, alto) => { for (let i = 0; i < n; i++) S.monedas.push({ x: X + i * 11, y: GY - 12 - Math.sin(Math.PI * (i + .5) / n) * alto, t: Math.random() }); };
      const hilo = (X, n) => { for (let i = 0; i < n; i++) S.monedas.push({ x: X + i * 12, y: GY - 12, t: Math.random() }); };
      const dif = Math.min(1, S.dist / 3500), r = Math.random(), op = r < .16 ? 0 : r < .32 ? 1 : r < .44 ? 2 : r < .6 ? 3 : r < .74 ? 4 : r < .85 ? 5 : r < .93 ? 6 : 7;
      if (S.dist < 150) { c(x0, 'cono'); return 20; }
      switch (op) {
        case 0: c(x0, 'cono'); arco(x0 - 14, 4, 34); ancho = 40; break;
        case 1: c(x0, 'caja'); arco(x0 - 16, 4, 40); ancho = 44; break;
        case 2: c(x0, 'cajas'); arco(x0 - 20, 5, 62); ancho = 56; break;
        case 3: c(x0, 'charco'); arco(x0 - 6, 4, 34); ancho = 44; break;
        case 4: S.obs.push({ x: x0, tipo: 'pajaro', w: 16, h: 12, y: GY - 24 }); hilo(x0 + 24, 3); ancho = 36; break;
        case 5: c(x0, 'cono'); c(x0 + 26, 'cono'); arco(x0 - 8, 5, 44); ancho = 64; break;
        case 6: c(x0, 'caja'); c(x0 + 40 + dif * 8, 'cono'); ancho = 64; break;
        default: hilo(x0, 5); ancho = 56; break;
      }
      return ancho;
    }
    function morir(causa) {
      S.muerto = .01; M.sfx(causa === 'charco' ? 'splash' : 'golpe'); M.sfx('error'); M.sacudir(4, .4);
      M.chispas(PX, S.y - 14, causa === 'charco' ? ['s', 'l', 'w'] : ['y', 'o', 'e', 'w'], 16, { vel: 90, arriba: 30 });
      S.vy = -200; S.suelo = false;
    }
    return {
      S,
      bajar() { presionar(); },
      soltar() { soltarSalto(); },
      deslizar(d) { if (d === 'abajo') agacharse(); },
      tecla(k, on) { if (k === 'arr' || k === 'accion') { if (on) presionar(); else soltarSalto(); } else if (k === 'abajo' && on) agacharse(); },
      actualizar(dt) {
        if (S.muerto) {
          S.muerto += dt; S.vy += 1100 * dt; S.y = Math.min(GY, S.y + S.vy * dt); if (S.y >= GY) { S.y = GY; S.vy = 0; S.suelo = true; }
          S.v = Math.max(0, S.v - 220 * dt); S.rot += dt; for (const o of S.obs) o.x -= S.v * dt; for (const m of S.monedas) m.x -= S.v * dt;
          for (const l of capas) l.o += S.v * l.f * dt; S.off += S.v * dt;
          if (S.muerto > .75) M.terminar(); return;
        }
        S.v = Math.min(215, 92 + M.t * 2.3); const v = S.v; S.dist += v * dt; S.off += v * dt;
        for (const l of capas) l.o += v * l.f * dt;
        // entrada diferida (para poder distinguir el salto del gesto de agacharse)
        if (S.pend >= 0) { S.pend -= dt; if (S.pend <= 0) { S.pend = -1; if (S.suelo || S.coy > 0) saltar(); else S.buf = .12; } }
        if (M.teclas.abajo) S.agach = Math.max(S.agach, .1);
        if (S.agach > 0) S.agach -= dt;
        // física
        if (!S.suelo) {
          S.vy += (S.aguanta && S.vy < 0 ? 720 : 1080) * dt; S.y += S.vy * dt;
          if (S.y >= GY) { S.y = GY; S.vy = 0; S.suelo = true; M.pet.golpe(1.32, .66); M.sfx('rebote'); M.chispas(PX, GY, ['e', 'w', 'a'], 7, { vel: 40, ang: -1.57, abre: 2.4, grav: 60 }); if (S.buf > 0 && S.aguanta) { saltar(); } }
        } else S.coy = 0;
        if (S.buf > 0) S.buf -= dt;
        // generar
        if (S.dist >= S.prox) { const a = patron(); S.prox = S.dist + a + Math.max(150, v * 1.0) + M.azar(0, 70); }
        // caja del JBuddy
        const alto = S.agach > 0 && S.suelo ? 13 : 26, caja = { x: PX - 6, y: S.y - alto, w: 12, h: alto };
        for (let i = S.obs.length - 1; i >= 0; i--) {
          const o = S.obs[i]; o.x -= v * dt; if (o.x < -60) { S.obs.splice(i, 1); continue; }
          const oy = o.tipo === 'pajaro' ? o.y - o.h / 2 : GY - o.h, inset = o.tipo === 'pajaro' ? 3 : 3;
          if (M.choca(caja, { x: o.x - o.w / 2 + inset, y: oy + (o.tipo === 'charco' ? 0 : inset), w: o.w - inset * 2, h: o.h - (o.tipo === 'charco' ? 0 : inset) })) { morir(o.tipo); return; }
        }
        for (let i = S.monedas.length - 1; i >= 0; i--) {
          const m = S.monedas[i]; m.x -= v * dt; if (m.x < -10) { S.monedas.splice(i, 1); continue; }
          if (Math.abs(m.x - PX) < 11 && Math.abs(m.y - (S.y - 13)) < 17) { S.monedas.splice(i, 1); S.nmon++; M.sfx('moneda'); M.chispas(m.x, m.y, ['y', 'c'], 6, { vel: 50 }); M.flota('+10', m.x, m.y - 6, 'y'); }
        }
        M.puntos = Math.floor(S.dist / 12) + S.nmon * 10;
        S.polvoT = (S.polvoT || 0) - dt; if (S.suelo && S.polvoT <= 0) { S.polvoT = .09; M.chispas(PX - 4, GY, ['e', 'a', 'w'], 1, { vel: 20, ang: 3.4, abre: .8, grav: -8, vida: .35 }); }
        for (const l of lin) { l.x -= v * 2.4 * dt; if (l.x < -30) { l.x = W + M.azar(0, 40); l.y = M.azar(20, 262); } }
        if (v > 160 && !S.avisoVel) { S.avisoVel = 1; M.anunciar('¡MÁS RÁPIDO!', 'o'); M.sfx('alerta'); }
                S.cochesT -= dt; if (S.cochesT <= 0) { S.cochesT = M.azar(2.2, 5); const k = M.entero(0, 3); S.coches.push({ x: W + 10, y: M.elegir([318, 330, 356, 368]), k, v: M.azar(60, 120) }); }
        for (let i = S.coches.length - 1; i >= 0; i--) { const c = S.coches[i]; c.x -= (v + c.v) * dt; if (c.x < -50) S.coches.splice(i, 1); }
      },
      dibujar(ctx) {
        const t = M.reloj, ph = ((S.dist / 3600 + .02) % 1);
        const bump = (c, w) => Math.max(0, 1 - Math.abs(ph - c) / w), sm = (a, b2, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b2 - a))); return q * q * (3 - 2 * q); };
        const noche = ph < .5 ? sm(.36, .46, ph) : 1 - sm(.74, .9, ph), ocaso = Math.max(bump(.34, .11), .7 * bump(.93, .06)) * (1 - noche * .8);
        campo.noche = noche; campo.ocaso = ocaso;
        const lluv = Math.max(0, Math.min(1, (Math.sin(S.dist / 1500 + 1.2) - .6) * 4)); cfgLluvia.alpha = lluv * .7;
        ctx.drawImage(skyD, 0, 0);
        if (ocaso > .01) { ctx.globalAlpha = ocaso; ctx.drawImage(skyO, 0, 0); ctx.globalAlpha = 1; }
        if (noche > .01) { ctx.globalAlpha = noche; ctx.drawImage(skyN, 0, 0); ctx.globalAlpha = 1; }
        // sol que baja detrás de la ciudad y luna que sube
        const sd = sm(.16, .44, ph), sy = Math.round(110 + sd * 150);
        if (noche < .98 && ph < .6) { ctx.globalAlpha = 1 - noche; ctx.drawImage(sol, 128 - sol.width / 2, sy - sol.height / 2); ctx.globalAlpha = 1; }
        if (noche > .02) { const my = Math.round(250 - 180 * sm(.36, .62, ph) + 90 * sm(.74, .95, ph)); ctx.globalAlpha = noche; ctx.drawImage(luna_, 44 + Math.round(Math.sin(ph * 6) * 6) - 17, my - 17); ctx.globalAlpha = 1; }
        cfgEstr.alpha = noche * .95; cfgFugaz.alpha = noche;
        am.dibujar(ctx, 0);
        // dirigible que cruza
        const bx = Math.round(W + 60 - ((t * 7) % 360)); if (bx > -50 && bx < W + 10) { ctx.globalAlpha = .95; M.dib(blimp, bx, Math.round(48 + Math.sin(t * .8) * 3)); ctx.globalAlpha = 1; M.rect(bx + 43 + (Math.floor(t * 20) & 1), 49 + 8, 1, 3, 'e'); }
        capas.forEach((l, i) => { M.capaH(l.c, l.o); if (i === 2) M.rect(0, 268, W, 3, 'k'); });
        // vereda
        M.rect(0, 268, W, 34, 'e'); M.rect(0, 268, W, 2, 'w'); M.rect(0, 271, W, 1, 'a');
        const off = Math.floor(S.off) % 30; for (let x = -off; x < W; x += 30) { M.rect(x, 272, 1, 28, 'a'); M.rect(x + 1, 272, 1, 28, 'w'); }
        M.rect(0, 286, W, 1, 'a');
        M.rect(0, 300, W, 3, 'a'); M.rect(0, 300, W, 1, 'w'); M.rect(0, 303, W, 3, 'm');
        // calle
        M.rect(0, 306, W, H - 306, 'p'); for (let y = 306; y < H; y += 4) M.rect(0, y, W, 1, ASFALTO);
        const d = Math.floor(S.off * 1.0) % 40; for (let x = -d; x < W; x += 40) M.rect(x, 346, 22, 3, 'y');
        M.rect(0, 382, W, 8, 'k');
        // props de vereda (farola, árbol, banco) a la misma velocidad que el suelo
        M.capaH(capaProps.c, S.off);
        for (const c of S.coches) M.dib(autos[c.k], c.x - 19, c.y - 8);
        // tinte del momento del día sobre todo el escenario
        if (ocaso > .01) { ctx.globalAlpha = ocaso * .16; ctx.fillStyle = PAL.o; ctx.fillRect(0, 0, W, H); }
        if (noche > .01) { ctx.globalAlpha = noche * .46; ctx.fillStyle = PAL.p; ctx.fillRect(0, 0, W, H); }
        if (lluv > .02) { ctx.globalAlpha = lluv * .16; ctx.fillStyle = PAL.p; ctx.fillRect(0, 0, W, H); }
        ctx.globalAlpha = 1;
        // luces de ventanas, carteles, farolas y faros (de noche)
        if (noche > .02) {
          ctx.globalAlpha = noche * (.9 + .1 * Math.sin(t * 9));
          capas[1].l && M.capaH(capas[1].l, capas[1].o); capas[2].l && M.capaH(capas[2].l, capas[2].o); M.capaH(capaProps.l, S.off);
          ctx.globalAlpha = 1;
          const po = Math.floor(S.off) % 300;
          for (let k = 0; k < 3; k++) {
            const lx = 60 - po + k * 300; if (lx < -40 || lx > W + 40) continue;
            ctx.globalAlpha = noche * .16; for (let j = 0; j < 58; j += 1) ctx.fillRect(Math.round(lx - j * .45 - 2), 228 + j, Math.round(j * .9 + 5), 1);
            ctx.fillStyle = PAL.y; ctx.globalAlpha = noche * .3; M.disco(lx, 226, 11, 'y'); ctx.globalAlpha = noche * .5; M.disco(lx, 226, 6, 'c'); ctx.globalAlpha = 1;
          }
          for (const c of S.coches) { ctx.globalAlpha = noche * .35; M.rect(c.x - 19 - 26, c.y - 5, 26, 6, 'y'); ctx.globalAlpha = noche * .55; M.rect(c.x - 19 - 12, c.y - 4, 12, 4, 'c'); ctx.globalAlpha = 1; }
        }
        if (lluv > .02) amLluvia.dibujar(ctx, 0);
        // líneas de velocidad
        if (S.v > 120) { ctx.globalAlpha = Math.min(.5, (S.v - 120) / 160); ctx.fillStyle = PAL.w; for (const l of lin) ctx.fillRect(Math.round(l.x), Math.round(l.y), l.l, 1); ctx.globalAlpha = 1; }
        // obstáculos
        for (const o of S.obs) {
          if (o.tipo === 'cono') M.dib(cono_, o.x - 7, GY - 18 + 0);
          else if (o.tipo === 'caja') M.dib(caja_, o.x - 9, GY - 18);
          else if (o.tipo === 'cajas') M.dib(cajas_, o.x - 9, GY - 36);
          else if (o.tipo === 'charco') { M.dib(charco_, o.x - 16, GY - 4); if (Math.floor(t * 3) % 2) M.rect(o.x - 6 + Math.floor(t * 9) % 10, GY - 2, 2, 1, 'w'); }
          else M.dib(pj[Math.floor(M.reloj * 8) & 1], o.x - 8, o.y - 8 - Math.sin(M.reloj * 8) * 1);
          if (o.tipo !== 'pajaro' && o.tipo !== 'charco') { ctx.fillStyle = 'rgba(42,31,61,.25)'; ctx.fillRect(Math.round(o.x - o.w / 2), GY, o.w, 2); }
        }
        for (const m of S.monedas) { ctx.globalAlpha = .25 * (.6 + .4 * Math.sin(t * 8 + m.t * 6)); M.disco(m.x, m.y, 8, 'y'); ctx.globalAlpha = 1; M.moneda(m.x, m.y, M.reloj + m.t); }
        // JBuddy
        const alto = S.y - GY; M.sombra(PX, GY - 1, Math.max(6, 18 + alto / 6));
        let anim = !S.suelo ? (S.vy < 0 ? 'salta' : 'cae') : 'corre';
        if (S.muerto) anim = 'cae';
        const agach = S.agach > 0 && S.suelo && !S.muerto;
        M.pet.dibujar(ctx, M.pet.f(anim, M.reloj * (S.v / 140)), PX, S.y, false, 1, 1, agach ? 1.18 : 1, agach ? .62 : 1);
        // HUD
        M.panel(3, 4, 74, 30); M.puntaje(7, 8, 2);
        M.moneda(11, 27, M.reloj); M.texto('X' + S.nmon, 19, 24, { color: 'y' });
        if (M.t < 5 && M.estado === 'jugando') { M.panel(14, 214, W - 28, 28, .7); M.texto('TOCÁ: SALTAR', W / 2, 219, { alinear: 'centro', color: 'c' }); M.texto('DESLIZÁ ABAJO: AGACHARSE', W / 2, 230, { alinear: 'centro', color: 'c' }); }
      },
    };
  },
});
