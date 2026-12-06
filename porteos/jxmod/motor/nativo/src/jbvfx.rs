//! Los efectos con forma de la pelea de JBuddys (skill game-vfx, nativo/vfx/golpe_jbuddy.json): en vez de humo y puntos
//! borrosos, formas 3D hechas con código que se dibujan planas y brillantes, como los efectos de anime: la medialuna del
//! corte, la corona de púas que sale del piso, la esfera que revienta, los anillos, el tornado y la columna. Cada forma va
//! de a dos capas (el borde del color y el centro blanco), de colores llenos (sumados se lavaban contra la nieve) y se anima
//! a 24 cuadros por segundo, con el brillo bajando a saltos (como dibujado a mano). Se suben una vez al motor (mallas y
//! materiales sin luz) y se dibujan como ítems.
use super::*;
use jxjuego::geo::Geo;
use jxmotor::escena::{Cabecera, Escena, ItemDin, Mat};
use std::cell::{Cell, RefCell};
use std::f32::consts::{PI, TAU};

type V3 = [f32; 3];
const ID: i64 = -9_800_000;

/// las formas (el número es su malla)
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Forma { Esfera = 0, Puas, Anillo, AnilloC, Corte, CorteC, Corona, CoronaC, Tornado, Muro }
const N_FORMAS: usize = 10;
/// los colores: 12 tonos fuertes, el blanco y el negro (el negro no se suma: tapa, para las púas de los cuadros de impacto)
const N_COL: usize = 14;
const BLANCO: usize = 12;
pub const NEGRO: usize = 13;
/// cuánto brillan los tres saltos
const NIVELES: [f32; 3] = [0.95, 0.7, 0.38];

#[derive(Clone)]
struct Vfx { f: Forma, col: usize, t: f32, dur: f32, p: V3, v: V3, q: [f32; 4], e0: V3, e1: V3, giro: f32, curva: u8, nivel: usize }

thread_local! {
    static LISTA: RefCell<Vec<Vfx>> = const { RefCell::new(Vec::new()) };
    static SUBIDO: Cell<bool> = const { Cell::new(false) };
}

fn paleta(i: usize) -> V3 {
    match i { BLANCO => [1.0; 3], NEGRO => [0.0; 3], _ => {
        let h = i as f32 / 12.0 * 6.0; let x = 1.0 - (h % 2.0 - 1.0).abs(); let (s, v) = (0.88, 1.0); let c = v * s; let m = v - c;
        let (r, g, b) = match h as u32 { 0 => (c, x * c, 0.0), 1 => (x * c, c, 0.0), 2 => (0.0, c, x * c), 3 => (0.0, x * c, c), 4 => (x * c, 0.0, c), _ => (c, 0.0, x * c) };
        [r + m, g + m, b + m] } }
}
/// el color de la paleta más parecido (los casi blancos, blanco; los muy oscuros, el tono que tengan, más fuerte)
pub fn color(c: V3) -> usize {
    let (mx, mn) = (c[0].max(c[1]).max(c[2]), c[0].min(c[1]).min(c[2]));
    if mn > 0.82 || mx - mn < 0.08 && mx > 0.6 { return BLANCO; }
    if mx < 0.04 { return NEGRO; }
    let c = [c[0] / mx, c[1] / mx, c[2] / mx];
    (0..12).min_by(|&a, &b| { let d = |i: usize| { let p = paleta(i); (p[0] - c[0]).powi(2) + (p[1] - c[1]).powi(2) + (p[2] - c[2]).powi(2) }; d(a).total_cmp(&d(b)) }).unwrap_or(0)
}

