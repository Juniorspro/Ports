//! Domo Aero: un domo grande de vidrio celeste (Frutiger Aero) en un campo de pasto con bosquecitos, con dos aberturas en
//! arco enfrentadas (izquierda y derecha) y caminos de piedras blancas que salen de cada una. Adentro (decor.rs): la cama
//! contra la pared, el robot echado, la tele que flota, la mesa curva y las macetas. Afuera (campo.rs): árboles, arbustos
//! y matas procedurales, de lejos en carteles que miran al jugador. Se aparece adentro.
//! El vidrio tiene dos caras: desde adentro es esmerilado (lo de afuera ya viene desenfocado en su textura) y desde
//! afuera es casi transparente; el juego elige cuál según dónde está el jugador.
//! La historia (Fase): la cinemática de despertarse (Tom acostado en la cama, visto de costado; después en primera
//! persona abre los ojos y se levanta), «Ir afuera», el botón de los pulmones para respirar, la charla con Dippy (el
//! robot que flota a tu lado) y «Encuéntrate», con Dippy siguiéndote.
//! Coordenadas: el plano del mapa es (x, y) con y = -z del motor (Y arriba). El juego no sabe de Android: la app
//! (app.rs) y las pruebas (examples/foto.rs) le pasan los dedos y el tiempo, y le piden el cuadro y el HUD.
use crate::hud::{self, Col, TEX_HUD, TEX_LETRAS};
use crate::audio::Sonido;
use crate::decor::Cara;
use crate::textos::{self, Idioma, T};
use crate::malla::{add, cruz, esc, norm, rot_y, Constructor, V3};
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
const EXPO: f32 = 0.56;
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
const COLS: usize = 72;
const FILAS: usize = 22;
/// el pasto: lado del cuadrado de alrededor del domo (hecho con un aro, sin rendijas) y metros por vuelta de textura
const PASTO_Q: f32 = 40.0;
const PASTO_M: f32 = 5.0;

#[path = "cap3.rs"] mod cap3;
#[path = "cap4.rs"] mod cap4;
#[path = "cap5.rs"] mod cap5;

