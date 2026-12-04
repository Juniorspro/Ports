// JBuddys: el living de la casa. Geometría procedural + texturas dibujadas en canvas (PBR: MeshStandardMaterial).
// Si existen casa/piso.jpg, casa/pared.jpg o casa/<mueble>.glb se usan en lugar de los propios (ver CASA_GLB).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ra = (r, a, b) => a + r() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- catálogo de paredes y pisos (la tienda lo lee) ---------- */
export const PAREDES = {
  crema: { n: 'Crema', a: '#efe2c9', b: '#e8d9bc', z: '#9db8a8', precio: 0 },
  salvia: { n: 'Salvia', a: '#cddbc9', b: '#c1d1bd', z: '#f1e9da', precio: 40 },
  azul: { n: 'Cielo', a: '#d3e0e9', b: '#c6d6e3', z: '#f1e9da', precio: 40 },
  terracota: { n: 'Terracota', a: '#e5c1a6', b: '#dcb599', z: '#f1e9da', precio: 50 },
  rosa: { n: 'Rosa palo', a: '#ecd2cd', b: '#e3c6c0', z: '#f1e9da', precio: 40 },
};
export const PISOS = {
  madera: { n: 'Roble', precio: 0, bg: '#c99a68', pal: ['#c39563', '#b98a58', '#cda070', '#bd8f5e', '#c79a68'] },
  clara: { n: 'Abedul', precio: 50, bg: '#e3c9a0', pal: ['#e2c9a2', '#d9be94', '#e8d2ad', '#dcc49c'] },
  oscura: { n: 'Nogal', precio: 50, bg: '#7b5a42', pal: ['#76563f', '#6c4d37', '#80604a', '#715239'] },
  baldosa: { n: 'Baldosas', precio: 50, bg: '#d7d2c6' },
};
// los GLB que se pueden agregar después en casa/<nombre>.glb (reemplazan al mueble propio con el mismo nombre)
const GIRO_GLB = {}; // giro a mano por mueble si alguno queda mirando a la pared
export const CASA_GLB = ['sofa', 'estante', 'ventana', 'alfombra', 'lampara', 'cama', 'baul', 'planta', 'cuadros'];

