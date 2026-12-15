//! El capítulo 5: adentro del dibujo de los hijos de Tom. Un mundo de papel y crayón, armado como un libro desplegable:
//! el piso es una hoja enorme, el cielo es crayón celeste, el río es un canal de garabatos azules, la casa tiene la puerta
//! dibujada muy arriba, la colina tiene escalones dibujados y, del otro lado de un agujero en el papel (abajo se ve el
//! Olvido), el sol sobre su isla. Los dibujos (el domo, Dippy, la familia, los árboles, las nubes) son recortes parados.
//! El Olvido le borró los colores: todo empieza gris y cada crayón devuelve los de una parte (zona 1: el cielo y el río;
//! 2: el pasto, los árboles y la casa; 3: el sol y lo demás). Cada pieza tiene su material gris y el de color.
use crate::complejo::col_caja;
use crate::juego::{w, Acab, Armado};
use crate::malla::{Constructor, ID3, V3};
use jxmotor::escena::ItemDin;

pub const X5: f32 = 2000.0;
/// la hoja: de x0 a x1, medio ancho en y
pub const HOJA: (f32, f32, f32) = (1994.0, 2126.0, 44.0);
/// dónde cae Tom al llegar
pub const LLEGADA: (f32, f32) = (2006.0, 0.0);
/// el río: el canal de x0 a x1, su fondo y el agua
pub const RIO: (f32, f32) = (2022.0, 2029.0);
pub const RIO_FONDO: f32 = -4.0;
pub const RIO_AGUA: f32 = -1.2;
/// la casa (x0, x1, y0, y1), el piso de la pieza de arriba y la puerta dibujada (y0, y1 en la cara de x0; alto)
pub const CASA: (f32, f32, f32, f32) = (2052.0, 2062.0, -16.0, -6.0);
pub const CASA_PISO: f32 = 4.2;
pub const PUERTA5: (f32, f32, f32) = (-12.0, -10.0, 2.2);
/// la colina (x0, x1, medio ancho, alto) con los escalones dibujados del lado norte (de x a x+1 cada uno)
pub const COLINA: (f32, f32, f32, f32) = (2080.0, 2088.0, 12.0, 6.0);
/// el agujero en el papel (x0, x1) y la isla del sol (x0, x1, medio ancho)
pub const ROTO: (f32, f32) = (2088.0, 2098.0);
pub const ISLA: (f32, f32, f32) = (2098.0, 2105.0, 4.0);
/// el sol (centro x, alto, radio) y los crayones (plano x, y, alto)
pub const SOL: (f32, f32, f32) = (2108.0, 11.0, 5.0);
pub const CRAYONES: [(f32, f32, f32); 3] = [(2033.0, 0.0, 0.9), (2057.0, -11.0, 5.0), (2101.5, 0.0, 6.9)];
/// la goma gigante que barre el agujero: su caja (largo en x, ancho en y, alto) y su vuelta (s)
pub const GOMA: (f32, f32, f32) = (10.0, 3.0, 7.5);
pub const GOMA_VUELTA: f32 = 30.0;

/// una pieza del dibujo: lo que se dibuja, su zona (0: se colorea al final) y su material con color
pub struct Pieza5 { pub it: ItemDin, pub zona: u8, pub color: i64 }
pub struct Dibujo {
    pub piezas: Vec<Pieza5>,
    pub tris: Vec<f32>,
    /// el agua del río (una banda que se mueve) y la goma gigante: malla y materiales
    pub m_agua: (i64, i64, i64), pub m_goma: (i64, i64), pub m_crayon: (i64, [i64; 3]),
}

