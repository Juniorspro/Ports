// Embocá la pelota: deslizá el dedo hacia arriba para tirar. El aro se mueve cada 2 aciertos. 45 segundos.
import { crearBase, THREE, V3, clamp, rnd, damp } from './base.js';

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'aro', titulo: 'Embocá la pelota',
    ayuda: 'Deslizá el dedo hacia arriba para tirar la pelota al aro. Si entra limpia, ¡vale más! Tenés 45 segundos.',
    fondo: 0xffe9d6, fov: 52, plataFn: (p) => Math.round(p * 1.2),
  });
  const { scene, camera } = J;
  J.fondoDegradado('#fff1e2', '#ffd9c2');
  camera.position.set(0, 2.5, 6.6); camera.lookAt(0, 2.4, -3);
  J.sombra(0, 0, 0, 7, 24);

  // ---- habitación ----
  const BZ = -4.3; // pared
  const papel = J.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#bfeadb'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#cff0e3'; for (let i = 0; i < 8; i += 2) g.fillRect(i * 32, 0, 32, h);
    g.fillStyle = 'rgba(255,255,255,.7)'; for (let y = 16; y < h; y += 64) for (let x = 16; x < w; x += 64) { g.beginPath(); g.arc(x + ((y / 64) % 2) * 32, y, 4, 0, 7); g.fill(); }
  });
  papel.wrapS = papel.wrapT = THREE.RepeatWrapping; papel.repeat.set(4, 2);
  J.malla(new THREE.PlaneGeometry(16, 8), J.mat(0xffffff, 0.95, 0, { map: papel }), 0, 4, BZ - 0.02, { cast: false });
  const tablas = J.canvasTex(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8c196' : '#e1b78a'; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(120,70,30,.25)'; g.fillRect(0, i * 64, w, 2); g.fillRect(((i * 173) % 512), i * 64, 2, 64); }
  });
  tablas.wrapS = tablas.wrapT = THREE.RepeatWrapping; tablas.repeat.set(2, 2);
  const piso = J.malla(new THREE.PlaneGeometry(16, 16), J.mat(0xffffff, 0.6, 0, { map: tablas }), 0, 0, 3, { cast: false });
  piso.rotation.x = -Math.PI / 2;
  const zocalo = J.malla(new THREE.BoxGeometry(16, 0.35, 0.12), J.mat(0xffffff, 0.5), 0, 0.17, BZ + 0.02);
  const alfombra = J.malla(new THREE.CircleGeometry(2.6, 40), J.mat(0xffb3cf, 0.95), 0.2, 0.005, 0.8, { cast: false }); alfombra.rotation.x = -Math.PI / 2;
  const alf2 = J.malla(new THREE.RingGeometry(1.5, 1.8, 40), J.mat(0xfff1f6, 0.95), 0.2, 0.008, 0.8, { cast: false }); alf2.rotation.x = -Math.PI / 2;
  // ventana
  J.malla(new THREE.BoxGeometry(1.6, 1.9, 0.08), J.mat(0xffffff, 0.5), -2.0, 4.6, BZ + 0.02);
  J.malla(new THREE.PlaneGeometry(1.35, 1.65), new THREE.MeshBasicMaterial({ color: 0xb8e2ff }), -2.0, 4.6, BZ + 0.07, { cast: false });
  J.malla(new THREE.BoxGeometry(0.06, 1.65, 0.03), J.mat(0xffffff, 0.5), -2.0, 4.6, BZ + 0.08, { cast: false });
  J.malla(new THREE.BoxGeometry(1.35, 0.06, 0.03), J.mat(0xffffff, 0.5), -2.0, 4.6, BZ + 0.08, { cast: false });
  // estante con cajas de juguete
  J.malla(new THREE.BoxGeometry(1.6, 0.08, 0.5), J.mat(0xc98b5a, 0.6), 2.1, 3.4, BZ + 0.25);
  [[1.6, 0xff8fc2, 0.4], [2.05, 0xffe27a, 0.3], [2.45, 0x8ad3ff, 0.5]].forEach(([x, c, h]) => J.malla(new THREE.BoxGeometry(0.34, h, 0.34), J.mat(c, 0.6), x, 3.44 + h / 2, BZ + 0.25));

  // ---- aro ----
  const R = 0.55, RIM_DZ = 0.66;
  const aro = new THREE.Group(); scene.add(aro);
  J.malla(new THREE.BoxGeometry(1.9, 1.25, 0.08), J.mat(0xffffff, 0.35), 0, 0.3, 0, { padre: aro });
  J.malla(new THREE.BoxGeometry(1.9, 0.06, 0.1), J.mat(0xff7aa8, 0.4), 0, 0.93, 0, { padre: aro, cast: false });
  J.malla(new THREE.BoxGeometry(0.6, 0.42, 0.1), J.mat(0xff7aa8, 0.4), 0, 0.05, 0.03, { padre: aro, cast: false });
  J.malla(new THREE.BoxGeometry(0.1, 0.1, RIM_DZ - R + 0.05), J.mat(0xff7a3c, 0.4, 0.3), 0, 0, (RIM_DZ - R) / 2 + 0.03, { padre: aro, cast: false });
  const rim = J.malla(new THREE.TorusGeometry(R, 0.04, 8, 28), J.mat(0xff6a2c, 0.35, 0.3), 0, 0, RIM_DZ, { padre: aro, cast: false }); rim.rotation.x = Math.PI / 2;
  const red = J.malla(new THREE.CylinderGeometry(R, 0.3, 0.55, 14, 3, true), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.85 }), 0, -0.28, RIM_DZ, { padre: aro, cast: false });
  const H = { x: 0, y: 3.2, tx: 0, ty: 3.2 };
  const aplicarAro = () => aro.position.set(H.x, H.y, BZ + 0.06);
  aplicarAro();
  const rimPts = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; });

  // ---- pelotas ----
  const tex = J.canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#ff9a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b3a1c'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 4, 0); g.lineTo(w / 4, h); g.moveTo(w * 3 / 4, 0); g.lineTo(w * 3 / 4, h); g.stroke();
  });
  const geoB = new THREE.SphereGeometry(0.22, 20, 14), matB = J.mat(0xffffff, 0.55, 0, { map: tex });
  const bolas = [];
  let mano = null;
  function nuevaMano() {
    const m = J.malla(geoB, matB, 0, 1.0, 2.4); m.scale.setScalar(0.01);
    mano = { m, p: m.position, v: V3(), r: 0.22, estado: 'mano', t: 0, anotada: false, rimHit: false, vida: 0, rebotoPiso: false, prevY: 1.0 };
    bolas.push(mano);
  }
  nuevaMano();

  // ---- mascota ----
  const pet = await J.cargarMascota({ alto: 1.25 });
  pet.grupo.position.set(-1.2, 0, -2.2); pet.grupo.rotation.y = 0.35;

  // ---- estado ----
  let tiempo = 45, racha = 0, aciertos = 0, fin = false, avisado = false;
  J.hud.centro('0:45'); J.hud.info('');
  const G = -13;

  J.input({
    up(p) {
      if (!mano || mano.estado !== 'mano') return;
      const subida = -p.vy;
      if (subida < 500 || p.dist < 30) { J.hud.toast('¡Deslizá hacia arriba!', 900); return; }
      const b = mano; b.estado = 'vuela'; b.rimHit = false; b.vida = 0;
      const ang = 1.1; // elevación fija ~63 grados: entra en caída
      const pw = clamp((subida - 500) / 2400, 0, 1);
      const v0 = 8.5 + pw * 7;
      // dirección horizontal pedida y la ideal hacia el aro
      const dx = H.tx * 0 + H.x - b.p.x, dz = (BZ + 0.06 + RIM_DZ) - b.p.z, D = Math.hypot(dx, dz), dy = H.y - b.p.y;
      const den = 2 * Math.cos(ang) ** 2 * (D * Math.tan(ang) - dy);
      const vIdeal = den > 0 ? Math.sqrt(-G * D * D / den) : v0;
      const vel = vIdeal + (v0 - vIdeal) * 0.3;
      const yawIdeal = Math.atan2(dx, -dz), yawPed = clamp(Math.atan2(p.vx, subida) * 1.1, -0.5, 0.5);
      const yaw = yawIdeal + (yawPed - yawIdeal) * 0.55 * 0 + (yawPed * 0.6);
      const vh = vel * Math.cos(ang);
      b.v.set(Math.sin(yaw) * vh, vel * Math.sin(ang), -Math.cos(yaw) * vh); b.v0 = [+vel.toFixed(1), +vIdeal.toFixed(1), +yaw.toFixed(2)];
      J.sfx.whoosh(); J.timeout(() => { if (!fin) nuevaMano(); }, 380);
      mano = null;
    },
  });

  const rimQ = V3(), tmpN = V3(), bmin = V3(), bmax = V3();
  function pasoBola(b, dt) {
    b.prevY = b.p.y; b.maxY = Math.max(b.maxY || 0, b.p.y);
    J.fis.integrar(b, dt, G);
    // piso
    if (b.p.y - b.r < 0) {
      const fuerte = b.v.y < -2; if (!b.dbgp) { b.dbgp = 1; (J.dbg2 ||= []).push([+b.p.x.toFixed(1), +b.p.z.toFixed(1), +b.maxY.toFixed(1), b.v0]); }
      J.fis.rebotarSuelo(b, 0, 0.62, 0.02);
      if (fuerte) { J.sfx.rebote(); if (!b.rebotoPiso && !b.anotada) { b.rebotoPiso = true; if (racha) { racha = 0; J.hud.info(''); } } }
    }
    // paredes
    if (b.p.x > 3.3) { b.p.x = 3.3; b.v.x *= -0.5; } if (b.p.x < -3.3) { b.p.x = -3.3; b.v.x *= -0.5; }
    if (b.p.z < BZ + 0.1) { b.p.z = BZ + 0.1; b.v.z *= -0.4; }
    if (b.p.z > 4.4 && b.v.z > 0) { b.v.z *= -0.4; b.p.z = 4.4; }
    // tablero
    bmin.set(H.x - 0.95, H.y - 0.35, BZ + 0.06 - 0.06); bmax.set(H.x + 0.95, H.y + 0.93, BZ + 0.06 + 0.05);
    if (J.fis.esferaCaja(b, bmin, bmax, 0.55)) J.sfx.madera();
    // aro (anillo de esferitas)
    if (Math.abs(b.p.y - H.y) < 0.35 && Math.hypot(b.p.x - H.x, b.p.z - (BZ + 0.06 + RIM_DZ)) < R + 0.4) {
      for (let i = 0; i < rimPts.length; i++) {
        rimQ.set(H.x + rimPts[i][0], H.y, BZ + 0.06 + RIM_DZ + rimPts[i][1]);
        tmpN.subVectors(b.p, rimQ); const d = tmpN.length(), mn = b.r + 0.045;
        if (d < mn && d > 1e-4) {
          tmpN.multiplyScalar(1 / d); b.p.addScaledVector(tmpN, mn - d);
          const vn = b.v.dot(tmpN);
          if (vn < 0) { b.v.addScaledVector(tmpN, -(1.55) * vn); b.v.multiplyScalar(0.96); J.sfx.tono(700 + Math.random() * 200, 0.08, { tipo: 'triangle', vol: 0.12 }); if (!b.rimHit) J.chispas(rimQ, 3, { vel: 1.5 }); b.rimHit = true; }
        }
      }
    }
    // imán suave: si baja cerca del aro, lo guía hacia el centro
    if (b.v.y < 0 && b.p.y > H.y - 0.05 && b.p.y < H.y + 1.6) {
      const dx = H.x - b.p.x, dz = BZ + 0.06 + RIM_DZ - b.p.z, d = Math.hypot(dx, dz);
      if (d < 1.1 && d > 0.02) { const k = Math.min(1, d / 0.4) * 9 * dt; b.v.x += dx / d * k * Math.min(d, 1); b.v.z += dz / d * k * Math.min(d, 1); }
    }
    // puntaje: cruza el plano del aro hacia abajo estando adentro
    if (b.prevY > H.y && b.p.y <= H.y && !b.cruzo) { b.cruzo = true; (J.dbg ||= []).push([+(b.p.x - H.x).toFixed(2), +(b.p.z - (BZ + 0.06 + RIM_DZ)).toFixed(2), b.rimHit]); }
    if (!b.anotada && b.prevY > H.y && b.p.y <= H.y && b.v.y < 0 && Math.hypot(b.p.x - H.x, b.p.z - (BZ + 0.06 + RIM_DZ)) < R - 0.08) {
      b.anotada = true; encesto(b);
    }
  }

  function encesto(b) {
    racha++; aciertos++;
    const swish = !b.rimHit;
    const pts = 2 + (swish ? 1 : 0) + Math.min(racha - 1, 3);
    J.sumar(pts);
    J.hud.toast(swish ? `¡Limpia! +${pts}` : `¡Adentro! +${pts}`, 1000);
    J.hud.info(racha > 1 ? `Racha x${racha}` : '');
    J.sfx.bien(); J.chispas(V3(H.x, H.y - 0.2, BZ + 0.06 + RIM_DZ), 14, { vel: 3 });
    if (swish || racha % 3 === 0) { J.confeti(V3(H.x, H.y, BZ + 0.7), 24, { vel: 4 }); }
    pet.festejar(); red.scale.y = 1.25; J.timeout(() => { red.scale.y = 1; }, 150);
    if (aciertos % 2 === 0) {
      H.tx = (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 1.3) + 0; if (Math.abs(H.tx - H.x) < 0.7) H.tx = -H.tx;
      H.ty = aciertos >= 6 ? rnd(2.8, 3.5) : 3.2;
      J.timeout(() => J.hud.toast('¡Se mueve el aro!', 900), 700);
    }
  }

  J.arrancar((dt, t) => {
    tiempo -= dt;
    J.hud.centro(`0:${String(Math.max(0, Math.ceil(tiempo))).padStart(2, '0')}`);
    if (tiempo < 10 && !avisado) { avisado = true; J.hud.toast('¡Últimos 10 segundos!', 1200); }
    if (tiempo <= 0 && !fin) {
      fin = true; J.input({ up: null });
      J.timeout(() => J.terminar(J.puntos, { titulo: J.puntos >= 25 ? '¡Qué puntería!' : '¡Tiempo!', sub: `${aciertos} aciertos` }), 700);
      J.jugando = false; // queda corriendo el post para animaciones
    }
    updateComun(dt, t);
  }, { alEmpezar: () => J.hud.toast('Deslizá hacia arriba para tirar', 1800) });
  function updateComun(dt, t) {
    H.x = damp(H.x, H.tx, 4, dt); H.y = damp(H.y, H.ty, 4, dt); aplicarAro();
    const n = Math.max(1, Math.ceil(dt / 0.008));
    for (let k = 0; k < n; k++) bolas.forEach((b) => { if (b.estado === 'vuela') pasoBola(b, dt / n); });
    for (let i = bolas.length - 1; i >= 0; i--) {
      const b = bolas[i];
      if (b.estado === 'mano') { b.t += dt; const s = Math.min(1, b.t * 4); b.m.scale.setScalar(s); b.m.position.set(0, 1.0 + Math.sin(J.t * 3) * 0.05, 2.4); }
      else { b.vida += dt; b.m.rotation.x -= b.v.z * dt * 3; b.m.rotation.z += b.v.x * dt * 3; if (b.vida > 4.5 || (b.p.y < 0.3 && Math.hypot(b.v.x, b.v.z) < 0.2 && b.vida > 1.5)) { scene.remove(b.m); bolas.splice(i, 1); } }
    }
  }
  J.post = (dt, t) => { if (fin || J.terminado) updateComun(dt, t); };
  J.debugTiempo = (v) => { tiempo = v; };
  J.estado = () => ({ dbg: J.dbg, dbg2: J.dbg2, tiempo, aciertos, racha, bolas: bolas.length, hx: H.x });
  return J.fin;
}
