//! La pelea de JBuddys por turnos, ahí mismo: en el lobby o en cualquier sala online. Al acercarte a otro jugador (a menos
//! de 3,5 m) aparece «Interactuar» → «Pelear con JBuddys»; si acepta, la arena se arma en el medio de los dos: cada jugador
//! atrás y su JBuddy adelante, mirándose. Por turnos, cada uno elige uno de sus 4 ataques (jbpelea_movs.rs, según su fase:
//! dos livianos, el fuerte —descansa un turno— y la ulti, que se carga con 3 ataques). El que ataca calcula el daño y lo
//! manda; los dos ven la misma animación y restan lo mismo.
//! Los efectos, con partículas: estallidos con rayos estirados y estrellitas, cortes de pincel de dos tonos, aros en el piso,
//! grietas que brillan, rayos, pilares de energía, vórtices, lluvias, ondas por el piso; y 29 objetos hechos con código (la
//! pelota, el escudo y la espada de Rosa, el león rosa, la TNT, el gólem, el Meeseeks...). Las ultis con cinemática: cámara
//! cerca que gira, franjas negras, el cartel con el nombre, el cuadro negro con líneas de velocidad, y el golpe final con
//! cuadros de impacto en blanco y negro, temblor y una pausa. Todo de dibujo animado: los golpes sacan estrellitas.
//! Por la red (como el duelo): «jbpp» pedir, «jbpa» aceptar (con el centro y el eje de la arena y quién empieza), «jbpr» no,
//! «jbpm» un ataque (lugar, daño, crítico) y «jbpx» rendirse; todo dirigido con «para».
use super::jbpelea_movs::{self as mv, Mov, Prop, Verbo};
use super::jbuddy::CATALOGO;
use super::jbvfx::{self as vx, Forma as Fo};
use super::*;
use jxjuego::efectos::{Efectos, Tipo as Te};
use jxmotor::escena::ItemDin;
use jxmotor::mat::M4;
use personajes::accesorio::{self, MatI};
use serde_json::{json, Value};
use std::f32::consts::{PI, TAU};

const ID_PROP: i64 = -9_700_000;
const VIDA: f32 = 100.0;
const LEJOS_JUG: f32 = 4.4;
const LEJOS_JB: f32 = 1.9;
const CERCA: f32 = 3.5;
const T_INTRO: f32 = 2.8;
const T_TURNO: f32 = 20.0;
/// en la pelea los JBuddys se agrandan (como en los dibujos: crecen para pelear)
const ESC_JB: f32 = 1.5;
const BURBUJA: usize = mv::N_PROPS;
const ORBE: usize = mv::N_PROPS + 1;
const N_GEO: usize = mv::N_PROPS + 2;

type V3 = [f32; 3];
const ARR: V3 = [0.0, 1.0, 0.0];
const BL: V3 = [1.0, 1.0, 1.0];

#[derive(Clone, Default)]
struct Luchador {
    id: String, nombre: String, jb: String, jb_nom: String, fase: usize, nivel: u32, archivo: String, alto: f32,
    /// la fuerza y la defensa de su cuenta (0 a 100, las de la app)
    fu: f32, df: f32,
    vida: f32, vida_ver: f32, en: u8, cd: u8, escudo: bool,
    modelo: Option<(Vec<(i64, u32, u32, i64)>, f32, f32)>,
    /// los pies (fijos) y la pose de este cuadro: hacia el otro, de costado, arriba, inclinado, aplastado, girado, caído
    base: V3, av: f32, lado: f32, alza: f32, incl: f32, apl: f32, giro: f32, ko: f32,
    /// lo que hacen los brazos, las piernas y el torso (los humanoides, con esqueleto)
    pz: PoseJb,
}

/// una pose de pelea sobre el esqueleto: cada mano y el pie derecho van a `hombro (o cadera) + dir · largo · alcance`;
/// `dir` es del lado de cada brazo (x positiva = hacia afuera), y = arriba, z = adelante
#[derive(Clone, Copy, Default)]
pub(crate) struct PoseJb { pub md: (V3, f32, f32), pub mi: (V3, f32, f32), pub pie: (V3, f32, f32), pub torso: f32, pub pecho: f32, pub abrir: f32 }

#[derive(Clone)]
struct Golpe { mio: bool, i: usize, m: Mov, t: f32, dur: f32, vs: f32, hit: f32, d: f32, cr: bool, cura: f32, hecho: bool, ulti: bool, k: f32 }

#[derive(Default)]
pub struct Pelea {
    pub on: bool, bot: bool, rival: String,
    a: Luchador, b: Luchador,
    centro: V3, eje: [f32; 2], piso: f32,
    turno: bool, t_turno: f32, espera: f32, t: f32, sin_rival: f32, bot_t: f32, rendir: f32,
    g: Option<Golpe>, cola: Option<(usize, f32, bool)>, fin: Option<(bool, f32)>,
    antes: Option<u8>,
    cerca: Option<(String, String)>, menu: bool,
    pedido: Option<(String, String, f32)>, invit: Option<(String, String, Value, f32)>,
    props: Vec<Option<Vec<(i64, u32, u32, i64)>>>, props_ok: bool,
    nums: Vec<(V3, String, [f32; 4], f32, bool)>,
    flash: f32, marco: f32, marco_c: V3, vacio: f32, lineas: f32, cinta: f32, tinte: Option<(V3, f32)>, pausa: f32,
    titulo: Option<(String, String, V3, f32, bool)>,
    cam: V3, mira: V3, cam_ok: bool, toma: u8, part_antes: Option<f32>, secuela: bool,
    /// los cuerpos con esqueleto (NPC sin física) de los humanoides y el alto de su paquete; `sin_pk`: no hay (rígido)
    npc: [Option<u32>; 2], pub pk_alto: [f32; 2], pub sin_pk: [bool; 2], pk_t: [f32; 2], humano: [bool; 2],
    /// (pruebas y videos) la cámara fija cerca de uno: luchador, distancia, alto y giro (grados) desde el frente
    pub cam_fija: Option<(usize, f32, f32, f32)>,
}

