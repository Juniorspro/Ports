//! El otro lado de la puerta negra (capítulo 3). Detrás de la pared del cielo hay un vacío oscuro encerrado en otro
//! domo, el de las neuronas (rayas cian que de a poco se prenden). De la puerta sale un camino de baldosas de vidrio
//! que se van prendiendo (son partículas del motor: cada una con su brillo, sin rehacer mallas) hasta una pared de
//! metal con su puerta y la luz en triángulo arriba; atrás, la sala de piso estilo Portal con la pistola tirada.
//!
//! Los dos mundos están pegados pero no se ven entre sí: el cielo y el domo de neuronas tienen un hueco justo del
//! tamaño de la puerta (las celdas de esa zona se parten en pedacitos y se sacan las del hueco) y una manga negra une
//! los dos huecos; los triángulos de atrás de cada domo no se dibujan. Mientras la puerta está cerrada, el cuadrado
//! negro tapa la manga.
use crate::decor::matriz;
use crate::juego::{w, Acab, Armado};
use crate::malla::{add, rot_y, Constructor, V3, ID3};
use jxmotor::escena::ItemDin;

/// el camino: dónde empieza (x del plano, pegado a la puerta negra), cuántas filas de baldosas y su lado
pub const X0: f32 = 149.25;
pub const FILAS: usize = 63;
pub const LADO: f32 = 1.0;
/// la pared de metal del fondo (x de su cara de adelante) y la sala de atrás (hasta dónde va, medio ancho, alto)
pub const PUERTA_X: f32 = X0 + FILAS as f32 * LADO + 0.75;
pub const SALA_X1: f32 = PUERTA_X + 22.0;
pub const SALA_Y: f32 = 9.0;
pub const SALA_H: f32 = 8.0;
/// la puerta de metal: ancho y alto (la bisagra a la izquierda mirando hacia adentro: y = +ancho/2)
pub const P_ANCHO: f32 = 1.8;
pub const P_ALTO: f32 = 3.0;
/// el domo de neuronas: centro (x del plano, en y = 0 y al ras del camino) y radio
pub const DOMO_X: f32 = 200.5;
pub const DOMO_R: f32 = 50.0;
/// dónde está la pistola (x, y del plano: flota sobre el estrado redondo del medio de la sala), a qué alto y el radio
/// del estrado
pub const ARMA: (f32, f32) = (PUERTA_X + 12.5, 0.0);
pub const ARMA_H: f32 = 1.45;
pub const ESTRADO_R: f32 = 2.0;
/// la red de neuronas: en cuántos grupos (se prenden de a uno, del más cercano al más lejano de ORIGEN, donde aparece
/// Tom) y cuántas tiras de luz tiene el techo de la sala; Tom: cuántos cuadros y lo ancho de cada uno
pub const GRUPOS: usize = 8;
pub const LUCES: usize = 6;
pub const ORIGEN: (f32, f32, f32) = (X0 + 5.2, 0.0, 1.0);
pub const TOM_CUADROS: usize = 8;
pub const TOM_ASP: f32 = 0.62;
/// el hueco de la puerta negra en los dos domos: medio ancho y alto (un poco más que la puerta con su marco)
pub const HUECO: (f32, f32) = (2.05, 5.85);
/// el cuadrado negro: centro x, medio ancho y alto (lo mismo que campo::NEGRO)
const NX: f32 = crate::campo::NEGRO.0;
const NL: f32 = crate::campo::NEGRO.2;
const N_ALTO: f32 = 5.4;

/// ¿cae en el hueco de la puerta? (plano x, y, alto; x lado: >0 para el cielo, <0 para el domo de neuronas)
fn en_hueco(p: V3) -> bool { let (x, h, y) = (p[0], p[1], -p[2]); x > 100.0 && x < 160.0 && y.abs() < HUECO.0 && h > -0.4 && h < HUECO.1 }