macro_rules! activo { ($n:literal) => { ($n, include_bytes!(concat!("../activos/", $n, ".png")) as &[u8]) } }
static ACTIVOS: [(&str, &[u8]); 130] = [
    activo!("piso"), activo!("vidrio_adentro"), activo!("vidrio_afuera"), activo!("costilla"), activo!("pasto"), activo!("sombra_cama"), activo!("hud"),
    activo!("acolchado"), activo!("almohada"), activo!("colchon"), activo!("base_cama"), activo!("alfombra"), activo!("plastico"), activo!("gris"),
    activo!("robot_cuerpo"), activo!("robot_cara"), activo!("brillo"), activo!("orbe"), activo!("sombra_redonda"), activo!("tele_fondo"), activo!("tele_cartel"), activo!("cabecera"), activo!("manta"),
    activo!("hojas"), activo!("corteza"), activo!("mata"), activo!("arbol_a_lejos"), activo!("arbol_b_lejos"), activo!("arbusto_lejos"), activo!("burbuja"),
    activo!("mano_0"), activo!("mano_1"), activo!("mano_2"), activo!("mano_3"), activo!("mano_4"), activo!("mano_5"), activo!("mano_6"), activo!("letras"),
    activo!("cielo_domo"), activo!("negro"), activo!("tom_cama"), activo!("pulmones_0"), activo!("pulmones_1"), activo!("titulo"), activo!("manos_ojos"), activo!("mano_cuadro"), activo!("selfie_px"), activo!("cuadro_frente"), activo!("cuadro_dorso"), activo!("nota"), activo!("mano_icono"), activo!("destello"),
    activo!("neuronas"), activo!("particulas"), activo!("metal"), activo!("luz_techo"), activo!("triangulo"), activo!("linea"),
    activo!("panel_a"), activo!("panel_b"), activo!("panel_c"), activo!("piso_sala"), activo!("franja"), activo!("techo"), activo!("vidrio_obs"), activo!("cartel_03"),
    activo!("arma"), activo!("arma_icono"), activo!("empujar"), activo!("tom_rasca"), activo!("arma_mano"), activo!("arma_giro"), activo!("arma_mirar"), activo!("arma_lados"), activo!("arma_dedo"),
    // (el capítulo 4: los objetos, las salas, los íconos y los recuerdos)
    activo!("cubo4"), activo!("tabla4"), activo!("esfera4"), activo!("pelota4"), activo!("barril4"), activo!("vidrio4"), activo!("puerta4"), activo!("boton4"), activo!("carteles4"), activo!("iconos4"), activo!("botones4"), 
    // (los recuerdos de IA, dos tomas cada uno, y el dibujo del capítulo 5 con su versión gris)
    activo!("recuerdo1_a"), activo!("recuerdo1_b"), activo!("recuerdo2_a"), activo!("recuerdo2_b"), activo!("recuerdo3_a"), activo!("recuerdo3_b"), activo!("recuerdo4_a"), activo!("recuerdo4_b"), activo!("recuerdo5_a"), activo!("recuerdo5_b"), activo!("recuerdo6_a"), activo!("recuerdo6_b"), activo!("papel5"), activo!("pasto5"), activo!("pasto5_lleno"), activo!("casa5"), activo!("techo5"), activo!("colina5"), activo!("cielo5"), activo!("agua5"), activo!("domo5"), activo!("dippy5"), activo!("familia5"), activo!("arbol5"), activo!("nube5"), activo!("sol5"), activo!("papel5_g"), activo!("pasto5_g"), activo!("pasto5_lleno_g"), activo!("casa5_g"), activo!("techo5_g"), activo!("colina5_g"), activo!("cielo5_g"), activo!("agua5_g"), activo!("domo5_g"), activo!("dippy5_g"), activo!("familia5_g"), activo!("arbol5_g"), activo!("nube5_g"), activo!("sol5_g"), activo!("roto5"),
    activo!("regla5"), activo!("goma5"), activo!("lapiz5"),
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
pub struct Acab { pub blend: u8, pub unlit: u8, pub cut: u8, pub fol: u8, pub c: [f32; 4], pub st: [f32; 4], pub add: u8 }
impl Default for Acab { fn default() -> Self { Acab { blend: 0, unlit: 0, cut: 0, fol: 0, c: [1.0; 4], st: [1.0, 1.0, 0.0, 0.0], add: 0 } } }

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
        self.mats.push(Mat { pbr: [0.95, 0.0, 0.04], fol: a.fol, id, t2: -1, terr: None, c: a.c, st: a.st, t, blend: a.blend, cut: a.cut, unlit: a.unlit, add: a.add, agua: 0, em: [0.0; 3], ti: [0.0; 12] });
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
/// ¿el GPU es de gama muy baja? (por el nombre que da OpenGL: GL_RENDERER). El Moto G1 es un Adreno 305
pub fn gpu_flojo(placa: &str) -> bool {
    let p = placa.to_lowercase();
    if p.contains("mali-4") || p.contains("mali-t6") || p.contains("mali-t7") { return true; }     // Mali-400/450/470, T6xx, T7xx
    if p.contains("powervr") && (p.contains("sgx") || p.contains("ge8")) { return true; }           // PowerVR SGX / GE8x00
    if p.contains("vivante") || p.contains("videocore") { return true; }
    if let Some(i) = p.find("adreno") {
        let num: String = p[i..].chars().filter(|c| c.is_ascii_digit()).take(3).collect();
        if let Ok(n) = num.parse::<u32>() { return n <= 320; }                                        // Adreno 2xx y 302–320 (305 del Moto G1)
    }
    false
}
/// ¿poca RAM? (menos de ~1,35 GB, como el Moto G1 con 1 GB)
pub fn poca_ram() -> bool {
    std::fs::read_to_string("/proc/meminfo").ok()
        .and_then(|s| s.lines().find(|l| l.starts_with("MemTotal")).and_then(|l| l.split_whitespace().nth(1)).and_then(|n| n.parse::<u64>().ok()))
        .map_or(false, |kb| kb < 1_400_000)
}
pub fn opciones() -> jxmotor::gl2::Opciones2 { opciones_para(std::env::var("JXM_PATATA").is_ok()) }
/// las opciones según si el aparato es flojo: Patata (sin sombras, sin lo lejano, la escena a 0,8 y estirada) o Simple
/// (el sol con su sombra cercana de 1024). El Moto G1 cae en Patata por el GPU o la RAM.
pub fn opciones_para(flojo: bool) -> jxmotor::gl2::Opciones2 {
    let patata = flojo || std::env::var("JXM_PATATA").is_ok();
    jxmotor::gl2::Opciones2 { patata, simple: !patata, sombras: !patata, sombra_px: 1024, sombra_cada: 3, sombra_radio: 22.0, cascadas: 1,
        retoque: false, reflejo: false, reflejo_piso: false, adapta: false, turbo: false, aaa: false, rayos: false, hongo: 0,
        escala: 1.0, ..Default::default() }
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

/// en qué parte de la historia está: el menú, la cinemática de despertarse, «Ir afuera», el botón de respirar, la
/// charla con Dippy y el juego libre («Encuéntrate», Dippy te sigue)
#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Debug)]
pub enum Fase { Menu, Cine, Afuera, Pulmones, Charla, Libre, Cruce, Otro, Cap4 }

/// los ajustes (se guardan en el celular: app.rs)
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Ajustes { pub idioma: Idioma, pub general: f32, pub voces: f32, pub efectos: f32, pub sensibilidad: f32 }
impl Default for Ajustes { fn default() -> Self { Ajustes { idioma: Idioma::Es, general: 0.8, voces: 1.0, efectos: 0.8, sensibilidad: 1.0 } } }
impl Ajustes {
    pub fn texto(&self) -> String { format!("idioma={}\ngeneral={:.2}\nvoces={:.2}\nefectos={:.2}\nsensibilidad={:.2}\n", self.idioma.clave(), self.general, self.voces, self.efectos, self.sensibilidad) }
    pub fn de_texto(s: &str) -> Ajustes {
        let mut a = Ajustes::default();
        for l in s.lines() {
            let Some((k, v)) = l.split_once('=') else { continue };
            let f = v.trim().parse::<f32>().ok();
            match k.trim() { "idioma" => a.idioma = Idioma::de(v.trim()), "general" => a.general = f.unwrap_or(a.general), "voces" => a.voces = f.unwrap_or(a.voces),
                "efectos" => a.efectos = f.unwrap_or(a.efectos), "sensibilidad" => a.sensibilidad = f.unwrap_or(a.sensibilidad), _ => {} }
        }
        a
    }
}

/// los botones del menú
#[derive(Clone, Copy, PartialEq, Debug)]
enum Boton { Jugar, Continuar, Taller, Ajustes, Salir, Idioma(Idioma), Menos(u8), Mas(u8), Volver }

pub struct Juego {
    pub x: f32, pub y: f32, pub yaw: f32, pub pitch: f32,
    /// la cámara ladeada (grados: 90 = acostado de costado, la cabeza hacia la derecha de la pantalla)
    pub roll: f32,
    pub t: f32, paso: f32, dedos: Vec<Dedo>,
    /// mover y mirar desde un teclado o un mando (las pruebas): [costado, adelante] y grados por segundo
    pub teclas: [f32; 2], pub giro: [f32; 2],
    fijos: Vec<ItemDin>, adentro: Vec<ItemDin>, gajos: Vec<ItemDin>, vidrio: [[i64; 4]; 2],
    /// sólo lo de afuera (sin el domo ni lo de adentro): para sacar la vista que se hornea en el vidrio esmerilado
    pub solo_afuera: bool,
    /// el campo visual vertical (grados)
    pub fov: f32,
    interior: crate::decor::Interior, campo: crate::campo::Campo,
    pub med: Medidor, pub placa: String,
    /// la mano en primera persona (7 imágenes), las dos manos que se frotan los ojos, el botón de los pulmones (quieto y
    /// con aura) y el título del menú; la velocidad y el giro suavizados que mueven la mano
    mano: [i64; 7], manos_ojos: i64, pulmones: [i64; 2], titulo: i64, vel: f32, giro_v: f32,
    /// el objetivo de arriba a la derecha: cuándo apareció, cuándo se cumplió, qué dice y si ya sonó
    objetivo: Option<(f32, Option<f32>, T)>, objetivo_sono: bool,
    alto_ojo: f32,
    /// la pantalla (para los botones) y la fase de la historia con el tiempo que lleva; el brillo extra (al respirar)
    pant: (f32, f32), pub fase: Fase, pub fase_t: f32, brillo: f32,
    /// la charla: la línea del guion, cuánto lleva, si ya se mostró entera y si ya se dijo; dónde empezó (x, y, yaw)
    pub linea: usize, linea_t: f32, linea_toda: bool, linea_dicha: bool, ancla: (f32, f32, f32),
    /// Dippy: dónde flota (plano x, y, alto), hacia dónde mira, la cabeza ladeada y su cara (desde cuándo)
    dippy: [f32; 3], dippy_yaw: f32, dippy_incl: f32, cara: (Cara, f32),
    /// la pose de Dippy (brazos, cuerpo y cabeza: se acerca suave a la de cada momento) y si te está siguiendo
    dippy_pose: crate::decor::Pose, dippy_va: bool, saludo: f32,
    /// los resortes de Dippy: la velocidad de cada parte de la pose y la pose a la que iba (para la anticipación)
    dippy_vel: crate::decor::Pose, dippy_obj: crate::decor::Pose,
    /// la puerta negra del fondo: cuándo empezó a apagarse la imagen y cuándo a volver (ya en el domo)
    apagando: Option<f32>, volviendo: Option<f32>,
    /// el golpe de cámara (cámara viva): cuándo empezó, su fuerza y su frecuencia (susto, caída, portazo, impacto)
    golpe_t: f32, golpe_fuerza: f32, golpe_hz: f32,
    /// el sonido (la mezcla: app.rs la saca por OpenSL ES) y los ajustes (si cambiaron, app.rs los guarda)
    pub sonido: Sonido, pub ajustes: Ajustes, pub ajustes_sucios: bool,
    /// el menú: qué pantalla (0 la principal, 1 los ajustes), el botón apretado (y cuándo) y el fundido al empezar
    menu: u8, apretado: Option<(Boton, f32)>, empezando: Option<f32>,
    /// pedir cerrar la app (SALIR)
    pub salir: bool,
    /// el capítulo 2: 0 el cuadro en la cama, 1 en la mano, 2 guardado (los papeles), 3 la charla, 4 terminado; lo que se
    /// mira de cerca (el cuadro, que se gira con el dedo, o la nota); la segunda charla (línea, tiempo, entera, dicha) y la
    /// elección (0: «¿qué haré?», 1: «¿qué haremos?")
    pub cap2: u8, insp: Option<Insp>, c2: (usize, f32, bool, bool), eleccion: Option<u8>,
    /// sus texturas: la mano con el cuadro, la selfie, el frente y el dorso del cuadro, la nota y el ícono de agarrar
    tx2: [i64; 6],
    /// el capítulo 3 (cap3.rs) y el otro lado (otro.rs); sus texturas (empujar, el ícono de la pistola, la pistola en la
    /// mano, de costado a la izquierda y a la derecha, la mano con el dedo, la pistola sola) y lo ancho de cada mano
    c3: cap3::Cap3, otro: crate::otro::Otro, tx3: [i64; 7], tx3_asp: [f32; 4],
    /// el capítulo 4 (cap4.rs): el complejo (las salas y sus choques), los objetos, el estado (sólo mientras se juega),
    /// sus texturas (los íconos del menú de crear, los de los botones y las capas de los recuerdos) y los índices de
    /// cada malla; el progreso guardado (0 nada; 1..5 la etapa del capítulo 4; 6 terminado) y qué empezar al tocar
    complejo: crate::complejo::Complejo, dibujo: crate::dibujo::Dibujo, props: crate::props::Props, pub c4: Option<Box<cap4::Cap4>>, tx4: [i64; 2], tx4_rec: Vec<i64>, complejo_ni: HashMap<i64, u32>,
    pub progreso: u8, pub progreso_sucio: bool, empezar_c4: Option<(u8, bool)>,
}

/// quién habla en la charla
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum Quien { Narra, Nadie, Tom, Dippy, Accion }
/// el guion de la charla: quién habla, la cara de Dippy y cuánto ladea la cabeza (grados); el texto en los tres idiomas
/// está en textos::CHARLA y la voz en voz_<idioma>_<línea>
const GUION: [(Quien, Cara, f32); 18] = [
    (Quien::Narra, Cara::Abierta, 0.0), (Quien::Nadie, Cara::Feliz, 0.0), (Quien::Tom, Cara::Feliz, 0.0), (Quien::Dippy, Cara::Risa, 6.0),
    (Quien::Accion, Cara::Sorprendida, 22.0), (Quien::Dippy, Cara::Confundida, 22.0), (Quien::Tom, Cara::Neutral, 8.0), (Quien::Dippy, Cara::Corazones, 0.0),
    (Quien::Tom, Cara::Piensa, -10.0), (Quien::Dippy, Cara::Guino, 8.0), (Quien::Tom, Cara::Sorprendida, 0.0), (Quien::Dippy, Cara::Triste, 16.0),
    (Quien::Tom, Cara::Neutral, 6.0), (Quien::Dippy, Cara::Risa, 0.0), (Quien::Tom, Cara::Neutral, 0.0), (Quien::Dippy, Cara::Piensa, -8.0),
    (Quien::Tom, Cara::Abierta, 0.0), (Quien::Dippy, Cara::Feliz, 0.0),
];
/// cuántas letras de `s` se ven a los `t` segundos (máquina de escribir: 40 letras por segundo, pausas en la puntuación)
fn visibles(s: &str, t: f32) -> usize {
    let mut acc = 0.0; let mut n = 0;
    for ch in s.chars() {
        if acc > t { break; }
        n += 1; acc += match ch { '.' | '?' | '!' | '…' => 0.24, ',' | ':' => 0.1, _ => 0.025 };
    }
    n
}
/// el respiro al tocar los pulmones (0 → 1 al llenar, vuelve un poco al soltar), según el tiempo de la charla
fn respiro(t: f32) -> f32 { tramo(t, 0.0, 2.6) - 0.7 * tramo(t, 3.6, 5.6) }

/// las tomas del fondo del menú (la cámara se mueve despacio por el mapa): de dónde a dónde va (x, y, alto) y qué mira
const TOMAS_MENU: [([f32; 3], [f32; 3], [f32; 3]); 5] = [
    ([26.0, -15.0, 2.4], [24.0, 12.0, 3.4], [0.0, 0.0, 3.5]),
    ([13.0, 1.6, 1.1], [52.0, 1.6, 1.5], [143.0, 0.0, 1.6]),
    ([-4.5, -3.5, 1.5], [1.5, -5.5, 1.9], [0.0, 7.6, 1.0]),
    ([-50.0, 30.0, 0.5], [-42.0, 38.0, 0.9], [-94.0, 79.0, 26.0]),
    ([-34.0, -30.0, 16.0], [-12.0, -38.0, 13.0], [0.0, 0.0, 2.0]),
];
const TOMA_S: f32 = 7.5;

/// la cinemática del principio. Toma 1 (tercera persona, 0..CINE_1): aparece de a poco; la cámara va hacia la derecha
/// de lado frente a la cama y descubre a Tom acostado de costado (la lámina 2.5D respira); se queda en él y se acerca un
/// poco; fundido a negro. Toma 2 (primera persona, acostado de costado: la cámara ladeada 90°): abre los ojos borrosos
/// (un intento, se cierran, se abren), se frota los ojos con las dos manos (2.5D, todo borroso), se aclara, parpadea, se
/// sienta y se para
pub const CINE_FIN: f32 = 18.8;
const CINE_1: f32 = 8.0;
fn suave(u: f32) -> f32 { let u = u.clamp(0.0, 1.0); u * u * (3.0 - 2.0 * u) }
pub fn suave_pub(u: f32) -> f32 { suave(u) }
fn tramo(t: f32, a: f32, b: f32) -> f32 { suave((t - a) / (b - a)) }
/// la cámara: x, y, alto, yaw, pitch, roll
fn cine_camara(t: f32) -> (f32, f32, f32, f32, f32, f32) {
    if t < CINE_1 {
        // (de lado a la cama, va hacia la derecha hasta tener a Tom entero en cuadro; después se acerca a la cara)
        let u = tramo(t, 0.2, 5.4); let v = tramo(t, 5.2, 7.6);
        return (-4.2 + 3.75 * u - 0.5 * v, 5.3 + 0.55 * v, 1.5 - 0.12 * v, 97.0 - 7.0 * u + 4.0 * v, -14.0 + 3.0 * v, 0.0);
    }
    let t2 = t - CINE_1;
    let (e1, e2, e3) = ([-0.95f32, 6.8, 1.16], [-0.8f32, 6.05, 1.5], [-0.6f32, 5.3, 1.7]);
    let a = tramo(t2, 7.4, 9.2); let b = tramo(t2, 9.2, 10.8);
    let m = |i: usize| e1[i] + (e2[i] - e1[i]) * a + (e3[i] - e2[i]) * b;
    // (al frotarse los ojos la cabeza se mueve un poquito con las manos)
    let fr = tramo(t2, 3.7, 4.0) * (1.0 - tramo(t2, 5.4, 5.9));
    let resp = 0.008 * (t2 * 1.9).sin() * (1.0 - a);
    (m(0), m(1), m(2) + resp, -90.0 - 10.0 * a + 18.0 * b + 1.5 * fr * (t2 * 9.0).sin(), 2.0 - 16.0 * a + 13.0 * b - 3.0 * fr, 90.0 * (1.0 - suave(a * 1.15)))
}
/// qué cuadro de Tom acostado en la toma 1: la respiración dormido en 4 cuadros, entrecortada como stop-motion (como
/// los personajes de video de Vick Vacilo): suelta el aire un rato, inspira, se queda lleno y suelta (un ciclo de 3,45 s)
fn cine_tom(t: f32) -> Option<usize> {
    const RESPIRA: [(usize, f32); 4] = [(0, 1.4), (1, 0.55), (2, 0.9), (3, 0.6)];
    if t >= CINE_1 { return None; }
    let mut u = t % 3.45;
    for &(k, d) in RESPIRA.iter() { if u < d { return Some(k); } u -= d; }
    Some(0)
}
/// las manos que se frotan los ojos (toma 2): el cuadro (suben, frotan, frotan, bajan) y cuánto subieron (0..1)
fn cine_manos(t: f32) -> Option<(usize, f32)> {
    if t < CINE_1 { return None; }
    let t = t - CINE_1;
    if !(3.6..6.1).contains(&t) { return None; }
    if t < 4.05 { return Some((0, tramo(t, 3.6, 4.05))); }
    if t < 5.45 { return Some((1 + ((t - 4.05) / 0.2) as usize % 2, 1.0)); }
    Some((3, 1.0 - tramo(t, 5.6, 6.1)))
}
/// el negro encima de todo (aparece, el fundido entre tomas)
fn cine_negro(t: f32) -> f32 {
    if t < CINE_1 { (1.0 - tramo(t, 0.0, 1.8)).max(tramo(t, 7.15, 7.95)) } else { 1.0 - tramo(t - CINE_1, 0.3, 0.9) }
}
/// los párpados (1: cerrados) en la toma 2: un primer intento a medias, se cierran, se abren del todo, entrecerrados al
/// frotarse y un parpadeo
fn parpado(t: f32) -> f32 {
    if t < CINE_1 { return 0.0; }
    let t = t - CINE_1;
    let k = 1.0 - 0.55 * tramo(t, 1.0, 1.6) + 0.55 * tramo(t, 1.85, 2.2) - tramo(t, 2.6, 3.5)
        + 0.3 * tramo(t, 3.9, 4.2) - 0.3 * tramo(t, 5.5, 5.9) + tramo(t, 7.0, 7.1) - tramo(t, 7.12, 7.3);
    k.clamp(0.0, 1.0)
}
/// lo borroso de los ojos recién abiertos (al frotarse sigue borroso; después se aclara)
fn cine_borroso(t: f32) -> f32 {
    if t < CINE_1 { return 0.0; }
    let t = t - CINE_1; (1.0 - 0.3 * tramo(t, 2.6, 3.6) + 0.15 * tramo(t, 4.0, 4.6) - 0.85 * tramo(t, 5.8, 7.0)).clamp(0.0, 1.0)
}

impl Juego {
    /// arma el mundo: el juego y la escena para `Motor::cargar`
    pub fn nuevo() -> (Juego, Escena) {
        let mut a = Armado { datos: vec![], texs: vec![], mallas: vec![], mats: vec![], esf: HashMap::new(), ni: HashMap::new(), sig_m: 0, sig_t: 0, juntos: vec![], arbusto: Constructor::nuevo() };
        let mut sig = 0;
        for (n, b) in ACTIVOS.iter() {
            let (tw, th, px) = crate::png_rgba(b);
            while a.datos.len() % 4 != 0 { a.datos.push(0); }
            let o = a.datos.len(); a.datos.extend_from_slice(&px);
            sig += 1; let id = if *n == "hud" { TEX_HUD } else if *n == "letras" { TEX_LETRAS } else if *n == "particulas" { cap3::ATLAS } else { sig };
            // (el atlas de partículas: con el id fijo del motor y "px:" para que los píxeles queden duros)
            let nombre = if *n == "particulas" { "px:particulas".to_string() } else { n.to_string() };
            a.texs.push(Tex { id, n: nombre, w: tw, h: th, a: 1, o });
        }
        a.arbusto = Constructor::leer_jxm1(MALLAS[4].1);
        let mano = [0, 1, 2, 3, 4, 5, 6].map(|k| a.tex(&format!("mano_{k}"))); let pulmones = [a.tex("pulmones_0"), a.tex("pulmones_1")];
        let (titulo, manos_ojos) = (a.tex("titulo"), a.tex("manos_ojos"));
        let tx2 = ["mano_cuadro", "selfie_px", "cuadro_frente", "cuadro_dorso", "nota", "mano_icono"].map(|n| a.tex(n));
        let tx3 = ["empujar", "arma_icono", "arma_mano", "arma_giro", "arma_mirar", "arma_lados", "arma"].map(|n| a.tex(n));
        let asp = |n: &str| a.texs.iter().find(|t| t.n == n).map_or(1.0, |t| t.w as f32 / t.h.max(1) as f32);
        let tx3_asp = [asp("arma_mano"), asp("arma_giro"), asp("arma_mirar"), asp("arma_lados")];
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
        // (hasta el borde del mundo: el domo del cielo, de radio 150; 5 m hasta 60 y 20 m más allá)
        let mut lx: Vec<f32> = vec![]; let mut v = -160.0;
        while v < -60.0 { lx.push(v); v += 20.0; }
        while v < 60.0 { lx.push(v); v += paso_g; }
        while v <= 160.0 { lx.push(v); v += 20.0; }
        for a in 0..lx.len() - 1 { for b in 0..lx.len() - 1 {
            // (al este no pasa del borde del mundo: atrás de la puerta negra está el vacío del otro lado)
            let (x0, x1, y0, y1) = (lx[a], lx[a + 1].min(crate::campo::RM), lx[b], lx[b + 1]);
            if x1 <= x0 { continue; }
            if x0 >= -q && x1 <= q && y0 >= -q && y1 <= q { continue; }
            let (u1, v1) = ((x1 - x0) / PASTO_M, (y1 - y0) / PASTO_M);
            pasto.quad([w(x0, y0, 0.0), w(x1, y0, 0.0), w(x1, y1, 0.0), w(x0, y1, 0.0)], [0.0, 1.0, 0.0], [[0.0, 0.0], [u1, 0.0], [u1, v1], [0.0, v1]]);
        } }
        { let (m, t) = a.pieza(&pasto, "pasto", Acab::default()); let mut it = a.item(m, t, mat::id()); it.esf = [0.0, 0.0, 0.0, 230.0]; fijos.push(it); }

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
        // (cada cara del vidrio en 4 niveles de transparencia: al cruzar la pared una se funde con la otra, sin saltos)
        let nivel = |k: usize| [1.0f32, 0.75, 0.5, 0.25][k];
        let vidrio: [[i64; 4]; 2] = [std::array::from_fn(|k| a.mat("vidrio_adentro", Acab { blend: 1, unlit: 1, c: [1.0, 1.0, 1.0, nivel(k)], ..Default::default() })),
            std::array::from_fn(|k| a.mat("vidrio_afuera", Acab { blend: 1, unlit: 1, st: [4.0, 1.0, 0.0, 0.0], c: [1.0, 1.0, 1.0, nivel(k)], ..Default::default() }))];
        let gajos: Vec<ItemDin> = tramos.iter().map(|&(s0, sn, e)| ItemDin { m: m_vid, s0, sn, mat: vidrio[0][0], mm: mat::id(), esf: e, fl: 0, h: vec![] }).collect();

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
        let otro = crate::otro::armar(&mut a);
        let complejo = crate::complejo::armar(&mut a); let dibujo = crate::dibujo::armar(&mut a); let props = crate::props::Props::armar(&mut a);
        let tx4 = [a.tex("iconos4"), a.tex("botones4")];
        let tx4_rec: Vec<i64> = (1..=crate::recuerdos::CUANTOS).flat_map(|k| ["a", "b"].map(|c| format!("recuerdo{k}_{c}"))).map(|n| a.tex(&n)).collect();
        a.soltar_fijos(&mut fijos);
        // (el piso, el pasto y las piedras no tiran sombra: la pasada de sombras no los vuelve a dibujar)
        for it in fijos.iter_mut() { it.fl |= FL_SIN_SOMBRA; }
        // el cielo de fondo: sólo los colores (el ambiente); lo que se ve es el domo del cielo (campo.rs)
        let cielo = Cielo { top: [0.30, 0.55, 0.85], mid: HORIZONTE, bot: [0.93, 0.95, 0.97], exp: [0.8, 1.0], tinte: [1.0; 3], dia: 1.0, k: 1.0, cubo: 0, caras: None };
        let complejo_ni = a.ni.clone();
        let cab = Cabecera { mapa: "domo".into(), w: 0, h: 0, cam: None, luz: None, mallas: a.mallas, mats: a.mats, texs: a.texs, lms: vec![], items: vec![], agua: None, cielo: Some(cielo) };
        let mut j = Juego { x: 0.0, y: 0.0, yaw: 0.0, pitch: 0.0, roll: 0.0, t: 0.0, paso: 0.0, dedos: vec![], teclas: [0.0; 2], giro: [0.0; 2],
            fijos, adentro, gajos, vidrio, solo_afuera: false, fov: FOV, mano, manos_ojos, pulmones, titulo, vel: 0.0, giro_v: 0.0, objetivo: None, objetivo_sono: false,
            alto_ojo: 1.7, interior, campo, med: Medidor::default(), placa: String::new(), pant: (1280.0, 720.0), fase: Fase::Menu, fase_t: 0.0, brillo: 1.0,
            linea: 0, linea_t: 0.0, linea_toda: false, linea_dicha: false, ancla: (0.0, 0.0, 0.0), dippy: [0.0; 3], dippy_yaw: 0.0, dippy_incl: 0.0, cara: (Cara::Abierta, 0.0),
            sonido: Sonido::default(), ajustes: Ajustes::default(), ajustes_sucios: false, menu: 0, apretado: None, empezando: None, salir: false,
            dippy_pose: Default::default(), dippy_va: false, saludo: -10.0, dippy_vel: Default::default(), dippy_obj: Default::default(), apagando: None, volviendo: None, golpe_t: -10.0, golpe_fuerza: 0.0, golpe_hz: 7.0,
            cap2: 0, insp: None, c2: (0, 0.0, false, false), eleccion: None, tx2, c3: cap3::Cap3::nuevo(), otro, tx3, tx3_asp,
            complejo, dibujo, props, c4: None, tx4, tx4_rec, complejo_ni, progreso: 0, progreso_sucio: false, empezar_c4: None };
        j.menu_paso(0.0);
        (j, Escena { c: cab, datos: a.datos })
    }

    /// las mallas que hay que rehacer antes de dibujar (los carteles de lejos, cuando el jugador se movió)
    pub fn vivas(&self) -> Vec<(Malla, Vec<u8>)> { self.campo.carteles(self.x, self.y) }

    pub fn adentro(&self) -> bool { self.x * self.x + self.y * self.y < R * R }

    /// cuánto desenfocar la imagen (los ojos recién abiertos)
    pub fn borroso(&self) -> f32 {
        if self.fase == Fase::Cine { return cine_borroso(self.fase_t); }
        // (al mirar algo de cerca, lo de atrás se difumina: como si el centro de todo fueras vos)
        self.insp.map_or(0.0, |i| 0.85 * tramo(self.t - i.t0, 0.0, 0.4))
    }

    fn a_fase(&mut self, f: Fase) { self.fase = f; self.fase_t = 0.0; }

    /// termina la cinemática (o se saltea): de pie al lado de la cama, con el objetivo «Ir afuera»
    pub fn fin_cine(&mut self) {
        let (x, y, h, yaw, pitch, _) = cine_camara(CINE_FIN);
        self.x = x; self.y = y; self.alto_ojo = 1.7; let _ = h; self.yaw = yaw; self.pitch = pitch; self.roll = 0.0;
        self.a_fase(Fase::Afuera); self.poner_objetivo(T::IrAfuera, 0.6);
    }
    fn poner_objetivo(&mut self, que: T, en: f32) { self.objetivo = Some((self.t + en, None, que)); self.objetivo_sono = false; }
    /// la cinemática: la cámara por su camino y los sonidos (el ambiente del domo, las sábanas, el frotarse los ojos)
    fn cine_paso(&mut self, dt: f32) {
        let t0 = self.fase_t - dt; let t = self.fase_t;
        let (x, y, h, yaw, pitch, roll) = cine_camara(t);
        self.x = x; self.y = y; self.alto_ojo = h; self.yaw = yaw; self.pitch = pitch; self.roll = roll;
        let paso = |a: f32| t0 < a && t >= a;
        if paso(CINE_1 + 0.3) { self.sonido.tocar("sabanas", 0.7, 1.0); }
        if paso(CINE_1 + 3.75) { self.sonido.tocar("frotar_ojos", 0.9, 1.0); }
        if paso(CINE_1 + 6.1) { self.sonido.tocar("bostezo", 0.9, 1.0); }
        if paso(CINE_1 + 7.4) { self.sonido.tocar("levantarse", 0.9, 1.0); }
        // (en la toma de Tom dormido se lo oye respirar; al despertar, ya no)
        self.sonido.lazo("respira_dormido", if t < CINE_1 - 0.6 { 0.7 } else { 0.0 });
        self.sonido.lazo("amb_adentro", 0.6); self.sonido.lazo("amb_afuera", 0.2);
        if t >= CINE_FIN { self.fin_cine(); }
    }

    /// el menú: la cámara recorre el mapa en tomas lentas (fundidas a negro entre una y otra) y suena el ambiente
    fn menu_paso(&mut self, dt: f32) {
        let n = TOMAS_MENU.len(); let k = (self.fase_t / TOMA_S) as usize % n; let u = (self.fase_t % TOMA_S) / TOMA_S;
        let (a, b, m) = TOMAS_MENU[k]; let e = |i: usize| a[i] + (b[i] - a[i]) * u;
        self.x = e(0); self.y = e(1); self.alto_ojo = e(2); self.roll = 0.0; self.fov = FOV;
        let (dx, dy, dz) = (m[0] - self.x, m[1] - self.y, m[2] - self.alto_ojo);
        self.yaw = dy.atan2(dx).to_degrees(); self.pitch = dz.atan2((dx * dx + dy * dy).sqrt()).to_degrees();
        let adentro = self.adentro();
        self.sonido.lazo("amb_afuera", if adentro { 0.2 } else { 0.7 }); self.sonido.lazo("amb_adentro", if adentro { 0.6 } else { 0.0 });
        if self.fase_t - dt < 0.05 && self.fase_t >= 0.05 { self.sonido.tocar("titulo", 0.8, 1.0); }
        // JUGAR: el fundido a negro y la cinemática
        if let Some(e0) = self.empezando { if self.t - e0 > 0.9 { self.empezando = None;
            if let Some((e, libre)) = self.empezar_c4.take() { self.c4_empezar(e, libre); } else { self.a_fase(Fase::Cine); self.cine_paso(0.0); } } }
    }
    /// salta al juego libre después de la primera charla (las pruebas del capítulo 2)
    pub fn saltar_a_libre(&mut self) {
        self.fin_cine(); self.a_fase(Fase::Libre); self.poner_objetivo(T::Encuentrate, 0.2);
        self.dippy = [self.x + 1.5, self.y - 0.5, 1.42];
    }
        /// empieza el juego (sin menú: las pruebas)
    pub fn jugar(&mut self) { self.empezando = None; self.a_fase(Fase::Cine); self.cine_paso(0.0); }
    /// los botones del menú en pantalla: cuál y su rectángulo (x, y, ancho, alto)
    fn botones(&self) -> Vec<(Boton, [f32; 4])> {
        let (an, al) = self.pant; let k = al / 720.0; let mut v = vec![];
        if self.menu == 0 {
            let (w, h) = (300.0 * k, 64.0 * k); let x = (an - w) * 0.5; let y0 = al * 0.5;
            let mut lista = vec![];
            if (1..12).contains(&self.progreso) { lista.push(Boton::Continuar); }
            lista.push(Boton::Jugar); if self.progreso >= 5 { lista.push(Boton::Taller); } lista.push(Boton::Ajustes); lista.push(Boton::Salir);
            let y0 = y0 - (lista.len() as f32 - 3.0) * (h + 16.0 * k) * 0.5;
            for (i, b) in lista.into_iter().enumerate() { v.push((b, [x, y0 + i as f32 * (h + 16.0 * k), w, h])); }
            let (pw, ph) = (66.0 * k, 38.0 * k); let px0 = an - 3.0 * (pw + 10.0 * k) - 20.0 * k;
            for (i, idi) in Idioma::TODOS.into_iter().enumerate() { v.push((Boton::Idioma(idi), [px0 + i as f32 * (pw + 10.0 * k), al - ph - 22.0 * k, pw, ph])); }
        } else {
            let (pw, ph) = (640.0 * k, 470.0 * k); let (px, py) = ((an - pw) * 0.5, (al - ph) * 0.5 + 10.0 * k);
            let fila = |i: usize| py + 70.0 * k + i as f32 * 62.0 * k;
            for (i, idi) in Idioma::TODOS.into_iter().enumerate() { v.push((Boton::Idioma(idi), [px + pw - 3.0 * 82.0 * k - 26.0 * k + i as f32 * 82.0 * k, fila(0) - 4.0 * k, 72.0 * k, 44.0 * k])); }
            for f in 0..4u8 {
                let y = fila(1 + f as usize) - 4.0 * k;
                v.push((Boton::Menos(f), [px + pw - 230.0 * k, y, 54.0 * k, 44.0 * k])); v.push((Boton::Mas(f), [px + pw - 80.0 * k, y, 54.0 * k, 44.0 * k]));
            }
            v.push((Boton::Volver, [(an - 240.0 * k) * 0.5, py + ph - 72.0 * k, 240.0 * k, 52.0 * k]));
        }
        v
    }
    /// un valor de los ajustes (0 general, 1 voces, 2 efectos, 3 sensibilidad)
    fn ajuste(&mut self, f: u8) -> &mut f32 { match f { 0 => &mut self.ajustes.general, 1 => &mut self.ajustes.voces, 2 => &mut self.ajustes.efectos, _ => &mut self.ajustes.sensibilidad } }
    pub fn aplicar_ajustes(&mut self) { let a = self.ajustes; self.sonido.volumenes(a.general, a.voces, a.efectos); }
    fn tocar_menu(&mut self, x: f32, y: f32) {
        if self.empezando.is_some() { return; }
        let Some((b, _)) = self.botones().into_iter().find(|(_, r)| x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]) else { return };
        self.apretado = Some((b, self.t));
        match b {
            Boton::Jugar => { self.empezando = Some(self.t); self.empezar_c4 = None; self.sonido.tocar("ui_ok", 0.9, 1.0); }
            Boton::Continuar => { self.empezando = Some(self.t); self.empezar_c4 = Some((if self.progreso == 7 { 7 } else { self.progreso.clamp(1, 12) - 1 }, false)); self.sonido.tocar("ui_ok", 0.9, 1.0); }
            Boton::Taller => { self.empezando = Some(self.t); self.empezar_c4 = Some((4, true)); self.sonido.tocar("ui_ok", 0.9, 1.0); }
            Boton::Ajustes => { self.menu = 1; self.sonido.tocar("ui_abrir", 0.8, 1.0); }
            Boton::Salir => { self.salir = true; self.sonido.tocar("ui_atras", 0.8, 1.0); }
            Boton::Volver => { self.menu = 0; self.sonido.tocar("ui_atras", 0.8, 1.0); }
            Boton::Idioma(i) => { self.ajustes.idioma = i; self.ajustes_sucios = true; self.sonido.tocar("ui_toque", 0.9, 1.0); }
            Boton::Menos(f) | Boton::Mas(f) => {
                let mas = matches!(b, Boton::Mas(_)); let (lo, hi, paso) = if f == 3 { (0.4, 2.0, 0.1) } else { (0.0, 1.0, 0.1) };
                let v = self.ajuste(f); *v = ((*v + if mas { paso } else { -paso }) / paso).round() * paso; *v = v.clamp(lo, hi);
                self.ajustes_sucios = true; self.aplicar_ajustes(); self.sonido.tocar("ui_toque", 0.9, if mas { 1.12 } else { 0.9 });
            }
        }
    }

    /// empieza la charla (al tocar los pulmones): respira y Dippy, que flota al lado, habla
    pub fn empezar_charla(&mut self) {
        self.ancla = (self.x, self.y, self.yaw); self.a_fase(Fase::Charla);
        self.linea = 0; self.linea_t = -1.4; self.linea_toda = false; self.dedos.clear();
        self.cara = (GUION[0].1, self.t); self.dippy_incl = 0.0; self.linea_dicha = false;
        self.sonido.tocar("ui_toque", 0.8, 1.0); self.sonido.tocar("respirar", 1.0, 1.0);
        let (sy, cy) = self.yaw.to_radians().sin_cos();
        self.dippy = [self.x + sy * 1.5 + cy * 0.55, self.y - cy * 1.5 + sy * 0.55, 1.42];
    }
    /// si la línea de la charla ya se escribió entera (las pruebas)
    pub fn linea_lista(&self) -> bool { let s = self.texto_linea(); GUION[self.linea].0 != Quien::Accion && self.linea_t > 0.0 && (self.linea_toda || visibles(s, self.linea_t) >= s.chars().count()) }
    fn texto_linea(&self) -> &'static str { textos::CHARLA[self.linea][self.ajustes.idioma as usize] }
    pub fn idioma(&self) -> Idioma { self.ajustes.idioma }
    /// toca en la charla: muestra la línea entera o pasa a la siguiente (la caída no se saltea)
    fn avanzar(&mut self) {
        let q = GUION[self.linea].0; let s = self.texto_linea();
        if q == Quien::Accion || self.linea_t < 0.15 { return; }
        if !self.linea_toda && visibles(s, self.linea_t) < s.chars().count() { self.linea_toda = true; return; }
        self.siguiente_linea();
    }
    fn siguiente_linea(&mut self) {
        if self.linea + 1 >= GUION.len() {
            // (fin: el juego libre, con Dippy siguiéndote)
            self.a_fase(Fase::Libre); self.fov = FOV; self.brillo = 1.0; self.alto_ojo = 1.7; self.roll = 0.0;
            self.poner_objetivo(T::Encuentrate, 0.8); self.cara = (Cara::Feliz, self.t); self.sonido.callar();
            return;
        }
        self.linea += 1; self.linea_t = 0.0; self.linea_toda = false; self.linea_dicha = false;
        let c = GUION[self.linea].1; if c != self.cara.0 { self.cara = (c, self.t); }
    }

    /// la cámara y Dippy en la charla: miran el cielo al respirar, se da vuelta hacia Dippy, se cae de espaldas del susto
    /// (y tiembla), queda sentado en el pasto, se levanta, y al final los dos miran el domo
    fn charla_paso(&mut self, dt: f32) {
        self.linea_t += dt; let (l, lt) = (self.linea, self.linea_t);
        if GUION[l].0 == Quien::Accion && lt > 1.9 { self.siguiente_linea(); return; }
        // (la voz de la línea, cuando empieza a escribirse; el golpe de la caída)
        // (sólo Dippy tiene voz: su TTS de robot lee la línea en el momento; Tom y la narración, sólo texto)
        if !self.linea_dicha && lt >= 0.0 && GUION[l].0 != Quien::Accion {
            self.linea_dicha = true;
            if matches!(GUION[l].0, Quien::Dippy | Quien::Nadie) { self.sonido.hablar_robot(self.texto_linea(), self.ajustes.idioma); } else { self.sonido.callar(); }
        }
        let cruza = |a: f32| lt - dt < a && lt >= a;
        if l == 4 && cruza(0.05) { self.sonido.tocar("susto", 1.0, 1.0); self.sacudir(1.15, 7.5); }
        if l == 4 && cruza(0.62) { self.sonido.tocar("caida", 1.0, 1.0); self.sacudir(0.8, 6.0); }
        if l == 3 && cruza(0.1) { self.sonido.tocar("dippy_risa", 0.7, 1.0); }
        if (l == 5 || l == 2) && cruza(if l == 2 { 0.9 } else { 0.2 }) { self.sonido.tocar("dippy_bips", 0.6, 1.0); }
        if l == 14 && cruza(0.4) { self.sonido.tocar("pararse_pasto", 0.9, 1.0); }
        self.sonido.lazo("dippy_flota", 0.5); self.sonido.lazo("amb_afuera", 0.55);
        let (ax, ay, ayaw) = self.ancla; let (sy, cy) = ayaw.to_radians().sin_cos();
        let resp = respiro(self.fase_t);
        // Tom: parado, cayéndose de espaldas, sentado en el pasto y levantándose (alto del ojo, cuánto hacia atrás)
        let (h, atras) = if l < 4 { (1.7 + 0.05 * resp, 0.0) } else if l == 4 {
            let u = ((lt - 0.25) / 0.42).clamp(0.0, 1.0); (1.7 - 1.12 * u * u, 0.62 * u.sqrt())
        } else if l < 14 { (0.58 + 0.01 * (self.t * 1.6).sin(), 0.62) } else if l == 14 { let u = tramo(lt, 0.4, 1.9); (0.58 + 1.12 * u, 0.62 - 0.3 * u) } else { (1.7, 0.32) };
        self.x = ax - cy * atras; self.y = ay - sy * atras; self.alto_ojo = h;
        // Dippy: flota al lado (sube y baja), mira a Tom; en la última línea se da vuelta hacia el domo
        let bob = 0.07 * (self.t * 1.8).sin();
        self.dippy = [ax + sy * 1.5 + cy * 0.55, ay - cy * 1.5 + sy * 0.55, 1.42 + bob];
        let (dx, dy) = (self.dippy[0], self.dippy[1]);
        let al_domo = l == 17 && lt > 1.6 && lt < 6.0;
        let objetivo_yaw = if al_domo { (-dy).atan2(-dx) } else { (self.y - dy).atan2(self.x - dx) }.to_degrees() + 4.0 * (self.t * 0.7).sin();
        self.dippy_yaw += ang(objetivo_yaw - self.dippy_yaw) * (1.0 - (-dt * 4.0).exp());
        if l == 4 && lt > 0.55 && self.cara.0 != Cara::Confundida { self.cara = (Cara::Confundida, self.t); }
        let incl = if l == 4 && lt < 0.55 { 0.0 } else { GUION[l].2 };
        self.dippy_incl += (incl - self.dippy_incl) * (1.0 - (-dt * 5.0).exp());
        let boca = if matches!(GUION[l].0, Quien::Dippy | Quien::Nadie) { self.sonido.boca() } else { 0.0 };
        self.dippy_animar(dt, 0.0, boca);
        // la cámara: hacia dónde mira, el campo visual y lo rápido que gira
        let mirar = |px: f32, py: f32, ph: f32| { let (ex, ey) = (px - self.x, py - self.y); (ey.atan2(ex).to_degrees(), (ph - h).atan2((ex * ex + ey * ey).sqrt()).to_degrees()) };
        let (ty, tp) = match l {
            0 => (ayaw, 3.0 + 22.0 * resp),
            1 => (ayaw, 5.0),
            2 if lt < 0.8 => (ayaw, 3.0),
            _ if al_domo => mirar(0.0, 0.0, 5.0),
            _ => mirar(dx, dy, self.dippy[2] + 0.5),
        };
        // los gestos de Tom (su cabeza, en primera persona) en sus líneas: asiente, se echa atrás, mira alrededor, niega,
        // se mira las manos, se encoge de hombros
        let (gy, gp, gr) = match l {
            2 if lt < 0.8 => (0.0, -5.0 * (lt * 9.0).sin().max(0.0), 0.0),
            6 => (0.0, 4.0 * tramo(lt, 0.0, 0.3), -2.0 * tramo(lt, 0.0, 0.3)),
            8 => (if lt > 1.5 && lt < 4.0 { 22.0 * (((lt - 1.5) / 2.5) * std::f32::consts::TAU).sin() } else { 0.0 }, 0.0, 4.0 * tramo(lt, 0.0, 0.5)),
            10 => (if lt < 1.4 { 9.0 * (lt * 13.0).sin() * (1.0 - lt / 1.4) } else { 0.0 }, -10.0 * tramo(lt, 1.6, 2.4), 0.0),
            12 => (0.0, -28.0 * tramo(lt, 0.2, 0.9) * (1.0 - tramo(lt, 2.6, 3.4)), 0.0),
            16 => (0.0, 3.0 * (lt * 8.0).sin() * (1.0 - tramo(lt, 0.0, 0.8)), 0.0),
            _ => (0.0, 0.0, 0.0),
        };
        let (ty, tp) = (ty + gy, tp + gp);
        let fov = if l == 0 { FOV - 8.0 * resp } else { FOV };
        let rap = if l == 2 { 2.2 } else if l == 4 { 7.0 } else { 3.2 };
        let k = 1.0 - (-dt * rap).exp();
        self.yaw += ang(ty - self.yaw) * k; self.pitch += (tp - self.pitch) * k; self.fov += (fov - self.fov) * (1.0 - (-dt * 2.0).exp());
        self.brillo = 1.0 + 0.16 * resp.max(0.0) * if l <= 1 { 1.0 } else { 0.0 };
        // (el golpe al caer: un temblor que se apaga)
        if l == 4 && lt > 0.66 { let s = (1.0 - (lt - 0.66) / 0.5).max(0.0); self.yaw += s * 2.2 * (lt * 61.0).sin(); self.pitch += s * 2.8 * (lt * 47.0).cos(); }
        self.roll = if l == 4 { 7.0 * tramo(lt, 0.2, 0.6) * (1.0 - tramo(lt, 0.9, 1.6)) } else { self.roll + (gr - self.roll) * k };
    }
    /// Dippy en el juego libre: se queda flotando donde está (mirándote, con sus gestos chiquitos) y sólo te sigue si te
    /// alejás mucho; entonces vuela hasta quedar cerca, atrás a tu derecha, y se vuelve a quedar
    fn dippy_sigue(&mut self, dt: f32) {
        let (sy, cy) = self.yaw.to_radians().sin_cos();
        let d = ((self.x - self.dippy[0]).powi(2) + (self.y - self.dippy[1]).powi(2)).sqrt();
        if d > 7.0 { self.dippy_va = true; } else if d < 2.6 && self.dippy_va { self.dippy_va = false; self.saludo = self.t; self.cara = (Cara::Feliz, self.t); self.sonido.tocar("dippy_bips", 0.5, 1.1); }
        // (cada tanto cambia de cara: una cara por un ratito y vuelve a la de siempre)
        let ciclo = ((self.t / 6.5) as i32).rem_euclid(5); let en_ciclo = self.t % 6.5;
        let quiere = if self.t - self.saludo < 2.0 { Cara::Feliz } else if en_ciclo < 1.6 { [Cara::Feliz, Cara::Piensa, Cara::Guino, Cara::Abierta, Cara::Corazones][ciclo as usize] } else { Cara::Abierta };
        if quiere != self.cara.0 { self.cara = (quiere, self.t); }
        let (mut dx, mut dy) = (0.0, 0.0);
        if self.dippy_va {
            let (tx, ty) = (self.x + sy * 1.4 - cy * 0.9, self.y - cy * 1.4 - sy * 0.9);
            let k = 1.0 - (-dt * 1.6).exp(); dx = (tx - self.dippy[0]) * k; dy = (ty - self.dippy[1]) * k;
            self.dippy[0] += dx; self.dippy[1] += dy;
        }
        self.dippy[2] = 1.42 + 0.07 * (self.t * 1.8).sin();
        let v = (dx * dx + dy * dy).sqrt() / dt.max(1e-3);
        let objetivo = if v > 1.0 { dy.atan2(dx) } else { (self.y - self.dippy[1]).atan2(self.x - self.dippy[0]) }.to_degrees();
        self.dippy_yaw += ang(objetivo - self.dippy_yaw) * (1.0 - (-dt * 3.0).exp());
        self.dippy_incl += (6.0 * (self.t * 0.5).sin() - self.dippy_incl) * (1.0 - (-dt * 2.0).exp());
        self.dippy_animar(dt, (v / 4.0).min(1.0), 0.0);
    }
    /// los gestos de Dippy: la pose a la que va según la línea de la charla (saluda, se encoge de hombros, señala, se agarra
    /// la cabeza, se ríe rebotando…), con lo que habla (mueve un brazo con la voz) y si vuela (se inclina, brazos atrás).
    /// Encima, siempre, el vaivén de flotar: brazos que se mecen desfasados y el cuerpo que se balancea
    fn dippy_animar(&mut self, dt: f32, vuela: f32, boca: f32) {
        use crate::decor::Pose;
        let t = self.t;
        let mut p = Pose { brazos: [[4.0 * (t * 1.3).sin(), 10.0 + 4.0 * (t * 1.1).sin()], [4.0 * (t * 1.3 + 1.7).sin(), 10.0 + 4.0 * (t * 1.05 + 0.9).sin()]],
            cuerpo: [3.0 * (t * 0.9).sin() + 12.0 * vuela, 2.5 * (t * 0.7).sin()], cabeza: [5.0 * (t * 0.43).sin(), 0.0, 0.0], codos: [24.0 + 6.0 * (t * 1.1 + 0.4).sin(), 24.0 + 6.0 * (t * 1.05 + 1.3).sin()], ..Default::default() };
        if vuela > 0.0 { p.brazos[0][0] -= 25.0 * vuela; p.brazos[1][0] -= 25.0 * vuela; p.codos[0] -= 14.0 * vuela; p.codos[1] -= 14.0 * vuela; }
        // (al alcanzarte, saluda con la mano)
        if self.fase == Fase::Libre && t - self.saludo < 1.8 { p.brazos[1] = [12.0, 92.0]; p.giros[1] = 88.0; p.codos[1] = 78.0 + 30.0 * (t * 9.0).sin(); }
        if self.fase == Fase::Charla {
            let (l, lt) = (self.linea, self.linea_t);
            match l {
                3 => { p.cuerpo[0] += 6.0 * (t * 14.0).sin(); p.brazos[0] = [30.0, 25.0]; p.brazos[1] = [30.0, 25.0]; p.codos = [95.0, 95.0]; } // jeje (manos a la panza)
                4 => { p.brazos[0] = [25.0, 70.0]; p.brazos[1] = [25.0, 70.0]; p.codos = [110.0, 110.0]; p.cuerpo[0] = -10.0; }           // se asusta (manos a la cara)
                5 => { p.cuerpo[0] = 14.0; p.brazos[1][0] = 50.0; p.codos[1] = 12.0; }                                              // se acerca
                7 => { p.brazos[1] = [12.0, 92.0]; p.giros[1] = 88.0; p.codos[1] = 78.0 + 30.0 * (t * 8.0).sin(); }                  // saluda (el antebrazo de lado a lado)
                9 => { p.brazos[1][0] = 80.0; p.codos[1] = 4.0; p.cuerpo[0] = 6.0; }                                                // te señala (brazo derecho)
                11 => { p.brazos[0] = [140.0, 30.0]; p.brazos[1] = [140.0, 30.0]; p.codos = [118.0, 118.0]; p.cuerpo[0] = -6.0; }    // se agarra la cabeza
                13 => { p.brazos[0][1] = 85.0; p.brazos[1][1] = 85.0; p.giros = [85.0, 85.0]; p.codos = [105.0 + 15.0 * (t * 10.0).sin(), 105.0 - 15.0 * (t * 10.0).sin()]; p.cuerpo[0] += 5.0 * (t * 10.0).sin(); } // vivito y coleando (saca músculo)
                15 => { p.brazos[0] = [70.0, 12.0]; p.codos[0] = 128.0; }                                                         // la mano en el mentón
                17 => if lt < 1.6 { let e = 8.0 * (t * 6.0).sin().abs(); p.brazos[0] = [10.0, 30.0 + e]; p.brazos[1] = [10.0, 30.0 + e]; p.codos = [85.0, 85.0]; } // ni idea (palmas arriba)
                      else if lt < 6.0 { p.brazos[1] = [85.0, 15.0]; p.codos[1] = 4.0; },                                         // señala el domo
                _ => {}
            }
            let _ = lt;
            // (al hablar, el brazo derecho acompaña la voz si no está haciendo otra cosa)
            if boca > 0.1 && !matches!(l, 7 | 9 | 11 | 15 | 17) { p.brazos[1][0] += 18.0 + 25.0 * boca; p.codos[1] += 25.0 + 30.0 * boca; p.cuerpo[0] += 3.0 * boca; }
        }
        // (la segunda charla: habla moviendo un brazo; al final contesta mirando abajo —triste: «¿qué haré?»— o al cielo)
        if self.cap2 == 3 {
            if boca > 0.1 { p.brazos[1][0] += 18.0 + 25.0 * boca; p.codos[1] += 25.0 + 30.0 * boca; }
            if self.c2.0 == C2_FIN {
                if self.eleccion == Some(0) { p.cabeza[2] = 32.0; p.cuerpo[0] += 8.0; p.brazos = [[-6.0, 4.0], [-6.0, 4.0]]; p.codos = [6.0, 6.0]; }
                else { p.cabeza[2] = -38.0; p.cuerpo[0] -= 6.0; p.brazos[0][1] = 30.0; p.brazos[1][1] = 30.0; p.codos = [30.0, 30.0]; }
            }
        }
        // (flotar en arcos: el estirón sigue al vaivén —se estira al subir rápido, se aplasta abajo al frenar— y, al
        // hablar, asiente con las sílabas fuertes)
        let fl = (t * 1.8).sin(); p.estira += 0.035 * (t * 1.8).cos().abs() - 0.05 * (-fl).max(0.0).powi(2);
        if boca > 0.1 { p.estira += 0.05 * boca; p.cabeza[2] += 8.0 * boca; p.cabeza[1] += 5.0 * ((t * 0.7).sin()).signum(); }
        // (la acción secundaria: cada tanto, sin que nadie se lo pida, mira a un costado, da un saltito o estira los
        // brazos; no en la charla, que tiene sus gestos)
        let quieto = self.fase == Fase::Libre && self.cap2 != 3 && vuela < 0.2;
        if quieto {
            let n = (t / 5.5).floor(); let u = t - n * 5.5; let h = ((n * 12.9898).sin() * 43758.545).fract().abs();
            if u < 1.4 {
                let e = (u / 1.4 * std::f32::consts::PI).sin();
                if h < 0.4 { p.cabeza[0] += 38.0 * e * if h < 0.2 { 1.0 } else { -1.0 }; p.cabeza[1] += 8.0 * e; }       // mira a un costado
                else if h < 0.7 { if u < 0.18 { p.estira -= 0.16; p.sube -= 0.05; } else if u < 0.6 { p.estira += 0.14; p.sube += 0.16 * e; } } // saltito
                else { p.brazos[0][1] += 70.0 * e; p.brazos[1][1] += 70.0 * e; p.codos[0] -= 18.0 * e; p.codos[1] -= 18.0 * e; p.estira += 0.08 * e; p.cabeza[2] -= 12.0 * e; } // se estira
            }
        }
        // (la anticipación: si la pose cambia mucho de golpe, primero va un poco para el otro lado y se aplasta; después
        // el resorte la lleva y se pasa —el estirón rebota—)
        let o = &self.dippy_obj; let mut salto = 0.0;
        for i in 0..2 { for j in 0..2 { salto += (p.brazos[i][j] - o.brazos[i][j]).abs(); } salto += (p.cuerpo[i] - o.cuerpo[i]).abs() + 0.5 * (p.codos[i] - o.codos[i]).abs(); }
        for i in 0..3 { salto += (p.cabeza[i] - o.cabeza[i]).abs(); }
        if salto > 40.0 {
            let (q, v) = (&self.dippy_pose, &mut self.dippy_vel);
            for i in 0..2 { for j in 0..2 { v.brazos[i][j] -= (p.brazos[i][j] - q.brazos[i][j]) * 2.2; } v.cuerpo[i] -= (p.cuerpo[i] - q.cuerpo[i]) * 1.6; }
            v.estira -= 1.6; v.sube -= 0.25;
        }
        self.dippy_obj = p;
        // (resortes en vez de acercarse parejo: cada parte llega a su tiempo y se pasa un poco —seguimiento y acción
        // superpuesta—: el cuerpo primero, los brazos rápidos y elásticos, la cabeza atrasada, el estirón que tiembla)
        let (q, v) = (&mut self.dippy_pose, &mut self.dippy_vel);
        let pasos = (dt / (1.0 / 60.0)).ceil().clamp(1.0, 4.0) as usize; let h = dt / pasos as f32;
        let res = |x: &mut f32, vv: &mut f32, obj: f32, w: f32, z: f32| { for _ in 0..pasos { *vv += (w * w * (obj - *x) - 2.0 * z * w * *vv) * h; *x += *vv * h; } };
        for i in 0..2 { for j in 0..2 { res(&mut q.brazos[i][j], &mut v.brazos[i][j], p.brazos[i][j], 13.0, 0.42); } res(&mut q.cuerpo[i], &mut v.cuerpo[i], p.cuerpo[i], 8.0, 0.5); }
        for i in 0..3 { res(&mut q.cabeza[i], &mut v.cabeza[i], p.cabeza[i], 6.5, 0.48); }
        res(&mut q.estira, &mut v.estira, p.estira, 17.0, 0.28); res(&mut q.sube, &mut v.sube, p.sube, 11.0, 0.45);
        // (los codos un poco atrasados respecto del hombro —el antebrazo se arrastra— y nunca para atrás: si el resorte se
        // pasa de derecho, el codo se traba en 0 como uno de verdad)
        for i in 0..2 { res(&mut q.giros[i], &mut v.giros[i], p.giros[i], 9.0, 0.6); }
        for i in 0..2 { res(&mut q.codos[i], &mut v.codos[i], p.codos[i].clamp(0.0, 150.0), 10.0, 0.5); if q.codos[i] < 0.0 { q.codos[i] = 0.0; v.codos[i] = v.codos[i].max(0.0); } q.codos[i] = q.codos[i].min(150.0); }
        q.estira = q.estira.clamp(-0.3, 0.35);
    }
    /// cuánto estás afuera del domo (0 adentro, 1 afuera; en el medio cerca de la pared: el vidrio y la luz se funden)
    fn afuera_k(&self) -> f32 { let r = (self.x * self.x + self.y * self.y).sqrt(); tramo(r, R - 1.3, R + 1.3) }
    /// la distorsión al acercarse a la puerta negra (0 lejos, 1 pegado) y lo apagada que está la imagen (el apagón de
    /// tele vieja: se aplasta a una raya, a un punto y negro; al volver, al revés)
    pub fn distorsion(&self) -> (f32, f32) {
        if self.cap2 >= 4 || matches!(self.fase, Fase::Cruce | Fase::Otro) { return (0.0, 0.0); }
        let (nx, ny, _) = crate::campo::NEGRO; let d = ((self.x - nx).powi(2) + (self.y - ny).powi(2)).sqrt();
        let mut g = tramo(-d, -34.0, -3.0).powf(1.6);
        let mut a = 0.0;
        if let Some(t0) = self.apagando { let e = self.t - t0; a = (e / 1.1).min(1.0); g = g.max(1.0); }
        if let Some(t0) = self.volviendo { let e = self.t - t0; a = 1.0 - tramo(e, 0.3, 1.2); g = (1.0 - tramo(e, 0.3, 2.4)) * 0.8; }
        (g, a)
    }
    /// la puerta: pegado a ella, la imagen se apaga; a oscuras te lleva de vuelta al domo y la imagen vuelve
    fn puerta_paso(&mut self) {
        let (nx, ny, _) = crate::campo::NEGRO; let d = ((self.x - nx).powi(2) + (self.y - ny).powi(2)).sqrt();
        let (g, _) = self.distorsion(); self.sonido.lazo("estatica", (g * 0.9).min(0.9));
        if self.apagando.is_none() && self.volviendo.is_none() && d < crate::campo::NEGRO.2 * 0.5 + 1.2 { self.apagando = Some(self.t); self.sonido.tocar("apagon", 1.0, 1.0); self.dedos.clear(); }
        if let Some(t0) = self.apagando {
            if self.t - t0 > 2.0 {
                // (de vuelta en el domo, al lado de la cama, como al despertar; Dippy aparece al lado)
                let (x, y, _, yaw, pitch, _) = cine_camara(CINE_FIN);
                self.x = x; self.y = y; self.yaw = yaw; self.pitch = pitch; self.vel = 0.0;
                let (sy, cy) = self.yaw.to_radians().sin_cos(); self.dippy = [x + sy * 1.4 + cy * 0.8, y - cy * 1.4 + sy * 0.8, 1.42];
                self.apagando = None; self.volviendo = Some(self.t); self.sonido.tocar("reinicio", 0.9, 1.0);
            }
        }
        if let Some(t0) = self.volviendo { if self.t - t0 > 2.6 { self.volviendo = None; } }
    }

    /// el botón de los pulmones: centro, radio y escala (None si no se ve)
    fn boton(&self) -> Option<(f32, f32, f32, f32)> {
        let (e, a) = match self.fase { Fase::Pulmones => (self.fase_t - 2.2, 1.0), Fase::Charla => (9.0, 1.0 - self.fase_t / 0.45), _ => return None };
        if e < 0.0 || a <= 0.0 { return None; }
        // (entra con un rebote: sale de 0 y se pasa un poco)
        let u = (e / 0.55).min(1.0); let pop = 1.0 + 2.7 * (u - 1.0).powi(3) + 1.7 * (u - 1.0).powi(2);
        let (an, al) = self.pant; let r = al * 0.105;
        Some((an * 0.5, al * 0.79, r, pop * if self.fase == Fase::Charla { 0.9 + 0.1 * a } else { 1.0 }))
    }

    // ---- el tacto: mitad izquierda = joystick (aparece donde se apoya el dedo), el resto = mirar
    pub fn dedo_abajo(&mut self, id: i32, x: f32, y: f32, ancho: f32) {
        match self.fase {
            Fase::Menu => { self.tocar_menu(x, y); return; }
            Fase::Cine => { self.fin_cine(); return; }
            Fase::Charla => { self.avanzar(); return; }
            Fase::Libre => if self.tocar_cap2(x, y) { return; },
            Fase::Otro => if self.c3_tocar(x, y) { return; },
            Fase::Cap4 => if self.c4_tocar(x, y) { return; },
            Fase::Cruce => return,
            Fase::Pulmones => if let Some((cx, cy, r, _)) = self.boton() {
                if (x - cx).powi(2) + (y - cy).powi(2) < (r * 1.3).powi(2) { self.empezar_charla(); return; }
            },
            _ => {}
        }
        let palanca = self.insp.is_none() && x < ancho * 0.45 && !self.dedos.iter().any(|d| d.palanca);
        self.dedos.retain(|d| d.id != id);
        self.dedos.push(Dedo { id, palanca, x0: x, y0: y, x, y });
    }
    pub fn dedo_mueve(&mut self, id: i32, x: f32, y: f32, alto: f32) {
        if let Some(d) = self.dedos.iter_mut().find(|d| d.id == id) {
            if !d.palanca && self.insp.is_some() {
                if let Some(i) = self.insp.as_mut() { i.yaw += (x - d.x) / alto * 220.0; i.pitch = (i.pitch + (y - d.y) / alto * 160.0).clamp(-80.0, 80.0); }
            } else if !d.palanca {
                let (dx, dy) = (x - d.x, y - d.y); d.x = x; d.y = y;
                if self.fase == Fase::Cap4 && self.c4_girar(dx, dy, alto) { return; }
                let k = self.ajustes.sensibilidad;
                self.yaw -= dx / alto * 110.0 * k;
                self.pitch = (self.pitch - dy / alto * 80.0 * k).clamp(-85.0, 85.0);
                return;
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
    pub fn paso(&mut self, dt: f32, ancho: f32, alto: f32) {
        let dt = dt.min(0.1); self.t += dt; self.fase_t += dt; self.pant = (ancho, alto);
        let (x0, y0, yaw0) = (self.x, self.y, self.yaw);
        match self.fase {
            Fase::Menu => { self.menu_paso(dt); self.dedos.clear(); return; }
            Fase::Cine => { self.cine_paso(dt); self.dedos.clear(); return; }
            Fase::Charla => { self.charla_paso(dt); self.dedos.clear(); return; }
            Fase::Cruce => { self.c3_cruce_paso(dt); self.dedos.clear(); return; }
            Fase::Cap4 => { self.c4_paso(dt, alto);
                // (el gesto de reposo con la pistola: sólo quieto, con nada agarrado y fuera de la huida)
                if self.vel < 0.4 && self.c4.as_ref().map_or(false, |c| c.mold.agarre.is_none() && c.etapa < cap4::Etapa::Huida && c.recuerdo.is_none()) { self.c3_reposo(); }
                return; }
            _ => {}
        }
        // (terminado el capítulo 2, la puerta negra es un portal: ya no hay interferencia)
        if self.fase == Fase::Libre && self.cap2 >= 4 { self.c3_portal_paso(dt); if self.fase == Fase::Cruce { return; } } else if self.fase != Fase::Otro { self.puerta_paso(); }
        if self.apagando.is_some() { self.dedos.clear(); self.sonido.lazo("dippy_flota", 0.0); return; }
        if self.cap2 == 3 { self.charla2_paso(dt); self.dedos.clear(); return; }
        if self.insp.is_some() { self.dippy_sigue(dt); return; }
        let adentro0 = self.adentro();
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
        // (los pasos: uno cada medio ciclo del balanceo, en pasto o en el piso del domo, cada uno un poco distinto)
        if mag > 0.05 {
            let antes = (self.paso / std::f32::consts::PI) as i32; self.paso += dt * v * 2.2;
            if (self.paso / std::f32::consts::PI) as i32 != antes {
                let tono = 0.94 + 0.12 * ((self.paso * 7.31).sin() * 0.5 + 0.5); let otro = (self.paso / std::f32::consts::PI) as i32 % 2 == 0;
                let n = if self.fase == Fase::Otro { if self.x > crate::otro::PUERTA_X { if otro { "paso_piso2" } else { "paso_piso" } } else if otro { "paso_cristal2" } else { "paso_cristal" } }
                    else { match (self.adentro(), otro) { (true, false) => "paso_piso", (true, true) => "paso_piso2", (false, false) => "paso_pasto", (false, true) => "paso_pasto2" } };
                self.sonido.tocar(n, 0.5 + 0.15 * mag, tono);
                if self.fase == Fase::Otro { self.c3_pisada(); }
            }
        }
        if self.adentro() != adentro0 && self.fase != Fase::Otro { self.sonido.tocar("entrar_domo", 0.6, 1.0); }
        // (el ambiente: adentro el zumbido del domo y el campo apagado; afuera el viento y los pájaros; del otro lado, nada)
        let adentro = self.adentro(); let lejos = self.fase == Fase::Otro;
        self.sonido.lazo("amb_adentro", if adentro && !lejos { 0.6 } else { 0.0 }); self.sonido.lazo("amb_afuera", if lejos { 0.0 } else if adentro { 0.22 } else { 0.7 });
        if matches!(self.fase, Fase::Libre | Fase::Otro) {
            let d = ((self.dippy[0] - self.x).powi(2) + (self.dippy[1] - self.y).powi(2)).sqrt(); self.sonido.lazo("dippy_flota", (0.5 / (1.0 + d * 0.4)).min(0.5));
        } else { self.sonido.lazo("dippy_flota", 0.0); }
        // (los sonidos del objetivo: al aparecer y al cumplirse)
        if let Some((t0, h, _)) = self.objetivo { if !self.objetivo_sono && self.t >= t0 && h.is_none() { self.objetivo_sono = true; self.sonido.tocar("obj_nuevo", 0.8, 1.0); } }
        // (para la mano: la velocidad y el giro de verdad, suavizados)
        let k = (dt * 8.0).min(1.0);
        self.vel += (((self.x - x0).powi(2) + (self.y - y0).powi(2)).sqrt() / dt.max(1e-3) - self.vel) * k;
        self.giro_v += ((self.yaw - yaw0) / dt.max(1e-3) - self.giro_v) * k;
        // «Ir afuera»: se cumple al salir del domo y aparece el botón de respirar
        if self.fase == Fase::Afuera && (self.x * self.x + self.y * self.y).sqrt() > R + 1.0 {
            if let Some((t0, None, s)) = self.objetivo { self.objetivo = Some((t0, Some(self.t), s)); self.sonido.tocar("obj_hecho", 0.9, 1.0); }
            self.a_fase(Fase::Pulmones);
        }
        if self.fase == Fase::Libre { self.dippy_sigue(dt); }
        if self.fase == Fase::Otro { self.c3_otro_paso(dt);
            // (con la pistola agarrada empieza solo el capítulo 4)
            if self.c3_arma_hace().map_or(false, |a| a > 3.0) { self.c4_empezar(0, false); } }
    }

    fn chocar(&mut self) {
        if self.fase == Fase::Otro { let (x, y) = self.c3_chocar(self.x, self.y); self.x = x; self.y = y; return; }
        let (mut x, mut y) = (self.x, self.y);
        // (el portal abierto: por la puerta negra se pasa)
        let portal = self.portal_abierto() && y.abs() < 1.45 && x > 100.0;
        // la pared del domo: sólo se cruza por los arcos
        let r = (x * x + y * y).sqrt(); let banda = 0.45;
        if r > 0.01 && (r - R).abs() < banda {
            let por_arco = PUERTAS.iter().any(|&a| { let (s, c) = a.sin_cos(); x * c + y * s > 0.0 && (-x * s + y * c).abs() < ARCO_MA - 0.35 });
            if !por_arco { let nr = if r < R { R - banda } else { R + banda }; x *= nr / r; y *= nr / r; }
        }
        // el borde del mundo: la pared del domo del cielo
        let lim = crate::campo::RM - 1.5; if r > lim && !portal { x *= lim / r; y *= lim / r; }
        // la cama y el cuadrado negro (cajas), el robot, las macetas, los troncos y los molinos (círculos) y la mesa curva
        for &(x0, x1, y0, y1) in self.interior.cajas.iter().chain(self.campo.cajas.iter().filter(|_| !portal)) {
            if x > x0 && x < x1 && y > y0 && y < y1 {
                let (dl, dr, dd, du) = (x - x0, x1 - x, y - y0, y1 - y); let mn = dl.min(dr).min(dd).min(du);
                if mn == dl { x = x0 } else if mn == dr { x = x1 } else if mn == dd { y = y0 } else { y = y1 }
            }
        }
        let robot_echado = self.fase < Fase::Charla;
        for (k, &(cx, cy, r)) in self.interior.circulos.iter().chain(self.campo.troncos.iter()).enumerate() {
            if k == 0 && !robot_echado { continue; }
            let (dx, dy) = (x - cx, y - cy); let d = (dx * dx + dy * dy).sqrt();
            if d < r && d > 0.001 { x = cx + dx / d * r; y = cy + dy / d * r; }
        }
        let (ri, ro, g0, g1) = self.interior.mesa; let rr = (x * x + y * y).sqrt(); let g = y.atan2(x).to_degrees();
        if rr > ri && rr < ro && g > g0 && g < g1 { x *= ri / rr; y *= ri / rr; }
        self.x = x; self.y = y;
    }

    /// disparar un golpe de cámara (cámara viva): fuerza ~0.3 un pasito, ~1 un susto fuerte; hz la aspereza del temblor
    pub fn sacudir(&mut self, fuerza: f32, hz: f32) { self.golpe_t = self.t; self.golpe_fuerza = fuerza; self.golpe_hz = hz; }

    /// el movimiento de cámara viva de este cuadro: el corrimiento del ojo y los grados de más de yaw, pitch y roll.
    /// Mezcla la cámara en mano (según la fase) con el golpe que esté activo
    fn camara_mov(&self) -> (V3, f32, f32, f32) {
        // cuánta cámara en mano según el momento: nada en el menú y con la imagen apagada; poca al mirar algo de cerca o
        // en diálogo; en el cruce ya tiene la suya; normal el resto
        let nivel = if self.fase == Fase::Menu || self.apagando.is_some() { 0.0 }
            else if self.fase == Fase::Cruce { 0.0 }
            else if self.insp.is_some() { 0.22 }
            else if self.fase == Fase::Cine { 0.42 }
            else if self.fase == Fase::Charla || self.cap2 == 3 { 0.5 }
            else { 1.0 };
        let (mut dp, mut dyaw, mut dpitch, mut droll) = crate::camara::viva(self.t, nivel, self.vel, self.paso);
        let (gy, gp, gr, gz) = crate::camara::golpe(self.t - self.golpe_t, self.golpe_fuerza, self.golpe_hz);
        dyaw += gy; dpitch += gp; droll += gr; dp[1] += gz;
        (dp, dyaw, dpitch, droll)
    }

    pub fn ojo(&self) -> V3 {
        if self.fase == Fase::Cruce { let c = self.c3.cam; return w(c[0], c[1], c[2]); }
        if self.fase == Fase::Cap4 { if let Some(o) = self.c4_ojo() { return o; } }
        let libre = matches!(self.fase, Fase::Afuera | Fase::Pulmones | Fase::Libre | Fase::Otro);
        w(self.x, self.y, self.alto_ojo + if libre { (self.paso * 2.0).sin() * 0.035 } else { 0.0 })
    }

    /// el cuadro para `Motor::poner_cuadro`
    pub fn cuadro(&self, ancho: f32, alto: f32) -> Cuadro {
        let (dojo, dyaw, dpitch, droll) = self.camara_mov();
        let ojo = add(self.ojo(), dojo); let (sy, cy) = (self.yaw + dyaw).to_radians().sin_cos(); let (sp, cp) = (self.pitch + dpitch).to_radians().sin_cos();
        let fr = [cp * cy, sp, -cp * sy];
        // (ladeada: «arriba» gira hacia la derecha de la cámara)
        let der = norm(cruz(fr, [0.0, 1.0, 0.0])); let arr = cruz(der, fr); let (sr, cr) = (self.roll + droll).to_radians().sin_cos();
        let vista = mat::mirar(ojo, add(ojo, fr), add(esc(arr, cr), esc(der, sr)));
        let t = 1.0 / (self.fov.to_radians() / 2.0).tan(); let asp = ancho / alto.max(1.0);
        // (el plano cercano lejos del ojo para que la profundidad de 16 bits alcance hasta el borde del mundo; en la cama, cerca)
        let (n, f) = (if self.fase == Fase::Cine { 0.06f32 } else { 0.2 }, 1500.0f32);
        let mut pr = [0.0; 16]; pr[0] = t / asp; pr[5] = t; pr[10] = (f + n) / (n - f); pr[11] = -1.0; pr[14] = 2.0 * f * n / (n - f);
        let vp = mat::mul(&pr, &vista);
        // (principal cálida y relleno frío en relación ~3:1; adentro el vidrio filtra un poco el sol; niebla moderada que
        // funde lo lejano con la bruma del horizonte del cielo)
        let fuera = self.afuera_k(); let k_sol = 0.8 + 0.15 * fuera;
        let expo = EXPO * self.brillo;
        let luz = Luz { sol: norm(SOL), sol_c: lin3([1.0, 0.93, 0.82]).map(|x| x * 2.05 * k_sol), amb_s: lin3([0.58, 0.74, 1.0]).map(|x| x * 1.02),
            amb_g: lin3([0.86, 0.84, 0.78]).map(|x| x * 0.72), nie: Niebla { c: niebla_para(HORIZONTE, EXPO).map(|x| x * 0.96), a: 45.0, b: 560.0, m: 1.0 - 0.93 * self.c3_cerca_portal(), s: [0.0; 3] }, expo };
        // del otro lado: sólo el vacío, el camino, la sala y Dippy (el mundo de acá ni se manda)
        if self.fase == Fase::Cap4 { let mut items = vec![]; self.c4_items(ojo, &mut items); let efectos = self.c4_efectos(ojo, der, arr);
            return Cuadro { vp, pos: ojo, luz: self.c4_luz(), agua_y: None, suelo_y: None, tiempo: self.t, luces: vec![], esp: vec![], items, efectos }; }
        let vista_otro = self.c3_vista();
        let efectos = if self.en_otro() || self.c3.portal.is_some() { self.c3_efectos(ojo, der, arr) } else { vec![] };
        if self.en_otro() {
            let mut items = vec![]; self.otro.items(&vista_otro, ojo, &mut items);
            // (dándose vuelta en el cruce: por la puerta se ve el mundo verde, hasta que se quema)
            let mundo = self.c3_ve_mundo(); if mundo { items.extend(self.fijos.iter().cloned()); self.campo.items(self.x, self.y, self.t, &mut items); }
            if self.fase == Fase::Otro || self.fase_t >= cap3::C_CORTE {
                let d = self.dippy; let cuadro = self.cara.0.cuadro(self.t - self.cara.1, 0.0);
                let mut pose = self.dippy_pose; pose.cabeza[1] += self.dippy_incl;
                let (ax, ay) = (0.05 * (self.t * 0.9).sin(), 0.035 * (self.t * 1.8).sin());
                self.interior.dippy.items(w(d[0] + ax, d[1] + ay, d[2]), self.dippy_yaw, cuadro, &pose, &mut items);
            }
            let luz = if mundo { Luz { nie: Niebla { m: 0.12, c: [0.0; 3], ..luz.nie }, ..luz } } else { self.c3_luz() };
            return Cuadro { vp, pos: ojo, luz, agua_y: None, suelo_y: None, tiempo: self.t, luces: vec![], esp: vec![], items, efectos };
        }
        let mut items = self.fijos.clone();
        if !self.solo_afuera {
            items.extend(self.adentro.iter().cloned());
            // el vidrio: esmerilado si estás adentro, casi transparente si estás afuera
            // (adentro el esmerilado, afuera el casi transparente; cerca de la pared, los dos fundidos)
            for (cara, a) in [(0usize, 1.0 - fuera), (1, fuera)] {
                let nivel = ((1.0 - a) * 4.0).round() as usize; if nivel >= 4 { continue; }
                for g in &self.gajos { let mut g = g.clone(); g.mat = self.vidrio[cara][nivel]; items.push(g); }
            }
            let tom = if self.fase == Fase::Cine { cine_tom(self.fase_t) } else { None };
            self.interior.items(self.t, ojo, tom, self.fase < Fase::Charla, &mut items);
            let brillo = match self.cap2 { 0 if self.fase == Fase::Libre => Some(crate::decor::cuadro_pos()), 2 => Some(crate::decor::papeles_pos()), _ => None };
            self.interior.objetos(self.t, ojo, self.fase == Fase::Libre && self.cap2 == 0, self.cap2 < 3, brillo, &mut items);
            if self.fase >= Fase::Charla {
                // (la boca de Dippy se mueve con su voz)
                let habla = (self.fase == Fase::Charla && matches!(GUION[self.linea].0, Quien::Dippy | Quien::Nadie)) || (self.cap2 == 3 && self.quien_c2() == Quien::Dippy);
                let d = self.dippy; let cuadro = self.cara.0.cuadro(self.t - self.cara.1, if habla { self.sonido.boca() } else { 0.0 });
                let mut pose = self.dippy_pose; pose.cabeza[1] += self.dippy_incl;
                // (flota en arcos chiquitos, un ocho lento, no sólo para arriba y abajo)
                let (ax, ay) = (0.05 * (self.t * 0.9).sin(), 0.035 * (self.t * 1.8).sin());
                self.interior.dippy.items(w(d[0] + ax, d[1] + ay, d[2]), self.dippy_yaw, cuadro, &pose, &mut items);
            }
        }
        self.campo.items(self.x, self.y, self.t, &mut items);
        self.otro.items(&vista_otro, ojo, &mut items);
        Cuadro { vp, pos: ojo, luz, agua_y: None, suelo_y: None, tiempo: self.t, luces: vec![], esp: vec![], items, efectos }
    }

    /// el HUD: en el juego, los FPS, el joystick, el objetivo y el botón de respirar; en la cinemática, las barras, los
    /// párpados y el negro; en la charla, las barras y el cuadro de diálogo
    pub fn hud(&self, ancho: f32, alto: f32) -> Vec<(i64, Vec<f32>)> {
        let mut v: Vec<f32> = Vec::with_capacity(8192); let mut f: Vec<f32> = Vec::with_capacity(8192);
        let k = alto / 720.0; let negro = [0.0, 0.0, 0.0, 1.0]; let idi = self.ajustes.idioma;
        if self.fase == Fase::Menu { return self.menu_hud(ancho, alto); }
        // (la imagen se apaga en la puerta: sin HUD hasta que vuelve)
        if self.apagando.is_some() || self.volviendo.map_or(false, |t0| self.t - t0 < 1.4) { return vec![]; }
        if self.fase == Fase::Cine {
            let c = self.fase_t;
            let barras = alto * 0.1 * (1.0 - tramo(c, CINE_FIN - 1.0, CINE_FIN));
            hud::rect(&mut v, 0.0, 0.0, ancho, barras, negro); hud::rect(&mut v, 0.0, alto - barras, ancho, barras, negro);
            // (los párpados, con el borde difuso)
            let p = parpado(c) * alto * 0.5;
            if p > 0.5 {
                let b = 40.0 * k;
                hud::rect(&mut v, 0.0, 0.0, ancho, p, negro); hud::degradado(&mut v, 0.0, p, ancho, b, negro, [0.0; 4]);
                hud::rect(&mut v, 0.0, alto - p, ancho, p, negro); hud::degradado(&mut v, 0.0, alto - p - b, ancho, b, [0.0; 4], negro);
            }
            let n = cine_negro(c); if n > 0.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, n]); }
            let s = textos::t(idi, T::Saltar); let tt = 12.0 * k; let es = 2.5 * k;
            hud::texto_fino(&mut f, ancho - hud::ancho_fino(tt, es, s) - 26.0 * k, alto - barras * 0.5 - tt * 0.55, tt, es, [1.0, 1.0, 1.0, 0.5], s);
            return vec![(TEX_HUD, v), (TEX_LETRAS, f)];
        }
        if self.fase == Fase::Charla { self.charla_hud(ancho, alto, &mut v, &mut f); return vec![(TEX_HUD, v), (TEX_LETRAS, f)]; }
        if self.fase == Fase::Cruce { let mut g = vec![]; self.c3_hud(ancho, alto, &mut g, &mut f); g.push((TEX_LETRAS, f)); return g; }
        if self.fase == Fase::Cap4 && self.c4.as_ref().map_or(false, |c| c.recuerdo.is_some() || c.fin_t.is_some()) { let mut g = vec![]; self.c4_hud(ancho, alto, &mut g, &mut f); g.push((TEX_LETRAS, f)); return g; }
        let blanco: Col = [1.0, 1.0, 1.0, 0.95];
        let m = &self.med;
        let linea = format!("{:.0} FPS   POTENCIAL {:.0} FPS   {:.2} MS", m.fps, m.potencial, m.ms);
        let x0 = 18.0 * k; let y0 = 14.0 * k; let t = 18.0 * k;
        hud::texto_sombra(&mut v, x0, y0, t, blanco, &linea);
        let sub = format!("DOMO AERO BETA  {}", self.placa.to_uppercase());
        hud::texto(&mut v, x0, y0 + t + 4.0 * k, 13.0 * k, [1.0, 1.0, 1.0, 0.6], &sub[..sub.len().min(60)]);
        // (al salir de la cinemática, los controles aparecen de a poco)
        let ap = if self.fase == Fase::Afuera { tramo(self.fase_t, 0.3, 1.2) } else { 1.0 };
        let r = alto * 0.13; let ap = if self.insp.is_some() || self.cap2 == 3 { 0.0 } else { ap };
        match self.palanca(alto) {
            Some((cx, cy, dx, dy)) => {
                hud::disco(&mut v, cx, cy, r, [0.10, 0.35, 0.60, 0.22]); hud::anillo(&mut v, cx, cy, r, 3.0 * k, [1.0, 1.0, 1.0, 0.6]);
                hud::disco(&mut v, cx + dx * r, cy + dy * r, r * 0.42, [1.0, 1.0, 1.0, 0.78]);
            }
            None => {
                let (cx, cy) = (ancho * 0.12, alto * 0.74);
                hud::disco(&mut v, cx, cy, r, [0.10, 0.35, 0.60, 0.14 * ap]); hud::anillo(&mut v, cx, cy, r, 2.5 * k, [1.0, 1.0, 1.0, 0.4 * ap]);
                hud::disco(&mut v, cx, cy, r * 0.42, [1.0, 1.0, 1.0, 0.4 * ap]);
                let s = textos::t(idi, T::Mover); let tt = 13.0 * k; let es = 3.0 * k;
                hud::texto_fino(&mut f, cx - hud::ancho_fino(tt, es, s) / 2.0, cy + r + 12.0 * k, tt, es, [1.0, 1.0, 1.0, 0.8 * ap], s);
            }
        }
        if ap > 0.0 && !self.dedos.iter().any(|d| !d.palanca) && self.fase != Fase::Cap4 {
            let s = textos::t(idi, T::Mirar); let tt = 13.0 * k; let es = 3.0 * k;
            hud::texto_fino(&mut f, ancho * 0.84 - hud::ancho_fino(tt, es, s) / 2.0, alto * 0.74 + r * 0.55 + 14.0 * k, tt, es, [1.0, 1.0, 1.0, 0.8 * ap], s);
            hud::anillo(&mut v, ancho * 0.84, alto * 0.74, r * 0.55, 2.0 * k, [1.0, 1.0, 1.0, 0.3 * ap]);
        }
        self.objetivo_hud(ancho, alto, &mut v, &mut f);
        let mut grupos = vec![(TEX_HUD, v)];
        // el botón de respirar: los pulmones transparentes, que laten despacio como una respiración (con el aura al
        // inspirar) y una onda que sale cada tanto para invitar a tocarlo
        if let Some((cx, cy, r, e)) = self.boton() {
            let ciclo = (self.t / 3.2).fract(); let ins = (ciclo * std::f32::consts::TAU).sin() * 0.5 + 0.5;
            let l = 2.0 * r * e * (1.0 + 0.045 * ins);
            let mut o = vec![]; let u = (self.t / 3.2 + 0.5).fract();
            hud::anillo(&mut o, cx, cy, r * (1.0 + 0.5 * u) * e, 2.0 * k, [1.0, 1.0, 1.0, 0.45 * (1.0 - u) * (1.0 - u)]);
            grupos.push((TEX_HUD, o));
            let mut a0 = vec![]; hud::imagen(&mut a0, cx, cy, l, 1.0 - ins * 0.6); grupos.push((self.pulmones[0], a0));
            let mut a1 = vec![]; hud::imagen(&mut a1, cx, cy, l, ins * 0.9); grupos.push((self.pulmones[1], a1));
            let s = textos::t(idi, T::Respirar); let tt = 13.0 * k; let es = 3.5 * k;
            hud::texto_fino(&mut f, cx - hud::ancho_fino(tt, es, s) / 2.0 + 1.2 * k, cy + r * e + 14.0 * k, tt, es, [0.0, 0.05, 0.12, 0.3], s);
            hud::texto_fino(&mut f, cx - hud::ancho_fino(tt, es, s) / 2.0, cy + r * e + 12.6 * k, tt, es, [1.0, 1.0, 1.0, 0.9], s);
        }
        self.cap2_hud(ancho, alto, &mut grupos, &mut f);
        self.c3_hud(ancho, alto, &mut grupos, &mut f);
        if self.fase == Fase::Cap4 { self.c4_hud(ancho, alto, &mut grupos, &mut f); }
        grupos.push((TEX_LETRAS, f));
        grupos
    }

    /// la charla: barras de cine y, abajo, el cuadro de diálogo (vidrio oscuro con el nombre de quien habla en una
    /// pastilla de su color; el texto aparece letra por letra y una flechita late cuando se puede seguir)
    fn charla_hud(&self, ancho: f32, alto: f32, v: &mut Vec<f32>, f: &mut Vec<f32>) {
        let negro = [0.0, 0.0, 0.0, 1.0];
        let barras = alto * 0.075 * tramo(self.fase_t, 0.0, 0.8);
        hud::rect(v, 0.0, 0.0, ancho, barras, negro); hud::rect(v, 0.0, alto - barras, ancho, barras, negro);
        let q = GUION[self.linea].0; let s = self.texto_linea(); let lt = self.linea_t;
        if q == Quien::Accion || lt < 0.0 { return; }
        self.caja_dialogo(ancho, alto, barras, q, s, lt, self.linea_toda, v, f);
    }
    /// el cuadro de diálogo de abajo (las dos charlas): el panel de vidrio, el nombre en su pastilla, el texto letra por
    /// letra y la flechita cuando se puede seguir
    fn caja_dialogo(&self, ancho: f32, alto: f32, barras: f32, q: Quien, s: &str, lt: f32, toda: bool, v: &mut Vec<f32>, f: &mut Vec<f32>) {
        let k = alto / 720.0;
        let ent = tramo(lt, 0.0, 0.22);
        let pw = (ancho * 0.78).min(1060.0 * k); let ph = 144.0 * k; let px = (ancho - pw) * 0.5; let py = alto - barras - ph - 18.0 * k + (1.0 - ent) * 12.0 * k;
        let narra = q == Quien::Narra;
        // (el panel: vidrio azul noche, un filo claro arriba)
        hud::redondo(v, px, py, pw, ph, 18.0 * k, [0.02, 0.07, 0.15, (if narra { 0.42 } else { 0.62 }) * ent]);
        hud::rect(v, px + 18.0 * k, py + 1.0 * k, pw - 36.0 * k, 1.5 * k, [1.0, 1.0, 1.0, 0.22 * ent]);
        // (el nombre)
        let (nombre, col): (&str, Col) = match q { Quien::Tom => ("Tom", [1.0, 0.84, 0.6, 1.0]), Quien::Dippy => ("Dippy", [0.5, 0.93, 1.0, 1.0]), Quien::Nadie => ("???", [0.82, 0.84, 0.9, 1.0]), _ => ("", [1.0; 4]) };
        if !nombre.is_empty() {
            let tt = 19.0 * k; let es = 1.5 * k; let nw = hud::ancho_fino(tt, es, nombre) + 32.0 * k; let nh = 33.0 * k;
            let (nx, ny) = (px + 26.0 * k, py - nh * 0.5);
            hud::redondo(v, nx, ny, nw, nh, nh * 0.5, [col[0], col[1], col[2], 0.95 * ent]);
            hud::texto_fino(f, nx + 16.0 * k, ny + (nh - tt) * 0.5 - 1.0 * k, tt, es, [0.02, 0.07, 0.15, ent], nombre);
        }
        // (el texto: cortado en renglones con la frase entera —las palabras no saltan al escribirse— y mostrado hasta donde va)
        let tt = 28.0 * k; let es = 0.3 * k; let mx = pw - 76.0 * k; let mut renglones: Vec<String> = vec![String::new()];
        for pal in s.split(' ') {
            let r = renglones.last_mut().unwrap(); let prueba = if r.is_empty() { pal.to_string() } else { format!("{r} {pal}") };
            if hud::ancho_fino(tt, es, &prueba) > mx && !r.is_empty() { renglones.push(pal.to_string()); } else { *r = prueba; }
        }
        let total = s.chars().count(); let n = if toda { total } else { visibles(s, lt) };
        let mut quedan = n; let lh = 40.0 * k; let y0 = py + (ph - lh * renglones.len() as f32) * 0.5 + 2.0 * k;
        let colt: Col = if narra { [0.86, 0.95, 1.0, 0.96 * ent] } else { [1.0, 1.0, 1.0, 0.97 * ent] };
        for (i, r) in renglones.iter().enumerate() {
            let c = r.chars().count(); let parte: String = r.chars().take(quedan).collect(); quedan = quedan.saturating_sub(c + 1);
            let x = if narra { px + (pw - hud::ancho_fino(tt, es, r)) * 0.5 } else { px + 38.0 * k };
            hud::texto_fino(f, x, y0 + i as f32 * lh, tt, es, colt, &parte);
        }
        if n >= total {
            let b = (self.t * 4.0).sin() * 3.0 * k; let (cx, cy) = (px + pw - 30.0 * k, py + ph - 24.0 * k + b);
            for j in 0..6 { let a = j as f32 / 5.0; hud::rect(v, cx - 7.0 * k * (1.0 - a), cy - 5.0 * k + a * 9.0 * k, 14.0 * k * (1.0 - a), 1.8 * k, [1.0, 1.0, 1.0, 0.8]); }
            let s = textos::t(self.ajustes.idioma, T::Seguir); let tt = 11.0 * k; let es = 2.5 * k;
            hud::texto_fino(f, ancho - hud::ancho_fino(tt, es, s) - 26.0 * k, alto - barras * 0.5 - tt * 0.55, tt, es, [1.0, 1.0, 1.0, 0.45], s);
        }
    }

    /// el objetivo, arriba a la derecha y minimalista: "OBJETIVO" chico con aire entre letras y su raya que crece de
    /// derecha a izquierda; el texto entra deslizándose (salida suave); al cumplirse se tacha y se va
    fn objetivo_hud(&self, ancho: f32, alto: f32, v: &mut Vec<f32>, f: &mut Vec<f32>) {
        let Some((t0, hecho, que)) = self.objetivo else { return };
        let te = textos::t(self.ajustes.idioma, que);
        let k = alto / 720.0; let e = self.t - t0; if e < 0.0 { return; }
        let sale = |u: f32| { let u = u.clamp(0.0, 1.0); 1.0 - (1.0 - u).powi(3) };
        let fin = hecho.map(|h| sale((self.t - h - 1.4) / 0.6)).unwrap_or(0.0);
        if fin >= 1.0 { return; }
        let a0 = sale(e / 0.45) * (1.0 - fin);
        let (der, arr) = (ancho - 30.0 * k, (26.0 + self.c3_objetivo_baja()) * k);
        let et = textos::t(self.ajustes.idioma, T::Objetivo);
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
    /// balanceo en U al caminar (como Quake: amplitud por la velocidad) y la inercia al girar. Se dibuja dentro de la
    /// escena (antes del filtro): toma la misma imagen de baja resolución, brillo y grano. No está en la cinemática ni en
    /// la charla; al terminar la cinemática sube desde abajo
    pub fn mano(&self, ancho: f32, alto: f32) -> Vec<(i64, Vec<f32>)> {
        if self.fase == Fase::Cap4 { return self.c4_mano(ancho, alto); }
        if let Some(g) = self.c3_mano(ancho, alto) { return g; }
        if self.fase == Fase::Libre && self.cap2 == 1 && self.insp.is_none() { return self.mano_cuadro(ancho, alto); }
        if self.insp.is_some() || self.cap2 == 3 { return vec![]; }
        let (t, v) = self.mano_una(ancho, alto); vec![(t, v)]
    }
    fn mano_una(&self, ancho: f32, alto: f32) -> (i64, Vec<f32>) {
        // los 12 cuadros y cuánto dura cada uno (s): abierta un rato, se cierra rápido, aprieta, se abre
        const SEC: [(usize, f32); 12] = [(0, 0.7), (1, 0.09), (2, 0.08), (3, 0.07), (4, 0.07), (5, 0.08), (6, 0.42), (5, 0.08), (4, 0.07), (3, 0.07), (2, 0.08), (1, 0.1)];
        if self.solo_afuera || matches!(self.fase, Fase::Menu | Fase::Charla) { return (self.mano[0], vec![]); }
        if self.fase == Fase::Cine { return self.manos_ojos_hud(ancho, alto); }
        if self.apagando.is_some() { return (self.mano[0], vec![]); }
        let total: f32 = SEC.iter().map(|x| x.1).sum();
        let mut u = (self.t * 0.8) % total; let mut cuadro = 0;
        for &(c, d) in SEC.iter() { if u < d { cuadro = c; break; } u -= d; }
        let s = alto * 0.84; let f = self.paso;
        let a = (self.vel / 4.0).min(1.3) * 0.035 * alto;
        // (vaivén lento: dos senos de períodos distintos, que no se repita igual)
        let vx = (self.t * 0.9).sin() * 0.012 * alto + (self.t * 0.37).sin() * 0.008 * alto;
        let vy = (self.t * 1.3).sin() * 0.008 * alto;
        let bx = a * f.sin() * 0.7 + (-self.giro_v * 0.0007 * alto).clamp(-0.07 * alto, 0.07 * alto) + vx;
        let sube = if matches!(self.fase, Fase::Afuera | Fase::Libre) && self.fase_t < 1.2 { (1.0 - tramo(self.fase_t, 0.2, 1.1)) * 0.6 * alto } else { 0.0 };
        let by = a * f.cos().abs() + vy + sube;
        let giro = 2.2 * (self.t * 0.9 + 0.6).sin();
        let tex = self.mano[cuadro]; let esc = 1.0 + 0.012 * (cuadro as f32 / 6.0);
        // (la imagen gira alrededor de su esquina de abajo a la derecha, que queda un poco fuera de la pantalla; es más alta
        // que ancha —el antebrazo sigue 0,3125 abajo—: el borde de la foto queda debajo de la pantalla y el costado derecho
        // —donde se estiró la piel—, afuera)
        const AR: f32 = 1.3125;
        let (px, py) = (ancho + 0.13 * s + bx, alto + 0.06 * s + (AR - 1.0) * s + by); let s = s * esc;
        let (sn, cs) = giro.to_radians().sin_cos(); let mut v = Vec::with_capacity(48);
        let q = |u: f32, w: f32| { let (dx, dy) = ((u - 1.0) * s, (w - 1.0) * s * AR); [px + dx * cs - dy * sn, py + dx * sn + dy * cs] };
        for &(u, w) in &[(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)] {
            let p = q(u, w); v.extend_from_slice(&[p[0].round(), p[1].round(), u, w, 0.97, 0.95, 0.97, 1.0]);
        }
        (tex, v)
    }
}

impl Juego {
    /// las dos manos que se frotan los ojos (toma 2 de la cinemática): ocupan casi toda la pantalla, suben desde abajo,
    /// frotan en círculos chiquitos (dos cuadros que se alternan) y bajan abiertas; se dibujan en la escena (toman el
    /// mismo desenfoque: tan cerca de los ojos no se ven nítidas)
    fn manos_ojos_hud(&self, ancho: f32, alto: f32) -> (i64, Vec<f32>) {
        let Some((k, sube)) = cine_manos(self.fase_t) else { return (self.manos_ojos, vec![]) };
        let w = ancho * 1.12; let h = w / 1.506;
        let fr = if (1..=2).contains(&k) { let a = self.t * 9.5; (a.cos() * 0.014 * alto, a.sin() * 0.011 * alto) } else { (0.0, 0.0) };
        // (los puños, a 0,42 del alto de la imagen, quedan en el medio de la pantalla cuando subieron del todo)
        let cx = ancho * 0.5 + fr.0; let cy = alto * 0.5 - (0.42 - 0.5) * h + (1.0 - sube) * alto * 0.95 + fr.1;
        let (u0, v0) = ((k % 2) as f32 * 0.5, (k / 2) as f32 * 0.5); let mut v = Vec::with_capacity(48);
        for &(u, q) in &[(0.0f32, 0.0f32), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)] {
            v.extend_from_slice(&[(cx - w * 0.5 + u * w).round(), (cy - h * 0.5 + q * h).round(), u0 + u * 0.5, v0 + q * 0.5, 0.86, 0.8, 0.8, 1.0]);
        }
        (self.manos_ojos, v)
    }

    /// el menú: el mapa de fondo en tomas lentas (más oscuro arriba y abajo para leer), el título «FindIt» flotando, los
    /// botones de vidrio (JUGAR más claro), los idiomas abajo a la derecha y, en AJUSTES, el panel con el idioma y los
    /// volúmenes; fundidos a negro al entrar, entre tomas y al empezar a jugar
    fn menu_hud(&self, ancho: f32, alto: f32) -> Vec<(i64, Vec<f32>)> {
        let k = alto / 720.0; let idi = self.ajustes.idioma;
        let (mut v, mut f, mut ti) = (Vec::with_capacity(8192), Vec::with_capacity(4096), vec![]);
        hud::degradado(&mut v, 0.0, 0.0, ancho, alto * 0.42, [0.01, 0.05, 0.13, 0.55], [0.01, 0.05, 0.13, 0.0]);
        hud::degradado(&mut v, 0.0, alto * 0.55, ancho, alto * 0.45, [0.01, 0.05, 0.13, 0.0], [0.01, 0.05, 0.13, 0.6]);
        let ent = tramo(self.fase_t, 0.2, 1.2);
        let texto_c = |f: &mut Vec<f32>, cx: f32, y: f32, t: f32, es: f32, c: Col, s: &str| { hud::texto_fino(f, cx - hud::ancho_fino(t, es, s) * 0.5, y, t, es, c, s); };
        let boton = |v: &mut Vec<f32>, f: &mut Vec<f32>, r: [f32; 4], s: &str, fuerte: bool, apretado: bool| {
            let e = if apretado { 0.96 } else { 1.0 }; let (w, h) = (r[2] * e, r[3] * e); let (x, y) = (r[0] + (r[2] - w) * 0.5, r[1] + (r[3] - h) * 0.5);
            hud::redondo(v, x + 3.0 * k, y + 5.0 * k, w, h, h * 0.5, [0.0, 0.03, 0.1, 0.22 * ent]);
            let base: Col = if fuerte { [0.45, 0.85, 1.0, 0.36 * ent] } else { [0.85, 0.95, 1.0, 0.16 * ent] };
            hud::redondo(v, x, y, w, h, h * 0.5, if apretado { [base[0], base[1], base[2], base[3] + 0.2] } else { base });
            hud::redondo(v, x + h * 0.25, y + 2.0 * k, w - h * 0.5, h * 0.42, h * 0.21, [1.0, 1.0, 1.0, 0.13 * ent]);
            hud::redondo_borde(v, x, y, w, h, h * 0.5, 1.6 * k, [1.0, 1.0, 1.0, 0.55 * ent]);
            let tt = h * 0.34; texto_c(f, x + w * 0.5, y + (h - tt) * 0.5 - 1.0 * k, tt, tt * 0.16, [1.0, 1.0, 1.0, ent], s);
        };
        let apr = |b: Boton| self.apretado.map_or(false, |(a, t0)| a == b && self.t - t0 < 0.22);
        let bs = self.botones();
        if self.menu == 0 {
            // el título: entra creciendo apenas y flota
            let tw = (ancho * 0.56).min(780.0 * k); let th = tw / 3.2; let fl = (self.t * 1.1).sin() * 4.0 * k;
            hud::imagen_r(&mut ti, ancho * 0.5, alto * 0.27 + fl, tw * (0.94 + 0.06 * ent), th * (0.94 + 0.06 * ent), ent);
            for (b, r) in &bs {
                match b {
                    Boton::Jugar => boton(&mut v, &mut f, *r, textos::t(idi, T::Jugar), !(1..12).contains(&self.progreso), apr(*b)),
                    Boton::Continuar => boton(&mut v, &mut f, *r, textos::t(idi, T::Continuar), true, apr(*b)),
                    Boton::Taller => boton(&mut v, &mut f, *r, textos::t(idi, T::Taller), false, apr(*b)),
                    Boton::Ajustes => boton(&mut v, &mut f, *r, textos::t(idi, T::Ajustes), false, apr(*b)),
                    Boton::Salir => boton(&mut v, &mut f, *r, textos::t(idi, T::Salir), false, apr(*b)),
                    Boton::Idioma(i) => {
                        let act = *i == idi; let (x, y, w, h) = (r[0], r[1], r[2], r[3]);
                        hud::redondo(&mut v, x, y, w, h, h * 0.5, if act { [0.45, 0.88, 1.0, 0.8 * ent] } else { [0.85, 0.95, 1.0, 0.12 * ent] });
                        hud::redondo_borde(&mut v, x, y, w, h, h * 0.5, 1.4 * k, [1.0, 1.0, 1.0, 0.5 * ent]);
                        let tt = h * 0.42; texto_c(&mut f, x + w * 0.5, y + (h - tt) * 0.5 - 1.0 * k, tt, 2.0 * k, if act { [0.02, 0.1, 0.2, ent] } else { [1.0, 1.0, 1.0, 0.9 * ent] }, i.sigla());
                    }
                    _ => {}
                }
            }
            let s = textos::t(idi, T::Idioma); let tt = 12.0 * k;
            if let Some((_, r)) = bs.iter().find(|(b, _)| matches!(b, Boton::Idioma(_))) { hud::texto_fino(&mut f, r[0], r[1] - tt - 10.0 * k, tt, 3.0 * k, [1.0, 1.0, 1.0, 0.7 * ent], s); }
            hud::texto_fino(&mut f, 24.0 * k, alto - 36.0 * k, 12.0 * k, 2.5 * k, [1.0, 1.0, 1.0, 0.5 * ent], "DOMO AERO  BETA 0.15");
        } else {
            let (pw, ph) = (640.0 * k, 470.0 * k); let (px, py) = ((ancho - pw) * 0.5, (alto - ph) * 0.5 + 10.0 * k);
            hud::redondo(&mut v, px + 4.0 * k, py + 8.0 * k, pw, ph, 26.0 * k, [0.0, 0.03, 0.1, 0.3]);
            hud::redondo(&mut v, px, py, pw, ph, 26.0 * k, [0.03, 0.1, 0.2, 0.72]);
            hud::redondo_borde(&mut v, px, py, pw, ph, 26.0 * k, 1.6 * k, [1.0, 1.0, 1.0, 0.4]);
            texto_c(&mut f, ancho * 0.5, py + 24.0 * k, 22.0 * k, 5.0 * k, [1.0, 1.0, 1.0, 0.95], textos::t(idi, T::Ajustes));
            let filas = [T::Idioma, T::Volumen, T::Voces, T::Efectos, T::Sensibilidad];
            for (i, q) in filas.iter().enumerate() {
                let y = py + 70.0 * k + i as f32 * 62.0 * k;
                hud::rect(&mut v, px + 30.0 * k, y + 48.0 * k, pw - 60.0 * k, 1.0 * k, [1.0, 1.0, 1.0, 0.12]);
                hud::texto_fino(&mut f, px + 34.0 * k, y + 8.0 * k, 17.0 * k, 3.0 * k, [1.0, 1.0, 1.0, 0.9], textos::t(idi, *q));
                if i > 0 {
                    // (el valor: una barra con su porcentaje entre los botones de menos y más)
                    let fi = (i - 1) as u8; let val = match fi { 0 => self.ajustes.general, 1 => self.ajustes.voces, 2 => self.ajustes.efectos, _ => self.ajustes.sensibilidad };
                    let u = if fi == 3 { (val - 0.4) / 1.6 } else { val };
                    let (bx, bw) = (px + pw - 168.0 * k, 80.0 * k);
                    hud::redondo(&mut v, bx, y + 16.0 * k, bw, 8.0 * k, 4.0 * k, [1.0, 1.0, 1.0, 0.15]);
                    hud::redondo(&mut v, bx, y + 16.0 * k, (bw * u).max(8.0 * k), 8.0 * k, 4.0 * k, [0.45, 0.88, 1.0, 0.9]);
                    let txt = if fi == 3 { format!("{val:.1}") } else { format!("{:.0}%", val * 100.0) };
                    texto_c(&mut f, bx + bw * 0.5, y + 28.0 * k, 12.0 * k, 1.0 * k, [1.0, 1.0, 1.0, 0.75], &txt);
                }
            }
            for (b, r) in &bs {
                match b {
                    Boton::Idioma(i) => {
                        let act = *i == idi; let (x, y, w, h) = (r[0], r[1], r[2], r[3]);
                        hud::redondo(&mut v, x, y, w, h, h * 0.5, if act { [0.45, 0.88, 1.0, 0.85] } else { [0.85, 0.95, 1.0, 0.12] });
                        hud::redondo_borde(&mut v, x, y, w, h, h * 0.5, 1.4 * k, [1.0, 1.0, 1.0, 0.5]);
                        let tt = h * 0.4; texto_c(&mut f, x + w * 0.5, y + (h - tt) * 0.5 - 1.0 * k, tt, 2.0 * k, if act { [0.02, 0.1, 0.2, 1.0] } else { [1.0, 1.0, 1.0, 0.9] }, i.sigla());
                    }
                    Boton::Menos(_) | Boton::Mas(_) => {
                        let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let a = if apr(*b) { 0.4 } else { 0.14 };
                        hud::redondo(&mut v, x, y, w, h, h * 0.5, [0.85, 0.95, 1.0, a]); hud::redondo_borde(&mut v, x, y, w, h, h * 0.5, 1.4 * k, [1.0, 1.0, 1.0, 0.5]);
                        let (cx, cy) = (x + w * 0.5, y + h * 0.5);
                        hud::rect(&mut v, cx - 8.0 * k, cy - 1.2 * k, 16.0 * k, 2.4 * k, [1.0, 1.0, 1.0, 0.95]);
                        if matches!(b, Boton::Mas(_)) { hud::rect(&mut v, cx - 1.2 * k, cy - 8.0 * k, 2.4 * k, 16.0 * k, [1.0, 1.0, 1.0, 0.95]); }
                    }
                    Boton::Volver => boton(&mut v, &mut f, *r, textos::t(idi, T::Volver), true, apr(*b)),
                    _ => {}
                }
            }
        }
        // (los fundidos: al entrar, entre tomas y al empezar a jugar)
        let u = (self.fase_t % TOMA_S) / TOMA_S; let corte = ((0.06 - u.min(1.0 - u)) / 0.06).clamp(0.0, 1.0) * if self.fase_t > TOMA_S * 0.5 { 1.0 } else { 0.0 };
        let mut negro = (1.0 - tramo(self.fase_t, 0.0, 1.0)).max(corte);
        if let Some(e0) = self.empezando { negro = negro.max(tramo(self.t - e0, 0.0, 0.85)); }
        let mut n = vec![]; if negro > 0.0 { hud::rect(&mut n, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, negro]); }
        vec![(TEX_HUD, v), (self.titulo, ti), (TEX_LETRAS, f), (TEX_HUD, n)]
    }
}

