// visor.js · muñecos R6, golpes por capas y aura en WebGL2, sin librerías. Las fórmulas del golpe y del aura son las de Impacto.luau y Aura.luau.
const BASE = new URL('.', import.meta.url).href
const { sin, cos, abs, min, max, floor, sqrt, PI, atan2, exp } = Math
const clamp = (x, a, b) => x < a ? a : x > b ? b : x
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], lar = a => sqrt(dot(a, a)), uni = a => { const l = lar(a); return l > 1e-6 ? mul(a, 1 / l) : [0, 0, -1] }
const cru = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const h = (i, k = 0) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return x - floor(x) }
const fre = u => 1 - (1 - clamp(u, 0, 1)) ** 3, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const rgb = (r, g, b) => [r / 255, g / 255, b / 255], Y = [0, 1, 0], BL = [1, 1, 1]
export const PALETA = {
  azul: [rgb(222, 240, 255), rgb(150, 206, 255), rgb(80, 136, 255), rgb(126, 96, 246)],
  brasa: [rgb(255, 236, 196), rgb(255, 180, 96), rgb(255, 96, 40), rgb(214, 60, 24)],
  jade: [rgb(226, 255, 240), rgb(140, 240, 196), rgb(40, 200, 150), rgb(40, 120, 200)] }
const AURA = {
  azul: { n: 16, radio: 1.75, alto: 8.4, ancho: 5.2, ritmo: 1.15, luz: rgb(80, 136, 255), chispa: rgb(150, 206, 255), op: .82 },
  brasa: { n: 16, radio: 1.85, alto: 7.6, ancho: 5.6, ritmo: .95, luz: rgb(255, 110, 44), chispa: rgb(255, 196, 110), op: .85 },
  jade: { n: 15, radio: 1.7, alto: 8.8, ancho: 4.8, ritmo: 1.3, luz: rgb(60, 210, 160), chispa: rgb(180, 255, 220), op: .8 } }
export const CAPAS = [['tinta', 'Tinta', 0, 115], ['nucleo', 'Núcleo', 0, 270], ['brillo', 'Resplandor', 0, 260], ['masa', 'Masa de color', 0, 420], ['aire', 'Aros de aire', 15, 480], ['rayo', 'Descarga', 30, 330], ['chispas', 'Chispas', 12, 520], ['restos', 'Destellos', 50, 920], ['humo', 'Humo', 70, 730], ['piso', 'Piso', 20, 1300]]
const CUA = { nucleo: 8, masa: 8, onda: 8, tajo: 8, humo: 8, rayo: 4, suelo: 4, tinta: 4, brillos: 4 }, ORIG = { nucleo: .44, masa: .13, tinta: .40 }

// ─── matrices (por columnas)
const mat = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] }
const mezcla = (a, b, k) => { let s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = [0, 1, 2, 3].map(i => a[i] + (b[i] * s - a[i]) * k), l = Math.hypot(...q) || 1; return q.map(v => v / l) }
function mvp(ojo, R, fov, asp, cx = 0, cy = 0) { // R: columnas derecha, arriba, atrás
  const f = 1 / Math.tan(fov / 2), n = .1, l = 400, V = [], a = (l + n) / (n - l), b = 2 * l * n / (n - l), d = [-dot([R[0], R[1], R[2]], ojo), -dot([R[3], R[4], R[5]], ojo), -dot([R[6], R[7], R[8]], ojo)]
  for (let c = 0; c < 4; c++) { const x = c < 3 ? R[c] : d[0], y = c < 3 ? R[3 + c] : d[1], z = c < 3 ? R[6 + c] : d[2]; V.push(x * f / asp - cx * z, y * f - cy * z, z * a + (c == 3 ? b : 0), -z) }
  return V
}
const mirar = (ojo, a) => { const z = uni(sub(ojo, a)), x = uni(cru(abs(z[1]) > .99 ? [0, 0, -1] : Y, z)), y = cru(z, x); return [...x, ...y, ...z] }

