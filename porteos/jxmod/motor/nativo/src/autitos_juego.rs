//! Los autitos chocones de la zona Social del lobby (la pista la arma lobby_mapa.rs: piso, baranda, techo con la red de
//! luces). Los 20 autitos son de verdad: están estacionados contra las barandas mirando al medio, te subís a uno libre
//! (caminando hasta él, o con «Autitos» en la entrada te toca el libre más cerca) y vas sentado con las manos en el
//! volante. La malla es propia y se arma acá una vez: paragolpes de goma, carrocería redonda pintada (10 colores), capó,
//! franja, asiento de cuero, volante, faros, luces de atrás y el palo cromado que toca el techo (con chispas).
//! Se maneja con la palanca: adelante/atrás acelera y frena, a los costados gira (en el lugar también, como los de
//! verdad). Los choques son de goma: rebotan, hacen girar según cómo pegás y te dejan patinando un ratito; cuentan los
//! que le das a otro jugador. Cada golpe lo achata un poco (más cuanto más fuerte): golpeado echa humo y entre los 20 y
//! los 30 golpes se rompe del todo y el que va arriba se muere; queda roto un rato y después vuelve arreglado a su lugar.
//! La vuelta dura 5 minutos; al bajarte el autito vuelve solo a su lugar.
//! Por la red, con la sala del lobby: «chqa» mi autito (5 veces por segundo: cuál, rumbo, giro y choques; o que me bajé)
//! y «chqb» un choque (el empujón y el giro, lo aplica el chocado).
use super::*;
use super::lobby_mapa as lm;
use jxjuego::vista;
use jxmotor::escena::ItemDin;
use personajes::accesorio::{self, MatI};
use serde_json::{json, Value};
use std::f32::consts::{FRAC_PI_2, PI, TAU};

const Z: usize = 2;
/// la pista (centro y medio largo/ancho en la zona), el piso, el radio de un autito y la vuelta
const PU: f32 = -70.0; const PV: f32 = 322.0; const PHU: f32 = 20.0; const PHV: f32 = 11.0; const PISO: f32 = 0.07;
/// el autito para chocar: dos bolas de radio RB, OFF adelante y atrás del centro (cubren el paragolpes de goma: 1,17 de ancho
/// y 1,37 de largo, la mitad)
const RB: f32 = 1.15; const OFF: f32 = 0.24;
fn bolas(u: f32, v: f32, ang: f32) -> [[f32; 2]; 2] { let (s, c) = ang.sin_cos(); [[u + s * OFF, v + c * OFF], [u - s * OFF, v - c * OFF]] }
const VUELTA: f32 = 300.0; pub const N_AUTOS: usize = 20;
/// los ids de la malla en el motor (mallas base−i, materiales base−300−i)
const ID_AUTO: i64 = -9_400_000;
/// los colores de la pintura
const PINTURA: [[f32; 3]; 10] = [[0.85, 0.06, 0.08], [0.08, 0.28, 0.92], [1.0, 0.76, 0.04], [0.08, 0.68, 0.22], [1.0, 0.4, 0.04],
    [1.0, 0.32, 0.62], [0.48, 0.18, 0.86], [0.18, 0.72, 1.0], [0.95, 0.95, 0.97], [0.06, 0.06, 0.07]];
const NOMBRE_COLOR: [&str; 10] = ["rojo", "azul", "amarillo", "verde", "naranja", "rosa", "violeta", "celeste", "blanco", "negro"];
/// dónde va sentado (la cadera, en el espacio del autito) y la punta del palo
const CADERA: [f32; 3] = [0.0, 0.72, -0.28]; const PUNTA: [f32; 3] = [0.0, 5.3, -0.88];

/// dónde se estaciona cada uno (u, v, rumbo): 8 contra cada baranda larga y 2 en cada corta (en la de la entrada,
/// dejando el paso libre), mirando al medio
pub fn plaza(k: usize) -> (f32, f32, f32) {
    match k {
        0..=7 => (PU - 17.0 + k as f32 * (34.0 / 7.0), PV - PHV + 1.7, 0.0),
        8..=15 => (PU - 17.0 + (k - 8) as f32 * (34.0 / 7.0), PV + PHV - 1.7, PI),
        16 | 17 => (PU - PHU + 1.7, PV + if k == 16 { -3.5 } else { 3.5 }, FRAC_PI_2),
        _ => (PU + PHU - 1.7, PV + if k == 18 { -7.0 } else { 7.0 }, -FRAC_PI_2),
    }
}
fn zrot() -> f32 { lm::ZONAS[Z].1.to_radians() }
fn dif(a: f32, b: f32) -> f32 { let mut d = (b - a) % TAU; if d > PI { d -= TAU; } if d < -PI { d += TAU; } d }

/// un autito: quién lo maneja (vacío: libre), cuándo lo vi, el rumbo y el giro que llegan, sus choques, volviendo a su lugar
/// (desde dónde y cuándo), dónde se dibuja, la próxima chispa y el golpe (para el rebote)
#[derive(Clone, Default)]
pub struct Coche { pub chofer: String, visto: f32, a_red: f32, w_red: f32, pub n: u32, vuelve: Option<(f32, f32, f32, f32)>, pub u: f32, pub v: f32, pub ang: f32, chispa: f32, golpe: f32, pub dano: f32, roto: Option<f32>, humo: f32 }
/// el mío mientras manejo
#[derive(Clone, Default)]
pub struct Auto { pub k: usize, pub u: f32, pub v: f32, pub ang: f32, pub vu: f32, pub vv: f32, pub w: f32, pub t: f32, pub choques: u32, cd: f32, desliz: f32, vf_ant: f32, incl: [f32; 2], incl_v: [f32; 2], env: f32, aviso30: bool, pub dano: f32, aviso_d: u8 }

#[derive(Default)]
pub struct Autitos {
    pub coches: Vec<Coche>, pub auto: Option<Auto>, stick: [f32; 2], antes: Option<(u8, f32)>,
    /// la malla subida al motor (partes) y las chispas (lugar, velocidad, vida, material)
    malla: Option<Vec<(i64, u32, u32, i64)>>, chispas: Vec<([f32; 3], [f32; 3], f32, i64)>,
    /// el humo de los autitos golpeados (lugar, velocidad, vida, tamaño)
    humo: Vec<([f32; 3], [f32; 3], f32, f32)>,
    /// el «¡PUM!» en pantalla, el autito libre de al lado y el reloj
    pum: f32, pub cerca: Option<usize>, t: f32,
}

