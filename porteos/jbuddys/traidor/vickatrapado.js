// «Vick atrapado» (9:16): de noche en el lobby navideño de JXMod. Juni (el personaje del dueño, 3D de Rezona con
// esqueleto completo) toca el teclado junto al árbol gigante; pasa Vick (2.5D: fotogramas en perspectiva), se asusta,
// se le vuela la galera, la agarra en un impact frame a 4 fps; Juni se impresiona, tumba el teclado, saca su bola,
// persecución en primera persona, Vick corre con las piernas hechas un óvalo, su punto de vista, choca, despierta,
// lo atrapa, el celu con la app de JBuddys real que se vuelve PS1 y cae en la casa; final bailando con «Juega JBuddys».
// Los personajes son como son; lo caricaturesco es el ritmo: frenadas, aceleradas, poses que pegan, VFX suaves.
// Todo determinista: cuadro(t).
import * as B from './base.js';
import { crearCorto, fuentes } from './kit.js';
import { GRADOS } from './post.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const { THREE, esc, cam, ren, W, H, V3, cl, lerp, suave, eio, eout, ein, rebote, azar, hsh, mirar, texSuave, cieloMat, sueloY, recortar } = B;

const Q = new URLSearchParams(location.search);
const DUR = 44;
const C = crearCorto({ titulo: 'Vick atrapado', dur: DUR, cancionDesde: 36, cancionHasta: 8, sfx: 'sfx_vick.mp3',
  aviso: 'Ya trae música (Kevin MacLeod) y efectos. Opcional: elegí «Gangnam Style» y suena en el baile (desde el segundo 36)' });
const { S, toma } = C;
await fuentes([['ArchivoBlack', 'xArchivoBlack.woff2']]);
await document.fonts.load('100px Lilita');

// ---------- la noche ----------
GRADOS.navidad = { lift: [0.02, 0.018, 0.045], gam: [1.0, 1.0, 1.03], gain: [1.06, 1.0, 0.97], sat: 1.12, cont: 1.1, vig: 0.42, ca: 0.003, grano: 0.03, flare: '#ffd2a0' };
GRADOS.ps1 = { lift: [0.0, 0.0, 0.0], gam: [1, 1, 1], gain: [1, 1, 1], sat: 1.0, cont: 1.0, vig: 0.12, ca: 0.0, grano: 0.01, flare: '#ffffff' };
const J = await B.cargarLobby({});
const cielo = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), cieloMat('#050818', '#101a40', '#2a2c5c', [-0.35, 0.42, -0.84], '#dfe8ff', 1)); esc.add(cielo);
esc.fog = new THREE.Fog('#161d42', 35, 300);
ren.toneMappingExposure = 0.98;
const luna = new THREE.DirectionalLight('#9fb3ff', 0.75); luna.castShadow = true; luna.shadow.mapSize.set(2048, 2048); luna.shadow.bias = -0.0004; luna.shadow.normalBias = 0.02;
Object.assign(luna.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 120 }); esc.add(luna, luna.target);
const LUNA = new V3(-0.25, 0.75, 0.6).normalize();
function lunaEn(c) { luna.position.copy(c).addScaledVector(LUNA, 50); luna.target.position.copy(c); luna.target.updateMatrixWorld(); }
esc.add(new THREE.HemisphereLight('#5d6cc0', '#3a2430', 1.25));
const calida = new THREE.PointLight('#ffb366', 34, 16, 1.4); esc.add(calida); // (el resplandor del árbol: luz de atrás)
const clave = new THREE.SpotLight('#ffe0bf', 42, 30, 0.36, 0.9, 1.6); clave.castShadow = true; clave.shadow.mapSize.set(1024, 1024); clave.shadow.bias = -0.0005; esc.add(clave, clave.target);
const relleno = new THREE.PointLight('#7fa0ff', 3, 12, 1.5); esc.add(relleno);
function luces(centro, desdeCam, kc = 1) { clave.intensity = 42 * kc; const ha = new V3(-centro.x, 0, -centro.z).normalize(); calida.position.copy(centro).addScaledVector(ha, 4.5).add(new V3(0, 2.8, 0)); clave.position.copy(desdeCam); clave.target.position.copy(centro); clave.target.updateMatrixWorld();
  relleno.position.copy(centro).add(new V3(-2.2, 1.6, 1.5)); lunaEn(centro); }
// la nieve que cae
const nieve = (() => { const n = 1600, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texSuave, size: 0.06, transparent: true, depthWrite: false, opacity: 0.9, color: '#ffffff' })); p.frustumCulled = false; esc.add(p); return p; })();
function nevar(t, c, a = 1, viento = 0) { const p = nieve.geometry.attributes.position, n = p.count; nieve.visible = a > 0; nieve.material.opacity = 0.9 * a;
  for (let i = 0; i < n; i++) { const vida = 8, f = ((t + azar(i) * vida) % vida) / vida;
    p.setXYZ(i, c.x + (azar(i + 1) - 0.5) * 18 + Math.sin(t * 0.7 + i) * 0.35 + viento * f, c.y + 8 - f * 10, c.z + (azar(i + 2) - 0.5) * 18 + Math.cos(t * 0.5 + i * 1.3) * 0.35);
    const dx = p.getX(i) - cam.position.x, dy = p.getY(i) - cam.position.y, dz = p.getZ(i) - cam.position.z, d = Math.hypot(dx, dy, dz); if (d < 1.4) { const k = 1.4 / Math.max(d, 1e-3); p.setXYZ(i, cam.position.x + dx * k, cam.position.y + dy * k, cam.position.z + dz * k); } } // (ningún copo pegado a la cámara)
  p.needsUpdate = true; }

// ---------- dónde ----------
const yG = sueloY(0, 25.6);
const JP = new V3(0, yG, 25.6), GIRO_J = Math.PI, FJ = new V3(Math.sin(GIRO_J), 0, Math.cos(GIRO_J)); // (mira a Vick, un poco hacia la cámara)           // Juni (mira a +z, hacia la cámara A; el árbol atrás)
const CAM_A = new V3(0.6, yG + 1.3, 32.0), MIRA_A = new V3(0.22, yG + 1.22, 26.1);
const RJ = new V3(-FJ.z, 0, FJ.x), VB = JP.clone().addScaledVector(FJ, 2.8), VA = VB.clone().addScaledVector(RJ, 3.8); // (Vick pasa por delante de Juni, de derecha a izquierda, entre él y el árbol)

