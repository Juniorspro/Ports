//! El complejo del capítulo 4: las salas de prueba (estilo de la Sala 03: paneles blancos, franja oscura, la línea cian, las
//! luces del techo) armadas con un solo constructor de salas que hace a la vez lo que se dibuja y los triángulos de los
//! choques (para la física y el jugador de fisica.rs/jugador.rs, en coordenadas del motor). Lo que se mueve (puertas,
//! plataformas de los tubos, la puerta de la jaula, los botones de pared) son cuerpos fijos de la física que el juego
//! mueve; acá van sólo sus medidas.
//!
//! Plano: (x, y, alto). El complejo está lejos del resto (x ≥ 1000), dentro de una copia agrandada del domo de neuronas.
use crate::juego::{w, Acab, Armado};
use crate::malla::{Constructor, ID3, V3};
use jxmotor::escena::ItemDin;

// ---- las medidas (plano) ----
/// la Sala 03 (otro.rs): el tubo-ascensor, el botón y el dispensador del tutorial
pub const S3_TUBO: (f32, f32) = (crate::otro::SALA_X1 - 3.4, 5.2);
pub const S3_BOTON: (f32, f32) = (crate::otro::SALA_X1 - 7.5, 2.2);
pub const S3_DISP: (f32, f32) = (crate::otro::ARMA.0 - 2.5, -3.5);
/// el tubo de llegada al complejo
pub const T1: (f32, f32) = (1004.0, -4.0);
pub const TUBO_R: f32 = 1.15;
pub const TUBO_H: f32 = 3.3;
/// Sala 04 «El puente»: el pozo de x0 a x1
pub const S4: (f32, f32, f32, f32, f32) = (1000.0, 1030.0, -7.0, 7.0, 10.0);
pub const POZO: (f32, f32) = (1011.0, 1019.0);
/// pasillo 1
pub const C1: (f32, f32) = (1030.0, 1042.0);
/// Sala 05 «La escalera»: la repisa (x desde, alto)
pub const S5: (f32, f32, f32, f32, f32) = (1042.0, 1064.0, -8.0, 8.0, 12.0);
pub const REPISA5: (f32, f32) = (1058.0, 4.5);
/// pasillo 2 (de 4,5 m baja por una rampa)
pub const C2: (f32, f32) = (1064.0, 1076.0);
pub const C2_RAMPA: (f32, f32) = (1067.0, 1075.0);
/// Sala 06 «La balanza»: la jaula de Dippy (x0, x1, y0, y1), la balanza (centro, medio lado), el estante alto, la columna
pub const S6: (f32, f32, f32, f32, f32) = (1076.0, 1100.0, -9.0, 9.0, 10.0);
pub const JAULA: (f32, f32, f32, f32) = (1093.0, 1097.0, 4.0, 8.0);
pub const JAULA_H: f32 = 3.4;
pub const BALANZA: (f32, f32, f32) = (1084.0, -5.0, 1.3);
pub const ESTANTE: (f32, f32, f32, f32, f32) = (1097.5, 1100.0, -9.0, -5.5, 5.0);
pub const COLUMNA: (f32, f32, f32, f32, f32) = (1079.0, 1081.5, 5.5, 8.0, 5.5);
pub const BOTON_PARED: (f32, f32, f32) = (1076.0, -1.8, 1.5);
pub const S6_DISP: (f32, f32) = (1088.0, 0.5);
/// pasillo 3
pub const C3: (f32, f32) = (1100.0, 1110.0);
/// Sala 07 «El Taller»: el balcón (x desde, alto, medio ancho)
pub const S7: (f32, f32, f32, f32, f32) = (1110.0, 1150.0, -15.0, 15.0, 16.0);
pub const BALCON: (f32, f32, f32) = (1143.0, 7.0, 6.0);
/// la pasarela de la huida y el portal del final
pub const PASARELA: (f32, f32) = (1150.0, 1198.0);
pub const PORTAL_X: f32 = 1199.0;
/// los fulgores (plano x, y, alto)
pub const FULGORES: [(f32, f32, f32); 3] = [(1061.0, 0.0, 5.7), (1095.0, 6.0, 1.3), (1147.0, 0.0, 8.2)];
/// el domo de neuronas de afuera: centro x y escala (la copia del de otro.rs)
pub const DOMO4: (f32, f32) = (1100.0, 2.5);

/// una puerta corrediza (dos hojas que se esconden en la pared): centro en el plano, eje de la pared (true: la pared corre
/// en y —está en un x fijo—), ancho, alto y alto del piso
#[derive(Clone, Copy, Debug)]
pub struct PuertaD { pub x: f32, pub y: f32, pub en_x: bool, pub ancho: f32, pub alto: f32, pub piso: f32 }
/// un botón de piso: centro, radio de la placa y cuánto peso pide (kg)
#[derive(Clone, Copy, Debug)]
pub struct BotonD { pub x: f32, pub y: f32, pub r: f32, pub kg: f32, pub cuadrado: bool }
/// un tubo-ascensor: centro (la plataforma sube y baja; la puerta de vidrio mira hacia `ang` grados)
#[derive(Clone, Copy, Debug)]
pub struct TuboD { pub x: f32, pub y: f32, pub ang: f32 }

/// lo que se dibuja de una sala y dónde está (para dibujar sólo las cercanas)
pub struct SalaD { pub x0: f32, pub x1: f32, pub items: Vec<ItemDin> }

pub struct Complejo {
    pub salas: Vec<SalaD>,
    /// los triángulos de los choques (motor), de la Sala 03 y del complejo
    pub tris: Vec<f32>,
    pub puertas: Vec<PuertaD>, pub botones: Vec<BotonD>, pub tubos: Vec<TuboD>,
    /// las mallas de lo que se mueve: hoja de puerta (ancho 1 m, se escala), base y placa de botón, plataforma del tubo,
    /// panel de vidrio del tubo, puerta de la jaula y el botón de pared; con sus materiales (los botones: apagado y prendido)
    pub m_hoja: (i64, i64), pub m_boton: (i64, i64, i64, [i64; 2]), pub m_balanza: (i64, [i64; 2]), pub m_plataforma: (i64, i64), pub m_vidrio: (i64, i64), pub m_jaula: (i64, i64),
    pub m_boton_pared: (i64, [i64; 2]), pub m_disp: (i64, i64), pub m_portal: (i64, i64),
    /// el medidor de la balanza (una barra que se llena): malla y materiales por nivel
    pub m_medidor: (i64, [i64; 6]),
    pub disps: Vec<(f32, f32, f32)>,
}

