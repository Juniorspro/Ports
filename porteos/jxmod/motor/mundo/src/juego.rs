//! Domo Aero: un domo grande de vidrio celeste (Frutiger Aero) en un campo de pasto con bosquecitos, con dos aberturas en
//! arco enfrentadas (izquierda y derecha) y caminos de piedras blancas que salen de cada una. Adentro (decor.rs): la cama
//! contra la pared, el robot echado, la tele que flota, la mesa curva y las macetas. Afuera (campo.rs): árboles, arbustos
//! y matas procedurales, de lejos en carteles que miran al jugador. Se aparece adentro.
//! El vidrio tiene dos caras: desde adentro es esmerilado (lo de afuera ya viene desenfocado en su textura) y desde
//! afuera es casi transparente; el juego elige cuál según dónde está el jugador.
//! Coordenadas: el plano del mapa es (x, y) con y = -z del motor (Y arriba). El juego no sabe de Android: la app
//! (app.rs) y las pruebas (examples/foto.rs) le pasan los dedos y el tiempo, y le piden el cuadro y el HUD.
use crate::hud::{self, Col, TEX_HUD, TEX_LETRAS};
use crate::malla::{add, norm, rot_y, Constructor, V3};
use jxmotor::escena::*;
use jxmotor::mat;
use std::collections::HashMap;
use std::f32::consts::{FRAC_PI_2, PI, TAU};

/// del plano del mapa (x, y, alto) al motor (x, alto, -y)
pub fn w(x: f32, y: f32, h: f32) -> V3 { [x, h, -y] }
fn wv(p: V3) -> V3 { w(p[0], p[1], p[2]) }
fn lin(c: f32) -> f32 { if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) } }
fn lin3(c: [f32; 3]) -> [f32; 3] { c.map(lin) }

const FOV: f32 = 66.0;
const EXPO: f32 = 0.6;
/// el domo: radio, la pared recta de abajo y el largo de la base a la punta por la superficie (igual que aero.py)
pub const R: f32 = 10.0;
pub const FALDA: f32 = 0.8;
const LARGO: f32 = FALDA + R * FRAC_PI_2;
/// los arcos: medio ancho y el alto de los lados rectos (arriba, medio círculo: la punta a 5 m)
pub const ARCO_MA: f32 = 1.8;
const ARCO_RECTO: f32 = 3.2;
/// hacia dónde miran los arcos (azimut en el plano): derecha (+x) e izquierda (-x)
const PUERTAS: [f32; 2] = [0.0, PI];
/// el sol (más bajo que en la foto, para que las cosas tengan volumen) y el color de la bruma del horizonte
const SOL: V3 = [0.386, 0.848, 0.363];
const HORIZONTE: [f32; 3] = [0.779, 0.846, 0.898];
/// el vidrio va en gajos (se ordenan de atrás para adelante desde afuera)
const GAJOS: usize = 8;
const COLS: usize = 96;
const FILAS: usize = 28;
/// el pasto: lado del cuadrado de alrededor del domo (hecho con un aro, sin rendijas) y metros por vuelta de textura
const PASTO_Q: f32 = 40.0;
const PASTO_M: f32 = 5.0;

macro_rules! activo { ($n:literal) => { ($n, include_bytes!(concat!("../activos/", $n, ".png")) as &[u8]) } }
static ACTIVOS: [(&str, &[u8]); 51] = [
    activo!("piso"), activo!("vidrio_adentro"), activo!("vidrio_afuera"), activo!("costilla"), activo!("pasto"), activo!("sombra_cama"), activo!("hud"),
    activo!("acolchado"), activo!("almohada"), activo!("colchon"), activo!("base_cama"), activo!("alfombra"), activo!("plastico"), activo!("gris"),
    activo!("robot_cuerpo"), activo!("robot_cara"), activo!("brillo"), activo!("orbe"), activo!("sombra_redonda"), activo!("tele_fondo"), activo!("tele_cartel"), activo!("cabecera"), activo!("manta"),
    activo!("hojas"), activo!("corteza"), activo!("mata"), activo!("arbol_a_lejos"), activo!("arbol_b_lejos"), activo!("arbusto_lejos"), activo!("burbuja"), activo!("mano_0"), activo!("mano_1"), activo!("mano_2"), activo!("mano_3"), activo!("mano_4"), activo!("mano_5"), activo!("mano_6"), activo!("letras"),
    ("px:mano_ps1_0", include_bytes!("../activos/mano_ps1_0.png")), ("px:mano_ps1_1", include_bytes!("../activos/mano_ps1_1.png")), ("px:mano_ps1_2", include_bytes!("../activos/mano_ps1_2.png")),
    ("px:mano_ps1_3", include_bytes!("../activos/mano_ps1_3.png")), ("px:mano_ps1_4", include_bytes!("../activos/mano_ps1_4.png")), ("px:mano_ps1_5", include_bytes!("../activos/mano_ps1_5.png")), ("px:mano_ps1_6", include_bytes!("../activos/mano_ps1_6.png")),
    ("c0", include_bytes!("../activos/cielo_0.png")), ("c1", include_bytes!("../activos/cielo_1.png")), ("c2", include_bytes!("../activos/cielo_2.png")),
    ("c3", include_bytes!("../activos/cielo_3.png")), ("c4", include_bytes!("../activos/cielo_4.png")), ("c5", include_bytes!("../activos/cielo_5.png")),
];
/// las plantas procedurales (herramientas/deco.py) y la medida de sus imágenes de lejos
static MALLAS: [(&str, &[u8]); 5] = [
    ("arbol_a_corteza", include_bytes!("../activos/arbol_a_corteza.bin")), ("arbol_a_hojas", include_bytes!("../activos/arbol_a_hojas.bin")),
    ("arbol_b_corteza", include_bytes!("../activos/arbol_b_corteza.bin")), ("arbol_b_hojas", include_bytes!("../activos/arbol_b_hojas.bin")),
    ("arbusto_hojas", include_bytes!("../activos/arbusto_hojas.bin")),
];
static LEJOS: &str = include_str!("../activos/lejos.txt");

/// cómo se ve un material: transparente, sin luz, recortado (hojas), hoja (la normal no se da vuelta), color y UV
#[derive(Clone, Copy, Debug)]
pub struct Acab { pub blend: u8, pub unlit: u8, pub cut: u8, pub fol: u8, pub c: [f32; 4], pub st: [f32; 4] }
impl Default for Acab { fn default() -> Self { Acab { blend: 0, unlit: 0, cut: 0, fol: 0, c: [1.0; 4], st: [1.0, 1.0, 0.0, 0.0] } } }