// ---------- Juni ----------
const gJ = await B.cargar('juni/juni.glb'); gJ.scene.rotation.y = -Math.PI / 2; // (el modelo mira a +X: lo giro a +Z)
const JU = B.personaje(gJ, 1.72);
JU.m.traverse((o) => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { m.envMapIntensity = 0.6; } } });
const hJ = (n) => JU.h[n];
// en primera persona se recorta lo que está pegado a los ojos (capucha, auriculares, cuello): quedan brazos y manos
const CORTE = { c: { value: new V3() }, r: { value: 0 } };
JU.m.traverse((o) => { if (!o.isMesh) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { m.onBeforeCompile = (sh) => { sh.uniforms.cC = CORTE.c; sh.uniforms.cR = CORTE.r;
  sh.vertexShader = 'varying vec3 vWPc;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPc = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = 'uniform vec3 cC; uniform float cR; varying vec3 vWPc;\n' + sh.fragmentShader.replace('void main() {', 'void main() { if (distance(vWPc, cC) < cR) discard;'); }; m.customProgramCacheKey = () => 'juniCorte'; } });
const _qa = new THREE.Quaternion(), _qp = new THREE.Quaternion();
const wp = (b) => { b.updateWorldMatrix(true, false); return b.getWorldPosition(new V3()); };
function rotW(b, eje, ang) { if (!b || !ang) return; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_qp); _qa.setFromAxisAngle(eje, ang);
  b.quaternion.premultiply(_qp.clone().invert().multiply(_qa).multiply(_qp)); }
function aimW(b, hijo, dir, k = 1) { if (!b || !hijo) return; b.updateWorldMatrix(true, true); const a = b.getWorldPosition(new V3()), c = hijo.getWorldPosition(new V3());
  const q = new THREE.Quaternion().setFromUnitVectors(c.sub(a).normalize(), dir.clone().normalize()); if (k < 1) q.slerp(new THREE.Quaternion(), 1 - k);
  b.parent.getWorldQuaternion(_qp); b.quaternion.premultiply(_qp.clone().invert().multiply(q).multiply(_qp)); }
const loc = (p, x, y, z) => new V3(x, y, z).applyQuaternion(p.raiz.getWorldQuaternion(new THREE.Quaternion())); // (de su espacio —mira +Z, su izquierda +X— al mundo)
// IK de dos huesos (brazo o pierna): llega a «obj» con el codo/rodilla hacia «polo»
function ik(p, a, b, c, obj, polo) { const A = wp(p.h[a]), Bp = wp(p.h[b]), Cp = wp(p.h[c]); const la = A.distanceTo(Bp), lb = Bp.distanceTo(Cp);
  const d = obj.clone().sub(A); const L = cl(d.length(), Math.abs(la - lb) + 1e-3, la + lb - 1e-3); d.normalize();
  const ca = cl((la * la + L * L - lb * lb) / (2 * la * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
  const pv = polo.clone().sub(A); pv.sub(d.clone().multiplyScalar(pv.dot(d))); if (pv.lengthSq() < 1e-8) pv.set(0, 0, 1); pv.normalize();
  aimW(p.h[a], p.h[b], d.clone().multiplyScalar(ca).add(pv.multiplyScalar(sa))); aimW(p.h[b], p.h[c], obj.clone().sub(wp(p.h[b]))); }
// los dedos: k (0 abiertos, 1 puño) por dedo [pulgar, índice, medio, anular, meñique]
const DEDOS = ['Thumb', 'Index', 'Mid', 'Ring', 'Pinky'];
function dedos(p, lado, ks) { const f = wp(p.h[lado + '_Mid2']).sub(wp(p.h[lado + '_Mid1'])).normalize(), l = wp(p.h[lado + '_Index1']).sub(wp(p.h[lado + '_Pinky1'])).normalize();
  const n = lado === 'L' ? new V3().crossVectors(f, l) : new V3().crossVectors(l, f); n.normalize(); const u = new V3().crossVectors(f, n).normalize();
  DEDOS.forEach((d, i) => { const k = Array.isArray(ks) ? ks[i] : ks; if (!k) return; for (let s = 1; s <= 3; s++) { const b = p.h[lado + '_' + d + s]; if (!b) continue;
    if (i === 0) rotW(b, n.clone().multiplyScalar(lado === 'L' ? -1 : 1), k * (s === 1 ? 0.35 : 0.5)); else rotW(b, u, k * (s === 1 ? 1.0 : s === 2 ? 1.3 : 0.9)); } }); }
function mirarA(p, obj, k = 1, maxYaw = 1.1) { const hd = wp(p.h.Head), fw = loc(p, 0, 0, 1); const d = obj.clone().sub(hd).normalize();
  const yaw = cl(Math.atan2(d.x, d.z) - Math.atan2(fw.x, fw.z), -maxYaw, maxYaw), pitch = cl(Math.asin(cl(d.y, -1, 1)), -0.7, 0.6);
  rotW(p.h.NeckTwist01, new V3(0, 1, 0), yaw * 0.35 * k); rotW(p.h.Head, new V3(0, 1, 0), yaw * 0.65 * k); rotW(p.h.Head, loc(p, 1, 0, 0), -pitch * k); }

// ---------- la cara de Juni: calcomanía pegada al hueso Head (o.o y 💥o💥) ----------
const CJ = await (await fetch('juni/cara.json')).json();
const cargarImg = (u) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = u; });
const imgCara = await cargarImg('juni/cara_base.png');
const lzC = document.createElement('canvas'); lzC.width = CJ.w; lzC.height = CJ.h; const gC = lzC.getContext('2d');
const texCara = new THREE.CanvasTexture(lzC); texCara.colorSpace = THREE.SRGBColorSpace;
let mallaJ = null; JU.m.traverse((o) => { if (o.isSkinnedMesh && !mallaJ) mallaJ = o; });
const caraM = (() => { const gw = CJ.gw, gh = CJ.gh, pos = new Float32Array(CJ.pts), uv = [], ix = [], si = [], sw = [];
  const hi = mallaJ.skeleton.bones.indexOf(JU.h.Head);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { uv.push(x / (gw - 1), 1 - y / (gh - 1)); si.push(hi, 0, 0, 0); sw.push(1, 0, 0, 0); }
  for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) { const a = y * gw + x, b = a + 1, c = a + gw, d = c + 1; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.computeVertexNormals();
  const nr = g.attributes.normal; let sx = 0; for (let i = 0; i < nr.count; i++) sx += nr.getX(i); if (sx < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.setIndex(ix); g.computeVertexNormals(); }
  const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ map: texCara, transparent: true, roughness: 0.75, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false, side: THREE.DoubleSide }));
  m.bind(mallaJ.skeleton, mallaJ.bindMatrix); mallaJ.parent.add(m); m.position.copy(mallaJ.position); m.quaternion.copy(mallaJ.quaternion); m.scale.copy(mallaJ.scale);
  m.frustumCulled = false; m.visible = false; m.renderOrder = 2; return m; })();
const [OJ1, OJ2] = CJ.ojos, BOCA = CJ.boca;
function estallido(g, x, y, r, puntas, rot, cols) { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
  for (let i = 0; i < puntas * 2; i++) { const a = i * Math.PI / puntas, rr = i % 2 ? r * 0.45 : r * (0.85 + 0.15 * azar(i + puntas)); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath();
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c)); g.fillStyle = gr; g.fill(); g.lineJoin = 'round'; g.lineWidth = 2.5; g.strokeStyle = '#d9471a'; g.stroke(); g.restore(); }
// modo: 'oo' (ojitos de punto) o 'boom' (ojos estallido y boca en o); k: cuánto (para el pop)
function cara(modo, t = 0, k = 1) { caraM.visible = !!modo; if (!modo) return; gC.clearRect(0, 0, CJ.w, CJ.h); gC.drawImage(imgCara, 0, 0, CJ.w, CJ.h);
  if (modo === 'oo') { for (const [x, y] of [OJ1, OJ2]) { const r = 8.5 * k; gC.fillStyle = '#0c0a10'; gC.beginPath(); gC.arc(x, y + 2, r, 0, 7); gC.fill(); gC.fillStyle = '#fff'; gC.beginPath(); gC.arc(x - r * 0.35, y + 2 - r * 0.35, r * 0.32, 0, 7); gC.fill(); } }
  else { [OJ1, OJ2].forEach(([x, y], i) => { const pul = 1 + Math.sin(t * 22 + i) * 0.08; estallido(gC, x, y + 1, 40 * k * pul, 9, t * 2.2 * (i ? -1 : 1), ['#ffffff', '#fff6a8', '#ffb627', '#ff6a1a']);
      gC.fillStyle = 'rgba(255,255,255,0.95)'; for (let s = 0; s < 3; s++) { const a = t * 3 + s * 2.1 + i, rr = 50 * k; gC.save(); gC.translate(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6); gC.rotate(a); gC.fillRect(-1.5, -7, 3, 14); gC.fillRect(-7, -1.5, 14, 3); gC.restore(); } });
    const [bx, by] = BOCA; gC.fillStyle = '#4a0f1c'; gC.beginPath(); gC.ellipse(bx, by, 13 * k, 17 * k, 0, 0, 7); gC.fill(); gC.fillStyle = '#c4566a'; gC.beginPath(); gC.ellipse(bx, by + 8 * k, 8 * k, 6 * k, 0, 0, 7); gC.fill();
    gC.lineWidth = 2; gC.strokeStyle = '#2a0710'; gC.beginPath(); gC.ellipse(bx, by, 13 * k, 17 * k, 0, 0, 7); gC.stroke(); }
  texCara.needsUpdate = true; }

// ---------- el teclado (de pie, en su soporte en X) ----------
const PIV = new THREE.Group(); esc.add(PIV); const PIANO = new THREE.Group(); PIV.add(PIANO);
const matNegro = new THREE.MeshPhysicalMaterial({ color: '#141418', roughness: 0.55, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.4 });
const matMetal = new THREE.MeshStandardMaterial({ color: '#2a2c33', roughness: 0.35, metalness: 0.9 });
const TECLAS = [];
{ const soporte = new THREE.Group(); PIANO.add(soporte);
  for (const s of [-1, 1]) for (const lado of [-0.34, 0.34]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.08, 0.03), matMetal); b.position.set(lado, 0.45, 0); b.rotation.x = s * 0.62; soporte.add(b); }
  for (const lado of [-0.34, 0.34]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), matMetal); t.rotation.x = Math.PI / 2; t.position.set(lado, 0.06, 0); soporte.add(t); }
  const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.085, 0.32, 3, 0.02), matNegro); cuerpo.position.set(0, 0.9, 0); PIANO.add(cuerpo);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.05), new THREE.MeshBasicMaterial({ color: '#58d6ff' })); panel.position.set(0, 0.946, -0.11); PIANO.add(panel);
  for (let i = 0; i < 6; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 16), matMetal); k.position.set(-0.42 + i * 0.045, 0.948, -0.11); PIANO.add(k); }
  const nW = 29, ancho = 0.92 / nW; const matB = new THREE.MeshStandardMaterial({ color: '#e8e6e2', roughness: 0.7 }), matN = new THREE.MeshPhysicalMaterial({ color: '#0b0b0d', roughness: 0.25, clearcoat: 0.8 });
  for (let i = 0; i < nW; i++) { const piv = new THREE.Group(); piv.position.set(-0.46 + (i + 0.5) * ancho, 0.943, -0.075); const k = new THREE.Mesh(new THREE.BoxGeometry(ancho * 0.94, 0.02, 0.15), matB); k.position.z = 0.075; piv.add(k); PIANO.add(piv); TECLAS.push({ piv, x: piv.position.x, negra: false });
    if ([0, 1, 3, 4, 5].includes(i % 7) && i < nW - 1) { const pn = new THREE.Group(); pn.position.set(-0.46 + (i + 1) * ancho, 0.958, -0.075); const kn = new THREE.Mesh(new THREE.BoxGeometry(ancho * 0.56, 0.02, 0.09), matN); kn.position.z = 0.045; pn.add(kn); PIANO.add(pn); TECLAS.push({ piv: pn, x: pn.position.x, negra: true }); } }
  PIANO.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
const pianoEn = (pos, giro, caida = 0) => { const yaw = giro - Math.PI; PIV.position.copy(pos).add(new V3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.3)); PIV.rotation.set(caida, yaw, 0, 'YXZ'); PIANO.position.set(0, 0, -0.3); PIANO.rotation.set(0, Math.PI, 0); PIV.updateMatrixWorld(true); };
const pianoJ = (caida = 0) => pianoEn(JP.clone().addScaledVector(FJ, 0.42), GIRO_J + Math.PI, caida);
// tocar: la tecla bajo cada dedo se hunde cuando el dedo baja
function teclaEn(xLocal) { let m = null, d = 9; for (const k of TECLAS) { const e = Math.abs(k.x - xLocal) - (k.negra ? 0.004 : 0); if (e < d) { d = e; m = k; } } return m; }

// ---------- la bola de Juni (diseño propio: blanca y azul medianoche, aro cian, botón dorado con estrella) ----------
function hacerBola() { const g = new THREE.Group(), r = 0.045;
  const arriba = new THREE.Group(); arriba.position.set(0, 0, -r); g.add(arriba); // (bisagra atrás)
  const mA = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#f3f0ff', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4, sheenColor: new THREE.Color('#c8d8ff') }));
  mA.position.z = r; arriba.add(mA);
  const mB = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#16206a', roughness: 0.22, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 })); g.add(mB);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(r * 1.005, r * 0.075, 12, 64), new THREE.MeshStandardMaterial({ color: '#103038', emissive: '#3ef3ff', emissiveIntensity: 2.2, roughness: 0.3 })); aro.rotation.x = Math.PI / 2; g.add(aro);
  const txE = B.texCanvas(64, 64, (c) => { c.fillStyle = '#f6c443'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#fff6d0'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 11 : 26; c.lineTo(32 + Math.cos(a) * rr, 32 + Math.sin(a) * rr); } c.fill(); });
  const boton = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.32, r * 0.32, r * 0.16, 28), [new THREE.MeshStandardMaterial({ color: '#d9a21e', metalness: 0.8, roughness: 0.25 }), new THREE.MeshStandardMaterial({ map: txE, emissive: '#ffcc55', emissiveMap: txE, emissiveIntensity: 0.6 }), new THREE.MeshStandardMaterial({ color: '#d9a21e' })]);
  boton.rotation.x = Math.PI / 2; boton.position.z = r * 1.0; g.add(boton);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.userData = { arriba, aro, r }; g.visible = false; esc.add(g); return g; }
const BOLA = hacerBola();

// ---------- Vick 2.5D (fotogramas) ----------
const tl = new THREE.TextureLoader(); const cargarTex = (u) => new Promise((ok) => tl.load(u, (x) => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; x.wrapS = THREE.RepeatWrapping; ok(x); }, undefined, () => ok(null)));
const VK = {}; for (const n of ['vk_mira', 'vk_susto', 'vk_gorro', 'vk_agarra1', 'vk_agarra2', 'vk_asustado', 'vk_corre', 'vk_tirado']) VK[n] = await cargarTex('juni/vk/' + n + '.webp');
const VJ = await (await fetch('../sprites/vick_jb.json')).json();
const PAG = { base: await cargarTex('../sprites/vick_jb_base.webp'), correr: await cargarTex('../sprites/vick_jb_correr.webp') };
// (alto de la figura en metros para cada fotograma suelto: con galera ~1,95)
const ALTO = { vk_mira: 1.95, vk_susto: 1.8, vk_agarra1: 2.3, vk_agarra2: 2.02, vk_asustado: 1.86, vk_corre: 1.7, vk_tirado: 1.95, vk_gorro: 0.34 };
const matVick = new THREE.MeshStandardMaterial({ alphaTest: 0.45, roughness: 0.95, metalness: 0, side: THREE.DoubleSide, color: '#d2d6e6', emissive: '#ffffff', emissiveIntensity: 0.05 });
matVick.onBeforeCompile = (sh) => { sh.uniforms.energia = VKU.energia; sh.fragmentShader = 'uniform float energia;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
  '#include <dithering_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.55, 1.6, 1.9) * (0.8 + 0.4 * dot(gl_FragColor.rgb, vec3(0.33))), energia);'); };
