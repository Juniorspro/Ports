// biblioteca3d/tienda/minimercado.js — el minimercado entero, armado con las piezas de tienda.js: el local (10 × 14 m), la
// fachada con vidrieras y cartel luminoso, la galería de la entrada entre las dos puertas corredizas, góndolas, estanterías
// de pared, el mostrador al fondo con los estantes colgados atrás, la heladera a la derecha, aires, carteles, cámara,
// espejo, canastos, cartel de piso mojado y la luz de tubos. Frente en z = 0 (la calle hacia +z), el fondo en z = −14.
import { gondola, cartelPasillo, mostrador, estanteColgado, heladera, aireSplit, puertasCorredizas, galeria, texProductos } from './tienda.js';
import { hsh } from '../comun.js';

export const MM = { X0: -5, X1: 5, Z0: 0, Z1: -14, ALTO: 3.2, GAL: 1.8, MOSTRADOR_Z: -11.0, CAJERO: [0.25, -11.75], ISLAS: [-1.6, 1.6], ISLA_Z: [-3, -8.5] };

// fotos (opcional): { piso, techo, pared, vereda, snacks, bebidas, almacen, limpieza, heladera, atras, vidriera } —texturas de biblioteca3d/texturas—
export function minimercado(kit, { nombre = 'MINIMERCADO', sub = '24 HS', fotos = {} } = {}) {
  const F = (k, rep) => { const t = fotos[k]; if (!t) return null; const c = t.clone(); c.colorSpace = kit.THREE.SRGBColorSpace; c.wrapS = c.wrapT = kit.THREE.RepeatWrapping; if (rep) c.repeat.set(rep[0], rep[1]); c.needsUpdate = true; return c; };
  const { THREE } = kit, g = new THREE.Group(), { X0, X1, Z1, ALTO, GAL } = MM;
  const luces = new THREE.Group(); g.add(luces);
  // ---- piso de baldosas vinílicas (brilla un poco: refleja los tubos) ----
  const pisoT = kit.tex(64, 64, (c, w) => { const s = w / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = (i + j) % 2 ? 214 : 232; c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; c.fillRect(i * s, j * s, s, s); }
    kit.mugre(c, w, w, 5, 'rgba(120,110,90,0.18)', 4); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 0, w, 1); c.fillRect(0, 0, 1, w); }, [(X1 - X0) / 0.6, -Z1 / 0.6]);
  const piso = kit.plano(X1 - X0, -Z1, kit.std({ map: F('piso', [(X1 - X0) / 1.2, -Z1 / 1.2]) || pisoT, roughness: 0.3, metalness: 0.0, color: '#d8dcd6' }), 0, 0, Z1 / 2, 0, g, -Math.PI / 2); piso.receiveShadow = true;
  // ---- paredes (pintura clara con zócalo) y techo de placas ----
  const pared = kit.tex(32, 64, (c, w, h) => { c.fillStyle = '#e9e6dc'; c.fillRect(0, 0, w, h); kit.mugre(c, w, h, 3, 'rgba(150,140,120,0.15)', 7); c.fillStyle = '#5a6b6e'; c.fillRect(0, h - 6, w, 6); }, [1, 1]);
  const pm = (l) => { const t = F('pared', [l / 1.6, ALTO / 1.6]) || pared.clone(); if (!fotos.pared) { t.needsUpdate = true; t.repeat.set(l / 1.2, 1); } return kit.lam({ map: t }); };
  kit.plano(-Z1, ALTO, pm(-Z1), X0, ALTO / 2, Z1 / 2, Math.PI / 2, g); kit.plano(-Z1, ALTO, pm(-Z1), X1, ALTO / 2, Z1 / 2, -Math.PI / 2, g);
  kit.plano(X1 - X0, ALTO, pm(X1 - X0), 0, ALTO / 2, Z1, 0, g);
  const techo = kit.tex(32, 32, (c, w) => { c.fillStyle = '#d8d9d4'; c.fillRect(0, 0, w, w); c.fillStyle = '#b4b6b0'; c.fillRect(0, 0, w, 1); c.fillRect(0, 0, 1, w); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(120,120,110,0.25)'; c.fillRect(hsh(i, 1) * w, hsh(i, 2) * w, 1, 1); } }, [(X1 - X0) / 0.6, -Z1 / 0.6]);
  kit.plano(X1 - X0, -Z1, kit.lam({ map: F('techo', [(X1 - X0) / 1.2, -Z1 / 1.2]) || techo }), 0, ALTO, Z1 / 2, 0, g, Math.PI / 2);
  // ---- el frente: vidrieras a los costados de la entrada, la entrada (puerta de adentro) y arriba el muro ----
  const vidrio = kit.std({ color: '#b9d6de', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.25, depthWrite: false });
  const alu = kit.std({ color: '#aab1b6', metalness: 0.75, roughness: 0.32 });
  for (const s of [-1, 1]) {
    const x0 = s * 1.3, x1 = s * 5, cx = (x0 + x1) / 2, w = Math.abs(x1 - x0);
    const v = kit.plano(w, 2.3, vidrio, cx, 0.6 + 1.15, 0.0, 0, g); v.renderOrder = 2;
    kit.caja(w, 0.6, 0.12, kit.lam({ color: '#4d5a5d' }), cx, 0.3, 0, g);
    for (let k = 0; k <= 3; k++) kit.caja(0.06, 2.3, 0.08, alu, x0 + s * k * w / 3, 1.75, 0, g);
    // (afiches pegados del lado de adentro)
    const af = kit.tex(32, 44, (c, ww, hh) => { c.fillStyle = s < 0 ? '#e4002b' : '#ffd400'; c.fillRect(0, 0, ww, hh); c.fillStyle = s < 0 ? '#fff' : '#d0021b'; c.font = 'bold 8px sans-serif'; c.fillText(s < 0 ? 'SALE' : '-30%', 4, 18); c.font = 'bold 4px sans-serif'; c.fillText('BEBIDAS FRIAS', 2, 30); });
    kit.plano(0.5, 0.7, kit.lam({ map: af, side: THREE.DoubleSide }), cx + s * 0.8, 1.5, -0.02, Math.PI, g);
  }
  kit.caja(X1 - X0, ALTO - 2.9, 0.15, kit.lam({ color: '#e9e6dc' }), 0, 2.9 + (ALTO - 2.9) / 2, 0, g);
  const dentro = puertasCorredizas(kit, { ancho: 2.0, alto: 2.3, empanadas: false }); dentro.grupo.position.set(0, 0, 0); g.add(dentro.grupo); dentro.abrir(1);
  // ---- la galería (entre z = 0 y z = 1,8) con la puerta de afuera, empañada ----
  const gal = galeria(kit, { ancho: 2.6, largo: GAL, alto: 2.7 }); gal.position.set(0, 0, GAL / 2); g.add(gal);
  const lateral = kit.std({ color: '#b9d6de', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.35, depthWrite: false });
  for (const s of [-1, 1]) { const v = kit.plano(GAL, 2.7, lateral, s * 1.3, 1.35, GAL / 2, s * Math.PI / 2, g); v.renderOrder = 2; kit.caja(0.08, 2.7, 0.08, alu, s * 1.3, 1.35, GAL, g); }
  kit.caja(2.76, 0.12, GAL + 0.1, kit.lam({ color: '#d6d3c8' }), 0, 2.76, GAL / 2, g);
  kit.plano(2.6, GAL, kit.lam({ color: '#8c8a84' }), 0, 0.002, GAL / 2, 0, g, -Math.PI / 2);
  const fuera = puertasCorredizas(kit, { ancho: 2.0, alto: 2.3, empanadas: true }); fuera.grupo.position.set(0, 0, GAL); g.add(fuera.grupo);
  kit.caja(0.3, 0.42, 0.04, kit.lam({ color: '#dcdcd6' }), -1.15, 2.5, GAL + 0.05, g);
  // ---- la fachada de afuera: el cartel luminoso, la marquesina, los aires de afuera y la vereda ----
  const cartel = kit.tex(256, 48, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#13a04a'); gr.addColorStop(1, '#0b7a36'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff';
    c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText(nombre, w / 2 - 22, 33); c.fillStyle = '#ffe14d'; c.font = 'bold 15px sans-serif'; c.fillText(sub, w - 30, 31); });
  kit.caja(7.2, 0.8, 0.2, kit.brilla({ map: cartel }), 0, ALTO + 0.55, 0.15, g);
  kit.caja(X1 - X0 + 0.4, 0.14, 1.0, kit.std({ color: '#1f6b3a', roughness: 0.6 }), 0, ALTO - 0.05, 0.45, g);
  kit.caja(X1 - X0 + 0.6, 0.5, 0.4, kit.lam({ color: '#cfcac0' }), 0, ALTO + 0.15 + 0.9, -0.1, g);
  const vereda = kit.tex(32, 32, (c, w) => { c.fillStyle = '#8f8c86'; c.fillRect(0, 0, w, w); c.fillStyle = '#76736e'; c.fillRect(0, 0, w, 1); c.fillRect(0, 0, 1, w); kit.mugre(c, w, w, 4, 'rgba(40,40,40,0.3)', 3); }, [14, 3]);
  const ver = kit.plano(14, 3.2, kit.lam({ map: F('vereda', [14 / 1.6, 3.2 / 1.6]) || vereda }), 0, 0.121, 1.6, 0, g, -Math.PI / 2); ver.receiveShadow = true;
  kit.caja(14, 0.12, 3.2, kit.lam({ color: '#6e6b66' }), 0, 0.06, 1.6, g);
  const luzCartel = new THREE.PointLight('#7dffb0', 5, 9, 1.6); luzCartel.position.set(0, ALTO + 0.3, 1.4); luces.add(luzCartel);
  // ---- las góndolas (dos islas, el pasillo del medio es el de los snacks) y las estanterías de las paredes ----
  const [ia, ib] = MM.ISLAS, [za, zb] = MM.ISLA_Z, largoIsla = za - zb;
  const isA = gondola(kit, { largo: largoIsla, alto: 1.8, niveles: 5, tipos: ['bolsas', 'bolsas', 'cajas', 'bolsas', 'cajas'], semilla: 3, foto: fotos.snacks }); isA.rotation.y = Math.PI / 2; isA.position.set(ia, 0, (za + zb) / 2); g.add(isA);
  const isB = gondola(kit, { largo: largoIsla, alto: 1.8, niveles: 5, tipos: ['latas', 'cajas', 'botellas', 'cajas', 'latas'], semilla: 7, foto: fotos.bebidas }); isB.rotation.y = Math.PI / 2; isB.position.set(ib, 0, (za + zb) / 2); g.add(isB);
  for (const [x, ry, z0, z1, sem, ft] of [[X0 + 0.28, Math.PI / 2, -2.4, -12.2, 11, fotos.almacen], [X1 - 0.28, -Math.PI / 2, -2.4, -9.8, 17, fotos.limpieza]]) {
    const pl = gondola(kit, { largo: z0 - z1, alto: 2.1, niveles: 6, doble: false, tipos: ['cajas', 'botellas', 'latas', 'cajas', 'bolsas', 'cajas'], semilla: sem, foto: ft }); pl.rotation.y = ry; pl.position.set(x, 0, (z0 + z1) / 2); g.add(pl);
  }
  // (cabeceras de las islas, del lado del mostrador: ofertas apiladas)
  for (const x of [ia, ib]) { const c = kit.caja(0.9, 1.1, 0.45, kit.lam({ color: '#c4161c' }), x, 0.55, zb - 0.25, g); const t = texProductos(kit, 'cajas', 21 + x).clone(); t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; kit.plano(0.86, 0.5, kit.lam({ map: t, transparent: true, alphaTest: 0.5 }), x, 1.36, zb - 0.25, 0, g); }
  // (carteles colgantes de pasillo)
  [['SNACKS', 0, -5.6, '#d6262b'], ['BEBIDAS', 3.3, -5.6, '#1565c0'], ['ALMACEN', -3.3, -5.6, '#2e7d32']].forEach(([t, x, z, col]) => { const c = cartelPasillo(kit, t, col); c.position.set(x, 2.55, z); g.add(c); });
  // ---- el fondo: el mostrador, los estantes colgados, la heladera a la derecha (mirando al mostrador), cartel CAJA ----
  const mos = mostrador(kit, { largo: 3.6, alto: 1.0, prof: 0.7, fotoVidriera: fotos.vidriera }); mos.position.set(0, 0, MM.MOSTRADOR_Z); g.add(mos);
  const est = estanteColgado(kit, { largo: 3.8, niveles: 4, foto: fotos.atras }); est.position.set(0, 0, Z1 + 0.02); g.add(est);
  // (debajo de los estantes: un mueble bajo con cajones y bidones)
  kit.caja(3.6, 0.9, 0.5, kit.std({ color: '#6b4a30', roughness: 0.7 }), 0, 0.45, Z1 + 0.26, g);
  const hel = heladera(kit, { ancho: 1.8, alto: 2.15, prof: 0.78, puertas: 2, marca: 'FRESCA', foto: fotos.heladera }); hel.position.set(3.7, 0, Z1 + 0.42); g.add(hel);
  const hel2 = heladera(kit, { ancho: 1.2, alto: 2.15, prof: 0.78, puertas: 1, marca: 'HELADOS', foto: fotos.heladera }); hel2.rotation.y = -Math.PI / 2; hel2.position.set(X1 - 0.42, 0, -10.9); g.add(hel2);
  const caja = cartelPasillo(kit, 'CAJA', '#111'); caja.position.set(0, 2.5, MM.MOSTRADOR_Z + 0.2); g.add(caja);
  // (reloj de pared, cámara de seguridad, espejo convexo)
  const reloj = kit.tex(32, 32, (c, w) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 15, 0, 7); c.fill(); c.strokeStyle = '#222'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(16, 16); c.lineTo(16, 6); c.moveTo(16, 16); c.lineTo(23, 19); c.stroke(); });
  kit.plano(0.36, 0.36, kit.lam({ map: reloj, transparent: true, alphaTest: 0.5 }), -1.2, 2.75, Z1 + 0.02, 0, g);
  const cam = new THREE.Group(); cam.position.set(-4.7, 2.95, -12.8); g.add(cam); kit.caja(0.12, 0.1, 0.24, kit.std({ color: '#ececec', roughness: 0.4 }), 0, 0, 0.12, cam).rotation.x = 0.4; kit.caja(0.02, 0.02, 0.02, kit.brilla({ color: '#ff2020' }), 0, 0.03, 0.25, cam);
  const espejo = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), kit.std({ color: '#d0d4d8', metalness: 1, roughness: 0.06 })); espejo.rotation.x = Math.PI / 2; espejo.rotation.z = 0.6; espejo.position.set(X0 + 0.1, 2.7, -1.0); espejo.rotation.y = Math.PI / 2; g.add(espejo);
  // (aires: uno en la pared izquierda y otro sobre la heladera; canastos apilados; cartel de piso mojado)
  const a1 = aireSplit(kit); a1.rotation.y = Math.PI / 2; a1.position.set(X0 + 0.12, 2.75, -6.5); g.add(a1);
  const a2 = aireSplit(kit); a2.position.set(2.1, 2.75, Z1 + 0.12); g.add(a2);
  const a3 = aireSplit(kit); a3.rotation.y = -Math.PI / 2; a3.position.set(X1 - 0.12, 2.75, -4.5); g.add(a3);
  for (let i = 0; i < 6; i++) { const b = new THREE.Group(); b.position.set(-2.2, 0.14 + i * 0.12, -0.9); g.add(b); kit.caja(0.5, 0.24, 0.34, kit.lam({ color: '#c8161d' }), 0, 0, 0, b); }
  const mojado = new THREE.Group(); mojado.position.set(2.6, 0, -2.0); mojado.rotation.y = -0.5; g.add(mojado);
  const am = kit.tex(16, 32, (c, w, h) => { c.fillStyle = '#ffd400'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.beginPath(); c.moveTo(8, 6); c.lineTo(14, 17); c.lineTo(2, 17); c.closePath(); c.fill(); c.fillStyle = '#ffd400'; c.fillRect(7, 9, 2, 5); c.font = 'bold 4px sans-serif'; c.fillStyle = '#111'; c.fillText('PISO', 2, 24); c.fillText('MOJADO', 0, 29); });
  for (const s of [-1, 1]) { const p = kit.plano(0.3, 0.62, kit.lam({ map: am, side: THREE.DoubleSide }), 0, 0.3, s * 0.07, 0, mojado); p.rotation.x = s * 0.22; }
  // ---- la luz: filas de tubos (paneles que brillan) + luces puntuales + ambiente; ventanas con la noche ----
  const tubo = kit.brilla({ color: '#f4fbff' }), marco = kit.lam({ color: '#c9ccca' });
  for (const x of [-3.2, 0, 3.2]) for (let z = -1.6; z > Z1 + 0.5; z -= 2.4) { kit.caja(0.6, 0.04, 1.22, marco, x, ALTO - 0.02, z, g); kit.caja(0.5, 0.02, 1.12, tubo, x, ALTO - 0.045, z, g); }
  for (const x of [-3, 0, 3]) for (let z = -2; z > Z1; z -= 4) { const p = new THREE.PointLight('#eefaf2', 3.0, 7.5, 1.5); p.position.set(x, ALTO - 0.35, z); luces.add(p); }
  const hemi = new THREE.HemisphereLight('#e6f2ec', '#5f5a50', 0.5); luces.add(hemi);
  // (la luz de la caja: un tubo arriba del mostrador que ilumina la pared de atrás —el cajero se recorta contra ella—)
  const pc = new THREE.PointLight('#f4fff6', 4.5, 6, 1.4); pc.position.set(0, 2.7, MM.MOSTRADOR_Z - 1.2); luces.add(pc);
  return { grupo: g, puertas: fuera, puertasAdentro: dentro, luces, mostrador: mos };
}
