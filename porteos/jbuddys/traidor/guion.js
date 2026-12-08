// «El Traidor»: el guion, toma por toma, al ritmo de My Ordinary Life x Hoodtrap (46 s). cuadro(t) → JPEG.
import * as B from './base.js';
import { crearPost } from './post.js';
import { LETRAS, dibujarLetras } from './letras.js';
import { DOM, armarDominio, aguijon, AGU, holograma } from './acto2.js';
const { THREE, esc, cam, ren, W, H, out, gO, atras, gA, V3, cl, lerp, suave, eio, eout, ein, rebote, azar, fbm, hsh, mirar, poner, clip, reposo, rot, apuntar, brazos, piernas, parado, caminar, huesoPos, cara, yaw, X, Y, Z, texSuave, cieloMat, LOBBY, evap, sueloY, recortar, mascara } = B;

// ---------- el lobby: cielo, sol, niebla y nieve ----------
const J = await B.cargarLobby({ centro: new V3(0, 0, 108.8), radio: 70, lado: 1.4 });
const hex = (c) => new THREE.Color(c[0], c[1], c[2]);
const SETL = new THREE.Group(); esc.add(SETL);
const cieloL = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), cieloMat(hex(J.cielo.top), hex(J.cielo.mid), hex(J.cielo.bot), J.luz.sol, '#ffd8b0')); SETL.add(cieloL);
const solDir = new V3(...J.luz.sol).normalize();
const sol = new THREE.DirectionalLight(new THREE.Color(1, 0.72, 0.48), 3.0); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 260 }); esc.add(sol, sol.target);
const hemi = new THREE.HemisphereLight(hex(J.luz.ambS).multiplyScalar(2.2), hex(J.luz.ambG).multiplyScalar(2.2), 1.0); esc.add(hemi);
const nieblaL = new THREE.Fog(hex(J.luz.nie[0]), 260, 1150);
function solEn(c, k = 1) { sol.position.copy(c).addScaledVector(solDir, 120); sol.target.position.copy(c); sol.target.updateMatrixWorld(); sol.intensity = 3.0 * k; }
const nieve = (() => { const n = 1400, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texSuave, size: 0.07, transparent: true, depthWrite: false, opacity: 0.9, color: '#ffffff' })); p.frustumCulled = false; p.userData.sinMascara = true; esc.add(p); return p; })();
function nevar(t, c, a = 1) { const p = nieve.geometry.attributes.position, n = p.count; nieve.visible = a > 0; nieve.material.opacity = 0.9 * a;
  for (let i = 0; i < n; i++) { const vida = 9, f = ((t + azar(i) * vida) % vida) / vida; p.setXYZ(i, c.x + (azar(i + 1) - 0.5) * 22 + Math.sin(t * 0.7 + i) * 0.4, c.y + 9 - f * 11, c.z + (azar(i + 2) - 0.5) * 22 + Math.cos(t * 0.5 + i * 1.3) * 0.4); }
  p.needsUpdate = true; }

// ---------- los personajes ----------
const G = '../glb/', M = 'mod/';
const [gm, gt, gk, gy, gs, gx] = await Promise.all([B.cargar(G + 'astronauta_pelado.glb'), B.cargar(G + 'astronauta_serio.glb'), B.cargar(G + 'astronauta_colorado.glb'), B.cargar(G + 'keys_1_dorada.glb'), B.cargar(M + 'Soldier.glb'), B.cargar(M + 'Xbot.glb')]);
const MA = B.personaje(gm, 0.95), TR = B.personaje(gt, 0.95), CA = B.personaje(gk, 1.02), YO = B.personaje(gs, 1.8), PL = B.personaje(gx, 1.82);
const KEYS = []; for (let i = 0; i < 7; i++) KEYS.push(B.personaje(gy, 0.62));
const TODOS = [MA, TR, CA, YO, PL, ...KEYS];
// (el cuerpo propio en primera persona: de la cintura para abajo —como en los juegos—; el resto se recorta en el shader)
const corteYO = { value: 1e9 };
YO.m.traverse((o) => { if (!o.isMesh) return; o.userData.sinMascara = true; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { m.side = THREE.DoubleSide; m.onBeforeCompile = (sh) => { sh.uniforms.corteY = corteYO;
  sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = 'uniform float corteY; varying vec3 vWP;\n' + sh.fragmentShader.replace('void main() {', 'void main() { if (vWP.y > corteY) discard;'); }; m.customProgramCacheKey = () => 'yo'; } });
// (mezcla de dos animaciones —caminar → quieto—)
function clip2(p, a, ta, b, tb, w) { reposo(p); const A = p.acc[a], Bc = p.acc[b]; A.play(); Bc.play(); A.setEffectiveWeight(1 - w); Bc.setEffectiveWeight(w);
  A.time = ta % A.getClip().duration; Bc.time = tb % Bc.getClip().duration; p.mixer.update(0); A.setEffectiveWeight(1); Bc.setEffectiveWeight(1); }

