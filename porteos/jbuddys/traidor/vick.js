// «Vick Vaciló — la primera escena» (9:16), en 2.5D: el pasillo del colegio en 3D (sombreado de dibujo, sin sombras
// realistas) y los personajes como recortes de papel articulados (cada parte una lámina con su dibujo), siempre de cara a
// la cámara. Los mismos cortes del video original (medidos con ffmpeg: 2,92 · 5,38 · 8,22 · 9,09 · 10,68 · 13,89 · 17,06 ·
// 18,02 s), los planos en blanco y negro quemado y, al final, la propaganda de JBuddys, JXMod y Rezona. Sin voces: el audio
// es el del video original, que se elige en el grabador. Todo determinista: cuadro(t).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

window.INFO = { titulo: 'Vick Vacilo', dur: 26.5, cancionDesde: 0, cancionHasta: 26.5, sfx: 'sin_efectos.mp3',
  aviso: 'Audio: elegí el video de TikTok de Vick Vaciló (el de «fliperama»); se usa desde el segundo 0' };
const W = 1080, H = 1920, q = new URLSearchParams(location.search), K = parseFloat(q.get('k') || '1');
const V3 = THREE.Vector3;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const suave = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, eout = (t) => 1 - Math.pow(1 - cl(t), 3), eio = (t) => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const rebote = (t) => { t = cl(t); const c = 1.70158 * 1.525; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// ---------- el render: la escena a una textura y el retoque (color o blanco y negro quemado) a la pantalla ----------
const ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
ren.setPixelRatio(1); ren.setSize(Math.round(W * K), Math.round(H * K), false);
ren.toneMapping = THREE.NoToneMapping; ren.outputColorSpace = THREE.LinearSRGBColorSpace;
const rt = new THREE.WebGLRenderTarget(Math.round(W * K), Math.round(H * K), { samples: 4, type: THREE.HalfFloatType });
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, 0.03, 200);
const post = new THREE.ShaderMaterial({
  uniforms: { tex: { value: rt.texture }, modo: { value: 0 }, umbral: { value: 0.5 }, expo: { value: 1 }, negro: { value: 0 }, flash: { value: 0 }, sat: { value: 1.25 }, tinte: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tex; uniform float modo, umbral, expo, negro, flash, sat; uniform vec3 tinte; varying vec2 vU;
  vec3 srgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  void main(){
    vec3 c = srgb(texture2D(tex, vU).rgb * expo * tinte);
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    if (modo > 0.5) {
      // (blanco y negro quemado, como el video: un umbral duro —con medio píxel de borde para que no serruche—)
      float px = fwidth(l) * 0.75 + 0.002; c = vec3(smoothstep(umbral - px, umbral + px, l));
    } else {
      // (colores fuertes y limpios —2.5D—: más saturación, curva en S y lo oscuro apenas verdoso como los tubos del pasillo;
      // sin grano ni trama: sólo color)
      c = clamp(mix(vec3(l), c, sat), 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.45);
      c *= mix(vec3(0.93, 1.03, 0.97), vec3(1.0), smoothstep(0.0, 0.6, l));
      vec2 q = vU - 0.5; c *= 1.0 - dot(q, q) * 0.45;
    }
    c = mix(c, vec3(1.0), flash); c *= 1.0 - negro;
    gl_FragColor = vec4(c, 1.0);
  }` });
const postEsc = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postEsc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

// la salida (con las letras de la propaganda encima)
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const gO = out.getContext('2d');

// ---------- materiales: dibujo (tres escalones de luz) ----------
const escalones = (() => { const d = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: escalones, ...o });
function texCanvas(w, h, f, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- el pasillo (a lo largo de −z; ancho 2,6 m, alto 2,8 m) ----------
const LARGO = [8, -42], AN = 1.3, ALTO = 2.8;
function pasillo() {
  const g = new THREE.Group(); esc.add(g);
  const largo = LARGO[0] - LARGO[1], zc = (LARGO[0] + LARGO[1]) / 2;
  // (el piso: baldosas verdosas de 30 cm con la junta oscura)
  const piso = texCanvas(512, 512, (c, w) => { const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = hsh(i, j) * 0.06; c.fillStyle = `hsl(140,${12 + k * 40}%,${(i + j) % 2 ? 44 + k * 20 : 48 + k * 20}%)`; c.fillRect(i * s, j * s, s, s); }
    c.strokeStyle = '#33443a'; c.lineWidth = 5; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * s, 0); c.lineTo(i * s, w); c.stroke(); c.beginPath(); c.moveTo(0, i * s); c.lineTo(w, i * s); c.stroke(); } }, [AN * 2 / 1.2, largo / 1.2]);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(AN * 2, largo), toon({ map: piso })); p.rotation.x = -Math.PI / 2; p.position.z = zc; g.add(p);
  // (la pared derecha: bloques de cemento pintados de blanco)
  const bloques = texCanvas(512, 512, (c, w, h) => { c.fillStyle = '#b8bbb2'; c.fillRect(0, 0, w, h); const bw = w / 2, bh = h / 4;
    for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const x = k * bw + (r % 2) * bw / 2, v = hsh(r, k) * 6; c.fillStyle = `hsl(75,8%,${88 + v}%)`; c.fillRect(x + 4, r * bh + 4, bw - 8, bh - 8); } }, [largo / 0.8, ALTO / 0.4]);
  const pd = new THREE.Mesh(new THREE.PlaneGeometry(largo, ALTO), toon({ map: bloques })); pd.rotation.y = -Math.PI / 2; pd.position.set(AN, ALTO / 2, zc); g.add(pd);
  // (la pared izquierda: lisa, crema, con zócalo; las puertas van encima)
  const pi = new THREE.Mesh(new THREE.PlaneGeometry(largo, ALTO), toon({ color: '#d9d3c0' })); pi.rotation.y = Math.PI / 2; pi.position.set(-AN, ALTO / 2, zc); g.add(pi);
  const zoc = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, largo), toon({ color: '#5b6b60' })); zoc.position.set(-AN + 0.02, 0.06, zc); g.add(zoc);
  const zoc2 = zoc.clone(); zoc2.position.x = AN - 0.02; g.add(zoc2);
  // (el techo con los tubos)
  const te = new THREE.Mesh(new THREE.PlaneGeometry(AN * 2, largo), toon({ color: '#c8cbc3' })); te.rotation.x = Math.PI / 2; te.position.set(0, ALTO, zc); g.add(te);
  const tubo = new THREE.MeshBasicMaterial({ color: '#fffdf0' }), marco = toon({ color: '#9aa09a' });
  for (let z = LARGO[0] - 1; z > LARGO[1]; z -= 2.6) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 1.26), marco); m.position.set(0, ALTO - 0.03, z); g.add(m);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 1.14), tubo); l.position.set(0, ALTO - 0.06, z); g.add(l); }
  // (las puertas de la izquierda: marco de metal oscuro, vidrio a la noche —azul negro con un reflejo—)
  const metal = toon({ color: '#3b4247' }), vidrio = new THREE.MeshBasicMaterial({ map: texCanvas(256, 512, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#16202a'); gr.addColorStop(0.55, '#0a0f15'); gr.addColorStop(1, '#141c24'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(190,220,255,0.12)'; c.beginPath(); c.moveTo(w * 0.15, 0); c.lineTo(w * 0.42, 0); c.lineTo(w * 0.05, h); c.lineTo(0, h); c.lineTo(0, h * 0.8); c.fill();
    c.fillStyle = '#e8d27a'; for (let i = 0; i < 5; i++) c.fillRect(w * (0.55 + hsh(i, 2) * 0.35), h * (0.35 + hsh(i, 5) * 0.2), 5, 5); }) });
  const puertas = [-2.5, -8, -14.6, -21, -27.5, -34];
  for (const z of puertas) { const d = new THREE.Group(); d.position.set(-AN + 0.01, 0, z); g.add(d); const ancho = z === -14.6 ? 1.5 : 1.0;
    const v = new THREE.Mesh(new THREE.PlaneGeometry(ancho, 2.15), vidrio); v.rotation.y = Math.PI / 2; v.position.set(0.005, 1.1, 0); d.add(v);
    for (const [x, y, w2, h2] of [[0, 2.2, ancho + 0.14, 0.1], [0, 0.03, ancho + 0.14, 0.06], [ancho / 2 + 0.04, 1.1, 0.08, 2.2], [-ancho / 2 - 0.04, 1.1, 0.08, 2.2], [0, 1.1, 0.05, 2.15]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, h2, w2), metal); m.position.set(0.035, y, x); d.add(m); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, ancho * 0.8), toon({ color: '#8e979c' })); bar.position.set(0.08, 1.05, 0); d.add(bar); }
  // (la puerta del costado derecho por donde se va Vick: un hueco oscuro con marco)
  const hueco = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.2), new THREE.MeshBasicMaterial({ color: '#07080a' })); hueco.rotation.y = -Math.PI / 2; hueco.position.set(AN - 0.01, 1.1, -5.6); g.add(hueco);
  for (const [z, y, w2, h2] of [[-5.6, 2.24, 1.14, 0.08], [-5.05, 1.12, 0.07, 2.24], [-6.15, 1.12, 0.07, 2.24]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, h2, w2), metal); m.position.set(AN - 0.03, y, z); g.add(m); }
  // (las puntas: atrás una pared con el cartel verde de salida; adelante, otra)
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(AN * 2, ALTO), toon({ color: '#cfd3c8' })); fondo.position.set(0, ALTO / 2, LARGO[1]); g.add(fondo);
  const salida = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.18), new THREE.MeshBasicMaterial({ map: texCanvas(256, 112, (c, w, h) => { c.fillStyle = '#19b35a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '800 54px Inter, sans-serif'; c.textAlign = 'center'; c.fillText('EXIT', w / 2, h * 0.68); }) }));
  salida.position.set(0, 2.45, LARGO[1] + 0.02); g.add(salida);
  const frente = fondo.clone(); frente.rotation.y = Math.PI; frente.position.z = LARGO[0]; g.add(frente);
  // (la luz: el cielo y el piso del hemisferio y la de los tubos desde arriba —sin sombras—)
  esc.add(new THREE.HemisphereLight('#f3f6ee', '#5d6e62', 1.6)); const sol = new THREE.DirectionalLight('#fffbe9', 1.5); sol.position.set(0.4, 3, 0.8); esc.add(sol);
  esc.background = new THREE.Color('#0b0c0e');
  return g;
}
const PAS = pasillo();

// ---------- los recortes de papel ----------
// (cada parte: una lámina con su dibujo; el dibujo en metros, con y para arriba y el origen en la articulación)
const PXM = 520, LW = 0.014;
function lamina(w, h, px, py, dib) {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * PXM); c.height = Math.ceil(h * PXM); const g = c.getContext('2d');
  g.setTransform(PXM, 0, 0, -PXM, px * PXM, (h - py) * PXM); g.lineJoin = 'round'; g.lineCap = 'round'; dib(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function trazo(g, col, f, linea = true) { g.beginPath(); f(g); g.fillStyle = col; g.fill(); if (linea) { g.lineWidth = LW; g.strokeStyle = '#121212'; g.stroke(); } }
const capsula = (g, x0, y0, x1, y1, r) => { const a = Math.atan2(y1 - y0, x1 - x0); g.arc(x0, y0, r, a + Math.PI / 2, a - Math.PI / 2); g.arc(x1, y1, r, a - Math.PI / 2, a + Math.PI / 2); g.closePath(); };
const elipse = (g, x, y, rx, ry, rot = 0) => g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);

// los personajes (colores tomados del video)
const PJ = {
  vick: { piel: '#efcdb4', camisa: '#f6f5ef', camisaS: '#d6d6d0', pant: '#141416', zap: '#1c1c1e', pelo: '#1a1411', sombrero: '#1f1f23', corbata: '#0d0d0f', ropa: 'camisa', cabeza: 'galera' },
  bruno: { piel: '#e2b796', camisa: '#efeee6', camisaS: '#cfcdc4', pant: '#1d1d23', zap: '#e9e9e9', pelo: '#2b1d14', gorro: '#e8dcbc', estampa: '#33413f', ropa: 'buzo', cabeza: 'gorro' },
  facu: { piel: '#d9ad8c', camisa: '#2a2a31', camisaS: '#1d1d22', pant: '#1b1b20', zap: '#efefef', pelo: '#1b1512', gorro: '#202024', estampa: '#e14d77', ropa: 'buzo', cabeza: 'gorro' },
};
// torso (desde la cadera: 0 a 0,58 m)
function torso(p, vista) {
  return lamina(0.62, 0.74, 0.31, 0.06, (g) => {
    const buzo = p.ropa === 'buzo', an = buzo ? 0.25 : 0.22;
    trazo(g, p.camisa, (g) => { g.moveTo(-an + 0.02, -0.04); g.lineTo(-an - 0.01, 0.3); g.quadraticCurveTo(-an, 0.52, -0.13, 0.58); g.lineTo(0.13, 0.58); g.quadraticCurveTo(an, 0.52, an + 0.01, 0.3); g.lineTo(an - 0.02, -0.04); g.closePath(); });
    // (el sombreado de dibujo: un costado más oscuro)
    g.save(); g.beginPath(); g.moveTo(an - 0.07, -0.03); g.lineTo(an - 0.04, 0.5); g.lineTo(an, 0.5); g.lineTo(an + 0.005, -0.03); g.closePath(); g.fillStyle = p.camisaS; g.fill(); g.restore();
    if (buzo) {
      if (vista === 'frente') { trazo(g, p.camisaS, (g) => { g.moveTo(-0.12, 0.05); g.lineTo(0.12, 0.05); g.lineTo(0.09, 0.17); g.lineTo(-0.09, 0.17); g.closePath(); });
        // (la estampa: un dragón —Bruno— o letras de banda —Facu—, a trazos gruesos)
        g.strokeStyle = p.estampa; g.lineWidth = 0.02; g.beginPath(); g.moveTo(-0.12, 0.3); g.bezierCurveTo(-0.02, 0.45, 0.05, 0.2, 0.13, 0.38); g.moveTo(-0.08, 0.38); g.bezierCurveTo(0.0, 0.3, 0.04, 0.44, 0.1, 0.3); g.stroke();
        trazo(g, p.camisaS, (g) => { g.moveTo(-0.1, 0.56); g.quadraticCurveTo(0, 0.5, 0.1, 0.56); g.lineTo(0.08, 0.6); g.lineTo(-0.08, 0.6); g.closePath(); });
      } else trazo(g, p.camisaS, (g) => { g.moveTo(-0.14, 0.58); g.quadraticCurveTo(0, 0.38, 0.14, 0.58); g.closePath(); });
    } else if (vista === 'frente') {
      // (la camisa: cuello, botones, el faldón suelto y la corbata finita)
      trazo(g, p.camisa, (g) => { g.moveTo(-0.07, 0.6); g.lineTo(0, 0.52); g.lineTo(-0.02, 0.6); g.closePath(); }); trazo(g, p.camisa, (g) => { g.moveTo(0.07, 0.6); g.lineTo(0, 0.52); g.lineTo(0.02, 0.6); g.closePath(); });
      trazo(g, p.corbata, (g) => { g.moveTo(-0.018, 0.55); g.lineTo(0.018, 0.55); g.lineTo(0.026, 0.12); g.lineTo(0, 0.08); g.lineTo(-0.026, 0.12); g.closePath(); }, false);
      g.strokeStyle = '#b9b9b3'; g.lineWidth = 0.006; g.beginPath(); g.moveTo(-0.17, 0.2); g.quadraticCurveTo(-0.12, 0.3, -0.16, 0.42); g.moveTo(0.16, 0.12); g.quadraticCurveTo(0.12, 0.25, 0.18, 0.36); g.stroke();
    } else { g.strokeStyle = '#c4c4be'; g.lineWidth = 0.007; g.beginPath(); g.moveTo(-0.1, 0.45); g.quadraticCurveTo(0, 0.4, 0.12, 0.47); g.moveTo(0.02, 0.05); g.lineTo(0.0, 0.3); g.stroke(); }
  });
}
// cabeza (desde el cuello)
function cabeza(p, vista, sombra = false) {
  return lamina(0.62, 0.86, 0.31, 0.08, (g) => {
    const galera = p.cabeza === 'galera';
    // (el pelo de atrás —largo y con rulos en Vick—)
    if (galera) trazo(g, p.pelo, (g) => { g.moveTo(-0.15, 0.3); g.bezierCurveTo(-0.26, 0.2, -0.27, 0.02, -0.2, -0.04); g.bezierCurveTo(-0.12, 0.02, -0.06, -0.02, 0, 0.0); g.bezierCurveTo(0.06, -0.02, 0.12, 0.02, 0.2, -0.04); g.bezierCurveTo(0.27, 0.02, 0.26, 0.2, 0.15, 0.3); g.closePath(); });
    else trazo(g, p.pelo, (g) => { elipse(g, 0, 0.17, 0.13, 0.13); });
    if (vista === 'frente') {
      trazo(g, p.piel, (g) => { g.moveTo(-0.022, 0.0); g.lineTo(-0.025, 0.06); g.lineTo(0.025, 0.06); g.lineTo(0.022, 0.0); g.closePath(); });
      trazo(g, sombra ? '#2c2826' : p.piel, (g) => { elipse(g, 0, 0.16, 0.095, 0.12); });
      if (!sombra) {
        g.fillStyle = '#1a1412'; g.beginPath(); elipse(g, -0.035, 0.17, 0.011, 0.014); elipse(g, 0.035, 0.17, 0.011, 0.014); g.fill();
        g.strokeStyle = '#3a2a22'; g.lineWidth = 0.008; g.beginPath(); g.moveTo(-0.055, 0.2); g.lineTo(-0.018, 0.196); g.moveTo(0.055, 0.2); g.lineTo(0.018, 0.196); g.moveTo(-0.022, 0.09); g.quadraticCurveTo(0, 0.083, 0.024, 0.092); g.stroke();
        g.fillStyle = 'rgba(160,90,70,0.25)'; g.beginPath(); elipse(g, 0.0, 0.13, 0.012, 0.02); g.fill();
      }
      // (el flequillo y los rulos a los costados de la cara)
      if (galera) { trazo(g, p.pelo, (g) => { g.moveTo(-0.11, 0.27); g.bezierCurveTo(-0.14, 0.16, -0.12, 0.08, -0.15, 0.02); g.bezierCurveTo(-0.08, 0.05, -0.08, 0.18, -0.03, 0.24); g.lineTo(0.03, 0.24); g.bezierCurveTo(0.08, 0.18, 0.08, 0.05, 0.15, 0.02); g.bezierCurveTo(0.12, 0.08, 0.14, 0.16, 0.11, 0.27); g.closePath(); }); }
      else trazo(g, p.pelo, (g) => { g.moveTo(-0.1, 0.25); g.bezierCurveTo(-0.13, 0.16, -0.11, 0.1, -0.1, 0.06); g.lineTo(-0.08, 0.2); g.lineTo(0.08, 0.2); g.lineTo(0.1, 0.06); g.bezierCurveTo(0.11, 0.1, 0.13, 0.16, 0.1, 0.25); g.closePath(); });
    } else trazo(g, p.pelo, (g) => { elipse(g, 0, 0.16, 0.12, 0.14); });
    // (la galera de Vick o el gorro de lana de los otros)
    if (galera) { trazo(g, p.sombrero, (g) => { elipse(g, 0, 0.27, 0.2, 0.035); }); trazo(g, p.sombrero, (g) => { g.moveTo(-0.115, 0.27); g.lineTo(-0.105, 0.6); g.quadraticCurveTo(0, 0.625, 0.105, 0.6); g.lineTo(0.115, 0.27); g.quadraticCurveTo(0, 0.25, -0.115, 0.27); g.closePath(); });
      g.fillStyle = '#0b0b0d'; g.fillRect(-0.113, 0.28, 0.226, 0.05); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(-0.09, 0.34, 0.03, 0.24); }
    else { trazo(g, p.gorro, (g) => { g.moveTo(-0.13, 0.2); g.bezierCurveTo(-0.14, 0.42, 0.14, 0.42, 0.13, 0.2); g.closePath(); }); trazo(g, p.gorro, (g) => { capsula(g, -0.125, 0.21, 0.125, 0.21, 0.035); });
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 0.006; g.beginPath(); for (let x = -0.1; x <= 0.1; x += 0.025) { g.moveTo(x, 0.19); g.lineTo(x, 0.23); } g.stroke(); }
  });
}
// brazo (del hombro al codo) y antebrazo (del codo a la mano)
const brazo = (p) => lamina(0.2, 0.42, 0.1, 0.36, (g) => { trazo(g, p.camisa, (g) => capsula(g, 0, 0.0, 0, -0.29, p.ropa === 'buzo' ? 0.062 : 0.055)); });
const antebrazo = (p, mano = true) => lamina(0.2, 0.46, 0.1, 0.4, (g) => { trazo(g, p.camisa, (g) => capsula(g, 0, 0.0, 0, -0.27, p.ropa === 'buzo' ? 0.058 : 0.05)); if (mano) trazo(g, p.piel, (g) => elipse(g, 0, -0.33, 0.045, 0.06)); });
const muslo = (p) => lamina(0.26, 0.56, 0.13, 0.5, (g) => { trazo(g, p.pant, (g) => capsula(g, 0, 0.0, 0, -0.44, 0.085)); });
const pierna = (p) => lamina(0.3, 0.6, 0.15, 0.54, (g) => { trazo(g, p.pant, (g) => capsula(g, 0, 0.0, 0, -0.42, 0.075)); trazo(g, p.zap, (g) => { elipse(g, 0.01, -0.46, 0.07, 0.04); }); });

function muneco(nombre) {
  const p = PJ[nombre], mat = (t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  const tex = { frente: { torso: torso(p, 'frente'), cabeza: cabeza(p, 'frente') }, espalda: { torso: torso(p, 'espalda'), cabeza: cabeza(p, 'espalda') }, sombra: { cabeza: cabeza(p, 'frente', true) } };
  const lam = (t, w, h, px, py, z = 0) => { const geo = new THREE.PlaneGeometry(w, h); geo.translate(w / 2 - px, h / 2 - py, z); return new THREE.Mesh(geo, mat(t)); };
  const g = new THREE.Group(), cad = new THREE.Group(); cad.position.y = 0.93; g.add(cad);
  const pecho = new THREE.Group(); cad.add(pecho);
  const mTorso = lam(tex.frente.torso, 0.62, 0.74, 0.31, 0.06, 0); pecho.add(mTorso);
  const cuello = new THREE.Group(); cuello.position.set(0, 0.56, 0.004); pecho.add(cuello); const mCab = lam(tex.frente.cabeza, 0.62, 0.86, 0.31, 0.08); cuello.add(mCab);
  const tb = brazo(p), ta = antebrazo(p), tm = muslo(p), tp = pierna(p), hom = [], codo = [], mus = [], rod = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); h.position.set(s * (p.ropa === 'buzo' ? 0.215 : 0.195), 0.5, 0.012); pecho.add(h); h.add(lam(tb, 0.2, 0.42, 0.1, 0.36)); hom.push(h);
    const c = new THREE.Group(); c.position.set(0, -0.29, 0.002); h.add(c); c.add(lam(ta, 0.2, 0.46, 0.1, 0.4)); codo.push(c);
    const m = new THREE.Group(); m.position.set(s * 0.095, 0.0, -0.01); cad.add(m); m.add(lam(tm, 0.26, 0.56, 0.13, 0.5)); mus.push(m);
    const r = new THREE.Group(); r.position.set(0, -0.44, 0.001); m.add(r); r.add(lam(tp, 0.3, 0.6, 0.15, 0.54)); rod.push(r);
  }
  esc.add(g);
  const m = { nombre, g, cad, pecho, cuello, hom, codo, mus, rod, vista: 'frente',
    poner(v) { if (v === m.vista) return; m.vista = v; mTorso.material.map = (v === 'espalda' ? tex.espalda : tex.frente).torso; mCab.material.map = (v === 'espalda' ? tex.espalda : v === 'sombra' ? tex.sombra : tex.frente).cabeza; },
    // (todo a cero: parado, los brazos colgando apenas abiertos)
    quieto() { cad.position.y = 0.93; cad.rotation.set(0, 0, 0); pecho.rotation.set(0, 0, 0); cuello.rotation.set(0, 0, 0); g.scale.set(1, 1, 1);
      hom[0].rotation.set(0, 0, -0.07); hom[1].rotation.set(0, 0, 0.07); codo[0].rotation.set(0, 0, 0.05); codo[1].rotation.set(0, 0, -0.05);
      for (const k of [0, 1]) { mus[k].rotation.set(0, 0, 0); rod[k].rotation.set(0, 0, 0); mus[k].scale.set(1, 1, 1); } g.visible = true; },
    // (mirando a la cámara; en la vista de espaldas la lámina igual mira a la cámara, con el dibujo de atrás)
    mirar(c) { g.rotation.y = Math.atan2(c.x - g.position.x, c.z - g.position.z); },
  };
  m.quieto(); return m;
}
const vick = muneco('vick'), bruno = muneco('bruno'), facu = muneco('facu');

// el de buzo verde, agachado contra la puerta (una sola lámina: las rodillas arriba, abrazándolas, la cabeza gacha)
const agachado = (() => {
  const t = lamina(0.9, 0.95, 0.45, 0.0, (g) => {
    const v = '#3f7c57', vs = '#2f6043';
    trazo(g, '#24282f', (g) => { capsula(g, -0.05, 0.08, 0.27, 0.38, 0.08); }); trazo(g, '#24282f', (g) => { capsula(g, 0.27, 0.38, 0.32, 0.06, 0.07); });
    trazo(g, '#e6e6e6', (g) => elipse(g, 0.34, 0.03, 0.08, 0.035));
    trazo(g, v, (g) => { g.moveTo(-0.28, 0.02); g.bezierCurveTo(-0.34, 0.3, -0.25, 0.6, -0.08, 0.64); g.bezierCurveTo(0.06, 0.66, 0.16, 0.56, 0.2, 0.42); g.lineTo(0.05, 0.02); g.closePath(); });
    trazo(g, vs, (g) => { g.moveTo(-0.26, 0.05); g.bezierCurveTo(-0.3, 0.28, -0.24, 0.48, -0.16, 0.56); g.lineTo(-0.12, 0.05); g.closePath(); }, false);
    trazo(g, v, (g) => { capsula(g, -0.06, 0.5, 0.26, 0.44, 0.06); }); trazo(g, '#e2b391', (g) => elipse(g, 0.28, 0.44, 0.045, 0.05));
    trazo(g, '#1a1410', (g) => { elipse(g, 0.07, 0.62, 0.12, 0.11, -0.5); }); trazo(g, vs, (g) => { g.moveTo(-0.05, 0.56); g.bezierCurveTo(-0.08, 0.76, 0.18, 0.78, 0.2, 0.6); g.lineTo(0.12, 0.52); g.closePath(); });
  });
  const geo = new THREE.PlaneGeometry(0.9, 0.95); geo.translate(0, 0.475, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })); esc.add(m); return m;
})();

// ---------- poses ----------
// (caminar visto de frente o de atrás: las piernas se levantan de a una —se acortan—, la cadera se mece, los brazos van y
// vienen, el cuerpo sube y baja dos veces por paso)
function caminar(m, f, k = 1) {
  const s = Math.sin(f), c = Math.cos(f);
  m.cad.position.y = 0.93 + 0.025 * Math.abs(c) * k; m.cad.rotation.z = 0.045 * s * k; m.pecho.rotation.z = -0.07 * s * k;
  for (const i of [0, 1]) { const lev = Math.max(0, (i ? 1 : -1) * s) * k; m.mus[i].scale.y = 1 - 0.14 * lev; m.rod[i].rotation.z = (i ? -1 : 1) * 0.12 * lev; m.mus[i].rotation.z = (i ? 1 : -1) * 0.04 * lev; }
  m.hom[0].rotation.z = -0.07 + 0.16 * s * k; m.hom[1].rotation.z = 0.07 + 0.16 * s * k; m.codo[0].rotation.z = 0.1 * k; m.codo[1].rotation.z = -0.1 * k;
}
// (señalando para abajo al de verde, inclinado hacia él —a la izquierda de la pantalla—)
function senalar(m, k, burla) {
  m.pecho.rotation.z = 0.2 * k + Math.sin(burla * 9) * 0.02; m.cuello.rotation.z = 0.25 * k; m.cad.rotation.z = 0.05 * k;
  m.hom[0].rotation.z = lerp(-0.07, -0.95, k); m.codo[0].rotation.z = lerp(0.05, -0.25, k);
  m.hom[1].rotation.z = 0.15 + Math.sin(burla * 9 + 1) * 0.05; m.codo[1].rotation.z = -0.9 * k;
}
// (brazos cruzados: los antebrazos de costado por delante del pecho)
function cruzados(m) { m.hom[0].rotation.z = 0.28; m.hom[1].rotation.z = -0.28; m.codo[0].rotation.z = 1.62; m.codo[1].rotation.z = -1.52; m.codo[0].position.z = 0.03; m.codo[1].position.z = 0.04; }
function descruzar(m) { m.codo[0].position.z = 0.002; m.codo[1].position.z = 0.002; }
// (manos en los bolsillos: brazos un poco abiertos y los antebrazos hacia adentro)
function bolsillos(m) { m.hom[0].rotation.z = -0.16; m.hom[1].rotation.z = 0.16; m.codo[0].rotation.z = 0.34; m.codo[1].rotation.z = -0.34; }

// ---------- cámara ----------
function mano(t, k = 1) { return new V3(Math.sin(t * 1.7) * 0.012 + Math.sin(t * 4.3) * 0.004, Math.sin(t * 2.3 + 1) * 0.01 + Math.sin(t * 5.1) * 0.003, 0).multiplyScalar(k); }
function camara(pos, mira, fov, t, temblor = 1) { cam.fov = fov; cam.updateProjectionMatrix(); const m = mano(t, temblor); cam.position.copy(pos).add(m); cam.lookAt(mira.clone().add(m.multiplyScalar(0.6))); }

// ---------- la propaganda (los JBuddys de verdad, en dibujo) ----------
const promo = new THREE.Group(); promo.visible = false; esc.add(promo);
const fondoPromo = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float t; varying vec3 vD; void main(){ float a = atan(vD.x, vD.z) * 6.0 + t * 0.8; float r = step(0.5, fract(a / 6.2831 * 6.0)); vec3 c1 = vec3(1.0, 0.36, 0.55), c2 = vec3(1.0, 0.5, 0.66); vec3 c = mix(c1, c2, r); c = mix(c, vec3(0.42, 0.2, 0.95), smoothstep(0.1, 0.9, vD.y)); gl_FragColor = vec4(c * 0.5, 1.0); }' }));
promo.add(fondoPromo);
const piso = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.3, 48), toon({ color: '#ffd84a' })); piso.position.y = -0.15; promo.add(piso);
const BUDDYS = ['steven_2_campera', 'messi_2_argentina_campeon', 'hello_kitty_2_clasica', 'mrbeast_3_2025', 'marshmello_1_clasico'], buddys = [];
async function cargarBuddys() {
  const ld = new GLTFLoader();
  await Promise.all(BUDDYS.map(async (n, i) => {
    try { const gl = await ld.loadAsync('../glb/' + n + '.glb'); const o = gl.scene;
      // (en dibujo: el mismo color de cada material con los tres escalones de luz)
      o.traverse((x) => { if (x.isMesh) { const mm = x.material; x.material = toon({ color: mm.color || new THREE.Color(1, 1, 1), map: mm.map || null }); } });
      const b = new THREE.Box3().setFromObject(o), s = 1.15 / Math.max(0.01, b.max.y - b.min.y); o.scale.setScalar(s); const b2 = new THREE.Box3().setFromObject(o);
      o.position.y -= b2.min.y; o.position.x -= (b2.min.x + b2.max.x) / 2; o.position.z -= (b2.min.z + b2.max.z) / 2;
      const gr = new THREE.Group(); gr.add(o); promo.add(gr); buddys[i] = gr; } catch (e) { /* si un modelo no baja, la propaganda sigue sin él */ }
  }));
}
const luzPromo = new THREE.DirectionalLight('#ffffff', 2.2); luzPromo.position.set(2, 4, 5); promo.add(luzPromo);

// las letras de la propaganda (en el lienzo de salida, encima)
function letra(txt, x, y, tam, fuente, col, borde = '#111', bw = 0, k = 1, rot = 0) {
  gO.save(); gO.translate(x, y); gO.rotate(rot); gO.scale(k, k); gO.font = `${tam}px ${fuente}`; gO.textAlign = 'center'; gO.textBaseline = 'middle';
  if (bw > 0) { gO.lineJoin = 'round'; gO.lineWidth = bw; gO.strokeStyle = borde; gO.strokeText(txt, 0, 0); }
  gO.fillStyle = col; gO.fillText(txt, 0, 0); gO.restore();
}
function pastilla(x, y, w, h, col, a = 1) { gO.save(); gO.globalAlpha = a; gO.fillStyle = col; gO.beginPath(); gO.roundRect(x - w / 2, y - h / 2, w, h, h / 2); gO.fill(); gO.restore(); }

// ---------- el guion ----------
const C = [2.92, 5.38, 5.92, 8.22, 9.09, 10.68, 13.89, 17.06, 18.02];
const PUERTA = new V3(-0.55, 0, -14.6);
function escenaBullying(t, k0) {
  // (Bruno —buzo blanco, gorro crema— y Facu —buzo negro— encima del de verde, agachado contra la puerta de vidrio)
  agachado.visible = true; agachado.position.set(PUERTA.x - 0.32, 0, PUERTA.z + 0.05);
  agachado.scale.set(1, 1 + Math.sin(t * 7) * 0.012, 1);
  bruno.quieto(); facu.quieto(); bruno.poner('frente'); facu.poner('frente'); vick.g.visible = false;
  bruno.g.position.set(PUERTA.x + 0.55, 0, PUERTA.z + 0.55); facu.g.position.set(PUERTA.x + 1.05, 0, PUERTA.z + 0.2);
  senalar(facu, eout(k0), t); senalar(bruno, 0.55 * eout(k0 - 0.1), t + 0.4); bruno.codo[0].rotation.z = 0.2;
  // (se ríen: los hombros saltan)
  facu.cad.position.y = 0.93 - 0.06 * eout(k0) + Math.abs(Math.sin(t * 11)) * 0.012; bruno.cad.position.y = 0.93 + Math.abs(Math.sin(t * 10 + 1)) * 0.01;
}
async function cuadro(t) {
  // reiniciar lo que cambia por toma
  for (const m of [vick, bruno, facu]) { m.quieto(); descruzar(m); m.g.visible = true; } PAS.visible = true;
  agachado.visible = false; promo.visible = false; esc.fog = null;
  const U = post.uniforms; U.modo.value = 0; U.umbral.value = 0.5; U.expo.value = 1; U.negro.value = 0; U.flash.value = 0; U.sat.value = 1.25; U.tinte.value.setRGB(1, 1, 1);
  let letras = null;
  if (t < C[0]) {
    // 1) Vick camina de espaldas por el pasillo; la cámara lo sigue de cerca (travelling)
    const k = t / C[0], z = -0.4 - t * 1.05; vick.poner('espalda'); vick.g.position.set(0.15, 0, z); caminar(vick, t * 6.4);
    bruno.g.visible = facu.g.visible = false;
    camara(new V3(0.3, 1.55, z + 2.35 - 0.1 * suave(k)), new V3(0.1, 1.22, z - 3), 50, t, 1.3); vick.mirar(cam.position);
  } else if (t < C[1]) {
    // 2) el bullying: plano fijo (cámara en mano), que se acerca un poco
    const k = (t - C[0]) / (C[1] - C[0]); escenaBullying(t, (t - C[0]) / 0.6);
    camara(new V3(0.85, 1.22, PUERTA.z + 3.0 - 0.35 * eio(k)), new V3(-0.15, 0.78, PUERTA.z + 0.1), 52, t, 1);
    for (const m of [bruno, facu]) m.mirar(cam.position); agachado.rotation.y = Math.atan2(cam.position.x - agachado.position.x, cam.position.z - agachado.position.z);
  } else if (t < C[3]) {
    // 3) Vick de frente, parado en el pasillo (color) y 4) el mismo en blanco y negro quemado, con las manos en los bolsillos
    const bn = t >= C[2], k = bn ? (t - C[2]) / (C[3] - C[2]) : (t - C[1]) / (C[2] - C[1]);
    bruno.g.visible = facu.g.visible = false; vick.poner(bn ? 'sombra' : 'frente'); vick.g.position.set(0.05, 0, -7.2);
    if (bn) bolsillos(vick); else { vick.hom[0].rotation.z = -0.12; vick.hom[1].rotation.z = 0.12; vick.codo[0].rotation.z = 0.12 * Math.sin(t * 12); }
    vick.cad.position.y = 0.93 + Math.sin(t * 2.2) * 0.004; vick.cuello.rotation.z = bn ? -0.04 : 0.02;
    const d = bn ? lerp(2.35, 1.95, eio(k)) : 2.0;
    camara(new V3(0.02, bn ? 1.28 : 1.36, -7.2 + d), new V3(0.05, bn ? 1.12 : 1.2, -7.2), bn ? 50 : 46, t, bn ? 0.6 : 1); vick.mirar(cam.position);
    if (bn) { U.modo.value = 1; U.umbral.value = 0.47; U.expo.value = 1.35; }
  } else if (t < C[4]) {
    // 5) Bruno de cerca: brazos cruzados, mirando para abajo de costado, sobrador
    const k = (t - C[3]) / (C[4] - C[3]); vick.g.visible = facu.g.visible = false; bruno.poner('frente');
    bruno.g.position.set(PUERTA.x + 0.55, 0, PUERTA.z + 0.55); cruzados(bruno); bruno.cuello.rotation.z = 0.18 + Math.sin(t * 3) * 0.02; bruno.pecho.rotation.z = 0.06;
    camara(new V3(PUERTA.x + 0.78, 1.5, PUERTA.z + 1.85 - 0.1 * k), new V3(PUERTA.x + 0.52, 1.32, PUERTA.z + 0.55), 40, t, 0.8); bruno.mirar(cam.position);
  } else if (t < C[5]) {
    // 6) el bullying otra vez, desde un poco más al costado
    const k = (t - C[4]) / (C[5] - C[4]); escenaBullying(t, 1 + k);
    camara(new V3(0.55, 1.15, PUERTA.z + 2.6 + 0.2 * k), new V3(-0.2, 0.75, PUERTA.z + 0.1), 50, t, 1);
    for (const m of [bruno, facu]) m.mirar(cam.position); agachado.rotation.y = Math.atan2(cam.position.x - agachado.position.x, cam.position.z - agachado.position.z);
  } else if (t < C[6]) {
    // 7) Vick en blanco y negro, bien de cerca: la galera negra, la camisa quemada de blanco y la corbata; a los 11,51 s
    // la cámara pega un salto hacia adelante (como el original)
    const k = (t - C[5]) / (C[6] - C[5]), salto = t >= 11.51 ? 1 : 0;
    bruno.g.visible = facu.g.visible = false; vick.poner('sombra'); vick.g.position.set(0.05, 0, -7.2); bolsillos(vick);
    vick.hom[0].rotation.z = -0.28; vick.hom[1].rotation.z = 0.28; vick.cad.position.y = 0.93 + Math.sin(t * 2) * 0.004;
    const d = lerp(1.25, 1.05, k) - salto * 0.16 - (salto ? 0.18 * (1 - eout((t - 11.51) / 0.12)) : 0);
    camara(new V3(0.04, 1.52, -7.2 + d), new V3(0.05, 1.42, -7.2), 54, t, 0.5); vick.mirar(cam.position);
    U.modo.value = 1; U.umbral.value = 0.42; U.expo.value = 1.55;
  } else if (t < C[7]) {
    // 8) por detrás de los dos: Vick al fondo del pasillo los mira, da media vuelta y se mete por la puerta del costado
    const k = (t - C[6]) / (C[7] - C[6]); escenaBullying(t, 2);
    bruno.poner('espalda'); facu.poner('espalda'); bruno.quieto(); facu.quieto(); bruno.cuello.rotation.z = 0.1; facu.hom[0].rotation.z = -0.4;
    bruno.g.position.set(PUERTA.x + 0.35, 0, PUERTA.z + 0.35); facu.g.position.set(PUERTA.x - 0.1, 0, PUERTA.z + 0.5);
    agachado.visible = false;
    vick.g.visible = true; const vuelta = suave((k - 0.45) / 0.15), sale = cl((k - 0.55) / 0.45);
    vick.poner(vuelta < 0.5 ? 'frente' : 'espalda'); vick.g.position.set(lerp(0.0, 1.1, eio(sale)), 0, -6.6 + 0.9 * suave(k / 0.45) + lerp(0, 0.6, eio(sale)));
    if (k < 0.45) caminar(vick, t * 6.2, 1 - suave(k / 0.45)); else if (sale > 0) caminar(vick, t * 6.2, 1);
    if (sale > 0.85) vick.g.visible = false;
    camara(new V3(0.25, 1.5, PUERTA.z - 2.4), new V3(0.15, 1.12, -6.0), 40, t, 0.9);
    for (const m of [bruno, facu, vick]) m.mirar(cam.position); agachado.rotation.y = Math.atan2(cam.position.x - agachado.position.x, cam.position.z - agachado.position.z);
    U.sat.value = 1.15;
  } else if (t < C[8]) {
    // 9) en la puerta oscura: Vick se toca la galera y se va (y ahí termina la escena)
    const k = (t - C[7]) / (C[8] - C[7]); bruno.g.visible = facu.g.visible = false;
    vick.poner(k < 0.62 ? 'frente' : 'espalda'); vick.g.position.set(0.95 + 0.4 * suave((k - 0.62) / 0.38), 0, -5.6);
    const toque = suave(k / 0.25) * (1 - suave((k - 0.5) / 0.15));
    vick.hom[1].rotation.z = lerp(0.07, 2.75, toque); vick.codo[1].rotation.z = lerp(-0.05, 1.35, toque); vick.cuello.rotation.z = -0.12 * toque; vick.pecho.rotation.z = -0.05 * toque;
    if (k > 0.62) caminar(vick, t * 6, 1);
    camara(new V3(-0.35, 1.45, -3.85), new V3(0.9, 1.3, -5.6), 42, t, 0.7); vick.mirar(cam.position);
    U.expo.value = lerp(1, 0.75, k); U.negro.value = suave((k - 0.82) / 0.18);
  } else {
    // 10) la propaganda: JBuddys, JXMod y el server de Rezona
    const tp = t - C[8]; bruno.g.visible = facu.g.visible = false; PAS.visible = false; agachado.visible = false; promo.visible = true; fondoPromo.material.uniforms.t.value = tp;
    // (los JBuddys en arco: el del medio adelante, los otros de a dos atrás; cada uno entra saltando, de a uno)
    const ORD = [2, 1, 3, 0, 4];
    buddys.forEach((b, i) => { if (!b) return; const j = ORD.indexOf(i), d = i - 2, ent = rebote((tp - 0.25 - j * 0.12) / 0.55);
      b.position.set(d * 0.46, -1.0 * (1 - cl(ent)), -Math.abs(d) * 0.42); b.rotation.y = -d * 0.25 + Math.sin(tp * 1.5 + i) * 0.2; b.scale.setScalar(Math.max(0.001, ent) * (d === 0 ? 1.05 : 0.9)); });
    // (Vick también, adelante a la derecha: el JBuddy nuevo, saludando con la galera)
    const kv = rebote((tp - 2.6) / 0.5); vick.g.visible = tp > 2.6; vick.poner('frente'); vick.g.position.set(0.4, 0, 0.75); vick.g.scale.setScalar(Math.max(0.001, kv) * 0.64);
    const tq = 0.5 - 0.5 * Math.cos(cl((tp - 3.0) / 1.6) * Math.PI * 2); vick.hom[1].rotation.z = lerp(0.07, 2.75, tq); vick.codo[1].rotation.z = lerp(-0.05, 1.35, tq);
    camara(new V3(Math.sin(tp * 0.25) * 0.15, 1.0, 3.6 - tp * 0.05), new V3(0, 0.62, 0), 48, t, 0.3); vick.mirar(cam.position);
    U.sat.value = 1.15; U.flash.value = Math.max(0, 1 - tp / 0.25) * 0.9; U.negro.value = suave((tp - 8.1) / 0.4);
    letras = tp;
  }
  ren.setRenderTarget(rt); ren.render(esc, cam); ren.setRenderTarget(null); ren.render(postEsc, postCam);
  gO.drawImage(ren.domElement, 0, 0, W, H);
  if (letras != null) dibujarPromo(letras);
  return out;
}
function dibujarPromo(tp) {
  const ap = (a, d = 0.35) => cl((tp - a) / d), fade = 1 - suave((tp - 8.1) / 0.4);
  gO.save(); gO.globalAlpha = fade;
  // (arriba: JBUDDYS que cae con rebote; abajo los textos de a uno)
  const k1 = rebote(ap(0.15, 0.5));
  letra('JBUDDYS', W / 2, 300, 210, 'Anton, Impact, sans-serif', '#fff', '#2b0b3d', 34, Math.max(0.01, k1), -0.04);
  if (tp > 1.1) letra('Criá, cuidá y peleá con tu JBuddy', W / 2, 455, 52, 'Lilita, sans-serif', '#ffe66b', '#2b0b3d', 14, eout(ap(1.1)));
  if (tp > 2.6) { pastilla(W / 2, 1290, 640, 104, '#111', 0.85 * eout(ap(2.6))); letra('NUEVO: VICK', W / 2, 1292, 64, 'Anton, Impact, sans-serif', '#fff', '#000', 0, eout(ap(2.6))); }
  if (tp > 3.6) { const k = rebote(ap(3.6, 0.45)); letra('JXMOD', W / 2, 1480, 150, 'Anton, Impact, sans-serif', '#7ee0ff', '#062038', 28, Math.max(0.01, k), 0.03);
    letra('el sandbox del lobby online, en tu celu', W / 2, 1585, 44, 'Lilita, sans-serif', '#fff', '#062038', 12, eout(ap(4.0))); }
  if (tp > 5.4) { const k = eout(ap(5.4, 0.4)); pastilla(W / 2, 1745, 860, 132, '#fff', k); letra('Unite al server de Rezona', W / 2, 1728, 58, 'Anton, Impact, sans-serif', '#1a1030', '#fff', 0, k);
    letra('rezona.ai  ·  discord.gg/jxmod', W / 2, 1788, 34, 'Inter, sans-serif', '#5a3fb0', '#fff', 0, k); }
  gO.restore();
}

// fuentes y modelos antes de avisar que está listo
await Promise.all([document.fonts.load('80px Anton'), document.fonts.load('40px Lilita'), document.fonts.load('30px Inter')].map((p) => p.catch(() => null)));
await cargarBuddys();
window.cuadro = async (t, crudo) => { const c = await cuadro(t); return crudo ? c : c.toDataURL('image/jpeg', 0.9); };
await window.cuadro(0, true);
window.listo = true;