const VKU = { energia: { value: 0 } };
const VICK = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matVick); VICK.castShadow = false; esc.add(VICK);
const texGorro = (() => { const im = VK.vk_gorro.image, c = document.createElement('canvas'), m = 40; c.width = im.width + m * 2; c.height = im.height + m * 2; const g = c.getContext('2d');
  g.shadowColor = 'rgba(255,196,130,0.95)'; g.shadowBlur = 26; for (let i = 0; i < 3; i++) g.drawImage(im, m, m); g.shadowColor = 'transparent'; g.drawImage(im, m, m);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const GORRO = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texGorro, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#b8b4c4' })); esc.add(GORRO);
const sombraTex = B.texCanvas(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,10,0.55)'); gr.addColorStop(1, 'rgba(0,0,10,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); });
const SOMBRA = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false })); SOMBRA.rotation.x = -Math.PI / 2; esc.add(SOMBRA);
// un fotograma: textura + recorte (u0,v0,du,dv) + proporción y dónde está el pie
function fotoSuelta(n) { const t = VK[n], im = t.image; return { tex: t, u: [0, 0, 1, 1], asp: im.width / im.height, alto: ALTO[n], pie: 0 }; }
function fotoPag(pag, nombre) { const P = VJ.paginas[pag], s = P.sprites[nombre]; if (!s) return null; const [c, f] = s;
  return { tex: PAG[pag], u: [c / P.cols, 1 - (f + 1) / P.filas, 1 / P.cols, 1 / P.filas], asp: VJ.celda[0] / VJ.celda[1], alto: 1.95 * VJ.celda[1] / VJ.alto_px, pie: 1.95 * VJ.pie_px / VJ.alto_px }; }
// poner a Vick: pie en «pos», de cara a la cámara (gira sólo en Y); espejo para que mire al otro lado; acostado = plano en el piso
function ponerVick(fr, pos, { espejo = false, escala = 1, sx = 1, sy = 1, inclina = 0, acostado = false, yaw = null, sombra = 1 } = {}) {
  VICK.visible = !!fr; SOMBRA.visible = !!fr && sombra > 0; if (!fr) return; const t = fr.tex; matVick.map = t; matVick.emissiveMap = t; matVick.needsUpdate = matVick.userData.t !== t; matVick.userData.t = t;
  t.offset.set(espejo ? fr.u[0] + fr.u[2] : fr.u[0], fr.u[1]); t.repeat.set(espejo ? -fr.u[2] : fr.u[2], fr.u[3]); t.wrapS = THREE.RepeatWrapping;
  const h = fr.alto * escala * sy, w = fr.alto * escala * fr.asp * sx;
  if (acostado) { VICK.rotation.set(-Math.PI / 2, 0, yaw || 0); VICK.position.copy(pos).add(new V3(0, 0.02, 0)); VICK.scale.set(w, h, 1); SOMBRA.visible = false; return; }
  const ry = yaw ?? Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z);
  VICK.rotation.set(0, ry, inclina, 'YXZ'); VICK.scale.set(w, h, 1); VICK.position.copy(pos).add(new V3(0, h / 2 - fr.pie * escala, 0));
  SOMBRA.position.copy(pos).add(new V3(0, 0.015, 0)); SOMBRA.scale.set(0.9 * escala, 0.55 * escala, 1); SOMBRA.material.opacity = sombra; }
function ponerGorro(pos, giro, escala = 1, vis = true) { GORRO.visible = vis; if (!vis) return; const im = texGorro.image; const h = 0.34 * escala * im.height / (im.height - 80); GORRO.scale.set(h * im.width / im.height, h, 1);
  GORRO.position.copy(pos); GORRO.rotation.set(0, Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z), giro, 'YXZ'); }
function base(t) { JU.raiz.visible = false; caraM.visible = false; VICK.visible = false; SOMBRA.visible = false; GORRO.visible = false; BOLA.visible = false; VKU.energia.value = 0; JU.h.Head.scale.setScalar(1); CORTE.r.value = 0; }
// pose de tocar el teclado: manos sobre las teclas, dedos que bajan a destiempo, cuerpo que se mece con rebote
function tocar(t, intensidad = 1, quieto = 0) {
  B.clip(JU, 'idle', t, 1); const vaiv = Math.sin(t * 2.4) * (1 - quieto), golpe = Math.pow(Math.max(0, Math.sin(t * 4.8)), 6) * (1 - quieto);
  rotW(hJ('Spine01'), loc(JU, 1, 0, 0), 0.12 + golpe * 0.04 * intensidad); rotW(hJ('Spine02'), loc(JU, 0, 0, 1), vaiv * 0.05 * intensidad); rotW(hJ('Spine02'), loc(JU, 0, 1, 0), vaiv * 0.06 * intensidad);
  for (const [lado, s] of [['L', 1], ['R', -1]]) {
    const xL = s * (0.16 + Math.sin(t * (lado === 'L' ? 1.3 : 1.7) + s) * 0.06 * (1 - quieto)), obj = PIANO.localToWorld(new V3(-xL, 0.995 + golpe * 0.02, 0.025));
    ik(JU, lado + '_Upperarm', lado + '_Forearm', lado + '_Hand', obj, wp(hJ(lado + '_Forearm')).add(loc(JU, s * 0.6, -0.4, -0.5)));
    rotW(hJ(lado + '_Hand'), new V3().subVectors(wp(hJ(lado + '_Hand')), wp(hJ(lado + '_Forearm'))).normalize().cross(new V3(0, 1, 0)).normalize(), 0.25);
    dedos(JU, lado, DEDOS.map((d, i) => { const f = (t * 5.2 + i * 0.37 + (lado === 'L' ? 0 : 0.5)) % 1, abajo = f < 0.22 ? Math.sin(f / 0.22 * Math.PI) : 0; return 0.35 + abajo * 0.55 * (1 - quieto); }));
  }
  for (const k of TECLAS) k.piv.rotation.x = 0;
  if (quieto < 1) for (const lado of ['L', 'R']) for (let i = 1; i < 5; i++) { const pp = PIANO.worldToLocal(wp(hJ(lado + '_' + DEDOS[i] + '3'))); const f = (t * 5.2 + i * 0.37 + (lado === 'L' ? 0 : 0.5)) % 1;
    if (f < 0.22) { const k = teclaEn(pp.x); if (k) k.piv.rotation.x = 0.07 * Math.sin(f / 0.22 * Math.PI); } }
}
const BRILLO_G = new THREE.Sprite(new THREE.SpriteMaterial({ map: texSuave, color: '#fff0d4', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); esc.add(BRILLO_G);
function gorroBrillo(pos, vis) { BRILLO_G.visible = vis; if (vis) { BRILLO_G.position.copy(pos); BRILLO_G.scale.setScalar(0.75); } }
// la caminata de costado (w_d2, 8 cuadros) y la corrida (página «correr»: p0_d{dir}_{0..7})
const caminaFr = (t, fps = 9) => fotoPag('base', 'w_d2_' + (Math.floor(t * fps) % 8));
const correFr = (t, d = 3, fps = 15) => fotoPag('correr', 'p0_d' + d + '_' + (Math.floor(t * fps) % 8));
const proy = (p) => { const v = p.clone().project(cam); return [v.x * 0.5 + 0.5, v.y * 0.5 + 0.5]; };
const sprites = (n, color, mezcla = THREE.AdditiveBlending, tex = texSuave) => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: mezcla })); s.visible = false; esc.add(s); return s; });
const GOTAS = sprites(5, '#cfeeff');
function gotas(t, cabeza, k) { GOTAS.forEach((s, i) => { const f = ((t * 1.7 + i * 0.23) % 1); s.visible = k > 0; if (!k) return; const lado = i % 2 ? 1 : -1;
  s.position.copy(cabeza).add(new V3(lado * (0.1 + f * 0.28), 0.06 + f * 0.3 - f * f * 0.55, 0.06)); s.scale.setScalar(0.07 * (1 - f * 0.6) * k); s.material.opacity = (1 - f) * k; }); }
const POLVO = sprites(28, '#d9cdbd', THREE.NormalBlending);
function polvo(t0, t, centro, k = 1, hacia = null) { POLVO.forEach((s, i) => { const f = t - t0 - azar(i) * 0.15; s.visible = f > 0 && f < 2.6; if (!s.visible) return;
  const a = azar(i + 3) * 6.28, r = (0.3 + azar(i + 5) * 1.2) * eout(f / 1.4) * k; const p = centro.clone().add(new V3(Math.cos(a) * r, 0.15 + azar(i + 7) * 0.9 * eout(f / 1.2) * k, Math.sin(a) * r * 0.6));
  if (hacia) p.lerp(hacia, cl(f / 2.2) * 0.55 * azar(i + 11)); s.position.copy(p); s.scale.setScalar((0.5 + azar(i + 9) * 0.9) * (0.6 + f * 1.2) * k); s.material.opacity = 0.85 * (1 - cl((f - 1.4) / 1.2)); }); }
const ESTRELLAS = sprites(6, '#fff2a0');
function mareo(t, centro, k = 1, r = 0.22) { ESTRELLAS.forEach((s, i) => { s.visible = k > 0; if (!k) return; const a = t * 4.2 + i * 6.28 / ESTRELLAS.length; s.position.copy(centro).add(new V3(Math.cos(a) * r, Math.sin(a * 2) * 0.02, Math.sin(a) * r * 0.55)); s.scale.setScalar(0.07 * k * (0.8 + 0.3 * Math.sin(t * 9 + i))); }); }
const DESTELLO = sprites(1, '#ffffff')[0];
function destello(pos, k, tam = 0.4) { DESTELLO.visible = k > 0.01; if (!DESTELLO.visible) return; DESTELLO.position.copy(pos); DESTELLO.scale.setScalar(tam * k); DESTELLO.material.opacity = k; }

// la bola en la mano derecha (entre los dedos, del lado de la palma)
function palma(lado) { const h = wp(JU.h[lado + '_Hand']), f = wp(JU.h[lado + '_Mid1']).sub(h).normalize(), l = wp(JU.h[lado + '_Index1']).sub(wp(JU.h[lado + '_Pinky1'])).normalize();
  const n = lado === 'L' ? new V3().crossVectors(f, l) : new V3().crossVectors(l, f); return { h, f, n: n.normalize() }; }
function bolaEnMano(lado = 'R', abre = 0) { const { h, f, n } = palma(lado); BOLA.visible = true; BOLA.position.copy(h).addScaledVector(f, 0.06).addScaledVector(n, 0.045);
  BOLA.lookAt(BOLA.position.clone().add(n.clone().negate())); BOLA.userData.arriba.rotation.x = -abre; BOLA.updateMatrixWorld(true); }
// el celu (en la mano derecha) con su pantalla dibujada en un lienzo
const PW = 540, PH = 1169; const lzP = document.createElement('canvas'); lzP.width = PW; lzP.height = PH; const gP = lzP.getContext('2d'); const texP = new THREE.CanvasTexture(lzP); texP.colorSpace = THREE.SRGBColorSpace;
const CELU = (() => { const g = new THREE.Group(); const cuerpo = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.16, 0.009, 4, 0.008), new THREE.MeshPhysicalMaterial({ color: '#0c0d12', roughness: 0.25, metalness: 0.5, clearcoat: 1 }));
  const pant = new THREE.Mesh(new THREE.PlaneGeometry(0.0692, 0.1498), new THREE.MeshBasicMaterial({ map: texP, toneMapped: false, color: '#d8d8d8' })); pant.position.z = 0.0047; g.add(cuerpo, pant); g.visible = false; esc.add(g); return g; })();
