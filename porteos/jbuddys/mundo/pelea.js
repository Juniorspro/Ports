// pelea.js — las peleas de JBuddys del Mundo: las mismas reglas que en JXMod (jbpelea.rs: dos ataques livianos, el
// fuerte que descansa un turno y la ulti que se carga con 3 ataques; el daño de la fase ±15 %, 12 % de crítico, el nivel
// y las habilidades pesan; curar, escudo) y los mismos mensajes por la red (jbpm un ataque, jbpx rendirse), pero con más
// destellos: partículas en la GPU (brillos, estrellitas, aros, esquirlas), destellos anamórficos, haces, cortes, ondas,
// cuadros de impacto en blanco y negro, pausa del golpe y temblor. Cada JBuddy tiene su ULTI con su DOMINIO según su lore:
// el mundo se cambia por el suyo (fondo pintado con Rezona Lab, piso, partículas, colores y un impacto propio); el de
// El Traidor quiebra la pantalla como un vidrio y atrás aparece Júpiter.
import * as THREE from 'three';

const V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const eout = (t) => 1 - Math.pow(1 - cl(t), 3), eio = (t) => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const BASE = new URL('./', import.meta.url).href;
export const VIDA = 100;
const T_INTRO = 2.6, T_TURNO = 20, ESC_JB = 1.5, LEJOS_JB = 1.9, LEJOS_ENT = 4.3;
export const danoBase = (i, f) => [10, 11, 18, 34][Math.min(3, i)] * (1 + 0.1 * Math.min(2, f));
const VICK = [['Gorrazo', 'Golpe', '#ffd36b', '#ffffff', 'Nada'], ['Destello mítico', 'Rayo', '#b46bff', '#ffffff', 'Nada'], ['Lluvia de estrellas', 'Lluvia', '#ffd36b', '#b46bff', 'Estrella'], ['El gorro mítico', 'Dominio', '#ffd36b', '#b46bff', 'Nada']];
export function movsDe(D, id, f) { const m = D && D.movs[id]; const l = m ? (m[String(cl(f | 0, 0, 2))] || m['0']) : VICK; return l.map(([n, v, c, c2, p]) => ({ n, v, c, c2, p })); }
const VERBO = { Golpe: 'Golpe', Proyectil: 'Disparo', Rayo: 'Rayo', Corte: 'Corte', Lluvia: 'Lluvia', Onda: 'Onda', Escudo: 'Escudo', Invocar: 'Invocar', Vortice: 'Vórtice', Explosion: 'Explosión', Curar: 'Curar', Grito: 'Grito', Portal: 'Portal', Dominio: 'Dominio' };

// los dominios (uno por JBuddy, según su lore): título, colores, partícula (celda del atlas), piso, impacto y entrada
// part: 0 brillo, 1 estrellita, 2 aro, 3 corazón, 4 nota, 5 cuadrado, 6 esquirla, 7 billete · piso: 0 grilla, 1 cristal, 2 ondas, 3 cuadros, 4 cancha
export const DOMINIOS = {
  morty: { t: 'Dimensión de los portales', pal: ['#7dff6a', '#b06bff', '#06140b'], part: 1, piso: 0, imp: 'anillo', ent: 'esfera' },
  rick: { t: 'Laboratorio infinito', pal: ['#5cff8a', '#7a4dff', '#05051a'], part: 2, piso: 0, imp: 'anillo', ent: 'esfera' },
  steven: { t: 'Templo de cristal', pal: ['#ff8fc8', '#ffd36b', '#2a0a22'], part: 6, piso: 1, imp: 'estrella', ent: 'esfera' },
  hello_kitty: { t: 'Reino de los moños', pal: ['#ff5c8a', '#ffffff', '#ffd0e0'], part: 3, piso: 2, imp: 'corazon', ent: 'esfera' },
  cinnamoroll: { t: 'Cielo de algodón', pal: ['#8fd0ff', '#ffffff', '#d8efff'], part: 0, piso: 2, imp: 'anillo', ent: 'esfera' },
  marshmello: { t: 'Escenario infinito', pal: ['#2ef0ff', '#ff3df0', '#06001a'], part: 4, piso: 0, imp: 'estrella', ent: 'esfera' },
  my_melody: { t: 'Jardín de frutillas', pal: ['#ff6f9f', '#ffe0ec', '#ff3a5a'], part: 3, piso: 2, imp: 'corazon', ent: 'esfera' },
  messi: { t: 'La final', pal: ['#6fc3ff', '#ffffff', '#ffd24a'], part: 5, piso: 4, imp: 'estrella', ent: 'esfera' },
  mrbeast: { t: 'El desafío final', pal: ['#36c8ff', '#7dff7a', '#04162a'], part: 7, piso: 0, imp: 'cuadrado', ent: 'esfera' },
  mr_bean: { t: 'Comedia en gris', pal: ['#e0c9a0', '#8a7560', '#2b2420'], part: 1, piso: 3, imp: 'estrella', ent: 'esfera' },
  tung_tung_sahur: { t: 'La noche del sahur', pal: ['#ffb14a', '#6a6aff', '#0e0822'], part: 0, piso: 2, imp: 'anillo', ent: 'esfera' },
  keys: { t: 'Mil cerraduras', pal: ['#ffd54a', '#a06bff', '#140826'], part: 1, piso: 1, imp: 'estrella', ent: 'esfera' },
  pusheen: { t: 'Galaxia gatuna', pal: ['#ffc0d8', '#c9c0ff', '#221c38'], part: 1, piso: 2, imp: 'corazon', ent: 'esfera' },
  gato_oiia: { t: 'El giro eterno', pal: ['#ff4d6d', '#4dffa0', '#4d6bff'], part: 1, piso: 2, imp: 'anillo', ent: 'glitch' },
  steve_minecraft: { t: 'Mundo de bloques', pal: ['#6bd44a', '#ffb02e', '#3aa8ff'], part: 5, piso: 3, imp: 'cuadrado', ent: 'esfera' },
  no_signal: { t: 'Sin señal', pal: ['#00f0ff', '#ff00c8', '#0a0a0a'], part: 5, piso: 0, imp: 'glitch', ent: 'glitch' },
  astronauta_pelado: { t: 'Órbita de Ío', pal: ['#ffd23a', '#ff8a2a', '#120c04'], part: 0, piso: 1, imp: 'anillo', ent: 'esfera' },
  astronauta_serio: { t: 'Traición en Júpiter', pal: ['#ff5a2a', '#ffb36b', '#100303'], part: 6, piso: 1, imp: 'quiebre', ent: 'quiebre' },
  astronauta_colorado: { t: 'Nebulosa carmesí', pal: ['#ff3b3b', '#ff9a6b', '#160404'], part: 0, piso: 2, imp: 'anillo', ent: 'esfera' },
  astronauta_lentes: { t: 'Estación holograma', pal: ['#2ef0ff', '#4d7bff', '#020816'], part: 5, piso: 0, imp: 'cuadrado', ent: 'esfera' },
  astronauta_sonriente: { t: 'Velocidad del rayo', pal: ['#ffe83a', '#ffffff', '#141000'], part: 1, piso: 0, imp: 'estrella', ent: 'esfera' },
  vick: { t: 'El gorro mítico', pal: ['#ffd36b', '#b46bff', '#100820'], part: 1, piso: 2, imp: 'estrella', ent: 'esfera' },
};
const domDe = (id) => DOMINIOS[id] || DOMINIOS.vick;
// (los fondos pintados se cargan una vez y se guardan; en la pelea se piden apenas empieza, así ya están en la ulti)
const TEXS = {};
export function texDom(id) { const k = DOMINIOS[id] ? id : 'vick'; if (!TEXS[k]) { TEXS[k] = new THREE.TextureLoader().load(BASE + 'dom/' + k + '.webp'); TEXS[k].colorSpace = THREE.SRGBColorSpace; TEXS[k].wrapS = THREE.MirroredRepeatWrapping; } return TEXS[k]; }
export const precargarDominios = (ids) => Promise.all(ids.map((id) => new Promise((ok) => { const k = DOMINIOS[id] ? id : 'vick'; if (TEXS[k] && TEXS[k].image) return ok(); TEXS[k] = new THREE.TextureLoader().load(BASE + 'dom/' + k + '.webp', () => ok(), undefined, () => ok()); TEXS[k].colorSpace = THREE.SRGBColorSpace; TEXS[k].wrapS = THREE.MirroredRepeatWrapping; })));

