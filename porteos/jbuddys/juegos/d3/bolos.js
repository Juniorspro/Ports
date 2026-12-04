// Bolos de juguete: en el cuarto de juegos, tu JBuddy patea la bola por la pista. Arrastrá de costado para acomodarte y deslizá
// hacia arriba para patear (si el gesto se curva, la bola hace efecto). 5 rondas de 2 tiros; desde la 3.ª aparecen juguetes que se
// cruzan en la pista. Pleno = 20, semipleno = 15.
import { crearBase, THREE, V3, clamp, rnd, damp } from './base.js';
import { crearEscena } from './escena.js';

const ANCHO = 0.66, PIN_H = 0.4, PIN_R = 0.068, BOLA_R = 0.13, Z_PINES = -5.0, Z_TIRO = 4.0, RONDAS = 5, PISO = -0.12;
const Z_FIN = -6.2, Z_LINEA = 3.6;

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'bolos', titulo: 'Bolos de juguete', gesto: 'arriba', chips: ['5 rondas', '2 tiros'],
    ayuda: 'Arrastrá de costado para acomodarte y deslizá hacia arriba para patear. Si curvás el gesto, la bola hace efecto.',
    fov: 50, plataFn: (p) => Math.round(p * 0.5), metas: [30, 55, 80], exposicion: 1.05,
  });
  const { scene } = J;
  const E = crearEscena(J);
  J.bannerY = '24%';
  J.dirFinal = V3(0.35, 0, 1); // primer plano final: de frente, con la pista y los bolos atrás

  // ---------------- cuarto de juegos de noche, con luz cálida
  scene.background = new THREE.Color(0x3a2c66);
  J.niebla(0x4e3d80, 15, 32);
  J.hemi.color.set(0xfff0dc); J.hemi.groundColor.set(0x7a5aa8); J.hemi.intensity = 1.05;
  J.sol.color.set(0xffe0b8); J.sol.intensity = 2.3;
  J.sombra(0, 0, -1.2, 6.8, 30, [2.5, 9, 4]);
  const texPiso = J.canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c98d5c' : '#d29866'; g.fillRect(0, (i * h) / 8, w, h / 8); g.fillStyle = 'rgba(90,50,20,.25)'; g.fillRect(0, (i * h) / 8, w, 2); for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(120,70,30,${rnd(0.04, 0.1)})`; g.fillRect(Math.random() * w, (i * h) / 8 + rnd(4, h / 8 - 4), rnd(20, 80), 1.5); } } }, { rep: [6, 8] });
  E.suelo({ w: 30, d: 40, tex: texPiso, rough: 0.7, y: PISO });
  const texAlf = J.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8fd0ff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 10; for (let r = 30; r < 180; r += 34) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); } });
  const gAlf = new THREE.CylinderGeometry(1.2, 1.2, 0.02, 40), mAlf = J.mat(0xffffff, 0.95, 0, { map: texAlf });
  [[-2.6, 1.6], [2.7, -1.4]].forEach(([x, z]) => J.malla(gAlf, mAlf, x, PISO + 0.01, z, { cast: false }));

  // ---------------- la pista: tablas claras con flechitas, canaletas de media caña, barandas y zona de tiro
  const texPista = J.canvasTex(256, 1024, (g, w, h) => {
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#f4d6a6' : '#efcd98'; g.fillRect((i * w) / 12, 0, w / 12 + 1, h); g.fillStyle = 'rgba(150,100,40,.18)'; g.fillRect((i * w) / 12, 0, 1.5, h); }
    for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(160,100,40,${rnd(0.03, 0.08)})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, rnd(10, 40)); }
    g.fillStyle = '#ff6b9a'; for (let i = 0; i < 5; i++) { const x = w * (0.18 + i * 0.16), y = h * 0.66 + Math.abs(i - 2) * 26; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 11, y + 6); g.lineTo(x - 11, y + 6); g.closePath(); g.fill(); }
    g.fillStyle = '#5fd0ff'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(w * (0.12 + i * 0.127), h * 0.86, 6, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, h * 0.06, w, 4);
  });
  const L = Z_LINEA - Z_FIN, zc = (Z_LINEA + Z_FIN) / 2;
  J.malla(E.caja(ANCHO * 2, -PISO, L, 0.015), J.mat(0xffffff, 0.32, 0, { map: texPista, envMapIntensity: 0.9 }), 0, PISO / 2, zc, { cast: false });
  const texZona = J.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e9c08c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#e3b780' : '#e9c08c'; g.fillRect((i * w) / 10, 0, w / 10, h); } g.fillStyle = '#ff6b9a'; g.fillRect(0, 0, w, 10); g.fillStyle = '#fff4dc'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(w * (0.18 + i * 0.16), h * 0.35, 7, 0, 7); g.fill(); } });
  J.malla(E.caja(2.3, -PISO, 2.2, 0.04), J.mat(0xffffff, 0.4, 0, { map: texZona }), 0, PISO / 2, Z_LINEA + 1.1, { cast: false });
  const gCanal = new THREE.CylinderGeometry(0.1, 0.1, L, 14, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2);
  const mCanal = J.mat(0xb7a4ea, 0.45, 0, { side: THREE.DoubleSide }), mBaranda = J.mat(0xff8fb8, 0.42), mCostado = J.mat(0x5b4a9a, 0.7);
  [-1, 1].forEach((s) => {
    J.malla(gCanal, mCanal, s * (ANCHO + 0.1), 0, zc, { cast: false });
    J.malla(E.caja(0.2, 0.2, L, 0.06), mBaranda, s * (ANCHO + 0.3), PISO + 0.1, zc);
    J.malla(E.caja(0.24, 0.05, L + 0.02, 0.02), mCostado, s * (ANCHO + 0.1), PISO + 0.02, zc, { cast: false });
  });
  // foso y telón del fondo
  J.malla(E.caja(2.1, 0.06, 0.6, 0.02), J.mat(0x2a2050, 0.9), 0, PISO + 0.03, Z_FIN - 0.3, { cast: false });
  const texTelon = J.canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#3b2c78'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.12)'; g.fillRect((i * w) / 16, 0, w / 16, h); } g.fillStyle = '#ffd23c'; for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (w / 9), y = h * 0.5 + (i % 2 ? 18 : -18); g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, rr = k % 2 ? 4 : 9; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } });
  J.malla(E.caja(2.4, 1.0, 0.3, 0.08), J.mat(0xffffff, 0.8, 0, { map: texTelon }), 0, PISO + 0.5, Z_FIN - 0.75);
  E.cartel('BOLOS', 0, 1.55, Z_FIN - 0.62, 0, { w: 1.9, h: 0.58, fondo: '#2a1f4a', color: '#ffd23c', borde: '#ff6b9a', poste: false });
  [-0.62, 0.62].forEach((x) => J.malla(E.caja(0.08, 0.7, 0.08, 0.03), J.mat(0xff6b9a, 0.5), x, 0.95, Z_FIN - 0.66));
  const focos = []; for (let i = 0; i < 8; i++) { const x = -1.02 + (i * 2.04) / 7; focos.push([x, 1.9], [x, 1.2]); } focos.push([-1.04, 1.55], [1.04, 1.55]);
  const imFocos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), focos.length); const d0 = new THREE.Object3D();
  const cc = new THREE.Color();
  focos.forEach(([x, y], i) => { d0.position.set(x, y, Z_FIN - 0.55); d0.updateMatrix(); imFocos.setMatrixAt(i, d0.matrix); imFocos.setColorAt(i, cc.setHex(0xffe9a8)); }); scene.add(imFocos);
  E.glow(0, 1.55, Z_FIN - 0.4, 0xffc86b, 3.4, 0.22);
  // pared del fondo: papel tapiz, ventanas con luna, guirnalda, banderines y globos
  const texPared = J.canvasTex(512, 256, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#8b79d0' : '#7d6bc4'; g.fillRect((i * w) / 16, 0, w / 16, h); } g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 3, 0, 7); g.fill(); } }, { rep: [3, 1] });
  J.malla(new THREE.PlaneGeometry(18, 6), J.mat(0xffffff, 0.9, 0, { map: texPared }), 0, 2.8, -7.4, { cast: false });
  J.malla(E.caja(18, 0.3, 0.12, 0.04), J.mat(0xfff3e3, 0.7), 0, PISO + 0.15, -7.34, { cast: false });
  const texVentana = J.canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d2a6e'); gr.addColorStop(1, '#5a4fb0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.globalAlpha = rnd(0.4, 1); g.fillRect(Math.random() * w, Math.random() * h * 0.8, 2, 2); } g.globalAlpha = 1; g.fillStyle = '#fff6cf'; g.beginPath(); g.arc(w * 0.7, h * 0.3, 30, 0, 7); g.fill(); g.fillStyle = '#25337a'; g.beginPath(); g.arc(w * 0.7 + 14, h * 0.3 - 8, 26, 0, 7); g.fill(); });
  const mMarco = J.mat(0xfff3e3, 0.6), mVidrio = new THREE.MeshBasicMaterial({ map: texVentana, toneMapped: false });
  [[-3.4, 2.7], [3.4, 2.7]].forEach(([x, y]) => { J.malla(E.caja(1.7, 1.7, 0.12, 0.08), mMarco, x, y, -7.33); J.malla(new THREE.PlaneGeometry(1.4, 1.4), mVidrio, x, y, -7.26, { cast: false }); J.malla(E.caja(0.08, 1.4, 0.06, 0.02), mMarco, x, y, -7.24); J.malla(E.caja(1.4, 0.08, 0.06, 0.02), mMarco, x, y, -7.24); });
  E.guirnalda([-5, 3.7, -7.1], [5, 3.7, -7.1], 26, undefined, 0.7);
  E.banderines([-4.6, 3.1, -6.9], [4.6, 3.1, -6.9], 16, undefined, 0.5);
  E.globos([{ x: -1.9, y: 2.3, z: -6.9, s: 0.5 }, { x: -1.45, y: 2.75, z: -7.0, s: 0.45 }, { x: 1.9, y: 2.35, z: -6.9, s: 0.5 }, { x: 2.35, y: 2.8, z: -7.0, s: 0.45 }]);
  // juguetes a los costados: bloques con letras, torre de aros, osito, cohete y pelotas
  const letras = ['J', 'B', 'U', 'D', 'Y', 'S'], colB = ['#ff6b9a', '#5fd0ff', '#ffd23c', '#3ccf5b', '#a98bff', '#ff9b4a'];
  const gBloque = E.caja(0.34, 0.34, 0.34, 0.05);
  letras.forEach((l, i) => {
    const tx = J.canvasTex(128, 128, (g, w) => { g.fillStyle = '#fff8ee'; g.fillRect(0, 0, w, w); g.fillStyle = colB[i]; g.beginPath(); g.roundRect(12, 12, w - 24, w - 24, 18); g.fill(); g.fillStyle = '#fff'; g.font = "84px 'Lilita One', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l, w / 2, w / 2 + 6); });
    const lado = i < 3 ? -1 : 1, k = i % 3, p = [[1.5, 0.17, -2.6], [1.68, 0.17, -2.15], [1.58, 0.51, -2.4]][k];
    J.malla(gBloque, J.mat(0xffffff, 0.6, 0, { map: tx }), lado * p[0], PISO + p[1], p[2] + (lado > 0 ? 1.1 : 0)).rotation.y = rnd(-0.4, 0.4) + (k === 2 ? 0.3 : 0);
  });
  const torre = new THREE.Group(); torre.position.set(1.45, PISO, 0.9); scene.add(torre);
  J.malla(new THREE.CylinderGeometry(0.2, 0.24, 0.06, 20), J.mat(0xc98d5c, 0.7), 0, 0.03, 0, { padre: torre });
  J.malla(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), J.mat(0xc98d5c, 0.7), 0, 0.33, 0, { padre: torre });
  [0xff6b9a, 0xff9b4a, 0xffd23c, 0x3ccf5b, 0x5fd0ff].forEach((c, i) => J.malla(new THREE.TorusGeometry(0.17 - i * 0.022, 0.055, 10, 20).rotateX(Math.PI / 2), J.mat(c, 0.4), 0, 0.1 + i * 0.1, 0, { padre: torre }));
  J.malla(new THREE.SphereGeometry(0.06, 12, 8), J.mat(0xff6b9a, 0.4), 0, 0.66, 0, { padre: torre });
  const oso = new THREE.Group(); oso.position.set(-1.55, PISO, 0.3); oso.rotation.y = 0.6; scene.add(oso);
  const mOso = J.mat(0xc8874f, 0.95), mHoc = J.mat(0xf2d2a8, 0.9), mOjo = J.mat(0x2a1a10, 0.3);
  const gE = new THREE.SphereGeometry(1, 16, 12);
  const bolita = (m, x, y, z, sx, sy = sx, sz = sx) => J.malla(gE, m, x, y, z, { padre: oso }).scale.set(sx, sy, sz);
  bolita(mOso, 0, 0.27, 0, 0.26, 0.27, 0.23); bolita(mOso, 0, 0.66, 0.02, 0.21);
  [-1, 1].forEach((s) => { bolita(mOso, s * 0.15, 0.84, 0, 0.08); bolita(mHoc, s * 0.15, 0.85, 0.04, 0.045); bolita(mOso, s * 0.2, 0.08, 0.12, 0.09, 0.072, 0.117); bolita(mOso, s * 0.25, 0.36, 0.08, 0.075); bolita(mOjo, s * 0.07, 0.7, 0.19, 0.022); });
  bolita(mHoc, 0, 0.62, 0.17, 0.08, 0.064, 0.056); bolita(mOjo, 0, 0.64, 0.23, 0.025); bolita(mHoc, 0, 0.3, 0.17, 0.13, 0.13, 0.065);
  const cohete = new THREE.Group(); cohete.position.set(1.7, PISO, -4.4); scene.add(cohete);
  J.malla(new THREE.LatheGeometry([[0.001, 0.95], [0.08, 0.86], [0.14, 0.68], [0.15, 0.3], [0.12, 0.14], [0.001, 0.14]].map(([a, b]) => new THREE.Vector2(a, b)), 16), J.mat(0xffffff, 0.4), 0, 0, 0, { padre: cohete });
  J.malla(gE, J.mat(0x5fd0ff, 0.2), 0, 0.6, 0.13, { padre: cohete }).scale.set(0.06, 0.06, 0.03);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; J.malla(E.caja(0.02, 0.24, 0.14, 0.01), J.mat(0xff6b9a, 0.4), Math.cos(a) * 0.15, 0.2, Math.sin(a) * 0.15, { padre: cohete }).rotation.y = -a; }
  J.malla(new THREE.ConeGeometry(0.05, 0.12, 10), J.mat(0xff6b9a, 0.4), 0, 0.99, 0, { padre: cohete });
  [[-1.35, 0.12, -1.0, 0xffd23c], [1.8, 0.1, 2.6, 0x3ccf5b], [-1.95, 0.12, 3.1, 0xa98bff]].forEach(([x, r, z, c]) => J.malla(gE, J.mat(c, 0.35), x, PISO + r, z).scale.setScalar(r));
  J.sombrasFijas([{ x: 1.45, z: 0.9, r: 0.32 }, { x: -1.55, z: 0.3, r: 0.38 }, { x: 1.7, z: -4.4, r: 0.25 }, { x: -1.35, z: -1.0, r: 0.18 }, { x: 1.8, z: 2.6, r: 0.15 }, { x: -1.95, z: 3.1, r: 0.18 }].map((o) => ({ ...o, y: PISO })), 0.45);
  J.ambiente({ n: 30, centro: [0, 1.6, -3], caja: [6, 2.5, 8], color: 0xfff2b0, tam: 0.06, caida: -0.03, deriva: 0.25, brillo: true, opacidad: 0.6 });

  // ---------------- bolos (1 malla instanciada) y su física 2,5D
  const perfil = [[0.001, 0], [0.04, 0.005], [0.058, 0.05], [0.068, 0.13], [0.058, 0.21], [0.03, 0.27], [0.028, 0.3], [0.042, 0.35], [0.03, 0.39], [0.001, PIN_H]].map(([a, b]) => new THREE.Vector2(a, b));
  const gPin = new THREE.LatheGeometry(perfil, 14); const nP = gPin.attributes.position.count, cP = new Float32Array(nP * 3);
  for (let i = 0; i < nP; i++) { const y = gPin.attributes.position.getY(i); cc.setHex((y > 0.255 && y < 0.285) || (y > 0.225 && y < 0.24) ? 0xff4f7b : 0xffffff); cP.set([cc.r, cc.g, cc.b], i * 3); }
  gPin.setAttribute('color', new THREE.BufferAttribute(cP, 3));
  const imPin = new THREE.InstancedMesh(gPin, J.mat(0xffffff, 0.28, 0, { vertexColors: true, envMapIntensity: 1 }), 10); imPin.castShadow = true; imPin.frustumCulled = false; imPin.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(imPin);
  const sombrasPin = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: J.sombraTex(), transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }), 10);
  sombrasPin.frustumCulled = false; sombrasPin.renderOrder = 1; sombrasPin.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(sombrasPin);
  const SPOT = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) SPOT.push([(i - r / 2) * 0.24, Z_PINES - r * 0.21]);
  const pines = SPOT.map(([x, z]) => ({ x, z, vx: 0, vz: 0, th: 0, w: 0, phi: 0, psi: rnd(0, 6), y: 0, vy: 0, cae: false, fuera: false, esc: 0.001, aire: false, saliendo: false, sonoPiso: false }));
  const qq = new THREE.Quaternion(), qy = new THREE.Quaternion(), ax = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), mm = new THREE.Matrix4(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  const ponerPines = () => {
    pines.forEach((p, i) => {
      ax.set(Math.sin(p.phi), 0, -Math.cos(p.phi)); qq.setFromAxisAngle(ax, p.th); qy.setFromAxisAngle(up, p.psi); qq.multiply(qy);
      pv.set(p.x, p.y + Math.sin(p.th) * PIN_R, p.z); sv.setScalar(p.esc); mm.compose(pv, qq, sv); imPin.setMatrixAt(i, mm);
      const lx = Math.sin(p.th) * PIN_H * 0.45, alt = Math.max(0, p.y);
      pv.set(p.x + Math.cos(p.phi) * lx, p.y < -0.05 ? p.y + 0.012 : 0.006, p.z + Math.sin(p.phi) * lx); qy.setFromAxisAngle(up, -p.phi);
      sv.set((0.2 + lx * 1.6) * p.esc / (1 + alt), 1, 0.2 * p.esc / (1 + alt)); mm.compose(pv, qy, sv); sombrasPin.setMatrixAt(i, mm);
    });
    imPin.instanceMatrix.needsUpdate = true; sombrasPin.instanceMatrix.needsUpdate = true;
  };
  const tumbar = (p, dir, vel) => { if (p.cae || p.saliendo) return; p.cae = true; p.phi = dir; p.w = Math.max(p.w, clamp(vel * 4.5, 2.2, 9)); if (vel > 2.5 && !p.aire) { p.aire = true; p.vy = Math.min(1.6, vel * 0.18); } J.sfx.madera(Math.min(1, 0.3 + vel / 4)); };
  const fisicaPines = (h) => {
    for (const p of pines) {
      if (p.saliendo || p.esc < 0.5) continue;
      if (p.cae && p.th < Math.PI / 2) {
        p.w += 38 * Math.sin(Math.max(p.th, 0.05)) * h; p.th += p.w * h;
        if (p.th >= Math.PI / 2) { p.th = Math.PI / 2; p.w = 0; if (!p.sonoPiso) { p.sonoPiso = true; J.sfx.madera(0.5); } }
        // la cabeza del bolo que cae barre a los vecinos
        if (p.th > 0.35 && !p.fuera) {
          const hx = p.x + Math.cos(p.phi) * PIN_H * 0.85 * Math.sin(p.th), hz = p.z + Math.sin(p.phi) * PIN_H * 0.85 * Math.sin(p.th);
          for (const o of pines) if (o !== p && !o.cae && !o.fuera && o.esc > 0.5 && Math.hypot(o.x - hx, o.z - hz) < PIN_R * 1.7) tumbar(o, p.phi + rnd(-0.6, 0.6), Math.max(1.4, p.w * 0.3));
        }
      } else if (p.cae) p.psi += (p.vx - p.vz) * h * 3;
      p.x += p.vx * h; p.z += p.vz * h; const f = Math.exp(-(p.cae ? 2.6 : 7) * h); p.vx *= f; p.vz *= f;
      if (!p.fuera && (Math.abs(p.x) > ANCHO + 0.02 || p.z < Z_FIN)) { p.fuera = true; if (!p.cae) tumbar(p, Math.atan2(p.vz, p.vx), 2); }
      if (p.fuera) {
        if (p.z > Z_FIN) { p.x = clamp(p.x, -(ANCHO + 0.1), ANCHO + 0.1); if (Math.abs(p.x) > ANCHO + 0.08) p.vx = 0; }
        if (p.z < Z_FIN - 0.55) { p.z = Z_FIN - 0.55; p.vz = 0; }
      }
    }
    // bolo contra bolo (círculos en la base)
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) {
      const a = pines[i], b = pines[j]; if (a.fuera || b.fuera || a.saliendo || b.saliendo || a.esc < 0.5 || b.esc < 0.5) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = PIN_R * 1.9;
      if (d < m && d > 1e-5) {
        const nx = dx / d, nz = dz / d, ov = (m - d) / 2; a.x -= nx * ov; a.z -= nz * ov; b.x += nx * ov; b.z += nz * ov;
        const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rv < 0) { const jj = -rv * 0.9; a.vx -= nx * jj; a.vz -= nz * jj; b.vx += nx * jj; b.vz += nz * jj; }
        const va = Math.hypot(a.vx, a.vz), vb = Math.hypot(b.vx, b.vz);
        if (va > 0.35) tumbar(a, Math.atan2(a.vz, a.vx), va); if (vb > 0.35) tumbar(b, Math.atan2(b.vz, b.vx), vb);
      }
    }
  };

  // ---------------- bola con estrellitas, flecha de guía y estela
  const texBola = J.canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#5f7dff'); gr.addColorStop(0.5, '#a98bff'); gr.addColorStop(1, '#5f7dff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23c'; for (let i = 0; i < 9; i++) { const x = (i * w) / 9 + 14, y = h * (0.3 + (i % 2) * 0.4), r = 11; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); } });
  const bola = { p: V3(0, BOLA_R, Z_TIRO), v: V3(), m: J.malla(new THREE.SphereGeometry(BOLA_R, 28, 18), J.mat(0xffffff, 0.18, 0, { map: texBola, envMapIntensity: 1.2 }), 0, BOLA_R, Z_TIRO), efecto: 0, canal: false, rodando: false, golpeoPin: false };
  const sombraBola = J.sombraBlob(0.17, 0.5);
  const cinta = J.cinta({ n: 14, ancho: 0.1, color: 0xc4b0ff, opacidad: 0.5 });
  const rodar = J.sfx.bucle({ freq: 220 });
  const texGuia = J.canvasTex(64, 256, (g, w) => { g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const y = 18 + i * 50; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w - 8, y + 26); g.lineTo(w - 20, y + 32); g.lineTo(w / 2, y + 16); g.lineTo(20, y + 32); g.lineTo(8, y + 26); g.closePath(); g.fill(); } }, { rep: [1, 1] });
  const guia = J.malla(new THREE.PlaneGeometry(0.22, 1.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: texGuia, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }), 0, 0.012, Z_TIRO - 1.1, { cast: false, recv: false });

  // ---------------- juguetes que se cruzan (rondas 3 a 5)
  const pato = new THREE.Group(); pato.visible = false; scene.add(pato);
  const cuerpoPato = new THREE.Group(); pato.add(cuerpoPato);
  const mPato = J.mat(0xffd23c, 0.4);
  J.malla(gE, mPato, 0, 0.2, 0, { padre: cuerpoPato }).scale.set(0.2, 0.145, 0.16);
  J.malla(gE, mPato, 0.13, 0.36, 0, { padre: cuerpoPato }).scale.setScalar(0.1);
  J.malla(gE, mPato, -0.17, 0.27, 0, { padre: cuerpoPato }).scale.set(0.07, 0.05, 0.06);
  J.malla(new THREE.ConeGeometry(0.035, 0.09, 8).rotateZ(-Math.PI / 2), J.mat(0xff8a2a, 0.4), 0.25, 0.35, 0, { padre: cuerpoPato });
  [-1, 1].forEach((s) => { J.malla(gE, mOjo, 0.19, 0.4, s * 0.06, { padre: cuerpoPato }).scale.setScalar(0.018); J.malla(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12).rotateX(Math.PI / 2), J.mat(0xff6b9a, 0.5), 0, 0.05, s * 0.12, { padre: cuerpoPato }); });
  const llave = J.malla(E.caja(0.02, 0.1, 0.06, 0.01), J.mat(0xc0c8e0, 0.3, 0.6), -0.05, 0.38, 0, { padre: cuerpoPato });
  J.sombraBlob(0.24, 0.45, pato);
  const trompos = [0, 1].map((i) => { const g = new THREE.Group(); g.visible = false; scene.add(g);
    J.malla(new THREE.LatheGeometry([[0.001, 0], [0.06, 0.05], [0.13, 0.13], [0.12, 0.18], [0.03, 0.2], [0.02, 0.28], [0.001, 0.28]].map(([a, b]) => new THREE.Vector2(a, b)), 16), J.mat(i ? 0x5fd0ff : 0xff6b9a, 0.35), 0, 0, 0, { padre: g });
    J.malla(new THREE.TorusGeometry(0.125, 0.012, 6, 20).rotateX(Math.PI / 2), J.mat(0xffffff, 0.4), 0, 0.15, 0, { padre: g }); J.sombraBlob(0.16, 0.4, g); return g; });
  const OBS = [{ o: pato, r: 0.2, s: 'pato' }, { o: trompos[0], r: 0.14, s: 'trompo' }, { o: trompos[1], r: 0.14, s: 'trompo' }];

  // ---------------- tu JBuddy
  const pet = await J.cargarMascota({ alto: 1.0 });
  pet.grupo.position.set(0.3, 0, Z_TIRO + 0.3); pet.grupo.rotation.y = Math.PI; pet.yaw = Math.PI;
  const mirarPines = V3(0, 0.3, Z_PINES - 0.3);

  // ---------------- estado y HUD
  let ronda = 1, tiro = 1, fase = 'espera', faseT = 0, plenos = 0, semis = 0, rachaPlenos = 0, bolaX = 0, lentoUsado = false, caidosAntes = 0, lado = 1;
  let tiroVel = 0, tiroAng = 0;
  const tirado = (p) => p.fuera || p.th > 0.6;
  const caidos = () => pines.reduce((n, p) => n + (tirado(p) ? 1 : 0), 0);
  const hp = document.createElement('div'); hp.style.cssText = 'position:absolute;left:12px;top:64px;display:flex;flex-direction:column-reverse;align-items:center;gap:3px;padding:7px 9px;border-radius:14px;background:rgba(255,255,255,.9);box-shadow:0 3px 0 rgba(8,28,92,.22);transition:opacity .3s';
  J.root.appendChild(hp);
  const pintarHud = () => {
    hp.innerHTML = [[0], [1, 2], [3, 4, 5], [6, 7, 8, 9]].map((f) => `<div style="display:flex;gap:4px">${f.map((i) => `<i style="display:block;width:10px;height:10px;border-radius:50%;background:${tirado(pines[i]) ? '#cfd8ee' : '#ff4f7b'};box-shadow:inset 0 -2px 0 rgba(0,0,0,.15)"></i>`).join('')}</div>`).join('');
    J.hud.ronda(`Ronda ${ronda} de ${RONDAS} · Tiro ${tiro}`);
  };
  const armarPines = () => pines.forEach((p, i) => Object.assign(p, { x: SPOT[i][0], z: SPOT[i][1], vx: 0, vz: 0, th: 0, w: 0, phi: 0, cae: false, fuera: false, sonoPiso: false, y: 1.3 + i * 0.07, vy: 0, esc: 1, psi: rnd(0, 6), aire: true, saliendo: false }));
  const sacar = (todos) => pines.forEach((p) => { if (todos || tirado(p)) p.saliendo = true; });
  const prepararTiro = () => {
    fase = 'apuntar'; faseT = 0; lentoUsado = false; bola.golpeoPin = false; bola.canal = false; bola.rodando = false; bola.efecto = 0;
    bola.p.set(bolaX, BOLA_R, Z_TIRO); bola.v.set(0, 0, 0); bola.m.visible = true; cinta.reset(bola.p);
    pet.yaw = Math.PI; pet.mirarA(mirarPines);
    pato.visible = ronda === 3 || ronda === 5; trompos.forEach((t) => { t.visible = ronda >= 4; });
    pintarHud(); caidosAntes = caidos();
  };

  // ---------------- entrada: arrastre lateral para acomodarse, deslizar hacia arriba para patear
  let gesto = null;
  J.input({
    down() { if (fase !== 'apuntar') return; gesto = { modo: 'nada', x0: bolaX }; },
    move(ev) {
      if (!gesto || fase !== 'apuntar') return;
      if (gesto.modo === 'nada') gesto.modo = ev.dy < -26 ? 'tiro' : Math.abs(ev.dx) > 14 ? 'mover' : 'nada';
      if (gesto.modo === 'mover') { bolaX = clamp(gesto.x0 + ev.dx * 0.004, -ANCHO + BOLA_R + 0.04, ANCHO - BOLA_R - 0.04); if (ev.dy < -60) gesto.modo = 'tiro'; }
    },
    up(ev) {
      const g = gesto; gesto = null;
      if (!g || fase !== 'apuntar') return;
      if (ev.dy > -50 || ev.vy > -250) { if (g.modo === 'nada') J.hud.ayuda('Deslizá hacia arriba, rápido, para patear', 1600); return; }
      const angF = Math.atan2(ev.vx, -ev.vy), angT = Math.atan2(g.modo === 'mover' ? ev.vx * 0.1 : ev.dx, -ev.dy);
      tiroVel = clamp((-ev.vy / 1000) * 5.2, 3.8, 9.5); tiroAng = clamp(angT * 0.13, -0.11, 0.11);
      const ef = clamp((angF - angT) * 2, -1, 1); bola.efecto = Math.abs(ef) < 0.15 ? 0 : ef;
      fase = 'patea'; faseT = 0; pet.patear(1.3); guia.visible = false;
    },
  });
  J.dbg = { estado: () => ({ ronda, tiro, plenos, semis, puntos: J.puntos, fase }), listo: () => fase === 'apuntar' && faseT > 0.5, bola: () => J.alPantalla(bola.p), bolaZ: () => bola.p.z };

  // ---------------- simulación (subpasos)
  const tmp = V3();
  const simular = (dt) => {
    const sub = 4, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      if (bola.rodando) {
        if (!bola.canal) bola.v.x += bola.efecto * 1.1 * h * (bola.p.z < 1.5 ? 1 : 0.3);
        bola.p.x += bola.v.x * h; bola.p.z += bola.v.z * h; bola.v.multiplyScalar(Math.exp(-0.05 * h));
        if (!bola.canal && Math.abs(bola.p.x) > ANCHO - 0.03 && bola.p.z < Z_LINEA) { bola.canal = true; bola.v.x = 0; J.sfx.golpe(0.4); J.flota(tmp.copy(bola.p).setY(0.5), '¡Canaleta!', { size: 22, color: '#cfe0ff' }); pet.sorpresa(); }
        if (bola.canal) { const cx = Math.sign(bola.p.x) * (ANCHO + 0.1); bola.p.x = damp(bola.p.x, cx, 22, h); bola.p.y = damp(bola.p.y, 0.085, 22, h); }
        else for (const p of pines) {
          if (p.fuera || p.saliendo || p.esc < 0.5) continue;
          const dx = p.x - bola.p.x, dz = p.z - bola.p.z, d = Math.hypot(dx, dz), m = BOLA_R + PIN_R;
          if (d < m && d > 1e-5) {
            const nx = dx / d, nz = dz / d; p.x += nx * (m - d); p.z += nz * (m - d);
            const rv = (bola.v.x - p.vx) * nx + (bola.v.z - p.vz) * nz;
            if (rv > 0) { const jj = rv * 1.5; p.vx += nx * jj; p.vz += nz * jj; bola.v.x -= nx * rv * 0.22; bola.v.z -= nz * rv * 0.22; tumbar(p, Math.atan2(p.vz, p.vx), Math.hypot(p.vx, p.vz)); if (!bola.golpeoPin) { bola.golpeoPin = true; J.sacudir(0.07, 0.3); J.sfx.golpe(0.9); J.chispas(tmp.set(p.x, 0.2, p.z), 12, { colores: [0xffe08a, 0xffffff] }); } }
          }
        }
        for (const o of OBS) {
          if (!o.o.visible || bola.canal) continue;
          const dx = bola.p.x - o.o.position.x, dz = bola.p.z - o.o.position.z, d = Math.hypot(dx, dz), m = BOLA_R + o.r;
          if (d < m && d > 1e-5) {
            const nx = dx / d, nz = dz / d, v = bola.v.length(); bola.p.x = o.o.position.x + nx * m; bola.p.z = o.o.position.z + nz * m;
            bola.v.x += nx * v * 0.55; bola.v.z = -Math.abs(bola.v.z) * 0.8; o.o.userData.golpe = 1;
            if (o.s === 'pato') { J.sfx.tono(700, 0.18, { hasta: 380, tipo: 'square', vol: 0.06 }); J.flota(tmp.set(o.o.position.x, 0.75, o.o.position.z), '¡Cuac!', { size: 22 }); } else J.sfx.clank();
            J.estrellitas(tmp.set(bola.p.x, 0.3, bola.p.z), 6);
          }
        }
        if (bola.p.z < Z_FIN - 0.1) { bola.rodando = false; bola.m.visible = false; J.sfx.golpe(0.35); }
      }
      fisicaPines(h);
    }
  };

  // ---------------- turnos
  const evaluar = () => {
    const c = caidos(), nuevos = c - caidosAntes;
    let pts = nuevos, txt, sub = '';
    if (tiro === 1 && c === 10) { pts += 10; plenos++; rachaPlenos++; txt = rachaPlenos >= 2 ? `¡Pleno x${rachaPlenos}!` : '¡Pleno!'; sub = `+${pts}`; J.sfx.fanfarria(); J.sfx.aplausos(1.2); J.confeti(tmp.set(0, 0.9, Z_PINES - 0.3), 70, { vel: 4 }); J.blanco(); }
    else if (tiro === 2 && c === 10) { pts += 5; semis++; rachaPlenos = 0; txt = '¡Semipleno!'; sub = `+${pts}`; J.sfx.bien(); J.confeti(tmp.set(0, 0.9, Z_PINES - 0.3), 40, { vel: 3.5 }); }
    else { if (tiro === 1) rachaPlenos = 0; txt = nuevos === 0 ? (bola.canal ? '¡A la canaleta!' : '¡Ninguno!') : nuevos === 1 ? '1 bolo' : `${nuevos} bolos`; sub = nuevos > 0 ? `+${pts}` : ''; if (nuevos >= 7) J.sfx.bien(); else if (nuevos === 0) J.sfx.mal(); }
    J.sumar(pts); pintarHud();
    J.banner(txt, { sub, color: c === 10 ? '#ffd23c' : '#fff' });
    J.hud.combo(rachaPlenos, 'Plenos');
    const bueno = c === 10 || nuevos >= 6;
    fase = 'vuelve'; faseT = 0;
    J.timeout(() => { pet.yaw = 0; pet.mirarA(null); }, 900);
    J.timeout(() => { if (bueno) pet.festejar(1.8, c === 10 ? 'estrella' : 'corazon'); else if (nuevos <= 2) pet.lamentar(1.6); else pet.emote('brillos', 1.2); }, 1150);
    const sigue = tiro === 1 && c < 10;
    J.timeout(() => {
      if (J.terminado) return;
      if (sigue) { tiro = 2; sacar(false); }
      else if (ronda >= RONDAS) { terminar(); return; }
      else {
        ronda++; tiro = 1; sacar(true); J.timeout(armarPines, 420);
        if (ronda === 3) J.hud.ayuda('¡Cuidado con el pato de cuerda!', 2200); else if (ronda === 4) J.hud.ayuda('Ahora hay trompos girando', 2200); else if (ronda === 5) J.hud.ayuda('¡Última ronda: todos los juguetes!', 2200);
      }
      J.timeout(prepararTiro, 700);
    }, 2900);
  };
  const terminar = () => {
    rodar.set(0); hp.style.opacity = '0';
    const p = J.puntos;
    J.terminar(p, { titulo: p >= 80 ? '¡Campeón de bolos!' : p >= 55 ? '¡Muy buenos tiros!' : p >= 30 ? '¡Bien jugado!' : '¡A seguir practicando!', sub: `${plenos} ${plenos === 1 ? 'pleno' : 'plenos'} · ${semis} ${semis === 1 ? 'semipleno' : 'semiplenos'}` });
  };

  // ---------------- bucle
  armarPines(); pintarHud();
  const camA = V3(0, 1.85, Z_TIRO + 3.3), mirA = V3(0, 0.25, -2.4);
  J.cam.p.copy(camA); J.cam.m.copy(mirA);
  const update = (dt) => {
    faseT += dt;
    if (fase === 'apuntar') {
      bola.p.x = damp(bola.p.x, bolaX, 14, dt);
      lado = bolaX > 0.18 ? -1 : bolaX < -0.18 ? 1 : lado;
      const px = bola.p.x + lado * 0.3, mov = px - pet.grupo.position.x;
      pet.grupo.position.x = damp(pet.grupo.position.x, px, 9, dt);
      if (Math.abs(mov) > 0.03) { pet.correr(true, 0.7); pet.yaw = Math.PI - Math.sign(mov) * 0.8; } else { pet.correr(false); pet.yaw = Math.PI; }
      guia.visible = true; guia.position.x = bola.p.x; guia.material.opacity = 0.32 + Math.sin(J.t * 5) * 0.14; texGuia.offset.y = (J.t * 0.6) % 1;
    } else if (fase === 'patea') {
      pet.correr(false); pet.yaw = Math.PI;
      if (faseT > 0.26) {
        bola.rodando = true; bola.v.set(Math.sin(tiroAng) * tiroVel, 0, -Math.cos(tiroAng) * tiroVel);
        J.sfx.golpe(0.5); J.sfx.whoosh(); J.polvo(tmp.set(bola.p.x, 0.05, bola.p.z + 0.1), 5); J.sacudir(0.03, 0.15);
        fase = 'rueda'; faseT = 0;
      }
    } else if (fase === 'rueda') {
      pet.mirarA(bola.p);
      if (!lentoUsado && bola.rodando && !bola.canal && bola.p.z < Z_PINES + 0.85 && !bola.golpeoPin && Math.abs(bola.p.x) < 0.24 && caidosAntes === 0) { lentoUsado = true; J.lento(0.3, 0.6); J.zoom(5, 0.8); }
      const quietos = pines.every((p) => p.fuera || p.saliendo || !p.cae || (p.th >= Math.PI / 2 - 0.01 && Math.hypot(p.vx, p.vz) < 0.15));
      if ((!bola.rodando && quietos && faseT > 1.0) || faseT > 7) evaluar();
    }
    if (fase !== 'apuntar') guia.visible = false;
    simular(dt);
    if (bola.rodando) { const v = Math.hypot(bola.v.x, bola.v.z); rodar.set(Math.min(0.16, v * 0.022), 160 + v * 35); bola.m.rotation.x += (bola.v.z / BOLA_R) * dt; bola.m.rotation.z -= (bola.v.x / BOLA_R) * dt; } else rodar.set(0);
  };
  J.post = (dt) => {
    // bolos que bajan, saltan o se van
    pines.forEach((p) => {
      if (p.aire) { p.vy -= 12 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; if (p.vy < -1.4) { p.vy *= -0.28; J.sfx.madera(0.35); } else { p.vy = 0; p.aire = false; } } }
      else if (p.fuera && p.y > -0.09) p.y = Math.max(-0.09, p.y - dt * 0.8);
      if (p.saliendo) { p.esc -= dt * 3.5; if (p.esc <= 0.02) { p.esc = 0.001; p.saliendo = false; p.fuera = true; p.th = Math.PI / 2; p.y = -1; } }
    });
    ponerPines();
    // juguetes
    if (pato.visible) {
      const k = ronda >= 5 ? 1.35 : 1, s = Math.sin(J.t * 0.9 * k); pato.position.set(s * 0.48, 0, -1.6);
      const dir = Math.cos(J.t * 0.9 * k) > 0 ? 1 : -1; pato.rotation.y = damp(pato.rotation.y, dir > 0 ? 0 : Math.PI, 6, dt);
      cuerpoPato.position.y = Math.abs(Math.sin(J.t * 10)) * 0.025; cuerpoPato.rotation.x = Math.sin(J.t * 10) * 0.08; llave.rotation.x += dt * 6;
      const g = pato.userData.golpe || 0; cuerpoPato.rotation.z = Math.sin(J.t * 30) * g * 0.3; pato.userData.golpe = Math.max(0, g - dt * 1.5);
    }
    trompos.forEach((t, i) => { if (!t.visible) return; const k = ronda >= 5 ? 1.3 : 1, g = t.userData.golpe || 0; t.position.set(Math.sin(J.t * (0.7 + i * 0.25) * k + i * 2) * 0.5, 0, -3.1 - i * 0.55); t.rotation.y += dt * 14; t.rotation.z = Math.sin(J.t * 3 + i) * (0.08 + g * 0.3); t.userData.golpe = Math.max(0, g - dt * 1.5); });
    // bola
    bola.m.position.copy(bola.p); sombraBola.position.set(bola.p.x, bola.canal ? -0.07 : 0.008, bola.p.z); sombraBola.visible = bola.m.visible;
    cinta.paso(bola.p, bola.rodando && !bola.canal && Math.hypot(bola.v.x, bola.v.z) > 2);
    // focos de la marquesina que corren
    for (let i = 0; i < focos.length; i++) imFocos.setColorAt(i, cc.setHex((Math.floor(J.t * 6) + i) % 3 ? 0xffe9a8 : 0x8a6a38)); imFocos.instanceColor.needsUpdate = true;
    // cámara: atrás del JBuddy al apuntar, sigue la bola, se planta frente a los bolos y vuelve a mostrar la reacción
    const c = J.cam;
    if (fase === 'rueda' || (fase === 'vuelve' && faseT < 1.0)) {
      const z = Math.max(bola.p.z + 2.1, Z_PINES + 2.5), bx = clamp(bola.p.x, -0.6, 0.6);
      c.p.x = damp(c.p.x, bx * 0.5, 4, dt); c.p.y = damp(c.p.y, 0.95, 3, dt); c.p.z = damp(c.p.z, z, 5, dt);
      c.m.x = damp(c.m.x, bx * 0.3, 4, dt); c.m.y = damp(c.m.y, 0.2, 3, dt); c.m.z = damp(c.m.z, Math.max(bola.p.z - 3, Z_PINES - 0.5), 5, dt);
    } else if (fase === 'vuelve') {
      const px = pet.grupo.position.x;
      c.p.x = damp(c.p.x, px * 0.5, 2.5, dt); c.p.y = damp(c.p.y, 1.2, 2.5, dt); c.p.z = damp(c.p.z, Z_TIRO + 2.3, 2.5, dt);
      c.m.x = damp(c.m.x, px * 0.8, 3, dt); c.m.y = damp(c.m.y, 0.55, 3, dt); c.m.z = damp(c.m.z, Z_TIRO - 0.6, 3, dt);
    } else {
      c.p.x = damp(c.p.x, bolaX * 0.6, 3, dt); c.p.y = damp(c.p.y, camA.y, 3, dt); c.p.z = damp(c.p.z, camA.z, 3, dt);
      c.m.x = damp(c.m.x, bolaX * 0.3, 3, dt); c.m.y = damp(c.m.y, mirA.y, 3, dt); c.m.z = damp(c.m.z, mirA.z, 3, dt);
    }
    pet.grupo.position.z = Z_TIRO + 0.3;
  };
  return J.arrancar(update, { alEmpezar: () => { prepararTiro(); J.hud.ayuda('Deslizá hacia arriba para patear la bola', 2600); } });
}
