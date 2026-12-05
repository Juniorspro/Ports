//! El dibujo 3D del Lua que va en triángulos (como gmod_render.js de la web): líneas, cajas y esferas (render.DrawLine,
//! DrawBox, DrawSphere y sus alambres), las mallas (mesh.Begin… mesh.End y Mesh():BuildFromTriangles), la matriz de modelo
//! (cam.PushModelMatrix), cam.IgnoreZ, el 2D sobre un plano (cam.Start3D2D: pantallas, carteles, barras de vida) y las
//! estelas (util.SpriteTrail). Todo se graba en el Dib del cuadro: `tris` (tandas por material, con color y UV por vértice)
//! y `planos` (las órdenes 2D con su plano, que el juego dibuja con su mismo pintor de la HUD). Nada es de un addon en
//! particular: es la API de GMod.
use crate::anfitrion::*;
use crate::mates::*;
use crate::modelos::{ps, Plano2D, TramoLua};
use crate::nucleo::*;
use jxlua::{Estado, Tabla, Udata, Valor};
use crate::motor::ent_pos;
use std::cell::RefCell;

type R = Result<(), jxlua::Error>;
fn ok1(o: &mut Vec<Valor>, v: Valor) -> R { if !v.es_nil() { o.push(v); } Ok(()) }
fn n(o: &mut Vec<Valor>, x: f64) -> R { o.push(Valor::Num(x)); Ok(()) }
fn b(o: &mut Vec<Valor>, x: bool) -> R { o.push(Valor::Bool(x)); Ok(()) }

/// (tope de vértices por cuadro: lo que pasa se tira)
const TOPE_V: usize = 90_000;

thread_local! {
    /// el 2D sobre un plano que se está grabando (cam.Start3D2D): origen, ejes x e y (en el juego, por unidad 2D) y lo dibujado
    static PLANO: RefCell<Option<Plano2D>> = const { RefCell::new(None) };
    /// mesh.Begin: el primitivo, los vértices hechos y el que se está armando (posición en el juego, color, UV)
    static MALLA: RefCell<Option<(i32, Vec<Vert>, Vert)>> = const { RefCell::new(None) };
    /// las estelas vivas (util.SpriteTrail)
    static ESTELAS: RefCell<Vec<Estela>> = const { RefCell::new(Vec::new()) };
}
#[derive(Clone, Copy, Default)]
struct Vert { p: Option<V3>, c: [f32; 4], u: [f32; 2] }
struct Estela { ent: Valor, sigue: Valor, c: [f32; 4], w0: f64, w1: f64, vida: f64, res: f64, mat: String, suma: bool, p: Vec<(V3, f64)> }
/// una malla armada (IMesh)
pub(crate) struct MallaLua { pub mat: Option<String>, pub l: Option<Vec<([f64; 3], [f32; 4], [f32; 2])>> }

/// si se está dibujando 2D sobre un plano, la orden va ahí (y no a la HUD)
pub(crate) fn al_plano(c: Cmd2D) -> Option<Cmd2D> {
    PLANO.with(|p| match p.borrow_mut().as_mut() { Some(pl) => { if pl.cmds.len() < 4000 { pl.cmds.push(c); } None } None => Some(c) })
}