// ---------- el playero: el maniquí con ropa de playa y cara, todo en el shader (camisa hawaiana, bermuda, ojotas, ojos que se cierran) ----------
const PLU = { ojos: { value: 0 }, risa: { value: 0 }, pupila: { value: new THREE.Vector2(0, 0) } };
{ let malla = null; PL.m.traverse((o) => { if (o.isSkinnedMesh && !malla) malla = o; });
  const sk = malla.skeleton; malla.geometry.computeBoundingBox(); const kGeo = (malla.geometry.boundingBox.max.y - malla.geometry.boundingBox.min.y) > 50 ? 1 : 0.01; // (los huesos en cm, la malla en m)
  const bind = (n) => { const i = sk.bones.indexOf(PL.h[n]); return new V3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()).applyMatrix4(malla.bindMatrixInverse).multiplyScalar(kGeo); };
  const pHead = bind('Head'), pTop = bind('HeadTop_End'), pNeck = bind('neck'), pHips = bind('Hips'), pKnee = bind('LeftLeg'), pFoot = bind('LeftFoot'), pLS = bind('LeftArm'), pRS = bind('RightArm'), pEl = bind('LeftForeArm');
  const up = pTop.clone().sub(pHips).normalize(), lat = pLS.clone().sub(pRS).normalize(), fwd = new V3().crossVectors(lat, up).normalize();
  const alt = (p) => p.clone().sub(pFoot).dot(up), R = pTop.clone().sub(pHead).length() * 0.62;
  const U = { uUp: up, uLat: lat, uFwd: fwd, uPie: pFoot, uHC: pHead.clone().addScaledVector(up, R * 0.55), uR: R, sNeck: alt(pNeck), sHips: alt(pHips), sKnee: alt(pKnee), sFoot: alt(pFoot), xEl: Math.abs(pEl.clone().sub(pHips).dot(lat)) * 0.92, xSh: Math.abs(pLS.clone().sub(pHips).dot(lat)) };
  PL.m.traverse((o) => { if (!o.isSkinnedMesh) return;
    const mt = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0.0 });
    mt.onBeforeCompile = (sh) => { for (const k in U) sh.uniforms[k] = { value: U[k] }; Object.assign(sh.uniforms, PLU);
      sh.vertexShader = 'varying vec3 vBP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP = position;');
      sh.fragmentShader = `varying vec3 vBP; uniform vec3 uUp, uLat, uFwd, uPie, uHC; uniform float uR, sNeck, sHips, sKnee, sFoot, xEl, xSh, ojos, risa; uniform vec2 pupila;
        float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.55); }
        float flor(vec2 p){ vec2 c = floor(p), f = fract(p) - 0.5; vec2 o = vec2(hh(c), hh(c + 7.1)) - 0.5; f -= o * 0.35; float r = length(f), a = atan(f.y, f.x); float pe = 0.23 + 0.09 * cos(a * 5.0 + hh(c) * 6.0); return step(r, pe) + step(r, 0.07) * 1.0; }
        float elipse(vec2 p, vec2 c, vec2 r){ vec2 d = (p - c) / r; return dot(d, d); }
        ` + sh.fragmentShader.replace('#include <map_fragment>', `
        vec3 q = vBP - uPie; float s = dot(q, uUp); float x = dot(vBP - uHC, uLat), z = dot(vBP - uHC, uFwd); float xa = abs(dot(q, uLat) - dot(uHC - uPie, uLat));
        vec3 piel = vec3(0.86, 0.6, 0.45), col = piel;
        if (s > sNeck) { // la cabeza: piel, pelo corto y la cara de frente
          float yy = dot(vBP - uHC, uUp); vec2 f = vec2(x, yy) / uR;
          if (yy > uR * 0.42 || (z < -uR * 0.1 && yy > -uR * 0.2)) col = vec3(0.16, 0.09, 0.05);
          if (z > uR * 0.2) {
            float ab = 1.0 - ojos; vec2 ea = vec2(0.36, 0.16 * ab + 0.025);
            for (int i = 0; i < 2; i++) { float sx = i == 0 ? -1.0 : 1.0; vec2 c = vec2(sx * 0.34, 0.06);
              if (ab > 0.3 && elipse(f, c, ea) < 1.0) col = vec3(0.97); if (ab > 0.3 && elipse(f, c + pupila * 0.08 + vec2(0.0, -0.01), vec2(0.075, 0.09) * ab) < 1.0) col = vec3(0.05);
              if (ab <= 0.3 && abs(f.y - 0.06 + pow(f.x - sx * 0.34, 2.0) * 1.6) < 0.025 && abs(f.x - sx * 0.34) < 0.17) col = vec3(0.12, 0.06, 0.04);
              if (abs(f.y - 0.3 - risa * 0.05 + pow(f.x - sx * 0.3, 2.0) * 1.2) < 0.03 && abs(f.x - sx * 0.3) < 0.16) col = vec3(0.16, 0.09, 0.05); }
            // la boca: sonrisa canchera de costado o la carcajada
            if (risa < 0.5) { if (abs(f.y + 0.36 - pow(f.x - 0.06, 2.0) * 0.9 + f.x * 0.12) < 0.028 && abs(f.x - 0.06) < 0.26) col = vec3(0.35, 0.08, 0.08); }
            else { if (elipse(f, vec2(0.0, -0.36), vec2(0.27, 0.17 * risa)) < 1.0 && f.y < -0.3) col = vec3(0.35, 0.05, 0.08); if (elipse(f, vec2(0.0, -0.33), vec2(0.22, 0.05)) < 1.0 && f.y > -0.36) col = vec3(0.97); }
            // los anteojos de sol arriba de la frente
            if (abs(f.y - 0.62) < 0.08 && abs(f.x) < 0.62 && (elipse(f, vec2(-0.3, 0.62), vec2(0.25, 0.1)) < 1.0 || elipse(f, vec2(0.3, 0.62), vec2(0.25, 0.1)) < 1.0 || abs(f.x) < 0.07)) col = vec3(0.04, 0.05, 0.08);
          }
        } else if (s > sHips - uR * 0.15) { // la camisa hawaiana (manga corta hasta el codo)
          if (xa > xEl) col = piel; else { vec2 uv = vec2(atan(dot(q, uFwd), dot(q, uLat)) * 2.2, s / uR * 1.4); float fl = flor(uv * 1.3); col = vec3(0.05, 0.55, 0.58); if (fl > 0.5) col = vec3(1.0, 0.45, 0.2); if (fl > 1.5) col = vec3(1.0, 0.9, 0.3);
            if (abs(dot(vBP - uHC, uLat)) < uR * 0.06 && dot(q, uFwd) > 0.0) col = mix(col, vec3(0.95), 0.6); }
        } else if (s > sKnee + uR * 0.25) { // la bermuda con rayas
          col = mod(floor(s / uR * 3.0), 2.0) < 1.0 ? vec3(0.95, 0.2, 0.45) : vec3(0.98, 0.85, 0.2);
        } else if (s < sFoot + uR * 0.18) { col = s < sFoot - uR * 0.1 ? vec3(0.1, 0.35, 0.95) : piel; if (abs(dot(q, uFwd) - uR * 0.3) < uR * 0.08 && s > sFoot - uR * 0.12) col = vec3(0.1, 0.35, 0.95); }
        diffuseColor.rgb *= col;`);
    };
    mt.customProgramCacheKey = () => 'playero'; o.material = mt; });
}
// los accesorios del playero: sombrero de paja facetado y el flotador de patito
const SOMB = (() => { const pts = [[0.0, 0.2], [0.09, 0.19], [0.12, 0.12], [0.13, 0.05], [0.3, 0.02], [0.31, 0.0], [0.13, 0.03]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 9); const tx = B.texCanvas(64, 64, (c) => { c.fillStyle = '#e6c37a'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) { c.fillStyle = i % 8 ? '#cfa257' : '#f1d696'; c.fillRect(0, i, 64, 2); } });
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, flatShading: true, side: THREE.DoubleSide })); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.131, 0.131, 0.035, 9, 1, true), new THREE.MeshStandardMaterial({ color: '#d4384b', side: THREE.DoubleSide, flatShading: true })); b.position.y = 0.065; m.add(b); m.castShadow = true; esc.add(m); m.visible = false; return m; })();
const FLOT = (() => { const tx = B.texCanvas(256, 32, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff4f7a'; c.fillRect(i * 32, 0, 32, 32); } });
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.085, 10, 24), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.35 })); m.castShadow = true; esc.add(m); m.visible = false; return m; })();
function accesorios(vis = true) { SOMB.visible = FLOT.visible = vis && PL.raiz.visible; if (!SOMB.visible) return;
  const hq = new THREE.Quaternion(); PL.h.Head.getWorldQuaternion(hq); const hp = huesoPos(PL, 'HeadTop_End'), hd = huesoPos(PL, 'Head');
  SOMB.position.copy(hp).lerp(hd, 0.42); SOMB.quaternion.copy(hq); SOMB.scale.setScalar(0.6);
  const hip = huesoPos(PL, 'Hips'); FLOT.position.copy(hip).add(new V3(0, 0.05, 0)); FLOT.rotation.set(Math.PI / 2 + 0.08, 0, PL.raiz.rotation.y); }

// ---------- dónde pasa todo (la avenida que va al árbol: el jugador mira hacia -z) ----------
const y0 = sueloY(0, 108);
await document.fonts.load('200px Anton'); await document.fonts.load('60px Inter');
const P0 = new V3(0, y0, 113.5), BP = new V3(0, y0, 104.5), CEN = new V3(0, y0, 108.8);
const MAb = new V3(0, y0, 110.3), TRb = new V3(0, y0, 107.3); // (en la batalla)
const FRENTE = Math.PI; // (mirar hacia el árbol)

// ---------- la cadena de cine ----------
const POST = crearPost(ren, esc, cam, W, H);
const FX0 = { grado: 'lobby', mb: [0, 0], sol: [0, 0, 0], bloom: 0.35, umbral: 0.92, radio: 0.5 };
let fx = { ...FX0 }; let sujetos = []; let ui = []; let letrasOn = true;

// ---------- el cuerpo en primera persona (sin cabeza: la cámara está ahí) ----------
function primeraPersona(t, pos, giro, incl, mov, w = 0, ladeo = 0, adelante = 0.3) {
  // mov: 0 quieto · 1 caminando; el cuerpo sigue al giro (no a la inclinación), la cámara en los ojos
  poner(YO, pos, giro); if (w <= 0.001) clip(YO, 'Walk', t, 1); else if (w >= 0.999) clip(YO, 'Idle', t, 1); else clip2(YO, 'Walk', t, 'Idle', t, w);
  YO.raiz.updateMatrixWorld(true); corteYO.value = adelante < 0.26 ? huesoPos(YO, 'Hips').y + 0.04 : 1e9;
  const ojos = huesoPos(YO, 'Head'); const fw = new V3(Math.sin(giro), 0, Math.cos(giro));
  const pc = ojos.clone().addScaledVector(fw, adelante).add(new V3(0, 0.05, 0));
  const dir = new V3(Math.sin(giro) * Math.cos(incl), Math.sin(incl), Math.cos(giro) * Math.cos(incl));
  mirar(pc, pc.clone().add(dir), cam.fov || 62, ladeo);
}

