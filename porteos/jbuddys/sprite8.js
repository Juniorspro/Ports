// Los JBuddys en 2.5D (como los juegos viejos de 8 direcciones): en vez de un GLB, fotos de actor digitalizado hechas con
// Rezona Lab (sprites/<id>_jb.json + una página .webp por animación). cargarSprite8(url) devuelve algo con la forma de un glTF
// —{ scene, animations }— para que la app y los minijuegos 3D lo traten como a cualquier JBuddy: una lámina que mira a la
// cámara y elige su cuadro según desde dónde se la mira.
//  · 8 giros alrededor (los de la izquierda son los de la derecha espejados, salvo quieto, que tiene los 8)
//  · 5 alturas de cámara: a la altura (p0), casi arriba (ea), arriba total (et), casi abajo (eb) y abajo total (ez)
//  · qué hace: quieto, caminando o una de las 9 animaciones de la app (8 cuadros cada una, en cada vista)
// Las animaciones son «relojes»: cada una mueve un objeto vacío —x = tiempo × peso, y = peso— y la lámina lee el de más peso.
// Las páginas de las animaciones se bajan la primera vez que se usan (mientras tanto, la pose quieta).
// Fases (en la URL, ?f=): 1 un poco más cálido, 2 normal, 3 «quemado» (el blanco y negro duro de los videos).
import * as THREE from 'three';

