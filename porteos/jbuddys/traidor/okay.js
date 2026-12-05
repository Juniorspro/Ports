// «Okay» (9:16): la escuela en 3D (la tripulación juega en el celu en una mesa; el Traidor solo, en el fondo, como siempre:
// nadie lo nota porque así es él), la cámara entra a su pantalla —el juego de adivinar la palabra— y arranca el «ok ok ok».
// Después, el edit en papel con los personajes en pixel art, al ritmo de la letra (la canción la elige quien renderiza).
import * as B from './base.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { fuentes, tripulacion, crearCorto, redondo, texto, granoPapel, recorte, linea, pixelar, calco } from './kit.js';
import { LUCES, PUERTAS, MESA, BANCO_T, SILLAS, SOLA, RELLENO_A, ponerSilla } from './escuela.js';
const { THREE, esc, cam, ren, W, H, V3, cl, lerp, suave, eio, eout, rebote, azar, mirar, poner, clip, reposo, rot, brazos, piernas, parado, huesoPos, X, Y } = B;

await fuentes([['LeagueGothic', 'xLeagueGothic.woff2'], ['ArchivoBlack', 'xArchivoBlack.woff2'], ['RockSalt', 'xRockSalt.woff2'], ['PatrickHand', 'xPatrickHand.woff2'], ['Pixelify', 'xPixelifySans.woff2'], ['CaveatBrush', 'xCaveatBrush.woff2']]);
await document.fonts.load('200px Anton');
const INTRO = 9.0, FIN_C = 25.8, DUR = INTRO + 29.5;
const C = crearCorto({ titulo: 'Okay', dur: DUR, cancionDesde: INTRO, cancionHasta: FIN_C, sfx: 'sfx_okay.mp3', aviso: 'Canción: elegí el video o audio de «See You Again» (el edit del ok ok ok)' });
const { S, toma } = C;
const T = await tripulacion(0.95); const { MA, TR, JO, KR, SP } = T;
const CREW = [MA, JO, KR, SP];
ponerSilla(MESA.x + 0.98, MESA.z, -Math.PI / 2); // (la silla vacía de la punta: es la del Traidor)

// ---------- luz y reflejos ----------
const pm = new THREE.PMREMGenerator(ren); esc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; esc.environmentIntensity = 0.45;
const hemi = new THREE.HemisphereLight('#fff4e0', '#5a4a3a', 0.9); esc.add(hemi);
LUCES.forEach((l) => { l.intensity = 2.6; }); SOLA.intensity = 2.3; RELLENO_A.intensity = 1.3;
esc.background = new THREE.Color('#1b1410');

// ---------- los celulares (el del Traidor muestra el juego: es la misma pantalla que después llena el video) ----------
const lienzoCel = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function celular(w, h, ancho = 0.075) { const g = new THREE.Group(); const cv = lienzoCel(w, h), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const alto = ancho * h / w; const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.008, alto + 0.008, 0.008), new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.3, metalness: 0.5 })); g.add(cuerpo);
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshBasicMaterial({ map: tx, color: '#b8b8b8' })); pan.position.z = 0.0042; g.add(pan);
  const luz = new THREE.PointLight('#9ec8ff', 0.06, 0.5, 2); luz.position.z = 0.06; g.add(luz); esc.add(g); return { g, cv, tx, alto, ancho }; }
const CEL = new Map(); for (const p of [MA, JO, KR, SP]) CEL.set(p, celular(90, 160)); CEL.set(TR, celular(360, 640));

// ---------- las caras en pixel (avatares del juego) ----------
const pose0 = (p) => { reposo(p); parado(p, 0); };
const AV = new Map(); for (const p of [MA, JO, KR, SP, TR]) { pose0(p); AV.set(p, pixelar(p, { w: 26, h: 26, alto: 0.78, dist: 1.25, fov: 24, giro: 0.15 })); }
const NOMBRES = [[MA, 'Mateo', '1.3s'], [JO, 'Joe', '1.7s'], [KR, 'Kreek', '1.7s'], [SP, 'Speed', '2.6s'], [TR, 'El Traidor', '2.9s']];
const ENTRA = [0.75, 1.25, 1.75, 2.0, 2.5];

// la pantalla del juego «Adiviná la palabra» (sirve para el celu 3D y para el video a pantalla completa)
function pantallaJuego(g, w, h, s, k = 1) {
  g.save(); g.scale(w / 1080, h / 1920); g.imageSmoothingEnabled = false;
  const fondo = g.createLinearGradient(0, 0, 0, 1920); fondo.addColorStop(0, '#0d1030'); fondo.addColorStop(1, '#05060f'); g.fillStyle = fondo; g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = 'rgba(255,255,255,0.035)'; for (let x = 0; x < 1080; x += 40) g.fillRect(x, 0, 2, 1920); for (let y = 0; y < 1920; y += 40) g.fillRect(0, y, 1080, 2);
  const pul = s > 0 ? 1 + 0.025 * Math.max(0, 1 - ((s - 0.75) % 0.5) / 0.18) : 1;
  g.fillStyle = '#1636b8'; g.fillRect(0, 0, 1080, 150); g.fillStyle = '#2a52ff'; g.fillRect(0, 138, 1080, 12);
  texto(g, 'ADIVINÁ LA PALABRA', 540, 46, 34, '#9fb4ff', 'Pixelify'); g.save(); g.translate(540, 100); g.scale(pul, pul); texto(g, 'Okay', 0, 0, 84, '#ffffff', 'ArchivoBlack'); g.restore();
  if (s < 0) { texto(g, 'esperando respuestas…', 540, 420, 44, '#7d86b8', 'Pixelify'); const d = Math.floor((s + 10) * 3) % 4; texto(g, '•'.repeat(d), 540, 480, 60, '#7d86b8', 'Pixelify'); }
  NOMBRES.forEach(([p, n, tt], i) => { const lt = s - ENTRA[i]; if (lt < 0) return; const a = eout(lt / 0.16), y = 200 + i * 132, x0 = 40 - (1 - a) * 90;
    g.save(); g.globalAlpha = a; const yo = p === TR; g.fillStyle = yo ? '#1b2a6e' : '#121a4a'; redondo(g, x0, y, 1000, 112, 22); g.fill(); if (yo) { g.strokeStyle = '#ffd34d'; g.lineWidth = 6; g.stroke(); }
    g.drawImage(AV.get(p), x0 + 18, y + 8, 96, 96); texto(g, 'Okay', x0 + 150, y + 50, 64, '#5dff6e', 'ArchivoBlack', 'left'); texto(g, n, x0 + 152, y + 94, 24, '#9fb4ff', 'Pixelify', 'left');
    texto(g, tt, x0 + 960, y + 56, 40, '#ffffff', 'Pixelify', 'right'); if (i === 0) texto(g, '★', x0 + 840, y + 54, 46, '#ffd34d', 'Pixelify'); g.restore(); });
  g.restore();
}
function pantallaJuegoChica(g, w, h, t) { g.fillStyle = '#0d1030'; g.fillRect(0, 0, w, h); g.fillStyle = '#1636b8'; g.fillRect(0, 0, w, h * 0.12); for (let i = 0; i < 4; i++) { g.fillStyle = (Math.floor(t * 2 + i) % 3) ? '#121a4a' : '#1b2a6e'; g.fillRect(w * 0.06, h * (0.18 + i * 0.16), w * 0.88, h * 0.12); g.fillStyle = '#5dff6e'; g.fillRect(w * 0.3, h * (0.22 + i * 0.16), w * 0.4, h * 0.04); } }