// ——— la malla (en el espacio del autito: x al costado, y arriba, z adelante; el piso en y = 0) ———
fn sub(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn cruz(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn pto(a: [f32; 3], b: [f32; 3]) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
fn nrm(a: [f32; 3]) -> [f32; 3] { let l = pto(a, a).sqrt(); if l < 1e-9 { [0.0, 1.0, 0.0] } else { [a[0] / l, a[1] / l, a[2] / l] } }
fn base_de(eje: [f32; 3]) -> ([f32; 3], [f32; 3]) { let a = nrm(eje); let up = if a[1].abs() > 0.9 { [1.0, 0.0, 0.0] } else { [0.0, 1.0, 0.0] }; let e1 = nrm(cruz(a, up)); (e1, cruz(a, e1)) }
/// un anillo «cuadrado redondeado» (superelipse de grado 4) de semiejes a (x) y b (z) a la altura y
fn sq(a: f32, b: f32, y: f32, dz: f32, n: usize) -> Vec<[f32; 3]> {
    (0..n).map(|k| { let t = k as f32 / n as f32 * TAU; let (c, s) = (t.cos(), t.sin()); [a * c.signum() * c.abs().sqrt(), y, dz + b * s.signum() * s.abs().sqrt()] }).collect()
}
struct Mb { p: Vec<f32>, n: Vec<f32>, g: Vec<Vec<u32>> }
impl Mb {
    fn v(&mut self, p: [f32; 3], n: [f32; 3]) -> u32 { let i = (self.p.len() / 3) as u32; self.p.extend_from_slice(&p); self.n.extend_from_slice(&n); i }
    /// una grilla de filas × columnas (las columnas cierran en anillo si `anillo`), con las normales dadas o sacadas de los
    /// vecinos (hacia afuera de `centro`); los triángulos giran para que su cara mire para donde la normal
    fn grilla(&mut self, gr: usize, f: &[Vec<[f32; 3]>], nor: Option<&[Vec<[f32; 3]>]>, anillo: bool, centro: [f32; 3]) {
        let (nf, nc) = (f.len(), f[0].len()); if nf < 2 || nc < 2 { return; }
        let col = |j: isize| -> usize { if anillo { j.rem_euclid(nc as isize) as usize } else { j.clamp(0, nc as isize - 1) as usize } };
        let mut cr = vec![vec![[0.0f32; 3]; nc]; nf]; let mut ns = cr.clone();
        for i in 0..nf { for j in 0..nc {
            let du = sub(f[i][col(j as isize + 1)], f[i][col(j as isize - 1)]); let dv = sub(f[(i + 1).min(nf - 1)][j], f[i.saturating_sub(1)][j]);
            cr[i][j] = cruz(du, dv); ns[i][j] = match nor { Some(n) => n[i][j], None => nrm(cr[i][j]) }; } }
        let (mi, mj) = (nf / 2, nc / 2);
        let s_n = if nor.is_some() || pto(ns[mi][mj], sub(f[mi][mj], centro)) >= 0.0 { 1.0 } else { -1.0 };
        let mut sw = 0.0f32; 'b: for i in (0..nf).map(|i| (i + mi) % nf) { for j in 0..nc { let d = pto(cr[i][j], ns[i][j]) * s_n; if d.abs() > 1e-9 { sw = d; break 'b; } } }
        let id: Vec<Vec<u32>> = (0..nf).map(|i| (0..nc).map(|j| { let n = ns[i][j]; self.v(f[i][j], [n[0] * s_n, n[1] * s_n, n[2] * s_n]) }).collect()).collect();
        let jmax = if anillo { nc } else { nc - 1 };
        for i in 0..nf - 1 { for j in 0..jmax { let j1 = (j + 1) % nc; let (a, b, c, d) = (id[i][j], id[i][j1], id[i + 1][j], id[i + 1][j1]);
            if sw > 0.0 { self.g[gr].extend_from_slice(&[a, b, c, b, d, c]); } else { self.g[gr].extend_from_slice(&[a, c, b, b, c, d]); } } }
    }
    /// una tapa plana (abanico) mirando para `n`
    fn tapa(&mut self, gr: usize, an: &[[f32; 3]], n: [f32; 3]) {
        let k = an.len() as f32; let c = an.iter().fold([0.0f32; 3], |s, p| [s[0] + p[0] / k, s[1] + p[1] / k, s[2] + p[2] / k]);
        let ci = self.v(c, n); let r: Vec<u32> = an.iter().map(|p| self.v(*p, n)).collect();
        for j in 0..an.len() { let j1 = (j + 1) % an.len(); let ok = pto(cruz(sub(an[j], c), sub(an[j1], c)), n) > 0.0;
            self.g[gr].extend_from_slice(&if ok { [ci, r[j], r[j1]] } else { [ci, r[j1], r[j]] }); }
    }
    /// un tubo a lo largo de un camino cerrado: en cada punto, la normal de afuera y el eje (la sección: un círculo de radio r)
    fn tubo(&mut self, gr: usize, cam: &[[f32; 3]], fuera: &[[f32; 3]], eje: &[[f32; 3]], r: f32, m: usize) {
        let (mut f, mut nn) = (vec![], vec![]);
        for i in 0..=m { let a = i as f32 / m as f32 * TAU; let (c, s) = (a.cos(), a.sin()); let (mut fila, mut nl) = (vec![], vec![]);
            for j in 0..cam.len() { let n = [fuera[j][0] * c + eje[j][0] * s, fuera[j][1] * c + eje[j][1] * s, fuera[j][2] * c + eje[j][2] * s]; fila.push([cam[j][0] + n[0] * r, cam[j][1] + n[1] * r, cam[j][2] + n[2] * r]); nl.push(n); }
            f.push(fila); nn.push(nl); }
        self.grilla(gr, &f, Some(&nn), true, [0.0; 3]);
    }
    /// un aro (toro) de centro c, eje, radio rr y grosor r
    fn aro(&mut self, gr: usize, c: [f32; 3], eje: [f32; 3], rr: f32, r: f32) {
        let (e1, e2) = base_de(eje); let n = 28; let a = nrm(eje);
        let fuera: Vec<[f32; 3]> = (0..n).map(|k| { let t = k as f32 / n as f32 * TAU; [e1[0] * t.cos() + e2[0] * t.sin(), e1[1] * t.cos() + e2[1] * t.sin(), e1[2] * t.cos() + e2[2] * t.sin()] }).collect();
        let cam: Vec<[f32; 3]> = fuera.iter().map(|d| [c[0] + d[0] * rr, c[1] + d[1] * rr, c[2] + d[2] * rr]).collect();
        self.tubo(gr, &cam, &fuera, &vec![a; n], r, 8);
    }
    /// un cilindro de a a b (con tapas si `tapas`)
    fn cilindro(&mut self, gr: usize, a: [f32; 3], b: [f32; 3], r: f32, tapas: bool) {
        let d = nrm(sub(b, a)); let (e1, e2) = base_de(d); let n = 14;
        let anillo = |c: [f32; 3]| -> (Vec<[f32; 3]>, Vec<[f32; 3]>) { (0..n).map(|k| { let t = k as f32 / n as f32 * TAU; let q = [e1[0] * t.cos() + e2[0] * t.sin(), e1[1] * t.cos() + e2[1] * t.sin(), e1[2] * t.cos() + e2[2] * t.sin()]; ([c[0] + q[0] * r, c[1] + q[1] * r, c[2] + q[2] * r], q) }).unzip() };
        let (pa, na) = anillo(a); let (pb, nb) = anillo(b);
        self.grilla(gr, &[pa.clone(), pb.clone()], Some(&[na, nb]), true, a);
        if tapas { self.tapa(gr, &pb, d); self.tapa(gr, &pa, [-d[0], -d[1], -d[2]]); }
    }
    /// un elipsoide (o el pedazo entre las elevaciones e0 y e1)
    fn elipsoide(&mut self, gr: usize, c: [f32; 3], r: [f32; 3], e0: f32, e1: f32) {
        let (nf, nc) = (10, 28); let (mut f, mut nn) = (vec![], vec![]);
        for i in 0..=nf { let e = e0 + (e1 - e0) * i as f32 / nf as f32; let (mut fila, mut nl) = (vec![], vec![]);
            for j in 0..nc { let az = j as f32 / nc as f32 * TAU; let d = [e.cos() * az.cos(), e.sin(), e.cos() * az.sin()];
                fila.push([c[0] + r[0] * d[0], c[1] + r[1] * d[1], c[2] + r[2] * d[2]]); nl.push(nrm([d[0] / r[0], d[1] / r[1], d[2] / r[2]])); }
            f.push(fila); nn.push(nl); }
        self.grilla(gr, &f, Some(&nn), true, c);
    }
}
/// el autito: grupos 0 goma, 1 gris oscuro, 2 carrocería, 3 cuero, 4 cromo, 5 faros, 6 luces de atrás, 7 franja, y 8..17
/// los colores de la pintura (un triángulo de nada: sólo para tener su material)
fn malla_auto() -> accesorio::Desempacado {
    let mut m = Mb { p: vec![], n: vec![], g: vec![vec![]; 8 + PINTURA.len()] }; let n = 48;
    // (el paragolpes de goma, alrededor)
    let cam = sq(1.0, 1.2, 0.24, 0.0, n);
    let fuera: Vec<[f32; 3]> = (0..n).map(|j| { let t = sub(cam[(j + 1) % n], cam[(j + n - 1) % n]); nrm([t[2], 0.0, -t[0]]) }).collect();
    m.tubo(0, &cam, &fuera, &vec![[0.0, 1.0, 0.0]; n], 0.17, 10);
    // (la pollera de abajo y el piso de adentro)
    let fil: Vec<Vec<[f32; 3]>> = [(0.03f32, 0.86f32, 1.06f32), (0.26, 0.9, 1.1)].iter().map(|&(y, a, b)| sq(a, b, y, 0.0, n)).collect();
    m.grilla(1, &fil, None, true, [0.0, 0.15, 0.0]);
    m.tapa(1, &sq(0.73, 0.91, 0.5, 0.0, n), [0.0, 1.0, 0.0]);
    // (la carrocería: la tina redondeada, de abajo afuera hasta el borde y de ahí adentro hasta el piso)
    let filas = [(0.27f32, 0.9f32, 1.1f32), (0.42, 0.94, 1.14), (0.58, 0.93, 1.13), (0.7, 0.89, 1.09), (0.77, 0.84, 1.03), (0.785, 0.79, 0.97), (0.72, 0.75, 0.93), (0.5, 0.73, 0.91)];
    let f: Vec<Vec<[f32; 3]>> = filas.iter().map(|&(y, a, b)| sq(a, b, y, 0.0, n)).collect();
    m.grilla(2, &f, None, true, [0.0, 0.5, 0.0]);
    // (el capó redondo adelante y la cola atrás, donde nace el palo)
    m.elipsoide(2, [0.0, 0.66, 0.5], [0.76, 0.36, 0.6], 0.0, FRAC_PI_2);
    m.elipsoide(2, [0.0, 0.7, -0.84], [0.66, 0.2, 0.3], 0.0, FRAC_PI_2);
    // (la franja blanca por el medio del capó)
    let (mut f, mut nn) = (vec![], vec![]);
    for i in 0..=16 { let z = 0.5 - 0.56 + 1.12 * i as f32 / 16.0; let (mut fila, mut nl) = (vec![], vec![]);
        for x in [-0.11f32, -0.055, 0.0, 0.055, 0.11] { let q = (1.0 - (x / 0.76).powi(2) - ((z - 0.5) / 0.6).powi(2)).max(0.0); let y = 0.66 + 0.36 * q.sqrt() + 0.007;
            fila.push([x, y, z]); nl.push(nrm([x / 0.5776, (y - 0.66) / 0.1296, (z - 0.5) / 0.36])); }
        f.push(fila); nn.push(nl); }
    m.grilla(7, &f, Some(&nn), false, [0.0, 0.66, 0.5]);
    // (el borde cromado de la tina)
    let cam = sq(0.875, 1.075, 0.735, 0.0, n);
    let fuera: Vec<[f32; 3]> = (0..n).map(|j| { let t = sub(cam[(j + 1) % n], cam[(j + n - 1) % n]); nrm([t[2], 0.0, -t[0]]) }).collect();
    m.tubo(4, &cam, &fuera, &vec![[0.0, 1.0, 0.0]; n], 0.028, 6);
    // (el asiento: almohadón y respaldo de cuero negro)
    let cj: Vec<Vec<[f32; 3]>> = [0.5f32, 0.64].iter().map(|&y| sq(0.52, 0.3, y, -0.3, 32)).collect();
    m.grilla(3, &cj, None, true, [0.0, 0.57, -0.3]); m.tapa(3, &cj[1], [0.0, 1.0, 0.0]);
    let rs: Vec<Vec<[f32; 3]>> = (0..=4).map(|i| { let y = 0.62 + 0.56 * i as f32 / 4.0; sq(0.54, 0.1, y, -0.6 - 0.1 * i as f32 / 4.0, 32) }).collect();
    m.grilla(3, &rs, None, true, [0.0, 0.9, -0.65]); let tope = rs[4].clone(); m.tapa(3, &tope, [0.0, 1.0, 0.0]);
    // (la columna, el volante de goma con sus 3 rayos y el centro)
    m.cilindro(4, [0.0, 0.5, 0.46], [0.0, 0.98, 0.21], 0.035, false);
    let eje = nrm([0.0, 0.86, -0.5]); let cv = [0.0, 1.0, 0.19]; m.aro(0, cv, eje, 0.2, 0.03);
    let (e1, e2) = base_de(eje);
    for k in 0..3 { let t = FRAC_PI_2 + k as f32 * TAU / 3.0; let p = [cv[0] + (e1[0] * t.cos() + e2[0] * t.sin()) * 0.19, cv[1] + (e1[1] * t.cos() + e2[1] * t.sin()) * 0.19, cv[2] + (e1[2] * t.cos() + e2[2] * t.sin()) * 0.19]; m.cilindro(4, cv, p, 0.016, false); }
    m.elipsoide(4, cv, [0.05, 0.05, 0.05], -FRAC_PI_2, FRAC_PI_2);
    // (el palo: el collar, la vara hasta el techo y la zapata que toca la red)
    m.cilindro(4, [0.0, 0.62, -0.88], [0.0, 0.97, -0.88], 0.07, true);
    m.cilindro(4, [0.0, 0.95, -0.88], [0.0, 5.26, -0.88], 0.03, true);
    m.cilindro(4, [-0.16, 5.3, -0.88], [0.16, 5.3, -0.88], 0.035, true);
    // (los faros y las luces de atrás)
    for s in [-1.0f32, 1.0] { m.elipsoide(5, [0.42 * s, 0.68, 1.06], [0.09, 0.09, 0.06], -FRAC_PI_2, FRAC_PI_2); m.elipsoide(6, [0.5 * s, 0.62, -1.1], [0.07, 0.05, 0.04], -FRAC_PI_2, FRAC_PI_2); }
    // (los colores: un triángulo de nada cada uno)
    for k in 0..PINTURA.len() { let a = m.v([0.0; 3], [0.0, 1.0, 0.0]); let b = m.v([0.0, 0.0, 0.001], [0.0, 1.0, 0.0]); let c = m.v([0.001, 0.0, 0.0], [0.0, 1.0, 0.0]); m.g[8 + k].extend_from_slice(&[a, b, c]); }
    let mi = |c: [f32; 3], alfa: &str| MatI { c: [c[0], c[1], c[2], 1.0], img: -1, alfa: alfa.into(), dos: false };
    let mut mats = vec![mi([0.035, 0.035, 0.04], "op"), mi([0.15, 0.15, 0.17], "op"), mi([0.9, 0.9, 0.9], "brillo"), mi([0.05, 0.05, 0.06], "brillo"),
        mi([0.86, 0.87, 0.9], "cromo"), mi([1.0, 0.95, 0.75], "luz"), mi([1.0, 0.1, 0.06], "luz"), mi([0.97, 0.97, 0.97], "brillo")];
    for c in PINTURA { mats.push(mi(c, "brillo")); }
    let nv = m.p.len() / 3;
    accesorio::Desempacado { pos: m.p, nor: m.n, uv: vec![0.0; nv * 2], grupos: m.g.into_iter().enumerate().collect(), mats, imgs: vec![], huesos: json!([]), hb: vec![0; nv * 3], hw: vec![0; nv * 2] }
}