// ─── sombreadores
const VS_CUBO = `#version 300 es
in vec3 a,n;in vec3 r0,r1,r2,p,s,c;in float k;uniform mat4 M;uniform float modo;uniform vec3 L;out vec3 vn,vw,vc,vl,vs;flat out float vk;
void main(){mat3 R=mat3(r0,r1,r2);vec3 e=s;if(modo==1.)e+=.13;vec3 w=R*(a*e)+p;if(modo==2.){w.xz-=L.xz*(max(w.y,0.)/L.y);w.y=.012;}
vn=R*n;vw=w;vc=c;vl=a;vs=s;vk=k;gl_Position=M*vec4(w,1);}`
const FS_CUBO = `#version 300 es
precision highp float;in vec3 vn,vw,vc,vl,vs;flat in float vk;uniform float modo;uniform vec3 L,ojo,lp,lc;out vec4 o;
void main(){if(modo==1.){o=vec4(.025,.035,.06,1);return;}if(modo==2.){float d=length(vw.xz-ojo.xz);o=vec4(0,0,.01,.5*smoothstep(60.,20.,d));return;}
vec3 n=normalize(vn),v=normalize(ojo-vw);float d=dot(n,L),t=smoothstep(-.12,.22,d);vec3 c=vc;
vec3 q=(.5-abs(vl))*vs;vec3 an=abs(vn);float b=1e3;vec3 m=step(vec3(.499),abs(vl));if(m.x<.5)b=min(b,q.x);if(m.y<.5)b=min(b,q.y);if(m.z<.5)b=min(b,q.z);
if(vk>.5&&vk<1.5&&vl.z<-.499){vec2 u=vec2(-vl.x,vl.y);vec2 e=vec2(abs(u.x)-.2,u.y-.06);float oj=smoothstep(.02,.0,abs(e.x)-.075)*smoothstep(.02,0.,abs(e.y+.0*u.x)-.10);float ce=smoothstep(.02,0.,abs(e.x-.0)-.13)*smoothstep(.02,0.,abs(e.y-.17-e.x*.5)-.028);float bo=smoothstep(.02,0.,abs(u.x)-.12)*smoothstep(.02,0.,abs(u.y+.24)-.022);c=mix(c,vec3(.05,.07,.12),max(max(oj,ce),bo));}
vec3 r=c*mix(vec3(.42,.49,.70),vec3(1.04,1.,.95),t);r+=c*vec3(.10,.13,.22)*max(0.,n.y);r=mix(r*1.22+.03,r,smoothstep(.02,.055,b));
float f=pow(1.-max(0.,dot(n,v)),3.);r+=vec3(.22,.34,.62)*f*.55*smoothstep(-.4,.4,-d);
vec3 g=lp-vw;float l=length(g);r+=c*lc*max(0.,.35+.65*dot(n,g/l))/(1.+l*l*.045);if(vk>1.5)r+=vc*.35;o=vec4(r,1);}`
const VS_PISO = `#version 300 es
in vec2 a;uniform mat4 M;uniform vec3 c;out vec3 w;void main(){w=vec3(a.x*90.+c.x,0,a.y*90.+c.z);gl_Position=M*vec4(w,1);}`
const FS_PISO = `#version 300 es
precision highp float;in vec3 w;uniform vec3 c,lp,lc;out vec4 o;float g(vec2 p,float e){vec2 q=p/e,d=fwidth(q),a=abs(fract(q-.5)-.5)/max(d,1e-4);return (1.-min(min(a.x,a.y),1.))*clamp(1.-max(d.x,d.y)*2.,0.,1.);}
void main(){float d=length(w.xz-c.xz),k=smoothstep(56.,7.,d);vec3 b=mix(vec3(.055,.073,.12),vec3(.125,.158,.245),k);b+=vec3(.16,.28,.60)*(g(w.xz,2.)*.16+g(w.xz,10.)*.42)*k;
vec3 q=lp-w;float l=length(q);b+=lc*vec3(.5,.55,.7)*max(0.,q.y/l)/(1.+l*l*.03);o=vec4(b,smoothstep(74.,34.,d));}`
const VS_DIB = `#version 300 es
in vec3 a;in vec2 u;in vec4 c;in float s;uniform mat4 M;out vec2 v;out vec4 k;out float z;void main(){v=u;k=c;z=s;gl_Position=M*vec4(a,1);}`
const FS_DIB = `#version 300 es
precision mediump float;in vec2 v;in vec4 k;in float z;uniform sampler2D T;out vec4 o;void main(){vec4 t=texture(T,v);o=vec4(t.rgb*k.rgb*k.a,t.a*k.a*z);}`
const CARAS = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, 1], [-1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, -1, 0]]]
const TINTES = [[rgb(206, 212, 226), rgb(44, 96, 226), rgb(40, 50, 76)], [rgb(186, 176, 170), rgb(150, 58, 46), rgb(70, 52, 54)]] // piel, torso y piernas de cada cuerpo

