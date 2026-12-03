//! Los modelos de los addons para el Lua y para dibujar: los .mdl leídos (con sus .vvd/.vtx, su .ani y los modelos que
//! incluyen), las secuencias de las entidades (gmod_nextbot.js: StartActivity, SetSequence, ciclos, parámetros de pose,
//! eventos), los nextbots (su locomoción, Path con A* sobre el piso, el navmesh de mentira y BodyMoveXY), la vista del
//! arma del addon (SendWeaponAnim → la secuencia de su ViewModel) y el dibujo de cada cuadro (gmrAntes de
//! gmod_render.js: Draw, RenderOverride, DrawModel y lo de render.* que dibuja en 3D: sprites y cuadrados).
use crate::anfitrion::*;
use crate::formatos::{self as gmf, Capa, Mdl};
use crate::mates::*;
use crate::motor::*;
use crate::nucleo::*;
use jxlua::{Estado, Tabla, TablaRef, Udata, Valor};
use std::cell::RefCell;
use std::collections::{HashMap, HashSet};
use std::rc::Rc;

type R = Result<(), jxlua::Error>;
fn ok1(o: &mut Vec<Valor>, v: Valor) -> R { if !v.es_nil() { o.push(v); } Ok(()) }
fn n(o: &mut Vec<Valor>, x: f64) -> R { o.push(Valor::Num(x)); Ok(()) }
fn b(o: &mut Vec<Valor>, x: bool) -> R { o.push(Valor::Bool(x)); Ok(()) }

// ---------------- los modelos ----------------
/// un modelo leído, con las capas que Source suma siempre
pub struct Modelo { pub m: Rc<Mdl>, pub capas: Vec<Capa> }
#[derive(Default)]
struct Estado3 {
    modelos: HashMap<String, Option<Rc<Modelo>>>,
    anim: HashMap<i64, AnimEnt>,
    act_nom: HashMap<i32, String>,
    act_num: HashMap<String, i32>,
}
thread_local! { static TIRA: std::cell::RefCell<Vec<(V3, f64, [f32; 4])>> = const { std::cell::RefCell::new(Vec::new()) }; }
thread_local! { static E3: RefCell<Estado3> = RefCell::new(Estado3::default()); }
fn e3<X>(f: impl FnOnce(&mut Estado3) -> X) -> X { E3.with(|x| f(&mut x.borrow_mut())) }
pub(crate) fn olvidar() { e3(|x| *x = Estado3::default()); }

pub fn ruta_mdl(m: &str) -> String {
    let mut r = m.to_lowercase().replace('\\', "/"); while r.starts_with('/') { r.remove(0); }
    if !r.is_empty() && !r.starts_with("models/") { r = format!("models/{r}"); } r
}
/// pose→hueso (3×4 por filas, pulgadas) de un hueso de un modelo: el de la mano de las armas de mundo (bonemerge)
pub fn p2b_hueso(r: &str, n: &str) -> Option<[f32; 12]> { let m = leer(r, 0)?; m.huesos.iter().find(|h| h.n.eq_ignore_ascii_case(n)).map(|h| h.p2b) }
fn leer(r: &str, prof: u32) -> Option<Mdl> {
    let b = archivo(r)?; let base = &r[..r.len().saturating_sub(4)];
    let vvd = archivo(&format!("{base}.vvd"));
    let vtx = ["dx90.vtx", "vtx", "dx80.vtx", "sw.vtx"].iter().find_map(|x| archivo(&format!("{base}.{x}")));
    let mut m = match (&vvd, &vtx) { (Some(a), Some(c)) => gmf::mdl(b.clone(), Some(a), Some(c)).or_else(|_| gmf::mdl(b.clone(), None, None)), _ => gmf::mdl(b.clone(), None, None) }.ok()?;
    if !m.ani_nom.is_empty() && m.bloques.len() >= 2 { m.ani = archivo(&m.ani_nom); }
    if prof < 2 { for inc in gmf::incluidos(&m) { if inc == r { continue; } if let Some(im) = leer(&inc, prof + 1) { gmf::unir_incluido(&mut m, Rc::new(im)); } } }
    Some(m)
}
/// el modelo de esa ruta (de los addons montados), leído una vez
pub fn modelo(ruta: &str) -> Option<Rc<Modelo>> {
    let r = ruta_mdl(ruta); if r.is_empty() { return None; }
    if let Some(x) = e3(|s| s.modelos.get(&r).cloned()) { return x; }
    let res = leer(&r, 0).map(|m| { let capas = gmf::capas(&m); Rc::new(Modelo { m: Rc::new(m), capas }) });
    e3(|s| s.modelos.insert(r, res.clone())); res
}
/// las matrices de piel (W·p2b, en el espacio de Source) de la animación `ia` en el cuadro (con fracción) `fr`
pub fn huesos_de(md: &Modelo, ia: usize, fr: f64) -> Vec<[f32; 12]> { let w = pose_w(md, ia, fr); w.iter().zip(md.m.huesos.iter()).map(|(w, h)| gmf::mul34(w, &h.p2b)).collect() }
/// los huesos en el espacio del modelo (W) de la animación `ia` en el cuadro (con fracción) `fr`
pub fn pose_w(md: &Modelo, ia: usize, fr: f64) -> Vec<[f32; 12]> {
    let m = &md.m; let nf = m.anims.get(ia).map(|a| a.nf).unwrap_or(1).max(1);
    let fr = fr.clamp(0.0, (nf - 1) as f64); let f0 = fr.floor() as i32; let w = (fr - f0 as f64) as f32;
    let mut pa = gmf::pose_capas(m, &md.capas, ia, f0);
    if w > 1e-3 && f0 + 1 < nf {
        let pb = gmf::pose_capas(m, &md.capas, ia, f0 + 1);
        for h in 0..pa.p.len() {
            for c in 0..3 { pa.p[h][c] = pa.p[h][c] * (1.0 - w) + pb.p[h][c] * w; }
            let (q0, mut q1) = (pa.q[h], pb.q[h]); if q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3] < 0.0 { q1 = [-q1[0], -q1[1], -q1[2], -q1[3]]; }
            pa.q[h] = gmf::qnorm([q0[0] * (1.0 - w) + q1[0] * w, q0[1] * (1.0 - w) + q1[1] * w, q0[2] * (1.0 - w) + q1[2] * w, q0[3] * (1.0 - w) + q1[3] * w]);
        }
    }
    gmf::mundo_huesos(m, &pa)
}
/// pose_w con los huesos manipulados (gmanManip: ManipulateBone*, en el espacio del padre: la posición se suma, el giro va
/// después del de la animación y la escala agranda o achica el hueso con sus hijos)
pub fn pose_w_manip(md: &Modelo, ia: usize, fr: f64, manip: &HashMap<i64, [[f64; 3]; 3]>) -> Vec<[f32; 12]> {
    let m = &md.m; let nf = m.anims.get(ia).map(|a| a.nf).unwrap_or(1).max(1);
    let fr = fr.clamp(0.0, (nf - 1) as f64); let f0 = fr.floor() as i32; let w = (fr - f0 as f64) as f32;
    let mut pa = gmf::pose_capas(m, &md.capas, ia, f0);
    if w > 1e-3 && f0 + 1 < nf {
        let pb = gmf::pose_capas(m, &md.capas, ia, f0 + 1);
        for h in 0..pa.p.len() {
            for c in 0..3 { pa.p[h][c] = pa.p[h][c] * (1.0 - w) + pb.p[h][c] * w; }
            let (q0, mut q1) = (pa.q[h], pb.q[h]); if q0[0] * q1[0] + q0[1] * q1[1] + q0[2] * q1[2] + q0[3] * q1[3] < 0.0 { q1 = [-q1[0], -q1[1], -q1[2], -q1[3]]; }
            pa.q[h] = gmf::qnorm([q0[0] * (1.0 - w) + q1[0] * w, q0[1] * (1.0 - w) + q1[1] * w, q0[2] * (1.0 - w) + q1[2] * w, q0[3] * (1.0 - w) + q1[3] * w]);
        }
    }
    let mut out: Vec<[f32; 12]> = Vec::with_capacity(m.huesos.len());
    for (i, hh) in m.huesos.iter().enumerate() {
        let mut l = match manip.get(&(i as i64)) {
            Some(mp) => {
                let p = [pa.p[i][0] + mp[0][0] as f32, pa.p[i][1] + mp[0][1] as f32, pa.p[i][2] + mp[0][2] as f32];
                let mut l = gmf::m34(p, pa.q[i]);
                if mp[1] != [0.0; 3] { let r = ang_mat(mp[1]); let rm = [r[0][0] as f32, r[1][0] as f32, r[2][0] as f32, 0.0, r[0][1] as f32, r[1][1] as f32, r[2][1] as f32, 0.0, r[0][2] as f32, r[1][2] as f32, r[2][2] as f32, 0.0]; l = gmf::mul34(&l, &rm); }
                for r in 0..3 { for c in 0..3 { l[r * 4 + c] *= mp[2][c] as f32; } }
                l
            }
            None => gmf::m34(pa.p[i], pa.q[i]),
        };
        if hh.pa >= 0 && (hh.pa as usize) < i { l = gmf::mul34(&out[hh.pa as usize], &l); }
        out.push(l);
    }
    out
}
/// ¿la vista ya trae sus brazos? (gmvTraeBrazos: las «v_», con cientos de vértices dibujados en dedos, antebrazos o
/// brazos): entonces no se le pegan las manos, aunque diga UseHands
fn trae_brazos(m: &Mdl) -> bool {
    let Some(v) = &m.v else { return false };
    let ih: Vec<bool> = m.huesos.iter().map(|h| { let n = h.n.to_lowercase(); ["finger", "forearm", "upperarm", "clavicle"].iter().any(|x| n.contains(x)) }).collect();
    // (sólo los vértices que se dibujan: hay vistas con brazos de referencia con materiales $no_draw)
    let mut ve = vec![false; v.n]; let piel = m.pieles.first().cloned().unwrap_or_default();
    for mm in m.mallas.iter().filter(|x| x.modelo == 0) {
        let ti = piel.get(mm.mat as usize).map(|&x| x as usize).unwrap_or(mm.mat as usize);
        let tex = m.texturas.get(ti).or_else(|| m.texturas.get(mm.mat as usize)).cloned().unwrap_or_default();
        let nodraw = m.carpetas.iter().chain(std::iter::once(&String::new())).find_map(|c| { let r = format!("materials/{}{}.vmt", c.to_lowercase().replace('\\', "/"), tex.to_lowercase().replace('\\', "/")); archivo(&r).and_then(|b| gmf::vmt(&b, &|x: &str| archivo(&format!("materials/{}.vmt", x.to_lowercase())))) }).map(|v| v.nodraw).unwrap_or(false);
        if nodraw { continue; }
        for &k in &mm.tris { if let Some(x) = ve.get_mut(k as usize) { *x = true; } }
    }
    let mut n = 0; for k in 0..v.n { if ve[k] && ih.get(v.hb[k][0] as usize).copied().unwrap_or(false) && v.w[k][0] > 0.5 { n += 1; if n >= 100 { return true; } } }
    false
}
/// el giro (cuaternión) de una matriz 3×4 sin escala
fn q_de(m: &[f32; 12]) -> [f32; 4] {
    let (a, b, c, d, e, f, g, h, k) = (m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]);   // (columnas: a b c es la primera)
    let t = a + e + k;
    let q = if t > 0.0 { let s = (t + 1.0).sqrt() * 2.0; [(f - h) / s, (g - c) / s, (b - d) / s, 0.25 * s] }
        else if a > e && a > k { let s = (1.0 + a - e - k).sqrt() * 2.0; [0.25 * s, (d + b) / s, (g + c) / s, (f - h) / s] }
        else if e > k { let s = (1.0 + e - a - k).sqrt() * 2.0; [(d + b) / s, 0.25 * s, (h + f) / s, (g - c) / s] }
        else { let s = (1.0 + k - a - e).sqrt() * 2.0; [(g + c) / s, (h + f) / s, 0.25 * s, (b - d) / s] };
    gmf::qnorm(q)
}
/// las manos del jugador (UseHands: c_arms, como la entidad gmod_hands pegada a la vista; gmvManosArmar): las de su
/// modelo (jugadores.rs), pegadas por nombre de hueso (el bonemerge de Source); los huesos que la vista no tiene cuelgan
/// de su padre con su pose de reposo, salvo los procedurales (la muñeca y el cúbito de las c_arms, que giran con la mano:
/// gmvProcAplicar) y el brazo cuya mano la vista no tiene (la Physics Gun: sólo la izquierda), que no se dibuja.
/// Devuelve (modelo, matrices de piel, piel, cuerpos)
fn manos_de(vm: &Modelo, wv: &[[f32; 12]]) -> Option<(String, Vec<[f32; 12]>, i32, String)> {
    if trae_brazos(&vm.m) { return None; }
    let tiene = |r: &str| { let b = &r[..r.len().saturating_sub(4)]; archivo(r).is_some() && archivo(&format!("{b}.vvd")).is_some() && [".dx90.vtx", ".vtx", ".dx80.vtx", ".sw.vtx"].iter().any(|x| archivo(&format!("{b}{x}")).is_some()) };
    let mut mj = crate::jugadores::manos_jugador();
    if !tiene(&mj.model) { let d = crate::jugadores::manos_def(); mj = crate::nucleo::ManosPm { model: d.model, skin: 0.0, body: "0000000".into(), match_body_skin: false }; }
    let r = mj.model.clone(); let mh = modelo(&r)?;
    let nom: HashMap<String, usize> = vm.m.huesos.iter().enumerate().map(|(i, h)| (h.n.to_lowercase(), i)).collect();
    let vb = nom.contains_key("valvebiped.bip01_r_hand") || nom.contains_key("valvebiped.bip01_l_hand");
    let hs = &mh.m.huesos;
    if !vb && (hs.iter().filter(|h| nom.contains_key(&h.n.to_lowercase())).count() as f32) < (4.0f32).max(hs.len() as f32 * 0.5) { return None; }
    let oculto = |n: &str| -> bool { if !vb { return false; } let l = n.to_lowercase(); (l.contains("_r_") && !nom.contains_key("valvebiped.bip01_r_hand")) || (l.contains("_l_") && !nom.contains_key("valvebiped.bip01_l_hand")) };
    let mut w: Vec<[f32; 12]> = Vec::with_capacity(hs.len()); let mut oc = vec![false; hs.len()];
    for (i, h) in hs.iter().enumerate() {
        oc[i] = oculto(&h.n) || (h.pa >= 0 && (h.pa as usize) < i && oc[h.pa as usize] && !nom.contains_key(&h.n.to_lowercase()));
        let x = match nom.get(&h.n.to_lowercase()) {
            Some(&j) if j < wv.len() => wv[j],
            _ => {
                let mut l = gmf::m34(h.pos, h.q);
                // (procedurales: el giro de la mano respecto de su antebrazo elige cuánto pesa cada disparador)
                if let Some((ctrl, tr)) = &h.proc { if h.pa >= 0 && *ctrl < i && hs[*ctrl].pa >= 0 && !tr.is_empty() {
                    let (a, b) = (q_de(&w[hs[*ctrl].pa as usize]), q_de(&w[*ctrl]));
                    let sq = gmf::qmul([-a[0], -a[1], -a[2], a[3]], b);
                    let ws: Vec<f32> = tr.iter().map(|t| { let d = (t.tq[0] * sq[0] + t.tq[1] * sq[1] + t.tq[2] * sq[2] + t.tq[3] * sq[3]).abs().min(1.0); (1.0 - 2.0 * d.acos() * t.inv).max(0.0) }).collect();
                    let tot: f32 = ws.iter().sum(); let (mut q, mut p) = ([0f32; 4], [0f32; 3]);
                    if tot <= 0.001 { q = tr[0].q; p = tr[0].pos; } else { for (t, &wt) in tr.iter().zip(&ws) { if wt == 0.0 { continue; } let k = wt / tot; let (mut da, mut db) = (0.0, 0.0); for c in 0..4 { da += (t.q[c] - q[c]).powi(2); db += (t.q[c] + q[c]).powi(2); } if da > db { for c in 0..4 { q[c] = -q[c]; } } for c in 0..4 { q[c] += k * t.q[c]; } for c in 0..3 { p[c] += k * t.pos[c]; } } }
                    l = gmf::m34(p, gmf::qnorm(q));
                } }
                if h.pa >= 0 && (h.pa as usize) < i { gmf::mul34(&w[h.pa as usize], &l) } else { l }
            }
        };
        w.push(x);
    }
    let cero = [0.0f32; 12];
    Some((r, w.iter().zip(hs.iter()).enumerate().map(|(i, (w, h))| if oc[i] { let mut z = cero; z[3] = w[3]; z[7] = w[7]; z[11] = w[11]; z } else { gmf::mul34(w, &h.p2b) }).collect(), mj.skin as i32, mj.body))
}
/// los huesos en el espacio del modelo (W) de la pose de ahora de una entidad (para enganches y huesos del Lua)
fn mundo_de(md: &Modelo, a: Option<&SecEnt>) -> Vec<[f32; 12]> {
    let m = &md.m;
    let ps = match a { Some(s) => { let an = &m.anims[s.anim]; let fps = if an.fps > 0.0 { an.fps as f64 } else { 30.0 }; let n = (an.nf - 1).max(1) as f64; let fr = if s.lp { (s.t * fps) % n } else { (s.t * fps).min(n) }; gmf::pose_capas(m, &md.capas, s.anim, fr as i32) } None => { let ia = m.secuencias.first().map(|q| q.anim).filter(|&x| x >= 0).unwrap_or(0) as usize; if m.anims.is_empty() { gmf::Pose { p: m.huesos.iter().map(|h| h.pos).collect(), q: m.huesos.iter().map(|h| h.q).collect(), ok: true, falta: false } } else { gmf::pose_capas(m, &md.capas, ia, 0) } } };
    gmf::mundo_huesos(m, &ps)
}

