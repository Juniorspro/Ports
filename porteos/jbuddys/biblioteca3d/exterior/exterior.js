// biblioteca3d/exterior/exterior.js — afuera, de noche: autos estilo PS1 (sedán, hatchback, camioneta), pinos y árboles de
// hoja que se mueven con el viento, farolas de estacionamiento con luz de sodio, el estacionamiento con sus líneas y topes,
// y el cielo estrellado con la Vía Láctea y la luna. Todo propio y hecho con código.
import { hsh, azar } from '../comun.js';

// ---------- autos: la silueta de costado extruida (con biseles), vidrios oscuros, ruedas, faros y patente ----------
const PERFILES = {
  sedan: { L: 4.4, A: 1.75, pts: [[-2.2, 0.32], [-2.2, 0.72], [-1.55, 0.82], [-0.85, 1.36], [0.55, 1.38], [1.25, 0.86], [2.2, 0.78], [2.2, 0.32]], vid: [[-0.75, 0.86], [-0.62, 1.28], [0.5, 1.3], [1.05, 0.86]] },
  hatch: { L: 3.9, A: 1.7, pts: [[-1.95, 0.32], [-1.95, 1.0], [-1.6, 1.42], [0.3, 1.44], [1.1, 0.9], [1.95, 0.8], [1.95, 0.32]], vid: [[-1.5, 0.95], [-1.35, 1.34], [0.25, 1.36], [0.9, 0.92]] },
  camioneta: { L: 5.0, A: 1.9, pts: [[-2.5, 0.42], [-2.5, 1.05], [-0.2, 1.05], [-0.1, 1.78], [1.0, 1.8], [1.55, 1.12], [2.5, 1.02], [2.5, 0.42]], vid: [[0.0, 1.12], [0.05, 1.7], [0.95, 1.72], [1.4, 1.12]] },
};
export function auto(kit, { tipo = 'sedan', color = '#8a1c1c', semilla = 1, luces = false } = {}) {
  const { THREE } = kit, g = new THREE.Group(), P = PERFILES[tipo] || PERFILES.sedan;
  const sh = new THREE.Shape(P.pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: P.A - 0.2, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.06, bevelSegments: 1, curveSegments: 1 });
  geo.translate(0, 0, -(P.A - 0.2) / 2);
  // (la chapa: color con un poco de mugre y el brillo del barniz)
  const chapa = kit.std({ color, roughness: 0.32, metalness: 0.55 }); const c = new THREE.Mesh(geo, chapa); g.add(c);
  const vid = kit.std({ color: '#0b0f14', roughness: 0.08, metalness: 0.8 });
  const vs = new THREE.Shape(P.vid.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(vs), vid); m.position.z = s * (P.A / 2 + 0.005); if (s < 0) m.rotation.y = Math.PI, m.scale.x = -1; g.add(m); }
  // (parabrisas y luneta: planos inclinados)
  const vid2 = kit.std({ color: '#0b0f14', roughness: 0.08, metalness: 0.8, side: THREE.DoubleSide });
  const pb = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0), m = new THREE.Mesh(new THREE.PlaneGeometry(P.A - 0.22, l), vid2);
    const u = new THREE.Vector3(x1 - x0, y1 - y0, 0).normalize(), v = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3().crossVectors(v, u);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v, u, n)); m.position.set((x0 + x1) / 2 + n.x * 0.01, (y0 + y1) / 2 + n.y * 0.01, 0); g.add(m); return m; };
  const iv = P.vid; pb(iv[2][0] + 0.06, iv[2][1] + 0.02, iv[3][0] + 0.14, iv[3][1] + 0.0); pb(iv[0][0] - 0.12, iv[0][1], iv[1][0] - 0.04, iv[1][1] + 0.02);
  // (ruedas con llanta, faros y luces de atrás, paragolpes, patente)
  const goma = kit.std({ color: '#121212', roughness: 0.9 }), llanta = kit.std({ color: '#9aa0a6', metalness: 0.8, roughness: 0.35 });
  const rx = P.L / 2 - 0.75;
  for (const x of [-rx, rx]) for (const s of [-1, 1]) { const r = kit.cil(0.34, 0.34, 0.24, 10, goma, x, 0.34, s * (P.A / 2 - 0.08), g); r.rotation.x = Math.PI / 2; const l = kit.cil(0.2, 0.2, 0.25, 8, llanta, x, 0.34, s * (P.A / 2 - 0.07), g); l.rotation.x = Math.PI / 2; }
  const faro = luces ? kit.brilla({ color: '#fff6d8' }) : kit.std({ color: '#e8eef2', roughness: 0.1, metalness: 0.5, emissive: '#2a2a20' }), trasera = kit.std({ color: '#8b0d0d', roughness: 0.2, emissive: luces ? '#ff1a1a' : '#200000' });
  const xf = Math.max(...P.pts.map((p) => p[0])), xt = Math.min(...P.pts.map((p) => p[0])), yf = P.pts.find((p) => p[0] === xf && p[1] > 0.5)?.[1] ?? 0.8;
  for (const s of [-1, 1]) { kit.caja(0.06, 0.12, 0.32, faro, xf + 0.1, yf - 0.16, s * (P.A / 2 - 0.3), g); kit.caja(0.06, 0.12, 0.3, trasera, xt - 0.1, 0.78, s * (P.A / 2 - 0.3), g); }
  const negro = kit.std({ color: '#1b1c1e', roughness: 0.7 }); kit.caja(0.14, 0.18, P.A + 0.05, negro, xf + 0.08, 0.36, 0, g); kit.caja(0.14, 0.18, P.A + 0.05, negro, xt - 0.08, 0.36, 0, g);
  const pat = kit.tex(32, 10, (cx, w, h) => { cx.fillStyle = '#f2f2f2'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#1c2f80'; cx.fillRect(0, 0, w, 2); cx.fillStyle = '#111'; cx.font = 'bold 6px monospace'; cx.fillText(['AB 123 CD', 'JX 777 PS', 'KQ 404 ZZ'][semilla % 3], 1, 9); });
  kit.plano(0.36, 0.11, kit.lam({ map: pat }), xt - 0.16, 0.42, 0, -Math.PI / 2, g);
  // (sombra de contacto debajo)
  const somb = kit.tex(32, 32, (cx, w) => { const gr = cx.createRadialGradient(16, 16, 2, 16, 16, 16); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, w, w); });
  const s = kit.plano(P.L + 0.6, P.A + 0.6, kit.brilla({ map: somb, transparent: true, depthWrite: false }), 0, 0.012, 0, 0, g, -Math.PI / 2); s.renderOrder = 1;
  return g;
}

