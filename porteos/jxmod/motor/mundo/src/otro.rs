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
pub const SALA_X1: f32 = PUERTA_X + 11.0;
pub const SALA_Y: f32 = 5.5;
pub const SALA_H: f32 = 4.6;
/// la puerta de metal: ancho y alto (la bisagra a la izquierda mirando hacia adentro: y = +ancho/2)
pub const P_ANCHO: f32 = 1.8;
pub const P_ALTO: f32 = 3.0;
/// el domo de neuronas: centro (x del plano, en y = 0 y al ras del camino) y radio
pub const DOMO_X: f32 = 192.0;
pub const DOMO_R: f32 = 41.0;
/// dónde está la pistola tirada (x, y del plano)
pub const ARMA: (f32, f32) = (PUERTA_X + 6.5, 0.0);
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
    /// el domo de neuronas (0 apagado, 1 prendido), las luces del techo de la sala (0..1) y la puerta (0 cerrada, 1 abierta)
    pub domo: f32, pub techo: f32, pub puerta: f32,
    /// la luz en triángulo prendida; el cuadrado negro (la puerta cerrada) se dibuja; se dibuja el lado de allá
    pub triangulo: bool, pub negra: bool, pub lado: bool,
    /// la pistola tirada: cuánto giró (grados) y si está; Tom (el sprite): dónde (plano) y qué cuadro
    pub arma: Option<f32>, pub tom: Option<([f32; 3], usize)>,
}

pub struct Otro {
    domo: ItemDin, domo_mats: [i64; 6],
    fijo: Vec<ItemDin>, manga: ItemDin, negra: ItemDin,
    techo: ItemDin, techo_mats: [i64; 3],
    puerta: Vec<ItemDin>, tri: ItemDin, tri_mats: [i64; 2],
    arma: ItemDin, tom: ItemDin, tom_mats: [i64; 4],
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
            if h(k, s) < 0.3 && k > 1 { v.push((x, sd * 2.0 * LADO, k as f32 + 0.6)); }
            if h(k, s + 2) < 0.1 && k > 3 { v.push((x, sd * 3.0 * LADO, k as f32 + 1.2)); }
        }
    }
    v
}

