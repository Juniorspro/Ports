// «El Traidor» (9:16): el núcleo — render, el lobby de JXMod (exportado del motor de Rust), los personajes, poses,
// la máscara de los personajes (las letras van detrás) y la composición de cada cuadro. Todo determinista: cuadro(t).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
export const V3 = THREE.Vector3, W = 1080, H = 1920;
export const ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
export const K = parseFloat(new URLSearchParams(location.search).get('k') || '1'); ren.setPixelRatio(K); ren.setSize(W, H); ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.0;
ren.outputColorSpace = THREE.SRGBColorSpace; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
export const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 4000);
// lienzos: la salida, las letras de atrás, la máscara
const lienzo = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const out = lienzo(), gO = out.getContext('2d'); document.body.appendChild(out);
export const atras = lienzo(), gA = atras.getContext('2d');
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, suave = (t) => { t = cl(t); return t * t * (3 - 2 * t); };
export const eio = (t) => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, eout = (t) => 1 - Math.pow(1 - cl(t), 3), ein = (t) => Math.pow(cl(t), 3);
export const rebote = (t) => { t = cl(t); const c = 1.70158 * 1.525; return t < 1 ? 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2) : 1; };
export const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const ruido = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hsh(xi, yi), hsh(xi + 1, yi), u), lerp(hsh(xi, yi + 1), hsh(xi + 1, yi + 1), u), v); };
export const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * ruido(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
export const azar = (k) => hsh(k * 1.37, k * 0.71 + 3.1);
export function texCanvas(w, h, f, srgb = true) { const c = lienzo(w, h); f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
export const texSuave = texCanvas(128, 128, (c, w) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });

// ---------- el cielo ----------
export function cieloMat(arriba, medio, horiz, solDir, solCol, k = 1) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(arriba) }, m: { value: new THREE.Color(medio) }, h: { value: new THREE.Color(horiz) }, sd: { value: new V3(...solDir).normalize() }, sc: { value: new THREE.Color(solCol) }, k: { value: k } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: 'uniform vec3 a,m,h,sc,sd; uniform float k; varying vec3 vD; void main(){ float y = vD.y; vec3 c = y > 0.12 ? mix(m, a, smoothstep(0.12, 0.7, y)) : mix(h, m, smoothstep(-0.05, 0.12, y)); float s = max(dot(normalize(vD), sd), 0.0); c += sc * (pow(s, 900.0) * 4.0 + pow(s, 10.0) * 0.35); gl_FragColor = vec4(c * k, 1.0); }' });
}

