// «Tren de galletitas»: deslizá para girar. Tu JBuddy lidera una fila de galletitas que crece; no choques con las paredes ni con tu propio tren. La leche te frena el tiempo.
import { ejecutar, W, H, spr, icono, mezcla, lienzo, contorno, PAL } from './motor.js';

const C = 16, COLS = 11, ROWS = 21, X0 = 2, Y0 = 40;
const DIRS = { izq: [-1, 0], der: [1, 0], arr: [0, -1], abajo: [0, 1] };

function fondo() {
  const c = lienzo(W, H), x = c.getContext('2d');
  x.fillStyle = PAL.D; x.fillRect(0, 0, W, H); x.fillStyle = PAL.d; for (let j = 0; j < H; j += 7) { x.fillRect(0, j, W, 1); for (let i = (j * 13) % 40; i < W; i += 47) x.fillRect(i, j, 9, 1); }
  x.fillStyle = PAL.k; x.fillRect(X0 - 2, Y0 - 2, COLS * C + 4, ROWS * C + 4);
  x.fillStyle = PAL.T; x.fillRect(X0 - 1, Y0 - 1, COLS * C + 2, ROWS * C + 2);
  const a = mezcla('c', 'i', .55), b = mezcla('c', 'i', .15);
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(X0 + i * C, Y0 + j * C, C, C); if ((i + j) % 2) { x.fillStyle = mezcla(a, '#ffffff', .25); x.fillRect(X0 + i * C + 2, Y0 + j * C + 2, 2, 1); } }
  return c;
}
const galletas = [
  () => icono(16, 16, (g) => { g.bola(8, 8, 6, 't', 'T', 'c'); g.r(6, 5, 2, 2, 'D'); g.r(10, 7, 2, 2, 'D'); g.r(5, 9, 2, 2, 'D'); g.r(9, 11, 2, 2, 'D'); }),
  () => icono(16, 16, (g) => { g.bola(8, 8, 6, 'i', 'r', 'w'); for (const [x, y, c] of [[5, 6, 'y'], [9, 5, 'b'], [10, 9, 'w'], [6, 10, 'y'], [8, 8, 'f']]) g.r(x, y, 2, 1, c); }),
  () => icono(16, 16, (g) => { g.bola(8, 8, 6, 'y', 'Y', 'c'); g.p(5, 6, 'O'); g.p(10, 6, 'O'); g.p(8, 9, 'O'); g.p(5, 10, 'O'); g.p(11, 10, 'O'); g.r(6, 4, 4, 1, 'o'); }),
  () => icono(16, 16, (g) => { g.bola(8, 8, 6, 'l', 'b', 'w'); g.r(5, 6, 6, 1, 'w'); g.r(4, 9, 8, 1, 'w'); g.r(6, 11, 4, 1, 'w'); g.p(8, 3, 'r'); }),
].map((f) => f());

