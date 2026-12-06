// «Vick Vaciló — la primera escena» (9:16) calcada toma por toma, con JBuddys: Vick (el JBuddy nuevo, nivel 1, en 2.5D: sprites
// de Rezona Lab en 8 direcciones) camina por
// el pasillo; dos JBuddys de nivel alto (los Marshmello) le pegan a Morty bebé contra la columna; Vick se planta, se le ven
// los números —nivel 1 contra 48 y 52—, se toca la galera y se va. El pasillo copiado del original (bloques pintados de
// blanco, baldosas verdes, tubos, vidriera de aluminio, columna de hormigón, la puerta abierta a la noche, la rejilla del
// piso, el cartel de salida) con el filtro de PS1: los vértices que tiemblan en una grilla, texturas chicas sin suavizar,
// color de 15 bits, la luz pareja de los tubos. Los mismos cortes del video (2,92 · 5,38 · 5,92 · 8,22 · 9,09 · 10,68 ·
// 11,51 · 13,89 · 17,06 · 18,02 s) y los planos en blanco y negro quemado. Al final la propaganda de JBuddys, JXMod y
// Rezona. Sin voces: el audio es el del video original, que se elige en el grabador. Todo determinista: cuadro(t).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

window.INFO = { titulo: 'Vick Vacilo', dur: 26.5, cancionDesde: 0, cancionHasta: 26.5, sfx: 'sin_efectos.mp3',
  aviso: 'Audio: elegí el video de TikTok de Vick Vaciló (el de «fliperama»); se usa desde el segundo 0' };