// ---------- las tomas ----------
const TOMAS = [];
const toma = (n, t0, t1, f) => TOMAS.push({ n, t0, t1, f });
// 1-4 · el plano secuencia en primera persona: caminar, mirar el cuerpo, llega Mateo, se te prende de la pierna, levantás la vista: el otro jugador
toma('fp', 0, 11.0, (lt, t) => {
  fx.grado = 'lobby';
  const vel = 1.5, frena = suave((t - 5.2) / 1.6), dz = vel * (t < 5.2 ? t : 5.2 + (t - 5.2) * (1 - frena * 0.5)); // (frena entre 5,2 y 6,8)
  const z = P0.z + 9.6 - Math.min(dz, 9.6); const paso = (t / YO.acc.Walk.getClip().duration) * 2 * Math.PI * (1 - frena);
  const bob = Math.sin(paso * 2) * 0.03 * (1 - frena), lado = Math.sin(paso) * 0.02 * (1 - frena);
  const mirarAbajo = suave((t - 2.2) / 1.2) * (1 - suave((t - 8.5) / 1.2)), derecha = suave((t - 3.9) / 1.3) * (1 - suave((t - 8.6) / 1.1));
  const giro = FRENTE - derecha * 0.5 + Math.sin(t * 0.6) * 0.03, incl = -0.05 - mirarAbajo * 1.12 + derecha * 0.22 + Math.sin(paso) * 0.008;
  cam.fov = lerp(66, 30, eio((t - 9.3) / 1.7));
  const pos = new V3(lado, y0, z); primeraPersona(t, pos, FRENTE, incl, 1, frena, 0, lerp(0.16, 0.3, suave((t - 3.9) / 0.5)));
  const adel = suave((t - 6.6) / 0.5) * (1 - suave((t - 8.9) / 0.6)); if (adel > 0) { apuntar(YO, 'RightUpLeg', 'RightLeg', [-0.08, -1, 0.5], adel); apuntar(YO, 'RightLeg', 'RightFoot', [-0.05, -1, 0.22], adel); YO.raiz.updateMatrixWorld(true); }
  const ojo = cam.position.clone().add(new V3(0, bob, 0));
  let dir = new V3(Math.sin(giro) * Math.cos(incl), Math.sin(incl), Math.cos(giro) * Math.cos(incl));
  // Mateo: entra corriendo desde la derecha, frena, saluda; después se prende de la pierna derecha
  const pie = huesoPos(YO, 'RightLeg'); const junto = new V3(pie.x + 0.42, y0, pie.z - 0.05);
  if (t > 3.6) {
    const ini = new V3(junto.x + 7, y0, junto.z - 4.5); const k = eout((t - 3.6) / 1.5);
    if (t < 5.1) { const p = ini.clone().lerp(junto.clone().add(new V3(0.3, 0, -0.62)), k); poner(MA, p, yaw(p, junto) ); clip(MA, 'correr', t, 1.1); }
    else if (t < 7.1) { const p = junto.clone().add(new V3(0.3, 0, -0.62)); poner(MA, p, yaw(p, cam.position)); clip(MA, 'saludar', t - 5.1, 1.05); rot(MA, 'neck', X, -0.35); }
    else { // (abrazado a la pierna: de costado, los brazos rodeándola, la cabeza mirando para arriba)
      const k2 = eout((t - 7.1) / 0.45); const p = junto.clone().add(new V3(0.3, 0, -0.62)).lerp(new V3(pie.x + 0.02, y0, pie.z - 0.32), k2);
      poner(MA, p, yaw(p, new V3(pie.x, y0, pie.z + 0.5))); reposo(MA); const res = Math.sin(t * 5) * 0.03, apr = Math.sin(t * 3.1) * 0.05;
      piernas(MA, [0.1, -1, -0.05], [0.1, -1, -0.12], [-0.1, -1, -0.12], [-0.1, -1, -0.2]);
      rot(MA, 'Spine01', X, (0.22 + res) * k2); rot(MA, 'Spine02', X, 0.08 * k2);
      brazos(MA, [0.5, -0.1, 1], [-0.75 - apr, -0.05, 0.6], [-0.5, -0.1, 1], [0.75 + apr, -0.05, 0.6], k2);
      rot(MA, 'neck', X, -0.75 * k2); rot(MA, 'neck', Z, (0.18 + Math.sin(t * 2.4) * 0.07) * k2);
    }
  }
  // (la mirada va a Mateo mientras está cerca: llega, saluda y se prende de la pierna)
  if (MA.raiz.visible) { const sig = suave((t - 4.0) / 0.9) * (1 - suave((t - 8.55) / 0.9)); const obj = (t > 7.2 ? huesoPos(MA, 'Head').lerp(huesoPos(YO, 'RightLeg'), 0.2) : huesoPos(MA, 'Spine01')).sub(ojo).normalize(); dir = dir.lerp(obj, sig * 0.85).normalize(); }
  mirar(ojo, ojo.clone().add(dir), cam.fov, lado * 0.6);
  // el playero y el traidor escondido detrás de sus piernas (se asoma despacio)
  poner(PL, BP, 0); clip(PL, 'idle', t, 1); PLU.ojos.value = 0; PLU.risa.value = 0; accesorios();
  const asoma = suave((t - 9.8) / 1.2); poner(TR, BP.clone().add(new V3(-0.18 - asoma * 0.22, 0, -0.42)), 0.2); parado(TR, t); rot(TR, 'Spine01', Z, 0.42 * asoma); rot(TR, 'neck', Z, 0.15 * asoma);
  sujetos = [MA.raiz, PL.raiz, TR.raiz]; recortar(cam.position, 300, 35, CEN); solEn(CEN); nevar(t, cam.position);
});
// 5 · la cara del traidor, neutra (asomado detrás de la pierna del playero)
toma('traidor_cara', 11.0, 12.85, (lt, t) => {
  fx.grado = 'lobby'; fx.dof = true; fx.ap = 0.0025; fx.maxblur = 0.012;
  poner(PL, BP, 0); clip(PL, 'idle', t, 1); accesorios();
  poner(TR, BP.clone().add(new V3(-0.4, 0, -0.42)), 0.2); parado(TR, t); rot(TR, 'Spine01', Z, 0.42); rot(TR, 'neck', Z, 0.15);
  const c = cara(TR); fx.foco = 1.15; mirar(c.clone().add(new V3(-0.3 - lt * 0.03, 0.03, 1.2 - lt * 0.1)), c.clone().add(new V3(0.04, -0.02, 0)), 36);
  sujetos = [TR.raiz, PL.raiz]; recortar(cam.position, 300, 25, CEN); solEn(CEN); nevar(t, cam.position, 0.7);
});
// 6 · el playero cierra los ojos (canchero)
toma('playero_ojos', 12.85, 13.62, (lt, t) => {
  fx.grado = 'lobby'; fx.dof = true; fx.ap = 0.002; fx.foco = 1.0;
  poner(PL, BP, 0); clip(PL, 'idle', t, 1); rot(PL, 'neck', X, -0.12); accesorios(); PLU.ojos.value = suave((lt - 0.12) / 0.22); PLU.risa.value = 0;
  const c = cara(PL); mirar(c.clone().add(new V3(0.15, -0.1, 1.05 - lt * 0.15)), c.clone().add(new V3(0, 0.0, 0)), 34);
  sujetos = [PL.raiz]; recortar(cam.position, 300, 25, CEN); solEn(CEN); nevar(t, cam.position, 0.7);
});
// 7 · ¡batalla! (los dos JBuddys frente a frente, de costado)
function enBatalla(t) { corteYO.value = 1e9; poner(MA, MAb, FRENTE); poner(TR, TRb, 0); poner(PL, BP, 0); poner(YO, P0, FRENTE); YO.h.Head.scale.setScalar(1); clip(YO, 'Idle', t); clip(PL, 'idle', t); accesorios(); }
toma('batalla', 13.62, 14.0, (lt, t) => {
  fx.grado = 'lobby'; enBatalla(t); parado(MA, t, { cabeza: 0.05 }); parado(TR, t);
  const k = eout(lt / 0.38); mirar(MAb.clone().add(new V3(lerp(1.3, 0.75, k), lerp(1.6, 1.15, k), lerp(3.2, 2.3, k))), TRb.clone().add(new V3(0, 0.55, 0)), lerp(56, 46, k), -0.05);
  ui.push(['batalla', lt]); sujetos = [MA.raiz, TR.raiz]; recortar(cam.position, 300, 30, CEN); solEn(CEN); nevar(t, CEN);
});
// 8 · Mateo tira una piña… y nada
toma('pina', 14.0, 15.0, (lt, t) => {
  fx.grado = 'lobby'; enBatalla(t); parado(TR, t);
  const corre = eio(lt / 0.42), vuelve = eio((lt - 0.62) / 0.3), p = MAb.clone().lerp(TRb.clone().add(new V3(0, 0, 0.62)), corre * (1 - vuelve));
  poner(MA, p, FRENTE); if (lt < 0.42) clip(MA, 'correr', t, 1.2); else { reposo(MA); const g = suave((lt - 0.42) / 0.08) * (1 - suave((lt - 0.6) / 0.2));
    brazos(MA, [0.3, -0.9, 0.2], [0.3, -0.6, 0.6], [-0.15, -0.05 + g * 0.1, 1], [-0.05, 0.0, 1], 1); parado(MA, t); brazos(MA, [0.3, -0.9, 0.2], [0.3, -0.6, 0.6], [-0.1 + (1 - g) * -0.2, -0.1 - (1 - g) * 0.7, 0.2 + g * 0.8], [-0.05, -0.1 * (1 - g), 0.3 + g * 0.7]); rot(MA, 'Spine01', Y, 0.3 * g); }
  mirar(TRb.clone().add(new V3(-0.42, 0.8, -1.5)), MAb.clone().add(new V3(0.2, 0.38, 0)), 42);
  if (lt > 0.47) ui.push(['nada', lt - 0.47]); sujetos = [MA.raiz, TR.raiz]; recortar(cam.position, 300, 30, CEN); solEn(CEN); nevar(t, CEN);
});
// 9 · el playero se ríe
toma('risa', 15.0, 15.88, (lt, t) => {
  fx.grado = 'lobby'; enBatalla(t); parado(MA, t); parado(TR, t);
  reposo(PL); clip(PL, 'idle', t); const sac = Math.sin(lt * 34) * 0.06; rot(PL, 'Spine01', X, -0.18 + sac); rot(PL, 'neck', X, -0.32 - sac); rot(PL, 'Spine02', X, -0.08);
  apuntar(PL, 'RightArm', 'RightForeArm', [-0.35, -0.6, 0.6]); apuntar(PL, 'RightForeArm', 'RightHand', [0.5, -0.1, 0.8]); accesorios(); PLU.risa.value = 1; PLU.ojos.value = 1;
  const c = cara(PL); mirar(c.clone().add(new V3(-0.55, -0.55, 1.6)), c.clone().add(new V3(0, -0.25, 0)), 38);
  sujetos = [PL.raiz]; recortar(cam.position, 300, 30, CEN); solEn(CEN); nevar(t, cam.position, 0.6);
});
// 10 · Mateo, nivel 2, sin estadísticas
toma('stats_mateo', 15.88, 16.5, (lt, t) => {
  fx.grado = 'lobby'; enBatalla(t); parado(MA, t, { giro: 0.25, cabeza: 0.12 }); rot(MA, 'neck', Z, 0.25); parado(TR, t); PLU.risa.value = 0;
  apuntar(MA, 'RightArm', 'RightForeArm', [-0.6, 0.6, 0.3]); apuntar(MA, 'RightForeArm', 'RightHand', [0.5, 0.8, 0.2]);
  const c = cara(MA); mirar(c.clone().add(new V3(0.35, -0.08, -0.95)), c.clone().add(new V3(0.18, -0.15, 0)), 36);
  ui.push(['stats', lt, 'mateo']); sujetos = [MA.raiz]; recortar(cam.position, 300, 30, CEN); solEn(CEN); nevar(t, cam.position, 0.6);
});
// 11 · el traidor, nivel 59, 15 en todo
toma('stats_traidor', 16.5, 17.0, (lt, t) => {
  fx.grado = 'lobby'; enBatalla(t); parado(MA, t); parado(TR, t);
  const c = cara(TR); mirar(c.clone().add(new V3(-0.3, -0.12, 0.85 - lt * 0.1)), c.clone().add(new V3(-0.12, -0.12, 0)), 36);
  ui.push(['stats', lt, 'traidor']); sujetos = [TR.raiz]; recortar(cam.position, 300, 30, CEN); solEn(CEN); nevar(t, cam.position, 0.6);
});
// 11b · el playero señala: ¡atacá!
toma('orden', 17.0, 17.45, (lt, t) => {
  fx.grado = 'lobby'; enBatalla(t); parado(MA, t); parado(TR, t); reposo(PL); clip(PL, 'idle', t); const k = eout(lt / 0.15);
  apuntar(PL, 'RightArm', 'RightForeArm', [-0.2, 0.15, 1], k); apuntar(PL, 'RightForeArm', 'RightHand', [-0.1, 0.1, 1], k); rot(PL, 'Spine01', Y, 0.25 * k); accesorios(); PLU.ojos.value = 0; PLU.risa.value = 0.3;
  const c = cara(PL); mirar(c.clone().add(new V3(0.9, -0.3, 2.3)), c.clone().add(new V3(-0.25, -0.35, 0)), 44);
  sujetos = [PL.raiz]; recortar(cam.position, 300, 30, CEN); solEn(CEN); nevar(t, cam.position, 0.6);
});
// 12 · impact frame sobre la cara del traidor (el golpe de la canción)
toma('impacto1', 17.45, 17.78, (lt, t) => {
  fx.grado = 'lobby'; enBatalla(t); parado(TR, t); parado(MA, t);
  const f = Math.floor(lt * 30); fx.impacto = [1, 3, 2, 1, 4, 3, 1, 2, 3, 1][f % 10]; fx.semilla = f; fx.icentro = [0.5, 0.56];
  const c = cara(TR); mirar(c.clone().add(new V3(0, -0.02, 1.0 - f * 0.03)), c.clone().add(new V3(0, -0.04, 0)), 40, (f % 2 ? 1 : -1) * 0.03);
  letrasOn = false; sujetos = []; recortar(cam.position, 300, 25, CEN); solEn(CEN); nieve.visible = false;
});


