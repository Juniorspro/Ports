// JBuddys: pantalla de carga (módulo ES, se ejecuta antes que app.js).
// - Precarga REAL con progreso en bytes: fuentes, fondo, íconos, los GLB de la escena y (lo pide app.js) los GLB de tu mascota / la cinemática.
// - Los GLB quedan en THREE.Cache (misma URL relativa que usa app.js), así cargarPet no los vuelve a bajar.
// - Escena 3D chica sobre el escenario del fondo: huevo con estrellas en la paja y JBuddys (unos acostados durmiendo).
// - Todo falla en silencio: si no hay WebGL o un modelo no baja, queda el huevo SVG y la barra igual avanza.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

THREE.Cache.enabled = true;
const MIN_MS = 1200; // la pantalla se ve al menos esto; después, lo que tarde la carga real
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = performance.now();
const TOPE = +new URLSearchParams(location.search).get('cargatope') || 1; // solo pruebas: congela la barra en esa fracción
const RETENER = +new URLSearchParams(location.search).get('cargaretener') || 0;

/* ---------------- tareas de carga con peso (KB estimados) ---------------- */
const T = [];
const tarea = (kb) => { const t = { kb, f: 0 }; T.push(t); return t; };
const tApp = tarea(500); // lo que hace app.js después de bajar (armar mascota, UI): termina al salir
let tgt = 0;
const calc = () => { let a = 0, b = 0; for (const t of T) { a += t.kb * t.f; b += t.kb; } return b ? a / b : 0; };

function cargarBuf(url, kb) {
  const t = tarea(kb);
  return new Promise((res) => {
    try {
      const fl = new THREE.FileLoader(); fl.setResponseType('arraybuffer');
      fl.load(url, (b) => { t.f = 1; res(b); },
        (e) => { t.f = Math.min(0.97, e && e.lengthComputable && e.total ? e.loaded / e.total : (e.loaded || 0) / (kb * 1024)); },
        (err) => { console.warn('[carga] no bajó', url); t.f = 1; res(null); });
    } catch (e) { t.f = 1; res(null); }
  });
}
function cargarImg(url, kb) {
  const t = tarea(kb);
  return new Promise((res) => { const im = new Image(); im.onload = im.onerror = () => { t.f = 1; res(); }; im.src = url; });
}
const ICONOS = ['ajustes', 'album', 'bailar', 'banio', 'calendario', 'casa', 'charla', 'comer', 'corona', 'correr', 'dormir', 'juegos', 'mimos', 'minijuegos', 'mochila', 'oro', 'plata', 'rayo', 'rayo_premium', 'regalo', 'repetir', 'robot', 'tareas', 'tienda']; // ui/iconos3 (los 24 del HUD)

/* ---------------- barra (DOM) ---------------- */
const sp = $('#splash'), rel = $('#spRelleno'), pct = $('#spPct'), esc = $('#spEscena');
let vis = 0, ultimo = performance.now(), terminado = false;
function pintar(dt) {
  const el = performance.now() - t0;
  const meta = Math.min(tgt, el / MIN_MS, TOPE); // nunca más rápido que el mínimo visible
  vis = vis + (meta - vis) * Math.min(1, dt * 7);
  if (meta - vis < 0.0015) vis = meta;
  vis = Math.max(vis, 0);
  if (rel) rel.style.width = (vis * 100).toFixed(1) + '%';
  const p = Math.round(vis * 100);
  if (pct && pct.textContent !== p + '%') { pct.textContent = p + '%'; sp.setAttribute('aria-valuenow', p); }
}
function pasoDom() {
  const n = performance.now(), dt = Math.min(0.4, (n - ultimo) / 1000); ultimo = n;
  tgt = Math.max(tgt, Math.min(1, calc()));
  pintar(dt);
  if (!terminado) requestAnimationFrame(pasoDom);
}
requestAnimationFrame(pasoDom);

