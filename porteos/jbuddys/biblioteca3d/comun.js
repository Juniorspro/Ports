// biblioteca3d/comun.js — lo que comparten todos los modelos de la biblioteca: el «kit» (materiales con el temblor de PS1
// opcional, texturas chicas pintadas con canvas, cajas y planos) y un azar fijo (los modelos salen siempre iguales).
// Cada modelo es una función (kit, opciones) → THREE.Group, sin archivos aparte: se arma igual en el navegador, en el
// grabador del celu y en el exportador a GLB (biblioteca3d/exportar.html, que también baja los GLB a biblioteca3d/<tipo>/).
import * as THREE from 'three';

export const hsh = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const azar = (semilla) => { let s = semilla >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// kit: ps1 = los vértices caen en una grilla de la pantalla (tiemblan al moverse, como la PlayStation)
export function crearKit({ ps1 = false, grilla = [135, 240], filtro = 'nearest' } = {}) {
  const U = { ps1: { value: ps1 ? 1 : 0 }, t: { value: 0 } };
  // (extra: código de vértice propio —el viento de los árboles—, que va antes del temblor)
  function snap(m, extra = '') {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uPS1 = U.ps1; sh.uniforms.uT = U.t;
      sh.vertexShader = 'uniform float uPS1; uniform float uT;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + extra)
        .replace('#include <project_vertex>', `#include <project_vertex>
        if (uPS1 > 0.5) { vec2 gr = vec2(${grilla[0].toFixed(1)}, ${grilla[1].toFixed(1)}); gl_Position.xy = floor(gl_Position.xy / gl_Position.w * gr + 0.5) / gr * gl_Position.w; }`);
    };
    m.customProgramCacheKey = () => 'b3d' + extra.length; return m;
  }
  function tex(w, h, f, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    if (filtro === 'nearest') { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; } else t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  }
  const lam = (o, extra) => snap(new THREE.MeshLambertMaterial(o), extra);
  const std = (o, extra) => snap(new THREE.MeshStandardMaterial(o), extra);
  const brilla = (o, extra) => snap(new THREE.MeshBasicMaterial(o), extra);
  function caja(w, h, d, mat, x, y, z, g) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (g) g.add(m); return m; }
  function plano(w, h, mat, x, y, z, ry, g, rx = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); if (g) g.add(m); return m; }
  function cil(rt, rb, h, seg, mat, x, y, z, g) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); if (g) g.add(m); return m; }
  // (manchas suaves: mugre, desgaste)
  function mugre(c, w, h, n, col, semilla) { for (let i = 0; i < n; i++) { const x = hsh(i, semilla) * w, y = hsh(semilla, i) * h, r = 2 + hsh(i * 3, semilla + 1) * w * 0.12; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }
  return { THREE, U, snap, tex, lam, std, brilla, caja, plano, cil, mugre, ps1 };
}

// (marcas inventadas para los productos: ninguna real)
export const MARCAS = ['CRUNCHO', 'PAPITAZ', 'NUBI', 'KROK', 'SALTI', 'BOLI', 'ZAZ', 'MUNCH', 'FRITO', 'GALLO', 'TOPI', 'LUNA', 'OKO', 'RAYO', 'PIPO', 'DULZI', 'MAXI', 'BRISA', 'POLO', 'KIKO'];
export const PALETA = ['#e63b2e', '#f2b705', '#1d8a4e', '#2357c6', '#f07a1a', '#8b2fc9', '#e8458b', '#13a3b5', '#c8102e', '#ffd23f', '#3a3a3a', '#f4f1e8'];