// ---------- el viento: los vértices de arriba se mecen (más cuanto más alto), cada árbol a su ritmo ----------
const VIENTO = `{ vec4 wp = modelMatrix * vec4(transformed, 1.0); float h = max(0.0, transformed.y) ; float f = h * h * 0.012;
  transformed.x += sin(uT * 1.7 + wp.x * 0.35 + wp.z * 0.2) * f + sin(uT * 4.3 + wp.z) * f * 0.25; transformed.z += cos(uT * 1.3 + wp.z * 0.3) * f * 0.6; }`;
// (pino: conos con borde serruchado —textura con alfa— y el tronco)
export function pino(kit, { alto = 9, semilla = 1 } = {}) {
  const { THREE } = kit, g = new THREE.Group(), r = azar(semilla);
  const hoja = kit.tex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); for (let i = 0; i < 180; i++) { const x = r() * w, y = r() * h; c.fillStyle = `rgb(${18 + r() * 20},${46 + r() * 40},${30 + r() * 22})`; c.fillRect(x, y, 3, 6); } c.globalCompositeOperation = 'destination-in'; c.beginPath(); for (let i = 0; i <= 16; i++) c.lineTo(i * w / 16, h - (i % 2 ? 6 : 0)); c.lineTo(w, 0); c.lineTo(0, 0); c.fill(); });
  const mh = kit.lam({ map: hoja, alphaTest: 0.5, side: THREE.DoubleSide }, VIENTO), mt = kit.lam({ color: '#3b2a1e' }, VIENTO);
  kit.cil(0.18, 0.28, alto * 0.4, 6, mt, 0, alto * 0.2, 0, g);
  const n = 4 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) { const k = i / n, rad = (1 - k) * alto * 0.24 + 0.4, hh = alto * 0.34; const co = new THREE.Mesh(new THREE.ConeGeometry(rad, hh, 7, 1, true), mh); co.position.y = alto * 0.25 + k * alto * 0.62 + hh / 2; co.rotation.y = r() * 3; g.add(co); }
  return g;
}
// (árbol de hoja: tronco con ramas y copas de icosaedros aplastados)
export function arbol(kit, { alto = 7, semilla = 1 } = {}) {
  const { THREE } = kit, g = new THREE.Group(), r = azar(semilla + 99);
  const mt = kit.lam({ color: '#4a3424' }, VIENTO), mc = kit.lam({ color: new THREE.Color().setHSL(0.27 + r() * 0.06, 0.45, 0.16 + r() * 0.06), flatShading: true }, VIENTO);
  kit.cil(0.16, 0.3, alto * 0.5, 6, mt, 0, alto * 0.25, 0, g);
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(alto * (0.16 + r() * 0.1), 0), mc); b.position.set((r() - 0.5) * alto * 0.35, alto * (0.55 + r() * 0.35), (r() - 0.5) * alto * 0.35); b.scale.y = 0.75; b.rotation.set(r() * 3, r() * 3, 0); g.add(b); }
  return g;
}