// ---- ayudas: rectángulos que se restan, cajas de choque ----
type Rect = (f32, f32, f32, f32);
/// un rectángulo (s0, s1, h0, h1) menos los huecos: lo que queda, en pedazos
fn menos(r: Rect, huecos: &[Rect]) -> Vec<Rect> {
    let mut v = vec![r];
    for &(a0, a1, b0, b1) in huecos {
        let mut n = vec![];
        for (s0, s1, h0, h1) in v {
            if a1 <= s0 || a0 >= s1 || b1 <= h0 || b0 >= h1 { n.push((s0, s1, h0, h1)); continue; }
            if a0 > s0 { n.push((s0, a0, h0, h1)); }
            if a1 < s1 { n.push((a1, s1, h0, h1)); }
            let (c0, c1) = (a0.max(s0), a1.min(s1));
            if b0 > h0 { n.push((c0, c1, h0, b0)); }
            if b1 < h1 { n.push((c0, c1, b1, h1)); }
        }
        v = n;
    }
    v.into_iter().filter(|r| r.1 - r.0 > 0.01 && r.3 - r.2 > 0.01).collect()
}
/// un cuadrilátero de choque (motor) con la normal hacia `n`
fn col_quad(t: &mut Vec<f32>, p: [V3; 4], n: V3) {
    let g = crate::malla::cruz(crate::malla::sub(p[1], p[0]), crate::malla::sub(p[2], p[0]));
    let q = if crate::malla::punto(g, n) >= 0.0 { p } else { [p[0], p[3], p[2], p[1]] };
    for i in [0, 1, 2, 0, 2, 3] { t.extend_from_slice(&q[i]); }
}
/// una caja de choque (plano: x0..x1, y0..y1, h0..h1)
pub fn col_caja(t: &mut Vec<f32>, x0: f32, x1: f32, y0: f32, y1: f32, h0: f32, h1: f32) {
    let p = |x: f32, y: f32, h: f32| w(x, y, h);
    col_quad(t, [p(x0, y0, h1), p(x1, y0, h1), p(x1, y1, h1), p(x0, y1, h1)], [0.0, 1.0, 0.0]);
    col_quad(t, [p(x0, y0, h0), p(x1, y0, h0), p(x1, y1, h0), p(x0, y1, h0)], [0.0, -1.0, 0.0]);
    col_quad(t, [p(x0, y0, h0), p(x0, y1, h0), p(x0, y1, h1), p(x0, y0, h1)], [-1.0, 0.0, 0.0]);
    col_quad(t, [p(x1, y0, h0), p(x1, y1, h0), p(x1, y1, h1), p(x1, y0, h1)], [1.0, 0.0, 0.0]);
    col_quad(t, [p(x0, y0, h0), p(x1, y0, h0), p(x1, y0, h1), p(x0, y0, h1)], [0.0, 0.0, 1.0]);
    col_quad(t, [p(x0, y1, h0), p(x1, y1, h0), p(x1, y1, h1), p(x0, y1, h1)], [0.0, 0.0, -1.0]);
}
/// una caja para dibujar en el plano
fn caja_p(c: &mut Constructor, x0: f32, x1: f32, y0: f32, y1: f32, h0: f32, h1: f32, uvm: f32) {
    c.caja(w((x0 + x1) * 0.5, (y0 + y1) * 0.5, (h0 + h1) * 0.5), [x1 - x0, h1 - h0, y1 - y0], uvm, &ID3);
}

/// una pared de sala: de `a` a `b` en el plano (mirando hacia `n`, adentro), del alto `h0` al `h1`, con huecos (s desde a, h)
struct Pared { a: (f32, f32), b: (f32, f32), n: V3, h0: f32, h1: f32, huecos: Vec<Rect> }

