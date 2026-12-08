// acto 2: el dominio (Júpiter), los Keys, el aguijón-llave, CaseOh y su aura holograma
import * as B from './base.js';
const { THREE, esc, V3, cl, lerp, suave, azar, fbm, hsh, texCanvas, texSuave } = B;

// ---------- el dominio: suelo de tierra, rocas, estrellas y Júpiter ----------
export const DOM = new THREE.Group(); DOM.visible = false; esc.add(DOM);
export function armarDominio(c) {
  const texT = texCanvas(512, 512, (g, w) => { const im = g.createImageData(w, w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 34, y / 34, 6), m = fbm(x / 7 + 9, y / 7, 3), k = (y * w + x) * 4, v = 40 + n * 60 + m * 22;
      im.data[k] = v * 1.12; im.data[k + 1] = v * 0.78; im.data[k + 2] = v * 0.62; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); });
  texT.wrapS = texT.wrapT = THREE.RepeatWrapping; texT.repeat.set(40, 40);
  const geo = new THREE.PlaneGeometry(700, 700, 220, 220); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); let y = (fbm(x * 0.04 + 3, z * 0.04, 5) - 0.5) * 2.4 * cl((d - 9) / 30) + (fbm(x * 0.5, z * 0.5, 3) - 0.5) * 0.12;
    if (d > 120) y += Math.pow((d - 120) / 110, 2) * 30 * fbm(x * 0.012 + 7, z * 0.012, 4); p.setY(i, y * cl(d / 6) - 0.035); }
  geo.computeVertexNormals(); const suelo = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texT, color: '#b98f78', roughness: 0.96 })); suelo.receiveShadow = true; suelo.position.set(c.x, c.y, c.z); DOM.add(suelo);
  const roca = new THREE.MeshStandardMaterial({ color: '#6a4c42', roughness: 1, flatShading: true });
  for (let i = 0; i < 110; i++) { const a = azar(i) * 6.28, r = 6 + azar(i + 50) * 90, s = 0.15 + azar(i + 9) * (r > 30 ? 3.2 : 0.9); const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), roca);
    m.position.set(c.x + Math.cos(a) * r, c.y + s * 0.25, c.z + Math.sin(a) * r); m.rotation.set(azar(i + 1) * 3, azar(i + 2) * 3, 0); m.scale.y = 0.55 + azar(i + 4) * 0.4; m.castShadow = m.receiveShadow = true; DOM.add(m); }
  { const n = 6000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = new V3(azar(i) - 0.5, azar(i + 6000) * 0.95 - 0.12, azar(i + 12000) - 0.5).normalize().multiplyScalar(2800); pos.set([v.x + c.x, v.y + c.y, v.z + c.z], i * 3); const b = 0.5 + azar(i + 3) * 0.5; col.set([b, b * (0.9 + azar(i + 5) * 0.1), b * (0.85 + azar(i + 7) * 0.15)], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const st = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, fog: false })); st.userData.sinMascara = true; DOM.add(st); }
  // Júpiter: bandas con turbulencia y la gran mancha roja
  const texJ = texCanvas(1024, 512, (g, w, h) => { const im = g.createImageData(w, h);
    const pal = [[226, 212, 186], [196, 160, 120], [238, 226, 205], [170, 120, 88], [222, 196, 160], [150, 110, 84], [232, 220, 196], [188, 146, 108]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const la = y / h; const tur = (fbm(x / 60, y / 18, 5) - 0.5) * 0.06 + (fbm(x / 14 + 3, y / 9, 3) - 0.5) * 0.015;
      const b = (la + tur) * 14 + 28, i0 = Math.floor(b) % pal.length, f = b - Math.floor(b), i1 = (i0 + 1) % pal.length, ss = f * f * (3 - 2 * f);
      let col = [0, 1, 2].map((k) => pal[i0][k] * (1 - ss) + pal[i1][k] * ss);
      const dx = (x / w - 0.62) * 2.2, dy = (la - 0.64) * 6.5, dr = dx * dx + dy * dy; if (dr < 1) { const kk = (1 - dr) * 0.85; col = [col[0] * (1 - kk) + 190 * kk, col[1] * (1 - kk) + 92 * kk, col[2] * (1 - kk) + 64 * kk]; }
      const k = (y * w + x) * 4; im.data[k] = col[0]; im.data[k + 1] = col[1]; im.data[k + 2] = col[2]; im.data[k + 3] = 255; } g.putImageData(im, 0, 0); });
  const jup = new THREE.Mesh(new THREE.SphereGeometry(900, 96, 64), new THREE.MeshStandardMaterial({ map: texJ, roughness: 1, fog: false }));
  jup.position.set(c.x + 380, c.y + 330, c.z - 2600); jup.rotation.set(0.12, 0.6, 0.08); DOM.add(jup);
  const luzJ = new THREE.DirectionalLight('#fff1dc', 2.4); luzJ.position.copy(jup.position).add(new V3(2400, 900, 1500)); luzJ.target = jup; DOM.add(luzJ); // (sólo ilumina a Júpiter por el ángulo)
  return { suelo, jup };
}