const W = 1080, H = 1920, q = new URLSearchParams(location.search), K = parseFloat(q.get('k') || '1');
const V3 = THREE.Vector3;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const suave = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, eout = (t) => 1 - Math.pow(1 - cl(t), 3), eio = (t) => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const rebote = (t) => { t = cl(t); const c = 1.70158 * 1.525; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- render: la escena a una textura chica (como el video original) y el retoque a la pantalla ----------
const ren = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
ren.setPixelRatio(1); ren.setSize(Math.round(W * K), Math.round(H * K), false);
ren.toneMapping = THREE.NoToneMapping; ren.outputColorSpace = THREE.LinearSRGBColorSpace;
const rt = new THREE.WebGLRenderTarget(Math.round(540 * Math.min(1, K)), Math.round(960 * Math.min(1, K)), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, 0.03, 200);
const post = new THREE.ShaderMaterial({
  uniforms: { tex: { value: rt.texture }, modo: { value: 0 }, umbral: { value: 0.5 }, expo: { value: 1 }, negro: { value: 0 }, flash: { value: 0 }, ps1: { value: 1 }, limpio: { value: 0 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tex; uniform float modo, umbral, expo, negro, flash, ps1, limpio; varying vec2 vU;
  vec3 srgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  void main(){
    vec3 c = srgb(texture2D(tex, vU).rgb * expo);
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    if (modo > 0.5) {
      // (blanco y negro quemado, como el original: un umbral duro, con un borde fino para que no serruche)
      float px = fwidth(l) * 0.75 + 0.003; c = vec3(smoothstep(umbral - px, umbral + px, l));
    } else if (limpio < 0.5) {
      // (el color del video: un poco lavado, verdoso y celeste de los tubos, contraste suave, las esquinas oscuras)
      c = mix(vec3(l), c, 0.86); c *= vec3(0.94, 1.02, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.3);
      c = c * 0.96 + 0.02; vec2 q = vU - 0.5; c *= 1.0 - dot(q, q) * 0.7;
    }
    // (PS1: color de 15 bits —32 escalones por canal—, sin trama)
    if (ps1 > 0.5) c = floor(c * 31.0 + 0.5) / 31.0;
    c = mix(c, vec3(1.0), flash); c *= 1.0 - negro;
    gl_FragColor = vec4(c, 1.0);
  }` });
const postEsc = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postEsc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const gO = out.getContext('2d');

// ---------- el filtro de PS1 en cada material: el vértice cae en una grilla de 270×480 (tiembla al moverse) ----------
const PS1 = { value: 1 };
function ps1(m) {
  m.onBeforeCompile = (sh) => { sh.uniforms.uPS1 = PS1;
    sh.vertexShader = 'uniform float uPS1;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      if (uPS1 > 0.5) { vec2 gr = vec2(135.0, 240.0); gl_Position.xy = floor(gl_Position.xy / gl_Position.w * gr + 0.5) / gr * gl_Position.w; }`); };
  m.customProgramCacheKey = () => 'ps1'; return m;
}
const lam = (o) => ps1(new THREE.MeshLambertMaterial(o));
const brilla = (o) => ps1(new THREE.MeshBasicMaterial(o));
// (texturas chicas sin suavizar, como la PS1)
function tex(w, h, f, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
// (manchas de mugre: el desgaste de los assets del original)
function mugre(c, w, h, n, col, semilla) { for (let i = 0; i < n; i++) { const x = hsh(i, semilla) * w, y = hsh(semilla, i) * h, r = 2 + hsh(i * 3, semilla + 1) * w * 0.12; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }

// ---------- el pasillo (a lo largo de −z; ancho 2,4 m; alto 2,7 m) ----------
const AN = 1.2, ALTO = 2.7, Z0 = 8, Z1 = -40;
const PUERTA_SAL = -14.2, COLUMNA = -13.35, PUERTA_DER = -8.0;
function caja(w, h, d, mat, x, y, z, g) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; }
function plano(w, h, mat, x, y, z, ry, g, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, Math.ceil(w), Math.ceil(h)), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); g.add(m); return m; }
function pasillo() {
  const g = new THREE.Group(); esc.add(g);
  // (piso: baldosas verdes de 30 cm, la junta clara, gastadas)
  const piso = tex(128, 128, (c, w) => { const s = w / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = hsh(i + 7, j); c.fillStyle = `rgb(${66 + k * 14},${96 + k * 16},${80 + k * 12})`; c.fillRect(i * s, j * s, s, s); }
    mugre(c, w, w, 10, 'rgba(30,40,30,0.35)', 3); c.fillStyle = '#8ea596'; for (let i = 0; i < 4; i++) { c.fillRect(i * s, 0, 2, w); c.fillRect(0, i * s, w, 2); } }, [AN * 2 / 1.2, (Z0 - Z1) / 1.2]);
  plano(AN * 2, Z0 - Z1, lam({ map: piso }), 0, 0, (Z0 + Z1) / 2, 0, g, -Math.PI / 2);
  // (pared derecha: bloques de cemento pintados de blanco, la junta gris, mugre; con el hueco de la puerta del cuarto oscuro)
  const blq = (largo) => tex(128, 128, (c, w, h) => { c.fillStyle = '#9da29b'; c.fillRect(0, 0, w, h); const bw = w / 2, bh = h / 4;
    for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const x = k * bw + (r % 2) * bw / 2, v = hsh(r, k) * 10; c.fillStyle = `rgb(${222 + v},${227 + v},${219 + v})`; c.fillRect(x + 3, r * bh + 3, bw - 5, bh - 5); }
    mugre(c, w, h, 6, 'rgba(90,95,85,0.25)', 9); }, [largo / 0.8, ALTO / 0.8]);
  for (const [a, b] of [[Z0, PUERTA_DER + 0.55], [PUERTA_DER - 0.55, Z1]]) plano(a - b, ALTO, lam({ map: blq(a - b) }), AN, ALTO / 2, (a + b) / 2, -Math.PI / 2, g);
  plano(1.1, ALTO - 2.15, lam({ map: blq(1.1) }), AN, (ALTO + 2.15) / 2, PUERTA_DER, -Math.PI / 2, g);
  const alu = lam({ color: '#c9cdc9' }), marcoBlanco = lam({ color: '#dfe2de' });
  for (const z of [PUERTA_DER + 0.55, PUERTA_DER - 0.55]) caja(0.08, 2.2, 0.06, marcoBlanco, AN - 0.03, 1.1, z, g);
  caja(0.08, 0.06, 1.16, marcoBlanco, AN - 0.03, 2.18, PUERTA_DER, g);
  // (el cuarto oscuro de la derecha: paredes marrones, casi sin luz)
  const marron = lam({ color: '#4a3528' }); caja(0.1, ALTO, 4, marron, AN + 3.2, ALTO / 2, PUERTA_DER, g); caja(3.2, ALTO, 0.1, marron, AN + 1.6, ALTO / 2, PUERTA_DER - 2, g); caja(3.2, ALTO, 0.1, marron, AN + 1.6, ALTO / 2, PUERTA_DER + 2, g);
  caja(3.2, 0.05, 4, lam({ color: '#2a1f18' }), AN + 1.6, 0.0, PUERTA_DER, g); caja(3.2, 0.05, 4, lam({ color: '#1d1510' }), AN + 1.6, ALTO, PUERTA_DER, g);
  // (pared izquierda: la vidriera de aluminio con otro pasillo beige del otro lado; después pared lisa, la columna y la puerta a la noche)
  const beige = lam({ color: '#cdb98f' }), vidrio = ps1(new THREE.MeshLambertMaterial({ color: '#3d5a4c', transparent: true, opacity: 0.28 }));
  plano(14, ALTO, vidrio, -AN, ALTO / 2, -0.5, Math.PI / 2, g);
  for (let z = 6.5; z >= -7.5; z -= 1.4) caja(0.06, ALTO, 0.07, alu, -AN, ALTO / 2, z, g);
  caja(0.07, 0.07, 14, alu, -AN, 2.12, -0.5, g); caja(0.07, 0.25, 14, alu, -AN, 0.12, -0.5, g);
  caja(0.1, ALTO, 16, beige, -AN - 2.6, ALTO / 2, -0.5, g); caja(2.6, 0.04, 16, lam({ color: '#7d8a76' }), -AN - 1.3, 0, -0.5, g); caja(2.6, 0.04, 16, lam({ color: '#d4d2c4' }), -AN - 1.3, ALTO, -0.5, g);
  const lisa = lam({ color: '#d6d4c6' }); plano(-7.5 - PUERTA_SAL - 0.55, ALTO, lisa, -AN, ALTO / 2, (-7.5 + PUERTA_SAL + 0.55) / 2, Math.PI / 2, g);
  plano(PUERTA_SAL - 0.55 - Z1, ALTO, lisa, -AN, ALTO / 2, (PUERTA_SAL - 0.55 + Z1) / 2, Math.PI / 2, g);
  plano(1.1, ALTO - 2.15, lisa, -AN, (ALTO + 2.15) / 2, PUERTA_SAL, Math.PI / 2, g);
  // (la columna de hormigón, sucia)
  const hormi = tex(64, 128, (c, w, h) => { c.fillStyle = '#b9b7ae'; c.fillRect(0, 0, w, h); for (let i = 0; i < 200; i++) { const v = hsh(i, 2) * 30; c.fillStyle = `rgba(${120 + v},${118 + v},${110 + v},0.35)`; c.fillRect(hsh(i, 5) * w, hsh(i, 8) * h, 2, 3); } mugre(c, w, h, 8, 'rgba(70,66,58,0.4)', 4); });
  caja(0.36, ALTO, 0.4, lam({ map: hormi }), -AN + 0.18, ALTO / 2, COLUMNA, g);
  // (la puerta a la noche: marco blanco, la hoja de vidrio abierta hacia afuera, afuera negro con unas luces lejanas)
  for (const z of [PUERTA_SAL + 0.5, PUERTA_SAL - 0.5]) caja(0.1, 2.15, 0.07, marcoBlanco, -AN, 1.08, z, g);
  caja(0.1, 0.08, 1.07, marcoBlanco, -AN, 2.15, PUERTA_SAL, g);
  const noche = new THREE.Mesh(new THREE.BoxGeometry(3, ALTO, 3), ps1(new THREE.MeshBasicMaterial({ color: '#040506', side: THREE.BackSide }))); noche.position.set(-AN - 1.5, ALTO / 2, PUERTA_SAL); g.add(noche);
  for (let i = 0; i < 4; i++) caja(0.02, 0.02, 0.02, brilla({ color: '#e8c46a' }), -AN - 2.9, 1.2 + hsh(i, 1) * 0.6, PUERTA_SAL - 1 + i * 0.6, g);
  const hoja = new THREE.Group(); hoja.position.set(-AN, 0, PUERTA_SAL + 0.48); hoja.rotation.y = 1.15; g.add(hoja);
  caja(0.05, 2.08, 0.06, marcoBlanco, 0, 1.06, -0.03, hoja); caja(0.05, 2.08, 0.06, marcoBlanco, 0, 1.06, -0.93, hoja); caja(0.05, 0.06, 0.96, marcoBlanco, 0, 2.08, -0.48, hoja); caja(0.05, 0.18, 0.96, marcoBlanco, 0, 0.09, -0.48, hoja);
  const vh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.9), ps1(new THREE.MeshBasicMaterial({ color: '#0e1512', transparent: true, opacity: 0.7, side: THREE.DoubleSide }))); vh.rotation.y = Math.PI / 2; vh.position.set(0, 1.1, -0.48); hoja.add(vh);
  // (la rejilla de metal en el piso, de lado a lado)
  const rej = tex(64, 16, (c, w, h) => { c.fillStyle = '#2b2f2d'; c.fillRect(0, 0, w, h); c.fillStyle = '#6d7471'; for (let x = 0; x < w; x += 4) c.fillRect(x, 1, 2, h - 2); }, [AN * 2 / 0.5, 1]);
  plano(AN * 2, 0.28, lam({ map: rej }), 0, 0.004, PUERTA_SAL + 0.75, 0, g, -Math.PI / 2);
  // (techo: placas claras con los tubos; las vigas oscuras con la tela de alambre sobre la zona de la puerta)
  const techo = tex(64, 64, (c, w) => { c.fillStyle = '#c9ccc5'; c.fillRect(0, 0, w, w); c.fillStyle = '#a7aaa3'; c.fillRect(0, 0, w, 1); c.fillRect(0, 0, 1, w); mugre(c, w, w, 3, 'rgba(110,112,100,0.25)', 2); }, [AN * 2 / 0.6, (Z0 - Z1) / 0.6]);
  plano(AN * 2, Z0 - Z1, lam({ map: techo }), 0, ALTO, (Z0 + Z1) / 2, 0, g, Math.PI / 2);
  const tubo = brilla({ color: '#f4fff6' }), canal = lam({ color: '#aeb3ad' });
  for (let z = Z0 - 1.2; z > Z1; z -= 2.4) { caja(0.3, 0.06, 1.3, canal, 0.42, ALTO - 0.03, z, g); caja(0.05, 0.04, 1.2, tubo, 0.36, ALTO - 0.07, z, g); caja(0.05, 0.04, 1.2, tubo, 0.48, ALTO - 0.07, z, g); }
  const alambre = tex(32, 32, (c, w) => { c.strokeStyle = '#1a1d1b'; c.lineWidth = 2; for (let i = -w; i < w * 2; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + w, w); c.stroke(); c.beginPath(); c.moveTo(i + w, 0); c.lineTo(i, w); c.stroke(); } }, [AN * 2 / 0.3, 2]);
  const viga = lam({ color: '#565c57' }); caja(AN * 2, 0.32, 0.45, viga, 0, ALTO - 0.16, PUERTA_SAL + 1.25, g); caja(AN * 2, 0.32, 0.45, viga, 0, ALTO - 0.16, PUERTA_SAL - 1.1, g);
  const mal = new THREE.Mesh(new THREE.PlaneGeometry(AN * 2, 2.1), ps1(new THREE.MeshBasicMaterial({ map: alambre, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }))); mal.rotation.x = Math.PI / 2; mal.position.set(0, ALTO - 0.34, PUERTA_SAL + 0.08); g.add(mal);
  caja(AN * 2, 0.02, 2.1, lam({ color: '#2d322f' }), 0, ALTO - 0.05, PUERTA_SAL + 0.08, g);
  // (el cartel verde de salida, colgado del techo del lado de los bloques)
  const salida = tex(64, 32, (c, w, h) => { c.fillStyle = '#12a24c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2fff4'; c.fillRect(6, 6, 18, 20); c.fillStyle = '#12a24c'; c.fillRect(12, 8, 6, 16); c.fillStyle = '#f2fff4';
    c.beginPath(); c.arc(38, 9, 3, 0, 7); c.fill(); c.fillRect(35, 12, 5, 9); c.fillRect(31, 20, 6, 3); c.fillRect(39, 20, 3, 7); c.fillRect(42, 14, 9, 3); });
  for (const z of [-11.2, -2.5]) { const ms = brilla({ map: salida }), mv = brilla({ color: '#0c8a3e' }); const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.36), [ms, ms, mv, mv, ms, ms]); s.position.set(AN - 0.25, ALTO - 0.2, z); g.add(s); }
  // (las puntas del pasillo: beige)
  plano(AN * 2, ALTO, beige, 0, ALTO / 2, Z1, 0, g); plano(AN * 2, ALTO, beige, 0, ALTO / 2, Z0, Math.PI, g);
  // (la luz pareja de los tubos: el ambiente y unos focos a lo largo, sin sombras)
  const luces = new THREE.Group(); g.add(luces); luces.add(new THREE.HemisphereLight('#e8f2ea', '#4b5a50', 1.25));
  for (let z = 3.6; z > -20; z -= 4.8) { const p = new THREE.PointLight('#eefff2', 6, 7, 1.6); p.position.set(0.3, ALTO - 0.3, z); luces.add(p); }
  const pc = new THREE.PointLight('#ffb27a', 1.2, 4, 2); pc.position.set(AN + 1.6, 2, PUERTA_DER); luces.add(pc);
  esc.background = new THREE.Color('#0a0b0c');
  return g;
}
const PAS = pasillo();