export const esSprite8 = (u) => /sprites\/[^/?#]+\.json/.test(String(u));
const ANIMS = ['hablar', 'saludar', 'correr', 'patear', 'baile_gangnam', 'baile_ymca', 'baile_gracioso', 'baile_hiphop', 'baile_all_night'];
const DUR = { hablar: 3.2, saludar: 2.4, correr: 0.75, patear: 1.6, baile_gangnam: 3.2, baile_ymca: 3.2, baile_gracioso: 3.2, baile_hiphop: 3.2, baile_all_night: 3.2 };
const atlas = new Map();
function cargarAtlas(base) {
  if (!atlas.has(base)) atlas.set(base, (async () => {
    const meta = await (await fetch(base)).json(); const dir = base.replace(/[^/]*$/, ''); const tex = {};
    const pagina = (n) => {
      if (!tex[n]) { const p = meta.paginas[n]; tex[n] = new THREE.TextureLoader().loadAsync(dir + p.archivo).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }); }
      return tex[n];
    };
    await pagina('base');
    return { meta, pagina };
  })());
  return atlas.get(base);
}
// (fase 3: blanco y negro quemado, con un borde finito para que no serruche)
function quemado(m) {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { float l = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = vec3(smoothstep(0.36, 0.44, l)); }`); };
  m.customProgramCacheKey = () => 'sprite8_quemado';
}

export async function cargarSprite8(url) {
  const u = new URL(url, location.href), base = u.href.split('?')[0], fase = +(u.searchParams.get('f') || 2);
  const { meta, pagina } = await cargarAtlas(base);
  // (cada lámina con sus propias copias de las texturas: el cuadro de una no mueve el de otra)
  const mias = {}; const listas = {};
  const tex = (n) => { if (mias[n]) return mias[n]; if (!listas[n]) listas[n] = pagina(n).then((t) => { const c = t.clone(); c.needsUpdate = true; mias[n] = c; return c; }); return null; };
  await pagina('base'); await listas.base; tex('base'); await listas.base;
  const mat = new THREE.MeshBasicMaterial({ map: mias.base, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  if (fase === 3) quemado(mat); else if (fase === 1) mat.color.setRGB(1.03, 0.97, 0.9);
  const MPX = 1.75 / meta.alto_px, [CW, CH] = meta.celda;
  const geo = new THREE.PlaneGeometry(CW * MPX, CH * MPX);
  const lam = new THREE.Mesh(geo, mat); lam.name = 'sprite8'; lam.frustumCulled = false;
  // (para medirla: hasta que se dibuja, la lámina ocupa sólo el cuerpo —1,75 m de alto con los pies en el piso y el ancho de
  // los hombros—, así la app, el Mundo y los minijuegos la escalan y la apoyan con Box3 igual que a un GLB, sin que flote ni
  // quede chiquita por el aire transparente de la celda; al dibujarse vuelve al tamaño de la celda)
  lam.scale.set(70 * MPX / (CW * MPX), meta.alto_px / CH, 1); lam.position.set(0, 0.875, 0);
  const raiz = new THREE.Group(); raiz.name = 'jbuddy_2_5d'; raiz.add(lam);
  const relojes = {}; for (const a of ANIMS) { const o = new THREE.Object3D(); o.name = 'reloj_' + a; raiz.add(o); relojes[a] = o; }
  const animations = ANIMS.filter((a) => meta.paginas[a]).map((a) => new THREE.AnimationClip(a, DUR[a], [
    new THREE.NumberKeyframeTrack('reloj_' + a + '.position[x]', [0, DUR[a]], [0, DUR[a]]),
    new THREE.NumberKeyframeTrack('reloj_' + a + '.position[y]', [0, DUR[a]], [1, 1])]));
  const ALTO_C = 0.9; // (el centro de las vistas de arriba y de abajo)
  const qp = new THREE.Quaternion(), qw = new THREE.Quaternion(), pp = new THREE.Vector3(), pc = new THREE.Vector3(), fw = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const m4 = new THREE.Matrix4(), ojo = new THREE.Vector3(), arriba = new THREE.Vector3();
  let ant = null, antT = 0, vel = 0;
  // el cuadro: página y nombre según la animación, la altura de la cámara (nivel) y el giro (k de 0 a 7)
  function elegir(anim, f, andando, nivel, k) {
    const b = k <= 4 ? k : 8 - k, espejo = k > 4;
    if (anim) {
      if (nivel === 'p0') return { pag: anim, n: `p0_d${b}_${f}`, espejo };
      if (nivel === 'ea' || nivel === 'eb') { const b2 = b <= 1 ? 0 : b === 2 ? 2 : 4; return { pag: anim, n: `${nivel}_d${b2}_${f}`, espejo }; }
      return { pag: anim, n: `${nivel}_${f}`, espejo: false };
    }
    if (andando && nivel === 'p0') return { pag: 'base', n: b === 0 || b === 4 ? `w_d${b}_${f % 4}` : `w_d${b}_${f}`, espejo };
    if (nivel === 'et' || nivel === 'ez') return { pag: 'base', n: nivel, espejo: false };
    return { pag: 'base', n: `${nivel}_d${k}`, espejo: false };
  }
  lam.onBeforeRender = (r, s, cam) => {
    const par = lam.parent; if (!par) return; par.updateWorldMatrix(true, false); lam.scale.set(1, 1, 1);
    par.getWorldQuaternion(qp); pp.setFromMatrixPosition(par.matrixWorld); pc.setFromMatrixPosition(cam.matrixWorld);
    fw.set(0, 0, 1).applyQuaternion(qp); const yaw = Math.atan2(fw.x, fw.z), camYaw = Math.atan2(pc.x - pp.x, pc.z - pp.z);
    let rel = camYaw - yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    const esc = par.getWorldScale(ojo).y || 1;
    const el = Math.atan2(pc.y - (pp.y + ALTO_C * esc), Math.hypot(pc.x - pp.x, pc.z - pp.z)) * 180 / Math.PI;
    const nivel = el > 65 ? 'et' : el > 22 ? 'ea' : el > -22 ? 'p0' : el > -65 ? 'eb' : 'ez';
    // (¿camina? la velocidad de la lámina en el piso, suavizada)
    const ahora = performance.now() / 1000; if (ant) { const dt = Math.max(1e-3, ahora - antT); if (dt < 0.5) { const v = Math.hypot(pp.x - ant.x, pp.z - ant.z) / dt; vel += (v - vel) * Math.min(1, dt * 8); } }
    ant = pp.clone(); antT = ahora;
    let anim = null, w = 0.15; for (const a of ANIMS) { const o = relojes[a]; if (o.position.y > w) { w = o.position.y; anim = a; } }
    const k = ((Math.round(-rel / (Math.PI / 4)) % 8) + 8) % 8;
    let f = 0;
    if (anim) { const tt = relojes[anim].position.x / Math.max(1e-3, relojes[anim].position.y); f = ((Math.floor(tt / DUR[anim] * 8) % 8) + 8) % 8; }
    else if (vel > 0.2) f = Math.floor(ahora * 8) % 8;
    let c = elegir(anim, f, vel > 0.2, nivel, k);
    let t = tex(c.pag); if (!t || !meta.paginas[c.pag].sprites[c.n]) { c = elegir(null, 0, false, nivel, k); t = tex('base'); }
    const p = meta.paginas[c.pag], [cx, cy] = p.sprites[c.n] || [0, 0];
    if (mat.map !== t) mat.map = t;
    t.repeat.set((c.espejo ? -1 : 1) / p.cols, 1 / p.filas); t.offset.set((cx + (c.espejo ? 1 : 0)) / p.cols, 1 - (cy + 1) / p.filas);
    // (cómo se para la lámina: a la altura de los ojos, derecha y girando sólo en vertical con los pies en el piso; desde
    // arriba o desde abajo, de frente a la cámara y centrada en el cuerpo —en las de arriba y abajo del todo, girada con él—)
    if (nivel === 'p0') {
      lam.position.set(0, CH * MPX / 2 - meta.pie_px * MPX, 0);
      lam.quaternion.copy(qp.clone().invert().multiply(qw.setFromAxisAngle(Y, camYaw)));
    } else {
      lam.position.set(0, ALTO_C, 0); lam.updateMatrixWorld(true); ojo.setFromMatrixPosition(lam.matrixWorld);
      if (nivel === 'et') arriba.copy(fw).multiplyScalar(-1); else if (nivel === 'ez') arriba.copy(fw); else arriba.copy(Y);
      m4.lookAt(pc, ojo, arriba); qw.setFromRotationMatrix(m4);
      lam.quaternion.copy(qp.clone().invert().multiply(qw));
    }
    lam.updateMatrixWorld(true); lam.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, lam.matrixWorld); lam.normalMatrix.getNormalMatrix(lam.modelViewMatrix);
  };
  return { scene: raiz, animations, sprite8: true };
}