// =================== ACTO 2: el dominio ===================
const { jup } = armarDominio(CEN);
const nieblaD = new THREE.Fog('#160c12', 70, 1400);
const rimJ = new THREE.DirectionalLight('#ffab6a', 0); rimJ.position.copy(CEN).add(new V3(120, 140, -600)); rimJ.target.position.copy(CEN); esc.add(rimJ, rimJ.target);
const relleno = new THREE.PointLight('#7fb2ff', 0, 9, 1.6); esc.add(relleno);
// CaseOh y su aura (la copia grande de holograma)
const CAH = B.personaje(gk, 2.35); const HOLO = holograma(CAH); CAH.raiz.visible = false;
// CaseOh NO está en persona: sólo aparece como holograma
const HOLC = holograma(CA, { base: 0.75, lado: THREE.FrontSide, mascara: true, opaco: true });
// esquirlas de polígonos (los jugadores que se desintegran, la paleta que se rompe, el polvo de la carrera)
const ESQ = (() => { const m = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.05, 0), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2, flatShading: true }), 1600); m.frustumCulled = false; m.count = 0; m.userData.sinMascara = true; esc.add(m); return m; })();
const _o = new THREE.Object3D(), _c = new THREE.Color();
function esquirlas(lista, t) { let k = 0; for (const e of lista) { const lt = t - e.t0; if (lt < 0 || lt > e.vida) continue;
  for (let i = 0; i < e.n && k < 1600; i++) { const r = (x) => azar(i * 7.3 + e.sem + x); const f = lt / e.vida;
    const base = e.c.clone().add(new V3((r(1) - 0.5) * e.w, r(2) * e.h, (r(3) - 0.5) * e.w));
    _o.position.copy(base).add(new V3((r(4) - 0.5) * e.esp * lt, (e.sube + r(5) * e.sube) * lt + (e.grav || 0) * lt * lt, (r(6) - 0.5) * e.esp * lt));
    _o.rotation.set(lt * 6 * r(7), lt * 5 * r(8), lt * 4); _o.scale.setScalar((0.6 + r(9) * 1.4) * e.tam * (1 - f * 0.85)); _o.updateMatrix(); ESQ.setMatrixAt(k, _o.matrix);
    ESQ.setColorAt(k, _c.set(e.col[i % e.col.length])); k++; } }
  ESQ.count = k; ESQ.instanceMatrix.needsUpdate = true; if (ESQ.instanceColor) ESQ.instanceColor.needsUpdate = true; }
const ROTOS = [
  { t0: 19.55, vida: 2.2, c: BP.clone(), w: 0.55, h: 1.8, esp: 1.6, sube: 2.2, n: 260, tam: 1.2, sem: 11, col: ['#0e8c94', '#ff7a33', '#ffe14d', '#d99a73', '#ff4f7a'] },
  { t0: 19.8, vida: 2.2, c: P0.clone(), w: 0.55, h: 1.8, esp: 1.6, sube: 2.2, n: 260, tam: 1.2, sem: 23, col: ['#6b4a2f', '#3a2b20', '#8a6b4a', '#222222'] },
];
// el cielo se apaga, la niebla cambia, Júpiter aparece
function ambienteDominio(k) { // k: 0 lobby → 1 dominio
  cieloL.material.uniforms.k.value = lerp(1, 0.0, suave(k * 1.3)); cieloL.visible = k < 0.98; DOM.visible = k > 0.001;
  esc.fog = k < 0.5 ? nieblaL : nieblaD; nieblaL.near = lerp(260, 120, k); hemi.intensity = lerp(1.0, 0.32, k); hemi.color.copy(hex(J.luz.ambS).multiplyScalar(2.2)).lerp(new THREE.Color('#4a5f9a'), k);
  sol.color.set('#ffb87a').lerp(new THREE.Color('#dfe8ff'), k); rimJ.intensity = 2.6 * k; nieve.visible = nieve.visible && k < 0.3; }
// los Keys salen de la espalda del traidor y quedan flotando en abanico
function keysEn(t, t0 = 18.05) { const base = huesoPos(TR, 'Spine02').add(new V3(0, 0.05, -0.18));
  KEYS.forEach((K, i) => { const ti = t0 + i * 0.075, k = eout((t - ti) / 0.55); if (t < ti) { K.raiz.visible = false; return; }
    const a = -1.05 + i * 0.35, obj = TRb.clone().add(new V3(Math.sin(a) * 1.45, 1.15 + (i % 2) * 0.5 + Math.cos(a) * 0.25, -Math.cos(a) * 0.75 - 0.45));
    obj.y += Math.sin(t * 2.1 + i * 1.7) * 0.07; const p = base.clone().lerp(obj, k); p.y += Math.sin(k * Math.PI) * 0.35;
    poner(K, p, 0.15 * Math.sin(t + i) + (1 - k) * 2.5); K.raiz.scale.setScalar(lerp(0.15, 1, k) * K.raiz.userData.e0); clip(K, i % 2 ? 'hablar' : 'baile_giro', t + i * 0.4); K.raiz.updateMatrixWorld(true); }); }
KEYS.forEach((K) => { K.raiz.userData.e0 = K.raiz.scale.x; });
// la curva del aguijón: de la espalda, sube por arriba de la cabeza y la punta mira a Mateo (o adonde se le diga)
function curvaAguijon(t, punta, alto = 2.4) { const b = huesoPos(TR, 'Spine02').add(new V3(0, 0.02, -0.16)); const s1 = Math.sin(t * 2.3) * 0.12, s2 = Math.cos(t * 1.7) * 0.1;
  const m = b.clone().lerp(punta, 0.5); return [b, b.clone().add(new V3(0.05, 0.45, -0.55)), new V3(b.x + 0.25 + s1, b.y + alto * 0.75, b.z - 0.65), new V3(m.x + s2, b.y + alto + 0.1, m.z - 0.1), m.clone().lerp(punta, 0.55).add(new V3(0, alto * 0.5, 0)), punta]; }
