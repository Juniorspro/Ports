//! El capítulo 4, «Fulgores» (ver CAPITULO4.md): la pistola es el Moldeador (una physgun), y el recorrido son salas de
//! prueba con física de verdad (fisica.rs: XPBD) y un jugador de cápsula que salta y trepa (jugador.rs), las dos de JXMod.
//!  - Sala 03: Dippy reconoce el Moldeador, cae un cubo, se pone en el botón y se abre el tubo-ascensor.
//!  - El tubo baja (fundido y charla: los fulgores son recuerdos) y sube en la Sala 04.
//!  - Sala 04 «El puente»: tablas congeladas en el aire para cruzar el pozo.
//!  - Sala 05 «La escalera»: apilar y congelar para llegar a la repisa (saltar); el fulgor 1 (el laboratorio).
//!  - Sala 06 «La balanza»: Dippy queda encerrado; 110 kg sobre la balanza lo liberan; el fulgor 2 (la cocina).
//!  - Sala 07 «El Taller»: el Moldeador aprende a CREAR (el sandbox); construir el camino al balcón; el fulgor 3 (el
//!    mensaje) despierta al Olvido, que se come todo: la huida por la pasarela de vidrio hasta el portal.
//! El modo Taller (desde el menú) es la Sala 07 sin historia.
use super::*;
use crate::complejo as cx;
use crate::fisica::Fisica;
use crate::jugador::{Entrada, Jugador};
use crate::moldeador::Moldeador;
use crate::mundo::Mundo;
use crate::props::{Obj, Prop, Props};
use jxmotor::escena::{EF_PART_ALFA, EF_PART_SUMA};

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Debug)]
pub enum Etapa { Sala03 = 0, Puente = 1, Escalera = 2, Balanza = 3, Taller = 4, Huida = 5, Fin = 6,
    // (el capítulo 5: adentro del dibujo)
    Dibujo = 7, Rio = 8, Casa = 9, Sol = 10, Fin5 = 11 }
impl Etapa {
    pub fn de(k: u8) -> Etapa { [Etapa::Sala03, Etapa::Puente, Etapa::Escalera, Etapa::Balanza, Etapa::Taller, Etapa::Huida, Etapa::Fin, Etapa::Dibujo, Etapa::Rio, Etapa::Casa, Etapa::Sol, Etapa::Fin5][(k as usize).min(11)] }
    /// del capítulo 5
    pub fn c5(self) -> bool { self >= Etapa::Dibujo }
}

/// una partícula del capítulo (las mismas cuentas que las del capítulo 3)
#[derive(Clone, Copy)]
struct P4 { p: V3, v: V3, t0: f32, vida: f32, tam: [f32; 2], c0: [f32; 4], c1: [f32; 4], tile: f32, suma: bool, grav: f32, frena: f32 }

/// los botones de la pantalla del capítulo
#[derive(Clone, Copy, PartialEq, Debug)]
enum Bot { Moldear, Unir, Congelar, Lanzar, Girar, Mas, Menos, Saltar, Crear, Borrar, Item(usize), BorrarTodo, Descongelar, Cerrar, Fin }

pub struct Cap4 {
    // (los campos que usa también el capítulo 5: cap5.rs)
    pub etapa: Etapa, pub et_t: f32, pub libre: bool,
    pub fis: Fisica, pub mapa: Mundo, pub jug: Jugador, pub objs: Vec<Obj>, pub mold: Moldeador,
    acum: f32,
    /// las puertas: sus dos hojas (cuerpos fijos), cuánto están abiertas y si quieren abrirse
    puertas: Vec<[u32; 2]>, abre: Vec<f32>, quiere: Vec<bool>,
    /// los tubos: plataforma y panel de la puerta (cuerpos), cuánto abierta, si quiere y lo que bajó la plataforma
    tubos: Vec<(u32, u32)>, tubo_abre: Vec<f32>, tubo_quiere: Vec<bool>, tubo_baja: Vec<f32>,
    /// el viaje en el tubo (s desde que se cerró)
    viaje: Option<f32>,
    jaula: u32, jaula_abre: f32, pub preso: bool,
    boton_pared: u32, bp_t: f32, estrado: u32,
    /// los botones de piso: el peso que tienen encima y si están prendidos
    pub kg: Vec<f32>, pub on: Vec<bool>, latch: Vec<bool>,
    pub(super) disp_cola: Vec<(usize, Prop, f32)>,
    pub fulgor: [Option<f32>; 3],
    pub recuerdo: Option<(usize, f32)>,
    /// los diálogos: la cola y la línea que se ve (línea de C4, tiempo, entera, dicha); las que ya se dijeron (una vez)
    pub(super) cola: Vec<usize>, pub linea: Option<(usize, f32, bool, bool)>, dichas: u128,
    /// el capítulo 5: los crayones (cuándo se tomó cada uno), cuándo volvió el color de cada zona (0 el final), la goma
    /// gigante (cuerpo) y cuándo borró lo último
    pub crayon: [Option<f32>; 3], pub color: [Option<f32>; 4], pub(super) goma: u32, pub(super) goma_borro: f32,
    parts: Vec<P4>, azar: u32,
    /// dónde reaparece (motor) y mirando hacia dónde (grados)
    pub(super) check: (V3, f32),
    pub saltar_ok: bool, pub crear_ok: bool, pub menu: bool, pub borrar: bool,
    pub caidas: u32, pub creados: u32, pub t0: f32, pub fin_t: Option<f32>,
    pub olvido: f32, fundido: Option<f32>, alcanzado: u32,
    saltar_pide: bool, pasos_d: f32, sono: u64, pub ojo: V3, ojo_ant: V3,
    dippy_h: f32, tiro_falla: Option<(f32, V3, V3)>, baldosas: Vec<usize>,
}

const FIJO: f64 = 0.0;
fn v64(a: V3) -> [f64; 3] { [a[0] as f64, a[1] as f64, a[2] as f64] }
fn v32(a: [f64; 3]) -> V3 { [a[0] as f32, a[1] as f32, a[2] as f32] }
fn qy(g: f32) -> [f64; 4] { crate::fisica::qeje([0.0, 1.0, 0.0], (g as f64).to_radians()) }

impl Cap4 {
    pub(super) fn f(&mut self) -> f32 { self.azar ^= self.azar << 13; self.azar ^= self.azar >> 17; self.azar ^= self.azar << 5; (self.azar % 1_000_000) as f32 / 1_000_000.0 }
    /// un cuerpo fijo (caja de medios lados h, plano) para lo que se mueve: puertas, plataformas, paneles
    fn fijo(fis: &mut Fisica, c: V3, h: [f64; 3], yaw: f32) -> u32 {
        let mut b = crate::fisica::Cuerpo::nuevo(std::sync::Arc::new(crate::fisica::forma_caja(h[0], h[1], h[2])), FIJO, Default::default());
        b.pos = v64(c); b.q = qy(yaw); fis.agregar(b)
    }
    pub fn nuevo(c: &cx::Complejo, d: &crate::dibujo::Dibujo) -> Cap4 {
        let mut tris = c.tris.clone(); tris.extend_from_slice(&d.tris);
        let mapa = Mundo::nuevo(tris, vec![], 1.0);
        let mut fis = Fisica::nueva(); fis.hilos = 1; fis.sub = 8;
        let mut puertas = vec![];
        for p in &c.puertas {
            let hx = p.ancho * 0.25; let alto = p.alto;
            let mut hojas = [0u32; 2];
            for (k, s) in [-1.0f32, 1.0].iter().enumerate() {
                let (x, y) = if p.en_x { (p.x, p.y + s * hx) } else { (p.x + s * hx, p.y) };
                hojas[k] = Cap4::fijo(&mut fis, w(x, y, p.piso + alto * 0.5), if p.en_x { [0.07, alto as f64 * 0.5, hx as f64] } else { [hx as f64, alto as f64 * 0.5, 0.07] }, 0.0);
            }
            puertas.push(hojas);
        }
        let mut tubos = vec![];
        for t in &c.tubos {
            let pl = Cap4::fijo(&mut fis, w(t.x, t.y, -0.1), [0.8, 0.1, 0.8], 0.0);
            let lado = 2.0 * cx::TUBO_R * (std::f32::consts::PI / 8.0).sin();
            let (dx, dy) = (t.ang.to_radians().cos(), t.ang.to_radians().sin()); let r = cx::TUBO_R * (std::f32::consts::PI / 8.0).cos();
            let pu = Cap4::fijo(&mut fis, w(t.x + dx * r, t.y + dy * r, cx::TUBO_H * 0.5), [0.06, cx::TUBO_H as f64 * 0.5, lado as f64 * 0.5], -t.ang);
            tubos.push((pl, pu));
        }
        let (j0, j1, k0, _) = cx::JAULA;
        let jaula = Cap4::fijo(&mut fis, w((j0 + j1) * 0.5, k0, cx::JAULA_H * 0.5 + 4.0), [((j1 - j0) * 0.5) as f64, (cx::JAULA_H * 0.5) as f64, 0.05], 0.0);
        let b = cx::BOTON_PARED; let boton_pared = Cap4::fijo(&mut fis, w(b.0 + 0.08, b.1, b.2), [0.08, 0.3, 0.3], 0.0);
        let estrado = { let mut e = crate::fisica::Cuerpo::nuevo(std::sync::Arc::new(crate::fisica::forma_prisma(crate::otro::ESTRADO_R as f64, crate::otro::ESTRADO_R as f64 + 0.12, 0.15, 16)), FIJO, Default::default());
            e.pos = v64(w(crate::otro::ARMA.0, crate::otro::ARMA.1, 0.15)); fis.agregar(e) };
        let g = crate::dibujo::GOMA; let goma = Cap4::fijo(&mut fis, w(crate::dibujo::goma_x(), -200.0, 5.0), [g.0 as f64 * 0.5, g.2 as f64 * 0.5, g.1 as f64 * 0.5], 0.0);
        let mut jug = Jugador::nuevo(); jug.vel_max = 4.4; jug.salto = 1.15; jug.trepa_objetos = true;
        let nb = c.botones.len(); let np = puertas.len(); let nt = tubos.len();
        Cap4 { etapa: Etapa::Sala03, et_t: 0.0, libre: false, fis, mapa, jug, objs: vec![], mold: Moldeador::default(), acum: 0.0,
            puertas, abre: vec![0.0; np], quiere: vec![false; np], tubos, tubo_abre: vec![0.0; nt], tubo_quiere: vec![false; nt], tubo_baja: vec![0.0; nt], viaje: None,
            jaula, jaula_abre: 1.0, preso: false, boton_pared, bp_t: -10.0, estrado, kg: vec![0.0; nb], on: vec![false; nb], latch: vec![false; nb], disp_cola: vec![],
            fulgor: [None; 3], recuerdo: None, cola: vec![], linea: None, dichas: 0, parts: vec![], azar: 0x1234_5678,
            check: (w(crate::otro::ARMA.0 - 3.0, 0.0, 0.0), 0.0), saltar_ok: false, crear_ok: false, menu: false, borrar: false,
            caidas: 0, creados: 0, t0: 0.0, fin_t: None, olvido: cx::S7.0, fundido: None, alcanzado: 0, saltar_pide: false, pasos_d: 0.0, sono: 0,
            ojo: [0.0; 3], ojo_ant: [0.0; 3], dippy_h: 1.42, tiro_falla: None, baldosas: vec![], crayon: [None; 3], color: [None; 4], goma, goma_borro: -10.0 }
    }
    /// una línea a la cola (una sola vez cada una)
    pub(super) fn decir(&mut self, k: usize) { if k < 128 && self.dichas & (1u128 << k) != 0 { return; } if k < 128 { self.dichas |= 1u128 << k; } self.cola.push(k); }
    /// una línea aunque ya se haya dicho (las caídas)
    pub(super) fn decir_otra(&mut self, k: usize) { if self.linea.map_or(true, |l| l.0 != k) && !self.cola.contains(&k) { self.cola.push(k); } }
    pub(super) fn una_vez(&mut self, bit: u32) -> bool { if self.sono & (1 << bit) != 0 { return false; } self.sono |= 1 << bit; true }
    pub(super) fn chispas(&mut self, p: V3, n: usize, c: [f32; 4], vel: f32, t: f32) {
        for _ in 0..n {
            let (a, b, r) = (self.f() * 6.283, self.f() * 3.14, self.f());
            let v = [b.sin() * a.cos() * vel * (0.4 + r), b.cos().abs() * vel * (0.5 + r) + 0.4, b.sin() * a.sin() * vel * (0.4 + r)];
            self.parts.push(P4 { p, v, t0: t, vida: 0.5 + 0.7 * r, tam: [0.05 + 0.04 * r, 0.01], c0: c, c1: [c[0] * 0.5, c[1] * 0.8, c[2], 0.0], tile: if r < 0.6 { 0.0 } else { 1.0 }, suma: true, grav: 1.4, frena: 1.2 });
        }
    }
    /// el peso sobre un botón (los objetos que lo tocan y el jugador parado arriba)
    fn peso(&self, b: &cx::BotonD) -> f32 {
        let (bx, bz) = (b.x, -b.y); let mut kg = 0.0;
        for o in &self.objs { for &id in &o.ids {
            let Some(c) = self.fis.cuerpo(id) else { continue }; let a = c.aabb();
            // (una balanza pesa la pila entera: todo lo que está sobre la placa, hasta 4 m, menos lo congelado y lo agarrado)
            if a[1] > if b.cuadrado { 4.0 } else { 0.45 } || a[4] < 0.0 || c.congelado { continue; }
            let (cx_, cz) = (((a[0] + a[3]) * 0.5) as f32, ((a[2] + a[5]) * 0.5) as f32);
            let dentro = if b.cuadrado { (cx_ - bx).abs() < b.r + 0.25 && (cz - bz).abs() < b.r + 0.25 } else { (cx_ - bx).hypot(cz - bz) < b.r + 0.3 };
            if dentro && !c.agarrado { kg += c.masa as f32; }
        } }
        let p = self.jug.pos; let pie = p[1] - 0.95;
        let dentro = if b.cuadrado { (p[0] - bx).abs() < b.r && (p[2] - bz).abs() < b.r } else { (p[0] - bx).hypot(p[2] - bz) < b.r };
        if dentro && pie < 0.4 { kg += 70.0; }
        kg
    }
}