/* ---------------- escena 3D ---------------- */
// Región del fondo (px del jpg 896x1200) donde cae el escenario de madera: centro (450,925), mitad del ancho de la tarima ~250px
const IMG = { w: 896, h: 1200 }, REG = { l: 150, t: 505, w: 600, h: 560 }, SUELO_Y = 420; // SUELO_Y: dónde cae el centro del escenario dentro de la región
const ELEV = 19 * Math.PI / 180;

let R = null; // { renderer, scene, cam, ... }
let muerto = false;
const lienzo = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

function estrella(g, x, y, r, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath();
}
function texHuevo() {
  return lienzo(1024, 420, (g, W, H) => {
    const bg = g.createLinearGradient(0, H, 0, 0); bg.addColorStop(0, '#ffe3ef'); bg.addColorStop(0.35, '#fffaf0'); bg.addColorStop(1, '#fffef8');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const COL = ['#ff6fa8', '#ffcf2e', '#4fc3ff', '#8e7bff', '#37c96a', '#ff8f3a'];
    let s = 7; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) {
      const x = rn() * W, y = 30 + rn() * (H - 60), r = 24 + rn() * 22, rot = rn() * 1.2, c = COL[i % COL.length];
      for (const dx of [-W, 0, W]) {
        g.save(); g.lineJoin = 'round'; estrella(g, x + dx, y, r, rot); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke();
        g.restore();
      }
    }
    for (let i = 0; i < 70; i++) { const x = rn() * W, y = rn() * H; g.fillStyle = COL[(i + 2) % COL.length] + 'aa'; g.beginPath(); g.arc(x, y, 3 + rn() * 4, 0, 7); g.fill(); }
  });
}
function geoHuevo(alto, ancho) { // perfil de huevo (más ancho abajo)
  const pts = [], N = 44;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI * i / N, x = Math.sin(a) * (1 + 0.14 * Math.cos(a)) * ancho * 0.5, y = (1 - Math.cos(a)) * 0.5 * alto;
    pts.push(new THREE.Vector2(Math.max(x, 0.0001), y));
  }
  return new THREE.LatheGeometry(pts, 56);
}
function texSombra() {
  return lienzo(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(40,20,10,.55)'); r.addColorStop(0.6, 'rgba(40,20,10,.22)'); r.addColorStop(1, 'rgba(40,20,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
}
function texBrillo() {
  return lienzo(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,240,200,.7)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
}
function texEstrellita() {
  return lienzo(64, 64, (g) => { g.fillStyle = '#fff'; estrella(g, 32, 33, 28); g.fill(); g.globalAlpha = 0.5; g.beginPath(); g.arc(32, 32, 30, 0, 7); const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fill(); });
}
function texZ(c) {
  return lienzo(64, 64, (g) => { g.font = '400 52px "Lilita One",Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 8; g.strokeStyle = '#0d2a73'; g.lineJoin = 'round'; g.strokeText('Z', 32, 34); g.fillStyle = c; g.fillText('Z', 32, 34); });
}

function armarEscena() {
  const cv = $('#spCanvas'); if (!cv) return null;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  const envRT = pm.fromScene(new RoomEnvironment(), 0.04); scene.environment = envRT.texture; pm.dispose();
  const cam = new THREE.OrthographicCamera(-1.2, 1.2, 1, -1, 0.1, 20);
  cam.position.set(0, Math.sin(ELEV) * 6, Math.cos(ELEV) * 6); cam.lookAt(0, 0, 0);
  // luz cálida y suave que combina con el atardecer del fondo
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x9db4ee, 1.25));
  const sol = new THREE.DirectionalLight(0xffd29a, 2.4); sol.position.set(-2.2, 3.2, 3.2); scene.add(sol);
  const rim = new THREE.DirectionalLight(0xa9c8ff, 1.1); rim.position.set(2.5, 2, -3); scene.add(rim);

  const L = { renderer, scene, cam, envRT, texs: [], hijos: [], t: 0, huevo: null, brillo: null, pers: [], sprites: [], salida: null, mixers: [] };
  const texSomb = texSombra(); L.texs.push(texSomb);
  L.sombra = (x, z, r, op = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: texSomb, transparent: true, depthWrite: false, opacity: op, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); scene.add(m); return m; };

  // nido de paja
  const paja = new THREE.Group(); paja.position.set(0, 0, -0.2); scene.add(paja);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.05, 28), new THREE.MeshStandardMaterial({ color: 0xb87a26, roughness: 0.95 }));
  disco.position.y = 0.022; paja.add(disco);
  const N = 170, hebra = new THREE.CylinderGeometry(0.0085, 0.0085, 0.3, 4);
  const im = new THREE.InstancedMesh(hebra, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), N);
  const d = new THREE.Object3D(), col = new THREE.Color(); let s = 11; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const PAL = [0xe8b04a, 0xd29a30, 0xf3c862, 0xc4862a, 0xeab95c];
  for (let i = 0; i < N; i++) {
    const a = rn() * Math.PI * 2, r = 0.2 + Math.pow(rn(), 0.7) * 0.3, y = 0.04 + (r - 0.2) * 0.35 + rn() * 0.04;
    d.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    d.rotation.set(0, 0, 0); d.rotateY(a + Math.PI / 2 + (rn() - 0.5) * 1.4); d.rotateZ(Math.PI / 2 - (r - 0.2) * 1.4 + (rn() - 0.5) * 0.5); d.rotateX((rn() - 0.5) * 0.4);
    d.scale.set(1, 0.7 + rn() * 0.6, 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, col.setHex(PAL[i % PAL.length]));
  }
  paja.add(im); L.sombra(0, -0.2, 0.6, 0.7);

  // huevo con estrellas
  const tHuevo = texHuevo(); L.texs.push(tHuevo);
  const mat = new THREE.MeshPhysicalMaterial({ map: tHuevo, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.5, sheenColor: new THREE.Color(0xffd6ea), envMapIntensity: 0.9 });
  const huevo = new THREE.Mesh(geoHuevo(0.68, 0.52), mat);
  const piv = new THREE.Group(); piv.position.set(0, 0.06, -0.2); piv.add(huevo); scene.add(piv); huevo.position.y = 0;
  L.huevo = piv; L.huevoMesh = huevo;
  // destellos
  const tE = texEstrellita(), tB = texBrillo(); L.texs.push(tE, tB);
  for (let i = 0; i < 9; i++) {
    const sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: tE, color: [0xfff3b0, 0xffd1ec, 0xbfe8ff][i % 3], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    sp2.userData = { a: Math.random() * 6.28, r: 0.3 + Math.random() * 0.3, y: 0.15 + Math.random() * 0.7, f: 1.2 + Math.random() * 1.6, ph: Math.random() * 6 };
    scene.add(sp2); L.sprites.push(sp2);
  }
  const br = new THREE.Sprite(new THREE.SpriteMaterial({ map: tB, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  br.position.set(0, 0.5, -0.15); br.scale.setScalar(1.2); scene.add(br); L.brillo = br;
  L.zeta = [0xffe27a, 0x9fe3ff].map((c) => { const t = texZ('#' + c.toString(16)); L.texs.push(t); return t; });
  return L;
}

function colocarCanvas() {
  if (!R || !sp) return;
  const W = sp.clientWidth, H = sp.clientHeight; if (!W || !H) return;
  const sc = Math.max(W / IMG.w, H / IMG.h), ox = (W - IMG.w * sc) / 2, oy = (H - IMG.h * sc) / 2;
  const x = ox + REG.l * sc, y = oy + REG.t * sc, w = REG.w * sc, h = REG.h * sc;
  esc.style.left = x + 'px'; esc.style.top = y + 'px'; esc.style.width = w + 'px'; esc.style.height = h + 'px';
  R.renderer.setSize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), false);
  const hw = 1.2, Hw = hw * 2 * (REG.h / REG.w), top = Hw * (SUELO_Y / REG.h);
  R.cam.left = -hw; R.cam.right = hw; R.cam.top = top; R.cam.bottom = top - Hw; R.cam.updateProjectionMatrix();
}

