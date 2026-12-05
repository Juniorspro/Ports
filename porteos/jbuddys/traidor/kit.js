// kit.js — lo común de los cortos nuevos (mismo motor que «El Traidor»): la tripulación, las tomas, el cuadro final,
// textos, la textura de papel y los personajes convertidos en pixel art (se renderizan chiquitos y se agrandan sin suavizar).
import * as B from './base.js';
import { crearPost } from './post.js';
import { dibujarLetras } from './letras.js';
const { THREE, esc, cam, ren, W, H, out, gO, atras, gA, V3, cl, mascara } = B;

export async function fuentes(lista) {
  await Promise.all(lista.map(([n, f]) => { const ff = new FontFace(n, `url(f/${f})`); document.fonts.add(ff); return ff.load().catch(() => null); }));
}

// la tripulación de Júpiter 2011 (muñequitos de JBuddys)
export async function tripulacion(alto = 0.95) {
  const ns = ['astronauta_pelado', 'astronauta_serio', 'astronauta_colorado', 'astronauta_lentes', 'astronauta_sonriente'];
  const gs = await Promise.all(ns.map((n) => B.cargar('../glb/' + n + '.glb')));
  const [MA, TR, JO, KR, SP] = gs.map((g) => B.personaje(g, alto));
  return { MA, TR, JO, KR, SP, todos: [MA, TR, JO, KR, SP], gltf: gs };
}

// ---------- textos ----------
export function redondo(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function texto(g, s, x, y, tam, col = '#fff', fuente = 'Anton', al = 'center', borde = null, bw = 0.12) {
  g.font = `${tam}px ${fuente}`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (borde) { g.strokeStyle = borde; g.lineWidth = tam * bw; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y);
}

// ---------- papel: grano, fibras y recortes con borde blanco y sombra ----------
export const papelTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const im = g.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) { const x = i % 512, y = (i / 512) | 0; const v = 214 + (B.fbm(x / 9, y / 9, 3) - 0.5) * 50 + (B.hsh(x, y) - 0.5) * 22; im.data[i * 4] = v; im.data[i * 4 + 1] = v * 0.985; im.data[i * 4 + 2] = v * 0.95; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); g.strokeStyle = 'rgba(120,100,80,0.10)'; g.lineWidth = 1; for (let k = 0; k < 260; k++) { const x = B.azar(k) * 512, y = B.azar(k + 9) * 512, a = B.azar(k + 3) * 6.3, l = 6 + B.azar(k + 5) * 22; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return c; })();
let _pat = null;
export function granoPapel(g, a = 0.32) { if (!_pat) _pat = g.createPattern(papelTex, 'repeat'); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.fillStyle = _pat; g.fillRect(0, 0, W, H); g.restore(); }
// un recorte: dibujá la forma con f(g) (un path); queda relleno, con borde de papel y sombra
export function recorte(g, f, col, { sombra = 10, borde = 5, bordeCol = '#fffaf0', textura = true } = {}) {
  g.save(); g.beginPath(); f(g); g.shadowColor = 'rgba(40,20,10,0.38)'; g.shadowBlur = sombra * 1.6; g.shadowOffsetX = sombra * 0.5; g.shadowOffsetY = sombra * 0.8;
  g.fillStyle = col; g.fill(); g.shadowColor = 'transparent'; if (borde) { g.lineWidth = borde; g.strokeStyle = bordeCol; g.lineJoin = 'round'; g.stroke(); }
  if (textura) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.35; if (!_pat) _pat = g.createPattern(papelTex, 'repeat'); g.fillStyle = _pat; g.fill(); } // (sin clip: rellenar la misma forma)
  g.restore();
}
// borde irregular de papel cortado a mano (para colinas, nubes, carteles)
export function linea(g, pts, tem = 4, sem = 1) { pts.forEach(([x, y], i) => { const dx = (B.azar(i * 3.1 + sem) - 0.5) * tem, dy = (B.azar(i * 5.7 + sem) - 0.5) * tem; i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy); }); }