impl Juego {
    /// empezar el capítulo 4 en una etapa (CONTINUAR) o el modo Taller
    pub fn c4_empezar(&mut self, etapa: u8, libre: bool) {
        if self.c4.is_none() { self.c4 = Some(Box::new(Cap4::nuevo(&self.complejo, &self.dibujo))); }
        self.a_fase(Fase::Cap4); self.cap2 = 4; self.insp = None; self.dedos.clear(); self.apagando = None; self.volviendo = None;
        self.c3_listo_para_cap4();
        let mut c = self.c4.take().unwrap(); c.libre = libre; c.t0 = self.t;
        self.c4_preparar(&mut c, if libre { Etapa::Taller } else { Etapa::de(etapa) });
        self.c4 = Some(c);
        self.sonido.lazo("amb_vacio", 0.0); self.sonido.lazo("amb_afuera", 0.0); self.sonido.lazo("amb_adentro", 0.0); self.sonido.lazo("aura_lazo", 0.0); self.sonido.lazo("portal_lazo", 0.0);
    }
    /// una etapa desde el principio: los objetos de esa sala, las puertas de antes abiertas, el jugador en su lugar
    fn c4_preparar(&mut self, c: &mut Cap4, e: Etapa) {
        let t = self.t;
        c.mold.olvidar(&mut c.fis);
        for o in std::mem::take(&mut c.objs) { Props::borrar(&mut c.fis, &o); }
        c.etapa = e; c.et_t = 0.0; c.cola.clear(); c.linea = None; c.recuerdo = None; c.viaje = None; c.menu = false; c.borrar = false; c.baldosas.clear();
        c.saltar_ok = e >= Etapa::Escalera; c.crear_ok = e >= Etapa::Taller;
        for k in 0..3 { if c.fulgor[k].is_none() && (k as u8) + 2 < e as u8 { c.fulgor[k] = Some(t - 100.0); } }
        if e >= Etapa::Puente { c.dichas |= (1 << 10) - 1; }
        if e.c5() { c.dichas |= (1u128 << 54) - 1; c.fulgor = [Some(t - 100.0); 3]; c.saltar_ok = true; c.crear_ok = false; }
        for k in 0..3 { c.crayon[k] = if (e as u8) > 8 + k as u8 { Some(t - 100.0) } else { None }; c.color[k + 1] = c.crayon[k]; }
        c.color[0] = None; c.goma_borro = -10.0;
        for k in 0..c.quiere.len() { c.quiere[k] = false; c.abre[k] = 0.0; }
        c.preso = false; c.jaula_abre = if e >= Etapa::Balanza { 0.0 } else { 1.0 };
        let mut poner = |c: &mut Cap4, p: Prop, x: f32, y: f32, h: f32, yaw: f32, disp: Option<usize>| {
            let ids = self.props.crear(&mut c.fis, p, w(x, y, h + p.medio_alto() + 0.02), yaw); c.objs.push(Obj { prop: p, ids, nace: t - 1.0, disp, puzzle: true });
        };
        let (pos, yaw) = match e {
            Etapa::Sala03 => { c.tubo_quiere[0] = false; c.latch[0] = false; (w(crate::otro::ARMA.0 - 3.0, -1.0, 0.0), 0.0) }
            Etapa::Puente => {
                for k in 0..6 { poner(c, Prop::Tabla, 1006.5, 4.6 - (k % 2) as f32 * 0.6, k as f32 * 0.13, 90.0 + (k as f32 * 7.0) % 9.0, Some(1)); }
                poner(c, Prop::Cubo, 1003.5, 5.0, 0.0, 20.0, None); poner(c, Prop::Cubo, 1009.0, -5.5, 0.0, 50.0, None);
                (w(cx::T1.0, cx::T1.1, 0.0), 0.0)
            }
            Etapa::Escalera => {
                poner(c, Prop::CuboGrande, 1048.0, 3.0, 0.0, 10.0, Some(2)); poner(c, Prop::CuboGrande, 1052.0, -4.0, 0.0, 35.0, Some(2));
                for (x, y) in [(1046.0, -5.0), (1054.0, 5.0), (1050.0, 6.2), (1055.5, -1.5)] { poner(c, Prop::Cubo, x, y, 0.0, x * 7.0, Some(2)); }
                poner(c, Prop::Tabla, 1047.0, 0.5, 0.0, 15.0, Some(2)); poner(c, Prop::Tabla, 1053.0, 1.5, 0.0, 70.0, Some(2));
                poner(c, Prop::Maniqui, 1051.0, -1.0, 0.0, 30.0, None);
                (w(cx::S5.0 + 1.5, 0.0, 0.0), 0.0)
            }
            Etapa::Balanza => {
                let es = cx::ESTANTE; poner(c, Prop::CuboGrande, (es.0 + es.1) * 0.5, (es.2 + es.3) * 0.5, es.4, 0.0, Some(3));
                let co = cx::COLUMNA; poner(c, Prop::CuboGrande, (co.0 + co.1) * 0.5, (co.2 + co.3) * 0.5, co.4, 20.0, Some(3));
                poner(c, Prop::Maniqui, 1089.0, -6.5, 0.0, 120.0, None); poner(c, Prop::Cubo, 1082.0, 2.0, 0.0, 10.0, Some(3));
                for k in 0..c.quiere.len() { c.abre[k] = if k <= 1 { 1.0 } else { 0.0 }; }
                (w(cx::S6.0 + 1.5, 0.0, 0.0), 0.0)
            }
            Etapa::Dibujo | Etapa::Rio | Etapa::Casa | Etapa::Sol | Etapa::Fin5 => {
                for (p, x, y, h, g, d) in crate::dibujo::objetos(e as u8) { poner(c, p, x, y, h, g, d); }
                let (lx, ly) = crate::dibujo::LLEGADA;
                match e { Etapa::Dibujo => (w(lx, ly, 26.0), 0.0), Etapa::Rio => (w(lx + 2.0, ly, 0.0), 0.0), Etapa::Casa => (w(2036.0, -4.0, 0.0), -20.0), Etapa::Sol => (w(2071.0, 8.0, 0.0), 0.0), _ => (w(2101.0, 0.0, 6.0), 0.0) }
            }
            Etapa::Taller | Etapa::Huida | Etapa::Fin => {
                for (p, x, y) in [(Prop::Tabla, 1116.0, -6.0), (Prop::Tabla, 1117.0, -5.0), (Prop::Cubo, 1120.0, 8.0), (Prop::CuboGrande, 1125.0, -9.0), (Prop::Viga, 1130.0, 5.0), (Prop::Maniqui, 1122.0, 3.0), (Prop::Pelota, 1128.0, -2.0)] { poner(c, p, x, y, 0.0, x * 3.0, None); }
                for k in 0..c.quiere.len() { c.abre[k] = if k <= 3 { 1.0 } else { 0.0 }; }
                (w(cx::S7.0 + 2.0, 0.0, 0.0), 0.0)
            }
        };
        c.check = (pos, yaw);
        self.c4_reaparecer(c);
        if e == Etapa::Sala03 { c.decir(0); c.decir(1); c.decir(2); }
        if e == Etapa::Taller && !c.libre { c.decir(40); c.decir(41); }
        if e == Etapa::Taller && c.libre { c.dichas = u128::MAX; }
        self.poner_objetivo(match e { Etapa::Sala03 => T::ObjAgarraCubo, Etapa::Puente => T::ObjCruza, Etapa::Escalera => T::ObjSube, Etapa::Balanza => T::ObjLibera,
            Etapa::Dibujo | Etapa::Rio => T::ObjRio, Etapa::Casa => T::ObjCasa, Etapa::Sol | Etapa::Fin5 => T::ObjSol, _ if c.libre => T::ModoTaller, _ => T::ObjConstruye }, if e == Etapa::Dibujo { 6.0 } else { 1.0 });
        let n = c.fulgor.iter().filter(|f| f.is_some()).count();
        let _ = n; if !c.libre { self.progreso = self.progreso.max(e as u8 + 1); self.progreso_sucio = true; }
        if e == Etapa::Huida { c.fulgor = [Some(self.t - 100.0); 3]; self.c4_armar_huida(c); c.decir(47); self.poner_objetivo(T::ObjEscapa, 0.5); }
        self.dippy = [self.x - 1.0, self.y + 1.2, 1.42]; self.dippy_va = false;
    }
    fn c4_reaparecer(&mut self, c: &mut Cap4) {
        let (p, yaw) = c.check;
        c.jug.aparecer(&c.mapa, p, None); c.jug.vel = [0.0; 3]; self.yaw = yaw; self.pitch = 0.0; self.roll = 0.0;
        c.ojo = [p[0], p[1] + 1.67, p[2]]; c.ojo_ant = c.ojo;
        self.x = p[0]; self.y = -p[2];
    }

