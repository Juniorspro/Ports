// dominios3d.js — los DOMINIOS de las ultis en 3D de verdad (no un dibujo de fondo): cada JBuddy tiene su lugar armado
// con geometría, luces propias, reflejos (un mapa de entorno sacado de su cielo) y texturas fotorrealistas hechas con
// Rezona Lab (mundo/dom3d: Júpiter, la Luna, la Tierra, la Vía Láctea, regolito lunar, Ío, suelo rojo, césped de estadio,
// hinchada, paneles de metal y billetes). El de El Traidor: el suelo lunar con cráteres y piedras, Júpiter enorme e
// iluminado de costado (con su atmósfera), la Vía Láctea, el módulo de escape clavado en el polvo y vidrios espejados
// flotando. El de Messi: un estadio con su cancha (líneas reglamentarias, arcos con red), tribunas con hinchada, techo,
// torres de luces, carteles LED y flashes de celulares. Y así cada uno según su lore.
// Uso: const d = crearDominio3D(id, ren); d.grupo va en el centro de la arena (piso en y = 0, plano en 8 m a la redonda);
// d.orientar(yaw) gira lo importante hacia donde mira la cámara; d.paso(t, dt); d.env, d.exp, d.fog, d.luzMundo.
import * as THREE from 'three';

const V3 = THREE.Vector3, BASE = new URL('./', import.meta.url).href, LOB = new URL('../traidor/lob/tex/', import.meta.url).href;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let sem = 1; const az = () => { sem = (sem * 16807) % 2147483647; return (sem - 1) / 2147483646; };
const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const ruido = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const l = (a, b, k) => a + (b - a) * k;
  return l(l(hsh(xi, yi), hsh(xi + 1, yi), u), l(hsh(xi, yi + 1), hsh(xi + 1, yi + 1), u), v); };
const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * ruido(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };

// ---------- texturas (con caché) ----------
const TX = {}, PEND = {}, PROM = {}, TL = new THREE.TextureLoader();
const url = (n) => (n.startsWith('lobby_') ? LOB : BASE + 'dom3d/') + n;
function base(n) {
  if (!TX[n]) { PEND[n] = []; PROM[n] = new Promise((ok) => { TX[n] = TL.load(url(n), () => { for (const c of PEND[n]) c.needsUpdate = true; PEND[n] = []; ok(); }, undefined, () => ok()); });
    TX[n].wrapS = TX[n].wrapT = THREE.RepeatWrapping; TX[n].colorSpace = THREE.SRGBColorSpace; TX[n].anisotropy = 8; }
  return TX[n];
}
// (una copia con otra repetición; si la imagen todavía no llegó, se actualiza sola cuando llega)
function tx(n, rx = 1, ry = rx) {
  if (rx === 1 && ry === 1) return base(n);
  const k = n + '|' + rx + '|' + ry; if (TX[k]) return TX[k];
  const b = base(n), t = b.clone(); t.repeat.set(rx, ry); if (b.image) t.needsUpdate = true; else PEND[n].push(t); return (TX[k] = t);
}
const USA = { astronauta_serio: ['via_lactea.webp', 'jupiter_mapa.webp', 'regolito.webp'], astronauta_pelado: ['via_lactea.webp', 'jupiter_mapa.webp', 'io_suelo.webp'],
  astronauta_colorado: ['marte_suelo.webp'], astronauta_lentes: ['via_lactea.webp', 'tierra_mapa.webp', 'metal_piso.webp'], messi: ['cesped_estadio.webp', 'hinchada.webp'],
  mrbeast: ['billetes.webp'], tung_tung_sahur: ['luna_mapa.webp', 'lobby_madera.jpg'], rick: ['metal_piso.webp', 'via_lactea.webp'], pusheen: ['via_lactea.webp'],
  morty: ['marte_suelo.webp'], steven: ['lobby_arena.jpg'], mr_bean: ['lobby_parquet.jpg'], vick: ['lobby_nieve.jpg'], astronauta_sonriente: [], keys: [], my_melody: ['cesped_estadio.webp'] };
export const precargar3D = (ids) => Promise.all([...new Set(ids.flatMap((id) => USA[id] || []))].map((n) => { base(n); return PROM[n]; }));

