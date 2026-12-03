// Bajada en trineo: arrastrá el dedo para esquivar árboles y rocas, juntá monedas. Cada vez más rápido.
import { crearBase, THREE, V3, clamp, rnd, pick, damp } from './base.js';

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'trineo', titulo: 'Bajada en trineo',
    ayuda: 'Arrastrá el dedo a izquierda y derecha para esquivar árboles y rocas. ¡Juntá monedas! Tenés 3 vidas.',
    fondo: 0xcfe9ff, fov: 58, niebla: [0xe9f3fb, 28, 92], plataFn: (p) => Math.round(p * 0.28),
  });
  const { scene, camera } = J;
  J.fondoDegradado('#a9d8ff', '#eaf3fb');
  const LIM = 3.9;

  // ---- suelo con textura que se desplaza ----
  const tx = J.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4f9ff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(150,185,225,${rnd(0.08, 0.2)})`; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(3, 14), rnd(1.5, 5), 0, 0, 7); g.fill(); }
    for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(160,195,230,.25)'; g.lineWidth = 3; g.beginPath(); const y = rnd(0, h); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 14, w * 0.6, y - 14, w, y); g.stroke(); }
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(7, 40);
  const suelo = J.malla(new THREE.PlaneGeometry(42, 240), J.mat(0xffffff, 0.85, 0, { map: tx }), 0, 0, -100, { cast: false });
  suelo.rotation.x = -Math.PI / 2;

  // ---- geometrías compartidas ----
  const perf = [[0, 0.5], [0.95, 0.55], [0.5, 0.95], [0.82, 1.25], [0.4, 1.75], [0.65, 2.0], [0.25, 2.5], [0.42, 2.7], [0, 3.15]].map(([r, y]) => new THREE.Vector2(r, y));
  const gTree = new THREE.LatheGeometry(perf, 10); gTree.scale(1.3, 1.3, 1.3);
  const gTrunk = new THREE.CylinderGeometry(0.13, 0.17, 0.6, 8); gTrunk.translate(0, 0.3, 0); gTrunk.scale(1.3, 1.3, 1.3);
  const gRock = new THREE.IcosahedronGeometry(0.6, 1);
  { const p = gRock.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.22 * Math.sin(x * 9.1 + z * 5.3) * Math.cos(y * 7.7 + x * 3.1); p.setXYZ(i, x * k * 1.15, y * k * 0.8, z * k); } gRock.computeVertexNormals(); gRock.scale(1.25, 1.25, 1.25); }
  const gCoin = new THREE.CylinderGeometry(0.34, 0.34, 0.09, 18); gCoin.rotateX(Math.PI / 2);
  const gMound = new THREE.SphereGeometry(1, 12, 8);

  function lote(geo, mat, cap, cast) {
    const m = new THREE.InstancedMesh(geo, mat, cap); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
    const L = { m, it: [], cap };
    L.add = (o) => { if (L.it.length < cap) { L.it.push(o); return true; } return false; };
    return L;
  }
  const matFol = J.mat(0x3f9a73, 0.7), matTrunk = J.mat(0x8a5a3c, 0.8);
  const Ltree = lote(gTree, matFol, 28, true), Ltrunk = lote(gTrunk, matTrunk, 28, true);
  const Lrock = lote(gRock, J.mat(0x9db0c8, 0.7), 16, true);
  const Lcoin = lote(gCoin, J.mat(0xffd24a, 0.3, 0.6, { emissive: 0x6a4a00, emissiveIntensity: 0.35 }), 48, false);
  const Ldec = lote(gTree, J.mat(0x4fae86, 0.75), 70, false), Ldect = lote(gTrunk, matTrunk, 70, false);
  const Lmound = lote(gMound, J.mat(0xffffff, 0.9), 24, false);
  const d = new THREE.Object3D();
  function pintar(L, dt, dz, fnExtra, par) {
    const it = L.it;
    for (let i = it.length - 1; i >= 0; i--) {
      const o = it[i]; o.z += dz;
      if (o.z > 9) { it.splice(i, 1); }
    }
    for (let i = 0; i < L.cap; i++) {
      const o = it[i];
      if (!o) { d.scale.setScalar(0); d.position.set(0, -10, 0); d.rotation.set(0, 0, 0); }
      else { d.position.set(o.x, o.y || 0, o.z); d.scale.set(o.sx ?? o.s, o.sy ?? o.s, o.sz ?? o.s); d.rotation.set(0, o.ry || 0, 0); if (fnExtra) fnExtra(o, d); }
      d.updateMatrix(); L.m.setMatrixAt(i, d.matrix); if (par) par.setMatrixAt(i, d.matrix);
    }
    L.m.instanceMatrix.needsUpdate = true; if (par) par.instanceMatrix.needsUpdate = true;
  }

  // ---- trineo + mascota ----
  const sled = new THREE.Group(); scene.add(sled);
  const rojo = J.mat(0xff6f91, 0.45), madera = J.mat(0xd49a62, 0.55), metal = J.mat(0xcfd8e6, 0.25, 0.7);
  J.malla(new THREE.BoxGeometry(1.05, 0.1, 1.7), rojo, 0, 0.3, 0, { padre: sled });
  J.malla(new THREE.BoxGeometry(1.15, 0.06, 0.22), madera, 0, 0.38, 0.4, { padre: sled });
  J.malla(new THREE.BoxGeometry(1.15, 0.06, 0.22), madera, 0, 0.38, -0.45, { padre: sled });
  [-0.42, 0.42].forEach((x) => {
    const r = J.malla(new THREE.CapsuleGeometry(0.045, 1.75, 4, 8), metal, x, 0.1, 0, { padre: sled }); r.rotation.x = Math.PI / 2;
    const c = J.malla(new THREE.TorusGeometry(0.2, 0.045, 6, 12, Math.PI * 0.6), metal, x, 0.26, -0.98, { padre: sled }); c.rotation.set(0, Math.PI / 2, Math.PI * 0.2);
    [-0.5, 0.5].forEach((z) => J.malla(new THREE.BoxGeometry(0.06, 0.2, 0.08), madera, x, 0.2, z, { padre: sled }));
  });
  const rope = J.malla(new THREE.TorusGeometry(0.4, 0.015, 4, 16, Math.PI), J.mat(0xffe27a, 0.8), 0, 0.3, -0.95, { padre: sled, cast: false }); rope.rotation.set(Math.PI / 2, 0, 0);
  const pet = await J.cargarMascota({ alto: 1.15 });
  scene.remove(pet.grupo); sled.add(pet.grupo); pet.grupo.position.set(0, 0.36, 0.1); pet.grupo.rotation.y = Math.PI;

  // ---- estado ----
  const S = { x: 0, tx: 0, vx: 0, v: 11, dist: 0, monedas: 0, vidas: 3, inv: 0, tgrace: 3, sig: -8, sigDec: 0, tiempo: 0, ox: 0, sx: 0, fin: false, spray: 0, t0: 0 };
  const info = () => J.hud.info('Vidas: ' + '♥'.repeat(S.vidas) + '♡'.repeat(3 - S.vidas));
  info();
  camera.position.set(0, 4.6, 9); camera.lookAt(0, 0, -6);
  J.sombra(0, 0, -6, 12, 40);

  J.input({
    down(p) { S.ox = S.tx; S.sx = p.x; },
    move(p) { S.tx = clamp(S.ox + (p.x - S.sx) / 195 * 6.2, -LIM, LIM); },
  });
  const teclas = {};
  J.escuchar(window, 'keydown', (e) => { teclas[e.key] = 1; });
  J.escuchar(window, 'keyup', (e) => { delete teclas[e.key]; });

  const slots = [-3.2, -1.6, 0, 1.6, 3.2];
  const COL = [0xffffff, 0xdfeeff];
  function fila(z) {
    const dif = Math.min(1, S.tiempo / 70);
    const tipo = Math.random();
    const libres = slots.map((x, i) => i);
    const k = tipo < 0.18 ? 0 : 1 + (Math.random() < 0.4 + dif * 0.5 ? 1 : 0) + (dif > 0.4 && Math.random() < 0.3 ? 1 : 0);
    const bloq = [];
    for (let i = 0; i < k; i++) { const j = libres.splice((Math.random() * libres.length) | 0, 1)[0]; bloq.push(j); }
    bloq.forEach((j) => {
      const x = slots[j] + rnd(-0.25, 0.25);
      if (Math.random() < 0.62) { const s = rnd(0.9, 1.25); Ltree.add({ x, z, s, r: 0.78 * s, ry: rnd(0, 6) }); }
      else { const s = rnd(0.9, 1.4); Lrock.add({ x, z, y: 0.18 * s, sx: s, sy: s, sz: s, s, r: 0.82 * s, ry: rnd(0, 6) }); }
    });
    // monedas en un carril libre
    if (libres.length && Math.random() < 0.7) {
      const j = pick(libres), x = slots[j], n = 3 + ((Math.random() * 3) | 0);
      for (let i = 0; i < n; i++) Lcoin.add({ x: x + Math.sin(i * 0.9) * (Math.random() < 0.3 ? 0.6 : 0), z: z + 1.4 * i - n, y: 0.55, s: 1, r: 0.8 });
    }
  }
  function decor(z) {
    [-1, 1].forEach((sg) => {
      if (Math.random() < 0.85) { const s = rnd(0.9, 1.7), x = sg * rnd(5.6, 12); Ldec.add({ x, z: z + rnd(-1, 1), s, ry: rnd(0, 6) }); }
    });
    if (Math.random() < 0.5) { const sg = Math.random() < 0.5 ? -1 : 1, s = rnd(0.8, 2.2); Lmound.add({ x: sg * rnd(5, 10), z, y: 0, sx: s * 1.4, sy: s * 0.35, sz: s, s }); }
  }
  // árbol y tronco comparten posición: sincronizamos z (decorativos se acomodan con el mismo dz)

  function golpe(o, L) {
    S.vidas--; S.inv = 1.7; S.v = Math.max(9, S.v * 0.62); info();
    J.sfx.golpe(); J.sacudir(0.25, 0.35); pet.entristecer();
    J.chispas(V3(sled.position.x, 0.8, -0.2), 16, { colores: COL, vel: 4, tam: 0.09, vida: 0.9 });
    o.z = 99; // sale
    if (S.vidas <= 0) { S.fin = true; S.t0 = 0; J.hud.toast('¡Uy, te chocaste!', 1500); }
    else J.hud.toast('¡Cuidado!', 700);
  }

  function actualizarPuntos() {
    const p = Math.floor(S.dist / 8) + S.monedas * 3;
    if (p !== J.puntos) J.setPuntos(p);
  }

  J.arrancar((dt, t) => {
    if (!S.fin) {
      S.tiempo += dt;
      const objetivo = Math.min(27, 11 + S.tiempo * 0.2);
      S.v = damp(S.v, objetivo, 0.8, dt);
      S.dist += S.v * dt;
      if (teclas.ArrowLeft || teclas.a) S.tx = clamp(S.tx - 7 * dt, -LIM, LIM);
      if (teclas.ArrowRight || teclas.d) S.tx = clamp(S.tx + 7 * dt, -LIM, LIM);
      const px = S.x; S.x = damp(S.x, S.tx, 9, dt); S.vx = (S.x - px) / dt;
      S.inv = Math.max(0, S.inv - dt);
      // generar
      S.sig += S.v * dt;
      const gap = Math.max(7.5, 15 - S.tiempo * 0.1);
      while (S.sig > 0) { S.sig -= gap; if (S.tiempo > S.tgrace) fila(-70 - S.sig); else if (Math.random() < 0.5) { const j = pick(slots); for (let i = 0; i < 4; i++) Lcoin.add({ x: j, z: -70 - i * 1.4, y: 0.55, s: 1, r: 0.8 }); } }
      S.sigDec += S.v * dt; while (S.sigDec > 5) { S.sigDec -= 5; decor(-80 - S.sigDec); }
      // colisiones
      const px0 = S.x;
      [Ltree, Lrock].forEach((L) => L.it.forEach((o) => { if (o.z > 5) return; if (S.inv <= 0 && Math.abs(o.z) < 1.4 && Math.hypot(o.x - px0, o.z) < o.r + 0.42) golpe(o, L); }));
      Lcoin.it.forEach((o) => { if (o.z < 5 && Math.hypot(o.x - px0, o.z) < o.r) { o.z = 99; S.monedas++; J.sfx.moneda(); J.chispas(V3(px0, 0.9, 0), 6, { vel: 2.5 }); if (S.monedas % 5 === 0) pet.festejar(); } });
      actualizarPuntos();
    } else {
      S.t0 += dt; S.v = damp(S.v, 0, 3, dt); S.dist += S.v * dt;
      if (S.t0 > 1.6 && !J.terminado) J.terminar(J.puntos, { titulo: '¡Fin de la bajada!', sub: `${Math.round(S.dist)} m · ${S.monedas} monedas` });
    }
  });

  J.post = (dt, t) => {
    const dz = S.v * dt;
    // sincronizamos tronco con el árbol: ambos avanzan igual
    pintar(Ltree, dt, dz, null, Ltrunk.m);
    pintar(Lrock, dt, dz);
    pintar(Lcoin, dt, dz, (o, dd) => { dd.rotation.y = t * 3 + o.x; });
    pintar(Ldec, dt, dz, null, Ldect.m); pintar(Lmound, dt, dz);
    tx.offset.y += dz / 6 * (1 / 1);
    // trineo
    sled.position.set(S.x, 0, 0);
    const lean = clamp(-S.vx * 0.06, -0.5, 0.5);
    sled.rotation.z = damp(sled.rotation.z, lean, 10, dt);
    sled.rotation.y = damp(sled.rotation.y, clamp(-S.vx * 0.03, -0.3, 0.3), 8, dt);
    sled.rotation.x = Math.sin(t * 9) * 0.01 * S.v / 10;
    sled.visible = S.inv <= 0 || Math.floor(t * 14) % 2 === 0;
    // cámara
    camera.position.x = damp(camera.position.x, S.x * 0.6, 5, dt);
    camera.fov = 58 + clamp((S.v - 11) * 0.45, 0, 8); camera.updateProjectionMatrix();
    camera.lookAt(S.x * 0.35, 0, -6.5);
    J.sombra(S.x, 0, -6, 12, 40);
    if (J.jugando && !S.fin && S.v > 6) { S.spray -= dt; if (S.spray < 0) { S.spray = 0.05; J.chispas(V3(S.x + rnd(-0.3, 0.3), 0.2, 0.9), 1, { colores: COL, vel: 1.2, tam: 0.06, vida: 0.7, grav: 1.5, dir: V3(0, 0.3, 2) }); } }
  };
  J.estado = () => ({ vidas: S.vidas, dist: Math.round(S.dist), v: +S.v.toFixed(1), monedas: S.monedas, fin: S.fin, arboles: Ltree.it.length, rocas: Lrock.it.length });
  J.saltarTiempo = (s) => { S.tiempo += s; S.sig += 60; };
  J.chocar = () => { S.inv = 0; S.vidas = 1; golpe({ z: 0, x: S.x }, Lrock); };
  return J.fin;
}