// ---------- los JBuddys (con su esqueleto y sus animaciones) ----------
const ld = new GLTFLoader();
async function jbuddy(archivo) {
  const gl = await ld.loadAsync('../glb/' + archivo + '.glb'), raiz = new THREE.Group(), o = gl.scene; raiz.add(o); esc.add(raiz);
  const huesos = {}; o.traverse((x) => { if (x.isBone) huesos[x.name] = x; if (x.isMesh) { x.frustumCulled = false; const vm = x.material;
    const m = ps1(new THREE.MeshLambertMaterial({ color: vm.color ? vm.color.clone() : new THREE.Color(1, 1, 1), map: vm.map || null, vertexColors: !!x.geometry.attributes.color, emissive: vm.emissive ? vm.emissive.clone() : new THREE.Color(0, 0, 0) }));
    if (m.map) { m.map.magFilter = THREE.NearestFilter; m.map.needsUpdate = true; } x.material = m; } });
  const mx = new THREE.AnimationMixer(o), clips = {}; for (const a of gl.animations) clips[a.name] = a;
  return { raiz, o, huesos, mx, clips, nombre: archivo };
}
// (la pose del cuadro: las animaciones mezcladas, cada una en su tiempo —[nombre, segundos, peso]—)
function pose(pj, capas) {
  pj.mx.stopAllAction();
  for (const [n, s, w] of capas) { const c = pj.clips[n]; if (!c) continue; const a = pj.mx.clipAction(c); a.reset(); a.play(); a.setEffectiveWeight(w); a.time = ((s % c.duration) + c.duration) % c.duration; }
  pj.mx.update(0); pj.raiz.updateMatrixWorld(true);
}
// (girar un hueso en los ejes del cuerpo: x hacia la izquierda del personaje, y arriba, z adelante)
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
function girar(pj, n, eje, ang) {
  const b = pj.huesos[n]; if (!b || !ang) return; pj.raiz.updateMatrixWorld(true);
  const e = new V3(...eje).applyQuaternion(pj.raiz.getWorldQuaternion(_q1)).normalize();
  b.getWorldQuaternion(_q2); b.parent.getWorldQuaternion(_q3);
  b.quaternion.copy(_q3.invert().multiply(new THREE.Quaternion().setFromAxisAngle(e, ang).multiply(_q2))); b.updateMatrixWorld(true);
}
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
function ubicar(pj, x, z, yaw, y = 0) { pj.raiz.position.set(x, y, z); pj.raiz.rotation.set(0, yaw, 0); pj.raiz.visible = true; }
const hacia = (pj, x, z) => Math.atan2(x - pj.raiz.position.x, z - pj.raiz.position.z);
// (caminar: «correr» lento mezclado con estar parado —«hablar»— da una caminata tranquila)
function caminar(pj, t, k = 1) { pose(pj, [['correr', t * 0.62, 0.5 * k], ['hablar', 1.2, 1 - 0.5 * k]]); }
// (agachado contra la columna: sentado en el piso, las rodillas arriba abrazadas, la cabeza gacha)
function agachar(pj, t) {
  pj.raiz.scale.setScalar(0.62); pose(pj, [['hablar', 0.8, 1]]);
  for (const s of ['Left', 'Right']) { girar(pj, s + 'UpLeg', X, -1.5); girar(pj, s + 'Leg', X, 1.75); girar(pj, s + 'Arm', X, -0.95); girar(pj, s + 'ForeArm', Y, s === 'Left' ? -0.9 : 0.9); }
  girar(pj, 'Spine02', X, 0.45); girar(pj, 'Spine01', X, 0.2); girar(pj, 'Head', X, 0.55 + Math.sin(t * 9) * 0.04);
  // (bajado hasta que la cola toque el piso)
  const h = new V3(); pj.huesos.Hips.getWorldPosition(h); pj.raiz.position.y -= h.y - 0.11; pj.raiz.updateMatrixWorld(true);
}
// (brazos cruzados)
function cruzar(pj) { girar(pj, 'LeftArm', X, -0.35); girar(pj, 'RightArm', X, -0.35); girar(pj, 'LeftForeArm', Z, -1.45); girar(pj, 'RightForeArm', Z, 1.45); girar(pj, 'LeftForeArm', X, -0.35); girar(pj, 'RightForeArm', X, -0.35); }