const imgApp = await cargarImg('juni/app_casa.jpg');
const lzS = document.createElement('canvas'); lzS.width = 108; lzS.height = 234; const gS = lzS.getContext('2d'); // (la PS1: 1/5 de resolución)
// el caramelo-farol contra el que choca Vick
const FAROL = (() => { const g = new THREE.Group(); const tx = B.texCanvas(64, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 256); c.fillStyle = '#d11f2f'; for (let y = -64; y < 256; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(64, y + 40); c.lineTo(64, y + 56); c.lineTo(0, y + 16); c.fill(); } });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, 3); const m = new THREE.MeshPhysicalMaterial({ map: tx, roughness: 0.25, clearcoat: 1 });
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 3.0, 24), m); palo.position.y = 1.5; const curva = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 16, 32, Math.PI), m); curva.position.set(0.24, 3.0, 0);
  const luz = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 12), new THREE.MeshBasicMaterial({ color: '#ffd9a0' })); luz.position.set(0.48, 2.82, 0);
  g.add(palo, curva, luz); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.visible = false; esc.add(g); return g; })();
// las luces de fiesta (sólo en el baile)
const FIESTA = ['#ff3fd0', '#3ef3ff', '#ffc23e'].map((c) => { const l = new THREE.SpotLight(c, 0, 22, 0.32, 0.6, 1.4); esc.add(l, l.target); return l; });
// el Gangnam: el baile de los JBuddys pasado a Juni hueso por hueso (direcciones de los miembros, giros del torso y la cabeza)
const gM = await B.cargar('../glb/messi_2_argentina_campeon.glb'); const SRC = B.personaje(gM, 1.0); SRC.m.traverse((o) => { if (o.isMesh) o.visible = false; });
const restW = (p, n) => p.h[n].getWorldQuaternion(new THREE.Quaternion());
B.poner(SRC, new V3(0, -60, 0), 0); B.reposo(SRC); SRC.raiz.updateMatrixWorld(true); B.poner(JU, new V3(3, -60, 0), 0); B.reposo(JU); JU.raiz.updateMatrixWorld(true);
const RS = {}, RT = {}; const ROT = [['Hips', 'Pelvis'], ['Spine', 'Spine02'], ['neck', 'NeckTwist01'], ['Head', 'Head'], ['LeftHand', 'L_Hand'], ['RightHand', 'R_Hand'], ['LeftFoot', 'L_Foot'], ['RightFoot', 'R_Foot']].filter(([a, b]) => SRC.h[a] && JU.h[b]);
for (const [a, b] of ROT) { RS[a] = restW(SRC, a); RT[b] = restW(JU, b); }
const hipS0 = wp(SRC.h.Hips).y - SRC.raiz.position.y, hipT0 = wp(JU.h.Pelvis).y - JU.raiz.position.y;
const DIR = [['LeftShoulder', 'LeftArm', 'L_Clavicle', 'L_Upperarm'], ['RightShoulder', 'RightArm', 'R_Clavicle', 'R_Upperarm'], ['LeftArm', 'LeftForeArm', 'L_Upperarm', 'L_Forearm'], ['LeftForeArm', 'LeftHand', 'L_Forearm', 'L_Hand'],
  ['RightArm', 'RightForeArm', 'R_Upperarm', 'R_Forearm'], ['RightForeArm', 'RightHand', 'R_Forearm', 'R_Hand'], ['LeftUpLeg', 'LeftLeg', 'L_Thigh', 'L_Calf'], ['LeftLeg', 'LeftFoot', 'L_Calf', 'L_Foot'], ['RightUpLeg', 'RightLeg', 'R_Thigh', 'R_Calf'], ['RightLeg', 'RightFoot', 'R_Calf', 'R_Foot']];
function gangnam(tt, pos, giro) { const G = new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), giro);
  B.poner(SRC, pos.clone().add(new V3(0, -40, 0)), giro); B.clip(SRC, 'baile_gangnam', tt, 1); SRC.raiz.updateMatrixWorld(true);
  const hs = wp(SRC.h.Hips).sub(SRC.raiz.position), kk = hipT0 / hipS0; B.poner(JU, pos.clone().add(new V3(hs.x * kk * 0.6, (hs.y - hipS0) * kk, hs.z * kk * 0.6)), giro); B.reposo(JU); JU.raiz.updateMatrixWorld(true);
  const pon = (a, b) => { const qs = restW(SRC, a), d = qs.multiply(G.clone().multiply(RS[a]).invert()); const qt = d.multiply(G.clone().multiply(RT[b])); const bt = JU.h[b]; bt.parent.updateWorldMatrix(true, false);
    bt.quaternion.copy(bt.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qt)); bt.updateWorldMatrix(false, true); };
  const dir = ([a, b, c, d]) => { if (SRC.h[a] && SRC.h[b] && JU.h[c] && JU.h[d]) aimW(JU.h[c], JU.h[d], wp(SRC.h[b]).sub(wp(SRC.h[a]))); };
  pon('Hips', 'Pelvis'); if (SRC.h.Spine) pon('Spine', 'Spine02'); DIR.slice(0, 6).forEach(dir); pon('LeftHand', 'L_Hand'); pon('RightHand', 'R_Hand');
  pon('neck', 'NeckTwist01'); pon('Head', 'Head'); DIR.slice(6).forEach(dir); pon('LeftFoot', 'L_Foot'); pon('RightFoot', 'R_Foot');
  dedos(JU, 'L', 0.5); dedos(JU, 'R', 0.5); }
// agacharse: baja la cadera y las piernas se doblan con los pies en el piso; el torso se inclina hacia «obj»
function agachado(pos, giro, k, obj) { B.poner(JU, pos, giro); B.clip(JU, 'idle', 0.4, 1); JU.raiz.updateMatrixWorld(true); const pL = wp(JU.h.L_Foot), pR = wp(JU.h.R_Foot);
  JU.raiz.position.y -= 0.62 * k; JU.raiz.updateMatrixWorld(true);
  ik(JU, 'L_Thigh', 'L_Calf', 'L_Foot', pL, wp(JU.h.L_Calf).add(loc(JU, 0.15, 0.2, 1.0))); ik(JU, 'R_Thigh', 'R_Calf', 'R_Foot', pR, wp(JU.h.R_Calf).add(loc(JU, -0.15, 0.2, 1.0)));
  rotW(JU.h.Spine01, loc(JU, 1, 0, 0), 0.45 * k); rotW(JU.h.Spine02, loc(JU, 1, 0, 0), 0.3 * k); if (obj) mirarA(JU, obj, 1, 0.9); }

// ---------- tiempos ----------
const T_IMP = 5.3, T_ASU = 6.3, T_BOOM = 7.6, T_FP = 10.8, T_VP = 15.0, T_CHOQUE = 18.6, T_DESP = 19.4, T_CAPT = 21.4, T_CELU = 27.0, T_BAILE = 36.0;
const CAM_A2 = new V3(0.5, yG + 1.26, 31.3);
function escenaA(t, k = 1, fov = 42, mira = null) { const cp = CAM_A.clone().lerp(CAM_A2, k); mirar(cp, mira || MIRA_A, fov, 0); luces(JP.clone().addScaledVector(FJ, 0.9).add(new V3(0, 1.3, 0)), cp.clone().add(new V3(1.2, 4.2, -1.2)), 0.6);
  nevar(t, JP); Object.assign(S.fx, { grado: 'navidad', bloom: 0.85, umbral: 0.72, radio: 0.6, dof: true, foco: cp.distanceTo(JP) - 0.2, ap: 0.0022, maxblur: 0.008 }); return cp; }
function junisVick(lt) { tocar(3.75, 1, 1); mirarA(JU, VB.clone().add(new V3(0, 1.6, 0)), 0.55); cara('oo', 3.8, 1); }

// la persecución: Vick huye por el anillo de la plaza (radio R), Juni atrás
const R_ANI = 23.4, TH0 = Math.atan2(4.6, 22.4);
const anillo = (s) => { const th = TH0 + s / R_ANI; const p = new V3(R_ANI * Math.sin(th), 0, R_ANI * Math.cos(th)); p.y = sueloY(p.x, p.z); return p; };
const rumbo = (s) => { const th = TH0 + s / R_ANI; return new V3(Math.cos(th), 0, -Math.sin(th)); };
const VEL = 11.5, S_CHOQUE = (T_CHOQUE - T_VP) * VEL; const P_CH = anillo(S_CHOQUE), F_CH = rumbo(S_CHOQUE), L_CH = new V3(F_CH.z, 0, -F_CH.x);
const POSTE = P_CH.clone().addScaledVector(F_CH, 0.35);
const V_TIRADO = P_CH.clone().addScaledVector(F_CH, -0.95); // (el centro de Vick acostado: rebotó contra el poste)

function reset(t) { base(t); calida.intensity = 34; farolPiso(true); relleno.color.set('#7fa0ff'); relleno.intensity = 3; relleno.distance = 12; CELU.visible = false; FAROL.visible = false; for (const l of FIESTA) l.intensity = 0; DESTELLO.visible = false; BRILLO_G.visible = false;
  [...GOTAS, ...POLVO, ...ESTRELLAS].forEach((s) => { s.visible = false; }); VICKC.visible = false; PIV.visible = true; for (const k of TECLAS) k.piv.visible = true; TECLAS_V.forEach((m) => { m.visible = false; }); }

// las piernas en óvalo (Vick tomando carrera en el lugar): el cuerpo de arriba y un remolino donde iban las piernas
const OW = 520, OH = 572; const lzO = document.createElement('canvas'); lzO.width = OW; lzO.height = OH; const gO2 = lzO.getContext('2d'); const texO = new THREE.CanvasTexture(lzO); texO.colorSpace = THREE.SRGBColorSpace;
const VICKC = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: texO, transparent: true, alphaTest: 0.02, roughness: 0.95, side: THREE.DoubleSide, color: '#d2d6e6', emissive: '#ffffff', emissiveMap: texO, emissiveIntensity: 0.05 })); esc.add(VICKC);
function ovalo(t, k) { const im = VK.vk_corre.image; gO2.clearRect(0, 0, OW, OH); const cx = OW * 0.47, cy = OH * 0.58;
  gO2.save(); gO2.beginPath(); gO2.rect(0, 0, OW, OH * 0.56); gO2.clip(); gO2.drawImage(im, 0, 0, OW, OH); gO2.restore();
  gO2.save(); gO2.filter = 'blur(5px)'; for (let i = 0; i < 4; i++) { gO2.strokeStyle = `rgba(14,14,18,${0.55 - i * 0.1})`; gO2.lineWidth = 34 - i * 6; gO2.beginPath(); gO2.ellipse(cx, cy + OH * 0.14, OW * (0.3 - i * 0.03) * k, OH * 0.17, -0.12, 0, 7); gO2.stroke(); }
  for (let j = 0; j < 3; j++) { const a = t * 38 + j * 2.1; gO2.fillStyle = 'rgba(8,8,10,0.9)'; gO2.beginPath(); gO2.ellipse(cx + Math.cos(a) * OW * 0.3 * k, cy + OH * 0.14 + Math.sin(a) * OH * 0.17, 34, 16, a, 0, 7); gO2.fill(); }
  gO2.filter = 'none'; gO2.strokeStyle = 'rgba(255,255,255,0.55)'; gO2.lineWidth = 3; for (let j = 0; j < 6; j++) { const y = cy + (j - 2.5) * 26 + Math.sin(t * 20 + j) * 4; gO2.beginPath(); gO2.moveTo(cx - OW * 0.45, y); gO2.lineTo(cx - OW * 0.33 - azar(j) * 30, y); gO2.stroke(); }
  gO2.restore(); texO.needsUpdate = true; }