/// lo que achata un golpe según lo fuerte (m/s): entre 20 y 30 golpes lo rompen
fn dano_de(fuerte: f32) -> f32 { (0.022 + fuerte * 0.005).clamp(0.033, 0.05) }
/// la escala del autito achatado: más bajo y un poco más ancho
fn achate(d: f32) -> [f32; 3] { let d = d.clamp(0.0, 1.0); [1.0 + 0.1 * d, 1.0 - 0.42 * d, 1.0 + 0.08 * d] }
/// girar v con el cuaternión q
fn qv(q: [f32; 4], v: [f32; 3]) -> [f32; 3] {
    let u = [q[0], q[1], q[2]]; let t = cruz(u, v); let t = [t[0] + q[3] * v[0], t[1] + q[3] * v[1], t[2] + q[3] * v[2]]; let c = cruz(u, t);
    [v[0] + 2.0 * c[0], v[1] + 2.0 * c[1], v[2] + 2.0 * c[2]]
}
/// dónde está y cómo está girado un autito (u, v, rumbo en la zona; inclinación adelante y de costado; rebote)
fn pose(u: f32, v: f32, ang: f32, incl: [f32; 2], hop: f32) -> ([f32; 3], [f32; 4]) {
    let o = lm::zona_a_mundo(Z, u, v, PISO + hop); let y = ang + zrot();
    let qy = [0.0, (y / 2.0).sin(), 0.0, (y / 2.0).cos()]; let qx = [(incl[0] / 2.0).sin(), 0.0, 0.0, (incl[0] / 2.0).cos()]; let qz = [0.0, 0.0, (incl[1] / 2.0).sin(), (incl[1] / 2.0).cos()];
    (o, jugabilidad::qmul(qy, jugabilidad::qmul(qx, qz)))
}
/// el asiento del que maneja (yo, o `id` si es de otro): la cadera, el autito y su giro, con las manos en el volante
pub fn asiento_de(a: &Autitos, id: Option<&str>) -> Option<personaje::Asiento> {
    let (u, v, ang, incl, d) = match id {
        None => { let x = a.auto.as_ref()?; (x.u, x.v, x.ang, x.incl, x.dano) }
        Some(id) => { let c = a.coches.iter().find(|c| c.chofer == id)?; (c.u, c.v, c.ang, [0.0, 0.0], c.dano) }
    };
    let (o, q) = pose(u, v, ang, incl, 0.0); let e = achate(d); let h = qv(q, [CADERA[0], CADERA[1] * e[1], CADERA[2]]);
    Some(personaje::Asiento { pos: [o[0] + h[0], o[1] + h[1], o[2] + h[2]], veh: o, q, manejando: true, cab: None })
}

