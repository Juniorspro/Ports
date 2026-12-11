//! Lo de adentro del Domo Aero (piezas propias, hechas con geometría: se controla la forma, la escala y la paleta):
//! la cama contra la pared del norte con sus telas, la alfombra, el robot echado mirando a la entrada (parpadea), la
//! tele que flota con NO SIGNAL (sube y baja), la mesa curva que sigue la pared y las macetas que marcan los arcos.
//! Paleta: blanco brillante + celestes, un acento cian que brilla (la cara del robot, el propulsor, la lámpara).
use crate::juego::{w, Acab, Armado};
use crate::malla::{add, mulr, rot_y, rot_z, Constructor, V3, ID3};
use jxmotor::escena::ItemDin;
use jxmotor::mat;

/// la cama: dónde está (plano) y cuánto más grande que una de verdad (ancho, alto, largo)
pub const CAMA_POS: (f32, f32) = (0.0, 7.6);
/// la cama va de costado (la cabecera al oeste): así la cinemática la ve de lado, con Tom acostado mirando a la cámara
pub const CAMA_GIRO: f32 = 90.0;
pub const CAMA_ESC: V3 = [1.45, 1.3, 1.45];
const ALFOMBRA: (f32, f32, f32) = (0.5, 4.5, 2.4);
/// la lámina de Tom acostado: ancho y alto (de la cabeza a los pies, encogido, 1,75 m: 504 de los 512 píxeles) y dónde
/// está su esquina de abajo a la izquierda (x, y del plano, alto): la cabeza en la almohada del sur, el costado en la cama
pub const TOM_LAMINA: (f32, f32) = (1.78, 0.612);
pub const TOM_POS: (f32, f32, f32) = (-1.27, 6.95, 0.93);
pub const ROBOT: (f32, f32) = (1.8, 3.7);
const TELE: (f32, f32, f32) = (-3.2, 2.6, 2.5);
const TELE_ESC: f32 = 1.45;
/// la mesa curva: radios de adentro y de afuera, de qué ángulo a qué ángulo (grados, desde +x) y su alto
const MESA: (f32, f32, f32, f32, f32) = (8.7, 9.55, 24.0, 66.0, 0.76);
/// las macetas a los costados de cada arco (grados) a este radio
const MACETAS: [f32; 4] = [16.0, -16.0, 164.0, 196.0];
const MACETA_R: f32 = 8.85;
/// la mesa de luz (a la izquierda de la cama, con su lámpara), el puf celeste y la planta alta de la derecha
const MESITA: (f32, f32) = (-1.1, 9.25);
const PUF: (f32, f32) = (-1.2, 0.3);
const PLANTA: (f32, f32) = (2.6, 8.9);
/// las burbujas que suben flotando: x, y, fase, velocidad (m/s) y tamaño
const BURBUJAS: [(f32, f32, f32, f32, f32); 8] = [(-2.5, -1.5, 0.0, 0.32, 0.9), (1.2, -3.0, 2.3, 0.27, 0.6), (3.8, 1.5, 4.1, 0.36, 1.1), (-4.6, 4.8, 1.2, 0.3, 0.75),
    (-0.9, -5.6, 3.3, 0.34, 0.95), (5.2, -2.4, 0.8, 0.29, 0.7), (2.6, 5.0, 2.9, 0.26, 0.6), (0.0, -1.8, 1.7, 0.3, 1.0)];

/// el cuadro de la selfie, acostado en la cama (x, y, alto) y los papeles en la mesa curva (grados, radio, alto)
pub const CUADRO_POS: (f32, f32, f32) = (-0.95, 6.9, 1.17);
pub const PAPELES_POS: (f32, f32, f32) = (50.0, 9.12, 0.775);
/// dónde están en el motor (para acercarse, el botón de agarrar y el destello)
pub fn cuadro_pos() -> V3 { w(CUADRO_POS.0, CUADRO_POS.1, CUADRO_POS.2 + 0.05) }
pub fn papeles_pos() -> V3 { let (g, r, h) = PAPELES_POS; let t = g.to_radians(); w(r * t.cos(), r * t.sin(), h + 0.02) }

