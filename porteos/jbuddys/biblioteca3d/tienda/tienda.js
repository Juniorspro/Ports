// biblioteca3d/tienda/tienda.js — un minimercado de barrio completo, pieza por pieza: góndolas con mercadería, estanterías de
// pared, el mostrador con la caja registradora y la vidriera de golosinas, los estantes colgados de atrás, la heladera de
// bebidas, los aires acondicionados, las puertas corredizas de vidrio y la galería de la entrada. Todo propio, con marcas
// inventadas. Cada función: (kit, opciones) → THREE.Group (las que se mueven devuelven además sus controles).
import { hsh, MARCAS, PALETA } from '../comun.js';

// ---------- la mercadería: tiras de productos pintadas (con alfa: bolsas arrugadas, botellas, latas, cajas) ----------
const cacheProd = new Map();
export function texProductos(kit, tipo = 'cajas', semilla = 1) {
  const k = tipo + semilla; if (cacheProd.has(k)) return cacheProd.get(k);
  const t = kit.tex(256, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h); let x = 1, i = 0;
    while (x < w - 6) {
      const r = (s) => hsh(i * 7.3 + s, semilla * 13.1), col = PALETA[Math.floor(r(1) * PALETA.length)], col2 = PALETA[Math.floor(r(2) * PALETA.length)];
      let iw = tipo === 'latas' ? 13 : tipo === 'botellas' ? 15 : tipo === 'bolsas' ? 26 + r(3) * 8 : tipo === 'golosinas' ? 10 + r(3) * 6 : 20 + r(3) * 16;
      iw = Math.min(iw, w - x - 1); let ih = tipo === 'latas' ? 30 : tipo === 'botellas' ? 52 + r(4) * 8 : tipo === 'bolsas' ? 46 + r(4) * 12 : tipo === 'golosinas' ? 22 + r(4) * 14 : 30 + r(4) * 28;
      ih = Math.min(ih, h - 2); const y = h - ih;
      c.save();
      if (tipo === 'botellas') {
        c.fillStyle = col; c.globalAlpha = 0.9; c.fillRect(x + 2, y + 14, iw - 4, ih - 14); c.fillRect(x + iw / 2 - 2, y, 4, 15); c.fillStyle = '#ddd'; c.fillRect(x + iw / 2 - 3, y, 6, 4);
        c.globalAlpha = 1; c.fillStyle = col2; c.fillRect(x + 2, y + 26, iw - 4, 12); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(x + 4, y + 16, 2, ih - 18);
      } else if (tipo === 'latas') {
        c.fillStyle = col; c.fillRect(x + 1, y, iw - 2, ih); c.fillStyle = '#c9c9c9'; c.fillRect(x + 1, y, iw - 2, 2); c.fillRect(x + 1, y + ih - 2, iw - 2, 2);
        c.fillStyle = col2; c.fillRect(x + 1, y + 10, iw - 2, 7); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(x + 3, y + 2, 2, ih - 4);
      } else if (tipo === 'bolsas') {
        // (bolsa arrugada: el borde de arriba dentado, el brillo del plástico, la ventanita con las papas)
        c.beginPath(); c.moveTo(x + 1, y + 4); for (let j = 0; j <= 6; j++) c.lineTo(x + 1 + j * (iw - 2) / 6, y + (j % 2 ? 0 : 4)); c.lineTo(x + iw - 1, h); c.lineTo(x + 1, h); c.closePath();
        c.fillStyle = col; c.fill(); c.fillStyle = col2; c.fillRect(x + 3, y + 12, iw - 6, 9);
        c.fillStyle = '#f3c24a'; c.beginPath(); c.ellipse(x + iw / 2, y + ih * 0.66, iw * 0.28, ih * 0.13, 0, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 4, y + 6, 3, ih - 10);
      } else {
        c.fillStyle = col; c.fillRect(x + 1, y, iw - 2, ih); c.fillStyle = col2; c.fillRect(x + 1, y + ih * 0.25, iw - 2, ih * 0.22);
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + iw - 4, y, 3, ih); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x + 2, y + 1, 2, ih - 2);
      }
      if (iw > 14) { c.fillStyle = r(5) > 0.5 ? '#fff' : '#111'; c.font = `bold ${Math.max(5, Math.floor(iw / 4))}px sans-serif`; c.textAlign = 'center'; c.fillText(MARCAS[Math.floor(r(6) * MARCAS.length)].slice(0, 6), x + iw / 2, y + ih * 0.45); }
      c.restore(); x += iw + (tipo === 'golosinas' ? 1 : 2); i++;
    }
  });
  t.premultiplyAlpha = false; cacheProd.set(k, t); return t;
}
// (una fila de mercadería sobre un estante: la tira de frente —con alfa— y una sombra atrás que le da fondo)
function fila(kit, g, largo, alto, x, y, z, ry, tipo, semilla) {
  const t = texProductos(kit, tipo, semilla).clone(); t.wrapS = kit.THREE.RepeatWrapping; t.needsUpdate = true; t.repeat.set(largo / 0.9, 1);
  const m = kit.plano(largo, alto, kit.lam({ map: t, transparent: true, alphaTest: 0.5, side: kit.THREE.DoubleSide }), x, y + alto / 2, z, ry, g);
  const fondo = kit.plano(largo, alto * 0.82, kit.lam({ color: '#2a2622' }), x - Math.sin(ry) * 0.22, y + alto * 0.41, z - Math.cos(ry) * 0.22, ry, g);
  return [m, fondo];
}
const TIPOS = ['bolsas', 'cajas', 'latas', 'botellas', 'cajas', 'bolsas'];