// ---------- el aguijón-llave: vértebras facetadas (sin cilindros), espinas y la paleta de la llave al final ----------
const N_AN = 7, N_SEG = 56;
const mAg = new THREE.MeshStandardMaterial({ color: '#c99a3e', metalness: 0.85, roughness: 0.32, flatShading: true, emissive: '#2a1400', emissiveIntensity: 0.4 });
export const AGU = (() => { const nTri = N_SEG * N_AN * 2 + 40 * 6 + 400; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nTri * 9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nTri * 9), 3));
  const m = new THREE.Mesh(g, mAg); m.castShadow = true; m.frustumCulled = false; m.visible = false; esc.add(m); return m; })();
// la paleta (los dientes de la llave): un perfil plano facetado, extruido
const PALETA = (() => { const s = new THREE.Shape(); const P = [[0, -0.05], [0.26, -0.06], [0.3, -0.16], [0.36, -0.16], [0.38, -0.07], [0.44, -0.07], [0.47, -0.19], [0.53, -0.19], [0.55, -0.06], [0.66, -0.05], [0.72, 0.0], [0.66, 0.05], [0, 0.05]];
  s.moveTo(P[0][0], P[0][1]); for (const q of P.slice(1)) s.lineTo(q[0], q[1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -0.025);
  const m = new THREE.Mesh(g, mAg); m.castShadow = true; m.visible = false; esc.add(m); return m; })();
// el ojo de la llave pegado a la espalda (anillo facetado de 7 lados)
const OJO = (() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 5, 7), mAg); m.castShadow = true; m.visible = false; esc.add(m); return m; })();
const _t = new V3(), _n = new V3(), _b = new V3(), _q = new V3();
// pts: los puntos de control (de la espalda a la punta); k: cuánto salió (0..1); rotura: desde dónde no existe (1 = entero)
export function aguijon(pts, k = 1, rotura = 1, t = 0) {
  if (k <= 0.001) { AGU.visible = PALETA.visible = OJO.visible = false; return null; }
  AGU.visible = OJO.visible = true; PALETA.visible = rotura >= 0.999;
  const cur = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), fr = cur.computeFrenetFrames(N_SEG, false);
  const P = AGU.geometry.attributes.position.array, Nn = AGU.geometry.attributes.normal.array; let v = 0;
  const largo = Math.min(k, rotura);
  const anillo = (i) => { const u = (i / N_SEG) * largo, c = cur.getPointAt(u), j = Math.min(N_SEG, Math.round(u * N_SEG)), nn = fr.normals[j], bb = fr.binormals[j];
    const vert = Math.pow(Math.max(0, Math.sin(u * Math.PI * 16)), 3), r = lerp(0.12, 0.035, u) * (1 + 0.32 * vert) * (0.92 + 0.16 * hsh(i, 3.1));
    const out = []; for (let a = 0; a < N_AN; a++) { const an = (a / N_AN) * Math.PI * 2 + hsh(i, a) * 0.35 + i * 0.21, rr = r * (0.85 + 0.3 * hsh(a, i)); out.push(c.clone().addScaledVector(nn, Math.cos(an) * rr).addScaledVector(bb, Math.sin(an) * rr)); } return out; };
  const tri = (a, b, c) => { _t.subVectors(b, a); _n.subVectors(c, a); _b.crossVectors(_t, _n).normalize(); for (const p of [a, b, c]) { P[v] = p.x; P[v + 1] = p.y; P[v + 2] = p.z; Nn[v] = _b.x; Nn[v + 1] = _b.y; Nn[v + 2] = _b.z; v += 3; } };
  let prev = anillo(0);
  for (let i = 1; i <= N_SEG; i++) { const cur2 = anillo(i);
    for (let a = 0; a < N_AN; a++) { const a2 = (a + 1) % N_AN; tri(prev[a], cur2[a], cur2[a2]); tri(prev[a], cur2[a2], prev[a2]); }
    // (espinas dorsales cada 5 anillos)
    if (i % 5 === 0 && i < N_SEG - 3) { const u = (i / N_SEG) * largo, c = cur.getPointAt(u), j = Math.min(N_SEG, Math.round(u * N_SEG)); const top = c.clone().addScaledVector(fr.normals[j], lerp(0.34, 0.12, u)).addScaledVector(fr.tangents[j], -0.06);
      tri(cur2[0], cur2[1], top); tri(cur2[1], cur2[2], top); tri(cur2[N_AN - 1], cur2[0], top); }
    prev = cur2; }
  // (la punta cerrada)
  const fin = cur.getPointAt(largo); for (let a = 0; a < N_AN; a++) tri(prev[a], fin, prev[(a + 1) % N_AN]);
  AGU.geometry.setDrawRange(0, v / 3); AGU.geometry.attributes.position.needsUpdate = true; AGU.geometry.attributes.normal.needsUpdate = true; AGU.geometry.computeBoundingSphere();
  // la paleta en la punta, alineada con la tangente; el ojo en la espalda
  const tg = cur.getTangentAt(largo), jn = fr.normals[N_SEG]; PALETA.position.copy(fin); const m4 = new THREE.Matrix4().makeBasis(tg, jn, new V3().crossVectors(tg, jn)); PALETA.quaternion.setFromRotationMatrix(m4); PALETA.scale.setScalar(1.0);
  const t0 = cur.getTangentAt(0.001); OJO.position.copy(pts[0]).addScaledVector(t0, -0.12); OJO.quaternion.setFromUnitVectors(new V3(0, 0, 1), t0); OJO.rotateZ(t * 0.5);
  return { punta: fin, tangente: tg, curva: cur };
}