// ---------------- secuencias de las entidades ----------------
#[derive(Clone, Copy)]
pub(crate) struct SecEnt { pub i: usize, pub anim: usize, pub t: f64, pub lp: bool, pub dur: f64 }
#[derive(Clone)]
enum Pide { Nombre(String), Idx(i64), Act(i32) }
#[derive(Default)]
struct AnimEnt { sec: Option<SecEnt>, rate: Option<f64>, act: i32, pose: HashMap<String, f32>, pide: Option<Pide>, alias: HashMap<usize, i32>, nb: bool, loco: Option<Valor>, dm: bool }
fn an<X>(id: i64, f: impl FnOnce(&mut AnimEnt) -> X) -> X { e3(|s| f(s.anim.entry(id).or_default())) }
fn an_ver<X>(id: i64, f: impl FnOnce(&AnimEnt) -> X) -> Option<X> { e3(|s| s.anim.get(&id).map(f)) }
fn es_nb(e: &Valor) -> bool { ent_id(e).and_then(|id| an_ver(id, |a| a.nb)).unwrap_or(false) }
fn es_vm(e: &Valor) -> bool { ce(e, |x| x.tipo == TipoEnt::Vm).unwrap_or(false) }
/// el modelo de una entidad (la vista: el ViewModel del arma que tiene el jugador)
fn modelo_ent(e: &Valor) -> Option<Rc<Modelo>> {
    let m = ce(e, |x| x.modelo.clone())?;
    if m.is_empty() && es_vm(e) { return vista_modelo().and_then(|r| modelo(&r)); }
    modelo(&m)
}
fn actos(e: &mut Estado) {
    if e3(|s| !s.act_num.is_empty()) { return; }
    let gl = e.globales(); let mut l = vec![];
    for (k, v) in gl.borrow().pares() { if let (Valor::Cad(k), Valor::Num(x)) = (&k, &v) { let s = String::from_utf8_lossy(k.bytes()).into_owned(); if s.starts_with("ACT_") { l.push((s, *x as i32)); } } }
    l.sort();
    e3(|s| { for (k, v) in l { s.act_nom.entry(v).or_insert_with(|| k.clone()); s.act_num.insert(k, v); } });
}
fn act_de(nom: &str) -> Option<i32> { e3(|s| s.act_num.get(&nom.to_uppercase()).copied()) }
fn act_nombre(v: i32) -> String { e3(|s| s.act_nom.get(&v).cloned()).unwrap_or_default() }
fn clase_act(nom: &str) -> &'static str {
    let n = nom.to_uppercase(); if n.is_empty() { return ""; }
    if n.contains("CROUCH") || n.contains("COVER_LOW") { return if n.contains("WALK") || n.contains("RUN") { "cwalk" } else { "cidle" }; }
    if n.contains("JUMP") || n.contains("GLIDE") { return "jump"; } if n.contains("RELOAD") { return "reload"; }
    if ["ATTACK", "MELEE", "RANGE", "SHOOT", "FIRE"].iter().any(|k| n.contains(k)) { return "attack"; }
    if n.contains("RUN") { return "run"; } if n.contains("WALK") { return "walk"; } if n.contains("IDLE") { return "idle"; } ""
}
/// gmnbSecsDeAct
fn secs_de_act(m: &Mdl, act: i32) -> Vec<usize> {
    let mut l: Vec<usize> = m.secuencias.iter().enumerate().filter(|(_, s)| !s.act.is_empty() && act_de(&s.act) == Some(act)).map(|(i, _)| i).collect();
    if !l.is_empty() { return l; }
    let cat = clase_act(&act_nombre(act)); if cat.is_empty() { return l; }
    let mut mejor: Option<(String, Vec<usize>)> = None;
    for (i, s) in m.secuencias.iter().enumerate() { if s.act.is_empty() { continue; } let nn = s.act.to_uppercase(); if clase_act(&nn) != cat { continue; } match &mut mejor { None => mejor = Some((nn, vec![i])), Some((a, ll)) => if nn.len() < a.len() { mejor = Some((nn, vec![i])); } else if nn == *a { ll.push(i); } } }
    if let Some((_, ll)) = mejor { return ll; }
    let re: &[&str] = match cat { "idle" => &["idle", "stand"], "walk" => &["walk"], "run" => &["run"], "jump" => &["jump", "glide"], "attack" => &["attack", "melee", "shoot", "fire"], "cidle" | "cwalk" => &["crouch", "duck"], "reload" => &["reload"], _ => &[] };
    for (i, s) in m.secuencias.iter().enumerate() { let nn = s.n.to_lowercase(); if re.iter().any(|k| nn.contains(k)) { l.push(i); } }
    l.truncate(8); l
}
fn alias(id: i64, m: &Mdl, i: usize, act: i32) { if let Some(s) = m.secuencias.get(i) { if !(!s.act.is_empty() && act_de(&s.act) == Some(act)) { an(id, |a| { a.alias.insert(i, act); }); } } }
fn pose_vals(id: i64) -> HashMap<String, f32> { an_ver(id, |a| a.pose.clone()).unwrap_or_default() }
/// gmnbSecuencia: pone la secuencia (por nombre, número o actividad); devuelve lo que dura
fn secuencia(e: &Valor, q: Pide) -> f64 {
    let Some(id) = ent_id(e) else { return 0.0 };
    let Some(md) = modelo_ent(e) else { an(id, |a| a.pide = Some(q)); return 0.0 };
    let m = &md.m;
    let i: i64 = match &q {
        Pide::Nombre(nm) => { let nm = nm.to_lowercase(); m.secuencias.iter().position(|s| s.n.to_lowercase() == nm).map(|x| x as i64).unwrap_or(-1) }
        Pide::Idx(i) => *i,
        Pide::Act(act) => { let l = secs_de_act(m, *act); match l.first() { Some(&i) => { alias(id, m, i, *act); i as i64 } None => -1 } }
    };
    if i < 0 || i as usize >= m.secuencias.len() { an(id, |a| a.pide = Some(q)); return 0.0; }
    let sq = &m.secuencias[i as usize]; let mut ai = sq.anim;
    if (ai < 0 || ai as usize >= m.anims.len()) && sq.grid.is_some() { let pv = pose_vals(id); ai = gmf::anim_de(m, i as usize, &|k| pv.get(k).copied()); if ai < 0 || ai as usize >= m.anims.len() { ai = sq.grid.as_ref().and_then(|g| g.iter().copied().find(|&x| x >= 0 && (x as usize) < m.anims.len())).unwrap_or(-1); } }
    if ai < 0 || ai as usize >= m.anims.len() { an(id, |a| a.pide = Some(q)); return 0.0; }
    let a = &m.anims[ai as usize]; let dur = ((a.nf - 1).max(0) as f64 / if a.fps > 0.0 { a.fps as f64 } else { 30.0 }).max(0.0);
    an(id, |x| { x.pide = None; x.sec = Some(SecEnt { i: i as usize, anim: ai as usize, t: 0.0, lp: sq.lp, dur }); });
    dur
}
fn sec_de(e: &Valor, i: &Valor) -> i64 { if i.es_nil() { ent_id(e).and_then(|id| an_ver(id, |a| a.sec.map(|s| s.i as i64))).flatten().unwrap_or(-1) } else { num(i, -1.0) as i64 } }
/// la escala del modelo
fn escala(e: &Valor) -> f64 { ce(e, |x| x.escala).filter(|s| *s > 0.0).unwrap_or(1.0) }