function ponerOvalo(pos, alto = 1.7, inclina = 0) { VICKC.visible = true; const w = alto * OW / OH; VICKC.scale.set(w, alto, 1); VICKC.position.copy(pos).add(new V3(0, alto / 2, 0));
  VICKC.rotation.set(0, Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z), inclina, 'YXZ'); }
// las teclas que saltan al caer el teclado
const TECLAS_V = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.15), new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.35 })); m.visible = false; m.castShadow = true; esc.add(m); return m; });
const caidaPiano = (lt) => { if (lt < 1.02) return 0; const u = (lt - 1.02) / 0.42; if (u <= 1) return 1.4 * ein(u); const f = lt - 1.44; return 1.4 - 0.16 * Math.abs(Math.sin(f * 13)) * Math.exp(-f * 7); };

// la vista de Juni (primera persona): la cabeza se esconde; mira al frente y un poco abajo (se ven sus manos en el teclado)
function camPOV(mira = null, k = 0, fov = 84, sac = [0, 0]) { const hd = wp(JU.h.Head), ojo = hd.clone().add(loc(JU, 0, 0.05, 0.1)); JU.h.Head.scale.setScalar(0.001);
  CORTE.c.value.copy(ojo); CORTE.r.value = 0.4; const m = ojo.clone().addScaledVector(FJ, 2).add(new V3(0, -1.25, 0)).addScaledVector(RJ, sac[0]).add(new V3(0, sac[1], 0)); if (mira) m.lerp(mira, k * 0.4); mirar(ojo, m, fov, sac[0] * 0.3); return ojo; }
function escenaPOV(t, ojo) { farolPiso(false); luces(VB.clone().add(new V3(0, 1.1, 0)), JP.clone().addScaledVector(RJ, 2.6).addScaledVector(FJ, 0.7).add(new V3(0, 4.4, 0)), 0);
  relleno.color.set('#ffe6cc'); relleno.intensity = 9; relleno.distance = 9; relleno.position.copy(ojo).add(new V3(0, 0.7, 0)).addScaledVector(RJ, 0.7).addScaledVector(FJ, 0.6); calida.intensity = 0; nevar(t, JP);
  Object.assign(S.fx, { grado: 'navidad', bloom: 0.5, umbral: 0.88, radio: 0.55, dof: true, foco: ojo.distanceTo(VB) - 0.3, ap: 0.0005, maxblur: 0.003 }); }
// primer plano de la cara de Juni, de frente (z: zoom de golpe)
function carita(t, modo, k = 1, z = 0) { const hd = wp(JU.h.Head).add(new V3(0, 0.055, 0)), cp = hd.clone().add(loc(JU, 0.02, 0.0, lerp(0.95, 0.66, z))); mirar(cp, hd, lerp(34, 27, z), 0);
  luces(hd, hd.clone().add(loc(JU, -1.0, 1.5, 2.0)), 0.16); nevar(t, JP, 0.6); cara(modo, t, k);
  Object.assign(S.fx, { grado: 'navidad', bloom: 0.55, umbral: 0.86, radio: 0.6, dof: true, foco: cp.distanceTo(hd), ap: 0.006, maxblur: 0.01 }); }
const VK_CAB = VB.clone().add(new V3(0, 1.65, 0));
// (el farol del piso que queda en el medio de tu vista: se esconde en estas tomas)
const FAROL_PISO = B.LOBBY.children.filter((m) => { const e = m.geometry.boundingSphere; return e.radius < 1.6 && Math.hypot(e.center.x - JP.x, e.center.z - (JP.z - 1.9)) < 1.4 && e.center.y < yG + 1.2; });
const farolPiso = (v) => FAROL_PISO.forEach((m) => { m.visible = v; });