/// el armado de la escena: los datos, las texturas por nombre y las mallas y materiales con números que se dan solos
pub struct Armado {
    pub datos: Vec<u8>, pub texs: Vec<Tex>, pub mallas: Vec<Malla>, pub mats: Vec<Mat>,
    esf: HashMap<i64, [f32; 4]>, ni: HashMap<i64, u32>, sig_m: i64, sig_t: i64,
    /// lo fijo que comparte material se junta en una sola malla (un dibujo): por textura y acabado
    juntos: Vec<(String, &'static str, Acab, Constructor)>,
    /// el arbusto (lo usan las macetas de adentro y el campo)
    pub arbusto: Constructor,
}
impl Armado {
    pub fn tex(&self, n: &str) -> i64 { self.texs.iter().find(|t| t.n == n).map(|t| t.id).unwrap_or_else(|| panic!("falta la textura {n}")) }
    pub fn malla(&mut self, c: &Constructor) -> i64 {
        self.sig_m += 1; let id = self.sig_m;
        self.mallas.push(c.subir(id, &mut self.datos)); self.esf.insert(id, c.esfera()); self.ni.insert(id, c.i.len() as u32); id
    }
    pub fn mat(&mut self, tex: &str, a: Acab) -> i64 {
        self.sig_t += 1; let id = self.sig_t; let t = self.tex(tex);
        self.mats.push(Mat { pbr: [0.95, 0.0, 0.04], fol: a.fol, id, t2: -1, terr: None, c: a.c, st: a.st, t, blend: a.blend, cut: a.cut, unlit: a.unlit, add: 0, agua: 0, em: [0.0; 3], ti: [0.0; 12] });
        id
    }
    pub fn pieza(&mut self, c: &Constructor, tex: &str, a: Acab) -> (i64, i64) { (self.malla(c), self.mat(tex, a)) }
    pub fn item(&self, m: i64, mat: i64, mm: [f32; 16]) -> ItemDin { ItemDin { m, s0: 0, sn: self.ni[&m], mat, mm, esf: self.esf[&m], fl: 0, h: vec![] } }
    /// una malla que se va a rehacer en el juego (Motor::malla_rehacer): sólo el número
    pub fn reservar_malla(&mut self) -> i64 { self.sig_m += 1; self.sig_m }
    /// una pieza fija: se junta con las demás del mismo material
    pub fn fijo(&mut self, c: &Constructor, tex: &'static str, a: Acab) {
        let k = format!("{tex}|{a:?}");
        match self.juntos.iter_mut().find(|j| j.0 == k) {
            Some(j) => j.3.sumar(c, &crate::malla::ID3, [1.0; 3], [0.0; 3]),
            None => { let mut n = Constructor::nuevo(); n.sumar(c, &crate::malla::ID3, [1.0; 3], [0.0; 3]); self.juntos.push((k, tex, a, n)); }
        }
    }
    /// las piezas juntadas, a la lista de lo que se dibuja siempre
    pub fn soltar_fijos(&mut self, f: &mut Vec<ItemDin>) {
        for (_, tex, a, c) in std::mem::take(&mut self.juntos) { let (m, t) = self.pieza(&c, tex, a); f.push(self.item(m, t, mat::id())); }
    }
}

#[derive(Clone, Copy)]
struct Dedo { id: i32, palanca: bool, x0: f32, y0: f32, x: f32, y: f32 }

/// la medición: los FPS que se ven y los que daría la placa sin esperar a la pantalla
#[derive(Default)]
pub struct Medidor { cuadros: u32, t: f32, pub fps: f32, pub ms: f32, pub potencial: f32, pub dibujos: u32 }
impl Medidor {
    /// dt: tiempo real entre cuadros (s); trabajo_ms: lo que tardó el cuadro en CPU + GPU (con glFinish)
    pub fn medir(&mut self, dt: f32, trabajo_ms: f32) {
        self.cuadros += 1; self.t += dt;
        self.ms = if self.ms == 0.0 { trabajo_ms } else { self.ms * 0.9 + trabajo_ms * 0.1 };
        if self.t >= 0.5 { self.fps = self.cuadros as f32 / self.t; self.cuadros = 0; self.t = 0.0; self.potencial = 1000.0 / self.ms.max(0.01); }
    }
}

/// las opciones del motor para celulares muy viejos: Patata, sin sombras, sin retoque, sin reflejos y sin la resolución
/// adaptativa (dibuja directo en la pantalla, a resolución completa)
pub fn opciones() -> jxmotor::gl2::Opciones2 {
    // (con JXM_PATATA=1 el modo más flojo de todos, sin sombras; si no, Simple: el sol con su sombra cercana —una cascada de
    // 1024 que sigue al jugador, rehecha cada 2 cuadros—)
    let patata = std::env::var("JXM_PATATA").is_ok();
    jxmotor::gl2::Opciones2 { patata, simple: !patata, sombras: !patata, sombra_px: 1024, sombra_cada: 3, sombra_radio: 22.0, cascadas: 1,
        retoque: false, reflejo: false, reflejo_piso: false, adapta: false, turbo: false, aaa: false, rayos: false, hongo: 0, escala: 1.0, ..Default::default() }
}

/// el color de niebla que, después de la exposición y la curva del modo Patata, da `gamma` en pantalla (así el piso
/// lejano se funde justo con la bruma del horizonte del cielo)
fn niebla_para(gamma: [f32; 3], expo: f32) -> [f32; 3] {
    let aces = |x: f32| ((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)).clamp(0.0, 1.0);
    gamma.map(|g| {
        let obj = g * g; let (mut a, mut b) = (0.0f32, 16.0f32);
        for _ in 0..40 { let m = (a + b) * 0.5; if aces(m) < obj { a = m } else { b = m } }
        (a + b) * 0.5 / expo
    })
}

/// un punto del domo por sus parámetros: u = la vuelta (0..1), s = de la base (0) a la punta (1). Plano y normal
fn domo(u: f32, s: f32) -> (V3, V3) {
    let (sp, cp) = (u * TAU).sin_cos(); let t = s * LARGO;
    if t <= FALDA { return ([R * cp, R * sp, t], [cp, sp, 0.0]); }
    let (se, ce) = ((t - FALDA) / R).sin_cos();
    ([R * ce * cp, R * ce * sp, FALDA + R * se], [ce * cp, ce * sp, se])
}
fn s_de_elev(grados: f32) -> f32 { (FALDA + R * grados.to_radians()) / LARGO }
/// ¿el punto (del plano) cae en el hueco de un arco? (el arco es un túnel recto que atraviesa el domo)
fn en_arco(p: V3) -> bool {
    PUERTAS.iter().any(|&a| {
        let (s, c) = a.sin_cos(); let ad = p[0] * c + p[1] * s; let u = -p[0] * s + p[1] * c;
        ad > 0.0 && u.abs() < ARCO_MA && (p[2] < ARCO_RECTO || u * u + (p[2] - ARCO_RECTO).powi(2) < ARCO_MA * ARCO_MA)
    })
}
/// el punto del borde de un arco (u: al costado, h: alto) sobre la superficie del domo, y la normal del domo ahí
fn borde_arco(a: f32, u: f32, h: f32) -> (V3, V3) {
    let (s, c) = a.sin_cos(); let sobre = (h - FALDA).max(0.0);
    let ad = (R * R - u * u - sobre * sobre).max(0.0).sqrt();
    let p = [c * ad - s * u, s * ad + c * u, h];
    (p, norm([p[0], p[1], sobre]))
}
/// una celda de la grilla del vidrio: entera, nada (cae en un arco) o partida en cuatro cerca del borde de un arco
fn celda(c: &mut Constructor, u0: f32, u1: f32, s0: f32, s1: f32, prof: u32) {
    let mut dentro = 0;
    for a in 0..3 { for b in 0..3 { if en_arco(domo(u0 + (u1 - u0) * a as f32 * 0.5, s0 + (s1 - s0) * b as f32 * 0.5).0) { dentro += 1; } } }
    if dentro == 9 { return; }
    if dentro > 0 {
        if prof < 3 {
            let (um, sm) = ((u0 + u1) * 0.5, (s0 + s1) * 0.5);
            for (a, b, e, f) in [(u0, um, s0, sm), (um, u1, s0, sm), (u0, um, sm, s1), (um, u1, sm, s1)] { celda(c, a, b, e, f, prof + 1); }
            return;
        }
        if en_arco(domo((u0 + u1) * 0.5, (s0 + s1) * 0.5).0) { return; }
    }
    let k = c.p.len() as u32;
    for (u, s) in [(u0, s0), (u1, s0), (u1, s1), (u0, s1)] { let (p, n) = domo(u, s); c.p.push(wv(p)); c.n.push(wv(n)); c.uv.push([u, 1.0 - s]); }
    c.i.extend_from_slice(&[k, k + 1, k + 2, k, k + 2, k + 3]);
}

/// el estilo de la imagen: PS1 (240 líneas, vértices que tiemblan, textura afín, 15 bits con tramado), HD (directo,
/// a resolución completa) o VHS (el filtro dreamcore de Mundo Viejo). Se cambia tocando el contador de FPS
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Estilo { Sueno, Ps1, Hd, Vhs }
impl Estilo {
    pub fn siguiente(self) -> Estilo { match self { Estilo::Sueno => Estilo::Ps1, Estilo::Ps1 => Estilo::Hd, Estilo::Hd => Estilo::Vhs, Estilo::Vhs => Estilo::Sueno } }
    pub fn nombre(self) -> &'static str { match self { Estilo::Sueno => "SUENO", Estilo::Ps1 => "PS1", Estilo::Hd => "HD", Estilo::Vhs => "VHS" } }
    pub fn de(n: &str) -> Estilo { match n.to_ascii_lowercase().as_str() { "hd" => Estilo::Hd, "vhs" => Estilo::Vhs, "ps1" => Estilo::Ps1, _ => Estilo::Sueno } }
}

pub struct Juego {
    pub x: f32, pub y: f32, pub yaw: f32, pub pitch: f32,
    pub t: f32, paso: f32, dedos: Vec<Dedo>,
    /// mover y mirar desde un teclado o un mando (las pruebas): [costado, adelante] y grados por segundo
    pub teclas: [f32; 2], pub giro: [f32; 2],
    fijos: Vec<ItemDin>, adentro: Vec<ItemDin>, gajos: Vec<ItemDin>, vidrio: [i64; 2],
    /// sólo lo de afuera (sin el domo ni lo de adentro): para sacar la vista que se hornea en el vidrio esmerilado
    pub solo_afuera: bool,
    /// el campo visual vertical (grados) y si la imagen es cuadrada (para sacar las vistas de 360 grados)
    pub fov: f32,
    interior: crate::decor::Interior, campo: crate::campo::Campo,
    pub med: Medidor, pub placa: String,
    /// el estilo de la imagen (se cambia tocando el contador de FPS)
    pub estilo: Estilo,
    /// la mano en primera persona (imágenes: quieta, saluda, toca), la velocidad y el giro suavizados que la mueven y
    /// (la mano PS1: 128 px tramados)
    mano: [i64; 7], mano_ps1: [i64; 7], vel: f32, giro_v: f32,
    /// el objetivo de arriba a la derecha: cuándo apareció y cuándo se cumplió
    objetivo: Option<(f32, Option<f32>)>,
    /// la cinemática del principio (despertarse en la cama): cuánto va (None: terminada) y la altura del ojo
    pub cine: Option<f32>, alto_ojo: f32,
}

/// la cinemática del principio: acostado en la cama mirando el techo del domo con los ojos cerrados; los abre (un primer
/// intento, se cierran, se abren del todo), se sienta, gira hacia el cuarto y se para al lado de la cama. Cuadros clave:
/// tiempo, x, y, alto del ojo, yaw, pitch (entre clave y clave, curva suave)
const CINE: [(f32, f32, f32, f32, f32, f32); 7] = [(0.0, 0.0, 8.35, 1.18, -90.0, 82.0), (3.4, 0.0, 8.35, 1.18, -90.0, 80.0), (4.6, 0.06, 8.3, 1.2, -97.0, 71.0),
    (6.4, 0.0, 7.8, 1.42, -90.0, 8.0), (7.4, 0.25, 7.55, 1.44, -84.0, -4.0), (8.3, 0.95, 7.1, 1.46, -62.0, -6.0), (9.4, 1.95, 6.3, 1.7, -82.0, 0.0)];
pub const CINE_FIN: f32 = 9.6;
fn cine_pose(t: f32) -> (f32, f32, f32, f32, f32) {
    let k = CINE.iter().rposition(|c| c.0 <= t).unwrap_or(0);
    if k + 1 >= CINE.len() { let c = CINE[CINE.len() - 1]; return (c.1, c.2, c.3, c.4, c.5); }
    let (a, b) = (CINE[k], CINE[k + 1]); let u = ((t - a.0) / (b.0 - a.0)).clamp(0.0, 1.0); let u = u * u * (3.0 - 2.0 * u);
    let m = |p: f32, q: f32| p + (q - p) * u;
    (m(a.1, b.1), m(a.2, b.2), m(a.3, b.3), m(a.4, b.4), m(a.5, b.5))
}
/// los párpados (1: cerrados): cerrados al principio, un primer intento a medias, se cierran, se abren del todo, un parpadeo
fn parpado(t: f32) -> f32 {
    let e = |a: f32, b: f32| { let u = ((t - a) / (b - a)).clamp(0.0, 1.0); u * u * (3.0 - 2.0 * u) };
    let mut k = 1.0 - 0.55 * e(1.6, 2.3);
    k += 0.55 * e(2.4, 2.65); k -= e(2.9, 3.7);
    k += e(5.3, 5.42) - e(5.45, 5.65);
    k.clamp(0.0, 1.0)
}

impl Juego {
    /// arma el mundo: el juego y la escena para `Motor::cargar`
    pub fn nuevo() -> (Juego, Escena) {
        let mut a = Armado { datos: vec![], texs: vec![], mallas: vec![], mats: vec![], esf: HashMap::new(), ni: HashMap::new(), sig_m: 0, sig_t: 0, juntos: vec![], arbusto: Constructor::nuevo() };
        let mut caras = vec![]; let mut lado = 0; let mut sig = 0;
        for (n, b) in ACTIVOS.iter() {
            let (tw, th, px) = crate::png_rgba(b);
            while a.datos.len() % 4 != 0 { a.datos.push(0); }
            let o = a.datos.len(); a.datos.extend_from_slice(&px);
            if n.starts_with('c') && n.len() == 2 { caras.push(o); lado = tw; continue; }
            sig += 1; let id = if *n == "hud" { TEX_HUD } else if *n == "letras" { TEX_LETRAS } else { sig };
            a.texs.push(Tex { id, n: n.to_string(), w: tw, h: th, a: 1, o });
        }
        a.arbusto = Constructor::leer_jxm1(MALLAS[4].1);
        let mano = [0, 1, 2, 3, 4, 5, 6].map(|k| a.tex(&format!("mano_{k}"))); let mano_ps1 = [0, 1, 2, 3, 4, 5, 6].map(|k| a.tex(&format!("px:mano_ps1_{k}")));
        let mut fijos: Vec<ItemDin> = vec![];

        // el suelo: blanco sólo adentro del domo y pasto afuera. Anillos hasta 30 m, un aro cosido a un cuadrado de 80 m y
        // después una grilla (5 m hasta 120, 20 m hasta 240 y 80 m lejos), sin puntos sueltos en los bordes (sin rendijas)
        // y sin encimar suelos (la profundidad es de 16 bits). Piezas chicas cerca: la textura afín del estilo PS1 se
        // deforma más cuanto más grande es el triángulo. Todo antihorario visto de arriba (si no, Patata lo deja sin sol)
        let nd = 96usize;
        let anillo = |r: f32| -> Vec<(f32, f32)> { (0..=nd).map(|k| { let a = k as f32 / nd as f32 * TAU; (r * a.cos(), r * a.sin()) }).collect() };
        let vert = |c: &mut Constructor, p: (f32, f32), m: f32| -> u32 { let k = c.p.len() as u32; c.p.push(w(p.0, p.1, 0.0)); c.n.push([0.0, 1.0, 0.0]); c.uv.push([p.0 / m, p.1 / m]); k };
        let coser = |c: &mut Constructor, a: &[(f32, f32)], b: &[(f32, f32)], m: f32| {
            for k in 0..nd { let (i0, i1, i2, i3) = (vert(c, a[k], m), vert(c, b[k], m), vert(c, b[k + 1], m), vert(c, a[k + 1], m)); c.i.extend_from_slice(&[i0, i1, i2, i0, i2, i3]); }
        };
        let mut piso = Constructor::nuevo();
        let centro = vert(&mut piso, (0.0, 0.0), 3.0); let primero = anillo(R / 4.0);
        for k in 0..nd { let (a, b) = (vert(&mut piso, primero[k], 3.0), vert(&mut piso, primero[k + 1], 3.0)); piso.i.extend_from_slice(&[centro, a, b]); }
        for q in 1..4 { coser(&mut piso, &anillo(R * q as f32 / 4.0), &anillo(R * (q + 1) as f32 / 4.0), 3.0); }
        { let (m, t) = a.pieza(&piso, "piso", Acab::default()); fijos.push(a.item(m, t, mat::id())); }
        let mut pasto = Constructor::nuevo();
        let mut r0 = R; while r0 < 29.9 { let r1 = (r0 + 2.5).min(30.0); coser(&mut pasto, &anillo(r0), &anillo(r1), PASTO_M); r0 = r1; }
        let borde = anillo(30.0);
        let q = PASTO_Q; let paso_g = 5.0;
        let mut afuera: Vec<(f32, f32)> = vec![];
        let n_lado = (2.0 * q / paso_g) as i32;
        for k in 0..n_lado / 2 { afuera.push((q, k as f32 * paso_g)); }
        for k in 0..n_lado { afuera.push((q - k as f32 * paso_g, q)); }
        for k in 0..n_lado { afuera.push((-q, q - k as f32 * paso_g)); }
        for k in 0..n_lado { afuera.push((-q + k as f32 * paso_g, -q)); }
        for k in 0..n_lado / 2 { afuera.push((q, -q + k as f32 * paso_g)); }
        afuera.push((q, 0.0));
        let ang = |p: (f32, f32), ultimo: bool| if ultimo { TAU } else { let a = p.1.atan2(p.0); if a < 0.0 { a + TAU } else { a } };
        let (mut i, mut j) = (0usize, 0usize); let no = afuera.len() - 1;
        while i < nd || j < no {
            let ai = (i + 1) as f32 / nd as f32 * TAU; let aj = ang(afuera[(j + 1).min(no)], j + 1 == no);
            let (a, b, c) = if i < nd && (j == no || ai <= aj) { let t = (borde[i], borde[i + 1], afuera[j]); i += 1; t } else { let t = (borde[i], afuera[j + 1], afuera[j]); j += 1; t };
            let (ka, kb, kc) = (vert(&mut pasto, a, PASTO_M), vert(&mut pasto, b, PASTO_M), vert(&mut pasto, c, PASTO_M)); pasto.i.extend_from_slice(&[ka, kc, kb]);
        }
        let mut lx: Vec<f32> = vec![]; let mut v = -1600.0;
        while v < -240.0 { lx.push(v); v += 80.0; }
        while v < -120.0 { lx.push(v); v += 20.0; }
        while v < 120.0 { lx.push(v); v += paso_g; }
        while v < 240.0 { lx.push(v); v += 20.0; }
        while v <= 1600.0 { lx.push(v); v += 80.0; }
        for a in 0..lx.len() - 1 { for b in 0..lx.len() - 1 {
            let (x0, x1, y0, y1) = (lx[a], lx[a + 1], lx[b], lx[b + 1]);
            if x0 >= -q && x1 <= q && y0 >= -q && y1 <= q { continue; }
            let (u1, v1) = ((x1 - x0) / PASTO_M, (y1 - y0) / PASTO_M);
            pasto.quad([w(x0, y0, 0.0), w(x1, y0, 0.0), w(x1, y1, 0.0), w(x0, y1, 0.0)], [0.0, 1.0, 0.0], [[0.0, 0.0], [u1, 0.0], [u1, v1], [0.0, v1]]);
        } }
        { let (m, t) = a.pieza(&pasto, "pasto", Acab::default()); let mut it = a.item(m, t, mat::id()); it.esf = [0.0, 0.0, 0.0, 2300.0]; fijos.push(it); }

        // el vidrio: la grilla del domo sin los huecos de los arcos, en gajos (cada uno un tramo de índices)
        let mut vid = Constructor::nuevo(); let mut tramos = vec![];
        for g in 0..GAJOS {
            let (i0, k0) = (vid.i.len(), vid.p.len());
            for j in g * COLS / GAJOS..(g + 1) * COLS / GAJOS { for i in 0..FILAS {
                celda(&mut vid, j as f32 / COLS as f32, (j + 1) as f32 / COLS as f32, i as f32 / FILAS as f32, (i + 1) as f32 / FILAS as f32, 0);
            } }
            let mut parte = Constructor::nuevo(); parte.p = vid.p[k0..].to_vec();
            tramos.push((i0 as u32, (vid.i.len() - i0) as u32, parte.esfera()));
        }
        let m_vid = a.malla(&vid);
        let vidrio = [a.mat("vidrio_adentro", Acab { blend: 1, unlit: 1, ..Default::default() }), a.mat("vidrio_afuera", Acab { blend: 1, unlit: 1, st: [4.0, 1.0, 0.0, 0.0], ..Default::default() })];
        let gajos: Vec<ItemDin> = tramos.iter().map(|&(s0, sn, e)| ItemDin { m: m_vid, s0, sn, mat: vidrio[0], mm: mat::id(), esf: e, fl: 0, h: vec![] }).collect();

        // los nervios de vidrio grueso: 12 de la base al anillo, 6 del anillo a la tapa, los dos anillos, la base y los
        // bordes de los arcos con sus pies
        let mut ner = Constructor::nuevo();
        let (s_anillo, s_tapa) = (s_de_elev(38.0), s_de_elev(78.0));
        let meridiano = |ner: &mut Constructor, u: f32, sa: f32, sb: f32, r: f32| {
            let n = 36; let (mut ps, mut rs) = (vec![], vec![]);
            for k in 0..=n { let (p, nn) = domo(u, sa + (sb - sa) * k as f32 / n as f32); ps.push(wv(p)); rs.push(wv(nn)); }
            ner.tubo(&ps, &rs, r, 10, false);
        };
        for k in 0..12 { meridiano(&mut ner, (15.0 + 30.0 * k as f32) / 360.0, 0.0, s_anillo, 0.13); }
        for k in 0..6 { meridiano(&mut ner, (15.0 + 60.0 * k as f32) / 360.0, s_anillo, s_tapa, 0.12); }
        for (s, r) in [(s_anillo, 0.16f32), (s_tapa, 0.14)] {
            let n = 96; let (mut ps, mut rs) = (vec![], vec![]);
            for k in 0..n { let (p, nn) = domo(k as f32 / n as f32, s); ps.push(wv(p)); rs.push(wv(nn)); }
            ner.tubo(&ps, &rs, r, 10, true);
        }
        let d = ((ARCO_MA + 0.25) / R).asin();
        for (a, b) in [(PUERTAS[0] + d, PUERTAS[1] - d), (PUERTAS[1] + d, PUERTAS[0] + TAU - d)] {
            let n = 48; let (mut ps, mut rs) = (vec![], vec![]);
            for k in 0..=n { let f = a + (b - a) * k as f32 / n as f32; let (s, c) = f.sin_cos(); ps.push(w(R * c, R * s, 0.14)); rs.push(w(c, s, 0.0)); }
            ner.tubo(&ps, &rs, 0.17, 10, false);
        }
        for &a in PUERTAS.iter() {
            let (mut ps, mut rs) = (vec![], vec![]);
            let mut pon = |u: f32, h: f32| { let (p, n) = borde_arco(a, u, h); ps.push(wv(p)); rs.push(wv(n)); };
            for k in 0..=12 { pon(-ARCO_MA, ARCO_RECTO * k as f32 / 12.0); }
            for k in 1..28 { let th = PI - PI * k as f32 / 28.0; pon(ARCO_MA * th.cos(), ARCO_RECTO + ARCO_MA * th.sin()); }
            for k in (0..=12).rev() { pon(ARCO_MA, ARCO_RECTO * k as f32 / 12.0); }
            ner.tubo(&ps, &rs, 0.2, 12, false);
            for u in [-ARCO_MA, ARCO_MA] {
                let (p, _) = borde_arco(a, u, 0.0);
                ner.caja_redonda(w(p[0], p[1], 0.17), [0.62, 0.34, 0.62], 0.12, 3, 1, &rot_y(a.to_degrees()), &|q| q);
            }
        }
        // (los nervios no tiran sombra: cruzarían todo el piso con rayas)
        let nervios = { let (m, t) = a.pieza(&ner, "costilla", Acab::default()); let mut it = a.item(m, t, mat::id()); it.fl = FL_SIN_SOMBRA; it };

        // adentro y afuera
        // (lo de adentro aparte: para hornear el vidrio se saca una vista de 360 grados sólo de lo de afuera)
        a.soltar_fijos(&mut fijos);
        let mut adentro: Vec<ItemDin> = vec![nervios];
        let interior = crate::decor::armar(&mut a, &mut adentro);
        a.soltar_fijos(&mut adentro);
        let campo = crate::campo::armar(&mut a, &mut fijos, LEJOS, &MALLAS);
        a.soltar_fijos(&mut fijos);
        // (el piso, el pasto y las piedras no tiran sombra: la pasada de sombras no los vuelve a dibujar)
        for it in fijos.iter_mut() { it.fl |= FL_SIN_SOMBRA; }
        // el cielo: el cubemap (los colores de abajo sólo se usan para el ambiente)
        let cielo = Cielo { top: [0.30, 0.55, 0.85], mid: HORIZONTE, bot: [0.93, 0.95, 0.97], exp: [0.8, 1.0], tinte: [1.0; 3], dia: 1.0, k: 1.0, cubo: 1, caras: Some(Caras { l: lado, o: caras }) };
        let cab = Cabecera { mapa: "domo".into(), w: 0, h: 0, cam: None, luz: None, mallas: a.mallas, mats: a.mats, texs: a.texs, lms: vec![], items: vec![], agua: None, cielo: Some(cielo) };
        let j = Juego { x: 0.4, y: -4.6, yaw: 92.0, pitch: -4.0, t: 0.0, paso: 0.0, dedos: vec![], teclas: [0.0; 2], giro: [0.0; 2],
            fijos, adentro, gajos, vidrio, solo_afuera: false, fov: FOV, mano, mano_ps1, vel: 0.0, giro_v: 0.0, objetivo: None, cine: Some(0.0), alto_ojo: 1.7, interior, campo, med: Medidor::default(), placa: String::new(), estilo: Estilo::Sueno };
        (j, Escena { c: cab, datos: a.datos })
    }

