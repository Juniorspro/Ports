//! Los objetos con física del capítulo 4 y del Taller (el sandbox): cubos de memoria, tablas, vigas, esferas de energía,
//! pelotas, barriles, rampas, cosas del domo (la cama, una maceta, la tele) y el maniquí de pruebas, un muñeco de trapo
//! de 10 partes unidas con límites, como los de Garry's Mod. Cada uno tiene su forma para la física (fisica.rs, en
//! coordenadas del motor: Y arriba, centrada en el centro del cuerpo), su masa y su malla. Se dibuja con tres
//! materiales: normal, congelado (un tinte frío) y agarrado (más claro, como si lo tocara la luz del Moldeador).
use crate::fisica::{self as fz, Cuerpo, Fisica, Forma, OpCuerpo, OpUnion, Q, V};
use crate::juego::{Acab, Armado};
use crate::malla::{Constructor, ID3, V3};
use crate::textos::Idioma;
use jxmotor::escena::ItemDin;
use std::sync::Arc;

#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)]
pub enum Prop { Cubo, CuboGrande, Tabla, Viga, Esfera, Pelota, Barril, Rampa, Cama, Maceta, Tele, Maniqui, Baldosa, Regla, Goma, Lapiz }
pub const TODOS: [Prop; 16] = [Prop::Cubo, Prop::CuboGrande, Prop::Tabla, Prop::Viga, Prop::Esfera, Prop::Pelota, Prop::Barril, Prop::Rampa, Prop::Cama, Prop::Maceta, Prop::Tele, Prop::Maniqui, Prop::Baldosa, Prop::Regla, Prop::Goma, Prop::Lapiz];
/// lo que ofrece el menú de crear del Taller (en este orden: el ícono k es la celda k del atlas iconos4)
pub const MENU: [Prop; 12] = [Prop::Cubo, Prop::CuboGrande, Prop::Tabla, Prop::Viga, Prop::Rampa, Prop::Esfera, Prop::Pelota, Prop::Barril, Prop::Maniqui, Prop::Cama, Prop::Maceta, Prop::Tele];

/// el maniquí: cada parte (nombre, forma, centro de pie con la pelvis a 0,95 m, masa)
enum ParteM { Caja(f64, f64, f64), Esfera(f64), Capsula(f64, f64) }
const MANIQUI: [(ParteM, [f64; 3], f64); 10] = [
    (ParteM::Caja(0.17, 0.10, 0.11), [0.0, 0.95, 0.0], 10.0),     // 0 pelvis
    (ParteM::Caja(0.19, 0.22, 0.12), [0.0, 1.30, 0.0], 15.0),     // 1 torso
    (ParteM::Esfera(0.13), [0.0, 1.67, 0.0], 5.0),                // 2 cabeza
    (ParteM::Capsula(0.055, 0.085), [0.27, 1.34, 0.0], 3.0),      // 3 brazo izquierdo
    (ParteM::Capsula(0.05, 0.08), [0.28, 1.07, 0.0], 2.0),        // 4 antebrazo izquierdo
    (ParteM::Capsula(0.055, 0.085), [-0.27, 1.34, 0.0], 3.0),     // 5 brazo derecho
    (ParteM::Capsula(0.05, 0.08), [-0.28, 1.07, 0.0], 2.0),       // 6 antebrazo derecho
    (ParteM::Capsula(0.075, 0.12), [0.1, 0.66, 0.0], 7.0),        // 7 muslo izquierdo
    (ParteM::Capsula(0.06, 0.14), [0.1, 0.27, 0.0], 5.0),         // 8 pierna izquierda
    (ParteM::Capsula(0.075, 0.12), [-0.1, 0.66, 0.0], 7.0),       // 9 muslo derecho
];
/// (la pierna derecha va aparte: el arreglo de arriba son 10 cuerpos, la pierna derecha es el 11)
const PIERNA_D: (ParteM, [f64; 3], f64) = (ParteM::Capsula(0.06, 0.14), [-0.1, 0.27, 0.0], 5.0);
/// las uniones: (padre, hijo, punto de pie, eje del hueso, bisagra)
const UNIONES_M: [(usize, usize, [f64; 3], [f64; 3], bool); 10] = [
    (0, 1, [0.0, 1.06, 0.0], [0.0, 1.0, 0.0], false), (1, 2, [0.0, 1.53, 0.0], [0.0, 1.0, 0.0], false),
    (1, 3, [0.26, 1.47, 0.0], [0.0, -1.0, 0.0], false), (3, 4, [0.275, 1.2, 0.0], [0.0, -1.0, 0.0], true),
    (1, 5, [-0.26, 1.47, 0.0], [0.0, -1.0, 0.0], false), (5, 6, [-0.275, 1.2, 0.0], [0.0, -1.0, 0.0], true),
    (0, 7, [0.1, 0.86, 0.0], [0.0, -1.0, 0.0], false), (7, 8, [0.1, 0.47, 0.0], [0.0, -1.0, 0.0], true),
    (0, 9, [-0.1, 0.86, 0.0], [0.0, -1.0, 0.0], false), (9, 10, [-0.1, 0.47, 0.0], [0.0, -1.0, 0.0], true),
];
/// el grupo de los maniquíes (sus partes no chocan entre sí; el jugador los atraviesa, como a los muñecos de JXMod)
pub const GRUPO_MANIQUI: u32 = 1001;

