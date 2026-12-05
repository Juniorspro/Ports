// escuela.js — la escuela (escala de los muñequitos): entrada, pasillo con casilleros y aulas a los costados, la escalera
// al fondo con el piso de arriba (más aulas), carteleras, afiches, reloj, matafuego… y el Aula 3 por dentro (pizarrón,
// bancos, ventanales al atardecer). Todo procedural, liviano para el celu.
import * as B from './base.js';
const { THREE, esc, V3, azar, texCanvas } = B;

export const ESC = new THREE.Group(); ESC.name = 'escuela'; esc.add(ESC);
const ANCHO = 3.0, LARGO = 24, ALTO = 2.3, X0 = ANCHO / 2;
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
function caja(w, h, d, mat, x, y, z, padre = ESC, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; padre.add(m); return m; }
function plano(w, h, mat, x, y, z, ry = 0, rx = 0, padre = ESC) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; padre.add(m); return m; }
const rep = (t, a, b) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a, b); t.anisotropy = 8; return t; };

// ---------- texturas ----------
const tPiso = rep(texCanvas(256, 256, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#e9e1cf' : '#3f8f8a'; g.fillRect(x * 64, y * 64, 64, 64); g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x * 64, y * 64, 64, 2); g.fillRect(x * 64, y * 64, 2, 64); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${azar(i) > 0.5 ? '255,255,255' : '0,0,0'},0.05)`; g.fillRect(azar(i + 1) * 256, azar(i + 2) * 256, 2, 2); } }), ANCHO / 0.7, LARGO / 0.7);
const tPared = rep(texCanvas(64, 256, (g) => { g.fillStyle = '#f3e9d2'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#4c9aa8'; g.fillRect(0, 150, 64, 106); g.fillStyle = '#2f6f7c'; g.fillRect(0, 146, 64, 8); g.fillStyle = 'rgba(0,0,0,0.04)'; for (let y = 160; y < 256; y += 16) g.fillRect(0, y, 64, 1); }), 12, 1);
const tTecho = rep(texCanvas(128, 128, (g) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d6d2c8'; g.fillRect(0, 0, 128, 3); g.fillRect(0, 0, 3, 128); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(azar(i) * 128, azar(i + 3) * 128, 1.5, 1.5); } }), 4, 16);
const tLocker = (col) => texCanvas(64, 256, (g) => { g.fillStyle = col; g.fillRect(0, 0, 64, 256); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 2, 256); g.fillRect(62, 0, 2, 256);
  for (let i = 0; i < 5; i++) { g.fillRect(16, 22 + i * 7, 32, 3); } for (let i = 0; i < 5; i++) g.fillRect(16, 200 + i * 7, 32, 3); g.fillStyle = '#d8d8d8'; g.fillRect(48, 112, 6, 26); g.fillStyle = '#fff'; g.font = 'bold 14px Arial'; g.fillText(String(10 + ((azar(col.length) * 80) | 0)), 20, 70); });
const tPuerta = texCanvas(128, 256, (g) => { g.fillStyle = '#b07a4a'; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(80,45,20,${0.08 + azar(i) * 0.1})`; g.beginPath(); g.moveTo(azar(i + 1) * 128, 0); g.lineTo(azar(i + 2) * 128, 256); g.stroke(); }
  g.fillStyle = '#9fd3ff'; g.fillRect(34, 34, 60, 80); g.strokeStyle = '#6b4526'; g.lineWidth = 6; g.strokeRect(34, 34, 60, 80); g.fillStyle = '#e2c27a'; g.fillRect(100, 140, 12, 22); });
const cartel = (txt, fondo = '#1f3b63', col = '#ffffff') => texCanvas(256, 80, (g) => { g.fillStyle = fondo; g.fillRect(0, 0, 256, 80); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(6, 6, 244, 68); g.fillStyle = col; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 42); });
const afiche = (f) => texCanvas(256, 360, f);
const AF = [
  afiche((g) => { const gr = g.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, '#0b1a3a'); gr.addColorStop(1, '#3a1d4a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 360); g.fillStyle = '#d9a46a'; g.beginPath(); g.arc(128, 170, 80, 0, 6.3); g.fill();
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#b77a4c' : '#ead2a8'; g.fillRect(48, 120 + i * 18, 160, 9); } g.fillStyle = '#c0533a'; g.beginPath(); g.ellipse(160, 200, 18, 10, 0, 0, 6.3); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('JÚPITER', 128, 60); g.font = '20px Arial'; g.fillText('feria de ciencias', 128, 300); }),
  afiche((g) => { g.fillStyle = '#ffd34d'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#e24a4a'; g.font = 'bold 44px Arial'; g.textAlign = 'center'; g.fillText('¡LEÉ!', 128, 80); g.fillStyle = '#2a5bd7'; for (let i = 0; i < 5; i++) g.fillRect(40 + i * 36, 140 + (i % 2) * 12, 28, 140); }),
  afiche((g) => { g.fillStyle = '#7ad3a8'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#ffffff'; g.font = 'bold 36px Arial'; g.textAlign = 'center'; g.fillText('TORNEO', 128, 70); g.fillText('DE FÚTBOL', 128, 112); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 230, 62, 0, 6.3); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(128, 230, 20, 0, 6.3); g.fill(); }),
  afiche((g) => { g.fillStyle = '#ff9ec7'; g.fillRect(0, 0, 256, 360); g.fillStyle = '#5b2a9e'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('CLUB DE', 128, 70); g.fillText('ARTE', 128, 106); ['#ff5a5a', '#ffd34d', '#5ab0ff', '#6fe39b'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(80 + (i % 2) * 96, 190 + ((i / 2) | 0) * 90, 34, 0, 6.3); g.fill(); }); }),
];

// ---------- el pasillo ----------
const mPiso = new THREE.MeshStandardMaterial({ map: tPiso, roughness: 0.16, metalness: 0.0 });
plano(ANCHO, LARGO + 4, mPiso, 0, 0, -LARGO / 2 + 1, 0, -Math.PI / 2);
const mPared = new THREE.MeshStandardMaterial({ map: tPared, roughness: 0.85 });
// (la pared derecha tiene el hueco de la puerta del Aula 3: la cámara entra por ahí)
function pared(s, z0, z1, y0, y1) { const L = z0 - z1, t = tPared.clone(); t.needsUpdate = true; t.repeat.set(L * 0.43, (y1 - y0) / ALTO); t.offset.set(0, y0 / ALTO);
  plano(L, y1 - y0, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), s * X0, (y0 + y1) / 2, (z0 + z1) / 2, -s * Math.PI / 2); }
pared(-1, 3, -21, 0, ALTO); pared(1, 3, -9.55, 0, ALTO); pared(1, -10.45, -21, 0, ALTO); pared(1, -9.55, -10.45, 1.47, ALTO);
plano(ANCHO, LARGO - 2, new THREE.MeshStandardMaterial({ map: tTecho, roughness: 0.9 }), 0, ALTO, -LARGO / 2 + 2.5, 0, Math.PI / 2);
// la puerta de entrada (detrás de la cámara) y luces del techo
plano(ANCHO, ALTO, new THREE.MeshStandardMaterial({ color: '#cfe8ff', emissive: '#bfe0ff', emissiveIntensity: 0.6 }), 0, ALTO / 2, 2.6, Math.PI);
const mLuz = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 2.2 });
for (let z = -1.5; z > -21; z -= 2.6) caja(0.9, 0.03, 0.35, mLuz, 0, ALTO - 0.02, z).castShadow = false;
export const LUCES = []; for (const z of [-3, -10, -17]) { const l = new THREE.PointLight('#fff1d8', 0, 9, 1.4); l.position.set(0, ALTO - 0.25, z); ESC.add(l); LUCES.push(l); }
// puertas de las aulas (a los dos lados) con su cartelito
const mPuerta = new THREE.MeshStandardMaterial({ map: tPuerta, roughness: 0.6 }), mMarco = M('#5a3b22');
export const PUERTAS = [];
function marco(x, y0, z) { for (const d of [-0.47, 0.47]) caja(0.07, 1.5, 0.06, mMarco, x, y0 + 0.75, z + d); caja(0.07, 0.07, 1.0, mMarco, x, y0 + 1.5, z); }
[[-4, 1, 'AULA 1'], [-10, 1, 'AULA 3'], [-16, 1, 'AULA 5'], [-4, -1, 'AULA 2'], [-10, -1, 'AULA 4'], [-16, -1, 'AULA 6']].forEach(([z, s, n]) => {
  const ry = -s * Math.PI / 2, x = s * (X0 - 0.01);
  marco(x, 0, z); const pu = new THREE.Group(); pu.position.set(x - s * 0.02, 0, z - 0.42); ESC.add(pu);
  const hoja = plano(0.84, 1.45, mPuerta, 0, 0.725, 0.42, ry); pu.remove(hoja); ESC.remove(hoja); pu.add(hoja); hoja.position.set(0, 0.725, 0.42);
  plano(0.5, 0.16, new THREE.MeshBasicMaterial({ map: cartel(n) }), x - s * 0.03, 1.75, z, ry); PUERTAS.push({ z, s, n, pu });
});
// casilleros entre las puertas
const COLS = ['#2f63c9', '#d24545', '#2f63c9', '#e2a23b'];
for (const s of [-1, 1]) for (let z = -0.8; z > -20.5; z -= 0.32) { if ([-4, -10, -16].some((zp) => Math.abs(z - zp) < 0.7)) continue;
  const c = COLS[(Math.abs(Math.round(z / 0.32)) + (s > 0 ? 0 : 1)) % 4]; caja(0.24, 1.2, 0.3, new THREE.MeshStandardMaterial({ map: tLocker(c), roughness: 0.35, metalness: 0.35 }), s * (X0 - 0.13), 0.6, z); }
// carteleras de corcho con papelitos, afiches, reloj, matafuego, bebedero, macetas
const tCorcho = texCanvas(256, 160, (g) => { g.fillStyle = '#c69a62'; g.fillRect(0, 0, 256, 160); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(90,55,25,${azar(i) * 0.3})`; g.fillRect(azar(i + 1) * 256, azar(i + 2) * 160, 2, 2); }
  ['#fff6a8', '#ffb6d3', '#b3e5ff', '#c8f7c5', '#ffffff'].forEach((c, i) => { for (let k = 0; k < 2; k++) { g.save(); g.translate(30 + i * 46 + k * 10, 34 + k * 64); g.rotate((azar(i * 3 + k) - 0.5) * 0.4); g.fillStyle = c; g.fillRect(-18, -20, 40, 46); g.fillStyle = '#e24a4a'; g.beginPath(); g.arc(2, -16, 3, 0, 6.3); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; for (let l = 0; l < 4; l++) g.fillRect(-12, -6 + l * 8, 28, 2); g.restore(); } });
  g.strokeStyle = '#7a5530'; g.lineWidth = 10; g.strokeRect(0, 0, 256, 160); });
plano(1.4, 0.88, new THREE.MeshStandardMaterial({ map: tCorcho, roughness: 1 }), X0 - 0.02, 1.55, -7.1, -Math.PI / 2);
plano(1.4, 0.88, new THREE.MeshStandardMaterial({ map: tCorcho, roughness: 1 }), -X0 + 0.02, 1.55, -13, Math.PI / 2);
[[-X0 + 0.015, -7.0, Math.PI / 2, 0], [X0 - 0.015, -13.1, -Math.PI / 2, 1], [-X0 + 0.015, -19.0, Math.PI / 2, 2], [X0 - 0.015, -1.9, -Math.PI / 2, 3]].forEach(([x, z, ry, i]) => plano(0.42, 0.6, new THREE.MeshStandardMaterial({ map: AF[i], roughness: 0.8 }), x, 1.55, z, ry));
{ const r = new THREE.Group(); r.position.set(0, 2.05, -21.9); ESC.add(r); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 32), M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.2 })); c.rotation.x = Math.PI / 2; r.add(c);
  const ar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 32), M('#d24545')); r.add(ar); const a1 = caja(0.015, 0.13, 0.01, M('#222'), 0, 0.05, 0.03, r), a2 = caja(0.012, 0.17, 0.01, M('#222'), 0.04, 0.06, 0.035, r); a1.rotation.z = 0.9; a2.rotation.z = -0.4; }
{ const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 16), M('#d8282b', { roughness: 0.35 })); m.position.set(-X0 + 0.1, 0.62, -9.0); ESC.add(m); caja(0.02, 0.06, 0.02, M('#222'), -X0 + 0.1, 0.81, -9.0); }
for (const z of [-2.6, -18.6]) { const mz = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.24, 10), M('#c96a3e')); mz.position.set(X0 - 0.2, 0.12, z); ESC.add(mz);
  for (let k = 0; k < 7; k++) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.38, 5), M('#3f9a4a', { flatShading: true })); h.position.set(X0 - 0.2 + (azar(k) - 0.5) * 0.14, 0.4, z + (azar(k + 3) - 0.5) * 0.14); h.rotation.set((azar(k + 1) - 0.5) * 0.8, 0, (azar(k + 2) - 0.5) * 0.8); ESC.add(h); } }