// ---------- farola de estacionamiento con la luz de sodio (naranja) ----------
export function farola(kit, { alto = 6.5, brazo = 1.2, luz = true } = {}) {
  const { THREE } = kit, g = new THREE.Group();
  const gris = kit.std({ color: '#5d6266', metalness: 0.7, roughness: 0.45 });
  kit.cil(0.07, 0.11, alto, 6, gris, 0, alto / 2, 0, g); kit.caja(brazo, 0.08, 0.08, gris, brazo / 2, alto - 0.05, 0, g);
  kit.caja(0.55, 0.12, 0.28, gris, brazo, alto - 0.12, 0, g); kit.caja(0.45, 0.03, 0.22, kit.brilla({ color: '#ffb257' }), brazo, alto - 0.19, 0, g);
  kit.cil(0.25, 0.3, 0.5, 8, kit.lam({ color: '#8d8a84' }), 0, 0.25, 0, g);
  if (luz) { const p = new THREE.PointLight('#ff9d3b', 26, 18, 1.4); p.position.set(brazo, alto - 0.4, 0); g.add(p); g.userData.luz = p; }
  // (el halo: un plano que siempre mira a la cámara)
  const halo = kit.tex(64, 64, (c, w) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,190,110,0.9)'); gr.addColorStop(0.25, 'rgba(255,150,60,0.35)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(2.6, 2.6, 1); s.position.set(brazo, alto - 0.25, 0); g.add(s);
  return g;
}