// ---------------- la locomoción (CLuaLocomotion) ----------------
pub(crate) struct Loco {
    id: i64, meta: Option<V3>, mirar: Option<V3>, vel0: f64, acel: f64, decel: f64, salto: f64, paso: f64, giro: f64, grav: f64, caida: f64,
    v: V3, suelo: bool, trabado: bool, t_trabado: f64, t_ap: Option<f64>, dir_mov: Option<V3>, dist_meta: f64, suelo_aviso: Option<bool>, vio_suelo: bool, toques: HashMap<i64, f64>,
}
fn lo<X>(v: &Valor, f: impl FnOnce(&mut Loco) -> X) -> Option<X> { match v { Valor::Udata(u) => u.con_mut(f), _ => None } }
fn loco_de(e: &Valor) -> Option<Valor> { let id = ent_id(e)?; an_ver(id, |a| a.loco.clone()).flatten() }
fn mt_simple(nombre: &str, metas: &str) -> TablaRef {
    let m = Tabla::nueva_ref(); let i = Tabla::nueva_ref();
    m.borrow_mut().set_str("__index", Valor::Tabla(i.clone())); m.borrow_mut().set_str("MetaName", cad(nombre));
    g(|g| g.metas.set(metas.to_string(), i.clone())); m
}
thread_local! { static MTS: RefCell<HashMap<&'static str, TablaRef>> = RefCell::new(HashMap::new()); }
fn mt_de(k: &'static str) -> Option<TablaRef> { MTS.with(|m| m.borrow().get(k).cloned()) }
fn idx(m: &TablaRef) -> TablaRef { match m.borrow().get_str("__index") { Valor::Tabla(t) => t, _ => m.clone() } }
fn loco_nuevo(id: i64) -> Valor {
    let l = Loco { id, meta: None, mirar: None, vel0: 0.0, acel: 400.0, decel: 400.0, salto: 58.0, paso: 18.0, giro: 200.0, grav: 1000.0, caida: 200.0, v: V3::default(), suelo: false, trabado: false, t_trabado: 0.0, t_ap: None, dir_mov: None, dist_meta: 0.0, suelo_aviso: None, vio_suelo: false, toques: HashMap::new() };
    Valor::Udata(Udata::nueva(l, mt_de("loco")))
}
fn ahora() -> f64 { h(|h| h.tiempo()) }
fn instalar_loco() {
    let m = mt_simple("CLuaLocomotion", "CLuaLocomotion"); let i = idx(&m);
    MTS.with(|x| x.borrow_mut().insert("loco", m));
    fn vg_(v: &Valor) -> Option<V3> { vec_de(v).map(a_juego) }
    def(&i, "Approach", |_, a, _| { if let Some(p) = vg_(&ar(a, 1)) { let t = ahora(); lo(&ar(a, 0), |l| { l.meta = Some(p); l.t_ap = Some(t); }); } Ok(()) });
    def(&i, "FaceTowards", |_, a, _| { if let Some(p) = vg_(&ar(a, 1)) { lo(&ar(a, 0), |l| l.mirar = Some(p)); } Ok(()) });
    macro_rules! campo { ($set:literal, $get:literal, $f:ident) => {
        def(&i, $set, |_, a, _| { let x = num(&ar(a, 1), 0.0); lo(&ar(a, 0), |l| l.$f = if x.is_nan() { 0.0 } else { x }); Ok(()) });
        def(&i, $get, |_, a, o| n(o, lo(&ar(a, 0), |l| l.$f).unwrap_or(0.0)));
    } }
    campo!("SetDesiredSpeed", "GetDesiredSpeed", vel0); campo!("SetAcceleration", "GetAcceleration", acel); campo!("SetDeceleration", "GetDeceleration", decel);
    campo!("SetJumpHeight", "GetJumpHeight", salto); campo!("SetStepHeight", "GetStepHeight", paso); campo!("SetMaxYawRate", "GetMaxYawRate", giro);
    campo!("SetGravity", "GetGravity", grav); campo!("SetDeathDropHeight", "GetDeathDropHeight", caida);
    def(&i, "GetVelocity", |_, a, o| ok1(o, vvr(lo(&ar(a, 0), |l| l.v).unwrap_or_default())));
    def(&i, "SetVelocity", |_, a, _| { if let Some(v) = vec_de(&ar(a, 1)) { lo(&ar(a, 0), |l| l.v = vgr(v)); } Ok(()) });
    def(&i, "IsStuck", |_, a, o| b(o, lo(&ar(a, 0), |l| l.trabado).unwrap_or(false)));
    def(&i, "ClearStuck", |_, a, _| { lo(&ar(a, 0), |l| { l.trabado = false; l.t_trabado = 0.0; }); Ok(()) });
    let salto = |l: &mut Loco| { l.v.y = (2.0 * l.grav.max(1.0) * l.salto.max(1.0)).sqrt() * GS; l.suelo = false; };
    def(&i, "Jump", move |_, a, _| { lo(&ar(a, 0), |l| if l.suelo { salto(l); }); Ok(()) });
    def(&i, "JumpAcrossGap", move |_, a, _| { let p = vg_(&ar(a, 1)); let t = ahora(); lo(&ar(a, 0), |l| if l.suelo { if let Some(p) = p { l.meta = Some(p); l.t_ap = Some(t); } salto(l); }); Ok(()) });
    def(&i, "IsOnGround", |_, a, o| b(o, lo(&ar(a, 0), |l| l.suelo).unwrap_or(false)));
    def(&i, "IsClimbingOrJumping", |_, a, o| b(o, lo(&ar(a, 0), |l| !l.suelo).unwrap_or(false)));
    def(&i, "IsAttemptingToMove", |_, a, o| { let t = ahora(); b(o, lo(&ar(a, 0), |l| l.t_ap.map(|x| t - x < 0.25).unwrap_or(false)).unwrap_or(false)) });
    def(&i, "IsUsingLadder", |_, _, o| b(o, false));
    def(&i, "GetGroundMotionVector", |_, a, o| { let v = lo(&ar(a, 0), |l| l.v).unwrap_or_default(); let hh = (v.x * v.x + v.z * v.z).sqrt(); ok1(o, if hh > 1e-4 { vvd(v3(v.x / hh, 0.0, v.z / hh)) } else { nv(0.0, 0.0, 0.0) }) });
    def(&i, "GetCurrentAcceleration", |_, _, o| ok1(o, nv(0.0, 0.0, 0.0)));
    def(&i, "IsAreaTraversable", |_, _, o| b(o, true));
    def(&i, "GetNextBot", |_, a, o| { let id = lo(&ar(a, 0), |l| l.id).unwrap_or(-1); ok1(o, ent_por_id(id)) });
    for k in ["SetClimbAllowed", "SetJumpGapsAllowed", "SetAvoidAllowed", "SetDuckAllowed"] { def(&i, k, nada); }
    for k in ["GetClimbAllowed", "GetJumpGapsAllowed", "GetAvoidAllowed", "GetDuckAllowed"] { def(&i, k, |_, _, o| b(o, true)); }
}
fn ent_por_id(id: i64) -> Valor { g(|g| g.ents.iter().flatten().find(|x| x.0 == id).map(|x| x.1.clone())).unwrap_or_else(null) }

// ---------------- caminos sin malla de navegación ----------------
struct Medidas { r: f64, alto: f64, paso: f64, caida: f64 }
fn medidas(bot: &Valor) -> Medidas {
    let (paso, caida) = loco_de(bot).and_then(|l| lo(&l, |l| (l.paso, l.caida))).unwrap_or((18.0, 200.0));
    let esc = escala(bot); let (mut r, mut alto) = (0.3, 1.6);
    if let Some(Some([a, c])) = ce(bot, |x| x.limites) { r = a[0].abs().max(c[0].abs()).max(a[1].abs()).max(c[1].abs()) * GS * esc; alto = (c[2] - a[2]).abs() * GS * esc; }
    Medidas { r: r.clamp(0.12, 0.6), alto: if alto > 0.0 { alto.clamp(0.4, 3.0) } else { 1.6 }, paso: (if paso > 0.0 { paso } else { 18.0 } * GS).max(0.1), caida: (if caida > 0.0 { caida } else { 200.0 } * GS).clamp(0.3, 12.0) }
}
/// lo que no tapa: el propio nextbot, lo que persigue, las personas y los nextbots
struct Ign { objs: Vec<ObjId> }
fn ignorar(bot: &Valor, meta: Option<&Valor>) -> Ign {
    let mut objs: Vec<ObjId> = vec![];
    if let Some(Some(o)) = ce(bot, |x| x.o) { objs.push(o); }
    if let Some(m) = meta { if let Some(Some(o)) = ce(m, |x| x.o) { objs.push(o); } }
    let nbs: Vec<i64> = e3(|s| s.anim.iter().filter(|(_, a)| a.nb).map(|(k, _)| *k).collect());
    for id in nbs { if let Some(Some(o)) = ce(&ent_por_id(id), |x| x.o) { objs.push(o); } }
    Ign { objs }
}
/// un rayo que pasa a través de las personas
fn rayo(o: V3, d: V3, max: f64, ign: &Ign) -> Option<Golpe> {
    let mut o = o; let mut rest = max;
    for _ in 0..3 {
        let g = h(|h| h.raycast(o, d, rest, &ign.objs))?;
        if g.persona.is_none() { return Some(Golpe { t: g.t + (max - rest), ..g }); }
        let av = g.t + 0.05; o = o.add(d.scale(av)); rest -= av; if rest <= 0.0 { return None; }
    }
    None
}
fn piso(x: f64, y: f64, z: f64, r: &Medidas, ign: &Ign) -> Option<f64> { let up = r.paso + 0.06; let hh = rayo(v3(x, y + up, z), v3(0.0, -1.0, 0.0), up + r.caida, ign)?; if hh.n.y > 0.7 { Some(y + up - hh.t) } else { None } }
fn tapado(o: V3, e: V3, ign: &Ign) -> bool { let d = e.sub(o); let l = d.len(); l > 1e-4 && rayo(o, d.scale(1.0 / l), l, ign).is_some() }
fn libre(a: V3, bb: V3, r: &Medidas, ign: &Ign) -> bool {
    let (dx, dz) = (bb.x - a.x, bb.z - a.z); let l = (dx * dx + dz * dz).sqrt(); if l < 1e-3 { return true; }
    let (ux, uz) = (dx / l, dz / l); let nn = (l / 0.5).ceil().max(1.0) as usize; let rod = r.paso + 0.08; let pecho = (r.paso + 0.25).max((r.alto * 0.7).min(1.2));
    let (mut y0, mut x0, mut z0, mut cy, mut tramo) = (a.y, a.x, a.z, a.y, 0);
    for i in 1..=nn {
        let t = l * i as f64 / nn as f64; let (x, z) = (a.x + ux * t, a.z + uz * t);
        let Some(gy) = piso(x, cy, z, r, ign) else { return false }; if gy - cy > r.paso + 0.02 { return false; }
        cy = gy; tramo += 1;
        if tramo >= 4 || i == nn {
            for (hh, lados) in [(rod, &[0.0, -1.0, 1.0][..]), (pecho, &[0.0][..])] { for &sd in lados {
                if tapado(v3(x0 - uz * sd * r.r, y0 + hh, z0 + ux * sd * r.r), v3(x - uz * sd * r.r, cy + hh, z + ux * sd * r.r), ign) { return false; }
            } }
            x0 = x; z0 = z; y0 = cy; tramo = 0;
        }
    }
    true
}
/// gmnbAEstrella
fn a_estrella(a: V3, bb: V3, r: &Medidas, ign: &Ign) -> Option<(Vec<V3>, bool)> {
    let mg = 8.0; let mut c = 0.5f64.max(r.r * 1.6);
    let (x0, z0) = (a.x.min(bb.x) - mg, a.z.min(bb.z) - mg);
    let dims = |c: f64| (((a.x.max(bb.x) + mg - x0) / c).ceil() as i64, ((a.z.max(bb.z) + mg - z0) / c).ceil() as i64);
    let (mut nx, mut nz) = dims(c); if nx * nz > 40000 { c *= ((nx * nz) as f64 / 40000.0).sqrt(); let d = dims(c); nx = d.0; nz = d.1; }
    let nt = (nx * nz) as usize; let mut gc = vec![f64::INFINITY; nt]; let mut yy = vec![f64::NAN; nt]; let mut de = vec![-1i64; nt]; let mut cerrado = vec![false; nt];
    let cel = |x: f64, z: f64| (((x - x0) / c).floor() as i64).clamp(0, nx - 1) + (((z - z0) / c).floor() as i64).clamp(0, nz - 1) * nx;
    let cx = |k: i64| x0 + ((k % nx) as f64 + 0.5) * c; let cz = |k: i64| z0 + ((k / nx) as f64 + 0.5) * c;
    let (ini, fin) = (cel(a.x, a.z), cel(bb.x, bb.z)); let hf = |k: i64| { let (x, z) = (cx(k) - bb.x, cz(k) - bb.z); (x * x + z * z).sqrt() };
    let mut heap: std::collections::BinaryHeap<(std::cmp::Reverse<u64>, i64)> = Default::default();
    let clave = |f: f64| std::cmp::Reverse((f * 1000.0) as u64);
    gc[ini as usize] = 0.0; yy[ini as usize] = a.y; heap.push((clave(1.3 * hf(ini)), ini));
    let (mut mejor, mut hm, mut nodos) = (ini, hf(ini), 0);
    let pos = |k: i64, yy: &Vec<f64>| if k == ini { a } else { v3(cx(k), yy[k as usize], cz(k)) };
    let rod = r.paso + 0.08; let pecho = (r.paso + 0.25).max((r.alto * 0.7).min(1.2));
    while let Some((_, k)) = heap.pop() {
        if nodos >= 2500 { break; }
        if cerrado[k as usize] { continue; } cerrado[k as usize] = true; nodos += 1;
        let hk = hf(k); if hk < hm { hm = hk; mejor = k; }
        if k == fin { mejor = k; break; }
        let (ix, iz) = (k % nx, k / nx); let p = pos(k, &yy);
        for ddz in -1..=1 { for ddx in -1..=1 {
            if ddx == 0 && ddz == 0 { continue; } let (jx, jz) = (ix + ddx, iz + ddz); if jx < 0 || jz < 0 || jx >= nx || jz >= nz { continue; }
            let j = jx + jz * nx; if cerrado[j as usize] { continue; }
            let (qx, qz) = if j == fin { (bb.x, bb.z) } else { (cx(j), cz(j)) };
            let Some(gy) = piso(qx, p.y, qz, r, ign) else { continue }; if gy - p.y > r.paso + 0.02 { continue; }
            let (dx, dz) = (qx - p.x, qz - p.z); let l = (dx * dx + dz * dz).sqrt(); if l < 1e-4 { continue; } let (ux, uz) = (dx / l, dz / l);
            let lad: &[f64] = if k == ini || j == fin { &[0.0] } else { &[0.0, -1.0, 1.0] };
            let mut tapa = false;
            'f: for (hh, lados) in [(rod, lad), (pecho, &[0.0][..])] { for &sd in lados { if tapado(v3(p.x - uz * sd * r.r, p.y + hh, p.z + ux * sd * r.r), v3(qx - uz * sd * r.r, gy + hh, qz + ux * sd * r.r), ign) { tapa = true; break 'f; } } }
            if tapa { continue; }
            let ng = gc[k as usize] + l + (gy - p.y).max(0.0) * 2.0; if ng >= gc[j as usize] { continue; }
            gc[j as usize] = ng; yy[j as usize] = gy; de[j as usize] = k; heap.push((clave(ng + 1.3 * hf(j)), j));
        } }
    }
    let mut pts = vec![]; let mut k = mejor;
    while k >= 0 && pts.len() < 4000 { pts.push(if k == fin { v3(bb.x, yy[k as usize], bb.z) } else { pos(k, &yy) }); k = de[k as usize]; }
    pts.reverse(); if pts.is_empty() { return None; }
    Some((pts, mejor == fin))
}
fn hilo(pts: Vec<V3>, r: &Medidas, ign: &Ign) -> Vec<V3> {
    if pts.len() <= 2 { return pts; }
    let mut o = vec![pts[0]]; let mut i = 0;
    while i < pts.len() - 1 { let mut j = i + 1; while j + 1 < pts.len() && libre(pts[i], pts[j + 1], r, ign) { j += 1; } o.push(pts[j]); i = j; }
    o
}
#[derive(Default)]
pub(crate) struct Camino { ok: bool, meta: Option<V3>, ini: Option<V3>, t0: f64, tol: f64, ver: f64, pts: Vec<V3>, idx: usize, largos: Vec<f64>, rodeo: bool, t_l: f64, meta_l: Option<V3>, ini_l: Option<V3>, t_a: f64, meta_a: Option<V3>, llega_a: bool, bot: Option<Valor> }
fn ca<X>(v: &Valor, f: impl FnOnce(&mut Camino) -> X) -> Option<X> { match v { Valor::Udata(u) => u.con_mut(f), _ => None } }
/// gmnbCalcular
fn calcular(p: &Valor, bot: &Valor, meta: V3, ent: Option<&Valor>) -> bool {
    let a = ent_pos(bot); let r = medidas(bot); let ign = ignorar(bot, ent);
    let gy = piso(meta.x, meta.y + 0.2, meta.z, &r, &ign); let bb = v3(meta.x, gy.unwrap_or(meta.y), meta.z); let t = ahora();
    let st = ca(p, |c| (c.ok && !c.pts.is_empty() && !c.rodeo && t - c.t_l < 0.25 && c.meta_l.map(|m| m.sub(bb).len() < 0.75).unwrap_or(true) && c.ini_l.map(|m| m.sub(a).len() < 0.75).unwrap_or(true),
        c.rodeo && !c.pts.is_empty() && t - c.t_a < 0.5 && c.meta_a.map(|m| m.sub(bb).len() < 1.5).unwrap_or(true), c.pts.clone(), c.idx, c.llega_a)).unwrap_or((false, false, vec![], 1, false));
    let (reciente, viejo, pts0, idx0, llega_a) = st;
    let (pts, llega, rodeo, recta): (Vec<V3>, bool, bool, bool) = if reciente { (vec![a, bb], true, false, false) }
        else if libre(a, bb, &r, &ign) { (vec![a, bb], true, false, true) }
        else if viejo { let mut q: Vec<V3> = pts0[idx0.max(1).min(pts0.len())..].to_vec(); q.insert(0, a); if let Some(u) = q.last_mut() { *u = bb; } (q, llega_a, true, false) }
        else { match a_estrella(a, bb, &r, &ign) { Some((pp, ll)) => { let mut h2 = hilo(pp, &r, &ign); h2[0] = a; (h2, ll, true, false) } None => (vec![a, bb], false, true, false) } };
    let nuevo_a = rodeo && !viejo;
    ca(p, |c| {
        c.meta = Some(bb); c.ini = Some(a); c.ok = true; c.pts = pts; c.rodeo = rodeo;
        if recta { c.t_l = t; c.meta_l = Some(bb); c.ini_l = Some(a); }
        if nuevo_a { c.t_a = t; c.meta_a = Some(bb); c.llega_a = llega; }
        c.idx = 1; c.largos = vec![0.0]; for i in 1..c.pts.len() { let (u, w) = (c.pts[i - 1], c.pts[i]); let l = c.largos[i - 1] + ((w.x - u.x).powi(2) + (w.z - u.z).powi(2)).sqrt(); c.largos.push(l); }
    });
    llega
}
fn seguir(p: &Valor, bot: &Valor) {
    if !ca(p, |c| c.ok).unwrap_or(false) || !ce(bot, |x| x.vivo).unwrap_or(false) { return; }
    let pos = ent_pos(bot); let r = medidas(bot).r.max(0.3);
    let w = ca(p, |c| {
        c.bot = Some(bot.clone());
        if c.pts.is_empty() { c.pts = vec![pos, c.meta.unwrap_or(pos)]; }
        while c.idx < c.pts.len() - 1 { let w = c.pts[c.idx]; if ((w.x - pos.x).powi(2) + (w.z - pos.z).powi(2)).sqrt() < r { c.idx += 1; } else { break; } }
        let w = c.pts[c.idx.min(c.pts.len() - 1)]; let m = c.meta.unwrap_or(w); let d = ((m.x - pos.x).powi(2) + (m.z - pos.z).powi(2)).sqrt();
        if c.idx >= c.pts.len() - 1 && d <= c.tol.max(8.0) * GS { c.ok = false; return None; }
        Some(w)
    }).flatten();
    if let (Some(w), Some(l)) = (w, loco_de(bot)) { let t = ahora(); lo(&l, |l| { l.meta = Some(w); l.mirar = Some(w); l.t_ap = Some(t); }); }
}
fn tramo(c: &Camino, i: i64) -> Valor {
    let p0 = if c.pts.is_empty() { vec![c.ini.unwrap_or_default(), c.meta.or(c.ini).unwrap_or_default()] } else { c.pts.clone() };
    let k = i.clamp(0, p0.len() as i64 - 1) as usize; let w = p0[k]; let u = p0[k.saturating_sub(1)]; let d = w.sub(u); let l = d.len(); let dd = c.largos.get(k).copied().unwrap_or(0.0);
    tabla_kv(vec![("pos", vv(w)), ("type", Valor::Num(0.0)), ("how", Valor::Num(9.0)), ("distanceFromStart", Valor::Num(dd / GS)), ("length", Valor::Num(dd / GS)), ("forward", vvd(if l > 1e-4 { d.scale(1.0 / l) } else { v3(0.0, 0.0, 1.0) })), ("curvature", Valor::Num(0.0)), ("area", area(w))])
}
fn instalar_camino(e: &mut Estado) {
    let m = mt_simple("PathFollower", "PathFollower"); let i = idx(&m);
    MTS.with(|x| x.borrow_mut().insert("camino", m));
    def(&e.globales(), "Path", |_, _, o| ok1(o, Valor::Udata(Udata::nueva(Camino { tol: 25.0, ver: 300.0, idx: 1, ..Default::default() }, mt_de("camino")))));
    def(&i, "SetMinLookAheadDistance", |_, a, _| { let x = num(&ar(a, 1), 0.0); ca(&ar(a, 0), |c| c.ver = x); Ok(()) });
    def(&i, "GetMinLookAheadDistance", |_, a, o| n(o, ca(&ar(a, 0), |c| c.ver).unwrap_or(0.0)));
    def(&i, "SetGoalTolerance", |_, a, _| { let x = num(&ar(a, 1), 0.0); ca(&ar(a, 0), |c| c.tol = x); Ok(()) });
    def(&i, "GetGoalTolerance", |_, a, o| n(o, ca(&ar(a, 0), |c| c.tol).unwrap_or(0.0)));
    def(&i, "Compute", |_, a, o| { let (p, bot) = (ar(a, 0), ar(a, 1)); let Some(m) = vec_de(&ar(a, 2)) else { return b(o, false) }; if !es_ent(&bot) { return b(o, false); } let t = ahora(); ca(&p, |c| c.t0 = t); let r = calcular(&p, &bot, a_juego(m), None); b(o, r) });
    def(&i, "IsValid", |_, a, o| b(o, ca(&ar(a, 0), |c| c.ok).unwrap_or(false)));
    def(&i, "Invalidate", |_, a, _| { ca(&ar(a, 0), |c| c.ok = false); Ok(()) });
    def(&i, "GetAge", |_, a, o| { let t = ahora(); n(o, ca(&ar(a, 0), |c| t - c.t0).unwrap_or(0.0)) });
    def(&i, "ResetAge", |_, a, _| { let t = ahora(); ca(&ar(a, 0), |c| c.t0 = t); Ok(()) });
    def(&i, "GetLength", |_, a, o| n(o, ca(&ar(a, 0), |c| if c.ok { c.largos.last().copied().unwrap_or(0.0) / GS } else { 0.0 }).unwrap_or(0.0)));
    def(&i, "GetStart", |_, a, o| ok1(o, vv(ca(&ar(a, 0), |c| c.ini.unwrap_or_default()).unwrap_or_default())));
    def(&i, "GetEnd", |_, a, o| ok1(o, vv(ca(&ar(a, 0), |c| c.meta.unwrap_or_default()).unwrap_or_default())));
    let ult = |c: &Camino| if c.pts.is_empty() { 1 } else { c.pts.len() as i64 - 1 };
    def(&i, "GetCurrentGoal", |_, a, o| ok1(o, ca(&ar(a, 0), |c| tramo(c, c.idx as i64)).unwrap_or(Valor::Nil)));
    def(&i, "FirstSegment", |_, a, o| ok1(o, ca(&ar(a, 0), |c| tramo(c, 0)).unwrap_or(Valor::Nil)));
    def(&i, "LastSegment", move |_, a, o| ok1(o, ca(&ar(a, 0), |c| tramo(c, ult(c))).unwrap_or(Valor::Nil)));
    def(&i, "NextSegment", |_, a, o| ok1(o, ca(&ar(a, 0), |c| tramo(c, c.idx as i64 + 1)).unwrap_or(Valor::Nil)));
    def(&i, "PriorSegment", |_, a, o| ok1(o, ca(&ar(a, 0), |c| tramo(c, c.idx as i64 - 1)).unwrap_or(Valor::Nil)));
    def(&i, "GetAllSegments", move |_, a, o| ok1(o, ca(&ar(a, 0), |c| tab_de((0..=ult(c)).map(|k| tramo(c, k)).collect())).unwrap_or(Valor::Nil)));
    def(&i, "GetPositionOnPath", |_, a, o| { let d = num(&ar(a, 1), 0.0).max(0.0) * GS; ok1(o, vv(ca(&ar(a, 0), |c| {
        for i in 1..c.pts.len() { if c.largos[i] >= d { let (u, w) = (c.pts[i - 1], c.pts[i]); let f = (d - c.largos[i - 1]) / (c.largos[i] - c.largos[i - 1]).max(1e-6); return u.add(w.sub(u).scale(f)); } }
        c.pts.last().copied().or(c.meta).unwrap_or_default() }).unwrap_or_default())) });
    def(&i, "GetClosestPosition", |_, a, o| { let q = vec_de(&ar(a, 1)).map(a_juego); ok1(o, vv(ca(&ar(a, 0), |c| {
        let Some(q) = q else { return c.meta.unwrap_or_default() }; let (mut best, mut bd) = (c.meta.unwrap_or_default(), f64::INFINITY);
        for i in 1..c.pts.len() { let (u, w) = (c.pts[i - 1], c.pts[i]); let d = w.sub(u); let l2 = d.len_sq().max(1e-9); let t = (q.sub(u).dot(d) / l2).clamp(0.0, 1.0); let cc = u.add(d.scale(t)); let dd = cc.sub(q).len_sq(); if dd < bd { bd = dd; best = cc; } }
        best }).unwrap_or_default())) });
    def(&i, "GetCursorPosition", |_, a, o| { let p = ar(a, 0); let bot = ca(&p, |c| c.bot.clone()).flatten(); let Some(bot) = bot else { return n(o, 0.0) }; let pos = ent_pos(&bot);
        n(o, ca(&p, |c| { if c.pts.len() < 2 { return 0.0; } let i = c.idx.clamp(1, c.pts.len() - 1); let (u, w) = (c.pts[i - 1], c.pts[i]); let (dx, dz) = (w.x - u.x, w.z - u.z); let l = (dx * dx + dz * dz).sqrt().max(1e-9); let t = (((pos.x - u.x) * dx + (pos.z - u.z) * dz) / l).clamp(0.0, l); (c.largos[i - 1] + t) / GS }).unwrap_or(0.0)) });
    def(&i, "GetCursorData", |_, a, o| { let p = ar(a, 0); let bot = ca(&p, |c| c.bot.clone()).flatten(); let pos = bot.map(|b| ent_pos(&b)).unwrap_or_default(); ok1(o, tabla_kv(vec![("pos", vv(pos)), ("forward", vvd(v3(0.0, 0.0, 1.0))), ("curvature", Valor::Num(0.0))])) });
    for k in ["MoveCursorToStart", "MoveCursorToEnd", "MoveCursorTo", "MoveCursorToClosestPosition", "MoveCursor", "Draw"] { def(&i, k, nada); }
    def(&i, "GetHindrance", |_, _, o| ok1(o, null()));
    def(&i, "Update", |_, a, _| { seguir(&ar(a, 0), &ar(a, 1)); Ok(()) });
    def(&i, "Chase", |_, a, _| {
        let (p, bot, ent) = (ar(a, 0), ar(a, 1), ar(a, 2)); let t = ahora();
        if es_ent(&ent) && ce(&ent, |x| x.vivo).unwrap_or(false) && es_ent(&bot) && ca(&p, |c| !c.ok || t - c.t0 > 0.1).unwrap_or(false) { ca(&p, |c| c.t0 = t); let m = ent_pos(&ent); calcular(&p, &bot, m, Some(&ent)); }
        seguir(&p, &bot); Ok(())
    });
}
/// un área de navegación de mentira (el piso debajo de un punto)
fn area(p: V3) -> Valor {
    let c = h(|h| h.raycast(p.add(v3(0.0, 2.0, 0.0)), v3(0.0, -1.0, 0.0), 60.0, &[])).map(|x| p.add(v3(0.0, 2.0 - x.t, 0.0))).unwrap_or(p);
    let t = Tabla::nueva_ref(); t.borrow_mut().set_str("__c", vv(c)); t.borrow_mut().set_meta(mt_de("area")); Valor::Tabla(t)
}
fn instalar_nav(e: &mut Estado) {
    let m = mt_simple("CNavArea", "CNavArea"); let i = idx(&m);
    MTS.with(|x| x.borrow_mut().insert("area", m.clone()));
    let c_de = |v: &Valor| -> Valor { match v { Valor::Tabla(t) => t.borrow().get_str("__c"), _ => nv(0.0, 0.0, 0.0) } };
    let piso_de = |p: V3| h(|h| h.raycast(p.add(v3(0.0, 2.0, 0.0)), v3(0.0, -1.0, 0.0), 60.0, &[])).map(|x| p.add(v3(0.0, 2.0 - x.t, 0.0))).unwrap_or(p);
    def(&i, "GetCenter", move |_, a, o| ok1(o, c_de(&ar(a, 0))));
    def(&i, "GetClosestPointOnArea", move |_, a, o| ok1(o, match vec_de(&ar(a, 1)) { Some(p) => vv(piso_de(a_juego(p))), None => c_de(&ar(a, 0)) }));
    def(&i, "GetRandomPoint", move |e, a, o| { let c = vec_de(&c_de(&ar(a, 0))).map(a_juego).unwrap_or_default(); let (rx, rz) = (e.azar() - 0.5, e.azar() - 0.5); ok1(o, vv(piso_de(c.add(v3(rx * 8.0, 0.0, rz * 8.0))))) });
    def(&i, "GetZ", move |_, a, o| { let p = vec_de(&ar(a, 1)).map(a_juego).map(piso_de).or_else(|| vec_de(&c_de(&ar(a, 0))).map(a_juego)).unwrap_or_default(); n(o, a_source(p)[2]) });
    def(&i, "GetID", |_, _, o| n(o, 1.0)); def(&i, "GetSizeX", |_, _, o| n(o, 315.0)); def(&i, "GetSizeY", |_, _, o| n(o, 315.0));
    def(&i, "GetCorner", move |_, a, o| ok1(o, c_de(&ar(a, 0))));
    for k in ["IsValid", "Contains", "IsFlat", "IsConnected", "IsVisible", "IsOverlapping", "IsRoughlySquare"] { def(&i, k, |_, _, o| b(o, true)); }
    for k in ["IsUnderwater", "IsBlocked", "HasAttributes", "IsOpen", "IsClosed", "IsOpenListEmpty"] { def(&i, k, |_, _, o| b(o, false)); }
    for k in ["GetHidingSpots", "GetAdjacentAreas", "GetIncomingConnections", "GetLadders", "GetVisibleAreas", "GetAdjacentAreasAtSide", "GetSpotEncounters", "GetExtentInfo"] { def(&i, k, |_, _, o| ok1(o, Valor::Tabla(Tabla::nueva_ref()))); }
    for k in ["GetAdjacentCount", "GetAttributes", "ComputeAdjacentConnectionHeightChange", "ComputeGroundHeightChange", "GetCostSoFar", "GetTotalCost"] { def(&i, k, |_, _, o| n(o, 0.0)); }
    def(&i, "GetPlace", |_, _, o| ok1(o, cad("")));
    for k in ["SetAttributes", "AddHidingSpot", "Draw", "DrawSpots", "Remove", "SetPlace", "ClearSearchLists", "AddToClosedList", "AddToOpenList", "RemoveFromClosedList", "SetCostSoFar", "SetTotalCost", "SetParent", "UpdateOnOpenList"] { def(&i, k, nada); }
    let nav = lib(e, "navmesh");
    def(&nav, "IsLoaded", |_, _, o| b(o, true)); def(&nav, "GetNavAreaCount", |_, _, o| n(o, 1.0)); def(&nav, "IsGenerating", |_, _, o| b(o, false));
    for k in ["GetAllNavAreas", "Find", "FindInBox", "GetPlayerSpawnPoints"] { def(&nav, k, |_, _, o| ok1(o, Valor::Tabla(Tabla::nueva_ref()))); }
    for k in ["GetNavLadderByID", "GetMarkedArea", "GetMarkedLadder"] { def(&nav, k, nada); }
    for k in ["GetNearestNavArea", "GetNavArea"] { def(&nav, k, |_, a, o| ok1(o, area(vec_de(&ar(a, 0)).map(a_juego).unwrap_or_default()))); }
    def(&nav, "GetNavAreaByID", |_, _, o| { let j = g(|g| g.jug.clone()); ok1(o, area(ent_pos(&j))) });
    for k in ["BeginGeneration", "Load", "Save", "Reset", "AddWalkableSeed", "ClearWalkableSeeds", "SetMarkedArea", "SetMarkedLadder", "SetPlayerSpawnName"] { def(&nav, k, nada); }
    def(&nav, "GetGroundHeight", |_, a, o| { let Some(p) = vec_de(&ar(a, 0)) else { return Ok(()) }; let gp = a_juego(p).add(v3(0.0, 0.5, 0.0)); match h(|h| h.raycast(gp, v3(0.0, -1.0, 0.0), 400.0, &[])) { Some(x) => { o.push(Valor::Num(a_source(gp.add(v3(0.0, -x.t, 0.0)))[2])); o.push(nv(0.0, 0.0, 1.0)); Ok(()) } None => Ok(()) } });
}

