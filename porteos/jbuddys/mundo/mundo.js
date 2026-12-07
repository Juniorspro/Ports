// mundo.js — el Mundo JBuddys: un mundo abierto propio (no es el lobby de JXMod): colinas, un lago con muelle, un bosque,
// una aldea con su plaza (los adornos del lobby de JXMod: fuente, glorieta, puestos, carrusel, bancos, faroles) y un
// molino en la loma. Caminás con un personaje de JXMod (su malla, su esqueleto y sus animaciones exportadas del motor de
// Rust: motor/personajes_prueba/examples/glb.rs), en primera o en tercera persona, con tu JBuddy al lado. Se juega en
// vertical o en horizontal (se acomoda solo). Online: los demás de la app se ven con su personaje y su cartel
// «RezonaUser» arriba del nombre (MQTT, sala jbuddys_mundo_v1).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Mqtt, txt } from './mqtt.js';

const V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, suave = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
const BASE = new URL('./', import.meta.url).href, APP = new URL('../', import.meta.url).href, TEX = APP + 'traidor/lob/tex/';
const BROKER = 'wss://broker.emqx.io:8084/mqtt', SALA = 'jbuddys_mundo_v1';
export const PERSONAJES = [['Hero', 'Hero'], ['Jean', 'Jean'], ['Derik', 'Derik'], ['Business', 'Ejecutivo'], ['Engineer', 'Ingeniero'], ['PilotFemale', 'Piloto'],
  ['Astronauta', 'Astronauta'], ['Ninja', 'Ninja'], ['Robot', 'Robot'], ['Bombera', 'Bombera'], ['Pirata', 'Pirata']];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const guardado = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

// ---------- ruido ----------
const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function ruido(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hsh(xi, yi), hsh(xi + 1, yi), u), lerp(hsh(xi, yi + 1), hsh(xi + 1, yi + 1), u), v); }
const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * ruido(x * f, y * f); a *= 0.5; f *= 2.03; } return s / (1 - Math.pow(0.5, o)); };
let semilla = 1; const azar = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };

// ---------- el mapa ----------
const TAM = 520, SEG = 208, MIT = TAM / 2, PASO = TAM / SEG, AGUA = 0, BORDE = 212;
const LAGO = { x: -112, z: 74, r: 52 }, MOLINO = { x: 108, z: -112 }, ALDEA_Y = 3.2;
const CAMINOS = [[[0, 0], [-34, 22], [-62, 44], [-78, 52]], [[0, 0], [36, -34], [70, -70], [98, -100]], [[0, 0], [26, 42], [44, 92], [40, 140]], [[0, 0], [-30, -46], [-44, -100], [-30, -150]], [[0, 0], [52, 8], [110, 30]]];
function distCamino(x, z) {
  let m = 1e9;
  for (const c of CAMINOS) for (let i = 0; i < c.length - 1; i++) {
    const [ax, az] = c[i], [bx, bz] = c[i + 1], dx = bx - ax, dz = bz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return m;
}
function cruda(x, z) {
  const r = Math.hypot(x, z);
  let h = (fbm(x * 0.0062 + 11.3, z * 0.0062 - 4.1, 5) - 0.42) * 30 + 6;
  h += (ruido(x * 0.05, z * 0.05) - 0.5) * 0.9;
  const dm = Math.hypot(x - MOLINO.x, z - MOLINO.z); h += 15 * Math.exp(-dm * dm / (2 * 28 * 28));
  h = lerp(h, ALDEA_Y, suave((50 - r) / 24));
  const dl = Math.hypot(x - LAGO.x, z - LAGO.z) / LAGO.r; h = lerp(h, -5.5 + 7.2 * dl * dl, suave((1.55 - dl) / 0.75));
  const dc = distCamino(x, z); if (dc < 7) h = lerp(h, h * 0.92 + 0.3, suave((7 - dc) / 4) * 0.5);
  h += Math.pow(suave((r - 182) / 60), 1.4) * (26 + 30 * fbm(x * 0.012, z * 0.012, 3));
  return h;
}
const NN = SEG + 1, ALT = new Float32Array(NN * NN), PASTO = new Float32Array(NN * NN);
const MUELLES = []; // { x, z, hx, hz, a, y }: tablas donde se camina sobre el agua
function altura(x, z) {
  const gx = cl((x + MIT) / PASO, 0, SEG - 1e-3), gz = cl((z + MIT) / PASO, 0, SEG - 1e-3), ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, o = iz * NN + ix;
  // (los triángulos del PlaneGeometry: corte de arriba-izquierda a abajo-derecha)
  const a = ALT[o], b = ALT[o + 1], c = ALT[o + NN], d = ALT[o + NN + 1];
  let h = fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  for (const m of MUELLES) { const dx = x - m.x, dz = z - m.z, lx = dx * Math.cos(m.a) - dz * Math.sin(m.a), lz = dx * Math.sin(m.a) + dz * Math.cos(m.a); if (Math.abs(lx) < m.hx && Math.abs(lz) < m.hz) h = Math.max(h, m.y); }
  return h;
}

// ---------- colisiones (círculos y cajas en una grilla) ----------
const GRI = new Map(), CEL = 10, claveC = (ix, iz) => ix * 4096 + iz;
function colisor(c) { const r = c.r || Math.hypot(c.hx, c.hz); for (let ix = Math.floor((c.x - r) / CEL); ix <= Math.floor((c.x + r) / CEL); ix++) for (let iz = Math.floor((c.z - r) / CEL); iz <= Math.floor((c.z + r) / CEL); iz++) { const k = claveC(ix, iz); if (!GRI.has(k)) GRI.set(k, []); GRI.get(k).push(c); } }
function empujar(p, r) {
  const l = GRI.get(claveC(Math.floor(p.x / CEL), Math.floor(p.z / CEL))); if (!l) return;
  for (const c of l) {
    if (c.y0 !== undefined && (p.y > c.y1 || p.y + 1.7 < c.y0)) continue;
    if (c.r) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } continue; }
    const dx = p.x - c.x, dz = p.z - c.z, co = Math.cos(c.a), s = Math.sin(c.a); let lx = dx * co - dz * s, lz = dx * s + dz * co;
    if (Math.abs(lx) < c.hx + r && Math.abs(lz) < c.hz + r) {
      if (c.hx + r - Math.abs(lx) < c.hz + r - Math.abs(lz)) lx = Math.sign(lx || 1) * (c.hx + r); else lz = Math.sign(lz || 1) * (c.hz + r);
      p.x = c.x + lx * co + lz * s; p.z = c.z - lx * s + lz * co;
    }
  }
}

// ---------- cargas ----------
const ld = new GLTFLoader(), cache = {};
const glb = (u) => cache[u] || (cache[u] = new Promise((ok, mal) => ld.load(u, ok, undefined, mal)));
const tl = new THREE.TextureLoader();
function tex(n, rep = true, srgb = true) { const t = tl.load(TEX + n); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }

// ---------- íconos propios ----------
const SVG = {
  casa: '<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 10.5V20h4.2v-5.2h3.6V20H18v-9.5" fill="currentColor"/></svg>',
  salto: '<svg viewBox="0 0 24 24"><path d="M12 3.5 19.5 12h-4.4v7.5H8.9V12H4.5z" fill="currentColor"/></svg>',
  desl: '<svg viewBox="0 0 24 24"><path d="M3 16.5c4.5 0 6.8-1 9.6-3.9l3-3" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="17.6" cy="7.3" r="2.6" fill="currentColor"/><path d="M3 20.5h18" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".55"/></svg>',
  ojo: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.3" fill="currentColor"/></svg>',
  persona: '<svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="3.6" fill="currentColor"/><path d="M4.5 21c.7-4.6 3.6-7.2 7.5-7.2s6.8 2.6 7.5 7.2z" fill="currentColor"/></svg>',
  gesto: '<svg viewBox="0 0 24 24"><path d="M8 13V5.6a1.6 1.6 0 0 1 3.2 0V11m0-1V4.2a1.6 1.6 0 0 1 3.2 0V11m0-.5V5.6a1.6 1.6 0 0 1 3.2 0v8.2c0 4.2-2.7 7-6.6 7-2.6 0-4.3-1.2-5.6-3.4L3.6 13.6a1.5 1.5 0 0 1 2.5-1.6L8 14.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  gente: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.3" fill="currentColor"/><path d="M2.5 20c.6-3.8 3.2-6 6.5-6s5.9 2.2 6.5 6z" fill="currentColor"/><circle cx="17" cy="9" r="2.5" fill="currentColor" opacity=".7"/><path d="M15.8 14.3c2.8.2 4.9 2.1 5.4 5.7h-4" fill="currentColor" opacity=".7"/></svg>',
};
const GESTOS = [['hola', 'Saludar'], ['victoria', 'Festejar'], ['aplaudir', 'Aplaudir'], ['bailar', 'Bailar']];

