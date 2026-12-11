//! El campo de afuera del Domo Aero: pocos árboles y arbustos procedurales (herramientas/deco.py), poco pasto, los
//! caminos de piedras blancas que salen de cada arco y, alrededor de todo, los molinos de viento que giran. El cielo es
//! en realidad otro domo, enorme (RM): el mundo es una simulación con borde, y al final del camino del este, pegado a
//! esa pared, está el cuadrado negro (de lejos, un punto negro en el horizonte).
//! Para ahorrar en celulares viejos cada planta tiene dos versiones: de cerca la 3D (corteza + tarjetas de hojas) y de
//! lejos una imagen (la misma planta dibujada de costado) en un cartel que gira para mirar siempre al jugador. Las
//! matas sólo se dibujan en los trozos de suelo cercanos.
use crate::decor::matriz;
use crate::juego::{w, Acab, Armado, R};
use crate::malla::{rot_y, Constructor, V3, ID3};
use jxmotor::escena::{ItemDin, Malla};
use std::cell::Cell;

/// distancias: hasta dónde va la 3D y hasta dónde el cartel (el modo Patata del motor ya no dibuja más allá de ~110 m)
const ARBOL_CERCA: f32 = 44.0;
const ARBOL_LEJOS: f32 = 112.0;
const ARBUSTO_CERCA: f32 = 24.0;
const ARBUSTO_LEJOS: f32 = 70.0;
const PASTO_DIST: f32 = 24.0;
const TROZO: f32 = 20.0;
const PASTO_LADO: f32 = 60.0;
/// el camino de piedras del oeste sale del arco hasta acá; el del este llega hasta el cuadrado negro
const CAMINO_HASTA: f32 = 42.0;
/// el domo del cielo: su radio (el borde del mundo) y el cuadrado negro (centro en el plano, lado)
pub const RM: f32 = 150.0;
/// la puerta negra: dónde está (x, y del plano, pegada a la pared del cielo) y su ancho (el alto: PUERTA_ALTO)
pub const NEGRO: (f32, f32, f32) = (RM - 1.2, 0.0, 3.2);
const PUERTA_ALTO: f32 = 5.4;
/// los molinos: alto del eje, largo de las aspas y cuántos (en un anillo entre 118 y 128 m)
const MOLINO_H: f32 = 30.0;
const ASPA: f32 = 13.0;
const MOLINOS: usize = 9;

struct Planta { x: f32, y: f32, giro: f32, esc: f32, var: usize }
struct Version { cerca: Vec<ItemDin> }

pub struct Campo {
    arboles: Vec<Planta>, arbustos: Vec<Planta>,
    v_arbol: Vec<Version>, v_arbusto: Version,
    trozos: Vec<(ItemDin, f32, f32)>,
    /// los carteles de lejos: una malla por imagen (árbol a, árbol b, arbusto) que se rehace cuando el jugador se mueve
    /// (todos los carteles de una imagen en un solo dibujo); su material, lado y corrimiento, y cuántos índices tiene
    lejos: Vec<(i64, i64, f32, f32)>, n_lejos: [Cell<u32>; 3], clave: Cell<(i32, i32)>,
    /// troncos (x, y, radio) y cajas (x0, x1, y0, y1) para chocar
    pub troncos: Vec<(f32, f32, f32)>, pub cajas: Vec<(f32, f32, f32, f32)>,
    /// los rotores de los molinos (una malla, un dibujo por molino): dónde está el eje (motor), hacia dónde mira, la
    /// velocidad (grados/s) y la fase
    rotor: ItemDin, rotores: Vec<(V3, f32, f32, f32)>,
}

struct Azar(u32);
impl Azar { fn f(&mut self) -> f32 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 17; self.0 ^= self.0 << 5; (self.0 % 100_000) as f32 / 100_000.0 } }