/// los huesos del jugador que da el juego (vacío si no es el jugador o el juego no los sabe: va el modelo en reposo)
fn huesos_jug(x: &Valor) -> Vec<(String, V3, [V3; 3])> { if es_jug(x) { h(|h| h.huesos_jugador()) } else { Vec::new() } }
/// los enganches del jugador (los de los modelos de jugador de GMod) y el hueso de donde salen («» los ojos)
const ENG_JUG: [(&str, &str); 6] = [("eyes", ""), ("anim_attachment_rh", "valvebiped.bip01_r_hand"), ("anim_attachment_lh", "valvebiped.bip01_l_hand"), ("anim_attachment_head", "valvebiped.bip01_head1"), ("chest", "valvebiped.bip01_spine2"), ("forward", "")];
fn eng_jug(i: i64) -> Option<Valor> {
    let (_, hueso) = ENG_JUG.get(usize::try_from(i).ok()?)?;
    let (p, an_) = if hueso.is_empty() { let c = h(|h| h.cam().clone()); (ojo(), dir_ang(ds(c.fwd))) } else {
        let hj = h(|h| h.huesos_jugador()); let b = hj.iter().find(|b| b.0.to_lowercase() == *hueso)?; (b.1, mat_ang(ds(b.2[0]), ds(b.2[1]), ds(b.2[2]))) };
    Some(tabla_kv(vec![("Pos", vv(p)), ("Ang", naa(an_)), ("Bone", Valor::Num(0.0))]))
}