/// una esfera (o media) vista desde adentro, en grilla de latitud y longitud; las celdas a menos de `parte` metros de
/// `cerca` se parten en k×k y se saca lo que cae en el hueco. centro (motor) y radio; el azimut va de az0 (grados) en
/// sentido `dir`; la elevación de e0 a e1; el mapa: (u, v) por (vuelta 0..1, elevación 0..1)
pub fn esfera_con_hueco(c: &mut Constructor, centro: V3, r: f32, nu: u32, nv: u32, e0: f32, e1: f32, az0: f32, dir: f32, uv: &dyn Fn(f32, f32) -> [f32; 2], cerca: V3, parte: f32, k: u32) {
    let i0 = c.i.len();
    let punto = |u: f32, v: f32| -> (V3, V3) {
        let az = (az0 + dir * u * 360.0).to_radians(); let el = (e0 + (e1 - e0) * v).to_radians();
        let d = [el.cos() * az.cos(), el.sin(), -el.cos() * az.sin()];
        (add(centro, crate::malla::esc(d, r)), [-d[0], -d[1], -d[2]])
    };
    let dist = |p: V3| ((p[0] - cerca[0]).powi(2) + (p[1] - cerca[1]).powi(2) + (p[2] - cerca[2]).powi(2)).sqrt();
    for j in 0..nv { for i in 0..nu {
        let (u0, u1, v0, v1) = (i as f32 / nu as f32, (i + 1) as f32 / nu as f32, j as f32 / nv as f32, (j + 1) as f32 / nv as f32);
        let esquinas = [punto(u0, v0).0, punto(u1, v0).0, punto(u1, v1).0, punto(u0, v1).0];
        let parte = esquinas.iter().any(|p| dist(*p) < parte) || dist(crate::malla::esc(add(add(esquinas[0], esquinas[1]), add(esquinas[2], esquinas[3])), 0.25)) < parte;
        let n = if parte { k } else { 1 };
        for b in 0..n { for a in 0..n {
            let (ua, ub) = (u0 + (u1 - u0) * a as f32 / n as f32, u0 + (u1 - u0) * (a + 1) as f32 / n as f32);
            let (va, vb) = (v0 + (v1 - v0) * b as f32 / n as f32, v0 + (v1 - v0) * (b + 1) as f32 / n as f32);
            let q = [punto(ua, va), punto(ub, va), punto(ub, vb), punto(ua, vb)];
            let m = crate::malla::esc(add(add(q[0].0, q[1].0), add(q[2].0, q[3].0)), 0.25);
            if parte && en_hueco(m) { continue; }
            let kk = c.p.len() as u32;
            for (p, nn) in q.iter() { c.p.push(*p); c.n.push(*nn); }
            for (uu, vv) in [(ua, va), (ub, va), (ub, vb), (ua, vb)] { c.uv.push(uv(uu, vv)); }
            c.i.extend_from_slice(&[kk, kk + 1, kk + 2, kk, kk + 2, kk + 3]);
        } }
    } }
    c.orientar(0, i0);
}

/// lo que se ve del otro lado según cómo va la historia
#[derive(Clone, Copy, Default)]
pub struct Vista {
    /// el fondo del domo (0..1), cada grupo de la red de neuronas (0..1), cada tira de luz del techo (0..1) y la puerta
    /// (0 cerrada, 1 abierta)
    pub domo: f32, pub red: [f32; GRUPOS], pub techo: [f32; LUCES], pub puerta: f32,
    /// la luz en triángulo prendida; el cuadrado negro (la puerta cerrada) se dibuja; se dibuja el lado de allá
    pub triangulo: bool, pub negra: bool, pub lado: bool,
    /// adentro de la sala con la puerta cerrada: no hace falta el vacío de afuera
    pub sala: bool,
    /// la pistola: cuánto giró (grados) y si está; Tom (el sprite): dónde (plano), qué cuadro y cuánto respira
    pub arma: Option<f32>, pub tom: Option<([f32; 3], usize, f32)>,
}

/// la red de neuronas: las líneas (en el motor) con su grupo, y los somas (dónde, grupo, tamaño)
pub struct Red { pub lineas: Vec<(Vec<V3>, usize)>, pub somas: Vec<(V3, usize, f32)> }

pub struct Otro {
    domo: ItemDin, domo_mats: [i64; 6],
    red: Vec<ItemDin>, red_mats: [i64; 10], pub neuronas: Red,
    fijo: Vec<ItemDin>, manga: ItemDin, negra: ItemDin,
    luces: Vec<ItemDin>, luz_mats: [i64; 4],
    puerta: Vec<ItemDin>, tri: ItemDin, tri_mats: [i64; 2],
    arma: ItemDin, tom: ItemDin, tom_mats: Vec<i64>,
    /// las cajas para chocar del lado de allá (x0, x1, y0, y1): las paredes de la sala
    pub cajas: Vec<(f32, f32, f32, f32)>,
}

/// las baldosas del camino: centro (x, y del plano) y cuándo se prende cada una (en filas desde la puerta: las de los
/// costados, sueltas, un poco después)
pub fn baldosas() -> Vec<(f32, f32, f32)> {
    let mut v = vec![];
    let h = |k: usize, s: u32| (((k as f32 * 12.9898 + s as f32 * 78.233).sin() * 43758.545).fract()).abs();
    for k in 0..FILAS {
        let x = X0 + (k as f32 + 0.5) * LADO;
        for c in [-1.0f32, 0.0, 1.0] { v.push((x, c * LADO, k as f32)); }
        // (los bordes desparejos: algunas sueltas a los costados)
        for (s, sd) in [(1u32, 1.0f32), (2, -1.0)] {
            if h(k, s) < 0.3 && k > 6 { v.push((x, sd * 2.0 * LADO, k as f32 + 0.6)); }
            if h(k, s + 2) < 0.1 && k > 7 { v.push((x, sd * 3.0 * LADO, k as f32 + 1.2)); }
        }
    }
    v
}

