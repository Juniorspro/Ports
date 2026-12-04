// Post-proceso liviano de la casa, sin EffectComposer: la escena va a un render target (MSAA, half float) y de ahí a la pantalla en UNA
// pasada final que junta bloom, corrección de color propia, tono (ACES) y sRGB. El bloom se calcula a 1/4 y 1/8 de resolución.
// También maneja la calidad adaptativa: si los cuadros por segundo caen de ~50 baja primero la resolución (DPR), después el bloom y
// después la calidad de las sombras; y vuelve a subir de a un paso cuando sobra (con freno para que no oscile).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const VERT_RAW = 'precision highp float; attribute vec3 position; attribute vec2 uv; varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// 1) brillos de la escena -> 1/4 de resolución (4 lecturas bilineales cubren 4x4 píxeles; el umbral se aplica por lectura: sin lucecitas sueltas)
const BRILLO = {
  uniforms: { tScene: { value: null }, px: { value: new THREE.Vector2(1, 1) }, umbral: { value: 1.0 } },
  fragmentShader: `
    precision highp float; uniform sampler2D tScene; uniform vec2 px; uniform float umbral; varying vec2 vUv;
    vec3 br(vec2 o){ vec3 c = texture2D(tScene, vUv + o * px).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return c * (max(l - umbral, 0.0) / max(l, 1e-4)); }
    void main(){ gl_FragColor = vec4((br(vec2(-1.0, -1.0)) + br(vec2(1.0, -1.0)) + br(vec2(-1.0, 1.0)) + br(vec2(1.0, 1.0))) * 0.25, 1.0); }`,
};
// 2) desenfoque separable de 9 taps (5 lecturas bilineales)
const BLUR = {
  uniforms: { tSrc: { value: null }, dir: { value: new THREE.Vector2(1, 0) } },
  fragmentShader: `
    precision highp float; uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
      c += (texture2D(tSrc, vUv + dir * 1.3846153846).rgb + texture2D(tSrc, vUv - dir * 1.3846153846).rgb) * 0.3162162162;
      c += (texture2D(tSrc, vUv + dir * 3.2307692308).rgb + texture2D(tSrc, vUv - dir * 3.2307692308).rgb) * 0.0702702703;
      gl_FragColor = vec4(c, 1.0);
    }`,
};
// 3) bajada a 1/8 (4 lecturas bilineales)
const BAJAR = {
  uniforms: { tSrc: { value: null }, px: { value: new THREE.Vector2(1, 1) } },
  fragmentShader: `
    precision highp float; uniform sampler2D tSrc; uniform vec2 px; varying vec2 vUv;
    void main(){ gl_FragColor = vec4((texture2D(tSrc, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + px * vec2(1.0, 1.0)).rgb) * 0.25, 1.0); }`,
};
// 4) pasada final: escena + bloom -> color (en lineal) -> tono ACES -> sRGB (+ un poquito de ruido contra el "banding" de los degradés)
const FINAL = {
  uniforms: {
    tScene: { value: null }, tB1: { value: null }, tB2: { value: null }, toneMappingExposure: { value: 1 },
    bloom: { value: 0 }, sat: { value: 1 }, con: { value: 1 }, calidez: { value: 0 }, vig: { value: 0 }, tinte: { value: 0 }, asp: { value: 0.46 },
  },
  fragmentShader: `
    precision highp float;
    uniform sampler2D tScene, tB1, tB2; uniform float bloom, sat, con, calidez, vig, tinte, asp;
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      if (bloom > 0.0) c += (texture2D(tB1, vUv).rgb * 0.75 + texture2D(tB2, vUv).rgb * 0.9) * bloom;
      c *= vec3(1.0 + calidez, 1.0 + calidez * 0.2, 1.0 - calidez * 1.1);                  // balance cálido
      c = pow(max(c, vec3(0.0)) / 0.4, vec3(con)) * 0.4;                                      // contraste alrededor de un gris medio-alto (lineal): oscurece las sombras sin blanquear las caras
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c *= mix(vec3(1.0), vec3(0.90, 0.96, 1.12), (1.0 - smoothstep(0.015, 0.40, l)) * tinte); // las sombras se van un poco al violeta frío
      float s = sat * (1.0 - 0.45 * smoothstep(0.9, 2.2, l));                                // no satura de más los blancos
      c = mix(vec3(l), c, s);
      vec2 d = (vUv - vec2(0.5, 0.5)) * vec2(1.0, 0.78);
      float v = smoothstep(0.17, 0.6, length(d));
      c *= 1.0 - vig * v * v;                                                               // viñeta
      c = ACESFilmicToneMapping(c);
      vec4 o = sRGBTransferOETF(vec4(c, 1.0));
      o.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
      gl_FragColor = o;
    }`,
};

const mat = (sh, raw = false) => {
  const o = { uniforms: THREE.UniformsUtils.clone(sh.uniforms), vertexShader: raw ? VERT_RAW : VERT, fragmentShader: sh.fragmentShader, depthTest: false, depthWrite: false };
  return raw ? new THREE.RawShaderMaterial(o) : new THREE.ShaderMaterial(o);
};