/* ---------------- personajes ---------------- */
const PERS = [
  { url: 'glb/pusheen_1_clasica.glb', kb: 850, h: 0.4, x: -0.72, z: 0.0, pose: 'lado', ry: 0.25, zz: 0 },
  { url: 'glb/steve_minecraft_1_original_2009.glb', kb: 76, h: 0.6, x: 0.76, z: -0.12, pose: 'arriba', ry: -0.6, zz: 1 },
  { url: 'glb/cinnamoroll_1_bebe.glb', kb: 1360, h: 0.44, x: 0.34, z: 0.56, pose: 'parado', ry: -0.4, saluda: true },
  { url: 'glb/morty_1_bebe.glb', kb: 1730, h: 0.5, x: -0.4, z: 0.52, pose: 'parado', ry: 0.4, saluda: true },
];
const glt = new GLTFLoader();
function ponerPers(L, p, g) {
  const modelo = g.scene;
  modelo.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { if (m && 'envMapIntensity' in m) m.envMapIntensity = 0.55; }); } });
  const cajaV = new THREE.Box3().setFromObject(modelo, true), tam = cajaV.getSize(new THREE.Vector3());
  if (!isFinite(tam.y) || tam.y <= 0) return;
  modelo.scale.multiplyScalar(p.h / tam.y); modelo.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(modelo, true), cen = caja.getCenter(new THREE.Vector3());
  modelo.position.sub(cen); // centrado en el pivote
  const piv = new THREE.Group(); piv.add(modelo);
  const raiz = new THREE.Group(); raiz.add(piv);
  if (p.pose === 'lado') piv.rotation.z = Math.PI / 2;        // acostado de costado, la cara mira a cámara
  else if (p.pose === 'arriba') piv.rotation.x = -Math.PI / 2; // panza/cara arriba, durmiendo
  raiz.rotation.y = p.ry;
  raiz.updateMatrixWorld(true);
  const c2 = new THREE.Box3().setFromObject(raiz, true);
  raiz.position.set(p.x, -c2.min.y + 0.008, p.z); // apoyado en el piso
  const ancho = Math.max(c2.max.x - c2.min.x, c2.max.z - c2.min.z);
  raiz.scale.setScalar(0.001); L.scene.add(raiz);
  const o = { raiz, piv, p, y0: raiz.position.y, t0: L.t, ancho, sombra: L.sombra(p.x, p.z, Math.max(0.2, ancho * 0.62), 0.85), mixer: null, acc: null, prox: 1.5 + Math.random() * 2, dur: 0 };
  o.sombra.scale.setScalar(0.001);
  if (p.saluda && g.animations && g.animations.length) {
    const clip = g.animations.find((a) => a.name === 'saludar');
    if (clip) { o.mixer = new THREE.AnimationMixer(modelo); o.acc = o.mixer.clipAction(clip); o.acc.setLoop(THREE.LoopOnce, 1); o.acc.clampWhenFinished = false; L.mixers.push(o.mixer); }
  }
  if (p.zz !== undefined) { // Zzz subiendo
    o.zs = [0, 1, 2].map((i) => { const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: L.zeta[(p.zz + i) % 2], transparent: true, depthWrite: false, opacity: 0 })); sprite.userData.ph = i / 3; L.scene.add(sprite); return sprite; });
  }
  L.pers.push(o);
}

