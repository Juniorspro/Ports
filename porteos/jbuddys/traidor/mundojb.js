// «Mundo JBuddys» (9:16, 50 s): el tráiler de lo nuevo de JBuddys, dibujado por el mismo Mundo de la app (mundo/mundo.js
// en modo render: sin interfaz y con la cámara y los controles del guion) y las peleas de verdad (mundo/pelea.js).
//  0–5   vuelo de dron del lago a la aldea · título
//  5–10  corre por la plaza hacia la cámara, salta y se desliza (el de CoD)
//  10–14 primera persona: camina hacia la cabaña y mira la torre
//  14–21 encuentra a Messi salvaje: la pelea (intro, un ataque cada uno)
//  21.6  la ULTI de El Traidor: la pantalla se quiebra y aparece Júpiter
//  29.4  la ULTI de Messi: «La final», el estadio
//  37.2  galería de dominios (MrBeast, Steve, Hello Kitty, No Signal, Marshmello, Pusheen)
//  45    ganó: baile, papelitos y el cierre «Jugá ya»
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
import { abrirMundo } from '../mundo/mundo.js';
import { escenaDominio, DOMINIOS, Chispas, precargarDominios } from '../mundo/pelea.js';
import { MASCOTAS } from '../mascotas.js';

const W = 1080, H = 1920, FPS = 30, DUR = 50;
const V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const eio = (t) => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, eout = (t) => 1 - Math.pow(1 - cl(t), 3);
const rebote = (t) => { t = cl(t); const c = 1.70158 * 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
window.INFO = { titulo: 'Mundo JBuddys', dur: DUR, cancionDesde: 0, cancionHasta: 1e9, sfx: 'sfx_mundo.mp3', aviso: 'No hace falta elegir canción: la música (Kevin MacLeod) y los efectos ya vienen' };

const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out); const g = out.getContext('2d');
await Promise.all([['Anton', 'xAntonSC.woff2'], ['Lilita', 'xLilitaOne.ttf']].map(([n, f]) => { const ff = new FontFace(n, `url(f/${f})`); document.fonts.add(ff); return ff.load().catch(() => null); }));
const M = (id) => MASCOTAS.find((m) => m.id === id), MIO = M('astronauta_serio'), RIV = M('messi');
const viñeta = (() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); const gr = x.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.5, H * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.38)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); return c; })();

// ---------- el mundo ----------
let MW = null, A = null, tSim = -1;
async function crear() {
  MW = await abrirMundo({ render: { w: W, h: H }, skin: 'Astronauta', mascota: { id: MIO.id, nombre: MIO.nombre, glb: MIO.fases[2], fase: 3, nv: 24, fu: 40, df: 30 },
    salvajes: [{ id: 'messi', nombre: 'Messi', glb: RIV.fases[2], f: 2, nv: 22, pos: [-58, 38] }] });
  A = MW.render; tSim = -1; hecho.clear();
}
// ---------- la galería de dominios ----------
const GAL = ['mrbeast', 'steve_minecraft', 'hello_kitty', 'no_signal', 'marshmello', 'pusheen'], T_GAL = 37.2, D_GAL = 1.3;
const galEsc = new THREE.Scene(), galCam = new THREE.PerspectiveCamera(52, W / H, 0.1, 400), galItems = [];
galEsc.add(new THREE.HemisphereLight('#ffffff', '#8090a0', 1.6)); { const d = new THREE.DirectionalLight('#fff4e0', 2.2); d.position.set(3, 6, 5); galEsc.add(d); }
const galChispas = new Chispas(galEsc, 500);
async function prepararGaleria() {
  const ld = new GLTFLoader();
  for (const id of GAL) {
    const { grupo, cielo, piso } = escenaDominio(id); grupo.visible = false; galEsc.add(grupo);
    let jb = null;
    try { const gl = await ld.loadAsync('../' + M(id).fases[2]); const m = SU.clone(gl.scene); m.updateMatrixWorld(true);
      m.traverse((x) => { if (x.isSkinnedMesh) { x.skeleton.update(); x.computeBoundingBox(); } if (x.isMesh) x.frustumCulled = false; });
      const b = new THREE.Box3().setFromObject(m, true), sz = b.getSize(new V3()), c = b.getCenter(new V3()), k = 1.7 / Math.max(1e-3, sz.y);
      m.position.sub(new V3(c.x, b.min.y, c.z)); const cu = new THREE.Group(); cu.add(m); cu.scale.setScalar(k); grupo.add(cu);
      const mx = new THREE.AnimationMixer(m), bs = gl.animations.filter((a) => a.name.startsWith('baile_')); const cl0 = bs[(GAL.indexOf(id) * 3) % Math.max(1, bs.length)] || gl.animations[0]; if (cl0) mx.clipAction(cl0).play();
      jb = { cu, mx }; } catch { jb = null; }
    galItems.push({ id, grupo, cielo, piso, jb, dm: DOMINIOS[id] });
  }
}

