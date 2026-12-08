//! Los JBuddys 2.5D (Vick): en vez de un modelo, fotos de actor digitalizado (las mismas páginas que la app JBuddys:
//! porteos/jbuddys/sprites/<base>.json y una .webp por animación). Una lámina que siempre mira a la cámara y elige su cuadro
//! según desde dónde se la mira, como la app (sprite8.js):
//!  · 8 giros alrededor (los de la izquierda son los de la derecha espejados, salvo quieto, que tiene los 8)
//!  · 5 alturas de cámara: a la altura (p0), casi arriba (ea), arriba total (et), casi abajo (eb) y abajo total (ez)
//!  · qué hace: quieto, caminando, hablando (cuando dice algo), saludando (de alegría) o uno de sus 5 bailes de vez en cuando
//! Las páginas se bajan de /jb/sprites/ la primera vez (quedan en datos/jbuddys/) y se suben al motor a ¾ de su tamaño; la de
//! una animación recién cuando se usa (mientras tanto, la pose quieta). Cada página es una malla con dos cuadrados por celda
//! (derecho y espejado), un material sin luz con recorte y su textura.
use super::*;
use jxjuego::geo::Geo;
use jxmotor::escena::{Cabecera, Escena, Mat, Tex};
use std::collections::{HashMap, HashSet};
use std::f32::consts::PI;

type V3 = [f32; 3];
/// los JBuddys que son láminas: id, nombre y el nombre base de sus archivos
pub const SPRITES: [(&str, &str, &str); 1] = [("vick", "Vick", "vick_jb")];
pub fn es_sprite(id: &str) -> bool { SPRITES.iter().any(|s| s.0 == id) }
const ID: i64 = -9_860_000;
/// a qué tamaño se suben las páginas (¾: cada una ocupa ~9 MB en vez de 16)
const ESC: f32 = 0.75;
const ANIMS: [(&str, f32); 9] = [("hablar", 3.2), ("saludar", 2.4), ("correr", 0.75), ("patear", 1.6), ("baile_gangnam", 3.2), ("baile_ymca", 3.2), ("baile_gracioso", 3.2), ("baile_hiphop", 3.2), ("baile_all_night", 3.2)];
const BAILES: [&str; 5] = ["baile_gangnam", "baile_ymca", "baile_gracioso", "baile_hiphop", "baile_all_night"];
/// el centro del cuerpo (las vistas de arriba y de abajo se centran ahí)
const ALTO_C: f32 = 0.9;

struct Pag { archivo: String, cols: u32, filas: u32, celdas: HashMap<String, u32> }

#[derive(Default)]
pub struct Spr {
    pub id: String, base: String,
    pags: HashMap<String, Pag>, cw: f32, ch: f32, alto_px: f32, pie_px: f32,
    /// las páginas en el motor (nombre → número de subida: malla ID−10k, material ID−10k−1, textura ID−10k−2)
    subidas: HashMap<String, i64>, k: i64,
    /// las que se pidieron y las ya leídas que esperan subir (nombre, ancho, alto, RGBA)
    pedidas: HashSet<String>, rgba: Vec<(String, u32, u32, Vec<u8>)>,
    /// lo que hace (animación y cuánto lleva), cuándo baila, y si se pidió el json
    pub anim: Option<(String, f32)>, prox_baile: f32, json_pedido: bool,
    /// (pruebas) leer los archivos de esta carpeta en vez de bajarlos; y forzar animación y cuadro
    pub local: Option<std::path::PathBuf>, pub forzar: Option<(Option<String>, usize)>,
}

impl Spr { pub fn listo_pag(&self, n: &str) -> bool { self.subidas.contains_key(n) } }
fn dur(a: &str) -> f32 { ANIMS.iter().find(|x| x.0 == a).map(|x| x.1).unwrap_or(3.2) }
fn nz(a: V3) -> V3 { let l = (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).sqrt().max(1e-6); [a[0] / l, a[1] / l, a[2] / l] }
fn cz(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }

/// achicar una imagen RGBA (promedio de cajas, con el alfa premultiplicado para que los bordes no se oscurezcan)
fn achicar(w: u32, h: u32, px: &[u8], k: f32) -> (u32, u32, Vec<u8>) {
    let (w2, h2) = (((w as f32) * k).round().max(1.0) as u32, ((h as f32) * k).round().max(1.0) as u32);
    let mut o = vec![0u8; (w2 * h2 * 4) as usize];
    for y in 0..h2 { for x in 0..w2 {
        let (x0, x1) = ((x as f32 / k) as u32, (((x + 1) as f32 / k).ceil() as u32).min(w)); let (y0, y1) = ((y as f32 / k) as u32, (((y + 1) as f32 / k).ceil() as u32).min(h));
        let mut s = [0f32; 4]; let mut n = 0f32;
        for yy in y0..y1 { for xx in x0..x1 { let i = ((yy * w + xx) * 4) as usize; let a = px[i + 3] as f32 / 255.0; s[0] += px[i] as f32 * a; s[1] += px[i + 1] as f32 * a; s[2] += px[i + 2] as f32 * a; s[3] += a; n += 1.0; } }
        let i = ((y * w2 + x) * 4) as usize; let a = s[3].max(1e-4);
        o[i] = (s[0] / a).min(255.0) as u8; o[i + 1] = (s[1] / a).min(255.0) as u8; o[i + 2] = (s[2] / a).min(255.0) as u8; o[i + 3] = (s[3] / n.max(1.0) * 255.0).round() as u8;
    } }
    (w2, h2, o)
}