// pasos de calidad, del mejor al más barato: tope de DPR, bloom, calidad de sombras (0 = completa, 1 = mapa chico y menos actualizaciones)
export function crearPost({ renderer, scene, camera, movil }) {
  const TOPE = movil ? 1.75 : 2;
  const PASOS = [
    { cap: TOPE, bloom: 1, sombra: 0 }, { cap: 1.5, bloom: 1, sombra: 0 }, { cap: 1.25, bloom: 1, sombra: 0 }, { cap: 1.0, bloom: 1, sombra: 0 },
    { cap: 1.0, bloom: 0, sombra: 0 }, { cap: 1.0, bloom: 0, sombra: 1 },
  ];
  const P = { activo: true, auto: true, paso: 0, nivel: 2, fps: 0, ratio: 1, sombraCalidad: null, sombra: 0, cambios: [] };
  const GRADO = { sat: 1.13, con: 1.18, calidez: 0.025, vig: 0.5, tinte: 1, bloom: 0.26 };
  const NEUTRO = { sat: 1, con: 1, calidez: 0, vig: 0, tinte: 0, bloom: 0 };
  const quad = new FullScreenQuad(null);
  const mBrillo = mat(BRILLO), mBlur = mat(BLUR), mBajar = mat(BAJAR), mFinal = mat(FINAL, true);
  let rtS = null, rtA = null, rtB = null, rtC = null, rtD = null, w = 1, h = 1, k = 1, bw = 1, bh = 1, fallo = false, ocio = 0;
  const bloomOn = () => PASOS[P.paso].bloom && P.activo && !fallo;

  function armar() {
    try {
      const rt = (W, H, depth) => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: depth, samples: depth ? (movil ? 2 : 4) : 0 });
      rtS = rt(bw, bh, true);
      const q = (n) => [Math.max(2, Math.round(bw / n)), Math.max(2, Math.round(bh / n))];
      rtA = rt(...q(4), false); rtB = rt(...q(4), false); rtC = rt(...q(8), false); rtD = rt(...q(8), false);
    } catch (e) { console.warn('[post] sin render target half float, render directo', e && e.message); fallo = true; liberarRT(); }
  }
  function liberarRT() { for (const r of [rtS, rtA, rtB, rtC, rtD]) if (r) r.dispose(); rtS = rtA = rtB = rtC = rtD = null; }
  function redim() {
    bw = Math.max(2, renderer.domElement.width); bh = Math.max(2, renderer.domElement.height);
    if (!rtS) return;
    rtS.setSize(bw, bh);
    const q = (n) => [Math.max(2, Math.round(bw / n)), Math.max(2, Math.round(bh / n))];
    rtA.setSize(...q(4)); rtB.setSize(...q(4)); rtC.setSize(...q(8)); rtD.setSize(...q(8));
  }
  const ratioPara = () => Math.min((window.devicePixelRatio || 1) * k, PASOS[P.paso].cap);
  // el tamaño lógico (w x h) lo da app.js; k es la escala de la interfaz (ESC.k)
  P.encuadrar = (W, H, kk) => {
    w = W; h = H; k = kk || k; P.ratio = ratioPara();
    renderer.setPixelRatio(P.ratio); renderer.setSize(w, h, false); redim();
    mFinal.uniforms.asp.value = w / h;
  };
  P.setSize = (W, H) => { w = W; h = H; mFinal.uniforms.asp.value = w / h; redim(); }; // compat
  const usarGrado = () => { const g = P.activo ? GRADO : NEUTRO; const u = mFinal.uniforms; for (const n in g) u[n].value = g[n]; u.bloom.value = bloomOn() ? g.bloom : 0; };
  P.setActivo = (on) => { P.activo = !!on; P.nivel = on ? (PASOS[P.paso].bloom ? 2 : 1) : 0; usarGrado(); };
  P.setNivel = (n) => { P.nivel = n; usarGrado(); };
  usarGrado();

  P.render = () => {
    ocio = 0;
    if (fallo) { renderer.render(scene, camera); return false; }
    if (!rtS) { armar(); if (fallo) { renderer.render(scene, camera); return false; } }
    const r = renderer, u = mFinal.uniforms, bloom = bloomOn(), ac = r.autoClear;
    r.autoClear = true; r.setRenderTarget(rtS); r.render(scene, camera);
    r.autoClear = false;
    if (bloom) {
      quad.material = mBrillo; mBrillo.uniforms.tScene.value = rtS.texture; mBrillo.uniforms.px.value.set(1 / bw, 1 / bh); r.setRenderTarget(rtA); quad.render(r);
      quad.material = mBlur; mBlur.uniforms.tSrc.value = rtA.texture; mBlur.uniforms.dir.value.set(1 / rtA.width, 0); r.setRenderTarget(rtB); quad.render(r);
      mBlur.uniforms.tSrc.value = rtB.texture; mBlur.uniforms.dir.value.set(0, 1 / rtA.height); r.setRenderTarget(rtA); quad.render(r);
      quad.material = mBajar; mBajar.uniforms.tSrc.value = rtA.texture; mBajar.uniforms.px.value.set(1 / rtA.width, 1 / rtA.height); r.setRenderTarget(rtC); quad.render(r);
      quad.material = mBlur; mBlur.uniforms.tSrc.value = rtC.texture; mBlur.uniforms.dir.value.set(1 / rtC.width, 0); r.setRenderTarget(rtD); quad.render(r);
      mBlur.uniforms.tSrc.value = rtD.texture; mBlur.uniforms.dir.value.set(0, 1 / rtC.height); r.setRenderTarget(rtC); quad.render(r);
      u.tB1.value = rtA.texture; u.tB2.value = rtC.texture;
    }
    u.tScene.value = rtS.texture; u.toneMappingExposure.value = r.toneMappingExposure; u.bloom.value = bloom ? GRADO.bloom : 0;
    quad.material = mFinal; r.setRenderTarget(null); quad.render(r);
    r.autoClear = ac;
    return true;
  };
  // sin dibujar la casa (cinemática, minijuego, otra pestaña): a los 4 s se sueltan los render targets (decenas de MB de GPU); vuelven solos
  P.ocioso = (dt) => { if (!rtS) return; ocio += dt; if (ocio > 4) { liberarRT(); } };
  P.liberar = () => { liberarRT(); };

  /* ---------- calidad adaptativa ---------- */
  function aplicarPaso(i) {
    const a = PASOS[P.paso], b = PASOS[i], antes = P.ratio;
    P.paso = i; P.nivel = P.activo ? (b.bloom ? 2 : 1) : 0; usarGrado();
    if (b.sombra !== a.sombra || P.sombra !== b.sombra) { P.sombra = b.sombra; if (P.sombraCalidad) P.sombraCalidad(b.sombra); }
    if (h > 1 && Math.abs(ratioPara() - antes) > 1e-3) P.encuadrar(w, h, k);
  }
  // el paso siguiente que realmente cambia algo en este celular (si ya está por debajo del tope, no tiene sentido "bajar" el tope)
  const cambia = (i) => { const a = PASOS[P.paso], b = PASOS[i]; const r = (c) => Math.min((window.devicePixelRatio || 1) * k, c); return Math.abs(r(a.cap) - r(b.cap)) > 1e-3 || a.bloom !== b.bloom || a.sombra !== b.sombra; };
  let lentos = 0, ult = performance.now(), w0 = performance.now(), ventana = [], buenas = 0, tCambio = 0, tSubida = 0;
  const veto = {}; // paso -> hasta cuándo no se intenta volver a subir a él
  let vetoK = 0;
  function bajar(n) {
    let i = P.paso, cuenta = 0;
    while (i < PASOS.length - 1 && cuenta < n) { i++; if (cambia(i) || i === PASOS.length - 1) cuenta++; }
    if (i === P.paso) return;
    const ahora = performance.now();
    if (tSubida && ahora - tSubida < 20000) { veto[P.paso] = ahora + 60000 * Math.pow(2, vetoK++); } // subí y no aguantó: freno cada vez más largo
    P.cambios.push(['baja', P.paso, i, Math.round(ahora)]); aplicarPaso(i); tCambio = ahora; buenas = 0;
  }
  function subir() {
    let i = P.paso; if (i === 0) return;
    while (i > 0) { i--; if (cambia(i) || i === 0) break; }
    const ahora = performance.now(); if (veto[i] && ahora < veto[i]) return;
    P.cambios.push(['sube', P.paso, i, Math.round(ahora)]); aplicarPaso(i); tCambio = tSubida = ahora; buenas = 0;
  }
  // se llama una vez por cuadro dibujado. Decide con la mediana de una ventana de ~40 cuadros (o ~2,5 s en equipos muy lentos)
  P.vigilar = () => {
    const n = performance.now(), d = n - ult; ult = n;
    if (!P.auto) return;
    if (document.hidden) { ventana.length = 0; w0 = n; lentos = 0; return; }
    if (d > 300 && ++lentos < 3) { ventana.length = 0; w0 = n; return; } // un tirón aislado (carga, pausa, recolector de basura) no cuenta; varios seguidos sí: el equipo es lento de verdad
    if (d <= 300) lentos = 0;
    ventana.push(d);
    if (ventana.length < 40 && !(n - w0 >= 2500 && ventana.length >= 3)) return;
    const s = ventana.slice().sort((a, b) => a - b), md = s[s.length >> 1]; ventana.length = 0; w0 = n;
    P.fps = 1000 / md;
    if (md > 20.5) bajar(md > 100 ? 3 : md > 40 ? 2 : 1);
    else if (md < 17.9) { buenas++; if (buenas >= 4 && n - tCambio > 8000) subir(); }
    else buenas = 0;
  };
  P.irAPaso = (i) => aplicarPaso(Math.max(0, Math.min(PASOS.length - 1, i))); // pruebas: fuerza un paso de calidad
  P.params = { bloom: () => ({ strength: GRADO.bloom }), color: () => ({ uniforms: mFinal.uniforms, grado: GRADO }) };
  return P;
}