// ---------- piezas ----------
const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
const sombra = (o) => { o.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } }); return o; };
function cieloGrad(arriba, horiz, abajo, { estrellas = 0, sol = null, solCol = '#ffffff', nubes = 0, aurora = 0, nebulosa = null } = {}) {
  return new THREE.Mesh(new THREE.SphereGeometry(1900, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(arriba) }, h: { value: new THREE.Color(horiz) }, b: { value: new THREE.Color(abajo) }, est: { value: estrellas }, sd: { value: (sol || new V3(0, -1, 0)).clone().normalize() },
      sc: { value: new THREE.Color(solCol) }, nub: { value: nubes }, aur: { value: aurora }, neb: { value: nebulosa ? new THREE.Color(nebulosa) : new THREE.Color(0, 0, 0) }, t: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 a, h, b, sc, neb; uniform vec3 sd; uniform float est, nub, aur, t; varying vec3 vD;
      float hs(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float rn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y), mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float fb(vec3 p){ float s = 0.0, k = 0.5; for (int i = 0; i < 5; i++) { s += k * rn(p); p *= 2.03; k *= 0.5; } return s; }
      void main(){ vec3 d = normalize(vD); float y = d.y;
        vec3 c = y > 0.0 ? mix(h, a, pow(smoothstep(0.0, 0.7, y), 0.8)) : mix(h, b, smoothstep(0.0, -0.25, y));
        if (est > 0.0) { vec3 q = d * 420.0; float s = hs(floor(q)); float tw = 0.7 + 0.3 * sin(t * 3.0 + s * 40.0); c += vec3(step(0.9975, s) * tw * est * smoothstep(-0.05, 0.25, y)); }
        if (length(neb) > 0.0) { float n = fb(d * 3.0 + vec3(0.0, 0.0, t * 0.01)); c += neb * pow(n, 3.0) * 2.2 * smoothstep(-0.1, 0.5, y); }
        if (nub > 0.0) { float n = fb(vec3(d.xz / max(0.12, y + 0.15) * 1.2 + vec2(t * 0.02, 0.0), 1.0)); c = mix(c, mix(c, vec3(1.0), 0.85), smoothstep(0.45, 0.75, n) * nub * smoothstep(0.0, 0.2, y)); }
        if (aur > 0.0) { float x = atan(d.x, d.z) * 3.0 + t * 0.2; float band = exp(-pow((y - 0.35 - 0.08 * sin(x * 1.7)) / 0.07, 2.0)); c += mix(vec3(0.1, 1.0, 0.5), vec3(0.6, 0.3, 1.0), 0.5 + 0.5 * sin(x)) * band * aur * (0.6 + 0.4 * fb(vec3(x, y * 8.0, t * 0.1))); }
        float s = max(dot(d, normalize(sd)), 0.0); c += sc * (pow(s, 1200.0) * 8.0 + pow(s, 30.0) * 0.25);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
}
const cieloTex = (n, tinte = '#ffffff') => new THREE.Mesh(new THREE.SphereGeometry(1900, 64, 32), new THREE.MeshBasicMaterial({ map: tx(n), color: tinte, side: THREE.BackSide, depthWrite: false, fog: false }));
function planeta(n, r, pos, { atm = '#ffd9a8', rot = 0.004, tinte = '#ffffff', anillo = null } = {}) {
  const g = new THREE.Group(); g.position.copy(pos);
  const p = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 48), new THREE.MeshStandardMaterial({ map: tx(n), color: tinte, roughness: 1, metalness: 0, fog: false }));
  p.rotation.z = 0.05; g.add(p); g.userData.rot = rot; g.userData.cuerpo = p;
  const a = new THREE.Mesh(new THREE.SphereGeometry(r * 1.035, 64, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false,
    uniforms: { c: { value: new THREE.Color(atm) } },
    vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 c; varying vec3 vN, vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(c * f * 1.3, f); }' }));
  g.add(a);
  if (anillo) { const rg = new THREE.Mesh(new THREE.RingGeometry(r * 1.3, r * 2.1, 128), new THREE.MeshBasicMaterial({ color: anillo, transparent: true, opacity: 0.45, side: THREE.DoubleSide, fog: false })); rg.rotation.x = Math.PI / 2.3; g.add(rg); }
  return g;
}
function terreno({ map = null, rep = 16, color = '#ffffff', R = 150, seg = 170, crateres = 0, rug = 1.0, caida = 40, plano = 8, rough = 0.95, metal = 0, s = 1 }) {
  sem = 7 + s; const C = []; for (let i = 0; i < crateres; i++) { const a = az() * 6.283, d = plano + 6 + az() * (R * 0.75), r = 1.2 + Math.pow(az(), 2.2) * 14; C.push([Math.sin(a) * d, Math.cos(a) * d, r, r * (0.18 + az() * 0.12)]); }
  const g = new THREE.PlaneGeometry(R * 2, R * 2, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); let h = (fbm(x * 0.035 + s, z * 0.035, 5) - 0.5) * 2 * rug + (ruido(x * 0.4, z * 0.4) - 0.5) * 0.12;
    for (const [cx, cz, r, pr] of C) { const q = Math.hypot(x - cx, z - cz) / r; if (q < 1.6) h += q < 1 ? -pr * (1 - q * q) : 0; h += pr * 0.45 * Math.exp(-Math.pow((q - 1) / 0.2, 2)); }
    h *= suave(plano, plano + 7, d); h -= Math.pow(Math.max(0, d - R * 0.45) / R, 2) * caida; p.setY(i, h);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, M({ map, color, roughness: rough, metalness: metal })); m.receiveShadow = true; return m;
}
function rocas(n, { R = 120, plano = 10, map = null, color = '#9a9890', esc = 1, s = 3, flotan = false } = {}) {
  sem = 31 + s; const geo = new THREE.DodecahedronGeometry(1, 1), pp = geo.attributes.position;
  for (let i = 0; i < pp.count; i++) { const v = new V3().fromBufferAttribute(pp, i), k = 1 + (ruido(v.x * 2 + 3, v.y * 2 + v.z) - 0.5) * 0.6; v.multiplyScalar(k); pp.setXYZ(i, v.x, v.y * 0.7, v.z); }
  geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, M({ map, color, roughness: 0.95 }), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const a = az() * 6.283, d = plano + Math.pow(az(), 0.7) * R, e = (0.2 + Math.pow(az(), 3) * 3) * esc;
    q.setFromEuler(new THREE.Euler(az() * 6, az() * 6, az() * 6)); m4.compose(new V3(Math.sin(a) * d, flotan ? 4 + az() * 30 : e * 0.25 - 0.1, Math.cos(a) * d), q, new V3(e, e, e)); im.setMatrixAt(i, m4); }
  im.castShadow = true; im.receiveShadow = true; return im;
}
function luces(g, { sol = new V3(1, 1, 0.5), solC = '#ffffff', solI = 3, cielo = '#bcd0ff', suelo = '#303030', hemiI = 0.6, relleno = null }) {
  const d = new THREE.DirectionalLight(solC, solI); d.position.copy(sol.clone().normalize().multiplyScalar(40)); d.castShadow = true; d.shadow.mapSize.set(1024, 1024);
  Object.assign(d.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 120 }); d.shadow.bias = -0.0005; g.add(d, d.target);
  g.add(new THREE.HemisphereLight(cielo, suelo, hemiI));
  if (relleno) { const r = new THREE.DirectionalLight(relleno[0], relleno[1]); r.position.copy(relleno[2]); g.add(r); }
}
function vidrios(g, n, color = '#e6eeff') {
  const l = []; sem = 99;
  for (let i = 0; i < n; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.6 + az() * 1.6, az() * 0.6); s.lineTo(az() * 0.8, 0.8 + az() * 1.8); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }).center(), M({ color, metalness: 0.55, roughness: 0.08, emissive: '#3a4a6a', emissiveIntensity: 0.35, transparent: true, opacity: 0.88 }));
    const a = az() * 6.283, r = 6 + az() * 22, y = 1 + az() * 14; m.position.set(Math.sin(a) * r, y, Math.cos(a) * r); m.rotation.set(az() * 6, az() * 6, az() * 6); m.castShadow = true;
    m.userData = { a, r, y, w: (az() - 0.5) * 0.12, gx: (az() - 0.5) * 0.8, gy: (az() - 0.5) * 0.8 }; g.add(m); l.push(m); }
  return (t) => { for (const m of l) { const u = m.userData, a = u.a + t * u.w; m.position.set(Math.sin(a) * u.r, u.y + Math.sin(t * 0.6 + u.a) * 0.6, Math.cos(a) * u.r); m.rotation.x += u.gx * 0.01; m.rotation.y += u.gy * 0.01; } };
}
function lienzoTex(w, h, f, rep = null) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const brilloTex = lienzoTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
const brillo = (pos, color, tam, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilloTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.copy(pos); s.scale.setScalar(tam); return s; };
function pantallaTex(dib, w = 512, h = 256) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, act: (k) => { dib(g, w, h, k); t.needsUpdate = true; } }; }
const estatica = () => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform float t; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t * 61.0) * 43758.5453); } void main(){ float n = h(floor(vU * vec2(160.0, 120.0))); float l = 0.85 + 0.15 * sin(vU.y * 400.0 + t * 30.0); vec3 c = vec3(n) * l; if (vU.y > 0.55) { float b = floor(vU.x * 7.0); c = mix(c, vec3(mod(b, 2.0), mod(floor(b / 2.0), 2.0), mod(floor(b / 4.0), 2.0)) * 0.9 + 0.05, 0.85); } gl_FragColor = vec4(c, 1.0); }' });

