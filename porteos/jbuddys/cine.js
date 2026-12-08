// cine.js - Cinemática 3D en tiempo real (three.js) para JBuddys.
// Uso: import { jugarCinematica } from './cine.js';  await jugarCinematica({ contenedor, mascota, soloHuevo, sonido });
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BASE = new URL('.', import.meta.url).href;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eout = t => { t = clamp(t); return 1 - Math.pow(1 - t, 3); };
const eback = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const eelastic = t => { t = clamp(t); return t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1; };
const DEG = Math.PI / 180;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ============================== AUDIO ============================== */
function crearAudio(enabled) {
  const A = { ctx: null, enabled, tracks: {}, fades: [], timer: 0, started: false };
  A.init = () => {
    if (!enabled) return;
    if (!A.ctx) {
      try {
        A.ctx = new (window.AudioContext || window.webkitAudioContext)();
        A.master = A.ctx.createGain(); A.master.gain.value = .9; A.master.connect(A.ctx.destination);
        const len = A.ctx.sampleRate; A.noise = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
        const d = A.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { A.ctx = null; }
    }
    if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume().catch(() => { });
    if (!A.timer) A.timer = setInterval(() => A.tick(0.05), 50);
    A.started = true;
  };
  A.track = (name) => {
    if (!enabled) return null;
    if (!A.tracks[name]) {
      const a = new Audio(BASE + 'musica/' + name + '.mp3'); a.loop = name !== 'aparece'; a.preload = 'auto'; a.volume = 0;
      A.tracks[name] = { a, vol: 0, playing: false };
    }
    return A.tracks[name];
  };
  A.play = (name, vol, secs = 1.5) => {
    const t = A.track(name); if (!t || !A.started) return;
    if (!t.playing) { t.playing = true; t.a.currentTime = 0; const p = t.a.play(); if (p && p.catch) p.catch(() => { t.playing = false; }); }
    A.fade(name, vol, secs);
  };
  A.fade = (name, vol, secs) => { const t = A.tracks[name]; if (!t) return; A.fades = A.fades.filter(f => f.t !== t); A.fades.push({ t, from: t.vol, to: vol, d: Math.max(secs, .01), e: 0 }); };
  A.stopTrack = (name, secs = 1) => { const t = A.tracks[name]; if (!t) return; A.fade(name, 0, secs); const f = A.fades[A.fades.length - 1]; if (f) f.stop = true; };
  A.tick = (dt) => {
    for (const f of A.fades) { f.e += dt; const k = clamp(f.e / f.d); f.t.vol = lerp(f.from, f.to, k); f.t.a.volume = clamp(f.t.vol); if (k >= 1) { f.done = true; if (f.stop || f.to === 0) { f.t.a.pause(); f.t.playing = false; } } }
    A.fades = A.fades.filter(f => !f.done);
  };
  const ok = () => enabled && A.ctx && A.ctx.state === 'running';
  const env = (g, t0, a, d, peak) => { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); };
  const noiseSrc = () => { const s = A.ctx.createBufferSource(); s.buffer = A.noise; s.loop = true; return s; };
  A.whoosh = (vol = .35, dur = .45, f0 = 300, f1 = 3200) => {
    if (!ok()) return; const c = A.ctx, t = c.currentTime, s = noiseSrc(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, dur * .35, dur * .65, vol); s.connect(f); f.connect(g); g.connect(A.master); s.start(t); s.stop(t + dur + .1);
  };
  const tone = (type, f0, f1, t, dur, vol, dest) => {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, Math.min(.01, dur / 3), dur, vol); o.connect(g); g.connect(dest || A.master); o.start(t); o.stop(t + dur + .05);
  };
  A.sparkle = (vol = .12, n = 6) => { if (!ok()) return; const t = A.ctx.currentTime; for (let i = 0; i < n; i++) tone('sine', 1400 + Math.random() * 2400, 0 + 1400 + Math.random() * 2400, t + i * .045, .25, vol); };
  A.thump = (vol = .8) => {
    if (!ok()) return; const c = A.ctx, t = c.currentTime; tone('sine', 140, 38, t, .32, vol);
    const s = noiseSrc(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 500; env(g, t, .005, .2, vol * .8); s.connect(f); f.connect(g); g.connect(A.master); s.start(t); s.stop(t + .3);
  };
  A.poof = (vol = .25) => { if (!ok()) return; const c = A.ctx, t = c.currentTime, s = noiseSrc(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(200, t + .5); env(g, t, .03, .45, vol); s.connect(f); f.connect(g); g.connect(A.master); s.start(t); s.stop(t + .6); };
  A.crack = (n = 1) => {
    if (!ok()) return; const c = A.ctx, t = c.currentTime;
    for (let i = 0; i < 2 + n * 2; i++) { const tt = t + i * (.025 + Math.random() * .035), s = noiseSrc(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'highpass'; f.frequency.value = 1200 + Math.random() * 2500; env(g, tt, .002, .05 + Math.random() * .05, .5); s.connect(f); f.connect(g); g.connect(A.master); s.start(tt, Math.random()); s.stop(tt + .15); }
    tone('triangle', 260, 90, t, .12, .35);
  };
  A.tap = () => { if (!ok()) return; tone('sine', 520, 780, A.ctx.currentTime, .09, .22); };
  A.pop = () => { if (!ok()) return; tone('sine', 420, 980, A.ctx.currentTime, .12, .35); };
  A.burst = () => {
    if (!ok()) return; const t = A.ctx.currentTime; A.whoosh(.7, .8, 200, 6000); tone('sawtooth', 160, 1500, t, .6, .12);
    [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, t + .1 + i * .03, 1.2, .16)); A.sparkle(.14, 10);
  };
  A.dispose = () => {
    clearInterval(A.timer); A.timer = 0;
    for (const k in A.tracks) { try { A.tracks[k].a.pause(); A.tracks[k].a.removeAttribute('src'); A.tracks[k].a.load(); } catch (e) { } }
    A.tracks = {}; if (A.ctx) { try { A.ctx.close(); } catch (e) { } A.ctx = null; }
  };
  return A;
}

/* ============================== TEXTURAS PROCEDURALES ============================== */
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function speckle(ctx, w, h, n, a, cols) {
  for (let i = 0; i < n; i++) { ctx.globalAlpha = Math.random() * a; ctx.fillStyle = cols[(Math.random() * cols.length) | 0]; const s = 1 + Math.random() * 2.2; ctx.fillRect(Math.random() * w, Math.random() * h, s, s); }
  ctx.globalAlpha = 1;
}
function blotches(ctx, w, h, n, rMin, rMax, a, cols) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = rMin + Math.random() * (rMax - rMin), g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = cols[(Math.random() * cols.length) | 0]; g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a * (.4 + Math.random() * .6); ctx.fillStyle = g;
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { ctx.save(); ctx.translate(ox, oy); ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); }
  }
  ctx.globalAlpha = 1;
}
function mkTex(canvas, rx = 1, ry = 1, srgb = true, aniso = 4) {
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
function crearTexturas(aniso) {
  const T = {}; const R = Math.random;
  { // revoque / pared
    const c = cv(512, 512), x = c.getContext('2d'); x.fillStyle = '#e9e4dc'; x.fillRect(0, 0, 512, 512);
    blotches(x, 512, 512, 90, 30, 110, .16, ['#ffffff', '#b8aea0', '#d9cfc0', '#9c9184']); speckle(x, 512, 512, 9000, .16, ['#fff', '#6c6258', '#bba']);
    x.globalAlpha = .1; x.fillStyle = '#5b4d40'; for (let i = 0; i < 5; i++) { const px = R() * 512; x.fillRect(px, 0, 2 + R() * 3, 512); } x.globalAlpha = 1;
    const g = x.createLinearGradient(0, 380, 0, 512); g.addColorStop(0, 'rgba(60,45,30,0)'); g.addColorStop(1, 'rgba(60,45,30,.28)'); x.fillStyle = g; x.fillRect(0, 380, 512, 132);
    T.plaster = mkTex(c, 1, 1, true, aniso);
  }
  { // asfalto
    const c = cv(512, 512), x = c.getContext('2d'); x.fillStyle = '#4b4a50'; x.fillRect(0, 0, 512, 512);
    blotches(x, 512, 512, 70, 30, 100, .22, ['#3a3940', '#605e66', '#34333a']); speckle(x, 512, 512, 24000, .5, ['#8d8b92', '#2c2b30', '#6e6c72', '#b5a89a']);
    x.strokeStyle = 'rgba(15,15,18,.7)'; x.lineWidth = 1.6; for (let i = 0; i < 7; i++) { x.beginPath(); let px = R() * 512, py = R() * 512; x.moveTo(px, py); for (let k = 0; k < 12; k++) { px += (R() - .5) * 40; py += (R() - .2) * 36; x.lineTo(px, py); } x.stroke(); }
    T.asphalt = mkTex(c, 1, 1, true, aniso);
  }
  { // baldosas / lajas de vereda
    const c = cv(512, 512), x = c.getContext('2d'); x.fillStyle = '#6b5e55'; x.fillRect(0, 0, 512, 512);
    const rows = 4, cols = 3, cw = 512 / cols, rh = 512 / rows, pal = ['#c9a68c', '#bd9c86', '#d2b49b', '#b69583', '#c4a090', '#cdb09a'];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const off = (r % 2) * cw * .45, px = q * cw + off, py = r * rh; x.fillStyle = pal[(R() * pal.length) | 0];
      for (const ox of [0, -512]) x.fillRect(px + 4 + ox, py + 4, cw - 8, rh - 8);
    }
    blotches(x, 512, 512, 80, 20, 70, .2, ['#8a6a58', '#e8cdb8', '#a08573', '#6e5a4e']); speckle(x, 512, 512, 14000, .3, ['#fff', '#4a3b32', '#d9bfa8']);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = '#6b5e55'; x.globalAlpha = .0; x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    T.tiles = mkTex(c, 1, 1, true, aniso);
  }
  { // madera de cajón
    const c = cv(256, 256), x = c.getContext('2d'); const pal = ['#b98a55', '#a97a47', '#c19460'];
    for (let i = 0; i < 3; i++) { x.fillStyle = pal[i]; x.fillRect(0, i * 85.3, 256, 85.3); }
    for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(70,40,15,${.12 + R() * .2})`; x.lineWidth = .6 + R(); const y = R() * 256; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + (R() - .5) * 6, 170, y + (R() - .5) * 6, 256, y + (R() - .5) * 4); x.stroke(); }
    x.fillStyle = 'rgba(35,20,8,.85)'; for (let i = 0; i < 3; i++) x.fillRect(0, i * 85.3 - 1.2, 256, 3); speckle(x, 256, 256, 1500, .25, ['#fff', '#3a2410']);
    T.wood = mkTex(c, 1, 1, true, aniso);
  }
  { // cartón
    const c = cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#c99d63'; x.fillRect(0, 0, 256, 256);
    blotches(x, 256, 256, 30, 20, 70, .25, ['#e0b97f', '#a97f48', '#d6ac70']);
    for (let i = 0; i < 128; i++) { x.fillStyle = i % 2 ? 'rgba(120,80,35,.14)' : 'rgba(255,230,180,.1)'; x.fillRect(0, i * 2, 256, 1); }
    speckle(x, 256, 256, 2500, .35, ['#6b4a22', '#f0d6a4']); x.fillStyle = 'rgba(230,215,180,.55)'; x.fillRect(118, 0, 20, 256); x.fillStyle = 'rgba(90,60,30,.5)'; x.font = 'bold 22px Arial'; x.save(); x.translate(40, 200); x.rotate(-.2); x.fillText('FRÁGIL ↑', 0, 0); x.restore();
    T.cardboard = mkTex(c, 1, 1, true, aniso);
  }
  { // toldo rayado
    const c = cv(256, 256), x = c.getContext('2d'); for (let i = 0; i < 2; i++) { x.fillStyle = i ? '#f1ecd8' : '#2f8a58'; x.fillRect(i * 128, 0, 128, 256); }
    blotches(x, 256, 256, 30, 20, 60, .2, ['#ffffff', '#1c5a38', '#c9bfa0']); for (let i = 0; i < 256; i += 4) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, i, 256, 1); }
    T.awning = mkTex(c, 1, 1, true, aniso);
    const c2 = cv(256, 128), y = c2.getContext('2d'); y.clearRect(0, 0, 256, 128); for (let i = 0; i < 2; i++) { y.fillStyle = i ? '#f1ecd8' : '#2f8a58'; y.fillRect(i * 128, 0, 128, 128); }
    y.globalCompositeOperation = 'destination-out'; y.fillStyle = '#000'; // festón
    for (let i = 0; i < 4; i++) { y.beginPath(); y.rect(i * 64, 96, 64, 32); y.fill(); } y.globalCompositeOperation = 'destination-in'; y.beginPath(); for (let i = 0; i < 4; i++) { y.moveTo(i * 64, 0); y.lineTo(i * 64 + 64, 0); y.lineTo(i * 64 + 64, 70); y.arc(i * 64 + 32, 70, 32, 0, Math.PI); y.lineTo(i * 64, 0); } y.fill(); y.globalCompositeOperation = 'source-over';
    T.valance = mkTex(c2, 1, 1, true, aniso);
  }
  { // cartel VERDULERÍA
    const c = cv(1024, 256), x = c.getContext('2d'); x.fillStyle = '#1f5a3a'; x.fillRect(0, 0, 1024, 256);
    blotches(x, 1024, 256, 40, 30, 100, .25, ['#2c7a50', '#103a24']); x.strokeStyle = '#f3e6b0'; x.lineWidth = 10; x.strokeRect(14, 14, 996, 228); x.lineWidth = 3; x.strokeRect(30, 30, 964, 196);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 128px "Arial Black", Impact, sans-serif'; x.lineWidth = 14; x.strokeStyle = '#0d2c1b'; x.strokeText('VERDULERÍA', 512, 112); x.fillStyle = '#ffd84a'; x.fillText('VERDULERÍA', 512, 112);
    x.font = 'italic 700 40px Georgia, serif'; x.fillStyle = '#f3e6b0'; x.fillText('~ frutas y verduras frescas ~', 512, 200); speckle(x, 1024, 256, 3000, .25, ['#fff', '#000']);
    T.sign = mkTex(c, 1, 1, true, aniso); T.sign.wrapS = T.sign.wrapT = THREE.ClampToEdgeWrapping;
  }
  { // interior del local (pared del fondo)
    const c = cv(1024, 290), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, '#ffd28a'); g.addColorStop(1, '#f19a45'); x.fillStyle = g; x.fillRect(0, 0, 1024, 290);
    blotches(x, 1024, 290, 40, 40, 120, .3, ['#fff3c4', '#d96d2a']);
    const cols = ['#ff7a1a', '#e03030', '#53b04b', '#ffd23c', '#ffa530', '#3f9a45', '#d9493a', '#b0d94a'];
    for (let s = 0; s < 4; s++) { const y = 62 + s * 66; x.fillStyle = '#7a4a22'; x.fillRect(0, y, 1024, 8); x.fillStyle = 'rgba(60,30,10,.4)'; x.fillRect(0, y + 8, 1024, 7);
      for (let i = 0; i < 50; i++) { x.fillStyle = cols[(R() * cols.length) | 0]; x.beginPath(); x.arc(10 + i * 20.5 + R() * 5, y - 8 - R() * 3, 8 + R() * 2.5, 0, 7); x.fill(); } }
    x.fillStyle = 'rgba(20,10,0,.25)'; for (let i = 0; i < 9; i++) x.fillRect(i * 128, 0, 4, 290); speckle(x, 1024, 290, 5000, .25, ['#fff', '#7a3a10']);
    T.interior = mkTex(c, 1, 1, true, aniso); T.interior.wrapS = T.interior.wrapT = THREE.ClampToEdgeWrapping;
  }
  T.winLit = []; for (let v = 0; v < 4; v++) { // ventanas con luz cálida
    const c = cv(128, 192), x = c.getContext('2d'); const cl = [['#ffe9a8', '#ff9d3c'], ['#fff2c8', '#ffb25a'], ['#ffd9a0', '#ff7e3a'], ['#fff6e0', '#f7b36a']][v];
    const g = x.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, cl[0]); g.addColorStop(1, cl[1]); x.fillStyle = g; x.fillRect(0, 0, 128, 192);
    x.fillStyle = 'rgba(120,50,10,.35)'; if (v % 2) { x.fillRect(0, 0, 26, 192); x.fillRect(102, 0, 26, 192); } else { x.beginPath(); x.moveTo(0, 0); x.lineTo(40, 0); x.quadraticCurveTo(24, 90, 0, 120); x.fill(); }
    x.fillStyle = 'rgba(60,25,5,.55)'; x.fillRect(44 + R() * 20, 120, 34, 72); x.fillStyle = 'rgba(255,255,230,.9)'; x.beginPath(); x.arc(64, 70, 14, 0, 7); x.fill();
    x.fillStyle = 'rgba(60,25,5,.4)'; x.fillRect(18, 150, 26, 42); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 0, 128, 6);
    T.winLit.push(mkTex(c, 1, 1, true, aniso)); T.winLit[v].wrapS = T.winLit[v].wrapT = THREE.ClampToEdgeWrapping;
  }
  { // vidrio oscuro con reflejo del cielo
    const c = cv(64, 128), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#f1a78a'); g.addColorStop(.5, '#6c5a86'); g.addColorStop(1, '#241f33'); x.fillStyle = g; x.fillRect(0, 0, 64, 128);
    x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(30, 0); x.lineTo(0, 60); x.fill(); T.glass = mkTex(c, 1, 1, true, aniso); T.glass.wrapS = T.glass.wrapT = THREE.ClampToEdgeWrapping;
  }
  { // tejas
    const c = cv(256, 256), x = c.getContext('2d'); x.fillStyle = '#6b3320'; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { const g = x.createLinearGradient(0, r * 32, 0, r * 32 + 32); g.addColorStop(0, '#b3532f'); g.addColorStop(1, '#8e3d22'); x.fillStyle = g; x.beginPath(); x.roundRect(q * 32 + (r % 2) * 16 - 16, r * 32, 30, 30, 8); x.fill(); x.beginPath(); x.roundRect(q * 32 + (r % 2) * 16 - 16 + 256, r * 32, 30, 30, 8); x.fill(); }
    blotches(x, 256, 256, 30, 20, 60, .25, ['#d98a5a', '#4a1f10']); T.roof = mkTex(c, 1, 1, true, aniso);
  }
  { // paja
    const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#d9b45a'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 200; i++) { x.strokeStyle = ['#f1d27a', '#b8903a', '#e6c46a'][(R() * 3) | 0]; x.lineWidth = 1 + R() * 1.5; x.beginPath(); const px = R() * 128, py = R() * 128, a = R() * 6.28; x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 24, py + Math.sin(a) * 24); x.stroke(); } T.straw = mkTex(c, 1, 1, true, aniso);
  }
  { // jean
    const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#3b6aa8'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 2) { x.fillStyle = `rgba(255,255,255,${.04 + R() * .05})`; x.fillRect(i, 0, 1, 128); x.fillStyle = `rgba(0,10,40,${.05 + R() * .06})`; x.fillRect(0, i, 128, 1); }
    blotches(x, 128, 128, 14, 20, 50, .3, ['#6f9bd2', '#274a7a']); T.denim = mkTex(c, 3, 3, true, aniso);
  }
  { // hojas / palmera / luz
    const c = cv(256, 64), x = c.getContext('2d'); x.clearRect(0, 0, 256, 64); x.strokeStyle = '#3d7a2c'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 32); x.quadraticCurveTo(128, 26, 256, 38); x.stroke();
    for (let i = 4; i < 250; i += 5) { const l = 26 * Math.sin(Math.PI * Math.min(1, i / 256 * 1.1)) + 4; x.strokeStyle = i % 10 < 5 ? '#4c9a36' : '#3a7a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(i, 32); x.lineTo(i + 8, 32 - l); x.moveTo(i, 32); x.lineTo(i + 8, 32 + l); x.stroke(); }
    T.frond = mkTex(c, 1, 1, true, aniso); T.frond.wrapS = T.frond.wrapT = THREE.ClampToEdgeWrapping;
  }
  { // afiche
    const c = cv(128, 192), x = c.getContext('2d'); x.fillStyle = ['#f4d35e', '#ee6c4d', '#98c1d9', '#e0aaff'][(R() * 4) | 0]; x.fillRect(0, 0, 128, 192); x.fillStyle = 'rgba(0,0,0,.7)'; x.font = '900 34px Impact, sans-serif'; x.textAlign = 'center'; x.fillText('FIESTA', 64, 60); x.font = '700 18px Arial'; x.fillText('SÁBADO 22HS', 64, 90); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(16, 110, 96, 50); x.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 40; i++) x.fillRect(R() * 128, R() * 192, 12, 2);
    T.poster = mkTex(c, 1, 1, true, aniso); T.poster.wrapS = T.poster.wrapT = THREE.ClampToEdgeWrapping;
  }
  const chalk = (lines, bg) => { const c = cv(256, 192), x = c.getContext('2d'); x.fillStyle = bg || '#27302b'; x.fillRect(0, 0, 256, 192); x.strokeStyle = '#a0733a'; x.lineWidth = 12; x.strokeRect(0, 0, 256, 192); x.fillStyle = '#f3f1e6'; x.textAlign = 'center'; lines.forEach((l, i) => { x.font = (i ? '700 30px' : '900 38px') + ' "Comic Sans MS", "Segoe Print", cursive'; x.fillText(l, 128, 54 + i * 44); }); speckle(x, 256, 192, 800, .25, ['#fff']); const t = mkTex(c, 1, 1, true, aniso); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  T.chalk1 = chalk(['¡HOY!', 'Naranjas $1200', 'Tomate $2000']); T.chalk2 = chalk(['OFERTA', 'Bananas $1500', 'Lechuga $900']);
  { // toldo rojo y blanco
    const c = cv(256, 64), x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fbf3e4' : '#d6353b'; x.fillRect(i * 32, 0, 32, 64); } speckle(x, 256, 64, 800, .12, ['#000', '#fff']);
    T.awning2 = mkTex(c, 1, 1, true, aniso); T.awning2.wrapT = THREE.ClampToEdgeWrapping;
  }
  { // carteles de comercios (atlas 2x2)
    const c = cv(512, 256), x = c.getContext('2d'); const defs = [['KIOSCO', '#2f6fd0', '#ffe14d'], ['PANADERÍA', '#8a4b2a', '#ffe9b8'], ['FARMACIA', '#1f8a5b', '#ffffff'], ['LIBRERÍA', '#7a3fa8', '#ffd6f2']];
    defs.forEach(([t, bg, fg], i) => { const ox = (i % 2) * 256, oy = (i >> 1) * 128; x.fillStyle = bg; x.fillRect(ox, oy, 256, 128); x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(ox + 6, oy + 6, 244, 116); x.fillStyle = fg; x.font = '900 ' + (t.length > 8 ? 36 : 46) + 'px "Lilita One","Trebuchet MS",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, ox + 128, oy + 66); });
    T.signs = mkTex(c, 1, 1, true, aniso); T.signs.wrapS = T.signs.wrapT = THREE.ClampToEdgeWrapping;
  }
  { // brillo radial
    const c = cv(128, 128), x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); T.glow = mkTex(c, 1, 1, true, aniso); T.glow.wrapS = T.glow.wrapT = THREE.ClampToEdgeWrapping;
    const c2 = cv(64, 256), y = c2.getContext('2d'); const g2 = y.createLinearGradient(0, 256, 0, 0); g2.addColorStop(0, 'rgba(255,255,255,.9)'); g2.addColorStop(.6, 'rgba(255,255,255,.25)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = g2; y.fillRect(0, 0, 64, 256);
    const g3 = y.createLinearGradient(0, 0, 64, 0); g3.addColorStop(0, 'rgba(0,0,0,1)'); g3.addColorStop(.5, 'rgba(0,0,0,0)'); g3.addColorStop(1, 'rgba(0,0,0,1)'); y.globalCompositeOperation = 'destination-out'; y.fillStyle = g3; y.fillRect(0, 0, 64, 256); T.beam = mkTex(c2, 1, 1, true, aniso); T.beam.wrapS = T.beam.wrapT = THREE.ClampToEdgeWrapping;
  }
  return T;
}

/* ============================== UI / CSS ============================== */
// Estilo del mockup: botones redondos azul oscuro brillante con borde claro, letras gruesas con contorno, sombras
const CSS = `
.jbc-root{position:absolute;inset:0;overflow:hidden;background:#000;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:"Lilita One","Baloo 2","Trebuchet MS",Impact,system-ui,sans-serif;color:#fff;font-weight:400}
.jbc-root canvas.jbc-gl{position:absolute;inset:0;width:100%;height:100%;display:block}
.jbc-root button{font-family:inherit;font-weight:400}
.jbc-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:30}
.jbc-hud{position:absolute;inset:0;pointer-events:none;z-index:8;transition:opacity .35s}
.jbc-hud.off{opacity:0}.jbc-hud.off *{pointer-events:none!important}
.jbc-t{color:#fff;-webkit-text-stroke:4px #0b2a85;paint-order:stroke fill;text-shadow:0 3px 0 #0b2a85,0 6px 9px rgba(0,0,0,.45);letter-spacing:.02em}
/* botones redondos */
.jbc-rb{position:absolute;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;pointer-events:auto;touch-action:none;color:#fff;
 border:3px solid #cfe6ff;border-radius:50%;background:radial-gradient(circle at 50% 24%,#5a95ff 0,#2358d8 42%,#0f2b88 100%);
 box-shadow:0 4px 0 #081a58,0 8px 14px rgba(0,0,0,.5),inset 0 2px 3px rgba(255,255,255,.6),inset 0 -7px 11px rgba(5,18,88,.6)}
.jbc-rb svg{width:56%;height:56%;display:block;filter:drop-shadow(0 2px 0 rgba(4,16,76,.9))}
.jbc-rb:active,.jbc-rb.on{transform:translateY(3px);box-shadow:0 1px 0 #081a58,0 3px 7px rgba(0,0,0,.5),inset 0 2px 3px rgba(255,255,255,.5),inset 0 -5px 9px rgba(5,18,88,.6);filter:brightness(1.12)}
.jbc-jump{right:16px;bottom:62px;width:74px;height:74px}
.jbc-run{right:100px;bottom:34px;width:62px;height:62px}
.jbc-bag{right:14px;top:64px;width:42px;height:42px}
.jbc-skip{position:absolute;top:14px;right:14px;z-index:20;pointer-events:auto;cursor:pointer;height:38px;padding:0 15px 1px;border-radius:19px;border:3px solid #cfe6ff;color:#fff;font-size:20px;letter-spacing:.02em;
 background:linear-gradient(180deg,#5a95ff 0,#2358d8 48%,#0f2b88 100%);-webkit-text-stroke:3px #0b2a85;paint-order:stroke fill;
 box-shadow:0 3px 0 #081a58,0 6px 11px rgba(0,0,0,.5),inset 0 2px 2px rgba(255,255,255,.6)}
.jbc-skip:active{transform:translateY(2px)}
/* joystick */
.jbc-joy{position:absolute;left:20px;bottom:34px;width:124px;height:124px;border-radius:50%;pointer-events:auto;touch-action:none;
 background:radial-gradient(circle,rgba(15,40,130,.3) 0,rgba(8,22,86,.55) 100%);border:3px solid rgba(207,230,255,.8);box-shadow:0 5px 12px rgba(0,0,0,.45),inset 0 0 16px rgba(120,170,255,.35)}
.jbc-joy .k{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:3px solid #cfe6ff;
 background:radial-gradient(circle at 50% 24%,#5a95ff 0,#2358d8 42%,#0f2b88 100%);box-shadow:0 3px 0 #081a58,0 6px 10px rgba(0,0,0,.5),inset 0 2px 3px rgba(255,255,255,.6);pointer-events:none}
/* minimapa */
.jbc-map{position:absolute;left:14px;top:14px;width:98px;height:98px;border-radius:50%;border:3px solid #cfe6ff;overflow:hidden;background:#1a2a5a;box-shadow:0 4px 0 #081a58,0 7px 13px rgba(0,0,0,.5)}
.jbc-map canvas{width:100%;height:100%;display:block}
.jbc-n{position:absolute;left:111px;top:2px;width:0}
.jbc-mapn{position:absolute;left:14px;top:14px;width:98px;height:98px;pointer-events:none}
.jbc-mapn b{position:absolute;left:50%;top:-1px;transform:translateX(-50%);font-size:15px;line-height:15px;font-weight:400;color:#fff;-webkit-text-stroke:3px #0b2a85;paint-order:stroke fill}
.jbc-loc{position:absolute;left:14px;top:116px;display:flex;align-items:center;gap:3px;font-size:19px;line-height:20px;pointer-events:none}
.jbc-loc svg{width:19px;height:24px;filter:drop-shadow(0 2px 0 rgba(8,26,88,.9))}
.jbc-hint{position:absolute;left:50%;top:156px;transform:translateX(-50%);font-size:19px;white-space:nowrap;pointer-events:none;padding:6px 16px 7px;border-radius:20px;background:rgba(10,28,104,.55);border:2px solid rgba(207,230,255,.7)}
.jbc-hint .jbc-t{-webkit-text-stroke:3px #0b2a85}
/* cartelito de mochila */
.jbc-note{position:absolute;left:50%;top:44%;width:236px;transform:translate(-50%,-50%) scale(.85);opacity:0;pointer-events:none;z-index:22;text-align:center;padding:16px 16px 14px;border-radius:22px;
 background:linear-gradient(180deg,#2a62e6,#0f2b88);border:3px solid #cfe6ff;box-shadow:0 5px 0 #081a58,0 12px 24px rgba(0,0,0,.55),inset 0 2px 3px rgba(255,255,255,.5);transition:opacity .2s,transform .25s cubic-bezier(.2,1.5,.4,1)}
.jbc-note.on{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}
.jbc-note h3{margin:0 0 6px;font-size:26px;font-weight:400}
.jbc-note p{margin:0 0 12px;font-size:17px;line-height:1.15;font-weight:400;color:#e4f0ff;-webkit-text-stroke:0}
.jbc-note button{height:36px;padding:0 22px 1px;border-radius:18px;border:3px solid #cfe6ff;font-size:19px;color:#fff;background:linear-gradient(180deg,#ffd45a,#f0922a);-webkit-text-stroke:3px #8a4308;paint-order:stroke fill;box-shadow:0 3px 0 #8a4308;cursor:pointer}
/* botón grande */
.jbc-big{position:absolute;left:50%;bottom:62px;transform:translateX(-50%) scale(.6);opacity:0;pointer-events:none;z-index:12;display:flex;align-items:center;gap:10px;height:82px;padding:0 34px 2px 22px;border-radius:44px;border:4px solid #d6eaff;cursor:pointer;color:#fff;font-size:33px;white-space:nowrap;
 background:linear-gradient(180deg,#68a2ff 0,#2a62e6 40%,#0f2b88 100%);-webkit-text-stroke:5px #0b2a85;paint-order:stroke fill;text-shadow:0 3px 0 #0b2a85;
 box-shadow:0 6px 0 #081a58,0 12px 20px rgba(0,0,0,.55),0 0 28px rgba(80,160,255,.8),inset 0 3px 4px rgba(255,255,255,.65),inset 0 -9px 14px rgba(5,18,88,.55)}
.jbc-big svg{width:46px;height:46px;flex:none;-webkit-text-stroke:0;filter:drop-shadow(0 2px 0 rgba(4,16,76,.8));animation:jbcTap 1s ease-in-out infinite}
.jbc-big.on{opacity:1;pointer-events:auto;animation:jbcIn .55s cubic-bezier(.2,1.6,.4,1) forwards,jbcPulse 1.3s .55s ease-in-out infinite}
.jbc-big:active{filter:brightness(1.12)}
.jbc-dots{position:absolute;left:0;right:0;bottom:162px;text-align:center;z-index:11;opacity:0;transition:opacity .4s;pointer-events:none}
.jbc-dots.on{opacity:1}
.jbc-dots i{display:inline-block;width:30px;height:30px;margin:0 7px;opacity:.4;transform:scale(.8);transition:all .25s;filter:grayscale(1) brightness(1.2)}
.jbc-dots i.on{opacity:1;transform:scale(1.2);filter:drop-shadow(0 0 8px #ffe36b)}
.jbc-dots svg{width:100%;height:100%;display:block}
@keyframes jbcIn{0%{opacity:0;transform:translateX(-50%) scale(.5)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
@keyframes jbcPulse{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.06)}}
@keyframes jbcTap{0%,100%{transform:translateY(0) rotate(-8deg)}50%{transform:translateY(-6px) rotate(-8deg)}}
/* revelación */
.jbc-title{position:absolute;left:0;right:0;top:40px;text-align:center;z-index:10;pointer-events:none;opacity:0;transform:scale(.3);padding:0 10px}
.jbc-title.on{animation:jbcPop .9s cubic-bezier(.2,1.6,.4,1) forwards}
.jbc-crown{display:block;width:86px;height:58px;margin:0 auto -6px;filter:drop-shadow(0 4px 0 rgba(120,70,0,.8)) drop-shadow(0 0 12px rgba(255,220,90,.9));animation:jbcFloat 2s ease-in-out infinite}
.jbc-ap{display:block;font-size:42px;line-height:44px;color:#ffe26a;-webkit-text-stroke:7px #8a4a00;paint-order:stroke fill;text-shadow:0 4px 0 #8a4a00,0 0 16px rgba(255,214,90,.85);letter-spacing:.02em}
.jbc-nm{position:relative;display:inline-block;margin-top:2px;line-height:1.02;color:#2a72f5;-webkit-text-stroke:11px #fff;paint-order:stroke fill;word-break:break-word;
 text-shadow:0 7px 0 #1740b8,0 12px 14px rgba(0,20,90,.55),0 0 22px rgba(120,210,255,.95);letter-spacing:.015em}
.jbc-sp{position:absolute;width:26px;height:26px;animation:jbcTw 1.4s ease-in-out infinite;-webkit-text-stroke:0}
.jbc-sp svg{width:100%;height:100%;display:block;filter:drop-shadow(0 0 6px #fff)}
@keyframes jbcPop{0%{opacity:0;transform:scale(.3) rotate(-6deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
@keyframes jbcFloat{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-4px) rotate(3deg)}}
@keyframes jbcTw{0%,100%{transform:scale(.3) rotate(0);opacity:.2}50%{transform:scale(1.15) rotate(45deg);opacity:1}}
.jbc-load{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;color:#fff;font-size:22px;background:radial-gradient(ellipse at 50% 40%,#ffb27a,#7b3f6e 70%,#1a1030);pointer-events:none}
.jbc-load i{width:46px;height:46px;border-radius:50%;border:5px solid rgba(255,255,255,.35);border-top-color:#fff;animation:jbcSpin 1s linear infinite}
@keyframes jbcSpin{to{transform:rotate(360deg)}}
.jbc-start{position:absolute;inset:0;z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;background:radial-gradient(ellipse at 50% 40%,#ffb86b 0,#c2478a 55%,#2b1850 100%);pointer-events:auto;cursor:pointer;text-align:center}
.jbc-start h1{margin:0;font-size:64px;font-weight:400;color:#fff;-webkit-text-stroke:6px #0b2a85;paint-order:stroke fill;text-shadow:0 5px 0 #0b2a85}
.jbc-start p{margin:0;font-size:26px;color:#fff;animation:jbcPulse2 1.2s ease-in-out infinite;text-shadow:0 2px 6px rgba(0,0,0,.5)}
@keyframes jbcPulse2{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
.jbc-confetti{position:absolute;inset:0;width:100%;height:100%;z-index:9;pointer-events:none}
`;

/* ============================== MUNDO 3D ============================== */
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function M4(x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); }
function boxG(w, h, d, k = .33) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, sc = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * sc[f][0] * k, uv.getY(j) * sc[f][1] * k); }
  return g;
}
function planeG(w, h, ku = 1, kv = 1) { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ku, uv.getY(i) * kv); return g; }
const chunkOf = () => 0; // todo en un solo grupo: menos draw calls

let _vid = 0; const _white = new THREE.Color(1, 1, 1);
// material "virtual": comparte un material real con color por vértice -> una sola draw call por grupo
function virt(target, color, uv) { const c = color && color.isColor ? color.clone() : new THREE.Color(color == null ? '#ffffff' : color); return { uuid: 'v' + (_vid++), userData: { virt: { target, color: c, uv } }, dispose() { } }; }
class Batch {
  constructor() { this.m = new Map(); }
  add(geo, mat, matrix) {
    const v = mat.userData && mat.userData.virt, tgt = v ? v.target : mat;
    let e = this.m.get(tgt.uuid); if (!e) { e = { mat: tgt, geos: [] }; this.m.set(tgt.uuid, e); }
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n);
    if (v && v.uv) { const uv = g.attributes.uv, [u0, v0, su, sv] = v.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * su, v0 + uv.getY(i) * sv); }
    if (tgt.vertexColors) { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = v ? v.color : _white; for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    g.applyMatrix4(matrix); e.geos.push(g);
  }
  build(scene) {
    const out = [];
    for (const e of this.m.values()) {
      const g = mergeGeometries(e.geos, false); e.geos.forEach(x => x.dispose()); if (!g) continue;
      const m = new THREE.Mesh(g, e.mat); m.castShadow = !e.mat.userData.noCast; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); out.push(m);
    }
    this.m.clear(); return out;
  }
}

function crearMats(T, envI) {
  const S = (o) => { const m = new THREE.MeshStandardMaterial(o); m.envMapIntensity = envI; return m; };
  const P = {};
  // atlas de ventanas con luz (4 variantes en una textura) y de carteles de comercios
  const ac = cv(256, 384), ax = ac.getContext('2d'); T.winLit.forEach((t, i) => ax.drawImage(t.image, (i % 2) * 128, (i >> 1) * 192));
  const winAtlas = mkTex(ac, 1, 1, true, 4); winAtlas.wrapS = winAtlas.wrapT = THREE.ClampToEdgeWrapping; T.winAtlas = winAtlas;
  const VT = P.VT = {
    pl: S({ color: '#fff', map: T.plaster, roughness: .95, vertexColors: true }),
    sol: S({ color: '#fff', roughness: .85, metalness: .04, vertexColors: true }),
    shiny: S({ color: '#fff', roughness: .32, metalness: .55, vertexColors: true }),
    wood: S({ color: '#fff', map: T.wood, roughness: .8, vertexColors: true }),
    tiles: S({ color: '#fff', map: T.tiles, roughness: .85, vertexColors: true }),
    sign: S({ color: '#fff', map: T.signs, roughness: .7, vertexColors: true, emissive: '#ffffff', emissiveMap: T.signs, emissiveIntensity: .22 }),
    emit: new THREE.MeshBasicMaterial({ vertexColors: true }),
    lit: new THREE.MeshBasicMaterial({ map: winAtlas, vertexColors: true }),
  };
  VT.emit.userData.noCast = true; VT.lit.userData.noCast = true;
  VT.tiles.userData.noCast = VT.sign.userData.noCast = VT.wood.userData.noCast = true; // detalles chicos: no proyectan sombra (menos draw calls)
  const cols = ['#f2b99a', '#e79aa5', '#92bbd9', '#e8d083', '#aed3ae', '#ebdfcd', '#d8896a', '#b5a2d4', '#f2b25a'];
  P.plaster = cols.map(c => virt(VT.pl, c));
  P.trim = virt(VT.pl, '#f2e9d8'); P.zocalo = virt(VT.pl, '#6e5a52');
  P.dark = virt(VT.shiny, '#2a2a31'); P.doorWood = virt(VT.wood, '#6a4426'); P.wood = virt(VT.wood, '#ffffff');
  P.concrete = virt(VT.pl, '#c3bbb0'); P.sidewalk = virt(VT.tiles, '#ffffff'); P.shopFloor = virt(VT.tiles, '#d9c4a0');
  P.asphalt = S({ color: '#ffffff', map: T.asphalt, roughness: .92 }); P.roof = S({ color: '#ffffff', map: T.roof, roughness: .8 });
  P.glass = S({ color: '#ffffff', map: T.glass, roughness: .12, metalness: .35 }); P.glass.userData.noCast = true;
  const litC = new THREE.Color(1.5, 1.35, 1.1);
  P.lit = [0, 1, 2, 3].map(i => { const u0 = (i % 2) * .5, v0 = (1 - (i >> 1)) * .5 - .5 + .5 * 0; return virt(VT.lit, litC, [u0 + .006, (i >> 1 ? 0 : .5) + .006, .488, .488]); });
  P.awning = S({ color: '#ffffff', map: T.awning, roughness: .85, side: THREE.DoubleSide });
  P.awning2 = S({ color: '#ffffff', map: T.awning2, roughness: .85, side: THREE.DoubleSide });
  P.valance = S({ color: '#ffffff', map: T.valance, roughness: .85, side: THREE.DoubleSide, alphaTest: .5 }); P.valance.userData.noCast = true;
  P.sign = S({ color: '#ffffff', map: T.sign, roughness: .7, emissive: '#ffffff', emissiveMap: T.sign, emissiveIntensity: .18 });
  P.signs = [0, 1, 2, 3].map(i => virt(VT.sign, '#ffffff', [(i % 2) * .5 + .004, (i >> 1 ? 0 : .5) + .004, .492, .492]));
  P.interior = new THREE.MeshBasicMaterial({ map: T.interior }); P.interior.color.setRGB(1.12, 1.0, .9);
  P.warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .72, .4) });
  P.bulb = virt(VT.emit, new THREE.Color(3.2, 2.3, 1.2)); P.lampGlow = virt(VT.emit, new THREE.Color(3.4, 2.5, 1.4));
  P.leaf = ['#4f8a38', '#6aa13c', '#3d7a35'].map(c => virt(VT.sol, c));
  P.trunk = virt(VT.sol, '#5d4630'); P.pot = virt(VT.sol, '#b5603a');
  P.frond = S({ color: '#ffffff', map: T.frond, alphaTest: .5, side: THREE.DoubleSide, roughness: .9 }); P.frond.userData.noCast = true;
  P.wire = virt(VT.emit, '#1c1b22'); P.metal = virt(VT.shiny, '#8c8e96');
  P.iron = virt(VT.shiny, '#26252b'); P.poleMat = virt(VT.sol, '#6c5a4a');
  P.straw = S({ color: '#ffffff', map: T.straw, roughness: 1 }); P.poster = S({ color: '#ffffff', map: T.poster, roughness: .9 });
  P.chalk1 = S({ color: '#ffffff', map: T.chalk1, roughness: .9 }); P.chalk2 = S({ color: '#ffffff', map: T.chalk2, roughness: .9 });
  for (const m of [P.poster, P.chalk1, P.chalk2, P.awning, P.awning2]) m.userData.noCast = true;
  P.paint = ['#d9453a', '#e9e5da', '#2f9aa3', '#b8bcc4', '#e6b422', '#3a5ea8', '#5c6a4a'].map(c => virt(VT.shiny, c));
  P.carGlass = virt(VT.shiny, '#1b2230'); P.tire = virt(VT.sol, '#17171a'); P.hub = virt(VT.shiny, '#b9bcc2');
  P.head = virt(VT.emit, new THREE.Color(2.2, 2, 1.6)); P.tail = virt(VT.emit, new THREE.Color(1.6, .1, .1));
  P.skyline = ['#6e4a6f', '#7a5576', '#5f4468'].map(c => virt(VT.sol, c));
  P.ground = S({ color: '#6b5a52', roughness: 1 });
  P.glowAdd = new THREE.MeshBasicMaterial({ color: '#ffffff', map: T.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  return P;
}

function blobG(r, rnd, sy = 1) {
  const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, n = new THREE.Vector3();
  const ph = [rnd() * 9, rnd() * 9, rnd() * 9];
  for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i); const k = 1 + .17 * Math.sin(n.x * 3.1 / r + ph[0]) * Math.cos(n.y * 2.7 / r + ph[1]) + .12 * Math.sin(n.z * 3.7 / r + ph[2]); p.setXYZ(i, n.x * k, n.y * k * sy, n.z * k); }
  g.computeVertexNormals(); return g;
}

/* ---- frutas instanciadas ---- */
function crearFrutas(scene, P) {
  const rnd = mulberry(77), tmpC = new THREE.Color(), D = {}, _sc = new THREE.Matrix4();
  const banana = () => {
    const parts = []; for (let i = 0; i < 4; i++) {
      const cur = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(.012, .05, 0), V3(.045, .1, 0), V3(.1, .135, 0), V3(.16, .14, 0)]), t = new THREE.TubeGeometry(cur, 6, .0185, 5, false);
      t.rotateY(((i - 1.5) * .3)); t.rotateZ((i - 1.5) * .05); t.translate((i - 1.5) * .008, 0, (i - 1.5) * .024); parts.push(t);
    }
    const b = mergeGeometries(parts); parts.forEach(p => p.dispose()); b.rotateZ(-.5); return b;
  };
  const lech = () => blobG(.085, rnd, .75);
  // esferas escaladas (naranja, manzana, tomate, limón, papa, cebolla) en UNA sola malla instanciada
  const defs = {
    naranja: [[.046, .045, .046], ['#ff8a1c', '#f77a10', '#ff9a2e', '#f06a0c']], manzana: [[.042, .039, .042], ['#d62828', '#c1121f', '#e63946', '#b3101c']],
    manzanaV: [[.042, .039, .042], ['#8ac926', '#a7c957', '#7cb518']], tomate: [[.05, .04, .05], ['#e5383b', '#d62828', '#f25c54', '#ca2e2e']],
    limon: [[.05, .033, .035], ['#ffe23a', '#f9d71c', '#f4cf19']], papa: [[.056, .04, .045], ['#b8926a', '#a67c52', '#c9a679', '#9a7048']],
    cebolla: [[.05, .046, .05], ['#d9a066', '#c98a52', '#bf7a9a', '#d7a972']],
    lechuga: [null, ['#6cbf3c', '#57a830', '#7fd04a', '#8bd75a'], 'lech'], banana: [null, ['#ffd93b', '#f7c922', '#ffe05a'], 'banana'],
  };
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .5, envMapIntensity: .6 });
  const mk = (g, n) => { const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  D.sph = mk(new THREE.SphereGeometry(1, 8, 5), 1500); D.lech = mk(lech(), 160); D.banana = mk(banana(), 160);
  D.push = (type, matrix) => {
    const d = defs[type], m = d[2] === 'lech' ? D.lech : d[2] === 'banana' ? D.banana : D.sph; if (m.count >= m.instanceMatrix.count) return;
    const mm = d[0] ? matrix.clone().multiply(_sc.makeScale(...d[0])) : matrix; m.setMatrixAt(m.count, mm); tmpC.set(d[1][(rnd() * d[1].length) | 0]); m.setColorAt(m.count, tmpC); m.count++;
  };
  D.done = () => { for (const m of [D.sph, D.lech, D.banana]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
  D.rnd = rnd; return D;
}
const _t = new THREE.Matrix4();
function llenarCajon(F, type, Mc, w = .52, d = .4) {
  const r = F.rnd; let sp = type === 'lechuga' ? .2 : type === 'banana' ? .24 : type === 'papa' ? .12 : .095;
  const nx = Math.max(1, Math.floor((w - .06) / sp)), nz = Math.max(1, Math.floor((d - .06) / sp));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const lx = (-w / 2 + .03 + (i + .5) * (w - .06) / nx) + (r() - .5) * .02, lz = (-d / 2 + .03 + (j + .5) * (d - .06) / nz) + (r() - .5) * .02;
    const dd = Math.hypot(lx / (w / 2), lz / (d / 2)), ly = (type === 'lechuga' ? .22 : type === 'banana' ? .23 : .245) + (1 - Math.min(1, dd * dd)) * .06;
    const sc = .92 + r() * .18, loc = M4(lx, ly, lz, r() * 6.28, (r() - .5) * .3, (r() - .5) * .3, sc * (type === 'lechuga' ? 1 : 1), sc, sc);
    F.push(type, _t.multiplyMatrices(Mc, loc).clone());
  }
}

/* ---- calle completa ---- */
function crearCalle(scene, P, F, seed) {
  const rnd = mulberry(seed), B = new Batch(), R = rnd, pick = a => a[(R() * a.length) | 0];
  const addCrate = (x, y, z, ry, tz, ch) => {
    const w = .52, h = .28, d = .4, t = .022, Mc = M4(x, y, z, ry, 0, tz), lc = (g, lx, ly, lz) => B.add(g, P.wood, _t.multiplyMatrices(Mc, M4(lx, ly, lz)).clone(), ch);
    lc(boxG(w, t, d, 3.3), 0, t / 2, 0); lc(boxG(w, h, t, 3.3), 0, h / 2, d / 2 - t / 2); lc(boxG(w, h, t, 3.3), 0, h / 2, -d / 2 + t / 2);
    lc(boxG(t, h, d - 2 * t, 3.3), w / 2 - t / 2, h / 2, 0); lc(boxG(t, h, d - 2 * t, 3.3), -w / 2 + t / 2, h / 2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) lc(boxG(.035, h + .02, .035, 3.3), sx * (w / 2 - .0175), h / 2 + .01, sz * (d / 2 - .0175));
    return Mc;
  };
  const X = (s, lx) => s > 0 ? 4.6 + lx : -7.2 - lx;

  // suelo
  const gnd = new THREE.Mesh(planeG(400, 400), P.ground); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, -.03, -120); gnd.receiveShadow = true; scene.add(gnd);
  const road = new THREE.Mesh(planeG(6.3, 330, 6.3 / 4, 330 / 4), P.asphalt); road.rotation.x = -Math.PI / 2; road.position.set(-1.65, 0, -130); road.receiveShadow = true; scene.add(road);
  B.add(boxG(2.95, .15, 130, .5), P.sidewalk, M4(3.125, .075, -45), 0); B.add(boxG(2.25, .15, 130, .5), P.sidewalk, M4(-6.075, .075, -45), 0);
  B.add(boxG(.16, .15, 130, .5), P.concrete, M4(1.58, .075, -45)); B.add(boxG(.16, .15, 130, .5), P.concrete, M4(-4.88, .075, -45));
  // marcas viales (franjas)
  const mk = new THREE.MeshStandardMaterial({ color: '#e8e4d8', roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const lineG = []; for (let z = 18; z > -100; z -= 5) lineG.push(planeG(.14, 2.2).rotateX(-Math.PI / 2).translate(-1.65, .004, z - 1.1));
  for (let i = 0; i < 11; i++) lineG.push(planeG(.5, 6.0).rotateX(-Math.PI / 2).translate(-4.3 + i * .55 + (i > 5 ? .0 : 0), .004, -6.5).rotateY(0));
  const lg = mergeGeometries(lineG.map(g => g.toNonIndexed ? g.toNonIndexed() : g)); const lm = new THREE.Mesh(lg, mk); lm.receiveShadow = true; scene.add(lm);
  // la senda de cebra: rotada para cruzar la calle (franjas a lo largo de z)
  // (las franjas ya están a lo largo de z, separadas en x)

  // ------- casas -------
  const winY = f => f * 3.15 + 1.9;
  function ventana(s, zc, ly, ww, wh, lit, ch, grille, ac) {
    B.add(boxG(.1, wh + .24, ww + .24, .33), P.trim, M4(X(s, -.05), ly, zc), ch);
    const gl = lit ? pick(P.lit) : P.glass; B.add(planeG(ww, wh), gl, M4(X(s, -.11), ly, zc, s > 0 ? -Math.PI / 2 : Math.PI / 2), ch);
    B.add(boxG(.04, wh, .04, .33), P.trim, M4(X(s, -.125), ly, zc), ch); B.add(boxG(.04, .04, ww, .33), P.trim, M4(X(s, -.125), ly + wh * .1, zc), ch);
    B.add(boxG(.28, .08, ww + .4, .33), P.trim, M4(X(s, -.14), ly - wh / 2 - .16, zc), ch);
    if (grille) { for (let i = 0; i <= 6; i++) B.add(boxG(.025, wh + .1, .025, .33), P.iron, M4(X(s, -.2), ly, zc - ww / 2 + i * ww / 6), ch); B.add(boxG(.03, .03, ww + .06, .33), P.iron, M4(X(s, -.2), ly + wh / 2, zc), ch); B.add(boxG(.03, .03, ww + .06, .33), P.iron, M4(X(s, -.2), ly - wh / 2, zc), ch); }
    if (ac) B.add(boxG(.3, .42, .8, .33), P.metal, M4(X(s, -.2), ly - wh / 2 - .5, zc + ww / 2 + .55), ch);
  }
  function puerta(s, zc, ch, lit) {
    B.add(boxG(.12, 2.5, 1.4, .33), P.trim, M4(X(s, -.06), 1.4, zc), ch);
    B.add(boxG(.08, 2.3, 1.08, 1), lit ? P.doorWood : pick([P.doorWood, P.doorWood, P.dark]), M4(X(s, -.14), 1.3, zc), ch);
    B.add(planeG(.5, .9), P.lit[(R() * 4) | 0], M4(X(s, -.185), 1.85, zc, s > 0 ? -Math.PI / 2 : Math.PI / 2), ch);
    B.add(new THREE.SphereGeometry(.035, 6, 5), P.metal, M4(X(s, -.2), 1.25, zc + .4), ch);
    B.add(boxG(.1, .25, .3, .33), P.metal, M4(X(s, -.08), 1.5, zc + 1.0), ch);
  }
  function balcon(s, zc, fy, bw, ch) {
    B.add(boxG(1.1, .14, bw, .33), P.trim, M4(X(s, -.55), fy - .07, zc), ch);
    B.add(boxG(.06, .06, bw, 1), P.iron, M4(X(s, -1.08), fy + 1.0, zc), ch); B.add(boxG(.05, .05, bw, 1), P.iron, M4(X(s, -1.08), fy + .06, zc), ch);
    for (let i = 0; i <= Math.round(bw / .13); i++) B.add(boxG(.025, 1.0, .025, 1), P.iron, M4(X(s, -1.08), fy + .53, zc - bw / 2 + i * bw / Math.round(bw / .13)), ch);
    for (const sz of [-1, 1]) { B.add(boxG(1.0, .06, .06, 1), P.iron, M4(X(s, -.58), fy + 1.0, zc + sz * bw / 2), ch); for (let i = 1; i < 8; i++) B.add(boxG(.025, 1.0, .025, 1), P.iron, M4(X(s, -.08 - i * .125), fy + .53, zc + sz * bw / 2), ch); }
    if (R() < .8) { const pz = zc + (R() - .5) * (bw - .6); B.add(new THREE.CylinderGeometry(.14, .1, .2, 8), P.pot, M4(X(s, -.9), fy + .1, pz), ch); B.add(blobG(.2, R, .8), pick(P.leaf), M4(X(s, -.9), fy + .38, pz), ch); }
  }
  function casa(s, zc, w, pisos, ci, o = {}) {
    const ch = chunkOf(zc), H = pisos * 3.15 + .55, ry = s > 0 ? -Math.PI / 2 : Math.PI / 2, col = P.plaster[ci];
    B.add(boxG(7, H, w, .33), col, M4(X(s, 3.5), H / 2, zc), ch);
    B.add(boxG(.1, .95, w + .02, .33), P.zocalo, M4(X(s, -.05), .475, zc), ch);
    B.add(boxG(.5, .3, w + .3, .33), P.trim, M4(X(s, -.2), H - .1, zc), ch); B.add(boxG(.3, .55, w, .33), col, M4(X(s, .15), H + .27, zc), ch);
    if (pisos === 1 && o.tejas) { const a = Math.atan(1.7 / 7.8); B.add(boxG(8.0, .14, w + .9, .5), P.roof, M4(X(s, 3.0), H + .75, zc, 0, 0, s * a), ch); }
    else if (R() < .35) { B.add(new THREE.CylinderGeometry(.75, .75, 1.1, 10), P.metal, M4(X(s, 4.5), H + 1.2, zc + (R() - .5) * w * .4), ch); for (const sx of [-.5, .5]) for (const sz of [-.5, .5]) B.add(boxG(.06, .7, .06, 1), P.iron, M4(X(s, 4.5 + sx), H + .55, zc + sz), ch); }
    if (R() < .5) { const az = zc + (R() - .5) * w * .5; B.add(new THREE.CylinderGeometry(.02, .02, 3, 4), P.iron, M4(X(s, 2.5), H + 1.8, az), ch); for (let i = 0; i < 4; i++) B.add(boxG(.02, .02, 1.2 - i * .2, 1), P.iron, M4(X(s, 2.5), H + 1.3 + i * .5, az), ch); }
    const n = Math.max(1, Math.floor(w / 2.6)), sw = w / n, door = (R() * n) | 0, bal = pisos > 1 ? ((R() * n) | 0) : -1;
    for (let i = 0; i < n; i++) {
      const z = zc - w / 2 + sw * (i + .5);
      if (i === door) puerta(s, z, ch, o.lit); else ventana(s, z, winY(0) - .1, 1.15, 1.3, R() < .45, ch, R() < .7, false);
      for (let f = 1; f < pisos; f++) {
        if (f === 1 && i === bal) { balcon(s, z, f * 3.15 + .15, Math.min(sw - .3, 2.6), ch); B.add(boxG(.1, 2.5, 1.3, .33), P.trim, M4(X(s, -.05), f * 3.15 + 1.4, z), ch); B.add(planeG(1.0, 2.3), pick(P.lit), M4(X(s, -.11), f * 3.15 + 1.35, z, s > 0 ? -Math.PI / 2 : Math.PI / 2), ch); }
        else ventana(s, z, winY(f), 1.15, 1.35, R() < .6, ch, false, R() < .25);
      }
    }
    B.add(new THREE.CylinderGeometry(.045, .045, H - .5, 6), P.metal, M4(X(s, -.06), (H - .5) / 2 + .15, zc + w / 2 - .12), ch);
    if (s > 0 && !o.skip) { // frente de comercio: toldo y cartel
      const L = Math.hypot(1.2, .5), ph = -(Math.PI / 2 - Math.atan(.5 / 1.2)), aw = R() < .5 ? P.awning : P.awning2, ww = w - .5;
      B.add(planeG(ww, L, ww / 1.0, 1).rotateY(Math.PI / 2).rotateZ(ph), aw, M4(X(s, -.6), 2.55, zc)); B.add(planeG(ww, .4, ww, 1).rotateY(-Math.PI / 2), P.valance, M4(X(s, -1.2), 2.27, zc));
      B.add(boxG(.06, .06, ww, 1), P.iron, M4(X(s, -1.2), 2.45, zc)); B.add(planeG(1.5, .5), P.signs[(R() * 4) | 0], M4(X(s, -.09), 2.95 + (pisos > 1 ? 0 : -.1), zc, -Math.PI / 2));
    }
    if (R() < .3) B.add(planeG(.55, .8), P.poster, M4(X(s, -.015), 1.7, zc - w / 2 + .5, s > 0 ? -Math.PI / 2 : Math.PI / 2), ch);
    if (R() < .55) { const pz = zc + (R() - .5) * w * .7; B.add(new THREE.CylinderGeometry(.2, .15, .35, 8), P.pot, M4(X(s, -.45), .325, pz), ch); B.add(blobG(.3, R, .9), pick(P.leaf), M4(X(s, -.45), .7, pz), ch); }
  }
  // lados de la calle
  const sinCasas = (z0, z1) => (zc, w) => !(zc + w / 2 > Math.min(z0, z1) - 0 && zc - w / 2 < Math.max(z0, z1));
  for (const s of [-1, 1]) {
    let z = 16; let i = 0;
    while (z > -86) {
      const w = 5.2 + R() * 3.6, pisos = R() < .55 ? 2 : (R() < .15 ? 3 : 1), zc = z - w / 2;
      if (s > 0 && zc + w / 2 > -17.4 && zc - w / 2 < -30.6) { z = -30.6; continue; }
      casa(s, zc, w, pisos, (R() * P.plaster.length) | 0, { tejas: R() < .5, lit: R() < .3 }); z -= w + (R() < .2 ? 1.2 : 0); i++;
    }
  }
  // ------- verdulería -------
  const zc = -24, sh = { w: 13, H: 7.4 }, ch = chunkOf(zc), s = 1;
  B.add(boxG(7, 4.3, 13, .33), P.plaster[3], M4(X(s, 3.5), 5.25, zc), ch);
  for (const zz of [zc + 6, zc - 6]) B.add(boxG(7, 3.1, 1.1, .33), P.plaster[3], M4(X(s, 3.5), 1.55, zz), ch);
  B.add(boxG(.1, .95, 1.1, .33), P.zocalo, M4(X(s, -.05), .475, zc + 6), ch); B.add(boxG(.1, .95, 1.1, .33), P.zocalo, M4(X(s, -.05), .475, zc - 6), ch);
  B.add(boxG(.5, .3, 13.3, .33), P.trim, M4(X(s, -.2), 7.5, zc), ch); B.add(boxG(.3, .55, 13, .33), P.plaster[3], M4(X(s, .15), 7.67, zc), ch);
  B.add(boxG(.1, .22, 11, .33), P.trim, M4(X(s, -.05), 3.2, zc), ch);
  B.add(boxG(.34, .5, 10.8, 1), P.metal, M4(X(s, -.17), 3.0, zc), ch);
  B.add(boxG(6.2, .1, 10.8, .5), P.shopFloor, M4(X(s, 3.1), .1, zc), ch);
  const back = new THREE.Mesh(planeG(10.8, 3.0), P.interior); back.position.set(X(s, 6.0), 1.65, zc); back.rotation.y = -Math.PI / 2; scene.add(back);
  const ceil = new THREE.Mesh(planeG(6, 10.8), P.warm); ceil.rotation.x = Math.PI / 2; ceil.position.set(X(s, 3.0), 3.08, zc); scene.add(ceil);
  for (const zz of [zc + 5.4, zc - 5.4]) { const sw2 = new THREE.Mesh(planeG(6, 3.0), P.warm); sw2.position.set(X(s, 3.0), 1.65, zz + (zz > zc ? -.01 : .01)); sw2.rotation.y = zz > zc ? Math.PI : 0; scene.add(sw2); }
  // cartel
  B.add(boxG(.14, 1.42, 5.5, 1), P.zocalo, M4(X(s, -.07), 3.95, zc), ch); B.add(planeG(5.4, 1.35), P.sign, M4(X(s, -.145), 3.95, zc, -Math.PI / 2), ch);
  // ventanas de arriba
  for (const dz of [-4.4, -1.5, 1.5, 4.4]) { if (Math.abs(dz) === 1.5) continue; ventana(s, zc + dz, 5.95, 1.2, 1.35, R() < .6, ch, false, false); }
  balcon(s, zc, 4.75, 3.2, ch); B.add(boxG(.1, 2.5, 1.3, .33), P.trim, M4(X(s, -.05), 5.95, zc + 0), ch); B.add(planeG(1.0, 2.3), P.lit[1], M4(X(s, -.11), 5.9, zc, -Math.PI / 2), ch);
  // toldo
  const L = Math.hypot(1.9, .65), phi = -(Math.PI / 2 - Math.atan(.65 / 1.9));
  const aw = planeG(12.2, L, 12.2, 1).rotateY(Math.PI / 2).rotateZ(phi); B.add(aw, P.awning, M4(X(s, -.95), 2.675, zc), ch);
  B.add(planeG(12.2, .5, 12.2, 1).rotateY(-Math.PI / 2), P.valance, M4(X(s, -1.9), 2.14, zc), ch);
  B.add(boxG(.06, .06, 12.2, 1), P.iron, M4(X(s, -1.9), 2.38, zc), ch);
  for (const dz of [-5.6, -.2, 5.4]) { const rl = Math.hypot(1.85, 1.1), rg = new THREE.CylinderGeometry(.022, .022, rl, 5); rg.rotateX(Math.PI / 2).rotateY(0); const a = Math.atan2(1.1, 1.85); B.add(new THREE.CylinderGeometry(.022, .022, rl, 5), P.iron, M4(X(s, -.95), 1.8, zc + dz, 0, 0, (Math.PI / 2 - a)), ch); }
  // luces del local + mostrador
  const bulbs = []; for (let i = 0; i < 5; i++) { const bz = zc - 4.6 + i * 2.3; B.add(new THREE.SphereGeometry(.09, 8, 6), P.bulb, M4(X(s, 1.6), 2.6, bz), ch); B.add(new THREE.CylinderGeometry(.008, .008, .5, 3), P.iron, M4(X(s, 1.6), 2.85, bz), ch); bulbs.push(bz); }
  B.add(boxG(1.1, 1.0, 3.4, .5), P.wood, M4(X(s, 5.2), .65, zc - 3.6), ch); B.add(boxG(1.2, .06, 3.5, .5), P.doorWood, M4(X(s, 5.2), 1.18, zc - 3.6), ch);
  B.add(boxG(.35, .05, .5, 1), P.metal, M4(X(s, 5.1), 1.24, zc - 3.0), ch); B.add(new THREE.CylinderGeometry(.04, .06, .25, 6), P.metal, M4(X(s, 5.1), 1.35, zc - 3.0), ch);
  // mesa de exhibición pegada a la pared + cajones inclinados
  const zA0 = -18.9, zA1 = -29.1;
  B.add(boxG(.8, .06, zA0 - zA1, 1), P.doorWood, M4(X(s, -.55), .78, (zA0 + zA1) / 2), ch);
  for (let z = zA0 - .2; z > zA1; z -= 2.6) for (const lx of [-.2, -.9]) B.add(boxG(.06, .65, .06, 1), P.doorWood, M4(X(s, lx), .45, z), ch);
  const typesA = ['naranja', 'manzana', 'tomate', 'banana', 'manzanaV', 'limon', 'naranja', 'tomate', 'lechuga', 'manzana', 'papa', 'cebolla', 'naranja', 'manzanaV', 'banana', 'tomate', 'lechuga', 'limon'];
  let ia = 0; for (let z = zA0 - .3; z > zA1 + .2; z -= .545) { const tx = X(s, -.5), Mc = addCrate(tx, .81, z, 0, .24, ch); llenarCajon(F, typesA[ia++ % typesA.length], Mc); }
  // fila baja en el piso (con hueco para la caja misteriosa)
  const typesB = ['lechuga', 'papa', 'cebolla', 'naranja', 'tomate', 'manzana', 'banana', 'limon', 'manzanaV'];
  let ib = 0; for (let z = -18.9; z > -29.3; z -= .56) {
    if (z < -23.3 && z > -25.9) continue; const tx = X(s, -1.25) + (R() - .5) * .04, zz = z + (R() - .5) * .03; const Mc = addCrate(tx, .15, zz, (R() - .5) * .08, 0, ch); llenarCajon(F, typesB[ib++ % typesB.length], Mc);
    if ((ib % 3) === 0) { const M2 = addCrate(tx, .43, zz, (R() - .5) * .08, 0, ch); llenarCajon(F, typesB[(ib + 4) % typesB.length], M2); }
  }
  // cajones del interior
  let ic = 0; for (let z = zc + 4.8; z > zc - 1.5; z -= .56) { const Mc = addCrate(X(s, 2.2), .15, z, 0, 0, ch); llenarCajon(F, typesA[(ic++ * 2) % typesA.length], Mc); if (ic % 2) { const M2 = addCrate(X(s, 2.2), .43, z, 0, 0, ch); llenarCajon(F, typesB[ic % typesB.length], M2); } }
  // carteles de tiza
  for (const [zz, mt, ry2] of [[-19.4, P.chalk1, -1.25], [-28.7, P.chalk2, -1.9]]) { B.add(boxG(.04, .5, .62, 1), P.doorWood, M4(X(s, -1.85), .4, zz, 0, 0, 0), ch); B.add(planeG(.58, .44), mt, M4(X(s, -1.88 - .0), .42, zz, -Math.PI / 2), ch); B.add(boxG(.04, .4, .04, 1), P.doorWood, M4(X(s, -1.95), .2, zz - .22, 0, 0, 0), ch); B.add(boxG(.04, .4, .04, 1), P.doorWood, M4(X(s, -1.95), .2, zz + .22), ch); }
  // plantas junto al local
  for (const zz of [-17.9, -30.0]) { B.add(new THREE.CylinderGeometry(.26, .2, .5, 10), P.pot, M4(X(s, -.55), .4, zz), ch); B.add(blobG(.45, R, .9), P.leaf[0], M4(X(s, -.55), 1.0, zz), ch); B.add(blobG(.3, R, .9), P.leaf[1], M4(X(s, -.45), 1.4, zz + .1), ch); }
  F.done();
  // ------- árboles -------
  const COL = []; // círculos de colisión [x, z, r] para la caminata
  const arbol = (x, z, h = 3.6, sc = 1) => {
    if (x > 0) COL.push([x, z, .32]); const c = chunkOf(z); B.add(new THREE.CylinderGeometry(.09 * sc, .14 * sc, h, 7), P.trunk, M4(x, h / 2 + .15, z), c);
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, rr = R() * 1.0 * sc, r2 = (.9 + R() * .6) * sc; B.add(blobG(r2, R, .85), pick(P.leaf), M4(x + Math.cos(a) * rr, h + .6 + R() * 1.4 * sc, z + Math.sin(a) * rr), c); }
  };
  for (let z = 8; z > -86; z -= 12.5 + R() * 3) arbol(-5.7, z + R() * 2, 3.4 + R() * 1.0, .9 + R() * .4);
  arbol(1.95, -9.0, 3.8, 1.0); arbol(1.95, 7, 3.6, .95); for (let z = -36; z > -86; z -= 13 + R() * 4) arbol(1.95, z, 3.4 + R(), .9 + R() * .3);
  // palmeras de fondo
  for (const [x, z, h] of [[-9.5, -70, 11], [-10.5, -102, 12], [8.5, -88, 10.5], [-9.5, -128, 11]]) {
    const c = chunkOf(z); B.add(new THREE.CylinderGeometry(.14, .22, h, 7), P.trunk, M4(x, h / 2, z, 0, 0, .05), c);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, fr = planeG(3.2, .9); fr.translate(1.6, 0, 0); fr.rotateZ(-.35 - R() * .25); B.add(fr, P.frond, M4(x + .06 * h * .0, h + .1, z, a), c); }
  }
  // ------- autos -------
  const auto = (x, z, dirSign, pi) => {
    const c = chunkOf(z), body = new THREE.Shape(); const pts = [[-2.1, .32], [2.1, .32], [2.15, .58], [1.9, .78], [1.0, .88], [-1.8, .9], [-2.12, .78], [-2.12, .5]]; body.moveTo(...pts[0]); pts.slice(1).forEach(p => body.lineTo(...p)); body.closePath();
    const bg = new THREE.ExtrudeGeometry(body, { depth: 1.75, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 }); bg.translate(0, 0, -.875);
    const cab = new THREE.Shape(); [[.95, .86], [.42, 1.36], [-1.15, 1.38], [-1.78, .88]].forEach((p, i) => i ? cab.lineTo(...p) : cab.moveTo(...p)); cab.closePath();
    const cg = new THREE.ExtrudeGeometry(cab, { depth: 1.5, bevelEnabled: false }); cg.translate(0, 0, -.75);
    const R4 = M4(x, 0, z, (dirSign > 0 ? -Math.PI / 2 : Math.PI / 2)), mul = m => _t.multiplyMatrices(R4, m).clone(), paint = P.paint[pi % P.paint.length];
    bg.rotateX(0); B.add(bg, paint, mul(new THREE.Matrix4()), c); B.add(cg, P.carGlass, mul(new THREE.Matrix4()), c);
    B.add(boxG(1.52, .06, 1.6, 1), paint, mul(M4(0, 1.39, 0).setPosition(-.37, 1.4, 0)), c);
    for (const sx of [-1, 1]) for (const sz of [-1.32, 1.32]) { const wg = new THREE.CylinderGeometry(.33, .33, .22, 14); wg.rotateX(Math.PI / 2); B.add(wg, P.tire, mul(M4(sz, .33, sx * .8)), c); const hg = new THREE.CylinderGeometry(.18, .18, .24, 10); hg.rotateX(Math.PI / 2); B.add(hg, P.hub, mul(M4(sz, .33, sx * .8)), c); }
    for (const sx of [-1, 1]) { B.add(boxG(.06, .12, .3, 1), P.head, mul(M4(2.2, .65, sx * .6)), c); B.add(boxG(.06, .12, .3, 1), P.tail, mul(M4(-2.2, .7, sx * .62)), c); }
    B.add(boxG(.1, .12, 1.7, 1), P.iron, mul(M4(2.2, .4, 0)), c); B.add(boxG(.1, .12, 1.7, 1), P.iron, mul(M4(-2.2, .4, 0)), c);
  };
  [[-3.95, -4, 1, 0], [-3.95, -27, -1, 3], [-3.95, -49, 1, 1], [-3.95, -72, -1, 4], [.55, -13, -1, 2], [.55, -41, 1, 5], [.55, -64, -1, 0]].forEach(a => auto(...a));
  // ------- postes, cables, faroles -------
  const poleZ = [4, -16, -36, -56, -76], px = -5.3;
  const wires = [], arms = [[8.5, 1.8, [-.85, -.3, .3, .85]], [7.55, 1.2, [-.5, .5]]];
  const wire = (a, b, sag, r = .011) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(V3(lerp(a.x, b.x, t), lerp(a.y, b.y, t) - sag * 4 * t * (1 - t), lerp(a.z, b.z, t))); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 4, false); B.add(g, P.wire, new THREE.Matrix4(), chunkOf((a.z + b.z) / 2)); };
  poleZ.forEach((z, i) => {
    const c = chunkOf(z); B.add(new THREE.CylinderGeometry(.1, .15, 9.3, 8), P.poleMat, M4(px, 4.65, z), c);
    for (const [y, len] of arms) { B.add(boxG(len, .12, .1, 1), P.poleMat, M4(px, y, z), c); }
    for (const [y, len, offs] of arms) for (const o of offs) B.add(new THREE.CylinderGeometry(.03, .045, .14, 6), P.trim, M4(px + o, y + .12, z), c);
    if (i % 2 === 0) B.add(new THREE.CylinderGeometry(.22, .22, .7, 10), P.metal, M4(px, 6.6, z + .25), c);
    if (i % 2 === 1 && i > 0) { B.add(boxG(1.9, .08, .08, 1), P.iron, M4(px + .95, 8.05, z, 0, 0, .12), c); B.add(boxG(.5, .12, .22, 1), P.iron, M4(px + 1.9, 8.2, z), c); B.add(boxG(.42, .02, .16, 1), P.lampGlow, M4(px + 1.9, 8.13, z), c); }
    if (i < poleZ.length - 1) { const zn = poleZ[i + 1]; for (const [y, len, offs] of arms) for (const o of offs) wire(V3(px + o, y + .2, z), V3(px + o, y + .2, zn), .55 + R() * .2); }
  });
  wire(V3(px + .85, 8.7, -16), V3(4.6, 6.9, -9), 1.2); wire(V3(px - .3, 8.7, -16), V3(4.6, 6.2, -12), 1.1); wire(V3(px + .3, 8.7, -36), V3(4.6, 7.1, -33), 1.2); wire(V3(px + .85, 8.7, 4), V3(4.6, 6.4, 6), 1.2); wire(V3(px + .5, 7.75, -56), V3(4.6, 6.5, -60), 1.0); wire(V3(px, 8.7, -36), V3(-7.2, 5.5, -39), .6); wire(V3(px, 7.75, -16), V3(-7.2, 5.5, -19), .6);
  // cuerda de luces en la calle (banderines)
  // ------- skyline lejano -------
  for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8 + R() * 3, h = 8 + R() * 24, w = 6 + R() * 8, z = -102 - R() * 30; B.add(boxG(w, h, w, .1), pick(P.skyline), M4(x, h / 2, z), chunkOf(z)); if (R() < .6) B.add(planeG(w * .8, 1.2), P.lit[(R() * 4) | 0], M4(x, h * (.3 + R() * .5), z + w / 2 + .05), chunkOf(z)); }
  for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, z = -92 - i * 5, h = 7 + R() * 9; B.add(boxG(10, h, 8, .1), pick(P.skyline), M4(side * 14, h / 2, z), chunkOf(z)); }
  // fachada que cierra la calle al fondo
  B.add(boxG(26, 14, 6, .33), P.plaster[2], M4(-1.5, 7, -90)); for (let i = 0; i < 6; i++) B.add(planeG(1.3, 1.6), P.lit[i % 4], M4(-9 + i * 3.4, 5 + (i % 2) * 4, -86.95));
  COL.push([4.0, -33.2, .85], [4.0, -13.4, .85], [4.0, -6.6, .85], [4.05, -15.9, .5]);
  return { bulbs, zcShop: zc, B, COL };
}

/* ============================== CIELO, LUCES, POST ============================== */
const SKY_VS = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.9999; }`;
const SKY_FS = `
varying vec3 vDir; uniform vec3 uSun; uniform float uTime; uniform vec3 cTop,cMid,cHor,cSun,cCloudLo,cCloudHi; uniform float uCloud;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
void main(){
  vec3 d = normalize(vDir); float h = clamp(d.y,0.,1.); float sd = max(dot(d,normalize(uSun)),0.);
  vec3 col = mix(cHor, cMid, smoothstep(0.0,0.2,h)); col = mix(col, cTop, smoothstep(0.1,0.85,h));
  col += cSun * (pow(sd,6.)*.35 + pow(sd,48.)*.9);
  if(d.y > 0.0){
    vec2 uv = d.xz/(d.y+0.22)*0.8 + vec2(uTime*0.004,0.);
    float n = fbm(uv*1.35); float c = smoothstep(0.44,0.78,n) * uCloud;
    float n2 = fbm(uv*1.35 + normalize(uSun.xz+1e-4)*0.12); float lit = clamp((n - n2)*5.0+0.45,0.,1.);
    float rim = pow(sd,3.)*1.0;
    vec3 cc = mix(cCloudLo, cCloudHi, clamp(lit*0.85 + rim*0.9,0.,1.)); cc += cSun*pow(sd,10.)*0.6*lit;
    col = mix(col, cc, c * smoothstep(0.0,0.1,h) * 0.95);
  }
  col += vec3(6.0,4.3,2.6) * smoothstep(0.99935,0.99975,sd) * (d.y>-0.05?1.:0.);
  if(d.y < 0.0) col = mix(cHor, cHor*0.7, clamp(-d.y*6.,0.,1.));
  gl_FragColor = vec4(col,1.0);
}`;
function crearCielo(pal) {
  const u = { uSun: { value: V3(-.5, .15, -.8).normalize() }, uTime: { value: 0 }, uCloud: { value: 1 }, ...Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, { value: new THREE.Color(v[0], v[1], v[2]) }])) };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), m); mesh.renderOrder = -10; mesh.frustumCulled = false; return mesh;
}
const PAL_ATARDECER = { cTop: [.14, .13, .42], cMid: [.88, .36, .52], cHor: [1.9, .92, .52], cSun: [2.4, 1.15, .45], cCloudLo: [.5, .2, .38], cCloudHi: [2.6, 1.15, .55] };
const PAL_MAGIC = { cTop: [.05, .04, .22], cMid: [.32, .1, .44], cHor: [.9, .34, .4], cSun: [0, 0, 0], cCloudLo: [.2, .1, .3], cCloudHi: [.35, .22, .45] };
const PAL_PASTEL = { cTop: [.52, .7, 1.0], cMid: [1.0, .72, .86], cHor: [1.3, 1.05, .98], cSun: [1.4, 1.0, .8], cCloudLo: [.95, .82, .95], cCloudHi: [1.7, 1.5, 1.45] };

const FINAL_SHADER = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1.35 }, uGrain: { value: .045 }, uFade: { value: 0 }, uFadeCol: { value: new THREE.Color(0, 0, 0) }, uSat: { value: 1.3 }, uWarm: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uVig,uGrain,uFade,uSat,uWarm; uniform vec3 uFadeCol; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec4 c = texture2D(tDiffuse,vUv); float l = dot(c.rgb,vec3(.299,.587,.114)); c.rgb = mix(vec3(l),c.rgb,uSat); c.rgb = (c.rgb-.5)*1.14+.5;
    c.rgb *= mix(vec3(1.0),vec3(1.04,1.0,.95),uWarm);
    vec2 q = vUv-.5; q.x*=.85; float v = 1.-dot(q,q)*uVig; c.rgb *= smoothstep(0.0,1.0,clamp(v,0.,1.))*.35+.65*clamp(v+.15,0.,1.);
    float g = h(vUv*vec2(1013.,677.)+fract(uTime*7.13)*97.)-.5; c.rgb += g*uGrain*(1.-l*.6);
    c.rgb = mix(c.rgb,uFadeCol,uFade); gl_FragColor = vec4(c.rgb,1.); }`,
};

/* ---- partículas (puntos blandos) ---- */
class Puntos {
  constructor(max, additive, scene, spark = false) {
    this.max = max; this.n = 0; this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 3); this.sz = new Float32Array(max); this.al = new Float32Array(max);
    this.v = new Float32Array(max * 3); this.life = new Float32Array(max); this.age = new Float32Array(max); this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.s0 = new Float32Array(max); this.grow = new Float32Array(max);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(this.sz, 1)); g.setAttribute('aAlpha', new THREE.BufferAttribute(this.al, 1));
    this.geo = g; this.u = { uScale: { value: 500 } };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
      vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aAlpha; varying vec3 vC; varying float vA; uniform float uScale; void main(){ vC=aColor; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(aSize*uScale/max(-mv.z,.05),0.,220.); }`,
      fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q)*2.; float a=exp(-r*r*${spark ? '5.0' : '3.2'}); ${spark ? 'a += max(0.,1.-abs(q.x)*16.)*max(0.,1.-abs(q.y)*2.2)*.9 + max(0.,1.-abs(q.y)*16.)*max(0.,1.-abs(q.x)*2.2)*.9;' : ''} a*=smoothstep(1.,.7,r); gl_FragColor=vec4(vC, a*vA); }`,
    });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 20 : 15; scene.add(this.mesh);
  }
  spawn(x, y, z, vx, vy, vz, col, size, life, grav = 0, drag = 0, alpha = 1, grow = 0) {
    const i = this.n < this.max ? this.n++ : (this._r = ((this._r || 0) + 1) % this.max); const k = i * 3;
    this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.c[k] = col[0]; this.c[k + 1] = col[1]; this.c[k + 2] = col[2];
    this.s0[i] = size; this.sz[i] = size; this.life[i] = life; this.age[i] = 0; this.grav[i] = grav; this.drag[i] = drag; this.al[i] = alpha; this.grow[i] = grow; this.a0 = alpha; this['A' + i] = alpha;
  }
  update(dt, scale) {
    this.u.uScale.value = scale;
    for (let i = 0; i < this.n; i++) {
      if (this.age[i] >= this.life[i]) { this.al[i] = 0; this.sz[i] = 0; continue; }
      this.age[i] += dt; const k = i * 3, t = this.age[i] / this.life[i], d = Math.exp(-this.drag[i] * dt);
      this.v[k] *= d; this.v[k + 1] = this.v[k + 1] * d - this.grav[i] * dt; this.v[k + 2] *= d;
      this.p[k] += this.v[k] * dt; this.p[k + 1] += this.v[k + 1] * dt; this.p[k + 2] += this.v[k + 2] * dt;
      const A = this['A' + i]; this.al[i] = A * Math.min(1, t * 8) * (1 - t) * (1 - t) * 1.2 > 0 ? Math.min(A * Math.min(1, t * 10) * (1 - t * t), 1.5) : 0; this.sz[i] = this.s0[i] * (1 + this.grow[i] * t);
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.aSize.needsUpdate = this.geo.attributes.aAlpha.needsUpdate = true;
  }
}

/* ============================== NAVIDAD: decoración, vida y atmósfera ============================== */
function tuboEntre(a, b, r, seg = 6) {
  const d = _v2.copy(b).sub(a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)));
}
const catenaria = (a, b, sag, n = 14) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push(new THREE.Vector3(lerp(a.x, b.x, t), lerp(a.y, b.y, t) - sag * 4 * t * (1 - t), lerp(a.z, b.z, t))); } return p; };

function crearNavidad(scene, T, P, B0) {
  const D = { tex: [], mats: [], update: null };
  const rnd = mulberry(2024), B = B0, poolG = [], M = (o) => { const m = new THREE.MeshStandardMaterial(o); m.envMapIntensity = .5; D.mats.push(m); return m; };
  const BAS = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }); m.userData.noCast = true; D.mats.push(m); return m; };
  const SOL = c => virt(P.VT.sol, c), SHI = c => virt(P.VT.shiny, c), BV = (r, g, b) => virt(P.VT.emit, new THREE.Color(r, g, b));
  const pine = SOL('#1c6a3c'), pine2 = SOL('#2a8049'), red = SHI('#d9262e'), gold = SHI('#ffcb4a'),
    white = SOL('#f7f4ee'), brown = SOL('#5a3a24'), giftB = SOL('#3a7bd5'), giftG = SOL('#2fae6d'), giftP = SOL('#d85fa8');
  const bulbM = [[3.4, .35, .3], [.4, 2.6, .7], [3.2, 2.5, .6], [.5, 1.2, 3.2]].map(c => BAS(...c)); D.bulbM = bulbM;
  const halo = new Puntos(520, true, scene, false); D.halo = halo;
  const H = (x, y, z, s, c = [1.5, 1.1, .7], a = .85) => { halo.spawn(x, y, z, 0, 0, 0, c, s, 1e7, 0, 0, a, 0); halo.age[Math.min(halo.n, halo.max) - 1] = 1.5e6; };
  const bulbCols = [[1.8, .5, .45], [.6, 1.7, .9], [1.7, 1.5, .7], [.7, 1.1, 1.8]];
  const bulbG = new THREE.SphereGeometry(.05, 6, 5); let nb = 0;
  const bulb = (p, ci, ch, halos = true) => { B.add(bulbG, bulbM[ci % 4], M4(p.x, p.y - .03, p.z), ch); if (halos && (nb++ % 3) === 0) H(p.x, p.y - .03, p.z, .2, bulbCols[ci % 4], .8); };
  const wireG = [];
  const cuerda = (a, b, sag, step = .45, drop = .06) => {
    const pts = catenaria(a, b, sag, 16), cur = new THREE.CatmullRomCurve3(pts); wireG.push(new THREE.TubeGeometry(cur, 16, .0065, 4, false));
    const n = Math.max(2, Math.round(a.distanceTo(b) / step)); for (let i = 1; i < n; i++) { const p = cur.getPoint(i / n); bulb(p, i + ((rnd() * 4) | 0), chunkOf(p.z)); B.add(new THREE.CylinderGeometry(.004, .004, .07, 3), P.wire, M4(p.x, p.y, p.z), chunkOf(p.z)); }
  };
  // --- farolas bastón de caramelo + cuerdas cruzadas ---
  const cv2 = cv(64, 256), cx = cv2.getContext('2d'); cx.fillStyle = '#f6f1e6'; cx.fillRect(0, 0, 64, 256); cx.fillStyle = '#d6262d';
  for (let i = -2; i < 6; i++) { cx.beginPath(); cx.moveTo(0, i * 64); cx.lineTo(64, i * 64 - 32 + 0); cx.lineTo(64, i * 64 + 0); cx.lineTo(0, i * 64 + 32); cx.fill(); }
  cx.fillStyle = 'rgba(255,255,255,.18)'; cx.fillRect(10, 0, 8, 256);
  const candyT = mkTex(cv2, 1, 7, true, 4); D.tex.push(candyT); const candy = M({ color: '#fff', map: candyT, roughness: .35, metalness: .05 });
  const lampMat = BV(3.4, 2.5, 1.4);
  const lampsZ = [-10, -20, -30, -40, -50, -62], LX = [1.66, -4.88];
  for (const z of lampsZ) for (const x of LX) {
    const ch = chunkOf(z), dirIn = x > 0 ? -1 : 1;
    B.add(new THREE.CylinderGeometry(.055, .075, 5.0, 10), candy, M4(x, 2.65, z), ch);
    B.add(new THREE.SphereGeometry(.1, 8, 6), red, M4(x, .3, z), ch);
    B.add(new THREE.TorusGeometry(.13, .02, 5, 12), pine2, M4(x, 5.0, z, 0, Math.PI / 2), ch);
    B.add(tuboEntre(V3(x, 5.1, z), V3(x + dirIn * .55, 5.35, z), .03), red, M4(0, 0, 0), ch);
    B.add(new THREE.CylinderGeometry(.14, .1, .26, 8), P.dark, M4(x + dirIn * .55, 5.2, z), ch);
    B.add(new THREE.SphereGeometry(.1, 8, 6), lampMat, M4(x + dirIn * .55, 5.05, z), ch);
    B.add(new THREE.ConeGeometry(.2, .14, 8), red, M4(x + dirIn * .55, 5.4, z), ch);
    H(x + dirIn * .55, 5.05, z, 1.3, [2.2, 1.5, .8], .9);
    // charco de luz en el piso
    poolG.push(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2).translate(x + dirIn * .8, .17, z));
  }
  for (let i = 0; i < lampsZ.length; i++) {
    const z = lampsZ[i]; const a = V3(LX[1] + .55, 5.3, z), b = V3(LX[0] - .55, 5.3, z); cuerda(a, b, .75);
    if (i < lampsZ.length - 1) for (const x of LX) { const dirIn = x > 0 ? -1 : 1; cuerda(V3(x + dirIn * .55, 5.3, z), V3(x + dirIn * .55, 5.3, lampsZ[i + 1]), .55, .5); }
  }
  // --- fachada de la verdulería: luces en cornisa + toldo + guirnaldas ---
  const zc = -24;
  for (let z = zc - 6.4; z <= zc + 6.45; z += .5) bulb(V3(4.36, 7.38, z), Math.round((z + 40) / .5), chunkOf(zc), (nb % 2) === 0);
  for (let z = zc - 5.9; z <= zc + 5.95; z += .42) { const j = (z + 40) / .42; bulb(V3(2.66, 2.28 - ((j | 0) % 2) * .12, z), j | 0, chunkOf(zc), false); }
  wireG.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(catenaria(V3(2.66, 2.4, zc - 6.1), V3(2.66, 2.4, zc + 6.1), 0, 4)), 4, .006, 4));
  const guirnalda = (a, b, sag, r = .05, baub = true) => {
    const pts = catenaria(a, b, sag, 12), cur = new THREE.CatmullRomCurve3(pts); B.add(new THREE.TubeGeometry(cur, 14, r, 6, false), pine, M4(0, 0, 0), chunkOf(a.z));
    const n = Math.round(a.distanceTo(b) / .32); for (let i = 1; i < n; i++) { const p = cur.getPoint(i / n); B.add(new THREE.SphereGeometry(r * .75, 6, 5), i % 3 ? red : gold, M4(p.x, p.y - r * .5, p.z), chunkOf(a.z)); if (i % 3 === 0) bulb(V3(p.x, p.y + .03, p.z + .1), i, chunkOf(a.z), false); }
  };
  for (let z = zc - 5.6; z < zc + 5.5; z += 2.8) guirnalda(V3(2.5, 2.2, z), V3(2.5, 2.2, z + 2.8), .28, .045);
  guirnalda(V3(3.5, 5.62, zc - 1.65), V3(3.5, 5.62, zc + 1.65), .22, .05);
  // coronas
  const corona = (x, y, z, r) => {
    const ch = chunkOf(z), mR = (rx) => M4(x, y, z, Math.PI / 2, 0, 0);
    const tor = new THREE.TorusGeometry(r, r * .26, 7, 22); tor.rotateY(Math.PI / 2); B.add(tor, pine, M4(x, y, z), ch);
    const tor2 = new THREE.TorusGeometry(r * 1.0, r * .18, 6, 20); tor2.rotateY(Math.PI / 2); tor2.translate(-.015, 0, 0); B.add(tor2, pine2, M4(x, y, z), ch);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + rnd() * .3; B.add(new THREE.SphereGeometry(r * .1, 5, 4), i % 2 ? red : gold, M4(x - r * .22, y + Math.sin(a) * r, z + Math.cos(a) * r), ch); }
    B.add(new THREE.SphereGeometry(r * .2, 6, 5), red, M4(x - r * .1, y - r, z), ch);
    for (const sg of [-1, 1]) { const cg = new THREE.ConeGeometry(r * .17, r * .5, 5); cg.rotateX(Math.PI / 2 * 0); cg.rotateZ(sg * 2.0); B.add(cg, red, M4(x - r * .12, y - r - r * .02, z + sg * r * .26), ch); B.add(new THREE.BoxGeometry(r * .05, r * .6, r * .08), red, M4(x - r * .12, y - r - r * .4, z + sg * r * .1, 0, 0, sg * .3), ch); }
  };
  corona(4.43, 6.45, zc, .5); for (const dz of [-4.4, 4.4]) corona(4.4, 5.95, zc + dz, .42); for (const dz of [-6, 6]) corona(4.58, 1.95, zc + dz, .33);
  // cartel navideño en el balcón
  const bc = cv(512, 112), bx = bc.getContext('2d'); bx.fillStyle = '#c8202a'; bx.fillRect(0, 0, 512, 112); bx.strokeStyle = '#ffd24a'; bx.lineWidth = 6; bx.strokeRect(8, 8, 496, 96);
  bx.fillStyle = 'rgba(255,255,255,.12)'; bx.fillRect(0, 0, 512, 42); bx.font = '900 62px "Trebuchet MS",Arial,sans-serif'; bx.textAlign = 'center'; bx.textBaseline = 'middle'; bx.lineWidth = 8; bx.strokeStyle = '#6e0f16'; bx.strokeText('¡Felices Fiestas!', 256, 58); bx.fillStyle = '#fff6d8'; bx.fillText('¡Felices Fiestas!', 256, 58);
  const banT = new THREE.CanvasTexture(bc); banT.colorSpace = THREE.SRGBColorSpace; banT.anisotropy = 4; D.tex.push(banT); const banM = M({ color: '#fff', map: banT, roughness: .8, side: THREE.DoubleSide });
  B.add(new THREE.PlaneGeometry(3.0, .66), banM, M4(3.44, 5.25, zc, -Math.PI / 2), chunkOf(zc));
  // gorro de Papá Noel sobre el cartel
  { const x = 4.42, y = 4.7, z = zc + 2.55, ch = chunkOf(zc); B.add(new THREE.ConeGeometry(.3, .62, 10), red, M4(x, y + .3, z, 0, 0, -.45), ch); B.add(new THREE.TorusGeometry(.26, .09, 6, 14), white, M4(x - .02, y + .02, z, 0, Math.PI / 2 + .1, 0, 1, 1, 1), ch); B.add(new THREE.SphereGeometry(.1, 8, 6), white, M4(x, y + .68, z - .22), ch); }
  // balanza colgante con bolsa de naranjas
  { const x = 2.7, z = zc + 2.2, ch = chunkOf(zc), y = 2.38, dc = cv(128, 128), dx = dc.getContext('2d'); dx.fillStyle = '#f6f2e4'; dx.beginPath(); dx.arc(64, 64, 62, 0, 7); dx.fill(); dx.strokeStyle = '#222'; dx.lineWidth = 3; dx.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; dx.beginPath(); dx.moveTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); dx.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); dx.stroke(); } dx.strokeStyle = '#d22'; dx.lineWidth = 4; dx.beginPath(); dx.moveTo(64, 64); dx.lineTo(90, 40); dx.stroke(); dx.font = 'bold 16px Arial'; dx.fillStyle = '#222'; dx.textAlign = 'center'; dx.fillText('KG', 64, 96);
    const dT = new THREE.CanvasTexture(dc); dT.colorSpace = THREE.SRGBColorSpace; D.tex.push(dT); const dM = M({ color: '#fff', map: dT, roughness: .4 });
    B.add(new THREE.CylinderGeometry(.008, .008, .5, 4), P.iron, M4(x, y - .25, z), ch); B.add(new THREE.CylinderGeometry(.17, .17, .08, 16), P.metal, M4(x, y - .55, z, 0, Math.PI / 2), ch);
    B.add(new THREE.CircleGeometry(.155, 20), dM, M4(x - .045, y - .55, z, -Math.PI / 2), ch); B.add(new THREE.TorusGeometry(.03, .008, 5, 10), P.metal, M4(x, y - .27, z), ch);
    B.add(tuboEntre(V3(x, y - .72, z), V3(x, y - .85, z), .006), P.iron, M4(0, 0, 0), ch);
    B.add(new THREE.SphereGeometry(.17, 10, 8), P.straw, M4(x, y - 1.05, z, 0, 0, 0, 1, 1.15, 1), ch); for (let i = 0; i < 4; i++) B.add(new THREE.SphereGeometry(.07, 8, 6), red, M4(x - .1 + (i % 2) * .15, y - 1.02 + (i >> 1) * .06, z + (i % 3 - 1) * .08), ch);
    for (let i = 0; i < 3; i++) B.add(new THREE.SphereGeometry(.075, 8, 6), P.paint[4], M4(x + .02, y - 1.1 + i * .01, z + (i - 1) * .11), ch); }
  // --- árboles de Navidad ---
  const arbolN = (x, z, sc = 1) => {
    const ch = chunkOf(z); B.add(new THREE.CylinderGeometry(.09 * sc, .12 * sc, .45 * sc, 6), brown, M4(x, .2 + .22 * sc, z), ch); const tiers = [[.95, .95, .55], [.78, .85, 1.2], [.6, .8, 1.8], [.42, .75, 2.38]];
    tiers.forEach(([r, h, y], k) => { B.add(new THREE.ConeGeometry(r * sc, h * sc, 11), k % 2 ? pine2 : pine, M4(x, .15 + y * sc, z), ch); B.add(new THREE.TorusGeometry(r * sc * .78, .03 * sc, 4, 14), white, M4(x, .15 + (y - h * .32) * sc, z, 0, Math.PI / 2), ch);
      for (let i = 0; i < 7; i++) { const a = rnd() * 6.283, f = .35 + rnd() * .5, rr0 = r * f * sc, yy = .15 + (y + h * (.5 - f)) * sc * 1 - h * .0; B.add(new THREE.SphereGeometry(.055 * sc, 7, 6), i % 3 === 0 ? gold : red, M4(x + Math.cos(a) * rr0, .15 + (y - h * .5 + h * (1 - f) * .95) * sc, z + Math.sin(a) * rr0), ch); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + k, f = .55; const p = V3(x + Math.cos(a) * r * f * sc * .98, .15 + (y - h * .5 + h * (1 - f) * .95) * sc - .06, z + Math.sin(a) * r * f * sc * .98); bulb(p, i + k, ch, i % 2 === 0); } });
    const star = new THREE.OctahedronGeometry(.16 * sc, 0); star.scale(1, 1.25, .4); B.add(star, BV(3.2, 2.6, .9), M4(x, .15 + 3.05 * sc, z, 0, 0, .3), ch); H(x, .15 + 3.05 * sc, z, .9, [2, 1.6, .6], .9);
    [[.55, giftB], [-.5, giftG], [.15, giftP]].forEach(([o, gm], i) => { const gx = x + o * 1.05, gz = z + (i - 1) * .55 + .6, s = .26 + (i % 2) * .1; B.add(boxG(s, s, s, 1), gm, M4(gx, .15 + s / 2, gz, i), ch); B.add(boxG(s + .01, s + .01, .04, 1), gold, M4(gx, .15 + s / 2, gz, i), ch); B.add(boxG(.04, s + .01, s + .01, 1), gold, M4(gx, .15 + s / 2, gz, i), ch); });
  };
  arbolN(4.0, -13.4, .92); arbolN(4.0, -33.2, .95); arbolN(4.0, -6.6, .9);
  // --- bicicleta estacionada ---
  { const bm = M4(4.05, .15, -15.9, Math.PI / 2, .16, 0), ch = chunkOf(-15.9), rb = SHI('#d63a3a'), chromeM = SHI('#c9ced6');
    const put = (g, m, loc) => B.add(g, m, _t.multiplyMatrices(bm, loc).clone(), ch);
    for (const wx of [-.52, .52]) { const tg = new THREE.TorusGeometry(.33, .02, 5, 24); put(tg, P.tire, M4(wx, .33, 0)); put(new THREE.TorusGeometry(.3, .006, 3, 20), chromeM, M4(wx, .33, 0)); for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(.6, .004, .004), chromeM, M4(wx, .33, 0, 0, 0, i / 6 * Math.PI)); put(new THREE.CylinderGeometry(.03, .03, .08, 6).rotateX(Math.PI / 2), chromeM, M4(wx, .33, 0)); }
    const tb = (a, b, r = .016, m = rb) => put(tuboEntre(V3(...a), V3(...b), r), m, M4(0, 0, 0));
    tb([0, .3, 0], [-.12, .78, 0]); tb([-.1, .72, 0], [.38, .72, 0]); tb([0, .3, 0], [.38, .68, 0]); tb([0, .3, 0], [-.52, .33, .0], .012); tb([-.1, .72, 0], [-.52, .33, 0], .012); tb([.38, .72, 0], [.52, .33, 0], .014, chromeM);
    tb([.38, .72, 0], [.42, .98, 0], .014, chromeM); tb([.42, .98, -.2], [.42, .98, .2], .011, chromeM); put(new THREE.BoxGeometry(.2, .035, .11), P.dark, M4(-.14, .81, 0)); tb([-.12, .78, 0], [-.13, .8, 0], .014, chromeM);
    for (const sg of [-1, 1]) { put(new THREE.CylinderGeometry(.03, .03, .09, 6), P.dark, M4(.42, .98, sg * .21, 0, Math.PI / 2)); put(new THREE.BoxGeometry(.1, .012, .06), P.dark, M4(0, .3, sg * .1)); }
    const bk = boxG(.26, .2, .32, 1.4); put(bk, P.straw, M4(.56, .78, 0)); for (let i = 0; i < 3; i++) put(new THREE.SphereGeometry(.06, 7, 6), i === 1 ? gold : red, M4(.56 + (i - 1) * .02, .92, (i - 1) * .09)); }
  // charcos reflectantes
  const pc = cv(256, 256), px = pc.getContext('2d'), rP = mulberry(8); px.clearRect(0, 0, 256, 256); px.fillStyle = '#fff'; px.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, r = 92 + Math.sin(a * 3 + 1) * 18 + Math.sin(a * 5) * 10 + rP() * 4; i ? px.lineTo(128 + Math.cos(a) * r * 1.2, 128 + Math.sin(a) * r * .8) : px.moveTo(128 + Math.cos(a) * r * 1.2, 128 + Math.sin(a) * r * .8); } px.fill();
  const pg = px.createRadialGradient(128, 128, 60, 128, 128, 128); const alp = new THREE.CanvasTexture(pc); D.tex.push(alp);
  const puddleM = new THREE.MeshStandardMaterial({ color: '#1b1822', roughness: .04, metalness: .92, envMapIntensity: 1.2, transparent: true, alphaMap: alp, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); D.mats.push(puddleM);
  const puddG = [];
  [[2.0, .152, -7.5, 1.1], [2.95, .152, -12.5, .9], [2.15, .152, -19.4, 1.2], [3.0, .152, -22.3, .8], [.4, .006, -6, 1.8], [-1.5, .006, -15, 2.2], [-2.6, .006, -26, 2.0], [-.3, .006, -36, 2.4], [-5.9, .152, -14, 1], [-6.2, .152, -25, 1.1], [-5.9, .152, -35, 1]].forEach(([x, y, z, s]) => { puddG.push(new THREE.PlaneGeometry(s * 1.7, s * 1.7).rotateX(-Math.PI / 2).rotateY(rP() * 3).translate(x, y, z)); });
  { const pm = new THREE.Mesh(mergeGeometries(puddG), puddleM); pm.renderOrder = 2; scene.add(pm); const poolM = new THREE.MeshBasicMaterial({ map: T.glow, color: new THREE.Color(1.1, .62, .3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55, fog: false }); D.mats.push(poolM);
    const pl = new THREE.Mesh(mergeGeometries(poolG), poolM); pl.renderOrder = 3; scene.add(pl); }
  // alcantarilla con vapor
  B.add(new THREE.CylinderGeometry(.34, .34, .02, 18), P.iron, M4(-1.2, .012, -9)); B.add(new THREE.TorusGeometry(.34, .02, 4, 18).rotateX(Math.PI / 2), P.metal, M4(-1.2, .02, -9));
  // construir geometría estática
  const wm = wireG.length ? mergeGeometries(wireG) : null; if (wm) B.add(wm, P.wire, new THREE.Matrix4());
  B.build(scene);
  const bubbles = [], bTex = null;
  // --- pájaros ---
  const birds = []; const bmat = new THREE.MeshBasicMaterial({ color: '#2b1f3a', side: THREE.DoubleSide, fog: false }); D.mats.push(bmat);
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, .35, -.25, 0, 0, -.55, 0, 0, 0, 0, 0, -.55, -1, .35, -.25], 3)); D.wing = wing;
  for (let i = 0; i < 4; i++) { const g = new THREE.Mesh(wing, bmat); g.frustumCulled = false; g.scale.setScalar(.7); g.userData = { c: V3(-2 + rnd() * 6, 14 + rnd() * 8, -50 - rnd() * 30), R: 8 + rnd() * 10, w: (.12 + rnd() * .08) * (i % 2 ? 1 : -1), ph: rnd() * 6 }; scene.add(g); birds.push(g); }
  const soft = new Puntos(420, false, scene); D.soft = soft; let steamT = 0, snowT = 0;
  D.update = (dt, t, cam, ps) => {
    halo.update(dt, ps); soft.update(dt, ps);
    bulbM.forEach((m, i) => { const k = .75 + 1.5 * Math.max(0, Math.sin(t * 2.2 + i * 1.6)); m.color.setRGB(bulbCols[i][0] * k * .95, bulbCols[i][1] * k * .95, bulbCols[i][2] * k * .95); });
    bubbles.forEach(s => { const u = s.userData, y = u.b.y + Math.sin(t * u.sp + u.ph) * .5 + ((t * .05 * u.sp * 3) % 3); s.position.set(u.b.x + Math.sin(t * .4 + u.ph) * .4, y, u.b.z); });
    birds.forEach((g, i) => { const u = g.userData, a = t * u.w + u.ph; g.position.set(u.c.x + Math.cos(a) * u.R, u.c.y + Math.sin(a * 2 + i) * 1.2, u.c.z + Math.sin(a) * u.R * .6); g.rotation.y = -a + (u.w > 0 ? 0 : Math.PI) + Math.PI / 2; g.scale.y = .7 * Math.sin(t * 9 + u.ph * 3); });
    snowT -= dt; while (snowT < 0) { snowT += .016; const x = cam.position.x + (Math.random() - .5) * 11, z = cam.position.z - Math.random() * 9 + 1; soft.spawn(x, cam.position.y + 3 + Math.random() * 2.5, z, (Math.random() - .5) * .25, -.55 - Math.random() * .35, (Math.random() - .5) * .2, [1, .97, .95], .014 + Math.random() * .026, 8, 0, 0, .8); }
    steamT -= dt; while (steamT < 0) { steamT += .17; soft.spawn(-1.2 + (Math.random() - .5) * .3, .1, -9 + (Math.random() - .5) * .3, .08 + Math.random() * .1, .55 + Math.random() * .3, (Math.random() - .5) * .1, [.95, .86, .85], .22, 3.2, 0, .6, .26, 2.4); }
  };
  D.dispose = () => { D.mats.forEach(m => m.dispose()); D.tex.forEach(t => t.dispose()); halo.geo.dispose(); halo.mat.dispose(); soft.geo.dispose(); soft.mat.dispose(); wing.dispose(); };
  return D;
}

/* ============================== JUGADOR EN PRIMERA PERSONA ============================== */
// Diseño propio: buzo amarillo con puños naranjas y parche de estrella, jean y zapatillas menta/blancas.
// Cada pieza es UNA malla con color por vértice (manos: 2 draw calls; cuerpo: 5, y solo se ve al mirar abajo).
const _v4 = new THREE.Vector3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ZAX = new THREE.Vector3(0, 0, 1);
const TR = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RX = a => new THREE.Matrix4().makeRotationX(a), RY = a => new THREE.Matrix4().makeRotationY(a), SC = (x, y, z) => new THREE.Matrix4().makeScale(x, y, z);

function crearJugador(scene, cam) {
  const J = { geos: [], mats: [] };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, emissive: '#ffffff', emissiveIntensity: .06 }); J.mats.push(mat);
  const CO = { skin: '#d29a74', hood: '#f7c61e', hoodD: '#e07a12', star: '#fff2b8', white: '#f4f1ea', teal: '#27b5a3', jean: '#3a67a6', dark: '#2b2b33' };
  const Acc = () => {
    const L = [];
    return {
      add(g, col, mx) {
        const q = g.index ? g.toNonIndexed() : g.clone(); if (q.attributes.uv) q.deleteAttribute('uv'); if (mx) q.applyMatrix4(mx);
        const n = q.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(CO[col] || col); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
        q.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(q);
      }, build() { const g = mergeGeometries(L); L.forEach(x => x.dispose()); J.geos.push(g); return g; }
    };
  };
  const root = new THREE.Group(); scene.add(root); J.root = root;
  const capZ = (r, l) => { const g = new THREE.CapsuleGeometry(r, l, 3, 7); g.rotateX(Math.PI / 2); return g; };
  const sph = (g => g)(new THREE.SphereGeometry(1, 10, 7));
  const mesh = (g, par) => { const o = new THREE.Mesh(g, mat); o.castShadow = false; o.receiveShadow = false; (par || root).add(o); return o; };

  /* ---- manos y antebrazos (hijos de la cámara), dedos a medio cerrar ---- */
  function crearMano(side) {
    const a = Acc(), o = .5;
    const slv = new THREE.CylinderGeometry(.04, .058, .9, 14, 1, true); slv.rotateX(-Math.PI / 2); slv.translate(0, 0, .45); a.add(slv, 'hood');
    const cuff = new THREE.CylinderGeometry(.048, .05, .06, 14); cuff.rotateX(-Math.PI / 2); a.add(cuff, 'hoodD', TR(0, 0, .035));
    const cuff2 = new THREE.CylinderGeometry(.05, .05, .012, 14); cuff2.rotateX(-Math.PI / 2); a.add(cuff2, 'hood', TR(0, 0, .075));
    const wr = new THREE.CylinderGeometry(.034, .034, .09, 10); wr.rotateX(-Math.PI / 2); a.add(wr, 'skin', TR(0, 0, -.03));
    const stS = new THREE.Shape(); for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .0125 : .03; i ? stS.lineTo(Math.cos(an) * r, Math.sin(an) * r) : stS.moveTo(Math.cos(an) * r, Math.sin(an) * r); } stS.closePath();
    const stG = new THREE.ShapeGeometry(stS); stG.rotateX(-Math.PI / 2); a.add(stG, 'star', TR(0, .0515, .26));
    a.add(new THREE.BoxGeometry(.084, .032, .092), 'skin', TR(0, 0, -.054)); a.add(sph, 'skin', TR(0, .006, -.056).multiply(SC(.047, .022, .06)));
    a.add(new THREE.BoxGeometry(.086, .028, .016), 'skin', TR(0, -.002, -.1));
    const lens = [.05, .058, .054, .044];
    for (let i = 0; i < 4; i++) {
      const l1 = lens[i], l2 = lens[i] * .85, k = 1 + (i % 2) * .12, b = TR((i - 1.5) * .0205, 0, -.1).multiply(RX(-lerp(.55, .04, o) * k));
      a.add(capZ(.0102, l1), 'skin', b.clone().multiply(TR(0, 0, -(l1 / 2 + .0088))));
      const j = b.clone().multiply(TR(0, 0, -(l1 + .0176))).multiply(RX(-lerp(.7, .04, o))); a.add(capZ(.0096, l2), 'skin', j.multiply(TR(0, 0, -(l2 / 2 + .008))));
    }
    const t1 = TR(-side * .04, -.004, -.03).multiply(RY(side * .42)).multiply(RX(-lerp(.35, 0, o)));
    a.add(capZ(.0125, .02), 'skin', t1.clone().multiply(TR(0, 0, -.018))); const t2 = t1.clone().multiply(TR(0, 0, -.044)).multiply(RX(-lerp(.5, .05, o))); a.add(capZ(.0108, .022), 'skin', t2.multiply(TR(0, 0, -.016)));
    const arm = new THREE.Group(); cam.add(arm); mesh(a.build(), arm);
    return { g: arm, side, ox: 0, oy: 0, oz: 0, roll: 0 };
  }
  J.arms = [crearMano(-1), crearMano(1)];

  /* ---- cuerpo (solo se ve al mirar hacia abajo) ---- */
  const ta = Acc(); ta.add(new THREE.CapsuleGeometry(.17, .3, 4, 12), 'hood'); ta.add(new THREE.BoxGeometry(.27, .13 * 1.2, .08 * 1.2), 'hoodD', TR(0, -.1, -.15));
  ta.add(new THREE.CylinderGeometry(.012, .012, .2, 6), 'white', TR(-.05, .14, -.17)); ta.add(new THREE.CylinderGeometry(.012, .012, .2, 6), 'white', TR(.05, .14, -.17));
  ta.add(new THREE.CylinderGeometry(.178, .182, .05, 14), 'hoodD', TR(0, -.3, 0));
  const torso = mesh(ta.build()); torso.scale.set(1, 1, .74);
  const shoes = [], legs = [];
  for (const side of [-1, 1]) {
    const sa = Acc();
    sa.add(new THREE.BoxGeometry(.1, .034, .27), 'white', TR(0, .017, -.045)); sa.add(sph, 'teal', TR(0, .06, -.03).multiply(SC(.052, .042, .125)));
    sa.add(sph, 'white', TR(0, .04, -.125).multiply(SC(.05, .03, .07))); sa.add(sph, 'white', TR(0, .06, .075).multiply(SC(.046, .04, .03)));
    sa.add(new THREE.CylinderGeometry(.052, .056, .05, 12), 'dark', TR(0, .105, .035));
    for (let k = 0; k < 3; k++) sa.add(new THREE.BoxGeometry(.075, .006, .012), 'white', TR(0, .098 - k * .006, -.07 + k * .028));
    sa.add(new THREE.BoxGeometry(.05, .01, .07), 'teal', TR(0, .1, -.015));
    shoes.push(mesh(sa.build()));
    const la = Acc(), lg = new THREE.CylinderGeometry(.064, .058, 1, 10); lg.rotateX(Math.PI / 2); la.add(lg, 'jean'); legs.push(mesh(la.build()));
  }
  J.update = (C, st) => {
    const h = Math.max(.4, C.y - st.floor), air = st.air || 0;
    root.position.set(C.x, st.floor + air * 0, C.z); root.rotation.y = C.yaw;
    torso.position.set(0, h * .74, .13); torso.scale.set(1, h * .3 / .62, .74);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, ph = st.phase + (side > 0 ? Math.PI : 0), stride = Math.sin(ph) * .26 * st.amt, lift = Math.max(0, Math.cos(ph)) * .085 * st.amt + air * .1;
      const sh = shoes[i]; sh.position.set(side * .1, lift, -.3 - stride - (st.crouch || 0) * .1); sh.rotation.x = -lift * 1.6;
      _v1.set(side * .1, .1 + lift, -.3 - stride + .02); _v2.set(side * .09, h * .5, .1); _v3.copy(_v2).sub(_v1);
      const L = legs[i]; L.position.copy(_v1).addScaledVector(_v3, .5); L.scale.set(1, 1, _v3.length()); L.quaternion.setFromUnitVectors(ZAX, _v3.normalize());
    }
    // brazos: balanceo al caminar/correr, se levantan un poco al saltar
    const SAx = .22, SAy = -.78, SAz = .35;
    for (const a of J.arms) {
      const s = a.side, sw = Math.cos(st.phase + (s > 0 ? 0 : Math.PI));
      let x = s * .1 + a.ox, y = -.28 + a.oy, z = -.47 + a.oz;
      z += st.amt * .075 * sw; y += st.amt * (.014 * Math.cos(2 * st.phase) + .018 * sw) + air * .07; x -= st.amt * s * .012 * sw + air * s * .05;
      y += .004 * Math.sin(st.t * 1.7 + s); x += .003 * Math.sin(st.t * 1.3 + s * 2);
      _m4.lookAt(_v3.set(s * SAx, SAy, SAz), _v1.set(x, y, z), UP); a.g.quaternion.setFromRotationMatrix(_m4); a.g.position.set(x, y, z);
      a.g.rotateZ(a.roll - s * .1); a.g.scale.setScalar(.8);
    }
  };
  J.dispose = () => { J.geos.forEach(g => g.dispose()); J.mats.forEach(m => m.dispose()); };
  return J;
}

/* ============================== CAJA + HUEVO ============================== */
function starPath(x, cx, cy, R, r, rot = -Math.PI / 2, sx = 1) {
  x.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i / 10 * Math.PI * 2, rr = i % 2 ? r : R; const px = cx + Math.cos(a) * rr * sx, py = cy + Math.sin(a) * rr; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath();
}
function texHuevo() { // huevo blanco con estrellas de colores
  const c = cv(512, 512), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#ffffff'); g.addColorStop(.65, '#fffdf8'); g.addColorStop(1, '#f6ece0'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const cols = ['#ff4f86', '#19c3a0', '#7a5cff', '#ffc21c', '#2f93ff', '#ff8a2a'], rnd = mulberry(9);
  const put = (px, py, R, col, rot) => { for (const ox of [-512, 0, 512]) { starPath(x, px + ox, py, R, R * .46, rot, .72); x.fillStyle = col; x.fill(); x.lineWidth = Math.max(2, R * .09); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineJoin = 'round'; x.stroke(); starPath(x, px + ox - R * .12, py - R * .14, R * .5, R * .2, rot, .72); x.fillStyle = 'rgba(255,255,255,.4)'; x.fill(); } };
  // grilla irregular de estrellas (4 filas) para que se vean bien repartidas
  const rows = [[130, 7, 22], [215, 6, 28], [300, 7, 30], [385, 6, 24]];
  rows.forEach(([py, n, R], ri) => { for (let i = 0; i < n; i++) { const px = (i + .5 + (ri % 2) * .5) / n * 512 + (rnd() - .5) * 18; put(px, py + (rnd() - .5) * 20, R * (.8 + rnd() * .45), cols[(i * 2 + ri * 3 + ((rnd() * 2) | 0)) % cols.length], rnd() * 1.2 - .6); } });
  for (let i = 0; i < 30; i++) { x.fillStyle = cols[(rnd() * 6) | 0]; x.globalAlpha = .8; x.beginPath(); x.arc(rnd() * 512, 90 + rnd() * 340, 2.5 + rnd() * 3.5, 0, 7); x.fill(); } x.globalAlpha = 1;
  speckle(x, 512, 512, 2500, .12, ['#fff', '#d9b9a0']);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function genGrietas() {
  const r = mulberry(21), P = [], cx = 384;
  const walk = (x, y, ang, len, stage, w, jit = .9) => { const pts = [[x, y]]; let a = ang, l = 0; while (l < len) { const st = 13 + r() * 15; a += (r() - .5) * jit; x += Math.cos(a) * st; y += Math.sin(a) * st; pts.push([x, y]); l += st; } const p = { pts, stage, w, cur: 0, len: 0 }; for (let i = 1; i < pts.length; i++) p.len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); P.push(p); return p; };
  const a1 = walk(cx + 6, 70, 1.5, 190, 1, 1.1), a2 = walk(cx - 34, 128, 1.95, 120, 1, .85);
  [a1, a2].forEach((p, k) => { const q = p.pts[2]; walk(q[0], q[1], k ? 2.6 : .6, 60, 2, .7); });
  walk(cx + 46, 160, .85, 140, 2, 1); walk(cx - 70, 200, 2.45, 150, 2, .9); walk(cx + 20, 250, 1.3, 120, 2, .8);
  walk(cx - 200, 255, .12, 400, 3, 1.1, .7); walk(cx + 5, 300, 1.7, 160, 3, 1.1); walk(cx + 110, 120, 1.0, 130, 3, .9); walk(cx - 120, 110, 2.1, 140, 3, .9); walk(cx + 130, 300, 1.4, 110, 3, .8); walk(cx - 140, 320, 1.8, 100, 3, .8);
  return P;
}
function eggGeo(a = .105, b = .14, n = 36) {
  const pts = []; for (let i = 0; i <= n; i++) { const t = Math.PI * (1 - i / n), y = b * Math.cos(t), rr = a * Math.sin(t) * (1 - .13 * Math.cos(t)); pts.push(new THREE.Vector2(Math.max(rr, .0001), y + b)); }
  return new THREE.LatheGeometry(pts, 40);
}
function texRayos() { // rayos de luz dorada (cuñas alternadas con degradé hacia afuera)
  const c = cv(512, 512), x = c.getContext('2d'); x.translate(256, 256);
  const N = 14; for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = a0 + Math.PI / N * .95; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 256, a0, a1); x.closePath(); const g = x.createRadialGradient(0, 0, 10, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.55, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function crearCaja(scene, T, P) {
  const O = { geos: [], mats: [], texs: [] };
  const group = new THREE.Group(); group.position.set(3.45, .15, -24.6); scene.add(group); O.group = group;
  const inner = new THREE.Group(); group.add(inner); O.inner = inner; // lo que salta
  const G = g => { O.geos.push(g); return g; };
  const woodM = new THREE.MeshStandardMaterial({ color: '#b39a7c', map: T.wood, roughness: .78 }); O.mats.push(woodM);
  // cajón de madera: tablas con juntas, parantes en las esquinas y fondo (una sola malla)
  const W = .62, D = .46, H = .3, rr = mulberry(12), parts = [];
  const bx = (w, h, d, x, y, z, ry = 0) => { const g = boxG(w, h, d, 2.2); g.rotateY(ry); g.translate(x, y, z); parts.push(g); };
  bx(W, .02, D, 0, .01, 0);
  for (let k = 0; k < 3; k++) { const y = .06 + k * .088 + (rr() - .5) * .004; bx(W, .08, .016, 0, y, D / 2 - .008); bx(W, .08, .016, 0, y, -D / 2 + .008); bx(.016, .08, D - .032, W / 2 - .008, y, 0); bx(.016, .08, D - .032, -W / 2 + .008, y, 0); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(.045, H + .01, .045, sx * (W / 2 - .0225), H / 2 + .005, sz * (D / 2 - .0225));
  bx(W + .02, .03, .03, 0, H - .015, D / 2 + .004); bx(W + .02, .03, .03, 0, H - .015, -D / 2 - .004);
  const crate = new THREE.Mesh(G(mergeGeometries(parts)), woodM); crate.castShadow = true; crate.receiveShadow = true; inner.add(crate); parts.forEach(g => g.dispose());
  // paja: montículo + pajitas sueltas (una malla)
  const sp = [], bl = blobG(.2, mulberry(3), .3); bl.scale(1.45, 1, 1.0); bl.translate(0, .2, 0); sp.push(bl);
  for (let i = 0; i < 70; i++) { const r = mulberry(40 + i), cg = new THREE.CylinderGeometry(.004, .004, .14 + r() * .1, 4); cg.rotateZ(r() * 3.14); cg.rotateY(r() * 6.28); const a = r() * 6.28, rad = r() * .36; cg.translate(Math.cos(a) * rad * 1.0, .22 + r() * .06 - rad * .1, Math.sin(a) * rad * .72); sp.push(cg); }
  const straw = new THREE.Mesh(G(mergeGeometries(sp.map(g => g.toNonIndexed()))), P.straw); straw.castShadow = false; straw.receiveShadow = true; inner.add(straw); sp.forEach(g => g.dispose());
  // huevo
  const map = texHuevo(); O.texs.push(map);
  const eggMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map, roughness: .35, emissive: new THREE.Color('#fff0d8'), emissiveMap: map, emissiveIntensity: .22, envMapIntensity: 1 }); O.mats.push(eggMat); O.eggMat = eggMat;
  const eg = G(eggGeo()); O.egg = new THREE.Group(); O.egg.position.set(0, .15, 0); inner.add(O.egg);
  const eggMesh = new THREE.Mesh(eg, eggMat); eggMesh.castShadow = true; O.egg.add(eggMesh); O.eggMesh = eggMesh;
  // mitad inferior del huevo con borde de dientes (queda en el cajón al nacer)
  { const pts = []; const n = 36; for (let i = 0; i <= n * .56; i++) { const t = Math.PI * (1 - i / n), y = .14 * Math.cos(t), r = .105 * Math.sin(t) * (1 - .13 * Math.cos(t)); pts.push(new THREE.Vector2(Math.max(r, .0001), y + .14)); }
    const hg = new THREE.LatheGeometry(pts, 40), ring = pts.length - 1, pa = hg.attributes.position, rj = mulberry(77);
    for (let k = 0; k <= 40; k++) { const i = ring * 41 + k, tooth = (k % 4 < 2 ? 1 : -1) * (.018 + rj() * .02); pa.setY(i, pa.getY(i) + tooth); } hg.computeVertexNormals();
    const hm = eggMat.clone(); hm.side = THREE.DoubleSide; O.mats.push(hm); O.half = new THREE.Mesh(G(hg), hm); O.half.castShadow = true; O.half.visible = false; O.half.position.copy(O.egg.position); inner.add(O.half); }
  // grietas
  O.cracks = genGrietas(); const cc = cv(512, 512); O.cctx = cc.getContext('2d'); O.ctex = new THREE.CanvasTexture(cc); O.ctex.colorSpace = THREE.SRGBColorSpace; O.texs.push(O.ctex);
  const cmat = new THREE.MeshBasicMaterial({ map: O.ctex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); cmat.color.setRGB(1.5, 1.4, 1.1); O.mats.push(cmat);
  const crackMesh = new THREE.Mesh(eg, cmat); crackMesh.scale.setScalar(1.004); O.egg.add(crackMesh); O.crackMesh = crackMesh;
  O.drawCracks = () => {
    const x = O.cctx; x.clearRect(0, 0, 512, 512); x.lineCap = 'round'; x.lineJoin = 'round';
    for (const pass of [0, 1, 2]) for (const p of O.cracks) {
      if (p.cur <= .001) continue; const lim = p.cur * p.len; x.beginPath(); x.moveTo(p.pts[0][0], p.pts[0][1]); let acc = 0;
      for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + d >= lim) { const f = (lim - acc) / d; x.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); break; } x.lineTo(b[0], b[1]); acc += d; }
      if (pass === 0) { x.lineWidth = 15 * p.w; x.strokeStyle = 'rgba(255,225,150,.3)'; } else if (pass === 1) { x.lineWidth = 10 * p.w; x.strokeStyle = 'rgba(70,36,48,.95)'; } else { x.lineWidth = 3.4 * p.w; x.strokeStyle = 'rgba(255,244,190,1)'; }
      x.stroke();
    }
    O.ctex.needsUpdate = true;
  };
  O.drawCracks();
  const spr = (s, col) => { const m = new THREE.SpriteMaterial({ map: T.glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }); O.mats.push(m); const sp = new THREE.Sprite(m); sp.scale.setScalar(s); return sp; };
  O.glow = spr(1.1, new THREE.Color(1.4, .95, .6)); O.glow.position.set(0, .3, 0); O.glow.material.opacity = 0; inner.add(O.glow);
  // columna de luz dorada (se ve de lejos en la calle) y rayos giratorios (pantalla del huevo)
  { const b1 = new THREE.PlaneGeometry(1.0, 9), b2 = b1.clone().rotateY(Math.PI / 2); b1.translate(0, 4.5, 0); b2.translate(0, 4.5, 0);
    const bm = new THREE.MeshBasicMaterial({ map: T.beam, color: new THREE.Color(1.5, 1.05, .5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: .5 }); O.mats.push(bm);
    O.beam = new THREE.Mesh(G(mergeGeometries([b1, b2])), bm); O.beam.frustumCulled = false; O.beam.renderOrder = 4; group.add(O.beam); }
  { const rm = new THREE.MeshBasicMaterial({ map: texRayos(), color: new THREE.Color(1.5, .95, .3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 }); O.mats.push(rm); O.texs.push(rm.map);
    O.rays = new THREE.Mesh(G(new THREE.PlaneGeometry(1, 1)), rm); O.rays.visible = false; O.rays.frustumCulled = false; O.rays.renderOrder = -5; scene.add(O.rays); }
  O.light = new THREE.PointLight('#ffc98a', 0, 3.2, 1.7); O.light.position.set(0, .55, .5); inner.add(O.light);
  O.dispose = () => { O.geos.forEach(g => g.dispose()); O.mats.forEach(m => m.dispose()); O.texs.forEach(t => t.dispose()); };
  return O;
}

/* ============================== LA CINEMÁTICA ============================== */
const END = { fin: true };
const SUNL = new THREE.Vector3(-.5, .34, -.8).normalize();
let _cssOk = null;
function inyectarCSS() {
  if (_cssOk && _cssOk.isConnected) return; const s = document.createElement('style'); s.setAttribute('data-jbc', ''); s.textContent = CSS; document.head.appendChild(s); _cssOk = s;
}
function disposeTree(o) {
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
    for (const m of ms) { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); }
    if (n.isInstancedMesh) n.dispose();
  });
}
// íconos propios (SVG, sin emojis)
const SVG = {
  jump: '<svg viewBox="0 0 48 48"><path d="M24 8 L38 24 H29 V40 H19 V24 H10 Z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>',
  run: '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="29" cy="10" r="4.2" fill="#fff"/><path d="M27 17 L20 26 L25 32 L21 42 M20 26 L12 24 M27 17 L34 24 L40 22 M25 32 L33 36 L35 42"/></svg>',
  bag: '<svg viewBox="0 0 48 48"><path d="M16 14c0-5 3-8 8-8s8 3 8 8" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><path d="M11 17h26l3 25H8z" fill="#fff"/><path d="M17 27h14M17 33h14" stroke="#2358d8" stroke-width="3" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 20 26"><path d="M10 1C5 1 1.5 4.6 1.5 9.4 1.5 16 10 25 10 25s8.5-9 8.5-15.6C18.5 4.6 15 1 10 1z" fill="#ff3b4a" stroke="#fff" stroke-width="2.2"/><circle cx="10" cy="9.5" r="3.2" fill="#fff"/></svg>',
  hand: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M26 6c-3 0-5 2-5 5v26l-5-5c-2-2-6-2-8 0s-2 5 0 7l17 18c3 3 7 5 11 5h6c8 0 14-6 14-14V32c0-3-2-5-5-5-1 0-2 0-3 1-1-2-3-3-5-3-1 0-3 1-4 2-1-2-3-3-5-3-1 0-2 0-3 1V11c0-3-2-5-5-5z" fill="#fff" stroke="#0b2a85" stroke-width="3.5" stroke-linejoin="round"/><path d="M31 14v18M40 34v8M48 35v8" stroke="#0b2a85" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".4"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" fill="#fff"/></svg>',
  starY: '<svg viewBox="0 0 24 24"><path d="M12 1.5l3 6.9 7.5.7-5.7 5 1.8 7.4L12 17.4l-6.6 4.1 1.8-7.4-5.7-5 7.5-.7z" fill="#ffd23c" stroke="#b86a00" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  crown: '<svg class="jbc-crown" viewBox="0 0 120 80"><defs><linearGradient id="jbcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff29a"/><stop offset=".55" stop-color="#ffc828"/><stop offset="1" stop-color="#e88f10"/></linearGradient></defs><path d="M9 62 L15 18 L42 42 L60 8 L78 42 L105 18 L111 62 Z" fill="url(#jbcg)" stroke="#9a5a00" stroke-width="4" stroke-linejoin="round"/><rect x="8" y="60" width="104" height="14" rx="6" fill="url(#jbcg)" stroke="#9a5a00" stroke-width="4"/><circle cx="60" cy="67" r="5" fill="#e8344a" stroke="#fff" stroke-width="1.6"/><circle cx="34" cy="67" r="4" fill="#2f93ff" stroke="#fff" stroke-width="1.4"/><circle cx="86" cy="67" r="4" fill="#19c3a0" stroke="#fff" stroke-width="1.4"/><circle cx="15" cy="16" r="5" fill="#fff6c0" stroke="#9a5a00" stroke-width="2.5"/><circle cx="60" cy="7" r="5" fill="#fff6c0" stroke="#9a5a00" stroke-width="2.5"/><circle cx="105" cy="16" r="5" fill="#fff6c0" stroke="#9a5a00" stroke-width="2.5"/></svg>',
};

export async function jugarCinematica({ contenedor, mascota, soloHuevo = false, sonido = true } = {}) {
  inyectarCSS();
  const dbg = typeof window !== 'undefined' && window.__jbcDebug ? (window.__jbc = { pet: null, beat: 'init', sim: 0, taps: 0, frames: 0, fps: 0, cpuMs: 0, errors: [], pos: { x: 0, z: 0 } }) : null;
  const cs = getComputedStyle(contenedor), oldPos = contenedor.style.position; if (cs.position === 'static') contenedor.style.position = 'relative';
  const root = document.createElement('div'); root.className = 'jbc-root'; contenedor.appendChild(root);
  const A = crearAudio(sonido); A.init();
  let tapsDone = 0, tapResolve = null; let dead = false, finalizado, raf = 0, ro = null; const fin$ = new Promise(r => finalizado = r);
  const cleanups = [];
  const setBeat = n => { if (dbg) dbg.beat = n; };
  const mk = (tag, cls, par = root, html) => { const e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; par.appendChild(e); return e; };

  // ---- estado de cámara / juego ----
  const C = { x: 2.7, y: 1.62, z: -2.2, yaw: 0, pitch: -.06, roll: 0, fov: 66, floor: .15 };
  const Wk = { amt: 0, target: 0, phase: 0, t: 0 };
  const shake = { a: 0, t: 0 };
  let R = null, R_env = null;
  const tweens = [];
  const tw = (dur, fn) => new Promise(res => { if (dead) return res(); tweens.push({ t: 0, dur, fn, res }); });
  const chk = () => { if (dead) throw END; };
  const sw = s => tw(s, () => { });
  const lookAngles = (from, to) => { const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z; return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))]; };

  /* ---------- UI base ---------- */
  const skip = mk('button', 'jbc-skip', root, 'Saltar »');
  skip.addEventListener('pointerdown', e => e.stopPropagation());
  skip.addEventListener('click', e => { e.stopPropagation(); fin(); });
  function fin() {
    if (dead) return; dead = true; cancelAnimationFrame(raf); if (ro) ro.disconnect();
    tweens.splice(0).forEach(t => t.res());
    try { cleanups.forEach(f => f()); } catch (e) { console.warn(e); }
    try { A.dispose(); } catch (e) { }
    root.remove(); if (cs.position === 'static') contenedor.style.position = oldPos;
    finalizado();
  }

  // ---------- pantalla de toque (solo si el navegador bloquea el audio) ----------
  if (sonido) {
    for (let i = 0; i < 6 && A.ctx && A.ctx.state !== 'running'; i++) await wait(40);
    if (A.ctx && A.ctx.state !== 'running') {
      const st = mk('div', 'jbc-start', root, '<h1>JBuddys</h1><p>Tocá para empezar</p>');
      await new Promise(r => { const go = () => { A.init(); r(); }; st.addEventListener('pointerdown', go, { once: true }); skip.addEventListener('click', r, { once: true }); });
      st.remove(); if (dead) return;
    }
  }

  /* ---------- construcción del mundo ---------- */
  const yieldUI = () => new Promise(r => setTimeout(r, 0));
  async function construir() {
    const W = root.clientWidth || 390, H = root.clientHeight || 844;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
    let dpr = window.__jbcDpr || Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); renderer.domElement.className = 'jbc-gl'; root.insertBefore(renderer.domElement, root.firstChild);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(); const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const cam = new THREE.PerspectiveCamera(C.fov, W / H, .05, 420); cam.rotation.order = 'YXZ'; scene.add(cam);
    scene.fog = new THREE.FogExp2(new THREE.Color('#c27150'), .0042);
    await yieldUI();
    const T = crearTexturas(aniso); await yieldUI();
    const sky = crearCielo(PAL_ATARDECER); scene.add(sky);
    { const es = new THREE.Scene(), sk = crearCielo(PAL_ATARDECER); es.add(sk); const pm = new THREE.PMREMGenerator(renderer); R_env = pm.fromScene(es, 0, .1, 1000); scene.environment = R_env.texture; pm.dispose(); sk.geometry.dispose(); sk.material.dispose(); }
    const world = new THREE.Group(); scene.add(world); // toda la calle: se oculta en la pantalla del huevo
    const P = crearMats(T, .55); const F = crearFrutas(world, P); await yieldUI();
    const calle = crearCalle(world, P, F, 11); await yieldUI();
    const deco = crearNavidad(world, T, P, calle.B); await yieldUI();
    // escenario de la pantalla del huevo (solo visible ahí)
    const stT = T.tiles.clone(); stT.repeat.set(26, 26); stT.needsUpdate = true; const stageMat = new THREE.MeshStandardMaterial({ color: '#8a766a', map: stT, roughness: .9 });
    const stage = new THREE.Mesh(new THREE.CircleGeometry(40, 40).rotateX(-Math.PI / 2), stageMat); stage.position.set(3.45, .149, -24.6); stage.receiveShadow = true; stage.visible = false; scene.add(stage);
    // luces: pocas reales (sol + relleno + hemisférica + una puntual en la caja); el resto son emisivos + bloom
    const hemi = new THREE.HemisphereLight('#ffb98f', '#7b5c7f', .6); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffad62', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 110; sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 3;
    scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight('#9aa6ff', .55); fill.position.set(30, 18, 10); scene.add(fill);
    // post: bloom a media resolución + corrección de color propia
    const rt = new THREE.WebGLRenderTarget(W * dpr, H * dpr, { type: THREE.HalfFloatType, samples: 2 });
    const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(dpr); composer.setSize(W, H);
    composer.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .22, .55, .96); composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const finalPass = new ShaderPass(FINAL_SHADER); composer.addPass(finalPass); finalPass.uniforms.uFade.value = 1;
    const jug = crearJugador(scene, cam); const caja = crearCaja(scene, T, P);
    caja.light.intensity = 0; caja.glow.material.opacity = 0;
    const fx = new Puntos(500, true, scene, false), spk = new Puntos(260, true, scene, true), dust = new Puntos(160, false, scene, false);
    R = { deco, world, stage, renderer, scene, cam, T, P, F, calle, sky, hemi, sun, fill, composer, bloom, finalPass, jug, caja, fx, spk, dust, rt, dprBase: dpr, dpr, W, H };
    if (dbg) dbg.R = R;
    ro = new ResizeObserver(() => resize()); ro.observe(root);
    cleanups.push(() => {
      [fx, spk, dust].forEach(p => { p.geo.dispose(); p.mat.dispose(); });
      jug.dispose(); caja.dispose(); deco.dispose(); disposeTree(scene); Object.values(T).forEach(t => Array.isArray(t) ? t.forEach(x => x.dispose()) : t.dispose && t.dispose());
      R_env.dispose(); composer.dispose(); rt.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
      if (R.pet) { disposeTree(R.pet.obj); } if (R.petFx) disposeTree(R.petFx);
    });
    renderer.compile(scene, cam);
  }
  function resize() {
    if (!R || dead) return; const W = root.clientWidth, H = root.clientHeight; if (!W || !H) return;
    R.W = W; R.H = H; R.renderer.setSize(W, H, false); R.composer.setPixelRatio(R.dpr); R.composer.setSize(W, H); R.cam.aspect = W / H; R.cam.updateProjectionMatrix();
  }
  let petP = null;
  function cargarMascota() {
    if (!mascota || !mascota.fases || !mascota.fases[0]) return Promise.resolve(null);
    const url = new URL(mascota.fases[0], BASE).href;
    return new GLTFLoader().loadAsync(url).catch(e => { console.warn('JBuddys cine: no se pudo cargar', url, e); return null; });
  }
  petP = cargarMascota();
  const buildP = construir().catch(e => { console.error(e); if (dbg) dbg.errors.push(String(e)); throw e; });

  function paso(vol = .16) {
    if (!sonido || !A.ctx || A.ctx.state !== 'running') return; const c = A.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noise; f.type = 'lowpass'; f.frequency.value = 420 + Math.random() * 250; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + .09);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(t, Math.random()); s.stop(t + .12);
  }

  setBeat('carga');
  const carga = mk('div', 'jbc-load', root, '<i></i><span>Cargando la historia...</span>');
  try { await Promise.race([buildP, fin$]); } catch (e) { fin(); return fin$; }
  carga.remove();
  if (dead) return fin$;

  /* ---------- HUD de la caminata ---------- */
  const hud = mk('div', 'jbc-hud');
  const mapW = mk('div', 'jbc-map', hud), mapC = mk('canvas', '', mapW); mapC.width = mapC.height = 200; const mx = mapC.getContext('2d');
  const mapN = mk('div', 'jbc-mapn', hud, '<b>N</b>');
  mk('div', 'jbc-loc jbc-t', hud, SVG.pin + '<span>Ciudad</span>');
  const bagBtn = mk('button', 'jbc-rb jbc-bag', hud, SVG.bag); bagBtn.setAttribute('aria-label', 'Mochila');
  const hint = mk('div', 'jbc-hint', hud, '<span class="jbc-t">Buscá la caja</span>');
  const joyEl = mk('div', 'jbc-joy', hud, '<div class="k"></div>'), knob = joyEl.firstChild;
  const runBtn = mk('button', 'jbc-rb jbc-run', hud, SVG.run); runBtn.setAttribute('aria-label', 'Correr');
  const jumpBtn = mk('button', 'jbc-rb jbc-jump', hud, SVG.jump); jumpBtn.setAttribute('aria-label', 'Saltar');
  const note = mk('div', 'jbc-note', root, '<h3 class="jbc-t">Mochila</h3><p>Todavía no tenés nada.<br>¡Encontrá la caja misteriosa!</p><button>Listo</button>');
  bagBtn.addEventListener('pointerdown', e => { e.stopPropagation(); note.classList.toggle('on'); });
  note.addEventListener('pointerdown', e => e.stopPropagation()); note.querySelector('button').addEventListener('click', () => note.classList.remove('on'));
  const flashEl = mk('div', 'jbc-flash');
  const goBtn = mk('button', 'jbc-big', root, '<span>¡Abrir la caja!</span>');
  const eggBtn = mk('button', 'jbc-big', root, SVG.hand + '<span>Toca el huevo</span>');
  const dotsEl = mk('div', 'jbc-dots', root, '<i>' + SVG.starY + '</i><i>' + SVG.starY + '</i><i>' + SVG.starY + '</i>'), dots = [...dotsEl.children];
  const title = mk('div', 'jbc-title'), endBtn = mk('button', 'jbc-big', root, '<span>¡Es tuyo!</span>'), confC = mk('canvas', 'jbc-confetti');
  [goBtn, eggBtn, endBtn].forEach(b => b.addEventListener('pointerdown', e => e.stopPropagation()));
  const flash = (a = 1, ms = 900) => flashEl.animate([{ opacity: a }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });

  /* ---------- controles ---------- */
  const joy = { x: 0, y: 0 }, keys = {}, ptr = {}; let joyId = null, lookId = null, lastL = null, runHeld = false, jumpReq = false, mode = 'walk';
  const uiScale = () => { const r = root.getBoundingClientRect(); return r.width / (root.clientWidth || 390) || 1; };
  function moveJoy(e) {
    const r = joyEl.getBoundingClientRect(), sc = r.width / joyEl.offsetWidth || 1, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / sc, dy = (e.clientY - cy) / sc; const Rm = joyEl.offsetWidth * .36, d = Math.hypot(dx, dy); if (d > Rm) { dx *= Rm / d; dy *= Rm / d; }
    joy.x = dx / Rm; joy.y = dy / Rm; knob.style.transform = `translate(${dx}px,${dy}px)`;
  }
  const joyEnd = () => { joyId = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  joyEl.addEventListener('pointerdown', e => { e.stopPropagation(); joyId = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (_) { } moveJoy(e); });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
  joyEl.addEventListener('pointerup', e => { if (e.pointerId === joyId) joyEnd(); }); joyEl.addEventListener('pointercancel', joyEnd);
  const hold = (b, on, off) => { b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); b.classList.add('on'); on(); try { b.setPointerCapture(e.pointerId); } catch (_) { } }); const up = () => { b.classList.remove('on'); off && off(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); };
  hold(runBtn, () => runHeld = true, () => runHeld = false);
  hold(jumpBtn, () => jumpReq = true);
  // mirar: arrastrar en la mitad derecha (o con el mouse en cualquier lado derecho)
  root.addEventListener('pointerdown', e => {
    if (mode === 'walk' && lookId === null && e.target.closest && !e.target.closest('button,.jbc-joy,.jbc-note')) { const r = root.getBoundingClientRect(); if ((e.clientX - r.left) > r.width * .45) { lookId = e.pointerId; lastL = [e.clientX, e.clientY]; } }
    if (e.target.closest && e.target.closest('button')) return; onTap(e);
  });
  const onMove = e => { if (e.pointerId !== lookId || !lastL) return; const sc = uiScale(), dx = (e.clientX - lastL[0]) / sc, dy = (e.clientY - lastL[1]) / sc; lastL = [e.clientX, e.clientY]; C.yaw -= dx * .0065; C.pitch = clamp(C.pitch - dy * .005, -1.25, 1.1); };
  const onUp = e => { if (e.pointerId === lookId) { lookId = null; lastL = null; } };
  window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  const KM = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
  const onKD = e => { if (dead) return; if (e.code === 'Space') { jumpReq = true; e.preventDefault(); return; } if ((e.code === 'Enter') && mode === 'arrive') { goBtn.click(); return; } const k = KM[e.code]; if (k) { keys[k] = true; e.preventDefault(); } };
  const onKU = e => { const k = KM[e.code]; if (k) keys[k] = false; };
  window.addEventListener('keydown', onKD); window.addEventListener('keyup', onKU);
  cleanups.push(() => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); window.removeEventListener('keydown', onKD); window.removeEventListener('keyup', onKU); });

  /* ---------- mundo: colisiones, mapa, cámara ---------- */
  const { renderer, scene, cam, caja, jug, fx, spk, dust, finalPass, bloom, sky, sun, hemi, fill, world, stage, P } = R;
  const skyU = sky.material.uniforms, palA = {}, palB = {};
  for (const k in PAL_ATARDECER) { palA[k] = new THREE.Color(...PAL_ATARDECER[k]); palB[k] = new THREE.Color(...PAL_PASTEL[k]); }
  const fogA = new THREE.Color('#c27150'), fogB = new THREE.Color('#ffc6d8'), sunA = new THREE.Color('#ffad62'), sunB = new THREE.Color('#ffe2c8');
  const mixSky = k => { for (const n in palA) skyU[n].value.lerpColors(palA[n], palB[n], k); scene.fog.color.lerpColors(fogA, fogB, k); sun.color.lerpColors(sunA, sunB, k); hemi.intensity = lerp(.6, .8, k); renderer.toneMappingExposure = lerp(.9, 1.05, k); };
  const bx = 3.45, bz = -24.6, COL = R.calle.COL.concat([[bx, bz, .42]]);
  const ZMAX = 8, ZMIN = -40, XMIN = 1.85, XMAX = 4.3;
  function resolver(p) {
    p.x = clamp(p.x, XMIN, XMAX); p.z = clamp(p.z, ZMIN, ZMAX);
    if (p.z < -18.7 && p.z > -29.4 && p.x > 3.0) p.x = 3.0; // cajones y mesa de la verdulería
    for (const [cx, cz, r] of COL) { const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), m = r + .26; if (d < m && d > 1e-4) { p.x = cx + dx / d * m; p.z = cz + dz / d * m; } }
  }
  const pl = { x: C.x, z: C.z, vx: 0, vz: 0, jy: 0, vy: 0, air: false, dist: 99 };
  const EYE = 1.62;
  // minimapa: norte arriba (el -Z de la calle), el jugador al centro
  const MR = 13; // metros de radio
  function dibujarMapa() {
    const S = 200, k = S / 2 / MR, c = mx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S);
    const X = x => S / 2 + (x - pl.x) * k, Z = z => S / 2 + (z - pl.z) * k; // z negativo = arriba
    c.fillStyle = '#2b3a78'; c.fillRect(0, 0, S, S);
    c.fillStyle = '#3a4064'; c.fillRect(X(-5), 0, (1.58 + 5) * k, S);            // calle
    c.fillStyle = '#e4d0a6'; c.fillRect(X(1.58), 0, (4.6 - 1.58) * k, S);          // vereda
    c.fillStyle = '#cdb88e'; c.fillRect(X(-7.2), 0, (7.2 - 4.9) * k, S);
    c.fillStyle = '#7f6aa8'; c.fillRect(X(4.6), 0, 8 * k, S); c.fillRect(X(-13), 0, 6 * k, S);   // edificios
    c.fillStyle = '#ff9d3c'; c.fillRect(X(4.6), Z(-17.4), 9 * k, -13.2 * k);       // verdulería
    c.fillStyle = '#2f9a56'; for (const [cx, cz] of COL) { if (cx !== bx) { c.beginPath(); c.arc(X(cx), Z(cz), 3.5, 0, 7); c.fill(); } }
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(X(-1.65), 0); c.lineTo(X(-1.65), S); c.stroke(); c.setLineDash([]);
    // marca de la caja (si está lejos, queda pegada al borde)
    let mxp = X(bx), mzp = Z(bz); const dx = mxp - S / 2, dz = mzp - S / 2, d = Math.hypot(dx, dz), lim = S / 2 - 18; if (d > lim) { mxp = S / 2 + dx / d * lim; mzp = S / 2 + dz / d * lim; }
    const pul = .5 + .5 * Math.sin(time * 5); c.fillStyle = `rgba(255,70,80,${.25 + pul * .3})`; c.beginPath(); c.arc(mxp, mzp, 13 + pul * 5, 0, 7); c.fill();
    c.fillStyle = '#ff3b4a'; c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.beginPath(); c.arc(mxp, mzp, 8, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(mxp - 3, mzp - 1.2, 6, 2.4);
    // flecha del jugador
    c.save(); c.translate(S / 2, S / 2); c.rotate(-C.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#0b2a85'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.stroke(); c.fill(); c.restore();
  }

  /* ---------- bucle ---------- */
  const focus = V3(); let time = 0, lastStep = 0, eggShake = 0, eggPulse = 0, eggState = 'closed', crackStage = 0, glowK = 0, boxHop = { t: -1, done: false }, boxRattle = 0, petState = null, conf = null, tapReady = false, lastTap = -9, last = performance.now(), frames = 0, fpsT = 0, cpuAcc = 0, cpuN = 0, raysK = 0, sparkT = 0, arrived = false, lookTo = null;

  function walkStep(dt) {
    const can = mode === 'walk';
    let ix = can ? joy.x : 0, iz = can ? -joy.y : 0;
    if (can) { if (keys.f) iz += 1; if (keys.b) iz -= 1; if (keys.r) ix += 1; if (keys.l) ix -= 1; if (keys.tl) C.yaw += 1.9 * dt; if (keys.tr) C.yaw -= 1.9 * dt; }
    const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
    const dead0 = .12, mm = Math.hypot(ix, iz); if (mm < dead0) { ix = iz = 0; }
    const run = (runHeld || keys.run) && mm > .05, sp = run ? 3.7 : 2.1, sy = Math.sin(C.yaw), cy = Math.cos(C.yaw);
    const tvx = (ix * cy - iz * sy) * sp * Math.min(1, mm * 1.15), tvz = (-ix * sy - iz * cy) * sp * Math.min(1, mm * 1.15);
    const ac = 1 - Math.exp(-dt * 9); pl.vx += (tvx - pl.vx) * ac; pl.vz += (tvz - pl.vz) * ac;
    const steps = Math.max(1, Math.ceil(Math.hypot(pl.vx, pl.vz) * dt / .08)); for (let i = 0; i < steps; i++) { pl.x += pl.vx * dt / steps; pl.z += pl.vz * dt / steps; resolver(pl); }
    const spd = Math.hypot(pl.vx, pl.vz); Wk.target = pl.air ? Wk.amt : clamp(spd / 2.1, 0, 1.75);
    // salto
    if (jumpReq && can && !pl.air) { pl.air = true; pl.vy = 4.3; A.pop && A.pop(); } jumpReq = false;
    if (pl.air) { pl.vy -= 12.5 * dt; pl.jy += pl.vy * dt; if (pl.jy <= 0) { pl.jy = 0; pl.vy = 0; pl.air = false; A.thump && A.thump(.22); } }
    C.x = pl.x; C.z = pl.z; C.y = EYE + pl.jy;
    pl.dist = Math.hypot(pl.x - bx, pl.z - bz); if (dbg) { dbg.pos.x = pl.x; dbg.pos.z = pl.z; dbg.dist = pl.dist; dbg.mode = mode; }
    // la caja se agita al acercarse
    if (can && pl.dist < 9 && !boxHop.done) { boxHop.done = true; boxHop.t = 0; }
    boxRattle = can ? clamp((9 - pl.dist) / 9, 0, 1) * .5 : boxRattle;
    if (can && pl.dist < 1.75 && !arrived) { arrived = true; llegada(); }
  }
  function step(dt) {
    time += dt; Wk.t += dt; if (dbg) dbg.sim = time;
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt; const k = clamp(t.t / t.dur); try { t.fn(k, dt); } catch (e) { console.error(e); if (dbg) dbg.errors.push(String(e)); k < 1 && (t.t = t.dur); } if (k >= 1) { tweens.splice(i, 1); t.res(); } }
    if (mode === 'walk' || mode === 'arrive') walkStep(dt);
    Wk.amt += (Wk.target - Wk.amt) * Math.min(1, dt * 5);
    Wk.phase += dt * Math.PI * 1.95 * Wk.amt * (Wk.amt > 1.05 ? .85 : 1); const sn = Math.floor(Wk.phase / Math.PI); if (sn !== lastStep) { lastStep = sn; if (Wk.amt > .3 && !pl.air && mode === 'walk') paso(.1 + Wk.amt * .07); }
    const a = Math.min(Wk.amt, 1.4), ph = Wk.phase; shake.a *= Math.exp(-dt * 6); shake.t += dt * 60;
    const fovT = C.fov + (mode === 'walk' ? clamp(Wk.amt - 1, 0, .8) * 6 : 0); cam.fov += (fovT - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix();
    cam.position.set(C.x + a * .02 * Math.sin(ph) + Math.sin(shake.t * 1.3) * shake.a * .012, C.y + a * .034 * Math.cos(2 * ph) + Math.cos(shake.t) * shake.a * .01, C.z);
    cam.rotation.set(C.pitch + a * .01 * Math.cos(2 * ph + .6) + Math.sin(shake.t * 1.7) * shake.a * .01, C.yaw + a * .012 * Math.sin(ph) + Math.cos(shake.t * 1.1) * shake.a * .01, C.roll + a * .012 * Math.sin(ph));
    cam.updateMatrixWorld(true);
    jug.update(C, { amt: a, phase: ph, floor: C.floor, t: time, crouch: 0, air: pl.air ? clamp(pl.jy / .5, 0, 1) : 0 });
    sky.position.copy(cam.position);
    cam.getWorldDirection(_v1); focus.set(Math.round((cam.position.x + _v1.x * 5) / 2) * 2, 0, Math.round((cam.position.z + _v1.z * 5) / 2) * 2);
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(SUNL, 60); sun.target.updateMatrixWorld();
    updCaja(dt);
    const ps = renderer.domElement.height / (2 * Math.tan(cam.fov * DEG / 2));
    fx.update(dt, ps); spk.update(dt, ps); dust.update(dt, ps); if (world.visible) R.deco.update(dt, time, cam, ps);
    if (petState) updPet(dt);
    if (conf) updConf(dt);
    if (R.ring) { const k = clamp((time - R.ringT) / .9); R.ring.visible = k < 1; R.ring.scale.setScalar(.3 + k * 5.5); R.ring.material.opacity = (1 - k) * .9; }
    // rayos dorados giratorios detrás del huevo
    if (caja.rays.visible) { caja.rays.rotation.z += dt * .22; caja.rays.material.opacity = raysK * (.42 + .1 * Math.sin(time * 2.4)); }
    if (mode === 'egg' || mode === 'reveal') { sparkT -= dt; if (sparkT < 0) { sparkT = mode === 'egg' ? .05 : .08; const e = eggWorld(); const an = rr(0, 6.28), rd = rr(.15, .75); spk.spawn(e.x + Math.cos(an) * rd, e.y + rr(-.35, .6), e.z + rr(-.2, .2) + Math.sin(an) * .1, rr(-.05, .05), rr(.05, .25), 0, [1.6, 1.25, .6], rr(.05, .11), rr(1, 1.9), -.05, .3, .95); } }
    if (mode === 'walk' || mode === 'arrive') { if (!(step._m > time)) { step._m = time + .06; dibujarMapa(); } }
  }
  function updCaja(dt) {
    const E = caja.egg, ez = Math.sin(time * 38) * eggShake * .16;
    let hy = 0, rz = 0;
    if (boxHop.t >= 0) { boxHop.t += dt; const d = boxHop.t, hops = [[0, .5, .1], [.62, 1.05, .06], [1.2, 1.55, .04]]; for (const [a0, a1, h] of hops) if (d >= a0 && d < a1) { const u = (d - a0) / (a1 - a0); hy = h * 4 * u * (1 - u); if (d - dt < a0) { A.thump(.4); } } if (d > 1.6) boxHop.t = -1; rz = Math.sin(d * 52) * .03 * Math.max(0, 1 - d / 1.6); }
    if (boxRattle > 0 && mode === 'walk') { rz += Math.sin(time * 46) * .02 * boxRattle; hy += Math.abs(Math.sin(time * 31)) * .006 * boxRattle; }
    caja.inner.position.y = hy; caja.inner.rotation.z = rz;
    eggShake *= Math.exp(-dt * 5.5); eggPulse += dt;
    const idle = eggState === 'open' || eggState === 'tap', pul = idle ? .5 + .5 * Math.sin(eggPulse * 3.2) : .3 + .2 * Math.sin(eggPulse * 2.4);
    E.rotation.z = ez; E.rotation.x = Math.cos(time * 33) * eggShake * .1;
    const sq = eggShake * Math.sin(time * 40) * .035, eb = caja.eggBase || 1; E.scale.set((1 + sq) * eb, (1 - sq) * eb, (1 + sq) * eb);
    caja.eggMat.emissiveIntensity = .2 + glowK * .08 + pul * .06 + eggShake * .25;
    caja.glow.material.opacity = clamp(glowK * (.2 + pul * .06), 0, .6); caja.glow.scale.setScalar(.55 + glowK * .2 + pul * .04 + eggShake * .12);
    caja.light.intensity = glowK * (.5 + pul * .2) + eggShake * 1.2;
    caja.egg.visible = eggState !== 'gone';
    caja.beam.visible = mode === 'walk' || mode === 'arrive'; if (caja.beam.visible) { caja.beam.material.opacity = .42 + .12 * Math.sin(time * 3); }
    let dirty = false;
    for (const p of caja.cracks) { const tgt = crackStage >= p.stage ? 1 : 0; if (p.cur < tgt) { p.cur = Math.min(tgt, p.cur + dt * (crackStage === 3 ? 4.5 : 2.4)); dirty = true; } }
    if (dirty) caja.drawCracks();
  }
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame);
    let dt = Math.min((now - last) / 1000, .1); last = now; if (window.__jbcDt) dt = window.__jbcDt;
    const t0 = performance.now();
    try { step(dt); finalPass.uniforms.uTime.value = time; renderer.info.autoReset = false; renderer.info.reset(); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = (frames & 1) === 0 || dt > .05; R.composer.render(dt); } catch (e) { console.error(e); if (dbg) dbg.errors.push(String(e)); }
    cpuAcc += performance.now() - t0; cpuN++;
    frames++; fpsT += (now - (frame._l || now)); frame._l = now;
    if (fpsT > 1000) { const f = frames * 1000 / fpsT; if (dbg) { dbg.fps = f; dbg.frames += frames; dbg.calls = renderer.info.render.calls; dbg.tris = renderer.info.render.triangles; dbg.cpuMs = cpuAcc / cpuN; } cpuAcc = 0; cpuN = 0; frames = 0; fpsT = 0; if (!window.__jbcNoAdapt && f < 22) { if (R.dpr > .8) { R.dpr = Math.max(.75, R.dpr * .8); resize(); } else if (bloom.enabled) bloom.enabled = false; } }
  }
  const rr = (a, b) => a + Math.random() * (b - a);
  function chispas(p, n, spd = 1.2, cols = [[1.6, 1.2, .6], [1.6, .8, 1], [.8, 1.6, 1.3], [1.5, 1.5, .8]]) {
    for (let i = 0; i < n; i++) { const a = rr(0, 6.28), e = rr(-.3, 1), s = rr(.4, 1) * spd; (i % 2 ? spk : fx).spawn(p.x, p.y, p.z, Math.cos(a) * s * (1 - e * .3), e * s * 1.2 + .4, Math.sin(a) * s * (1 - e * .3), cols[(Math.random() * cols.length) | 0], rr(.04, .1), rr(.6, 1.4), 1.2, 1.2, 1); }
  }
  const eggWorld = () => caja.egg.localToWorld(V3(0, .14, 0));
  const frameLoop = () => { last = performance.now(); raf = requestAnimationFrame(frame); }; frameLoop();

  /* =========================== GUION =========================== */
  let historiaOk; const historia$ = new Promise(r => historiaOk = r);
  const onErr = e => { if (e !== END) { console.error(e); if (dbg) dbg.errors.push(String(e)); } };
  async function llegada() { // llegó a la caja: se frena, mira la caja y aparece el siguiente paso
    try {
      mode = 'arrive'; setBeat('arrive'); joyEnd(); runHeld = false; Wk.target = 0; pl.vx = pl.vz = 0; A.fade('caminata', .1, 1.2); A.play('misterio', .55, 2);
      hud.classList.add('off'); const [y1, p1] = lookAngles(C, V3(bx, .45, bz)), yy = C.yaw, pp = C.pitch, dy = Math.atan2(Math.sin(y1 - yy), Math.cos(y1 - yy));
      await tw(.9, k => { C.yaw = yy + dy * eio(k); C.pitch = lerp(pp, p1, eio(k)); });
      chk(); glowK = .6; goBtn.classList.add('on'); await new Promise(res => { goBtn.onclick = res; }); chk();
      goBtn.classList.remove('on'); A.pop();
      await tw(.5, k => finalPass.uniforms.uFade.value = k); chk();
      await pantallaHuevo();
    } catch (e) { onErr(e); }
    historiaOk();
  }
  const eggCam = { x: bx, y: 1.28, z: bz + 3.7 };
  async function pantallaHuevo() {
    mode = 'egg'; setBeat('egg'); world.visible = false; stage.visible = true; jug.root.visible = false; jug.arms.forEach(a => a.g.visible = false); hud.classList.add('off');
    caja.group.scale.setScalar(1.4); caja.egg.visible = true; eggState = 'open'; glowK = 1; caja.eggBase = 1.4; caja.egg.position.y = .2; caja.half.position.y = .2; caja.half.scale.setScalar(1.4);
    fill.intensity = .9; sun.intensity = .9; hemi.intensity = .6; for (const n in PAL_MAGIC) skyU[n].value.setRGB(...PAL_MAGIC[n]); skyU.uSun.value.set(0, -1, 0); skyU.uCloud.value = .25; scene.fog.color.set('#2a1640'); scene.fog.density = .02;
    Object.assign(C, { x: eggCam.x, y: eggCam.y, z: eggCam.z, fov: 46, roll: 0 }); { const [y1, p1] = lookAngles(C, V3(bx, .62, bz)); C.yaw = y1; C.pitch = p1; } Wk.target = 0; Wk.amt = 0; pl.air = false; pl.jy = 0;
    caja.rays.visible = true; caja.rays.scale.setScalar(6.5); caja.rays.position.set(bx, .15 + .85, bz - 1.2); raysK = 0; tw(1.4, k => raysK = eout(k));
    A.play('misterio', .5, 1.5); A.sparkle(.14, 8); chispas(V3(bx, .6, bz), 18, .8);
    tw(.7, k => finalPass.uniforms.uFade.value = 1 - eout(k));
    eggBtn.classList.add('on'); dotsEl.classList.add('on'); tapReady = true; tapsDone = 0;
    await new Promise(res => { tapResolve = res; }); chk();
    tapReady = false; eggBtn.classList.remove('on'); dotsEl.classList.remove('on');
    await revelar(); chk();
    await new Promise(res => { endBtn.onclick = () => res(); });
    A.pop(); await tw(.5, k => finalPass.uniforms.uFade.value = k);
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), PETX = bx + .98, PETZ = bz + .4;
  eggBtn.addEventListener('click', () => onTap());
  setBeat('walk'); A.play('caminata', .45, 2.5);
  if (soloHuevo) { tw(.1, () => { }); (async () => { try { await pantallaHuevo(); } catch (e) { onErr(e); } historiaOk(); })(); }
  else { mode = 'walk'; tw(1.0, k => finalPass.uniforms.uFade.value = 1 - eout(k)); }
  await Promise.race([historia$, fin$]); fin();
  return fin$;

  /* ---------- toques ---------- */
  function onTap(e) {
    if (!tapReady || time - lastTap < .28) return; lastTap = time; tapsDone++; if (dbg) dbg.taps = tapsDone; dots.forEach((d, i) => d.classList.toggle('on', i < tapsDone));
    eggState = 'tap'; eggShake = 1; shake.a = Math.max(shake.a, tapsDone === 3 ? 1.6 : .8); A.tap(); A.crack(tapsDone);
    crackStage = tapsDone; const p = eggWorld(); chispas(p, 16 + tapsDone * 6, 1 + tapsDone * .3);
    for (let i = 0; i < 6 + tapsDone * 3; i++) { const a = rr(0, 6.28); dust.spawn(p.x + Math.cos(a) * .15, p.y + rr(-.15, .15), p.z + .1, Math.cos(a) * .3, rr(.1, .4), .2, [1, .95, .85], rr(.02, .05), rr(.4, .9), 1.5, 2, .8); }
    glowK = Math.min(1.6, 1 + tapsDone * .2);
    const cz0 = C.z, cy0 = C.y, pz = eggCam.z - tapsDone * .18, py = eggCam.y - tapsDone * .05;
    tw(.5, k => { const e2 = eout(k); C.z = lerp(cz0, pz, e2); C.y = lerp(cy0, py, e2); });
    if (dbg) dbg.beat = 'crack' + tapsDone;
    if (tapsDone >= 3) { tapReady = false; tapResolve && tapResolve(); }
  }

  /* ---------- revelación ---------- */
  async function revelar() {
    setBeat('burst'); A.crack(3); A.whoosh(.5, .6, 200, 5000);
    const E = eggWorld(); eggShake = 1.4;
    await tw(.55, k => { glowK = lerp(1.6, 3, k); bloom.strength = .5 + k * .6; eggShake = 1.2; if (k > .6) shake.a = 2; });
    chk();
    A.burst(); flash(1, 1100); eggState = 'gone'; caja.half.visible = true; glowK = 0; bloom.strength = 1.1;
    spawnShards(E); chispas(E, 70, 2.6); for (let i = 0; i < 40; i++) fx.spawn(E.x, E.y, E.z, rr(-1, 1) * 2, rr(.5, 3), rr(-1, 1) * 2, [2, 1.6, 1], rr(.05, .12), rr(.5, 1.2), 2, 1.5, 1);
    A.stopTrack('misterio', 1.2); A.play('aparece', .85, .1);
    R.ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.T.glow, color: new THREE.Color(1.6, 1.3, .9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); R.ring.position.copy(E); scene.add(R.ring); R.ringT = time;
    const pet = await petP; if (dead) throw END; setupPet(pet);
    mode = 'reveal'; setBeat('reveal');
    // plano de la revelación: cajón a la izquierda, el JBuddy a la derecha
    caja.group.scale.setScalar(1.05); caja.eggBase = 1.05; caja.half.scale.setScalar(1.05); const cx = bx + .5; C.x = cx; C.y = .8; C.z = bz + 5.3; C.fov = 50; C.roll = 0; { const [y1, p1] = lookAngles(C, V3(cx, .6, bz)); C.yaw = y1; C.pitch = p1; }
    caja.rays.position.set(cx, 1.0, bz - 1.3); caja.rays.scale.setScalar(6.4); crackStage = 3;
    const bl0 = bloom.strength; tw(1.6, k => { hemi.intensity = lerp(.6, .9, k); bloom.strength = lerp(bl0, .5, k); raysK = lerp(1, .85, k); });
    petState.t = 0; petState.on = true;
    await sw(1.0); chk();
    const nm = (mascota && mascota.nombre) || '', fs = nm.length <= 7 ? 66 : nm.length <= 10 ? 54 : nm.length <= 14 ? 44 : 36;
    const sparks = [[-8, 8, 0], [92, -6, .4], [30, 92, .8], [70, 70, 1.1], [-14, 60, .2]].map(([l, t, d]) => `<span class="jbc-sp" style="left:${l}%;top:${t}%;animation-delay:${d}s">${SVG.star}</span>`).join('');
    title.innerHTML = SVG.crown + '<span class="jbc-ap">¡Apareció!</span><span class="jbc-nm" style="font-size:' + fs + 'px">' + esc(nm) + sparks + '</span>'; title.classList.add('on'); A.sparkle(.16, 10);
    startConfetti(); await sw(1.0); chk(); endBtn.classList.add('on'); if (dbg) dbg.beat = 'done';
  }
  function spawnShards(E) {
    const group = new THREE.Group(); scene.add(group); R.petFx = group;
    const mat = caja.eggMat.clone(); mat.side = THREE.DoubleSide; mat.emissiveIntensity = .15; R.shards = [];
    for (let i = 0; i < 12; i++) {
      const g = new THREE.SphereGeometry(.115, 8, 6, rr(0, 6.28), rr(.7, 1.3), rr(.1, 2.2), rr(.5, .9)); g.scale(1, 1.2, 1); const m = new THREE.Mesh(g, mat); m.position.copy(E); m.castShadow = true; m.scale.setScalar(1.3);
      const a = rr(0, 6.28), up = rr(1.8, 3.4), s = rr(.8, 1.8); m.userData = { v: V3(Math.cos(a) * s, up, Math.sin(a) * s), w: V3(rr(-8, 8), rr(-8, 8), rr(-8, 8)), t: 0, rest: false };
      group.add(m); R.shards.push(m);
    }
    R.shardMat = mat;
  }
  function setupPet(gltf) {
    const obj = gltf ? gltf.scene : new THREE.Group(); const holder = new THREE.Group(); holder.add(obj); scene.add(holder);
    let mixer = null, clip = null;
    if (gltf && gltf.animations && gltf.animations.length) { const an = gltf.animations; clip = an.find(a => /^saludar$/i.test(a.name)) || an.find(a => /salud/i.test(a.name)) || an.find(a => /idle|quiet/i.test(a.name)); if (clip) { mixer = new THREE.AnimationMixer(obj); mixer.clipAction(clip).play(); } }
    obj.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false; const ms = Array.isArray(n.material) ? n.material : [n.material]; ms.forEach(m => { if (m && m.envMapIntensity !== undefined) m.envMapIntensity = .9; }); } });
    if (!gltf) { const q = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff9fc0' })); q.position.y = .2; obj.add(q); }
    if (mixer) mixer.update(.001);
    holder.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(obj), sz = bb.getSize(V3());
    const tgt = mascota && mascota.tipo === 'humanoide' ? 1.25 : 1.0, s = tgt / Math.max(sz.y, sz.x * .9, sz.z * .9, .01);
    obj.scale.setScalar(s); holder.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(obj), c2 = b2.getCenter(V3()); obj.position.set(-c2.x, -b2.min.y, -c2.z);
    const home = V3(PETX, C.floor, PETZ); holder.position.set(bx, .45, bz); holder.scale.setScalar(.01);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ map: R.T.glow, color: '#1a0f20', transparent: true, opacity: .0, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = C.floor + .004; scene.add(blob);
    if (dbg) dbg.pet = { sz: sz.toArray(), s, tgt, clip: clip && clip.name, clips: gltf && gltf.animations ? gltf.animations.map(a => a.name) : [] };
    petState = { holder, obj, mixer, home, blob, t: 0, on: false, h: sz.y * s, size: tgt, hopT: 0 };
    R.pet = { obj: holder }; R.blob = blob;
    holder.rotation.y = Math.atan2(C.x - home.x, C.z - home.z);
  }
  function updPet(dt) {
    const S = petState; if (!S.on) return; S.t += dt; const t = S.t, h = S.holder; if (S.mixer) S.mixer.update(dt);
    const b = V3(bx, .5, bz), home = S.home; let x, y, z, sx = 1, sy = 1, sc;
    const tPop = .35, tFly = .75;
    if (t < tPop) { const u = eout(t / tPop); sc = u; x = b.x; z = b.z; y = .45 + .35 * u; }
    else if (t < tPop + tFly) { const u = (t - tPop) / tFly; sc = 1; x = lerp(b.x, home.x, eio(u)); z = lerp(b.z, home.z, u); y = lerp(.8, home.y, u * u) + Math.sin(u * Math.PI) * .55; if (u > .93 && !S.landed) { S.landed = true; A.thump(.25); chispas(V3(home.x, home.y + .05, home.z), 20, 1.2); for (let i = 0; i < 10; i++) dust.spawn(home.x + rr(-.3, .3), home.y + .05, home.z + rr(-.3, .3), rr(-.4, .4), rr(.1, .4), rr(-.4, .4), [1, .9, .8], rr(.03, .07), rr(.5, 1), 1, 2, .8); } }
    else { const u = t - tPop - tFly; sc = 1; x = home.x; z = home.z; const hop = Math.max(0, Math.sin(u * 7.2)) * (u < 1.8 ? .16 * Math.exp(-u * .6) : 0); y = home.y + hop; const sq = hop > .01 ? 0 : -Math.cos(u * 7.2) * .05 * Math.exp(-u * .9); sx = 1 + sq; sy = 1 - sq; }
    h.position.set(x, y, z); h.scale.set(sc * sx, sc * sy, sc * sx);
    S.blob.position.x = x; S.blob.position.z = z; const hh = Math.max(0, y - home.y); S.blob.material.opacity = (t > tPop + tFly * .8 ? .5 : 0) * (1 - hh * 1.5); S.blob.scale.setScalar(S.size * 1.2 * (1 - hh * .6) + .05);
    if (t > 1 && (S.sp = (S.sp || 0) - dt) < 0) { S.sp = .1; spk.spawn(home.x + rr(-.5, .5), home.y + rr(.1, 1.1), home.z + rr(-.4, .4), 0, rr(.1, .4), 0, [1.6, 1.3, .8], rr(.05, .09), rr(.9, 1.6), -.1, .2, .9); }
    if (R.shards) for (const m of R.shards) {
      const u = m.userData; u.t += dt; if (!u.rest) { u.v.y -= 9.8 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.w.x * dt; m.rotation.y += u.w.y * dt; m.rotation.z += u.w.z * dt; if (m.position.y < C.floor + .02) { m.position.y = C.floor + .02; u.v.multiplyScalar(.35); u.v.y = Math.abs(u.v.y) * .35; u.w.multiplyScalar(.4); if (u.v.length() < .35) u.rest = true; } }
      if (u.t > 3.6) { const k = clamp((u.t - 3.6) / .6); m.scale.setScalar(1.3 * (1 - k)); }
    }
  }
  function startConfetti() {
    const W = confC.width = root.clientWidth, H = confC.height = root.clientHeight, cx = confC.getContext('2d'), cols = ['#ff8ec8', '#ffe45c', '#8fe3c3', '#9fc9ff', '#c9a6ff', '#ffb27a'];
    conf = { cx, W, H, t: 0, p: Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: -Math.random() * H * .6, vx: (Math.random() - .5) * 40, vy: 80 + Math.random() * 160, r: Math.random() * 6, vr: (Math.random() - .5) * 9, w: 5 + Math.random() * 6, h: 3 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0] })) };
  }
  function updConf(dt) {
    const c = conf; c.t += dt; c.cx.clearRect(0, 0, c.W, c.H); if (c.t > 5) { conf = null; return; }
    for (const p of c.p) { p.x += (p.vx + Math.sin(c.t * 3 + p.r) * 30) * dt; p.y += p.vy * dt; p.r += p.vr * dt; c.cx.save(); c.cx.translate(p.x, p.y); c.cx.rotate(p.r); c.cx.globalAlpha = clamp(1 - (c.t - 3.8) / 1.2); c.cx.fillStyle = p.c; c.cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2) * .8 + .2)); c.cx.restore(); }
  }
}