/// ¿cae en un camino de piedras o en el domo? (ahí no van plantas)
fn reservado(x: f32, y: f32, margen: f32) -> bool {
    let hasta = if x > 0.0 { RM } else { CAMINO_HASTA + 4.0 };
    (x * x + y * y).sqrt() < R + 1.2 + margen || (x.abs() > R - 1.0 && x.abs() < hasta && y.abs() < 2.2 + margen)
}

/// el domo del cielo: media esfera de radio RM vista desde adentro (sin luz), con la foto del cielo en equirectangular
/// (el sol de la foto en u = 0,604 cae en la dirección del sol del juego); baja un poco bajo el suelo para no dejar rendijas
fn cielo(c: &mut Constructor) {
    let sol = (-0.363f32).atan2(0.386).to_degrees();
    let (nu, nv) = (48u32, 14u32);
    let k0 = c.p.len() as u32;
    for j in 0..=nv {
        let e = -8.0 + 98.0 * j as f32 / nv as f32; let (se, ce) = e.to_radians().sin_cos();
        let v = if e >= 0.0 { 0.48 * (1.0 - e / 90.0) } else { 0.48 - e / 90.0 };
        for i in 0..=nu {
            let u = i as f32 / nu as f32; let az = (sol - (u - 0.604) * 360.0).to_radians();
            let d = [ce * az.cos(), ce * az.sin(), se];
            c.p.push(w(RM * d[0], RM * d[1], RM * d[2])); c.n.push(w(-d[0], -d[1], -d[2])); c.uv.push([u, v.min(0.995)]);
        }
    }
    let i0 = c.i.len();
    for j in 0..nv { for i in 0..nu { let a = k0 + j * (nu + 1) + i; let b = a + nu + 1; c.i.extend_from_slice(&[a, a + 1, b + 1, a, b + 1, b]); } }
    c.orientar(0, i0);
}

/// un molino (local: la base de la torre en el origen, el rotor mirando a +x): la torre afinándose, la góndola y la
/// nariz. El rotor (las tres aspas y el buje) va aparte, centrado en su eje, para girarlo
fn molino() -> (Constructor, Constructor) {
    let mut t = Constructor::nuevo();
    t.cilindro_t([0.0, MOLINO_H * 0.5, 0.0], 1.15, 0.6, MOLINO_H, [0.0, 1.0, 0.0], 16, false);
    t.caja_redonda([0.4, MOLINO_H + 0.9, 0.0], [5.2, 1.9, 1.9], 0.6, 3, 1, &ID3, &|q| q);
    let mut r = Constructor::nuevo();
    r.elipsoide([0.0, 0.0, 0.0], [1.3, 0.95, 0.95], &crate::malla::rot_z(-90.0), 14, 10);
    // (las aspas: láminas planas —sin grosor: a 120 m la profundidad de 16 bits no separa dos caras a 30 cm—, anchas
    // cerca del buje, en punta al final y con una leve curva hacia atrás)
    let mut aspas = Constructor::nuevo(); let n = 8;
    for j in 0..n {
        let (u0, u1) = (j as f32 / n as f32, (j + 1) as f32 / n as f32);
        let ancho = |u: f32| 1.5 * (1.0 - 0.8 * u) * (1.0 - (-(u * 9.0)).exp() * 0.45);
        let pt = |u: f32, s: f32| [-0.15 - 0.5 * u * u, 0.7 + u * (ASPA - 0.7), s * ancho(u) * 0.5 + 0.35 * ancho(u) * 0.5];
        aspas.quad([pt(u0, -1.0), pt(u1, -1.0), pt(u1, 1.0), pt(u0, 1.0)], [1.0, 0.0, 0.0], [[0.0, u0], [0.0, u1], [1.0, u1], [1.0, u0]]);
    }
    aspas.orientar(0, 0);
    for k in 0..3 { r.sumar(&aspas, &crate::malla::rot_x(k as f32 * 120.0), [1.0; 3], [0.0; 3]); }
    (t, r)
}