    /// las mallas que hay que rehacer antes de dibujar (los carteles de lejos, cuando el jugador se movió)
    pub fn vivas(&self) -> Vec<(Malla, Vec<u8>)> { self.campo.carteles(self.x, self.y) }

    /// muestra el objetivo como si recién terminara la cinemática (las pruebas, que la saltean)
    pub fn empezar_objetivo(&mut self) { self.objetivo = Some((self.t - 2.0, None)); }

    pub fn adentro(&self) -> bool { self.x * self.x + self.y * self.y < R * R }

    // ---- el tacto: mitad izquierda = joystick (aparece donde se apoya el dedo), el resto = mirar
    pub fn dedo_abajo(&mut self, id: i32, x: f32, y: f32, ancho: f32) {
        if self.cine.is_some() { self.cine = Some(CINE_FIN); return; }
        if x < ancho * 0.32 && y < ancho * 0.05 { self.estilo = self.estilo.siguiente(); return; }
        let palanca = x < ancho * 0.45 && !self.dedos.iter().any(|d| d.palanca);
        self.dedos.retain(|d| d.id != id);
        self.dedos.push(Dedo { id, palanca, x0: x, y0: y, x, y });
    }
    pub fn dedo_mueve(&mut self, id: i32, x: f32, y: f32, alto: f32) {
        if let Some(d) = self.dedos.iter_mut().find(|d| d.id == id) {
            if !d.palanca {
                self.yaw -= (x - d.x) / alto * 110.0;
                self.pitch = (self.pitch - (y - d.y) / alto * 80.0).clamp(-85.0, 85.0);
            }
            d.x = x; d.y = y;
        }
    }
    pub fn dedo_arriba(&mut self, id: i32) { self.dedos.retain(|d| d.id != id); }
    pub fn dedos_fuera(&mut self) { self.dedos.clear(); }

