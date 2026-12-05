// post.js: la cadena de cine (profundidad de campo, bloom, tono y un pase de grado con flare, aberración, desenfoque de movimiento y grano)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const GRADO = {
  uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, res: { value: new THREE.Vector2(1080, 1920) }, lift: { value: new THREE.Vector3() }, gam: { value: new THREE.Vector3(1, 1, 1) },
    gain: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, cont: { value: 1 }, vig: { value: 0.3 }, ca: { value: 0.004 }, grano: { value: 0.03 }, dist: { value: 0 },
    mb: { value: new THREE.Vector2() }, solP: { value: new THREE.Vector3(0, 0, 0) }, flareC: { value: new THREE.Color('#ffb070') }, negro: { value: 0 }, blanco: { value: 0 }, radial: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, sat, cont, vig, ca, grano, dist, negro, blanco, radial; uniform vec2 res, mb; uniform vec3 lift, gam, gain, solP, flareC; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 tex(vec2 uv){ vec2 d = uv - 0.5; vec2 o = d * ca * (0.4 + dot(d, d) * 3.0); return vec3(texture2D(tDiffuse, uv - o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + o).b); }
  void main(){
    vec2 d0 = vUv - 0.5; vec2 uv = 0.5 + d0 * (1.0 - dist * dot(d0, d0));
    vec3 c;
    if (length(mb) > 0.0015 || radial > 0.001) { c = vec3(0.0); for (int i = 0; i < 14; i++) { float f = float(i) / 13.0 - 0.5; vec2 q = uv + mb * f - (uv - 0.5) * radial * (f + 0.5); c += tex(q); } c /= 14.0; }
    else c = tex(uv);
    // flare del sol: brillo, rayas anamórficas y fantasmas a lo largo de la línea sol-centro
    if (solP.z > 0.001) { vec2 a = vec2(res.x / res.y, 1.0); vec2 s = solP.xy; vec2 dv = (uv - s) * a; float r = length(dv);
      c += flareC * (exp(-r * 9.0) * 0.9 + exp(-r * 40.0) * 1.2) * solP.z;
      c += flareC * vec3(0.75, 0.85, 1.25) * exp(-abs(uv.y - s.y) * res.y / 9.0) * exp(-abs(uv.x - s.x) * 1.8) * 0.55 * solP.z;
      for (int k = 1; k <= 5; k++) { float f = float(k) * 0.42 - 0.3; vec2 g = s + (vec2(0.5) - s) * (1.0 + f); float rg = length((uv - g) * a); float rad = 0.018 + 0.02 * float(k);
        vec3 col = k == 2 ? vec3(0.4, 0.8, 1.0) : k == 4 ? vec3(1.0, 0.5, 0.8) : vec3(1.0, 0.8, 0.5); c += col * smoothstep(rad, rad * 0.55, rg) * 0.07 * solP.z; } }
    c = max(c * gain + lift * (1.0 - c), 0.0); c = pow(c, 1.0 / gam);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat); c = (c - 0.5) * cont + 0.5;
    c *= 1.0 - vig * smoothstep(0.35, 0.95, length(d0 * vec2(1.0, 1.15)) * 1.35);
    c += (h(vUv * res + fract(uT * 7.13) * 91.0) - 0.5) * grano;
    c = mix(c, vec3(0.0), negro); c = mix(c, vec3(1.0), blanco);
    gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
  }` };

export const GRADOS = {
  jupiter: { lift: [0.035, 0.012, 0.05], gam: [1.0, 0.97, 1.04], gain: [1.06, 0.96, 0.98], sat: 0.86, cont: 1.12, vig: 0.55, ca: 0.006, grano: 0.045, flare: '#ffae78' },
  muerte: { lift: [0.03, 0.035, 0.05], gam: [0.95, 0.97, 1.02], gain: [0.95, 0.97, 1.03], sat: 0.32, cont: 1.08, vig: 0.7, ca: 0.006, grano: 0.06, flare: '#c8d8ff' },
  milagro: { lift: [0.04, 0.02, 0.03], gam: [1.05, 1.0, 0.95], gain: [1.12, 1.02, 0.9], sat: 1.12, cont: 1.08, vig: 0.4, ca: 0.008, grano: 0.035, flare: '#ffd08a' },
  espacio: { lift: [0.0, 0.01, 0.03], gam: [1.0, 1.0, 1.03], gain: [1.03, 1.0, 1.04], sat: 1.05, cont: 1.18, vig: 0.45, ca: 0.007, grano: 0.03, flare: '#fff0d8' },
  tierra: { lift: [0.02, 0.015, 0.0], gam: [1.03, 1.02, 0.98], gain: [1.06, 1.03, 0.96], sat: 1.15, cont: 1.06, vig: 0.3, ca: 0.004, grano: 0.025, flare: '#fff2c8' },
  app: { lift: [0.02, 0.01, 0.025], gam: [1.02, 1.0, 1.0], gain: [1.02, 1.0, 1.02], sat: 1.1, cont: 1.04, vig: 0.18, ca: 0.002, grano: 0.012, flare: '#ffffff' },
  isla: { lift: [0.01, 0.015, 0.03], gam: [1.0, 1.0, 1.0], gain: [1.05, 1.03, 1.0], sat: 1.18, cont: 1.08, vig: 0.25, ca: 0.004, grano: 0.018, flare: '#fff6d8' },
  lobby: { lift: [0.015, 0.012, 0.03], gam: [1.0, 1.0, 1.02], gain: [1.04, 1.01, 0.98], sat: 1.12, cont: 1.06, vig: 0.28, ca: 0.003, grano: 0.02, flare: '#ffe2c0' },
  real: { lift: [0.0, 0.005, 0.02], gam: [0.97, 0.98, 1.0], gain: [1.02, 0.98, 0.95], sat: 0.82, cont: 1.22, vig: 0.5, ca: 0.006, grano: 0.035, flare: '#ffd9b0' },
  dominio: { lift: [0.02, 0.008, 0.03], gam: [0.96, 0.95, 1.0], gain: [1.08, 0.97, 0.92], sat: 0.9, cont: 1.25, vig: 0.6, ca: 0.008, grano: 0.04, flare: '#ffb47a' },
  cuarto: { lift: [0.03, 0.02, 0.03], gam: [1.02, 1.0, 1.0], gain: [1.03, 1.0, 1.0], sat: 1.08, cont: 1.02, vig: 0.2, ca: 0.002, grano: 0.012, flare: '#ffffff' },
};
// el impact frame: bordes y umbral duro, en negro/blanco/rojo, con líneas de velocidad hacia un punto (como el TikTok de referencia)
const IMPACTO = {
  uniforms: { tDiffuse: { value: null }, modo: { value: 0 }, res: { value: new THREE.Vector2(1080, 1920) }, centro: { value: new THREE.Vector2(0.5, 0.55) }, semilla: { value: 0 }, umbral: { value: 0.42 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float modo, semilla, umbral; uniform vec2 res, centro; varying vec2 vUv;
  float h(float x){ return fract(sin(x * 91.3458 + semilla * 17.13) * 47453.5453); }
  float L(vec2 uv){ return dot(texture2D(tDiffuse, uv).rgb, vec3(0.299, 0.587, 0.114)); }
  void main(){
    vec3 c0 = texture2D(tDiffuse, vUv).rgb; if (modo < 0.5) { gl_FragColor = vec4(c0, 1.0); return; }
    vec2 px = 1.5 / res; float tl = L(vUv + px * vec2(-1, 1)), t = L(vUv + px * vec2(0, 1)), tr = L(vUv + px * vec2(1, 1)), l = L(vUv + px * vec2(-1, 0)), r = L(vUv + px * vec2(1, 0)), bl = L(vUv + px * vec2(-1, -1)), b = L(vUv + px * vec2(0, -1)), br = L(vUv + px * vec2(1, -1));
    float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br, gy = -bl - 2.0 * b - br + tl + 2.0 * t + tr; float e = clamp(length(vec2(gx, gy)) * 3.2, 0.0, 1.0); e = smoothstep(0.25, 0.6, e);
    float v = step(umbral, L(vUv));
    vec2 d = (vUv - centro) * vec2(res.x / res.y, 1.0); float a = atan(d.y, d.x), rr = length(d); float k = floor(a * 70.0); float lin = step(0.82, h(k)) * smoothstep(0.18, 0.55, rr) * step(h(k + 3.0) * 0.4, rr - 0.12);
    vec3 c;
    if (modo < 1.5) c = vec3(max(e, lin));                                   // negro con líneas blancas
    else if (modo < 2.5) c = vec3(1.0 - max(e, lin * 0.9));                  // blanco con líneas negras
    else if (modo < 3.5) c = mix(vec3(0.0), vec3(0.95, 0.08, 0.06), max(v * 0.85, lin)) + vec3(e);   // rojo
    else c = mix(vec3(1.0, 0.55, 0.05), vec3(0.03), max(1.0 - v, e)) + vec3(lin * 0.6);   // naranja (como el fuego de la referencia)
    gl_FragColor = vec4(c, 1.0);
  }` };