// ---------- los personajes en pixel art ----------
const escS = new THREE.Scene(); escS.add(new THREE.HemisphereLight('#ffffff', '#6a5a7a', 2.4)); { const d = new THREE.DirectionalLight('#fff4e6', 2.6); d.position.set(1.5, 2.5, 3); escS.add(d); }
const camS = new THREE.PerspectiveCamera(26, 1, 0.05, 50), rtS = new THREE.WebGLRenderTarget(16, 16); let bufS = new Uint8Array(4);
// p: personaje (ya posado); devuelve un lienzo w×h (+borde) con colores reducidos y contorno oscuro
export function pixelar(p, { w = 44, h = 64, giro = 0.35, dist = 3.3, alto = 0.5, fov = 26, niveles = 7, contorno = '#1d1426', cara = false } = {}) {
  const padre = p.raiz.parent, pos = p.raiz.position.clone(), rotY = p.raiz.rotation.y, vis = p.raiz.visible;
  escS.add(p.raiz); p.raiz.position.set(0, 0, 0); p.raiz.rotation.y = giro; p.raiz.visible = true; p.raiz.updateMatrixWorld(true);
  camS.aspect = w / h; camS.fov = fov; camS.updateProjectionMatrix(); camS.position.set(0, alto, dist); camS.lookAt(0, alto, 0);
  if (rtS.width !== w || rtS.height !== h) rtS.setSize(w, h); if (bufS.length !== w * h * 4) bufS = new Uint8Array(w * h * 4);
  const cc = ren.getClearColor(new THREE.Color()), ca = ren.getClearAlpha();
  ren.setRenderTarget(rtS); ren.setClearColor(0x000000, 0); ren.clear(); ren.render(escS, camS); ren.readRenderTargetPixels(rtS, 0, 0, w, h, bufS); ren.setRenderTarget(null); ren.setClearColor(cc, ca);
  if (padre) padre.add(p.raiz); p.raiz.position.copy(pos); p.raiz.rotation.y = rotY; p.raiz.visible = vis;
  const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2; const g = c.getContext('2d'), im = g.createImageData(w + 2, h + 2), d = im.data;
  const q = (v) => { const s = Math.pow(v / 255, 1 / 2.2); return Math.round(Math.round(cl(s * 1.06 - 0.02) * (niveles - 1)) / (niveles - 1) * 255); };
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : bufS[((h - 1 - y) * w + x) * 4 + 3];
  const oc = new THREE.Color(contorno);
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { const k = ((y + 1) * (w + 2) + (x + 1)) * 4;
    if (A(x, y) > 110) { const s = ((h - 1 - y) * w + x) * 4; d[k] = q(bufS[s]); d[k + 1] = q(bufS[s + 1]); d[k + 2] = q(bufS[s + 2]); d[k + 3] = 255; }
    else if (A(x - 1, y) > 110 || A(x + 1, y) > 110 || A(x, y - 1) > 110 || A(x, y + 1) > 110) { d[k] = oc.r * 255; d[k + 1] = oc.g * 255; d[k + 2] = oc.b * 255; d[k + 3] = 255; } }
  g.putImageData(im, 0, 0); return c;
}
// dibuja un sprite agrandado sin suavizar, como calcomanía de papel (borde blanco + sombra)
export function calco(g, spr, x, y, esc_ = 8, { borde = 2.2, sombra = true, rot = 0, alfa = 1, negro = false } = {}) {
  const w = spr.width * esc_, h = spr.height * esc_; let fuente = spr;
  if (negro) { const c = document.createElement('canvas'); c.width = spr.width; c.height = spr.height; const k = c.getContext('2d'); k.drawImage(spr, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#0a0a0a'; k.fillRect(0, 0, c.width, c.height); fuente = c; }
  const bl = document.createElement('canvas'); bl.width = spr.width; bl.height = spr.height; const kb = bl.getContext('2d'); kb.drawImage(spr, 0, 0); kb.globalCompositeOperation = 'source-in'; kb.fillStyle = '#fffaf0'; kb.fillRect(0, 0, bl.width, bl.height);
  g.save(); g.globalAlpha = alfa; g.translate(x, y); g.rotate(rot); g.imageSmoothingEnabled = false;
  if (sombra) { g.save(); g.globalAlpha = alfa * 0.35; g.filter = 'blur(6px)'; g.drawImage(bl, -w / 2 + 8, -h / 2 + 12, w, h); g.restore(); g.globalCompositeOperation = 'source-over'; }
  if (borde) for (let a = 0; a < 8; a++) { const dx = Math.cos(a * 0.785) * borde * esc_, dy = Math.sin(a * 0.785) * borde * esc_; g.drawImage(bl, -w / 2 + dx, -h / 2 + dy, w, h); }
  g.drawImage(fuente, -w / 2, -h / 2, w, h); g.restore();
}

// ---------- el corto: tomas + cuadro ----------
export function crearCorto(info) {
  const POST = crearPost(ren, esc, cam, W, H);
  const FX0 = { grado: 'cuarto', mb: [0, 0], sol: [0, 0, 0], bloom: 0.3, umbral: 0.9, radio: 0.5 };
  const S = { fx: { ...FX0 }, sujetos: [], ui: [], d2: null, usar3d: true };
  const TOMAS = []; const toma = (n, t0, t1, f) => TOMAS.push({ n, t0, t1, f });
  function arrancar({ reset, ui, letras }) {
    window.INFO = info;
    window.cuadro = (t, crudo) => {
      S.fx = { ...FX0 }; S.sujetos = []; S.ui = []; S.d2 = null; S.usar3d = true;
      if (reset) reset(t);
      const tm = TOMAS.find((x) => t >= x.t0 && t < x.t1) || TOMAS[TOMAS.length - 1]; tm.f(t - tm.t0, t);
      gO.globalCompositeOperation = 'source-over'; gO.globalAlpha = 1; gO.filter = 'none';
      if (S.usar3d) { POST.aplicar(S.fx, t); ren.setRenderTarget(null); POST.comp.render(); gO.imageSmoothingQuality = 'high'; gO.drawImage(ren.domElement, 0, 0, W, H); }
      else { gO.fillStyle = '#000'; gO.fillRect(0, 0, W, H); }
      if (S.d2) { gO.save(); S.d2(gO, t); gO.restore(); }
      if (letras) { gA.clearRect(0, 0, W, H); const hay = dibujarLetras(gA, gO, t, 'atras', letras);
        if (hay && S.sujetos.length && S.usar3d) { const m = mascara(S.sujetos); gA.globalCompositeOperation = 'destination-out'; gA.drawImage(m, 0, 0, W, H); gA.globalCompositeOperation = 'source-over'; }
        if (hay) gO.drawImage(atras, 0, 0); dibujarLetras(gO, gO, t, 'adelante', letras); }
      if (ui) for (const u of S.ui) { gO.save(); ui(gO, u, t); gO.restore(); }
      return crudo ? out : out.toDataURL('image/jpeg', 0.9);
    };
    window.listo = true;
  }
  return { POST, S, toma, TOMAS, arrancar, FX0 };
}
