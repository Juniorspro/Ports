// Mini golf en casa: 5 hoyos armados sobre la alfombra del living, con barandas de madera, pilas de libros, un auto de juguete
// que cruza, arena que frena, un turbo que acelera y un molinete que gira. Arrastrá hacia atrás para apuntar (como una gomera)
// y soltá: tu JBuddy patea la pelota. Menos golpes, más puntos.
import { crearBase, THREE, V3, clamp, rnd, damp, lerp } from './base.js';
import { crearEscena } from './escena.js';

const R = 0.07, HOYO_R = 0.115, Y0 = 0.02;
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const HOYOS = [
  { par: 2, tee: [0, 0.7], hoyo: [0, -4.4], poly: rect(-0.8, 0.8, 1.5, -5.2), libros: [], ruta: [] },
  { par: 3, tee: [0, 0.7], hoyo: [2.1, -3.65], poly: [[-0.8, 1.5], [0.8, 1.5], [0.8, -2.7], [2.9, -2.7], [2.9, -4.6], [-0.8, -4.6]], libros: [[-0.35, -3.95, 0.5, 0.42]], ruta: [[0.05, -3.55]] },
  { par: 3, tee: [0, 0.7], hoyo: [0, -4.85], poly: rect(-1, 1, 1.5, -5.6), libros: [[-0.66, -2.3, 0.7, 0.3], [0.66, -2.3, 0.7, 0.3]], auto: -3.6, ruta: [] },
  { par: 3, tee: [-0.55, 0.7], hoyo: [0.45, -5.15], poly: rect(-1.1, 1.1, 1.5, -6.0), libros: [[-0.25, -4.35, 0.62, 0.26]], arena: [0.05, 1.1, -1.9, -3.4], turbo: [-1.1, -0.3, -1.0, -3.6], ruta: [] },
  { par: 3, tee: [0, 0.7], hoyo: [0, -5.35], poly: [[-1, 1.5], [1, 1.5], [1, -2.9], [0.58, -3.5], [0.58, -6.1], [-0.58, -6.1], [-0.58, -3.5], [-1, -2.9]], libros: [], molinete: [0, -4.35], ruta: [] },
];
const NOMBRES = { '-3': '¡Increíble!', '-2': '¡Dos menos que el par!', '-1': '¡Uno menos que el par!', 0: '¡Par!', 1: 'Uno más que el par', 2: 'Dos más que el par' };

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'golf', titulo: 'Mini golf en casa', gesto: 'atras', chips: ['5 hoyos'],
    ayuda: 'Arrastrá hacia atrás para apuntar, como una gomera, y soltá: tu JBuddy patea la pelota. ¡Embocala con pocos golpes!',
    fov: 50, plataFn: (p) => Math.round(p * 1.1), metas: [15, 27, 40], exposicion: 1.05,
  });
  const { scene } = J;
  const E = crearEscena(J);
  J.bannerY = '20%'; J.dirFinal = V3(0.25, 0, 1);

  // ---------------- el living: piso de madera, alfombra, paredes, muebles y luz de ventana
  scene.background = new THREE.Color(0xf3e2cf);
  J.niebla(0xf3e2cf, 16, 34);
  J.hemi.color.set(0xfff6ea); J.hemi.groundColor.set(0xb08a6a); J.hemi.intensity = 1.05;
  J.sol.color.set(0xffe6c4); J.sol.intensity = 2.4;
  J.sombra(0.8, 0, -2, 5.2, 30, [-3, 8, 3]);
  const texPiso = J.canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c4895a' : '#cf9465'; g.fillRect(0, (i * h) / 8, w, h / 8); g.fillStyle = 'rgba(90,50,20,.22)'; g.fillRect(0, (i * h) / 8, w, 2); const c = rnd(0, w); g.fillRect(c, (i * h) / 8, 2, h / 8); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(120,70,30,${rnd(0.04, 0.1)})`; g.fillRect(Math.random() * w, (i * h) / 8 + rnd(4, h / 8 - 4), rnd(20, 80), 1.5); } } }, { rep: [7, 9] });
  E.suelo({ w: 30, d: 34, tex: texPiso, rough: 0.6, y: -0.01 });
  const texAlf = J.canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f1e4cf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d97b6c'; g.lineWidth = 16; g.strokeRect(20, 20, w - 40, h - 40); g.strokeStyle = '#6aa6c9'; g.lineWidth = 6; g.strokeRect(46, 46, w - 92, h - 92); g.fillStyle = 'rgba(217,123,108,.35)'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.beginPath(); g.moveTo(90 + i * 66, 80 + j * 70); g.lineTo(112 + i * 66, 102 + j * 70); g.lineTo(90 + i * 66, 124 + j * 70); g.lineTo(68 + i * 66, 102 + j * 70); g.closePath(); g.fill(); } });
  J.malla(new THREE.PlaneGeometry(6.6, 9.6).rotateX(-Math.PI / 2), J.mat(0xffffff, 0.95, 0, { map: texAlf }), 0.9, 0.004, -2.3, { cast: false });
  const texPared = J.canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f6d9c2'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(214,140,120,.25)'; for (let i = 0; i < 24; i++) for (let j = 0; j < 10; j++) { if ((i + j) % 2) continue; g.beginPath(); g.arc(i * 22 + 10, j * 26 + 12, 4, 0, 7); g.fill(); } }, { rep: [4, 1.5] });
  J.malla(new THREE.PlaneGeometry(20, 6), J.mat(0xffffff, 0.9, 0, { map: texPared }), 0, 3, -8.6, { cast: false });
  J.malla(new THREE.PlaneGeometry(20, 6), J.mat(0xffffff, 0.9, 0, { map: texPared }), -5.2, 3, 0, { cast: false }).rotation.y = Math.PI / 2;
  J.malla(E.caja(20, 0.22, 0.1, 0.03), J.mat(0xffffff, 0.6), 0, 0.11, -8.55, { cast: false });
  // ventana con cortinas y luz
  const texCielo = J.canvasTex(128, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7ec3ff'); gr.addColorStop(1, '#dff1ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(40, 50, 14, 0, 7); g.arc(56, 46, 18, 0, 7); g.arc(74, 52, 12, 0, 7); g.fill(); g.fillStyle = '#8fd18a'; g.fillRect(0, h * 0.8, w, h * 0.2); });
  J.malla(E.caja(2.2, 1.8, 0.12, 0.06), J.mat(0xffffff, 0.5), 2.2, 2.4, -8.52); J.malla(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ map: texCielo, toneMapped: false }), 2.2, 2.4, -8.44, { cast: false });
  J.malla(E.caja(0.06, 1.5, 0.05, 0.02), J.mat(0xffffff, 0.5), 2.2, 2.4, -8.42); J.malla(E.caja(1.9, 0.06, 0.05, 0.02), J.mat(0xffffff, 0.5), 2.2, 2.4, -8.42);
  const mCortina = J.viento(J.mat(0x6aa6c9, 0.9, 0, { side: THREE.DoubleSide }), { amp: 0.04, frec: 1.2 });
  [0.95, 3.45].forEach((x) => J.malla(new THREE.PlaneGeometry(0.6, 2.4, 1, 6), mCortina, x, 2.15, -8.38, { cast: false }));
  // sillón, biblioteca, mesa ratona, planta, lámpara, cuadros
  const sillon = new THREE.Group(); sillon.position.set(-2.2, 0, -7.6); scene.add(sillon);
  const mTela = J.mat(0x5f8fd0, 0.9), mPata = J.mat(0x7a4e32, 0.6);
  J.malla(E.caja(2.6, 0.42, 0.95, 0.12), mTela, 0, 0.36, 0, { padre: sillon }); J.malla(E.caja(2.6, 0.75, 0.28, 0.12), mTela, 0, 0.78, -0.36, { padre: sillon });
  [-1.38, 1.38].forEach((x) => J.malla(E.caja(0.26, 0.62, 0.95, 0.1), mTela, x, 0.48, 0, { padre: sillon }));
  [[-0.62, 0xffd23c], [0.62, 0xff8fb8]].forEach(([x, c]) => J.malla(E.caja(0.5, 0.42, 0.16, 0.1), J.mat(c, 0.9), x, 0.78, -0.12, { padre: sillon }).rotation.x = -0.2);
  [[-1.2, -0.38], [1.2, -0.38], [-1.2, 0.38], [1.2, 0.38]].forEach(([x, z]) => J.malla(new THREE.CylinderGeometry(0.04, 0.03, 0.16, 6), mPata, x, 0.08, z, { padre: sillon }));
  const biblio = new THREE.Group(); biblio.position.set(4.3, 0, -7.9); scene.add(biblio);
  const mMueble = J.mat(0xe8c08a, 0.7);
  J.malla(E.caja(1.6, 2.4, 0.42, 0.04), mMueble, 0, 1.2, 0, { padre: biblio });
  const libroL = []; const colL = [0xe0475a, 0x3a6ee8, 0xffc94a, 0x3ccf5b, 0xa98bff, 0xff9b4a, 0x5fd0ff];
  for (let f = 0; f < 4; f++) { J.malla(E.caja(1.5, 0.04, 0.4, 0.01), J.mat(0xc49a66, 0.7), 0, 0.3 + f * 0.56, 0.02, { padre: biblio }); let x = -0.68; while (x < 0.62) { const w = rnd(0.06, 0.12), h = rnd(0.32, 0.46); libroL.push({ x: x + w / 2, y: 0.32 + f * 0.56 + h / 2, z: 0.05, sx: w, sy: h, sz: 0.3, color: colL[Math.floor(rnd(0, colL.length))], ry: 0 }); x += w + 0.01; } }
  E.lote(E.caja(1, 1, 1, 0.02, 1), J.mat(0xffffff, 0.6), libroL, { color: true, cast: false }).position.copy(biblio.position);
  const mesa = new THREE.Group(); mesa.position.set(3.4, 0, 0.6); scene.add(mesa);
  J.malla(E.caja(1.3, 0.08, 0.8, 0.04), mMueble, 0, 0.45, 0, { padre: mesa });
  [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]].forEach(([x, z]) => J.malla(new THREE.CylinderGeometry(0.04, 0.03, 0.42, 6), mPata, x, 0.21, z, { padre: mesa }));
  J.malla(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 14), J.mat(0xff8fb8, 0.4), -0.3, 0.56, 0.1, { padre: mesa }); J.malla(new THREE.TorusGeometry(0.04, 0.012, 6, 12), J.mat(0xff8fb8, 0.4), -0.22, 0.57, 0.1, { padre: mesa });
  const planta = new THREE.Group(); planta.position.set(-2.3, 0, -1.2); scene.add(planta);
  J.malla(new THREE.CylinderGeometry(0.26, 0.2, 0.46, 14), J.mat(0xd97b6c, 0.7), 0, 0.23, 0, { padre: planta });
  const mHoja = J.viento(J.mat(0x4fae6e, 0.7, 0, { side: THREE.DoubleSide }), { amp: 0.05, frec: 1.6 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, h = J.malla(new THREE.SphereGeometry(0.2, 8, 6), mHoja, Math.cos(a) * 0.16, 0.62 + (i % 3) * 0.12, Math.sin(a) * 0.16, { padre: planta }); h.scale.set(0.55, 1.4, 0.22); h.rotation.set(Math.sin(a) * 0.6, -a, Math.cos(a) * 0.6); }
  const lampara = new THREE.Group(); lampara.position.set(-2.6, 0, -4.6); scene.add(lampara);
  J.malla(new THREE.CylinderGeometry(0.22, 0.25, 0.04, 16), J.mat(0x3a3f5c, 0.4, 0.4), 0, 0.02, 0, { padre: lampara }); J.malla(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 6), J.mat(0x3a3f5c, 0.4, 0.4), 0, 0.87, 0, { padre: lampara });
  J.malla(new THREE.CylinderGeometry(0.2, 0.34, 0.36, 16, 1, true), J.mat(0xfff0c8, 0.8, 0, { side: THREE.DoubleSide, emissive: 0xffd080, emissiveIntensity: 0.5 }), 0, 1.78, 0, { padre: lampara });
  E.glow(-2.6, 1.7, -4.6, 0xffd590, 1.6, 0.4);
  [[-1.4, 2.5, 0xffd23c], [-0.2, 2.8, 0x6aa6c9]].forEach(([x, y, c]) => { J.malla(E.caja(0.8, 0.62, 0.05, 0.03), J.mat(c, 0.5), x, y, -8.55, { cast: false }); J.malla(new THREE.PlaneGeometry(0.62, 0.44), J.mat(0xfff8ee, 0.8), x, y, -8.52, { cast: false }); });
  // pantuflas y bloques tirados
  [[-1.55, 2.3, 0.3], [-1.3, 2.55, -0.2]].forEach(([x, z, r]) => { const p = J.malla(new THREE.SphereGeometry(0.15, 12, 8), J.mat(0xff8fb8, 0.9), x, 0.05, z); p.scale.set(0.6, 0.35, 1.2); p.rotation.y = r; });
  [[1.9, 1.6, 0xffd23c], [2.15, 1.9, 0x3ccf5b], [-1.7, -6.2, 0x5fd0ff]].forEach(([x, z, c]) => J.malla(E.caja(0.2, 0.2, 0.2, 0.03), J.mat(c, 0.5), x, 0.1, z).rotation.y = rnd(0, 1));
  J.sombrasFijas([{ x: -2.2, z: -7.6, r: 1.5, sz: 0.5 }, { x: 3.4, z: 0.6, r: 0.8 }, { x: -2.3, z: -1.2, r: 0.32 }, { x: -2.6, z: -4.6, r: 0.3 }, { x: 4.3, z: -7.9, r: 0.9, sz: 0.35 }], 0.4);
  J.ambiente({ n: 26, centro: [1, 1.4, -4], caja: [5, 2.2, 6], color: 0xfff4d0, tam: 0.04, caida: -0.02, deriva: 0.15, brillo: true, opacidad: 0.55 });

  // ---------------- materiales del recorrido
  const texFieltro = J.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4fbf6a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,60,20,.05)'; g.fillRect(0, (i * h) / 4, w, h / 4); } for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '20,90,40' : '150,230,150'},${rnd(0.06, 0.16)})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } }, { rep: [0.8, 0.8] });
  const mFieltro = J.mat(0xffffff, 0.95, 0, { map: texFieltro }), mBaranda = J.mat(0xf2cf9a, 0.55), mPaginas = J.mat(0xfffaf0, 0.8);
  [mFieltro, mBaranda, mPaginas].forEach((m) => { m.userData.compartida = true; });
  const texArena = J.canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f3d79b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '200,160,90' : '255,245,210'},${rnd(0.2, 0.5)})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } }, { rep: [2, 2] });
  const texTurbo = J.canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#ff7a3d'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23c'; for (let i = 0; i < 2; i++) { const y = i * 64 + 10; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w - 8, y + 30); g.lineTo(w - 20, y + 38); g.lineTo(w / 2, y + 18); g.lineTo(20, y + 38); g.lineTo(8, y + 30); g.closePath(); g.fill(); } }, { rep: [1, 3] });
  const colLibro = [0xe0475a, 0x3a6ee8, 0xffc94a, 0x3ccf5b, 0xa98bff].map((c) => J.mat(c, 0.6));
  const mAuto = J.mat(0xe0475a, 0.35), mVidrio = J.mat(0x9fe0ff, 0.2), mRueda = J.mat(0x2a2a3a, 0.6), mFaro = J.mat(0xfff3a8, 0.3, 0, { emissive: 0xffe680, emissiveIntensity: 0.8 }), mHub = J.mat(0xffc94a, 0.4, 0.3), mAspaA = J.mat(0xff6b9a, 0.4), mAspaB = J.mat(0x3a6ee8, 0.4), mBlanco = J.mat(0xffffff, 0.3);
  const mTurbo = new THREE.MeshBasicMaterial({ map: texTurbo, toneMapped: false, transparent: true, opacity: 0.92 }), mArena = J.mat(0xffffff, 1, 0, { map: texArena });
  J.desechables.push(mTurbo, mArena, texTurbo, texArena);
  [...colLibro, mAuto, mVidrio, mRueda, mFaro, mHub, mAspaA, mAspaB, mBlanco, mTurbo, mArena].forEach((m) => { m.userData.compartida = true; J.desechables.push(m); });

  // ---------------- pelota, banderita, flecha de puntería
  const texPelota = J.canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(160,170,200,.35)'; for (let y = 4; y < h; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < w; x += 8) { g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); } g.fillStyle = '#ff6b9a'; g.fillRect(0, h / 2 - 2, w, 4); });
  const pelota = J.malla(new THREE.SphereGeometry(R, 20, 14), J.mat(0xffffff, 0.3, 0, { map: texPelota }), 0, Y0 + R, 0);
  const sombraP = J.sombraBlob(0.1, 0.5);
  const cinta = J.cinta({ n: 14, ancho: 0.06, color: 0xffffff, opacidad: 0.6 });
  const formaF = new THREE.Shape(); formaF.moveTo(-0.045, 0); formaF.lineTo(0.045, 0); formaF.lineTo(0.045, 0.8); formaF.lineTo(0.12, 0.8); formaF.lineTo(0, 1); formaF.lineTo(-0.12, 0.8); formaF.lineTo(-0.045, 0.8); formaF.closePath();
  const flecha = J.malla(new THREE.ShapeGeometry(formaF).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3ccf5b, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }), 0, Y0 + 0.012, 0, { cast: false, recv: false });
  flecha.renderOrder = 2; flecha.visible = false;
  const puntitos = new THREE.InstancedMesh(new THREE.CircleGeometry(0.025, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }), 12);
  puntitos.frustumCulled = false; puntitos.renderOrder = 2; puntitos.count = 0; scene.add(puntitos);
  const bandera = new THREE.Group(); scene.add(bandera);
  J.malla(new THREE.CircleGeometry(HOYO_R, 24).rotateX(-Math.PI / 2), J.mat(0x14281a, 0.9), 0, Y0 + 0.004, 0, { padre: bandera, cast: false });
  J.malla(new THREE.RingGeometry(HOYO_R, HOYO_R + 0.018, 24).rotateX(-Math.PI / 2), J.mat(0xffffff, 0.5), 0, Y0 + 0.005, 0, { padre: bandera, cast: false });
  const mastil = new THREE.Group(); bandera.add(mastil);
  J.malla(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6), J.mat(0xffffff, 0.4), 0, 0.43, 0, { padre: mastil });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, -0.2, 0, 0.3, -0.1, 0], 3)); tri.computeVertexNormals();
  J.malla(tri, J.viento(J.mat(0xff4f7b, 0.6, 0, { side: THREE.DoubleSide }), { amp: 0.25, frec: 4, eje: 'z' }), 0.012, 0.84, 0, { padre: mastil });
  const halo = E.glow(0, 0.3, 0, 0xfff6c0, 0.9, 0.0, bandera);

  // ---------------- armado de cada hoyo (sus mallas se descartan al pasar al siguiente)
  const hoyoG = new THREE.Group(); scene.add(hoyoG);
  let paredes = [], cajasLib = [], hoyo = null, auto = null, molinete = null, arena = null, turbo = null, hIdx = 0;
  const dentro = (pol, x, z) => { let c = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, zi] = pol[i], [xj, zj] = pol[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  const vaciar = () => { hoyoG.traverse((o) => { if (!o.isMesh) return; if (o.geometry && !o.userData.compartida) o.geometry.dispose(); if (o.material && !o.material.userData.compartida) o.material.dispose(); }); hoyoG.clear(); };
  const armar = (h) => {
    vaciar(); paredes = []; cajasLib = []; auto = null; molinete = null; arena = h.arena || null; turbo = h.turbo || null;
    const forma = new THREE.Shape(h.poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    J.malla(new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2), mFieltro, 0, Y0, 0, { padre: hoyoG, cast: false });
    // barandas de madera sobre cada borde (del lado de afuera)
    for (let i = 0; i < h.poly.length; i++) {
      const [ax, az] = h.poly[i], [bx, bz] = h.poly[(i + 1) % h.poly.length], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      let nx = dz / L, nz = -dx / L; if (dentro(h.poly, (ax + bx) / 2 + nx * 0.05, (az + bz) / 2 + nz * 0.05)) { nx = -nx; nz = -nz; }
      const b = J.malla(E.caja(L + 0.18, 0.13, 0.09, 0.035), mBaranda, (ax + bx) / 2 + nx * 0.045, Y0 + 0.065, (az + bz) / 2 + nz * 0.045, { padre: hoyoG });
      b.rotation.y = -Math.atan2(dz, dx); b.geometry = b.geometry; b.userData.compartida = true;
      paredes.push({ ax, az, bx, bz });
    }
    // pilas de libros (cajas sólidas)
    for (const [cx, cz, w, d] of h.libros) {
      const n = 2 + Math.floor(rnd(0, 2));
      for (let k = 0; k < n; k++) { const tapa = J.malla(E.caja(w, 0.075, d, 0.02), colLibro[(k + Math.floor(cx * 7 + 20)) % colLibro.length], cx + rnd(-0.02, 0.02), Y0 + 0.04 + k * 0.08, cz + rnd(-0.02, 0.02), { padre: hoyoG }); tapa.rotation.y = rnd(-0.05, 0.05); tapa.userData.compartida = true; J.malla(E.caja(w * 0.96, 0.055, d * 0.9, 0.01), mPaginas, cx + 0.02, Y0 + 0.04 + k * 0.08, cz, { padre: hoyoG }).userData.compartida = true; }
      const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
      cajasLib.push([x0, x1, z0, z1]); paredes.push({ ax: x0, az: z0, bx: x1, bz: z0 }, { ax: x1, az: z0, bx: x1, bz: z1 }, { ax: x1, az: z1, bx: x0, bz: z1 }, { ax: x0, az: z1, bx: x0, bz: z0 });
    }
    if (arena) { const [x0, x1, z0, z1] = arena; J.malla(E.caja(x1 - x0, 0.03, z0 - z1, 0.015), mArena, (x0 + x1) / 2, Y0 + 0.004, (z0 + z1) / 2, { padre: hoyoG, cast: false }).userData.compartida = true; }
    if (turbo) { const [x0, x1, z0, z1] = turbo; J.malla(new THREE.PlaneGeometry(x1 - x0, z0 - z1).rotateX(-Math.PI / 2), mTurbo, (x0 + x1) / 2, Y0 + 0.006, (z0 + z1) / 2, { padre: hoyoG, cast: false }); }
    if (h.auto != null) {
      auto = { g: new THREE.Group(), x: -0.4, v: 0.9, z: h.auto, w: 0.5, d: 0.26 }; auto.g.position.set(0, Y0, h.auto); hoyoG.add(auto.g);
      const ca = J.malla(E.caja(0.5, 0.14, 0.26, 0.05), mAuto, 0, 0.12, 0, { padre: auto.g }); ca.userData.compartida = true;
      const cb = J.malla(E.caja(0.26, 0.11, 0.22, 0.05), mVidrio, -0.04, 0.24, 0, { padre: auto.g }); cb.userData.compartida = true;
      [[-0.16, 0.13], [0.16, 0.13], [-0.16, -0.13], [0.16, -0.13]].forEach(([x, z]) => J.malla(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 12).rotateX(Math.PI / 2), mRueda, x, 0.055, z, { padre: auto.g }));
      J.malla(new THREE.SphereGeometry(0.03, 8, 6), mFaro, 0.25, 0.14, 0.08, { padre: auto.g }); J.malla(new THREE.SphereGeometry(0.03, 8, 6), mFaro, 0.25, 0.14, -0.08, { padre: auto.g });
      J.sombraBlob(0.32, 0.4, auto.g).userData.compartida = true;
    }
    if (h.molinete) {
      molinete = { g: new THREE.Group(), x: h.molinete[0], z: h.molinete[1], a: 0, w: 1.6, L: 0.5 }; molinete.g.position.set(molinete.x, Y0, molinete.z); hoyoG.add(molinete.g);
      J.malla(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 14), mHub, 0, 0.15, 0, { padre: molinete.g });
      const aspa = new THREE.Group(); aspa.position.y = 0.12; molinete.g.add(aspa); molinete.aspa = aspa;
      [0, Math.PI].forEach((a, i) => { const b = J.malla(E.caja(molinete.L, 0.09, 0.07, 0.03), i ? mAspaB : mAspaA, Math.cos(a) * molinete.L / 2, 0, 0, { padre: aspa }); b.userData.compartida = true; });
      J.malla(new THREE.SphereGeometry(0.06, 12, 8), mBlanco, 0, 0.31, 0, { padre: molinete.g });
    }
    hoyo = h; bandera.position.set(h.hoyo[0], 0, h.hoyo[1]); mastil.position.y = 0; mastil.visible = true;
  };

  // ---------------- tu JBuddy
  const pet = await J.cargarMascota({ alto: 0.8 });

  // ---------------- estado
  const bp = V3(), bv = V3(), dir = V3(0, 0, -1), tmp = V3(), tmp2 = V3();
  let fx = 0, fz = -1, fase = 'intro', faseT = 0, golpes = 0, total = 0, golpesTot = 0, parTot = 0, potencia = 0, potTiro = 0, hoyos = [], camIntro = 0, quieta = 0, rodSon = J.sfx.bucle({ freq: 500 }), ultimoRebote = 0;
  const tarjeta = document.createElement('div'); tarjeta.style.cssText = 'position:absolute;left:50%;transform:translateX(-50%);top:100px;display:flex;gap:4px;padding:6px 8px;border-radius:14px;background:rgba(255,255,255,.9);box-shadow:0 3px 0 rgba(8,28,92,.22);font:900 12px Nunito,sans-serif;color:#0d2a73;transition:opacity .3s';
  J.root.appendChild(tarjeta);
  const pintarTarjeta = () => {
    tarjeta.innerHTML = HOYOS.map((h, i) => { const r = hoyos[i]; const col = r == null ? (i === hIdx ? '#0d2a73' : '#cfd8ee') : r.g < h.par ? '#2fbf5b' : r.g === h.par ? '#3a6ee8' : '#ff8a3d'; return `<b style="display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:${r == null ? '#fff' : col};color:${r == null ? col : '#fff'};border:2px solid ${col}">${r == null ? i + 1 : r.g}</b>`; }).join('');
    J.hud.ronda(`Hoyo ${hIdx + 1} · Par ${HOYOS[hIdx].par} · Golpe ${golpes + 1}`);
  };
  const empezarHoyo = (i) => {
    hIdx = i; armar(HOYOS[i]); golpes = 0; bp.set(HOYOS[i].tee[0], Y0 + R, HOYOS[i].tee[1]); bv.set(0, 0, 0); pelota.visible = true; pelota.scale.setScalar(1); cinta.reset(bp);
    tmp.set(HOYOS[i].hoyo[0] - bp.x, 0, HOYOS[i].hoyo[1] - bp.z); dir.copy(HOYOS[i].ruta[0] ? tmp.set(HOYOS[i].ruta[0][0] - bp.x, 0, HOYOS[i].ruta[0][1] - bp.z) : tmp).normalize();
    fijarRumbo(); rumbo.fx = fx; rumbo.fz = fz; fase = 'intro'; faseT = 0; camIntro = 0; pintarTarjeta();
    J.banner(`Hoyo ${i + 1}`, { sub: `Par ${HOYOS[i].par}`, color: '#ffd23c', ms: 1500 });
    pet.grupo.position.set(bp.x - dir.x * 0.12 + dir.z * 0.36, 0, bp.z - dir.z * 0.12 - dir.x * 0.36);
  };

  // ---------------- entrada: gomera (arrastrar hacia atrás y soltar)
  let gesto = null;
  J.input({
    down(ev) { if (fase !== 'apuntar') return; gesto = { x: ev.x, y: ev.y }; },
    move(ev) {
      if (!gesto || fase !== 'apuntar') return;
      const dx = ev.x - gesto.x, dy = ev.y - gesto.y, L = Math.hypot(dx, dy);
      potencia = clamp((L - 12) / 210, 0, 1); if (L > 12) { const ux = -dx / L, uy = dy / L; dir.set(-ux * fz + uy * fx, 0, ux * fx + uy * fz).normalize(); }
    },
    up() {
      if (!gesto || fase !== 'apuntar') { gesto = null; return; }
      gesto = null;
      if (potencia < 0.06) { potencia = 0; return; }
      potTiro = potencia; potencia = 0; fase = 'patea'; faseT = 0; pet.patear(1.4); golpes++; golpesTot++; pintarTarjeta();
    },
  });
  // para las pruebas: gesto ideal hacia el hoyo (o hacia el punto de paso)
  const libre = (x0, z0, x1, z1) => { for (const p of paredes) { const d = (x1 - x0) * (p.bz - p.az) - (z1 - z0) * (p.bx - p.ax); if (Math.abs(d) < 1e-9) continue; const t = ((p.ax - x0) * (p.bz - p.az) - (p.az - z0) * (p.bx - p.ax)) / d, u = ((p.ax - x0) * (z1 - z0) - (p.az - z0) * (x1 - x0)) / d; if (t > 0.02 && t < 0.98 && u >= 0 && u <= 1) return false; } return true; };
  J.dbg = {
    estado: () => ({ hoyo: hIdx + 1, golpes, total, golpesTot, puntos: J.puntos, fase }),
    listo: () => fase === 'apuntar' && faseT > 0.3,
    gesto: (err = 0) => {
      let [tx, tz] = hoyo.hoyo; if (!libre(bp.x, bp.z, tx, tz) && hoyo.ruta[0]) [tx, tz] = hoyo.ruta[0];
      const dx = tx - bp.x, dz = tz - bp.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + err * rnd(-0.25, 0.25);
      const v0 = Math.sqrt(2 * 1.25 * (d + 0.35)) * (1 + err * rnd(-0.3, 0.3)), p = clamp((v0 - 0.5) / 5.5, 0.08, 1), L = 12 + p * 210;
      const wx = Math.cos(a), wz = Math.sin(a); // dx = -(w·derecha)·L, dy = (w·adelante)·L
      return { dx: -(wx * -fz + wz * fx) * L, dy: (wx * fx + wz * fz) * L };
    },
  };

  // ---------------- física de la pelota (subpasos, paredes como segmentos)
  const chocarSeg = (ax, az, bx, bz, vx0 = 0, vz0 = 0) => {
    const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez; let t = ((bp.x - ax) * ex + (bp.z - az) * ez) / L2; t = clamp(t, 0, 1);
    const cx = ax + ex * t, cz = az + ez * t, dx = bp.x - cx, dz = bp.z - cz, d = Math.hypot(dx, dz);
    if (d < R && d > 1e-6) {
      const nx = dx / d, nz = dz / d; bp.x = cx + nx * R; bp.z = cz + nz * R;
      const vn = (bv.x - vx0) * nx + (bv.z - vz0) * nz;
      if (vn < 0) { bv.x -= 1.72 * vn * nx; bv.z -= 1.72 * vn * nz; if (-vn > 0.4 && J.t - ultimoRebote > 0.08) { ultimoRebote = J.t; J.sfx.madera(Math.min(1, -vn / 3)); if (-vn > 2) J.estela(tmp.copy(bp), 0xffffff, 0.08, 0.3); } }
      return true;
    }
    return false;
  };
  const simular = (dt) => {
    const sub = 6, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      const sp = Math.hypot(bv.x, bv.z);
      let fr = 1.0 + 0.15 * sp;
      if (arena && bp.x > arena[0] && bp.x < arena[1] && bp.z < arena[2] && bp.z > arena[3]) { fr = 4.5 + sp; if (sp > 0.3 && Math.random() < 0.05) J.polvo(tmp.copy(bp).setY(Y0 + 0.02), 1, { colores: [0xf3d79b, 0xe8c58a], tam: 0.08, vel: 0.5 }); }
      if (turbo && bp.x > turbo[0] && bp.x < turbo[1] && bp.z < turbo[2] && bp.z > turbo[3]) { if (sp < 5.5) bv.z -= 9 * h; fr = 0; if (Math.random() < 0.08) J.estela(tmp.copy(bp), 0xffb03c, 0.07, 0.4); }
      if (sp > 1e-4) { const k = Math.max(0, sp - fr * h) / sp; bv.x *= k; bv.z *= k; }
      // el hoyo atrae un poquito cuando pasa despacio cerca
      const hx = hoyo.hoyo[0] - bp.x, hz = hoyo.hoyo[1] - bp.z, hd = Math.hypot(hx, hz);
      if (hd < HOYO_R + 0.07 && sp < 1.4) { bv.x += (hx / hd) * 2.2 * h; bv.z += (hz / hd) * 2.2 * h; }
      bp.x += bv.x * h; bp.z += bv.z * h;
      if (hd < HOYO_R * 0.85) {
        if (sp < 2.3) { adentro(); return; }
        if (!J._labio || J.t - J._labio > 0.4) { J._labio = J.t; const a = rnd(-0.6, 0.6), c = Math.cos(a), sn = Math.sin(a); const vx = bv.x * c - bv.z * sn, vz = bv.x * sn + bv.z * c; bv.set(vx * 0.75, 0, vz * 0.75); J.sfx.clank(); J.flota(tmp.copy(bp).setY(0.4), '¡Casi!', { size: 22 }); pet.sorpresa(); }
      }
      for (const p of paredes) chocarSeg(p.ax, p.az, p.bx, p.bz);
      if (auto) { const x0 = auto.x - auto.w / 2, x1 = auto.x + auto.w / 2, z0 = auto.z - auto.d / 2, z1 = auto.z + auto.d / 2, v = auto.v; if (chocarSeg(x0, z0, x1, z0, v, 0) | chocarSeg(x1, z0, x1, z1, v, 0) | chocarSeg(x1, z1, x0, z1, v, 0) | chocarSeg(x0, z1, x0, z0, v, 0)) { if (!auto.toco || J.t - auto.toco > 0.5) { auto.toco = J.t; J.sfx.tono(520, 0.12, { tipo: 'square', vol: 0.05 }); J.sfx.tono(660, 0.12, { tipo: 'square', vol: 0.05, delay: 0.12 }); } } }
      if (molinete) { const c = Math.cos(molinete.a), sn = Math.sin(molinete.a), L = molinete.L; const ax = molinete.x - c * L, az = molinete.z + sn * L, bx = molinete.x + c * L, bz = molinete.z - sn * L; const dx = bp.x - molinete.x, dz = bp.z - molinete.z; if (chocarSeg(ax, az, bx, bz)) { bv.x += dz * molinete.w * 0.8; bv.z -= dx * molinete.w * 0.8; J.sfx.clank(); } chocarSeg(molinete.x - 0.001, molinete.z, molinete.x + 0.001, molinete.z); }
    }
  };
  const adentro = () => {
    fase = 'adentro'; faseT = 0; bv.set(0, 0, 0); bp.x = hoyo.hoyo[0]; bp.z = hoyo.hoyo[1];
    const dif = golpes - hoyo.par, pts = golpes === 1 ? 12 : dif <= -2 ? 10 : dif === -1 ? 8 : dif === 0 ? 6 : dif === 1 ? 4 : dif === 2 ? 2 : 1;
    hoyos[hIdx] = { g: golpes, pts }; total += pts; parTot += hoyo.par; J.sumar(pts); pintarTarjeta();
    const txt = golpes === 1 ? '¡Hoyo en uno!' : NOMBRES[clamp(dif, -3, 2)] || 'Embocada';
    J.sfx.ploc(1.4); J.timeout(() => { J.sfx.tono(330, 0.1, { tipo: 'triangle', vol: 0.12 }); }, 120);
    J.timeout(() => { if (dif <= 0) { J.sfx.fanfarria(); J.confeti(tmp.set(hoyo.hoyo[0], 0.5, hoyo.hoyo[1]), golpes === 1 ? 90 : 50, { vel: 4 }); } else J.sfx.bien(); J.estrellitas(tmp.set(hoyo.hoyo[0], 0.2, hoyo.hoyo[1]), 12); J.onda(tmp.set(hoyo.hoyo[0], Y0 + 0.01, hoyo.hoyo[1]), { color: 0xfff3a8, r: 0.8, suelo: true }); }, 250);
    J.banner(txt, { sub: `+${pts}`, color: dif <= 0 ? '#ffd23c' : '#ffffff', ms: 1600 });
    if (golpes === 1) { J.lento(0.35, 0.8); J.blanco(); }
    J.timeout(() => { pet.yaw = 0; pet.mirarA(null); if (dif <= 0) pet.festejar(1.8, golpes === 1 ? 'estrella' : 'corazon'); else pet.emote('brillos', 1.2); }, 400);
    J.timeout(() => { if (J.terminado) return; if (hIdx < HOYOS.length - 1) empezarHoyo(hIdx + 1); else terminar(); }, 2900);
  };
  const terminar = () => {
    rodSon.set(0); tarjeta.style.opacity = '0'; flecha.visible = false;
    const p = J.puntos, dif = golpesTot - parTot;
    J.terminar(p, { titulo: dif <= -2 ? '¡Campeón del living!' : dif <= 0 ? '¡Muy buen golf!' : dif <= 4 ? '¡Bien jugado!' : '¡A seguir practicando!', sub: `${golpesTot} golpes · par ${parTot}` });
  };

  // ---------------- bucle
  const cam = J.cam;
  // la cámara mira desde atrás de la pelota hacia el hoyo (o el punto de paso); el giro sólo cambia entre tiros
  const fijarRumbo = () => { let [tx, tz] = hoyo.hoyo; if (!libre(bp.x, bp.z, tx, tz) && hoyo.ruta[0]) [tx, tz] = hoyo.ruta[0]; const dx = tx - bp.x, dz = tz - bp.z, d = Math.hypot(dx, dz) || 1; fx = dx / d; fz = dz / d; return d; };
  let rumbo = { fx: 0, fz: -1 };
  const camObjetivo = (outP, outM) => {
    const [hx, hz] = hoyo.hoyo, d = Math.hypot(hx - bp.x, hz - bp.z), atras = clamp(2.3 + d * 0.22, 2.6, 3.4), alto = clamp(1.9 + d * 0.16, 2.1, 2.9), ade = clamp(d * 0.5, 1.0, 2.8);
    rumbo.fx = damp(rumbo.fx, fx, 3, 1 / 60); rumbo.fz = damp(rumbo.fz, fz, 3, 1 / 60);
    outP.set(bp.x - rumbo.fx * atras, alto, bp.z - rumbo.fz * atras); outM.set(bp.x + rumbo.fx * ade, 0, bp.z + rumbo.fz * ade);
  };
  empezarHoyo(0);
  camObjetivo(cam.p, cam.m);
  const update = (dt) => {
    faseT += dt;
    if (fase === 'intro') { if (faseT > 1.5) { fase = 'apuntar'; faseT = 0; J.hud.ayuda(hIdx === 0 ? 'Arrastrá hacia atrás y soltá' : '', hIdx === 0 ? 2200 : 1); } }
    else if (fase === 'apuntar') {
      // tu JBuddy se acomoda detrás de la pelota mirando hacia donde apuntás
      const px = bp.x - dir.x * 0.12 + dir.z * 0.36, pz = bp.z - dir.z * 0.12 - dir.x * 0.36; // al costado izquierdo de la pelota
      const mov = Math.hypot(px - pet.grupo.position.x, pz - pet.grupo.position.z);
      pet.grupo.position.x = damp(pet.grupo.position.x, px, 6, dt); pet.grupo.position.z = damp(pet.grupo.position.z, pz, 6, dt);
      pet.correr(mov > 0.06, 0.8); pet.yaw = Math.atan2(dir.x, dir.z); pet.mirarA(bp);
      if (faseT > 6 && golpes === 0 && potencia === 0) { J.hud.ayuda('Arrastrá hacia atrás desde cualquier lado', 2200); faseT = 3; }
    } else if (fase === 'patea') {
      pet.correr(false);
      if (faseT > 0.24) { const v0 = 0.5 + potTiro * 5.5; bv.set(dir.x * v0, 0, dir.z * v0); fase = 'rueda'; faseT = 0; quieta = 0; J.sfx.golpe(0.3 + potTiro * 0.5); J.sfx.tono(900, 0.05, { tipo: 'square', vol: 0.06 }); J.polvo(tmp.copy(bp).setY(Y0 + 0.02), 3); if (potTiro > 0.85) J.sacudir(0.04, 0.2); }
    } else if (fase === 'rueda') {
      simular(dt); pet.mirarA(bp);
      if (fase === 'rueda') {
        const sp = Math.hypot(bv.x, bv.z); quieta = sp < 0.05 ? quieta + dt : 0;
        if (quieta > 0.25 || faseT > 12) {
          bv.set(0, 0, 0);
          if (golpes >= 6) { hoyos[hIdx] = { g: 7, pts: 1 }; golpesTot += 1; parTot += hoyo.par; J.sumar(1); J.banner('¡Siguiente hoyo!', { sub: '+1', ms: 1400 }); pet.lamentar(1.2); fase = 'adentro'; J.timeout(() => { if (!J.terminado) { if (hIdx < 4) empezarHoyo(hIdx + 1); else terminar(); } }, 1800); }
          else { fase = 'apuntar'; faseT = 0; fijarRumbo(); dir.set(fx, 0, fz); pintarTarjeta(); }
        }
      }
    }
    if (fase === 'adentro') { pelota.scale.setScalar(Math.max(0.001, 1 - faseT * 4)); bp.y = Y0 + R - Math.min(faseT, 0.3) * 0.3; mastil.position.y = Math.min(0.5, faseT * 2); }
    // obstáculos que se mueven
    if (auto) { auto.x += auto.v * dt; if (auto.x > 0.62) { auto.x = 0.62; auto.v = -Math.abs(auto.v); } if (auto.x < -0.62) { auto.x = -0.62; auto.v = Math.abs(auto.v); } auto.g.position.x = auto.x; auto.g.rotation.y = auto.v > 0 ? 0 : Math.PI; auto.g.children[0].position.y = 0.12 + Math.abs(Math.sin(J.t * 18)) * 0.006; }
    if (molinete) { molinete.a += molinete.w * dt; molinete.aspa.rotation.y = molinete.a; }
    if (turbo) texTurbo.offset.y = (texTurbo.offset.y - dt * 1.2) % 1;
    const sp = Math.hypot(bv.x, bv.z); rodSon.set(fase === 'rueda' ? Math.min(0.08, sp * 0.02) : 0, 300 + sp * 150);
  };
  J.post = (dt) => {
    pelota.position.copy(bp); if (fase === 'rueda') { pelota.rotation.x += (bv.z / R) * dt; pelota.rotation.z -= (bv.x / R) * dt; }
    sombraP.position.set(bp.x + 0.015, Y0 + 0.006, bp.z + 0.01); sombraP.visible = pelota.visible && fase !== 'adentro';
    cinta.paso(bp, fase === 'rueda' && Math.hypot(bv.x, bv.z) > 1.5);
    // flecha y puntitos de puntería
    const ap = fase === 'apuntar' && potencia > 0;
    flecha.visible = ap; puntitos.count = ap ? 10 : 0;
    if (ap) {
      const L = 0.25 + potencia * 0.95; flecha.position.set(bp.x + dir.x * 0.1, Y0 + 0.013, bp.z + dir.z * 0.1); flecha.rotation.y = Math.atan2(-dir.x, -dir.z); flecha.scale.set(1 + potencia * 0.6, 1, L);
      flecha.material.color.setHSL(0.33 - potencia * 0.33, 0.85, 0.55);
      const dO = puntitos.userData.d || (puntitos.userData.d = new THREE.Object3D());
      for (let i = 0; i < 10; i++) { const s = 0.2 + L + i * 0.16 * (0.5 + potencia); dO.position.set(bp.x + dir.x * s, Y0 + 0.012, bp.z + dir.z * s); dO.scale.setScalar(1 - i * 0.07); dO.updateMatrix(); puntitos.setMatrixAt(i, dO.matrix); }
      puntitos.instanceMatrix.needsUpdate = true;
    }
    halo.material.opacity = fase === 'apuntar' ? 0.25 + Math.sin(J.t * 4) * 0.12 : 0;
    // cámara: vuelo sobre el hoyo al empezar, después encuadra pelota y hoyo; sigue la pelota cuando rueda
    camObjetivo(tmp, tmp2);
    if (fase === 'intro') {
      const k = Math.min(1, faseT / 1.5), e = k * k * (3 - 2 * k), [hx, hz] = hoyo.hoyo;
      cam.p.set(lerp(hx, tmp.x, e), lerp(1.3, tmp.y, e), lerp(hz + 1.7, tmp.z, e)); cam.m.set(lerp(hx, tmp2.x, e), lerp(0.2, tmp2.y, e), lerp(hz, tmp2.z, e));
    } else {
      const kp = fase === 'rueda' ? 1.8 : 2.5, km = fase === 'rueda' ? 2.4 : 3;
      cam.p.x = damp(cam.p.x, tmp.x, kp, dt); cam.p.y = damp(cam.p.y, tmp.y, kp, dt); cam.p.z = damp(cam.p.z, tmp.z, kp, dt);
      cam.m.x = damp(cam.m.x, tmp2.x, km, dt); cam.m.y = damp(cam.m.y, tmp2.y, km, dt); cam.m.z = damp(cam.m.z, tmp2.z, km, dt);
    }
  };
  return J.arrancar(update, { alEmpezar: () => { fase = 'intro'; faseT = 0; } });
}
