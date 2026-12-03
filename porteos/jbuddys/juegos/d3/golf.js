// Mini golf en casa: 3 hoyos armados con libros y almohadones sobre la alfombra. Tirá hacia atrás y soltá.
import { crearBase, THREE, V3, clamp, rnd, damp } from './base.js';

const IX = 1.35, IZ = 4.2; // medio ancho / medio largo interior de la cancha
const HOYOS = [
  { par: 2, tee: [0, 3.2], cup: [0, -3.2], paredes: [[-0.95, 0.2, 0.9, 0.3], [0.95, 0.2, 0.9, 0.3]], mov: null },
  { par: 3, tee: [-0.8, 3.2], cup: [0.8, -3.2], paredes: [[-0.45, 1.3, 1.8, 0.3], [0.45, -1.1, 1.8, 0.3]], mov: null },
  { par: 3, tee: [0.8, 3.2], cup: [-0.75, -3.25], paredes: [[0.45, 1.9, 0.5, 0.5], [0.35, -2.3, 1.6, 0.28]], mov: { z: -0.4, w: 1.0, d: 0.3, amp: 0.85, vel: 1.3 } },
];

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'golf', titulo: 'Mini golf en casa',
    ayuda: 'Arrastrá el dedo hacia atrás (como una gomera) y soltá para pegarle a la pelota. Cuanto más estirás, más fuerte. ¡Embocá en pocos golpes!',
    fondo: 0xf3e2cf, fov: 50, plataFn: (p) => Math.round(p * 1.25),
  });
  const { scene, camera } = J;
  J.fondoDegradado('#f6e7d6', '#efd6bd');
  camera.position.set(0, 12.6, 10.2); camera.lookAt(0, 0, -0.5);
  J.sombra(0, 0, 0, 9, 35);

  // ---- piso y alfombra ----
  const tablas = J.canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e9c79d' : '#e2bd90'; g.fillRect(i * 64, 0, 64, h); g.fillStyle = 'rgba(120,70,30,.22)'; g.fillRect(i * 64, 0, 2, h); } });
  tablas.wrapS = tablas.wrapT = THREE.RepeatWrapping; tablas.repeat.set(3, 3);
  const piso = J.malla(new THREE.PlaneGeometry(30, 30), J.mat(0xffffff, 0.55, 0, { map: tablas }), 0, -0.02, 0, { cast: false }); piso.rotation.x = -Math.PI / 2;
  const felpa = J.canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#6fcf9d'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,120,80'},.07)`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2 + rnd(0, 5)); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
  });
  const cancha = J.malla(new THREE.PlaneGeometry(IX * 2 + 0.4, IZ * 2 + 0.4), J.mat(0xffffff, 0.95, 0, { map: felpa }), 0, 0.0, 0, { cast: false }); cancha.rotation.x = -Math.PI / 2;
  const alfom = J.malla(new THREE.CircleGeometry(6.5, 48), J.mat(0xffc7de, 0.95), 0, -0.012, 0, { cast: false }); alfom.rotation.x = -Math.PI / 2;
  // almohadones decorativos
  [[-3.1, -3.6, 0xffe27a], [3.1, 2.6, 0x8ad3ff], [3.3, -2.4, 0xc4b0ff]].forEach(([x, z, c]) => { const m = J.malla(new THREE.CylinderGeometry(0.7, 0.75, 0.32, 20), J.mat(c, 0.9), x, 0.16, z); m.scale.set(1, 1, 1); });

  // ---- paredes (libros) instanciadas ----
  const MAXW = 160;
  const libros = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), J.mat(0xffffff, 0.5), MAXW);
  libros.castShadow = libros.receiveShadow = true; libros.frustumCulled = false; scene.add(libros);
  const paleta = [0xff8fb8, 0xffd36b, 0x8ad3ff, 0xb59cff, 0x7fdcb4, 0xffa27a, 0xfff0c9].map((c) => new THREE.Color(c));
  const dm = new THREE.Object3D();
  let nLib = 0, cajas = [];
  function libro(x, z, w, d, h, i) {
    dm.position.set(x, h / 2, z); dm.scale.set(w, h, d); dm.rotation.set(0, 0, 0); dm.updateMatrix();
    libros.setMatrixAt(nLib, dm.matrix); libros.setColorAt(nLib, paleta[i % paleta.length]); nLib++;
  }
  function pared(cx, cz, w, d, mov) {
    const caja = { min: V3(cx - w / 2, -1, cz - d / 2), max: V3(cx + w / 2, 1, cz + d / 2), cx, cz, w, d };
    cajas.push(caja);
    const largoX = w >= d, n = Math.max(1, Math.round((largoX ? w : d) / 0.42));
    if (mov) { mov.idx0 = nLib; mov.n = n; mov.largoX = largoX; }
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n - 0.5) * (largoX ? w : d), l = (largoX ? w : d) / n - 0.02;
      const h = 0.52 + ((i * 37) % 5) * 0.02;
      libro(cx + (largoX ? t : 0), cz + (largoX ? 0 : t), largoX ? l : w, largoX ? d : l, h, i + Math.abs(cx * 3 | 0));
    }
    return caja;
  }
  let movCaja = null, movInfo = null;
  function construirHoyo(h) {
    nLib = 0; cajas = []; movCaja = null; movInfo = null;
    // bordes
    pared(-IX - 0.15, 0, 0.3, IZ * 2 + 0.6); pared(IX + 0.15, 0, 0.3, IZ * 2 + 0.6);
    pared(0, -IZ - 0.15, IX * 2, 0.3); pared(0, IZ + 0.15, IX * 2, 0.3);
    h.paredes.forEach(([x, z, w, d]) => pared(x, z, w, d));
    if (h.mov) { movInfo = { ...h.mov }; movCaja = pared(0, h.mov.z, h.mov.w, h.mov.d, movInfo); }
    for (let i = nLib; i < MAXW; i++) { dm.scale.setScalar(0); dm.position.set(0, -5, 0); dm.updateMatrix(); libros.setMatrixAt(i, dm.matrix); }
    libros.instanceMatrix.needsUpdate = true; libros.instanceColor.needsUpdate = true;
  }
  function moverCaja(t) {
    const x = Math.sin(t * movInfo.vel) * movInfo.amp * (IX - movInfo.w / 2) / 0.85 * 0.85;
    const c = movCaja, dx = x - c.cx; c.cx = x; c.min.x += dx; c.max.x += dx;
    // actualizamos las instancias de esa caja
    for (let i = 0; i < movInfo.n; i++) {
      const idx = movInfo.idx0 + i, tt = ((i + 0.5) / movInfo.n - 0.5) * movInfo.w, l = movInfo.w / movInfo.n - 0.02, hh = 0.52 + ((i * 37) % 5) * 0.02;
      dm.position.set(x + tt, hh / 2, c.cz); dm.scale.set(l, hh, c.d); dm.updateMatrix(); libros.setMatrixAt(idx, dm.matrix);
    }
    libros.instanceMatrix.needsUpdate = true;
  }

  // ---- hoyo (taza + bandera) y tee ----
  const taza = J.malla(new THREE.CircleGeometry(0.19, 24), new THREE.MeshBasicMaterial({ color: 0x1f1530 }), 0, 0.012, 0, { cast: false, recv: false }); taza.rotation.x = -Math.PI / 2;
  const aroT = J.malla(new THREE.RingGeometry(0.19, 0.25, 24), J.mat(0xffffff, 0.6), 0, 0.01, 0, { cast: false, recv: false }); aroT.rotation.x = -Math.PI / 2;
  const mastil = J.malla(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), J.mat(0xffffff, 0.4), 0, 0.6, 0, { cast: true });
  const flag = new THREE.Mesh(new THREE.CircleGeometry(0.28, 3), new THREE.MeshStandardMaterial({ color: 0xff6f91, side: THREE.DoubleSide, roughness: 0.6 }));
  flag.position.set(0.15, 1.05, 0); flag.rotation.z = Math.PI; mastil.add(flag);
  const tee = J.malla(new THREE.CylinderGeometry(0.26, 0.28, 0.03, 20), J.mat(0xfff3b0, 0.6), 0, 0.016, 0, { cast: false });

  // ---- pelota ----
  const R = 0.11;
  const bola = J.malla(new THREE.SphereGeometry(R, 20, 14), J.mat(0xffffff, 0.2, 0, { emissive: 0x222222 }), 0, R, 0);
  const B = { x: 0, z: 0, vx: 0, vz: 0, mov: false, dentro: false, hundir: 0 };

  // ---- puntería ----
  const NPUNT = 16;
  const puntos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), NPUNT);
  puntos.frustumCulled = false; puntos.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(puntos);
  const cc = new THREE.Color();
  const mostrarPunt = (dirx, dirz, pw) => {
    const n = pw > 0 ? Math.max(3, Math.round(pw * NPUNT)) : 0;
    cc.setHSL(0.36 - 0.36 * pw, 0.9, 0.55);
    for (let i = 0; i < NPUNT; i++) {
      if (i < n) { dm.position.set(B.x + dirx * (0.3 + i * 0.28), 0.06, B.z + dirz * (0.3 + i * 0.28)); dm.scale.setScalar(1 - i / NPUNT * 0.35); puntos.setColorAt(i, cc); } else { dm.position.set(0, -5, 0); dm.scale.setScalar(0); }
      dm.updateMatrix(); puntos.setMatrixAt(i, dm.matrix);
    }
    puntos.instanceMatrix.needsUpdate = true; puntos.instanceColor.needsUpdate = true;
  };
  mostrarPunt(0, 0, 0);

  // ---- mascota ----
  const pet = await J.cargarMascota({ alto: 1.25 });
  pet.grupo.position.set(-2.45, 0, 1.3); pet.grupo.rotation.y = 0.75;

  // ---- estado ----
  let hoyo = 0, golpes = 0, fase = 'apuntar', esperaT = 0, total = 0, resultados = [];
  const info = () => J.hud.info(`Hoyo ${hoyo + 1} de 3 · Par ${HOYOS[hoyo].par} · Golpes ${golpes}`);
  function cargarHoyo(i) {
    hoyo = i; const h = HOYOS[i]; golpes = 0; fase = 'apuntar';
    construirHoyo(h);
    B.x = h.tee[0]; B.z = h.tee[1]; B.vx = B.vz = 0; B.mov = false; B.dentro = false; B.hundir = 0; bola.visible = true; bola.scale.setScalar(1);
    tee.position.set(h.tee[0], 0.016, h.tee[1]); taza.position.set(h.cup[0], 0.012, h.cup[1]); aroT.position.set(h.cup[0], 0.01, h.cup[1]); mastil.position.set(h.cup[0], 0.6, h.cup[1]);
    info();
  }
  cargarHoyo(0);

  const MAXV = 8.5;
  let apunta = null;
  J.input({
    down(p) { if (fase !== 'apuntar' || B.mov) return; apunta = { dx: 0, dy: 0, pw: 0 }; },
    move(p) {
      if (!apunta) return;
      const l = Math.hypot(p.dx, p.dy), pw = clamp(l / 150, 0, 1);
      apunta.dx = -p.dx / (l || 1); apunta.dy = -p.dy / (l || 1); apunta.pw = l < 14 ? 0 : pw;
      mostrarPunt(apunta.dx, apunta.dy, apunta.pw);
    },
    up(p) {
      if (!apunta) return; const a = apunta; apunta = null; mostrarPunt(0, 0, 0);
      if (a.pw <= 0 || fase !== 'apuntar') return;
      const v = MAXV * Math.pow(a.pw, 1.15) + 0.5;
      B.vx = a.dx * v; B.vz = a.dy * v; B.mov = true; golpes++; info();
      J.sfx.tono(260, 0.09, { tipo: 'triangle', vol: 0.2, hasta: 180 }); J.sfx.ruido(0.05, { freq: 2500, vol: 0.12 });
      pet.saltar(0.12);
    },
  });

  function colisionCaja(c) {
    const cx = clamp(B.x, c.min.x, c.max.x), cz = clamp(B.z, c.min.z, c.max.z);
    let dx = B.x - cx, dz = B.z - cz, d = Math.hypot(dx, dz);
    if (d >= R) return false;
    if (d < 1e-5) { // centro adentro: salir por el lado más cercano
      const ex = Math.min(B.x - c.min.x, c.max.x - B.x), ez = Math.min(B.z - c.min.z, c.max.z - B.z);
      if (ex < ez) { dx = B.x - c.cx > 0 ? 1 : -1; dz = 0; } else { dz = B.z - c.cz > 0 ? 1 : -1; dx = 0; }
      d = 1; B.x += dx * (R + 0.01); B.z += dz * (R + 0.01);
    } else { const ov = R - d; B.x += dx / d * ov; B.z += dz / d * ov; }
    const nx = dx / d, nz = dz / d, vn = B.vx * nx + B.vz * nz;
    if (vn < 0) { B.vx -= 1.72 * vn * nx; B.vz -= 1.72 * vn * nz; if (-vn > 0.7) { J.sfx.madera(); if (-vn > 2.5) J.chispas(V3(B.x, 0.3, B.z), 3, { vel: 1.5 }); } }
    return true;
  }

  function terminarHoyo(pts, msg) {
    resultados.push(golpes); J.sumar(pts); fase = 'espera'; esperaT = 1.9; J.hud.toast(msg, 1500);
  }
  function fisica(dt) {
    if (movCaja) { /* actualizado por tiempo */ }
    const sp = Math.hypot(B.vx, B.vz);
    if (sp > 0) {
      const dec = 3.0 * dt; const ns = Math.max(0, sp - dec) * Math.exp(-0.25 * dt);
      B.vx *= ns / sp; B.vz *= ns / sp;
    }
    B.x += B.vx * dt; B.z += B.vz * dt;
    cajas.forEach(colisionCaja);
    const h = HOYOS[hoyo], dc = Math.hypot(B.x - h.cup[0], B.z - h.cup[1]), s2 = Math.hypot(B.vx, B.vz);
    if (!B.dentro && dc < 0.2 && s2 < 3.6) {
      B.dentro = true; B.hundir = 0; B.x = h.cup[0]; B.z = h.cup[1]; B.vx = B.vz = 0;
    }
  }

  J.arrancar((dt, t) => {
    if (movCaja) moverCaja(t);
    if (fase === 'apuntar' || fase === 'rueda') {
      if (B.mov && !B.dentro) {
        const n = Math.ceil(dt / 0.008); for (let k = 0; k < n; k++) fisica(dt / n);
        if (!B.dentro && Math.hypot(B.vx, B.vz) < 0.08) { B.vx = B.vz = 0; B.mov = false; }
      }
      if (B.dentro) {
        B.hundir += dt * 3; bola.scale.setScalar(Math.max(0.01, 1 - B.hundir)); bola.position.set(B.x, R - B.hundir * 0.12, B.z);
        if (B.hundir >= 1 && fase !== 'espera') {
          const h = HOYOS[hoyo], dif = golpes - h.par;
          const pts = Math.max(1, 10 - dif * 3) + (golpes === 1 ? 5 : 0);
          const msg = golpes === 1 ? '¡HOYO EN UNO!' : dif < 0 ? `¡Birdie! +${pts}` : dif === 0 ? `¡Par! +${pts}` : `Hoyo en ${golpes} · +${pts}`;
          J.sfx.bien(); J.confeti(V3(h.cup[0], 1, h.cup[1]), 36, { vel: 4 });
          if (dif <= 0) pet.festejar(); else pet.saltar(0.2);
          terminarHoyo(pts, msg);
        }
      } else if (!B.mov && golpes >= 6) { J.sfx.mal(); pet.entristecer(); terminarHoyo(0, '¡Muchos golpes! Pasamos al siguiente'); }
      if (!B.dentro) bola.position.set(B.x, R, B.z);
      if (B.mov) { bola.rotation.z -= B.vx * dt / R; bola.rotation.x += B.vz * dt / R; }
    } else if (fase === 'espera') {
      esperaT -= dt;
      if (esperaT <= 0) { if (hoyo >= 2) { fase = 'fin'; J.terminar(J.puntos, { titulo: '¡Terminaste el recorrido!', sub: `Golpes: ${resultados.join(' · ')}` }); } else cargarHoyo(hoyo + 1); }
    }
  });
  J.post = (dt, t) => { flag.rotation.y = Math.sin(t * 3) * 0.35; };
  J.estado = () => ({ hoyo, golpes, fase, mov: B.mov, bx: +B.x.toFixed(2), bz: +B.z.toFixed(2), res: resultados });
  J.meter = () => { const h = HOYOS[hoyo]; B.x = h.cup[0] + 0.05; B.z = h.cup[1] + 0.3; B.vx = 0; B.vz = -1.0; B.mov = true; if (golpes === 0) golpes = 2; };
  return J.fin;
}