let LISTA; export const lista = () => LISTA ??= fetch(BASE + 'clips.json').then(r => r.json())
const CLIPS = {}
export async function trae(id) {
  return CLIPS[id] ??= (async () => {
    const e = (await lista()).clips.find(c => c.id == id); if (!e) throw Error('No existe la animación ' + id)
    const r = await fetch(`${BASE}clips/${id}.bin`); if (!r.ok) throw Error('No se pudo bajar ' + id)
    const b = new Int16Array(await r.arrayBuffer()), N = e.N, lee = (o, n) => b.subarray(o, o + n)
    return { ...e, dur: (N - 1) / e.fps, cuerpo: (c, f, i) => { const o = (c * N + f) * 48 + i * 8; return { q: [b[o] / 32767, b[o + 1] / 32767, b[o + 2] / 32767, b[o + 3] / 32767], p: [b[o + 4] * e.e, b[o + 5] * e.e, b[o + 6] * e.e], l: b[o + 7] / 4096 } },
      camara: e.cam && (f => { const o = e.c * N * 48 + f * 8; return { p: [b[o] * e.e, b[o + 1] * e.e, b[o + 2] * e.e], q: [b[o + 3] / 32767, b[o + 4] / 32767, b[o + 5] / 32767, b[o + 6] / 32767], fov: b[o + 7] / 8192 } }),
      palo: e.arma && (f => { const o = e.c * N * 48 + f * 7; return { p: [b[o] * e.e, b[o + 1] * e.e, b[o + 2] * e.e], q: [b[o + 3] / 32767, b[o + 4] / 32767, b[o + 5] / 32767, b[o + 6] / 32767] } }) }
  })().catch(x => { delete CLIPS[id]; throw x })
}
// cada contacto del clip → punto, dirección y arco del miembro que pega
function golpes(c) {
  return (c.h || []).map((f, i) => {
    const en = g => { g = clamp(Math.round(g), 0, c.N - 1); if (c.arma) { const w = c.palo(g), R = mat(w.q); return add(w.p, [R[3], R[4], R[5]], 3.2) } const b = c.cuerpo(0, g, c.m[i]), R = mat(b.q); return add(b.p, [R[3], R[4], R[5]], -b.l * 1.02) }
    const paso = c.fps / 30, p = en(f), a = en(f - 4 * paso), m = en(f - 2 * paso); let v = sub(p, en(f - paso * 1.5)); const t = c.cuerpo(0, f, 0), sal = uni([p[0] - t.p[0], (p[1] - t.p[1]) * .4, p[2] - t.p[2]])
    v = uni(add(uni(v), sal, .9)); return { f, t: f / c.fps, p, d: v, fz: (c.z[i] || 1) * .8, z: i * 3 + 1, arco: arco(a, m, p), a, piso: 0 }
  })
}
function arco(a, b, c) {
  const u = sub(b, a), v = sub(c, b); if (lar(u) < .15 || lar(v) < .15) return null
  let n = cru(u, v); if (lar(n) / (lar(u) * lar(v)) < .12) return null; n = uni(n)
  const ab = sub(b, a), ac = sub(c, a), k = cru(ab, ac), m = dot(k, k); let o = add(a, mul(add(mul(cru(k, ab), dot(ac, ac)), mul(cru(ac, k), dot(ab, ab))), 1 / (2 * m))), r = lar(sub(c, o)); const e = uni(sub(c, o))
  if (r > 4.2) { o = add(c, e, -4.2); r = 4.2 } else if (r < 2) { o = add(c, e, -2); r = 2 }
  const e1 = uni(sub(c, o)), e2 = cru(n, e1), x = add(mul(e1, cos(.42)), e2, -sin(.42)), y = add(mul(e1, sin(.42)), e2, cos(.42))
  return { o, x, y: mul(y, -1), z: cru(x, mul(y, -1)), r }
}