struct Az(u32);
impl Az { fn f(&mut self) -> f32 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 17; self.0 ^= self.0 << 5; (self.0 % 1_000_000) as f32 / 1_000_000.0 } fn s(&mut self) -> f32 { self.f() * 2.0 - 1.0 } }
fn nrm(a: V3) -> V3 { crate::malla::norm(a) }
fn sum(a: V3, b: V3, k: f32) -> V3 { [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k] }

/// la red: somas en una cáscara alrededor del camino (lejos del camino y de la sala), cada uno con dendritas que se
/// ramifican y un axón largo que va hacia otro soma. Todo en el motor
/// ¿un punto (motor) cae cerca del camino o de la sala? (ahí no van líneas: atravesarían lo que se camina)
fn prohibido(p: V3) -> bool {
    let (x, h, y) = (p[0], p[1], -p[2]);
    (x > X0 - 2.0 && x < PUERTA_X && y.abs() < 4.5 && h > -3.5 && h < 7.0) || (x > PUERTA_X - 3.0 && y.abs() < SALA_Y + 3.0 && h > -3.0 && h < SALA_H + 3.0) || x < X0 + 4.0
}
fn red_neuronas() -> Red {
    let mut az = Az(0x2545_F491); let c = w(DOMO_X, 0.0, 0.0); let o = w(ORIGEN.0, ORIGEN.1, ORIGEN.2);
    let mut somas: Vec<V3> = vec![];
    while somas.len() < 44 {
        let d = nrm([az.s(), az.s() * 0.8, az.s()]); let r = 20.0 + 25.0 * az.f(); let p = sum(c, d, r);
        let (px, ph, py) = (p[0], p[1], -p[2]);
        let lejos_camino = py.abs() > 6.5 || ph < -7.0 || ph > 9.0;
        let fuera_sala = !(px > PUERTA_X - 3.0 && py.abs() < SALA_Y + 4.0 && ph < SALA_H + 4.0 && ph > -3.0);
        if lejos_camino && fuera_sala && px > X0 + 8.0 { somas.push(p); }
    }
    let dmax = somas.iter().map(|p| ((p[0] - o[0]).powi(2) + (p[1] - o[1]).powi(2) + (p[2] - o[2]).powi(2)).sqrt()).fold(1.0f32, f32::max);
    let grupo = |p: V3| ((((p[0] - o[0]).powi(2) + (p[1] - o[1]).powi(2) + (p[2] - o[2]).powi(2)).sqrt() / dmax * GRUPOS as f32) as usize).min(GRUPOS - 1);
    let mut lineas = vec![]; let mut ss = vec![];
    for (i, &p) in somas.iter().enumerate() {
        let g = grupo(p); ss.push((p, g, 0.5 + 0.5 * az.f()));
        // (las dendritas: caminatas que se curvan; alguna se abre en dos)
        for _ in 0..5 {
            let mut d = nrm([az.s(), az.s(), az.s()]); let mut q = p; let mut l = vec![q]; let n = 6 + (az.f() * 5.0) as usize;
            for k in 0..n {
                d = nrm(sum(d, [az.s(), az.s(), az.s()], 0.45)); q = sum(q, d, 1.0 + 0.4 * az.f()); if prohibido(q) { break; } l.push(q);
                if k == 3 && az.f() < 0.5 { let mut d2 = nrm(sum(d, [az.s(), az.s(), az.s()], 1.2)); let mut q2 = q; let mut l2 = vec![q2];
                    for _ in 0..4 { d2 = nrm(sum(d2, [az.s(), az.s(), az.s()], 0.4)); q2 = sum(q2, d2, 0.9); if prohibido(q2) { break; } l2.push(q2); } if l2.len() > 1 { lineas.push((l2, g)); } }
            }
            if l.len() > 1 { lineas.push((l, g)); }
        }
        // (el axón: hacia otro soma, ondulando)
        let j = (i + 1 + (az.f() * (somas.len() - 1) as f32) as usize) % somas.len(); let destino = somas[j];
        let mut q = p; let mut d = nrm(sum(destino, p, -1.0)); let mut l = vec![q];
        for _ in 0..34 {
            let falta = sum(destino, q, -1.0); let lf = (falta[0] * falta[0] + falta[1] * falta[1] + falta[2] * falta[2]).sqrt();
            if lf < 2.0 { break; }
            d = nrm(sum(sum(d, nrm(falta), 0.5), [az.s(), az.s(), az.s()], 0.25)); q = sum(q, d, 1.4); if prohibido(q) { break; } l.push(q);
        }
        if l.len() > 1 { lineas.push((l, g)); }
    }
    Red { lineas, somas: ss }
}