    // ---------------------------------------------------------------------------------------------- el paso ---
    pub(super) fn c4_paso(&mut self, dt: f32, alto: f32) {
        let Some(mut c) = self.c4.take() else { return };
        let t = self.t; c.et_t += dt;
        // la cámara y los controles: la palanca, el salto (un toque) y correr con la palanca al fondo
        let (mut fx, mut fy) = (self.teclas[0], self.teclas[1]); let mut corre = false;
        if let Some((_, _, dx, dy)) = self.palanca(alto) { fx += dx; fy -= dy; if let Some(d) = self.dedos.iter().find(|d| d.palanca) { corre = ((d.x - d.x0).powi(2) + (d.y - d.y0).powi(2)).sqrt() > alto * 0.13 * 1.25; } }
        self.yaw += self.giro[0] * dt; self.pitch = (self.pitch + self.giro[1] * dt).clamp(-85.0, 85.0);
        let quieto = c.recuerdo.is_some() || c.viaje.is_some() || c.fin_t.is_some() || c.fundido.map_or(false, |f0| t - f0 < 0.6);
        if quieto { fx = 0.0; fy = 0.0; }
        c.jug.yaw = self.yaw.to_radians() + std::f32::consts::FRAC_PI_2;
        let ent = Entrada { x: -fx, y: fy, saltar: std::mem::take(&mut c.saltar_pide) && c.saltar_ok && !quieto, correr: corre, ..Default::default() };
        let (sy, cy) = self.yaw.to_radians().sin_cos(); let (sp, cp) = self.pitch.to_radians().sin_cos();
        let dir = [cp * cy, sp, -cp * sy];
        // la física: pasos fijos de 1/60 (hasta 3 por cuadro); el Moldeador lleva lo agarrado antes de cada uno
        c.acum = (c.acum + dt).min(0.05); let h = 1.0 / 60.0; let ojo = c.ojo;
        while c.acum >= h {
            c.acum -= h;
            c.mold.paso(&mut c.fis, h, ojo, dir, self.yaw);
            let Cap4 { fis, mapa, jug, .. } = &mut *c;
            fis.paso(mapa, h as f64);
            jug.paso_con(mapa, Some(fis), h, &ent);
        }
        let (o, _) = c.jug.ojos(dt); c.ojo_ant = c.ojo; c.ojo = o;
        self.x = c.jug.pos[0]; self.y = -c.jug.pos[2];
        // (para la mano y la cámara viva: la velocidad de verdad y la fase del paso)
        let hv = (c.jug.vel[0].powi(2) + c.jug.vel[2].powi(2)).sqrt() * if c.jug.suelo { 1.0 } else { 0.3 };
        self.vel += (hv - self.vel) * (dt * 8.0).min(1.0);
        if c.jug.suelo && hv > 0.3 {
            let antes = (self.paso / std::f32::consts::PI) as i32; self.paso += dt * hv * 2.2;
            if (self.paso / std::f32::consts::PI) as i32 != antes { let n = if (self.paso / std::f32::consts::PI) as i32 % 2 == 0 { "paso_piso" } else { "paso_piso2" }; self.sonido.tocar(n, 0.45, 0.94 + 0.12 * c.f()); }
        }
        if c.jug.golpe > 3.0 { self.sonido.tocar("aterriza", (c.jug.golpe / 10.0).min(0.9), 1.0); if c.jug.golpe > 6.0 { self.sacudir(0.35, 6.0); } }
        if c.jug.saltos > 0 && self.una_vez_salto(&mut c) { self.sonido.tocar("salto", 0.5, 1.0); }
        // los sonidos del Moldeador y los golpes de los objetos
        for (n, v) in std::mem::take(&mut c.mold.sonidos) { self.sonido.tocar(n, v, 1.0); }
        self.sonido.lazo("moldear_lazo", if c.mold.agarre.is_some() { 0.45 } else { 0.0 });
        let golpes: Vec<f32> = c.fis.golpes.iter().map(|g| g.v as f32).collect();
        for v in golpes.into_iter().take(2) { if v > 2.0 { self.sonido.tocar("golpe_caja", (v / 9.0).min(0.8), 0.85 + 0.3 * c.f()); } }
        // la caída al vacío: reaparece (y Dippy dice algo); lo que cae se borra y, si era del puzzle, sale otro del dispensador
        let cae = if c.etapa.c5() { c.jug.pos[1] < 0.15 } else { c.jug.pos[1] < -7.0 };
        if cae && c.fin_t.is_none() {
            c.caidas += 1; c.fundido = Some(t); self.sonido.tocar("caida_vacio", 0.8, 1.0);
            c.mold.olvidar(&mut c.fis); self.c4_reaparecer(&mut c);
            let k = if c.etapa.c5() { if (crate::dibujo::RIO.0..crate::dibujo::RIO.1).contains(&c.jug.pos[0]) { 62 } else { 75 } } else { 13 + (c.caidas as usize % 3) }; c.decir_otra(k);
        }
        let mut i = 0;
        while i < c.objs.len() {
            let abajo = c.objs[i].ids.first().and_then(|&id| c.fis.cuerpo(id)).map_or(true, |b| b.pos[1] < if c.etapa.c5() { -6.0 } else { -14.0 } || (c.etapa.c5() && b.pos[1] < -0.4 && -b.pos[2] > 40.0));
            if abajo { let o = c.objs.remove(i); if c.mold.agarrado().map_or(false, |a| o.ids.contains(&a)) { c.mold.olvidar(&mut c.fis); }
                Props::borrar(&mut c.fis, &o); if let Some(d) = o.disp { c.disp_cola.push((d, o.prop, t + 1.0)); } } else { i += 1; }
        }
        // los dispensadores
        let mut i = 0;
        while i < c.disp_cola.len() {
            if t >= c.disp_cola[i].2 { let (d, p, _) = c.disp_cola.remove(i); let (x, y, hh) = if d >= 100 { crate::dibujo::REPONER[(d - 100).min(crate::dibujo::REPONER.len() - 1)] } else { self.complejo.disps[d] };
                let giro = c.f() * 360.0; let ids = self.props.crear(&mut c.fis, p, w(x, y, hh - p.medio_alto()), giro);
                if let Some(b) = c.fis.cuerpo_mut(ids[0]) { b.vel = [0.0, -2.0, 0.0]; }
                c.objs.push(Obj { prop: p, ids, nace: t, disp: Some(d), puzzle: true }); self.sonido.tocar("dispensador", 0.8, 1.0);
                c.chispas(w(x, y, hh), 14, [0.5, 0.95, 1.0, 1.0], 1.5, t);
            } else { i += 1; }
        }
        // los botones de piso
        for k in 0..self.complejo.botones.len() {
            let b = self.complejo.botones[k]; let kg = c.peso(&b); c.kg[k] = kg;
            let on = kg >= b.kg;
            if on != c.on[k] { self.sonido.tocar(if on { "boton_on" } else { "boton_off" }, 0.8, 1.0); c.on[k] = on; if on { c.latch[k] = true; c.chispas(w(b.x, b.y, 0.15), 18, [0.4, 0.95, 1.0, 1.0], 2.0, t); } }
        }
        self.c4_historia(&mut c, dt);
        // las puertas: se abren y cierran suave; los tubos y la jaula
        for k in 0..c.puertas.len() {
            let meta = if c.quiere[k] { 1.0 } else { 0.0 }; let antes = c.abre[k];
            c.abre[k] += (meta - c.abre[k]).signum() * dt / 0.7; c.abre[k] = c.abre[k].clamp(0.0, 1.0);
            if (antes - meta).abs() > 0.01 && antes == if c.quiere[k] { 0.0 } else { 1.0 } { self.sonido.tocar("puerta_corre", 0.7, 1.0); }
            let p = self.complejo.puertas[k]; let u = suave(c.abre[k]); let hx = p.ancho * 0.25;
            for (j, s) in [-1.0f32, 1.0].iter().enumerate() {
                let off = s * (hx + u * hx * 2.0 + if u > 0.97 { 40.0 } else { 0.0 });
                let (x, y) = if p.en_x { (p.x, p.y + off) } else { (p.x + off, p.y) };
                c.fis.poner(c.puertas[k][j], v64(w(x, y, p.piso + p.alto * 0.5)), [0.0, 0.0, 0.0, 1.0]);
            }
        }
        for k in 0..c.tubos.len() {
            let meta = if c.tubo_quiere[k] { 1.0 } else { 0.0 }; let antes = c.tubo_abre[k];
            c.tubo_abre[k] = (c.tubo_abre[k] + (meta - c.tubo_abre[k]).signum() * dt / 0.8).clamp(0.0, 1.0);
            if (antes - c.tubo_abre[k]).abs() > 0.0 && (antes == 0.0 || antes == 1.0) { self.sonido.tocar("puerta_corre", 0.6, 1.2); }
            let tb = self.complejo.tubos[k]; let (dx, dy) = (tb.ang.to_radians().cos(), tb.ang.to_radians().sin()); let r = cx::TUBO_R * (std::f32::consts::PI / 8.0).cos();
            let sube = suave(c.tubo_abre[k]) * (cx::TUBO_H + 0.2) + if c.tubo_abre[k] > 0.97 { 30.0 } else { 0.0 };
            c.fis.poner(c.tubos[k].1, v64(w(tb.x + dx * r, tb.y + dy * r, cx::TUBO_H * 0.5 + sube - c.tubo_baja[k])), qy(-tb.ang));
            c.fis.poner(c.tubos[k].0, v64(w(tb.x, tb.y, -0.1 - c.tubo_baja[k])), [0.0, 0.0, 0.0, 1.0]);
        }
        { let u = suave(c.jaula_abre); let (j0, j1, k0, _) = cx::JAULA; c.fis.poner(c.jaula, v64(w((j0 + j1) * 0.5, k0, cx::JAULA_H * 0.5 + u * (cx::JAULA_H + 0.2) + if u > 0.97 { 30.0 } else { 0.0 })), [0.0, 0.0, 0.0, 1.0]); }
        // los diálogos: la línea que se ve, su voz (sólo Dippy) y la siguiente
        if c.linea.is_none() && !c.cola.is_empty() && c.recuerdo.is_none() { let k = c.cola.remove(0); c.linea = Some((k, -0.15, false, false)); }
        if let Some((k, lt, toda, dicha)) = c.linea {
            let lt = lt + dt; let (q, tx) = textos::C4[k]; let s = tx[self.ajustes.idioma as usize];
            if !dicha && lt >= 0.0 { if q == 1 { self.sonido.hablar_robot(s, self.ajustes.idioma); } c.linea = Some((k, lt, toda, true)); } else { c.linea = Some((k, lt, toda, dicha)); }
            let largo = s.chars().count() as f32 * 0.052 + 1.6;
            if lt > largo.max(2.2) && (q != 1 || self.sonido.boca() < 0.02) { c.linea = None; }
        }
        // Dippy: te sigue flotando a tu altura (o está preso); la cara y los gestos
        self.c4_dippy(&mut c, dt);
        // las partículas
        for p in c.parts.iter_mut() { p.v[1] -= p.grav * dt; let k = (1.0 - p.frena * dt).max(0.0); p.v = [p.v[0] * k, p.v[1] * k, p.v[2] * k]; p.p = [p.p[0] + p.v[0] * dt, p.p[1] + p.v[1] * dt, p.p[2] + p.v[2] * dt]; }
        c.parts.retain(|p| t - p.t0 < p.vida); if c.parts.len() > 900 { let n = c.parts.len() - 900; c.parts.drain(0..n); }
        self.c4 = Some(c);
    }
    fn una_vez_salto(&self, c: &mut Cap4) -> bool { let n = c.jug.saltos; if n as u64 > (c.sono >> 40) { c.sono = (c.sono & ((1 << 40) - 1)) | ((n as u64) << 40); true } else { false } }

    /// Dippy en el capítulo 4: flota cerca, a la altura de tus pies + 1,4 m; preso en la jaula; dentro del tubo, a tu lado
    fn c4_dippy(&mut self, c: &mut Cap4, dt: f32) {
        let t = self.t; let (sy, cy) = self.yaw.to_radians().sin_cos();
        let pie = c.jug.pos[1] - 0.95; c.dippy_h += (pie + 1.42 - c.dippy_h) * (1.0 - (-dt * 2.5).exp());
        let (tx, ty, th, rapido) = if c.preso { let (j0, j1, k0, k1) = cx::JAULA; ((j0 + j1) * 0.5, (k0 + k1) * 0.5 + 0.3, 1.5 + 0.1 * (t * 2.0).sin(), 3.0) }
            else if c.viaje.is_some() { (self.x + sy * 0.6, self.y - cy * 0.6, c.dippy_h, 6.0) }
            else { let d = ((self.x - self.dippy[0]).powi(2) + (self.y - self.dippy[1]).powi(2)).sqrt(); if d > 5.0 { self.dippy_va = true; } else if d < 2.4 { self.dippy_va = false; }
                if self.dippy_va { (self.x + sy * 1.4 - cy * 0.9, self.y - cy * 1.4 - sy * 0.9, c.dippy_h, 1.8) } else { (self.dippy[0], self.dippy[1], c.dippy_h, 1.0) } };
        let k = 1.0 - (-dt * rapido).exp(); let (dx, dy) = ((tx - self.dippy[0]) * k, (ty - self.dippy[1]) * k);
        if c.viaje.is_some() && (self.dippy[0] - tx).abs() + (self.dippy[1] - ty).abs() > 20.0 { self.dippy[0] = tx; self.dippy[1] = ty; } else { self.dippy[0] += dx; self.dippy[1] += dy; }
        self.dippy[2] += (th + 0.07 * (t * 1.8).sin() - self.dippy[2]) * (1.0 - (-dt * 3.0).exp());
        let v = (dx * dx + dy * dy).sqrt() / dt.max(1e-3);
        let obj = if v > 1.0 { dy.atan2(dx) } else { (self.y - self.dippy[1]).atan2(self.x - self.dippy[0]) }.to_degrees();
        self.dippy_yaw += ang(obj - self.dippy_yaw) * (1.0 - (-dt * 3.0).exp());
        let habla = c.linea.map_or(false, |l| textos::C4[l.0].0 == 1);
        let boca = if habla { self.sonido.boca() } else { 0.0 };
        let quiere = if c.preso { if habla { Cara::Sorprendida } else { Cara::Triste } } else if habla { Cara::Feliz } else { Cara::Abierta };
        if quiere != self.cara.0 { self.cara = (quiere, t); }
        self.dippy_incl += (6.0 * (t * 0.5).sin() - self.dippy_incl) * (1.0 - (-dt * 2.0).exp());
        self.dippy_animar(dt, (v / 4.0).min(1.0), boca);
    }

