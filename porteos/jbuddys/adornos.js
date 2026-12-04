// Adornos extra de JBuddys: todos armados con geometría de three.js (nada de modelos bajados), medidos con la cabeza de cada JBuddy.
// build(p, g, an): p = { h: alto de cabeza, w: ancho del cráneo, wc: ancho de la cara, zf: frente de la cara, H: alto total, zb: fondo, R: radio del cuerpo }
// Origen: tope de la cabeza (cab/cara/cuello), centro de la espalda (esp) o centro del cuerpo (aura). +z = hacia adelante.
// an: lista de animaciones { obj, f(t, obj) } (o { obj, base, lado } = aleteo de alas).
export function crearAdornos(K) {
  const { THREE: V, T, lienzo } = K;
  const PI = Math.PI;
  const M = (geo, c, x = 0, y = 0, z = 0) => { const m = new V.Mesh(geo, typeof c === 'string' ? T(c) : c); m.position.set(x, y, z); return m; };
  const esf = (r, c, x, y, z, s) => { const m = M(new V.SphereGeometry(r, 16, 12), c, x, y, z); if (s) m.scale.set(s[0], s[1], s[2]); return m; };
  const caja = (w, h, d, c, x, y, z) => M(new V.BoxGeometry(w, h, d), c, x, y, z);
  const cil = (r1, r2, h, c, x, y, z, seg = 20) => M(new V.CylinderGeometry(r1, r2, h, seg), c, x, y, z);
  const cono = (r, h, c, x, y, z, seg = 16) => M(new V.ConeGeometry(r, h, seg), c, x, y, z);
  const aro = (r, t, c, x, y, z, rx = PI / 2, arc = PI * 2) => { const m = M(new V.TorusGeometry(r, t, 8, 32, arc), c, x, y, z); m.rotation.x = rx; return m; };
  const rot = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
  const brilla = (c, op = 1) => new V.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
  const metal = (c, r = 0.3) => T(c, { metalness: 0.85, roughness: r });
  const vidrio = (c, op = 0.45) => new V.MeshStandardMaterial({ color: c, transparent: true, opacity: op, roughness: 0.1, metalness: 0.2, side: V.DoubleSide, depthWrite: false });
  const doble = (c) => T(c, { side: V.DoubleSide });
  const casquete = (r, c, ang = 1.1, y = 0) => { const m = M(new V.SphereGeometry(r, 24, 12, 0, PI * 2, 0, ang), c, 0, y, 0); return m; };
  const plano = (w, h, c) => M(new V.PlaneGeometry(w, h), typeof c === 'string' ? doble(c) : c);
  const extruir = (sh, prof, c) => { const g = new V.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: true, bevelSize: prof * 0.35, bevelThickness: prof * 0.35, bevelSegments: 2, curveSegments: 10 }); g.center(); return M(g, c); };
  const corazon = (s) => { const h = new V.Shape(); h.moveTo(0, s * 0.35); h.bezierCurveTo(0, s * 0.6, -s * 0.5, s * 0.78, -s * 0.78, s * 0.35); h.bezierCurveTo(-s, -s * 0.05, -s * 0.4, -s * 0.45, 0, -s * 0.8); h.bezierCurveTo(s * 0.4, -s * 0.45, s, -s * 0.05, s * 0.78, s * 0.35); h.bezierCurveTo(s * 0.5, s * 0.78, 0, s * 0.6, 0, s * 0.35); return h; };
  const estrella = (s, n = 5, k = 0.45) => { const h = new V.Shape(); for (let i = 0; i <= n * 2; i++) { const a = PI / 2 + (i / (n * 2)) * PI * 2, r = i % 2 ? s * k : s; i ? h.lineTo(Math.cos(a) * r, Math.sin(a) * r) : h.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return h; };
  const poli = (pts) => { const h = new V.Shape(); pts.forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y))); return h; };
  const letrero = (txt, color, alto, ancho = 1, borde = '#ffffff') => {
    const tex = lienzo(256 * ancho, 256, (c, w, h) => { c.font = `900 ${ancho > 1 ? 150 : 200}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 26; c.strokeStyle = borde; c.strokeText(txt, w / 2, h / 2 + 10); c.fillStyle = color; c.fillText(txt, w / 2, h / 2 + 10); });
    const sp = new V.Sprite(new V.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(alto * ancho, alto, 1); return sp;
  };
  const arrugar = (geo, amt) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const hsh = Math.sin(Math.round(x * 1e3) * 12.9898 + Math.round(y * 1e3) * 78.233 + Math.round(z * 1e3) * 37.719) * 43758.5453; const r = (hsh - Math.floor(hsh)) - 0.5; p.setXYZ(i, x * (1 + r * amt), y + r * amt * 0.3, z * (1 + r * amt)); } geo.computeVertexNormals(); return geo; };
  // animaciones
  const flota = (an, o, amp, vel = 2, fase = 0) => { const y0 = o.position.y; an.push({ obj: o, f: (t, ob) => { ob.position.y = y0 + Math.sin(t * vel + fase) * amp; } }); };
  const gira = (an, o, vel, eje = 'y') => an.push({ obj: o, f: (t, ob) => { ob.rotation[eje] = t * vel; } });
  const vaiven = (an, o, amp, vel = 2.5, eje = 'z') => { const r0 = o.rotation[eje]; an.push({ obj: o, f: (t, ob) => { ob.rotation[eje] = r0 + Math.sin(t * vel) * amp; } }); };
  const late = (an, o, amp = 0.12, vel = 6) => an.push({ obj: o, f: (t, ob) => { ob.scale.setScalar(1 + Math.sin(t * vel) * amp); } });
  const cae = (an, o, alto, vel, fase = 0) => { const y0 = o.position.y; an.push({ obj: o, f: (t, ob) => { ob.position.y = y0 - ((t * vel + fase) % 1) * alto; } }); };
  const sube = (an, o, alto, vel, fase = 0) => { const y0 = o.position.y; an.push({ obj: o, f: (t, ob) => { const k = (t * vel + fase) % 1; ob.position.y = y0 + k * alto; ob.scale.setScalar(Math.sin(k * PI) * 0.9 + 0.1); } }); };
  const aleteo = (an, w, lado) => an.push({ obj: w, base: w.rotation.y, lado });
  const anillo = (g, n, r, y, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; const o = fn(i, a); o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(o); } };
  const orbita = (g, an, vel, y = 0) => { const o = new V.Group(); o.position.y = y; g.add(o); gira(an, o, vel); return o; };
  // la cabeza CON pelo medida como elipsoide (p.e: radios rx/ry/rz y centro cy/cz desde el tope): gorros, vinchas y correas la abrazan sin hundirse
  const E = (p) => p.e || { rx: p.w * 0.55, ry: p.h * 0.5, rz: p.w * 0.55, cy: -p.h * 0.5, cz: 0 };
  const enY = (p, y, inf = 1.04) => { const e = E(p), t = Math.min(0.97, Math.abs((y - e.cy) / e.ry)), f = Math.sqrt(1 - t * t); return [e.rx * f * inf, e.rz * f * inf]; };
  const gorro = (p, c, ang = 1.15, inf = 1.04) => { const e = E(p), m = M(new V.SphereGeometry(1, 32, 16, 0, PI * 2, 0, ang), c, 0, e.cy, e.cz); m.scale.set(e.rx * inf, e.ry * inf, e.rz * inf); return m; };
  const bordeGorro = (p, ang, inf = 1.04) => { const e = E(p); return { y: e.cy + Math.cos(ang) * e.ry * inf, rx: Math.sin(ang) * e.rx * inf, rz: Math.sin(ang) * e.rz * inf, cz: e.cz }; }; // el borde de abajo de gorro()
  const cinta = (p, c, y, gr = 0.035, tilt = 0) => { const [rx, rz] = enY(p, y), m = aro(rx, p.h * gr, c, 0, y, E(p).cz, PI / 2 - tilt); m.scale.y = rz / rx; return m; };
  const banda = (p, c, y = -p.h * 0.42, gr = 0.035) => cinta(p, c, y, gr, 0.12);
  const diadema = (p, c) => { const e = E(p), m = aro(e.rx * 1.05, p.h * 0.03, c, 0, e.cy, e.cz - e.rz * 0.08, -0.12, PI); m.scale.y = e.ry / e.rx; return m; }; // vincha por arriba, de oreja a oreja

  const A = {};
  const def = (id, n, slot, precio, build, extra) => { A[id] = { n, slot, precio, build, ...(extra || {}) }; };
  const P = (n) => ({ plata: n }), O = (n) => ({ oro: n }), R = (n) => ({ rayos: n });
  const MEME = { meme: true };

  /* =============================== CABEZA =============================== */
  def('papel_aluminio', 'Gorro de papel aluminio', 'cab', P(90), (p, g) => {
    const geo = arrugar(new V.ConeGeometry(p.w * 0.44, p.h * 0.72, 11, 4), 0.22);
    const c = M(geo, T('#cfd5dd', { metalness: 0.9, roughness: 0.28, flatShading: true }), 0, p.h * 0.26, 0); c.rotation.z = 0.08; g.add(c);
  }, MEME);
  def('pan_cabeza', 'Pan en la cabeza', 'cab', P(70), (p, g) => {
    const b = new V.Group(); b.position.y = p.h * 0.08; b.rotation.z = -0.12; g.add(b);
    b.add(caja(p.w * 0.62, p.h * 0.18, p.w * 0.42, '#f2d29b', 0, 0, 0));
    b.add(esf(p.w * 0.34, '#c98a3f', 0, p.h * 0.08, 0, [1, 0.42, 0.66]));
  }, MEME);
  def('cono_transito', 'Cono de tránsito', 'cab', P(80), (p, g) => {
    g.add(caja(p.w * 0.66, p.h * 0.05, p.w * 0.66, '#ff6a1a', 0, p.h * 0.0, 0));
    g.add(cono(p.w * 0.27, p.h * 0.8, '#ff6a1a', 0, p.h * 0.42, 0, 20));
    [0.3, 0.52].forEach((k) => g.add(cil(p.w * 0.27 * (1 - k) + 0.004, p.w * 0.27 * (1 - k + 0.1) + 0.004, p.h * 0.08, '#ffffff', 0, p.h * (0.04 + k * 0.8), 0)));
  }, MEME);
  def('orejas_ogro', 'Orejas de ogro', 'cab', P(110), (p, g) => {
    for (const sx of [-1, 1]) {
      const o = new V.Group(); o.position.set(sx * enY(p, -p.h * 0.36, 0.97)[0], -p.h * 0.36, E(p).cz); o.rotation.z = -sx * 1.25; g.add(o);
      o.add(cil(p.w * 0.04, p.w * 0.075, p.h * 0.22, '#93c23f', 0, p.h * 0.11, 0)); o.add(aro(p.w * 0.075, p.w * 0.02, '#7fae2f', 0, p.h * 0.22, 0));
    }
  }, MEME);
  def('casco_vikingo', 'Casco vikingo', 'cab', O(15), (p, g) => {
    g.add(gorro(p, metal('#9aa3ad', 0.35), 1.2)); g.add(banda(p, metal('#c79b3b', 0.4), -p.h * 0.32, 0.05));
    for (const sx of [-1, 1]) { const c = cono(p.w * 0.1, p.h * 0.45, '#f3e6c8', sx * p.w * 0.55, p.h * 0.02, 0); c.rotation.z = -sx * 0.85; g.add(c); }
  });
  def('gorro_chef', 'Gorro de chef', 'cab', P(100), (p, g) => {
    g.add(cil(p.w * 0.37, p.w * 0.39, p.h * 0.3, '#ffffff', 0, p.h * 0.08, 0)); g.add(esf(p.w * 0.47, '#ffffff', 0, p.h * 0.36, 0, [1, 0.5, 1]));
  });
  def('gorro_navidad', 'Gorro de Papá Noel', 'cab', P(120), (p, g) => {
    g.add(aro(p.w * 0.46, p.h * 0.08, '#ffffff', 0, -p.h * 0.08, 0));
    const c = new V.Group(); c.position.y = -p.h * 0.06; c.rotation.z = -0.45; g.add(c);
    c.add(cono(p.w * 0.44, p.h * 0.8, '#e23b3b', 0, p.h * 0.4, 0, 22)); c.add(esf(p.w * 0.1, '#ffffff', 0, p.h * 0.82, 0));
  });
  def('cornamenta', 'Cuernos de reno', 'cab', P(110), (p, g) => {
    g.add(diadema(p, '#7a4a2a'));
    for (const sx of [-1, 1]) {
      const r = new V.Group(); r.position.set(sx * p.w * 0.28, -p.h * 0.02, 0); r.rotation.z = -sx * 0.35; g.add(r);
      r.add(cil(p.w * 0.03, p.w * 0.04, p.h * 0.5, '#8a5a32', 0, p.h * 0.25, 0));
      [[0.18, 0.8], [0.32, -0.9], [0.42, 0.7]].forEach(([y, a]) => { const b = cil(p.w * 0.022, p.w * 0.03, p.h * 0.2, '#8a5a32', 0, p.h * y, 0); b.rotation.z = a; b.position.x = Math.sin(-a) * p.h * 0.08; r.add(b); });
    }
  });
  def('cuerno_unicornio', 'Cuerno de unicornio', 'cab', R(25), (p, g) => {
    const c = new V.Group(); c.position.set(0, -p.h * 0.08, p.wc * 0.2); c.rotation.x = 0.45; g.add(c);
    c.add(cono(p.w * 0.1, p.h * 0.55, T('#fff2a8', { metalness: 0.3, roughness: 0.3 }), 0, p.h * 0.27, 0, 20));
    [0.1, 0.22, 0.34].forEach((y, i) => c.add(aro(p.w * (0.085 - i * 0.022), p.w * 0.012, '#ffb3d9', 0, p.h * y, 0)));
  });
  def('antenitas', 'Antenitas', 'cab', P(70), (p, g, an) => {
    g.add(diadema(p, '#3b3350'));
    for (const sx of [-1, 1]) { const a = new V.Group(); a.position.set(sx * p.w * 0.22, -p.h * 0.04, 0); a.rotation.z = -sx * 0.25; g.add(a); a.add(cil(p.w * 0.015, p.w * 0.015, p.h * 0.36, '#3b3350', 0, p.h * 0.18, 0)); a.add(esf(p.w * 0.08, sx < 0 ? '#ff7fb7' : '#7fe29a', 0, p.h * 0.38, 0)); vaiven(an, a, 0.18, 4 + sx); }
  });
  def('sombrero_vaquero', 'Sombrero de vaquero', 'cab', P(140), (p, g) => {
    const br = cil(p.w * 0.9, p.w * 0.9, p.h * 0.03, '#a0652f', 0, -p.h * 0.02, 0, 32); br.scale.z = 0.8; g.add(br);
    for (const sx of [-1, 1]) { const ala = cil(p.w * 0.25, p.w * 0.25, p.h * 0.03, '#a0652f', sx * p.w * 0.78, p.h * 0.07, 0, 18); ala.rotation.z = sx * 0.6; ala.scale.z = 2.4; g.add(ala); }
    g.add(cil(p.w * 0.38, p.w * 0.44, p.h * 0.38, '#a0652f', 0, p.h * 0.17, 0)); g.add(cil(p.w * 0.445, p.w * 0.445, p.h * 0.07, '#4a2a14', 0, p.h * 0.03, 0));
  }, MEME);
  def('sombrero_mariachi', 'Sombrero de mariachi', 'cab', P(150), (p, g) => {
    g.add(cil(p.w * 1.15, p.w * 1.15, p.h * 0.03, '#e8c46a', 0, -p.h * 0.02, 0, 36)); g.add(aro(p.w * 1.13, p.h * 0.05, '#c53b3b', 0, p.h * 0.02, 0));
    g.add(cil(p.w * 0.24, p.w * 0.4, p.h * 0.52, '#e8c46a', 0, p.h * 0.25, 0)); g.add(cil(p.w * 0.36, p.w * 0.4, p.h * 0.1, '#2f8f4f', 0, p.h * 0.07, 0));
  });
  def('gorra_reves', 'Gorra al revés', 'cab', P(90), (p, g) => {
    g.add(gorro(p, '#e5484d', 1.1));
    const v = M(new V.CylinderGeometry(p.w * 0.36, p.w * 0.36, p.h * 0.035, 20, 1, false, PI / 2, PI), '#b02a2f', 0, 0, -p.w * 0.42); v.rotation.x = -0.1; g.add(v);
    g.add(esf(p.w * 0.05, '#ffffff', 0, p.h * 0.07, 0));
  });
  def('tricornio', 'Sombrero pirata', 'cab', O(12), (p, g) => {
    g.add(gorro(p, '#222028', 1.3));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + PI / 2; const w = caja(p.w * 0.78, p.h * 0.28, p.h * 0.04, '#222028', Math.cos(a) * p.w * 0.42, p.h * 0.02, Math.sin(a) * p.w * 0.42); w.rotation.y = -a + PI / 2; w.rotation.x = -0.25; g.add(w); }
    g.add(esf(p.w * 0.09, '#ffffff', 0, p.h * 0.05, p.w * 0.6));
  });
  def('casco_obra', 'Casco de obra', 'cab', P(100), (p, g) => {
    g.add(gorro(p, T('#ffcc1f', { roughness: 0.35 }), 1.25, 1.07)); g.add(cil(p.w * 0.66, p.w * 0.66, p.h * 0.03, '#ffcc1f', 0, -p.h * 0.3, 0.02, 28));
    g.add(caja(p.w * 0.08, p.h * 0.12, p.w * 0.9, '#f2b600', 0, p.h * 0.06, 0));
  });
  def('helice', 'Gorrito con hélice', 'cab', P(120), (p, g, an) => {
    const c = gorro(p, '#4ea8ff', 1.1); g.add(c); g.add(banda(p, '#ffd23f', -p.h * 0.33, 0.04));
    g.add(cil(p.w * 0.02, p.w * 0.02, p.h * 0.14, '#888888', 0, p.h * 0.1, 0));
    const h = new V.Group(); h.position.y = p.h * 0.18; g.add(h); h.add(caja(p.w * 0.7, p.h * 0.01, p.w * 0.1, '#ff5a5a')); h.add(rot(caja(p.w * 0.7, p.h * 0.01, p.w * 0.1, '#5ed17a'), 0, PI / 2, 0)); gira(an, h, 9);
  }, MEME);
  def('gorro_mago', 'Gorro de mago', 'cab', O(15), (p, g) => {
    g.add(cil(p.w * 0.75, p.w * 0.75, p.h * 0.03, '#3b2f9e', 0, -p.h * 0.02, 0, 32)); g.add(cono(p.w * 0.42, p.h * 1.05, '#3b2f9e', 0, p.h * 0.5, 0, 24));
    [[0.2, 0.2, 0.3], [-0.15, 0.5, 0.25], [0.1, 0.75, 0.18]].forEach(([x, y, z]) => g.add(esf(p.w * 0.045, brilla('#ffe27a'), p.w * x, p.h * y, p.w * z)));
  });
  def('sombrero_bruja', 'Sombrero de bruja', 'cab', P(140), (p, g) => {
    g.add(cil(p.w * 0.85, p.w * 0.85, p.h * 0.03, '#221a2e', 0, -p.h * 0.02, 0, 32)); g.add(cono(p.w * 0.42, p.h * 0.7, '#221a2e', 0, p.h * 0.34, 0));
    const pu = cono(p.w * 0.16, p.h * 0.4, '#221a2e', p.w * 0.12, p.h * 0.8, 0); pu.rotation.z = -0.9; g.add(pu); g.add(cil(p.w * 0.43, p.w * 0.45, p.h * 0.08, '#8f4dff', 0, p.h * 0.03, 0));
  });
  def('cresta_punk', 'Cresta punk', 'cab', P(100), (p, g) => { for (let i = 0; i < 7; i++) { const k = i / 6 - 0.5; const c = cono(p.w * 0.07, p.h * (0.42 - Math.abs(k) * 0.3), i % 2 ? '#ff3d8f' : '#7fe29a', 0, p.h * 0.1, k * p.w * 0.85); c.rotation.x = k * 0.6; g.add(c); } });
  def('peluca_payaso', 'Peluca de payaso', 'cab', P(110), (p, g) => {
    const col = ['#ff5a5a', '#ff9a3d', '#ffd23f', '#5ed17a', '#4ea8ff', '#8f76e0'];
    for (let i = 0; i < 22; i++) { const a = i * 2.4, k = (i % 5) / 5; const r = p.w * (0.42 + k * 0.1); g.add(esf(p.w * 0.19, col[i % 6], Math.cos(a) * r * (0.5 + k * 0.6), p.h * (0.05 - k * 0.38), Math.sin(a) * r * (0.5 + k * 0.6))); }
  }, MEME);
  def('nube_lluvia', 'Nube con lluvia', 'cab', P(130), (p, g, an) => {
    const n = new V.Group(); n.position.y = p.h * 0.5; g.add(n);
    [[0, 0, 0.26], [-0.25, -0.04, 0.2], [0.25, -0.03, 0.21], [0.1, 0.12, 0.2]].forEach(([x, y, r]) => n.add(esf(p.w * r, '#9aa6b8', p.w * x, p.w * y, 0)));
    for (let i = 0; i < 6; i++) { const d = cil(p.w * 0.012, p.w * 0.012, p.h * 0.1, brilla('#5bbdf5'), p.w * (i / 5 - 0.5) * 0.6, -p.w * 0.15, p.w * ((i % 2) - 0.5) * 0.2); n.add(d); cae(an, d, p.h * 0.45, 1.6, i * 0.37); }
    flota(an, n, p.h * 0.03, 1.5);
  }, MEME);
  def('manzana', 'Manzana en la cabeza', 'cab', P(60), (p, g) => {
    g.add(esf(p.w * 0.2, T('#e5323b', { roughness: 0.3 }), 0, p.h * 0.12, 0, [1, 0.9, 1])); g.add(cil(p.w * 0.012, p.w * 0.015, p.h * 0.1, '#5a3a1a', 0, p.h * 0.3, 0));
    g.add(rot(esf(p.w * 0.06, '#5ed17a', p.w * 0.06, p.h * 0.32, 0, [1.6, 0.4, 1]), 0, 0, 0.5));
  });
  def('patito', 'Patito de goma', 'cab', P(90), (p, g) => {
    g.add(esf(p.w * 0.2, T('#ffd23f', { roughness: 0.25 }), 0, p.h * 0.12, 0, [1, 0.75, 1.25])); g.add(esf(p.w * 0.13, T('#ffd23f', { roughness: 0.25 }), 0, p.h * 0.32, p.w * 0.1));
    g.add(rot(cono(p.w * 0.05, p.w * 0.12, '#ff8a1f', 0, p.h * 0.3, p.w * 0.25), PI / 2, 0, 0)); for (const s of [-1, 1]) g.add(esf(p.w * 0.022, '#111111', s * p.w * 0.06, p.h * 0.36, p.w * 0.2));
  }, MEME);
  def('banana', 'Banana', 'cab', P(70), (p, g) => {
    const b = M(new V.TorusGeometry(p.w * 0.3, p.w * 0.07, 10, 24, PI * 0.8), T('#ffd84a', { roughness: 0.45 }), 0, p.h * 0.32, 0); b.rotation.z = PI * 1.1; g.add(b);
    g.add(rot(cil(p.w * 0.02, p.w * 0.03, p.w * 0.08, '#5a3a1a', -p.w * 0.29, p.h * 0.42, 0), 0, 0, 0.6));
  }, MEME);
  def('gorro_rana', 'Gorro de rana', 'cab', P(130), (p, g) => {
    g.add(gorro(p, '#5fc35a', 1.25, 1.06));
    for (const s of [-1, 1]) { g.add(esf(p.w * 0.14, '#5fc35a', s * p.w * 0.22, p.h * 0.05, p.w * 0.18)); g.add(esf(p.w * 0.1, '#ffffff', s * p.w * 0.22, p.h * 0.07, p.w * 0.26)); g.add(esf(p.w * 0.05, '#111111', s * p.w * 0.22, p.h * 0.08, p.w * 0.34)); }
  }, MEME);
  def('orejas_conejo', 'Orejas de conejo', 'cab', P(100), (p, g) => {
    g.add(diadema(p, '#f4f4f4'));
    for (const s of [-1, 1]) { const o = new V.Group(); o.position.set(s * p.w * 0.2, 0, 0); o.rotation.z = -s * 0.18; g.add(o); o.add(esf(p.w * 0.12, '#f4f4f4', 0, p.h * 0.32, 0, [0.8, 3, 0.45])); o.add(esf(p.w * 0.07, '#ffb3d0', 0, p.h * 0.32, p.w * 0.04, [0.8, 3, 0.3])); }
  });
  def('orejas_oso', 'Orejas de oso', 'cab', P(80), (p, g) => {
    g.add(diadema(p, '#7a4a2a'));
    for (const s of [-1, 1]) { g.add(esf(p.w * 0.15, '#7a4a2a', s * p.w * 0.34, -p.h * 0.02, 0, [1, 1, 0.5])); g.add(esf(p.w * 0.08, '#d9a77a', s * p.w * 0.34, -p.h * 0.02, p.w * 0.05, [1, 1, 0.3])); }
  });
  def('orejas_raton', 'Orejas de ratón', 'cab', P(100), (p, g) => {
    g.add(diadema(p, '#111111')); for (const s of [-1, 1]) g.add(rot(cil(p.w * 0.2, p.w * 0.2, p.w * 0.04, '#111111', s * p.w * 0.36, p.h * 0.04, 0, 28), PI / 2, 0, 0));
  }, MEME);
  def('corona_flores', 'Corona de flores', 'cab', P(110), (p, g) => {
    g.add(banda(p, '#4f9a3a', -p.h * 0.2, 0.035)); const col = ['#ff7fb7', '#ffd23f', '#ffffff', '#c4b0ff', '#ff9a62'], [fx, fz] = enY(p, -p.h * 0.2, 1.06), fl = new V.Group(); fl.position.z = E(p).cz; fl.scale.z = fz / fx; g.add(fl);
    anillo(fl, 11, fx, -p.h * 0.2, (i) => { const f = new V.Group(); for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; f.add(esf(p.w * 0.045, col[i % 5], Math.cos(a) * p.w * 0.05, Math.sin(a) * p.w * 0.05, 0)); } f.add(esf(p.w * 0.035, '#ffcf3a')); f.lookAt(0, 0, 0); return f; });
  });
  def('boina', 'Boina francesa', 'cab', P(80), (p, g) => { const b = esf(p.w * 0.5, '#26222e', p.w * 0.06, -p.h * 0.02, 0, [1, 0.32, 1]); b.rotation.z = -0.25; g.add(b); g.add(cil(p.w * 0.015, p.w * 0.02, p.h * 0.08, '#26222e', 0, p.h * 0.12, 0)); });
  def('birrete', 'Birrete de graduado', 'cab', O(10), (p, g, an) => {
    g.add(gorro(p, '#1d1a26', 1.05)); g.add(rot(caja(p.w * 1.0, p.h * 0.04, p.w * 1.0, '#1d1a26', 0, p.h * 0.06, 0), 0, PI / 4, 0));
    const b = new V.Group(); b.position.set(0, p.h * 0.09, 0); g.add(b); b.add(cil(p.w * 0.01, p.w * 0.01, p.w * 0.5, '#ffd23f', p.w * 0.25, 0, 0)); b.children[0].rotation.z = PI / 2;
    const bo = cil(p.w * 0.03, p.w * 0.05, p.h * 0.22, '#ffd23f', p.w * 0.5, -p.h * 0.11, 0); b.add(bo); vaiven(an, b, 0.08, 2.2, 'y');
  });
  def('vincha_ninja', 'Vincha ninja', 'cab', P(70), (p, g, an) => {
    const yv = E(p).cy + E(p).ry * 0.2, [vx, vz] = enY(p, yv); g.add(cinta(p, '#2c3e7a', yv, 0.06)); g.add(caja(p.wc * 0.34, p.h * 0.1, p.h * 0.03, metal('#c8d0da'), 0, yv, E(p).cz + vz + p.h * 0.02));
    const c = new V.Group(); c.position.set(0, yv, E(p).cz - vz - p.h * 0.02); g.add(c); for (const s of [-1, 1]) c.add(rot(caja(p.w * 0.06, p.h * 0.38, p.h * 0.02, '#2c3e7a', s * p.w * 0.05, -p.h * 0.18, 0), 0.3, 0, s * 0.2)); vaiven(an, c, 0.15, 3, 'x');
  });
  def('tiara', 'Tiara de princesa', 'cab', O(12), (p, g) => {
    const [tx, tz] = enY(p, -p.h * 0.12, 1.02), t = M(new V.TorusGeometry(tx, p.w * 0.025, 8, 28, PI), metal('#ffd700', 0.25), 0, -p.h * 0.12, E(p).cz); t.rotation.x = -PI / 2 + 0.25; t.rotation.z = PI; t.scale.y = tz / tx; g.add(t);
    [-0.5, 0, 0.5].forEach((a, i) => { const x = Math.sin(a) * tx, z = E(p).cz + Math.cos(a) * tz; g.add(cono(p.w * 0.05, p.h * (i === 1 ? 0.22 : 0.14), metal('#ffd700', 0.25), x, -p.h * 0.02, z * 0.9)); });
    g.add(M(new V.OctahedronGeometry(p.w * 0.06), T('#ff4f9a', { metalness: 0.2, roughness: 0.05 }), 0, p.h * 0.0, E(p).cz + tz * 0.98));
  });
  def('signo_pregunta', 'Signo de pregunta', 'cab', P(60), (p, g, an) => { const s = letrero('?', '#4ea8ff', p.h * 0.5); s.position.set(p.w * 0.25, p.h * 0.38, 0); g.add(s); flota(an, s, p.h * 0.05, 2.4); }, MEME);
  def('alerta', 'Alerta ¡!', 'cab', P(80), (p, g, an) => { const s = letrero('!', '#ff3d3d', p.h * 0.55); s.position.set(0, p.h * 0.4, 0); g.add(s); late(an, s, 0.1, 7); }, MEME);
  def('lamparita', 'Lamparita de idea', 'cab', P(90), (p, g, an) => {
    const l = new V.Group(); l.position.y = p.h * 0.42; g.add(l); l.add(esf(p.w * 0.16, brilla('#fff3a0'), 0, p.w * 0.08, 0)); l.add(cil(p.w * 0.07, p.w * 0.07, p.w * 0.1, metal('#b8c0c8'), 0, -p.w * 0.1, 0));
    l.add(esf(p.w * 0.25, brilla('#fff3a0', 0.25), 0, p.w * 0.08, 0)); flota(an, l, p.h * 0.03, 2);
  });
  def('corona_carton', 'Corona de cartón', 'cab', P(50), (p, g) => {
    g.add(M(new V.CylinderGeometry(p.w * 0.4, p.w * 0.38, p.h * 0.14, 24, 1, true), doble('#ffcf3a'), 0, p.h * 0.0, 0));
    anillo(g, 9, p.w * 0.4, p.h * 0.1, () => { const c = M(new V.ConeGeometry(p.w * 0.08, p.h * 0.1, 3), '#ffcf3a'); c.scale.z = 0.2; return c; });
    g.add(M(new V.CylinderGeometry(p.w * 0.405, p.w * 0.39, p.h * 0.04, 24, 1, true), doble('#e5323b'), 0, -p.h * 0.03, 0));
  }, MEME);
  def('cuernitos', 'Cuernitos de diablo', 'cab', P(90), (p, g) => { for (const s of [-1, 1]) { const c = cono(p.w * 0.08, p.h * 0.24, T('#e5323b', { roughness: 0.3 }), s * p.w * 0.25, p.h * 0.04, p.w * 0.06); c.rotation.z = -s * 0.35; g.add(c); } });
  def('illuminati', 'Pirámide illuminati', 'cab', R(30), (p, g, an) => {
    const pi = new V.Group(); pi.position.y = p.h * 0.48; g.add(pi);
    pi.add(M(new V.ConeGeometry(p.w * 0.3, p.h * 0.38, 4), T('#ffc933', { metalness: 0.6, roughness: 0.3, emissive: '#7a5a00', emissiveIntensity: 0.4 })));
    for (let i = 0; i < 4; i++) { const o = new V.Group(); o.rotation.y = (i / 4) * PI * 2 + PI / 4; pi.add(o); const ojo = esf(p.w * 0.05, '#ffffff', 0, -p.h * 0.02, p.w * 0.12, [1.5, 0.8, 0.3]); o.add(ojo); o.add(esf(p.w * 0.025, '#111111', 0, -p.h * 0.02, p.w * 0.135, [1, 1, 0.3])); }
    gira(an, pi, 1.2); flota(an, pi, p.h * 0.04, 1.8);
  }, MEME);
  def('huevo_frito', 'Huevo frito', 'cab', P(60), (p, g) => { const c = M(arrugar(new V.CylinderGeometry(p.w * 0.36, p.w * 0.38, p.h * 0.03, 14), 0.18), T('#ffffff', { flatShading: true }), 0, p.h * 0.0, 0); g.add(c); g.add(esf(p.w * 0.13, T('#ffb81c', { roughness: 0.2 }), p.w * 0.05, p.h * 0.03, 0.02, [1, 0.55, 1])); }, MEME);
  def('capucha_dino', 'Capucha de dinosaurio', 'cab', P(140), (p, g) => {
    g.add(gorro(p, '#6cc36a', 1.45, 1.08)); for (let i = 0; i < 5; i++) { const k = i / 4 - 0.5; g.add(cono(p.w * 0.07, p.h * (0.2 - Math.abs(k) * 0.12), '#ffb347', 0, p.h * (0.02 - Math.abs(k) * 0.12), k * p.w * 0.9)); }
    for (const s of [-1, 1]) g.add(esf(p.w * 0.06, '#ffffff', s * p.w * 0.2, -p.h * 0.02, p.w * 0.5));
  });
  def('gorro_gnomo', 'Gorro de duende', 'cab', P(90), (p, g) => { const c = new V.Group(); c.rotation.z = 0.35; g.add(c); c.add(cono(p.w * 0.45, p.h * 1.0, '#c53b3b', 0, p.h * 0.42, 0, 22)); g.add(aro(p.w * 0.46, p.h * 0.05, '#7a4a2a', 0, -p.h * 0.06, 0)); });
  def('sombrero_paja', 'Sombrero de paja', 'cab', P(120), (p, g) => {
    g.add(cil(p.w * 0.8, p.w * 0.8, p.h * 0.03, '#e7c46e', 0, -p.h * 0.02, 0, 32)); g.add(casquete(p.w * 0.42, '#e7c46e', 1.5, -p.h * 0.02)); g.add(cil(p.w * 0.425, p.w * 0.425, p.h * 0.09, '#d93a3a', 0, p.h * 0.03, 0));
  }, MEME);
  def('auriculares_gamer', 'Auriculares gamer', 'cab', R(25), (p, g, an) => {
    const ax = enY(p, -p.h * 0.42, 1.0)[0], ez = E(p).cz; { const d = diadema(p, '#1d1a26'); d.scale.x = d.scale.z = 1.04; g.add(d); }
    for (const s of [-1, 1]) { g.add(rot(cil(p.w * 0.17, p.w * 0.17, p.w * 0.12, '#1d1a26', s * (ax + p.w * 0.04), -p.h * 0.42, ez, 24), 0, 0, PI / 2)); const l = rot(aro(p.w * 0.13, p.w * 0.02, brilla('#2fff9a'), s * (ax + p.w * 0.105), -p.h * 0.42, ez, 0), 0, PI / 2, 0); g.add(l); an.push({ obj: l, f: (t, o) => o.material.color.setHSL((t * 0.25) % 1, 1, 0.55) }); }
  }, MEME);

  /* =============================== CARA =============================== */
  const ojosY = (p) => -p.h * 0.5;
  def('lentes_dealwithit', 'Lentes «Deal with it»', 'cara', O(15), (p, g) => {
    const y = ojosY(p), z = p.zf + p.wc * 0.02, u = p.wc * 0.07, k = T('#0b0b0f', { roughness: 0.4 });
    g.add(caja(u * 13, u, u, k, 0, y + u, z));
    for (const s of [-1, 1]) { [[4, 0], [3, -1], [2, -2]].forEach(([n, r]) => g.add(caja(u * n, u, u, k, s * (u * 3.5 - (4 - n) * u * 0.5), y + r * u, z))); g.add(caja(u, u, u * 1.05, '#ffffff', s * u * 4.5, y, z)); g.add(caja(u, u, u * 1.05, '#ffffff', s * u * 3.5, y - u, z)); }
  }, MEME);
  def('lentes_3d', 'Lentes 3D', 'cara', P(80), (p, g) => {
    const y = ojosY(p), z = p.zf; g.add(caja(p.wc * 0.9, p.wc * 0.26, p.wc * 0.03, '#ffffff', 0, y, z));
    g.add(caja(p.wc * 0.32, p.wc * 0.18, p.wc * 0.035, vidrio('#ff2a2a', 0.8), -p.wc * 0.22, y, z + 0.003)); g.add(caja(p.wc * 0.32, p.wc * 0.18, p.wc * 0.035, vidrio('#2a8cff', 0.8), p.wc * 0.22, y, z + 0.003));
  });
  def('lentes_corazon', 'Lentes de corazón', 'cara', P(100), (p, g) => { const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) { const c = extruir(corazon(p.wc * 0.17), p.wc * 0.03, vidrio('#ff3d8f', 0.75)); c.position.set(s * p.wc * 0.22, y, z); g.add(c); } g.add(caja(p.wc * 0.1, p.wc * 0.025, p.wc * 0.025, '#ff3d8f', 0, y + p.wc * 0.03, z)); });
  def('lentes_estrella', 'Lentes de estrella', 'cara', P(100), (p, g) => { const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) { const c = extruir(estrella(p.wc * 0.19), p.wc * 0.03, T('#ffd23f', { roughness: 0.25 })); c.position.set(s * p.wc * 0.23, y, z); g.add(c); } g.add(caja(p.wc * 0.1, p.wc * 0.025, p.wc * 0.025, '#ffb100', 0, y + p.wc * 0.03, z)); });
  def('monoculo', 'Monóculo', 'cara', P(90), (p, g) => {
    const y = ojosY(p), z = p.zf + 0.004; g.add(aro(p.wc * 0.15, p.wc * 0.02, metal('#ffd700'), p.wc * 0.22, y, z, 0)); g.add(M(new V.CircleGeometry(p.wc * 0.14, 20), vidrio('#dff4ff', 0.3), p.wc * 0.22, y, z));
    const c = M(new V.TorusGeometry(p.h * 0.2, p.wc * 0.008, 4, 20, PI * 0.8), metal('#ffd700'), p.wc * 0.3, y - p.h * 0.2, z); c.rotation.z = -PI * 0.4; g.add(c);
  });
  def('bigote', 'Bigote', 'cara', P(50), (p, g) => { const y = -p.h * 0.66, z = p.zf * 0.98; for (const s of [-1, 1]) { const m = esf(p.wc * 0.12, '#3a2414', s * p.wc * 0.1, y, z, [1.4, 0.45, 0.5]); m.rotation.z = s * 0.3; g.add(m); g.add(esf(p.wc * 0.05, '#3a2414', s * p.wc * 0.25, y + p.wc * 0.04, z * 0.95)); } }, MEME);
  def('groucho', 'Lentes con nariz y bigote', 'cara', P(90), (p, g) => {
    const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) { g.add(aro(p.wc * 0.15, p.wc * 0.025, '#111111', s * p.wc * 0.2, y, z, 0)); g.add(rot(caja(p.wc * 0.24, p.wc * 0.05, p.wc * 0.04, '#111111', s * p.wc * 0.2, y + p.wc * 0.2, z), 0, 0, s * -0.15)); g.add(esf(p.wc * 0.11, '#2a1a10', s * p.wc * 0.09, y - p.h * 0.2, z * 1.02, [1.3, 0.5, 0.6])); }
    g.add(esf(p.wc * 0.1, '#f2a389', 0, y - p.h * 0.1, z + p.wc * 0.06, [0.9, 1.2, 1]));
  }, MEME);
  def('nariz_payaso', 'Nariz de payaso', 'cara', P(40), (p, g) => g.add(esf(p.wc * 0.1, T('#ff2a2a', { roughness: 0.2 }), 0, -p.h * 0.6, p.zf + p.wc * 0.04)));
  def('parche_pirata', 'Parche de pirata', 'cara', P(60), (p, g) => { const y = ojosY(p); g.add(rot(cil(p.wc * 0.15, p.wc * 0.15, p.wc * 0.03, '#111111', p.wc * 0.22, y, p.zf + 0.003, 20), PI / 2, 0, 0)); g.add(rot(aro(p.w * 0.53, p.wc * 0.012, '#111111', 0, y + p.h * 0.08, 0, PI / 2), 0.35, 0, 0)); });
  def('mascara_anonima', 'Máscara de hacker', 'cara', R(25), (p, g) => {
    const z = p.zf + p.wc * 0.03, m = new V.Group(); m.position.set(0, -p.h * 0.55, z); g.add(m);
    m.add(esf(p.wc * 0.42, '#f4efe6', 0, 0, 0, [0.95, 1.25, 0.22]));
    for (const s of [-1, 1]) { m.add(rot(caja(p.wc * 0.16, p.wc * 0.025, p.wc * 0.02, '#111111', s * p.wc * 0.15, p.wc * 0.12, p.wc * 0.08), 0, 0, s * 0.25)); m.add(esf(p.wc * 0.06, '#e98a8a', s * p.wc * 0.2, -p.wc * 0.06, p.wc * 0.07, [1.3, 0.8, 0.3])); m.add(rot(esf(p.wc * 0.09, '#111111', s * p.wc * 0.12, -p.wc * 0.2, p.wc * 0.08, [1.5, 0.3, 0.3]), 0, 0, -s * 0.35)); }
    m.add(caja(p.wc * 0.03, p.wc * 0.14, p.wc * 0.02, '#111111', 0, -p.wc * 0.36, p.wc * 0.06));
  }, MEME);
  def('antiparras', 'Antiparras', 'cara', P(70), (p, g) => { const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) { g.add(rot(cil(p.wc * 0.15, p.wc * 0.15, p.wc * 0.08, '#2f8cff', s * p.wc * 0.2, y, z, 20), PI / 2, 0, 0)); g.add(rot(cil(p.wc * 0.12, p.wc * 0.12, p.wc * 0.085, vidrio('#bfe9ff', 0.55), s * p.wc * 0.2, y, z + 0.002, 20), PI / 2, 0, 0)); } g.add(cinta(p, '#2f8cff', y + p.h * 0.02, 0.025)); });
  def('lentes_vr', 'Lentes de realidad virtual', 'cara', O(18), (p, g, an) => {
    const y = ojosY(p), z = p.zf + p.wc * 0.1; g.add(caja(p.wc * 0.85, p.wc * 0.38, p.wc * 0.25, T('#24222b', { roughness: 0.35 }), 0, y, z)); const l = caja(p.wc * 0.7, p.wc * 0.04, p.wc * 0.01, brilla('#4ea8ff'), 0, y - p.wc * 0.08, z + p.wc * 0.13); g.add(l); late(an, l, 0.05, 3);
    g.add(cinta(p, '#24222b', y, 0.035));
  });
  def('lentes_nerd', 'Lentes de nerd', 'cara', P(60), (p, g) => {
    const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) { const f = new V.Group(); f.position.set(s * p.wc * 0.21, y, z); g.add(f); f.add(caja(p.wc * 0.34, p.wc * 0.05, p.wc * 0.04, '#111111', 0, p.wc * 0.12, 0)); f.add(caja(p.wc * 0.34, p.wc * 0.05, p.wc * 0.04, '#111111', 0, -p.wc * 0.12, 0)); f.add(caja(p.wc * 0.05, p.wc * 0.28, p.wc * 0.04, '#111111', -p.wc * 0.15, 0, 0)); f.add(caja(p.wc * 0.05, p.wc * 0.28, p.wc * 0.04, '#111111', p.wc * 0.15, 0, 0)); }
    g.add(caja(p.wc * 0.12, p.wc * 0.09, p.wc * 0.05, '#f4f4f4', 0, y, z));
  }, MEME);
  def('lentes_aviador', 'Lentes de aviador', 'cara', P(110), (p, g) => { const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) { const l = esf(p.wc * 0.16, T('#3b2a1a', { metalness: 0.6, roughness: 0.15 }), s * p.wc * 0.21, y - p.wc * 0.03, z, [1, 1.05, 0.15]); g.add(l); } g.add(caja(p.wc * 0.14, p.wc * 0.018, p.wc * 0.018, metal('#ffd700'), 0, y + p.wc * 0.08, z)); });
  def('antifaz', 'Antifaz', 'cara', P(70), (p, g) => { const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) g.add(esf(p.wc * 0.2, '#111111', s * p.wc * 0.19, y, z, [1.1, 0.7, 0.15])); g.add(aro(p.w * 0.53, p.wc * 0.02, '#111111', 0, y, 0, PI / 2)); });
  def('ojos_laser', 'Ojos láser', 'cara', R(35), (p, g, an) => {
    const y = ojosY(p), z = p.zf + 0.01;
    for (const s of [-1, 1]) { g.add(esf(p.wc * 0.07, brilla('#ff2a2a'), s * p.wc * 0.18, y, z)); const r = rot(cil(p.wc * 0.035, p.wc * 0.035, p.H * 0.9, brilla('#ff3b3b', 0.75), s * p.wc * 0.18, y, z + p.H * 0.45), PI / 2, 0, 0); g.add(r); an.push({ obj: r, f: (t, o) => { o.scale.x = o.scale.z = 0.7 + Math.abs(Math.sin(t * 17 + s)) * 0.6; } }); }
  }, MEME);
  def('chupete', 'Chupete', 'cara', P(40), (p, g) => { const y = -p.h * 0.72, z = p.zf; g.add(esf(p.wc * 0.11, '#7fd3ff', 0, y, z + p.wc * 0.02, [1.3, 0.9, 0.3])); g.add(aro(p.wc * 0.07, p.wc * 0.018, '#ff7fb7', 0, y, z + p.wc * 0.08, 0)); });
  def('lentes_soldador', 'Lentes de soldador', 'cara', P(90), (p, g) => { const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) { g.add(rot(cil(p.wc * 0.15, p.wc * 0.13, p.wc * 0.12, metal('#b07a3a', 0.4), s * p.wc * 0.21, y, z + p.wc * 0.03, 18), PI / 2, 0, 0)); g.add(rot(cil(p.wc * 0.12, p.wc * 0.12, p.wc * 0.125, T('#1a3a2a', { roughness: 0.05 }), s * p.wc * 0.21, y, z + p.wc * 0.035, 18), PI / 2, 0, 0)); } g.add(aro(p.w * 0.53, p.wc * 0.03, '#5a3a1a', 0, y + p.h * 0.03, 0, PI / 2)); });
  def('barba_noel', 'Barba de Papá Noel', 'cara', P(110), (p, g) => { for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * 2.2, k = i % 2; g.add(esf(p.wc * (0.12 + k * 0.03), '#ffffff', Math.sin(a) * p.wc * 0.38, -p.h * (0.82 + Math.cos(a) * 0.12 + k * 0.05), Math.cos(a) * p.zf * 0.95)); } });
  def('ojos_saltones', 'Ojos saltones', 'cara', P(60), (p, g, an) => { const y = ojosY(p), z = p.zf; for (const s of [-1, 1]) { g.add(esf(p.wc * 0.15, '#ffffff', s * p.wc * 0.2, y, z, [1, 1, 0.35])); const pu = esf(p.wc * 0.07, '#111111', s * p.wc * 0.2, y, z + p.wc * 0.045, [1, 1, 0.3]); g.add(pu); const x0 = pu.position.x, y0 = pu.position.y; an.push({ obj: pu, f: (t, o) => { o.position.x = x0 + Math.sin(t * 7 + s * 2) * p.wc * 0.05; o.position.y = y0 + Math.cos(t * 9 + s) * p.wc * 0.04; } }); } }, MEME);

  /* =============================== CUELLO =============================== */
  const cuello = (p) => ({ y: -p.h * 0.98, r: p.w * 0.36 });
  def('corbata', 'Corbata', 'cuello', P(70), (p, g) => { const { y, r } = cuello(p); g.add(caja(p.wc * 0.1, p.wc * 0.08, p.wc * 0.06, '#c53b3b', 0, y, r)); const c = M(new V.ConeGeometry(p.wc * 0.1, p.h * 0.5, 4), '#c53b3b', 0, y - p.h * 0.27, r + p.wc * 0.02); c.rotation.x = PI; c.rotation.y = PI / 4; c.scale.z = 0.3; g.add(c); });
  def('mono_gala', 'Moño de gala', 'cuello', P(70), (p, g) => { const { y, r } = cuello(p); for (const s of [-1, 1]) { const a = cono(p.wc * 0.08, p.wc * 0.18, '#1d1a26', s * p.wc * 0.09, y, r, 4); a.rotation.z = s * PI / 2; a.scale.z = 0.45; g.add(a); } g.add(esf(p.wc * 0.035, '#1d1a26', 0, y, r + 0.005)); });
  def('cadena_oro', 'Cadena de oro', 'cuello', O(15), (p, g) => {
    const { y, r } = cuello(p); const c = M(new V.TorusGeometry(r * 1.05, p.wc * 0.03, 8, 32), metal('#ffcc33', 0.2), 0, y - p.h * 0.03, 0); c.rotation.x = PI / 2 + 0.35; g.add(c);
    const d = rot(cil(p.wc * 0.11, p.wc * 0.11, p.wc * 0.03, metal('#ffcc33', 0.2), 0, y - p.h * 0.22, r + p.wc * 0.06, 24), PI / 2, 0, 0); g.add(d); const s = letrero('$', '#ffffff', p.wc * 0.2, 1, '#a87a00'); s.position.set(0, y - p.h * 0.22, r + p.wc * 0.09); g.add(s);
  }, MEME);
  def('perlas', 'Collar de perlas', 'cuello', P(110), (p, g) => { const { y, r } = cuello(p), gr = new V.Group(); gr.position.set(0, y - p.h * 0.04, 0); gr.rotation.x = 0.38; g.add(gr); const perla = T('#fbf6ee', { roughness: 0.12, metalness: 0.15 }); anillo(gr, 26, r * 1.1, 0, () => esf(p.wc * 0.045, perla)); gr.add(esf(p.wc * 0.075, perla, 0, -p.wc * 0.07, r * 1.1 + p.wc * 0.02)); });
  def('collar_perro', 'Collar con chapita', 'cuello', P(60), (p, g) => { const { y, r } = cuello(p); g.add(aro(r, p.wc * 0.04, '#e5323b', 0, y, 0)); g.add(rot(cil(p.wc * 0.06, p.wc * 0.06, p.wc * 0.015, metal('#ffd700'), 0, y - p.wc * 0.08, r + p.wc * 0.03, 16), PI / 2, 0, 0)); });
  def('cascabel', 'Cascabel', 'cuello', P(50), (p, g) => { const { y, r } = cuello(p); g.add(aro(r, p.wc * 0.03, '#ff3d8f', 0, y, 0)); g.add(esf(p.wc * 0.08, metal('#ffd700', 0.2), 0, y - p.wc * 0.08, r + p.wc * 0.05)); g.add(caja(p.wc * 0.1, p.wc * 0.012, p.wc * 0.02, '#5a4a10', 0, y - p.wc * 0.1, r + p.wc * 0.12)); });
  def('collar_hawaiano', 'Collar hawaiano', 'cuello', P(90), (p, g) => { const { y, r } = cuello(p); const col = ['#ff5a7a', '#ffd23f', '#ff9a3d', '#c4b0ff']; anillo(g, 14, r * 1.12, y - p.h * 0.05, (i) => esf(p.wc * 0.07, col[i % 4], 0, 0, 0, [1, 0.6, 1])); });
  def('panuelo', 'Pañuelo de vaquero', 'cuello', P(60), (p, g) => { const { y, r } = cuello(p); g.add(aro(r, p.wc * 0.035, '#c53b3b', 0, y, 0)); const t = M(new V.ConeGeometry(p.wc * 0.3, p.h * 0.3, 3), '#c53b3b', 0, y - p.h * 0.14, r * 0.9); t.rotation.x = PI; t.scale.z = 0.25; g.add(t); });
  def('medalla', 'Medalla de oro', 'cuello', O(10), (p, g) => { const { y, r } = cuello(p); for (const s of [-1, 1]) g.add(rot(caja(p.wc * 0.07, p.h * 0.28, p.wc * 0.01, s < 0 ? '#2f8cff' : '#e5323b', s * p.wc * 0.07, y - p.h * 0.1, r + p.wc * 0.02), 0, 0, s * 0.3)); g.add(rot(cil(p.wc * 0.12, p.wc * 0.12, p.wc * 0.03, metal('#ffcc33', 0.2), 0, y - p.h * 0.28, r + p.wc * 0.04, 24), PI / 2, 0, 0)); const s = letrero('1', '#a87a00', p.wc * 0.18, 1, '#ffe27a'); s.position.set(0, y - p.h * 0.28, r + p.wc * 0.07); g.add(s); });
  def('dije_corazon', 'Collar de corazón', 'cuello', P(80), (p, g) => { const { y, r } = cuello(p); g.add(aro(r * 1.04, p.wc * 0.018, metal('#e6e6e6'), 0, y - p.h * 0.04, 0, PI / 2 + 0.35)); const c = extruir(corazon(p.wc * 0.08), p.wc * 0.03, T('#ff3d8f', { roughness: 0.2 })); c.position.set(0, y - p.h * 0.22, r + p.wc * 0.06); g.add(c); });
  def('bufanda_arg', 'Bufanda celeste y blanca', 'cuello', P(120), (p, g) => {
    const { y, r } = cuello(p); for (let i = 0; i < 5; i++) g.add(aro(r, p.h * 0.035, i % 2 ? '#ffffff' : '#74acdf', 0, y + (i - 2) * p.h * 0.045, 0));
    for (let i = 0; i < 5; i++) g.add(caja(p.w * 0.2, p.h * 0.1, p.h * 0.06, i % 2 ? '#ffffff' : '#74acdf', p.w * 0.16, y - p.h * (0.12 + i * 0.1), r + p.h * 0.04));
  }, MEME);
  def('camara_foto', 'Cámara de turista', 'cuello', P(100), (p, g) => { const { y, r } = cuello(p); g.add(aro(r * 1.02, p.wc * 0.015, '#3a3a3a', 0, y - p.h * 0.06, 0, PI / 2 + 0.45)); g.add(caja(p.wc * 0.32, p.wc * 0.2, p.wc * 0.12, '#24222b', 0, y - p.h * 0.32, r + p.wc * 0.08)); g.add(rot(cil(p.wc * 0.07, p.wc * 0.07, p.wc * 0.1, '#111111', 0, y - p.h * 0.32, r + p.wc * 0.17, 18), PI / 2, 0, 0)); g.add(caja(p.wc * 0.07, p.wc * 0.04, p.wc * 0.02, brilla('#ffffff'), p.wc * 0.1, y - p.h * 0.27, r + p.wc * 0.14)); });
  def('auriculares_cuello', 'Auriculares al cuello', 'cuello', P(110), (p, g) => { const { y, r } = cuello(p); g.add(rot(aro(r * 1.1, p.wc * 0.03, '#ffffff', 0, y - p.h * 0.02, 0, PI / 2, PI), 0, 0, 0)); for (const s of [-1, 1]) g.add(rot(cil(p.wc * 0.12, p.wc * 0.12, p.wc * 0.08, '#ff7fb7', s * r * 1.1, y - p.h * 0.02, r * 0.2, 20), 0, 0, PI / 2)); });
  def('collar_puas', 'Collar de púas', 'cuello', P(80), (p, g) => { const { y, r } = cuello(p); g.add(aro(r, p.wc * 0.045, '#1d1a26', 0, y, 0)); anillo(g, 12, r + p.wc * 0.04, y, (i, a) => { const c = cono(p.wc * 0.03, p.wc * 0.08, metal('#c8d0da', 0.2)); c.rotation.z = -PI / 2; c.rotation.y = -a; return c; }); });

  /* =============================== ESPALDA =============================== */
  def('mochila', 'Mochila escolar', 'esp', P(120), (p, g) => {
    const s = p.H; g.add(caja(s * 0.3, s * 0.34, s * 0.14, '#4ea8ff', 0, -s * 0.05, -s * 0.07)); g.add(caja(s * 0.22, s * 0.14, s * 0.05, '#ffd23f', 0, -s * 0.12, -s * 0.16));
    g.add(esf(s * 0.15, '#4ea8ff', 0, s * 0.11, -s * 0.07, [1, 0.4, 0.47])); for (const x of [-1, 1]) g.add(caja(s * 0.04, s * 0.32, s * 0.02, '#2a78b0', x * s * 0.09, -s * 0.03, s * 0.005));
  });
  const capa = (p, g, an, c1, c2, ancho = 0.5) => {
    const piv = new V.Group(); piv.position.set(0, p.H * 0.08, -p.H * 0.02); g.add(piv);
    const geo = new V.CylinderGeometry(p.H * ancho * 0.5, p.H * ancho * 0.8, p.H * 0.62, 18, 1, true, PI * 0.62, PI * 0.76); geo.translate(0, -p.H * 0.31, p.H * ancho * 0.05);
    piv.add(M(geo, T(c1, { side: V.FrontSide }))); const geo2 = geo.clone(); piv.add(M(geo2, T(c2, { side: V.BackSide })));
    an.push({ obj: piv, f: (t, o) => { o.rotation.x = -0.08 - Math.abs(Math.sin(t * 2.2)) * 0.12; } });
    return piv;
  };
  def('jetpack', 'Jetpack', 'esp', R(40), (p, g, an) => {
    const s = p.H; for (const x of [-1, 1]) { g.add(cil(s * 0.07, s * 0.07, s * 0.32, metal('#aab4c0', 0.35), x * s * 0.08, -s * 0.02, -s * 0.09)); g.add(cono(s * 0.07, s * 0.09, metal('#aab4c0', 0.35), x * s * 0.08, s * 0.18, -s * 0.09)); g.add(cil(s * 0.05, s * 0.07, s * 0.05, '#444444', x * s * 0.08, -s * 0.2, -s * 0.09));
      const f = cono(s * 0.05, s * 0.18, brilla('#ffa31a', 0.9), x * s * 0.08, -s * 0.32, -s * 0.09); f.rotation.x = PI; g.add(f); an.push({ obj: f, f: (t, o) => { o.scale.y = 0.7 + Math.abs(Math.sin(t * 23 + x)) * 0.6; } }); }
    g.add(caja(s * 0.26, s * 0.06, s * 0.06, '#e5323b', 0, s * 0.05, -s * 0.05));
  });
  def('caparazon', 'Caparazón de tortuga', 'esp', P(150), (p, g) => { const c = esf(p.H * 0.28, T('#4f9a3a', { flatShading: true }), 0, -p.H * 0.05, 0.0, [1, 1.1, 0.45]); g.add(c); g.add(aro(p.H * 0.27, p.H * 0.03, '#d9c27a', 0, -p.H * 0.05, -p.H * 0.01, 0)); [[0, 0.05], [-0.12, -0.08], [0.12, -0.08], [0, -0.2]].forEach(([x, y]) => g.add(M(new V.CircleGeometry(p.H * 0.06, 6), T('#6cc36a', { side: V.DoubleSide }), p.H * x, p.H * y, -p.H * 0.128))); g.children.slice(-4).forEach((m) => { m.rotation.y = PI; }); });
  const alaMurcielago = (g, an, lado, s, color) => { const w = new V.Group(); w.position.x = lado * s * 0.06; w.scale.x = lado; w.rotation.y = lado * 0.35; g.add(w); const sh = poli([[0, 0.1], [0.45, 0.4], [1, 0.45], [0.92, 0.05], [0.78, 0.18], [0.64, -0.08], [0.5, 0.12], [0.34, -0.12], [0.2, 0.06], [0, -0.1]]); const m = extruir(sh, 0.02, T(color, { side: V.DoubleSide })); m.geometry.translate(0.5, 0, 0); m.scale.set(s, s, s); w.add(m); aleteo(an, w, lado); return w; };
  def('alas_murcielago', 'Alas de murciélago', 'esp', R(35), (p, g, an) => { for (const l of [-1, 1]) alaMurcielago(g, an, l, p.H * 0.5, '#2b2238'); });
  def('alas_dragon', 'Alas de dragón', 'esp', R(45), (p, g, an) => { for (const l of [-1, 1]) alaMurcielago(g, an, l, p.H * 0.72, '#2f8f4f'); });
  def('alas_hada', 'Alas de hada', 'esp', R(35), (p, g, an) => {
    for (const l of [-1, 1]) { const w = new V.Group(); w.position.x = l * p.H * 0.04; w.scale.x = l; g.add(w); w.add(rot(esf(p.H * 0.16, vidrio('#8ad3ff', 0.5), p.H * 0.16, p.H * 0.1, 0, [1, 1.6, 0.05]), 0, 0, -0.6)); w.add(rot(esf(p.H * 0.1, vidrio('#ff9ec9', 0.5), p.H * 0.12, -p.H * 0.1, 0, [1, 1.5, 0.05]), 0, 0, -2.3)); aleteo(an, w, l); }
  });
  def('guitarra', 'Guitarra eléctrica', 'esp', P(160), (p, g) => {
    const gt = new V.Group(); gt.position.set(0, 0, -p.H * 0.06); gt.rotation.z = 0.7; g.add(gt); const s = p.H;
    gt.add(esf(s * 0.13, T('#e5323b', { roughness: 0.25 }), 0, -s * 0.12, 0, [1, 1.1, 0.25])); gt.add(esf(s * 0.1, T('#e5323b', { roughness: 0.25 }), 0, s * 0.01, 0, [1, 1, 0.25]));
    gt.add(caja(s * 0.04, s * 0.42, s * 0.025, '#5a3a1a', 0, s * 0.28, 0)); gt.add(caja(s * 0.07, s * 0.1, s * 0.03, '#1d1a26', 0, s * 0.52, 0)); gt.add(caja(s * 0.1, s * 0.02, s * 0.04, '#ffffff', 0, -s * 0.12, -s * 0.03));
  });
  def('katana', 'Katana', 'esp', P(130), (p, g) => {
    const k = new V.Group(); k.position.z = -p.H * 0.04; k.rotation.z = -0.65; g.add(k); const s = p.H;
    k.add(caja(s * 0.035, s * 0.62, s * 0.01, metal('#e6ecf2', 0.12), 0, s * 0.15, 0)); k.add(rot(cil(s * 0.045, s * 0.045, s * 0.015, metal('#ffcc33'), 0, -s * 0.17, 0, 16), 0, 0, 0)); k.add(cil(s * 0.022, s * 0.022, s * 0.2, '#1d1a26', 0, -s * 0.28, 0, 10));
  });
  def('mochila_osito', 'Mochila de osito', 'esp', P(140), (p, g) => {
    const s = p.H, z = -s * 0.1; g.add(esf(s * 0.17, '#a0652f', 0, 0, z, [1, 1, 0.6])); for (const x of [-1, 1]) { g.add(esf(s * 0.06, '#a0652f', x * s * 0.13, s * 0.13, z)); g.add(esf(s * 0.025, '#111111', x * s * 0.06, s * 0.03, z - s * 0.1)); }
    g.add(esf(s * 0.06, '#e8c49a', 0, -s * 0.04, z - s * 0.09, [1.2, 0.9, 0.6])); g.add(esf(s * 0.02, '#111111', 0, -s * 0.02, z - s * 0.13));
  });
  def('globo', 'Globo rojo', 'esp', P(60), (p, g, an) => {
    const b = new V.Group(); b.position.set(p.H * 0.15, p.H * 0.1, -p.H * 0.1); g.add(b); b.add(cil(p.H * 0.003, p.H * 0.003, p.H * 0.55, '#eeeeee', 0, p.H * 0.27, 0, 4));
    b.add(esf(p.H * 0.12, T('#e5323b', { roughness: 0.15 }), 0, p.H * 0.62, 0, [1, 1.2, 1])); b.add(cono(p.H * 0.02, p.H * 0.03, '#e5323b', 0, p.H * 0.48, 0)); vaiven(an, b, 0.12, 1.4);
  }, MEME);
  def('llave_cuerda', 'Llave de cuerda', 'esp', P(100), (p, g, an) => {
    const k = new V.Group(); k.position.z = -p.H * 0.02; g.add(k); const s = p.H; k.add(rot(cil(s * 0.02, s * 0.02, s * 0.14, metal('#c8a03a', 0.25), 0, 0, -s * 0.07, 10), PI / 2, 0, 0));
    const r = new V.Group(); r.position.z = -s * 0.15; k.add(r); for (const x of [-1, 1]) r.add(rot(aro(s * 0.07, s * 0.018, metal('#c8a03a', 0.25), x * s * 0.08, 0, 0, 0), 0, 0, 0)); r.add(caja(s * 0.1, s * 0.03, s * 0.03, metal('#c8a03a', 0.25)));
    gira(an, r, 2.2, 'z');
  }, MEME);
  def('escudo', 'Escudo de héroe', 'esp', P(130), (p, g) => {
    const s = p.H, e = new V.Group(); e.position.z = -s * 0.04; g.add(e); [['#e5323b', 0.2], ['#ffffff', 0.16], ['#e5323b', 0.12], ['#2f5bd0', 0.08]].forEach(([c, r], i) => e.add(rot(cil(s * r, s * r, s * 0.02, metal(c, 0.4), 0, 0, -i * s * 0.004, 32), PI / 2, 0, 0)));
    const st = extruir(estrella(s * 0.07), s * 0.01, '#ffffff'); st.position.z = -s * 0.03; st.rotation.y = PI; e.add(st);
  }, MEME);
  def('cola_zorro', 'Cola de zorro', 'esp', P(110), (p, g, an) => {
    const c = new V.Group(); c.position.set(0, -p.H * 0.42, -p.H * 0.02); g.add(c);
    for (let i = 0; i < 6; i++) { const k = i / 5; c.add(esf(p.H * (0.07 + Math.sin(k * PI) * 0.05), i === 5 ? '#ffffff' : '#ff8a2a', 0, p.H * k * 0.28, -p.H * (0.04 + k * 0.16))); }
    vaiven(an, c, 0.35, 4, 'y');
  });
  def('carcaj', 'Carcaj con flechas', 'esp', P(110), (p, g) => { const c = new V.Group(); c.rotation.z = 0.4; c.position.z = -p.H * 0.06; g.add(c); const s = p.H; c.add(cil(s * 0.06, s * 0.05, s * 0.4, '#8a5a32', 0, 0, 0)); for (let i = 0; i < 3; i++) { c.add(cil(s * 0.006, s * 0.006, s * 0.14, '#5a3a1a', (i - 1) * s * 0.03, s * 0.25, 0, 6)); c.add(cono(s * 0.02, s * 0.05, ['#ff5a5a', '#ffd23f', '#5ed17a'][i], (i - 1) * s * 0.03, s * 0.33, 0, 4)); } });
  def('mono_gigante', 'Moño gigante', 'esp', P(90), (p, g) => { const s = p.H; for (const x of [-1, 1]) { const a = cono(s * 0.12, s * 0.22, '#ff4f9a', x * s * 0.11, s * 0.02, -s * 0.03, 4); a.rotation.z = x * PI / 2; a.scale.z = 0.4; g.add(a); } g.add(esf(s * 0.045, '#ff2a7f', 0, s * 0.02, -s * 0.04)); });

  /* =============================== FLOTANTE (aura) =============================== */
  def('orbita_corazones', 'Corazones en órbita', 'aura', P(150), (p, g, an) => { const o = orbita(g, an, 1.2, p.H * 0.1); anillo(o, 5, p.R * 1.25, 0, () => extruir(corazon(p.H * 0.08), p.H * 0.03, T('#ff3d8f', { roughness: 0.2 }))); });
  def('orbita_estrellas', 'Estrellas en órbita', 'aura', O(15), (p, g, an) => { const o = orbita(g, an, -0.9, p.H * 0.3); anillo(o, 6, p.R * 1.3, 0, (i) => { const e = extruir(estrella(p.H * 0.05), p.H * 0.015, brilla(i % 2 ? '#fff3a0' : '#ffd23f')); e.position.y = (i % 2) * p.H * 0.06; return e; }); });
  def('notas_musicales', 'Notas musicales', 'aura', P(120), (p, g, an) => { const o = orbita(g, an, 0.8, p.H * 0.25); anillo(o, 5, p.R * 1.2, 0, (i) => { const n = new V.Group(); n.add(esf(p.H * 0.03, i % 2 ? '#8f4dff' : '#1d1a26', 0, 0, 0, [1.3, 1, 0.6])); n.add(caja(p.H * 0.008, p.H * 0.1, p.H * 0.008, i % 2 ? '#8f4dff' : '#1d1a26', p.H * 0.035, p.H * 0.05, 0)); flota(an, n, p.H * 0.04, 3, i); return n; }); });
  def('pizzas', 'Porciones de pizza', 'aura', P(110), (p, g, an) => { const o = orbita(g, an, 1, p.H * 0.15); anillo(o, 4, p.R * 1.3, 0, () => { const s = new V.Group(); const t = M(new V.CylinderGeometry(p.H * 0.14, p.H * 0.14, p.H * 0.02, 3, 1, false, 0, PI / 3), '#ffcf5a'); s.add(t); [0.3, 0.6].forEach((k) => s.add(esf(p.H * 0.018, '#d9363e', Math.sin(PI / 6) * p.H * 0.14 * k, p.H * 0.012, Math.cos(PI / 6) * p.H * 0.14 * k))); s.rotation.x = 0.6; return s; }); }, MEME);
  def('aura_fuego', 'Aura de fuego', 'aura', R(40), (p, g, an) => { anillo(g, 10, p.R * 1.0, -p.H * 0.42, (i) => { const f = cono(p.H * 0.06, p.H * 0.22, brilla(i % 2 ? '#ff8a1a' : '#ffcf3a', 0.85), 0, 0, 0, 8); an.push({ obj: f, f: (t, o) => { o.scale.y = 0.6 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.8; o.position.y = -p.H * 0.42 + o.scale.y * p.H * 0.05; } }); return f; }); });
  def('mariposas', 'Mariposas', 'aura', P(130), (p, g, an) => { const o = orbita(g, an, 0.7, p.H * 0.2); anillo(o, 3, p.R * 1.25, 0, (i) => { const b = new V.Group(); const c = ['#ff9ec9', '#8ad3ff', '#ffd23f'][i]; for (const s of [-1, 1]) { const w = new V.Group(); w.scale.x = s; b.add(w); w.add(esf(p.H * 0.06, vidrio(c, 0.9), p.H * 0.06, 0, 0, [1, 1.3, 0.1])); an.push({ obj: w, f: (t, ob) => { ob.rotation.y = Math.sin(t * 14 + i) * 0.9; } }); } flota(an, b, p.H * 0.05, 2.5, i * 2); return b; }); });
  def('mini_planeta', 'Mini planeta', 'aura', O(18), (p, g, an) => { const o = orbita(g, an, 0.6, p.H * 0.4); const pl = new V.Group(); pl.position.x = p.R * 1.25; o.add(pl); pl.add(esf(p.H * 0.07, T('#c4b0ff', { roughness: 0.4 }))); pl.add(aro(p.H * 0.11, p.H * 0.008, '#ffd23f', 0, 0, 0, PI / 2 + 0.4)); gira(an, pl, 2); });
  def('calavera', 'Calavera «me muero»', 'aura', P(90), (p, g, an) => { const o = orbita(g, an, 0.9, p.H * 0.35); const c = new V.Group(); c.position.x = p.R * 1.2; o.add(c); c.add(esf(p.H * 0.06, '#f4efe6')); c.add(caja(p.H * 0.07, p.H * 0.035, p.H * 0.05, '#f4efe6', 0, -p.H * 0.05, p.H * 0.01)); for (const s of [-1, 1]) c.add(esf(p.H * 0.018, '#111111', s * p.H * 0.022, 0, p.H * 0.05)); flota(an, c, p.H * 0.03, 3); }, MEME);
  def('fantasmita', 'Fantasmita', 'aura', P(120), (p, g, an) => { const o = orbita(g, an, -0.7, p.H * 0.1); const f = new V.Group(); f.position.x = p.R * 1.3; o.add(f); f.add(esf(p.H * 0.07, T('#ffffff', { transparent: true, opacity: 0.85 }), 0, 0, 0, [1, 1.2, 1])); f.add(cono(p.H * 0.07, p.H * 0.08, T('#ffffff', { transparent: true, opacity: 0.85 }), 0, -p.H * 0.07, 0, 12)); for (const s of [-1, 1]) f.add(esf(p.H * 0.012, '#111111', s * p.H * 0.022, p.H * 0.015, p.H * 0.065)); flota(an, f, p.H * 0.04, 2.2); });

  return A;
}

/* ---------- texturas de los adornos: tela, lana, fieltro, paja, cuero, pelaje, metal cepillado, plástico, cartón ----------
   Mapas casi blancos (multiplican el color sin cambiarlo) + el mismo como relieve: cada material deja de verse "de plastilina lisa". */
// radio de la copa (en anchos de cabeza) de los sombreros y coronas: se "sientan" a la altura donde la cabeza con pelo tiene ese radio
// sombreros y coronas: r = radio de la copa (en anchos de cabeza), t = qué tan arriba se calzan (0 = ojos, 1 = tope), tapa = casquete del mismo color para que no asome el pelo
export const ASIENTO = { sombrero_copa: { r: 0.4 }, corona: { r: 0.34, t: 0.66 }, corona_cristal: { r: 0.34, t: 0.66 }, corona_arcoiris: { r: 0.34, t: 0.66 }, corona_carton: { r: 0.4, t: 0.62 },
  gorro_chef: { r: 0.39 }, gorro_navidad: { r: 0.46, tapa: '#d42a33' }, sombrero_vaquero: { r: 0.44 }, sombrero_mariachi: { r: 0.4 }, gorro_mago: { r: 0.42, tapa: '#3a2f9c' },
  sombrero_bruja: { r: 0.45, tapa: '#221a2e' }, gorro_gnomo: { r: 0.46, tapa: '#c53b3b' }, sombrero_paja: { r: 0.42 }, papel_aluminio: { r: 0.44, tapa: 'metal' }, boina: { r: 0.5, t: 0.6 }, tricornio: { r: 0.45, tapa: '#232028' } };
// talle: agranda el sombrero hasta que la copa abrace la cabeza con pelo a esa altura y lo baja hasta ahí
export function calzar(V, p, g, a, T) {
  const e = p.e; if (!e) return;
  const t = a.t ?? 0.42, yh = e.cy + e.ry * t, rh = Math.sqrt(e.rx * e.rz) * Math.sqrt(1 - t * t) * 1.03;
  const k = Math.max(0.85, Math.min(1.7, rh / (a.r * p.w))), gi = new V.Group();
  while (g.children.length) gi.add(g.children[0]);
  gi.scale.setScalar(k); gi.position.y = Math.min(0, yh); g.add(gi);
  if (a.tapa) { // casquete interno: tapa el pelo que asomaría por los costados de un gorro en punta
    const ang = Math.acos(Math.max(-0.2, Math.min(0.95, t))) + 0.06, m = new V.Mesh(new V.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, ang), a.tapa === 'metal' ? T('#cfd5dd', { metalness: 0.9, roughness: 0.3, flatShading: true }) : T(a.tapa));
    m.position.set(0, e.cy, e.cz); m.scale.set(e.rx * 1.03, e.ry * 1.03, e.rz * 1.03); g.add(m);
  }
}
const CLASE = {
  lana: ['gorro_lana', 'bufanda', 'bufanda_arg', 'gorro_navidad'],
  fieltro: ['boina', 'sombrero_copa', 'sombrero_bruja', 'gorro_mago', 'gorro_gnomo', 'birrete', 'tricornio', 'sombrero_mariachi', 'capucha_dino', 'gorro_rana', 'antifaz', 'mono_gala', 'mono_gigante', 'lazo_rosa'],
  tela: ['gorra', 'gorra_reves', 'panuelo', 'corbata', 'vincha_ninja', 'mochila', 'gorro_chef', 'gorro_fiesta', 'helice', 'mascara_anonima'],
  paja: ['sombrero_paja', 'collar_hawaiano', 'corona_flores'],
  cuero: ['sombrero_vaquero', 'parche_pirata', 'collar_perro', 'collar_puas', 'carcaj', 'camara_foto', 'escudo'],
  pelaje: ['orejas_gato', 'orejas_oso', 'orejas_conejo', 'orejas_raton', 'cola_zorro', 'barba_noel', 'mochila_osito', 'cornamenta', 'orejas_ogro'],
  carton: ['corona_carton', 'pan_cabeza', 'signo_pregunta', 'alerta'],
};
const CLASE_DE = {}; for (const k in CLASE) for (const id of CLASE[k]) CLASE_DE[id] = k;
const _texAd = {};
function texAd(V, clase) {
  if (_texAd[clase]) return _texAd[clase];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  let s = 7 + clase.length * 13; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
  const ruido = (n, a0, a1, w = 1.5) => { for (let i = 0; i < n; i++) { const v = Math.floor(150 + r() * 105); g.fillStyle = `rgba(${v},${v},${v},${a0 + r() * (a1 - a0)})`; g.fillRect(r() * S, r() * S, w, w); } };
  let rep = [3, 3], bump = 1.2, rough = null;
  if (clase === 'lana') { // punto jersey: columnas de "V"
    for (let y = 0; y < S; y += 16) for (let x = 0; x < S; x += 16) { for (const sx of [-1, 1]) { const gd = g.createLinearGradient(x + 8, y, x + 8 + sx * 8, y + 16); gd.addColorStop(0, '#ffffff'); gd.addColorStop(1, '#c9c9c9'); g.fillStyle = gd; g.beginPath(); g.ellipse(x + 8 + sx * 3.6, y + 8, 3.6, 7.4, sx * 0.45, 0, 7); g.fill(); } g.fillStyle = 'rgba(90,90,90,.55)'; g.fillRect(x + 7.4, y, 1.2, 16); g.fillRect(x, y + 15.2, 16, 0.8); }
    rep = [10, 6]; bump = 2.6; rough = 0.95;
  } else if (clase === 'tela') { // sarga: diagonales finas
    for (let i = -S; i < S * 2; i += 6) { g.strokeStyle = 'rgba(120,120,120,.28)'; g.lineWidth = 2; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke(); }
    ruido(2500, 0.05, 0.18); rep = [6, 6]; bump = 0.9; rough = 0.82;
  } else if (clase === 'fieltro') { // fieltro: motas suaves y fibras
    for (let i = 0; i < 260; i++) { const v = Math.floor(205 + r() * 50); g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.arc(r() * S, r() * S, 3 + r() * 9, 0, 7); g.fill(); }
    for (let i = 0; i < 1400; i++) { const x = r() * S, y = r() * S, a = r() * 7; g.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '140,140,140'},.25)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.stroke(); }
    rep = [3, 3]; bump = 1.0; rough = 0.92;
  } else if (clase === 'paja') { // trenzado
    for (let y = 0; y < S; y += 16) for (let x = 0; x < S; x += 16) { const h = ((x + y) / 16) % 2; const gd = h ? g.createLinearGradient(x, y, x + 16, y) : g.createLinearGradient(x, y, x, y + 16); gd.addColorStop(0, '#d9d9d9'); gd.addColorStop(0.5, '#ffffff'); gd.addColorStop(1, '#bdbdbd'); g.fillStyle = gd; g.fillRect(x + 0.5, y + 0.5, 15, 15); }
    ruido(1500, 0.05, 0.2); rep = [8, 8]; bump = 2.0; rough = 0.9;
  } else if (clase === 'cuero') { // poros y arrugas finas
    for (let i = 0; i < 900; i++) { const v = Math.floor(170 + r() * 70); g.strokeStyle = `rgba(${v},${v},${v},.4)`; g.lineWidth = 1; g.beginPath(); g.arc(r() * S, r() * S, 2 + r() * 5, r() * 6, r() * 6 + 2); g.stroke(); }
    ruido(3000, 0.05, 0.2, 1.2); rep = [3, 3]; bump = 1.4; rough = 0.6;
  } else if (clase === 'pelaje') { // pelitos cortos hacia abajo
    for (let i = 0; i < 5000; i++) { const x = r() * S, y = r() * S, l = 4 + r() * 6, v = Math.floor(170 + r() * 85); g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 2, y + l); g.stroke(); }
    rep = [4, 4]; bump = 1.6; rough = 0.97;
  } else if (clase === 'metal') { // cepillado
    for (let y = 0; y < S; y++) { const v = Math.floor(215 + r() * 40); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, S, 1); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.4})`; g.fillRect(r() * S, r() * S, 20 + r() * 80, 1); }
    rep = [2, 2]; bump = 0.25;
  } else if (clase === 'carton') { // cartón corrugado
    for (let x = 0; x < S; x += 8) { const gd = g.createLinearGradient(x, 0, x + 8, 0); gd.addColorStop(0, '#e2e2e2'); gd.addColorStop(0.5, '#ffffff'); gd.addColorStop(1, '#e2e2e2'); g.fillStyle = gd; g.fillRect(x, 0, 8, S); }
    ruido(2000, 0.05, 0.2); rep = [3, 3]; bump = 1.2; rough = 0.9;
  } else { // plástico: casi liso, apenas granulado
    ruido(5000, 0.03, 0.1, 1); rep = [2, 2]; bump = 0.35;
  }
  const t = new V.CanvasTexture(c); t.wrapS = t.wrapT = V.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.colorSpace = V.SRGBColorSpace; t.anisotropy = 4;
  const b = new V.CanvasTexture(c); b.wrapS = b.wrapT = V.RepeatWrapping; b.repeat.set(rep[0], rep[1]);
  return (_texAd[clase] = { t, b, bump, rough });
}
const esBlanco = (col) => col.r > 0.9 && col.g > 0.9 && col.b > 0.9;
export function texturizarAdorno(V, id, g) {
  const base = CLASE_DE[id] || 'plastico';
  g.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
    const m = o.material; if (!m.isMeshStandardMaterial || m.map || m.userData.noTex || m.transparent || (m.emissiveIntensity > 0.3 && m.emissive && m.emissive.getHex())) return;
    let k = base;
    if (m.metalness > 0.6) k = 'metal';
    else if ((base === 'lana' || base === 'fieltro') && esBlanco(m.color) && (o.geometry.type === 'TorusGeometry' || o.geometry.type === 'SphereGeometry')) k = 'pelaje'; // pompones y ribetes
    const x = texAd(V, k); m.map = x.t; m.bumpMap = x.b; m.bumpScale = x.bump; if (x.rough != null) m.roughness = Math.max(m.roughness, x.rough); m.needsUpdate = true;
  });
}