// ---------- el guion ----------
const hecho = new Set(), una = (k, f) => { if (!hecho.has(k)) { hecho.add(k); f(); } };
const bez = (a, b, c, d, t) => { const u = 1 - t; return new V3().addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t); };
const CAB = 0.4;
function dirigir(t) {
  const c = A.ctl, yo = A.yo;
  if (t < 5) {
    una('ini', () => { MW.depurar.ir(-4.1, -13, 0); yo.yaw = 0; });
    const k = eio(t / 5);
    c.cam = { pos: bez(new V3(-170, 60, 150), new V3(-110, 48, 80), new V3(-30, 26, 50), new V3(-3.2, 4.2, 4.5), k), mira: new V3().lerpVectors(new V3(-112, 0, 74), new V3(-4.1, 1.6, -13), eio(cl((t - 1) / 4))), fov: lerp(60, 50, k) };
    c.dir = null;
  } else if (t < 10) {
    una('corre', () => { c.dir = new V3(0, 0, 1); c.l = 1; });
    if (t > 6.3) una('salta', () => { c.salto = true; }); if (t > 8.0) una('desliza', () => { c.desl = true; });
    const p = yo.pos, baja = cl((t - 8) / 0.3) * (1 - cl((t - 9.1) / 0.4));
    c.cam = { pos: new V3(p.x + 1.1 - baja * 0.4, p.y + lerp(1.35, 0.55, baja), p.z + lerp(4.8, 3.6, baja)), mira: new V3(p.x, p.y + lerp(1.1, 0.55, baja), p.z), fov: 55 };
  } else if (t < 14) {
    una('fp', () => { c.cam = null; c.dir = null; MW.depurar.ir(Math.sin(CAB) * 19, Math.cos(CAB) * 19, CAB + Math.PI); A.fp(true); c.camPitch = -0.06; });
    const giro = eio(cl((t - 12.6) / 1.3)), torre = Math.atan2(-(Math.sin(2.0) * 33 - yo.pos.x), -(Math.cos(2.0) * 33 - yo.pos.z));
    let d = torre - (CAB + Math.PI); d = Math.atan2(Math.sin(d), Math.cos(d)); c.camYaw = CAB + Math.PI + d * giro;
    c.dir = t < 12.6 ? new V3(Math.sin(CAB), 0, Math.cos(CAB)) : null; c.l = 0.55;
  } else {
    una('pelea', () => { c.dir = null; c.camYaw = null; c.camPitch = null; A.fp(false); MW.depurar.retarSalvaje(); const p = A.pelea(); if (p) p.o.bot = false; });
    const p = A.pelea(); if (!p) return;
    if (t > 17.0) una('a1', () => p.atacar(true, 1, 9, false));
    if (t > 19.0) una('a2', () => p.atacar(false, 2, 16, false));
    if (t > 21.6) una('u1', () => { p.a.en = 3; p.atacar(true, 3, 38, false); });
    if (t > 29.4) una('u2', () => { p.b.en = 3; p.atacar(false, 3, 30, false); });
    if (t > 45.0) una('gana', () => { p.b.vida = 0; p.terminar(true, ''); });
  }
}