    // ----------------------------------------------------------------------------------------- la historia ---
    fn c4_historia(&mut self, c: &mut Cap4, dt: f32) {
        let t = self.t; let (px, py, ph) = (c.jug.pos[0], -c.jug.pos[2], c.jug.pos[1] - 0.95);
        // los recuerdos: mientras se ve uno, nada más; al terminar, lo que viene
        if let Some((k, rt)) = c.recuerdo {
            let rt = rt + dt; c.recuerdo = Some((k, rt));
            if rt > crate::recuerdos::DURA { c.recuerdo = None; self.sonido.tocar("recuerdo_sale", 0.8, 1.0); self.c4_fin_recuerdo(c, k); }
            return;
        }
        // los fulgores: se toman al tocarlos
        for k in 0..3 {
            if c.fulgor[k].is_some() { continue; }
            let disponible = match k { 0 => c.etapa == Etapa::Escalera, 1 => c.etapa == Etapa::Balanza && !c.preso && c.jaula_abre > 0.9, _ => c.etapa == Etapa::Taller && !c.libre };
            if !disponible { continue; }
            let (fx, fy, fh) = cx::FULGORES[k];
            if (px - fx).hypot(py - fy) < 1.3 && (ph + 1.0 - fh).abs() < 1.8 {
                c.fulgor[k] = Some(t); c.recuerdo = Some((k, 0.0)); c.mold.soltar(&mut c.fis, false); c.linea = None; c.cola.clear();
                self.sonido.tocar("fulgor_toma", 1.0, 1.0); self.sonido.tocar("recuerdo_entra", 0.9, 1.0); self.sonido.callar();
                c.chispas(w(fx, fy, fh), 40, [1.0, 0.9, 0.6, 1.0], 3.0, t);
                return;
            }
        }
        self.sonido.lazo("fulgor_lazo", { let mut l = 0.0f32; for k in 0..3 { if c.fulgor[k].is_none() { let (fx, fy, _) = cx::FULGORES[k]; l = l.max(0.5 / (1.0 + ((px - fx).hypot(py - fy) * 0.25).powi(2))); } } l });
        match c.etapa {
            Etapa::Sala03 => {
                // (el cubo cae del dispensador después de la primera línea; agarrado: el botón; prendido: el tubo se abre)
                if c.et_t > 6.0 && c.una_vez(1) { c.disp_cola.push((0, Prop::Cubo, t)); }
                if c.mold.agarrado().is_some() && c.una_vez(2) { c.decir(3); self.objetivo_hecho(); self.poner_objetivo(T::ObjBoton, 1.0); }
                if c.latch[0] && c.una_vez(3) { c.tubo_quiere[0] = true; c.decir(4); c.decir(5); c.decir(6); self.objetivo_hecho(); self.poner_objetivo(T::ObjTubo, 1.5); }
                // (adentro del tubo: se cierra y baja)
                let tb = self.complejo.tubos[0];
                if c.viaje.is_none() && c.tubo_abre[0] > 0.95 && (px - tb.x).hypot(py - tb.y) < 0.55 { c.viaje = Some(0.0); c.tubo_quiere[0] = false; c.mold.soltar(&mut c.fis, false); self.objetivo_hecho(); self.sonido.tocar("tubo_baja", 0.9, 1.0); c.decir(7); c.decir(8); c.decir(9); }
                if let Some(v) = c.viaje { let v = v + dt; c.viaje = Some(v); self.c4_viaje(c, v); }
            }
            Etapa::Puente => {
                if let Some(v) = c.viaje { let v = v + dt; c.viaje = Some(v); self.c4_viaje(c, v); if c.viaje.is_some() { return; } }
                if c.et_t > 2.0 { c.decir(10); }
                if c.mold.agarrado().map_or(false, |id| c.objs.iter().any(|o| o.prop == Prop::Tabla && o.ids[0] == id)) { c.decir(11); }
                if c.objs.iter().any(|o| o.prop == Prop::Tabla && c.fis.cuerpo(o.ids[0]).map_or(false, |b| b.congelado)) { c.decir(12); }
                if px > cx::POZO.1 + 0.5 && c.jug.suelo && c.una_vez(4) { c.decir(16); self.objetivo_hecho(); c.check = (w(cx::POZO.1 + 2.0, 0.0, 0.0), 0.0); }
                c.quiere[0] = px > cx::POZO.1 && (px - cx::S4.1).abs() < 5.0;
                if px > cx::C1.0 + 2.0 { c.decir(17); c.decir(18); }
                if px > cx::S5.0 + 0.8 { self.c4_siguiente(c, Etapa::Escalera); }
            }
            Etapa::Escalera => {
                c.quiere[0] = (px - cx::S4.1).abs() < 4.0;
                if c.et_t > 1.5 { c.decir(19); }
                if c.et_t > 14.0 { c.decir(20); }
                if c.objs.iter().any(|o| o.prop == Prop::Maniqui && c.fis.cuerpo(o.ids[1]).map_or(false, |b| (b.vel[0].powi(2) + b.vel[1].powi(2) + b.vel[2].powi(2)).sqrt() > 7.0)) && c.dichas & (1 << 20) != 0 { c.decir(21); }
                if ph > cx::REPISA5.1 - 0.3 && px > cx::REPISA5.0 { if c.una_vez(5) { c.decir(22); self.objetivo_hecho(); c.check = (w(cx::REPISA5.0 + 2.0, 0.0, cx::REPISA5.1), 0.0); } }
                c.quiere[1] = c.fulgor[0].is_some() && ph > cx::REPISA5.1 - 0.5 && (px - cx::S5.1).abs() < 5.0;
                if px > cx::C2_RAMPA.0 + 2.0 { c.decir(26); }
                c.quiere[2] = px > cx::C2.0 + 4.0 && px < cx::S6.0 + 1.0;
                if px > cx::S6.0 + 1.2 { self.c4_siguiente(c, Etapa::Balanza); }
            }
            Etapa::Balanza => {
                // (al entrar: la puerta se cierra atrás; Dippy se mete en la jaula, curioso, y se cierra de golpe)
                c.quiere[2] = false;
                if c.una_vez(6) { c.decir(27); }
                if c.et_t > 2.5 && c.una_vez(7) { c.preso = true; }
                if c.et_t > 4.2 && c.una_vez(8) { c.jaula_abre = 0.0; self.sonido.tocar("jaula_cierra", 1.0, 1.0); self.sacudir(0.5, 8.0); c.decir(28); c.decir(29); }
                if c.preso && c.et_t < 4.2 { c.jaula_abre = 1.0; }
                if c.preso && c.et_t > 60.0 { c.decir(30); }
                if c.preso && c.et_t > 120.0 { c.decir(31); }
                if c.preso && c.kg[1] > 50.0 && c.kg[1] < 110.0 && c.et_t > 6.0 { c.decir(32); }
                if c.preso && c.on[1] && c.et_t > 5.0 { c.preso = false; self.sonido.tocar("puerta_abre", 0.8, 1.2); self.objetivo_hecho(); c.decir(33); c.decir(34); }
                if !c.preso && c.et_t > 5.0 { c.jaula_abre = (c.jaula_abre + dt / 1.2).min(1.0); }
                c.quiere[3] = !c.preso && c.et_t > 5.0 && c.fulgor[1].is_some();
                // (el botón de pared lo aprieta el Moldeador: ver c4_tocar)
                if px > cx::C3.0 + 1.0 { c.decir(38); c.decir(39); }
                if px > cx::S7.0 + 1.0 { self.c4_siguiente(c, Etapa::Taller); }
            }
            Etapa::Taller => {
                c.quiere[3] = (px - cx::S6.1).abs() < 4.0 && !c.libre;
                if c.libre { return; }
                if c.et_t > 180.0 { c.decir(42); }
                if c.creados >= 12 { c.decir(43); }
                if ph > cx::BALCON.1 - 0.4 && px > cx::BALCON.0 && c.una_vez(9) { c.decir(46); self.objetivo_hecho(); c.check = (w(cx::BALCON.0 + 2.0, 0.0, cx::BALCON.1), 0.0); }
            }
            Etapa::Huida => {
                let e = c.et_t; let v = (2.4 + e * 0.12).min(5.0); c.olvido += v * dt;
                c.quiere[4] = true;
                // (lo que el Olvido alcanza: los objetos se deshacen en polvo negro; las baldosas de la pasarela se caen)
                let mut i = 0;
                while i < c.objs.len() {
                    let x = c.objs[i].ids.first().and_then(|&id| c.fis.cuerpo(id)).map_or(0.0, |b| b.pos[0] as f32);
                    if x < c.olvido && c.objs[i].prop != Prop::Baldosa { let o = c.objs.remove(i); if let Some(b) = c.fis.cuerpo(o.ids[0]) { let p = v32(b.pos); c.chispas(p, 10, [0.0, 0.0, 0.0, 1.0], 1.0, t); } if c.mold.agarrado().map_or(false, |a| o.ids.contains(&a)) { c.mold.olvidar(&mut c.fis); } Props::borrar(&mut c.fis, &o); }
                    else { if c.objs[i].prop == Prop::Baldosa && x < c.olvido + 1.6 { if let Some(b) = c.fis.cuerpo_mut(c.objs[i].ids[0]) { if b.congelado { b.congelado = false; b.despertar(); b.ang = [0.3, 0.0, 0.6]; self.sonido.tocar("baldosa_cae", 0.5, 0.9 + 0.2 * (x % 1.0)); } } } i += 1; }
                }
                let cerca = (1.0 - (px - c.olvido) / 14.0).clamp(0.0, 1.0);
                self.sonido.lazo("olvido_lazo", 0.5 + 0.45 * cerca);
                if cerca > 0.2 && (t * 3.0).fract() < dt * 3.0 { self.sacudir(0.15 + 0.35 * cerca, 9.0); }
                let n = (cerca * 40.0 * dt + c.f()) as usize;
                for _ in 0..n { let (r1, r2, r3) = (c.f(), c.f(), c.f()); c.parts.push(P4 { p: w(c.olvido + 0.5, (r1 - 0.5) * 5.0, ph + r2 * 4.0), v: w(6.0 + 5.0 * r3, (r2 - 0.5) * 2.0, (r1 - 0.5) * 2.0), t0: t, vida: 1.2, tam: [0.12, 0.04], c0: [0.0, 0.0, 0.0, 1.0], c1: [0.0, 0.0, 0.0, 0.0], tile: 1.0, suma: false, grav: 0.0, frena: 0.3 }); }
                if px < c.olvido + 0.9 {
                    c.alcanzado += 1; c.fundido = Some(t); self.sonido.tocar("caida_vacio", 0.8, 0.8); c.decir_otra(48);
                    self.c4_armar_huida(c);
                }
                if px > cx::PORTAL_X - 1.6 { c.decir(49); }
                if px > cx::PORTAL_X - 1.3 && c.fin_t.is_none() {
                    c.fin_t = Some(t); c.jug.vel = [0.0; 3]; self.sonido.lazo("olvido_lazo", 0.0); self.sonido.tocar("portal_fin", 1.0, 1.0); self.objetivo_hecho();
                    c.etapa = Etapa::Fin; c.et_t = 0.0; self.progreso = 7; self.progreso_sucio = true;
                }
            }
            Etapa::Fin => { self.sonido.lazo("olvido_lazo", 0.0); }
            _ => { self.c5_historia(c, dt); }
        }
    }
    pub(super) fn objetivo_hecho(&mut self) { if let Some((t0, None, q)) = self.objetivo { self.objetivo = Some((t0, Some(self.t), q)); self.sonido.tocar("obj_hecho", 0.8, 1.0); } }
    fn c4_siguiente(&mut self, c: &mut Cap4, e: Etapa) {
        // (los objetos de las salas que quedaron atrás se borran: ya no se ven y pesan en la física)
        let x0 = match e { Etapa::Escalera => cx::C1.0, Etapa::Balanza => cx::C2.0, Etapa::Taller => cx::C3.0, _ => 0.0 };
        let mut i = 0;
        while i < c.objs.len() { let x = c.objs[i].ids.first().and_then(|&id| c.fis.cuerpo(id)).map_or(0.0, |b| b.pos[0] as f32); if x < x0 { let o = c.objs.remove(i); Props::borrar(&mut c.fis, &o); } else { i += 1; } }
        let t = self.t;
        c.etapa = e; c.et_t = 0.0; c.saltar_ok |= e >= Etapa::Escalera;
        let mut poner = |c: &mut Cap4, p: Prop, x: f32, y: f32, h: f32, yaw: f32, d: Option<usize>| { let ids = self.props.crear(&mut c.fis, p, w(x, y, h + p.medio_alto() + 0.02), yaw); c.objs.push(Obj { prop: p, ids, nace: t - 1.0, disp: d, puzzle: true }); };
        match e {
            Etapa::Escalera => {
                poner(c, Prop::CuboGrande, 1048.0, 3.0, 0.0, 10.0, Some(2)); poner(c, Prop::CuboGrande, 1052.0, -4.0, 0.0, 35.0, Some(2));
                for (x, y) in [(1046.0, -5.0), (1054.0, 5.0), (1050.0, 6.2), (1055.5, -1.5)] { poner(c, Prop::Cubo, x, y, 0.0, x * 7.0, Some(2)); }
                poner(c, Prop::Tabla, 1047.0, 0.5, 0.0, 15.0, Some(2)); poner(c, Prop::Tabla, 1053.0, 1.5, 0.0, 70.0, Some(2));
                poner(c, Prop::Maniqui, 1051.0, -1.0, 0.0, 30.0, None);
                c.check = (w(cx::S5.0 + 1.5, 0.0, 0.0), 0.0); self.poner_objetivo(T::ObjSube, 1.0);
            }
            Etapa::Balanza => {
                let es = cx::ESTANTE; poner(c, Prop::CuboGrande, (es.0 + es.1) * 0.5, (es.2 + es.3) * 0.5, es.4, 0.0, Some(3));
                let co = cx::COLUMNA; poner(c, Prop::CuboGrande, (co.0 + co.1) * 0.5, (co.2 + co.3) * 0.5, co.4, 20.0, Some(3));
                poner(c, Prop::Maniqui, 1089.0, -6.5, 0.0, 120.0, None); poner(c, Prop::Cubo, 1082.0, 2.0, 0.0, 10.0, Some(3));
                c.check = (w(cx::S6.0 + 1.5, 0.0, 0.0), 0.0); self.poner_objetivo(T::ObjLibera, 4.5);
            }
            Etapa::Taller => {
                for (p, x, y) in [(Prop::Tabla, 1116.0, -6.0), (Prop::Tabla, 1117.0, -5.0), (Prop::Cubo, 1120.0, 8.0), (Prop::CuboGrande, 1125.0, -9.0), (Prop::Viga, 1130.0, 5.0), (Prop::Maniqui, 1122.0, 3.0), (Prop::Pelota, 1128.0, -2.0)] { poner(c, p, x, y, 0.0, x * 3.0, None); }
                c.crear_ok = true; c.check = (w(cx::S7.0 + 2.0, 0.0, 0.0), 0.0); c.decir(40); c.decir(41); self.poner_objetivo(T::ObjConstruye, 3.0); self.sonido.tocar("crear", 0.8, 0.8);
            }
            _ => {}
        }
        self.progreso = self.progreso.max(e as u8 + 1); self.progreso_sucio = true;
    }
    /// el viaje en el tubo: baja (fundido a negro), aparece abajo del tubo de la Sala 04 y sube
    fn c4_viaje(&mut self, c: &mut Cap4, v: f32) {
        let (baja, negro, sube) = (2.6, 3.2, 11.0);
        if v < negro { c.tubo_baja[0] = 3.2 * suave(v / baja); }
        if v >= negro && c.una_vez(10) {
            c.tubo_baja[0] = 0.0; c.tubo_baja[1] = 3.2; c.etapa = Etapa::Puente; c.et_t = 0.0; self.progreso = self.progreso.max(2); self.progreso_sucio = true;
            for k in 0..6 { let p = Prop::Tabla; let ids = self.props.crear(&mut c.fis, p, w(1006.5, 4.6 - (k % 2) as f32 * 0.6, k as f32 * 0.13 + p.medio_alto() + 0.02), 90.0 + (k as f32 * 7.0) % 9.0); c.objs.push(Obj { prop: p, ids, nace: self.t - 1.0, disp: Some(1), puzzle: true }); }
            for (x, y, g) in [(1003.5, 5.0, 20.0), (1009.0, -5.5, 50.0)] { let ids = self.props.crear(&mut c.fis, Prop::Cubo, w(x, y, 0.42), g); c.objs.push(Obj { prop: Prop::Cubo, ids, nace: self.t - 1.0, disp: None, puzzle: false }); }
            // (borra lo de la Sala 03)
            let mut i = 0; while i < c.objs.len() { let x = c.fis.cuerpo(c.objs[i].ids[0]).map_or(0.0, |b| b.pos[0]); if x < 500.0 { let o = c.objs.remove(i); Props::borrar(&mut c.fis, &o); } else { i += 1; } }
            c.check = (w(cx::T1.0, cx::T1.1, -3.2), 0.0); self.c4_reaparecer(c); c.check = (w(cx::T1.0, cx::T1.1, 0.0), 0.0);
            self.dippy = [self.x - 0.6, self.y + 0.6, 1.4 - 3.2];
        }
        if v >= negro && v < sube { c.tubo_baja[1] = 3.2 * (1.0 - suave((v - (sube - 2.6)) / 2.6)); }
        if v >= sube { c.tubo_baja[1] = 0.0; c.tubo_quiere[1] = true; c.viaje = None; self.poner_objetivo(T::ObjFulgores0, 0.3); self.sonido.tocar("tubo_llega", 0.8, 1.0); }
    }
    fn c4_fin_recuerdo(&mut self, c: &mut Cap4, k: usize) {
        let n = c.fulgor.iter().filter(|f| f.is_some()).count();
        self.poner_objetivo([T::ObjFulgores0, T::ObjFulgores1, T::ObjFulgores2, T::ObjFulgores3][n.min(3)], 0.5);
        if k >= 3 { self.c5_fin_recuerdo(c, k); return; }
        match k {
            0 => { c.decir(23); c.decir(24); c.decir(25); }
            1 => { c.decir(35); c.decir(36); c.decir(37); }
            _ => { c.etapa = Etapa::Huida; c.et_t = 0.0; self.progreso = self.progreso.max(6); self.progreso_sucio = true; c.decir(47); self.sacudir(1.0, 5.0); self.sonido.tocar("olvido_ruge", 1.0, 1.0); self.c4_armar_huida(c); self.poner_objetivo(T::ObjEscapa, 0.5); }
        }
    }
    /// la huida: la pasarela de baldosas (cuerpos congelados que se caen al pasar el Olvido) y el Olvido atrás
    fn c4_armar_huida(&mut self, c: &mut Cap4) {
        for o in std::mem::take(&mut c.objs).into_iter() { if o.prop == Prop::Baldosa { Props::borrar(&mut c.fis, &o); } else { c.objs.push(o); } }
        let t = self.t; let mut x = cx::PASARELA.0 + 0.75;
        while x < cx::PASARELA.1 {
            let ids = self.props.crear(&mut c.fis, Prop::Baldosa, w(x, 0.0, cx::BALCON.1 - 0.06), 0.0);
            if let Some(b) = c.fis.cuerpo_mut(ids[0]) { b.congelado = true; }
            c.objs.push(Obj { prop: Prop::Baldosa, ids, nace: t - 1.0, disp: None, puzzle: false }); x += 1.5;
        }
        c.olvido = cx::BALCON.0 - 14.0;
        c.check = (w(cx::BALCON.0 + 3.0, 0.0, cx::BALCON.1), 0.0); self.c4_reaparecer(c);
    }

