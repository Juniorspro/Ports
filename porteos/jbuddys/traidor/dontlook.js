// «Don't Look» (9:16, al estilo de los videos de Vick Vaciló): Juni —en versión realista: sprites cuadro por cuadro hechos
// con Rezona, degradados a PS1— entra a un minimercado de noche, agarra unas papas que se llaman «Don't Look», el que
// atiende es una silueta que vibra con un «?» en la cara y un aura de humo negro; paga, la silueta agarra las papas, negro
// con ruido y se abre un ojo; sale feliz por las puertas empañadas, las papas ahora dicen «Don't look back», y en el
// estacionamiento-bosque aparece con la espalda abierta, tentáculos negros y sangre negra, cae y atraviesa el piso.
// El entorno es 3D (biblioteca3d: minimercado, autos, árboles, cielo) con el filtro PS1. Todo determinista: cuadro(t).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearKit, hsh } from '../biblioteca3d/comun.js';
import { minimercado, MM } from '../biblioteca3d/tienda/minimercado.js';
import { farola, estacionamiento, cieloNoche, lamina, cieloFoto } from '../biblioteca3d/exterior/exterior.js';

const DUR = 36.3;
window.INFO = { titulo: "Don't Look", dur: DUR, cancionDesde: 0, cancionHasta: 0, sfx: 'sfx_dontlook.mp3', aviso: 'Ya trae todos los sonidos: no hace falta elegir canción' };
const W = 1080, H = 1920, q = new URLSearchParams(location.search), K = parseFloat(q.get('k') || '1');
const V3 = THREE.Vector3;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const suave = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, eout = (t) => 1 - Math.pow(1 - cl(t), 3), eio = (t) => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// ---------- render: la escena a una textura chica, el retoque (color, 15 bits, desenfoque) y la capa 2D ----------
const ren = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
ren.setPixelRatio(1); ren.setSize(Math.round(W * K), Math.round(H * K), false);
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 0.88; ren.outputColorSpace = THREE.LinearSRGBColorSpace;
const RW = Math.round(432 * Math.min(1, K)), RH = Math.round(768 * Math.min(1, K));
const rt = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, W / H, 0.03, 900); esc.add(cam);
const post = new THREE.ShaderMaterial({
  uniforms: { tex: { value: rt.texture }, res: { value: new THREE.Vector2(RW, RH) }, expo: { value: 1 }, negro: { value: 0 }, flash: { value: 0 }, quemado: { value: 0 }, umbral: { value: 0.45 }, borroso: { value: 0 }, uT: { value: 0 }, verde: { value: 0 }, sat: { value: 0.9 } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tex; uniform vec2 res; uniform float expo, negro, flash, quemado, umbral, borroso, uT, verde, sat; varying vec2 vU;
  vec3 srgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec3 muestra(vec2 u){ return texture2D(tex, u).rgb; }
  void main(){
    vec2 u = vU;
    // (cámara mala: el desenfoque —un disco de 12 muestras— y un temblor de renglones)
    if (borroso > 0.0) u.x += (h(vec2(floor(u.y * 90.0), floor(uT * 15.0))) - 0.5) * 0.004 * borroso;
    vec3 c = muestra(u);
    if (borroso > 0.0) { vec3 s = c; float r = borroso * 3.2; for (int i = 0; i < 12; i++) { float a = float(i) * 2.399; float d = sqrt(float(i) / 12.0 + 0.04) * r; s += muestra(u + vec2(cos(a), sin(a)) * d / res); } c = s / 13.0; }
    // (el brillo de los tubos y las farolas: lo que pasa de 1 se derrama un poco alrededor)
    vec3 b = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; b += max(muestra(u + vec2(cos(a), sin(a)) * 3.5 / res) - 0.85, 0.0); } c += b * 0.09;
    c = srgb(c * expo);
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    // (el color de un celular barato de noche: lavado, verdoso en las sombras, contraste suave)
    c = mix(vec3(l), c, sat); c += vec3(-0.01, 0.012, 0.0) * (1.0 - l) * (1.0 + verde * 2.0); c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
    if (quemado > 0.0) { float px = fwidth(l) * 0.75 + 0.003; c = mix(c, vec3(smoothstep(umbral - px, umbral + px, l)), quemado); }
    c = floor(c * 31.0 + 0.5 + (h(gl_FragCoord.xy) - 0.5) * 0.6) / 31.0; // (15 bits con un poco de trama)
    c = mix(c, vec3(1.0), flash); c *= 1.0 - negro;
    gl_FragColor = vec4(c, 1.0);
  }` });
const postEsc = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postEsc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
window.__ren = ren; ren.domElement.addEventListener('webglcontextlost', () => console.error('[jx] contexto WebGL perdido'));
const out = document.createElement('canvas'); out.width = W; out.height = H; document.body.appendChild(out);
const gO = out.getContext('2d', { willReadFrequently: true }); // (lienzo por CPU: el acelerado se queda sin memoria con los clips grandes y se pierde)

// ---------- el mundo: el minimercado y, afuera, el estacionamiento-bosque de noche ----------
const kit = crearKit({ ps1: true, grilla: [108, 192] });
const pm = new THREE.PMREMGenerator(ren); esc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; esc.environmentIntensity = 0.22;
// (las fotos de la biblioteca: piso, techo, paredes, estanterías llenas, heladera, la pared de atrás de la caja, la vidriera, asfalto, vereda,
// árboles, arbustos, autos y el cielo con la Vía Láctea)
const TL = new THREE.TextureLoader(), BT = '../biblioteca3d/texturas/';
const cargar = (p) => TL.loadAsync(BT + p).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 4; return t; });
const [fPiso, fTecho, fPared, fVereda, fAsf, fSnacks, fBebidas, fAlmacen, fLimpieza, fHel, fAtras, fVid, fCielo, fPino1, fPino2, fArb1, fArb2, fArbus, fAuto1, fAuto2, fAuto3] = await Promise.all([
  'interior/piso_baldosas.jpg', 'interior/techo_placas.jpg', 'interior/pared_crema.jpg', 'exterior/vereda.jpg', 'exterior/asfalto.jpg', 'tienda/estante_snacks.jpg', 'tienda/estante_bebidas.jpg',
  'tienda/estante_almacen.jpg', 'tienda/estante_limpieza.jpg', 'tienda/heladera_bebidas.jpg', 'tienda/pared_mostrador.jpg', 'tienda/vidriera_golosinas.jpg', 'cielos/noche_via_lactea.jpg',
  'vegetacion/pino1.png', 'vegetacion/pino2.png', 'vegetacion/arbol1.png', 'vegetacion/arbol2.png', 'vegetacion/arbustos.png', 'vehiculos/sedan_atras.png', 'vehiculos/hatch_atras.png', 'vehiculos/camioneta_atras.png'].map(cargar));
const MERC = minimercado(kit, { nombre: 'MINIMERCADO', sub: '24 HS', fotos: { piso: fPiso, techo: fTecho, pared: fPared, vereda: fVereda, snacks: fSnacks, bebidas: fBebidas, almacen: fAlmacen, limpieza: fLimpieza, heladera: fHel, atras: fAtras, vidriera: fVid } }); esc.add(MERC.grupo);
const AFUERA = new THREE.Group(); esc.add(AFUERA);
const cielo = cieloNoche(kit); AFUERA.add(cielo);
AFUERA.add(cieloFoto(kit, fCielo));
const est = estacionamiento(kit, { ancho: 34, largo: 24, filas: 2, foto: fAsf }); est.position.z = 3.2; AFUERA.add(est);
// (el suelo más allá: pasto oscuro y tierra hasta el bosque)
const pasto = kit.tex(64, 64, (c, w) => { c.fillStyle = '#18200f'; c.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { c.fillStyle = `rgb(${20 + hsh(i, 1) * 25},${32 + hsh(i, 2) * 30},${14 + hsh(i, 3) * 12})`; c.fillRect(hsh(i, 4) * w, hsh(i, 5) * w, 1, 2); } }, [60, 60]);
kit.plano(240, 240, kit.lam({ map: pasto }), 0, -0.02, 40, 0, AFUERA, -Math.PI / 2);
// (autos de foto, estacionados; cada uno con su sombra de contacto)
const CARTELES = [];
const texSomb = kit.tex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.6, 'rgba(0,0,0,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }); texSomb.magFilter = THREE.LinearFilter;
const sombraPlano = (w, d, x, z, op = 0.8) => { const m = kit.plano(w, d, new THREE.MeshBasicMaterial({ map: texSomb, transparent: true, depthWrite: false, opacity: op }), x, 0.013, z, 0, AFUERA, -Math.PI / 2); m.renderOrder = 1; return m; };
[[fAuto1, -8.8, 5.6, 1.55], [fAuto2, -3.6, 5.8, 1.5], [fAuto3, 6.8, 5.9, 1.85], [fAuto1, 10.4, 5.5, 1.55], [fAuto2, -6.6, 14.6, 1.5], [fAuto3, 3.2, 14.8, 1.85], [fAuto1, 12.6, 14.4, 1.55]].forEach(([f, x, z, h]) => {
  const a = lamina(kit, f, { alto: h, color: '#b9b4ae' }); a.position.set(x, 0, z); AFUERA.add(a); CARTELES.push(a); sombraPlano(4.6, 2.4, x, z); });
const FAROLAS = [[-12, 10], [-4.8, 10.4], [9, 10.2]].map(([x, z]) => { const f = farola(kit, { alto: 6.5 }); f.position.set(x, 0, z); f.rotation.y = Math.PI / 2; AFUERA.add(f); return f; });
// (el bosque: árboles de foto alrededor —más tupido lejos— y unos metidos entre los autos; arbustos al borde de la vereda)
{ const ARB = [fPino1, fPino2, fArb1, fArb2]; let sem = 7; const r = () => { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; };
  for (let i = 0; i < 150; i++) { const a = r() * Math.PI * 2, d = 26 + r() * 55, x = Math.sin(a) * d * 1.3, z = 12 + Math.cos(a) * d; if (z < 4) continue;
    const t = lamina(kit, ARB[Math.floor(r() * 4)], { alto: 9 + r() * 9, color: '#6f7a70' }); t.position.set(x, 0, z); AFUERA.add(t); CARTELES.push(t); }
  [[-14.5, 6.6, 10], [3.8, 6.4, 8.5], [-1.4, 12.9, 11], [7.6, 13.2, 9], [16.2, 6.2, 12], [-11, 13.6, 10], [-18, 9, 13], [19, 12, 12]].forEach(([x, z, h], i) => {
    const t = lamina(kit, ARB[i % 4], { alto: h, color: '#8c958b' }); t.position.set(x, 0, z); AFUERA.add(t); CARTELES.push(t); sombraPlano(3.5, 3.5, x, z, 0.6); });
  for (let x = -6.5; x <= 6.5; x += 2.6) if (Math.abs(x) > 1.8) { const b = lamina(kit, fArbus, { alto: 1.1, color: '#8a9288' }); b.position.set(x, 0.12, 3.05); AFUERA.add(b); CARTELES.push(b); } }
const clave = new THREE.SpotLight('#f2fff2', 18, 14, 0.75, 0.7, 1.4); clave.castShadow = true; clave.shadow.mapSize.set(1024, 1024); clave.shadow.bias = -0.0008; clave.shadow.normalBias = 0.02; clave.shadow.radius = 3; esc.add(clave, clave.target);
function foco(x, y, z, tx, tz, int = 18, col = '#f2fff2') { clave.visible = true; clave.position.set(x, y, z); clave.target.position.set(tx, 0, tz); clave.target.updateMatrixWorld(); clave.intensity = int; clave.color.set(col); }
const luna = new THREE.DirectionalLight('#8ea2d8', 0.55); luna.position.set(-30, 40, 50); AFUERA.add(luna);
const hemiAf = new THREE.HemisphereLight('#2a3550', '#0d0d0a', 0.5); AFUERA.add(hemiAf);
const luzPuerta = new THREE.PointLight('#e8fff2', 6, 9, 1.6); luzPuerta.position.set(0, 2.4, 2.6); AFUERA.add(luzPuerta);
esc.fog = new THREE.FogExp2('#0a0d12', 0.0);

// ---------- los sprites (atlas por acción: 8 cuadros, alineados por los pies y el torso) ----------
// (los clips filmados sobre croma —video de Rezona, recortados cuadro por cuadro, 15 por segundo—: dl/video.json)
const META = await (await fetch('dl/video.json')).json();
const TEXS = {};
await Promise.all(Object.keys(META).map(async (k) => { const t = await new THREE.TextureLoader().loadAsync('dl/' + META[k].archivo); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; TEXS[k] = t; }));
const IMGS = {}; for (const k of Object.keys(META)) IMGS[k] = TEXS[k].image;
const spMat = new THREE.ShaderMaterial({ transparent: true,
  uniforms: { map: { value: null }, off: { value: new THREE.Vector2() }, rep: { value: new THREE.Vector2(1, 1) }, uT: kit.U.t, uPS1: kit.U.ps1, modo: { value: 0 }, glitch: { value: 0 }, herida: { value: 0 }, blur: { value: 0 }, ejeU: { value: 0.5 }, tinte: { value: new THREE.Color(1, 1, 1) }, texel: { value: new THREE.Vector2() } },
  vertexShader: `uniform float uPS1; varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    if (uPS1 > 0.5) { vec2 gr = vec2(108.0, 192.0); gl_Position.xy = floor(gl_Position.xy / gl_Position.w * gr + 0.5) / gr * gl_Position.w; } }`,
  fragmentShader: `uniform sampler2D map; uniform vec2 off, rep, texel; uniform float uT, modo, glitch, herida, blur, ejeU; uniform vec3 tinte; varying vec2 vU;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec4 tx(vec2 u){ return texture2D(map, off + clamp(u, 0.003, 0.997) * rep); }
    void main(){
      vec2 u = vU;
      // (glitch: renglones que se corren, bloques que faltan)
      if (glitch > 0.0) { float f = floor(u.y * 46.0), k = floor(uT * 14.0); if (h(vec2(f, k)) > 1.0 - glitch * 0.4) u.x += (h(vec2(f, k + 3.0)) - 0.5) * 0.3 * glitch;
        if (h(vec2(floor(u.y * 14.0), k + 7.0)) > 1.0 - glitch * 0.08) u.y += 0.04 * glitch; }
      vec4 c = tx(u);
      if (blur > 0.0) { vec4 s = c; for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; s += tx(u + vec2(cos(a), sin(a)) * blur * vec2(0.035, 0.02)); } c = s / 9.0; if (c.a < 0.3) discard; }
      else if (c.a < 0.06) discard;
      vec3 col = c.rgb * tinte;
      if (modo > 0.5) {
        // (la silueta: negra, con un ruido violeta apenas, que hierve; a veces le faltan renglones)
        float n = h(floor(u * vec2(40.0, 90.0)) + floor(uT * 12.0)); col = vec3(0.003, 0.002, 0.004) + vec3(0.012, 0.0, 0.02) * n * n;
        if (h(vec2(floor(u.y * 70.0), floor(uT * 18.0))) > 0.95 - glitch * 0.06) discard;
      }
      if (herida > 0.0) {
        // (la espalda abierta del cuello a las piernas: el tajo con el adentro negro-rojo brilloso y la sangre negra chorreando)
        float x = u.x - ejeU - 0.006 * sin(u.y * 30.0), yTop = 0.81, yBot = mix(0.8, 0.42, clamp(herida * 1.3, 0.0, 1.0));
        float env = smoothstep(yBot - 0.01, yBot + 0.06, u.y) * smoothstep(yTop + 0.01, yTop - 0.05, u.y);
        float an = (0.03 + 0.018 * sin(u.y * 47.0 + 1.3) + 0.012 * h(vec2(floor(u.y * 70.0), 3.0))) * env * clamp(herida * 1.6, 0.0, 1.0) + 0.002;
        float d = abs(x);
        if (u.y > yBot - 0.01 && u.y < yTop + 0.01) {
          if (d < an) { float k = d / an; float bri = pow(h(floor(u * vec2(90.0, 160.0)) + floor(uT * 6.0)), 18.0);
            col = mix(vec3(0.05, 0.0, 0.0), vec3(0.32, 0.03, 0.04), k * k) + vec3(0.5, 0.25, 0.25) * bri * (1.0 - k); }
          else if (d < an * 1.7) col *= mix(vec3(0.18, 0.02, 0.02), vec3(1.0), (d - an) / (an * 0.7));
        }
        // (chorreados: hilos negros que bajan del tajo, cada uno con su largo y su gota)
        float hilo = floor((x + 0.15) * 160.0); float r = h(vec2(hilo, 11.0));
        float largo = (0.08 + r * 0.32) * clamp(herida * 1.4 - 0.25, 0.0, 1.0);
        if (r > 0.45 && abs(x) < 0.07 && u.y < yBot + 0.15 && u.y > yBot + 0.15 - largo) col = mix(col, vec3(0.01, 0.0, 0.0), 0.94);
      }
      gl_FragColor = vec4(col, modo > 0.5 ? 1.0 : c.a);
    }` });
// (un actor: una lámina con su propio material —copia del de arriba— que se para con los pies en el piso y mira a la cámara)
function actor() {
  const m = spMat.clone(); m.uniforms.uT = kit.U.t; m.uniforms.uPS1 = kit.U.ps1;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); mesh.frustumCulled = false; esc.add(mesh);
  // (la que proyecta la sombra: misma lámina, no se dibuja, mira a la luz; su profundidad lee el mismo cuadro del atlas)
  const caster = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); caster.castShadow = true; caster.frustumCulled = false; esc.add(caster);
  caster.customDepthMaterial = new THREE.ShaderMaterial({ uniforms: { map: m.uniforms.map, off: m.uniforms.off, rep: m.uniforms.rep },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: '#include <packing>\nuniform sampler2D map; uniform vec2 off, rep; varying vec2 vU; void main(){ if (texture2D(map, off + clamp(vU, 0.003, 0.997) * rep).a < 0.5) discard; gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' });
  const pie = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texSomb, transparent: true, depthWrite: false, opacity: 0.6 })); pie.rotation.x = -Math.PI / 2; pie.renderOrder = 1; esc.add(pie);
  const a = { mesh, m, caster, pie, accion: null, cuadro: 0,
    // (acción + número de cuadro; x/z del piso; y (para hundirse); escala)
    poner(accion, cuadro, x, y, z, esc = 1) {
      const M = META[accion], [cw, ch] = M.celda, mpx = M.mpx || 0.006; a.accion = accion; mesh.visible = true;
      // (al cambiar de clip, el anterior sale de la memoria de la placa: son atlas grandes y no entran todos juntos)
      if (m.uniforms.map.value !== TEXS[accion]) { const viejo = m.uniforms.map.value; m.uniforms.map.value = TEXS[accion]; if (viejo && viejo !== TEXS[accion]) viejo.dispose(); }
      const n = ((cuadro % M.n) + M.n) % M.n, col = n % M.cols, fil = Math.floor(n / M.cols); a.cuadroActual = n;
      m.uniforms.rep.value.set(1 / M.cols, 1 / M.filas); m.uniforms.off.value.set(col / M.cols, 1 - (fil + 1) / M.filas); m.uniforms.ejeU.value = M.eje / cw;
      const w = cw * mpx * esc, h = ch * mpx * esc; mesh.scale.set(w, h, 1);
      // (el pivote: los pies y el eje del torso)
      a.base = new V3(x, y + (M.alto_m && M.alto_m < 1.5 ? 0.86 : 0), z); a.w = w; a.h = h; a.dx = (0.5 - M.eje / cw) * w; a.medio = M.alto_m && M.alto_m < 1.5;
    },
    apuntar(luz) { caster.visible = false; pie.visible = false; if (!mesh.visible) return; const yaw = Math.atan2(cam.position.x - a.base.x, cam.position.z - a.base.z); mesh.rotation.set(0, yaw, 0);
      const der = new V3(Math.cos(yaw), 0, -Math.sin(yaw)); mesh.position.copy(a.base).addScaledVector(der, a.dx); mesh.position.y = a.base.y + a.h / 2 - 0.004;
      if (a.medio || a.base.y < -0.05) return;
      pie.visible = true; pie.position.set(a.base.x, 0.012 + Math.max(0, a.base.y), a.base.z); pie.scale.set(0.75, 0.45, 1);
      if (luz && luz.visible) { const ly = Math.atan2(luz.position.x - a.base.x, luz.position.z - a.base.z); caster.visible = true; caster.scale.copy(mesh.scale); caster.rotation.set(0, ly, 0);
        const d2 = new V3(Math.cos(ly), 0, -Math.sin(ly)); caster.position.copy(a.base).addScaledVector(d2, a.dx); caster.position.y = a.base.y + a.h / 2 - 0.004; } },
  };
  return a;
}
const yo = actor(), cajero = actor();
// (las manos de cerca —la bolsa, el POV—: una lámina pegada a la cámara, delante de todo; va por la placa, no por el lienzo 2D)
const matPant = spMat.clone(); matPant.uniforms.uT = kit.U.t; matPant.uniforms.uPS1 = { value: 0 }; matPant.depthTest = false; matPant.depthWrite = false;
const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matPant); pantalla.renderOrder = 999; pantalla.frustumCulled = false; cam.add(pantalla);
// (x, y, ancho en píxeles de la salida de 1080×1920, como un drawImage centrado)
function enPantallaCuadro(accion, n, x, y, ancho) {
  const M = META[accion], [cw, ch] = M.celda; n = Math.max(0, Math.min(M.n - 1, n));
  if (matPant.uniforms.map.value !== TEXS[accion]) { const v = matPant.uniforms.map.value; matPant.uniforms.map.value = TEXS[accion]; if (v) v.dispose(); }
  matPant.uniforms.rep.value.set(1 / M.cols, 1 / M.filas); matPant.uniforms.off.value.set((n % M.cols) / M.cols, 1 - (Math.floor(n / M.cols) + 1) / M.filas);
  const d = 0.5, altoVis = 2 * d * Math.tan(cam.fov * Math.PI / 360), k = altoVis / H, alto = ancho * ch / cw;
  pantalla.scale.set(ancho * k, alto * k, 1); pantalla.position.set((x - W / 2) * k, -(y - H / 2) * k, -d); pantalla.visible = true;
}
// (cuadro según el tiempo: fps y si vuelve a empezar o se queda en el último)
const vaiven = (t, n, fps = 15) => { const f = Math.floor(t * fps) % (2 * n - 2); return f < n ? f : 2 * n - 2 - f; };
const cuadroDe = (t, fps, n, loop = true) => { const f = Math.floor(Math.max(0, t) * fps); return loop ? f % n : Math.min(n - 1, f); };

// ---------- el «?» en la cara de la silueta ----------
const texQ = kit.tex(64, 64, (c, w) => { c.clearRect(0, 0, w, w); c.font = 'bold 56px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(255,0,60,0.6)'; c.fillText('?', w / 2 - 3, w / 2 + 2); c.fillStyle = 'rgba(0,255,220,0.5)'; c.fillText('?', w / 2 + 3, w / 2); c.fillStyle = '#f4f4f4'; c.fillText('?', w / 2, w / 2 + 1); });
const pregunta = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), kit.brilla({ map: texQ, transparent: true, alphaTest: 0.3, depthTest: true })); esc.add(pregunta);
// ---------- el aura de humo negro alrededor de la silueta (partículas: suben, giran, se abren) ----------
const texHumo = kit.tex(64, 64, (c, w) => { for (let i = 0; i < 26; i++) { const x = 16 + hsh(i, 1) * 32, y = 16 + hsh(i, 2) * 32, r = 6 + hsh(i, 3) * 16; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } });
texHumo.magFilter = THREE.LinearFilter;
const texJiron = kit.tex(64, 128, (c, w, h) => { for (let i = 0; i < 40; i++) { const x = 32 + (hsh(i, 1) - 0.5) * 30, y = 10 + hsh(i, 2) * 108, r = 4 + hsh(i, 3) * 10; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.3, '#000'); v.addColorStop(0.8, '#000'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h); }); texJiron.magFilter = THREE.LinearFilter;
const HUMO = []; for (let i = 0; i < 90; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texJiron, color: '#000000', transparent: true, depthWrite: false, opacity: 0 })); s.material.rotation = hsh(i, 9) * 6; esc.add(s); HUMO.push(s); }
function aura(centro, k, t) {
  HUMO.forEach((s, i) => {
    const r0 = hsh(i, 1), fase = (t * (0.18 + r0 * 0.12) + hsh(i, 2)) % 1, a = hsh(i, 3) * 6.28 + t * (0.4 + r0 * 0.6) * (i % 2 ? 1 : -1);
    const rad = 0.3 + fase * 0.45 + hsh(i, 4) * 0.15; s.position.set(centro.x + Math.cos(a) * rad, centro.y + 0.5 + fase * 1.7 + hsh(i, 5) * 0.3, centro.z - 0.15 + Math.sin(a) * rad * 0.5);
    const sc = 0.22 + fase * 0.5 + hsh(i, 6) * 0.2; s.scale.set(sc, sc * 2.2, 1); s.material.rotation = Math.sin(t * 0.7 + i) * 0.6 + a * 0.2; s.material.opacity = Math.sin(fase * Math.PI) * 0.55 * k * (i < 90 * cl(k * 1.4) ? 1 : 0); s.visible = s.material.opacity > 0.005;
  });
}
const sinAura = () => HUMO.forEach((s) => { s.visible = false; });
// ---------- el vapor que sale cuando se abren las puertas ----------
const VAPOR = []; for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHumo, color: '#dfe8ea', transparent: true, depthWrite: false, opacity: 0 })); esc.add(s); VAPOR.push(s); }
function vapor(k, t) { VAPOR.forEach((s, i) => { const f = cl(k - hsh(i, 1) * 0.3); s.visible = f > 0 && f < 1; if (!s.visible) return; s.position.set((hsh(i, 2) - 0.5) * 2.2 * (0.5 + f), 0.4 + hsh(i, 3) * 2.0 + f * 0.6, 1.9 + f * (1.2 + hsh(i, 4) * 1.5)); const sc = 0.8 + f * 1.6; s.scale.set(sc, sc, 1); s.material.opacity = Math.sin(f * Math.PI) * 0.13; }); }

// ---------- la bolsa sola (sobre el mostrador) ----------
const texBolsa = await new THREE.TextureLoader().loadAsync('dl/bolsa.png'); texBolsa.colorSpace = THREE.SRGBColorSpace; texBolsa.magFilter = THREE.NearestFilter;
const bolsa = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27), kit.brilla({ map: texBolsa, alphaTest: 0.5, transparent: false })); esc.add(bolsa);

// ---------- los tentáculos negros (tubos afinados que se retuercen) y las gotas de sangre negra ----------
const matTent = kit.std({ color: '#050405', roughness: 0.22, metalness: 0.15, emissive: '#120203' });
const TENT = []; const NS = 16, NR = 7;
for (let i = 0; i < 8; i++) {
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * NR * 3), 3));
  const idx = []; for (let s = 0; s < NS - 1; s++) for (let r = 0; r < NR; r++) { const a = s * NR + r, b = s * NR + (r + 1) % NR, c = (s + 1) * NR + r, d = (s + 1) * NR + (r + 1) % NR; idx.push(a, c, b, b, c, d); }
  geo.setIndex(idx); const m = new THREE.Mesh(geo, matTent); m.frustumCulled = false; esc.add(m); TENT.push(m);
}
const _p = new V3(), _t = new V3(), _n = new V3(), _b = new V3(), _u = new V3(0, 1, 0);
function tentaculos(raiz, atras, der, k, t) {
  TENT.forEach((m, i) => {
    m.visible = k > 0.01; if (!m.visible) return;
    const pos = m.geometry.attributes.position, y0 = 0.62 + (i / 7) * 0.6, lado = i % 2 ? 1 : -1, largo = (0.45 + hsh(i, 2) * 0.55) * k, r0 = 0.045 + hsh(i, 3) * 0.03;
    const pts = [];
    for (let s = 0; s < NS; s++) { const f = s / (NS - 1), ond = Math.sin(t * (3 + hsh(i, 4) * 3) - f * 6 + i) * 0.22 * f, ond2 = Math.cos(t * (2.2 + hsh(i, 5) * 2) - f * 5 + i * 2) * 0.18 * f;
      pts.push(raiz.clone().add(new V3(0, y0, 0)).addScaledVector(atras, f * largo * 0.8).addScaledVector(der, lado * f * largo * (0.4 + hsh(i, 6) * 0.5) + ond).add(new V3(0, f * largo * (hsh(i, 7) - 0.3) + ond2, 0))); }
    for (let s = 0; s < NS; s++) {
      const p = pts[s]; _t.copy(pts[Math.min(NS - 1, s + 1)]).sub(pts[Math.max(0, s - 1)]).normalize(); _n.crossVectors(_t, _u).normalize(); if (_n.lengthSq() < 0.01) _n.set(1, 0, 0); _b.crossVectors(_t, _n);
      const rad = r0 * Math.pow(1 - s / (NS - 1), 0.8) + 0.004;
      for (let r = 0; r < NR; r++) { const a = r / NR * 6.283; _p.copy(p).addScaledVector(_n, Math.cos(a) * rad).addScaledVector(_b, Math.sin(a) * rad); pos.setXYZ(s * NR + r, _p.x, _p.y, _p.z); }
    }
    pos.needsUpdate = true; m.geometry.computeVertexNormals();
  });
}
const sinTent = () => TENT.forEach((m) => { m.visible = false; });
const GOTAS = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(160 * 3), 3)), new THREE.PointsMaterial({ color: '#020000', size: 0.035, sizeAttenuation: true }));
GOTAS.frustumCulled = false; esc.add(GOTAS);
function gotas(raiz, atras, k, t) {
  GOTAS.visible = k > 0.05; if (!GOTAS.visible) return; const p = GOTAS.geometry.attributes.position;
  for (let i = 0; i < 160; i++) { const per = 0.9 + hsh(i, 1) * 0.6, f = ((t + hsh(i, 2) * per) % per) / per, y0 = 0.75 + hsh(i, 3) * 0.65, y = y0 - 4.9 * Math.pow(f * per * 0.6, 2);
    const q = raiz.clone().addScaledVector(atras, 0.03 + hsh(i, 4) * 0.05); q.x += (hsh(i, 5) - 0.5) * 0.12; q.y = Math.max(0.005, y); if (hsh(i, 6) > k) q.y = -5; p.setXYZ(i, q.x, q.y, q.z); }
  p.needsUpdate = true;
}
// (el charco negro debajo)
const texCharco = kit.tex(64, 64, (c, w) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, w); c.fillStyle = '#050102'; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, r = 22 + hsh(i, 2) * 9; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill(); });
const charco = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), kit.std({ map: texCharco, transparent: true, alphaTest: 0.5, roughness: 0.05, metalness: 0.3, color: '#ffffff' })); charco.rotation.x = -Math.PI / 2; esc.add(charco);

// ---------- cámara en mano ----------
function mano(t, k = 1) { return new V3(Math.sin(t * 1.7) * 0.011 + Math.sin(t * 4.3) * 0.005, Math.sin(t * 2.3 + 1) * 0.009 + Math.sin(t * 5.1) * 0.004, Math.sin(t * 1.1) * 0.004).multiplyScalar(k); }
function camara(pos, mira, fov, t, temblor = 1, rollo = 0) { cam.fov = fov; cam.updateProjectionMatrix(); const m = mano(t, temblor); cam.position.copy(pos).add(m); cam.up.set(Math.sin(rollo), Math.cos(rollo), 0); cam.lookAt(mira.clone().add(m.multiplyScalar(0.7))); cam.updateMatrixWorld(true); }

// ---------- las tomas ----------
const T = { agarra: 3.2, lee: 6.0, mano: 7.0, pov: 8.4, frente: 12.0, cobro: 16.2, toma: 19.4, ojo: 20.8, puertas: 22.6, atras: 27.0, parking: 28.6, fin: 35.0 };
let capa2d = null; // (lo que se dibuja encima en 2D: la mano con las papas, las manos del POV, el ojo, el título)
function adentro() { MERC.luces.visible = true; AFUERA.visible = false; esc.background = new THREE.Color('#05070a'); luzPuerta.visible = false; FAROLAS.forEach((f) => { f.userData.luz.visible = false; }); }
function afuera() { MERC.luces.visible = false; AFUERA.visible = true; esc.background = null; luzPuerta.visible = true; FAROLAS.forEach((f) => { f.userData.luz.visible = true; }); }
const CAJ = new V3(MM.CAJERO[0], 0, MM.CAJERO[1]);

async function cuadro(t) {
  kit.U.t.value = t; post.uniforms.uT.value = t;
  const U = post.uniforms; U.expo.value = 1; U.negro.value = 0; U.flash.value = 0; U.quemado.value = 0; U.borroso.value = 0; U.verde.value = 0; U.sat.value = 0.9;
  yo.mesh.visible = false; cajero.mesh.visible = false; pregunta.visible = false; bolsa.visible = false; sinAura(); sinTent(); GOTAS.visible = false; charco.visible = false; VAPOR.forEach((s) => { s.visible = false; });
  for (const a of [yo, cajero]) { a.m.uniforms.modo.value = 0; a.m.uniforms.glitch.value = 0; a.m.uniforms.herida.value = 0; a.m.uniforms.blur.value = 0; }
  MERC.puertas.abrir(0); capa2d = null; esc.fog.density = 0; clave.visible = false; yo.m.uniforms.tinte.value.setRGB(0.96, 1.0, 0.95);
  const clerk = (acc, f, glitch, aur) => { cajero.poner(acc, f, CAJ.x, 0, CAJ.z, 1.0); cajero.m.uniforms.modo.value = 1; cajero.m.uniforms.glitch.value = glitch;
    // (vibra: se corre unos centímetros de golpe)
    const sacudon = hsh(Math.floor(t * 16), 3) > 0.7 ? (hsh(Math.floor(t * 16), 5) - 0.5) * 0.08 : 0; cajero.base.x += sacudon;
    pregunta.visible = true; pregunta.position.set(CAJ.x + sacudon, 1.68 + Math.sin(t * 2) * 0.01, CAJ.z + 0.12); aura(new V3(CAJ.x, 0.45, CAJ.z - 0.05), aur, t); };
  if (t < T.agarra) {
    // 1) de espaldas por el pasillo de los snacks: la cámara lo sigue de cerca
    adentro(); U.verde.value = 0.25; const z = -1.6 - t * 1.05; yo.poner('camina', cuadroDe(t, 15, META.camina.n), -0.3, 0, z); foco(-0.1, 3.0, z - 1.1, -0.3, z + 0.5);
    camara(new V3(-0.22, 1.45, z + 2.7), new V3(-0.3, 1.0, z - 2.5), 56, t, 1.0);
  } else if (t < T.lee) {
    // 2) de costado: entra caminando, se para frente a las papas y agarra una
    adentro(); U.verde.value = 0.25; foco(0.4, 3.0, -4.5, -0.45, -5.5); const tt = t - T.agarra, ent = cl(tt / 0.8);
    yo.poner('agarra', Math.min(META.agarra.n - 1, 6 + Math.floor(tt * 21)), -0.42, 0, -5.3);
    camara(new V3(0.55, 1.32, -2.75 - tt * 0.08), new V3(-0.55, 1.05, -5.4), 50, t, 0.9);
  } else if (t < T.mano) {
    // 3) lee la etiqueta
    adentro(); U.verde.value = 0.25; foco(0.4, 3.0, -4.5, -0.45, -5.5); const tt = t - T.lee; yo.poner('agarra', Math.min(META.agarra.n - 1, 6 + Math.floor((tt + T.lee - T.agarra) * 21)), -0.42, 0, -5.3);
    camara(new V3(0.3, 1.3, -2.9 - tt * 0.2), new V3(-0.5, 1.0, -5.35), 46, t, 0.8);
  } else if (t < T.pov) {
    // 4) la mano con las papas: «DON'T LOOK»
    adentro(); const tt = t - T.mano;
    camara(new V3(-0.2, 1.4, -4.6), new V3(-1.15, 1.2, -5.9), 50, t, 0.6);
    U.borroso.value = 0.8; capa2d = { tipo: 'mano', accion: 'mano', cuadro: cuadroDe(tt, 15, META.mano.n), k: eout(tt / 0.25), zoom: 1 + tt * 0.05, t: tt };
  } else if (t < T.frente) {
    // 5) en primera persona: el mostrador a un estante de distancia; el que atiende es una silueta con un «?», el humo negro sale
    adentro(); const tt = t - T.pov, k = tt / (T.frente - T.pov);
    clerk('cajero', vaiven(tt, 52), 0.5 + k * 0.4, cl((tt - 0.6) / 2.2));
    camara(new V3(0.05, 1.6, lerp(-5.4, -6.4, eio(k))), new V3(0.18, 1.35, -11.4), lerp(46, 40, k), t, 1.0);
    U.verde.value = 0.3;
  } else if (t < T.cobro) {
    // 6) de frente: el brazo con las papas arriba, mira a cámara, mira las papas, vuelve a mirar a cámara (y el último, quemado)
    adentro(); U.verde.value = 0.25; const tt = t - T.frente;
    yo.poner('mira', Math.min(META.mira.n - 1, Math.floor(tt * 21.5)), -0.25, 0, -6.0);
    const punch = tt > 3.75 ? eout((tt - 3.75) / 0.12) : 0;
    camara(new V3(-0.22, 1.25 + punch * 0.15, -8.75 + punch * 1.15), new V3(-0.25, 0.98 + punch * 0.42, -6.0), 46 - punch * 6, t, 0.6);
    if (tt > 3.75) { U.quemado.value = 1; U.umbral.value = 0.3; U.expo.value = 1.75; }
  } else if (t < T.toma) {
    // 7) en primera persona en la caja: deja las papas en el mostrador; la silueta respira, glitchea más
    adentro(); const tt = t - T.cobro; clerk('cajero', vaiven(tt + 1.3, 52), 0.8, 1);
    camara(new V3(0.12, 1.66, -9.35), new V3(0.2, 1.22, -11.2), 54, t, 0.7);
    const f = Math.min(META.pov.n - 1, 8 + Math.floor(tt * 21)); capa2d = { tipo: 'pov', accion: 'pov', cuadro: f, t: tt };
  } else if (t < T.ojo) {
    // 8) la silueta estira el brazo y agarra las papas (glitch a full)
    adentro(); const tt = t - T.toma, f = Math.min(META.cajero.n - 1, 58 + Math.floor(tt * 22)), fk = cl((tt - 0.3) / 0.8) * 7;
    clerk('cajero', f, 1.3, 1);
    camara(new V3(0.35, 1.3, -9.7 + tt * 0.25), new V3(0.15, 1.35, -11.6), 44, t, 1.3);
    if (fk < 6) { bolsa.visible = true; const k = cl((fk - 3) / 3); bolsa.position.set(lerp(0.18, 0.05, k), 1.11 + k * 0.25, lerp(MM.MOSTRADOR_Z + 0.12, CAJ.z + 0.25, k)); bolsa.rotation.set(lerp(-1.25, 0, k), 0, 0.15); }
    U.flash.value = fk >= 6 ? 0.25 * (1 - cl((tt - 0.9) / 0.2)) : 0;
  } else if (t < T.puertas) {
    // 9) negro con mucho ruido, píxeles errados y un ojo que se abre
    adentro(); camara(new V3(0, 1.5, -9.0), new V3(0, 1.4, -11), 50, t, 0); U.negro.value = 1; capa2d = { tipo: 'ojo', t: t - T.ojo };
  } else if (t < T.atras) {
    // 10) afuera, mirando la puerta: aparece del otro lado del vidrio empañado, se abre y sale feliz con las papas
    afuera(); MERC.luces.visible = true; foco(0.0, 2.85, 2.0, 0.1, 6.5, 26, '#e8fff0'); const tt = t - T.puertas; yo.m.uniforms.tinte.value.setRGB(0.9, 0.95, 0.9);
    const abre = suave((tt - 1.35) / 0.8); MERC.puertas.abrir(abre); vapor(cl((tt - 1.35) / 2.2), t);
    const z = tt < 1.9 ? lerp(0.35, 1.0, cl(tt / 1.9)) : lerp(1.0, 4.4, cl((tt - 1.9) / 2.5));
    yo.poner('sale', cuadroDe(Math.max(0, tt - 0.25), 15, META.sale.n), 0.05, 0, z); yo.m.uniforms.blur.value = (1 - abre) * 1.0;
    if (tt < 0.25) yo.mesh.visible = false;
    camara(new V3(0.35, 1.45, 8.6 - tt * 0.25), new V3(0.05, 1.45, 1.6), 54, t, 0.8);
    esc.fog.density = 0.012;
  } else if (t < T.parking) {
    // 11) las papas de cerca, caminando: ahora dicen «DON'T LOOK BACK»
    afuera(); const tt = t - T.atras;
    camara(new V3(0.2, 1.4, 6.0 + tt * 0.9), new V3(-2, 1.2, 14), 50, t, 1.4);
    U.borroso.value = 1.2; esc.fog.density = 0.02;
    capa2d = { tipo: 'mano', accion: 'mano_atras', cuadro: cuadroDe(tt + 1, 15, META.mano_atras.n), k: 1, zoom: 1.06, t: tt, bob: Math.abs(Math.sin(tt * 7.5)) * 26 };
  } else if (t < T.fin) {
    // 12) el piso del estacionamiento, cámara tirada y borrosa: entra con la espalda abierta, tentáculos, sangre negra; cae y atraviesa el suelo
    afuera(); foco(-4.8, 6.1, 9.2, 0.6, 5.5, 60, '#ffae5a'); const tt = t - T.parking; esc.fog.density = 0.022; yo.m.uniforms.tinte.value.setRGB(0.78, 0.72, 0.66);
    U.borroso.value = 0.9 + Math.sin(tt * 1.3) * 0.25; U.verde.value = 0.5;
    // (cámara mala: cuadros que se repiten —15 por segundo con trabas—)
    const tq = Math.floor(tt * 15) / 15 - (hsh(Math.floor(tt * 4), 2) > 0.85 ? 0.12 : 0);
    const ent = cl((tq - 0.2) / 3.4), x = lerp(1.45, 0.25, ent), z = lerp(4.6, 7.0, ent);
    const raiz = new V3(x, 0, z), aCam = new V3(-0.9 - x, 0, 1.95 - z).normalize(), der = new V3(-aCam.z, 0, aCam.x);
    const herida = cl((tq - 0.8) / 1.6), tent = cl((tq - 1.3) / 1.4);
    let hund = 0;
    if (tq < 3.6) { yo.poner('camina2', cuadroDe(tq, 15, META.camina2.n), x, 0, z); yo.m.uniforms.herida.value = herida; }
    else { const f = Math.min(META.cae.n - 1, 34 + Math.floor((tq - 3.6) * 17)); hund = cl((tq - 5.0) / 1.0); yo.poner('cae', f, x, -hund * 1.9, z); yo.m.uniforms.herida.value = f < 44 ? 1 : 0; }
    if (tq < 4.2 && tent > 0) tentaculos(raiz, aCam, der, tent * (1 - cl((tq - 3.6) / 0.6)), t);
    if (herida > 0.2 && tq < 5.0) gotas(raiz, aCam, herida, t);
    if (tq > 3.0) { charco.visible = true; const k = cl((tq - 3.0) / 2.5); charco.scale.set(0.4 + k * 1.6, 0.4 + k * 1.6, 1); charco.position.set(x + aCam.x * 0.1, 0.008, z + 0.3); }
    if (tq < 0.4) yo.mesh.visible = false;
    camara(new V3(-0.9, 0.16, 1.95), new V3(0.5, 1.75, 10), 50, tq, 0.5, 0.05 + Math.sin(tq * 0.7) * 0.02);
    U.negro.value = cl((tt - 6.1) / 0.3);
  } else {
    // 13) negro con el título
    adentro(); camara(new V3(0, 1.5, -2), new V3(0, 1.5, -5), 50, t, 0); U.negro.value = 1; capa2d = { tipo: 'titulo', t: t - T.fin };
  }
  for (const c of CARTELES) if (AFUERA.visible) c.rotation.y = Math.atan2(cam.position.x - c.position.x, cam.position.z - c.position.z);
  yo.apuntar(clave); cajero.apuntar(null);
  if (pregunta.visible) pregunta.quaternion.copy(cam.quaternion);
  bolsa.visible && bolsa.updateMatrixWorld();
  pantalla.visible = false;
  if (capa2d && capa2d.tipo === 'mano') { const c = capa2d, sA = 780 * c.zoom * (0.94 + 0.06 * c.k); enPantallaCuadro(c.accion, c.cuadro, W + 30 - sA / 2 + Math.sin(c.t * 2.1) * 10, H * 0.5 + (1 - c.k) * 500 + (c.bob || 0) + Math.sin(c.t * 3.3) * 8, sA); }
  if (capa2d && capa2d.tipo === 'pov') { const c = capa2d, sA = 1080, chA = sA * META.pov.celda[1] / META.pov.celda[0]; enPantallaCuadro('pov', c.cuadro, W * 0.5, H - chA / 2 + 8 + Math.sin(c.t * 2) * 4, sA); }
  ren.setRenderTarget(rt); ren.render(esc, cam); ren.setRenderTarget(null); ren.render(postEsc, postCam);
  gO.imageSmoothingEnabled = true; gO.drawImage(ren.domElement, 0, 0, W, H);
  if (capa2d) dibujar2d(capa2d, t);
  terminar(t);
  return out;
}

// ---------- la capa 2D: las manos con las papas, el POV, el ojo, el título; y el grano/viñeta de todo ----------
function hojaCuadro(accion, n, x, y, ancho, alfa = 1) {
  const M = META[accion], img = IMGS[accion], [cw, ch] = M.celda, col = n % M.cols, fil = Math.floor(n / M.cols), esc_ = ancho / cw;
  gO.save(); gO.globalAlpha = alfa; gO.imageSmoothingEnabled = false; gO.drawImage(img, col * cw, fil * ch, cw, ch, x - cw * esc_ / 2, y - ch * esc_ / 2, cw * esc_, ch * esc_); gO.restore();
}
const ruidoC = document.createElement('canvas'); ruidoC.width = 135; ruidoC.height = 240; const gR = ruidoC.getContext('2d');
function dibujar2d(c, t) {
  if (c.tipo === 'mano' || c.tipo === 'pov') return;
  if (c.tipo === 'mano_2d') { const s = 780 * c.zoom * (0.94 + 0.06 * c.k); hojaCuadro(c.accion, c.cuadro, W * 0.5 + Math.sin(c.t * 2.1) * 10, H * 0.5 + (1 - c.k) * 500 + (c.bob || 0) + Math.sin(c.t * 3.3) * 8, s); }
  else if (c.tipo === 'pov') { const s = 1080, ch = s * META.pov.celda[1] / META.pov.celda[0]; hojaCuadro('pov', c.cuadro, W * 0.5, H - ch / 2 + 8 + Math.sin(c.t * 2) * 4, s); }
  else if (c.tipo === 'ojo') {
    const tt = c.t, ab = suave((tt - 0.45) / 0.55) * (1 - 0.85 * cl((tt - 1.62) / 0.06) * (1 - cl((tt - 1.7) / 0.08)));
    // (ruido grueso: grises, renglones, y a veces píxeles errados de colores)
    const im = gR.createImageData(135, 240), d = im.data, k = Math.floor(tt * 24);
    for (let i = 0; i < 135 * 240; i++) { const v = hsh(i * 0.37, k) * 120 * (0.4 + 0.6 * hsh(Math.floor(i / 135), k + 1)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
      if (hsh(Math.floor(i / 7), k + 9) > 0.995) { d[i * 4] = 255 * hsh(i, 1); d[i * 4 + 1] = 40; d[i * 4 + 2] = 255 * hsh(i, 2); } }
    gR.putImageData(im, 0, 0); gO.save(); gO.imageSmoothingEnabled = false; gO.globalAlpha = 0.85; gO.drawImage(ruidoC, 0, 0, W, H); gO.restore();
    if (ab > 0.01) {
      const cx = W / 2 + (hsh(k, 3) - 0.5) * 12, cy = H * 0.48, rx = 330, ry = 170 * ab;
      gO.save(); gO.beginPath(); gO.moveTo(cx - rx, cy); gO.quadraticCurveTo(cx, cy - ry * 2, cx + rx, cy); gO.quadraticCurveTo(cx, cy + ry * 2, cx - rx, cy); gO.closePath(); gO.clip();
      const gr = gO.createRadialGradient(cx, cy, 20, cx, cy, rx); gr.addColorStop(0, '#f2e6d8'); gr.addColorStop(0.7, '#d9b9a6'); gr.addColorStop(1, '#7a2b26'); gO.fillStyle = gr; gO.fillRect(cx - rx, cy - 200, rx * 2, 400);
      gO.strokeStyle = 'rgba(160,20,20,0.55)'; gO.lineWidth = 2; for (let i = 0; i < 26; i++) { const a = hsh(i, 2) * 6.28; gO.beginPath(); let px = cx + Math.cos(a) * rx * 0.95, py = cy + Math.sin(a) * 190; gO.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (cx - px) * 0.18 + (hsh(i, j) - 0.5) * 30; py += (cy - py) * 0.18 + (hsh(j, i) - 0.5) * 30; gO.lineTo(px, py); } gO.stroke(); }
      const mx = cx + Math.sin(tt * 9) * 6 * cl((tt - 1.0) / 0.2), ir = gO.createRadialGradient(mx, cy, 10, mx, cy, 120); ir.addColorStop(0, '#120404'); ir.addColorStop(0.25, '#6b0f0f'); ir.addColorStop(0.75, '#b8452a'); ir.addColorStop(1, '#2a0606');
      gO.fillStyle = ir; gO.beginPath(); gO.arc(mx, cy, 120, 0, 7); gO.fill(); gO.fillStyle = '#020202'; gO.beginPath(); gO.ellipse(mx, cy, 22 + 10 * Math.sin(tt * 3), 92, 0, 0, 7); gO.fill();
      gO.fillStyle = 'rgba(255,255,255,0.8)'; gO.beginPath(); gO.arc(mx - 40, cy - 45, 14, 0, 7); gO.fill(); gO.restore();
      // (y encima, el ruido otra vez, más suave, y renglones corridos)
      gO.save(); gO.globalAlpha = 0.35; gO.imageSmoothingEnabled = false; gO.drawImage(ruidoC, 0, 0, W, H); gO.restore();
      for (let i = 0; i < 6; i++) { const y = hsh(i, k) * H, h = 8 + hsh(i, k + 2) * 40, dx = (hsh(i, k + 4) - 0.5) * 120; gO.drawImage(out, 0, y, W, h, dx, y, W, h); }
    }
  } else if (c.tipo === 'titulo') {
    const a = suave(c.t / 0.4) * (1 - suave((c.t - 1.0) / 0.3)); gO.save(); gO.globalAlpha = a; gO.fillStyle = '#e8e8e8'; gO.font = '400 92px Bebas, Anton, Impact, sans-serif'; gO.textAlign = 'center'; gO.textBaseline = 'middle'; gO.fillText("DON'T LOOK BACK", W / 2, H / 2); gO.restore();
  }
}
// (grano fino que cambia cada cuadro y la viñeta: encima de todo, también de las manos en 2D)
const granoC = document.createElement('canvas'); granoC.width = 270; granoC.height = 480; const gG = granoC.getContext('2d');
function terminar(t) {
  const im = gG.createImageData(270, 480), d = im.data, k = Math.floor(t * 30);
  for (let i = 0; i < 270 * 480; i++) { const v = hsh(i * 0.13, k) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  gG.putImageData(im, 0, 0); gO.save(); gO.globalCompositeOperation = 'overlay'; gO.globalAlpha = 0.09; gO.imageSmoothingEnabled = false; gO.drawImage(granoC, 0, 0, W, H); gO.restore();
  const v = gO.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); gO.fillStyle = v; gO.fillRect(0, 0, W, H);
}

await Promise.all([document.fonts.load('80px Bebas'), document.fonts.load('80px Anton')].map((p) => p.catch(() => null)));
window.MARCAS = () => ({ T });
// (control de encuadre: dónde cae la figura —su caja real en el cuadro— en la pantalla, de −1 a 1)
window.ENC = async (t) => { await cuadro(t); const r = {};
  for (const [n, a] of [['yo', yo], ['caj', cajero]]) { if (!a.mesh.visible) continue; const b = (META[a.accion].cajas || [])[a.cuadroActual] || [0, 0, 1, 1];
    const ps = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(([u, v]) => new V3(u - 0.5, 0.5 - v, 0).applyMatrix4(a.mesh.matrixWorld).project(cam));
    r[n] = [Math.min(...ps.map((p) => p.x)), Math.max(...ps.map((p) => p.x)), Math.min(...ps.map((p) => p.y)), Math.max(...ps.map((p) => p.y))].map((v) => +v.toFixed(2)); }
  return r; };
window.cuadro = async (t, crudo) => { const c = await cuadro(t); return crudo ? c : c.toDataURL('image/jpeg', 0.9); };
await window.cuadro(0, true);
window.listo = true;