pub fn armar(a: &mut Armado, f: &mut Vec<ItemDin>, lejos: &str, mallas: &[(&str, &[u8])]) -> Campo {
    let medida = |n: &str| -> (f32, f32) {
        lejos.lines().find(|l| l.starts_with(n)).and_then(|l| { let v: Vec<f32> = l.split_whitespace().skip(1).filter_map(|x| x.parse().ok()).collect(); Some((v[0], v[1])) }).unwrap_or((10.0, 0.0))
    };
    let malla = |n: &str| Constructor::leer_jxm1(mallas.iter().find(|m| m.0 == n).map(|m| m.1).expect(n));
    let hojas = Acab { cut: 1, fol: 1, ..Default::default() };
    let mut v_arbol = vec![]; let mut lejos = vec![];
    for v in ["arbol_a", "arbol_b"] {
        let (mc, tc) = a.pieza(&malla(&format!("{v}_corteza")), "corteza", Acab::default());
        let (mh, th) = a.pieza(&malla(&format!("{v}_hojas")), "hojas", hojas);
        let (lado, cx) = medida(v);
        lejos.push((a.reservar_malla(), a.mat(&format!("{v}_lejos"), hojas), lado, cx));
        v_arbol.push(Version { cerca: vec![a.item(mc, tc, mat_id()), a.item(mh, th, mat_id())] });
    }
    let tinte = Acab { c: [0.85, 0.95, 0.8, 1.0], ..hojas };
    let (mb, tb) = a.pieza(&a.arbusto.clone(), "hojas", tinte);
    let (lado, cx) = medida("arbusto");
    lejos.push((a.reservar_malla(), a.mat("arbusto_lejos", tinte), lado, cx));
    // (los arbustos y las matas no tiran sombra: chicos y muchos, la pasada de sombras sería cara)
    let v_arbusto = Version { cerca: vec![{ let mut it = a.item(mb, tb, mat_id()); it.fl = jxmotor::escena::FL_SIN_SOMBRA; it }] };

    // los árboles en bosquecitos (y algunos sueltos), sin pisar el domo ni los caminos, separados entre sí
    let mut az = Azar(0x5eed_1234); let mut arboles: Vec<Planta> = vec![];
    let poner = |arboles: &mut Vec<Planta>, x: f32, y: f32, az: &mut Azar| {
        let d = (x * x + y * y).sqrt();
        if d < 17.0 || d > 104.0 || reservado(x, y, 2.5) || arboles.iter().any(|p| (p.x - x).powi(2) + (p.y - y).powi(2) < 7.5 * 7.5) { return; }
        arboles.push(Planta { x, y, giro: az.f() * 360.0, esc: 0.82 + az.f() * 0.45, var: (az.f() * 2.0) as usize % 2 });
    };
    // (muy pocos: tres grupitos de tres y algunos sueltos, ~14 en total: el campo abierto, el cielo protagonista)
    for _ in 0..3 {
        let (g, d) = (az.f() * std::f32::consts::TAU, 28.0 + az.f() * 50.0); let (cx, cy) = (g.cos() * d, g.sin() * d);
        for _ in 0..4 { let (gg, dd) = (az.f() * std::f32::consts::TAU, 4.0 + az.f() * 7.0); poner(&mut arboles, cx + gg.cos() * dd, cy + gg.sin() * dd, &mut az); }
    }
    for _ in 0..8 { let (g, d) = (az.f() * std::f32::consts::TAU, 20.0 + az.f() * 80.0); poner(&mut arboles, g.cos() * d, g.sin() * d, &mut az); }
    arboles.truncate(14);
    // los arbustos: al pie de los árboles y sueltos por el campo
    let mut arbustos: Vec<Planta> = vec![];
    let arbusto = |x: f32, y: f32, az: &mut Azar, arbustos: &mut Vec<Planta>| {
        if reservado(x, y, 0.8) || (x * x + y * y).sqrt() > 80.0 { return; }
        arbustos.push(Planta { x, y, giro: az.f() * 360.0, esc: 0.7 + az.f() * 0.7, var: 0 });
    };
    for p in &arboles { let (g, d) = (az.f() * std::f32::consts::TAU, 2.0 + az.f() * 2.5); arbusto(p.x + g.cos() * d, p.y + g.sin() * d, &mut az, &mut arbustos); }
    for _ in 0..12 { let (g, d) = (az.f() * std::f32::consts::TAU, 12.5 + az.f() * 60.0); arbusto(g.cos() * d, g.sin() * d, &mut az, &mut arbustos); }

    // las matas de pasto: trozos de 10 m alrededor del domo (cada uno una malla; se dibujan los cercanos)
    let mut trozos = vec![]; let n = (PASTO_LADO / TROZO) as i32;
    for i in -n..n { for j in -n..n {
        let (x0, y0) = (i as f32 * TROZO, j as f32 * TROZO); let mut c = Constructor::nuevo();
        for _ in 0..160 {
            let (x, y) = (x0 + az.f() * TROZO, y0 + az.f() * TROZO);
            if (x * x + y * y).sqrt() < R + 0.5 || (x.abs() > R - 0.5 && y.abs() < 1.1) { continue; }
            let (alto, ancho, g) = (0.32 + az.f() * 0.34, 0.45 + az.f() * 0.4, az.f() * 180.0);
            for k in 0..2 {
                let r = rot_y(g + k as f32 * 90.0); let p = |u: f32, v: f32| { let q = crate::malla::rot(&r, [u * ancho * 0.5, v * alto - 0.02, 0.0]); [q[0] + x, q[1], q[2] - y] };
                c.quad([p(-1.0, 0.0), p(1.0, 0.0), p(1.0, 1.0), p(-1.0, 1.0)], [0.0, 1.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
            }
        }
        if c.i.is_empty() { continue; }
        let (m, t) = a.pieza(&c, "mata", hojas);
        trozos.push(({ let mut it = a.item(m, t, mat_id()); it.fl = jxmotor::escena::FL_SIN_SOMBRA; it }, x0 + TROZO * 0.5, y0 + TROZO * 0.5));
    } }

    // los caminos de piedras blancas, de cada arco hacia afuera (fijos): el del oeste corto, el del este hasta el cuadrado
    // negro (las piedras lejanas con menos lados: de lejos no se nota)
    let mut piedras = Constructor::nuevo(); let mut x = R + 0.7;
    while x < NEGRO.0 - NEGRO.2 * 0.5 - 1.2 {
        for s in [-1.0f32, 1.0] {
            if s < 0.0 && x > CAMINO_HASTA { continue; }
            let (dx, dy, r) = (az.f() * 0.25 - 0.12, az.f() * 0.5 - 0.25, 0.42 + az.f() * 0.12);
            piedras.cilindro_t(w(s * (x + dx), dy, 0.03), r, r * 0.94, 0.06, [0.0, 1.0, 0.0], if x < 50.0 { 14 } else { 8 }, true);
        }
        x += 1.15;
    }
    a.fijo(&piedras, "piso", Acab { c: [0.97, 0.98, 1.0, 1.0], ..Default::default() }); let _ = &f;
    // el cielo (otro domo) y el cuadrado negro: sin luz; el negro, un cubo apoyado en el suelo
    let mut cie = Constructor::nuevo(); cielo(&mut cie);
    a.fijo(&cie, "cielo_domo", Acab { unlit: 1, c: [0.86, 0.86, 0.86, 1.0], ..Default::default() });
    // (la puerta: un hueco negro en la pared del mundo, con su marco de vidrio grueso como los nervios del domo)
    let mut ng = Constructor::nuevo(); let (nx, ny, nl) = NEGRO;
    ng.caja(w(nx, ny, PUERTA_ALTO * 0.5), [0.5, PUERTA_ALTO, nl], 1.0, &ID3);
    a.fijo(&ng, "negro", Acab { unlit: 1, ..Default::default() });
    let mut marco = Constructor::nuevo(); let g = 0.22;
    for sd in [-1.0f32, 1.0] { marco.caja_redonda(w(nx - 0.1, ny + sd * (nl * 0.5 + g * 0.5), (PUERTA_ALTO + g) * 0.5), [0.7, PUERTA_ALTO + g, g], 0.07, 2, 1, &ID3, &|q| q); }
    marco.caja_redonda(w(nx - 0.1, ny, PUERTA_ALTO + g * 0.5), [0.7, g, nl + 2.0 * g], 0.07, 2, 1, &ID3, &|q| q);
    a.fijo(&marco, "costilla", Acab::default());
    // los molinos, rodeando todo (las torres juntas en una malla; los rotores giran cada uno)
    let (tm, rm) = molino(); let mut torres = Constructor::nuevo(); let mut rotores = vec![];
    for k in 0..MOLINOS {
        let g = (20.0 + k as f32 * 360.0 / MOLINOS as f32 + az.f() * 12.0 - 6.0).to_radians(); let d = 118.0 + az.f() * 10.0;
        let (x, y) = (g.cos() * d, g.sin() * d);
        // (miran hacia el centro, un poco al azar, como si el viento viniera de ahí)
        let yaw = (g + std::f32::consts::PI).to_degrees() + az.f() * 24.0 - 12.0;
        torres.sumar(&tm, &rot_y(yaw), [1.0; 3], w(x, y, 0.0));
        let eje = crate::malla::add(w(x, y, 0.0), crate::malla::rot(&rot_y(yaw), [3.3, MOLINO_H + 0.9, 0.0]));
        rotores.push((eje, yaw, 38.0 + az.f() * 22.0, az.f() * 120.0));
    }
    a.fijo(&torres, "plastico", Acab::default());
    let (mr, tr) = a.pieza(&rm, "plastico", Acab::default());
    let rotor = { let mut it = a.item(mr, tr, mat_id()); it.fl = jxmotor::escena::FL_SIN_SOMBRA; it };

    let mut troncos: Vec<(f32, f32, f32)> = arboles.iter().map(|p| (p.x, p.y, 0.45 * p.esc)).collect();
    troncos.extend(rotores.iter().map(|(e, yaw, _, _)| { let r = crate::malla::rot(&rot_y(*yaw), [3.3, 0.0, 0.0]); (e[0] - r[0], -(e[2] - r[2]), 1.6) }));
    let cajas = vec![(nx - 0.6, nx + 0.6, ny - nl * 0.5 - 0.35, ny + nl * 0.5 + 0.35)];
    Campo { arboles, arbustos, v_arbol, v_arbusto, trozos, troncos, cajas, rotor, rotores, lejos, n_lejos: [Cell::new(0), Cell::new(0), Cell::new(0)], clave: Cell::new((i32::MIN, 0)) }
}

fn mat_id() -> [f32; 16] { jxmotor::mat::id() }

impl Campo {
    /// los carteles de lejos girados hacia el jugador (x, y del plano), si se movió más de ~0,75 m desde la última vez:
    /// las mallas para `Motor::malla_rehacer` (vacío si no hace falta)
    pub fn carteles(&self, ox: f32, oy: f32) -> Vec<(Malla, Vec<u8>)> {
        let clave = ((ox / 0.75).round() as i32, (oy / 0.75).round() as i32);
        if clave == self.clave.get() { return vec![]; }
        self.clave.set(clave);
        let mut cs = [Constructor::nuevo(), Constructor::nuevo(), Constructor::nuevo()];
        let poner = |ps: &[Planta], cerca: f32, lejos: f32, k: &dyn Fn(usize) -> usize, cs: &mut [Constructor; 3]| {
            for p in ps {
                let (dx, dy) = (p.x - ox, p.y - oy); let d2 = dx * dx + dy * dy;
                if d2 < cerca * cerca || d2 > lejos * lejos { continue; }
                let k = k(p.var); let (_, _, lado, cx) = self.lejos[k];
                // (mira al jugador: +z local hacia el ojo; en el motor z = -y del plano)
                let r = rot_y((-dx).atan2(dy).to_degrees()); let pos = w(p.x, p.y, 0.0); let e = p.esc;
                let q = |u: f32, v: f32| { let l = crate::malla::rot(&r, [(cx + (u - 0.5) * lado) * e, v * lado * e, 0.0]); [l[0] + pos[0], l[1] + pos[1], l[2] + pos[2]] };
                cs[k].quad([q(0.0, 0.0), q(1.0, 0.0), q(1.0, 1.0), q(0.0, 1.0)], [0.0, 1.0, 0.0], [[0.0, 1.0], [1.0, 1.0], [1.0, 0.0], [0.0, 0.0]]);
            }
        };
        poner(&self.arboles, ARBOL_CERCA, ARBOL_LEJOS, &|v| v.min(1), &mut cs);
        poner(&self.arbustos, ARBUSTO_CERCA, ARBUSTO_LEJOS, &|_| 2, &mut cs);
        let mut v = vec![];
        for (k, c) in cs.iter().enumerate() {
            self.n_lejos[k].set(c.i.len() as u32);
            if c.i.is_empty() { continue; }
            let mut datos = vec![]; let m = c.subir(self.lejos[k].0, &mut datos); v.push((m, datos));
        }
        v
    }


    /// lo que se dibuja desde `ojo` (plano x, y): la 3D cerca, los carteles (girados hacia el jugador) lejos, las matas y
    /// los rotores de los molinos girando (t: el tiempo)
    pub fn items(&self, ox: f32, oy: f32, t: f32, out: &mut Vec<ItemDin>) {
        for &(e, yaw, vel, fase) in &self.rotores {
            let r = crate::malla::mulr(&rot_y(yaw), &crate::malla::rot_x(fase + t * vel));
            let mut it = self.rotor.clone(); it.mm = matriz(&r, [1.0; 3], e); it.esf = [e[0], e[1], e[2], ASPA + 1.5]; out.push(it);
        }
        let mut plantas = |ps: &[Planta], vs: &[Version], cerca: f32, lejos: f32, radio: f32| {
            for p in ps {
                let (dx, dy) = (p.x - ox, p.y - oy); let d2 = dx * dx + dy * dy;
                if d2 > lejos * lejos { continue; }
                let v = &vs[p.var.min(vs.len() - 1)]; let pos = w(p.x, p.y, 0.0);
                let esf = [pos[0], pos[1] + radio * p.esc * 0.6, pos[2], radio * p.esc];
                if d2 < cerca * cerca {
                    let mm = matriz(&rot_y(p.giro), [p.esc; 3], pos);
                    for it in &v.cerca { let mut it = it.clone(); it.mm = mm; it.esf = esf; out.push(it); }
                }
            }
        };
        plantas(&self.arboles, &self.v_arbol, ARBOL_CERCA, ARBOL_LEJOS, 6.5);
        plantas(&self.arbustos, std::slice::from_ref(&self.v_arbusto), ARBUSTO_CERCA, ARBUSTO_LEJOS, 1.4);
        for (k, &(m, mat, _, _)) in self.lejos.iter().enumerate() {
            let n = self.n_lejos[k].get();
            if n > 0 { out.push(ItemDin { m, s0: 0, sn: n, mat, mm: mat_id(), esf: [0.0, 0.0, 0.0, 1000.0], fl: 0, h: vec![] }); }
        }
        for (it, cx, cy) in &self.trozos {
            let (dx, dy) = (cx - ox, cy - oy);
            if dx * dx + dy * dy < (PASTO_DIST + TROZO * 0.7).powi(2) { out.push(it.clone()); }
        }
        let _ = ID3;
    }
}

#[allow(dead_code)]
fn _v(_: V3) {}