// ———————————————————————— cuentas chicas ————————————————————————
fn ad(a: V3, b: V3) -> V3 { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
fn sb(a: V3, b: V3) -> V3 { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn ml(a: V3, k: f32) -> V3 { [a[0] * k, a[1] * k, a[2] * k] }
fn mz(a: V3, b: V3, k: f32) -> V3 { ad(a, ml(sb(b, a), k)) }
fn lg(a: V3) -> f32 { (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).sqrt() }
fn nm(a: V3) -> V3 { ml(a, 1.0 / lg(a).max(1e-6)) }
fn pe(a: V3, b: V3) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
fn cz(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn sat(x: f32) -> f32 { x.clamp(0.0, 1.0) }
fn vent(t: f32, a: f32, b: f32) -> f32 { sat((t - a) / (b - a).max(1e-4)) }
fn suave(x: f32) -> f32 { let x = sat(x); x * x * (3.0 - 2.0 * x) }
fn sale(x: f32) -> f32 { let x = sat(x); 1.0 - (1.0 - x).powi(3) }
fn entra(x: f32) -> f32 { let x = sat(x); x * x * x }
fn atras(x: f32) -> f32 { let x = sat(x) - 1.0; 1.0 + 2.70158 * x * x * x + 1.70158 * x * x }
fn hsh(i: u32) -> f32 { let x = (i.wrapping_add(17)).wrapping_mul(2654435761) ^ 0x9e37_79b9; let x = x.wrapping_mul(0x85eb_ca6b); ((x >> 9) & 0xffff) as f32 / 65535.0 }
fn c4(c: V3, a: f32) -> [f32; 4] { [c[0], c[1], c[2], a] }
fn q_eje(e: V3, a: f32) -> [f32; 4] { let s = (a * 0.5).sin(); [e[0] * s, e[1] * s, e[2] * s, (a * 0.5).cos()] }
fn q_mul(a: [f32; 4], b: [f32; 4]) -> [f32; 4] {
    [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
     a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
}
fn q_rot(q: [f32; 4], v: V3) -> V3 { let u = [q[0], q[1], q[2]]; let t = ml(cz(u, v), 2.0); ad(ad(v, ml(t, q[3])), cz(u, t)) }
fn q_hacia(d: V3) -> [f32; 4] { q_eje(ARR, d[0].atan2(d[2])) }
fn alto_de(l: &Luchador) -> f32 { l.modelo.as_ref().map(|m| m.2).unwrap_or(l.alto).clamp(0.3, 2.2) * ESC_JB }
/// el centro del cuerpo con la pose de este cuadro (`d`: hacia el otro)
fn centro_de(l: &Luchador, d: V3) -> V3 { let al = alto_de(l); [l.base[0] + d[0] * l.av - d[2] * l.lado, l.base[1] + al * 0.5 + l.alza, l.base[2] + d[2] * l.av + d[0] * l.lado] }
/// la matriz del modelo con la pose (gira desde los pies: al caer queda acostado en el piso) y su centro
fn pose_mm(l: &Luchador, d: V3) -> (M4, V3) {
    let al = alto_de(l);
    let q = q_mul(q_eje(ARR, d[0].atan2(d[2]) + l.giro), q_eje([1.0, 0.0, 0.0], l.incl));
    let (sy, sx) = ((1.0 + l.apl).max(0.4), (1.0 - l.apl * 0.5).max(0.5));
    let pie = [l.base[0] + d[0] * l.av - d[2] * l.lado, l.base[1] + l.alza, l.base[2] + d[2] * l.av + d[0] * l.lado];
    let c = ad(pie, q_rot(q, [0.0, al * 0.5 * sy, 0.0]));
    (mapa::trs(c, q, [sx * ESC_JB, sy * ESC_JB, sx * ESC_JB]), c)
}
fn luchador(v: &Value, id: &str, nombre: &str) -> Option<Luchador> {
    let jb = v["id"].as_str()?; let c = CATALOGO.iter().find(|c| c.0 == jb)?;
    let fase = v["f"].as_u64().unwrap_or(0).min(2) as usize;
    let archivo = v["a"].as_str().filter(|a| c.3.contains(a)).unwrap_or(c.3[fase]);
    Some(Luchador { id: id.into(), nombre: nombre.into(), jb: jb.into(), jb_nom: c.1.into(), fase, nivel: v["nv"].as_u64().unwrap_or(1).min(999) as u32,
        archivo: archivo.into(), alto: v["al"].as_f64().unwrap_or(0.8).clamp(0.4, 2.0) as f32,
        fu: v["fu"].as_f64().unwrap_or(0.0).clamp(0.0, 100.0) as f32, df: v["df"].as_f64().unwrap_or(0.0).clamp(0.0, 100.0) as f32, vida: VIDA, vida_ver: VIDA, ..Default::default() })
}
fn verbo_txt(v: Verbo) -> &'static str {
    match v { Verbo::Golpe => "Golpe", Verbo::Proyectil => "Disparo", Verbo::Rayo => "Rayo", Verbo::Corte => "Corte", Verbo::Lluvia => "Lluvia",
        Verbo::Onda => "Onda", Verbo::Escudo => "Escudo", Verbo::Invocar => "Invocación", Verbo::Vortice => "Vórtice", Verbo::Explosion => "Explosión",
        Verbo::Curar => "Cura", Verbo::Grito => "Grito", Verbo::Portal => "Portal", Verbo::Dominio => "Dominio" }
}
fn partir(l: &Letras, tam: f32, s: &str, ancho: f32) -> Vec<String> {
    let mut out: Vec<String> = vec![]; let mut r = String::new();
    for w in s.split(' ') { let p = if r.is_empty() { w.to_string() } else { format!("{r} {w}") }; if l.ancho(tam, &p) > ancho && !r.is_empty() { out.push(std::mem::take(&mut r)); r = w.into(); } else { r = p; } }
    if !r.is_empty() { out.push(r); } out
}

// ———————————————————————— los efectos (partículas) ————————————————————————
fn az(ef: &mut Efectos, a: f32, b: f32) -> f32 { a + (b - a) * ef.azar() as f32 }
fn esf_az(ef: &mut Efectos) -> V3 { for _ in 0..12 { let v = [az(ef, -1.0, 1.0), az(ef, -1.0, 1.0), az(ef, -1.0, 1.0)]; let l = lg(v); if l > 0.05 && l <= 1.0 { return ml(v, 1.0 / l); } } ARR }
/// el estallido de un golpe (skill game-vfx, nativo/vfx/golpe_jbuddy.json): las formas dibujadas (jbvfx: la estrella de
/// púas, la esfera y dos anillos), chispas chicas estiradas por la velocidad y unas pocas estrellitas que caen. Nada de
/// resplandores grandes de partículas: se veían como un rectángulo blanco borroso que tapaba a los dos
fn fx_estallido(ef: &mut Efectos, p: V3, c1: V3, c2: V3, k: f32) {
    let r = k.sqrt();
    // (las formas: la estrella de púas del color con el centro blanco, la esfera que revienta y dos anillos torcidos)
    let qa = vx::q_arriba(esf_az(ef));
    vx::pon(Fo::Puas, c1, p, qa, [0.3 * r; 3], [1.0 * r; 3], 0.17, 0.0, 0, 0);
    vx::pon(Fo::Puas, BL, p, qa, [0.2 * r; 3], [0.55 * r; 3], 0.13, 0.0, 0, 0);
    vx::pon(Fo::Esfera, c2, p, qa, [0.15 * r; 3], [0.75 * r; 3], 0.2, 0.0, 0, 1);
    for _ in 0..2 { let q = vx::q_arriba(esf_az(ef)); let e1 = [1.5 * r, 1.0, 1.5 * r];
        vx::pon(Fo::Anillo, c1, p, q, [0.3 * r, 1.0, 0.3 * r], e1, 0.26, 0.0, 0, 0); vx::pon(Fo::AnilloC, BL, p, q, [0.3 * r, 1.0, 0.3 * r], e1, 0.2, 0.0, 0, 0); }
    let n = (10.0 * k).min(30.0) as usize;
    for i in 0..n {
        let d = esf_az(ef); let s = az(ef, 8.0, 18.0) * r; let vida = az(ef, 0.12, 0.26); let c = if i % 4 == 0 { BL } else { mz(c1, BL, 0.25) };
        if let Some(q) = ef.particula(p, ml(d, s), vida, 0.035 * r, c4(c, 1.0), Te::Chispa, -0.5) { q.fr = 5.0; q.grav = 0.2; }
    }
    for _ in 0..(4.0 * k).min(10.0) as usize {
        let d = esf_az(ef); let s = az(ef, 1.5, 3.5) * r; let vida = az(ef, 0.5, 0.9); let v = ad(ml(d, s), [0.0, 2.0, 0.0]);
        if let Some(q) = ef.particula(p, v, vida, 0.06 * r, c4(mz(c2, BL, 0.5), 1.0), Te::Chispa, -0.6) { q.modo = 0; q.grav = 0.7; q.fr = 1.5; }
    }
    ef.luz_temporal(p, 2.5 + 1.5 * k, ml(c1, 2.2), 0.18);
}
/// un corte de pincel: un arco de dos tonos que se dibuja de punta a punta (afuera el claro, adentro el del color)
#[allow(clippy::too_many_arguments)]
fn fx_arco(ef: &mut Efectos, c: V3, u: V3, v: V3, r: f32, a0: f32, a1: f32, c1: V3, c2: V3, ancho: f32) {
    // (la medialuna dibujada: en el plano del corte, con la punta gruesa adelante y girando con el golpe)
    { let (v2, b0, b1) = if a1 < a0 { (ml(v, -1.0), -a0, -a1) } else { (v, a0, a1) }; let am = 0.5 * (b0 + b1);
      let q = q_mul(vx::q_ejes(u, cz(v2, u)), q_eje(ARR, -am)); let e0 = [r * 0.9, 1.0, r * 0.9]; let e1 = [r * 1.1, 1.0, r * 1.1];
      vx::pon(Fo::Corte, c2, c, q, e0, e1, 0.24, -2.2, 0, 0); vx::pon(Fo::CorteC, BL, c, q, e0, e1, 0.2, -2.2, 0, 0); let _ = c1; }
    let n = 22;
    for i in 0..n {
        let f = i as f32 / (n - 1) as f32; let a = a0 + (a1 - a0) * f; let (ca, sa) = (a.cos(), a.sin());
        let dr = ad(ml(u, ca), ml(v, sa)); let tg = ad(ml(u, -sa), ml(v, ca));
        let w = ancho * (f * PI).sin().max(0.12); let largo = r * (a1 - a0).abs() / n as f32 * 2.4;
        for (capa, (rr, ww, col)) in [(r, w, c2), (r - w * 0.3, w * 0.55, c1)].into_iter().enumerate() {
            if let Some(q) = ef.particula(ad(c, ml(dr, rr)), [0.0; 3], 0.26 + capa as f32 * 0.03, ww, c4(col, 1.0), Te::Chispa, 0.25) { q.modo = 1; q.sv = Some(ml(tg, largo)); q.t = -f * 0.07; }
        }
    }
}
fn fx_anillo_piso(ef: &mut Efectos, p: V3, col: V3, r: f32, vida: f32) {
    { let q = [0.0, 0.0, 0.0, 1.0]; let pp = ad(p, [0.0, 0.04, 0.0]); let (e0, e1) = ([0.15 * r, 1.0, 0.15 * r], [r, 1.0, r]);
      vx::pon(Fo::Anillo, col, pp, q, e0, e1, vida.min(0.5), 0.0, 0, 0); vx::pon(Fo::AnilloC, BL, pp, q, e0, e1, vida.min(0.4), 0.0, 0, 0); }
}
/// grietas que brillan: caminos quebrados de puntos planos en el piso que se prenden desde el centro
fn fx_grietas(ef: &mut Efectos, p: V3, col: V3, n: usize, largo: f32, k: f32) {
    // (la corona de púas que sale del piso, se queda un momento y se hunde)
    { let q = q_eje(ARR, az(ef, 0.0, TAU)); let e = [largo * 0.3, largo * 0.42 * k, largo * 0.3];
      vx::pon(Fo::Corona, col, p, q, e, e, 0.6, 0.0, 1, 0); vx::pon(Fo::CoronaC, BL, p, q, e, e, 0.5, 0.0, 1, 0); }
    for i in 0..n {
        let mut a = TAU * i as f32 / n as f32 + az(ef, -0.3, 0.3); let mut q0 = p; let pasos = (largo / 0.22) as usize;
        for j in 0..pasos {
            a += az(ef, -0.45, 0.45); q0 = ad(q0, [a.cos() * 0.22, 0.0, a.sin() * 0.22]); let f = j as f32 / pasos.max(1) as f32;
            if let Some(q) = ef.particula(q0, [0.0; 3], 1.3 - f * 0.4, 0.16 * k * (1.0 - f * 0.6), c4(mz(BL, col, 0.4 + f * 0.6), 1.0), Te::Chispa, 0.0) { q.modo = 2; q.t = -(j as f32) * 0.02; }
        }
    }
}
fn fx_pilar(ef: &mut Efectos, p: V3, col: V3, alto: f32, ancho: f32, vida: f32) {
    { let q = [0.0, 0.0, 0.0, 1.0]; let d = (vida * 0.85).max(0.2);
      vx::pon(Fo::Muro, col, p, q, [ancho * 0.25, alto * 0.4, ancho * 0.25], [ancho * 0.5, alto, ancho * 0.5], d, 3.0, 0, 1);
      vx::pon(Fo::Muro, BL, p, q, [ancho * 0.1, alto * 0.4, ancho * 0.1], [ancho * 0.2, alto, ancho * 0.2], d * 0.8, 3.0, 0, 1); }
    let m = ad(p, [0.0, alto * 0.5, 0.0]);
    for (w, c, a) in [(ancho, col, 0.8), (ancho * 0.4, BL, 1.0)] { if let Some(q) = ef.particula(m, [0.0; 3], vida, w, c4(c, a), Te::Chispa, 0.3) { q.modo = 1; q.sv = Some([0.0, alto, 0.0]); } }
    for _ in 0..12 {
        let v = [az(ef, -1.0, 1.0), az(ef, 4.0, 9.0), az(ef, -1.0, 1.0)]; let o = [az(ef, -0.3, 0.3) * ancho, 0.0, az(ef, -0.3, 0.3) * ancho]; let vida2 = az(ef, 0.3, 0.6);
        if let Some(q) = ef.particula(ad(p, o), v, vida2, 0.05, c4(mz(col, BL, 0.5), 1.0), Te::Chispa, 0.0) { q.fr = 1.0; q.grav = 0.0; }
    }
    fx_anillo_piso(ef, ad(p, [0.0, 0.03, 0.0]), col, ancho * 2.2, vida * 0.8);
}
fn fx_polvo(ef: &mut Efectos, p: V3, n: usize, k: f32) {
    for _ in 0..n {
        let a = az(ef, 0.0, TAU); let s = az(ef, 1.5, 4.0) * k.sqrt(); let v = [a.cos() * s, az(ef, 0.2, 0.9), a.sin() * s]; let vida = az(ef, 0.7, 1.3);
        if let Some(q) = ef.particula(ad(p, [0.0, 0.1, 0.0]), v, vida, 0.18 * k.sqrt(), [0.72, 0.68, 0.62, 0.3], Te::Humo, 2.2) { q.fr = 2.6; q.suelo = Some(p[1]); }
    }
}
fn fx_escombros(ef: &mut Efectos, p: V3, piso: f32, n: usize, k: f32) {
    for _ in 0..n {
        let d = esf_az(ef); let v = [d[0] * 4.0 * k.sqrt(), az(ef, 3.0, 7.0) * k.sqrt(), d[2] * 4.0 * k.sqrt()]; let vida = az(ef, 0.8, 1.4); let tam = az(ef, 0.04, 0.09) * k.sqrt();
        if let Some(q) = ef.particula(p, v, vida, tam, [0.35, 0.3, 0.27, 1.0], Te::Gota, 0.0) { q.grav = 1.0; q.piso = Some(piso); }
    }
}
/// el rayo (cada cuadro): el del color ancho, el centro blanco y chispas a lo largo
fn fx_rayo(ef: &mut Efectos, a: V3, b: V3, c1: V3, ancho: f32) {
    let m = mz(a, b, 0.5); let d = sb(b, a);
    for (w, c, al) in [(ancho, c1, 0.75), (ancho * 0.38, BL, 1.0)] { if let Some(q) = ef.particula(m, [0.0; 3], 0.05, w, c4(c, al), Te::Chispa, 0.0) { q.modo = 1; q.sv = Some(d); } }
    for _ in 0..2 { let f = az(ef, 0.0, 1.0); let v = ml(esf_az(ef), 2.5); if let Some(q) = ef.particula(mz(a, b, f), v, 0.25, ancho * 0.18, c4(mz(c1, BL, 0.4), 1.0), Te::Chispa, 0.0) { q.modo = 0; } }
}
/// el aura (cada cuadro): chispas que suben alrededor y alguna llamita del color
fn fx_aura(ef: &mut Efectos, pie: V3, col: V3, alto: f32, k: f32) {
    for _ in 0..(3.0 * k) as usize {
        let a = az(ef, 0.0, TAU); let r = az(ef, 0.25, 0.55) * k.sqrt(); let p = [pie[0] + a.cos() * r, pie[1] + az(ef, 0.0, alto * 0.6), pie[2] + a.sin() * r]; let v = [0.0, az(ef, 1.8, 3.5), 0.0]; let vida = az(ef, 0.35, 0.6);
        if let Some(q) = ef.particula(p, v, vida, 0.05, c4(mz(col, BL, 0.3), 1.0), Te::Chispa, 0.0) { q.grav = 0.0; }
    }
    if ef.azar() < 0.5 * k as f64 { let a = az(ef, 0.0, TAU); let p = [pie[0] + a.cos() * 0.3, pie[1] + 0.1, pie[2] + a.sin() * 0.3]; let v = [0.0, az(ef, 1.2, 2.2), 0.0];
        if let Some(q) = ef.particula(p, v, 0.5, 0.3 * k.sqrt(), c4(col, 0.6), Te::Fuego, 0.6) { q.grav = 0.0; } }
}
/// energía que se junta en un punto
fn fx_junta(ef: &mut Efectos, c: V3, col: V3, r: f32, n: usize) {
    for _ in 0..n { let d = esf_az(ef); let vida = az(ef, 0.25, 0.4); if let Some(q) = ef.particula(ad(c, ml(d, r)), ml(d, -r / vida), vida, 0.04, c4(mz(col, BL, 0.4), 1.0), Te::Chispa, 0.0) { q.grav = 0.0; } }
}
#[allow(clippy::too_many_arguments)]
fn fx_espiral(ef: &mut Efectos, pie: V3, col: V3, col2: V3, r: f32, alto: f32, t: f32, n: usize) {
    for i in 0..n {
        let h = az(ef, 0.0, alto); let rr = r * (0.35 + 0.65 * h / alto); let a = t * 7.0 + h * 2.2 + az(ef, 0.0, TAU); let vida = az(ef, 0.18, 0.32);
        let p = [pie[0] + a.cos() * rr, pie[1] + h, pie[2] + a.sin() * rr]; let v = [-a.sin() * rr * 7.0, 1.5, a.cos() * rr * 7.0];
        if let Some(q) = ef.particula(p, v, vida, 0.05, c4(if i % 2 == 0 { col } else { col2 }, 1.0), Te::Chispa, 0.0) { q.grav = 0.0; }
    }
}
fn fx_aro(ef: &mut Efectos, p: V3, v: V3, col: V3, tam: f32, crece: f32, vida: f32) {
    let q = vx::q_arriba(if lg(v) > 0.1 { v } else { esf_az(ef) }); let e1 = [tam * (1.0 + crece * 0.5), 1.0, tam * (1.0 + crece * 0.5)];
    vx::pon(Fo::Anillo, col, p, q, [tam, 1.0, tam], e1, vida, 0.0, 0, 1); vx::mover_ultima(v);
}
fn fx_brillitos(ef: &mut Efectos, c: V3, col: V3, r: f32, n: usize) {
    for _ in 0..n {
        let a = az(ef, 0.0, TAU); let rr = az(ef, 0.1, r); let p = [c[0] + a.cos() * rr, c[1] + az(ef, -0.4, 0.4), c[2] + a.sin() * rr]; let v = [0.0, az(ef, 0.8, 1.6), 0.0]; let vida = az(ef, 0.6, 1.0); let tam = az(ef, 0.05, 0.1);
        if let Some(q) = ef.particula(p, v, vida, tam, c4(mz(col, BL, 0.4), 1.0), Te::Chispa, 0.0) { q.modo = 0; q.grav = 0.0; }
    }
}
/// lo que queda después de un golpe grande: otro estallido, aros, humo, brasas que suben, el aro del piso y la luz
fn fx_secuela(ef: &mut Efectos, d: V3, fd: V3, c1: V3, c2: V3, k: f32) {
    { let r = k.sqrt(); let q = vx::q_arriba(esf_az(ef)); vx::pon(Fo::Esfera, c1, d, q, [0.3 * r; 3], [1.1 * r; 3], 0.3, 0.0, 0, 1);
      vx::pon(Fo::Esfera, BL, d, q, [0.15 * r; 3], [0.6 * r; 3], 0.2, 0.0, 0, 1); }
    fx_estallido(ef, d, c1, c2, k * 0.85);
    for j in 0..3 { fx_aro(ef, d, [0.0; 3], if j == 1 { BL } else { c1 }, 0.35 * k.sqrt(), 7.0 + 4.0 * j as f32, 0.45 + 0.15 * j as f32); }
    for _ in 0..(14.0 * k) as usize { let o = ml(esf_az(ef), 0.6 * k.sqrt()); let v = [o[0], az(ef, 0.6, 2.0), o[2]]; let vida = az(ef, 1.0, 1.8);
        if let Some(q) = ef.particula(ad(d, o), v, vida, 0.05, c4(mz(c1, BL, 0.45), 1.0), Te::Chispa, 0.0) { q.modo = 0; q.grav = -0.05; q.fr = 0.8; } }
    fx_anillo_piso(ef, fd, c1, 2.4 * k.sqrt(), 0.9); ef.luz_temporal(d, 4.0 + 1.5 * k, ml(c1, 2.5), 0.5);
}
/// algo que cae brillando de `desde` a `hasta` en `vida` segundos (cometas, el orbe del dominio)
fn fx_cometa(ef: &mut Efectos, desde: V3, hasta: V3, vida: f32, col: V3, tam: f32) {
    let v = ml(sb(hasta, desde), 1.0 / vida);
    if let Some(q) = ef.particula(desde, v, vida, tam, c4(mz(col, BL, 0.3), 1.0), Te::Chispa, 0.0) { q.grav = 0.0; q.modo = 1; q.sv = Some(ml(nm(v), tam * 5.0)); }
    if let Some(q) = ef.particula(desde, v, vida, tam * 0.45, [1.0; 4], Te::Chispa, 0.0) { q.grav = 0.0; q.modo = 0; }
}

// ———————————————————————— los objetos hechos con código ————————————————————————
type B3 = [[f32; 3]; 3];
const I3: B3 = [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]];
fn rx(a: f32) -> B3 { let (s, c) = a.sin_cos(); [[1.0, 0.0, 0.0], [0.0, c, s], [0.0, -s, c]] }
fn ry(a: f32) -> B3 { let (s, c) = a.sin_cos(); [[c, 0.0, -s], [0.0, 1.0, 0.0], [s, 0.0, c]] }
fn rz(a: f32) -> B3 { let (s, c) = a.sin_cos(); [[c, s, 0.0], [-s, c, 0.0], [0.0, 0.0, 1.0]] }
fn rot(b: &B3, l: V3) -> V3 { [l[0] * b[0][0] + l[1] * b[1][0] + l[2] * b[2][0], l[0] * b[0][1] + l[1] * b[1][1] + l[2] * b[2][1], l[0] * b[0][2] + l[1] * b[1][2] + l[2] * b[2][2]] }
fn tr(b: &B3, c: V3, l: V3) -> V3 { ad(c, rot(b, l)) }
fn mb(a: &B3, b: &B3) -> B3 { [rot(a, b[0]), rot(a, b[1]), rot(a, b[2])] }
/// una base con su «arriba» hacia `d` (para pegar manchas sobre una esfera)
fn base_hacia(d: V3) -> B3 { let y = nm(d); let x = nm(cz(if y[1].abs() < 0.9 { ARR } else { [1.0, 0.0, 0.0] }, y)); [x, y, cz(x, y)] }

struct Mb { p: Vec<f32>, n: Vec<f32>, g: Vec<Vec<u32>>, m: Vec<MatI> }
impl Mb {
    fn mat(&mut self, c: u32, a: &str) -> usize { self.mat4(c, 1.0, a) }
    fn mat4(&mut self, c: u32, al: f32, a: &str) -> usize { let k = mv::hex(c); self.m.push(MatI { c: [k[0], k[1], k[2], al], img: -1, alfa: a.into(), dos: al < 0.99 }); self.g.push(vec![]); self.m.len() - 1 }
    fn v(&mut self, p: V3, n: V3) -> u32 { let i = (self.p.len() / 3) as u32; self.p.extend(p); self.n.extend(nm(n)); i }
    fn get(s: &[f32], i: u32) -> V3 { let i = i as usize * 3; [s[i], s[i + 1], s[i + 2]] }
    /// un triángulo, dado vuelta si hace falta para que mire hacia afuera (según las normales de sus puntas)
    fn t(&mut self, mi: usize, a: u32, b: u32, c: u32) {
        let (pa, pb, pc) = (Self::get(&self.p, a), Self::get(&self.p, b), Self::get(&self.p, c));
        let n = ad(ad(Self::get(&self.n, a), Self::get(&self.n, b)), Self::get(&self.n, c));
        if pe(cz(sb(pb, pa), sb(pc, pa)), n) < 0.0 { self.g[mi].extend([a, c, b]); } else { self.g[mi].extend([a, b, c]); }
    }
    fn q(&mut self, mi: usize, a: u32, b: u32, c: u32, d: u32) { self.t(mi, a, b, c); self.t(mi, a, c, d); }
    fn caja(&mut self, mi: usize, c: V3, h: V3, b: &B3) {
        for (ax, s) in [(0usize, 1.0f32), (0, -1.0), (1, 1.0), (1, -1.0), (2, 1.0), (2, -1.0)] {
            let (u, w) = ((ax + 1) % 3, (ax + 2) % 3); let mut ids = [0u32; 4];
            for (k, (su, sw)) in [(-1.0f32, -1.0f32), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)].into_iter().enumerate() {
                let mut l = [0.0; 3]; l[ax] = s * h[ax]; l[u] = su * h[u]; l[w] = sw * h[w]; let mut nl = [0.0; 3]; nl[ax] = s;
                ids[k] = self.v(tr(b, c, l), rot(b, nl));
            }
            self.q(mi, ids[0], ids[1], ids[2], ids[3]);
        }
    }
    fn elip(&mut self, mi: usize, c: V3, r: V3, b: &B3, seg: usize) {
        let (nu, nv) = (seg.max(6), (seg / 2).max(4)); let base = (self.p.len() / 3) as u32;
        for j in 0..=nv { let th = PI * j as f32 / nv as f32; for i in 0..=nu { let ph = TAU * i as f32 / nu as f32;
            let d = [th.sin() * ph.cos(), th.cos(), th.sin() * ph.sin()];
            self.v(tr(b, c, [d[0] * r[0], d[1] * r[1], d[2] * r[2]]), rot(b, [d[0] / r[0], d[1] / r[1], d[2] / r[2]])); } }
        for j in 0..nv as u32 { for i in 0..nu as u32 { let a = base + j * (nu as u32 + 1) + i; let bb = a + nu as u32 + 1; self.q(mi, a, a + 1, bb + 1, bb); } }
    }
    /// a lo largo del «y» local, de −h/2 (radio r0) a +h/2 (r1); con r1 = 0, un cono
    #[allow(clippy::too_many_arguments)]
    fn cil(&mut self, mi: usize, c: V3, r0: f32, r1: f32, h: f32, b: &B3, seg: usize, tapas: bool) {
        let base = (self.p.len() / 3) as u32; let k = (r0 - r1) / h;
        for i in 0..=seg { let a = TAU * i as f32 / seg as f32; let (s, co) = (a.sin(), a.cos());
            self.v(tr(b, c, [co * r0, -h / 2.0, s * r0]), rot(b, [co, k, s])); self.v(tr(b, c, [co * r1, h / 2.0, s * r1]), rot(b, [co, k, s])); }
        for i in 0..seg as u32 { let a = base + 2 * i; self.q(mi, a, a + 1, a + 3, a + 2); }
        if tapas { for (y, r, ny) in [(-h / 2.0, r0, -1.0f32), (h / 2.0, r1, 1.0)] { if r < 1e-4 { continue; }
            let cc = self.v(tr(b, c, [0.0, y, 0.0]), rot(b, [0.0, ny, 0.0])); let b0 = (self.p.len() / 3) as u32;
            for i in 0..=seg { let a = TAU * i as f32 / seg as f32; self.v(tr(b, c, [a.cos() * r, y, a.sin() * r]), rot(b, [0.0, ny, 0.0])); }
            for i in 0..seg as u32 { self.t(mi, cc, b0 + i, b0 + i + 1); } } }
    }
    /// un aro en el plano xz local (alrededor del «y»)
    fn toro(&mut self, mi: usize, c: V3, rr: f32, r: f32, b: &B3, seg: usize) {
        let (nu, nv) = (seg, 8usize); let base = (self.p.len() / 3) as u32;
        for i in 0..=nu { let a = TAU * i as f32 / nu as f32; let (ca, sa) = (a.cos(), a.sin()); for j in 0..=nv { let bb = TAU * j as f32 / nv as f32; let (cb, sbb) = (bb.cos(), bb.sin());
            self.v(tr(b, c, [ca * (rr + r * cb), r * sbb, sa * (rr + r * cb)]), rot(b, [ca * cb, sbb, sa * cb])); } }
        for i in 0..nu as u32 { for j in 0..nv as u32 { let a = base + i * (nv as u32 + 1) + j; let bb = a + nv as u32 + 1; self.q(mi, a, bb, bb + 1, a + 1); } }
    }
    /// un polígono (estrellado desde su centro) en el plano xy local, con grosor en z
    fn prisma(&mut self, mi: usize, c: V3, pts: &[(f32, f32)], g: f32, b: &B3) {
        let n = pts.len(); let (cx, cy) = (pts.iter().map(|p| p.0).sum::<f32>() / n as f32, pts.iter().map(|p| p.1).sum::<f32>() / n as f32);
        for (z, nz) in [(g / 2.0, 1.0f32), (-g / 2.0, -1.0)] {
            let cc = self.v(tr(b, c, [cx, cy, z]), rot(b, [0.0, 0.0, nz])); let b0 = (self.p.len() / 3) as u32;
            for p in pts { self.v(tr(b, c, [p.0, p.1, z]), rot(b, [0.0, 0.0, nz])); }
            for i in 0..n as u32 { self.t(mi, cc, b0 + i, b0 + (i + 1) % n as u32); }
        }
        for i in 0..n {
            let (p, q) = (pts[i], pts[(i + 1) % n]); let mut nl = [q.1 - p.1, -(q.0 - p.0), 0.0];
            if nl[0] * ((p.0 + q.0) * 0.5 - cx) + nl[1] * ((p.1 + q.1) * 0.5 - cy) < 0.0 { nl = [-nl[0], -nl[1], 0.0]; }
            let nw = rot(b, nl); let ids = [self.v(tr(b, c, [p.0, p.1, g / 2.0]), nw), self.v(tr(b, c, [q.0, q.1, g / 2.0]), nw), self.v(tr(b, c, [q.0, q.1, -g / 2.0]), nw), self.v(tr(b, c, [p.0, p.1, -g / 2.0]), nw)];
            self.q(mi, ids[0], ids[1], ids[2], ids[3]);
        }
    }
    fn fin(self) -> accesorio::Desempacado {
        let nv = self.p.len() / 3; let grupos = self.g.into_iter().enumerate().filter(|(_, g)| !g.is_empty()).collect();
        accesorio::Desempacado { pos: self.p, nor: self.n, uv: vec![0.0; nv * 2], grupos, mats: self.m, imgs: vec![], huesos: json!([]), hb: vec![0; nv * 3], hw: vec![0; nv * 2] }
    }
}
fn estrella_pts(ro: f32, ri: f32, n: usize) -> Vec<(f32, f32)> { (0..n * 2).map(|k| { let a = PI / 2.0 + PI * k as f32 / n as f32; let r = if k % 2 == 0 { ro } else { ri }; (a.cos() * r, a.sin() * r) }).collect() }
fn corazon_pts(k: f32) -> Vec<(f32, f32)> { (0..40).map(|i| { let t = TAU * i as f32 / 40.0; (16.0 * t.sin().powi(3) * k, (13.0 * t.cos() - 5.0 * (2.0 * t).cos() - 2.0 * (3.0 * t).cos() - (4.0 * t).cos()) * k) }).collect() }
/// ¿el objeto tiene el origen en los pies? (los que caminan o andan)
fn es_criatura(i: usize) -> bool { matches!(i, 15 | 16 | 17 | 18 | 22 | 23 | 24) }
fn escala_prop(i: usize) -> f32 {
    match i { 1 => 1.7, 2 => 1.6, 3 => 1.1, 6 => 1.2, 8 | 11 => 1.4, 9 | 10 | 21 => 1.5, 26 => 1.4, 12 => 1.2, 4 | 5 | 7 => 1.1, ORBE => 0.17, _ => 1.0 }
}
/// la malla de cada objeto (los índices de mv::Prop; 28: la burbuja del escudo, 29: el orbe de energía)
fn geo(i: usize) -> Option<accesorio::Desempacado> {
    let mut b = Mb { p: vec![], n: vec![], g: vec![], m: vec![] };
    let z0 = [0.0f32; 3];
    let en_sup = |r: V3, x: f32, y: f32| r[2] * (1.0 - (x / r[0]).powi(2) - (y / r[1]).powi(2)).max(0.0).sqrt();
    match i {
        1 => { // la pelota: blanca con los parches negros (los vértices de un icosaedro)
            let w = b.mat(0xf7f7f7, "brillo"); let n = b.mat(0x15151c, "op"); b.elip(w, z0, [0.11; 3], &I3, 16);
            let f = 1.618f32; for d in [[0.0, 1.0, f], [0.0, -1.0, f], [0.0, 1.0, -f], [0.0, -1.0, -f], [1.0, f, 0.0], [-1.0, f, 0.0], [1.0, -f, 0.0], [-1.0, -f, 0.0], [f, 0.0, 1.0], [-f, 0.0, 1.0], [f, 0.0, -1.0], [-f, 0.0, -1.0]] {
                let d = nm(d); b.elip(n, ml(d, 0.104), [0.036, 0.012, 0.036], &base_hacia(d), 8); }
        }
        2 => { let v = b.mat(0x3fa34d, "op"); let c = b.mat(0x9fe0a4, "op"); let o = b.mat(0x1e6b2a, "op");
            b.caja(v, z0, [0.17, 0.08, 0.004], &I3); b.caja(c, z0, [0.14, 0.06, 0.0046], &I3); b.cil(o, z0, 0.036, 0.036, 0.0102, &rx(PI / 2.0), 16, true);
            b.caja(o, [-0.11, 0.0, 0.0], [0.012, 0.045, 0.0049], &I3); b.caja(o, [0.11, 0.0, 0.0], [0.012, 0.045, 0.0049], &I3); }
        3 => { // el escudo de Rosa: disco rosa con borde y la rosa en el medio
            let p = b.mat(0xff9ccf, "brillo"); let r = b.mat(0xd94c8f, "brillo"); let f = b.mat(0xffd6ea, "op");
            b.cil(p, z0, 0.42, 0.42, 0.05, &rx(PI / 2.0), 28, true); b.toro(r, z0, 0.42, 0.035, &rx(PI / 2.0), 28);
            let pet: Vec<(f32, f32)> = (0..40).map(|k| { let a = TAU * k as f32 / 40.0; let rr = 0.08 + 0.1 * (2.5 * a).cos().abs(); (a.cos() * rr, a.sin() * rr) }).collect();
            b.prisma(r, [0.0, 0.0, 0.035], &pet, 0.03, &I3); b.elip(f, [0.0, 0.0, 0.055], [0.05, 0.05, 0.02], &I3, 12);
            b.toro(f, [0.0, 0.0, 0.03], 0.3, 0.012, &rx(PI / 2.0), 28);
        }
        4 => { let y = b.mat(0xffd84a, "luz"); b.prisma(y, z0, &estrella_pts(0.26, 0.11, 5), 0.09, &I3); }
        5 => { let r = b.mat(0xff3d6e, "brillo"); b.prisma(r, [0.0, -0.02, 0.0], &corazon_pts(0.0125), 0.1, &I3); }
        6 => { let n = b.mat(0x2d2a6e, "brillo"); b.elip(n, [0.0, -0.12, 0.0], [0.085, 0.065, 0.06], &rz(0.35), 12); b.caja(n, [0.07, 0.06, 0.0], [0.012, 0.18, 0.012], &I3);
            b.prisma(n, z0, &[(0.06, 0.24), (0.18, 0.13), (0.17, 0.08), (0.08, 0.15)], 0.024, &I3); }
        7 => { // la TNT: roja, la faja blanca con «TNT» en las cuatro caras y la mecha prendida
            let r = b.mat(0xd9302b, "op"); let w = b.mat(0xf1efe6, "op"); let k = b.mat(0x1b1b1b, "op"); let ch = b.mat(0xffe066, "luz");
            b.caja(r, z0, [0.2; 3], &I3); b.caja(w, z0, [0.205, 0.07, 0.205], &I3); b.caja(k, [0.0, 0.2, 0.0], [0.16, 0.004, 0.16], &I3);
            for f in 0..4 { let bb = ry(f as f32 * PI / 2.0); let z = 0.208;
                for (x0, t) in [(-0.11f32, true), (0.0, false), (0.11, true)] {
                    if t { b.caja(k, tr(&bb, z0, [x0, 0.042, z]), [0.036, 0.01, 0.003], &bb); b.caja(k, tr(&bb, z0, [x0, -0.006, z]), [0.01, 0.046, 0.003], &bb); }
                    else { b.caja(k, tr(&bb, z0, [x0 - 0.026, 0.0, z]), [0.009, 0.052, 0.003], &bb); b.caja(k, tr(&bb, z0, [x0 + 0.026, 0.0, z]), [0.009, 0.052, 0.003], &bb);
                        b.caja(k, tr(&bb, z0, [x0, 0.0, z]), [0.009, 0.058, 0.003], &mb(&bb, &rz(0.47))); } } }
            b.cil(k, [0.0, 0.26, 0.0], 0.008, 0.008, 0.12, &I3, 6, false); b.elip(ch, [0.0, 0.33, 0.0], [0.032; 3], &I3, 8);
        }
        8 => { // Rick pepinillo
            let g = b.mat(0x6fb83f, "brillo"); let d = b.mat(0x3f7a22, "op"); let w = b.mat(0xffffff, "op"); let k = b.mat(0x111111, "op"); let m = b.mat(0x5a1f1f, "op");
            let r = [0.12, 0.3, 0.1]; b.elip(g, z0, r, &I3, 16);
            for (x, y, s) in [(-0.08f32, 0.15f32, 1.0f32), (0.09, -0.05, 1.0), (-0.07, -0.18, -1.0), (0.06, 0.22, -1.0), (0.1, 0.06, -1.0), (-0.1, -0.02, -1.0), (0.02, -0.22, 1.0)] { b.elip(d, [x, y, s * en_sup(r, x, y)], [0.022; 3], &I3, 6); }
            for x in [-0.04f32, 0.04] { b.elip(w, [x, 0.12, en_sup(r, x, 0.12) - 0.004], [0.034, 0.032, 0.02], &I3, 10); b.elip(k, [x * 1.1, 0.115, en_sup(r, x, 0.12) + 0.012], [0.013; 3], &I3, 8); }
            b.caja(d, [0.0, 0.17, en_sup(r, 0.0, 0.17) + 0.002], [0.075, 0.011, 0.01], &I3); b.caja(m, [0.0, 0.03, en_sup(r, 0.0, 0.03)], [0.045, 0.013, 0.008], &I3);
        }
        9 => { let o = b.mat(0xffc93c, "cromo"); b.toro(o, [0.0, 0.16, 0.0], 0.07, 0.022, &rx(PI / 2.0), 18); b.caja(o, [0.0, -0.02, 0.0], [0.018, 0.15, 0.012], &I3);
            b.caja(o, [0.04, -0.13, 0.0], [0.025, 0.014, 0.012], &I3); b.caja(o, [0.035, -0.085, 0.0], [0.02, 0.012, 0.012], &I3); }
        10 => { let m = b.mat(0xd9a066, "op"); let r = b.mat(0xff7ab8, "brillo");
            b.toro(m, z0, 0.12, 0.06, &I3, 20); b.toro(r, [0.0, 0.028, 0.0], 0.12, 0.05, &I3, 20);
            let cs = [b.mat(0xffffff, "op"), b.mat(0x4fc3ff, "op"), b.mat(0xffe14d, "op"), b.mat(0x7bff8a, "op")];
            for k in 0..18 { let a = TAU * k as f32 / 18.0 + hsh(k) * 0.3; let rr = 0.12 + (hsh(k + 40) - 0.5) * 0.06; b.caja(cs[k as usize % 4], [a.cos() * rr, 0.078, a.sin() * rr], [0.014, 0.004, 0.004], &ry(hsh(k + 80) * PI)); } }
        11 => { let m = b.mat(0xc68a4a, "op"); let ch = b.mat(0x3b2412, "op"); b.cil(m, z0, 0.16, 0.16, 0.035, &rx(PI / 2.0), 22, true);
            for k in 0..9u32 { let a = TAU * hsh(k); let rr = 0.12 * hsh(k + 9).sqrt(); for s in [1.0f32, -1.0] { b.elip(ch, [a.cos() * rr, a.sin() * rr, s * 0.018], [0.02, 0.02, 0.01], &I3, 6); } } }
        12 => { let w = b.mat(0xffffff, "op"); for (c, r) in [([0.0, 0.0, 0.0], 0.22), ([0.22, -0.04, 0.0], 0.16), ([-0.22, -0.05, 0.0], 0.15), ([0.1, 0.12, 0.02], 0.15), ([-0.1, 0.1, -0.02], 0.14), ([0.0, -0.08, 0.1], 0.14)] { b.elip(w, c, [r; 3], &I3, 12); } }
        13 => { // el bate (la empuñadura en el origen, apunta a +z)
            let m = b.mat(0xc9a06a, "brillo"); let k = b.mat(0x2a2a2a, "op");
            b.cil(m, [0.0, 0.0, 0.45], 0.022, 0.048, 0.8, &rx(PI / 2.0), 14, true); b.cil(k, [0.0, 0.0, 0.06], 0.025, 0.025, 0.16, &rx(PI / 2.0), 10, true);
            b.elip(m, [0.0, 0.0, 0.85], [0.048, 0.048, 0.03], &I3, 12); b.cil(k, [0.0, 0.0, -0.03], 0.036, 0.036, 0.022, &rx(PI / 2.0), 10, true); }
        14 => { // la espada de Rosa: hoja fina, la cazoleta rosa con forma de rosa
            let h = b.mat(0xeef3fb, "cromo"); let p = b.mat(0xff8fc7, "brillo"); let d = b.mat(0xd94c8f, "brillo");
            b.caja(h, [0.0, 0.0, 0.5], [0.006, 0.032, 0.42], &I3); b.prisma(h, z0, &[(-0.92, 0.032), (-0.92, -0.032), (-1.04, 0.0)], 0.012, &ry(PI / 2.0));
            b.elip(p, [0.0, 0.0, 0.03], [0.095, 0.095, 0.04], &I3, 14); b.toro(d, [0.0, 0.0, 0.05], 0.085, 0.02, &rx(PI / 2.0), 16);
            for k in 0..5 { let a = TAU * k as f32 / 5.0; b.elip(d, [a.cos() * 0.06, a.sin() * 0.06, 0.065], [0.03, 0.03, 0.015], &I3, 8); }
            b.cil(p, [0.0, 0.0, -0.09], 0.016, 0.019, 0.16, &rx(PI / 2.0), 10, true); b.elip(d, [0.0, 0.0, -0.18], [0.03; 3], &I3, 10); }
        15 => { // el León (rosa, con la melena enorme)
            let p = b.mat(0xf6a3c8, "op"); let m = b.mat(0xffc6df, "op"); let k = b.mat(0x1a1020, "op"); let n = b.mat(0xd9668f, "op");
            b.elip(p, [0.0, 0.62, -0.05], [0.3, 0.27, 0.55], &I3, 16);
            for (x, z) in [(-0.17f32, 0.3f32), (0.17, 0.3), (-0.17, -0.38), (0.17, -0.38)] { b.cil(p, [x, 0.24, z], 0.075, 0.085, 0.44, &I3, 10, true); b.elip(p, [x, 0.04, z + 0.03], [0.09, 0.05, 0.11], &I3, 10); }
            b.elip(m, [0.0, 0.95, 0.42], [0.36, 0.36, 0.26], &I3, 16);
            for j in 0..10 { let a = TAU * j as f32 / 10.0; b.elip(m, [a.cos() * 0.3, 0.95 + a.sin() * 0.3, 0.38], [0.14, 0.14, 0.15], &I3, 10); }
            b.elip(p, [0.0, 0.93, 0.6], [0.2, 0.2, 0.17], &I3, 14); b.elip(m, [0.0, 0.85, 0.74], [0.1, 0.07, 0.07], &I3, 10); b.elip(n, [0.0, 0.9, 0.8], [0.035, 0.025, 0.02], &I3, 8);
            for x in [-0.08f32, 0.08] { b.elip(k, [x, 1.0, 0.74], [0.03, 0.04, 0.02], &I3, 8); b.elip(p, [x * 1.9, 1.13, 0.55], [0.06, 0.07, 0.04], &I3, 8); }
            b.cil(p, [0.0, 0.75, -0.7], 0.03, 0.03, 0.4, &rx(-0.6), 8, false); b.elip(m, [0.0, 0.92, -0.83], [0.08; 3], &I3, 10); }
        16 => { // el gólem de hierro (de bloques)
            let g = b.mat(0xd9d4c7, "op"); let o = b.mat(0xb8b0a0, "op"); let v = b.mat(0x4c8a3a, "op"); let r = b.mat(0xd02020, "luz");
            b.caja(g, [0.0, 1.1, 0.0], [0.36, 0.3, 0.2], &I3); b.caja(o, [0.0, 0.72, 0.0], [0.24, 0.1, 0.14], &I3);
            for x in [-0.14f32, 0.14] { b.caja(g, [x, 0.31, 0.0], [0.11, 0.31, 0.11], &I3); }
            for x in [-0.47f32, 0.47] { b.caja(g, [x, 0.84, 0.0], [0.1, 0.5, 0.1], &I3); }
            b.caja(g, [0.0, 1.55, 0.04], [0.15, 0.15, 0.14], &I3); b.caja(o, [0.0, 1.5, 0.21], [0.03, 0.06, 0.04], &I3); b.caja(o, [0.0, 1.63, 0.185], [0.15, 0.025, 0.02], &I3);
            for x in [-0.065f32, 0.065] { b.caja(r, [x, 1.57, 0.183], [0.025, 0.018, 0.01], &I3); }
            b.caja(v, [0.12, 1.2, 0.205], [0.022, 0.18, 0.006], &I3); b.caja(v, [-0.2, 0.95, 0.205], [0.022, 0.12, 0.006], &I3); b.caja(v, [0.47, 0.6, 0.104], [0.05, 0.2, 0.006], &I3); }
        17 => { // un monstruo de un ojo
            let g = b.mat(0x7ad04a, "brillo"); let w = b.mat(0xffffff, "op"); let k = b.mat(0x111111, "op"); let h = b.mat(0xf3e9c6, "op"); let ro = b.mat(0xff5c8a, "op");
            b.elip(g, [0.0, 0.7, 0.0], [0.5, 0.6, 0.45], &I3, 18); b.elip(w, [0.0, 0.95, 0.36], [0.2, 0.2, 0.12], &I3, 14); b.elip(k, [0.0, 0.95, 0.47], [0.08, 0.09, 0.03], &I3, 10);
            for s in [-1.0f32, 1.0] { b.cil(h, [s * 0.25, 1.32, 0.0], 0.07, 0.0, 0.3, &rz(-s * 0.5), 10, true); b.elip(g, [s * 0.52, 0.65, 0.1], [0.13, 0.28, 0.13], &rz(s * 0.4), 12);
                b.elip(g, [s * 0.22, 0.08, 0.08], [0.16, 0.09, 0.2], &I3, 12); b.elip(ro, [s * 0.3, 0.78, 0.36], [0.06, 0.04, 0.03], &I3, 8); }
            b.elip(k, [0.0, 0.58, 0.38], [0.24, 0.08, 0.07], &I3, 12);
            for x in [-0.14f32, -0.05, 0.05, 0.14] { b.cil(w, [x, 0.64, 0.43], 0.03, 0.0, 0.07, &rx(PI), 6, true); } }
        18 => { // Mr. Meeseeks
            let a = b.mat(0x73c8f2, "brillo"); let k = b.mat(0x101828, "op"); let bo = b.mat(0x2b4a66, "op");
            b.elip(a, [0.0, 0.62, 0.0], [0.17, 0.36, 0.15], &I3, 16); b.elip(a, [0.0, 1.12, 0.02], [0.17, 0.2, 0.16], &I3, 16);
            for s in [-1.0f32, 1.0] { b.elip(k, [s * 0.06, 1.17, 0.155], [0.022, 0.03, 0.015], &I3, 8); b.cil(a, [s * 0.24, 0.76, 0.0], 0.035, 0.03, 0.42, &rz(s * 0.6), 8, true);
                b.elip(a, [s * 0.38, 0.95, 0.0], [0.05; 3], &I3, 8); b.cil(a, [s * 0.07, 0.17, 0.0], 0.04, 0.04, 0.34, &I3, 8, true); }
            b.elip(bo, [0.0, 1.03, 0.15], [0.07, 0.03, 0.02], &I3, 10); }
        19 => { let c = b.mat(0x9b59ff, "brillo"); let l = b.mat(0xe8dcff, "luz"); b.caja(c, z0, [0.2; 3], &I3);
            for ax in 0..3 { for (s1, s2) in [(1.0f32, 1.0f32), (1.0, -1.0), (-1.0, 1.0), (-1.0, -1.0)] { let mut c0 = [0.0; 3]; let mut h = [0.02; 3]; c0[(ax + 1) % 3] = s1 * 0.2; c0[(ax + 2) % 3] = s2 * 0.2; h[ax] = 0.215; b.caja(l, c0, h, &I3); } } }
        20 => { let m = b.mat(0xffc1dc, "op"); let cr = b.mat(0xffffff, "op"); let v = b.mat(0x7ad3ff, "op"); let f = b.mat(0xffb03b, "luz"); let ce = b.mat(0xe0213a, "brillo");
            b.cil(m, [0.0, 0.08, 0.0], 0.26, 0.26, 0.16, &I3, 22, true); b.cil(cr, [0.0, 0.17, 0.0], 0.265, 0.265, 0.03, &I3, 22, true);
            b.cil(m, [0.0, 0.26, 0.0], 0.17, 0.17, 0.14, &I3, 20, true); b.cil(cr, [0.0, 0.34, 0.0], 0.175, 0.175, 0.025, &I3, 20, true);
            b.cil(v, [0.0, 0.42, 0.0], 0.015, 0.015, 0.14, &I3, 8, true); b.elip(f, [0.0, 0.52, 0.0], [0.025, 0.045, 0.025], &I3, 8);
            for k in 0..6 { let a = TAU * k as f32 / 6.0; b.elip(ce, [a.cos() * 0.13, 0.37, a.sin() * 0.13], [0.03; 3], &I3, 8); } }
        21 => { // la copa: base con dos aros verdes, el cuerpo que se abre y el globo
            let o = b.mat(0xffcc33, "cromo"); let v = b.mat(0x1f8a4c, "brillo");
            b.cil(o, [0.0, 0.04, 0.0], 0.11, 0.1, 0.08, &I3, 18, true); b.toro(v, [0.0, 0.1, 0.0], 0.085, 0.022, &I3, 18); b.toro(v, [0.0, 0.15, 0.0], 0.075, 0.02, &I3, 18);
            b.cil(o, [0.0, 0.3, 0.0], 0.07, 0.11, 0.3, &I3, 16, false);
            for k in 0..3 { let a = TAU * k as f32 / 3.0; b.elip(o, [a.cos() * 0.085, 0.33, a.sin() * 0.085], [0.035, 0.15, 0.035], &mb(&ry(-a), &rx(0.25)), 10); }
            b.elip(o, [0.0, 0.53, 0.0], [0.14, 0.13, 0.14], &I3, 16); }
        22 => { // el auto
            let r = b.mat(0xe8322f, "brillo"); let v = b.mat(0x9fd8ff, "brillo"); let k = b.mat(0x1c1c1c, "op"); let l = b.mat(0xfff2a8, "luz"); let g = b.mat(0xc0c0c0, "cromo");
            b.caja(r, [0.0, 0.33, 0.0], [0.42, 0.14, 0.85], &I3); b.caja(r, [0.0, 0.58, -0.08], [0.36, 0.12, 0.45], &I3); b.caja(v, [0.0, 0.6, -0.08], [0.37, 0.085, 0.42], &I3);
            b.caja(v, [0.0, 0.6, 0.375], [0.3, 0.08, 0.006], &I3); b.caja(v, [0.0, 0.6, -0.535], [0.3, 0.08, 0.006], &I3);
            for (x, z) in [(-0.42f32, 0.55f32), (0.42, 0.55), (-0.42, -0.55), (0.42, -0.55)] { b.cil(k, [x, 0.17, z], 0.17, 0.17, 0.12, &rz(PI / 2.0), 16, true); b.cil(g, [x * 1.03, 0.17, z], 0.08, 0.08, 0.125, &rz(PI / 2.0), 10, true); }
            for x in [-0.28f32, 0.28] { b.caja(l, [x, 0.36, 0.855], [0.07, 0.04, 0.006], &I3); } b.caja(k, [0.0, 0.3, 0.855], [0.14, 0.04, 0.005], &I3); }
        23 => { let m = b.mat(0x8b5a2b, "op"); let c = b.mat(0xd8b088, "op"); let k = b.mat(0x111111, "op");
            b.elip(m, [0.0, 0.42, 0.0], [0.3, 0.36, 0.26], &I3, 14); b.elip(c, [0.0, 0.38, 0.17], [0.19, 0.24, 0.12], &I3, 12); b.elip(m, [0.0, 0.92, 0.02], [0.22, 0.2, 0.2], &I3, 14);
            b.elip(c, [0.0, 0.87, 0.19], [0.09, 0.07, 0.07], &I3, 10); b.elip(k, [0.0, 0.9, 0.26], [0.035, 0.025, 0.02], &I3, 8);
            for s in [-1.0f32, 1.0] { b.elip(k, [s * 0.08, 0.98, 0.18], [0.025; 3], &I3, 8); b.elip(m, [s * 0.15, 1.1, 0.0], [0.07, 0.07, 0.04], &I3, 8); b.elip(c, [s * 0.15, 1.1, 0.03], [0.04, 0.04, 0.02], &I3, 8);
                b.elip(m, [s * 0.3, 0.5, 0.08], [0.09, 0.2, 0.09], &rz(s * 0.5), 10); b.elip(m, [s * 0.15, 0.1, 0.1], [0.1, 0.1, 0.15], &I3, 10); } }
        24 => { let m = b.mat(0x7a4a24, "op"); let c = b.mat(0xe8c08a, "op"); let k = b.mat(0x111111, "op");
            b.elip(m, [0.0, 0.38, 0.0], [0.2, 0.27, 0.18], &I3, 14); b.elip(c, [0.0, 0.35, 0.12], [0.13, 0.18, 0.08], &I3, 10); b.elip(m, [0.0, 0.78, 0.0], [0.18, 0.17, 0.17], &I3, 14);
            b.elip(c, [0.0, 0.75, 0.11], [0.13, 0.11, 0.08], &I3, 12); b.elip(k, [0.0, 0.7, 0.185], [0.04, 0.012, 0.01], &I3, 8);
            for s in [-1.0f32, 1.0] { b.elip(k, [s * 0.05, 0.79, 0.17], [0.022; 3], &I3, 8); b.elip(c, [s * 0.19, 0.8, 0.0], [0.06, 0.07, 0.03], &I3, 8);
                b.cil(m, [s * 0.24, 0.42, 0.06], 0.04, 0.035, 0.42, &rz(s * 0.25), 8, true); b.cil(m, [s * 0.09, 0.1, 0.0], 0.05, 0.05, 0.2, &I3, 8, true); }
            b.toro(m, [0.0, 0.3, -0.27], 0.11, 0.025, &rx(0.3), 14); }
        25 => { // el pico de diamante (empuñadura en el origen, apunta a +z; la cabeza de cubitos)
            let m = b.mat(0x8a5a2b, "op"); let d = b.mat(0x4fe6d6, "brillo"); let o = b.mat(0x2a9c94, "op");
            b.caja(m, [0.0, 0.0, 0.35], [0.025, 0.025, 0.38], &I3);
            for k in -4i32..=4 { let y = k as f32 * 0.07; b.caja(if k.abs() > 2 { o } else { d }, [0.0, y, 0.72 - (k * k) as f32 * 0.012], [0.035, 0.036, 0.035], &I3); } }
        26 => { let m = b.mat(0x9c6b3e, "op"); let p = b.mat(0xc9ced6, "cromo"); let r = b.mat(0xff4757, "op");
            b.cil(m, z0, 0.012, 0.012, 0.7, &rx(PI / 2.0), 8, true); b.cil(p, [0.0, 0.0, 0.39], 0.035, 0.0, 0.09, &rx(PI / 2.0), 8, true);
            for k in 0..3 { let bb = rz(k as f32 * TAU / 3.0); b.caja(r, tr(&bb, z0, [0.0, 0.03, -0.3]), [0.003, 0.025, 0.06], &bb); } }
        27 => { let r = b.mat(0x4a3b33, "op"); let l = b.mat(0xff7a1a, "luz"); b.elip(r, z0, [0.3, 0.27, 0.29], &I3, 14);
            for k in 0..6u32 { let d = nm([hsh(k) - 0.5, hsh(k + 7) - 0.5, hsh(k + 13) - 0.5]); b.elip(r, ml(d, 0.22), [0.14; 3], &I3, 10); }
            for k in 0..7u32 { let d = nm([hsh(k + 30) - 0.5, hsh(k + 37) - 0.5, hsh(k + 43) - 0.5]); b.elip(l, ml(d, 0.285), [0.07, 0.02, 0.07], &base_hacia(d), 8); } }
        BURBUJA => { let a = b.mat4(0xffb3dd, 0.28, "brillo"); b.elip(a, z0, [1.0; 3], &I3, 24); }
        ORBE => { let a = b.mat(0xffffff, "luz"); b.elip(a, z0, [1.0; 3], &I3, 16); }
        _ => return None,
    }
    Some(b.fin())
}

/// lo que se ve de una escena de ataque: los centros (con la pose), los pies, hacia dónde va y el costado
#[derive(Clone, Copy)]
struct Esc { a: V3, d: V3, pa: V3, pd: V3, dir: V3, lat: V3, ls: V3, alto_a: f32, alto_d: f32, dist: f32 }

impl Juego {
    pub(crate) fn jbp_activa(&self) -> bool { self.jbp.on }
    fn jbp_enviar(&mut self, k: &str, mut d: Value) {
        if self.jbp.bot { return; }
        d["k"] = json!(k); if self.en_red.en_sala() { self.en_red.red.publicar("a", &d.to_string(), false); }
    }
    fn jbp_mi_info(&self) -> Option<Value> {
        let (id, nom, fase, nv, archivo, alto) = self.jb_para_pelea()?;
        Some(json!({"id": id, "n": nom, "f": fase, "nv": nv, "a": archivo, "al": alto, "fu": self.jb.fu, "df": self.jb.df}))
    }
    fn jbp_son(&mut self, n: &str, vol: f32, tono: f32, p: V3) { self.sonido.tocar(n, vol, tono, Some(p)); }
    fn jbp_escena(&self, mio: bool) -> Esc {
        let p = &self.jbp; let e3 = [p.eje[0], 0.0, p.eje[1]];
        let (at, de, dir) = if mio { (&p.a, &p.b, e3) } else { (&p.b, &p.a, ml(e3, -1.0)) };
        Esc { a: centro_de(at, dir), d: centro_de(de, ml(dir, -1.0)), pa: at.base, pd: de.base, dir, lat: [-dir[2], 0.0, dir[0]], ls: [-p.eje[1], 0.0, p.eje[0]], alto_a: alto_de(at), alto_d: alto_de(de), dist: lg(sb(de.base, at.base)) }
    }
    /// empezar la pelea: la arena, los dos, la cámara en tercera persona y el cartel
    #[allow(clippy::too_many_arguments)]
    fn jbp_empezar(&mut self, rival: String, a: Luchador, b: Luchador, centro: V3, eje: [f32; 2], empiezo: bool, bot: bool) {
        self.jbp_quitar_cuerpos();
        let props = std::mem::take(&mut self.jbp.props); let props_ok = self.jbp.props_ok;
        let piso = self.jug.pos[1] - 0.95; let c = [centro[0], piso, centro[2]];
        let l = (eje[0] * eje[0] + eje[1] * eje[1]).sqrt().max(1e-4); let eje = [eje[0] / l, eje[1] / l];
        let tit = (String::from("¡A pelear!"), format!("{} vs {}", a.jb_nom, b.jb_nom), [1.0, 0.82, 0.3], 0.0, true);
        self.jbp = Pelea { on: true, bot, rival, a, b, centro: c, eje, piso, turno: empiezo, t_turno: T_TURNO, props, props_ok, cinta: 1.0, titulo: Some(tit), bot_t: 1.6, ..Default::default() };
        let e3 = [eje[0], 0.0, eje[1]]; self.jbp.a.base = sb(c, ml(e3, LEJOS_JB)); self.jbp.b.base = ad(c, ml(e3, LEJOS_JB));
        self.jbp.antes = Some(self.camara); self.camara = 1; self.jbp.menu = false;
        self.jbp_son("UI_blip", 0.9, 0.8, c); self.son_nav("clic", Some("clic"));
    }
    fn jbp_salir(&mut self) {
        if !self.jbp.on { return; }
        self.jbp_quitar_cuerpos();
        if let Some(c) = self.jbp.antes.take() { self.camara = c; }
        if let Some(pa) = self.jbp.part_antes.take() { self.ef.part = pa; }
        vx::limpiar(); self.jbp.on = false; self.jbp.g = None; self.jbp.cola = None; self.jbp.tinte = None; self.jbp.cinta = 0.0; self.jbp.nums.clear();
    }
    /// (pruebas) una pelea contra un bot, con mi JBuddy puesto sin código
    pub fn jbp_prueba(&mut self, yo: &str, fy: usize, el: &str, fe: usize) {
        self.jb_poner_prueba(yo, fy);
        let Some(mia) = self.jbp_mi_info() else { return }; let Some(a) = luchador(&mia, "yo", "Vos") else { return };
        let Some(c) = CATALOGO.iter().find(|c| c.0 == el) else { return };
        let Some(b) = luchador(&json!({"id": el, "f": fe, "nv": 10 + 5 * fe, "a": c.3[fe.min(2)], "al": 1.0}), "bot", "Bot") else { return };
        let f = [self.jug.yaw.sin(), self.jug.yaw.cos()]; let p = self.jug.pos;
        self.jbp_empezar("bot".into(), a, b, [p[0] + f[0] * LEJOS_JUG, p[1], p[2] + f[1] * LEJOS_JUG], f, true, true);
    }
    /// (pruebas) ¿ya están los dos modelos?
    pub fn jbp_listo(&self) -> bool { self.jbp.a.modelo.is_some() && self.jbp.b.modelo.is_some() && (0..2).all(|k| self.jbp.npc[k].is_some() || self.jbp.sin_pk[k]) }
    /// (pruebas) saltar la intro y tirar un ataque ya
    pub fn jbp_forzar(&mut self, mio: bool, i: usize) {
        self.jbp.t = self.jbp.t.max(T_INTRO + 0.1); self.jbp.g = None; self.jbp.turno = mio; self.jbp.titulo = None;
        if i == 3 { if mio { self.jbp.a.en = 3; } else { self.jbp.b.en = 3; } }
        let (d, cr) = self.jbp_calc(mio, i); self.jbp_atacar(mio, i, d, cr);
    }
    /// el daño que hace un ataque (lo calcula el que ataca): base de la fase, ±15 %, 12 % de crítico (no en la ulti)
    fn jbp_calc(&mut self, mio: bool, i: usize) -> (f32, bool) {
        let (at, de) = if mio { (&self.jbp.a, &self.jbp.b) } else { (&self.jbp.b, &self.jbp.a) };
        let m = mv::movs(&at.jb, at.fase)[i]; let (fase, esc) = (at.fase, de.escudo);
        let r = self.ef.azar() as f32; let cr = i < 3 && (self.ef.azar() as f32) < 0.12;
        let mut d = mv::dano_base(i, fase) * (0.85 + 0.3 * r); if cr { d *= 1.5; }
        // (el nivel y las habilidades de la cuenta pesan: nivel 30 con fuerza 100 pega ~1,6 veces; la defensa del otro baja)
        let nv = |x: u32| (x.clamp(1, 30) - 1) as f32;
        d *= (1.0 + 0.012 * nv(at.nivel)) * (1.0 + at.fu / 400.0) / ((1.0 + 0.008 * nv(de.nivel)) * (1.0 + de.df / 400.0));
        match m.v { Verbo::Curar => d *= 0.35, Verbo::Escudo => d *= 0.5, _ => {} }
        if esc { d *= 0.5; }
        (d.round().max(1.0), cr)
    }
    fn jbp_puedo(&self, i: usize) -> Result<(), String> {
        let a = &self.jbp.a;
        if i == 2 && a.cd > 0 { return Err("El fuerte descansa un turno".into()); }
        if i == 3 && a.en < 3 { return Err(format!("La ulti se carga con 3 ataques ({}/3)", a.en)); }
        Ok(())
    }
    fn jbp_elegir(&mut self, i: usize) {
        let p = &self.jbp; if !p.on || !p.turno || p.g.is_some() || p.fin.is_some() || p.t < T_INTRO { return; }
        if let Err(e) = self.jbp_puedo(i) { self.avisar(e); self.son_nav("clic", Some("clic")); return; }
        let (d, cr) = self.jbp_calc(true, i);
        let r = self.jbp.rival.clone(); self.jbp_enviar("jbpm", json!({"para": r, "i": i, "d": d, "cr": cr}));
        self.son_nav("clic", Some("clic")); self.jbp_atacar(true, i, d, cr);
    }
    /// arrancar la animación de un ataque (mío o del otro); la energía y el descanso del fuerte se anotan acá
    fn jbp_atacar(&mut self, mio: bool, i: usize, d: f32, cr: bool) {
        let i = i.min(3);
        let (jb, fase, nom) = { let l = if mio { &self.jbp.a } else { &self.jbp.b }; (l.jb.clone(), l.fase, l.jb_nom.clone()) };
        let m = mv::movs(&jb, fase)[i];
        let (dur, vs, hit, k) = match i { 3 => (5.7, 1.9, 4.4, 3.0), 2 => (2.5, 0.15, 1.25, 2.0), _ => (1.8, 0.1, 0.8, 1.3) };
        let cura = if m.v == Verbo::Curar { mv::dano_base(i, fase) * 0.9 } else { 0.0 };
        { let l = if mio { &mut self.jbp.a } else { &mut self.jbp.b }; l.en = if i == 3 { 0 } else { (l.en + 1).min(3) }; l.cd = u8::from(i == 2); }
        self.jbp.g = Some(Golpe { mio, i, m, t: 0.0, dur, vs, hit, d, cr, cura, hecho: false, ulti: i == 3, k });
        self.jbp.titulo = Some((m.n.to_string(), if i == 3 { format!("Ulti de {nom}") } else { nom }, m.col(), 0.0, i == 3));
        let e = self.jbp_escena(mio);
        match m.v { Verbo::Golpe | Verbo::Corte => self.jbp_son("Arm_Swing_edited", 0.8, 1.0, e.a), _ => self.jbp_son("UI_blip", 0.6, 1.4, e.a) }
        if i == 3 { self.jbp.cinta = self.jbp.cinta.max(0.01); self.jbp_son("GG_Launch2", 0.7, 0.7, e.a); }
    }
    fn jbp_fin_ataque(&mut self) {
        let Some(g) = self.jbp.g.take() else { return };
        if self.jbp.a.vida <= 0.0 || self.jbp.b.vida <= 0.0 {
            let gane = self.jbp.b.vida <= 0.0; self.jbp.fin = Some((gane, 0.0));
            let c = self.jbp.centro; self.jbp_son(if gane { "UI_blip" } else { "Click" }, 1.0, if gane { 1.2 } else { 0.6 }, c);
            if gane { let w = centro_de(&self.jbp.a, [self.jbp.eje[0], 0.0, self.jbp.eje[1]]);
                self.ef.prioridad = true;
                for k in 0..60 { let a = az(&mut self.ef, 0.0, TAU); let s = az(&mut self.ef, 2.0, 5.0); let v = [a.cos() * s, az(&mut self.ef, 4.0, 8.0), a.sin() * s];
                    let c = [[1.0, 0.85, 0.2], [0.3, 0.8, 1.0], [1.0, 0.4, 0.7], [0.5, 1.0, 0.5]][k % 4];
                    if let Some(q) = self.ef.particula(w, v, 2.2, 0.07, c4(c, 1.0), Te::Chispa, 0.0) { q.modo = 0; q.grav = 0.6; q.fr = 0.8; } } self.ef.prioridad = false; }
            return;
        }
        self.jbp.turno = !g.mio; self.jbp.t_turno = T_TURNO; self.jbp.espera = 0.0; self.jbp.bot_t = 1.3;
    }
    /// por la red
    pub(crate) fn jbp_hecho(&mut self, de: &str, k: &str, d: &Value) {
        let yo = self.en_red.red.id.clone();
        if d["para"].as_str() != Some(yo.as_str()) { return; }
        let nombre = self.en_red.red.remoto(de).map(|r| r.nombre.clone()).filter(|n| !n.is_empty()).unwrap_or_else(|| "Alguien".into());
        match k {
            "jbpp" => {
                if self.jbp.on || self.jbp.invit.is_some() || self.jbp.pedido.is_some() { self.jbp_enviar("jbpr", json!({"para": de, "por": "ocupado"})); return; }
                if self.jb_para_pelea().is_none() { self.jbp_enviar("jbpr", json!({"para": de, "por": "sin"})); self.avisar(format!("{nombre} quiso pelear con JBuddys, pero no tenés tu JBuddy vinculado")); return; }
                self.jbp.invit = Some((de.into(), nombre, d.clone(), 20.0)); let p = self.jug.pos; self.jbp_son("UI_blip", 0.9, 1.1, p);
            }
            "jbpa" => {
                if self.jbp.pedido.as_ref().map(|x| x.0.as_str()) != Some(de) || self.jbp.on { return; }
                self.jbp.pedido = None;
                let Some(mia) = self.jbp_mi_info() else { return };
                let (Some(a), Some(b)) = (luchador(&mia, &yo, "Vos"), luchador(d, de, &nombre)) else { return };
                let f = |v: &Value, i: usize| v.get(i).and_then(|x| x.as_f64()).unwrap_or(0.0) as f32;
                let c = [f(&d["c"], 0), f(&d["c"], 1), f(&d["c"], 2)]; let e = [f(&d["e"], 0), f(&d["e"], 1)];
                if !(c[0].is_finite() && c[2].is_finite()) || (e[0] == 0.0 && e[1] == 0.0) { return; }
                self.jbp_empezar(de.into(), a, b, c, e, d["pe"].as_bool().unwrap_or(true), false);
            }
            "jbpr" => {
                if self.jbp.pedido.as_ref().map(|x| x.0.as_str()) != Some(de) { return; }
                self.jbp.pedido = None;
                self.avisar(match d["por"].as_str() { Some("sin") => format!("{nombre} no tiene su JBuddy vinculado"), Some("ocupado") => format!("{nombre} está ocupado"), _ => format!("{nombre} no quiso pelear") });
            }
            "jbpm" => {
                if !self.jbp.on || self.jbp.rival != de || self.jbp.fin.is_some() { return; }
                let i = d["i"].as_u64().unwrap_or(0).min(3) as usize; let dd = d["d"].as_f64().unwrap_or(10.0).clamp(0.0, 90.0) as f32;
                self.jbp.cola = Some((i, dd, d["cr"].as_bool().unwrap_or(false)));
            }
            "jbpx" => { if self.jbp.on && self.jbp.rival == de && self.jbp.fin.is_none() { self.jbp.g = None; self.jbp.fin = Some((true, 0.0)); self.jbp.b.vida = 0.0; self.avisar(format!("{nombre} se rindió: ¡ganaste!")); } }
            _ => {}
        }
    }
    fn jbp_pedir(&mut self) {
        let Some((id, nombre)) = self.jbp.cerca.clone() else { return };
        let Some(mia) = self.jbp_mi_info() else { self.avisar("Necesitás tu JBuddy: vinculalo con su código en la barra de abajo (JBuddy)".into()); return };
        let mut d = mia; d["para"] = json!(id); self.jbp_enviar("jbpp", d);
        self.jbp.pedido = Some((id, nombre.clone(), 20.0)); self.jbp.menu = false; self.avisar(format!("Le pediste pelear a {nombre}"));
    }
    fn jbp_aceptar(&mut self) {
        let Some((de, nombre, d, _)) = self.jbp.invit.take() else { return };
        let Some(mia) = self.jbp_mi_info() else { self.avisar("Necesitás tu JBuddy vinculado".into()); return };
        let Some(r) = self.en_red.red.remoto(&de) else { self.avisar(format!("{nombre} ya no está")); return };
        let rp = [r.pos[0] as f32, r.pos[2] as f32]; let mp = [self.jug.pos[0], self.jug.pos[2]];
        let mut e = [mp[0] - rp[0], mp[1] - rp[1]]; let l = (e[0] * e[0] + e[1] * e[1]).sqrt();
        if l < 0.05 { e = [self.jug.yaw.sin(), self.jug.yaw.cos()]; } else { e = [e[0] / l, e[1] / l]; }
        let c = [(mp[0] + rp[0]) * 0.5, self.jug.pos[1] - 0.95, (mp[1] + rp[1]) * 0.5]; let pe_ = self.ef.azar() < 0.5;
        let mut msg = mia.clone(); msg["para"] = json!(de); msg["c"] = json!(c); msg["e"] = json!(e); msg["pe"] = json!(pe_);
        self.jbp_enviar("jbpa", msg);
        let yo = self.en_red.red.id.clone();
        let (Some(a), Some(b)) = (luchador(&mia, &yo, "Vos"), luchador(&d, &de, &nombre)) else { return };
        self.jbp_empezar(de, a, b, c, [-e[0], -e[1]], !pe_, false);
    }
    fn jbp_rechazar(&mut self) { if let Some((de, ..)) = self.jbp.invit.take() { self.jbp_enviar("jbpr", json!({"para": de, "por": "no"})); } }
    /// el jugador más cerca (para «Interactuar»)
    fn jbp_cerca(&mut self) {
        self.jbp.cerca = None;
        let jugando = self.jbs.on && self.en_jbs() && self.jbs_en_juego().is_some();
        if !self.en_red.en_sala() || self.en_pvp() || self.pvp.on || jugando || self.vehs.jugador.is_some() { self.jbp.menu = false; return; }
        let p = self.jug.pos;
        let c = self.en_red.red.remotos().iter().map(|r| (r.id.clone(), r.nombre.clone(), (r.pos[0] as f32 - p[0]).powi(2) + (r.pos[2] as f32 - p[2]).powi(2), (r.pos[1] as f32 - p[1]).abs()))
            .filter(|r| r.2 < CERCA * CERCA && r.3 < 2.0).min_by(|a, b| a.2.partial_cmp(&b.2).unwrap_or(std::cmp::Ordering::Equal));
        match c { Some((id, n, ..)) => self.jbp.cerca = Some((id, if n.is_empty() { "Jugador".into() } else { n })), None => self.jbp.menu = false }
    }

    // ———————————————————————— cada cuadro ————————————————————————
    pub(super) fn jbp_paso(&mut self, m: &mut Motor3d, dt: f32) {
        let dt = dt.clamp(0.0, 0.05);
        if let Some(x) = &mut self.jbp.pedido { x.2 -= dt; if x.2 <= 0.0 { let n = x.1.clone(); self.jbp.pedido = None; self.avisar(format!("{n} no contestó")); } }
        if let Some(x) = &mut self.jbp.invit { x.3 -= dt; if x.3 <= 0.0 { self.jbp_rechazar(); } }
        if !self.jbp.on { self.jbp_cerca(); return; }
        if !self.jbp.bot && !self.en_red.en_sala() { self.jbp_salir(); return; }
        if !self.jbp.props_ok { self.jbp.props_ok = true; self.jbp.props = vec![None; N_GEO];
            for i in 1..N_GEO { if let Some(d) = geo(i) { self.jbp.props[i] = unsafe { accesorio::armar_escena(m, &d, ID_PROP - 1000 * i as i64, "jbp") }; } }
            unsafe { vx::subir(m); } }
        // (los modelos de los dos: se piden hasta que estén)
        for k in 0..2 { let (a, al, falta) = { let l = if k == 0 { &self.jbp.a } else { &self.jbp.b }; (l.archivo.clone(), l.alto, l.modelo.is_none()) };
            if falta { if let Some(md) = self.jb_modelo_pelea(&a, al) { if k == 0 { self.jbp.a.modelo = Some(md); } else { self.jbp.b.modelo = Some(md); } } } }
        self.jbp_cuerpos(m);
        // (el otro se fue de la sala)
        if !self.jbp.bot && self.jbp.fin.is_none() {
            if self.en_red.red.remoto(&self.jbp.rival).is_none() { self.jbp.sin_rival += dt; } else { self.jbp.sin_rival = 0.0; }
            if self.jbp.sin_rival > 6.0 { self.jbp.g = None; self.jbp.fin = Some((true, 0.0)); self.jbp.b.vida = 0.0; let n = self.jbp.b.nombre.clone(); self.avisar(format!("{n} se fue: ¡ganaste!")); }
        }
        // (yo, quieto en mi lugar mirando al otro)
        let e3 = [self.jbp.eje[0], 0.0, self.jbp.eje[1]]; let yo = sb(self.jbp.centro, ml(e3, LEJOS_JUG));
        self.jug.pos[0] = yo[0]; self.jug.pos[2] = yo[2]; self.jug.vel = [0.0; 3]; self.jug.yaw = e3[0].atan2(e3[2]); self.jug.pitch = -0.12; self.camara = 1;
        self.jbp.t += dt; self.jbp.rendir = (self.jbp.rendir - dt).max(0.0);
        // (las partículas: durante la pelea el tope alcanza para el dominio y el golpe final juntos)
        if self.ef.part < 1.0 { self.jbp.part_antes.get_or_insert(self.ef.part); self.ef.part = 1.0; }
        // (el ataque que está pasando: con la pausa del impacto)
        let dtg = if self.jbp.pausa > 0.0 { self.jbp.pausa -= dt; dt * 0.06 } else { dt };
        vx::paso(dtg);
        if let Some(t0) = self.jbp.g.as_ref().map(|g| g.t) {
            let t1 = t0 + dtg; if let Some(g) = self.jbp.g.as_mut() { g.t = t1; }
            self.jbp_fx(t0, t1);
            let (hit, hecho, dur) = { let g = self.jbp.g.as_ref().unwrap(); (g.hit, g.hecho, g.dur) };
            if !hecho && t1 >= hit { self.jbp_impacto(); }
            if t1 >= dur { self.jbp_fin_ataque(); }
        } else if self.jbp.fin.is_none() && self.jbp.t > T_INTRO {
            if let Some((i, d, cr)) = self.jbp.cola.take() { self.jbp.turno = false; self.jbp_atacar(false, i, d, cr); }
            else if self.jbp.turno { self.jbp.t_turno -= dt; if self.jbp.t_turno <= 0.0 { let i = if self.jbp_puedo(1).is_ok() { 1 } else { 0 }; self.jbp_elegir(i); } }
            else if self.jbp.bot { self.jbp.bot_t -= dt; if self.jbp.bot_t <= 0.0 {
                let b = &self.jbp.b; let r = self.ef.azar() as f32;
                let i = if b.en >= 3 { 3 } else if b.cd == 0 && r < 0.45 { 2 } else if r < 0.72 { 0 } else { 1 };
                let (d, cr) = self.jbp_calc(false, i); self.jbp_atacar(false, i, d, cr); } }
            else { self.jbp.espera += dt; if self.jbp.espera > 45.0 { self.jbp.fin = Some((true, 0.0)); self.jbp.b.vida = 0.0; self.avisar("El otro no jugó: ¡ganaste!".into()); } }
        }
        if let Some(f) = &mut self.jbp.fin { f.1 += dt; if f.1 > 9.0 { self.jbp_salir(); return; } }
        // (la segunda ola: recién cuando terminan la pausa y los cuadros de impacto, así no los tapa el destello)
        if self.jbp.secuela && self.jbp.pausa <= 0.0 && self.jbp.marco <= 0.0 { self.jbp.secuela = false;
            if let Some(g) = self.jbp.g.clone() { let e = self.jbp_escena(g.mio); let fd = [e.pd[0], self.jbp.piso + 0.03, e.pd[2]];
                self.ef.prioridad = true; fx_secuela(&mut self.ef, e.d, fd, g.m.col(), g.m.col2(), g.k); self.ef.prioridad = false; self.jbp.flash = if g.ulti { 0.3 } else { 0.1 }; } }
        self.jbp_poses(dt);
        // (lo de la pantalla)
        let p = &mut self.jbp;
        for l in [&mut p.a, &mut p.b] { l.vida_ver += (l.vida - l.vida_ver) * (1.0 - (-2.5 * dt).exp()); if (l.vida_ver - l.vida).abs() < 0.05 { l.vida_ver = l.vida; } }
        p.flash = (p.flash - dt * 4.0).max(0.0); p.marco = (p.marco - dt).max(0.0); p.vacio = (p.vacio - dt).max(0.0); p.lineas = (p.lineas - dt * 2.0).max(0.0);
        let cine = p.t < T_INTRO * 0.8 || p.g.as_ref().map(|g| g.ulti && g.t < g.hit + 0.4).unwrap_or(false) || p.fin.is_some();
        p.cinta += ((if cine { 1.0 } else { 0.0 }) - p.cinta) * (1.0 - (-7.0 * dt).exp());
        if let Some(tt) = &mut p.titulo { tt.3 += dt; if tt.3 > if tt.4 { 1.9 } else { 1.6 } { p.titulo = None; } }
        if let Some((_, a)) = &mut p.tinte { let dom = p.g.as_ref().map(|g| g.m.v == Verbo::Dominio && g.t < g.hit + 0.5).unwrap_or(false); *a += ((if dom { 1.0 } else { 0.0 }) - *a) * (1.0 - (-3.0 * dt).exp()); if !dom && *a < 0.01 { p.tinte = None; } }
        p.nums.retain_mut(|n| { n.3 += dt; n.3 < 1.6 });
        self.jbp_camara_paso(dt);
    }
    /// el golpe: resta, cura, escudo, el número, la pausa y el sacudón
    fn jbp_impacto(&mut self) {
        let Some(g) = self.jbp.g.clone() else { return }; if let Some(x) = self.jbp.g.as_mut() { x.hecho = true; }
        let e = self.jbp_escena(g.mio);
        { let p = &mut self.jbp; let (at, de) = if g.mio { (&mut p.a, &mut p.b) } else { (&mut p.b, &mut p.a) };
            de.vida = (de.vida - g.d).max(0.0); if de.escudo { de.escudo = false; }
            if g.cura > 0.0 { at.vida = (at.vida + g.cura).min(VIDA); }
            if g.m.v == Verbo::Escudo { at.escudo = true; } }
        self.jbp.secuela = g.ulti || g.i == 2;
        let up = ad(e.d, [0.0, e.alto_d * 0.55, 0.0]);
        self.jbp.nums.push((up, format!("{:.0}", g.d), if g.cr { [1.0, 0.86, 0.2, 1.0] } else { [1.0, 1.0, 1.0, 1.0] }, 0.0, g.cr));
        if g.cura > 0.0 { self.jbp.nums.push((ad(e.a, [0.0, e.alto_a * 0.55, 0.0]), format!("+{:.0}", g.cura), [0.45, 1.0, 0.5, 1.0], -0.15, false)); }
        let (c1, c2) = (g.m.col(), g.m.col2());
        if g.ulti { self.jbp.marco = 0.2; self.jbp.marco_c = c1; self.jbp.pausa = 0.24; self.temblor = self.temblor.max(3.2); self.jbp_son("GrenadeExplode", 1.0, 0.85, e.d); }
        else if g.i == 2 { self.jbp.marco = 0.05; self.jbp.marco_c = c1; self.jbp.pausa = 0.14; self.temblor = self.temblor.max(1.6); self.jbp_son("CB_Impact1", 1.0, 0.9, e.d); }
        else { self.jbp.pausa = 0.09; self.temblor = self.temblor.max(0.8); let tn = 1.0 + 0.1 * self.ef.azar() as f32; self.jbp_son("CB_Impact", 0.9, tn, e.d); }
        let _ = c2;
    }
    /// las poses de los dos en este cuadro (desde cero cada vez, salvo lo caído)
    fn jbp_poses(&mut self, dt: f32) {
        let t = self.jbp.t; let g = self.jbp.g.clone(); let fin = self.jbp.fin;
        for k in 0..2 {
            let mio = k == 0; let fz = if mio { 0.0 } else { 1.7 };
            let (mut av, mut lado, mut alza, mut incl, mut apl, mut giro) = (0.0f32, 0.0f32, 0.06 * (t * 2.4 + fz).sin().abs(), 0.04 * (t * 2.4 + fz).sin(), 0.035 * (t * 4.8 + fz).sin(), 0.0f32);
            let dist = lg(sb(self.jbp.b.base, self.jbp.a.base));
            if let Some(g) = &g {
                let gt = g.t;
                if g.mio == mio {
                    // (el que ataca)
                    if g.ulti && gt < 1.85 { let f = suave(vent(gt, 0.1, 0.8)); alza += 0.35 * f; apl += 0.05 * (gt * 22.0).sin() * f; giro += 0.25 * (gt * 2.0).sin() * f; }
                    match g.m.v {
                        Verbo::Golpe | Verbo::Corte => {
                            let barr = g.ulti; let reach = (dist - if g.m.v == Verbo::Corte { 0.55 } else { 0.95 }).max(0.5);
                            let (w0, w1) = if barr { (g.hit - 1.6, g.hit - 1.3) } else { (g.hit - 0.55, g.hit - 0.22) };
                            let f1 = sale(vent(gt, w0, w1)); let f2 = entra(vent(gt, w1, w1 + if barr { 0.12 } else { 0.2 })); let f3 = sale(vent(gt, g.hit + 0.2, g.hit + 0.6));
                            av = (-0.3 * f1 * (1.0 - f2) + reach * f2) * (1.0 - f3); apl += -0.15 * f1 * (1.0 - f2) + 0.18 * f2 * (1.0 - f3) * (1.0 - vent(gt, g.hit, g.hit + 0.1));
                            incl += (-0.2 * f1 * (1.0 - f2) + 0.35 * f2) * (1.0 - f3);
                            if g.m.v == Verbo::Corte { lado = 0.45 * f2 * (1.0 - f3); }
                            if barr && gt > w1 && gt < g.hit + 0.1 { av += 0.12 * (gt * 40.0).sin(); lado += 0.1 * (gt * 33.0).cos(); }
                        }
                        Verbo::Escudo | Verbo::Curar => { let f = vent(gt, g.vs, g.vs + 0.45); alza += 0.3 * (f * PI).sin(); if g.m.v == Verbo::Curar { giro += TAU * sale(vent(gt, g.vs, g.vs + 0.6)); } }
                        Verbo::Dominio | Verbo::Lluvia | Verbo::Vortice | Verbo::Portal => { let f = suave(vent(gt, g.vs, g.vs + 0.3)) * (1.0 - suave(vent(gt, g.hit, g.hit + 0.5))); alza += 0.25 * f; apl += 0.06 * f; }
                        Verbo::Grito => { let f = suave(vent(gt, g.hit - 0.6, g.hit - 0.45)) * (1.0 - suave(vent(gt, g.hit + 0.1, g.hit + 0.4))); incl += 0.3 * f; apl += 0.12 * f + 0.04 * (gt * 50.0).sin() * f; }
                        _ => {
                            let ln = g.hit - match g.m.v { Verbo::Proyectil => if g.ulti { 0.9 } else if g.i == 2 { 0.55 } else { 0.42 }, Verbo::Rayo => if g.ulti { 0.9 } else { 0.35 }, Verbo::Onda => if g.ulti { 0.9 } else { 0.5 }, _ => 0.3 };
                            let f1 = sale(vent(gt, ln - 0.3, ln)); let th = gt - ln;
                            if th < 0.0 { apl -= 0.18 * f1; av -= 0.15 * f1; } else { let r = (-6.0 * th).exp(); av -= 0.25 * r * (1.0 - (-40.0 * th).exp()); apl += 0.12 * r; alza += 0.15 * (th * 9.0).min(PI).sin().max(0.0) * r; }
                        }
                    }
                } else {
                    // (el que recibe)
                    if g.m.v == Verbo::Vortice && gt > g.vs && gt < g.hit { let f = suave(vent(gt, g.vs, g.vs + 0.5)); alza += 0.8 * f * g.k.sqrt(); giro += (gt - g.vs) * 7.0 * f; }
                    let th = gt - g.hit;
                    if th >= 0.0 { let r = (-5.0 * th).exp() * (1.0 - (-30.0 * th).exp()); let kk = g.k.sqrt();
                        av -= 0.7 * r * kk; incl -= 0.45 * r; apl -= 0.25 * r * (th * 25.0).cos(); lado += 0.06 * (th * 60.0).sin() * (-8.0 * th).exp(); }
                }
            }
            let l = if mio { &mut self.jbp.a } else { &mut self.jbp.b };
            let caido = l.vida <= 0.0 && g.as_ref().map(|g| g.hecho && g.t > g.hit + 0.25).unwrap_or(true);
            if caido { l.ko = (l.ko + dt * 2.0).min(1.0); }
            if l.ko > 0.0 { let f = sale(l.ko); incl = incl * (1.0 - f) - PI * 0.5 * f; alza *= 1.0 - f; apl *= 1.0 - f; }
            if let Some((gane, tf)) = fin { if gane == mio && l.vida > 0.0 { alza = 0.35 * (tf * 5.0).sin().abs(); giro = (tf * 1.5).sin() * 0.6; apl = 0.08 * (tf * 10.0).cos(); } }
            l.pz = pose_jb(g.as_ref(), mio, t, l.ko, fin, l.vida > 0.0);
            l.av = av; l.lado = lado; l.alza = alza; l.incl = incl; l.apl = apl; l.giro = giro;
        }
    }
    // ———————————————————————— los cuerpos con esqueleto ————————————————————————
    fn jbp_quitar_cuerpos(&mut self) {
        for k in 0..2 { if let Some(id) = self.jbp.npc[k].take() { self.npcs.quitar(id, &mut self.fis); } }
    }
    /// ¿este NPC es uno de los cuerpos de la pelea? (no se manda por la red)
    pub(crate) fn jbp_es_cuerpo(&self, id: u32) -> bool { self.jbp.on && self.jbp.npc.contains(&Some(id)) }
    /// los humanoides pelean con su cuerpo con esqueleto (el paquete importado de su GLB): un NPC sin física ni IA que
    /// se pone donde va el modelo; si no hay paquete (o no es humanoide) queda el modelo rígido
    fn jbp_cuerpos(&mut self, m: &mut Motor3d) {
        for k in 0..2 {
            let (archivo, jb, base) = { let l = if k == 0 { &self.jbp.a } else { &self.jbp.b }; (l.archivo.clone(), l.jb.clone(), l.base) };
            if let Some(id) = self.jbp.npc[k] {
                match self.npcs.get_mut(id) {
                    // (sin física nunca toca el piso: se lo marca en el suelo para que la animación no sea la de caer)
                    Some(n) => { n.cap.pos = [base[0] as f64, base[1] as f64 + 0.96, base[2] as f64]; n.cap.vel = [0.0; 3]; n.cap.suelo = true; }
                    None => { self.jbp.npc[k] = None; self.jbp.sin_pk[k] = true; }
                }
                continue;
            }
            if self.jbp.sin_pk[k] || self.jbp.t < self.jbp.pk_t[k] { continue; } self.jbp.pk_t[k] = self.jbp.t + 0.5;
            if !CATALOGO.iter().any(|c| c.0 == jb && c.2 == super::jbuddy::TipoJb::Humanoide) { self.jbp.sin_pk[k] = true; continue; }
            self.jbp.humano[k] = true;
            let Some((pk, alto)) = self.jb_pk_pelea(&archivo) else { if self.jb_pk_fallo(&archivo) { self.jbp.sin_pk[k] = true; } continue };
            let Some(paq) = self.paq.as_mut() else { continue };
            let Ok((mut c, e)) = self.npc_skins.pedir(paq, "Hero", &mut self.pj_cargados) else { self.jbp.sin_pk[k] = true; continue };
            if let Some(e) = e { if unsafe { m.cargar(&e) }.is_err() { self.jbp.sin_pk[k] = true; continue; } }
            c.pj.skin = Self::pji_skin(&pk);
            let act = npc::Actitud { modo: npc::Modo::Quieto, hostil: false, vida: 1e6, ..Default::default() };
            match self.npcs.crear(c, base, 0.0, Some(act), &mut self.fis) {
                Some(id) => {
                    if let Some(b) = self.npcs.get(id).and_then(|n| n.cuerpo).and_then(|c| self.fis.cuerpo_mut(c)) { b.sin_fisica = true; b.no_rayo = true; }
                    self.jbp.npc[k] = Some(id); self.jbp.pk_alto[k] = alto;
                }
                None => self.jbp.sin_pk[k] = true,
            }
        }
    }
    /// (después de animar a los NPC) el cuerpo de cada uno: donde va el modelo, con su inclinación y aplastado, y los
    /// brazos, las piernas y el torso de la pose de este cuadro
    pub(super) fn jbp_posar(pl: &Pelea, npcs: &mut npc::Npcs) {
        if !pl.on { return; }
        let e3 = [pl.eje[0], 0.0, pl.eje[1]];
        for k in 0..2 {
            let Some(id) = pl.npc[k] else { continue };
            let (l, d) = if k == 0 { (&pl.a, e3) } else { (&pl.b, ml(e3, -1.0)) };
            let (pz, al) = (l.pz, alto_de(l));
            let q = q_mul(q_eje(ARR, d[0].atan2(d[2]) + l.giro), q_eje([1.0, 0.0, 0.0], l.incl));
            let (sy, sx) = ((1.0 + l.apl).max(0.4), (1.0 - l.apl * 0.5).max(0.5));
            let pie = [l.base[0] + d[0] * l.av - d[2] * l.lado, l.base[1] + l.alza, l.base[2] + d[2] * l.av + d[0] * l.lado];
            let s = al / pl.pk_alto[k].max(0.3);
            let Some(n) = npcs.get_mut(id) else { continue };
            if !n.animado() { continue; }
            let baja = posar_jb(&mut n.pj, &pz);
            let pie = ad(pie, q_rot(q, [0.0, -baja * s * sy, 0.0]));
            n.poner_base(mapa::trs(pie, q, [sx * s, sy * s, sx * s]));
        }
    }
    // ———————————————————————— la cámara ————————————————————————
    fn jbp_camara_paso(&mut self, dt: f32) {
        let p = &self.jbp; let e3 = [p.eje[0], 0.0, p.eje[1]]; let ls = [-e3[2], 0.0, e3[0]]; let c = p.centro;
        let yo = sb(c, ml(e3, LEJOS_JUG));
        let _ = yo; let (mut cp, mut mp, mut toma) = (ad(ad(sb(c, ml(e3, 2.2)), ml(ls, 4.6)), [0.0, 1.7, 0.0]), ad(ad(c, [0.0, 0.6, 0.0]), ml(e3, 0.3)), 0u8);
        if p.t < T_INTRO && p.fin.is_none() {
            let f = sale(p.t / T_INTRO); let ang = (1.0 - f) * 1.5; let r = sb(cp, c); let (s, co) = ang.sin_cos();
            cp = ad(c, [r[0] * co - r[2] * s, r[1] + (1.0 - f) * 1.2, r[0] * s + r[2] * co]); mp = ad(c, [0.0, 0.7, 0.0]); toma = 9;
        }
        if let Some(g) = &p.g {
            let e = self.jbp_escena(g.mio); let mid = mz(e.a, e.d, 0.5);
            if g.ulti {
                if g.t < 1.55 { let th = -0.9 + 1.5 * suave(g.t / 1.55); let off = ad(ml(e.dir, th.cos()), ml(ls, th.sin())); let dd = 1.5 + e.alto_a * 0.7;
                    // (mira un poco más abajo del centro: el cuerpo entero queda arriba del cartel de la ulti)
                    cp = ad(ad(e.a, ml(off, dd)), [0.0, 0.12 * e.alto_a, 0.0]); mp = ad(e.a, [0.0, -0.32 * e.alto_a, 0.0]); toma = 1; }
                else if g.t < g.hit {
                    if g.m.v == Verbo::Dominio { let f = vent(g.t, 1.85, g.hit); cp = ad(ad(sb(c, ml(e3, 1.2)), ml(ls, 5.4 - 1.2 * f)), [0.0, 2.9 - 0.6 * f, 0.0]); mp = ad(c, [0.0, 0.8, 0.0]); }
                    else { let f = vent(g.t, 1.85, g.hit); mp = ad(mz(e.a, e.d, 0.6), [0.0, 0.5, 0.0]); cp = ad(ad(sb(mid, ml(e.dir, 0.8)), ml(ls, 4.4)), [0.0, 1.8, 0.0]); cp = mz(cp, mp, 0.2 * f); }
                    toma = 2; }
                else if g.t < g.hit + 0.6 { cp = ad(ad(sb(e.d, ml(e.dir, 2.0)), ml(ls, 3.0)), [0.0, 1.3, 0.0]); mp = ad(e.d, [0.0, 0.1, 0.0]); toma = 3; }
            } else if g.i == 2 && g.t > g.hit - 0.5 && g.t < g.hit + 0.45 { cp = ad(ad(mid, ml(ls, 4.6)), [0.0, 1.3, 0.0]); mp = ad(mid, [0.0, 0.4, 0.0]); toma = 4; }
            else { mp = mz(mp, e.d, 0.25); }
        }
        if let Some((gane, tf)) = p.fin { let l = if gane { &p.a } else { &p.b }; let d = if gane { e3 } else { ml(e3, -1.0) }; let w = centro_de(l, d);
            let a = tf * 0.45 + 0.6; let r = 2.6 + alto_de(l); cp = [w[0] + (d[0] * a.cos() + ls[0] * a.sin()) * r, w[1] + 1.0, w[2] + (d[2] * a.cos() + ls[2] * a.sin()) * r]; mp = w; toma = 5; }
        if let Some((k, dd, al, gr)) = p.cam_fija {
            let (l, d) = if k == 0 { (&p.a, e3) } else { (&p.b, ml(e3, -1.0)) }; let lz = [-d[2], 0.0, d[0]]; let g = gr.to_radians();
            let o = ad(ml(d, g.cos()), ml(lz, g.sin())); let h = alto_de(l);
            cp = ad(ad(l.base, ml(o, dd)), [0.0, al, 0.0]); mp = ad(ad(l.base, [0.0, h * 0.5, 0.0]), ml(d, 0.4)); toma = 1;
        }
        let corte = !p.cam_ok || (toma != p.toma && matches!(toma, 1 | 2 | 3));
        let p = &mut self.jbp;
        if corte { p.cam = cp; p.mira = mp; } else { let k = 1.0 - (-5.0 * dt).exp(); p.cam = mz(p.cam, cp, k); p.mira = mz(p.mira, mp, k); }
        p.cam_ok = true; p.toma = toma;
    }
    /// la cámara de la pelea (reemplaza la del juego)
    pub(super) fn jbp_camara(&self, cam: V3, mira: V3) -> (V3, V3) {
        if !self.jbp.on || !self.jbp.cam_ok { return (cam, mira); }
        (self.jbp.cam, nm(sb(self.jbp.mira, self.jbp.cam)))
    }

    // ———————————————————————— los efectos de cada ataque ————————————————————————
    fn jbp_fx(&mut self, t0: f32, t1: f32) {
        let Some(g) = self.jbp.g.clone() else { return };
        let e = self.jbp_escena(g.mio); let pasa = |x: f32| t0 < x && t1 >= x;
        let (c1, c2, k) = (g.m.col(), g.m.col2(), g.k); let piso = self.jbp.piso + 0.03;
        let fa = [e.pa[0], piso, e.pa[2]]; let fd = [e.pd[0], piso, e.pd[2]]; let ce = [self.jbp.centro[0], piso, self.jbp.centro[2]];
        let mut temblor = 0.0f32; let mut son: Vec<(&str, f32, f32, V3)> = vec![];
        let ef = &mut self.ef; ef.prioridad = true;
        // (la intro de la ulti: aura, aro, pilar, grietas, energía que se junta, el cuadro negro y el destello)
        if g.ulti {
            if t1 < 1.55 { fx_aura(ef, fa, c1, e.alto_a, 1.6); }
            if pasa(0.2) { fx_anillo_piso(ef, fa, c1, 3.5, 0.9); fx_pilar(ef, fa, c1, 4.0, 0.9, 0.7); son.push(("GG_Launch2", 0.8, 0.6, e.a)); }
            if pasa(0.5) { fx_grietas(ef, fa, c1, 7, 2.2, 1.0); }
            if t1 > 0.6 && t1 < 1.45 { fx_junta(ef, e.a, c2, 1.6, 3); }
            if pasa(1.55) { self.jbp.vacio = 0.32; son.push(("TG_Fire1", 0.9, 0.7, e.a)); }
            if pasa(1.87) { self.jbp.flash = 1.0; }
        } else if pasa(g.vs) { fx_junta(ef, e.a, c1, 0.8, (8.0 * k) as usize); }
        let sp = |j: u32| { let a = hsh(j) * TAU; let r = hsh(j + 50).sqrt(); (a.cos() * r, a.sin() * r) };
        match g.m.v {
            Verbo::Golpe => {
                let dash0 = if g.ulti { g.hit - 1.3 } else { g.hit - 0.22 };
                if t1 > dash0 && t1 < dash0 + 0.2 { for _ in 0..3 { let o = ad(ml(e.lat, az(ef, -0.4, 0.4)), [0.0, az(ef, -0.3, 0.4) * e.alto_a, 0.0]);
                    if let Some(q) = ef.particula(ad(e.a, o), ml(e.dir, -14.0), 0.12, 0.03, [1.0, 1.0, 1.0, 0.8], Te::Chispa, 0.0) { q.grav = 0.0; } } }
                if g.ulti { for j in 0..7 { let tj = g.hit - 1.1 + j as f32 * 0.15; if pasa(tj) { let o = ad(ml(e.lat, az(ef, -0.4, 0.4)), [0.0, az(ef, -0.3, 0.4), 0.0]); let p = ad(e.d, o);
                    fx_estallido(ef, p, c1, c2, 1.0); fx_arco(ef, p, e.lat, ARR, 0.45, -1.2 + j as f32, 0.2 + j as f32, BL, c2, 0.09); temblor += 0.6; son.push(("CB_Impact", 0.7, 1.2, p)); } } }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, k); fx_arco(ef, e.d, e.lat, ARR, 0.55 * k.sqrt(), -1.1, 1.1, BL, c2, 0.12 * k.sqrt()); fx_polvo(ef, fd, 10, k); fx_anillo_piso(ef, fd, c2, 1.6 * k, 0.5);
                    if g.i >= 2 { fx_escombros(ef, ad(fd, [0.0, 0.2, 0.0]), piso, (6.0 * k) as usize, k); }
                    if g.ulti { for j in 0..3 { fx_aro(ef, e.d, [0.0; 3], if j == 1 { BL } else { c1 }, 0.4, 9.0 + 4.0 * j as f32, 0.5 + 0.15 * j as f32); } fx_grietas(ef, fd, c1, 8, 2.5, 1.2); } }
            }
            Verbo::Proyectil => {
                let viaje = if g.ulti { 0.9 } else if g.i == 2 { 0.55 } else { 0.42 }; let sale_t = g.hit - viaje; let boca = ad(e.a, ml(e.dir, 0.45));
                if t1 > g.vs && t1 < sale_t { fx_junta(ef, boca, c1, 0.6 * k.sqrt(), 2); }
                if pasa(sale_t) { fx_estallido(ef, boca, c1, c2, 0.5 * k.sqrt()); son.push(("GG_Launch2", 0.7, 1.1, boca)); }
                if t1 >= sale_t && t1 < g.hit { let f = vent(t1, sale_t, g.hit); let pp = self_proy(&e, f, g.m.p);
                    if let Some(q) = ef.particula(pp, [0.0; 3], 0.16, 0.22 * k.sqrt(), c4(c1, 0.8), Te::Chispa, -0.5) { q.modo = 0; }
                    for _ in 0..2 { let v = ml(esf_az(ef), 1.2); if let Some(q) = ef.particula(pp, v, 0.35, 0.05, c4(c2, 1.0), Te::Chispa, 0.0) { q.modo = 0; q.grav = 0.2; } } }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, k * 1.1); fx_anillo_piso(ef, fd, c2, 1.4 * k, 0.5); fx_polvo(ef, fd, 6, k);
                    if g.ulti { fx_pilar(ef, fd, c1, 5.0, 1.4, 0.8); fx_grietas(ef, fd, c1, 8, 2.4, 1.2); fx_escombros(ef, ad(fd, [0.0, 0.3, 0.0]), piso, 16, 2.0); } }
            }
            Verbo::Rayo => {
                let ini = g.hit - if g.ulti { 0.9 } else { 0.35 }; let fin = g.hit + if g.ulti { 0.35 } else { 0.2 }; let boca = ad(e.a, ml(e.dir, 0.45));
                if t1 > g.vs && t1 < ini { fx_junta(ef, boca, c1, 0.7 * k.sqrt(), 3); if let Some(q) = ef.particula(boca, [0.0; 3], 0.06, 0.25 * k.sqrt() * vent(t1, g.vs, ini), c4(c1, 0.9), Te::Chispa, 0.0) { q.modo = 0; } }
                if pasa(ini) { son.push(("PG_fire", 0.9, if g.ulti { 0.6 } else { 1.0 }, boca)); temblor += 0.3 * k; }
                if t1 >= ini && t1 < fin { fx_rayo(ef, boca, e.d, c1, 0.28 * k); if g.ulti { temblor = temblor.max(0.9); if ef.azar() < 0.3 { let f = az(ef, 0.1, 0.9); let p = mz(fa, fd, f); fx_anillo_piso(ef, p, c1, 1.2, 0.4); } } }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, k); if g.ulti { fx_pilar(ef, fd, c1, 6.0, 1.8, 0.9); fx_grietas(ef, fd, c1, 9, 2.6, 1.2); } }
            }
            Verbo::Corte => {
                if g.ulti { for (j, (a0, a1)) in [(2.6f32, -0.5f32), (0.5, 3.6), (-2.2, 1.0)].into_iter().enumerate() { let tj = g.hit - 0.9 + j as f32 * 0.3;
                    if pasa(tj) { fx_arco(ef, e.d, e.lat, ARR, 1.0, a0, a1, c1, c2, 0.22); fx_estallido(ef, e.d, c1, c2, 1.0); temblor += 0.7; son.push(("CB_Swing", 0.9, 1.2, e.d)); } } }
                if pasa(g.hit - 0.04) { if g.ulti { fx_arco(ef, ad(e.d, [0.0, 0.1, 0.0]), e.lat, e.dir, 2.4, -1.6, 1.6, c1, c2, 0.4);
                        for j in 0..18 { let f = j as f32 / 17.0 - 0.5; let p = ad(fd, ml(e.lat, f * 7.0)); if let Some(q) = ef.particula(p, [0.0; 3], 1.2, 0.2, c4(mz(BL, c1, 0.5), 1.0), Te::Chispa, 0.0) { q.modo = 2; q.t = -f.abs() * 0.2; } } }
                    else { fx_arco(ef, e.d, e.lat, ARR, 0.7 * k.sqrt(), 2.4, -0.6, c1, c2, 0.16 * k.sqrt()); } son.push(("CB_Swing", 1.0, 0.9, e.d)); }
                if pasa(g.hit) { fx_estallido(ef, e.d, c2, c1, k * 0.9); if g.i >= 2 { fx_anillo_piso(ef, fd, c1, 1.8 * k, 0.5); } }
            }
            Verbo::Lluvia => {
                let n = if g.ulti { 14 } else if g.i == 2 { 6 } else { 4 }; let ini = g.vs + 0.15; let paso = (g.hit - ini) / n as f32; let rad = 0.8 * k.sqrt();
                for j in 0..n { let tl = ini + paso * (j + 1) as f32; let (ox, oz) = sp(j as u32); let pos = ad(fd, ad(ml(e.lat, ox * rad), ml(e.dir, oz * rad * 0.6)));
                    if g.m.p == Prop::Nada && pasa(tl - 0.45) { fx_cometa(ef, ad(pos, [0.6, 6.5, 0.0]), ad(pos, [0.0, 0.2, 0.0]), 0.45, c1, 0.25 * k.sqrt()); }
                    if pasa(tl) { fx_estallido(ef, ad(pos, [0.0, 0.3, 0.0]), c1, c2, 0.8 * k.sqrt()); fx_polvo(ef, pos, 5, 1.0); fx_anillo_piso(ef, pos, c2, 1.0, 0.4); temblor += 0.25;
                        if g.m.p == Prop::Tnt { ef.explosion(ad(pos, [0.0, 0.3, 0.0]), 0.6, None); son.push(("GrenadeExplode", 0.6, 1.2, pos)); } else { son.push(("CB_Impact", 0.5, 1.3, pos)); } } }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, k); }
            }
            Verbo::Onda => {
                let ini = g.hit - if g.ulti { 0.9 } else { 0.5 };
                if pasa(ini) { fx_anillo_piso(ef, fa, c1, 1.5 * k.sqrt(), 0.5); son.push(("Melee1", 0.8, 0.8, e.a)); }
                let nj = if g.ulti { 12 } else { 6 };
                for j in 0..nj { let f = (j + 1) as f32 / nj as f32; if pasa(ini + (g.hit - ini) * f) { let p = mz(ad(fa, ml(e.dir, 0.4)), fd, f);
                    if g.ulti { fx_pilar(ef, p, c1, 1.0 + j as f32 * 0.12, 0.35, 0.6); fx_grietas(ef, p, c2, 2, 0.6, 0.8); } else { fx_anillo_piso(ef, p, c1, 0.9, 0.35); }
                    fx_polvo(ef, p, 3, 0.8); } }
                if pasa(g.hit) { fx_pilar(ef, fd, c1, 2.5 * k, 0.7 * k.sqrt(), 0.6); fx_estallido(ef, e.d, c1, c2, k); fx_grietas(ef, fd, c1, 5, 1.2 * k, 1.0); }
            }
            Verbo::Escudo => {
                if pasa(g.vs + 0.05) { fx_aro(ef, e.a, [0.0; 3], c1, 0.5, 2.0, 0.4); fx_brillitos(ef, e.a, c1, 0.6, 14); son.push(("UI_blip", 0.8, 1.6, e.a)); }
                if t1 > g.vs && t1 < g.hit && ef.azar() < 0.3 { fx_brillitos(ef, e.a, c2, 0.7, 1); }
                if pasa(g.hit - 0.3) { fx_aro(ef, ad(e.a, ml(e.dir, 0.6)), ml(e.dir, 7.0), c1, 0.3 * k, 4.0, 0.45); }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, 0.7 * k); }
            }
            Verbo::Invocar => {
                let sale_ = g.vs + 0.1; let ataca = g.hit - if g.ulti { 0.6 } else { 0.38 }; let pinv = self_pinv(&e, piso);
                if pasa(sale_) { fx_anillo_piso(ef, pinv, c1, 1.8 * k.sqrt(), 0.8); fx_pilar(ef, pinv, c1, 2.5 * k.sqrt(), 0.6 * k.sqrt(), 0.5); fx_grietas(ef, pinv, c1, 6, 1.2 * k.sqrt(), 1.0); son.push(("GG_Launch2", 0.8, 0.8, pinv)); }
                if t1 > sale_ && t1 < sale_ + 0.5 { fx_brillitos(ef, ad(pinv, [0.0, 0.6, 0.0]), c2, 0.6, 2); }
                if pasa(ataca) { fx_polvo(ef, pinv, 8, 1.0); }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, k * 1.1); fx_polvo(ef, fd, 14, k); fx_anillo_piso(ef, fd, c2, 2.2 * k, 0.6);
                    if g.ulti { for j in 0..3 { fx_aro(ef, e.d, [0.0; 3], if j == 1 { BL } else { c1 }, 0.4, 10.0 + 4.0 * j as f32, 0.55 + 0.15 * j as f32); } fx_escombros(ef, ad(fd, [0.0, 0.3, 0.0]), piso, 16, 2.0); } }
            }
            Verbo::Vortice => {
                if pasa(g.vs) { fx_anillo_piso(ef, fd, c1, 2.0 * k.sqrt(), 1.0); son.push(("TG_Fire1", 0.6, 1.3, e.d));
                    let (q, r) = ([0.0, 0.0, 0.0, 1.0], k.sqrt()); let d = (g.hit - g.vs).max(0.3);
                    vx::pon(Fo::Tornado, c1, fd, q, [0.3 * r, 0.5 * r, 0.3 * r], [1.1 * r, 2.4 * r, 1.1 * r], d, 9.0, 0, 0);
                    vx::pon(Fo::Tornado, c2, fd, q_eje(ARR, PI), [0.2 * r, 0.4 * r, 0.2 * r], [0.8 * r, 2.0 * r, 0.8 * r], d, 12.0, 0, 1); }
                if t1 > g.vs && t1 < g.hit { fx_espiral(ef, fd, c1, c2, 1.0 * k.sqrt(), 2.2 * k.sqrt(), t1, (4.0 * k) as usize); if g.ulti && ef.azar() < 0.4 { fx_escombros(ef, ad(fd, [0.0, 0.2, 0.0]), piso, 1, 1.0); } }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, k); fx_anillo_piso(ef, fd, c2, 2.5 * k.sqrt(), 0.5); }
            }
            Verbo::Explosion => {
                if t1 > g.vs && t1 < g.hit { let f = vent(t1, g.vs, g.hit); if let Some(q) = ef.particula(e.d, [0.0; 3], 0.05, (0.15 + 0.5 * f) * k.sqrt(), c4(c1, 0.35 + 0.4 * f), Te::Chispa, 0.0) { q.modo = 0; }
                    let pulso = ((t1 * 4.0).floor() - (t0 * 4.0).floor()) >= 1.0; if pulso { fx_anillo_piso(ef, fd, c1, 1.2 * k.sqrt(), 0.3); } }
                if pasa(g.hit) { { let q = vx::q_arriba(esf_az(ef)); vx::pon(Fo::Esfera, c1, e.d, q, [0.3; 3], [0.9 * k; 3], 0.32, 0.0, 0, 0); vx::pon(Fo::Esfera, BL, e.d, q, [0.2; 3], [0.9 * k * 0.55; 3], 0.22, 0.0, 0, 0); vx::pon(Fo::Puas, c2, e.d, q, [0.4; 3], [0.9 * k * 1.3; 3], 0.2, 0.0, 0, 0); } fx_estallido(ef, e.d, c1, c2, k); fx_anillo_piso(ef, fd, c2, 3.0 * k.sqrt(), 0.7); fx_escombros(ef, e.d, piso, (10.0 * k) as usize, k); temblor += k; son.push(("GrenadeExplode", 0.9, 1.0, e.d)); }
            }
            Verbo::Curar => {
                if t1 > g.vs && t1 < g.hit + 0.3 { fx_brillitos(ef, e.a, c1, 0.7, 2); }
                if pasa(g.vs) { fx_anillo_piso(ef, fa, c1, 1.6, 0.9); fx_pilar(ef, fa, c1, 2.2, 0.5, 0.8); son.push(("UI_blip", 0.8, 1.8, e.a)); }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, 0.5); }
            }
            Verbo::Grito => {
                let ini = g.hit - if g.ulti { 1.2 } else { 0.5 }; let boca = ad(ad(e.a, ml(e.dir, 0.3)), [0.0, e.alto_a * 0.2, 0.0]);
                if t1 >= ini && t1 < g.hit + 0.1 { if (t1 / 0.07).floor() > (t0 / 0.07).floor() { fx_aro(ef, boca, ml(e.dir, 7.0), c1, 0.25 * k, 5.0, 0.45); } temblor = temblor.max(0.35 * k); self.jbp.lineas = 0.6; }
                if pasa(ini) { son.push(("TG_Fire1", 0.8, 1.4, boca)); }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, 0.8 * k); if g.ulti { fx_grietas(ef, fd, c1, 8, 2.4, 1.2); for j in 0..3 { fx_aro(ef, e.d, [0.0; 3], c1, 0.4, 10.0 + 4.0 * j as f32, 0.5 + 0.15 * j as f32); } } }
            }
            Verbo::Portal => {
                let p1 = ad(e.a, ml(e.dir, 0.75)); let p2 = ad(sb(e.d, ml(e.dir, 0.95)), ml(e.lat, 0.5));
                if t1 > g.vs && t1 < g.hit + 0.2 { for p in [p1, p2] { if let Some(q) = ef.particula(p, [0.0; 3], 0.07, 0.5 * k.sqrt(), c4(c1, 0.9), Te::Chispa, 0.0) { q.modo = 0; q.tile = 3.0; } } fx_espiral(ef, sb(p2, [0.0, 0.5, 0.0]), c1, c2, 0.4, 1.0, t1, 2); }
                if pasa(g.hit) { fx_estallido(ef, e.d, c1, c2, k); }
            }
            Verbo::Dominio => {
                if pasa(g.vs) { self.jbp.tinte = Some((c2, 0.0)); son.push(("GG_Launch2", 1.0, 0.5, ce)); }
                if t1 > g.vs && t1 < g.hit + 0.3 && (t1 / 0.45).floor() > (t0 / 0.45).floor() { fx_anillo_piso(ef, ce, c1, 7.5, 0.8);
                    for j in 0..8 { let a = TAU * j as f32 / 8.0 + t1 * 0.3; let p = [ce[0] + a.cos() * 5.5, piso, ce[2] + a.sin() * 5.5]; fx_pilar(ef, p, c1, 6.0, 0.7, 0.6); }
                    // (la cúpula: una pared de humo oscuro alrededor, para que la energía resalte aunque el mapa sea claro)
                    let f = vent(t1, g.vs, g.vs + 0.6); for j in 0..26 { let a = TAU * j as f32 / 26.0 + az(ef, -0.1, 0.1); let r = az(ef, 6.3, 7.2); let h = az(ef, 0.3, 5.5) * f.max(0.3);
                        let p = [ce[0] + a.cos() * r, piso + h, ce[2] + a.sin() * r]; let v = [-a.cos() * 0.3, az(ef, -0.1, 0.3), -a.sin() * 0.3];
                        if let Some(q) = ef.particula(p, v, 0.95, 1.7, c4(mz(ml(c2, 0.4), [0.05, 0.0, 0.1], 0.35), 0.72), Te::Humo, 0.35) { q.fr = 0.5; q.suelo = Some(piso); } } }
                if t1 > g.vs && t1 < g.hit { for _ in 0..4 { let a = az(ef, 0.0, TAU); let r = az(ef, 0.5, 6.0); let p = [ce[0] + a.cos() * r, piso + az(ef, 0.0, 2.5), ce[2] + a.sin() * r]; let v = [0.0, az(ef, 0.3, 1.0), 0.0];
                    if let Some(q) = ef.particula(p, v, 1.2, 0.06, c4(mz(c1, BL, 0.3), 1.0), Te::Chispa, 0.0) { q.modo = 0; q.grav = 0.0; } }
                    let f = vent(t1, g.vs, g.hit - 0.45); if t1 < g.hit - 0.45 { if let Some(q) = ef.particula(ad(e.d, [0.0, 3.5, 0.0]), [0.0; 3], 0.05, 0.2 + 0.9 * f, c4(c1, 0.9), Te::Chispa, 0.0) { q.modo = 0; } } }
                if pasa(g.hit - 0.45) { fx_cometa(ef, ad(e.d, [0.0, 3.5, 0.0]), e.d, 0.45, c1, 0.9); }
                if pasa(g.hit) { { let q = vx::q_arriba(esf_az(ef)); vx::pon(Fo::Esfera, c1, e.d, q, [0.3; 3], [2.2; 3], 0.32, 0.0, 0, 0); vx::pon(Fo::Esfera, BL, e.d, q, [0.2; 3], [2.2 * 0.55; 3], 0.22, 0.0, 0, 0); vx::pon(Fo::Puas, c2, e.d, q, [0.4; 3], [2.2 * 1.3; 3], 0.2, 0.0, 0, 0); } fx_estallido(ef, e.d, c1, c2, k * 1.2); fx_anillo_piso(ef, fd, c1, 6.0, 0.8); fx_grietas(ef, fd, c1, 10, 3.0, 1.4); fx_escombros(ef, e.d, piso, 20, 2.0); }
            }
        }
        self.ef.prioridad = true;
        // (la segunda ola, justo cuando terminan la pausa y los cuadros de impacto: lo que queda flotando)
        if temblor > 0.0 { self.temblor = self.temblor.max(temblor.min(2.5)); }
        self.ef.prioridad = false;
        for (n, v, t, p) in son { self.jbp_son(n, v, t, p); }
    }

    // ———————————————————————— lo que se dibuja ————————————————————————
    /// los objetos de este cuadro: (cuál, dónde, giro, tamaño)
    fn jbp_instancias(&self) -> Vec<(usize, V3, [f32; 4], f32)> {
        let p = &self.jbp; let mut v = vec![]; let t = p.t; let e3 = [p.eje[0], 0.0, p.eje[1]];
        for (l, d) in [(&p.a, e3), (&p.b, ml(e3, -1.0))] { if l.escudo && l.vida > 0.0 { v.push((BURBUJA, centro_de(l, d), [0.0, 0.0, 0.0, 1.0], alto_de(l) * 0.72 + 0.2 + 0.02 * (t * 6.0).sin())); } }
        let Some(g) = &p.g else { return v };
        let e = self.jbp_escena(g.mio); let gt = g.t; let pi = g.m.p.i(); let ks = if g.ulti { 2.4 } else if g.i == 2 { 1.4 } else { 1.0 };
        let s0 = escala_prop(pi) * ks; let qd = q_hacia(e.dir);
        let pop = |a: f32| atras(vent(gt, a, a + 0.25));
        let arriba_a = |alto: f32| ad(e.a, [0.0, e.alto_a * 0.5 + 0.35 + alto + 0.08 * (gt * 4.0).sin(), 0.0]);
        match (g.m.v, g.m.p) {
            (Verbo::Golpe, Prop::Balon) => {
                if gt < g.hit - 0.12 { v.push((pi, ad(ad(e.pa, ml(e.dir, p_av(p, g.mio) + 0.4)), [0.0, 0.11 * s0, 0.0]), q_eje(e.lat, gt * 12.0), s0)); }
                else if gt < g.hit + 0.5 { let f = vent(gt, g.hit - 0.12, g.hit); let q0 = ad(ad(e.pa, ml(e.dir, p_av(p, g.mio) + 0.4)), [0.0, 0.11 * s0, 0.0]);
                    let pp = if f < 1.0 { mz(q0, e.d, f) } else { let h = gt - g.hit; ad(ad(e.d, ml(e.dir, -2.5 * h)), [0.0, 3.0 * h - 6.0 * h * h, 0.0]) }; v.push((pi, pp, q_eje(e.lat, gt * 20.0), s0)); }
            }
            (Verbo::Golpe | Verbo::Corte, Prop::Bate | Prop::Pico | Prop::Llave | Prop::Espada) => {
                if gt > g.vs && gt < g.hit + 0.45 {
                    let sw = if g.ulti { let f = vent(gt, g.hit - 1.05, g.hit); 1.9 * (f * if g.m.v == Verbo::Corte { 9.4 } else { 30.0 }).cos() } else { let f = vent(gt, g.hit - 0.18, g.hit + 0.04); 1.9 - 3.8 * sale(f) };
                    let sube = 1.0 - vent(gt, g.hit - 0.4, g.hit - 0.18); let q = q_mul(qd, q_mul(q_eje(ARR, sw), q_eje([1.0, 0.0, 0.0], -0.2 - 0.9 * sube)));
                    let pos = ad(ad(e.a, ml(e.lat, 0.3 + e.alto_a * 0.15)), [0.0, 0.05, 0.0]); let s = s0 * pop(g.vs) * (1.0 - vent(gt, g.hit + 0.3, g.hit + 0.45));
                    let s = if pi == 9 { s * 1.6 } else { s }; v.push((pi, pos, q, s));
                }
            }
            (Verbo::Golpe, Prop::Auto) => { let f = vent(gt, g.hit - 0.5, g.hit + 0.4); if f > 0.0 && f < 1.0 { let pp = mz(sb(e.pa, ml(e.lat, 2.5)), ad(e.pd, ml(e.dir, 1.5)), f); v.push((pi, [pp[0], p.piso, pp[2]], q_hacia(nm(sb(ad(e.pd, ml(e.dir, 1.5)), sb(e.pa, ml(e.lat, 2.5))))), s0)); } }
            (Verbo::Proyectil, _) | (Verbo::Explosion, Prop::Balon | Prop::Billete | Prop::Estrella | Prop::Cubo | Prop::Galleta | Prop::Dona | Prop::Pastel) => {
                let viaje = if g.ulti { 0.9 } else if g.i == 2 { 0.55 } else { 0.42 }; let sale_t = g.hit - viaje;
                if gt >= sale_t && gt < g.hit { let f = vent(gt, sale_t, g.hit); let pp = self_proy(&e, f, g.m.p);
                    let (i, q, s) = match g.m.p {
                        Prop::Nada => (ORBE, [0.0, 0.0, 0.0, 1.0], 0.17 * ks * (1.0 + 0.15 * (gt * 30.0).sin())),
                        Prop::Flecha => (pi, qd, s0),
                        Prop::Balon => (pi, q_mul(q_eje(e.lat, gt * 15.0), qd), s0),
                        Prop::Bate | Prop::Pico | Prop::Llave | Prop::Espada => (pi, q_mul(q_eje(e.lat, gt * 16.0), qd), s0),
                        Prop::Escudo | Prop::Galleta | Prop::Billete | Prop::Dona => (pi, q_mul(qd, q_eje(ARR, gt * 14.0)), s0),
                        _ => (pi, q_mul(qd, q_eje([0.0, 0.0, 1.0], gt * 10.0)), s0),
                    };
                    let pp = if es_criatura(i) { sb(pp, [0.0, 0.4 * s, 0.0]) } else { pp }; v.push((i, pp, q, s)); }
            }
            (Verbo::Lluvia, pr) if pr != Prop::Nada => {
                let n = if g.ulti { 14 } else if g.i == 2 { 6 } else { 4 }; let ini = g.vs + 0.15; let paso = (g.hit - ini) / n as f32; let rad = 0.8 * ks.sqrt(); let s = escala_prop(pi) * if g.ulti { 1.5 } else { 1.0 };
                for j in 0..n { let tl = ini + paso * (j + 1) as f32; let f = vent(gt, tl - 0.45, tl); if gt < tl - 0.45 || gt > tl + 0.2 { continue; }
                    let a = hsh(j as u32) * TAU; let r = hsh(j as u32 + 50).sqrt(); let pos = ad(e.pd, ad(ml(e.lat, a.cos() * r * rad), ml(e.dir, a.sin() * r * rad * 0.6)));
                    let pp = ad(pos, [0.6 * (1.0 - f), 0.25 * s + 6.5 * (1.0 - f), 0.0]); let ss = s * (1.0 - vent(gt, tl + 0.05, tl + 0.2));
                    v.push((pi, pp, q_mul(q_eje(ARR, hsh(j as u32 + 9) * TAU), q_eje([1.0, 0.0, 0.0], gt * 6.0)), ss)); }
            }
            (Verbo::Invocar, pr) => {
                let i = if pr == Prop::Nada { 17 } else { pi }; let s = escala_prop(i) * if g.ulti { 1.8 } else if g.i == 2 { 1.25 } else { 1.0 };
                let sale_ = g.vs + 0.1; let ataca = g.hit - if g.ulti { 0.6 } else { 0.38 }; let pinv = self_pinv(&e, p.piso);
                if gt > sale_ && gt < g.hit + 0.9 {
                    let fr = vent(gt, sale_, sale_ + 0.45); let alto = if es_criatura(i) { 1.3 * s } else { 0.5 * s };
                    let destino = [e.pd[0] - e.dir[0] * 0.75 * s, p.piso, e.pd[2] - e.dir[2] * 0.75 * s];
                    let fa_ = vent(gt, ataca, g.hit); let salto = if i == 22 { 0.0 } else { (fa_ * PI).sin() * 1.2 };
                    let mut pp = mz(pinv, destino, entra(fa_)); pp[1] = p.piso + salto - alto * (1.0 - atras(fr));
                    if gt > g.hit { let h = vent(gt, g.hit, g.hit + 0.4); pp = sb(pp, ml(e.dir, 0.8 * sale(h))); pp[1] -= alto * entra(vent(gt, g.hit + 0.45, g.hit + 0.9)); }
                    if !es_criatura(i) { pp[1] += 0.5 * s + 0.06 * (gt * 5.0).sin(); }
                    let ss = s * (0.3 + 0.7 * sale(fr)) * (1.0 - 0.7 * vent(gt, g.hit + 0.5, g.hit + 0.9));
                    let q = if es_criatura(i) { qd } else { q_mul(qd, q_eje(ARR, gt * 3.0)) }; v.push((i, pp, q, ss));
                }
            }
            (Verbo::Escudo, Prop::Escudo) => { if gt > g.vs && gt < g.hit + 0.5 { let pos = ad(e.a, ml(e.dir, 0.45 + e.alto_a * 0.2)); v.push((pi, pos, qd, s0 * pop(g.vs) * (1.0 - vent(gt, g.hit + 0.3, g.hit + 0.5)))); } }
            (Verbo::Escudo, _) => { if gt > g.vs && gt < g.hit { v.push((BURBUJA, e.a, [0.0, 0.0, 0.0, 1.0], (e.alto_a * 0.72 + 0.2) * pop(g.vs))); } }
            (Verbo::Vortice, pr) if pr != Prop::Nada => { if gt > g.vs && gt < g.hit { for j in 0..5 { let a = gt * 6.0 + TAU * j as f32 / 5.0; let h = 0.3 + 0.4 * j as f32 * ks.sqrt(); let r = 0.7 + 0.15 * j as f32;
                v.push((pi, [e.pd[0] + a.cos() * r, p.piso + h, e.pd[2] + a.sin() * r], q_eje(ARR, a * 2.0), escala_prop(pi) * 0.8)); } } }
            (Verbo::Onda, pr) if pr != Prop::Nada => { let ini = g.hit - if g.ulti { 0.9 } else { 0.5 }; if gt > ini && gt < g.hit { let f = vent(gt, ini, g.hit);
                for j in 0..3 { let ff = (f - j as f32 * 0.12).max(0.0); let pp = mz(e.pa, e.pd, ff); v.push((pi, [pp[0] + e.lat[0] * (j as f32 - 1.0) * 0.4, p.piso + 0.25 + 0.3 * (ff * 12.0).sin().abs(), pp[2] + e.lat[2] * (j as f32 - 1.0) * 0.4], q_eje(ARR, gt * 8.0), escala_prop(pi))); } } }
            (Verbo::Portal, pr) => {
                let p2 = ad(sb(e.d, ml(e.dir, 0.95)), ml(e.lat, 0.5));
                if pr == Prop::Llave && gt > g.vs && gt < g.hit - 0.3 { v.push((pi, ad(e.a, ml(e.dir, 0.5)), q_mul(qd, q_eje([0.0, 0.0, 1.0], gt * 5.0)), escala_prop(pi) * pop(g.vs))); }
                let f = vent(gt, g.hit - 0.3, g.hit); if f > 0.0 && f < 1.0 { v.push((ORBE, mz(p2, e.d, f), [0.0, 0.0, 0.0, 1.0], 0.2 * ks.sqrt())); }
            }
            (Verbo::Explosion, Prop::Tnt) => { if gt > g.vs && gt < g.hit { let pul = 1.0 + 0.15 * (gt * 30.0).sin() * vent(gt, g.hit - 0.6, g.hit); v.push((pi, ad(sb(e.pd, ml(e.dir, 0.55)), [0.0, 0.2 * s0, 0.0]), qd, s0 * pop(g.vs) * pul)); } }
            (Verbo::Explosion | Verbo::Dominio, Prop::Meteoro) => {
                let n = if g.m.v == Verbo::Dominio { 6 } else { 1 };
                for j in 0..n { let tl = if n == 1 { g.hit } else { g.vs + 0.4 + (g.hit - g.vs - 0.4) * (j + 1) as f32 / n as f32 }; let f = vent(gt, tl - 0.55, tl); if f <= 0.0 || f >= 1.0 { continue; }
                    let (ox, oz) = { let a = hsh(j as u32 + 3) * TAU; let r = if n == 1 { 0.0 } else { 1.2 + 2.0 * hsh(j as u32 + 8) }; (a.cos() * r, a.sin() * r) };
                    let dst = [e.pd[0] + ox, p.piso + 0.3, e.pd[2] + oz]; v.push((pi, mz(ad(dst, [3.0, 8.0, 0.0]), dst, f), q_eje([1.0, 0.0, 0.0], gt * 4.0), s0 * if n == 1 { 1.0 } else { 0.7 })); }
            }
            (Verbo::Dominio, Prop::Estrella | Prop::Corazon) => { if gt > g.vs && gt < g.hit + 0.3 { for j in 0..8 { let a = gt * 1.2 + TAU * j as f32 / 8.0; let c = p.centro;
                v.push((pi, [c[0] + a.cos() * 4.2, p.piso + 1.6 + 0.3 * (gt * 2.0 + j as f32).sin(), c[2] + a.sin() * 4.2], q_mul(q_eje(ARR, -a), q_eje([0.0, 0.0, 1.0], gt)), escala_prop(pi) * 1.6 * pop(g.vs))); } } }
            (Verbo::Grito | Verbo::Curar | Verbo::Rayo, Prop::Nota | Prop::Corazon | Prop::Estrella) => {
                if gt > g.vs && gt < g.hit { for j in 0..3 { let a = gt * 3.0 + TAU * j as f32 / 3.0; let r = 0.35 + e.alto_a * 0.35;
                    let mut pp = [e.a[0] + a.cos() * r, e.a[1] + 0.3 + 0.1 * (gt * 4.0 + j as f32).sin(), e.a[2] + a.sin() * r];
                    if g.m.v == Verbo::Grito { let f = vent(gt, g.hit - 0.4, g.hit); pp = mz(pp, e.d, entra(f)); }
                    v.push((pi, pp, q_mul(q_eje(ARR, -a), q_eje([0.0, 0.0, 1.0], 0.2 * (gt * 5.0).sin())), escala_prop(pi) * pop(g.vs))); } } }
            (_, pr) if pr != Prop::Nada => { if gt > g.vs && gt < g.hit { let s = s0 * if g.m.v == Verbo::Dominio { 1.6 } else { 1.0 }; let pp = arriba_a(if es_criatura(pi) { 0.0 } else { 0.3 * s });
                v.push((pi, if es_criatura(pi) { sb(pp, [0.0, 0.6 * s, 0.0]) } else { pp }, q_mul(qd, q_eje(ARR, gt * 2.5)), s * pop(g.vs))); } }
            _ => {}
        }
        v
    }
    pub(super) fn jbp_items(&self, items: &mut Vec<ItemDin>) {
        let p = &self.jbp; if !p.on { return; }
        vx::items(items);
        let e3 = [p.eje[0], 0.0, p.eje[1]];
        for (k, (l, d)) in [(&p.a, e3), (&p.b, ml(e3, -1.0))].into_iter().enumerate() {
            // (el humanoide espera un rato su cuerpo con esqueleto —mientras dura la intro— para no cambiar de golpe)
            if p.npc[k].is_some() || (p.humano[k] && !p.sin_pk[k] && p.t < 2.5) { continue; }
            let Some((partes, radio, _)) = &l.modelo else { continue };
            let (mm, c) = pose_mm(l, d);
            for &(mi, s0, sn, mat) in partes { items.push(ItemDin { m: mi, s0, sn, mat, mm, esf: [c[0], c[1], c[2], radio * 1.4 * ESC_JB + 0.2], fl: 0, h: vec![] }); }
        }
        for (i, pos, q, s) in self.jbp_instancias() {
            if s <= 0.01 { continue; } let Some(Some(partes)) = p.props.get(i) else { continue };
            let mm = mapa::trs(pos, q, [s; 3]);
            for &(mi, s0, sn, mat) in partes { items.push(ItemDin { m: mi, s0, sn, mat, mm, esf: [pos[0], pos[1], pos[2], s * 1.6 + 0.3], fl: 0, h: vec![] }); }
        }
    }

    // ———————————————————————— los botones ————————————————————————
    pub(crate) fn jbp_boton(&self, _b: Boton) -> Option<bool> { if self.jbp.on { Some(false) } else { None } }
    fn jbp_geo_mov(i: usize, wf: f32, hf: f32) -> [f32; 4] {
        let total = (wf * 0.92).min(hf * 2.3); let gap = hf * 0.018; let un = (total - 3.0 * gap) / 4.3; let h = hf * 0.16;
        let x0 = (wf - total) / 2.0 + (0..i).map(|j| if j == 3 { 1.3 } else { 1.0 } * un + gap).sum::<f32>();
        [x0, hf - h - hf * 0.035, if i == 3 { un * 1.3 } else { un }, h]
    }
    fn jbp_geo_rendir(wf: f32, hf: f32) -> [f32; 4] { let w = hf * 0.24; [wf - w - hf * 0.03, hf * 0.205, w, hf * 0.06] }
    fn jbp_geo_salir(wf: f32, hf: f32) -> [f32; 4] { let h = (hf * 0.09).max(44.0); let w = h * 3.2; [(wf - w) / 2.0, hf * 0.72, w, h] }
    fn jbp_geo_inter(wf: f32, hf: f32) -> [f32; 4] { let h = (hf * 0.085).max(42.0); let w = h * 3.6; [(wf - w) / 2.0, hf * 0.6, w, h] }
    fn jbp_geo_invit(wf: f32, hf: f32) -> ([f32; 4], [f32; 4], [f32; 4]) {
        let pw = (hf * 1.0).min(wf * 0.9); let ph = hf * 0.27; let px = (wf - pw) / 2.0; let py = hf * 0.1;
        let bh = ph * 0.3; let bw = pw * 0.38;
        ([px, py, pw, ph], [px + pw * 0.08, py + ph - bh - ph * 0.1, bw, bh], [px + pw * 0.92 - bw, py + ph - bh - ph * 0.1, bw, bh])
    }
    pub(super) fn jbp_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        let en = |r: [f32; 4]| x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
        if self.jbp.on {
            if self.jbp.fin.is_some() { if en(Self::jbp_geo_salir(w, h)) { self.son_nav("clic", Some("clic")); self.jbp_salir(); } return true; }
            if en(Self::jbp_geo_rendir(w, h)) {
                if self.jbp.rendir > 0.0 { let r = self.jbp.rival.clone(); self.jbp_enviar("jbpx", json!({"para": r})); self.jbp.g = None; self.jbp.a.vida = 0.0; self.jbp.fin = Some((false, 0.0)); }
                else { self.jbp.rendir = 3.0; } self.son_nav("clic", Some("clic")); return true;
            }
            for i in 0..4 { if en(Self::jbp_geo_mov(i, w, h)) { self.jbp_elegir(i); return true; } }
            return true;
        }
        if self.jbp.invit.is_some() { let (_, ra, rr) = Self::jbp_geo_invit(w, h); if en(ra) { self.jbp_aceptar(); return true; } if en(rr) { self.jbp_rechazar(); self.son_nav("clic", Some("clic")); return true; } }
        if self.jbp.cerca.is_some() && self.jbp.pedido.is_none() {
            let r = Self::jbp_geo_inter(w, h);
            if self.jbp.menu { let r1 = [r[0] - r[2] * 0.1, r[1] - r[3] * 2.5, r[2] * 1.2, r[3]]; let r2 = [r[0] + r[2] * 0.2, r[1] - r[3] * 1.25, r[2] * 0.6, r[3] * 0.85];
                if en(r1) { self.son_nav("clic", Some("clic")); self.jbp_pedir(); return true; } if en(r2) { self.jbp.menu = false; self.son_nav("clic", Some("clic")); return true; } }
            if en(r) { self.jbp.menu = !self.jbp.menu; self.son_nav("clic", Some("clic")); return true; }
        }
        false
    }

    // ———————————————————————— el HUD ————————————————————————
    pub(super) fn jbp_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        let p = &self.jbp;
        if !p.on { self.jbp_hud_fuera(l, u, wf, hf); return; }
        let t = p.t; let g = p.g.as_ref();
        // (el cielo del dominio)
        if let Some((c, a)) = p.tinte { if a > 0.01 { l.rect4(u, 0.0, 0.0, wf, hf, [c4(ml(c, 0.45), 0.42 * a), c4(ml(c, 0.45), 0.42 * a), c4(ml(c, 0.3), 0.12 * a), c4(ml(c, 0.3), 0.12 * a)]); } }
        // (las líneas de velocidad del grito)
        if p.lineas > 0.0 { self.jbp_lineas(l, u, wf, hf, p.lineas.min(1.0) * 0.5, t, false); }
        // (las franjas negras)
        let cb = hf * 0.11 * p.cinta; if cb > 0.5 { l.rect(u, 0.0, 0.0, wf, cb, [0.0, 0.0, 0.0, 1.0]); l.rect(u, 0.0, hf - cb, wf, cb, [0.0, 0.0, 0.0, 1.0]); }
        // (el cuadro negro de la ulti: líneas de color hacia el centro y el orbe)
        if p.vacio > 0.0 { if let Some(g) = g {
            let (cx, cy) = (wf * 0.5, hf * 0.5); let ft = 0.32 - p.vacio; l.rect(u, 0.0, 0.0, wf, hf, [0.02, 0.0, 0.04, 1.0]);
            let (c, c2) = (g.m.col(), g.m.col2());
            for i in 0..56u32 { let a = hsh(i) * TAU + ft * 0.6; let r0 = hf * (0.16 + 0.3 * hsh(i + 100)) * (1.0 - ft * 0.8); let r1 = hf * 1.5; let w = 0.008 + 0.025 * hsh(i + 200);
                let col = match i % 3 { 0 => c, 1 => c2, _ => BL };
                l.tri(u, [(cx + a.cos() * r0, cy + a.sin() * r0), (cx + (a - w).cos() * r1, cy + (a - w).sin() * r1), (cx + (a + w).cos() * r1, cy + (a + w).sin() * r1)], [c4(col, 0.0), c4(col, 0.95), c4(col, 0.95)]); }
            let pul = 1.0 + 0.12 * (ft * 40.0).sin();
            l.disco(u, cx, cy, hf * 0.2 * pul, c4(c, 0.3)); l.disco(u, cx, cy, hf * 0.12 * pul, c4(mz(c, BL, 0.5), 0.85)); l.disco(u, cx, cy, hf * 0.065, [1.0; 4]);
        } }
        // (los cuadros de impacto: blanco con espinas negras, negro con blancas, del color)
        if p.marco > 0.0 {
            let k = ((0.2 - p.marco) / 0.05).max(0.0) as u32; let col = p.marco_c;
            let (fondo, rayo) = match k % 3 { 0 => ([1.0, 1.0, 1.0, 1.0], [0.0, 0.0, 0.0, 1.0]), 1 => ([0.0, 0.0, 0.0, 1.0], [1.0, 1.0, 1.0, 1.0]), _ => (c4(col, 1.0), [0.0, 0.0, 0.0, 1.0]) };
            l.rect(u, 0.0, 0.0, wf, hf, fondo);
            let (sx, sy) = g.and_then(|g| { let e = self.jbp_escena(g.mio); self.jb_a_pantalla(e.d, wf, hf) }).map(|(x, y, _)| (x.clamp(0.0, wf), y.clamp(0.0, hf))).unwrap_or((wf * 0.5, hf * 0.5));
            for i in 0..30u32 { let a = hsh(i + k * 31) * TAU; let r1 = hf * (0.5 + 1.1 * hsh(i + 7 + k * 13)); let w = 0.012 + 0.04 * hsh(i + 3 + k * 5);
                l.tri(u, [(sx + a.cos() * hf * 0.04, sy + a.sin() * hf * 0.04), (sx + (a - w).cos() * r1, sy + (a - w).sin() * r1), (sx + (a + w).cos() * r1, sy + (a + w).sin() * r1)], [rayo, rayo, rayo]); }
            l.disco(u, sx, sy, hf * 0.1, rayo);
        }
        if p.flash > 0.0 { l.rect(u, 0.0, 0.0, wf, hf, [1.0, 1.0, 1.0, p.flash.min(1.0)]); }
        let tapa = p.vacio > 0.0 || p.marco > 0.0;
        // (las barras anime sobre las cabezas: antes que el cartel y los números, que van encima)
        if !tapa && !(p.cinta > 0.3 && p.fin.is_none()) { self.jbp_hud_anime(l, u, wf, hf); }
        // (los carteles con el nombre del ataque)
        if let Some((n, de, c, tt, grande)) = &p.titulo { if !tapa { self.jbp_hud_titulo(l, u, wf, hf, n, de, *c, *tt, *grande); } }
        // (los números)
        for (pos, txt, col, tn, cr) in &p.nums { if *tn < 0.0 || tapa { continue; }
            let Some((x, y, _)) = self.jb_a_pantalla(ad(*pos, [0.0, tn * 0.7, 0.0]), wf, hf) else { continue };
            let pop = 1.0 + 0.7 * (1.0 - sale(tn / 0.15)); let a = 1.0 - vent(*tn, 1.0, 1.6); let tam = hf * if *cr { 0.11 } else { 0.085 } * pop;
            super::inventos::numero_comic(l, u, x, y, tam, txt, *col, *cr, a, (pos[0] * 97.0) as u32); 
            if *cr { let s = "¡CRÍTICO!"; let t2 = tam * 0.38; let w2 = l.ancho(t2, s); l.texto_sombra(u, x - w2 / 2.0, y - tam * 0.95, t2, [1.0, 0.9, 0.3, a], s); } }
        if tapa || p.cinta > 0.3 && p.fin.is_none() { return; }
        self.jbp_hud_barras(l, u, wf, hf, 1.0);
        // (de quién es el turno)
        if g.is_none() && p.fin.is_none() && t > T_INTRO {
            let txt = if p.turno { format!("Tu turno · {:.0}", p.t_turno.ceil()) } else { format!("Turno de {}{}", p.b.jb_nom, [".", "..", "..."][(t * 2.5) as usize % 3]) };
            let tam = hf * 0.042; let w = l.ancho(tam, &txt); let y = hf * 0.205;
            let _ = (w, y); let cara = if p.turno { format!("{:.0}", p.t_turno.ceil()) } else { "···".to_string() };
            super::inventos::moneda_turno(l, u, wf / 2.0, hf * 0.12, hf * 0.06, p.turno, &cara, (p.t_turno / T_TURNO).clamp(0.0, 1.0), t);
            let s2 = if p.turno { "Tu turno".to_string() } else { format!("Turno de {}", p.b.jb_nom) }; let t2 = tam * 0.8; adornos::kit::texto(l, u, wf / 2.0 - l.ancho(t2, &s2) / 2.0, hf * 0.205, t2, [1.0; 4], &s2); let _ = txt;
        }
        // (mis 4 ataques)
        if p.turno && g.is_none() && p.fin.is_none() && t > T_INTRO { self.jbp_hud_movs(l, u, wf, hf); }
        // (rendirse)
        if p.fin.is_none() { let r = Self::jbp_geo_rendir(wf, hf); let s = if p.rendir > 0.0 { "¿Seguro? Tocá otra vez" } else { "Rendirse" };
            adornos::kit::boton(l, u, r, s, if p.rendir > 0.0 { adornos::kit::Estilo::Peligro } else { adornos::kit::Estilo::Secundario }, 0.95); }
        // (el final)
        if let Some((gane, tf)) = p.fin {
            let a = vent(tf, 0.6, 1.2); l.rect(u, 0.0, 0.0, wf, hf, [0.0, 0.0, 0.05, 0.35 * a]);
            let pop = atras(vent(tf, 0.6, 1.0)); let tam = hf * 0.14 * pop;
            if tam > 1.0 { adornos::titulo(l, u, wf / 2.0, hf * 0.3, tam, if gane { [1.0, 0.84, 0.25, a] } else { [0.7, 0.8, 1.0, a] }, if gane { "¡GANASTE!" } else { "PERDISTE" }); }
            let s = if gane { format!("{} venció a {}", p.a.jb_nom, p.b.jb_nom) } else { format!("{} venció a {}", p.b.jb_nom, p.a.jb_nom) };
            let t2 = hf * 0.045; let w = l.ancho(t2, &s); l.texto_sombra(u, (wf - w) / 2.0, hf * 0.3 + hf * 0.16, t2, [1.0, 1.0, 1.0, a], &s);
            if gane { super::inventos::festejo(l, u, wf, hf, tf, hf * 0.62); }
            if tf > 1.0 { adornos::boton(l, u, Self::jbp_geo_salir(wf, hf), "Salir", [0.25, 0.6, 0.98, 1.0]); }
        }
    }
    fn jbp_lineas(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, a: f32, t: f32, negras: bool) {
        let (cx, cy) = (wf * 0.5, hf * 0.5); let dg = (wf * wf + hf * hf).sqrt() * 0.5; let col: V3 = if negras { [0.0; 3] } else { BL };
        let fr = (t * 24.0) as u32;
        for i in 0..34u32 { let a0 = hsh(i + fr * 41) * TAU; let r0 = dg * (0.62 + 0.18 * hsh(i + fr * 7 + 3)); let w = 0.004 + 0.008 * hsh(i + 11);
            l.tri(u, [(cx + a0.cos() * r0, cy + a0.sin() * r0), (cx + (a0 - w).cos() * dg * 1.1, cy + (a0 - w).sin() * dg * 1.1), (cx + (a0 + w).cos() * dg * 1.1, cy + (a0 + w).sin() * dg * 1.1)], [c4(col, 0.0), c4(col, a), c4(col, a)]); }
    }
    #[allow(clippy::too_many_arguments)]
    fn jbp_hud_titulo(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, n: &str, de: &str, c: V3, tt: f32, grande: bool) {
        if grande {
            // (la franja inclinada que entra con rebote y se va)
            let g = self.jbp.g.as_ref(); let tt = g.map(|g| g.t).unwrap_or(tt);
            if tt < 0.2 || tt > 1.6 { if g.is_some() { return; } }
            let fe = atras(vent(tt, 0.2, 0.5)); let fs = entra(vent(tt, 1.35, 1.55)); let dx = (1.0 - fe) * -wf * 1.1 + fs * wf * 1.1;
            let (yc, h, sl) = (hf * 0.76, hf * 0.12, hf * 0.07);
            let quad = |u: &mut Vec<f32>, y0: f32, h0: f32, cc: [f32; 4], dx: f32| { let (x0, x1) = (-sl + dx, wf + sl + dx);
                l.tri(u, [(x0 + sl, y0), (x1 + sl, y0), (x1, y0 + h0)], [cc; 3]); l.tri(u, [(x0 + sl, y0), (x1, y0 + h0), (x0, y0 + h0)], [cc; 3]); };
            quad(u, yc - h * 0.62, h * 1.24, c4(mz(c, BL, 0.5), 0.9), dx * 1.15); quad(u, yc - h * 0.5, h, c4(ml(c, 0.55), 0.95), dx);
            quad(u, yc - h * 0.5, h * 0.08, [1.0, 1.0, 1.0, 0.9], dx); quad(u, yc + h * 0.42, h * 0.08, [1.0, 1.0, 1.0, 0.9], dx);
            let tam = (h * 0.55).min(wf * 0.8 / l.ancho(1.0, n).max(0.01)); let w = l.ancho(tam, n);
            l.texto(u, (wf - w) / 2.0 + dx + tam * 0.05, yc - tam * 0.42 + tam * 0.06, tam, [0.0, 0.0, 0.0, 0.6], n); l.texto(u, (wf - w) / 2.0 + dx, yc - tam * 0.42, tam, [1.0; 4], n);
            let t2 = h * 0.22; let s2 = format!("ULTI · {de}"); let w2 = l.ancho(t2, &s2);
            l.texto_sombra(u, (wf - w2) / 2.0 + dx * 0.9, yc - h * 0.62 - t2 * 1.25, t2, c4(mz(c, BL, 0.6), 1.0), &s2);
        } else {
            let a = vent(tt, 0.0, 0.15) * (1.0 - vent(tt, 1.3, 1.6)); let sl = (1.0 - sale(vent(tt, 0.0, 0.2))) * hf * 0.05;
            let tam = hf * 0.05; let s = format!("{de} usó {n}"); let w = l.ancho(tam, &s); let y = hf * 0.27 - sl;
            let rr = [(wf - w) / 2.0 - tam * 0.9, y - tam * 0.3, w + tam * 1.8, tam * 1.6]; adornos::kit::panel(l, u, rr, a);
            l.caja(u, rr[0] + tam * 0.3, rr[1] + tam * 0.35, tam * 0.16, rr[3] - tam * 0.7, tam * 0.08, c4(mz(c, BL, 0.3), a));
            adornos::kit::texto(l, u, (wf - w) / 2.0 + tam * 0.1, y, tam, [1.0, 1.0, 1.0, a], &s);
        }
    }
    fn jbp_hud_barras(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, al: f32) {
        // (skill «disenador-ui»: una tarjeta por luchador —nombre, etiquetas de nivel y fase, la vida y la energía—; la del turno, con el borde del acento)
        use adornos::kit;
        let p = &self.jbp; let bw = (wf * 0.34).min(hf * 0.92); let pad = hf * 0.028; let y = hf * 0.03;
        for (k, lu) in [&p.a, &p.b].into_iter().enumerate() {
            let der = k == 1; let x = if der { wf - bw - pad } else { pad }; let act = p.fin.is_none() && p.g.is_none() && p.t > T_INTRO && (p.turno != der);
            let h = hf * 0.15; let ac = if der { kit::ROJO } else { kit::VERDE }; let ip = h * 0.13;
            if act { let pul = 0.55 + 0.45 * (p.t * 5.0).sin(); l.caja(u, x - 2.5, y - 2.5, bw + 5.0, h + 5.0, kit::radio(h * 0.25).max(8.0) + 2.5, kit::c(ac, 0.9 * pul * al)); }
            kit::panel(l, u, [x, y, bw, h], al);
            // (renglón 1: el nombre y las etiquetas; del lado de afuera de la pantalla)
            let tam = h * 0.24; let eh = h * 0.19; let nv = format!("Nv {}", lu.nivel); let fs = format!("Fase {}", lu.fase + 1);
            let (wn, wf2) = (kit::ancho_etiqueta(l, eh, &nv), kit::ancho_etiqueta(l, eh, &fs)); let wnom = l.ancho(tam, &lu.jb_nom);
            let fila = wnom + h * 0.1 + wn + h * 0.06 + wf2; let x1 = if der { x + bw - ip - fila } else { x + ip }; let y1 = y + ip * 0.9;
            kit::texto(l, u, x1, y1, tam, kit::c(kit::TXT, al), &lu.jb_nom);
            let ex = x1 + wnom + h * 0.1; let ey = y1 + (tam - eh) / 2.0 + tam * 0.06;
            let w1 = kit::etiqueta(l, u, ex, ey, eh, &nv, ac, al); kit::etiqueta(l, u, ex + w1 + h * 0.06, ey, eh, &fs, kit::ORO, al);
            // (renglón 2: de quién es)
            let t2 = h * 0.15; let quien = if der { lu.nombre.clone() } else { "Vos".to_string() }; let wq = l.ancho(t2, &quien);
            kit::texto(l, u, if der { x + bw - ip - wq } else { x + ip }, y1 + tam * 1.18, t2, kit::c(kit::TXT2, al), &quien);
            // (la vida: lo que se va perdiendo queda blanco un rato; el número del lado de adentro)
            let (bx, by, bh, bww) = (x + ip, y + h * 0.66, h * 0.14, bw - ip * 2.0);
            let f = (lu.vida / VIDA).clamp(0.0, 1.0); let fv = (lu.vida_ver / VIDA).clamp(0.0, 1.0);
            let col = if f > 0.5 { mz([1.0, 0.8, 0.3], kit::VERDE, (f - 0.5) * 2.0) } else { mz(kit::ROJO, [1.0, 0.8, 0.3], f * 2.0) };
            let vt = format!("{:.0}", lu.vida.ceil()); let t3 = bh * 1.35; let wv = l.ancho(t3, &vt) + bh * 0.6; let bw2 = bww - wv;
            let rb = if der { [bx + wv, by, bw2, bh] } else { [bx, by, bw2, bh] };
            kit::barra(l, u, rb, 0.0, col, al);
            if fv > f { let (wa, wb) = (bw2 * f, bw2 * fv); let x0 = if der { rb[0] + bw2 - wb } else { rb[0] + wa }; l.caja(u, x0, by, (wb - wa).max(bh), bh, bh / 2.0, [1.0, 1.0, 1.0, 0.8 * al]); }
            if f > 0.0 { let wa = (bw2 * f).max(bh); let x0 = if der { rb[0] + bw2 - wa } else { rb[0] }; l.caja(u, x0, by, wa, bh, bh / 2.0, kit::c(col, al)); l.rect(u, x0 + bh * 0.4, by + bh * 0.18, (wa - bh * 0.8).max(0.0), (bh * 0.22).max(1.0), [1.0, 1.0, 1.0, 0.28 * al]); }
            kit::texto(l, u, if der { bx } else { bx + bww - l.ancho(t3, &vt) }, by + (bh - t3) / 2.0, t3, kit::c(kit::TXT, al), &vt);
            // (la energía de la ulti: 3 casillas; «ULTI LISTA» cuando están las 3; el escudo)
            let r = h * 0.07; let ey2 = by + bh + h * 0.07;
            for j in 0..3 { let lleno = lu.en as usize > j; let cx = if der { bx + bww - r - j as f32 * r * 2.6 } else { bx + j as f32 * r * 2.6 };
                let c = if lleno { if lu.en >= 3 { mz(kit::ORO, BL, 0.25 + 0.25 * (p.t * 8.0).sin()) } else { kit::ORO } } else { [0.2, 0.24, 0.32] };
                l.caja(u, cx, ey2, r * 1.8, r * 1.1, r * 0.4, kit::c(c, al)); }
            if lu.en >= 3 { let s = "ULTI LISTA"; let eh2 = h * 0.15; let w3 = kit::ancho_etiqueta(l, eh2, s); let ex2 = if der { bx + bww - r * 8.2 - w3 } else { bx + r * 8.2 }; kit::etiqueta(l, u, ex2, ey2 - eh2 * 0.2, eh2, s, kit::ORO, al); }
            if lu.escudo { let ex = if der { x + ip * 0.6 } else { x + bw - ip * 0.6 }; l.anillo(u, ex, y + h * 0.3, hf * 0.022, kit::c(kit::AZUL, al)); }
        }
    }
    /// (sobre la cabeza de cada uno, como un BillboardGui) la barra anime: el pincelazo de tinta con púas, el rombo, «HP 76/100»,
    /// la vida y la energía de la ulti; flota y respira, y tiembla un poco cuando le pegan
    fn jbp_hud_anime(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        use adornos::kit;
        let p = &self.jbp; if p.fin.is_some() || p.cinta > 0.3 { return; }
        for (k, lu) in [&p.a, &p.b].into_iter().enumerate() {
            let al = alto_de(lu); let Some((x, y, d)) = self.jb_a_pantalla([lu.base[0], lu.base[1] + al + 0.22 + 0.03 * (p.t * 2.0 + k as f32).sin(), lu.base[2]], wf, hf) else { continue };
            if d < 0.5 { continue; }
            let esc = (4.0 / d).clamp(0.4, 0.8); let w = hf * 0.36 * esc; let h = w * 0.15;
            let golpe = ((lu.vida_ver - lu.vida) / VIDA).clamp(0.0, 0.3) * 30.0; let tx = (p.t * 60.0).sin() * golpe; let (cx, cy) = (x + tx, y.max(hf * 0.42));
            let d0 = u.len();
            kit::tinta(l, u, cx, cy, w, h, p.t, 7 + k as u32 * 31, 1.0);
            // (el rombo: del color de cada uno)
            let ac = if k == 0 { kit::VERDE } else { kit::ROJO };
            kit::rombo(l, u, cx - w * 0.43, cy - h * 0.55, h * 0.62, [0.75, 0.85, 1.0, 1.0], [0.02, 0.03, 0.07, 1.0]); kit::rombo(l, u, cx - w * 0.43, cy - h * 0.55, h * 0.26, kit::c(ac, 1.0), kit::c(ac, 1.0));
            // («HP 76 /100» arriba a la derecha)
            let (t1, t2) = (h * 0.62, h * 0.38); let v = format!("{:.0}", lu.vida.ceil()); let fin = format!("/{:.0}", VIDA);
            let wfin = l.ancho(t2, &fin); let wv = l.ancho(t1, &v); let wh = l.ancho(t2, "HP");
            let xr = cx + w * 0.4; let yb = cy - h * 0.62;
            kit::texto(l, u, xr - wfin, yb + t1 - t2 * 1.05, t2, [0.85, 0.9, 1.0, 1.0], &fin); kit::texto(l, u, xr - wfin - wv - h * 0.08, yb, t1, [1.0; 4], &v);
            kit::texto(l, u, xr - wfin - wv - wh - h * 0.25, yb + t1 - t2 * 1.05, t2, [1.0; 4], "HP");
            // (la vida: lo perdido queda blanco un rato)
            let (bx, by, bw, bh) = (cx - w * 0.32, cy + h * 0.08, w * 0.72, h * 0.2);
            l.rect(u, bx, by, bw, bh, [0.0, 0.0, 0.0, 0.95]);
            let f = (lu.vida / VIDA).clamp(0.0, 1.0); let fv = (lu.vida_ver / VIDA).clamp(0.0, 1.0);
            let col = if f > 0.5 { [0.62, 0.92, 0.88] } else if f > 0.25 { [1.0, 0.82, 0.35] } else { kit::ROJO };
            l.rect(u, bx, by, bw * fv, bh, [1.0, 1.0, 1.0, 0.9]); l.rect(u, bx, by, bw * f, bh, kit::c(col, 1.0)); l.rect(u, bx, by, bw * f, bh * 0.3, [1.0, 1.0, 1.0, 0.35]);
            // (la energía: un cometa y «2/3»)
            let (ex, ey, er) = (cx - w * 0.36, cy + h * 0.95, h * 0.3); let ec = if lu.en >= 3 { kit::ORO } else { [0.85, 0.92, 1.0] };
            l.tri(u, [(ex - er * 0.2, ey - er * 0.9), (ex + er * 0.9, ey + er * 0.2), (ex - er * 2.6, ey + er * 2.0)], [kit::c(ec, 0.9), kit::c(ec, 0.9), kit::c(ec, 0.0)]);
            l.disco(u, ex, ey, er, [0.05, 0.08, 0.15, 1.0]); l.disco(u, ex, ey, er * 0.78, kit::c(ec, 1.0));
            kit::texto(l, u, ex + er * 1.6, ey - h * 0.42, h * 0.62, kit::c(ec, 1.0), &format!("{}/3", lu.en));
            kit::girar(u, d0, cx, cy, -0.04 + 0.012 * (p.t * 1.3 + k as f32).sin(), 1.0);
        }
    }
    fn jbp_hud_movs(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        // (skill «disenador-ui»: tarjetas oscuras; la etiqueta del tipo y la franja del color del ataque, el nombre grande y el daño abajo)
        use adornos::kit;
        let p = &self.jbp; let ms = mv::movs(&p.a.jb, p.a.fase);
        for (i, m) in ms.iter().enumerate() {
            let r = Self::jbp_geo_mov(i, wf, hf); let ok = self.jbp_puedo(i).is_ok(); let c = m.col(); let d0 = u.len();
            let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let ra = kit::radio(h);
            if i == 3 && ok { let pul = 0.5 + 0.5 * (p.t * 6.0).sin(); l.caja(u, x - 4.0, y - 4.0, w + 8.0, h + 8.0, ra + 4.0, kit::c(kit::ORO, 0.35 + 0.45 * pul)); }
            l.caja(u, x, y + 3.0, w, h, ra, [0.0, 0.0, 0.0, 0.3]);
            kit::tarjeta(l, u, r, if i == 3 && ok { Some(kit::ORO) } else { None }, 1.0);
            l.caja(u, x, y, w, h * 0.06 + ra, ra, kit::c(c, if ok { 0.95 } else { 0.35 })); l.rect(u, x, y + h * 0.06, w, ra, kit::c(if i == 3 && ok { mz(kit::CARTA, kit::ORO, 0.16) } else { kit::CARTA }, 0.96));
            let tipo = ["LIVIANO", "LIVIANO", "FUERTE", "ULTI"][i]; let eh = h * 0.16;
            kit::etiqueta(l, u, x + h * 0.09, y + h * 0.13, eh, tipo, if i == 3 { kit::ORO } else { c }, 1.0);
            let tc = h * 0.11; let vt = verbo_txt(m.v); let wv = l.ancho(tc, vt); kit::texto(l, u, x + w - wv - h * 0.1, y + h * 0.13 + (eh - tc) / 2.0, tc, kit::c(kit::TXT2, 1.0), vt);
            let mut tam = h * 0.19; let mut ls = partir(l, tam, m.n, w * 0.86);
            while (ls.len() > 2 || ls.iter().any(|s| l.ancho(tam, s) > w * 0.88)) && tam > h * 0.1 { tam *= 0.9; ls = partir(l, tam, m.n, w * 0.86); }
            let y0 = y + h * 0.56 - ls.len() as f32 * tam * 0.55;
            for (j, s) in ls.iter().enumerate() { let sw = l.ancho(tam, s); kit::texto(l, u, x + (w - sw) / 2.0, y0 + j as f32 * tam * 1.08, tam, kit::c(kit::TXT, if ok { 1.0 } else { 0.5 }), s); }
            let dmg = mv::dano_base(i, p.a.fase); let pie = match m.v { Verbo::Curar => format!("Cura ~{:.0}", dmg * 0.9), Verbo::Escudo => format!("Escudo · ~{:.0}", dmg * 0.5), _ => format!("Daño ~{:.0}", dmg) };
            // (abajo, el daño; si no se puede, el motivo en su lugar)
            if ok { let tp = h * 0.11; let wp = l.ancho(tp, &pie); kit::texto(l, u, x + (w - wp) / 2.0, y + h - tp * 1.6, tp, kit::c(kit::TXT2, 1.0), &pie); }
            else { let s = if i == 2 { "Descansa".to_string() } else { format!("Energía {}/3", p.a.en) }; let eh2 = h * 0.17; let ew = kit::ancho_etiqueta(l, eh2, &s); kit::etiqueta(l, u, x + (w - ew) / 2.0, y + h - eh2 * 1.45, eh2, &s, kit::ORO, 1.0); }
            // (en abanico, como cartas en la mano: las de afuera más giradas y más abajo; el brillo holográfico cruza cada tanto)
            if ok { super::inventos::brillo_holo(l, u, r, p.t, i); }
            let k = i as f32 - 1.5; let n = u.len(); for v in u[d0..n].chunks_mut(8) { v[1] += k.abs() * k.abs() * h * 0.05; }
            kit::girar(u, d0, x + w / 2.0, y + h * 1.6, k * 0.035, 1.0);
        }
    }
    fn jbp_hud_fuera(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        let p = &self.jbp;
        if let Some((_, nombre, _, tq)) = &p.invit {
            let (r, ra, rr) = Self::jbp_geo_invit(wf, hf);
            adornos::kit::panel(l, u, r, 1.0);
            let s1 = format!("{nombre} te desafía"); let t1 = (r[3] * 0.2).min(r[2] * 0.85 / l.ancho(1.0, &s1).max(0.01)); let w1 = l.ancho(t1, &s1);
            adornos::kit::texto(l, u, r[0] + (r[2] - w1) / 2.0, r[1] + r[3] * 0.1, t1, adornos::kit::c(adornos::kit::ORO, 1.0), &s1);
            let s2 = "a una pelea de JBuddys"; let t2 = r[3] * 0.12; let w2 = l.ancho(t2, s2); adornos::kit::texto(l, u, r[0] + (r[2] - w2) / 2.0, r[1] + r[3] * 0.1 + t1 * 1.15, t2, adornos::kit::c(adornos::kit::TXT2, 1.0), s2);
            adornos::boton(l, u, ra, "Aceptar", [0.25, 0.75, 0.35, 1.0]); adornos::boton(l, u, rr, "No", [0.85, 0.3, 0.3, 1.0]);
            let f = (tq / 20.0).clamp(0.0, 1.0); l.rect(u, r[0] + r[2] * 0.08, r[1] + r[3] - 6.0, r[2] * 0.84 * f, 3.0, [1.0, 1.0, 1.0, 0.6]);
            return;
        }
        if let Some((_, n, tq)) = &p.pedido {
            let s = format!("Esperando a {n}{} ({:.0})", [".", "..", "..."][(tq * 2.5) as usize % 3], tq.ceil()); let tam = hf * 0.04; let w = l.ancho(tam, &s); let y = hf * 0.18;
            adornos::kit::panel(l, u, [(wf - w) / 2.0 - tam * 0.8, y - tam * 0.3, w + tam * 1.6, tam * 1.6], 1.0); adornos::kit::texto(l, u, (wf - w) / 2.0, y, tam, [1.0; 4], &s);
            return;
        }
        let Some((_, nombre)) = &p.cerca else { return };
        if self.aj.sin_ui { return; }
        let r = Self::jbp_geo_inter(wf, hf);
        if p.menu {
            let r1 = [r[0] - r[2] * 0.1, r[1] - r[3] * 2.5, r[2] * 1.2, r[3]]; let r2 = [r[0] + r[2] * 0.2, r[1] - r[3] * 1.25, r[2] * 0.6, r[3] * 0.85];
            let s = nombre.to_string(); let t = r[3] * 0.4; let w = l.ancho(t, &s); l.texto_sombra(u, (wf - w) / 2.0, r1[1] - t * 1.5, t, [1.0, 0.95, 0.6, 1.0], &s);
            adornos::kit::boton_vivo(l, u, r1, "Pelear con JBuddys", adornos::kit::Estilo::Primario([0.98, 0.5, 0.22]), 1.0, self.lob.t, 0); adornos::kit::boton_vivo(l, u, r2, "Cerrar", adornos::kit::Estilo::Secundario, 1.0, self.lob.t, 1);
        } else {
            let s = format!("con {nombre}"); let t = r[3] * 0.32; let w = l.ancho(t, &s); l.texto_sombra(u, (wf - w) / 2.0, r[1] - t * 1.35, t, [1.0, 1.0, 1.0, 0.9], &s);
            super::inventos::ping(l, u, r, self.lob.t, adornos::kit::AGUA); adornos::kit::boton(l, u, r, "Interactuar", adornos::kit::Estilo::Primario(adornos::kit::AGUA), 1.0);
        }
    }
}
/// el avance de un luchador (para la pelota de Messi en el pie)
fn p_av(p: &Pelea, mio: bool) -> f32 { if mio { p.a.av } else { p.b.av } }
/// por dónde va un proyectil (con un arco para los que se tiran por arriba)
fn self_proy(e: &Esc, f: f32, pr: Prop) -> V3 {
    let a = ad(e.a, ml(e.dir, 0.45)); let h = match pr { Prop::Balon | Prop::Galleta | Prop::Dona | Prop::Pastel | Prop::Mono | Prop::Oso | Prop::Auto | Prop::Meteoro => 0.25 * e.dist, _ => 0.12 };
    ad(mz(a, e.d, f), [0.0, (f * PI).sin() * h, 0.0])
}
/// dónde aparece lo invocado (al costado del que invoca, un poco adelante)
fn self_pinv(e: &Esc, piso: f32) -> V3 { let p = ad(sb(e.pa, ml(e.ls, 1.1)), ml(e.dir, 0.3)); [p[0], piso + 0.03, p[2]] }

