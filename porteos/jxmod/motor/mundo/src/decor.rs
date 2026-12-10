//! Lo de adentro del Domo Aero (piezas propias, hechas con geometría: se controla la forma, la escala y la paleta):
//! la cama contra la pared del norte con sus telas, la alfombra, el robot echado mirando a la entrada (parpadea), la
//! tele que flota con NO SIGNAL (sube y baja), la mesa curva que sigue la pared y las macetas que marcan los arcos.
//! Paleta: blanco brillante + celestes, un acento cian que brilla (la cara del robot, el propulsor, la lámpara).
use crate::juego::{w, Acab, Armado};
use crate::malla::{add, mulr, rot_y, rot_z, Constructor, V3, ID3};
use jxmotor::escena::ItemDin;
use jxmotor::mat;

/// la cama: dónde está (plano) y cuánto más grande que una de verdad (ancho, alto, largo)
pub const CAMA_POS: (f32, f32) = (0.0, 7.35);
pub const CAMA_ESC: V3 = [1.45, 1.3, 1.45];
const ALFOMBRA: (f32, f32, f32) = (0.5, 4.5, 2.4);
const ROBOT: (f32, f32) = (1.8, 3.7);
const TELE: (f32, f32, f32) = (-3.2, 2.6, 2.5);
const TELE_ESC: f32 = 1.45;
/// la mesa curva: radios de adentro y de afuera, de qué ángulo a qué ángulo (grados, desde +x) y su alto
const MESA: (f32, f32, f32, f32, f32) = (8.7, 9.55, 24.0, 66.0, 0.76);
/// las macetas a los costados de cada arco (grados) a este radio
const MACETAS: [f32; 4] = [16.0, -16.0, 164.0, 196.0];
const MACETA_R: f32 = 8.85;
/// la mesa de luz (a la izquierda de la cama, con su lámpara), el puf celeste y la planta alta de la derecha
const MESITA: (f32, f32) = (-2.3, 7.85);
const PUF: (f32, f32) = (-1.2, 0.3);
const PLANTA: (f32, f32) = (2.55, 8.0);
/// las burbujas que suben flotando: x, y, fase, velocidad (m/s) y tamaño
const BURBUJAS: [(f32, f32, f32, f32, f32); 12] = [(-2.5, -1.5, 0.0, 0.32, 0.9), (1.2, -3.0, 2.3, 0.27, 0.6), (3.8, 1.5, 4.1, 0.36, 1.1), (-4.6, 4.8, 1.2, 0.3, 0.75),
    (0.4, 2.2, 5.6, 0.25, 0.55), (-0.9, -5.6, 3.3, 0.34, 0.95), (5.2, -2.4, 0.8, 0.29, 0.7), (-5.6, -1.0, 6.2, 0.31, 0.85), (2.6, 5.0, 2.9, 0.26, 0.6),
    (-3.0, 1.6, 7.0, 0.28, 0.7), (4.4, 4.6, 5.0, 0.33, 0.8), (0.0, -1.8, 1.7, 0.3, 1.0)];

/// lo que se mueve o cambia en cada cuadro, y con qué se choca
pub struct Interior {
    cara: (ItemDin, [i64; 2]),
    tele: Vec<ItemDin>,
    tele_az: f32,
    antena: (ItemDin, V3),
    burbuja: ItemDin,
    /// círculos (x, y, radio) y cajas (x0, x1, y0, y1) del plano, y el tramo de la mesa (radio de adentro, de afuera, grados)
    pub circulos: Vec<(f32, f32, f32)>, pub cajas: Vec<(f32, f32, f32, f32)>, pub mesa: (f32, f32, f32, f32),
}

/// matriz columna por columna: traslación t, rotación r y escala e
pub fn matriz(r: &[[f32; 3]; 3], e: V3, t: V3) -> [f32; 16] {
    let mut m = mat::id();
    for j in 0..3 { for i in 0..3 { m[j * 4 + i] = r[i][j] * e[j]; } }
    m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; m
}

/// pone una pieza fija (malla + material) en la lista de lo que se dibuja siempre
fn pieza(a: &mut Armado, _f: &mut Vec<ItemDin>, c: &Constructor, tex: &'static str, ac: Acab) {
    if c.i.is_empty() { return; }
    a.fijo(c, tex, ac);
}