    // ------------------------------------------------------------------------------------------- el tacto ---
    /// los botones del capítulo en la pantalla: cuál, centro y radio
    fn c4_botones(&self) -> Vec<(Bot, f32, f32, f32)> {
        let (an, al) = self.pant; let k = al / 720.0; let Some(c) = self.c4.as_ref() else { return vec![] };
        if c.fin_t.is_some() { return vec![(Bot::Fin, an * 0.5, al * 0.78, 70.0 * k)]; }
        if c.recuerdo.is_some() || c.viaje.is_some() { return vec![]; }
        let mut v = vec![];
        if c.menu {
            let (cw, ch) = (128.0 * k, 118.0 * k); let (x0, y0) = (an * 0.5 - cw * 2.0, al * 0.5 - ch * 1.5 - 30.0 * k);
            for i in 0..12 { v.push((Bot::Item(i), x0 + (i % 4) as f32 * cw + cw * 0.5, y0 + (i / 4) as f32 * ch + ch * 0.45, 48.0 * k)); }
            v.push((Bot::BorrarTodo, an * 0.5 - 150.0 * k, y0 + ch * 3.0 + 40.0 * k, 34.0 * k)); v.push((Bot::Descongelar, an * 0.5 + 150.0 * k, y0 + ch * 3.0 + 40.0 * k, 34.0 * k));
            v.push((Bot::Cerrar, an * 0.5 + cw * 2.0 + 10.0 * k, y0 - 10.0 * k, 30.0 * k));
            return v;
        }
        let (mx, my) = (an - 130.0 * k, al - 160.0 * k);
        v.push((Bot::Moldear, mx, my, 66.0 * k));
        if c.saltar_ok { v.push((Bot::Saltar, an - 280.0 * k, al - 92.0 * k, 50.0 * k)); }
        if c.mold.agarre.is_some() {
            v.push((if c.etapa.c5() { Bot::Unir } else { Bot::Congelar }, mx - 12.0 * k, my - 150.0 * k, 46.0 * k));
            v.push((Bot::Lanzar, mx - 150.0 * k, my - 70.0 * k, 42.0 * k));
            v.push((Bot::Girar, mx - 140.0 * k, my - 190.0 * k, 38.0 * k));
            v.push((Bot::Mas, an - 46.0 * k, my - 230.0 * k, 28.0 * k)); v.push((Bot::Menos, an - 46.0 * k, my - 160.0 * k, 28.0 * k));
        }
        if c.crear_ok { v.push((Bot::Crear, an - 70.0 * k, al * 0.36, 40.0 * k)); v.push((Bot::Borrar, an - 170.0 * k, al * 0.36, 34.0 * k)); }
        v
    }
    /// un toque en el capítulo 4: true si fue en un botón (si no, la palanca o mirar)
    pub(super) fn c4_tocar(&mut self, x: f32, y: f32) -> bool {
        let Some(c) = self.c4.as_ref() else { return false };
        // (en un recuerdo: tocar lo saltea después de 3 s; en el diálogo, tocar la caja pasa a la siguiente)
        if let Some((_, rt)) = c.recuerdo { if rt > 3.0 { if let Some(c) = self.c4.as_mut() { c.recuerdo = Some((c.recuerdo.unwrap().0, crate::recuerdos::DURA + 0.01)); } } return true; }
        let (an, al) = self.pant; let k = al / 720.0;
        if c.linea.is_some() && y > al - 200.0 * k && x > an * 0.25 && x < an * 0.75 { if let Some(c) = self.c4.as_mut() { c.linea = None; } self.sonido.callar(); return true; }
        let bots = self.c4_botones();
        let Some(&(b, _, _, _)) = bots.iter().find(|(_, bx, by, r)| (x - bx).powi(2) + (y - by).powi(2) < (r * 1.15).powi(2)) else { return c.menu };
        let mut c = self.c4.take().unwrap(); let t = self.t;
        let ojo = c.ojo; let (sy, cy) = self.yaw.to_radians().sin_cos(); let (sp, cp) = self.pitch.to_radians().sin_cos(); let dir = [cp * cy, sp, -cp * sy];
        match b {
            Bot::Moldear => {
                if c.borrar {
                    if let Some(h) = c.fis.rayo(&c.mapa, v64(ojo), v64(dir), 30.0, &[]) { if let Some(id) = h.cuerpo {
                        if let Some(i) = c.objs.iter().position(|o| o.ids.contains(&id) && o.prop != Prop::Baldosa) { let o = c.objs.remove(i); if let Some(bb) = c.fis.cuerpo(id) { let p = v32(bb.pos); c.chispas(p, 22, [1.0, 0.45, 0.4, 1.0], 2.0, t); } if c.mold.agarrado().map_or(false, |a| o.ids.contains(&a)) { c.mold.olvidar(&mut c.fis); } Props::borrar(&mut c.fis, &o); self.sonido.tocar("borrar", 0.8, 1.0); } } }
                } else {
                    let puede: Vec<u32> = c.objs.iter().filter(|o| o.prop != Prop::Baldosa).flat_map(|o| o.ids.iter().copied()).collect();
                    let tocado = c.mold.disparo(&mut c.fis, &c.mapa, ojo, dir, self.yaw, t, &|id| puede.contains(&id));
                    if tocado == Some(c.boton_pared) && c.etapa == Etapa::Balanza && t - c.bp_t > 1.0 {
                        c.bp_t = t; self.sonido.tocar("boton_on", 0.8, 1.2);
                        let n = c.objs.iter().filter(|o| o.disp == Some(3) && o.prop == Prop::Cubo).count() + c.disp_cola.iter().filter(|d| d.0 == 3).count();
                        if n < 5 { c.disp_cola.push((3, Prop::Cubo, t + 0.6)); }
                    }
                    if !c.mold.pego { c.tiro_falla = Some((t, ojo, dir)); }
                }
            }
            Bot::Unir => {
                let cand: Vec<u32> = c.objs.iter().filter(|o| o.prop != Prop::Baldosa).flat_map(|o| o.ids.iter().copied()).collect();
                if let Some((a, b)) = c.mold.unir(&mut c.fis, &c.mapa, &cand) { if let (Some(pa), Some(pb)) = (c.fis.cuerpo(a).map(|x| x.pos), c.fis.cuerpo(b).map(|x| x.pos)) { let p = [((pa[0] + pb[0]) * 0.5) as f32, ((pa[1] + pb[1]) * 0.5) as f32, ((pa[2] + pb[2]) * 0.5) as f32]; c.chispas(p, 24, [1.0, 0.85, 0.4, 1.0], 2.0, t); } }
            }
            Bot::Congelar => { c.mold.soltar(&mut c.fis, true); if let Some(p) = c.mold.punto(&c.fis) { c.chispas(p, 10, [0.6, 0.95, 1.0, 1.0], 1.0, t); } }
            Bot::Lanzar => c.mold.lanzar(&mut c.fis, dir),
            Bot::Girar => { c.mold.rotar = !c.mold.rotar; self.sonido.tocar("ui_toque", 0.5, 1.0); }
            Bot::Mas => c.mold.distancia(1.2), Bot::Menos => c.mold.distancia(-1.2),
            Bot::Saltar => c.saltar_pide = true,
            Bot::Crear => { c.menu = true; c.borrar = false; self.sonido.tocar("ui_abrir", 0.7, 1.0); }
            Bot::Borrar => { c.borrar = !c.borrar; self.sonido.tocar("ui_toque", 0.6, 1.0); }
            Bot::Cerrar => { c.menu = false; self.sonido.tocar("ui_atras", 0.6, 1.0); }
            Bot::BorrarTodo => { for o in std::mem::take(&mut c.objs) { if o.prop == Prop::Baldosa { c.objs.push(o); } else { Props::borrar(&mut c.fis, &o); } } c.mold.olvidar(&mut c.fis); c.menu = false; self.sonido.tocar("borrar", 0.9, 0.8); }
            Bot::Descongelar => { for o in &c.objs { if o.prop == Prop::Baldosa { continue; } for &id in &o.ids { if let Some(bb) = c.fis.cuerpo_mut(id) { if bb.congelado { bb.congelado = false; bb.despertar(); } } } } c.menu = false; self.sonido.tocar("descongelar", 0.8, 1.0); }
            Bot::Item(i) => {
                let p = crate::props::MENU[i];
                let cuerpos: usize = c.objs.iter().map(|o| o.ids.len()).sum();
                if cuerpos + if p == Prop::Maniqui { 11 } else { 1 } <= 140 {
                    let d = c.fis.rayo(&c.mapa, v64(ojo), v64(dir), 4.0, &[]).map_or(3.2, |h| (h.t as f32 - 1.0).max(1.4));
                    let mut q = [ojo[0] + dir[0] * d, ojo[1] + dir[1] * d, ojo[2] + dir[2] * d];
                    let pie = c.jug.pos[1] - 0.95; q[1] = q[1].max(pie + p.medio_alto() + 0.1);
                    if p == Prop::Maniqui { q[1] = pie + 0.05; }
                    let ids = self.props.crear(&mut c.fis, p, q, self.yaw + 90.0);
                    c.objs.push(Obj { prop: p, ids, nace: t, disp: None, puzzle: false }); c.creados += 1;
                    c.chispas(q, 26, [0.5, 0.95, 1.0, 1.0], 2.2, t); self.sonido.tocar("crear", 0.85, 0.9 + 0.2 * c.f());
                    if p == Prop::Maniqui && c.objs.iter().filter(|o| o.prop == Prop::Maniqui).count() >= 2 { c.decir(44); }
                    if p == Prop::Pelota { c.decir(45); }
                } else { self.sonido.tocar("moldear_vacio", 0.6, 0.8); }
                c.menu = false;
            }
            Bot::Fin => { self.c4 = Some(c); self.c4_salir_al_menu(); return true; }
        }
        self.c4 = Some(c);
        true
    }
    pub fn c4_salir_al_menu(&mut self) {
        self.sonido.lazo("moldear_lazo", 0.0); self.sonido.lazo("olvido_lazo", 0.0); self.sonido.lazo("fulgor_lazo", 0.0); self.sonido.callar();
        self.c4 = None; self.a_fase(Fase::Menu); self.menu = 0; self.empezando = None; self.objetivo = None; self.menu_paso(0.0);
    }
    /// girando lo agarrado: el arrastre gira el objeto
    pub(super) fn c4_girar(&mut self, dx: f32, dy: f32, alto: f32) -> bool {
        let Some(c) = self.c4.as_mut() else { return false };
        if !c.mold.rotar || c.mold.agarre.is_none() { return false; }
        c.mold.rotar_por(dx, dy, alto); true
    }
    pub(super) fn c4_ojo(&self) -> Option<V3> { self.c4.as_ref().map(|c| c.ojo) }

