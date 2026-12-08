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
import { aldea } from './casas.js';
import { esSprite8, cargarSprite8 } from '../sprite8.js';
import { Pelea, CSS_PELEA } from './pelea.js';

const V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, suave = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
const BASE = new URL('./', import.meta.url).href, APP = new URL('../', import.meta.url).href, TEX = APP + 'traidor/lob/tex/';
const BROKER = 'wss://broker.emqx.io:8084/mqtt', SALA = 'jbuddys_mundo_v1';
export const PERSONAJES = [['Hero', 'Hero'], ['Jean', 'Jean'], ['Business', 'Ejecutivo'], ['Engineer', 'Ingeniero'], ['PilotFemale', 'Piloto'],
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
  vs: '<svg viewBox="0 0 24 24"><path d="M13.5 2 5 13.2h5.6L9.4 22 19 10.2h-5.8z" fill="currentColor"/></svg>',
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
#mundo [hidden]{display:none!important}
#mundo .m-hoja p{margin:-4px 0 10px;font-size:12px;opacity:.75;font-weight:600}
#mundo .m-lista{grid-template-columns:repeat(auto-fill,minmax(88px,1fr))}
#mundo .m-lista button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 4px 8px}
#mundo .m-lista img{width:100%;aspect-ratio:4/5;object-fit:cover;object-position:50% 20%;border-radius:10px;background:linear-gradient(#bfe0ff,#e8f3ff)}
#mundo .m-lista button.sel{box-shadow:0 0 0 2px #fff,0 6px 18px rgba(0,0,0,.2)}
#mundo .m-retar{position:absolute;left:50%;bottom:calc(132px + var(--sb));transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:11px 18px 11px 14px;border-radius:22px;font-weight:900;font-size:15px;animation:mRetar 1.4s ease-in-out infinite}
#mundo .m-retar svg{width:20px;height:20px;color:#ffe37a;filter:drop-shadow(0 0 6px rgba(255,220,80,.8))}
@keyframes mRetar{50%{box-shadow:var(--sombra),0 0 0 6px rgba(255,255,255,.12)}}
#mundo .m-invit{position:absolute;left:50%;top:calc(96px + var(--sa));transform:translateX(-50%);width:min(86vw,320px);padding:14px;border-radius:18px;font-size:14px;font-weight:700;text-align:center}
#mundo .m-fila{display:flex;gap:8px;justify-content:center;margin-top:10px}#mundo .m-fila button{padding:9px 16px;border-radius:12px;font-weight:900;background:rgba(255,255,255,.2)}#mundo .m-fila .si{background:#fff;color:#1d4f8f}
#mundo.peleando .m-palanca,#mundo.peleando .m-salto,#mundo.peleando .m-desl,#mundo.peleando .m-cam,#mundo.peleando .m-ges,#mundo.peleando .m-arco,#mundo.peleando .m-pj,#mundo.peleando .m-hoja,#mundo.peleando .m-brujula,#mundo.peleando .m-online,#mundo.peleando .m-mapa,#mundo.peleando .m-casa,#mundo.peleando .m-retar{display:none}
#mundo .m-b{will-change:transform}#mundo .m-b:after{content:'';position:absolute;inset:-1px;border-radius:inherit;background:linear-gradient(160deg,rgba(255,255,255,.35),rgba(255,255,255,0) 45%);pointer-events:none}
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
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(), c = new THREE.Color(), ims = [];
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
    grupo.add(im); ims.push(im);
  }
  return ims;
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
const HUESOS = ['Hips', 'Head', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
async function personaje(skin) {
  const g = await glb(BASE + 'pj/' + skin + '.glb'), esc = SU.clone(g.scene), raiz = new THREE.Group(), cuerpo = new THREE.Group(); cuerpo.add(esc); raiz.add(cuerpo);
  esc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(esc), acc = {};
  for (const c of g.animations) { const a = mixer.clipAction(c); if (UNA_VEZ.has(c.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } acc[c.name] = a; }
  const h = {}; esc.traverse((o) => { if (!o.isBone) return; for (const n of HUESOS) if (!h[n] && new RegExp('(^|[:_ ]|mixamorig)' + n + '$').test(o.name)) h[n] = o; });
  const av = { raiz, cuerpo, mixer, acc, h, cabeza: h.Head || null, actual: null, skin, vel: (g.parser.json.extras && g.parser.json.extras.vel) || { caminar: 1.7, correr: 5.2, agachado_caminar: 1.4 } };
  poner(av, 'quieto', 0); return av;
}
function poner(av, n, fade = 0.22) {
  if (av.actual === n || !av.acc[n]) return;
  const a = av.acc[n], b = av.acc[av.actual]; a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.fadeIn(fade).play(); if (b) b.fadeOut(fade); av.actual = n;
}
// el deslizamiento de CoD de JXMod (nat_juego.rs, desliz_pose y cuerpo_base): el cuerpo echado 0,55 rad para atrás sobre la
// cadera y bajado; la pierna de adelante estirada casi pegada al piso, la otra doblada por debajo con la rodilla abajo, la
// mano izquierda cerca del piso, la derecha adelante para equilibrar y la cabeza mirando adelante
const _a = new V3(), _b = new V3(), _c = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _I = new THREE.Quaternion(), EJE_Y = new V3(0, 1, 0);
function deslizPose(av, k, yaw) {
  const a = -0.55 * k, c = Math.cos(a), s = Math.sin(a), pv = 0.95;
  av.cuerpo.rotation.x = a; av.cuerpo.position.set(0, pv - pv * c - 0.87 * k, -pv * s);
  if (k < 0.03) return; av.raiz.updateMatrixWorld(true);
  const ap = (n, hijo, d) => { const b = av.h[n], ch = av.h[hijo]; if (!b || !ch) return;
    const ahora = ch.getWorldPosition(_a).sub(b.getWorldPosition(_b)).normalize(), quiero = _c.set(d[0], d[1], d[2]).normalize().applyAxisAngle(EJE_Y, yaw);
    const dq = _q.setFromUnitVectors(ahora, quiero); _q2.copy(_I).slerp(dq, k); b.getWorldQuaternion(_q3); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
    b.quaternion.copy(pq.multiply(_q2.multiply(_q3))); b.updateMatrixWorld(true); };
  ap('RightUpLeg', 'RightLeg', [0, -0.34, 0.94]); ap('RightLeg', 'RightFoot', [0, -0.26, 0.97]);
  ap('LeftUpLeg', 'LeftLeg', [0, -0.71, 0.71]); ap('LeftLeg', 'LeftFoot', [0, -0.15, -0.99]);
  ap('RightArm', 'RightForeArm', [0, -0.64, 0.77]); ap('RightForeArm', 'RightHand', [0, 0.1, 0.99]);
  ap('LeftArm', 'LeftForeArm', [0, -0.9, -0.43]); ap('LeftForeArm', 'LeftHand', [0, -0.95, -0.3]);
  if (av.h.Head) { const b = av.h.Head; b.getWorldQuaternion(_q3); const dq = _q.setFromAxisAngle(_a.set(1, 0, 0).applyAxisAngle(EJE_Y, yaw), 0.2 * k); const pq = b.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(dq.multiply(_q3))); }
}

// ---------- el Mundo ----------
export async function abrirMundo(o) {
  // o: { mascota: { id, nombre, glb, fase, nv, fu, df }, salvajes: [{ id, nombre, glb, f }], sfx(nombre), ganar(), alSalir() }
  if (!document.getElementById('mundo-css')) { const st = document.createElement('style'); st.id = 'mundo-css'; st.textContent = CSS + CSS_PELEA; document.head.appendChild(st); }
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
    <button class="m-retar m-v" hidden>${SVG.vs}<span></span></button>
    <div class="m-invit m-v" hidden></div>
    <div class="m-aviso m-v"></div>
    <div class="m-hoja m-v"><h3>Tu personaje</h3><p>Personajes de JXMod con sus animaciones</p><div class="m-lista"></div></div>
    <div class="m-carga"><div>Entrando al Mundo JBuddys<div class="m-barra"><i></i></div><p>Un mundo abierto con personajes de JXMod</p></div></div>`;
  const R = o.render || null; // (render: el mundo sin interfaz, 1080×1920, con la cámara y los controles del guion)
  if (!R) document.body.appendChild(dom);
  const $ = (s) => dom.querySelector(s), canvas = $('canvas');
  const sfx = (n) => { try { o.sfx && o.sfx(n); } catch { /* sin sonido */ } };
  const aviso = (t, ms = 2600) => { const a = $('.m-aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('on'), ms); };
  let cargado = 0; const TOTAL = 12, prog = () => { cargado++; $('.m-barra i').style.width = Math.min(100, cargado / TOTAL * 100).toFixed(0) + '%'; };
  let cerrado = false, raf = 0; const limpieza = [];
  let resolver; const fin = new Promise((ok) => { resolver = ok; });

  // ---------- el giro: la pantalla del celu puede estar trabada en vertical; con el sensor se gira el mundo igual ----------
  let girado = 0; const VW = () => (R ? R.w : girado ? innerHeight : innerWidth), VH = () => (R ? R.h : girado ? innerWidth : innerHeight);
  const pt = (t) => { const x = t.clientX, y = t.clientY; return girado > 0 ? [y, innerWidth - x] : girado < 0 ? [innerHeight - y, x] : [x, y]; };

  const ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(R ? 1 : Math.min(1.6, devicePixelRatio || 1)); ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.0;
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  const esc3 = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.05, 2000);
  const sd = new V3(0.55, 0.42, -0.4).normalize();
  esc3.add(cielo(sd)); esc3.fog = new THREE.Fog('#d3e2ea', 70, 430);
  esc3.add(new THREE.HemisphereLight('#cfe6ff', '#6f7d4e', 1.25));
  const sol = new THREE.DirectionalLight('#fff1dc', 2.6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 220 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04; esc3.add(sol, sol.target);
  await new Promise((r) => setTimeout(r, 30));
  const suelo = terreno(); esc3.add(suelo); prog();
  const aguaM = agua(sd); esc3.add(aguaM);
  const mundo = new THREE.Group(); esc3.add(mundo);
  const vegIM = vegetacion(mundo); prog();
  // (en una pelea se sacan los árboles y piedras de alrededor para que no tapen la cámara)
  const despejar = (c, r) => { const m = new THREE.Matrix4(), cero = new THREE.Matrix4().makeScale(0, 0, 0), p = new V3(), g = [];
    for (const im of vegIM) { for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); p.setFromMatrixPosition(m); if (Math.hypot(p.x - c.x, p.z - c.z) < r) { g.push([im, i, m.clone()]); im.setMatrixAt(i, cero); } } im.instanceMatrix.needsUpdate = true; }
    return () => { for (const [im, i, mm] of g) { im.setMatrixAt(i, mm); im.instanceMatrix.needsUpdate = true; } }; };
  const texs = { yeso: tex('lobby_yeso.jpg'), techo: tex('lobby_techo.jpg'), madera: tex('lobby_madera.jpg'), madera_b: tex('lobby_madera_blanca.jpg'), ventana: tex('lobby_ventana.jpg'), piedra: tex('lobby_piedra.jpg') };
  const pastoM = pasto(tex('lobby_hierba.png', false)); esc3.add(pastoM);
  { const t = tex('lobby_adoquin.jpg'); t.repeat.set(9, 9); const p = new THREE.Mesh(new THREE.CircleGeometry(17, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
    p.position.y = ALDEA_Y + 0.03; p.receiveShadow = true; mundo.add(p); }
  const espera = [];
  espera.push(adorno('fuente', 2.8, 0, 0, 0, mundo, prog).then((r) => colisor({ x: 0, z: 0, r: r.ancho * 0.48 })));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.26, x = Math.sin(a) * 8.6, z = Math.cos(a) * 8.6;
    espera.push(adorno('banco', 0.95, x, z, a + Math.PI, mundo, () => {}).then(() => colisor({ x, z, hx: 0.95, hz: 0.35, a: a + Math.PI })));
    const b = a + Math.PI / 6, fx = Math.sin(b) * 14.5, fz = Math.cos(b) * 14.5; espera.push(adorno('farol_v', 3.6, fx, fz, 0, mundo, () => {}).then(() => colisor({ x: fx, z: fz, r: 0.25 }))); }
  prog();
  espera.push(adorno('glorieta', 6.2, -21, 9, 0.5, mundo, prog).then((r) => { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; colisor({ x: -21 + Math.sin(a) * r.ancho * 0.43, z: 9 + Math.cos(a) * r.ancho * 0.43, r: 0.28 }); } }));
  espera.push(adorno('piano', 1.35, -21, 9, 0.5 + Math.PI, mundo, () => {}).then(() => colisor({ x: -21, z: 9, r: 0.9 })));
  espera.push(adorno('puesto', 3.2, 16, 13, -2.3, mundo, prog).then((r) => colisor({ x: 16, z: 13, r: r.ancho * 0.42 })));
  espera.push(adorno('puesto', 3.2, 20, 6, -2.0, mundo, () => {}).then((r) => colisor({ x: 20, z: 6, r: r.ancho * 0.42 })));
  let carrusel = null; espera.push(adorno('carrusel', 6.5, 21, -15, 0, mundo, prog).then((r) => { carrusel = r.m; colisor({ x: 21, z: -15, r: r.ancho * 0.46 }); }));
  const { humos } = aldea(mundo, texs, colisor, altura);
  const aspas = molino(mundo, texs); muelle(mundo, texs);
  const tNube = new THREE.CanvasTexture(lienzo(128, 64, (g) => { for (let i = 0; i < 9; i++) { const x = 20 + Math.random() * 88, y = 28 + Math.random() * 14, r = 14 + Math.random() * 16, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); } }));
  const nubes = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tNube, transparent: true, depthWrite: false, fog: false, opacity: 0.85 }));
    const a = Math.random() * Math.PI * 2, r = 250 + Math.random() * 450; s.position.set(Math.sin(a) * r, 120 + Math.random() * 90, Math.cos(a) * r); s.scale.set(140 + Math.random() * 120, 55 + Math.random() * 30, 1); esc3.add(s); nubes.push(s); }
  const D = await fetch(BASE + 'movs.json').then((r) => r.json()).catch(() => null); prog();

  // ---------- yo ----------
  let skin = o.skin || guardado('jb_mundo_pj', 'Hero'); if (!PERSONAJES.some((p) => p[0] === skin)) skin = 'Hero';
  let av = await personaje(skin); prog(); esc3.add(av.raiz);
  const yo = { pos: new V3(0, ALDEA_Y, 21), vel: new V3(), yaw: Math.PI, suelo: true, desl: 0, deslK: 0, deslCd: 0, agachado: false, aterrizo: 0, gesto: null };
  yo.pos.y = altura(yo.pos.x, yo.pos.z);
  // (los JBuddys en 2.5D —Vick— son una lámina de fotos: se cargan cada vez —no se clonan— y, como son una persona de
  // proporciones reales y no un chibi cabezón, van un poco más altos para que no se vean chiquitos)
  async function jbuddy(ruta, alto = 0.78) {
    const s8 = esSprite8(ruta); if (s8) alto *= 1.45;
    const g = s8 ? await cargarSprite8(APP + ruta) : await glb(APP + ruta), m = s8 ? g.scene : SU.clone(g.scene); m.updateMatrixWorld(true);
    m.traverse((x) => { if (x.isSkinnedMesh) { x.skeleton.update(); x.computeBoundingBox(); } if (x.isMesh) { x.castShadow = true; x.frustumCulled = false; } });
    const b = new THREE.Box3().setFromObject(m, true), s = b.getSize(new V3()), c = b.getCenter(new V3()), k = alto / Math.max(1e-3, s.y);
    m.position.sub(new V3(c.x, b.min.y, c.z)); const cuerpo = new THREE.Group(); cuerpo.add(m); cuerpo.scale.setScalar(k); const raiz = new THREE.Group(); raiz.add(cuerpo);
    const mixer = new THREE.AnimationMixer(m), acc = {}; for (const a of g.animations) acc[a.name] = mixer.clipAction(a);
    return { raiz, cuerpo, mixer, acc, alto, pos: new V3(), yaw: 0, hop: 0, clip: null };
  }
  const M = o.mascota || {}, miInfo = () => ({ id: M.id, n: M.nombre || 'JBuddy', f: cl((M.fase | 0) - 1, 0, 2), nv: M.nv | 0 || 1, fu: M.fu | 0, df: M.df | 0, a: M.glb });
  let mio = null; try { if (M.glb) { mio = await jbuddy(M.glb); mio.pos.set(1.4, 0, 22.5); mio.pos.y = altura(mio.pos.x, mio.pos.z); esc3.add(mio.raiz); } } catch { mio = null; }
  prog();
  await Promise.all(espera.map((p) => p.catch(() => {}))); prog();

  // ---------- carteles ----------
  const capa = $('.m-carteles');
  function cartel(tag, clase, nom) { const d = document.createElement('div'); d.className = 'm-cartel'; d.innerHTML = `${tag ? `<span class="${clase}">${esc(tag)}</span>` : ''}<b>${esc(nom)}</b>`; capa.appendChild(d); return d; }
  let nombre = guardado('jb_mundo_nombre', '');
  const miCartel = cartel('RezonaUser', '', nombre || 'Vos'), cartelMio = mio ? cartel('JBuddy', 'jb', M.nombre || 'Tu JBuddy') : null;
  const salvajes = [], cargasSalv = []; semilla = 1234;
  for (const s of (o.salvajes || []).slice(0, 10)) {
    let x = 0, z = 0; for (let k = 0; k < 40; k++) { const a = azar() * Math.PI * 2, r = 55 + azar() * 120; x = Math.sin(a) * r; z = Math.cos(a) * r; if (altura(x, z) > 1.5) break; }
    const nv = 1 + ((azar() * 14) | 0) + (s.f | 0) * 6;
    if (s.pos) { x = s.pos[0]; z = s.pos[1]; }
    const j = { info: { id: s.id, n: s.nombre, f: s.f | 0, nv, fu: nv * 2, df: nv * 2, a: s.glb }, nombre: s.nombre, pos: new V3(x, altura(x, z), z), casa: new V3(x, 0, z), meta: null, espera: azar() * 3, yaw: azar() * 6, av: null, cartel: cartel('Salvaje · Nv ' + nv, 'salv', s.nombre) };
    salvajes.push(j); cargasSalv.push(jbuddy(s.glb, 0.7).then((a) => { if (cerrado) return; j.av = a; esc3.add(a.raiz); }).catch(() => {}));
  }

  // ---------- controles ----------
  const pal = { id: null, x: 0, y: 0, cx: 0, cy: 0 }, giro = { id: null, lx: 0, ly: 0 };
  let camYaw = 0, camPitch = 0.28, camAuto = 0, fp = false, quiereSalto = false, quiereDesl = false;
  const pz = $('.m-palanca'), arco = $('.m-arco'), hoja = $('.m-hoja');
  const enUI = (e) => e.target.closest('button,.m-hoja,.m-nombre,.m-invit,input');
  function abajo(e) {
    if (enUI(e) || pelea) return; arco.classList.remove('on'); hoja.classList.remove('on');
    for (const t of e.changedTouches || [e]) {
      const id = t.identifier ?? 'm', [x, y] = pt(t);
      if (pal.id === null && x < VW() * 0.45 && y > VH() * 0.3) { pal.id = id; pal.cx = x; pal.cy = y; pal.x = pal.y = 0; pz.style.left = x + 'px'; pz.style.top = y + 'px'; pz.classList.add('on'); }
      else if (giro.id === null) { giro.id = id; giro.lx = x; giro.ly = y; }
    }
  }
  function mueve(e) {
    for (const t of e.changedTouches || [e]) {
      const id = t.identifier ?? 'm', [x, y] = pt(t);
      if (id === pal.id) { const dx = x - pal.cx, dy = y - pal.cy, l = Math.hypot(dx, dy), r = 50, k = l > r ? r / l : 1; pal.x = dx * k / r; pal.y = dy * k / r; pz.firstElementChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
      else if (id === giro.id) { camYaw -= (x - giro.lx) * 0.0065; camPitch = cl(camPitch + (y - giro.ly) * 0.0048, fp ? -1.2 : -0.12, fp ? 1.25 : 1.1); giro.lx = x; giro.ly = y; camAuto = 2; }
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
  const lista = $('.m-lista');
  const pintarLista = () => { lista.innerHTML = PERSONAJES.map(([k, n]) => `<button data-s="${k}" class="${k === skin ? 'sel' : ''}"><img src="${BASE}pj/${k}.webp" alt="" loading="lazy"><span>${esc(n)}</span></button>`).join(''); };
  pintarLista();
  $('.m-pj').addEventListener('click', () => { sfx('boton'); hoja.classList.toggle('on'); arco.classList.remove('on'); });
  lista.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-s]'); if (!b || b.dataset.s === skin || pelea) return; sfx('boton');
    const nuevo = b.dataset.s; aviso('Cambiando de personaje…', 1200);
    try { const a = await personaje(nuevo); if (cerrado) return; esc3.remove(av.raiz); av = a; esc3.add(av.raiz); skin = nuevo; guardar('jb_mundo_pj', skin); pintarLista(); hoja.classList.remove('on'); ultE = -9; }
    catch { aviso('No se pudo cargar ese personaje'); }
  });
  function medir() {
    if (R) { ren.setSize(R.w, R.h, false); cam.aspect = R.w / R.h; cam.fov = 68; cam.updateProjectionMatrix(); return; }
    if (innerWidth > innerHeight) girado = 0;
    const W = innerWidth, H = innerHeight, w = VW(), h = VH();
    if (girado) Object.assign(dom.style, { inset: 'auto', left: '0px', top: '0px', width: w + 'px', height: h + 'px', transformOrigin: '0 0', transform: girado > 0 ? `translate(${W}px,0) rotate(90deg)` : `translate(0,${H}px) rotate(-90deg)` });
    else Object.assign(dom.style, { inset: '', left: '', top: '', width: '', height: '', transform: '' });
    ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w > h ? 55 : 68; cam.updateProjectionMatrix(); dom.classList.toggle('apaisado', w > h);
  }
  medir(); addEventListener('resize', medir); limpieza.push(() => removeEventListener('resize', medir));
  { // (el sensor: girado 1 = el celu acostado con la parte de arriba a la izquierda; -1 = a la derecha)
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent); let cand = 0, candT = 0;
    const mov = (e) => { const g = e.accelerationIncludingGravity; if (!g || g.x == null || innerWidth > innerHeight) return; let x = g.x, y = g.y; if (ios) { x = -x; y = -y; }
      let quiero = girado; if (Math.abs(x) > 6.2 && Math.abs(y) < 5) quiero = x > 0 ? 1 : -1; else if (Math.abs(y) > 6.2 && Math.abs(x) < 5) quiero = 0;
      if (quiero === girado) { cand = girado; return; } if (cand !== quiero) { cand = quiero; candT = performance.now(); } else if (performance.now() - candT > 380) { girado = quiero; medir(); } };
    addEventListener('devicemotion', mov); limpieza.push(() => removeEventListener('devicemotion', mov));
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') dom.addEventListener('touchend', () => { DeviceMotionEvent.requestPermission().catch(() => {}); }, { once: true });
  }

  // ---------- el mapa chico y la brújula ----------
  const mapaC = lienzo(256, 256, (g) => {
    const img = g.createImageData(256, 256);
    for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) {
      const x = (px + 0.5) / 256 * TAM - MIT, z = (py + 0.5) / 256 * TAM - MIT, h = altura(x, z), hx = altura(x + 2, z) - h, hz = altura(x, z + 2) - h, luz = cl(0.85 - hx * 0.25 + hz * 0.2, 0.45, 1.2);
      let c = h < AGUA ? [86, 160, 205] : h < 1.3 ? [222, 208, 160] : h > 52 ? [160, 156, 146] : [118 + h * 1.2, 176 - h * 0.5, 92];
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
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rumbo = Math.atan2(fx, -fz), W = bru.clientWidth;
    for (const m of marcas) {
      let a; if (m.dataset.a !== undefined) a = +m.dataset.a * Math.PI / 180; else { const l = LUGARES.find((x) => x[0] === m.dataset.l); a = Math.atan2(l[1] - yo.pos.x, -(l[2] - yo.pos.z)); }
      let d = a - rumbo; d = Math.atan2(Math.sin(d), Math.cos(d)); m.style.left = (W / 2 + d / (Math.PI / 2) * W * 0.5) + 'px'; m.style.display = Math.abs(d) < Math.PI / 1.7 ? '' : 'none';
    }
    if ((t * 8 | 0) !== hud.k) { hud.k = t * 8 | 0;
      const S = 224, e = S / 120; mg.clearRect(0, 0, S, S); mg.save(); mg.translate(S / 2, S / 2); mg.rotate(-rumbo); mg.scale(e, e);
      mg.drawImage(mapaC, -(yo.pos.x + MIT), -(yo.pos.z + MIT), TAM, TAM);
      mg.fillStyle = '#fff'; for (const r of otros.values()) { mg.beginPath(); mg.arc(r.pos.x - yo.pos.x, r.pos.z - yo.pos.z, 2.2, 0, 7); mg.fill(); }
      mg.fillStyle = '#7ee08a'; for (const j of salvajes) { mg.beginPath(); mg.arc(j.pos.x - yo.pos.x, j.pos.z - yo.pos.z, 1.8, 0, 7); mg.fill(); }
      mg.restore();
      mg.fillStyle = '#fff'; mg.strokeStyle = 'rgba(20,50,90,.6)'; mg.lineWidth = 2; mg.beginPath(); mg.moveTo(S / 2, S / 2 - 13); mg.lineTo(S / 2 + 9, S / 2 + 10); mg.lineTo(S / 2, S / 2 + 5); mg.lineTo(S / 2 - 9, S / 2 + 10); mg.closePath(); mg.fill(); mg.stroke();
    }
  }

  // ---------- online: el estado (/e) y las peleas (/a, con los mismos mensajes que JXMod) ----------
  const otros = new Map(), yoId = 'mj' + Math.random().toString(36).slice(2, 10);
  let red = null, ultE = -9, eAnt = '';
  const enviar = (k, d) => { if (red && red.vivo) red.publicar(SALA + '/a', JSON.stringify({ ...d, k, i: yoId })); };
  function alMensaje(tema, b) {
    let d; try { d = JSON.parse(txt(b)); } catch { return; }
    if (!d || typeof d.i !== 'string' || d.i === yoId || d.i.length > 24) return;
    if (tema === SALA + '/a') { if (typeof d.k === 'string' && d.k.startsWith('jbp') && d.para === yoId) alPelea(d.i, d.k, d); return; }
    if (tema !== SALA + '/e' || !Array.isArray(d.p)) return;
    const p = new V3(+d.p[0] || 0, +d.p[1] || 0, +d.p[2] || 0), s = PERSONAJES.some((x) => x[0] === d.s) ? d.s : 'Hero', nom = String(d.n || 'Jugador').slice(0, 16);
    let r = otros.get(d.i);
    if (!r) { r = { id: d.i, pos: p.clone(), meta: p, yaw: +d.y || 0, yawM: +d.y || 0, skin: null, av: null, jb: null, jbRuta: null, cartel: cartel('RezonaUser', '', nom), nombre: nom, t: 0 }; otros.set(d.i, r); }
    if (r.skin !== s && !r.cargando) { r.cargando = true; personaje(s).then((a) => { r.cargando = false; if (cerrado || !otros.has(r.id)) return; if (r.av) esc3.remove(r.av.raiz); r.av = a; r.skin = s; esc3.add(a.raiz); }).catch(() => { r.cargando = false; }); }
    const jbi = d.jb && typeof d.jb.a === 'string' && /^glb\/[\w./-]+\.glb$/.test(d.jb.a) ? d.jb : null; r.jbInfo = jbi;
    if (jbi && r.jbRuta !== jbi.a) { r.jbRuta = jbi.a; jbuddy(jbi.a).then((a) => { if (cerrado || !otros.has(r.id)) return; if (r.jb) esc3.remove(r.jb.raiz); r.jb = a; a.pos.copy(r.pos); esc3.add(a.raiz); }).catch(() => {}); }
    if (p.distanceTo(r.pos) > 20) r.pos.copy(p); r.meta = p; r.yawM = +d.y || 0; r.anim = typeof d.a === 'string' ? d.a : 'quieto'; r.k = +d.k || 1; r.t = performance.now(); r.enPelea = !!d.pe;
    if (nom !== r.nombre) { r.nombre = nom; r.cartel.querySelector('b').textContent = nom; }
  }
  if (!R && navigator.onLine !== false) { try { red = new Mqtt(BROKER, 'jbm_' + yoId, { alMensaje, alConectar: () => { red.suscribir(SALA + '/e'); red.suscribir(SALA + '/a'); } }); } catch { red = null; } }
  limpieza.push(() => { try { red && red.cerrar(); } catch { /* ya cerrado */ } });
  function publicar(t) {
    if (!red || !red.vivo || !nombre) return;
    const a = av.actual || 'quieto', k = av.acc[a] ? +av.acc[a].timeScale.toFixed(2) : 1;
    const e = { n: nombre, s: skin, p: [+yo.pos.x.toFixed(2), +yo.pos.y.toFixed(2), +yo.pos.z.toFixed(2)], y: +yo.yaw.toFixed(2), a, k, pe: pelea ? 1 : 0 };
    if (mio) e.jb = miInfo();
    const sj = JSON.stringify(e); if ((sj !== eAnt && t - ultE > 0.12) || t - ultE > 1.2) { red.publicar(SALA + '/e', JSON.stringify({ ...e, i: yoId })); eAnt = sj; ultE = t; }
  }

  // ---------- las peleas ----------
  let pelea = null, pedido = null, invit = null, cercano = null;
  const btnRetar = $('.m-retar'), cajaInv = $('.m-invit');
  btnRetar.addEventListener('click', () => {
    if (!cercano || pelea || pedido) return; sfx('boton');
    if (!mio) { aviso('Tu JBuddy todavía no puede pelear acá'); return; }
    if (cercano.salvaje) { empezar(cercano, true); return; }
    enviar('jbpp', { ...miInfo(), para: cercano.id }); pedido = { id: cercano.id, t: 20 }; aviso(`Le pediste pelear a ${cercano.nombre}`);
  });
  function alPelea(de, k, d) {
    const r = otros.get(de), nom = r ? r.nombre : 'Alguien';
    if (k === 'jbpp') { if (pelea || invit || pedido) { enviar('jbpr', { para: de, por: 'ocupado' }); return; } if (!mio) { enviar('jbpr', { para: de, por: 'sin' }); return; } invit = { de, nom, d, t: 20 }; mostrarInvit(); sfx('nivel'); }
    else if (k === 'jbpa') { if (!pedido || pedido.id !== de || pelea || !r) return; pedido = null; const c = Array.isArray(d.c) ? new V3(+d.c[0], +d.c[1], +d.c[2]) : null, e = Array.isArray(d.e) ? [+d.e[0], +d.e[1]] : null; if (!c || !e) return; empezar(r, false, d, { centro: c, eje: [-e[0], -e[1]], empiezoYo: d.pe !== false }); }
    else if (k === 'jbpr') { if (pedido && pedido.id === de) { pedido = null; aviso(d.por === 'sin' ? `${nom} no tiene su JBuddy listo` : d.por === 'ocupado' ? `${nom} está ocupado` : `${nom} no quiso pelear`); } }
    else if (pelea && pelea.rivalId === de) pelea.mensaje(k, d);
  }
  function mostrarInvit() {
    if (!invit) { cajaInv.hidden = true; return; }
    cajaInv.hidden = false; cajaInv.innerHTML = `<div><b>${esc(invit.nom)}</b> te reta con <b>${esc(invit.d.n || 'su JBuddy')}</b></div><div class="m-fila"><button class="si">Pelear</button><button class="no">Ahora no</button></div>`;
    cajaInv.querySelector('.si').onclick = () => { const v = invit; invit = null; mostrarInvit(); const r = otros.get(v.de); if (!r || !r.jb) { aviso(`${v.nom} ya no está`); return; }
      const e0 = new V3(yo.pos.x - r.pos.x, 0, yo.pos.z - r.pos.z); if (e0.lengthSq() < 0.01) e0.set(Math.sin(yo.yaw), 0, Math.cos(yo.yaw)); e0.normalize();
      const c = yo.pos.clone().add(r.pos).multiplyScalar(0.5); c.y = altura(c.x, c.z); const pe = Math.random() < 0.5;
      enviar('jbpa', { ...miInfo(), para: v.de, c: [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2)], e: [+e0.x.toFixed(3), +e0.z.toFixed(3)], pe });
      empezar(r, false, v.d, { centro: c, eje: [e0.x, e0.z], empiezoYo: !pe }); };
    cajaInv.querySelector('.no').onclick = () => { enviar('jbpr', { para: invit.de, por: 'no' }); invit = null; mostrarInvit(); };
  }
  const ocultos = [];
  function esconder(quedan) { const q = new Set(quedan), l = []; for (const c of esc3.children) if (!q.has(c) && !c.isLight && c.visible) { c.visible = false; l.push(c); } capa.style.visibility = 'hidden'; return () => { for (const c of l) c.visible = true; capa.style.visibility = ''; }; }
  function empezar(r, bot, info, arena) {
    if (pelea) return; const rivalJb = bot ? r.av : r.jb; if (!rivalJb) return;
    if (!arena) { const e0 = new V3(yo.pos.x - r.pos.x, 0, yo.pos.z - r.pos.z); if (e0.lengthSq() < 0.01) e0.set(1, 0, 0); e0.normalize(); const c = yo.pos.clone().add(r.pos).multiplyScalar(0.5); c.y = altura(c.x, c.z); arena = { centro: c, eje: [e0.x, e0.z], empiezoYo: true }; }
    dom.classList.add('peleando'); arco.classList.remove('on'); hoja.classList.remove('on'); pal.id = null; pal.x = pal.y = 0; pz.classList.remove('on'); btnRetar.hidden = true;
    if (fp) cambiarCam(); const restaurarVeg = despejar(arena.centro, 16); yo.gesto = null; yo.desl = 0; yo.agachado = false; poner(av, 'quieto');
    pelea = new Pelea({ D, esc3, cam, ren, dom, sfx, aviso, render: !!R, red: bot ? null : { publicar: enviar }, rivalId: r.id || 'bot', bot, altura, esconder, animEnt: (a, n) => poner(a, n),
      yo: { info: miInfo(), jb: mio, ent: av, nombre: nombre || 'Vos' }, rival: { info: bot ? r.info : { ...(info || r.jbInfo || {}), a: r.jbRuta }, jb: rivalJb, ent: bot ? null : r.av, nombre: bot ? 'Salvaje' : r.nombre }, arena,
      alFin: (gane) => { restaurarVeg(); pelea = null; dom.classList.remove('peleando'); yo.pos.copy(av.raiz.position); yo.yaw = av.raiz.rotation.y; yo.vel.set(0, 0, 0); camYaw = yo.yaw + Math.PI; canvas.style.filter = ''; canvas.style.transform = '';
        if (bot && gane) { r.pos.set(9e3, -50, 9e3); setTimeout(() => { r.pos.copy(r.casa); r.pos.y = altura(r.pos.x, r.pos.z); }, 25000); }
        if (gane && o.ganar) { try { const t = o.ganar(bot); if (t) aviso(t, 3200); } catch { /* nada */ } } } });
  }
  mostrarInvit();

  // ---------- el nombre (la primera vez) ----------
  if (!nombre && !R) {
    const c = document.createElement('div'); c.className = 'm-nombre m-v'; c.innerHTML = '<b>¿Cómo te ven los demás?</b><input maxlength="16" placeholder="Tu nombre" autocomplete="off"><button>Listo</button>';
    dom.appendChild(c); const inp = c.querySelector('input');
    const listo = () => { const v = inp.value.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 16); if (!v) { inp.focus(); return; } nombre = v; guardar('jb_mundo_nombre', v); miCartel.querySelector('b').textContent = v; c.remove(); sfx('boton'); };
    c.querySelector('button').addEventListener('click', listo); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') listo(); });
  }

  // ---------- polvo y humo ----------
  const tPolvo = new THREE.CanvasTexture(lienzo(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  const polvo = Array.from({ length: 40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tPolvo, color: '#eee6d6', transparent: true, depthWrite: false })); s.visible = false; esc3.add(s); return { s, t: 9, dur: 0.8, sube: 0.5, cre: 1.3 }; });
  let pi = 0; const soltar = (p, col = '#eee6d6', dur = 0.8, sube = 0.5, cre = 1.3, a = 0.65) => { const q = polvo[pi++ % polvo.length]; Object.assign(q, { t: 0, dur, sube, cre, a }); q.s.material.color.set(col); q.s.position.copy(p).add(new V3((Math.random() - 0.5) * 0.4, 0.12, (Math.random() - 0.5) * 0.4)); q.s.visible = true; };

  // ---------- cada cuadro ----------
  $('.m-carga').classList.add('fuera'); setTimeout(() => { const c = $('.m-carga'); if (c) c.remove(); }, 700);
  let tPrev = performance.now(), t = 0, tHumo = 0;
  const vista = new V3(), mirar = new V3(), pv = new V3();
  const ctl = { dir: null, l: 1, salto: false, desl: false, cam: null, camYaw: null, camPitch: null };
  function cuadro(now) {
    if (cerrado) return; raf = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now; if (document.hidden) return;
    paso(dt, now, true);
  }
  function paso(dt, now, dibujar) {
    t += dt;
    if (ctl.camYaw != null) camYaw = ctl.camYaw; if (ctl.camPitch != null) camPitch = ctl.camPitch;
    if (!pelea) moverme(dt); else if (UNA_VEZ.has(av.actual) && av.acc[av.actual] && !av.acc[av.actual].isRunning()) poner(av, 'quieto', 0.3);
    av.mixer.update(dt);
    yo.deslK += ((yo.desl > 0 ? 1 : 0) - yo.deslK) * Math.min(1, dt * (yo.desl > 0 ? 16 : 9));
    av.raiz.position.copy(yo.pos); av.raiz.rotation.y = yo.yaw; deslizPose(av, yo.deslK, yo.yaw);
    if (av.cabeza) av.cabeza.scale.setScalar(fp && !pelea ? 0.001 : 1);
    if (!pelea) seguir(dt);
    let online = 1;
    for (const r of otros.values()) {
      if (now - r.t > 7000) { if (r.av) esc3.remove(r.av.raiz); if (r.jb) esc3.remove(r.jb.raiz); r.cartel.remove(); otros.delete(r.id); continue; } online++;
      if (pelea && pelea.rivalId === r.id) { if (r.av) r.av.mixer.update(dt); continue; }
      const k = 1 - Math.exp(-dt * 10); r.pos.lerp(r.meta, k); let dy = r.yawM - r.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.yaw += dy * k;
      if (r.av) { poner(r.av, r.av.acc[r.anim] ? r.anim : 'quieto'); const a = r.av.acc[r.av.actual]; if (a && !UNA_VEZ.has(r.av.actual)) a.timeScale = r.k; r.av.mixer.update(dt); r.av.raiz.position.copy(r.pos); r.av.raiz.rotation.y = r.yaw; }
      if (r.jb && !r.enPelea) seguidor(r.jb, r.pos, r.yaw, dt);
    }
    $('.m-online span').textContent = online;
    for (const j of salvajes) if (!(pelea && pelea.o.rival.jb === j.av)) pasear(j, dt);
    aspas.rotation.z -= dt * 0.55; if (carrusel) carrusel.rotation.y += dt * 0.35;
    aguaM.material.uniforms.t.value = t; pastoM.material.uniforms.t.value = t; pastoM.material.uniforms.centro.value.set(yo.pos.x, yo.pos.z);
    for (const n of nubes) { n.position.x += dt * 1.6; if (n.position.x > 700) n.position.x = -700; }
    tHumo -= dt; if (tHumo <= 0) { tHumo = 0.35; for (const h of humos) if (h.distanceTo(yo.pos) < 120) soltar(h, '#e8e8ea', 3.2, 1.1, 2.4, 0.5); }
    for (const q of polvo) { if (q.t > q.dur) { q.s.visible = false; continue; } q.t += dt; q.s.position.y += dt * q.sube; q.s.position.x += dt * 0.3 * q.sube; q.s.scale.setScalar(0.3 + q.t * q.cre); q.s.material.opacity = q.a * (1 - q.t / q.dur); }
    sol.position.copy(pelea ? pelea.centro : yo.pos).addScaledVector(sd, 100); sol.target.position.copy(pelea ? pelea.centro : yo.pos); sol.target.updateMatrixWorld();
    if (pelea) pelea.paso(dt);
    else if (ctl.cam) { cam.position.copy(ctl.cam.pos); if (cam.fov !== (ctl.cam.fov || 60) || cam.near !== 0.1) { cam.fov = ctl.cam.fov || 60; cam.near = 0.1; cam.updateProjectionMatrix(); } cam.lookAt(ctl.cam.mira); }
    else { if (R && cam.fov !== 68) { cam.fov = 68; cam.updateProjectionMatrix(); } camara(dt); }
    if (!pelea) buscarRival();
    if (pedido && (pedido.t -= dt) <= 0) { pedido = null; aviso('No contestó'); }
    if (invit && (invit.t -= dt) <= 0) { invit = null; mostrarInvit(); }
    publicar(t);
    if (!dibujar) return;
    ren.render(esc3, cam);
    if (pelea) pelea.dibujarEncima();
    if (!R) { carteles(); hud(t); }
  }
  function buscarRival() {
    cercano = null; let dm = 3.6;
    for (const j of salvajes) { if (!j.av || j.pos.y < -20) continue; const d = j.pos.distanceTo(yo.pos); if (d < dm) { dm = d; cercano = j; j.salvaje = true; } }
    for (const r of otros.values()) { if (!r.jb || !r.jbInfo || r.enPelea) continue; const d = r.pos.distanceTo(yo.pos); if (d < dm) { dm = d; cercano = r; } }
    btnRetar.hidden = !cercano || !mio; if (cercano) btnRetar.querySelector('span').textContent = `Retar a ${cercano.nombre}`;
  }
  function moverme(dt) {
    let ix = pal.x, iy = pal.y; if (teclas.has('KeyW') || teclas.has('ArrowUp')) iy -= 1; if (teclas.has('KeyS') || teclas.has('ArrowDown')) iy += 1; if (teclas.has('KeyA') || teclas.has('ArrowLeft')) ix -= 1; if (teclas.has('KeyD') || teclas.has('ArrowRight')) ix += 1;
    let l = Math.min(1, Math.hypot(ix, iy)); const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    const dir = new V3(rx * ix - fx * iy, 0, rz * ix - fz * iy); if (dir.lengthSq() > 1e-6) dir.normalize();
    if (ctl.dir) { dir.copy(ctl.dir).normalize(); l = ctl.l; } if (ctl.salto) { quiereSalto = true; ctl.salto = false; } if (ctl.desl) { quiereDesl = true; ctl.desl = false; }
    if (l > 0.1 && yo.gesto) yo.gesto = null;
    yo.deslCd -= dt; const vh0 = Math.hypot(yo.vel.x, yo.vel.z);
    if (quiereDesl) { if (yo.suelo && vh0 > 3 && yo.deslCd <= 0) { yo.desl = 1.0; yo.deslCd = 1.1; yo.deslV = Math.max(vh0 * 1.35, 7.5); yo.deslDir = dir.lengthSq() > 0 ? dir.clone() : new V3(Math.sin(yo.yaw), 0, Math.cos(yo.yaw)); sfx('boton'); } else if (yo.suelo && vh0 <= 3) yo.agachado = !yo.agachado; }
    quiereDesl = false;
    const prof = AGUA - altura(yo.pos.x, yo.pos.z), mojado = prof > 0.25;
    let v = l < 0.62 ? l / 0.62 * 2.1 : lerp(2.1, 5.6, (l - 0.62) / 0.38); if (yo.agachado) v = l * 1.5; if (mojado) v *= 0.6;
    let vx = dir.x * v, vz = dir.z * v;
    if (yo.desl > 0) { yo.desl -= dt; const k = cl(yo.desl / 1.0), s = lerp(1.6, yo.deslV, Math.sqrt(k)); vx = yo.deslDir.x * s; vz = yo.deslDir.z * s; if (Math.random() < 0.7) soltar(yo.pos); }
    const ka = 1 - Math.exp(-dt * (yo.desl > 0 ? 30 : yo.suelo ? 11 : 2.5)); yo.vel.x = lerp(yo.vel.x, vx, ka); yo.vel.z = lerp(yo.vel.z, vz, ka);
    if (quiereSalto && yo.suelo) { yo.vel.y = 6.2; yo.suelo = false; yo.agachado = false; yo.desl = 0; sfx('salto'); poner(av, 'aire', 0.12); }
    quiereSalto = false; yo.vel.y -= 19 * dt;
    const nx = yo.pos.x + yo.vel.x * dt, nz = yo.pos.z + yo.vel.z * dt;
    if (AGUA - altura(nx, nz) < 1.15 && Math.hypot(nx, nz) < BORDE) { yo.pos.x = nx; yo.pos.z = nz; } else { yo.vel.x *= 0.2; yo.vel.z *= 0.2; }
    empujar(yo.pos, 0.38);
    yo.pos.y += yo.vel.y * dt;
    const h = altura(yo.pos.x, yo.pos.z), antes = yo.suelo;
    if (yo.pos.y <= h + 0.02 && yo.vel.y <= 0) { yo.pos.y = h; yo.vel.y = 0; yo.suelo = true; if (!antes) { yo.aterrizo = 0.25; soltar(yo.pos); soltar(yo.pos); } }
    else if (yo.suelo && yo.pos.y - h < 0.45 && yo.vel.y <= 0) { yo.pos.y = h; yo.vel.y = 0; }
    else yo.suelo = false;
    if (mojado && Math.random() < Math.hypot(yo.vel.x, yo.vel.z) * dt * 3) soltar(new V3(yo.pos.x, AGUA, yo.pos.z), '#ffffff');
    const vh = Math.hypot(yo.vel.x, yo.vel.z);
    if (fp && yo.desl <= 0) yo.yaw = camYaw + Math.PI;
    else if (vh > 0.3) { const q = Math.atan2(yo.vel.x, yo.vel.z); let d = q - yo.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yo.yaw += d * Math.min(1, dt * 11); }
    let n, ts = 1;
    if (!yo.suelo) n = 'aire';
    else if (yo.desl > 0) n = 'quieto';
    else if (yo.agachado) { n = vh > 0.25 ? 'agachado_caminar' : 'agachado'; ts = vh / av.vel.agachado_caminar; }
    else if (vh < 0.2) n = yo.gesto || 'quieto';
    else if (vh < 3.0) { n = 'caminar'; ts = vh / av.vel.caminar; }
    else { n = 'correr'; ts = vh / av.vel.correr; }
    poner(av, n, n === 'aire' ? 0.12 : 0.22); const a = av.acc[av.actual]; if (a && (n === 'caminar' || n === 'correr' || n === 'agachado_caminar')) a.timeScale = cl(ts, 0.5, 1.6); else if (a) a.timeScale = 1;
    if (yo.gesto && UNA_VEZ.has(yo.gesto) && a && !a.isRunning() && av.actual === yo.gesto) yo.gesto = null;
    yo.aterrizo = Math.max(0, yo.aterrizo - dt); const sq = 1 - Math.sin(yo.aterrizo / 0.25 * Math.PI) * 0.06; av.raiz.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
  }
  function seguidor(j, pos, yaw, dt) {
    const ox = Math.sin(yaw + 1.95) * 1.5, oz = Math.cos(yaw + 1.95) * 1.5, meta = new V3(pos.x + ox, 0, pos.z + oz), d = new V3(meta.x - j.pos.x, 0, meta.z - j.pos.z), l = d.length();
    if (l > 25) j.pos.set(meta.x, altura(meta.x, meta.z), meta.z);
    const anda = l > 0.35; if (anda) { const v = Math.min(l * 2.4, 7.5); j.pos.addScaledVector(d.normalize(), Math.min(l, v * dt)); let dy = Math.atan2(d.x, d.z) - j.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); j.yaw += dy * Math.min(1, dt * 8); }
    else { let dy = yaw - j.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); j.yaw += dy * Math.min(1, dt * 3); }
    empujar(j.pos, 0.3); j.pos.y = Math.max(altura(j.pos.x, j.pos.z), AGUA - 0.3);
    j.hop = anda ? j.hop + dt * 11 : 0;
    j.raiz.position.copy(j.pos); j.raiz.position.y += Math.abs(Math.sin(j.hop)) * 0.16; j.raiz.rotation.y = j.yaw;
    animJb(j, anda, dt);
  }
  function seguir(dt) { if (mio) seguidor(mio, yo.pos, yo.yaw, dt); }
  function animJb(j, anda, dt) {
    const quiero = anda ? 'correr' : (j.acc.hablar ? 'hablar' : null);
    if (j.clip !== quiero) { if (j.clip && j.acc[j.clip]) j.acc[j.clip].fadeOut(0.2); if (quiero && j.acc[quiero]) j.acc[quiero].reset().fadeIn(0.2).play(); j.clip = quiero; }
    if (quiero && j.acc[quiero]) j.acc[quiero].timeScale = anda ? 1.2 : 0.3; j.mixer.update(dt);
  }
  function pasear(j, dt) {
    if (j.pos.y < -20) return;
    if (!j.meta) { j.espera -= dt; if (j.espera <= 0) { for (let k = 0; k < 6; k++) { const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 14, x = j.casa.x + Math.sin(a) * r, z = j.casa.z + Math.cos(a) * r; if (altura(x, z) > 1.2) { j.meta = new V3(x, 0, z); break; } } j.espera = 1; } }
    let anda = false;
    if (j.meta) { const d = new V3(j.meta.x - j.pos.x, 0, j.meta.z - j.pos.z), l = d.length(); if (l < 0.4) { j.meta = null; j.espera = 2 + Math.random() * 5; } else { anda = true; j.pos.addScaledVector(d.normalize(), Math.min(l, 1.7 * dt)); let dy = Math.atan2(d.x, d.z) - j.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); j.yaw += dy * Math.min(1, dt * 6); } }
    const dyo = j.pos.distanceTo(yo.pos); if (!anda && dyo < 6) { let dy = Math.atan2(yo.pos.x - j.pos.x, yo.pos.z - j.pos.z) - j.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); j.yaw += dy * Math.min(1, dt * 4); }
    empujar(j.pos, 0.3); j.pos.y = altura(j.pos.x, j.pos.z);
    if (j.av) { j.av.hop = anda ? (j.av.hop || 0) + dt * 10 : 0; j.av.raiz.position.copy(j.pos); j.av.raiz.position.y += Math.abs(Math.sin(j.av.hop)) * 0.12; j.av.raiz.rotation.y = j.yaw; animJb(j.av, anda, dt); }
  }
  function camara(dt) {
    if (fp) {
      let ojo; if (av.cabeza) { av.raiz.updateMatrixWorld(true); ojo = av.cabeza.getWorldPosition(new V3()); } else ojo = yo.pos.clone().add(new V3(0, 1.62, 0));
      const f = new V3(-Math.sin(camYaw) * Math.cos(camPitch), -Math.sin(camPitch), -Math.cos(camYaw) * Math.cos(camPitch));
      ojo.add(new V3(f.x, 0, f.z).normalize().multiplyScalar(0.24)); ojo.y += 0.13; cam.position.copy(ojo); cam.lookAt(ojo.clone().add(f)); if (cam.near !== 0.04) { cam.near = 0.04; cam.updateProjectionMatrix(); }
      return;
    }
    camAuto -= dt; const vh = Math.hypot(yo.vel.x, yo.vel.z);
    if (camAuto <= 0 && vh > 1 && yo.desl <= 0) { let d = (yo.yaw + Math.PI) - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); camYaw += d * Math.min(1, dt * 1.4); }
    const dist = VW() > VH() ? 4.0 : 4.8;
    mirar.copy(yo.pos); mirar.y += yo.agachado ? 1.05 : yo.desl > 0 ? 0.8 : 1.45;
    vista.set(Math.sin(camYaw) * Math.cos(camPitch), Math.sin(camPitch), Math.cos(camYaw) * Math.cos(camPitch));
    cam.position.copy(mirar).addScaledVector(vista, dist);
    const hc = altura(cam.position.x, cam.position.z) + 0.35; if (cam.position.y < hc) cam.position.y = hc;
    cam.lookAt(mirar); if (cam.near !== 0.1) { cam.near = 0.1; cam.updateProjectionMatrix(); }
  }
  function carteles() {
    const w = VW(), h = VH();
    const pon = (el, pos, alto, vis = true) => { if (!vis) { el.style.display = 'none'; return; } pv.copy(pos); pv.y += alto; const d = pv.distanceTo(cam.position); pv.project(cam);
      if (pv.z > 1 || d > 40 || Math.abs(pv.x) > 1.15 || Math.abs(pv.y) > 1.15) { el.style.display = 'none'; return; }
      el.style.display = ''; el.style.transform = `translate(${((pv.x * 0.5 + 0.5) * w).toFixed(1)}px,${((-pv.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-100%) scale(${cl(8 / d, 0.55, 1.1).toFixed(3)})`; };
    pon(miCartel, yo.pos, 2.15, !fp && !pelea);
    if (cartelMio) pon(cartelMio, mio.pos, mio.alto + 0.35, !pelea);
    for (const r of otros.values()) pon(r.cartel, r.pos, 2.15, !!r.av && !(pelea && pelea.rivalId === r.id));
    for (const j of salvajes) pon(j.cartel, j.pos, 1.05, !!j.av && j.pos.y > -20 && !pelea);
  }
  if (R) await Promise.all(cargasSalv);
  if (!R) raf = requestAnimationFrame(cuadro);
  if (!R) aviso('Arrastrá para mirar · acercate a un JBuddy salvaje para retarlo', 4200);
  const depurar = { retarSalvaje: () => { const j = salvajes.find((x) => x.av); if (!j) return false; yo.pos.copy(j.pos).add(new V3(2.5, 0, 0)); empezar(Object.assign(j, { salvaje: true }), true); return true; }, pelea: () => pelea, girar: (g) => { girado = g; medir(); }, ir: (x, z, cy) => { yo.pos.set(x, altura(x, z), z); camYaw = cy; camAuto = 99; } };

  function cerrar() {
    if (cerrado) return; cerrado = true; cancelAnimationFrame(raf);
    if (pelea) { try { pelea.rendirse(true); pelea.cerrar(); } catch { /* nada */ } }
    for (const f of limpieza) { try { f(); } catch { /* nada */ } }
    esc3.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
    ren.dispose(); try { ren.forceContextLoss(); } catch { /* nada */ }
    dom.remove(); MUELLES.length = 0; GRI.clear();
    if (o.alSalir) o.alSalir(); resolver(true);
  }
  const render = R ? { paso: (dt, dibujar = true) => paso(dt, t * 1000, dibujar), canvas: ren.domElement, ren, cam, ctl, yo, fp: (v) => { if (fp !== !!v) cambiarCam(); }, pelea: () => pelea, salvajes } : null;
  return { cerrar, fin, depurar, render };
}