impl Juego {
    fn aut_coches(&mut self) { if self.aut.coches.len() != N_AUTOS { self.aut.coches = (0..N_AUTOS).map(|k| { let (u, v, ang) = plaza(k); Coche { u, v, ang, chispa: k as f32 * 0.13, ..Default::default() } }).collect(); } }
    fn aut_publicar(&mut self, d: Value) { if self.en_red.en_sala() { self.en_red.red.publicar("a", &d.to_string(), false); } }
    /// la malla, una vez (al estar en el lobby)
    pub(super) fn aut_motor(&mut self, m: &mut Motor3d) {
        if self.aut.malla.is_some() || !self.en_lobby() { return; }
        let u = malla_auto(); self.aut.malla = Some(unsafe { accesorio::armar_escena(m, &u, ID_AUTO, "auto") }.unwrap_or_default());
    }
    /// «Autitos» en la entrada: el libre más cerca de la entrada (con la ráfaga de nieve)
    pub(crate) fn aut_entrada(&mut self) {
        if self.aut.auto.is_some() { return; }
        self.aut_coches();
        let k = (0..N_AUTOS).filter(|&k| self.aut.coches[k].chofer.is_empty() && self.aut.coches[k].vuelve.is_none() && self.aut.coches[k].roto.is_none())
            .min_by(|&a, &b| { let d = |k: usize| { let (u, v, _) = plaza(k); (u - (PU + PHU)).powi(2) + (v - PV).powi(2) }; d(a).partial_cmp(&d(b)).unwrap_or(std::cmp::Ordering::Equal) });
        let Some(k) = k else { self.avisar("Están todos los autitos ocupados: esperá que se libere uno".into()); return };
        self.lob.trans = Some(0.0); self.aut_subir(k);
    }
    /// subirse al autito k
    pub(crate) fn aut_subir(&mut self, k: usize) {
        self.aut_coches(); if k >= N_AUTOS || !self.aut.coches[k].chofer.is_empty() { self.avisar("Ese autito ya tiene chofer".into()); return; }
        if self.aut.coches[k].roto.is_some() { self.avisar("Ese autito está roto: en un ratito vuelve arreglado".into()); return; }
        let yo = self.en_red.red.id.clone(); let t = self.aut.t;
        let (u, v, ang) = { let c = &mut self.aut.coches[k]; c.chofer = yo; c.vuelve = None; c.visto = t; (c.u, c.v, c.ang) };
        let dano = self.aut.coches[k].dano; self.aut.auto = Some(Auto { k, u, v, ang, t: VUELTA, dano, aviso_d: if dano >= 0.82 { 2 } else if dano >= 0.5 { 1 } else { 0 }, ..Default::default() });
        if self.aut.antes.is_none() { self.aut.antes = Some((self.camara, self.jug.vel_max)); self.camara = 1; }
        self.jug.yaw = ang + zrot(); self.zs.mio = None; self.zs.instr = None; self.aut.cerca = None;
        self.zs_sonar(4, 2, None, 0.8);
        self.avisar(format!("Autito {} {}: palanca para acelerar y girar · ¡chocá a los demás! · 5 minutos", k + 1, NOMBRE_COLOR[k % 10]));
    }
    /// bajarse (al costado del autito, o afuera de la pista): el autito vuelve solo a su lugar
    fn aut_bajar(&mut self, aviso: Option<String>, afuera: bool) {
        let Some(a) = self.aut.auto.take() else { return };
        if let Some((c, v)) = self.aut.antes.take() { self.camara = c; self.jug.vel_max = v; }
        let t = self.aut.t; if let Some(c) = self.aut.coches.get_mut(a.k) { c.chofer.clear(); c.vuelve = Some((a.u, a.v, a.ang, t)); }
        let (pu, pv) = if afuera { (PU + PHU + 2.5, PV) } else { let (fu, fv) = (a.ang.sin(), a.ang.cos());
            ((a.u + fv * 1.9).clamp(PU - PHU + 0.6, PU + PHU - 0.6), (a.v - fu * 1.9).clamp(PV - PHV + 0.6, PV + PHV - 0.6)) };
        let p = lm::zona_a_mundo(Z, pu, pv, 0.0); self.jug.pos[0] = p[0]; self.jug.pos[2] = p[2]; self.jug.vel = [0.0; 3];
        self.aut_publicar(json!({"k": "chqa", "on": false, "car": a.k}));
        self.avisar(aviso.unwrap_or_else(|| format!("Te bajaste · {} choques", a.choques)));
    }
    /// se rompió mi autito: explota en chispas y humo, queda roto donde está y el que iba arriba se muere
    fn aut_romper(&mut self) {
        let Some(a) = self.aut.auto.take() else { return };
        if let Some((c, v)) = self.aut.antes.take() { self.camara = c; self.jug.vel_max = v; }
        let t = self.aut.t; { let c = &mut self.aut.coches[a.k]; c.chofer.clear(); c.vuelve = None; c.roto = Some(t); c.dano = 1.0; c.u = a.u; c.v = a.v; c.ang = a.ang; }
        let p = lm::zona_a_mundo(Z, a.u, a.v, PISO + 0.6);
        self.aut_chispas(p, 40, 4.5, &[vista::TUBO_AMARILLO, vista::TUBO_AMBAR, vista::TUBO_MAT]);
        for _ in 0..14 { let (r, r2, r3, r4) = (self.azar(), self.azar(), self.azar(), self.azar()); self.aut.humo.push(([p[0] + (r - 0.5) * 1.2, p[1], p[2] + (r2 - 0.5) * 1.2], [(r3 - 0.5) * 1.5, 1.2 + r * 1.5, (r4 - 0.5) * 1.5], 2.0 + r, 0.3 + r * 0.2)); }
        self.zs_sonar(4, 1, None, 1.4); self.zs_sonar(4, 3, None, 0.7); self.temblor = self.temblor.max(0.6);
        self.aut_publicar(json!({"k": "chqa", "on": false, "car": a.k, "roto": true, "u": a.u, "v": a.v, "a": a.ang}));
        // (el de arriba sale despedido al costado y se muere)
        let (fu, fv) = (a.ang.sin(), a.ang.cos()); let pp = lm::zona_a_mundo(Z, (a.u + fv * 1.8).clamp(PU - PHU + 0.6, PU + PHU - 0.6), (a.v - fu * 1.8).clamp(PV - PHV + 0.6, PV + PHV - 0.6), 0.0);
        self.jug.pos[0] = pp[0]; self.jug.pos[2] = pp[2]; self.jug.vel = [0.0, 0.0, 0.0];
        self.avisar(format!("¡Se rompió tu autito después de {} choques!", a.choques));
        self.jug.vida = 0.0; self.muerto = true;
    }
    /// la palanca: en el autito la uso yo (y el jugador no camina)
    pub(super) fn aut_entrada_palanca(&mut self, mut e: Entrada) -> Entrada {
        if self.aut.auto.is_none() { return e; }
        self.aut.stick = [e.x, e.y];
        e.x = 0.0; e.y = 0.0; e.saltar = false; e.correr = false; e.tactico = false; e.agachar = false; e.deslizar = false; e.tumbado = false; e
    }
    /// chispas: n desde p, más o menos rápidas
    fn aut_chispas(&mut self, p: [f32; 3], n: usize, vel: f32, mats: &[i64]) {
        for i in 0..n { let (a, b, c) = (self.azar() * TAU, self.azar(), self.azar()); let s = vel * (0.4 + c);
            self.aut.chispas.push((p, [a.cos() * s * (1.0 - b * 0.5), s * (0.3 + b), a.sin() * s * (1.0 - b * 0.5)], 0.25 + 0.3 * c, mats[i % mats.len()])); }
        if self.aut.chispas.len() > 300 { let x = self.aut.chispas.len() - 300; self.aut.chispas.drain(0..x); }
    }

