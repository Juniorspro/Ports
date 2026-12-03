// Base compartida de los minijuegos 3D de JBuddys: renderer, luces, mascota, HUD, entrada táctil, físicas simples, partículas, audio.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// ---------- estilos del HUD ----------
const CSS = `
.jb3-root{position:absolute;inset:0;pointer-events:none;font-family:'Fredoka','Baloo 2',system-ui,sans-serif;color:#5b3a6e;user-select:none;-webkit-user-select:none;overflow:hidden}
.jb3-root *{box-sizing:border-box}
.jb3-pill{position:absolute;top:14px;background:rgba(255,255,255,.9);border-radius:20px;padding:6px 14px;box-shadow:0 4px 14px rgba(120,60,130,.22);font-weight:600;line-height:1.1;transition:transform .15s}
.jb3-score{left:14px;min-width:78px}.jb3-score small{display:block;font-size:11px;opacity:.65;font-weight:500}.jb3-score b{font-size:24px}
.jb3-centro{left:50%;transform:translateX(-50%);font-size:22px;padding:9px 16px;display:none}
.jb3-pop{transform:scale(1.18)}.jb3-centro.jb3-pop{transform:translateX(-50%) scale(1.18)}
.jb3-info{position:absolute;top:64px;left:0;right:0;text-align:center;font-size:17px;font-weight:600;color:#fff;text-shadow:0 2px 6px rgba(70,30,90,.55)}
.jb3-x{position:absolute;top:10px;right:12px;width:46px;height:46px;border-radius:50%;pointer-events:auto;background:rgba(255,255,255,.92);box-shadow:0 4px 14px rgba(120,60,130,.25);display:flex;align-items:center;justify-content:center;border:0;cursor:pointer}
.jb3-x svg{width:20px;height:20px}
.jb3-toast{position:absolute;left:50%;bottom:110px;transform:translateX(-50%) translateY(10px);opacity:0;background:rgba(255,255,255,.93);border-radius:22px;padding:9px 20px;font-size:20px;font-weight:600;white-space:nowrap;box-shadow:0 6px 18px rgba(120,60,130,.25);transition:opacity .2s,transform .2s}
.jb3-toast.on{opacity:1;transform:translateX(-50%)}
.jb3-vel{position:absolute;inset:0;background:rgba(70,35,95,.38);display:flex;align-items:center;justify-content:center;pointer-events:auto;opacity:0;transition:opacity .25s;touch-action:none}
.jb3-vel.on{opacity:1}
.jb3-card{width:300px;background:#fff7ef;border-radius:28px;padding:22px 20px 20px;text-align:center;box-shadow:0 14px 40px rgba(60,20,80,.4);transform:scale(.92);transition:transform .25s}
.jb3-vel.on .jb3-card{transform:none}
.jb3-card h2{margin:0 0 6px;font-size:26px;font-weight:700;color:#e0629d}
.jb3-card p{margin:0 0 14px;font-size:16px;line-height:1.3;color:#8b6a9c}
.jb3-card .jb3-big{font-size:54px;font-weight:700;color:#5b3a6e;line-height:1}
.jb3-card .jb3-sub{font-size:15px;color:#8b6a9c;margin:4px 0}
.jb3-card .jb3-plata{display:inline-block;background:#ffe27a;color:#7a5410;border-radius:16px;padding:4px 14px;font-weight:700;font-size:18px;margin:8px 0 14px}
.jb3-btn{display:block;width:100%;padding:13px 10px;border-radius:22px;border:0;background:linear-gradient(#ff8fc2,#e0629d);color:#fff;font:inherit;font-size:20px;font-weight:700;cursor:pointer;box-shadow:0 5px 0 #b94a82}
.jb3-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #b94a82}
.jb3-pulse{animation:jb3p 1.1s ease-in-out infinite}
@keyframes jb3p{50%{transform:scale(1.05)}}
`;