    fn palanca(&self, alto: f32) -> Option<(f32, f32, f32, f32)> {
        let r = alto * 0.13;
        self.dedos.iter().find(|d| d.palanca).map(|d| {
            let (mut dx, mut dy) = ((d.x - d.x0) / r, (d.y - d.y0) / r); let l = (dx * dx + dy * dy).sqrt();
            if l > 1.0 { dx /= l; dy /= l; }
            (d.x0, d.y0, dx, dy)
        })
    }

    /// un paso de la simulación
    pub fn paso(&mut self, dt: f32, _ancho: f32, alto: f32) {
        let dt = dt.min(0.1); self.t += dt; let (x0, y0, yaw0) = (self.x, self.y, self.yaw);
        if let Some(c) = self.cine {
            let c = c + dt; let (x, y, h, yaw, pitch) = cine_pose(c);
            self.x = x; self.y = y; self.alto_ojo = h; self.yaw = yaw; self.pitch = pitch;
            self.cine = if c >= CINE_FIN { self.alto_ojo = 1.7; self.objetivo = Some((self.t + 0.6, None)); None } else { Some(c) };
            self.dedos.clear(); return;
        }
        let (mut fx, mut fy) = (self.teclas[0], self.teclas[1]);
        let mut corre = false;
        if let Some((_, _, dx, dy)) = self.palanca(alto) {
            fx += dx; fy -= dy;
            if let Some(d) = self.dedos.iter().find(|d| d.palanca) { let r = alto * 0.13; corre = ((d.x - d.x0).powi(2) + (d.y - d.y0).powi(2)).sqrt() > r * 1.25; }
        }
        self.yaw += self.giro[0] * dt; self.pitch = (self.pitch + self.giro[1] * dt).clamp(-85.0, 85.0);
        let mag = (fx * fx + fy * fy).sqrt(); if mag > 1.0 { fx /= mag; fy /= mag; }
        let v = 4.0 * if corre { 1.7 } else { 1.0 };
        let (s, c) = self.yaw.to_radians().sin_cos();
        self.x += (c * fy + s * fx) * v * dt; self.y += (s * fy - c * fx) * v * dt;
        self.chocar();
        self.x = self.x.clamp(-600.0, 600.0); self.y = self.y.clamp(-600.0, 600.0);
        if mag > 0.05 { self.paso += dt * v * 2.2; }
        // (para la mano: la velocidad y el giro de verdad, suavizados)
        let k = (dt * 8.0).min(1.0);
        self.vel += (((self.x - x0).powi(2) + (self.y - y0).powi(2)).sqrt() / dt.max(1e-3) - self.vel) * k;
        self.giro_v += ((self.yaw - yaw0) / dt.max(1e-3) - self.giro_v) * k;
        // el objetivo: se cumple al salir del domo
        if let Some((t0, None)) = self.objetivo { if (self.x * self.x + self.y * self.y).sqrt() > R + 1.0 { self.objetivo = Some((t0, Some(self.t))); } }
    }