    /// cada cuadro
    pub(super) fn aut_paso(&mut self, dt: f32) {
        if !self.en_lobby() {
            if self.aut.auto.take().is_some() { if let Some((c, v)) = self.aut.antes.take() { self.camara = c; self.jug.vel_max = v; } }
            self.aut.chispas.clear(); return;
        }
        self.aut_coches(); let dt = dt.clamp(0.0, 0.05); self.aut.t += dt; let t = self.aut.t; let yo = self.en_red.red.id.clone();
        self.aut.pum = (self.aut.pum - dt).max(0.0);
        // —— las chispas que vuelan ——
        for c in self.aut.chispas.iter_mut() { c.1[1] -= 9.8 * dt; for k in 0..3 { c.0[k] += c.1[k] * dt; } c.2 -= dt; }
        self.aut.chispas.retain(|c| c.2 > 0.0);
        for h in self.aut.humo.iter_mut() { for k in 0..3 { h.0[k] += h.1[k] * dt; } h.1[1] *= (-0.6 * dt).exp(); h.2 -= dt; h.3 += dt * 0.35; }
        self.aut.humo.retain(|h| h.2 > 0.0);
        // (los golpeados echan humo: más cuanto más rotos)
        let mio_k = self.aut.auto.as_ref().map(|a| (a.k, a.u, a.v, a.dano));
        for k in 0..N_AUTOS {
            let (u, v, d) = match mio_k { Some((mk, mu, mv, md)) if mk == k => (mu, mv, md), _ => { let c = &self.aut.coches[k]; (c.u, c.v, if c.roto.is_some() { 1.0 } else { c.dano }) } };
            if d < 0.45 { continue; }
            self.aut.coches[k].humo -= dt; if self.aut.coches[k].humo > 0.0 { continue; }
            self.aut.coches[k].humo = 0.35 - 0.25 * ((d - 0.45) / 0.55).min(1.0) + self.azar() * 0.1;
            let p = lm::zona_a_mundo(Z, u + (self.azar() - 0.5) * 0.6, v + (self.azar() - 0.5) * 0.6, PISO + 0.6);
            let (r, r2) = (self.azar(), self.azar()); self.aut.humo.push((p, [(r - 0.5) * 0.4, 0.9 + r * 0.6, (r2 - 0.5) * 0.4], 1.6 + r, 0.12 + 0.1 * d));
        }
        if self.aut.humo.len() > 160 { let x = self.aut.humo.len() - 160; self.aut.humo.drain(0..x); }
        // —— los autitos que no son míos: el de otro sigue a su chofer; el libre vuelve a su lugar o queda ahí ——
        let mio = self.aut.auto.as_ref().map(|a| a.k);
        for k in 0..N_AUTOS {
            if Some(k) == mio { continue; }
            let c = &mut self.aut.coches[k]; c.golpe = (c.golpe - dt * 3.0).max(0.0);
            if !c.chofer.is_empty() {
                if t - c.visto > 3.0 { c.chofer.clear(); c.vuelve = Some((c.u, c.v, c.ang, t)); continue; }
                if let Some(r) = self.en_red.red.remoto(&c.chofer) { let (u, v) = lm::mundo_a_zona(Z, [r.pos[0] as f32, 0.0, r.pos[2] as f32]); c.u = u; c.v = v; }
                c.a_red += c.w_red * dt; c.ang += dif(c.ang, c.a_red) * (1.0 - (-12.0 * dt).exp());
            } else if let Some(t0) = c.roto {
                // (roto: se queda donde se rompió 12 s y después vuelve arreglado a su lugar)
                if t - t0 > 12.0 { c.roto = None; c.dano = 0.0; c.vuelve = Some((c.u, c.v, c.ang, t)); }
            } else if let Some((_, _, _, t0)) = c.vuelve {
                // (vuelve manejando solo: arranca suave, mira para donde va, frena al llegar y se acomoda; si lo empujan, rodea)
                let (pu, pv, pa) = plaza(k); let (du, dv) = (pu - c.u, pv - c.v); let d = (du * du + dv * dv).sqrt();
                let vel = (d * 1.6).min(3.2) * ((t - t0) / 0.6).min(1.0);
                if d > 0.02 { let st = (vel * dt).min(d); c.u += du / d * st; c.v += dv / d * st; }
                let rumbo = if d > 1.5 { du.atan2(dv) } else { pa }; c.ang += dif(c.ang, rumbo) * (1.0 - (-4.0 * dt).exp());
                if (d < 0.05 && dif(c.ang, pa).abs() < 0.05) || t - t0 > 25.0 { c.u = pu; c.v = pv; c.ang = pa; c.vuelve = None; }
            } else { let (u, v, a) = plaza(k); c.u = u; c.v = v; c.ang = a; }
        }
        // —— que no se atraviesen: los que vuelven se corren de todos; los de otros jugadores se separan entre ellos (en la
        // pantalla: la red llega a saltos); el mío, los quietos y los rotos no se mueven ——
        let mia = self.aut.auto.as_ref().map(|a| (a.k, a.u, a.v, a.ang));
        let peso = |c: &Coche, k: usize| -> f32 { if mia.map(|m| m.0) == Some(k) || c.roto.is_some() { 0.0 } else if c.vuelve.is_some() { 1.0 } else if !c.chofer.is_empty() { 0.4 } else { 0.0 } };
        for _ in 0..2 { for i in 0..N_AUTOS { for j in (i + 1)..N_AUTOS {
            let (wi, wj) = (peso(&self.aut.coches[i], i), peso(&self.aut.coches[j], j)); if wi + wj <= 0.0 { continue; }
            let lugar = |k: usize, c: &Coche| match mia { Some((m, u, v, a)) if m == k => (u, v, a), _ => (c.u, c.v, c.ang) };
            let ((ui, vi, ai), (uj, vj, aj)) = (lugar(i, &self.aut.coches[i]), lugar(j, &self.aut.coches[j]));
            if (ui - uj).powi(2) + (vi - vj).powi(2) > (2.0 * RB + 2.0 * OFF).powi(2) { continue; }
            let mut mejor = (f32::MAX, [0.0f32; 2], [0.0f32; 2]); for x in bolas(ui, vi, ai) { for y in bolas(uj, vj, aj) { let d2 = (x[0] - y[0]).powi(2) + (x[1] - y[1]).powi(2); if d2 < mejor.0 { mejor = (d2, x, y); } } }
            let d = mejor.0.sqrt(); if d >= 2.0 * RB { continue; }
            let n = if d > 1e-3 { [(mejor.1[0] - mejor.2[0]) / d, (mejor.1[1] - mejor.2[1]) / d] } else { [1.0, 0.0] }; let pen = 2.0 * RB - d;
            let (ki, kj) = (pen * wi / (wi + wj), pen * wj / (wi + wj));
            { let c = &mut self.aut.coches[i]; c.u += n[0] * ki; c.v += n[1] * ki; } { let c = &mut self.aut.coches[j]; c.u -= n[0] * kj; c.v -= n[1] * kj; }
        } } }
        // —— al lado de un autito libre: «Subir» ——
        if self.aut.auto.is_none() {
            let (u, v) = lm::mundo_a_zona(Z, self.jug.pos);
            self.aut.cerca = (0..N_AUTOS).filter(|&k| { let c = &self.aut.coches[k]; c.chofer.is_empty() && c.roto.is_none() && (c.u - u).powi(2) + (c.v - v).powi(2) < 2.5 * 2.5 })
                .min_by(|&a, &b| { let d = |k: usize| { let c = &self.aut.coches[k]; (c.u - u).powi(2) + (c.v - v).powi(2) }; d(a).partial_cmp(&d(b)).unwrap_or(std::cmp::Ordering::Equal) });
        } else { self.aut.cerca = None; }
        // —— las chispas del palo en el techo (de los que andan) y su chisporroteo ——
        for k in 0..N_AUTOS {
            let anda = Some(k) == mio || !self.aut.coches[k].chofer.is_empty(); if !anda { continue; }
            self.aut.coches[k].chispa -= dt; if self.aut.coches[k].chispa > 0.0 { continue; }
            let pr = self.azar(); self.aut.coches[k].chispa = 0.18 + pr * 0.9;
            let (u, v, ang, d) = match (&self.aut.auto, Some(k) == mio) { (Some(a), true) => (a.u, a.v, a.ang, a.dano), _ => { let c = &self.aut.coches[k]; (c.u, c.v, c.ang, c.dano) } };
            let (o, q) = pose(u, v, ang, [0.0; 2], 0.0); let p = qv(q, [PUNTA[0], PUNTA[1] * achate(d)[1], PUNTA[2]]); let p = [o[0] + p[0], o[1] + p[1], o[2] + p[2]];
            self.aut_chispas(p, 3 + (pr * 4.0) as usize, 1.6, &[vista::TUBO_MAT, vista::TUBO_AMARILLO]);
            let yo_p = self.jug.pos; if (p[0] - yo_p[0]).powi(2) + (p[2] - yo_p[2]).powi(2) < 30.0 * 30.0 { self.zs_sonar(4, 0, Some(p), 0.35); }
        }
        // —— mi autito ——
        let Some(mut a) = self.aut.auto.clone() else { return };
        a.t -= dt; a.cd -= dt; a.desliz = (a.desliz - dt).max(0.0); a.env -= dt;
        if a.t <= 30.0 && !a.aviso30 { a.aviso30 = true; self.avisar("¡Últimos 30 segundos!".into()); }
        if a.t <= 0.0 { self.aut.auto = Some(a); self.zs_sonar(4, 3, None, 0.8); self.aut_bajar(Some(format!("¡Se terminó la vuelta de 5 minutos! {} choques", self.aut.auto.as_ref().map(|a| a.choques).unwrap_or(0))), true); return; }
        let [sx, sy] = self.aut.stick;
        // (el volante: gira en el lugar también; marcha atrás, al revés; patinando después de un golpe, el giro se suelta)
        let (fu, fv) = (a.ang.sin(), a.ang.cos()); let vf = a.vu * fu + a.vv * fv;
        let w_obj = -sx * 2.7 * if vf < -0.5 && sy < 0.0 { -1.0 } else { 1.0 };
        a.w += (w_obj - a.w) * (1.0 - (-(if a.desliz > 0.0 { 1.2 } else { 7.0 }) * dt).exp()); a.ang += a.w * dt;
        // (el acelerador: para adelante más fuerte que para atrás; el roce; el agarre de costado, que se pierde al chocar)
        let (fu, fv) = (a.ang.sin(), a.ang.cos()); let acel = if sy >= 0.0 { sy * 8.5 } else { sy * 6.0 };
        a.vu += fu * acel * dt; a.vv += fv * acel * dt; let roce = (-0.9 * dt).exp(); a.vu *= roce; a.vv *= roce;
        let lat = a.vu * fv - a.vv * fu; let g = 1.0 - (-(if a.desliz > 0.0 { 0.5 } else { 5.0 }) * dt).exp(); a.vu -= fv * lat * g; a.vv += fu * lat * g;
        let vf = a.vu * fu + a.vv * fv; if vf > 6.5 { a.vu -= fu * (vf - 6.5); a.vv -= fv * (vf - 6.5); } if vf < -3.5 { a.vu -= fu * (vf + 3.5); a.vv -= fv * (vf + 3.5); }
        a.u += a.vu * dt; a.v += a.vv * dt;
        let mut golpes: Vec<([f32; 2], f32, Option<(String, [f32; 2], f32)>)> = vec![]; // (dónde, fuerte, a quién: empujón y giro)
        // (las barandas: rebotan y hacen girar según cómo pegás; el autito es largo —dos bolas, adelante y atrás—: si pega
        // con la trompa o la cola gira además para ese lado)
        for (eje, lim, n) in [(0usize, PU - PHU + RB, 1.0f32), (0, PU + PHU - RB, -1.0), (1, PV - PHV + RB, 1.0), (1, PV + PHV - RB, -1.0)] {
            let bs = bolas(a.u, a.v, a.ang); let bi = if (bs[0][eje] - lim) * n < (bs[1][eje] - lim) * n { 0 } else { 1 }; let pb = bs[bi][eje];
            if (pb - lim) * n < 0.0 { if eje == 0 { a.u += lim - pb; } else { a.v += lim - pb; }
                let vel = if eje == 0 { a.vu } else { a.vv };
                if vel * n < 0.0 { let rel = vel * n; if eje == 0 { a.vu = -a.vu * 0.65; } else { a.vv = -a.vv * 0.65; }
                    let tang = if eje == 0 { a.vv } else { a.vu }; let nn = if eje == 0 { [n, 0.0] } else { [0.0, n] };
                    a.w -= (nn[0] * if eje == 0 { tang } else { 0.0 } - nn[1] * if eje == 1 { tang } else { 0.0 }) * 0.45; a.desliz = a.desliz.max(0.35);
                    let r = [bs[bi][0] - nn[0] * RB - a.u, bs[bi][1] - nn[1] * RB - a.v]; let j = [nn[0] * -rel, nn[1] * -rel]; a.w -= (r[0] * j[1] - r[1] * j[0]) * 0.3;
                    if -rel > 1.8 { golpes.push(([a.u + r[0], a.v + r[1]], -rel, None)); } } }
        }
        // (los otros autitos: los libres no se mueven; con los de otros jugadores, empujón para los dos y el giro)
        for k in 0..N_AUTOS {
            if k == a.k { continue; }
            let (cu, cv, chofer) = { let c = &self.aut.coches[k]; (c.u, c.v, c.chofer.clone()) }; let din = !chofer.is_empty();
            let (ovu, ovv) = if din { self.en_red.red.remoto(&chofer).map(|r| lm::mundo_a_zona(Z, [r.vel[0] as f32, 0.0, r.vel[2] as f32])).unwrap_or((0.0, 0.0)) } else { (0.0, 0.0) };
            // (las dos bolas de cada uno: el par más cercano; así no se meten de trompa ni de costado)
            let ca = self.aut.coches[k].ang; let (mb, ob) = (bolas(a.u, a.v, a.ang), bolas(cu, cv, ca));
            let mut mejor = (f32::MAX, [0.0f32; 2], [0.0f32; 2]); for x in mb { for y in ob { let d2 = (x[0] - y[0]).powi(2) + (x[1] - y[1]).powi(2); if d2 < mejor.0 { mejor = (d2, x, y); } } }
            let (d, bx, by) = (mejor.0.sqrt(), mejor.1, mejor.2); if d >= 2.0 * RB || d < 1e-3 { continue; }
            let (du, dv) = (bx[0] - by[0], bx[1] - by[1]); let n = [du / d, dv / d]; let pen = 2.0 * RB - d; let kp = if din { 0.5 } else { 1.0 }; a.u += n[0] * pen * kp; a.v += n[1] * pen * kp;
            let (rvu, rvv) = (a.vu - ovu, a.vv - ovv); let rel = rvu * n[0] + rvv * n[1]; if rel >= 0.0 { continue; }
            // (lo choqué yo si venía más rápido hacia él que él hacia mí)
            let mia = -(a.vu * n[0] + a.vv * n[1]) - 0.4 > ovu * n[0] + ovv * n[1];
            let e = 0.8; let j = if din { -(1.0 + e) * rel / 2.0 } else { -(1.0 + e) * rel };
            a.vu += n[0] * j; a.vv += n[1] * j;
            let vt = [rvu - n[0] * rel, rvv - n[1] * rel]; let cr = n[0] * vt[1] - n[1] * vt[0];
            let r = [bx[0] - n[0] * RB - a.u, bx[1] - n[1] * RB - a.v];
            a.w -= cr * 0.55 + (r[0] * n[1] - r[1] * n[0]) * j * 0.3 + (self.azar() - 0.5) * (-rel) * 0.3; a.desliz = 0.7;
            if -rel > 1.2 {
                golpes.push(([a.u + r[0], a.v + r[1]], -rel, if din { Some((chofer, [-n[0] * j, -n[1] * j], cr * 0.55)) } else { None }));
                if din && mia && a.cd <= 0.0 { a.choques += 1; self.aut.pum = 0.8; } }
        }
        // (los golpes: el sonido, las chispas, el temblor, el rebote; al otro le mando su empujón)
        for (p, fuerte, otro) in golpes {
            if a.cd > 0.0 && otro.is_none() { continue; }
            a.cd = 0.28; a.incl_v[0] += (self.azar() - 0.5) * fuerte * 0.5; a.incl_v[1] += (self.azar() - 0.5) * fuerte * 0.6; a.dano += dano_de(fuerte);
            let w = lm::zona_a_mundo(Z, p[0], p[1], PISO + 0.3); self.aut_chispas(w, 6 + fuerte as usize * 2, 2.2, &[vista::TUBO_AMARILLO, vista::TUBO_AMBAR]);
            self.zs_sonar(4, 1, None, (0.35 + fuerte * 0.12).min(1.2)); self.temblor = self.temblor.max((0.08 + fuerte * 0.04).min(0.35));
            if let Some((id, imp, giro)) = otro { let iw = lm::zona_a_mundo(Z, imp[0], imp[1], 0.0); self.aut_publicar(json!({"k": "chqb", "to": id, "x": iw[0], "z": iw[2], "s": giro})); }
        }
        // (lo golpeado: avisa a la mitad y cerca del final; al llegar a 1 se rompe y el de arriba se muere)
        if a.dano >= 0.5 && a.aviso_d == 0 { a.aviso_d = 1; self.avisar("¡Tu autito está muy golpeado! Echa humo".into()); }
        if a.dano >= 0.82 && a.aviso_d == 1 { a.aviso_d = 2; self.avisar("¡Cuidado: un par de golpes más y se rompe!".into()); }
        if a.dano >= 1.0 { self.aut.auto = Some(a); self.aut_romper(); return; }
        // (las inclinaciones: la trompa sube al acelerar y baja al frenar; se ladea al doblar; resortes)
        let (fu, fv) = (a.ang.sin(), a.ang.cos()); let vf = a.vu * fu + a.vv * fv; let acc = (vf - a.vf_ant) / dt.max(1e-3); a.vf_ant = vf;
        let obj = [(-acc * 0.012).clamp(-0.09, 0.09), (a.w * vf * 0.02).clamp(-0.11, 0.11)];
        for i in 0..2 { a.incl_v[i] += ((obj[i] - a.incl[i]) * 140.0 - a.incl_v[i] * 13.0) * dt; a.incl[i] = (a.incl[i] + a.incl_v[i] * dt).clamp(-0.3, 0.3); }
        // (yo voy sentado donde está el autito; la cámara mira para donde va)
        let p = lm::zona_a_mundo(Z, a.u, a.v, 0.0); self.jug.pos[0] = p[0]; self.jug.pos[2] = p[2];
        let wv = lm::zona_a_mundo(Z, a.vu, a.vv, 0.0); self.jug.vel[0] = wv[0]; self.jug.vel[2] = wv[2];
        self.jug.yaw += dif(self.jug.yaw, a.ang + zrot()) * (1.0 - (-3.0 * dt).exp());
        { let c = &mut self.aut.coches[a.k]; c.u = a.u; c.v = a.v; c.ang = a.ang; c.chofer = yo; c.visto = t; }
        if a.env <= 0.0 { a.env = 0.2; let d = json!({"k": "chqa", "on": true, "car": a.k, "a": a.ang, "w": a.w, "n": a.choques, "d": (a.dano * 100.0).round() / 100.0}); self.aut_publicar(d); }
        self.aut.coches[a.k].dano = a.dano;
        self.aut.auto = Some(a);
    }