/* ---------- texturas ---------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
let ANISO = 4;
function tex(c, { srgb = true, rep = null } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };

function texPiso(id) {
  const P = PISOS[id] || PISOS.madera, S = 1024, rng = mulberry(id.length * 97 + 5);
  const [cc, g] = canvas(S, S), [cr, gr] = canvas(S, S), [cb, gb] = canvas(S, S);
  if (id === 'baldosa') {
    const n = 4, t = S / n;
    g.fillStyle = '#9d988c'; g.fillRect(0, 0, S, S); gr.fillStyle = '#fff'; gr.fillRect(0, 0, S, S); gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const k = (x + y) % 2; g.fillStyle = k ? '#d9d4c8' : '#c9ccc2'; g.fillRect(x * t + 4, y * t + 4, t - 8, t - 8);
      gr.fillStyle = '#9a9a9a'; gr.fillRect(x * t + 4, y * t + 4, t - 8, t - 8); gb.fillStyle = '#b4b4b4'; gb.fillRect(x * t + 4, y * t + 4, t - 8, t - 8);
      for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(${k ? '120,110,95' : '90,100,95'},${ra(rng, 0.02, 0.07)})`; g.fillRect(x * t + 6 + rng() * (t - 14), y * t + 6 + rng() * (t - 14), ra(rng, 2, 18), ra(rng, 1, 5)); }
    }
  } else {
    const filas = 8, ph = S / filas;
    g.fillStyle = '#35230f'; g.fillRect(0, 0, S, S); gr.fillStyle = '#fff'; gr.fillRect(0, 0, S, S); gb.fillStyle = '#000'; gb.fillRect(0, 0, S, S);
    const plank = (x, y, L, col) => {
      g.fillStyle = col; g.fillRect(x + 2, y + 2, L - 4, ph - 4);
      const gd = g.createLinearGradient(0, y, 0, y + ph); gd.addColorStop(0, 'rgba(255,240,210,.10)'); gd.addColorStop(0.5, 'rgba(0,0,0,0)'); gd.addColorStop(1, 'rgba(40,20,5,.12)'); g.fillStyle = gd; g.fillRect(x + 2, y + 2, L - 4, ph - 4);
      gr.fillStyle = `rgb(${Math.floor(rr(rng, 165, 215))},0,0)`; gr.fillStyle = '#c8c8c8'; gr.fillRect(x + 2, y + 2, L - 4, ph - 4);
      gb.fillStyle = '#a0a0a0'; gb.fillRect(x + 2, y + 2, L - 4, ph - 4);
      for (let k = 0; k < 30; k++) {
        const yy = y + 6 + rng() * (ph - 12), amp = ra(rng, 0.5, 3), f = ra(rng, 0.008, 0.03), ph0 = rng() * 6, dark = rng() < 0.7;
        const col2 = dark ? `rgba(70,40,15,${ra(rng, 0.05, 0.16)})` : `rgba(255,236,200,${ra(rng, 0.04, 0.1)})`;
        g.strokeStyle = col2; g.lineWidth = ra(rng, 0.8, 2.4); g.beginPath();
        for (let xx = 0; xx <= L - 6; xx += 14) { const px = x + 3 + xx, py = yy + Math.sin(xx * f + ph0) * amp; xx ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
        if (dark) { gb.strokeStyle = 'rgba(0,0,0,.3)'; gb.lineWidth = 1.2; gb.beginPath(); for (let xx = 0; xx <= L - 6; xx += 14) { const px = x + 3 + xx, py = yy + Math.sin(xx * f + ph0) * amp; xx ? gb.lineTo(px, py) : gb.moveTo(px, py); } gb.stroke(); }
      }
      if (rng() < 0.18) { const kx = x + ra(rng, 40, L - 40), ky = y + ra(rng, 30, ph - 30); for (let q = 4; q > 0; q--) { g.strokeStyle = `rgba(60,30,10,${0.08 + q * 0.03})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(kx, ky, q * 7, q * 3.2, 0, 0, 7); g.stroke(); } }
    };
    for (let r = 0; r < filas; r++) {
      let x = -Math.floor(rng() * 600);
      while (x < S) {
        const L = Math.floor(ra(rng, 420, 940)), base = P.pal[Math.floor(rng() * P.pal.length)];
        const col = shade(base, ra(rng, -0.035, 0.035));
        plank(x, r * ph, L, col); if (x + L > S) plank(x - S, r * ph, L, col);
        x += L;
      }
    }
  }
  return { map: tex(cc, { rep: [2.2, 2.2] }), rough: tex(cr, { srgb: false, rep: [2.2, 2.2] }), bump: tex(cb, { srgb: false, rep: [2.2, 2.2] }) };
}
function rr(r, a, b) { return a + r() * (b - a); }

function texPared(p) {
  const S = 512, rng = mulberry(33), [c, g] = canvas(S, S), [cb, gb] = canvas(S, S);
  g.fillStyle = p.a; g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 128) { const gd = g.createLinearGradient(x, 0, x + 128, 0); gd.addColorStop(0, p.b); gd.addColorStop(0.5, 'rgba(255,255,255,0)'); gd.addColorStop(1, p.b); g.fillStyle = gd; g.globalAlpha = 0.55; g.fillRect(x, 0, 128, S); }
  g.globalAlpha = 1;
  g.fillStyle = shade(p.a, -0.07); // motivo: florcitas de cuatro pétalos, muy tenues
  for (let y = 32; y < S; y += 128) for (let x = 32 + ((y / 128) % 2) * 64; x < S + 64; x += 128) {
    g.globalAlpha = 0.28; for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y); g.rotate((k * Math.PI) / 2); g.beginPath(); g.ellipse(0, -7, 3.4, 7, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(x, y, 2, 0, 7); g.globalAlpha = 0.4; g.fill();
  }
  g.globalAlpha = 1;
  gb.fillStyle = '#808080'; gb.fillRect(0, 0, S, S);
  for (let i = 0; i < 5000; i++) { const v = Math.floor(rng() * 70 + 100); gb.fillStyle = `rgb(${v},${v},${v})`; gb.fillRect(rng() * S, rng() * S, 2, 2); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? '255,255,255' : '90,70,40'},${ra(rng, 0.015, 0.04)})`; g.fillRect(rng() * S, rng() * S, 2, 2); }
  return { map: tex(c, { rep: [6.4, 3.4] }), bump: tex(cb, { srgb: false, rep: [6.4, 3.4] }) };
}
function texZocalo(p) { // panelado de madera pintada (2 m x 1 m por repetición)
  const W = 1024, H = 512, [c, g] = canvas(W, H), [cb, gb] = canvas(W, H), rng = mulberry(8);
  g.fillStyle = p.z; g.fillRect(0, 0, W, H); gb.fillStyle = '#909090'; gb.fillRect(0, 0, W, H);
  for (let i = 0; i < 2; i++) {
    const x = i * 512 + 40, y = 50, w = 432, h = 380;
    g.fillStyle = shade(p.z, -0.05); g.fillRect(x, y, w, h); g.fillStyle = shade(p.z, 0.025); g.fillRect(x + 22, y + 22, w - 44, h - 44);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + h - 5, w, 5); g.fillRect(x + w - 5, y, 5, h);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 4, h);
    gb.fillStyle = '#e0e0e0'; gb.fillRect(x, y, w, h); gb.fillStyle = '#6a6a6a'; gb.fillRect(x + 22, y + 22, w - 44, h - 44);
  }
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? '255,255,255' : '50,40,20'},${ra(rng, 0.02, 0.05)})`; g.fillRect(rng() * W, rng() * H, ra(rng, 1, 7), 1); }
  return { map: tex(c, { rep: [4.5, 1] }), bump: tex(cb, { srgb: false, rep: [4.5, 1] }) };
}
const _cacheTex = new Map();
const unica = (k, f) => { if (!_cacheTex.has(k)) _cacheTex.set(k, f()); return _cacheTex.get(k); }; // una sola textura por tipo: antes cada mueble dibujaba y subía a la GPU la suya
function texMadera(base, rep = [1, 1]) { return unica('mad' + base + rep, () => texMaderaN(base, rep)); }
function texMaderaN(base, rep = [1, 1]) {
  const S = 256, rng = mulberry(77), [c, g] = canvas(S, S), [cb, gb] = canvas(S, S);
  g.fillStyle = base; g.fillRect(0, 0, S, S); gb.fillStyle = '#9a9a9a'; gb.fillRect(0, 0, S, S);
  for (let k = 0; k < 70; k++) { const y = rng() * S, a = ra(rng, 0.5, 4), f = ra(rng, 0.01, 0.04), p0 = rng() * 6; g.strokeStyle = rng() < 0.7 ? `rgba(60,35,15,${ra(rng, 0.05, 0.14)})` : `rgba(255,235,200,${ra(rng, 0.04, 0.09)})`; g.lineWidth = ra(rng, 0.7, 2); g.beginPath(); for (let x = 0; x <= S; x += 8) { const yy = y + Math.sin(x * f + p0) * a; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); gb.strokeStyle = 'rgba(0,0,0,.18)'; gb.lineWidth = 1; gb.beginPath(); for (let x = 0; x <= S; x += 8) { const yy = y + Math.sin(x * f + p0) * a; x ? gb.lineTo(x, yy) : gb.moveTo(x, yy); } gb.stroke(); }
  return { map: tex(c, { rep }), bump: tex(cb, { srgb: false, rep }) };
}
function texTela() { return unica('tela', texTelaN); }
function texTelaN() { // trama tenue para sofá, cama y almohadones
  const S = 128, rng = mulberry(5), [cb, g] = canvas(S, S);
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) { const v = 110 + Math.floor(rng() * 40); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 3, 3); }
  return tex(cb, { srgb: false, rep: [3, 3] });
}
function texAlfombra() {
  const W = 1024, H = 700, [c, g] = canvas(W, H), rng = mulberry(21);
  const rect = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#e9dcc0'; rect(10, 10, W - 20, H - 20, 70); g.fill();
  g.strokeStyle = '#4f8f8a'; g.lineWidth = 34; rect(46, 46, W - 92, H - 92, 50); g.stroke();
  g.strokeStyle = '#d9a441'; g.lineWidth = 8; rect(88, 88, W - 176, H - 176, 34); g.stroke();
  g.strokeStyle = '#c8795a'; g.lineWidth = 5; rect(104, 104, W - 208, H - 208, 28); g.stroke();
  g.save(); rect(120, 120, W - 240, H - 240, 24); g.clip();
  g.fillStyle = '#efe4cb'; g.fillRect(0, 0, W, H);
  for (let y = -40; y < H + 80; y += 90) for (let x = -40 + ((y / 90) % 2) * 70; x < W + 80; x += 140) { g.fillStyle = (Math.floor(x / 140) + Math.floor(y / 90)) % 2 ? 'rgba(79,143,138,.55)' : 'rgba(200,121,90,.45)'; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x + 56, y); g.lineTo(x, y + 40); g.lineTo(x - 56, y); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  g.restore();
  for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? '255,255,255' : '70,55,35'},${ra(rng, 0.03, 0.08)})`; g.fillRect(10 + rng() * (W - 20), 10 + rng() * (H - 20), 2, 2); }
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = '#000'; rect(10, 10, W - 20, H - 20, 70); g.fill(); g.globalCompositeOperation = 'source-over';
  return tex(c);
}
function texCortina(col) {
  const W = 256, H = 512, [c, g] = canvas(W, H);
  g.fillStyle = col; g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 32) { const gd = g.createLinearGradient(x, 0, x + 32, 0); gd.addColorStop(0, 'rgba(0,0,0,.13)'); gd.addColorStop(0.5, 'rgba(255,255,255,.10)'); gd.addColorStop(1, 'rgba(0,0,0,.13)'); g.fillStyle = gd; g.fillRect(x, 0, 32, H); }
  g.fillStyle = 'rgba(255,255,255,.4)'; for (let y = 60; y < H - 60; y += 50) for (let x = 20; x < W; x += 56) { g.beginPath(); g.arc(x + ((y / 50) % 2) * 28, y, 3, 0, 7); g.fill(); }
  g.fillStyle = shade(col, -0.08); g.fillRect(0, H - 46, W, 46); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, H - 46, W, 3);
  return tex(c);
}
function texVentana(noche) {
  const S = 512, [c, g] = canvas(S, S), rng = mulberry(3);
  const gr = g.createLinearGradient(0, 0, 0, S);
  if (noche) { gr.addColorStop(0, '#0f1738'); gr.addColorStop(1, '#2b3b72'); } else { gr.addColorStop(0, '#8cc7ea'); gr.addColorStop(0.7, '#cfe8f2'); gr.addColorStop(1, '#f4ecd6'); }
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  if (noche) {
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${ra(rng, 0.3, 1)})`; g.beginPath(); g.arc(rng() * S, rng() * S * 0.7, ra(rng, 0.8, 2), 0, 7); g.fill(); }
    g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(360, 130, 44, 0, 7); g.fill(); g.fillStyle = '#2a396e'; g.beginPath(); g.arc(378, 120, 38, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,246,208,.18)'; g.beginPath(); g.arc(340, 140, 90, 0, 7); g.fill();
  } else {
    const rg = g.createRadialGradient(400, 90, 0, 400, 90, 190); rg.addColorStop(0, 'rgba(255,248,215,.95)'); rg.addColorStop(1, 'rgba(255,248,215,0)'); g.fillStyle = rg; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(255,255,255,.85)'; [[120, 120, 1], [300, 190, 1.3]].forEach(([x, y, s]) => { for (const [dx, dy, r] of [[0, 0, 34], [34, 8, 26], [-32, 10, 24], [10, -16, 26]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); } });
  }
  const colina = (y, a, col, snow) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, S); for (let x = 0; x <= S; x += 8) g.lineTo(x, y + Math.sin(x * 0.012 + a) * 26 + Math.sin(x * 0.03 + a * 2) * 8); g.lineTo(S, S); g.fill(); if (snow) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.beginPath(); for (let x = 0; x <= S; x += 8) { const yy = y + Math.sin(x * 0.012 + a) * 26 + Math.sin(x * 0.03 + a * 2) * 8; x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); } };
  colina(360, 1, noche ? '#27406a' : '#a9c7b5', true); colina(410, 3, noche ? '#1b2e55' : '#86ac98', true);
  g.fillStyle = noche ? '#14223f' : '#5d8472'; for (const x of [90, 150, 420]) { g.beginPath(); g.moveTo(x, 470); g.lineTo(x - 22, 470); g.lineTo(x, 400); g.lineTo(x + 22, 470); g.fill(); g.fillRect(x - 3, 466, 6, 14); }
  g.fillStyle = noche ? '#1a2a4a' : '#6e9684'; g.fillRect(0, 470, S, 42);
  return tex(c);
}
function texArte(tipo) {
  const W = 256, H = 320, [c, g] = canvas(W, H);
  if (tipo === 0) { // paisaje
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#e8c9a0'); gr.addColorStop(1, '#f4e6cc'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e0a15a'; g.beginPath(); g.arc(150, 120, 38, 0, 7); g.fill();
    g.fillStyle = '#7da198'; g.beginPath(); g.moveTo(0, 250); g.lineTo(90, 150); g.lineTo(170, 250); g.fill(); g.fillStyle = '#4f8f8a'; g.beginPath(); g.moveTo(70, 270); g.lineTo(180, 170); g.lineTo(270, 270); g.fill(); g.fillStyle = '#c8795a'; g.fillRect(0, 262, W, 60);
  } else if (tipo === 1) { // hojas
    g.fillStyle = '#f3ead8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#6c8f7e'; g.lineWidth = 3;
    for (const [x, a] of [[90, -0.15], [150, 0.1], [200, 0.25]]) { g.save(); g.translate(x, H - 20); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -230); g.stroke(); for (let i = 0; i < 6; i++) { const y = -50 - i * 30; g.fillStyle = i % 2 ? '#7fa592' : '#5f8b79'; for (const s of [-1, 1]) { g.save(); g.translate(0, y); g.rotate(s * 0.9); g.beginPath(); g.ellipse(s * 18, -2, 22, 8, 0, 0, 7); g.fill(); g.restore(); } } g.restore(); }
  } else { // arcos
    g.fillStyle = '#efe3cc'; g.fillRect(0, 0, W, H);
    for (const [r, col] of [[90, '#c8795a'], [66, '#d9a441'], [42, '#9db8a8']]) { g.fillStyle = col; g.beginPath(); g.arc(W / 2, 230, r, Math.PI, 0); g.fillRect(W / 2 - r, 230, r * 2, 40); g.fill(); }
  }
  return tex(c);
}
function texPelota() {
  const [c, g] = canvas(256, 128), cols = ['#d9a441', '#f4ecdc', '#4f8f8a', '#f4ecdc', '#c8795a', '#f4ecdc'];
  for (let i = 0; i < 6; i++) { g.fillStyle = cols[i]; g.fillRect((i * 256) / 6, 0, 256 / 6 + 1, 128); }
  return tex(c);
}
function texSombraLuz() { // mancha de luz de la ventana sobre el piso
  const [c, g] = canvas(256, 256);
  g.clearRect(0, 0, 256, 256);
  const gd = g.createLinearGradient(0, 0, 0, 256); gd.addColorStop(0, 'rgba(255,240,200,.95)'); gd.addColorStop(1, 'rgba(255,240,200,.25)');
  g.fillStyle = gd; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillRect(14 + x * 122, 14 + y * 122, 106, 106); }
  g.filter = 'blur(6px)'; g.drawImage(c, 0, 0);
  return tex(c);
}
function texGlow() { const [c, g] = canvas(128, 128); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,230,170,.85)'); r.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tex(c); }
function texLibros() { return null; }
// manchas de oclusión ambiental: sombra suave que "apoya" cada mueble en el piso (la sombra del sol casi no se ve desde la cámara frontal)
function texAO(tipo) {
  return unica('ao' + tipo, () => {
    const S = 256, [c, g] = canvas(S, S); g.clearRect(0, 0, S, S);
    if (tipo === 'rect') { // rectángulo redondeado difuso (shadowBlur: anda en todos los navegadores, a diferencia de ctx.filter)
      g.shadowColor = 'rgba(38,20,26,1)'; g.shadowBlur = 38; g.shadowOffsetX = S * 2; g.fillStyle = '#000';
      const r = 18, x = 40 - S * 2, y = 40, w = 176, h = 176; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); g.fill();
    } else { // mancha redonda: núcleo oscuro y caída suave
      const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); r.addColorStop(0, 'rgba(38,20,26,.95)'); r.addColorStop(0.45, 'rgba(38,20,26,.62)'); r.addColorStop(0.8, 'rgba(38,20,26,.14)'); r.addColorStop(1, 'rgba(38,20,26,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S);
    }
    return tex(c);
  });
}
function texDegrade(a0, a1, vert = true) { // degradé de alfa para rincones (piso junto a la pared, pared junto al techo)
  return unica('deg' + a0 + a1 + vert, () => { const [c, g] = canvas(vert ? 4 : 256, vert ? 256 : 4), gd = vert ? g.createLinearGradient(0, 0, 0, 256) : g.createLinearGradient(0, 0, 256, 0); for (let i = 0; i <= 8; i++) { const t = i / 8, e = t * t * (3 - 2 * t); gd.addColorStop(t, `rgba(38,20,26,${(a0 + (a1 - a0) * e).toFixed(3)})`); } g.fillStyle = gd; g.fillRect(0, 0, 256, 256); return tex(c); });
}

/* ---------- materiales ---------- */
function M(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.78, metalness: o.metal ?? 0, ...(o.extra || {}) });
  m.envMapIntensity = o.env ?? 0.35;
  if (o.map) m.map = o.map;
  if (o.bump) { m.bumpMap = o.bump; m.bumpScale = o.bumpScale ?? 1; }
  return m;
}
const sh = (o, cast = true, recv = true) => { o.castShadow = cast; o.receiveShadow = recv; return o; };
function caja(w, h, d, mat, x = 0, y = 0, z = 0, r = 0) {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); return sh(m);
}
function cil(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 20) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); return sh(m); }
function esf(r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return sh(m); }