/// lo que se mira de cerca: el cuadro (se gira con el dedo) o la nota
#[derive(Clone, Copy, PartialEq, Debug)]
enum Objeto { Cuadro, Nota }
#[derive(Clone, Copy, Debug)]
struct Insp { que: Objeto, yaw: f32, pitch: f32, t0: f32 }
/// la segunda charla: las líneas de textos::CHARLA2 (0..5), la elección (5), Tom la dice (6) y Dippy contesta (7)
const C2_ELIGE: usize = 5;
const C2_FIN: usize = 7;

/// las esquinas del hueco de la foto en la imagen de la mano que sostiene el cuadro (u, v: arriba izq., arriba der.,
/// abajo der., abajo izq.; herramientas/mano_cuadro.py)
const HUECO: [[f32; 2]; 4] = include!("../activos/mano_cuadro_hueco.txt");

impl Juego {
    /// ¿el ojo está cerca de `p` (motor) y lo mira? (para el botón de agarrar)
    fn mira_a(&self, p: V3, dist: f32) -> bool {
        let o = self.ojo(); let d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt();
        if l > dist { return false; }
        let (sy, cy) = self.yaw.to_radians().sin_cos(); let (sp, cp) = self.pitch.to_radians().sin_cos();
        let fr = [cp * cy, sp, -cp * sy]; (fr[0] * d[0] + fr[1] * d[1] + fr[2] * d[2]) / l.max(1e-3) > 0.55
    }
    /// el botón de la mano: dónde (centro y radio) y qué dice (agarrar el cuadro, leerlo, agarrar los papeles)
    fn boton_mano(&self) -> Option<(f32, f32, f32, T)> {
        if self.fase != Fase::Libre || self.insp.is_some() || self.cap2 == 3 { return None; }
        let (an, al) = self.pant; let (cx, cy, r) = (an * 0.5, al * 0.79, al * 0.095);
        match self.cap2 {
            0 if self.mira_a(crate::decor::cuadro_pos(), 2.6) => Some((cx, cy, r, T::Agarrar)),
            1 => Some((cx, cy, r, T::Leer)),
            2 if self.mira_a(crate::decor::papeles_pos(), 2.4) => Some((cx, cy, r, T::Agarrar)),
            _ => None,
        }
    }
    /// el botón de volver (al mirar algo de cerca) y los dos de la elección
    fn boton_volver(&self) -> [f32; 4] { let (an, al) = self.pant; let k = al / 720.0; [(an - 220.0 * k) * 0.5, al - 86.0 * k, 220.0 * k, 52.0 * k] }
    fn botones_eleccion(&self) -> [[f32; 4]; 2] {
        let (an, al) = self.pant; let k = al / 720.0; let (w, h) = (300.0 * k, 58.0 * k); let y = al * 0.46;
        [[an * 0.5 - w - 14.0 * k, y, w, h], [an * 0.5 + 14.0 * k, y, w, h]]
    }