// ---------------- la API en las entidades (gmnbApi) ----------------
fn instalar_api(_e: &mut Estado) {
    let Some(em) = g(|g| g.mt.ent_m.clone()) else { return };
    let orig = |k: &str| em.borrow().get_str(k);
    // (en los nextbots y en la vista; en lo demás, lo que había)
    let envolver = |k: &str, f: Rc<dyn Fn(&mut Estado, &[Valor], &mut Vec<Valor>) -> R>| {
        let o0 = orig(k);
        def(&em, k, move |e, a, o| { let x = ar(a, 0); if es_nb(&x) || es_vm(&x) { return f(e, a, o); } if let Valor::Func(_) = o0 { o.extend(e.llamar_aqui(&o0, a)?); } Ok(()) });
    };
    // (los huesos y los enganches: también en el jugador —los huesos que dibuja el juego o los de su modelo—, en el arma
    // en la mano —el sable: su hoja sale del enganche «blade1»— y en las entidades con un modelo que se carga)
    let envolver_h = |k: &str, f: Rc<dyn Fn(&mut Estado, &[Valor], &mut Vec<Valor>) -> R>| {
        let o0 = orig(k);
        def(&em, k, move |e, a, o| { let x = ar(a, 0); if es_nb(&x) || es_vm(&x) || es_jug(&x) || (ent_tipo(&x) != Some(TipoEnt::Jug) && modelo_ent(&x).is_some()) { return f(e, a, o); } if let Valor::Func(_) = o0 { o.extend(e.llamar_aqui(&o0, a)?); } Ok(()) });
    };
    // (el ViewModel anima con la del arma que tiene en la mano: su secuencia, su ciclo y su velocidad —vm:GetCycle()—)
    let id0 = |a: &[Valor]| { let x = ar(a, 0); if es_vm(&x) { vista_id() } else { ent_id(&x) }.unwrap_or(-1) };
    def(&em, "StartActivity", |e, a, _| { actos(e); let x = ar(a, 0); let act = num(&ar(a, 1), 0.0) as i32; if let Some(id) = ent_id(&x) { an(id, |s| { s.act = act; s.rate = Some(1.0); }); } secuencia(&x, Pide::Act(act)); Ok(()) });
    def(&em, "GetActivity", move |_, a, o| n(o, an_ver(id0(a), |s| s.act).unwrap_or(0) as f64));
    def(&em, "IsNextBot", |_, a, o| b(o, es_nb(&ar(a, 0))));
    def(&em, "BodyMoveXY", |_, a, _| {
        let x = ar(a, 0); if !es_nb(&x) { return Ok(()); } let Some(id) = ent_id(&x) else { return Ok(()) };
        let Some(md) = modelo_ent(&x) else { return Ok(()) }; let Some(l) = loco_de(&x) else { return Ok(()) };
        let Some((v, suelo)) = lo(&l, |l| (l.v, l.suelo)) else { return Ok(()) }; let Some(s) = an_ver(id, |s| s.sec).flatten() else { return Ok(()) };
        if !suelo { return Ok(()); }
        let vs = vsr(v); let sp = (vs[0] * vs[0] + vs[1] * vs[1]).sqrt(); if sp < 1.0 { return Ok(()); }
        let r = vs[1].atan2(vs[0]) - quat_ang(ent_q(&x))[1] * RAD; let pp = &md.m.pose_params;
        let g0 = an(id, |s| {
            if pp.iter().any(|k| k == "move_x" || k == "move_y") { s.pose.insert("move_x".into(), r.cos() as f32); s.pose.insert("move_y".into(), -r.sin() as f32); }
            if pp.iter().any(|k| k == "move_yaw") { s.pose.insert("move_yaw".into(), nrm(r / RAD) as f32); }
            s.pose.clone()
        });
        let gs = gmf::sec_vel_suelo(&md.m, s.i, &|k| g0.get(k).copied()) as f64 * escala(&x);
        if gs > 0.5 { an(id, |s| s.rate = Some((sp / gs).min(10.0))); }
        Ok(())
    });
    def(&em, "GetRangeTo", |_, a, o| { let p = ent_pos(&ar(a, 0)); let q = { let y = ar(a, 1); if es_ent(&y) { ent_pos(&y) } else { vec_de(&y).map(a_juego).unwrap_or(p) } }; n(o, p.sub(q).len() / GS) });
    def(&em, "GetRangeSquaredTo", |_, a, o| { let p = ent_pos(&ar(a, 0)); let q = { let y = ar(a, 1); if es_ent(&y) { ent_pos(&y) } else { vec_de(&y).map(a_juego).unwrap_or(p) } }; let d = p.sub(q).len() / GS; n(o, d * d) });
    def(&em, "IsAbleToSee", |_, a, o| {
        let (x, y) = (ar(a, 0), ar(a, 1)); if !es_ent(&y) || !ce(&y, |z| z.vivo).unwrap_or(false) { return b(o, false); }
        let pa = ent_pos(&x).add(v3(0.0, 1.5, 0.0)); let pb = ent_pos(&y).add(v3(0.0, 1.2, 0.0)); let d = pb.sub(pa); let l = d.len();
        let ign: Vec<ObjId> = ce(&x, |z| z.o).flatten().into_iter().collect();
        let hh = h(|h| h.raycast(pa, d.scale(1.0 / l.max(1e-4)), l, &ign)); b(o, hh.map(|g| g.t > l - 0.6).unwrap_or(true))
    });
    for (k, v) in [("GetFOV", 90.0), ("GetMaxVisionRange", 1e4), ("GetSolidMask", 33570827.0)] { def(&em, k, move |_, _, o| n(o, v)); }
    for k in ["SetFOV", "SetMaxVisionRange", "SetSolidMask"] { def(&em, k, nada); }
    let pps = |x: &Valor| modelo_ent(x).map(|m| m.m.pose_params.clone()).unwrap_or_default();
    envolver("GetNumPoseParameters", Rc::new(move |_, a, o| n(o, pps(&ar(a, 0)).len() as f64)));
    envolver("GetPoseParameterName", Rc::new(move |_, a, o| ok1(o, cad(pps(&ar(a, 0)).get(num(&ar(a, 1), 0.0) as usize).map(|s| s.as_str()).unwrap_or("")))));
    envolver("LookupPoseParameter", Rc::new(move |_, a, o| { let k = js_str(&ar(a, 1)).to_lowercase(); n(o, pps(&ar(a, 0)).iter().position(|x| x.to_lowercase() == k).map(|x| x as f64).unwrap_or(-1.0)) }));
    envolver("GetPoseParameterRange", Rc::new(|_, a, o| { let r = modelo_ent(&ar(a, 0)).and_then(|m| m.m.pose_rangos.get(num(&ar(a, 1), 0.0) as usize).copied()).unwrap_or([0.0, 1.0]); o.push(Valor::Num(r[0] as f64)); o.push(Valor::Num(r[1] as f64)); Ok(()) }));
    let pp_nom = move |x: &Valor, k: &Valor| -> String { match k { Valor::Num(i) => pps(x).get(*i as usize).cloned().unwrap_or_default(), Valor::Nil => String::new(), _ => js_str(k) } };
    envolver("SetPoseParameter", Rc::new(move |_, a, _| { let x = ar(a, 0); let k = pp_nom(&x, &ar(a, 1)); let v = num(&ar(a, 2), 0.0); if !k.is_empty() { if let Some(id) = ent_id(&x) { an(id, |s| { s.pose.insert(k, if v.is_nan() { 0.0 } else { v as f32 }); }); } } Ok(()) }));
    envolver("GetPoseParameter", Rc::new(move |_, a, o| { let x = ar(a, 0); let k = pp_nom(&x, &ar(a, 1)); n(o, ent_id(&x).and_then(|id| an_ver(id, |s| s.pose.get(&k).copied())).flatten().unwrap_or(0.0) as f64) }));
    envolver("ClearPoseParameters", Rc::new(|_, a, _| { if let Some(id) = ent_id(&ar(a, 0)) { an(id, |s| s.pose.clear()); } Ok(()) }));
    let sec = |x: &Valor, s: &Valor| -> f64 { match s { Valor::Num(i) => secuencia(x, Pide::Idx(*i as i64)), _ => secuencia(x, Pide::Nombre(js_str(s))) } };
    envolver("SetSequence", Rc::new(move |_, a, _| { sec(&ar(a, 0), &ar(a, 1)); Ok(()) }));
    envolver("ResetSequence", Rc::new(move |_, a, o| { let x = ar(a, 0); if let Some(id) = ent_id(&x) { an(id, |s| s.rate = Some(1.0)); } n(o, sec(&x, &ar(a, 1))) }));
    envolver("SendViewModelMatchingSequence", Rc::new(move |_, a, _| { sec(&ar(a, 0), &ar(a, 1)); Ok(()) }));
    envolver("ResetSequenceInfo", Rc::new(|_, a, _| { if let Some(id) = ent_id(&ar(a, 0)) { an(id, |s| s.rate = Some(1.0)); } Ok(()) }));
    envolver("LookupSequence", Rc::new(|_, a, o| {
        let k = js_str(&ar(a, 1)).to_lowercase(); let r = modelo_ent(&ar(a, 0)).and_then(|md| { let i = md.m.secuencias.iter().position(|s| s.n.to_lowercase() == k)?; let an_ = md.m.anims.get(md.m.secuencias[i].anim.max(0) as usize); Some((i as f64, an_.map(|a| (a.nf - 1).max(0) as f64 / if a.fps > 0.0 { a.fps as f64 } else { 30.0 }).unwrap_or(0.0))) });
        let (i, d) = r.unwrap_or((-1.0, 0.0)); o.push(Valor::Num(i)); o.push(Valor::Num(d)); Ok(())
    }));
    envolver("SequenceDuration", Rc::new(|_, a, o| { let x = ar(a, 0); let k = sec_de(&x, &ar(a, 1)); let id = ent_id(&x).unwrap_or(-1); let pv = pose_vals(id); n(o, modelo_ent(&x).filter(|m| k >= 0 && (k as usize) < m.m.secuencias.len()).map(|m| gmf::sec_dur(&m.m, k as usize, &|q| pv.get(q).copied()) as f64).unwrap_or(0.0)) }));
    envolver("GetVelocity", Rc::new(|_, a, o| { let x = ar(a, 0); let v = loco_de(&x).and_then(|l| lo(&l, |l| l.v)).unwrap_or_default(); ok1(o, vvr(v)) }));
    envolver("GetSequenceGroundSpeed", Rc::new(|_, a, o| { let x = ar(a, 0); let k = sec_de(&x, &ar(a, 1)); let pv = pose_vals(ent_id(&x).unwrap_or(-1)); n(o, modelo_ent(&x).filter(|m| k >= 0 && (k as usize) < m.m.secuencias.len()).map(|m| gmf::sec_vel_suelo(&m.m, k as usize, &|q| pv.get(q).copied()) as f64 * escala(&x)).unwrap_or(0.0)) }));
    envolver("GetSequenceMoveDist", Rc::new(|_, a, o| { let x = ar(a, 0); let k = sec_de(&x, &ar(a, 1)); let pv = pose_vals(ent_id(&x).unwrap_or(-1)); n(o, modelo_ent(&x).filter(|m| k >= 0 && (k as usize) < m.m.secuencias.len()).map(|m| { let (ok, p, _) = gmf::sec_mov(&m.m, k as usize, &|q| pv.get(q).copied(), 0.0, 1.0); if ok { ((p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) as f64).sqrt() } else { 0.0 } }).unwrap_or(0.0)) }));
    envolver("GetSequenceMovement", Rc::new(|_, a, o| { let x = ar(a, 0); let k = sec_de(&x, &ar(a, 1)); let pv = pose_vals(ent_id(&x).unwrap_or(-1)); let (c0, c1) = (num(&ar(a, 2), 0.0), if ar(a, 3).es_nil() { 1.0 } else { num(&ar(a, 3), 0.0) });
        let r = modelo_ent(&x).filter(|m| k >= 0 && (k as usize) < m.m.secuencias.len()).map(|m| gmf::sec_mov(&m.m, k as usize, &|q| pv.get(q).copied(), c0 as f32, c1 as f32));
        let (ok, p, y) = r.unwrap_or((false, [0.0; 3], 0.0)); o.push(Valor::Bool(ok)); o.push(nv(p[0] as f64, p[1] as f64, p[2] as f64)); o.push(na(0.0, y as f64, 0.0)); Ok(()) }));
    envolver("GetSequence", Rc::new(move |_, a, o| n(o, an_ver(id0(a), |s| s.sec.map(|x| x.i)).flatten().unwrap_or(0) as f64)));
    envolver("SetPlaybackRate", Rc::new(move |_, a, _| { let r = num(&ar(a, 1), 0.0); an(id0(a), |s| s.rate = Some(if r.is_nan() { 0.0 } else { r })); Ok(()) }));
    envolver("GetPlaybackRate", Rc::new(move |_, a, o| n(o, an_ver(id0(a), |s| s.rate).flatten().unwrap_or(1.0))));
    envolver("SetCycle", Rc::new(move |_, a, _| { let c = num(&ar(a, 1), 0.0); an(id0(a), |s| if let Some(x) = &mut s.sec { x.t = if c.is_nan() { 0.0 } else { c } * x.dur; }); Ok(()) }));
    envolver("GetCycle", Rc::new(move |_, a, o| n(o, an_ver(id0(a), |s| s.sec.map(|x| if x.dur > 0.0 { if x.lp { (x.t / x.dur) % 1.0 } else { (x.t / x.dur).min(1.0) } } else { 0.0 })).flatten().unwrap_or(0.0))));
    envolver("FrameAdvance", Rc::new(|_, _, _| Ok(())));
    envolver("SelectWeightedSequence", Rc::new(|e, a, o| { actos(e); let x = ar(a, 0); let act = num(&ar(a, 1), 0.0) as i32; let Some(md) = modelo_ent(&x) else { return n(o, -1.0) }; let l = secs_de_act(&md.m, act); match l.first() { Some(&i) => { alias(ent_id(&x).unwrap_or(-1), &md.m, i, act); n(o, i as f64) } None => n(o, -1.0) } }));
    envolver("SelectWeightedSequenceSeeded", Rc::new(|e, a, o| { actos(e); let x = ar(a, 0); let act = num(&ar(a, 1), 0.0) as i32; let Some(md) = modelo_ent(&x) else { return n(o, -1.0) }; let l = secs_de_act(&md.m, act); for &i in &l { alias(ent_id(&x).unwrap_or(-1), &md.m, i, act); } if l.is_empty() { return n(o, -1.0); } n(o, l[(num(&ar(a, 2), 0.0).floor().abs() as usize) % l.len()] as f64) }));
    envolver("GetSequenceActivity", Rc::new(|e, a, o| { actos(e); let x = ar(a, 0); let i = num(&ar(a, 1), -1.0) as i64; if let Some(Some(v)) = ent_id(&x).and_then(|id| an_ver(id, |s| s.alias.get(&(i as usize)).copied())) { return n(o, v as f64); } n(o, modelo_ent(&x).and_then(|m| m.m.secuencias.get(i.max(0) as usize).filter(|_| i >= 0).and_then(|s| act_de(&s.act))).unwrap_or(-1) as f64) }));
    envolver("GetSequenceList", Rc::new(|_, a, o| { let t = Tabla::nueva_ref(); if let Some(m) = modelo_ent(&ar(a, 0)) { for (i, s) in m.m.secuencias.iter().enumerate() { let _ = t.borrow_mut().set(Valor::Num(i as f64), cad(&s.n)); } } ok1(o, Valor::Tabla(t)) }));
    envolver("GetSequenceCount", Rc::new(|_, a, o| n(o, modelo_ent(&ar(a, 0)).map(|m| m.m.secuencias.len()).unwrap_or(0) as f64)));
    envolver("GetSequenceInfo", Rc::new(|e, a, o| { actos(e); let Some(m) = modelo_ent(&ar(a, 0)) else { return Ok(()) }; let Some(s) = m.m.secuencias.get(num(&ar(a, 1), -1.0).max(0.0) as usize) else { return Ok(()) }; let an_ = m.m.anims.get(s.anim.max(0) as usize);
        let anims: Vec<Valor> = s.grid.clone().unwrap_or(vec![s.anim]).into_iter().filter(|&x| x >= 0).map(|x| Valor::Num(x as f64)).collect();
        ok1(o, tabla_kv(vec![("label", cad(&s.n)), ("activityname", cad(&s.act)), ("activity", Valor::Num(act_de(&s.act).unwrap_or(-1) as f64)), ("numframes", Valor::Num(an_.map(|a| a.nf).unwrap_or(1) as f64)), ("fps", Valor::Num(an_.map(|a| a.fps).unwrap_or(30.0) as f64)), ("flags", Valor::Num(s.flags as f64)), ("anims", tab_de(anims))])) }));
    envolver("GetAnimInfo", Rc::new(|_, a, o| { let Some(m) = modelo_ent(&ar(a, 0)) else { return Ok(()) }; let Some(an_) = m.m.anims.get(num(&ar(a, 1), -1.0).max(0.0) as usize) else { return Ok(()) }; ok1(o, tabla_kv(vec![("label", cad(&an_.n)), ("fps", Valor::Num(an_.fps as f64)), ("numframes", Valor::Num(an_.nf as f64))])) }));
    envolver("GetAnimCount", Rc::new(|_, a, o| n(o, modelo_ent(&ar(a, 0)).map(|m| m.m.anims.len()).unwrap_or(0) as f64)));
    envolver("GetSequenceName", Rc::new(|_, a, o| { let x = ar(a, 0); let i = if ar(a, 1).es_nil() { sec_de(&x, &Valor::Nil).max(0) } else { num(&ar(a, 1), 0.0) as i64 }; ok1(o, cad(&modelo_ent(&x).and_then(|m| m.m.secuencias.get(i.max(0) as usize).map(|s| s.n.clone())).unwrap_or_else(|| "Unknown".into()))) }));
    envolver("GetSequenceActivityName", Rc::new(|_, a, o| { let x = ar(a, 0); let i = if ar(a, 1).es_nil() { sec_de(&x, &Valor::Nil).max(0) } else { num(&ar(a, 1), 0.0) as i64 }; ok1(o, cad(&modelo_ent(&x).and_then(|m| m.m.secuencias.get(i.max(0) as usize).map(|s| s.act.clone())).unwrap_or_default())) }));
    // (huesos y enganches del modelo, en el mundo)
    let mundo = |x: &Valor| -> Option<(Rc<Modelo>, Vec<[f32; 12]>)> { let md = modelo_ent(x)?; let s = ent_id(x).and_then(|id| an_ver(id, |a| a.sec)).flatten(); let w = mundo_de(&md, s.as_ref()); Some((md, w)) };
    let a_mundo = |x: &Valor, m: [f32; 12]| -> (V3, [f64; 3]) {
        let (p, q) = (ent_pos(x), ent_q(x)); let s = escala(x);
        let lp = vg([m[3] as f64, m[7] as f64, m[11] as f64], 0.0).scale(s); let wp = p.add(q.rot(lp));
        let fw = q.rot(dg([m[0] as f64, m[4] as f64, m[8] as f64])); let lf = q.rot(dg([m[1] as f64, m[5] as f64, m[9] as f64])); let up = q.rot(dg([m[2] as f64, m[6] as f64, m[10] as f64]));
        (wp, mat_ang(ds(fw), ds(lf), ds(up)))
    };
    envolver_h("LookupBone", Rc::new(|_, a, o| { let k = js_str(&ar(a, 1)).to_lowercase();
        let hj = huesos_jug(&ar(a, 0)); if !hj.is_empty() { return match hj.iter().position(|b| b.0.to_lowercase() == k) { Some(i) => n(o, i as f64), None => Ok(()) }; }
        match modelo_ent(&ar(a, 0)).and_then(|m| m.m.huesos.iter().position(|h| h.n.to_lowercase() == k)) { Some(i) => n(o, i as f64), None => Ok(()) } }));
    envolver_h("GetBoneCount", Rc::new(|_, a, o| { let hj = huesos_jug(&ar(a, 0)); if !hj.is_empty() { return n(o, hj.len() as f64); } n(o, modelo_ent(&ar(a, 0)).map(|m| m.m.huesos.len()).unwrap_or(0) as f64) }));
    envolver_h("GetBoneName", Rc::new(|_, a, o| { if let Some(b) = huesos_jug(&ar(a, 0)).get(num(&ar(a, 1), 0.0).max(0.0) as usize) { return ok1(o, cad(&b.0)); } ok1(o, cad(&modelo_ent(&ar(a, 0)).and_then(|m| m.m.huesos.get(num(&ar(a, 1), 0.0).max(0.0) as usize).map(|h| h.n.clone())).unwrap_or_else(|| "__INVALIDBONE__".into()))) }));
    envolver_h("GetBoneParent", Rc::new(|_, a, o| n(o, modelo_ent(&ar(a, 0)).and_then(|m| m.m.huesos.get(num(&ar(a, 1), 0.0).max(0.0) as usize).map(|h| h.pa)).unwrap_or(-1) as f64)));
    envolver_h("GetBonePosition", Rc::new(move |_, a, o| { let x = ar(a, 0); let i = num(&ar(a, 1), 0.0) as usize;
        if es_vm(&x) { if let Some(m) = vm_hueso(i) { o.push(nv(m[3], m[7], m[11])); o.push(naa(mat_ang([m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]))); return Ok(()); } }
        let hj = huesos_jug(&x); if !hj.is_empty() { let (p, an_) = hj.get(i).map(|b| (b.1, mat_ang(ds(b.2[0]), ds(b.2[1]), ds(b.2[2])))).unwrap_or((ent_pos(&x), quat_ang(ent_q(&x)))); o.push(vv(p)); o.push(naa(an_)); return Ok(()); }
        match mundo(&x).and_then(|(_, w)| w.get(i).copied()) { Some(m) => { let (p, an_) = a_mundo(&x, m); o.push(vv(p)); o.push(naa(an_)); Ok(()) } None => { o.push(vv(ent_pos(&x))); o.push(naa(quat_ang(ent_q(&x)))); Ok(()) } } }));
    // (la vista: el hueso en el mundo con la vista donde está —la cámara o GetViewModelPosition—; las demás, su hueso en el
    // mundo: ejes de Source adelante, izquierda, arriba por columnas)
    envolver_h("GetBoneMatrix", Rc::new(move |_, a, o| {
        let x = ar(a, 0); let i = num(&ar(a, 1), 0.0).max(0.0) as usize;
        if es_vm(&x) { if let Some(m) = vm_hueso(i) { o.push(crate::matriz::nueva(m)); } return Ok(()); }
        let hj = huesos_jug(&x); if !hj.is_empty() { if let Some(b) = hj.get(i) { let t = vs(b.1, g(|g| g.oy)); let (f, l, u) = (ds(b.2[0]), ds(b.2[1]), ds(b.2[2]));
            o.push(crate::matriz::nueva([f[0], l[0], u[0], t[0], f[1], l[1], u[1], t[1], f[2], l[2], u[2], t[2], 0.0, 0.0, 0.0, 1.0])); } return Ok(()); }
        let Some(m) = mundo(&x).and_then(|(_, w)| w.get(i).copied()) else { return Ok(()) };
        let (p, q) = (ent_pos(&x), ent_q(&x)); let s = escala(&x);
        let wp = p.add(q.rot(vg([m[3] as f64, m[7] as f64, m[11] as f64], 0.0).scale(s))); let t = vs(wp, g(|g| g.oy));
        let ax = |c: usize| ds(q.rot(dg([m[c] as f64, m[4 + c] as f64, m[8 + c] as f64])));
        let (f, l, u) = (ax(0), ax(1), ax(2));
        o.push(crate::matriz::nueva([f[0], l[0], u[0], t[0], f[1], l[1], u[1], t[1], f[2], l[2], u[2], t[2], 0.0, 0.0, 0.0, 1.0])); Ok(())
    }));
    envolver_h("LookupAttachment", Rc::new(|_, a, o| { let k = js_str(&ar(a, 1)).to_lowercase(); if es_jug(&ar(a, 0)) { if let Some(i) = ENG_JUG.iter().position(|x| x.0 == k) { return n(o, i as f64 + 1.0); } } n(o, modelo_ent(&ar(a, 0)).and_then(|m| m.m.adjuntos.iter().position(|x| x.n.to_lowercase() == k)).map(|i| i as f64 + 1.0).unwrap_or(0.0)) }));
    envolver_h("GetAttachment", Rc::new(move |_, a, o| {
        let x = ar(a, 0); let i = num(&ar(a, 1), 0.0) as i64 - 1;
        if es_jug(&x) { if let Some(r) = eng_jug(i) { return ok1(o, r); } }
        let Some((md, w)) = mundo(&x) else { return Ok(()) };
        let Some(ad) = md.m.adjuntos.get(i.max(0) as usize).filter(|_| i >= 0) else { return Ok(()) };
        // (la vista: con el hueso en el mundo donde está la vista —la boca del arma para las trazadoras y los chorros—; antes
        // salía el punto en el espacio del modelo, cerca del origen del mapa)
        if es_vm(&x) { if let Some(b) = vm_hueso(ad.hueso.max(0) as usize) {
            let a = ad.m.map(|v| v as f64); let a4 = [a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], 0.0, 0.0, 0.0, 1.0];
            let m = crate::matriz::mul(&b, &a4);
            return ok1(o, tabla_kv(vec![("Pos", nv(m[3], m[7], m[11])), ("Ang", naa(mat_ang([m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]))), ("Bone", Valor::Num(ad.hueso as f64))]));
        } }
        let m = if ad.hueso >= 0 && (ad.hueso as usize) < w.len() { gmf::mul34(&w[ad.hueso as usize], &ad.m) } else { ad.m };
        let (p, an_) = a_mundo(&x, m); ok1(o, tabla_kv(vec![("Pos", vv(p)), ("Ang", naa(an_)), ("Bone", Valor::Num(ad.hueso as f64))]))
    }));
    envolver_h("GetAttachments", Rc::new(|_, a, o| { let l: Vec<Valor> = modelo_ent(&ar(a, 0)).map(|m| m.m.adjuntos.iter().enumerate().map(|(i, x)| tabla_kv(vec![("id", Valor::Num(i as f64 + 1.0)), ("name", cad(&x.n))])).collect()).unwrap_or_default(); ok1(o, tab_de(l)) }));
    def(&em, "BecomeRagdoll", |e, a, o| { let x = ar(a, 0); if es_nb(&x) { quitar(e, &x); } ok1(o, null()) });
}