// ---------- audio ----------
function crearAudio(activo) {
  let ctx = null, ruidoBuf = null;
  const init = () => {
    if (!activo || ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      ruidoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = ruidoBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ctx = null; }
  };
  const tono = (f, dur = 0.12, o = {}) => {
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (o.delay || 0);
      const os = ctx.createOscillator(), g = ctx.createGain();
      os.type = o.tipo || 'sine';
      os.frequency.setValueAtTime(f, t0);
      if (o.hasta) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.hasta), t0 + dur);
      const v = o.vol ?? 0.18;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      os.connect(g).connect(ctx.destination);
      os.start(t0); os.stop(t0 + dur + 0.02);
    } catch { /* sin audio */ }
  };
  const ruido = (dur = 0.15, o = {}) => {
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (o.delay || 0);
      const s = ctx.createBufferSource(); s.buffer = ruidoBuf;
      const f = ctx.createBiquadFilter(); f.type = o.filtro || 'lowpass';
      f.frequency.setValueAtTime(o.freq || 1200, t0);
      if (o.hasta) f.frequency.exponentialRampToValueAtTime(o.hasta, t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(o.vol ?? 0.2, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f).connect(g).connect(ctx.destination);
      s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
    } catch { /* sin audio */ }
  };
  const A = { init, tono, ruido };
  A.tap = () => tono(540, 0.06, { vol: 0.1 });
  A.pop = () => { tono(820, 0.09, { hasta: 260, vol: 0.16 }); ruido(0.06, { freq: 3000, filtro: 'highpass', vol: 0.08 }); };
  A.moneda = () => { tono(988, 0.07, { tipo: 'square', vol: 0.07 }); tono(1319, 0.14, { tipo: 'square', vol: 0.07, delay: 0.07 }); };
  A.golpe = () => { ruido(0.14, { freq: 700, vol: 0.28 }); tono(130, 0.12, { hasta: 60, vol: 0.25 }); };
  A.madera = () => { tono(260 + Math.random() * 120, 0.07, { tipo: 'triangle', vol: 0.18 }); ruido(0.05, { freq: 1800, vol: 0.1 }); };
  A.rebote = () => tono(200, 0.1, { hasta: 380, vol: 0.2 });
  A.whoosh = () => ruido(0.32, { filtro: 'bandpass', freq: 400, hasta: 2200, vol: 0.14 });
  A.caida = () => tono(380, 0.4, { hasta: 70, tipo: 'triangle', vol: 0.2 });
  A.bien = () => [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.16, { delay: i * 0.08, vol: 0.12, tipo: 'triangle' }));
  A.mal = () => [330, 262, 196].forEach((f, i) => tono(f, 0.22, { delay: i * 0.14, vol: 0.12, tipo: 'sawtooth' }));
  A.splash = () => { ruido(0.3, { freq: 2500, hasta: 400, vol: 0.2 }); };
  A.cerrar = () => { try { ctx && ctx.close(); } catch { /* nada */ } ctx = null; };
  return A;
}

// ---------- partículas instanciadas (1 draw call por tipo) ----------
class Particulas {
  constructor(scene, geo, max, opts = {}) {
    this.max = max;
    this.mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, transparent: !!opts.transparente, opacity: opts.opacity ?? 1 });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, max);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
    this.p = Array.from({ length: max }, () => ({ vivo: false, pos: V3(), vel: V3(), rot: V3(), vr: V3(), vida: 0, tot: 1, tam: 1, grav: 1 }));
    this.i = 0; this.d = new THREE.Object3D(); this.tmp = new THREE.Color();
    this.dirty = true;
    for (let k = 0; k < max; k++) { this.d.scale.setScalar(0); this.d.updateMatrix(); this.mesh.setMatrixAt(k, this.d.matrix); }
  }
  emitir(pos, n, o = {}) {
    const cols = o.colores || [0xffffff];
    for (let k = 0; k < n; k++) {
      const q = this.p[this.i]; this.i = (this.i + 1) % this.max;
      q.vivo = true; q.pos.copy(pos);
      if (o.spread) q.pos.add(V3(rnd(-1, 1) * o.spread, rnd(-1, 1) * o.spread, rnd(-1, 1) * o.spread));
      const sp = o.vel ?? 4, ang = Math.random() * Math.PI * 2, el = rnd(0.2, 1);
      q.vel.set(Math.cos(ang) * sp * rnd(0.3, 1), (o.arriba ?? 1) * sp * el, Math.sin(ang) * sp * rnd(0.3, 1));
      if (o.dir) q.vel.add(o.dir);
      q.rot.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); q.vr.set(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8));
      q.tot = q.vida = (o.vida ?? 1.2) * rnd(0.7, 1.2); q.tam = (o.tam ?? 0.12) * rnd(0.7, 1.2); q.grav = o.grav ?? 9;
      this.mesh.setColorAt(this.p.indexOf(q), this.tmp.setHex(cols[(Math.random() * cols.length) | 0]));
    }
    this.mesh.instanceColor.needsUpdate = true; this.dirty = true;
  }
  update(dt) {
    let alguno = false;
    for (let k = 0; k < this.max; k++) {
      const q = this.p[k];
      if (!q.vivo) continue;
      alguno = true;
      q.vida -= dt;
      if (q.vida <= 0) { q.vivo = false; this.d.scale.setScalar(0); this.d.updateMatrix(); this.mesh.setMatrixAt(k, this.d.matrix); continue; }
      q.vel.y -= q.grav * dt; q.vel.multiplyScalar(1 - 0.6 * dt);
      q.pos.addScaledVector(q.vel, dt);
      q.rot.addScaledVector(q.vr, dt);
      this.d.position.copy(q.pos); this.d.rotation.set(q.rot.x, q.rot.y, q.rot.z);
      this.d.scale.setScalar(q.tam * Math.min(1, q.vida / (q.tot * 0.35)));
      this.d.updateMatrix(); this.mesh.setMatrixAt(k, this.d.matrix);
    }
    if (alguno || this.dirty) { this.mesh.instanceMatrix.needsUpdate = true; this.dirty = false; }
  }
}