/* ---------------- animación ---------------- */
function animar(L, dt) {
  L.t += dt; const t = L.t, S = L.salida;
  // huevo: se balancea y de a ratos se sacude
  const h = L.huevo; let rz = Math.sin(t * 1.7) * 0.055, rx = Math.sin(t * 1.3 + 1) * 0.02, y = 0.06 + Math.sin(t * 2.2) * 0.004, sx = 1, sy = 1;
  const ciclo = t % 3.4, sac = ciclo < 0.8 ? (1 - ciclo / 0.8) : 0;
  if (sac > 0) { rz += Math.sin(ciclo * 38) * 0.16 * sac; rx += Math.cos(ciclo * 31) * 0.05 * sac; }
  let brillo = 0.15 + sac * 0.6;
  if (S) { // salto de salida: se agacha, salta, brilla
    const k = (L.t - S.t0);
    if (k < 0.22) { const q = k / 0.22; sy = 1 - 0.14 * q; sx = 1 + 0.1 * q; }
    else { const q = Math.min(1, (k - 0.22) / 0.55), alto = Math.sin(q * Math.PI); y = 0.06 + alto * 0.55; sy = 1 + 0.08 * alto; sx = 1 - 0.04 * alto; rz *= 0.3; brillo = 0.3 + Math.min(1, k / 0.5) * 1.2; }
    L.brillo.scale.setScalar(1.2 + Math.min(1, k / 0.6) * 4.5);
  }
  h.rotation.z = rz; h.rotation.x = rx; h.position.y = y; h.scale.set(sx, sy, sx);
  L.brillo.material.opacity = Math.min(1, brillo); L.brillo.position.y = y + 0.42 * sy;
  for (const sp2 of L.sprites) {
    const u = sp2.userData, v = 0.5 + 0.5 * Math.sin(t * u.f + u.ph), a = u.a + t * 0.25;
    sp2.position.set(Math.cos(a) * u.r, y + u.y * 0.9, -0.2 + Math.sin(a) * u.r * 0.7 + 0.12);
    sp2.material.opacity = v * v * (S ? 1 : 0.9); sp2.scale.setScalar(0.05 + v * 0.07);
  }
  // personajes: aparecen con rebote, respiran; los acostados duermen con Zzz; los parados saludan de a ratos
  for (const o of L.pers) {
    const k = Math.min(1, (t - o.t0) / 0.55), e = k >= 1 ? 1 : 1 - Math.pow(1 - k, 3) * Math.cos(k * 9);
    const resp = 1 + Math.sin(t * (o.p.zz !== undefined ? 1.6 : 2.4) + o.y0 * 9) * (o.p.zz !== undefined ? 0.012 : 0.01);
    o.raiz.scale.set(e * resp, e * (o.p.pose === 'parado' ? resp : 1), e * resp);
    o.sombra.scale.setScalar(Math.max(0.001, e));
    if (S && S.pers) { const q = Math.max(0, L.t - S.t0 - 0.1 - o.y0 * 0.1), hop = q > 0 && q < 0.5 ? Math.sin(q / 0.5 * Math.PI) * 0.08 : 0; o.raiz.position.y = o.y0 + hop; }
    if (o.mixer && k >= 1 && !S) { o.prox -= dt; if (o.prox <= 0 && o.acc) { o.acc.reset().setEffectiveWeight(1).fadeIn(0.15).play(); o.prox = 4 + Math.random() * 3; } }
    if (o.zs) o.zs.forEach((z) => {
      const ph = (t * 0.45 + z.userData.ph) % 1;
      z.position.set(o.p.x + (o.p.x > 0 ? -0.1 - ph * 0.1 : 0.12 + ph * 0.14), o.y0 + o.ancho * 0.45 + 0.1 + ph * 0.38, o.p.z + 0.05);
      z.scale.setScalar(0.09 + ph * 0.11); z.material.opacity = k >= 1 ? Math.sin(ph * Math.PI) * 0.95 : 0;
    });
  }
  for (const m of L.mixers) m.update(dt);
  L.renderer.render(L.scene, L.cam);
}