// ———————————————————————— las mallas ————————————————————————
fn v(g: &mut Geo, p: V3) -> u32 { g.p.extend(p.map(|x| x as f64)); g.n.extend([0.0, 1.0, 0.0]); g.u.extend([0.0, 0.0]); (g.p.len() / 3 - 1) as u32 }
/// un triángulo de los dos lados (las formas planas se ven de atrás también)
fn t2(g: &mut Geo, a: u32, b: u32, c: u32) { g.s[0].extend([a, b, c, a, c, b]); }
fn hsh(i: u32) -> f32 { let x = i.wrapping_mul(2_654_435_761) ^ 0x9e37_79b9; ((x.wrapping_mul(0x85eb_ca6b) >> 9) & 0xffff) as f32 / 65535.0 }
fn esfera() -> Geo {
    let mut g = Geo::nueva(); g.parte(); let (nu, nv) = (16u32, 10u32);
    for j in 0..=nv { let fi = PI * j as f32 / nv as f32; for i in 0..=nu { let a = TAU * i as f32 / nu as f32; v(&mut g, [fi.sin() * a.cos(), fi.cos(), fi.sin() * a.sin()]); } }
    for j in 0..nv { for i in 0..nu { let a = j * (nu + 1) + i; let b = a + nu + 1; t2(&mut g, a, b, a + 1); t2(&mut g, a + 1, b, b + 1); } }
    g
}
fn puas() -> Geo {
    let mut g = Geo::nueva(); g.parte(); let n = 14;
    for k in 0..n {
        // (direcciones repartidas en la esfera —espiral de Fibonacci— y largos distintos, para que no sea un erizo prolijo)
        let y = 1.0 - 2.0 * (k as f32 + 0.5) / n as f32; let r = (1.0 - y * y).sqrt(); let a = k as f32 * 2.399_963; let d = [r * a.cos(), y, r * a.sin()];
        let u = if d[1].abs() < 0.9 { [0.0, 1.0, 0.0] } else { [1.0, 0.0, 0.0] }; let x = nz(cz(u, d)); let z = cz(d, x); let l = 0.6 + 0.4 * hsh(k); let w = 0.09;
        let base: Vec<u32> = (0..3).map(|j| { let b = TAU * j as f32 / 3.0; let (s, c) = b.sin_cos(); v(&mut g, [(x[0] * c + z[0] * s) * w + d[0] * 0.05, (x[1] * c + z[1] * s) * w + d[1] * 0.05, (x[2] * c + z[2] * s) * w + d[2] * 0.05]) }).collect();
        let tip = v(&mut g, [d[0] * l, d[1] * l, d[2] * l]);
        for j in 0..3 { t2(&mut g, base[j], base[(j + 1) % 3], tip); }
    }
    g
}
fn anillo(r0: f32, r1: f32) -> Geo {
    let mut g = Geo::nueva(); g.parte(); let n = 40u32;
    for i in 0..=n { let a = TAU * i as f32 / n as f32; let (s, c) = a.sin_cos(); v(&mut g, [c * r0, 0.0, s * r0]); v(&mut g, [c * r1, 0.0, s * r1]); }
    for i in 0..n { let a = i * 2; t2(&mut g, a, a + 1, a + 3); t2(&mut g, a, a + 3, a + 2); }
    g
}
/// la medialuna: un arco de 200° en el plano XZ con la punta de adelante (ángulo +) gruesa y la cola finita
fn corte(radio: f32, ancho: f32) -> Geo {
    let mut g = Geo::nueva(); g.parte(); let n = 36u32; let (a0, a1) = (-1.75f32, 1.75f32);
    for i in 0..=n { let f = i as f32 / n as f32; let a = a0 + (a1 - a0) * f; let w = ancho * (PI * f.powf(0.7)).sin().max(0.0); let (s, c) = a.sin_cos();
        v(&mut g, [c * radio, 0.0, s * radio]); v(&mut g, [c * (radio - w), 0.0, s * (radio - w)]); }
    for i in 0..n { let a = i * 2; t2(&mut g, a, a + 1, a + 3); t2(&mut g, a, a + 3, a + 2); }
    g
}
/// la corona: púas que salen del piso en ronda, inclinadas para afuera, de alturas distintas
fn corona(ancho: f32, alto: f32) -> Geo {
    let mut g = Geo::nueva(); g.parte(); let n = 11u32;
    for k in 0..n {
        let a = TAU * k as f32 / n as f32 + 0.25 * (hsh(k + 40) - 0.5); let (s, c) = a.sin_cos(); let h = alto * (0.6 + 0.5 * hsh(k + 7)); let tg = [-s, 0.0, c];
        let b = [c, 0.0, s]; let p0 = v(&mut g, [b[0] + tg[0] * ancho, 0.0, b[2] + tg[2] * ancho]); let p1 = v(&mut g, [b[0] - tg[0] * ancho, 0.0, b[2] - tg[2] * ancho]);
        let p2 = v(&mut g, [b[0] * (1.0 - ancho * 0.7), 0.0, b[2] * (1.0 - ancho * 0.7)]); let tip = v(&mut g, [b[0] * (1.0 + 0.35 * h), h, b[2] * (1.0 + 0.35 * h)]);
        t2(&mut g, p0, p1, tip); t2(&mut g, p1, p2, tip); t2(&mut g, p2, p0, tip);
    }
    g
}
/// el tornado: una cinta en espiral que se abre hacia arriba (2,3 vueltas)
fn tornado() -> Geo {
    let mut g = Geo::nueva(); g.parte(); let n = 64u32;
    for i in 0..=n { let s = i as f32 / n as f32; let a = s * 2.3 * TAU; let r = 0.3 + 0.7 * s; let hw = 0.13 * (PI * s).sin().sqrt() + 0.015; let (sn, cs) = a.sin_cos();
        v(&mut g, [cs * r, s - hw, sn * r]); v(&mut g, [cs * r, s + hw, sn * r]); }
    for i in 0..n { let a = i * 2; t2(&mut g, a, a + 1, a + 3); t2(&mut g, a, a + 3, a + 2); }
    g
}
fn muro() -> Geo {
    let mut g = Geo::nueva(); g.parte(); let n = 32u32;
    for i in 0..=n { let a = TAU * i as f32 / n as f32; let (s, c) = a.sin_cos(); v(&mut g, [c, 0.0, s]); v(&mut g, [c, 1.0, s]); }
    for i in 0..n { let a = i * 2; t2(&mut g, a, a + 1, a + 3); t2(&mut g, a, a + 3, a + 2); }
    g
}
fn cz(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn nz(a: V3) -> V3 { let l = (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).sqrt().max(1e-6); [a[0] / l, a[1] / l, a[2] / l] }

/// sube las mallas y los materiales (una vez por motor: lo llama la pelea cuando arma sus props)
pub unsafe fn subir(m: &mut Motor3d) {
    let geos = [esfera(), puas(), anillo(0.72, 1.0), anillo(0.82, 0.92), corte(1.0, 0.42), corte(0.96, 0.15), corona(0.18, 1.0), corona(0.07, 0.85), tornado(), muro()];
    let mut datos = vec![]; let mallas: Vec<_> = geos.iter().enumerate().map(|(i, g)| g.malla(ID - i as i64, &mut datos)).collect();
    let mut mats = vec![];
    for c in 0..N_COL { for (k, al) in NIVELES.iter().enumerate() {
        let p = paleta(c); let negro = c == NEGRO;
        mats.push(Mat { ti: [0.0; 12], pbr: [0.85, 0.0, 0.04], fol: 0, id: mat_id(c, k), t2: -1, terr: None, c: [p[0], p[1], p[2], *al], st: [1.0, 1.0, 0.0, 0.0], t: -1,
            blend: 1, cut: 0, unlit: 1, add: 0, agua: 0, em: if negro { [0.0; 3] } else { p } });
    } }
    let cab = Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas, mats, texs: vec![], lms: vec![], items: vec![], agua: None, cielo: None };
    SUBIDO.with(|s| s.set(m.cargar(&Escena { c: cab, datos }).is_ok()));
}
fn mat_id(c: usize, k: usize) -> i64 { ID - 100 - (c * 3 + k) as i64 }
fn ni(f: Forma) -> u32 { match f { Forma::Esfera => 16 * 10 * 12, Forma::Puas => 14 * 18, Forma::Anillo | Forma::AnilloC => 40 * 12, Forma::Corte | Forma::CorteC => 36 * 12, Forma::Corona | Forma::CoronaC => 11 * 18, Forma::Tornado => 64 * 12, Forma::Muro => 32 * 12 } }

