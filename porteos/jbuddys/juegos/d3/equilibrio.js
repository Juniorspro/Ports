// Equilibrio: tu JBuddy está sobre una tabla. Arrastrá el dedo (o inclinás el celu) para inclinarla hacia donde querés que vaya.
import { crearBase, THREE, V3, clamp, rnd, pick, damp } from './base.js';

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'equilibrio', titulo: 'Equilibrio',
    ayuda: 'Tu JBuddy se desliza hacia el lado que baja. Arrastrá el dedo (o inclinás el celu) hacia donde quieras llevarlo y mantenelo sobre la tabla mientras caen cositas.',
    fondo: 0xd8ecff, fov: 55, plataFn: (p) => Math.round(p * 0.55),
  });
  const { scene, camera } = J;
  J.fondoDegradado('#c6e5ff', '#ffe9dd');
  camera.position.set(0, 2.9, 10.6); camera.lookAt(0, 2.5, 0);
  J.sombra(0, 2, 0, 7, 30);
  const PIV = 1.25, HL = 1.9, TH = 0.09;

  // ---- escenario ----
  const suelo = J.malla(new THREE.CircleGeometry(12, 48), J.mat(0xcdeedb, 0.95), 0, 0, 0, { cast: false }); suelo.rotation.x = -Math.PI / 2;
  const redondel = J.malla(new THREE.CircleGeometry(3.4, 40), J.mat(0xffd1e3, 0.9), 0, 0.01, 0, { cast: false }); redondel.rotation.x = -Math.PI / 2;
  const tri = new THREE.Shape(); tri.moveTo(-0.95, 0); tri.lineTo(0.95, 0); tri.lineTo(0, 1.2); tri.closePath();
  const gTri = new THREE.ExtrudeGeometry(tri, { depth: 1.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); gTri.translate(0, 0, -0.75);
  J.malla(gTri, J.mat(0xb99cff, 0.5), 0, 0.02, 0);
  // globos de fondo
  const glob = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 14, 10), J.mat(0xffffff, 0.3), 9), od = new THREE.Object3D();
  const cols = [0xff8fb8, 0xffd36b, 0x8ad3ff, 0xb59cff, 0x7fdcb4];
  for (let i = 0; i < 9; i++) { od.position.set(-4 + i * 1.0 + rnd(-0.3, 0.3), 4.5 + rnd(-0.5, 2.5), -3 - rnd(0, 2)); od.scale.set(1, 1.2, 1); od.updateMatrix(); glob.setMatrixAt(i, od.matrix); glob.setColorAt(i, new THREE.Color(cols[i % 5])); }
  scene.add(glob);

  // ---- tabla ----
  const tabla = new THREE.Group(); tabla.position.set(0, PIV, 0); scene.add(tabla);
  const mTabla = J.mat(0xffa5c8, 0.5);
  J.malla(new THREE.BoxGeometry(HL * 2 + 0.3, TH * 2, 1.5), mTabla, 0, 0, 0, { padre: tabla });
  const franja = J.malla(new THREE.BoxGeometry(HL * 2 - 0.2, 0.01, 1.2), J.mat(0xfff0f6, 0.6), 0, TH + 0.002, 0, { padre: tabla, cast: false });
  const capL = J.mat(0xffd36b, 0.4), capR = J.mat(0xffd36b, 0.4);
  J.malla(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 14), capL, -HL - 0.15, 0, 0, { padre: tabla }).rotation.x = Math.PI / 2;
  J.malla(new THREE.CylinderGeometry(0.22, 0.22, 1.6, 14), capR, HL + 0.15, 0, 0, { padre: tabla }).rotation.x = Math.PI / 2;

  // ---- mascota ----
  const pet = await J.cargarMascota({ alto: 1.4 });
  scene.remove(pet.grupo); tabla.add(pet.grupo); pet.grupo.position.set(0, TH, 0);

  // ---- items ----
  const geos = [new THREE.SphereGeometry(0.28, 16, 12), new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.ConeGeometry(0.3, 0.6, 14), new THREE.CylinderGeometry(0.26, 0.26, 0.3, 16)];
  const mats = cols.map((c) => J.mat(c, 0.4));
  const gMarc = new THREE.CircleGeometry(0.4, 20), mMarc = new THREE.MeshBasicMaterial({ color: 0xff6f91, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
  const items = [];
  const S = { tilt: 0, s: 0, vs: 0, t: 0, ctrl: 0, tocando: false, drag: 0, sig: 1.5, cont: 0, caido: false, fin: false, finT: 0, gust: 0, caeV: V3(), orient: null, orientOn: false };
  const info = () => J.hud.info('');

  J.input({
    down(p) { S.tocando = true; S.drag = clamp((p.x - 195) / 195, -1, 1) * 0.55; },
    move(p) { S.drag = clamp((p.x - 195) / 195, -1, 1) * 0.55; },
    up() { S.tocando = false; },
  });
  J.escuchar(window, 'deviceorientation', (e) => { if (e.gamma != null && Math.abs(e.gamma) > 0.01) { S.orient = clamp(e.gamma / 28, -1, 1) * 0.55; S.orientOn = true; } });

  function nuevoItem() {
    const dif = Math.min(1, S.t / 70);
    const near = Math.random() < 0.35;
    let s = near ? clamp(S.s + rnd(-1.1, 1.1), -HL + 0.3, HL - 0.3) : rnd(-HL + 0.35, HL - 0.35);
    const gi = (Math.random() * geos.length) | 0, ma = pick(mats), r = [0.28, 0.25, 0.3, 0.26][gi];
    const m = new THREE.Mesh(geos[gi], ma); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const mk = new THREE.Mesh(gMarc, mMarc); mk.rotation.x = -Math.PI / 2; mk.position.set(s, TH + 0.015, 0); tabla.add(mk);
    items.push({ m, mk, s, vs: 0, y: 9.5, vy: 0, r, est: 'cae', peso: 1 + dif * 1.2 + Math.random() * 0.4, rot: V3(rnd(0, 6), rnd(0, 6), 0), vr: rnd(-3, 3), gi });
  }
  const q = new THREE.Quaternion();
  function posItem(o) {
    const c = Math.cos(S.tilt), sn = Math.sin(S.tilt);
    if (o.est === 'cae') { // cae en coordenadas de la tabla (horizontal)
      o.m.position.set(o.s * c + (TH + o.r) * sn, o.y, 0);
      o.m.rotation.set(o.rot.x + J.t * o.vr, o.rot.y + J.t * o.vr * 0.7, 0);
    }
  }

  function terminarPartida() {
    S.fin = true; S.finT = 0; J.sfx.caida(); pet.entristecer(); J.hud.toast('¡Se cayó!', 1500);
    // el JBuddy sale despedido de la tabla
    const wp = V3(); pet.grupo.getWorldPosition(wp); tabla.remove(pet.grupo); scene.add(pet.grupo); pet.grupo.position.copy(wp);
    S.caeV.set(Math.sign(S.s) * 2.6, 3.5, 0.5); pet.grupo.rotation.set(0, 0, 0);
  }

  J.arrancar((dt, t) => {
    if (!S.fin) {
      S.t += dt;
      const dif = Math.min(1, S.t / 70);
      // objetivo de inclinación: control + viento + peso de las cosas
      const ctrl = S.tocando ? S.drag : (S.orientOn ? S.orient : 0);
      S.ctrl = damp(S.ctrl, ctrl, S.tocando || S.orientOn ? 14 : 4, dt);
      S.gust = (Math.sin(S.t * 0.8) * 0.04 + Math.sin(S.t * 2.1 + 1.3) * 0.03) * (0.5 + dif * 1.5);
      let torque = 1.4 * S.s; items.forEach((o) => { if (o.est === 'quieto') torque += o.peso * o.s; });
      const tObj = clamp(S.ctrl + S.gust + torque * 0.024, -0.62, 0.62);
      S.tilt = damp(S.tilt, tObj, 9, dt);
      tabla.rotation.z = -S.tilt;
      // la mascota se desliza
      const g = 9.5;
      S.vs += g * Math.sin(S.tilt) * dt; S.vs *= Math.exp(-0.55 * dt);
      S.s += S.vs * dt;
      pet.grupo.position.set(S.s, TH, 0);
      pet.lean = damp(pet.lean, clamp(S.vs * 0.06 - S.tilt * 0.3, -0.5, 0.5) * -1, 8, dt);
      const peligro = Math.abs(S.s) > 1.35;
      capL.emissive.setHex(peligro && S.s < 0 ? 0xff2244 : 0x000000); capR.emissive.setHex(peligro && S.s > 0 ? 0xff2244 : 0x000000);
      capL.emissiveIntensity = capR.emissiveIntensity = 0.6 + Math.sin(t * 14) * 0.3;
      if (peligro && Math.floor(S.t * 3) !== S.avisoT) { S.avisoT = Math.floor(S.t * 3); J.sfx.tono(660, 0.05, { vol: 0.06, tipo: 'square' }); }
      if (Math.abs(S.s) > HL + 0.05) terminarPartida();
      // cositas
      S.sig -= dt;
      if (S.sig <= 0) { nuevoItem(); S.sig = Math.max(0.85, 2.4 - dif * 1.6) * rnd(0.8, 1.2); }
      for (let i = items.length - 1; i >= 0; i--) {
        const o = items[i];
        if (o.est === 'cae') {
          const g2 = 15; o.vy -= g2 * dt; o.y += o.vy * dt;
          const sup = PIV - o.s * Math.sin(S.tilt) + (TH + o.r) * Math.cos(S.tilt);
          if (o.y <= sup && o.vy < 0) {
            o.est = 'quieto'; tabla.remove(o.mk); scene.remove(o.m); tabla.add(o.m); o.m.position.set(o.s, TH + o.r, 0); o.m.rotation.set(0, o.rot.y, 0);
            S.cont++; J.sfx.madera(); J.chispas(V3(o.s * Math.cos(S.tilt), sup, 0), 5, { vel: 1.8, tam: 0.05, grav: 4 }); J.sacudir(0.05, 0.12);
            // empuje a la mascota si cae cerca
            const dd = S.s - o.s; if (Math.abs(dd) < 0.9) { S.vs += Math.sign(dd || 1) * (1.8 + o.peso); J.hud.toast('¡Cuidado!', 600); }
            if (S.cont % 6 === 0) pet.festejar();
          }
          posItem(o);
        } else {
          o.vs += g * 0.8 * Math.sin(S.tilt) * dt; o.vs *= Math.exp(-0.7 * dt); o.s += o.vs * dt;
          o.m.position.x = o.s; o.m.position.y = TH + o.r; o.m.rotation.z -= o.vs * dt / o.r * (o.gi === 0 || o.gi === 3 ? 1 : 0.2);
          if (Math.abs(o.s) > HL + 0.2) { // se cae de la tabla
            const wp = V3(); o.m.getWorldPosition(wp); tabla.remove(o.m); scene.add(o.m); o.m.position.copy(wp); o.est = 'sale'; o.vx = o.vs; o.vy = 0;
          }
        }
      }
      const p = Math.floor(S.t) + S.cont * 2; if (p !== J.puntos) J.setPuntos(p);
    } else {
      S.finT += dt; S.caeV.y -= 16 * dt; pet.grupo.position.addScaledVector(S.caeV, dt); pet.grupo.rotation.z += -Math.sign(S.caeV.x) * 5 * dt;
      if (S.finT > 1.6 && !J.terminado) J.terminar(J.puntos, { titulo: '¡Se cayó!', sub: `${Math.floor(S.t)} segundos · ${S.cont} cositas` });
    }
  });
  J.post = (dt) => {
    for (let i = items.length - 1; i >= 0; i--) {
      const o = items[i];
      if (o.est === 'sale') { o.vy -= 16 * dt; o.m.position.x += o.vx * dt; o.m.position.y += o.vy * dt; o.m.rotation.z += 4 * dt; if (o.m.position.y < -2) { scene.remove(o.m); items.splice(i, 1); } }
      else if (o.est === 'cae' && !J.jugando) posItem(o);
    }
    if (!J.jugando && !S.fin && !J.terminado) { tabla.rotation.z = Math.sin(J.t) * 0.02; }
  };
  J.estado = () => ({ t: +S.t.toFixed(1), tilt: +S.tilt.toFixed(2), s: +S.s.toFixed(2), items: items.length, cont: S.cont, fin: S.fin });
  J.empujar = (v) => { S.vs += v; };
  return J.fin;
}