const CSS = `
#mundo{position:fixed;inset:0;z-index:9000;background:#9cc9f0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;font-family:inherit;color:#fff;
 --vidrio:rgba(255,255,255,.16);--borde:rgba(255,255,255,.34);--sombra:0 6px 22px rgba(10,30,60,.22);--sa:env(safe-area-inset-top,0px);--sb:env(safe-area-inset-bottom,0px)}
#mundo canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#mundo .m-v{background:var(--vidrio);border:1px solid var(--borde);box-shadow:var(--sombra),inset 0 1px 0 rgba(255,255,255,.35);-webkit-backdrop-filter:blur(14px) saturate(1.5);backdrop-filter:blur(14px) saturate(1.5)}
#mundo button{font:inherit;color:inherit;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
#mundo .m-b{position:absolute;display:grid;place-items:center;border-radius:50%;transition:transform .14s cubic-bezier(.3,1.6,.5,1),background .2s}
#mundo .m-b svg{width:46%;height:46%}#mundo .m-b:active,#mundo .m-b.on{transform:scale(.9);background:rgba(255,255,255,.3)}
#mundo .m-casa{top:calc(14px + var(--sa));left:14px;width:46px;height:46px}
#mundo .m-salto{right:22px;bottom:calc(34px + var(--sb));width:78px;height:78px}
#mundo .m-desl{right:110px;bottom:calc(26px + var(--sb));width:58px;height:58px}
#mundo .m-cam{right:26px;bottom:calc(126px + var(--sb));width:48px;height:48px}
#mundo .m-cam b{position:absolute;bottom:-3px;right:-3px;font-size:10px;font-weight:800;background:rgba(20,40,70,.55);border-radius:8px;padding:1px 5px}
#mundo .m-ges{right:84px;bottom:calc(100px + var(--sb));width:48px;height:48px}
#mundo .m-pj{top:calc(136px + var(--sa));right:14px;width:44px;height:44px}
#mundo .m-mapa{position:absolute;top:calc(14px + var(--sa));right:14px;width:112px;height:112px;border-radius:50%;overflow:hidden}
#mundo .m-mapa canvas{position:static;width:100%;height:100%}
#mundo .m-brujula{position:absolute;top:calc(16px + var(--sa));left:50%;transform:translateX(-50%);width:min(46vw,260px);height:30px;border-radius:15px;overflow:hidden;
 -webkit-mask:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)}
#mundo .m-brujula i{position:absolute;top:0;height:100%;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:12px;letter-spacing:.04em;transform:translateX(-50%);text-shadow:0 1px 3px rgba(0,0,0,.35)}
#mundo .m-brujula i.p{font-size:9px;font-weight:700;opacity:.85}#mundo .m-brujula i.p:before{content:'';display:block;width:6px;height:6px;border-radius:50%;background:#fff;margin:0 auto 1px}
#mundo .m-brujula:after{content:'';position:absolute;left:50%;top:0;width:2px;height:7px;background:#fff;border-radius:1px;transform:translateX(-50%)}
#mundo .m-online{position:absolute;top:calc(52px + var(--sa));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:5px;font-size:11px;font-weight:700;padding:3px 9px;border-radius:10px;opacity:.92}
#mundo .m-online svg{width:14px;height:14px}
#mundo .m-palanca{position:absolute;width:118px;height:118px;margin:-59px 0 0 -59px;border-radius:50%;opacity:0;transition:opacity .2s;pointer-events:none}
#mundo .m-palanca.on{opacity:1}#mundo .m-palanca i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:rgba(255,255,255,.75);box-shadow:0 4px 14px rgba(0,0,0,.2)}
#mundo .m-carteles{position:absolute;inset:0;pointer-events:none}
#mundo .m-cartel{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:1px;white-space:nowrap;will-change:transform}
#mundo .m-cartel span{font-size:10px;font-weight:800;letter-spacing:.05em;padding:2px 7px;border-radius:7px;background:rgba(255,255,255,.88);color:#1d4f8f}
#mundo .m-cartel span.salv{color:#2c7a3e}#mundo .m-cartel span.jb{color:#8a4dbf}
#mundo .m-cartel b{font-size:13px;font-weight:800;text-shadow:0 1px 3px rgba(0,0,0,.55)}
#mundo .m-aviso{position:absolute;left:50%;top:calc(84px + var(--sa));transform:translate(-50%,-8px);padding:8px 14px;border-radius:14px;font-size:13px;font-weight:700;opacity:0;transition:.25s;pointer-events:none;max-width:80vw;text-align:center}
#mundo .m-aviso.on{opacity:1;transform:translate(-50%,0)}
#mundo .m-arco{position:absolute;right:76px;bottom:calc(150px + var(--sb));display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none}
#mundo .m-arco button{pointer-events:auto;padding:9px 14px;border-radius:16px;font-size:13px;font-weight:800;opacity:0;transform:translateX(16px) scale(.9);transition:.22s cubic-bezier(.3,1.5,.5,1)}
#mundo .m-arco.on button{opacity:1;transform:none}#mundo .m-arco.on button:nth-child(2){transition-delay:.03s}#mundo .m-arco.on button:nth-child(3){transition-delay:.06s}#mundo .m-arco.on button:nth-child(4){transition-delay:.09s}
#mundo .m-hoja{position:absolute;left:0;right:0;bottom:0;padding:16px 16px calc(18px + var(--sb));border-radius:22px 22px 0 0;transform:translateY(105%);transition:transform .32s cubic-bezier(.2,1.2,.4,1);max-height:62vh;overflow:auto}
#mundo .m-hoja.on{transform:none}#mundo .m-hoja h3{margin:0 0 10px;font-size:16px}
#mundo .m-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
#mundo .m-lista button{padding:12px 6px;border-radius:14px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);font-weight:800;font-size:13px}
#mundo .m-lista button.sel{background:rgba(255,255,255,.88);color:#1d4f8f}
#mundo .m-nombre{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86vw,320px);padding:18px;border-radius:20px;text-align:center}
#mundo .m-nombre input{width:100%;box-sizing:border-box;margin:12px 0;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.9);font:inherit;font-weight:700;color:#173a66;text-align:center}
#mundo .m-nombre button{padding:10px 22px;border-radius:14px;background:#fff;color:#1d4f8f;font-weight:800}
#mundo .m-carga{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(#7fb6ea,#cfe6f7);transition:opacity .5s}
#mundo .m-carga.fuera{opacity:0;pointer-events:none}#mundo .m-carga div{width:min(70vw,280px);text-align:center;font-weight:800}
#mundo .m-carga p{margin:6px 0 0;font-size:12px;font-weight:600;opacity:.85}
#mundo .m-barra{height:6px;border-radius:3px;background:rgba(255,255,255,.35);margin-top:12px;overflow:hidden}#mundo .m-barra i{display:block;height:100%;width:0;background:#fff;transition:width .25s}
#mundo.apaisado .m-salto{right:28px;bottom:calc(26px + var(--sb))}#mundo.apaisado .m-desl{right:118px;bottom:calc(20px + var(--sb))}
#mundo.apaisado .m-pj{top:calc(14px + var(--sa));right:136px}#mundo.apaisado .m-mapa{width:100px;height:100px}
#mundo.apaisado .m-hoja{left:auto;width:min(420px,60vw);border-radius:22px 0 0 0}
`;

// ---------- el cielo ----------
function cielo(sd) {
  return new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sd: { value: sd } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sd; varying vec3 vD; void main(){ float y = vD.y;
      vec3 arriba = vec3(0.16,0.38,0.78), medio = vec3(0.52,0.74,0.95), horiz = vec3(0.93,0.9,0.84);
      vec3 c = y > 0.0 ? mix(horiz, mix(medio, arriba, smoothstep(0.18, 0.75, y)), smoothstep(0.0, 0.2, y)) : mix(horiz, vec3(0.55,0.62,0.6), smoothstep(0.0, -0.2, y));
      float s = max(dot(vD, sd), 0.0); c += vec3(1.0,0.82,0.55) * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.28 + pow(s, 3.0) * 0.08);
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
}