    /// lo que llega de la sala del lobby
    pub(crate) fn aut_hecho(&mut self, de: &str, k: &str, d: &Value) {
        self.aut_coches(); let t = self.aut.t; let yo = self.en_red.red.id.clone(); if de == yo { return; }
        match k {
            "chqa" => { let car = d["car"].as_u64().unwrap_or(99) as usize; if car >= N_AUTOS { return; }
                if d["on"].as_bool() == Some(true) {
                    // (si es el mío, se lo queda el de número más chico)
                    if self.aut.auto.as_ref().map(|a| a.k) == Some(car) { if de < yo.as_str() { self.aut_bajar(Some("Ese autito lo agarró otro jugador al mismo tiempo".into()), false); } else { return; } }
                    for (j, c) in self.aut.coches.iter_mut().enumerate() { if j != car && c.chofer == de { c.chofer.clear(); c.vuelve = Some((c.u, c.v, c.ang, t)); } }
                    let c = &mut self.aut.coches[car]; let a = d["a"].as_f64().unwrap_or(0.0) as f32;
                    if c.chofer != de { c.ang = a; } c.chofer = de.to_string(); c.visto = t; c.vuelve = None; c.a_red = a; c.w_red = d["w"].as_f64().unwrap_or(0.0) as f32; c.n = d["n"].as_u64().unwrap_or(0) as u32; c.dano = (d["d"].as_f64().unwrap_or(0.0) as f32).clamp(0.0, 1.0);
                } else { let roto = d["roto"].as_bool() == Some(true); let c = &mut self.aut.coches[car];
                    if c.chofer == de { c.chofer.clear();
                        if roto { c.roto = Some(t); c.dano = 1.0; c.vuelve = None; let (u, v) = (d["u"].as_f64().unwrap_or(c.u as f64) as f32, d["v"].as_f64().unwrap_or(c.v as f64) as f32); c.u = u; c.v = v;
                            let p = lm::zona_a_mundo(Z, u, v, PISO + 0.6); self.aut_chispas(p, 30, 4.0, &[vista::TUBO_AMARILLO, vista::TUBO_AMBAR]); self.zs_sonar(4, 1, Some(p), 1.3); }
                        else { c.vuelve = Some((c.u, c.v, c.ang, t)); } } }
            }
            "chqb" => { if d["to"].as_str() != Some(yo.as_str()) { return; }
                let Some(a) = self.aut.auto.as_mut() else { return };
                let (x, z) = (d["x"].as_f64().unwrap_or(0.0) as f32, d["z"].as_f64().unwrap_or(0.0) as f32); let (bu, bv) = lm::mundo_a_zona(Z, [x, 0.0, z]);
                a.vu += bu.clamp(-9.0, 9.0); a.vv += bv.clamp(-9.0, 9.0); a.w += (d["s"].as_f64().unwrap_or(0.0) as f32).clamp(-6.0, 6.0); a.desliz = 0.8; a.cd = 0.28;
                let f = (bu * bu + bv * bv).sqrt(); a.incl_v[0] += f * 0.2; a.incl_v[1] += f * 0.25; a.dano += dano_de(f); let p = lm::zona_a_mundo(Z, a.u, a.v, PISO + 0.4);
                self.aut_chispas(p, 8, 2.2, &[vista::TUBO_AMARILLO, vista::TUBO_AMBAR]); self.zs_sonar(4, 1, None, (0.4 + f * 0.12).min(1.2)); self.temblor = self.temblor.max((0.1 + f * 0.04).min(0.4));
            }
            _ => {}
        }
    }