export const jugar = (args) => ejecutar(args, {
  id: 'galletitas', titulo: 'Tren de galletitas',
  ayuda: ['Deslizá el dedo para girar a tu JBuddy.', 'Juntá galletitas para alargar el tren. ¡La leche te frena el tiempo!'],
  plata: (p) => p / 9,
  crear(M) {
    const bg = fondo(), leche = spr('leche'), gal = spr('galleta');
    const S = { cuerpo: [{ x: 5, y: 10 }, { x: 4, y: 10 }, { x: 3, y: 10 }], prev: null, dir: [1, 0], cola: [], crece: 0, t: 0, paso: .22, comidas: 0, galleta: null, leche: null, lecheT: 12, lento: 0, muerto: 0, empezo: false, giro: 0 };
    S.prev = S.cuerpo.map((c) => ({ ...c }));
    const ocupada = (x, y) => S.cuerpo.some((c) => c.x === x && c.y === y) || (S.galleta && S.galleta.x === x && S.galleta.y === y) || (S.leche && S.leche.x === x && S.leche.y === y);
    function libre() { for (let n = 0; n < 200; n++) { const x = M.entero(0, COLS - 1), y = M.entero(0, ROWS - 1); if (!ocupada(x, y)) return { x, y }; } return { x: 0, y: 0 }; }
    S.galleta = { x: 8, y: 10, ph: 0 };
    const centro = (c) => [X0 + c.x * C + C / 2, Y0 + c.y * C + C / 2];
    function girar(d) {
      const v = DIRS[d]; if (!v) return;
      const ult = S.cola.length ? S.cola[S.cola.length - 1] : S.dir; if (ult[0] === v[0] && ult[1] === v[1]) return; if (ult[0] === -v[0] && ult[1] === -v[1]) return;
      if (S.cola.length < 2) { S.cola.push(v); S.giro = .12; M.sfx('tic'); }
    }
    function morir(motivo) {
      S.muerto = .01; M.sfx('golpe'); M.sfx('error'); M.sacudir(4, .4);
      const [cx, cy] = centro(S.cuerpo[0]); M.chispas(cx, cy, ['t', 'T', 'D', 'c'], 18, { vel: 90 });
    }
    function paso() {
      if (S.cola.length) S.dir = S.cola.shift();
      const h = S.cuerpo[0], nx = h.x + S.dir[0], ny = h.y + S.dir[1];
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) { morir('pared'); return; }
      const lim = S.crece > 0 ? S.cuerpo.length : S.cuerpo.length - 1;
      for (let i = 0; i < lim; i++) if (S.cuerpo[i].x === nx && S.cuerpo[i].y === ny) { morir('cuerpo'); return; }
      S.prev = S.cuerpo.map((c) => ({ ...c }));
      S.cuerpo.unshift({ x: nx, y: ny }); if (S.crece > 0) S.crece--; else S.cuerpo.pop();
      const [cx, cy] = centro(S.cuerpo[0]);
      if (S.galleta && nx === S.galleta.x && ny === S.galleta.y) {
        S.crece++; S.comidas++; const pts = 10 + Math.floor(S.cuerpo.length / 8) * 2; M.puntos += pts; M.sfx('comer'); M.flota('+' + pts, cx, cy - 10, 'y');
        M.chispas(cx, cy, ['t', 'T', 'c', 'y'], 8, { vel: 60 }); S.galleta = libre(); S.paso = Math.max(.095, .21 - S.comidas * .0035);
        if (!S.leche && S.comidas >= 4 && S.lecheT <= 0) { S.leche = { ...libre(), vida: 7 }; S.lecheT = M.azar(10, 18); }
      } else if (S.leche && nx === S.leche.x && ny === S.leche.y) {
        S.leche = null; S.lento = 6; M.puntos += 50; M.sfx('ganar'); M.flota('¡LECHE! +50', cx, cy - 10, 'l'); M.chispas(cx, cy, ['w', 'l', 's'], 14, { vel: 80 });
      }
    }
    return {
      S,
      deslizar(d) { girar(d); },
      tecla(k, on) { if (on) girar(k); },
      actualizar(dt) {
        if (S.muerto) { S.muerto += dt; if (S.muerto > .7) M.terminar(); return; }
        if (S.giro > 0) S.giro -= dt;
        if (S.lento > 0) S.lento -= dt;
        S.lecheT -= dt; if (S.leche) { S.leche.vida -= dt; if (S.leche.vida <= 0) S.leche = null; }
        const st = S.paso * (S.lento > 0 ? 1.7 : 1);
        S.t += dt; while (S.t >= st && !S.muerto) { S.t -= st; paso(); }
      },
      dibujar(ctx) {
        ctx.drawImage(bg, 0, 0);
        const st = S.paso * (S.lento > 0 ? 1.7 : 1), p = S.muerto ? 1 : Math.min(1, S.t / st);
        if (S.galleta) { const [cx, cy] = centro(S.galleta), b = Math.round(Math.sin(M.reloj * 5) * 1.2); ctx.fillStyle = 'rgba(42,31,61,.22)'; ctx.fillRect(cx - 5, cy + 6, 10, 2); M.dibC(gal, cx, cy + b - 1); if (Math.floor(M.reloj * 3) % 3 === 0) M.rect(cx + 5, cy - 7, 1, 1, 'w'); }
        if (S.leche) { const [cx, cy] = centro(S.leche); if (S.leche.vida > 2 || Math.floor(M.reloj * 8) % 2) { ctx.fillStyle = 'rgba(42,31,61,.22)'; ctx.fillRect(cx - 5, cy + 6, 10, 2); M.dibC(leche, cx, cy - 1 + Math.round(Math.sin(M.reloj * 6) * 1.5)); } }
        // tren: de la cola a la cabeza
        const n = S.cuerpo.length;
        for (let i = n - 1; i >= 1; i--) {
          const a = S.prev[Math.min(i, S.prev.length - 1)], b = S.cuerpo[i], x = M.lerp(a.x, b.x, p), y = M.lerp(a.y, b.y, p);
          const cx = X0 + x * C + C / 2, cy = Y0 + y * C + C / 2 + Math.round(Math.sin(M.reloj * 9 - i * .9) * 1);
          ctx.fillStyle = 'rgba(42,31,61,.2)'; ctx.fillRect(Math.round(cx - 5), Math.round(cy + 6), 10, 2);
          M.dibC(galletas[(n - i) % 4], Math.round(cx), Math.round(cy - 1));
        }
        const a = S.prev[0], b = S.cuerpo[0], x = M.lerp(a.x, b.x, p), y = M.lerp(a.y, b.y, p), cx = X0 + x * C + C / 2, cy = Y0 + y * C + C / 2;
        const flip = S.dir[0] < 0, anim = S.muerto ? 'cae' : 'corre';
        ctx.fillStyle = 'rgba(42,31,61,.25)'; ctx.fillRect(Math.round(cx - 6), Math.round(cy + 6), 12, 2);
        M.pet.dibujar(ctx, M.pet.f(anim, M.reloj), cx, cy + 11, flip, .75);
        // HUD
        M.placa(3, 4, 80, 30); M.texto(M.puntos, 7, 8, { esc: 2, color: 'w' });
        M.dibC(gal, 11, 29, 1, false, 1); M.texto('X' + S.comidas, 21, 26, { color: 'y' });
        if (S.lento > 0) { M.placa(88, 4, 56, 14); M.dibC(leche, 96, 11); M.rect(104, 8, Math.round(36 * S.lento / 6), 6, 'l'); M.rect(104, 8, Math.round(36 * S.lento / 6), 1, 'w'); }
        if (!S.empezo && M.t < .01) { /* hint */ }
        if (M.t < 5 && M.estado === 'jugando') M.texto('DESLIZÁ PARA GIRAR', W / 2, 372, { alinear: 'centro', color: 'c' });
      },
    };
  },
});
