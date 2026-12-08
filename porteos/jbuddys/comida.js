// JBuddys: la comida. Catálogo, íconos (comida/<id>.png o uno dibujado) y modelo 3D (comida/<id>.glb o uno armado a mano).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const COMIDAS = {
  manzana: { n: 'Manzana', precio: 5, ef: { hambre: 14 } },
  banana: { n: 'Banana', precio: 5, ef: { hambre: 14, energia: 4 } },
  galletita: { n: 'Galletita', precio: 6, ef: { hambre: 10, alegria: 6 } },
  frutilla: { n: 'Frutilla', precio: 6, ef: { hambre: 10, alegria: 5 } },
  leche: { n: 'Leche', precio: 8, ef: { hambre: 8, energia: 12 } },
  sandwich: { n: 'Sándwich', precio: 10, ef: { hambre: 26 } },
  pizza: { n: 'Pizza', precio: 12, ef: { hambre: 30, alegria: 6 } },
  helado: { n: 'Helado', precio: 12, ef: { alegria: 24, hambre: 8 } },
  hamburguesa: { n: 'Hamburguesa', precio: 14, ef: { hambre: 34, alegria: 6 } },
  pescado: { n: 'Pescado', precio: 14, ef: { hambre: 32 } },
  sushi: { n: 'Sushi', precio: 16, ef: { hambre: 30, alegria: 10 } },
  torta: { n: 'Torta', precio: 20, ef: { hambre: 24, alegria: 30 } },
};
export const IDS_COMIDA = Object.keys(COMIDAS);

/* ---------- ¿hay archivos de comida/? (se mira una vez; si falta uno se usa el propio) ---------- */
export const hay = { png: {}, glb: {}, listo: false };
async function existe(url) { try { const r = await fetch(url, { method: 'HEAD', cache: 'no-cache' }); const t = r.headers.get('content-type') || ''; return r.ok && !t.includes('text/html'); } catch { return false; } }
export async function sondear() {
  await Promise.all(IDS_COMIDA.map(async (id) => { [hay.png[id], hay.glb[id]] = await Promise.all([existe(`comida/${id}.png`), existe(`comida/${id}.glb`)]); }));
  hay.listo = true;
}