export function crearPost(ren, esc, cam, W, H) {
  const comp = new EffectComposer(ren); const K = ren.getPixelRatio(); comp.setPixelRatio(K); comp.setSize(W, H);
  comp.addPass(new RenderPass(esc, cam));
  const bok = new BokehPass(esc, cam, { focus: 2, aperture: 0.001, maxblur: 0.01 }); comp.addPass(bok);
  const blo = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.5, 0.55, 0.9); comp.addPass(blo);
  comp.addPass(new OutputPass());
  const gr = new ShaderPass(GRADO); gr.uniforms.res.value.set(W * K, H * K); comp.addPass(gr);
  const imp = new ShaderPass(IMPACTO); imp.uniforms.res.value.set(W * K, H * K); comp.addPass(imp);
  const u = gr.uniforms;
  function aplicar(fx, t) {
    const G = GRADOS[fx.grado] || GRADOS.jupiter;
    u.lift.value.set(...G.lift); u.gam.value.set(...G.gam); u.gain.value.set(...G.gain); u.sat.value = fx.sat ?? G.sat; u.cont.value = G.cont; u.vig.value = fx.vig ?? G.vig;
    u.ca.value = (fx.ca ?? G.ca); u.grano.value = fx.grano ?? G.grano; u.flareC.value.set(G.flare); u.dist.value = fx.dist || 0; u.uT.value = t;
    u.mb.value.set(fx.mb[0], fx.mb[1]); u.solP.value.set(fx.sol[0], fx.sol[1], fx.sol[2]); u.negro.value = fx.negro || 0; u.blanco.value = fx.blanco || 0; u.radial.value = fx.radial || 0;
    bok.enabled = !!fx.dof; if (fx.dof) { bok.uniforms.focus.value = fx.foco; bok.uniforms.aperture.value = fx.ap; bok.uniforms.maxblur.value = fx.maxblur || 0.012; }
    blo.strength = fx.bloom ?? 0.45; blo.threshold = fx.umbral ?? 0.9; blo.radius = fx.radio ?? 0.55;
    imp.uniforms.modo.value = fx.impacto || 0; imp.uniforms.semilla.value = fx.semilla || 0; if (fx.icentro) imp.uniforms.centro.value.set(fx.icentro[0], fx.icentro[1]); imp.uniforms.umbral.value = fx.iumbral ?? 0.42;
  }
  return { comp, bok, blo, gr, imp, aplicar };
}