// ---------- cámara (en mano) ----------
function mano(t, k = 1) { return new V3(Math.sin(t * 1.7) * 0.011 + Math.sin(t * 4.3) * 0.004, Math.sin(t * 2.3 + 1) * 0.009 + Math.sin(t * 5.1) * 0.003, 0).multiplyScalar(k); }
function camara(pos, mira, fov, t, temblor = 1) { cam.fov = fov; cam.updateProjectionMatrix(); const m = mano(t, temblor); cam.position.copy(pos).add(m); cam.lookAt(mira.clone().add(m.multiplyScalar(0.6))); cam.updateMatrixWorld(true); }
const enPantalla = (p) => { const v = p.clone().project(cam); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H, v.z < 1]; };

// ---------- la propaganda ----------
const promo = new THREE.Group(); promo.visible = false; esc.add(promo);
const fondoPromo = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float t; varying vec3 vD; void main(){ float a = atan(vD.x, vD.z) * 6.0 + t * 0.8; float r = step(0.5, fract(a / 6.2831 * 6.0)); vec3 c = mix(vec3(1.0, 0.36, 0.55), vec3(1.0, 0.5, 0.66), r); c = mix(c, vec3(0.42, 0.2, 0.95), smoothstep(0.1, 0.9, vD.y)); gl_FragColor = vec4(c * 0.5, 1.0); }' }));
promo.add(fondoPromo);
const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.3, 48), new THREE.MeshLambertMaterial({ color: '#ffd84a' })); pedestal.position.y = -0.15; promo.add(pedestal);
const luzPromo = new THREE.DirectionalLight('#ffffff', 2.4); luzPromo.position.set(2, 4, 5); promo.add(luzPromo); promo.add(new THREE.HemisphereLight('#ffffff', '#776688', 1.2));
function letra(txt, x, y, tam, fuente, col, borde = '#111', bw = 0, k = 1, rot = 0) {
  gO.save(); gO.translate(x, y); gO.rotate(rot); gO.scale(k, k); gO.font = `${tam}px ${fuente}`; gO.textAlign = 'center'; gO.textBaseline = 'middle';
  if (bw > 0) { gO.lineJoin = 'round'; gO.lineWidth = bw; gO.strokeStyle = borde; gO.strokeText(txt, 0, 0); } gO.fillStyle = col; gO.fillText(txt, 0, 0); gO.restore();
}
function pastilla(x, y, w, h, col, a = 1, r) { gO.save(); gO.globalAlpha *= a; gO.fillStyle = col; gO.beginPath(); gO.roundRect(x - w / 2, y - h / 2, w, h, r ?? h / 2); gO.fill(); gO.restore(); }