// ---------- lo que va encima (letras, franjas, destellos) ----------
function texto(s, x, y, tam, { fuente = 'Lilita', col = '#fff', glow = null, borde = 0, sombra = true, al = 'center', alfa = 1 } = {}) {
  g.save(); g.globalAlpha = alfa; g.font = `${tam}px ${fuente}`; g.textAlign = al; g.textBaseline = 'middle';
  if (glow) { g.shadowColor = glow; g.shadowBlur = tam * 0.45; g.fillStyle = col; g.fillText(s, x, y); }
  g.shadowColor = sombra ? 'rgba(0,0,0,.45)' : 'transparent'; g.shadowBlur = sombra ? tam * 0.18 : 0; g.shadowOffsetY = sombra ? tam * 0.06 : 0;
  if (borde) { g.lineWidth = borde; g.strokeStyle = 'rgba(10,20,40,.85)'; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y); g.restore();
}
function pastilla(s, x, y, tam, alfa = 1) {
  g.save(); g.globalAlpha = alfa; g.font = `${tam}px Lilita`; const w = g.measureText(s).width + tam * 1.1, h = tam * 1.6;
  g.fillStyle = 'rgba(10,22,48,.55)'; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y + tam * 0.04); g.restore();
}
const LEYENDAS = [[5.3, 9.7, 'Corré, saltá y deslizate', 'Mundo abierto en tu celu'], [10.3, 13.8, 'Primera y tercera persona', 'Aldea, lago, bosque y molino'], [14.3, 16.8, 'Retá JBuddys salvajes', 'Peleas por turnos'],
  [29.4, 31.2, 'Cada JBuddy tiene su ulti', 'y su propio dominio']];
function encima(t, p) {
  // (franjas de cine)
  const bk = p ? p.bandasK : 0; if (bk > 0.01) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H * 0.1 * bk); g.fillRect(0, H - H * 0.1 * bk, W, H * 0.1 * bk); }
  // (destello)
  if (p && p.fl.a > 0.01) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = cl(p.fl.a); g.fillStyle = p.fl.c; g.fillRect(0, 0, W, H); g.restore(); }
  // (los números del daño)
  if (p) for (const n of p.nums) { const v = n.p.clone(); v.y += n.t * 0.6; v.project(A.cam); if (v.z > 1) continue;
    const s = n.t < 0.15 ? 0.4 + n.t / 0.15 * 0.9 : 1.3 - Math.min(0.3, (n.t - 0.15) * 1.2), al = n.t > 1.1 ? 1 - (n.t - 1.1) / 0.4 : 1;
    texto(n.el.textContent, (v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H, (n.el.classList.contains('gr') ? 150 : 100) * s, { fuente: 'Lilita', col: n.el.style.color || '#fff', borde: 10, alfa: cl(al) }); }
  // (el cartel del ataque o de la ulti)
  if (p && p.tit) { const k = (p.t - p.tit.t0) / p.tit.dur; if (k >= 0 && k < 1) {
    const sc = k < 0.12 ? lerp(1.6, 0.97, k / 0.12) : k < 0.2 ? lerp(0.97, 1, (k - 0.12) / 0.08) : lerp(1, 1.08, (k - 0.2) / 0.8), al = k < 0.12 ? k / 0.12 : k > 0.8 ? (1 - k) / 0.2 : 1;
    g.save(); g.translate(W / 2, H * 0.36); g.scale(sc, sc);
    const palabras = p.tit.t.split(' '), lineas = []; let l = ''; for (const w of palabras) { if ((l + ' ' + w).trim().length > 14 && l) { lineas.push(l); l = w; } else l = (l + ' ' + w).trim(); } if (l) lineas.push(l);
    const tam = p.tit.grande ? 120 : 96; lineas.forEach((ln, i) => texto(ln.toUpperCase(), 0, (i - (lineas.length - 1) / 2) * tam * 1.02, tam, { fuente: 'Anton', glow: p.tit.color, borde: 0, alfa: al }));
    if (p.tit.sub) pastilla(p.tit.sub, 0, lineas.length * tam * 0.52 + 56, 40, al);
    g.restore(); } }
  // (las leyendas del guion)
  for (const [a, b, ti, sub] of LEYENDAS) { if (t < a || t > b) continue; const k = (t - a), sale = b - t, al = Math.min(1, k / 0.25, sale / 0.3), y = H * 0.78 + (1 - eout(k / 0.4)) * 60;
    texto(ti, W / 2, y, 86, { fuente: 'Lilita', borde: 12, alfa: al, glow: '#5ec8ff' }); pastilla(sub, W / 2, y + 96, 40, al); }
  // (el título del principio y el cierre)
  const titulo = (a, b, sub) => { if (t < a || t > b) return; const k = t - a, al = Math.min(1, k / 0.3, (b - t) / 0.35), s = rebote(k / 0.6);
    g.save(); g.translate(W / 2, H * 0.3); g.scale(s, s); texto('MUNDO', 0, -110, 230, { fuente: 'Anton', glow: '#5ec8ff', alfa: al }); texto('JBUDDYS', 0, 110, 230, { fuente: 'Anton', glow: '#ff6fb0', alfa: al }); g.restore();
    pastilla(sub, W / 2, H * 0.3 + 300, 48, al); };
  titulo(0.9, 4.6, 'Nuevo en JBuddys'); titulo(45.6, 50.2, 'Jugá ya en Rezona · la app JBuddys');
  g.drawImage(viñeta, 0, 0);
}
function dibujarGaleria(t) {
  const i = cl(Math.floor((t - T_GAL) / D_GAL), 0, GAL.length - 1), it = galItems[i], k = (t - T_GAL - i * D_GAL) / D_GAL;
  galItems.forEach((x, j) => { x.grupo.visible = j === i; });
  it.cielo.material.uniforms.t.value = t; it.piso.material.uniforms.t.value = t;
  if (it.jb) it.jb.mx.update(1 / FPS);
  const a = lerp(-0.5, 0.5, k) + i * 1.1; galCam.position.set(Math.sin(a) * 4.6, lerp(1.0, 1.8, k), Math.cos(a) * 4.6); galCam.lookAt(0, 1.05, 0);
  it.cielo.material.uniforms.u0.value = 0.5 - Math.atan2(-Math.sin(a), -Math.cos(a)) / Math.PI;
  for (let n = 0; n < 4; n++) galChispas.soltar(new V3((Math.random() - 0.5) * 10, 6 + Math.random() * 3, (Math.random() - 0.5) * 10), new V3(0, -3.5, 0), it.dm.pal[n % 2], { cel: it.dm.part, tam: 0.4, dur: 2.6, vg: 3 });
  galChispas.paso(1 / FPS, A.ren, galCam);
  A.ren.render(galEsc, galCam);
  g.drawImage(A.canvas, 0, 0, W, H);
  // (el corte: un destello blanco al empezar cada uno)
  const fl = 1 - cl(k / 0.18); if (fl > 0) { g.save(); g.globalAlpha = fl * 0.85; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); }
  const nom = M(it.id).nombre, s = rebote(k / 0.35);
  g.save(); g.translate(W / 2, H * 0.2); g.scale(s, s); texto(it.dm.t.toUpperCase(), 0, 0, 104, { fuente: 'Anton', glow: it.dm.pal[0] }); g.restore();
  pastilla('Dominio de ' + nom, W / 2, H * 0.2 + 110, 44);
  g.drawImage(viñeta, 0, 0);
}