pub fn armar(a: &mut Armado) -> Otro {
    // el domo de neuronas: entero (el camino flota en la nada), con el hueco del lado de la puerta
    let mut d = Constructor::nuevo();
    esfera_con_hueco(&mut d, w(DOMO_X, 0.0, 0.0), DOMO_R, 36, 18, -90.0, 90.0, 0.0, 1.0, &|u, v| [u * 3.0, v * 1.5], w(DOMO_X - DOMO_R, 0.0, 2.5), 9.0, 14);
    let m_domo = a.malla(&d);
    let domo_mats: [i64; 6] = std::array::from_fn(|k| { let l = [0.07f32, 0.18, 0.35, 0.55, 0.78, 1.0][k]; a.mat("neuronas", Acab { unlit: 1, c: [l, l, l, 1.0], ..Default::default() }) });
    let domo = a.item(m_domo, domo_mats[0], jxmotor::mat::id());
    let mut fijo = vec![];
    // la manga negra que une los dos huecos (cajas: se ven de los dos lados) y el cuadrado negro
    let mut mg = Constructor::nuevo(); let (x0, x1) = (NX + 0.1, X0 + 2.9); let cx = (x0 + x1) * 0.5; let lx = x1 - x0;
    for sd in [-1.0f32, 1.0] { mg.caja(w(cx, sd * (NL * 0.5 + 0.21), N_ALTO * 0.5 + 0.1), [lx, N_ALTO + 0.4, 0.2], 1.0, &ID3); }
    mg.caja(w(cx, 0.0, N_ALTO + 0.2), [lx, 0.2, NL + 0.62], 1.0, &ID3);
    mg.caja(w(cx, 0.0, -0.09), [lx, 0.16, NL + 0.62], 1.0, &ID3);
    let (m, t) = a.pieza(&mg, "negro", Acab { unlit: 1, ..Default::default() }); let manga = a.item(m, t, jxmotor::mat::id());
    let mut ng = Constructor::nuevo(); ng.caja(w(NX, 0.0, N_ALTO * 0.5), [0.5, N_ALTO, NL], 1.0, &ID3);
    let (m, t) = a.pieza(&ng, "negro", Acab { unlit: 1, ..Default::default() }); let negra = a.item(m, t, jxmotor::mat::id());
    // la sala: el frente de metal con el hueco de la puerta y su marco; el piso estilo Portal, las paredes y el techo
    let (px, sy, sh) = (PUERTA_X, SALA_Y, SALA_H); let e = 0.3;
    let mut fr = Constructor::nuevo();
    let ancho_lado = sy - P_ANCHO * 0.5;
    for sd in [-1.0f32, 1.0] { fr.caja(w(px - e * 0.5, sd * (P_ANCHO * 0.5 + ancho_lado * 0.5), sh * 0.5), [e, sh, ancho_lado], 1.2, &ID3); }
    fr.caja(w(px - e * 0.5, 0.0, (P_ALTO + sh) * 0.5), [e, sh - P_ALTO, P_ANCHO], 1.2, &ID3);
    // (el marco de la puerta, saliente, y unas costillas en la fachada: que no sea una pared lisa)
    for sd in [-1.0f32, 1.0] { fr.caja(w(px - e - 0.08, sd * (P_ANCHO * 0.5 + 0.12), P_ALTO * 0.5 + 0.06), [0.16, P_ALTO + 0.12, 0.24], 0.6, &ID3); }
    fr.caja(w(px - e - 0.08, 0.0, P_ALTO + 0.12), [0.16, 0.24, P_ANCHO + 0.48], 0.6, &ID3);
    for yy in [-4.2f32, -2.6, 2.6, 4.2] { fr.caja(w(px - e - 0.06, yy, sh * 0.5), [0.12, sh, 0.22], 0.6, &ID3); }
    fr.caja(w(px - e - 0.06, 0.0, sh - 0.15), [0.12, 0.3, sy * 2.0], 0.6, &ID3);
    let (m, t) = a.pieza(&fr, "metal", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    let mut pi = Constructor::nuevo(); let (u, v) = ((SALA_X1 - px) / 2.2, sy * 2.0 / 2.2);
    pi.quad([w(px, -sy, 0.0), w(SALA_X1, -sy, 0.0), w(SALA_X1, sy, 0.0), w(px, sy, 0.0)], [0.0, 1.0, 0.0], [[0.0, 0.0], [u, 0.0], [u, v], [0.0, v]]); pi.orientar(0, 0);
    let (m, t) = a.pieza(&pi, "piso_portal", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    let mut pa = Constructor::nuevo();
    for sd in [-1.0f32, 1.0] { pa.caja(w((px + SALA_X1) * 0.5, sd * (sy + 0.15), sh * 0.5), [SALA_X1 - px, sh, 0.3], 1.6, &ID3); }
    pa.caja(w(SALA_X1 + 0.15, 0.0, sh * 0.5), [0.3, sh, sy * 2.0 + 0.6], 1.6, &ID3);
    pa.caja(w((px + SALA_X1) * 0.5, 0.0, sh + 0.15), [SALA_X1 - px + 0.3, 0.3, sy * 2.0 + 0.6], 1.6, &ID3);
    let (m, t) = a.pieza(&pa, "pared_sala", Acab::default()); fijo.push(a.item(m, t, jxmotor::mat::id()));
    // las luces del techo: tres paneles largos (apagadas, a medias, prendidas)
    let mut lt = Constructor::nuevo();
    for k in 0..3 { let x = px + 2.2 + k as f32 * 3.3; lt.quad([w(x - 1.3, -0.35, sh - 0.01), w(x + 1.3, -0.35, sh - 0.01), w(x + 1.3, 0.35, sh - 0.01), w(x - 1.3, 0.35, sh - 0.01)], [0.0, -1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]); }
    lt.orientar(0, 0); let m_lt = a.malla(&lt);
    let techo_mats: [i64; 3] = std::array::from_fn(|k| { let l = [0.1f32, 0.45, 1.0][k]; a.mat("luz_techo", Acab { unlit: 1, c: [l, l, l * 1.02, 1.0], ..Default::default() }) });
    let techo = a.item(m_lt, techo_mats[0], jxmotor::mat::id());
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
    // los dos carteles que giran: la pistola (las dos caras: de atrás se ve espejada, como el otro lado) y Tom
    let cartel = |a: &mut Armado, ancho: f32, alto: f32, dos: bool| {
        let mut c = Constructor::nuevo(); let (x0, x1) = (-ancho * 0.5, ancho * 0.5);
        c.quad([[x0, 0.0, 0.0], [x1, 0.0, 0.0], [x1, alto, 0.0], [x0, alto, 0.0]], [0.0, 0.0, 1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        if dos { c.quad([[x0, 0.0, 0.0], [x1, 0.0, 0.0], [x1, alto, 0.0], [x0, alto, 0.0]], [0.0, 0.0, -1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]); }
        c.orientar(0, 0); a.malla(&c)
    };
    let m_ar = cartel(a, 0.95, 0.95 * 136.0 / 256.0, true);
    let t_ar = a.mat("arma", Acab { unlit: 1, cut: 1, ..Default::default() }); let arma = a.item(m_ar, t_ar, jxmotor::mat::id());
    let m_tom = cartel(a, 1.78 * 0.476, 1.78, false);
    let tom_mats: [i64; 4] = std::array::from_fn(|k| a.mat("tom_rasca", Acab { unlit: 1, cut: 1, c: [0.78, 0.9, 1.0, 1.0], st: [0.25, 1.0, k as f32 * 0.25, 0.0], ..Default::default() }));
    let tom = a.item(m_tom, tom_mats[0], jxmotor::mat::id());
    let cajas = vec![
        (px - e, px, P_ANCHO * 0.5, sy + 1.0), (px - e, px, -sy - 1.0, -P_ANCHO * 0.5),
        (px, SALA_X1 + 0.3, sy, sy + 1.0), (px, SALA_X1 + 0.3, -sy - 1.0, -sy), (SALA_X1, SALA_X1 + 1.0, -sy, sy),
    ];
    Otro { domo, domo_mats, fijo, manga, negra, techo, techo_mats, puerta, tri, tri_mats, arma, tom, tom_mats, cajas }
}

impl Otro {
    /// lo que se dibuja; ojo: la cámara (motor), para girar los carteles hacia ella
    pub fn items(&self, v: &Vista, ojo: V3, out: &mut Vec<ItemDin>) {
        if v.negra { out.push(self.negra.clone()); }
        out.push(self.manga.clone());
        if !v.lado { return; }
        let nivel = (v.domo.clamp(0.0, 1.0) * 5.0).round() as usize;
        let mut d = self.domo.clone(); d.mat = self.domo_mats[nivel]; out.push(d);
        out.extend(self.fijo.iter().cloned());
        let mut t = self.techo.clone(); t.mat = self.techo_mats[if v.techo > 0.7 { 2 } else if v.techo > 0.2 { 1 } else { 0 }]; out.push(t);
        let mut tr = self.tri.clone(); tr.mat = self.tri_mats[v.triangulo as usize]; out.push(tr);
        // (la puerta gira en su bisagra: y = +ancho/2 del plano, que en el motor es z = −ancho/2)
        let g = 100.0 * crate::juego::suave_pub(v.puerta);
        let bis = w(PUERTA_X - 0.15, P_ANCHO * 0.5, 0.0);
        for it in &self.puerta { let mut it = it.clone(); it.mm = matriz(&rot_y(g), [1.0; 3], bis); it.esf = [bis[0], 1.5, bis[2], 2.4]; out.push(it); }
        // (los carteles: giran alrededor del eje vertical para mirar a la cámara)
        let mira = |p: V3| { let (dx, dz) = (ojo[0] - p[0], ojo[2] - p[2]); dx.atan2(dz).to_degrees() };
        if let Some(giro) = v.arma {
            let p = w(ARMA.0, ARMA.1, 0.34 + 0.06 * (giro * 0.02).sin());
            let k = giro.to_radians().cos(); let sx = if k.abs() < 0.08 { 0.08 * k.signum() } else { k };
            let mut it = self.arma.clone(); it.mm = matriz(&rot_y(mira(p)), [sx, 1.0, 1.0], p); it.esf = [p[0], p[1] + 0.25, p[2], 0.7]; out.push(it);
        }
        if let Some((pos, c)) = v.tom {
            let p = w(pos[0], pos[1], pos[2]);
            let mut it = self.tom.clone(); it.mat = self.tom_mats[c.min(3)]; it.mm = matriz(&rot_y(mira(p)), [1.0; 3], p); it.esf = [p[0], p[1] + 0.9, p[2], 1.2]; out.push(it);
        }
    }
}