// ———————————————————————— las poses con esqueleto ————————————————————————
/// mezcla un brazo (dirección, alcance, peso) hacia otra pose con peso `w`
fn mezc(a: (V3, f32, f32), d: V3, r: f32, w: f32) -> (V3, f32, f32) {
    let w = sat(w); if w <= 0.0 { return a; }
    if a.2 <= 0.001 { return (d, r, w); }
    (mz(a.0, d, w), a.1 + (r - a.1) * w, a.2 + (1.0 - a.2) * w)
}
/// la pose de brazos, piernas y torso de un luchador en este cuadro (la guardia de siempre y lo de cada ataque)
fn pose_jb(g: Option<&Golpe>, mio: bool, t: f32, ko: f32, fin: Option<(bool, f32)>, vivo: bool) -> PoseJb {
    let fz = if mio { 0.0 } else { 1.7 }; let b = 0.05 * (t * 2.4 + fz).sin();
    // (la guardia: los puños delante de la cara, el de adelante más lejos; aparece al empezar)
    let gu = suave(t / 0.7);
    let mut p = PoseJb { md: ([-0.38, -0.2 + b, 0.8], 0.6, gu), mi: ([-0.3, -0.1 + b, 0.85], 0.7, gu), torso: -0.15 * gu, ..Default::default() };
    if let Some(g) = g {
        let gt = g.t;
        if g.mio == mio {
            // (el que ataca) la carga de la ulti: abierto de piernas, puños abajo temblando y después los brazos arriba
            if g.ulti && gt < 1.85 {
                let f = suave(vent(gt, 0.1, 0.5)) * (1.0 - suave(vent(gt, 1.6, 1.85))); let tr = 0.05 * (gt * 43.0).sin() * f; let up = suave(vent(gt, 1.05, 1.4));
                let d = mz([0.5, -0.85 + tr, 0.15], [0.35, 1.0, 0.2], up);
                p.md = mezc(p.md, d, 0.95, f); p.mi = mezc(p.mi, d, 0.95, f); p.abrir = f;
                p.pecho += (0.25 * (1.0 - up) - 0.3 * up) * f; p.torso *= 1.0 - f;
            }
            match g.m.v {
                Verbo::Golpe | Verbo::Corte => {
                    let barr = g.ulti; let (w0, w1) = if barr { (g.hit - 1.6, g.hit - 1.3) } else { (g.hit - 0.55, g.hit - 0.22) };
                    let f1 = sale(vent(gt, w0, w1)); let f2 = entra(vent(gt, w1, w1 + if barr { 0.12 } else { 0.2 })); let f3 = sale(vent(gt, g.hit + 0.2, g.hit + 0.6));
                    let w = f1 * (1.0 - f3);
                    if g.m.v == Verbo::Corte {
                        // (el tajo: el brazo arriba atrás y barre en diagonal cruzando el cuerpo)
                        p.md = mezc(p.md, mz([0.45, 0.9, -0.35], [-0.8, -0.45, 0.55], f2), 0.97, w);
                        p.mi = mezc(p.mi, mz([0.55, -0.25, -0.1], [0.7, -0.05, 0.3], f2), 0.85, w);
                        p.torso += (-0.55 * (1.0 - f2) + 0.65 * f2) * w; p.pecho += (-0.1 * (1.0 - f2) + 0.3 * f2) * w;
                    } else if g.i == 1 && !barr {
                        // (la patada: la rodilla arriba, el pie lejos al frente y los brazos abiertos para el equilibrio)
                        p.pie = (mz([0.05, -0.55, 0.55], [0.0, -0.1, 1.0], f2), 0.72 + 0.26 * f2, w);
                        p.md = mezc(p.md, [0.8, -0.15, -0.25], 0.85, w); p.mi = mezc(p.mi, [0.75, 0.1, 0.3], 0.85, w);
                        p.pecho -= 0.3 * f2 * w; p.torso *= 1.0 - w;
                    } else if barr && gt > w1 && gt < g.hit - 0.05 {
                        // (la ráfaga de la ulti: un brazo y el otro, rápido)
                        let c = (gt - w1) * 11.0; let (a, o) = ((c * PI).sin().abs(), (c * PI + PI * 0.5).sin().abs());
                        let (atras, pega) = ([0.25, -0.35, 0.05], [-0.15, 0.1, 1.0]);
                        p.md = (mz(atras, pega, a), 0.55 + 0.45 * a, 1.0); p.mi = (mz(atras, pega, o), 0.55 + 0.45 * o, 1.0);
                        p.torso = 0.35 * (a - o); p.pecho = 0.2; p.abrir = 0.6;
                    } else {
                        // (la piña: atrás con el torso girado y adelante con todo; en la ulti termina con un gancho arriba)
                        let pega = if barr { [-0.1, 0.55, 0.85] } else { [-0.18, 0.08, 1.0] };
                        p.md = mezc(p.md, mz([0.3, -0.35, -0.5], pega, f2), 0.72 + 0.28 * f2, w); p.mi = mezc(p.mi, [-0.3, -0.3, 0.45], 0.5, w * f2);
                        p.torso += (-0.45 * (1.0 - f2) + 0.55 * f2) * w; p.pecho += (0.18 * f2 - if barr { 0.25 * f2 } else { 0.0 }) * w;
                    }
                }
                Verbo::Escudo | Verbo::Curar => {
                    let f = suave(vent(gt, g.vs, g.vs + 0.3)) * (1.0 - suave(vent(gt, g.dur - 0.45, g.dur)));
                    if g.m.v == Verbo::Escudo { p.md = mezc(p.md, [-0.75, 0.32, 0.6], 0.6, f); p.mi = mezc(p.mi, [-0.75, 0.45, 0.55], 0.6, f); p.pecho += 0.15 * f; }
                    else { p.md = mezc(p.md, [0.45, 1.0, 0.1], 0.97, f); p.mi = mezc(p.mi, [0.45, 1.0, 0.1], 0.97, f); p.pecho -= 0.25 * f; p.torso *= 1.0 - f; }
                }
                Verbo::Grito => {
                    let f = suave(vent(gt, g.hit - 0.6, g.hit - 0.45)) * (1.0 - suave(vent(gt, g.hit + 0.1, g.hit + 0.5)));
                    p.md = mezc(p.md, [0.85, -0.1, -0.4], 0.95, f); p.mi = mezc(p.mi, [0.85, -0.1, -0.4], 0.95, f);
                    p.pecho -= 0.4 * f; p.torso *= 1.0 - f; p.abrir = p.abrir.max(0.8 * f);
                }
                Verbo::Dominio | Verbo::Lluvia | Verbo::Vortice | Verbo::Portal | Verbo::Invocar | Verbo::Explosion => {
                    // (los brazos arriba juntando poder y el golpe abajo en el impacto)
                    let v0 = g.vs.min(g.hit - 0.45).max(0.0);
                    let f = suave(vent(gt, v0, v0 + 0.3)) * (1.0 - suave(vent(gt, g.hit + 0.4, g.hit + 0.9))); let sl = sale(vent(gt, g.hit - 0.12, g.hit + 0.04));
                    let d = mz([0.3, 1.0, 0.15], [-0.1, -0.35, 1.0], sl);
                    p.md = mezc(p.md, d, 0.97, f); p.mi = mezc(p.mi, d, 0.97, f);
                    p.pecho += (-0.2 * (1.0 - sl) + 0.4 * sl) * f; p.torso *= 1.0 - f; p.abrir = p.abrir.max(0.6 * f);
                }
                _ => {
                    // (los tiros: cargan en la cadera y empujan las dos manos al frente; el rayo las deja hasta que termina)
                    let ln = g.hit - match g.m.v { Verbo::Proyectil => if g.ulti { 0.9 } else if g.i == 2 { 0.55 } else { 0.42 }, Verbo::Rayo => if g.ulti { 0.9 } else { 0.35 }, Verbo::Onda => if g.ulti { 0.9 } else { 0.5 }, _ => 0.3 };
                    let f1 = sale(vent(gt, ln - 0.35, ln)); let th = gt - ln;
                    let (cd, ci) = ([0.35, -0.75, -0.1], [-0.95, -0.6, 0.3]);
                    if th < 0.0 { p.md = mezc(p.md, cd, 0.7, f1); p.mi = mezc(p.mi, ci, 0.8, f1); p.torso -= 0.5 * f1; p.pecho += 0.12 * f1; }
                    else {
                        let r = if g.m.v == Verbo::Rayo { 1.0 - suave(vent(gt, g.hit + 0.3, g.hit + 0.8)) } else { (-3.0 * (th - 0.3).max(0.0)).exp() };
                        let e = sale(th / 0.08);
                        p.md = mezc(p.md, mz(cd, [-0.12, 0.05, 1.0], e), 0.75 + 0.25 * e, r); p.mi = mezc(p.mi, mz(ci, [-0.12, 0.1, 1.0], e), 0.8 + 0.2 * e, r);
                        p.torso += (-0.5 * (1.0 - e) + 0.12 * e) * r; p.pecho += 0.22 * e * r; p.abrir = p.abrir.max(0.4 * r);
                    }
                }
            }
        } else if !matches!(g.m.v, Verbo::Escudo | Verbo::Curar) {
            // (el que recibe: se cubre justo antes y después sale despedido con los brazos y una pierna al aire)
            let th = gt - g.hit;
            if g.m.v == Verbo::Vortice && gt > g.vs && th < 0.0 { let f = suave(vent(gt, g.vs, g.vs + 0.4)); let s = (gt * 9.0).sin();
                p.md = mezc(p.md, [0.7, 0.5 + 0.3 * s, -0.2], 0.95, f); p.mi = mezc(p.mi, [0.7, 0.5 - 0.3 * s, -0.2], 0.95, f); p.pie = ([0.1, -0.7, 0.4 + 0.3 * s], 0.75, 0.6 * f); }
            else if th < 0.0 { let f = suave(vent(gt, g.hit - 0.35, g.hit - 0.08)); p.md = mezc(p.md, [-0.7, 0.32, 0.6], 0.6, f); p.mi = mezc(p.mi, [-0.7, 0.45, 0.55], 0.6, f); p.pecho += 0.12 * f; }
            else { let r = ((-4.0 * th).exp() * (1.0 - (-30.0 * th).exp()) * 1.5).min(1.0) * g.k.sqrt().clamp(0.6, 1.2).min(1.0);
                p.md = mezc(p.md, [0.6, 0.7, -0.5], 0.95, r); p.mi = mezc(p.mi, [0.65, 0.55, -0.45], 0.95, r);
                p.pecho -= 0.5 * r; p.torso += 0.25 * r * (th * 18.0).sin(); p.pie = ([0.05, -0.7, 0.45], 0.75, 0.7 * r); }
        }
    }
    // (caído: los brazos abiertos y flojos; el que ganó festeja con el puño arriba y la otra mano en la cintura)
    if ko > 0.0 { let f = sale(ko); p.md = mezc(p.md, [0.95, 0.2, 0.0], 0.95, f); p.mi = mezc(p.mi, [0.95, 0.1, 0.1], 0.95, f); p.pecho *= 1.0 - f; p.torso *= 1.0 - f; p.pie.2 *= 1.0 - f; p.abrir *= 1.0 - f; }
    if let Some((gane, tf)) = fin { if gane == mio && vivo { let s = (tf * 5.0).sin().abs(); let f = suave(tf / 0.4);
        p.md = mezc(p.md, [0.12, 1.0, 0.1], 0.6 + 0.38 * s, f); p.mi = mezc(p.mi, [0.65, -0.9, -0.25], 0.6, f); p.pecho = -0.15 * f; p.torso = 0.0; p.pie.2 = 0.0; } }
    p
}
/// pone la pose sobre la animación recién hecha (en el espacio del personaje: x a la izquierda, z adelante); devuelve
/// cuánto hay que bajar el cuerpo para que las piernas abiertas sigan en el piso
pub(crate) fn posar_jb(pj: &mut personaje::Personaje, p: &PoseJb) -> f32 {
    use super::jugabilidad::{girar_mundo, ik2, pos_de};
    let up = [0.0, 1.0, 0.0]; let x = [1.0, 0.0, 0.0];
    if p.torso.abs() > 1e-3 { girar_mundo(pj, pj.indice("Spine1"), up, p.torso * 0.55); girar_mundo(pj, pj.indice("Spine2"), up, p.torso * 0.45); }
    if p.pecho.abs() > 1e-3 { girar_mundo(pj, pj.indice("Spine1"), x, p.pecho * 0.5); girar_mundo(pj, pj.indice("Spine2"), x, p.pecho * 0.5); }
    pj.rehacer_matrices();
    let cadena = |pj: &personaje::Personaje, n: [&str; 3]| -> Option<([Option<usize>; 3], V3, V3, f32)> {
        let (a, b, c) = (pj.indice(n[0])?, pj.indice(n[1])?, pj.indice(n[2])?);
        let (pa, pb, pc) = (pos_de(&pj.mundo(a)), pos_de(&pj.mundo(b)), pos_de(&pj.mundo(c)));
        Some(([Some(a), Some(b), Some(c)], pa, pc, lg(sb(pb, pa)) + lg(sb(pc, pb))))
    };
    // (las piernas: abiertas, con las rodillas dobladas, y la patada del pie derecho)
    let mut baja = 0.0;
    if p.abrir > 0.01 || p.pie.2 > 0.01 {
        let ll = cadena(pj, ["RightUpLeg", "RightLeg", "RightFoot"]).map(|c| c.3).unwrap_or(0.9);
        baja = 0.09 * ll * sat(p.abrir);
        for der in [true, false] {
            let Some((ix, h, cur, largo)) = cadena(pj, if der { ["RightUpLeg", "RightLeg", "RightFoot"] } else { ["LeftUpLeg", "LeftLeg", "LeftFoot"] }) else { continue };
            let lado = if der { -1.0 } else { 1.0 };
            let mut t = [cur[0] + lado * 0.16 * largo * sat(p.abrir), cur[1] + baja, cur[2]];
            if der && p.pie.2 > 0.01 { let (d, r, w) = p.pie; let pt = ad(h, ml(nm([-d[0], d[1], d[2]]), largo * r)); t = mz(t, pt, sat(w)); }
            ik2(pj, ix[0], ix[1], ix[2], t, [0.0, 0.0, 1.0], None);
        }
    }
    // (los brazos: hombro + dirección · largo del brazo · alcance, desde donde los dejó la animación)
    for der in [true, false] {
        let (d, r, w) = if der { p.md } else { p.mi }; if w <= 0.01 { continue; }
        let Some((ix, h, cur, largo)) = cadena(pj, if der { ["RightArm", "RightForeArm", "RightHand"] } else { ["LeftArm", "LeftForeArm", "LeftHand"] }) else { continue };
        let t = ad(h, ml(nm([if der { -d[0] } else { d[0] }, d[1], d[2]]), largo * r));
        ik2(pj, ix[0], ix[1], ix[2], mz(cur, t, w.min(1.0)), if der { [-1.0, -0.7, -0.35] } else { [1.0, -0.7, -0.35] }, None);
    }
    pj.rehacer_matrices();
    baja
}