// ---------- el lobby (lobby_mapa.rs → geo.bin) ----------
export const LOBBY = new THREE.Group(); LOBBY.name = 'lobby'; esc.add(LOBBY);
export const lobbyMats = []; // (todos: la evaporación les cambia uniformes)
export const evap = { centro: { value: new V3() }, frente: { value: 9999 }, ancho: { value: 6 }, t: { value: 0 } };
// (la evaporación en la GPU: lo que queda afuera del «frente» —un radio que se achica hacia el centro— se deshace en triángulos que suben)
function conEvap(m) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { eC: evap.centro, eF: evap.frente, eA: evap.ancho, eT: evap.t });
    sh.vertexShader = 'attribute vec3 cen; attribute float rnd; uniform vec3 eC; uniform float eF, eA, eT; varying float vEv;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 cw = (modelMatrix * vec4(cen, 1.0)).xyz; float d = length(cw.xz - eC.xz); float k = clamp((d - eF) / eA + rnd * 0.35, 0.0, 1.0); vEv = k;
        if (k > 0.0) { vec3 o = transformed - cen; float a = k * (3.0 + rnd * 6.0); mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a)); o.xy = r * o.xy; o.yz = r * o.yz;
          transformed = cen + o * max(0.0, 1.0 - k * 1.15) + vec3(sin(rnd * 40.0) * k * 2.5, k * k * (14.0 + rnd * 26.0), cos(rnd * 31.0) * k * 2.5); } }`);
    sh.fragmentShader = 'varying float vEv;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      if (vEv > 0.985) discard; gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.55, 0.85, 1.25), smoothstep(0.05, 0.6, vEv) * 0.45);`);
  };
  m.customProgramCacheKey = () => 'evap' + (m.userData.terr ? 't' : '');
  return m;
}
export async function cargarLobby(op = {}) { const sc = op.centro, sR = op.radio || 0, sL = op.lado || 1.6;
  const J = await (await fetch('lob/geo.json')).json(), B = await (await fetch('lob/geo.bin')).arrayBuffer();
  const tl = new THREE.TextureLoader(), tex = {};
  await Promise.all(J.texs.map((t) => new Promise((ok) => tl.load('lob/tex/' + t.n, (x) => { x.colorSpace = t.n === 'lobby_mezcla.png' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; tex[t.id] = x; ok(); }, undefined, () => ok()))));
  const mats = {};
  for (const m of J.mats) {
    let mt;
    if (m.agua) mt = new THREE.MeshStandardMaterial({ color: new THREE.Color(m.c[0], m.c[1], m.c[2]), roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.75 });
    else {
      mt = new THREE.MeshStandardMaterial({ map: tex[m.t] || null, color: new THREE.Color(m.c[0], m.c[1], m.c[2]), roughness: m.pbr[0], metalness: m.pbr[1],
        transparent: !!m.blend, opacity: m.c[3], alphaTest: m.cut ? 0.5 : 0, side: m.cut ? THREE.DoubleSide : THREE.FrontSide });
      if (m.em && (m.em[0] + m.em[1] + m.em[2]) > 0) { mt.emissive = new THREE.Color(m.em[0], m.em[1], m.em[2]); mt.emissiveMap = tex[m.t] || null; }
      if (m.terr && m.terr.length === 3) { // (el suelo de tres capas: control RGB y tres texturas a su escala —gpu.rs uModo&16—)
        mt.userData.terr = true; const tr = m.terr;
        const u = { t1: { value: tex[tr[0][0]] }, t2: { value: tex[tr[1][0]] }, t3: { value: tex[tr[2][0]] }, s1: { value: new THREE.Vector4(tr[0][1], tr[0][2], tr[1][1], tr[1][2]) }, s3: { value: new THREE.Vector2(tr[2][1], tr[2][2]) } };
        const prev = conEvap(mt).onBeforeCompile;
        mt.onBeforeCompile = (sh) => { prev(sh); Object.assign(sh.uniforms, u);
          sh.fragmentShader = 'uniform sampler2D t1, t2, t3; uniform vec4 s1; uniform vec2 s3;\n' + sh.fragmentShader.replace('#include <map_fragment>',
            'vec4 kc = texture2D(map, vMapUv); diffuseColor.rgb *= texture2D(t1, vMapUv * s1.xy).rgb * kc.r + texture2D(t2, vMapUv * s1.zw).rgb * kc.g + texture2D(t3, vMapUv * s3).rgb * kc.b;'); };
        mats[m.id] = mt; lobbyMats.push(mt); continue;
      }
    }
    mats[m.id] = conEvap(mt); lobbyMats.push(mt);
  }
  // (las piezas: por malla, sus partes con su material; cada triángulo con su centro y un número al azar —para la evaporación—)
  const porMalla = {}; for (const it of J.items) (porMalla[it.m] = porMalla[it.m] || []).push(it);
  let tris = 0;
  for (const ml of J.mallas) {
    const its = porMalla[ml.id]; if (!its) continue;
    const pos = new Float32Array(B, ml.p, ml.v * 3), nor = new Int8Array(B, ml.n, ml.v * 4), uv = new Float32Array(B, ml.uv, ml.v * 2);
    const ix = ml.i32 ? new Uint32Array(B, ml.ix, ml.ni) : new Uint16Array(B, ml.ix, ml.ni);
    // (sin índices: cada triángulo suelto; los grandes cerca de la escena se parten —la evaporación los deshace en polígonos chicos—)
    const P = [], N = [], U = [], C = [], R = [];
    const geo = new THREE.BufferGeometry(), matsL = []; let k = 0;
    const emitir = (a, b, c) => { const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, cz = (a[2] + b[2] + c[2]) / 3, r = hsh(cx * 0.37 + cz * 0.11, cy * 0.71 + cz * 0.29);
      for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); U.push(v[6], v[7]); C.push(cx, cy, cz); R.push(r); k++; } };
    const med = (a, b) => a.map((x, i) => (x + b[i]) / 2);
    const partir = (a, b, c, prof) => { const l = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
      if (l <= sL || prof > 7) return emitir(a, b, c); const ab = med(a, b), bc = med(b, c), ca = med(c, a); partir(a, ab, ca, prof + 1); partir(ab, b, bc, prof + 1); partir(ca, bc, c, prof + 1); partir(ab, bc, ca, prof + 1); };
    const vx = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], nor[v * 4] / 127, nor[v * 4 + 1] / 127, nor[v * 4 + 2] / 127, uv[v * 2], uv[v * 2 + 1]];
    for (const it of its) {
      const g0 = k;
      for (let i = it.s0; i < it.s0 + it.sn; i += 3) { const a = vx(ix[i]), b = vx(ix[i + 1]), c = vx(ix[i + 2]);
        const cerca = sc && Math.hypot((a[0] + b[0] + c[0]) / 3 - sc.x, (a[2] + b[2] + c[2]) / 3 - sc.z) < sR; if (cerca) partir(a, b, c, 0); else emitir(a, b, c); }
      geo.addGroup(g0, k - g0, matsL.length); matsL.push(mats[it.mat] || new THREE.MeshStandardMaterial({ color: '#f0f' }));
    }
    const n = k;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2));
    geo.setAttribute('cen', new THREE.BufferAttribute(new Float32Array(C), 3)); geo.setAttribute('rnd', new THREE.BufferAttribute(new Float32Array(R), 1));
    geo.computeBoundingSphere(); const me = new THREE.Mesh(geo, matsL); me.castShadow = me.receiveShadow = true; me.userData.esf = its[0].esf; LOBBY.add(me); tris += n / 3;
  }
  console.log('[jx] lobby', LOBBY.children.length, 'mallas', Math.round(tris), 'tris');
  return J;
}