pub fn armar(a: &mut Armado) -> Otro {
    // el domo: el fondo lejano (las rayas de la textura, tenues); el camino flota en la nada; el hueco de la puerta
    let mut d = Constructor::nuevo();
    esfera_con_hueco(&mut d, w(DOMO_X, 0.0, 0.0), DOMO_R, 40, 20, -90.0, 90.0, 0.0, 1.0, &|u, v| [u * 4.0, v * 2.0], w(DOMO_X - DOMO_R, 0.0, 2.5), 9.0, 14);
    let m_domo = a.malla(&d);
    let domo_mats: [i64; 6] = std::array::from_fn(|k| { let l = [0.04f32, 0.09, 0.16, 0.24, 0.32, 0.4][k]; a.mat("neuronas", Acab { unlit: 1, c: [l, l, l, 1.0], ..Default::default() }) });
    let domo = a.item(m_domo, domo_mats[0], jxmotor::mat::id());
    // la red de neuronas en 3D: cada tramo, dos tiras cruzadas (se ven desde cualquier lado) que se suman a la imagen
    let neuronas = red_neuronas(); let mut grupos: Vec<Constructor> = (0..GRUPOS).map(|_| Constructor::nuevo()).collect();
    for (l, g) in &neuronas.lineas {
        let n = l.len();
        for k in 0..n - 1 {
            let (p, q) = (l[k], l[k + 1]); let dir = nrm(sum(q, p, -1.0));
            let a1 = { let c = crate::malla::cruz(dir, [0.0, 1.0, 0.0]); if crate::malla::punto(c, c) < 1e-4 { [1.0, 0.0, 0.0] } else { nrm(c) } };
            let a2 = nrm(crate::malla::cruz(dir, a1));
            let ancho = 0.11 * (1.0 - 0.6 * k as f32 / n as f32) + 0.03;
            for ax in [a1, a2] {
                let (p0, p1, q1, q0) = (sum(p, ax, -ancho), sum(p, ax, ancho), sum(q, ax, ancho), sum(q, ax, -ancho));
                grupos[*g].quad([p0, p1, q1, q0], crate::malla::cruz(ax, dir), [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
            }
        }
    }
    let red_mats: [i64; 10] = std::array::from_fn(|k| { let l = k as f32 / 9.0; a.mat("linea", Acab { unlit: 1, add: 1, blend: 1, c: [0.32 * l, 0.82 * l, 1.0 * l, 1.0], ..Default::default() }) });
    let red: Vec<ItemDin> = grupos.iter().map(|c| { let m = a.malla(c); a.item(m, red_mats[0], jxmotor::mat::id()) }).collect();
    let mut fijo = vec![];
    // la manga negra que une los dos huecos (cajas: se ven de los dos lados) y el cuadrado negro
    let mut mg = Constructor::nuevo(); let (x0, x1) = (NX + 0.1, X0 + 5.15); let cx = (x0 + x1) * 0.5; let lx = x1 - x0;
    for sd in [-1.0f32, 1.0] { mg.caja(w(cx, sd * (NL * 0.5 + 0.21), N_ALTO * 0.5 + 0.1), [lx, N_ALTO + 0.4, 0.2], 1.0, &ID3); }
    mg.caja(w(cx, 0.0, N_ALTO + 0.2), [lx, 0.2, NL + 0.62], 1.0, &ID3);
    mg.caja(w(cx, 0.0, -0.09), [lx, 0.16, NL + 0.62], 1.0, &ID3);
    let (m, t) = a.pieza(&mg, "negro", Acab { unlit: 1, ..Default::default() }); let manga = a.item(m, t, jxmotor::mat::id());
    let mut ng = Constructor::nuevo(); ng.caja(w(NX, 0.0, N_ALTO * 0.5), [0.5, N_ALTO, NL], 1.0, &ID3);
    let (m, t) = a.pieza(&ng, "negro", Acab { unlit: 1, ..Default::default() }); let negra = a.item(m, t, jxmotor::mat::id());
    // ---- la sala ----
    let (px, sy, sh) = (PUERTA_X, SALA_Y, SALA_H); let e = 0.3; let x1 = SALA_X1; let mut az = Az(0x1234_ABCD);
    // el frente de metal (con el hueco de la puerta, el marco y costillas) visto desde el camino
    let mut fr = Constructor::nuevo();
    let ancho_lado = sy - P_ANCHO * 0.5;
    for sd in [-1.0f32, 1.0] { fr.caja(w(px - e * 0.5, sd * (P_ANCHO * 0.5 + ancho_lado * 0.5), sh * 0.5), [e, sh, ancho_lado], 1.2, &ID3); }
    fr.caja(w(px - e * 0.5, 0.0, (P_ALTO + sh) * 0.5), [e, sh - P_ALTO, P_ANCHO], 1.2, &ID3);
    for sd in [-1.0f32, 1.0] { fr.caja(w(px - e - 0.08, sd * (P_ANCHO * 0.5 + 0.12), P_ALTO * 0.5 + 0.06), [0.16, P_ALTO + 0.12, 0.24], 0.6, &ID3); }
    fr.caja(w(px - e - 0.08, 0.0, P_ALTO + 0.12), [0.16, 0.24, P_ANCHO + 0.48], 0.6, &ID3);
    for yy in [-7.6f32, -5.0, -2.6, 2.6, 5.0, 7.6] { fr.caja(w(px - e - 0.06, yy, sh * 0.5), [0.12, sh, 0.24], 0.6, &ID3); }
    for hh in [sh - 0.2, 5.4] { fr.caja(w(px - e - 0.06, 0.0, hh), [0.12, 0.3, sy * 2.0], 0.6, &ID3); }
    // (y las paredes de afuera de la sala, también de metal: de lejos se ve un bloque, no una pared suelta)
    for sd in [-1.0f32, 1.0] { fr.caja(w((px + x1) * 0.5, sd * (sy + 0.45), sh * 0.5), [x1 - px, sh, 0.3], 1.6, &ID3); }
    fr.caja(w(x1 + 0.45, 0.0, sh * 0.5), [0.3, sh, sy * 2.0 + 1.2], 1.6, &ID3);
    fr.caja(w((px + x1) * 0.5, 0.0, sh + 0.45), [x1 - px + 0.9, 0.3, sy * 2.0 + 1.2], 1.6, &ID3);
    let (m, t) = a.pieza(&fr, "metal", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    // el piso: losas variadas de 8 m de textura, con la cruz cian centrada en el estrado
    let mut pi = Constructor::nuevo(); let uv = |x: f32, y: f32| [(x - (ARMA.0 - 4.0)) / 8.0, (y + 4.0) / 8.0];
    // (con el agujero del tubo-ascensor del capítulo 4: la plataforma baja por ahí)
    let (tx, ty) = crate::complejo::S3_TUBO; let hl = 0.8;
    for (a0, a1, b0, b1) in [(px, x1, -sy, ty - hl), (px, x1, ty + hl, sy), (px, tx - hl, ty - hl, ty + hl), (tx + hl, x1, ty - hl, ty + hl)] {
        pi.quad([w(a0, b0, 0.0), w(a1, b0, 0.0), w(a1, b1, 0.0), w(a0, b1, 0.0)], [0.0, 1.0, 0.0], [uv(a0, b0), uv(a1, b0), uv(a1, b1), uv(a0, b1)]);
    }
    pi.orientar(0, 0);
    let (m, t) = a.pieza(&pi, "piso_sala", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    // las paredes de adentro: abajo la franja oscura con rejillas; arriba paneles blancos de tres clases mezcladas (al azar,
    // corridos y dados vuelta: no se nota que se repiten) y pilastras de metal oscuro cada 4,5 m
    let mut fr2 = Constructor::nuevo(); let mut pans = [Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo()]; let mut pil = Constructor::nuevo();
    let franja = 1.2; let hp = (sh - franja) * 0.5;
    // (cada pared: de dónde a dónde en el plano, hacia dónde mira)
    let paredes: [((f32, f32), (f32, f32), V3); 4] = [((px, sy), (x1, sy), [0.0, 0.0, 1.0]), ((x1, -sy), (px, -sy), [0.0, 0.0, -1.0]), ((x1, sy), (x1, -sy), [-1.0, 0.0, 0.0]), ((px, -sy), (px, sy), [1.0, 0.0, 0.0])];
    for (a0, b0, n) in paredes {
        let largo = ((b0.0 - a0.0).powi(2) + (b0.1 - a0.1).powi(2)).sqrt(); let (dx, dy) = ((b0.0 - a0.0) / largo, (b0.1 - a0.1) / largo);
        let en = |s: f32, h: f32| { let (x, y) = (a0.0 + dx * s, a0.1 + dy * s); let p = w(x, y, h); [p[0] + n[0] * 0.01, p[1], p[2] + n[2] * 0.01] };
        fr2.quad([en(0.0, 0.0), en(largo, 0.0), en(largo, franja), en(0.0, franja)], n, [[0.0, 0.0], [largo / 2.0, 0.0], [largo / 2.0, 1.0], [0.0, 1.0]]);
        let mut s = 0.0;
        while s < largo - 0.01 {
            let wd = (3.0f32).min(largo - s);
            for f in 0..2 {
                // (en la pared del frente, el hueco de la puerta no se tapa)
                let (h0, h1) = (franja + f as f32 * hp, franja + (f + 1) as f32 * hp);
                let es_frente = n[0] > 0.5; let (ya, yb) = (a0.1 + dy * s, a0.1 + dy * (s + wd));
                if es_frente && h0 < P_ALTO && ya.min(yb) < P_ANCHO * 0.5 + 0.2 && ya.max(yb) > -P_ANCHO * 0.5 - 0.2 { continue; }
                let k = (az.f() * 3.0) as usize % 3; let (u0, v0) = ((az.f() * 2.0).floor() * 0.5, (az.f() * 2.0).floor() * 0.5); let flip = az.f() < 0.5;
                let (ua, ub) = if flip { (u0 + 0.5, u0) } else { (u0, u0 + 0.5) };
                pans[k].quad([en(s, h0), en(s + wd, h0), en(s + wd, h1), en(s, h1)], n, [[ua, v0 + 0.5], [ub, v0 + 0.5], [ub, v0], [ua, v0]]);
            }
            s += wd;
            // (pilastras cada 6 m, no en cada panel; una más ancha en el medio de las paredes largas)
            let cada = ((s / 3.0).round() as i32) % 2 == 0;
            if s < largo - 0.5 && cada { let ancho = if (s - largo * 0.5).abs() < 1.6 { 0.9 } else { 0.45 }; let p = en(s, sh * 0.5); pil.caja([p[0] + n[0] * 0.12, p[1], p[2] + n[2] * 0.12], [if n[0].abs() > 0.5 { 0.25 } else { ancho }, sh, if n[2].abs() > 0.5 { 0.25 } else { ancho }], 0.8, &ID3); }
        }
    }
    // (una línea de luz cian corre por todas las paredes, arriba de la franja oscura)
    let mut cian = Constructor::nuevo();
    for (a0, b0, n) in paredes {
        let (p0, p1) = (w(a0.0, a0.1, franja), w(b0.0, b0.1, franja)); let o = [n[0] * 0.03, 0.0, n[2] * 0.03];
        cian.quad([sum(p0, o, 1.0), sum(p1, o, 1.0), sum(sum(p1, o, 1.0), [0.0, 0.07, 0.0], 1.0), sum(sum(p0, o, 1.0), [0.0, 0.07, 0.0], 1.0)], n, [[0.0, 0.0], [0.0, 1.0], [1.0, 1.0], [1.0, 0.0]]);
    }
    cian.orientar(0, 0);
    let (m, t) = a.pieza(&cian, "linea", Acab { unlit: 1, add: 1, blend: 1, c: [0.3, 0.85, 1.0, 1.0], ..Default::default() }); fijo.push(a.item(m, t, jxmotor::mat::id()));
    fr2.orientar(0, 0); for p in pans.iter_mut() { p.orientar(0, 0); }
    let (m, t) = a.pieza(&fr2, "franja", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    for (k, n) in ["panel_a", "panel_b", "panel_c"].iter().enumerate() { if pans[k].vacio() { continue; } let (m, t) = a.pieza(&pans[k], n, Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id())); }
    let (m, t) = a.pieza(&pil, "metal", Acab { c: [0.55, 0.58, 0.62, 1.0], ..Default::default() }); fijo.push(a.item(m, t, jxmotor::mat::id()));
    // el techo con vigas
    let mut te = Constructor::nuevo();
    te.quad([w(px, -sy, sh), w(x1, -sy, sh), w(x1, sy, sh), w(px, sy, sh)], [0.0, -1.0, 0.0], [[0.0, 0.0], [(x1 - px) / 4.0, 0.0], [(x1 - px) / 4.0, sy / 2.0], [0.0, sy / 2.0]]); te.orientar(0, 0);
    let mut k = 0.0; while px + k < x1 { te.caja(w(px + k, 0.0, sh - 0.25), [0.35, 0.5, sy * 2.0], 1.0, &ID3); k += 4.4; }
    let (m, t) = a.pieza(&te, "techo", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    // la pared del fondo: el vidrio de observación arriba y el cartel con el número de la sala
    let mut vo = Constructor::nuevo(); let xf = x1 - 0.02;
    vo.quad([w(xf, 3.5, 5.0), w(xf, -3.5, 5.0), w(xf, -3.5, 6.9), w(xf, 3.5, 6.9)], [-1.0, 0.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]); vo.orientar(0, 0);
    let (m, t) = a.pieza(&vo, "vidrio_obs", Acab { unlit: 1, ..Default::default() }); fijo.push(a.item(m, t, jxmotor::mat::id()));
    let mut ca = Constructor::nuevo(); let xc = x1 - 0.03;
    ca.quad([w(xc, -4.2, 2.0), w(xc, -6.6, 2.0), w(xc, -6.6, 4.4), w(xc, -4.2, 4.4)], [-1.0, 0.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]); ca.orientar(0, 0);
    let (m, t) = a.pieza(&ca, "cartel_03", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    // el estrado redondo de la pistola, con su aro de luz cian
    let mut es = Constructor::nuevo(); let pe = w(ARMA.0, ARMA.1, 0.15);
    es.cilindro_t(pe, ESTRADO_R, ESTRADO_R + 0.12, 0.3, [0.0, 1.0, 0.0], 32, true);
    let (m, t) = a.pieza(&es, "panel_c", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    let mut aro = Constructor::nuevo(); let n = 48;
    for k in 0..n {
        let (a0, a1) = (k as f32 / n as f32 * std::f32::consts::TAU, (k + 1) as f32 / n as f32 * std::f32::consts::TAU);
        let pt = |a: f32, r: f32| w(ARMA.0 + r * a.cos(), ARMA.1 + r * a.sin(), 0.315);
        aro.quad([pt(a0, ESTRADO_R - 0.28), pt(a1, ESTRADO_R - 0.28), pt(a1, ESTRADO_R - 0.04), pt(a0, ESTRADO_R - 0.04)], [0.0, 1.0, 0.0], [[0.0, 0.0], [0.0, 1.0], [1.0, 1.0], [1.0, 0.0]]);
    }
    aro.orientar(0, 0);
    let (m, t) = a.pieza(&aro, "linea", Acab { unlit: 1, add: 1, blend: 1, c: [0.35, 0.9, 1.0, 1.0], ..Default::default() }); fijo.push(a.item(m, t, jxmotor::mat::id()));
    // las tiras de luz del techo (se prenden de a una, desde la puerta hacia el fondo)
    let luz_mats: [i64; 4] = std::array::from_fn(|k| { let l = [0.08f32, 0.35, 0.7, 1.0][k]; a.mat("luz_techo", Acab { unlit: 1, c: [l, l, l * 1.02, 1.0], ..Default::default() }) });
    let mut luces = vec![];
    for k in 0..LUCES {
        let x = px + 2.4 + k as f32 * 3.6; let mut lt = Constructor::nuevo(); let hh = sh - 0.52;
        lt.quad([w(x - 0.3, -5.5, hh), w(x + 0.3, -5.5, hh), w(x + 0.3, 5.5, hh), w(x - 0.3, 5.5, hh)], [0.0, -1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 8.0], [0.0, 8.0]]); lt.orientar(0, 0);
        let m = a.malla(&lt); luces.push(a.item(m, luz_mats[0], jxmotor::mat::id()));
    }
    let _ = &mut az;
    // la puerta: una plancha de metal con la bisagra en el origen (se abre girando hacia adentro de la sala)
    let mut pu = Constructor::nuevo();
    pu.caja([0.06, P_ALTO * 0.5, (P_ANCHO - 0.04) * 0.5], [0.1, P_ALTO - 0.02, P_ANCHO - 0.04], 0.9, &ID3);
    pu.caja([-0.02, P_ALTO * 0.55, P_ANCHO - 0.3], [0.06, 0.28, 0.1], 0.3, &ID3);
    let (m, t) = a.pieza(&pu, "metal", Acab::default()); let puerta = vec![a.item(m, t, jxmotor::mat::id())];
    // la luz en triángulo, arriba de la puerta, mirando al camino
    let mut tr = Constructor::nuevo(); let (tx, th, ts) = (px - e - 0.17, P_ALTO + 0.85, 0.42);
    tr.quad([w(tx, ts, th - ts), w(tx, -ts, th - ts), w(tx, -ts, th + ts), w(tx, ts, th + ts)], [-1.0, 0.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]); tr.orientar(0, 0);
    let m_tr = a.malla(&tr);
    let tri_mats = [a.mat("triangulo", Acab { unlit: 1, cut: 1, c: [0.35, 0.33, 0.3, 1.0], ..Default::default() }), a.mat("triangulo", Acab { unlit: 1, cut: 1, c: [1.0, 0.72, 0.32, 1.0], ..Default::default() })];
    let tri = a.item(m_tr, tri_mats[0], jxmotor::mat::id());
    // los dos carteles que giran: la pistola (de atrás se ve espejada, como el otro lado) y Tom
    let cartel = |a: &mut Armado, ancho: f32, alto: f32| {
        let mut c = Constructor::nuevo(); let (x0, x1) = (-ancho * 0.5, ancho * 0.5);
        c.quad([[x0, 0.0, 0.0], [x1, 0.0, 0.0], [x1, alto, 0.0], [x0, alto, 0.0]], [0.0, 0.0, 1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        c.orientar(0, 0); a.malla(&c)
    };
    let m_ar = cartel(a, 0.95, 0.95 * 136.0 / 256.0);
    let t_ar = a.mat("arma", Acab { unlit: 1, cut: 1, ..Default::default() }); let arma = a.item(m_ar, t_ar, jxmotor::mat::id());
    // (la hoja de Tom: 4 columnas y 1 o 2 filas, según su forma; cada cuadro con su proporción)
    let (tw, th) = a.texs.iter().find(|t| t.n == "tom_rasca").map_or((4, 2), |t| (t.w, t.h));
    let (cols, filas) = (4usize, TOM_CUADROS / 4);
    let asp = (tw as f32 / cols as f32) / (th as f32 / filas as f32);
    let m_tom = cartel(a, 1.78 * if asp > 0.05 { asp } else { TOM_ASP }, 1.78);
    let tom_mats: Vec<i64> = (0..cols * filas).map(|k| a.mat("tom_rasca", Acab { unlit: 1, cut: 1, c: [0.8, 0.9, 1.0, 1.0], st: [1.0 / cols as f32, 1.0 / filas as f32, (k % cols) as f32 / cols as f32, (k / cols) as f32 / filas as f32], ..Default::default() })).collect();
    let tom = a.item(m_tom, tom_mats[0], jxmotor::mat::id());
    let cajas = vec![
        (px - e, px, P_ANCHO * 0.5, sy + 1.0), (px - e, px, -sy - 1.0, -P_ANCHO * 0.5),
        (px, x1 + 0.3, sy, sy + 1.0), (px, x1 + 0.3, -sy - 1.0, -sy), (x1, x1 + 1.0, -sy, sy),
    ];
    Otro { domo, domo_mats, red, red_mats, neuronas, fijo, manga, negra, luces, luz_mats, puerta, tri, tri_mats, arma, tom, tom_mats, cajas }
}

impl Otro {
    /// el domo de neuronas copiado y agrandado alrededor de otro centro (el vacío del complejo del capítulo 4), con su red
    /// prendida (`brillo` de 0 a 1)
    pub fn domo_copia(&self, cx: f32, esc: f32, brillo: f32, out: &mut Vec<ItemDin>) {
        let t = [cx - DOMO_X * esc, 0.0, 0.0]; let mm = matriz(&ID3, [esc; 3], t);
        let esf = |e: [f32; 4]| [e[0] * esc + t[0], e[1] * esc, e[2] * esc, e[3] * esc];
        let mut d = self.domo.clone(); d.mm = mm; d.esf = esf(d.esf); d.mat = self.domo_mats[(brillo.clamp(0.0, 1.0) * 3.0).round() as usize + 1]; out.push(d);
        for it in &self.red { let mut it = it.clone(); it.mm = mm; it.esf = esf(it.esf); it.mat = self.red_mats[(brillo.clamp(0.0, 1.0) * 9.0).round() as usize]; out.push(it); }
    }
    /// lo que se dibuja; ojo: la cámara (motor), para girar los carteles hacia ella
    pub fn items(&self, v: &Vista, ojo: V3, out: &mut Vec<ItemDin>) {
        if v.negra { out.push(self.negra.clone()); }
        out.push(self.manga.clone());
        if !v.lado { return; }
        let nivel = (v.domo.clamp(0.0, 1.0) * 5.0).round() as usize;
        let mut d = self.domo.clone(); d.mat = self.domo_mats[nivel]; if !v.sala { out.push(d); }
        for (g, it) in self.red.iter().enumerate().filter(|_| !v.sala) {
            let l = (v.red[g].clamp(0.0, 1.0) * 9.0).round() as usize; if l == 0 { continue; }
            let mut it = it.clone(); it.mat = self.red_mats[l]; out.push(it);
        }
        out.extend(self.fijo.iter().cloned());
        for (k, it) in self.luces.iter().enumerate() { let l = v.techo[k]; let mut it = it.clone(); it.mat = self.luz_mats[if l > 0.85 { 3 } else if l > 0.5 { 2 } else if l > 0.15 { 1 } else { 0 }]; out.push(it); }
        let mut tr = self.tri.clone(); tr.mat = self.tri_mats[v.triangulo as usize]; out.push(tr);
        // (la puerta gira en su bisagra: y = +ancho/2 del plano)
        let g = 100.0 * crate::juego::suave_pub(v.puerta);
        let bis = w(PUERTA_X - 0.15, P_ANCHO * 0.5, 0.0);
        for it in &self.puerta { let mut it = it.clone(); it.mm = matriz(&rot_y(g), [1.0; 3], bis); it.esf = [bis[0], 1.5, bis[2], 2.4]; out.push(it); }
        // (los carteles: giran alrededor del eje vertical para mirar a la cámara)
        let mira = |p: V3| { let (dx, dz) = (ojo[0] - p[0], ojo[2] - p[2]); dx.atan2(dz).to_degrees() };
        if let Some(giro) = v.arma {
            let p = w(ARMA.0, ARMA.1, ARMA_H + 0.08 * (giro * 0.02).sin());
            let k = giro.to_radians().cos(); let sx = if k.abs() < 0.08 { 0.08 * k.signum() } else { k };
            let mut it = self.arma.clone(); it.mm = matriz(&rot_y(mira(p)), [sx, 1.0, 1.0], p); it.esf = [p[0], p[1] + 0.25, p[2], 0.7]; out.push(it);
        }
        if let Some((pos, c, resp)) = v.tom {
            let p = w(pos[0], pos[1], pos[2]);
            let mut it = self.tom.clone(); it.mat = self.tom_mats[c % self.tom_mats.len()]; it.mm = matriz(&rot_y(mira(p)), [1.0 - 0.3 * resp, 1.0 + resp, 1.0], p); it.esf = [p[0], p[1] + 0.9, p[2], 1.2]; out.push(it);
        }
    }
}