// ---------------- los nextbots en cada cuadro ----------------
/// gmaSpawn, antes del Initialize: si es un nextbot, su locomoción
pub(crate) fn nb_antes(ent: &Valor) -> bool {
    let Some((clase, id)) = ce(ent, |x| (x.clase.clone(), x.id)) else { return false };
    let es = clase_tabla(&clase, Lado::S).map(|t| js_str(&buscar_en_clase(&t, "Type")) == "nextbot").unwrap_or(false);
    if !es { return false; }
    let l = loco_nuevo(id);
    an(id, |a| { a.nb = true; a.loco = Some(l.clone()); });
    ce(ent, |x| x.mov = Some(0.0));
    if let Some(t) = tabla_de(ent) { if t.borrow().get_str("loco").es_nil() { t.borrow_mut().set_str("loco", l); } }
    true
}
/// después del Initialize: congelado y BehaveStart
pub(crate) fn nb_despues(e: &mut Estado, ent: &Valor) {
    if !es_nb(ent) { return; }
    if let Some(Some(o)) = ce(ent, |x| x.o) { cuerpo(o, |b| { b.congelado = true; b.cambios |= CUERPO_CONGELADO; }); }
    metodo(e, ent, "BehaveStart", Lado::S, &[]);
}
/// gmnbPaso
pub(crate) fn nb_paso(e: &mut Estado, dt: f64) {
    let ids: Vec<i64> = e3(|s| s.anim.iter().filter(|(_, a)| a.nb).map(|(k, _)| *k).collect());
    if ids.is_empty() { return; }
    actos(e);
    for id in ids {
        let ent = ent_por_id(id);
        if !es_ent(&ent) || !ce(&ent, |x| x.vivo).unwrap_or(false) { e3(|s| { s.anim.remove(&id); }); continue; }
        // (lo pedido antes de que estuviera el modelo; sin nada pedido, la secuencia 0)
        if let Some(q) = an_ver(id, |a| a.pide.clone()).flatten() { if modelo_ent(&ent).is_some() { secuencia(&ent, q); } }
        if an_ver(id, |a| a.sec.is_none() && a.pide.is_none()).unwrap_or(false) && modelo_ent(&ent).map(|m| !m.m.secuencias.is_empty()).unwrap_or(false) { secuencia(&ent, Pide::Idx(0)); }
        metodo(e, &ent, "BehaveUpdate", Lado::S, &[Valor::Num(dt)]);
        if !ce(&ent, |x| x.vivo).unwrap_or(false) { continue; }
        mover(e, &ent, dt);
        if !ce(&ent, |x| x.vivo).unwrap_or(false) { continue; }
        metodo(e, &ent, "BodyUpdate", Lado::S, &[]);
        // (avanza la secuencia y sus eventos)
        let r = an(id, |a| { let rate = a.rate.unwrap_or(1.0); a.sec.as_mut().map(|s| { let c0 = if s.dur > 0.0 { s.t / s.dur } else { 1.0 }; s.t += dt * rate; (s.i, c0, if s.dur > 0.0 { s.t / s.dur } else { 1.0 }, s.lp) }) });
        if let (Some((i, c0, c1, lp)), Some(md)) = (r, modelo_ent(&ent)) {
            if let Some(q) = md.m.secuencias.get(i) { if c1 > c0 { for x in q.ev.clone() {
                let c = x.c as f64; let cruza = if lp { if c1.floor() > c0.floor() { c > c0 % 1.0 || c <= c1 % 1.0 } else { c > c0 % 1.0 && c <= c1 % 1.0 } } else { c > c0 && c <= c1 };
                if cruza { let op = if x.op.is_empty() { x.n.clone() } else { x.op.clone() }; metodo(e, &ent, "HandleAnimEvent", Lado::S, &[Valor::Num(x.ev as f64), Valor::Num(ahora()), Valor::Num(c), Valor::Num(x.tipo as f64), cad(&op)]); if !ce(&ent, |y| y.vivo).unwrap_or(false) { break; } }
            } } }
        }
    }
}
/// gmnbMover: la locomoción de suelo
fn mover(e: &mut Estado, ent: &Valor, dt: f64) {
    let Some(lv) = loco_de(ent) else { return };
    let pos = ent_pos(ent); let t = ahora(); let ign = ignorar(ent, None);
    let Some((mut v, suelo, paso, quiere, meta)) = lo(&lv, |l| {
        let quiere = l.t_ap.map(|x| t - x < 0.25).unwrap_or(false);
        if let Some(m) = l.meta { let mut d = m.sub(pos); d.y = 0.0; let ll = d.len(); if ll > 0.02 { l.dir_mov = Some(d.scale(1.0 / ll)); l.dist_meta = ll; } else { l.dist_meta = 0.0; } }
        (l.v, l.suelo, l.paso, quiere, l.meta)
    }) else { return };
    let mut vh = v3(v.x, 0.0, v.z);
    if suelo && !quiere { vh = V3::default(); lo(&lv, |l| l.dir_mov = None); }
    else if suelo { if let Some((m, vel0, acel, decel, dm)) = lo(&lv, |l| l.dir_mov.map(|m| (m, l.vel0, l.acel, l.decel, l.dist_meta))).flatten() {
        let der = v3(m.z, 0.0, -m.x); let (fw, sd) = (vh.dot(m), vh.dot(der));
        let mt = if meta.is_some() { (vel0 * GS).min(dm / dt.max(1e-3)) } else { fw };
        let fw2 = if fw < mt { mt.min(fw + acel * GS * dt) } else { mt.max(fw - decel * GS * dt) }; let sd2 = sd * (-3.0 * dt).exp();
        vh = v3(m.x * fw2 + der.x * sd2, 0.0, m.z * fw2 + der.z * sd2);
    } }
    v.x = vh.x; v.z = vh.z;
    let sube = paso * GS; let r = medidas(ent).r.max(0.25);
    let mut hv = (v.x * v.x + v.z * v.z).sqrt(); let mut toca: Vec<Valor> = vec![];
    for k in 0..3 {
        if hv <= 0.05 { break; }
        let dir = v3(v.x / hv, 0.0, v.z / hv);
        let Some(gp) = h(|h| h.raycast(pos.add(v3(0.0, sube + 0.1, 0.0)), dir, hv * dt + r, &ign.objs)) else { break };
        let otra = match (gp.obj, gp.persona) { (Some(o), _) => Some(ent_de_obj(o)), (None, Some(_)) => Some(g(|g| g.jug.clone())), _ => None };
        if let Some(x) = &otra { if es_ent(x) && !mismo(x, ent) { toca.push(x.clone()); } }
        let es_persona = gp.persona.is_some() || otra.as_ref().map(es_nb).unwrap_or(false);
        let (nx, nz) = (gp.n.x, gp.n.z); let nl = (nx * nx + nz * nz).sqrt();
        if es_persona { let p_ = hv * dt; let kk = if p_ > 1e-6 { ((gp.t - r) / p_).clamp(0.0, 1.0) } else { 0.0 }; v.x *= kk; v.z *= kk; break; }
        if nl < 0.3 { v.x = 0.0; v.z = 0.0; hv = 0.0; break; }
        let vn = (v.x * nx + v.z * nz) / nl; if vn >= 0.0 { break; }
        v.x -= nx / nl * vn; v.z -= nz / nl * vn; hv = (v.x * v.x + v.z * v.z).sqrt();
        if k == 2 { v.x = 0.0; v.z = 0.0; hv = 0.0; }
    }
    for x in toca { let id = ent_id(&x).unwrap_or(-1); let nuevo = lo(&lv, |l| { let t0 = l.toques.get(&id).copied().unwrap_or(-1.0); if t - t0 < 0.25 { false } else { l.toques.insert(id, t); if l.toques.len() > 32 { l.toques.clear(); } true } }).unwrap_or(false); if nuevo { metodo(e, ent, "OnContact", Lado::S, &[x]); } }
    let mut nuevo = pos.add(v.scale(dt));
    let grav = lo(&lv, |l| l.grav).unwrap_or(1000.0);
    if !suelo { v.y -= grav * GS * dt; }
    let alcance = sube + (if suelo && v.y <= 0.01 { sube } else { 0.05 }).max(-v.y * dt) + 0.02;
    let hh = h(|h| h.raycast(nuevo.add(v3(0.0, sube, 0.0)), v3(0.0, -1.0, 0.0), alcance, &ign.objs));
    let suelo2 = match hh { Some(x) if v.y <= 0.01 => { nuevo.y = nuevo.y + sube - x.t; v.y = 0.0; true } _ => false };
    let aviso = lo(&lv, |l| { l.v = v; l.suelo = suelo2; let a = if l.suelo_aviso != Some(suelo2) { let r = l.vio_suelo; l.suelo_aviso = Some(suelo2); r } else { false }; if suelo2 { l.vio_suelo = true; } a }).unwrap_or(false);
    if aviso { let m = g(|g| g.mundo.clone()); metodo(e, ent, if suelo2 { "OnLandOnGround" } else { "OnLeaveGround" }, Lado::S, &[m]); }
    if !ce(ent, |x| x.vivo).unwrap_or(false) { return; }
    let anduvo = ((nuevo.x - pos.x).powi(2) + (nuevo.z - pos.z).powi(2)).sqrt();
    let ev = lo(&lv, |l| {
        if l.meta.is_some() && anduvo < 0.3 * dt { l.t_trabado += dt; if l.t_trabado > 1.0 && !l.trabado { l.trabado = true; return Some("OnStuck"); } }
        else if anduvo >= 0.3 * dt { l.t_trabado = 0.0; if l.trabado { l.trabado = false; return Some("OnUnStuck"); } }
        None
    }).flatten();
    if let Some(k) = ev { metodo(e, ent, k, Lado::S, &[]); if !ce(ent, |x| x.vivo).unwrap_or(false) { return; } }
    let (mirar, giro) = lo(&lv, |l| (l.mirar, l.giro)).unwrap_or((None, 200.0));
    let obj = match mirar { Some(m) => Some(m.sub(pos)), None => if hv > 0.1 { Some(v3(v.x, 0.0, v.z)) } else { None } };
    let mut yaw = quat_ang(ent_q(ent))[1];
    if let Some(ob) = obj { if (ob.x * ob.x + ob.z * ob.z).sqrt() > 0.01 { let mt = ob.x.atan2(ob.z) / RAD; let d = ((mt - yaw) % 360.0 + 540.0) % 360.0 - 180.0; let mx = (if giro > 0.0 { giro } else { 200.0 }) * dt; yaw += d.clamp(-mx, mx); } }
    let q = ang_quat([0.0, yaw, 0.0]);
    match ce(ent, |x| x.o).flatten() {
        Some(o) => { origen_pon(o, nuevo, Some(q)); cuerpo(o, |b| { b.q = q; b.vel = V3::default(); b.ang = V3::default(); b.congelado = true; b.cambios |= CUERPO_Q | CUERPO_VEL | CUERPO_ANG | CUERPO_CONGELADO; }); }
        None => { ce(ent, |x| { x.pos = nuevo; x.q = q; }); }
    }
    lo(&lv, |l| { l.meta = None; l.mirar = None; });
}

// ---------------- la vista del arma del addon ----------------
/// el ViewModel del arma que tiene el jugador (si su modelo está en un addon)
fn vista_modelo() -> Option<String> {
    let w = g(|g| g.swep.clone())?; let clase = ce(&w, |x| x.clase.clone())?;
    let t = clase_tabla(&clase, Lado::C).or_else(|| clase_tabla(&clase, Lado::S))?;
    let r = ruta_mdl(&js_str(&buscar_en_clase(&t, "ViewModel"))); if r.is_empty() || archivo(&r).is_none() { return None; } Some(r)
}
fn vista_id() -> Option<i64> { g(|g| g.swep.clone()).and_then(|w| ent_id(&w)) }
/// SendWeaponAnim: la secuencia del ViewModel con esa actividad (devuelve si la tenía)
pub(crate) fn vista_act(e: &mut Estado, act: i32) -> bool {
    actos(e);
    let (Some(r), Some(id)) = (vista_modelo(), vista_id()) else { return false }; let Some(md) = modelo(&r) else { return false };
    let nom = act_nombre(act); let m = &md.m;
    let i = m.secuencias.iter().position(|s| !s.act.is_empty() && s.act.eq_ignore_ascii_case(&nom))
        .or_else(|| { let re: &[&str] = match nom.as_str() { "ACT_VM_IDLE" => &["idle"], "ACT_VM_DRAW" | "ACT_VM_DEPLOY" => &["draw", "deploy"], "ACT_VM_RELOAD" => &["reload"], "ACT_VM_PRIMARYATTACK" | "ACT_VM_SECONDARYATTACK" | "ACT_VM_HITCENTER" | "ACT_VM_MISSCENTER" => &["fire", "shoot", "attack", "hit"], _ => &[] }; m.secuencias.iter().position(|s| { let n2 = s.n.to_lowercase(); re.iter().any(|k| n2.contains(k)) }) });
    let Some(i) = i else { return false };
    let s = &m.secuencias[i]; let ai = s.anim.max(0) as usize; let Some(a) = m.anims.get(ai) else { return false };
    let dur = (a.nf - 1).max(0) as f64 / if a.fps > 0.0 { a.fps as f64 } else { 30.0 };
    an(id, |x| { x.sec = Some(SecEnt { i, anim: ai, t: 0.0, lp: s.lp, dur }); x.rate = Some(1.0); }); true
}
/// lo que hace falta para dibujar la vista del arma del addon
pub struct VistaArma { pub modelo: String, pub fov: f64, pub flip: bool, pub huesos: Vec<[f32; 12]>, pub piel: i32, pub lugar: Option<(V3, Quat)>, pub cam: Option<(V3, Quat)>, pub manos: Option<(String, Vec<[f32; 12]>, i32, String)>, pub boca: Option<[f32; 3]> }
/// SWEP:AdjustMouseSensitivity del arma en la mano (gmaSensLua): cuánto se multiplica la sensibilidad (las miras la bajan);
/// None si no la define o no da un número
pub(crate) fn sens_arma(e: &mut Estado) -> Option<f64> {
    let w = g(|g| g.swep.clone())?; let clase = ce(&w, |x| x.clase.clone())?; let t = clase_tabla(&clase, Lado::C).or_else(|| clase_tabla(&clase, Lado::S))?;
    if !matches!(buscar_en_clase(&t, "AdjustMouseSensitivity"), Valor::Func(_)) { return None; }
    match metodo(e, &w, "AdjustMouseSensitivity", Lado::C, &[]).first() { Some(Valor::Num(n)) if *n > 0.0 && n.is_finite() => Some(n.min(4.0)), _ => None }
}
fn vista_cuadro(e: &mut Estado, dt: f64) -> Option<VistaArma> {
    let r = vista_modelo()?; let id = vista_id()?; let md = modelo(&r)?;
    let w = g(|g| g.swep.clone())?; let clase = ce(&w, |x| x.clase.clone())?; let t = clase_tabla(&clase, Lado::C).or_else(|| clase_tabla(&clase, Lado::S))?;
    let fov = { let f = num(&buscar_en_clase(&t, "ViewModelFOV"), 62.0); if f > 0.0 { f } else { 62.0 } }; let flip = t_(&buscar_en_clase(&t, "ViewModelFlip"));
    // (recién sacada: la de sacar; terminada una que no es bucle, la de quieto)
    if an_ver(id, |a| a.sec.is_none()).unwrap_or(true) { let dr = act_de("ACT_VM_DRAW").unwrap_or(-1); if !vista_act(e, dr) { let idl = act_de("ACT_VM_IDLE").unwrap_or(-1); if !vista_act(e, idl) && !md.m.secuencias.is_empty() { let s = &md.m.secuencias[0]; an(id, |x| x.sec = Some(SecEnt { i: 0, anim: s.anim.max(0) as usize, t: 0.0, lp: true, dur: 1.0 })); } } }
    let fin = an(id, |a| { let rate = a.rate.unwrap_or(1.0); a.sec.as_mut().map(|s| { s.t += dt * rate; !s.lp && s.t > s.dur + 0.05 }).unwrap_or(false) });
    if fin { let idl = act_de("ACT_VM_IDLE").unwrap_or(-1); if !vista_act(e, idl) { an(id, |a| if let Some(s) = &mut a.sec { s.t = s.dur; }); } }
    let s = an_ver(id, |a| a.sec).flatten()?;
    let an_ = md.m.anims.get(s.anim)?; let fps = if an_.fps > 0.0 { an_.fps as f64 } else { 30.0 }; let nfm = (an_.nf - 1).max(1) as f64;
    let fr = if s.lp { (s.t * fps) % nfm } else { (s.t * fps).min(nfm) };
    let piel = ce(&w, |x| num(&x.skin, 0.0) as i32).unwrap_or(0);
    // (SWEP:GetViewModelPosition: dónde la pone el arma —miras, correr, el balde de pochoclos—)
    let lugar = if let Valor::Func(_) = buscar_en_clase(&t, "GetViewModelPosition") {
        let c = h(|h| h.cam().clone()); let ang = dir_ang(ds(c.fwd));
        let r = metodo(e, &w, "GetViewModelPosition", Lado::C, &[vv(c.pos), naa(ang)]);
        match (r.first().and_then(vec_de), r.get(1).and_then(ang_de)) { (Some(p), Some(a)) => Some((a_juego(p), ang_quat(a))), (Some(p), None) => Some((a_juego(p), ang_quat(ang))), _ => None }
    } else { None };
    // (los huesos manipulados: el SWEP Construction Kit agranda, achica y mueve huesos del ViewModel)
    // (el ViewModel dice su modelo —vm:GetModel()—, como la web)
    if let Some(v) = g(|g| g.vm_ent.clone()) { ce(&v, |x| if x.modelo != r { x.modelo = r.clone(); }); }
    let manip = g(|g| g.vm_ent.clone()).and_then(|v| ce(&v, |x| x.manip.clone())).unwrap_or_default();
    let wv = if manip.is_empty() { pose_w(&md, s.anim, fr) } else { pose_w_manip(&md, s.anim, fr, &manip) };
    { let c = h(|h| h.cam().clone()); let (p0, q0) = lugar.unwrap_or((c.pos, c.q)); VM.with(|v| *v.borrow_mut() = Some((p0, q0, wv.clone()))); }
    let manos = if t_(&buscar_en_clase(&t, "UseHands")) { manos_de(&md, &wv) } else { None };
    let huesos = wv.iter().zip(md.m.huesos.iter()).map(|(w, h)| gmf::mul34(w, &h.p2b)).collect();
    // (la boca del arma —el enganche «muzzle», «1» o el primero— en el espacio del modelo: para centrar la mira al apuntar)
    let boca = md.m.adjuntos.iter().position(|a| a.n.eq_ignore_ascii_case("muzzle") || a.n == "1").or(if md.m.adjuntos.is_empty() { None } else { Some(0) })
        .and_then(|k| { let a = &md.m.adjuntos[k]; let w = wv.get(a.hueso.max(0) as usize)?; let m = gmf::mul34(w, &a.m); Some([m[3], m[7], m[11]]) });
    let cam = lugar.map(|_| { let c = h(|h| h.cam().clone()); (c.pos, ang_quat(dir_ang(ds(c.fwd)))) });
    Some(VistaArma { modelo: r, fov, flip, huesos, piel, lugar, cam, manos, boca })
}
fn t_(v: &Valor) -> bool { v.es_verdad() }
pub(crate) fn mat_nombre(v: &Valor) -> String { match v { Valor::Udata(u) => u.con(|m: &crate::resto::Mat| m.n.clone()).unwrap_or_default(), Valor::Cad(_) => js_str(v), _ => String::new() } }

