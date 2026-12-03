// Bolos de juguete: lanzá la bola por la pista con un envión hacia arriba. 3 rondas de 2 tiros.
import { crearBase, THREE, V3, clamp, rnd, damp } from './base.js';

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'bolos', titulo: 'Bolos de juguete',
    ayuda: 'Arrastrá la bola para ubicarla y soltala con un envión hacia arriba. ¡Tirá los 10 bolos! 3 rondas, 2 tiros cada una.',
    fondo: 0xf6e3cf, fov: 60, plataFn: (p) => p,
  });
  const { scene, camera } = J;
  J.fondoDegradado('#ffeedd', '#f4d6bd');
  camera.position.set(0, 4.8, 9.2); camera.lookAt(0, 0, -2);
  J.sombra(0, 0, -2, 10, 30);

  // ---- escenario ----
  const LANE_W = 1.0, GUT = 1.38, Z0 = 5.2, Z1 = -9.6;
  const madera = J.mat(0xe9b97a, 0.45), maderaOsc = J.mat(0xb98250, 0.5), canal = J.mat(0xa5766a, 0.8);
  const largo = Z0 - Z1, zc = (Z0 + Z1) / 2;
  J.malla(new THREE.BoxGeometry(LANE_W * 2, 0.2, largo), madera, 0, -0.1, zc);
  [-1, 1].forEach((s) => {
    J.malla(new THREE.BoxGeometry(GUT - LANE_W, 0.1, largo), canal, s * (GUT + LANE_W) / 2, -0.17, zc);
    J.malla(new THREE.BoxGeometry(0.22, 0.34, largo), J.mat(0xff8fb8, 0.5), s * (GUT + 0.11), 0.0, zc);
  });
  // piso de la habitación y alfombra
  J.malla(new THREE.PlaneGeometry(40, 40), J.mat(0xf3dcc0, 0.9), 0, -0.34, -2).rotation.x = -Math.PI / 2;
  // puntos guía de la pista
  const dot = new THREE.CylinderGeometry(0.05, 0.05, 0.005, 10), dm = J.mat(0x8a5a3c, 0.6);
  for (let i = 0; i < 7; i++) J.malla(dot, dm, (i - 3) * 0.28, 0.003, 2.6, { cast: false });
  J.malla(new THREE.BoxGeometry(LANE_W * 2, 0.012, 0.06), J.mat(0xd0584e, 0.5), 0, 0.004, Z0 - 1.2, { cast: false });
  // fondo: cojín y bloques de juguete
  J.malla(new THREE.BoxGeometry(5.2, 1.4, 0.6), J.mat(0xffa5c8, 0.9), 0, 0.5, Z1 - 0.3);
  const bl = [[-2.6, -7.5, 0xffe27a], [2.9, -6, 0x8ad3ff], [-2.9, -2.5, 0x8fe3c3], [3.3, -9, 0xc4b0ff], [-3.3, -10.2, 0xff8fc2]];
  bl.forEach(([x, z, c], i) => { const m = J.malla(new THREE.BoxGeometry(0.9, 0.9, 0.9), J.mat(c, 0.55), x, 0.12, z); m.rotation.y = i * 0.7; });

  // ---- bolos instanciados ----
  const perfil = [[0, 0], [0.07, 0], [0.095, 0.03], [0.11, 0.12], [0.1, 0.22], [0.065, 0.32], [0.055, 0.4], [0.07, 0.46], [0.075, 0.52], [0.06, 0.57], [0.025, 0.59], [0, 0.59]].map(([x, y]) => new THREE.Vector2(x, y));
  const geoPin = new THREE.LatheGeometry(perfil, 16); geoPin.scale(1.3, 1.3, 1.3);
  const geoBanda = new THREE.TorusGeometry(0.0865, 0.018, 6, 16); geoBanda.rotateX(Math.PI / 2);
  const iPin = new THREE.InstancedMesh(geoPin, J.mat(0xfffaf2, 0.35), 10);
  const iBanda = new THREE.InstancedMesh(geoBanda, J.mat(0xe0504f, 0.4), 20);
  [iPin, iBanda].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  const pins = [];
  for (let r = 0, k = 0; r < 4; r++) for (let c = 0; c <= r; c++, k++) pins.push({ hx: (c - r / 2) * 0.5, hz: -6.2 - r * 0.44, x: 0, z: 0, vx: 0, vz: 0, estado: 0, tilt: 0, dx: 0, dz: -1, hundido: 0, vis: 1 });
  const dm_ = new THREE.Object3D(), qa = new THREE.Quaternion(), ax = V3();
  function pinMatrices() {
    pins.forEach((p, i) => {
      dm_.position.set(p.x, -p.hundido, p.z);
      if (p.tilt > 0) {
        ax.set(p.dz, 0, -p.dx).normalize(); qa.setFromAxisAngle(ax, p.tilt * Math.PI / 2);
        dm_.quaternion.copy(qa); dm_.position.y += Math.sin(p.tilt * Math.PI / 2) * 0.14 - p.hundido; dm_.position.x += p.dx * p.tilt * 0.15; dm_.position.z += p.dz * p.tilt * 0.15;
      } else dm_.quaternion.identity();
      dm_.scale.setScalar(p.vis);
      dm_.updateMatrix(); iPin.setMatrixAt(i, dm_.matrix);
      // bandas rojas: dos alturas, giran con el bolo
      [0.47, 0.56].forEach((h, j) => {
        const o = new THREE.Object3D(); o.position.set(0, h, 0); o.scale.set(j ? 0.88 : 1.1, 1, j ? 0.88 : 1.1); o.updateMatrix();
        const m = dm_.matrix.clone().multiply(o.matrix); iBanda.setMatrixAt(i * 2 + j, m);
      });
    });
    iPin.instanceMatrix.needsUpdate = iBanda.instanceMatrix.needsUpdate = true;
  }
  function reponer(todos) {
    pins.forEach((p) => {
      if (todos || p.estado === 0) { p.x = p.hx; p.z = p.hz; p.vx = p.vz = 0; p.estado = 0; p.tilt = 0; p.hundido = 0; p.vis = 1; }
      else p.vis = 0;
    });
  }
  reponer(true); pinMatrices();

  // ---- bola ----
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g2 = cv.getContext('2d');
  g2.fillStyle = '#46b5e8'; g2.fillRect(0, 0, 256, 128);
  ['#ffe27a', '#ff8fc2', '#ffffff'].forEach((c, i) => { g2.fillStyle = c; g2.fillRect(0, 14 + i * 34, 256, 14); });
  const bTex = new THREE.CanvasTexture(cv); bTex.colorSpace = THREE.SRGBColorSpace;
  const bola = J.malla(new THREE.SphereGeometry(0.24, 24, 16), J.mat(0xffffff, 0.2, 0, { map: bTex }), 0, 0.24, 4.2);
  const B = { x: 0, z: 4.2, vx: 0, vz: 0, estado: 'quieta', y: 0.2, canal: false };
  const bolaR = 0.24;
  // flechas de ayuda
  const flecha = new THREE.Group(); scene.add(flecha);
  const fm = J.mat(0xffffff, 0.4, 0, { transparent: true, opacity: 0.9 });
  for (let i = 0; i < 3; i++) { const gg = new THREE.CircleGeometry(0.17, 3); gg.rotateZ(Math.PI / 2); gg.rotateX(-Math.PI / 2); const c = J.malla(gg, fm, 0, 0.03, -i * 0.42, { cast: false, recv: false }); flecha.add(c); }

  // ---- mascota ----
  const pet = await J.cargarMascota({ alto: 1.25, anim: null });
  pet.grupo.position.set(1.95, -0.34, -0.6); pet.grupo.rotation.y = -0.5;

  // ---- estado del juego ----
  let ronda = 1, tiro = 1, fase = 'apuntar', espera = 0, derribadosRonda = 0, ultimo = 0, tCam = 9.2, primerTiro = true;
  const info = () => J.hud.info(`Ronda ${ronda} de 3 · Tiro ${tiro} de 2`);
  info();

  const lim = (x) => clamp(x, -LANE_W + 0.25, LANE_W - 0.25);
  J.input({
    down(p) { if (fase !== 'apuntar') return; const r = J.rayo(p, 0.24); if (r) B.x = lim(r.x); },
    move(p) { if (fase !== 'apuntar') return; const r = J.rayo(p, 0.24); if (r) B.x = lim(r.x); },
    up(p) {
      if (fase !== 'apuntar') return;
      const subida = -p.vy;
      if (subida < 450 || p.dist < 30) { J.hud.toast('¡Soltala con un envión hacia arriba!', 1100); return; }
      const v = clamp(6.5 + subida / 320, 7, 13.5);
      const ang = clamp(p.vx / subida * 0.9, -0.4, 0.4);
      B.vz = -v * Math.cos(ang); B.vx = v * Math.sin(ang);
      B.estado = 'rueda'; B.canal = false; fase = 'rueda'; espera = 0; primerTiro = false; flecha.visible = false;
      J.sfx.whoosh();
    },
  });

  function sacar2D(a, b, ra, rb, ma, mb, rest) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = ra + rb;
    if (d >= m || d < 1e-5) return 0;
    const nx = dx / d, nz = dz / d, ov = m - d;
    a.x -= nx * ov * mb / (ma + mb); a.z -= nz * ov * mb / (ma + mb); b.x += nx * ov * ma / (ma + mb); b.z += nz * ov * ma / (ma + mb);
    const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rv >= 0) return 0;
    const j = -(1 + rest) * rv / (1 / ma + 1 / mb);
    a.vx -= j * nx / ma; a.vz -= j * nz / ma; b.vx += j * nx / mb; b.vz += j * nz / mb;
    return -rv;
  }
  function derribar(p, dx, dz) {
    if (p.estado) return;
    p.estado = 1; const l = Math.hypot(dx, dz) || 1; p.dx = dx / l; p.dz = dz / l;
  }

  function resolverTiro() {
    const caidos = pins.filter((p) => p.estado !== 0).length;
    const nuevos = caidos - derribadosRonda; derribadosRonda = caidos;
    let pts = nuevos;
    let msg = nuevos === 0 ? '¡Uy, ninguno!' : `${nuevos} bolo${nuevos > 1 ? 's' : ''}`;
    if (caidos === 10 && tiro === 1) { pts += 10; msg = '¡PLENO!'; } else if (caidos === 10) { pts += 5; msg = '¡Semipleno!'; }
    J.sumar(pts); J.hud.toast(msg, 1300);
    if (nuevos >= 7 || caidos === 10) { pet.festejar(); J.sfx.bien(); J.confeti(V3(2.0, 1.8, 1.6), 40); J.chispas(V3(0, 0.6, -6.8), 18, { vel: 4 }); }
    else if (nuevos === 0) { pet.entristecer(); J.sfx.mal(); }
    else J.sfx.moneda();
    if (caidos === 10 || tiro === 2) {
      if (ronda === 3) { fase = 'fin'; espera = 1.8; return; }
      ronda++; tiro = 1; derribadosRonda = 0; fase = 'barrer'; espera = 1.1; reponerTodos = true;
    } else { tiro = 2; fase = 'barrer'; espera = 1.0; reponerTodos = false; }
  }
  let reponerTodos = true;

  function reiniciarBola() { B.x = 0; B.z = 4.2; B.vx = B.vz = 0; B.y = 0.24; B.estado = 'quieta'; bola.visible = true; bola.scale.setScalar(1); bola.position.set(0, 0.24, 4.2); }

  J.lanzar = (x, v, ang = 0) => { B.x = x; B.vz = -v * Math.cos(ang); B.vx = v * Math.sin(ang); B.estado = 'rueda'; B.canal = false; fase = 'rueda'; espera = 0; primerTiro = false; flecha.visible = false; };
  J.estado = () => ({ fase, ronda, tiro, caidos: pins.filter((p) => p.estado).length, bx: +B.x.toFixed(2), bz: +B.z.toFixed(1), bvx: +B.vx.toFixed(1), canal: B.canal });
  let movimiento = 0;
  function fisica(dt) {
    // bola
    if (B.estado === 'rueda') {
      B.x += B.vx * dt; B.z += B.vz * dt;
      if (!B.canal && Math.abs(B.x) > LANE_W + 0.02 && B.z < Z0 - 1.3) { B.canal = true; B.vx = 0; }
      if (B.canal) { B.y = damp(B.y, 0.05, 14, dt); B.x = damp(B.x, Math.sign(B.x) * (GUT + LANE_W) / 2, 10, dt); }
      bola.position.set(B.x, B.y, B.z);
      const d = Math.hypot(B.vx, B.vz) * dt;
      bola.rotation.x -= d / bolaR;
      // choque con bolos
      if (!B.canal) pins.forEach((p) => {
        if (p.vis === 0 || p.hundido > 0.05) return;
        const bb = { x: B.x, z: B.z, vx: B.vx, vz: B.vz };
        const imp = sacar2D(bb, p, bolaR, p.estado ? 0.26 : 0.14, 4, 0.5, 0.55);
        if (imp > 0) {
          B.x = bb.x; B.z = bb.z; B.vx = bb.vx; B.vz = bb.vz;
          derribar(p, p.vx || 0.01, p.vz || -1); J.sfx.golpe(); J.sacudir(0.05, 0.2); J.chispas(V3(p.x, 0.4, p.z), 4, { vel: 2 });
        }
      });
      if (B.z < Z1 - 0.3 || (B.z < -7.5 && Math.hypot(B.vx, B.vz) < 0.8)) { B.estado = 'fuera'; bola.visible = false; }
    }
    // bolos
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      if (p.vis === 0) continue;
      p.x += p.vx * dt; p.z += p.vz * dt;
      const sp = Math.hypot(p.vx, p.vz); movimiento = Math.max(movimiento, sp);
      p.vx *= Math.exp(-(p.estado ? 1.6 : 7) * dt); p.vz *= Math.exp(-(p.estado ? 1.6 : 7) * dt);
      if (p.estado) {
        if (p.tilt < 1) p.tilt = Math.min(1, p.tilt + dt * 3.2);
        if (p.z < Z1 + 0.9 || Math.abs(p.x) > GUT - 0.1) p.hundido = Math.min(0.7, p.hundido + dt * 1.2);
      }
      for (let j = i + 1; j < pins.length; j++) {
        const o = pins[j]; if (o.vis === 0) continue;
        const ra = p.estado ? 0.24 : 0.14, rb = o.estado ? 0.24 : 0.14;
        const imp = sacar2D(p, o, ra, rb, 1, 1, 0.5);
        if (imp > 0.5) { if (!p.estado && sp > 0.4) derribar(p, p.vx, p.vz); if (!o.estado) derribar(o, o.vx || (o.x - p.x), o.vz || (o.z - p.z)); J.sfx.madera(); }
        else if (imp > 0.15 && !o.estado) { /* roce suave */ }
      }
    }
  }
  J.arrancar((dt) => {
    movimiento = 0;
    const n = Math.ceil(dt / 0.01); for (let k = 0; k < n; k++) fisica(dt / n);
    pinMatrices();
    if (fase === 'rueda') {
      espera += dt;
      if ((B.estado === 'fuera' || espera > 7) && movimiento < 0.25) { fase = 'espera'; espera = 0.9; }
      else if (B.estado === 'fuera') espera += dt;
    } else if (fase === 'espera') { espera -= dt; if (espera <= 0) resolverTiro(); }
    else if (fase === 'barrer') {
      espera -= dt;
      if (espera <= 0) { reponer(reponerTodos); if (reponerTodos) derribadosRonda = 0; reiniciarBola(); fase = 'apuntar'; info(); }
    } else if (fase === 'fin') { espera -= dt; if (espera <= 0) { fase = 'listo'; J.terminar(J.puntos, { titulo: J.puntos >= 40 ? '¡Campeón de bolos!' : '¡Buena partida!' }); } }
    // cámara: acompaña la bola un poquito
    const objetivo = fase === 'rueda' && B.estado === 'rueda' ? 7.6 : 9.2;
    tCam = damp(tCam, objetivo, 2.5, dt); camera.position.z = tCam;
    camera.lookAt(0, 0, -2);
  }, {});
  J.post = (dt, t) => {
    if (fase === 'apuntar') {
      bola.position.set(B.x, 0.24, B.z); flecha.visible = primerTiro;
      flecha.position.set(B.x, 0.2, B.z - 0.7 - (Math.sin(t * 4) * 0.5 + 0.5) * 0.4);
    }
    if (!J.jugando) camera.lookAt(0, 0, -2);
  };
  return J.fin;
}