// ---------- mascota ----------
function crearCriaturaRedonda(id) {
  let h = 0; for (const c of String(id || 'x')) h = (h * 31 + c.charCodeAt(0)) % 360;
  const col = new THREE.Color().setHSL(h / 360, 0.6, 0.8);
  const mC = new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 });
  const mB = new THREE.MeshStandardMaterial({ color: 0xfff6ee, roughness: 0.7 });
  const mO = new THREE.MeshStandardMaterial({ color: 0x3b2a4a, roughness: 0.3 });
  const mR = new THREE.MeshStandardMaterial({ color: 0xff9fbd, roughness: 0.8 });
  const g = new THREE.Group();
  const add = (geo, m, x, y, z, s = [1, 1, 1]) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(...s); o.castShadow = true; g.add(o); return o; };
  const sph = new THREE.SphereGeometry(0.5, 24, 16);
  add(sph, mC, 0, 0.55, 0, [1, 0.95, 0.9]);
  add(sph, mB, 0, 0.45, 0.28, [0.7, 0.62, 0.5]);
  const ojo = new THREE.SphereGeometry(0.06, 10, 8);
  add(ojo, mO, -0.17, 0.72, 0.43); add(ojo, mO, 0.17, 0.72, 0.43);
  add(new THREE.SphereGeometry(0.09, 10, 8), mR, -0.31, 0.6, 0.38, [1, 0.6, 0.4]); add(new THREE.SphereGeometry(0.09, 10, 8), mR, 0.31, 0.6, 0.38, [1, 0.6, 0.4]);
  add(new THREE.SphereGeometry(0.05, 8, 6), mO, 0, 0.62, 0.5, [1.2, 0.8, 0.8]);
  const ore = new THREE.ConeGeometry(0.16, 0.3, 12);
  const o1 = add(ore, mC, -0.3, 1.05, 0.05); o1.rotation.z = 0.35; const o2 = add(ore, mC, 0.3, 1.05, 0.05); o2.rotation.z = -0.35;
  const pie = new THREE.SphereGeometry(0.15, 10, 8);
  const p1 = add(pie, mC, -0.22, 0.1, 0.1, [1, 0.7, 1.3]), p2 = add(pie, mC, 0.22, 0.1, 0.1, [1, 0.7, 1.3]);
  add(sph, mC, 0, 0.25, -0.5, [0.35, 0.35, 0.35]);
  return { g, p1, p2 };
}

