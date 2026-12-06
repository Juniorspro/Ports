// Base compartida de los minijuegos 3D de JBuddys: renderer único, cielo, luces, mascota expresiva, HUD, entrada táctil,
// partículas, estelas, sonido, cuenta regresiva, resultado animado y limpieza completa al salir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { esSprite8, cargarSprite8 } from '../../sprite8.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const suave = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const rebote = (t) => { t = clamp(t, 0, 1); const c = 1.70158 * 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const angDamp = (a, b, k, dt) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * (1 - Math.exp(-k * dt)); };
const URL_UI = (f) => new URL('../../ui/iconos3/' + f + '.png', import.meta.url).href;

// estrella con volumen y bisel (para premios, partículas y HUD 3D)
export function geoEstrella(r1 = 1, r2 = 0.48, prof = 0.3, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r2 : r1; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelThickness: prof * 0.45, bevelSize: r1 * 0.14, bevelSegments: 2, curveSegments: 1 });
  g.center(); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- estilos del HUD (mismo idioma visual que la app)
const OUT = '-2px -2px 0 #0d2a73,2px -2px 0 #0d2a73,-2px 2px 0 #0d2a73,2px 2px 0 #0d2a73,0 4px 0 #0d2a73,0 6px 10px rgba(5,20,70,.35)';
const CSS = `
.jb3-root{position:absolute;inset:0;pointer-events:none;font-family:'Nunito',system-ui,sans-serif;font-weight:800;color:#142d6e;user-select:none;-webkit-user-select:none;overflow:hidden;z-index:2}
.jb3-root *{box-sizing:border-box}
.jb3-t{font-family:'Lilita One','Nunito',system-ui,sans-serif;font-weight:400;letter-spacing:.3px}
.jb3-pill{position:absolute;top:12px;display:flex;align-items:center;gap:6px;height:44px;padding:0 14px 0 8px;border-radius:22px;background:linear-gradient(#ffffff,#e6efff);border:2px solid #fff;box-shadow:0 3px 0 rgba(8,28,92,.38),0 8px 18px rgba(5,20,70,.22);transition:transform .14s,opacity .3s}
.jb3-pill svg{width:30px;height:30px;flex:none}
.jb3-pill b{font-family:'Lilita One','Nunito',sans-serif;font-weight:400;font-size:25px;line-height:1;color:#142d6e}
.jb3-score{left:12px;min-width:86px}
.jb3-score.pop{transform:scale(1.16)}
.jb3-reloj{left:50%;transform:translateX(-50%);padding:0 14px 0 8px;display:none}
.jb3-reloj.urge{background:linear-gradient(#fff1f1,#ffd0d0)}
.jb3-reloj.urge b{color:#d3263a}
.jb3-reloj.tic{transform:translateX(-50%) scale(1.14)}
.jb3-ronda{position:absolute;top:64px;left:50%;transform:translateX(-50%);display:none;white-space:nowrap;padding:5px 14px;border-radius:14px;background:rgba(13,42,115,.62);color:#fff;font-size:14px;font-weight:900;letter-spacing:.2px;box-shadow:0 4px 10px rgba(5,20,70,.2)}
.jb3-x{position:absolute;top:12px;right:12px;width:44px;height:44px;border-radius:50%;pointer-events:auto;background:linear-gradient(#ffffff,#e6efff);border:2px solid #fff;box-shadow:0 3px 0 rgba(8,28,92,.38),0 8px 18px rgba(5,20,70,.22);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.jb3-x svg{width:18px;height:18px}
.jb3-x:active{transform:translateY(2px)}
.jb3-vidas{position:absolute;left:12px;top:64px;display:none;gap:2px;padding:4px 8px;border-radius:16px;background:rgba(255,255,255,.86);box-shadow:0 3px 0 rgba(8,28,92,.25)}
.jb3-vidas svg{width:24px;height:24px;transition:transform .25s,opacity .25s,filter .25s}
.jb3-vidas svg.off{opacity:.3;filter:grayscale(1);transform:scale(.75)}
.jb3-vidas svg.duele{animation:jb3late .5s}
@keyframes jb3late{30%{transform:scale(1.5) rotate(-12deg)}60%{transform:scale(.7)}}
.jb3-combo{position:absolute;right:12px;top:66px;display:flex;align-items:baseline;gap:2px;padding:3px 12px 5px;border-radius:16px;background:linear-gradient(#ffd75e,#ff9b2f);color:#fff;font-family:'Lilita One',sans-serif;font-size:22px;text-shadow:0 2px 0 rgba(150,60,0,.55);box-shadow:0 3px 0 #c86a10,0 6px 14px rgba(150,80,0,.3);opacity:0;transform:scale(.5);transition:opacity .15s,transform .15s}
.jb3-combo small{font-family:'Nunito',sans-serif;font-weight:900;font-size:13px;margin-right:3px}
.jb3-combo.on{opacity:1;transform:scale(1)}.jb3-combo.pop{transform:scale(1.3)}
.jb3-barra{position:absolute;left:66px;right:66px;top:60px;height:8px;border-radius:5px;background:rgba(13,42,115,.25);display:none;overflow:hidden}
.jb3-barra i{display:block;height:100%;width:100%;border-radius:5px;background:linear-gradient(90deg,#86f09a,#3ccf5b);transform-origin:left;transition:transform .1s linear}
.jb3-barra.urge i{background:linear-gradient(90deg,#ff8a8a,#ff5a5a)}
.jb3-banner{position:absolute;left:0;right:0;top:30%;text-align:center;opacity:0;pointer-events:none;z-index:6}
.jb3-banner b{display:block;font-family:'Lilita One',sans-serif;font-weight:400;font-size:50px;line-height:1.05;color:#fff;text-shadow:${OUT}}
.jb3-banner small{display:block;margin-top:6px;font-size:19px;font-weight:900;color:#fff;text-shadow:0 2px 0 #0d2a73,0 0 8px rgba(13,42,115,.6)}
.jb3-banner.go{animation:jb3ban 1.3s cubic-bezier(.2,1.3,.4,1) forwards}
@keyframes jb3ban{0%{opacity:0;transform:scale(.25) rotate(-8deg)}14%{opacity:1;transform:scale(1.14) rotate(2deg)}24%{transform:scale(1) rotate(0)}78%{opacity:1;transform:translateY(-6px)}100%{opacity:0;transform:translateY(-34px) scale(.96)}}
.jb3-num{position:absolute;left:0;top:0;font-family:'Lilita One',sans-serif;font-size:26px;color:#fff;text-shadow:-1.5px -1.5px 0 #0d2a73,1.5px -1.5px 0 #0d2a73,-1.5px 1.5px 0 #0d2a73,1.5px 1.5px 0 #0d2a73,0 3px 0 #0d2a73;white-space:nowrap;opacity:0;will-change:transform,opacity}
.jb3-num.go{animation:jb3n 1.05s ease-out forwards}
@keyframes jb3n{0%{opacity:0;transform:translate(-50%,0) scale(.4)}14%{opacity:1;transform:translate(-50%,-12px) scale(1.35)}30%{transform:translate(-50%,-26px) scale(1)}100%{opacity:0;transform:translate(-50%,-100px) scale(1)}}
.jb3-flash{position:absolute;inset:0;opacity:0;transition:opacity .5s ease-out;box-shadow:inset 0 0 120px 30px var(--c,rgba(255,60,90,.75));z-index:5}
.jb3-flash.on{opacity:1;transition:none}
.jb3-blanco{position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .35s ease-out;z-index:5}
.jb3-blanco.on{opacity:.75;transition:none}
.jb3-fade{position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,#bfe0ff 0,#5b97ff 70%,#2a6ef0 100%);opacity:1;transition:opacity .75s ease-out;z-index:30}
.jb3-fade.out{opacity:0}.jb3-fade.in{opacity:1;transition:opacity .28s ease-in}
.jb3-vel{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 0 34px;pointer-events:auto;touch-action:none;opacity:0;transition:opacity .3s;background:linear-gradient(rgba(13,42,115,0) 30%,rgba(13,42,115,.55));z-index:20}
.jb3-vel.on{opacity:1}
.jb3-card{position:relative;width:326px;padding:20px 20px 18px;border-radius:30px;text-align:center;background:linear-gradient(#ffffff,#eef4ff);border:3px solid #fff;box-shadow:0 5px 0 rgba(8,28,92,.45),0 18px 40px rgba(5,20,70,.45);transform:translateY(40px) scale(.94);transition:transform .45s cubic-bezier(.2,1.4,.4,1)}
.jb3-vel.on .jb3-card{transform:none}
.jb3-tit{font-family:'Lilita One',sans-serif;font-weight:400;font-size:31px;line-height:1.05;color:#fff;text-shadow:${OUT};margin:-44px 0 8px}
.jb3-card p{margin:6px 2px 12px;font-size:16px;line-height:1.28;color:#4b64a6;font-weight:800}
.jb3-gesto{position:relative;height:92px;margin:2px auto 0;width:220px;border-radius:20px;background:linear-gradient(#dcebff,#c8ddff);overflow:hidden}
.jb3-gesto .pista{position:absolute;border-radius:6px;background:rgba(42,110,240,.25)}
.jb3-gesto .mano{position:absolute;width:44px;height:44px;left:88px;top:30px}
.jb3-gesto.arriba .pista{left:106px;top:12px;width:8px;height:66px}
.jb3-gesto.arriba .mano{animation:jg-arriba 1.5s ease-in-out infinite}
@keyframes jg-arriba{0%,15%{transform:translateY(22px)}55%{transform:translateY(-26px);opacity:1}70%,100%{transform:translateY(-26px);opacity:0}}
.jb3-gesto.lados .pista{left:30px;top:46px;width:160px;height:8px}
.jb3-gesto.lados .mano{animation:jg-lados 1.8s ease-in-out infinite}
@keyframes jg-lados{0%,100%{transform:translateX(-60px)}50%{transform:translateX(60px)}}
.jb3-gesto.tocar .mano{animation:jg-tocar 1s ease-in-out infinite}
.jb3-gesto.tocar .pista{left:84px;top:22px;width:52px;height:52px;border-radius:50%;animation:jg-onda 1s ease-out infinite}
@keyframes jg-tocar{0%,100%{transform:translate(8px,14px) scale(1)}40%{transform:translate(8px,10px) scale(.86)}}
@keyframes jg-onda{0%,35%{transform:scale(.3);opacity:0}45%{opacity:1}100%{transform:scale(1.3);opacity:0}}
.jb3-gesto.atras .pista{left:106px;top:10px;width:8px;height:70px}
.jb3-gesto.atras .mano{animation:jg-atras 1.6s ease-in-out infinite}
@keyframes jg-atras{0%,10%{transform:translateY(-20px)}55%{transform:translateY(26px)}62%{transform:translateY(26px)}75%,100%{transform:translateY(-20px);opacity:0}}
.jb3-gesto.mover .pista{left:60px;top:16px;width:100px;height:60px;border-radius:50%;background:none;border:6px solid rgba(42,110,240,.25)}
.jb3-gesto.mover .mano{animation:jg-mover 2.2s linear infinite}
@keyframes jg-mover{0%{transform:translate(50px,0)}25%{transform:translate(0,22px)}50%{transform:translate(-50px,0)}75%{transform:translate(0,-22px)}100%{transform:translate(50px,0)}}
.jb3-chips{display:flex;justify-content:center;gap:8px;margin:-4px 0 12px}
.jb3-chips span{display:flex;align-items:center;gap:4px;padding:4px 10px;border-radius:12px;background:#e4edff;color:#2a4c9e;font-size:14px;font-weight:900}
.jb3-chips img,.jb3-chips svg{width:18px;height:18px}
.jb3-btn{display:block;width:100%;height:56px;border-radius:20px;border:0;font-family:'Lilita One',sans-serif;font-size:24px;color:#fff;cursor:pointer;text-shadow:0 2px 0 rgba(0,0,0,.25);letter-spacing:.4px}
.jb3-btn.verde{background:linear-gradient(#86f09a 0,#3ccf5b 50%,#1c9a3b 100%);box-shadow:0 5px 0 #126b27,0 10px 18px rgba(18,107,39,.35)}
.jb3-btn.azul{background:linear-gradient(180deg,#5c9bff 0,#2a6ef0 48%,#173c9e 100%);box-shadow:0 5px 0 #0d2a73,0 10px 18px rgba(13,42,115,.35)}
.jb3-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #0d2a73}
.jb3-pulse{animation:jb3p 1.2s ease-in-out infinite}
@keyframes jb3p{50%{transform:scale(1.04)}}
.jb3-cuenta{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:8}
.jb3-cuenta span{font-family:'Lilita One',sans-serif;font-size:150px;color:#fff;text-shadow:${OUT};animation:jb3c .66s ease-out forwards}
.jb3-cuenta span.ya{font-size:92px;color:#ffd23c}
@keyframes jb3c{0%{opacity:0;transform:scale(2.3) rotate(-10deg)}25%{opacity:1;transform:scale(.92) rotate(0)}42%{transform:scale(1.06)}80%{opacity:1}100%{opacity:0;transform:scale(.88)}}
.jb3-estrellas{display:flex;justify-content:center;align-items:flex-end;gap:6px;margin:2px 0 0;height:74px}
.jb3-estrellas svg{width:62px;height:62px;transform:scale(.8);opacity:.9}
.jb3-estrellas svg:nth-child(2){width:74px;height:74px;margin-bottom:8px}
.jb3-estrellas svg .ll{opacity:0}
.jb3-estrellas svg.on .ll{opacity:1}
.jb3-estrellas svg.on{animation:jb3s .6s cubic-bezier(.3,1.8,.5,1) forwards}
@keyframes jb3s{0%{transform:scale(.3) rotate(-60deg)}65%{transform:scale(1.32) rotate(10deg)}100%{transform:scale(1) rotate(0)}}
.jb3-big{font-family:'Lilita One',sans-serif;font-size:58px;line-height:1;color:#142d6e;margin-top:2px}
.jb3-big.t{animation:jb3b .3s ease-out}
@keyframes jb3b{50%{transform:scale(1.15)}}
.jb3-sub{font-size:14px;color:#4b64a6;margin:2px 0 6px;font-weight:900}
.jb3-rec{display:inline-flex;align-items:center;gap:5px;padding:3px 12px;border-radius:12px;background:#fff1c9;color:#a86a00;font-size:15px;font-weight:900;margin-bottom:8px}
.jb3-rec img{width:22px;height:22px}
.jb3-rec.no{background:#e4edff;color:#2a4c9e}
.jb3-plata{display:flex;align-items:center;justify-content:center;gap:6px;margin:0 auto 14px;width:170px;height:48px;border-radius:16px;background:linear-gradient(#f4f7ff,#dfe7f7);border:2px solid #fff;box-shadow:inset 0 -3px 0 rgba(127,138,163,.35)}
.jb3-plata img{width:34px;height:34px}
.jb3-plata b{font-family:'Lilita One',sans-serif;font-weight:400;font-size:30px;color:#4d5a78}
.jb3-plata.pop{animation:jb3b .18s ease-out}
.jb3-ayuda{position:absolute;left:0;right:0;bottom:30px;text-align:center;font-size:16px;font-weight:900;color:#fff;text-shadow:0 2px 0 #0d2a73,0 0 10px rgba(13,42,115,.6);opacity:0;transition:opacity .4s}
.jb3-ayuda.on{opacity:1}
`;
const S2 = (b) => `<svg viewBox="0 0 32 32" aria-hidden="true">${b}</svg>`;
const ICO = {
  estrella: S2('<path d="M16 3l3.8 8.2 9 1.1-6.6 6.2 1.7 8.9L16 22.9 8.1 27.4l1.7-8.9L3.2 12.3l9-1.1z" fill="#ffd23f" stroke="#f0a30a" stroke-width="2" stroke-linejoin="round"/><path d="M12.6 12.2l3.4-6.2" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>'),
  estrellaRes: S2('<path d="M16 3l3.8 8.2 9 1.1-6.6 6.2 1.7 8.9L16 22.9 8.1 27.4l1.7-8.9L3.2 12.3l9-1.1z" fill="#dbe4f5" stroke="#b5c3de" stroke-width="2" stroke-linejoin="round"/><g class="ll"><path d="M16 3l3.8 8.2 9 1.1-6.6 6.2 1.7 8.9L16 22.9 8.1 27.4l1.7-8.9L3.2 12.3l9-1.1z" fill="#ffd23f" stroke="#f0a30a" stroke-width="2" stroke-linejoin="round"/><path d="M12.6 12.2l3.4-6.2" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/></g>'),
  reloj: S2('<circle cx="16" cy="17" r="12" fill="#5fd0ff" stroke="#1d7fc4" stroke-width="2.4"/><circle cx="16" cy="17" r="8.6" fill="#fff"/><path d="M16 11.5V17l3.6 2.4" stroke="#142d6e" stroke-width="2.6" stroke-linecap="round" fill="none"/><rect x="13" y="2.5" width="6" height="3.5" rx="1.6" fill="#1d7fc4"/>'),
  corazon: S2('<path d="M16 28C5 20 3 14 3 10.5A6.5 6.5 0 0 1 16 8a6.5 6.5 0 0 1 13 2.5C29 14 27 20 16 28z" fill="#ff6b9a" stroke="#d6406e" stroke-width="2" stroke-linejoin="round"/><ellipse cx="9.5" cy="11" rx="2.2" ry="1.4" fill="#fff" opacity=".7" transform="rotate(-30 9.5 11)"/>'),
  x: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" stroke="#142d6e" stroke-width="3.6" stroke-linecap="round"/></svg>',
  mano: '<svg class="mano" viewBox="0 0 48 48"><path d="M17 25V8.5a3.6 3.6 0 0 1 7.2 0V20l1.2-.2v-3a3.4 3.4 0 0 1 6.7 0v3.6l.8-.1a3.3 3.3 0 0 1 6.3 1.4v2a3.1 3.1 0 0 1 5.6 1.8V33c0 7.4-5.2 12.5-12.4 12.5h-3.2c-4.6 0-7.8-2-10.3-5.6l-7.3-10a3.4 3.4 0 0 1 5.2-4.4z" fill="#fff" stroke="#142d6e" stroke-width="2.8" stroke-linejoin="round"/><path d="M24.2 26v6M31.4 26v6M38.4 27v5" stroke="#142d6e" stroke-width="2" stroke-linecap="round" opacity=".35"/></svg>',
};
export const ICONOS = ICO;