/// lo que se junta al armar una sala (por material) y sus choques
struct Obra { franja: Constructor, pans: [Constructor; 3], metal: Constructor, piso: Constructor, techo: Constructor, cian: Constructor, luz: Constructor, oscuro: Constructor, vidrio: Constructor, carteles: Vec<(Constructor, usize)>, t: Vec<f32>, az: u32 }
impl Obra {
    fn nueva(sem: u32) -> Obra { Obra { franja: Constructor::nuevo(), pans: [Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo()], metal: Constructor::nuevo(), piso: Constructor::nuevo(), techo: Constructor::nuevo(), cian: Constructor::nuevo(), luz: Constructor::nuevo(), oscuro: Constructor::nuevo(), vidrio: Constructor::nuevo(), carteles: vec![], t: vec![], az: sem } }
    fn f(&mut self) -> f32 { self.az ^= self.az << 13; self.az ^= self.az >> 17; self.az ^= self.az << 5; (self.az % 10000) as f32 / 10000.0 }
    /// una pared con paneles (franja oscura abajo, paneles blancos variados arriba), la línea cian y sus choques
    fn pared(&mut self, p: &Pared) {
        let largo = ((p.b.0 - p.a.0).powi(2) + (p.b.1 - p.a.1).powi(2)).sqrt(); let (dx, dy) = ((p.b.0 - p.a.0) / largo, (p.b.1 - p.a.1) / largo); let n = p.n;
        let en = |s: f32, h: f32| { let q = w(p.a.0 + dx * s, p.a.1 + dy * s, h); [q[0] + n[0] * 0.01, q[1], q[2] + n[2] * 0.01] };
        let franja = (p.h0 + 1.2).min(p.h1);
        // (la franja en tramos de 2 m, los paneles en celdas de 3 m: cada una menos los huecos)
        let mut s = 0.0;
        while s < largo - 0.01 {
            let wd = 2.0f32.min(largo - s);
            for (s0, s1, h0, h1) in menos((s, s + wd, p.h0, franja), &p.huecos) {
                let (u0, u1) = ((s0 - s) / 2.0, (s1 - s) / 2.0); let (v0, v1) = ((h0 - p.h0) / 1.2, (h1 - p.h0) / 1.2);
                self.franja.quad([en(s0, h0), en(s1, h0), en(s1, h1), en(s0, h1)], n, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
            }
            s += wd;
        }
        let hp = ((p.h1 - franja) / ((p.h1 - franja) / 3.4).round().max(1.0)).max(0.5);
        let mut s = 0.0;
        while s < largo - 0.01 {
            let wd = 3.0f32.min(largo - s); let mut h = franja;
            while h < p.h1 - 0.01 {
                let hh = hp.min(p.h1 - h);
                let k = (self.f() * 3.0) as usize % 3; let (u0, v0) = ((self.f() * 2.0).floor() * 0.5, (self.f() * 2.0).floor() * 0.5); let flip = self.f() < 0.5;
                for (s0, s1, h0, h1) in menos((s, s + wd, h, h + hh), &p.huecos) {
                    let fu = |x: f32| { let u = (x - s) / 3.0 * 0.5; if flip { u0 + 0.5 - u } else { u0 + u } };
                    let fv = |y: f32| v0 + 0.5 - (y - h) / hp * 0.5;
                    self.pans[k].quad([en(s0, h0), en(s1, h0), en(s1, h1), en(s0, h1)], n, [[fu(s0), fv(h0)], [fu(s1), fv(h0)], [fu(s1), fv(h1)], [fu(s0), fv(h1)]]);
                }
                h += hh;
            }
            s += wd;
            // (pilastras cada 6 m, menos en los huecos)
            if s < largo - 0.5 && ((s / 3.0).round() as i32) % 2 == 0 && !p.huecos.iter().any(|hu| s > hu.0 - 0.4 && s < hu.1 + 0.4) {
                let q = en(s, (p.h0 + p.h1) * 0.5); self.metal.caja([q[0] + n[0] * 0.12, q[1], q[2] + n[2] * 0.12], [if n[0].abs() > 0.5 { 0.25 } else { 0.45 }, p.h1 - p.h0, if n[2].abs() > 0.5 { 0.25 } else { 0.45 }], 0.8, &ID3);
            }
        }
        // (la línea cian arriba de la franja, cortada por los huecos)
        for (s0, s1, _, _) in menos((0.0, largo, franja, franja + 0.07), &p.huecos) {
            let o = [n[0] * 0.03, 0.0, n[2] * 0.03]; let (a, b) = (en(s0, franja), en(s1, franja));
            let ad = |v: V3, k: f32| [v[0] + o[0], v[1] + k, v[2] + o[2]];
            self.cian.quad([ad(a, 0.0), ad(b, 0.0), ad(b, 0.07), ad(a, 0.07)], n, [[0.0, 0.0], [0.0, 1.0], [1.0, 1.0], [1.0, 0.0]]);
        }
        // los choques: cajas de 0,4 m detrás de la cara, por los pedazos de pared (bajan hasta -16: el pozo)
        for (s0, s1, h0, h1) in menos((0.0, largo, -16.0, p.h1 + 0.5), &p.huecos) {
            let (xa, ya) = (p.a.0 + dx * s0, p.a.1 + dy * s0); let (xb, yb) = (p.a.0 + dx * s1, p.a.1 + dy * s1);
            let (nx, ny) = (-n[0], n[2]); // (la normal del plano hacia afuera de la sala)
            let (ox, oy) = (nx * 0.4, ny * 0.4);
            col_caja(&mut self.t, xa.min(xb).min(xa + ox).min(xb + ox), xa.max(xb).max(xa + ox).max(xb + ox), ya.min(yb).min(ya + oy).min(yb + oy), ya.max(yb).max(ya + oy).max(yb + oy), h0, h1);
        }
    }
    /// un piso (o la tapa de un bloque) y su choque
    fn piso(&mut self, x0: f32, x1: f32, y0: f32, y1: f32, h: f32) {
        let uv = |x: f32, y: f32| [x / 8.0, y / 8.0];
        self.piso.quad([w(x0, y0, h), w(x1, y0, h), w(x1, y1, h), w(x0, y1, h)], [0.0, 1.0, 0.0], [uv(x0, y0), uv(x1, y0), uv(x1, y1), uv(x0, y1)]);
        col_caja(&mut self.t, x0, x1, y0, y1, h - 0.6, h);
    }
    /// un bloque macizo (repisa, estante, columna): la tapa de piso y los costados de franja y panel
    fn bloque(&mut self, x0: f32, x1: f32, y0: f32, y1: f32, h0: f32, h1: f32) {
        self.piso(x0, x1, y0, y1, h1);
        for (a, b, n) in [((x0, y0), (x1, y0), [0.0, 0.0, 1.0]), ((x1, y1), (x0, y1), [0.0, 0.0, -1.0]), ((x1, y0), (x1, y1), [1.0, 0.0, 0.0]), ((x0, y1), (x0, y0), [-1.0, 0.0, 0.0])] {
            let largo = ((b.0 - a.0) as f32).hypot(b.1 - a.1);
            let (dx, dy) = ((b.0 - a.0) / largo, (b.1 - a.1) / largo);
            let en = |s: f32, h: f32| { let q = w(a.0 + dx * s, a.1 + dy * s, h); [q[0] + n[0] * 0.005, q[1], q[2] + n[2] * 0.005] };
            let (hm, uv) = ((h0 + 1.2).min(h1), |s: f32| s / 2.0);
            self.franja.quad([en(0.0, h0), en(largo, h0), en(largo, hm), en(0.0, hm)], n, [[0.0, 0.0], [uv(largo), 0.0], [uv(largo), 1.0], [0.0, 1.0]]);
            if h1 > hm + 0.01 { self.pans[2].quad([en(0.0, hm), en(largo, hm), en(largo, h1), en(0.0, h1)], n, [[0.0, 0.5], [largo / 6.0, 0.5], [largo / 6.0, 0.5 - (h1 - hm) / 6.8], [0.0, 0.5 - (h1 - hm) / 6.8]]); }
            let o = [n[0] * 0.02, 0.0, n[2] * 0.02];
            let (p0, p1) = (en(0.0, h1 - 0.12), en(largo, h1 - 0.12));
            let ad = |v: V3, k: f32| [v[0] + o[0], v[1] + k, v[2] + o[2]];
            self.cian.quad([ad(p0, 0.0), ad(p1, 0.0), ad(p1, 0.06), ad(p0, 0.06)], n, [[0.0, 0.0], [0.0, 1.0], [1.0, 1.0], [1.0, 0.0]]);
        }
        col_caja(&mut self.t, x0, x1, y0, y1, h0, h1);
    }
    /// el techo con vigas y tiras de luz, y su choque
    fn techo(&mut self, x0: f32, x1: f32, y0: f32, y1: f32, h: f32, luces: bool) {
        self.techo.quad([w(x0, y0, h), w(x1, y0, h), w(x1, y1, h), w(x0, y1, h)], [0.0, -1.0, 0.0], [[0.0, 0.0], [(x1 - x0) / 4.0, 0.0], [(x1 - x0) / 4.0, (y1 - y0) / 4.0], [0.0, (y1 - y0) / 4.0]]);
        let mut k = 2.2; while x0 + k < x1 - 0.5 { caja_p(&mut self.techo, x0 + k - 0.17, x0 + k + 0.17, y0, y1, h - 0.5, h, 1.0); k += 4.4; }
        if luces {
            let mut k = 4.4; let hh = h - 0.52; let ya = (y1 - y0) * 0.5 - 1.5;
            while x0 + k < x1 - 1.0 { let x = x0 + k; let yc = (y0 + y1) * 0.5;
                self.luz.quad([w(x - 0.3, yc - ya, hh), w(x + 0.3, yc - ya, hh), w(x + 0.3, yc + ya, hh), w(x - 0.3, yc + ya, hh)], [0.0, -1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, ya * 0.7], [0.0, ya * 0.7]]);
                k += 4.4; }
        }
        col_caja(&mut self.t, x0, x1, y0, y1, h, h + 0.6);
    }
    /// un cartel (atlas carteles4: 4 celdas; k) en una pared, centrado en (x, y, h), mirando hacia n
    fn cartel(&mut self, x: f32, y: f32, h: f32, n: V3, k: usize) {
        let mut c = Constructor::nuevo(); let l = 1.2;
        let t = [n[2], 0.0, -n[0]]; let p = |a: f32, b: f32| { let q = w(x, y, h + b); [q[0] + t[0] * a + n[0] * 0.03, q[1], q[2] + t[2] * a + n[2] * 0.03] };
        c.quad([p(-l, -l), p(l, -l), p(l, l), p(-l, l)], n, [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        self.carteles.push((c, k));
    }
    /// una ventana al vacío: el vidrio (oscuro, con reflejos) en el hueco
    fn ventana(&mut self, a: (f32, f32), b: (f32, f32), h0: f32, h1: f32, n: V3) {
        let p = |q: (f32, f32), h: f32| w(q.0, q.1, h);
        self.vidrio.quad([p(a, h0), p(b, h0), p(b, h1), p(a, h1)], n, [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        // (el marco de metal)
        let (x0, x1, y0, y1) = (a.0.min(b.0) - 0.08, a.0.max(b.0) + 0.08, a.1.min(b.1) - 0.08, a.1.max(b.1) + 0.08);
        for hh in [h0, h1] { caja_p(&mut self.metal, x0, x1, y0, y1, hh - 0.06, hh + 0.06, 1.0); }
    }
    /// el pozo: paredes interiores que bajan a la nada (las rayas de neuronas, sin luz)
    fn pozo(&mut self, x0: f32, x1: f32, y0: f32, y1: f32) {
        let (h0, h1) = (-18.0, -0.02);
        for (a, b, n) in [((x0, y1), (x0, y0), [1.0, 0.0, 0.0]), ((x1, y0), (x1, y1), [-1.0, 0.0, 0.0]), ((x0, y0), (x1, y0), [0.0, 0.0, -1.0]), ((x1, y1), (x0, y1), [0.0, 0.0, 1.0])] {
            let p = |q: (f32, f32), h: f32| w(q.0, q.1, h); let l = (b.0 - a.0 as f32).hypot(b.1 - a.1);
            self.oscuro.quad([p(a, h0), p(b, h0), p(b, h1), p(a, h1)], n, [[0.0, 2.0], [l / 12.0, 2.0], [l / 12.0, 0.0], [0.0, 0.0]]);
        }
        // (los cantos del piso que da al pozo: una franja de metal con la línea cian)
        for x in [x0, x1] { caja_p(&mut self.metal, x - 0.12, x + 0.12, y0, y1, -0.6, 0.02, 1.0); }
    }
    /// todo a ítems del armado (un dibujo por material)
    fn soltar(mut self, a: &mut Armado, x0: f32, x1: f32) -> (SalaD, Vec<f32>) {
        let mut items = vec![]; let id = jxmotor::mat::id();
        let mut poner = |a: &mut Armado, c: &mut Constructor, tex: &str, ac: Acab| { if c.vacio() { return; } c.orientar(0, 0); let (m, t) = a.pieza(c, tex, ac); items.push(a.item(m, t, id)); };
        poner(a, &mut self.piso, "piso_sala", Acab::default());
        poner(a, &mut self.franja, "franja", Acab::default());
        for (k, n) in ["panel_a", "panel_b", "panel_c"].iter().enumerate() { let mut c = std::mem::take(&mut self.pans[k]); poner(a, &mut c, n, Acab::default()); }
        poner(a, &mut self.metal, "metal", Acab { c: [0.55, 0.58, 0.62, 1.0], ..Default::default() });
        poner(a, &mut self.techo, "techo", Acab::default());
        poner(a, &mut self.cian, "linea", Acab { unlit: 1, add: 1, blend: 1, c: [0.3, 0.85, 1.0, 1.0], ..Default::default() });
        poner(a, &mut self.luz, "luz_techo", Acab { unlit: 1, ..Default::default() });
        poner(a, &mut self.oscuro, "neuronas", Acab { unlit: 1, c: [0.5, 0.5, 0.5, 1.0], ..Default::default() });
        poner(a, &mut self.vidrio, "vidrio_obs", Acab { unlit: 1, ..Default::default() });
        for (mut c, k) in std::mem::take(&mut self.carteles) {
            c.orientar(0, 0); let m = a.malla(&c);
            let t = a.mat("carteles4", Acab { st: [0.25, 1.0, k as f32 * 0.25, 0.0], ..Default::default() }); items.push(a.item(m, t, id));
        }
        (SalaD { x0, x1, items }, self.t)
    }
}

/// una sala rectangular: piso (sin el pozo si hay), techo, las cuatro paredes con sus huecos (pared: 0 la de y1, 1 la de
/// y0, 2 la de x1, 3 la de x0; hueco: centro a lo largo de la pared desde su punto a, ancho, alto de abajo y de arriba)
fn sala(o: &mut Obra, x0: f32, x1: f32, y0: f32, y1: f32, h: f32, piso: f32, huecos: &[(usize, f32, f32, f32, f32)], luces: bool) {
    let paredes = [((x0, y1), (x1, y1), [0.0, 0.0, 1.0]), ((x1, y0), (x0, y0), [0.0, 0.0, -1.0]), ((x1, y1), (x1, y0), [-1.0, 0.0, 0.0]), ((x0, y0), (x0, y1), [1.0, 0.0, 0.0])];
    for (k, (a, b, n)) in paredes.iter().enumerate() {
        let hs: Vec<Rect> = huecos.iter().filter(|hu| hu.0 == k).map(|hu| (hu.1 - hu.2 * 0.5, hu.1 + hu.2 * 0.5, hu.3, hu.4)).collect();
        o.pared(&Pared { a: *a, b: *b, n: *n, h0: piso, h1: piso + h, huecos: hs });
    }
    o.techo(x0, x1, y0, y1, piso + h, luces);
}

/// el tubo-ascensor (octógono de vidrio con aros de metal y una luz cian arriba): todo menos el panel de la puerta y la
/// plataforma, que se mueven. `ang`: hacia dónde mira la puerta (grados en el plano). Agrega sus choques (7 paneles)
fn tubo(o: &mut Obra, x: f32, y: f32, ang: f32, piso: f32) {
    let r = TUBO_R; let n = 8;
    for k in 0..n {
        let a0 = ang.to_radians() + (k as f32 + 0.5) / n as f32 * std::f32::consts::TAU; let a1 = a0 + std::f32::consts::TAU / n as f32;
        let (p0, p1) = ((x + r * a0.cos(), y + r * a0.sin()), (x + r * a1.cos(), y + r * a1.sin()));
        if k == n - 1 { continue; } // (el panel de la puerta: lo dibuja el juego)
        let nn = { let am = (a0 + a1) * 0.5; w(am.cos(), am.sin(), 0.0) };
        o.vidrio.quad([w(p0.0, p0.1, piso + 0.15), w(p1.0, p1.1, piso + 0.15), w(p1.0, p1.1, piso + TUBO_H), w(p0.0, p0.1, piso + TUBO_H)], [-nn[0], 0.0, -nn[2]], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        // (el choque: el panel con sus dos caras)
        let q = [w(p0.0, p0.1, piso), w(p1.0, p1.1, piso), w(p1.0, p1.1, piso + TUBO_H), w(p0.0, p0.1, piso + TUBO_H)];
        col_quad(&mut o.t, q, nn); col_quad(&mut o.t, q, [-nn[0], 0.0, -nn[2]]);
    }
    // (los aros de arriba y abajo, y la tapa)
    for hh in [piso + 0.08, piso + TUBO_H] { o.metal.cilindro_t(w(x, y, hh), r + 0.12, r + 0.12, 0.22, [0.0, 1.0, 0.0], 16, false); }
    o.metal.cilindro_t(w(x, y, piso + TUBO_H + 0.25), r + 0.12, r * 0.5, 0.35, [0.0, 1.0, 0.0], 16, true);
    let mut k = 0; while k < 24 { let a0 = k as f32 / 24.0 * std::f32::consts::TAU; let a1 = (k + 1) as f32 / 24.0 * std::f32::consts::TAU; let rr = r + 0.13; let hh = piso + TUBO_H - 0.05;
        o.cian.quad([w(x + rr * a0.cos(), y + rr * a0.sin(), hh), w(x + rr * a1.cos(), y + rr * a1.sin(), hh), w(x + rr * a1.cos(), y + rr * a1.sin(), hh + 0.06), w(x + rr * a0.cos(), y + rr * a0.sin(), hh + 0.06)], [a0.cos(), 0.0, -a0.sin()], [[0.0, 0.0], [0.0, 1.0], [1.0, 1.0], [1.0, 0.0]]);
        k += 1; }
    col_caja(&mut o.t, x - r, x + r, y - r, y + r, piso + TUBO_H, piso + TUBO_H + 0.4);
}

/// un dispensador: el tubo de vidrio que baja del techo con su boca de metal
fn dispensador(o: &mut Obra, x: f32, y: f32, techo: f32) {
    o.metal.cilindro_t(w(x, y, techo - 0.4), 0.62, 0.62, 0.8, [0.0, 1.0, 0.0], 14, false);
    o.metal.cilindro_t(w(x, y, techo - 1.7), 0.68, 0.6, 0.25, [0.0, 1.0, 0.0], 14, false);
    o.vidrio.cilindro_t(w(x, y, techo - 1.05), 0.58, 0.58, 1.1, [0.0, 1.0, 0.0], 14, false);
}

pub fn armar(a: &mut Armado) -> Complejo {
    let mut salas = vec![]; let mut tris = vec![]; let mut disps = vec![];
    let mut cerrar = |a: &mut Armado, o: Obra, x0: f32, x1: f32, salas: &mut Vec<SalaD>, tris: &mut Vec<f32>| { let (s, t) = o.soltar(a, x0, x1); salas.push(s); tris.extend(t); };

    // ---- la Sala 03 (los choques de la sala de otro.rs, el tubo, el dispensador; el piso con el agujero del tubo) ----
    {
        let mut o = Obra::nueva(0x5A1A_0003);
        let (px, x1, sy, sh) = (crate::otro::PUERTA_X, crate::otro::SALA_X1, crate::otro::SALA_Y, crate::otro::SALA_H);
        let (tx, ty) = S3_TUBO; let hl = 0.8;
        for (x0_, x1_, y0_, y1_) in [(px, x1, -sy, ty - hl), (px, x1, ty + hl, sy), (px, tx - hl, ty - hl, ty + hl), (tx + hl, x1, ty - hl, ty + hl)] { col_caja(&mut o.t, x0_, x1_, y0_, y1_, -0.6, 0.0); }
        for (x0_, x1_, y0_, y1_) in [(px - 0.4, px, -sy, sy), (x1, x1 + 0.4, -sy, sy), (px, x1, sy, sy + 0.4), (px, x1, -sy - 0.4, -sy)] { col_caja(&mut o.t, x0_, x1_, y0_, y1_, -1.0, sh + 0.5); }
        col_caja(&mut o.t, px, x1, -sy, sy, sh, sh + 0.5);
        // (el pozo corto del tubo, debajo del agujero: para que la plataforma baje sin ver la nada)
        for (a, b, n) in [((tx - hl, ty + hl), (tx - hl, ty - hl), [1.0, 0.0, 0.0]), ((tx + hl, ty - hl), (tx + hl, ty + hl), [-1.0, 0.0, 0.0]), ((tx - hl, ty - hl), (tx + hl, ty - hl), [0.0, 0.0, -1.0]), ((tx + hl, ty + hl), (tx - hl, ty + hl), [0.0, 0.0, 1.0])] {
            let p = |q: (f32, f32), h: f32| w(q.0, q.1, h);
            o.metal.quad([p(a, -4.0), p(b, -4.0), p(b, 0.0), p(a, 0.0)], n, [[0.0, 2.0], [0.8, 2.0], [0.8, 0.0], [0.0, 0.0]]);
        }
        tubo(&mut o, tx, ty, 180.0, 0.0);
        dispensador(&mut o, S3_DISP.0, S3_DISP.1, sh); disps.push((S3_DISP.0, S3_DISP.1, sh - 1.9));
        cerrar(a, o, px, x1, &mut salas, &mut tris);
    }
    // ---- Sala 04: el puente ----
    {
        let mut o = Obra::nueva(0x5A1A_0004); let (x0, x1, y0, y1, h) = S4;
        sala(&mut o, x0, x1, y0, y1, h, 0.0, &[(2, 7.0, 2.2, 0.0, 3.2)], true);
        let (tx, ty) = T1; let hl = 0.8;
        for (a0, a1, b0, b1) in [(x0, POZO.0, y0, ty - hl), (x0, POZO.0, ty + hl, y1), (x0, tx - hl, ty - hl, ty + hl), (tx + hl, POZO.0, ty - hl, ty + hl), (POZO.1, x1, y0, y1)] { o.piso(a0, a1, b0, b1, 0.0); }
        o.pozo(POZO.0, POZO.1, y0, y1);
        tubo(&mut o, tx, ty, 0.0, 0.0);
        o.cartel(x0 + 3.0, y1, 4.6, [0.0, 0.0, 1.0], 0);
        dispensador(&mut o, 1007.0, 4.5, h); disps.push((1007.0, 4.5, h - 1.9));
        cerrar(a, o, x0, x1, &mut salas, &mut tris);
    }
    // ---- pasillo 1 (con ventanas al vacío) ----
    {
        let mut o = Obra::nueva(0x5A1A_0011); let (x0, x1) = C1;
        sala(&mut o, x0, x1, -1.6, 1.6, 3.3, 0.0, &[(0, 6.0, 7.5, 1.2, 2.7), (1, 6.0, 7.5, 1.2, 2.7), (2, 1.6, 2.2, 0.0, 3.2), (3, 1.6, 2.2, 0.0, 3.2)], true);
        o.piso(x0, x1, -1.6, 1.6, 0.0);
        o.ventana((x0 + 2.25, 1.6), (x0 + 9.75, 1.6), 1.2, 2.7, [0.0, 0.0, 1.0]); o.ventana((x0 + 9.75, -1.6), (x0 + 2.25, -1.6), 1.2, 2.7, [0.0, 0.0, -1.0]);
        cerrar(a, o, x0, x1, &mut salas, &mut tris);
    }
    // ---- Sala 05: la escalera ----
    {
        let mut o = Obra::nueva(0x5A1A_0005); let (x0, x1, y0, y1, h) = S5;
        sala(&mut o, x0, x1, y0, y1, h, 0.0, &[(3, 8.0, 2.2, 0.0, 3.2), (2, 8.0, 2.2, REPISA5.1, REPISA5.1 + 3.2)], true);
        o.piso(x0, x1, y0, y1, 0.0);
        o.bloque(REPISA5.0, x1, y0, y1, 0.0, REPISA5.1);
        o.cartel(x0 + 4.0, y1, 4.6, [0.0, 0.0, 1.0], 1);
        dispensador(&mut o, 1049.0, -5.5, h); disps.push((1049.0, -5.5, h - 1.9));
        cerrar(a, o, x0, x1, &mut salas, &mut tris);
    }
    // ---- pasillo 2 (baja por una rampa) ----
    {
        let mut o = Obra::nueva(0x5A1A_0012); let (x0, x1) = C2; let hr = REPISA5.1;
        // (las paredes de 0 a 8 m de alto, el techo arriba de todo)
        sala(&mut o, x0, x1, -1.6, 1.6, 8.2, 0.0, &[(3, 1.6, 2.2, hr, hr + 3.2), (2, 1.6, 2.2, 0.0, 3.2)], true);
        o.piso(x0, C2_RAMPA.0, -1.6, 1.6, hr);
        let (r0, r1) = C2_RAMPA; let p = |x: f32, y: f32, h: f32| w(x, y, h);
        o.piso.quad([p(r0, -1.6, hr), p(r1, -1.6, 0.0), p(r1, 1.6, 0.0), p(r0, 1.6, hr)], crate::malla::norm([hr / (r1 - r0), 1.0, 0.0]), [[0.0, 0.0], [1.2, 0.0], [1.2, 0.4], [0.0, 0.4]]);
        col_quad(&mut o.t, [p(r0, -1.6, hr), p(r1, -1.6, 0.0), p(r1, 1.6, 0.0), p(r0, 1.6, hr)], [0.0, 1.0, 0.0]);
        col_quad(&mut o.t, [p(r0, -1.6, hr - 0.5), p(r1, -1.6, -0.5), p(r1, 1.6, -0.5), p(r0, 1.6, hr - 0.5)], [0.0, -1.0, 0.0]);
        o.piso(r1, x1, -1.6, 1.6, 0.0);
        // (debajo del piso alto: la cara del escalón)
        o.franja.quad([p(r0, 1.6, 0.0), p(r0, -1.6, 0.0), p(r0, -1.6, hr), p(r0, 1.6, hr)], [1.0, 0.0, 0.0], [[0.0, 0.0], [1.6, 0.0], [1.6, 1.0], [0.0, 1.0]]);
        cerrar(a, o, x0, x1, &mut salas, &mut tris);
    }
    // ---- Sala 06: la balanza (la jaula de Dippy, el estante alto, la columna, el botón de pared) ----
    {
        let mut o = Obra::nueva(0x5A1A_0006); let (x0, x1, y0, y1, h) = S6;
        sala(&mut o, x0, x1, y0, y1, h, 0.0, &[(3, 9.0, 2.2, 0.0, 3.2), (2, 9.0, 2.2, 0.0, 3.2)], true);
        o.piso(x0, x1, y0, y1, 0.0);
        let e = ESTANTE; o.bloque(e.0, e.1, e.2, e.3, e.4 - 0.4, e.4);
        let c = COLUMNA; o.bloque(c.0, c.1, c.2, c.3, 0.0, c.4);
        // (la jaula: el marco de metal y tres paredes de vidrio; la cuarta —la puerta, que mira a y0— la mueve el juego)
        let (j0, j1, k0, k1) = JAULA; let jh = JAULA_H;
        let p = |x: f32, y: f32, hh: f32| w(x, y, hh);
        o.vidrio.quad([p(j0, k1, 0.0), p(j1, k1, 0.0), p(j1, k1, jh), p(j0, k1, jh)], [0.0, 0.0, -1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        o.vidrio.quad([p(j0, k0, 0.0), p(j0, k1, 0.0), p(j0, k1, jh), p(j0, k0, jh)], [-1.0, 0.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        o.vidrio.quad([p(j1, k1, 0.0), p(j1, k0, 0.0), p(j1, k0, jh), p(j1, k1, jh)], [1.0, 0.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        for (xa, ya) in [(j0, k0), (j1, k0), (j0, k1), (j1, k1)] { caja_p(&mut o.metal, xa - 0.1, xa + 0.1, ya - 0.1, ya + 0.1, 0.0, jh + 0.1, 1.0); }
        caja_p(&mut o.metal, j0 - 0.1, j1 + 0.1, k0 - 0.1, k1 + 0.1, jh, jh + 0.25, 1.0);
        col_caja(&mut o.t, j0 - 0.08, j1 + 0.08, k1 - 0.08, k1 + 0.08, 0.0, jh); col_caja(&mut o.t, j0 - 0.08, j0 + 0.08, k0, k1, 0.0, jh); col_caja(&mut o.t, j1 - 0.08, j1 + 0.08, k0, k1, 0.0, jh);
        col_caja(&mut o.t, j0 - 0.1, j1 + 0.1, k0 - 0.1, k1 + 0.1, jh, jh + 0.25);
        // (el marco del botón de pared)
        let b = BOTON_PARED; caja_p(&mut o.metal, b.0, b.0 + 0.08, b.1 - 0.45, b.1 + 0.45, b.2 - 0.45, b.2 + 0.45, 1.0);
        o.cartel(x0 + 4.0, y1, 4.6, [0.0, 0.0, 1.0], 2);
        dispensador(&mut o, S6_DISP.0, S6_DISP.1, h); disps.push((S6_DISP.0, S6_DISP.1, h - 1.9));
        cerrar(a, o, x0, x1, &mut salas, &mut tris);
    }
    // ---- pasillo 3 ----
    {
        let mut o = Obra::nueva(0x5A1A_0013); let (x0, x1) = C3;
        sala(&mut o, x0, x1, -1.6, 1.6, 3.3, 0.0, &[(0, 5.0, 6.0, 1.2, 2.7), (1, 5.0, 6.0, 1.2, 2.7), (2, 1.6, 2.2, 0.0, 3.2), (3, 1.6, 2.2, 0.0, 3.2)], true);
        o.piso(x0, x1, -1.6, 1.6, 0.0);
        o.ventana((x0 + 2.0, 1.6), (x0 + 8.0, 1.6), 1.2, 2.7, [0.0, 0.0, 1.0]); o.ventana((x0 + 8.0, -1.6), (x0 + 2.0, -1.6), 1.2, 2.7, [0.0, 0.0, -1.0]);
        cerrar(a, o, x0, x1, &mut salas, &mut tris);
    }
    // ---- Sala 07: el Taller (el balcón alto con la salida; ventanales a los costados) ----
    {
        let mut o = Obra::nueva(0x5A1A_0007); let (x0, x1, y0, y1, h) = S7;
        sala(&mut o, x0, x1, y0, y1, h, 0.0, &[(3, 15.0, 2.2, 0.0, 3.2), (2, 15.0, 2.2, BALCON.1, BALCON.1 + 3.2), (0, 20.0, 24.0, 7.0, 13.0), (1, 20.0, 24.0, 7.0, 13.0)], true);
        o.piso(x0, x1, y0, y1, 0.0);
        o.bloque(BALCON.0, x1, -BALCON.2, BALCON.2, 0.0, BALCON.1);
        o.ventana((x0 + 8.0, y1), (x0 + 32.0, y1), 7.0, 13.0, [0.0, 0.0, 1.0]); o.ventana((x0 + 32.0, y0), (x0 + 8.0, y0), 7.0, 13.0, [0.0, 0.0, -1.0]);
        o.cartel(x0 + 4.0, y1, 4.6, [0.0, 0.0, 1.0], 3);
        // (la cáscara de afuera, de metal: desde la pasarela se ve un bloque, no paredes sueltas)
        caja_p(&mut o.metal, x1 + 0.4, x1 + 0.7, y0 - 0.7, y1 + 0.7, -2.0, BALCON.1 - 0.1, 2.0);
        caja_p(&mut o.metal, x1 + 0.4, x1 + 0.7, y0 - 0.7, -1.1, BALCON.1 - 0.1, h + 0.7, 2.0); caja_p(&mut o.metal, x1 + 0.4, x1 + 0.7, 1.1, y1 + 0.7, BALCON.1 - 0.1, h + 0.7, 2.0);
        caja_p(&mut o.metal, x1 + 0.4, x1 + 0.7, -1.1, 1.1, BALCON.1 + 3.2, h + 0.7, 2.0);
        cerrar(a, o, x0, x1, &mut salas, &mut tris);
    }
    // ---- el final: la plataforma del portal (fija, flotando en el vacío) y su marco de metal ----
    {
        let mut o = Obra::nueva(0x5A1A_0099); let (x0, x1) = (PASARELA.1 - 0.2, PORTAL_X + 4.0); let h = BALCON.1;
        o.bloque(x0, x1, -2.2, 2.2, h - 0.8, h);
        for s in [-1.0f32, 1.0] { caja_p(&mut o.metal, PORTAL_X - 0.3, PORTAL_X + 0.3, s * 2.0 - 0.3, s * 2.0 + 0.3, h, h + 4.8, 1.0); }
        caja_p(&mut o.metal, PORTAL_X - 0.3, PORTAL_X + 0.3, -2.3, 2.3, h + 4.5, h + 5.0, 1.0);
        cerrar(a, o, x0, x1, &mut salas, &mut tris);
    }
    // ---- lo que se mueve: mallas ----
    let mut hoja = Constructor::nuevo(); hoja.caja([0.0, 0.5, 0.0], [1.0, 1.0, 0.14], 1.0, &ID3);
    let m_hoja = a.pieza(&hoja, "puerta4", Acab::default());
    let mut base = Constructor::nuevo(); base.cilindro_t([0.0, 0.05, 0.0], 0.8, 0.9, 0.1, [0.0, 1.0, 0.0], 24, true);
    let mut placa = Constructor::nuevo(); placa.cilindro_t([0.0, 0.0, 0.0], 0.62, 0.62, 0.1, [0.0, 1.0, 0.0], 24, true);
    let m_base = a.malla(&base); let t_base = a.mat("metal", Acab { c: [0.6, 0.62, 0.66, 1.0], ..Default::default() }); let m_placa = a.malla(&placa);
    let mats_boton = [a.mat("boton4", Acab { c: [0.9, 0.55, 0.45, 1.0], ..Default::default() }), a.mat("boton4", Acab { unlit: 1, c: [0.6, 1.0, 1.15, 1.0], ..Default::default() })];
    let mut bal = Constructor::nuevo(); bal.caja([0.0, 0.0, 0.0], [2.6, 0.12, 2.6], 2.6, &ID3); let m_bal = a.malla(&bal);
    let mats_bal = [a.mat("boton4", Acab { c: [0.9, 0.55, 0.45, 1.0], ..Default::default() }), a.mat("boton4", Acab { unlit: 1, c: [0.6, 1.0, 1.15, 1.0], ..Default::default() })];
    let mut pl = Constructor::nuevo(); pl.caja([0.0, -0.1, 0.0], [1.6, 0.2, 1.6], 1.6, &ID3); let m_plataforma = a.pieza(&pl, "boton4", Acab { c: [0.85, 0.9, 0.95, 1.0], ..Default::default() });
    let mut vi = Constructor::nuevo(); let lado = 2.0 * TUBO_R * (std::f32::consts::PI / 8.0).sin();
    vi.quad([[-lado * 0.5, 0.0, 0.0], [lado * 0.5, 0.0, 0.0], [lado * 0.5, TUBO_H - 0.15, 0.0], [-lado * 0.5, TUBO_H - 0.15, 0.0]], [0.0, 0.0, 1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]); vi.orientar(0, 0);
    let m_vidrio = a.pieza(&vi, "vidrio4", Acab { blend: 1, ..Default::default() });
    let mut jp = Constructor::nuevo(); jp.caja([0.0, JAULA_H * 0.5, 0.0], [JAULA.1 - JAULA.0, JAULA_H, 0.08], 1.0, &ID3);
    let m_jaula = a.pieza(&jp, "vidrio4", Acab { blend: 1, ..Default::default() });
    let mut bp = Constructor::nuevo(); bp.cilindro_t([0.0; 3], 0.3, 0.3, 0.12, [1.0, 0.0, 0.0], 20, true);
    let m_bp = a.malla(&bp); let mats_bp = [a.mat("boton4", Acab { c: [0.95, 0.5, 0.4, 1.0], ..Default::default() }), a.mat("boton4", Acab { unlit: 1, c: [0.6, 1.0, 1.15, 1.0], ..Default::default() })];
    let mut ds = Constructor::nuevo(); ds.cilindro_t([0.0; 3], 0.66, 0.66, 0.06, [0.0, 1.0, 0.0], 14, true); let m_disp = a.pieza(&ds, "metal", Acab::default());
    let mut po = Constructor::nuevo(); po.elipsoide([0.0; 3], [0.15, 2.2, 1.7], &ID3, 20, 12); let m_portal = a.pieza(&po, "brillo", Acab { unlit: 1, c: [1.6, 1.6, 1.6, 1.0], ..Default::default() });
    let mut me = Constructor::nuevo(); me.quad([[0.0, 0.0, -0.12], [0.0, 0.0, 0.12], [0.0, 1.0, 0.12], [0.0, 1.0, -0.12]], [1.0, 0.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]); me.orientar(0, 0);
    let m_me = a.malla(&me); let mats_me: [i64; 6] = std::array::from_fn(|k| { let l = k as f32 / 5.0; a.mat("linea", Acab { unlit: 1, add: 1, blend: 1, c: [0.25 + 0.15 * l, 0.6 + 0.4 * l, 1.0, 1.0], ..Default::default() }) });

    let puertas = vec![
        PuertaD { x: S4.1, y: 0.0, en_x: true, ancho: 2.2, alto: 3.2, piso: 0.0 },
        PuertaD { x: S5.1, y: 0.0, en_x: true, ancho: 2.2, alto: 3.2, piso: REPISA5.1 },
        PuertaD { x: S6.0, y: 0.0, en_x: true, ancho: 2.2, alto: 3.2, piso: 0.0 },
        PuertaD { x: S6.1, y: 0.0, en_x: true, ancho: 2.2, alto: 3.2, piso: 0.0 },
        PuertaD { x: S7.1, y: 0.0, en_x: true, ancho: 2.2, alto: 3.2, piso: BALCON.1 },
    ];
    let botones = vec![BotonD { x: S3_BOTON.0, y: S3_BOTON.1, r: 0.7, kg: 15.0, cuadrado: false }, BotonD { x: BALANZA.0, y: BALANZA.1, r: BALANZA.2, kg: 110.0, cuadrado: true }];
    let tubos = vec![TuboD { x: S3_TUBO.0, y: S3_TUBO.1, ang: 180.0 }, TuboD { x: T1.0, y: T1.1, ang: 0.0 }];
    Complejo { salas, tris, puertas, botones, tubos, m_hoja, m_boton: (m_base, t_base, m_placa, mats_boton), m_balanza: (m_bal, mats_bal), m_plataforma, m_vidrio, m_jaula,
        m_boton_pared: (m_bp, mats_bp), m_disp, m_portal, m_medidor: (m_me, mats_me), disps }
}
