// Esquivá la lluvia: el Nubarrón, una nube gruñona con cara, se instala arriba del jardín y te tira de todo: gotas, granizo
// que rebota, gotones y rayos. Las marcas del piso avisan dónde va a caer cada cosa. Arrastrá el dedo en cualquier parte para
// mover a tu JBuddy, juntá solcitos, agarrá el paraguas para cubrirte y aguantá hasta que salga el sol (con arcoíris).
import { crearBase, THREE, V3, clamp, rnd, pick, damp, lerp } from './base.js';
import { crearEscena } from './escena.js';

const DUR = 60, RX = 1.75, RZ = 2.05, PET_R = 0.24, VMAX = 4.6, NUBE_Y = 3.25, NUBE_Z = -1.8, NUBE_S = 0.62, CAIDA = 0.42;
const GAN_X = 0.0125, GAN_Z = 0.0165; // metros por píxel de arrastre
const TIPO = {
  gota: { r: 0.3, aviso: [1.0, 0.68], color: 0x5fb8ff },
  granizo: { r: 0.3, aviso: [0.95, 0.66], color: 0xbfe8ff },
  goton: { r: 0.85, aviso: [1.4, 1.15], color: 0x3a7fe0 },
  rayo: { r: 0.72, aviso: [1.15, 0.9], color: 0xffd23c },
};
const CIELO = {
  gris: [0x7d8db4, 0xbac4dc, 0xdfe5f0], tormenta: [0x3c4870, 0x7d89aa, 0xaab4cc], sol: [0x4f9cff, 0xbfe3ff, 0xfff1dc],
};

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'esquiva', titulo: 'Esquivá la lluvia', gesto: 'mover', chips: ['60 segundos', '3 vidas'],
    ayuda: 'Arrastrá el dedo en cualquier parte para mover a tu JBuddy. Las marcas del piso avisan dónde cae cada cosa. ¡Juntá solcitos y agarrá el paraguas!',
    fov: 52, plataFn: (p) => Math.round(p * 0.28), metas: [70, 140, 210], exposicion: 1.0,
  });
  const { scene, camera } = J;
  const E = crearEscena(J);
  J.bannerY = '26%'; J.dirFinal = V3(0, 0, 1);

  // ---------------- cielo nublado (se aclara al final)
  const cielo = J.cielo({ arriba: CIELO.gris[0], medio: CIELO.gris[1], abajo: CIELO.gris[2], sol: [-0.32, 0.22, -0.92], halo: 0xffe2b0, discoSol: 0 });
  J.niebla(0xb9c3da, 16, 62);
  const cNieblaT = new THREE.Color(0x9aa5c2), cNieblaS = new THREE.Color(0xd9ecff), cNiebla0 = new THREE.Color(0xb9c3da);
  J.hemi.color.set(0xe6ecff); J.hemi.groundColor.set(0x7d9a7a); J.hemi.intensity = 0.95;
  J.sol.color.set(0xdfe6ff); J.sol.intensity = 1.5;
  J.sombra(0, 0, 0, 4.2, 26, [3, 10, 5]);

  // ---------------- jardín
  E.suelo({ w: 120, d: 120, y: -0.07, tex: E.texSuelo({ base: '#76b66c', manchas: ['#68a95f', '#86c47a', '#6fae66'], rep: 30 }) });
  const texCesped = J.canvasTex(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#8ed47c' : '#7fc96f'; g.fillRect(0, (i * h) / 8, w, h / 8 + 1); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '60,130,60' : '190,240,160'},${rnd(0.08, 0.22)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, rnd(4, 9)); }
    for (let i = 0; i < 40; i++) { const x = rnd(20, w - 20), y = rnd(20, h - 20); g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 4, y + Math.sin(k * 1.26) * 4, 3, 0, 7); g.fill(); } g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  });
  const cesped = J.malla(new THREE.CylinderGeometry(1, 1, 0.08, 56), [J.mat(0x5e9e55, 0.9), J.mat(0xffffff, 0.92, 0, { map: texCesped }), J.mat(0x5e9e55, 0.9)], 0, -0.04, 0, { cast: false });
  cesped.scale.set(RX + 0.22, 1, RZ + 0.22);
  // borde de ladrillos
  const ladrillos = []; const NL = 34;
  for (let i = 0; i < NL; i++) { const a = (i / NL) * Math.PI * 2, x = Math.cos(a) * (RX + 0.36), z = Math.sin(a) * (RZ + 0.36); ladrillos.push({ x, y: 0.0, z, ry: -Math.atan2(Math.cos(a) * (RZ + 0.36), -Math.sin(a) * (RX + 0.36)), color: [0xd9825f, 0xe8956d, 0xc8744f][i % 3] }); }
  E.lote(E.caja(0.4, 0.16, 0.2, 0.05), J.mat(0xffffff, 0.8), ladrillos, { color: true, cast: false });
  // canteros con flores alrededor
  const flores = [];
  for (let i = 0; i < 64; i++) { const a = rnd(0, Math.PI * 2), adelante = Math.sin(a) > 0.3, k = adelante ? rnd(0.56, 0.72) : rnd(0.62, 1.0); flores.push({ x: Math.cos(a) * (RX + k), z: Math.sin(a) * (RZ + k), s: adelante ? rnd(0.7, 0.85) : rnd(0.9, 1.3), ry: rnd(0, 6) }); }
  E.flores(flores);
  E.pasto(Array.from({ length: 120 }, () => { const a = rnd(0, Math.PI * 2), adelante = Math.sin(a) > 0.3, k = adelante ? rnd(0.5, 0.8) : rnd(0.5, 1.6); return { x: Math.cos(a) * (RX + k), z: Math.sin(a) * (RZ + k), s: adelante ? rnd(0.6, 0.85) : rnd(0.8, 1.3) }; }));
  E.arbustos([[-2.9, -1.2], [-3.0, 0.4], [-2.9, 1.9], [2.95, -1.0], [3.0, 0.6], [2.9, 2.1], [-2.3, -2.9], [2.4, -3.0]].map(([x, z], i) => ({ x, z, s: rnd(0.85, 1.15), ry: i })), [0x3f9c62, 0x75cf8f], 0xff8fb8);
  // girasoles que se agachan con la tormenta y miran al sol al final
  const NG = 7, girasoles = [];
  for (let i = 0; i < NG; i++) girasoles.push({ x: -2.7 + i * 0.9 + rnd(-0.12, 0.12), z: -3.25 + rnd(-0.15, 0.15), h: rnd(1.25, 1.65), ph: rnd(0, 6) });
  const gTallo = E.fundir([E.parte(E.G.cil, 0x4f9c48, 0, 0.5, 0, 0.035, 1, 0.035), E.parte(E.G.esf0, 0x5cb85a, 0.12, 0.42, 0, 0.16, 0.03, 0.08, 0, 0.4), E.parte(E.G.esf0, 0x5cb85a, -0.12, 0.62, 0, 0.15, 0.03, 0.07, 0, -0.4)]);
  E.lote(gTallo, E.matV(0.85), girasoles.map((o) => ({ x: o.x, z: o.z, sy: o.h, s: 1 })), { cast: false });
  const pCab = [E.parte(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 18), 0x6b3f22, 0, 0, 0, 1, 1, 1, Math.PI / 2)];
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; pCab.push(E.parte(E.G.esf0, k % 2 ? 0xffc21f : 0xffd84a, Math.cos(a) * 0.24, Math.sin(a) * 0.24, -0.01, 0.1, 0.045, 0.02, 0, a)); }
  const iCab = E.lote(E.fundir(pCab), E.matV(0.7), girasoles.map((o) => ({ x: o.x, y: o.h, z: o.z })), { cast: false });
  iCab.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // cerco, casa, árboles, colinas
  E.valla(-7, -4.3, 7, -4.3, { h: 0.95 });
  E.casitas([{ x: -3.9, z: -7.4, ry: 0.32, s: 2.0, color: 0xffd3b5 }, { x: 4.2, z: -8.8, ry: -0.4, s: 2.2, color: 0xc8d8ff }]);
  E.redondos([{ x: -6.5, z: -6, s: 1.5 }, { x: 6.8, z: -5.6, s: 1.4 }, { x: 1.2, z: -9.5, s: 1.7 }, { x: -9, z: -11, s: 1.9 }, { x: 9.5, z: -12, s: 2.1 }], { hoja: [0x3f9c62, 0x86d39a] });
  E.pinos([{ x: -1.8, z: -11.5, s: 1.6 }, { x: 7.8, z: -9, s: 1.4 }, { x: -7.5, z: -9.6, s: 1.5 }]);
  J.sombrasFijas([{ x: -6.5, z: -6, r: 1.3 }, { x: 6.8, z: -5.6, r: 1.2 }, { x: 1.2, z: -9.5, r: 1.4 }], 0.3);
  E.colinas([{ x: -14, z: -26, r: 12, h: 4 }, { x: 12, z: -30, r: 15, h: 5.5 }, { x: 0, z: -40, r: 20, h: 6 }]);
  E.nubes(7, { y: [9, 14], rx: 34, z: [-46, -26], vel: 0.25, escala: 2.0, color: 0xe9edf7, sombra: 0x98a3c2 });
  // tendedero con ropa que flamea
  [[-3.4, -5.4], [3.4, -5.4]].forEach(([x, z]) => J.malla(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 8), J.mat(0x8a5a3c, 0.8), x, 1.15, z, { cast: false }));
  E.cuerda([-3.4, 2.2, -5.4], [3.4, 2.2, -5.4], 0.28, 0xf4f0ea, 0.012);
  const remera = new THREE.Shape(); remera.moveTo(-0.22, 0); remera.lineTo(-0.38, -0.1); remera.lineTo(-0.3, -0.24); remera.lineTo(-0.2, -0.18); remera.lineTo(-0.2, -0.62); remera.lineTo(0.2, -0.62); remera.lineTo(0.2, -0.18); remera.lineTo(0.3, -0.24); remera.lineTo(0.38, -0.1); remera.lineTo(0.22, 0); remera.lineTo(0.08, 0); remera.quadraticCurveTo(0, -0.08, -0.08, 0); remera.lineTo(-0.22, 0);
  const ropa = [{ x: -2.2, c: 0xff8fb8, s: 1 }, { x: -1.1, c: 0x8ad3ff, s: 0.8 }, { x: 0.4, c: 0xffe27a, s: 1.05 }, { x: 1.6, c: 0xa98bff, s: 0.85 }, { x: 2.6, c: 0x8fe3a3, s: 0.75 }];
  const iRopa = new THREE.InstancedMesh(new THREE.ShapeGeometry(remera), J.mat(0xffffff, 0.85, 0, { side: THREE.DoubleSide }), ropa.length);
  iRopa.instanceMatrix.setUsage(THREE.DynamicDrawUsage); iRopa.frustumCulled = false; scene.add(iRopa);
  ropa.forEach((o, i) => { iRopa.setColorAt(i, new THREE.Color(o.c)); o.y = 2.2 - Math.sin(((o.x + 3.4) / 6.8) * Math.PI) * 0.28 + 0.02; });
  // farolitos encendidos (con tormenta se ven lindos)
  E.farola(-2.75, -3.75, { alto: 1.7, luz: 0xffe0a0, brillo: 0.9 }); E.farola(2.8, -3.8, { alto: 1.7, luz: 0xffe0a0, brillo: 0.9 });
  // enanito de jardín con su paraguas y regadera
  const enano = E.fundir([
    E.parte(E.G.cono, 0x3c6fd8, 0, 0.22, 0, 0.17, 0.44, 0.17), E.parte(E.G.esf, 0xffd2b0, 0, 0.5, 0.02, 0.11, 0.11, 0.11), E.parte(E.G.esf0, 0xff9f8a, 0, 0.49, 0.12, 0.035, 0.035, 0.035),
    E.parte(E.G.cono, 0xffffff, 0, 0.38, 0.08, 0.1, 0.2, 0.06, Math.PI), E.parte(E.G.cono, 0xe0405a, 0, 0.72, -0.01, 0.12, 0.34, 0.12, -0.2),
    E.parte(E.G.esf, 0x5a3a2a, -0.07, 0.03, 0.05, 0.06, 0.04, 0.08), E.parte(E.G.esf, 0x5a3a2a, 0.07, 0.03, 0.05, 0.06, 0.04, 0.08),
    E.parte(E.G.cil, 0x7a4e32, 0.16, 0.62, 0.04, 0.012, 0.5, 0.012), E.parte(new THREE.ConeGeometry(1, 1, 8, 1, true), 0xffd23c, 0.16, 0.92, 0.04, 0.26, 0.14, 0.26),
  ]);
  const regadera = E.fundir([
    E.parte(E.G.cil, 0x4fbf8f, 0, 0.16, 0, 0.15, 0.32, 0.15), E.parte(E.G.cil, 0x4fbf8f, 0.2, 0.24, 0, 0.025, 0.36, 0.025, 0, -0.9), E.parte(E.G.cil, 0x3aa577, 0.36, 0.33, 0, 0.05, 0.05, 0.05, 0, -0.9),
    E.parte(new THREE.TorusGeometry(0.12, 0.018, 6, 12, Math.PI), 0x3aa577, -0.02, 0.32, 0, 1, 1, 1),
  ]);
  J.malla(enano, E.matV(0.6), 2.35, 0, -2.55, { cast: true }).rotation.y = -0.5;
  J.malla(regadera, E.matV(0.5), -2.35, 0, -2.5, { cast: true }).rotation.y = 0.6;
  J.sombrasFijas([{ x: 2.35, z: -2.55, r: 0.3 }, { x: -2.35, z: -2.5, r: 0.28 }], 0.4);
  // arcoíris del final (una sola malla con colores de vértice)
  const arco = E.fundir([0xff6f91, 0xffa56b, 0xffe27a, 0x8fe3a3, 0x8ad3ff, 0xb59cff].map((c, i) => E.parte(new THREE.TorusGeometry(10.5 - i * 0.48, 0.26, 6, 54, Math.PI), c)));
  const matArco = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
  const arcoiris = new THREE.Mesh(arco, matArco); arcoiris.position.set(1.5, -2.2, -20); arcoiris.visible = false; scene.add(arcoiris);

  // ---------------- lluvia (rayitas con shader, 1 draw call, sin costo de CPU)
  const NLL = 240, gLl = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(0.018, 0.46)); gLl.instanceCount = NLL;
  const aR = new Float32Array(NLL * 4); for (let i = 0; i < NLL; i++) aR.set([rnd(-5.5, 5.5), rnd(-6.5, 3.5), Math.random(), rnd(7, 9.5)], i * 4);
  gLl.setAttribute('aR', new THREE.InstancedBufferAttribute(aR, 4));
  const uLl = { uT: J.uTiempo, uI: { value: 0.3 }, uV: { value: 0.15 } };
  const matLl = new THREE.ShaderMaterial({
    uniforms: uLl, transparent: true, depthWrite: false, fog: false,
    vertexShader: `uniform float uT, uI, uV; attribute vec4 aR; varying float vA; varying float vY;
      void main(){ float H = 8.5; float y = 7.8 - mod(aR.z * H + uT * aR.w, H);
        vec3 p = position; p.x -= p.y * uV;
        vec3 w = vec3(aR.x + uV * y, y, aR.y) + p;
        vA = step(fract(aR.z * 13.37), uI) * smoothstep(0.0, 0.7, y); vY = uv.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: 'varying float vA; varying float vY; void main(){ gl_FragColor = vec4(0.86, 0.92, 1.0, vA * 0.5 * (1.0 - vY * 0.75)); }',
  });
  const lluvia = new THREE.Mesh(gLl, matLl); lluvia.frustumCulled = false; lluvia.renderOrder = 5; scene.add(lluvia);

  // ---------------- marcas del piso: sombras, anillos y zonas de rayo (1 draw call)
  const MAXM = 64, gM = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const aMk = new THREE.InstancedBufferAttribute(new Float32Array(MAXM * 3), 3); aMk.setUsage(THREE.DynamicDrawUsage); gM.setAttribute('aM', aMk);
  const matMk = new THREE.ShaderMaterial({
    uniforms: { uT: J.uTiempo }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: `attribute vec3 aM; varying vec2 vUv; varying vec3 vM; varying vec3 vC;
      void main(){ vUv = uv * 2.0 - 1.0; vM = aM;
        #ifdef USE_INSTANCING_COLOR
        vC = instanceColor;
        #else
        vC = vec3(1.0);
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uT; varying vec2 vUv; varying vec3 vM; varying vec3 vC;
      void main(){ float d = length(vUv); if (d > 1.0) discard; float a;
        if (vM.x < 0.5) a = smoothstep(1.0, 0.3, d);
        else if (vM.x < 1.5) a = smoothstep(1.0, 0.94, d) * smoothstep(0.74, 0.84, d);
        else { float st = step(0.5, fract((vUv.x + vUv.y) * 3.2 - uT * 1.6)); a = smoothstep(1.0, 0.94, d) * (0.28 + 0.3 * st) + smoothstep(1.0, 0.96, d) * smoothstep(0.84, 0.9, d) * 0.7; }
        gl_FragColor = vec4(vC, a * vM.y);
        #include <colorspace_fragment>
      }`,
  });
  const iMk = new THREE.InstancedMesh(gM, matMk, MAXM); iMk.frustumCulled = false; iMk.renderOrder = 2; iMk.count = 0; iMk.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  iMk.setColorAt(0, new THREE.Color()); iMk.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(iMk);
  let nMk = 0; const dO = new THREE.Object3D(), cM = new THREE.Color();
  const marca = (x, z, r, tipo, alfa, hex, y = 0.012) => {
    if (nMk >= MAXM) return; dO.position.set(x, y, z); dO.rotation.set(0, 0, 0); dO.scale.set(r, 1, r); dO.updateMatrix();
    iMk.setMatrixAt(nMk, dO.matrix); iMk.setColorAt(nMk, cM.setHex(hex)); aMk.setXYZ(nMk, tipo, alfa, 0); nMk++;
  };

  // ---------------- charcos (reflejan el cielo con el entorno)
  const MAXC = 14, gCh = new THREE.CircleGeometry(1, 22); { const p = gCh.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } gCh.rotateX(-Math.PI / 2); }
  const iCh = new THREE.InstancedMesh(gCh, J.mat(0x8fc4ee, 0.06, 0.15, { transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: 1.5 }), MAXC);
  iCh.count = 0; iCh.frustumCulled = false; iCh.renderOrder = 1; iCh.receiveShadow = true; iCh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(iCh);
  const charcos = [];
  const charco = (x, z, r) => { if (charcos.length >= MAXC) charcos.shift(); charcos.push({ x, z, r, sx: rnd(0.85, 1.15), ry: rnd(0, 6), vida: 0, dur: rnd(6, 8) }); };

  // ---------------- lo que cae: gotas, granizo, gotones (instanciados) y rayos
  const perfilGota = []; for (let i = 0; i <= 14; i++) { const th = (i / 14) * Math.PI; perfilGota.push(new THREE.Vector2(Math.max(0.001, Math.sin(th) * Math.pow(Math.sin(th / 2), 1.4)), Math.cos(th) * 1.25)); }
  const gGota = new THREE.LatheGeometry(perfilGota.reverse(), 14);
  const iGota = new THREE.InstancedMesh(gGota, J.mat(0x67beff, 0.08, 0.1, { emissive: 0x1d5fa8, emissiveIntensity: 0.35, envMapIntensity: 1.4 }), 24);
  const iGran = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), J.mat(0xeaf7ff, 0.35, 0, { flatShading: true, emissive: 0x8fb8d8, emissiveIntensity: 0.3 }), 16);
  [iGota, iGran].forEach((m) => { m.count = 0; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); });
  const bolts = [0, 1].map(() => {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const pts = [V3(0, 0, 0)]; for (let i = 1; i < 9; i++) pts.push(V3(rnd(-0.28, 0.28), (i / 9) * NUBE_Y, rnd(-0.2, 0.2))); pts.push(V3(0, NUBE_Y, 0));
    const camino = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) camino.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    J.malla(new THREE.TubeGeometry(camino, 36, 0.05, 4), new THREE.MeshBasicMaterial({ color: 0xfffbe0, toneMapped: false }), 0, 0, 0, { padre: g, cast: false, recv: false });
    J.malla(new THREE.TubeGeometry(camino, 36, 0.16, 5), new THREE.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 0, 0, 0, { padre: g, cast: false, recv: false });
    E.glow(0, 0.2, 0, 0xfff2a0, 2.6, 0.9, g);
    return { g, t: 0 };
  });

  // ---------------- premios: solcitos, paraguas y corazón
  const pSol = [E.parte(new THREE.IcosahedronGeometry(1, 2), 0xffd23c, 0, 0, 0, 0.15, 0.15, 0.09)];
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; pSol.push(E.parte(E.G.esf, k % 2 ? 0xffb52e : 0xff9a1f, Math.cos(a) * 0.21, Math.sin(a) * 0.21, -0.01, 0.065, 0.04, 0.035, 0, a)); }
  pSol.push(E.parte(E.G.esf, 0x5a3a2a, -0.05, 0.03, 0.082, 0.018, 0.028, 0.01), E.parte(E.G.esf, 0x5a3a2a, 0.05, 0.03, 0.082, 0.018, 0.028, 0.01), E.parte(E.G.esf, 0xff7f6b, -0.09, -0.03, 0.075, 0.026, 0.018, 0.01), E.parte(E.G.esf, 0xff7f6b, 0.09, -0.03, 0.075, 0.026, 0.018, 0.01), E.parte(new THREE.TorusGeometry(0.035, 0.009, 4, 8, Math.PI), 0x5a3a2a, 0, -0.025, 0.085, 1, 1, 1, 0, Math.PI));
  const iSol = new THREE.InstancedMesh(E.fundir(pSol), E.matV(0.4, { emissive: 0xffb020, emissiveIntensity: 0.45 }, 'sol'), 4);
  iSol.count = 0; iSol.frustumCulled = false; iSol.castShadow = true; iSol.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(iSol);
  // paraguas (el mismo modelo para el que cae y el que usa tu JBuddy)
  const gTela = (() => {
    const g = new THREE.ConeGeometry(0.62, 0.3, 8, 1, true).toNonIndexed(); const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new THREE.Color(0xff6b9a), b = new THREE.Color(0xffffff);
    for (let i = 0; i < n; i += 3) { const x = (g.attributes.position.getX(i) + g.attributes.position.getX(i + 1) + g.attributes.position.getX(i + 2)) / 3, z = (g.attributes.position.getZ(i) + g.attributes.position.getZ(i + 1) + g.attributes.position.getZ(i + 2)) / 3; const s = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8 + 1e-3) % 2 ? a : b; for (let k = 0; k < 3; k++) c.set([s.r, s.g, s.b], (i + k) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.translate(0, 0.15, 0); g.computeVertexNormals(); return g;
  })();
  const matTela = J.mat(0xffffff, 0.5, 0, { vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const gMango = E.fundir([E.parte(E.G.cil, 0x6a4a8a, 0, -0.18, 0, 0.018, 0.68, 0.018), E.parte(new THREE.TorusGeometry(0.06, 0.018, 6, 10, Math.PI), 0x6a4a8a, -0.06, -0.52, 0, 1, 1, 1, 0, Math.PI), E.parte(E.G.esf, 0xffd23c, 0, 0.33, 0, 0.035, 0.035, 0.035)]);
  const crearParaguas = (padre) => { const g = new THREE.Group(); padre.add(g); J.malla(gTela, matTela, 0, 0, 0, { padre: g }); J.malla(gMango, E.matV(0.5), 0, 0, 0, { padre: g }); return g; };
  const paraguasItem = crearParaguas(scene); paraguasItem.visible = false;
  const gCor = (() => { const s = new THREE.Shape(); s.moveTo(0, -0.18); s.bezierCurveTo(0.05, -0.1, 0.22, -0.02, 0.2, 0.1); s.bezierCurveTo(0.18, 0.22, 0.04, 0.22, 0, 0.12); s.bezierCurveTo(-0.04, 0.22, -0.18, 0.22, -0.2, 0.1); s.bezierCurveTo(-0.22, -0.02, -0.05, -0.1, 0, -0.18); const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 8 }); g.center(); return g; })();
  const corazon = J.malla(gCor, J.mat(0xff4f7a, 0.3, 0, { emissive: 0xc0204a, emissiveIntensity: 0.35 }), 0, 0, 0); corazon.visible = false;

  // ---------------- el Nubarrón (cuerpo esponjoso + cara expresiva)
  const nube = new THREE.Group(); nube.position.set(0, NUBE_Y, NUBE_Z); scene.add(nube);
  const cuerpo = new THREE.Group(); cuerpo.rotation.x = -0.3; nube.add(cuerpo);
  const CB = [0x9aa4c4, 0xffffff];
  const gNube = E.fundir([[0, 0, 0, 1.05, 0.78, 0.8], [-1.0, -0.12, -0.05, 0.72, 0.6, 0.66], [1.02, -0.08, -0.05, 0.76, 0.62, 0.68], [0.32, 0.52, -0.1, 0.72, 0.62, 0.62], [-0.48, 0.42, -0.05, 0.6, 0.52, 0.56], [-0.52, -0.42, 0.12, 0.55, 0.42, 0.5], [0.55, -0.44, 0.1, 0.58, 0.42, 0.52], [-1.6, -0.3, -0.1, 0.42, 0.36, 0.4], [1.62, -0.26, -0.1, 0.44, 0.36, 0.4]].map(([x, y, z, sx, sy, sz]) => E.parte(E.G.esf2, CB, x, y, z, sx, sy, sz)));
  const matNube = J.mat(0xffffff, 1, 0, { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.22 });
  J.malla(gNube, matNube, 0, 0, 0, { padre: cuerpo, cast: false });
  const matOjo = J.mat(0xffffff, 0.3), matPupila = J.mat(0x24203a, 0.3, 0, { emissive: 0x000000 });
  const ojos = [-1, 1].map((s) => {
    const o = J.malla(E.G.esfera, matOjo, s * 0.34, 0.08, 0.74, { padre: cuerpo, cast: false }); o.scale.set(0.19, 0.23, 0.1);
    const p = J.malla(E.G.esfera, matPupila, s * 0.34, 0.06, 0.82, { padre: cuerpo, cast: false }); p.scale.set(0.09, 0.1, 0.05);
    const ceja = J.malla(E.caja(0.3, 0.07, 0.06, 0.03), J.mat(0x4a4f6e, 0.6), s * 0.34, 0.38, 0.76, { padre: cuerpo, cast: false });
    return { o, p, ceja, s, x0: s * 0.34 };
  });
  const boca = J.malla(new THREE.TorusGeometry(0.16, 0.04, 6, 14, Math.PI), J.mat(0x4a3048, 0.5), 0, -0.24, 0.8, { padre: cuerpo, cast: false });
  const mejillas = [-1, 1].map((s) => { const m = J.malla(new THREE.CircleGeometry(0.1, 14), new THREE.MeshBasicMaterial({ color: 0xff9fb8, transparent: true, opacity: 0.75, toneMapped: false }), s * 0.62, -0.12, 0.79, { padre: cuerpo, cast: false, recv: false }); m.scale.setScalar(0.01); return m; });

  // ---------------- tu JBuddy
  const pet = await J.cargarMascota({ alto: 1.05 });
  const P = V3(0, 0, 0.9), O = V3(0, 0, 0.9), vel = V3();
  pet.grupo.position.copy(P);
  const paraguasPet = crearParaguas(pet.grupo); paraguasPet.position.set(0.08, pet.alto + 0.32, 0.02); paraguasPet.rotation.z = -0.12; paraguasPet.visible = false;

  // ---------------- estado
  const peligros = [], caidos = [], items = [];
  let fase = 'juego', tJ = 0, vidas = 3, inv = 0, escudo = 0, soles = 0, racha = 0, rachaT = 0, casi = 0, casiT = 0, plics = 0, golpes = 0;
  let sigPat = 1.2, ultimoPat = '', solT = 1.5, segT = 1, rayoK = 0, sopla = 0, aplasta = 0, risa = 0, enojo = 0.5, nubeX = 0, salida = 0, solK = 0, charcoT = 0;
  const vistos = new Set(), paraguasEn = [14, 31, 47], corazonEn = [24, 42];
  let lluviaSon = null;
  const tmp = V3(), tmp2 = V3();
  const enArena = (v, m) => { const k = Math.sqrt((v.x * v.x) / ((RX - m) * (RX - m)) + (v.z * v.z) / ((RZ - m) * (RZ - m))); if (k > 1) { v.x /= k; v.z /= k; } return v; };
  const alAzar = (m = 0.3) => { const a = rnd(0, Math.PI * 2), k = Math.sqrt(Math.random()); return V3(Math.cos(a) * (RX - m) * k, 0, Math.sin(a) * (RZ - m) * k); };
  const dif = () => clamp(tJ / DUR, 0, 1);

  // un peligro: marca en el piso durante "aviso" segundos, después cae
  const poner = (tipo, x, z, espera = 0, avisoX = 1) => {
    const T = TIPO[tipo], d = dif(); tmp2.set(x, 0, z); enArena(tmp2, 0.15);
    const aviso = lerp(T.aviso[0], T.aviso[1], d) * avisoX;
    peligros.push({ tipo, x: tmp2.x, z: tmp2.z, r: T.r, espera, aviso, t: aviso, visto: 0, hecho: false });
  };
  const anunciar = (k, txt, sub) => { if (vistos.has(k)) return; vistos.add(k); J.banner(txt, { sub, color: '#ffe27a', ms: 1500 }); };
  const PATRONES = {
    sueltas: () => { const n = dif() < 0.35 ? 2 : 3; for (let k = 0; k < n; k++) { const p = k === 0 ? tmp.copy(P).add(V3(rnd(-0.3, 0.3), 0, rnd(-0.3, 0.3))) : alAzar(); poner('gota', p.x, p.z, k * 0.22); } return 0.9; },
    persigue: () => { for (let k = 0; k < 3; k++) poner('gota', P.x + vel.x * 0.5 * (k + 1), P.z + vel.z * 0.5 * (k + 1), k * 0.42); return 1.4; },
    linea: () => {
      const vertical = Math.random() < 0.5, c = vertical ? clamp(P.x + rnd(-0.4, 0.4), -1.2, 1.2) : clamp(P.z + rnd(-0.4, 0.4), -1.4, 1.4), n = 6, inv0 = Math.random() < 0.5;
      for (let k = 0; k < n; k++) { const u = lerp(-1, 1, (inv0 ? n - 1 - k : k) / (n - 1)); if (vertical) poner('gota', c, u * (RZ - 0.2), k * 0.11); else poner('gota', u * (RX - 0.2), c, k * 0.11); }
      return 1.4;
    },
    granizo: () => { anunciar('granizo', '¡Granizo!', 'Rebota: ¡ojo con las piedritas!'); const n = 4 + Math.round(dif() * 2); for (let k = 0; k < n; k++) { const p = k < 2 ? tmp.copy(P).add(V3(rnd(-0.5, 0.5), 0, rnd(-0.5, 0.5))) : alAzar(); poner('granizo', p.x, p.z, k * 0.16); } J.sfx.tono(180, 0.4, { hasta: 120, tipo: 'sawtooth', vol: 0.04 }); return 1.5; },
    anillo: () => {
      anunciar('anillo', '¡Te rodeó!', 'Quedate en el medio... ¡y después salí!');
      const cx = clamp(P.x, -RX + 1.1, RX - 1.1), cz = clamp(P.z, -RZ + 1.1, RZ - 1.1), n = 8;
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; poner('gota', cx + Math.cos(a) * 0.95, cz + Math.sin(a) * 0.95, 0, 1.15); }
      poner('gota', cx, cz, lerp(1.05, 0.85, dif()), 1.1); return 2.2;
    },
    rayo: () => {
      anunciar('rayo', '¡Rayos!', 'Salí de la zona amarilla'); rayoK = 1.3; J.sfx.tono(90, 0.9, { tipo: 'sawtooth', vol: 0.05, hasta: 140 });
      poner('rayo', P.x, P.z, 0); if (dif() > 0.62) { const p = alAzar(0.5); poner('rayo', p.x, p.z, 0.55); }
      return 1.9;
    },
    goton: () => { anunciar('goton', '¡Gotón!', 'Corré lejos de la sombra grande'); sopla = 1.4; poner('goton', P.x, P.z, 0); J.sfx.tono(1400, 1.2, { hasta: 500, tipo: 'sine', vol: 0.05 }); return 1.9; },
    cortina: () => {
      anunciar('cortina', '¡Cortina de agua!', 'Buscá el hueco en cada fila');
      [-1.4, -0.4, 0.6, 1.5].forEach((z, f) => { const hueco = rnd(-1.0, 1.0); for (let x = -1.6; x <= 1.61; x += 0.52) if (Math.abs(x - hueco) > 0.42) poner('gota', x, z, f * 0.55, 1.1); });
      return 2.9;
    },
  };
  const elegirPatron = () => {
    const t = tJ, op = [['sueltas', 3], ['persigue', t > 4 ? 2 : 0], ['linea', t > 8 ? 2 : 0], ['granizo', t > 14 ? 2 : 0], ['anillo', t > 18 ? 1.4 : 0], ['rayo', t > 24 ? 1.8 : 0], ['goton', t > 32 ? 1.5 : 0], ['cortina', t > 38 ? 1.3 : 0]];
    // la primera vez que aparece cada patrón especial, va seguro
    const nuevo = op.find(([k, w]) => w > 0 && !vistos.has(k) && ['granizo', 'anillo', 'rayo', 'goton', 'cortina'].includes(k));
    if (nuevo) return nuevo[0];
    let tot = 0; for (const [k, w] of op) if (k !== ultimoPat) tot += w;
    let r = Math.random() * tot; for (const [k, w] of op) { if (k === ultimoPat) continue; r -= w; if (r <= 0) return k; }
    return 'sueltas';
  };

  // ---------------- golpes, casi, premios
  const vidasTxt = () => (vidas === 1 ? 'Te queda 1 vida' : `Te quedan ${vidas} vidas`);
  const recibir = (h) => {
    vidas--; golpes++; inv = 1.7; racha = 0; J.hud.combo(0); J.hud.vidas(vidas, 3);
    tmp.set(P.x - h.x, 0, P.z - h.z); if (tmp.lengthSq() < 1e-4) tmp.set(rnd(-1, 1), 0, 1); tmp.normalize();
    P.addScaledVector(tmp, h.tipo === 'goton' ? 0.7 : 0.45); enArena(P, 0.15); O.copy(P); vel.set(0, 0, 0);
    pet.golpeado(); pet.saltar(0.3, 0.45); J.sacudir(0.26, 0.45); J.zoom(4, 0.35);
    tmp.set(P.x, 0.7, P.z);
    if (h.tipo === 'rayo') { J.flash('rgba(255,240,150,.8)'); J.chispas(tmp, 26, { vel: 4 }); J.polvo(tmp, 10, { colores: [0x55505e, 0x7a7488], vel: 1.4 }); J.flota(tmp, '¡Bzzzt!', { color: '#ffe27a', size: 30 }); }
    else { J.flash('rgba(120,180,255,.6)'); J.gotas(tmp, 34, { vel: 3.6 }); J.sfx.splash(1); J.flota(tmp, h.tipo === 'granizo' ? '¡Auch!' : '¡Te mojaste!', { color: '#bfe2ff', size: 28 }); }
    risa = 1.3;
    if (vidas <= 0) { fase = 'fin'; pet.lamentar(3); J.banner('¡Empapado!', { color: '#bfe2ff', ms: 1400 }); J.timeout(terminar, 1500); }
    else J.banner(h.tipo === 'rayo' ? '¡Te dio un rayo!' : '¡Uy!', { sub: vidasTxt(), color: '#ffb0b0', ms: 950 });
  };
  const impacto = (h) => {
    const dx = P.x - h.x, dz = P.z - h.z, dist = Math.hypot(dx, dz), alcance = h.r + PET_R * (h.tipo === 'rayo' ? 0.4 : 1);
    tmp.set(h.x, 0.05, h.z);
    if (h.tipo === 'rayo') {
      const b = bolts.find((o) => o.t <= 0) || bolts[0]; b.t = 0.22; b.g.visible = true; b.g.position.set(h.x, 0, h.z); b.g.rotation.y = rnd(0, 6);
      J.sfx.trueno(); J.sacudir(0.22, 0.45); destello = 1; J.chispas(tmp, 20, { vel: 3.4 }); J.polvo(tmp, 8, { colores: [0x6a6478, 0x8a8498], vel: 1.2 });
      h.quemado = 2.6;
    } else if (h.tipo === 'goton') {
      J.gotas(tmp, 46, { vel: 4.4, tam: 0.07 }); J.onda(tmp, { color: 0xdff4ff, r: 2.4, dur: 0.6, suelo: true }); J.sfx.splash(1.2); J.sacudir(0.12, 0.3); charco(h.x, h.z, 0.75);
    } else if (h.tipo === 'granizo') {
      J.polvo(tmp, 5, { colores: [0xffffff, 0xe6f4ff], vel: 1.2, tam: 0.1 }); J.sfx.madera(0.7);
      const a = rnd(0, Math.PI * 2); caidos.push({ tipo: 'rebote', x: h.x, y: 0.12, z: h.z, vx: Math.cos(a) * 1.1, vy: 2.2, vz: Math.sin(a) * 1.1, vida: 0.9, s: 0.12 });
    }
    // paraguas: frena todo menos los rayos
    if (escudo > 0 && h.tipo !== 'rayo' && dist < alcance + 0.3 && fase === 'juego') {
      plics++; J.sumar(1); tmp2.set(P.x, pet.alto + 0.55, P.z); J.gotas(tmp2, 12, { vel: 2.4 }); J.sfx.ploc(1); J.flota(tmp2, '¡Plic! +1', { color: '#bfe2ff', size: 22 });
      paraguasPet.userData.golpe = 0.25; return;
    }
    if (h.tipo === 'gota') { J.gotas(tmp, 14, { vel: 2.6 }); J.onda(tmp, { color: 0xdff4ff, r: 0.7, dur: 0.4, suelo: true }); J.sfx.ploc(0.8 + Math.random() * 0.4); if (Math.random() < 0.55) charco(h.x, h.z, rnd(0.22, 0.34)); }
    if (fase !== 'juego') return;
    if (dist < alcance && inv <= 0) { recibir(h); return; }
    if (dist < alcance + 0.32 && inv <= 0 && casiT <= 0) {
      casi++; casiT = 0.5; J.sumar(2); tmp2.set(P.x, pet.alto + 0.4, P.z); J.flota(tmp2, '¡Por poquito! +2', { color: '#ffe27a', size: 22 });
      J.sfx.swish(); enojo = Math.min(1, enojo + 0.25); if (h.tipo === 'rayo' || h.tipo === 'goton') { J.lento(0.35, 0.3); pet.sorpresa(); }
    }
  };
  const juntar = (it) => {
    it.vivo = false; tmp.set(it.x, 0.5, it.z);
    if (it.tipo === 'sol') {
      soles++; racha++; rachaT = 4; const pts = 2 + Math.min(racha - 1, 3); J.sumar(pts); J.sfx.moneda(); J.estrellitas(tmp, 10); J.onda(tmp.set(it.x, 0.05, it.z), { color: 0xffe27a, r: 0.9, dur: 0.35, suelo: true });
      J.flota(tmp.set(it.x, 0.8, it.z), `+${pts}`, { color: '#ffd23c', size: 24 + Math.min(10, racha * 2) });
      if (racha >= 2) J.hud.combo(racha, 'Solcitos'); if (racha === 5 || racha === 10) { J.sfx.estrella(); pet.emote('estrella', 1); }
    } else if (it.tipo === 'paraguas') {
      escudo = 7; paraguasPet.visible = true; paraguasPet.scale.setScalar(0.01); J.sfx.bien(); J.confeti(tmp, 20, { vel: 2.6 }); J.flota(tmp.set(it.x, 1.4, it.z), '¡Paraguas!', { color: '#ff9bd0', size: 28 }); pet.emote('corazon', 1);
    } else if (it.tipo === 'corazon') {
      vidas = Math.min(3, vidas + 1); J.hud.vidas(vidas, 3); J.sfx.estrella(); J.confeti(tmp, 22, { vel: 2.6, colores: [0xff4f7a, 0xff8fb8, 0xffffff] }); J.flota(tmp.set(it.x, 1.4, it.z), '¡Vida extra!', { color: '#ff8fb8', size: 28 }); pet.festejar(1.2, 'corazon');
    }
  };
  const nuevoItem = (tipo) => {
    let p = null; for (let k = 0; k < 12; k++) { p = alAzar(0.35); if (p.distanceTo(P) > 0.9 && !peligros.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < h.r + 0.4)) break; }
    items.push({ tipo, x: p.x, z: p.z, y: tipo === 'sol' ? 0.38 : 3.6, vida: tipo === 'sol' ? rnd(5.5, 7) : 9, edad: 0, vivo: true, ph: rnd(0, 6) });
  };
  let destello = 0;
  const terminar = () => {
    if (J.terminado) return;
    const p = J.puntos, vivo = vidas > 0;
    J.terminar(p, { titulo: vivo ? (golpes === 0 ? '¡Ni una gota!' : '¡Aguantaste la tormenta!') : p >= 140 ? '¡Qué aguante!' : '¡Te empapaste!', sub: `${soles} solcitos · ${casi} por poquito${plics ? ` · ${plics} plic` : ''}` });
  };
  const salirSol = () => {
    if (fase !== 'juego') return;
    fase = 'sol'; peligros.length = 0; const bonus = 10 + vidas * 5; J.sumar(bonus);
    J.banner('¡Salió el sol!', { sub: `+${bonus} por aguantar la tormenta`, color: '#ffe27a', ms: 2200 }); J.sfx.fanfarria(); J.sfx.aplausos(1.4);
    pet.festejar(3, 'estrella'); J.confeti(tmp.set(P.x, 1.6, P.z), 50, { vel: 4 }); arcoiris.visible = true;
    J.timeout(terminar, 2800);
  };
  J.dbg = {
    estado: () => ({ vidas, t: +tJ.toFixed(1), puntos: J.puntos, peligros: peligros.length, fase, soles, casi, golpes, plics }),
    k: () => ({ x: GAN_X, z: GAN_Z }),
    objetivo: () => ({ x: O.x, z: O.z }),
    // el lugar más seguro cerca (para el bot de pruebas); "errar" imita los reflejos de una persona
    seguro: (errar = false) => {
      let mejor = null, mc = 1e9;
      const prueba = (x, z) => {
        tmp2.set(x, 0, z); enArena(tmp2, 0.2); let c = Math.hypot(tmp2.x - P.x, tmp2.z - P.z) * 1.2;
        for (const h of peligros) { if (h.espera > 0 || (errar && h.visto < 0.4)) continue; const dd = Math.hypot(tmp2.x - h.x, tmp2.z - h.z), m = h.r + PET_R + 0.22 - dd; if (m > 0) c += (30 + m * 40) * (h.t < 1.8 ? 1 : 0.3); }
        for (const it of items) if (it.vivo && it.y < 1) { const dd = Math.hypot(tmp2.x - it.x, tmp2.z - it.z); c -= Math.max(0, 1.6 - dd) * (it.tipo === 'sol' ? 4 : 7); }
        if (errar) c += rnd(0, 2.5);
        if (c < mc) { mc = c; mejor = { x: tmp2.x, z: tmp2.z }; }
      };
      prueba(P.x, P.z);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; prueba(P.x + Math.cos(a) * 0.6, P.z + Math.sin(a) * 0.6); prueba(P.x + Math.cos(a) * 1.25, P.z + Math.sin(a) * 1.25); }
      for (let k = 0; k < 10; k++) { const p = alAzar(0.3); prueba(p.x, p.z); }
      return mejor;
    },
  };

  // ---------------- entrada: arrastrar en cualquier parte (como un panel táctil)
  J.input({
    move(ev) { if (fase !== 'juego') return; O.x += (ev.x - ev.px) * GAN_X; O.z += (ev.y - ev.py) * GAN_Z; enArena(O, 0.15); },
  });

  // ---------------- bucle
  const cam = J.cam; cam.p.set(0, 6.0, 5.9); cam.m.set(0, 0.85, -0.9);
  const update = (dt) => {
    tJ += dt; const d = dif();
    inv = Math.max(0, inv - dt); casiT -= dt; rachaT -= dt; if (rachaT <= 0 && racha) { racha = 0; J.hud.combo(0); }
    if (fase === 'juego') {
      segT -= dt; if (segT <= 0) { segT = 1; J.sumar(1); }
      // patrones del Nubarrón
      sigPat -= dt; if (sigPat <= 0) { const k = elegirPatron(); ultimoPat = k; const dur = PATRONES[k](); sigPat = dur + lerp(1.25, 0.6, d); aplasta = 1; J.polvo(tmp.set(nube.position.x, NUBE_Y - 0.4, NUBE_Z + 0.3), 5, { colores: [0xc8d0e6, 0xe6ebf6], vel: 1.0, tam: 0.2 }); }
      // premios
      solT -= dt; if (solT <= 0) { solT = rnd(1.7, 2.5); if (items.filter((i) => i.tipo === 'sol' && i.vivo).length < 3) nuevoItem('sol'); }
      if (paraguasEn.length && tJ >= paraguasEn[0]) { paraguasEn.shift(); if (escudo <= 0 && !items.some((i) => i.tipo === 'paraguas' && i.vivo)) nuevoItem('paraguas'); }
      if (corazonEn.length && tJ >= corazonEn[0]) { corazonEn.shift(); if (vidas < 3) nuevoItem('corazon'); }
    }
    // movimiento de tu JBuddy
    tmp.set(O.x - P.x, 0, O.z - P.z); const dist = tmp.length(), vd = Math.min(VMAX, dist * 10);
    if (dist > 1e-3) tmp.multiplyScalar(vd / dist); else tmp.set(0, 0, 0);
    if (fase !== 'juego') tmp.set(0, 0, 0);
    vel.lerp(tmp, 1 - Math.exp(-16 * dt)); P.addScaledVector(vel, dt); enArena(P, 0.15);
    const sp = Math.hypot(vel.x, vel.z);
    if (sp > 0.45) { pet.correr(true, clamp(sp / 2.6, 0.8, 1.7)); pet.yaw = Math.atan2(vel.x, vel.z); } else { pet.correr(false); if (fase === 'juego') pet.yaw = Math.atan2(camera.position.x - P.x, camera.position.z - P.z) * 0.6; }
    pet.inclZ = clamp(-vel.x * 0.04, -0.18, 0.18);
    pet.grupo.position.set(P.x, 0, P.z);
    pet.grupo.visible = inv > 0 && fase === 'juego' ? Math.floor(tJ * 14) % 2 === 0 : true;
    tmp.set(nube.position.x, NUBE_Y - 0.3, NUBE_Z + 0.6); pet.mirarA(sp < 0.45 && fase !== 'fin' ? tmp : null);
    // charcos: salpica al pisarlos corriendo
    charcoT -= dt;
    if (sp > 1.2 && charcoT <= 0) for (const c of charcos) if (Math.hypot(c.x - P.x, c.z - P.z) < c.r * c.sx) { charcoT = 0.22; J.gotas(tmp.set(P.x, 0.08, P.z), 6, { vel: 1.8 }); J.sfx.splash(0.25); break; }
    // peligros
    for (let i = peligros.length - 1; i >= 0; i--) {
      const h = peligros[i];
      if (h.espera > 0) { h.espera -= dt; continue; }
      h.visto += dt; h.t -= dt;
      if (h.t <= 0 && !h.hecho) { h.hecho = true; impacto(h); }
      if (h.hecho) { if (h.quemado > 0) h.quemado -= dt; else peligros.splice(i, 1); }
    }
    // rebotes del granizo
    for (let i = caidos.length - 1; i >= 0; i--) { const c = caidos[i]; c.vida -= dt; c.vy -= 12 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; if (c.y < 0.1) { c.y = 0.1; c.vy = Math.abs(c.vy) * 0.45; c.vx *= 0.7; c.vz *= 0.7; } if (c.vida <= 0) caidos.splice(i, 1); }
    // premios
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.edad += dt; it.vida -= dt;
      if (it.tipo !== 'sol' && it.y > 0.55) it.y = Math.max(0.55, it.y - dt * 1.6);
      if (it.vivo && fase === 'juego' && it.y < 1.2 && Math.hypot(it.x - P.x, it.z - P.z) < 0.5) juntar(it);
      if (!it.vivo || it.vida <= 0) items.splice(i, 1);
    }
    escudo = Math.max(0, escudo - dt);
    // la lluvia y el cielo acompañan la tormenta
    const tormenta = fase === 'sol' ? 0 : 0.25 + d * 0.75;
    uLl.uI.value = damp(uLl.uI.value, fase === 'sol' ? 0 : 0.3 + d * 0.7, 2, dt); uLl.uV.value = 0.12 + Math.sin(tJ * 0.4) * 0.08;
    if (lluviaSon) lluviaSon.set(uLl.uI.value * 0.07, 2600);
    solK = damp(solK, fase === 'sol' ? 1 : 0, 1.6, dt);
    const k = fase === 'sol' ? 0 : d;
    cielo.colores(CIELO.gris[0], CIELO.gris[1], CIELO.gris[2], k, CIELO.tormenta[0], CIELO.tormenta[1], CIELO.tormenta[2]);
    if (solK > 0.01) { const u = cielo.u; tmp.set(0, 0, 0); u.cA.value.lerp(cM.setHex(CIELO.sol[0], THREE.LinearSRGBColorSpace), solK); u.cM.value.lerp(cM.setHex(CIELO.sol[1], THREE.LinearSRGBColorSpace), solK); u.cB.value.lerp(cM.setHex(CIELO.sol[2], THREE.LinearSRGBColorSpace), solK); u.disco.value = solK; }
    scene.fog.color.copy(cNiebla0).lerp(cNieblaT, k).lerp(cNieblaS, solK);
    destello = Math.max(0, destello - dt * 4);
    J.renderer.toneMappingExposure = lerp(1.0, 0.8, k) + solK * 0.12 + destello * 0.45;
    J.hemi.intensity = lerp(0.95, 0.78, k) + solK * 0.15 + destello * 1.6; J.sol.intensity = lerp(1.5, 1.05, k) + solK * 1.4;
    J.sol.color.setHex(0xdfe6ff).lerp(cM.setHex(0xffe6c0), solK);
    matNube.color.setHex(0xffffff).lerp(cM.setHex(0x8790b0), tormenta * 0.85).lerp(cM.setHex(0xffffff), solK);
    matArco.opacity = solK * 0.62;
    if (lluviaSon && fase === 'sol' && uLl.uI.value < 0.02) { lluviaSon.parar(); lluviaSon = null; }
  };
  J.post = (dt) => {
    const t = J.t, d = dif();
    // Nubarrón: sigue a tu JBuddy de lejos, se infla antes de tirar y se ríe cuando te moja
    sopla = Math.max(0, sopla - dt); aplasta = Math.max(0, aplasta - dt * 3); risa = Math.max(0, risa - dt); rayoK = Math.max(0, rayoK - dt); enojo = damp(enojo, 0.45 + d * 0.4, 0.5, dt);
    if (fase === 'sol') { salida = Math.min(1, salida + dt * 0.45); nubeX = damp(nubeX, 3.2, 1.2, dt); }
    else nubeX = damp(nubeX, clamp(P.x * 0.45, -0.6, 0.6), 1.4, dt);
    const inflar = Math.min(1, sopla) * 0.1 + (rayoK > 0 ? 0.04 : 0);
    nube.position.set(nubeX, NUBE_Y + Math.sin(t * 1.3) * 0.06 + salida * 1.6 + (risa > 0 ? Math.abs(Math.sin(t * 22)) * 0.04 : 0), NUBE_Z);
    const s = NUBE_S * (1 + inflar + Math.sin(t * 2.1) * 0.015) * (1 - salida * 0.45);
    nube.scale.set(s * (1 + aplasta * 0.08), s * (1 - aplasta * 0.1), s);
    nube.rotation.z = Math.sin(t * 0.9) * 0.04 + (risa > 0 ? Math.sin(t * 18) * 0.05 : 0);
    const lx = clamp((P.x - nubeX) * 0.04, -0.06, 0.06), ly = fase === 'sol' ? 0.05 : -0.05;
    ojos.forEach((o) => {
      o.p.position.set(o.x0 + lx, 0.06 + ly, 0.82);
      const ceño = fase === 'sol' ? -0.25 : 0.12 + enojo * 0.4 - (risa > 0 ? 0.3 : 0);
      o.ceja.rotation.z = o.s * ceño; o.ceja.position.y = 0.38 - Math.max(0, ceño) * 0.06;
      const pp = 1 + inflar * 1.5; o.o.scale.set(0.19, 0.23 * (rayoK > 0 ? 0.6 : 1) * pp, 0.1);
    });
    matPupila.emissive.setHex(rayoK > 0 && Math.floor(t * 12) % 2 ? 0xffd23c : 0x000000);
    const sonrie = fase === 'sol' || risa > 0;
    boca.rotation.z = sonrie ? Math.PI : 0; boca.scale.set(1, sonrie ? (risa > 0 ? 1.5 : 1) : 0.8, 1); boca.position.y = sonrie ? -0.14 : -0.26;
    mejillas.forEach((m) => m.scale.setScalar(Math.max(0.01, Math.min(1, sopla) + (fase === 'sol' ? 0.8 : 0) + (risa > 0 ? 0.6 : 0))));
    // girasoles y ropa
    const caida = fase === 'sol' ? -0.35 : 0.2 + d * 0.9;
    girasoles.forEach((o, i) => { o.k = damp(o.k ?? 0.2, caida, 1.2, dt); dO.position.set(o.x, o.h, o.z); dO.rotation.set(o.k + Math.sin(t * 1.4 + o.ph) * 0.05, Math.sin(t * 0.5 + o.ph) * 0.1, Math.sin(t * 1.1 + o.ph) * 0.04); dO.scale.setScalar(1); dO.updateMatrix(); iCab.setMatrixAt(i, dO.matrix); });
    iCab.instanceMatrix.needsUpdate = true;
    const vto = fase === 'sol' ? 0.3 : 0.6 + d * 0.8;
    ropa.forEach((o, i) => { dO.position.set(o.x, o.y, -5.4); dO.rotation.set(Math.sin(t * 2.3 + i * 1.7) * 0.22 * vto - 0.08 * vto, 0, Math.sin(t * 1.7 + i) * 0.06 * vto); dO.scale.setScalar(o.s); dO.updateMatrix(); iRopa.setMatrixAt(i, dO.matrix); });
    iRopa.instanceMatrix.needsUpdate = true;
    // marcas del piso
    nMk = 0;
    for (const h of peligros) {
      if (h.espera > 0) continue;
      const T = TIPO[h.tipo];
      if (!h.hecho) {
        const k = clamp(1 - h.t / h.aviso, 0, 1), pulso = 0.85 + 0.15 * Math.sin(t * (10 + k * 14));
        if (h.tipo === 'rayo') { marca(h.x, h.z, h.r, 2, (0.55 + k * 0.45) * pulso, 0xffd23c); marca(h.x, h.z, h.r * (1.35 - k * 0.35), 1, 0.9 * pulso, 0xfff3a0); }
        else { marca(h.x, h.z, h.r * (0.5 + k * 0.6), 0, 0.35 + k * 0.45, 0x1c2440); marca(h.x, h.z, h.r * (1.6 - k * 0.6), 1, (0.5 + k * 0.5) * pulso, T.color); }
      } else if (h.quemado > 0) marca(h.x, h.z, h.r * 0.75, 0, Math.min(1, h.quemado) * 0.7, 0x3a2a20);
    }
    for (const it of items) if (it.vivo) { const parp = it.vida < 1.5 ? (Math.floor(t * 8) % 2 ? 0.25 : 1) : 1; marca(it.x, it.z, it.tipo === 'sol' ? 0.34 : 0.45, 1, 0.75 * parp, it.tipo === 'sol' ? 0xffd23c : it.tipo === 'paraguas' ? 0xff8fb8 : 0xff4f7a); marca(it.x, it.z, 0.24, 0, 0.35, 0x1c2440); }
    if (escudo > 0) marca(P.x, P.z, 0.48, 1, 0.6, 0xff8fb8);
    iMk.count = nMk; iMk.instanceMatrix.needsUpdate = true; iMk.instanceColor.needsUpdate = true; aMk.needsUpdate = true;
    // lo que cae
    let ng = 0, nr = 0;
    for (const h of peligros) {
      if (h.espera > 0 || h.hecho || h.tipo === 'rayo' || h.t > CAIDA * (h.tipo === 'goton' ? 1.3 : 1)) continue;
      const tc = CAIDA * (h.tipo === 'goton' ? 1.3 : 1), u = clamp(h.t / tc, 0, 1), y = (NUBE_Y - 0.25) * Math.pow(u, 1.6) + 0.1;
      dO.position.set(h.x, y, h.z); dO.rotation.set(0, 0, 0);
      if (h.tipo === 'granizo') { if (nr < 16) { dO.rotation.set(t * 5, t * 3, 0); dO.scale.setScalar(0.15); dO.updateMatrix(); iGran.setMatrixAt(nr++, dO.matrix); } }
      else if (ng < 24) { const g = h.tipo === 'goton' ? 0.5 : 0.17; dO.scale.set(g, g * 1.25, g); dO.updateMatrix(); iGota.setMatrixAt(ng++, dO.matrix); }
    }
    for (const c of caidos) if (nr < 16) { dO.position.set(c.x, c.y, c.z); dO.rotation.set(t * 7, t * 4, 0); dO.scale.setScalar(c.s * Math.min(1, c.vida * 3)); dO.updateMatrix(); iGran.setMatrixAt(nr++, dO.matrix); }
    iGota.count = ng; iGran.count = nr; iGota.instanceMatrix.needsUpdate = true; iGran.instanceMatrix.needsUpdate = true;
    bolts.forEach((b) => { if (b.t > 0) { b.t -= dt; b.g.visible = b.t > 0 && Math.floor(b.t * 40) % 3 !== 0; } else b.g.visible = false; });
    // charcos
    let nc = 0;
    for (let i = charcos.length - 1; i >= 0; i--) { const c = charcos[i]; c.vida += dt * (fase === 'sol' ? 3 : 1); if (c.vida > c.dur) { charcos.splice(i, 1); } }
    for (const c of charcos) { const k = Math.min(1, c.vida * 4) * Math.min(1, (c.dur - c.vida) / 1.5); dO.position.set(c.x, 0.006, c.z); dO.rotation.set(0, c.ry, 0); dO.scale.set(c.r * c.sx * k, 1, c.r * k); dO.updateMatrix(); iCh.setMatrixAt(nc++, dO.matrix); }
    iCh.count = nc; iCh.instanceMatrix.needsUpdate = true;
    if (nc && Math.random() < dt * 3 * uLl.uI.value) { const c = charcos[(Math.random() * nc) | 0]; J.onda(tmp.set(c.x + rnd(-0.1, 0.1), 0.02, c.z + rnd(-0.1, 0.1)), { color: 0xe6f4ff, r: 0.25, dur: 0.5, suelo: true }); }
    // premios que giran
    let ns = 0;
    for (const it of items) {
      if (!it.vivo) continue;
      const aparece = Math.min(1, it.edad * 4), parp = it.vida < 1.5 && Math.floor(t * 8) % 2 ? 0.0001 : 1;
      if (it.tipo === 'sol' && ns < 4) { dO.position.set(it.x, it.y + Math.sin(t * 3 + it.ph) * 0.07, it.z); dO.rotation.set(-0.62, Math.sin(t * 2 + it.ph) * 0.35, Math.sin(t * 1.6 + it.ph) * 0.3); dO.scale.setScalar(aparece * parp * (1.05 + Math.sin(t * 6 + it.ph) * 0.06)); dO.updateMatrix(); iSol.setMatrixAt(ns++, dO.matrix); }
      if (it.tipo === 'paraguas') { paraguasItem.position.set(it.x + Math.sin(t * 2.2) * (it.y > 0.6 ? 0.25 : 0), it.y + 0.35 + Math.sin(t * 2.5) * 0.05, it.z); paraguasItem.rotation.set(Math.sin(t * 2.2) * 0.25, t * 1.2, 0); paraguasItem.scale.setScalar(0.75 * parp); }
      if (it.tipo === 'corazon') { corazon.position.set(it.x, it.y + 0.2 + Math.sin(t * 3) * 0.06, it.z); corazon.rotation.set(0, t * 2.5, 0); corazon.scale.setScalar(1.2 * parp * aparece); }
    }
    iSol.count = ns; iSol.instanceMatrix.needsUpdate = true;
    paraguasItem.visible = items.some((i) => i.vivo && i.tipo === 'paraguas'); corazon.visible = items.some((i) => i.vivo && i.tipo === 'corazon');
    // paraguas de tu JBuddy
    if (escudo > 0) { const g = paraguasPet.userData.golpe || 0; paraguasPet.userData.golpe = Math.max(0, g - dt); paraguasPet.scale.setScalar(Math.min(0.85, paraguasPet.scale.x + dt * 5) * (1 - g * 0.6)); paraguasPet.visible = escudo > 1.5 || Math.floor(t * 8) % 2 === 0; paraguasPet.rotation.y = t * 0.8; }
    else paraguasPet.visible = false;
    // cámara: sigue un poco a tu JBuddy; al salir el sol mira al cielo
    const mira = fase === 'sol' ? solK : 0;
    cam.p.x = damp(cam.p.x, P.x * 0.38, 3, dt); cam.p.y = damp(cam.p.y, 6.0 - mira * 2.4, 2, dt); cam.p.z = damp(cam.p.z, 5.9 + P.z * 0.12 + mira * 0.9, 3, dt);
    cam.m.x = damp(cam.m.x, P.x * 0.5, 3, dt); cam.m.y = damp(cam.m.y, 0.85 + mira * 2.6, 2, dt); cam.m.z = damp(cam.m.z, -0.9 + P.z * 0.2 - mira * 3, 3, dt);
  };
  J.hud.vidas(3, 3);
  return J.arrancar(update, {
    alEmpezar: () => {
      J.reloj(DUR, salirSol);
      lluviaSon = J.sfx.bucle({ filtro: 'highpass', freq: 2600, q: 0.4 });
      J.hud.ayuda('Arrastrá para moverte', 2200);
    },
  });
}