/* ---------- muebles ---------- */
const PAL_LIBROS = ['#b9573f', '#d9a441', '#4f8f8a', '#7da198', '#e3d4b4', '#8c6a4f', '#c8795a', '#5b7c99', '#a98b6a', '#d8c07a', '#6f8f7a'];
function librosInst(n, x0, y0, z0, ancho, altoMax, seed) { // estante de libros en una sola pasada (InstancedMesh)
  const rng = mulberry(seed), geo = new THREE.BoxGeometry(1, 1, 1), mat = M('#ffffff', { rough: 0.7 });
  const im = new THREE.InstancedMesh(geo, mat, n), m4 = new THREE.Matrix4(), col = new THREE.Color();
  let x = x0; const q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const w = ra(rng, 0.028, 0.05), h = ra(rng, altoMax * 0.65, altoMax), d = ra(rng, 0.17, 0.22);
    if (x + w > x0 + ancho) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); continue; }
    const incl = i === n - 1 ? 0.18 : 0;
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), incl);
    m4.compose(new THREE.Vector3(x + w / 2 + (incl ? 0.03 : 0), y0 + h / 2, z0), q, new THREE.Vector3(w, h, d));
    im.setMatrixAt(i, m4); col.set(PAL_LIBROS[Math.floor(rng() * PAL_LIBROS.length)]); im.setColorAt(i, col);
    x += w + 0.004;
  }
  im.castShadow = true; im.receiveShadow = true; return im;
}
function planta(escala = 1, tipo = 0) {
  const g = new THREE.Group(), terra = M('#b9694a', { rough: 0.85 }), hoja = M(tipo ? '#6f9a6a' : '#5d8f63', { rough: 0.6, extra: { side: THREE.DoubleSide } });
  g.add(cil(0.15 * escala, 0.11 * escala, 0.26 * escala, terra, 0, 0.13 * escala, 0, 24));
  g.add(cil(0.165 * escala, 0.155 * escala, 0.04 * escala, terra, 0, 0.27 * escala, 0, 24));
  g.add(cil(0.14 * escala, 0.14 * escala, 0.012, M('#3b2a1e', { rough: 1 }), 0, 0.285 * escala, 0, 20));
  const n = tipo ? 18 : 12, geo = new THREE.SphereGeometry(0.5, 10, 8); geo.scale(0.28, 1, 0.08); geo.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(geo, hoja, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), rng = mulberry(tipo + 9), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng(), tilt = ra(rng, 0.25, 0.85), s = ra(rng, 0.8, 1.25) * escala * (tipo ? 0.55 : 0.75);
    e.set(tilt, a, 0, 'YXZ'); q.setFromEuler(e); m4.compose(new THREE.Vector3(0, 0.28 * escala, 0), q, new THREE.Vector3(s * 0.6, s, s * 0.6));
    im.setMatrixAt(i, m4); col.set(rng() < 0.5 ? '#ffffff' : '#d8ecd0'); im.setColorAt(i, col);
  }
  im.castShadow = true; g.add(im); g.userData.hojas = im; return g;
}
function cactus(escala = 1) {
  const g = new THREE.Group(), v = M('#6f9a76', { rough: 0.7 });
  g.add(cil(0.1 * escala, 0.08 * escala, 0.16 * escala, M('#d9c9a8', { rough: 0.8 }), 0, 0.08 * escala, 0, 20));
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.05 * escala, 0.2 * escala, 6, 12), v); b.position.set(0, 0.28 * escala, 0); sh(b); g.add(b);
  const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.028 * escala, 0.07 * escala, 4, 8), v); a.position.set(0.075 * escala, 0.3 * escala, 0); a.rotation.z = -0.5; sh(a); g.add(a);
  return g;
}
function marco(w, h, art, madera = '#8a6040') {
  const g = new THREE.Group(), mm = M(madera, { rough: 0.55 }), t = 0.035;
  g.add(caja(w + t * 2, t, 0.04, mm, 0, h / 2 + t / 2, 0), caja(w + t * 2, t, 0.04, mm, 0, -h / 2 - t / 2, 0), caja(t, h, 0.04, mm, -w / 2 - t / 2, 0, 0), caja(t, h, 0.04, mm, w / 2 + t / 2, 0, 0));
  g.add(caja(w, h, 0.012, M('#f6efe0', { rough: 0.9 }), 0, 0, -0.008));
  const a = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.78, h * 0.78), new THREE.MeshStandardMaterial({ map: art, roughness: 0.9 })); a.position.z = 0.002; a.receiveShadow = true; g.add(a);
  return g;
}
function crearSofa() {
  const g = new THREE.Group(), tela = M('#7fa6a0', { rough: 0.92, env: 0.25, bump: texTela(), bumpScale: 0.6 }), telaC = M('#efe4cd', { rough: 0.94, env: 0.25, bump: texTela(), bumpScale: 0.6 }), mad = M('#8a6040', { rough: 0.5 });
  g.add(caja(1.62, 0.22, 0.78, tela, 0, 0.23, 0, 0.05));
  g.add(caja(1.62, 0.56, 0.2, tela, 0, 0.5, -0.3, 0.08));
  for (const s of [-1, 1]) g.add(caja(0.2, 0.46, 0.78, tela, s * 0.71, 0.36, 0, 0.07));
  for (const s of [-1, 1]) g.add(caja(0.6, 0.15, 0.6, telaC, s * 0.3, 0.42, 0.07, 0.06));
  for (const s of [-1, 1]) { const c = caja(0.54, 0.38, 0.14, telaC, s * 0.3, 0.64, -0.14, 0.06); c.rotation.x = -0.22; g.add(c); }
  const al = caja(0.32, 0.32, 0.1, M('#d9a441', { rough: 0.9, env: 0.2, bump: texTela() }), -0.48, 0.62, 0.0, 0.05); al.rotation.set(-0.2, 0.2, 0.35); g.add(al);
  const al2 = caja(0.28, 0.28, 0.1, M('#c8795a', { rough: 0.9, env: 0.2, bump: texTela() }), 0.55, 0.6, -0.02, 0.05); al2.rotation.set(-0.2, -0.3, -0.25); g.add(al2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = cil(0.03, 0.022, 0.12, mad, sx * 0.72, 0.06, sz * 0.31, 10); g.add(p); }
  return g;
}
function crearEstante() {
  const g = new THREE.Group(), W = 0.95, H = 1.5, D = 0.32, tm = texMadera('#a97b52'), mad = M('#ffffff', { rough: 0.6, map: tm.map, bump: tm.bump, bumpScale: 0.6 }), tm2 = texMadera('#8f6641'), atras = M('#ffffff', { rough: 0.8, map: tm2.map });
  for (const s of [-1, 1]) g.add(caja(0.045, H, D, mad, s * (W / 2 - 0.0225), H / 2, 0));
  g.add(caja(W, H, 0.02, atras, 0, H / 2, -D / 2 + 0.01));
  const ys = [0.06, 0.43, 0.8, 1.17, H - 0.0225];
  for (const y of ys) g.add(caja(W, 0.04, D, mad, 0, y, 0));
  g.add(librosInst(14, -W / 2 + 0.06, 0.08, 0, W - 0.12, 0.3, 11));
  g.add(librosInst(9, -W / 2 + 0.06, 0.45, 0, 0.5, 0.28, 17));
  const p1 = planta(0.7, 1); p1.position.set(0.3, 0.45, 0); g.add(p1);
  g.add(librosInst(12, -W / 2 + 0.06, 0.82, 0, W - 0.12, 0.27, 23));
  const f = marco(0.17, 0.2, texArte(2), '#d9a441'); f.position.set(-0.22, 1.28, 0.02); f.rotation.x = -0.12; g.add(f);
  const cs = cil(0.07, 0.06, 0.1, M('#e8dcc4', { rough: 0.4 }), 0.12, 1.24, 0, 18); g.add(cs);
  const pc = planta(0.6, 0); pc.position.set(0.3, 1.19, 0); g.add(pc);
  const cesta = cil(0.12, 0.1, 0.12, M('#c39a62', { rough: 0.95 }), 0.28, 0.5, 0.0, 16); cesta.position.set(0.0, 0.5, 0.0); // canasta con mantita
  // juguetito: cohete
  const co = new THREE.Group(); co.add(cil(0.03, 0.03, 0.12, M('#e8dcc4', { rough: 0.5 }), 0, 0.06, 0, 12)); const pt = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 12), M('#c8795a')); pt.position.y = 0.15; sh(pt); co.add(pt); co.position.set(-0.3, 0.45, 0.02); g.add(co);
  g.userData.plantas = [p1, pc];
  return g;
}
function crearVentana(S) {
  const g = new THREE.Group(), w = 1.3, h = 1.55, mm = M('#f5eee0', { rough: 0.5, env: 0.4 });
  const sky = { dia: texVentana(false), noche: texVentana(true) };
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: sky.dia, toneMapped: false })); vidrio.position.z = -0.02; vidrio.name = 'vidrio'; g.add(vidrio);
  const t = 0.07;
  g.add(caja(w + t * 2, t, 0.1, mm, 0, h / 2 + t / 2, 0.02), caja(w + t * 2, t, 0.1, mm, 0, -h / 2 - t / 2, 0.02), caja(t, h, 0.1, mm, -w / 2 - t / 2, 0, 0.02), caja(t, h, 0.1, mm, w / 2 + t / 2, 0, 0.02));
  g.add(caja(w, 0.035, 0.05, mm, 0, 0.02, 0.02), caja(0.035, h, 0.05, mm, 0, 0, 0.02));
  g.add(caja(w + 0.3, 0.055, 0.2, mm, 0, -h / 2 - 0.09, 0.1)); // alféizar
  // resplandor de día alrededor del vidrio
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, h * 1.7), new THREE.MeshBasicMaterial({ map: texGlow(), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); gl.position.z = 0.06; gl.name = 'resplandor'; g.add(gl);
  // nieve cayendo detrás del vidrio (único toque de estación, muy suave)
  const n = 46, pos = new Float32Array(n * 3), vel = [], rng = mulberry(9);
  for (let i = 0; i < n; i++) { pos[i * 3] = ra(rng, -w / 2, w / 2); pos[i * 3 + 1] = ra(rng, -h / 2, h / 2); pos[i * 3 + 2] = -0.005; vel.push(ra(rng, 0.05, 0.14)); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.026, sizeAttenuation: true, depthWrite: false, transparent: true, opacity: 0.85 })); g.add(pts);
  g.userData = { sky, vidrio, gl, nieve: { pos, vel, n, pts, w, h } };
  // cortinas con pliegues reales (vértices ondulados) + barral
  const barra = cil(0.018, 0.018, 2.5, M('#8a6040', { rough: 0.4, metal: 0.2 }), 0, h / 2 + 0.3, 0.12, 12); barra.rotation.z = Math.PI / 2; g.add(barra);
  for (const s of [-1, 1]) g.add(esf(0.04, M('#d9a441', { rough: 0.3, metal: 0.5 }), s * 1.26, h / 2 + 0.3, 0.12));
  const ct = texCortina('#d6a98b');
  for (const s of [-1, 1]) {
    const cw = 0.56, ch = h + 0.5, geo2 = new THREE.PlaneGeometry(cw, ch, 28, 1), p = geo2.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 34) * 0.035 * (0.6 + 0.4 * (1 - (y + ch / 2) / ch)) + (s * x) * 0.1); p.setX(i, x * (1 - 0.1 * (1 - (y + ch / 2) / ch))); }
    geo2.computeVertexNormals();
    const c = new THREE.Mesh(geo2, new THREE.MeshStandardMaterial({ map: ct, roughness: 0.95, side: THREE.DoubleSide })); c.position.set(s * (w / 2 + 0.3), 0.0, 0.14); sh(c); g.add(c);
    const lazo = cil(0.012, 0.012, 0.6, M('#e8d6a6', { rough: 0.6 }), s * (w / 2 + 0.28), -0.18, 0.2, 8); lazo.rotation.z = Math.PI / 2; g.add(lazo);
  }
  return g;
}
function crearLampara() {
  const g = new THREE.Group(), mt = M('#3f3a36', { rough: 0.35, metal: 0.6 });
  g.add(cil(0.14, 0.16, 0.035, mt, 0, 0.0175, 0, 24));
  g.add(cil(0.014, 0.014, 1.38, mt, 0, 0.72, 0, 10));
  const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.26, 0.3, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#f3e3bd', roughness: 0.9, side: THREE.DoubleSide, emissive: '#ffcf8a', emissiveIntensity: 0.12 })); pant.position.y = 1.5; pant.name = 'pantalla'; g.add(pant);
  g.add(cil(0.17, 0.17, 0.012, mt, 0, 1.655, 0, 24));
  const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff4d2', toneMapped: false })); bulbo.position.y = 1.46; bulbo.name = 'bulbo'; g.add(bulbo);
  return g;
}
function crearCama() { // cama redonda para mascota
  const g = new THREE.Group(), tela = M('#c8795a', { rough: 0.95, env: 0.2, bump: texTela(), bumpScale: 0.6 }), tela2 = M('#efe4cd', { rough: 0.95, env: 0.2, bump: texTela(), bumpScale: 0.6 });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.11, 18, 36), tela); aro.rotation.x = Math.PI / 2; aro.position.y = 0.11; g.add(sh(aro));
  const base = cil(0.42, 0.42, 0.08, tela, 0, 0.04, 0, 36); g.add(base);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 36), tela2); col.position.y = 0.1; g.add(sh(col));
  const manta = caja(0.5, 0.03, 0.3, M('#4f8f8a', { rough: 0.95, bump: texTela() }), 0.1, 0.17, 0.05, 0.015); manta.rotation.y = 0.5; g.add(manta);
  const hueso = new THREE.Group(); hueso.add(cil(0.012, 0.012, 0.14, M('#f3ead8', { rough: 0.5 }), 0, 0, 0, 8)); for (const s of [-1, 1]) { hueso.add(esf(0.02, M('#f3ead8', { rough: 0.5 }), s * 0.07, 0.014, 0)); hueso.add(esf(0.02, M('#f3ead8', { rough: 0.5 }), s * 0.07, -0.014, 0)); } hueso.position.set(-0.22, 0.2, 0.22); hueso.rotation.set(0, 0.6, 0); g.add(hueso);
  return g;
}
function crearBaul() { // baúl de juguetes
  const g = new THREE.Group(), tm = texMadera('#c39a62'), mad = M('#ffffff', { rough: 0.6, map: tm.map, bump: tm.bump, bumpScale: 0.5 }), pint = M('#4f8f8a', { rough: 0.55 });
  g.add(caja(0.7, 0.4, 0.42, pint, 0, 0.2, 0, 0.02));
  g.add(caja(0.74, 0.05, 0.46, mad, 0, 0.42, 0, 0.012));
  for (const s of [-1, 1]) g.add(caja(0.04, 0.42, 0.44, mad, s * 0.35, 0.21, 0));
  g.add(caja(0.12, 0.05, 0.02, M('#d9a441', { rough: 0.3, metal: 0.6 }), 0, 0.28, 0.215));
  // juguetes que asoman
  g.add(esf(0.08, M('#c8795a', { rough: 0.5 }), -0.14, 0.5, 0.02));
  const bl = caja(0.1, 0.1, 0.1, M('#d9a441', { rough: 0.5 }), 0.12, 0.5, -0.05, 0.012); bl.rotation.y = 0.5; g.add(bl);
  const bl2 = caja(0.09, 0.09, 0.09, M('#e8dcc4', { rough: 0.5 }), 0.22, 0.47, 0.08, 0.012); bl2.rotation.set(0.2, 0.9, 0); g.add(bl2);
  const oso = new THREE.Group(), pel = M('#b98a58', { rough: 1, bump: texTela() }); oso.add(esf(0.08, pel, 0, 0, 0), esf(0.06, pel, 0, 0.11, 0), esf(0.025, pel, -0.045, 0.16, 0), esf(0.025, pel, 0.045, 0.16, 0)); oso.position.set(-0.02, 0.55, -0.02); oso.rotation.z = 0.25; g.add(oso);
  return g;
}
function crearPuf() { const g = new THREE.Group(), t = M('#d9a441', { rough: 0.95, bump: texTela(), env: 0.2 }); const m = esf(0.26, t, 0, 0.17, 0, 1, 0.68, 1); g.add(m); return g; }
function crearPelota() { const g = new THREE.Group(); const m = esf(0.14, new THREE.MeshStandardMaterial({ map: texPelota(), roughness: 0.4 }), 0, 0.14, 0); g.add(m); return g; }
function crearTelescopio() {
  const g = new THREE.Group(), mt = M('#3f3a36', { rough: 0.4, metal: 0.5 }), cu = M('#d9a441', { rough: 0.35, metal: 0.6 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const p = cil(0.012, 0.012, 0.8, mt, Math.cos(a) * 0.14, 0.38, Math.sin(a) * 0.14, 8); p.rotation.set(Math.sin(a) * 0.17, 0, -Math.cos(a) * 0.17); g.add(p); }
  const tubo = cil(0.05, 0.065, 0.55, cu, 0, 0.9, 0, 18); tubo.rotation.z = 0.8; g.add(tubo); g.add(cil(0.07, 0.07, 0.04, mt, 0.2, 1.1, 0, 18));
  return g;
}

/* ====================================== la casa ====================================== */
export function crearCasa({ scene, renderer, mobile = false }) {
  performance.mark && performance.mark('casa-ini');
  ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const raiz = new THREE.Group(); scene.add(raiz);
  const E = { raiz, pared: 'crema', piso: 'madera', ext: {}, glb: {}, f: 1 };

  /* luces: hemisferio + sol cálido con sombras suaves + relleno frío desde la ventana */
  // luz de juego móvil: principal cálida (con sombras) + relleno suave del otro lado + dos contornos (rim) detrás que recortan la silueta
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0xd8b892, 0.72);
  const key = new THREE.DirectionalLight(0xffe2bd, 2.45);
  key.position.set(-2.6, 4.0, 4.4); key.target.position.set(0, 0.6, 0); // más de costado: las sombras de los muebles caen hacia el costado y se ven (antes, de frente, quedaban tapadas por el propio mueble)
  const MAPA = mobile ? 1024 : 2048;
  key.castShadow = true; key.shadow.mapSize.set(MAPA, MAPA); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 3.2, bottom: -1.6, near: 1, far: 14 }); key.shadow.camera.updateProjectionMatrix();
  const fill = new THREE.DirectionalLight(0xfff0e4, 1.0); fill.position.set(2.6, 1.5, 5.0); fill.target.position.set(0, 0.8, 0.3); // relleno: levanta la sombra de la cara sin lavarla
  const rim = new THREE.DirectionalLight(0xcfe4ff, 1.2); rim.position.set(2.4, 2.6, -3.0); rim.target.position.set(0, 0.9, 0.35); // contorno frío, derecha
  const rim2 = new THREE.DirectionalLight(0xffd8c2, 0.9); rim2.position.set(-2.6, 2.2, -3.0); rim2.target.position.set(0, 0.9, 0.35); // contorno cálido, izquierda
  const lampL = new THREE.PointLight(0xffc98a, 0, 6, 2);
  raiz.add(hemi, key, key.target, fill, fill.target, rim, rim.target, rim2, rim2.target, lampL);
  renderer.shadowMap.autoUpdate = false; // el mapa de sombras NO se recalcula cada cuadro: sólo cuando se mueve la mascota (E.sombra) o cambia la casa (E.sombraSucia)

  /* paredes */
  const matPared = M('#ffffff', { rough: 0.95, env: 0.2 }), matZoc = M('#ffffff', { rough: 0.6, env: 0.3 });
  const pared = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.55), matPared); pared.position.set(0, 1.05 + 4.55 / 2, -1.9); pared.receiveShadow = true; raiz.add(pared);
  const zoc = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.0), matZoc); zoc.position.set(0, 0.5, -1.899); zoc.receiveShadow = true; raiz.add(zoc);
  const molduras = M('#f4ece0', { rough: 0.45, env: 0.35 });
  raiz.add(caja(9, 0.16, 0.05, molduras, 0, 0.08, -1.875), caja(9, 0.05, 0.07, molduras, 0, 1.0, -1.865), caja(9, 0.04, 0.05, molduras, 0, 0.17, -1.87));
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), M('#ffffff', { rough: 0.8, env: 0.3 })); piso.rotation.x = -Math.PI / 2; piso.position.set(0, 0, 2.1); piso.receiveShadow = true; raiz.add(piso);

  /* ventana */
  const ventana = crearVentana(); ventana.position.set(0, 2.85, -1.86); raiz.add(ventana); E.ventana = ventana;
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshBasicMaterial({ map: texSombraLuz(), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  patch.rotation.x = -Math.PI / 2; patch.rotation.z = 0.12; patch.position.set(0.5, 0.012, -0.55); raiz.add(patch);

  /* muebles fijos */
  const sofa = crearSofa(); sofa.position.set(0.82, 0, -1.42); raiz.add(sofa); E.sofa = sofa;
  const estante = crearEstante(); estante.position.set(-1.12, 0, -1.7); raiz.add(estante); E.estante = estante;
  const cuadros = new THREE.Group();
  const f1 = marco(0.4, 0.5, texArte(0)); f1.position.set(0.55, 1.78, -1.86); const f2 = marco(0.3, 0.4, texArte(1), '#c39a62'); f2.position.set(1.0, 1.96, -1.86); const f3 = marco(0.22, 0.3, texArte(2), '#d9a441'); f3.position.set(1.32, 1.7, -1.86);
  cuadros.add(f1, f2, f3); raiz.add(cuadros); E.cuadros = cuadros;
  const baul = crearBaul(); baul.position.set(1.0, 0, 0.62); baul.rotation.y = -0.35; raiz.add(baul); E.baul = baul;

  /* decoración activable (tienda) */
  const alf = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.75), new THREE.MeshStandardMaterial({ map: texAlfombra(), transparent: true, roughness: 0.98, alphaTest: 0.02 })); alf.rotation.x = -Math.PI / 2; alf.position.set(0, 0.008, 0.45); alf.receiveShadow = true; alf.name = 'alfombra';
  const alfG = new THREE.Group(); alfG.add(alf); raiz.add(alfG);
  const plantaG = planta(1.5, 0); plantaG.position.set(-1.62, 0, -1.2); raiz.add(plantaG);
  const lamp = crearLampara(); lamp.position.set(1.72, 0, -1.55); raiz.add(lamp);
  const cama = crearCama(); cama.position.set(-0.5, 0, -0.15); cama.scale.setScalar(1.2); raiz.add(cama);
  const puf = crearPuf(); puf.position.set(-1.2, 0, 0.3); raiz.add(puf);
  const pelota = crearPelota(); pelota.position.set(0.55, 0, 1.2); raiz.add(pelota);
  const cactusG = cactus(1.5); cactusG.position.set(-0.4, 0, -1.6); raiz.add(cactusG);
  const tele = crearTelescopio(); tele.position.set(-1.9, 0, -0.7); tele.rotation.y = 0.5; raiz.add(tele);
  E.deco = { alfombra: alfG, planta: plantaG, lampara: lamp, posters: cuadros, cama, puf, pelota, cactus: cactusG, telescopio: tele };
  E.cama = { x: cama.position.x, z: cama.position.z };
  Object.defineProperty(E, 'hayCama', { get: () => cama.visible || !!(E.glb && E.glb.cama && E.glb.cama.w.visible) }); // la propia o la 3D que la reemplaza
  const glowL = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: texGlow(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 }));
  glowL.position.set(0, 1.47, 0.12); lamp.add(glowL);
  lampL.position.set(1.72, 1.45, -1.3);

  /* oclusión ambiental barata: manchas suaves bajo cada mueble + rincones oscuros (3 texturas chicas, ~14 quads) */
  const matAO = (map, op) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const aoPlano = (tipo, x, z, w, d, op, rot = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matAO(texAO(tipo), op)); m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, 0.0145, z); m.renderOrder = 2; raiz.add(m); return m; };
  E.ao = {
    sofa: aoPlano('rect', 0.82, -1.36, 2.6, 1.45, 0.8), estante: aoPlano('rect', -1.12, -1.55, 1.55, 0.8, 0.75), baul: aoPlano('rect', 1.0, 0.62, 1.35, 1.0, 0.72, 0.35),
    cama: aoPlano('blob', -0.5, -0.15, 1.8, 1.8, 0.8), puf: aoPlano('blob', -1.2, 0.3, 0.9, 0.9, 0.7), pelota: aoPlano('blob', 0.55, 1.2, 0.46, 0.46, 0.7), planta: aoPlano('blob', -1.62, -1.2, 0.8, 0.8, 0.7),
    lampara: aoPlano('blob', 1.72, -1.55, 0.7, 0.7, 0.65), cactus: aoPlano('blob', -0.4, -1.6, 0.5, 0.5, 0.65), telescopio: aoPlano('blob', -1.9, -0.7, 1.0, 1.0, 0.45),
  };
  { // rincón de piso con pared y rincón de pared con el techo (la cámara no ve más arriba de ~y 3,9)
    const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.95), matAO(texDegrade(0.62, 0, true), 1)); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.0135, -1.9 + 0.475); p.renderOrder = 2; raiz.add(p);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.9), matAO(texDegrade(0.5, 0, true), 1)); t.position.set(0, 3.55 + 0.95 + 0.0, -1.893); t.renderOrder = 2; raiz.add(t);
    const z = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.55), matAO(texDegrade(0, 0.5, true), 1)); z.position.set(0, 1.03 + 0.275, -1.862); z.renderOrder = 2; raiz.add(z); // sombra de la moldura del zócalo sobre la pared
    E.aoRincon = [p, t, z];
  }

  /* pared / piso (propios o los de casa/pared.jpg y casa/piso.jpg si existen) */
  function ponerPared(id) {
    const p = PAREDES[id] || PAREDES.crema; E.pared = PAREDES[id] ? id : 'crema';
    const a = texPared(p), z = texZocalo(p);
    for (const k of ['map', 'bumpMap']) { if (matPared[k]) matPared[k].dispose(); if (matZoc[k]) matZoc[k].dispose(); }
    if (E.ext.pared && E.pared === 'crema') { matPared.map = E.ext.pared; matPared.bumpMap = null; } else { matPared.map = a.map; matPared.bumpMap = a.bump; matPared.bumpScale = 1.2; }
    matZoc.map = z.map; matZoc.bumpMap = z.bump; matZoc.bumpScale = 2.2;
    matPared.needsUpdate = matZoc.needsUpdate = true;
  }
  function ponerPiso(id) {
    const P = PISOS[id] ? id : 'madera'; E.piso = P;
    const t = texPiso(P), m = piso.material;
    for (const k of ['map', 'roughnessMap', 'bumpMap']) if (m[k]) m[k].dispose();
    if (E.ext.piso && P === 'madera') { m.map = E.ext.piso; m.roughnessMap = null; m.bumpMap = null; } else { m.map = t.map; m.roughnessMap = t.rough; m.bumpMap = t.bump; m.bumpScale = 1.5; }
    m.needsUpdate = true;
  }
  ponerPared('crema'); ponerPiso('madera');

  /* GLB opcionales: casa/<nombre>.glb reemplaza al mueble propio; casa/piso.jpg y casa/pared.jpg a las texturas de base */
  const existe = async (url) => { try { const r = await fetch(url, { method: 'HEAD', cache: 'no-cache' }); const t = r.headers.get('content-type') || ''; return r.ok && !t.includes('text/html'); } catch { return false; } };
  E.cargarExternos = async () => {
    const res = { piso: false, pared: false, glb: [] };
    const tl = new THREE.TextureLoader();
    for (const [k, url] of [['piso', 'casa/piso.jpg'], ['pared', 'casa/pared.jpg']]) {
      if (!(await existe(url))) continue;
      try { const t = await tl.loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; if (k === 'piso') t.repeat.set(3, 3); else t.repeat.set(3, 1.6); E.ext[k] = t; res[k] = true; } catch { /* sigue con la propia */ }
    }
    if (res.piso) ponerPiso(E.piso); if (res.pared) ponerPared(E.pared);
    const map = { sofa, estante, ventana, alfombra: alfG, lampara: lamp, cama, baul, planta: plantaG, cuadros };
    const gl = new GLTFLoader();
    await Promise.all(CASA_GLB.map(async (nombre) => { // en paralelo: uno por uno tardaba varios segundos
      if (!(await existe(`casa/${nombre}.glb`))) return;
      try {
        const g = await gl.loadAsync(`casa/${nombre}.glb`), propio = map[nombre];
        const box0 = new THREE.Box3().setFromObject(propio), sz0 = box0.getSize(new THREE.Vector3()), c0 = box0.getCenter(new THREE.Vector3());
        const m = g.scene; m.updateMatrixWorld(true);
        let b1 = new THREE.Box3().setFromObject(m), sz1 = b1.getSize(new THREE.Vector3());
        // los GLB generados vienen mirando de costado: si el largo está en z y el mueble propio lo tiene en x, se gira 90°
        const r0 = sz0.x / (sz0.z || 1), r1 = sz1.x / (sz1.z || 1);
        if ((r0 - 1) * (r1 - 1) < 0 && Math.abs(r1 - 1) > 0.2) { m.rotation.y = GIRO_GLB[nombre] ?? -Math.PI / 2; m.updateMatrixWorld(true); b1 = new THREE.Box3().setFromObject(m); sz1 = b1.getSize(new THREE.Vector3()); }
        const c1 = b1.getCenter(new THREE.Vector3());
        const s = Math.min(sz0.x / (sz1.x || 1), sz0.y / (sz1.y || 1), sz0.z / (sz1.z || 1)) * 1.0;
        const w = new THREE.Group(); w.add(m); m.scale.setScalar(s); m.position.set(-c1.x * s, -b1.min.y * s, -c1.z * s); w.position.set(c0.x, box0.min.y, c0.z);
        m.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((mt) => { if (mt && mt.envMapIntensity !== undefined) mt.envMapIntensity = 0.4; }); } });
        propio.visible = false; propio.userData.reemplazado = true; w.userData.glbDe = nombre; raiz.add(w); E.glb[nombre] = { propio, w }; res.glb.push(nombre);
      } catch (e) { console.warn('[casa] glb', nombre, e && e.message); }
    }));
    E.aplicar(E.estado);
    return res;
  };

  /* qué hay puesto (S.casa) */
  E.estado = null;
  E.aplicar = (c) => {
    if (!c) return; E.estado = c;
    if (c.pared !== E.pared) ponerPared(c.pared); if ((c.piso || 'madera') !== E.piso) ponerPiso(c.piso || 'madera');
    for (const k in E.deco) {
      const on = c.tengo.includes(k) && !c.off.includes(k), nm = k === 'posters' ? 'cuadros' : k === 'cactus' ? '' : k;
      const g = E.deco[k]; const gl = E.glb[nm];
      if (gl) { gl.propio.visible = false; gl.w.visible = on; } else g.visible = on;
    }
    for (const k in E.ao) if (E.deco[k]) E.ao[k].visible = c.tengo.includes(k) && !c.off.includes(k);
    E.luz(E.f); sucia = true;
  };

  /* sombras: el mapa se recalcula sólo cuando hace falta */
  let sucia = true, acc = 99, nivelSombra = 0;
  E.sombraSucia = () => { sucia = true; };
  E.sombra = (dt, dinamico) => { // dinamico: la mascota se está moviendo (si no, su pose casi no cambia: se actualiza mucho menos)
    acc += dt;
    const iv = nivelSombra ? (dinamico ? 0.048 : 0.17) : (dinamico ? 0.031 : 0.1);
    if (sucia || acc >= iv) { renderer.shadowMap.needsUpdate = true; acc = 0; sucia = false; }
  };
  E.calidadSombra = (n) => { // 0: completa; 1: mapa a la mitad y menos actualizaciones (calidad adaptativa)
    nivelSombra = n; const t = n ? MAPA / 2 : MAPA;
    if (key.shadow.mapSize.x !== t) { key.shadow.mapSize.set(t, t); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } }
    sucia = true;
  };

  /* día / noche (f: 1 = día, 0 = noche) */
  const vid = ventana.userData;
  E.luz = (f) => {
    E.f = f; const lampOn = !E.estado || (E.estado.tengo.includes('lampara') && !E.estado.off.includes('lampara'));
    const dia = f > 0.6, k = f;
    hemi.intensity = lerp(0.2, 0.72, k); hemi.color.set(dia ? 0xfff4e6 : 0x8e9bd0);
    key.intensity = lerp(0.12, 2.45, k); key.color.set(dia ? 0xffe2bd : 0x7f90d8);
    fill.intensity = lerp(0.25, 1.0, k); rim2.intensity = lerp(0.2, 0.9, k);
    rim.intensity = lerp(1.15, 1.2, k); rim.color.set(dia ? 0xcfe4ff : 0x9fb4f0); // de noche el contorno hace también de luz de luna (antes era una luz aparte)
    lampL.intensity = lampOn ? lerp(11, 0, k * k) : 0; lampL.color.set(0xffc98a);
    glowL.material.opacity = lampOn ? lerp(0.9, 0.0, Math.min(1, k * 1.6)) : 0;
    const ba = lamp.getObjectByName('bulbo'), pant = lamp.getObjectByName('pantalla');
    pant.material.emissiveIntensity = lerp(1.1, 0.12, k); ba.material.color.set(f < 0.6 ? '#fff0c4' : '#e9dcc0');
    const mapa = f > 0.5 ? vid.sky.dia : vid.sky.noche; if (vid.vidrio.material.map !== mapa) { vid.vidrio.material.map = mapa; vid.vidrio.material.needsUpdate = true; }
    vid.gl.material.opacity = lerp(0.04, 0.5, k); patch.material.opacity = lerp(0, 0.2, k * k);
    renderer.toneMappingExposure = lerp(0.92, 1.05, k);
  };
  E.luz(1);

  const _n = vid.nieve;
  E.animar = (dt, t) => {
    const { pos, vel, n, pts, w, h } = _n;
    for (let i = 0; i < n; i++) { pos[i * 3 + 1] -= vel[i] * dt; pos[i * 3] += Math.sin(t * 1.1 + i) * 0.004; if (pos[i * 3 + 1] < -h / 2) { pos[i * 3 + 1] = h / 2; pos[i * 3] = (Math.random() - 0.5) * w; } }
    pts.geometry.attributes.position.needsUpdate = true;
    const pl = E.estante.userData.plantas; if (pl) for (const p of pl) { const hj = p.userData.hojas; if (hj) hj.rotation.z = Math.sin(t * 1.2) * 0.01; }
  };
  // compila los shaders en paralelo (sin trabar el hilo principal) y sube las texturas de a 2 por cuadro, antes del primer dibujo
  const subidas = new Set();
  E.precalentar = (cam) => {
    try { if (renderer.compileAsync) renderer.compileAsync(scene, cam).catch(() => {}); } catch (e) { /* se compila en el primer dibujo */ }
    const cola = [];
    raiz.traverse((o) => { if (o.visible !== false && o.material) for (const m of [].concat(o.material)) for (const k in m) { const v = m[k]; if (v && v.isTexture && !subidas.has(v)) { subidas.add(v); cola.push(v); } } });
    const paso = () => { for (let i = 0; i < 2 && cola.length; i++) { try { renderer.initTexture(cola.shift()); } catch (e) { cola.length = 0; } } if (cola.length) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    return cola.length;
  };
  performance.mark && performance.mark('casa-lista');
  E.contar = () => { let n = 0, tri = 0; raiz.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) { let v = true, p = o; while (p) { if (p.visible === false) v = false; p = p.parent; } if (v) { n++; const g = o.geometry; const idx = g.index ? g.index.count : g.attributes.position.count; tri += (idx / 3) * (o.isInstancedMesh ? o.count : 1); } } }); return { mallas: n, triangulos: Math.round(tri) }; };
  return E;
}