// ---------------- el dibujo de cada cuadro (gmrAntes) ----------------
/// un modelo de un addon que se dibuja: el de un objeto (`obj`) o suelto (`pos`, `q`, en el juego); `huesos`: la pose
/// (matrices de piel en el espacio de Source; None, la de reposo)
#[derive(Clone, Debug)]
pub struct DibModelo { pub obj: Option<ObjId>, pub pos: V3, pub q: Quat, pub escala: f64, pub modelo: String, pub piel: i32, pub color: [f32; 4], pub huesos: Option<Vec<[f32; 12]>>,
    /** EnableMatrix("RenderMultiply"): la matriz en el espacio del modelo (filas, Source) */ pub matriz: Option<[f32; 16]>,
    /** dibujado en la pasada de la vista (ViewModelDrawn: las piezas del SWEP Construction Kit): va con la vista del arma */ pub vista: bool }
/// un cuadrado con un material (render.DrawSprite —de frente a la cámara— o DrawQuadEasy, con su normal)
#[derive(Clone, Debug)]
pub struct Sprite3 { pub mat: String, /** las esquinas (en el juego): la de la UV (0,0), (1,0), (1,1) y (0,1) */ pub esq: [V3; 4], pub color: [f32; 4] , /** de la pasada de la vista */ pub vista: bool }
#[derive(Default, Clone, Debug)]
pub struct Dib { pub modelos: Vec<DibModelo>, pub sprites: Vec<Sprite3>, pub ocultos: Vec<ObjId>, pub vista: Option<std::rc::Rc<VistaArma2>>,
    /** lo que va en triángulos (render3d.rs y las partículas): tandas por material */ pub tris: Vec<TramoLua>,
    /** el 2D sobre un plano (cam.Start3D2D) */ pub planos: Vec<Plano2D>,
    /** halo.Add (en PreDrawHalos): los objetos resaltados y su color (0..1) */ pub halos: Vec<(ObjId, [f32; 4])> }
/// una tanda de triángulos con un material: por vértice x, y, z (en el juego), r, g, b, a, u, v (de Source). El material
/// «__color» es blanco liso, «__disco» un círculo; con «#suma» al final, sumado
#[derive(Clone, Debug)]
pub struct TramoLua { pub mat: String, pub sin_z: bool, pub v: Vec<[f32; 9]> }
/// las órdenes 2D de un cam.Start3D2D: su origen y sus ejes x e y (en el juego, por unidad 2D: x a lo ancho, y hacia abajo)
#[derive(Clone, Debug)]
pub struct Plano2D { pub o: V3, pub ex: V3, pub ey: V3, pub cmds: Vec<Cmd2D>, pub sin_z: bool }
/// (la vista, para el que dibuja)
#[derive(Clone, Debug)]
pub struct VistaArma2 { pub modelo: String, pub fov: f64, pub flip: bool, pub huesos: Vec<[f32; 12]>, pub piel: i32, /** de GetViewModelPosition (en el juego) */ pub lugar: Option<(V3, Quat)>, /** la cámara con que se calculó `lugar` (para ponerlo en la de este cuadro) */ pub cam: Option<(V3, Quat)>, /** las manos (UseHands): su modelo, su pose, su piel y sus cuerpos (AddValidHands: «0100000») */ pub manos: Option<(String, Vec<[f32; 12]>, i32, String)>, /** la boca del arma en el espacio del modelo (unidades de Source) */ pub boca: Option<[f32; 3]> }
pub(crate) struct Pasada { pub act: Option<i64>, pub dm: bool, pub mat: String, pub modc: [f32; 3], pub blend: f32, pub dib: Dib, pub vista: bool,
    /// cam.IgnoreZ, la matriz de modelo (cam.PushModelMatrix, en Source) y su pila
    pub ignz: bool, pub mm: Option<[f64; 16]>, pub pila: Vec<Option<[f64; 16]>> }
