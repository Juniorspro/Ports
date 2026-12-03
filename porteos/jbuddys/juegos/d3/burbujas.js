// Reventá burbujas: tocá (o pasá el dedo) por las burbujas. Las doradas valen más; las espinosas, ¡no las toques! 45 segundos.
import { crearBase, THREE, V3, clamp, rnd, pick } from './base.js';

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'burbujas', titulo: 'Reventá burbujas',
    ayuda: 'Tocá las burbujas para reventarlas. Las doradas valen mucho, ¡pero no toques las espinosas! Tenés 45 segundos.',
    fondo: 0xdff2ff, fov: 45, plataFn: (p) => Math.round(p * 0.4),
  });
  const { scene, camera } = J;
  J.fondoDegradado('#bfe4ff', '#ffe3ef');
  camera.position.set(0, 1.5, 8.6); camera.lookAt(0, 1.4, 0);
  J.sombra(0, 0, 0, 6, 24);

  // ---- ambiente ----
  const piso = J.malla(new THREE.CircleGeometry(9, 40), J.mat(0xffe9c9, 0.9), 0, -1.7, 0, { cast: false }); piso.rotation.x = -Math.PI / 2;
  const alf = J.malla(new THREE.CircleGeometry(2.4, 40), J.mat(0xffb8d6, 0.95), 0, -1.69, 0, { cast: false }); alf.rotation.x = -Math.PI / 2;
  const alf2 = J.malla(new THREE.RingGeometry(1.5, 1.8, 40), J.mat(0xfff2f7, 0.95), 0, -1.68, 0, { cast: false }); alf2.rotation.x = -Math.PI / 2;
  // círculos de fondo (bokeh) instanciados
  const bok = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }), 16);
  const od = new THREE.Object3D(); const cc = new THREE.Color();
  for (let i = 0; i < 16; i++) { od.position.set(rnd(-4.5, 4.5), rnd(-1, 6), -7 - rnd(0, 3)); od.scale.setScalar(rnd(0.5, 1.6)); od.updateMatrix(); bok.setMatrixAt(i, od.matrix); bok.setColorAt(i, cc.set(pick([0xffffff, 0xffd6ea, 0xcfe9ff, 0xfff3b8]))); }
  scene.add(bok);

  // ---- geometrías / materiales de burbujas ----
  const gN = new THREE.SphereGeometry(1, 22, 14);
  const mN = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [250, 900], envMapIntensity: 2.4, clearcoat: 1, depthWrite: false });
  mN.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float fres = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 2.4);
      gl_FragColor.a = clamp(0.05 + fres * 0.95, 0.0, 1.0);`);
  };
  const mG = new THREE.MeshPhysicalMaterial({ color: 0xffcf4a, roughness: 0.18, metalness: 0.55, transparent: true, opacity: 0.88, iridescence: 0.6, envMapIntensity: 1.6, emissive: 0x8a5a00, emissiveIntensity: 0.45 });
  const ico0 = new THREE.IcosahedronGeometry(1, 0), p0 = ico0.attributes.position, base = [];
  for (let i = 0; i < p0.count; i++) base.push(new THREE.Vector3().fromBufferAttribute(p0, i));
  const gS = new THREE.IcosahedronGeometry(0.62, 1), pS = gS.attributes.position, vt = new THREE.Vector3();
  for (let i = 0; i < pS.count; i++) {
    vt.fromBufferAttribute(pS, i); const n = vt.clone().normalize();
    if (base.some((b) => b.distanceToSquared(n) < 1e-3)) vt.multiplyScalar(1.85 / 0.62 * 0.62);
    pS.setXYZ(i, vt.x, vt.y, vt.z);
  }
  gS.computeVertexNormals();
  const mS = new THREE.MeshStandardMaterial({ color: 0x7a55c9, roughness: 0.45, metalness: 0.1, flatShading: true, emissive: 0x4a1a80, emissiveIntensity: 0.5 });
  const lote = (geo, mat, cap, cast) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.frustumCulled = false; m.count = 0; m.castShadow = cast; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  const iN = lote(gN, mN, 48, false); iN.setColorAt(0, cc.set(0xffffff));
  const iG = lote(gN, mG, 8, false);
  const iS = lote(gS, mS, 10, true);
  const tintes = [0xffffff, 0xffd9ec, 0xd9ecff, 0xe9ffe0, 0xfff1c9, 0xeadbff].map((c) => new THREE.Color(c));
  const lista = [[], [], []]; // normales, doradas, espinosas

  // ---- mascota ----
  const pet = await J.cargarMascota({ alto: 2.3 });
  pet.grupo.position.set(0, -1.65, -0.5); pet.grupo.rotation.y = 0;

  // ---- estado ----
  let tiempo = 45, sig = 0.2, combo = 0, ultimoPop = -9, reloj = 0, fin = false, avisado = false;
  J.hud.centro('0:45');
  const lim = (z) => (8.6 - z) * 0.19;
  function crear(tipo) {
    const z = rnd(-2.4, 1.3), r = tipo === 0 ? rnd(0.34, 0.7) : tipo === 1 ? 0.5 : 0.55;
    const b = { tipo, x: rnd(-1, 1) * lim(z) * 0.95, y: -2.8, z, r, vy: rnd(0.9, 1.8) * (tipo === 1 ? 1.25 : 1) * (1 + Math.min(0.4, reloj / 120)), ph: rnd(0, 6), sw: rnd(0.15, 0.5), tint: pick(tintes), rot: rnd(0, 6), wob: rnd(2, 4) };
    lista[tipo].push(b); return b;
  }
  for (let i = 0; i < 12; i++) { const b = crear(0); b.y = rnd(-1.5, 4.5); }
  crear(2).y = 1.5;
  const dm = new THREE.Object3D();
  function pintar(mesh, arr, t, esp) {
    mesh.count = arr.length;
    arr.forEach((b, i) => {
      const w = 1 + Math.sin(t * b.wob + b.ph) * 0.045;
      dm.position.set(b.x + Math.sin(t * 1.2 + b.ph) * b.sw * 0.4, b.y, b.z); dm.rotation.set(esp ? b.rot + t * 0.8 : 0, esp ? b.rot * 2 + t * 1.1 : 0, esp ? t * 0.5 : 0);
      dm.scale.set(b.r * w, b.r / w, b.r * w); dm.updateMatrix(); mesh.setMatrixAt(i, dm.matrix);
      if (mesh === iN) mesh.setColorAt(i, b.tint);
    });
    mesh.instanceMatrix.needsUpdate = true; if (mesh === iN && arr.length) mesh.instanceColor.needsUpdate = true;
  }

  const foc = (J.H / 2) / Math.tan(THREE.MathUtils.degToRad(45) / 2);
  const tmp = V3();
  function reventar(p) {
    let mejor = null, md = 1e9;
    for (let ti = 0; ti < 3; ti++) lista[ti].forEach((b) => {
      tmp.set(b.x + Math.sin(J.t * 1.2 + b.ph) * b.sw * 0.4, b.y, b.z);
      const s = J.alPantalla(tmp), dz = camera.position.z - b.z, pr = b.r * (ti === 2 ? 1.7 : 1) / dz * foc * (ti === 2 ? 0.9 : 1);
      const d = Math.hypot(s.x - p.x, s.y - p.y) - pr;
      if (d < 14 && d - dz * 0.2 < md) { md = d - dz * 0.2; mejor = b; }
    });
    if (!mejor) return false;
    const b = mejor, arr = lista[b.tipo]; arr.splice(arr.indexOf(b), 1);
    const pos = V3(b.x + Math.sin(J.t * 1.2 + b.ph) * b.sw * 0.4, b.y, b.z);
    if (b.tipo === 2) {
      J.sumar(-5); combo = 0; J.sacudir(0.25, 0.3); J.sfx.golpe(); J.sfx.mal(); pet.entristecer();
      J.chispas(pos, 14, { colores: [0xb89cff, 0x7a55c9, 0xffffff], vel: 3.5, tam: 0.1 }); J.hud.toast('¡Auch! −5', 900);
      return true;
    }
    combo = J.t - ultimoPop < 0.9 ? Math.min(3, combo + 1) : 1; ultimoPop = J.t;
    let pts = b.tipo === 1 ? 8 : b.r < 0.52 ? 2 : 1; pts *= combo >= 3 ? 2 : 1;
    J.sumar(pts);
    J.sfx.tono(600 + combo * 120 + Math.random() * 120, 0.1, { hasta: 200, vol: 0.14 }); J.sfx.pop();
    J.chispas(pos, b.tipo === 1 ? 22 : 9, { colores: b.tipo === 1 ? [0xffd24a, 0xfff2a8, 0xffffff] : [0xffffff, 0xffd6ea, 0xcfe9ff, 0xe6dcff], vel: b.tipo === 1 ? 4.5 : 2.8, tam: 0.07, vida: 0.7, grav: 1 });
    if (b.tipo === 1) { pet.festejar(); J.sfx.moneda(); J.confeti(pos, 24, { vel: 4 }); J.hud.toast('¡Dorada! +' + pts, 900); }
    else if (combo === 3 && pts > 0) J.hud.toast('¡Combo x2!', 700);
    return true;
  }
  let ultMov = 0;
  J.input({
    down(p) { reventar(p); },
    move(p) { const n = performance.now(); if (n - ultMov > 40) { ultMov = n; reventar(p); } },
  });

  function mundo(dt, t) {
    for (let ti = 0; ti < 3; ti++) {
      const arr = lista[ti];
      for (let i = arr.length - 1; i >= 0; i--) { const b = arr[i]; b.y += b.vy * dt; if (b.y > 5.6) arr.splice(i, 1); }
    }
    pintar(iN, lista[0], t, false); pintar(iG, lista[1], t, false); pintar(iS, lista[2], t, true);
  }

  J.arrancar((dt, t) => {
    if (fin) return;
    tiempo -= dt; reloj += dt;
    J.hud.centro(`0:${String(Math.max(0, Math.ceil(tiempo))).padStart(2, '0')}`);
    if (tiempo < 10 && !avisado) { avisado = true; J.hud.toast('¡Últimos 10 segundos!', 1200); }
    sig -= dt;
    if (sig <= 0) {
      sig = Math.max(0.25, 0.5 - reloj * 0.008);
      const r = Math.random(), pe = 0.12 + Math.min(0.12, reloj * 0.003);
      if (r < 0.1 && lista[1].length < 2) crear(1); else if (r < 0.1 + pe && lista[2].length < 6) crear(2); else if (lista[0].length < 40) crear(0);
      if (Math.random() < 0.3 && lista[0].length < 38) crear(0);
    }
    if (J.puntos < 0) J.setPuntos(0);
    if (tiempo <= 0) { fin = true; J.timeout(() => J.terminar(J.puntos, { titulo: J.puntos >= 60 ? '¡Maestro de burbujas!' : '¡Tiempo!' }), 500); }
  });
  J.post = (dt, t) => {
    if (J.jugando || fin || J.terminado || true) mundo(fin || J.terminado ? dt * 0.4 : (J.jugando ? dt : 0), t);
  };
  J.posiciones = () => lista.flatMap((arr, ti) => arr.map((b) => { tmp.set(b.x + Math.sin(J.t * 1.2 + b.ph) * b.sw * 0.4, b.y, b.z); const s = J.alPantalla(tmp); return { x: s.x, y: s.y, tipo: ti }; }));
  J.debugTiempo = (v) => { tiempo = v; };
  J.estado = () => ({ tiempo: +tiempo.toFixed(1), n: lista.map((a) => a.length), combo });
  return J.fin;
}