// ———————————————————————— poner, mover, dibujar ————————————————————————
/// una forma: dónde, girada cómo (cuaternión), de qué tamaño a qué tamaño (por eje), cuánto dura, si gira sobre su eje Y
/// (rad/s), la curva (0 sale rápido y frena, 1 sube del piso, se queda y se hunde, 2 pareja) y desde qué brillo arranca
#[allow(clippy::too_many_arguments)]
pub fn pon(f: Forma, c: V3, p: V3, q: [f32; 4], e0: V3, e1: V3, dur: f32, giro: f32, curva: u8, nivel: usize) {
    pon_col(f, color(c), p, q, e0, e1, dur, giro, curva, nivel);
}
#[allow(clippy::too_many_arguments)]
pub fn pon_col(f: Forma, col: usize, p: V3, q: [f32; 4], e0: V3, e1: V3, dur: f32, giro: f32, curva: u8, nivel: usize) {
    if !SUBIDO.with(|s| s.get()) { return; }
    LISTA.with(|l| { let mut l = l.borrow_mut(); if l.len() < 160 { l.push(Vfx { f, col, t: 0.0, dur: dur.max(0.05), p, v: [0.0; 3], q, e0, e1, giro, curva, nivel: nivel.min(2) }); } });
}
pub fn paso(dt: f32) { LISTA.with(|l| { let mut l = l.borrow_mut(); for x in l.iter_mut() { x.t += dt; for a in 0..3 { x.p[a] += x.v[a] * dt; } } l.retain(|x| x.t < x.dur); }); }
/// la última que se puso viaja a esa velocidad (los aros que salen por un rayo)
pub fn mover_ultima(v: V3) { LISTA.with(|l| if let Some(x) = l.borrow_mut().last_mut() { x.v = v; }); }
pub fn limpiar() { LISTA.with(|l| l.borrow_mut().clear()); }
/// el motor se armó de nuevo (otro mapa): hay que volver a subir
pub fn olvidar() { SUBIDO.with(|s| s.set(false)); limpiar(); }

