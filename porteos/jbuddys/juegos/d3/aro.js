// Embocá la pelota: deslizá hacia arriba para tirar al aro en una plaza al atardecer. Tu JBuddy juega de compañero: mira cada
// tiro, festeja, se lamenta, junta las pelotas que quedan picando y las patea al canasto. Limpia vale 3; con 3 seguidas la pelota
// se prende fuego y todo vale doble. El aro empieza a moverse cuando agarrás ritmo. 45 segundos.
import { crearBase, THREE, V3, clamp, rnd, damp, lerp, pick } from './base.js';
import { crearEscena } from './escena.js';

const RIM_R = 0.36, BALL_R = 0.14, TUBO = 0.026, RIM_Y = 2.75, RIM_Z = -3.7;
const SPAWN = V3(0, 1.02, 2.75);

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'aro', titulo: 'Embocá la pelota', gesto: 'arriba', chips: ['45 segundos'],
    ayuda: 'Deslizá hacia arriba para tirar. Si entra limpia vale 3. ¡Tres seguidas y la pelota se prende fuego!',
    fov: 54, plataFn: (p) => Math.round(p * 0.9), metas: [10, 24, 42], exposicion: 1.08,
  });
  const { scene } = J;
  const E = crearEscena(J);

  // ---------------- ambiente de atardecer
  J.cielo({ arriba: 0x4f63c9, medio: 0xffae9a, abajo: 0xffd6ae, sol: [-0.3, 0.06, -1], solColor: 0xfff2c4, halo: 0xff9a6a });
  J.niebla(0xf4b4a4, 24, 75);
  J.hemi.color.set(0xffe4d0); J.hemi.groundColor.set(0x8d7cc0); J.hemi.intensity = 0.95;
  J.sol.color.set(0xffcf9e); J.sol.intensity = 2.5;
  J.sombra(0, 0, -1, 7.5, 40, [-5, 9, 6]);

  // pasto alrededor y cancha
  E.suelo({ w: 120, d: 120, y: -0.02, tex: E.texSuelo({ base: '#86c97c', manchas: ['#74bb70', '#9bd78c', '#7ec478'], rep: 14 }) });
  const texCancha = J.canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = '#f2a67e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '160,70,40'},${rnd(0.03, 0.07)})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const sx = w / 9, sz = h / 11, X = (x) => w / 2 + x * sx, Z = (z) => (z + 5) * sz; // z del mundo → fila
    g.fillStyle = '#5cbfb4'; g.fillRect(X(-1.1), Z(-5), 2.2 * sx, Z(-0.6) - Z(-5));
    g.beginPath(); g.ellipse(X(0), Z(-0.6), 1.1 * sx, 1.1 * sz, 0, 0, Math.PI); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.lineCap = 'round';
    g.strokeRect(X(-4.2), Z(-4.8), 8.4 * sx, 10.6 * sz);
    g.strokeRect(X(-1.1), Z(-4.8), 2.2 * sx, Z(-0.6) - Z(-4.8));
    g.beginPath(); g.ellipse(X(0), Z(-0.6), 1.1 * sx, 1.1 * sz, 0, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(X(0), Z(-3.75), 3.6 * sx, 3.6 * sz, 0, 0.02, Math.PI - 0.02); g.stroke();
    g.beginPath(); g.moveTo(X(-3.6), Z(-4.8)); g.lineTo(X(-3.6), Z(-3.7)); g.moveTo(X(3.6), Z(-4.8)); g.lineTo(X(3.6), Z(-3.7)); g.stroke();
    g.beginPath(); g.ellipse(X(0), Z(5.6), 1.4 * sx, 1.4 * sz, 0, Math.PI, Math.PI * 2); g.stroke();
  });
  J.malla(E.caja(9.4, 0.14, 11.4, 0.06), J.mat(0xd98a64, 0.85), 0, -0.07, 0.5, { cast: false });
  J.malla(new THREE.PlaneGeometry(9, 11).rotateX(-Math.PI / 2), J.mat(0xffffff, 0.8, 0, { map: texCancha }), 0, 0.002, 0.5, { cast: false });

  // aro: poste, brazo, tablero, aro y red (todo en un grupo que puede moverse)
  const aro = new THREE.Group(); aro.position.set(0, 0, 0); scene.add(aro);
  const mAzul = J.mat(0x3d63c9, 0.4, 0.35), mBlanco = J.mat(0xffffff, 0.35), mNaranja = J.mat(0xff6a2b, 0.35, 0.25, { emissive: 0xff5a00, emissiveIntensity: 0 });
  J.malla(new THREE.LatheGeometry([[0.3, 0], [0.3, 0.12], [0.12, 0.2], [0.085, 0.4], [0.085, 3.15], [0.07, 3.2]].map(([a, b]) => new THREE.Vector2(a, b)), 14), mAzul, 0, 0, RIM_Z - 1.05, { padre: aro });
  J.malla(E.caja(0.12, 0.12, 0.62, 0.04), mAzul, 0, 3.05, RIM_Z - 0.76, { padre: aro });
  const texTab = J.canvasTex(256, 176, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff6a2b'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); g.strokeRect(w * 0.33, h * 0.42, w * 0.34, h * 0.42); });
  const tablero = J.malla(E.caja(1.5, 1.02, 0.07, 0.04), J.mat(0xffffff, 0.4, 0, { map: texTab }), 0, RIM_Y + 0.38, RIM_Z - RIM_R - 0.17, { padre: aro });
  J.malla(E.caja(1.56, 1.08, 0.05, 0.04), mBlanco, 0, RIM_Y + 0.38, RIM_Z - RIM_R - 0.215, { padre: aro });
  const rim = J.malla(new THREE.TorusGeometry(RIM_R, TUBO, 8, 32).rotateX(Math.PI / 2), mNaranja, 0, RIM_Y, RIM_Z, { padre: aro });
  J.malla(E.caja(0.16, 0.05, 0.14, 0.02), mNaranja, 0, RIM_Y, RIM_Z - RIM_R - 0.08, { padre: aro });
  const texRed = J.canvasTex(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, w); g.moveTo(w, 0); g.lineTo(0, w); g.stroke(); }, { rep: [12, 3] });
  const red = J.malla(new THREE.LatheGeometry([[RIM_R - 0.01, 0], [RIM_R * 0.86, -0.18], [RIM_R * 0.66, -0.36], [RIM_R * 0.62, -0.44]].map(([a, b]) => new THREE.Vector2(a, b)), 20), new THREE.MeshStandardMaterial({ map: texRed, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), 0, RIM_Y, RIM_Z, { padre: aro, recv: false });
  J.sombrasFijas([{ x: 0, z: RIM_Z - 1.05, r: 0.55 }], 0.45);

  // ---------------- decoración de la plaza
  const lejos = [];
  for (let i = 0; i < 14; i++) { const x = -15 + i * 2.3 + rnd(-0.5, 0.5); lejos.push({ x, z: rnd(-11.5, -9), s: rnd(1.0, 1.5), ry: rnd(0, 6) }); }
  for (let i = 0; i < 7; i++) { lejos.push({ x: -7.4 - rnd(0, 2), z: -6 + i * 2.2, s: rnd(0.9, 1.3), ry: rnd(0, 6) }); lejos.push({ x: 7.4 + rnd(0, 2), z: -6 + i * 2.2, s: rnd(0.9, 1.3), ry: rnd(0, 6) }); }
  E.redondos(lejos.filter((_, i) => i % 3 !== 0), { hoja: [0x3f9c62, 0x86d39a], cast: false });
  E.redondos(lejos.filter((_, i) => i % 3 === 0), { hoja: [0xd9668f, 0xffb3cc], flor: 0xfff0f6, cast: false });
  J.sombrasFijas(lejos.map((o) => ({ x: o.x, z: o.z, r: 0.95 * o.s })), 0.35);
  E.arbustos(Array.from({ length: 16 }, (_, i) => ({ x: (i < 8 ? -1 : 1) * rnd(5.3, 6.4), z: -5 + (i % 8) * 1.4, s: rnd(0.8, 1.2), ry: rnd(0, 6) })), [0x3f9c62, 0x75cf8f], 0xffe27a);
  E.casitas([{ x: -12, z: -21, ry: 0.3, s: 1.6, color: 0xffd3b5 }, { x: -6, z: -24, ry: -0.1, s: 1.9, color: 0xc8d8ff }, { x: 2, z: -23, ry: 0.15, s: 1.7, color: 0xffe0a3 }, { x: 9, z: -22, ry: -0.3, s: 1.8, color: 0xf4c2e0 }, { x: 15, z: -18, ry: -0.6, s: 1.5, color: 0xd5f0c8 }]);
  E.colinas([{ x: -20, z: -34, r: 16, h: 6 }, { x: 8, z: -38, r: 20, h: 8 }, { x: 28, z: -30, r: 12, h: 5 }]);
  E.nubes(7, { y: [9, 15], z: [-45, -26], rx: 34, color: 0xfff0ea, sombra: 0xf0a3a6, escala: 1.4, vel: 0.25 });
  const pasto = [];
  for (let i = 0; i < 420; i++) { const lado = i % 2 ? 1 : -1, x = lado * rnd(4.9, 9), z = rnd(-8, 6); pasto.push({ x, z, s: rnd(0.8, 1.4) }); }
  for (let i = 0; i < 160; i++) pasto.push({ x: rnd(-9, 9), z: rnd(-8.5, -5.4), s: rnd(0.8, 1.3) });
  E.pasto(pasto);
  E.flores(Array.from({ length: 60 }, () => { const lado = Math.random() < 0.5 ? -1 : 1; return { x: lado * rnd(5, 7.5), z: rnd(-6, 5), s: rnd(0.8, 1.2), ry: rnd(0, 6) }; }));
  [[-5.1, -5.2], [5.1, -5.2], [-5.1, 1.5], [5.1, 1.5]].forEach(([x, z]) => E.farola(x, z, { alto: 3.1 }));
  J.sombrasFijas([[-5.1, -5.2], [5.1, -5.2], [-5.1, 1.5], [5.1, 1.5]].map(([x, z]) => ({ x, z, r: 0.35 })), 0.4);
  E.guirnalda([-5.1, 3.25, -5.2], [5.1, 3.25, -5.2], 22, undefined, 0.9);
  E.guirnalda([-5.1, 3.25, 1.5], [-5.1, 3.25, -5.2], 14, undefined, 0.7);
  E.guirnalda([5.1, 3.25, -5.2], [5.1, 3.25, 1.5], 14, undefined, 0.7);
  E.banderines([-6.5, 4.2, -8.6], [6.5, 4.2, -8.6], 18, undefined, 0.8);
  E.banco(-6.1, -1.5, Math.PI / 2); E.banco(6.1, -2.5, -Math.PI / 2); E.banco(6.1, 1.2, -Math.PI / 2);
  E.valla(-4.6, -6.3, -1.4, -6.3); E.valla(1.4, -6.3, 4.6, -6.3);
  E.cartel('Plaza del barrio', 2.3, 1.55, -6.95, -0.1, { w: 1.9, h: 0.52, color: '#e0567f' });
  J.ambiente({ n: 40, centro: [0, 2, -4], caja: [16, 3.5, 10], color: 0xffe38a, tam: 0.1, caida: -0.06, deriva: 0.5, brillo: true, opacidad: 0.8 });
  // textura de pelota (gajos y puntitos)
  const texPelota = J.canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#f0873a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(120,40,0,${rnd(0.05, 0.14)})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    g.strokeStyle = '#3a1d10'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 4, 0); g.lineTo(w / 4, h); g.moveTo((w * 3) / 4, 0); g.lineTo((w * 3) / 4, h); g.stroke();
    for (const cx of [0, w / 2, w]) { g.beginPath(); for (let y = 0; y <= h; y += 4) g.lineTo(cx + Math.sin((y / h) * Math.PI) * w * 0.13, y); g.stroke(); g.beginPath(); for (let y = 0; y <= h; y += 4) g.lineTo(cx - Math.sin((y / h) * Math.PI) * w * 0.13, y); g.stroke(); }
  });
  // canasto de pelotas (donde tu JBuddy patea las que quedan picando)
  const CANASTO = V3(-1.5, 0, -3.65);
  J.malla(new THREE.LatheGeometry([[0.001, 0], [0.42, 0], [0.48, 0.05], [0.52, 0.55], [0.56, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 20), J.mat(0xc98a52, 0.8, 0, { side: THREE.DoubleSide }), CANASTO.x, 0, CANASTO.z);
  J.malla(new THREE.TorusGeometry(0.55, 0.035, 6, 24).rotateX(Math.PI / 2), J.mat(0xa66a38, 0.7), CANASTO.x, 0.6, CANASTO.z);
  J.sombrasFijas([{ x: CANASTO.x, z: CANASTO.z, r: 0.7 }], 0.45);
  [[-0.18, 0.42, 0.05], [0.16, 0.44, -0.1], [0.0, 0.5, 0.2]].forEach(([x, y, z]) => J.malla(new THREE.SphereGeometry(BALL_R, 16, 12), J.mat(0xffffff, 0.6, 0, { map: texPelota }), CANASTO.x + x, y, CANASTO.z + z).rotation.set(rnd(0, 6), rnd(0, 6), 0));

  const gBola = new THREE.SphereGeometry(BALL_R, 24, 16), mBola = J.mat(0xffffff, 0.6, 0, { map: texPelota });
  const bolas = Array.from({ length: 6 }, () => {
    const m = J.malla(gBola, mBola, 0, -5, 0); m.visible = false;
    const sh = J.sombraBlob(0.2, 0.5); sh.visible = false;
    const c = J.cinta({ n: 16, ancho: 0.075, color: 0xffffff, opacidad: 0.5 });
    return { m, sh, c, p: V3(), v: V3(), r: BALL_R, w: V3(), estado: 'off', t: 0, toco: false, conto: false, quieto: 0, fuego: false, prev: V3() };
  });
  let enMano = null;
  const nuevaEnMano = () => {
    const b = bolas.find((x) => x.estado === 'off'); if (!b) return null;
    b.estado = 'mano'; b.t = 0; b.toco = false; b.conto = false; b.quieto = 0; b.fuego = racha >= 3;
    b.p.set(spawnX, SPAWN.y, SPAWN.z); b.v.set(0, 0, 0); b.m.visible = true; b.m.scale.setScalar(0.01); b.sh.visible = true; b.c.reset(b.p);
    b.c.color(b.fuego ? 0xff8a2a : 0xffffff, b.fuego ? 0.6 : 0.4);
    return b;
  };

  // ---------------- tu JBuddy (compañero de cancha)
  const pet = await J.cargarMascota({ alto: 1.25 });
  const CX = clamp(0.95 - Math.max(0, pet.ancho - 0.55) * 0.6, 0.62, 0.95); // los JBuddys anchos se paran más adentro
  const CASA = V3(CX, 0, -1.3); let lado = 1; J.bannerY = '14%';
  pet.grupo.position.copy(CASA); pet.yaw = Math.PI * 0.94; pet.grupo.rotation.y = pet.yaw;
  let petE = 'espera', petBola = null, petT = 0;
  const petRadio = Math.max(0.24, pet.ancho * 0.42);

  // ---------------- estado de juego
  let racha = 0, encestes = 0, tiros = 0, spawnX = 0, siguiente = 0.2, tAro = 0, velAro = 0, aroX = 0, aroVX = 0, terminando = false;
  const rimC = V3(), tmp = V3(), tmp2 = V3();
  const dist = () => Math.hypot(SPAWN.z - RIM_Z, 1.2);

  // tiro: la dirección del gesto elige el costado y la velocidad la distancia; ayuda suave si está cerca del aro
  const prediccionAro = (T) => aroX + aroVX * T; // aproximación lineal para la ayuda
  const tiro = (b, ev) => {
    const ang = Math.atan2(ev.dx, -ev.dy), p = clamp(-ev.vy / 1500, 0.45, 1.7);
    let f = 1 + (p - 1) * 0.33; if (Math.abs(f - 1) < 0.045) f = 1 + (f - 1) * 0.2;
    const dz = b.p.z - RIM_Z, T = 1.02 + dz * 0.045;
    const px = prediccionAro(T);
    let tx = b.p.x + Math.tan(clamp(ang, -0.6, 0.6)) * dz * 1.05;
    if (Math.abs(tx - px) < 0.34) tx = lerp(tx, px, 0.86);
    const tz = RIM_Z - (f - 1) * 2.5, ty = RIM_Y + 0.03;
    b.v.set((tx - b.p.x) / T, (ty - b.p.y) / T + 0.5 * 9.8 * T, (tz - b.p.z) / T);
    b.estado = 'vuelo'; b.t = 0; b.w.set(-8 - rnd(0, 4), rnd(-1, 1), 0);
    tiros++; J.sfx.whoosh(); pet.mirarA(b.p);
  };
  J.dbg = { tiroIdeal: (err = 0) => { const b = enMano; if (!b) return null; const dz = b.p.z - RIM_Z, T = 1.02 + dz * 0.045, px = prediccionAro(T); return { dx: ((px - b.p.x) / (dz * 1.05)) * 300, dy: -300, ms: 200 * (1 + err) }; }, estado: () => ({ racha, encestes, tiros, puntos: J.puntos, petE }) };

  // ---------------- entrada
  let ptr0 = null;
  J.input({
    down(ev) { if (enMano && ev.y > J.H * 0.35) { ptr0 = ev; J.sfx.tap(); } },
    move(ev) { if (!ptr0 || !enMano) return; const b = enMano; b.p.x = spawnX + clamp(ev.dx * 0.0022, -0.35, 0.35); b.p.y = SPAWN.y + clamp(-ev.dy * 0.0012, -0.05, 0.22); },
    up(ev) {
      if (!ptr0 || !enMano) { ptr0 = null; return; }
      ptr0 = null; const b = enMano;
      if (ev.dy > -45 || ev.vy > -250) { b.p.set(spawnX, SPAWN.y, SPAWN.z); return; }
      enMano = null; siguiente = 0.42; tiro(b, ev);
    },
  });

  // ---------------- física de la pelota (subpasos)
  const pet0 = V3();
  const choques = (b, dtt) => {
    let golpe = 0;
    // aro (toro): punto más cercano del círculo del aro
    tmp.copy(b.p).sub(rimC); const h = Math.hypot(tmp.x, tmp.z);
    if (h > 1e-4) {
      tmp2.set(rimC.x + (tmp.x / h) * RIM_R, rimC.y, rimC.z + (tmp.z / h) * RIM_R);
      const dx = b.p.x - tmp2.x, dy = b.p.y - tmp2.y, dz = b.p.z - tmp2.z, d = Math.hypot(dx, dy, dz), m = b.r + TUBO;
      if (d < m && d > 1e-5) {
        const nx = dx / d, ny = dy / d, nz = dz / d; b.p.x += nx * (m - d); b.p.y += ny * (m - d); b.p.z += nz * (m - d);
        const vn = b.v.x * nx + b.v.y * ny + b.v.z * nz;
        if (vn < 0) { b.v.x -= 1.55 * vn * nx; b.v.y -= 1.55 * vn * ny; b.v.z -= 1.55 * vn * nz; b.v.multiplyScalar(0.92); if (-vn > 0.8) { golpe = 1; J.sfx.clank(); J.chispas(tmp2, 5, { vel: 1.4 }); rimShake = 0.25; } }
        b.toco = true;
      }
    }
    // tablero y poste
    tmp.set(aro.position.x - 0.75, RIM_Y + 0.38 - 0.51, RIM_Z - RIM_R - 0.205); tmp2.set(aro.position.x + 0.75, RIM_Y + 0.38 + 0.51, RIM_Z - RIM_R - 0.135);
    const gt = J.fis.esferaCaja(b, tmp, tmp2, 0.55); if (gt > 0.8) { J.sfx.golpe(0.5); b.toco = true; boardShake = 0.2; }
    tmp.set(aro.position.x - 0.09, 0, RIM_Z - 1.14); tmp2.set(aro.position.x + 0.09, 3.2, RIM_Z - 0.96); J.fis.esferaCaja(b, tmp, tmp2, 0.5);
    // tu JBuddy (cilindro): si le pega, ¡auch!
    const pp = pet.grupo.position, dx = b.p.x - pp.x, dz = b.p.z - pp.z, dh = Math.hypot(dx, dz), m2 = b.r + petRadio;
    if (b.p.y < pet.alto * 1.02 && dh < m2 && dh > 1e-4) {
      const nx = dx / dh, nz = dz / dh; b.p.x = pp.x + nx * m2; b.p.z = pp.z + nz * m2;
      const vn = b.v.x * nx + b.v.z * nz; if (vn < 0) { b.v.x -= 1.5 * vn * nx; b.v.z -= 1.5 * vn * nz; }
      if (-vn > 2.2 && b.p.y > pet.alto * 0.55 && petE !== 'patea') { pet.golpeado(); J.sfx.rebote(1); J.flota(pet0.copy(pp).setY(pet.alto * 1.2), '¡Auch!', { size: 22 }); }
    }
    // piso y bordes
    const vy = J.fis.rebotarSuelo(b, 0, 0.62, 0.06); if (vy > 1.2) { J.sfx.rebote(Math.min(1, vy / 6)); J.polvo(tmp.set(b.p.x, 0.03, b.p.z), 3, { tam: 0.1 }); }
    return golpe;
  };
  const anotar = (b) => {
    b.conto = true; encestes++; racha++;
    const limpia = !b.toco; let pts = limpia ? 3 : 2; const fuego = racha >= 3; if (fuego) pts *= 2;
    J.sumar(pts); J.sfx.swish(); if (limpia) J.sfx.estrella();
    redT = 0; J.confeti(tmp.set(rimC.x, rimC.y - 0.2, rimC.z), limpia ? 34 : 18, { vel: 3.2, spread: 0.2 });
    J.onda(tmp.set(rimC.x, rimC.y, rimC.z), { color: fuego ? 0xffa53a : 0xffffff, r: 0.9, suelo: true, dur: 0.45 });
    J.flota(tmp.set(rimC.x, rimC.y + 0.4, rimC.z), `+${pts}${limpia ? ' ¡Limpia!' : ''}`, { color: limpia ? '#ffd23c' : '#fff' });
    J.zoom(limpia ? 6 : 3.5, 0.55); J.sacudir(0.05, 0.25);
    if (racha === 3) { J.banner('¡En llamas!', { sub: 'Todo vale doble', color: '#ffb02e' }); J.sfx.fanfarria(); J.lento(0.35, 0.5); }
    else if (limpia && racha >= 2) J.banner(pick(['¡Limpísima!', '¡Qué mano!', '¡Adentro!']), { sub: `Racha x${racha}` });
    J.hud.combo(racha, 'Racha');
    if (petE === 'espera') pet.festejar(1.6); else pet.emote('estrella', 1);
    if (encestes === 4) J.hud.ayuda('¡Ojo! El aro se empieza a mover');
  };
  const fallo = (b) => {
    if (b.conto) return; b.conto = true;
    if (racha >= 3) J.banner('Se apagó el fuego', { sub: '¡Volvé a encender la racha!', color: '#cfe0ff' });
    racha = 0; J.hud.combo(0);
    if (petE === 'espera') pet.lamentar(1.3); else pet.emote('gota', 1);
    J.flota(tmp.copy(b.p).setY(Math.max(b.p.y, 0.6)), pick(['¡Uy!', 'Casi...', '¡Por poco!']), { size: 22, color: '#cfe0ff' });
  };

  let rimShake = 0, boardShake = 0, redT = 9;
  const actualizarBolas = (dt) => {
    const sub = 3, h = dt / sub;
    for (const b of bolas) {
      if (b.estado === 'off') continue;
      b.t += dt;
      if (b.estado === 'mano') {
        const k = Math.min(1, b.t / 0.25); b.m.scale.setScalar(k < 1 ? 0.3 + 0.7 * (1 - Math.pow(1 - k, 3)) * (1 + Math.sin(k * 9) * 0.12 * (1 - k)) : 1);
        if (!ptr0) { b.p.x = damp(b.p.x, spawnX, 10, dt); b.p.y = SPAWN.y + Math.sin(J.t * 3) * 0.02; }
        b.m.rotation.y += dt * 0.8;
      } else if (b.estado === 'vuelo' || b.estado === 'piso') {
        for (let s = 0; s < sub; s++) {
          b.prev.copy(b.p); J.fis.integrar(b, h); choques(b, h);
          // ¿entró? cruza el plano del aro bajando, adentro del círculo
          if (!b.conto && b.prev.y > rimC.y && b.p.y <= rimC.y && Math.hypot(b.p.x - rimC.x, b.p.z - rimC.z) < RIM_R - b.r * 0.25) anotar(b);
        }
        b.m.rotation.x += b.w.x * dt; b.m.rotation.z += b.w.y * dt;
        if (b.estado === 'vuelo' && b.p.y < 0.3 && b.t > 0.5) { b.estado = 'piso'; if (!b.conto) fallo(b); }
        if (b.estado === 'piso') {
          J.fis.friccion(b, 0.9, dt); b.w.multiplyScalar(Math.exp(-dt * 1.5));
          b.quieto = Math.hypot(b.v.x, b.v.z) < 0.6 && b.p.y < b.r + 0.02 ? b.quieto + dt : 0;
          // las que quedan cerca de la cámara (o hace rato en el piso) se esfuman para no tapar el tiro
          if ((b.p.z > 1.3 && b.quieto > 0.6) || b.t > 9) { b.estado = 'fuera'; b.t = 0; }
          if (Math.abs(b.p.x) > 7 || b.p.z > 6 || b.p.z < -7.5) { b.estado = 'off'; b.m.visible = false; b.sh.visible = false; }
        }
        if (b.fuego) { J.estela(b.p, pick([0xff8a2a, 0xffb02a, 0xff4a1a]), 0.04, 0.35); }
      } else if (b.estado === 'fuera') {
        const k = 1 - b.t / 0.35; b.m.scale.setScalar(Math.max(0.01, k)); if (k <= 0) { b.estado = 'off'; b.m.visible = false; b.sh.visible = false; J.polvo(tmp.set(b.p.x, 0.1, b.p.z), 3, { tam: 0.1 }); }
      } else if (b.estado === 'pateada') {
        J.fis.integrar(b, dt); b.m.rotation.x -= dt * 12;
        if (b.v.y < 0 && b.p.y < 0.75 && Math.hypot(b.p.x - CANASTO.x, b.p.z - CANASTO.z) < 0.7) { b.estado = 'off'; b.m.visible = false; b.sh.visible = false; J.sfx.ploc(); J.polvo(tmp.set(CANASTO.x, 0.7, CANASTO.z), 4, { tam: 0.12 }); }
        else if (b.p.y < 0) { b.estado = 'off'; b.m.visible = false; b.sh.visible = false; }
      }
      b.m.position.copy(b.p);
      b.sh.position.set(b.p.x, 0.014, b.p.z); const alt = Math.max(0, b.p.y - b.r); b.sh.material.opacity = 0.5 / (1 + alt * 1.2); b.sh.scale.setScalar(0.36 * (1 + alt * 0.25));
      b.c.paso(b.p, b.estado === 'vuelo');
    }
  };

  // ---------------- tu JBuddy junta las pelotas
  const petUpdate = (dt) => {
    const pp = pet.grupo.position;
    const activa = bolas.find((b) => b.estado === 'vuelo');
    if (petE === 'espera') {
      pet.yaw = Math.atan2(J.cam.p.x - pp.x, J.cam.p.z - pp.z) - 0.3 * lado;
      // se corre al costado contrario de donde va el aro, para no comerse los pelotazos
      if ((lado > 0 && aroX > 0.35) || (lado < 0 && aroX < -0.35)) { lado = -lado; CASA.x = CX * lado; petE = 'vuelve'; pet.correr(true, 1.2); return; }
      if (Math.hypot(pp.x - CASA.x, pp.z - CASA.z) > 0.3) { petE = 'vuelve'; pet.correr(true, 1.1); return; }
      pet.mirarA(activa ? activa.p : enMano ? enMano.p : J.cam.p);
      const quieta = bolas.find((b) => b.estado === 'piso' && b.quieto > 0.5);
      if (quieta && pet.alegreT <= 0 && pet.tristeT <= 0.6) { petBola = quieta; petE = 'corre'; pet.correr(true, 1.25); }
    } else if (petE === 'corre' || petE === 'vuelve') {
      let tx, tz;
      if (petE === 'corre') { if (petBola.estado !== 'piso') { petE = 'vuelve'; return; } tmp.set(CANASTO.x - petBola.p.x, 0, CANASTO.z - petBola.p.z).normalize(); tx = petBola.p.x - tmp.x * 0.42; tz = petBola.p.z - tmp.z * 0.42; }
      else { tx = CASA.x; tz = CASA.z; }
      const dx = tx - pp.x, dz = tz - pp.z, d = Math.hypot(dx, dz), v = 3.4 * dt;
      pet.yaw = Math.atan2(dx, dz); pet.mirarA(petE === 'corre' ? petBola.p : null);
      if (d > v) { pp.x += (dx / d) * v; pp.z += (dz / d) * v; if (Math.random() < dt * 8) J.polvo(tmp.set(pp.x, 0.05, pp.z), 1, { tam: 0.1, vel: 0.5 }); }
      else if (petE === 'corre') { petE = 'patea'; petT = 0; pet.correr(false); pet.yaw = Math.atan2(CANASTO.x - pp.x, CANASTO.z - pp.z); pet.patear(1.35); }
      else { petE = 'espera'; pet.correr(false); }
    } else if (petE === 'patea') {
      petT += dt;
      if (petT > 0.32 && petBola && petBola.estado === 'piso') {
        const b = petBola, T = 0.75; b.estado = 'pateada'; b.v.set((CANASTO.x - b.p.x) / T, 4.6, (CANASTO.z - b.p.z) / T); b.v.y = (0.9 - b.p.y) / T + 0.5 * 9.8 * T;
        J.sfx.golpe(0.6); J.polvo(tmp.set(b.p.x, 0.08, b.p.z), 4); petBola = null;
      }
      if (petT > 0.85) { const otra = bolas.find((x) => x.estado === 'piso' && x.quieto > 0.3); if (otra) { petBola = otra; petE = 'corre'; pet.correr(true, 1.25); } else { petE = 'vuelve'; pet.correr(true, 1.1); } }
    }
  };

  // ---------------- cámara
  J.cam.p.set(0, 1.78, 4.8); J.cam.m.set(0, 2.1, -3.2);
  const camBase = V3(0, 1.78, 4.8), mirBase = V3(0, 2.1, -3.2);
  J.post = (dt) => {
    // el aro se mueve con la racha y los encestes
    if (!J.terminado) {
      velAro = encestes >= 4 ? Math.min(0.95, 0.4 + (encestes - 4) * 0.05) : 0; tAro += dt * velAro;
      const nx = Math.sin(tAro) * 0.95 * Math.min(1, velAro * 3); aroVX = (nx - aroX) / Math.max(dt, 1e-4); aroX = nx;
    }
    aro.position.x = aroX;
    rimC.set(aroX, RIM_Y, RIM_Z);
    if (rimShake > 0) { rimShake -= dt; rim.position.y = RIM_Y + Math.sin(J.t * 70) * 0.012 * (rimShake / 0.25); }
    if (boardShake > 0) { boardShake -= dt; tablero.rotation.x = Math.sin(J.t * 60) * 0.02 * (boardShake / 0.2); }
    redT += dt; const rk = Math.exp(-redT * 5); red.scale.set(1 - 0.12 * rk * Math.sin(redT * 18 + 1.5), 1 + 0.35 * rk * Math.sin(redT * 16), 1 - 0.12 * rk * Math.sin(redT * 18 + 1.5));
    mNaranja.emissiveIntensity = damp(mNaranja.emissiveIntensity, racha >= 3 ? 0.9 + Math.sin(J.t * 12) * 0.25 : 0, 6, dt);
    actualizarBolas(dt); petUpdate(dt);
    // cámara: sigue un poco la pelota en vuelo y respira
    const act = bolas.find((b) => b.estado === 'vuelo');
    const tx = act ? lerp(mirBase.x, act.p.x, 0.25) + aroX * 0.3 : aroX * 0.35, ty = act ? lerp(mirBase.y, act.p.y, 0.2) : mirBase.y;
    J.cam.m.x = damp(J.cam.m.x, tx, 3, dt); J.cam.m.y = damp(J.cam.m.y, ty, 3, dt); J.cam.m.z = mirBase.z;
    J.cam.p.x = damp(J.cam.p.x, camBase.x + spawnX * 0.4 + Math.sin(J.t * 0.5) * 0.06, 2, dt); J.cam.p.y = camBase.y + Math.sin(J.t * 0.7) * 0.03;
  };

  // ---------------- bucle de juego
  const update = (dt) => {
    if (terminando) return;
    if (!enMano) { siguiente -= dt; if (siguiente <= 0) { if (encestes >= 2) spawnX = clamp(rnd(-0.9, 0.9) * Math.min(1, encestes / 6), -0.9, 0.9); enMano = nuevaEnMano(); if (!enMano) siguiente = 0.2; } }
  };
  J.reloj(45, () => {
    terminando = true; J.banner('¡Tiempo!', { sub: `${encestes} ${encestes === 1 ? 'enceste' : 'encestes'}` }); J.sfx.aplausos();
    if (enMano) { enMano.estado = 'off'; enMano.m.visible = false; enMano.sh.visible = false; enMano = null; }
    const fin = () => { if (bolas.some((b) => b.estado === 'vuelo') && J.t - t0 < 2.5) J.timeout(fin, 200); else J.terminar(J.puntos, { titulo: J.puntos >= 42 ? '¡Estrella del aro!' : J.puntos >= 24 ? '¡Qué puntería!' : J.puntos >= 10 ? '¡Bien ahí!' : '¡A practicar!', sub: `${encestes} de ${tiros} adentro` }); };
    const t0 = J.t; J.timeout(fin, 600);
  });
  return J.arrancar(update, { alEmpezar: () => { J.hud.ayuda('Deslizá hacia arriba para tirar'); } });
}