function enDominio(t, k = 1) { poner(MA, MAb, FRENTE); poner(TR, TRb, 0); parado(TR, t); ambienteDominio(k); keysEn(t); solEn(CEN, lerp(1, 0.55, k)); recortar(cam.position, 600, k > 0.05 ? 0 : 35, CEN); }
function miedo(t) { reposo(MA); parado(MA, t); brazos(MA, [0.5, 0.3, 0.6], [0.2, 0.9, 0.3], [-0.5, 0.3, 0.6], [-0.2, 0.9, 0.3]); rot(MA, 'Spine01', X, -0.2); rot(MA, 'neck', X, -0.15 + Math.sin(t * 40) * 0.015); }

// 13 · el espacio-tiempo se desborda: salen los Keys de la espalda, la luz se vuelve realista
toma('desborde', 17.78, 18.9, (lt, t) => {
  fx.grado = 'real'; enBatalla(t); parado(TR, t); miedo(t); keysEn(t); ambienteDominio(0); solEn(CEN, 0.85);
  const pul = Math.sin(lt * 22) * Math.exp(-lt * 2); fx.dist = 0.1 + pul * 0.22; fx.radial = 0.03 * Math.max(0, 1 - lt * 1.4); fx.ca = 0.018; fx.bloom = 0.3; fx.umbral = 0.95;
  const tb = (azar(Math.floor(t * 30)) - 0.5) * 0.04 * Math.exp(-lt * 1.5);
  mirar(TRb.clone().add(new V3(0.95 + tb, 0.22, 1.7 - lt * 0.15)), TRb.clone().add(new V3(0, 1.05, 0)), 76, -0.08 + tb);
  ui.push(['grietas', lt]); sujetos = [TR.raiz, ...KEYS.map((K) => K.raiz)];
});
// 14 · se empieza a evaporar todo (desde lejos): los jugadores se deshacen en polígonos
toma('evapora1', 18.9, 20.0, (lt, t) => {
  fx.grado = 'real'; const k = suave(lt / 2.6);
  evap.centro.value.copy(CEN); evap.ancho.value = 14; evap.frente.value = lerp(520, 150, eio(lt / 1.1));
  enDominio(t, k); miedo(t); if (t < 19.55) { poner(PL, BP, 0); clip(PL, 'idle', t); } if (t < 19.8) { poner(YO, P0, FRENTE); clip(YO, 'Idle', t); } esquirlas(ROTOS, t);
  if (t < 19.55) { reposo(PL); clip(PL, 'idle', t); PLU.risa.value = 0.3; }
  mirar(BP.clone().add(new V3(2.4 - lt * 0.3, 1.25, -2.3 + lt * 0.2)), BP.clone().add(new V3(-0.4, 1.05, 1.2)), 50, 0.03);
  sujetos = PL.raiz.visible ? [PL.raiz] : [];
});
// 15 · el frente llega: el árbol y los arcos se van en triángulos, abajo hay tierra; Júpiter atrás
toma('evapora2', 20.0, 21.6, (lt, t) => {
  fx.grado = 'dominio'; const k = suave((t - 18.9) / 2.6);
  evap.centro.value.copy(CEN); evap.ancho.value = 10; evap.frente.value = lerp(150, 3.6, eio(lt / 1.6));
  enDominio(t, k); miedo(t); esquirlas(ROTOS, t);
  mirar(MAb.clone().add(new V3(0.55, 1.0 - lt * 0.1, 2.3 - lt * 0.3)), TRb.clone().add(new V3(0, 1.4, -6)), 56, 0.03);
  sujetos = [MA.raiz, TR.raiz, ...KEYS.map((K) => K.raiz)];
});
// 16 · el dominio
toma('dominio', 21.6, 22.5, (lt, t) => {
  fx.grado = 'dominio'; fx.bloom = 0.55; evap.frente.value = -80; enDominio(t, 1); miedo(t);
  mirar(TRb.clone().add(new V3(-0.7 + lt * 0.2, 0.32, 3.3 - lt * 0.25)), TRb.clone().add(new V3(0.15, 1.35, 0)), 62, -0.04);
  sujetos = [TR.raiz, ...KEYS.map((K) => K.raiz)];
});
// 17 · el aguijón-llave le sale de la espalda
toma('aguijon', 22.5, 23.2, (lt, t) => {
  fx.grado = 'dominio'; fx.bloom = 0.55; evap.frente.value = -80; enDominio(t, 1); miedo(t);
  const punta = TRb.clone().add(new V3(0.15, 2.0 + Math.sin(t * 3) * 0.1, 0.9)); aguijon(curvaAguijon(t, punta), eout(lt / 0.5), 1, t);
  mirar(TRb.clone().add(new V3(-1.7, 0.55, 2.8 - lt * 0.3)), TRb.clone().add(new V3(0.15, 1.2, 0)), 58, 0.04);
  sujetos = [TR.raiz, AGU, ...KEYS.map((K) => K.raiz)];
});
// 17b · Mateo aterrado: la punta se echa para atrás
toma('mateo_miedo', 23.2, 23.75, (lt, t) => {
  fx.grado = 'dominio'; evap.frente.value = -80; enDominio(t, 1); miedo(t);
  const punta = TRb.clone().add(new V3(0.1, 2.3 + lt * 0.4, 0.6 - lt * 0.5)); aguijon(curvaAguijon(t, punta, 2.6), 1, 1, t);
  const c = cara(MA); mirar(c.clone().add(new V3(0.32, 0.05, -1.05 + lt * 0.12)), c.clone().add(new V3(0.08, 0.05, 0)), 40);
  sujetos = [MA.raiz];
});
// 18 · ¡zas!: impact frame sobre Mateo y destello blanco
toma('impacto2', 23.75, 24.25, (lt, t) => {
  fx.grado = 'dominio'; evap.frente.value = -80; enDominio(t, 1); miedo(t);
  const objetivo = huesoPos(MA, 'Spine02'), k = eio(lt / 0.3); const punta = TRb.clone().add(new V3(0.1, 2.5, 0.2)).lerp(objetivo.clone().add(new V3(0, 0.05, -0.25)), k); aguijon(curvaAguijon(t, punta, lerp(2.6, 1.6, k)), 1, 1, t);
  const f = Math.floor(lt * 30); fx.impacto = lt < 0.36 ? [2, 1, 3, 2, 4, 1, 3, 2, 1, 4, 2][f % 11] : 0; fx.semilla = f + 40; fx.icentro = [0.5, 0.5];
  const c = cara(MA); mirar(c.clone().add(new V3(0.0, 0.18, -0.95 + f * 0.012)), c.clone(), 46, (f % 2 ? 1 : -1) * 0.04);
  if (lt > 0.36) ui.push(['blanco', 1]); sujetos = [MA.raiz];
});
// CaseOh sostiene el aguijón (la mano derecha cierra la punta)
const CAp = new V3(0, y0, MAb.z - 1.75);
function caseohAgarra(t, giroCabeza = 0, bajaCabeza = 0, asiente = 0) {
  poner(CA, CAp, FRENTE); reposo(CA); parado(CA, t); piernas(CA, [0.18, -1, 0.15], [0.16, -1, 0.05], [-0.16, -1, -0.18], [-0.14, -1, -0.28]);
  apuntar(CA, 'RightArm', 'RightForeArm', [-0.25, 0.25, 1]); apuntar(CA, 'RightForeArm', 'RightHand', [-0.1, 0.2, 1]); apuntar(CA, 'LeftArm', 'LeftForeArm', [0.35, -0.9, 0.1]); apuntar(CA, 'LeftForeArm', 'LeftHand', [0.25, -0.9, 0.3]);
  rot(CA, 'Spine01', Y, 0.12); rot(CA, 'neck', Y, giroCabeza); rot(CA, 'neck', X, bajaCabeza + asiente);
  CA.raiz.updateMatrixWorld(true); return huesoPos(CA, 'RightHand');
}
function aura(t, a = 1, escala = 1) { CAH.raiz.visible = false; const f = Math.floor(t * 30);
  const mat = a < 0.8 ? (azar(f * 7 + 3) < a + 0.25 ? 1 : 0.25) : 1; HOLC.t.value = t; HOLC.a.value = Math.min(1, a * 1.18) * mat * (0.92 + 0.08 * escala); CA.raiz.visible = a > 0.01;
  relleno.position.copy(CA.raiz.position).add(new V3(0, 1.6, 0.8)); relleno.intensity = 6 * a; }