// ---------------------------------------------------------------- audio (WebAudio sintetizado, con compresor)
function crearAudio(activo) {
  let ctx = null, master = null, ruidoBuf = null;
  const bucles = new Set();
  const init = () => {
    if (!activo || ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
      master = ctx.createGain(); master.gain.value = 0.85; master.connect(comp).connect(ctx.destination);
      ruidoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (ctx.state === 'suspended') ctx.resume();
    } catch { ctx = null; }
  };
  const tono = (f, dur = 0.12, o = {}) => {
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (o.delay || 0);
      const os = ctx.createOscillator(), g = ctx.createGain();
      os.type = o.tipo || 'sine'; os.frequency.setValueAtTime(f, t0);
      if (o.hasta) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.hasta), t0 + dur);
      if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = f * 0.03; l.connect(lg).connect(os.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
      const v = o.vol ?? 0.16;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + (o.ataque || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      os.connect(g).connect(master); os.start(t0); os.stop(t0 + dur + 0.03);
    } catch { /* sin audio */ }
  };
  const ruido = (dur = 0.15, o = {}) => {
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (o.delay || 0);
      const s = ctx.createBufferSource(); s.buffer = ruidoBuf;
      const f = ctx.createBiquadFilter(); f.type = o.filtro || 'lowpass'; f.Q.value = o.q ?? 1;
      f.frequency.setValueAtTime(o.freq || 1200, t0); if (o.hasta) f.frequency.exponentialRampToValueAtTime(o.hasta, t0 + dur);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(o.vol ?? 0.2, t0 + (o.ataque || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f).connect(g).connect(master); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.03);
    } catch { /* sin audio */ }
  };
  // sonido continuo (rodar, viento, deslizar): set(volumen, frecuencia) cada cuadro
  const bucle = ({ filtro = 'lowpass', freq = 400, q = 1 } = {}) => {
    const h = { set() {}, parar() {} };
    if (!ctx) return h;
    try {
      const s = ctx.createBufferSource(); s.buffer = ruidoBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = filtro; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0.0001;
      s.connect(f).connect(g).connect(master); s.start();
      h.set = (v, fr) => { const t = ctx.currentTime; g.gain.setTargetAtTime(Math.max(0.0001, v), t, 0.05); if (fr) f.frequency.setTargetAtTime(fr, t, 0.05); };
      h.parar = () => { try { s.stop(); } catch { /* nada */ } bucles.delete(h); };
      bucles.add(h);
    } catch { /* sin audio */ }
    return h;
  };
  const A = { init, tono, ruido, bucle, activo: () => !!ctx };
  A.tap = () => tono(660, 0.05, { vol: 0.07, tipo: 'triangle' });
  A.pop = (k = 0) => { const f = 620 + Math.min(k, 14) * 70; tono(f, 0.09, { hasta: f * 0.4, vol: 0.15 }); ruido(0.05, { freq: 3500, filtro: 'highpass', vol: 0.06 }); };
  A.moneda = () => { tono(988, 0.07, { tipo: 'square', vol: 0.05 }); tono(1319, 0.16, { tipo: 'square', vol: 0.05, delay: 0.07 }); };
  A.estrella = () => [1047, 1319, 1568, 2093].forEach((f, i) => tono(f, 0.2, { delay: i * 0.05, vol: 0.06, tipo: 'triangle' }));
  A.golpe = (v = 1) => { ruido(0.16, { freq: 650, vol: 0.26 * v }); tono(120, 0.14, { hasta: 50, vol: 0.24 * v }); };
  A.madera = (v = 1) => { tono(280 + Math.random() * 160, 0.08, { tipo: 'triangle', vol: 0.15 * v }); ruido(0.04, { freq: 2200, filtro: 'bandpass', vol: 0.1 * v }); };
  A.rebote = (v = 1) => tono(190, 0.12, { hasta: 360, vol: 0.18 * v });
  A.clank = () => { tono(1250, 0.32, { tipo: 'square', vol: 0.03 }); tono(1875, 0.26, { tipo: 'triangle', vol: 0.05 }); ruido(0.05, { freq: 5000, filtro: 'highpass', vol: 0.06 }); };
  A.swish = () => ruido(0.38, { filtro: 'bandpass', freq: 4200, hasta: 1400, vol: 0.14, q: 0.8 });
  A.whoosh = () => ruido(0.34, { filtro: 'bandpass', freq: 380, hasta: 2400, vol: 0.13 });
  A.salto = () => tono(300, 0.18, { hasta: 720, vol: 0.11, tipo: 'triangle' });
  A.caida = () => tono(420, 0.42, { hasta: 70, tipo: 'triangle', vol: 0.18 });
  A.bien = () => [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.18, { delay: i * 0.07, vol: 0.1, tipo: 'triangle' }));
  A.mal = () => [392, 330, 262].forEach((f, i) => tono(f, 0.24, { delay: i * 0.13, vol: 0.09, tipo: 'sawtooth', vib: 6 }));
  A.splash = (v = 1) => { ruido(0.42, { freq: 2600, hasta: 300, vol: 0.22 * v }); for (let i = 0; i < 4; i++) tono(500 + Math.random() * 700, 0.06, { delay: 0.05 + i * 0.05, vol: 0.04 * v, hasta: 1200 }); };
  A.aplausos = (dur = 1.4) => { for (let i = 0; i < 18; i++) ruido(0.05, { filtro: 'bandpass', freq: 1500 + Math.random() * 1500, vol: 0.07, delay: Math.random() * dur }); };
  A.trueno = () => { ruido(0.25, { filtro: 'highpass', freq: 1500, vol: 0.2 }); ruido(1.9, { freq: 260, hasta: 50, vol: 0.5, delay: 0.08 }); };
  A.tic = (agudo) => tono(agudo ? 1500 : 1100, 0.045, { tipo: 'square', vol: 0.045 });
  A.cuenta = (i) => { if (i < 3) tono(523 + i * 66, 0.16, { tipo: 'triangle', vol: 0.15 }); else { tono(1047, 0.34, { tipo: 'triangle', vol: 0.16 }); tono(1568, 0.4, { vol: 0.08, delay: 0.05 }); } };
  A.fanfarria = () => { [523, 659, 784].forEach((f, i) => tono(f, 0.16, { delay: i * 0.1, vol: 0.1, tipo: 'triangle' })); [523, 659, 784, 1047].forEach((f) => tono(f, 0.7, { delay: 0.32, vol: 0.06, tipo: 'triangle' })); };
  A.derrota = () => [392, 370, 349, 294].forEach((f, i) => tono(f, i === 3 ? 0.6 : 0.26, { delay: i * 0.22, vol: 0.08, tipo: 'triangle', vib: i === 3 ? 7 : 0 }));
  A.nieve = (v = 1) => ruido(0.12, { filtro: 'bandpass', freq: 1700, vol: 0.08 * v, q: 0.7 });
  A.ploc = (v = 1) => { tono(900, 0.07, { hasta: 280, vol: 0.12 * v }); };
  A.cerrar = () => { bucles.forEach((h) => h.parar()); bucles.clear(); try { ctx && ctx.close(); } catch { /* nada */ } ctx = null; };
  return A;
}