class Mascota {
  constructor() {
    this.grupo = new THREE.Group(); // lo posiciona el juego (pies en y=0)
    this.cuerpo = new THREE.Group(); // reacciones procedurales
    this.grupo.add(this.cuerpo);
    this.mixer = null; this.acc = {}; this.actual = null; this.base = null;
    this.alto = 1; this.t = 0; this.saltoT = 99; this.saltoH = 0; this.tristeT = 0; this.alegreT = 0; this.correr = false;
    this.fallback = null; this.skins = []; this.lean = 0;
  }
  tiene(n) { return !!this.acc[n]; }
  play(nombre, { loop = true, fade = 0.2, vel = 1 } = {}) {
    if (this.fallback) { if (nombre === 'correr') this.correr = true; return true; }
    const a = this.acc[nombre]; if (!a) return false;
    if (this.actual && this.actual !== a) this.actual.fadeOut(fade);
    a.reset().setEffectiveTimeScale(vel).setEffectiveWeight(1).setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = false; a.fadeIn(fade).play(); this.actual = a;
    if (loop) this.base = nombre;
    return true;
  }
  parar() {
    this.correr = false; this.base = null;
    if (this.mixer) { this.mixer.stopAllAction(); this.skins.forEach((s) => s.skeleton.pose()); }
    this.actual = null;
  }
  // salto procedural
  saltar(h = 0.5) { this.saltoT = 0; this.saltoH = h; }
  // festejo: baile o saludo, o saltitos si no hay clips
  festejar() {
    this.alegreT = 1.6; this.saltar(0.35);
    const bailes = Object.keys(this.acc).filter((k) => k.startsWith('baile'));
    const n = this.acc.saludar && Math.random() < 0.5 ? 'saludar' : (bailes.length ? pick(bailes) : 'saludar');
    if (this.acc[n]) this.play(n, { loop: false, fade: 0.15 });
  }
  entristecer() { this.tristeT = 1.8; }
  update(dt) {
    this.t += dt;
    if (this.mixer) this.mixer.update(dt);
    const c = this.cuerpo;
    let y = 0, sy = 1 + Math.sin(this.t * 2.2) * 0.012, sx = 1, rx = 0, rz = 0;
    if (this.saltoT < 1) {
      this.saltoT = Math.min(1, this.saltoT + dt / 0.55);
      const s = this.saltoT; y = 4 * s * (1 - s) * this.saltoH;
      if (s < 0.12 || s > 0.88) { sy *= 0.9; sx = 1.06; }
    }
    if (this.alegreT > 0) {
      this.alegreT -= dt;
      if (this.alegreT > 0 && this.alegreT < 0.8 && this.saltoT >= 1 && (this.fallback || !this.actual)) this.saltar(0.25);
      if (this.alegreT <= 0 && !this.fallback && this.base) this.play(this.base);
      else if (this.alegreT <= 0 && !this.base && !this.fallback) { this.parar(); }
    }
    if (this.tristeT > 0) { this.tristeT -= dt; const k = Math.min(1, this.tristeT * 2); rx = 0.35 * k; sy *= 1 - 0.1 * k; rz = Math.sin(this.t * 14) * 0.02 * k; }
    if (this.fallback) {
      const f = this.fallback;
      if (this.correr) { const s = Math.sin(this.t * 14); y += Math.abs(s) * 0.07; f.p1.position.z = 0.1 + s * 0.12; f.p2.position.z = 0.1 - s * 0.12; rz += s * 0.05; }
      if (this.alegreT > 0) rz += Math.sin(this.t * 16) * 0.12;
    }
    c.position.y = y; c.scale.set(sx, sy, sx); c.rotation.x = rx; c.rotation.z = rz + this.lean;
  }
}

function ajustarModelo(raiz, alto) {
  raiz.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raiz);
  const size = box.getSize(new THREE.Vector3());
  const k = Math.min(alto / Math.max(0.0001, size.y), alto * 1.25 / Math.max(0.0001, size.x, size.z));
  raiz.scale.multiplyScalar(k);
  raiz.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(raiz);
  const c = b2.getCenter(new THREE.Vector3());
  raiz.position.x -= c.x; raiz.position.z -= c.z; raiz.position.y -= b2.min.y;
}