export class Visor {
  constructor(lienzo, op = {}) {
    this.c = lienzo; this.op = op; this.t = 0; this.vel = 1; this.anda = true; this.color = 'azul'; this.aura = 0; this.efecto = true; this.cine = true; this.capas = {}; this.fuerza = 1; this.clip = null
    this.yaw = op.yaw ?? 2.35; this.inc = op.inc ?? .16; this.dist = op.dist ?? 13.5; this.mira = [0, 2.6, 0]; this.reloj = 0; this.avisos = []; this.tex = {}; this.dib = []
    const g = this.g = lienzo.getContext('webgl2', { antialias: true, stencil: true, alpha: false, powerPreference: 'low-power' }); if (!g) { this.roto = true; return }
    this.arma(); this.gestos(); lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdido = true }); lienzo.addEventListener('webglcontextrestored', () => { this.perdido = false; this.tex = {}; this.arma(); this.hojas() })
    new IntersectionObserver(e => { this.visto = e[0].isIntersecting; this.gira() }, { rootMargin: '80px' }).observe(lienzo); document.addEventListener('visibilitychange', () => this.gira()); this.hojas()
  }
  arma() {
    const g = this.g, P = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); g.attachShader(p, x) } g.linkProgram(p); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n) } return { p, u, a: n => g.getAttribLocation(p, n) } }
    this.cubo = P(VS_CUBO, FS_CUBO); this.piso = P(VS_PISO, FS_PISO); this.pin = P(VS_DIB, FS_DIB)
    const v = []; for (const [n, a, b] of CARAS) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) v.push(...[0, 1, 2].map(k => (n[k] + a[k] * i + b[k] * j) / 2), ...n)
    const buf = (d, uso) => { const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); if (d) g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), uso || g.STATIC_DRAW); return b }, at = (P, L, pas, div) => { let o = 0; for (const [n, k] of L) { const i = P.a(n); if (i >= 0) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, g.FLOAT, false, pas * 4, o * 4); if (div) g.vertexAttribDivisor(i, 1) } o += k } }
    this.vC = g.createVertexArray(); g.bindVertexArray(this.vC); buf(v); at(this.cubo, [['a', 3], ['n', 3]], 6); this.bI = buf(); at(this.cubo, [['r0', 3], ['r1', 3], ['r2', 3], ['p', 3], ['s', 3], ['c', 3], ['k', 1]], 19, 1)
    this.vP = g.createVertexArray(); g.bindVertexArray(this.vP); buf([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]); at(this.piso, [['a', 2]], 2)
    this.vD = g.createVertexArray(); g.bindVertexArray(this.vD); this.bD = buf(); at(this.pin, [['a', 3], ['u', 2], ['c', 4], ['s', 1]], 10); g.bindVertexArray(null)
  }
  hoja(n) { const g = this.g; let t = this.tex[n]; if (t) return t.ok ? t.t : null; t = this.tex[n] = { ok: false }; const i = new Image; i.onload = () => { if (this.perdido) return; t.t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t.t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); t.ok = true; if (!this.anda) this.pinta() }; i.src = `${BASE}hojas/${n}.webp`; return null }
  hojas() { if (this.roto) return; this.hoja('cinta'); for (const n in CUA) for (let i = 1; i <= CUA[n] / 4; i++) this.hoja(`${this.color}_${n}_${i}`); if (this.aura) for (let f = 1; f < 4; f++) for (let i = 1; i < 5; i++) this.hoja(`${this.color}_llama${f}_${i}`) }
  pon(o) { Object.assign(this, o); this.hojas(); if (!this.anda) this.pinta(); this.gira() }
  async carga(id) { if (this.roto) return; const n = this.pide = (this.pide || 0) + 1, c = await trae(id); if (n != this.pide) return; this.clip = c; this.G = golpes(c); this.t = 0; this.fin = c.dur + (c.ci ? 0 : c.h ? .9 : .5); this.mira = this.centro(0); for (const f of this.avisos) f('clip', c); this.pinta(); this.gira(); return c }
  centro(t) { const c = this.clip; if (!c) return [0, 2.6, 0]; const f = clamp(Math.round(t * c.fps), 0, c.N - 1), p = c.cuerpo(0, f, 0).p; let q = p; if (c.c > 1) { const r = c.cuerpo(1, f, 0).p; if (lar(sub(r, p)) < 14) q = mul(add(p, r), .5) } return [q[0], q[1] * .55 + 1.15, q[2]] }
  cuadro() { return this.clip ? clamp(floor(this.t * this.clip.fps + .001), 0, this.clip.N - 1) : 0 }
  va(t) { this.t = clamp(t, 0, this.fin || 0); this.mira = this.centro(this.t); this.pinta() }
  gira() { if (this.roto || this.corre || !this.anda || !this.visto || document.hidden || !(this.clip || this.op.escena)) return; this.corre = true; let u = performance.now(); const b = n => { if (!this.anda || !this.visto || document.hidden) { this.corre = false; return } const dt = min(.05, (n - u) / 1000); u = n; this.paso(dt); requestAnimationFrame(b) }; requestAnimationFrame(b) }
  paso(dt) { this.reloj += dt * this.vel; const c = this.clip; if (c) { this.t += dt * this.vel; if (this.t >= this.fin) { this.t = c.ci ? this.t % (this.fin || 1) : 0; this.mira = this.centro(this.t); for (const f of this.avisos) f('vuelta', c); } const m = this.centro(this.t), k = 1 - exp(-dt * 7); this.mira = add(this.mira, sub(m, this.mira), k) } if (this.op.gira && !this.toca) this.yaw += dt * this.op.gira; this.pinta(dt) }
  gestos() {
    const c = this.c, P = new Map; let d0 = 0; c.style.touchAction = 'pan-y'
    c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); this.toca = true; d0 = 0 })
    c.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) { const q = [...P.values()], d = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (d0) this.dist = clamp(this.dist * d0 / d, 5, 40); d0 = d } else { this.yaw -= dx * .0085; this.inc = clamp(this.inc + dy * .006, -.12, 1.45); if (this.clip?.cam && this.cine && abs(dx) > 2) { this.cine = false; for (const f of this.avisos) f('libre') } } if (!this.anda) this.pinta() })
    const s = e => { P.delete(e.pointerId); if (!P.size) this.toca = false }; c.addEventListener('pointerup', s); c.addEventListener('pointercancel', s)
    c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.altKey) return; e.preventDefault(); this.dist = clamp(this.dist * (1 + e.deltaY * .002), 5, 40); if (!this.anda) this.pinta() }, { passive: false })
  }
  // ─── dibujos: todo se junta y se pinta de atrás para adelante
  quad(img, r, p, ex, ey, col, a, suma = 1) { if (a <= .004) return; const t = this.hoja(img); if (!t) return; const [W, H] = [1024, 1024], z = dot(sub(p, this.ojo), this.CR.slice(6)); this.dib.push({ t, z, p, ex, ey, r: [r[0] / W, r[1] / H, r[2] / W, r[3] / H], c: col, a, s: suma }) }
  parte(n, i) { i = clamp(floor(i), 0, CUA[n] - 1); const j = i % 4; return [`${this.color}_${n}_${(i >> 2) + 1}`, [(j % 2) * 512, (j >> 1) * 512, 512, 512]] }
  sello(n, i, p, w, d, tr = 0, br = 1, col = BL, giro = 0, alto = 1) {
    const C = this.CR, X = C.slice(0, 3), U = C.slice(3, 6), [img, r] = this.parte(n, i); let ro = giro * PI / 180, c = p
    if (d) { const x = dot(d, X), y = dot(d, U), l = Math.hypot(x, y), a = l > .05 ? atan2(y, x) : 0; ro = -a + ro; const e = add(mul(X, cos(-ro)), U, sin(-ro)); c = add(p, e, (.5 - (ORIG[n] || .5)) * w) }
    const ex = add(mul(X, cos(ro)), U, -sin(ro)), ey = add(mul(X, sin(ro)), U, cos(ro)); this.quad(img, r, c, mul(ex, w / 2), mul(ey, w * alto / 2), mul(col, min(br, 1.5)), 1 - tr, n == 'tinta' || n == 'humo' || n == 'suelo' ? 1 : br > 1.55 ? .45 : .8)
  }
  plano(n, i, o, x, y, w, tr = 0, br = 1, col = BL) { const [img, r] = this.parte(n, i); this.quad(img, r, o, mul(x, -w / 2), mul(y, w / 2), mul(col, min(br, 1.4)), 1 - tr, n == 'suelo' || n == 'humo' ? 1 : .7) }
  cara(n, giro) { let x, y; if (abs(n[1]) > .97) { x = uni(cru([1, 0, 0], n)) } else x = uni(cru(Y, n)); y = cru(n, x); return [add(mul(x, cos(giro)), y, sin(giro)), add(mul(y, cos(giro)), x, -sin(giro))] }
  cinta(a, b, w, col, tr) { const d = sub(b, a), l = lar(d); if (l < .02) return; const m = mul(add(a, b), .5), x = uni(d), y = uni(cru(x, sub(this.ojo, m))); this.quad('cinta', [0, 0, 1024, 1024], m, mul(x, l / 2), mul(y, w), col, 1 - tr, .25) }
  golpe(g, u) {
    if (u < 0 || u > 1.35) return; const K = this.capas, S = n => K[n] !== false, [HI, CE, AZ] = PALETA[this.color], { d, p, z } = g; let fz = g.fz * this.fuerza, o = sub(this.ojo, p); const lejos = lar(o); o = mul(o, 1 / max(.01, lejos)); const fuerte = fz > .7, gran = fz > 1
    fz *= clamp(lejos / 15, .4, 1); const del = add(p, o, min(1.3, lejos * .2)), det = add(p, o, -1.5)
    if (u < .2) { this.lp = add(det, o, 2.6); this.lc = mul(AZ, 1.7 * (1 - u / .2) ** 1.5 * fz) }
    if (S('brillo') && u < .26) this.sello('brillos', 1, det, (9 + 5 * fre(u / .1)) * fz, null, .35 + .65 * ss(.02, .26, u), 1.6)
    if (S('masa')) { const T = .30 + .08 * fz, i = 8 * (u / T) ** .86; if (i < 8) this.sello('masa', i, add(det, d, -.5 * fz), (9.4 + 2.6 * fre(u / .2)) * fz, d, 0, 1.15); if (fuerte) { const v = u - .035, j = 8 * (max(0, v) / (T * .85)) ** .9; if (v > 0 && j < 8) this.sello('masa', j, add(add(p, o, -.7), d, .2), 6.6 * fz, d, .06, 1.25, BL, 24 * (z % 2 < 1 ? 1 : -1), .72) } }
    if (S('tinta') && fuerte && u < .115) this.sello('tinta', u * 35, add(det, o, .5), (8.6 + 12 * u) * fz, d)
    if (S('nucleo')) { const T = .17 + .09 * fz, i = u < .034 ? 0 : 1 + 7 * ((u - .034) / T) ** .92; if (i < 8) this.sello('nucleo', i, del, (4.7 + 1.3 * fre(u / .1)) * fz, d, .04, 1.15); if (u < .13) { const k = 1 - u / .13; this.sello('brillos', 0, add(del, o, .3), (3.4 + 5 * fre(u / .05)) * fz * (.35 + .65 * k), null, .15 + .5 * (1 - k), 1.5, BL, 8 + z * 13 % 24) } }
    if (S('aire')) { const ola = (a, T, av, eje, gi, w, tr) => { if (a > 0 && a < T) { const n = uni(add(d, o, eje)), [x, y] = this.cara(n, gi); this.plano('onda', 8 * (a / T) ** .8, add(p, d, (av[0] + av[1] * fre(a / T)) * fz), x, y, (w[0] + w[1] * fre(a / T)) * fz, tr, 1.35) } }; ola(u - .015, .33, [.3, 3.4], .75, z * 1.7, [5.5, 7.5], 0); if (fuerte) ola(u - .08, .3, [1.6, 6.5], .45, z * 1.7 + 2.4, [3.4, 5], .08); if (gran) ola(u - .15, .3, [3.4, 9], .35, z + 4.1, [2.4, 3.6], .15) }
    if (S('rayo')) { const a = u - .03, T = .16 + .13 * fz; if (fz > .5 && a > 0 && a < T) { const k = floor(a * 30); if (h(k, z) > .22) this.sello('rayo', (k + floor(z)) % 4, add(p, o, 1.1), (6 + 3 * h(k, z + 1)) * fz * (1 - .3 * a / T), null, .1 + .5 * (a / T) ** 2, 1.9, BL, h(k, z + 2) * 360); if (gran && h(k, z + 3) > .3) this.sello('rayo', (k + 2) % 4, add(add(p, o, -1.1), d, 1.5), 9 * fz, null, .3 + .5 * a / T, 1.6, BL, h(k, z + 4) * 360) } }
    if (S('chispas')) { const n = floor(7 + 6 * fz); for (let k = 1; k <= n; k++) { const T = .22 + .28 * h(k, z + 5), a = u - .012 * (k % 3); if (a <= 0 || a >= T) continue; const reb = k % 4 == 0, di = uni(add(mul(uni([h(k, z + 6) - .5, h(k, z + 7) - .36, h(k, z + 8) - .5]), reb ? 1 : .62), d, reb ? -.35 : 1)), v = (17 + 30 * h(k, z + 9)) * sqrt(fz), en = s => add(add(p, di, .7 * fz + v * s * (1 - .85 * s)), Y, -20 * s * s); this.cinta(en(max(0, a - .075 * (1 - .4 * a / T))), en(a), .2 * (1 - a / T) ** .7 * sqrt(fz) * clamp(lejos / 12, .35, 1), k % 3 == 0 ? AZ : k % 3 == 1 ? HI : CE, .02 + .5 * (a / T) ** 3) } }
    if (S('restos')) for (let k = 1; k <= floor(3 + 4 * fz); k++) { const T = .42 + .5 * h(k, z + 11), a = u - .05 - .05 * h(k, z + 12); if (a <= 0 || a >= T) continue; const di = uni(add(uni([h(k, z + 13) - .5, h(k, z + 14) - .2, h(k, z + 15) - .5]), d, .8)), x = add(add(p, di, (1 + 5.5 * fre(a / .5)) * fz), Y, -3.2 * a * a), w = (.55 + .75 * h(k, z + 16)) * (1 - a / T) * (.55 + .45 * sin(a * 46 + k * 2)); if (w > .05) this.sello('brillos', 0, x, w * 1.7, null, 0, 2.2, k % 2 ? BL : CE, k * 23) }
    if (S('humo')) { const a = u - .07, T = .42 + .2 * fz; if (fuerte && a > 0 && a < T) this.sello('humo', 8 * (a / T) ** .85, add(add(add(p, d, (1.2 + 3.2 * fre(a / T)) * fz), o, -2), Y, .8 * a), (5 + 3.4 * fre(a / T)) * fz, null, .12, 1, BL, z * 47) }
    if (S('piso') && fuerte && p[1] < 7) {
      const k = clamp(1 - p[1] / 9, .3, 1) * fz, b = [p[0] + d[0] * .8 * fz, 0, p[2] + d[2] * .8 * fz], a = u - .02; if (a > 0) {
        if (a < 1.3 && gran) { const [x, y] = this.cara(Y, z); this.plano('suelo', a < .06 ? 0 : a < .16 ? 1 : a < .42 ? 2 : 3, add(b, Y, .09), x, y, 11.5 * k * (.86 + .14 * fre(a / .08)), ss(.8, 1.3, a), a < .42 ? 1.4 : 1) }
        if (a < .4) { const [x, y] = this.cara(Y, z * 2.1); this.plano('onda', 8 * (a / .4) ** .8, add(b, Y, .16), x, y, (6 + 14 * fre(a / .4)) * k, .04, 1.3) }
        const T = .55 + .2 * fz; if (a < T) { const e = fre(a / T), [x, y] = this.cara(Y, z); this.plano('humo', 8 * (a / T) ** .85, add(b, Y, .5 + .5 * e), x, y, (9 + 9 * e) * k, .15); this.sello('humo', 8 * (a / T) ** .85, add(add(b, Y, .9 + e), o, -.5), (8 + 7 * e) * k, null, .18, 1, BL, 0, .36) }
        if (gran) for (let q = 1; q < 10; q++) { const an = q * .7 + z, v = 6 + 9 * h(q, z + 17), y = (13 + 9 * h(q, z + 18)) * a - 44 * a * a; if (y > -.5 && a < .9) { const f = (.35 + .6 * h(q, z + 19)) * min(1, a * 9), e = a * 9 + q, r = a * 5; this.cubos.push([cos(e), sin(e), 0, -sin(e) * cos(r), cos(e) * cos(r), sin(r), sin(e) * sin(r), -cos(e) * sin(r), cos(r), b[0] + (cos(an) * v + d[0] * 5) * a, max(.1, y), b[2] + (sin(an) * v + d[2] * 5) * a, .8 * f, .6 * f, .7 * f, .24, .3, .44, 0]) } }
      } }
  }
  tajo(A, u) { if (!A || u < 0 || u > .42 || this.capas.tajo === false) return; const w = A.r / .40 * 1.06, i = 8 * (u / .30) ** .92, v = u - .035, j = 8 * (max(0, v) / .32) ** .92; if (v > 0 && j < 8) this.plano('tajo', j, add(add(A.o, A.z, .22), A.y, .06 * w * .84), A.x, A.y, w * .84, .25, 1.1, PALETA[this.color][3]); if (i < 8) this.plano('tajo', i, add(A.o, A.y, .06 * w), A.x, A.y, w, 0, 1.45) }
  pintaAura(p, t, k) {
    const e = AURA[this.color], C = this.CR; let o = [this.ojo[0] - p[0], 0, this.ojo[2] - p[2]]; o = lar(o) > .1 ? uni(o) : [0, 0, 1]; const desde = C[7] > .8
    for (let i = 1; i <= e.n; i++) {
      const a = (i + .45 * (h(i, 1) - .5)) / e.n * 2 * PI, d = [cos(a), 0, sin(a)], f = -dot(d, o); let alto = desde ? .5 : f > 0 ? .87 + .13 * f : .87 + .7 * f; alto = max(alto, .15); if (f < -.35 && !desde) alto = min(alto, .2)
      const x = t / ((.62 + .5 * h(i, 2)) / e.ritmo) + h(i, 3), u = x - floor(x), j = i + floor(x) * 17 % 997, cu = floor(u * 8), fam = 1 + floor(h(j, 4) * 3) % 3, r = e.radio * (.9 + .25 * h(j, 5)), w = e.ancho * (.8 + .45 * h(j, 6)) * (.75 + .25 * k) * (f < -.35 ? .8 : 1), l = e.alto * alto * (.82 + .36 * h(j, 7)) * (.3 + .7 * k)
      const y = uni([d[0] * .1 + sin(t * 1.7 + i) * .05, 1, d[2] * .1 + cos(t * 1.3 + i) * .05]), c = add(add(add(p, d, r), Y, -.25), y, l / 2), x1 = uni(cru(y, sub(this.ojo, c))), op = e.op * k * clamp(sin(PI * clamp(u * 1.04, 0, 1)) * 2.2, 0, 1) * (f < -.35 ? .7 : 1)
      this.quad(`${this.color}_llama${fam}_${(cu >> 1) + 1}`, [(cu % 2) * 512, 0, 512, 1024], c, mul(x1, (h(j, 8) < .5 ? 1 : -1) * w / 2), mul(y, l / 2), [1.1, 1.1, 1.1], op, .8)
    }
    for (let i = 1; i < 10; i++) { const x = t / (.7 + .8 * h(i, 11)) + h(i, 12), u = x - floor(x), j = i + floor(x) * 31 % 997, a = h(j, 13) * 2 * PI + u, r = e.radio * (.8 + .7 * h(j, 14)), q = add(p, [cos(a) * r, e.alto * (.1 + .85 * (1 - (1 - u) ** 2)) * (.6 + .5 * h(j, 15)), sin(a) * r]), s = [-sin(a) * .1, .32 * (1 - u) + .06, cos(a) * .1]; this.cinta(sub(q, s), add(q, s), .1 * (1 - u) * (.6 + .4 * sin(t * 30 + i * 4)), e.chispa, 1 - k * (1 - u)) }
    if (!(lar(this.lc) > .3)) { this.lp = add(add(p, o, -1.6), Y, 1.2); this.lc = mul(e.luz, 1.1 * k * (.9 + .1 * sin(t * 9))) }
  }
  pinta() {
    const g = this.g, c = this.clip; if (this.roto || this.perdido) return; const dp = min(devicePixelRatio || 1, 2), W = floor(this.c.clientWidth * dp), H = floor(this.c.clientHeight * dp); if (!W || !H) return; if (this.c.width != W || this.c.height != H) { this.c.width = W; this.c.height = H }
    const asp = W / H, t = this.t; let ojo, R, fov = .86, f0 = 0, f1 = 0, k = 0
    if (c) { const x = clamp(t * c.fps, 0, c.N - 1); f0 = floor(x + 1e-4); f1 = min(f0 + 1, c.N - 1); k = clamp(x - f0, 0, 1); if (c.k?.includes(f1)) { f1 = f0; k = 0 } }
    if (c?.cam && this.cine) { const a = c.camara(f0), b = c.camara(f1); ojo = add(a.p, sub(b.p, a.p), k); R = mat(mezcla(a.q, b.q, k)); fov = a.fov + (b.fov - a.fov) * k; if (asp < 1.6) fov = 2 * Math.atan(Math.tan(fov / 2) * min(1.5, 1.6 / asp)) }
    else { const d = this.dist * (asp < .8 ? this.op.alto ?? 1.35 : asp < 1.25 ? 1.12 : 1), y = this.yaw, i = this.inc; ojo = add(this.mira, [sin(y) * cos(i) * d, sin(i) * d, cos(y) * cos(i) * d]); ojo[1] = max(.35, ojo[1]); R = mirar(ojo, this.mira) }
    this.ojo = ojo; this.CR = R; this.lp = [0, -50, 0]; this.lc = [0, 0, 0]; this.dib.length = 0; this.cubos = []; let pie = [0, 0, 0]
    if (c) for (let b = 0; b < c.c; b++) for (let i = 0; i < 6; i++) {
      const u = c.cuerpo(b, f0, i), v = c.cuerpo(b, f1, i), q = mat(mezcla(u.q, v.q, k)), p = add(u.p, sub(v.p, u.p), k), l = u.l + (v.l - u.l) * k, T = TINTES[b], e = 1 / sqrt(max(.5, l)); if (!b && !i) pie = [p[0], 0, p[2]]
      this.cubos.push([...q, ...p, ...(i == 0 ? [2, 2, 1] : i == 1 ? [1.22, 1.22, 1.22] : [.98 * e, 2 * l, .98 * e]), ...(i == 0 ? T[1] : i > 3 ? T[2] : T[0]), i == 1 ? 1 : 0])
    }
    if (c?.palo) { const u = c.palo(f0), v = c.palo(f1), q = mat(mezcla(u.q, v.q, k)), p = add(u.p, sub(v.p, u.p), k), X = q.slice(0, 3), U = q.slice(3, 6), Z = q.slice(6), pon = (a, s) => this.cubos.push([...q, ...add(add(add(p, X, a[0]), U, a[1]), Z, a[2]), ...s, 1, .23, .2, 2]); for (const [a, s] of PALO) pon(a, s) }
    if (this.op.escena) this.op.escena(this); if (c && this.efecto && this.G) for (const q of this.G) { const u = t - q.t; if (q.arco) this.tajo(q.arco, u + .07); if (u >= 0) this.golpe(q, u) }
    if (this.aura > .02) this.pintaAura(pie, this.reloj, this.aura)
    const M = mvp(ojo, R, fov, asp, ...(this.op.corre?.(asp) || [])), L = uni([.62, .84, -.42]), U = (P, o) => { g.useProgram(P.p); for (const n in o) { const v = o[n], u = P.u[n]; if (!u) continue; v.length == 16 ? g.uniformMatrix4fv(u, false, v) : v.length == 3 ? g.uniform3fv(u, v) : g.uniform1f(u, v) } }
    g.viewport(0, 0, W, H); g.clearColor(.055, .073, .12, 1); g.clearStencil(0); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.disable(g.CULL_FACE); g.enable(g.DEPTH_TEST)
    g.depthMask(false); U(this.piso, { M, c: [this.mira[0], 0, this.mira[2]], lp: this.lp, lc: this.lc }); g.bindVertexArray(this.vP); g.drawArrays(g.TRIANGLES, 0, 6)
    const n = this.cubos.length; if (n) { g.bindVertexArray(this.vC); g.bindBuffer(g.ARRAY_BUFFER, this.bI); g.bufferData(g.ARRAY_BUFFER, new Float32Array(this.cubos.flat()), g.DYNAMIC_DRAW); const D = m => { U(this.cubo, { M, L, ojo: m == 2 ? this.mira : ojo, lp: this.lp, lc: this.lc, modo: m }); g.drawArraysInstanced(g.TRIANGLES, 0, 36, n) }; g.enable(g.STENCIL_TEST); g.stencilFunc(g.EQUAL, 0, 255); g.stencilOp(g.KEEP, g.KEEP, g.INCR); D(2); g.disable(g.STENCIL_TEST); g.depthMask(true); g.enable(g.CULL_FACE); g.cullFace(g.FRONT); D(1); g.cullFace(g.BACK); D(0); g.disable(g.CULL_FACE) }
    if (this.dib.length) {
      this.dib.sort((a, b) => a.z - b.z); const v = [], T = []; for (const d of this.dib) { const q = [[-1, 1, 0, 0], [-1, -1, 0, 1], [1, -1, 1, 1], [-1, 1, 0, 0], [1, -1, 1, 1], [1, 1, 1, 0]]; for (const [x, y, a, b] of q) v.push(d.p[0] + d.ex[0] * x + d.ey[0] * y, d.p[1] + d.ex[1] * x + d.ey[1] * y, d.p[2] + d.ex[2] * x + d.ey[2] * y, d.r[0] + d.r[2] * a, d.r[1] + d.r[3] * b, ...d.c, d.a, d.s); const u = T[T.length - 1]; u && u[0] == d.t ? u[1] += 6 : T.push([d.t, 6]) }
      g.bindVertexArray(this.vD); g.bindBuffer(g.ARRAY_BUFFER, this.bD); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.DYNAMIC_DRAW); U(this.pin, { M }); g.depthMask(false); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); let o = 0; for (const [t, k] of T) { g.bindTexture(g.TEXTURE_2D, t); g.drawArrays(g.TRIANGLES, o, k); o += k } g.depthMask(true)
    }
    g.bindVertexArray(null); for (const f of this.avisos) f('cuadro')
  }
}
const PALO = [[[0, -.45, 0], [.2, 5.9, .2]], [[0, 2.5, 0], [1.44, .2, .2]], [[0, 3.16, 0], [.17, 1.32, .17]], [[-.62, 2.97, 0], [.17, .95, .17]], [[.62, 2.97, 0], [.17, .95, .17]]] // asta, travesaño y tres puntas