// ---------------------------------------------------------------- partículas instanciadas (1 draw call por tipo, sin objetos nuevos por cuadro)
class Particulas {
  constructor(scene, geo, max, opts = {}) {
    this.max = max; this.crece = !!opts.crece;
    this.mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, transparent: !!opts.transparente, opacity: opts.opacity ?? 1, depthWrite: !opts.transparente, blending: opts.aditivo ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !opts.aditivo });
    this.mesh = new THREE.InstancedMesh(geo, this.mat, max);
    this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
    this.p = Array.from({ length: max }, () => ({ vivo: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Vector3(), vr: new THREE.Vector3(), vida: 0, tot: 1, tam: 1, grav: 1, arr: 0.6, piso: -99 }));
    this.i = 0; this.d = new THREE.Object3D(); this.tmp = new THREE.Color(); this.vivos = 0;
    this.d.scale.setScalar(0); this.d.updateMatrix();
    for (let k = 0; k < max; k++) this.mesh.setMatrixAt(k, this.d.matrix);
    this.mesh.count = 0;
  }
  emitir(pos, n, o = {}) {
    const cols = o.colores || [0xffffff];
    for (let k = 0; k < n; k++) {
      const idx = this.i, q = this.p[idx]; this.i = (this.i + 1) % this.max;
      q.vivo = true; q.pos.copy(pos);
      if (o.spread) { q.pos.x += rnd(-1, 1) * o.spread; q.pos.y += rnd(-1, 1) * o.spread * (o.spreadY ?? 1); q.pos.z += rnd(-1, 1) * o.spread; }
      const sp = o.vel ?? 4, ang = Math.random() * Math.PI * 2, el = rnd(0.2, 1);
      q.vel.set(Math.cos(ang) * sp * rnd(0.3, 1), (o.arriba ?? 1) * sp * el, Math.sin(ang) * sp * rnd(0.3, 1));
      if (o.dir) q.vel.add(o.dir);
      q.arr = o.arrastre ?? 0.6; q.piso = o.piso ?? -99;
      q.rot.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); const g = o.giro ?? 8; q.vr.set(rnd(-g, g), rnd(-g, g), rnd(-g, g));
      q.tot = q.vida = (o.vida ?? 1.2) * rnd(0.7, 1.2); q.tam = (o.tam ?? 0.12) * rnd(0.7, 1.25); q.grav = o.grav ?? 9;
      this.mesh.setColorAt(idx, this.tmp.setHex(cols[(Math.random() * cols.length) | 0]));
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt) {
    let ultimo = -1; const d = this.d;
    for (let k = 0; k < this.max; k++) {
      const q = this.p[k];
      if (!q.vivo) continue;
      q.vida -= dt;
      if (q.vida <= 0) { q.vivo = false; d.scale.setScalar(0); d.updateMatrix(); this.mesh.setMatrixAt(k, d.matrix); continue; }
      ultimo = k;
      q.vel.y -= q.grav * dt; const f = Math.max(0, 1 - q.arr * dt); q.vel.x *= f; q.vel.y *= f; q.vel.z *= f;
      q.pos.addScaledVector(q.vel, dt);
      if (q.pos.y < q.piso) { q.pos.y = q.piso; q.vel.y *= -0.3; q.vel.x *= 0.6; q.vel.z *= 0.6; q.vr.multiplyScalar(0.5); }
      q.rot.addScaledVector(q.vr, dt);
      d.position.copy(q.pos); d.rotation.set(q.rot.x, q.rot.y, q.rot.z);
      const fk = Math.min(1, q.vida / (q.tot * 0.35));
      d.scale.setScalar(this.crece ? q.tam * (1.7 - fk * 0.9) * Math.min(1, fk * 3 + 0.05) : q.tam * fk);
      d.updateMatrix(); this.mesh.setMatrixAt(k, d.matrix);
    }
    const n = ultimo + 1;
    if (n > 0 || this.mesh.count > 0) { this.mesh.count = Math.max(n, 0); this.mesh.instanceMatrix.needsUpdate = true; }
  }
}

// ---------------------------------------------------------------- preparación de los GLB (igual criterio que la casa)
function suavizarNormales(geo, grados = 75) {
  const pos = geo.attributes.position; if (!pos || geo.userData.suave) return; geo.userData.suave = true;
  const nOrig = geo.attributes.normal, n = pos.count, idx = geo.index, nt = idx ? idx.count / 3 : n / 3, cosT = Math.cos(grados * Math.PI / 180);
  const grupo = new Int32Array(n), mapa = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) * 2e4) + ',' + Math.round(pos.getY(i) * 2e4) + ',' + Math.round(pos.getZ(i) * 2e4); let g = mapa.get(k); if (g === undefined) { g = mapa.size; mapa.set(k, g); } grupo[i] = g; }
  const ng = mapa.size, cuenta = new Int32Array(ng + 1), fn = new Float32Array(nt * 3), vi = (t, j) => (idx ? idx.getX(t * 3 + j) : t * 3 + j);
  for (let t = 0; t < nt; t++) {
    const a = vi(t, 0), b = vi(t, 1), c = vi(t, 2);
    const ux = pos.getX(b) - pos.getX(a), uy = pos.getY(b) - pos.getY(a), uz = pos.getZ(b) - pos.getZ(a), wx = pos.getX(c) - pos.getX(a), wy = pos.getY(c) - pos.getY(a), wz = pos.getZ(c) - pos.getZ(a);
    fn[t * 3] = uy * wz - uz * wy; fn[t * 3 + 1] = uz * wx - ux * wz; fn[t * 3 + 2] = ux * wy - uy * wx;
    cuenta[grupo[a] + 1]++; cuenta[grupo[b] + 1]++; cuenta[grupo[c] + 1]++;
  }
  for (let g = 0; g < ng; g++) cuenta[g + 1] += cuenta[g];
  const caras = new Int32Array(cuenta[ng]), lleno = cuenta.slice(0, ng);
  for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) caras[lleno[grupo[vi(t, j)]]++] = t;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let rx, ry, rz;
    if (nOrig) { rx = nOrig.getX(i); ry = nOrig.getY(i); rz = nOrig.getZ(i); } else { const t = caras[cuenta[grupo[i]]]; rx = fn[t * 3]; ry = fn[t * 3 + 1]; rz = fn[t * 3 + 2]; }
    const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
    let sx = 0, sy = 0, sz = 0;
    for (let k = cuenta[grupo[i]], e = cuenta[grupo[i] + 1]; k < e; k++) {
      const t = caras[k], fx = fn[t * 3], fy = fn[t * 3 + 1], fz = fn[t * 3 + 2], fl = Math.hypot(fx, fy, fz) || 1;
      if ((fx * rx + fy * ry + fz * rz) / fl >= cosT) { sx += fx; sy += fy; sz += fz; }
    }
    const sl = Math.hypot(sx, sy, sz); if (sl > 1e-12) { out[i * 3] = sx / sl; out[i * 3 + 1] = sy / sl; out[i * 3 + 2] = sz / sl; } else { out[i * 3] = rx; out[i * 3 + 1] = ry; out[i * 3 + 2] = rz; }
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}
const nomHueso = (n) => n.replace(/^mixamorig[:_]?/i, '').replace(/[\s_.:-]/g, '').toLowerCase();
function huesosDe(m) { const B = {}; m.traverse((o) => { if (o.isBone) B[nomHueso(o.name)] = o; }); return B; }
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vs = new THREE.Vector3();
function apuntarHueso(m, hueso, hijo, dir) {
  m.updateMatrixWorld(true);
  hueso.getWorldPosition(_va); hijo.getWorldPosition(_vb);
  const d = _qa.setFromUnitVectors(_vb.sub(_va).normalize(), dir);
  const wq = hueso.getWorldQuaternion(_qb), pq = hueso.parent.getWorldQuaternion(_qc).invert();
  hueso.quaternion.copy(pq.multiply(d.multiply(wq))); hueso.updateMatrixWorld(true);
}
// los clips de baile hechos para cuerpos adultos doblan de más la columna en los chibi (cabeza enorme): se atenúan
function suavizarClips(anims, m, B) {
  if (!B.head || !B.neck || !B.hips) return;
  m.updateMatrixWorld(true);
  const top = (B.headend || B.head).getWorldPosition(new THREE.Vector3()).y, ny = B.neck.getWorldPosition(new THREE.Vector3()).y;
  const ch = clamp(((top - ny) / Math.max(top, 1e-3) - 0.2) / 0.15, 0, 1); if (ch <= 0) return;
  const K = { hips: 0.7, spine: 0.55, spine01: 0.55, spine02: 0.55, neck: 0.55, head: 0.65 };
  for (const a of anims) for (const tr of a.tracks) {
    const p = tr.name.split('.'); if (p[1] !== 'quaternion') continue;
    const nn = nomHueso(p[0]), k = K[nn], h = B[nn]; if (!k || !h) continue;
    const f = 1 - ch * (1 - k), v = tr.values;
    for (let i = 0; i < v.length; i += 4) { _qb.fromArray(v, i); _qb.copy(h.quaternion).slerp(_qb, f); _qb.toArray(v, i); }
  }
}
// orejas o pelo largo pesados a la cadena del brazo (Cinnamoroll): esos vértices pasan a la cabeza
function limpiarPesosBrazos(m, B) {
  m.traverse((sm) => {
    if (!sm.isSkinnedMesh || sm.geometry.userData.pesosBrazo) return; sm.geometry.userData.pesosBrazo = true;
    const g = sm.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position, bones = sm.skeleton.bones; if (!si || !sw) return;
    const bp = (b) => { const i = bones.indexOf(b); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sm.skeleton.boneInverses[i].clone().invert()); };
    const side = bones.map((b) => { const n = nomHueso(b.name); return /^left(shoulder|arm|forearm|hand)$/.test(n) ? 1 : /^right(shoulder|arm|forearm|hand)$/.test(n) ? 2 : 0; });
    const pl = [null, null, null], R = [0, 0, 0], RM = [0, 0, 0], esCab = bones.map((b) => nomHueso(b.name) === 'head');
    for (const [s, p] of [[1, 'left'], [2, 'right']]) {
      const pts = [B[p + 'shoulder'] || B[p + 'arm'], B[p + 'arm'], B[p + 'forearm'], B[p + 'hand']].map((b) => b && bp(b)).filter(Boolean); if (pts.length < 3) continue;
      const a = pts[pts.length - 1], b = pts[pts.length - 2], L = pts[0].distanceTo(a);
      pts.push(a.clone().add(a.clone().sub(b).setLength(L * 0.25))); pl[s] = pts; R[s] = L * 0.3; RM[s] = L * 0.6;
    }
    const v = new THREE.Vector3(), q = new THREE.Vector3(), dd = [0, 0, 0];
    const dist = (p, pts) => { let d = 1e9; for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], ab = q.copy(pts[k + 1]).sub(a), t = clamp(_vs.copy(p).sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-12), 0, 1); d = Math.min(d, _vs.copy(p).sub(a).addScaledVector(ab, -t).length()); } return d; };
    const cmp = ['getX', 'getY', 'getZ', 'getW'], set = ['setX', 'setY', 'setZ', 'setW'];
    for (let i = 0; i < si.count; i++) {
      let cambio = false, hd = 0; dd[1] = dd[2] = -1;
      for (let k = 0; k < 4; k++) if (esCab[si[cmp[k]](i)]) hd += sw[cmp[k]](i);
      for (let k = 0; k < 4; k++) {
        const w = sw[cmp[k]](i); if (w <= 0) continue; const s = side[si[cmp[k]](i)]; if (!s || !pl[s]) continue;
        if (dd[s] < 0) { v.fromBufferAttribute(pos, i).applyMatrix4(sm.bindMatrix); dd[s] = dist(v, pl[s]); }
        if (dd[s] > (hd >= 0.35 ? R[s] : RM[s])) { sw[set[k]](i, 0); cambio = true; }
      }
      if (!cambio) continue;
      let sum = 0; for (let k = 0; k < 4; k++) sum += sw[cmp[k]](i);
      if (sum < 1e-4) { sw.setX(i, 1); si.setX(i, bones.indexOf(B.head || B.neck || B.hips)); sw.setY(i, 0); sw.setZ(i, 0); sw.setW(i, 0); continue; }
      for (let k = 0; k < 4; k++) sw[set[k]](i, sw[cmp[k]](i) / sum);
    }
    sw.needsUpdate = true; si.needsUpdate = true;
  });
}
// pose de descanso (brazos caídos) para los modelos que no traen el clip «hablar»: un clip de un cuadro armado apuntando los huesos
function clipReposo(m, B) {
  if (!B.leftarm || !B.rightarm || !B.leftforearm || !B.rightforearm) return null;
  m.updateMatrixWorld(true);
  const cx = (B.hips || B.spine || m).getWorldPosition(new THREE.Vector3()).x, orig = new Map(), tracks = [];
  for (const [a, b, fx, fz] of [['leftarm', 'leftforearm', 0.3, 0.05], ['leftforearm', 'lefthand', 0.16, 0.16], ['rightarm', 'rightforearm', 0.3, 0.05], ['rightforearm', 'righthand', 0.16, 0.16]]) {
    const ha = B[a], hb = B[b]; if (!ha || !hb) continue;
    if (!orig.has(ha)) orig.set(ha, ha.quaternion.clone());
    const sx = Math.sign(ha.getWorldPosition(_vs).x - cx) || 1;
    apuntarHueso(m, ha, hb, new THREE.Vector3(sx * fx, -1, fz).normalize());
  }
  for (const [h, q0] of orig) { tracks.push(new THREE.QuaternionKeyframeTrack(h.uuid + '.quaternion', [0], h.quaternion.toArray())); h.quaternion.copy(q0); }
  m.updateMatrixWorld(true);
  return tracks.length ? new THREE.AnimationClip('reposo', -1, tracks) : null;
}
function prepararModelo(model) {
  model.traverse((o) => {
    if (!o.isMesh) return;
    const cara = o.name.startsWith('cara_');
    if (!cara) try { suavizarNormales(o.geometry); } catch { /* geometría rara: queda como venía */ }
    o.castShadow = !cara; o.receiveShadow = false; o.frustumCulled = false;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => {
      if (!mt) return;
      if (mt.envMapIntensity !== undefined) mt.envMapIntensity = 0.75;
      for (const k of ['map', 'emissiveMap']) if (mt[k]) mt[k].anisotropy = 4;
      if (cara) { mt.depthWrite = false; mt.polygonOffset = true; mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -2; o.renderOrder = 2; }
    });
  });
}