// ---------- la góndola (isla de doble cara): estructura de chapa, fondo perforado, estantes con cenefa de precios ----------
// (foto: una textura de estantería de frente —biblioteca3d/texturas/tienda/estante_*.jpg— reemplaza la mercadería pintada)
function frenteFoto(kit, g, foto, largo, alto, z, ry) {
  const { THREE } = kit, t = foto.clone(); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const asp = (foto.image && foto.image.width / foto.image.height) || 1.5; t.repeat.set(largo / (alto * asp), 1);
  const m = kit.plano(largo, alto, kit.lam({ map: t }), 0, alto / 2 + 0.12, z, ry, g); m.receiveShadow = true; return m;
}
export function gondola(kit, { largo = 5, alto = 1.8, niveles = 5, tipos = TIPOS, semilla = 1, doble = true, foto = null } = {}) {
  const { THREE } = kit, g = new THREE.Group(), prof = doble ? 0.9 : 0.5;
  const chapa = kit.std({ color: '#d9dde0', roughness: 0.45, metalness: 0.35 }), gris = kit.std({ color: '#9aa2a8', roughness: 0.5, metalness: 0.5 });
  const perf = kit.tex(32, 32, (c, w) => { c.fillStyle = '#cfd4d7'; c.fillRect(0, 0, w, w); c.fillStyle = '#9ba1a5'; for (let i = 4; i < w; i += 8) for (let j = 4; j < w; j += 8) c.fillRect(i, j, 2, 2); }, [largo / 0.25, alto / 0.25]);
  kit.caja(largo, alto - 0.12, 0.04, kit.lam({ map: perf }), 0, alto / 2 + 0.06, 0, g);
  kit.caja(largo + 0.04, 0.12, prof, gris, 0, 0.06, 0, g); // (el zócalo)
  for (const sx of [-1, 1]) kit.caja(0.05, alto, prof, chapa, sx * largo / 2, alto / 2, 0, g); // (las cabeceras)
  const caras = doble ? [1, -1] : [1];
  const cen = kit.tex(64, 8, (c, w, h) => { c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, h); for (let i = 2; i < w; i += 16) { c.fillStyle = hsh(i, 3) > 0.7 ? '#ffde2e' : '#fff'; c.fillRect(i, 1, 10, 6); c.fillStyle = '#c4161c'; c.fillRect(i + 2, 3, 6, 2); } }, [largo / 0.8, 1]);
  const cenefa = kit.lam({ map: cen });
  if (foto) { for (const s of caras) frenteFoto(kit, g, foto, largo - 0.06, alto - 0.14, s * (prof / 2 - 0.02), s > 0 ? 0 : Math.PI); kit.caja(largo, 0.05, prof, chapa, 0, alto, 0, g); return g; }
  for (const s of caras) {
    for (let n = 0; n < niveles; n++) {
      const y = 0.14 + n * (alto - 0.2) / niveles, z = s * prof / 4;
      kit.caja(largo - 0.02, 0.025, prof / 2 - 0.03, chapa, 0, y, z, g);
      const cf = kit.caja(largo - 0.02, 0.045, 0.012, cenefa, 0, y - 0.005, s * (prof / 2 - 0.01), g); if (s < 0) cf.rotation.y = Math.PI;
      fila(kit, g, largo - 0.06, (alto - 0.2) / niveles * 0.86, 0, y + 0.015, s * (prof / 2 - 0.06), s > 0 ? 0 : Math.PI, tipos[(n + (s > 0 ? 0 : 2)) % tipos.length], semilla * 10 + n * 2 + (s > 0 ? 0 : 1));
    }
  }
  // (el cartel de la punta, colgando arriba)
  return g;
}