fn sale(x: f32) -> f32 { let x = x.clamp(0.0, 1.0); 1.0 - (1.0 - x).powi(3) }
fn qm(a: [f32; 4], b: [f32; 4]) -> [f32; 4] {
    [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
}
pub fn items(items: &mut Vec<ItemDin>) {
    LISTA.with(|l| for x in l.borrow().iter() {
        // (a 24 cuadros por segundo, como dibujado; el brillo baja a saltos)
        let tq = (x.t * 24.0).floor() / 24.0; let f = (tq / x.dur).clamp(0.0, 1.0);
        let k = match x.curva { 0 => sale(f), 1 => 1.0, _ => f };
        let mut e = [0, 1, 2].map(|a| x.e0[a] + (x.e1[a] - x.e0[a]) * k);
        if x.curva == 1 { let h = if f < 0.16 { sale(f / 0.16) } else if f > 0.7 { 1.0 - ((f - 0.7) / 0.3).powi(2) } else { 1.0 }; e[1] *= h.max(0.0); }
        let nivel = x.nivel + (f > 0.5) as usize + (f > 0.78) as usize; if nivel > 2 || e[0].abs() + e[1].abs() + e[2].abs() < 1e-3 { continue; }
        let (s, c) = (x.giro * x.t * 0.5).sin_cos(); let q = qm(x.q, [0.0, s, 0.0, c]);
        let mm = mapa::trs(x.p, q, e); let r = e[0].abs().max(e[1].abs()).max(e[2].abs());
        items.push(ItemDin { m: ID - x.f as i64, s0: 0, sn: ni(x.f), mat: mat_id(x.col, nivel), mm, esf: [x.p[0], x.p[1], x.p[2], r * 1.3 + 0.3], fl: 1, h: vec![] });
    });
}

// ———————————————————————— orientaciones ————————————————————————
/// el giro que lleva el eje Y a `y` (lo demás, como venga)
pub fn q_arriba(y: V3) -> [f32; 4] {
    let y = nz(y); let d = y[1].clamp(-1.0, 1.0);
    if d > 0.9999 { return [0.0, 0.0, 0.0, 1.0]; } if d < -0.9999 { return [1.0, 0.0, 0.0, 0.0]; }
    let ax = nz([y[2], 0.0, -y[0]]); let a = d.acos(); let s = (a * 0.5).sin(); [ax[0] * s, ax[1] * s, ax[2] * s, (a * 0.5).cos()]
}
/// el giro de los ejes (x, y = el de arriba, z = x × y) a un cuaternión (x e y tienen que ser perpendiculares)
pub fn q_ejes(x: V3, y: V3) -> [f32; 4] {
    let (x, y) = (nz(x), nz(y)); let z = cz(x, y);
    let (m00, m11, m22) = (x[0], y[1], z[2]); let tr = m00 + m11 + m22;
    let (m01, m02, m10, m12, m20, m21) = (y[0], z[0], x[1], z[1], x[2], y[2]);
    if tr > 0.0 { let s = (tr + 1.0).sqrt() * 2.0; [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, 0.25 * s] }
    else if m00 > m11 && m00 > m22 { let s = (1.0 + m00 - m11 - m22).sqrt() * 2.0; [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s] }
    else if m11 > m22 { let s = (1.0 + m11 - m00 - m22).sqrt() * 2.0; [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s] }
    else { let s = (1.0 + m22 - m00 - m11).sqrt() * 2.0; [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s] }
}
