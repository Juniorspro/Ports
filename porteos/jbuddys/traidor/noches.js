// «Las noches del Traidor» (9:16): cuando todos duermen, el Traidor camina solo por el lobby nevado. Acaricia al gato,
// le saca una foto a Júpiter (de donde se fue solo en 2011), encuentra a Keys perdida en la nieve —por eso Keys siempre
// aparece— y la deja en la puerta de la casa de la tripulación con una flor. Nadie sabe que es él. Cámara en mano, de noche.
import * as B from './base.js';
import { GRADOS } from './post.js';
import { fuentes, crearCorto, texto } from './kit.js';
const { THREE, esc, cam, W, H, V3, cl, lerp, suave, eio, eout, azar, fbm, mirar, poner, clip, reposo, rot, brazos, piernas, parado, caminar, huesoPos, sueloY, recortar, texCanvas, texSuave, X, Y, Z } = B;

await fuentes([['CaveatBrush', 'xCaveatBrush.woff2'], ['PatrickHand', 'xPatrickHand.woff2']]); await document.fonts.load('200px Anton');
const DUR = 25.0;
const C = crearCorto({ titulo: 'Las noches del Traidor', dur: DUR, cancionDesde: 0, cancionHasta: 22.4, sfx: 'sfx_noches.mp3', aviso: 'Canción: elegí el video o audio del edit nocturno (la segunda canción)' });
const { S, toma } = C;
GRADOS.noche = { lift: [0.01, 0.02, 0.05], gam: [1.0, 1.0, 1.05], gain: [0.98, 1.0, 1.06], sat: 0.62, cont: 1.14, vig: 0.62, ca: 0.006, grano: 0.075, flare: '#ffd9a8' };

// ---------- el lobby de noche ----------
const J = await B.cargarLobby({});
const y0 = sueloY(0, 110), CEN = new V3(0, y0, 110);
const lunaDir = new V3(-0.35, 0.8, -0.5).normalize();
const cielo = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), B.cieloMat('#03050c', '#081022', '#16203c', [lunaDir.x, lunaDir.y, lunaDir.z], '#9fb2e6')); esc.add(cielo);
const hemi = new THREE.HemisphereLight('#3a4f8a', '#0b0d18', 0.5); esc.add(hemi);
const luna = new THREE.DirectionalLight('#9fb8ff', 0.55); luna.castShadow = true; luna.shadow.mapSize.set(2048, 2048); luna.shadow.bias = -0.0004; Object.assign(luna.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 220 }); esc.add(luna, luna.target);
esc.fog = new THREE.Fog('#0a1024', 16, 150);
{ const n = 3500, pos = new Float32Array(n * 3), col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new V3(azar(i) - 0.5, azar(i + n) * 0.9 + 0.08, azar(i + 2 * n) - 0.5).normalize().multiplyScalar(2500); pos.set([v.x, v.y + CEN.y, v.z + CEN.z], i * 3); const b = 0.45 + azar(i + 9) * 0.55; col.set([b * 0.92, b * 0.96, b], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const st = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false })); esc.add(st); }
// Júpiter en el cielo (bandas y la mancha roja), un poco apagado
const texJ = texCanvas(512, 256, (g, w, h) => { const im = g.createImageData(w, h); const pal = [[226, 212, 186], [196, 160, 120], [238, 226, 205], [170, 120, 88], [222, 196, 160], [150, 110, 84], [232, 220, 196], [188, 146, 108]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const la = y / h, tur = (fbm(x / 30, y / 9, 5) - 0.5) * 0.06; const b = (la + tur) * 14 + 28, i0 = Math.floor(b) % 8, f = b - Math.floor(b), i1 = (i0 + 1) % 8, s = f * f * (3 - 2 * f);
    let c = [0, 1, 2].map((k) => pal[i0][k] * (1 - s) + pal[i1][k] * s); const dx = (x / w - 0.62) * 2.2, dy = (la - 0.64) * 6.5, dr = dx * dx + dy * dy; if (dr < 1) { const kk = (1 - dr) * 0.85; c = [c[0] * (1 - kk) + 190 * kk, c[1] * (1 - kk) + 92 * kk, c[2] * (1 - kk) + 64 * kk]; }
    const k = (y * w + x) * 4; im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); });