// ---------- los personajes ----------
const [blanco, ninja, morty, ...prop] = await Promise.all(['marshmello_1_clasico', 'marshmello_3_ninja', 'morty_1_bebe',
  'steven_2_campera', 'messi_2_argentina_campeon', 'hello_kitty_2_clasica', 'mrbeast_3_2025'].map(jbuddy));
for (const p of prop) { esc.remove(p.raiz); promo.add(p.raiz); }
const TODOS = [blanco, ninja, morty];
// ---------- Vick: el JBuddy en 2.5D —sprites de Rezona Lab en 8 direcciones, como los juegos viejos—: una lámina que siempre
// mira a la cámara y cambia de dibujo según desde dónde se lo mira (de frente, de tres cuartos, de perfil, de espaldas), más
// la caminata de frente y de espaldas y unas poses ----------
const SPM = await (await fetch('../sprites/vick.json')).json();
const SPT = await new THREE.TextureLoader().loadAsync('../sprites/vick.png'); SPT.colorSpace = THREE.SRGBColorSpace;
const [SCW, SCH] = SPM.celda, SCOLS = 8, SROWS = 3, MPX = 1.75 / SPM.alto_px;
const spMat = new THREE.ShaderMaterial({ uniforms: { map: { value: SPT }, off: { value: new THREE.Vector2() }, rep: { value: new THREE.Vector2(1 / SCOLS, 1 / SROWS) }, sombra: { value: 0 }, tinte: { value: new THREE.Color(0.95, 1.0, 0.97) }, uPS1: PS1 },
  vertexShader: `uniform float uPS1; varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    if (uPS1 > 0.5) { vec2 gr = vec2(135.0, 240.0); gl_Position.xy = floor(gl_Position.xy / gl_Position.w * gr + 0.5) / gr * gl_Position.w; } }`,
  fragmentShader: `uniform sampler2D map; uniform vec2 off, rep; uniform float sombra; uniform vec3 tinte; varying vec2 vU;
    void main(){ vec4 c = texture2D(map, off + clamp(vU, 0.002, 0.998) * rep); if (c.a < 0.5) discard; vec3 col = c.rgb * tinte;
      // (en los planos quemados, la cara queda en la sombra de la galera, como en el original)
      float k = smoothstep(0.69, 0.73, vU.y) * (1.0 - smoothstep(0.86, 0.9, vU.y)); col *= mix(1.0, 0.06, k * sombra);
      gl_FragColor = vec4(col, 1.0); }` });