CAH.raiz.userData.e0 = CAH.raiz.scale.x;
// 19 · apareció CaseOh: agarró el aguijón con la mano
toma('caseoh', 24.25, 25.5, (lt, t) => {
  fx.grado = 'dominio'; fx.bloom = 0.6; evap.frente.value = -80; enDominio(t, 1); miedo(t);
  const mano = caseohAgarra(t); aguijon(curvaAguijon(t, mano.clone().add(new V3(0, 0.02, -0.05)), 1.7), 1, 1, t); aura(t, suave((lt - 0.25) / 0.5) * 0.85);
  esquirlas([{ t0: 24.25, vida: 1.4, c: CAp.clone(), w: 1.2, h: 0.1, esp: 3.0, sube: 1.0, grav: -2.5, n: 140, tam: 0.45, sem: 61, col: ['#7a5444', '#5d4036', '#a07a62'] }], t);
  mirar(CAp.clone().add(new V3(-0.95, 0.3, -1.65 + lt * 0.12)), CAp.clone().add(new V3(0, 0.62, 0)), 50, 0.05);
  if (lt < 0.35) ui.push(['blanco', 1 - lt / 0.35]); sujetos = [CA.raiz, MA.raiz, AGU];
});
// 20 · la cara de Mateo: no entiende nada
toma('mateo_cara2', 25.5, 26.12, (lt, t) => {
  fx.grado = 'dominio'; evap.frente.value = -80; enDominio(t, 1); reposo(MA); parado(MA, t, { cabeza: -0.35, giro: Math.sin(lt * 5) * 0.1 }); rot(MA, 'neck', Z, 0.18);
  const mano = caseohAgarra(t); aguijon(curvaAguijon(t, mano, 1.7), 1, 1, t); aura(t, 0.85);
  const c = cara(MA); mirar(c.clone().add(new V3(0.42, 0.25, -0.95)), c.clone().add(new V3(0.05, 0, 0)), 42, -0.04);
  sujetos = [MA.raiz];
});
// 21-22 · lo que ve Mateo: la espalda de CaseOh con su aura, el traidor a lo lejos, la pierna de Mateo abajo; CaseOh gira la cabeza y asiente
function povMateo(lt, t, giro, baja, asiente) {
  fx.grado = 'dominio'; evap.frente.value = -80; enDominio(t, 1); reposo(MA); parado(MA, t); apuntar(MA, 'RightUpLeg', 'RightLeg', [-0.05, -1, 0.3]); MA.raiz.updateMatrixWorld(true);
  const mano = caseohAgarra(t, giro, baja, asiente); aguijon(curvaAguijon(t, mano, 1.7), 1, 1, t); aura(t, 0.9);
  const c = cara(MA); const ojo = c.clone().add(new V3(0, 0.02, -0.24)); mirar(ojo, CAp.clone().add(new V3(0.0, 0.62, 0)).lerp(TRb.clone().add(new V3(0, 0.6, 0)), 0.25).add(new V3(0, -0.12, 0)), 64);
  MA.h.Head.scale.setScalar(0.001); sujetos = [CA.raiz];
}
toma('pov', 26.12, 27.25, (lt, t) => { povMateo(lt, t, 0, 0, 0); });
toma('asiente', 27.25, 28.6, (lt, t) => { const g = eio((lt - 0.1) / 0.4); const as = (lt > 0.6 && lt < 1.2) ? Math.sin((lt - 0.6) / 0.6 * Math.PI * 2) * 0.22 : 0; povMateo(lt, t, 1.35 * g, 0.45 * g, as); });
// 23 · la cara de CaseOh
toma('caseoh_cara', 28.6, 29.4, (lt, t) => {
  fx.grado = 'dominio'; fx.bloom = 0.6; evap.frente.value = -80; enDominio(t, 1); parado(MA, t);
  const mano = caseohAgarra(t); aguijon(curvaAguijon(t, mano, 1.7), 1, 1, t); aura(t, 0.95);
  const c = cara(CA); mirar(c.clone().add(new V3(-0.25, -0.02, -1.25 + lt * 0.18)), c.clone().add(new V3(-0.04, 0, 0)), 40, 0.03); MA.raiz.visible = false;
  sujetos = [CA.raiz];
});
// 24 · CaseOh rompe el aguijón (plano lejano)
toma('rompe', 29.4, 30.6, (lt, t) => {
  fx.grado = 'dominio'; fx.bloom = 0.65; evap.frente.value = -80; enDominio(t, 1); parado(MA, t);
  const mano = caseohAgarra(t); rot(CA, 'Spine01', Y, -0.25 * suave((lt - 0.3) / 0.2)); const roto = lt > 0.5;
  if (!roto) aguijon(curvaAguijon(t, mano, 1.7), 1, 1, t); else { const k = eout((lt - 0.5) / 0.5); const punta = mano.clone().lerp(TRb.clone().add(new V3(0.2, 2.6, -0.6)), k); aguijon(curvaAguijon(t, punta, lerp(1.7, 2.4, k)), 1, 0.62, t); }
  aura(t, 0.95); esquirlas([{ t0: 29.9, vida: 1.6, c: mano.clone(), w: 0.3, h: 0.3, esp: 4.5, sube: 1.5, grav: -3, n: 220, tam: 1.3, sem: 77, col: ['#e2b04e', '#c99a3e', '#fff1b0', '#8a6420'] }], t);
  { const mid = new V3(0, y0 + 0.9, (TRb.z + CAp.z) / 2); mirar(mid.clone().add(new V3(7.5, 0.5, 0.4)), mid, 40); }
  if (lt > 0.5 && lt < 0.62) fx.blanco = 0.35; sujetos = [CA.raiz, TR.raiz, MA.raiz];
});
// 25 · CaseOh se carga: se agacha, el aura crece, el suelo se raja
toma('carga', 30.6, 31.9, (lt, t) => {
  fx.grado = 'dominio'; fx.bloom = 0.8 + lt * 0.3; fx.umbral = 0.75; evap.frente.value = -80; enDominio(t, 1); parado(MA, t); aguijon([], 0);
  poner(CA, CAp, FRENTE); reposo(CA); parado(CA, t); const ag = suave(lt / 0.5); piernas(CA, [0.3, -0.8, 0.6 * ag], [0.25, -1, -0.3 * ag], [-0.3, -0.8, -0.2], [-0.25, -1, -0.5 * ag]);
  brazos(CA, [0.6, -0.5, 0.4], [0.3, -0.6, 0.6], [-0.6, -0.5, 0.4], [-0.3, -0.6, 0.6]); rot(CA, 'Spine01', X, 0.3 * ag); CA.raiz.position.y -= 0.12 * ag; CA.raiz.updateMatrixWorld(true);
  aura(t, 0.95 + Math.sin(t * 30) * 0.05, 1 + lt * 0.12);
  esquirlas([{ t0: 30.6, vida: 1.6, c: CAp.clone(), w: 2.5, h: 0.05, esp: 0.6, sube: 1.4, n: 260, tam: 0.4, sem: 91, col: ['#7a5444', '#5d4036', '#a07a62', '#8fd0ff'] }], t);
  const tb = (azar(Math.floor(t * 30)) - 0.5) * 0.03 * lt; mirar(CAp.clone().add(new V3(0.5 + tb, 0.25, -2.4 + lt * 0.6)), CAp.clone().add(new V3(0, 0.55, 0)), 48, tb);
  ui.push(['rajas', lt]); sujetos = [CA.raiz];
});
// 26 · impact frame (el golpe de la canción)
toma('impacto3', 31.9, 32.15, (lt, t) => {
  fx.grado = 'dominio'; evap.frente.value = -80; enDominio(t, 1); poner(CA, CAp, FRENTE); parado(CA, t); aura(t, 1, 1.15);
  const f = Math.floor(lt * 30); fx.impacto = [3, 1, 4, 2, 3, 1, 2, 4][f % 8]; fx.semilla = f + 90; fx.icentro = [0.5, 0.52];
  const c = cara(CA); mirar(c.clone().add(new V3(0, 0, -1.0 + f * 0.04)), c, 42, (f % 2 ? 1 : -1) * 0.05); letrasOn = false; sujetos = [];
});
// =================== ACTO 3 ===================
// 27 · CaseOh se mueve tan rápido que levanta toda la tierra; el destello pasa a través del polvo; las sombras de colores
const POLVO = (() => { const n = 2600, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texSuave, size: 2.2, transparent: true, depthWrite: false, opacity: 0.55, vertexColors: true })); p.frustumCulled = false; p.visible = false; p.userData.sinMascara = true; esc.add(p); return p; })();
const fulgor = new THREE.PointLight('#bfe2ff', 0, 40, 1.2); esc.add(fulgor);
const silMat = (c) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.9, toneMapped: false });
const SIL = { tr: silMat('#ff5a1e'), ma: silMat('#4dff7a'), ca: silMat('#59b8ff') };
function silueta(p, mat, on) { p.m.traverse((o) => { if (!o.isMesh) return; if (on) { if (!o.userData.mat0) o.userData.mat0 = o.material; o.material = mat; o.renderOrder = 10; } else if (o.userData.mat0) { o.material = o.userData.mat0; o.renderOrder = 0; } }); }
toma('velocidad', 32.15, 34.6, (lt, t) => {
  fx.grado = 'dominio'; fx.bloom = 0.7; fx.umbral = 0.82; fx.radio = 0.7; evap.frente.value = -80; enDominio(t, 1); parado(MA, t);
  poner(CA, CAp.clone().lerp(TRb.clone().add(new V3(0.9, 0, -1.6)), eout(lt / 0.3)), FRENTE); clip(CA, 'correr', t, 2.5); aura(t, Math.max(0, 1 - lt * 2));
  const pp = POLVO.geometry.attributes.position, pc = POLVO.geometry.attributes.color, n = pp.count; POLVO.visible = true;
  for (let i = 0; i < n; i++) { const a = azar(i) * 6.28, v = 4 + azar(i + 1) * 16, f = Math.min(1, lt * (0.6 + azar(i + 2))), r = 0.4 + v * eout(f) * 0.6;
    pp.setXYZ(i, CEN.x + Math.cos(a) * r, y0 + 0.2 + azar(i + 3) * 6 * eout(f) + Math.sin(i) * 0.3, CEN.z + Math.sin(a) * r); const b = 0.05 + azar(i + 4) * 0.06; pc.setXYZ(i, b * 1.15, b * 0.78, b * 0.58); }
  pp.needsUpdate = pc.needsUpdate = true; POLVO.material.size = 2.2 + lt * 1.5;
  fulgor.position.copy(CEN).add(new V3(0, 1.4, 0)); fulgor.intensity = 40 * Math.max(0, 1 - Math.abs(lt - 0.6) / 1.4);
  const sil = lt > 0.35; silueta(TR, SIL.tr, sil); silueta(MA, SIL.ma, sil); silueta(CA, SIL.ca, sil); if (sil) CA.raiz.visible = true; SIL.tr.color.set(lt % 0.2 < 0.1 ? '#ff5a1e' : '#ffd23f');
  const tb = (azar(Math.floor(t * 30)) - 0.5) * 0.12 * Math.max(0, 1 - lt * 0.5); mirar(CEN.clone().add(new V3(6.4 + tb * 3, 1.3 + tb * 2, 3.3)), CEN.clone().add(new V3(0, 0.8, -0.3)), 58, tb);
  fx.mb = [tb * 0.4, 0]; ui.push(['destello', lt]); sujetos = [];
});
toma('apagon', 34.6, 35.4, (lt, t) => { fx.grado = 'dominio'; fx.negro = 1; DOM.visible = false; LOBBY.visible = false; SETL.visible = false; letrasOn = false; ui.push(['apagon', lt]); sujetos = []; });