// ---------- 1 · desde tus ojos: tocás el teclado frente al árbol; Vick pasa, te mira (tu cara o.o), se asusta, la galera vuela ----------
toma('piano', 0, T_IMP, (lt, t) => {
  pianoJ(); B.poner(JU, JP, GIRO_J); tocar(t, 1, suave((lt - 3.3) / 0.2));
  if (lt >= 3.75 && lt < 4.35) { mirarA(JU, JU.raiz.position.clone().addScaledVector(FJ, 2).add(new V3(0, 1.6, 0)), 0.5); carita(t, 'oo', rebote((lt - 3.78) / 0.25));
    JU.h.Head.scale.setScalar(lt < 4.05 ? 1 - 0.06 * Math.sin((lt - 3.75) / 0.3 * Math.PI) : 1); return; }
  const ojo = camPOV(VK_CAB, lt < 3.3 ? 0.3 * cl((lt - 1.0) / 1.5) : 0.5, 84); escenaPOV(t, ojo);
  const camina = cl((lt - 0.5) / 2.8), pv = VA.clone().lerp(VB, eout(camina) * 0.2 + camina * 0.8);
  if (lt < 3.3) ponerVick(caminaFr(lt), pv, { espejo: true });
  else if (lt < 4.5) ponerVick(fotoSuelta('vk_mira'), VB, { sy: 1 - 0.03 * Math.sin(cl((lt - 3.3) / 0.2) * Math.PI) });
  else if (lt < 4.6) { const f = (lt - 4.5) / 0.1; ponerVick(fotoSuelta('vk_mira'), VB, { sy: 1 - 0.1 * f, sx: 1 + 0.06 * f }); }
  else { const f = lt - 4.6, salto = Math.max(0, Math.sin(cl(f / 0.7) * Math.PI)) * 0.55, st = f < 0.12 ? 1 + 0.18 * Math.sin(f / 0.12 * Math.PI) : 1;
    ponerVick(fotoSuelta('vk_susto'), VB.clone().add(new V3(0, salto, 0)), { sy: st, sx: 1 / Math.sqrt(st), sombra: 1 - salto });
    const gy = 1.9 + f * 2.6 - 3.4 * f * f, gp = VB.clone().add(new V3(0, Math.max(gy, 0.2), 0)).addScaledVector(RJ, -0.15 - f * 0.45).addScaledVector(FJ, -f * 0.8); ponerGorro(gp, f * 10 * (1 - f * 0.35), 1.25); }
});
// ---------- 2 · impact frames a 4 fps (desde tus ojos): agarra la galera y se la pone (destello blanco) ----------
toma('impacto', T_IMP, T_ASU, (lt, t) => {
  const n = Math.min(3, Math.floor(lt / 0.25)), sh = [[0.04, -0.02], [-0.05, 0.03], [0.02, 0.05], [-0.03, -0.04]][n];
  pianoJ(); B.poner(JU, JP, GIRO_J); tocar(T_IMP, 1, 1); const ojo = camPOV(VK_CAB, 0.5, 84, [sh[0] * 2, sh[1] * 2]); escenaPOV(t, ojo); S.fx.dof = false;
  ponerVick(fotoSuelta(['vk_agarra1', 'vk_agarra2', 'vk_asustado', 'vk_asustado'][n]), VB.clone().addScaledVector(RJ, n === 0 ? 0.15 : 0), { sombra: 0 });
  S.fx.impacto = [2, 1, 0, 3][n]; S.fx.icentro = proy(VB.clone().add(new V3(0, 1.4, 0))); S.fx.semilla = n * 7.3; S.fx.iumbral = 0.38;
  if (n === 2) { S.fx.blanco = 0.55; S.ui.push(['estallido', lt - 0.5, S.fx.icentro]); }
});
// ---------- 3 · desde tus ojos: asustado con la galera puesta (tiembla) ----------
toma('asustado', T_ASU, T_BOOM, (lt, t) => {
  pianoJ(); B.poner(JU, JP, GIRO_J); tocar(T_IMP, 1, 1); const ojo = camPOV(VK_CAB, 0.5, 84); escenaPOV(t, ojo);
  const tr = (azar(Math.floor(t * 30)) - 0.5) * 0.03; ponerVick(fotoSuelta('vk_asustado'), VB.clone().addScaledVector(RJ, tr), { sy: 1 + Math.sin(t * 60) * 0.006, inclina: tr * 0.6 });
  gotas(t, VB.clone().add(new V3(0, 1.75, 0)), cl(lt / 0.2));
});
// ---------- 4 · Juni 💥o💥: zoom de golpe, tumba el teclado, saca la bola ----------
toma('boom', T_BOOM, T_FP, (lt, t) => {
  pianoJ(caidaPiano(lt)); B.poner(JU, JP, GIRO_J);
  const sube = rebote(lt / 0.3); B.clip(JU, 'idle', t, 1); rotW(JU.h.Spine01, loc(JU, 1, 0, 0), -0.12 * sube); rotW(JU.h.Head, loc(JU, 1, 0, 0), -0.1 * sube);
  const pecho = () => wp(JU.h.Spine02);
  // brazo derecho: teclas → empuja → bolsillo → saca la bola → la levanta
  let objR, objL = pecho().add(loc(JU, 0.2, -0.08, 0.28));
  const teclas = PIANO.localToWorld(new V3(0.16, 1.0, 0.03));
  if (lt < 0.95) objR = teclas.clone().add(new V3(0, 0.12 * sube, 0));
  else if (lt < 1.6) { const u = eout((lt - 0.95) / 0.12); objR = teclas.clone().lerp(PIANO.localToWorld(new V3(0.1, 1.05, -0.18)), u); }
  else if (lt < 2.0) { const u = eio((lt - 1.6) / 0.3); objR = PIANO.localToWorld(new V3(0.1, 1.05, -0.18)).lerp(JP.clone().add(loc(JU, -0.24, 0.84, 0.05)), u); JU.raiz.position.y -= 0.04 * u; rotW(JU.h.Spine01, loc(JU, 0, 0, 1), 0.12 * u); }
  else { const u = eout((lt - 2.0) / 0.12), alto = pecho().add(loc(JU, -0.12, 0.28, 0.5)); objR = JP.clone().add(loc(JU, -0.24, 0.84, 0.05)).lerp(alto, u); objR.add(loc(JU, 0, 0.03 * Math.sin((lt - 2.1) * 14) * Math.exp(-(lt - 2.1) * 5), 0)); }
  JU.raiz.updateMatrixWorld(true);
  ik(JU, 'R_Upperarm', 'R_Forearm', 'R_Hand', objR, wp(JU.h.R_Forearm).add(loc(JU, -0.6, -0.5, -0.2))); ik(JU, 'L_Upperarm', 'L_Forearm', 'L_Hand', objL, wp(JU.h.L_Forearm).add(loc(JU, 0.6, -0.5, -0.2)));
  dedos(JU, 'L', 0.95); dedos(JU, 'R', lt > 2.0 ? 0.6 : 0.3); if (lt > 2.0) bolaEnMano('R');
  mirarA(JU, lt < 0.95 ? wp(JU.h.Head).addScaledVector(FJ, 1) : lt > 2.1 ? VK_CAB : wp(JU.h.R_Hand), lt < 0.95 ? 0.6 : 0.7);
  // la cámara: primer plano con zoom de golpe a la cara; después plano medio de frente
  const cab = wp(JU.h.Head);
  if (lt < 0.8) carita(t, 'boom', rebote(lt / 0.22), eout(lt / 0.13));
  else { const cp = JP.clone().addScaledVector(FJ, 2.3).addScaledVector(RJ, 1.3).add(new V3(0, 1.3, 0)); mirar(cp, JP.clone().addScaledVector(FJ, 0.3).add(new V3(0, 1.0, 0)), 44, 0);
    luces(JP.clone().add(new V3(0, 1, 0)), cp.clone().add(new V3(0.4, 2.6, 0)), 0.35); nevar(t, JP); cara('boom', t, 1);
    Object.assign(S.fx, { grado: 'navidad', bloom: 0.85, umbral: 0.72, radio: 0.6, dof: true, foco: cp.distanceTo(JP), ap: 0.0022, maxblur: 0.008 }); }
  // teclas que saltan cuando el teclado pega en el piso
  if (lt > 1.44) TECLAS_V.forEach((m, i) => { const f = lt - 1.44, o = PIANO.localToWorld(new V3(-0.3 + i * 0.3, 0.95, 0)); m.visible = true; m.position.set(o.x + (i - 1) * 0.6 * f, o.y + 2.2 * f - 4.9 * f * f, o.z + 0.9 * f); if (m.position.y < yG + 0.01) m.position.y = yG + 0.01; m.rotation.set(f * 9 + i, f * 5, f * 7); });
  if (lt > 1.44 && lt < 1.8) polvo(T_BOOM + 1.44, t, PIV.position.clone().add(new V3(0, 0, 0.5)), 0.35);
  destello(BOLA.position, lt > 2.05 && lt < 2.45 ? Math.sin(cl((lt - 2.05) / 0.4) * Math.PI) * 0.6 : 0, 0.2);
  if (lt < 0.15) S.ui.push(['brillos', lt, proy(cab)]);
});
// ---------- 5 · primera persona: Vick huye, toma carrera con las piernas en óvalo y sale disparado ----------
const GIRO_FP = Math.atan2(VB.x - JP.x, VB.z - JP.z), HUYE = new V3(1, 0, -0.12).normalize(), ZIP = new V3(1, 0, 0.15).normalize();
toma('fp', T_FP, T_VP, (lt, t) => {
  const av = eio(cl((lt - 0.4) / 3.0)) * 1.6, pos = JP.clone().add(new V3(Math.sin(GIRO_FP), 0, Math.cos(GIRO_FP)).multiplyScalar(av));
  pianoJ(1.4); TECLAS_V.forEach((m) => { m.visible = true; });
  B.poner(JU, pos, GIRO_FP); B.clip(JU, lt > 0.4 && lt < 3.4 ? 'walk' : 'idle', t, 1); JU.raiz.updateMatrixWorld(true);
  ik(JU, 'R_Upperarm', 'R_Forearm', 'R_Hand', wp(JU.h.Spine02).add(loc(JU, -0.16, 0.0, 0.45)), wp(JU.h.R_Forearm).add(loc(JU, -0.5, -0.5, -0.2))); dedos(JU, 'R', 0.6); bolaEnMano('R');
  const ojo = wp(JU.h.Head).add(loc(JU, 0, 0.05, 0.1)); JU.h.Head.scale.setScalar(0.001); CORTE.c.value.copy(ojo); CORTE.r.value = 0.4;
  // Vick (primero dónde está, para apuntar la cámara; después se lo pone)
  const f0 = 2.3 - 0.55, p0 = VB.clone().addScaledVector(HUYE, 1.6 * f0 + 0.6 * f0 * f0); p0.y = sueloY(p0.x, p0.z);
  let pv = VB.clone(); if (lt >= 0.55 && lt < 2.3) { const f = lt - 0.55; pv = VB.clone().addScaledVector(HUYE, 1.6 * f + 0.6 * f * f); pv.y = sueloY(pv.x, pv.z); } else if (lt >= 2.3) pv = p0;
  const cp = ojo; mirar(cp, pv.clone().add(new V3(0, lt < 0.55 ? 1.2 : 1.0, 0)), 64, Math.sin(t * 3.1) * 0.01);
  if (lt < 0.55) ponerVick(fotoSuelta('vk_asustado'), VB.clone().add(new V3((azar(Math.floor(t * 30)) - 0.5) * 0.04, 0, 0)), {});
  else if (lt < 2.3) ponerVick(correFr(lt - 0.55), pv, { espejo: true });
  else if (lt < 3.15) { const k = eout((lt - 2.3) / 0.25); ovalo(t, 0.6 + 0.4 * k); ponerOvalo(p0, 1.7, -0.12 * k); polvo(T_FP + 2.3, t, p0, 0.5); }
  else { polvo(T_FP + 3.15, t, p0, 1.4, ojo); if (lt < 3.22) ponerVick(fotoSuelta('vk_corre'), p0.clone().addScaledVector(ZIP, (lt - 3.15) * 60), { sx: 3.5, sombra: 0 }); S.ui.push(['polvo', cl((lt - 3.3) / 0.8)]); }
  luces(pos.clone().add(new V3(0, 1, 0)), cp.clone().add(new V3(1.2, 2.2, 1.0))); nevar(t, pos);
  Object.assign(S.fx, { grado: 'navidad', bloom: 0.8, umbral: 0.72, radio: 0.6, ca: 0.004 }); if (lt > 3.12 && lt < 3.2) S.fx.radial = 0.12;
});
// ---------- 6 · el punto de vista de Vick: corre rapidísimo, mira atrás, mira adelante, choca ----------
toma('vpov', T_VP, T_CHOQUE + 0.08, (lt, t) => {
  const s = lt * VEL, p = anillo(s), f = rumbo(s); FAROL.visible = true; FAROL.position.copy(POSTE); FAROL.rotation.y = Math.atan2(F_CH.x, F_CH.z) + Math.PI / 2;
  const atras = eio((lt - 1.25) / 0.38) * (1 - eio((lt - 2.75) / 0.25)), paso = Math.sin(lt * 19);
  const ojo = p.clone().add(new V3(0, 1.66 + Math.abs(paso) * 0.05, 0)), aJ = anillo(s - 5.5 + Math.sin(lt * 1.3) * 0.5).add(new V3(0, 1.2, 0)).sub(ojo).normalize();
  const dirV = new V3(f.x, -0.06, f.z).normalize().lerp(aJ, atras).normalize(); mirar(ojo, ojo.clone().add(dirV), 80, paso * 0.025);
  // Juni lo persigue (8 m atrás) con la bola en la mano
  const sj = s - 5.5 + Math.sin(lt * 1.3) * 0.5, pj = anillo(sj), fj = rumbo(sj); B.poner(JU, pj, Math.atan2(fj.x, fj.z)); B.clip(JU, 'run', t * 1.25, 1); JU.raiz.updateMatrixWorld(true);
  dedos(JU, 'R', 0.6); bolaEnMano('R'); cara('boom', t, 1);
  luces(ojo.clone().addScaledVector(f, 2), ojo.clone().add(new V3(0, 3, 0)).addScaledVector(f, -2), 0.25); nevar(t, ojo, 1, 0);
  Object.assign(S.fx, { grado: 'navidad', bloom: 0.8, umbral: 0.7, radio: 0.6, ca: 0.012, radial: 0.045 + 0.03 * (1 - atras), dist: 0.12 });
  S.ui.push(['velocidad', lt]);
  if (lt > T_CHOQUE - T_VP - 0.01) { S.fx.impacto = 2; S.fx.icentro = [0.5, 0.5]; S.fx.semilla = 3; S.fx.radial = 0; }
});
toma('negro', T_CHOQUE + 0.08, T_DESP, () => { S.usar3d = false; });
// ---------- 7 · abre los ojos: Juni borroso, agachado, mirándolo ----------
toma('despierta', T_DESP, T_CAPT, (lt, t) => {
  FAROL.visible = true; FAROL.position.copy(POSTE); FAROL.rotation.y = Math.atan2(F_CH.x, F_CH.z) + Math.PI / 2;
  const pj = V_TIRADO.clone().addScaledVector(L_CH, 0.75); agachado(pj, Math.atan2(-L_CH.x, -L_CH.z), 1, V_TIRADO.clone().add(new V3(0, 0.2, 0))); cara(lt > 1.2 ? 'boom' : 'oo', t, 1);
  dedos(JU, 'R', 0.6); bolaEnMano('R');
  const ojo = V_TIRADO.clone().addScaledVector(F_CH, 0.75).addScaledVector(L_CH, -0.45).add(new V3(0, 0.16, 0)); mirar(ojo, wp(JU.h.Head), 74, -0.3 + Math.sin(t * 1.4) * 0.05);
  luces(V_TIRADO.clone().add(new V3(0, 1, 0)), V_TIRADO.clone().add(new V3(1.5, 3, 1.5)), 0.5);
  Object.assign(S.fx, { grado: 'navidad', bloom: 0.9, umbral: 0.65, radio: 0.7, dof: true, foco: 0.35 + eio(lt / 2) * 0.4, ap: 0.03 - eio(lt / 2) * 0.012, maxblur: 0.02, ca: 0.02 - lt * 0.006 });
  S.ui.push(['parpados', lt]);
});
// ---------- 8 · desde arriba a la derecha: lo atrapa en la bola ----------
toma('captura', T_CAPT, T_CELU, (lt, t) => {
  const cp = V_TIRADO.clone().addScaledVector(L_CH, -2.0).addScaledVector(F_CH, -1.5).add(new V3(0, 3.7 - eio(lt / 5.6) * 0.5, 0)); mirar(cp, V_TIRADO.clone().addScaledVector(L_CH, 0.3).add(new V3(0, 0.25, 0)), 48, 0);
  FAROL.visible = true; FAROL.position.copy(POSTE); FAROL.rotation.y = Math.atan2(F_CH.x, F_CH.z) + Math.PI / 2;
  const pj = V_TIRADO.clone().addScaledVector(L_CH, 0.78); agachado(pj, Math.atan2(-L_CH.x, -L_CH.z), 1, V_TIRADO.clone().add(new V3(0, 0.1, 0))); cara('boom', t, 1);
  const pecho = V_TIRADO.clone().addScaledVector(F_CH, 0.25).add(new V3(0, 0.05, 0));
  const sube = eio((lt - 0.8) / 0.5), baja = eout((lt - 1.3) / 0.15), objR = wp(JU.h.Spine02).add(loc(JU, -0.12, 0.05, 0.42)).add(new V3(0, 0.25 * sube * (1 - baja), 0)).lerp(pecho.clone().add(new V3(0, 0.42, 0)), baja * (1 - eio((lt - 2.55) / 0.2)));
  const suelta = lt > 2.6; JU.raiz.updateMatrixWorld(true);
  ik(JU, 'R_Upperarm', 'R_Forearm', 'R_Hand', objR, wp(JU.h.R_Forearm).add(loc(JU, -0.6, -0.4, -0.3))); dedos(JU, 'R', suelta ? 0.25 : 0.6);
  const abre = lt < 1.45 ? 0 : lt < 2.45 ? 1.25 * eout((lt - 1.45) / 0.15) : 1.25 * (1 - eout((lt - 2.45) / 0.06));
  if (!suelta) bolaEnMano('R', abre);
  else { // cae al piso, rebota y tiembla 3 veces; al final, el clic
    const f = lt - 2.6, piso = pecho.clone().addScaledVector(L_CH, 0.3); BOLA.visible = true; const yb = Math.max(0, 0.42 - 4.9 * f * f); const reb = f > 0.29 ? Math.abs(Math.sin((f - 0.29) * 11)) * 0.06 * Math.exp(-(f - 0.29) * 6) : 0;
    BOLA.position.copy(piso).add(new V3(0, 0.045 + (f < 0.29 ? yb : reb), 0)); const w = [0.5, 1.1, 1.7].reduce((a, c) => a + (f > c && f < c + 0.42 ? Math.sin((f - c) / 0.42 * Math.PI * 2) * 0.35 : 0), 0);
    BOLA.rotation.set(0, Math.atan2(-L_CH.x, -L_CH.z), w); BOLA.userData.arriba.rotation.x = 0; BOLA.updateMatrixWorld(true);
    BOLA.userData.aro.material.emissiveIntensity = 2.2 + (w !== 0 ? 2 : 0) + (f > 2.3 ? 6 * Math.exp(-(f - 2.3) * 4) : 0);
    if (f > 2.3) { destello(BOLA.position.clone().add(new V3(0, 0.06, 0)), Math.exp(-(f - 2.3) * 3) * 0.7, 0.28); S.ui.push(['clic', f - 2.3, proy(BOLA.position)]); } }
  // Vick: tirado y mareado → energía → succionado a la bola
  const tir = fotoSuelta('vk_tirado'), yaw = Math.atan2(-F_CH.x, -F_CH.z), e = cl((lt - 1.5) / 0.25), chupa = eio((lt - 1.75) / 0.7);
  VKU.energia.value = e; if (chupa < 1) { const p = V_TIRADO.clone().lerp(BOLA.position.clone().add(new V3(0, -0.02, 0)), chupa); ponerVick(tir, p, { acostado: chupa < 0.05, yaw, escala: 1 - chupa * 0.97, sx: 1 - chupa * 0.5 });
    if (chupa >= 0.05) { VICK.rotation.set(-Math.PI / 2 + chupa * 1.2, 0, yaw + chupa * 4); VICK.position.copy(p).add(new V3(0, 0.2 * chupa, 0)); } }
  if (lt < 1.5) mareo(t, V_TIRADO.clone().addScaledVector(F_CH, 0.78).add(new V3(0, 0.22, 0)), 1);
  if (lt > 1.45 && lt < 2.5) { const k = Math.sin(cl((lt - 1.45) / 1.0) * Math.PI); destello(BOLA.position, k * 0.6, 0.3); S.ui.push(['rayo', lt - 1.45, proy(BOLA.position), proy(V_TIRADO)]); }
  luces(V_TIRADO.clone().add(new V3(0, 1, 0)), V_TIRADO.clone().addScaledVector(L_CH, 3).add(new V3(0, 3.5, 0)), 0.35); nevar(t, V_TIRADO);
  Object.assign(S.fx, { grado: 'navidad', bloom: 0.85, umbral: 0.7, radio: 0.6, dof: true, foco: cp.distanceTo(V_TIRADO), ap: 0.003, maxblur: 0.008 });
});
// ---------- 9 · el celu: MÍTICO → entra → la app de JBuddys de verdad → glitch → PS1 → cae en la casa, pajaritos ----------
function pantalla(lt, t) { const g = gP;
  if (lt < 1.6) { // la tarjeta de captura
    const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, '#120a3a'); gr.addColorStop(1, '#2a0f4f'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 40; i++) { const a = azar(i) * PW, y = (azar(i + 5) * PH - t * 60 * (0.5 + azar(i + 2))) % PH; g.fillStyle = `hsla(${(i * 37 + t * 120) % 360},90%,70%,0.6)`; g.fillRect(a, (y + PH) % PH, 3, 3); }
    const k = rebote(lt / 0.35); g.save(); g.translate(PW / 2, 470); g.scale(k, k);
    const arco = g.createLinearGradient(-200, -260, 200, 260); for (let i = 0; i <= 6; i++) arco.addColorStop(i / 6, `hsl(${(i * 60 + t * 200) % 360},95%,62%)`); g.fillStyle = arco; g.beginPath(); g.roundRect(-205, -265, 410, 530, 36); g.fill();
    g.save(); g.beginPath(); g.roundRect(-195, -255, 390, 510, 30); g.clip(); g.fillStyle = '#0d1230'; g.fillRect(-195, -255, 390, 510); const im = VK.vk_mira.image; const ih = 900, iw = ih * im.width / im.height; g.drawImage(im, -iw / 2, -255, iw, ih); g.restore(); g.restore();
    g.textAlign = 'center'; g.font = '58px Lilita'; g.fillStyle = '#fff'; g.fillText('¡ATRAPASTE A VICK!', PW / 2, 130 + (1 - rebote(lt / 0.3)) * -60);
    const kp = rebote((lt - 0.35) / 0.35); g.save(); g.translate(PW / 2, 820); g.scale(kp, kp); const pill = g.createLinearGradient(-150, 0, 150, 0); for (let i = 0; i <= 6; i++) pill.addColorStop(i / 6, `hsl(${(i * 60 - t * 240) % 360},95%,58%)`);
    g.fillStyle = pill; g.beginPath(); g.roundRect(-150, -44, 300, 88, 44); g.fill(); g.font = '58px Lilita'; g.fillStyle = '#fff'; g.fillText('MÍTICO', 0, 20); g.restore();
    g.font = '30px Lilita'; g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillText('Nuevo JBuddy para tu casa', PW / 2, 930); return; }
  if (lt < 2.4) { const k = (lt - 1.6) / 0.8; g.drawImage(imgApp, 0, 0, PW, PH); g.fillStyle = `rgba(255,255,255,${1 - k})`; g.fillRect(0, 0, PW, PH);
    g.save(); g.translate(PW / 2, PH / 2); g.rotate(t * 8); g.strokeStyle = `rgba(120,240,255,${(1 - k) * 0.9})`; g.lineWidth = 18; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, 80 + i * 70 + k * 300, i, i + 2.2); g.stroke(); } g.restore(); return; }
  if (lt < 4.0) { g.drawImage(imgApp, 0, 0, PW, PH); return; }
  if (lt < 4.8) { const k = (lt - 4.0) / 0.8; g.drawImage(imgApp, 0, 0, PW, PH); const fr = Math.floor(t * 24);
    for (let i = 0; i < 14; i++) { const y = azar(fr * 3 + i) * PH, h = 8 + azar(fr + i * 7) * 70, dx = (azar(fr * 5 + i) - 0.5) * 90 * (0.4 + k); g.drawImage(lzP, 0, y, PW, h, dx, y, PW, h); }
    g.globalCompositeOperation = 'screen'; g.fillStyle = `rgba(255,0,90,${0.25 * k})`; g.fillRect((azar(fr) - 0.5) * 20, 0, PW, PH); g.fillStyle = `rgba(0,220,255,${0.25 * k})`; g.fillRect((azar(fr + 1) - 0.5) * 20, 0, PW, PH); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff2bd6', '#2bf3ff', '#fff', '#000'][i % 4]; g.globalAlpha = 0.5; g.fillRect(0, azar(fr * 9 + i) * PH, PW, 3 + azar(i + fr) * 10); } g.globalAlpha = 1;
    if (k > 0.5) { /* ya va bajando la resolución */ ps1(lt, t, (k - 0.5) * 2); } return; }
  ps1(lt, t, 1); }