// ---------- el estacionamiento: asfalto con manchas, líneas blancas, topes de cemento, el cordón ----------
export function estacionamiento(kit, { ancho = 30, largo = 22, filas = 2, cajon = 2.6, foto = null } = {}) {
  const { THREE } = kit, g = new THREE.Group();
  const asf = kit.tex(128, 128, (c, w) => { c.fillStyle = '#2b2c2e'; c.fillRect(0, 0, w, w); for (let i = 0; i < 2500; i++) { const v = 30 + hsh(i, 1) * 40; c.fillStyle = `rgb(${v},${v},${v + 2})`; c.fillRect(hsh(i, 2) * w, hsh(i, 3) * w, 1, 1); }
    kit.mugre(c, w, w, 8, 'rgba(10,10,12,0.5)', 5); c.strokeStyle = 'rgba(15,15,15,0.7)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(hsh(i, 9) * w, 0); c.bezierCurveTo(hsh(i, 4) * w, w * 0.3, hsh(i, 7) * w, w * 0.6, hsh(i, 8) * w, w); } c.stroke(); }, [ancho / 6, largo / 6]);
  let mapa = asf; if (foto) { mapa = foto.clone(); mapa.colorSpace = THREE.SRGBColorSpace; mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping; mapa.repeat.set(ancho / 3, largo / 3); mapa.needsUpdate = true; }
  const suelo = kit.plano(ancho, largo, kit.std({ map: mapa, roughness: 0.72, metalness: 0.05 }), 0, 0, largo / 2, 0, g, -Math.PI / 2); suelo.receiveShadow = true;
  const blanco = kit.lam({ color: '#d9d6cc' }), tope = kit.lam({ color: '#a19d93' });
  for (let f = 0; f < filas; f++) {
    const z0 = 3 + f * 9;
    for (let x = -ancho / 2 + 2; x <= ancho / 2 - 2; x += cajon) { kit.plano(0.1, 5, blanco, x, 0.006, z0 + 2.5, 0, g, -Math.PI / 2); }
    for (let x = -ancho / 2 + 2 + cajon / 2; x < ancho / 2 - 2; x += cajon) kit.caja(1.5, 0.12, 0.18, tope, x, 0.06, z0 + (f % 2 ? 4.7 : 0.35), g);
  }
  return g;
}

// ---------- el cielo de noche: degradé, estrellas que titilan, la Vía Láctea y la luna ----------
export function cieloNoche(kit, { radio = 600 } = {}) {
  const { THREE } = kit;
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: kit.U.t },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){
        float y = max(vD.y, 0.0);
        vec3 c = mix(vec3(0.05, 0.06, 0.1), vec3(0.008, 0.01, 0.03), pow(y, 0.5));
        c += vec3(0.07, 0.05, 0.03) * pow(1.0 - y, 8.0); // (el resplandor de la ciudad en el horizonte)
        // (la Vía Láctea: una franja de polvo)
        vec3 eje = normalize(vec3(0.5, 0.3, -0.8)); float b = abs(dot(vD, eje)); float via = exp(-b * b * 28.0);
        float n = h(floor(vD * 90.0)) * 0.5 + h(floor(vD * 40.0)) * 0.5; c += vec3(0.11, 0.1, 0.13) * via * (0.4 + n * 0.8);
        // (estrellas en tres tamaños, titilando)
        for (int k = 0; k < 3; k++) { float s = 180.0 + float(k) * 170.0; vec3 q = vD * s; vec3 id = floor(q); float r = h(id + float(k));
          if (r > 0.985 - via * 0.01) { vec3 f = fract(q) - 0.5; float d = length(f); float tw = 0.65 + 0.35 * sin(uT * (2.0 + r * 5.0) + r * 40.0);
            c += vec3(0.85, 0.9, 1.0) * smoothstep(0.32, 0.0, d) * tw * (1.2 - float(k) * 0.3) * smoothstep(-0.02, 0.15, vD.y); } }
        // (la luna con su halo)
        vec3 lu = normalize(vec3(-0.45, 0.42, 0.78)); float dl = dot(vD, lu);
        c += vec3(0.95, 0.93, 0.85) * smoothstep(0.99955, 0.99975, dl) + vec3(0.25, 0.27, 0.35) * pow(max(dl, 0.0), 300.0) * 0.6;
        gl_FragColor = vec4(c, 1.0); }` });
  return new THREE.Mesh(new THREE.SphereGeometry(radio, 32, 16), m);
}

// ---------- bosque: árboles al azar en un anillo (sin pisar el estacionamiento) ----------
export function bosque(kit, { n = 70, z0 = 20, z1 = 70, x = 40, semilla = 5, evitar = null } = {}) {
  const { THREE } = kit, g = new THREE.Group(), r = azar(semilla);
  for (let i = 0; i < n; i++) {
    const px = (r() - 0.5) * 2 * x, pz = z0 + r() * (z1 - z0); if (evitar && evitar(px, pz)) continue;
    const a = r() < 0.7 ? pino(kit, { alto: 7 + r() * 8, semilla: i + semilla }) : arbol(kit, { alto: 6 + r() * 5, semilla: i + semilla });
    a.position.set(px, 0, pz); a.rotation.y = r() * 6; g.add(a);
  }
  return g;
}

// ---------- de foto (biblioteca3d/texturas): árboles, arbustos y autos como láminas que miran a la cámara (giran sólo en
// vertical: userData.cartel = true → la escena las apunta), y el cielo de foto en un cilindro alrededor ----------
export function lamina(kit, foto, { alto = 8, color = '#ffffff', luz = false } = {}) {
  const { THREE } = kit, t = foto.clone(); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const asp = (foto.image && foto.image.width / foto.image.height) || 0.7, g = new THREE.Group();
  const mat = luz ? kit.lam({ map: t, color, alphaTest: 0.45, side: THREE.DoubleSide }) : kit.brilla({ map: t, color, alphaTest: 0.45, side: THREE.DoubleSide });
  const m = kit.plano(alto * asp, alto, mat, 0, alto / 2 - 0.05, 0, 0, g); g.userData.cartel = true; g.userData.lamina = m;
  return g;
}
export function cieloFoto(kit, foto, { radio = 420, alto = 230, vueltas = 4, y0 = -12 } = {}) {
  const { THREE } = kit, t = foto.clone(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(vueltas, 1); t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, alto, 48, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.position.y = y0 + alto / 2; m.renderOrder = -2; return m;
}