struct Obra5 { grupos: Vec<(String, u8, Acab, Constructor)>, t: Vec<f32> }
impl Obra5 {
    fn c(&mut self, tex: &str, zona: u8, ac: Acab) -> &mut Constructor {
        let k = format!("{tex}|{zona}|{ac:?}");
        let i = match self.grupos.iter().position(|g| format!("{}|{}|{:?}", g.0, g.1, g.2) == k) { Some(i) => i, None => { self.grupos.push((tex.to_string(), zona, ac, Constructor::nuevo())); self.grupos.len() - 1 } };
        &mut self.grupos[i].3
    }
    /// una caja maciza con choque; la tapa con una textura y los costados con otra
    fn bloque(&mut self, x0: f32, x1: f32, y0: f32, y1: f32, h0: f32, h1: f32, tapa: &str, lado: &str, zona: u8) {
        let p = |x: f32, y: f32, h: f32| w(x, y, h);
        self.c(tapa, zona, Acab::default()).quad([p(x0, y0, h1), p(x1, y0, h1), p(x1, y1, h1), p(x0, y1, h1)], [0.0, 1.0, 0.0], [[x0 / 6.0, y0 / 6.0], [x1 / 6.0, y0 / 6.0], [x1 / 6.0, y1 / 6.0], [x0 / 6.0, y1 / 6.0]]);
        let alto = h1 - h0; let m = if lado == "colina5" { 2.5 } else { alto.max(1.0) };   // (la colina: una vuelta cada 2,5 m)
        for (a, b, n) in [((x0, y0), (x1, y0), [0.0, 0.0, 1.0]), ((x1, y1), (x0, y1), [0.0, 0.0, -1.0]), ((x1, y0), (x1, y1), [1.0, 0.0, 0.0]), ((x0, y1), (x0, y0), [-1.0, 0.0, 0.0])] {
            let l = (b.0 - a.0 as f32).hypot(b.1 - a.1);
            self.c(lado, zona, Acab::default()).quad([p(a.0, a.1, h0), p(b.0, b.1, h0), p(b.0, b.1, h1), p(a.0, a.1, h1)], n, [[0.0, alto / m], [l / m, alto / m], [l / m, 0.0], [0.0, 0.0]]);
        }
        col_caja(&mut self.t, x0, x1, y0, y1, h0, h1);
    }
    /// un recorte parado (libro desplegable): centro de la base, ancho, alto y hacia dónde mira (grados en el plano)
    fn recorte(&mut self, tex: &str, zona: u8, x: f32, y: f32, h: f32, ancho: f32, alto: f32, ang: f32) {
        let (s, c) = ang.to_radians().sin_cos(); let t = (-s, c); let n = w(c, s, 0.0);
        let p = |a: f32, b: f32| w(x + t.0 * a, y + t.1 * a, h + b);
        self.c(tex, zona, Acab { cut: 1, ..Default::default() }).quad([p(-ancho * 0.5, 0.0), p(ancho * 0.5, 0.0), p(ancho * 0.5, alto), p(-ancho * 0.5, alto)], n, [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        // (el pie de cartón que lo sostiene)
        let q = |a: f32, b: f32, d: f32| w(x + t.0 * a - c * d, y + t.1 * a - s * d, h + b);
        self.c("papel5", zona, Acab::default()).quad([q(-0.3, 0.0, 0.0), q(0.3, 0.0, 0.0), q(0.3, 0.0, 1.2), q(-0.3, 0.0, 1.2)], [0.0, 1.0, 0.0], [[0.0, 0.0], [0.3, 0.0], [0.3, 0.3], [0.0, 0.3]]);
    }
}

pub fn armar(a: &mut Armado) -> Dibujo {
    let mut o = Obra5 { grupos: vec![], t: vec![] };
    let (hx0, hx1, hy) = HOJA;
    // la hoja (el piso): todo menos el canal del río y el agujero del papel
    for (x0, x1) in [(hx0, RIO.0), (RIO.1, ROTO.0), (ROTO.1, hx1)] {
        let p = |x: f32, y: f32| w(x, y, 0.0);
        o.c("papel5", 0, Acab::default()).quad([p(x0, -hy), p(x1, -hy), p(x1, hy), p(x0, hy)], [0.0, 1.0, 0.0], [[x0 / 6.0, -hy / 6.0], [x1 / 6.0, -hy / 6.0], [x1 / 6.0, hy / 6.0], [x0 / 6.0, hy / 6.0]]);
        col_caja(&mut o.t, x0, x1, -hy, hy, -0.6, 0.0);
    }
    // (los bordes de la hoja: paredes invisibles para no caerse del mundo)
    col_caja(&mut o.t, hx0 - 1.0, hx0, -hy, hy, -1.0, 30.0); col_caja(&mut o.t, hx1, hx1 + 1.0, -hy, hy, -1.0, 30.0);
    col_caja(&mut o.t, hx0, hx1, hy, hy + 1.0, -1.0, 30.0); col_caja(&mut o.t, hx0, hx1, -hy - 1.0, -hy, -1.0, 30.0);
    // el pasto de crayón (manchas en el piso, zona 2)
    for (x, y, r) in [(2002.0, 12.0, 6.0), (2012.0, -14.0, 7.0), (2040.0, 10.0, 8.0), (2045.0, -20.0, 6.0), (2070.0, 16.0, 7.0), (2070.0, -26.0, 8.0), (2110.0, 20.0, 7.0), (2115.0, -18.0, 6.0)] {
        let p = |a: f32, b: f32| w(x + a, y + b, 0.01);
        o.c("pasto5", 2, Acab { cut: 1, ..Default::default() }).quad([p(-r, -r), p(r, -r), p(r, r), p(-r, r)], [0.0, 1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    }
    // el río: el canal (paredes de papel doblado), el fondo y las orillas
    let (r0, r1) = RIO;
    for (x, n) in [(r0, [1.0, 0.0, 0.0]), (r1, [-1.0, 0.0, 0.0])] {
        let p = |y: f32, h: f32| w(x, y, h);
        o.c("papel5", 1, Acab { c: [0.85, 0.85, 0.88, 1.0], ..Default::default() }).quad([p(-hy, RIO_FONDO), p(hy, RIO_FONDO), p(hy, 0.0), p(-hy, 0.0)], n, [[0.0, 1.0], [14.0, 1.0], [14.0, 0.0], [0.0, 0.0]]);
    }
    col_caja(&mut o.t, r0, r1, -hy, hy, RIO_FONDO - 0.6, RIO_FONDO);
    // la casa: el bloque de abajo (con la fachada dibujada) y la pieza de arriba con la puerta dibujada alta
    let (c0, c1, d0, d1) = CASA; let hp = CASA_PISO; let (py0, py1, pa) = PUERTA5;
    o.bloque(c0, c1, d0, d1, 0.0, hp, "papel5", "casa5", 2);
    {
        let techo = hp + 3.6; let p = |x: f32, y: f32, h: f32| w(x, y, h);
        // (las paredes de la pieza: la del frente —x0— con el hueco de la puerta)
        for (ya, yb) in [(d0, py0), (py1, d1)] { o.c("casa5", 2, Acab::default()).quad([p(c0, yb, hp), p(c0, ya, hp), p(c0, ya, techo), p(c0, yb, techo)], [-1.0, 0.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]); col_caja(&mut o.t, c0 - 0.15, c0 + 0.15, ya, yb, hp, techo); }
        o.c("casa5", 2, Acab::default()).quad([p(c0, py1, hp + pa), p(c0, py0, hp + pa), p(c0, py0, techo), p(c0, py1, techo)], [-1.0, 0.0, 0.0], [[0.0, 0.4], [0.2, 0.4], [0.2, 0.0], [0.0, 0.0]]); col_caja(&mut o.t, c0 - 0.15, c0 + 0.15, py0, py1, hp + pa, techo);
        for (a0, b0, n) in [((c1, d0), (c1, d1), [1.0, 0.0, 0.0]), ((c0, d0), (c1, d0), [0.0, 0.0, 1.0]), ((c1, d1), (c0, d1), [0.0, 0.0, -1.0])] {
            o.c("casa5", 2, Acab::default()).quad([p(a0.0, a0.1, hp), p(b0.0, b0.1, hp), p(b0.0, b0.1, techo), p(a0.0, a0.1, techo)], n, [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
        }
        col_caja(&mut o.t, c1 - 0.15, c1 + 0.15, d0, d1, hp, techo); col_caja(&mut o.t, c0, c1, d0 - 0.15, d0 + 0.15, hp, techo); col_caja(&mut o.t, c0, c1, d1 - 0.15, d1 + 0.15, hp, techo);
        o.c("papel5", 2, Acab::default()).quad([p(c0, d0, hp + 0.01), p(c1, d0, hp + 0.01), p(c1, d1, hp + 0.01), p(c0, d1, hp + 0.01)], [0.0, 1.0, 0.0], [[0.0, 0.0], [2.0, 0.0], [2.0, 2.0], [0.0, 2.0]]);
        // (el techo a dos aguas, rojo de crayón)
        let cm = (d0 + d1) * 0.5; let cima = techo + 3.0;
        o.c("techo5", 2, Acab::default()).quad([p(c0, d0, techo), p(c1, d0, techo), p(c1, cm, cima), p(c0, cm, cima)], [0.0, 0.7, 0.7], [[0.0, 1.0], [2.0, 1.0], [2.0, 0.0], [0.0, 0.0]]);
        o.c("techo5", 2, Acab::default()).quad([p(c1, d1, techo), p(c0, d1, techo), p(c0, cm, cima), p(c1, cm, cima)], [0.0, 0.7, -0.7], [[0.0, 1.0], [2.0, 1.0], [2.0, 0.0], [0.0, 0.0]]);
        for x in [c0, c1] { let n = if x == c0 { [-1.0, 0.0, 0.0] } else { [1.0, 0.0, 0.0] }; let k = o.c("casa5", 2, Acab::default()); let i0 = k.p.len() as u32;
            for (q, uv) in [(p(x, d0, techo), [0.0, 1.0]), (p(x, d1, techo), [1.0, 1.0]), (p(x, cm, cima), [0.5, 0.6])] { k.p.push(q); k.n.push(n); k.uv.push(uv); } k.i.extend_from_slice(&[i0, i0 + 1, i0 + 2]); }
        col_caja(&mut o.t, c0, c1, d0, d1, techo, techo + 0.3);
    }
    // la colina con sus escalones dibujados y el agujero del papel (abajo, el negro del Olvido)
    let (k0, k1, ky, kh) = COLINA;
    o.bloque(k0, k1, -ky, ky, 0.0, kh, "pasto5_lleno", "colina5", 2);
    for s in 0..6 { let x = k0 - 6.0 + s as f32; o.bloque(x, x + 1.0, 6.0, 10.0, 0.0, (s + 1) as f32, "papel5", "colina5", 2); }
    let (t0, t1) = ROTO;
    { let p = |x: f32, y: f32, h: f32| w(x, y, h);
      o.c("negro", 0, Acab { unlit: 1, ..Default::default() }).quad([p(t0, -hy, -8.0), p(t1, -hy, -8.0), p(t1, hy, -8.0), p(t0, hy, -8.0)], [0.0, 1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
      for (x, n) in [(t0, [1.0, 0.0, 0.0]), (t1, [-1.0, 0.0, 0.0])] { o.c("roto5", 0, Acab { cut: 1, ..Default::default() }).quad([p(x, -hy, -8.0), p(x, hy, -8.0), p(x, hy, 0.0), p(x, -hy, 0.0)], n, [[0.0, 1.0], [10.0, 1.0], [10.0, 0.0], [0.0, 0.0]]); }
      col_caja(&mut o.t, t0 - 0.3, t1 + 0.3, -hy, hy, -12.0, -11.0); }
    let (i0, i1, iy) = ISLA; o.bloque(i0, i1, -iy, iy, kh - 2.2, kh, "pasto5_lleno", "colina5", 3);
    // los dibujos parados: el domo (al fondo, enorme), Dippy dibujado, la familia, árboles, el sol y nubes
    o.recorte("domo5", 1, 2066.0, 34.0, 0.0, 30.0, 20.0, -90.0);
    o.recorte("dippy5", 2, 2044.0, -4.0, 0.0, 3.2, 4.0, 180.0);
    o.recorte("familia5", 1, 2012.0, 14.0, 0.0, 7.0, 4.5, 200.0);
    for (x, y, ang, s) in [(2000.0, -20.0, 170.0, 1.0), (2016.0, 26.0, 190.0, 1.2), (2038.0, -28.0, 160.0, 1.1), (2068.0, 22.0, 200.0, 1.3), (2072.0, -30.0, 170.0, 1.0), (2114.0, 26.0, 190.0, 1.2), (2116.0, -26.0, 175.0, 1.0)] {
        o.recorte("arbol5", 2, x, y, 0.0, 4.5 * s, 7.0 * s, ang);
    }
    for (x, y, h, s) in [(2010.0, -30.0, 18.0, 1.0), (2050.0, 30.0, 22.0, 1.4), (2090.0, -32.0, 20.0, 1.1), (2120.0, 10.0, 24.0, 1.2)] { o.recorte("nube5", 3, x, y, h, 9.0 * s, 4.5 * s, 180.0); }
    let (sx, sh, sr) = SOL; o.recorte("sol5", 3, sx, 0.0, sh - sr, sr * 2.0, sr * 2.0, 180.0);
    // el cielo: media esfera de crayón celeste (sin luz), con centro en la hoja
    {
        let k = o.c("cielo5", 1, Acab { unlit: 1, ..Default::default() }); let (cx, r) = (2060.0, 170.0); let (nu, nv) = (24u32, 8u32); let k0 = k.p.len() as u32;
        for i in 0..=nv { for j2 in 0..=nu {
            let el = (i as f32 / nv as f32) * std::f32::consts::FRAC_PI_2; let az = j2 as f32 / nu as f32 * std::f32::consts::TAU;
            let pp = w(cx + r * el.cos() * az.cos(), r * el.cos() * az.sin(), -10.0 + r * el.sin()); k.p.push(pp);
            k.n.push([-el.cos() * az.cos(), -el.sin(), el.cos() * az.sin()]); k.uv.push([j2 as f32 / nu as f32 * 6.0, 1.0 - i as f32 / nv as f32]);
        } }
        let fila = nu + 1; for i in 0..nv { for j2 in 0..nu { let q = k0 + i * fila + j2; k.i.extend_from_slice(&[q, q + fila, q + fila + 1, q, q + fila + 1, q + 1]); } }
    }
    // a ítems: cada grupo con su material gris y el de color (la textura _g es la gris)
    let mut piezas = vec![]; let id = jxmotor::mat::id();
    for (tex, zona, ac, mut c) in std::mem::take(&mut o.grupos) {
        if c.vacio() { continue; } c.orientar(0, 0);
        let m = a.malla(&c);
        let color = a.mat(&tex, ac);
        let gris_tex = format!("{tex}_g"); let gris = if a.texs.iter().any(|t| t.n == gris_tex) { a.mat(&gris_tex, ac) } else { color };
        piezas.push(Pieza5 { it: a.item(m, gris, id), zona, color });
    }
    // el agua (una banda de 8 m que se repite), la goma gigante, los crayones
    let mut ag = Constructor::nuevo(); let (r0, r1) = RIO;
    ag.quad([[r0, RIO_AGUA, 4.0], [r1, RIO_AGUA, 4.0], [r1, RIO_AGUA, -4.0], [r0, RIO_AGUA, -4.0]], [0.0, 1.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]); ag.orientar(0, 0);
    let m_ag = a.malla(&ag); let m_agua = (m_ag, a.mat("agua5_g", Acab { unlit: 1, ..Default::default() }), a.mat("agua5", Acab { unlit: 1, ..Default::default() }));
    let mut gm = Constructor::nuevo(); gm.caja_redonda([0.0; 3], [GOMA.0, GOMA.2, GOMA.1], 0.5, 3, 1, &ID3, &|q| q);
    let m_goma = a.pieza(&gm, "goma5", Acab::default());
    let mut cr = Constructor::nuevo(); cr.cilindro_t([0.0; 3], 0.12, 0.12, 0.9, [0.0, 1.0, 0.0], 8, true); cr.cilindro_t([0.0, 0.55, 0.0], 0.12, 0.02, 0.2, [0.0, 1.0, 0.0], 8, true);
    let m_cr = a.malla(&cr);
    let mats_cr = [[0.25, 0.55, 1.0], [0.3, 0.8, 0.3], [1.0, 0.85, 0.15]].map(|c: [f32; 3]| a.mat("brillo", Acab { unlit: 1, c: [c[0], c[1], c[2], 1.0], ..Default::default() }));
    Dibujo { piezas, tris: o.t, m_agua, m_goma, m_crayon: (m_cr, mats_cr) }
}

/// la matriz de la goma gigante a los `t` segundos de la vuelta: dónde está (plano y) y si está barriendo
pub fn goma_y(t: f32) -> Option<f32> {
    let u = t.rem_euclid(GOMA_VUELTA); let barre = 8.0;
    if u < barre { Some(-60.0 + 120.0 * u / barre) } else { None }
}
pub fn goma_x() -> f32 { (ROTO.0 + ROTO.1) * 0.5 }
pub fn _v(_: V3) {}

/// dónde se vuelven a dibujar las cosas que se cayeron al río o al agujero (dispensador 100 + k)
pub const REPONER: [(f32, f32, f32); 3] = [(2012.0, 0.0, 6.0), (2044.0, -10.0, 6.0), (2084.0, 0.0, 9.5)];
/// los objetos de cada parte del dibujo: (qué, x, y, alto del piso, giro, de dónde se repone)
pub fn objetos(etapa: u8) -> Vec<(crate::props::Prop, f32, f32, f32, f32, Option<usize>)> {
    use crate::props::Prop::*;
    match etapa {
        7 | 8 => vec![(Regla, 2011.0, -6.0, 0.0, 10.0, Some(100)), (Regla, 2014.0, -3.0, 0.0, 80.0, Some(100)), (Regla, 2011.5, 4.0, 0.0, 20.0, Some(100)), (Regla, 2015.0, 6.0, 0.0, 65.0, Some(100)),
            (Goma, 2009.0, 8.0, 0.0, 30.0, None), (Goma, 2017.0, -8.0, 0.0, 0.0, None), (Lapiz, 2008.0, -9.0, 0.0, 45.0, None)],
        9 => vec![(Goma, 2042.0, -14.0, 0.0, 10.0, Some(101)), (Goma, 2044.5, -9.0, 0.0, 40.0, Some(101)), (Goma, 2041.0, -4.0, 0.0, 75.0, Some(101)), (Goma, 2046.5, -15.5, 0.0, 15.0, Some(101)),
            (Regla, 2039.0, -10.0, 0.0, 90.0, Some(101)), (Lapiz, 2046.0, -3.0, 0.0, 30.0, None)],
        10 => vec![(Regla, 2082.0, -7.0, 6.0, 5.0, Some(102)), (Regla, 2083.5, -3.5, 6.0, 0.0, Some(102)), (Regla, 2082.5, 3.0, 6.0, 10.0, Some(102)), (Regla, 2084.0, 6.5, 6.0, 0.0, Some(102)),
            (Regla, 2086.0, -9.0, 6.0, 90.0, Some(102)), (Regla, 2083.0, 10.0, 6.0, 30.0, Some(102)), (Goma, 2081.5, 9.0, 6.0, 0.0, None)],
        _ => vec![],
    }
}