// ---------- poses ----------
const HIPS0 = (() => { reposo(MA); poner(MA, new V3(0, 0, 0), 0); MA.raiz.updateMatrixWorld(true); return huesoPos(MA, 'Hips').y; })();
function sentado(p, t, k = {}) { reposo(p); const r = Math.sin(t * (k.vel || 3) + (k.fase || 0)) * 0.035;
  piernas(p, [0.12, -0.1, 1], [0.07, -1, 0.12], [-0.12, -0.1, 1], [-0.07, -1, 0.12]);
  brazos(p, [0.32, -0.78, 0.5], [-0.42, 0.42 + r, 1], [-0.32, -0.78, 0.5], [0.42, 0.42 - r, 1]);
  rot(p, 'Spine01', X, 0.14 + (k.inclina || 0)); rot(p, 'neck', X, k.mira ?? 0.42); if (k.giraCab) rot(p, 'neck', Y, k.giraCab); if (k.risa) rot(p, 'Spine01', X, -Math.abs(Math.sin(t * 9)) * 0.12 * k.risa); }
function sentar(p, x, z, giro, t, k) { poner(p, new V3(x, 0.30 - HIPS0 + 0.02, z), giro); sentado(p, t, k); p.raiz.updateMatrixWorld(true); }
function ubicarCel(p, t) { const c = CEL.get(p); const a = huesoPos(p, 'LeftHand'), b = huesoPos(p, 'RightHand'), cab = huesoPos(p, 'Head'); const m = a.clone().lerp(b, 0.5);
  const f = new V3(Math.sin(p.raiz.rotation.y), 0, Math.cos(p.raiz.rotation.y)); m.addScaledVector(f, 0.03).add(new V3(0, 0.03, 0)); c.g.position.copy(m); c.g.lookAt(cab); c.g.visible = true; return c; }
// la tripulación en la mesa (Mateo y Joe de un lado; Kreek y Speed del otro) y el Traidor solo en su banco del fondo
function escenaAula(t, conTraidorEnMesa = false) {
  const [s0, s1, s2, s3] = SILLAS;
  sentar(MA, s0[0], s0[1] - 0.05, Math.PI, t, { fase: 0, risa: Math.max(0, Math.sin(t * 1.3)) * 0.6 }); sentar(JO, s1[0], s1[1] - 0.05, Math.PI, t, { fase: 1.3, inclina: 0.06 });
  sentar(KR, s2[0], s2[1] + 0.05, 0, t, { fase: 2.1, mira: 0.5 }); sentar(SP, s3[0], s3[1] + 0.05, 0, t, { fase: 0.6, risa: Math.max(0, Math.sin(t * 1.7 + 1)) });
  if (conTraidorEnMesa) sentar(TR, MESA.x + 0.95, MESA.z, -Math.PI / 2, t, { fase: 0.9, mira: 0.38 });
  else sentar(TR, BANCO_T.x + 0.38, BANCO_T.z, -Math.PI / 2, t, { fase: 0.4, vel: 2.2, mira: 0.5 });
  for (const p of [MA, JO, KR, SP, TR]) { const c = ubicarCel(p, t); if (p !== TR) { pantallaJuegoChica(c.cv.getContext('2d'), c.cv.width, c.cv.height, t + azar(c.cv.width + CREW.indexOf(p))); c.tx.needsUpdate = true; } }
  const ct = CEL.get(TR); pantallaJuego(ct.cv.getContext('2d'), ct.cv.width, ct.cv.height, t - INTRO); ct.tx.needsUpdate = true;
}

