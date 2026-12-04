// Equilibrio: tu JBuddy está parado sobre un balancín (una tabla apoyada en un tronco que flota) en un estanque al atardecer.
// Mové el dedo de costado para inclinar la tabla: tu JBuddy se desliza hacia el lado que baja y su peso la inclina todavía
// más. Juntá las estrellas que flotan sobre la tabla, sacá a las ranas que se suben (corriendo rápido contra ellas), aguantá
// las olas de los patos y las ráfagas de viento... y no te caigas al agua. Cae la noche y aparecen las luciérnagas.
import { crearBase, THREE, V3, clamp, rnd, pick, damp, lerp, geoEstrella } from './base.js';
import { crearEscena } from './escena.js';

const L = 2.7, MEDIO = L / 2, PIV_Y = 0.5, ESP = 0.04, DUR = 60, TMAX = 0.4, G = 6.4, FR = 0.55, KP = 0.12, KF = 0.1;
const CIELOS = [
  { a: 0x6f8fe0, m: 0xffc49a, b: 0xffe6c4, niebla: 0xf6cfae, sol: 0xffd9a8, si: 2.4, hemi: 1.0, agua: 0xffd2b0 },
  { a: 0x2a2f8a, m: 0xff6a48, b: 0xff9a66, niebla: 0xe9a08a, sol: 0xffb07a, si: 2.0, hemi: 0.88, agua: 0xff9f80 },
  { a: 0x03061a, m: 0x12123f, b: 0x2a1a48, niebla: 0x2e2a58, sol: 0xa4b6ff, si: 0.9, hemi: 0.5, agua: 0x5a5a9a },
];
const RANAS_PAD = [[-2.35, 0.55], [2.3, 0.35], [-1.7, -1.5], [1.85, -1.75]];

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'equilibrio', titulo: 'Equilibrio', gesto: 'lados', chips: ['60 segundos', '3 vidas'],
    ayuda: 'Mové el dedo de costado para inclinar la tabla: tu JBuddy se desliza hacia el lado que baja. Juntá estrellas, sacá a las ranas corriendo contra ellas ¡y no te caigas al agua!',
    fov: 50, plataFn: (p) => Math.round(p * 0.45), metas: [40, 80, 120], exposicion: 1.05,
  });
  const { scene } = J;
  const E = crearEscena(J);
  J.bannerY = '24%'; J.dirFinal = V3(0, 0, 1);

  // ---------------- atardecer que se vuelve noche
  const cielo = J.cielo({ arriba: CIELOS[0].a, medio: CIELOS[0].m, abajo: CIELOS[0].b, sol: [0.05, 0.13, -1], solColor: 0xfff0c8, halo: 0xffb878 });
  J.niebla(CIELOS[0].niebla, 18, 70);
  J.hemi.color.set(0xfff0e0); J.hemi.groundColor.set(0x6a7a8a); J.hemi.intensity = 1.0;
  J.sol.color.set(CIELOS[0].sol); J.sol.intensity = CIELOS[0].si;
  J.sombra(0, 0.4, 0, 2.6, 18, [2.5, 6, 6]);
  const cTmp = new THREE.Color(), cTmp2 = new THREE.Color();

  // ---------------- estanque
  const agua = E.agua({ w: 46, d: 30, y: 0, hondo: 0x16627e, claro: 0x4cb2c2, cielo: CIELOS[0].agua, sol: [0.05, 0.22, -1], amp: 0.035, seg: 56 });
  agua.position.z = -5;
  E.suelo({ w: 140, d: 140, y: -0.35, tex: E.texSuelo({ base: '#6fae66', manchas: ['#5f9e58', '#86c47a'], rep: 30 }) });
  E.colinas([{ x: -3.4, z: -5.4, r: 2.6, h: 0.55 }, { x: 4.8, z: -6.2, r: 3.2, h: 0.6 }, { x: -9, z: -12, r: 7, h: 1.4 }, { x: 9, z: -14, r: 8, h: 1.6 }, { x: 0, z: -19, r: 12, h: 1.2 }], [0x5d9a58, 0x8cc77a]);
  E.colinas([{ x: -16, z: -32, r: 14, h: 6 }, { x: 14, z: -36, r: 16, h: 7 }, { x: 0, z: -44, r: 20, h: 8 }], [0x6c7fa8, 0x9aa8cc]);
  E.redondos([{ x: -7.5, z: -12, s: 1.4 }, { x: -5.6, z: -14, s: 1.1 }, { x: 7.2, z: -13, s: 1.4 }, { x: 9.2, z: -15, s: 1.2 }], { hoja: [0x3f8a5a, 0x7cc48a], cast: false });
  E.pinos([{ x: -11, z: -16, s: 1.6 }, { x: 11.5, z: -17, s: 1.8 }, { x: -4.2, z: -20, s: 1.2 }], { cast: false });
  E.casitas([{ x: 5.5, z: -15.5, ry: -0.3, s: 1.6, color: 0xffd3b5 }]);
  E.nubes(6, { y: [7, 11], rx: 30, z: [-40, -24], vel: 0.2, escala: 1.8, color: 0xffe6d8, sombra: 0xd88a9a });
  E.rocas([{ x: -3.0, z: -3.6, s: 0.7, ry: 1 }, { x: 3.2, z: -4.2, s: 0.9 }, { x: -1.8, z: 3.4, s: 0.5 }, { x: 2.2, z: 3.0, s: 0.6, ry: 2 }], [0x7d8798, 0xa9b2c2]);
  // sauce llorón en la orilla izquierda (ramas colgantes con viento)
  const sauce = new THREE.Group(); sauce.position.set(-2.95, 0.4, -5.2); scene.add(sauce);
  J.malla(E.fundir([E.parte(E.G.cil, [0x5a3a26, 0x7a5236], 0, 1.1, 0, 0.22, 2.2, 0.22), E.parte(E.G.cil, 0x6a4630, 0.35, 2.0, 0, 0.08, 1.0, 0.08, 0, -0.7), E.parte(E.G.cil, 0x6a4630, -0.3, 2.1, 0.1, 0.07, 0.9, 0.07, 0, 0.6)]), E.matV(0.9), 0, 0, 0, { padre: sauce });
  J.malla(new THREE.IcosahedronGeometry(1, 1), J.mat(0x6fae5a, 0.9, 0, { flatShading: true }), 0, 2.55, 0, { padre: sauce, cast: false }).scale.set(1.5, 0.75, 1.3);
  const ramas = []; for (let i = 0; i < 46; i++) { const a = rnd(0, Math.PI * 2), r = rnd(0.7, 1.45); ramas.push({ x: Math.cos(a) * r, y: 2.5 - (r - 0.7) * 0.35, z: Math.sin(a) * r * 0.85, sy: rnd(1.1, 1.9), ry: rnd(0, 6), color: pick([0x7cc464, 0x8fd06e, 0x6cb45a]) }); }
  const gRama = E.fundir([E.parte(new THREE.PlaneGeometry(0.16, 1, 1, 4), [0x7cc464, 0xa6dc7c], 0, -0.5, 0)]);
  const mRama = J.viento(J.mat(0xffffff, 0.85, 0, { vertexColors: true, side: THREE.DoubleSide }), { amp: 0.12, frec: 1.4, signo: -1 });
  const iRamas = new THREE.InstancedMesh(gRama, mRama, ramas.length); iRamas.castShadow = false; sauce.add(iRamas);
  { const d = new THREE.Object3D(); ramas.forEach((o, i) => { d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.ry, 0); d.scale.set(1, o.sy, 1); d.updateMatrix(); iRamas.setMatrixAt(i, d.matrix); }); }
  // muelle con farol a la derecha
  const pMuelle = [];
  for (let i = 0; i < 6; i++) pMuelle.push(E.parte(E.caja(0.24, 0.06, 1.3, 0.02), i % 2 ? 0xb98a5a : 0xa77a4c, 2.2 + i * 0.26, 0.42, -3.9));
  [[2.15, -3.3], [2.15, -4.5], [3.55, -3.3], [3.55, -4.5]].forEach(([x, z]) => pMuelle.push(E.parte(E.G.cil, 0x6a4a30, x, 0.12, z, 0.06, 0.7, 0.06)));
  J.malla(E.fundir(pMuelle), E.matV(0.85), 0, 0, 0, { cast: false });
  const farol = E.farola(2.35, -3.4, { alto: 1.25, luz: 0xffd28a, brillo: 0.6 }); farol.position.y = 0.45;
  const glowFarol = farol.children.find((c) => c.isSprite);
  // juncos y totoras (con viento), camalotes y flores de loto
  const cJunco = [[-1.9, 2.6], [-2.2, 1.6], [-2.4, -0.6], [2.1, 2.2], [2.35, 1.2], [2.5, -0.8], [-1.3, -2.6], [1.0, -2.8], [-0.4, -3.2]];
  const juncos = []; cJunco.forEach(([cx, cz]) => { for (let k = 0; k < 7; k++) juncos.push({ x: cx + rnd(-0.3, 0.3), z: cz + rnd(-0.25, 0.25), s: rnd(0.8, 1.3), ry: rnd(0, 6) }); });
  E.pasto(juncos, { abajo: 0x3f7f4a, arriba: 0xa8d47a, alto: 1.05, amp: 0.12 });
  const gTotora = E.fundir([E.parte(E.G.cil, 0x5f8f4a, 0, 0.55, 0, 0.012, 1.1, 0.012), E.parte(E.G.cil, 0x6a3f26, 0, 1.08, 0, 0.04, 0.24, 0.04), E.parte(E.G.cil, 0x7a9a5a, 0, 1.25, 0, 0.006, 0.12, 0.006)]);
  E.lote(gTotora, J.viento(E.matV(0.85, {}, 'totora'), { amp: 0.06, frec: 1.6 }), cJunco.flatMap(([cx, cz]) => [0, 1, 2].map(() => ({ x: cx + rnd(-0.3, 0.3), z: cz + rnd(-0.2, 0.2), s: rnd(0.85, 1.2) }))), { cast: false });
  const gHoja = new THREE.CircleGeometry(1, 18, 0.35, Math.PI * 2 - 0.7).rotateX(-Math.PI / 2);
  const camalotes = [...RANAS_PAD.map(([x, z]) => ({ x, z, s: 0.42, ry: rnd(0, 6) })), ...Array.from({ length: 16 }, () => { let x, z; do { x = rnd(-3.2, 3.2); z = rnd(-3.5, 3.6); } while (Math.abs(x) < 1.6 && Math.abs(z) < 1.1); return { x, z, s: rnd(0.18, 0.34), ry: rnd(0, 6) }; })];
  const iHojas = E.lote(gHoja, J.mat(0xffffff, 0.55), camalotes.map((o) => ({ ...o, y: 0.03, color: pick([0x4f9f4f, 0x5fb25a, 0x6cbc62]) })), { color: true, cast: false });
  iHojas.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pLoto = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; pLoto.push(E.parte(E.G.esf0, [0xffffff, 0xff9fc4], Math.cos(a) * 0.07, 0.06, Math.sin(a) * 0.07, 0.05, 0.1, 0.03, 0.5, 0, Math.PI / 2 - a)); }
  pLoto.push(E.parte(E.G.esf, 0xffd23c, 0, 0.06, 0, 0.04, 0.03, 0.04));
  const gLoto = E.fundir(pLoto);
  E.lote(gLoto, E.matV(0.6), camalotes.filter((_, i) => i >= 4 && i % 3 === 0).map((o) => ({ x: o.x + 0.05, y: 0.03, z: o.z, s: 1.3 })), { cast: false });
  // luciérnagas (más brillantes a la noche) y libélulas
  const luci = J.ambiente({ n: 46, centro: [0, 1.4, -2.0], caja: [8, 2.4, 6], color: 0xfff28a, tam: 0.1, caida: -0.05, deriva: 0.35, brillo: true, opacidad: 0.0 });

  // ---------------- el balancín: tronco que flota + tabla
  const texCorteza = J.canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#7a5236'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.fillStyle = i % 2 ? 'rgba(50,30,15,.35)' : 'rgba(170,120,80,.25)'; g.fillRect(0, rnd(0, h), w, rnd(2, 6)); } }, { rep: [2, 1] });
  const texAnillo = J.canvasTex(128, 128, (g, w) => { g.fillStyle = '#e2b77e'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(140,90,50,.6)'; g.lineWidth = 2.5; for (let r = 8; r < 62; r += 9) { g.beginPath(); g.arc(w / 2, w / 2, r, 0, 7); g.stroke(); } g.strokeStyle = '#6a4630'; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, w / 2, 60, 0, 7); g.stroke(); });
  const tronco = new THREE.Group(); scene.add(tronco);
  const gTr = new THREE.CylinderGeometry(0.27, 0.27, 1.0, 18, 1, true); gTr.rotateX(Math.PI / 2);
  J.malla(gTr, J.mat(0xffffff, 0.9, 0, { map: texCorteza }), 0, 0, 0, { padre: tronco });
  [-1, 1].forEach((s) => { const c = J.malla(new THREE.CircleGeometry(0.27, 18), J.mat(0xffffff, 0.85, 0, { map: texAnillo }), 0, 0, s * 0.5, { padre: tronco, cast: false }); c.rotation.y = s > 0 ? 0 : Math.PI; });
  const texTabla = J.canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = '#d9a46a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '150,95,50' : '240,200,150'},${rnd(0.2, 0.45)})`; g.lineWidth = rnd(1, 2.5); g.beginPath(); const y = rnd(0, h); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd(-6, 6), w * 0.7, y + rnd(-6, 6), w, y + rnd(-4, 4)); g.stroke(); }
    // zonas de peligro en las puntas (rayas)
    const zona = (0.32 / L) * w;
    for (const x0 of [0, w - zona]) { g.save(); g.beginPath(); g.rect(x0, 0, zona, h); g.clip(); for (let k = -4; k < 12; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.85)' : 'rgba(240,80,90,.85)'; g.beginPath(); g.moveTo(x0 + k * 14, 0); g.lineTo(x0 + k * 14 + 14, 0); g.lineTo(x0 + k * 14 - 6, h); g.lineTo(x0 + k * 14 - 20, h); g.fill(); } g.restore(); }
    g.fillStyle = 'rgba(90,55,25,.6)'; [w * 0.25, w * 0.5, w * 0.75].forEach((x) => g.fillRect(x - 1, 0, 2, h));
    [w * 0.12, w * 0.88].forEach((x) => { g.fillStyle = '#6a4630'; g.beginPath(); g.arc(x, h * 0.3, 3, 0, 7); g.arc(x, h * 0.7, 3, 0, 7); g.fill(); });
  });
  const balsa = new THREE.Group(); scene.add(balsa);
  const tabla = J.malla(E.caja(L, ESP * 2, 0.5, 0.035), J.mat(0xffffff, 0.75, 0, { map: texTabla }), 0, 0, 0, { padre: balsa });
  tabla.geometry.computeBoundingBox();
  { const uv = tabla.geometry.attributes.uv, p = tabla.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + L / 2) / L, (p.getZ(i) + 0.25) / 0.5); uv.needsUpdate = true; }
  const gSoga = new THREE.TorusGeometry(0.3, 0.02, 6, 24); [-0.32, 0.32].forEach((x) => { const m = J.malla(gSoga, J.mat(0xd8c49a, 0.9), x, -0.27, 0, { padre: balsa, cast: false }); m.rotation.y = Math.PI / 2; m.scale.set(1, 1.08, 0.97); });
  // banderines en las puntas: se agitan cuando la punta baja demasiado
  const banderas = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * (MEDIO - 0.06), ESP, -0.2); balsa.add(g);
    J.malla(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6), J.mat(0x6a4630, 0.8), 0, 0.25, 0, { padre: g, cast: false });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.14, 0, s * -0.24, -0.07, 0], 3)); tri.computeVertexNormals();
    const f = J.malla(tri, J.mat(0xff5a6e, 0.7, 0, { side: THREE.DoubleSide }), 0, 0.5, 0, { padre: g, cast: false }); return f;
  });

  // ---------------- estrellas, loto dorado, ranas, patos y un pez
  const iEst = new THREE.InstancedMesh(geoEstrella(0.13, 0.06, 0.04), J.mat(0xffd23c, 0.3, 0.2, { emissive: 0xffb020, emissiveIntensity: 0.6 }), 4);
  iEst.count = 0; iEst.frustumCulled = false; iEst.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(iEst);
  const lotoOro = J.malla(gLoto, E.matV(0.3, { emissive: 0xffc030, emissiveIntensity: 0.6 }, 'oro'), 0, 0, 0, { cast: false }); lotoOro.visible = false;
  const brilloOro = E.glow(0, 0, 0, 0xffe27a, 0.9, 0.0);
  const gRana = E.fundir([
    E.parte(E.G.esf, [0x3f9c4a, 0x6cc85a], 0, 0.11, 0, 0.16, 0.12, 0.15), E.parte(E.G.esf, 0xd8f0a0, 0, 0.08, 0.07, 0.11, 0.07, 0.09),
    E.parte(E.G.esf, 0x5ab84e, -0.08, 0.2, 0.06, 0.06, 0.06, 0.06), E.parte(E.G.esf, 0x5ab84e, 0.08, 0.2, 0.06, 0.06, 0.06, 0.06),
    E.parte(E.G.esf, 0xffffff, -0.08, 0.22, 0.1, 0.04, 0.04, 0.03), E.parte(E.G.esf, 0xffffff, 0.08, 0.22, 0.1, 0.04, 0.04, 0.03),
    E.parte(E.G.esf, 0x1a1a2a, -0.08, 0.22, 0.125, 0.022, 0.025, 0.012), E.parte(E.G.esf, 0x1a1a2a, 0.08, 0.22, 0.125, 0.022, 0.025, 0.012),
    E.parte(E.G.esf, 0x4a9a44, -0.13, 0.05, -0.04, 0.08, 0.05, 0.12), E.parte(E.G.esf, 0x4a9a44, 0.13, 0.05, -0.04, 0.08, 0.05, 0.12),
    E.parte(E.G.esf, 0x5ab84e, -0.09, 0.03, 0.12, 0.04, 0.03, 0.06), E.parte(E.G.esf, 0x5ab84e, 0.09, 0.03, 0.12, 0.04, 0.03, 0.06),
    E.parte(E.G.esf, 0xff8fa0, 0, 0.12, 0.145, 0.05, 0.012, 0.02),
  ]);
  const iRanas = new THREE.InstancedMesh(gRana, E.matV(0.55), RANAS_PAD.length); iRanas.castShadow = true; iRanas.frustumCulled = false; iRanas.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(iRanas);
  const gPato = E.fundir([E.parte(E.G.esf, 0xffd84a, 0, 0.12, 0, 0.2, 0.13, 0.14), E.parte(E.G.esf, 0xffd84a, 0.15, 0.27, 0, 0.09, 0.09, 0.09), E.parte(E.G.cono, 0xff8a2a, 0.27, 0.26, 0, 0.035, 0.08, 0.03, 0, -Math.PI / 2), E.parte(E.G.esf, 0x1a1a2a, 0.2, 0.3, 0.06, 0.015, 0.02, 0.012), E.parte(E.G.esf, 0x1a1a2a, 0.2, 0.3, -0.06, 0.015, 0.02, 0.012), E.parte(E.G.cono, 0xffc83a, -0.2, 0.18, 0, 0.06, 0.1, 0.05, 0, Math.PI / 2.6)]);
  const iPatos = new THREE.InstancedMesh(gPato, E.matV(0.6), 4); iPatos.frustumCulled = false; iPatos.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(iPatos);
  const pez = J.malla(E.fundir([E.parte(E.G.esf, [0xff7a2a, 0xffb05a], 0, 0, 0, 0.16, 0.08, 0.05), E.parte(E.G.cono, 0xff9a3a, -0.2, 0, 0, 0.07, 0.1, 0.02, 0, Math.PI / 2), E.parte(E.G.esf, 0x1a1a2a, 0.1, 0.02, 0.04, 0.015, 0.015, 0.01)]), E.matV(0.4), 0, -1, 0, { cast: false });

  // ---------------- nivel de burbuja (HUD propio, abajo): muestra cuánto está inclinada la tabla
  const nivel = document.createElement('div');
  nivel.style.cssText = 'position:absolute;left:50%;bottom:64px;width:184px;height:26px;margin-left:-92px;border-radius:13px;background:linear-gradient(#e9fff3,#bff0d6);border:3px solid #fff;box-shadow:0 3px 0 rgba(8,28,92,.25),inset 0 2px 6px rgba(0,80,60,.25);transition:opacity .3s;opacity:0';
  nivel.innerHTML = '<i style="position:absolute;left:50%;top:2px;bottom:2px;width:2px;margin-left:-1px;background:rgba(13,42,115,.35)"></i><i style="position:absolute;left:18%;top:5px;bottom:5px;width:2px;background:rgba(240,80,90,.5)"></i><i style="position:absolute;right:18%;top:5px;bottom:5px;width:2px;background:rgba(240,80,90,.5)"></i><b style="position:absolute;left:50%;top:3px;width:30px;height:14px;margin-left:-15px;border-radius:8px;background:radial-gradient(circle at 35% 35%,#fff,#7fd6ff 70%);box-shadow:0 1px 2px rgba(0,60,120,.4)"></b>';
  J.root.appendChild(nivel);
  const burbuja = nivel.querySelector('b');

  // ---------------- tu JBuddy
  const pet = await J.cargarMascota({ alto: 0.95, sombra: 0.45 });

  // ---------------- estado
  let fase = 'juego', tJ = 0, s = 0, v = 0, th = 0, om = 0, thJ = 0, tocando = false, vidas = 3, bob = 0, ola = 0, olaA = 0.012, viento = 0, vientoT = 0;
  let estrellas = 0, racha = 0, rachaT = 0, ranasFuera = 0, lotos = 0, quieto = 0, mejorRacha = 0, caidaT = 0, avisoT = 0, inv = 0, estT = 1.2, ranaT = 6, patoT = 9, pezT = 4, lotoT = 13, rafT = 20;
  const pc = V3(), pcv = V3(), tmp = V3(), tmp2 = V3(), dO = new THREE.Object3D();
  const items = []; // estrellas sobre la tabla { s, h, vida, edad }
  let loto = null; // { s, vida }
  const ranas = RANAS_PAD.map(([x, z], i) => ({ i, pad: [x, z], est: 'pad', x, y: 0.03, z, s: 0, t: rnd(0, 3), dur: 0, a: [0, 0, 0], b: [0, 0, 0], ry: Math.atan2(-x, 2 - z), croa: 0 }));
  const patos = { activo: false, x: -9, z: -2.4, dir: 1 };
  const pezE = { t: -1, a: V3(), b: V3() };
  const vistos = new Set();
  const anunciar = (k, txt, sub) => { if (vistos.has(k)) return; vistos.add(k); J.banner(txt, { sub, color: '#ffe27a', ms: 1500 }); };
  // punto de la tabla (coordenada "u" a lo largo, altura "h") en el mundo
  const enTabla = (u, h, out) => { const c = Math.cos(th), sn = Math.sin(th); out.set(u * c + h * sn, PIV_Y + bob - u * sn + h * c, 0); return out; };
  const dif = () => clamp(tJ / DUR, 0, 1);

  // ---------------- reglas
  const juntarEstrella = (it) => {
    estrellas++; racha++; rachaT = 3.5; mejorRacha = Math.max(mejorRacha, racha); const pts = 2 + Math.min(racha - 1, 3); J.sumar(pts);
    enTabla(it.s, it.h, tmp); J.sfx.moneda(); J.estrellitas(tmp, 10); J.chispas(tmp, 8); J.flota(tmp.clone().setY(tmp.y + 0.3), `+${pts}`, { color: '#ffd23c', size: 24 + Math.min(10, racha * 2) });
    if (racha >= 2) J.hud.combo(racha, 'Estrellas'); if (racha === 5 || racha === 10) { J.sfx.estrella(); pet.emote('estrella', 1); }
  };
  const ranaAfuera = (r) => {
    r.est = 'vuela'; r.t = 0; r.dur = 0.75; enTabla(r.s, ESP, tmp); r.a = [tmp.x, tmp.y, tmp.z];
    const lado = Math.sign(r.s - s) || 1; r.b = [clamp(tmp.x + lado * rnd(1.2, 1.8), -3.2, 3.2), 0.02, rnd(-1.2, 1.4)];
    ranasFuera++; J.sumar(3); J.sfx.rebote(1.2); J.sfx.tono(220, 0.18, { hasta: 120, tipo: 'square', vol: 0.06 });
    J.flota(tmp.clone().setY(tmp.y + 0.5), '¡Chau, ranita! +3', { color: '#8fe38f', size: 24 }); J.polvo(tmp, 6, { colores: [0xd8f0a0, 0xffffff] });
    v *= 0.55;
  };
  const caer = () => {
    if (fase !== 'juego') return;
    fase = 'cae'; caidaT = 0; racha = 0; J.hud.combo(0); quieto = 0;
    enTabla(s, ESP, pc); pcv.set(Math.sign(s) * (Math.abs(v) * 0.9 + 0.8), 1.8, rnd(0.2, 0.5));
    pet.sorpresa(); J.sfx.caida(); J.lento(0.45, 0.5);
  };
  const chapuzon = () => {
    vidas--; J.hud.vidas(vidas, 3); fase = vidas > 0 ? 'agua' : 'fin'; caidaT = 0;
    tmp.set(pc.x, 0.05, pc.z); J.gotas(tmp, 44, { vel: 4.4, tam: 0.07 }); J.onda(tmp, { color: 0xeaf8ff, r: 1.6, dur: 0.6, suelo: true }); J.onda(tmp, { color: 0xeaf8ff, r: 0.9, dur: 0.45, suelo: true });
    J.sfx.splash(1.3); J.sacudir(0.2, 0.4); J.flash('rgba(120,190,255,.5)'); pet.grupo.visible = false;
    J.banner(vidas > 0 ? '¡Al agua!' : '¡Splash!', { sub: vidas > 0 ? (vidas === 1 ? 'Te queda 1 vida' : `Te quedan ${vidas} vidas`) : '', color: '#bfe2ff', ms: 1100 });
    ranas.forEach((r) => { if (r.est === 'tabla') { r.est = 'vuela'; r.t = 0; r.dur = 0.7; enTabla(r.s, ESP, tmp2); r.a = [tmp2.x, tmp2.y, tmp2.z]; r.b = [tmp2.x + Math.sign(r.s || 1) * 1.4, 0.02, rnd(-1, 1)]; } });
    if (fase === 'fin') J.timeout(() => { arriba(); pet.lamentar(3); terminar(false); }, 1300);
  };
  const arriba = () => { s = 0; v = 0; thJ = 0; th *= 0.3; om = 0; pet.grupo.visible = true; pet.saltar(0.7, 0.6); enTabla(0, ESP, tmp); J.gotas(tmp, 16, { vel: 2.4 }); J.sfx.salto(); };
  const volver = () => { fase = 'juego'; inv = 1.2; arriba(); pet.festejar(0.8, 'gota'); };
  const terminar = (bien) => {
    if (J.terminado) return;
    nivel.style.opacity = '0'; items.length = 0; loto = null;
    const p = J.puntos;
    J.terminar(p, { titulo: bien ? (vidas === 3 ? '¡Ni un chapuzón!' : '¡Qué equilibrio!') : p >= 80 ? '¡Gran equilibrio!' : '¡Al agua, pato!', sub: `${estrellas} estrellas · ${ranasFuera} ranas afuera${lotos ? ` · ${lotos} lotos` : ''}` });
  };
  const fin = () => {
    if (fase === 'fin' || J.terminado) return;
    if (fase === 'cae') { vidas--; J.hud.vidas(vidas, 3); tmp.set(pc.x, 0.05, pc.z); J.gotas(tmp, 30, { vel: 3.6 }); J.sfx.splash(1); }
    if (vidas <= 0) { fase = 'fin'; J.timeout(() => { arriba(); pet.lamentar(3); terminar(false); }, 900); return; }
    if (fase !== 'juego') arriba();
    fase = 'fin'; items.length = 0; loto = null; const bonus = vidas * 5; J.sumar(bonus);
    J.banner('¡Llegó la noche!', { sub: `+${bonus} por quedarte arriba`, color: '#ffe27a', ms: 2000 }); J.sfx.fanfarria(); J.sfx.aplausos(1.2);
    enTabla(s, 1.2, tmp); J.confeti(tmp, 46, { vel: 3.6 }); pet.festejar(3, 'estrella'); luciBurst = 1;
    J.timeout(() => terminar(true), 2300);
  };
  let luciBurst = 0;

  J.dbg = {
    estado: () => ({ s: +s.toFixed(2), v: +v.toFixed(2), th: +th.toFixed(3), vidas, t: +tJ.toFixed(1), fase, estrellas, ranasFuera, puntos: J.puntos, ranas: ranas.filter((r) => r.est === 'tabla').length }),
    // control de prueba: a qué x de la pantalla poner el dedo para llevar a tu JBuddy al mejor lugar
    dedo: (errar = false) => {
      let meta = 0, mejor = 1e9;
      for (const it of items) { const d = Math.abs(it.s - s); if (d < mejor && Math.abs(it.s) < MEDIO - 0.3) { mejor = d; meta = it.s; } }
      if (loto && Math.abs(loto.s - s) < 1.2) meta = clamp(loto.s, -MEDIO + 0.32, MEDIO - 0.32);
      for (const r of ranas) if (r.est === 'tabla' && Math.abs(r.s - s) < 0.9) meta = r.s + Math.sign(r.s - s) * 0.3; // embestirla
      let thD = clamp((meta - s) * 0.5 - v * 0.42, -0.3, 0.3);
      if (errar) thD += rnd(-0.06, 0.06);
      let peso = KP * s; for (const r of ranas) if (r.est === 'tabla') peso += KF * r.s;
      const thP = clamp(thD - peso - ola - viento * 0.05, -TMAX, TMAX);
      return J.W / 2 + (thP / TMAX / 1.15) * (J.W / 2);
    },
  };

  // ---------------- entrada: la posición del dedo en la pantalla es la inclinación (centro = derecha)
  const fijar = (ev) => { thJ = clamp((ev.x / J.W - 0.5) * 2 * 1.15, -1, 1) * TMAX; tocando = true; };
  J.input({ down: fijar, move: fijar, up() { tocando = false; } });

  // ---------------- bucle
  const cam = J.cam; cam.p.set(0, 2.25, 6.6); cam.m.set(0, 0.78, 0);
  const update = (dt) => {
    tJ += dt; const d = dif();
    inv = Math.max(0, inv - dt); rachaT -= dt; if (rachaT <= 0 && racha) { racha = 0; J.hud.combo(0); }
    if (!tocando) thJ = damp(thJ, 0, 1.6, dt);
    // olas (más fuertes con los patos) y ráfagas de viento
    olaA = damp(olaA, 0.012 + d * 0.025, 0.5, dt); ola = Math.sin(J.t * 1.7) * olaA + Math.sin(J.t * 2.9 + 1) * olaA * 0.5;
    if (fase === 'juego' && tJ > rafT) { rafT = tJ + rnd(7, 11) - d * 3; vientoT = 1.8; viento = (Math.random() < 0.5 ? -1 : 1) * (0.9 + d * 0.8); anunciar('viento', '¡Viento!', 'Te empuja para un costado'); J.sfx.whoosh(); }
    vientoT -= dt; if (vientoT <= 0) viento = damp(viento, 0, 3, dt);
    // la tabla: va hacia donde la inclinás + el peso de tu JBuddy y de las ranas + las olas
    let peso = fase === 'juego' ? KP * s : 0; for (const r of ranas) if (r.est === 'tabla') peso += KF * r.s;
    const thObj = clamp(thJ + peso + ola, -0.55, 0.55);
    om += (40 * (thObj - th) - 7.5 * om) * dt; th = clamp(th + om * dt, -0.6, 0.6);
    bob = Math.sin(J.t * 1.3) * 0.025 + Math.sin(J.t * 2.3) * 0.01;
    if (fase === 'juego') {
      // tu JBuddy se desliza
      const a = G * Math.sin(th) - FR * v + viento;
      v += a * dt; s += v * dt;
      for (const r of ranas) if (r.est === 'tabla' && Math.abs(r.s - s) < 0.27) { if (Math.abs(v) > 0.45 && Math.sign(r.s - s) === Math.sign(v)) ranaAfuera(r); else { s = r.s - Math.sign(r.s - s || 1) * 0.27; v = -v * 0.2; } }
      if (Math.abs(s) > MEDIO + 0.04) caer();
      const borde = Math.abs(s) > MEDIO - 0.36;
      avisoT -= dt; if (borde && avisoT <= 0) { avisoT = 1.4; pet.sorpresa(); J.sfx.tono(880, 0.08, { tipo: 'square', vol: 0.05 }); J.sfx.tono(660, 0.08, { tipo: 'square', vol: 0.05, delay: 0.1 }); }
      // premio por mantenerse
      quieto += dt; if (quieto >= 6) { quieto = 0; J.sumar(3); enTabla(s, 1.25, tmp); J.flota(tmp, '¡Equilibrio! +3', { color: '#9fe8ff', size: 22 }); J.sfx.bien(); }
      // estrellas
      estT -= dt; if (estT <= 0 && items.length < 2) { estT = rnd(1.3, 2.0); let u = 0; for (let k = 0; k < 8; k++) { u = rnd(-1.05, 1.05); if (Math.abs(u - s) > 0.45 && !items.some((o) => Math.abs(o.s - u) < 0.4)) break; } items.push({ s: u, h: 0.55, vida: rnd(5, 7), edad: 0 }); }
      for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; it.edad += dt; it.vida -= dt; if (Math.abs(it.s - s) < 0.22) { juntarEstrella(it); items.splice(i, 1); } else if (it.vida <= 0) items.splice(i, 1); }
      // loto dorado en las puntas (arriesgado)
      if (tJ > lotoT && !loto) { lotoT = tJ + rnd(10, 14); loto = { s: (Math.random() < 0.5 ? -1 : 1) * rnd(0.95, 1.12), vida: 6, edad: 0 }; anunciar('loto', '¡Loto dorado!', 'Vale 6, pero está en la punta'); }
      if (loto) { loto.vida -= dt; loto.edad += dt; if (Math.abs(loto.s - s) < 0.22) { lotos++; J.sumar(6); enTabla(loto.s, 0.3, tmp); J.sfx.estrella(); J.confeti(tmp, 24, { vel: 2.8 }); J.flota(tmp.clone().setY(tmp.y + 0.4), '¡Loto! +6', { color: '#ffd23c', size: 28 }); pet.emote('brillos', 1); loto = null; } else if (loto.vida <= 0) loto = null; }
      // ranas que se suben
      ranaT -= dt;
      const enTablaN = ranas.filter((r) => r.est === 'tabla' || r.est === 'salta').length;
      if (ranaT <= 0 && enTablaN < 1 + Math.floor(d * 2.4)) {
        ranaT = lerp(6.5, 3.2, d); const r = ranas.filter((o) => o.est === 'pad').sort(() => Math.random() - 0.5)[0];
        if (r) { let u = 0; for (let k = 0; k < 8; k++) { u = (r.pad[0] < 0 ? -1 : 1) * rnd(0.55, 1.15); if (Math.abs(u - s) > 0.6) break; } r.est = 'salta'; r.t = 0; r.dur = 0.65; r.s = u; r.a = [r.x, r.y, r.z]; anunciar('rana', '¡Una rana!', 'Pesa: corré rápido contra ella para sacarla'); J.sfx.tono(180, 0.2, { hasta: 260, tipo: 'square', vol: 0.05 }); }
      }
      // patos que pasan y hacen olas
      patoT -= dt; if (patoT <= 0 && !patos.activo) { patos.activo = true; patos.dir = Math.random() < 0.5 ? 1 : -1; patos.x = -7 * patos.dir; patos.z = rnd(-2.6, -1.9); }
    }
    if (patos.activo) { patos.x += patos.dir * dt * 1.1; if (Math.abs(patos.x) < 2.5) { olaA = Math.max(olaA, 0.045 + d * 0.03); if (fase === 'juego') anunciar('patos', '¡Patitos!', 'Sus olas mueven la tabla'); } if (Math.abs(patos.x) > 7.5 && Math.sign(patos.x) === patos.dir) { patos.activo = false; patoT = rnd(9, 13); } }
    // caída al agua y vuelta
    if (fase === 'cae') { caidaT += dt; pcv.y -= 11 * dt; pc.addScaledVector(pcv, dt); if (pc.y <= 0.05) chapuzon(); }
    else if (fase === 'agua') { caidaT += dt; if (caidaT > 1.25) volver(); }
    // ranas
    for (const r of ranas) {
      if (r.est === 'pad') { r.t += dt; r.croa = Math.max(0, r.croa - dt); if (r.t > 3 && Math.random() < dt * 0.4) { r.croa = 0.4; r.t = 0; } r.x = r.pad[0]; r.y = 0.035 + bob * 0.3; r.z = r.pad[1]; }
      else if (r.est === 'salta' || r.est === 'vuela' || r.est === 'vuelve') {
        r.t += dt; const k = clamp(r.t / r.dur, 0, 1);
        if (r.est === 'salta') { enTabla(r.s, ESP, tmp); r.b = [tmp.x, tmp.y, tmp.z]; }
        r.x = lerp(r.a[0], r.b[0], k); r.z = lerp(r.a[2], r.b[2], k); r.y = lerp(r.a[1], r.b[1], k) + Math.sin(k * Math.PI) * (r.est === 'vuela' ? 1.0 : 0.8);
        if (k >= 1) {
          if (r.est === 'salta') { r.est = 'tabla'; r.t = rnd(4, 7); J.sfx.madera(0.8); J.sacudir(0.05, 0.15); om += Math.sign(r.s) * 0.6; }
          else if (r.est === 'vuela') { r.est = 'nada'; r.t = 0; tmp.set(r.x, 0.05, r.z); J.gotas(tmp, 14, { vel: 2.4 }); J.onda(tmp, { color: 0xeaf8ff, r: 0.6, dur: 0.4, suelo: true }); J.sfx.ploc(1); }
          else { r.est = 'pad'; r.t = 0; }
        }
      } else if (r.est === 'tabla') {
        r.t -= dt; enTabla(r.s, ESP, tmp); r.x = tmp.x; r.y = tmp.y; r.z = tmp.z; r.croa = Math.max(0, r.croa - dt); if (Math.random() < dt * 0.6) { r.croa = 0.35; J.sfx.tono(140, 0.12, { hasta: 110, tipo: 'square', vol: 0.035 }); }
        if (r.t <= 0 || fase !== 'juego') { r.est = 'vuelve'; r.t = 0; r.dur = 0.7; r.a = [r.x, r.y, r.z]; r.b = [r.pad[0], 0.035, r.pad[1]]; }
      } else if (r.est === 'nada') { r.t += dt; r.y = -0.02; tmp.set(r.pad[0] - r.x, 0, r.pad[1] - r.z); const dd = tmp.length(); if (dd > 0.05) { r.x += (tmp.x / dd) * dt * 0.9; r.z += (tmp.z / dd) * dt * 0.9; if (Math.random() < dt * 5) J.onda(tmp2.set(r.x, 0.03, r.z), { color: 0xeaf8ff, r: 0.3, dur: 0.4, suelo: true }); } else { r.est = 'vuelve'; r.t = 0; r.dur = 0.3; r.a = [r.x, r.y, r.z]; r.b = [r.pad[0], 0.035, r.pad[1]]; } }
    }
    // pez que salta (decoración)
    pezT -= dt; if (pezT <= 0 && pezE.t < 0) { pezT = rnd(5, 8); pezE.t = 0; const x = rnd(-2, 2), z = rnd(1.2, 3.0); pezE.a.set(x, 0, z); pezE.b.set(x + rnd(-1.2, 1.2), 0, z + rnd(-0.4, 0.4)); J.gotas(tmp.copy(pezE.a), 8, { vel: 2 }); J.sfx.ploc(0.6); }
  };
  J.post = (dt) => {
    const t = J.t, d = dif();
    // balancín
    balsa.position.set(0, PIV_Y + bob, 0); balsa.rotation.set(Math.sin(t * 1.1) * 0.015, 0, -th);
    tronco.position.set(th * 0.06, 0.2 + bob * 0.8, 0); tronco.rotation.set(0, 0, -th * 1.6 + Math.sin(t * 0.7) * 0.05);
    banderas.forEach((f, i) => { const baja = (i ? th : -th) > 0.22; f.rotation.y = Math.sin(t * (baja ? 22 : 4) + i) * (baja ? 0.6 : 0.2); f.material.color.setHex(baja && Math.floor(t * 8) % 2 ? 0xffffff : 0xff5a6e); });
    // tu JBuddy
    if (fase === 'juego') {
      enTabla(s, ESP, tmp); pet.grupo.position.copy(tmp);
      if (Math.abs(v) > 0.35) { pet.correr(true, clamp(Math.abs(v) / 1.6, 0.7, 1.6)); pet.yaw = v > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else { pet.correr(false); pet.yaw = 0; }
      pet.inclZ = clamp(th * 0.5 - v * 0.05, -0.3, 0.3); pet.inclX = 0;
      pet.grupo.visible = inv > 0 ? Math.floor(t * 14) % 2 === 0 : true;
      if (pet.sombra) { pet.sombra.visible = true; }
    } else if (fase === 'cae') { pet.grupo.position.copy(pc); pet.inclZ = -Math.sign(s) * Math.min(1.2, caidaT * 3); pet.correr(false); }
    else if (fase === 'fin' && pet.grupo.visible) { enTabla(s, ESP, tmp); pet.grupo.position.copy(tmp); pet.yaw = 0; pet.correr(false); pet.inclZ = 0; }
    // estrellas sobre la tabla
    let n = 0;
    for (const it of items) { if (n >= 4) break; enTabla(it.s, it.h + Math.sin(t * 3 + it.s * 4) * 0.05, tmp); const k = Math.min(1, it.edad * 4) * (it.vida < 1.2 && Math.floor(t * 8) % 2 ? 0.0001 : 1); dO.position.copy(tmp); dO.rotation.set(0, t * 2.5 + it.s, 0); dO.scale.setScalar(k * (1 + Math.sin(t * 6 + it.s) * 0.08)); dO.updateMatrix(); iEst.setMatrixAt(n++, dO.matrix); }
    iEst.count = n; iEst.instanceMatrix.needsUpdate = true;
    if (loto) { enTabla(loto.s, ESP + 0.02, tmp); lotoOro.visible = true; lotoOro.position.copy(tmp); lotoOro.rotation.set(0, t, -th); const k = Math.min(1, loto.edad * 3) * (loto.vida < 1.2 && Math.floor(t * 8) % 2 ? 0.0001 : 1); lotoOro.scale.setScalar(2.4 * k); brilloOro.position.set(tmp.x, tmp.y + 0.12, tmp.z); brilloOro.material.opacity = 0.7 * k; }
    else { lotoOro.visible = false; brilloOro.material.opacity = 0; }
    // ranas
    ranas.forEach((r, i) => {
      const enT = r.est === 'tabla', saltando = r.est === 'salta' || r.est === 'vuela' || r.est === 'vuelve';
      dO.position.set(r.x, r.y, r.z);
      const yaw = enT ? Math.atan2(pet.grupo.position.x - r.x, 3) : r.est === 'nada' ? Math.atan2(r.pad[0] - r.x, r.pad[1] - r.z) : r.ry;
      dO.rotation.set(saltando ? -0.4 : 0, yaw, enT ? -th : 0);
      const c = 1 + r.croa * 0.5 * Math.abs(Math.sin(t * 30)); dO.scale.set(c, saltando ? 1.15 : 1 / Math.sqrt(c), c); dO.updateMatrix(); iRanas.setMatrixAt(i, dO.matrix);
    });
    iRanas.instanceMatrix.needsUpdate = true;
    // patos
    for (let i = 0; i < 4; i++) { const k = i === 0 ? 1 : 0.6; dO.position.set(patos.activo ? patos.x - patos.dir * i * 0.55 : 99, 0.0 + Math.abs(Math.sin(t * 6 + i)) * 0.02, patos.z + (i % 2) * 0.12); dO.rotation.set(0, patos.dir > 0 ? 0 : Math.PI, Math.sin(t * 4 + i) * 0.08); dO.scale.setScalar(k * 1.3); dO.updateMatrix(); iPatos.setMatrixAt(i, dO.matrix); }
    iPatos.instanceMatrix.needsUpdate = true;
    if (patos.activo && Math.random() < dt * 4) J.onda(tmp.set(patos.x - patos.dir * 0.2, 0.03, patos.z), { color: 0xeaf8ff, r: 0.5, dur: 0.6, suelo: true });
    // pez
    if (pezE.t >= 0) { pezE.t += dt; const k = pezE.t / 0.9; if (k >= 1) { pezE.t = -1; pez.position.y = -1; J.gotas(tmp.copy(pezE.b), 10, { vel: 2.2 }); J.onda(tmp.setY(0.03), { color: 0xeaf8ff, r: 0.5, dur: 0.4, suelo: true }); J.sfx.ploc(0.8); } else { pez.position.lerpVectors(pezE.a, pezE.b, k); pez.position.y = Math.sin(k * Math.PI) * 0.9; tmp.subVectors(pezE.b, pezE.a); pez.rotation.set(0, Math.atan2(-tmp.z, tmp.x), Math.cos(k * Math.PI) * 1.1); } }
    // camalotes que se mecen con las olas
    camalotes.forEach((o, i) => { dO.position.set(o.x, 0.03 + Math.sin(t * 1.5 + o.x * 2) * 0.012, o.z); dO.rotation.set(Math.sin(t * 1.3 + o.z) * 0.04, o.ry, 0); dO.scale.setScalar(o.s); dO.updateMatrix(); iHojas.setMatrixAt(i, dO.matrix); });
    iHojas.instanceMatrix.needsUpdate = true;
    // ondas en el agua alrededor del tronco
    if (Math.random() < dt * 1.2) J.onda(tmp.set(rnd(-0.3, 0.3), 0.02, Math.random() < 0.5 ? -0.5 : 0.5), { color: 0xeaf8ff, r: 0.55, dur: 0.7, suelo: true });
    // del atardecer a la noche
    const k = fase === 'fin' && vidas > 0 ? 1 : d, i0 = k < 0.5 ? 0 : 1, kk = k < 0.5 ? k * 2 : (k - 0.5) * 2, A = CIELOS[i0], B = CIELOS[i0 + 1];
    cielo.colores(A.a, A.m, A.b, kk, B.a, B.m, B.b); cielo.noche(clamp((k - 0.55) * 2.2, 0, 1));
    cielo.u.sol.value.set(0.05, lerp(0.13, -0.09, k), -1).normalize(); cielo.u.cH.value.setHex(0xffb878, THREE.LinearSRGBColorSpace).multiplyScalar(clamp(1.25 - k * 1.25, 0, 1));
    scene.fog.color.setHex(A.niebla).lerp(cTmp.setHex(B.niebla), kk); scene.fog.near = lerp(18, 9, k); scene.fog.far = lerp(70, 38, k);
    J.sol.color.setHex(A.sol).lerp(cTmp.setHex(B.sol), kk); J.sol.intensity = lerp(A.si, B.si, kk); J.hemi.intensity = lerp(A.hemi, B.hemi, kk);
    agua.material.uniforms.cS.value.setHex(A.agua).lerp(cTmp2.setHex(B.agua), kk);
    luciBurst = Math.max(0, luciBurst - dt * 0.3);
    luci.userData.op = clamp((k - 0.35) * 1.6, 0, 0.95) + luciBurst * 0.4;
    if (glowFarol) glowFarol.material.opacity = 0.25 + k * 0.6;
    // nivel de burbuja
    const kb = clamp(th / 0.5, -1, 1); burbuja.style.transform = `translateX(${(kb * 70).toFixed(1)}px)`; burbuja.style.background = Math.abs(kb) > 0.7 ? 'radial-gradient(circle at 35% 35%,#fff,#ff8a9a 70%)' : 'radial-gradient(circle at 35% 35%,#fff,#7fd6ff 70%)';
    // cámara: sigue un poco a tu JBuddy y se inclina con la tabla; se acerca si está en peligro
    const px = fase === 'cae' ? pc.x : pet.grupo.position.x, peligro = fase === 'juego' && Math.abs(s) > MEDIO - 0.4 ? 1 : 0;
    cam.p.x = damp(cam.p.x, px * 0.22, 2.5, dt); cam.p.y = damp(cam.p.y, 2.25 - peligro * 0.15, 2, dt); cam.p.z = damp(cam.p.z, 6.6 - peligro * 0.5, 2, dt);
    cam.m.x = damp(cam.m.x, px * 0.35, 3, dt); cam.m.y = damp(cam.m.y, 0.78, 2, dt);
    cam.roll = damp(cam.roll, -th * 0.12, 3, dt);
  };
  J.hud.vidas(3, 3);
  return J.arrancar(update, {
    alEmpezar: () => { J.reloj(DUR, fin); nivel.style.opacity = '1'; J.hud.ayuda('Mové el dedo de costado', 2400); },
  });
}