// la PS1: todo a 1/5, colores de 15 bits con trama, filas que tiemblan; Vick cae al centro de la casa y le giran los pajaritos
function ps1(lt, t, k) { const s = gS, w = 108, h = 234; s.imageSmoothingEnabled = false; s.drawImage(imgApp, 0, 0, w, h);
  const caeT = lt - 5.2; if (caeT > 0) { const fr = fotoPag('base', 'p0_d0'), im = PAG.base.image, cw = im.width * fr.u[2], ch = im.height * fr.u[3], sx = im.width * fr.u[0], sy = im.height * (1 - fr.u[1] - fr.u[3]);
    const piso = 150, y = caeT < 0.35 ? -60 + (piso + 60) * (caeT / 0.35) ** 2 : piso, aplasta = caeT > 0.35 && caeT < 0.6 ? 1 - 0.35 * Math.sin((caeT - 0.35) / 0.25 * Math.PI) : 1; const hh = 62 * aplasta, ww = 62 * cw / ch * (2 - aplasta);
    s.drawImage(im, sx, sy, cw, ch, w / 2 - ww / 2, y - hh, ww, hh);
    if (caeT > 0.35) { const d = caeT - 0.35; s.fillStyle = 'rgba(230,220,200,0.8)'; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; s.fillRect(w / 2 + Math.cos(a) * (8 + d * 40) * (i % 2 ? 1 : -1), piso - 2 - Math.sin(a) * d * 6, 3, 2); } }
    if (caeT > 0.55) { const cx = w / 2, cy = piso - hh - 4; for (let i = 0; i < 5; i++) { const a = t * 5 + i * 1.2566, x = Math.round(cx + Math.cos(a) * 14), yy = Math.round(cy + Math.sin(a) * 4);
      if (i % 2) { s.fillStyle = '#ffe14a'; s.fillRect(x, yy - 1, 1, 3); s.fillRect(x - 1, yy, 3, 1); } else { s.fillStyle = ['#5bc0ff', '#ff6b9a', '#8dff6a'][i % 3]; s.fillRect(x - 2, yy, 2, 1); s.fillRect(x, yy + 1, 1, 1); s.fillRect(x + 1, yy, 2, 1); s.fillStyle = '#ffb02e'; s.fillRect(x + 3, yy, 1, 1); } } } }
  const id = s.getImageData(0, 0, w, h), d = id.data, BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, b = (BY[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 10; for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, Math.round((d[i + c] + b) / 8) * 8)); }
  s.putImageData(id, 0, 0); gP.imageSmoothingEnabled = false; gP.globalAlpha = k; for (let y = 0; y < h; y++) { const dx = Math.round(Math.sin(y * 0.4 + t * 9) * 1.2 * k) * 5; gP.drawImage(lzS, 0, y, w, 1, dx, y * 5, PW, 5); }
  gP.globalAlpha = 1; gP.imageSmoothingEnabled = true; gP.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < PH; y += 4) gP.fillRect(0, y, PW, 1); }