// ---------- 1 · la escuela en 3D (antes de la canción) ----------
toma('escuela', 0, INTRO, (lt, t) => {
  S.fx.grado = 'cuarto'; S.fx.bloom = 0.2; S.fx.umbral = 0.93; escenaAula(t);
  const p3 = PUERTAS.find((p) => p.n === 'AULA 3'); p3.pu.rotation.y = 1.45 * eio((t - 3.3) / 0.9);
  let pos, obj, fov = 60;
  if (t < 3.0) { const k = eio(t / 3.0); pos = new V3(Math.sin(t * 1.3) * 0.04, 0.95 + Math.sin(t * 6.5) * 0.012, lerp(1.6, -6.6, k)); const arriba = suave((t - 1.4) / 1.4);
    obj = new V3(0, lerp(1.0, 3.0, arriba), -24); }
  else if (t < 4.7) { const a = eio((t - 3.0) / 0.9), b = eio((t - 3.9) / 0.8); pos = new V3(lerp(0, -0.55, a) + lerp(0, 1.45, b), 0.92, lerp(-6.6, -10.0, a)); obj = new V3(lerp(0, 1.6, a) + b * 4, lerp(3.0, 0.85, a), lerp(-24, -10.0, a)); }
  else if (t < 6.3) { const k = eio((t - 4.7) / 1.6); pos = new V3(lerp(0.9, 3.0, k), lerp(0.92, 0.95, k), lerp(-10.0, -11.3, k)); obj = new V3(lerp(4.0, MESA.x + 0.1, k), lerp(0.7, 0.45, k), lerp(-10.0, MESA.z, k)); fov = lerp(60, 48, k); }
  else if (t < 7.4) { const k = eio((t - 6.3) / 1.1); pos = new V3(lerp(3.0, 5.6, k), lerp(0.95, 0.85, k), lerp(-11.3, -11.4, k)); obj = new V3(MESA.x, 0.55, MESA.z).lerp(new V3(BANCO_T.x + 0.3, 0.62, BANCO_T.z), k); fov = lerp(50, 38, k); }
  else { // por encima del hombro del Traidor hasta llenar el cuadro con su pantalla
    const c = CEL.get(TR); c.g.updateMatrixWorld(true); const n = new V3(0, 0, 1).applyQuaternion(c.g.getWorldQuaternion(new THREE.Quaternion())); const centro = c.g.getWorldPosition(new V3());
    const k = eio((t - 7.4) / 1.45), lleno = centro.clone().addScaledVector(n, (c.alto / 2) / Math.tan(THREE.MathUtils.degToRad(19)));
    const hombro = new V3(BANCO_T.x + 1.0, 1.05, BANCO_T.z + 0.32), alto_ = new V3(BANCO_T.x + 0.55, 1.0, BANCO_T.z + 0.12); pos = hombro.clone().lerp(alto_, k).lerp(alto_.clone().lerp(lleno, k), k); obj = new V3(BANCO_T.x + 0.3, 0.62, BANCO_T.z).lerp(centro, Math.min(1, k * 1.6)); fov = lerp(38, 38, k);
    if (k > 0.55) TR.h.Head.scale.setScalar(0.001); mirar(pos, obj, fov, 0); const qc = c.g.getWorldQuaternion(new THREE.Quaternion()); cam.quaternion.slerp(qc, suave((k - 0.45) / 0.5)); cam.updateMatrixWorld(true); }
  if (t < 7.4) mirar(pos, obj, fov, 0);
  S.ui.push(['titulo', t]); if (t > 8.5) S.d2 = (g) => { g.globalAlpha = suave((t - 8.5) / 0.4); pantallaJuego(g, W, H, t - INTRO); };
});