// =================== el cuarto de Mateo (la app JBuddys) ===================
const CU = new THREE.Group(); CU.visible = false; esc.add(CU); const CUc = new V3(0, -200, 0);
{ const piso = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ color: '#ffe0ec', roughness: 0.75 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; CU.add(piso);
  const tabla = B.texCanvas(512, 512, (c, w) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6d2b8' : '#efc6a8'; c.fillRect(0, i * 64, w, 64); c.fillStyle = 'rgba(120,70,40,0.15)'; c.fillRect(0, i * 64, w, 3); } }); tabla.wrapS = tabla.wrapT = THREE.RepeatWrapping; tabla.repeat.set(3, 3);
  piso.material.map = tabla; piso.material.color.set('#ffffff');
  const pared = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 8, 64, 1, true, Math.PI * 0.62, Math.PI * 1.76), new THREE.MeshStandardMaterial({ color: '#cfe6ff', side: THREE.BackSide, roughness: 0.92 })); pared.position.y = 4; pared.receiveShadow = true; CU.add(pared);
  const vent = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), new THREE.MeshBasicMaterial({ map: B.texCanvas(256, 192, (c) => { const g = c.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, '#7fc3ff'); g.addColorStop(1, '#fff0d6'); c.fillStyle = g; c.fillRect(0, 0, 256, 192); c.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(40 + i * 45, 120 - (i % 2) * 20, 22, 0, 6.28); c.fill(); } c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(5, 5, 246, 182); c.beginPath(); c.moveTo(128, 0); c.lineTo(128, 192); c.moveTo(0, 96); c.lineTo(256, 96); c.stroke(); }) }));
  vent.position.set(-1.6, 2.6, -6.3); CU.add(vent);
  const alf = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.MeshStandardMaterial({ color: '#ffb6d3', roughness: 0.95 })); alf.rotation.x = -Math.PI / 2; alf.position.y = 0.01; alf.receiveShadow = true; CU.add(alf);
  for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.12 + azar(i) * 0.12, 12, 10), new THREE.MeshStandardMaterial({ color: ['#ffb3c7', '#b3e5ff', '#fff0a8', '#c8b6ff'][i % 4], emissive: '#ffffff', emissiveIntensity: 0.2 }));
    const a = Math.PI * (1.05 + azar(i + 5) * 0.9), r = 6.2; s.position.set(Math.cos(a) * r, 3.4 + azar(i + 6) * 3.4, Math.sin(a) * r); CU.add(s); }
  CU.add(new THREE.HemisphereLight('#ffffff', '#ffd6e6', 0)); }
const cuLuz = new THREE.DirectionalLight('#fff3e6', 0); cuLuz.castShadow = true; cuLuz.shadow.mapSize.set(1024, 1024); Object.assign(cuLuz.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); esc.add(cuLuz, cuLuz.target);
const cuHemi = new THREE.HemisphereLight('#ffffff', '#ffd6e6', 0); esc.add(cuHemi);
CU.position.copy(CUc);
{ const muebles = [['cama', 1.1, [2.6, 0, -3.6], -0.6], ['sofa', 0.95, [-3.1, 0, -2.9], 0.7], ['lampara', 1.7, [-1.2, 0, -4.9], 0], ['planta', 1.3, [3.9, 0, -1.4], -1.0], ['estante', 1.9, [0.9, 0, -5.4], 0], ['baul', 0.6, [-2.4, 0, -0.6], 0.9]];
  for (const [n, alto, p, r] of muebles) { try { const g = await B.cargar('../casa/' + n + '.glb'); const o = B.normal(g.scene, alto); o.position.set(p[0], p[1], p[2]); o.rotation.y = r; CU.add(o); } catch (e) { console.log('[jx] sin mueble', n); } } }
const imgs = {}; const imagen = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
for (const i of ['comer', 'mimos', 'juegos', 'dormir', 'oro', 'rayo', 'corona']) imgs[i] = await imagen('../ui/iconos3/' + i + '.png');
toma('cuarto', 35.4, 46.2, (lt, t) => {
  fx.grado = 'cuarto'; fx.bloom = 0.25; fx.umbral = 0.95; LOBBY.visible = false; SETL.visible = false; DOM.visible = false; CU.visible = true; esc.fog = null; nieve.visible = false;
  cuHemi.intensity = 1.15; cuLuz.intensity = 2.1; cuLuz.position.copy(CUc).add(new V3(3, 8, 6)); cuLuz.target.position.copy(CUc); cuLuz.target.updateMatrixWorld(); hemi.intensity = 0; sol.intensity = 0; rimJ.intensity = 0;
  // Mateo entra caminando, se para en el medio, mira a cámara y saluda feliz y despacio
  const ini = CUc.clone().add(new V3(-3.4, 0, 0.8)), fin = CUc.clone().add(new V3(0, 0, 0.2)), k = eio(lt / 2.0);
  const p = ini.clone().lerp(fin, k); if (lt < 2.0) { poner(MA, p, yaw(ini, fin) * (1 - suave((lt - 1.6) / 0.4))); clip(MA, 'correr', t, 0.75); }
  else { const g = suave((lt - 2.0) / 0.5); poner(MA, fin, lerp(yaw(ini, fin), 0, g)); if (lt < 2.6) parado(MA, t); else { clip(MA, 'saludar', (lt - 2.6) * 0.62, 1); } }
  // la cámara se aleja y aparece la interfaz de la app
  const al = eio((lt - 2.2) / 2.6), c = fin.clone().add(new V3(0, 0.55, 0));
  mirar(c.clone().add(new V3(0.1, lerp(0.1, 0.55, al), lerp(1.6, 4.6, al))), c.clone().add(new V3(0, lerp(0.02, 0.05, al), 0)), lerp(44, 40, al));
  ui.push(['app', lt, al]); if (lt > 9.9) ui.push(['blanco', 0]); letrasOn = false; sujetos = [MA.raiz];
  if (lt > 10.0) fx.negro = suave((lt - 10.0) / 0.6);
});

// ---------- el cuadro ----------
const conAcc = (l) => l.includes(PL.raiz) ? [...l, SOMB, FLOT] : l;
const tomaEn = (t) => TOMAS.find((x) => t >= x.t0 && t < x.t1) || TOMAS[TOMAS.length - 1];
window.cuadro = (t, crudo) => {
  fx = { ...FX0 }; sujetos = []; ui = []; letrasOn = true;
  for (const p of TODOS) { p.raiz.visible = false; if (p.h.Head) p.h.Head.scale.setScalar(1); }
  SOMB.visible = FLOT.visible = false; evap.frente.value = 9999; cam.fov = 50; AGU.visible = false; aguijon([], 0); ESQ.count = 0; POLVO.visible = false; fulgor.intensity = 0; relleno.intensity = 0; CAH.raiz.visible = false;
  for (const p of [TR, MA, CA]) silueta(p, null, false); for (const K of KEYS) K.raiz.scale.setScalar(K.raiz.userData.e0 || 1);
  esc.fog = nieblaL; SETL.visible = true; LOBBY.visible = true; CU.visible = false; cuHemi.intensity = 0; cuLuz.intensity = 0; ambienteDominio(0); cieloL.visible = true; nieve.visible = true; corteYO.value = 1e9;
  const tm = tomaEn(t); tm.f(t - tm.t0, t); accesorios(PL.raiz.visible);
  if (evap.frente.value < 0) for (const p of [MA, TR, CA, CAH]) if (p.raiz.visible) { p.raiz.position.y -= 0.035; p.raiz.updateMatrixWorld(true); }
  POST.aplicar(fx, t); ren.setRenderTarget(null); POST.comp.render();
  gO.globalCompositeOperation = 'source-over'; gO.imageSmoothingQuality = 'high'; gO.drawImage(ren.domElement, 0, 0, W, H);
  if (letrasOn) {
    gA.clearRect(0, 0, W, H); const hay = dibujarLetras(gA, gO, t, 'atras');
    if (hay && sujetos.length) { const m = mascara(conAcc(sujetos)); gA.globalCompositeOperation = 'destination-out'; gA.drawImage(m, 0, 0, W, H); gA.globalCompositeOperation = 'source-over'; }
    if (hay) gO.drawImage(atras, 0, 0);
    dibujarLetras(gO, gO, t, 'adelante');
  }
  for (const u of ui) dibujarUI(u);
  return crudo ? out : out.toDataURL('image/jpeg', 0.9);
};