/* ---------- íconos dibujados (colores tranquilos) ---------- */
const S = (b) => `<svg viewBox="0 0 32 32" aria-hidden="true">${b}</svg>`;
const O = 'stroke="#6b4a33" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
const DIB = {
  manzana: S(`<path d="M16 9c-4-3-11-1-11 7 0 7 5 12 8 12 1.3 0 1.8-.6 3-.6s1.7.6 3 .6c3 0 8-5 8-12 0-8-7-10-11-7z" fill="#c9604f" ${O}/><path d="M16 9c0-3 1-5 3-6" fill="none" ${O}/><path d="M17 6c2-2 5-2 6-1-1 2-4 3-6 1z" fill="#7fa36f" ${O}/><ellipse cx="10.5" cy="16" rx="1.6" ry="3.2" fill="#fff" opacity=".35"/>`),
  banana: S(`<path d="M6 8c1 10 8 17 20 16-1 3-5 5-10 4C8 27 3 19 3 10z" fill="#e8c254" ${O}/><path d="M6 8l-2-4" fill="none" ${O}/><path d="M9 11c3 7 8 11 15 12" fill="none" stroke="#fff" stroke-width="1.5" opacity=".5" stroke-linecap="round"/>`),
  galletita: S(`<circle cx="16" cy="16" r="12.5" fill="#d9a86a" ${O}/><circle cx="11" cy="12" r="2.3" fill="#5c3b26"/><circle cx="20.5" cy="11" r="2" fill="#5c3b26"/><circle cx="21" cy="19.5" r="2.4" fill="#5c3b26"/><circle cx="12" cy="21" r="2" fill="#5c3b26"/><circle cx="16.5" cy="16" r="1.5" fill="#5c3b26"/>`),
  frutilla: S(`<path d="M16 29C8 24 5 17 6 12c1-4 6-4 10-2 4-2 9-2 10 2 1 5-2 12-10 17z" fill="#cc5b58" ${O}/><path d="M9 9c3-1 5 0 7 1 2-1 4-2 7-1-1 3-4 4-7 3-3 1-6 0-7-3z" fill="#7fa36f" ${O}/><g fill="#f6e3a8"><circle cx="11" cy="16" r="1"/><circle cx="16" cy="19" r="1"/><circle cx="21" cy="16" r="1"/><circle cx="14" cy="23" r="1"/><circle cx="19" cy="23" r="1"/></g>`),
  leche: S(`<path d="M11 4h10l2 6v16a2.5 2.5 0 0 1-2.500 2.500h-9A2.500 2.500 0 0 1 9 26V10z" fill="#f4efe4" ${O}/><path d="M9 12h14v8H9z" fill="#8fb0c8"/><path d="M11 4h10l2 6H9z" fill="#c9604f" ${O}/><path d="M13 14l6 4" stroke="#fff" stroke-width="1.4" opacity=".6" stroke-linecap="round"/>`),
  sandwich: S(`<path d="M4 12c0-5 6-7 12-7s12 2 12 7z" fill="#d9a86a" ${O}/><path d="M3.500 15h25" stroke="#7fa36f" stroke-width="3.500" stroke-linecap="round"/><path d="M4 18.500h24" stroke="#d98e7e" stroke-width="3" stroke-linecap="round"/><path d="M5 21.500h22" stroke="#e8c254" stroke-width="2.500" stroke-linecap="round"/><path d="M4 23c0 3 3 4 12 4s12-1 12-4z" fill="#d9a86a" ${O}/>`),
  pizza: S(`<path d="M3.500 9Q16 3 28.500 9L16 29.500z" fill="#e8c254" ${O}/><path d="M3.500 9Q16 3 28.500 9" fill="none" stroke="#c98c4a" stroke-width="4.500" stroke-linecap="round"/><circle cx="12" cy="13.500" r="2.600" fill="#c9604f"/><circle cx="19.500" cy="13" r="2.400" fill="#c9604f"/><circle cx="16" cy="20" r="2.300" fill="#c9604f"/>`),
  helado: S(`<path d="M10 15.500l6 15 6-15z" fill="#e0b274" ${O}/><circle cx="16" cy="11.500" r="8" fill="#e6a9a0" ${O}/><circle cx="16" cy="4" r="2.300" fill="#c9604f" ${O}/><path d="M11 9.500a5.500 5.500 0 0 1 3-3" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".6"/>`),
  hamburguesa: S(`<path d="M4 13c0-6 5-8 12-8s12 2 12 8z" fill="#d9a86a" ${O}/><path d="M3 16.500c3 2 4-1 6 1s4-1 6 1 4-1 6 1 4-1 8 0" fill="none" stroke="#7fa36f" stroke-width="3" stroke-linecap="round"/><rect x="4" y="19" width="24" height="4" rx="2" fill="#7a4a35" ${O}/><path d="M4 25c0 3 3 3 12 3s12 0 12-3z" fill="#d9a86a" ${O}/><g fill="#f6e3a8"><circle cx="10" cy="9" r=".8"/><circle cx="16" cy="8" r=".8"/><circle cx="22" cy="9" r=".8"/></g>`),
  pescado: S(`<path d="M3 16c4-7 11-9 17-5l7-5v20l-7-5c-6 4-13 2-17-5z" fill="#8fb0c8" ${O}/><circle cx="9" cy="14.500" r="1.500" fill="#3f4a55"/><path d="M13 12c2 3 2 5 0 8" fill="none" stroke="#fff" stroke-width="1.500" opacity=".5" stroke-linecap="round"/>`),
  sushi: S(`<rect x="5" y="14" width="22" height="12" rx="5" fill="#f4efe4" ${O}/><path d="M4 14c2-6 22-6 24 0z" fill="#e08a6a" ${O}/><path d="M13 9l2 5M19 8l-1 6" stroke="#fbd6c0" stroke-width="1.500" stroke-linecap="round"/><rect x="14" y="13" width="4" height="13" fill="#2f3a33" opacity=".85"/>`),
  torta: S(`<path d="M4 17h24v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#e6c79a" ${O}/><path d="M4 17c0-4 3-6 6-5 2-3 10-3 12 0 3-1 6 1 6 5v1.500c-1.400 2-3.400 2-4.600.4-1.400 2.200-3.600 2.200-5 0-1.400 2.200-3.600 2.200-5 0-1.200 1.600-3.200 1.600-4.400-.4C6.600 20 4.800 19.400 4 18.500z" fill="#e6a9a0" ${O}/><circle cx="16" cy="7.500" r="2.700" fill="#c9604f" ${O}/>`),
};
export const iconoSvg = (id) => DIB[id] || DIB.manzana;
/** HTML del ícono: el PNG de comida/ si está, si no el dibujado. */
export const iconoHtml = (id) => (hay.png[id] ? `<img class="ico-comida" src="comida/${id}.png" alt="" draggable="false">` : iconoSvg(id));