// ---------- 2 · el edit en papel ----------
const SPR = {}; const spr = (clave, p, poseF, op) => { if (op && op.anim) { poseF(p); return pixelar(p, op); } if (!SPR[clave]) { poseF(p); SPR[clave] = pixelar(p, op); } return SPR[clave]; };
const pal = (g, s, x, y, tam, o = {}) => { g.save(); g.translate(x, y); g.rotate(o.rot || 0); if (o.skew) g.transform(1, 0, o.skew, 1, 0, 0); const k = o.pop ?? 1; g.scale(k * (o.sx || 1), k); g.globalAlpha = o.alfa ?? 1;
  g.font = `${tam}px ${o.f || 'Anton'}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (o.sombra) { g.shadowColor = 'rgba(30,15,5,0.45)'; g.shadowBlur = 14; g.shadowOffsetX = 6; g.shadowOffsetY = 8; }
  if (o.borde) { g.strokeStyle = o.borde; g.lineWidth = tam * (o.bw || 0.1); g.strokeText(s, 0, 0); g.shadowColor = 'transparent'; } g.fillStyle = o.col || '#111'; g.fillText(s, 0, 0); g.restore(); };
const popIn = (lt, d = 0.12) => (lt < 0 ? 0 : 1 + 0.25 * Math.max(0, 1 - lt / d));
// escenarios de papel
function cielo(g, a, b, c) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(0.6, b); gr.addColorStop(1, c || b); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function nube(g, x, y, s, col = '#fff6e3', sem = 1) { recorte(g, (k) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.moveTo(x + Math.cos(a) * 60 * s + 70 * s, y); k.arc(x + Math.cos(a) * 60 * s, y + Math.sin(a) * 22 * s - (i % 2) * 18 * s, (52 + azar(i + sem) * 26) * s, 0, Math.PI * 2); } }, col, { sombra: 8, borde: 0 }); }
function colinas(g, base, cols, t = 0, sem = 3) { cols.forEach((c, i) => { const y0 = base + i * 120; recorte(g, (k) => { const pts = []; for (let x = -40; x <= W + 40; x += 60) pts.push([x, y0 + Math.sin(x * 0.006 + i * 1.7 + sem) * 50 + Math.sin(x * 0.017 + i) * 18]); linea(k, pts, 6, i + sem); k.lineTo(W + 40, H + 40); k.lineTo(-40, H + 40); k.closePath(); }, c, { sombra: 12, borde: 4, bordeCol: '#f7f1dc' }); }); }
function girasol(g, x, y, s, rotA = 0) { g.save(); g.translate(x, y); g.rotate(rotA); recorte(g, (k) => { k.moveTo(-6 * s, 0); k.lineTo(6 * s, 0); k.lineTo(10 * s, 520 * s); k.lineTo(-10 * s, 520 * s); k.closePath(); }, '#3f8a3a', { sombra: 6, borde: 3 });
  recorte(g, (k) => { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; k.moveTo(0, 0); k.ellipse(Math.cos(a) * 70 * s, Math.sin(a) * 70 * s, 42 * s, 16 * s, a, 0, Math.PI * 2); } }, '#ffc93a', { sombra: 8, borde: 3 });
  recorte(g, (k) => k.arc(0, 0, 48 * s, 0, Math.PI * 2), '#6b3d1e', { sombra: 4, borde: 3 }); g.restore(); }
function tele(g, x, y, w, f) { const h = w * 0.78; g.save(); g.translate(x, y); g.strokeStyle = '#333'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -h / 2); g.lineTo(-w * 0.28, -h / 2 - w * 0.4); g.moveTo(0, -h / 2); g.lineTo(w * 0.25, -h / 2 - w * 0.36); g.stroke();
  recorte(g, (k) => redondo(k, -w / 2, -h / 2, w, h, w * 0.06), '#2a2522', { sombra: 14, borde: 5 }); g.save(); redondo(g, -w * 0.42, -h * 0.4, w * 0.72, h * 0.8, w * 0.05); g.clip(); g.translate(-w * 0.42, -h * 0.4); f(g, w * 0.72, h * 0.8); g.restore();
  for (let i = 0; i < 2; i++) { g.fillStyle = '#7a6f66'; g.beginPath(); g.arc(w * 0.39, -h * 0.2 + i * h * 0.22, w * 0.035, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#2a2522'; g.fillRect(-w * 0.32, h / 2, w * 0.04, w * 0.08); g.fillRect(w * 0.28, h / 2, w * 0.04, w * 0.08); g.restore(); }
function ojo(g, x, y, r, mira = 0, cerr = 0, iris = '#7a4a22') { recorte(g, (k) => k.ellipse(x, y, r, r * 1.3 * (1 - cerr * 0.9), 0, 0, Math.PI * 2), '#fffdf6', { sombra: 10, borde: 4 }); if (cerr > 0.8) return;
  g.fillStyle = iris; g.beginPath(); g.arc(x + mira * r * 0.4, y + r * 0.1, r * 0.48, 0, 6.3); g.fill(); g.fillStyle = '#120a06'; g.beginPath(); g.arc(x + mira * r * 0.4, y + r * 0.1, r * 0.24, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + mira * r * 0.4 - r * 0.15, y - r * 0.08, r * 0.1, 0, 6.3); g.fill(); }
function corazon(g, x, y, s, rotA = 0) { g.save(); g.translate(x, y); g.rotate(rotA); recorte(g, (k) => { k.moveTo(0, 30 * s); k.bezierCurveTo(-90 * s, -30 * s, -40 * s, -95 * s, 0, -48 * s); k.bezierCurveTo(40 * s, -95 * s, 90 * s, -30 * s, 0, 30 * s); }, '#e0262f', { sombra: 10, borde: 5 }); g.restore(); }
function mano(g, x, y, s, rotA = 0, col = '#ffcf9a') { g.save(); g.translate(x, y); g.rotate(rotA); recorte(g, (k) => { redondo(k, -60 * s, -30 * s, 120 * s, 130 * s, 40 * s); for (let i = 0; i < 4; i++) redondo(k, -58 * s + i * 30 * s, -120 * s, 26 * s, 110 * s, 13 * s); k.ellipse(-62 * s, 20 * s, 18 * s, 50 * s, -0.6, 0, 6.3); }, col, { sombra: 10, borde: 4 }); g.restore(); }
function camino(g, t, sem = 5) { cielo(g, '#5e9a3a', '#3f7a2a', '#2c5a20'); for (let i = 0; i < 9; i++) recorte(g, (k) => { const y = 120 + i * 210; const pts = []; for (let x = -40; x <= W + 40; x += 70) pts.push([x, y + Math.sin(x * 0.01 + i * 2) * 40]); linea(k, pts, 8, i * 7 + sem); k.lineTo(W + 40, y + 260); k.lineTo(-40, y + 260); k.closePath(); }, i % 2 ? '#6aa845' : '#548f35', { sombra: 10, borde: 0 });
  g.save(); g.lineCap = 'round'; g.strokeStyle = '#f2e3b6'; g.lineWidth = 58; g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 16; g.beginPath(); g.moveTo(-60, 1500); g.bezierCurveTo(400, 1250, 1200, 1350, 760, 980); g.bezierCurveTo(380, 680, 300, 520, 1140, 300); g.stroke(); g.restore(); }
const puntoCamino = (u) => { const P = [[-60, 1500], [400, 1250], [1200, 1350], [760, 980], [380, 680], [300, 520], [1140, 300]]; const seg = u < 0.5 ? 0 : 3, v = u < 0.5 ? u * 2 : (u - 0.5) * 2; const [a, b, c, d] = [P[seg], P[seg + 1], P[seg + 2], P[seg + 3]];
  const m = (i) => (1 - v) ** 3 * a[i] + 3 * (1 - v) ** 2 * v * b[i] + 3 * (1 - v) * v * v * c[i] + v ** 3 * d[i]; return [m(0), m(1)]; };
function modulo(g, x, y, s, rotA = 0) { g.save(); g.translate(x, y); g.rotate(rotA); recorte(g, (k) => { k.moveTo(0, -70 * s); k.bezierCurveTo(60 * s, -60 * s, 70 * s, 30 * s, 50 * s, 60 * s); k.lineTo(-50 * s, 60 * s); k.bezierCurveTo(-70 * s, 30 * s, -60 * s, -60 * s, 0, -70 * s); }, '#f4f1ea', { sombra: 10, borde: 4 });
  g.fillStyle = '#e8742f'; g.fillRect(-56 * s, 10 * s, 112 * s, 14 * s); g.fillStyle = '#6fc3ff'; g.beginPath(); g.arc(0, -18 * s, 20 * s, 0, 6.3); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 4 * s; g.stroke(); g.restore(); }
function naranja(g) { cielo(g, '#ff8a2a', '#ff6a1a', '#e2551a'); }
function rayas(g, t) { g.fillStyle = '#ffab2e'; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = 0.85; g.strokeStyle = '#e8541c'; g.lineWidth = 14; for (let i = -4; i < 10; i++) { g.beginPath(); g.moveTo(i * 220 + t * 40, 0); g.lineTo(i * 220 - 600 + t * 40, H); g.stroke(); } g.restore(); }
function burbuja(g, x, y, w, h, s, cola = -1) { recorte(g, (k) => { redondo(k, x, y, w, h, h / 2); k.moveTo(x + (cola < 0 ? 80 : w - 80), y + (cola < 0 ? h : 0)); k.lineTo(x + (cola < 0 ? 40 : w - 40), y + (cola < 0 ? h + 50 : -50)); k.lineTo(x + (cola < 0 ? 140 : w - 140), y + (cola < 0 ? h : 0)); }, '#fffdf6', { sombra: 8, borde: 0 });
  g.strokeStyle = '#111'; g.lineWidth = 5; g.beginPath(); redondo(g, x, y, w, h, h / 2); g.stroke(); texto(g, s, x + 36, y + h / 2 + 2, h * 0.5, '#111', 'PatrickHand', 'left'); }
const escribir = (s, lt, cps = 22) => s.slice(0, Math.max(0, Math.floor(lt * cps)));
function iceTea(g, x, y, s) { recorte(g, (k) => { k.moveTo(x - 170 * s, y - 260 * s); k.lineTo(x + 170 * s, y - 260 * s); k.lineTo(x + 130 * s, y + 280 * s); k.lineTo(x - 130 * s, y + 280 * s); k.closePath(); }, '#e9901f', { sombra: 16, borde: 7 });
  g.save(); g.globalAlpha = 0.6; for (let i = 0; i < 6; i++) { g.fillStyle = '#ffe9b8'; g.save(); g.translate(x - 90 * s + (i % 3) * 90 * s, y - 190 * s + ((i / 3) | 0) * 100 * s); g.rotate(azar(i) - 0.5); g.fillRect(-36 * s, -36 * s, 72 * s, 72 * s); g.restore(); } g.restore();
  g.fillStyle = '#e83a4a'; g.save(); g.translate(x + 60 * s, y - 330 * s); g.rotate(0.25); g.fillRect(-14 * s, -140 * s, 28 * s, 260 * s); g.restore(); recorte(g, (k) => k.arc(x - 150 * s, y - 250 * s, 70 * s, 0, 6.3), '#f6e04a', { sombra: 6, borde: 5 }); }
function chatFondo(g) { g.fillStyle = '#10161a'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 3; for (let i = 0; i < 70; i++) { const x = azar(i) * W, y = azar(i + 70) * H, r = 18 + azar(i + 140) * 30; g.beginPath(); if (i % 3 === 0) g.arc(x, y, r, 0, 6.3); else if (i % 3 === 1) { g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); } else g.strokeRect(x - r / 2, y - r / 2, r, r); g.stroke(); } }
function msg(g, s, y, derecha, ancho = 760) { g.font = '50px PatrickHand'; const w = Math.min(ancho, g.measureText(s).width + 70), x = derecha ? W - 60 - w : 60; g.fillStyle = derecha ? '#1f7a3a' : '#262d33'; redondo(g, x, y, w, 96, 26); g.fill(); texto(g, s, x + 34, y + 50, 50, '#fff', 'PatrickHand', 'left'); texto(g, '07:00 ✓✓', x + w - 24, y + 80, 20, 'rgba(255,255,255,0.6)', 'Inter', 'right'); }

// las tomas del edit (s = tiempo de la canción)
const E = (n, s0, s1, f) => toma(n, INTRO + s0, INTRO + s1, (lt, t) => { S.usar3d = false; S.d2 = (g) => { f(g, t - INTRO, lt); granoPapel(g, 0.3); }; });
E('juego', 0, 2.75, (g, s) => { pantallaJuego(g, W, H, s); });
E('okokok', 2.75, 3.5, (g, s, lt) => { cielo(g, '#8fc8ff', '#d9efff'); nube(g, 260, 330, 1.1); nube(g, 820, 250, 0.9, '#fff6e3', 5); colinas(g, 1180, ['#7cc04e', '#5aa63a', '#3f8a2c']);
  tele(g, 540, 1180, 520, (k, w, h) => { pantallaJuego(k, w, h, 2.75); });
  const cad = 'OKOKOKOKOK'; for (let i = 0; i < cad.length; i++) { const x = W + 200 - lt * 3200 + i * 420; if (x < -500 || x > W + 500) continue; pal(g, cad[i], x, 960 + (i % 2) * 40, 820, { col: i % 2 ? '#f39a1e' : '#f8d25a', sombra: true }); } });
E('my', 3.5, 4.0, (g, s, lt) => { cielo(g, '#8fc8ff', '#d9efff'); colinas(g, 1240, ['#7cc04e', '#5aa63a']); tele(g, 540, 1260, 420, (k, w, h) => pantallaJuego(k, w, h, 2.75)); pal(g, 'MY', 540, 900, 1300 - lt * 500, { col: '#f8d25a', sombra: true }); });
E('infatuation', 4.0, 4.75, (g, s, lt) => { cielo(g, '#9fd0ff', '#ffe7b0'); nube(g, 200, 300, 0.8); colinas(g, 1200, ['#7cc04e', '#5aa63a', '#3f8a2c']); const k = eout(lt / 0.75);
  pal(g, 'MY', 540, 980, 520 * (1 - k * 0.6), { col: '#f8d25a', alfa: 0.7 }); pal(g, 'INFATUATION', 540, 1000, 300 * (1.35 - k * 0.95), { col: '#f39a1e', sombra: true, sx: 0.9 }); });
E('tele', 4.75, 5.0, (g, s, lt) => { cielo(g, '#9fd0ff', '#ffe7b0'); colinas(g, 1200, ['#7cc04e', '#5aa63a']); const z = 1 + eio(lt / 0.25) * 1.6; g.save(); g.translate(540, 1100); g.scale(z, z); g.translate(-540, -1100);
  tele(g, 540, 1100, 560, (k, w, h) => { k.fillStyle = '#ffb35a'; k.fillRect(0, 0, w, h); const sp = spr('trS', TR, (p) => { reposo(p); parado(p, 0, { cabeza: 0.3 }); }, { w: 40, h: 58, giro: -0.4 }); k.imageSmoothingEnabled = false; k.drawImage(sp, w * 0.25, h * 0.08, w * 0.5, h * 0.9); }); g.restore(); });
E('translatin', 5.0, 5.75, (g, s, lt) => { cielo(g, '#ffd28a', '#ff9a4a'); nube(g, 300, 420, 1.2, '#fff1d6'); for (let i = 0; i < 7; i++) girasol(g, 80 + i * 170, 1240 + (i % 2) * 120, 0.9 + azar(i) * 0.4, (azar(i + 2) - 0.5) * 0.3);
  calco(g, spr('trEsp', TR, (p) => { reposo(p); parado(p, 0); }, { w: 40, h: 60, giro: Math.PI }), 560, 1150, 15);
  pal(g, 'IS', 230, 380, 520, { col: '#111', pop: popIn(lt) }); pal(g, "TRANSLATIN'", 540, 1500, 270, { col: '#ffd34d', borde: '#111', bw: 0.08, pop: popIn(lt - 0.25), sx: 0.85 }); });
E('to', 5.75, 6.0, (g, s, lt) => { naranja(g); colinas(g, 1450, ['#5c8a34', '#47702a']); pal(g, 'TO', 540, 900, 900, { col: '#111', pop: popIn(lt, 0.08) }); });
E('another', 6.0, 8.0, (g, s, lt) => { naranja(g); nube(g, 680, 760, 1.6, '#ffe9b8', 7); nube(g, 260, 1000, 1.0, '#ffe9b8', 9); colinas(g, 1440, ['#5c8a34', '#47702a', '#355a20']);
  [['TO ANOTHER', 0, 330], ['FORM', 0.25, 560], ['OF WHAT', 0.6, 790], ['YOU', 0.9, 1020], ['CALL IT', 1.25, 1020]].forEach(([w, d, y], i) => { const l = lt - d; if (l < 0) return; pal(g, w, i === 4 ? 720 : (i === 3 ? 230 : 540), y, i === 0 ? 250 : 240, { col: '#111', pop: popIn(l), sx: i === 3 ? 1 : 0.92 }); });
  if (lt > 1.5) { corazon(g, 820, 820, 1.6 * rebote((lt - 1.5) * 3), 0.15); pal(g, 'AMIGOS', 820, 790, 50, { col: '#fff', rot: 0.15, f: 'CaveatBrush' }); } });
E('you', 8.0, 8.25, (g, s, lt) => { naranja(g); colinas(g, 1450, ['#5c8a34', '#47702a']); pal(g, 'YOU', 540, 900, 1250, { col: '#111', sx: 0.75 }); });
E('ohyeah', 8.25, 9.0, (g, s, lt) => { naranja(g); colinas(g, 1300, ['#5c8a34', '#47702a', '#355a20']);
  const cara = spr('trCara', TR, (p) => { reposo(p); parado(p, 0); }, { w: 30, h: 30, alto: 0.78, dist: 1.25, fov: 24, giro: 0.2 }); calco(g, cara, 800, 520 + Math.sin(lt * 20) * 6, 13 * rebote(lt * 4), { rot: 0.1 });
  pal(g, 'OH', 300, 560, 300, { f: 'RockSalt', col: '#111', pop: popIn(lt) }); pal(g, 'YEAH', 520, 1000, 330, { f: 'RockSalt', col: '#111', pop: popIn(lt - 0.2), rot: 0.08 }); });
E('lala', 9.0, 10.0, (g, s, lt) => { naranja(g); colinas(g, 1300, ['#5c8a34', '#47702a', '#355a20']); g.save(); g.globalAlpha = 0.9; for (let i = 0; i < 6; i++) pal(g, 'LA-LA-LA-', -200 + i * 460 - lt * 300, 110, 120, { col: '#ff9ac0', f: 'LeagueGothic' }); g.restore();
  [["I'VE", 0.25, 260, 560, 150], ["AIN'T", 0.4, 760, 540, 220], ['MET', 0.6, 300, 860, 300], ['YOU', 0.75, 760, 880, 110]].forEach(([w, d, x, y, z]) => { if (lt > d) pal(g, w, x, y, z, { col: '#111', f: 'ArchivoBlack', pop: popIn(lt - d) }); }); });
E('lookin', 10.0, 10.75, (g, s, lt) => { naranja(g); colinas(g, 1300, ['#5c8a34', '#47702a', '#355a20']); pal(g, "I'VE BEEN", 540, 330, 190, { col: '#111', f: 'ArchivoBlack', pop: popIn(lt) }); if (lt > 0.3) pal(g, "LOOK'N", 540, 560, 150, { col: '#ff6ab0', f: 'ArchivoBlack', pop: popIn(lt - 0.3) });
  const m = Math.sin(lt * 8) * 0.8; ojo(g, 330, 1000, 150, m); ojo(g, 750, 1000, 150, m); });
E('waiting', 10.75, 12.0, (g, s, lt) => { camino(g, s); const [x, y] = puntoCamino(cl(lt / 2.25)); modulo(g, x, y, 0.8, 0.3);
  mano(g, 300, 520, 1.1, -0.15, '#f3c13a'); pal(g, 'STOP THE', 600, 560, 170, { col: '#f4f1ea', borde: '#5a5a5a', bw: 0.04, pop: popIn(lt) }); if (lt > 0.25) pal(g, 'WAITING', 600, 760, 210, { col: '#f4f1ea', borde: '#5a5a5a', bw: 0.04, pop: popIn(lt - 0.25) }); });
E('chasin', 12.0, 13.0, (g, s, lt) => { camino(g, s); const [x, y] = puntoCamino(cl(0.55 + lt / 2.25)); modulo(g, x, y, 0.8, -0.2);
  pal(g, 'FORE', 200, 700, 130, { col: '#111', rot: -0.35, pop: popIn(lt) }); if (lt > 0.25) pal(g, "STOP THE CHASIN'", 560, 900, 150, { col: '#111', rot: -0.35, pop: popIn(lt - 0.25) }); if (lt > 0.75) pal(g, 'LIKE A', 300, 1260, 120, { col: '#111', rot: -0.35, pop: popIn(lt - 0.75) }); });
E('jugo', 13.0, 14.0, (g, s, lt) => { camino(g, s); pal(g, 'LIKE A', 300, 1080, 120, { col: '#111', rot: -0.35 });
  g.save(); g.translate(560 + Math.sin(lt * 18) * 8, 560); g.rotate(0.35); recorte(g, (k) => redondo(k, -110, -190, 220, 380, 20), '#5ac8ff', { sombra: 12, borde: 6 }); texto(g, 'JUGO', 0, 0, 80, '#fff', 'ArchivoBlack'); g.fillStyle = '#fff'; g.fillRect(40, -260, 16, 90); g.restore();
  mano(g, 420, 720, 1.4, 0.4); pal(g, 'ALCOHOLIC', 560, 1400, 250, { col: '#e01b1b', rot: -0.3, borde: '#fff', bw: 0.05, pop: popIn(lt), sx: 0.9 }); });
E('dialogo', 14.0, 17.0, (g, s, lt) => { rayas(g, lt); const tem = lt > 2.2 ? (azar(Math.floor(lt * 30)) - 0.5) * 14 : 0;
  calco(g, spr('trNeg', TR, (p) => { reposo(p); parado(p, 0); }, { w: 34, h: 34, alto: 0.78, dist: 1.3, fov: 24, giro: Math.PI / 2 }), 250 + tem, 980, 13, { negro: true, borde: 0 });
  calco(g, spr('joNeg', JO, (p) => { reposo(p); parado(p, 0); }, { w: 34, h: 34, alto: 0.78, dist: 1.3, fov: 24, giro: -Math.PI / 2 }), 830 - tem, 980, 13, { negro: true, borde: 0 });
  g.strokeStyle = '#111'; g.lineWidth = 8; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(470, 1000, 30 + i * 26, -0.6, 0.6); g.stroke(); }
  burbuja(g, 70, 1480, 820, 120, escribir("You don't understand me", lt, 24), -1);
  if (lt > 1.15) { burbuja(g, 190, 330, 820, 120, escribir('What the ★#@! do you mean!', lt - 1.15, 26), 1); g.strokeStyle = '#111'; g.lineWidth = 9; for (let i = 0; i < 4; i++) { const a = 2.6 + i * 0.25; g.beginPath(); g.moveTo(640 + Math.cos(a) * 60, 980 + Math.sin(a) * 60); g.lineTo(640 + Math.cos(a) * 130, 980 + Math.sin(a) * 130); g.stroke(); } } });
E('cheeks', 17.0, 18.4, (g, s, lt) => { rayas(g, lt * 0.3); const cara = spr('trCara2', TR, (p) => { reposo(p); parado(p, 0); }, { w: 30, h: 30, alto: 0.78, dist: 1.25, fov: 24, giro: 0 });
  calco(g, cara, 400, 1250, 16, { rot: -0.08 }); g.save(); g.globalAlpha = 0.55 + Math.sin(lt * 10) * 0.15; g.fillStyle = '#ff5a8a'; g.beginPath(); g.ellipse(305, 1345, 38, 18, 0, 0, 6.3); g.ellipse(495, 1345, 38, 18, 0, 0, 6.3); g.fill(); g.restore();
  pal(g, 'THEM', 360, 260, 160, { col: '#111', pop: popIn(lt) }); if (lt > 0.25) pal(g, 'ROSE', 700, 420, 140, { col: '#d0122a', f: 'CaveatBrush', pop: popIn(lt - 0.25), rot: -0.06 });
  if (lt > 0.45) { g.save(); g.fillStyle = '#ff3fa5'; g.fillRect(470, 500, 500, 130); g.restore(); pal(g, 'TAINTED', 720, 566, 120, { col: '#fff', f: 'ArchivoBlack', pop: popIn(lt - 0.45) }); } if (lt > 0.7) pal(g, 'CHEEKS', 720, 740, 150, { col: '#111', f: 'ArchivoBlack', pop: popIn(lt - 0.7) }); });
E('dirt', 18.4, 20.0, (g, s, lt) => { rayas(g, lt * 0.3); pal(g, 'THEM', 300, 330, 300, { col: '#111', pop: popIn(lt) }); if (lt > 0.2) pal(g, 'DIRT', 780, 330, 300, { col: '#6fe36a', borde: '#111', bw: 0.05, pop: popIn(lt - 0.2) });
  ojo(g, 540, 1000, 260, Math.sin(lt * 3) * 0.3, Math.max(0, 1 - Math.abs(lt - 1.1) / 0.08), '#6b3a1a'); if (lt > 0.4) pal(g, 'COLOURED', 540, 1520, 300, { col: '#111', pop: popIn(lt - 0.4), sx: 0.82 }); });
E('tea', 20.0, 21.25, (g, s, lt) => { cielo(g, '#ffe2b0', '#ffc27a'); for (let i = 0; i < 12; i++) recorte(g, (k) => k.arc(azar(i) * W, azar(i + 9) * H, 40 + azar(i + 4) * 60, 0, 6.3), i % 2 ? '#fff1d0' : '#ffd79a', { sombra: 4, borde: 0 });
  const z = 1 + Math.sin(lt * 2) * 0.03; g.save(); g.translate(540, 1000); g.scale(z, z); g.translate(-540, -1000); iceTea(g, 540, 1000, 1.25); g.restore();
  pal(g, 'Sugar', 520, 900, 140, { f: 'CaveatBrush', col: '#fff', rot: -0.15, pop: popIn(lt) }); if (lt > 0.3) pal(g, 'Honey', 560, 1040, 140, { f: 'CaveatBrush', col: '#fff', rot: -0.15, pop: popIn(lt - 0.3) }); if (lt > 0.6) pal(g, 'Iced Tea', 560, 1180, 130, { f: 'CaveatBrush', col: '#fff', rot: -0.15, pop: popIn(lt - 0.6) }); });
E('teles', 21.25, 22.25, (g, s, lt) => { g.fillStyle = '#120d1a'; g.fillRect(0, 0, W, H); const L = [[MA, 260, 420], [JO, 800, 380], [KR, 540, 860], [SP, 250, 1320], [TR, 810, 1330]];
  L.forEach(([p, x, y], i) => { tele(g, x, y, 420, (k, w, h) => { const hue = ['#ff5a8a', '#5ab0ff', '#ffd34d', '#6fe39b', '#b07aff'][i]; k.fillStyle = hue; k.fillRect(0, 0, w, h); if ((Math.floor(lt * 12) + i) % 7 === 0) { for (let b = 0; b < 7; b++) { k.fillStyle = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f'][b]; k.fillRect(b * w / 7, 0, w / 7, h); } return; }
    const sp = spr('baila' + i, p, (q) => { clip(q, 'baile_gracioso', s + i * 0.3, 1); }, { w: 32, h: 46, giro: 0.3, anim: true }); k.imageSmoothingEnabled = false; k.drawImage(sp, w * 0.22, h * 0.05, w * 0.56, h * 0.95); }); }); });
E('foco', 22.25, 22.75, (g, s, lt) => { g.fillStyle = '#07060a'; g.fillRect(0, 0, W, H); const gr = g.createRadialGradient(540, 1150, 20, 540, 1150, 620); gr.addColorStop(0, 'rgba(255,230,190,0.55)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(470, 0); g.lineTo(610, 0); g.lineTo(1000, 1700); g.lineTo(80, 1700); g.closePath(); g.fill();
  calco(g, spr('trSol', TR, (p) => { reposo(p); parado(p, 0, { cabeza: 0.5 }); }, { w: 36, h: 54, giro: 0.5 }), 540, 1240, 13, { sombra: false }); });
E('chat', 22.75, 25.75, (g, s, lt) => { chatFondo(g); g.fillStyle = '#1b242a'; g.fillRect(0, 0, W, 150); texto(g, 'Tripulación 2011', 200, 60, 46, '#fff', 'ArchivoBlack', 'left'); texto(g, 'Mateo, Joe, Kreek, Speed, vos', 200, 108, 28, '#9fb0b8', 'Inter', 'left'); calco(g, AV.get(MA), 110, 76, 3, { borde: 0, sombra: false });
  const yN = 200; g.fillStyle = '#fff'; redondo(g, 120, yN, 840, 520, 20); g.fill(); g.fillStyle = '#ffe9e0'; g.fillRect(140, yN + 20, 800, 330); modulo(g, 540, yN + 190, 1.2, 0.5); g.fillStyle = 'rgba(80,40,10,0.25)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(380 + i * 60, yN + 300, 30, 0, 6.3); g.fill(); }
  texto(g, 'MÓDULO DE 2011 APARECE', 540, yN + 400, 50, '#111', 'ArchivoBlack'); texto(g, 'EN EL PATIO DE JBUDDYS', 540, yN + 460, 50, '#d0122a', 'ArchivoBlack');
  if (lt > 0.25) msg(g, escribir("I'd give up my bakery", lt - 0.25, 20), 820, true); if (lt > 1.3) msg(g, escribir('To have a piece of that pie 👀👀', lt - 1.3, 24), 950, true, 880);
  if (lt > 2.3) { msg(g, escribir('vení a jugar con nosotros, o algo', lt - 2.3, 30), 1110, false, 900); calco(g, spr('maHola', MA, (p) => { clip(p, 'saludar', 0.55, 1); }, { w: 36, h: 52, giro: 0.2 }), 230, 1460, 7 * rebote((lt - 2.45) * 3), { rot: -0.08 }); } });
E('corte', 25.75, 26.5, (g, s, lt) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); });
// ---------- 3 · el final en 3D: el Traidor ya está en la mesa (nadie lo había echado; así era él) ----------
toma('final', INTRO + 26.5, DUR, (lt, t) => { S.fx.grado = 'cuarto'; S.fx.bloom = 0.35; escenaAula(t, true); const k = eio(lt / 3.0);
  mirar(new V3(lerp(MESA.x + 0.2, MESA.x - 1.6, k), lerp(1.05, 1.6, k), lerp(MESA.z + 1.2, MESA.z + 2.6, k)), new V3(MESA.x + 0.25, 0.5, MESA.z), lerp(48, 44, k), 0);
  if (lt < 0.4) S.fx.negro = 1 - lt / 0.4; S.ui.push(['fin', lt]); });

C.arrancar({ reset: () => { for (const p of T.todos) { p.raiz.visible = false; p.h.Head.scale.setScalar(1); } for (const c of CEL.values()) c.g.visible = false; },
  ui: (g, u) => { if (u[0] === 'titulo') { const t = u[1], a = Math.min(suave(t / 0.5), 1 - suave((t - 2.4) / 0.5)); if (a <= 0) return; g.globalAlpha = a; texto(g, 'ESCUELA DE JBUDDYS', 540, 240, 64, '#fff', 'Anton', 'center', 'rgba(0,0,0,0.5)', 0.1); texto(g, 'recreo · 16:40', 540, 320, 40, '#ffe7c0', 'PatrickHand'); }
    if (u[0] === 'fin') { const lt = u[1], a = suave((lt - 1.0) / 0.6); if (a <= 0) return; g.globalAlpha = a; texto(g, 'OKAY.', 540, 1560, 200, '#fff', 'Anton', 'center', 'rgba(0,0,0,0.45)', 0.08); texto(g, 'JBuddys · Júpiter 2011', 540, 1700, 46, '#ffe7c0', 'PatrickHand'); } } });
