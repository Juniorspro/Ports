// Esquivá la lluvia: movete por la plataforma redonda (arrastrá), esquivá lo que cae mirando las sombras y juntá estrellas.
import { crearBase, THREE, V3, clamp, rnd, pick, damp } from './base.js';

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'esquiva', titulo: 'Esquivá la lluvia',
    ayuda: 'Arrastrá el dedo para mover a tu JBuddy. Mirá los círculos rojos del piso: ahí va a caer algo. ¡Juntá estrellas! Tenés 3 vidas.',
    fondo: 0xe8f1ff, fov: 50, plataFn: (p) => Math.round(p * 0.6),
  });
  const { scene, camera } = J;
  J.fondoDegradado('#d8ecff', '#ffe6ef');
  camera.position.set(0, 12.5, 12.2); camera.lookAt(0, 0.4, 0.3);
  J.sombra(0, 0, 0, 6, 30);
  const RP = 3.2;

  // ---- plataforma ----
  const tex = J.canvasTex(512, 512, (g, w, h) => {
    const c = w / 2; g.fillStyle = '#fff3d9'; g.fillRect(0, 0, w, h);
    ['#ffd3e6', '#fff3d9', '#cfeaff', '#fff3d9', '#e4dcff'].forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, c * (1 - i * 0.18), 0, 7); g.fill(); });
    g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * c * 0.62, c + Math.sin(a) * c * 0.62, 9, 0, 7); g.fill(); }
  });
  const plat = J.malla(new THREE.CylinderGeometry(RP, RP + 0.1, 0.6, 56), [J.mat(0xffb5d3, 0.6), J.mat(0xffffff, 0.8, 0, { map: tex }), J.mat(0xffb5d3, 0.6)], 0, -0.3, 0);
  J.malla(new THREE.TorusGeometry(RP, 0.12, 10, 56), J.mat(0xff8fb8, 0.5), 0, 0.02, 0, { cast: false }).rotation.x = Math.PI / 2;
  J.malla(new THREE.CylinderGeometry(0.9, 1.4, 2.2, 20), J.mat(0xd5c4ff, 0.7), 0, -1.7, 0);
  // nubes debajo
  const nub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), J.mat(0xffffff, 0.95, 0, { emissive: 0x9aa4b8, emissiveIntensity: 0.5 }), 36), od = new THREE.Object3D();
  for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), r = rnd(5, 9); for (let k = 0; k < 3; k++) { od.position.set(Math.cos(a) * r + (k - 1) * 1.2, -3.5 - rnd(0, 1.5), Math.sin(a) * r - 2); od.scale.set(rnd(1.2, 2), rnd(0.7, 1), rnd(1.2, 1.8)); od.updateMatrix(); nub.setMatrixAt(i * 3 + k, od.matrix); } }
  scene.add(nub);

  // ---- objetos que caen (3 formas instanciadas) + marcadores + estrellas ----
  const CAP = 14;
  const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, CAP); m.castShadow = true; m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m); return m; };
  const formas = [mk(new THREE.SphereGeometry(1, 18, 12), J.mat(0xffffff, 0.35)), mk(new THREE.BoxGeometry(2, 2, 2), J.mat(0xffffff, 0.4)), mk(new THREE.ConeGeometry(1, 2, 14), J.mat(0xffffff, 0.4))];
  const colores = [0xff8fb8, 0xffd36b, 0x7fdcb4, 0x8ad3ff, 0xb59cff, 0xffa27a].map((c) => new THREE.Color(c));
  const marc = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), CAP * 3);
  marc.frustumCulled = false; marc.count = 0; marc.setColorAt(0, new THREE.Color(1, 0, 0)); marc.renderOrder = 1; scene.add(marc);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.2 : 0.46; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const gStar = new THREE.ExtrudeGeometry(star, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }); gStar.translate(0, 0, -0.07);
  const iStar = new THREE.InstancedMesh(gStar, J.mat(0xffd24a, 0.25, 0.5, { emissive: 0x8a5a00, emissiveIntensity: 0.5 }), 4); iStar.frustumCulled = false; iStar.count = 0; iStar.castShadow = true; scene.add(iStar);

  // ---- mascota ----
  const pet = await J.cargarMascota({ alto: 1.3 });
  const P = { x: 0, z: 0, vx: 0, vz: 0, ang: 0, corre: false, giro: 0 };
  pet.grupo.position.set(0, 0, 0);

  const S = { vidas: 3, inv: 0, t: 0, estrellas: 0, sig: 1.2, sigS: 5, fin: false, finT: 0, tgt: null };
  const objs = [], stars = [];
  const info = () => { const v = clamp(S.vidas, 0, 3); J.hud.info('Vidas: ' + '♥'.repeat(v) + '♡'.repeat(3 - v)); };
  info();

  const adentro = (x, z, m = 0) => Math.hypot(x, z) < RP - m;
  J.input({
    down(p) { const r = J.rayo(p, 0); if (r) S.tgt = { x: r.x, z: r.z - 1.1 }; },
    move(p) { const r = J.rayo(p, 0); if (r) S.tgt = { x: r.x, z: r.z - 1.1 }; },
    up() { S.tgt = null; },
  });

  function soltarObjeto() {
    const dif = Math.min(1, S.t / 80);
    let x, z;
    if (Math.random() < 0.38) { x = P.x + rnd(-1.4, 1.4); z = P.z + rnd(-1.4, 1.4); const l = Math.hypot(x, z); if (l > RP - 0.3) { x *= (RP - 0.3) / l; z *= (RP - 0.3) / l; } }
    else { const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * (RP - 0.2); x = Math.cos(a) * r; z = Math.sin(a) * r; }
    const forma = (Math.random() * 3) | 0, r = rnd(0.34, 0.5 + dif * 0.2) * (forma === 1 ? 0.8 : 1);
    if (objs.filter((o) => o.forma === forma).length >= CAP) return;
    const g = 17 + dif * 12, h0 = 12;
    objs.push({ x, z, y: h0, vy: 0, g, r, forma, col: pick(colores), est: 'cae', t: 0, rot: V3(rnd(0, 6), rnd(0, 6), rnd(0, 6)), vr: V3(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)), golpeo: false, tot: Math.sqrt(2 * h0 / g) });
  }

  function herido(o) {
    S.vidas--; S.inv = 1.8; info(); o.golpeo = true;
    J.sfx.golpe(); J.sacudir(0.3, 0.35); pet.entristecer(); P.giro = 7;
    J.chispas(V3(P.x, 1, P.z), 14, { vel: 4, tam: 0.1 });
    if (S.vidas <= 0) { S.fin = true; S.finT = 0; J.hud.toast('¡Ay, te ganaron!', 1400); }
    else J.hud.toast('¡Auch!', 700);
  }

  const d = new THREE.Object3D(), cc = new THREE.Color();
  function dibujar(t) {
    const cnt = [0, 0, 0]; let nm = 0;
    objs.forEach((o) => {
      const m = formas[o.forma], i = cnt[o.forma]++;
      let sx = o.r, sy = o.r, sz = o.r;
      if (o.est === 'rebota') { const k = Math.max(0, 1 - o.t * 1.4); sx = sz = o.r * (1 + k * 0.3); sy = o.r * (1 - k * 0.3); if (o.t > 0.7) { const f = clamp(1 - (o.t - 0.7) / 0.35, 0, 1); sx *= f; sy *= f; sz *= f; } }
      d.position.set(o.x, o.y + (o.forma === 2 ? o.r : 0) * (o.est === 'cae' ? 0 : 0), o.z); d.rotation.set(o.rot.x, o.rot.y, o.rot.z); d.scale.set(sx, sy, sz); d.updateMatrix();
      m.setMatrixAt(i, d.matrix); m.setColorAt(i, o.col);
      if (o.est === 'cae') {
        const f = clamp(o.y / 12, 0, 1), s = o.r * (1.15 + f * 0.9), k = 1 - f; // se achica al acercarse
        d.position.set(o.x, 0.03, o.z); d.rotation.set(-Math.PI / 2, 0, 0); d.scale.set(s, s, s); d.updateMatrix();
        marc.setMatrixAt(nm, d.matrix); marc.setColorAt(nm, cc.setHSL(0.99, 0.95, 0.68 - k * 0.2)); nm++;
      }
    });
    formas.forEach((m, k) => { m.count = cnt[k]; m.instanceMatrix.needsUpdate = true; if (cnt[k]) m.instanceColor.needsUpdate = true; });
    marc.count = nm; marc.instanceMatrix.needsUpdate = true; if (nm) marc.instanceColor.needsUpdate = true;
    iStar.count = stars.length;
    stars.forEach((s, i) => { d.position.set(s.x, 0.7 + Math.sin(t * 3 + i) * 0.12, s.z); d.rotation.set(0, t * 2.2 + i, 0); const k = s.vida < 1.5 ? (Math.floor(t * 10) % 2 ? 1 : 0.4) : Math.min(1, s.edad * 4); d.scale.setScalar(k * 1.5); d.updateMatrix(); iStar.setMatrixAt(i, d.matrix); });
    iStar.instanceMatrix.needsUpdate = true;
  }

  function sumarPuntos() { const p = Math.floor(S.t) + S.estrellas * 5; if (p !== J.puntos) J.setPuntos(p); }

  J.arrancar((dt, t) => {
    if (!S.fin) {
      S.t += dt; S.inv = Math.max(0, S.inv - dt);
      const dif = Math.min(1, S.t / 80);
      S.sig -= dt;
      if (S.sig <= 0) { soltarObjeto(); if (Math.random() < 0.15 + dif * 0.3) soltarObjeto(); S.sig = Math.max(0.28, 1.0 - dif * 0.7) * rnd(0.8, 1.15); }
      S.sigS -= dt;
      if (S.sigS <= 0 && stars.length < 2) { const a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * (RP - 0.6); stars.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, vida: 7, edad: 0 }); S.sigS = rnd(4, 7); }
      // movimiento
      let ax = 0, az = 0;
      if (S.tgt) { const dx = S.tgt.x - P.x, dz = S.tgt.z - P.z, l = Math.hypot(dx, dz); const v = Math.min(7.2, l * 9); if (l > 0.04) { ax = dx / l * v; az = dz / l * v; } }
      P.vx = damp(P.vx, ax, 14, dt); P.vz = damp(P.vz, az, 14, dt);
      P.x += P.vx * dt; P.z += P.vz * dt;
      const l = Math.hypot(P.x, P.z); if (l > RP - 0.35) { P.x *= (RP - 0.35) / l; P.z *= (RP - 0.35) / l; }
      const sp = Math.hypot(P.vx, P.vz);
      if (sp > 0.8 && !P.corre) { P.corre = true; pet.play('correr'); } else if (sp < 0.4 && P.corre) { P.corre = false; pet.parar(); }
      if (sp > 0.6) P.ang = Math.atan2(P.vx, P.vz);
      // objetos
      objs.forEach((o) => {
        o.t += dt; o.rot.addScaledVector(o.vr, dt);
        if (o.est === 'cae') {
          o.vy -= o.g * dt; o.y += o.vy * dt;
          if (!o.golpeo && S.inv <= 0 && o.y - o.r < 1.15 && o.y + o.r > 0.1 && Math.hypot(o.x - P.x, o.z - P.z) < o.r * 1.0 + 0.36) { herido(o); o.est = 'rebota'; o.t = 0.7; o.vy = 0; }
          else if (o.y <= o.r) { o.y = o.r; o.est = 'rebota'; o.t = 0; o.vy = 0; J.sfx.tono(140, 0.12, { hasta: 70, vol: 0.14, tipo: 'triangle' }); J.chispas(V3(o.x, 0.2, o.z), 4, { vel: 1.8, tam: 0.05, grav: 4 }); }
        }
      });
      for (let i = objs.length - 1; i >= 0; i--) if (objs[i].est === 'rebota' && objs[i].t > 1.05) objs.splice(i, 1);
      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i]; s.vida -= dt; s.edad += dt;
        if (Math.hypot(s.x - P.x, s.z - P.z) < 0.75) { stars.splice(i, 1); S.estrellas++; J.sfx.moneda(); J.chispas(V3(s.x, 1, s.z), 16, { vel: 3.5 }); J.hud.toast('¡Estrella! +5', 700); if (S.estrellas % 2 === 0) pet.festejar(); }
        else if (s.vida <= 0) stars.splice(i, 1);
      }
      sumarPuntos();
    } else {
      S.finT += dt; P.vx *= 0.9; P.vz *= 0.9;
      objs.forEach((o) => { o.t += dt; if (o.est === 'cae') { o.vy -= o.g * dt; o.y += o.vy * dt; if (o.y <= o.r) { o.y = o.r; o.est = 'rebota'; o.t = 0; } } });
      if (S.finT > 1.6 && !J.terminado) J.terminar(J.puntos, { titulo: '¡Se acabó la lluvia!', sub: `${Math.floor(S.t)} s · ${S.estrellas} estrellas` });
    }
  });
  J.post = (dt, t) => {
    if (!J.jugando && !S.fin && !J.terminado) { /* quieto */ }
    pet.grupo.position.set(P.x, 0, P.z);
    // girar hacia donde va (camino más corto)
    let da = P.ang - pet.grupo.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da));
    P.giro = damp(P.giro, 0, 4, dt);
    pet.grupo.rotation.y += da * Math.min(1, dt * 12) + P.giro * dt;
    pet.grupo.visible = S.inv <= 0 || Math.floor(t * 14) % 2 === 0;
    if (J.terminado || S.fin) objs.forEach((o) => { if (o.est === 'rebota') o.t += 0; });
    dibujar(t);
  };
  J.estado = () => ({ vidas: S.vidas, t: +S.t.toFixed(1), objs: objs.length, est: S.estrellas, fin: S.fin });
  J.herirTest = () => { if (S.fin) return; S.inv = 0; herido({}); };
  return J.fin;
}
