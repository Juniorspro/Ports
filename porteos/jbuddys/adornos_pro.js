// Adornos "pro": los más vistos rehechos con formas torneadas (perfiles suaves), alas con caída, coronas con picos,
// estampados pintados en canvas y materiales con terciopelo, satén, fieltro, oro pulido y gemas facetadas.
// Reemplaza sólo el build de cada uno (mismo id, precio y lugar). Medidas como en adornos.js: p = { h, w, wc, zf, H, zb, R, e }.
export function mejorarAdornos(K, A) {
  const { THREE: V, TP, lienzo } = K;
  const PI = Math.PI, TAU = PI * 2;
  const M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new V.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const set = (id, build) => { if (A[id]) A[id].build = build; };
  const C = (c) => new V.Color(c);
  const lisa = (m) => { m.userData.noTex = true; return m; };
  const doble = (m) => { m.side = V.DoubleSide; return m; };

  /* materiales */
  const fieltro = (c, s = 0.5) => TP(c, { roughness: 0.84, sheen: 1, sheenRoughness: 0.45, sheenColor: C(c).lerp(C('#ffffff'), s) });
  const terciopelo = (c) => TP(c, { roughness: 0.9, sheen: 1, sheenRoughness: 0.3, sheenColor: C(c).lerp(C('#ffffff'), 0.55) });
  const raso = (c) => TP(c, { roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: C(c).lerp(C('#ffffff'), 0.6) });
  const plast = (c) => TP(c, { roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1 });
  const oro = () => lisa(TP('#ffc93c', { metalness: 0.85, roughness: 0.26, clearcoat: 0.6, clearcoatRoughness: 0.1, emissive: '#6b4300', emissiveIntensity: 0.35 }));
  const plata = () => lisa(TP('#e3e8f0', { metalness: 1, roughness: 0.2, clearcoat: 0.5 }));
  const gema = (c) => lisa(TP(c, { roughness: 0.03, metalness: 0.15, clearcoat: 1, flatShading: true, emissive: c, emissiveIntensity: 0.22 }));
  const perla = () => lisa(TP('#fbf5ea', { roughness: 0.12, metalness: 0.1, clearcoat: 1, iridescence: 0.6, iridescenceIOR: 1.5 }));
  const piel = () => TP('#ffffff', { roughness: 1, sheen: 1, sheenRoughness: 0.6, sheenColor: C('#ffffff') });

  /* geometría */
  const torno = (pts, seg = 64, n = 40) => new V.LatheGeometry(new V.SplineCurve(pts.map(([r, y]) => new V.Vector2(Math.max(1e-4, r), y))).getPoints(n), seg);
  const deformar = (geo, f) => { const a = geo.attributes.position, v = new V.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); f(v); a.setXYZ(i, v.x, v.y, v.z); } a.needsUpdate = true; geo.computeVertexNormals(); return geo; };
  const banda = (r0, r1, y0, y1, mat) => M(torno([[r0, y0], [r1, y1]], 72, 2), doble(mat));
  const ala = (r0, r1, f, mat, borde = 0, matB = null) => { // ala de sombrero: f(x, z, d) = altura (d: 0 en la copa, 1 en el borde)
    const g = new V.Group(), geo = new V.RingGeometry(r0, r1, 112, 8); geo.rotateX(-PI / 2);
    deformar(geo, (v) => { const d = Math.max(0, Math.min(1, (Math.hypot(v.x, v.z) - r0) / (r1 - r0))); v.y += f(v.x, v.z, d); });
    g.add(M(geo, doble(mat)));
    if (borde) { const pts = []; for (let i = 0; i < 140; i++) { const a = (i / 140) * TAU, x = Math.cos(a) * r1, z = Math.sin(a) * r1; pts.push(new V.Vector3(x, f(x, z, 1), z)); } g.add(M(new V.TubeGeometry(new V.CatmullRomCurve3(pts, true), 180, borde, 8, true), matB || mat)); }
    return g;
  };
  const inst = (geo, mat, fs) => { const m = new V.InstancedMesh(geo, mat, fs.length), o = new V.Object3D(); fs.forEach((f, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); f(o, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); return m; };
  const mono = (s, mat) => { const g = new V.Group(); for (const sx of [-1, 1]) { const l = M(new V.TorusGeometry(s, s * 0.3, 10, 26), mat, sx * s * 0.95, 0, 0); l.scale.set(1.15, 0.62, 0.42); l.rotation.z = sx * 0.22; g.add(l); const c = M(new V.BoxGeometry(s * 0.42, s * 1.5, s * 0.1), mat, sx * s * 0.38, -s * 1.0, 0); c.rotation.z = sx * 0.32; g.add(c); } g.add(M(new V.SphereGeometry(s * 0.36, 14, 10), mat)); return g; };
  const hebilla = (s, mat) => { const m = M(new V.TorusGeometry(s, s * 0.22, 6, 4), mat); m.rotation.z = PI / 4; m.scale.set(1, 1.25, 1); return m; }; // hebilla cuadrada
  const estrella3d = (s, prof, mat) => { const h = new V.Shape(); for (let i = 0; i <= 10; i++) { const a = PI / 2 + (i / 10) * TAU, r = i % 2 ? s * 0.45 : s; if (i) h.lineTo(Math.cos(a) * r, Math.sin(a) * r); else h.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new V.ExtrudeGeometry(h, { depth: prof, bevelEnabled: true, bevelSize: prof * 0.5, bevelThickness: prof * 0.5, bevelSegments: 2 }); g.center(); return M(g, mat); };
  const E = (p) => p.e || { rx: p.w * 0.55, ry: p.h * 0.5, rz: p.w * 0.55, cy: -p.h * 0.5, cz: 0 };
  const casquete = (p, mat, ang = 1.2, inf = 1.04) => { const e = E(p), m = M(new V.SphereGeometry(1, 40, 20, 0, TAU, 0, ang), mat, 0, e.cy, e.cz); m.scale.set(e.rx * inf, e.ry * inf, e.rz * inf); return m; };
  const anilloE = (p, y, inf, tubo, mat) => { const e = E(p), t = Math.min(0.97, Math.abs((y - e.cy) / e.ry)), f = Math.sqrt(1 - t * t), pts = []; for (let i = 0; i < 64; i++) { const a = (i / 64) * TAU; pts.push(new V.Vector3(Math.cos(a) * e.rx * f * inf, y, e.cz + Math.sin(a) * e.rz * f * inf)); } return M(new V.TubeGeometry(new V.CatmullRomCurve3(pts, true), 96, tubo, 8, true), mat); };
  const arcoE = (p, inf, tubo, mat, plano = 'yz', a0 = 0.15, a1 = PI - 0.15) => { const e = E(p), pts = []; for (let i = 0; i <= 40; i++) { const a = a0 + (i / 40) * (a1 - a0), c = Math.cos(a), s = Math.sin(a); pts.push(plano === 'yz' ? new V.Vector3(0, e.cy + s * e.ry * inf, e.cz + c * e.rz * inf) : new V.Vector3(c * e.rx * inf, e.cy + s * e.ry * inf, e.cz)); } return M(new V.TubeGeometry(new V.CatmullRomCurve3(pts), 60, tubo, 8, false), mat); };

  /* estampados (canvas, se cachean) */
  const _pat = {};
  const patron = (k, w, h, fn, rep = [1, 1]) => { if (!_pat[k]) { const t = lienzo(w, h, fn); t.wrapS = t.wrapT = V.RepeatWrapping; t.repeat.set(rep[0], rep[1]); _pat[k] = t; } return _pat[k]; };
  const estrellaPath = (c, x, y, R, r = R * 0.45, n = 5, rot = 0) => { c.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = rot - PI / 2 + (i * PI) / n, q = i % 2 ? r : R; if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
  const texEstrellas = () => patron('estrellas', 256, 256, (c, w, h) => {
    c.fillStyle = '#3a2f9c'; c.fillRect(0, 0, w, h); const r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9);
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 3 ? '#ffd65a' : '#fff3b8'; estrellaPath(c, 20 + r() * 216, 20 + r() * 216, 10 + r() * 10); c.fill(); }
    for (let i = 0; i < 3; i++) { const x = 40 + r() * 180, y = 40 + r() * 180; c.fillStyle = '#e9edff'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.fillStyle = '#3a2f9c'; c.beginPath(); c.arc(x + 7, y - 4, 12, 0, 7); c.fill(); }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(r() * w, r() * h, 2, 2); }
  }, [5, 3]);
  const texBordado = () => patron('bordado', 512, 64, (c, w, h) => {
    c.fillStyle = '#b8282f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd24a'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, x % 32 ? 14 : 4); c.stroke(); c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, x % 32 ? 50 : 60); c.stroke();
    for (let x = 16; x < w; x += 64) { for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; c.fillStyle = k % 2 ? '#ffffff' : '#7fd06a'; c.beginPath(); c.ellipse(x + Math.cos(a) * 8, 32 + Math.sin(a) * 8, 6, 3.5, a, 0, 7); c.fill(); } c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(x, 32, 4, 0, 7); c.fill(); c.fillStyle = '#2f9a5a'; c.beginPath(); c.ellipse(x + 30, 32, 8, 3, 0.5, 0, 7); c.fill(); }
  }, [6, 1]);
  const texAlaMariachi = (cb) => patron('ala_mariachi', 512, 512, (c, w, h) => {
    const cx = w / 2, cy = h / 2, R = w / 2; c.fillStyle = cb; c.fillRect(0, 0, w, h);
    const aro = (f, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(cx, cy, R * f, 0, 7); c.stroke(); };
    aro(0.97, '#b8282f', 14); aro(0.9, '#ffd24a', 4);
    c.strokeStyle = '#ffd24a'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 96; i++) { const a = (i / 96) * TAU, rr = R * (i % 2 ? 0.76 : 0.82); c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.stroke();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, x = cx + Math.cos(a) * R * 0.62, y = cy + Math.sin(a) * R * 0.62; for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU; c.fillStyle = i % 2 ? '#ffffff' : '#ff7a9a'; c.beginPath(); c.ellipse(x + Math.cos(b) * 7, y + Math.sin(b) * 7, 6, 3.5, b, 0, 7); c.fill(); } c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
    aro(0.5, '#b8282f', 6);
  });
  const texCarton = () => patron('carton', 512, 128, (c, w, h) => {
    c.fillStyle = '#ffd64a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { c.fillStyle = 'rgba(160,110,20,.07)'; c.fillRect(x, 0, 2, h); }
    const cray = (col, fn) => { c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); fn(); c.stroke(); };
    cray('#e84a5f', () => estrellaPath(c, 60, 80, 22)); cray('#3c8cff', () => { c.moveTo(150, 90); c.bezierCurveTo(150, 60, 190, 60, 190, 90); c.bezierCurveTo(190, 60, 230, 60, 230, 90); c.lineTo(190, 118); c.closePath(); });
    cray('#2fa84f', () => { for (let x = 270; x < 360; x += 12) c.lineTo(x, x % 24 ? 70 : 100); }); cray('#9b59d0', () => estrellaPath(c, 410, 84, 20)); cray('#ff8a2a', () => { c.arc(475, 84, 18, 0, 6.3); });
  }, [1, 1]);
  const texFiesta = () => patron('fiesta', 256, 256, (c, w, h) => {
    c.fillStyle = '#ff7fb7'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; for (let i = -w; i < w * 2; i += 64) { c.save(); c.translate(i, 0); c.rotate(0.5); c.fillRect(0, -50, 22, h * 2); c.restore(); }
    const cols = ['#ffe27a', '#8ad3ff', '#7be08f']; for (let i = 0; i < 18; i++) { c.fillStyle = cols[i % 3]; c.beginPath(); c.arc((i * 53) % w + 10, (i * 97) % h + 10, 9, 0, 7); c.fill(); }
  }, [3, 2]);
  const texLana = (a, b) => patron('lana' + a + b, 256, 256, (c, w, h) => { // punto jersey con rayas y una franja de copos
    for (let y = 0; y < h; y += 16) { const fila = y / 16, col = fila >= 6 && fila <= 9 ? b : fila % 4 < 2 ? a : '#ffffff'; for (let x = 0; x < w; x += 16) for (const sx of [-1, 1]) { const gd = c.createLinearGradient(x, y, x, y + 16); gd.addColorStop(0, col); gd.addColorStop(1, C(col).multiplyScalar(0.78).getStyle()); c.fillStyle = gd; c.beginPath(); c.ellipse(x + 8 + sx * 3.6, y + 8, 3.8, 7.6, sx * 0.45, 0, 7); c.fill(); } }
    c.fillStyle = '#ffffff'; for (let x = 24; x < w; x += 48) { for (let k = 0; k < 6; k++) { c.save(); c.translate(x, 128); c.rotate((k / 6) * TAU); c.fillRect(-2, 0, 4, 22); c.restore(); } }
  }, [6, 1]);
  const texPluma = (base, punta) => patron('pluma' + base + punta, 64, 256, (c, w, h) => {
    const gd = c.createLinearGradient(0, h, 0, 0); gd.addColorStop(0, base); gd.addColorStop(0.75, base); gd.addColorStop(1, punta); c.fillStyle = gd; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 1; for (let y = 0; y < h; y += 5) { c.beginPath(); c.moveTo(w / 2, y + 6); c.lineTo(0, y - 10); c.moveTo(w / 2, y + 6); c.lineTo(w, y - 10); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(w / 2 - 1.5, 0, 3, h); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(w / 2 + 1.5, 0, 1, h);
  });
  const texMariposa = (k, c1, c2) => patron('mariposa' + k, 256, 256, (c, w, h) => {
    const gd = c.createRadialGradient(0, h, 10, 0, h, w * 1.3); gd.addColorStop(0, c1); gd.addColorStop(0.7, c2); gd.addColorStop(1, '#2a1b3d'); c.fillStyle = gd; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(30,15,40,.75)'; c.lineWidth = 3; for (let i = 0; i < 7; i++) { const a = -0.1 - (i / 6) * 1.4; c.beginPath(); c.moveTo(0, h); c.quadraticCurveTo(Math.cos(a) * w * 0.5, h + Math.sin(a) * h * 0.5, Math.cos(a) * w * 1.2, h + Math.sin(a) * h * 1.2); c.stroke(); }
    c.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) { const a = -0.05 - (i / 8) * 1.45; c.beginPath(); c.arc(Math.cos(a) * w * 0.88, h + Math.sin(a) * h * 0.88, 6, 0, 7); c.fill(); }
    c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(w * 0.52, h * 0.42, 22, 0, 7); c.fill(); c.fillStyle = '#2a1b3d'; c.beginPath(); c.arc(w * 0.52, h * 0.42, 12, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w * 0.5, h * 0.4, 4, 0, 7); c.fill();
  });
  const texMembrana = (k, c1, c2) => patron('membrana' + k, 256, 256, (c, w, h) => {
    const gd = c.createLinearGradient(0, 0, w, h); gd.addColorStop(0, c1); gd.addColorStop(1, c2); c.fillStyle = gd; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1.5; for (let i = 0; i < 40; i++) { let x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (Math.random() - 0.5) * 30; y += Math.random() * 20; c.lineTo(x, y); } c.stroke(); }
  });
  const conUV = (geo) => { geo.computeBoundingBox(); const b = geo.boundingBox, a = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < a.count; i++) uv.setXY(i, (a.getX(i) - b.min.x) / (b.max.x - b.min.x || 1), (a.getY(i) - b.min.y) / (b.max.y - b.min.y || 1)); uv.needsUpdate = true; return geo; };

  /* ================= SOMBREROS ================= */
  set('sombrero_copa', (p, g) => {
    const R = 0.4 * p.w, H = p.h * 0.72, col = '#26212f';
    g.add(M(torno([[R * 0.98, 0], [R * 0.955, H * 0.35], [R * 0.985, H * 0.75], [R * 1.05, H * 0.975], [R * 0.88, H * 1.012], [R * 0.3, H * 1.02], [1e-4, H * 1.02]]), fieltro(col, 0.42)));
    g.add(ala(R * 0.96, R * 1.66, (x, z, d) => p.h * 0.14 * Math.pow(Math.abs(x) / (R * 1.66), 3) - p.h * 0.012 * d, fieltro(col, 0.42), p.h * 0.016, raso('#3a3346')));
    g.add(banda(R * 1.013, R * 1.0, p.h * 0.004, H * 0.24, raso('#d8306a')));
    const b = mono(p.w * 0.065, raso('#d8306a')); b.position.set(R * 1.03, H * 0.12, 0); b.rotation.y = PI / 2; g.add(b);
  });
  set('sombrero_vaquero', (p, g) => {
    const R = 0.44 * p.w, H = p.h * 0.52, col = '#b9793d', r1 = R * 2.05;
    const copa = torno([[R, 0], [R * 0.97, H * 0.45], [R * 0.9, H * 0.82], [R * 0.62, H * 0.98], [1e-4, H * 0.94]]);
    deformar(copa, (v) => { const t = Math.max(0, (v.y - H * 0.55) / (H * 0.45)); v.y -= H * 0.24 * t * Math.exp(-((v.x / (R * 0.42)) ** 2)); v.x *= 1 - 0.17 * t * Math.max(0, v.z / R); });
    g.add(M(copa, fieltro(col, 0.32)));
    g.add(ala(R * 0.96, r1, (x, z, d) => p.h * 0.34 * Math.pow(Math.abs(x) / r1, 3.2) - p.h * 0.06 * (z / r1) ** 2 * d, fieltro(col, 0.32), p.h * 0.018, TP('#8a5226', { roughness: 0.6 })));
    const tr = patron('trenza', 256, 32, (c, w, h) => { c.fillStyle = '#4a2a14'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = '#7a4a24'; c.beginPath(); c.moveTo(x, 4); c.lineTo(x + 12, 16); c.lineTo(x, 28); c.lineTo(x + 6, 16); c.closePath(); c.fill(); } }, [8, 1]);
    g.add(banda(R * 1.013, R * 0.995, p.h * 0.004, H * 0.2, TP('#ffffff', { map: tr, roughness: 0.55, clearcoat: 0.3 })));
    const ch = new V.Group(); ch.position.set(Math.cos(1.0) * R * 1.03, H * 0.1, Math.sin(1.0) * R * 1.03); ch.rotation.y = PI / 2 - 1.0; g.add(ch);
    ch.add(M(new V.CylinderGeometry(p.w * 0.07, p.w * 0.07, p.w * 0.02, 24).rotateX(PI / 2), plata())); const e = estrella3d(p.w * 0.05, p.w * 0.01, oro()); e.position.z = p.w * 0.015; ch.add(e);
  });
  set('sombrero_mariachi', (p, g) => {
    const R = 0.4 * p.w, H = p.h * 0.85, col = '#ecc96e', r1 = R * 2.9;
    g.add(M(torno([[R, 0], [R * 0.95, H * 0.35], [R * 0.78, H * 0.72], [R * 0.46, H * 0.95], [1e-4, H * 1.0]]), fieltro(col, 0.4)));
    g.add(banda(R * 1.013, R * 0.955, p.h * 0.004, H * 0.3, TP('#ffffff', { map: texBordado(), roughness: 0.6 })));
    const fb = (x, z, d) => p.h * 0.34 * Math.pow(Math.max(0, d - 0.5) / 0.5, 2);
    g.add(ala(R * 0.96, r1, fb, TP('#ffffff', { map: texAlaMariachi(col), roughness: 0.7, sheen: 0.6, sheenColor: C('#fff3c4') }), p.h * 0.034, raso('#c0392b')));
    g.add(inst(new V.SphereGeometry(p.w * 0.055, 12, 10), raso('#e0353d'), Array.from({ length: 12 }, (_, i) => (o) => { const a = (i / 12) * TAU, x = Math.cos(a) * r1, z = Math.sin(a) * r1; o.position.set(x, fb(x, z, 1) - p.h * 0.07, z); })));
  });
  set('sombrero_paja', (p, g, an) => {
    const R = 0.42 * p.w, H = p.h * 0.42, col = '#ecc979', r1 = R * 1.95;
    g.add(M(torno([[R, 0], [R * 0.98, H * 0.5], [R * 0.86, H * 0.88], [R * 0.5, H * 1.0], [1e-4, H * 1.02]]), TP(col, { roughness: 0.85 })));
    g.add(ala(R * 0.96, r1, (x, z, d) => p.h * 0.035 * Math.sin(Math.atan2(z, x) * 3) * d - p.h * 0.045 * d * d, TP(col, { roughness: 0.85 }), p.h * 0.013, TP('#d6b25c', { roughness: 0.8 })));
    g.add(banda(R * 1.013, R * 0.99, p.h * 0.004, H * 0.32, raso('#d93a3a')));
    const c = new V.Group(); c.position.set(0, H * 0.16, -R * 1.02); g.add(c); for (const s of [-1, 1]) { const t = M(new V.BoxGeometry(p.w * 0.09, p.h * 0.42, p.w * 0.012), raso('#d93a3a'), s * p.w * 0.05, -p.h * 0.21, 0); t.rotation.z = s * 0.18; c.add(t); }
    an.push({ obj: c, f: (t, o) => { o.rotation.x = -0.25 + Math.sin(t * 2.2) * 0.12; } });
  });
  set('sombrero_bruja', (p, g) => {
    const R = 0.45 * p.w, H = p.h * 1.15, col = '#2b2140';
    const cono = torno([[R, 0], [R * 0.82, H * 0.25], [R * 0.52, H * 0.55], [R * 0.22, H * 0.85], [R * 0.04, H * 0.99], [1e-4, H]], 48, 50);
    deformar(cono, (v) => { const t = Math.max(0, v.y / H - 0.45) / 0.55; v.x += R * 0.95 * t * t; v.y -= H * 0.2 * t * t * t; const k = 1 + 0.05 * Math.sin(v.y * 30 / p.h) * t; v.z *= k; });
    g.add(M(cono, fieltro(col, 0.55)));
    g.add(ala(R * 0.96, R * 2.15, (x, z, d) => p.h * 0.06 * Math.sin(Math.atan2(z, x) * 3 + 0.7) * d * d + p.h * 0.025 * d, fieltro(col, 0.55), p.h * 0.012));
    g.add(banda(R * 1.013, R * 0.9, p.h * 0.004, H * 0.13, raso('#8f4dff')));
    const hb = hebilla(p.w * 0.07, oro()); hb.position.set(0, H * 0.065, R * 0.99); g.add(hb);
    const e1 = estrella3d(p.w * 0.06, p.w * 0.012, oro()); e1.position.set(R * 0.35, H * 0.42, R * 0.42); e1.rotation.y = 0.6; g.add(e1);
  });
  set('gorro_mago', (p, g) => {
    const R = 0.42 * p.w, H = p.h * 1.25;
    const cono = torno([[R, 0], [R * 0.78, H * 0.3], [R * 0.48, H * 0.6], [R * 0.18, H * 0.88], [1e-4, H]], 48, 40);
    deformar(cono, (v) => { const t = Math.max(0, v.y / H - 0.55) / 0.45; v.z -= R * 0.65 * t * t; });
    g.add(M(cono, TP('#ffffff', { map: texEstrellas(), roughness: 0.7, sheen: 0.8, sheenColor: C('#a99bff') })));
    g.add(ala(R * 0.96, R * 1.85, (x, z, d) => -p.h * 0.03 * d * d, fieltro('#3a2f9c', 0.5), p.h * 0.016, oro()));
    g.add(banda(R * 1.013, R * 0.93, p.h * 0.004, H * 0.07, oro()));
    const pu = estrella3d(p.w * 0.07, p.w * 0.015, oro()); pu.position.set(0, H * 0.985, -R * 0.65); g.add(pu);
  });
  set('gorro_navidad', (p, g, an) => {
    const R = 0.46 * p.w, H = p.h * 1.0;
    const cono = torno([[R, 0], [R * 0.8, H * 0.3], [R * 0.46, H * 0.65], [R * 0.13, H * 0.93], [1e-4, H]], 48, 40);
    deformar(cono, (v) => { const t = v.y / H; v.x += R * 1.35 * t * t; v.y -= H * 0.42 * t * t * t; });
    g.add(M(cono, terciopelo('#d42a33')));
    const b = M(new V.TorusGeometry(R * 1.02, p.h * 0.11, 16, 56), piel(), 0, p.h * 0.05, 0); b.rotation.x = PI / 2; g.add(b);
    const pom = M(new V.SphereGeometry(p.w * 0.14, 20, 16), piel(), R * 1.35, H * 0.58, 0); g.add(pom);
    an.push({ obj: pom, f: (t, o) => { o.position.y = H * 0.58 + Math.sin(t * 3) * p.h * 0.012; } });
  });
  set('gorro_gnomo', (p, g) => {
    const R = 0.46 * p.w, H = p.h * 1.35;
    const cono = torno([[R, 0], [R * 0.82, H * 0.3], [R * 0.5, H * 0.65], [R * 0.15, H * 0.93], [1e-4, H]], 48, 40);
    deformar(cono, (v) => { const t = v.y / H; v.z -= R * 1.1 * t * t; v.y -= H * 0.2 * t * t * t; });
    g.add(M(cono, fieltro('#c53b3b', 0.45)));
    g.add(banda(R * 1.013, R * 0.9, p.h * 0.004, H * 0.11, TP('#6b4226', { roughness: 0.55, clearcoat: 0.3 })));
    const hb = hebilla(p.w * 0.075, oro()); hb.position.set(0, H * 0.055, R * 1.0); g.add(hb);
  });
  set('gorro_chef', (p, g) => {
    const R = 0.39 * p.w, H = p.h * 0.42, alg = TP('#ffffff', { roughness: 0.9, sheen: 0.7, sheenColor: C('#ffffff') });
    const base = torno([[R, 0], [R * 1.02, H * 0.5], [R * 1.12, H]], 72, 12);
    deformar(base, (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.05 * Math.sin(a * 16) * (v.y / H); v.x *= k; v.z *= k; });
    g.add(M(base, alg));
    const top = new V.SphereGeometry(R * 1.4, 48, 28); deformar(top, (v) => { const a = Math.atan2(v.z, v.x), q = Math.max(0, v.y / (R * 1.4)), k = 1 + 0.09 * Math.sin(a * 6) * q; v.x *= k; v.z *= k; v.y *= 0.55; });
    g.add(M(top, alg, 0, H + R * 0.22, 0));
    g.add(banda(R * 1.03, R * 1.04, p.h * 0.004, H * 0.2, TP('#f1f1f1', { roughness: 0.8 })));
  });
  set('boina', (p, g) => {
    const R = 0.5 * p.w, col = '#2f2a3a', b = new V.Group(); b.rotation.z = -0.22; b.position.x = p.w * 0.05; g.add(b);
    b.add(M(torno([[R * 0.9, 0], [R * 1.22, p.h * 0.07], [R * 1.18, p.h * 0.15], [R * 0.6, p.h * 0.22], [1e-4, p.h * 0.23]], 64, 30), fieltro(col, 0.5)));
    b.add(M(new V.TorusGeometry(R * 0.9, p.h * 0.018, 8, 48).rotateX(PI / 2), TP('#1b1822', { roughness: 0.6 })));
    b.add(M(new V.CylinderGeometry(p.w * 0.012, p.w * 0.022, p.h * 0.07, 10), fieltro(col, 0.5), 0, p.h * 0.26, 0));
  });
  set('tricornio', (p, g) => {
    const R = 0.45 * p.w, r1 = R * 1.78, col = '#232028';
    g.add(M(torno([[R, 0], [R * 0.98, p.h * 0.2], [R * 0.85, p.h * 0.36], [R * 0.4, p.h * 0.43], [1e-4, p.h * 0.44]]), fieltro(col, 0.4)));
    const f = (x, z, d) => { const a = Math.atan2(z, x), u = 1 - 0.75 * Math.pow(Math.max(0, Math.cos(3 * (a - PI / 2))), 6); return p.h * 0.46 * Math.pow(d, 1.4) * u; };
    g.add(ala(R * 0.96, r1, f, fieltro(col, 0.4), p.h * 0.016, oro()));
    const pl = new V.Shape(); pl.moveTo(0, 0); pl.quadraticCurveTo(p.w * 0.16, p.h * 0.2, p.w * 0.05, p.h * 0.62); pl.quadraticCurveTo(-p.w * 0.1, p.h * 0.3, 0, 0);
    const pg = conUV(new V.ShapeGeometry(pl, 16)), pm = M(pg, doble(TP('#ffffff', { map: texPluma('#ffffff', '#ffe6ef'), roughness: 0.9, sheen: 1, sheenColor: C('#ffffff') })), -R * 0.95, p.h * 0.18, -R * 0.2);
    pm.rotation.set(0, -0.9, 0.5); g.add(pm);
  });

  /* ================= CORONAS ================= */
  const coronaBase = (p, g, matBanda, picos, alto, picoFn) => {
    const R = 0.34 * p.w, H = p.h * alto;
    const geo = torno([[R, 0], [R * 1.03, H * 0.25], [R * 1.12, H * 0.55], [R * 1.2, H]], 128, 30);
    deformar(geo, (v) => { const a = Math.atan2(v.z, v.x), pk = picoFn(a); if (v.y > H * 0.35) v.y = H * 0.35 + (v.y - H * 0.35) * (0.45 + 0.85 * pk); });
    g.add(M(geo, doble(matBanda)));
    const tips = []; for (let i = 0; i < picos; i++) { const a = (i / picos) * TAU; tips.push([Math.cos(a) * R * 1.2, H * 0.35 + H * 0.65 * 1.3, Math.sin(a) * R * 1.2, a]); }
    return { R, H, tips };
  };
  set('corona', (p, g) => {
    const n = 8, { R, H, tips } = coronaBase(p, g, oro(), n, 0.36, (a) => Math.pow(Math.max(0, Math.cos(a * n)), 3));
    g.add(M(new V.TorusGeometry(R * 1.005, p.h * 0.026, 10, 64).rotateX(PI / 2), oro())); g.add(M(new V.TorusGeometry(R * 1.075, p.h * 0.02, 10, 64).rotateX(PI / 2), oro(), 0, H * 0.35, 0));
    g.add(inst(new V.SphereGeometry(p.w * 0.038, 14, 10), perla(), tips.map(([x, y, z]) => (o) => o.position.set(x, y + p.w * 0.02, z))));
    const cols = ['#e3263a', '#2a6cf0', '#22b36b', '#e3263a', '#2a6cf0', '#22b36b', '#e3263a', '#2a6cf0'];
    cols.forEach((c, i) => { const a = (i / n) * TAU, m = M(new V.OctahedronGeometry(p.w * 0.045), gema(c), Math.cos(a) * R * 1.06, H * 0.18, Math.sin(a) * R * 1.06); m.lookAt(Math.cos(a) * R * 3, H * 0.18, Math.sin(a) * R * 3); m.scale.set(1, 1.3, 0.55); g.add(m); });
    const v = M(new V.SphereGeometry(R * 1.0, 32, 16, 0, TAU, 0, PI / 2), terciopelo('#9e1530')); v.scale.y = 1.05; g.add(v);
  });
  set('corona_cristal', (p, g) => {
    const hielo = lisa(TP('#bfeaff', { roughness: 0.04, metalness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82, iridescence: 0.8, flatShading: true, emissive: '#7fd0ff', emissiveIntensity: 0.12 }));
    const n = 7, { tips } = coronaBase(p, g, hielo, n, 0.3, (a) => Math.pow(Math.max(0, Math.cos(a * n)), 2));
    const cr = new V.CylinderGeometry(p.w * 0.04, p.w * 0.05, p.h * 0.09, 6); cr.translate(0, p.h * 0.045, 0); const pu = new V.ConeGeometry(p.w * 0.04, p.h * 0.07, 6); pu.translate(0, p.h * 0.125, 0);
    for (const [geo] of [[cr], [pu]]) g.add(inst(geo, hielo, tips.flatMap(([x, y, z, a]) => [(o) => { o.position.set(x, y - p.h * 0.12, z); o.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }, (o) => { o.position.set(x * 0.9, y - p.h * 0.2, z * 0.9); o.rotation.set(Math.sin(a) * 0.5, 0.5, -Math.cos(a) * 0.5); o.scale.setScalar(0.6); }])));
  });
  set('corona_arcoiris', (p, g) => {
    const n = 7, cols = ['#ff5a5a', '#ff9a3d', '#ffd23f', '#5ed17a', '#4ea8ff', '#8f76e0', '#ff7fb7'];
    const { R, H, tips } = coronaBase(p, g, TP('#ffffff', { roughness: 0.2, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.6 }), n, 0.36, (a) => Math.pow(Math.max(0, Math.cos(a * n)), 3));
    tips.forEach(([x, y, z], i) => g.add(M(new V.IcosahedronGeometry(p.w * 0.05, 0), gema(cols[i]), x, y, z)));
    g.add(M(new V.TorusGeometry(R * 1.005, p.h * 0.026, 10, 64).rotateX(PI / 2), oro()));
  });
  set('corona_carton', (p, g) => {
    const n = 7, { R } = coronaBase(p, g, TP('#ffffff', { map: texCarton(), roughness: 0.92 }), n, 0.36, (a) => { const u = ((a * n) / TAU) % 1, q = u < 0 ? u + 1 : u; return 1 - Math.abs(q * 2 - 1); });
    g.rotation.z = 0.06; const cinta = M(new V.PlaneGeometry(p.w * 0.16, p.h * 0.07), doble(TP('#f3ecd8', { roughness: 0.6, transparent: true, opacity: 0.85 })), 0, p.h * 0.06, R * 1.04); cinta.rotation.z = 0.5; g.add(cinta);
  });
  set('tiara', (p, g) => {
    const e = E(p), y = Math.max(-p.h * 0.2, e.cy + e.ry * 0.62), t = Math.min(0.97, Math.abs((y - e.cy) / e.ry)), f = Math.sqrt(1 - t * t), rx = e.rx * f * 1.04, rz = e.rz * f * 1.04;
    const ti = new V.Group(); ti.position.set(0, y, e.cz); ti.rotation.x = -0.28; g.add(ti); const pl = plata();
    const pt = (a, h = 0) => new V.Vector3(Math.cos(a) * rx, h, Math.sin(a) * rz);
    const arco = (fn, n = 40) => new V.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => fn(i / n)));
    ti.add(M(new V.TubeGeometry(arco((u) => pt(PI / 2 - 1.15 + u * 2.3)), 80, p.w * 0.016, 8), pl));
    ti.add(M(new V.TubeGeometry(arco((u) => { const a = PI / 2 - 1.0 + u * 2.0, h = p.h * (0.05 + 0.07 * Math.pow(Math.sin(u * PI), 3)) + p.h * 0.03 * Math.sin(u * PI * 9); return pt(a, h); }, 120), 200, p.w * 0.009, 6), pl));
    const cora = new V.Shape(), s = p.w * 0.07; cora.moveTo(0, -s); cora.bezierCurveTo(-s * 1.4, 0, -s * 0.6, s * 1.1, 0, s * 0.45); cora.bezierCurveTo(s * 0.6, s * 1.1, s * 1.4, 0, 0, -s);
    const c = M(new V.TubeGeometry(new V.CatmullRomCurve3(cora.getPoints(30).map((q) => new V.Vector3(q.x, q.y, 0)), true), 60, p.w * 0.008, 6, true), pl); const fr = pt(PI / 2, p.h * 0.17); c.position.copy(fr); ti.add(c);
    const gm = M(new V.OctahedronGeometry(p.w * 0.045), gema('#ff4f9a'), fr.x, fr.y, fr.z + p.w * 0.005); gm.scale.set(1, 1.25, 0.55); ti.add(gm);
    ti.add(inst(new V.OctahedronGeometry(p.w * 0.018), gema('#dff6ff'), Array.from({ length: 10 }, (_, i) => (o) => { const u = (i + 0.5) / 10, a = PI / 2 - 1.0 + u * 2.0; o.position.copy(pt(a, p.h * (0.05 + 0.07 * Math.pow(Math.sin(u * PI), 3)) + p.h * 0.03 * Math.sin(u * PI * 9))); })));
  });
  set('birrete', (p, g, an) => {
    const e = E(p), col = '#1d1a26'; g.add(casquete(p, fieltro(col, 0.35), 1.05, 1.05));
    const top = e.cy + e.ry * 1.05, s = p.w * 1.05, sh = new V.Shape(); sh.moveTo(-s / 2, -s / 2); sh.lineTo(s / 2, -s / 2); sh.lineTo(s / 2, s / 2); sh.lineTo(-s / 2, s / 2); sh.closePath();
    const tab = new V.ExtrudeGeometry(sh, { depth: p.h * 0.03, bevelEnabled: true, bevelSize: p.h * 0.012, bevelThickness: p.h * 0.012, bevelSegments: 2 }); tab.rotateX(-PI / 2); tab.rotateY(PI / 4);
    g.add(M(tab, fieltro(col, 0.35), 0, top - p.h * 0.02, e.cz)); g.add(M(new V.SphereGeometry(p.w * 0.04, 12, 10), oro(), 0, top + p.h * 0.03, e.cz));
    const bo = new V.Group(); bo.position.set(0, top + p.h * 0.03, e.cz); g.add(bo); const hilo = oro();
    bo.add(M(new V.TubeGeometry(new V.CatmullRomCurve3([new V.Vector3(0, 0, 0), new V.Vector3(s * 0.3, p.h * 0.01, 0), new V.Vector3(s * 0.62, -p.h * 0.02, 0)]), 20, p.w * 0.008, 6), hilo));
    const bor = new V.Group(); bor.position.set(s * 0.62, -p.h * 0.02, 0); bo.add(bor); bor.add(M(new V.SphereGeometry(p.w * 0.03, 10, 8), hilo)); bor.add(M(new V.CylinderGeometry(p.w * 0.018, p.w * 0.045, p.h * 0.25, 12, 1, true), doble(TP('#ffd34a', { map: patron('flecos', 64, 64, (c, w, h) => { c.fillStyle = '#ffd34a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c99a1a'; for (let x = 0; x < w; x += 4) c.fillRect(x, 0, 1, h); }), roughness: 0.5, metalness: 0.4 })), 0, -p.h * 0.14, 0));
    an.push({ obj: bor, f: (t, o) => { o.rotation.z = Math.sin(t * 2.4) * 0.15; o.rotation.x = Math.sin(t * 1.7) * 0.1; } });
  });

  /* ================= CASCOS Y GORROS DE CABEZA ================= */
  set('casco_vikingo', (p, g) => {
    const e = E(p), acero = TP('#aab3be', { metalness: 0.9, roughness: 0.32 }), bronce = lisa(TP('#c79b3b', { metalness: 0.95, roughness: 0.28 })), ang = 1.25, inf = 1.06;
    g.add(casquete(p, acero, ang, inf));
    const yb = e.cy + Math.cos(ang) * e.ry * inf; g.add(anilloE(p, yb + p.h * 0.02, inf * 1.01, p.h * 0.04, bronce));
    g.add(arcoE(p, inf * 1.01, p.h * 0.028, bronce, 'yz', PI / 2 - ang + 0.05, PI / 2 + ang - 0.05)); g.add(arcoE(p, inf * 1.01, p.h * 0.028, bronce, 'xy', PI / 2 - ang + 0.05, PI / 2 + ang - 0.05));
    g.add(inst(new V.SphereGeometry(p.h * 0.022, 8, 6), bronce, Array.from({ length: 16 }, (_, i) => (o) => { const a = (i / 16) * TAU, t = Math.min(0.97, Math.abs((yb + p.h * 0.02 - e.cy) / e.ry)), f = Math.sqrt(1 - t * t); o.position.set(Math.cos(a) * e.rx * f * inf * 1.05, yb + p.h * 0.02, e.cz + Math.sin(a) * e.rz * f * inf * 1.05); })));
    const nz = M(new V.BoxGeometry(p.wc * 0.09, p.h * 0.26, p.h * 0.03), bronce, 0, yb - p.h * 0.08, e.cz + e.rz * Math.sin(ang) * inf * 1.03); nz.rotation.x = -0.12; g.add(nz);
    const marfil = TP('#ffffff', { map: patron('cuerno', 64, 256, (c, w, h) => { c.fillStyle = '#f3e6c8'; c.fillRect(0, 0, w, h); for (let y = 30; y < h; y += 40) { c.fillStyle = '#b98d5a'; c.fillRect(0, y, w, 6); } const gd = c.createLinearGradient(0, 0, 0, h); gd.addColorStop(0, 'rgba(120,80,40,.35)'); gd.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gd; c.fillRect(0, 0, w, h); }), roughness: 0.45, clearcoat: 0.5 });
    for (const s of [-1, 1]) {
      const L = p.h * 0.55, cg = new V.ConeGeometry(p.w * 0.11, L, 20, 16); cg.translate(0, L / 2, 0);
      deformar(cg, (v) => { const t = v.y / L; v.x -= t * t * L * 0.5; v.y *= 0.9; });
      const h = M(cg, marfil, s * e.rx * 0.98, e.cy + e.ry * 0.42, e.cz); h.rotation.z = -s * 1.15; h.scale.x = s; g.add(h);
    }
  });
  set('casco_obra', (p, g) => {
    const e = E(p), ang = 1.25, inf = 1.07, am = plast('#ffc61a');
    g.add(casquete(p, am, ang, inf));
    g.add(arcoE(p, inf * 1.0, p.h * 0.05, am, 'yz', PI / 2 - ang + 0.15, PI / 2 + ang - 0.25));
    const yb = e.cy + Math.cos(ang) * e.ry * inf, rr = Math.sqrt(e.rx * e.rz) * Math.sin(ang) * inf, alaG = ala(rr * 0.97, rr * 1.18, (x, z, d) => -p.h * 0.02 * d, plast('#ffc61a'));
    deformar(alaG.children[0].geometry, (v) => { const fz = Math.max(0, v.z / rr); const k = 1 + 0.35 * fz * fz * Math.max(0, (Math.hypot(v.x, v.z) - rr) / (rr * 0.18)); v.z *= k; });
    alaG.scale.set(e.rx / Math.sqrt(e.rx * e.rz), 1, e.rz / Math.sqrt(e.rx * e.rz)); alaG.position.set(0, yb, e.cz); g.add(alaG);
    const st = lienzo(128, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.fillStyle = '#2fa84f'; c.fillRect(48, 24, 32, 80); c.fillRect(24, 48, 80, 32); });
    const pg = M(new V.CircleGeometry(p.w * 0.11, 24), TP('#ffffff', { map: st, roughness: 0.4, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); const a = 0.7; pg.position.set(0, e.cy + Math.cos(a) * e.ry * inf * 1.005, e.cz + Math.sin(a) * e.rz * inf * 1.005); pg.rotation.x = -(PI / 2 - a) * 0.95; g.add(pg);
  });
  set('gorra', (p, g) => {
    const e = E(p), ang = 1.12, inf = 1.05;
    const tex = patron('gorra', 256, 128, (c, w, h) => { c.fillStyle = '#4ba8e6'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(20,60,110,.35)'; c.lineWidth = 2; c.setLineDash([6, 5]); for (let i = 0; i < 6; i++) { const x = (i / 6) * w + 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }, [1, 1]);
    g.add(casquete(p, TP('#ffffff', { map: tex, roughness: 0.78, sheen: 0.5, sheenColor: C('#cfe9ff') }), ang, inf));
    const yb = e.cy + Math.cos(ang) * e.ry * inf, zb = e.cz + Math.sin(ang) * e.rz * inf;
    const vis = new V.CylinderGeometry(e.rx * 0.66, e.rx * 0.66, p.h * 0.035, 36, 1, false, -PI / 2, PI); deformar(vis, (v) => { v.y -= (v.x / (e.rx * 0.66)) ** 2 * p.h * 0.05; });
    const vm = M(vis, plast('#2a78b0'), 0, yb - p.h * 0.008, zb - e.rz * 0.1); vm.scale.set(0.98, 1, 0.92); vm.rotation.x = 0.16; g.add(vm);
    g.add(M(new V.SphereGeometry(p.w * 0.055, 12, 10), TP('#2a78b0', { roughness: 0.6 }), 0, e.cy + e.ry * inf, e.cz));
    const st = lienzo(128, 128, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); c.fillStyle = '#ff6fae'; estrellaPath(c, 64, 66, 44); c.fill(); c.strokeStyle = '#2a78b0'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke(); });
    const a = 0.62, pa = M(new V.CircleGeometry(p.w * 0.13, 28), TP('#ffffff', { map: st, roughness: 0.6, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); pa.position.set(0, e.cy + Math.cos(a) * e.ry * inf * 1.004, e.cz + Math.sin(a) * e.rz * inf * 1.004); pa.rotation.x = -(PI / 2 - a) * 0.9; g.add(pa);
  });
  set('gorro_lana', (p, g, an) => {
    const e = E(p), ang = 1.2, inf = 1.06;
    g.add(casquete(p, TP('#ffffff', { map: texLana('#ff7a59', '#2f6fd6'), roughness: 0.95 }), ang, inf));
    const yb = e.cy + Math.cos(ang) * e.ry * inf, rb = Math.sin(ang) * inf;
    const dob = M(new V.TorusGeometry(e.rx * rb, p.h * 0.08, 12, 48), TP('#ffd0c2', { roughness: 0.95 }), 0, yb + p.h * 0.05, e.cz); dob.rotation.x = PI / 2; dob.scale.y = e.rz / e.rx; g.add(dob);
    const pom = M(new V.SphereGeometry(p.w * 0.16, 20, 16), piel(), 0, e.cy + e.ry * inf + p.w * 0.09, e.cz); g.add(pom); an.push({ obj: pom, f: (t, o) => { o.scale.setScalar(1 + Math.sin(t * 4) * 0.025); } });
  });
  set('gorro_fiesta', (p, g) => {
    const R = p.w * 0.3, H = p.h * 0.85, c = new V.Group(); c.rotation.z = 0.12; g.add(c);
    c.add(M(torno([[R, 0], [R * 0.55, H * 0.5], [1e-4, H]], 48, 12), TP('#ffffff', { map: texFiesta(), roughness: 0.55, clearcoat: 0.4 })));
    c.add(M(new V.TorusGeometry(R * 1.0, p.h * 0.02, 8, 40).rotateX(PI / 2), TP('#ffe27a', { roughness: 0.5 }), 0, p.h * 0.01, 0));
    c.add(inst(new V.CylinderGeometry(p.w * 0.008, p.w * 0.004, p.h * 0.14, 5), TP('#ffe27a', { roughness: 0.5, metalness: 0.3 }), Array.from({ length: 14 }, (_, i) => (o) => { const a = (i / 14) * TAU; o.position.set(Math.cos(a) * p.w * 0.03, H + p.h * 0.03, Math.sin(a) * p.w * 0.03); o.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); o.translateY(p.h * 0.06); })));
  });

  /* ================= ALAS ================= */
  const pluma = (() => { let g0 = null; return () => { if (g0) return g0; const W = 0.24, L = 1, s = new V.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(W, L * 0.3, W * 0.62, L * 0.86); s.quadraticCurveTo(W * 0.2, L * 1.02, 0, L); s.quadraticCurveTo(-W * 0.45, L * 0.8, -W * 0.7, L * 0.3); s.quadraticCurveTo(-W * 0.45, L * 0.05, 0, 0); g0 = conUV(new V.ShapeGeometry(s, 12)); return g0; }; })();
  const alaPlumas = (g, an, s, base, punta, lado) => {
    const w = new V.Group(), mat = doble(TP('#ffffff', { map: texPluma(base, punta), roughness: 0.85, sheen: 1, sheenRoughness: 0.5, sheenColor: C('#ffffff') }));
    // brazo del ala: hombro → codo → muñeca (arriba y afuera); las plumas cuelgan de él en abanico
    const brazo = new V.CatmullRomCurve3([new V.Vector3(0, 0, 0), new V.Vector3(s * 0.32, s * 0.26, 0), new V.Vector3(s * 0.62, s * 0.58, 0), new V.Vector3(s * 0.78, s * 0.7, 0)]);
    const dir = (u) => (-100 + 125 * Math.pow(u, 1.25)) * PI / 180; // de colgar hacia abajo (hombro) a apuntar afuera (punta)
    const fila = (n, u0, u1, L0, L1, ancho, dz) => inst(pluma(), mat, Array.from({ length: n }, (_, i) => (o) => {
      const u = u0 + (u1 - u0) * (n === 1 ? 0 : i / (n - 1)), q = brazo.getPoint(u), L = s * (L0 + (L1 - L0) * u);
      o.position.set(q.x, q.y, dz * s); o.rotation.z = dir(u) - PI / 2; o.scale.set(L * ancho, L, 1);
    }));
    w.add(fila(9, 0.55, 1.0, 0.62, 0.8, 1.25, 0.0));   // primarias
    w.add(fila(9, 0.0, 0.62, 0.5, 0.58, 1.35, 0.01));  // secundarias
    w.add(fila(13, 0.0, 1.0, 0.3, 0.36, 1.5, 0.02));   // cobertoras mayores
    w.add(fila(13, 0.0, 0.95, 0.15, 0.18, 1.7, 0.03)); // cobertoras menores (tapan el brazo)
    w.position.set(lado * s * 0.06, s * 0.0, -s * 0.02); w.scale.x = lado; w.rotation.y = lado * 0.3; g.add(w); an.push({ obj: w, base: w.rotation.y, lado });
  };
  for (const [id, b, t] of [['alas_angel', '#ffffff', '#e6f2ff'], ['alas_doradas', '#ffe082', '#fff6c8']]) set(id, (p, g, an) => { for (const l of [-1, 1]) alaPlumas(g, an, p.H * 0.6, b, t, l); });
  const alaForma = (g, an, s, lado, piezas) => {
    const w = new V.Group();
    for (const [pts, mat, z] of piezas) { const sh = new V.Shape(); sh.moveTo(0, 0); for (const q of pts) sh.bezierCurveTo(q[0] * s, q[1] * s, q[2] * s, q[3] * s, q[4] * s, q[5] * s); const m = M(conUV(new V.ShapeGeometry(sh, 24)), mat, 0, 0, z * s); w.add(m); }
    w.position.set(lado * s * 0.05, s * 0.05, -s * 0.02); w.scale.x = lado; w.rotation.y = lado * 0.45; g.add(w); an.push({ obj: w, base: w.rotation.y, lado }); return w;
  };
  set('alas_mariposa', (p, g, an) => {
    const s = p.H * 0.55, arriba = doble(TP('#ffffff', { map: texMariposa('a', '#ff9ec9', '#8ad3ff'), roughness: 0.5, sheen: 1, sheenColor: C('#ffe6ff'), iridescence: 0.6 })), abajo = doble(TP('#ffffff', { map: texMariposa('b', '#8ad3ff', '#c4b0ff'), roughness: 0.5, sheen: 1, sheenColor: C('#e6f4ff'), iridescence: 0.6 }));
    for (const l of [-1, 1]) alaForma(g, an, s, l, [[[[0.2, 0.5, 0.75, 0.95, 0.95, 0.72], [1.1, 0.45, 0.6, 0.05, 0, 0]], arriba, 0], [[[0.35, -0.08, 0.75, -0.25, 0.62, -0.55], [0.48, -0.78, 0.1, -0.5, 0, 0]], abajo, 0.01]]);
  });
  set('alas_hada', (p, g, an) => {
    const s = p.H * 0.55, mat = doble(TP('#ffffff', { map: texMembrana('hada', '#c9f2ff', '#f6d2ff'), roughness: 0.15, transparent: true, opacity: 0.62, iridescence: 1, iridescenceIOR: 1.8, depthWrite: false }));
    for (const l of [-1, 1]) alaForma(g, an, s, l, [[[[0.1, 0.4, 0.55, 1.05, 0.72, 0.98], [0.82, 0.92, 0.35, 0.3, 0, 0]], mat, 0], [[[0.25, -0.05, 0.62, -0.32, 0.55, -0.62], [0.45, -0.72, 0.12, -0.35, 0, 0]], mat, 0.01]]);
  });
  const alaMembrana = (g, an, s, lado, c1, c2, hueso, k) => {
    const mat = doble(TP('#ffffff', { map: texMembrana(k, c1, c2), roughness: 0.6, sheen: 0.4, sheenColor: C(c1) }));
    const borde = [[0.25, 0.6, 0.55, 0.85, 1.0, 0.75], [0.85, 0.55, 0.88, 0.42, 0.95, 0.28], [0.78, 0.3, 0.72, 0.18, 0.75, 0.02], [0.6, 0.05, 0.5, -0.02, 0.5, -0.18], [0.35, -0.05, 0.2, -0.05, 0, 0]];
    const w = alaForma(g, an, s, lado, [[borde, mat, 0]]);
    const hm = TP(hueso, { roughness: 0.5, clearcoat: 0.3 });
    for (const [x, y] of [[1.0, 0.75], [0.95, 0.28], [0.75, 0.02], [0.5, -0.18]]) w.add(M(new V.TubeGeometry(new V.CatmullRomCurve3([new V.Vector3(0, 0, 0.004 * s), new V.Vector3(x * s * 0.45, y * s * 0.6 + 0.12 * s, 0.004 * s), new V.Vector3(x * s, y * s, 0.004 * s)]), 16, s * 0.018, 6), hm));
    w.add(M(new V.ConeGeometry(s * 0.035, s * 0.12, 8), hm, s * 1.02, s * 0.8, 0));
  };
  set('alas_murcielago', (p, g, an) => { for (const l of [-1, 1]) alaMembrana(g, an, p.H * 0.55, l, '#4a3a5e', '#251d33', '#2b2238', 'murci'); });
  set('alas_dragon', (p, g, an) => { for (const l of [-1, 1]) alaMembrana(g, an, p.H * 0.62, l, '#6ad07a', '#2f8a4a', '#1f5f33', 'dragon'); });
}