// ---------- el atlas de las partículas (8 dibujos hechos con código) ----------
function atlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const celda = (i, f) => { g.save(); g.translate((i % 4) * 128 + 64, ((i / 4) | 0) * 128 + 64); f(); g.restore(); };
  const brillo = (r, a = 1) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.35, `rgba(255,255,255,${a * 0.45})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-64, -64, 128, 128); };
  celda(0, () => brillo(62));
  celda(1, () => { brillo(40, 0.7); g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 9 : 60; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
  celda(2, () => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.shadowColor = '#fff'; g.shadowBlur = 14; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke(); });
  celda(3, () => { brillo(50, 0.5); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 38); g.bezierCurveTo(-58, -2, -30, -52, 0, -20); g.bezierCurveTo(30, -52, 58, -2, 0, 38); g.fill(); });
  celda(4, () => { brillo(44, 0.45); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-12, 26, 18, 13, -0.4, 0, 7); g.fill(); g.fillRect(2, -40, 8, 66); g.beginPath(); g.moveTo(10, -40); g.quadraticCurveTo(40, -30, 34, -6); g.quadraticCurveTo(30, -22, 10, -24); g.fill(); });
  celda(5, () => { brillo(48, 0.4); g.fillStyle = '#fff'; g.fillRect(-30, -30, 60, 60); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-30, 14, 60, 16); });
  celda(6, () => { brillo(40, 0.5); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-8, -56); g.lineTo(26, 30); g.lineTo(-22, 44); g.closePath(); g.fill(); });
  celda(7, () => { g.fillStyle = '#fff'; g.fillRect(-50, -26, 100, 52); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.fillRect(-44, -20, 10, 40); g.fillRect(34, -20, 10, 40); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- partículas en la GPU (un solo dibujo para todas) ----------
export class Chispas {
  constructor(esc3, N = 900) {
    this.N = N; this.i = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.tam = new Float32Array(N); this.cel = new Float32Array(N); this.giro = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('tam', new THREE.BufferAttribute(this.tam, 1)); g.setAttribute('cel', new THREE.BufferAttribute(this.cel, 1)); g.setAttribute('giro', new THREE.BufferAttribute(this.giro, 1));
    this.v = new Float32Array(N * 3); this.vida = new Float32Array(N); this.dur = new Float32Array(N).fill(1); this.grav = new Float32Array(N); this.fr = new Float32Array(N);
    this.t0 = new Float32Array(N); this.t1 = new Float32Array(N); this.a0 = new Float32Array(N); this.vg = new Float32Array(N); this.c0 = new Float32Array(N * 3);
    this.vida.fill(9);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { atlas: { value: atlas() }, k: { value: 400 } },
      vertexShader: `attribute vec4 color; attribute float tam, cel, giro; uniform float k; varying vec4 vC; varying float vCel, vGiro;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(tam * k / max(0.1, -mv.z), 420.0); vC = color; vCel = cel; vGiro = giro; }`,
      fragmentShader: `uniform sampler2D atlas; varying vec4 vC; varying float vCel, vGiro;
        void main(){ vec2 p = gl_PointCoord - 0.5; float c = cos(vGiro), s = sin(vGiro); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5;
          if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
          float cx = mod(vCel, 4.0), cy = floor(vCel / 4.0); vec4 t = texture2D(atlas, vec2((cx + p.x) / 4.0, 1.0 - (cy + p.y) / 2.0));
          gl_FragColor = vec4(vC.rgb * t.rgb, t.a * vC.a);
          #include <colorspace_fragment>
        }` });
    this.obj = new THREE.Points(g, this.mat); this.obj.frustumCulled = false; this.obj.renderOrder = 5; esc3.add(this.obj);
  }
  soltar(p, v, color, { a = 1, tam = 0.3, tam1 = null, dur = 1, grav = 0, fr = 0, cel = 0, giro = Math.random() * 6.28, vg = 0 } = {}) {
    const i = this.i++ % this.N, c = color.isColor ? color : new THREE.Color(color);
    this.pos.set([p.x, p.y, p.z], i * 3); this.v.set([v.x, v.y, v.z], i * 3); this.c0.set([c.r, c.g, c.b], i * 3);
    this.vida[i] = 0; this.dur[i] = dur; this.grav[i] = grav; this.fr[i] = fr; this.t0[i] = tam; this.t1[i] = tam1 ?? tam; this.a0[i] = a; this.cel[i] = cel; this.giro[i] = giro; this.vg[i] = vg;
  }
  paso(dt, ren, cam) {
    const N = this.N;
    for (let i = 0; i < N; i++) {
      if (this.vida[i] >= this.dur[i]) { if (this.col[i * 4 + 3] !== 0) { this.col[i * 4 + 3] = 0; this.tam[i] = 0; } continue; }
      this.vida[i] += dt; const k = this.vida[i] / this.dur[i], f = Math.max(0, 1 - this.fr[i] * dt);
      this.v[i * 3] *= f; this.v[i * 3 + 1] = this.v[i * 3 + 1] * f - this.grav[i] * dt; this.v[i * 3 + 2] *= f;
      this.pos[i * 3] += this.v[i * 3] * dt; this.pos[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      this.tam[i] = lerp(this.t0[i], this.t1[i], k); this.giro[i] += this.vg[i] * dt;
      const al = this.a0[i] * (k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88);
      this.col[i * 4] = this.c0[i * 3]; this.col[i * 4 + 1] = this.c0[i * 3 + 1]; this.col[i * 4 + 2] = this.c0[i * 3 + 2]; this.col[i * 4 + 3] = Math.max(0, al);
    }
    const g = this.obj.geometry; for (const n of ['position', 'color', 'tam', 'giro', 'cel']) g.attributes[n].needsUpdate = true;
    const h = ren.domElement.height; this.mat.uniforms.k.value = cam.projectionMatrix.elements[5] * h * 0.5;
  }
  limpiar() { this.vida.fill(9); }
}

// ---------- texturas y materiales de los efectos ----------
function texBrillo() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
const sumar = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...extra });

// ---------- los objetos de los ataques (hechos con código) ----------
function forma(nombre, c1, c2) {
  const m1 = new THREE.MeshStandardMaterial({ color: c1, roughness: 0.4, emissive: c1, emissiveIntensity: 0.35 }), m2 = new THREE.MeshStandardMaterial({ color: c2, roughness: 0.4, emissive: c2, emissiveIntensity: 0.2 });
  const g = new THREE.Group(); const ex = (sh, d = 0.18) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).center();
  const estrella = () => { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, r = k % 2 ? 0.22 : 0.5; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; };
  const corazon = () => { const s = new THREE.Shape(); s.moveTo(0, -0.42); s.bezierCurveTo(-0.62, 0, -0.34, 0.55, 0, 0.22); s.bezierCurveTo(0.34, 0.55, 0.62, 0, 0, -0.42); return s; };
  switch (nombre) {
    case 'Estrella': g.add(new THREE.Mesh(ex(estrella()), m1)); break;
    case 'Corazon': g.add(new THREE.Mesh(ex(corazon()), m1)); break;
    case 'Balon': { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, flatShading: true })); g.add(b); break; }
    case 'Billete': { for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.34), new THREE.MeshStandardMaterial({ color: '#5cc96b', emissive: '#2a7a34', emissiveIntensity: 0.3 })); b.position.y = k * 0.05; b.rotation.y = k * 0.3; g.add(b); } break; }
    case 'Tnt': { for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.6, 12), new THREE.MeshStandardMaterial({ color: '#e8332e' })); b.position.x = (k - 1) * 0.23; g.add(b); } break; }
    case 'Escudo': { const s = new THREE.Shape(); s.moveTo(0, 0.5); s.quadraticCurveTo(0.45, 0.45, 0.42, 0.1); s.quadraticCurveTo(0.35, -0.35, 0, -0.55); s.quadraticCurveTo(-0.35, -0.35, -0.42, 0.1); s.quadraticCurveTo(-0.45, 0.45, 0, 0.5); g.add(new THREE.Mesh(ex(s, 0.1), m1)); break; }
    case 'Nota': { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), m1); b.scale.set(1.3, 1, 1); b.position.set(-0.12, -0.3, 0); const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), m1); p.position.set(0.05, 0, 0); g.add(b, p); break; }
    case 'Cubo': g.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), m1)); break;
    case 'Meteoro': { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: '#7a5a44', emissive: c1, emissiveIntensity: 0.5, flatShading: true })); g.add(b); break; }
    case 'Nube': for (const [x, y, r] of [[0, 0, 0.32], [0.3, -0.05, 0.24], [-0.3, -0.05, 0.24], [0.12, 0.16, 0.22]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: c1, emissiveIntensity: 0.15 })); b.position.set(x, y, 0); g.add(b); } break;
    case 'Pastel': case 'Dona': case 'Galleta': { const b = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.15, 12, 24), new THREE.MeshStandardMaterial({ color: '#e3a35c' })); const gl = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.1, 10, 24), m1); gl.position.z = 0.06; g.add(b, gl); break; }
    default: { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 2), sumar(c1, { opacity: 0.95 })); g.add(b); const n = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 2), sumar('#ffffff')); g.add(n); }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- la pelea ----------
// el dominio de un JBuddy (cielo pintado y piso), armado en `c` (se usa en la ulti y en la galería del render)
export function escenaDominio(id, c = new V3()) {
  const dm = domDe(id), pal = dm.pal.map((x) => new THREE.Color(x));

    const tx = texDom(id);
    const grupo = new THREE.Group();
    const cielo = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { tx: { value: tx }, c0: { value: pal[2] }, c1: { value: pal[0] }, t: { value: 0 }, giro: { value: id === 'gato_oiia' ? 1 : 0 }, u0: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tx; uniform vec3 c0, c1; uniform float t, giro, u0; varying vec3 vD;
        void main(){ float u = atan(vD.x, vD.z) / 3.14159 + u0 + t * (0.006 + giro * 0.05); float v = (vD.y + 0.22) / 0.95;
          vec3 c = texture2D(tx, vec2(u, clamp(v, 0.01, 0.99))).rgb;
          c = mix(c, c0, smoothstep(0.95, 1.25, v)); c = mix(c, c0 * 0.6 + c1 * 0.08, smoothstep(0.05, -0.2, v));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }` }));
    cielo.renderOrder = -1;
    const piso = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
      uniforms: { c0: { value: pal[2] }, c1: { value: pal[0] }, c2: { value: pal[1] }, t: { value: 0 }, tipo: { value: dm.piso } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 c0, c1, c2; uniform float t, tipo; varying vec2 vP;
        void main(){ float r = length(vP), a = 0.0; vec3 c = c0 * 0.9;
          if (tipo < 0.5) { vec2 g = abs(fract(vP * 0.5 - vec2(0.0, t * 0.4)) - 0.5); a = smoothstep(0.47, 0.5, max(g.x, g.y)); c += c1 * a * 0.7 * (1.0 - smoothstep(6.0, 30.0, r)); }
          else if (tipo < 1.5) { vec2 q = vP * 0.7; vec2 h = abs(fract(q + vec2(q.y * 0.5, 0.0)) - 0.5); a = smoothstep(0.42, 0.5, max(h.x, h.y)); c += mix(c1, c2, 0.5 + 0.5 * sin(r * 0.6 - t * 2.0)) * a * 0.55 + c1 * 0.08; }
          else if (tipo < 2.5) { a = 0.5 + 0.5 * sin(r * 2.2 - t * 4.0); c = mix(c0, mix(c1, c2, 0.5), a * 0.55) + c2 * smoothstep(0.92, 1.0, a) * 0.6; }
          else if (tipo < 3.5) { vec2 q = floor(vP * 0.8); a = mod(q.x + q.y, 2.0); c = mix(c1 * 0.75, c2 * 0.8, a); }
          else { a = step(0.5, fract(vP.x * 0.18)); c = mix(vec3(0.16,0.5,0.2), vec3(0.22,0.62,0.26), a) + vec3(1.0) * smoothstep(0.96, 1.0, sin(r * 0.5) * 0.5 + 0.5) * 0.4; }
          float borde = 1.0 - smoothstep(24.0, 40.0, r);
          gl_FragColor = vec4(c, borde);
          #include <colorspace_fragment>
        }` }));
    piso.position.copy(c); piso.position.y += 0.03;
    grupo.add(cielo, piso); cielo.position.copy(c);
    return { grupo, cielo, piso };
}

export class Pelea {
  // o: { D (movs.json), esc3, cam, ren, dom (raíz del HUD), sfx, aviso, red: { publicar(k, d) } | null, rivalId, bot,
  //      yo: { info, jb, ent, nombre }, rival: { info, jb, ent, nombre }, arena: { centro, eje: [x, z] (hacia mí), empiezoYo },
  //      altura(x, z), esconder(lista de objetos que quedan) → restaurar(), animEnt(av, n), alFin(gane) }
  constructor(o) {
    this.o = o; this.esc3 = o.esc3; this.cam = o.cam; this.ren = o.ren; this.t = 0; this.rivalId = o.rivalId;
    this.D = o.D; this.fx = []; this.nums = []; this.cola = null; this.fin = null; this.espera = 0; this.botT = 1.6; this.pausa = 0; this.temblor = 0; this.marco = 0; this.dominio = null;
    const lu = (x, mio) => ({ info: x.info, jb: x.jb, ent: x.ent, nombre: x.nombre, mio, vida: VIDA, ver: VIDA, en: 0, cd: 0, escudo: false, fase: cl(x.info.f | 0, 0, 2),
      movs: movsDe(this.D, x.info.id, x.info.f | 0), dom: domDe(x.info.id), golpe: 0, k0: x.jb ? x.jb.cuerpo.scale.x : 1 });
    this.a = lu(o.yo, true); this.b = lu(o.rival, false);
    this.centro = o.arena.centro.clone(); const e = new V3(o.arena.eje[0], 0, o.arena.eje[1]); if (e.lengthSq() < 1e-6) e.set(0, 0, 1); this.eje = e.normalize();
    this.turno = !!o.arena.empiezoYo; this.tTurno = T_TURNO; texDom(o.yo.info.id); texDom(o.rival.info.id);
    this.chispas = new Chispas(this.esc3); this.tBrillo = texBrillo();
    this.luz = new THREE.PointLight('#ffffff', 0, 14, 2); this.esc3.add(this.luz);
    for (const l of [this.a, this.b]) if (l.jb) { l.jb.cuerpo.scale.setScalar(l.k0 * ESC_JB); }
    this.burbujas = [this.a, this.b].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { c: { value: new THREE.Color('#7fd8ff') }, t: { value: 0 } },
      vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 c; uniform float t; varying vec3 vN, vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(c * (0.25 + 1.6 * f) * (0.85 + 0.15 * sin(t * 4.0)), 0.15 + 0.85 * f); }' }));
      m.visible = false; this.esc3.add(m); return m; });
    this.agenda = []; this.fl = { c: '#ffffff', a: 0 }; this.bandasOn = false; this.bandasK = 0; this.gl = 0; this.tit = null;
    this.ui(); this.colocar(0); this.intro = true; this.titulo('¡A pelear!', `${this.a.info.n} contra ${this.b.info.n}`, '#ffffff', 2.2);
    this.son('nivel');
  }
  // ---------- la interfaz ----------
  ui() {
    const d = document.createElement('div'); d.className = 'pb';
    const carta = (l, c) => `<div class="pb-carta ${c}"><div class="pb-nom"><b>${esc(l.info.n)}</b><span>Nv ${l.info.nv | 0}</span><i class="pb-esc"></i></div><div class="pb-barra"><i></i><u></u></div><div class="pb-fila"><span class="pb-hp"></span><span class="pb-en"><i></i><i></i><i></i></span></div><small>${esc(l.nombre)}</small></div>`;
    d.innerHTML = `${carta(this.b, 'riv')}${carta(this.a, 'yo')}<div class="pb-turno"></div>
      <div class="pb-movs">${this.a.movs.map((m, i) => `<button class="pb-mov ${i === 3 ? 'ulti' : ''}" data-i="${i}" style="--c:${m.c};--c2:${m.c2}"><span class="pb-tipo">${i === 3 ? 'ULTI' : i === 2 ? 'Fuerte' : VERBO[m.v] || m.v}</span><b>${esc(m.n)}</b><small>${i === 3 ? esc(this.a.dom.t) : '≈ ' + Math.round(danoBase(i, this.a.fase)) + ' de daño'}</small>${i === 3 ? '<svg class="pb-carga" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/></svg>' : ''}</button>`).join('')}</div>
      <button class="pb-rendir">Rendirse</button><div class="pb-bandas"><i></i><i></i></div><div class="pb-tit"><b></b><span></span></div><div class="pb-flash"></div><div class="pb-nums"></div><div class="pb-fin"></div>`;
    this.o.dom.appendChild(d); this.d = d;
    d.querySelectorAll('.pb-mov').forEach((b) => b.addEventListener('click', () => this.elegir(+b.dataset.i)));
    d.querySelector('.pb-rendir').addEventListener('click', () => { if (!this.fin) { this.son('boton'); this.rendirse(true); } });
  }
  pintar() {
    const d = this.d;
    for (const [l, c] of [[this.a, '.yo'], [this.b, '.riv']]) {
      const k = cl(l.ver / VIDA), card = d.querySelector('.pb-carta' + c);
      card.querySelector('.pb-barra i').style.transform = `scaleX(${k})`; card.querySelector('.pb-barra u').style.transform = `scaleX(${cl(l.vida / VIDA)})`;
      card.querySelector('.pb-barra i').style.background = k > 0.5 ? 'linear-gradient(90deg,#5ef08a,#b8ff6a)' : k > 0.22 ? 'linear-gradient(90deg,#ffd23a,#ffb02e)' : 'linear-gradient(90deg,#ff4d4d,#ff8a5c)';
      card.querySelector('.pb-hp').textContent = `${Math.ceil(l.ver)} / ${VIDA}`;
      card.querySelectorAll('.pb-en i').forEach((x, j) => x.classList.toggle('on', j < l.en));
      card.querySelector('.pb-esc').classList.toggle('on', l.escudo); card.classList.toggle('activo', !this.fin && !this.g && (this.turno === l.mio));
    }
    const libre = this.turno && !this.g && !this.fin && !this.intro && !this.cola;
    d.querySelector('.pb-movs').classList.toggle('on', libre);
    d.querySelectorAll('.pb-mov').forEach((b, i) => { const no = this.puedo(i); b.classList.toggle('no', !!no); b.title = no || ''; if (i === 3) b.querySelector('.pb-carga circle').style.strokeDashoffset = String(107 * (1 - this.a.en / 3)); b.classList.toggle('lista', i === 3 && this.a.en >= 3); });
    const tu = d.querySelector('.pb-turno');
    tu.textContent = this.fin ? '' : this.intro ? '' : this.g ? '' : this.turno ? `Tu turno · ${Math.ceil(this.tTurno)}` : `Turno de ${this.b.info.n}`;
    tu.classList.toggle('on', !!tu.textContent);
  }
  luego(s, f) { this.agenda.push([this.t + s, f]); }
  titulo(t, sub, color, dur = 1.6, grande = false) { this.tit = { t, sub, color, t0: this.t, dur, grande }; const e = this.d.querySelector('.pb-tit'); e.querySelector('b').textContent = t; e.querySelector('span').textContent = sub; e.style.setProperty('--c', color); e.style.setProperty('--d', dur + 's'); e.querySelector('span').style.display = sub ? '' : 'none'; e.classList.toggle('grande', grande); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => e.classList.remove('on'), dur * 1000); }
  flash(color = '#fff', a = 0.8) { this.fl = { c: color, a }; const f = this.d.querySelector('.pb-flash'); f.style.background = color; f.style.transition = 'none'; f.style.opacity = a; void f.offsetWidth; f.style.transition = 'opacity .35s'; f.style.opacity = 0; }
  bandas(on) { this.bandasOn = on; this.d.querySelector('.pb-bandas').classList.toggle('on', on); }
  numero(p, txt, color, grande = false) { const n = document.createElement('div'); n.className = 'pb-num' + (grande ? ' gr' : ''); n.textContent = txt; n.style.color = color; this.d.querySelector('.pb-nums').appendChild(n); this.nums.push({ el: n, p: p.clone(), t: 0 }); }
  son(n) { try { this.o.sfx && this.o.sfx(n); } catch { /* sin sonido */ } }

  // ---------- las reglas ----------
  puedo(i) { const a = this.a; if (i === 2 && a.cd > 0) return 'El fuerte descansa un turno'; if (i === 3 && a.en < 3) return `La ulti se carga con 3 ataques (${a.en}/3)`; return null; }
  calc(mio, i) {
    const at = mio ? this.a : this.b, de = mio ? this.b : this.a, m = at.movs[i];
    const cr = i < 3 && Math.random() < 0.12; let d = danoBase(i, at.fase) * (0.85 + 0.3 * Math.random()); if (cr) d *= 1.5;
    const nv = (x) => cl(x | 0, 1, 30) - 1;
    d *= (1 + 0.012 * nv(at.info.nv)) * (1 + (at.info.fu || 0) / 400) / ((1 + 0.008 * nv(de.info.nv)) * (1 + (de.info.df || 0) / 400));
    if (m.v === 'Curar') d *= 0.35; else if (m.v === 'Escudo') d *= 0.5; if (de.escudo) d *= 0.5;
    return [Math.max(1, Math.round(d)), cr];
  }
  elegir(i) {
    if (!this.turno || this.g || this.fin || this.intro || this.cola) return;
    const no = this.puedo(i); if (no) { this.o.aviso(no); this.son('no'); return; }
    const [d, cr] = this.calc(true, i); if (this.o.red) this.o.red.publicar('jbpm', { para: this.rivalId, i, d, cr });
    this.son('boton'); this.atacar(true, i, d, cr);
  }
  mensaje(k, d) {
    if (this.fin) return;
    if (k === 'jbpm') { const i = cl(d.i | 0, 0, 3), dd = cl(+d.d || 1, 1, 200); if (this.g) this.cola = [i, dd, !!d.cr]; else { this.turno = false; this.atacar(false, i, dd, !!d.cr); } }
    else if (k === 'jbpx') { this.b.vida = 0; this.terminar(true, `${this.b.nombre} se rindió`); }
  }
  rendirse(yo) { if (this.fin) return; if (yo && this.o.red) this.o.red.publicar('jbpx', { para: this.rivalId }); this.a.vida = 0; this.terminar(false, 'Te rendiste'); }
  atacar(mio, i, d, cr) {
    const at = mio ? this.a : this.b, de = mio ? this.b : this.a, m = at.movs[i];
    const [dur, hit] = i === 3 ? [7.8, 4.5] : i === 2 ? [2.6, 1.3] : [1.9, 0.85];
    const cura = m.v === 'Curar' ? danoBase(i, at.fase) * 0.9 : 0;
    at.en = i === 3 ? 0 : Math.min(3, at.en + 1); at.cd = i === 2 ? 1 : 0;
    this.g = { mio, i, m, at, de, t: 0, dur, hit, d, cr, cura, hecho: false, ulti: i === 3, k: i === 3 ? 3 : i === 2 ? 2 : 1.2, lanzado: false, dom: at.dom, domOn: false, domFuera: false };
    if (i === 3) { this.titulo(m.n, `Ulti de ${at.info.n} · ${at.dom.t}`, at.dom.pal[0], 2.2, true); this.bandas(true); this.son('nivel'); }
    else this.titulo(m.n, at.info.n, m.c, 1.3);
    if (at.jb) this.jbAnim(at.jb, (m.v === 'Golpe' || m.v === 'Corte') ? 'patear' : 'saludar', true);
  }
  terminar(gane, txt) {
    if (this.fin) return; this.fin = { gane, t: 0 }; this.g = null; this.bandas(false); if (this.dominio) this.salirDominio(true);
    const w = gane ? this.a : this.b;
    if (w.jb) { const bs = Object.keys(w.jb.acc).filter((n) => n.startsWith('baile_')); this.jbAnim(w.jb, bs[(Math.random() * bs.length) | 0] || 'saludar'); }
    if (this.a.ent) this.o.animEnt(this.a.ent, gane ? 'victoria' : 'quieto');
    const f = this.d.querySelector('.pb-fin'); f.innerHTML = `<b>${gane ? '¡Ganaste!' : 'Perdiste'}</b><span>${esc(txt || (gane ? `${this.a.info.n} se lució` : `${this.b.info.n} ganó esta vez`))}</span><button>Seguir</button>`;
    f.classList.add('on', gane ? 'gana' : 'pierde'); f.querySelector('button').addEventListener('click', () => this.cerrar());
    this.son(gane ? 'nivel' : 'no');
    if (gane) { const c = this.pj(this.a).add(new V3(0, 1.2, 0)); for (let k = 0; k < 90; k++) { const a = Math.random() * 6.28, s = 2 + Math.random() * 4; this.chispas.soltar(c, new V3(Math.cos(a) * s, 3 + Math.random() * 6, Math.sin(a) * s), ['#ffd23a', '#5ec8ff', '#ff6fb0', '#7dff8a'][k % 4], { cel: [1, 5, 3, 0][k % 4], tam: 0.22, dur: 2.4, grav: 7, fr: 0.6, vg: 4 }); } }
  }
  cerrar() {
    if (this.cerrado) return; this.cerrado = true; if (this.dominio) this.salirDominio(true);
    for (const l of [this.a, this.b]) if (l.jb) l.jb.cuerpo.scale.setScalar(l.k0);
    for (const f of this.fx) { this.esc3.remove(f.obj); } this.fx = [];
    this.esc3.remove(this.chispas.obj, this.luz, ...this.burbujas); this.d.remove();
    this.o.alFin(this.fin ? this.fin.gane : false);
  }

  // ---------- dónde está cada uno ----------
  pj(l) { const s = l.mio ? 1 : -1; const p = this.centro.clone().addScaledVector(this.eje, s * LEJOS_JB); p.y = this.o.altura(p.x, p.z); return p; }
  entP(l) { const s = l.mio ? 1 : -1; const p = this.centro.clone().addScaledVector(this.eje, s * LEJOS_ENT); const r = new V3(-this.eje.z, 0, this.eje.x); p.addScaledVector(r, -s * 1.25); p.y = this.o.altura(p.x, p.z); return p; }
  alto(l) { return (l.jb ? l.jb.alto : 0.8) * ESC_JB; }
  colocar(dt) {
    for (const l of [this.a, this.b]) {
      const s = l.mio ? 1 : -1, yaw = Math.atan2(-this.eje.x * s, -this.eje.z * s);
      if (l.jb) { const p = this.pj(l); l.golpe = Math.max(0, l.golpe - dt * 3);
        p.addScaledVector(this.eje, s * l.golpe * 0.35); l.jb.raiz.position.copy(p); l.jb.raiz.rotation.y = yaw + (l.golpe > 0 ? Math.sin(this.t * 60) * 0.06 * l.golpe : 0);
        l.jb.mixer.update(this.pausa > 0 ? 0 : dt); }
      if (l.ent) { const p = this.entP(l); l.ent.raiz.position.copy(p); l.ent.raiz.rotation.y = yaw; }
    }
    this.burbujas.forEach((m, k) => { const l = k ? this.b : this.a; m.visible = l.escudo && l.vida > 0 && !!l.jb; if (m.visible) { const p = this.pj(l); m.position.copy(p).add(new V3(0, this.alto(l) * 0.5, 0)); m.scale.setScalar(this.alto(l) * 0.75 + 0.05 * Math.sin(this.t * 5)); m.material.uniforms.t.value = this.t; } });
  }
  jbAnim(j, n, vez = false) {
    const a = j.acc[n]; if (!a) return; if (j.clip && j.acc[j.clip] && j.clip !== n) j.acc[j.clip].fadeOut(0.12);
    a.reset(); a.setLoop(vez ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = vez; a.timeScale = vez ? 1.35 : 1; a.fadeIn(0.12).play(); j.clip = n;
    if (vez) { const yo = (j._vez = (j._vez || 0) + 1); this.luego(1.5, () => { if (j._vez === yo && j.clip === n && !this.fin) this.jbAnim(j, j.acc.hablar ? 'hablar' : 'correr'); }); }
  }

  // ---------- cada cuadro ----------
  paso(dt) {
    if (this.cerrado) return;
    this.t += dt;
    for (let k = this.agenda.length - 1; k >= 0; k--) if (this.agenda[k][0] <= this.t) { const f = this.agenda[k][1]; this.agenda.splice(k, 1); try { f(); } catch { /* nada */ } }
    this.fl.a *= Math.exp(-dt * 7); this.bandasK += ((this.bandasOn ? 1 : 0) - this.bandasK) * Math.min(1, dt * 7);
    let dtl = dt; if (this.pausa > 0) { this.pausa -= dt; dtl = 0; }
    if (this.intro && this.t > T_INTRO) { this.intro = false; for (const l of [this.a, this.b]) if (l.jb) this.jbAnim(l.jb, l.jb.acc.hablar ? 'hablar' : 'correr'); }
    if (this.g) this.golpePaso(dtl);
    else if (!this.fin && !this.intro) {
      if (this.cola) { const [i, d, cr] = this.cola; this.cola = null; this.turno = false; this.atacar(false, i, d, cr); }
      else if (this.turno) { this.tTurno -= dt; if (this.tTurno <= 0) this.elegir(this.puedo(1) ? 0 : 1); }
      else if (this.o.bot) { this.botT -= dt; if (this.botT <= 0) { const b = this.b, r = Math.random(); const i = b.en >= 3 ? 3 : b.cd === 0 && r < 0.45 ? 2 : r < 0.72 ? 0 : 1; const [d, cr] = this.calc(false, i); this.atacar(false, i, d, cr); } }
      else { this.espera += dt; if (this.espera > 45) { this.b.vida = 0; this.terminar(true, 'El otro no jugó'); } }
    }
    if (this.fin) { this.fin.t += dt; if (this.fin.t > 12) this.cerrar(); }
    for (const l of [this.a, this.b]) { l.ver += (l.vida - l.ver) * (1 - Math.exp(-3 * dt)); if (Math.abs(l.ver - l.vida) < 0.05) l.ver = l.vida; }
    this.colocar(dtl);
    // efectos
    for (let k = this.fx.length - 1; k >= 0; k--) { const f = this.fx[k]; f.t += dtl; const u = f.t / f.dur; if (u >= 1) { this.esc3.remove(f.obj); f.obj.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); this.fx.splice(k, 1); continue; } f.f(f.obj, u, dtl); }
    this.chispas.paso(dtl, this.ren, this.cam);
    this.luz.intensity *= Math.exp(-dt * 7);
    if (this.dominio) this.dominioPaso(dt);
    if (this.quiebre) this.quiebrePaso(dt);
    this.marco = Math.max(0, this.marco - dt);
    this.gl = Math.max(0, this.gl - dt);
    this.filtro = this.marco > 0 ? ((this.marco * 14 | 0) % 2 ? 'grayscale(1) contrast(6) invert(1)' : 'grayscale(1) contrast(6)') : this.gl > 0 ? `hue-rotate(${(Math.random() * 360) | 0}deg) saturate(3)` : '';
    if (!this.o.render) { const c = this.ren.domElement; c.style.filter = this.filtro; c.style.transform = this.gl > 0 ? `translate(${((Math.random() - 0.5) * 14) | 0}px,${((Math.random() - 0.5) * 6) | 0}px)` : ''; }
    this.temblor = Math.max(0, this.temblor - dt * 3.5);
    this.camara(dt);
    // números
    const w = this.ren.domElement.clientWidth, h = this.ren.domElement.clientHeight, pv = new V3();
    for (let k = this.nums.length - 1; k >= 0; k--) { const n = this.nums[k]; n.t += dt; if (n.t > 1.5) { n.el.remove(); this.nums.splice(k, 1); continue; }
      pv.copy(n.p); pv.y += n.t * 0.6; pv.project(this.cam); const s = n.t < 0.15 ? 0.4 + n.t / 0.15 * 0.9 : 1.3 - Math.min(0.3, (n.t - 0.15) * 1.2);
      n.el.style.transform = `translate(${((pv.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-pv.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-50%) scale(${s.toFixed(3)})`; n.el.style.opacity = n.t > 1.1 ? 1 - (n.t - 1.1) / 0.4 : 1; }
    this.pintar();
  }
  camara(dt) {
    const e = this.eje, r = new V3(-e.z, 0, e.x), c = this.centro.clone(), g = this.g, apa = this.ren.domElement.clientWidth > this.ren.domElement.clientHeight;
    let pos, mira;
    const general = () => { pos = c.clone().addScaledVector(e, apa ? 6.4 : 8.2).addScaledVector(r, apa ? 2.6 : 2.2); pos.y = c.y + (apa ? 2.4 : 3.2); mira = c.clone(); mira.y += 0.8; };
    if (this.intro) { const k = eio(this.t / T_INTRO), a = lerp(-1.3, 0.25, k); pos = c.clone().addScaledVector(e, Math.cos(a) * lerp(5, 7.4, k)).addScaledVector(r, Math.sin(a) * lerp(5, 7.4, k)); pos.y = c.y + lerp(1.2, 2.9, k); mira = c.clone(); mira.y += 0.8; }
    else if (g && g.ulti) {
      const at = this.pj(g.at), de = this.pj(g.de), s = g.at.mio ? 1 : -1, t = g.t;
      if (t < 1.4) { const a = lerp(0.6, 2.2, eio(t / 1.4)) * s; pos = at.clone().addScaledVector(e, Math.cos(a) * -2.4 * s).addScaledVector(r, Math.sin(a) * 2.4); pos.y = at.y + lerp(0.5, 1.3, eio(t / 1.4)); mira = at.clone(); mira.y += this.alto(g.at) * 0.55; }
      else if (t < g.hit - 0.6) { const k = eio((t - 1.4) / (g.hit - 2.0)); pos = c.clone().addScaledVector(r, lerp(6, 4.5, k) * s).addScaledVector(e, lerp(2, -1, k) * s); pos.y = c.y + lerp(0.6, 2.4, k); mira = c.clone(); mira.y += 1.3; }
      else if (t < g.hit + 0.9) { pos = de.clone().addScaledVector(e, 3.2 * s).addScaledVector(r, 1.3 * s); pos.y = de.y + 1.1; mira = de.clone(); mira.y += this.alto(g.de) * 0.5; }
      else general();
    } else if (g) { general(); const de = this.pj(g.de), k = Math.sin(cl(g.t / g.dur) * Math.PI) * 0.35; pos.lerp(de.clone().addScaledVector(e, (g.at.mio ? 1 : -1) * 4).add(new V3(0, 1.6, 0)), k); }
    else if (this.fin) { const w = this.fin.gane ? this.a : this.b, p = this.pj(w), a = this.fin.t * 0.35; pos = p.clone().add(new V3(Math.sin(a) * 3.4, 1.4, Math.cos(a) * 3.4)); mira = p.clone(); mira.y += 0.8; }
    else general();
    if (this.temblor > 0) pos.add(new V3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(this.temblor * 0.08));
    const k = 1 - Math.exp(-dt * (g && g.ulti ? 9 : 5)); if (!this.camP) { this.camP = pos.clone(); this.camM = mira.clone(); }
    this.camP.lerp(pos, k); this.camM.lerp(mira, k); this.cam.position.copy(this.camP); this.cam.lookAt(this.camM);
  }

  // ---------- un ataque: el efecto según el verbo, el golpe y el dominio en la ulti ----------
  golpePaso(dt) {
    const g = this.g; g.t += dt; const at = this.pj(g.at), de = this.pj(g.de), aA = this.alto(g.at), aD = this.alto(g.de);
    const pa = at.clone().add(new V3(0, aA * 0.55, 0)), pd = de.clone().add(new V3(0, aD * 0.5, 0)), m = g.m, c1 = new THREE.Color(m.c), c2 = new THREE.Color(m.c2);
    // (la ulti: carga, el dominio y la salida)
    if (g.ulti) {
      const dm = g.dom;
      if (g.t < 1.4 && Math.random() < 0.8) for (let k = 0; k < 3; k++) { const a = Math.random() * 6.28, r = 0.5 + Math.random() * 0.6; this.chispas.soltar(at.clone().add(new V3(Math.cos(a) * r, 0.1, Math.sin(a) * r)), new V3(0, 2 + Math.random() * 3, 0), k % 2 ? dm.pal[0] : dm.pal[1], { cel: k % 2 ? 0 : 1, tam: 0.25, tam1: 0.05, dur: 0.9, fr: 0.5 }); }
      if (!g.domOn && g.t >= 1.15) { g.domOn = true; this.entrarDominio(g); }
      if (this.dominio && g.t > 1.9 && g.t < g.hit + 0.6 && Math.random() < 0.9) for (let k = 0; k < 3; k++) { const p = this.centro.clone().add(new V3((Math.random() - 0.5) * 18, 9 + Math.random() * 4, (Math.random() - 0.5) * 18)); this.chispas.soltar(p, new V3((Math.random() - 0.5) * 1, -3 - Math.random() * 3, (Math.random() - 0.5) * 1), dm.pal[k % 2], { cel: dm.part, tam: 0.45 + Math.random() * 0.35, dur: 3.2, vg: (Math.random() - 0.5) * 4, a: 0.95 }); }
      if (!g.domFuera && g.t >= g.hit + 1.35) { g.domFuera = true; this.salirDominio(false); }
      if (g.t >= g.dur - 0.9) this.bandas(false);
    }
    const tl = g.ulti ? 2.2 : 0.18, hit = g.hit; // (cuándo sale el ataque y cuándo pega)
    if (!g.lanzado && g.t >= tl) { g.lanzado = true; this.lanzar(g, pa, pd, c1, c2); }
    // (golpe: el JBuddy corre al otro y vuelve)
    if (g.at.jb && (m.v === 'Golpe' || m.v === 'Corte')) { const k = g.t < hit ? eio(cl((g.t - tl) / (hit - tl))) : 1 - eio(cl((g.t - hit) / 0.5)); const s = g.at.mio ? -1 : 1; g.at.jb.raiz.position.addScaledVector(this.eje, s * k * (LEJOS_JB * 2 - 1.1)); }
    if (!g.hecho && g.t >= hit) this.impacto(g, pd, c1, c2);
    if (g.t >= g.dur) {
      this.g = null;
      if (this.a.vida <= 0 || this.b.vida <= 0) { this.terminar(this.b.vida <= 0); return; }
      this.turno = !g.mio; this.tTurno = T_TURNO; this.espera = 0; this.botT = 1.3;
    }
  }
  efecto(obj, dur, f) { this.esc3.add(obj); this.fx.push({ obj, t: 0, dur, f }); }
  destello(p, color, tam = 2, dur = 0.45) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tBrillo, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.copy(p); s.renderOrder = 6;
    const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tBrillo, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); r.position.copy(p); r.renderOrder = 6;
    const gr = new THREE.Group(); gr.add(s, r);
    this.efecto(gr, dur, (o, u) => { const k = eout(u), a = 1 - u; s.scale.setScalar(tam * (0.4 + k)); s.material.opacity = a; r.scale.set(tam * 4.5 * (0.5 + k), tam * 0.22, 1); r.material.opacity = a * 0.9; });
  }
  aro(p, color, r1 = 3, dur = 0.6, vertical = null) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 64), sumar(color)); m.position.copy(p); m.renderOrder = 4;
    if (vertical) m.lookAt(p.clone().add(vertical)); else m.rotation.x = -Math.PI / 2;
    this.efecto(m, dur, (o, u) => { o.scale.setScalar(0.2 + eout(u) * r1); o.material.opacity = 1 - u; });
  }
  estallido(p, c1, c2, n = 30, fuerza = 5, cel = 1) {
    for (let k = 0; k < n; k++) { const v = new V3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(fuerza * (0.4 + Math.random())); this.chispas.soltar(p, v, k % 2 ? c1 : c2, { cel: k % 3 === 0 ? cel : 0, tam: 0.18 + Math.random() * 0.25, tam1: 0.02, dur: 0.6 + Math.random() * 0.6, grav: 4, fr: 2.5, vg: 6 }); }
  }
  lanzar(g, pa, pd, c1, c2) {
    const m = g.m, k = g.k, dir = pd.clone().sub(pa), largo = dir.length(); dir.normalize(); const viaje = g.hit - (g.ulti ? 2.2 : 0.18);
    this.destello(pa, c1, 1.2 * k, 0.4);
    switch (m.v) {
      case 'Rayo': {
        const h = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), sumar(c1)), n = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), sumar('#ffffff'));
        const gr = new THREE.Group(); gr.add(h, n); gr.position.copy(pa).lerp(pd, 0.5); gr.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir); gr.renderOrder = 4;
        this.efecto(gr, viaje + 0.5, (o, u) => { const t = u * (viaje + 0.5), on = cl(t / viaje); o.scale.set(1, largo * on, 1); o.position.copy(pa).addScaledVector(dir, largo * on / 2); const w = 0.12 * k * (1 + 0.25 * Math.sin(t * 50)) * (t > viaje ? 1 - (t - viaje) / 0.5 : 1); h.scale.set(w, 1, w); n.scale.set(w * 0.4, 1, w * 0.4); });
        break; }
      case 'Corte': {
        for (let j = 0; j < (g.ulti ? 4 : 2); j++) { const arc = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 40, 1, 0, 2.6), sumar(j % 2 ? c2 : c1)); const p = pd.clone(); arc.position.copy(p); arc.lookAt(p.clone().add(dir)); arc.rotateZ(j * 1.3 + 0.4);
          this.efecto(arc, viaje + 0.45, (o, u) => { const t = u * (viaje + 0.45); o.visible = t > viaje - 0.12; o.scale.setScalar(k * 0.8 * (0.6 + eout((t - viaje + 0.12) / 0.4))); o.rotateZ(0.15); o.material.opacity = t > viaje ? 1 - (t - viaje) / 0.45 : 1; }); }
        break; }
      case 'Lluvia': {
        for (let j = 0; j < 40 * k; j++) { const d = (Math.random() * 0.8) * viaje, p = pd.clone().add(new V3((Math.random() - 0.5) * 3, 6 + Math.random() * 3, (Math.random() - 0.5) * 3));
          this.luego(d, () => { this.chispas.soltar(p, new V3(0, -9, 0), j % 2 ? c1 : c2, { cel: m.p === 'Estrella' ? 1 : m.p === 'Corazon' ? 3 : m.p === 'Billete' ? 7 : m.p === 'Nota' ? 4 : 0, tam: 0.35, dur: 0.8, vg: 3 }); }); }
        break; }
      case 'Onda': case 'Grito': {
        for (let j = 0; j < 4; j++) this.luego(j * 0.11, () => { if (m.v === 'Onda') this.aro(new V3(pa.x, this.pj(g.at).y + 0.05, pa.z), j % 2 ? c2 : c1, largo + 1.5, viaje); else this.aro(pa.clone(), j % 2 ? c2 : c1, 2.2 * k, viaje, dir); });
        break; }
      case 'Escudo': case 'Curar': {
        const p = this.pj(g.at); for (let j = 0; j < 40; j++) this.chispas.soltar(p.clone().add(new V3((Math.random() - 0.5) * 1.6, Math.random() * 0.4, (Math.random() - 0.5) * 1.6)), new V3(0, 1.5 + Math.random() * 2, 0), m.v === 'Curar' ? (j % 2 ? '#6bff8a' : '#ffffff') : (j % 2 ? '#7fd8ff' : '#ffffff'), { cel: m.v === 'Curar' ? 3 : 1, tam: 0.22, dur: 1.4, fr: 0.5 });
        this.aro(p.clone().add(new V3(0, 0.05, 0)), m.v === 'Curar' ? '#6bff8a' : '#7fd8ff', 2.4, 0.9);
        // (y además un toque al otro)
        this.orbe(pa, pd, c1, viaje, k * 0.6, m.p); break; }
      case 'Vortice': {
        const p0 = pd.clone(); p0.y -= 0.4; for (let j = 0; j < 60 * k; j++) { const d = Math.random() * viaje; this.luego(d, () => { const a = Math.random() * 6.28, r = 1.6; this.chispas.soltar(p0.clone().add(new V3(Math.cos(a) * r, Math.random() * 2.5, Math.sin(a) * r)), new V3(-Math.sin(a) * 6 - Math.cos(a) * 2.5, 0.8, Math.cos(a) * 6 - Math.sin(a) * 2.5), j % 2 ? c1 : c2, { cel: 0, tam: 0.3, dur: 0.6, fr: 1 }); }); }
        break; }
      case 'Portal': {
        const pr = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 10, 48), sumar(c1)); pr.position.copy(pd).add(new V3(0, 1.6, 0)); pr.rotation.x = Math.PI / 2;
        this.efecto(pr, viaje + 0.3, (o, u) => { o.scale.setScalar(eout(u * 1.4) * k * 0.7); o.rotation.z += 0.2; o.material.opacity = u > 0.8 ? (1 - u) * 5 : 1; });
        this.orbe(pd.clone().add(new V3(0, 1.6, 0)), pd, c2, viaje, k * 0.7, m.p, true); break; }
      case 'Invocar': case 'Explosion': case 'Dominio': case 'Proyectil': default:
        if (m.v === 'Golpe' || m.v === 'Corte') break;
        this.orbe(pa, pd, c1, viaje, k * (m.v === 'Invocar' ? 1.1 : 0.7), m.p, m.v === 'Invocar' || m.v === 'Dominio');
    }
  }
  orbe(a, b, c1, viaje, k, prop, desdeArriba = false) {
    const o = forma(prop, c1, '#ffffff'); o.scale.setScalar(Math.max(0.6, k)); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tBrillo, color: c1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.scale.setScalar(1.6 * k); o.add(gl);
    const p0 = desdeArriba ? b.clone().add(new V3(0, 7, 0)) : a.clone();
    this.efecto(o, viaje, (ob, u) => { const k2 = desdeArriba ? u * u : eio(u); ob.position.copy(p0).lerp(b, k2); if (!desdeArriba) ob.position.y += Math.sin(u * Math.PI) * 1.1; ob.rotation.x += 0.12; ob.rotation.y += 0.17;
      if (Math.random() < 0.9) this.chispas.soltar(ob.position, new V3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)), c1, { cel: 0, tam: 0.35 * k, tam1: 0.02, dur: 0.45 }); });
  }
  impacto(g, pd, c1, c2) {
    g.hecho = true; const de = g.de, at = g.at;
    de.vida = Math.max(0, de.vida - g.d); if (de.escudo) de.escudo = false;
    if (g.cura > 0) { at.vida = Math.min(VIDA, at.vida + g.cura); this.numero(this.pj(at).add(new V3(0, this.alto(at) * 0.9, 0)), '+' + Math.round(g.cura), '#6bff8a'); }
    if (g.m.v === 'Escudo') at.escudo = true;
    de.golpe = 1; this.numero(pd.clone().add(new V3(0, 0.4, 0)), String(Math.round(g.d)), g.cr ? '#ffd23a' : '#ffffff', g.ulti || g.cr);
    if (g.cr && !g.ulti) this.titulo('¡Crítico!', '', '#ffd23a', 0.9);
    const piso = this.pj(de); piso.y += 0.06;
    this.luz.position.copy(pd); this.luz.color.set(c1); this.luz.intensity = g.ulti ? 34 : g.i === 2 ? 22 : 14;
    this.destello(pd, c1, g.ulti ? 5 : g.i === 2 ? 3.4 : 2.2, g.ulti ? 0.9 : 0.5); this.destello(pd, '#ffffff', g.ulti ? 2.4 : 1.3, 0.3);
    this.estallido(pd, c1, c2, g.ulti ? 120 : g.i === 2 ? 60 : 32, g.ulti ? 11 : 6, g.ulti ? g.dom.part : 1);
    this.aro(piso, c1, g.ulti ? 9 : 3.2, g.ulti ? 1.1 : 0.55);
    if (g.ulti) {
      const dm = g.dom; this.pausa = 0.26; this.marco = 0.32; this.temblor = 3.4; this.flash(dm.pal[1], 0.6); this.son('nivel');
      // (el impacto propio de cada dominio)
      if (dm.imp === 'estrella' || dm.imp === 'corazon' || dm.imp === 'cuadrado') { const cel = dm.imp === 'estrella' ? 1 : dm.imp === 'corazon' ? 3 : 5; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28; this.chispas.soltar(pd, new V3(Math.cos(a) * 9, Math.sin(a) * 9 * 0.6 + 2, Math.sin(a) * 4), k % 2 ? dm.pal[0] : dm.pal[1], { cel, tam: 1.1, tam1: 0.2, dur: 1.1, fr: 2.2 }); } this.aro(piso, dm.pal[1], 13, 1.4); }
      else if (dm.imp === 'glitch') { this.glitch(0.7); this.aro(piso, dm.pal[0], 12, 1.0); this.aro(piso, dm.pal[1], 9, 0.9); }
      else if (dm.imp === 'quiebre') { this.aro(piso, '#ffffff', 14, 1.2); for (let k = 0; k < 40; k++) this.chispas.soltar(pd, new V3((Math.random() - 0.5) * 16, Math.random() * 10, (Math.random() - 0.5) * 16), k % 2 ? '#ffffff' : dm.pal[0], { cel: 6, tam: 0.7, dur: 1.6, grav: 9, fr: 0.4, vg: 9 }); }
      else { this.aro(piso, dm.pal[1], 12, 1.2); this.aro(pd, dm.pal[0], 6, 0.8, this.cam.position.clone().sub(pd).normalize()); }
    } else if (g.i === 2) { this.pausa = 0.14; this.marco = 0.1; this.temblor = 1.8; this.flash('#ffffff', 0.35); this.son('boton'); }
    else { this.pausa = 0.08; this.temblor = 0.9; this.son('boton'); }
    if (g.at.mio && this.a.ent) this.o.animEnt(this.a.ent, g.ulti ? 'victoria' : 'aplaudir');
  }
  glitch(dur) { this.gl = Math.max(this.gl, dur); }

  // ---------- el dominio ----------
  entrarDominio(g) {
    const dm = g.dom, id = g.at.info.id, c = this.centro.clone(), pal = dm.pal.map((x) => new THREE.Color(x));
    const { grupo, cielo, piso } = escenaDominio(DOMINIOS[id] ? id : 'vick', c);
    { const s = g.at.mio ? 1 : -1, r = new V3(-this.eje.z, 0, this.eje.x).multiplyScalar(-s); cielo.material.uniforms.u0.value = 0.5 - Math.atan2(r.x, r.z) / Math.PI; }

    this.dominio = { grupo, cielo, piso, g, t: 0, on: false, dm };
    if (dm.ent === 'quiebre') { this.empezarQuiebre(() => this.mostrarDominio()); this.son('no'); }
    else if (dm.ent === 'glitch') { this.glitch(0.45); this.luego(0.42, () => this.mostrarDominio()); }
    else {
      // (la esfera que se expande desde el que tira la ulti)
      const esf = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { c: { value: pal[0] }, c2: { value: pal[1] } },
        vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 c, c2; varying vec3 vN, vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.0); gl_FragColor = vec4(mix(c, c2, f) * (0.3 + 2.2 * f), 0.25 + 0.75 * f); }' }));
      esf.position.copy(this.pj(g.at)); const dCam = esf.position.distanceTo(this.cam.position) + 1;
      this.efecto(esf, 0.75, (o, u) => { o.scale.setScalar(0.3 + eout(u) * dCam * 1.15); if (u > 0.6 && !this.dominio.on) this.mostrarDominio(); });
    }
  }
  mostrarDominio() {
    const d = this.dominio; if (!d || d.on) return; d.on = true;
    this.flash(d.dm.pal[1], 0.85);
    const quedan = [d.grupo, this.chispas.obj, this.luz, ...this.burbujas, ...this.fx.map((f) => f.obj)];
    for (const l of [this.a, this.b]) { if (l.jb) quedan.push(l.jb.raiz); if (l.ent) quedan.push(l.ent.raiz); }
    this.esc3.add(d.grupo); d.restaurar = this.o.esconder(quedan); d.fog = this.esc3.fog; this.esc3.fog = null;
  }
  dominioPaso(dt) { const d = this.dominio; d.t += dt; d.cielo.material.uniforms.t.value = d.t; d.piso.material.uniforms.t.value = d.t; d.grupo.children.forEach(() => {}); }
  salirDominio(ya) {
    const d = this.dominio; if (!d) return;
    const fuera = () => { if (!d.on) { this.dominio = null; return; } this.esc3.remove(d.grupo); if (d.restaurar) d.restaurar(); this.esc3.fog = d.fog; this.dominio = null; };
    if (ya) { fuera(); return; }
    if (d.dm.ent === 'quiebre') this.empezarQuiebre(fuera); else { this.flash('#ffffff', 0.9); fuera(); }
  }
  // (el quiebre: la imagen de la pantalla se raja como un vidrio y los pedazos caen; atrás queda lo nuevo)
  empezarQuiebre(alRomper) {
    const r = this.ren, w = r.domElement.width, h = r.domElement.height;
    const rt = new THREE.WebGLRenderTarget(w, h); rt.texture.colorSpace = THREE.SRGBColorSpace;
    r.setRenderTarget(rt); r.render(this.esc3, this.cam); r.setRenderTarget(null);
    const esc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
    const C = w > h ? 9 : 6, F = w > h ? 6 : 10, pts = [];
    for (let j = 0; j <= F; j++) for (let i = 0; i <= C; i++) { const borde = i === 0 || j === 0 || i === C || j === F; pts.push([i / C * 2 - 1 + (borde ? 0 : (Math.random() - 0.5) * 1.4 / C), j / F * 2 - 1 + (borde ? 0 : (Math.random() - 0.5) * 1.4 / F)]); }
    const P = (i, j) => pts[j * (C + 1) + i], mat = new THREE.MeshBasicMaterial({ map: rt.texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }), piezas = [];
    const lineas = []; const tri = (a, b, c) => {
      const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a[0] - cx, a[1] - cy, 0, b[0] - cx, b[1] - cy, 0, c[0] - cx, c[1] - cy, 0]), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([(a[0] + 1) / 2, (a[1] + 1) / 2, (b[0] + 1) / 2, (b[1] + 1) / 2, (c[0] + 1) / 2, (c[1] + 1) / 2]), 2));
      const m = new THREE.Mesh(g, mat.clone()); m.position.set(cx, cy, 0); esc.add(m);
      const d = Math.hypot(cx, cy) + 0.05; piezas.push({ m, v: new V3(cx / d * (0.6 + Math.random()), cy / d * (0.6 + Math.random()) + 0.4, 0), w: (Math.random() - 0.5) * 7, ret: Math.random() * 0.25 });
      lineas.push(a[0], a[1], 0, b[0], b[1], 0, b[0], b[1], 0, c[0], c[1], 0, c[0], c[1], 0, a[0], a[1], 0);
    };
    for (let j = 0; j < F; j++) for (let i = 0; i < C; i++) { if ((i + j) % 2) { tri(P(i, j), P(i + 1, j), P(i + 1, j + 1)); tri(P(i, j), P(i + 1, j + 1), P(i, j + 1)); } else { tri(P(i, j), P(i + 1, j), P(i, j + 1)); tri(P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)); } }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lineas), 3));
    const grietas = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, blending: THREE.AdditiveBlending })); grietas.renderOrder = 2; esc.add(grietas);
    this.quiebre = { esc, cam, piezas, grietas, rt, t: 0, alRomper, roto: false };
    this.temblor = Math.max(this.temblor, 2); this.flash('#ffffff', 0.5);
  }
  quiebrePaso(dt) {
    const q = this.quiebre; q.t += dt;
    if (q.t < 0.45) { q.grietas.material.opacity = q.t / 0.45; for (const p of q.piezas) { p.m.position.x += p.v.x * 0.0015; p.m.position.y += p.v.y * 0.0015; } }
    else { if (!q.roto) { q.roto = true; q.alRomper && q.alRomper(); }
      q.grietas.visible = false; const t = q.t - 0.45;
      for (const p of q.piezas) { const tt = Math.max(0, t - p.ret); p.m.position.x += p.v.x * dt * 1.6; p.m.position.y += (p.v.y - tt * 4.5) * dt * 1.6; p.m.rotation.z += p.w * dt; p.m.rotation.x += p.w * 0.6 * dt; p.m.material.opacity = cl(1 - tt / 1.1); } }
    if (q.t > 1.9) { q.esc.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); q.rt.dispose(); this.quiebre = null; }
  }
  // (lo dibuja mundo.js después de la escena)
  dibujarEncima() { if (!this.quiebre) return; const r = this.ren, a = r.autoClear; r.autoClear = false; r.clearDepth(); r.render(this.quiebre.esc, this.quiebre.cam); r.autoClear = a; }
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const CSS_PELEA = `
#mundo .pb{position:absolute;inset:0;pointer-events:none}
#mundo .pb *{box-sizing:border-box}
#mundo .pb button{pointer-events:auto}
#mundo .pb-carta{position:absolute;width:min(44vw,210px);padding:9px 11px 8px;border-radius:16px;background:rgba(10,24,48,.42);border:1px solid rgba(255,255,255,.22);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 8px 24px rgba(0,0,0,.25);transition:box-shadow .3s,transform .3s}
#mundo .pb-carta.activo{box-shadow:0 0 0 2px rgba(255,255,255,.75),0 8px 26px rgba(120,200,255,.35);transform:translateY(-2px)}
#mundo .pb-carta.riv{top:calc(78px + var(--sa));left:12px}#mundo .pb-carta.yo{top:calc(78px + var(--sa));right:12px}
#mundo .pb-nom{display:flex;align-items:baseline;gap:6px}#mundo .pb-nom b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:62%}#mundo .pb-nom span{font-size:11px;opacity:.8;font-weight:700}
#mundo .pb-esc{width:14px;height:14px;margin-left:auto;border-radius:50% 50% 45% 45%;background:#7fd8ff;box-shadow:0 0 10px #7fd8ff;opacity:0;transition:opacity .3s}#mundo .pb-esc.on{opacity:1}
#mundo .pb-barra{position:relative;height:10px;border-radius:5px;background:rgba(255,255,255,.16);overflow:hidden;margin:6px 0 4px}
#mundo .pb-barra i,#mundo .pb-barra u{position:absolute;inset:0;transform-origin:0 50%;border-radius:5px}#mundo .pb-barra u{background:rgba(255,255,255,.45);z-index:0}#mundo .pb-barra i{z-index:1;transition:background .4s}
#mundo .pb-fila{display:flex;justify-content:space-between;align-items:center;font-size:11px;font-weight:800}
#mundo .pb-en{display:flex;gap:4px}#mundo .pb-en i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.22);transition:.25s}#mundo .pb-en i.on{background:#ffe37a;box-shadow:0 0 8px #ffd23a}
#mundo .pb-carta small{display:block;font-size:10px;opacity:.7;margin-top:2px;font-weight:700}
#mundo .pb-turno{position:absolute;left:50%;top:calc(52px + var(--sa));transform:translate(-50%,-6px);padding:5px 12px;border-radius:12px;background:rgba(10,24,48,.45);font-size:12px;font-weight:800;opacity:0;transition:.25s}#mundo .pb-turno.on{opacity:1;transform:translate(-50%,0)}
#mundo .pb-movs{position:absolute;left:12px;right:12px;bottom:calc(16px + var(--sb));display:grid;grid-template-columns:1fr 1fr;gap:8px;transform:translateY(130%);transition:transform .35s cubic-bezier(.2,1.3,.4,1)}
#mundo .pb-movs.on{transform:none}
#mundo .pb-mov{position:relative;text-align:left;padding:10px 12px 9px 14px;border-radius:16px;background:rgba(10,24,48,.5);border:1px solid rgba(255,255,255,.2);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);overflow:hidden;min-height:62px;transition:transform .14s,opacity .2s}
#mundo .pb-mov:before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(var(--c),var(--c2))}
#mundo .pb-mov:active{transform:scale(.96)}#mundo .pb-mov.no{opacity:.45}
#mundo .pb-tipo{font-size:10px;font-weight:800;letter-spacing:.06em;opacity:.75;text-transform:uppercase}#mundo .pb-mov b{display:block;font-size:14px;line-height:1.15;margin:2px 0}#mundo .pb-mov small{font-size:10px;opacity:.7;font-weight:700}
#mundo .pb-mov.ulti{background:linear-gradient(120deg,rgba(10,24,48,.55),rgba(60,20,90,.55))}
#mundo .pb-mov.ulti.lista{box-shadow:0 0 0 1.5px var(--c),0 0 22px var(--c);animation:pbLate 1.2s ease-in-out infinite}
@keyframes pbLate{50%{box-shadow:0 0 0 1.5px var(--c2),0 0 34px var(--c)}}
#mundo .pb-carga{position:absolute;right:8px;top:8px;width:26px;height:26px;transform:rotate(-90deg)}#mundo .pb-carga circle{fill:none;stroke:var(--c);stroke-width:4;stroke-dasharray:107;stroke-linecap:round;transition:stroke-dashoffset .4s}
#mundo .pb-rendir{position:absolute;left:70px;top:calc(18px + var(--sa));padding:7px 12px;border-radius:12px;background:rgba(10,24,48,.4);border:1px solid rgba(255,255,255,.2);font-size:12px;font-weight:800}
#mundo .pb-bandas i{position:absolute;left:0;right:0;height:11vh;background:#000;transition:transform .45s cubic-bezier(.3,1,.4,1)}#mundo .pb-bandas i:first-child{top:0;transform:translateY(-100%)}#mundo .pb-bandas i:last-child{bottom:0;transform:translateY(100%)}
#mundo .pb-bandas.on i{transform:none}
#mundo .pb-tit{position:absolute;left:0;right:0;top:36%;padding:0 14px;text-align:center;opacity:0;transform:scale(.8);transition:none}
#mundo .pb-tit.on{animation:pbTit var(--d,1.6s) cubic-bezier(.2,1.4,.4,1) forwards}
#mundo .pb-tit b{display:block;font-size:clamp(24px,7vw,44px);line-height:1.05;font-weight:900;letter-spacing:.01em;color:#fff;text-shadow:0 0 18px var(--c),0 0 40px var(--c),0 4px 0 rgba(0,0,0,.25)}
#mundo .pb-tit span{display:inline-block;margin-top:6px;padding:4px 12px;border-radius:10px;background:rgba(0,0,0,.35);font-size:13px;font-weight:800}
#mundo .pb-tit.grande b{font-size:clamp(28px,8.2vw,56px)}
@keyframes pbTit{0%{opacity:0;transform:scale(1.6)}12%{opacity:1;transform:scale(.97)}20%{transform:scale(1)}80%{opacity:1;transform:scale(1.03)}100%{opacity:0;transform:scale(1.08)}}
#mundo .pb-flash{position:absolute;inset:0;opacity:0;mix-blend-mode:screen}
#mundo .pb-num{position:absolute;left:0;top:0;font-size:30px;font-weight:900;text-shadow:0 2px 0 rgba(0,0,0,.4),0 0 12px rgba(0,0,0,.35);will-change:transform}#mundo .pb-num.gr{font-size:46px}
#mundo .pb-fin{position:absolute;left:50%;top:50%;transform:translate(-50%,-40%) scale(.9);opacity:0;pointer-events:none;text-align:center;padding:22px 26px;border-radius:24px;background:rgba(10,24,48,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.25);transition:.4s cubic-bezier(.2,1.4,.4,1);min-width:220px}
#mundo .pb-fin.on{opacity:1;transform:translate(-50%,-50%);pointer-events:auto}#mundo .pb-fin b{display:block;font-size:34px;font-weight:900}#mundo .pb-fin.gana b{color:#ffe37a;text-shadow:0 0 22px rgba(255,210,60,.7)}
#mundo .pb-fin span{display:block;margin:6px 0 14px;font-size:13px;font-weight:700;opacity:.85}#mundo .pb-fin button{padding:10px 26px;border-radius:14px;background:#fff;color:#1d4f8f;font-weight:900}
#mundo.apaisado .pb-movs{left:auto;width:min(52vw,440px)}#mundo.apaisado .pb-carta{width:200px}
`;