    // ------------------------------------------------------------------------------------------ el dibujo ---
    pub(super) fn c4_items(&self, ojo: V3, out: &mut Vec<ItemDin>) {
        let Some(c) = self.c4.as_ref() else { return };
        let px = c.jug.pos[0]; let id = jxmotor::mat::id();
        if px > 1900.0 { self.c5_items(c, out); }
        else if px < 500.0 {
            let vista = self.c3_vista(); self.otro.items(&vista, ojo, out);
            out.extend(self.complejo.salas[0].items.iter().cloned());
        } else {
            for s in self.complejo.salas.iter().skip(1) { if s.x1 > px - 48.0 && s.x0 < px + 48.0 { out.extend(s.items.iter().cloned()); } }
            // (el domo de neuronas de afuera: la copia agrandada del de la Sala 03)
            self.otro.domo_copia(cx::DOMO4.0, cx::DOMO4.1, 0.6 + 0.15 * (self.t * 0.7).sin(), out);
        }
        let it = |m: i64, mat: i64, mm: [f32; 16], p: V3, r: f32| ItemDin { m, s0: 0, sn: 0, mat, mm, esf: [p[0], p[1], p[2], r], fl: 0, h: vec![] };
        let fixn = |mut i: ItemDin, n: u32| { i.sn = n; i };
        let n_de = |m: i64| self.complejo_n(m);
        // las puertas (las hojas se encogen hacia el marco al abrirse)
        for (k, p) in self.complejo.puertas.iter().enumerate() {
            if (p.x - px).abs() > 50.0 { continue; }
            let u = suave(c.abre[k]); if u > 0.99 { continue; }
            let hw = p.ancho * 0.5 * (1.0 - u);
            for s in [-1.0f32, 1.0] {
                let cy_ = p.y + s * (p.ancho * 0.5 - hw * 0.5);
                let mm = crate::decor::matriz(&crate::malla::rot_y(90.0), [hw, p.alto, 1.0], w(p.x, cy_, p.piso));
                out.push(fixn(it(self.complejo.m_hoja.0, self.complejo.m_hoja.1, mm, w(p.x, cy_, p.piso + p.alto * 0.5), p.alto), n_de(self.complejo.m_hoja.0)));
            }
        }
        // los botones (la placa baja y se prende)
        for (k, b) in self.complejo.botones.iter().enumerate() {
            if (b.x - px).abs() > 60.0 { continue; }
            let on = c.on[k] as usize;
            if b.cuadrado { let (m, mats) = self.complejo.m_balanza; let mm = crate::decor::matriz(&crate::malla::ID3, [1.0; 3], w(b.x, b.y, 0.06 - 0.04 * on as f32)); out.push(fixn(it(m, mats[on], mm, w(b.x, b.y, 0.0), 2.0), n_de(m))); }
            else {
                let (mb, tb, mp, mats) = self.complejo.m_boton;
                out.push(fixn(it(mb, tb, crate::decor::matriz(&crate::malla::ID3, [1.0; 3], w(b.x, b.y, 0.0)), w(b.x, b.y, 0.0), 1.0), n_de(mb)));
                out.push(fixn(it(mp, mats[on], crate::decor::matriz(&crate::malla::ID3, [1.0; 3], w(b.x, b.y, 0.14 - 0.05 * on as f32)), w(b.x, b.y, 0.1), 1.0), n_de(mp)));
            }
        }
        // el medidor de la balanza (una barra en la pared que se llena con el peso)
        if (cx::BALANZA.0 - px).abs() < 40.0 {
            let (m, mats) = self.complejo.m_medidor; let llen = (c.kg[1] / 110.0).clamp(0.0, 1.0);
            let mm = crate::decor::matriz(&crate::malla::ID3, [1.0, 0.05 + 2.4 * llen, 1.0], w(cx::S6.0 + 0.06, cx::BALANZA.1, 0.6));
            out.push(fixn(it(m, mats[(llen * 5.0).round() as usize], mm, w(cx::S6.0, cx::BALANZA.1, 1.5), 2.0), n_de(m)));
        }
        // los tubos (la plataforma y el panel de la puerta)
        for (k, tb) in self.complejo.tubos.iter().enumerate() {
            if (tb.x - px).abs() > 60.0 { continue; }
            let (m, t) = self.complejo.m_plataforma; out.push(fixn(it(m, t, crate::decor::matriz(&crate::malla::ID3, [1.0; 3], w(tb.x, tb.y, -c.tubo_baja[k])), w(tb.x, tb.y, 0.0), 1.2), n_de(m)));
            let u = suave(c.tubo_abre[k]); if u < 0.99 {
                let (dx, dy) = (tb.ang.to_radians().cos(), tb.ang.to_radians().sin()); let r = cx::TUBO_R * (std::f32::consts::PI / 8.0).cos();
                let (m, t) = self.complejo.m_vidrio; let mm = crate::decor::matriz(&crate::malla::rot_y(tb.ang - 90.0), [1.0; 3], w(tb.x + dx * r, tb.y + dy * r, 0.15 + u * (cx::TUBO_H + 0.2) - c.tubo_baja[k]));
                out.push(fixn(it(m, t, mm, w(tb.x, tb.y, 1.5), 2.0), n_de(m)));
            }
        }
        // la puerta de la jaula y el botón de pared
        if (cx::JAULA.0 - px).abs() < 40.0 {
            let u = suave(c.jaula_abre); let (j0, j1, k0, _) = cx::JAULA; let (m, t) = self.complejo.m_jaula;
            out.push(fixn(it(m, t, crate::decor::matriz(&crate::malla::ID3, [1.0; 3], w((j0 + j1) * 0.5, k0, u * (cx::JAULA_H + 0.1))), w((j0 + j1) * 0.5, k0, 2.0), 3.0), n_de(m)));
            let b = cx::BOTON_PARED; let (m, mats) = self.complejo.m_boton_pared; let on = (self.t - c.bp_t < 0.5) as usize;
            out.push(fixn(it(m, mats[on], crate::decor::matriz(&crate::malla::ID3, [1.0; 3], w(b.0 + 0.12 - 0.05 * on as f32, b.1, b.2)), w(b.0, b.1, b.2), 0.5), n_de(m)));
        }
        // el portal del final
        if c.etapa >= Etapa::Huida { let (m, t) = self.complejo.m_portal; let s = 1.0 + 0.04 * (self.t * 3.0).sin(); out.push(fixn(it(m, t, crate::decor::matriz(&crate::malla::ID3, [s; 3], w(cx::PORTAL_X, 0.0, cx::BALCON.1 + 2.0)), w(cx::PORTAL_X, 0.0, cx::BALCON.1 + 2.0), 3.0), n_de(m))); }
        let _ = id;
        // los objetos
        self.props.items(&c.fis, &c.objs, c.mold.agarrado(), self.t, out);
        // Dippy
        let d = self.dippy; let cuadro = self.cara.0.cuadro(self.t - self.cara.1, if c.linea.map_or(false, |l| textos::C4[l.0].0 == 1) { self.sonido.boca() } else { 0.0 });
        let mut pose = self.dippy_pose; pose.cabeza[1] += self.dippy_incl;
        let (ax, ay) = (0.05 * (self.t * 0.9).sin(), 0.035 * (self.t * 1.8).sin());
        self.interior.dippy.items(w(d[0] + ax, d[1] + ay, d[2]), self.dippy_yaw, cuadro, &pose, out);
    }
    pub(super) fn complejo_n(&self, m: i64) -> u32 { self.complejo_ni.get(&m).copied().unwrap_or(0) }