/* ---------- modelos 3D armados a mano (si no hay comida/<id>.glb) ---------- */
const mat = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, envMapIntensity: 0.5 });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
function armar(id) {
  const g = new THREE.Group();
  const esf = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, rg = 0.55) => { const m = mesh(new THREE.SphereGeometry(r, 20, 14), mat(c, rg), x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  switch (id) {
    case 'manzana': esf(0.5, '#c9604f', 0, 0.5, 0, 1, 0.92, 1, 0.35); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), mat('#6b4a33'), 0, 1.0, 0)); { const h = esf(0.14, '#7fa36f', 0.14, 1.0, 0, 1.6, 0.4, 0.8); h.rotation.z = 0.4; } break;
    case 'banana': { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.55, 0.3, 0), new THREE.Vector3(-0.2, -0.05, 0), new THREE.Vector3(0.25, -0.05, 0), new THREE.Vector3(0.55, 0.35, 0)]); const t = mesh(new THREE.TubeGeometry(c, 20, 0.14, 12, false), mat('#e8c254', 0.5)); g.add(t); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 8), mat('#6f6a3a'), 0.57, 0.42, 0)); g.position.y = 0.2; } break;
    case 'galletita': g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 28), mat('#d9a86a', 0.9), 0, 0.06, 0)); for (const [x, z] of [[-0.2, -0.15], [0.2, -0.2], [0.05, 0.2], [-0.25, 0.22], [0.28, 0.12]]) g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), mat('#4d3020'), x, 0.12, z)); break;
    case 'frutilla': esf(0.4, '#cc5b58', 0, 0.45, 0, 1, 1.15, 1, 0.4); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; const h = esf(0.12, '#7fa36f', Math.cos(a) * 0.16, 0.92, Math.sin(a) * 0.16, 1.6, 0.3, 0.8); h.rotation.y = -a; } break;
    case 'leche': g.add(mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.7, 24), mat('#f4efe4', 0.3), 0, 0.35, 0)); g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 24), mat('#8fb0c8', 0.5), 0, 0.28, 0)); g.add(mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.2, 24), mat('#f4efe4', 0.3), 0, 0.8, 0)); g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20), mat('#c9604f', 0.5), 0, 0.93, 0)); break;
    case 'sandwich': g.add(mesh(new THREE.BoxGeometry(0.9, 0.12, 0.7), mat('#d9a86a', 0.85), 0, 0.06, 0)); g.add(mesh(new THREE.BoxGeometry(0.92, 0.05, 0.72), mat('#7fa36f'), 0, 0.15, 0)); g.add(mesh(new THREE.BoxGeometry(0.9, 0.08, 0.7), mat('#d98e7e'), 0, 0.21, 0)); g.add(mesh(new THREE.BoxGeometry(0.9, 0.05, 0.7), mat('#e8c254'), 0, 0.27, 0)); g.add(mesh(new THREE.BoxGeometry(0.9, 0.12, 0.7), mat('#d9a86a', 0.85), 0, 0.36, 0)); break;
    case 'pizza': { const r = 0.6; g.add(mesh(new THREE.CylinderGeometry(r, r, 0.1, 24, 1, false, 0, 1.05), mat('#e8c254', 0.5), 0, 0.05, 0)); g.add(mesh(new THREE.TorusGeometry(r, 0.07, 8, 16, 1.05), mat('#c98c4a', 0.8), 0, 0.1, 0)); for (const [rr, a] of [[0.3, 0.3], [0.42, 0.7], [0.2, 0.62]]) g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 12), mat('#c9604f'), Math.sin(a) * rr, 0.115, Math.cos(a) * rr)); g.rotation.y = -0.5; g.position.set(-0.1, 0, -0.2); } break;
    case 'helado': { const c = mesh(new THREE.ConeGeometry(0.3, 0.8, 16), mat('#e0b274', 0.8), 0, 0.4, 0); c.rotation.x = Math.PI; g.add(c); esf(0.34, '#e6a9a0', 0, 0.95, 0, 1, 0.95, 1, 0.45); esf(0.07, '#c9604f', 0, 1.3, 0); } break;
    case 'hamburguesa': esf(0.5, '#d9a86a', 0, 0.32, 0, 1, 0.55, 1, 0.8); g.add(mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 24), mat('#7fa36f', 0.7), 0, 0.2, 0)); g.add(mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 24), mat('#7a4a35', 0.8), 0, 0.12, 0)); g.add(mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.1, 24), mat('#d9a86a', 0.85), 0, 0.02, 0)); break;
    case 'pescado': esf(0.5, '#8fb0c8', 0, 0.35, 0, 1.3, 0.8, 0.55, 0.35); { const t = mesh(new THREE.ConeGeometry(0.28, 0.5, 4), mat('#7aa0bb'), 0.75, 0.35, 0); t.rotation.z = -Math.PI / 2; t.scale.z = 0.3; g.add(t); } esf(0.06, '#2f3a40', -0.4, 0.45, 0.22); break;
    case 'sushi': g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.4, 20), mat('#f4efe4', 0.8), 0, 0.2, 0)); { const t = esf(0.42, '#e08a6a', 0, 0.42, 0, 1, 0.3, 1, 0.4); } g.add(mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.2, 20, 1, true), mat('#2f3a33', 0.9), 0, 0.2, 0)); break;
    case 'torta': g.add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 28), mat('#e6c79a', 0.8), 0, 0.175, 0)); g.add(mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.12, 28), mat('#e6a9a0', 0.5), 0, 0.41, 0)); esf(0.09, '#c9604f', 0, 0.55, 0); break;
    default: esf(0.4, '#d9a86a', 0, 0.4, 0);
  }
  return g;
}
const gltf = new GLTFLoader(), cacheGlb = {};
/** Objeto 3D de la comida, listo para la escena: base en y=0, centrado, de `alto` unidades de alto. */
export async function modelo3D(id, alto = 0.3) {
  let obj = null;
  if (hay.glb[id]) {
    try { if (!cacheGlb[id]) cacheGlb[id] = gltf.loadAsync(`comida/${id}.glb`); const g = await cacheGlb[id]; obj = g.scene.clone(true); } catch (e) { console.warn('[comida] glb', id, e && e.message); obj = null; delete cacheGlb[id]; }
  }
  if (!obj) obj = armar(id);
  obj.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(obj), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  const k = alto / (Math.max(sz.x, sz.y, sz.z) || 1);
  const w = new THREE.Group(); w.add(obj); obj.scale.multiplyScalar(k); obj.position.set(-c.x * k, -c.y * k, -c.z * k); // centrado (para girar sobre su centro)
  w.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return w;
}