// ---------------- grabar triángulos ----------------
/// un punto de Source (con la matriz de modelo) → juego
fn p_src(v: [f64; 3]) -> V3 {
    let m = ps(|p| p.mm).flatten();
    let v = match m { Some(a) => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2] + a[3], a[4] * v[0] + a[5] * v[1] + a[6] * v[2] + a[7], a[8] * v[0] + a[9] * v[1] + a[10] * v[2] + a[11]], None => v };
    a_juego(v)
}
fn vp(v: &Valor) -> Option<V3> { vec_de(v).map(p_src) }
/// el color de un Color de Lua (sin: blanco)
fn color(v: &Valor) -> [f32; 4] {
    match v { Valor::Tabla(t) => { let t = t.borrow(); let c = |k: &str, d: f64| { let x = t.get_str(k); if x.es_nil() { d } else { num(&x, d) } }; [(c("r", 255.0) / 255.0) as f32, (c("g", 255.0) / 255.0) as f32, (c("b", 255.0) / 255.0) as f32, (c("a", 255.0) / 255.0).clamp(0.0, 1.0) as f32] } _ => [1.0; 4] }
}
/// agrega triángulos (de a 3 vértices) con el material de ahora (o `mat`) a la tanda que va
fn tris(mat: Option<&str>, v: &[(V3, [f32; 4], [f32; 2])]) {
    if crate::rt::puesto() { return; }
    ps(|z| {
        let m = mat.map(String::from).unwrap_or_else(|| if z.mat.is_empty() { "__color".into() } else { z.mat.clone() });
        let total: usize = z.dib.tris.iter().map(|t| t.v.len()).sum(); if total + v.len() > TOPE_V { return; }
        let sin_z = z.ignz;
        let (mc, bl) = (z.modc, z.blend);
        let i = match z.dib.tris.last() { Some(t) if t.mat == m && t.sin_z == sin_z => z.dib.tris.len() - 1, _ => { z.dib.tris.push(TramoLua { mat: m, sin_z, v: vec![] }); z.dib.tris.len() - 1 } };
        let t = &mut z.dib.tris[i];
        for (p, c, u) in v { t.v.push([p.x as f32, p.y as f32, p.z as f32, c[0] * mc[0], c[1] * mc[1], c[2] * mc[2], c[3] * bl, u[0], u[1]]); }
    });
}
/// un cuadrilátero (a b c d en orden) con sus UV (de Source: v hacia abajo)
pub(crate) fn quad(mat: Option<&str>, q: [V3; 4], c: [f32; 4], uv: [[f32; 2]; 4]) {
    tris(mat, &[(q[0], c, uv[0]), (q[1], c, uv[1]), (q[2], c, uv[2]), (q[0], c, uv[0]), (q[2], c, uv[2]), (q[3], c, uv[3])]);
}
const UV: [[f32; 2]; 4] = [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]];
fn cam() -> (V3, V3, V3, V3) { h(|h| { let c = h.cam(); (c.vista.unwrap_or(c.pos), c.der, c.arr, c.fwd) }) }
/// un rayo de a a b (en el juego) de ancho w: la U cruza el ancho, la V corre a lo largo
fn rayo(mat: Option<&str>, a: V3, b: V3, w: f64, t0: f32, t1: f32, c: [f32; 4]) {
    let d = b.sub(a); if d.len() < 1e-6 { return; }
    let cp = cam().0;
    let lado = |p: V3| { let n = d.cross(p.sub(cp)); let l = n.len(); if l < 1e-9 { v3(0.0, w / 2.0, 0.0) } else { n.scale(w / 2.0 / l) } };
    let (la, lb) = (lado(a), lado(b));
    quad(mat, [a.add(la), a.sub(la), b.sub(lb), b.add(lb)], c, [[0.0, t0], [1.0, t0], [1.0, t1], [0.0, t1]]);
}
/// el ancho de una línea (un píxel y medio, más o menos, a esa distancia)
fn ancho_linea(p: V3) -> f64 { (p.sub(cam().0).len() * 0.0025).max(0.006) }
fn linea(a: V3, b: V3, c: [f32; 4], z: bool) {
    let i0 = ps(|p| { let i = p.ignz; p.ignz = i || !z; i }).unwrap_or(false);
    rayo(Some("__color"), a, b, ancho_linea(a), 0.0, 1.0, c);
    ps(|p| p.ignz = i0);
}
/// los 8 puntos de una caja (Source, con su ángulo)
fn caja(p: [f64; 3], a: [f64; 3], mn: [f64; 3], mx: [f64; 3]) -> [V3; 8] {
    let m = ang_mat(a); let mut o = [V3::default(); 8]; let mut k = 0;
    for x in [mn[0], mx[0]] { for y in [mn[1], mx[1]] { for z in [mn[2], mx[2]] {
        o[k] = p_src([p[0] + m[0][0] * x + m[1][0] * y + m[2][0] * z, p[1] + m[0][1] * x + m[1][1] * y + m[2][1] * z, p[2] + m[0][2] * x + m[1][2] * y + m[2][2] * z]); k += 1;
    } } }
    o
}
/// mesh.Begin: los primitivos de Source (puntos 0, líneas 1, triángulos 2, tira 3, tira de líneas 4, lazo 5, polígono 6, quads 7)
fn primitiva(prim: i32, l: &[(V3, [f32; 4], [f32; 2])]) {
    let mut v = vec![];
    let mut t = |a: usize, b: usize, c: usize| { v.push(l[a]); v.push(l[b]); v.push(l[c]); };
    match prim {
        2 => { let mut i = 0; while i + 2 < l.len() { t(i, i + 1, i + 2); i += 3; } }
        7 => { let mut i = 0; while i + 3 < l.len() { t(i, i + 1, i + 2); t(i, i + 2, i + 3); i += 4; } }
        3 => { for i in 0..l.len().saturating_sub(2) { if i & 1 == 1 { t(i + 1, i, i + 2) } else { t(i, i + 1, i + 2) } } }
        6 => { for i in 1..l.len().saturating_sub(1) { t(0, i, i + 1); } }
        1 | 4 | 5 => {
            let paso = if prim == 1 { 2 } else { 1 }; let mut i = 0;
            while i + 1 < l.len() { rayo(Some("__color"), l[i].0, l[i + 1].0, ancho_linea(l[i].0), 0.0, 1.0, l[i].1); i += paso; }
            if prim == 5 && l.len() > 2 { rayo(Some("__color"), l[l.len() - 1].0, l[0].0, 0.01, 0.0, 1.0, l[0].1); }
        }
        _ => {}
    }
    if !v.is_empty() { tris(None, &v); }
}