    /// lo que se dibuja: los 20 autitos (si estoy cerca de la pista) y las chispas
    pub(super) fn aut_items(&self, items: &mut Vec<ItemDin>) {
        if !self.en_lobby() || self.aut.coches.len() != N_AUTOS { return; }
        let Some(pt) = self.aut.malla.as_ref().filter(|p| p.len() >= 8 + PINTURA.len()) else { return };
        let cp = lm::zona_a_mundo(Z, PU, PV, 0.0); let yo = self.jug.pos; if (cp[0] - yo[0]).powi(2) + (cp[2] - yo[2]).powi(2) > 90.0 * 90.0 { return; }
        let mio = self.aut.auto.as_ref();
        for (k, c) in self.aut.coches.iter().enumerate() {
            let (u, v, ang, mut incl, golpe, d) = match mio { Some(a) if a.k == k => (a.u, a.v, a.ang, a.incl, a.cd.max(0.0) / 0.28, a.dano), _ => (c.u, c.v, c.ang, [0.0, 0.0], c.golpe, c.dano) };
            // (los abollados quedan torcidos; el roto, caído de un lado)
            incl[0] += 0.05 * d * (k as f32 * 1.7).sin(); incl[1] += 0.07 * d * (k as f32 * 2.3).cos(); if c.roto.is_some() { incl[1] += 0.12; }
            let hop = if !c.chofer.is_empty() || mio.map(|a| a.k == k).unwrap_or(false) { 0.012 * (self.aut.t * 21.0 + k as f32).sin().abs() } else { 0.0 };
            let (o, q) = pose(u, v, ang, incl, hop); let e = achate(d); let mm = mapa::trs(o, q, [e[0], e[1] * (1.0 - golpe * 0.06), e[2]]);
            let esf = [o[0], o[1] + 2.6, o[2], 3.0];
            for (g, &(ml, s0, sn, mat)) in pt.iter().enumerate().take(8) {
                let mat = if g == 2 { pt[8 + k % PINTURA.len()].3 } else if g == 7 && k % PINTURA.len() == 8 { pt[3].3 } else { mat };
                items.push(ItemDin { m: ml, s0, sn, mat, mm, esf, fl: 0, h: vec![] }); }
        }
        for (p, _, vida, r) in &self.aut.humo { let a = (vida / 2.0).min(1.0); let r = r * (0.6 + 0.4 * a);
            // (una bocanada redonda: tres tubos cruzados)
            for d in [[r, 0.0, 0.0], [0.0, r, 0.0], [0.0, 0.0, r]] { vista::tramo([p[0] - d[0], p[1] - d[1], p[2] - d[2]], [p[0] + d[0], p[1] + d[1], p[2] + d[2]], r * 0.8, vista::TUBO_PALETA[10], items); } }
        for (p, v, vida, mat) in &self.aut.chispas { let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt().max(1e-3); let k = (0.06 / l).min(0.05);
            vista::tramo(*p, [p[0] - v[0] * k, p[1] - v[1] * k, p[2] - v[2] * k], 0.012 + 0.012 * vida.min(0.5), *mat, items); }
    }