function liberarEscena(L) {
  if (!L) return;
  L.scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    if (o.isInstancedMesh) o.dispose();
    if (o.skeleton) o.skeleton.dispose();
  });
  L.texs.forEach((t) => t.dispose()); L.envRT.dispose();
  L.mixers.forEach((m) => m.stopAllAction());
  L.scene.clear();
  L.renderer.dispose(); try { L.renderer.forceContextLoss(); } catch (e) { }
  L.renderer.domElement.width = L.renderer.domElement.height = 1;
}

/* ---------------- arranque ---------------- */
const urlsEscena = PERS.map((p) => p.url);
const keep = new Set(); // GLB que app.js también necesita: no se sacan del caché
let escenaLista = null;
function iniciarEscena() {
  try { R = armarEscena(); } catch (e) { console.warn('[carga] sin WebGL, queda el huevo plano', e && e.message); R = null; }
  if (!R) return;
  colocarCanvas(); new ResizeObserver(colocarCanvas).observe(sp);
  esc.classList.add('lista');
  let ult = performance.now();
  const bucle = () => {
    if (muerto) return;
    const n = performance.now(), dt = Math.min(0.05, (n - ult) / 1000); ult = n;
    if (document.hidden) { requestAnimationFrame(bucle); return; } // pestaña oculta: no se dibuja
    try { animar(R, dt); } catch (e) { console.warn('[carga] anim', e && e.message); }
    requestAnimationFrame(bucle);
  };
  requestAnimationFrame(bucle);
  // los modelos entran de a uno apenas bajan
  PERS.forEach((p) => cargarBuf(p.url, p.kb).then((buf) => {
    if (!buf || muerto) return;
    glt.parse(buf, '', (g) => { if (!muerto && R) ponerPers(R, p, g); }, (e) => console.warn('[carga] glb inválido', p.url));
  }));
}