/// lo que se mueve o cambia en cada cuadro, y con qué se choca
pub struct Interior {
    /// el cuadro de la cama y los papeles de la mesa (se sacan al agarrarlos) y el destello que los señala
    cuadro: Vec<ItemDin>, papeles: Vec<ItemDin>, destello: ItemDin,
    pub robot_echado: Vec<ItemDin>, pub dippy: Dippy,
    /// Tom acostado en la cama (la lámina 2.5D): los 4 cuadros de la respiración
    tom: (ItemDin, [i64; 4]),
    tele: Vec<ItemDin>, cartel: ItemDin,
    tele_az: f32,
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
    let puf = |ax: f32, az: f32, k: f32| move |q: V3| { let b = (q[0].abs() / ax).max(q[2].abs() / az).min(1.0); [q[0] * (1.0 + 0.04 * (1.0 - b)), q[1] * (1.0 - k * b.powi(3)) + 0.015, q[2]] };
    let mut base = Constructor::nuevo(); base.caja_redonda([0.0, 0.16, 0.0], [1.8, 0.32, 2.15], 0.07, 3, 1, &ID3, &|q| q);
    let mut colchon = Constructor::nuevo(); colchon.caja_redonda([0.0, 0.43, 0.0], [1.7, 0.22, 2.05], 0.08, 3, 1, &ID3, &|q| q);
    // la cabecera acolchonada (el frente inflado) y las dos almohadas grandes (Tom duerme arriba)
    let mut cab = Constructor::nuevo();
    cab.caja_redonda([0.0, 0.62, -1.12], [1.92, 1.06, 0.14], 0.07, 4, 8, &ID3, &|q: V3| {
        let k = (1.0 - (q[0].abs() / 0.96).powi(4)).max(0.0) * (1.0 - (q[1].abs() / 0.53).powi(4)).max(0.0);
        [q[0], q[1], if q[2] > 0.0 { q[2] + 0.035 * k } else { q[2] }]
    });
    cab.suavizar(0, 0);
    let mut alm = Constructor::nuevo();
    for (x, g) in [(-0.42f32, 5.0f32), (0.42, -6.0)] {
        let (k0, i0) = (alm.p.len(), alm.i.len());
        alm.caja_redonda([x, 0.66, -0.74], [0.74, 0.27, 0.46], 0.1, 4, 6, &mulr(&rot_y(g), &crate::malla::rot_x(-10.0)), &puf(0.37, 0.23, 0.7));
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
    // la manta tejida doblada a los pies: arriba del acolchado y cayendo por los dos costados, con ondas
    let mut manta = Constructor::nuevo();
    manta.caja_redonda([0.0, 0.79, 0.68], [1.96, 0.05, 0.5], 0.025, 3, 14, &ID3, &|q: V3| {
        let ax = q[0].abs(); let cae = ((ax - 0.84) / 0.14).clamp(0.0, 1.0);
        [q[0] * (1.0 - 0.06 * cae), q[1] - cae * cae * 0.34 + 0.012 * (q[2] * 14.0 + q[0] * 3.0).sin(), q[2] * (1.0 + 0.08 * cae)]
    });
    manta.suavizar(0, 0);
    for (mut c, tex) in [(base, "base_cama"), (colchon, "colchon"), (alm, "almohada"), (acol, "acolchado"), (cab, "cabecera"), (manta, "manta")] {
        c.escalar(0, CAMA_ESC); c.transformar(0, &rot_y(CAMA_GIRO), t); pieza(a, f, &c, tex, Acab::default());
    }
    let (sx, sy) = (1.6 * CAMA_ESC[2], 1.35 * CAMA_ESC[0]); let (cx, cy) = CAMA_POS;
    let mut som = Constructor::nuevo();
    som.quad([w(cx - sx, cy - sy, 0.035), w(cx + sx, cy - sy, 0.035), w(cx + sx, cy + sy, 0.035), w(cx - sx, cy + sy, 0.035)], [0.0, 1.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
    pieza(a, f, &som, "sombra_cama", Acab { blend: 1, c: [1.0, 1.0, 1.0, 0.6], ..Default::default() });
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

/// el robot (Dippy), con piezas propias para cada pose. Echado (como un perro chiquito, APAGADO: la pantalla negra y
/// sin luces) o flotando (de pie, los brazos colgando, el propulsor prendido). Local: adelante +x, arriba +y.
/// Devuelve los grupos: cuerpo (plástico, panel, gris, brillo) y cabeza (plástico, gris, brillo) y la cara; si `pivote`,
/// la cabeza queda armada alrededor del cuello (para inclinarla aparte)
const ROBOT_ESC: f32 = 0.72;
/// la cabeza: el tamaño (fondo, alto, ancho), el radio de las esquinas y la pantalla de la cara, que cabe entera en la
/// parte plana del frente (así no sobresale de la cabeza) con su marco gris
const CABEZA: V3 = [0.6, 0.72, 0.98];
const CABEZA_R: f32 = 0.15;
const PANTALLA: (f32, f32) = (0.27, 0.2);
/// lo que devuelve robot_piezas: el cuerpo (plástico, panel, gris, brillo), la cabeza (plástico, gris, brillo), la cara y,
/// flotando, los dos brazos aparte (el brazo en plástico y gris alrededor del hombro, y el antebrazo con la mano
/// alrededor del codo: para moverlos) con dónde está cada hombro y cada codo (respecto del hombro)
type Piezas = ([Constructor; 4], [Constructor; 3], Constructor, [[Constructor; 3]; 2], [(V3, V3); 2]);
fn robot_piezas(flotando: bool) -> Piezas {
    let (mut blanco, mut cuerpo, mut gris, mut brillo) = (Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo());
    let (mut cab_b, mut cab_g, mut cab_l, mut cara) = (Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo());
    let (hc, hr) = if flotando { ([0.0, 0.38, 0.0], ID3) } else { ([0.80, 0.68, 0.0], rot_z(16.0)) };
    // (las mismas piezas para las dos poses: el cuerpo en coordenadas propias, girado y puesto en su lugar)
    let (cr, cc) = if flotando { (rot_z(90.0), [0.0f32, -0.1, 0.0]) } else { (ID3, [0.0f32, 0.34, 0.0]) };
    let en_c = |q: V3| add(crate::malla::rot(&cr, q), cc);
    // el cuerpo: un huevo más redondo, la costura de la panza, el cuello con su aro y el corazón de luz en el pecho
    cuerpo.elipsoide(cc, [0.42, 0.34, 0.36], &cr, 24, 16);
    let aro = |c: &mut Constructor, centro: V3, eje: &[[f32; 3]; 3], r: f32, g: f32| {
        let (mut ps, mut rs) = (vec![], vec![]);
        for k in 0..28 { let th = k as f32 / 28.0 * std::f32::consts::TAU; ps.push(add(crate::malla::rot(eje, [0.0, r * th.cos(), r * th.sin()]), centro)); rs.push(crate::malla::rot(eje, [0.0, th.cos(), th.sin()])); }
        c.tubo(&ps, &rs, g, 8, true);
    };
    aro(&mut gris, en_c([-0.14, 0.0, 0.0]), &cr, 0.335, 0.016);
    gris.cilindro_t(en_c([0.45, 0.0, 0.0]), 0.11, 0.1, 0.14, crate::malla::rot(&cr, [1.0, 0.0, 0.0]), 14, true);
    aro(&mut gris, en_c([0.42, 0.0, 0.0]), &cr, 0.13, 0.025);
    // (el pecho mira hacia donde mira la cara: flotando, +x)
    if flotando {
        let pecho = [0.33, 0.0, 0.0];
        brillo.elipsoide(pecho, [0.018, 0.075, 0.075], &ID3, 14, 8);
        aro(&mut gris, [0.335, 0.0, 0.0], &ID3, 0.085, 0.014);
    }
    // el propulsor: la boca gris, el aro de luz y el brillo de adentro (apagado: todo gris)
    let base = en_c([-0.46, 0.0, 0.0]); let eje_b = crate::malla::rot(&cr, [1.0, 0.0, 0.0]);
    gris.cilindro_t(base, 0.19, 0.17, 0.11, eje_b, 18, true);
    let luz = if flotando { &mut brillo } else { &mut gris };
    aro(luz, add(base, crate::malla::esc(eje_b, -0.06)), &cr, 0.13, 0.035);
    luz.elipsoide(add(base, crate::malla::esc(eje_b, -0.05)), [0.02, 0.1, 0.1], &cr, 12, 8);
    // los brazos: el hombro, el brazo, el codo, el antebrazo y una mano redonda (como un guante). Flotando van aparte,
    // armados alrededor del hombro (para los gestos); echado, pegados al cuerpo
    let mut brazos = [[Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo()], [Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo()]];
    let mut hombros = [([0.0f32; 3], [0.0f32; 3]); 2];
    for (i, sd) in [-1.0f32, 1.0].into_iter().enumerate() {
        let (h, co, ma) = if flotando { ([0.0, 0.16, 0.36 * sd], [0.05, -0.16, 0.48 * sd], [0.13, -0.47, 0.45 * sd]) } else { ([0.2, 0.44, 0.36 * sd], [0.5, 0.14, 0.48 * sd], [0.86, 0.1, 0.44 * sd]) };
        // (flotando, el antebrazo sale derecho siguiendo al brazo y se dobla en el codo con la pose: así el codo se dobla
        // sólo para adentro, como uno de verdad, y nunca para atrás)
        let ma = if flotando { let u = crate::malla::norm([co[0] - h[0], co[1] - h[1], co[2] - h[2]]); add(co, crate::malla::esc(u, 0.32)) } else { ma };
        let o = if flotando { hombros[i] = (h, [co[0] - h[0], co[1] - h[1], co[2] - h[2]]); h } else { [0.0; 3] };
        let rel = |q: V3| [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
        let relc = |q: V3| if flotando { [q[0] - co[0], q[1] - co[1], q[2] - co[2]] } else { q };
        let [pb, pg, pa] = &mut brazos[i];
        let (b, g) = if flotando { (pb, pg) } else { (&mut blanco, &mut gris) };
        g.elipsoide(rel(h), [0.09, 0.09, 0.09], &ID3, 12, 8);
        b.capsula(rel(h), rel(co), 0.075); g.elipsoide(rel(co), [0.068, 0.068, 0.068], &ID3, 10, 8);
        let a = if flotando { pa } else { &mut blanco };
        a.capsula(relc(co), relc(ma), 0.07);
        a.elipsoide(relc(add(ma, if flotando { crate::malla::esc(crate::malla::norm([ma[0] - co[0], ma[1] - co[1], ma[2] - co[2]]), 0.07) } else { [0.07, 0.0, 0.0] })), [0.11, 0.11, 0.1], &ID3, 14, 10);
    }
    // la cabeza: caja redondeada, la pantalla en la parte plana del frente, su marco, las orejas con luz y la antena
    let en = |q: V3| add(crate::malla::rot(&hr, q), hc);
    cab_b.caja_redonda(hc, CABEZA, CABEZA_R, 5, 1, &hr, &|q| q);
    // (la pantalla 2 cm adelante del frente: de lejos la profundidad de 16 bits no las mezcla; el marco la tapa en el borde)
    let fx = CABEZA[0] * 0.5 + 0.02; let (pz, py) = PANTALLA;
    cara.quad([en([fx, py, pz]), en([fx, py, -pz]), en([fx, -py, -pz]), en([fx, -py, pz])], crate::malla::rot(&hr, [1.0, 0.0, 0.0]), [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    cara.orientar(0, 0);
    {
        let (mut ps, mut rs) = (vec![], vec![]); let rr = 0.05;
        for (cz, cy, a0) in [(pz - rr, py - rr, 0.0f32), (-(pz - rr), py - rr, 90.0), (-(pz - rr), -(py - rr), 180.0), (pz - rr, -(py - rr), 270.0)] {
            for k in 0..=4 { let a = (a0 + k as f32 * 22.5).to_radians(); ps.push(en([fx, cy + rr * a.sin(), cz + rr * a.cos()])); rs.push(crate::malla::rot(&hr, [0.0, a.sin(), a.cos()])); }
        }
        cab_g.tubo(&ps, &rs, 0.022, 6, true);
    }
    for sd in [-1.0f32, 1.0] {
        cab_g.cilindro_t(en([0.0, 0.02, (CABEZA[2] * 0.5 + 0.03) * sd]), 0.13, 0.13, 0.08, crate::malla::rot(&hr, [0.0, 0.0, 1.0]), 16, true);
        let luz = if flotando { &mut cab_l } else { &mut cab_g };
        luz.elipsoide(en([0.0, 0.02, (CABEZA[2] * 0.5 + 0.075) * sd]), [0.075, 0.075, 0.02], &hr, 12, 8);
    }
    cab_g.cilindro_t(en([0.0, CABEZA[1] * 0.5 + 0.1, 0.0]), 0.018, 0.014, 0.2, crate::malla::rot(&hr, [0.0, 1.0, 0.0]), 8, false);
    let bola = en([0.0, CABEZA[1] * 0.5 + 0.23, 0.0]);
    if flotando { cab_l.elipsoide(bola, [0.055, 0.055, 0.055], &ID3, 10, 8); } else { cab_g.elipsoide(bola, [0.055, 0.055, 0.055], &ID3, 10, 8); }
    ([blanco, cuerpo, gris, brillo], [cab_b, cab_g, cab_l], cara, brazos, hombros)
}
const TEX_GRUPO: [&str; 4] = ["plastico", "robot_cuerpo", "gris", "brillo"];
const TEX_CABEZA: [&str; 3] = ["plastico", "gris", "brillo"];
fn acab_de(tex: &str) -> Acab { if tex == "brillo" { Acab { unlit: 1, ..Default::default() } } else { Acab::default() } }

/// las caras de Dippy: un atlas de píxeles de 8x4 cuadros de 48x36 (herramientas/caras_pixel.py), cada expresión con su
/// animación (parpadeo, rebote, la boca que ríe, el signo de pregunta que sube y baja, los corazones que laten…) y, al
/// hablar, la boca que se abre con la voz
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Cara { Abierta, Apagada, Feliz, Risa, Confundida, Sorprendida, Neutral, Piensa, Triste, Guino, Corazones, Prende }
impl Cara {
    /// el cuadro del atlas a los `t` segundos de puesta la cara; `boca`: cuánto suena la voz ahora (0 = callado)
    pub fn cuadro(self, t: f32, boca: f32) -> usize {
        // (parpadea cada 3,4 s: medio cerrado, cerrado, medio)
        let parpadea = |base: usize| { let u = (t + 0.7) % 3.4; if u < 0.05 || (0.11..0.16).contains(&u) { 1 } else if u < 0.11 { 2 } else { base } };
        let alterna = |a: usize, b: usize, p: f32| if (t / p) as i32 % 2 == 0 { a } else { b };
        let habla = boca > 0.18; let mucho = boca > 0.5;
        match self {
            Cara::Abierta => if habla { if mucho { 15 } else { 16 } } else { parpadea(0) },
            Cara::Apagada => 3,
            Cara::Feliz => if habla { if mucho { 17 } else { 5 } } else { alterna(4, 5, 0.28) },
            Cara::Risa => alterna(6, 7, 0.13),
            Cara::Confundida => if habla { 23 } else { alterna(8, 9, 0.42) },
            Cara::Sorprendida => if t < 0.22 { 10 } else { 11 },
            Cara::Neutral => if habla { if mucho { 15 } else { 16 } } else { parpadea(12) },
            Cara::Piensa => if habla { 16 } else { alterna(13, 14, 0.9) },
            Cara::Triste => if habla { 16 } else { alterna(18, 19, 0.7) },
            Cara::Guino => 20,
            Cara::Corazones => alterna(21, 22, 0.3),
            Cara::Prende => [24, 25, 26, 27][((t / 0.16) as usize).min(3)],
        }
    }
}

/// el robot echado (apagado) en el mundo: piezas propias para poder sacarlas cuando se prende
fn robot(a: &mut Armado, f: &mut Vec<ItemDin>, caras: &[i64; 32]) -> Vec<ItemDin> {
    let (px, py) = ROBOT; let az = (-4.6 - py).atan2(0.4 - px).to_degrees();
    let r = rot_y(az); let t = w(px, py, 0.0); let e = ROBOT_ESC;
    let (g, c, mut cara, _, _) = robot_piezas(false); let mut v = vec![];
    let todos: Vec<(Constructor, &str)> = g.into_iter().zip(TEX_GRUPO).chain(c.into_iter().zip(TEX_CABEZA)).collect();
    for (mut k, tex) in todos { if k.i.is_empty() { continue; } k.escalar(0, [e; 3]); k.transformar(0, &r, t); let (m, mt) = a.pieza(&k, tex, acab_de(tex)); v.push(a.item(m, mt, mat::id())); }
    cara.escalar(0, [e; 3]); cara.transformar(0, &r, t); let m = a.malla(&cara); v.push(a.item(m, caras[Cara::Apagada.cuadro(0.0, 0.0)], mat::id()));
    sombra(a, f, px, py, 1.25 * e, 0.95 * e, az, 0.04, 0.55);
    v
}

/// Dippy flotando: los grupos en coordenadas locales (el cuerpo y la cabeza aparte, para inclinarla)
pub struct Dippy { cuerpo: Vec<ItemDin>, cabeza: Vec<ItemDin>, cara: ItemDin, caras: [i64; 32], brazos: [Vec<ItemDin>; 2], antebrazos: [ItemDin; 2], hombros: [(V3, V3); 2] }
fn dippy(a: &mut Armado, caras: [i64; 32]) -> Dippy {
    let (g, c, cara, br, hombros) = robot_piezas(true);
    let mut cuerpo = vec![]; let mut cabeza = vec![]; let mut brazos = [vec![], vec![]]; let mut ante = vec![];
    for (k, tex) in g.iter().zip(TEX_GRUPO) { if k.i.is_empty() { continue; } let (m, mt) = a.pieza(k, tex, acab_de(tex)); cuerpo.push(a.item(m, mt, mat::id())); }
    for (k, tex) in c.iter().zip(TEX_CABEZA) { if k.i.is_empty() { continue; } let (m, mt) = a.pieza(k, tex, acab_de(tex)); cabeza.push(a.item(m, mt, mat::id())); }
    for (i, par) in br.iter().enumerate() {
        for (k, tex) in par[..2].iter().zip(["plastico", "gris"]) { let (m, mt) = a.pieza(k, tex, Acab::default()); brazos[i].push(a.item(m, mt, mat::id())); }
        let (m, mt) = a.pieza(&par[2], "plastico", Acab::default()); ante.push(a.item(m, mt, mat::id()));
    }
    let m = a.malla(&cara); let antebrazos = [ante[0].clone(), ante[1].clone()];
    Dippy { cuerpo, cabeza, cara: a.item(m, caras[0], mat::id()), caras, brazos, antebrazos, hombros }
}
/// la pose de Dippy en cada cuadro: los brazos (cuánto adelante y cuánto al costado, grados; [izquierdo, derecho]), el
/// cuerpo inclinado adelante/atrás y de costado, la cabeza girada, ladeada y mirando abajo (+) o arriba (−) (grados);
/// estira: el estirón (+) o el aplastón (−) del cuerpo, con el volumen parejo; sube: cuánto sube o baja (m); codos:
/// cuánto se dobla cada codo (0 derecho; sólo para adentro, hasta ~150°); giros: cuánto gira el brazo sobre su largo
/// (la rotación del hombro: con 90° y el brazo al costado, el antebrazo se dobla para arriba, como al saludar)
#[derive(Clone, Copy, Default, Debug)]
pub struct Pose { pub brazos: [[f32; 2]; 2], pub cuerpo: [f32; 2], pub cabeza: [f32; 3], pub estira: f32, pub sube: f32, pub codos: [f32; 2], pub giros: [f32; 2] }
impl Dippy {
    /// pos: el centro del cuerpo (motor); yaw: hacia dónde mira (grados); cuadro: el cuadro del atlas de caras
    /// (Cara::cuadro); p: la pose (los brazos, el cuerpo y la cabeza)
    pub fn items(&self, pos: V3, yaw: f32, cuadro: usize, p: &Pose, out: &mut Vec<ItemDin>) {
        let e = ROBOT_ESC; let r = mulr(&mulr(&rot_y(yaw), &rot_z(-p.cuerpo[0])), &crate::malla::rot_x(p.cuerpo[1]));
        // (estirar y aplastar con el volumen parejo: alto × (1 + s), ancho ÷ √(1 + s); la cabeza la mitad)
        let sy = (1.0 + p.estira).clamp(0.6, 1.5); let sx = 1.0 / sy.sqrt(); let (hy, hx) = (1.0 + (sy - 1.0) * 0.5, 1.0 / (1.0 + (sy - 1.0) * 0.5).sqrt());
        let pos = [pos[0], pos[1] + p.sube, pos[2]];
        let mm = matriz(&r, [e * sx, e * sy, e * sx], pos);
        let cuello = add(pos, crate::malla::rot(&r, [0.0, 0.4 * e * sy, 0.0]));
        let rc = mulr(&mulr(&mulr(&r, &rot_y(p.cabeza[0])), &crate::malla::rot_x(p.cabeza[1])), &rot_z(-p.cabeza[2])); let mc = matriz(&rc, [e * hx, e * hy, e * hx], cuello);
        let esf = [pos[0], pos[1], pos[2], 1.2];
        for it in &self.cuerpo { let mut it = it.clone(); it.mm = mm; it.esf = esf; out.push(it); }
        for it in &self.cabeza { let mut it = it.clone(); it.mm = mc; it.esf = esf; out.push(it); }
        // (los brazos giran en el hombro: adelante alrededor del eje de costado, al costado alrededor del de adelante)
        for (i, b) in self.brazos.iter().enumerate() {
            let sd = if i == 0 { 1.0 } else { -1.0 };
            let ra = mulr(&r, &mulr(&rot_z(p.brazos[i][0]), &crate::malla::rot_x(sd * p.brazos[i][1])));
            let (h, co) = self.hombros[i]; let piv = add(pos, crate::malla::rot(&r, [h[0] * e * sx, h[1] * e * sy, h[2] * e * sx]));
            for it in b { let mut it = it.clone(); it.mm = matriz(&ra, [e; 3], piv); it.esf = esf; out.push(it); }
            // (el antebrazo: gira en el codo alrededor del eje de costado del brazo, hacia adelante del brazo)
            let codo = add(piv, crate::malla::rot(&ra, crate::malla::esc(co, e)));
            let rf = mulr(&ra, &mulr(&rot_y(sd * p.giros[i].clamp(-70.0, 95.0)), &rot_z(p.codos[i].clamp(0.0, 150.0))));
            let mut it = self.antebrazos[i].clone(); it.mm = matriz(&rf, [e; 3], codo); it.esf = esf; out.push(it);
        }
        let mut c = self.cara.clone(); c.mm = mc; c.esf = esf; c.mat = self.caras[cuadro.min(31)]; out.push(c);
    }
}

/// la tele que flota: marco blanco grueso con biseles, un filete cromado alrededor de la pantalla, parlante y botones
/// abajo, el aro cian que la sostiene en el aire, la pantalla transparente con barras de color y el cartel NO SIGNAL que
/// rebota (como el logo del DVD). Local: la pantalla mira a +x
fn tele(a: &mut Armado, f: &mut Vec<ItemDin>) -> (Vec<ItemDin>, f32, ItemDin) {
    let (x, y, _) = TELE; let az = (-3.0 - y).atan2(0.8 - x).to_degrees();
    let mut marco = Constructor::nuevo();
    marco.caja_redonda([0.0, 0.515, 0.0], [0.1, 0.09, 1.92], 0.04, 3, 1, &ID3, &|q| q);
    marco.caja_redonda([0.0, -0.52, 0.0], [0.11, 0.16, 1.92], 0.05, 3, 1, &ID3, &|q| q);
    for s in [-1.0f32, 1.0] { marco.caja_redonda([0.0, 0.0, 0.915 * s], [0.1, 1.12, 0.09], 0.04, 3, 1, &ID3, &|q| q); }
    marco.caja_redonda([-0.07, 0.0, 0.0], [0.05, 0.5, 0.7], 0.03, 3, 1, &ID3, &|q| q);
    let mut cromo = Constructor::nuevo();
    let (mut ps, mut rs) = (vec![], vec![]);
    let (y0, y1, z0) = (-0.435, 0.47, 0.865);
    for (p, r) in [([0.035, y1, z0], [0.0, 0.7, 0.7]), ([0.035, y1, -z0], [0.0, 0.7, -0.7]), ([0.035, y0, -z0], [0.0, -0.7, -0.7]), ([0.035, y0, z0], [0.0, -0.7, 0.7])] { ps.push(p); rs.push(r); }
    cromo.tubo(&ps, &rs, 0.014, 6, true);
    cromo.caja_redonda([0.06, -0.52, 0.15], [0.012, 0.06, 1.1], 0.006, 2, 1, &ID3, &|q| q);
    for z in [-0.6f32, -0.68, -0.76] { cromo.cilindro_t([0.06, -0.52, z], 0.022, 0.022, 0.02, [1.0, 0.0, 0.0], 10, true); }
    let mut brillo = Constructor::nuevo();
    brillo.elipsoide([0.06, -0.52, -0.86], [0.012, 0.012, 0.025], &ID3, 8, 6);
    let (mut ps, mut rs) = (vec![], vec![]);
    for k in 0..28 { let th = k as f32 / 28.0 * std::f32::consts::TAU; ps.push([0.0 + 0.3 * th.cos(), -0.82, 0.3 * th.sin()]); rs.push([th.cos(), 0.0, th.sin()]); }
    brillo.tubo(&ps, &rs, 0.03, 8, true);
    let mut pant = Constructor::nuevo();
    pant.quad([[0.0, y1, z0], [0.0, y1, -z0], [0.0, y0, -z0], [0.0, y0, z0]], [1.0, 0.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    pant.orientar(0, 0);
    let mut v = vec![];
    for (c, tex, ac) in [(&marco, "plastico", Acab::default()), (&cromo, "gris", Acab::default()), (&brillo, "brillo", Acab { unlit: 1, ..Default::default() }),
        (&pant, "tele_fondo", Acab { blend: 1, unlit: 1, ..Default::default() })] {
        let (m, t) = a.pieza(c, tex, ac); v.push(a.item(m, t, mat::id()));
    }
    let mut cart = Constructor::nuevo();
    cart.quad([[0.0, 0.14, 0.45], [0.0, 0.14, -0.45], [0.0, -0.14, -0.45], [0.0, -0.14, 0.45]], [1.0, 0.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    cart.orientar(0, 0);
    let (m, t) = a.pieza(&cart, "tele_cartel", Acab { blend: 1, unlit: 1, ..Default::default() });
    let _ = f;
    (v, az, a.item(m, t, mat::id()))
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
    // (medio píxel adentro de cada cuadro: con píxeles duros, el borde nunca toma el cuadro de al lado)
    let (iu, iv) = (0.5 / 384.0, 0.5 / 144.0);
    let caras: [i64; 32] = std::array::from_fn(|k| a.mat("robot_cara", Acab { unlit: 1, st: [0.125 - 2.0 * iu, 0.25 - 2.0 * iv, (k % 8) as f32 * 0.125 + iu, (k / 8) as f32 * 0.25 + iv], ..Default::default() }));
    let robot_echado = robot(a, f, &caras);
    let dippy = dippy(a, caras);
    // Tom de cuerpo entero (herramientas/tom_hoja.py: una hoja de 4 cuadros de la respiración hecha con IA): una lámina
    // parada a lo largo de la cama, de costado sobre el lado derecho mirando al sur (por donde pasa la cámara), la cabeza
    // en la almohada y el cuerpo apoyado en la cama. El atlas: 2x2 cuadros de 512x176
    let (ancho, alto) = TOM_LAMINA; let (tx, ty, th) = TOM_POS;
    let mut tq = Constructor::nuevo();
    tq.quad([w(tx, ty, th), w(tx + ancho, ty, th), w(tx + ancho, ty, th + alto), w(tx, ty, th + alto)], [0.0, 0.0, 1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
    let mt: [i64; 4] = std::array::from_fn(|k| a.mat("tom_cama", Acab { blend: 1, unlit: 1, c: [0.97, 0.95, 0.95, 1.0], st: [0.5, 0.5, (k % 2) as f32 * 0.5, (k / 2) as f32 * 0.5], ..Default::default() }));
    let mtom = a.malla(&tq); let tom = (a.item(mtom, mt[0], mat::id()), mt);
    let (tele, tele_az, cartel) = tele(a, f);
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
    let (cx, cy) = CAMA_POS; let (hx, hy) = (1.075 * CAMA_ESC[2] + 0.35, 0.9 * CAMA_ESC[0] + 0.35);
    let mut circulos = vec![(ROBOT.0, ROBOT.1, 0.8), (PUF.0, PUF.1, 0.95), (PLANTA.0, PLANTA.1, 0.65), (MESITA.0, MESITA.1, 0.65)];
    for g in MACETAS { let t = g.to_radians(); circulos.push((MACETA_R * t.cos(), MACETA_R * t.sin(), 0.62)); }
    // el cuadro: el marco de plástico (una caja redondeada finita), el frente con la selfie y el dorso de cartón, acostado
    // en la cama apenas torcido; los papeles: tres hojas un poco corridas sobre la mesa
    let mut marco = Constructor::nuevo(); marco.caja_redonda([0.0, 0.0, 0.0], [0.3, 0.022, 0.3], 0.01, 2, 1, &ID3, &|q| q);
    let mut frente = Constructor::nuevo(); frente.quad([[-0.15, 0.0115, 0.15], [0.15, 0.0115, 0.15], [0.15, 0.0115, -0.15], [-0.15, 0.0115, -0.15]], [0.0, 1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]); frente.orientar(0, 0);
    let mut dorso = Constructor::nuevo(); dorso.quad([[-0.15, -0.0115, -0.15], [0.15, -0.0115, -0.15], [0.15, -0.0115, 0.15], [-0.15, -0.0115, 0.15]], [0.0, -1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]); dorso.orientar(0, 0);
    // (acostado sobre la almohada, la foto para arriba, apenas levantado hacia el cuarto: se ve desde la entrada)
    let rc = mulr(&rot_y(-18.0), &crate::malla::rot_x(-38.0)); let pc = w(CUADRO_POS.0, CUADRO_POS.1, CUADRO_POS.2);
    let mut cuadro = vec![];
    // (la esfera de cada pieza, donde quedó en el mundo: si no, el motor la descarta por fuera de la vista)
    for (k, tex) in [(&marco, "plastico"), (&frente, "cuadro_frente"), (&dorso, "cuadro_dorso")] { let (m, t) = a.pieza(k, tex, Acab::default()); let mut it = a.item(m, t, matriz(&rc, [1.0; 3], pc)); it.esf = [pc[0], pc[1], pc[2], 0.25]; cuadro.push(it); }
    let mut hojas = Constructor::nuevo();
    for (k, (dx, dz, g)) in [(0.0f32, 0.0f32, 0.0f32), (0.02, 0.015, 9.0), (-0.015, 0.02, -7.0), (0.09, -0.04, 24.0)].iter().enumerate() {
        let h = 0.004 + 0.002 * k as f32; let r = rot_y(*g); let q = |x: f32, z: f32| add(crate::malla::rot(&r, [x, h, z]), [*dx, 0.0, *dz]);
        hojas.quad([q(-0.11, -0.15), q(0.11, -0.15), q(0.11, 0.15), q(-0.11, 0.15)], [0.0, 1.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    }
    hojas.orientar(0, 0);
    let pp = papeles_pos(); let (m, t) = a.pieza(&hojas, "nota", Acab::default());
    let mut papeles = vec![{ let mut it = a.item(m, t, matriz(&rot_y(-PAPELES_POS.0 + 90.0), [1.0; 3], pp)); it.esf = [pp[0], pp[1], pp[2], 0.3]; it }];
    // (debajo, una carpeta de cartón marrón: las hojas claras sobre la mesa blanca casi no se veían)
    let mut carpeta = Constructor::nuevo(); let rc = rot_y(-5.0); let q = |x: f32, z: f32| crate::malla::rot(&rc, [x, 0.001, z]);
    carpeta.quad([q(-0.18, -0.22), q(0.18, -0.22), q(0.18, 0.22), q(-0.18, 0.22)], [0.0, 1.0, 0.0], [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]]); carpeta.orientar(0, 0);
    let (m, t) = a.pieza(&carpeta, "cuadro_dorso", Acab::default());
    papeles.push({ let mut it = a.item(m, t, matriz(&rot_y(-PAPELES_POS.0 + 90.0), [1.0; 3], pp)); it.esf = [pp[0], pp[1], pp[2], 0.3]; it });
    let mut q = Constructor::nuevo(); q.quad([[-0.5, -0.5, 0.0], [0.5, -0.5, 0.0], [0.5, 0.5, 0.0], [-0.5, 0.5, 0.0]], [0.0, 0.0, 1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
    let (m, t) = a.pieza(&q, "destello", Acab { blend: 1, unlit: 1, c: [0.8, 0.97, 1.0, 0.85], ..Default::default() }); let destello = a.item(m, t, mat::id());
    Interior { cuadro, papeles, destello, robot_echado, dippy, tom, tele, cartel, tele_az, burbuja, circulos, cajas: vec![(cx - hx, cx + hx, cy - hy, cy + hy)], mesa: (MESA.0 - 0.35, MESA.1 + 0.35, MESA.2 - 2.0, MESA.3 + 2.0) }
}

impl Interior {
    /// el cuadro y los papeles (si todavía están) y el destello que late sobre lo que hay que buscar
    pub fn objetos(&self, t: f32, ojo: V3, cuadro: bool, papeles: bool, brillo: Option<V3>, out: &mut Vec<ItemDin>) {
        if cuadro { out.extend(self.cuadro.iter().cloned()); }
        if papeles { out.extend(self.papeles.iter().cloned()); }
        if let Some(p) = brillo {
            let fz = crate::malla::norm([ojo[0] - p[0], ojo[1] - p[1], ojo[2] - p[2]]);
            let rx = crate::malla::norm(crate::malla::cruz([0.0, 1.0, 0.0], fz)); let uy = crate::malla::cruz(fz, rx);
            let rr = [[rx[0], uy[0], fz[0]], [rx[1], uy[1], fz[1]], [rx[2], uy[2], fz[2]]];
            let s = 0.55 + 0.12 * (t * 3.0).sin(); let p = [p[0], p[1] + 0.12, p[2]];
            let mut b = self.destello.clone(); b.mm = matriz(&rr, [s, s, s], p); b.esf = [p[0], p[1], p[2], s]; out.push(b);
        }
    }
    /// lo que cambia en cada cuadro: la tele sube y baja (y se mece) con su cartel que rebota y las burbujas suben
    /// tom: qué cuadro de Tom acostado (None: no está); echado: si el robot sigue apagado en el piso
    pub fn items(&self, t: f32, ojo: V3, tom: Option<usize>, echado: bool, out: &mut Vec<ItemDin>) {
        if let Some(k) = tom { let mut it = self.tom.0.clone(); it.mat = self.tom.1[k.min(3)]; out.push(it); }
        if echado { out.extend(self.robot_echado.iter().cloned()); }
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
        // el cartel NO SIGNAL rebota por la pantalla (ondas triangulares en los dos ejes, con velocidades distintas)
        let tri = |u: f32| 2.0 * (u.fract() - 0.5).abs();
        let (bz, by) = (-0.41 + 0.82 * tri(t * 0.11 + 0.3), -0.29 + 0.5 * tri(t * 0.135));
        let rr = mulr(&rot_y(az), &rot_z(1.5 * (t * 0.9).sin()));
        let q = crate::malla::rot(&rr, [0.006 * TELE_ESC, by * TELE_ESC, bz * TELE_ESC]);
        let pc = [pos[0] + q[0], pos[1] + q[1], pos[2] + q[2]];
        let mut c = self.cartel.clone(); c.mm = matriz(&rr, [TELE_ESC; 3], pc); c.esf = [pc[0], pc[1], pc[2], 0.5]; out.push(c);
    }
}