// ---------- el aura holograma de CaseOh (una copia grande, azul, de líneas) ----------
export function holograma(p, op = {}) {
  const u = { t: { value: 0 }, a: { value: 1 } }, base = op.base || 0, lado = op.lado ?? THREE.DoubleSide;
  p.m.traverse((o) => { if (!o.isMesh) return; o.castShadow = false; o.receiveShadow = false; if (!op.mascara) o.userData.sinMascara = true;
    const mp = o.material && o.material.map;
    o.material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: op.opaco ? THREE.NormalBlending : THREE.AdditiveBlending, side: lado, defines: op.opaco ? { OPACO: 1 } : {},
      uniforms: { t: u.t, a: u.a, base: { value: base }, mapa: { value: mp || null }, conMapa: { value: mp ? 1 : 0 } },
      vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec2 vU; void main(){ vU = uv;\n#include <skinbase_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <beginnormal_vertex>\n#include <skinnormal_vertex>\nvN = normalize(normalMatrix * objectNormal); vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vV = normalize(-mv.xyz); vW = (modelMatrix * vec4(transformed, 1.0)).xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float t, a, base, conMapa; uniform sampler2D mapa; varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec2 vU; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); float lum = conMapa > 0.5 ? dot(texture2D(mapa, vU).rgb, vec3(0.3, 0.59, 0.11)) : 0.5; float lin = 0.6 + 0.4 * step(0.5, fract(vW.y * 22.0 - t * 2.0)); float fl = 0.85 + 0.15 * sin(t * 37.0) * sin(t * 13.0); float gl = step(0.965, fract(sin(floor(vW.y * 40.0) * 12.9898 + floor(t * 12.0) * 78.233) * 43758.5)); vec3 c = vec3(0.22, 0.6, 1.0) * (f * (1.6 - base * 0.8) + 0.12 - base * 0.07 + base * (0.08 + lum * 0.62)) * lin * fl + vec3(0.6, 0.9, 1.0) * gl * 0.35 * base; \n#ifdef OPACO\n gl_FragColor = vec4(c * 1.25, a * (0.6 + f * 0.38));\n#else\n gl_FragColor = vec4(c * a, 1.0);\n#endif\n }' }); });
  return u;
}