// ---------------- cada cuadro ----------------
/// gmrEstelas: cada estela junta los puntos por donde pasa lo que sigue y se dibuja como una tira que se afina y se apaga
pub(crate) fn estelas() {
    let t = h(|h| h.tiempo());
    let cp = cam().0;
    ESTELAS.with(|l| l.borrow_mut().retain_mut(|e| {
        let vivo = ce(&e.ent, |x| x.vivo).unwrap_or(false) && ent_valida(&e.sigue);
        if vivo {
            let p = ent_pos(&e.sigue);
            match e.p.last_mut() { Some(u) if u.0.sub(p).len() <= 0.02 => u.1 = t, _ => e.p.push((p, t)) }
        }
        while e.p.first().map(|q| t - q.1 > e.vida).unwrap_or(false) { e.p.remove(0); }
        if e.p.is_empty() { return vivo; }
        if e.p.len() < 2 { return true; }
        let mat = if e.suma && !e.mat.contains('#') { format!("{}#suma", e.mat) } else { e.mat.clone() };
        let mut largo = 0.0; let mut pts = vec![];
        for (i, q) in e.p.iter().enumerate() {
            if i > 0 { largo += q.0.sub(e.p[i - 1].0).len(); }
            let k = ((t - q.1) / e.vida).min(1.0);
            pts.push((q.0, e.w0 + (e.w1 - e.w0) * k, (largo / GS * e.res) as f32, [e.c[0], e.c[1], e.c[2], e.c[3] * (1.0 - k as f32)]));
        }
        pts.reverse();
        let n = pts.len();
        let lados: Vec<V3> = (0..n).map(|i| { let d = pts[(i + 1).min(n - 1)].0.sub(pts[i.saturating_sub(1)].0); let nn = d.cross(pts[i].0.sub(cp)); let l = nn.len(); if l < 1e-9 { V3::default() } else { nn.scale(pts[i].1 / 2.0 / l) } }).collect();
        for i in 0..n - 1 {
            let (a, b, la, lb) = (pts[i], pts[i + 1], lados[i], lados[i + 1]);
            tris(Some(&mat), &[(a.0.add(la), a.3, [0.0, a.2]), (a.0.sub(la), a.3, [1.0, a.2]), (b.0.sub(lb), b.3, [1.0, b.2]), (a.0.add(la), a.3, [0.0, a.2]), (b.0.sub(lb), b.3, [1.0, b.2]), (b.0.add(lb), b.3, [0.0, b.2])]);
        }
        true
    }));
}
/// (al cambiar de mapa o de addons)
pub(crate) fn limpiar() { ESTELAS.with(|l| l.borrow_mut().clear()); PLANO.with(|p| *p.borrow_mut() = None); MALLA.with(|m| *m.borrow_mut() = None); }

