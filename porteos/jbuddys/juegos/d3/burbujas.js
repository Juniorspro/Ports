// Reventá burbujas: en el jardín, tu JBuddy sopla burbujas y una máquina y la fuente largan más. Tocalas o pasá el dedo para
// reventarlas: las chicas valen más, las doradas triplican, las de reloj suman tiempo y las de arcoíris revientan todas las de
// alrededor. ¡Ojo con las nubes de tormenta! Encadená reventadas para subir el combo; con 20 seguidas llega la lluvia de burbujas.
import { crearBase, THREE, V3, clamp, rnd, damp, lerp, pick } from './base.js';
import { crearEscena } from './escena.js';

const MAX = 48, DUR = 45;

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'burbujas', titulo: 'Reventá burbujas', gesto: 'tocar', chips: ['45 segundos'],
    ayuda: 'Tocá las burbujas o pasá el dedo por encima. Las chicas valen doble y las doradas, cinco. Encadená para multiplicar. ¡No revientes las nubes de tormenta!',
    fov: 50, plataFn: (p) => Math.round(p * 0.14), metas: [90, 200, 320], exposicion: 1.05,
  });
  const { scene, camera } = J;
  const E = crearEscena(J);
  J.bannerY = '30%';

  // ---------------- jardín a la tarde
  const cielo = J.cielo({ arriba: 0x58a6ff, medio: 0xbfe6ff, abajo: 0xfff4dc, sol: [-0.5, 0.4, -0.75], halo: 0xffe2a8 });
  J.niebla(0xd8ecff, 22, 70);
  J.hemi.color.set(0xfff6e6); J.hemi.groundColor.set(0x8ab87a); J.hemi.intensity = 1.0;
  J.sol.color.set(0xffefd6); J.sol.intensity = 2.4;
  J.sombra(0, 0, -0.5, 5, 30, [-4, 8, 5]);
  E.suelo({ w: 100, d: 100, tex: E.texSuelo({ base: '#8fd18a', manchas: ['#7cc47a', '#a3dc95', '#86cb83'], rep: 16 }) });
  const texCamino = J.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e9d8b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '200,180,150' : '250,240,220'},.7)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(10, 24), rnd(8, 16), rnd(0, 3), 0, 7); g.fill(); g.strokeStyle = 'rgba(160,140,110,.35)'; g.stroke(); } }, { rep: [1, 2] });
  J.malla(new THREE.PlaneGeometry(1.6, 8).rotateX(-Math.PI / 2), J.mat(0xffffff, 0.9, 0, { map: texCamino }), 0, 0.006, 1.5, { cast: false });
  E.colinas([{ x: -12, z: -24, r: 12, h: 4 }, { x: 10, z: -28, r: 15, h: 6 }, { x: 26, z: -22, r: 9, h: 3 }]);
  const fondo = [];
  for (let i = 0; i < 11; i++) fondo.push({ x: -10 + i * 2 + rnd(-0.4, 0.4), z: rnd(-9.5, -7.5), s: rnd(1.0, 1.4), ry: rnd(0, 6) });
  E.redondos(fondo.filter((_, i) => i % 3), { hoja: [0x3f9c62, 0x86d39a], cast: false });
  E.redondos(fondo.filter((_, i) => !(i % 3)), { hoja: [0xd9668f, 0xffb3cc], flor: 0xfff0f6, cast: false });
  E.arbustos(Array.from({ length: 14 }, (_, i) => ({ x: -6.5 + i, z: -5.6 + rnd(-0.2, 0.2), s: rnd(0.8, 1.1), ry: rnd(0, 6) })), [0x3f9c62, 0x75cf8f], 0xff8fb8);
  E.valla(-7, -5, 7, -5, { h: 0.8 });
  E.flores(Array.from({ length: 70 }, () => ({ x: (Math.random() < 0.5 ? -1 : 1) * rnd(0.95, 4.5), z: rnd(-4.6, 3.5), s: rnd(0.8, 1.25), ry: rnd(0, 6) })));
  const pasto = []; for (let i = 0; i < 260; i++) pasto.push({ x: (Math.random() < 0.5 ? -1 : 1) * rnd(0.9, 5.5), z: rnd(-4.8, 4), s: rnd(0.7, 1.2) });
  E.pasto(pasto);
  E.mariposas(5, { centro: [0, 0.3, -1], radio: 3.2 });
  E.nubes(6, { y: [9, 15], z: [-50, -30], rx: 30, escala: 1.5, vel: 0.3 });
  E.banco(-2.6, -3.6, 0.3); E.farola(2.9, -3.8, { alto: 2.6 });
  // fuente de piedra con agua
  const fuente = new THREE.Group(); fuente.position.set(1.7, 0, -1.6); scene.add(fuente);
  const mPiedra = J.mat(0xd9d4cc, 0.85);
  J.malla(new THREE.CylinderGeometry(0.9, 0.98, 0.42, 24, 1, true), mPiedra, 0, 0.21, 0, { padre: fuente });
  J.malla(new THREE.TorusGeometry(0.9, 0.08, 8, 28).rotateX(Math.PI / 2), mPiedra, 0, 0.42, 0, { padre: fuente });
  const mAgua = J.mat(0x56b8e8, 0.08, 0, { envMapIntensity: 1.4, transparent: true, opacity: 0.88 });
  J.malla(new THREE.CircleGeometry(0.88, 28).rotateX(-Math.PI / 2), mAgua, 0, 0.36, 0, { padre: fuente, cast: false });
  J.malla(new THREE.CylinderGeometry(0.1, 0.16, 0.9, 12), mPiedra, 0, 0.75, 0, { padre: fuente });
  J.malla(new THREE.CylinderGeometry(0.4, 0.14, 0.14, 18), mPiedra, 0, 1.2, 0, { padre: fuente });
  J.malla(new THREE.CircleGeometry(0.36, 20).rotateX(-Math.PI / 2), mAgua, 0, 1.26, 0, { padre: fuente, cast: false });
  J.sombrasFijas([{ x: 1.7, z: -1.6, r: 1.15 }], 0.4);
  // máquina de burbujas: caja con ventilador y caño
  const maquina = new THREE.Group(); maquina.position.set(-1.55, 0, -0.9); maquina.rotation.y = 0.5; scene.add(maquina);
  J.malla(E.caja(0.62, 0.5, 0.46, 0.08), J.mat(0xff6b9a, 0.4), 0, 0.25, 0, { padre: maquina });
  J.malla(E.caja(0.5, 0.08, 0.36, 0.03), J.mat(0xffd23c, 0.4), 0, 0.54, 0, { padre: maquina });
  J.malla(new THREE.TorusGeometry(0.17, 0.035, 8, 20), J.mat(0x5fd0ff, 0.3), 0, 0.28, 0.24, { padre: maquina });
  const helice = new THREE.Group(); helice.position.set(0, 0.28, 0.25); maquina.add(helice);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; const b = J.malla(E.caja(0.05, 0.14, 0.01, 0.01), J.mat(0xffffff, 0.4), Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0, { padre: helice }); b.rotation.z = a - Math.PI / 2; }
  [[-0.2, 0.13], [0.2, 0.13], [-0.2, -0.13], [0.2, -0.13]].forEach(([x, z]) => J.malla(new THREE.SphereGeometry(0.05, 8, 6), J.mat(0x3a3f5c, 0.5), x, 0.02, z, { padre: maquina }));
  J.sombrasFijas([{ x: -1.55, z: -0.9, r: 0.45 }], 0.45);
  J.ambiente({ n: 28, centro: [0, 1.8, -1], caja: [7, 3, 6], color: 0xfff6c8, tam: 0.05, caida: -0.04, deriva: 0.3, brillo: true, opacidad: 0.6 });

  // ---------------- burbujas: esfera instanciada con película tornasolada (shader propio)
  const uB = { t: J.uTiempo, luz: { value: new THREE.Vector3(-0.4, 0.7, 0.6).normalize() } };
  const matB = new THREE.ShaderMaterial({
    uniforms: uB, transparent: true, depthWrite: false,
    vertexShader: `attribute float aFase; varying vec3 vN; varying vec3 vV; varying float vF; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); vF = aFase;
        #ifdef USE_INSTANCING_COLOR
        vC = instanceColor;
        #else
        vC = vec3(1.0);
        #endif
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float t; uniform vec3 luz; varying vec3 vN; varying vec3 vV; varying float vF; varying vec3 vC;
      void main(){ vec3 n = normalize(vN); float ndv = abs(dot(n, vV)); float rim = pow(1.0 - ndv, 2.2);
        vec3 film = 0.5 + 0.5 * cos(6.2832 * (rim * 1.4 + vF + t * 0.12 + vec3(0.0, 0.33, 0.67)));
        vec3 l = normalize(luz); float spec = pow(max(dot(reflect(-l, n), vV), 0.0), 60.0); float spec2 = pow(max(dot(reflect(-vec3(-l.x, -0.3, l.z), n), vV), 0.0), 24.0) * 0.35;
        vec3 c = mix(film, vC, 0.42) * (0.35 + rim * 1.1) + vec3(spec + spec2);
        float a = clamp(0.07 + rim * 0.8 + spec + spec2, 0.0, 1.0);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const gB = new THREE.SphereGeometry(1, 26, 18);
  const aFase = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); gB.setAttribute('aFase', aFase);
  const imB = new THREE.InstancedMesh(gB, matB, MAX); imB.frustumCulled = false; imB.instanceMatrix.setUsage(THREE.DynamicDrawUsage); imB.renderOrder = 3; imB.count = 0;
  const cB = new THREE.Color(); for (let i = 0; i < MAX; i++) imB.setColorAt(i, cB.setHex(0xffffff)); scene.add(imB);
  // íconos adentro de las especiales (un atlas, 4 mallas instanciadas)
  const icono = (dib) => J.canvasTex(128, 128, (g, w) => { g.clearRect(0, 0, w, w); dib(g, w); });
  const ICON = {
    dorada: icono((g, w) => { g.fillStyle = '#ffd23c'; g.strokeStyle = '#fff6c8'; g.lineWidth = 6; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, r = k % 2 ? 22 : 50; g.lineTo(w / 2 + Math.cos(a) * r, w / 2 + 4 + Math.sin(a) * r); } g.closePath(); g.stroke(); g.fill(); }),
    reloj: icono((g, w) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#3a6ee8'; g.lineWidth = 9; g.beginPath(); g.arc(w / 2, w / 2, 40, 0, 7); g.fill(); g.stroke(); g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2, w / 2 - 26); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + 18, w / 2 + 8); g.stroke(); g.fillStyle = '#3a6ee8'; g.font = "bold 28px Nunito, sans-serif"; g.textAlign = 'center'; g.fillText('+3', w / 2, w - 6); }),
    arcoiris: icono((g, w) => { ['#ff5a5a', '#ffb03c', '#ffe14a', '#5fd36a', '#5fb0ff', '#a98bff'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, w * 0.68, 46 - i * 8, Math.PI, 0); g.stroke(); }); }),
    tormenta: icono((g, w) => { g.fillStyle = '#5a6078'; g.beginPath(); g.arc(44, 62, 20, 0, 7); g.arc(66, 52, 26, 0, 7); g.arc(88, 64, 18, 0, 7); g.fill(); g.fillRect(30, 62, 72, 20); g.fillStyle = '#ffd23c'; g.beginPath(); g.moveTo(66, 78); g.lineTo(54, 104); g.lineTo(66, 100); g.lineTo(58, 124); g.lineTo(80, 92); g.lineTo(68, 96); g.lineTo(76, 78); g.closePath(); g.fill(); }),
  };
  const gIcono = new THREE.PlaneGeometry(1, 1), imI = {};
  for (const k in ICON) { const m = new THREE.InstancedMesh(gIcono, new THREE.MeshBasicMaterial({ map: ICON[k], transparent: true, depthWrite: false, toneMapped: false }), 10); m.frustumCulled = false; m.count = 0; m.renderOrder = 2; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); imI[k] = m; }
  const TINTE = { normal: 0xbfe6ff, dorada: 0xffd23c, reloj: 0x9fc2ff, arcoiris: 0xffffff, tormenta: 0x4a4f66 };

  // ---------------- tu JBuddy (sopla burbujas)
  const pet = await J.cargarMascota({ alto: 1.05 });
  pet.grupo.position.set(0, 0, 1.4); pet.yaw = 0.15;

  // ---------------- estado
  const burbujas = [];
  let combo = 0, comboT = 0, mejor = 0, reventadas = 0, doradas = 0, relojes = 0, fiebre = 0, genT = 0, rafaga = 0, rafagaT = 4, sopla = 0, castigo = 0;
  const tmp = V3(), tmp2 = V3(), dO = new THREE.Object3D(), qCam = new THREE.Quaternion();
  const boca = (out) => { if (pet.cab) { pet.cab.getWorldPosition(out); out.y += 0.02; out.z += 0.32; out.x += 0.05; } else out.set(pet.grupo.position.x, pet.alto * 0.75, pet.grupo.position.z + 0.3); return out; };
  const nueva = (origen) => {
    if (burbujas.length >= MAX) return;
    const d = clamp(J.t / DUR, 0, 1), r0 = Math.random();
    let tipo = 'normal';
    if (r0 < 0.05) tipo = 'dorada'; else if (r0 < 0.075 && relojes < 3 && !burbujas.some((o) => o.tipo === 'reloj')) tipo = 'reloj'; else if (r0 < 0.1) tipo = 'arcoiris'; else if (r0 < 0.14 + 0.05 + d * 0.08 && fiebre <= 0) tipo = 'tormenta';
    const r = tipo === 'normal' ? pick([0.17, 0.22, 0.28, 0.34]) : 0.3;
    const b = { tipo, r, p: V3(), v: V3(rnd(-0.25, 0.25), rnd(0.55, 0.8) + d * 0.35, 0), fase: rnd(0, 1), w: rnd(1.5, 2.6), vida: 0, crece: 0 };
    if (origen === 'pet') { boca(b.p); b.v.set(rnd(-0.5, 0.5), rnd(0.5, 0.75), rnd(-0.3, -0.1)); }
    else if (origen === 'maquina') { b.p.set(-1.35, 0.35, -0.6); b.v.set(rnd(0.15, 0.55), rnd(0.6, 0.9), rnd(0, 0.25)); }
    else if (origen === 'fuente') { b.p.set(1.6, 1.35, -1.5); b.v.set(rnd(-0.55, -0.1), rnd(0.6, 0.85), rnd(0, 0.3)); }
    else { b.p.set(rnd(-1.5, 1.5), 0.2, rnd(-0.5, 0.5)); }
    burbujas.push(b);
  };
  const reventar = (b, cadena = false) => {
    const i = burbujas.indexOf(b); if (i < 0) return; burbujas.splice(i, 1);
    if (b.tipo === 'tormenta') {
      combo = 0; comboT = 0; castigo = 1.0; J.hud.combo(0); J.sumarTiempo(-2);
      J.sfx.trueno(); J.sacudir(0.2, 0.4); J.flash('#5a6078'); J.gotas(b.p, 18, { colores: [0x8fa0c8, 0xc8d4f0] });
      J.flota(tmp.copy(b.p), '¡Uy! -2 s', { color: '#cfd8ff', size: 28 }); pet.lamentar(1.4);
      return;
    }
    reventadas++; if (!cadena) { combo++; comboT = 1.1; }
    const mult = fiebre > 0 ? 3 : combo >= 16 ? 3 : combo >= 8 ? 2 : 1;
    const base = b.tipo === 'dorada' ? 5 : b.r < 0.2 ? 2 : 1;
    const pts = base * mult; if (b.tipo === 'dorada') doradas++;
    J.sumar(pts); mejor = Math.max(mejor, combo);
    J.sfx.pop(Math.min(combo, 14)); J.onda(b.p, { color: b.tipo === 'dorada' ? 0xffe27a : 0xffffff, r: b.r * 2.8, dur: 0.3 });
    J.gotas(b.p, 6, { colores: [0xdff6ff, 0xffffff, 0xffd6f4], vel: 2, tam: 0.04 });
    J.flota(tmp.copy(b.p), `+${pts}`, { color: b.tipo === 'dorada' ? '#ffd23c' : mult >= 3 ? '#ff9bd0' : '#ffffff', size: 18 + Math.min(14, pts * 1.5) });
    if (b.tipo === 'dorada') { J.estrellitas(b.p, 12); J.sfx.estrella(); }
    if (b.tipo === 'reloj') { relojes++; J.sumarTiempo(3); J.sfx.bien(); J.flota(tmp.copy(b.p).setY(b.p.y + 0.35), '+3 s', { color: '#9fc2ff', size: 26 }); }
    if (b.tipo === 'arcoiris') {
      J.sfx.fanfarria(); J.confeti(b.p, 26, { vel: 3 });
      const cerca = burbujas.filter((o) => o.tipo !== 'tormenta' && o.p.distanceTo(b.p) < 1.1).slice(0, 6);
      cerca.forEach((o, k) => J.timeout(() => reventar(o, true), 60 + k * 50));
      if (cerca.length) J.timeout(() => J.flota(tmp2.copy(b.p).setY(b.p.y + 0.5), `¡Cadena x${cerca.length + 1}!`, { color: '#ffd23c', size: 30 }), 120);
    }
    if (!cadena) {
      J.hud.combo(combo, fiebre > 0 ? 'Lluvia' : combo >= 16 ? 'Triple' : combo >= 8 ? 'Doble' : 'Combo');
      if (combo === 8 || combo === 16) { pet.emote(combo === 16 ? 'estrella' : 'nota', 1); J.sfx.tono(880 + combo * 40, 0.2, { tipo: 'triangle', vol: 0.12 }); }
      if (combo === 20 && fiebre <= 0) { fiebre = 6; J.banner('¡Lluvia de burbujas!', { sub: 'Todo vale x3', color: '#ffd23c' }); J.sfx.fanfarria(); pet.festejar(1.5, 'estrella'); J.lento(0.5, 0.4); }
    }
    pet.mirarA(b.p);
  };
  J.dbg = {
    estado: () => ({ reventadas, doradas, mejor, combo, puntos: J.puntos, n: burbujas.length, t: +J.tiempoRestante().toFixed(1) }),
    // burbuja a tocar (en pantalla), evitando las de tormenta
    objetivo: () => { let m = null, my = -1e9; for (const b of burbujas) { if (b.tipo === 'tormenta' || b.crece < 1) continue; const s = J.alPantalla(b.p); if (s.y < 120 || s.y > 800 || s.x < 10 || s.x > 380) continue; const val = (b.tipo !== 'normal' ? 400 : 0) - s.y * 0.2 + rnd(0, 60); if (val > my) { my = val; m = s; } } return m; },
  };

  // ---------------- entrada: tocar o pasar el dedo
  const radioPx = (b) => { tmp.copy(b.p); const s = J.alPantalla(tmp); tmp.x += b.r; const s2 = J.alPantalla(tmp); return { s, r: Math.abs(s2.x - s.x) }; };
  const probar = (x, y, holgura) => {
    let mejorB = null, md = 1e9;
    for (const b of burbujas) { if (b.crece < 0.6) continue; const { s, r } = radioPx(b); const d = Math.hypot(s.x - x, s.y - y); if (d < r * 1.15 + holgura && d < md) { md = d; mejorB = b; } }
    if (mejorB) reventar(mejorB);
    return !!mejorB;
  };
  let ultimo = null;
  J.input({
    down(ev) { if (castigo > 0) return; if (!probar(ev.x, ev.y, 18)) { combo = Math.max(0, combo - 1); } ultimo = { x: ev.x, y: ev.y }; },
    move(ev) { if (castigo > 0 || !ultimo) return; const n = Math.ceil(Math.hypot(ev.x - ultimo.x, ev.y - ultimo.y) / 14); for (let k = 1; k <= n; k++) probar(lerp(ultimo.x, ev.x, k / n), lerp(ultimo.y, ev.y, k / n), 6); ultimo = { x: ev.x, y: ev.y }; },
    up() { ultimo = null; },
  });

  // ---------------- bucle
  const cam = J.cam; cam.p.set(0, 2.0, 6.8); cam.m.set(0, 2.2, 0);
  const update = (dt) => {
    const d = clamp(J.t / DUR, 0, 1);
    castigo = Math.max(0, castigo - dt); fiebre = Math.max(0, fiebre - dt);
    comboT -= dt; if (comboT <= 0 && combo) { combo = 0; J.hud.combo(0); }
    // generación: tu JBuddy sopla tandas; la máquina y la fuente largan sueltas
    genT -= dt * (fiebre > 0 ? 3 : 1);
    if (genT <= 0) {
      genT = Math.max(0.22, 0.62 - d * 0.32);
      const r = Math.random();
      if (r < 0.45) { sopla = 0.35; pet.saltar(0.06, 0.25); J.sfx.tono(260, 0.25, { hasta: 180, tipo: 'sine', vol: 0.04 }); for (let k = 0; k < (Math.random() < 0.5 ? 2 : 1); k++) J.timeout(() => nueva('pet'), k * 120); }
      else if (r < 0.75) nueva('maquina'); else nueva('fuente');
      if (fiebre > 0) nueva('abajo');
    }
    // ráfagas de viento
    rafagaT -= dt; if (rafagaT <= 0) { rafagaT = rnd(5, 9); rafaga = (Math.random() < 0.5 ? -1 : 1) * rnd(0.4, 0.8); J.sfx.whoosh(); }
    rafaga = damp(rafaga, 0, 0.5, dt);
    for (let i = burbujas.length - 1; i >= 0; i--) {
      const b = burbujas[i];
      b.vida += dt; b.crece = Math.min(1, b.crece + dt * 3.2);
      b.v.x += (Math.sin(b.vida * b.w + b.fase * 6) * 0.35 + rafaga) * dt; b.v.x *= 1 - dt * 0.6; b.v.z *= 1 - dt * 0.8;
      b.p.addScaledVector(b.v, dt);
      if (b.p.x < -1.25) b.v.x += dt * 2.2; if (b.p.x > 1.25) b.v.x -= dt * 2.2;
      if (b.p.y > 6.2) burbujas.splice(i, 1);
    }
    // reacciones de tu JBuddy
    if (!burbujas.length) pet.mirarA(null);
    pet.inclX = sopla > 0 ? -0.12 : 0; sopla -= dt;
    helice.rotation.z -= dt * 16;
    if (Math.random() < dt * 6) J.gotas(tmp.set(1.7 + rnd(-0.05, 0.05), 1.35, -1.6), 1, { colores: [0xbfe8ff, 0xffffff], vel: 1.2, tam: 0.035 });
  };
  J.post = () => {
    // burbujas: escala que "respira" y se deforma un poco al subir
    qCam.copy(camera.quaternion);
    const cuenta = { dorada: 0, reloj: 0, arcoiris: 0, tormenta: 0 };
    imB.count = burbujas.length;
    burbujas.forEach((b, i) => {
      const k = b.crece < 1 ? 1 - Math.pow(1 - b.crece, 3) * 1.0 : 1, resp = 1 + Math.sin(b.vida * 5 + b.fase * 9) * 0.04;
      dO.position.copy(b.p); dO.quaternion.identity(); dO.scale.set(b.r * k * resp, b.r * k / resp, b.r * k * resp); dO.updateMatrix(); imB.setMatrixAt(i, dO.matrix);
      imB.setColorAt(i, cB.setHex(fiebre > 0 && b.tipo === 'normal' ? 0xffc8f0 : TINTE[b.tipo])); aFase.setX(i, b.fase);
      if (b.tipo !== 'normal') { const m = imI[b.tipo], j = cuenta[b.tipo]++; if (j < 10) { dO.quaternion.copy(qCam); const s = b.r * k * 1.15; dO.scale.set(s, s, s); dO.updateMatrix(); m.setMatrixAt(j, dO.matrix); } }
    });
    imB.instanceMatrix.needsUpdate = true; imB.instanceColor.needsUpdate = true; aFase.needsUpdate = true;
    for (const k in imI) { imI[k].count = Math.min(10, cuenta[k]); imI[k].instanceMatrix.needsUpdate = true; }
    cam.p.x = Math.sin(J.t * 0.25) * 0.15; cam.m.x = cam.p.x * 0.5;
  };
  J.hud.ayuda('');
  return J.arrancar(update, {
    alEmpezar: () => {
      J.reloj(DUR, () => {
        const p = J.puntos;
        J.terminar(p, { titulo: p >= 320 ? '¡Maestro de las burbujas!' : p >= 200 ? '¡Qué lluvia de burbujas!' : p >= 90 ? '¡Muy bien!' : '¡A seguir reventando!', sub: `${reventadas} burbujas · combo máximo ${mejor}` });
      });
      J.hud.ayuda('¡Tocá las burbujas!', 2000);
    },
  });
}