const spGeo = new THREE.PlaneGeometry(SCW * MPX, SCH * MPX); spGeo.translate(0, SCH * MPX / 2 - SPM.pie_px * MPX, 0);
const vickSp = new THREE.Mesh(spGeo, spMat); esc.add(vickSp);
const VK = { yaw: 0, cuadro: null };
// (nombre de cuadro: uno fijo —«atras2», «galera»…— o null para elegir la dirección según la cámara)
function vickPoner(x, z, yaw, cuadro) { vickSp.position.set(x, 0, z); vickSp.visible = true; VK.yaw = yaw; VK.cuadro = cuadro; }
function vickApuntar() {
  const dx = cam.position.x - vickSp.position.x, dz = cam.position.z - vickSp.position.z; vickSp.rotation.set(0, Math.atan2(dx, dz), 0);
  let n = VK.cuadro; if (!n) { let rel = Math.atan2(dx, dz) - VK.yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); n = 'dir' + (((Math.round(-rel / (Math.PI / 4)) % 8) + 8) % 8); }
  const [c, r] = SPM.sprites[n]; spMat.uniforms.off.value.set(c / SCOLS, 1 - (r + 1) / SROWS);
}
const paso = (pre, t) => pre + (Math.floor(t * 4.2) % 4);
// (los niveles: el chiste es que Vick es nivel 1)
const NIVEL = new Map([['vick', 1], [blanco, 48], [ninja, 52], [morty, 3]]);