    /// tocar en el capítulo 2; true si el toque se usó (si no, es el joystick o mirar)
    fn tocar_cap2(&mut self, x: f32, y: f32) -> bool {
        let dentro = |r: [f32; 4]| x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
        if let Some(i) = self.insp {
            if dentro(self.boton_volver()) {
                self.insp = None; self.sonido.tocar("ui_atras", 0.8, 1.0);
                match i.que {
                    Objeto::Cuadro => { self.cap2 = 2; self.poner_objetivo(T::RevisaMesa, 0.5); }
                    Objeto::Nota => { self.cap2 = 3; self.c2 = (0, -0.8, false, false); self.eleccion = None; self.dedos.clear(); }
                }
                return true;
            }
            return false;                                                                   // (el resto: girar con el dedo)
        }
        if self.cap2 == 3 {
            let (l, lt, toda, _) = self.c2;
            if l == C2_ELIGE {
                for (k, r) in self.botones_eleccion().into_iter().enumerate() {
                    if dentro(r) { self.eleccion = Some(k as u8); self.c2 = (C2_ELIGE + 1, 0.0, false, false); self.sonido.tocar("ui_ok", 0.8, 1.0); }
                }
                return true;
            }
            let s = self.texto_c2(); if lt < 0.15 { return true; }
            if !toda && visibles(s, lt) < s.chars().count() { self.c2.2 = true; return true; }
            if l >= C2_FIN { self.cap2 = 4; self.poner_objetivo(T::SigueBuscando, 0.6); self.sonido.callar(); self.cara = (Cara::Abierta, self.t); }
            else { self.c2 = (l + 1, 0.0, false, false); }
            return true;
        }
        if let Some((cx, cy, r, que)) = self.boton_mano() {
            if (x - cx).powi(2) + (y - cy).powi(2) < (r * 1.3).powi(2) {
                self.sonido.tocar("ui_ok", 0.8, 1.0);
                match (self.cap2, que) {
                    (0, _) => { self.cap2 = 1; self.saludo = self.t - 10.0; }
                    (1, _) => { self.insp = Some(Insp { que: Objeto::Cuadro, yaw: 0.0, pitch: 0.0, t0: self.t }); }
                    (2, _) => { self.insp = Some(Insp { que: Objeto::Nota, yaw: 0.0, pitch: 0.0, t0: self.t }); }
                    _ => {}
                }
                self.dedos.clear(); return true;
            }
        }
        false
    }
    /// la línea de la segunda charla y si ya se escribió entera (las pruebas)
    pub fn c2_linea(&self) -> usize { self.c2.0 }
    pub fn c2_lista(&self) -> bool { let s = self.texto_c2(); self.c2.0 != C2_ELIGE && self.c2.1 > 0.0 && (self.c2.2 || visibles(s, self.c2.1) >= s.chars().count()) }
    /// el texto de la línea de la segunda charla en el idioma elegido
    fn texto_c2(&self) -> &'static str {
        let i = self.ajustes.idioma as usize;
        match self.c2.0 { l if l < C2_ELIGE => textos::CHARLA2[l].1[i], C2_ELIGE => "", 6 => textos::ELECCION[self.eleccion.unwrap_or(1) as usize][i], _ => textos::SEGUIR[i] }
    }
    fn quien_c2(&self) -> Quien { match self.c2.0 { l if l < C2_ELIGE => if textos::CHARLA2[l].0 { Quien::Dippy } else { Quien::Tom }, 6 => Quien::Tom, _ => Quien::Dippy } }
    /// la segunda charla: Dippy vuela hasta quedar frente a vos, la cámara lo mira, cada línea suya la lee su voz de robot;
    /// al final, después de la elección, contesta mirando para abajo (triste) o para arriba (al cielo)
    fn charla2_paso(&mut self, dt: f32) {
        self.c2.1 += dt; let (l, lt, _, dicha) = self.c2;
        if !dicha && lt >= 0.0 && l != C2_ELIGE {
            self.c2.3 = true;
            if self.quien_c2() == Quien::Dippy { self.sonido.hablar_robot(self.texto_c2(), self.ajustes.idioma); } else { self.sonido.callar(); }
            let c = match l { 0 => Cara::Piensa, 2 => if lt < 0.1 { Cara::Neutral } else { Cara::Sorprendida }, 4 => Cara::Piensa, C2_FIN => if self.eleccion == Some(0) { Cara::Triste } else { Cara::Abierta }, _ => self.cara.0 };
            if c != self.cara.0 { self.cara = (c, self.t); }
            if l == 0 { self.sonido.tocar("dippy_bips", 0.6, 1.0); }
        }
        // (Dippy vuela a quedar adelante tuyo, un poco a la derecha, a la altura de la cara)
        let (sy, cy) = self.yaw.to_radians().sin_cos();
        let (tx, ty) = (self.x + cy * 1.7 + sy * 0.6, self.y + sy * 1.7 - cy * 0.6);
        let k = 1.0 - (-dt * 2.2).exp(); self.dippy[0] += (tx - self.dippy[0]) * k; self.dippy[1] += (ty - self.dippy[1]) * k;
        self.dippy[2] = 1.42 + 0.07 * (self.t * 1.8).sin();
        let mirar = (self.y - self.dippy[1]).atan2(self.x - self.dippy[0]).to_degrees();
        self.dippy_yaw += ang(mirar - self.dippy_yaw) * (1.0 - (-dt * 4.0).exp());
        // (la cámara lo mira)
        let (ex, ey) = (self.dippy[0] - self.x, self.dippy[1] - self.y);
        let (ty_, tp) = (ey.atan2(ex).to_degrees(), (self.dippy[2] + 0.5 - self.alto_ojo).atan2((ex * ex + ey * ey).sqrt()).to_degrees());
        let kc = 1.0 - (-dt * 3.0).exp(); self.yaw += ang(ty_ - self.yaw) * kc; self.pitch += (tp - self.pitch) * kc;
        let boca = if self.quien_c2() == Quien::Dippy { self.sonido.boca() } else { 0.0 };
        self.dippy_animar(dt, 0.0, boca);
        self.sonido.lazo("dippy_flota", 0.45);
    }

    /// el HUD del capítulo 2: el botón de la mano, lo que se mira de cerca (el cuadro en 3D o la nota) y la segunda
    /// charla con su elección
    fn cap2_hud(&self, ancho: f32, alto: f32, grupos: &mut Vec<(i64, Vec<f32>)>, f: &mut Vec<f32>) {
        let k = alto / 720.0; let idi = self.ajustes.idioma;
        if let Some((cx, cy, r, que)) = self.boton_mano() {
            let lat = (self.t / 1.6).fract(); let e = 1.0 + 0.04 * (lat * std::f32::consts::TAU).sin();
            let mut o = vec![]; hud::anillo(&mut o, cx, cy, r * (1.0 + 0.45 * lat), 2.0 * k, [1.0, 1.0, 1.0, 0.45 * (1.0 - lat) * (1.0 - lat)]); grupos.push((TEX_HUD, o));
            let mut a = vec![]; hud::imagen(&mut a, cx, cy, 2.0 * r * e, 1.0); grupos.push((self.tx2[5], a));
            let s = textos::t(idi, que); let tt = 13.0 * k; let es = 3.5 * k;
            hud::texto_fino(f, cx - hud::ancho_fino(tt, es, s) / 2.0 + 1.2 * k, cy + r + 14.0 * k, tt, es, [0.0, 0.05, 0.12, 0.3], s);
            hud::texto_fino(f, cx - hud::ancho_fino(tt, es, s) / 2.0, cy + r + 12.6 * k, tt, es, [1.0, 1.0, 1.0, 0.9], s);
        }
        if let Some(i) = self.insp { self.insp_hud(ancho, alto, i, grupos, f); }
        if self.cap2 == 3 {
            let mut v = vec![]; let barras = alto * 0.075;
            hud::rect(&mut v, 0.0, 0.0, ancho, barras, [0.0, 0.0, 0.0, 1.0]); hud::rect(&mut v, 0.0, alto - barras, ancho, barras, [0.0, 0.0, 0.0, 1.0]);
            let (l, lt, toda, _) = self.c2;
            if l == C2_ELIGE {
                // la elección: dos botones de vidrio
                for (j, r) in self.botones_eleccion().into_iter().enumerate() {
                    let (x, y, w, h) = (r[0], r[1], r[2], r[3]);
                    hud::redondo(&mut v, x + 3.0 * k, y + 5.0 * k, w, h, h * 0.5, [0.0, 0.03, 0.1, 0.25]);
                    hud::redondo(&mut v, x, y, w, h, h * 0.5, [0.03, 0.1, 0.2, 0.7]); hud::redondo_borde(&mut v, x, y, w, h, h * 0.5, 1.6 * k, [1.0, 1.0, 1.0, 0.6]);
                    let s = textos::ELECCION[j][idi as usize]; let tt = h * 0.36; hud::texto_fino(f, x + (w - hud::ancho_fino(tt, 0.4 * k, s)) * 0.5, y + (h - tt) * 0.5 - 1.0 * k, tt, 0.4 * k, [1.0, 1.0, 1.0, 1.0], s);
                }
            } else if lt >= 0.0 { self.caja_dialogo(ancho, alto, barras, self.quien_c2(), self.texto_c2(), lt, toda, &mut v, f); }
            grupos.push((TEX_HUD, v));
        }
    }
    /// lo que se mira de cerca, nítido encima del fondo difuminado: el cuadro en 3D (girado con el dedo, con sus caras de
    /// marco, frente y dorso, proyectadas en perspectiva y con los vértices pegados a una grilla gruesa, como en la PS1) o
    /// la nota (el párrafo que se llega a leer, en el idioma elegido, escrito con tinta sobre el papel)
    fn insp_hud(&self, ancho: f32, alto: f32, i: Insp, grupos: &mut Vec<(i64, Vec<f32>)>, f: &mut Vec<f32>) {
        let k = alto / 720.0; let idi = self.ajustes.idioma; let e = tramo(self.t - i.t0, 0.0, 0.35);
        let foco = alto * 0.5 / (FOV.to_radians() * 0.5).tan(); let (cx, cy) = (ancho * 0.5, alto * 0.46 + (1.0 - e) * alto * 0.4);
        let px = |p: V3| -> (f32, f32) { let z = -p[2]; (((cx + foco * p[0] / z) / 2.0).round() * 2.0, ((cy - foco * p[1] / z) / 2.0).round() * 2.0) };
        let quad = |v: &mut Vec<f32>, q: [(f32, f32); 4], uv: [(f32, f32); 4], c: Col| {
            for &j in &[0usize, 1, 2, 0, 2, 3] { v.extend_from_slice(&[q[j].0, q[j].1, uv[j].0, uv[j].1, c[0], c[1], c[2], c[3]]); }
        };
        match i.que {
            Objeto::Cuadro => {
                let flota = (self.t * 1.3).sin() * 2.0;
                let (sy, cy_) = (i.yaw + flota).to_radians().sin_cos(); let (sp, cp) = (i.pitch + 4.0).to_radians().sin_cos();
                let rot = |p: V3| -> V3 { let x = p[0] * cy_ + p[2] * sy; let z = -p[0] * sy + p[2] * cy_; let y2 = p[1] * cp - z * sp; let z2 = p[1] * sp + z * cp; [x, y2, z2 - 0.62] };
                let (a, b, d) = (0.15f32, 0.15f32, 0.011f32);
                let c8: Vec<V3> = [[-a, b, d], [a, b, d], [a, -b, d], [-a, -b, d], [-a, b, -d], [a, b, -d], [a, -b, -d], [-a, -b, -d]].iter().map(|&p| rot(p)).collect();
                let vis = |ids: [usize; 4]| { let (p0, p1, p2) = (px(c8[ids[0]]), px(c8[ids[1]]), px(c8[ids[2]])); (p1.0 - p0.0) * (p2.1 - p0.1) - (p1.1 - p0.1) * (p2.0 - p0.0) > 0.0 };
                let caras: [([usize; 4], i64, [(f32, f32); 4], f32); 6] = [
                    ([0, 1, 2, 3], self.tx2[2], [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)], 1.0),
                    ([5, 4, 7, 6], self.tx2[3], [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)], 1.0),
                    ([4, 5, 1, 0], TEX_HUD, [(0.0, 0.0); 4], 0.95), ([3, 2, 6, 7], TEX_HUD, [(0.0, 0.0); 4], 0.8),
                    ([4, 0, 3, 7], TEX_HUD, [(0.0, 0.0); 4], 0.88), ([1, 5, 6, 2], TEX_HUD, [(0.0, 0.0); 4], 0.88)];
                let mut lados = vec![];
                for (ids, tex, uv, luz) in caras.iter() {
                    if !vis(*ids) { continue; }
                    let q = [px(c8[ids[0]]), px(c8[ids[1]]), px(c8[ids[2]]), px(c8[ids[3]])];
                    if *tex == TEX_HUD { hud::poligono(&mut lados, &q, [0.95 * luz, 0.97 * luz, *luz, e]); }
                    else { let mut v = vec![]; quad(&mut v, q, *uv, [*luz, *luz, *luz, e]); grupos.push((*tex, v)); }
                }
                grupos.push((TEX_HUD, lados));
                // (lo escrito en el dorso, cuando se lo da vuelta)
                if vis([5, 4, 7, 6]) {
                    let s = textos::t(idi, T::DorsoCuadro); let tt = 20.0 * k; let wt = hud::ancho_fino(tt, 0.5 * k, s);
                    let mut fondo = vec![]; hud::redondo(&mut fondo, cx - wt / 2.0 - 18.0 * k, alto * 0.82 - 10.0 * k, wt + 36.0 * k, tt + 20.0 * k, (tt + 20.0 * k) * 0.5, [0.02, 0.07, 0.15, 0.7 * e]); grupos.push((TEX_HUD, fondo));
                    hud::texto_fino(f, cx - wt / 2.0, alto * 0.82, tt, 0.5 * k, [1.0, 1.0, 1.0, 0.95 * e], s);
                }
                let s = textos::t(idi, T::Girar); let tt = 12.0 * k;
                hud::texto_fino(f, cx - hud::ancho_fino(tt, 3.0 * k, s) / 2.0, alto * 0.08, tt, 3.0 * k, [1.0, 1.0, 1.0, 0.7 * e], s);
            }
            Objeto::Nota => {
                let ph = alto * 0.86; let pw = ph * 288.0 / 384.0; let (x0, y0) = (cx - pw * 0.5, cy - ph * 0.5 + (self.t * 1.1).sin() * 2.0 * k);
                let mut v = vec![]; quad(&mut v, [(x0, y0), (x0 + pw, y0), (x0 + pw, y0 + ph), (x0, y0 + ph)], [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)], [1.0, 1.0, 1.0, e]); grupos.push((self.tx2[4], v));
                // (el párrafo en el hueco del papel —de 0,3 a 0,67 del alto—, con la letra que entre)
                let s = textos::NOTA[idi as usize]; let (mx, y_a, y_b) = (pw * 0.84, y0 + ph * 0.285, y0 + ph * 0.69);
                let mut tt = 18.0 * k; let mut rs = renglones(s, tt, 0.2 * k, mx);
                while (rs.len() as f32) * tt * 1.3 > y_b - y_a && tt > 9.0 { tt -= 0.5; rs = renglones(s, tt, 0.2 * k, mx); }
                for (j, r) in rs.iter().enumerate() { hud::texto_fino(f, x0 + pw * 0.08, y_a + j as f32 * tt * 1.3, tt, 0.2 * k, [0.16, 0.12, 0.2, 0.95 * e], r); }
            }
        }
        // el botón de volver
        let r = self.boton_volver(); let mut v = vec![];
        hud::redondo(&mut v, r[0], r[1], r[2], r[3], r[3] * 0.5, [0.03, 0.1, 0.2, 0.6 * e]); hud::redondo_borde(&mut v, r[0], r[1], r[2], r[3], r[3] * 0.5, 1.6 * k, [1.0, 1.0, 1.0, 0.6 * e]);
        let s = textos::t(idi, T::Volver); let tt = r[3] * 0.36; hud::texto_fino(f, r[0] + (r[2] - hud::ancho_fino(tt, 3.0 * k, s)) * 0.5, r[1] + (r[3] - tt) * 0.5 - 1.0 * k, tt, 3.0 * k, [1.0, 1.0, 1.0, e], s);
        grupos.push((TEX_HUD, v));
    }
    /// la mano que sostiene el cuadro (2.5D, como la otra mano): la selfie en el hueco y la mano encima, con el mismo
    /// vaivén y balanceo al caminar; cada tanto (unos 5 s) inclina el cuadro a un lado, al otro y vuelve, a saltos como
    /// un sprite (8 poses por segundo), como quien lo mira
    fn mano_cuadro(&self, ancho: f32, alto: f32) -> Vec<(i64, Vec<f32>)> {
        let a = (self.vel / 4.0).min(1.3) * 0.03 * alto; let f = self.paso;
        let bx = a * f.sin() * 0.6 + (self.t * 0.8).sin() * 0.01 * alto + (-self.giro_v * 0.0006 * alto).clamp(-0.06 * alto, 0.06 * alto);
        let sube = if self.t - self.saludo - 10.0 < 0.7 { (1.0 - tramo(self.t - self.saludo - 10.0, 0.0, 0.7)) * 0.5 * alto } else { 0.0 };
        let by = a * f.cos().abs() + (self.t * 1.2).sin() * 0.008 * alto + sube;
        // (la inclinación: una curva suave cada 5,2 s, tomada a saltos de 1/8 s)
        let u = ((self.t * 8.0).floor() / 8.0) % 5.2;
        let incl = if u < 1.6 { 8.0 * (u / 1.6 * std::f32::consts::TAU).sin() * (1.0 - (u / 1.6 - 0.5).abs()) } else { 0.0 };
        let h = alto * 0.95; let w = h * 1.5; let (x0, y0) = (ancho - w * 0.92 + bx + incl * 0.004 * alto, alto - h * 0.98 + by);
        // (gira alrededor de la muñeca: abajo a la derecha de la imagen)
        let (piv_x, piv_y) = (x0 + w * 0.82, y0 + h * 1.0); let (sn, cs) = incl.to_radians().sin_cos();
        let at = |u: f32, v: f32| { let (dx, dy) = (x0 + u * w - piv_x, y0 + v * h - piv_y); [(piv_x + dx * cs - dy * sn).round(), (piv_y + dx * sn + dy * cs).round()] };
        let mut foto = vec![]; let hq: Vec<[f32; 2]> = HUECO.iter().map(|q| at(q[0], q[1])).collect();
        for &(j, u, v) in &[(0usize, 0.0f32, 0.0f32), (1, 1.0, 0.0), (2, 1.0, 1.0), (0, 0.0, 0.0), (2, 1.0, 1.0), (3, 0.0, 1.0)] { foto.extend_from_slice(&[hq[j][0], hq[j][1], u, v, 0.95, 0.95, 0.95, 1.0]); }
        let mut mano = vec![];
        for &(u, v) in &[(0.0f32, 0.0f32), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)] { let p = at(u, v); mano.extend_from_slice(&[p[0], p[1], u, v, 0.97, 0.95, 0.97, 1.0]); }
        vec![(self.tx2[1], foto), (self.tx2[0], mano)]
    }
}

/// un texto cortado en renglones de ancho `mx` (palabras enteras)
fn renglones(s: &str, tt: f32, es: f32, mx: f32) -> Vec<String> {
    let mut r: Vec<String> = vec![String::new()];
    for pal in s.split(' ') {
        let u = r.last_mut().unwrap(); let prueba = if u.is_empty() { pal.to_string() } else { format!("{u} {pal}") };
        if hud::ancho_fino(tt, es, &prueba) > mx && !u.is_empty() { r.push(pal.to_string()); } else { *u = prueba; }
    }
    r
}

/// un ángulo (grados) llevado a -180..180
fn ang(a: f32) -> f32 { (a + 180.0).rem_euclid(360.0) - 180.0 }