    fn chocar(&mut self) {
        let (mut x, mut y) = (self.x, self.y);
        // la pared del domo: sólo se cruza por los arcos
        let r = (x * x + y * y).sqrt(); let banda = 0.45;
        if r > 0.01 && (r - R).abs() < banda {
            let por_arco = PUERTAS.iter().any(|&a| { let (s, c) = a.sin_cos(); x * c + y * s > 0.0 && (-x * s + y * c).abs() < ARCO_MA - 0.35 });
            if !por_arco { let nr = if r < R { R - banda } else { R + banda }; x *= nr / r; y *= nr / r; }
        }
        // la cama (cajas), el robot, las macetas y los troncos (círculos) y la mesa curva (un tramo de anillo)
        for &(x0, x1, y0, y1) in &self.interior.cajas {
            if x > x0 && x < x1 && y > y0 && y < y1 {
                let (dl, dr, dd, du) = (x - x0, x1 - x, y - y0, y1 - y); let mn = dl.min(dr).min(dd).min(du);
                if mn == dl { x = x0 } else if mn == dr { x = x1 } else if mn == dd { y = y0 } else { y = y1 }
            }
        }
        for &(cx, cy, r) in self.interior.circulos.iter().chain(self.campo.troncos.iter()) {
            let (dx, dy) = (x - cx, y - cy); let d = (dx * dx + dy * dy).sqrt();
            if d < r && d > 0.001 { x = cx + dx / d * r; y = cy + dy / d * r; }
        }
        let (ri, ro, g0, g1) = self.interior.mesa; let rr = (x * x + y * y).sqrt(); let g = y.atan2(x).to_degrees();
        if rr > ri && rr < ro && g > g0 && g < g1 { x *= ri / rr; y *= ri / rr; }
        self.x = x; self.y = y;
    }