fn cama(a: &mut Armado, f: &mut Vec<ItemDin>) {
    let t = w(CAMA_POS.0, CAMA_POS.1, 0.0);
    let mut base = Constructor::nuevo(); base.caja_redonda([0.0, 0.16, 0.0], [1.8, 0.32, 2.15], 0.07, 3, 1, &ID3, &|q| q);
    let mut colchon = Constructor::nuevo(); colchon.caja_redonda([0.0, 0.43, 0.0], [1.7, 0.22, 2.05], 0.08, 3, 1, &ID3, &|q| q);
    let mut alm = Constructor::nuevo();
    for (x, g) in [(-0.42f32, 5.0f32), (0.42, -6.0)] {
        let (k0, i0) = (alm.p.len(), alm.i.len());
        alm.caja_redonda([x, 0.66, -0.74], [0.74, 0.27, 0.46], 0.1, 4, 6, &mulr(&rot_y(g), &crate::malla::rot_x(-10.0)), &|q: V3| {
            let borde = (q[0].abs() / 0.37).max(q[2].abs() / 0.23).min(1.0);
            [q[0] * (1.0 + 0.04 * (1.0 - borde)), q[1] * (1.0 - 0.7 * borde.powi(3)) + 0.015, q[2]]
        });
        alm.suavizar(k0, i0);
    }
    // (el acolchado cuelga sobre los costados del colchón, más gordo en el medio, con bultos y el doblez de arriba)
    let mut acol = Constructor::nuevo();
    acol.caja_redonda([0.0, 0.51, 0.34], [1.82, 0.3, 1.52], 0.13, 4, 12, &ID3, &|q: V3| {
        let mut y = q[1];
        if y > 0.0 {
            let k = (y / 0.15).min(1.0); let lado = (q[0].abs() / 0.91).powi(4);
            y += k * (0.05 * ((q[0] * 3.3 + 0.4).sin() * (q[2] * 2.6).sin() + 0.6 * (q[0] * 5.7 + q[2] * 4.3).sin() * (q[2] * 3.1 + 1.0).cos())
                + 0.06 * (1.0 - lado) + 0.06 * (-((q[2] + 0.68) / 0.09).powi(2)).exp());
        }
        [q[0] * (1.0 + 0.02 * (q[2] * 4.0).sin()), y, q[2]]
    });
    acol.suavizar(0, 0);
    for (mut c, tex) in [(base, "base_cama"), (colchon, "colchon"), (alm, "almohada"), (acol, "acolchado")] {
        c.escalar(0, CAMA_ESC); c.transformar(0, &ID3, t); pieza(a, f, &c, tex, Acab::default());
    }
    let (sx, sy) = (1.35 * CAMA_ESC[0], 1.6 * CAMA_ESC[2]); let (cx, cy) = CAMA_POS;
    let mut som = Constructor::nuevo();
    som.quad([w(cx - sx, cy - sy, 0.035), w(cx + sx, cy - sy, 0.035), w(cx + sx, cy + sy, 0.035), w(cx - sx, cy + sy, 0.035)], [0.0, 1.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
    pieza(a, f, &som, "sombra_cama", Acab { blend: 1, ..Default::default() });
}

/// la alfombra redonda: una losa finita (3 cm: dos pisos al mismo nivel pelean en la profundidad de 16 bits)
fn alfombra(a: &mut Armado, f: &mut Vec<ItemDin>) {
    let (x, y, r) = ALFOMBRA; let mut c = Constructor::nuevo();
    c.disco(w(x, y, 0.03), r, 64, true);
    c.cilindro_t(w(x, y, 0.015), r, r, 0.03, [0.0, 1.0, 0.0], 64, false);
    pieza(a, f, &c, "alfombra", Acab::default());
}

/// una sombra de contacto redonda (estirada sx por sy, girada az grados)
fn sombra(a: &mut Armado, f: &mut Vec<ItemDin>, x: f32, y: f32, sx: f32, sy: f32, az: f32, h: f32, k: f32) {
    let r = rot_y(az); let mut c = Constructor::nuevo();
    let p = |u: f32, v: f32| add(crate::malla::rot(&r, [u * sx, 0.0, v * sy]), w(x, y, h));
    c.quad([p(-1.0, -1.0), p(1.0, -1.0), p(1.0, 1.0), p(-1.0, 1.0)], [0.0, 1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    c.orientar(0, 0);
    pieza(a, f, &c, "sombra_redonda", Acab { blend: 1, c: [1.0, 1.0, 1.0, k], ..Default::default() });
}

/// el robot echado (como un perro): el cuerpo acostado, la cabeza-tele levantada mirando hacia adelante, los brazos
/// estirados en el piso con las manos a los costados de la cabeza. Local: adelante +x, arriba +y
fn robot(a: &mut Armado, f: &mut Vec<ItemDin>) -> ((ItemDin, [i64; 2]), (ItemDin, V3)) {
    let (px, py) = ROBOT; let az = (-7.8 - py).atan2(0.0 - px).to_degrees();
    let r = rot_y(az); let t = w(px, py, 0.0);
    let (mut blanco, mut cuerpo, mut gris, mut brillo, mut cara) = (Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo());
    // el cuerpo (huevo acostado; la textura: v de adelante —cuello— a atrás —propulsor—)
    cuerpo.elipsoide([0.0, 0.38, 0.0], [0.55, 0.38, 0.40], &ID3, 24, 16);
    // el propulsor de atrás: la carcasa gris y el aro cian que brilla
    gris.cilindro_t([-0.55, 0.38, 0.0], 0.22, 0.22, 0.12, [1.0, 0.0, 0.0], 18, true);
    let (mut ps, mut rs) = (vec![], vec![]);
    for k in 0..24 { let th = k as f32 / 24.0 * std::f32::consts::TAU; ps.push([-0.62, 0.38 + 0.16 * th.cos(), 0.16 * th.sin()]); rs.push([0.0, th.cos(), th.sin()]); }
    brillo.tubo(&ps, &rs, 0.045, 8, true);
    // el cuello y la cabeza (inclinada 14 grados hacia arriba)
    gris.cilindro_t([0.52, 0.48, 0.0], 0.13, 0.13, 0.18, [1.0, 0.0, 0.0], 14, true);
    let hc = [0.84, 0.66, 0.0]; let hr = rot_z(14.0);
    let en_cabeza = |q: V3| add(crate::malla::rot(&hr, q), hc);
    blanco.caja_redonda(hc, [0.50, 0.60, 0.80], 0.13, 4, 1, &hr, &|q| q);
    // la pantalla de la cara (un poco adelante de la cara de la caja; u de izquierda a derecha vista de frente)
    let k0 = cara.p.len();
    cara.quad([en_cabeza([0.256, 0.22, 0.31]), en_cabeza([0.256, 0.22, -0.31]), en_cabeza([0.256, -0.21, -0.31]), en_cabeza([0.256, -0.21, 0.31])],
        crate::malla::rot(&hr, [1.0, 0.0, 0.0]), [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    cara.orientar(k0, 0);
    // las orejas y la antena (con la punta que brilla)
    for s in [-1.0f32, 1.0] { gris.cilindro_t(en_cabeza([0.0, 0.02, 0.43 * s]), 0.12, 0.12, 0.09, crate::malla::rot(&hr, [0.0, 0.0, 1.0]), 16, true); }
    gris.cilindro_t(en_cabeza([0.0, 0.40, 0.0]), 0.02, 0.016, 0.22, crate::malla::rot(&hr, [0.0, 1.0, 0.0]), 8, false);
    let punta = en_cabeza([0.0, 0.53, 0.0]);
    // los brazos estirados en el piso: hombro, codo y muñeca con uniones grises, la mano y tres dedos
    for s in [-1.0f32, 1.0] {
        gris.elipsoide([0.22, 0.48, 0.42 * s], [0.1, 0.1, 0.1], &ID3, 12, 8);
        blanco.capsula([0.25, 0.45, 0.47 * s], [0.62, 0.15, 0.62 * s], 0.085);
        gris.elipsoide([0.62, 0.15, 0.62 * s], [0.075, 0.075, 0.075], &ID3, 10, 8);
        blanco.capsula([0.62, 0.14, 0.62 * s], [1.02, 0.12, 0.55 * s], 0.08);
        blanco.elipsoide([1.12, 0.12, 0.52 * s], [0.12, 0.11, 0.12], &ID3, 14, 10);
        for o in [-0.07f32, 0.0, 0.07] { gris.capsula([1.2, 0.09, 0.52 * s + o], [1.34, 0.05, 0.52 * s + o * 1.4], 0.03); }
    }
    for (mut c, tex, ac) in [(blanco, "plastico", Acab::default()), (cuerpo, "robot_cuerpo", Acab::default()), (gris, "gris", Acab::default()),
        (brillo, "brillo", Acab { unlit: 1, ..Default::default() })] {
        c.transformar(0, &r, t); pieza(a, f, &c, tex, ac);
    }
    // la antena: una esferita que brilla (se mueve aparte para titilar)
    let mut ant = Constructor::nuevo(); ant.elipsoide([0.0; 3], [0.055, 0.055, 0.055], &ID3, 10, 8);
    let pa = add(crate::malla::rot(&r, punta), t);
    let (m_ant, t_ant) = a.pieza(&ant, "brillo", Acab { unlit: 1, ..Default::default() });
    // la cara: dos materiales (ojos abiertos y parpadeo: la mitad de la textura cada uno)
    cara.transformar(0, &r, t);
    let m_cara = a.malla(&cara);
    let abiertos = a.mat("robot_cara", Acab { unlit: 1, st: [0.5, 1.0, 0.0, 0.0], ..Default::default() });
    let cerrados = a.mat("robot_cara", Acab { unlit: 1, st: [0.5, 1.0, 0.5, 0.0], ..Default::default() });
    sombra(a, f, px, py, 1.25, 0.95, az, 0.04, 1.0);
    ((a.item(m_cara, abiertos, mat::id()), [abiertos, cerrados]), (a.item(m_ant, t_ant, mat::id()), pa))
}

/// la tele que flota: marco blanco finito, pantalla transparente con NO SIGNAL. Local: la pantalla mira a +x
fn tele(a: &mut Armado, f: &mut Vec<ItemDin>) -> (Vec<ItemDin>, f32) {
    let (x, y, _) = TELE; let az = (-3.0 - y).atan2(0.8 - x).to_degrees();
    let mut marco = Constructor::nuevo();
    marco.caja_redonda([0.0, 0.50, 0.0], [0.07, 0.07, 1.86], 0.03, 3, 1, &ID3, &|q| q);
    marco.caja_redonda([0.0, -0.49, 0.0], [0.08, 0.12, 1.86], 0.035, 3, 1, &ID3, &|q| q);
    for s in [-1.0f32, 1.0] { marco.caja_redonda([0.0, 0.0, 0.895 * s], [0.07, 1.05, 0.07], 0.03, 3, 1, &ID3, &|q| q); }
    let mut led = Constructor::nuevo(); led.elipsoide([0.045, -0.49, -0.72], [0.012, 0.012, 0.03], &ID3, 8, 6);
    let mut pant = Constructor::nuevo();
    pant.quad([[0.0, 0.465, 0.86], [0.0, 0.465, -0.86], [0.0, -0.43, -0.86], [0.0, -0.43, 0.86]], [1.0, 0.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    pant.orientar(0, 0);
    let mut v = vec![];
    for (c, tex, ac) in [(&marco, "plastico", Acab::default()), (&led, "brillo", Acab { unlit: 1, ..Default::default() }), (&pant, "tele", Acab { blend: 1, unlit: 1, ..Default::default() })] {
        let (m, t) = a.pieza(c, tex, ac); v.push(a.item(m, t, mat::id()));
    }
    sombra(a, f, x, y, 1.6 * TELE_ESC, 0.55 * TELE_ESC, az, 0.045, 0.3);
    (v, az)
}

/// la mesa curva que sigue la pared del domo, con sus patas, el borde celeste y tres cosas arriba
fn mesa(a: &mut Armado, f: &mut Vec<ItemDin>) {
    let (ri, ro, a0, a1, h) = MESA; let esp = 0.05; let n = 28;
    let p = |r: f32, g: f32, z: f32| { let g = g.to_radians(); w(r * g.cos(), r * g.sin(), z) };
    let g = |k: u32| a0 + (a1 - a0) * k as f32 / n as f32;
    let mut top = Constructor::nuevo();
    let k0 = top.p.len();
    let cuad = |c: &mut Constructor, q: [V3; 4], nn: V3, uv: [[f32; 2]; 4]| c.quad(q, nn, uv);
    for k in 0..n {
        let (g0, g1) = (g(k), g(k + 1)); let (u0, u1) = (k as f32 / n as f32 * 6.0, (k + 1) as f32 / n as f32 * 6.0);
        cuad(&mut top, [p(ri, g0, h), p(ro, g0, h), p(ro, g1, h), p(ri, g1, h)], [0.0, 1.0, 0.0], [[u0, 0.0], [u0, 1.0], [u1, 1.0], [u1, 0.0]]);
        cuad(&mut top, [p(ri, g0, h - esp), p(ri, g1, h - esp), p(ro, g1, h - esp), p(ro, g0, h - esp)], [0.0, -1.0, 0.0], [[u0, 0.0], [u1, 0.0], [u1, 1.0], [u0, 1.0]]);
        for (r, s) in [(ri, -1.0f32), (ro, 1.0)] {
            let nm = |gg: f32| { let gg = gg.to_radians(); w(gg.cos() * s, gg.sin() * s, 0.0) };
            let k = top.p.len() as u32;
            for (q, nn, uv) in [(p(r, g0, h - esp), nm(g0), [u0, 0.0]), (p(r, g1, h - esp), nm(g1), [u1, 0.0]), (p(r, g1, h), nm(g1), [u1, 0.1]), (p(r, g0, h), nm(g0), [u0, 0.1])] {
                top.p.push(q); top.n.push(nn); top.uv.push(uv);
            }
            top.i.extend_from_slice(&[k, k + 1, k + 2, k, k + 2, k + 3]);
        }
    }
    for (gg, s) in [(a0, -1.0f32), (a1, 1.0)] {
        let t = gg.to_radians(); let nn = w(-t.sin() * s, t.cos() * s, 0.0);
        cuad(&mut top, [p(ri, gg, h - esp), p(ro, gg, h - esp), p(ro, gg, h), p(ri, gg, h)], nn, [[0.0, 0.0], [1.0, 0.0], [1.0, 0.1], [0.0, 0.1]]);
    }
    top.orientar(k0, 0);
    // las patas (blancas) y el borde redondeado celeste de arriba, adentro y afuera
    for gg in [a0 + 4.0, (a0 + a1) * 0.5, a1 - 4.0] { for r in [ri + 0.12, ro - 0.12] { top.cilindro_t(p(r, gg, (h - esp) * 0.5), 0.035, 0.03, h - esp, [0.0, 1.0, 0.0], 10, false); } }
    pieza(a, f, &top, "plastico", Acab::default());
    let mut borde = Constructor::nuevo();
    for r in [ri, ro] {
        let (mut ps, mut rs) = (vec![], vec![]);
        for k in 0..=n { let gg = g(k); ps.push(p(r, gg, h - esp * 0.5)); let t = gg.to_radians(); rs.push(w(t.cos() * if r == ri { -1.0 } else { 1.0 }, t.sin() * if r == ri { -1.0 } else { 1.0 }, 0.0)); }
        borde.tubo(&ps, &rs, esp * 0.62, 8, false);
    }
    pieza(a, f, &borde, "costilla", Acab::default());
    // arriba: la lámpara de orbe, una plantita en maceta y discos de colores
    let rm = (ri + ro) * 0.5;
    let mut lam = Constructor::nuevo(); lam.cilindro_t(p(rm, a0 + 7.0, h + 0.03), 0.1, 0.08, 0.06, [0.0, 1.0, 0.0], 16, true);
    pieza(a, f, &lam, "plastico", Acab::default());
    let mut orbe = Constructor::nuevo(); orbe.elipsoide(p(rm, a0 + 7.0, h + 0.22), [0.16, 0.16, 0.16], &ID3, 16, 12);
    pieza(a, f, &orbe, "orbe", Acab { unlit: 1, ..Default::default() });
    maceta(a, f, rm, (a0 + a1) * 0.5, h, 0.13, 0.22, 0.36);
    for (k, c) in [[0.55f32, 0.88, 1.0, 1.0], [1.0, 1.0, 1.0, 1.0], [0.72, 1.0, 0.55, 1.0]].iter().enumerate() {
        let mut d = Constructor::nuevo(); d.cilindro_t(p(rm, a1 - 8.0, h + 0.012 + k as f32 * 0.02), 0.13, 0.13, 0.016, [0.0, 1.0, 0.0], 20, true);
        pieza(a, f, &d, "plastico", Acab { c: *c, ..Default::default() });
    }
}

/// una maceta blanca con borde celeste y un arbusto (radio de la maceta, alto, escala del arbusto); se apoya en h
fn maceta(a: &mut Armado, f: &mut Vec<ItemDin>, r: f32, gg: f32, h: f32, rad: f32, alto: f32, esc: f32) {
    let t = gg.to_radians(); let (x, y) = (r * t.cos(), r * t.sin());
    let mut m = Constructor::nuevo(); m.cilindro_t(w(x, y, h + alto * 0.5), rad * 0.78, rad, alto, [0.0, 1.0, 0.0], 20, true);
    pieza(a, f, &m, "plastico", Acab::default());
    let (mut ps, mut rs) = (vec![], vec![]);
    for k in 0..24 { let th = k as f32 / 24.0 * std::f32::consts::TAU; ps.push(w(x + rad * th.cos(), y + rad * th.sin(), h + alto)); rs.push(w(th.cos(), th.sin(), 0.0)); }
    let mut aro = Constructor::nuevo(); aro.tubo(&ps, &rs, rad * 0.1, 8, true);
    pieza(a, f, &aro, "costilla", Acab::default());
    let mut hojas = Constructor::nuevo(); hojas.sumar(&a.arbusto, &rot_y(gg * 3.0), [esc, esc, esc], w(x, y, h + alto * 0.85));
    pieza(a, f, &hojas, "hojas", Acab { cut: 1, fol: 1, c: [0.85, 0.95, 0.8, 1.0], ..Default::default() });
}

pub fn armar(a: &mut Armado, f: &mut Vec<ItemDin>) -> Interior {
    cama(a, f); alfombra(a, f);
    let (cara, antena) = robot(a, f);
    let (tele, tele_az) = tele(a, f);
    mesa(a, f);
    for g in MACETAS { maceta(a, f, MACETA_R, g, 0.0, 0.3, 0.55, 0.85); }
    // la planta alta a la derecha de la cama
    let (r, g) = ((PLANTA.0 * PLANTA.0 + PLANTA.1 * PLANTA.1).sqrt(), PLANTA.1.atan2(PLANTA.0).to_degrees());
    maceta(a, f, r, g, 0.0, 0.34, 0.7, 1.25);
    // la mesa de luz con su lámpara de orbe y la manija del cajón
    let (x, y) = MESITA;
    let mut m = Constructor::nuevo(); m.caja_redonda(w(x, y, 0.29), [0.56, 0.58, 0.48], 0.07, 3, 1, &ID3, &|q| q);
    m.cilindro_t(w(x, y, 0.62), 0.1, 0.08, 0.06, [0.0, 1.0, 0.0], 16, true);
    pieza(a, f, &m, "plastico", Acab::default());
    let mut mj = Constructor::nuevo(); mj.caja_redonda(w(x, y - 0.245, 0.36), [0.3, 0.035, 0.03], 0.012, 2, 1, &ID3, &|q| q);
    pieza(a, f, &mj, "costilla", Acab::default());
    let mut o = Constructor::nuevo(); o.elipsoide(w(x, y, 0.8), [0.15, 0.15, 0.15], &ID3, 16, 12);
    pieza(a, f, &o, "orbe", Acab { unlit: 1, ..Default::default() });
    sombra(a, f, x, y, 0.5, 0.45, 0.0, 0.036, 0.6);
    // el puf celeste (tela de la base de la cama, teñida)
    let (x, y) = PUF;
    let mut p = Constructor::nuevo(); p.elipsoide(w(x, y, 0.3), [0.62, 0.33, 0.62], &ID3, 24, 14);
    pieza(a, f, &p, "base_cama", Acab { c: [0.62, 0.92, 1.0, 1.0], ..Default::default() });
    sombra(a, f, x, y, 0.8, 0.8, 0.0, 0.036, 0.9);
    // la burbuja: un cuadrado que se gira hacia la cámara en cada cuadro
    let mut b = Constructor::nuevo();
    b.quad([[-0.5, -0.5, 0.0], [0.5, -0.5, 0.0], [0.5, 0.5, 0.0], [-0.5, 0.5, 0.0]], [0.0, 0.0, 1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
    let (mb, tb) = a.pieza(&b, "burbuja", Acab { blend: 1, unlit: 1, ..Default::default() }); let burbuja = a.item(mb, tb, mat::id());
    let (cx, cy) = CAMA_POS; let (hx, hy) = (0.9 * CAMA_ESC[0] + 0.35, 1.075 * CAMA_ESC[2] + 0.35);
    let mut circulos = vec![(ROBOT.0, ROBOT.1, 1.05), (PUF.0, PUF.1, 0.95), (PLANTA.0, PLANTA.1, 0.65), (MESITA.0, MESITA.1, 0.65)];
    for g in MACETAS { let t = g.to_radians(); circulos.push((MACETA_R * t.cos(), MACETA_R * t.sin(), 0.62)); }
    Interior { cara, tele, tele_az, antena, burbuja, circulos, cajas: vec![(cx - hx, cx + hx, cy - hy, cy + hy)], mesa: (MESA.0 - 0.35, MESA.1 + 0.35, MESA.2 - 2.0, MESA.3 + 2.0) }
}

impl Interior {
    /// lo que cambia en cada cuadro: la tele sube y baja (y se mece), el robot parpadea, la antena titila
    pub fn items(&self, t: f32, ojo: V3, out: &mut Vec<ItemDin>) {
        // las burbujas: suben despacio meciéndose, nacen y se apagan achicándose, siempre de frente a la cámara
        for &(x, y, fase, vel, tam) in BURBUJAS.iter() {
            let h = (t * vel + fase * 1.1) % 7.5; let k = (h / 0.6).min(1.0).min((7.5 - h) / 0.8).max(0.0);
            let p = w(x + 0.25 * (t * 0.7 + fase).sin(), y + 0.25 * (t * 0.55 + fase * 2.0).cos(), 0.4 + h);
            let fz = crate::malla::norm([ojo[0] - p[0], ojo[1] - p[1], ojo[2] - p[2]]);
            let rx = crate::malla::norm(crate::malla::cruz([0.0, 1.0, 0.0], fz)); let uy = crate::malla::cruz(fz, rx);
            let r = [[rx[0], uy[0], fz[0]], [rx[1], uy[1], fz[1]], [rx[2], uy[2], fz[2]]];
            let s = tam * k; if s < 0.01 { continue; }
            let mut b = self.burbuja.clone(); b.mm = matriz(&r, [s, s, s], p); b.esf = [p[0], p[1], p[2], s]; out.push(b);
        }
        let (x, y, h) = TELE;
        let pos = w(x, y, h + 0.07 * (t * 1.25).sin()); let az = self.tele_az + 2.5 * (t * 0.62).sin();
        let mm = matriz(&mulr(&rot_y(az), &rot_z(1.5 * (t * 0.9).sin())), [TELE_ESC; 3], pos);
        for it in &self.tele { let mut it = it.clone(); it.mm = mm; it.esf = [pos[0], pos[1], pos[2], 1.1 * TELE_ESC]; out.push(it); }
        let (it, mats) = &self.cara;
        let parpadeo = (t % 4.3) < 0.14 || ((t % 4.3) > 0.32 && (t % 4.3) < 0.42 && (t / 4.3) as i32 % 3 == 0);
        let mut c = it.clone(); c.mat = mats[parpadeo as usize]; out.push(c);
        let (it, p) = &self.antena;
        let s = 0.8 + 0.35 * ((t * 2.2).sin() * 0.5 + 0.5);
        let mut c = it.clone(); c.mm = matriz(&ID3, [s; 3], *p); c.esf = [p[0], p[1], p[2], 0.1]; out.push(c);
    }
}