// ---------- el terreno ----------
function terreno() {
  semilla = 7;
  for (let iz = 0; iz < NN; iz++) for (let ix = 0; ix < NN; ix++) ALT[iz * NN + ix] = cruda(ix * PASO - MIT, iz * PASO - MIT);
  const g = new THREE.PlaneGeometry(TAM, TAM, SEG, SEG); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, n = pos.count;
  for (let i = 0; i < n; i++) { const ix = Math.round((pos.getX(i) + MIT) / PASO), iz = Math.round((pos.getZ(i) + MIT) / PASO); pos.setY(i, ALT[iz * NN + ix]); }
  g.computeVertexNormals();
  const nor = g.attributes.normal, sp = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i), ny = nor.getY(i);
    const roca = cl(suave((0.8 - ny) / 0.12) + suave((h - 52) / 10)), arena = suave((1.4 - h) / 1.3) * (1 - roca), dc = distCamino(x, z);
    const camino = suave((2.6 - dc) / 1.3) * (1 - roca) * (Math.hypot(x, z) > 17 ? 1 : 0);
    sp.set([roca, arena, camino, fbm(x * 0.03 + 5, z * 0.03, 3)], i * 4);
    const ix = Math.round((x + MIT) / PASO), iz = Math.round((z + MIT) / PASO); PASTO[iz * NN + ix] = (1 - roca) * (1 - arena) * (1 - camino) * (h > 0.6 ? 1 : 0) * (Math.hypot(x, z) > 18 ? 1 : 0);
  }
  g.setAttribute('splat', new THREE.BufferAttribute(sp, 4));
  const u = { tP: { value: tex('lobby_cesped.jpg') }, tR: { value: tex('lobby_roca.jpg') }, tA: { value: tex('lobby_arena.jpg') } };
  const mt = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
  mt.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute vec4 splat; varying vec4 vSp; varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = splat; vWp = (modelMatrix * vec4(position, 1.0)).xyz; vWn = normal;');
    sh.fragmentShader = 'uniform sampler2D tP, tR, tA; varying vec4 vSp; varying vec3 vWp; varying vec3 vWn;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      vec2 u = vWp.xz * 0.21;
      vec3 cp = mix(vec3(0.36,0.52,0.3), mix(texture2D(tP, u).rgb, texture2D(tP, u * 0.17 + 0.37).rgb, 0.5), 0.55) * mix(vec3(0.86,1.02,0.6), vec3(1.12,1.12,0.66), vSp.a);
      vec3 wn = abs(normalize(vWn)); vec3 cr = (texture2D(tR, vWp.zy * 0.09).rgb * wn.x + texture2D(tR, vWp.xy * 0.09).rgb * wn.z + texture2D(tR, vWp.xz * 0.09).rgb * wn.y) / (wn.x + wn.y + wn.z) * vec3(0.95,0.92,0.86);
      vec3 ca = texture2D(tA, u * 1.4).rgb;
      vec3 cc = texture2D(tA, u * 0.9).rgb * vec3(0.72,0.58,0.42);
      float wr = vSp.r, wa = vSp.g, wc = vSp.b * (1.0 - wa);
      vec3 col = mix(mix(mix(cp, cc, wc), ca, wa), cr, wr);
      diffuseColor.rgb *= col;`);
  };
  const m = new THREE.Mesh(g, mt); m.receiveShadow = true;
  return m;
}

// ---------- el agua ----------
function agua(sd) {
  const mat = new THREE.ShaderMaterial({ transparent: true, fog: true, depthWrite: false,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, sd: { value: sd } }]),
    vertexShader: `varying vec3 vWp;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vWp = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float t; uniform vec3 sd; varying vec3 vWp;
      #include <fog_pars_fragment>
      void main(){
        vec2 p = vWp.xz;
        vec3 n = normalize(vec3(sin(p.x * 0.8 + t * 1.3) * 0.045 + sin(p.y * 1.6 - t * 1.1) * 0.035 + sin((p.x + p.y) * 0.37 + t * 0.6) * 0.06,
          1.0, cos(p.y * 0.75 + t * 1.2) * 0.045 + cos((p.x - p.y) * 1.25 - t * 0.9) * 0.035 + sin(p.x * 0.21 - t * 0.4) * 0.05));
        vec3 v = normalize(cameraPosition - vWp);
        float fr = 0.06 + 0.9 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
        vec3 r = reflect(-v, n);
        vec3 cie = mix(vec3(0.85,0.88,0.86), vec3(0.42,0.66,0.92), smoothstep(0.0, 0.45, r.y));
        vec3 c = mix(vec3(0.07,0.27,0.33), cie, fr);
        c += vec3(1.0,0.86,0.62) * pow(max(dot(r, sd), 0.0), 220.0) * 3.0;
        gl_FragColor = vec4(c, mix(0.72, 0.95, fr));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TAM * 1.4, TAM * 1.4).rotateX(-Math.PI / 2), mat); m.position.y = AGUA; m.renderOrder = 2;
  return m;
}

// ---------- la vegetación y las piedras (instanciadas) ----------
function pintar(g, c, k0 = 1, k1 = 1) {
  const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), col = new THREE.Color(c); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
  for (let i = 0; i < n; i++) { const k = lerp(k0, k1, (p.getY(i) - y0) / Math.max(1e-3, y1 - y0)); a.set([col.r * k, col.g * k, col.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function blob(r, det, def, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position, nrm = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), d = v.clone().normalize(), k = 1 + (ruido(d.x * 2.1 + 9, d.y * 2.1 + d.z * 1.7) - 0.5) * def; v.copy(d).multiplyScalar(r * k); v.set(v.x * sx, v.y * sy, v.z * sz); p.setXYZ(i, v.x, v.y, v.z); nrm.set([d.x, d.y, d.z], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); return g;
}
const sinIndice = (g) => (g.index ? g.toNonIndexed() : g);
function unir(partes) { return mergeGeometries(partes.map((g) => { g = sinIndice(g); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; })); }
function geoArbol() {
  const t = pintar(new THREE.CylinderGeometry(0.15, 0.3, 2.8, 7).translate(0, 1.4, 0), '#6e4c33', 0.8, 1.0);
  const ps = [t]; for (const [x, y, z, r] of [[0, 3.6, 0, 1.6], [0.85, 3.0, 0.35, 1.15], [-0.75, 3.15, -0.4, 1.2], [0.1, 4.6, 0.15, 1.05], [-0.2, 3.3, 0.9, 1.0]]) ps.push(pintar(blob(r, 1, 0.35).translate(x, y, z), '#4f8f3b', 0.62, 1.12));
  return unir(ps);
}
function geoPino() {
  const t = pintar(new THREE.CylinderGeometry(0.12, 0.24, 2.2, 6).translate(0, 1.1, 0), '#5d4130', 0.8, 1.0); const ps = [t];
  for (const [y, r, h] of [[2.2, 1.9, 2.8], [3.6, 1.45, 2.4], [4.9, 0.95, 2.0]]) ps.push(pintar(new THREE.ConeGeometry(r, h, 9, 1).translate(0, y + h / 2 - 0.3, 0), '#2f6b47', 0.6, 1.08));
  return unir(ps);
}
function geoArbusto() { return unir([pintar(blob(0.75, 1, 0.4, 1.2, 0.8, 1.1).translate(0, 0.45, 0), '#5a9a44', 0.7, 1.1), pintar(blob(0.5, 1, 0.4).translate(0.55, 0.35, 0.2), '#64a24a', 0.7, 1.1)]); }
function geoPiedra() { return pintar(blob(1, 1, 0.55, 1.2, 0.7, 1.0).translate(0, 0.25, 0), '#9a9890', 0.72, 1.05); }
function vegetacion(grupo) {
  semilla = 31;
  const listas = { arbol: [], pino: [], arbusto: [], piedra: [] };
  for (let gz = -BORDE + 4; gz < BORDE + 40; gz += 6.5) for (let gx = -BORDE + 4; gx < BORDE + 40; gx += 6.5) {
    const x = gx + (azar() - 0.5) * 5.5, z = gz + (azar() - 0.5) * 5.5, r = Math.hypot(x, z); if (r > 250) continue;
    const h = altura(x, z); if (h < 1.2 || r < 46 || distCamino(x, z) < 4 || Math.hypot(x - MOLINO.x, z - MOLINO.z) < 12) continue;
    const bosque = fbm(x * 0.011 + 40, z * 0.011 - 7, 4), al = azar();
    const dx = altura(x + 1, z) - h, dz = altura(x, z + 1) - h, pend = Math.hypot(dx, dz);
    if (pend > 1.1) { if (al < 0.05) listas.piedra.push([x, h, z]); continue; }
    if (bosque > 0.56 && al < 0.85) (h > 16 || azar() < 0.35 ? listas.pino : listas.arbol).push([x, h, z]);
    else if (al < 0.05) listas.arbol.push([x, h, z]);
    else if (al < 0.1) listas.arbusto.push([x, h, z]);
    else if (al < 0.125 || (r > 175 && al < 0.2)) listas.piedra.push([x, h, z]);
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const matP = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, map: tex('lobby_roca.jpg') });
  const geos = { arbol: geoArbol(), pino: geoPino(), arbusto: geoArbusto(), piedra: geoPiedra() };
  const tonos = { arbol: ['#ffffff', '#e6f2c8', '#d4e8b0', '#f4f0c0'], pino: ['#ffffff', '#dfeedd', '#c9dcc6'], arbusto: ['#ffffff', '#f0f6d8', '#ffd8e8'], piedra: ['#ffffff', '#e8e2d8', '#d6dadc'] };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(), c = new THREE.Color();
  for (const k in listas) {
    const l = listas[k]; if (!l.length) continue;
    const im = new THREE.InstancedMesh(geos[k], k === 'piedra' ? matP : mat, l.length); im.castShadow = k !== 'arbusto'; im.receiveShadow = true;
    l.forEach(([x, h, z], i) => {
      const e = k === 'piedra' ? 0.4 + Math.pow(azar(), 2) * 2.4 : k === 'arbusto' ? 0.7 + azar() * 0.6 : 0.8 + azar() * 0.6;
      q.setFromAxisAngle(new V3(0, 1, 0), azar() * Math.PI * 2); s.set(e, e * (k === 'piedra' ? 1 : 0.9 + azar() * 0.25), e);
      m4.compose(new V3(x, h - (k === 'piedra' ? e * 0.25 : 0.1), z), q, s); im.setMatrixAt(i, m4);
      c.set(tonos[k][(azar() * tonos[k].length) | 0]); im.setColorAt(i, c);
      if (k === 'arbol' || k === 'pino') colisor({ x, z, r: 0.32 * e });
      else if (k === 'piedra' && e > 0.7) colisor({ x, z, r: 0.95 * e, y0: h - 2, y1: h + e * 0.6 });
    });
    grupo.add(im);
  }
}

// ---------- el pasto alrededor tuyo (se mueve con vos: GPU, con la altura del mapa en una textura) ----------
function pasto(tPasto) {
  const datos = new Float32Array(NN * NN * 4); for (let i = 0; i < NN * NN; i++) { datos[i * 4] = ALT[i]; datos[i * 4 + 1] = PASTO[i]; }
  const alt = new THREE.DataTexture(datos, NN, NN, THREE.RGBAFormat, THREE.FloatType); alt.needsUpdate = true;
  const base = unir([0, 1, 2].map((k) => new THREE.PlaneGeometry(0.62, 0.4, 1, 2).translate(0, 0.2, 0).rotateY(k * Math.PI / 3)));
  const g = new THREE.InstancedBufferGeometry(); g.index = null; for (const k of ['position', 'uv']) g.setAttribute(k, base.attributes[k]);
  const N = 6500, TILE = 50, ofs = new Float32Array(N * 3); semilla = 99; for (let i = 0; i < N; i++) ofs.set([azar() * TILE, azar() * TILE, azar()], i * 3);
  g.setAttribute('ofs', new THREE.InstancedBufferAttribute(ofs, 3)); g.instanceCount = N;
  const mat = new THREE.ShaderMaterial({ transparent: false, fog: true, side: THREE.DoubleSide,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { centro: { value: new THREE.Vector2() }, t: { value: 0 }, alt: { value: null }, tx: { value: null } }]),
    vertexShader: `attribute vec3 ofs; uniform vec2 centro; uniform float t; uniform sampler2D alt; varying vec2 vUv; varying float vK;
      #include <fog_pars_vertex>
      vec2 dat(vec2 p){ vec2 g = clamp((p + ${MIT.toFixed(1)}) / ${PASO.toFixed(4)}, 0.0, ${(SEG - 0.001).toFixed(3)}); vec2 i = floor(g), f = g - i; float n = ${NN.toFixed(1)};
        vec2 a = texture2D(alt, (i + vec2(0.5)) / n).rg, b = texture2D(alt, (i + vec2(1.5, 0.5)) / n).rg, c = texture2D(alt, (i + vec2(0.5, 1.5)) / n).rg, d = texture2D(alt, (i + vec2(1.5)) / n).rg;
        return f.x + f.y < 1.0 ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }
      void main(){
        vec2 w = centro + mod(ofs.xy - centro, ${TILE.toFixed(1)}) - ${(TILE / 2).toFixed(1)};
        vec2 hd = dat(w); float d = length(w - centro);
        float k = (1.0 - smoothstep(${(TILE * 0.3).toFixed(1)}, ${(TILE * 0.49).toFixed(1)}, d)) * smoothstep(0.35, 0.8, hd.y);
        float a = ofs.z * 6.2832, s = (0.6 + ofs.z * 0.55) * k; vec3 p = position * s;
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
        p.x += sin(t * 1.7 + w.x * 0.35 + w.y * 0.21) * 0.13 * uv.y * s; p.z += cos(t * 1.3 + w.y * 0.3) * 0.07 * uv.y * s;
        vec4 mvPosition = viewMatrix * vec4(w.x + p.x, hd.x + p.y - 0.02, w.y + p.z, 1.0);
        vUv = uv; vK = ofs.z; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D tx; varying vec2 vUv; varying float vK;
      #include <fog_pars_fragment>
      void main(){ vec4 c = texture2D(tx, vUv); if (c.a < 0.5) discard;
        vec3 col = c.rgb * mix(vec3(0.7,0.82,0.5), vec3(1.05,1.08,0.8), vK) * mix(0.55, 1.15, vUv.y);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` });
  mat.uniforms.alt.value = alt; mat.uniforms.tx.value = tPasto;
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}