// ---------- modelos ----------
const ld = new GLTFLoader(); export const cargar = (u) => new Promise((ok, mal) => ld.load(u, ok, undefined, mal));
export function normal(obj, alto, eje = 'y') { obj.updateMatrixWorld(true); obj.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); } });
  const b = new THREE.Box3().setFromObject(obj, true), s = b.getSize(new V3()), c = b.getCenter(new V3()); const k = alto / (eje === 'max' ? Math.max(s.x, s.y, s.z) : s[eje]);
  const gr = new THREE.Group(); obj.position.sub(new V3(c.x, b.min.y, c.z)); gr.add(obj); gr.scale.setScalar(k); gr.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } }); return gr; }
// (los nombres de los huesos de los dos esqueletos —los JBuddys y Mixamo— a uno solo)
const ALIAS = { Spine1: 'Spine01', Spine2: 'Spine02', Neck: 'neck' };
export function personaje(gltf, alto, eje = 'y') {
  const m = SU.clone(gltf.scene), raiz = normal(m, alto, eje), h = {}, rest = {};
  m.traverse((o) => { if (o.isBone) { let n = o.name.replace('mixamorig:', '').replace('mixamorig', ''); n = ALIAS[n] || n; h[n] = o; rest[n] = o.quaternion.clone(); } });
  const mixer = new THREE.AnimationMixer(m), acc = {}; for (const c of gltf.animations) acc[c.name] = mixer.clipAction(c);
  raiz.visible = false; esc.add(raiz); return { raiz, m, h, rest, mixer, acc, alto };
}
// ---------- poses (ejes del modelo: mira a +Z, arriba +Y, su izquierda +X) ----------
const _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _a = new V3(), _b = new V3();
export const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
export function reposo(p) { for (const k in p.rest) p.h[k].quaternion.copy(p.rest[k]); for (const k in p.acc) p.acc[k].stop(); }
export function rot(p, n, eje, ang) { const b = p.h[n]; if (!b || !ang) return; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_qp); p.raiz.getWorldQuaternion(_q);
  const ax = eje.clone().applyQuaternion(_q).normalize(), qa = new THREE.Quaternion().setFromAxisAngle(ax, ang); b.quaternion.premultiply(_qp.clone().invert().multiply(qa).multiply(_qp)); }
export function apuntar(p, n, hijo, dir, k = 1) { const b = p.h[n], c = p.h[hijo]; if (!b || !c) return; b.updateWorldMatrix(true, true);
  b.getWorldPosition(_a); c.getWorldPosition(_b); const act = _b.sub(_a).normalize(); p.raiz.getWorldQuaternion(_q); const obj = new V3(...dir).normalize().applyQuaternion(_q);
  const qa = new THREE.Quaternion().setFromUnitVectors(act, obj); if (k < 1) qa.slerp(new THREE.Quaternion(), 1 - k); b.parent.getWorldQuaternion(_qp); b.quaternion.premultiply(_qp.clone().invert().multiply(qa).multiply(_qp)); }
export function brazos(p, l1, l2, r1, r2, k = 1) { apuntar(p, 'LeftArm', 'LeftForeArm', l1, k); apuntar(p, 'LeftForeArm', 'LeftHand', l2, k); apuntar(p, 'RightArm', 'RightForeArm', r1, k); apuntar(p, 'RightForeArm', 'RightHand', r2, k); }
export function piernas(p, l1, l2, r1, r2, k = 1) { apuntar(p, 'LeftUpLeg', 'LeftLeg', l1, k); apuntar(p, 'LeftLeg', 'LeftFoot', l2, k); apuntar(p, 'RightUpLeg', 'RightLeg', r1, k); apuntar(p, 'RightLeg', 'RightFoot', r2, k); }
export function clip(p, n, t, vel = 1, desde = 0) { reposo(p); const a = p.acc[n]; if (!a) return; a.play(); a.time = desde + ((t * vel) % (a.getClip().duration - desde)); p.mixer.update(0); }
export function parado(p, t, k = {}) { reposo(p); const res = Math.sin(t * 2.2) * 0.5 + 0.5;
  brazos(p, [0.28, -1, 0.04], [0.22, -1, 0.12], [-0.28, -1, 0.04], [-0.22, -1, 0.12]); piernas(p, [0.06, -1, 0], [0.06, -1, -0.02], [-0.06, -1, 0], [-0.06, -1, -0.02]);
  rot(p, 'Spine01', X, res * 0.03); rot(p, 'neck', Y, k.giro || 0); rot(p, 'neck', X, k.cabeza || 0); }