toma('celu', T_CELU, T_BAILE, (lt, t) => {
  FAROL.visible = true; FAROL.position.copy(POSTE); FAROL.rotation.y = Math.atan2(F_CH.x, F_CH.z) + Math.PI / 2;
  const pj = V_TIRADO.clone().addScaledVector(L_CH, 0.6), giro = Math.atan2(-L_CH.x, -L_CH.z); B.poner(JU, pj, giro); B.clip(JU, 'idle', t, 1); JU.raiz.updateMatrixWorld(true);
  const cab = wp(JU.h.Head), obR = wp(JU.h.Spine02).add(loc(JU, -0.06, 0.06, 0.42)), obL = obR.clone().add(loc(JU, 0.13, -0.05, 0.02));
  ik(JU, 'R_Upperarm', 'R_Forearm', 'R_Hand', obR, wp(JU.h.R_Forearm).add(loc(JU, -0.6, -0.6, -0.1))); ik(JU, 'L_Upperarm', 'L_Forearm', 'L_Hand', obL, wp(JU.h.L_Forearm).add(loc(JU, 0.6, -0.6, -0.1)));
  dedos(JU, 'R', [0.2, 0.55, 0.6, 0.65, 0.7]); dedos(JU, 'L', 0.6); mirarA(JU, obR, 1, 0.8); rotW(JU.h.Head, loc(JU, 1, 0, 0), 0.25); cara(lt < 2.4 ? 'boom' : null, t, 1);
  const { h, f, n } = palma('R'), hom = wp(JU.h.R_Clavicle), cp = hom.clone().add(loc(JU, -0.46, 0.3, -0.62)).lerp(h.clone().add(loc(JU, -0.16, 0.22, -0.3)), eio(lt / 9) * 0.3);
  CELU.visible = true; CELU.position.copy(h).addScaledVector(f, 0.11).addScaledVector(n, 0.028); CELU.up.copy(f); CELU.lookAt(cab.clone().lerp(cp, 0.7)); CELU.updateMatrixWorld(true);
  bolaEnMano('L'); pantalla(lt, t); texP.needsUpdate = true;
  if (lt > 1.6 && lt < 2.4) destello(CELU.position, Math.sin((lt - 1.6) / 0.8 * Math.PI) * 0.9, 0.35);
  mirar(cp, CELU.position, 19 - eio(lt / 9) * 3, 0);
  luces(pj.clone().add(new V3(0, 1, 0)), cp.clone().add(new V3(0.4, 1.5, 0)), 0.6); nevar(t, pj, 0.8);
  Object.assign(S.fx, { grado: 'navidad', bloom: 0.4, umbral: 0.95, radio: 0.5, dof: true, foco: cp.distanceTo(CELU.position), ap: 0.03, maxblur: 0.016 });
});
// ---------- 10 · baila Gangnam: «JUEGA JBUDDYS» arriba, «LINK ABAJO» abajo ----------
const JD = new V3(-2.7, sueloY(-2.7, 26.3), 26.3);
toma('baile', T_BAILE, DUR + 1, (lt, t) => {
  pianoJ(1.4); TECLAS_V.forEach((m, i) => { m.visible = true; const q = JP.clone().addScaledVector(FJ, 1.2 + i * 0.25).add(new V3(0, 0, -0.5 + i * 0.5)); m.position.set(q.x, yG + 0.012, q.z); m.rotation.set(0, i, 0); });
  gangnam(lt * 1.0, JD, 0); cara(lt < 0.5 ? 'boom' : null, t, 1);
  const cp = new V3(-2.45, JD.y + 1.12, 30.6).add(new V3(Math.sin(lt * 0.5) * 0.25, 0, -eio(lt / 8) * 0.5)); mirar(cp, JD.clone().add(new V3(0, 0.95, 0)), 40, Math.sin(lt * 0.9) * 0.012);
  luces(JD.clone().add(new V3(0, 1, 0)), cp.clone().add(new V3(1.4, 2.4, 0.2)), 0.7); nevar(t, JD);
  FIESTA.forEach((l, i) => { const a = lt * (1.1 + i * 0.3) + i * 2.1; l.intensity = 22 * cl(lt / 0.3); l.position.copy(JD).add(new V3(Math.cos(i * 2.1) * 4, 6, 2 + Math.sin(i * 2.1) * 3)); l.target.position.copy(JD).add(new V3(Math.sin(a) * 1.6, 0, Math.cos(a) * 1.2)); l.target.updateMatrixWorld(); });
  Object.assign(S.fx, { grado: 'navidad', bloom: 0.7, umbral: 0.78, radio: 0.6, dof: true, foco: cp.distanceTo(JD) - 0.1, ap: 0.0018, maxblur: 0.008 });
  if (lt < 0.12) S.fx.blanco = 1 - lt / 0.12;
  S.ui.push(['texto', lt]);
});
toma('cara', 102, 104, (lt) => { S.fx.grado = 'navidad'; B.poner(JU, JP, GIRO_J); pianoJ(); tocar(3.0, 1, 1); if (lt > 1) cara('boom', 3, 1); else cara('oo', 3, 1);
  const hd = wp(JU.h.Head); mirar(hd.clone().add(new V3(0.05, 0.02, 0.75)), hd.clone().add(new V3(0, -0.02, 0)), 30, 0); luces(JP.clone().add(new V3(0, 1, 0)), hd.clone().add(new V3(1.2, 1.5, 2))); });

// ---------- lo 2D: letras, estallidos, polvo, párpados, líneas de velocidad ----------
function letrero(g, s, x, y, tam, t, lt, demora) { g.save(); g.font = `${tam}px ArchivoBlack`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const letras = [...s], anchos = letras.map((c) => g.measureText(c).width), total = anchos.reduce((a, b) => a + b, 0) + (letras.length - 1) * tam * 0.02; let cx = x - total / 2;
  letras.forEach((c, i) => { const w = anchos[i], k = rebote((lt - demora - i * 0.045) / 0.32); if (k <= 0.001) { cx += w + tam * 0.02; return; }
    const lx = cx + w / 2, ly = y + Math.sin(t * 6 + i * 0.7) * tam * 0.025 - (1 - Math.min(1, k)) * tam * 0.6; cx += w + tam * 0.02;
    g.save(); g.translate(lx, ly); g.scale(k, k); g.rotate(Math.sin(t * 3 + i) * 0.03);
    g.globalAlpha = 0.45; g.fillStyle = '#ff4fd8'; g.fillText(c, -tam * 0.05 + Math.sin(t * 13 + i) * 2, 0); g.fillStyle = '#3ef3ff'; g.fillText(c, tam * 0.05 - Math.sin(t * 11 + i) * 2, 0); g.globalAlpha = 1;
    g.shadowColor = 'rgba(160,225,255,0.95)'; g.shadowBlur = tam * 0.35; const gr = g.createLinearGradient(-w / 2, -tam / 2, w / 2, tam / 2); const b = ((t * 0.7 - i * 0.06) % 1.6) - 0.3;
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(cl(b - 0.12), '#eef6ff'); gr.addColorStop(cl(b), '#ffffff'); gr.addColorStop(cl(b + 0.12), '#dff1ff'); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fillText(c, 0, 0); g.restore(); });
  g.restore(); }
function chispa(g, x, y, r, a = 1) { g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.shadowColor = '#bfeaff'; g.shadowBlur = r * 2; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); g.restore(); }
C.arrancar({ reset, ui: (g, u, t) => {
  const [tipo, lt] = u;
  if (tipo === 'texto') { letrero(g, 'JUEGA', 540, 215, 118, t, lt, 0.25); letrero(g, 'JBUDDYS', 540, 345, 150, t, lt, 0.45); letrero(g, 'LINK ABAJO', 540, 1690, 92, t, lt, 0.9);
    const ka = rebote((lt - 1.4) / 0.3); if (ka > 0.01) { g.save(); g.translate(540, 1800 + Math.sin(t * 7) * 14); g.scale(ka, ka); g.fillStyle = '#fff'; g.shadowColor = 'rgba(160,225,255,0.95)'; g.shadowBlur = 30;
      g.beginPath(); g.moveTo(-34, -40); g.lineTo(34, -40); g.lineTo(34, 0); g.lineTo(64, 0); g.lineTo(0, 62); g.lineTo(-64, 0); g.lineTo(-34, 0); g.closePath(); g.fill(); g.restore(); }
    for (let i = 0; i < 7; i++) { const f = (t * 0.8 + azar(i)) % 1; chispa(g, 120 + azar(i + 3) * 840, [180, 400, 1650, 1760, 260, 1720, 330][i] + (azar(i + 8) - 0.5) * 60, 10 + 16 * Math.sin(f * Math.PI), Math.sin(f * Math.PI) * cl((lt - 0.6) / 0.4)); } }
  else if (tipo === 'estallido') { const [cx, cy] = u[2]; g.save(); g.translate(cx * W, (1 - cy) * H); g.fillStyle = '#000'; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2 + azar(i) * 0.2, r0 = 120 + azar(i + 3) * 60, r1 = 900;
      g.beginPath(); g.moveTo(Math.cos(a - 0.03) * r0, Math.sin(a - 0.03) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + 0.03) * r0, Math.sin(a + 0.03) * r0); g.fill(); } g.restore(); }
  else if (tipo === 'brillos') { const [cx, cy] = u[2]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 140 + lt * 900; chispa(g, cx * W + Math.cos(a) * r, (1 - cy) * H + Math.sin(a) * r, 26 * (1 - lt / 0.15), 1 - lt / 0.15); } }
  else if (tipo === 'polvo') { const a = lt; if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = '#d6cbbb'; g.fillRect(0, 0, W, H); g.globalAlpha = a * 0.5; for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? '#bfb2a0' : '#ebe2d4'; g.beginPath(); g.arc(azar(i) * W, azar(i + 4) * H, 80 + azar(i + 9) * 220, 0, 7); g.fill(); } g.restore(); }
  else if (tipo === 'velocidad') { g.save(); g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineCap = 'round'; const fr = Math.floor(t * 30); for (let i = 0; i < 26; i++) { const a = azar(fr * 3 + i) * 6.283, r0 = 380 + azar(i + fr) * 200, r1 = r0 + 300 + azar(i * 7 + fr) * 500;
      g.lineWidth = 2 + azar(i + 2) * 5; g.beginPath(); g.moveTo(540 + Math.cos(a) * r0, 960 + Math.sin(a) * r0 * 1.6); g.lineTo(540 + Math.cos(a) * r1, 960 + Math.sin(a) * r1 * 1.6); g.stroke(); } g.restore(); }
  else if (tipo === 'parpados') { const ab = lt < 0.4 ? 0.3 * eout(lt / 0.4) : lt < 0.6 ? 0.3 - 0.27 * eio((lt - 0.4) / 0.2) : lt < 1.2 ? 0.03 + 0.62 * eout((lt - 0.6) / 0.6) : lt < 1.35 ? 0.65 - 0.55 * eio((lt - 1.2) / 0.15) : 0.1 + 0.85 * eout((lt - 1.35) / 0.5);
    const hA = H * 0.5 * (1 - ab); g.save(); g.fillStyle = '#000'; g.shadowColor = '#000'; g.shadowBlur = 90; g.beginPath(); g.moveTo(-50, -50); g.lineTo(W + 50, -50); g.lineTo(W + 50, hA); g.quadraticCurveTo(W / 2, hA + 200 * ab, -50, hA); g.fill();
    g.beginPath(); g.moveTo(-50, H + 50); g.lineTo(W + 50, H + 50); g.lineTo(W + 50, H - hA); g.quadraticCurveTo(W / 2, H - hA - 200 * ab, -50, H - hA); g.fill(); g.restore(); }
  else if (tipo === 'rayo') { const [b, v] = [u[2], u[3]]; const k = Math.sin(cl(lt / 1.0) * Math.PI); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(120,240,255,${0.5 * k})`; g.lineCap = 'round';
      for (let i = 0; i < 5; i++) { g.lineWidth = 50 - i * 9; g.beginPath(); g.moveTo(b[0] * W, (1 - b[1]) * H); g.quadraticCurveTo((b[0] + v[0]) / 2 * W + Math.sin(t * 9 + i) * 40, ((1 - b[1]) + (1 - v[1])) / 2 * H - 80, v[0] * W, (1 - v[1]) * H); g.stroke(); } g.restore(); }
  else if (tipo === 'clic') { const [cx, cy] = u[2]; for (let i = 0; i < 8; i++) { const a = i * 0.785, r = 60 + lt * 700; chispa(g, cx * W + Math.cos(a) * r, (1 - cy) * H + Math.sin(a) * r, 24 * Math.max(0, 1 - lt / 0.6), Math.max(0, 1 - lt / 0.6)); } }
} });