const JUP = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 32), new THREE.MeshBasicMaterial({ map: texJ, fog: false, color: '#b8b0a8' })); JUP.position.copy(CEN).add(new V3(-300, 760, -980)); JUP.rotation.set(0.15, 0.5, 0.1); esc.add(JUP);
{ const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: texSuave, color: '#ffd9b0', transparent: true, opacity: 0.18, depthWrite: false, fog: false })); h.scale.setScalar(380); h.position.copy(JUP.position); esc.add(h); }

// ---------- faroles, banco, la casa de la tripulación ----------
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const conoTex = texCanvas(64, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,214,160,0.13)'); gr.addColorStop(1, 'rgba(255,214,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256); });
const FAROLES = [];
function farol(x, z) { const g = new THREE.Group(), y = sueloY(x, z); g.position.set(x, y, z); esc.add(g); const mP = M('#1c2a24', { metalness: 0.5, roughness: 0.4 });
  const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8), mP); poste.position.y = 1.8; poste.castShadow = true; g.add(poste);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 0.32, 8), mP); cab.position.y = 3.65; g.add(cab);
  const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd9a0', fog: false })); bulbo.position.y = 3.45; g.add(bulbo);
  const cono = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.3, 24, 1, true), new THREE.MeshBasicMaterial({ map: conoTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); cono.position.y = 1.72; g.add(cono);
  const luz = new THREE.PointLight('#ffc27a', 0, 13, 1.5); luz.position.y = 3.3; g.add(luz); FAROLES.push({ g, luz, p: new V3(x, y, z) }); return g; }
for (const z of [99, 105, 111, 117, 123]) { farol(3.3, z); farol(-3.3, z + 3); }
function banco(x, z, ry) { const g = new THREE.Group(); g.position.set(x, sueloY(x, z), z); g.rotation.y = ry; esc.add(g); const mM = M('#5a3b26', { roughness: 0.8 }), mH = M('#20252a', { metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.12), mM); t.position.set(0, 0.45, -0.14 + i * 0.14); t.castShadow = true; g.add(t); }
  for (let i = 0; i < 2; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.04), mM); t.position.set(0, 0.62 + i * 0.16, -0.24); t.rotation.x = -0.15; g.add(t); }
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), mH); p.position.set(s * 0.7, 0.225, -0.02); g.add(p); }
  const nv = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.4), M('#e8eef8', { roughness: 0.95 })); nv.position.set(0, 0.485, 0); g.add(nv); return g; }
banco(2.3, 111.4, -Math.PI / 2); banco(-2.3, 104.6, Math.PI / 2);
// la casa (madera, techo con nieve, ventanas cálidas, puerta con felpudo)
const CASA = new V3(-7.2, sueloY(-7.2, 116), 116);
{ const g = new THREE.Group(); g.position.copy(CASA); g.rotation.y = Math.PI / 2; esc.add(g);
  const tM = texCanvas(128, 128, (c) => { c.fillStyle = '#7a4a2e'; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#6b3f26' : '#82512f'; c.fillRect(0, i * 16, 128, 15); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, i * 16 + 15, 128, 1); } }); tM.wrapS = tM.wrapT = THREE.RepeatWrapping; tM.repeat.set(3, 2);
  const pared = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 3.4), M('#ffffff', { map: tM, roughness: 0.85 })); pared.position.y = 1.2; pared.castShadow = pared.receiveShadow = true; g.add(pared);
  const techo = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.6, 3, 1), M('#3a2a2a', { roughness: 0.9, flatShading: true })); techo.rotation.z = Math.PI / 2; techo.rotation.x = Math.PI / 2; techo.position.y = 3.05; techo.scale.set(1, 1, 0.55); techo.castShadow = true; g.add(techo);
  const nieveT = new THREE.Mesh(new THREE.CylinderGeometry(2.66, 2.66, 4.7, 3, 1, false, -0.25, 2.6), M('#eef3ff', { roughness: 0.95, flatShading: true })); nieveT.rotation.copy(techo.rotation); nieveT.position.copy(techo.position).add(new V3(0, 0.05, 0)); nieveT.scale.copy(techo.scale); g.add(nieveT);
  const mV = new THREE.MeshBasicMaterial({ color: '#d98a2a', fog: false }); for (const x of [-1.2, 1.2]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.6), mV); v.position.set(x, 1.4, 1.705); g.add(v); const mc = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.06), M('#2a1a10')); mc.position.set(x, 1.4, 1.73); g.add(mc); const mv = mc.clone(); mv.rotation.z = Math.PI / 2; mv.scale.x = 0.85; g.add(mv); }
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.5, 0.06), M('#3d2416')); puerta.position.set(0, 0.75, 1.72); g.add(puerta); const pom = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M('#e2c27a', { metalness: 0.8, roughness: 0.3 })); pom.position.set(0.26, 0.75, 1.76); g.add(pom);
  const felp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.02, 0.45), M('#7a2a2a', { roughness: 1 })); felp.position.set(0, 0.01, 2.0); g.add(felp);
  const l = new THREE.PointLight('#ffb35a', 4, 7, 1.5); l.position.set(0, 1.4, 2.4); g.add(l);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.4), M('#5a4a46')); ch.position.set(1.1, 3.5, -0.6); g.add(ch); }