// ---------- la escalera al fondo (doble altura) y el piso de arriba ----------
const H2 = 2.4; const mEsc = M('#d9d3c4', { roughness: 0.5 }), mBaranda = M('#2f6f7c', { roughness: 0.4, metalness: 0.4 });
for (let i = 0; i < 12; i++) caja(ANCHO - 0.2, 0.2 * (i + 1), 0.36, mEsc, 0, 0.1 * (i + 1), -21.2 - i * 0.36);
caja(ANCHO, 0.12, 4.8, mEsc, 0, H2 - 0.06, -27.6);
for (const s of [-1, 1]) { const b = caja(0.05, 0.05, 4.6, mBaranda, s * (X0 - 0.12), 1.55, -23.3); b.rotation.x = Math.atan2(H2, 4.3); for (let i = 0; i < 9; i++) caja(0.025, 0.7, 0.025, mBaranda, s * (X0 - 0.12), 0.45 + i * 0.26, -21.3 - i * 0.48); }
for (const s of [-1, 1]) plano(10, 5.2, mPared, s * X0, 2.6, -25.5, -s * Math.PI / 2);
plano(ANCHO, 5.2, mPared, 0, 2.6, -30.4, 0);
plano(ANCHO, 9, new THREE.MeshStandardMaterial({ map: tTecho }), 0, 5.0, -25.5, 0, Math.PI / 2);
// arriba: dos aulas más y una ventana alta con el cielo
[[-1, 'AULA 7'], [1, 'AULA 8']].forEach(([s, n]) => { const x = s * (X0 - 0.01), ry = -s * Math.PI / 2; marco(x, H2, -28.8); plano(0.84, 1.45, mPuerta, x - s * 0.02, H2 + 0.725, -28.8, ry); plano(0.5, 0.16, new THREE.MeshBasicMaterial({ map: cartel(n) }), x - s * 0.03, H2 + 1.75, -28.8, ry); });
plano(1.6, 0.9, new THREE.MeshBasicMaterial({ map: texCanvas(128, 72, (g) => { const gr = g.createLinearGradient(0, 0, 0, 72); gr.addColorStop(0, '#ff9a5a'); gr.addColorStop(1, '#ffd9a0'); g.fillStyle = gr; g.fillRect(0, 0, 128, 72); g.strokeStyle = '#5a3b22'; g.lineWidth = 6; g.strokeRect(0, 0, 128, 72); g.fillRect(62, 0, 4, 72); }) }), 0, H2 + 1.6, -30.38);
{ const l = new THREE.PointLight('#ffd2a0', 0, 8, 1.4); l.position.set(0, 4.3, -27); ESC.add(l); LUCES.push(l); }