// ---------------------------------------------------------------- íconos de emoción sobre la cabeza (dibujados a mano en un atlas)
const EMOTES = ['corazon', 'estrella', 'gota', 'exclamacion', 'nube', 'nota', 'espiral', 'brillos'];
function atlasEmotes() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  const borde = (fill, stroke, lw = 7) => { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); g.fillStyle = fill; g.fill(); };
  const brillo = (x, y, rx, ry, a = -0.6) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); g.restore(); };
  // 0 corazón
  g.save(); g.translate(64, 66); g.beginPath(); g.moveTo(0, 42); g.bezierCurveTo(-58, 6, -46, -44, 0, -20); g.bezierCurveTo(46, -44, 58, 6, 0, 42); g.closePath(); borde('#ff5d8f', '#b42f5e'); brillo(-22, -14, 10, 6); g.restore();
  // 1 estrella
  g.save(); g.translate(192, 68); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 22 : 50; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); borde('#ffd23c', '#c98a00'); brillo(-12, -16, 8, 5); g.restore();
  // 2 gota de sudor
  g.save(); g.translate(320, 70); g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(20, -14, 34, 4, 34, 18); g.arc(0, 18, 34, 0, Math.PI); g.bezierCurveTo(-34, 4, -20, -14, 0, -46); g.closePath(); borde('#8fd8ff', '#2f86c4'); brillo(-14, 10, 7, 12, 0.3); g.restore();
  // 3 exclamación
  g.save(); g.translate(448, 64); g.beginPath(); g.arc(0, 0, 50, 0, 7); borde('#ffd23c', '#c98a00'); g.fillStyle = '#e5392f'; g.beginPath(); g.roundRect(-10, -36, 20, 46, 9); g.fill(); g.beginPath(); g.arc(0, 26, 10, 0, 7); g.fill(); g.restore();
  // 4 nube triste con lluvia
  g.save(); g.translate(576, 56); g.beginPath(); g.arc(-22, 4, 22, Math.PI * 0.5, Math.PI * 1.5); g.arc(0, -12, 26, Math.PI, 0); g.arc(26, 2, 20, Math.PI * 1.5, Math.PI * 0.5); g.closePath(); borde('#b9c3d6', '#5d6a85'); g.strokeStyle = '#3e8fd6'; g.lineWidth = 6; g.lineCap = 'round'; for (const x of [-18, 2, 22]) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x - 5, 52); g.stroke(); } g.restore();
  // 5 nota musical
  g.save(); g.translate(704, 64); g.beginPath(); g.ellipse(-18, 28, 17, 13, -0.4, 0, 7); borde('#7a5cff', '#3c2a99'); g.beginPath(); g.roundRect(-6, -44, 9, 72, 4); g.fillStyle = '#3c2a99'; g.fill(); g.beginPath(); g.moveTo(0, -44); g.quadraticCurveTo(34, -34, 30, -6); g.quadraticCurveTo(22, -24, 0, -24); g.closePath(); g.fill(); g.restore();
  // 6 espiral (mareo)
  g.save(); g.translate(832, 64); g.beginPath(); for (let a = 0; a < 18; a += 0.2) { const r = 3 + a * 2.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.lineWidth = 9; g.strokeStyle = '#5d4a9c'; g.lineCap = 'round'; g.stroke(); g.restore();
  // 7 brillos (tres destellos de cuatro puntas)
  g.save(); g.translate(960, 64); const destello = (x, y, r, c) => { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y); g.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r); g.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y); g.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r); g.closePath(); borde(c, '#c98a00', 5); };
  destello(-10, 6, 40, '#ffd23c'); destello(30, -30, 20, '#fff2a8'); destello(32, 34, 15, '#ffe27a'); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / 8, 1); return t;
}

// ---------------------------------------------------------------- mascota
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _q4 = new THREE.Quaternion(), _e1 = new THREE.Euler();
function criaturaRedonda(id) {
  let h = 0; for (const c of String(id || 'x')) h = (h * 31 + c.charCodeAt(0)) % 360;
  const mC = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(h / 360, 0.6, 0.78), roughness: 0.6 });
  const mB = new THREE.MeshStandardMaterial({ color: 0xfff6ee, roughness: 0.7 }), mO = new THREE.MeshStandardMaterial({ color: 0x2a2140, roughness: 0.3 });
  const g = new THREE.Group(), sph = new THREE.SphereGeometry(0.5, 24, 16);
  const add = (geo, m, x, y, z, s = [1, 1, 1]) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(...s); o.castShadow = true; g.add(o); return o; };
  add(sph, mC, 0, 0.55, 0, [1, 0.95, 0.9]); add(sph, mB, 0, 0.45, 0.28, [0.7, 0.62, 0.5]);
  const ojo = new THREE.SphereGeometry(0.06, 10, 8); add(ojo, mO, -0.17, 0.72, 0.43); add(ojo, mO, 0.17, 0.72, 0.43);
  const ore = new THREE.ConeGeometry(0.16, 0.3, 12); add(ore, mC, -0.3, 1.05, 0.05).rotation.z = 0.35; add(ore, mC, 0.3, 1.05, 0.05).rotation.z = -0.35;
  return g;
}

class Mascota {
  constructor(J) {
    this.J = J; this.grupo = new THREE.Group(); this.cuerpo = new THREE.Group(); this.grupo.add(this.cuerpo);
    this.mixer = null; this.acc = {}; this.actual = null; this.base = 'reposo'; this.alto = 1; this.ancho = 0.6; this.t = rnd(0, 6);
    this.saltoT = 99; this.saltoH = 0; this.saltoD = 0.55; this.tristeT = 0; this.alegreT = 0; this.sorpT = 0; this.golpeT = 0;
    this.mira = null; this.miraPeso = 0; this.cab = null; this.cabPre = new THREE.Quaternion(); this.lookY = 0; this.lookX = 0;
    this.yaw = null; this.giroK = 7; this.inclX = 0; this.inclZ = 0; this.vivo = true; this.emT = 0; this.emD = 1; this.parpadeo = 0;
  }
  tiene(n) { return !!this.acc[n]; }
  play(nombre, { loop = true, fade = 0.2, vel = 1 } = {}) {
    const a = this.acc[nombre]; if (!a) return false;
    if (this.actual === a && loop && a.isRunning()) { a.setEffectiveTimeScale(vel); return true; }
    if (this.actual && this.actual !== a) this.actual.fadeOut(fade);
    a.reset().setEffectiveTimeScale(vel).setEffectiveWeight(1).setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = !loop; a.fadeIn(fade).play(); this.actual = a; this.actualNom = nombre;
    return true;
  }
  // vuelve al estado base (reposo o correr) con fundido
  volver(fade = 0.25) { if (this.base === 'correr' && this.acc.correr) this.play('correr', { fade, vel: this.velCorrer || 1 }); else this.play('reposo', { fade }); }
  reposo() { this.base = 'reposo'; this.alegreT = 0; this.volver(); }
  correr(on, vel = 1) {
    this.velCorrer = vel;
    if (on) { this.base = 'correr'; if (this.alegreT <= 0 && this.actualNom !== 'patear') this.play('correr', { vel, fade: 0.15 }); }
    else if (this.base === 'correr') { this.base = 'reposo'; if (this.alegreT <= 0 && this.actualNom === 'correr') this.play('reposo', { fade: 0.2 }); }
  }
  patear(vel = 1.25) { if (this.acc.patear) { this.alegreT = 0; this.play('patear', { loop: false, fade: 0.08, vel }); return this.acc.patear.getClip().duration / vel; } this.saltar(0.25); return 0.4; }
  saltar(h = 0.5, d = 0.55) { this.saltoT = 0; this.saltoH = h; this.saltoD = d; }
  emote(tipo, dur = 1.5) {
    const i = EMOTES.indexOf(tipo); if (i < 0 || !this.emo) return;
    this.emo.material.map.offset.x = i / 8; this.emT = dur; this.emD = dur;
  }
  festejar(dur = 2.4, emote) {
    this.alegreT = dur; this.tristeT = 0; this.saltar(0.38);
    this.emote(emote || pick(['corazon', 'estrella', 'nota', 'brillos']), Math.min(dur, 1.8));
    const bailes = Object.keys(this.acc).filter((k) => k.startsWith('baile') || k === 'oiia');
    const n = bailes.length && Math.random() < 0.75 ? pick(bailes) : 'saludar';
    this.play(n, { loop: true, fade: 0.18, vel: 1.1 });
  }
  lamentar(dur = 1.8) {
    this.tristeT = dur; this.alegreT = 0; this.emote(pick(['nube', 'gota']), Math.min(dur, 1.6));
    if (this.actualNom !== this.base) this.volver(0.2);
  }
  sorpresa() { this.sorpT = 0.6; this.saltar(0.22, 0.4); this.emote('exclamacion', 0.9); }
  golpeado() { this.golpeT = 0.7; this.emote('espiral', 1.2); }
  encarar(x, z) { const p = this.grupo.position; this.yaw = Math.atan2(x - p.x, z - p.z); }
  mirarA(v) { if (v) { if (!this.mira) this.mira = new THREE.Vector3(); this.mira.copy(v); } else this.mira = null; }
  update(dt, camara) {
    this.t += dt;
    if (this.cab && this.cabTocado) this.cab.quaternion.copy(this.cabPre);
    if (this.mixer) this.mixer.update(dt);
    if (this.alegreT > 0) { this.alegreT -= dt; if (this.alegreT <= 0) this.volver(0.3); }
    if (this.yaw != null) this.grupo.rotation.y = angDamp(this.grupo.rotation.y, this.yaw, this.giroK, dt);
    const c = this.cuerpo;
    let y = 0, sy = 1 + Math.sin(this.t * 2.4) * 0.014, sx = 1 - Math.sin(this.t * 2.4) * 0.006, rx = this.inclX, rz = this.inclZ + Math.sin(this.t * 0.9) * 0.012, ry = 0;
    if (this.saltoT < 1) {
      this.saltoT = Math.min(1, this.saltoT + dt / this.saltoD);
      const s = this.saltoT; y = 4 * s * (1 - s) * this.saltoH;
      if (s < 0.1) { sy *= 0.86; sx *= 1.08; } else if (s < 0.5) { sy *= 1.06; sx *= 0.96; } else if (s > 0.92) { sy *= 0.9; sx *= 1.06; }
    }
    if (this.alegreT > 0 && this.saltoT >= 1 && !this.mixer && this.alegreT > 0.3) this.saltar(0.25, 0.4);
    if (this.tristeT > 0) { this.tristeT -= dt; const k = Math.min(1, this.tristeT * 1.6) * Math.min(1, (1.8 - this.tristeT) * 6 + 0.2); rx += 0.32 * k; sy *= 1 - 0.07 * k; ry += Math.sin(this.t * 9) * 0.22 * k; }
    if (this.sorpT > 0) { this.sorpT -= dt; const k = this.sorpT / 0.6; sy *= 1 + 0.08 * k; rx -= 0.18 * k; }
    if (this.golpeT > 0) { this.golpeT -= dt; const k = this.golpeT / 0.7; rz += Math.sin(this.t * 30) * 0.18 * k; sy *= 1 - 0.12 * k; sx *= 1 + 0.08 * k; }
    c.position.y = y; c.scale.set(sx, sy, sx); c.rotation.set(rx, ry, rz);
    // la cabeza mira la acción (sobre el clip, en el marco de la mascota)
    const quiere = this.mira && this.alegreT <= 0 && this.tristeT <= 0;
    this.miraPeso = damp(this.miraPeso, quiere ? 1 : 0, 5, dt);
    if (this.mira) {
      this.grupo.updateMatrixWorld(true);
      (this.cab || this.modelo).getWorldPosition(_v1); if (!this.cab) _v1.y += this.alto * 0.7 * this.grupo.scale.y;
      _v2.copy(this.mira).sub(_v1); this.grupo.getWorldQuaternion(_q1); _q2.copy(_q1).invert(); _v2.applyQuaternion(_q2);
      this.lookY = damp(this.lookY, clamp(Math.atan2(_v2.x, _v2.z), -1.05, 1.05), 7, dt);
      this.lookX = damp(this.lookX, clamp(Math.atan2(_v2.y, Math.hypot(_v2.x, _v2.z)), -0.5, 0.45), 7, dt);
    }
    const w = this.miraPeso;
    if (this.cab && w > 0.01) {
      this.cabPre.copy(this.cab.quaternion); this.cabTocado = true;
      _e1.set(-this.lookX * w * 0.8, this.lookY * w * 0.85, 0, 'YXZ'); _q3.setFromEuler(_e1);
      this.cab.getWorldQuaternion(_q4); _q4.premultiply(_q2).premultiply(_q3).premultiply(_q1);
      this.cab.parent.getWorldQuaternion(_q3).invert(); this.cab.quaternion.copy(_q3.multiply(_q4));
    } else { this.cabTocado = false; if (!this.cab && w > 0.01) c.rotation.y += this.lookY * w * 0.45; }
    // emoción flotante
    if (this.emo) {
      if (this.emT > 0) {
        this.emT -= dt; const k = 1 - this.emT / this.emD;
        const s = (k < 0.15 ? rebote(k / 0.15) : k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1) * 0.42 * Math.max(0.6, this.alto);
        this.emo.visible = true; this.emo.scale.set(s, s, s); this.emo.position.y = this.alto * 1.08 + y + 0.18 + k * 0.18 + Math.sin(this.t * 5) * 0.03;
        this.emo.material.rotation = Math.sin(this.t * 6) * 0.12;
      } else this.emo.visible = false;
    }
    if (this.sombra) { const k = clamp(1 - y * 1.4, 0.3, 1); this.sombra.material.opacity = this.sombraOp * k; this.sombra.scale.setScalar(this.ancho * 1.5 * (0.75 + 0.25 * k)); }
  }
}