    // —— el HUD y los toques ——
    fn aut_geo_subir(wf: f32, hf: f32) -> [f32; 4] { let h = (hf * 0.09).max(44.0); let w = h * 3.8; [(wf - w) / 2.0, hf - h - hf * 0.16, w, h] }
    fn aut_geo_bajar(wf: f32, hf: f32) -> [f32; 4] { let h = (hf * 0.075).max(40.0); let w = h * 3.0; [wf - w - wf * 0.02, hf * 0.16, w, h] }
    pub(super) fn aut_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        if !self.en_lobby() { return false; }
        let dentro = |r: [f32; 4]| x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
        if self.aut.auto.is_some() { if dentro(Self::aut_geo_bajar(w, h)) { self.son_nav("clic", Some("clic")); self.aut_bajar(None, false); return true; } return false; }
        if let Some(k) = self.aut.cerca { if dentro(Self::aut_geo_subir(w, h)) { self.son_nav("clic", Some("clic")); self.aut_subir(k); return true; } }
        false
    }
    /// ¿se ve el botón? (en el autito: sin saltar, agacharse, usar ni bajar)
    pub(crate) fn aut_boton(&self, b: Boton) -> Option<bool> {
        if !self.en_lobby() || self.aut.auto.is_none() { return None; }
        match b { Boton::Saltar | Boton::Agachar | Boton::Usar | Boton::Bajar => Some(false), _ => None }
    }
    pub(super) fn aut_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        if !self.en_lobby() { return; }
        let bl = [1.0, 1.0, 1.0, 1.0]; let fondo = [0.03, 0.14, 0.3, 0.72]; let oro = [1.0, 0.85, 0.3, 1.0];
        let boton = |u: &mut Vec<f32>, r: [f32; 4], s: &str, c: [f32; 4]| adornos::boton(l, u, r, s, c);
        if let Some(k) = self.aut.cerca { let r = Self::aut_geo_subir(wf, hf); boton(u, r, &format!("Subir al autito {}", NOMBRE_COLOR[k % 10]), [0.2, 0.7, 0.3, 0.92]); }
        let Some(a) = &self.aut.auto else { return };
        // (arriba: el reloj y los choques; en los últimos 30 s, el reloj en rojo)
        let s = a.t.max(0.0).ceil() as i32; let tx = format!("Autitos chocones  ·  {}:{:02}  ·  Choques: {}", s / 60, s % 60, a.choques);
        let t = hf * 0.042; let _ = fondo;
        adornos::cartel_titulo(l, u, wf / 2.0, hf * 0.035, t, &tx, "", self.aut.t, if a.t <= 30.0 { [0.6, 0.08, 0.12] } else { [0.07, 0.27, 0.55] }, 1.0);
        boton(u, Self::aut_geo_bajar(wf, hf), "Bajarse", [0.6, 0.2, 0.2, 0.95]);
        // (lo golpeado: una barra que va de verde a rojo)
        let (bx, by, bw, bh) = (wf * 0.02, hf * 0.2, wf * 0.2, hf * 0.035); let d = a.dano.clamp(0.0, 1.0);
        adornos::cartel(l, u, bx, by, bw, bh * 2.1, self.aut.t, [0.07, 0.27, 0.55], 1.0);
        adornos::sub(l, u, bx + bw / 2.0, by + bh * 0.12, bh * 0.62, [1.0, 1.0, 1.0, 1.0], "Autito");
        l.caja(u, bx + bw * 0.08, by + bh * 1.0, bw * 0.84, bh * 0.6, bh * 0.3, [0.02, 0.05, 0.12, 0.9]);
        l.caja(u, bx + bw * 0.08, by + bh * 1.0, bw * 0.84 * (1.0 - d).max(0.02), bh * 0.6, bh * 0.3, [0.2 + 0.75 * d, 0.85 - 0.65 * d, 0.25, 0.95]);
        // (el ranking de los que andan)
        let mut r: Vec<(String, u32)> = vec![(self.en_red.red.nombre.clone(), a.choques)];
        for c in &self.aut.coches { if !c.chofer.is_empty() && c.chofer != self.en_red.red.id { r.push((self.en_red.red.remoto(&c.chofer).map(|x| x.nombre.clone()).unwrap_or_else(|| "Alguien".into()), c.n)); } }
        r.sort_by(|x, y| y.1.cmp(&x.1)); r.truncate(5);
        let tt = hf * 0.028; let x0 = wf * 0.02; let y0 = hf * 0.33; adornos::cartel(l, u, x0, y0 - tt * 0.5, wf * 0.2, tt * (2.0 + r.len() as f32 * 1.3), self.aut.t, [0.07, 0.27, 0.55], 1.0);
        adornos::titulo(l, u, x0 + wf * 0.1, y0, tt, oro, "Ranking de choques");
        for (i, (n, c)) in r.iter().enumerate() { let s = format!("{}. {}  {}", i + 1, n, c); l.texto(u, x0 + tt * 0.5, y0 + (i as f32 + 1.2) * tt * 1.3, tt * 0.9, bl, &s); }
        // (el ¡PUM!: crece y se va)
        if self.aut.pum > 0.0 { let k = self.aut.pum / 0.8; let tp = hf * (0.09 + 0.05 * (1.0 - k).min(0.3) / 0.3) ; let s = "¡PUM! +1"; let c = [1.0, 0.85, 0.2, k.min(1.0)];
            adornos::titulo(l, u, wf / 2.0, hf * 0.22, tp, c, s); }
    }

    /// (para las fotos de prueba) arriba de un autito, andando
    pub fn aut_prueba(&mut self) {
        self.aut_coches(); self.aut_subir(5);
        if let Some(a) = self.aut.auto.as_mut() { a.u = PU + 3.0; a.v = PV - 1.0; a.ang = 2.4; a.vu = 1.2; a.vv = -0.6; a.t = 212.0; a.choques = 4; a.dano = 0.7; }
        self.jug.yaw = 2.4 + zrot(); self.jug.noclip = false; self.aut.pum = 0.5;
    }
}
