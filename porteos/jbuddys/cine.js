// cine.js - Intro manga + cinemática 3D en tiempo real (three.js) para JBuddys.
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
  { // brillo radial
    const c = cv(128, 128), x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); T.glow = mkTex(c, 1, 1, true, aniso); T.glow.wrapS = T.glow.wrapT = THREE.ClampToEdgeWrapping;
    const c2 = cv(64, 256), y = c2.getContext('2d'); const g2 = y.createLinearGradient(0, 256, 0, 0); g2.addColorStop(0, 'rgba(255,255,255,.9)'); g2.addColorStop(.6, 'rgba(255,255,255,.25)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = g2; y.fillRect(0, 0, 64, 256);
    const g3 = y.createLinearGradient(0, 0, 64, 0); g3.addColorStop(0, 'rgba(0,0,0,1)'); g3.addColorStop(.5, 'rgba(0,0,0,0)'); g3.addColorStop(1, 'rgba(0,0,0,1)'); y.globalCompositeOperation = 'destination-out'; y.fillStyle = g3; y.fillRect(0, 0, 64, 256); T.beam = mkTex(c2, 1, 1, true, aniso); T.beam.wrapS = T.beam.wrapT = THREE.ClampToEdgeWrapping;
  }
  return T;
}

/* ============================== UI / CSS ============================== */
const CSS = `
.jbc-root{position:absolute;inset:0;overflow:hidden;background:#000;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:"Trebuchet MS","Arial Rounded MT Bold","Segoe UI",system-ui,sans-serif;color:#fff;--u:4px}
.jbc-root canvas.jbc-gl{position:absolute;inset:0;width:100%;height:100%;display:block}
.jbc-layer{position:absolute;inset:0;pointer-events:none}
.jbc-manga{background:#0a0a0c;z-index:3;pointer-events:auto}
.jbc-panel{position:absolute;inset:0;overflow:hidden;background:#000}
.jbc-img{position:absolute;inset:-2%;background-size:cover;background-position:center;will-change:transform}
.jbc-halftone{position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.55) 1.1px,transparent 1.6px);background-size:calc(var(--u)*1.5) calc(var(--u)*1.5);mix-blend-mode:multiply;opacity:.38;-webkit-mask-image:radial-gradient(ellipse at 50% 50%,transparent 45%,#000 100%);mask-image:radial-gradient(ellipse at 50% 50%,transparent 45%,#000 100%)}
.jbc-frame{position:absolute;inset:0;box-shadow:inset 0 0 0 calc(var(--u)*.7) #fff,inset 0 0 0 calc(var(--u)*1.5) #000,inset 0 0 calc(var(--u)*12) rgba(0,0,0,.55)}
.jbc-speed{position:absolute;inset:-30%;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,.95) 0 .9deg,transparent .9deg 3.1deg,rgba(255,255,255,.8) 3.1deg 3.5deg,transparent 3.5deg 6.4deg);-webkit-mask-image:radial-gradient(circle at 50% 50%,transparent 24%,#000 62%);mask-image:radial-gradient(circle at 50% 50%,transparent 24%,#000 62%);opacity:0;pointer-events:none}
.jbc-flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:6}
.jbc-cap{position:absolute;max-width:74%;padding:calc(var(--u)*2) calc(var(--u)*3);background:#fffbe3;color:#161616;border:calc(var(--u)*.7) solid #111;box-shadow:calc(var(--u)*1.2) calc(var(--u)*1.2) 0 #111;font-weight:900;font-style:italic;font-size:calc(var(--u)*5.2);line-height:1.12;letter-spacing:.01em;transform-origin:30% 50%;z-index:4}
.jbc-cap.b{background:#ffe14d}
.jbc-shout{position:absolute;left:50%;top:44%;width:calc(var(--u)*86);height:calc(var(--u)*60);transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;z-index:4;
 background:#ffe94a;clip-path:polygon(50% 0,58% 14%,74% 3%,76% 22%,96% 16%,88% 36%,100% 46%,86% 58%,97% 76%,77% 74%,76% 94%,60% 82%,50% 100%,40% 82%,24% 94%,23% 74%,3% 76%,14% 58%,0 46%,12% 36%,4% 16%,24% 22%,26% 3%,42% 14%)}
.jbc-shout b{font-family:Impact,"Arial Black",sans-serif;font-size:calc(var(--u)*17);color:#e5171f;-webkit-text-stroke:calc(var(--u)*.9) #111;paint-order:stroke fill;letter-spacing:.02em;transform:rotate(-6deg);text-shadow:calc(var(--u)*1) calc(var(--u)*1) 0 #111}
.jbc-hud{z-index:8}
.jbc-skip{position:absolute;top:calc(var(--u)*3);right:calc(var(--u)*3);z-index:20;pointer-events:auto;border:0;cursor:pointer;color:#fff;background:rgba(15,10,25,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1.5px solid rgba(255,255,255,.55);border-radius:99px;padding:calc(var(--u)*1.7) calc(var(--u)*4);font:800 calc(var(--u)*4) "Trebuchet MS",system-ui,sans-serif;letter-spacing:.02em;text-shadow:0 1px 3px #000}
.jbc-skip:active{transform:scale(.94)}
.jbc-prompt{position:absolute;left:50%;bottom:calc(var(--u)*17);transform:translateX(-50%);z-index:9;text-align:center;opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}
.jbc-prompt.on{opacity:1}
.jbc-prompt .t{display:inline-block;font:900 calc(var(--u)*7.4) "Trebuchet MS","Arial Rounded MT Bold",system-ui,sans-serif;color:#fff;text-shadow:0 0 calc(var(--u)*3) #3ee8ff,0 calc(var(--u)*.6) calc(var(--u)*1.4) rgba(0,0,0,.85),0 0 calc(var(--u)*7) rgba(255,214,90,.9);-webkit-text-stroke:calc(var(--u)*.35) rgba(20,30,60,.7);animation:jbcPulse 1.1s ease-in-out infinite}
.jbc-prompt .s{display:block;margin-top:calc(var(--u)*2);font-size:calc(var(--u)*5);letter-spacing:.35em;text-shadow:0 1px 4px #000}
.jbc-prompt .s i{font-style:normal;opacity:.35;transition:opacity .2s,transform .2s;display:inline-block}
.jbc-prompt .s i.on{opacity:1;transform:scale(1.25);text-shadow:0 0 8px #ffe36b}
.jbc-hand{position:absolute;left:50%;bottom:calc(var(--u)*8);transform:translateX(-50%);font-size:calc(var(--u)*10);animation:jbcTap 1s ease-in-out infinite;z-index:9;opacity:0;transition:opacity .4s;filter:drop-shadow(0 2px 4px #000);pointer-events:none}
.jbc-hand.on{opacity:1}
@keyframes jbcPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
@keyframes jbcTap{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(calc(var(--u)*-3))}}
.jbc-start{position:absolute;inset:0;z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*5);background:radial-gradient(ellipse at 50% 40%,#ffb86b 0,#c2478a 55%,#2b1850 100%);pointer-events:auto;cursor:pointer;text-align:center}
.jbc-start h1{margin:0;font:900 calc(var(--u)*17) Impact,"Arial Black",sans-serif;color:#fff;text-shadow:0 calc(var(--u)*1) 0 #7a2a6a,0 calc(var(--u)*2) calc(var(--u)*4) rgba(0,0,0,.5);letter-spacing:.03em}
.jbc-start p{margin:0;font:800 calc(var(--u)*6.4) "Trebuchet MS",system-ui,sans-serif;color:#fff;animation:jbcPulse 1.2s ease-in-out infinite;text-shadow:0 2px 6px rgba(0,0,0,.5)}
.jbc-start .egg{font-size:calc(var(--u)*26);animation:jbcTap 1.4s ease-in-out infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4))}
.jbc-start .ld{font:700 calc(var(--u)*4) system-ui,sans-serif;opacity:.85}
.jbc-title{position:absolute;left:0;right:0;top:calc(var(--u)*17);text-align:center;z-index:10;pointer-events:none;opacity:0;transform:scale(.3);padding:0 calc(var(--u)*4)}
.jbc-title.on{animation:jbcPop .85s cubic-bezier(.2,1.6,.4,1) forwards}
.jbc-title small{display:block;font:900 calc(var(--u)*7) "Trebuchet MS",system-ui,sans-serif;color:#fff;letter-spacing:.06em;text-shadow:0 2px 6px rgba(0,0,0,.8),0 0 calc(var(--u)*4) #ffd36a}
.jbc-title b{display:block;font:900 calc(var(--u)*13.5) Impact,"Arial Black","Trebuchet MS",sans-serif;line-height:1.02;color:#ffe45c;-webkit-text-stroke:calc(var(--u)*1.1) #5a2170;paint-order:stroke fill;text-shadow:0 calc(var(--u)*1.2) 0 #5a2170,0 calc(var(--u)*2.4) calc(var(--u)*5) rgba(0,0,0,.6),0 0 calc(var(--u)*9) rgba(255,230,120,.8);letter-spacing:.02em;word-break:break-word}
@keyframes jbcPop{0%{opacity:0;transform:scale(.3) rotate(-6deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
.jbc-btn{position:absolute;left:50%;bottom:calc(var(--u)*10);transform:translateX(-50%) scale(.6);z-index:11;opacity:0;pointer-events:none;border:0;cursor:pointer;padding:calc(var(--u)*3.6) calc(var(--u)*13);border-radius:99px;font:900 calc(var(--u)*7.2) "Trebuchet MS",system-ui,sans-serif;color:#fff;letter-spacing:.04em;background:linear-gradient(180deg,#ff8ec8,#e0409a);box-shadow:0 calc(var(--u)*1.4) 0 #9c1f6b,0 calc(var(--u)*3) calc(var(--u)*6) rgba(0,0,0,.45),inset 0 2px 0 rgba(255,255,255,.55);text-shadow:0 2px 0 rgba(120,20,80,.6)}
.jbc-btn.on{opacity:1;pointer-events:auto;animation:jbcBtn .6s cubic-bezier(.2,1.6,.4,1) forwards,jbcPulse 1.3s .6s ease-in-out infinite}
.jbc-btn:active{filter:brightness(.92)}
@keyframes jbcBtn{0%{opacity:0;transform:translateX(-50%) scale(.5)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
.jbc-confetti{position:absolute;inset:0;width:100%;height:100%;z-index:9;pointer-events:none}
`;