impl Prop {
    pub fn masa(self) -> f64 {
        match self { Prop::Cubo => 25.0, Prop::CuboGrande => 60.0, Prop::Tabla => 20.0, Prop::Viga => 40.0, Prop::Esfera => 10.0, Prop::Pelota => 3.0, Prop::Barril => 30.0,
            Prop::Rampa => 50.0, Prop::Cama => 80.0, Prop::Maceta => 20.0, Prop::Tele => 18.0, Prop::Maniqui => 64.0, Prop::Baldosa => 40.0, Prop::Regla => 18.0, Prop::Goma => 30.0, Prop::Lapiz => 12.0 }
    }
    pub fn nombre(self, i: Idioma) -> &'static str {
        let v: [&str; 3] = match self {
            Prop::Cubo => ["Cubo", "Cube", "Cubo"], Prop::CuboGrande => ["Cubo grande", "Big cube", "Cubo grande"], Prop::Tabla => ["Tabla", "Plank", "Tábua"],
            Prop::Viga => ["Viga", "Beam", "Viga"], Prop::Esfera => ["Esfera", "Orb", "Esfera"], Prop::Pelota => ["Pelota", "Ball", "Bola"], Prop::Barril => ["Barril", "Barrel", "Barril"],
            Prop::Rampa => ["Rampa", "Ramp", "Rampa"], Prop::Cama => ["Cama", "Bed", "Cama"], Prop::Maceta => ["Maceta", "Plant", "Vaso"], Prop::Tele => ["Tele", "TV", "TV"],
            Prop::Maniqui => ["Maniquí", "Dummy", "Manequim"], Prop::Baldosa => ["Baldosa", "Tile", "Ladrilho"],
            Prop::Regla => ["Regla", "Ruler", "Régua"], Prop::Goma => ["Goma", "Eraser", "Borracha"], Prop::Lapiz => ["Lápiz", "Pencil", "Lápis"],
        };
        v[i as usize]
    }
    /// la mitad del alto apoyado (para crearlo sobre el piso)
    pub fn medio_alto(self) -> f32 {
        match self { Prop::Cubo => 0.4, Prop::CuboGrande => 0.6, Prop::Tabla => 0.06, Prop::Viga => 0.15, Prop::Esfera => 0.35, Prop::Pelota => 0.5, Prop::Barril => 0.5,
            Prop::Rampa => 0.5, Prop::Cama => 0.27, Prop::Maceta => 0.3, Prop::Tele => 0.33, Prop::Maniqui => 0.0, Prop::Baldosa => 0.06, Prop::Regla => 0.05, Prop::Goma => 0.45, Prop::Lapiz => 0.15 }
    }
    fn forma(self) -> Forma {
        match self {
            Prop::Cubo => fz::forma_caja(0.4, 0.4, 0.4), Prop::CuboGrande => fz::forma_caja(0.6, 0.6, 0.6), Prop::Tabla => fz::forma_caja(1.2, 0.06, 0.45),
            Prop::Viga => fz::forma_caja(2.0, 0.15, 0.15), Prop::Esfera => fz::forma_esfera(0.35), Prop::Pelota => fz::forma_esfera(0.5),
            Prop::Barril => fz::forma_prisma(0.4, 0.4, 0.5, 12), Prop::Cama => fz::forma_caja(1.0, 0.27, 0.6), Prop::Maceta => fz::forma_prisma(0.24, 0.3, 0.3, 10),
            Prop::Tele => fz::forma_caja(0.45, 0.33, 0.12), Prop::Baldosa => fz::forma_caja(0.75, 0.06, 1.5),
            Prop::Regla => fz::forma_caja(1.5, 0.05, 0.45), Prop::Goma => fz::forma_caja(0.7, 0.45, 0.45), Prop::Lapiz => fz::forma_caja(1.75, 0.15, 0.15),
            Prop::Rampa => {
                let v = vec![[-1.0, -0.5, -0.6], [1.0, -0.5, -0.6], [1.0, -0.5, 0.6], [-1.0, -0.5, 0.6], [1.0, 0.5, -0.6], [1.0, 0.5, 0.6]];
                let caras = [vec![0, 1, 2, 3], vec![1, 4, 5, 2], vec![0, 3, 5, 4], vec![0, 4, 1], vec![3, 2, 5]];
                let mut s = fz::casco_de(v, &caras); fz::orientar_caras(&mut s); Forma::Casco(s)
            }
            Prop::Maniqui => fz::forma_esfera(0.1),
        }
    }
    fn op(self) -> OpCuerpo {
        match self {
            Prop::Pelota => OpCuerpo { fric: 0.5, rest: 0.75, damp: 0.05, ang_damp: 0.1, grupo: 0 },
            Prop::Esfera => OpCuerpo { fric: 0.5, rest: 0.35, damp: 0.05, ang_damp: 0.3, grupo: 0 },
            Prop::Barril => OpCuerpo { fric: 0.55, rest: 0.2, ..Default::default() },
            _ => OpCuerpo { fric: 0.7, rest: 0.1, ..Default::default() },
        }
    }
}