function ajustarModelo(raiz, alto) {
  raiz.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raiz), size = box.getSize(new THREE.Vector3());
  const k = Math.min(alto / Math.max(1e-4, size.y), (alto * 1.25) / Math.max(1e-4, size.x, size.z));
  raiz.scale.multiplyScalar(k); raiz.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(raiz), c = b2.getCenter(new THREE.Vector3()), s2 = b2.getSize(new THREE.Vector3());
  raiz.position.x -= c.x; raiz.position.z -= c.z; raiz.position.y -= b2.min.y;
  return { alto: s2.y, ancho: Math.max(s2.x, s2.z) };
}

// ---------------------------------------------------------------- renderer único (se reutiliza entre juegos; se libera si no se juega por un rato)
let RU = null, RUsoltar = 0;
// En la app se usa el MISMO render de la casa (globalThis.__jbRenderer): dos contextos WebGL a la vez en el celu
// hacen que el sistema mate uno (la casa quedaba en blanco y el juego no arrancaba). La app guarda y restaura su estado.
function liberarRenderer() {
  if (!RU) return; const r = RU; RU = null;
  try { r.envRT.dispose(); if (!r.externo) { r.renderer.dispose(); r.renderer.forceContextLoss(); } } catch { /* nada */ }
  if (!r.externo) r.renderer.domElement.remove();
}
function obtenerRenderer() {
  clearTimeout(RUsoltar);
  const ext = globalThis.__jbRenderer && !globalThis.__jbRenderer.getContext().isContextLost() ? globalThis.__jbRenderer : null;
  if (RU && RU.externo !== !!ext) liberarRenderer();
  if (RU && RU.renderer.getContext().isContextLost()) liberarRenderer();
  if (!RU) {
    const dpr = window.devicePixelRatio || 1;
    const renderer = ext || new THREE.WebGLRenderer({ antialias: dpr < 2.5, powerPreference: 'high-performance', stencil: false });
    renderer.setRenderTarget(null);
    const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment(), envRT = pm.fromScene(room, 0.04);
    room.dispose(); pm.dispose(); renderer.setRenderTarget(null);
    RU = { renderer, env: envRT.texture, envRT, externo: !!ext };
    if (!ext) renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (RU && RU.renderer === renderer) RU = null; });
  }
  const r = RU.renderer; // lo que cada partida necesita (el de la casa lo deja distinto)
  r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.autoClear = true;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = true;
  return RU;
}