// ---------- la aldea (adornos del lobby de JXMod), casitas, el molino y el muelle ----------
async function adorno(n, alto, x, z, giro = 0, grupo, prog) {
  const g = await glb(BASE + 'obj/' + n + '.glb'); prog();
  const m = g.scene.clone(true); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), s = b.getSize(new V3()), k = alto / s.y;
  m.scale.setScalar(k); m.rotation.y = giro; m.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(m);
  m.position.set(x, altura(x, z) - b2.min.y - 0.02, z); grupo.add(m); return { m, ancho: Math.max(s.x, s.z) * k };
}
function casita(grupo, x, z, a, w, d, h, tono, texs) {
  const c = new THREE.Group(), y = altura(x, z);
  const pared = new THREE.MeshStandardMaterial({ map: texs.yeso, color: tono, roughness: 0.9 });
  const techo = new THREE.MeshStandardMaterial({ map: texs.techo, color: '#c9776a', roughness: 0.8 });
  const madera = new THREE.MeshStandardMaterial({ map: texs.madera, color: '#8a5a3c', roughness: 0.8 });
  const vent = new THREE.MeshStandardMaterial({ map: texs.ventana, emissive: '#ffcf8a', emissiveIntensity: 0.25, roughness: 0.3 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.6, d + 0.3), new THREE.MeshStandardMaterial({ map: texs.piedra, roughness: 0.95 })); base.position.y = 0.0;
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pared); cuerpo.position.y = h / 2 + 0.3;
  const ang = 0.62, lt = (w / 2 + 0.5) / Math.cos(ang);
  for (const sg of [-1, 1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(lt, 0.22, d + 0.9), techo); t.position.set(sg * (w / 4 + 0.12), h + 0.3 + Math.tan(ang) * (w / 4) + 0.12, 0); t.rotation.z = -sg * ang; c.add(t); }
  const fr = new THREE.Shape(); fr.moveTo(-w / 2, 0); fr.lineTo(w / 2, 0); fr.lineTo(0, Math.tan(ang) * w / 2); fr.closePath();
  for (const sg of [-1, 1]) { const f = new THREE.Mesh(new THREE.ShapeGeometry(fr), pared); f.position.set(0, h + 0.3, sg * d / 2); if (sg < 0) f.rotation.y = Math.PI; c.add(f); }
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.12), madera); puerta.position.set(0, 1.35, d / 2 + 0.03);
  for (const vx of [-w / 2 + 1.1, w / 2 - 1.1]) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.1), vent); v.position.set(vx, h * 0.62 + 0.3, d / 2 + 0.03); c.add(v); }
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.6, 0.6), new THREE.MeshStandardMaterial({ map: texs.piedra })); chim.position.set(w / 4, h + 1.5, -d / 4);
  c.add(base, cuerpo, puerta, chim); c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  c.position.set(x, y, z); c.rotation.y = a; grupo.add(c);
  colisor({ x, z, hx: w / 2 + 0.15, hz: d / 2 + 0.15, a });
}
function molino(grupo, texs) {
  const g = new THREE.Group(), y = altura(MOLINO.x, MOLINO.z) - 0.4;
  const torre = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.1, 11, 12), new THREE.MeshStandardMaterial({ map: texs.yeso, color: '#f3ead8', roughness: 0.9 })); torre.position.y = 5.5;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.7, 3.2, 12), new THREE.MeshStandardMaterial({ map: texs.techo, color: '#b65a4c', roughness: 0.8 })); cap.position.y = 12.6;
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.3), new THREE.MeshStandardMaterial({ map: texs.madera, color: '#7a4e34' })); puerta.position.set(0, 1.1, 2.95); puerta.rotation.x = -0.09;
  const aspas = new THREE.Group(); aspas.position.set(0, 10.4, 2.6);
  const blanco = new THREE.MeshStandardMaterial({ map: texs.madera_b, roughness: 0.8 }), lona = new THREE.MeshStandardMaterial({ color: '#f6f0e2', roughness: 0.9, side: THREE.DoubleSide });
  aspas.add(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.7, 10).rotateX(Math.PI / 2), blanco));
  for (let k = 0; k < 4; k++) { const b = new THREE.Group(); b.rotation.z = k * Math.PI / 2;
    const vara = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.2, 0.18), blanco); vara.position.y = 3.8;
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 5.6), lona); tela.position.set(0.72, 4.4, 0.05); b.add(vara, tela); aspas.add(b); }
  g.add(torre, cap, puerta, aspas); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(MOLINO.x, y, MOLINO.z); g.rotation.y = Math.atan2(-MOLINO.x, -MOLINO.z); grupo.add(g);
  colisor({ x: MOLINO.x, z: MOLINO.z, r: 3.1 });
  return aspas;
}
function muelle(grupo, texs) {
  // (del lado de la aldea: desde la orilla hacia el centro del lago)
  const dx = -LAGO.x, dz = -LAGO.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; let t = LAGO.r * 1.3;
  while (t > 5 && altura(LAGO.x + ux * t, LAGO.z + uz * t) > 0.25) t -= 0.5;
  const largo = 15, cx = LAGO.x + ux * (t - largo / 2 + 2.5), cz = LAGO.z + uz * (t - largo / 2 + 2.5), a = Math.atan2(ux, uz), y = AGUA + 0.55;
  const mad = new THREE.MeshStandardMaterial({ map: texs.madera, color: '#9a6a46', roughness: 0.85 });
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = a;
  for (let i = 0; i < 24; i++) { const tb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.56), mad); tb.position.set((Math.random() - 0.5) * 0.06, y - 0.06, -largo / 2 + i * 0.64); tb.rotation.y = (Math.random() - 0.5) * 0.03; g.add(tb); }
  for (let i = 0; i <= 4; i++) for (const sx of [-1.2, 1.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 3, 7), mad); p.position.set(sx, y - 1.4, -largo / 2 + i * (largo / 4)); g.add(p); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); grupo.add(g);
  MUELLES.push({ x: cx, z: cz, hx: 1.3, hz: largo / 2, a: -a, y });
}