    pub(super) fn c4_luz(&self) -> Luz {
        let Some(c) = self.c4.as_ref() else { return self.c3_luz() };
        if c.jug.pos[0] < 500.0 { return self.c3_luz(); }
        if c.jug.pos[0] > 1900.0 { return self.c5_luz(c); }
        let amb = |col: [f32; 3], k: f32| lin3(col).map(|x| x * k);
        let olv = if c.etapa == Etapa::Huida { 0.5 } else { 1.0 };
        Luz { sol: norm([0.3, 0.9, 0.2]), sol_c: amb([0.95, 0.97, 1.0], 0.55 * olv), amb_s: amb([0.92, 0.95, 1.0], 1.0 * olv), amb_g: amb([0.7, 0.72, 0.75], 0.7 * olv),
            nie: Niebla { c: [0.0, 0.004, 0.012], a: 70.0, b: 340.0, m: 0.55, s: [0.0; 3] }, expo: EXPO }
    }
    /// las partículas, el haz del Moldeador, los fulgores, el Olvido
    pub(super) fn c4_efectos(&self, ojo: V3, der: V3, arr: V3) -> Vec<(u32, Vec<f32>)> {
        let Some(c) = self.c4.as_ref() else { return vec![] };
        let t = self.t; let cab = |d: V3, a: V3| { let mut v = Vec::with_capacity(4096); v.extend_from_slice(&d); v.extend_from_slice(&a); v };
        let part = |v: &mut Vec<f32>, p: V3, c: [f32; 4], s: f32, tile: f32| { v.extend_from_slice(&[p[0], p[1], p[2], c[0], c[1], c[2], c[3], 0.0, 0.0, s, 0.0, tile, 0.0, 0.0, 0.0, 0.0]); };
        let (mut alfa, mut suma) = (cab(der, arr), cab(der, arr));
        for p in &c.parts {
            let u = ((t - p.t0) / p.vida).clamp(0.0, 1.0); let u4 = (u * 4.0).floor() / 4.0;
            let col: [f32; 4] = std::array::from_fn(|k| p.c0[k] + (p.c1[k] - p.c0[k]) * u4);
            part(if p.suma { &mut suma } else { &mut alfa }, p.p, col, p.tam[0] + (p.tam[1] - p.tam[0]) * u4, p.tile);
        }
        // el haz: una curva (Bézier) del caño al punto agarrado, que se dobla cuando lo agarrado se atrasa
        let fr = crate::malla::norm(crate::malla::sub(c.ojo, c.ojo_ant)); let _ = fr;
        let (sy, cy) = self.yaw.to_radians().sin_cos(); let (sp, cp) = self.pitch.to_radians().sin_cos(); let dir = [cp * cy, sp, -cp * sy];
        let cano = [ojo[0] + dir[0] * 0.55 + der[0] * 0.26 - arr[0] * 0.2, ojo[1] + dir[1] * 0.55 + der[1] * 0.26 - arr[1] * 0.2, ojo[2] + dir[2] * 0.55 + der[2] * 0.26 - arr[2] * 0.2];
        if let (Some(a), Some(fin)) = (c.mold.agarre.as_ref(), c.mold.punto(&c.fis)) {
            let ctl = [cano[0] + dir[0] * a.dist * 0.6, cano[1] + dir[1] * a.dist * 0.6, cano[2] + dir[2] * a.dist * 0.6];
            let n = 28;
            for i in 0..=n {
                let s = i as f32 / n as f32; let (a0, a1, a2) = ((1.0 - s) * (1.0 - s), 2.0 * s * (1.0 - s), s * s);
                let q = [cano[0] * a0 + ctl[0] * a1 + fin[0] * a2, cano[1] * a0 + ctl[1] * a1 + fin[1] * a2, cano[2] * a0 + ctl[2] * a1 + fin[2] * a2];
                let ola = 0.6 + 0.4 * ((s * 14.0 - t * 18.0).sin() * 0.5 + 0.5);
                part(&mut suma, q, [0.25 * ola, 0.75 * ola, 1.0 * ola, 1.0], 0.07 + 0.03 * s, 1.0);
                if i % 2 == 0 { part(&mut suma, q, [0.8, 0.97, 1.0, 1.0], 0.025, 1.0); }
            }
            let l = 0.7 + 0.3 * (t * 20.0).sin(); part(&mut suma, fin, [0.3 * l, 0.8 * l, 1.0 * l, 1.0], 0.32, 1.0); part(&mut suma, cano, [0.4, 0.9, 1.0, 1.0], 0.12, 1.0);
        }
        if let Some((t0, o, d)) = c.tiro_falla { let u = (t - t0) / 0.18; if u < 1.0 { for i in 0..14 { let s = i as f32 * 0.7 * (0.3 + u); let q = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s]; part(&mut suma, q, [0.3 * (1.0 - u), 0.7 * (1.0 - u), 1.0 * (1.0 - u), 1.0], 0.04, 1.0); } } }
        // los fulgores: un núcleo dorado que late, motas que giran y una columna de luz
        for k in 0..3 {
            if c.fulgor[k].is_some() || c.etapa > Etapa::Taller { continue; }
            let (fx, fy, fh) = cx::FULGORES[k]; if (fx - c.jug.pos[0]).abs() > 45.0 { continue; }
            let p = w(fx, fy, fh + 0.12 * (t * 1.3).sin()); let l = 0.8 + 0.2 * (t * 2.6).sin();
            part(&mut suma, p, [1.0 * l, 0.85 * l, 0.55 * l, 1.0], 0.9, 1.0); part(&mut suma, p, [1.0, 0.97, 0.88, 1.0], 0.34, 1.0);
            for i in 0..10 { let a = t * (1.1 + i as f32 * 0.07) + i as f32 * 0.63; let r = 0.45 + 0.15 * ((t + i as f32) * 1.7).sin(); let q = [p[0] + a.cos() * r, p[1] + (a * 1.3).sin() * 0.3, p[2] + a.sin() * r]; part(&mut suma, q, [1.0, 0.8, 0.5, 1.0], 0.05, 0.0); }
            for i in 0..12 { let hh = ((t * 0.6 + i as f32 / 12.0) % 1.0) * 6.0; let a = 0.16 * (1.0 - hh / 6.0); part(&mut suma, [p[0], p[1] - 1.0 + hh, p[2]], [a, 0.8 * a, 0.5 * a, 1.0], 0.34, 1.0); }
        }
        // el Olvido: un muro de celdas negras con el borde que arde rosa y blanco (como el portal, al revés)
        if c.etapa == Etapa::Huida {
            let x = c.olvido; let (h0, h1) = (-3.0, cx::S7.4);
            let mut hh = h0;
            while hh < h1 {
                let mut yy = -15.0;
                while yy < 15.0 {
                    let n = ((yy * 1.3 + hh * 0.7 + t * 2.0).sin() * 0.5 + (yy * 0.37 - hh * 0.53 - t * 1.3).sin() * 0.5) * 0.9;
                    let p = w(x + n, yy, hh); part(&mut alfa, p, [0.0, 0.0, 0.0, 1.0], 1.05, 1.0);
                    let b = w(x + n + 0.45, yy, hh); let tit = 0.75 + 0.25 * (t * 23.0 + yy * 3.0 + hh * 5.0).sin();
                    part(&mut suma, b, [1.0 * tit, 0.4 * tit, 0.85 * tit, 0.5], 0.5, 1.0);
                    yy += 0.9;
                }
                hh += 0.9;
            }
        }
        // las motas del vacío
        if c.jug.pos[0] > 500.0 && !c.etapa.c5() {
            for k in 0..30u32 {
                let h = |s_: u32| (((k * 7919 + s_ * 104729) as f32 * 0.0001234).sin() * 43758.545).fract().abs();
                let pos: [f32; 3] = std::array::from_fn(|i| { let b = h(i as u32) * 14.0 + [0.05, 0.03, -0.04][i] * t; ojo[i] + ((b - ojo[i]).rem_euclid(14.0) - 7.0) });
                let a = 0.3 * (0.5 + 0.5 * (t * 0.7 + k as f32).sin()); let negra = c.etapa >= Etapa::Balanza && k % 3 == 0;
                if negra { part(&mut alfa, pos, [0.02, 0.02, 0.03, 0.8], 0.03, 1.0); } else { part(&mut suma, pos, [0.35 * a, 0.8 * a, 1.0 * a, 1.0], 0.022, 1.0); }
            }
        }
        if c.etapa.c5() { for (p, col, s, sm) in self.c5_particulas(c) { part(if sm { &mut suma } else { &mut alfa }, p, col, s, 1.0); } }
        let mut out = vec![(EF_PART_ALFA, alfa), (EF_PART_SUMA, suma)];
        out.retain(|e| e.1.len() > 6);
        out
    }

    // ----------------------------------------------------------------------------------------- la pantalla ---
    pub(super) fn c4_hud(&self, ancho: f32, alto: f32, grupos: &mut Vec<(i64, Vec<f32>)>, f: &mut Vec<f32>) {
        let Some(c) = self.c4.as_ref() else { return };
        let k = alto / 720.0; let idi = self.ajustes.idioma; let t = self.t;
        let mut v = vec![]; let mut ic = vec![];
        // el recuerdo (tapa todo)
        if let Some((rk, rt)) = c.recuerdo {
            crate::recuerdos::hud(rk, rt, ancho, alto, &self.tx4_rec, grupos);
            let (q, tx) = textos::C4[[50, 51, 53, 82, 83, 84][rk.min(5)]]; let s = tx[idi as usize];
            let lt = rt - 3.0; if lt > 0.0 && !(rk == 1 && rt > 11.0) { self.caja_dialogo(ancho, alto, alto * 0.1, if q == 3 { Quien::Narra } else { Quien::Tom }, s, lt, false, &mut v, f); }
            if rk == 1 && rt > 11.0 { let s2 = textos::C4[52].1[idi as usize]; self.caja_dialogo(ancho, alto, alto * 0.1, Quien::Tom, s2, rt - 11.0, false, &mut v, f); }
            let tit = textos::t(idi, [T::Recuerdo1, T::Recuerdo2, T::Recuerdo3, T::Recuerdo4, T::Recuerdo5, T::Recuerdo6][rk.min(5)]); let a = tramo(rt, 0.6, 1.4) * (1.0 - tramo(rt, 4.0, 5.0));
            hud::texto_fino(f, ancho * 0.5 - hud::ancho_fino(30.0 * k, 4.0 * k, tit) * 0.5, alto * 0.16, 30.0 * k, 4.0 * k, [1.0, 0.95, 0.85, a], tit);
            grupos.push((TEX_HUD, v)); return;
        }
        // el viaje en el tubo: el negro (con la charla)
        if let Some(vj) = c.viaje { let n = tramo(vj, 1.6, 2.9) * (1.0 - tramo(vj, 9.0, 10.8)); if n > 0.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, n]); } }
        // el final: el cartel
        if let Some(f0) = c.fin_t {
            let e = t - f0; let bl = 1.0 - tramo(e, 0.3, 2.2);
            hud::rect(&mut v, 0.0, 0.0, ancho, alto, [0.01, 0.02, 0.04, tramo(e, 0.0, 1.5)]);
            if bl > 0.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [1.0, 1.0, 1.0, bl]); }
            let a = tramo(e, 1.8, 3.0);
            let s1 = textos::t(idi, if c.etapa.c5() { T::FinCap5 } else { T::FinCap4 }); let s2 = textos::t(idi, T::Continuara);
            hud::texto_fino(f, ancho * 0.5 - hud::ancho_fino(44.0 * k, 8.0 * k, s1) * 0.5, alto * 0.24, 44.0 * k, 8.0 * k, [1.0, 1.0, 1.0, a], s1);
            hud::texto_fino(f, ancho * 0.5 - hud::ancho_fino(24.0 * k, 2.0 * k, s2) * 0.5, alto * 0.34, 24.0 * k, 2.0 * k, [0.6, 0.9, 1.0, a], s2);
            let dur = f0 - c.t0; let lineas = [(T::Tiempo, format!("{}:{:02}", (dur / 60.0) as i32, (dur % 60.0) as i32)), (T::Creados, c.creados.to_string()), (T::Caidas, (c.caidas + c.alcanzado).to_string())];
            for (i, (q, val)) in lineas.iter().enumerate() { let y = alto * 0.46 + i as f32 * 40.0 * k; let a2 = tramo(e, 2.4 + i as f32 * 0.3, 3.0 + i as f32 * 0.3);
                hud::texto_fino(f, ancho * 0.5 - 250.0 * k, y, 18.0 * k, 3.0 * k, [1.0, 1.0, 1.0, 0.7 * a2], textos::t(idi, *q)); hud::texto_fino(f, ancho * 0.5 + 150.0 * k, y, 18.0 * k, 1.0 * k, [1.0, 1.0, 1.0, a2], val); }
            for (b, bx, by, r) in self.c4_botones() { if b == Bot::Fin { hud::redondo(&mut v, bx - r * 2.2, by - r * 0.45, r * 4.4, r * 0.9, r * 0.45, [0.1, 0.35, 0.55, 0.8 * a]); let s = textos::t(idi, T::Menu); hud::texto_fino(f, bx - hud::ancho_fino(18.0 * k, 3.0 * k, s) * 0.5, by - 10.0 * k, 18.0 * k, 3.0 * k, [1.0, 1.0, 1.0, a], s); } }
            grupos.push((TEX_HUD, v)); return;
        }
        // la mira
        let ag = c.mold.agarre.is_some();
        hud::disco(&mut v, ancho * 0.5, alto * 0.5, 3.6 * k, [0.0, 0.0, 0.0, 0.45]); hud::disco(&mut v, ancho * 0.5, alto * 0.5, 2.2 * k, if c.borrar { [1.0, 0.45, 0.4, 0.95] } else if ag { [0.5, 0.95, 1.0, 1.0] } else { [1.0, 1.0, 1.0, 0.95] });
        if ag { hud::anillo(&mut v, ancho * 0.5, alto * 0.5, 14.0 * k, 2.0 * k, [0.5, 0.95, 1.0, 0.6]); }
        // los botones del Moldeador: un disco de vidrio, el ícono y el nombre
        let icono = |ic: &mut Vec<f32>, cxp: f32, cyp: f32, l: f32, cel: usize, col: [f32; 4]| { let (u0, v0) = ((cel % 4) as f32 * 0.25, (cel / 4) as f32 / 3.0);
            super::cap3::quad_hud(ic, [(cxp - l, cyp - l), (cxp + l, cyp - l), (cxp + l, cyp + l), (cxp - l, cyp + l)], [(u0, v0), (u0 + 0.25, v0), (u0 + 0.25, v0 + 1.0 / 3.0), (u0, v0 + 1.0 / 3.0)], col); };
        let mut items = vec![];
        for (b, bx, by, r) in self.c4_botones() {
            match b {
                Bot::Item(i) => { items.push((i, bx, by, r)); continue; }
                Bot::Fin => continue,
                _ => {}
            }
            let activo = (b == Bot::Girar && c.mold.rotar) || (b == Bot::Borrar && c.borrar);
            let base = if activo { [0.15, 0.55, 0.8, 0.55] } else { [0.05, 0.15, 0.28, 0.35] };
            if c.menu && !matches!(b, Bot::BorrarTodo | Bot::Descongelar | Bot::Cerrar) { continue; }
            if matches!(b, Bot::BorrarTodo | Bot::Descongelar) { hud::redondo(&mut v, bx - r * 3.6, by - r * 0.7, r * 7.2, r * 1.4, r * 0.6, [0.1, 0.3, 0.5, 0.7]); let s = textos::t(idi, if b == Bot::BorrarTodo { T::BorrarTodo } else { T::Descongelar }); hud::texto_fino(f, bx - hud::ancho_fino(14.0 * k, 2.0 * k, s) * 0.5, by - 8.0 * k, 14.0 * k, 2.0 * k, [1.0; 4], s); continue; }
            if b == Bot::Cerrar { hud::disco(&mut v, bx, by, r, [0.05, 0.1, 0.2, 0.8]); hud::texto_fino(f, bx - 7.0 * k, by - 11.0 * k, 22.0 * k, 0.0, [1.0; 4], "x"); continue; }
            hud::disco(&mut v, bx, by, r, base); hud::anillo(&mut v, bx, by, r, 2.0 * k, [1.0, 1.0, 1.0, 0.55]);
            // (el de moldear invita a tocarlo al principio: una onda)
            if b == Bot::Moldear && c.etapa == Etapa::Sala03 && c.mold.agarrado().is_none() && c.et_t > 6.0 { let u = (t / 1.4).fract(); hud::anillo(&mut v, bx, by, r * (1.0 + 0.5 * u), 2.0 * k, [0.5, 0.95, 1.0, 0.6 * (1.0 - u) * (1.0 - u)]); }
            if b == Bot::Congelar && c.etapa == Etapa::Puente && c.dichas & (1 << 12) == 0 { let u = (t / 1.2).fract(); hud::anillo(&mut v, bx, by, r * (1.0 + 0.5 * u), 2.0 * k, [0.5, 0.95, 1.0, 0.7 * (1.0 - u) * (1.0 - u)]); }
            let (cel, nom) = match b {
                Bot::Moldear => if c.borrar { (7, T::Borrar) } else if ag { (1, T::Soltar) } else { (0, T::Moldear) },
                Bot::Congelar => (2, T::Congelar), Bot::Unir => (8, T::Unir), Bot::Lanzar => (4, T::Lanzar), Bot::Girar => (3, T::GirarObj), Bot::Saltar => (5, T::Brincar), Bot::Crear => (6, T::Crear), Bot::Borrar => (7, T::Borrar),
                Bot::Mas => (99, T::Narra), Bot::Menos => (98, T::Narra), _ => (99, T::Narra),
            };
            if cel < 12 { icono(&mut ic, bx, by - r * 0.12, r * 0.55, cel, if b == Bot::Moldear && c.borrar { [1.0, 0.5, 0.45, 1.0] } else { [1.0; 4] }); }
            else { hud::texto_fino(f, bx - 8.0 * k, by - 14.0 * k, 26.0 * k, 0.0, [1.0; 4], if b == Bot::Mas { "+" } else { "-" }); }
            let s = textos::t(idi, nom); if !s.is_empty() { let tt = 11.0 * k; hud::texto_fino(f, bx - hud::ancho_fino(tt, 2.0 * k, s) * 0.5, by + r * 0.48, tt, 2.0 * k, [1.0, 1.0, 1.0, 0.85], s); }
        }
        // el menú de crear: un panel de vidrio con los 12 objetos
        if c.menu {
            let (cw, ch) = (128.0 * k, 118.0 * k); let (x0, y0) = (ancho * 0.5 - cw * 2.0, alto * 0.5 - ch * 1.5 - 30.0 * k);
            let mut panel = vec![]; hud::redondo(&mut panel, x0 - 20.0 * k, y0 - 30.0 * k, cw * 4.0 + 40.0 * k, ch * 3.0 + 110.0 * k, 22.0 * k, [0.02, 0.07, 0.14, 0.82]);
            hud::redondo_borde(&mut panel, x0 - 20.0 * k, y0 - 30.0 * k, cw * 4.0 + 40.0 * k, ch * 3.0 + 110.0 * k, 22.0 * k, 2.0 * k, [0.5, 0.9, 1.0, 0.5]);
            grupos.push((TEX_HUD, panel));
            let s = textos::t(idi, T::Crear); hud::texto_fino(f, x0, y0 - 24.0 * k, 16.0 * k, 4.0 * k, [0.6, 0.95, 1.0, 1.0], s);
            let mut icos = vec![];
            for (i, bx, by, r) in items {
                hud::redondo(&mut v, bx - r, by - r, r * 2.0, r * 2.0, 12.0 * k, [0.08, 0.2, 0.34, 0.6]);
                let (u0, v0) = ((i % 4) as f32 * 0.25, (i / 4) as f32 / 3.0);
                super::cap3::quad_hud(&mut icos, [(bx - r * 0.85, by - r * 0.85), (bx + r * 0.85, by - r * 0.85), (bx + r * 0.85, by + r * 0.85), (bx - r * 0.85, by + r * 0.85)], [(u0, v0), (u0 + 0.25, v0), (u0 + 0.25, v0 + 1.0 / 3.0), (u0, v0 + 1.0 / 3.0)], [1.0; 4]);
                let n = crate::props::MENU[i].nombre(idi); let tt = 12.0 * k; hud::texto_fino(f, bx - hud::ancho_fino(tt, 1.0 * k, n) * 0.5, by + r + 4.0 * k, tt, 1.0 * k, [1.0, 1.0, 1.0, 0.9], n);
            }
            grupos.push((TEX_HUD, v)); grupos.push((self.tx4[0], icos)); grupos.push((self.tx4[1], ic));
            return;
        }
        // el peso de la balanza (sobre el medidor, en la pantalla: kg)
        if c.etapa == Etapa::Balanza && c.preso && c.kg[1] > 1.0 {
            let s = format!("{:.0} / 110 {}", c.kg[1], textos::t(idi, T::Kg)); let tt = 16.0 * k;
            hud::texto_fino(f, ancho * 0.5 - hud::ancho_fino(tt, 2.0 * k, &s) * 0.5, alto * 0.62, tt, 2.0 * k, if c.on[1] { [0.5, 1.0, 1.0, 1.0] } else { [1.0, 1.0, 1.0, 0.85] }, &s);
        }
        // el diálogo (abajo, sin barras: se juega mientras se habla)
        if let Some((lk, lt, toda, _)) = c.linea {
            let (q, tx) = textos::C4[lk]; let s = tx[idi as usize];
            self.caja_dialogo(ancho, alto, 0.0, match q { 0 => Quien::Tom, 1 => Quien::Dippy, _ => Quien::Narra }, s, lt.max(0.0), toda, &mut v, f);
        }
        // el fundido al caer o al alcanzarte el Olvido
        if let Some(f0) = c.fundido { let e = t - f0; let n = 1.0 - tramo(e, 0.25, 0.9); if n > 0.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, n]); } }
        // (el Olvido cerca: el borde de la pantalla se oscurece y tiembla)
        if c.etapa == Etapa::Huida { let d = c.jug.pos[0] - c.olvido; let a = (1.0 - d / 12.0).clamp(0.0, 0.85); if a > 0.0 { hud::degradado(&mut v, 0.0, 0.0, ancho * 0.25, alto, [0.0, 0.0, 0.0, a], [0.0; 4]); } }
        grupos.push((TEX_HUD, v)); grupos.push((self.tx4[1], ic));
    }
    /// la pistola en la mano (con el retroceso al disparar el Moldeador)
    pub(super) fn c4_mano(&self, ancho: f32, alto: f32) -> Vec<(i64, Vec<f32>)> {
        let Some(c) = self.c4.as_ref() else { return vec![] };
        if c.recuerdo.is_some() || c.fin_t.is_some() || c.viaje.map_or(false, |v| v > 1.8 && v < 10.5) { return vec![]; }
        let e = self.t - c.mold.tiro; let retro = if e < 0.25 { (1.0 - e / 0.25).powi(2) } else { 0.0 };
        self.c3_pistola(ancho, alto, -retro * alto * 0.05)
    }
}