    pub fn ojo(&self) -> V3 { w(self.x, self.y, self.alto_ojo + if self.cine.is_some() { 0.0 } else { (self.paso * 2.0).sin() * 0.035 }) }

    /// el cuadro para `Motor::poner_cuadro`
    pub fn cuadro(&self, ancho: f32, alto: f32) -> Cuadro {
        let ojo = self.ojo(); let (sy, cy) = self.yaw.to_radians().sin_cos(); let (sp, cp) = self.pitch.to_radians().sin_cos();
        let fr = [cp * cy, sp, -cp * sy];
        let vista = mat::mirar(ojo, add(ojo, fr), [0.0, 1.0, 0.0]);
        let t = 1.0 / (self.fov.to_radians() / 2.0).tan(); let asp = ancho / alto.max(1.0); let (n, f) = (0.1f32, 1500.0f32);
        let mut pr = [0.0; 16]; pr[0] = t / asp; pr[5] = t; pr[10] = (f + n) / (n - f); pr[11] = -1.0; pr[14] = 2.0 * f * n / (n - f);
        let vp = mat::mul(&pr, &vista);
        // (principal cálida y relleno frío en relación ~3:1; adentro el vidrio filtra un poco el sol)
        // (Sueño: luz más blanda y niebla espesa, como Lucid Blocks)
        let sueno = self.estilo == Estilo::Sueno;
        let k_sol = if self.adentro() { 0.78 } else { 1.0 } * if sueno { 0.72 } else { 1.0 };
        let luz = Luz { sol: norm(SOL), sol_c: lin3([1.0, 0.93, 0.82]).map(|x| x * 2.05 * k_sol), amb_s: lin3([0.58, 0.74, 1.0]).map(|x| x * if sueno { 1.15 } else { 0.95 }),
            amb_g: lin3([0.86, 0.84, 0.78]).map(|x| x * 0.7), nie: Niebla { c: niebla_para(HORIZONTE, EXPO).map(|x| x * if sueno { 0.82 } else { 1.0 }), a: if sueno { 6.0 } else { 60.0 }, b: if sueno { 75.0 } else { 600.0 }, m: 1.0, s: [0.0; 3] }, expo: EXPO * if sueno { 0.8 } else { 1.0 } };
        let mut items = self.fijos.clone();
        if !self.solo_afuera {
            items.extend(self.adentro.iter().cloned());
            // el vidrio: esmerilado si estás adentro, casi transparente si estás afuera
            let mt = self.vidrio[if self.adentro() { 0 } else { 1 }];
            for g in &self.gajos { let mut g = g.clone(); g.mat = mt; items.push(g); }
            self.interior.items(self.t, ojo, &mut items);
        }
        self.campo.items(self.x, self.y, &mut items);
        Cuadro { vp, pos: ojo, luz, agua_y: None, suelo_y: None, tiempo: self.t, luces: vec![], esp: vec![], items, efectos: vec![] }
    }