impl Juego {
    fn spr_dir(&self) -> Option<std::path::PathBuf> { self.datos.as_ref().map(|d| d.join("jbuddys")) }
    /// ponerse un JBuddy de láminas: nivel y fase como cualquiera; el movimiento es el de los objetos (sin saltitos)
    pub(super) fn spr_activar(&mut self, id: &str, fase: usize, nivel: u32, local: Option<std::path::PathBuf>) {
        let Some(e) = SPRITES.iter().find(|s| s.0 == id) else { return };
        self.jb_quitar();
        self.jb.id = id.into(); self.jb.nombre = e.1.into(); self.jb.nivel = nivel; self.jb.fase = fase.clamp(1, 3); self.jb.tipo = TipoJb::Objeto; self.jb.archivo = String::new();
        self.jb.spr = Some(Box::new(Spr { id: id.into(), base: e.2.into(), local, prox_baile: 18.0, ..Default::default() }));
        self.spr_pedir_json();
    }
    fn spr_leer_archivo(&self, nombre: &str) -> Option<Vec<u8>> {
        let s = self.jb.spr.as_ref()?;
        if let Some(l) = &s.local { return std::fs::read(l.join(nombre)).ok(); }
        std::fs::read(self.spr_dir()?.join(nombre)).ok()
    }
    fn spr_pedir_json(&mut self) {
        let Some(base) = self.jb.spr.as_ref().map(|s| s.base.clone()) else { return };
        let f = format!("{base}.json");
        if let Some(b) = self.spr_leer_archivo(&f) { self.spr_llego("json", Ok(b)); return; }
        if let Some(s) = self.jb.spr.as_mut() { if s.json_pedido { return; } s.json_pedido = true; }
        self.avisar(format!("Bajando a {}…", self.jb.nombre));
        self.jb_get("jb:spr:json".into(), format!("{}sprites/{f}", URL_JB));
    }
    /// pedir una página (base o una animación): del disco si está, si no del servidor
    fn spr_pedir_pagina(&mut self, n: &str) {
        let Some(s) = self.jb.spr.as_ref() else { return };
        if s.subidas.contains_key(n) || s.pedidas.contains(n) { return; }
        let Some(p) = s.pags.get(n) else { return }; let archivo = p.archivo.clone();
        if let Some(s) = self.jb.spr.as_mut() { s.pedidas.insert(n.to_string()); }
        if let Some(b) = self.spr_leer_archivo(&archivo) { self.spr_pagina_bytes(n, &b, false); return; }
        self.jb_get(format!("jb:spr:pag:{n}"), format!("{}sprites/{archivo}", URL_JB));
    }
    fn spr_pagina_bytes(&mut self, n: &str, b: &[u8], guardar: bool) {
        if guardar { if let (Some(d), Some(a)) = (self.spr_dir(), self.jb.spr.as_ref().and_then(|s| s.pags.get(n)).map(|p| p.archivo.clone())) { let _ = std::fs::create_dir_all(&d); escribir_atomico(&d.join(a), b); } }
        let Some((w, h, px)) = jxjuego::geo::webp_rgba(b) else { if let Some(s) = self.jb.spr.as_mut() { s.pedidas.remove(n); } return };
        let (w2, h2, px2) = achicar(w, h, &px, ESC);
        if let Some(s) = self.jb.spr.as_mut() { s.rgba.push((n.to_string(), w2, h2, px2)); }
    }
    /// lo que llegó del servidor: «json» o «pag:<nombre>»
    pub(super) fn spr_llego(&mut self, c: &str, r: Result<Vec<u8>, String>) {
        let Ok(b) = r else { if c == "json" { self.avisar("Sin conexión: probá de nuevo".into()); } if let Some(n) = c.strip_prefix("pag:") { if let Some(s) = self.jb.spr.as_mut() { s.pedidas.remove(n); } } return };
        if c == "json" {
            let Some(v) = serde_json::from_slice::<Value>(&b).ok() else { return };
            if self.jb.spr.as_ref().map(|s| s.local.is_none()).unwrap_or(false) {
                if let (Some(d), Some(base)) = (self.spr_dir(), self.jb.spr.as_ref().map(|s| s.base.clone())) { let _ = std::fs::create_dir_all(&d); escribir_atomico(&d.join(format!("{base}.json")), &b); }
            }
            let Some(s) = self.jb.spr.as_mut() else { return };
            s.cw = v["celda"][0].as_f64().unwrap_or(176.0) as f32; s.ch = v["celda"][1].as_f64().unwrap_or(224.0) as f32;
            s.alto_px = v["alto_px"].as_f64().unwrap_or(206.0) as f32; s.pie_px = v["pie_px"].as_f64().unwrap_or(4.0) as f32;
            if let Some(o) = v["paginas"].as_object() { for (n, p) in o {
                let cols = p["cols"].as_u64().unwrap_or(8) as u32; let filas = p["filas"].as_u64().unwrap_or(1) as u32;
                let celdas = p["sprites"].as_object().map(|m| m.iter().map(|(k, x)| (k.clone(), x[1].as_u64().unwrap_or(0) as u32 * cols + x[0].as_u64().unwrap_or(0) as u32)).collect()).unwrap_or_default();
                s.pags.insert(n.clone(), Pag { archivo: p["archivo"].as_str().unwrap_or("").to_string(), cols, filas, celdas });
            } }
            self.spr_pedir_pagina("base");
            if self.jb.spr.as_ref().is_some_and(|s| s.local.is_some()) { let ns: Vec<String> = self.jb.spr.as_ref().map(|s| s.pags.keys().cloned().collect()).unwrap_or_default(); for n in ns { self.spr_pedir_pagina(&n); } }
        } else if let Some(n) = c.strip_prefix("pag:") { let n = n.to_string(); self.spr_pagina_bytes(&n, &b, true); }
    }
    /// cada cuadro (con el motor): subir lo leído; si el mapa nuevo vació la placa, volver a subir lo que estaba
    pub(super) fn spr_paso(&mut self, m: &mut Motor3d, rearmar: bool) {
        if self.jb.spr.is_none() { return; }
        if rearmar { let ya: Vec<String> = self.jb.spr.as_mut().map(|s| { let v = s.subidas.keys().cloned().collect(); s.subidas.clear(); s.pedidas.clear(); v }).unwrap_or_default(); for n in ya { self.spr_pedir_pagina(&n); } }
        let pend = self.jb.spr.as_mut().map(|s| std::mem::take(&mut s.rgba)).unwrap_or_default();
        for (n, w, h, px) in pend {
            let Some(s) = self.jb.spr.as_mut() else { return }; let Some(p) = s.pags.get(&n) else { continue };
            s.k += 1; let k = s.k; let base = ID - 10 * k;
            let mpx = 1.75 / s.alto_px.max(1.0); let (qw, qh) = (s.cw * mpx, s.ch * mpx);
            // (dos cuadrados por celda: derecho y espejado; cada uno de los dos lados)
            let mut g = Geo::nueva(); g.parte(); let (iu, iv) = (0.5 / w as f32, 0.5 / h as f32);
            let mut v = |g: &mut Geo, x: f32, y: f32, u: f32, vv: f32| { g.p.extend([x as f64, y as f64, 0.0]); g.n.extend([0.0, 0.0, 1.0]); g.u.extend([u as f64, vv as f64]); (g.p.len() / 3 - 1) as u32 };
            for c in 0..p.cols * p.filas {
                let (cx, cy) = (c % p.cols, c / p.cols);
                let (u0, u1) = (cx as f32 / p.cols as f32 + iu, (cx + 1) as f32 / p.cols as f32 - iu); let (v0, v1) = (cy as f32 / p.filas as f32 + iv, (cy + 1) as f32 / p.filas as f32 - iv);
                for (a, b) in [(u0, u1), (u1, u0)] {
                    let i0 = v(&mut g, -qw / 2.0, -qh / 2.0, a, v1); let i1 = v(&mut g, qw / 2.0, -qh / 2.0, b, v1); let i2 = v(&mut g, qw / 2.0, qh / 2.0, b, v0); let i3 = v(&mut g, -qw / 2.0, qh / 2.0, a, v0);
                    g.s[0].extend([i0, i1, i2, i0, i2, i3, i0, i2, i1, i0, i3, i2]);
                }
            }
            let mut datos = vec![]; let malla = g.malla(base, &mut datos);
            while datos.len() % 4 != 0 { datos.push(0); } let o = datos.len(); datos.extend_from_slice(&px);
            let tex = Tex { id: base - 2, n: format!("spr{k}"), w, h, a: 1, o };
            let mat = Mat { ti: [0.0; 12], pbr: [0.85, 0.0, 0.04], fol: 0, id: base - 1, t2: -1, terr: None, c: [1.0, 1.0, 1.0, 1.0], st: [1.0, 1.0, 0.0, 0.0], t: base - 2, blend: 0, cut: 1, unlit: 1, add: 0, agua: 0, em: [0.0; 3] };
            let cab = Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas: vec![malla], mats: vec![mat], texs: vec![tex], lms: vec![], items: vec![], agua: None, cielo: None };
            if unsafe { m.cargar(&Escena { c: cab, datos }) }.is_ok() { s.subidas.insert(n.clone(), k); s.pedidas.remove(&n); }
            if n == "base" && !self.jb.listo { self.jb.alto = 1.75; self.jb.radio = 0.5; self.jb_lista(); }
        }
    }
    /// qué hace: habla cuando dice algo, saluda con la alegría, baila de vez en cuando (y pide esas páginas antes)
    pub(super) fn spr_anim_paso(&mut self, dt: f32) {
        let v = (self.jb.vel[0].powi(2) + self.jb.vel[2].powi(2)).sqrt();
        let (habla, salta) = (self.jb.dice.is_some(), self.jb.salto_t > 0.0); let r = self.azar();
        let Some(s) = self.jb.spr.as_mut() else { return };
        if let Some((a, t)) = s.anim.as_mut() { *t += dt; let fin = *t > dur(a) * if a.starts_with("baile") { 2.0 } else { 1.0 }; if fin || (v > 0.6 && a.starts_with("baile")) { s.anim = None; } }
        s.prox_baile -= dt;
        let quiere = if v > 0.6 { None } else if habla { Some("hablar") } else if salta { Some("saludar") } else if s.prox_baile <= 0.0 { s.prox_baile = 20.0 + r * 25.0; Some(BAILES[(r * 97.0) as usize % BAILES.len()]) } else { None };
        if let Some(a) = quiere { if s.anim.as_ref().map(|x| x.0 != a).unwrap_or(true) && !(a == "hablar" && s.anim.as_ref().is_some_and(|x| x.0.starts_with("baile"))) { s.anim = Some((a.to_string(), 0.0)); } }
        // (la página que va a necesitar: la de ahora y, de entrada, la de hablar y la de saludar)
        let mut pedir: Vec<String> = s.anim.iter().map(|x| x.0.clone()).collect(); pedir.push("hablar".into()); pedir.push("saludar".into());
        for n in pedir { self.spr_pedir_pagina(&n); }
    }
    /// la lámina de este cuadro, mirando a la cámara `cam`
    pub(super) fn spr_items(&self, items: &mut Vec<ItemDin>, cam: V3) {
        let Some(s) = self.jb.spr.as_ref() else { return };
        let pos = self.jb.pos; let yaw = self.jb.yaw;
        let fw = [yaw.sin(), 0.0, yaw.cos()];
        let cam_yaw = (cam[0] - pos[0]).atan2(cam[2] - pos[2]);
        let mut rel = cam_yaw - yaw; rel = rel.sin().atan2(rel.cos());
        let el = (cam[1] - (pos[1] + ALTO_C)).atan2(((cam[0] - pos[0]).powi(2) + (cam[2] - pos[2]).powi(2)).sqrt()) * 180.0 / PI;
        let nivel = if el > 65.0 { "et" } else if el > 22.0 { "ea" } else if el > -22.0 { "p0" } else if el > -65.0 { "eb" } else { "ez" };
        let k = (((-rel / (PI / 4.0)).round() as i32 % 8) + 8) % 8; let k = k as u32;
        let v = (self.jb.vel[0].powi(2) + self.jb.vel[2].powi(2)).sqrt(); let t = self.jb.t;
        let (mut anim, mut f, mut andando) = (None::<String>, 0usize, v > 0.4);
        if let Some((a, ta)) = &s.anim { if s.subidas.contains_key(a) { anim = Some(a.clone()); f = ((ta / dur(a) * 8.0).floor() as i64).rem_euclid(8) as usize; andando = false; } }
        if andando { f = ((t * 8.0) as usize) % 8; }
        if let Some((a, ff)) = &s.forzar { anim = a.clone(); f = *ff; andando = false; }
        if anim.as_deref() == Some("caminar") { anim = None; andando = true; }
        let b = if k <= 4 { k } else { 8 - k }; let espejo = k > 4;
        let (pag, nombre, esp) = match (&anim, nivel) {
            (Some(a), "p0") => (a.clone(), format!("p0_d{b}_{f}"), espejo),
            (Some(a), "ea" | "eb") => { let b2 = if b <= 1 { 0 } else if b == 2 { 2 } else { 4 }; (a.clone(), format!("{nivel}_d{b2}_{f}"), espejo) }
            (Some(a), _) => (a.clone(), format!("{nivel}_{f}"), false),
            (None, "p0") if andando => ("base".to_string(), if b == 0 || b == 4 { format!("w_d{b}_{}", f % 4) } else { format!("w_d{b}_{f}") }, espejo),
            (None, "et" | "ez") => ("base".to_string(), nivel.to_string(), false),
            (None, _) => ("base".to_string(), format!("{nivel}_d{k}"), false),
        };
        let (pag, celda, esp) = match (s.subidas.get(&pag), s.pags.get(&pag).and_then(|p| p.celdas.get(&nombre))) {
            (Some(_), Some(&c)) => (pag, c, esp),
            _ => { let n = if nivel == "et" || nivel == "ez" { nivel.to_string() } else { format!("{nivel}_d{k}") }; match s.pags.get("base").and_then(|p| p.celdas.get(&n)) { Some(&c) => ("base".to_string(), c, false), None => return } }
        };
        let Some(&kk) = s.subidas.get(&pag) else { return }; let base = ID - 10 * kk;
        let mpx = 1.75 / s.alto_px.max(1.0); let qh = s.ch * mpx;
        let (c, q) = if nivel == "p0" {
            ([pos[0], pos[1] + qh / 2.0 - s.pie_px * mpx, pos[2]], [0.0, (cam_yaw / 2.0).sin(), 0.0, (cam_yaw / 2.0).cos()])
        } else {
            let c = [pos[0], pos[1] + ALTO_C, pos[2]]; let z = nz([cam[0] - c[0], cam[1] - c[1], cam[2] - c[2]]);
            let arriba = match nivel { "et" => [-fw[0], 0.0, -fw[2]], "ez" => fw, _ => [0.0, 1.0, 0.0] };
            let x = nz(cz(arriba, z)); let y = cz(z, x);
            (c, crate::comun::jbvfx::q_ejes(x, y))
        };
        let mm = mapa::trs(c, q, [1.0; 3]);
        items.push(ItemDin { m: base, s0: celda * 24 + if esp { 12 } else { 0 }, sn: 12, mat: base - 1, mm, esf: [c[0], c[1], c[2], 1.4], fl: jxmotor::escena::FL_SIN_SOMBRA, h: vec![] });
    }
}