// ------------------------------------------------------------------------------------------------ para las pruebas ---
impl Juego {
    /// mirar hacia un punto del plano (x, y, alto)
    pub fn c4_mirar_a(&mut self, x: f32, y: f32, h: f32) {
        let o = self.ojo(); let p = w(x, y, h); let d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
        self.yaw = (-d[2]).atan2(d[0]).to_degrees(); self.pitch = d[1].atan2((d[0] * d[0] + d[2] * d[2]).sqrt()).to_degrees();
    }
    /// apretar un botón del capítulo por su nombre (moldear, congelar, lanzar, girar, mas, menos, saltar, crear, borrar,
    /// item0..item11, fin); false si no está en la pantalla
    pub fn c4_apretar(&mut self, cual: &str) -> bool {
        let b = self.c4_botones().into_iter().find(|(b, ..)| format!("{b:?}").to_lowercase().replace(['(', ')'], "") == cual);
        let Some((_, x, y, _)) = b else { return false }; self.c4_tocar(x, y)
    }
    /// el jugador a un punto del plano (los pies), mirando hacia yaw
    pub fn c4_poner(&mut self, x: f32, y: f32, h: f32, yaw: f32) {
        let Some(mut c) = self.c4.take() else { return }; c.check = (w(x, y, h), yaw); self.c4_reaparecer(&mut c); self.c4 = Some(c);
    }
    /// los objetos: (qué es, centro en el plano, congelado)
    pub fn c4_objetos(&self) -> Vec<(crate::props::Prop, [f32; 3], bool)> {
        let Some(c) = self.c4.as_ref() else { return vec![] };
        c.objs.iter().filter_map(|o| { let b = c.fis.cuerpo(*o.ids.first()?)?; Some((o.prop, [b.pos[0] as f32, -b.pos[2] as f32, b.pos[1] as f32], b.congelado)) }).collect()
    }
    /// la etapa, cuántos fulgores, si está agarrando algo y la línea que se ve
    pub fn c4_estado(&self) -> Option<(u8, usize, bool, Option<usize>, [f32; 3])> {
        let c = self.c4.as_ref()?; Some((c.etapa as u8, c.fulgor.iter().filter(|f| f.is_some()).count(), c.mold.agarre.is_some(), c.linea.map(|l| l.0), [c.jug.pos[0], -c.jug.pos[2], c.jug.pos[1] - 0.95]))
    }
    /// (para las pruebas) lo agarrado: giro en el mundo (grados) y distancia
    pub fn c4_bot_fijar(&mut self, yaw_obj: Option<f32>, dist: Option<f32>) { let y = self.yaw; if let Some(c) = self.c4.as_mut() { c.mold.fijar(y, yaw_obj, dist); } }
    /// (para las pruebas) dónde está lo agarrado (plano) y si el jugador pisa algo
    pub fn c4_bot_agarrado(&self) -> Option<[f32; 3]> { let c = self.c4.as_ref()?; let p = c.mold.punto(&c.fis)?; Some([p[0], -p[2], p[1]]) }
    pub fn c4_bot_suelo(&self) -> bool { self.c4.as_ref().map_or(false, |c| c.jug.suelo) }
    pub fn c4_bot_saltar_recuerdo(&mut self) { if let Some(c) = self.c4.as_mut() { if let Some((k, _)) = c.recuerdo { c.recuerdo = Some((k, crate::recuerdos::DURA - 0.5)); } } }
    /// (para las pruebas) el jugador con los pies justo en (x, y, h), sin buscar el piso
    pub fn c4_bot_poner(&mut self, x: f32, y: f32, h: f32, yaw: f32) {
        let Some(c) = self.c4.as_mut() else { return }; let p = w(x, y, h); c.jug.pos = [p[0], p[1] + 0.96, p[2]]; c.jug.vel = [0.0; 3]; self.yaw = yaw; self.pitch = 0.0;
    }
    /// (para las pruebas) el centro de lo agarrado (plano)
    pub fn c4_bot_centro(&self) -> Option<[f32; 3]> { let c = self.c4.as_ref()?; let b = c.fis.cuerpo(c.mold.agarrado()?)?; Some([b.pos[0] as f32, -b.pos[2] as f32, b.pos[1] as f32]) }
    /// (para las pruebas) crear un objeto en el plano (los pies a h) y devolver su número
    pub fn c4_bot_crear(&mut self, p: Prop, x: f32, y: f32, h: f32, yaw: f32) -> usize {
        let t = self.t; let ids = self.props.crear(&mut self.c4.as_mut().unwrap().fis, p, w(x, y, h + p.medio_alto()), yaw);
        let c = self.c4.as_mut().unwrap(); c.objs.push(Obj { prop: p, ids, nace: t - 1.0, disp: None, puzzle: false }); c.objs.len() - 1
    }
    /// (para las pruebas) soldar dos objetos (como UNIR) y la posición de un objeto (plano)
    pub fn c4_bot_unir(&mut self, i: usize, k: usize) {
        let c = self.c4.as_mut().unwrap(); let (a, b) = (c.objs[i].ids[0], c.objs[k].ids[0]);
        let (pa, pb) = (c.fis.cuerpo(a).unwrap().pos, c.fis.cuerpo(b).unwrap().pos); let d = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]]; let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt();
        if let Some(x) = c.fis.cuerpo_mut(a) { x.no_choca.push(b); } if let Some(x) = c.fis.cuerpo_mut(b) { x.no_choca.push(a); }
        c.fis.unir(a, b, [(pa[0] + pb[0]) * 0.5, (pa[1] + pb[1]) * 0.5, (pa[2] + pb[2]) * 0.5], [d[0] / l, d[1] / l, d[2] / l], crate::fisica::OpUnion { swing: 0.0, twist: 0.0, ..Default::default() });
    }
    pub fn c4_bot_pos(&self, i: usize) -> [f32; 3] { let c = self.c4.as_ref().unwrap(); let b = c.fis.cuerpo(c.objs[i].ids[0]).unwrap(); [b.pos[0] as f32, -b.pos[2] as f32, b.pos[1] as f32] }
    /// (para las pruebas) ver un recuerdo ya, a los `t` segundos
    pub fn c4_bot_recuerdo(&mut self, k: usize, t: f32) { if let Some(c) = self.c4.as_mut() { c.recuerdo = Some((k, t)); } }
    /// (para las pruebas) el tiempo de la etapa (la vuelta de la goma gigante)
    pub fn c4_bot_et_t(&self) -> f32 { self.c4.as_ref().map_or(0.0, |c| c.et_t) }
}
