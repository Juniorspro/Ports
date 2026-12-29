// Motor determinista: todo sale de seek(t). Desenfoque de movimiento por subcuadros, brillo, tono y bordes redondeados.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
export { T, RoundedBoxGeometry };
export const W = 1920, H = 1080, FPS = 30, TAU = Math.PI * 2;
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, x) => a + (b - a) * x, tr = (t, a, b) => cl((t - a) / (b - a));
export const ss = x => { x = cl(x); return x * x * (3 - 2 * x) }, q5 = x => 1 - (1 - cl(x)) ** 5, q3 = x => 1 - (1 - cl(x)) ** 3, i3 = x => cl(x) ** 3, i2 = x => cl(x) ** 2, ex = x => x >= 1 ? 1 : 1 - 2 ** (-10 * cl(x));
export const back = (x, s = 1.7) => { x = cl(x); return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2 };
export const io = x => { x = cl(x); return x < .5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2 };
export const res = (t, f = 3, z = .35) => t <= 0 ? 0 : 1 - Math.exp(-z * TAU * f * t) * (Math.cos(TAU * f * Math.sqrt(1 - z * z) * t) + z / Math.sqrt(1 - z * z) * Math.sin(TAU * f * Math.sqrt(1 - z * z) * t));
export const azar = s => { let a = s * 1831565813 | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
export const ruido = (t, s = 0) => Math.sin(t * 1.7 + s * 12.9) * .5 + Math.sin(t * 2.9 + s * 7.3) * .3 + Math.sin(t * 5.3 + s * 3.1) * .2;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => new T.Color(c);

const cv = document.getElementById('c');
export const R = new T.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
export let K = 1, NM = 8;                                                  // escala de prueba y muestras por cuadro
R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.autoClear = false; R.localClippingEnabled = true; R.outputColorSpace = T.LinearSRGBColorSpace;
let esc, esc2, esp, acc, bloom, qs, qc, mSuma, mFin, mMas;
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function arma(k = 1) {
  K = k; const w = Math.round(W * k), h = Math.round(H * k); R.setPixelRatio(1); R.setSize(w, h, false);
  const o = { type: T.HalfFloatType, colorSpace: T.LinearSRGBColorSpace };
  esc = new T.WebGLRenderTarget(w, h, o); esc2 = new T.WebGLRenderTarget(w, h, o); esp = new T.WebGLRenderTarget(w >> 1, h >> 1, o); acc = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
  bloom = new UnrealBloomPass(new T.Vector2(w / 2, h / 2), .3, .8, .92);
  qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new T.PlaneGeometry(2, 2);
  mSuma = new T.ShaderMaterial({ uniforms: { m: { value: esc.texture }, k: { value: 1 } }, vertexShader: VS, fragmentShader: 'varying vec2 u;uniform sampler2D m;uniform float k;void main(){vec3 c=min(texture2D(m,u).rgb,vec3(14.));gl_FragColor=vec4(c*k,1.);}', blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false });
  mMas = new T.ShaderMaterial({ uniforms: { m: { value: esc2.texture }, q: { value: new T.Vector4() }, r: { value: 0 }, g: { value: 0 }, bo: { value: 0 }, bc: { value: C('#fff') }, zo: { value: 1 }, so: { value: 0 }, sh: { value: 0 } }, vertexShader: VS, transparent: true, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 u;uniform sampler2D m;uniform vec4 q;uniform float r,g,bo,zo,so,sh;uniform vec3 bc;void main(){vec2 p=(u-.5)*vec2(${W}.,${H}.)-q.xy;float c=cos(g),s=sin(g);p=mat2(c,s,-s,c)*p;vec2 d=abs(p)-q.zw*.5+r;float l=length(max(d,0.))+min(max(d.x,d.y),0.)-r;float a=1.-smoothstep(-1.,1.,l);if(so<.5&&sh>0.&&l>0.){gl_FragColor=vec4(0.,0.,0.,sh*exp(-l/70.));return;}if(a<=0.)discard;vec3 k=so>.5?bc:texture2D(m,(u-.5)/zo+.5).rgb;if(so<.5)k=mix(k,bc,bo>0.?smoothstep(-bo-1.,-bo+1.,l):0.);gl_FragColor=vec4(k,a);}` });
  mFin = new T.ShaderMaterial({ uniforms: { m: { value: acc.texture }, t: { value: 0 }, vin: { value: .25 }, ca: { value: 0 }, fl: { value: 0 }, fc: { value: C('#fff') }, gris: { value: 0 }, exp: { value: 1 }, sat: { value: 1.08 }, con: { value: .3 }, som: { value: C('#000') }, alt: { value: C('#fff') }, asp: { value: h / w } }, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 u;uniform sampler2D m;uniform float t,vin,ca,fl,gris,exp,sat,asp,con;uniform vec3 fc,som,alt;
    vec3 neutro(vec3 c){float s=.76-.04,d=.12;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float e=1.-s;float n=1.-e*e/(p+e-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 d=(u-.5)*vec2(1.,asp);vec2 o=(u-.5)*(ca+.0022)*dot(d,d)*4.;vec3 c=vec3(texture2D(m,u+o).r,texture2D(m,u).g,texture2D(m,u-o).b)*exp;c*=1.-vin*smoothstep(.18,.62,length(d));c=neutro(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat*(1.-gris));c=max(c,0.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
    vec3 q=c*c*(3.-2.*c);c=mix(c,q,con);float y=dot(c,vec3(.3,.6,.1));c+=som*(1.-smoothstep(0.,.55,y))*.10;c*=mix(vec3(1.),alt,smoothstep(.35,1.,y)*.35);c=mix(c,fc,fl);c+=(h(u*vec2(1920.,1080.)+t)-.5)*.022*(1.-.6*y);gl_FragColor=vec4(clamp(c,0.,1.),1.);}` });
  qs = new T.Mesh(g, mSuma); qs.frustumCulled = false;
}
const cuad = (m, rt) => { qs.material = m; R.setRenderTarget(rt); const s = new T.Scene(); s.add(qs); R.render(s, qc) };
export const depura = () => ({ esc, bloom, acc });
const F0 = { vin: .35, ca: 0, fl: 0, fc: '#fff', gris: 0, exp: 1, sat: 1.1, con: .32, som: '#2a0a5a', alt: '#fff3e0', bl: .32, um: 1.4 };
export const fin = { ...F0 };
// ---- muestreo: cada cuadro es el promedio de n fotos con la luz, el lente y el tiempo corridos. Da sombra blanda, oclusión, desenfoque y movimiento de verdad
const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r };
const vog = (k, n, g = 0) => { const r = Math.sqrt((k + .5) / n), a = k * 2.39996 + g; return [r * Math.cos(a), r * Math.sin(a), r] };
const e1 = new T.Vector3(), e2 = new T.Vector3(), e3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), LX = new T.Vector3(1, 0, 0);
const baseDe = d => { e1.crossVectors(Math.abs(d.y) > .95 ? LX : UP, d).normalize(); e2.crossVectors(d, e1) };
function muestra(s, k, n) {
  const L = s.userData.luces; if (!L) return; const p = (k * 5 + 2) % n, q = (k * 3 + 1) % n;
  for (const l of L) { const u = l.userData; if (u.tam) { u.p0 ??= l.position.clone(); const b = u.sigue ? l.position : u.p0; e3.copy(b).sub(l.target.position).normalize(); baseDe(e3); const [x, y] = vog(p, n, .7); if (!u.sigue) l.position.copy(u.p0); l.position.addScaledVector(e1, x * u.tam).addScaledVector(e2, y * u.tam) } else if (u.domo) { const [x, y, r] = vog(q, n, 1.9), z = Math.sqrt(Math.max(.06, 1 - r * r)), D = 8; l.position.set(l.target.position.x + x * D, l.target.position.y + z * D, l.target.position.z + y * D + D * .25) } }
}
const pl = new T.Plane(), cV = new T.PerspectiveCamera(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), rM = new T.Matrix4(), cp = new T.Vector4(), qq = new T.Vector4();
function refleja(s, c, k, n) {                                             // piso espejado: la escena vista por debajo, con la normal temblando según lo rugoso
  const E = s.userData.espejo; if (!E) return; const m = E.m; const [x, y] = vog((k * 7 + 3) % n, n, .3); v1.set(x * E.rug, 1, y * E.rug).normalize(); const p0 = v2.set(0, E.y, 0); pl.setFromNormalAndCoplanarPoint(v1, p0);
  const pos = new T.Vector3().setFromMatrixPosition(c.matrixWorld), dir = new T.Vector3(0, 0, -1).transformDirection(c.matrixWorld), up = new T.Vector3(0, 1, 0).transformDirection(c.matrixWorld); const d = pl.distanceToPoint(pos); cV.position.copy(pos).addScaledVector(pl.normal, -2 * d); const dr = dir.clone().reflect(pl.normal), ur = up.clone().reflect(pl.normal); cV.up.copy(ur); cV.lookAt(v3.copy(cV.position).add(dr)); cV.updateMatrixWorld(); cV.projectionMatrix.copy(c.projectionMatrix); cV.projectionMatrixInverse.copy(c.projectionMatrixInverse);
  rM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cV.projectionMatrix).multiply(cV.matrixWorldInverse); E.u.mR.value.copy(rM);
  const P2 = pl.clone().applyMatrix4(cV.matrixWorldInverse); cp.set(P2.normal.x, P2.normal.y, P2.normal.z, P2.constant); const e = cV.projectionMatrix.elements; qq.x = (Math.sign(cp.x) + e[8]) / e[0]; qq.y = (Math.sign(cp.y) + e[9]) / e[5]; qq.z = -1; qq.w = (1 + e[10]) / e[14]; cp.multiplyScalar(2 / cp.dot(qq)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
  m.visible = false; R.setRenderTarget(esp); R.clear(); R.render(s, cV); m.visible = true; E.u.tR.value = esp.texture;
}
export function espejo(s, geo, mat, o = {}) {                              // malla de piso que refleja; k fuerza, rug rugosidad
  const u = { tR: { value: null }, mR: { value: new T.Matrix4() }, kR: { value: o.k ?? .6 }, tF: { value: C(o.tinte ?? '#fff') } }, m = new T.Mesh(geo, mat); m.receiveShadow = true;
  mat.onBeforeCompile = S => { Object.assign(S.uniforms, u); S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mR;varying vec4 vR;').replace('#include <project_vertex>', '#include <project_vertex>\nvR=mR*(modelMatrix*vec4(transformed,1.));'); S.fragmentShader = S.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tR;uniform float kR;uniform vec3 tF;varying vec4 vR;').replace('#include <opaque_fragment>', 'if(vR.w>0.){vec2 rq=vR.xy/vR.w;vec2 px=vec2(1.4)/vec2(textureSize(tR,0));vec3 rc=vec3(0.);for(int i=0;i<4;i++){vec2 f=vec2(i%2==0?-1.:1.,i<2?-1.:1.);rc+=min(texture2D(tR,rq+f*px).rgb,vec3(6.));}rc*=.25;float nv=saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=rc*tF*kR*(.18+.82*pow(1.-nv,3.));}\n#include <opaque_fragment>') };
  s.add(m); s.userData.espejo = { m, y: o.y ?? 0, rug: o.rug ?? .012, u }; return m
}
// pinta(t, dibuja, n): dibuja(t) devuelve [{s:escena,c:camara},...]; cámara.foco = distancia nítida, cámara.ap = apertura en unidades
export function pinta(t, dibuja, n = NM, obt = .5) {
  R.setRenderTarget(acc); R.setClearColor(0, 1); R.clear();
  for (let k = 0; k < n; k++) {
    Object.assign(fin, F0); const capas = dibuja(t + (n > 1 ? ((k + .5) / n - .5) * obt / 30 : 0)); R.setRenderTarget(esc); R.setClearColor(0, 1); R.clear();
    const jx = hal(k + 1, 2) - .5, jy = hal(k + 1, 3) - .5, [lx, ly] = vog((k * 3 + 2) % n, n, 1.1);
    const una = (q, rt) => { const c = q.c, s = q.s; s.userData.antes?.(R, c); if (n > 1) muestra(s, k, n); c.updateProjectionMatrix(); const e = c.projectionMatrix.elements;
      if (c.isPerspectiveCamera) { if (n > 1) { e[8] += jx * 2 / W; e[9] += jy * 2 / H; if (c.ap) { const a = lx * c.ap, b = ly * c.ap, F = c.foco ?? 5; v1.set(1, 0, 0).applyQuaternion(c.quaternion); v2.set(0, 1, 0).applyQuaternion(c.quaternion); c.position.addScaledVector(v1, a).addScaledVector(v2, b); e[8] -= e[0] * a / F; e[9] -= e[5] * b / F } } } else if (n > 1) { e[12] += jx * 2 / W; e[13] += jy * 2 / H } c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
      R.shadowMap.autoUpdate = true; if (s.userData.espejo) { refleja(s, c, k, n); R.shadowMap.autoUpdate = false } R.setRenderTarget(rt); R.clearDepth(); R.render(s, c); R.shadowMap.autoUpdate = true };
    const M_ = (m, so) => { const u = mMas.uniforms; u.q.value.set(m.x ?? 0, m.y ?? 0, m.w, m.h); u.r.value = Math.max(0, Math.min(m.r ?? 60, m.w / 2, m.h / 2)); u.g.value = m.g ?? 0; u.bo.value = m.bo ?? 0; u.bc.value.set(m.bc ?? '#fff'); u.zo.value = m.zo ?? 1; u.so.value = so ? 1 : 0; u.sh.value = m.sh ?? 0; cuad(mMas, esc) };
    for (const q of capas) { if (q.panel) { M_(q.panel, 1); continue } if (!q.grupo) { una(q, esc); continue } R.setRenderTarget(esc2); R.setClearColor(0, 1); R.clear(); q.grupo.forEach(g => una(g, esc2)); M_(q.m, 0) }
    mSuma.uniforms.k.value = 1 / n; cuad(mSuma, acc);
  }
  if (fin.bl > 0) { bloom.strength = fin.bl; bloom.threshold = fin.um; bloom.radius = .75; bloom.render(R, null, acc, 0, false) }
  const u = mFin.uniforms; for (const k of ['vin', 'ca', 'fl', 'gris', 'exp', 'sat', 'con']) u[k].value = fin[k]; for (const k of ['fc', 'som', 'alt']) u[k].value = new T.Color().setStyle(fin[k], T.LinearSRGBColorSpace); u.t.value = (t * 13.7) % 1; cuad(mFin, null);
}
// ---- equipo de luces de estudio: principal grande y blanda, domo (oclusión), dos contras de color y rebote del piso
export function luces(s, o = {}) {
  const L = s.userData.luces = [], m = o.mira ?? [0, .7, 0], ar = o.area ?? 2.6;
  const d = (c, f, p, sm, k) => { const l = new T.DirectionalLight(c, f); l.position.set(...p); l.target.position.set(...m); s.add(l, l.target); if (sm) { l.castShadow = true; const h = l.shadow; h.mapSize.set(sm, sm); h.radius = k; h.bias = -.0005; h.normalBias = .025; Object.assign(h.camera, { left: -ar, right: ar, top: ar, bottom: -ar, near: .1, far: 40 }) } return l };
  const key = d(o.kc ?? '#fff0dc', o.k ?? 2.6, o.kp ?? [-3.2, 4.6, 4.2], 1536, 3); key.userData.tam = o.tam ?? .9; L.push(key);
  const dom = d(o.dc ?? '#cfd8ff', o.d ?? 1.1, [0, 8, 0], 768, 5); dom.userData.domo = 1; L.push(dom);
  const r1 = d(o.r1c ?? '#ff8ad0', o.r1 ?? 2.4, o.r1p ?? [4, 2.2, -4.5]), r2 = d(o.r2c ?? '#7ab8ff', o.r2 ?? 1.8, o.r2p ?? [-4.5, 2.6, -4]);
  const h = new T.HemisphereLight(o.hc ?? '#8f86c8', o.pc ?? '#c86a3a', o.h ?? .25); s.add(h); return s.L = { key, dom, r1, r2, h }
}

// ---------------------------------------------------------------- recursos
const tl = new T.TextureLoader(); const cacheT = {};
export async function tex(u) { if (cacheT[u]) return cacheT[u]; const x = await tl.loadAsync(u); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; return cacheT[u] = x }
// contorno limpio: sin puntos repetidos ni alineados (si no, el bisel hace muescas en los lados rectos)
const limpiaForma = (sh, s, div = 9) => { const lim = P => { const e = s * .002; let L = []; for (const p of P) if (!L.length || p.distanceTo(L[L.length - 1]) > e) L.push(p); while (L.length > 3 && L[0].distanceTo(L[L.length - 1]) < e) L.pop(); L = L.filter((p, i) => { const a = L[(i + L.length - 1) % L.length], b = L[(i + 1) % L.length], ux = p.x - a.x, uy = p.y - a.y, vx = b.x - p.x, vy = b.y - p.y; return Math.abs(ux * vy - uy * vx) / (Math.hypot(ux, uy) * Math.hypot(vx, vy)) > .004 || ux * vx + uy * vy < 0 }); return L }; const r = new T.Shape(lim(sh.getPoints(div))); r.holes = sh.holes.map(h => new T.Path(lim(h.getPoints(div)))); return r };
export const fuentes = {}; export async function fuente(n, u) { const j = await new TTFLoader().loadAsync(u); fuentes[n] = new Font(j); { const F = fuentes[n], g0 = F.generateShapes.bind(F); F.generateShapes = (c, s) => g0(c, s).map(sh => limpiaForma(sh, s)) } const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f) }
export function estudio(cols = ['#ffffff', '#ffd9b0', '#b9c8ff'], base = '#15121c', f = 1) {   // luz de estudio para reflejos nítidos
  const s = new T.Scene(); s.background = C(base).multiplyScalar(.6 * f); const p = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: C(c).multiplyScalar(k * f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) };
  p(cols[0], 7, 0, 6, 1.5, 6, 3); p(cols[1], 6, -6, 1.5, 2.5, 2.2, 6); p(cols[2], 5, 6, 1, 1, 1.6, 6); p(cols[0], 3, 1.5, 1.5, 7, 3, 1.4); p(cols[1], 2.4, 0, -5, 3, 9, 2); p(cols[2], 5, 2, 2, -7, 7, 2.2);
  const g = new T.PMREMGenerator(R), e = g.fromScene(s, .02).texture; g.dispose(); return e
}
export const plast = (c, o = {}) => new T.MeshPhysicalMaterial({ color: C(c), roughness: .34, clearcoat: .55, clearcoatRoughness: .18, ...o });
export const oro = (o = {}) => new T.MeshStandardMaterial({ color: C('#FFB02E'), metalness: 1, roughness: .2, ...o });
export const luz = (c, k = 1, o = {}) => new T.MeshBasicMaterial({ color: C(c).multiplyScalar(k), ...o });
export function foco_(s, pos = [3, 6, 5], c = '#fff', f = 2.6, area = 5, mira = [0, 0, 0]) { const l = new T.DirectionalLight(c, f); l.position.set(...pos); l.target.position.set(...mira); l.castShadow = true; const k = l.shadow; k.mapSize.set(1280, 1280); k.radius = 7; k.blurSamples = 10; k.bias = -.0006; k.normalBias = .02; Object.assign(k.camera, { left: -area, right: area, top: area, bottom: -area, near: .1, far: 40 }); s.add(l, l.target); return l }
export const cam = (f = 30) => new T.PerspectiveCamera(f, W / H, .05, 400);
export const sombra = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true } }); return o };
// fondo de color: degradado + rayos + puntos redondos + aros
export function fondo(a, b, o = {}) {
  const u = { a: { value: C(a) }, b: { value: C(b) }, r: { value: C(o.r ?? b) }, n: { value: o.n ?? 0 }, ro: { value: 0 }, ce: { value: new T.Vector2(.5, o.y ?? .5) }, k: { value: o.k ?? 1 }, pu: { value: o.pu ?? 0 }, ar: { value: o.ar ?? 0 }, t: { value: 0 }, f: { value: o.f ?? 1 } };
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v;uniform vec3 a,b,r;uniform float n,ro,k,pu,ar,t,f;uniform vec2 ce;void main(){vec2 d=(v-ce)*vec2(1.7778,1.);float l=length(d);vec3 c=mix(a,b,smoothstep(0.,1.15*k,l));
    if(n>0.){float g=atan(d.y,d.x)+ro;float s=sin(g*n);c=mix(c,r,smoothstep(-.04,.04,s/max(.4,l*3.))*.55*smoothstep(.02,.5,l));}
    if(pu>0.){vec2 q=vec2(v.x*1.7778,v.y)*14.;q=mat2(.707,-.707,.707,.707)*q+vec2(t*.6,0.);vec2 g=fract(q)-.5;float R=.42*smoothstep(1.2,.1,v.y+.0)*pu;c=mix(c,r,1.-smoothstep(R-.04,R+.04,length(g)));}
    if(ar>0.){float w=sin((l-t*.35)*34.);c=mix(c,r,smoothstep(-.08,.08,w)*ar);}gl_FragColor=vec4(c*f,1.);}` })); m.frustumCulled = false; m.renderOrder = -1000; m.u = u; return m
}
// ---------------------------------------------------------------- formas
export function rr(w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI); return s }
export function extr(s, d = .2, b = .05, seg = 14, bs = 4) { const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: bs, curveSegments: seg }); g.translate(0, 0, -(d - 2 * b) / 2); return g }
const gT = {};
export function tarjeta(t, w = 1, h = 1.5, o = {}) {                       // tapa real en una tarjeta 3D redondeada
  const d = o.d ?? .09, r = o.r ?? .12, b = Math.min(.035, d * .4), k = [w, h, d, r].join(); if (!gT[k]) { const g = extr(rr(w, h, r), d, b, 10, 3), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); gT[k] = g }
  let m = t; if (t) { m = t.clone(); m.needsUpdate = true; const im = t.image, a = (im.videoWidth || im.width) / (im.videoHeight || im.height), q = w / h; if (a > q) { m.repeat.set(q / a, 1); m.offset.set((1 - q / a) / 2, 0) } else { m.repeat.set(1, a / q); m.offset.set(0, (1 - a / q) * (o.oy ?? .5)) } }
  const f = new T.MeshPhysicalMaterial({ map: m, emissiveMap: m, emissive: C('#fff'), emissiveIntensity: o.em ?? .38, roughness: .3, clearcoat: o.coat ?? .5, clearcoatRoughness: .15, envMapIntensity: .55 }), l = plast(o.borde ?? '#ffffff'); if (!t) f.color = C(o.c ?? '#fff'), f.map = f.emissiveMap = null, f.emissiveIntensity = 0;
  const x = new T.Mesh(gT[k], [f, l]); x.castShadow = x.receiveShadow = true; x.frente = f; return x
}
export function recorte(t, h = 2, o = {}) {                                // personaje recortado: dos caras con canto de color para que tenga cuerpo
  const a = t.image.width / t.image.height, g = new T.PlaneGeometry(h * a, h), G = new T.Group(); const n = o.capas ?? 5, d = o.d ?? .05;
  for (let i = 0; i < n; i++) { const top = i === n - 1, m = new T.Mesh(g, new T.MeshStandardMaterial({ map: t, alphaTest: .5, transparent: false, roughness: .7, color: top ? '#fff' : (o.canto ?? '#fff'), emissive: C(top ? '#fff' : (o.canto ?? '#fff')), emissiveMap: top ? t : null, emissiveIntensity: top ? (o.em ?? .5) : .35, side: T.DoubleSide })); if (!top) { m.material.map = null; m.material.alphaMap = null; m.material.onBeforeCompile = s => { s.uniforms.mk = { value: t }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vK;uniform sampler2D mk;').replace('#include <alphatest_fragment>', 'if(texture2D(mk,vK).a<.5)discard;') }; m.material.alphaTest = 0 } m.position.z = (i / (n - 1) - .5) * d; m.castShadow = top; m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: t, alphaTest: .5 }); G.add(m) } G.ancho = h * a; return G
}
export function letras(txt, o = {}) {                                      // texto extruido, una malla por letra, centrado
  const f = fuentes[o.f ?? 'U'], s = o.s ?? 1, d = o.d ?? .25, b = o.b ?? .03, G = new T.Group(); let x = 0; const s_ = s * .72, k = s_ / f.data.resolution; const L = [];
  const m1 = o.m ?? plast(o.c ?? '#fff'), m2 = o.l ?? (o.cl ? plast(o.cl) : m1);
  for (const c of txt) { const gl = f.data.glyphs[c] ?? f.data.glyphs['?'], av = gl.ha * k; if (c !== ' ') { const g = new T.ExtrudeGeometry(f.generateShapes(c, s_), { depth: d * s, bevelEnabled: true, bevelThickness: b * s, bevelSize: b * s, bevelOffset: -b * s * .3, bevelSegments: o.bs ?? 3, curveSegments: o.cs ?? 5 }); g.computeBoundingBox(); const q = g.boundingBox, cx = (q.min.x + q.max.x) / 2, cy = s * .36; g.translate(-cx, -cy, -d * s / 2); const e = new T.Mesh(g, [m1, m2]); e.castShadow = e.receiveShadow = true; e.position.set(x + cx, 0, 0); e.x0 = x + cx; G.add(e); L.push(e) } x += av * (o.tr ?? 1) } L.forEach(e => { e.x0 -= x / 2; e.position.x = e.x0 }); G.L = L; G.ancho = x; return G
}
export function entra(G, t, o = {}) {                                      // entrada letra por letra con resorte
  const d = o.d ?? .035, f = o.f ?? 3.2, z = o.z ?? .42; G.L.forEach((e, i) => { const x = t - i * d, k = res(x, f, z); e.visible = x > 0; e.scale.setScalar(Math.max(.001, k)); e.position.set(e.x0, (1 - k) * (o.y ?? -.6), (1 - k) * (o.z0 ?? 0)); e.rotation.set((1 - k) * (o.rx ?? 1.2), 0, (1 - k) * (o.rz ?? .3) * (i % 2 ? 1 : -1)) })
}
export function cartel(txt, o = {}) {                                      // texto plano nítido (canvas) con pastilla redondeada opcional
  const px = o.px ?? 64, pad = o.fondo ? px * (o.pad ?? .55) : px * .15, q = document.createElement('canvas').getContext('2d'), F = `${o.w ?? 900} ${px}px ${o.f ?? 'U'}`; q.font = F; q.letterSpacing = (o.ls ?? 0) + 'px'; const L = txt.split('\n'), w = Math.max(...L.map(l => q.measureText(l).width)), lh = px * (o.lh ?? 1.15), h = lh * L.length;
  const c = q.canvas; c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(h + pad * (o.fondo ? 1.1 : 1.6)); if (o.fondo) { q.fillStyle = o.fondo; q.beginPath(); q.roundRect(0, 0, c.width, c.height, o.r ?? c.height / 2); q.fill() } q.font = F; q.letterSpacing = (o.ls ?? 0) + 'px'; q.textBaseline = 'middle'; q.textAlign = 'center'; if (o.sombra) { q.shadowColor = o.sombra; q.shadowBlur = px * .22; q.shadowOffsetY = px * .05 }
  L.forEach((l, i) => { const y = c.height / 2 + (i - (L.length - 1) / 2) * lh + px * .03; if (o.trazo) { q.lineJoin = 'round'; q.strokeStyle = o.trazo; q.lineWidth = px * (o.gt ?? .22); q.strokeText(l, c.width / 2, y) } q.fillStyle = o.c ?? '#fff'; q.fillText(l, c.width / 2, y) });
  const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(c.width, c.height), new T.MeshBasicMaterial({ map: x, transparent: true, depthTest: o.dt ?? false, depthWrite: false })); m.ancho = c.width; m.alto = c.height; return m
}
export function interfaz() { const s = new T.Scene(), c = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -2000, 2000); return { s, c } }
// ---------------------------------------------------------------- Rezo (vértices por cuadro desde Blender)
let BR = null; const actos = {}; const Q = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), Qi = Q.clone().invert();
export async function cargaRezo(nombres, dir = 'rezo/') {
  if (!BR) { const j = await (await fetch(dir + 'base.json')).json(), ix = new Uint32Array(await (await fetch(dir + 'base.idx')).arrayBuffer()), co = new Uint8Array(await (await fetch(dir + 'base.col')).arrayBuffer()); BR = { j, ix, co } }
  await Promise.all(nombres.map(async n => { if (actos[n]) return; const j = await (await fetch(`${dir}${n}.json`)).json(), p = new Int16Array(await (await fetch(`${dir}${n}.pos`)).arrayBuffer()); actos[n] = { n: j.n, h: j.huesos, p } }))
}
export const pielU = { bo: { value: C('#ff5a1e') }, kb: { value: .55 } };
function piel() { const m = new T.MeshPhysicalMaterial({ vertexColors: true, color: C('#ffd2b4'), roughness: .5, clearcoat: .35, clearcoatRoughness: .32, envMapIntensity: .8 });   // vinilo mate con capa fina: translucidez en el borde y poro muy suave
  m.onBeforeCompile = S => { Object.assign(S.uniforms, pielU); S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); S.fragmentShader = S.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 bo;uniform float kb;varying vec3 vO;float hh(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.54);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=.86+.3*nn(vO*46.);').replace('#include <opaque_fragment>', 'float nv=saturate(dot(normal,normalize(vViewPosition)));vec3 lu=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;outgoingLight+=bo*kb*pow(1.-nv,2.2)*(.25+.75*max(lu.r,.0))*.5;\n#include <opaque_fragment>') }; return m }
export function creaRezo(o = {}) {
  const { j, ix, co } = BR, g = new T.BufferGeometry(), nv = j.nv; g.setIndex(new T.BufferAttribute(ix, 1)); g.setAttribute('position', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nv * 3), 3)); const cf = new Float32Array(nv * 3); for (let i = 0; i < nv * 3; i++) cf[i] = co[i] / 255; g.setAttribute('color', new T.BufferAttribute(cf, 3));
  const M = j.mats.map(m => { if (o.oro) return m.m === 'rezo_ojo' ? plast('#0a0705', { roughness: .1 }) : oro({ roughness: .2, ...(o.mo || {}) }); if (m.piel) return piel(); const c = new T.Color(m.c[0], m.c[1], m.c[2]), side = T.DoubleSide; return m.m === 'rezo_brillo' ? luz('#fff', 1.6, { side }) : m.m === 'rezo_parpado' ? plast('#fff', { color: C('#F26A12'), roughness: .5, side }) : plast('#fff', { color: c, roughness: m.m === 'rezo_ojo' ? .08 : m.c[3], clearcoat: m.m === 'rezo_ojo' ? 1 : .2, side }) });
  j.grupos.forEach(([m, a, n]) => g.addGroup(a * 3, n * 3, m)); const me = new T.Mesh(g, M); me.castShadow = me.receiveShadow = true; me.frustumCulled = false; const G = new T.Group(); G.add(me); G.malla = me; G.props = {};
  const P = g.attributes.position.array; const inv = {};
  G.pega = (hueso, obj) => { const x = new T.Group(); x.matrixAutoUpdate = false; x.add(obj); G.add(x); (G.props[hueso] ??= []).push(x); return x };   // obj en coordenadas del cuerpo en reposo
  const mh = (a, i, b) => new T.Matrix4().fromArray(a.h[i][b]).premultiply(Q).multiply(Qi);
  G.pose = (n, t) => { const a = actos[n], f = cl(t * (a.fps ?? 60), 0, a.n - 1), i = Math.floor(f), k = f - i, i2_ = Math.min(a.n - 1, i + 1), p = a.p, o1 = i * nv * 3, o2 = i2_ * nv * 3, e = 1 / 10000; for (let v = 0; v < nv * 3; v += 3) { const x = p[o1 + v] + (p[o2 + v] - p[o1 + v]) * k, y = p[o1 + v + 1] + (p[o2 + v + 1] - p[o1 + v + 1]) * k, z = p[o1 + v + 2] + (p[o2 + v + 2] - p[o1 + v + 2]) * k; P[v] = x * e; P[v + 1] = z * e; P[v + 2] = -y * e } g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    G.pos ??= { cabeza: V(), 'mano.D': V(), 'mano.I': V(), col3: V() }; for (const b in G.pos) { const x = a.h[i][b], y = a.h[i2_][b]; G.pos[b].set(lerp(x[12], y[12], k), lerp(x[14], y[14], k), -lerp(x[13], y[13], k)) }
    const r = actos.reposo; for (const b in G.props) { inv[b] ??= mh(r, 0, b).invert(); const A = mh(a, i, b), B2 = mh(a, i2_, b), p1 = V(), q1 = new T.Quaternion(), s1 = V(), p2 = V(), q2 = new T.Quaternion(), s2 = V(); A.decompose(p1, q1, s1); B2.decompose(p2, q2, s2); const M_ = new T.Matrix4().compose(p1.lerp(p2, k), q1.slerp(q2, k), s1.lerp(s2, k)).multiply(inv[b]); G.props[b].forEach(x => { x.matrix.copy(M_); x.matrixWorldNeedsUpdate = true }) } };
  return G
}