// ---------- kernel ----------
export async function crearBase({ contenedor, mascota, sonido = true, id = 'juego', titulo = '', ayuda = '', fondo = 0xcfe8ff, fov = 45, plataFn = (p) => Math.min(60, Math.round(p / 10)), niebla = null }) {
  const W = contenedor.clientWidth || 390, H = contenedor.clientHeight || 844;
  contenedor.replaceChildren();
  contenedor.style.position = contenedor.style.position || 'relative';
  contenedor.style.overflow = 'hidden';
  contenedor.style.touchAction = 'none';

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
  contenedor.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(fondo);
  if (niebla) scene.fog = new THREE.Fog(niebla[0], niebla[1], niebla[2]);
  const pm = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pm.fromScene(room, 0.04);
  scene.environment = envRT.texture;
  room.dispose(); pm.dispose();

  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 200);
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0xc9b8d8, 0.55);
  const sol = new THREE.DirectionalLight(0xffe2bd, 2.1);
  sol.position.set(4, 9, 5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
  scene.add(hemi, sol, sol.target);

  // HUD
  const root = document.createElement('div'); root.className = 'jb3-root';
  root.innerHTML = `<style>${CSS}</style>
    <div class="jb3-pill jb3-score"><small>Puntos</small><b data-k="p">0</b></div>
    <div class="jb3-pill jb3-centro" data-k="c"></div>
    <div class="jb3-info" data-k="i"></div>
    <button class="jb3-x" aria-label="Salir"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="#5b3a6e" stroke-width="3.4" stroke-linecap="round"/></svg></button>
    <div class="jb3-toast" data-k="t"></div>`;
  contenedor.appendChild(root);
  const q = (k) => root.querySelector(`[data-k="${k}"]`);

  const J = {
    THREE, renderer, scene, camera, canvas, W, H, hemi, sol, root, id,
    t: 0, jugando: false, terminado: false, puntos: 0, pets: [], extra: [], post: null, msFrame: 0,
  };
  contenedor._j3 = J;

  // listeners / timers rastreados
  const escuchas = [], timers = new Set();
  J.escuchar = (tg, ev, fn, o) => { tg.addEventListener(ev, fn, o); escuchas.push([tg, ev, fn, o]); };
  J.timeout = (fn, ms) => { const h = setTimeout(() => { timers.delete(h); if (!J.cerrado) fn(); }, ms); timers.add(h); return h; };
  J.audio = crearAudio(!!sonido);
  const sfx = J.sfx = J.audio;

  // helpers de materiales y mallas
  J.mat = (color, rough = 0.6, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: 0.55, ...extra });
  J.malla = (geo, mat, x = 0, y = 0, z = 0, { cast = true, recv = true, padre = scene } = {}) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; padre && padre.add(m); return m;
  };
  J.fondoDegradado = (arriba, abajo) => {
    const c = document.createElement('canvas'); c.width = 2; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, arriba); gr.addColorStop(1, abajo); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    scene.background = tx; return tx;
  };
  J.sombra = (cx, cy, cz, medio = 8, lejos = 30) => {
    sol.target.position.set(cx, cy, cz);
    sol.position.set(cx + 4, cy + 10, cz + 5);
    const c = sol.shadow.camera; c.left = -medio; c.right = medio; c.top = medio; c.bottom = -medio; c.near = 1; c.far = lejos; c.updateProjectionMatrix();
  };
  J.canvasTex = (w, h, fn) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
  };
  J.textoTextura = (txt, { w = 256, h = 128, color = '#5b3a6e', fondo: bg = null, fuente = 'bold 72px Fredoka, Baloo 2, system-ui, sans-serif' } = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = color; g.font = fuente; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
  };

  // partículas
  const confeti = new Particulas(scene, new THREE.PlaneGeometry(1, 0.6), 160);
  const chispas = new Particulas(scene, new THREE.OctahedronGeometry(1, 0), 160);
  const PAL = [0xff8fc2, 0xffe27a, 0x8fe3c3, 0x8ad3ff, 0xc4b0ff, 0xffb98a];
  J.confeti = (pos, n = 40, o = {}) => confeti.emitir(pos, n, { colores: PAL, vel: 5, vida: 1.6, tam: 0.16, grav: 7, ...o });
  J.chispas = (pos, n = 10, o = {}) => chispas.emitir(pos, n, { colores: [0xfff2a8, 0xffffff, 0xffd36b], vel: 2.5, vida: 0.7, tam: 0.07, grav: 2, ...o });

  // sacudida de cámara
  let shM = 0, shT = 0;
  J.sacudir = (m = 0.15, d = 0.3) => { shM = m; shT = d; };

  // HUD API
  J.hud = {
    puntos(v) { q('p').textContent = v; const e = q('p').parentNode; e.classList.add('jb3-pop'); setTimeout(() => e.classList.remove('jb3-pop'), 140); },
    etiqueta(v) { root.querySelector('small').textContent = v; },
    centro(v) { const e = q('c'); e.style.display = v == null ? 'none' : 'block'; if (v != null) e.textContent = v; },
    info(v) { q('i').textContent = v || ''; },
    toast(v, ms = 1200) {
      const e = q('t'); e.textContent = v; e.classList.add('on');
      clearTimeout(J._toastT); J._toastT = J.timeout(() => e.classList.remove('on'), ms);
    },
  };
  J.setPuntos = (n) => { J.puntos = n; J.hud.puntos(n); };
  J.sumar = (n) => J.setPuntos(J.puntos + n);

  // ---------- entrada ----------
  const H_ = { down: null, move: null, up: null, tap: null };
  let ptr = null;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    return { x, y, nx: x / W * 2 - 1, ny: -(y / H * 2 - 1) };
  };
  const evento = (e, fin) => {
    const p = pos(e), now = e.timeStamp || performance.now();
    if (!fin) ptr.muestras.push([now, p.x, p.y]);
    while (ptr.muestras.length > 1 && now - ptr.muestras[0][0] > 120) ptr.muestras.shift();
    const a = ptr.muestras[0], b = ptr.muestras[ptr.muestras.length - 1];
    const dts = Math.max(0.016, (b[0] - a[0]) / 1000);
    const ok = ptr.muestras.length > 1 && now - b[0] < 150;
    const vx = ok ? (b[1] - a[1]) / dts : 0, vy = ok ? (b[2] - a[2]) / dts : 0;
    const dx = p.x - ptr.sx, dy = p.y - ptr.sy;
    return { ...p, sx: ptr.sx, sy: ptr.sy, snx: ptr.snx, sny: ptr.sny, dx, dy, dist: Math.hypot(dx, dy), vx, vy, vel: Math.hypot(vx, vy), dur: now - ptr.t0, fin };
  };
  J.escuchar(canvas, 'pointerdown', (e) => {
    if (ptr || J.terminado) return;
    J.audio.init();
    const p = pos(e);
    const t0 = e.timeStamp || performance.now();
    ptr = { id: e.pointerId, sx: p.x, sy: p.y, snx: p.nx, sny: p.ny, t0, muestras: [[t0, p.x, p.y]] };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* nada */ }
    if (J.jugando && H_.down) H_.down(evento(e));
  });
  J.escuchar(canvas, 'pointermove', (e) => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const ev = evento(e); if (J.jugando && H_.move) H_.move(ev);
  });
  const soltar = (e) => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const ev = evento(e, true); ptr = null;
    if (!J.jugando) return;
    if (H_.up) H_.up(ev);
    if (H_.tap && ev.dist < 14 && ev.dur < 380) H_.tap(ev);
  };
  J.escuchar(canvas, 'pointerup', soltar);
  J.escuchar(canvas, 'pointercancel', soltar);
  J.escuchar(canvas, 'contextmenu', (e) => e.preventDefault());
  J.input = (h) => { Object.assign(H_, h); };
  J.arrastrando = () => !!ptr;
  const ray = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  J.rayo = (p, y = 0, out = new THREE.Vector3()) => { plano.constant = -y; plano.normal.set(0, 1, 0); ray.setFromCamera({ x: p.nx, y: p.ny }, camera); return ray.ray.intersectPlane(plano, out) ? out : null; };
  J.rayoPlano = (p, normal, punto, out = new THREE.Vector3()) => { plano.setFromNormalAndCoplanarPoint(normal, punto); ray.setFromCamera({ x: p.nx, y: p.ny }, camera); return ray.ray.intersectPlane(plano, out) ? out : null; };
  J.raycaster = (p) => { ray.setFromCamera({ x: p.nx, y: p.ny }, camera); return ray; };
  const tmpP = new THREE.Vector3();
  J.alPantalla = (v) => { tmpP.copy(v).project(camera); return { x: (tmpP.x + 1) / 2 * W, y: (1 - tmpP.y) / 2 * H }; };

  // ---------- mascota ----------
  J.cargarMascota = async ({ alto = 1.2, anim = null, giro = 0 } = {}) => {
    const pet = new Mascota(); pet.alto = alto;
    let ok = false;
    if (mascota && mascota.glb) {
      try {
        const url = new URL('../../' + mascota.glb, import.meta.url).href;
        const gltf = await Promise.race([new GLTFLoader().loadAsync(url), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 12000))]);
        const modelo = gltf.scene;
        modelo.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
            (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m && 'envMapIntensity' in m) m.envMapIntensity = 0.5; });
            if (o.isSkinnedMesh) pet.skins.push(o);
          }
        });
        const pivote = new THREE.Group(); pivote.add(modelo); pivote.rotation.y = giro;
        ajustarModelo(pivote, alto);
        pet.cuerpo.add(pivote); pet.modelo = pivote;
        if (gltf.animations && gltf.animations.length) {
          pet.mixer = new THREE.AnimationMixer(modelo);
          gltf.animations.forEach((c) => { pet.acc[c.name] = pet.mixer.clipAction(c); });
          pet.mixer.addEventListener('finished', () => { if (pet.base && pet.acc[pet.base]) pet.play(pet.base); else pet.parar(); });
        }
        ok = true;
      } catch (e) { /* cae al plan B */ }
    }
    if (!ok) {
      const cr = crearCriaturaRedonda(mascota && mascota.id);
      cr.g.scale.setScalar(alto); pet.cuerpo.add(cr.g); pet.fallback = cr; pet.modelo = cr.g;
    }
    pet.grupo.rotation.y = 0;
    scene.add(pet.grupo); J.pets.push(pet);
    if (anim) pet.play(anim);
    return pet;
  };

  // ---------- física simple ----------
  J.fis = {
    integrar(b, dt, g = -9.8) { b.v.y += g * dt; b.p.addScaledVector(b.v, dt); },
    rebotarSuelo(b, y = 0, rest = 0.5, fric = 0.2) {
      if (b.p.y - b.r < y) { b.p.y = y + b.r; if (b.v.y < 0) b.v.y *= -rest; if (Math.abs(b.v.y) < 0.6) b.v.y = 0; b.v.x *= 1 - fric; b.v.z *= 1 - fric; return true; }
      return false;
    },
    friccion(b, k, dt) { const f = Math.exp(-k * dt); b.v.x *= f; b.v.z *= f; },
    // esfera-esfera: devuelve true si chocaron; masa opcional (b.m)
    esferas(a, b, rest = 0.8) {
      const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, d = Math.hypot(dx, dy, dz), m = a.r + b.r;
      if (d >= m || d < 1e-6) return false;
      const nx = dx / d, ny = dy / d, nz = dz / d, ma = a.m || 1, mb = b.m || 1, ov = m - d;
      a.p.x -= nx * ov * mb / (ma + mb); a.p.y -= ny * ov * mb / (ma + mb); a.p.z -= nz * ov * mb / (ma + mb);
      b.p.x += nx * ov * ma / (ma + mb); b.p.y += ny * ov * ma / (ma + mb); b.p.z += nz * ov * ma / (ma + mb);
      const rv = (b.v.x - a.v.x) * nx + (b.v.y - a.v.y) * ny + (b.v.z - a.v.z) * nz;
      if (rv < 0) { const j = -(1 + rest) * rv / (1 / ma + 1 / mb); a.v.x -= j * nx / ma; a.v.y -= j * ny / ma; a.v.z -= j * nz / ma; b.v.x += j * nx / mb; b.v.y += j * ny / mb; b.v.z += j * nz / mb; }
      return true;
    },
    // esfera contra caja alineada a ejes (min/max Vector3); empuja la esfera y refleja
    esferaCaja(b, min, max, rest = 0.5) {
      const cx = clamp(b.p.x, min.x, max.x), cy = clamp(b.p.y, min.y, max.y), cz = clamp(b.p.z, min.z, max.z);
      let dx = b.p.x - cx, dy = b.p.y - cy, dz = b.p.z - cz, d = Math.hypot(dx, dy, dz);
      if (d >= b.r) return false;
      if (d < 1e-6) { dx = 0; dy = 1; dz = 0; d = 1; }
      const nx = dx / d, ny = dy / d, nz = dz / d, ov = b.r - d;
      b.p.x += nx * ov; b.p.y += ny * ov; b.p.z += nz * ov;
      const vn = b.v.x * nx + b.v.y * ny + b.v.z * nz;
      if (vn < 0) { b.v.x -= (1 + rest) * vn * nx; b.v.y -= (1 + rest) * vn * ny; b.v.z -= (1 + rest) * vn * nz; }
      return true;
    },
  };

  // ---------- fin / limpieza ----------
  let resolver; J.fin = new Promise((r) => { resolver = r; });
  let raf = 0, resultado = null;
  const mejorKey = `jbuddys.d3.${id}.mejor`;
  J.mejor = () => { try { return +localStorage.getItem(mejorKey) || 0; } catch { return 0; } };
  const guardarMejor = (n) => { try { localStorage.setItem(mejorKey, String(n)); } catch { /* nada */ } };

  function limpiar() {
    if (J.cerrado) return;
    J.cerrado = true; J.jugando = false;
    cancelAnimationFrame(raf);
    if (ro) ro.disconnect();
    escuchas.forEach(([t, ev, fn, o]) => t.removeEventListener(ev, fn, o));
    timers.forEach(clearTimeout); timers.clear();
    const tx = new Set();
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        for (const k in m) if (m[k] && m[k].isTexture) tx.add(m[k]);
        m.dispose();
      });
      if (o.isInstancedMesh) o.dispose();
    });
    if (scene.background && scene.background.isTexture) tx.add(scene.background);
    tx.forEach((t) => t.dispose());
    envRT.dispose();
    J.pets.forEach((p) => p.mixer && p.mixer.uncacheRoot(p.mixer.getRoot()));
    scene.clear();
    J.audio.cerrar();
    renderer.dispose();
    try { renderer.forceContextLoss(); } catch { /* nada */ }
    delete contenedor._j3;
    contenedor.replaceChildren();
    resolver(resultado);
  }
  J.cerrar = (res) => { resultado = res; limpiar(); };

  const veil = (html) => { const v = document.createElement('div'); v.className = 'jb3-vel'; v.innerHTML = `<div class="jb3-card">${html}</div>`; root.appendChild(v); requestAnimationFrame(() => requestAnimationFrame(() => v.classList.add('on'))); return v; };

  // Sale con la X: devuelve lo logrado hasta ahora
  root.querySelector('.jb3-x').addEventListener('click', () => {
    if (J.cerrado) return;
    sfx.tap();
    const p = J.jugando ? J.puntos : (J.terminado ? J.puntos : 0);
    J.cerrar(J.resFinal || { puntos: p, plata: J.jugando ? Math.max(0, Math.min(60, plataFn(p))) : 0 });
  });

  // pantalla de inicio; arranca el bucle de juego
  J.arrancar = (update, { alEmpezar } = {}) => {
    J.update = update;
    const v = veil(`<h2>${titulo}</h2><p>${ayuda}</p><button class="jb3-btn jb3-pulse">Tocá para empezar</button>`);
    let ya = false;
    const go = (e) => {
      if (ya) return; ya = true; e && e.stopPropagation();
      J.audio.init(); sfx.tap();
      v.classList.remove('on'); J.timeout(() => v.remove(), 260);
      J.jugando = true; if (alEmpezar) alEmpezar();
    };
    v.addEventListener('pointerup', go);
    return J.fin;
  };

  // fin de partida: muestra tarjeta con puntaje y récord
  J.terminar = (puntos, { plata, titulo: tt = '¡Se acabó!', sub = '' } = {}) => {
    if (J.terminado || J.cerrado) return;
    J.terminado = true; J.jugando = false;
    puntos = Math.max(0, Math.round(puntos));
    const pl = Math.max(0, Math.min(60, Math.round(plata ?? plataFn(puntos))));
    const prev = J.mejor(); const rec = puntos > prev; if (rec) guardarMejor(puntos);
    J.puntos = puntos; J.resFinal = { puntos, plata: pl };
    const v = veil(`<h2>${tt}</h2><div class="jb3-big">${puntos}</div><div class="jb3-sub">${rec && puntos > 0 ? '¡Nuevo récord!' : 'Tu mejor: ' + Math.max(prev, puntos)}</div>${sub ? `<div class="jb3-sub">${sub}</div>` : ''}<div class="jb3-plata">+${pl} de plata</div><button class="jb3-btn">Listo</button>`);
    v.querySelector('button').addEventListener('click', () => { sfx.tap(); J.cerrar(J.resFinal); });
    if (rec && puntos > 0) J.confeti(V3(camera.position.x, camera.position.y, camera.position.z).add(camera.getWorldDirection(V3()).multiplyScalar(4)), 50, { vel: 3 });
  };

  // bucle
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    const w = contenedor.clientWidth || W, h = contenedor.clientHeight || H;
    if (w === J.W && h === J.H) return;
    J.W = w; J.H = h; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  }) : null;
  if (ro) ro.observe(contenedor);

  let last = performance.now();
  const frame = (now) => {
    if (J.cerrado) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    const c0 = performance.now();
    J.t += dt;
    if (J.jugando && J.update) J.update(dt, J.t);
    if (J.post) J.post(dt, J.t);
    J.pets.forEach((p) => p.update(dt));
    confeti.update(dt); chispas.update(dt);
    let ox = 0, oy = 0;
    if (shT > 0) { shT -= dt; const m = shM * Math.max(0, shT) / 0.3; ox = rnd(-m, m); oy = rnd(-m, m); camera.position.x += ox; camera.position.y += oy; }
    renderer.render(scene, camera);
    camera.position.x -= ox; camera.position.y -= oy;
    J.msFrame = J.msFrame * 0.9 + (performance.now() - c0) * 0.1;
  };
  raf = requestAnimationFrame(frame);
  J.info = () => ({ ...renderer.info.render, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, ms: +J.msFrame.toFixed(1) });
  return J;
}