// ---------- el estadio (Messi: La final) ----------
function estadio(g, paso) {
  const L = 105, A = 68;
  const cesped = tx('cesped_estadio.webp', 14, 9);
  const mc = M({ map: cesped, roughness: 0.92 });
  mc.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vP0;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP0 = position;');
    sh.fragmentShader = 'varying vec3 vP0;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(0.84, 1.08, step(0.5, fract(vP0.x / 5.25))) * mix(0.96, 1.03, step(0.5, fract(vP0.z / 6.8)));'); };
  const cancha = new THREE.Mesh(new THREE.PlaneGeometry(L + 10, A + 10).rotateX(-Math.PI / 2), mc); cancha.receiveShadow = true; g.add(cancha);
  // (las líneas reglamentarias)
  const ln = lienzoTex(2048, 1400, (c, w, h) => { const k = w / (L + 10), x = (m) => (m + (L + 10) / 2) * k, y = (m) => (m + (A + 10) / 2) * k; c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 0.12 * k; c.fillStyle = '#fff';
    c.strokeRect(x(-L / 2), y(-A / 2), L * k, A * k); c.beginPath(); c.moveTo(x(0), y(-A / 2)); c.lineTo(x(0), y(A / 2)); c.stroke(); c.beginPath(); c.arc(x(0), y(0), 9.15 * k, 0, 7); c.stroke();
    for (const s of [-1, 1]) { const bx = s > 0 ? L / 2 - 16.5 : -L / 2; c.strokeRect(x(bx), y(-20.16), 16.5 * k, 40.32 * k); const gx = s > 0 ? L / 2 - 5.5 : -L / 2; c.strokeRect(x(gx), y(-9.16), 5.5 * k, 18.32 * k);
      c.beginPath(); c.arc(x(s * (L / 2 - 11)), y(0), 0.25 * k, 0, 7); c.fill(); c.beginPath(); c.arc(x(s * (L / 2 - 11)), y(0), 9.15 * k, s > 0 ? Math.PI * 0.705 : -Math.PI * 0.295, s > 0 ? Math.PI * 1.295 : Math.PI * 0.295); c.stroke(); }
    c.beginPath(); c.arc(x(0), y(0), 0.3 * k, 0, 7); c.fill(); });
  const lineas = new THREE.Mesh(new THREE.PlaneGeometry(L + 10, A + 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ln, transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })); lineas.position.y = 0.01; lineas.receiveShadow = true; g.add(lineas);
  // (los arcos con su red)
  const red = lienzoTex(256, 256, (c) => { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; for (let i = 0; i <= 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(256, i); c.stroke(); } }, [6, 2]);
  const mr = new THREE.MeshStandardMaterial({ map: red, transparent: true, side: THREE.DoubleSide, alphaTest: 0.3, roughness: 0.8 }), mp = M({ color: '#ffffff', roughness: 0.3 });
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.x = s * L / 2;
    for (const z of [-3.66, 3.66]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.44, 10), mp); p.position.set(0, 1.22, z); a.add(p); }
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.44, 10).rotateX(Math.PI / 2), mp); tr.position.y = 2.44; a.add(tr);
    const fondo = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.44), mr); fondo.position.set(s * 2, 1.22, 0); fondo.rotation.y = Math.PI / 2; a.add(fondo);
    const techo = new THREE.Mesh(new THREE.PlaneGeometry(2, 7.32), mr); techo.rotation.set(-Math.PI / 2, 0, Math.PI / 2); techo.position.set(s, 2.44, 0); a.add(techo);
    for (const z of [-3.66, 3.66]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.44), mr); l.position.set(s, 1.22, z); a.add(l); }
    g.add(sombra(a)); }
  // (el piso de alrededor, los carteles LED y las tribunas con hinchada)
  const alr = new THREE.Mesh(new THREE.PlaneGeometry(190, 150).rotateX(-Math.PI / 2), M({ color: '#2f4a2b', roughness: 0.95 })); alr.position.y = -0.02; alr.receiveShadow = true; g.add(alr);
  const led = lienzoTex(2048, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0a1a4a'); gr.addColorStop(0.5, '#103a8a'); gr.addColorStop(1, '#0a1a4a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.font = 'bold 84px sans-serif'; c.textBaseline = 'middle'; for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#7fd8ff' : '#ffffff'; c.fillText(i % 2 ? 'MUNDO JBUDDYS' : 'JBUDDYS', 40 + i * 512, h / 2); } }, [3, 1]);
  const mled = new THREE.MeshBasicMaterial({ map: led, toneMapped: false });
  for (const [x, z, w, r] of [[0, -A / 2 - 5, L + 6, 0], [0, A / 2 + 5, L + 6, Math.PI], [-L / 2 - 6, 0, A + 6, Math.PI / 2], [L / 2 + 6, 0, A + 6, -Math.PI / 2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 1, 0.3), [M({ color: '#111' }), M({ color: '#111' }), M({ color: '#111' }), M({ color: '#111' }), mled, M({ color: '#111' })]); b.position.set(x, 0.5, z); b.rotation.y = r; g.add(b); }
  paso.push((t) => { led.offset.x = -t * 0.05; });
  const tribuna = (largo, dist, ang, hs) => { const tt = tx('hinchada.webp', Math.round(largo / 16), 3);
    const s = new THREE.Group(); const inc = 0.6, lt = 42, cy = Math.sin(inc) * lt, cz = Math.cos(inc) * lt;
    const plano = new THREE.Mesh(new THREE.PlaneGeometry(largo, lt), M({ map: tt, roughness: 0.9 })); plano.rotation.x = -(Math.PI / 2 - inc); plano.position.set(0, 3 + cy / 2, -(dist + cz / 2)); s.add(plano);
    const muro = new THREE.Mesh(new THREE.BoxGeometry(largo, 3, 0.5), M({ color: '#1d2a44' })); muro.position.set(0, 1.5, -dist); s.add(muro);
    const techo = new THREE.Mesh(new THREE.BoxGeometry(largo + 8, 1.2, 24), M({ color: '#2a2f3a', metalness: 0.6, roughness: 0.4 })); techo.position.set(0, 3 + cy + 10, -(dist + cz - 6)); techo.rotation.x = -0.12; s.add(techo);
    const luz = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); luz.position.set(0, 3 + cy + 9.3, -(dist + cz - 17.5)); s.add(luz);
    const fondo = new THREE.Mesh(new THREE.BoxGeometry(largo + 8, cy + 14, 1), M({ color: '#141a28' })); fondo.position.set(0, (cy + 14) / 2, -(dist + cz + 1)); s.add(fondo);
    s.rotation.y = ang; g.add(s); };
  tribuna(L + 16, A / 2 + 9, 0, 1); tribuna(L + 16, A / 2 + 9, Math.PI, 1); tribuna(A + 16, L / 2 + 10, Math.PI / 2, 1); tribuna(A + 16, L / 2 + 10, -Math.PI / 2, 1);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { // (esquinas y torres de luz)
    const esq = new THREE.Mesh(new THREE.BoxGeometry(30, 32, 30), M({ color: '#151b2a' })); esq.position.set(sx * (L / 2 + 28), 16, sz * (A / 2 + 27)); g.add(esq);
    const pos = new V3(sx * (L / 2 + 22), 0, sz * (A / 2 + 20)); const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 58, 12), M({ color: '#8a929c', metalness: 0.7, roughness: 0.35 })); poste.position.copy(pos).setY(29); g.add(poste);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 1), new THREE.MeshBasicMaterial({ color: '#fffdf2', toneMapped: false })); panel.position.copy(pos).setY(59); panel.lookAt(new V3(0, 0, 0)); g.add(panel);
    g.add(brillo(pos.clone().setY(59), '#ffffff', 46, 0.95), brillo(pos.clone().setY(59), '#cfe6ff', 120, 0.25));
  }
  // (flashes de celulares en las tribunas)
  const N = 260, fp = new Float32Array(N * 3); sem = 5; for (let i = 0; i < N; i++) { const lado = (az() * 4) | 0, u = (az() - 0.5), h = az(); const d = (lado < 2 ? A / 2 + 12 : L / 2 + 13) + h * 30, y = 4 + h * 23, lx = u * (lado < 2 ? L : A);
    const [x, z] = lado === 0 ? [lx, -d] : lado === 1 ? [lx, d] : lado === 2 ? [-d, lx] : [d, lx]; fp.set([x, y, z], i * 3); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const fm = new THREE.PointsMaterial({ color: '#ffffff', size: 0.9, map: brilloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  g.add(new THREE.Points(fg, fm)); paso.push((t) => { fm.opacity = 0.55 + 0.45 * Math.sin(t * 9); fm.size = 0.7 + 0.5 * Math.abs(Math.sin(t * 4.3)); });
}

// ---------- cada dominio ----------
export function crearDominio3D(id, ren) {
  const g = new THREE.Group(), frente = new THREE.Group(); g.add(frente); // (frente: lo que va hacia donde mira la cámara: planetas, escenarios)
  const paso = []; let exp = 1, fog = null, luzMundo = 0.08, cieloEnv = null;
  const conCielo = (c) => { frente.add(c); cieloEnv = c; return c; };
  switch (id) {
    case 'astronauta_serio': { // Traición en Júpiter: suelo lunar, Júpiter real, el módulo de escape y vidrios espejados
      conCielo(cieloTex('via_lactea.webp', '#8a90a0'));
      const ju = planeta('jupiter_mapa.webp', 520, new V3(-180, 240, -1150), { atm: '#ffcf9a', rot: 0.003 }); frente.add(ju); paso.push((t, dt) => { ju.userData.cuerpo.rotation.y += dt * ju.userData.rot; });
      g.add(terreno({ map: tx('regolito.webp', 22), crateres: 70, rug: 1.3, caida: 60, s: 1 }), rocas(160, { map: tx('regolito.webp', 1), color: '#b8b6b0' }));
      luces(g, { sol: new V3(1, 0.55, 0.35), solC: '#fff6ea', solI: 4.2, cielo: '#5a6070', suelo: '#151515', hemiI: 0.25, relleno: ['#ffb070', 0.6, new V3(-0.3, 0.4, -1)] });
      const mod = new THREE.Group(); const blanco = M({ color: '#e9eaec', metalness: 0.5, roughness: 0.35 }), naranja = M({ color: '#ff7a2a', roughness: 0.5 });
      mod.add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 3.2, 24), blanco)); const cono = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.8, 24), blanco); cono.position.y = 2.5; mod.add(cono);
      const fr = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.1, 0.5, 24), M({ color: '#3a3330', roughness: 0.9 })); fr.position.y = -1.75; mod.add(fr);
      const fa = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.12, 8, 32), naranja); fa.rotation.x = Math.PI / 2; fa.position.y = 0.6; mod.add(fa);
      const ven = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), M({ color: '#0a1830', metalness: 1, roughness: 0.05 })); ven.position.set(0, 0.9, 1.72); mod.add(ven);
      mod.position.set(-10, 0.6, -9); mod.rotation.set(0.35, 0.6, -0.4); frente.add(sombra(mod));
      paso.push(vidrios(g, 46)); exp = 1.05; break; }
    case 'astronauta_pelado': { // Órbita de Ío: suelo de azufre, charcos de lava, volcanes y Júpiter
      conCielo(cieloTex('via_lactea.webp', '#7a7a88'));
      const ju = planeta('jupiter_mapa.webp', 640, new V3(260, 120, -1250), { atm: '#ffd9a8' }); frente.add(ju); paso.push((t, dt) => { ju.userData.cuerpo.rotation.y += dt * 0.003; });
      g.add(terreno({ map: tx('io_suelo.webp', 14), crateres: 25, rug: 1.6, caida: 50, s: 2 }), rocas(90, { map: tx('io_suelo.webp', 1) }));
      luces(g, { sol: new V3(-0.8, 0.5, 0.4), solC: '#fff1d6', solI: 3.6, cielo: '#6a5a40', suelo: '#2a1a08', hemiI: 0.35, relleno: ['#ffa040', 0.9, new V3(0.4, 0.2, -1)] });
      sem = 11; for (let i = 0; i < 9; i++) { const a = az() * 6.28, d = 12 + az() * 40; const l = new THREE.Mesh(new THREE.CircleGeometry(1 + az() * 3, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff6a10', toneMapped: false }));
        l.position.set(Math.sin(a) * d, 0.08, Math.cos(a) * d); g.add(l, brillo(l.position.clone().setY(0.6), '#ff7a20', 9, 0.7)); }
      const pl = []; for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) { const s = brillo(new V3(k ? 55 : -70, 0, k ? -60 : -45), k ? '#f6d9a0' : '#ffe9c0', 6, 0.5); s.userData = { k, o: i / 26 }; g.add(s); pl.push(s); }
      paso.push((t) => { for (const s of pl) { const u = (t * 0.12 + s.userData.o) % 1; s.position.y = u * 60; s.position.x = (s.userData.k ? 55 : -70) + Math.sin(u * 9 + s.userData.o * 20) * u * 12; s.scale.setScalar(6 + u * 30); s.material.opacity = 0.5 * (1 - u); } });
      exp = 1.05; break; }
    case 'astronauta_colorado': { // Nebulosa carmesí: suelo rojo, asteroides y la nebulosa
      conCielo(cieloGrad('#12030a', '#3a0812', '#100306', { estrellas: 1, nebulosa: '#ff3048', sol: new V3(0.5, 0.2, -1), solC: '#ff9a6a' }));
      g.add(terreno({ map: tx('marte_suelo.webp', 14), color: '#ffb0a0', crateres: 30, rug: 1.8, caida: 50, s: 3 }), rocas(120, { map: tx('marte_suelo.webp', 1) }));
      const ast = rocas(70, { map: tx('marte_suelo.webp', 1), color: '#c9b0a8', R: 90, plano: 20, esc: 2.2, s: 9, flotan: true }); frente.add(ast); paso.push((t, dt) => { ast.rotation.y += dt * 0.02; });
      luces(g, { sol: new V3(0.5, 0.35, -1), solC: '#ffb090', solI: 3.4, cielo: '#802030', suelo: '#200808', hemiI: 0.45 }); exp = 1.1; break; }
    case 'astronauta_lentes': { // Estación holograma: cubierta de metal, pantallas holográficas y la Tierra abajo
      conCielo(cieloTex('via_lactea.webp', '#9aa'));
      const tierra = planeta('tierra_mapa.webp', 900, new V3(0, -520, -1350), { atm: '#7fc8ff', rot: 0.004 }); frente.add(tierra); paso.push((t, dt) => { tierra.userData.cuerpo.rotation.y += dt * 0.004; });
      const piso = new THREE.Mesh(new THREE.CircleGeometry(34, 64).rotateX(-Math.PI / 2), M({ map: tx('metal_piso.webp', 10), metalness: 0.7, roughness: 0.35 })); piso.receiveShadow = true; g.add(piso);
      const borde = new THREE.Mesh(new THREE.TorusGeometry(34, 0.25, 8, 96), new THREE.MeshBasicMaterial({ color: '#2ef0ff', toneMapped: false })); borde.rotation.x = Math.PI / 2; borde.position.y = 0.3; g.add(borde);
      sem = 4; const pant = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.3, r = 15 + (i % 3) * 5; const p = pantallaTex((c, w, h, k) => { c.fillStyle = 'rgba(0,40,70,.55)'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2ef0ff'; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#7ff6ff'; for (let j = 0; j < 12; j++) { c.fillRect(20, 30 + j * 17, (Math.sin(k * 2 + j + i) * 0.5 + 0.5) * (w - 40), 6); } });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), new THREE.MeshBasicMaterial({ map: p.t, transparent: true, opacity: 0.85, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(Math.sin(a) * r, 3 + (i % 2) * 2.5, Math.cos(a) * r); m.lookAt(0, m.position.y, 0); g.add(m); pant.push(p); }
      paso.push((t) => { if (((t * 10) | 0) % 2) pant.forEach((p) => p.act(t)); });
      luces(g, { sol: new V3(-0.6, 0.8, 0.5), solC: '#ffffff', solI: 3, cielo: '#4080ff', suelo: '#101828', hemiI: 0.6 }); exp = 1.1; break; }
    case 'astronauta_sonriente': { // Velocidad del rayo: tormenta eléctrica sobre asfalto mojado
      conCielo(cieloGrad('#05060c', '#1a1c2a', '#05060a', { nubes: 1, estrellas: 0 }));
      const piso = new THREE.Mesh(new THREE.CircleGeometry(160, 64).rotateX(-Math.PI / 2), M({ color: '#141518', metalness: 0.4, roughness: 0.18 })); piso.receiveShadow = true; g.add(piso);
      for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.01, 4), new THREE.MeshBasicMaterial({ color: '#ffe83a', toneMapped: false })); l.position.set(-1.5, 0.01, -60 + i * 9); g.add(l); }
      const flash = new THREE.PointLight('#cfe0ff', 0, 300, 1.2); flash.position.set(0, 60, -40); g.add(flash);
      const rayos = []; const hacerRayo = () => { const pts = []; let p = new V3((Math.random() - 0.5) * 140, 120, -60 - Math.random() * 80); for (let k = 0; k < 14; k++) { pts.push(p.clone()); p = p.clone().add(new V3((Math.random() - 0.5) * 14, -9, (Math.random() - 0.5) * 6)); }
        const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#f4f7ff', transparent: true, toneMapped: false })); ln.userData.t = 0; frente.add(ln); rayos.push(ln); };
      paso.push((t, dt) => { if (Math.random() < dt * 2.2) { hacerRayo(); flash.intensity = 4000; } flash.intensity *= Math.exp(-dt * 12); for (let i = rayos.length - 1; i >= 0; i--) { const r = rayos[i]; r.userData.t += dt; r.material.opacity = Math.max(0, 1 - r.userData.t * 4) * (0.6 + Math.random() * 0.4); if (r.userData.t > 0.3) { frente.remove(r); r.geometry.dispose(); rayos.splice(i, 1); } } });
      luces(g, { sol: new V3(0.3, 1, 0.4), solC: '#aab8ff', solI: 1.6, cielo: '#3a4060', suelo: '#08080a', hemiI: 0.5 }); exp = 1.2; break; }
    case 'messi': { // La final: un estadio de noche
      conCielo(cieloGrad('#02040e', '#0c1a3a', '#02030a', { estrellas: 0.6 })); estadio(frente, paso);
      luces(g, { sol: new V3(0.4, 1, 0.3), solC: '#ffffff', solI: 3.4, cielo: '#9fb8ff', suelo: '#1a2a16', hemiI: 1.0, relleno: ['#ffffff', 1.4, new V3(-0.5, 0.9, -0.4)] }); exp = 1.0; break; }
    case 'mrbeast': { // El desafío final: un set de concurso con montañas de billetes y pantallas
      conCielo(cieloGrad('#020814', '#06203a', '#020608', { estrellas: 0.3 }));
      const piso = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), M({ color: '#06090f', metalness: 0.5, roughness: 0.15 })); piso.receiveShadow = true; g.add(piso);
      for (const r of [9, 14, 20]) { const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 6, 96), new THREE.MeshBasicMaterial({ color: '#36c8ff', toneMapped: false })); a.rotation.x = Math.PI / 2; a.position.y = 0.04; g.add(a); }
      const bm = M({ map: tx('billetes.webp', 1), roughness: 0.7 }); const fajo = new THREE.BoxGeometry(1.6, 0.25, 0.75); sem = 8; const n = 900, im = new THREE.InstancedMesh(fajo, bm, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
      let k = 0; for (const [cx, cz, alto] of [[-16, -12, 6], [17, -10, 7], [-22, 8, 5], [21, 10, 6], [0, -24, 9]]) { for (let y = 0; y < alto * 4 && k < n; y++) { const r = (alto * 4 - y) * 0.35; for (let j = 0; j < 8 && k < n; j++) { const a = az() * 6.28, d = az() * r; q.setFromEuler(new THREE.Euler(0, az() * 6, 0)); m4.compose(new V3(cx + Math.sin(a) * d, y * 0.25 + 0.12, cz + Math.cos(a) * d), q, new V3(1, 1, 1)); im.setMatrixAt(k++, m4); } } }
      im.count = k; im.castShadow = true; im.receiveShadow = true; frente.add(im);
      const reloj = pantallaTex((c, w, h, kk) => { c.fillStyle = '#001018'; c.fillRect(0, 0, w, h); c.font = 'bold 150px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#36e0ff'; c.shadowColor = '#36e0ff'; c.shadowBlur = 30; const s = Math.max(0, 59 - (kk | 0)); c.fillText('00:' + String(s).padStart(2, '0'), w / 2, h / 2); });
      for (const x of [-14, 14]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshBasicMaterial({ map: reloj.t, toneMapped: false })); p.position.set(x, 9, -30); frente.add(p); const marco = new THREE.Mesh(new THREE.BoxGeometry(12.6, 6.6, 0.4), M({ color: '#222', metalness: 0.8, roughness: 0.3 })); marco.position.set(x, 9, -30.25); frente.add(marco); }
      paso.push((t) => reloj.act(t));
      for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(4, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#7fe0ff', transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); c.position.set(-25 + i * 10, 15, -20); c.userData.f = i; frente.add(c); paso.push((t) => { c.rotation.z = Math.sin(t * 0.8 + c.userData.f) * 0.35; }); }
      luces(g, { sol: new V3(0.2, 1, 0.5), solC: '#d8f4ff', solI: 2.6, cielo: '#40a0ff', suelo: '#06101a', hemiI: 0.7 }); exp = 1.1; break; }
    case 'steve_minecraft': { // Mundo de bloques: terreno de cubos con árboles y el sol cuadrado
      conCielo(cieloGrad('#4f8cff', '#bcdcff', '#7aa0d0', { nubes: 0.7, sol: new V3(0.4, 0.5, -1), solC: '#ffffff' }));
      const pix = (cols) => lienzoTex(16, 16, (c) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { c.fillStyle = cols[(hsh(x * 3.1, y * 7.3) * cols.length) | 0]; c.fillRect(x, y, 1, 1); } });
      const tg = pix(['#5fa83a', '#6bb945', '#549a33', '#7ac852']), tt = pix(['#7a5530', '#8a6038', '#6a4828', '#5e4024']), tp = pix(['#8c8c8c', '#9a9a9a', '#7c7c7c']), th = pix(['#3f8a2a', '#4a9a32', '#2f7020']), tm = pix(['#6b4a2a', '#7a5532', '#5a3c22']);
      for (const t of [tg, tt, tp, th, tm]) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; }
      const cubo = new THREE.BoxGeometry(1, 1, 1), mats = { g: M({ map: tg }), t: M({ map: tt }), p: M({ map: tp }), h: M({ map: th, transparent: true, opacity: 0.95 }), m: M({ map: tm }) }, celdas = { g: [], t: [], p: [], h: [], m: [] };
      for (let x = -40; x <= 40; x++) for (let z = -40; z <= 40; z++) { const d = Math.hypot(x, z); let h = d < 8 ? 0 : Math.floor((fbm(x * 0.06, z * 0.06, 4) - 0.35) * 10 * suave(8, 16, d)); h = Math.max(0, h); celdas.g.push([x, h, z]); for (let y = Math.max(0, h - 2); y < h; y++) celdas[y < h - 1 ? 'p' : 't'].push([x, y, z]); }
      sem = 3; for (let i = 0; i < 26; i++) { const a = az() * 6.28, d = 14 + az() * 24, x = Math.round(Math.sin(a) * d), z = Math.round(Math.cos(a) * d), h0 = Math.max(0, Math.floor((fbm(x * 0.06, z * 0.06, 4) - 0.35) * 10 * suave(8, 16, Math.hypot(x, z)))) + 1;
        for (let y = 0; y < 4; y++) celdas.m.push([x, h0 + y, z]); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 3; dy <= 5; dy++) if (Math.abs(dx) + Math.abs(dz) + (dy - 3) < 4) celdas.h.push([x + dx, h0 + dy, z + dz]); }
      const m4 = new THREE.Matrix4(); for (const k in celdas) { const l = celdas[k]; if (!l.length) continue; const im = new THREE.InstancedMesh(cubo, mats[k], l.length); l.forEach(([x, y, z], i) => { m4.makeTranslation(x, y - 0.5, z); im.setMatrixAt(i, m4); }); im.castShadow = k !== 'p'; im.receiveShadow = true; g.add(im); }
      const solc = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: '#fff7c0', toneMapped: false, fog: false })); solc.position.set(400, 500, -1200); solc.lookAt(0, 0, 0); frente.add(solc);
      luces(g, { sol: new V3(0.4, 0.8, -0.6), solC: '#fffbe8', solI: 3.4, cielo: '#9cc8ff', suelo: '#4a6a30', hemiI: 0.8 }); fog = new THREE.Fog('#bcdcff', 40, 160); exp = 1.0; break; }
    case 'no_signal': { // Sin señal: televisores gigantes con estática sobre las barras de color
      conCielo(cieloGrad('#020204', '#0a0a14', '#020204', { estrellas: 0.2 }));
      const bar = lienzoTex(512, 64, (c, w, h) => { const cols = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0']; cols.forEach((k, i) => { c.fillStyle = k; c.fillRect(i * w / 7, 0, w / 7 + 1, h); }); }, [6, 1]);
      const piso = new THREE.Mesh(new THREE.CircleGeometry(70, 64).rotateX(-Math.PI / 2), M({ map: bar, emissive: '#ffffff', emissiveMap: bar, emissiveIntensity: 0.25, metalness: 0.3, roughness: 0.2 })); g.add(piso);
      const est = estatica(), tvs = []; sem = 12;
      for (let i = 0; i < 9; i++) { const tv = new THREE.Group(), s = 2.4 + az() * 3.5; const caja = new THREE.Mesh(new THREE.BoxGeometry(4 * s, 3 * s, 2.6 * s), M({ color: ['#3a2a22', '#bdb6a8', '#2a2a2a'][i % 3], roughness: 0.6 }));
        const pan = new THREE.Mesh(new THREE.PlaneGeometry(3.2 * s, 2.3 * s), est); pan.position.z = 1.31 * s; tv.add(caja, pan);
        for (const sx of [-1, 1]) { const an = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.04 * s, 2 * s), M({ color: '#999', metalness: 0.8 })); an.position.set(sx * 0.5 * s, 2.3 * s, 0); an.rotation.z = -sx * 0.5; tv.add(an); }
        const a = (i / 9) * 6.283, r = 18 + az() * 16; tv.position.set(Math.sin(a) * r, 1.5 * s + az() * 6, Math.cos(a) * r); tv.lookAt(0, tv.position.y * 0.6, 0); tv.userData.f = az() * 6; frente.add(sombra(tv)); tvs.push(tv); }
      paso.push((t) => { est.uniforms.t.value = t; for (const tv of tvs) tv.position.y += Math.sin(t * 1.2 + tv.userData.f) * 0.01; });
      luces(g, { sol: new V3(0, 1, 0.3), solC: '#cfe8ff', solI: 1.6, cielo: '#6080ff', suelo: '#100010', hemiI: 0.8, relleno: ['#ff00c8', 1, new V3(-1, 0.3, 0)] }); exp = 1.2; break; }
    case 'hello_kitty': case 'my_melody': { // Reino de los moños / Jardín de frutillas
      const hk = id === 'hello_kitty';
      conCielo(cieloGrad(hk ? '#ff7fb0' : '#ff9ec0', '#ffe0ec', '#ffc0d8', { nubes: 0.6, sol: new V3(0.3, 0.4, -1), solC: '#fff4e0' }));
      const pm = M(hk ? { color: '#ffa8c8', roughness: 0.6 } : { map: tx('cesped_estadio.webp', 18), color: '#bff0a0' }); if (hk) pm.onBeforeCompile = (sh) => { sh.vertexShader = 'varying vec3 vP0;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP0 = position;'); sh.fragmentShader = 'varying vec3 vP0;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec2 q = fract(vP0.xz * 0.35) - 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 1.0, 1.0), smoothstep(0.17, 0.14, length(q)));'); };
      const piso = new THREE.Mesh(new THREE.CircleGeometry(90, 64).rotateX(-Math.PI / 2), pm); piso.receiveShadow = true; g.add(piso);
      const rojo = M({ color: '#ff2a4a', roughness: 0.25, metalness: 0.1 }), verde = M({ color: '#3faa4a', roughness: 0.6 }), blanco = M({ color: '#ffffff', roughness: 0.4 });
      sem = hk ? 21 : 22; const flot = [];
      for (let i = 0; i < 12; i++) { const o = new THREE.Group(), s = 1.5 + az() * 3;
        if (hk) { for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), rojo); l.scale.set(1.3, 0.85, 0.45); l.position.x = sx * 1.1; l.rotation.z = sx * 0.35; o.add(l); } o.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), rojo)); }
        else { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), rojo); f.scale.set(1, 1.25, 1); const pp = f.geometry.attributes.position; for (let k = 0; k < pp.count; k++) { const y = pp.getY(k); pp.setXYZ(k, pp.getX(k) * (0.6 + 0.4 * (y + 1) / 2), y, pp.getZ(k) * (0.6 + 0.4 * (y + 1) / 2)); } f.geometry.computeVertexNormals(); f.rotation.x = Math.PI; o.add(f);
          for (let k = 0; k < 6; k++) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 6), verde); h.position.y = 1.15; h.rotation.set(Math.PI / 2.4, k * 1.05, 0); o.add(h); }
          for (let k = 0; k < 40; k++) { const d = new V3(az() - 0.5, az() - 0.5, az() - 0.5).normalize(); const se = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), M({ color: '#ffe680' })); se.position.copy(d.multiply(new V3(0.85, 1.1, 0.85))); o.add(se); } }
        const a = az() * 6.28, r = 10 + az() * 28; o.position.set(Math.sin(a) * r, (hk ? 4 + az() * 14 : 1.2 * s), Math.cos(a) * r); o.scale.setScalar(s); o.rotation.y = az() * 6; o.userData.f = az() * 6; frente.add(sombra(o)); if (hk) flot.push(o); }
      for (let i = 0; i < (hk ? 8 : 0); i++) { const sh = new THREE.Shape(); sh.moveTo(0, -0.6); sh.bezierCurveTo(-1.2, 0.2, -0.6, 1.1, 0, 0.5); sh.bezierCurveTo(0.6, 1.1, 1.2, 0.2, 0, -0.6); const c = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 4 }).center(), blanco); const a = az() * 6.28; c.position.set(Math.sin(a) * 40, 22 + az() * 10, Math.cos(a) * 40); c.scale.setScalar(4 + az() * 3); c.lookAt(0, c.position.y, 0); frente.add(c); }
      if (!hk) { const flores = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 1), M({ color: '#ffffff', roughness: 0.5 }), 500), m4 = new THREE.Matrix4(), col = new THREE.Color(); for (let i = 0; i < 500; i++) { const a = az() * 6.28, d = 9 + az() * 50; m4.makeTranslation(Math.sin(a) * d, 0.2, Math.cos(a) * d); flores.setMatrixAt(i, m4); flores.setColorAt(i, col.set(['#ff7aa8', '#ffffff', '#ffd23a', '#ff4d6d'][i % 4])); } g.add(flores); }
      paso.push((t) => { for (const o of flot) { o.position.y += Math.sin(t + o.userData.f) * 0.01; o.rotation.y += 0.004; } });
      luces(g, { sol: new V3(0.4, 0.8, 0.5), solC: '#fff4f0', solI: 3, cielo: '#ffe0ee', suelo: '#ffb0c8', hemiI: 0.8 }); fog = new THREE.Fog('#ffd6e6', 90, 320); exp = 0.82; break; }
    case 'cinnamoroll': { // Cielo de algodón: mar de nubes, islas flotantes y rayos de sol
      conCielo(cieloGrad('#7fc4ff', '#e6f4ff', '#ffffff', { sol: new V3(0.2, 0.35, -1), solC: '#fff7e0', nubes: 0.4 }));
      const base = new THREE.Mesh(new THREE.CircleGeometry(12, 48).rotateX(-Math.PI / 2), M({ color: '#ffffff', roughness: 0.9 })); g.add(base);
      const nube = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), M({ color: '#ffffff', roughness: 1 }), 420), m4 = new THREE.Matrix4(); sem = 30;
      for (let i = 0; i < 420; i++) { const a = az() * 6.28, d = 10 + Math.pow(az(), 0.7) * 120, s = 2 + az() * 7; m4.compose(new V3(Math.sin(a) * d, -s * 0.55 + (az() - 0.5), Math.cos(a) * d), new THREE.Quaternion(), new V3(s, s * 0.6, s)); nube.setMatrixAt(i, m4); }
      nube.receiveShadow = true; g.add(nube);
      for (let i = 0; i < 6; i++) { const is = new THREE.Group(); const roca = new THREE.Mesh(new THREE.ConeGeometry(4, 6, 10), M({ color: '#a89a8a' })); roca.rotation.x = Math.PI; roca.position.y = -3; const pasto = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.6, 20), M({ color: '#8fe08a' })); is.add(roca, pasto);
        const a = i / 6 * 6.28 + 0.5; is.position.set(Math.sin(a) * 45, 12 + (i % 3) * 7, Math.cos(a) * 45); is.userData.f = i; frente.add(sombra(is)); paso.push((t) => { is.position.y += Math.sin(t * 0.7 + is.userData.f) * 0.015; }); }
      for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(10, 120, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); c.position.set(-60 + i * 30, 50, -90); c.rotation.z = 0.35; frente.add(c); }
      luces(g, { sol: new V3(0.3, 0.7, -0.8), solC: '#fff6e8', solI: 3.0, cielo: '#bfe0ff', suelo: '#c8d8f0', hemiI: 0.8 }); fog = new THREE.Fog('#d8ecff', 90, 340); exp = 0.78; break; }
    case 'marshmello': { // Escenario infinito: escenario de recital con láseres, parlantes y pantalla LED
      conCielo(cieloGrad('#000005', '#05001a', '#000000', { estrellas: 0.4 }));
      const piso = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), M({ color: '#050508', metalness: 0.6, roughness: 0.12 })); g.add(piso);
      const eq = pantallaTex((c, w, h, k) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); const n = 32; for (let i = 0; i < n; i++) { const v = (Math.sin(k * 6 + i * 0.7) * 0.5 + 0.5) * (Math.sin(k * 2.3 + i * 0.31) * 0.3 + 0.7); const hh = v * h * 0.9; const gr = c.createLinearGradient(0, h, 0, h - hh); gr.addColorStop(0, '#2ef0ff'); gr.addColorStop(1, '#ff3df0'); c.fillStyle = gr; c.fillRect(i * w / n + 2, h - hh, w / n - 4, hh); } }, 1024, 512);
      const led = new THREE.Mesh(new THREE.PlaneGeometry(48, 22), new THREE.MeshBasicMaterial({ map: eq.t, toneMapped: false })); led.position.set(0, 13, -34); frente.add(led); paso.push((t) => eq.act(t));
      const negro = M({ color: '#111', roughness: 0.5 }), cono = M({ color: '#2a2a2a', metalness: 0.4, roughness: 0.4 });
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const p = new THREE.Group(); const c = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 4), negro); p.add(c); for (const dy of [-1.2, 1.2]) { const pa = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.7, 0.4, 24), cono); pa.rotation.x = Math.PI / 2; pa.position.set(0, dy, 2.05); p.add(pa); } p.position.set(sx * 30, 2.5 + k * 5, -28); p.lookAt(0, p.position.y, 0); frente.add(sombra(p)); }
      const las = []; for (let i = 0; i < 12; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 160, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? '#2ef0ff' : '#ff3df0', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); l.position.set(-22 + i * 4, 1, -30); l.userData.f = i; frente.add(l); las.push(l); }
      paso.push((t) => { for (const l of las) { l.rotation.z = Math.sin(t * 1.3 + l.userData.f * 0.7) * 0.9; l.rotation.x = 0.9 + Math.sin(t * 0.9 + l.userData.f) * 0.3; } });
      luces(g, { sol: new V3(0, 1, 0.6), solC: '#e8d8ff', solI: 1.8, cielo: '#6040ff', suelo: '#000', hemiI: 0.7, relleno: ['#2ef0ff', 1.4, new V3(0, 0.3, -1)] }); exp = 1.2; break; }
    case 'pusheen': { // Galaxia gatuna: planetas donas, estrellas galleta y piso de nube
      conCielo(cieloTex('via_lactea.webp', '#ffc8e0'));
      const piso = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), M({ color: '#d8d0e8', roughness: 1 })); piso.receiveShadow = true; g.add(piso);
      const masa = M({ color: '#d89a5a', roughness: 0.7 }); sem = 40;
      for (let i = 0; i < 7; i++) { const d = new THREE.Group(), r = 6 + az() * 18; d.add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.42, 24, 64), masa));
        const gl = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.43, 24, 64, Math.PI * 2), M({ color: ['#ff8ac0', '#8ad8ff', '#fff0a0', '#c8a0ff'][i % 4], roughness: 0.3 })); gl.scale.set(1, 1, 0.6); gl.position.z = r * 0.12; d.add(gl);
        const a = az() * 6.28; d.position.set(Math.sin(a) * 150, 30 + az() * 90, -120 - az() * 120); d.rotation.set(az(), az(), az()); d.userData.f = az(); frente.add(d); paso.push((t, dt) => { d.rotation.z += dt * 0.1 * (d.userData.f - 0.5); }); }
      for (let i = 0; i < 18; i++) { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? 0.45 : 1; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const s = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1 }).center(), M({ color: '#e8b070', roughness: 0.8 }));
        const a = az() * 6.28; s.position.set(Math.sin(a) * (14 + az() * 20), 3 + az() * 12, Math.cos(a) * (14 + az() * 20)); s.scale.setScalar(1 + az() * 1.5); s.userData.f = az() * 6; frente.add(s); paso.push((t) => { s.rotation.y = t * 0.6 + s.userData.f; s.position.y += Math.sin(t + s.userData.f) * 0.01; }); }
      luces(g, { sol: new V3(0.4, 0.8, 0.4), solC: '#fff0f8', solI: 2.6, cielo: '#ffd0f0', suelo: '#8070a0', hemiI: 0.9 }); exp = 1.1; break; }
    case 'gato_oiia': { // El giro eterno: un túnel de aros arcoíris que gira
      conCielo(cieloGrad('#100020', '#300060', '#100020', { estrellas: 1 }));
      const piso = new THREE.Mesh(new THREE.CircleGeometry(60, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform float t; varying vec2 vP; vec3 hsv(float h){ return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); } void main(){ float r = length(vP), a = atan(vP.y, vP.x); float s = fract(a / 6.2832 * 6.0 + r * 0.06 - t * 0.4); vec3 c = hsv(s) * (0.55 + 0.45 * smoothstep(0.0, 0.1, abs(s - 0.5))); gl_FragColor = vec4(c * 0.8, 1.0); }' }));
      g.add(piso); const aros = [];
      for (let i = 0; i < 24; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(16 + i * 2.2, 0.35, 10, 96), new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(i / 24, 0.9, 0.6), emissive: new THREE.Color().setHSL(i / 24, 0.9, 0.4), metalness: 0.4, roughness: 0.3 })); a.position.y = 2 + i * 1.6; a.rotation.x = Math.PI / 2; a.userData.v = (i % 2 ? 1 : -1) * (0.2 + i * 0.02); frente.add(a); aros.push(a); }
      paso.push((t, dt) => { piso.material.uniforms.t.value = t; for (const a of aros) { a.rotation.z += dt * a.userData.v; a.rotation.y = Math.sin(t * 0.5 + a.position.y) * 0.15; } });
      luces(g, { sol: new V3(0, 1, 0), solC: '#ffffff', solI: 2, cielo: '#ff80ff', suelo: '#200040', hemiI: 0.9 }); exp = 1.1; break; }
    case 'morty': case 'rick': { // Dimensión de los portales / Laboratorio infinito
      const ri = id === 'rick';
      conCielo(ri ? cieloTex('via_lactea.webp', '#80a0a0') : cieloGrad('#0a2a10', '#3a1a5a', '#05100a', { estrellas: 1, nebulosa: '#30ff80' }));
      if (ri) { const piso = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), M({ map: tx('metal_piso.webp', 12), metalness: 0.7, roughness: 0.3 })); piso.receiveShadow = true; g.add(piso); }
      else g.add(terreno({ map: tx('marte_suelo.webp', 16), color: '#9a70c0', crateres: 12, rug: 1.5, caida: 40, s: 5 }));
      const portal = (pos, r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform float t; varying vec2 vU; void main(){ float r = length(vU) * 2.0, a = atan(vU.y, vU.x); float s = sin(a * 3.0 + r * 12.0 - t * 4.0) * 0.5 + 0.5; vec3 c = mix(vec3(0.1, 0.6, 0.15), vec3(0.75, 1.0, 0.4), s) * (1.2 - r * 0.6); c += vec3(0.8, 1.0, 0.6) * smoothstep(0.85, 1.0, r); gl_FragColor = vec4(c, smoothstep(1.0, 0.92, r));\n#include <colorspace_fragment>\n}' }));
        m.position.copy(pos); m.lookAt(0, pos.y, 0); frente.add(m, brillo(pos, '#7dff6a', r * 3.5, 0.45)); paso.push((t) => { m.material.uniforms.t.value = t; }); };
      portal(new V3(0, 9, -26), 8); if (ri) { portal(new V3(-22, 6, -12), 4); portal(new V3(22, 7, -14), 4.5); }
      sem = ri ? 50 : 51;
      if (ri) { const vid = new THREE.MeshStandardMaterial({ color: '#dff6ff', metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.35 });
        for (let i = 0; i < 12; i++) { const tub = new THREE.Group(), h = 3 + az() * 5; tub.add(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, h, 20, 1, true), vid)); const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, h * 0.6, 20), new THREE.MeshBasicMaterial({ color: ['#7dff6a', '#3af0ff', '#ff4fd8'][i % 3], toneMapped: false })); liq.position.y = -h * 0.2; tub.add(liq);
          const a = az() * 6.28, r = 11 + az() * 18; tub.position.set(Math.sin(a) * r, 3 + az() * 8, Math.cos(a) * r); tub.rotation.z = (az() - 0.5) * 0.6; tub.userData.f = az() * 6; frente.add(tub); paso.push((t) => { tub.position.y += Math.sin(t + tub.userData.f) * 0.012; tub.rotation.y = t * 0.2 + tub.userData.f; }); } }
      else { const pl = new THREE.InstancedMesh(new THREE.ConeGeometry(0.6, 4, 7), M({ color: '#5a2a8a', emissive: '#30ff80', emissiveIntensity: 0.25 }), 140), m4 = new THREE.Matrix4(); for (let i = 0; i < 140; i++) { const a = az() * 6.28, d = 10 + az() * 60, s = 0.5 + az() * 2.5; m4.compose(new V3(Math.sin(a) * d, s * 1.8, Math.cos(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler((az() - 0.5) * 0.4, 0, (az() - 0.5) * 0.4)), new V3(s, s, s)); pl.setMatrixAt(i, m4); } pl.castShadow = true; g.add(pl); }
      luces(g, { sol: new V3(-0.4, 0.8, 0.5), solC: ri ? '#e0fff0' : '#d0ffd8', solI: 2.6, cielo: '#40ff80', suelo: '#200a30', hemiI: 0.7, relleno: ['#7dff6a', 1.2, new V3(0, 0.4, -1)] }); exp = 1.1; break; }
    case 'steven': { // Templo de cristal: cristales rosas gigantes, arena y el mar al atardecer
      conCielo(cieloGrad('#6a3a8a', '#ffb0a0', '#ffd8c0', { sol: new V3(0, 0.08, -1), solC: '#ffd080', nubes: 0.3 }));
      g.add(terreno({ map: tx('lobby_arena.jpg', 20), color: '#ffe6d0', crateres: 0, rug: 0.6, caida: 30, s: 6, R: 120 }));
      const mar = new THREE.Mesh(new THREE.CircleGeometry(1500, 64).rotateX(-Math.PI / 2), M({ color: '#5a6ab0', metalness: 0.6, roughness: 0.1 })); mar.position.y = -2.5; g.add(mar);
      const cris = M({ color: '#ff8fc8', emissive: '#ff4fa8', emissiveIntensity: 0.25, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.92 }); sem = 60;
      for (let i = 0; i < 18; i++) { const grupo = new THREE.Group(), a = az() * 6.28, r = 12 + az() * 30; for (let k = 0; k < 5; k++) { const h = 3 + az() * 10, c = new THREE.Mesh(new THREE.CylinderGeometry(0, 0.9, h * 0.25, 6).translate(0, h * 0.125 + h * 0.75 / 2, 0), cris); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, h * 0.75, 6).translate(0, h * 0.75 / 2, 0), cris); const cc = new THREE.Group(); cc.add(b, c); cc.rotation.set((az() - 0.5) * 0.9, az() * 6, (az() - 0.5) * 0.9); cc.scale.setScalar(0.6 + az() * 1.2); grupo.add(cc); }
        grupo.position.set(Math.sin(a) * r, -0.3, Math.cos(a) * r); frente.add(sombra(grupo)); }
      luces(g, { sol: new V3(0.1, 0.25, -1), solC: '#ffc890', solI: 3, cielo: '#ffb8d8', suelo: '#806050', hemiI: 0.9 }); fog = new THREE.Fog('#ffc8b8', 80, 600); exp = 1.0; break; }
    case 'tung_tung_sahur': { // La noche del sahur: la luna, casitas, faroles y tambores
      conCielo(cieloGrad('#03041a', '#1a1450', '#05040a', { estrellas: 1 }));
      const luna = planeta('luna_mapa.webp', 160, new V3(-120, 260, -900), { atm: '#e0e8ff', rot: 0.001 }); frente.add(luna); frente.add(brillo(luna.position, '#c8d8ff', 900, 0.35));
      g.add(terreno({ map: tx('lobby_arena.jpg', 20), color: '#7a6048', rug: 0.8, caida: 30, s: 8, R: 120 }));
      const mad = M({ map: tx('lobby_madera.jpg', 1), color: '#a07850' }), techo = M({ color: '#5a3020' }); sem = 70;
      for (let i = 0; i < 10; i++) { const c = new THREE.Group(), s = 1.5 + az() * 1.5; const cu = new THREE.Mesh(new THREE.BoxGeometry(4 * s, 3 * s, 4 * s), mad); cu.position.y = 1.5 * s; const te = new THREE.Mesh(new THREE.ConeGeometry(3.4 * s, 2.6 * s, 4), techo); te.position.y = 4.3 * s; te.rotation.y = Math.PI / 4; const ven = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: '#ffb050', toneMapped: false })); ven.position.set(0, 1.6 * s, 2.01 * s); c.add(cu, te, ven);
        const a = i / 10 * 6.28, r = 26 + az() * 14; c.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); c.lookAt(0, 0, 0); frente.add(sombra(c)); }
      const piel = M({ color: '#f0e0c0' });
      for (let i = 0; i < 7; i++) { const t = new THREE.Group(), cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 2.6, 24), mad), top = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.1, 24), piel); top.position.y = 1.32; t.add(cuerpo, top); const a = az() * 6.28, r = 10 + az() * 14; t.position.set(Math.sin(a) * r, 2 + az() * 6, Math.cos(a) * r); t.rotation.set(az(), az(), az()); t.userData.f = az() * 6; frente.add(sombra(t)); paso.push((tt) => { t.position.y += Math.sin(tt * 1.4 + t.userData.f) * 0.012; t.rotation.y += 0.004; }); }
      for (let i = 0; i < 24; i++) { const a = az() * 6.28, r = 8 + az() * 30, p = new V3(Math.sin(a) * r, 3 + az() * 12, Math.cos(a) * r); const f = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffb040', toneMapped: false })); f.position.copy(p); frente.add(f, brillo(p, '#ff9a30', 3.5, 0.6)); }
      luces(g, { sol: new V3(-0.3, 0.6, -0.8), solC: '#b8c8ff', solI: 1.8, cielo: '#3a3a8a', suelo: '#100808', hemiI: 0.6, relleno: ['#ffa040', 0.8, new V3(0.5, 0.2, 0.5)] }); exp = 1.25; break; }
    case 'keys': { // Mil cerraduras: llaves doradas gigantes y puertas que brillan
      conCielo(cieloGrad('#0a0418', '#2a0a48', '#05020a', { estrellas: 1, nebulosa: '#8040ff' }));
      const piso = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), M({ color: '#120a20', metalness: 0.7, roughness: 0.15 })); g.add(piso);
      const oro = M({ color: '#ffcf4a', metalness: 0.9, roughness: 0.25, emissive: '#6a4a00', emissiveIntensity: 0.45 }); const sh = new THREE.Shape(); sh.absarc(0, 0, 1.2, 0, Math.PI * 2, false); const ag = new THREE.Path(); ag.absarc(0, 0, 0.6, 0, Math.PI * 2, true); sh.holes.push(ag);
      const ll = new THREE.Shape(); ll.moveTo(1.1, -0.18); ll.lineTo(5, -0.18); ll.lineTo(5, -0.9); ll.lineTo(4.5, -0.9); ll.lineTo(4.5, -0.5); ll.lineTo(4, -0.5); ll.lineTo(4, -0.8); ll.lineTo(3.5, -0.8); ll.lineTo(3.5, -0.18); ll.lineTo(3.5, 0.18); ll.lineTo(1.1, 0.18); ll.closePath();
      const geoL = [new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08 }), new THREE.ExtrudeGeometry(ll, { depth: 0.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 })]; sem = 80;
      for (let i = 0; i < 16; i++) { const k = new THREE.Group(); for (const gg of geoL) k.add(new THREE.Mesh(gg, oro)); const a = az() * 6.28, r = 10 + az() * 26; k.position.set(Math.sin(a) * r, 3 + az() * 16, Math.cos(a) * r); k.scale.setScalar(0.8 + az() * 1.6); k.userData.f = az() * 6; frente.add(sombra(k)); paso.push((t) => { k.rotation.y = t * 0.5 + k.userData.f; k.position.y += Math.sin(t + k.userData.f) * 0.012; }); }
      for (let i = 0; i < 5; i++) { const p = new THREE.Group(); const marco = new THREE.Mesh(new THREE.BoxGeometry(5, 8, 0.5), M({ color: '#3a2060', metalness: 0.5, roughness: 0.4 })); const luz = new THREE.Mesh(new THREE.PlaneGeometry(4, 7), new THREE.MeshBasicMaterial({ color: '#ffe8a0', toneMapped: false })); luz.position.z = 0.26; p.add(marco, luz);
        const a = -0.9 + i * 0.45; p.position.set(Math.sin(a) * 34, 4, -Math.cos(a) * 34); p.lookAt(0, 4, 0); frente.add(p, brillo(p.position, '#ffd070', 18, 0.35)); }
      luces(g, { sol: new V3(0.3, 1, 0.5), solC: '#fff0d8', solI: 2.4, cielo: '#8060ff', suelo: '#100818', hemiI: 0.7 }); exp = 1.15; break; }
    case 'mr_bean': { // Comedia en gris: un living gigante con un osito y la tele vieja
      conCielo(cieloGrad('#30302c', '#4a463e', '#1a1814', {}));
      const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), M({ map: tx('lobby_parquet.jpg', 8), roughness: 0.5 })); piso.receiveShadow = true; g.add(piso);
      const pap = lienzoTex(256, 256, (c, w, h) => { c.fillStyle = '#b8a88a'; c.fillRect(0, 0, w, h); c.fillStyle = '#a89878'; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 12, h); c.fillStyle = 'rgba(120,100,70,.4)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(16 + (i % 8) * 32, 16 + ((i / 8) | 0) * 52, 5, 0, 7); c.fill(); } }, [10, 3]);
      for (const [x, z, r] of [[0, -30, 0], [-30, 0, Math.PI / 2], [30, 0, -Math.PI / 2], [0, 30, Math.PI]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(60, 22), M({ map: pap })); w.position.set(x, 11, z); w.rotation.y = r; g.add(w); }
      const cafe = M({ color: '#8a5a32', roughness: 0.95 }), oso = new THREE.Group(); const cu = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 24), cafe); cu.scale.set(1, 1.15, 0.9); cu.position.y = 3.4; const ca = new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 24), cafe); ca.position.y = 7.6;
      for (const sx of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 14), cafe); o.position.set(sx * 1.5, 9.3, 0); oso.add(o); const br = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), cafe); br.scale.set(1, 1.6, 1); br.position.set(sx * 3, 4.2, 0.6); oso.add(br); const pi = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), cafe); pi.position.set(sx * 1.6, 0.9, 1.4); oso.add(pi); const oj = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), M({ color: '#111', roughness: 0.2 })); oj.position.set(sx * 0.7, 8, 1.9); oso.add(oj); }
      const ho = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 14), M({ color: '#c8a080' })); ho.position.set(0, 7.2, 1.85); oso.add(cu, ca, ho); oso.position.set(-11, 0, -18); oso.rotation.y = 0.4; frente.add(sombra(oso));
      const tv = new THREE.Group(); const caja = new THREE.Mesh(new THREE.BoxGeometry(6, 4.6, 4), M({ color: '#4a3a2a', roughness: 0.5 })); const est = estatica(); const pan = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4), est); pan.position.z = 2.01; tv.add(caja, pan); tv.position.set(12, 2.3, -20); tv.lookAt(0, 2.3, 0); frente.add(sombra(tv)); paso.push((t) => { est.uniforms.t.value = t; });
      const sillon = new THREE.Group(), tela = M({ color: '#6a3a2a', roughness: 0.9 }); const as = new THREE.Mesh(new THREE.BoxGeometry(5, 1.5, 4), tela); as.position.y = 1.2; const re = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 1), tela); re.position.set(0, 3, -1.6); sillon.add(as, re); for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 4), tela); b.position.set(sx * 2.7, 1.8, 0); sillon.add(b); } sillon.position.set(16, 0, 6); sillon.rotation.y = -1.9; frente.add(sombra(sillon));
      const lamp = new THREE.PointLight('#ffd8a0', 300, 60, 2); lamp.position.set(0, 18, 0); g.add(lamp);
      luces(g, { sol: new V3(0.3, 1, 0.4), solC: '#ffe8c8', solI: 2.2, cielo: '#d8c8a8', suelo: '#40301c', hemiI: 0.7 }); exp = 1.1; break; }
    case 'vick': default: { // El gorro mítico: noche nevada con aurora y el gorro de estrellas
      conCielo(cieloGrad('#02041a', '#0a1440', '#05060a', { estrellas: 1, aurora: 1 }));
      g.add(terreno({ map: tx('lobby_nieve.jpg', 16), color: '#e8f0ff', rug: 1.2, caida: 40, s: 9, R: 130 }));
      const gorro = new THREE.Group(), lana = M({ color: '#ffd36b', emissive: '#ff9a30', emissiveIntensity: 0.2, roughness: 0.8 }), lana2 = M({ color: '#b46bff', emissive: '#6a2aff', emissiveIntensity: 0.2, roughness: 0.8 });
      const cop = new THREE.Mesh(new THREE.SphereGeometry(6, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), lana); const bor = new THREE.Mesh(new THREE.TorusGeometry(6, 1.2, 16, 48), lana2); bor.rotation.x = Math.PI / 2; const pom = new THREE.Mesh(new THREE.SphereGeometry(1.8, 24, 16), lana2); pom.position.y = 6.6; gorro.add(cop, bor, pom);
      gorro.position.set(0, 24, -40); frente.add(gorro); paso.push((t) => { gorro.rotation.y = t * 0.3; gorro.position.y = 24 + Math.sin(t) * 0.8; });
      luces(g, { sol: new V3(-0.3, 0.8, -0.5), solC: '#c8d8ff', solI: 2, cielo: '#6a8aff', suelo: '#202838', hemiI: 0.8, relleno: ['#ffd36b', 0.7, new V3(0, 0.5, -1)] }); exp = 1.15; break; }
  }
  // (el entorno para los reflejos: el cielo del dominio, una vez)
  let env = null;
  if (ren && cieloEnv) { try { const pm = new THREE.PMREMGenerator(ren), s = new THREE.Scene(), c = cieloEnv.clone(); c.scale.setScalar(0.05); s.add(c); env = pm.fromScene(s, 0.02).texture; pm.dispose(); } catch { env = null; } }
  return { grupo: g, env, exp, fog, luzMundo,
    orientar(yaw) { frente.rotation.y = yaw; if (cieloEnv) cieloEnv.rotation.y = 0; },
    paso(t, dt) { if (cieloEnv && cieloEnv.material.uniforms) cieloEnv.material.uniforms.t.value = t; for (const f of paso) f(t, dt); },
    liberar() { g.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); if (env) env.dispose(); } };
}