thread_local! { static PS: RefCell<Option<Pasada>> = const { RefCell::new(None) }; }
thread_local! {
    /// la vista del arma en este cuadro: dónde está (en el juego) y sus huesos en el espacio del modelo
    static VM: RefCell<Option<(V3, Quat, Vec<[f32; 12]>)>> = const { RefCell::new(None) };
}
/// un hueso de la vista en el mundo (filas, en los ejes y las unidades de Source): la vista × el hueso
fn vm_hueso(i: usize) -> Option<[f64; 16]> {
    VM.with(|v| {
        let v = v.borrow(); let (p, q, w) = v.as_ref()?; let b = w.get(i).or_else(|| w.first())?;
        let (f, l, u) = (ds(q.rot(v3(0.0, 0.0, 1.0))), ds(q.rot(v3(1.0, 0.0, 0.0))), ds(q.rot(v3(0.0, 1.0, 0.0)))); let t = vs(*p, g(|g| g.oy));
        let vm = [f[0], l[0], u[0], t[0], f[1], l[1], u[1], t[1], f[2], l[2], u[2], t[2], 0.0, 0.0, 0.0, 1.0];
        let bm = [b[0] as f64, b[1] as f64, b[2] as f64, b[3] as f64, b[4] as f64, b[5] as f64, b[6] as f64, b[7] as f64, b[8] as f64, b[9] as f64, b[10] as f64, b[11] as f64, 0.0, 0.0, 0.0, 1.0];
        Some(crate::matriz::mul(&vm, &bm))
    })
}
pub(crate) fn ps<X>(f: impl FnOnce(&mut Pasada) -> X) -> Option<X> { PS.with(|p| p.borrow_mut().as_mut().map(f)) }
fn tinte(e: &Valor) -> [f32; 4] { let c = ce(e, |x| x.color).unwrap_or([255.0; 4]); let (m, bl) = ps(|p| (p.modc, p.blend)).unwrap_or(([1.0; 3], 1.0)); [c[0] as f32 / 255.0 * m[0], c[1] as f32 / 255.0 * m[1], c[2] as f32 / 255.0 * m[2], c[3] as f32 / 255.0 * bl] }
/// el modelo animado de un nextbot (gmnbDibujar)
fn dib_nb(ent: &Valor) -> bool {
    let Some(id) = ent_id(ent) else { return false }; let Some(md) = modelo_ent(ent) else { return false };
    let Some(o) = ce(ent, |x| x.o).flatten() else { return false };
    let s = an_ver(id, |a| a.sec).flatten();
    let huesos = s.and_then(|s| { let pv = pose_vals(id); let ia = if md.m.secuencias.get(s.i).map(|q| q.grid.is_some()).unwrap_or(false) { gmf::anim_de(&md.m, s.i, &|k| pv.get(k).copied()).max(0) as usize } else { s.anim }; let an_ = md.m.anims.get(ia)?; let fps = if an_.fps > 0.0 { an_.fps as f64 } else { 30.0 }; let nn = (an_.nf - 1).max(1) as f64; let fr = if s.lp { (s.t * fps) % nn } else { (s.t * fps).min(nn) }; Some(huesos_de(&md, ia, fr)) });
    let d = DibModelo { obj: Some(o), pos: ent_pos(ent), q: ent_q(ent), escala: escala(ent), modelo: ruta_mdl(&ce(ent, |x| x.modelo.clone()).unwrap_or_default()), piel: ce(ent, |x| num(&x.skin, 0.0) as i32).unwrap_or(0), color: tinte(ent), huesos, matriz: ce(ent, |x| x.matriz).flatten().map(|m| m.map(|v| v as f32)), vista: false };
    ps(|p| { p.dib.modelos.push(d); p.dib.ocultos.push(o); }); true
}
/// un modelo sin cuerpo (ClientsideModel) o el de un objeto del addon con su tinte
/// gmrParticulas: cada partícula de Lua viva con su material, tamaño, alfa y color del momento: un cartel de frente a la
/// cámara (girado por su roll), un cuadro con su ángulo (emisores 3D) o, con largo, una tira a lo largo de su velocidad. Sin
/// material no se dibuja (antes salía cada una como un cuadrado gris liso)
fn dib_particulas() {
    let l = g(|g| g.part_cola.clone());
    if l.is_empty() { return; }
    let (der, arr, cv) = h(|h| { let c = h.cam(); (c.der, c.arr, c.vista.unwrap_or(c.pos)) });
    for x in l {
        let Valor::Udata(u) = &x else { continue };
        let Some(d) = u.con(|q: &crate::libs::Part| {
            let (nd, d3) = match &q.em { Valor::Udata(e) => e.con(|m: &crate::libs::Emisor| (m.nodraw, m.d3)).unwrap_or((false, false)), _ => (false, false) };
            if nd || q.mat.is_empty() || !q.vivo { return None; }
            let k = (q.t / q.vida).min(1.0);
            let s = (q.s0 + (q.s1 - q.s0) * k) * GS; let a = (q.a0 + (q.a1 - q.a0) * k) / 255.0;
            if s <= 0.0 || a <= 0.002 { return None; }
            let c = [(q.c[0] / 255.0).clamp(0.0, 1.0) as f32, (q.c[1] / 255.0).clamp(0.0, 1.0) as f32, (q.c[2] / 255.0).clamp(0.0, 1.0) as f32, a.clamp(0.0, 1.0) as f32];
            let largo = (q.l0 + (q.l1 - q.l0) * k) * GS;
            Some((q.mat.clone(), q.p, q.v, s, c, largo, if d3 { q.ang } else { None }, q.roll))
        }).flatten() else { continue };
        let (mat, p, v, s, c, largo, ang, roll) = d;
        if c[3] <= 0.0 { continue; }
        if largo > 0.0 && v.len() > 1e-4 {
            let b = p.sub(v.norm().scale(largo)); let dd = b.sub(p);
            let lado = dd.cross(p.add(b).scale(0.5).sub(cv)); let ll = lado.len(); if ll < 1e-9 { continue; }
            let lado = lado.scale(s / ll);
            crate::render3d::quad(Some(&mat), [p.add(lado), p.sub(lado), b.sub(lado), b.add(lado)], c, [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
            continue;
        }
        let (xv, yv) = match ang {
            Some(an) => { let m = ang_mat(an); (dg(m[1]).scale(s), dg(m[2]).scale(s)) }
            None => { let (co, si) = (roll.cos(), roll.sin()); (der.scale(co * s).add(arr.scale(si * s)), arr.scale(co * s).add(der.scale(-si * s))) }
        };
        let esq = [p.sub(xv).add(yv), p.add(xv).add(yv), p.add(xv).sub(yv), p.sub(xv).sub(yv)];
        crate::render3d::quad(Some(&mat), esq, c, [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]);
    }
}
fn dib_suelto(ent: &Valor) {
    let Some((m, o, cs)) = ce(ent, |x| (x.modelo.clone(), x.o, x.cs)) else { return };
    let r = ruta_mdl(&m); if r.is_empty() || modelo(&r).is_none() { return; }
    if o.is_some() && !cs { return; }
    let (pos, q) = match ce(ent, |x| (x.r_origen, x.r_ang)) { Some((Some(p), a)) => (a_juego(p), a.map(ang_quat).unwrap_or_else(|| ent_q(ent))), Some((None, Some(a))) => (ent_pos(ent), ang_quat(a)), _ => (ent_pos(ent), ent_q(ent)) };
    let d = DibModelo { obj: None, pos, q, escala: escala(ent), modelo: r, piel: ce(ent, |x| num(&x.skin, 0.0) as i32).unwrap_or(0), color: tinte(ent), huesos: None, matriz: ce(ent, |x| x.matriz).flatten().map(|m| m.map(|v| v as f32)), vista: ps(|p| p.vista).unwrap_or(false) };
    ps(|p| p.dib.modelos.push(d));
}
/// un cuadro de render.* (DrawSprite, DrawQuad, DrawQuadEasy, rayos): en la pasada de la vista del arma va como sprite (se
/// mueve con la vista); en el mundo, en las tandas de triángulos (con su color por vértice y el brillo de reemplazo si el
/// material no está)
fn spr(esq: [V3; 4], c: [f32; 4]) {
    if ps(|z| z.vista).unwrap_or(false) { ps(|z| { let m = z.mat.clone(); if z.dib.sprites.len() < 512 { z.dib.sprites.push(Sprite3 { mat: m, esq, color: c, vista: true }); } }); }
    else { crate::render3d::quad(None, esq, c, [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]]); }
}
fn instalar_render(e: &mut Estado) {
    let rd = lib(e, "render");
    def(&rd, "SetMaterial", |_, a, _| { let m = mat_nombre(&ar(a, 0)); ps(|p| p.mat = m); Ok(()) });
    def(&rd, "SetColorModulation", |_, a, _| { let c = [num(&ar(a, 0), 1.0) as f32, num(&ar(a, 1), 1.0) as f32, num(&ar(a, 2), 1.0) as f32]; ps(|p| p.modc = c); Ok(()) });
    def(&rd, "GetColorModulation", |_, _, o| { let c = ps(|p| p.modc).unwrap_or([1.0; 3]); for x in c { o.push(Valor::Num(x as f64)); } Ok(()) });
    def(&rd, "SetBlend", |_, a, _| { let x = num(&ar(a, 0), 1.0) as f32; ps(|p| p.blend = x); Ok(()) });
    def(&rd, "GetBlend", |_, _, o| n(o, ps(|p| p.blend).unwrap_or(1.0) as f64));
    let col = |v: &Valor| -> [f32; 4] { match v { Valor::Tabla(t) => { let t = t.borrow(); let c = |k: &str| (num(&t.get_str(k), 255.0) / 255.0) as f32; [c("r"), c("g"), c("b"), c("a")] } _ => [1.0; 4] } };
    def(&rd, "DrawSprite", move |_, a, _| { let Some(p) = vec_de(&ar(a, 0)) else { return Ok(()) }; let (w, hh) = (num(&ar(a, 1), 8.0) * GS / 2.0, num(&ar(a, 2), 8.0) * GS / 2.0); let c = col(&ar(a, 3));
        let cam = h(|h| h.cam().clone()); let (x, y, p) = (cam.der.scale(w), cam.arr.scale(hh), a_juego(p));
        spr([p.sub(x).add(y), p.add(x).add(y), p.add(x).sub(y), p.sub(x).sub(y)], c); Ok(()) });
    def(&rd, "DrawQuadEasy", move |_, a, _| { let (Some(p), Some(nn)) = (vec_de(&ar(a, 0)), vec_de(&ar(a, 1))) else { return Ok(()) }; let (w, hh) = (num(&ar(a, 2), 8.0) * GS / 2.0, num(&ar(a, 3), 8.0) * GS / 2.0); let c = col(&ar(a, 4));
        let mut an_ = dir_ang(nn); an_[2] = 180.0 - num(&ar(a, 5), 0.0); let m = ang_mat(an_); let rt = dg([-m[1][0], -m[1][1], -m[1][2]]).scale(w); let u = dg(m[2]).scale(hh); let p = a_juego(p);
        spr([p.add(rt).add(u), p.sub(rt).add(u), p.sub(rt).sub(u), p.add(rt).sub(u)], c); Ok(()) });
    // (render.DrawBeam: una tira de frente a la cámara de un punto a otro —la hoja del sable, los láseres—; el ancho va de
    // un borde de la textura al otro y el largo a lo largo; StartBeam/AddBeam/EndBeam: varios tramos seguidos)
    fn tira(a: V3, b: V3, w: f64, c: [f32; 4]) {
        let cam = h(|h| h.cam().clone()); let d = b.sub(a); let s = d.cross(a.add(b).scale(0.5).sub(cam.vista.unwrap_or(cam.pos))); let l = s.len(); if l < 1e-9 || w <= 0.0 { return; }
        let s = s.scale(w * GS / 2.0 / l);
        spr([a.add(s), a.sub(s), b.sub(s), b.add(s)], c);
    }
    def(&rd, "DrawBeam", move |_, a, _| { let (Some(p0), Some(p1)) = (vec_de(&ar(a, 0)), vec_de(&ar(a, 1))) else { return Ok(()) }; tira(a_juego(p0), a_juego(p1), num(&ar(a, 2), 1.0), col(&ar(a, 5))); Ok(()) });
    def(&rd, "StartBeam", |_, _, _| { TIRA.with(|t| t.borrow_mut().clear()); Ok(()) });
    def(&rd, "AddBeam", move |_, a, _| { if let Some(p) = vec_de(&ar(a, 0)) { let c = col(&ar(a, 3)); TIRA.with(|t| { let mut t = t.borrow_mut(); if t.len() < 64 { t.push((a_juego(p), num(&ar(a, 1), 1.0), c)); } }); } Ok(()) });
    def(&rd, "EndBeam", |_, _, _| { let l = TIRA.with(|t| std::mem::take(&mut *t.borrow_mut())); for w in l.windows(2) { tira(w[0].0, w[1].0, (w[0].1 + w[1].1) / 2.0, w[1].2); } Ok(()) });
    def(&rd, "DrawQuad", move |_, a, _| { let mut q = [V3::default(); 4]; for (i, x) in q.iter_mut().enumerate() { let Some(p) = vec_de(&ar(a, i)) else { return Ok(()) }; *x = a_juego(p); } let c = col(&ar(a, 4));
        spr(q, c); Ok(()) });
    let em = g(|g| g.mt.ent_m.clone());
    if let Some(em) = em {
        let o0 = em.borrow().get_str("DrawModel");
        def(&em, "DrawModel", move |e, a, o| {
            let x = ar(a, 0);
            let en_pasada = PS.with(|p| p.borrow().is_some());
            if !en_pasada { if let Valor::Func(_) = o0 { o.extend(e.llamar_aqui(&o0, a)?); } return Ok(()); }
            let id = ent_id(&x); let actual = ps(|p| p.act).flatten();
            if id.is_some() && id == actual { ps(|p| p.dm = true); return Ok(()); }
            if ce(&x, |y| y.o.is_some()).unwrap_or(false) { if let Some(i) = id { an(i, |s| s.dm = true); } return Ok(()); }
            if ce(&x, |y| y.cs).unwrap_or(false) { dib_suelto(&x); }
            Ok(())
        });
    }
}
/// lo que pide el CalcView (los ganchos de los addons o el CalcView del arma): la cámara (en el juego), hacia dónde mira, el
/// campo visual y si se ve al jugador (drawviewer o ShouldDrawLocalPlayer: la tercera persona del sable)
#[derive(Clone, Debug, Default, PartialEq)]
pub struct CalcVista { pub pos: Option<V3>, pub fwd: Option<V3>, pub fov: Option<f64>, pub ver_jug: bool, /** la cámara que se le pasó (pos se usa relativa a ésta) */ pub desde: V3 }
/// GM:CalcView con sus ganchos (CalcView devuelve una tabla: origin, angles, fov, drawviewer; si ningún gancho contesta,
/// el del arma —SWEP:CalcView(ply, pos, ang, fov)—) y ShouldDrawLocalPlayer. Lo que pide se ve en este cuadro: el
/// jugador queda en tercera persona para el Lua (ShouldDrawLocalPlayer, sin la vista del arma)
pub(crate) fn calc_vista(e: &mut Estado) -> Option<CalcVista> {
    let swep = g(|g| g.swep.clone()).filter(|w| ce(w, |x| x.vivo).unwrap_or(false));
    let cv_arma = swep.as_ref().and_then(|w| ce(w, |x| x.clase.clone())).and_then(|c| clase_tabla(&c, Lado::C)).map(|t| buscar_en_clase(&t, "CalcView")).filter(|f| matches!(f, Valor::Func(_)));
    // (la entidad de vista —SetViewEntity: una cámara del Tool Gun, la de un addon—: la vista sale de ella y se ve al jugador)
    let jug0 = g(|g| g.jug.clone());
    let ve = ce(&jug0, |x| x.vista_ent.clone()).flatten().filter(|v| ent_valida(v) && !mismo(v, &jug0));
    if ve.is_none() && !hay_hook("CalcView") && !hay_hook("ShouldDrawLocalPlayer") && cv_arma.is_none() { return None; }
    if h(|h| h.jug().vehiculo.is_some() || !h.jug().vivo) { return None; }
    let (jug, mut c) = (jug0, h(|h| h.cam().clone()));
    let desde = c.pos;
    let ang = match &ve { Some(v) => { c.pos = ent_pos(v); quat_ang(ent_q(v)) } None => dir_ang(ds(c.fwd)) };
    let mut v = CalcVista::default();
    let (mut p, mut a, mut f) = (None, None, None);
    let r = hook(e, "CalcView", C, &[jug.clone(), vv(c.pos), naa(ang), Valor::Num(c.fov), Valor::Num(3.0), Valor::Num(28377.92)]);
    if let Some(Valor::Tabla(t)) = r.first() {
        let t = t.borrow();
        p = vec_de(&t.get_str("origin")); a = ang_de(&t.get_str("angles")); if let Valor::Num(x) = t.get_str("fov") { f = Some(x); }
        v.ver_jug = t.get_str("drawviewer").es_verdad();
    } else if let (Some(w), Some(_)) = (swep, cv_arma) {
        let r = metodo(e, &w, "CalcView", Lado::C, &[jug.clone(), vv(c.pos), naa(ang), Valor::Num(c.fov)]);
        p = r.first().and_then(vec_de); a = r.get(1).and_then(ang_de); if let Some(Valor::Num(x)) = r.get(2) { f = Some(*x); }
    }
    if !v.ver_jug { v.ver_jug = hook(e, "ShouldDrawLocalPlayer", C, &[jug]).first().map(|x| x.es_verdad()).unwrap_or(false); }
    v.pos = p.map(a_juego).filter(|q| q.sub(desde).len() > 1e-4);
    v.fwd = a.filter(|x| x.iter().zip(ang.iter()).any(|(u, w)| ((u - w + 540.0).rem_euclid(360.0) - 180.0).abs() > 0.01)).map(|x| dg(ang_mat(x)[0]));
    if ve.is_some() { if v.pos.is_none() { v.pos = Some(c.pos); } if v.fwd.is_none() { v.fwd = Some(dg(ang_mat(ang)[0])); } v.ver_jug = true; }
    v.fov = f.filter(|x| (x - c.fov).abs() > 0.01 && *x > 1.0 && *x < 179.0);
    if v.ver_jug { h(|h| h.jug().tercera = true); }
    if v == CalcVista::default() { None } else { v.desde = desde; Some(v) }
}
/// gmrAntes: lo que dibuja el Lua en 3D y qué modelos se ven
pub(crate) fn dibujar(e: &mut Estado, dt: f64) -> Dib {
    PS.with(|p| *p.borrow_mut() = Some(Pasada { act: None, dm: false, mat: String::new(), modc: [1.0; 3], blend: 1.0, dib: Dib::default(), vista: false, ignz: false, mm: None, pila: vec![] }));
    hook(e, "PreDrawOpaqueRenderables", C, &[Valor::Bool(false), Valor::Bool(false)]);
    let base = g(|g| g.clases.get("base_anim").or_else(|| g.clases.get("base_entity")).and_then(|c| c.c.clone().or_else(|| c.s.clone())));
    let (d0, d1) = base.map(|t| (buscar_en_clase(&t, "Draw"), buscar_en_clase(&t, "DrawTranslucent"))).unwrap_or((Valor::Nil, Valor::Nil));
    for x in g(|g| g.ents_vivas()) {
        let Some((tipo, vivo, clase, no_draw, o, cs, id)) = ce(&x, |y| (y.tipo, y.vivo, y.clase.clone(), y.no_draw, y.o, y.cs, y.id)) else { continue };
        if tipo != TipoEnt::Ent || !vivo { continue; }
        let c = clase_tabla(&clase, Lado::C);
        let Some(c) = c.filter(|_| g(|g| g.clases.get(&clase).is_some())) else { if cs && !no_draw { ps(|p| p.act = Some(id)); dib_suelto(&x); } continue };
        if no_draw { if let Some(o) = o { ps(|p| p.dib.ocultos.push(o)); } continue; }
        let nb = es_nb(&x);
        let ro = { let te = ce(&x, |y| y.tabla_c.clone()).flatten().or_else(|| tabla_de(&x)); let v = te.map(|t| t.borrow().get_str("RenderOverride")).unwrap_or(Valor::Nil); if let Valor::Func(_) = v { v } else { buscar_en_clase(&c, "RenderOverride") } };
        let reiniciar = |p: &mut Pasada| { p.act = Some(id); p.dm = false; p.mat.clear(); p.modc = [1.0; 3]; p.blend = 1.0; };
        if let Valor::Func(_) = ro {
            ps(reiniciar); llamar(e, &ro, Lado::C, &[x.clone(), Valor::Num(1.0)]);
            let dm = ps(|p| p.dm).unwrap_or(false);
            if dm && nb { dib_nb(&x); } else if let (Some(o), false) = (o, dm) { ps(|p| p.dib.ocultos.push(o)); }
            continue;
        }
        let rg = num(&buscar_en_clase(&c, "RenderGroup"), -1.0) as i32; let (trans, op) = (rg == 8 || rg == 9, rg != 8);
        let fo = if op { buscar_en_clase(&c, "Draw") } else { Valor::Nil }; let ft = if trans { buscar_en_clase(&c, "DrawTranslucent") } else { Valor::Nil };
        let propio = (matches!(fo, Valor::Func(_)) && !fo.crudo_igual(&d0)) || (matches!(ft, Valor::Func(_)) && !ft.crudo_igual(&d1) && !ft.crudo_igual(&d0));
        if !propio { if o.is_some() { if nb { dib_nb(&x); } } else { ps(|p| p.act = Some(id)); dib_suelto(&x); } continue; }
        ps(reiniciar);
        if let Valor::Func(_) = fo { llamar(e, &fo, Lado::C, &[x.clone(), Valor::Num(1.0)]); }
        if let Valor::Func(_) = ft { llamar(e, &ft, Lado::C, &[x.clone(), Valor::Num(1.0)]); }
        let dm = ps(|p| p.dm).unwrap_or(false);
        if dm && nb { dib_nb(&x); } else if let (Some(o), false) = (o, dm) { ps(|p| p.dib.ocultos.push(o)); }
    }
    ps(|p| p.act = None);
    // (en tercera persona, el arma en la mano: SWEP:DrawWorldModel —el sable dibuja ahí su hoja—)
    let tercera = h(|h| h.jug().tercera);
    if tercera { if let Some(w) = g(|g| g.swep.clone()).filter(|w| ce(w, |x| x.vivo).unwrap_or(false)) {
        let f = ce(&w, |x| x.clase.clone()).and_then(|c| clase_tabla(&c, Lado::C)).map(|t| buscar_en_clase(&t, "DrawWorldModel")).unwrap_or(Valor::Nil);
        if let (Valor::Func(_), Some(id)) = (&f, ent_id(&w)) { ps(|p| { p.act = Some(id); p.dm = false; p.mat.clear(); p.modc = [1.0; 3]; p.blend = 1.0; }); llamar(e, &f, Lado::C, &[w.clone(), Valor::Num(1.0)]); ps(|p| p.act = None); }
    } }
    hook(e, "PostDrawOpaqueRenderables", C, &[Valor::Bool(false), Valor::Bool(false)]);
    hook(e, "PreDrawTranslucentRenderables", C, &[Valor::Bool(false), Valor::Bool(false)]);
    // los efectos vivos (EFFECT:Render): lo que dibujan con render.* y su modelo si llaman a DrawModel
    for x in g(|g| g.ef_vivos.iter().map(|v| v.0.clone()).collect::<Vec<_>>()) {
        let Some((vivo, id)) = ce(&x, |y| (y.vivo, y.id)) else { continue };
        if !vivo { continue; }
        ps(|p| { p.act = Some(id); p.dm = false; p.mat.clear(); p.modc = [1.0; 3]; p.blend = 1.0; });
        metodo(e, &x, "Render", Lado::C, &[]);
        if ps(|p| p.dm).unwrap_or(false) { dib_suelto(&x); }
    }
    ps(|p| p.act = None);
    hook(e, "PostDrawTranslucentRenderables", C, &[Valor::Bool(false), Valor::Bool(false)]);
    hook(e, "PreDrawHalos", C, &[]);
    hook(e, "PostDrawEffects", C, &[]);
    crate::render3d::estelas();
    dib_particulas();
    let mut d = PS.with(|p| p.borrow_mut().take()).map(|p| p.dib).unwrap_or_default();
    // (los objetos que DrawModel dibujó desde otra entidad se ven aunque su Draw no lo haya hecho)
    let vistos: HashSet<ObjId> = e3(|s| { let l: Vec<i64> = s.anim.iter().filter(|(_, a)| a.dm).map(|(k, _)| *k).collect(); for k in &l { if let Some(a) = s.anim.get_mut(k) { a.dm = false; } } l }).into_iter().filter_map(|id| ce(&ent_por_id(id), |y| y.o).flatten()).collect();
    if !vistos.is_empty() { d.ocultos.retain(|o| !vistos.contains(o)); }
    d.vista = if tercera { None } else { vista_cuadro(e, dt) }.map(|v| std::rc::Rc::new(VistaArma2 { modelo: v.modelo, fov: v.fov, flip: v.flip, huesos: v.huesos, piel: v.piel, lugar: v.lugar, cam: v.cam, manos: v.manos, boca: v.boca }));
    // la vista del arma: los ganchos de GMod alrededor del ViewModel (gmrVistaArma: PreDrawViewModel, ViewModelDrawn,
    // PostDrawViewModel), lo que dibujan va con la vista (las piezas del SWEP Construction Kit)
    if d.vista.is_some() {
        if let (Some(w), vm, jug) = (g(|g| g.swep.clone()), g(|g| g.vm_ent.clone()).unwrap_or(Valor::Nil), g(|g| g.jug.clone())) {
            PS.with(|p| *p.borrow_mut() = Some(Pasada { act: None, dm: false, mat: String::new(), modc: [1.0; 3], blend: 1.0, dib: Dib::default(), vista: true, ignz: false, mm: None, pila: vec![] }));
            metodo(e, &w, "PreDrawViewModel", Lado::C, &[vm.clone(), w.clone(), jug.clone()]);
            hook(e, "PreDrawViewModel", C, &[vm.clone(), jug.clone(), w.clone()]);
            metodo(e, &w, "ViewModelDrawn", Lado::C, &[vm.clone()]);
            metodo(e, &w, "PostDrawViewModel", Lado::C, &[vm.clone(), w.clone(), jug.clone()]);
            hook(e, "PostDrawViewModel", C, &[vm, jug, w]);
            if let Some(p) = PS.with(|p| p.borrow_mut().take()) { d.modelos.extend(p.dib.modelos); d.sprites.extend(p.dib.sprites); }
        }
    }
    d
}

pub(crate) fn instalar(e: &mut Estado) {
    olvidar(); MTS.with(|m| m.borrow_mut().clear());
    instalar_loco(); instalar_camino(e); instalar_nav(e); instalar_api(e); instalar_render(e); crate::render3d::instalar(e); crate::rt::instalar(e);
}