    /// el HUD: FPS arriba a la izquierda, el joystick y la ayuda de los controles
    pub fn hud(&self, ancho: f32, alto: f32) -> Vec<(i64, Vec<f32>)> {
        let mut v: Vec<f32> = Vec::with_capacity(8192);
        if let Some(c) = self.cine {
            let k = alto / 720.0; let p = parpado(c) * alto * 0.5;
            let barras = alto * 0.11 * (1.0 - ((c - CINE_FIN + 1.0) / 1.0).clamp(0.0, 1.0));
            hud::rect(&mut v, 0.0, 0.0, ancho, p.max(barras), [0.0, 0.0, 0.0, 1.0]);
            hud::rect(&mut v, 0.0, alto - p.max(barras), ancho, p.max(barras), [0.0, 0.0, 0.0, 1.0]);
            let s = "TOCA PARA SALTAR"; let tt = 16.0 * k;
            hud::texto(&mut v, ancho - hud::ancho(tt, s) - 24.0 * k, alto - barras * 0.5 - tt * 0.5, tt, [1.0, 1.0, 1.0, 0.55], s);
            return vec![(TEX_HUD, v)];
        }
        let k = alto / 720.0; let blanco: Col = [1.0, 1.0, 1.0, 0.95];
        let m = &self.med;
        let linea = format!("{:.0} FPS   POTENCIAL {:.0} FPS   {:.2} MS", m.fps, m.potencial, m.ms);
        let x0 = 18.0 * k; let y0 = 14.0 * k; let t = 22.0 * k;
        hud::rect(&mut v, x0 - 8.0 * k, y0 - 6.0 * k, hud::ancho(t, &linea) + 16.0 * k, t + 34.0 * k, [0.05, 0.22, 0.40, 0.30]);
        hud::texto_sombra(&mut v, x0, y0, t, blanco, &linea);
        let sub = format!("DOMO AERO BETA  ESTILO {} (TOCA)  {}", self.estilo.nombre(), self.placa.to_uppercase());
        hud::texto(&mut v, x0, y0 + t + 4.0 * k, 16.0 * k, [1.0, 1.0, 1.0, 0.75], &sub[..sub.len().min(60)]);
        // el joystick: donde está el dedo, o el lugar de siempre (tenue) si no se toca
        let r = alto * 0.13;
        match self.palanca(alto) {
            Some((cx, cy, dx, dy)) => {
                hud::disco(&mut v, cx, cy, r, [0.10, 0.35, 0.60, 0.22]); hud::anillo(&mut v, cx, cy, r, 3.0 * k, [1.0, 1.0, 1.0, 0.6]);
                hud::disco(&mut v, cx + dx * r, cy + dy * r, r * 0.42, [1.0, 1.0, 1.0, 0.78]);
            }
            None => {
                let (cx, cy) = (ancho * 0.12, alto * 0.74);
                hud::disco(&mut v, cx, cy, r, [0.10, 0.35, 0.60, 0.14]); hud::anillo(&mut v, cx, cy, r, 2.5 * k, [1.0, 1.0, 1.0, 0.4]);
                hud::disco(&mut v, cx, cy, r * 0.42, [1.0, 1.0, 1.0, 0.4]);
                hud::texto_sombra(&mut v, cx - hud::ancho(20.0 * k, "MOVER") / 2.0, cy + r + 10.0 * k, 20.0 * k, [1.0, 1.0, 1.0, 0.8], "MOVER");
            }
        }
        if !self.dedos.iter().any(|d| !d.palanca) {
            let s = "ARRASTRA PARA MIRAR"; let tt = 20.0 * k;
            hud::texto_sombra(&mut v, ancho * 0.78 - hud::ancho(tt, s) / 2.0, alto * 0.74 + r + 10.0 * k, tt, [1.0, 1.0, 1.0, 0.8], s);
            hud::anillo(&mut v, ancho * 0.78, alto * 0.74, r * 0.55, 2.0 * k, [1.0, 1.0, 1.0, 0.3]);
        }
        let mut f = Vec::with_capacity(4096); self.objetivo_hud(ancho, alto, &mut v, &mut f);
        vec![(TEX_HUD, v), (TEX_LETRAS, f)]
    }