// ---------- el Aula 3 por dentro ----------
export const AULA = new THREE.Group(); ESC.add(AULA);
const AX0 = X0, AX1 = 8.5, AZ0 = -6.5, AZ1 = -13.5, AW = AX1 - AX0, AD = AZ0 - AZ1;
const tMadera = rep(texCanvas(256, 64, (g) => { g.fillStyle = '#c99a66'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(120,70,30,0.12)' : 'rgba(255,240,210,0.08)'; g.fillRect(0, i * 8, 256, 8); } for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(90,50,20,0.25)'; g.fillRect(azar(i) * 256, 0, 1.5, 64); } }), 4, 10);
plano(AW, AD, new THREE.MeshStandardMaterial({ map: tMadera, roughness: 0.32 }), (AX0 + AX1) / 2, 0.001, (AZ0 + AZ1) / 2, 0, -Math.PI / 2, AULA);
const mParA = new THREE.MeshStandardMaterial({ map: rep(texCanvas(64, 256, (g) => { g.fillStyle = '#fbf1dc'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#e8a25a'; g.fillRect(0, 170, 64, 86); g.fillStyle = '#c97a3a'; g.fillRect(0, 166, 64, 6); }), 6, 1), roughness: 0.9 });
plano(AW, ALTO, mParA, (AX0 + AX1) / 2, ALTO / 2, AZ0, Math.PI, 0, AULA); plano(AW, ALTO, mParA, (AX0 + AX1) / 2, ALTO / 2, AZ1, 0, 0, AULA);
plano(AW, AD, new THREE.MeshStandardMaterial({ map: tTecho }), (AX0 + AX1) / 2, ALTO, (AZ0 + AZ1) / 2, 0, Math.PI / 2, AULA);
// la pared de los ventanales (atardecer)
const tCielo = texCanvas(512, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5a6fd6'); gr.addColorStop(0.45, '#ff9a6a'); gr.addColorStop(0.8, '#ffd59a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = 'rgba(255,240,220,0.9)'; g.beginPath(); g.arc(360, 170, 26, 0, 6.3); g.fill(); g.fillStyle = '#3d5a3a'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(i * 22, 236 - azar(i) * 26, 24 + azar(i + 4) * 12, 0, 6.3); g.fill(); } g.fillStyle = '#2b3b2e'; g.fillRect(0, 238, 512, 18); });
plano(AD, ALTO, new THREE.MeshBasicMaterial({ map: tCielo }), AX1 + 0.02, ALTO / 2, (AZ0 + AZ1) / 2, -Math.PI / 2, 0, AULA);
const mVent = M('#f4efe6', { roughness: 0.5 });
caja(0.1, 0.62, AD, mVent, AX1, 0.31, (AZ0 + AZ1) / 2, AULA); caja(0.1, 0.25, AD, mVent, AX1, ALTO - 0.125, (AZ0 + AZ1) / 2, AULA);
for (let i = 0; i <= 4; i++) caja(0.1, ALTO, 0.08, mVent, AX1, ALTO / 2, AZ0 - i * AD / 4, AULA);
caja(0.08, 0.05, AD, mVent, AX1 - 0.01, 1.42, (AZ0 + AZ1) / 2, AULA);
// pizarrón verde con tiza (el sistema solar y «JÚPITER 2011»)
const tPiz = texCanvas(512, 200, (g) => { g.fillStyle = '#2f5a45'; g.fillRect(0, 0, 512, 200); for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(azar(i) * 512, azar(i + 1) * 200, 6, 2); }
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.font = '26px Arial'; g.fillText('Tarea: el sistema solar', 22, 36);
  [10, 18, 24, 22, 60, 50].forEach((r, i) => { g.beginPath(); g.arc(80 + i * 72, 120, r * 0.5, 0, 6.3); g.stroke(); }); g.beginPath(); g.ellipse(368, 120, 52, 14, 0, 0, 6.3); g.stroke(); g.fillText('Júpiter', 330, 180);
  g.strokeStyle = 'rgba(255,230,120,0.9)'; g.beginPath(); g.arc(80, 120, 18, 0, 6.3); g.stroke(); });
caja(3.2, 1.1, 0.05, M('#5a3b22'), 4.9, 1.35, AZ0 - 0.04, AULA); plano(3.05, 0.98, new THREE.MeshStandardMaterial({ map: tPiz, roughness: 0.95 }), 4.9, 1.35, AZ0 - 0.07, Math.PI, 0, AULA);
caja(3.0, 0.03, 0.08, M('#8a6a4a'), 4.9, 0.78, AZ0 - 0.08, AULA);
// afiches del aula, estante con libros, globo terráqueo, mochilas
[[2.4, 0], [7.6, 3]].forEach(([x, i]) => plano(0.48, 0.66, new THREE.MeshStandardMaterial({ map: AF[i], roughness: 0.8 }), x, 1.5, AZ1 + 0.02, 0, 0, AULA));
const est = new THREE.Group(); est.position.set(2.2, 0, AZ1 + 0.22); AULA.add(est); caja(1.1, 0.95, 0.3, M('#8a5a34'), 0, 0.475, 0, est);
for (let f = 0; f < 3; f++) for (let k = 0; k < 9; k++) { const w = 0.05 + azar(f * 9 + k) * 0.04, h = 0.18 + azar(f * 9 + k + 3) * 0.08; caja(w, h, 0.18, M(['#d24545', '#2f63c9', '#e2a23b', '#3f9a4a', '#7a4bd6', '#f2f0ea'][(f * 9 + k) % 6], { roughness: 0.6 }), -0.45 + k * 0.105, 0.1 + f * 0.3 + h / 2, 0.04, est); }
{ const gl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshStandardMaterial({ map: texCanvas(128, 64, (g) => { g.fillStyle = '#3b7bd6'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#5bb85a'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(azar(i) * 128, 10 + azar(i + 2) * 44, 6 + azar(i + 4) * 12, 4 + azar(i + 5) * 8, 0, 0, 6.3); g.fill(); } }), roughness: 0.4 })); gl.position.set(2.5, 1.12, AZ1 + 0.22); AULA.add(gl); caja(0.02, 0.18, 0.02, M('#222'), 2.5, 1.0, AZ1 + 0.22, AULA); }
// bancos: filas de pupitres; la mesa de la tripulación (dos pupitres juntos) y el banco del Traidor al fondo
export const MESA = new V3(4.4, 0, -9.6), BANCO_T = new V3(7.45, 0, -12.55);
const mTapa = new THREE.MeshStandardMaterial({ map: tMadera, roughness: 0.4 }), mPata = M('#5d6a74', { metalness: 0.6, roughness: 0.35 }), mSilla = M('#3b72c9', { roughness: 0.5 });
function pupitre(x, z, ancho = 0.62, prof = 0.42, ry = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; AULA.add(g); caja(ancho, 0.03, prof, mTapa, 0, 0.44, 0, g); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caja(0.025, 0.44, 0.025, mPata, a * (ancho / 2 - 0.03), 0.22, b * (prof / 2 - 0.03), g); return g; }
function silla(x, z, ry = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; AULA.add(g); caja(0.3, 0.025, 0.28, mSilla, 0, 0.26, 0, g); caja(0.3, 0.26, 0.025, mSilla, 0, 0.42, -0.14, g); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caja(0.02, 0.26, 0.02, mPata, a * 0.13, 0.13, b * 0.12, g); return g; }
for (const [x, z] of [[3.0, -7.6], [4.3, -7.6], [5.6, -7.6], [6.9, -7.6], [3.0, -12.3], [4.3, -12.3], [5.8, -12.3], [6.9, -9.6]]) { pupitre(x, z); silla(x, z - 0.36); }
pupitre(MESA.x, MESA.z, 1.25, 0.8); // la mesa de la tripulación
export const SILLAS = [[MESA.x - 0.32, MESA.z + 0.6, Math.PI], [MESA.x + 0.32, MESA.z + 0.6, Math.PI], [MESA.x - 0.32, MESA.z - 0.6, 0], [MESA.x + 0.32, MESA.z - 0.6, 0]];
for (const [x, z, r] of SILLAS) silla(x, z, r);
pupitre(BANCO_T.x, BANCO_T.z, 0.62, 0.42, -Math.PI / 2); silla(BANCO_T.x + 0.36, BANCO_T.z, -Math.PI / 2);
for (const [x, z, c] of [[MESA.x - 0.9, MESA.z + 0.5, '#d24545'], [MESA.x + 0.95, MESA.z - 0.4, '#2f63c9'], [MESA.x + 0.2, MESA.z + 1.0, '#e2a23b']]) { const mo = caja(0.22, 0.26, 0.12, M(c, { roughness: 0.7 }), x, 0.13, z, AULA); mo.rotation.y = azar(x) * 2; }
// la luz del atardecer por los ventanales + relleno
export const SOLA = new THREE.DirectionalLight('#ffb070', 0); SOLA.position.set(AX1 + 6, 3.2, -8); SOLA.target.position.set(5, 0, -10); SOLA.castShadow = true; SOLA.shadow.mapSize.set(1024, 1024);
Object.assign(SOLA.shadow.camera, { left: -6, right: 6, top: 4, bottom: -4, near: 0.5, far: 20 }); SOLA.shadow.bias = -0.0005; AULA.add(SOLA, SOLA.target);
export const RELLENO_A = new THREE.PointLight('#ffe6c8', 0, 10, 1.4); RELLENO_A.position.set(4.5, 2.0, -9.5); AULA.add(RELLENO_A);
// una pared del pasillo con el hueco de la puerta del Aula 3 (sin tapa: se ve adentro desde el pasillo)
export const CENTRO_AULA = new V3((AX0 + AX1) / 2, 0, (AZ0 + AZ1) / 2);

export function ponerSilla(x, z, ry) { return silla(x, z, ry); }