// ---------- la interfaz de la batalla ----------
function redondo(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function texto(g, s, x, y, tam, col = '#fff', fuente = 'Anton', al = 'center', borde = null, bw = 0.12) { g.font = `${tam}px ${fuente}`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (borde) { g.strokeStyle = borde; g.lineWidth = tam * bw; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
function dibujarUI(u) { const g = gO;
  if (u[0] === 'app') { const lt = u[1], al = u[2], a = suave((lt - 3.0) / 0.9); if (a <= 0) return; g.save(); g.globalAlpha = a;
    const y0u = 70 - (1 - a) * 120; g.fillStyle = 'rgba(255,255,255,0.93)'; redondo(g, 40, y0u, W - 80, 200, 44); g.fill(); g.strokeStyle = '#7a4bd6'; g.lineWidth = 7; g.stroke();
    texto(g, 'Mateo O. Algo', 90, y0u + 62, 58, '#5b2a9e', 'Lilita', 'left'); g.fillStyle = '#ff4fa3'; redondo(g, W - 330, y0u + 26, 250, 70, 35); g.fill(); texto(g, 'Nivel 2', W - 205, y0u + 62, 44, '#fff', 'Lilita');
    [['comer', 0.55, '#ffb000'], ['mimos', 0.8, '#ff5aa5'], ['rayo', 0.35, '#3d7eff']].forEach(([ic, v, col], i) => { const x = 70 + i * 320, y = y0u + 118; if (imgs[ic]) g.drawImage(imgs[ic], x, y, 56, 56);
      g.fillStyle = '#eadcff'; redondo(g, x + 64, y + 18, 220, 22, 11); g.fill(); g.fillStyle = col; redondo(g, x + 64, y + 18, 220 * v, 22, 11); g.fill(); });
    const yb = H - 330 + (1 - a) * 200; [['comer', 'Comer'], ['mimos', 'Mimos'], ['juegos', 'Jugar'], ['dormir', 'Dormir']].forEach(([ic, et], i) => { const x = 150 + i * 260; g.save(); g.translate(x, yb);
      g.fillStyle = '#ffffff'; redondo(g, -100, -100, 200, 200, 46); g.fill(); g.strokeStyle = '#ff7ac6'; g.lineWidth = 8; g.stroke(); if (imgs[ic]) g.drawImage(imgs[ic], -68, -88, 136, 136); texto(g, et, 0, 70, 40, '#5b2a9e', 'Lilita'); g.restore(); });
    if (lt > 5.0) { const b = rebote((lt - 5.0) * 1.5); g.save(); g.translate(W / 2, 1080); g.scale(b, b); g.fillStyle = 'rgba(255,255,255,0.95)'; redondo(g, -230, -70, 460, 120, 50); g.fill(); g.strokeStyle = '#7a4bd6'; g.lineWidth = 6; g.stroke();
      texto(g, '¡Hola!', 0, -10, 64, '#5b2a9e', 'Lilita'); g.restore(); }
    g.restore(); }
  if (u[0] === 'blanco') { g.fillStyle = `rgba(255,255,255,${cl(u[1])})`; g.fillRect(0, 0, W, H); }
  if (u[0] === 'grietas') { const lt = u[1], f = Math.floor(lt * 30); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(200,230,255,0.95)'; g.shadowColor = '#7fc4ff'; g.shadowBlur = 28;
    for (let k = 0; k < 7; k++) { if (lt < k * 0.08) continue; let x = W * azar(k * 3.1), y = H * 0.05 + H * 0.4 * azar(k * 5.7); g.lineWidth = 4 + azar(k) * 5; g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 9; j++) { x += (azar(k * 13 + j) - 0.5) * 260; y += (azar(k * 17 + j * 3) - 0.3) * 140; g.lineTo(x, y); } g.globalAlpha = (f + k) % 3 ? 0.95 : 0.35; g.stroke(); }
    g.restore(); }
  if (u[0] === 'rajas') { const lt = u[1]; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(120,200,255,0.9)'; g.shadowColor = '#3fa0ff'; g.shadowBlur = 24; const cx = W / 2, cy = H * 0.78;
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.28 + azar(k) * 0.4, L = 560 * eout(lt / 0.8) * (0.6 + azar(k + 3) * 0.5); let x = cx, y = cy; g.lineWidth = 3 + azar(k + 9) * 4; g.beginPath(); g.moveTo(x, y);
      for (let j = 1; j <= 6; j++) { x = cx + Math.cos(a + (azar(k * 7 + j) - 0.5) * 0.35) * L * j / 6; y = cy + Math.sin(a + (azar(k * 5 + j) - 0.5) * 0.35) * L * j / 6 * 0.35; g.lineTo(x, y); } g.stroke(); } g.restore(); }
  if (u[0] === 'destello') { const lt = u[1], k = 0.5 * Math.max(0, 1 - Math.abs(lt - 0.55) / 0.9); const gr = g.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, H * 0.6); gr.addColorStop(0, `rgba(255,255,255,${k})`); gr.addColorStop(0.3, `rgba(190,225,255,${k * 0.7})`); gr.addColorStop(1, 'rgba(120,170,255,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); }
  if (u[0] === 'apagon') { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const lt = u[1], k = Math.max(0, 1 - lt / 0.5); [['#ff5a1e', 0.42], ['#4dff7a', 0.55], ['#59b8ff', 0.5]].forEach(([c, x], i) => { g.globalAlpha = k * (0.6 + 0.4 * Math.sin(lt * 30 + i)); g.fillStyle = c; g.beginPath(); g.ellipse(W * x, H * 0.56, 40 * k + 4, 160 * k + 10, 0, 0, 6.28); g.fill(); }); g.globalAlpha = 1; }
  if (u[0] === 'batalla') { const lt = u[1], k = rebote(lt * 4); g.save(); g.translate(W / 2, 760); g.scale(k, k); g.rotate(-0.06);
    g.fillStyle = 'rgba(10,10,20,0.85)'; g.fillRect(-560, -95, 1120, 190); g.fillStyle = '#ffcf33'; g.fillRect(-560, -95, 1120, 12); g.fillRect(-560, 83, 1120, 12);
    texto(g, 'BATALLA JBUDDY', 0, 4, 120, '#fff', 'Anton', 'center', '#000', 0.08); g.restore(); }
  if (u[0] === 'nada') { const lt = u[1], k = rebote(lt * 5); g.save(); g.translate(W / 2, 1360 - lt * 60); g.scale(k, k); texto(g, '0', 0, 0, 170, '#fff', 'Anton', 'center', '#000', 0.12); texto(g, 'NO LE HIZO NADA', 0, 120, 58, '#ffcf33', 'Anton', 'center', '#000', 0.14); g.restore(); }
  if (u[0] === 'stats') { const lt = u[1], q = u[2] === 'mateo', k = eout(lt / 0.18); const x = q ? 60 : W - 60 - 620, y = 1180;
    g.save(); g.globalAlpha = k; g.translate((1 - k) * (q ? -200 : 200), 0);
    g.fillStyle = 'rgba(8,10,22,0.82)'; redondo(g, x, y, 620, 470, 34); g.fill(); g.strokeStyle = q ? '#6fe39b' : '#ff4646'; g.lineWidth = 6; g.stroke();
    texto(g, q ? 'MATEO O. ALGO' : 'EL TRAIDOR', x + 40, y + 70, 70, '#fff', 'Anton', 'left');
    g.fillStyle = q ? '#6fe39b' : '#ff4646'; redondo(g, x + 430, y + 32, 160, 76, 20); g.fill(); texto(g, 'NV. ' + (q ? 2 : 59), x + 510, y + 72, 52, '#0b0d18', 'Anton');
    ['ATAQUE', 'DEFENSA', 'VELOCIDAD', 'ESPECIAL'].forEach((n, i) => { const yy = y + 160 + i * 76, v = q ? 0 : 15, ll = cl((lt - 0.08 - i * 0.04) / 0.2);
      texto(g, n, x + 40, yy, 40, '#c9cfe6', 'Anton', 'left'); g.fillStyle = 'rgba(255,255,255,0.12)'; redondo(g, x + 250, yy - 14, 270, 28, 14); g.fill();
      if (v) { g.fillStyle = '#ff4646'; redondo(g, x + 250, yy - 14, 270 * ll, 28, 14); g.fill(); } texto(g, String(Math.round(v * ll)), x + 570, yy, 46, v ? '#fff' : '#7a8099', 'Anton'); });
    g.restore(); }
}
window.listo = true;