// ---------------------------------------------------------------- núcleo de cada partida
export async function crearBase({ contenedor, mascota, sonido = true, id = 'juego', titulo = '', ayuda = '', gesto = 'tocar', fov = 45,
  plataFn = (p) => Math.round(p / 3), metas = [15, 40, 80], exposicion = 1.05, chips = [], sombraMapa = 1024 }) {
  const W = contenedor.clientWidth || 390, H = contenedor.clientHeight || 844;
  contenedor.replaceChildren();
  if (getComputedStyle(contenedor).position === 'static') contenedor.style.position = 'relative'; // OJO: no pisar un absolute del CSS (#jbox quedaba con alto 0)
  contenedor.style.overflow = 'hidden'; contenedor.style.touchAction = 'none';

  const ru = obtenerRenderer(), renderer = ru.renderer;
  const PF = globalThis.__jbPerfil || {}; // la prueba del celular que hace la app al arrancar
  let pr = Math.min(window.devicePixelRatio || 1, PF.prMax || 2);
  if (PF.sombra) sombraMapa = Math.min(sombraMapa, PF.sombra);
  renderer.setPixelRatio(pr); renderer.setSize(W, H); renderer.toneMappingExposure = exposicion;
  renderer.setClearColor(0x9fc3ff, 1);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;visibility:visible;touch-action:none'; // visible: la casa oculta su #gl durante el juego y este canvas es el mismo
  contenedor.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fc3ff);
  scene.environment = ru.env;
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 260);
  const hemi = new THREE.HemisphereLight(0xfff3e0, 0xb7c4e6, 0.95);
  const sol = new THREE.DirectionalLight(0xffe1b8, 2.7);
  sol.castShadow = true; sol.shadow.mapSize.set(sombraMapa, sombraMapa); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.025;
  scene.add(hemi, sol, sol.target);

  // ---- HUD
  const root = document.createElement('div'); root.className = 'jb3-root';
  root.innerHTML = `<style>${CSS}</style>
    <div class="jb3-pill jb3-score">${ICO.estrella}<b data-k="p">0</b></div>
    <div class="jb3-pill jb3-reloj" data-k="rl">${ICO.reloj}<b data-k="tm">0:00</b></div>
    <div class="jb3-ronda" data-k="rd"></div>
    <div class="jb3-vidas" data-k="vd"></div>
    <div class="jb3-combo" data-k="cb"></div>
    <div class="jb3-barra" data-k="br"><i></i></div>
    <div class="jb3-banner" data-k="bn"><b></b><small></small></div>
    <div class="jb3-ayuda" data-k="ay"></div>
    <div class="jb3-flash" data-k="fl"></div><div class="jb3-blanco" data-k="bl"></div>
    <button class="jb3-x" aria-label="Salir">${ICO.x}</button>
    <div class="jb3-fade" data-k="fd"></div>`;
  contenedor.appendChild(root);
  const q = (k) => root.querySelector(`[data-k="${k}"]`);

  const J = {
    THREE, renderer, scene, camera, canvas, W, H, hemi, sol, root, id,
    t: 0, jugando: false, terminado: false, puntos: 0, pets: [], post: null, msFrame: 0,
    escala: 1, introK: 1, metas, pr, cam: { p: V3(0, 3, 8), m: V3(0, 1, 0), roll: 0 }, fovExtra: 0,
  };
  contenedor._j3 = J;
  const escuchas = [], timers = new Set(), tareas = [];
  J.escuchar = (tg, ev, fn, o) => { tg.addEventListener(ev, fn, o); escuchas.push([tg, ev, fn, o]); };
  J.timeout = (fn, ms) => { const h = setTimeout(() => { timers.delete(h); if (!J.cerrado) fn(); }, ms); timers.add(h); return h; };
  J.cadaCuadro = (fn) => { tareas.push(fn); return fn; };
  J.audio = J.sfx = crearAudio(!!sonido);
  const sfx = J.sfx;

  // cámara lenta, empujón de zoom y sacudón
  let slowT = 0, slowE = 1, zT = 0, zD = 1, zA = 0, shM = 0, shT = 0, shD = 0.3;
  J.lento = (esc = 0.3, dur = 0.6) => { slowT = dur; slowE = esc; };
  J.zoom = (grados = 6, dur = 0.7) => { zA = grados; zD = dur; zT = dur; };
  J.sacudir = (m = 0.15, d = 0.32) => { if (m >= shM * (shT / shD) - 1e-3) { shM = m; shT = d; shD = d; } };

  // ---- viento compartido (pasto, hojas, banderines): se suma en el vértice, sin costo de CPU
  J.uTiempo = { value: 0 };
  J.viento = (mat, { amp = 0.08, frec = 1.6, eje = 'y', min = 0, signo = 1 } = {}) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uVT = J.uTiempo;
      sh.vertexShader = 'uniform float uVT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 wp = modelMatrix[3].xyz;
        #ifdef USE_INSTANCING
        wp += instanceMatrix[3].xyz;
        #endif
        float hh = max(${signo < 0 ? '-' : ''}position.${eje} - ${min.toFixed(3)}, 0.0) * ${amp.toFixed(4)};
        float ww = sin(uVT * ${frec.toFixed(3)} + wp.x * 0.7 + wp.z * 0.45) + 0.45 * sin(uVT * ${(frec * 2.3).toFixed(3)} + wp.x * 1.9 - wp.z);
        transformed.x += ww * hh; transformed.z += cos(uVT * ${(frec * 0.8).toFixed(3)} + wp.z * 0.6 + wp.x * 0.3) * hh * 0.6; }`);
    };
    mat.customProgramCacheKey = () => `viento${amp}_${frec}_${eje}_${min}_${signo}`;
    return mat;
  };

  // ---- materiales y utilidades
  J.mat = (color, rough = 0.65, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: 0.6, ...extra });
  J.malla = (geo, mat, x = 0, y = 0, z = 0, { cast = true, recv = true, padre = scene } = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; if (padre) padre.add(m); return m; };
  J.canvasTex = (w, h, fn, { rep = null, srgb = true } = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const tx = new THREE.CanvasTexture(c); if (srgb) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]); }
    return tx;
  };
  let texPunto = null;
  J.puntoTex = () => texPunto || (texPunto = J.canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }));
  let texSombra = null;
  J.sombraTex = () => texSombra || (texSombra = J.canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(20,20,45,.85)'); gr.addColorStop(0.45, 'rgba(20,20,45,.5)'); gr.addColorStop(1, 'rgba(20,20,45,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }, { srgb: false }));
  const geoPlanoSuelo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  // sombra de contacto (mancha suave bajo lo que toca el piso)
  J.sombraBlob = (radio = 0.5, op = 0.5, padre = scene) => {
    const m = new THREE.Mesh(geoPlanoSuelo, new THREE.MeshBasicMaterial({ map: J.sombraTex(), transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
    m.scale.setScalar(radio * 2); m.renderOrder = 1; m.position.y = 0.012; padre.add(m); return m;
  };
  // muchas sombras de contacto fijas en 1 draw call
  J.sombrasFijas = (lista, op = 0.42) => {
    const m = new THREE.InstancedMesh(geoPlanoSuelo, new THREE.MeshBasicMaterial({ map: J.sombraTex(), transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }), Math.max(1, lista.length));
    const d = new THREE.Object3D();
    lista.forEach((o, i) => { d.position.set(o.x, (o.y || 0) + 0.011, o.z); d.rotation.set(0, o.ry || 0, 0); d.scale.set(o.r * 2 * (o.sx || 1), 1, o.r * 2 * (o.sz || 1)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.renderOrder = 1; m.frustumCulled = false; scene.add(m); return m;
  };
  J.niebla = (color, cerca, lejos) => { scene.fog = new THREE.Fog(color, cerca, lejos); };
  J.sombra = (cx, cy, cz, medio = 8, lejos = 40, dir = [4, 10, 5]) => {
    sol.target.position.set(cx, cy, cz); sol.position.set(cx + dir[0], cy + dir[1], cz + dir[2]);
    const c = sol.shadow.camera; c.left = -medio; c.right = medio; c.top = medio; c.bottom = -medio; c.near = 0.5; c.far = lejos; c.updateProjectionMatrix();
  };

  // ---- cielo: domo con degradado de 3 colores, halo del sol, estrellas de noche (1 draw call, sin texturas)
  J.cielo = ({ arriba = 0x6fb4ff, medio = 0xcfe8ff, abajo = 0xfff0dc, sol: dirSol = [0.5, 0.35, -0.8], solColor = 0xfff1c2, halo = 0xffd9a0, noche = 0, discoSol = 1 } = {}) => {
    const raw = (h) => new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace);
    const u = { cA: { value: raw(arriba) }, cM: { value: raw(medio) }, cB: { value: raw(abajo) }, cS: { value: raw(solColor) }, cH: { value: raw(halo) }, sol: { value: new THREE.Vector3(...dirSol).normalize() }, noche: { value: noche }, disco: { value: discoSol }, t: J.uTiempo };
    const mat = new THREE.ShaderMaterial({
      uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
      fragmentShader: `varying vec3 vD; uniform vec3 cA,cM,cB,cS,cH,sol; uniform float noche,t,disco;
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        void main(){
          vec3 d = normalize(vD); float y = d.y;
          vec3 c = y > 0.0 ? mix(cM, cA, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(cM, cB, clamp(-y * 2.2, 0.0, 1.0));
          float s = max(dot(d, normalize(sol)), 0.0);
          c += cH * (pow(s, 5.0) * 0.32 + pow(s, 36.0) * 0.4) * (1.0 - noche * 0.6);
          c = mix(c, cS, smoothstep(0.9968, 0.9986, s) * disco);
          if (noche > 0.001 && y > 0.0) { vec2 g = floor(vec2(atan(d.z, d.x) * 95.0, y * 150.0)); float r = h21(g); float tw = 0.55 + 0.45 * sin(t * 2.2 + r * 40.0); c += vec3(step(0.985, r) * tw) * noche * smoothstep(0.02, 0.3, y); }
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 14), mat); dome.frustumCulled = false; dome.renderOrder = -10;
    scene.add(dome); scene.background = null;
    J.cadaCuadro(() => { dome.position.copy(camera.position); });
    const tmp = new THREE.Color();
    const api = {
      u,
      colores(a, m, b, k = 1, a2, m2, b2) {
        if (a2 == null) { u.cA.value.setHex(a, THREE.LinearSRGBColorSpace); u.cM.value.setHex(m, THREE.LinearSRGBColorSpace); u.cB.value.setHex(b, THREE.LinearSRGBColorSpace); return; }
        u.cA.value.setHex(a, THREE.LinearSRGBColorSpace).lerp(tmp.setHex(a2, THREE.LinearSRGBColorSpace), k);
        u.cM.value.setHex(m, THREE.LinearSRGBColorSpace).lerp(tmp.setHex(m2, THREE.LinearSRGBColorSpace), k);
        u.cB.value.setHex(b, THREE.LinearSRGBColorSpace).lerp(tmp.setHex(b2, THREE.LinearSRGBColorSpace), k);
      },
      noche(v) { u.noche.value = v; },
    };
    J.cieloApi = api; return api;
  };

  // ---- ambiente: nieve, polen, luciérnagas, lluvia suave (un solo Points que se recicla en el lugar)
  J.ambiente = ({ n = 80, centro = [0, 3, 0], caja = [10, 6, 10], color = 0xffffff, tam = 0.12, caida = 0.8, deriva = 0.3, brillo = false, seguirCamara = false, opacidad = 0.9 } = {}) => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), fase = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-0.5, 0.5) * caja[0]; pos[i * 3 + 1] = rnd(-0.5, 0.5) * caja[1]; pos[i * 3 + 2] = rnd(-0.5, 0.5) * caja[2]; fase[i] = rnd(0, 6.28); }
    const at = new THREE.BufferAttribute(pos, 3); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', at);
    const m = new THREE.PointsMaterial({ color, size: tam, map: J.puntoTex(), transparent: true, opacity: opacidad, depthWrite: false, sizeAttenuation: true, blending: brillo ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false, fog: !brillo });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.position.set(...centro); pts.userData.op = opacidad; scene.add(pts);
    let tt = 0; const hx = caja[0] / 2, hy = caja[1] / 2, hz = caja[2] / 2;
    J.cadaCuadro((dt) => {
      tt += dt;
      if (seguirCamara) pts.position.set(camera.position.x + centro[0], camera.position.y + centro[1], camera.position.z + centro[2]);
      for (let i = 0; i < n; i++) {
        let y = pos[i * 3 + 1] - caida * dt * (0.6 + (i % 5) * 0.2);
        let x = pos[i * 3] + Math.sin(tt * 0.7 + fase[i]) * deriva * dt, z = pos[i * 3 + 2] + Math.cos(tt * 0.5 + fase[i]) * deriva * dt;
        if (caida >= 0 ? y < -hy : y > hy) y = caida >= 0 ? hy : -hy;
        if (x > hx) x -= caja[0]; if (x < -hx) x += caja[0]; if (z > hz) z -= caja[2]; if (z < -hz) z += caja[2];
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
      at.needsUpdate = true; if (brillo) m.opacity = pts.userData.op * (0.7 + Math.sin(tt * 2) * 0.3);
    });
    return pts;
  };

  // ---- partículas
  const geoConf = new THREE.PlaneGeometry(1, 0.62), geoChis = new THREE.OctahedronGeometry(1, 0), geoNube = new THREE.IcosahedronGeometry(1, 1), geoEst = geoEstrella(1, 0.45, 0.25);
  const confeti = new Particulas(scene, geoConf, 240), chispas = new Particulas(scene, geoChis, 220, { aditivo: true }), nubecitas = new Particulas(scene, geoNube, 90, { transparente: true, opacity: 0.6, crece: true });
  const estrellitas = new Particulas(scene, geoEst, 60), gotas = new Particulas(scene, geoNube, 120, { transparente: true, opacity: 0.8 });
  const PAL = [0xff6b9a, 0xffd23c, 0x3ccf5b, 0x5fd0ff, 0xa98bff, 0xff9b4a, 0xffffff];
  J.confeti = (pos, n = 40, o = {}) => confeti.emitir(pos, n, { colores: PAL, vel: 5, vida: 1.8, tam: 0.15, grav: 6, arrastre: 1.4, giro: 12, ...o });
  J.chispas = (pos, n = 10, o = {}) => chispas.emitir(pos, n, { colores: [0xfff2a8, 0xffffff, 0xffd36b], vel: 2.6, vida: 0.6, tam: 0.06, grav: 2, ...o });
  J.polvo = (pos, n = 6, o = {}) => nubecitas.emitir(pos, n, { colores: [0xf3e6d2, 0xe6d3b8, 0xffffff], vel: 1.1, vida: 0.8, tam: 0.16, grav: -0.4, arrastre: 2.4, spread: 0.12, ...o });
  J.estrellitas = (pos, n = 8, o = {}) => estrellitas.emitir(pos, n, { colores: [0xffd23c, 0xffe98a, 0xfff6c8], vel: 3.2, vida: 1.1, tam: 0.1, grav: 5, giro: 10, ...o });
  J.gotas = (pos, n = 10, o = {}) => gotas.emitir(pos, n, { colores: [0xbfe8ff, 0x8fd2ff, 0xffffff], vel: 2.8, vida: 0.7, tam: 0.05, grav: 11, arrastre: 0.3, ...o });
  J.estela = (pos, color = 0xffffff, tam = 0.06, vida = 0.35) => chispas.emitir(pos, 1, { colores: [color], vel: 0.15, vida, tam, grav: 0, arrastre: 3 });

  // ---- ondas expansivas (pool fijo)
  const gOnda = new THREE.RingGeometry(0.8, 1, 40);
  const ondas = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(gOnda, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return { m, t: 1, d: 1, r: 1 }; });
  let ok_ = 0;
  J.onda = (pos, { color = 0xffffff, r = 1.2, dur = 0.5, suelo = false } = {}) => {
    const o = ondas[ok_]; ok_ = (ok_ + 1) % ondas.length;
    o.m.position.copy(pos); o.m.material.color.setHex(color); o.t = 0; o.d = dur; o.r = r; o.m.visible = true;
    if (suelo) o.m.rotation.set(-Math.PI / 2, 0, 0); else o.m.quaternion.copy(camera.quaternion);
  };
  J.cadaCuadro((dt) => { for (const o of ondas) { if (!o.m.visible) continue; o.t += dt / o.d; if (o.t >= 1) { o.m.visible = false; continue; } const k = 1 - (1 - o.t) * (1 - o.t); o.m.scale.setScalar(Math.max(0.01, o.r * k)); o.m.material.opacity = 0.9 * (1 - o.t); } });

  // ---- estela en cinta (mira a la cámara, se afina y se desvanece; buffers fijos)
  J.cinta = ({ n = 18, ancho = 0.12, color = 0xffffff, opacidad = 0.85, aditiva = false } = {}) => {
    const pos = new Float32Array(n * 6), col = new Float32Array(n * 8), idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setIndex(idx);
    const pa = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), ca = new THREE.BufferAttribute(col, 4);
    g.setAttribute('position', pa); g.setAttribute('color', ca);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: aditiva ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.frustumCulled = false; scene.add(m);
    const hist = Array.from({ length: n }, () => new THREE.Vector3()), tg = new THREE.Vector3(), tc = new THREE.Vector3(), sd = new THREE.Vector3(), cc = new THREE.Color();
    let vis = 0;
    const api = {
      mesh: m,
      color(hex, op = opacidad) { cc.setHex(hex); for (let i = 0; i < n; i++) { const k = 1 - i / (n - 1); for (let s = 0; s < 2; s++) { const o = (i * 2 + s) * 4; col[o] = cc.r; col[o + 1] = cc.g; col[o + 2] = cc.b; col[o + 3] = k * k * op; } } ca.needsUpdate = true; },
      reset(p) { for (const h of hist) h.copy(p); vis = 0; },
      paso(p, activo = true) {
        for (let i = n - 1; i > 0; i--) hist[i].copy(hist[i - 1]); hist[0].copy(p);
        vis = activo ? Math.min(1, vis + 0.25) : Math.max(0, vis - 0.08);
        for (let i = 0; i < n; i++) {
          const a = hist[i], b = hist[Math.min(n - 1, i + 1)], c = hist[Math.max(0, i - 1)];
          tg.copy(c).sub(b); if (tg.lengthSq() < 1e-8) tg.set(0, 1, 0);
          tc.copy(camera.position).sub(a); sd.crossVectors(tg, tc); const l = sd.length() || 1;
          const w = ancho * (1 - i / n) * vis / l;
          pos[i * 6] = a.x + sd.x * w; pos[i * 6 + 1] = a.y + sd.y * w; pos[i * 6 + 2] = a.z + sd.z * w;
          pos[i * 6 + 3] = a.x - sd.x * w; pos[i * 6 + 4] = a.y - sd.y * w; pos[i * 6 + 5] = a.z - sd.z * w;
        }
        pa.needsUpdate = true;
      },
    };
    api.color(color); return api;
  };

  // ---- HUD
  let pAnt = 0;
  J.hud = {
    puntos(v) { const e = q('p'); e.textContent = v; if (v !== pAnt) { const p = e.parentNode; p.classList.add('pop'); setTimeout(() => p.classList.remove('pop'), 140); } pAnt = v; },
    ronda(v) { const e = q('rd'); e.style.display = v ? 'block' : 'none'; if (v) e.textContent = v; },
    ayuda(v, ms = 2600) { const e = q('ay'); e.textContent = v || ''; e.classList.toggle('on', !!v); clearTimeout(J._ayT); if (v && ms) J._ayT = J.timeout(() => e.classList.remove('on'), ms); },
    vidas(n, max) {
      const e = q('vd');
      if (max != null && e.children.length !== max) e.innerHTML = ICO.corazon.repeat(max);
      e.style.display = e.children.length ? 'flex' : 'none';
      [...e.children].forEach((c, i) => { const off = i >= n; if (off && !c.classList.contains('off')) { c.classList.add('duele'); setTimeout(() => c.classList.remove('duele'), 500); } c.classList.toggle('off', off); });
    },
    combo(n, txt) { const e = q('cb'); if (!n || n < 2) { e.classList.remove('on'); return; } e.innerHTML = `<small>${txt || 'Combo'}</small>x${n}`; e.classList.add('on', 'pop'); setTimeout(() => e.classList.remove('pop'), 130); },
    barra(f, urge) { const e = q('br'); e.style.display = f == null ? 'none' : 'block'; if (f != null) { e.firstChild.style.transform = `scaleX(${clamp(f, 0, 1).toFixed(3)})`; e.classList.toggle('urge', !!urge); } },
    ocultar() { root.querySelectorAll('.jb3-pill:not(.jb3-x),.jb3-ronda,.jb3-vidas,.jb3-combo,.jb3-barra').forEach((e) => { e.style.opacity = '0'; }); },
  };
  J.banner = (txt, { sub = '', color = '#fff', ms = 1300, y = J.bannerY || '30%' } = {}) => {
    const e = q('bn'); e.classList.remove('go'); void e.offsetWidth; e.style.top = y;
    e.firstChild.textContent = txt; e.firstChild.style.color = color; e.lastChild.textContent = sub; e.style.animationDuration = ms + 'ms'; e.classList.add('go');
  };
  J.flash = (color = 'rgba(255,60,90,.75)') => { const e = q('fl'); e.style.setProperty('--c', color); e.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.remove('on'))); };
  J.blanco = () => { const e = q('bl'); e.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.remove('on'))); };
  const nums = Array.from({ length: 14 }, () => { const e = document.createElement('div'); e.className = 'jb3-num'; root.appendChild(e); return e; });
  let nk = 0; const tmpN = new THREE.Vector3();
  J.flota = (pos, txt, { color = '#fff', size = 26 } = {}) => {
    const e = nums[nk]; nk = (nk + 1) % nums.length;
    let x, y;
    if (pos.isVector3) { tmpN.copy(pos).project(camera); x = ((tmpN.x + 1) / 2) * J.W; y = ((1 - tmpN.y) / 2) * J.H; } else { x = pos.x; y = pos.y; }
    e.classList.remove('go'); void e.offsetWidth;
    e.textContent = txt; e.style.color = color; e.style.fontSize = size + 'px';
    e.style.left = clamp(x, 44, J.W - 44) + 'px'; e.style.top = clamp(y, 110, J.H - 70) + 'px'; e.classList.add('go');
  };
  J.setPuntos = (n) => { J.puntos = Math.max(0, Math.round(n)); J.hud.puntos(J.puntos); };
  J.sumar = (n) => J.setPuntos(J.puntos + n);

  // reloj de partida: HUD, tic en los últimos 5 segundos y aviso al terminar
  let relojT = 0, relojTot = 0, relojFn = null, relojMostrado = -1;
  const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  J.reloj = (seg, alFin) => { relojT = relojTot = seg; relojFn = alFin; q('rl').style.display = 'flex'; q('tm').textContent = fmt(seg); };
  J.sumarTiempo = (s) => { relojT += s; relojMostrado = -1; };
  J.tiempoRestante = () => relojT;

  // ---- entrada táctil (con velocidad del gesto)
  const H_ = { down: null, move: null, up: null, tap: null };
  let ptr = null;
  const posP = (e) => { const r = canvas.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * J.W, y = ((e.clientY - r.top) / r.height) * J.H; return { x, y, nx: (x / J.W) * 2 - 1, ny: -((y / J.H) * 2 - 1) }; };
  const evento = (e, fin) => {
    const p = posP(e), now = e.timeStamp || performance.now();
    if (!fin) ptr.muestras.push([now, p.x, p.y]);
    while (ptr.muestras.length > 2 && now - ptr.muestras[0][0] > 110) ptr.muestras.shift();
    const a = ptr.muestras[0], b = ptr.muestras[ptr.muestras.length - 1], dts = Math.max(0.016, (b[0] - a[0]) / 1000), ok = ptr.muestras.length > 1 && now - b[0] < 150;
    const vx = ok ? (b[1] - a[1]) / dts : 0, vy = ok ? (b[2] - a[2]) / dts : 0, dx = p.x - ptr.sx, dy = p.y - ptr.sy;
    return { ...p, sx: ptr.sx, sy: ptr.sy, snx: ptr.snx, sny: ptr.sny, dx, dy, dist: Math.hypot(dx, dy), vx, vy, vel: Math.hypot(vx, vy), dur: now - ptr.t0, fin, px: ptr.px, py: ptr.py };
  };
  J.escuchar(canvas, 'pointerdown', (e) => {
    if (ptr || J.terminado) return;
    J.audio.init();
    const p = posP(e), t0 = e.timeStamp || performance.now();
    ptr = { id: e.pointerId, sx: p.x, sy: p.y, snx: p.nx, sny: p.ny, t0, px: p.x, py: p.y, muestras: [[t0, p.x, p.y]] };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* nada */ }
    if (J.jugando && H_.down) H_.down(evento(e));
  });
  J.escuchar(canvas, 'pointermove', (e) => { if (!ptr || e.pointerId !== ptr.id) return; const ev = evento(e); if (J.jugando && H_.move) H_.move(ev); ptr.px = ev.x; ptr.py = ev.y; });
  const soltar = (e) => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const ev = evento(e, true); ptr = null;
    if (!J.jugando) return;
    if (H_.up) H_.up(ev);
    if (H_.tap && ev.dist < 16 && ev.dur < 400) H_.tap(ev);
  };
  J.escuchar(canvas, 'pointerup', soltar); J.escuchar(canvas, 'pointercancel', soltar);
  J.escuchar(canvas, 'contextmenu', (e) => e.preventDefault());
  J.input = (h) => { Object.assign(H_, h); };
  J.arrastrando = () => !!ptr;
  const ray = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
  J.rayo = (p, y = 0, out = new THREE.Vector3()) => { plano.normal.set(0, 1, 0); plano.constant = -y; ndc.set(p.nx, p.ny); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plano, out) ? out : null; };
  J.rayoPlano = (p, normal, punto, out = new THREE.Vector3()) => { plano.setFromNormalAndCoplanarPoint(normal, punto); ndc.set(p.nx, p.ny); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(plano, out) ? out : null; };
  J.raycaster = (p) => { ndc.set(p.nx, p.ny); ray.setFromCamera(ndc, camera); return ray; };
  const tmpP = new THREE.Vector3();
  J.alPantalla = (v) => { tmpP.copy(v).project(camera); return { x: ((tmpP.x + 1) / 2) * J.W, y: ((1 - tmpP.y) / 2) * J.H, z: tmpP.z }; };

  // ---- mascota
  let atlas = null;
  J.cargarMascota = async ({ alto = 1.2, giro = 0, sombra = 0.5 } = {}) => {
    const pet = new Mascota(J); pet.alto = alto;
    let ok = false;
    if (mascota && mascota.glb) {
      try {
        const url = new URL('../../' + mascota.glb, import.meta.url).href;
        J.hud.ayuda('Llamando a ' + (mascota.nombre || 'tu JBuddy') + '...', 0);
        const gltf = await Promise.race([esSprite8(url) ? cargarSprite8(url) : new GLTFLoader().loadAsync(url), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 45000))]);
        J.hud.ayuda('');
        if (J.cerrado) return pet;
        const modelo = gltf.scene; prepararModelo(modelo);
        const B = huesosDe(modelo);
        if (B.head) suavizarClips(gltf.animations || [], modelo, B);
        if (B.leftarm) try { limpiarPesosBrazos(modelo, B); } catch { /* sin limpieza */ }
        const clips = [...(gltf.animations || [])];
        const habla = clips.find((c) => c.name === 'hablar');
        const rep = habla ? THREE.AnimationUtils.subclip(habla, 'reposo', 0, 1, 30) : clipReposo(modelo, B);
        if (rep) { rep.name = 'reposo'; clips.push(rep); }
        const pivote = new THREE.Group(); pivote.add(modelo); pivote.rotation.y = giro;
        const med = ajustarModelo(pivote, alto); pet.alto = med.alto; pet.ancho = med.ancho;
        pet.cuerpo.add(pivote); pet.modelo = pivote;
        pet.cab = B.head || null;
        if (!pet.cab) modelo.traverse((o) => { if (!pet.cab && /^cabeza$/i.test(o.name)) pet.cab = o; });
        if (clips.length) {
          pet.mixer = new THREE.AnimationMixer(modelo);
          clips.forEach((c) => { pet.acc[c.name] = pet.mixer.clipAction(c); });
          if (!pet.acc.reposo) pet.acc.reposo = pet.acc.hablar || pet.acc.saludar;
          pet.mixer.addEventListener('finished', (e) => { if (e.action === pet.actual) pet.volver(0.22); });
          pet.play('reposo', { fade: 0 });
        }
        ok = true;
      } catch (e) { J.hud.ayuda(''); console.warn('[jbuddys 3d] mascota sin GLB', e && e.message); }
    }
    if (!ok) { const g = criaturaRedonda(mascota && mascota.id); g.scale.setScalar(alto); pet.cuerpo.add(g); pet.modelo = g; pet.ancho = alto * 0.9; }
    if (sombra) { pet.sombra = J.sombraBlob(0.5, sombra, pet.grupo); pet.sombraOp = sombra; }
    if (!atlas) atlas = atlasEmotes();
    const tx = atlas.clone(); tx.needsUpdate = true;
    pet.emo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true, toneMapped: false, fog: false }));
    pet.emo.renderOrder = 20; pet.emo.visible = false; pet.emo.center.set(0.5, 0); pet.grupo.add(pet.emo);
    scene.add(pet.grupo); J.pets.push(pet);
    return pet;
  };

  // ---- física simple
  J.fis = {
    integrar(b, dt, g = -9.8) { b.v.y += g * dt; b.p.addScaledVector(b.v, dt); },
    rebotarSuelo(b, y = 0, rest = 0.5, fric = 0.2) {
      if (b.p.y - b.r < y) { b.p.y = y + b.r; const vy = b.v.y; if (b.v.y < 0) b.v.y *= -rest; if (Math.abs(b.v.y) < 0.6) b.v.y = 0; b.v.x *= 1 - fric; b.v.z *= 1 - fric; return -vy; }
      return 0;
    },
    friccion(b, k, dt) { const f = Math.exp(-k * dt); b.v.x *= f; b.v.z *= f; },
    esferas(a, b, rest = 0.8) {
      const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, d = Math.hypot(dx, dy, dz), m = a.r + b.r;
      if (d >= m || d < 1e-6) return 0;
      const nx = dx / d, ny = dy / d, nz = dz / d, ma = a.m || 1, mb = b.m || 1, ov = m - d;
      a.p.x -= (nx * ov * mb) / (ma + mb); a.p.y -= (ny * ov * mb) / (ma + mb); a.p.z -= (nz * ov * mb) / (ma + mb);
      b.p.x += (nx * ov * ma) / (ma + mb); b.p.y += (ny * ov * ma) / (ma + mb); b.p.z += (nz * ov * ma) / (ma + mb);
      const rv = (b.v.x - a.v.x) * nx + (b.v.y - a.v.y) * ny + (b.v.z - a.v.z) * nz;
      if (rv < 0) { const j = (-(1 + rest) * rv) / (1 / ma + 1 / mb); a.v.x -= (j * nx) / ma; a.v.y -= (j * ny) / ma; a.v.z -= (j * nz) / ma; b.v.x += (j * nx) / mb; b.v.y += (j * ny) / mb; b.v.z += (j * nz) / mb; }
      return Math.max(1e-3, -rv);
    },
    esferaCaja(b, min, max, rest = 0.5) {
      const cx = clamp(b.p.x, min.x, max.x), cy = clamp(b.p.y, min.y, max.y), cz = clamp(b.p.z, min.z, max.z);
      let dx = b.p.x - cx, dy = b.p.y - cy, dz = b.p.z - cz, d = Math.hypot(dx, dy, dz);
      if (d >= b.r) return 0;
      if (d < 1e-6) { dx = 0; dy = 1; dz = 0; d = 1; }
      const nx = dx / d, ny = dy / d, nz = dz / d, ov = b.r - d;
      b.p.x += nx * ov; b.p.y += ny * ov; b.p.z += nz * ov;
      const vn = b.v.x * nx + b.v.y * ny + b.v.z * nz;
      if (vn < 0) { b.v.x -= (1 + rest) * vn * nx; b.v.y -= (1 + rest) * vn * ny; b.v.z -= (1 + rest) * vn * nz; }
      return Math.max(1e-3, -vn);
    },
  };

  // ---- fin y limpieza
  let resolver; J.fin = new Promise((r) => { resolver = r; });
  let raf = 0, resultado = null;
  const mejorKey = `jbuddys.d3.${id}.mejor`;
  J.mejor = () => { try { return +localStorage.getItem(mejorKey) || 0; } catch { return 0; } };
  const guardarMejor = (n) => { try { localStorage.setItem(mejorKey, String(n)); } catch { /* nada */ } };

  function limpiar() {
    if (J.cerrado) return;
    J.cerrado = true; J.jugando = false;
    cancelAnimationFrame(raf);
    if (ro) ro.disconnect();
    escuchas.forEach(([t, ev, fn, o]) => t.removeEventListener(ev, fn, o)); escuchas.length = 0;
    timers.forEach(clearTimeout); timers.clear(); tareas.length = 0;
    J.pets.forEach((p) => { if (p.mixer) { p.mixer.stopAllAction(); p.mixer.uncacheRoot(p.mixer.getRoot()); } });
    const tx = new Set(), geos = new Set(), mats = new Set();
    scene.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
      if (o.isLight && o.shadow && o.shadow.map) o.shadow.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    mats.forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture) tx.add(m[k]); if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) tx.add(v); } m.dispose(); });
    geos.forEach((g) => g.dispose());
    [geoConf, geoChis, geoNube, geoEst, gOnda, geoPlanoSuelo].forEach((g) => g.dispose());
    if (scene.background && scene.background.isTexture) tx.add(scene.background);
    if (atlas) tx.add(atlas); if (texPunto) tx.add(texPunto); if (texSombra) tx.add(texSombra);
    (J.desechables || []).forEach((d) => d && d.dispose && d.dispose());
    tx.forEach((t) => t !== ru.env && t.dispose());
    scene.environment = null; scene.clear();
    J.audio.cerrar();
    renderer.renderLists.dispose(); renderer.setRenderTarget(null);
    if (canvas.parentNode === contenedor) contenedor.removeChild(canvas);
    delete contenedor._j3; contenedor.replaceChildren();
    RUsoltar = setTimeout(liberarRenderer, 45000); // si no se vuelve a jugar enseguida, se libera el contexto WebGL
    resolver(resultado);
  }
  J.liberarYa = () => { clearTimeout(RUsoltar); liberarRenderer(); };
  J.cerrar = (res) => {
    if (J.cerrado || J.saliendo) return;
    J.saliendo = true; resultado = res;
    q('fd').style.display = 'block'; q('fd').className = 'jb3-fade in';
    J.zoom(-10, 0.6);
    setTimeout(limpiar, 300);
  };
  const veil = (html, cls = '') => { const v = document.createElement('div'); v.className = 'jb3-vel ' + cls; v.innerHTML = `<div class="jb3-card">${html}</div>`; root.appendChild(v); requestAnimationFrame(() => requestAnimationFrame(() => v.classList.add('on'))); return v; };
  root.querySelector('.jb3-x').addEventListener('click', () => {
    if (J.cerrado || J.saliendo) return;
    sfx.tap();
    const p = J.jugando || J.terminado ? J.puntos : 0;
    J.cerrar(J.resFinal || { puntos: p, plata: J.jugando ? clamp(Math.round(plataFn(p) * 0.5), 0, 60) : 0 });
  });

  function cuenta(listo) {
    const c = document.createElement('div'); c.className = 'jb3-cuenta'; root.appendChild(c);
    ['3', '2', '1', '¡Ya!'].forEach((tx, i) => J.timeout(() => {
      c.innerHTML = `<span class="${i === 3 ? 'ya' : ''}">${tx}</span>`;
      J.zoom(i === 3 ? 6 : 2.5, 0.35); sfx.cuenta(i);
      if (i === 3) { J.pets.forEach((p) => p.saltar(0.3)); listo(); J.timeout(() => c.remove(), 700); }
    }, i * 640));
  }
  // tarjeta de inicio con el gesto animado; arranca la cuenta regresiva
  J.arrancar = (update, { alEmpezar } = {}) => {
    J.update = update;
    const mej = J.mejor();
    const ch = [mej ? `<span><img src="${URL_UI('corona')}" alt="">Récord ${mej}</span>` : '', ...chips.map((c) => `<span>${c}</span>`)].join('');
    const v = veil(`<div class="jb3-tit">${titulo}</div><div class="jb3-gesto ${gesto}"><div class="pista"></div>${ICO.mano}</div><p>${ayuda}</p>${ch ? `<div class="jb3-chips">${ch}</div>` : ''}<button class="jb3-btn verde jb3-pulse">¡A jugar!</button>`);
    let ya = false;
    const go = (e) => {
      if (ya) return; ya = true; if (e) e.stopPropagation();
      J.audio.init(); sfx.tap();
      v.classList.remove('on'); J.timeout(() => v.remove(), 320);
      cuenta(() => { J.jugando = true; if (alEmpezar) alEmpezar(); });
    };
    v.addEventListener('pointerup', go);
    return J.fin;
  };

  // resultado: la cámara va a primer plano del JBuddy (festeja o se lamenta), estrellas de a una, puntos y plata contando
  let camFinal = null;
  J.terminar = (puntos, { plata, titulo: tt = '¡Terminó!', sub = '' } = {}) => {
    if (J.terminado || J.cerrado) return;
    J.terminado = true; J.jugando = false; slowT = 0;
    puntos = Math.max(0, Math.round(puntos));
    const pl = clamp(Math.round(plata ?? plataFn(puntos)), 0, 60);
    const prev = J.mejor(), rec = puntos > prev && puntos > 0; if (rec) guardarMejor(puntos);
    J.puntos = puntos; J.resFinal = { puntos, plata: pl };
    const st = metas.filter((m) => puntos >= m).length;
    J.hud.ocultar(); J.hud.combo(0);
    const pet = J.pets[0];
    J.timeout(() => {
      camFinal = { t: 0, p0: J.cam.p.clone(), m0: J.cam.m.clone() };
      if (pet) { if (st >= 1) { pet.festejar(99); sfx.fanfarria(); } else { pet.lamentar(2.5); sfx.derrota(); } }
    }, 500);
    J.timeout(() => {
      const v = veil(`<div class="jb3-tit">${tt}</div><div class="jb3-estrellas">${ICO.estrellaRes.repeat(3)}</div><div class="jb3-big" data-k="n">0</div><div class="jb3-sub">${sub || 'puntos'}</div><div class="jb3-rec ${rec ? '' : 'no'}">${rec ? `<img src="${URL_UI('corona')}" alt="">¡Nuevo récord!` : 'Tu mejor: ' + Math.max(prev, puntos)}</div><div class="jb3-plata" data-k="plw"><img src="${URL_UI('plata')}" alt=""><b>+<span data-k="pl">0</span></b></div><button class="jb3-btn azul">Listo</button>`, 'fin');
      v.querySelector('button').addEventListener('click', () => { sfx.tap(); J.cerrar(J.resFinal); });
      const nEl = v.querySelector('[data-k="n"]'), pEl = v.querySelector('[data-k="pl"]'), pw = v.querySelector('[data-k="plw"]'), es = v.querySelectorAll('.jb3-estrellas svg');
      let tc = -0.35, shown = 0, plShown = 0, fase = 0, te = 0;
      J.cadaCuadro((dt) => {
        tc += dt;
        if (fase === 0 && tc > 0) {
          const k = Math.min(1, tc / 0.9), val = Math.round(puntos * (1 - (1 - k) * (1 - k)));
          if (val !== shown) { shown = val; nEl.textContent = val; sfx.tic(k > 0.5); }
          if (k >= 1) { fase = 1; te = 0; nEl.classList.add('t'); }
        } else if (fase === 1) {
          te += dt;
          for (let i = 0; i < st; i++) if (te > 0.1 + i * 0.45 && !es[i].classList.contains('on')) {
            es[i].classList.add('on'); sfx.tono(660 + i * 220, 0.3, { tipo: 'triangle', vol: 0.14 }); sfx.tono(990 + i * 330, 0.25, { tipo: 'sine', vol: 0.07, delay: 0.04 });
            if (pet) J.estrellitas(pet.grupo.position.clone().setY(pet.grupo.position.y + pet.alto * 1.1), 6, { vel: 2.5 });
          }
          if (te > 0.3 + st * 0.45) { fase = 2; te = 0; }
        } else if (fase === 2) {
          te += dt; const k = Math.min(1, te / 0.8), val = Math.round(pl * k);
          if (val !== plShown) { plShown = val; pEl.textContent = val; sfx.moneda(); pw.classList.remove('pop'); void pw.offsetWidth; pw.classList.add('pop'); }
          if (k >= 1) return true;
        }
        return false;
      });
      if (st >= 1 || rec) { const c = camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(3)); c.y += 1.6; J.confeti(c, 30 + st * 20, { vel: 3.6, spread: 1.6, grav: 4 }); }
    }, 1000);
  };

  // ---- bucle
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    const w = contenedor.clientWidth || W, h = contenedor.clientHeight || H;
    if (w === J.W && h === J.H) return;
    J.W = w; J.H = h; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  }) : null;
  if (ro) ro.observe(contenedor);
  const fdEl = q('fd');
  requestAnimationFrame(() => requestAnimationFrame(() => fdEl.classList.add('out')));
  J.timeout(() => { fdEl.style.display = 'none'; }, 900);
  const fw = new THREE.Vector3(), pp = new THREE.Vector3(), dirF = new THREE.Vector3(), tgP = new THREE.Vector3(), tgM = new THREE.Vector3();
  let last = performance.now(), lenta = 16, malos = 0, buenos = 0, introT = 0;
  const frame = (now) => {
    if (J.cerrado) return;
    raf = requestAnimationFrame(frame);
    const crudo = now - last, real = Math.min(0.05, Math.max(0.001, crudo / 1000)); last = now;
    const c0 = performance.now();
    // resolución adaptativa: baja de a 0,25 si no se sostienen ~40 cuadros por segundo; vuelve a subir si sobra
    lenta = lenta * 0.94 + Math.min(crudo, 120) * 0.06;
    if (lenta > 25 && pr > 1.01) { if (++malos > 50) { malos = 0; pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); J.pr = pr; lenta = 18; } } else malos = 0;
    if (lenta < 17.5 && pr < J.prMax) { if (++buenos > 240) { buenos = 0; pr = Math.min(J.prMax, pr + 0.25); renderer.setPixelRatio(pr); J.pr = pr; } } else buenos = 0;
    if (slowT > 0) slowT -= real;
    J.escala = damp(J.escala, slowT > 0 ? slowE : 1, slowT > 0 ? 22 : 4, real);
    const dt = real * J.escala;
    J.t += dt; J.uTiempo.value += dt;
    if (introT < 1.6) { introT += Math.min(0.25, crudo / 1000); J.introK = Math.pow(1 - Math.min(1, introT / 1.6), 3); }
    if (J.jugando && relojTot > 0 && relojT > 0) {
      relojT -= dt; const s = Math.ceil(Math.max(0, relojT));
      if (s !== relojMostrado) { relojMostrado = s; q('tm').textContent = fmt(relojT); const urge = relojT <= 5.01; q('rl').classList.toggle('urge', urge); if (urge && relojT > 0) { sfx.tic(true); const e = q('rl'); e.classList.add('tic'); setTimeout(() => e.classList.remove('tic'), 140); } }
      if (relojT <= 0) { relojT = 0; if (relojFn) relojFn(); }
    }
    if (J.jugando && J.update) J.update(dt, J.t);
    if (J.post) J.post(dt, J.t);
    for (let i = tareas.length - 1; i >= 0; i--) if (tareas[i](real)) tareas.splice(i, 1);
    // primer plano final del JBuddy
    if (camFinal && J.pets[0] && !J.sinCamFinal) {
      const pet = J.pets[0]; camFinal.t += real;
      pet.grupo.getWorldPosition(pp); const s = pet.alto * pet.grupo.scale.y;
      if (!camFinal.dir) { if (J.dirFinal) dirF.copy(J.dirFinal); else dirF.copy(camFinal.p0).sub(pp); dirF.y = 0; if (dirF.lengthSq() < 0.01) dirF.set(0, 0, 1); dirF.normalize(); camFinal.dir = dirF.clone(); pet.yaw = Math.atan2(dirF.x, dirF.z) - pet.grupo.parent.rotation.y; pet.giroK = 5; pet.mirarA(null); }
      const d = s * 3.1 + 0.5;
      tgP.copy(pp).addScaledVector(camFinal.dir, d); tgP.y = pp.y + s * 0.85;
      tgM.copy(pp); tgM.y = pp.y + s * 0.5 - d * 0.16;
      const k = suave(camFinal.t / 1.3);
      J.cam.p.lerpVectors(camFinal.p0, tgP, k); J.cam.m.lerpVectors(camFinal.m0, tgM, k); J.cam.roll *= 1 - k;
      J.fovExtra = lerp(J.fovExtra, 0, k);
    }
    J.pets.forEach((p) => p.update(dt, camera));
    confeti.update(dt); chispas.update(dt); nubecitas.update(dt); estrellitas.update(dt); gotas.update(dt);
    // cámara: el juego manda en J.cam; acá se suman intro, sacudón y empujón de zoom
    camera.position.copy(J.cam.p); camera.lookAt(J.cam.m); if (J.cam.roll) camera.rotateZ(J.cam.roll);
    if (shT > 0) { shT -= real; const m = (shM * Math.max(0, shT)) / shD, tt = now / 1000; camera.translateX((Math.sin(tt * 53) + Math.sin(tt * 31.7)) * 0.5 * m); camera.translateY((Math.cos(tt * 47) + Math.sin(tt * 27.3)) * 0.5 * m); } else shM = 0;
    let df = J.introK * 16;
    if (zT > 0) { zT -= real; df -= zA * Math.sin(Math.max(0, zT / zD) * Math.PI); }
    const back = J.introK * 7;
    if (back > 0.001) { camera.getWorldDirection(fw); camera.position.addScaledVector(fw, -back); camera.position.y += back * 0.35; }
    const fv = fov + df + J.fovExtra;
    if (Math.abs(camera.fov - fv) > 0.001) { camera.fov = fv; camera.updateProjectionMatrix(); }
    const c1 = performance.now();
    renderer.render(scene, camera);
    const c2 = performance.now();
    J.msRender = (J.msRender || 0) * 0.92 + (c2 - c1) * 0.08; J.msLogica = (J.msLogica || 0) * 0.92 + (c1 - c0) * 0.08;
    J.msFrame = J.msFrame * 0.92 + (c2 - c0) * 0.08;
  };
  J.prMax = pr;
  raf = requestAnimationFrame(frame);
  J.info = () => ({ ...renderer.info.render, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, ms: +J.msFrame.toFixed(2), logica: +(J.msLogica || 0).toFixed(2), render: +(J.msRender || 0).toFixed(2), pr: J.pr || pr });
  return J;
}

// para pruebas: estado de memoria del renderer compartido (null si ya se liberó)
export function _memoriaRenderer() { return RU ? { ...RU.renderer.info.memory, programas: RU.renderer.info.programs ? RU.renderer.info.programs.length : 0 } : null; }