export function caminar(p, t, k = {}) { reposo(p); const f = t * (k.paso || 5.5), s = Math.sin(f), c2 = Math.cos(f), am = k.amp || 0.42;
  piernas(p, [0.07, -1, s * am], [0.07, -1, s * am - 0.55 * Math.max(0, -c2)], [-0.07, -1, -s * am], [-0.07, -1, -s * am - 0.55 * Math.max(0, c2)]);
  brazos(p, [0.25, -1, -s * 0.35], [0.2, -1, -s * 0.35 + 0.3], [-0.25, -1, s * 0.35], [-0.2, -1, s * 0.35 + 0.3]); rot(p, 'Spine01', Y, s * 0.06); }
export function poner(p, pos, giro, inclina = 0) { p.raiz.position.copy(pos); p.raiz.rotation.set(inclina, giro, 0, 'YXZ'); p.raiz.visible = true; p.raiz.updateMatrixWorld(true); }
export const huesoPos = (p, n) => { const b = p.h[n]; b.updateWorldMatrix(true, false); return b.getWorldPosition(new V3()); };
export const cara = (p) => { const a = p.h.Head, b = p.h.head_end || p.h.HeadTop_End || p.h.Head; a.updateWorldMatrix(true, false); b.updateWorldMatrix(true, false); return a.getWorldPosition(new V3()).lerp(b.getWorldPosition(new V3()), 0.45); };
export const yaw = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export function mirar(pos, obj, fov = 40, rollo = 0) { cam.position.copy(pos); cam.fov = fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(obj); if (rollo) cam.rotateZ(rollo); cam.updateMatrixWorld(true); }

// ---------- la máscara: los personajes en blanco sobre transparente (las letras «de atrás» se borran ahí) ----------
const blancoMat = new THREE.MeshBasicMaterial({ color: '#fff' }), negroMat = new THREE.MeshBasicMaterial({ color: '#000', colorWrite: false });
// (1: lo que no es sujeto sólo escribe profundidad —tapa a los sujetos donde corresponde—; 2: los sujetos en blanco)
export function mascara(sujetos, conOclusion = true) {
  const vis = new Map(); esc.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) vis.set(o, o.visible); });
  const enSujeto = new Set(); for (const s of sujetos) s.traverse((o) => enSujeto.add(o));
  const ov = esc.overrideMaterial, bg = esc.background, fg = esc.fog, tm = ren.toneMapping, ac = ren.autoClear; esc.background = null; esc.fog = null; ren.toneMapping = THREE.NoToneMapping;
  ren.setRenderTarget(null); ren.setClearColor(0x000000, 0); ren.clear();
  ren.autoClear = false;
  if (conOclusion) { for (const [o, v] of vis) o.visible = v && o.isMesh && !enSujeto.has(o) && !o.userData.sinMascara; esc.overrideMaterial = negroMat; ren.render(esc, cam); }
  for (const [o, v] of vis) o.visible = v && enSujeto.has(o) && (o.isMesh); esc.overrideMaterial = blancoMat; ren.render(esc, cam);
  esc.overrideMaterial = ov; esc.background = bg; esc.fog = fg; ren.toneMapping = tm; ren.autoClear = ac; for (const [o, v] of vis) o.visible = v;
  return ren.domElement;
}
export { THREE };
// la altura del piso del lobby en (x, z) —rayo desde arriba contra las mallas cercanas—
const _rc = new THREE.Raycaster();
export function sueloY(x, z, desde = 60) { _rc.set(new V3(x, desde, z), new V3(0, -1, 0)); _rc.far = desde + 50;
  const cand = LOBBY.children.filter((m) => { const s = m.geometry.boundingSphere; return Math.hypot(s.center.x - x, s.center.z - z) < s.radius + 1; });
  const h = _rc.intersectObjects(cand, false); return h.length ? h[0].point.y : 0; }
// sólo lo que está cerca se dibuja (y hace sombra): las piezas del lobby lejos de la cámara se apagan
export function recortar(c, r = 260, rSombra = 45, cS = null) { const cs = cS || c;
  for (const m of LOBBY.children) { const s = m.geometry.boundingSphere, d = Math.hypot(s.center.x - c.x, s.center.z - c.z) - s.radius; m.visible = d < r;
    m.castShadow = Math.hypot(s.center.x - cs.x, s.center.z - cs.z) - s.radius < rSombra; } }