const PUERTA = CASA.clone().add(new V3(2.0, 0, 0)); // (el felpudo, mirando a la avenida)
// ramas peladas (para mirar a Júpiter entre ellas)
const RAMAS = new THREE.Group(); RAMAS.visible = false; esc.add(RAMAS); { const mR = new THREE.MeshBasicMaterial({ color: '#05060a', fog: false }); const rama = (p, d, l, r, n) => { if (n === 0 || l < 0.15) return; const fin = p.clone().addScaledVector(d, l); const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, l, 5), mR); m.position.copy(p).lerp(fin, 0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d); RAMAS.add(m);
  for (let i = 0; i < 2 + (n > 2 ? 1 : 0); i++) { const nd = d.clone().add(new V3((azar(n * 7 + i + l) - 0.5) * 1.3, azar(n * 3 + i) * 0.5, (azar(n * 5 + i + r) - 0.5) * 1.3)).normalize(); rama(fin, nd, l * 0.72, r * 0.65, n - 1); } };
  rama(new V3(0, 0, 0), new V3(0.1, 1, -0.2).normalize(), 2.2, 0.16, 6); RAMAS.position.copy(CEN).add(new V3(-1.5, 0, 101 - CEN.z)); }
// nieve que cae (alrededor de la cámara)
const NIEVE = (() => { const n = 1600, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texSuave, size: 0.06, transparent: true, depthWrite: false, opacity: 0.85, color: '#dfe8ff' })); p.frustumCulled = false; esc.add(p); return p; })();
function nevar(t, c) { const p = NIEVE.geometry.attributes.position, n = p.count; for (let i = 0; i < n; i++) { const f = ((t * 0.12 + azar(i)) % 1); p.setXYZ(i, c.x + (azar(i + 1) - 0.5) * 16 + Math.sin(t * 0.6 + i) * 0.3, c.y + 7 - f * 9, c.z + (azar(i + 2) - 0.5) * 16 + Math.cos(t * 0.4 + i) * 0.3); } p.needsUpdate = true; }

// ---------- personajes: el Traidor, Keys (dormida en la nieve), el gato ----------
const [gt, gk, gg] = await Promise.all([B.cargar('../glb/astronauta_serio.glb'), B.cargar('../glb/keys_1_dorada.glb'), B.cargar('../glb/gato_oiia_1_quieto.glb')]);
const TR = B.personaje(gt, 0.95), KEYS = B.personaje(gk, 0.32), GATO = B.personaje(gg, 0.42);
// la flor (tallo, hojas y pétalos facetados)
const FLOR = (() => { const g = new THREE.Group(); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.32, 5), M('#2f6a2a')); t.position.y = 0.16; g.add(t);
  for (let i = 0; i < 9; i++) { const pe = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), M('#c4142a', { roughness: 0.5, flatShading: true })); const a = i * 2.4, r = 0.012 + (i / 9) * 0.02; pe.position.set(Math.cos(a) * r, 0.33 + (i % 3) * 0.008, Math.sin(a) * r); pe.scale.set(0.8, 1.1, 0.5); pe.rotation.set(azar(i), a, azar(i + 3)); g.add(pe); }
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 3), M('#3f8a3a', { flatShading: true })); h.scale.set(1.6, 0.25, 0.7); h.position.set(0.03, 0.14, 0); g.add(h); g.visible = false; esc.add(g); return g; })();
// el celu con la foto de Júpiter
const CEL = (() => { const g = new THREE.Group(); const cv = document.createElement('canvas'); cv.width = 180; cv.height = 320; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const k = cv.getContext('2d'); k.fillStyle = '#060a18'; k.fillRect(0, 0, 180, 320); for (let i = 0; i < 80; i++) { k.fillStyle = `rgba(255,255,255,${azar(i) * 0.8})`; k.fillRect(azar(i + 1) * 180, azar(i + 2) * 320, 1.5, 1.5); } k.drawImage(texJ.image, 30, 110, 120, 60);
  k.fillStyle = 'rgba(255,255,255,0.9)'; k.beginPath(); k.arc(90, 296, 14, 0, 6.3); k.fill();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.083, 0.15, 0.008), M('#111318', { metalness: 0.5, roughness: 0.3 }))); const pan = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.1333), new THREE.MeshBasicMaterial({ map: tx, fog: false })); pan.position.z = 0.0045; g.add(pan); g.visible = false; esc.add(g); return g; })();