/// una pieza que se dibuja: malla, los tres materiales (normal, congelado, agarrado), la matriz respecto del cuerpo y el
/// radio que la envuelve
#[derive(Clone)]
struct Pieza { m: i64, n: u32, mats: [i64; 3], local: [f32; 16], r: f32 }

/// un objeto puesto en el mundo: qué es, sus cuerpos (uno, o los 11 del maniquí), cuándo nació (crece al aparecer) y
/// de qué dispensador salió (para reponerlo si se cae al vacío)
#[derive(Clone, Debug)]
pub struct Obj { pub prop: Prop, pub ids: Vec<u32>, pub nace: f32, pub disp: Option<usize>, pub puzzle: bool }

pub struct Props {
    piezas: Vec<Vec<Pieza>>,
    formas: Vec<Option<Arc<Forma>>>,
    maniqui: Vec<Arc<Forma>>,
}

fn mat4(pos: V3, q: Q) -> [f32; 16] {
    let (x, y, z, w) = (q[0] as f32, q[1] as f32, q[2] as f32, q[3] as f32);
    let r = [[1.0 - 2.0 * (y * y + z * z), 2.0 * (x * y - z * w), 2.0 * (x * z + y * w)],
             [2.0 * (x * y + z * w), 1.0 - 2.0 * (x * x + z * z), 2.0 * (y * z - x * w)],
             [2.0 * (x * z - y * w), 2.0 * (y * z + x * w), 1.0 - 2.0 * (x * x + y * y)]];
    crate::decor::matriz(&r, [1.0; 3], pos)
}
fn mul(a: &[f32; 16], b: &[f32; 16]) -> [f32; 16] { jxmotor::mat::mul(a, b) }
fn v3(v: V) -> V3 { [v[0] as f32, v[1] as f32, v[2] as f32] }

