// Torre de bloques: tocá para soltar el bloque que se desliza. Lo que sobresale se corta. ¡A apilar alto!
import { crearBase, THREE, V3, clamp, rnd, damp } from './base.js';

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'torre', titulo: 'Torre de bloques',
    ayuda: 'Tocá la pantalla para soltar el bloque justo arriba del anterior. Lo que sobresale se cae. ¡Apilá lo más alto que puedas!',
    fondo: 0xfde8d8, fov: 32, niebla: [0xe6f3f0, 55, 120], plataFn: (p) => Math.round(p * 1.4),
  });
  const { scene, camera } = J;
  J.fondoDegradado('#cfe8ff', '#ffe9dc');
  scene.add(camera);
  const H = 0.5, BASE = 3, A = 3.1;

  // ---- escenario ----
  const suelo = J.malla(new THREE.CircleGeometry(40, 48), J.mat(0xc6ecd8, 0.95), 0, -0.5, 0, { cast: false }); suelo.rotation.x = -Math.PI / 2;
  J.malla(new THREE.CylinderGeometry(2.7, 2.9, 0.5, 40), J.mat(0xc9b6ff, 0.6), 0, -0.25, 0);
  J.malla(new THREE.CylinderGeometry(2.4, 2.4, 0.02, 40), J.mat(0xe3d8ff, 0.7), 0, 0.012, 0, { cast: false });

  // nubes (instanciadas)
  const nubes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), J.mat(0xffffff, 0.9, 0, { transparent: true, opacity: 0.92 }), 150);
  const od = new THREE.Object3D();
  for (let i = 0; i < 50; i++) {
    const ang = Math.PI * 0.55 + rnd(-0.9, 0.9) + Math.PI * (Math.random() < 0.25 ? 1.2 : 0), rad = rnd(9, 17), y = i * 1.4 + rnd(-1, 4);
    for (let k = 0; k < 3; k++) { od.position.set(Math.cos(ang) * rad + (k - 1) * 1.1, y + (k === 1 ? 0.5 : 0), Math.sin(ang) * rad); od.scale.set(rnd(1, 1.6), rnd(0.7, 1), rnd(1, 1.4)); od.updateMatrix(); nubes.setMatrixAt(i * 3 + k, od.matrix); }
  }
  scene.add(nubes);

  // ---- bloques ----
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const placed = new THREE.InstancedMesh(geo, J.mat(0xffffff, 0.45), 260);
  placed.castShadow = placed.receiveShadow = true; placed.count = 0; placed.frustumCulled = false; scene.add(placed);
  const col = (n) => new THREE.Color().setHSL(((n * 13 + 330) % 360) / 360, 0.62, 0.7);
  let top = { x: 0, z: 0, w: BASE, d: BASE, y: 0 }; // y = cara superior
  let n = 0, movil = null, escombros = [], perfect = 0;
  const dm = new THREE.Object3D();
  function colocar(b, nivel) {
    dm.position.set(b.x, b.y - H / 2, b.z); dm.scale.set(b.w, H, b.d); dm.rotation.set(0, 0, 0); dm.updateMatrix();
    placed.setMatrixAt(placed.count, dm.matrix); placed.setColorAt(placed.count, col(nivel)); placed.count++;
    placed.instanceMatrix.needsUpdate = true; placed.instanceColor.needsUpdate = true;
  }
  colocar({ ...top, y: 0.0001 + H, x: 0, z: 0 }, 0); top.y = H; top.w = top.d = BASE;

  function crearMovil() {
    const eje = n % 2 === 0 ? 'x' : 'z';
    const mat = J.mat(col(n + 1), 0.45);
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    movil = { m, eje, fase: -Math.PI / 2, w: top.w, d: top.d, w0: top.w, d0: top.d, om: Math.min(4.3, 1.7 + n * 0.045) };
    m.scale.set(top.w, H, top.d);
    posMovil();
  }
  function posMovil() {
    const o = Math.sin(movil.fase) * A;
    movil.p = (movil.eje === 'x' ? top.x : top.z) + o;
    movil.m.position.set(movil.eje === 'x' ? movil.p : top.x, top.y + H / 2, movil.eje === 'z' ? movil.p : top.z);
  }
  function escombro(x, y, z, w, d, color) {
    const mat = J.mat(color, 0.45); const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.scale.set(w, H, d); m.position.set(x, y, z); scene.add(m);
    escombros.push({ m, v: V3(rnd(-0.5, 0.5), 0, rnd(-0.5, 0.5)), w: V3(rnd(-2, 2), rnd(-1, 1), rnd(-2, 2)), t: 0 });
  }
  const anillo = J.malla(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false }), 0, 0, 0, { cast: false, recv: false });
  anillo.rotation.x = -Math.PI / 2; let anT = 9;

  // ---- mascota (colgada de la cámara, mira la torre desde abajo) ----
  const pet = await J.cargarMascota({ alto: 1.5 });
  scene.remove(pet.grupo); camera.add(pet.grupo);
  pet.grupo.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  pet.grupo.position.set(-0.72, -3.05, -12); pet.grupo.rotation.x = -0.32; pet.grupo.rotation.y = 0.35;

  // ---- cámara ----
  let ty = 2.2, dist = 1, tyV = 2.2;
  const orbita = V3(1, 0.78, 1).normalize(); orbita.set(orbita.x, 1, orbita.z);
  function camara(dt) {
    ty = damp(ty, tyV, 3, dt);
    const d = 31 * dist;
    camera.position.set(orbita.x * d, ty + orbita.y * d * 0.5, orbita.z * d);
    camera.lookAt(0, ty, 0);
    J.sombra(0, ty, 0, 8 * dist, 60 * dist);
  }
  tyV = ty = 2.3; camara(1);
  let finT = -1;

  const tono = [0, 2, 4, 5, 7, 9, 11, 12];
  function soltar() {
    if (!movil || finT >= 0) return;
    const eje = movil.eje, c = eje === 'x' ? top.x : top.z, s = eje === 'x' ? top.w : top.d;
    const delta = movil.p - c;
    const color = col(n + 1);
    if (Math.abs(delta) < 0.12) { // perfecto
      perfect++;
      const b = { x: top.x, z: top.z, w: top.w, d: top.d, y: top.y + H };
      if (perfect >= 3) { b.w = Math.min(BASE, b.w + 0.18); b.d = Math.min(BASE, b.d + 0.18); }
      n++; colocar(b, n); top = b;
      J.sumar(perfect > 1 ? 3 : 2);
      anillo.position.set(b.x, b.y, b.z); anillo.scale.set(b.w * 0.55, b.w * 0.55, 1); anillo.userData.k = b.w; anT = 0;
      J.chispas(V3(b.x, b.y + 0.2, b.z), 12, { vel: 3, spread: b.w * 0.4 });
      J.sfx.tono(523 * Math.pow(2, tono[Math.min(perfect, 7)] / 12), 0.22, { tipo: 'triangle', vol: 0.16 });
      J.hud.toast(perfect > 1 ? `¡Perfecto x${perfect}!` : '¡Perfecto!', 800);
      if (perfect === 3) pet.festejar(); else pet.saltar(0.25);
    } else {
      const ov = s - Math.abs(delta);
      if (ov <= 0.04) { // falla total
        movil.fase = 0; const m = movil.m; escombros.push({ m, v: V3(0, 0, 0), w: V3(rnd(-2, 2), 0, rnd(-2, 2)), t: 0 });
        movil = null; finT = 0; J.sfx.caida(); pet.entristecer(); J.hud.toast('¡Se cayó!', 1500); return;
      }
      perfect = 0;
      const b = { x: top.x, z: top.z, w: top.w, d: top.d, y: top.y + H };
      const nc = c + delta / 2, sg = Math.sign(delta);
      if (eje === 'x') { b.x = nc; b.w = ov; } else { b.z = nc; b.d = ov; }
      // escombro
      const cc = c + delta / 2 + sg * s / 2;
      if (eje === 'x') escombro(cc, b.y - H / 2, top.z, Math.abs(delta), top.d, color.getHex()); else escombro(top.x, b.y - H / 2, cc, top.w, Math.abs(delta), color.getHex());
      n++; colocar(b, n); top = b; J.sumar(1);
      J.sfx.madera(); J.sacudir(0.04, 0.15);
    }
    movil.m.parent && scene.remove(movil.m); movil.m.material.dispose(); movil = null;
    tyV = Math.max(2.3, top.y - 2.2);
    if (n === 10) J.hud.toast('¡Vas por la mitad del cielo!', 1200);
    crearMovil();
  }
  J.input({ down() { soltar(); } });

  J.arrancar((dt) => {
    if (movil) { movil.fase += movil.om * dt; posMovil(); }
  }, { alEmpezar: () => { crearMovil(); } });

  J.post = (dt) => {
    // escombros
    for (let i = escombros.length - 1; i >= 0; i--) {
      const e = escombros[i]; e.t += dt; e.v.y -= 16 * dt; e.m.position.addScaledVector(e.v, dt);
      e.m.rotation.x += e.w.x * dt; e.m.rotation.y += e.w.y * dt; e.m.rotation.z += e.w.z * dt;
      if (e.t > 2.2) { scene.remove(e.m); e.m.material.dispose(); escombros.splice(i, 1); }
    }
    if (anT < 1) { anT += dt * 2.2; const k = anillo.userData.k || 3; anillo.scale.setScalar(k * (0.55 + anT * 0.9)); anillo.material.opacity = 0.9 * (1 - anT); } else anillo.material.opacity = 0;
    if (finT >= 0) {
      finT += dt; dist = damp(dist, Math.min(2.3, 1 + top.y * 0.07), 2, dt); tyV = Math.max(2.3, top.y * 0.45);
      if (finT > 2.0 && !J.terminado) J.terminar(J.puntos, { titulo: '¡Se cayó la torre!', sub: `${n} pisos` });
    }
    camara(dt);
  };
  J.estado = () => ({ n, finT, mov: !!movil, top: top.y, w: +top.w.toFixed(2) });
  J.perfecto = (f = 0) => { if (movil) { movil.fase = f; posMovil(); soltar(); } };
  return J.fin;
}