function crearMangaIntro(root, audio, ctrl) {
  const PANELS = [
    { img: 'p1.jpg', cap: 'Otra tarde cualquiera...', pos: 'left:6%;top:7%', from: [1.04, 0, 3], to: [1.2, -2, -3], dur: 2.1, sfx: 'sparkle' },
    { img: 'p2.jpg', cap: 'Volviendo a casa por la verdulería de siempre...', pos: 'left:7%;bottom:9%', from: [1.18, 3, 4], to: [1.04, -1, -3], dur: 2.3, sfx: 'whoosh' },
    { img: 'p3.jpg', cap: '¿Eh? ¿Esa caja se movió?', pos: 'left:6%;top:6%', from: [1.0, 0, 0], to: [1.22, -3, 2], dur: 2.1, sfx: 'thump' },
    { img: 'p4.jpg', shout: '¡¿QUÉ?!', from: [1.02, 0, 0], to: [1.3, 0, 2], dur: 1.7, sfx: 'whoosh', lines: true },
    { img: 'p5.jpg', cap: 'Adentro había... ¡un huevo!', pos: 'left:8%;top:8%', cls: 'b', from: [1.12, 2, 3], to: [1.02, -1, -2], dur: 2.2, sfx: 'sparkle' },
    { img: 'p6.jpg', cap: 'Y brillaba.', pos: 'right:8%;top:9%', from: [1.0, 0, 0], to: [1.2, -2, -2], dur: 2.1, sfx: 'sparkle' },
  ];
  const layer = document.createElement('div'); layer.className = 'jbc-layer jbc-manga'; root.appendChild(layer);
  const flash = document.createElement('div'); flash.className = 'jbc-flash'; layer.appendChild(flash);
  let idx = -1, timer = 0, done = false, cur = null, resolveFn;
  const imgs = PANELS.map(p => { const i = new Image(); i.src = BASE + 'img/' + p.img; return i; });
  const shake = (el, a = 10) => el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${a}px,${-a * .6}px)` }, { transform: `translate(${-a}px,${a * .5}px)` }, { transform: `translate(${a * .6}px,${a * .4}px)` }, { transform: 'translate(0,0)' }], { duration: 320 });
  function transitionFx(strong) {
    flash.animate([{ opacity: strong ? .95 : .8 }, { opacity: 0 }], { duration: strong ? 420 : 300, easing: 'ease-out' });
    const sp = document.createElement('div'); sp.className = 'jbc-speed'; layer.appendChild(sp);
    sp.animate([{ opacity: .95, transform: 'scale(1.5) rotate(0deg)' }, { opacity: 0, transform: 'scale(.85) rotate(8deg)' }], { duration: 480, easing: 'ease-out' }).onfinish = () => sp.remove();
    audio.whoosh(.32, .32);
  }
  function show(i) {
    const p = PANELS[i], el = document.createElement('div'); el.className = 'jbc-panel'; const im = document.createElement('div'); im.className = 'jbc-img'; im.style.backgroundImage = `url(${BASE}img/${p.img})`;
    el.appendChild(im); const ht = document.createElement('div'); ht.className = 'jbc-halftone'; el.appendChild(ht); const fr = document.createElement('div'); fr.className = 'jbc-frame'; el.appendChild(fr);
    const tr = a => `translate(${a[1]}%,${a[2]}%) scale(${a[0]})`;
    const ms = p.dur * 1000 + 500; im.animate([{ transform: tr(p.from) }, { transform: tr(p.to) }], { duration: ms, easing: 'cubic-bezier(.25,.6,.4,1)', fill: 'forwards' });
    if (p.lines) { const sp = document.createElement('div'); sp.className = 'jbc-speed'; sp.style.opacity = '.85'; sp.animate([{ transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(20deg) scale(1.15)' }], { duration: ms, fill: 'forwards' }); el.appendChild(sp); }
    layer.insertBefore(el, flash);
    if (p.cap) {
      const c = document.createElement('div'); c.className = 'jbc-cap ' + (p.cls || ''); c.style.cssText = p.pos; c.textContent = p.cap; el.appendChild(c);
      c.animate([{ transform: 'scale(.4) rotate(-6deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(-2deg)', opacity: 1, offset: .7 }, { transform: 'scale(1) rotate(-1.5deg)', opacity: 1 }], { duration: 420, delay: 160, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' });
    }
    if (p.shout) {
      const s = document.createElement('div'); s.className = 'jbc-shout'; s.innerHTML = '<b>' + p.shout + '</b>'; el.appendChild(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(.2) rotate(-12deg)' }, { transform: 'translate(-50%,-50%) scale(1.15) rotate(3deg)', offset: .6 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0)' }], { duration: 380, delay: 120, fill: 'both', easing: 'ease-out' });
      setTimeout(() => { if (!done) shake(s, 8); }, 700); shake(im.parentNode, 14);
    }
    el.animate([{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
    transitionFx(i === 3 || i === 2);
    if (p.sfx === 'sparkle') audio.sparkle(.13, 7); if (p.sfx === 'thump') audio.thump(.6);
    if (cur) { const old = cur; setTimeout(() => old.remove(), 260); }
    cur = el;
  }
  function next() {
    if (done) return; clearTimeout(timer); idx++;
    if (idx >= PANELS.length) return finish();
    show(idx); timer = setTimeout(next, PANELS[idx].dur * 1000);
  }
  function finish() {
    if (done) return; done = true; clearTimeout(timer);
    const c = cur; if (c) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' });
    setTimeout(() => { layer.remove(); resolveFn(); }, 470);
  }
  ctrl.advance = next; ctrl.finish = finish; ctrl.layer = layer;
  return new Promise(res => { resolveFn = res; next(); });
}

/* ============================== MUNDO 3D ============================== */
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function M4(x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) { _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); }
function boxG(w, h, d, k = .33) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, sc = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * sc[f][0] * k, uv.getY(j) * sc[f][1] * k); }
  return g;
}
function planeG(w, h, ku = 1, kv = 1) { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ku, uv.getY(i) * kv); return g; }
const CH = 24, chunkOf = z => Math.floor(-z / CH);

class Batch {
  constructor() { this.m = new Map(); }
  add(geo, mat, matrix, chunk = 0) {
    const k = mat.uuid + '_' + chunk; let e = this.m.get(k); if (!e) { e = { mat, geos: [] }; this.m.set(k, e); }
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n);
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
  const cols = ['#f2b99a', '#e79aa5', '#92bbd9', '#e8d083', '#aed3ae', '#ebdfcd', '#d8896a', '#b5a2d4', '#f2b25a'];
  P.plaster = cols.map(c => S({ color: c, map: T.plaster, roughness: .95 }));
  P.trim = S({ color: '#f2e9d8', map: T.plaster, roughness: .9 }); P.zocalo = S({ color: '#6e5a52', map: T.plaster, roughness: 1 });
  P.dark = S({ color: '#2a2a31', roughness: .5, metalness: .55 }); P.doorWood = S({ color: '#6a4426', map: T.wood, roughness: .7 });
  P.concrete = S({ color: '#c3bbb0', map: T.plaster, roughness: 1 }); P.sidewalk = S({ color: '#ffffff', map: T.tiles, roughness: .85 });
  P.asphalt = S({ color: '#ffffff', map: T.asphalt, roughness: .92 }); P.roof = S({ color: '#ffffff', map: T.roof, roughness: .8 });
  P.glass = S({ color: '#ffffff', map: T.glass, roughness: .12, metalness: .35 });
  P.lit = T.winLit.map(t => { const m = new THREE.MeshBasicMaterial({ map: t }); m.color.setRGB(1.5, 1.35, 1.1); return m; });
  P.wood = S({ color: '#ffffff', map: T.wood, roughness: .8 }); P.cardboard = S({ color: '#ffffff', map: T.cardboard, roughness: .95, side: THREE.DoubleSide });
  P.awning = S({ color: '#ffffff', map: T.awning, roughness: .85, side: THREE.DoubleSide });
  P.valance = S({ color: '#ffffff', map: T.valance, roughness: .85, side: THREE.DoubleSide, alphaTest: .5 }); P.valance.userData.noCast = true;
  P.sign = S({ color: '#ffffff', map: T.sign, roughness: .7, emissive: '#ffffff', emissiveMap: T.sign, emissiveIntensity: .18 });
  P.interior = new THREE.MeshBasicMaterial({ map: T.interior }); P.interior.color.setRGB(1.12, 1.0, .9);
  P.warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .72, .4) });
  P.bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.3, 1.2) });
  P.lampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.5, 1.4) });
  P.leaf = [S({ color: '#4f8a38', roughness: .9 }), S({ color: '#6aa13c', roughness: .9 }), S({ color: '#3d7a35', roughness: .9 })];
  P.trunk = S({ color: '#5d4630', roughness: 1 }); P.pot = S({ color: '#b5603a', roughness: .9 });
  P.frond = S({ color: '#ffffff', map: T.frond, alphaTest: .5, side: THREE.DoubleSide, roughness: .9 }); P.frond.userData.noCast = true;
  P.wire = new THREE.MeshBasicMaterial({ color: '#1c1b22' }); P.metal = S({ color: '#8c8e96', roughness: .5, metalness: .6 });
  P.iron = S({ color: '#26252b', roughness: .6, metalness: .5 }); P.poleMat = S({ color: '#6c5a4a', roughness: 1 });
  P.straw = S({ color: '#ffffff', map: T.straw, roughness: 1 }); P.poster = S({ color: '#ffffff', map: T.poster, roughness: .9 });
  P.chalk1 = S({ color: '#ffffff', map: T.chalk1, roughness: .9 }); P.chalk2 = S({ color: '#ffffff', map: T.chalk2, roughness: .9 });
  P.paint = ['#d9453a', '#e9e5da', '#2f9aa3', '#b8bcc4', '#e6b422', '#3a5ea8', '#5c6a4a'].map(c => S({ color: c, roughness: .35, metalness: .45 }));
  P.carGlass = S({ color: '#1b2230', roughness: .08, metalness: .7 }); P.tire = S({ color: '#17171a', roughness: .9 });
  P.hub = S({ color: '#b9bcc2', roughness: .35, metalness: .8 });
  P.head = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2, 1.6) }); P.tail = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, .1, .1) });
  P.skyline = ['#6e4a6f', '#7a5576', '#5f4468'].map(c => S({ color: c, roughness: 1 }));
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
  const rnd = mulberry(77), tmpC = new THREE.Color(), D = {};
  const sph = (rx, ry, rz, w = 9, h = 7) => { const g = new THREE.SphereGeometry(1, w, h); g.scale(rx, ry, rz); return g; };
  const banana = () => {
    const parts = []; for (let i = 0; i < 5; i++) {
      const cur = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(.012, .05, 0), V3(.045, .1, 0), V3(.1, .135, 0), V3(.16, .14, 0)]), t = new THREE.TubeGeometry(cur, 8, .0165, 6, false);
      t.rotateY(((i - 2) * .26)); t.rotateZ((i - 2) * .05); t.translate((i - 2) * .008, 0, (i - 2) * .02); parts.push(t);
    }
    const b = mergeGeometries(parts); parts.forEach(p => p.dispose()); b.rotateZ(-.5); return b;
  };
  const lech = () => { const g = blobG(.085, rnd, .75); return g; };
  const defs = {
    naranja: [sph(.046, .045, .046), ['#ff8a1c', '#f77a10', '#ff9a2e', '#f06a0c'], .5],
    manzana: [sph(.042, .039, .042), ['#d62828', '#c1121f', '#e63946', '#b3101c'], .3],
    manzanaV: [sph(.042, .039, .042), ['#8ac926', '#a7c957', '#7cb518'], .35],
    tomate: [sph(.05, .04, .05), ['#e5383b', '#d62828', '#f25c54', '#ca2e2e'], .35],
    limon: [sph(.05, .033, .035), ['#ffe23a', '#f9d71c', '#f4cf19'], .45],
    papa: [sph(.056, .04, .045, 8, 6), ['#b8926a', '#a67c52', '#c9a679', '#9a7048'], .9],
    cebolla: [sph(.05, .046, .05), ['#d9a066', '#c98a52', '#bf7a9a', '#d7a972'], .6],
    lechuga: [lech(), ['#6cbf3c', '#57a830', '#7fd04a', '#8bd75a'], .8],
    banana: [banana(), ['#ffd93b', '#f7c922', '#ffe05a'], .5],
  };
  for (const k in defs) {
    const [g, cols, r] = defs[k], m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: r, envMapIntensity: .6 }), 260);
    m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.cols = cols; D[k] = m; scene.add(m);
  }
  D.push = (type, matrix) => { const m = D[type]; if (m.count >= 260) return; m.setMatrixAt(m.count, matrix); tmpC.set(m.userData.cols[(rnd() * m.userData.cols.length) | 0]); m.setColorAt(m.count, tmpC); m.count++; };
  D.done = () => { for (const k in defs) { D[k].instanceMatrix.needsUpdate = true; if (D[k].instanceColor) D[k].instanceColor.needsUpdate = true; } };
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
  B.add(boxG(2.95, .15, 330, .5), P.sidewalk, M4(3.125, .075, -130), 0); B.add(boxG(2.25, .15, 330, .5), P.sidewalk, M4(-6.075, .075, -130), 0);
  for (let z = 20; z > -150; z -= 24) { B.add(boxG(.16, .15, 24.04, .5), P.concrete, M4(1.58, .075, z - 12), chunkOf(z - 12)); B.add(boxG(.16, .15, 24.04, .5), P.concrete, M4(-4.88, .075, z - 12), chunkOf(z - 12)); }
  // marcas viales (franjas)
  const mk = new THREE.MeshStandardMaterial({ color: '#e8e4d8', roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const lineG = []; for (let z = 18; z > -150; z -= 5) lineG.push(planeG(.14, 2.2).rotateX(-Math.PI / 2).translate(-1.65, .004, z - 1.1));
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
    if (R() < .3) B.add(planeG(.55, .8), P.poster, M4(X(s, -.015), 1.7, zc - w / 2 + .5, s > 0 ? -Math.PI / 2 : Math.PI / 2), ch);
    if (R() < .55) { const pz = zc + (R() - .5) * w * .7; B.add(new THREE.CylinderGeometry(.2, .15, .35, 8), P.pot, M4(X(s, -.45), .325, pz), ch); B.add(blobG(.3, R, .9), pick(P.leaf), M4(X(s, -.45), .7, pz), ch); }
  }
  // lados de la calle
  const sinCasas = (z0, z1) => (zc, w) => !(zc + w / 2 > Math.min(z0, z1) - 0 && zc - w / 2 < Math.max(z0, z1));
  for (const s of [-1, 1]) {
    let z = 16; let i = 0;
    while (z > -150) {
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
  B.add(boxG(6.2, .1, 10.8, .5), new THREE.MeshStandardMaterial({ color: '#d9c4a0', map: P.sidewalk.map, roughness: .8 }), M4(X(s, 3.1), .1, zc), ch);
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
  const arbol = (x, z, h = 3.6, sc = 1) => {
    const c = chunkOf(z); B.add(new THREE.CylinderGeometry(.09 * sc, .14 * sc, h, 7), P.trunk, M4(x, h / 2 + .15, z), c);
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, rr = R() * 1.0 * sc, r2 = (.9 + R() * .6) * sc; B.add(blobG(r2, R, .85), pick(P.leaf), M4(x + Math.cos(a) * rr, h + .6 + R() * 1.4 * sc, z + Math.sin(a) * rr), c); }
  };
  for (let z = 8; z > -150; z -= 12.5 + R() * 3) arbol(-5.7, z + R() * 2, 3.4 + R() * 1.0, .9 + R() * .4);
  arbol(1.95, -9.0, 3.8, 1.0); arbol(1.95, 7, 3.6, .95); for (let z = -36; z > -150; z -= 13 + R() * 4) arbol(1.95, z, 3.4 + R(), .9 + R() * .3);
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
  [[-3.95, -4, 1, 0], [-3.95, -27, -1, 3], [-3.95, -49, 1, 1], [-3.95, -72, -1, 4], [-3.95, -96, 1, 2], [.55, -13, -1, 2], [.55, -41, 1, 5], [.55, -64, -1, 0], [.55, -90, 1, 3]].forEach(a => auto(...a));
  // ------- postes, cables, faroles -------
  const poleZ = [4, -16, -36, -56, -76, -96, -116, -136], px = -5.3;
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
  for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8 + R() * 3, h = 8 + R() * 24, w = 6 + R() * 8, z = -175 - R() * 40; B.add(boxG(w, h, w, .1), pick(P.skyline), M4(x, h / 2, z), chunkOf(z)); if (R() < .6) B.add(planeG(w * .8, 1.2), P.lit[(R() * 4) | 0], M4(x, h * (.3 + R() * .5), z + w / 2 + .05), chunkOf(z)); }
  for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, z = -150 - i * 6, h = 7 + R() * 9; B.add(boxG(10, h, 8, .1), pick(P.skyline), M4(side * 14, h / 2, z), chunkOf(z)); }
  const meshes = B.build(scene);
  return { bulbs, zcShop: zc };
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
const PAL_PASTEL = { cTop: [.52, .7, 1.0], cMid: [1.0, .72, .86], cHor: [1.3, 1.05, .98], cSun: [1.4, 1.0, .8], cCloudLo: [.95, .82, .95], cCloudHi: [1.7, 1.5, 1.45] };

const FINAL_SHADER = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1.35 }, uGrain: { value: .045 }, uFade: { value: 0 }, uFadeCol: { value: new THREE.Color(0, 0, 0) }, uSat: { value: 1.12 }, uWarm: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime,uVig,uGrain,uFade,uSat,uWarm; uniform vec3 uFadeCol; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec4 c = texture2D(tDiffuse,vUv); float l = dot(c.rgb,vec3(.299,.587,.114)); c.rgb = mix(vec3(l),c.rgb,uSat);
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

function crearNavidad(scene, T, P) {
  const D = { tex: [], mats: [], update: null };
  const rnd = mulberry(2024), B = new Batch(), M = (o) => { const m = new THREE.MeshStandardMaterial(o); m.envMapIntensity = .5; D.mats.push(m); return m; };
  const BAS = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }); m.userData.noCast = true; D.mats.push(m); return m; };
  const pine = M({ color: '#1c6a3c', roughness: .9 }), pine2 = M({ color: '#2a8049', roughness: .9 }), red = M({ color: '#d9262e', roughness: .3, metalness: .1 }), gold = M({ color: '#ffcb4a', roughness: .25, metalness: .8 }),
    white = M({ color: '#f7f4ee', roughness: .6 }), brown = M({ color: '#5a3a24', roughness: 1 }), giftB = M({ color: '#3a7bd5', roughness: .5 }), giftG = M({ color: '#2fae6d', roughness: .5 }), giftP = M({ color: '#d85fa8', roughness: .5 });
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
  const lampMat = BAS(3.4, 2.5, 1.4);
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
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: T.glow, color: new THREE.Color(1.1, .62, .3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55, fog: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x + dirIn * .8, .17, z); pool.renderOrder = 3; scene.add(pool); D.mats.push(pool.material);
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
    const star = new THREE.OctahedronGeometry(.16 * sc, 0); star.scale(1, 1.25, .4); B.add(star, BAS(3.2, 2.6, .9), M4(x, .15 + 3.05 * sc, z, 0, 0, .3), ch); H(x, .15 + 3.05 * sc, z, .9, [2, 1.6, .6], .9);
    [[.55, giftB], [-.5, giftG], [.15, giftP]].forEach(([o, gm], i) => { const gx = x + o * 1.05, gz = z + (i - 1) * .55 + .6, s = .26 + (i % 2) * .1; B.add(boxG(s, s, s, 1), gm, M4(gx, .15 + s / 2, gz, i), ch); B.add(boxG(s + .01, s + .01, .04, 1), gold, M4(gx, .15 + s / 2, gz, i), ch); B.add(boxG(.04, s + .01, s + .01, 1), gold, M4(gx, .15 + s / 2, gz, i), ch); });
  };
  arbolN(4.0, -13.4, .92); arbolN(4.0, -33.2, .95);
  // --- bicicleta estacionada ---
  { const bm = M4(4.05, .15, -15.9, Math.PI / 2, .16, 0), ch = chunkOf(-15.9), rb = M({ color: '#d63a3a', roughness: .3, metalness: .5 }), chromeM = M({ color: '#c9ced6', roughness: .25, metalness: .9 });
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
  [[2.0, .152, -7.5, 1.1], [2.95, .152, -12.5, .9], [2.15, .152, -19.4, 1.2], [3.0, .152, -22.3, .8], [.4, .006, -6, 1.8], [-1.5, .006, -15, 2.2], [-2.6, .006, -26, 2.0], [-.3, .006, -36, 2.4], [-5.9, .152, -14, 1], [-6.2, .152, -25, 1.1], [-5.9, .152, -35, 1]].forEach(([x, y, z, s]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s * 1.7, s * 1.7), puddleM); m.rotation.x = -Math.PI / 2; m.rotation.z = rP() * 3; m.position.set(x, y, z); m.renderOrder = 2; scene.add(m); });
  // alcantarilla con vapor
  { const mh = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .02, 18), P.iron); mh.position.set(-1.2, .012, -9); scene.add(mh); const rg = new THREE.Mesh(new THREE.TorusGeometry(.34, .02, 4, 18), P.metal); rg.rotation.x = Math.PI / 2; rg.position.set(-1.2, .02, -9); scene.add(rg); }
  // construir geometría estática
  const wm = wireG.length ? mergeGeometries(wireG) : null; if (wm) { const w = new THREE.Mesh(wm, P.wire); w.frustumCulled = false; scene.add(w); }
  B.build(scene);
  // --- burbujas (estilo Aero) ---
  const bt = cv(128, 128), bq = bt.getContext('2d'); { const g = bq.createRadialGradient(64, 64, 30, 64, 64, 62); g.addColorStop(0, 'rgba(180,240,255,.02)'); g.addColorStop(.8, 'rgba(160,230,255,.18)'); g.addColorStop(.95, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); bq.fillStyle = g; bq.fillRect(0, 0, 128, 128);
    bq.strokeStyle = 'rgba(255,255,255,.95)'; bq.lineWidth = 6; bq.lineCap = 'round'; bq.beginPath(); bq.arc(64, 64, 44, 3.6, 4.5); bq.stroke(); bq.fillStyle = 'rgba(255,255,255,.8)'; bq.beginPath(); bq.ellipse(46, 44, 8, 5, -.6, 0, 7); bq.fill(); bq.strokeStyle = 'rgba(255,170,230,.35)'; bq.lineWidth = 4; bq.beginPath(); bq.arc(64, 64, 52, .4, 1.4); bq.stroke(); }
  const bTex = new THREE.CanvasTexture(bt); bTex.colorSpace = THREE.SRGBColorSpace; D.tex.push(bTex);
  const bubbles = []; for (let i = 0; i < 16; i++) { const m = new THREE.SpriteMaterial({ map: bTex, transparent: true, depthWrite: false, opacity: .85, fog: false }); D.mats.push(m); const s = new THREE.Sprite(m); const sc = .14 + rnd() * .3; s.scale.setScalar(sc); s.userData = { b: V3(-4 + rnd() * 8, 1 + rnd() * 3.5, -2 - rnd() * 36), ph: rnd() * 6.28, sp: .3 + rnd() * .4, sc }; scene.add(s); bubbles.push(s); }
  // --- pájaros ---
  const birds = []; const bmat = new THREE.MeshBasicMaterial({ color: '#2b1f3a', side: THREE.DoubleSide, fog: false }); D.mats.push(bmat);
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, -.25, 0, 0, -.55], 3)); wing.computeVertexNormals(); D.wing = wing;
  for (let i = 0; i < 7; i++) { const g = new THREE.Group(), l = new THREE.Mesh(wing, bmat), r = new THREE.Mesh(wing, bmat); r.scale.x = -1; g.add(l, r); g.scale.setScalar(.7); g.userData = { c: V3(-2 + rnd() * 6, 14 + rnd() * 8, -50 - rnd() * 40), R: 8 + rnd() * 10, w: (.12 + rnd() * .08) * (i % 2 ? 1 : -1), ph: rnd() * 6, l, r }; scene.add(g); birds.push(g); }
  const soft = new Puntos(420, false, scene); D.soft = soft; let steamT = 0, snowT = 0;
  D.update = (dt, t, cam, ps) => {
    halo.update(dt, ps); soft.update(dt, ps);
    bulbM.forEach((m, i) => { const k = .75 + 1.5 * Math.max(0, Math.sin(t * 2.2 + i * 1.6)); m.color.setRGB(bulbCols[i][0] * k * .95, bulbCols[i][1] * k * .95, bulbCols[i][2] * k * .95); });
    bubbles.forEach(s => { const u = s.userData, y = u.b.y + Math.sin(t * u.sp + u.ph) * .5 + ((t * .05 * u.sp * 3) % 3); s.position.set(u.b.x + Math.sin(t * .4 + u.ph) * .4, y, u.b.z); });
    birds.forEach((g, i) => { const u = g.userData, a = t * u.w + u.ph; g.position.set(u.c.x + Math.cos(a) * u.R, u.c.y + Math.sin(a * 2 + i) * 1.2, u.c.z + Math.sin(a) * u.R * .6); g.rotation.y = -a + (u.w > 0 ? 0 : Math.PI) + Math.PI / 2; const f = Math.sin(t * 9 + u.ph * 3) * .6; u.l.rotation.z = f; u.r.rotation.z = -f; });
    snowT -= dt; while (snowT < 0) { snowT += .016; const x = cam.position.x + (Math.random() - .5) * 11, z = cam.position.z - Math.random() * 9 + 1; soft.spawn(x, cam.position.y + 3 + Math.random() * 2.5, z, (Math.random() - .5) * .25, -.55 - Math.random() * .35, (Math.random() - .5) * .2, [1, .97, .95], .014 + Math.random() * .026, 8, 0, 0, .8); }
    steamT -= dt; while (steamT < 0) { steamT += .17; soft.spawn(-1.2 + (Math.random() - .5) * .3, .1, -9 + (Math.random() - .5) * .3, .08 + Math.random() * .1, .55 + Math.random() * .3, (Math.random() - .5) * .1, [.95, .86, .85], .22, 3.2, 0, .6, .26, 2.4); }
  };
  D.dispose = () => { D.mats.forEach(m => m.dispose()); D.tex.forEach(t => t.dispose()); halo.geo.dispose(); halo.mat.dispose(); soft.geo.dispose(); soft.mat.dispose(); wing.dispose(); };
  return D;
}

/* ============================== JUGADOR EN PRIMERA PERSONA ============================== */
// Diseño propio: buzo amarillo con puños naranjas y parche de estrella, jean y zapatillas menta/blancas.
const _v4 = new THREE.Vector3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m4 = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ZAX = new THREE.Vector3(0, 0, 1);

function crearJugador(scene, cam) {
  const mk = (c, r = .9, em = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, emissive: c, emissiveIntensity: em * .5 });
  const skin = mk('#d29a74', .75, .1), hood = mk('#f7c61e', 1, .24), hoodD = mk('#e07a12', 1, .2), star = mk('#fff2b8', .9, .3),
    white = mk('#f4f1ea', .6, .1), teal = mk('#27b5a3', .7, .12), jean = mk('#3a67a6', .95, .1), dark = mk('#2b2b33', .8, 0);
  const J = { geos: [], mats: [skin, hood, hoodD, star, white, teal, jean, dark] };
  const G = g => { J.geos.push(g); return g; };
  const root = new THREE.Group(); scene.add(root); J.root = root;
  const part = (g, m, x = 0, y = 0, z = 0, par) => { const o = new THREE.Mesh(G(g), m); o.position.set(x, y, z); o.castShadow = false; o.receiveShadow = false; (par || root).add(o); return o; };
  const capZ = (r, l) => { const g = new THREE.CapsuleGeometry(r, l, 3, 7); g.rotateX(Math.PI / 2); return g; };

  /* ---- manos y antebrazos (hijos de la cámara) ---- */
  function crearMano(side) {
    const arm = new THREE.Group(); cam.add(arm);
    const slv = new THREE.CylinderGeometry(.04, .058, .9, 14, 1, true); slv.rotateX(-Math.PI / 2); slv.translate(0, 0, .45); part(slv, hood, 0, 0, 0, arm);
    const cuff = new THREE.CylinderGeometry(.048, .05, .06, 14); cuff.rotateX(-Math.PI / 2); part(cuff, hoodD, 0, 0, .035, arm);
    const cuff2 = new THREE.CylinderGeometry(.05, .05, .012, 14); cuff2.rotateX(-Math.PI / 2); part(cuff2, hood, 0, 0, .075, arm);
    const wr = new THREE.CylinderGeometry(.034, .034, .09, 10); wr.rotateX(-Math.PI / 2); part(wr, skin, 0, 0, -.03, arm);
    const stS = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? .0125 : .03; i ? stS.lineTo(Math.cos(a) * r, Math.sin(a) * r) : stS.moveTo(Math.cos(a) * r, Math.sin(a) * r); } stS.closePath();
    const stG = new THREE.ShapeGeometry(stS); stG.rotateX(-Math.PI / 2); part(stG, star, 0, .0505, .26, arm);
    const palm = new THREE.BoxGeometry(.084, .032, .092); part(palm, skin, 0, 0, -.054, arm);
    { const pr = part(new THREE.SphereGeometry(1, 12, 9), skin, 0, .006, -.056, arm); pr.scale.set(.047, .022, .06); }
    const knuck = new THREE.BoxGeometry(.086, .028, .016); part(knuck, skin, 0, -.002, -.1, arm);
    const fing = [], lens = [.05, .058, .054, .044];
    for (let i = 0; i < 4; i++) {
      const l1 = lens[i], l2 = lens[i] * .85, f1 = new THREE.Group(); f1.position.set((i - 1.5) * .0205, 0, -.1); arm.add(f1);
      part(capZ(.0102, l1), skin, 0, 0, -(l1 / 2 + .0088), f1);
      const f2 = new THREE.Group(); f2.position.set(0, 0, -(l1 + .0176)); f1.add(f2); part(capZ(.0096, l2), skin, 0, 0, -(l2 / 2 + .008), f2);
      fing.push([f1, f2, 1 + (i % 2) * .12]);
    }
    const th1 = new THREE.Group(); th1.position.set(-side * .04, -.004, -.03); th1.rotation.y = side * .42; arm.add(th1);
    part(capZ(.0125, .02), skin, 0, 0, -.018, th1); const th2 = new THREE.Group(); th2.position.set(0, 0, -.044); th1.add(th2); part(capZ(.0108, .022), skin, 0, 0, -.016, th2);
    const A = { g: arm, side, fing, th1, th2, reachK: 0, reach: new THREE.Vector3(), open: .5, roll: 0, ox: 0, oy: 0, oz: 0 };
    A.setOpen = o => { for (const [a, b, k] of fing) { a.rotation.x = -lerp(.55, .04, o) * k; b.rotation.x = -lerp(.7, .04, o); } th1.rotation.x = -lerp(.35, .0, o); th2.rotation.x = -lerp(.5, .05, o); };
    A.setOpen(.5); return A;
  }
  J.arms = [crearMano(-1), crearMano(1)];

  /* ---- cuerpo (solo se ve al mirar hacia abajo) ---- */
  const tG = new THREE.CapsuleGeometry(.17, .3, 4, 12), torso = part(tG, hood, 0, 1.1, .13); torso.scale.set(1, 1, .74);
  part(new THREE.BoxGeometry(.27, .13, .08), hoodD, 0, -.1, -.15, torso).scale.set(1, 1, 1.2);
  part(new THREE.CylinderGeometry(.012, .012, .2, 6), white, -.05, .14, -.17, torso); part(new THREE.CylinderGeometry(.012, .012, .2, 6), white, .05, .14, -.17, torso);
  const hem = part(new THREE.CylinderGeometry(.178, .182, .05, 14), hoodD, 0, -.3, 0, torso);
  J.torso = torso; J.hem = hem;
  const shoes = [], legs = [];
  for (const side of [-1, 1]) {
    const sh = new THREE.Group(); root.add(sh);
    part(new THREE.BoxGeometry(.1, .034, .27), white, 0, .017, -.045, sh);
    const up = part(new THREE.SphereGeometry(1, 14, 10), teal, 0, .06, -.03, sh); up.scale.set(.052, .042, .125);
    const toe = part(new THREE.SphereGeometry(1, 12, 8), white, 0, .04, -.125, sh); toe.scale.set(.05, .03, .07);
    const heel = part(new THREE.SphereGeometry(1, 10, 8), white, 0, .06, .075, sh); heel.scale.set(.046, .04, .03);
    part(new THREE.CylinderGeometry(.052, .056, .05, 12), dark, 0, .105, .035, sh);
    for (let k = 0; k < 3; k++) part(new THREE.BoxGeometry(.075, .006, .012), white, 0, .098 - k * .006, -.07 + k * .028, sh);
    part(new THREE.BoxGeometry(.05, .01, .07), teal, 0, .1, -.015, sh);
    shoes.push(sh);
    const lg = new THREE.CylinderGeometry(.064, .058, 1, 10); lg.rotateX(Math.PI / 2); legs.push(part(lg, jean));
  }
  J.update = (C, st) => {
    const h = Math.max(.4, C.y - st.floor);
    root.position.set(C.x, st.floor, C.z); root.rotation.y = C.yaw;
    torso.position.set(0, h * .74, .13); torso.scale.set(1, h * .3 / .62, .74);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, ph = st.phase + (side > 0 ? Math.PI : 0), stride = Math.sin(ph) * .26 * st.amt, lift = Math.max(0, Math.cos(ph)) * .085 * st.amt;
      const sh = shoes[i]; sh.position.set(side * .1, lift, -.3 - stride - (st.crouch || 0) * .1); sh.rotation.x = -lift * 1.6;
      _v1.set(side * .1, .1 + lift, -.3 - stride + .02); _v2.set(side * .09, h * .5, .1); _v3.copy(_v2).sub(_v1);
      const L = legs[i]; L.position.copy(_v1).addScaledVector(_v3, .5); L.scale.set(1, 1, _v3.length()); L.quaternion.setFromUnitVectors(ZAX, _v3.normalize());
    }
    // brazos
    const SAx = .22, SAy = -.78, SAz = .35;
    for (const a of J.arms) {
      const s = a.side, sw = Math.cos(st.phase + (s > 0 ? 0 : Math.PI));
      let x = s * .09 + a.ox, y = -.16 + a.oy, z = -.5 + a.oz;
      z += st.amt * .075 * sw; y += st.amt * (.014 * Math.cos(2 * st.phase) + .018 * sw); x -= st.amt * s * .012 * sw;
      y += .004 * Math.sin(st.t * 1.7 + s); x += .003 * Math.sin(st.t * 1.3 + s * 2);
      _v1.set(x, y, z);
      if (a.reachK > 0) {
        _v2.copy(a.reach); cam.worldToLocal(_v2); _v3.set(s * SAx, SAy, SAz); _v4.copy(_v2).sub(_v3).normalize(); _v2.addScaledVector(_v4, -.095);
        _v1.lerp(_v2, a.reachK);
      }
      _m4.lookAt(_v3.set(s * SAx, SAy, SAz), _v1, UP); a.g.quaternion.setFromRotationMatrix(_m4); a.g.position.copy(_v1);
      a.g.rotateZ(a.roll - s * .1); a.g.scale.setScalar(.8);
    }
  };
  J.dispose = () => { J.geos.forEach(g => g.dispose()); J.mats.forEach(m => m.dispose()); };
  return J;
}

/* ============================== CAJA + HUEVO ============================== */
function texHuevo() {
  const c = cv(512, 512), x = c.getContext('2d'), R = mulberry(31).bind(null);
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#fffefa'); g.addColorStop(.6, '#fff6ea'); g.addColorStop(1, '#fde8d6'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const cols = ['#ff9fc0', '#9fe0c2', '#bba6f0', '#ffd878', '#98ccff', '#ffb08a'];
  const rnd = mulberry(5);
  for (let i = 0; i < 60; i++) {
    const px = rnd() * 512, py = 60 + rnd() * 400, r = 7 + rnd() * 22, col = cols[(rnd() * cols.length) | 0];
    for (const ox of [-512, 0, 512]) { const gr = x.createRadialGradient(px + ox, py, 0, px + ox, py, r); gr.addColorStop(0, col); gr.addColorStop(.8, col); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = .88; x.fillStyle = gr; x.beginPath(); x.ellipse(px + ox, py, r, r * (.75 + rnd() * .3), rnd() * 3, 0, 7); x.fill(); }
  }
  x.globalAlpha = 1; speckle(x, 512, 512, 5000, .25, ['#fff', '#d9b9a0', '#ffcfe0']);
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
function crearCaja(scene, T, P) {
  const O = { geos: [], mats: [], texs: [] };
  const group = new THREE.Group(); group.position.set(3.45, .15, -24.6); scene.add(group); O.group = group;
  const inner = new THREE.Group(); group.add(inner); O.inner = inner; // lo que salta
  const G = g => { O.geos.push(g); return g; };
  const cm = P.cardboard, add = (g, m, x, y, z, par) => { const o = new THREE.Mesh(G(g), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; (par || inner).add(o); return o; };
  const Wd = .5, Wz = .56, H = .3, t = .012;
  add(boxG(Wd, t, Wz, 1.7), cm, 0, t / 2, 0); add(boxG(t, H, Wz, 1.7), cm, -Wd / 2 + t / 2, H / 2, 0); add(boxG(t, H, Wz, 1.7), cm, Wd / 2 - t / 2, H / 2, 0);
  add(boxG(Wd, H, t, 1.7), cm, 0, H / 2, -Wz / 2 + t / 2); add(boxG(Wd, H, t, 1.7), cm, 0, H / 2, Wz / 2 - t / 2);
  const tape = new THREE.MeshStandardMaterial({ color: '#d9b97a', roughness: .35, metalness: .1 }); O.mats.push(tape);
  // paja
  const strawG = G(blobG(.2, mulberry(3), .3)); const straw = new THREE.Mesh(strawG, P.straw); straw.position.set(0, .06, 0); straw.scale.set(1.05, 1, 1.15); inner.add(straw);
  for (let i = 0; i < 8; i++) { const r = mulberry(40 + i), m = new THREE.Mesh(G(new THREE.CylinderGeometry(.004, .004, .22, 4)), P.straw); m.position.set((r() - .5) * .3, .1 + r() * .04, (r() - .5) * .34); m.rotation.set(r() * 3, r() * 3, r() * 3); inner.add(m); }
  // aletas
  const flaps = {}, mkFlap = (name, hx, hz, gx, gz, lenX, lenZ, ax, sgn, yy) => {
    const piv = new THREE.Group(); piv.position.set(hx, H + .001, hz); inner.add(piv);
    const m = add(boxG(lenX, .005, lenZ, 1.7), cm, gx, yy, gz, piv); const mark = new THREE.Object3D(); m.add(mark);
    flaps[name] = { piv, mesh: m, ax, sgn, mark }; return flaps[name];
  };
  mkFlap('front', -Wd / 2, 0, .13, 0, .26, Wz, 'z', 1, 0); mkFlap('back', Wd / 2, 0, -.13, 0, .26, Wz, 'z', -1, 0);
  const fl = mkFlap('left', 0, -Wz / 2, 0, .1425, Wd, .285, 'x', -1, .007), fr = mkFlap('right', 0, Wz / 2, 0, -.1425, Wd, .285, 'x', 1, .007);
  fl.mark.position.set(0, .004, .1); fr.mark.position.set(0, .004, -.1);
  add(boxG(Wd * .9, .003, .075, 1), tape, 0, .0045, .12, fl.mesh);
  const MAXA = { front: 200, back: 142, left: 104, right: 104 };
  O.flaps = flaps; O.flapOpen = { front: 0, back: 0, left: 0, right: 0 };
  O.setFlap = (name, k, wob = 0) => { const f = flaps[name], a = (k * MAXA[name] + wob) * DEG * f.sgn; if (f.ax === 'z') f.piv.rotation.z = a; else f.piv.rotation.x = a; O.flapOpen[name] = k; };
  // huevo
  const map = texHuevo(); O.texs.push(map);
  const eggMat = new THREE.MeshStandardMaterial({ color: '#efe4da', map, roughness: .45, emissive: new THREE.Color('#ffd9a8'), emissiveMap: map, emissiveIntensity: .3, envMapIntensity: 1 }); O.mats.push(eggMat); O.eggMat = eggMat;
  const eg = G(eggGeo()); O.egg = new THREE.Group(); O.egg.position.set(0, .0, 0); inner.add(O.egg);
  const eggMesh = new THREE.Mesh(eg, eggMat); eggMesh.castShadow = true; O.egg.add(eggMesh); O.eggMesh = eggMesh;
  // grietas
  O.cracks = genGrietas(); const cc = cv(512, 512); O.cctx = cc.getContext('2d'); O.ctex = new THREE.CanvasTexture(cc); O.ctex.colorSpace = THREE.SRGBColorSpace; O.texs.push(O.ctex);
  const cmat = new THREE.MeshBasicMaterial({ map: O.ctex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); cmat.color.setRGB(1.5, 1.4, 1.1); O.mats.push(cmat);
  const crackMesh = new THREE.Mesh(eg, cmat); crackMesh.scale.setScalar(1.004); O.egg.add(crackMesh); O.crackMesh = crackMesh;
  O.drawCracks = () => {
    const x = O.cctx; x.clearRect(0, 0, 512, 512); x.lineCap = 'round'; x.lineJoin = 'round';
    for (const pass of [0, 1, 2]) for (const p of O.cracks) {
      if (p.cur <= .001) continue; const lim = p.cur * p.len; x.beginPath(); x.moveTo(p.pts[0][0], p.pts[0][1]); let acc = 0;
      for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + d >= lim) { const f = (lim - acc) / d; x.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); break; } x.lineTo(b[0], b[1]); acc += d; }
      if (pass === 0) { x.lineWidth = 13 * p.w; x.strokeStyle = 'rgba(255,225,150,.22)'; } else if (pass === 1) { x.lineWidth = 9 * p.w; x.strokeStyle = 'rgba(80,42,52,.95)'; } else { x.lineWidth = 3.2 * p.w; x.strokeStyle = 'rgba(255,244,190,1)'; }
      x.stroke();
    }
    O.ctex.needsUpdate = true;
  };
  O.drawCracks();
  // marcadores de brillo
  const spr = (s, col) => { const m = new THREE.SpriteMaterial({ map: T.glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }); O.mats.push(m); const sp = new THREE.Sprite(m); sp.scale.setScalar(s); return sp; };
  O.glow = spr(1.1, new THREE.Color(1.4, .95, .6)); O.glow.position.set(0, .3, 0); O.glow.material.opacity = 0; inner.add(O.glow);
  O.seam = spr(.4, new THREE.Color(1.3, .95, .55)); O.seam.position.set(0, H + .02, 0); O.seam.material.opacity = 0; inner.add(O.seam);
  O.light = new THREE.PointLight('#ffc98a', 0, 2.2, 1.8); O.light.position.set(0, .45, 0); inner.add(O.light);
  O.dispose = () => { O.geos.forEach(g => g.dispose()); O.mats.forEach(m => m.dispose()); O.texs.forEach(t => t.dispose()); };
  return O;
}

/* ============================== LA CINEMÁTICA ============================== */
const END = { fin: true };
const SUNL = new THREE.Vector3(-.5, .34, -.8).normalize();
let _cssOk = null;
// Estilo "JXMod": botones Frutiger Aero (aqua brillante) con bordes de píxel + acebo navideño
const CSS2 = () => {
  const U = f => BASE + 'ui/' + f;
  const pill = (img, w, hh, capL, capR) => `border-style:solid;border-color:transparent;border-width:0 calc(var(--h)*${capR / hh}) 0 calc(var(--h)*${capL / hh});border-image:url(${U(img)}) 0 ${capR} 0 ${capL} fill / 0 calc(var(--h)*${capR / hh}) 0 calc(var(--h)*${capL / hh}) stretch;image-rendering:pixelated;background:none;box-sizing:border-box;height:var(--h);line-height:var(--h);padding:0 calc(var(--h)*.25);`;
  return `