// ---------- cámara en mano ----------
function enMano(k = 1, t) { cam.rotateX((fbm(t * 0.9, 1.3, 3) - 0.5) * 0.05 * k); cam.rotateY((fbm(t * 0.8 + 7, 2.1, 3) - 0.5) * 0.06 * k); cam.rotateZ((fbm(t * 0.6 + 3, 5.2, 3) - 0.5) * 0.04 * k); }
function noche(t, c) { luna.position.copy(c).addScaledVector(lunaDir, 80); luna.target.position.copy(c); luna.target.updateMatrixWorld(); nevar(t, cam.position);
  const d = FAROLES.map((f) => [f, f.p.distanceTo(c)]).sort((a, b) => a[1] - b[1]); d.forEach(([f], i) => { f.luz.intensity = i < 5 ? 7 : 0; }); recortar(c, 160, 30); }
const parte = (p, t) => { p.raiz.updateMatrixWorld(true); };

// ---------- las tomas ----------
toma('cielo', 0, 1.6, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.5; noche(t, CEN); const c = CEN.clone().add(new V3(0.6, 1.2, 4)); mirar(c, JUP.position, 40, 0.02); enMano(0.6, t); S.fx.negro = 1 - suave(lt / 0.9); });
toma('banco', 1.6, 4.4, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.55; S.fx.umbral = 0.82; const b = new V3(2.3, sueloY(2.3, 111.4), 111.4); noche(t, b);
  mirar(b.clone().add(new V3(-4.2 + lt * 0.25, 1.15, 2.6)), b.clone().add(new V3(0.2, 0.7, -0.6)), 44, 0); enMano(1, t); });
toma('gato', 4.4, 7.0, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.5; const p = new V3(-1.4, sueloY(-1.4, 108.0), 108.0); noche(t, p);
  poner(GATO, p, 0.9, 0); GATO.raiz.rotation.z = Math.PI / 2 * 0.92; GATO.raiz.position.y += 0.1; parte(GATO);
  poner(TR, p.clone().add(new V3(-0.62, 0, 0.12)), Math.PI / 2 - 0.2); reposo(TR); piernas(TR, [0.15, -0.4, 1], [0.08, -1, -0.5], [-0.15, -0.8, 0.6], [-0.08, -1, -0.2]); rot(TR, 'Spine01', X, 0.55); rot(TR, 'neck', X, 0.35);
  const ac = Math.sin(lt * 3.2) * 0.18; brazos(TR, [0.3, -0.8, 0.3], [0.2, -1, 0.1], [-0.3, -0.55, 0.8], [-0.1 + ac, -0.7, 0.8]); TR.raiz.position.y -= 0.22; parte(TR);
  mirar(p.clone().add(new V3(0.95, 0.42, 0.95)), p.clone().add(new V3(-0.25, 0.22, 0)), 42, -0.05); enMano(0.7, t); S.sujetos = [TR.raiz]; });
toma('foto', 7.0, 8.0, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.6; const p = new V3(-0.4, y0, 107.5); noche(t, p); poner(TR, p, Math.PI + 0.3); reposo(TR); parado(TR, t);
  brazos(TR, [0.3, 0.55, 0.8], [-0.3, 0.8, 0.5], [-0.3, 0.55, 0.8], [0.3, 0.8, 0.5]); rot(TR, 'neck', X, -0.55); parte(TR);
  const a = huesoPos(TR, 'LeftHand'), b = huesoPos(TR, 'RightHand'); CEL.position.copy(a.lerp(b, 0.5)).add(new V3(0, 0.05, 0)); CEL.lookAt(huesoPos(TR, 'Head')); CEL.visible = true;
  const f = new V3(Math.sin(Math.PI + 0.3), 0, Math.cos(Math.PI + 0.3)); mirar(p.clone().addScaledVector(f, -0.95).add(new V3(0.3, 0.45, 0)), CEL.position.clone(), 52, 0.03); enMano(0.6, t); S.sujetos = [TR.raiz]; });
