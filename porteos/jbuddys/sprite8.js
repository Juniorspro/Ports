// Los JBuddys en 2.5D (como los juegos viejos de 8 direcciones): en vez de un GLB, un atlas de fotos de actor digitalizado
// (sprites/<id>_jb.webp + .json, hechas con Rezona Lab). cargarSprite8(url) devuelve algo con la forma de un glTF
// —{ scene, animations }— para que la app y los minijuegos 3D lo traten como a cualquier JBuddy: una lámina que siempre mira a
// la cámara y elige su cuadro según desde dónde se la mira (8 direcciones), si camina (de frente o de espaldas) o qué animación
// le pone la app (hablar, saludar, correr, patear y los 5 bailes, 8 cuadros cada una).
// Las animaciones son «relojes»: cada una mueve un objeto vacío —x = tiempo × peso, y = peso— y la lámina lee el de más peso.
// Fases (en la URL, ?f=): 1 un poco más cálido, 2 normal, 3 «quemado» (el blanco y negro duro de los videos).
import * as THREE from 'three';

export const esSprite8 = (u) => /sprites\/[^/?#]+\.json/.test(String(u));
const ANIMS = ['hablar', 'saludar', 'correr', 'patear', 'baile_gangnam', 'baile_ymca', 'baile_gracioso', 'baile_hiphop', 'baile_all_night'];
const DUR = { hablar: 3.2, saludar: 2.4, correr: 0.75, patear: 1.6, baile_gangnam: 3.2, baile_ymca: 3.2, baile_gracioso: 3.2, baile_hiphop: 3.2, baile_all_night: 3.2 };
const atlas = new Map();
function cargarAtlas(base) {
  if (!atlas.has(base)) atlas.set(base, (async () => {
    const meta = await (await fetch(base)).json();
    const tex = await new THREE.TextureLoader().loadAsync(base.replace(/\.json$/, '.webp'));
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return { meta, tex };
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
  const { meta, tex } = await cargarAtlas(base);
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(1 / meta.cols, 1 / meta.filas);
  const mat = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  if (fase === 3) quemado(mat); else if (fase === 1) mat.color.setRGB(1.03, 0.97, 0.9);
  const MPX = 1.75 / meta.alto_px, [CW, CH] = meta.celda;
  const geo = new THREE.PlaneGeometry(CW * MPX, CH * MPX); geo.translate(0, CH * MPX / 2 - meta.pie_px * MPX, 0);
  const lam = new THREE.Mesh(geo, mat); lam.name = 'sprite8'; lam.frustumCulled = false;
  const raiz = new THREE.Group(); raiz.name = 'jbuddy_2_5d'; raiz.add(lam);
  const relojes = {}; for (const a of ANIMS) { const o = new THREE.Object3D(); o.name = 'reloj_' + a; raiz.add(o); relojes[a] = o; }
  const animations = ANIMS.filter((a) => meta.sprites[a + '0']).map((a) => new THREE.AnimationClip(a, DUR[a], [
    new THREE.NumberKeyframeTrack('reloj_' + a + '.position[x]', [0, DUR[a]], [0, DUR[a]]),
    new THREE.NumberKeyframeTrack('reloj_' + a + '.position[y]', [0, DUR[a]], [1, 1])]));
  // cada cuadro: mirar a la cámara (sólo girando en vertical) y elegir el dibujo
  const qp = new THREE.Quaternion(), qy = new THREE.Quaternion(), pp = new THREE.Vector3(), pc = new THREE.Vector3(), fw = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  let ant = null, antT = 0, vel = 0;
  lam.onBeforeRender = (r, s, cam) => {
    const par = lam.parent; if (!par) return; par.updateWorldMatrix(true, false);
    par.getWorldQuaternion(qp); pp.setFromMatrixPosition(par.matrixWorld); pc.setFromMatrixPosition(cam.matrixWorld);
    fw.set(0, 0, 1).applyQuaternion(qp); const yaw = Math.atan2(fw.x, fw.z), camYaw = Math.atan2(pc.x - pp.x, pc.z - pp.z);
    let rel = camYaw - yaw; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    // (¿camina? la velocidad de la lámina en el piso, suavizada)
    const ahora = performance.now() / 1000; if (ant) { const dt = Math.max(1e-3, ahora - antT); if (dt < 0.5) { const v = Math.hypot(pp.x - ant.x, pp.z - ant.z) / dt; vel += (v - vel) * Math.min(1, dt * 8); } }
    ant = pp.clone(); antT = ahora;
    let mejor = null, w = 0.15; for (const a of ANIMS) { const o = relojes[a]; if (o.position.y > w) { w = o.position.y; mejor = a; } }
    let n;
    if (mejor) { const tt = relojes[mejor].position.x / Math.max(1e-3, relojes[mejor].position.y); n = mejor + (((Math.floor(tt / DUR[mejor] * 8) % 8) + 8) % 8); }
    else if (vel > 0.2) n = (Math.abs(rel) < Math.PI / 2 ? 'frente' : 'atras') + (Math.floor(ahora * 6.5) % 4);
    else n = 'dir' + (((Math.round(-rel / (Math.PI / 4)) % 8) + 8) % 8);
    const c = meta.sprites[n] || meta.sprites.dir0; t.offset.set(c[0] / meta.cols, 1 - (c[1] + 1) / meta.filas);
    lam.quaternion.copy(qp.clone().invert().multiply(qy.setFromAxisAngle(Y, camYaw)));
    lam.updateMatrixWorld(true); lam.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, lam.matrixWorld); lam.normalMatrix.getNormalMatrix(lam.modelViewMatrix);
  };
  return { scene: raiz, animations, sprite8: true };
}