// ---------- cada cuadro ----------
window.cuadro = async (t) => {
  if (t < tSim - 1e-6 || !A) { if (MW) MW.cerrar(); await crear(); }
  const enGal = (x) => x >= T_GAL && x < 45;
  if (tSim < 0) { tSim = 0; dirigir(0); A.paso(1 / FPS, false); }
  while (tSim + 1 / FPS <= t + 1e-6) {
    tSim += 1 / FPS; dirigir(tSim); const ult = tSim + 1 / FPS > t + 1e-6;
    if (!enGal(tSim)) A.paso(1 / FPS, ult && !enGal(t));
  }
  if (tSim === 0 && t === 0) A.paso(0, true);
  g.clearRect(0, 0, W, H);
  if (enGal(t)) { dibujarGaleria(t); return out; }
  const p = A.pelea();
  g.save(); if (p && p.filtro) { g.filter = p.filtro; if (p.gl > 0) g.translate((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 10); }
  g.drawImage(A.canvas, 0, 0, W, H); g.restore();
  encima(t, p);
  return out;
};
await precargarDominios(['astronauta_serio', 'messi', 'mrbeast', 'steve_minecraft', 'hello_kitty', 'no_signal', 'marshmello', 'pusheen']);
await crear(); await prepararGaleria();
await window.cuadro(0);
window.listo = true;