// ---------- el guion: los cortes del original ----------
const C = [2.92, 5.38, 5.92, 8.22, 9.09, 10.68, 13.89, 17.06, 18.02];
const MX = -0.86, MZ = COLUMNA - 0.42;
// (el bullying: Morty bebé sentado contra la columna, el blanco se ríe y lo señala, el ninja lo patea)
function bullying(t) {
  ubicar(morty, MX, MZ, 0.55); agachar(morty, t);
  ubicar(blanco, -0.45, PUERTA_SAL - 0.05, 0); blanco.raiz.rotation.y = hacia(blanco, MX, MZ);
  pose(blanco, [['hablar', t, 1]]); girar(blanco, 'RightArm', X, -0.9); girar(blanco, 'RightArm', Z, 0.25); girar(blanco, 'Spine02', X, 0.25 + Math.abs(Math.sin(t * 9)) * 0.05);
  ubicar(ninja, 0.05, PUERTA_SAL - 0.35, 0); ninja.raiz.rotation.y = hacia(ninja, MX, MZ); pose(ninja, [['patear', t * 0.95, 1]]);
}
async function cuadro(t) {
  for (const p of [...TODOS, ...prop]) { p.raiz.visible = false; p.raiz.scale.setScalar(1); }
  vickSp.visible = false; vickSp.scale.setScalar(1); spMat.uniforms.sombra.value = 0;
  promo.visible = false; PAS.visible = true; PS1.value = 1;
  const U = post.uniforms; U.modo.value = 0; U.umbral.value = 0.5; U.expo.value = 1; U.negro.value = 0; U.flash.value = 0; U.ps1.value = 1; U.limpio.value = 0;
  let tags = null, letras = null;
  if (t < C[0]) {
    // 1) Vick camina de espaldas por el pasillo y la cámara lo sigue de cerca, un poco a su izquierda, a la altura de la galera
    const z = 1.2 - t * 0.95; vickPoner(0.12, z, Math.PI, paso('atras', t));
    camara(new V3(-0.1, 1.5, z + 1.12), new V3(0.1, 1.02, z - 2.2), 52, t, 1.2);
  } else if (t < C[1]) {
    // 2) el bullying contra la columna y la puerta abierta a la noche
    const k = (t - C[0]) / (C[1] - C[0]); bullying(t);
    camara(new V3(1.0, 1.62, PUERTA_SAL + 3.5 - 0.15 * k), new V3(-0.55, 0.9, PUERTA_SAL + 0.15), 50, t, 1);
  } else if (t < C[3]) {
    // 3) Vick de frente (color) y 4) el mismo en blanco y negro quemado: la cara en sombra, las manos en los bolsillos
    const bn = t >= C[2], k = bn ? (t - C[2]) / (C[3] - C[2]) : (t - C[1]) / (C[2] - C[1]);
    vickPoner(0.05, -6.6, 0, bn ? 'bolsillos' : 'punos'); spMat.uniforms.sombra.value = bn ? 1 : 0;
    const d = bn ? lerp(2.05, 1.75, eio(k)) : 1.85;
    camara(new V3(0.0, bn ? 1.3 : 1.28, -6.6 + d), new V3(0.05, bn ? 1.12 : 1.02, -6.6), bn ? 46 : 46, t, bn ? 0.6 : 1);
    if (bn) { U.modo.value = 1; U.umbral.value = 0.5; U.expo.value = 1.45; }
  } else if (t < C[4]) {
    // 5) el Marshmello blanco de cerca: brazos cruzados, mirando de costado para abajo, sobrador
    const k = (t - C[3]) / (C[4] - C[3]); ubicar(blanco, -0.45, PUERTA_SAL - 0.05, 0.9); pose(blanco, [['hablar', 0.4, 1]]); cruzar(blanco); girar(blanco, 'Head', Y, 0.35); girar(blanco, 'Head', X, 0.18);
    ubicar(morty, MX, MZ, 0.55); agachar(morty, t);
    camara(new V3(1.45, 1.5, PUERTA_SAL + 2.2 - 0.08 * k), new V3(-0.45, 1.05, PUERTA_SAL - 0.05), 34, t, 0.8);
  } else if (t < C[5]) {
    // 6) el bullying otra vez
    const k = (t - C[4]) / (C[5] - C[4]); bullying(t);
    camara(new V3(0.9, 1.55, PUERTA_SAL + 3.25 + 0.1 * k), new V3(-0.55, 0.88, PUERTA_SAL + 0.15), 50, t, 1);
  } else if (t < C[6]) {
    // 7) Vick en blanco y negro, bien de cerca: la galera negra, la camisa quemada de blanco y la corbata; a los 11,51 s la
    // cámara pega un salto para adelante
    const k = (t - C[5]) / (C[6] - C[5]), salto = t >= 11.51 ? 1 : 0;
    vickPoner(0.05, -6.6, 0, 'bolsillos'); spMat.uniforms.sombra.value = 1;
    const d = lerp(1.35, 1.15, k) - salto * 0.2 - (salto ? 0.15 * (1 - eout((t - 11.51) / 0.12)) : 0);
    camara(new V3(0.03, 1.38, -6.6 + d), new V3(0.05, 1.3, -6.6), 54, t, 0.5);
    U.modo.value = 1; U.umbral.value = 0.46; U.expo.value = 1.6;
  } else if (t < C[7]) {
    // 8) por detrás de los dos: Vick viene por el pasillo, se planta… y aparecen los niveles: él 1, ellos 48 y 52
    const k = (t - C[6]) / (C[7] - C[6]);
    ubicar(blanco, 0.6, PUERTA_SAL - 0.15, 0); ubicar(ninja, -0.62, PUERTA_SAL + 0.05, 0); pose(blanco, [['hablar', t, 1]]); pose(ninja, [['hablar', t + 2, 1]]);
    ubicar(morty, 0.72, PUERTA_SAL + 0.85, -2.4); agachar(morty, t);
    const zv = lerp(-3.6, -9.6, eout(k / 0.55)); vickPoner(0.05, zv, Math.PI, k < 0.5 ? paso('frente', t) : k < 0.78 ? 'dir0' : k < 0.93 ? 'manos' : 'hombros');
    camara(new V3(0.08, 1.72, PUERTA_SAL - 2.7), new V3(0.05, 1.2, -7.0), 42, t, 0.9);
    tags = { k, t };
  } else if (t < C[8]) {
    // 9) en la puerta del cuarto oscuro: Vick se toca la galera, se da vuelta y se va
    const k = (t - C[7]) / (C[8] - C[7]);
    // (se toca la galera mirando a cámara; gira —las 8 direcciones— hasta quedar de espaldas, se vuelve a tocar la galera y entra)
    const x0 = AN + 0.12, yawCam = Math.atan2(-0.55 - x0, PUERTA_DER + 1.15 - PUERTA_DER), vuelta = suave((k - 0.48) / 0.16);
    vickPoner(x0 + 0.55 * suave((k - 0.74) / 0.26), PUERTA_DER, lerp(yawCam, Math.PI / 2, vuelta), k < 0.48 ? 'galera' : k < 0.64 ? null : k < 0.74 ? 'galera_atras' : paso('atras', t));
    camara(new V3(-0.55, 1.42, PUERTA_DER + 1.15), new V3(AN + 0.2, 1.25, PUERTA_DER), 44, t, 0.7);
    U.expo.value = lerp(1, 0.8, k); U.negro.value = suave((k - 0.84) / 0.16);
  } else {
    // 10) la propaganda: JBuddys (con Vick, el nuevo), JXMod y el server de Rezona
    const tp = t - C[8]; PAS.visible = false; promo.visible = true; PS1.value = 0; U.ps1.value = 0; U.limpio.value = 1; fondoPromo.material.uniforms.t.value = tp;
    const pos = [[-1.05, -0.9], [-0.55, -0.45], [0.55, -0.45], [1.05, -0.9]];
    prop.forEach((b, i) => { const ent = rebote((tp - 0.25 - i * 0.12) / 0.55); ubicar(b, pos[i][0], pos[i][1], -pos[i][0] * 0.3); b.raiz.scale.setScalar(Math.max(0.001, ent) * 0.8); b.raiz.position.y = -1 * (1 - cl(ent));
      pose(b, [[['baile_hiphop', 'baile_gracioso', 'baile_ymca', 'baile_gangnam'][i], tp + i * 0.3, 1]]); });
    // (Vick adelante, girando en sus 8 direcciones —el truco 2.5D—, y al final se toca la galera)
    const kv = rebote((tp - 0.15) / 0.5); vickPoner(0, 0.2, tp * 2.4, tp < 2.6 ? null : 'galera'); vickSp.scale.setScalar(Math.max(0.001, kv) * 0.95);
    camara(new V3(Math.sin(tp * 0.25) * 0.15, 1.05, 5.3 - tp * 0.06), new V3(0, 0.82, 0), 46, t, 0.3);
    U.flash.value = Math.max(0, 1 - tp / 0.25) * 0.9; U.negro.value = suave((tp - 8.1) / 0.4);
    letras = tp;
  }
  if (vickSp.visible) vickApuntar();
  ren.setRenderTarget(rt); ren.render(esc, cam); ren.setRenderTarget(null); ren.render(postEsc, postCam);
  gO.drawImage(ren.domElement, 0, 0, W, H);
  if (tags) dibujarNiveles(tags.k, tags.t);
  if (letras != null) dibujarPromo(letras);
  return out;
}
// (el chiste: los niveles arriba de cada uno —al estilo de los carteles del juego— y la ficha de Vick, toda en rojo)
function dibujarNiveles(k, t) {
  const ap = (a, d = 0.08) => eout((k - a) / d);
  const cartel = (pj, nombre, col, a) => { if (a <= 0) return; const p = new V3(); if (pj === 'vick') p.copy(vickSp.position).add(new V3(0, 2.05, 0)); else { pj.huesos.Head.getWorldPosition(p); p.y += 0.62; } const [x, y, ok] = enPantalla(p); if (!ok) return;
    const s = 0.7 + 0.3 * a; gO.save(); gO.globalAlpha = a; pastilla(x, y, 300 * s, 70 * s, 'rgba(10,14,22,0.78)', 1, 18 * s); letra(nombre, x - 40 * s, y, 34 * s, 'Lilita, sans-serif', '#fff', '#000', 0);
    pastilla(x + 98 * s, y, 92 * s, 50 * s, col, 1, 12 * s); letra('Nv ' + NIVEL.get(pj), x + 98 * s, y + 2, 28 * s, 'Anton, Impact, sans-serif', '#fff', '#000', 0); gO.restore(); };
  cartel(blanco, 'Marshmello', '#f0a81e', ap(0.58)); cartel(ninja, 'Ninja', '#f0a81e', ap(0.63)); cartel('vick', 'Vick', '#d93030', ap(0.7));
  // (la ficha de Vick: todo bajísimo, sacudida al aparecer)
  const a = ap(0.76, 0.06); if (a <= 0) return; const sh = (1 - eout((k - 0.76) / 0.12)) * 14 * Math.sin(t * 90);
  gO.save(); gO.globalAlpha = a; gO.translate(W / 2 + sh, 1490);
  pastilla(0, 0, 760, 250, 'rgba(12,8,10,0.86)', 1, 30); gO.strokeStyle = '#d93030'; gO.lineWidth = 6; gO.beginPath(); gO.roundRect(-380, -125, 760, 250, 30); gO.stroke();
  letra('VICK  ·  NIVEL 1', 0, -72, 54, 'Anton, Impact, sans-serif', '#ff5a52', '#000', 0);
  [['FUERZA', 2], ['DEFENSA', 1], ['VELOCIDAD', 3]].forEach(([n, v], i) => { const y = -12 + i * 46; letra(n, -210, y, 30, 'Lilita, sans-serif', '#eee', '#000', 0);
    pastilla(90, y, 380, 22, '#3a2326', 1, 11); pastilla(-100 + Math.max(14, 380 * v / 100) / 2, y, Math.max(14, 380 * v / 100), 22, '#ff3b30', 1, 11); letra(String(v), 312, y, 30, 'Anton, Impact, sans-serif', '#ff5a52', '#000', 0); });
  gO.restore();
}
function dibujarPromo(tp) {
  const ap = (a, d = 0.35) => cl((tp - a) / d);
  gO.save(); gO.globalAlpha = 1 - suave((tp - 8.1) / 0.4);
  const k1 = rebote(ap(0.15, 0.5)); letra('JBUDDYS', W / 2, 300, 210, 'Anton, Impact, sans-serif', '#fff', '#2b0b3d', 34, Math.max(0.01, k1), -0.04);
  if (tp > 1.1) letra('Criá, cuidá y peleá con tu JBuddy', W / 2, 455, 52, 'Lilita, sans-serif', '#ffe66b', '#2b0b3d', 14, eout(ap(1.1)));
  if (tp > 2.6) { pastilla(W / 2, 1290, 680, 104, '#111', 0.85 * eout(ap(2.6))); letra('NUEVO JBUDDY: VICK', W / 2, 1292, 64, 'Anton, Impact, sans-serif', '#fff', '#000', 0, eout(ap(2.6))); }
  if (tp > 3.6) { const k = rebote(ap(3.6, 0.45)); letra('JXMOD', W / 2, 1480, 150, 'Anton, Impact, sans-serif', '#7ee0ff', '#062038', 28, Math.max(0.01, k), 0.03);
    letra('el sandbox del lobby online, en tu celu', W / 2, 1585, 44, 'Lilita, sans-serif', '#fff', '#062038', 12, eout(ap(4.0))); }
  if (tp > 5.4) { const k = eout(ap(5.4, 0.4)); pastilla(W / 2, 1745, 860, 132, '#fff', k); letra('Unite al server de Rezona', W / 2, 1728, 58, 'Anton, Impact, sans-serif', '#1a1030', '#fff', 0, k);
    letra('rezona.ai  ·  discord.gg/jxmod', W / 2, 1788, 34, 'Inter, sans-serif', '#5a3fb0', '#fff', 0, k); }
  gO.restore();
}

await Promise.all([document.fonts.load('80px Anton'), document.fonts.load('40px Lilita'), document.fonts.load('30px Inter')].map((p) => p.catch(() => null)));
window.cuadro = async (t, crudo) => { const c = await cuadro(t); return crudo ? c : c.toDataURL('image/jpeg', 0.9); };
await window.cuadro(0, true);
window.listo = true;