    /// el objetivo, arriba a la derecha y minimalista: "OBJETIVO" chico con aire entre letras y su raya que crece de
    /// derecha a izquierda; el texto entra deslizándose (salida suave); al cumplirse se tacha y se va
    fn objetivo_hud(&self, ancho: f32, alto: f32, v: &mut Vec<f32>, f: &mut Vec<f32>) {
        let Some((t0, hecho)) = self.objetivo else { return };
        let k = alto / 720.0; let e = self.t - t0; if e < 0.0 { return; }
        let sale = |u: f32| { let u = u.clamp(0.0, 1.0); 1.0 - (1.0 - u).powi(3) };
        let fin = hecho.map(|h| sale((self.t - h - 1.4) / 0.6)).unwrap_or(0.0);
        if fin >= 1.0 { return; }
        let a0 = sale(e / 0.45) * (1.0 - fin);
        let (der, arr) = (ancho - 30.0 * k, 26.0 * k);
        let (et, te) = ("OBJETIVO", "Ir afuera");
        let (t1, t2) = (13.0 * k, 26.0 * k);
        let w1 = hud::ancho_fino(t1, 3.0 * k, et); let w2 = hud::ancho_fino(t2, 0.5 * k, te);
        let anch = w1.max(w2) + 6.0 * k;
        // (sombras suaves para leerse sobre el cielo claro)
        let sombra = |f: &mut Vec<f32>, x: f32, y: f32, t: f32, es: f32, s: &str, a: f32| { hud::texto_fino(f, x + 1.2 * k, y + 1.4 * k, t, es, [0.0, 0.05, 0.12, 0.35 * a], s); };
        sombra(f, der - w1, arr, t1, 3.0 * k, et, a0);
        hud::texto_fino(f, der - w1, arr, t1, 3.0 * k, [1.0, 1.0, 1.0, 0.85 * a0], et);
        let largo = anch * sale((e - 0.15) / 0.55);
        hud::rect(v, der - largo, arr + t1 + 6.0 * k, largo, 1.6 * k, [1.0, 1.0, 1.0, 0.75 * (1.0 - fin)]);
        let u = sale((e - 0.35) / 0.6); let dx = (1.0 - u) * 46.0 * k + fin * 30.0 * k; let a2 = u * (1.0 - fin);
        let y2 = arr + t1 + 16.0 * k;
        sombra(f, der - w2 + dx, y2, t2, 0.5 * k, te, a2);
        hud::texto_fino(f, der - w2 + dx, y2, t2, 0.5 * k, [1.0, 1.0, 1.0, 0.97 * a2], te);
        if let Some(h) = hecho {
            let lt = w2 * sale((self.t - h) / 0.45);
            hud::rect(v, der - w2 + dx, y2 + t2 * 0.52, lt, 2.0 * k, [1.0, 1.0, 1.0, 0.9 * a2]);
        }
    }

    /// la mano en primera persona (2.5D, fotos de una mano real): un loop de 12 cuadros que se cierra y se abre (7 poses:
    /// la vuelta usa las mismas al revés), con pausas en los extremos —entrada y salida suaves—, un vaivén lento, el
    /// balanceo en U al caminar (como Quake: amplitud por la velocidad), la inercia al girar y, al tocar, la mano que
    /// agarra con un empujoncito. Se dibuja dentro de la escena (antes del filtro): toma la misma niebla, brillo y grano
    pub fn mano(&self, ancho: f32, alto: f32) -> (i64, Vec<f32>) {
        // los 12 cuadros y cuánto dura cada uno (s): abierta un rato, se cierra rápido, aprieta, se abre
        const SEC: [(usize, f32); 12] = [(0, 0.7), (1, 0.09), (2, 0.08), (3, 0.07), (4, 0.07), (5, 0.08), (6, 0.42), (5, 0.08), (4, 0.07), (3, 0.07), (2, 0.08), (1, 0.1)];
        let total: f32 = SEC.iter().map(|x| x.1).sum();
        let mut u = (self.t * 0.8) % total; let mut cuadro = 0;
        for &(c, d) in SEC.iter() { if u < d { cuadro = c; break; } u -= d; }
        if self.cine.is_some() { return (self.mano[0], vec![]); }
        let s = alto * 0.84; let f = self.paso;
        let a = (self.vel / 4.0).min(1.3) * 0.035 * alto;
        // (vaivén lento: dos senos de períodos distintos, que no se repita igual)
        let vx = (self.t * 0.9).sin() * 0.012 * alto + (self.t * 0.37).sin() * 0.008 * alto;
        let vy = (self.t * 1.3).sin() * 0.008 * alto;
        let bx = a * f.sin() * 0.7 + (-self.giro_v * 0.0007 * alto).clamp(-0.07 * alto, 0.07 * alto) + vx;
        let by = a * f.cos().abs() + vy;
        let giro = 2.2 * (self.t * 0.9 + 0.6).sin();
        let ps1 = self.estilo == Estilo::Ps1;
        let tex = if ps1 { self.mano_ps1[cuadro] } else { self.mano[cuadro] }; let esc = 1.0 + 0.012 * (cuadro as f32 / 6.0);
        // (la imagen gira alrededor de su esquina de abajo a la derecha, que queda un poco fuera de la pantalla)
        // (la imagen es más alta que ancha —el antebrazo sigue 0,3125 abajo—; el borde de la foto original queda 6% debajo de
        // la pantalla y el costado derecho, donde se estiró la piel, afuera)
        const AR: f32 = 1.3125;
        let (px, py) = (ancho + 0.13 * s + bx, alto + 0.06 * s + (AR - 1.0) * s + by); let s = s * esc;
        let (sn, cs) = giro.to_radians().sin_cos(); let mut v = Vec::with_capacity(48);
        let q = |u: f32, w: f32| { let (dx, dy) = ((u - 1.0) * s, (w - 1.0) * s * AR); [px + dx * cs - dy * sn, py + dx * sn + dy * cs] };
        for &(u, w) in &[(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)] {
            // (PS1: las esquinas pegadas a los píxeles enteros, como la consola)
            let p = q(u, w); let p = if ps1 { [p[0].round(), p[1].round()] } else { p };
            v.extend_from_slice(&[p[0], p[1], u, w, 0.97, 0.95, 0.97, 1.0]);
        }
        (tex, v)
    }
}
