// Adornos compartidos de los minijuegos pixel: nubes, pájaros, hojas, luciérnagas, mariposas, lluvia, brillos de agua,
// estrellas, viñeta, transición de bloques y dibujos de estrellitas/coronas. Todo con pools fijos (cero objetos por cuadro)
// y sprites pre-renderizados. El motor lo expone dentro de M (M.ambiente, M.estrellaPx, M.viñeta, ...).

const rngDe = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function crearAdorno(M, { PAL, mezcla, lienzo, W, H }) {
  const col = (c) => PAL[c] || c;

  // ───────── nubes con volumen (luz arriba, sombra abajo) ─────────
  function nubeSprite(w, tono, semilla = 1) {
    const r = rngDe(semilla * 977 + w), h = Math.round(w * .46), c = lienzo(w, h), x = c.getContext('2d');
    const [luz, medio, sombra] = tono || ['#ffffff', PAL.l, mezcla('l', 's', .55)];
    const bultos = [[.26, .62, .22, .3], [.48, .4, .26, .4], [.74, .56, .22, .34], [.5, .68, .4, .26]];
    for (const b of bultos) { b[0] += (r() - .5) * .06; b[1] += (r() - .5) * .06; }
    const disco = (cx, cy, rx, ry, k) => {
      x.fillStyle = k;
      for (let j = Math.floor(cy - ry); j <= cy + ry; j++) {
        const t = 1 - ((j + .5 - cy) / ry) ** 2; if (t <= 0) continue; const dx = rx * Math.sqrt(t);
        x.fillRect(Math.round(cx - dx), j, Math.max(1, Math.round(2 * dx)), 1);
      }
    };
    for (const [bx, by, rx, ry] of bultos) disco(w * bx, h * by + 1, w * rx, h * ry, col(sombra));
    for (const [bx, by, rx, ry] of bultos) disco(w * bx, h * by, w * rx, h * ry, col(medio));
    for (const [bx, by, rx, ry] of bultos) disco(w * bx - 1, h * by - 1.4, w * rx * .8, h * ry * .72, col(luz));
    x.clearRect(0, h - 1, w, 1); x.fillStyle = col(sombra); x.fillRect(Math.round(w * .12), h - 2, Math.round(w * .76), 1);
    return c;
  }

  // ───────── viñeta (esquinas oscuras con trama) ─────────
  let _vig = null;
  function vineta() {
    if (_vig) return _vig;
    const c = lienzo(W, H), x = c.getContext('2d'), M4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    x.fillStyle = PAL.k;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const dx = (i - W / 2) / (W / 2), dy = (j - H / 2) / (H / 2), d = Math.max(0, Math.sqrt(dx * dx * .8 + dy * dy * .75) - .82) * 2.6;
      if (d * 16 > M4[(j & 3) * 4 + (i & 3)] + 2 && d > .1) x.fillRect(i, j, 1, 1);
    }
    return (_vig = c);
  }

  // ───────── ambiente: sistemas de motas animadas, pools fijos ─────────
  // cfg: [{ tipo, n, ... }]; devuelve { actualizar(dt), dibujar(ctx, ox) }
  function ambiente(cfg) {
    const sist = cfg.map((s, k) => {
      const r = rngDe(131 + k * 7), n = s.n || 8, lista = [];
      for (let i = 0; i < n; i++) lista.push({ x: 0, y: 0, vx: 0, vy: 0, t: r() * 10, ph: r() * 6.283, s: 0, c: 0, v: 0, on: false, k: 0 });
      const o = { s, lista, r, spr: null, acum: 0, rect: s.rect || [0, 0, W, H], ca: (Array.isArray(s.col) ? s.col : [s.col || 'w']).map(col) };
      if (s.tipo === 'nubes') {
        o.spr = [0, 1, 2, 3].map((q) => nubeSprite(Math.round((s.w ? s.w[0] + (s.w[1] - s.w[0]) * q / 3 : 20 + q * 10)), s.tono, q + 1));
      }
      reiniciar(o, true);
      return o;
    });
    function reiniciar(o, inicial) {
      const s = o.s, [rx, ry, rw, rh] = o.rect;
      for (const m of o.lista) {
        const r = o.r; m.on = true; m.t = r() * 10;
        if (s.tipo === 'nubes') { m.k = Math.floor(r() * 4); m.x = r() * (W + 60) - 30; m.y = s.y[0] + r() * (s.y[1] - s.y[0]); m.v = s.vel[0] + r() * (s.vel[1] - s.vel[0]); }
        else if (s.tipo === 'pajaros') { m.on = false; m.acum = 0; m.t = r() * 6; }
        else if (s.tipo === 'hojas' || s.tipo === 'copos' || s.tipo === 'lluvia') { m.x = rx + r() * rw; m.y = ry + r() * rh; m.v = .6 + r() * .8; m.c = Math.floor(r() * 8); }
        else if (s.tipo === 'brillos') { m.x = rx + r() * rw; m.y = ry + r() * rh; m.t = r() * 3; m.v = 1.2 + r() * 1.6; }
        else if (s.tipo === 'estrellas') { m.x = Math.floor(rx + r() * rw); m.y = Math.floor(ry + r() * rh); m.v = 1 + r() * 3; m.c = r() < .2 ? 1 : 0; }
        else if (s.tipo === 'fugaz') { m.on = false; m.t = 2 + r() * 5; }
        else { m.x = rx + r() * rw; m.y = ry + r() * rh; m.v = .7 + r() * .6; m.c = Math.floor(r() * 6); }
      }
    }
    function act(dt) {
      for (const o of sist) {
        const s = o.s, r = o.r, rect = o.rect, rx = rect[0], ry = rect[1], rw = rect[2], rh = rect[3], viento = s.viento || 0;
        for (const m of o.lista) {
          m.t += dt;
          switch (s.tipo) {
            case 'nubes': m.x -= m.v * dt; if (m.x < -50) { m.x = W + 10 + r() * 30; m.y = s.y[0] + r() * (s.y[1] - s.y[0]); m.k = Math.floor(r() * 4); } break;
            case 'pajaros': {
              if (!m.on) { m.acum += dt; if (m.acum > (s.pausa || 4) * (.5 + r())) { m.on = true; m.dir = r() < .5 ? 1 : -1; m.x = m.dir > 0 ? -10 : W + 10; m.y = s.y[0] + r() * (s.y[1] - s.y[0]); m.v = s.vel[0] + r() * (s.vel[1] - s.vel[0]); m.ph = r() * 6; m.acum = 0; } break; }
              m.x += m.dir * m.v * dt; m.y += Math.sin(m.t * 2 + m.ph) * 4 * dt; if (m.x < -14 || m.x > W + 14) { m.on = false; } break;
            }
            case 'hojas': m.y += (14 + m.v * 12) * dt; m.x += (Math.sin(m.t * 1.7 + m.ph) * 14 + viento + 6) * dt; if (m.y > ry + rh + 4 || m.x > W + 8) { m.y = ry - 4; m.x = rx + r() * rw; } break;
            case 'copos': m.y += (10 + m.v * 10) * dt; m.x += (Math.sin(m.t * 1.2 + m.ph) * 8 + viento) * dt; if (m.y > ry + rh + 3) { m.y = ry - 3; m.x = rx + r() * rw; } break;
            case 'lluvia': m.y += (200 + m.v * 90) * dt; m.x -= 36 * dt; if (m.y > ry + rh) { m.y = ry - 8; m.x = rx + r() * (rw + 40); } break;
            case 'polvo': m.y -= (3 + m.v * 3) * dt; m.x += Math.sin(m.t * .8 + m.ph) * 5 * dt; if (m.y < ry - 3) { m.y = ry + rh; m.x = rx + r() * rw; } break;
            case 'luciernagas': m.x += Math.sin(m.t * .9 + m.ph) * 16 * dt + Math.cos(m.t * .37 + m.ph * 2) * 6 * dt; m.y += Math.cos(m.t * .7 + m.ph) * 12 * dt; if (m.x < rx) m.x = rx + rw; if (m.x > rx + rw) m.x = rx; if (m.y < ry) m.y = ry + rh; if (m.y > ry + rh) m.y = ry; break;
            case 'mariposas': m.x += (Math.sin(m.t * .8 + m.ph) * 22 + 6 + viento) * dt; m.y += Math.sin(m.t * 2.1 + m.ph * 3) * 14 * dt; if (m.x > rx + rw + 8) { m.x = rx - 8; m.y = ry + r() * rh; } if (m.y < ry) m.y = ry; if (m.y > ry + rh) m.y = ry + rh; break;
            case 'brillos': if (m.t > m.v) { m.t = 0; m.x = rx + r() * rw; m.y = ry + r() * rh; m.v = 1 + r() * 1.6; } break;
            case 'burbujas': m.y -= (12 + m.v * 14) * dt; m.x += Math.sin(m.t * 3 + m.ph) * 4 * dt; if (m.y < ry - 2) { m.y = ry + rh; m.x = rx + r() * rw; } break;
            case 'fugaz': { if (!m.on) { m.t -= dt * 2; if (m.t < 0) { m.on = true; m.t = 0; m.x = 20 + r() * (W - 20); m.y = ry + r() * rh * .5; } } else if (m.t > .7) { m.on = false; m.t = 2 + r() * 6; } break; }
            default: break;
          }
        }
      }
    }
    function dib(ctx, ox = 0, sel) {
      for (const o of sist) {
        const s = o.s; if (sel && s.capa !== sel) continue; if (!sel && s.capa === 'frente') continue;
        const ca = o.ca, px = ox * (s.par || 0);
        if (s.alpha !== undefined) ctx.globalAlpha = s.alpha;
        for (const m of o.lista) {
          if (!m.on) continue;
          switch (s.tipo) {
            case 'nubes': { const im = o.spr[m.k]; ctx.drawImage(im, Math.round(m.x + px), Math.round(m.y)); break; }
            case 'pajaros': {
              const f = Math.floor(m.t * (s.aleteo || 7)) % 4, x = Math.round(m.x), y = Math.round(m.y); ctx.fillStyle = ca[0];
              if (f === 0 || f === 2) { ctx.fillRect(x, y + 1, 5, 1); ctx.fillRect(x + 2, y, 1, 1); }
              else if (f === 1) { ctx.fillRect(x, y, 2, 1); ctx.fillRect(x + 2, y + 1, 1, 1); ctx.fillRect(x + 3, y, 2, 1); }
              else { ctx.fillRect(x, y + 2, 2, 1); ctx.fillRect(x + 2, y + 1, 1, 1); ctx.fillRect(x + 3, y + 2, 2, 1); }
              break;
            }
            case 'hojas': { const f = Math.floor(m.t * 5 + m.ph) & 1, x = Math.round(m.x), y = Math.round(m.y); ctx.fillStyle = ca[m.c % ca.length]; if (f) ctx.fillRect(x, y, 3, 1); else ctx.fillRect(x, y, 2, 2); if (s.tallo !== false && f) { ctx.fillStyle = ca[(m.c + 1) % ca.length]; ctx.fillRect(x + 1, y + 1, 1, 1); } break; }
            case 'copos': { const x = Math.round(m.x), y = Math.round(m.y); ctx.fillStyle = ca[0]; if (m.c < 3) ctx.fillRect(x, y, 2, 2); else ctx.fillRect(x, y, 1, 1); break; }
            case 'lluvia': { ctx.fillStyle = ca[0]; ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 4); ctx.fillRect(Math.round(m.x) + 1, Math.round(m.y) + 4, 1, 1); break; }
            case 'polvo': { ctx.globalAlpha = (s.alpha === undefined ? 1 : s.alpha) * (.4 + .6 * Math.abs(Math.sin(m.t + m.ph))); ctx.fillStyle = ca[m.c % ca.length]; ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1); break; }
            case 'luciernagas': {
              const k = .5 + .5 * Math.sin(m.t * 3 + m.ph), x = Math.round(m.x), y = Math.round(m.y);
              ctx.globalAlpha = .18 + .22 * k; ctx.fillStyle = ca[0]; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5);
              ctx.globalAlpha = .6 + .4 * k; ctx.fillStyle = ca[ca.length > 1 ? 1 : 0]; ctx.fillRect(x, y, 1, 1); break;
            }
            case 'mariposas': {
              const f = Math.floor(m.t * 9 + m.ph) & 1, x = Math.round(m.x), y = Math.round(m.y), c1 = ca[m.c % ca.length];
              ctx.fillStyle = PAL.k; ctx.fillRect(x, y, 1, 3);
              ctx.fillStyle = c1; if (f) { ctx.fillRect(x - 3, y - 1, 3, 2); ctx.fillRect(x + 1, y - 1, 3, 2); ctx.fillRect(x - 2, y + 1, 2, 1); ctx.fillRect(x + 1, y + 1, 2, 1); } else { ctx.fillRect(x - 2, y, 2, 2); ctx.fillRect(x + 1, y, 2, 2); }
              break;
            }
            case 'brillos': {
              const k = m.t / m.v, a = Math.sin(Math.PI * Math.min(1, k)); if (a < .15) break; ctx.fillStyle = ca[0]; const x = Math.round(m.x), y = Math.round(m.y);
              ctx.globalAlpha = (s.alpha === undefined ? 1 : s.alpha) * a; ctx.fillRect(x, y, a > .7 ? 3 : 2, 1); if (a > .85) { ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillRect(x + 1, y + 1, 1, 1); } break;
            }
            case 'burbujas': { const x = Math.round(m.x), y = Math.round(m.y); ctx.fillStyle = ca[0]; ctx.fillRect(x, y, 1, 1); if (m.c < 2) { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x + 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x, y + 1, 1, 1); } break; }
            case 'estrellas': {
              const par = Math.sin(m.t * m.v + m.ph); if (par < -.55) break; ctx.fillStyle = ca[m.c % ca.length]; ctx.fillRect(m.x, m.y, 1, 1);
              if (m.c === 1 && par > .5) { ctx.fillRect(m.x - 1, m.y, 3, 1); ctx.fillRect(m.x, m.y - 1, 1, 3); } break;
            }
            case 'fugaz': { const k = m.t / .7; ctx.fillStyle = ca[0]; for (let i = 0; i < 9; i++) { const q = k * 60 - i * 3; if (q < 0) continue; ctx.globalAlpha = (1 - i / 9) * (1 - k * .5); ctx.fillRect(Math.round(m.x - q), Math.round(m.y + q * .5), i < 2 ? 2 : 1, 1); } break; }
            default: break;
          }
        }
        ctx.globalAlpha = 1;
      }
    }
    const a = { actualizar: act, dibujar: dib };
    if (M.__ambs) M.__ambs.push(a);
    return a;
  }

  // ───────── estrella pixelada (para resultado y efectos) ─────────
  const _est = {};
  function estrellaSprite(r, color, borde) {
    const key = r + color + borde; if (_est[key]) return _est[key];
    const s = r * 2 + 3, c = lienzo(s, s), x = c.getContext('2d'), cx = r + 1.5, cy = r + 1.7;
    const trazar = (g) => { g.beginPath(); for (let i = 0; i < 10; i++) { const rad = i % 2 ? r * .46 : r, a = -Math.PI / 2 + i * Math.PI / 5; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } g.closePath(); };
    const umbral = (cc) => { const g = cc.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, s, s), a = d.data; for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0; g.putImageData(d, 0, 0); };
    const t = lienzo(s, s), tx = t.getContext('2d', { willReadFrequently: true });
    tx.fillStyle = tx.strokeStyle = col(borde); tx.lineWidth = 2; tx.lineJoin = 'round'; trazar(tx); tx.fill(); tx.stroke(); umbral(t); x.drawImage(t, 0, 0);
    const u = lienzo(s, s), ux = u.getContext('2d', { willReadFrequently: true }); ux.fillStyle = col(color); trazar(ux); ux.fill(); umbral(u); x.drawImage(u, 0, 0);
    x.fillStyle = '#ffffff'; x.fillRect(Math.round(cx - r * .3), Math.round(cy - r * .45), Math.max(1, Math.round(r * .22)), Math.max(1, Math.round(r * .3)));
    return (_est[key] = c);
  }

  // aspas de molino pre-renderizadas: F cuadros que cubren un cuarto de vuelta (las 4 aspas son iguales)
  function aspas(len, F = 16) {
    const s = len * 2 + 3, cx = len + 1, frames = [];
    for (let f = 0; f < F; f++) {
      const c = lienzo(s, s), x = c.getContext('2d'), a0 = f / F * Math.PI / 2;
      const linea = (x0, y0, x1, y1, k) => { x.fillStyle = col(k); x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (let n = 0; n < 200; n++) { x.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
      for (let b = 0; b < 4; b++) { const a = a0 + b * Math.PI / 2; linea(cx, cx, cx + Math.cos(a) * len, cx + Math.sin(a) * len, 'k'); linea(cx + 1, cx, cx + 1 + Math.cos(a) * len, cx + Math.sin(a) * len, 'k'); linea(cx, cx, cx + Math.cos(a) * (len - 3), cx + Math.sin(a) * (len - 3), 'c'); }
      x.fillStyle = col('k'); x.fillRect(cx - 1, cx - 1, 3, 3); frames.push(c);
    }
    frames.len = len; return frames;
  }
  return { nubeSprite, vineta, ambiente, estrellaSprite, aspas };
}