.jbc-skip{--h:calc(var(--u)*9);${pill('chico_px.png', 184, 56, 14, 14)}color:#0b3a7e;font:900 calc(var(--h)*.46) "Trebuchet MS","Segoe UI",system-ui,sans-serif;text-shadow:0 1px 0 rgba(255,255,255,.9);backdrop-filter:none;-webkit-backdrop-filter:none;letter-spacing:.03em}
.jbc-prompt .t{--h:calc(var(--u)*13);display:inline-block;${pill('chico_px.png', 184, 56, 14, 14)}padding:0 calc(var(--h)*.55);color:#0b3a7e;font:900 calc(var(--h)*.5) "Trebuchet MS","Segoe UI",system-ui,sans-serif;text-shadow:0 1px 0 #fff,0 0 8px rgba(120,220,255,.9);-webkit-text-stroke:0;filter:drop-shadow(0 3px 6px rgba(0,20,60,.55))}
.jbc-prompt .s{color:#fff;text-shadow:0 0 6px #19a6ff,0 2px 3px #06306e}
.jbc-prompt .s i.on{text-shadow:0 0 10px #ffe36b,0 0 4px #fff}
.jbc-btn{--h:calc(var(--u)*17);${pill('oro_px.png', 720, 72, 50, 144)}padding:0 calc(var(--h)*.2) 0 calc(var(--h)*.1);color:#fff;font:900 calc(var(--h)*.46) "Trebuchet MS","Segoe UI",system-ui,sans-serif;letter-spacing:.03em;text-shadow:0 2px 0 #8a4a00,0 0 6px rgba(120,60,0,.7);-webkit-text-stroke:calc(var(--u)*.35) #7a3d00;paint-order:stroke fill;box-shadow:none;filter:drop-shadow(0 4px 8px rgba(40,10,0,.5));white-space:nowrap}
@keyframes jbcPulseB{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.06)}}
.jbc-btn.on{animation:jbcBtn .6s cubic-bezier(.2,1.6,.4,1) forwards,jbcPulseB 1.3s .6s ease-in-out infinite}
.jbc-title small{color:#fff;text-shadow:0 0 calc(var(--u)*3) #19a6ff,0 2px 0 #0b3b86,0 2px 6px rgba(0,0,0,.5);-webkit-text-stroke:calc(var(--u)*.3) #0b3b86;paint-order:stroke fill}
.jbc-title b{color:#fff;-webkit-text-stroke:calc(var(--u)*1.2) #0b3b86;paint-order:stroke fill;text-shadow:0 calc(var(--u)*1.2) 0 #1479d6,0 calc(var(--u)*2.4) calc(var(--u)*4) rgba(0,20,60,.6),0 0 calc(var(--u)*8) rgba(110,220,255,.9)}
`;
};
function inyectarCSS() {
  if (_cssOk && _cssOk.isConnected) return; const s = document.createElement('style'); s.setAttribute('data-jbc', ''); s.textContent = CSS + CSS2(); document.head.appendChild(s); _cssOk = s;
}
function disposeTree(o) {
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
    for (const m of ms) { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); }
    if (n.isInstancedMesh) n.dispose();
  });
}

export async function jugarCinematica({ contenedor, mascota, soloHuevo = false, sonido = true, sinManga = false } = {}) {
  inyectarCSS();
  const dbg = typeof window !== 'undefined' && window.__jbcDebug ? (window.__jbc = { pet: null, beat: 'init', sim: 0, taps: 0, frames: 0, fps: 0, errors: [] }) : null;
  const cs = getComputedStyle(contenedor), oldPos = contenedor.style.position; if (cs.position === 'static') contenedor.style.position = 'relative';
  const root = document.createElement('div'); root.className = 'jbc-root'; contenedor.appendChild(root);
  const A = crearAudio(sonido); A.init();
  let tapsDone = 0, tapResolve = null; let dead = false, finalizado, raf = 0, ro = null; const fin$ = new Promise(r => finalizado = r);
  const cleanups = [];
  const setBeat = n => { if (dbg) dbg.beat = n; };
  const mk = (tag, cls, par = root, html) => { const e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; par.appendChild(e); return e; };

  // ---- estado de cámara / juego ----
  const C = { x: 2.85, y: 1.62, z: -3.5, yaw: .08, pitch: -.04, roll: 0, fov: 64, floor: .15 };
  const Wk = { amt: 0, target: 0, phase: 0, t: 0, steps: 0 };
  const shake = { a: 0, t: 0 };
  let R = null, R_env = null; // recursos 3D (se llena en construir)
  const tweens = [];
  const tw = (dur, fn) => new Promise(res => { if (dead) return res(); tweens.push({ t: 0, dur, fn, res }); });
  const chk = () => { if (dead) throw END; };
  const sw = s => tw(s, () => { });
  const lookAngles = (from, to) => { const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z; return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))]; };

  /* ---------- UI base ---------- */
  const skip = mk('button', 'jbc-skip', root, 'Saltar');
  const mangaCtrl = {};
  skip.addEventListener('pointerdown', e => e.stopPropagation());
  skip.addEventListener('click', e => { e.stopPropagation(); try { mangaCtrl.finish && mangaCtrl.finish(); } catch (_) { } fin(); });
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
      const st = mk('div', 'jbc-start', root, '<div class="egg">🥚</div><h1>JBuddys</h1><p>Tocá para empezar</p>');
      await new Promise(r => { const go = () => { A.init(); r(); }; st.addEventListener('pointerdown', go, { once: true }); skip.addEventListener('click', r, { once: true }); });
      st.remove(); if (dead) return;
    }
  }

  /* ---------- construcción del mundo (por tramos para no trabar el manga) ---------- */
  const yieldUI = () => new Promise(r => setTimeout(r, 0));
  async function construir() {
    const W = root.clientWidth || 390, H = root.clientHeight || 844;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
    let dpr = window.__jbcDpr || Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); renderer.domElement.className = 'jbc-gl'; root.insertBefore(renderer.domElement, root.firstChild);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene(); const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const cam = new THREE.PerspectiveCamera(C.fov, W / H, .05, 420); cam.rotation.order = 'YXZ'; scene.add(cam);
    scene.fog = new THREE.FogExp2(new THREE.Color('#c98468'), .0085);
    await yieldUI();
    const T = crearTexturas(aniso); await yieldUI();
    // entorno (PMREM del cielo de atardecer)
    const sky = crearCielo(PAL_ATARDECER); scene.add(sky);
    { const es = new THREE.Scene(), sk = crearCielo(PAL_ATARDECER); es.add(sk); const pm = new THREE.PMREMGenerator(renderer); R_env = pm.fromScene(es, 0, .1, 1000); scene.environment = R_env.texture; pm.dispose(); sk.geometry.dispose(); sk.material.dispose(); }
    const P = crearMats(T, .55); const F = crearFrutas(scene, P); await yieldUI();
    const calle = crearCalle(scene, P, F, 11); await yieldUI();
    // luces
    const hemi = new THREE.HemisphereLight('#ffb98f', '#7b5c7f', .6); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffad62', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 110; sun.shadow.bias = -.0004; sun.shadow.normalBias = .035;
    scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight('#9aa6ff', .55); fill.position.set(30, 18, 10); scene.add(fill);
    const shopL = [-22, -27].map(z => { const l = new THREE.PointLight('#ffb25a', 3, 9, 1.4); l.position.set(3.9, 2.3, z); scene.add(l); return l; });
    const reveL = new THREE.PointLight('#fff1dc', 0, 5, 1.6); reveL.position.set(1.7, 1.5, -24); scene.add(reveL);
    // post
    const rt = new THREE.WebGLRenderTarget(W * dpr, H * dpr, { type: THREE.HalfFloatType, samples: 2 });
    const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(dpr); composer.setSize(W, H);
    composer.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .3, .55, .97); composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const finalPass = new ShaderPass(FINAL_SHADER); composer.addPass(finalPass); finalPass.uniforms.uFade.value = 1;
    // actores
    const jug = crearJugador(scene, cam); const caja = crearCaja(scene, T, P); const deco = crearNavidad(scene, T, P);
    const fx = new Puntos(500, true, scene, false), spk = new Puntos(260, true, scene, true), dust = new Puntos(160, false, scene, false);
    R = { deco, renderer, scene, cam, T, P, F, calle, sky, hemi, sun, fill, shopL, reveL, composer, bloom, finalPass, jug, caja, fx, spk, dust, rt, dprBase: dpr, dpr, W, H };
    R.shakeUp = null;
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
  // carga de la mascota en paralelo
  let petP = null;
  function cargarMascota() {
    if (!mascota || !mascota.fases || !mascota.fases[0]) return Promise.resolve(null);
    const url = new URL(mascota.fases[0], BASE).href;
    return new GLTFLoader().loadAsync(url).catch(e => { console.warn('JBuddys cine: no se pudo cargar', url, e); return null; });
  }
  petP = cargarMascota();
  const buildP = construir().catch(e => { console.error(e); if (dbg) dbg.errors.push(String(e)); throw e; });

  /* ---------- sonido de pasos ---------- */
  function paso(vol = .16) {
    if (!sonido || !A.ctx || A.ctx.state !== 'running') return; const c = A.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noise; f.type = 'lowpass'; f.frequency.value = 420 + Math.random() * 250; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + .09);
    s.connect(f); f.connect(g); g.connect(A.master); s.start(t, Math.random()); s.stop(t + .12);
  }

  /* ---------- manga ---------- */
  setBeat('manga');
  if (!soloHuevo && !sinManga) {
    const mp = crearMangaIntro(root, A, mangaCtrl);
    mangaCtrl.layer.addEventListener('pointerdown', () => mangaCtrl.advance());
    await Promise.race([mp, fin$]);
  }
  if (dead) return fin$;
  try { await buildP; } catch (e) { fin(); return fin$; }
  if (dead) return fin$;

  /* ---------- bucle ---------- */
  const { renderer, scene, cam, caja, jug, fx, spk, dust, finalPass, bloom, sky, sun, hemi, fill, reveL, shopL, P } = R;
  const skyU = sky.material.uniforms, palA = {}, palB = {};
  for (const k in PAL_ATARDECER) { palA[k] = new THREE.Color(...PAL_ATARDECER[k]); palB[k] = new THREE.Color(...PAL_PASTEL[k]); }
  const fogA = new THREE.Color('#c98468'), fogB = new THREE.Color('#ffc6d8'), sunA = new THREE.Color('#ffad62'), sunB = new THREE.Color('#ffe2c8');
  const mixSky = k => { for (const n in palA) skyU[n].value.lerpColors(palA[n], palB[n], k); scene.fog.color.lerpColors(fogA, fogB, k); sun.color.lerpColors(sunA, sunB, k); hemi.intensity = lerp(.6, .95, k); renderer.toneMappingExposure = lerp(.9, 1.05, k); };
  const focus = V3(), bobCam = V3(); let time = 0, lastStep = 0, eggShake = 0, eggPulse = 0, eggState = 'closed', crackStage = 0, glowK = 0, boxHop = { t: -1 }, boxRattle = 0, petState = null, conf = null, tapReady = false, lastTap = -9, last = performance.now(), frames = 0, fpsT = 0, adaptT = 0;
  const flashEl = mk('div', 'jbc-flash'), prompt = mk('div', 'jbc-prompt', root, '<span class="t">Tocá el huevo</span><span class="s"><i>●</i><i>●</i><i>●</i></span>'), handEl = mk('div', 'jbc-hand', root, '👆');
  const title = mk('div', 'jbc-title'), btn = mk('button', 'jbc-btn', root, '¡Es tuyo!'), confC = mk('canvas', 'jbc-confetti');
  const dots = [...prompt.querySelectorAll('i')];
  const flash = (a = 1, ms = 900) => flashEl.animate([{ opacity: a }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });

  function step(dt) {
    time += dt; Wk.t += dt; if (dbg) dbg.sim = time;
    for (let i = tweens.length - 1; i >= 0; i--) { const t = tweens[i]; t.t += dt; const k = clamp(t.t / t.dur); try { t.fn(k, dt); } catch (e) { console.error(e); if (dbg) dbg.errors.push(String(e)); k < 1 && (t.t = t.dur); } if (k >= 1) { tweens.splice(i, 1); t.res(); } }
    // caminar
    Wk.amt += (Wk.target - Wk.amt) * Math.min(1, dt * 4);
    Wk.phase += dt * Math.PI * 1.95 * Wk.amt; const sn = Math.floor(Wk.phase / Math.PI); if (sn !== lastStep) { lastStep = sn; if (Wk.amt > .3) paso(.12 + Wk.amt * .08); }
    const a = Wk.amt, ph = Wk.phase;
    shake.a *= Math.exp(-dt * 6); shake.t += dt * 60;
    cam.fov = C.fov + (Wk.amt * 0); if (cam.fov !== cam._f) { cam._f = cam.fov; cam.updateProjectionMatrix(); }
    cam.position.set(C.x + a * .02 * Math.sin(ph) + Math.sin(shake.t * 1.3) * shake.a * .012, C.y + a * .034 * Math.cos(2 * ph) + Math.cos(shake.t) * shake.a * .01, C.z);
    cam.rotation.set(C.pitch + a * .01 * Math.cos(2 * ph + .6) + Math.sin(shake.t * 1.7) * shake.a * .01, C.yaw + a * .012 * Math.sin(ph) + Math.cos(shake.t * 1.1) * shake.a * .01, C.roll + a * .012 * Math.sin(ph));
    cam.updateMatrixWorld(true);
    jug.update(C, { amt: a, phase: ph, floor: C.floor, t: time, crouch: clamp((1.62 - C.y) / .64) });
    sky.position.copy(cam.position);
    // sol sigue el foco
    cam.getWorldDirection(_v1); focus.set(Math.round((cam.position.x + _v1.x * 5) / 2) * 2, 0, Math.round((cam.position.z + _v1.z * 5) / 2) * 2);
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(SUNL, 60); sun.target.updateMatrixWorld();
    // caja / huevo
    updCaja(dt);
    // partículas
    const ps = renderer.domElement.height / (2 * Math.tan(cam.fov * DEG / 2));
    fx.update(dt, ps); spk.update(dt, ps); dust.update(dt, ps); R.deco.update(dt, time, cam, ps);
    if (petState) updPet(dt);
    if (conf) updConf(dt);
    if (R.rays) { R.rays.rotation.y += dt * .35; const k = R.raysK || 0; R.rays.children.forEach((r, i) => r.material.opacity = k * (.22 + .12 * Math.sin(time * 2 + i * 1.7))); }
    if (R.ring) { const k = clamp((time - R.ringT) / .9); R.ring.visible = k < 1; R.ring.scale.setScalar(.3 + k * 5.5); R.ring.material.opacity = (1 - k) * .9; }
    if (R.motes) {
      if (!(R.moteT > time)) { R.moteT = time + .09; _v1.set(cam.position.x + (Math.random() - .5) * 6, .6 + Math.random() * 3, cam.position.z - 1 - Math.random() * 7); spk.spawn(_v1.x, _v1.y, _v1.z, (Math.random() - .5) * .1, .05 + Math.random() * .1, (Math.random() - .5) * .1, [1.4, 1, .55], .05 + Math.random() * .05, 4, 0, 0, .45); }
    }
  }
  function probar() { // solo pruebas: congela la simulación en momentos concretos para fotografiarlos
    if (dbg._b !== dbg.beat) { dbg._b = dbg.beat; dbg._t0 = time; } const q = window.__jbcQ; if (!q || !q.length) return; const t = q[0];
    if (dbg._b !== dbg.beat) { dbg._b = dbg.beat; dbg._t0 = time; }
    if (dbg.beat === t.beat && time - dbg._t0 >= (t.after || 0)) { window.__jbcHold = t.name; dbg.held = t.name; q.shift(); }
  }
  function updCaja(dt) {
    const E = caja.egg, ez = Math.sin(time * 38) * eggShake * .16;
    // salto de la caja
    let hy = 0, rz = 0;
    if (boxHop.t >= 0) { boxHop.t += dt; const d = boxHop.t, hops = [[0, .5, .2], [.62, 1.05, .1], [1.2, 1.55, .06]]; for (const [a0, a1, h] of hops) if (d >= a0 && d < a1) { const u = (d - a0) / (a1 - a0); hy = h * 4 * u * (1 - u); if (d - dt < a0) { A.thump(.5); } } if (d > 1.6) boxHop.t = -1; rz = Math.sin(d * 52) * .05 * Math.exp(-d * 1.2); }
    if (boxRattle > 0) { rz += Math.sin(time * 46) * .035 * boxRattle; hy += Math.abs(Math.sin(time * 31)) * .008 * boxRattle; }
    caja.inner.position.y = hy; caja.inner.rotation.z = rz; caja.inner.rotation.x = Math.sin(time * 37) * .012 * (boxRattle + (boxHop.t >= 0 ? 1 : 0));
    // huevo
    eggShake *= Math.exp(-dt * 5.5); eggPulse += dt;
    const idle = eggState === 'open' || eggState === 'tap';
    const pul = idle ? .5 + .5 * Math.sin(eggPulse * 3.2) : 0;
    E.rotation.z = ez; E.rotation.x = Math.cos(time * 33) * eggShake * .1;
    const sq = eggShake * Math.sin(time * 40) * .035; E.scale.set(1 + sq, 1 - sq, 1 + sq);
    caja.eggMat.emissiveIntensity = .06 + glowK * .06 + pul * .05 + eggShake * .22;
    caja.glow.material.opacity = clamp(glowK * (.13 + pul * .05), 0, .4); caja.glow.scale.setScalar(.42 + glowK * .1 + pul * .03 + eggShake * .1);
    caja.light.intensity = glowK * (.22 + pul * .08) + eggShake * .6;
    caja.egg.visible = eggState !== 'gone'; caja.glow.visible = eggState !== 'gone' || glowK > 0;
    // grietas crecen
    let dirty = false;
    for (const p of caja.cracks) { const tgt = crackStage >= p.stage ? 1 : 0; if (p.cur < tgt) { p.cur = Math.min(tgt, p.cur + dt * (crackStage === 3 ? 4.5 : 2.4)); dirty = true; } }
    if (dirty) caja.drawCracks();
  }
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame);
    let dt = Math.min((now - last) / 1000, .1); last = now; if (window.__jbcDt) dt = window.__jbcDt;
    if (dbg && window.__jbcHold && R._hr) return; R._hr = !!(dbg && window.__jbcHold);
    try { if (!(dbg && window.__jbcHold)) { step(dt); if (dbg) probar(); } finalPass.uniforms.uTime.value = time; renderer.info.autoReset = false; renderer.info.reset(); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = (frames & 1) === 0 || dt > .05; R.composer.render(dt); } catch (e) { console.error(e); if (dbg) dbg.errors.push(String(e)); }
    frames++; fpsT += (now - (frame._l || now)); frame._l = now; adaptT += dt;
    if (fpsT > 1000) { const f = frames * 1000 / fpsT; if (dbg) { dbg.fps = f; dbg.frames += frames; dbg.calls = renderer.info.render.calls; dbg.tris = renderer.info.render.triangles; } adaptT = 0; frames = 0; fpsT = 0; if (!window.__jbcNoAdapt && f < 22 && R.dpr > .8) { R.dpr = Math.max(.75, R.dpr * .8); resize(); } }
  }
  // helpers de efectos
  const rr = (a, b) => a + Math.random() * (b - a);
  function chispas(p, n, spd = 1.2, cols = [[1.6, 1.2, .6], [1.6, .8, 1], [.8, 1.6, 1.3], [1.5, 1.5, .8]]) {
    for (let i = 0; i < n; i++) { const a = rr(0, 6.28), e = rr(-.3, 1), s = rr(.4, 1) * spd; (i % 2 ? spk : fx).spawn(p.x, p.y, p.z, Math.cos(a) * s * (1 - e * .3), e * s * 1.2 + .4, Math.sin(a) * s * (1 - e * .3), cols[(Math.random() * cols.length) | 0], rr(.04, .1), rr(.6, 1.4), 1.2, 1.2, 1); }
  }
  const eggWorld = () => caja.egg.localToWorld(V3(0, .14, 0));

  /* =========================== GUION =========================== */
  root.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('button')) return; onTap(e); });
  const frameLoop = () => { last = performance.now(); raf = requestAnimationFrame(frame); }; frameLoop();
  const bx = 3.45, bz = -24.6, boxTop = V3(bx, .5, bz);
  const finalCam = { x: 2.82, y: .86, z: -24.6 };
  try {
    finalPass.uniforms.uFade.value = 1; R.motes = true;
    const fadeIn = (s = 1) => tw(s, k => finalPass.uniforms.uFade.value = 1 - eout(k));
    if (!soloHuevo) {
      /* ---- 2) paseo ---- */
      setBeat('walk'); A.play('caminata', .5, 2.5); Wk.target = 1; fadeIn(1.2);
      const z0 = -3.5, z1 = -19.3; let jumped = false;
      await tw(9.4, k => {
        const e = lerp(k, eio(k), .45); C.z = lerp(z0, z1, e);
        const glance = sstep(.27, .34, k) * (1 - sstep(.5, .57, k)); if (dbg && glance > .5) dbg.beat = 'lookdown'; else if (dbg && k > .6 && !jumped) dbg.beat = 'walk2';
        C.yaw = .07 * Math.sin(k * 5) - sstep(.5, .96, k) * .17; C.pitch = -.04 + .025 * Math.sin(k * 7) - glance * .92 + sstep(.6, .9, k) * -.04;
        if (k > .86 && !jumped) { jumped = true; boxHop.t = 0; setBeat('jump'); }
      });
      chk();
      /* ---- 3) la caja salta, el jugador frena y se gira ---- */
      boxRattle = .6; A.fade('caminata', .12, 1.5); A.play('misterio', .55, 2.5);
      const [yb, pb] = lookAngles({ x: C.x, y: C.y, z: C.z - 1.2 }, boxTop), yy0 = C.yaw, pp0 = C.pitch, zz0 = C.z; Wk.target = .25;
      await tw(1.3, k => { C.z = zz0 - eout(k) * .9; C.yaw = lerp(yy0, yb, eio(k)); C.pitch = lerp(pp0, pb, eio(k)); });
      chk(); setBeat('approach'); Wk.target = .8;
      const ax0 = C.x, az0 = C.z, ax1 = 2.62, az1 = -23.0;
      await tw(2.2, k => { const e = eio(k); C.x = lerp(ax0, ax1, e); C.z = lerp(az0, az1, e); const [y1, p1] = lookAngles(C, V3(bx, .4, bz)); C.yaw = y1; C.pitch = p1 - .03; if (k > .8) Wk.target = lerp(.8, 0, (k - .8) / .2); });
      chk(); Wk.target = 0; boxRattle = 1; await sw(.25); chk();
      /* ---- agacharse ---- */
      setBeat('crouch'); A.whoosh(.2, .5, 200, 900);
      const cx0 = C.x, cz0 = C.z;
      await tw(1.3, k => { const e = eio(k); C.fov = lerp(64, 74, e); C.y = lerp(1.62, 1.08, e); C.x = lerp(cx0, 2.38, e); C.z = lerp(cz0, -24.5, e); const [y1, p1] = lookAngles(C, V3(bx, .36, bz)); C.yaw = y1; C.pitch = p1 - .02; });
      chk();
      /* ---- abrir las solapas ---- */
      setBeat('open'); boxRattle = .5;
      const [L, Rr] = jug.arms; L.open = Rr.open = 1; L.setOpen(1); Rr.setOpen(1);
      caja.flaps.left.mark.getWorldPosition(L.reach); caja.flaps.right.mark.getWorldPosition(Rr.reach);
      await tw(1.0, k => { const e = eio(k); L.reachK = Rr.reachK = e; caja.flaps.left.mark.getWorldPosition(L.reach); caja.flaps.right.mark.getWorldPosition(Rr.reach); const o = lerp(1, .35, sstep(.7, 1, k)); L.setOpen(o); Rr.setOpen(o); L.roll = Rr.roll = 0; glowK = Math.max(glowK, k * .25); caja.seam.material.opacity = k * .3; });
      chk(); A.pop(); boxRattle = 0; glowK = .3;
      await tw(1.2, k => { const e = eback(k); caja.setFlap('left', e, Math.sin(k * 20) * (1 - k) * 3); caja.setFlap('right', e, Math.sin(k * 20 + 1) * (1 - k) * 3); caja.flaps.left.mark.getWorldPosition(L.reach); caja.flaps.right.mark.getWorldPosition(Rr.reach); glowK = lerp(.3, .6, k); caja.seam.material.opacity = .3 + k * .2; });
      chk(); A.poof(.2);
      const grab = tw(1.0, k => { const e = eout(k); caja.setFlap('front', e); caja.setFlap('back', eback(sstep(.15, 1, k))); });
      await tw(.6, k => { const e = eio(k); const o = lerp(.35, .9, e); L.setOpen(o); Rr.setOpen(o); L.reachK = Rr.reachK = 1 - e; });
      await grab; chk();
      setBeat('reveal-egg'); A.sparkle(.14, 8); caja.egg.visible = true; eggState = 'open';
      const eb = eggWorld(); chispas(eb, 26, 1.1); caja.seam.material.opacity = 0;
      const c1 = { x: C.x, y: C.y, z: C.z };
      await tw(1.4, k => { const e = eio(k); C.x = lerp(c1.x, finalCam.x, e); C.y = lerp(c1.y, finalCam.y, e); C.z = lerp(c1.z, finalCam.z, e); C.fov = lerp(74, 62, e); const [y1, p1] = lookAngles(C, V3(bx, .3, bz)); C.yaw = y1; C.pitch = p1; glowK = lerp(.6, 1, e); caja.egg.position.y = .11 * eout(k); });
    } else {
      // solo huevo: caja abierta, primer plano directo
      for (const n of ['left', 'right', 'front', 'back']) caja.setFlap(n, 1); eggState = 'open'; glowK = 1; caja.egg.position.y = .11;
      Object.assign(C, { x: finalCam.x, y: finalCam.y, z: finalCam.z }); { const [y1, p1] = lookAngles(C, V3(bx, .3, bz)); C.yaw = y1; C.pitch = p1; }
      A.play('misterio', .5, 2); fadeIn(.9); await sw(.3);
    }
    /* ---- 4) tocá el huevo ---- */
    chk(); setBeat('egg'); eggState = 'open'; Wk.target = 0;
    const [aL, aR] = jug.arms; aL.reachK = aR.reachK = 0;
    prompt.classList.add('on'); handEl.classList.add('on'); tapReady = true; tapsDone = 0;
    await new Promise(res => { tapResolve = res; });
    chk();
    /* ---- 5) revelación ---- */
    tapReady = false; prompt.classList.remove('on'); handEl.classList.remove('on');
    await revelar();
    chk();
    await new Promise(res => { btn.onclick = () => res(); });
    A.pop(); await tw(.5, k => finalPass.uniforms.uFade.value = k);
  } catch (e) { if (e !== END) { console.error(e); if (dbg) dbg.errors.push(String(e)); } }
  fin();
  return fin$;

  /* ---------- toques ---------- */
  function onTap(e) {
    if (!tapReady || time - lastTap < .28) return; lastTap = time; tapsDone++; if (dbg) dbg.taps = tapsDone; dots.forEach((d, i) => d.classList.toggle('on', i < tapsDone));
    eggState = 'tap'; eggShake = 1; shake.a = Math.max(shake.a, tapsDone === 3 ? 1.6 : .8); A.tap(); A.crack(tapsDone);
    crackStage = tapsDone; const p = eggWorld(); chispas(p, 16 + tapsDone * 6, 1 + tapsDone * .3);
    for (let i = 0; i < 6 + tapsDone * 3; i++) { const a = rr(0, 6.28); dust.spawn(p.x - .05, p.y + rr(-.08, .1), p.z, -rr(.1, .4), rr(.1, .4), Math.cos(a) * .3, [1, .95, .85], rr(.02, .05), rr(.4, .9), 1.5, 2, .8); }
    glowK = Math.min(1.5, 1 + tapsDone * .15); const cc = { x: C.x, y: C.y, z: C.z };
    const px = lerp(finalCam.x, 2.98, tapsDone / 3), py = lerp(finalCam.y, .8, tapsDone / 3);
    tw(.5, k => { const e2 = eout(k); C.x = lerp(cc.x, px, e2); C.y = lerp(cc.y, py, e2); const [y1, p1] = lookAngles(C, V3(bx, .3, bz)); C.yaw = y1; C.pitch = p1; });
    if (dbg) dbg.beat = 'crack' + tapsDone;
    if (tapsDone >= 3) { tapReady = false; tapResolve && tapResolve(); }
  }

  /* ---------- revelación ---------- */
  async function revelar() {
    setBeat('burst'); A.crack(3); A.whoosh(.5, .6, 200, 5000);
    const E = eggWorld(); boxRattle = 0; eggShake = 1.4;
    await tw(.55, k => { glowK = lerp(1.5, 3, k); caja.light.intensity = 3.5 * k; bloom.strength = .5 + k * .6; eggShake = 1.2; if (k > .6) shake.a = 2; });
    chk();
    // ¡flash!
    A.burst(); flash(1, 1100); caja.egg.visible = false; eggState = 'gone'; glowK = 0; caja.light.intensity = 0; bloom.strength = 1.1;
    spawnShards(E); chispas(E, 70, 2.6); for (let i = 0; i < 40; i++) fx.spawn(E.x, E.y, E.z, rr(-1, 1) * 2, rr(.5, 3), rr(-1, 1) * 2, [2, 1.6, 1], rr(.05, .12), rr(.5, 1.2), 2, 1.5, 1);
    A.stopTrack('misterio', 1.2); A.play('aparece', .85, .1);
    R.ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: R.T.glow, color: new THREE.Color(1.6, 1.3, .9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); R.ring.position.copy(E); scene.add(R.ring); R.ringT = time;
    // corte de cámara al plano del reveal + cielo pastel
    jug.root.visible = false; jug.arms.forEach(a => a.g.visible = false);
    const pet = await petP; if (dead) throw END; setupPet(pet);
    const pp = petState.home; const camR = { x: .95, y: .82, z: -23.9 };
    Object.assign(C, camR); C.roll = 0; const [y1, p1] = lookAngles(C, V3(pp.x, .42, pp.z)); C.yaw = y1; C.pitch = p1 + .03; C.fov = 58; crackStage = 3; setBeat('reveal');
    const bl0 = bloom.strength; tw(1.6, k => { mixSky(eio(k)); reveL.intensity = 1.6 * k; bloom.strength = lerp(bl0, .45, k); });
    petState.t = 0; petState.on = true; spawnRays(pp);
    await sw(1.1); chk();
    title.innerHTML = `<small>¡Apareció!</small><b>${(mascota && mascota.nombre) || ''}</b>`; title.classList.add('on'); A.sparkle(.16, 10);
    startConfetti(); await sw(1.2); chk(); btn.classList.add('on'); if (dbg) dbg.beat = 'done';
  }
  function spawnShards(E) {
    const group = new THREE.Group(); scene.add(group); R.petFx = group;
    const mat = caja.eggMat.clone(); mat.side = THREE.DoubleSide; mat.emissiveIntensity = .15; R.shards = [];
    for (let i = 0; i < 14; i++) {
      const g = new THREE.SphereGeometry(.115, 8, 6, rr(0, 6.28), rr(.7, 1.3), rr(.1, 2.2), rr(.5, .9)); g.scale(1, 1.2, 1); const m = new THREE.Mesh(g, mat); m.position.copy(E); m.castShadow = true;
      const a = rr(0, 6.28), up = rr(1.8, 3.6), s = rr(.8, 2); m.userData = { v: V3(Math.cos(a) * s, up, Math.sin(a) * s), w: V3(rr(-8, 8), rr(-8, 8), rr(-8, 8)), t: 0, rest: false };
      group.add(m); R.shards.push(m);
    }
    R.shardMat = mat;
  }
  function setupPet(gltf) {
    const obj = gltf ? gltf.scene : new THREE.Group(); const holder = new THREE.Group(); holder.add(obj); scene.add(holder);
    let mixer = null; if (gltf && gltf.animations && gltf.animations.length) { const an = gltf.animations.find(a => /salud|idle|quiet/i.test(a.name)); if (an) { mixer = new THREE.AnimationMixer(obj); mixer.clipAction(an).play(); } }
    obj.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false; const ms = Array.isArray(n.material) ? n.material : [n.material]; ms.forEach(m => { if (m && m.envMapIntensity !== undefined) m.envMapIntensity = .9; }); } });
    if (!gltf) { const q = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff9fc0' })); q.position.y = .2; obj.add(q); }
    holder.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(obj), sz = bb.getSize(V3());
    const tgt = mascota && mascota.tipo === 'humanoide' ? .72 : .62, s = tgt / Math.max(sz.y, sz.x * .9, sz.z * .9, .01);
    obj.scale.setScalar(s); holder.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(obj), c2 = b2.getCenter(V3()); obj.position.set(-c2.x, -b2.min.y, -c2.z);
    const home = V3(2.8, C.floor, bz); holder.position.set(bx, .45, bz); holder.scale.setScalar(.01);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(.5, 24), new THREE.MeshBasicMaterial({ map: R.T.glow, color: '#1a0f20', transparent: true, opacity: .0, depthWrite: false, blending: THREE.NormalBlending })); blob.rotation.x = -Math.PI / 2; blob.position.y = C.floor + .004; scene.add(blob);
    if (dbg) dbg.pet = { sz: sz.toArray(), s, tgt };
    petState = { holder, obj, mixer, home, blob, t: 0, on: false, h: sz.y * s, size: tgt, hopT: 0 };
    R.pet = { obj: holder };
    holder.rotation.y = Math.atan2(.95 - home.x, -23.9 - home.z) + .15;
    R.blob = blob;
  }
  function updPet(dt) {
    const S = petState; if (!S.on) return; S.t += dt; const t = S.t, h = S.holder; if (S.mixer) S.mixer.update(dt);
    const b = V3(bx, .5, bz), home = S.home; let x, y, z, sx = 1, sy = 1, sc;
    const tPop = .35, tFly = .75;
    if (t < tPop) { const u = eout(t / tPop); sc = u; x = b.x; z = b.z; y = .45 + .35 * u; }
    else if (t < tPop + tFly) { const u = (t - tPop) / tFly; sc = 1; x = lerp(b.x, home.x, eio(u)); z = lerp(b.z, home.z, u); y = lerp(.8, home.y, u * u) + Math.sin(u * Math.PI) * .45; if (u > .93 && !S.landed) { S.landed = true; A.thump(.25); chispas(V3(home.x, home.y + .05, home.z), 20, 1.2); for (let i = 0; i < 10; i++) dust.spawn(home.x + rr(-.2, .2), home.y + .03, home.z + rr(-.2, .2), rr(-.5, .5), rr(.1, .4), rr(-.5, .5), [1, .85, .75], rr(.06, .1), rr(.5, .9), 0, 2, .6); } }
    else { const u = t - tPop - tFly; sc = 1; x = home.x; z = home.z; const hop = Math.max(0, Math.sin(u * 7.2)) * (u < 2.6 ? .22 * Math.exp(-u * .45) : .05 + .09 * Math.max(0, Math.sin(u * 3.2))); y = home.y + hop; const sq = hop > .01 ? 0 : -Math.cos(u * 7.2) * .06 * Math.exp(-u * .8); sx = 1 + sq; sy = 1 - sq; if (u < 2.6 && Math.floor((u + .1) * 7.2 / Math.PI) !== S.hopN) { S.hopN = Math.floor((u + .1) * 7.2 / Math.PI); if (S.hopN > 0 && S.hopN < 5) A.tap(); } }
    h.position.set(x, y, z); h.scale.set(sc * sx, sc * sy, sc * sx);
    S.blob.position.x = x; S.blob.position.z = z; const hh = Math.max(0, y - home.y); S.blob.material.opacity = (t > tPop + tFly * .8 ? .45 : 0) * (1 - hh * 1.5); S.blob.scale.setScalar(S.size * 1.3 * (1 - hh * .6) + .05);
    if (R.rays) R.rays.position.set(home.x, home.y, home.z);
    R.reveL && (reveL.position.set(1.5, 1.4, -24.0));
    // chispitas continuas
    if (t > 1 && (S.sp = (S.sp || 0) - dt) < 0) { S.sp = .12; spk.spawn(home.x + rr(-.35, .35), home.y + rr(.1, .8), home.z + rr(-.35, .35), 0, rr(.1, .4), 0, [1.6, 1.3, .8], rr(.05, .09), rr(.9, 1.6), -.1, .2, .9); }
    // fragmentos de cáscara
    if (R.shards) for (const m of R.shards) {
      const u = m.userData; u.t += dt; if (!u.rest) { u.v.y -= 9.8 * dt; m.position.addScaledVector(u.v, dt); m.rotation.x += u.w.x * dt; m.rotation.y += u.w.y * dt; m.rotation.z += u.w.z * dt; if (m.position.y < C.floor + .02) { m.position.y = C.floor + .02; u.v.multiplyScalar(.35); u.v.y = Math.abs(u.v.y) * .35; u.w.multiplyScalar(.4); if (u.v.length() < .35) { u.rest = true; } } }
      if (u.t > 3.2) { const k = clamp((u.t - 3.2) / .6); m.scale.setScalar(1 - k); }
    }
  }
  function spawnRays(p) {
    const g = new THREE.Group(); const m0 = new THREE.MeshBasicMaterial({ map: R.T.beam, color: new THREE.Color(1.1, .9, .6), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, opacity: 0 });
    for (let i = 0; i < 7; i++) { const pg = new THREE.PlaneGeometry(.45 + (i % 3) * .15, 2.4 + (i % 4) * .3); pg.translate(0, pg.parameters.height / 2, 0); const mm = m0.clone(); const pl = new THREE.Mesh(pg, mm); pl.rotation.y = i / 7 * Math.PI * 2; const ang = (i % 2 ? 1 : -1) * (.1 + (i % 3) * .08); pl.rotateZ(ang); pl.renderOrder = 19; g.add(pl); }
    g.position.copy(p); scene.add(g); R.rays = g; R.raysK = 0; tw(1.2, k => R.raysK = eout(k) * .9); const old = R.petFx; R.rayGroup = g;
  }
  // confeti 2D
  function startConfetti() {
    const W = confC.width = root.clientWidth, H = confC.height = root.clientHeight, cx = confC.getContext('2d'), cols = ['#ff8ec8', '#ffe45c', '#8fe3c3', '#9fc9ff', '#c9a6ff', '#ffb27a'];
    conf = { cx, W, H, t: 0, p: Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: -Math.random() * H * .6, vx: (Math.random() - .5) * 40, vy: 80 + Math.random() * 160, r: Math.random() * 6, vr: (Math.random() - .5) * 9, w: 5 + Math.random() * 6, h: 3 + Math.random() * 5, c: cols[(Math.random() * cols.length) | 0] })) };
  }
  function updConf(dt) {
    const c = conf; c.t += dt; c.cx.clearRect(0, 0, c.W, c.H); if (c.t > 5) { conf = null; return; }
    for (const p of c.p) { p.x += (p.vx + Math.sin(c.t * 3 + p.r) * 30) * dt; p.y += p.vy * dt; p.r += p.vr * dt; c.cx.save(); c.cx.translate(p.x, p.y); c.cx.rotate(p.r); c.cx.globalAlpha = clamp(1 - (c.t - 3.8) / 1.2); c.cx.fillStyle = p.c; c.cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2) * .8 + .2)); c.cx.restore(); }
  }
}

export const __cine = { THREE, crearJugador, crearCaja, crearNavidad, crearTexturas, crearMats };