impl Props {
    pub fn armar(a: &mut Armado) -> Props {
        let mut piezas: Vec<Vec<Pieza>> = TODOS.iter().map(|_| vec![]).collect();
        // (cada pieza con sus tres materiales: el congelado se tiñe de cian frío; el agarrado, más claro)
        let mut pieza = |a: &mut Armado, k: usize, c: &Constructor, tex: &str, ac: Acab, local: [f32; 16]| {
            let m = a.malla(c); let r = c.esfera()[3] + { let e = c.esfera(); (e[0] * e[0] + e[1] * e[1] + e[2] * e[2]).sqrt() };
            let tint = |k: [f32; 3]| Acab { c: [ac.c[0] * k[0], ac.c[1] * k[1], ac.c[2] * k[2], ac.c[3]], ..ac };
            let mats = [a.mat(tex, ac), a.mat(tex, tint([0.72, 0.92, 1.18])), a.mat(tex, tint([1.25, 1.3, 1.35]))];
            let n = c.i.len() as u32;
            piezas[k].push(Pieza { m, n, mats, local, r });
        };
        let id = jxmotor::mat::id();
        let ix = |p: Prop| TODOS.iter().position(|q| *q == p).unwrap();
        for (lado, p) in [(0.8f32, Prop::Cubo), (1.2, Prop::CuboGrande)] {
            let mut c = Constructor::nuevo(); c.caja([0.0; 3], [lado; 3], lado, &ID3); pieza(a, ix(p), &c, "cubo4", Acab::default(), id);
        }
        { let mut c = Constructor::nuevo(); c.caja([0.0; 3], [2.4, 0.12, 0.9], 0.45, &ID3); pieza(a, ix(Prop::Tabla), &c, "tabla4", Acab::default(), id); }
        { let mut c = Constructor::nuevo(); c.caja([0.0; 3], [4.0, 0.3, 0.3], 1.0, &ID3); pieza(a, ix(Prop::Viga), &c, "metal", Acab { c: [0.8, 0.82, 0.86, 1.0], ..Default::default() }, id); }
        { let mut c = Constructor::nuevo(); c.elipsoide([0.0; 3], [0.35; 3], &ID3, 14, 10); pieza(a, ix(Prop::Esfera), &c, "esfera4", Acab { unlit: 1, ..Default::default() }, id); }
        { let mut c = Constructor::nuevo(); c.elipsoide([0.0; 3], [0.5; 3], &crate::malla::rot_z(90.0), 16, 12); pieza(a, ix(Prop::Pelota), &c, "pelota4", Acab::default(), id); }
        { let mut c = Constructor::nuevo(); c.cilindro_t([0.0; 3], 0.4, 0.4, 1.0, [0.0, 1.0, 0.0], 12, true); pieza(a, ix(Prop::Barril), &c, "barril4", Acab::default(), id); }
        {
            let mut c = Constructor::nuevo(); let i0 = c.i.len();
            let v: [V3; 6] = [[-1.0, -0.5, -0.6], [1.0, -0.5, -0.6], [1.0, -0.5, 0.6], [-1.0, -0.5, 0.6], [1.0, 0.5, -0.6], [1.0, 0.5, 0.6]];
            let n_rampa = crate::malla::norm([-1.0, 2.0, 0.0]);
            c.quad([v[0], v[1], v[2], v[3]], [0.0, -1.0, 0.0], [[0.0, 0.0], [2.0, 0.0], [2.0, 1.2], [0.0, 1.2]]);
            c.quad([v[1], v[4], v[5], v[2]], [1.0, 0.0, 0.0], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.2], [0.0, 1.2]]);
            c.quad([v[0], v[3], v[5], v[4]], n_rampa, [[0.0, 0.0], [1.2, 0.0], [1.2, 2.2], [0.0, 2.2]]);
            let k = c.p.len() as u32;
            for (p, uv) in [(v[0], [0.0, 0.0]), (v[4], [2.0, 1.0]), (v[1], [2.0, 0.0])] { c.p.push(p); c.n.push([0.0, 0.0, -1.0]); c.uv.push(uv); }
            for (p, uv) in [(v[3], [0.0, 0.0]), (v[2], [2.0, 0.0]), (v[5], [2.0, 1.0])] { c.p.push(p); c.n.push([0.0, 0.0, 1.0]); c.uv.push(uv); }
            c.i.extend_from_slice(&[k, k + 1, k + 2, k + 3, k + 4, k + 5]); c.orientar(0, i0);
            pieza(a, ix(Prop::Rampa), &c, "panel_c", Acab::default(), id);
        }
        {
            let k = ix(Prop::Cama);
            let mut b = Constructor::nuevo(); b.caja([0.0, -0.12, 0.0], [2.0, 0.3, 1.2], 1.0, &ID3); pieza(a, k, &b, "base_cama", Acab::default(), id);
            let mut m = Constructor::nuevo(); m.caja([0.04, 0.14, 0.0], [1.9, 0.22, 1.14], 1.0, &ID3); pieza(a, k, &m, "acolchado", Acab::default(), id);
            let mut al = Constructor::nuevo(); al.caja_redonda([-0.72, 0.3, 0.0], [0.38, 0.13, 0.9], 0.06, 3, 1, &ID3, &|q| q); pieza(a, k, &al, "almohada", Acab::default(), id);
        }
        {
            let k = ix(Prop::Maceta);
            let mut m = Constructor::nuevo(); m.cilindro_t([0.0; 3], 0.24, 0.3, 0.6, [0.0, 1.0, 0.0], 16, true); pieza(a, k, &m, "plastico", Acab::default(), id);
            let mut h = Constructor::nuevo(); h.sumar(&a.arbusto, &ID3, [0.42; 3], [0.0, 0.22, 0.0]);
            pieza(a, k, &h, "hojas", Acab { cut: 1, fol: 1, c: [0.85, 0.95, 0.8, 1.0], ..Default::default() }, id);
        }
        {
            let k = ix(Prop::Tele);
            let mut m = Constructor::nuevo(); m.caja_redonda([0.0; 3], [0.9, 0.66, 0.24], 0.05, 3, 1, &ID3, &|q| q); pieza(a, k, &m, "plastico", Acab::default(), id);
            let mut p = Constructor::nuevo(); p.quad([[-0.38, -0.25, 0.125], [0.38, -0.25, 0.125], [0.38, 0.27, 0.125], [-0.38, 0.27, 0.125]], [0.0, 0.0, 1.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
            pieza(a, k, &p, "tele_cartel", Acab { unlit: 1, ..Default::default() }, id);
        }
        { let mut c = Constructor::nuevo(); c.caja([0.0; 3], [3.0, 0.1, 0.9], 0.9, &ID3); pieza(a, ix(Prop::Regla), &c, "regla5", Acab::default(), id); }
        { let mut c = Constructor::nuevo(); c.caja_redonda([0.0; 3], [1.4, 0.9, 0.9], 0.12, 3, 1, &ID3, &|q| q); pieza(a, ix(Prop::Goma), &c, "goma5", Acab::default(), id); }
        { let mut c = Constructor::nuevo(); c.cilindro_t([0.0; 3], 0.15, 0.15, 3.1, [1.0, 0.0, 0.0], 6, true); c.cilindro_t([-1.75, 0.0, 0.0], 0.15, 0.01, 0.4, [1.0, 0.0, 0.0], 6, true); pieza(a, ix(Prop::Lapiz), &c, "lapiz5", Acab::default(), id); }
        {
            let k = ix(Prop::Baldosa);
            let mut v = Constructor::nuevo(); v.caja([0.0; 3], [1.5, 0.12, 3.0], 1.5, &ID3); pieza(a, k, &v, "vidrio4", Acab { blend: 1, ..Default::default() }, id);
        }
        // el maniquí: cada parte su malla (plástico blanco; la cabeza con el visor cian)
        let mut maniqui = vec![];
        let k = ix(Prop::Maniqui);
        for (pt, _, _) in MANIQUI.iter().chain(std::iter::once(&PIERNA_D)) {
            let mut c = Constructor::nuevo();
            let f = match *pt {
                ParteM::Caja(hx, hy, hz) => { c.caja_redonda([0.0; 3], [hx as f32 * 2.0, hy as f32 * 2.0, hz as f32 * 2.0], 0.04, 3, 1, &ID3, &|q| q); fz::forma_caja(hx, hy, hz) }
                ParteM::Esfera(r) => { c.elipsoide([0.0; 3], [r as f32, r as f32 * 1.12, r as f32], &crate::malla::rot_z(90.0), 12, 10); fz::forma_esfera(r) }
                ParteM::Capsula(r, hh) => { c.capsula([0.0, -hh as f32, 0.0], [0.0, hh as f32, 0.0], r as f32); fz::forma_capsula(r, hh) }
            };
            pieza(a, k, &c, "plastico", Acab { c: [0.95, 0.96, 0.98, 1.0], ..Default::default() }, id);
            maniqui.push(Arc::new(f));
        }
        // (el visor de la cara: una pieza más, pegada a la cabeza —el cuerpo 2—)
        { let mut v = Constructor::nuevo(); v.caja_redonda([0.0, 0.01, 0.1], [0.2, 0.09, 0.07], 0.03, 3, 1, &ID3, &|q| q); pieza(a, k, &v, "linea", Acab { unlit: 1, c: [0.35, 0.9, 1.0, 1.0], ..Default::default() }, id); }
        let formas = TODOS.iter().map(|p| if *p == Prop::Maniqui { None } else { Some(Arc::new(p.forma())) }).collect();
        Props { piezas, formas, maniqui }
    }

    /// crea un objeto: su centro en `pos` (motor), girado `yaw` grados alrededor de Y; devuelve sus cuerpos
    pub fn crear(&self, fis: &mut Fisica, p: Prop, pos: V3, yaw: f32) -> Vec<u32> {
        let q = fz::qeje([0.0, 1.0, 0.0], (yaw as f64).to_radians());
        if p == Prop::Maniqui { return self.crear_maniqui(fis, pos, q); }
        let ix = TODOS.iter().position(|x| *x == p).unwrap();
        let mut c = Cuerpo::nuevo(self.formas[ix].clone().unwrap(), p.masa(), p.op());
        c.pos = [pos[0] as f64, pos[1] as f64, pos[2] as f64]; c.q = q;
        vec![fis.agregar(c)]
    }
    /// el maniquí: los pies en `pos`, 11 cuerpos y 10 uniones (bisagras en codos y rodillas)
    fn crear_maniqui(&self, fis: &mut Fisica, pos: V3, q: Q) -> Vec<u32> {
        let base = [pos[0] as f64, pos[1] as f64, pos[2] as f64];
        let mundo = |p: [f64; 3]| { let r = fz::rot(q, p); [base[0] + r[0], base[1] + r[1], base[2] + r[2]] };
        let mut ids = vec![];
        for (k, (_, c, m)) in MANIQUI.iter().chain(std::iter::once(&PIERNA_D)).enumerate() {
            let mut b = Cuerpo::nuevo(self.maniqui[k].clone(), *m, OpCuerpo { fric: 0.8, rest: 0.05, damp: 0.08, ang_damp: 0.25, grupo: GRUPO_MANIQUI });
            b.pos = mundo(*c); b.q = q; ids.push(fis.agregar(b));
        }
        for &(pa, hi, punto, eje, bis) in UNIONES_M.iter() {
            let op = if bis { OpUnion { swing: 0.3, twist: 0.1, bisagra: true, lo: 0.0, hi: 2.4, eje_bisagra: Some(fz::rot(q, [1.0, 0.0, 0.0])) } }
                else if hi == 2 { OpUnion { swing: 0.55, twist: 0.5, ..Default::default() } } else { OpUnion { swing: 0.9, twist: 0.5, ..Default::default() } };
            fis.unir(ids[pa], ids[hi], mundo(punto), fz::rot(q, eje), op);
        }
        ids
    }
    /// borra un objeto (todos sus cuerpos)
    pub fn borrar(fis: &mut Fisica, o: &Obj) { for &id in &o.ids { fis.quitar(id); } }

    /// lo que se dibuja de los objetos: `agarrado` es el cuerpo que tiene el Moldeador; `t` el reloj (para crecer al nacer)
    pub fn items(&self, fis: &Fisica, objs: &[Obj], agarrado: Option<u32>, t: f32, out: &mut Vec<ItemDin>) {
        for o in objs {
            let ix = TODOS.iter().position(|x| *x == o.prop).unwrap();
            let crece = { let u = ((t - o.nace) / 0.3).clamp(0.0, 1.0); if u >= 1.0 { 1.0 } else { 1.0 + 2.7 * (u - 1.0).powi(3) + 1.7 * (u - 1.0).powi(2) } };
            let esc = |m: [f32; 16]| if crece >= 0.999 { m } else { mul(&m, &crate::decor::matriz(&ID3, [crece.max(0.05); 3], [0.0; 3])) };
            let piezas = &self.piezas[ix];
            if o.prop == Prop::Maniqui {
                for (k, &id) in o.ids.iter().enumerate() {
                    let Some(b) = fis.cuerpo(id) else { continue };
                    let est = if agarrado == Some(id) { 2 } else if b.congelado { 1 } else { 0 };
                    let mm = esc(mat4(v3(b.pos), b.q));
                    let mut dibuja = |pz: &Pieza| { let p = v3(b.pos); out.push(ItemDin { m: pz.m, s0: 0, sn: pz.n, mat: pz.mats[est], mm: mul(&mm, &pz.local), esf: [p[0], p[1], p[2], pz.r], fl: 0, h: vec![] }); };
                    if let Some(pz) = piezas.get(k) { dibuja(pz); }
                    if k == 2 { if let Some(pz) = piezas.get(11) { dibuja(pz); } }
                }
                continue;
            }
            let Some(&id) = o.ids.first() else { continue };
            let Some(b) = fis.cuerpo(id) else { continue };
            let est = if agarrado == Some(id) { 2 } else if b.congelado { 1 } else { 0 };
            let mm = esc(mat4(v3(b.pos), b.q)); let p = v3(b.pos);
            for pz in piezas { out.push(ItemDin { m: pz.m, s0: 0, sn: pz.n, mat: pz.mats[est], mm: mul(&mm, &pz.local), esf: [p[0], p[1], p[2], pz.r], fl: 0, h: vec![] }); }
        }
    }
}
