// Post-proceso liviano de la casa: bloom suave a media resolución + corrección de color propia + OutputPass (tono y sRGB).
// Se puede apagar (Ajustes > "Brillo y color") y se apaga solo si el celular no da los cuadros por segundo.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// corrección de color en lineal (antes del tono): calidez, contraste, saturación y viñeta
const COLOR = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.14 }, con: { value: 1.07 }, calidez: { value: 0.035 }, vig: { value: 0.2 }, asp: { value: 0.46 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float sat, con, calidez, vig, asp; varying vec2 vUv;
    void main(){
      vec4 t = texture2D(tDiffuse, vUv); vec3 c = t.rgb;
      c *= vec3(1.0 + calidez, 1.0 + calidez * 0.2, 1.0 - calidez * 1.1);            // balance cálido
      c = pow(max(c, vec3(0.0)) / 0.18, vec3(con)) * 0.18;                            // contraste alrededor del gris medio (lineal)
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float s = sat * (1.0 - 0.45 * smoothstep(0.9, 2.2, l));                         // no satura de más los blancos
      c = mix(vec3(l), c, s);
      vec2 d = (vUv - 0.5) * vec2(1.0, 0.8);
      float v = smoothstep(0.26, 0.64, length(d));
      c *= 1.0 - vig * v * v;                                                         // viñeta suave
      gl_FragColor = vec4(c, t.a);
    }`,
};

export function crearPost({ renderer, scene, camera, movil }) {
  const P = { activo: true, nivel: 2, auto: true, cuadros: 0, acum: 0 }; // nivel: 2 completo, 1 sin bloom, 0 apagado
  let comp = null, bloom = null, color = null, w = 1, h = 1, pr = 1;
  const escala = () => Math.min(pr, movil ? 1.5 : 2);
  function armar() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: movil ? 2 : 4 });
    comp = new EffectComposer(renderer, rt);
    comp.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.6, 1.0); // umbral alto (lineal): sólo brillan ventana, lámpara y destellos, no las caras
    comp.addPass(bloom);
    color = new ShaderPass(COLOR); comp.addPass(color);
    comp.addPass(new OutputPass());
    P.setSize(w, h, pr);
  }
  P.setSize = (W, H, ratio) => {
    w = W; h = H; pr = ratio || pr;
    if (!comp) return;
    comp.setPixelRatio(escala()); comp.setSize(w, h);
    bloom.setSize(Math.max(2, Math.round(w * escala() / 2)), Math.max(2, Math.round(h * escala() / 2))); // bloom a media resolución
    color.uniforms.asp.value = w / h;
  };
  P.setActivo = (on) => { P.activo = !!on; P.auto = true; P.nivel = on ? 2 : 0; if (on && !comp) armar(); };
  P.setNivel = (n) => { P.nivel = n; if (n > 0 && !comp) armar(); if (bloom) bloom.enabled = n >= 2; };
  P.render = () => {
    if (!P.activo || P.nivel <= 0) { renderer.render(scene, camera); return false; }
    if (!comp) armar();
    bloom.enabled = P.nivel >= 2;
    comp.render();
    return true;
  };
  // si el celular anda a menos de ~33 cuadros por segundo: primero sin bloom, después sin post-proceso (dt en segundos)
  P.vigilar = (dt) => {
    if (!P.auto || !P.activo || P.nivel <= 0 || dt <= 0) return;
    P.acum += dt; P.cuadros++;
    if (P.cuadros < 90) return;
    const prom = P.acum / P.cuadros; P.cuadros = 0; P.acum = 0;
    if (prom > 0.03) { P.setNivel(P.nivel - 1); P.auto = true; }
  };
  P.params = { bloom: () => bloom, color: () => color };
  return P;
}