// ---------------- la API ----------------
pub(crate) fn instalar(e: &mut Estado) {
    let rd = lib(e, "render"); let camr = lib(e, "cam"); let msh = lib(e, "mesh"); let util = lib(e, "util");
    for (k, v) in [("MATERIAL_POINTS", 0.0), ("MATERIAL_LINES", 1.0), ("MATERIAL_TRIANGLES", 2.0), ("MATERIAL_TRIANGLE_STRIP", 3.0), ("MATERIAL_LINE_STRIP", 4.0), ("MATERIAL_LINE_LOOP", 5.0), ("MATERIAL_POLYGON", 6.0), ("MATERIAL_QUADS", 7.0)] { e.globales().borrow_mut().set_str(k, Valor::Num(v)); }
    def(&rd, "SetColorMaterial", |_, _, _| { ps(|p| p.mat = "__color".into()); Ok(()) });
    def(&rd, "SetColorMaterialIgnoreZ", |_, _, _| { ps(|p| { p.mat = "__color".into(); p.ignz = true; }); Ok(()) });
    def(&rd, "DrawLine", |_, a, _| { if let (Some(p0), Some(p1)) = (vp(&ar(a, 0)), vp(&ar(a, 1))) { linea(p0, p1, color(&ar(a, 2)), !matches!(ar(a, 3), Valor::Bool(false))); } Ok(()) });
    def(&rd, "DrawWireframeBox", |_, a, _| {
        let Some(p) = vec_de(&ar(a, 0)) else { return Ok(()) };
        let q = caja(p, ang_de(&ar(a, 1)).unwrap_or([0.0; 3]), vec_de(&ar(a, 2)).unwrap_or([0.0; 3]), vec_de(&ar(a, 3)).unwrap_or([0.0; 3]));
        let (c, z) = (color(&ar(a, 4)), !matches!(ar(a, 5), Valor::Bool(false)));
        for (i, j) in [(0, 1), (2, 3), (4, 5), (6, 7), (0, 2), (1, 3), (4, 6), (5, 7), (0, 4), (1, 5), (2, 6), (3, 7)] { linea(q[i], q[j], c, z); }
        Ok(())
    });
    def(&rd, "DrawBox", |_, a, _| {
        let Some(p) = vec_de(&ar(a, 0)) else { return Ok(()) };
        let q = caja(p, ang_de(&ar(a, 1)).unwrap_or([0.0; 3]), vec_de(&ar(a, 2)).unwrap_or([0.0; 3]), vec_de(&ar(a, 3)).unwrap_or([0.0; 3]));
        let c = color(&ar(a, 4));
        for f in [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]] { quad(None, [q[f[0]], q[f[1]], q[f[2]], q[f[3]]], c, UV); }
        Ok(())
    });
    // (la esfera llena: un disco de frente a la cámara, como en la web; la de alambre, dos círculos)
    def(&rd, "DrawSphere", |_, a, _| {
        let Some(p) = vp(&ar(a, 0)) else { return Ok(()) };
        let s = num(&ar(a, 1), 8.0).abs() * GS; let c = color(&ar(a, 4)); let (_, der, arr, _) = cam();
        let (x, y) = (der.scale(s), arr.scale(s));
        quad(Some("__disco"), [p.sub(x).add(y), p.add(x).add(y), p.add(x).sub(y), p.sub(x).sub(y)], c, UV);
        Ok(())
    });
    def(&rd, "DrawWireframeSphere", |_, a, _| {
        let Some(p) = vp(&ar(a, 0)) else { return Ok(()) };
        let s = num(&ar(a, 1), 8.0).abs() * GS; let c = color(&ar(a, 4)); let (_, der, arr, fwd) = cam(); let w = ancho_linea(p);
        for k in 0..16 { let (a0, a1) = (k as f64 / 16.0 * std::f64::consts::TAU, (k + 1) as f64 / 16.0 * std::f64::consts::TAU);
            for (ex, ey) in [(der, arr), (der, fwd)] { rayo(Some("__color"), p.add(ex.scale(a0.cos() * s)).add(ey.scale(a0.sin() * s)), p.add(ex.scale(a1.cos() * s)).add(ey.scale(a1.sin() * s)), w, 0.0, 1.0, c); } }
        Ok(())
    });
    // cam
    def(&camr, "IgnoreZ", |_, a, _| { let b = ar(a, 0).es_verdad(); ps(|p| p.ignz = b); Ok(()) });
    def(&camr, "PushModelMatrix", |_, a, _| {
        let m = crate::matriz::de(&ar(a, 0)); let mult = ar(a, 1).es_verdad();
        ps(|p| { p.pila.push(p.mm); if let Some(m) = m { p.mm = Some(match (mult, p.mm) { (true, Some(a)) => crate::matriz::mul(&a, &m), _ => m }); } });
        Ok(())
    });
    def(&camr, "PopModelMatrix", |_, _, _| { ps(|p| p.mm = p.pila.pop().flatten()); Ok(()) });
    def(&camr, "GetModelMatrix", |_, _, o| { let m = ps(|p| p.mm).flatten().unwrap_or([1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0]); ok1(o, crate::matriz::nueva(m)) });
    def(&camr, "Start3D2D", |_, a, _| {
        let (Some(p), Some(an)) = (vec_de(&ar(a, 0)), ang_de(&ar(a, 1))) else { return Ok(()) };
        if ps(|_| ()).is_none() || PLANO.with(|x| x.borrow().is_some()) { return Ok(()); }
        let s = num(&ar(a, 2), 1.0) * GS; let m = ang_mat(an);
        let (ex, ey) = (dg(m[0]).scale(s), dg(m[1]).scale(-s));
        let sin_z = ps(|z| z.ignz).unwrap_or(false);
        PLANO.with(|x| *x.borrow_mut() = Some(Plano2D { o: p_src(p), ex, ey, cmds: vec![], sin_z }));
        Ok(())
    });
    def(&camr, "End3D2D", |_, _, _| {
        if let Some(pl) = PLANO.with(|x| x.borrow_mut().take()) { if !pl.cmds.is_empty() { ps(|z| if z.dib.planos.len() < 32 { z.dib.planos.push(pl); }); } }
        Ok(())
    });
    // mesh: inmediato (mesh.Begin … mesh.End)
    def(&msh, "Begin", |_, a, _| { let prim = match ar(a, 0) { Valor::Num(n) => n as i32, _ => num(&ar(a, 1), 2.0) as i32 }; MALLA.with(|m| *m.borrow_mut() = Some((prim, vec![], Vert { p: None, c: [1.0; 4], u: [0.0; 2] }))); Ok(()) });
    def(&msh, "Position", |_, a, _| { if let Some(p) = vp(&ar(a, 0)) { MALLA.with(|m| if let Some(x) = m.borrow_mut().as_mut() { x.2.p = Some(p); }); } Ok(()) });
    def(&msh, "Color", |_, a, _| { let c = [(num(&ar(a, 0), 255.0) / 255.0) as f32, (num(&ar(a, 1), 255.0) / 255.0) as f32, (num(&ar(a, 2), 255.0) / 255.0) as f32, (num(&ar(a, 3), 255.0) / 255.0) as f32]; MALLA.with(|m| if let Some(x) = m.borrow_mut().as_mut() { x.2.c = c; }); Ok(()) });
    def(&msh, "TexCoord", |_, a, _| { if num(&ar(a, 0), 0.0) == 0.0 { let u = [num(&ar(a, 1), 0.0) as f32, num(&ar(a, 2), 0.0) as f32]; MALLA.with(|m| if let Some(x) = m.borrow_mut().as_mut() { x.2.u = u; }); } Ok(()) });
    for k in ["Normal", "TangentS", "TangentT", "UserData", "Specular", "BoneData"] { def(&msh, k, |_, _, _| Ok(())); }
    def(&msh, "AdvanceVertex", |_, _, _| { MALLA.with(|m| if let Some(x) = m.borrow_mut().as_mut() { if x.2.p.is_some() && x.1.len() < 65536 { x.1.push(x.2); x.2 = Vert { p: None, c: x.2.c, u: [0.0; 2] }; } }); Ok(()) });
    def(&msh, "VertexCount", |_, _, o| n(o, MALLA.with(|m| m.borrow().as_ref().map(|x| x.1.len()).unwrap_or(0)) as f64));
    def(&msh, "End", |_, _, _| {
        if let Some((prim, l, _)) = MALLA.with(|m| m.borrow_mut().take()) { let l: Vec<(V3, [f32; 4], [f32; 2])> = l.into_iter().filter_map(|v| v.p.map(|p| (p, v.c, v.u))).collect(); primitiva(prim, &l); }
        Ok(())
    });
    def(&msh, "Quad", |_, a, _| { if let (Some(p0), Some(p1), Some(p2), Some(p3)) = (vp(&ar(a, 0)), vp(&ar(a, 1)), vp(&ar(a, 2)), vp(&ar(a, 3))) { quad(None, [p0, p1, p2, p3], [1.0; 4], UV); } Ok(()) });
    def(&msh, "QuadEasy", |e, a, o| { let f = lib(e, "render").borrow().get_str("DrawQuadEasy"); o.extend(e.llamar_aqui(&f, &a[..a.len().min(4)])?); Ok(()) });
    // las mallas armadas (IMesh)
    let mm = Tabla::nueva_ref(); let mi = Tabla::nueva_ref();
    mm.borrow_mut().set_str("__index", Valor::Tabla(mi.clone())); mm.borrow_mut().set_str("MetaName", cad("IMesh"));
    fn qm<R>(a: &[Valor], f: impl FnOnce(&mut MallaLua) -> R) -> Option<R> { match &ar(a, 0) { Valor::Udata(u) => u.con_mut(f), _ => None } }
    def(&mi, "BuildFromTriangles", |_, a, _| {
        let mut l = vec![];
        if let Valor::Tabla(t) = ar(a, 1) { let t = t.borrow(); let n = t.len(); for i in 1..=n.min(65536) { if let Valor::Tabla(x) = t.get(&Valor::Num(i as f64)) {
            let x = x.borrow(); let Some(p) = vec_de(&x.get_str("pos")) else { continue };
            l.push((p, color(&x.get_str("color")), [num(&x.get_str("u"), 0.0) as f32, num(&x.get_str("v"), 0.0) as f32]));
        } } }
        qm(a, |m| m.l = Some(l)); Ok(())
    });
    def(&mi, "Draw", |_, a, _| {
        let Some((mat, l)) = qm(a, |m| (m.mat.clone(), m.l.clone())) else { return Ok(()) }; let Some(l) = l else { return Ok(()) };
        let w: Vec<(V3, [f32; 4], [f32; 2])> = l.iter().map(|(p, c, u)| (p_src(*p), *c, *u)).collect();
        let m0 = ps(|p| p.mat.clone()); if let Some(m) = &mat { ps(|p| p.mat = m.clone()); }
        primitiva(2, &w);
        if let Some(m0) = m0 { ps(|p| p.mat = m0); }
        Ok(())
    });
    def(&mi, "Destroy", |_, a, _| { qm(a, |m| m.l = None); Ok(()) });
    def(&mi, "IsValid", |_, a, o| b(o, qm(a, |m| m.l.is_some()).unwrap_or(false)));
    def(&mi, "GetVertexCount", |_, a, o| n(o, qm(a, |m| m.l.as_ref().map(|l| l.len()).unwrap_or(0)).unwrap_or(0) as f64));
    let mm2 = mm.clone();
    def(&e.globales(), "Mesh", move |_, a, o| { let mat = match ar(a, 0) { v @ Valor::Udata(_) => Some(crate::modelos::mat_nombre(&v)), _ => None }; ok1(o, Valor::Udata(Udata::nueva(MallaLua { mat, l: None }, Some(mm2.clone())))) });
    // estelas
    def(&util, "SpriteTrail", |_, a, o| {
        let sigue = ar(a, 0); if !es_ent(&sigue) { return ok1(o, null()); }
        let t = nueva_ent("env_spritetrail", TipoEnt::Ent); ce(&t, |x| { x.cs = true; x.creado = true; });
        let mat = { let m = crate::modelos::mat_nombre(&ar(a, 8)); let m = m.trim_start_matches("materials/").to_string(); if m.is_empty() { "trails/laser".to_string() } else { m } };
        let es = Estela { ent: t.clone(), sigue, c: color(&ar(a, 2)), w0: num(&ar(a, 4), 8.0) * GS, w1: num(&ar(a, 5), 0.0) * GS, vida: num(&ar(a, 6), 1.0).max(0.05), res: num(&ar(a, 7), 0.05), mat, suma: ar(a, 3).es_verdad(), p: vec![] };
        ESTELAS.with(|l| { let mut l = l.borrow_mut(); if l.len() < 64 { l.push(es); } });
        ok1(o, t)
    });
}