toma('ramas', 8.0, 10.4, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.5; const c = CEN.clone().add(new V3(-1.2, 0.9, -6)); noche(t, c); const dj = JUP.position.clone().sub(c).normalize(); RAMAS.position.copy(c).addScaledVector(dj, 2.6).add(new V3(0.4, -2.4, 0)); RAMAS.visible = true;
  const o = JUP.position.clone(); mirar(c, o, lerp(34, 30, lt / 2.4), lt * 0.05); enMano(0.5, t); });
toma('calle', 10.4, 12.0, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.55; const z = 116 - lt * 1.4, p = new V3(0.2, sueloY(0.2, z), z); noche(t, p); poner(TR, p, Math.PI); caminar(TR, t, { paso: 4.6, amp: 0.3 }); parte(TR);
  mirar(p.clone().add(new V3(0.5, 1.0, 3.6)), p.clone().add(new V3(0, 0.6, -3)), 44, 0); enMano(1.2, t); });
toma('llave', 12.0, 13.2, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.65; const p = new V3(-1.2, sueloY(-1.2, 112.6), 112.6); noche(t, p);
  const sube = eio((lt - 0.5) / 0.6); poner(KEYS, p.clone().add(new V3(0, 0.04 + sube * 0.42, 0)), 0.4); KEYS.raiz.rotation.x = Math.PI / 2 * (1 - sube); if (lt > 0.5) clip(KEYS, 'hablar', lt * 0.4, 1); parte(KEYS);
  poner(TR, p.clone().add(new V3(-0.45, 0, 0.1)), Math.PI / 2); reposo(TR); piernas(TR, [0.15, -0.4, 1], [0.08, -1, -0.5], [-0.15, -0.8, 0.6], [-0.08, -1, -0.2]); rot(TR, 'Spine01', X, 0.55); brazos(TR, [0.3, -0.8, 0.3], [0.2, -1, 0.1], [-0.25, lerp(-0.7, -0.2, sube), 0.85], [-0.05, lerp(-0.85, 0.2, sube), 0.9]); TR.raiz.position.y -= 0.22; parte(TR);
  mirar(p.clone().add(new V3(0.75, 0.38, 0.7)), p.clone().add(new V3(-0.12, 0.15 + sube * 0.3, 0)), 40, 0); enMano(0.5, t); S.sujetos = [TR.raiz]; });
toma('niebla', 13.2, 15.0, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.7; S.fx.umbral = 0.78; const f = FAROLES[6].p; noche(t, f); esc.fog.near = 4; esc.fog.far = 42;
  poner(TR, f.clone().add(new V3(-0.9, 0, 0.4)), 0.4 + Math.PI); parado(TR, t, { cabeza: -0.4 }); parte(TR); mirar(f.clone().add(new V3(-7.5, 1.3, 9.5)), f.clone().add(new V3(-0.6, 1.4, 0)), 40, 0); enMano(0.5, t); S.sujetos = [TR.raiz]; });
toma('farol', 15.0, 16.4, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.9; S.fx.umbral = 0.7; const f = FAROLES[4].p; noche(t, f); mirar(f.clone().add(new V3(-1.2, 2.6, 1.6)), f.clone().add(new V3(0, 3.45, 0)), 40, 0); enMano(0.6, t); });
toma('flor', 16.4, 18.4, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.7; const f = FAROLES[5].p, p = f.clone().add(new V3(0.7, 0, -0.5)); noche(t, f); poner(TR, p, Math.PI - 0.4); reposo(TR); parado(TR, t);
  brazos(TR, [0.28, -0.4, 0.8], [-0.2, 0.3, 1], [-0.28, -0.4, 0.8], [0.2, 0.3, 1]); rot(TR, 'neck', X, 0.45); parte(TR);
  const a = huesoPos(TR, 'LeftHand'), b = huesoPos(TR, 'RightHand'); FLOR.position.copy(a).add(new V3(0, -0.05, 0)); FLOR.visible = true; FLOR.rotation.set(0.2, 0, -0.2);
  poner(KEYS, b.clone().add(new V3(0, 0.02, 0)), Math.PI); KEYS.raiz.rotation.x = 0.3; parte(KEYS);
  const c = a.clone().lerp(b, 0.5), fw = new V3(Math.sin(Math.PI - 0.4), 0, Math.cos(Math.PI - 0.4)), der = new V3(fw.z, 0, -fw.x); const cab = huesoPos(TR, 'Head'); mirar(cab.clone().addScaledVector(fw, -0.62).addScaledVector(der, 0.42).add(new V3(0, 0.32, 0)), c.clone().add(new V3(0, 0.06, 0)), 38, 0); enMano(0.5, t); });