// ---------- los personajes de JXMod ----------
const UNA_VEZ = new Set(['hola', 'victoria', 'aplaudir']);
async function personaje(skin) {
  const g = await glb(BASE + 'pj/' + skin + '.glb'), raiz = SU.clone(g.scene);
  raiz.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(raiz), acc = {};
  for (const c of g.animations) { const a = mixer.clipAction(c); if (UNA_VEZ.has(c.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } acc[c.name] = a; }
  let cabeza = null; raiz.traverse((o) => { if (!cabeza && o.isBone && /(^|[:_])Head$/.test(o.name)) cabeza = o; });
  const av = { raiz, mixer, acc, cabeza, actual: null, skin, vel: (g.parser.json.extras && g.parser.json.extras.vel) || { caminar: 1.7, correr: 5.2, agachado_caminar: 1.4 } };
  poner(av, 'quieto', 0); return av;
}
function poner(av, n, fade = 0.22) {
  if (av.actual === n || !av.acc[n]) return;
  const a = av.acc[n], b = av.acc[av.actual]; a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.fadeIn(fade).play(); if (b) b.fadeOut(fade); av.actual = n;
}

// ---------- el Mundo ----------
export async function abrirMundo(o) {
  // o: { mascota: { id, nombre, glb }, salvajes: [{ nombre, glb }], sfx(nombre), alSalir() }
  if (!document.getElementById('mundo-css')) { const st = document.createElement('style'); st.id = 'mundo-css'; st.textContent = CSS; document.head.appendChild(st); }
  const dom = document.createElement('div'); dom.id = 'mundo'; dom.innerHTML = `
    <canvas></canvas><div class="m-carteles"></div>
    <div class="m-brujula m-v"></div><div class="m-online m-v">${SVG.gente}<span>1</span></div>
    <div class="m-mapa m-v"><canvas width="224" height="224"></canvas></div>
    <button class="m-b m-v m-casa" aria-label="Volver a casa">${SVG.casa}</button>
    <button class="m-b m-v m-pj" aria-label="Personaje">${SVG.persona}</button>
    <div class="m-palanca m-v"><i></i></div>
    <button class="m-b m-v m-cam" aria-label="Cámara">${SVG.ojo}<b>3ª</b></button>
    <button class="m-b m-v m-ges" aria-label="Gestos">${SVG.gesto}</button>
    <div class="m-arco">${GESTOS.map(([k, n]) => `<button class="m-v" data-g="${k}">${n}</button>`).join('')}</div>
    <button class="m-b m-v m-desl" aria-label="Deslizar">${SVG.desl}</button>
    <button class="m-b m-v m-salto" aria-label="Saltar">${SVG.salto}</button>
    <div class="m-aviso m-v"></div>
    <div class="m-hoja m-v"><h3>Tu personaje</h3><div class="m-lista"></div></div>
    <div class="m-carga"><div>Entrando al Mundo JBuddys<div class="m-barra"><i></i></div><p>Un mundo abierto con personajes de JXMod</p></div></div>`;
  document.body.appendChild(dom);
  const $ = (s) => dom.querySelector(s), canvas = $('canvas');
  const sfx = (n) => { try { o.sfx && o.sfx(n); } catch { /* sin sonido */ } };
  const aviso = (t, ms = 2600) => { const a = $('.m-aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('on'), ms); };
  let cargado = 0; const TOTAL = 12, prog = () => { cargado++; $('.m-barra i').style.width = Math.min(100, cargado / TOTAL * 100).toFixed(0) + '%'; };
  let cerrado = false, raf = 0; const limpieza = [];
  let resolver; const fin = new Promise((ok) => { resolver = ok; });

  const ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(1.6, devicePixelRatio || 1)); ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.0;
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  const esc3 = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.05, 2000);
  const sd = new V3(0.55, 0.42, -0.4).normalize();
  esc3.add(cielo(sd)); esc3.fog = new THREE.Fog('#d3e2ea', 70, 430);
  esc3.add(new THREE.HemisphereLight('#cfe6ff', '#6f7d4e', 1.35));
  const sol = new THREE.DirectionalLight('#fff1dc', 2.6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 220 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04; esc3.add(sol, sol.target);
  await new Promise((r) => setTimeout(r, 30));
  // el mundo
  const suelo = terreno(); esc3.add(suelo); prog();
  const aguaM = agua(sd); esc3.add(aguaM);
  const mundo = new THREE.Group(); esc3.add(mundo);
  vegetacion(mundo); prog();
  const texs = { yeso: tex('lobby_yeso.jpg'), techo: tex('lobby_techo.jpg'), madera: tex('lobby_madera.jpg'), madera_b: tex('lobby_madera_blanca.jpg'), ventana: tex('lobby_ventana.jpg'), piedra: tex('lobby_piedra.jpg') };
  const pastoM = pasto(tex('lobby_hierba.png', false)); esc3.add(pastoM);
  // la plaza: adoquines en círculo con la fuente en el medio
  { const t = tex('lobby_adoquin.jpg'); t.repeat.set(9, 9); const p = new THREE.Mesh(new THREE.CircleGeometry(17, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
    p.position.y = ALDEA_Y + 0.03; p.receiveShadow = true; mundo.add(p); }
  const espera = [];
  espera.push(adorno('fuente', 2.6, 0, 0, 0, mundo, prog).then((r) => colisor({ x: 0, z: 0, r: r.ancho * 0.48 })));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.26, x = Math.sin(a) * 8.6, z = Math.cos(a) * 8.6;
    espera.push(adorno('banco', 0.95, x, z, a + Math.PI, mundo, () => {}).then(() => colisor({ x, z, hx: 0.95, hz: 0.35, a: -(a + Math.PI) })));
    const b = a + Math.PI / 6, fx = Math.sin(b) * 14.5, fz = Math.cos(b) * 14.5; espera.push(adorno('farol_v', 3.6, fx, fz, 0, mundo, () => {}).then(() => colisor({ x: fx, z: fz, r: 0.25 }))); }
  prog();
  espera.push(adorno('glorieta', 6.2, -24, 12, 0.5, mundo, prog).then((r) => { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; colisor({ x: -24 + Math.sin(a) * r.ancho * 0.43, z: 12 + Math.cos(a) * r.ancho * 0.43, r: 0.28 }); } }));
  espera.push(adorno('piano', 1.35, -24, 12, 0.5 + Math.PI, mundo, () => {}).then(() => colisor({ x: -24, z: 12, r: 0.9 })));
  espera.push(adorno('puesto', 3.2, 17, 15, -2.3, mundo, prog).then((r) => colisor({ x: 17, z: 15, r: r.ancho * 0.42 })));
  espera.push(adorno('puesto', 3.2, 21, 8, -2.0, mundo, () => {}).then((r) => colisor({ x: 21, z: 8, r: r.ancho * 0.42 })));
  let carrusel = null; espera.push(adorno('carrusel', 6.5, 23, -17, 0, mundo, prog).then((r) => { carrusel = r.m; colisor({ x: 23, z: -17, r: r.ancho * 0.46 }); }));
  const tonos = ['#fff3e6', '#e9f4ff', '#fff0f4', '#f0ffe9', '#fff8dc', '#f4ecff', '#e8fff8', '#fffbe9'];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.4; if (Math.abs(Math.atan2(Math.sin(a - 0.55), Math.cos(a - 0.55))) < 0.3) continue;
    const r = 33 + (i % 2) * 4, x = Math.sin(a) * r, z = Math.cos(a) * r; casita(mundo, x, z, a + Math.PI, 6 + (i % 3), 5 + (i % 2), 3.4 + (i % 2) * 0.6, tonos[i], texs); }
  const aspas = molino(mundo, texs); muelle(mundo, texs);
  // nubes
  const tNube = new THREE.CanvasTexture(lienzo(128, 64, (g) => { for (let i = 0; i < 9; i++) { const x = 20 + Math.random() * 88, y = 28 + Math.random() * 14, r = 14 + Math.random() * 16, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); } }));
  const nubes = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tNube, transparent: true, depthWrite: false, fog: false, opacity: 0.85 }));
    const a = Math.random() * Math.PI * 2, r = 250 + Math.random() * 450; s.position.set(Math.sin(a) * r, 120 + Math.random() * 90, Math.cos(a) * r); s.scale.set(140 + Math.random() * 120, 55 + Math.random() * 30, 1); esc3.add(s); nubes.push(s); }

  // ---------- yo ----------
  let skin = guardado('jb_mundo_pj', 'Hero'); if (!PERSONAJES.some((p) => p[0] === skin)) skin = 'Hero';
  let av = await personaje(skin); prog(); esc3.add(av.raiz);
  const yo = { pos: new V3(0, ALDEA_Y, 21), vel: new V3(), yaw: Math.PI, suelo: true, desl: 0, deslCd: 0, agachado: false, aterrizo: 0, gesto: null };
  yo.pos.y = altura(yo.pos.x, yo.pos.z);
  // mi JBuddy (me sigue)
  async function jbuddy(ruta, alto = 0.78) {
    const g = await glb(APP + ruta), m = SU.clone(g.scene); m.updateMatrixWorld(true);
    m.traverse((x) => { if (x.isSkinnedMesh) { x.skeleton.update(); x.computeBoundingBox(); } if (x.isMesh) { x.castShadow = true; x.frustumCulled = false; } });
    const b = new THREE.Box3().setFromObject(m, true), s = b.getSize(new V3()), c = b.getCenter(new V3()), k = alto / Math.max(1e-3, s.y);
    m.position.sub(new V3(c.x, b.min.y, c.z)); const cuerpo = new THREE.Group(); cuerpo.add(m); cuerpo.scale.setScalar(k); const raiz = new THREE.Group(); raiz.add(cuerpo);
    const mixer = new THREE.AnimationMixer(m), acc = {}; for (const a of g.animations) acc[a.name] = mixer.clipAction(a);
    return { raiz, cuerpo, mixer, acc, alto, pos: new V3(), yaw: 0, hop: 0, clip: null };
  }
  let mio = null; try { if (o.mascota && o.mascota.glb) { mio = await jbuddy(o.mascota.glb); mio.pos.set(1.4, 0, 22.5); mio.pos.y = altura(mio.pos.x, mio.pos.z); esc3.add(mio.raiz); } } catch { mio = null; }
  prog();
  await Promise.all(espera.map((p) => p.catch(() => {}))); prog();

  // ---------- carteles ----------
  const capa = $('.m-carteles');
  function cartel(tag, clase, nom) { const d = document.createElement('div'); d.className = 'm-cartel'; d.innerHTML = `${tag ? `<span class="${clase}">${esc(tag)}</span>` : ''}<b>${esc(nom)}</b>`; capa.appendChild(d); return d; }
  let nombre = guardado('jb_mundo_nombre', '');
  const miCartel = cartel('RezonaUser', '', nombre || 'Vos'), cartelMio = mio ? cartel('JBuddy', 'jb', o.mascota.nombre || 'Tu JBuddy') : null;
  // los JBuddys salvajes: pasean por el bosque y el lago
  const salvajes = []; semilla = 1234;
  for (const s of (o.salvajes || []).slice(0, 10)) {
    let x = 0, z = 0; for (let k = 0; k < 40; k++) { const a = azar() * Math.PI * 2, r = 55 + azar() * 120; x = Math.sin(a) * r; z = Math.cos(a) * r; if (altura(x, z) > 1.5) break; }
    const j = { nombre: s.nombre, pos: new V3(x, altura(x, z), z), casa: new V3(x, 0, z), meta: null, espera: azar() * 3, yaw: azar() * 6, av: null, cartel: cartel('Salvaje', 'salv', s.nombre) };
    salvajes.push(j); jbuddy(s.glb, 0.7).then((a) => { if (cerrado) return; j.av = a; esc3.add(a.raiz); }).catch(() => {});
  }

  // ---------- controles ----------
  const pal = { id: null, x: 0, y: 0, cx: 0, cy: 0 }, giro = { id: null, lx: 0, ly: 0 };
  let camYaw = 0, camPitch = 0.28, camAuto = 0, fp = false, quiereSalto = false, quiereDesl = false;
  const pz = $('.m-palanca'), arco = $('.m-arco'), hoja = $('.m-hoja');
  const enUI = (e) => e.target.closest('button,.m-hoja,.m-nombre,input');
  function abajo(e) {
    if (enUI(e)) return; arco.classList.remove('on'); hoja.classList.remove('on');
    for (const t of e.changedTouches || [e]) {
      const id = t.identifier ?? 'm', x = t.clientX, y = t.clientY;
      if (pal.id === null && x < innerWidth * 0.45 && y > innerHeight * 0.3) { pal.id = id; pal.cx = x; pal.cy = y; pal.x = pal.y = 0; pz.style.left = x + 'px'; pz.style.top = y + 'px'; pz.classList.add('on'); }
      else if (giro.id === null) { giro.id = id; giro.lx = x; giro.ly = y; }
    }
  }
  function mueve(e) {
    for (const t of e.changedTouches || [e]) {
      const id = t.identifier ?? 'm';
      if (id === pal.id) { const dx = t.clientX - pal.cx, dy = t.clientY - pal.cy, l = Math.hypot(dx, dy), r = 50, k = l > r ? r / l : 1; pal.x = dx * k / r; pal.y = dy * k / r; pz.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
      else if (id === giro.id) { camYaw -= (t.clientX - giro.lx) * 0.0065; camPitch = cl(camPitch + (t.clientY - giro.ly) * 0.0048, fp ? -1.2 : -0.12, fp ? 1.25 : 1.1); giro.lx = t.clientX; giro.ly = t.clientY; camAuto = 2; }
    }
  }
  function arriba(e) { for (const t of e.changedTouches || [e]) { const id = t.identifier ?? 'm'; if (id === pal.id) { pal.id = null; pal.x = pal.y = 0; pz.classList.remove('on'); pz.firstElementChild.style.transform = ''; } if (id === giro.id) giro.id = null; } }
  canvas.addEventListener('touchstart', abajo, { passive: true }); canvas.addEventListener('mousedown', abajo);
  const mm = (e) => { if (e.buttons) mueve(e); };
  addEventListener('touchmove', mueve, { passive: true }); addEventListener('touchend', arriba); addEventListener('touchcancel', arriba); addEventListener('mousemove', mm); addEventListener('mouseup', arriba);
  const teclas = new Set(), kd = (e) => { if (e.target.tagName === 'INPUT') return; teclas.add(e.code); if (e.code === 'Space') quiereSalto = true; if (e.code === 'KeyC' || e.code === 'ShiftLeft') quiereDesl = true; if (e.code === 'KeyV') cambiarCam(); }, ku = (e) => teclas.delete(e.code);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  limpieza.push(() => { removeEventListener('touchmove', mueve); removeEventListener('touchend', arriba); removeEventListener('touchcancel', arriba); removeEventListener('mousemove', mm); removeEventListener('mouseup', arriba); removeEventListener('keydown', kd); removeEventListener('keyup', ku); });
  $('.m-salto').addEventListener('pointerdown', () => { quiereSalto = true; });
  $('.m-desl').addEventListener('pointerdown', () => { quiereDesl = true; });
  function cambiarCam() { fp = !fp; $('.m-cam b').textContent = fp ? '1ª' : '3ª'; camPitch = fp ? 0 : 0.28; if (fp) camYaw = yo.yaw + Math.PI; sfx('boton'); }
  $('.m-cam').addEventListener('click', cambiarCam);
  $('.m-ges').addEventListener('click', () => { sfx('boton'); arco.classList.toggle('on'); hoja.classList.remove('on'); });
  arco.addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; sfx('boton'); arco.classList.remove('on'); yo.gesto = b.dataset.g; poner(av, yo.gesto, 0.25); });
  $('.m-casa').addEventListener('click', () => { sfx('boton'); cerrar(); });
  // elegir personaje
  const lista = $('.m-lista');
  const pintarLista = () => { lista.innerHTML = PERSONAJES.map(([k, n]) => `<button data-s="${k}" class="${k === skin ? 'sel' : ''}">${esc(n)}</button>`).join(''); };
  pintarLista();
  $('.m-pj').addEventListener('click', () => { sfx('boton'); hoja.classList.toggle('on'); arco.classList.remove('on'); });
  lista.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-s]'); if (!b || b.dataset.s === skin) return; sfx('boton');
    const nuevo = b.dataset.s; aviso('Cambiando de personaje…', 1200);
    try { const a = await personaje(nuevo); if (cerrado) return; esc3.remove(av.raiz); av = a; esc3.add(av.raiz); skin = nuevo; guardar('jb_mundo_pj', skin); pintarLista(); hoja.classList.remove('on'); ultE = -9; }
    catch { aviso('No se pudo cargar ese personaje'); }
  });
  // tamaño y orientación
  function medir() { const w = innerWidth, h = innerHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w > h ? 55 : 68; cam.updateProjectionMatrix(); dom.classList.toggle('apaisado', w > h); }
  medir(); addEventListener('resize', medir); limpieza.push(() => removeEventListener('resize', medir));

  // ---------- el mapa chico y la brújula ----------
  const mapaC = lienzo(256, 256, (g) => {
    const img = g.createImageData(256, 256);
    for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) {
      const x = (px + 0.5) / 256 * TAM - MIT, z = (py + 0.5) / 256 * TAM - MIT, h = altura(x, z), hx = altura(x + 2, z) - h, hz = altura(x, z + 2) - h, luz = cl(0.85 - hx * 0.25 + hz * 0.2, 0.45, 1.2);
      let c = h < AGUA ? [86, 160, 205] : h < 1.3 ? [222, 208, 160] : h > 30 ? [160, 156, 146] : [118 + h * 1.5, 176 - h * 0.6, 92];
      if (h >= AGUA && distCamino(x, z) < 2.2) c = [214, 186, 140]; if (Math.hypot(x, z) < 17) c = [206, 200, 192];
      const k = h < AGUA ? 1 : luz, o4 = (py * 256 + px) * 4; img.data[o4] = c[0] * k; img.data[o4 + 1] = c[1] * k; img.data[o4 + 2] = c[2] * k; img.data[o4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
  const mc = $('.m-mapa canvas'), mg = mc.getContext('2d');
  const LUGARES = [['Aldea', 0, 0], ['Lago', LAGO.x, LAGO.z], ['Molino', MOLINO.x, MOLINO.z]];
  const bru = $('.m-brujula'); bru.innerHTML = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SO', 225], ['O', 270], ['NO', 315]].map(([n, g]) => `<i data-a="${g}">${n}</i>`).join('') + LUGARES.map(([n]) => `<i class="p" data-l="${n}">${n}</i>`).join('');
  const marcas = [...bru.querySelectorAll('i')];
  function hud(t) {
    // (rumbo: 0 = norte = -Z, 90 = este = +X)
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rumbo = Math.atan2(fx, -fz), W = bru.clientWidth;
    for (const m of marcas) {
      let a; if (m.dataset.a !== undefined) a = +m.dataset.a * Math.PI / 180; else { const l = LUGARES.find((x) => x[0] === m.dataset.l); a = Math.atan2(l[1] - yo.pos.x, -(l[2] - yo.pos.z)); }
      let d = a - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); const x = W / 2 + d / (Math.PI / 2) * W * 0.5; m.style.left = x + 'px'; m.style.display = Math.abs(d) < Math.PI / 1.7 ? '' : 'none';
    }
    if ((t * 8 | 0) !== hud.k) { hud.k = t * 8 | 0;
      const S = 224, esc = S / 120; mg.clearRect(0, 0, S, S); mg.save(); mg.translate(S / 2, S / 2); mg.rotate(-rumbo); mg.scale(esc, esc);
      mg.drawImage(mapaC, -(yo.pos.x + MIT) / TAM * 256 * (TAM / 256), -(yo.pos.z + MIT) / TAM * 256 * (TAM / 256), TAM, TAM);
      mg.fillStyle = '#fff'; for (const r of otros.values()) { mg.beginPath(); mg.arc(r.pos.x - yo.pos.x, r.pos.z - yo.pos.z, 2.2, 0, 7); mg.fill(); }
      mg.fillStyle = '#7ee08a'; for (const j of salvajes) { mg.beginPath(); mg.arc(j.pos.x - yo.pos.x, j.pos.z - yo.pos.z, 1.8, 0, 7); mg.fill(); }
      mg.restore();
      mg.fillStyle = '#fff'; mg.strokeStyle = 'rgba(20,50,90,.6)'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(S / 2, S / 2 - 13); mg.lineTo(S / 2 + 9, S / 2 + 10); mg.lineTo(S / 2, S / 2 + 5); mg.lineTo(S / 2 - 9, S / 2 + 10); mg.closePath(); mg.fill(); mg.stroke();
    }
  }

  // ---------- online ----------
  const otros = new Map(), yoId = 'mj' + Math.random().toString(36).slice(2, 10);
  let red = null, ultE = -9, eAnt = '';
  function alMensaje(tema, b) {
    if (tema !== SALA + '/e') return; let d; try { d = JSON.parse(txt(b)); } catch { return; }
    if (!d || typeof d.i !== 'string' || d.i === yoId || d.i.length > 24 || !Array.isArray(d.p)) return;
    const p = new V3(+d.p[0] || 0, +d.p[1] || 0, +d.p[2] || 0), s = PERSONAJES.some((x) => x[0] === d.s) ? d.s : 'Hero', nom = String(d.n || 'Jugador').slice(0, 16);
    let r = otros.get(d.i);
    if (!r) { r = { id: d.i, pos: p.clone(), meta: p, yaw: +d.y || 0, yawM: +d.y || 0, skin: null, av: null, cartel: cartel('RezonaUser', '', nom), nombre: nom, t: 0 }; otros.set(d.i, r); }
    if (r.skin !== s && !r.cargando) { r.cargando = true; personaje(s).then((a) => { r.cargando = false; if (cerrado || !otros.has(r.id)) return; if (r.av) esc3.remove(r.av.raiz); r.av = a; r.skin = s; esc3.add(a.raiz); }).catch(() => { r.cargando = false; }); }
    if (p.distanceTo(r.pos) > 20) r.pos.copy(p); r.meta = p; r.yawM = +d.y || 0; r.anim = typeof d.a === 'string' ? d.a : 'quieto'; r.k = +d.k || 1; r.t = performance.now();
    if (nom !== r.nombre) { r.nombre = nom; r.cartel.querySelector('b').textContent = nom; }
  }
  if (navigator.onLine !== false) { try { red = new Mqtt(BROKER, 'jbm_' + yoId, { alMensaje, alConectar: () => { red.suscribir(SALA + '/e'); } }); } catch { red = null; } }
  limpieza.push(() => { try { red && red.cerrar(); } catch { /* ya cerrado */ } });
  function publicar(t) {
    if (!red || !red.vivo || !nombre) return;
    const a = av.actual || 'quieto', k = av.acc[a] ? +av.acc[a].timeScale.toFixed(2) : 1;
    const e = { n: nombre, s: skin, p: [+yo.pos.x.toFixed(2), +yo.pos.y.toFixed(2), +yo.pos.z.toFixed(2)], y: +yo.yaw.toFixed(2), a, k };
    const sj = JSON.stringify(e); if ((sj !== eAnt && t - ultE > 0.12) || t - ultE > 1.2) { red.publicar(SALA + '/e', JSON.stringify({ ...e, i: yoId })); eAnt = sj; ultE = t; }
  }

  // ---------- el nombre (la primera vez) ----------
  if (!nombre) {
    const c = document.createElement('div'); c.className = 'm-nombre m-v'; c.innerHTML = '<b>¿Cómo te ven los demás?</b><input maxlength="16" placeholder="Tu nombre" autocomplete="off"><button>Listo</button>';
    dom.appendChild(c); const inp = c.querySelector('input');
    const listo = () => { const v = inp.value.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 16); if (!v) { inp.focus(); return; } nombre = v; guardar('jb_mundo_nombre', v); miCartel.querySelector('b').textContent = v; c.remove(); sfx('boton'); };
    c.querySelector('button').addEventListener('click', listo); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') listo(); });
  }

  // ---------- polvo ----------
  const tPolvo = new THREE.CanvasTexture(lienzo(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  const polvo = Array.from({ length: 18 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tPolvo, color: '#eee6d6', transparent: true, depthWrite: false })); s.visible = false; esc3.add(s); return { s, t: 9 }; });
  let pi = 0; const soltar = (p, col = '#eee6d6') => { const q = polvo[pi++ % polvo.length]; q.t = 0; q.s.material.color.set(col); q.s.position.copy(p).add(new V3((Math.random() - 0.5) * 0.4, 0.12, (Math.random() - 0.5) * 0.4)); q.s.visible = true; };

  // ---------- cada cuadro ----------
  $('.m-carga').classList.add('fuera'); setTimeout(() => { const c = $('.m-carga'); if (c) c.remove(); }, 700);
  let tPrev = performance.now(), t = 0;
  const vista = new V3(), mirar = new V3(), pv = new V3();
  function cuadro(now) {
    if (cerrado) return; raf = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now; t += dt; if (document.hidden) return;
    moverme(dt);
    av.mixer.update(dt);
    if (av.cabeza) av.cabeza.scale.setScalar(fp ? 0.001 : 1);
    av.raiz.position.copy(yo.pos); av.raiz.rotation.y = yo.yaw;
    seguir(dt);
    let online = 1;
    for (const r of otros.values()) {
      if (now - r.t > 7000) { if (r.av) esc3.remove(r.av.raiz); r.cartel.remove(); otros.delete(r.id); continue; } online++;
      const k = 1 - Math.exp(-dt * 10); r.pos.lerp(r.meta, k); let dy = r.yawM - r.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.yaw += dy * k;
      if (r.av) { poner(r.av, r.av.acc[r.anim] ? r.anim : 'quieto'); const a = r.av.acc[r.av.actual]; if (a && !UNA_VEZ.has(r.av.actual)) a.timeScale = r.k; r.av.mixer.update(dt); r.av.raiz.position.copy(r.pos); r.av.raiz.rotation.y = r.yaw; }
    }
    $('.m-online span').textContent = online;
    for (const j of salvajes) pasear(j, dt);
    aspas.rotation.z -= dt * 0.55; if (carrusel) carrusel.rotation.y += dt * 0.35;
    aguaM.material.uniforms.t.value = t; pastoM.material.uniforms.t.value = t; pastoM.material.uniforms.centro.value.set(yo.pos.x, yo.pos.z);
    for (const n of nubes) { n.position.x += dt * 1.6; if (n.position.x > 700) n.position.x = -700; }
    for (const q of polvo) { if (q.t > 0.8) { q.s.visible = false; continue; } q.t += dt; q.s.position.y += dt * 0.5; q.s.scale.setScalar(0.3 + q.t * 1.3); q.s.material.opacity = 0.65 * (1 - q.t / 0.8); }
    sol.position.copy(yo.pos).addScaledVector(sd, 100); sol.target.position.copy(yo.pos); sol.target.updateMatrixWorld();
    camara(dt);
    publicar(t);
    ren.render(esc3, cam);
    carteles(); hud(t);
  }
  function moverme(dt) {
    let ix = pal.x, iy = pal.y; if (teclas.has('KeyW') || teclas.has('ArrowUp')) iy -= 1; if (teclas.has('KeyS') || teclas.has('ArrowDown')) iy += 1; if (teclas.has('KeyA') || teclas.has('ArrowLeft')) ix -= 1; if (teclas.has('KeyD') || teclas.has('ArrowRight')) ix += 1;
    const l = Math.min(1, Math.hypot(ix, iy)), fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    const dir = new V3(rx * ix - fx * iy, 0, rz * ix - fz * iy); if (dir.lengthSq() > 1e-6) dir.normalize();
    if (l > 0.1 && yo.gesto) { yo.gesto = null; }
    // agacharse (quieto) o deslizarse (corriendo)
    yo.deslCd -= dt; const vh0 = Math.hypot(yo.vel.x, yo.vel.z);
    if (quiereDesl) { if (yo.suelo && vh0 > 3 && yo.deslCd <= 0) { yo.desl = 0.75; yo.deslCd = 1.0; yo.deslV = vh0 * 1.25; yo.deslDir = dir.lengthSq() > 0 ? dir.clone() : new V3(Math.sin(yo.yaw), 0, Math.cos(yo.yaw)); sfx('boton'); } else if (yo.suelo && vh0 <= 3) yo.agachado = !yo.agachado; }
    quiereDesl = false;
    // velocidad: caminar con la palanca a medias, correr a fondo (agachado: despacio)
    const prof = AGUA - altura(yo.pos.x, yo.pos.z), mojado = prof > 0.25;
    let v = l < 0.62 ? l / 0.62 * 2.1 : lerp(2.1, 5.6, (l - 0.62) / 0.38); if (yo.agachado) v = l * 1.5; if (mojado) v *= 0.6;
    let vx = dir.x * v, vz = dir.z * v;
    if (yo.desl > 0) { yo.desl -= dt; const k = cl(yo.desl / 0.75), s = lerp(2.2, yo.deslV, k * k); vx = yo.deslDir.x * s; vz = yo.deslDir.z * s; if (Math.random() < 0.5) soltar(yo.pos); }
    const ka = 1 - Math.exp(-dt * (yo.suelo ? 11 : 2.5)); yo.vel.x = lerp(yo.vel.x, vx, ka); yo.vel.z = lerp(yo.vel.z, vz, ka);
    if (quiereSalto && yo.suelo) { yo.vel.y = 6.2; yo.suelo = false; yo.agachado = false; yo.desl = 0; sfx('salto'); poner(av, 'aire', 0.12); }
    quiereSalto = false; yo.vel.y -= 19 * dt;
    // el paso: no se mete en el agua honda ni sale del mapa; empuja los árboles, las casas y las piedras
    const nx = yo.pos.x + yo.vel.x * dt, nz = yo.pos.z + yo.vel.z * dt;
    if (AGUA - altura(nx, nz) < 1.15 && Math.hypot(nx, nz) < BORDE) { yo.pos.x = nx; yo.pos.z = nz; } else { yo.vel.x *= 0.2; yo.vel.z *= 0.2; }
    empujar(yo.pos, 0.38);
    yo.pos.y += yo.vel.y * dt;
    const h = altura(yo.pos.x, yo.pos.z), antes = yo.suelo;
    if (yo.pos.y <= h + 0.02 && yo.vel.y <= 0) { yo.pos.y = h; yo.vel.y = 0; yo.suelo = true; if (!antes) { yo.aterrizo = 0.25; soltar(yo.pos); soltar(yo.pos); } }
    else if (yo.suelo && yo.pos.y - h < 0.45 && yo.vel.y <= 0) { yo.pos.y = h; yo.vel.y = 0; }
    else yo.suelo = false;
    if (mojado && Math.random() < Math.hypot(yo.vel.x, yo.vel.z) * dt * 3) soltar(new V3(yo.pos.x, AGUA, yo.pos.z), '#ffffff');
    // hacia dónde mira el cuerpo: en primera persona, adonde mirás; en tercera, adonde va
    const vh = Math.hypot(yo.vel.x, yo.vel.z);
    if (fp) yo.yaw = camYaw + Math.PI;
    else if (vh > 0.3) { const q = Math.atan2(yo.vel.x, yo.vel.z); let d = q - yo.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yo.yaw += d * Math.min(1, dt * 11); }
    // la animación del juego que toca
    let n, ts = 1;
    if (!yo.suelo) n = 'aire';
    else if (yo.desl > 0) n = 'agachado';
    else if (yo.agachado) { n = vh > 0.25 ? 'agachado_caminar' : 'agachado'; ts = vh / av.vel.agachado_caminar; }
    else if (vh < 0.2) n = yo.gesto || 'quieto';
    else if (vh < 3.0) { n = 'caminar'; ts = vh / av.vel.caminar; }
    else { n = 'correr'; ts = vh / av.vel.correr; }
    poner(av, n, n === 'aire' ? 0.12 : 0.22); const a = av.acc[av.actual]; if (a && (n === 'caminar' || n === 'correr' || n === 'agachado_caminar')) a.timeScale = cl(ts, 0.5, 1.6); else if (a) a.timeScale = 1;
    if (yo.gesto && UNA_VEZ.has(yo.gesto) && a && !a.isRunning() && av.actual === yo.gesto) yo.gesto = null;
    // caer: se aplasta un poco al tocar el piso
    yo.aterrizo = Math.max(0, yo.aterrizo - dt); const sq = 1 - Math.sin(yo.aterrizo / 0.25 * Math.PI) * 0.06; av.raiz.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  }
  function seguir(dt) {
    if (!mio) return;
    const ox = Math.sin(yo.yaw + 2.3) * 1.5, oz = Math.cos(yo.yaw + 2.3) * 1.5, meta = new V3(yo.pos.x + ox, 0, yo.pos.z + oz), d = new V3(meta.x - mio.pos.x, 0, meta.z - mio.pos.z), l = d.length();
    if (l > 25) { mio.pos.set(meta.x, altura(meta.x, meta.z), meta.z); }
    const anda = l > 0.35; if (anda) { const v = Math.min(l * 2.4, 7.5); mio.pos.addScaledVector(d.normalize(), Math.min(l, v * dt)); let dy = Math.atan2(d.x, d.z) - mio.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); mio.yaw += dy * Math.min(1, dt * 8); }
    else { let dy = yo.yaw - mio.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); mio.yaw += dy * Math.min(1, dt * 3); }
    empujar(mio.pos, 0.3); mio.pos.y = Math.max(altura(mio.pos.x, mio.pos.z), AGUA - 0.3);
    mio.hop = anda ? mio.hop + dt * 11 : 0;
    mio.raiz.position.copy(mio.pos); mio.raiz.position.y += Math.abs(Math.sin(mio.hop)) * 0.16; mio.raiz.rotation.y = mio.yaw;
    animJb(mio, anda, dt);
  }
  function animJb(j, anda, dt) {
    const quiero = anda ? 'correr' : (j.acc.hablar ? 'hablar' : null);
    if (j.clip !== quiero) { if (j.clip && j.acc[j.clip]) j.acc[j.clip].fadeOut(0.2); if (quiero && j.acc[quiero]) j.acc[quiero].reset().fadeIn(0.2).play(); j.clip = quiero; }
    if (quiero && j.acc[quiero]) j.acc[quiero].timeScale = anda ? 1.2 : 0.3; j.mixer.update(dt);
  }
  function pasear(j, dt) {
    if (!j.meta) { j.espera -= dt; if (j.espera <= 0) { for (let k = 0; k < 6; k++) { const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 14, x = j.casa.x + Math.sin(a) * r, z = j.casa.z + Math.cos(a) * r; if (altura(x, z) > 1.2) { j.meta = new V3(x, 0, z); break; } } j.espera = 1; } }
    let anda = false;
    if (j.meta) { const d = new V3(j.meta.x - j.pos.x, 0, j.meta.z - j.pos.z), l = d.length(); if (l < 0.4) { j.meta = null; j.espera = 2 + Math.random() * 5; } else { anda = true; j.pos.addScaledVector(d.normalize(), Math.min(l, 1.7 * dt)); let dy = Math.atan2(d.x, d.z) - j.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); j.yaw += dy * Math.min(1, dt * 6); } }
    // (te miran si pasás cerca)
    const dyo = j.pos.distanceTo(yo.pos); if (!anda && dyo < 6) { let dy = Math.atan2(yo.pos.x - j.pos.x, yo.pos.z - j.pos.z) - j.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); j.yaw += dy * Math.min(1, dt * 4); }
    empujar(j.pos, 0.3); j.pos.y = altura(j.pos.x, j.pos.z);
    if (j.av) { j.av.hop = anda ? (j.av.hop || 0) + dt * 10 : 0; j.av.raiz.position.copy(j.pos); j.av.raiz.position.y += Math.abs(Math.sin(j.av.hop)) * 0.12; j.av.raiz.rotation.y = j.yaw; animJb(j.av, anda, dt); }
  }
  function camara(dt) {
    if (fp) {
      // (los ojos: la cabeza del personaje, un poco adelante; mira con el arrastre)
      let ojo; if (av.cabeza) { av.raiz.updateMatrixWorld(true); ojo = av.cabeza.getWorldPosition(new V3()); } else ojo = yo.pos.clone().add(new V3(0, 1.62, 0));
      const f = new V3(-Math.sin(camYaw) * Math.cos(camPitch), -Math.sin(camPitch), -Math.cos(camYaw) * Math.cos(camPitch));
      ojo.add(new V3(f.x, 0, f.z).normalize().multiplyScalar(0.24)); ojo.y += 0.13; cam.position.copy(ojo); cam.lookAt(ojo.clone().add(f)); cam.near = 0.04; cam.updateProjectionMatrix();
      return;
    }
    camAuto -= dt; const vh = Math.hypot(yo.vel.x, yo.vel.z);
    if (camAuto <= 0 && vh > 1) { let d = (yo.yaw + Math.PI) - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * Math.min(1, dt * 1.4); }
    const dist = innerWidth > innerHeight ? 4.0 : 4.8;
    mirar.copy(yo.pos); mirar.y += yo.agachado || yo.desl > 0 ? 1.05 : 1.45;
    vista.set(Math.sin(camYaw) * Math.cos(camPitch), Math.sin(camPitch), Math.cos(camYaw) * Math.cos(camPitch));
    cam.position.copy(mirar).addScaledVector(vista, dist);
    const hc = altura(cam.position.x, cam.position.z) + 0.35; if (cam.position.y < hc) cam.position.y = hc;
    cam.lookAt(mirar); if (cam.near !== 0.1) { cam.near = 0.1; cam.updateProjectionMatrix(); }
  }
  function carteles() {
    const w = innerWidth, h = innerHeight;
    const pon = (el, pos, alto, vis = true) => { if (!vis) { el.style.display = 'none'; return; } pv.copy(pos); pv.y += alto; const d = pv.distanceTo(cam.position); pv.project(cam);
      if (pv.z > 1 || d > 40 || Math.abs(pv.x) > 1.15 || Math.abs(pv.y) > 1.15) { el.style.display = 'none'; return; }
      el.style.display = ''; el.style.transform = `translate(${((pv.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-pv.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-100%) scale(${cl(8 / d, 0.55, 1.1).toFixed(3)})`; };
    pon(miCartel, yo.pos, 2.15, !fp);
    if (cartelMio) pon(cartelMio, mio.pos, mio.alto + 0.35);
    for (const r of otros.values()) pon(r.cartel, r.pos, 2.15, !!r.av);
    for (const j of salvajes) pon(j.cartel, j.pos, 1.05, !!j.av);
  }
  raf = requestAnimationFrame(cuadro);
  aviso('Arrastrá para mirar · el botón del ojo cambia la cámara', 3800);

  function cerrar() {
    if (cerrado) return; cerrado = true; cancelAnimationFrame(raf);
    for (const f of limpieza) { try { f(); } catch { /* nada */ } }
    esc3.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
    ren.dispose(); try { ren.forceContextLoss(); } catch { /* nada */ }
    dom.remove(); MUELLES.length = 0; GRI.clear();
    if (o.alSalir) o.alSalir(); resolver(true);
  }
  return { cerrar, fin };
}