const fuentes = (() => {
  const t = tarea(120);
  const f = [document.fonts.load('400 40px "Lilita One"'), document.fonts.load('800 16px Nunito')];
  return Promise.race([Promise.all(f), wait(4000)]).catch(() => { }).then(() => { t.f = 1; });
})();
cargarImg('ui/fondo_carga.jpg', 240);
ICONOS.forEach((n) => cargarImg(`ui/iconos3/${n}.png`, 40));
iniciarEscena();

/* ---------------- API para app.js ---------------- */
const marcas = { modulo: Math.round(t0) }; // tiempos (ms desde el inicio de la página) para medir
async function salir() {
  marcas.salir = Math.round(performance.now()); tApp.f = 1; tgt = 1;
  if (TOPE < 1) await new Promise(() => { }); // solo pruebas: barra congelada
  if (terminado) return;
  // esperá a que la barra llegue a 100% (y al mínimo visible)
  const tope = performance.now() + 8000, tFin = performance.now();
  while ((vis < 0.999 || performance.now() - t0 < MIN_MS) && performance.now() < tope && performance.now() - tFin < 600) await wait(30);
  vis = 1; // por si el dispositivo va lento y la barra no alcanzó a animarse
  marcas.barra100 = Math.round(performance.now());
  if (RETENER) await wait(RETENER); // solo para capturas de prueba: ?cargaretener=ms terminado = true; pintar(1); if (pct) pct.textContent = '100%'; sp.setAttribute('aria-valuenow', 100); sp.classList.add('listo');
  if (R) R.salida = { t0: R.t, pers: true };
  await wait(R ? 420 : 80);
  sp.classList.add('fuera');
  await wait(560);
  muerto = true; liberarEscena(R); R = null;
  for (const u of urlsEscena) if (!keep.has(u)) { THREE.Cache.remove(u); try { THREE.Cache.remove(new URL(u, location.href).href); } catch (e) { } } // la escena ya no se necesita; los de la mascota se quedan
  sp.style.display = 'none'; marcas.fin = Math.round(performance.now());
}
window.JBCarga = {
  // baja GLB (u otros binarios) con progreso real y los deja en THREE.Cache con la misma URL que usará el GLTFLoader
  precargar(urls, kb = 1700) {
    urls.forEach((u) => keep.add(u)); tApp.f = Math.max(tApp.f, 0.4);
    // misma descarga para la URL relativa (app.js) y la absoluta (cine.js arma URLs absolutas)
    return Promise.all(urls.map((u) => cargarBuf(u, kb).then((b) => { if (b) { try { THREE.Cache.add(new URL(u, location.href).href, b); } catch (e) { } } return b; })));
  },
  imagenes(urls, kb = 40) { return Promise.all(urls.map((u) => cargarImg(u, kb))); },
  modulo(fn, kb = 150) { const t = tarea(kb); return Promise.resolve().then(fn).catch(() => { }).then(() => { t.f = 1; }); },
  salir, marcas,
  get progreso() { return vis; },
  get fuentes() { return fuentes; },
};