toma('casa', 18.4, 21.6, (lt, t) => { S.fx.grado = 'noche'; S.fx.bloom = 0.6; noche(t, PUERTA); const ini = PUERTA.clone().add(new V3(1.6, 0, -0.4)), dej = PUERTA.clone().add(new V3(0.45, 0, 0));
  if (lt < 1.1) { const k = eio(lt / 1.1); poner(TR, ini.clone().lerp(dej, k), -Math.PI / 2); caminar(TR, t, { paso: 4.2, amp: 0.28 }); }
  else if (lt < 2.0) { poner(TR, dej, -Math.PI / 2); reposo(TR); const k = suave((lt - 1.1) / 0.4) * (1 - suave((lt - 1.7) / 0.3)); rot(TR, 'Spine01', X, 0.7 * k); brazos(TR, [0.3, -1, 0.3 * k], [0.2, -1, 0.6 * k], [-0.3, -1, 0.3 * k], [-0.2, -1, 0.6 * k]); }
  else { const k = eio((lt - 2.0) / 1.2); poner(TR, dej.clone().lerp(ini.clone().add(new V3(1.2, 0, 2.5)), k), Math.PI * 0.25); caminar(TR, t, { paso: 4.2, amp: 0.28 }); }
  parte(TR); if (lt > 1.4) { FLOR.visible = true; FLOR.position.copy(PUERTA).add(new V3(0.12, 0.02, 0.1)); FLOR.rotation.set(Math.PI / 2 - 0.1, 0.3, 0); poner(KEYS, PUERTA.clone().add(new V3(0.1, 0.03, -0.18)), 0.3); KEYS.raiz.rotation.x = Math.PI / 2; parte(KEYS); }
  mirar(PUERTA.clone().add(new V3(7.8, 2.0, 3.6)), PUERTA.clone().add(new V3(-0.8, 1.4, 0)), 46, 0); enMano(0.4, t); S.sujetos = [TR.raiz]; });
toma('fin', 21.6, DUR, (lt, t) => { S.usar3d = false; S.d2 = () => {}; });

C.arrancar({
  reset: () => { for (const p of [TR, KEYS, GATO]) { p.raiz.visible = false; p.raiz.rotation.set(0, 0, 0); } FLOR.visible = false; CEL.visible = false; RAMAS.visible = false; esc.fog.near = 16; esc.fog.far = 150; },
  ui: (g, u, t) => {},
  letras: null,
});
// los textos a mano (abajo, chiquitos, como notas)
const NOTAS = [['todas las noches, cuando los demás duermen…', 0.6, 3.6], ['mira a Júpiter, de donde se fue solo', 7.1, 8.8], ['encuentra lo que otros pierden', 12.0, 13.9], ['y lo deja en la puerta', 18.7, 20.9], ['nadie sabe que es él.', 21.9, 23.4]];
const cuadro0 = window.cuadro;
window.cuadro = (t, crudo) => { const c = cuadro0(t, true), g = c.getContext('2d');
  for (const [s, a, b] of NOTAS) { if (t < a || t >= b) continue; const k = Math.min(suave((t - a) / 0.5), 1 - suave((t - b + 0.5) / 0.5)); g.save(); g.globalAlpha = k * 0.92; g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 16; texto(g, s, W / 2, H * 0.8, 58, '#f2ecdf', 'PatrickHand'); g.restore(); }
  if (t > 23.0) { const k = suave((t - 23.0) / 0.7); g.save(); g.globalAlpha = k; texto(g, 'LAS NOCHES', W / 2, H * 0.46, 150, '#f2ecdf', 'Anton'); texto(g, 'DEL TRAIDOR', W / 2, H * 0.46 + 150, 150, '#ff4b3a', 'Anton'); g.restore(); }
  return crudo ? c : c.toDataURL('image/jpeg', 0.9); };