// ---------- cartel colgante de pasillo ----------
export function cartelPasillo(kit, texto, color = '#d6262b') {
  const { THREE } = kit, g = new THREE.Group();
  const t = kit.tex(128, 32, (c, w, h) => { c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, w / 2, h / 2 + 1); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, h - 3, w, 3); });
  const m = kit.lam({ map: t }); kit.caja(1.1, 0.28, 0.03, m, 0, 0, 0, g);
  const hilo = kit.lam({ color: '#555' }); kit.caja(0.01, 0.6, 0.01, hilo, -0.45, 0.44, 0, g); kit.caja(0.01, 0.6, 0.01, hilo, 0.45, 0.44, 0, g);
  return g;
}

// ---------- la caja registradora (de las viejas, con teclado, visor verde y cajón) ----------
export function cajaRegistradora(kit) {
  const { THREE } = kit, g = new THREE.Group();
  const cuerpo = kit.std({ color: '#2b2d31', roughness: 0.55 }), beige = kit.std({ color: '#cfc6b1', roughness: 0.6 });
  kit.caja(0.46, 0.12, 0.42, cuerpo, 0, 0.06, 0, g); // (el cajón)
  const frente = kit.tex(32, 8, (c, w, h) => { c.fillStyle = '#2b2d31'; c.fillRect(0, 0, w, h); c.fillStyle = '#777'; c.fillRect(12, 3, 8, 2); });
  kit.plano(0.46, 0.12, kit.lam({ map: frente }), 0, 0.06, 0.211, 0, g);
  const base = kit.caja(0.4, 0.14, 0.3, beige, 0, 0.19, -0.03, g); base.rotation.x = -0.25;
  const tecl = kit.tex(32, 24, (c, w, h) => { c.fillStyle = '#bdb4a0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { c.fillStyle = j === 3 && i > 3 ? '#c23b22' : i > 4 ? '#3f6fb5' : '#efeae0'; c.fillRect(1 + i * 5, 1 + j * 6, 4, 5); } });
  const tp = kit.plano(0.34, 0.24, kit.lam({ map: tecl }), 0, 0.27, 0.0, 0, g, -Math.PI / 2 + 0.6);
  kit.caja(0.22, 0.12, 0.08, cuerpo, 0.06, 0.34, -0.16, g);
  const visor = kit.tex(32, 8, (c, w, h) => { c.fillStyle = '#062a12'; c.fillRect(0, 0, w, h); c.fillStyle = '#3dff7a'; c.font = 'bold 7px monospace'; c.fillText('0.00', 6, 7); });
  kit.plano(0.18, 0.06, kit.brilla({ map: visor }), 0.06, 0.35, -0.119, 0, g);
  // (el posnet y el papel)
  kit.caja(0.08, 0.03, 0.15, kit.std({ color: '#1a1a1c', roughness: 0.4 }), -0.32, 0.015, 0.05, g);
  return g;
}

// ---------- vidriera de golosinas (mueble con frente de vidrio y estantes iluminados) ----------
export function vidrieraGolosinas(kit, { largo = 1.3, alto = 1.0, prof = 0.62, foto = null } = {}) {
  const { THREE } = kit, g = new THREE.Group();
  if (foto) { const t = foto.clone(); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; kit.caja(largo, alto, prof - 0.02, kit.std({ color: '#c7ccd1', roughness: 0.35, metalness: 0.6 }), 0, alto / 2, -0.01, g); kit.plano(largo, alto, kit.brilla({ map: t, color: '#ececec' }), 0, alto / 2, prof / 2 + 0.002, 0, g); return g; }
  const marco = kit.std({ color: '#c7ccd1', roughness: 0.35, metalness: 0.6 }), madera = kit.std({ color: '#7a5434', roughness: 0.7 });
  kit.caja(largo, 0.14, prof, madera, 0, 0.07, 0, g);
  kit.caja(largo, alto - 0.14, 0.04, madera, 0, alto / 2 + 0.07, -prof / 2 + 0.02, g);
  for (const sx of [-1, 1]) kit.caja(0.03, alto, prof, marco, sx * largo / 2, alto / 2, 0, g);
  kit.caja(largo, 0.03, prof, marco, 0, alto, 0, g);
  for (let n = 0; n < 3; n++) {
    const y = 0.18 + n * 0.27; kit.caja(largo - 0.06, 0.012, prof - 0.1, kit.std({ color: '#dfe7ea', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.6 }), 0, y, 0, g);
    fila(kit, g, largo - 0.08, 0.2, 0, y + 0.01, 0.05, 0, n === 1 ? 'golosinas' : n === 0 ? 'cajas' : 'golosinas', 40 + n);
  }
  const luz = kit.brilla({ color: '#fff6e0' }); kit.caja(largo - 0.08, 0.015, 0.03, luz, 0, alto - 0.03, 0.1, g);
  const vidrio = kit.std({ color: '#cfe6ee', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false });
  const v = kit.plano(largo - 0.04, alto - 0.18, vidrio, 0, alto / 2 + 0.08, prof / 2 - 0.01, 0, g); v.renderOrder = 2;
  return g;
}

// ---------- el mostrador: laminado, zócalo, la vidriera de golosinas en una punta, la caja, exhibidor de chicles ----------
export function mostrador(kit, { largo = 3.6, alto = 1.0, prof = 0.7, fotoVidriera = null } = {}) {
  const { THREE } = kit, g = new THREE.Group();
  const lam = kit.tex(64, 32, (c, w, h) => { c.fillStyle = '#8c2a22'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(0,0,0,${hsh(i, 2) * 0.12})`; c.fillRect(0, hsh(i, 5) * h, w, 1); } c.fillStyle = '#e9e1cf'; c.fillRect(0, 2, w, 3); }, [2, 1]);
  const tapa = kit.std({ color: '#e8e3d6', roughness: 0.3 });
  const vl = 1.3, resto = largo - vl;
  kit.caja(resto, alto - 0.04, prof, kit.std({ map: lam, roughness: 0.55 }), vl / 2, (alto - 0.04) / 2, 0, g);
  kit.caja(largo + 0.06, 0.04, prof + 0.08, tapa, 0, alto - 0.02, 0.02, g);
  kit.caja(resto, 0.1, 0.02, kit.lam({ color: '#1f1b18' }), vl / 2, 0.05, prof / 2 + 0.001, g);
  const vid = vidrieraGolosinas(kit, { largo: vl, alto: alto - 0.04, prof, foto: fotoVidriera }); vid.position.set(-largo / 2 + vl / 2, 0, 0); g.add(vid);
  const caja = cajaRegistradora(kit); caja.position.set(largo / 2 - 0.75, alto, -0.08); caja.rotation.y = Math.PI; g.add(caja); // (la caja mira al cajero)
  // (exhibidor de chicles y caramelos arriba del mostrador, del lado del cliente)
  const ex = new THREE.Group(); ex.position.set(-largo / 2 + 0.45, alto, 0.18); g.add(ex);
  for (let n = 0; n < 3; n++) { kit.caja(0.5, 0.012, 0.14, kit.std({ color: '#d8d8d8', metalness: 0.6, roughness: 0.3 }), 0, 0.04 + n * 0.11, -n * 0.04, ex); fila(kit, ex, 0.48, 0.085, 0, 0.045 + n * 0.11, -n * 0.04 + 0.05, 0, 'golosinas', 60 + n); }
  // (la campanita, un frasco con caramelos)
  kit.cil(0.035, 0.05, 0.05, 10, kit.std({ color: '#c9a64a', metalness: 0.8, roughness: 0.25 }), 0.3, alto + 0.025, 0.2, g);
  kit.cil(0.07, 0.07, 0.16, 10, kit.std({ color: '#e6f2f2', transparent: true, opacity: 0.45, roughness: 0.05 }), -0.3, alto + 0.08, 0.15, g);
  for (let i = 0; i < 9; i++) kit.caja(0.025, 0.025, 0.025, kit.lam({ color: PALETA[i % PALETA.length] }), -0.3 + (hsh(i, 1) - 0.5) * 0.08, alto + 0.02 + hsh(i, 2) * 0.1, 0.15 + (hsh(i, 3) - 0.5) * 0.08, g);
  return g;
}

// ---------- estantes colgados de la pared de atrás del mostrador (cigarrillos no: pilas, encendedores, remedios, bebidas) ----------
export function estanteColgado(kit, { largo = 3.8, niveles = 4, alto0 = 1.35, paso = 0.32, foto = null } = {}) {
  const { THREE } = kit, g = new THREE.Group();
  if (foto) { const t = foto.clone(); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; const h = niveles * paso + 0.5; kit.plano(largo, h, kit.lam({ map: t }), 0, alto0 - 0.25 + h / 2, 0.03, 0, g); return g; }
  const mad = kit.std({ color: '#5b3a22', roughness: 0.75 }), cremallera = kit.std({ color: '#888', metalness: 0.7, roughness: 0.4 });
  for (const x of [-largo / 2 + 0.05, 0, largo / 2 - 0.05]) kit.caja(0.03, niveles * paso + 0.2, 0.02, cremallera, x, alto0 + niveles * paso / 2 - 0.05, 0.01, g);
  const tipos = ['cajas', 'botellas', 'cajas', 'latas', 'golosinas'];
  for (let n = 0; n < niveles; n++) {
    const y = alto0 + n * paso; kit.caja(largo, 0.03, 0.3, mad, 0, y, 0.15, g);
    for (const sx of [-1, 1]) { const m = kit.caja(0.02, 0.06, 0.26, cremallera, sx * largo / 2.02, y + 0.03, 0.14, g); m.rotation.x = 0; }
    fila(kit, g, largo - 0.04, paso * 0.8, 0, y + 0.015, 0.22, 0, tipos[n % tipos.length], 80 + n);
  }
  return g;
}

// ---------- heladera de bebidas (puertas de vidrio, luz LED adentro, cartel de arriba) ----------
export function heladera(kit, { ancho = 1.6, alto = 2.1, prof = 0.75, puertas = 2, marca = 'FRESCA', foto = null } = {}) {
  const { THREE } = kit, g = new THREE.Group();
  if (foto) {
    const caja = kit.std({ color: '#d9dcdf', roughness: 0.4, metalness: 0.3 }), t = foto.clone(); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    kit.caja(ancho, alto, prof - 0.02, caja, 0, alto / 2, -0.01, g);
    kit.plano(ancho, alto, kit.brilla({ map: t, color: '#e8e8e8' }), 0, alto / 2, prof / 2 + 0.002, 0, g);
    const luz = new THREE.PointLight('#cfeaff', 2.2, 3.5, 2); luz.position.set(0, alto * 0.6, prof / 2 + 0.3); g.add(luz); return g;
  }
  const caja = kit.std({ color: '#e9ecef', roughness: 0.4, metalness: 0.2 }), negro = kit.std({ color: '#151719', roughness: 0.45 });
  kit.caja(ancho, alto, 0.05, caja, 0, alto / 2, -prof / 2, g); kit.caja(0.05, alto, prof, caja, -ancho / 2, alto / 2, 0, g); kit.caja(0.05, alto, prof, caja, ancho / 2, alto / 2, 0, g);
  kit.caja(ancho, 0.12, prof, negro, 0, 0.06, 0, g); kit.caja(ancho, 0.3, prof, caja, 0, alto - 0.15, 0, g);
  const cart = kit.tex(128, 24, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#0c5ea8'); gr.addColorStop(1, '#1789d8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold italic 16px sans-serif'; c.textAlign = 'center'; c.fillText(marca, w / 2, 18); });
  kit.plano(ancho - 0.1, 0.26, kit.brilla({ map: cart }), 0, alto - 0.15, prof / 2 + 0.002, 0, g);
  // (adentro: fondo claro iluminado y estantes con botellas y latas)
  kit.plano(ancho - 0.1, alto - 0.44, kit.brilla({ color: '#dff1ff' }), 0, alto / 2, -prof / 2 + 0.03, 0, g);
  const tipos = ['botellas', 'latas', 'botellas', 'latas', 'botellas'];
  for (let n = 0; n < 5; n++) { const y = 0.16 + n * 0.33; kit.caja(ancho - 0.1, 0.015, prof - 0.1, kit.std({ color: '#cfd6db', metalness: 0.5, roughness: 0.3 }), 0, y, 0, g); fila(kit, g, ancho - 0.12, 0.28, 0, y + 0.01, 0.1, 0, tipos[n], 100 + n); }
  kit.caja(0.04, alto - 0.42, 0.04, kit.brilla({ color: '#f2fbff' }), -ancho / 2 + 0.08, alto / 2, prof / 2 - 0.08, g);
  // (las puertas: marco negro, vidrio con reflejo, manija)
  const vidrio = kit.std({ color: '#d6efff', roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.18, depthWrite: false });
  const pw = ancho / puertas;
  for (let i = 0; i < puertas; i++) {
    const x = -ancho / 2 + pw * (i + 0.5);
    for (const sx of [-1, 1]) kit.caja(0.04, alto - 0.42, 0.05, negro, x + sx * (pw / 2 - 0.02), alto / 2, prof / 2, g);
    kit.caja(pw, 0.04, 0.05, negro, x, 0.14, prof / 2, g); kit.caja(pw, 0.04, 0.05, negro, x, alto - 0.3, prof / 2, g);
    const v = kit.plano(pw - 0.06, alto - 0.46, vidrio, x, alto / 2, prof / 2 + 0.01, 0, g); v.renderOrder = 2;
    kit.caja(0.03, 0.5, 0.04, kit.std({ color: '#bfc5c9', metalness: 0.8, roughness: 0.25 }), x + (i % 2 ? -1 : 1) * (pw / 2 - 0.08), alto / 2, prof / 2 + 0.04, g);
  }
  const luz = new THREE.PointLight('#cfeaff', 2.2, 3.5, 2); luz.position.set(0, alto * 0.6, prof / 2 + 0.3); g.add(luz);
  return g;
}

// ---------- aire acondicionado split (unidad de pared, con su lucecita y las aletas) ----------
export function aireSplit(kit) {
  const { THREE } = kit, g = new THREE.Group();
  const blanco = kit.std({ color: '#f1f2f0', roughness: 0.35 });
  const c = kit.caja(0.95, 0.3, 0.22, blanco, 0, 0, 0, g);
  const fr = kit.tex(64, 20, (cx, w, h) => { cx.fillStyle = '#eef0ee'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#c9ccc9'; cx.fillRect(0, 14, w, 6); for (let i = 0; i < 6; i++) { cx.fillStyle = '#b6b9b6'; cx.fillRect(4, 15 + i % 2, w - 8, 1); } cx.fillStyle = '#38e07a'; cx.fillRect(w - 10, 4, 3, 2); cx.fillStyle = '#9aa'; cx.font = '5px sans-serif'; cx.fillText('FRIOMAX', 4, 9); });
  kit.plano(0.95, 0.3, kit.lam({ map: fr }), 0, 0, 0.111, 0, g);
  const caño = kit.std({ color: '#e6e6e2', roughness: 0.5 }); kit.caja(0.06, 0.6, 0.06, caño, 0.42, -0.42, -0.06, g);
  return g;
}

// ---------- puertas corredizas de vidrio (dos hojas) empañadas de vapor; abrir(k) con k de 0 a 1 ----------
export function puertasCorredizas(kit, { ancho = 2.0, alto = 2.3, empanadas = true } = {}) {
  const { THREE } = kit, g = new THREE.Group();
  const alu = kit.std({ color: '#b8bec3', metalness: 0.75, roughness: 0.3 });
  kit.caja(ancho + 0.3, 0.22, 0.16, alu, 0, alto + 0.11, 0, g); // (la caja del motor)
  const sensor = kit.brilla({ color: '#ff3a2a' }); kit.caja(0.06, 0.03, 0.02, sensor, 0, alto + 0.03, 0.09, g);
  // (el vapor: niebla blanca, gotas que bajan dejando surcos limpios)
  const vap = kit.tex(64, 128, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(235,240,240,0.92)'); gr.addColorStop(0.7, 'rgba(225,232,232,0.8)'); gr.addColorStop(1, 'rgba(210,220,220,0.55)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i++) { const x = hsh(i, 9) * w, y0 = hsh(i, 4) * h * 0.6, l = 20 + hsh(i, 6) * 60; c.clearRect(x, y0, 1.3, l); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fillRect(x - 1, y0 + l, 3, 3); }
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + hsh(i, 2) * 0.5})`; const r = 0.5 + hsh(i, 3) * 1.2; c.fillRect(hsh(i, 7) * w, hsh(i, 8) * h, r, r); }
  });
  const mat = empanadas ? kit.std({ map: vap, color: '#f4f8f8', roughness: 0.25, metalness: 0.0, transparent: true, opacity: 0.86, depthWrite: false })
    : kit.std({ color: '#cfe6ee', roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.2, depthWrite: false });
  const hojas = [];
  for (const s of [-1, 1]) {
    const h = new THREE.Group(); g.add(h); hojas.push(h);
    const v = kit.plano(ancho / 2 - 0.06, alto - 0.08, mat, 0, alto / 2, 0, 0, h); v.renderOrder = 3;
    for (const sx of [-1, 1]) kit.caja(0.05, alto, 0.05, alu, sx * (ancho / 4 - 0.025), alto / 2, 0, h);
    kit.caja(ancho / 2, 0.05, 0.05, alu, 0, 0.025, 0, h); kit.caja(ancho / 2, 0.05, 0.05, alu, 0, alto - 0.025, 0, h);
    const tira = kit.tex(32, 4, (c, w) => { c.fillStyle = '#d02020'; c.fillRect(0, 0, w, 4); c.fillStyle = '#fff'; c.font = '4px sans-serif'; c.fillText('EMPUJE', 4, 4); });
    kit.plano(ancho / 2 - 0.1, 0.05, kit.lam({ map: tira, transparent: true }), 0, 1.25, 0.03, 0, h);
  }
  const abrir = (k) => { hojas[0].position.x = -ancho / 4 - k * (ancho / 2 - 0.08); hojas[1].position.x = ancho / 4 + k * (ancho / 2 - 0.08); };
  abrir(0);
  return { grupo: g, abrir, vidrio: mat };
}

// ---------- la galería de la entrada (menos de 2 m): felpudo, máquinas de chicles, cartelera, planta, afiches ----------
export function galeria(kit, { ancho = 2.6, largo = 1.8, alto = 2.7 } = {}) {
  const { THREE } = kit, g = new THREE.Group();
  const felpudo = kit.tex(32, 32, (c, w) => { c.fillStyle = '#2d2a28'; c.fillRect(0, 0, w, w); for (let i = 0; i < w; i += 2) { c.fillStyle = i % 4 ? '#3a3633' : '#252220'; c.fillRect(0, i, w, 1); } c.fillStyle = '#c4a24a'; c.font = 'bold 6px sans-serif'; c.fillText('BIENVENIDOS', 1, 18); });
  kit.plano(1.4, 0.9, kit.lam({ map: felpudo }), 0, 0.006, 0, 0, g, -Math.PI / 2);
  // (dos máquinas de chicles a la izquierda)
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Group(); m.position.set(-ancho / 2 + 0.25 + i * 0.34, 0, -0.1 - i * 0.2); g.add(m);
    kit.cil(0.05, 0.07, 0.9, 8, kit.std({ color: '#c41a1a', roughness: 0.35, metalness: 0.4 }), 0, 0.45, 0, m);
    kit.caja(0.22, 0.2, 0.2, kit.std({ color: '#d42020', roughness: 0.3, metalness: 0.3 }), 0, 1.0, 0, m);
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), kit.std({ color: '#e8f4f6', roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false })); bola.position.y = 1.23; m.add(bola);
    for (let j = 0; j < 26; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 5, 4), kit.lam({ color: PALETA[(j + i * 3) % PALETA.length] })); const a = hsh(j, i) * 6.28, r = hsh(j, i + 3) * 0.11; b.position.set(Math.cos(a) * r, 1.14 + hsh(j, i + 6) * 0.12, Math.sin(a) * r); m.add(b); }
    kit.caja(0.03, 0.03, 0.01, kit.std({ color: '#ccc', metalness: 0.9, roughness: 0.2 }), 0, 0.98, 0.105, m);
  }
  // (la cartelera de corcho con papelitos, a la derecha)
  const corcho = kit.tex(64, 48, (c, w, h) => { c.fillStyle = '#b4875a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(90,60,30,${hsh(i, 1) * 0.3})`; c.fillRect(hsh(i, 2) * w, hsh(i, 3) * h, 1, 1); }
    const avisos = ['SE BUSCA GATO', 'CLASES DE GUITARRA', 'ALQUILO', 'PERDI MI LLAVE', 'NO MIRES ATRAS'];
    avisos.forEach((t, i) => { const x = 3 + (i % 3) * 20, y = 3 + Math.floor(i / 3) * 22; c.fillStyle = ['#fffbe8', '#e8f6ff', '#ffe8f0', '#fff', '#fffbe8'][i]; c.fillRect(x, y, 18, 18); c.fillStyle = '#222'; c.font = '3px sans-serif'; c.fillText(t.slice(0, 9), x + 1, y + 5); c.fillText(t.slice(9, 18), x + 1, y + 9); c.fillStyle = '#d22'; c.fillRect(x + 8, y - 1, 2, 2); }); });
  kit.caja(0.9, 0.65, 0.03, kit.lam({ map: corcho }), ancho / 2 - 0.02, 1.5, -0.2, g).rotation.y = -Math.PI / 2;
  // (una planta en maceta)
  const mac = kit.cil(0.14, 0.11, 0.3, 8, kit.std({ color: '#8a4a2a', roughness: 0.8 }), ancho / 2 - 0.25, 0.15, 0.45, g);
  for (let i = 0; i < 9; i++) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.45 + hsh(i, 1) * 0.3, 4), kit.lam({ color: '#2f7a3a' })); h.position.set(ancho / 2 - 0.25 + (hsh(i, 2) - 0.5) * 0.15, 0.5, 0.45 + (hsh(i, 3) - 0.5) * 0.15); h.rotation.set((hsh(i, 4) - 0.5) * 0.8, 0, (hsh(i, 5) - 0.5) * 0.8); g.add(h); }
  // (el afiche de ofertas y la luz del techo)
  const af = kit.tex(32, 48, (c, w, h) => { c.fillStyle = '#ffd400'; c.fillRect(0, 0, w, h); c.fillStyle = '#d0021b'; c.font = 'bold 9px sans-serif'; c.fillText('2x1', 7, 16); c.font = 'bold 5px sans-serif'; c.fillStyle = '#111'; c.fillText('OFERTA', 6, 26); c.fillText('PAPAS', 7, 34); });
  kit.plano(0.4, 0.6, kit.lam({ map: af }), -ancho / 2 + 0.01, 1.6, 0.4, Math.PI / 2, g);
  kit.caja(0.6, 0.04, 0.6, kit.brilla({ color: '#fff8ea' }), 0, alto - 0.03, 0, g);
  const luz = new THREE.PointLight('#fff1dc', 3.2, 4, 1.8); luz.position.set(0, alto - 0.3, 0); g.add(luz);
  return g;
}
