//! La Casa de arte con pintura de verdad (como ibisPaint): cada caballete es un lienzo de 320 × 224 en color real, se pinta
//! con el dedo con pinceles de verdad —pluma, lápiz con grano, aerógrafo suave, marcador que se superpone, crayón con la
//! textura del papel, acuarela que mezcla con lo de abajo y goma—, el balde con tolerancia y el gotero; el color sale de un
//! cuadrado de saturación y brillo con su barra de tono (y de 5 paletas rápidas), con tamaño y opacidad en deslizadores. El
//! trazo va suavizado (estabilizador) y con simetría si se quiere. Se ve igual en el caballete 3D (una pantalla con la
//! textura del lienzo).
//! Por la red: «zst» los tramos del trazo (pincel, color, tamaño, opacidad y los puntos), «zsb» el balde y «zsl» una foto
//! chica del lienzo cada tanto (sólo la usa el que se perdió trazos).
use super::*;
pub use jxjuego::vista::ARTE as COLORES;
use crate::pincel::subir_tex;
use super::lobby_mapa as lm;

pub const CW: usize = 320; pub const CH: usize = 224;
/// la textura del lienzo `k` (para la pantalla y el caballete)
pub fn tex_lienzo(k: usize) -> i64 { -7300 - k as i64 }
const B64: &[u8; 64] = b"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
fn b64(c: u8) -> u32 { (match c { b'0'..=b'9' => c - b'0', b'A'..=b'Z' => c - b'A' + 10, b'a'..=b'z' => c - b'a' + 36, b'-' => 62, b'_' => 63, _ => 0 }) as u32 }

/// un caballete: el lienzo (RGBA), de quién es, si tiene algo, cuántos trazos llegaron y si hay que subirlo
pub struct Lienzo { pub px: Vec<u8>, pub dueno: String, pub visto: f32, pub vacio: bool, pub n: u32, pub(super) sucio: bool, cambio: bool, subido: bool, t_sub: f32, resto_red: f32 }
impl Default for Lienzo { fn default() -> Self { Lienzo { px: vec![255u8; CW * CH * 4], dueno: String::new(), visto: 0.0, vacio: true, n: 0, sucio: true, cambio: false, subido: false, t_sub: -9.0, resto_red: 0.0 } } }

/// los pinceles y herramientas
pub const PINCELES: [&str; 9] = ["Pluma", "Lápiz", "Aerógrafo", "Marcador", "Crayón", "Acuarela", "Goma", "Balde", "Gotero"];
/// cada pincel: dureza del borde, flujo, espaciado (del radio), grano del papel, cuánto mezcla con lo de abajo, escala del tamaño
const PIN: [[f32; 6]; 7] = [[0.8, 1.0, 0.14, 0.0, 0.0, 1.0], [0.45, 0.8, 0.12, 0.5, 0.0, 0.45], [0.0, 0.06, 0.1, 0.0, 0.0, 2.2], [0.86, 0.26, 0.22, 0.0, 0.0, 1.3],
    [0.65, 0.95, 0.16, 0.55, 0.0, 1.0], [0.0, 0.1, 0.14, 0.0, 0.3, 2.0], [0.8, 1.0, 0.14, 0.0, 0.0, 1.5]];
pub const PALETAS: [&str; 5] = ["Básicos", "Navidad", "Pastel", "Neón", "Tierra"];

fn grano(x: usize, y: usize) -> f32 { let mut h = (x as u32).wrapping_mul(374761393) ^ (y as u32).wrapping_mul(668265263); h = (h ^ (h >> 13)).wrapping_mul(1274126177); ((h ^ (h >> 16)) & 0xffff) as f32 / 65536.0 }
pub fn hsv(h: f32, s: f32, v: f32) -> [f32; 3] {
    let h = (h.rem_euclid(1.0)) * 6.0; let i = h.floor(); let f = h - i; let (p, q, t) = (v * (1.0 - s), v * (1.0 - s * f), v * (1.0 - s * (1.0 - f)));
    match i as i32 { 0 => [v, t, p], 1 => [q, v, p], 2 => [p, v, t], 3 => [p, q, v], 4 => [t, p, v], _ => [v, p, q] }
}
pub fn a_hsv(c: [f32; 3]) -> [f32; 3] {
    let (mx, mn) = (c[0].max(c[1]).max(c[2]), c[0].min(c[1]).min(c[2])); let d = mx - mn;
    let h = if d < 1e-5 { 0.0 } else if mx == c[0] { ((c[1] - c[2]) / d).rem_euclid(6.0) / 6.0 } else if mx == c[1] { ((c[2] - c[0]) / d + 2.0) / 6.0 } else { ((c[0] - c[1]) / d + 4.0) / 6.0 };
    [h, if mx > 0.0 { d / mx } else { 0.0 }, mx]
}

/// un toque del pincel `b` en (cx, cy) de radio r, color c y opacidad a
pub fn toque(px: &mut [u8], cx: f32, cy: f32, r: f32, c: [f32; 3], a: f32, b: usize) {
    let p = PIN[b.min(6)]; let r = r.max(0.6);
    if cx + r < -1.0 || cy + r < -1.0 || cx - r > CW as f32 + 1.0 || cy - r > CH as f32 + 1.0 { return; }
    let (x0, x1) = ((cx - r - 1.0).floor().max(0.0) as usize, ((cx + r + 1.0).ceil().max(0.0) as usize).min(CW - 1));
    let (y0, y1) = ((cy - r - 1.0).floor().max(0.0) as usize, ((cy + r + 1.0).ceil().max(0.0) as usize).min(CH - 1));
    // (la acuarela toma algo del color que hay abajo: se mezcla)
    let c = if p[4] > 0.0 { let i = ((cy.clamp(0.0, CH as f32 - 1.0) as usize) * CW + cx.clamp(0.0, CW as f32 - 1.0) as usize) * 4;
        [0, 1, 2].map(|k| c[k] + (px[i + k] as f32 / 255.0 - c[k]) * p[4]) } else { c };
    for y in y0..=y1 { for x in x0..=x1 {
        let d = ((x as f32 + 0.5 - cx).powi(2) + (y as f32 + 0.5 - cy).powi(2)).sqrt(); let dn = d / r;
        let mut f = if dn <= p[0] { 1.0 } else { let t = ((dn - p[0]) / (1.0 - p[0]).max(1e-3)).min(1.0); 1.0 - t * t * (3.0 - 2.0 * t) };
        f = f.min((r + 0.5 - d).clamp(0.0, 1.0)); if f <= 0.0 { continue; }
        if p[3] > 0.0 && grano(x, y) < p[3] { f *= 0.12; }
        let al = (a * f).min(1.0); if al < 0.004 { continue; }
        let i = (y * CW + x) * 4; for k in 0..3 { let v = px[i + k] as f32; px[i + k] = (v + (c[k] * 255.0 - v) * al).round().clamp(0.0, 255.0) as u8; }
    } }
}
/// un tramo del trazo de `a` a `b`, con toques cada tanto (el `resto` sigue del tramo anterior); con simetría, también espejado
pub fn tramo(px: &mut [u8], a: (f32, f32), b: (f32, f32), r: f32, c: [f32; 3], op: f32, pin: usize, resto: &mut f32, sim: bool) {
    let p = PIN[pin.min(6)]; let rr = r * p[5]; let paso = (rr * p[2]).max(0.5); let al = p[1] * op; let c = if pin == 6 { [1.0; 3] } else { c };
    let d = ((b.0 - a.0).powi(2) + (b.1 - a.1).powi(2)).sqrt(); let mut s = *resto;
    while s <= d { let t = if d > 0.0 { s / d } else { 0.0 }; let (x, y) = (a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t);
        toque(px, x, y, rr, c, al, pin); if sim { toque(px, CW as f32 - x, y, rr, c, al, pin); } s += paso; }
    *resto = s - d;
}
/// el balde: llena lo del mismo color (con tolerancia, así entra hasta el borde suavizado)
pub fn balde(px: &mut [u8], x: usize, y: usize, c: [f32; 3]) {
    let i0 = (y * CW + x) * 4; let o = [px[i0] as i32, px[i0 + 1] as i32, px[i0 + 2] as i32]; let cn = c.map(|v| (v * 255.0).round() as u8);
    if (0..3).all(|k| (o[k] - cn[k] as i32).abs() < 3) { return; }
    let mut vis = vec![false; CW * CH]; let mut pila = vec![(x, y)];
    while let Some((x, y)) = pila.pop() { let j = y * CW + x; if vis[j] { continue; } vis[j] = true; let i = j * 4;
        let d: i32 = (0..3).map(|k| (px[i + k] as i32 - o[k]).abs()).sum(); if d > 90 { continue; }
        // (lo del borde, a medias: así no queda un halo)
        let k = if d > 30 { 0.6 } else { 1.0 }; for q in 0..3 { px[i + q] = (px[i + q] as f32 + (cn[q] as f32 - px[i + q] as f32) * k) as u8; }
        if x > 0 { pila.push((x - 1, y)); } if x + 1 < CW { pila.push((x + 1, y)); } if y > 0 { pila.push((x, y - 1)); } if y + 1 < CH { pila.push((x, y + 1)); } }
}
/// la foto chica del lienzo (80 × 56, 4 bits por color) para los que se perdieron trazos
pub fn foto_chica(px: &[u8]) -> String {
    let mut s = String::with_capacity(80 * 56 * 3); const H: &[u8] = b"0123456789abcdef";
    for y in 0..56 { for x in 0..80 { let mut c = [0u32; 3]; for dy in 0..4 { for dx in 0..4 { let i = ((y * 4 + dy) * CW + x * 4 + dx) * 4; for k in 0..3 { c[k] += px[i + k] as u32; } } }
        for k in 0..3 { s.push(H[((c[k] / 16) >> 4).min(15) as usize] as char); } } }
    s
}
pub fn poner_foto_chica(px: &mut [u8], s: &str) -> bool {
    if s.len() != 80 * 56 * 3 { return false; } let b = s.as_bytes(); let h = |c: u8| (match c { b'0'..=b'9' => c - b'0', b'a'..=b'f' => c - b'a' + 10, _ => 0 }) as f32 * 17.0;
    let g = |x: usize, y: usize, k: usize| h(b[(y.min(55) * 80 + x.min(79)) * 3 + k]);
    for y in 0..CH { for x in 0..CW { let (fx, fy) = (((x as f32 + 0.5) / 4.0 - 0.5).max(0.0), ((y as f32 + 0.5) / 4.0 - 0.5).max(0.0)); let (ix, iy) = (fx as usize, fy as usize); let (tx, ty) = (fx - ix as f32, fy - iy as f32);
        let i = (y * CW + x) * 4; for k in 0..3 { let a = g(ix, iy, k) * (1.0 - tx) + g(ix + 1, iy, k) * tx; let c = g(ix, iy + 1, k) * (1.0 - tx) + g(ix + 1, iy + 1, k) * tx; px[i + k] = (a * (1.0 - ty) + c * ty) as u8; } } }
    true
}
fn cifrar_puntos(v: &[(f32, f32)]) -> String { let mut s = String::new(); for &(x, y) in v { for q in [(x * 4.0).round().clamp(0.0, 4095.0) as u32, (y * 4.0).round().clamp(0.0, 4095.0) as u32] { s.push(B64[(q >> 6) as usize & 63] as char); s.push(B64[q as usize & 63] as char); } } s }
fn leer_puntos(s: &str) -> Vec<(f32, f32)> { s.as_bytes().chunks(4).filter(|c| c.len() == 4).map(|c| (((b64(c[0]) << 6) | b64(c[1])) as f32 / 4.0, ((b64(c[2]) << 6) | b64(c[3])) as f32 / 4.0)).collect() }
fn hex(c: [f32; 3]) -> String { format!("{:02x}{:02x}{:02x}", (c[0] * 255.0) as u8, (c[1] * 255.0) as u8, (c[2] * 255.0) as u8) }
fn de_hex(s: &str) -> [f32; 3] { let v = u32::from_str_radix(s, 16).unwrap_or(0); [((v >> 16) & 255) as f32 / 255.0, ((v >> 8) & 255) as f32 / 255.0, (v & 255) as f32 / 255.0] }

/// las herramientas de mi caballete
#[derive(Default)]
pub struct Arte {
    pub pin: u8, pub tam: f32, pub opa: f32, pub hsv: [f32; 3], pub sim: bool, pub paleta: u8, listo: bool,
    deshacer: Vec<Vec<u8>>, rehacer: Vec<Vec<u8>>,
    /// el trazo: lo suavizado (lienzo), lo que sobró del espaciado, los puntos por mandar
    pos: Option<(f32, f32)>, resto: f32, pend: Vec<(f32, f32)>, pend_ini: bool, env_p: f32, env_s: f32,
    /// dónde está el dedo (para el círculo del pincel) y qué se arrastra (1 color, 2 tono, 3 tamaño, 4 opacidad, 5 lienzo)
    pub dedo: Option<(f32, f32)>, pub arrastre: u8,
}
impl Arte { fn color(&self) -> [f32; 3] { hsv(self.hsv[0], self.hsv[1], self.hsv[2]) } }

/// dónde va todo
pub struct Geo { pub sc: f32, pub lx: f32, pub ly: f32, pub lw: f32, pub lh: f32, pub pal: [f32; 4], pub her: [f32; 4], pub abajo: f32 }
pub fn geo(wf: f32, hf: f32) -> Geo {
    let sc = (wf * 0.56 / CW as f32).min(hf * 0.7 / CH as f32); let (lw, lh) = (sc * CW as f32, sc * CH as f32); let lx = (wf - lw) / 2.0; let ly = hf * 0.14;
    let g = hf * 0.03; let pw = (lx - 2.0 * g).min(hf * 0.4).max(60.0);
    Geo { sc, lx, ly, lw, lh, pal: [lx - g - pw, ly, pw, lh], her: [lx + lw + g, ly, pw, lh], abajo: ly + lh + hf * 0.035 }
}
/// el panel del color: el cuadrado de saturación y brillo, la barra de tono, el nombre de la paleta, 12 colores y los dos deslizadores
struct GeoPal { sv: [f32; 4], tono: [f32; 4], sel: [f32; 4], cols: Vec<[f32; 4]>, tam: [f32; 4], opa: [f32; 4] }
fn geo_pal(r: [f32; 4]) -> GeoPal {
    let m = r[2] * 0.08; let iw = r[2] - 2.0 * m; let lado = iw.min(r[3] * 0.38); let mut y = r[1] + r[3] * 0.05;
    let sv = [r[0] + (r[2] - lado) / 2.0, y, lado, lado]; y += lado + r[3] * 0.025;
    let tono = [r[0] + m, y, iw, r[3] * 0.045]; y += r[3] * 0.07;
    let sel = [r[0] + m, y, iw, r[3] * 0.055]; y += r[3] * 0.07;
    let cw = iw / 6.0; let ch = cw.min(r[3] * 0.07); let cols = (0..12).map(|k| [r[0] + m + (k % 6) as f32 * cw, y + (k / 6) as f32 * ch, cw, ch]).collect(); y += ch * 2.0 + r[3] * 0.07;
    let tam = [r[0] + m, y, iw, r[3] * 0.035]; y += r[3] * 0.1;
    let opa = [r[0] + m, y, iw, r[3] * 0.035];
    GeoPal { sv, tono, sel, cols, tam, opa }
}
/// los 14 botones de las herramientas (2 × 7)
fn geo_her(r: [f32; 4]) -> Vec<[f32; 4]> {
    let (bw, bh) = (r[2] * 0.44, r[3] * 0.88 / 7.0); let g = r[2] * 0.04;
    (0..14).map(|k| [r[0] + g + (k % 2) as f32 * (bw + g * 2.0), r[1] + r[3] * 0.07 + (k / 2) as f32 * bh, bw, bh * 0.84]).collect()
}
fn geo_abajo(wf: f32, hf: f32, y: f32) -> Vec<[f32; 4]> { let h = (hf * 0.07).max(36.0); let w = h * 3.6; let g = w * 0.07; let x0 = (wf - (w * 2.0 + g)) / 2.0; (0..2).map(|k| [x0 + k as f32 * (w + g), y, w, h]).collect() }
fn val_tam(t: f32) -> f32 { 1.0 + t.clamp(0.0, 1.0).powi(2) * 39.0 }
fn t_tam(v: f32) -> f32 { ((v - 1.0) / 39.0).max(0.0).sqrt() }

impl Juego {
    fn arte_listo_para_pintar(&self) -> bool { !self.zs.comp.as_ref().map(|c| c.t >= super::zsocial_juego::PINTA).unwrap_or(false) }
    fn arte_ini(&mut self) { let a = &mut self.zs.arte; if !a.listo { a.listo = true; a.tam = 5.0; a.opa = 1.0; a.hsv = [0.0, 0.0, 0.1]; } }
    fn arte_foto(&mut self, k: usize) { let p = self.zs.lienzos[k].px.clone(); let a = &mut self.zs.arte; a.deshacer.push(p); if a.deshacer.len() > 12 { a.deshacer.remove(0); } a.rehacer.clear(); }
    fn arte_marcar(&mut self, k: usize) { let l = &mut self.zs.lienzos[k]; l.sucio = true; l.cambio = true; l.vacio = false; }
    /// (cada cuadro) mandar los tramos del trazo y, cada tanto, la foto chica
    pub(super) fn arte_paso(&mut self, dt: f32) {
        let Some(k) = self.zs.mio else { self.zs.arte.pend.clear(); return };
        self.arte_ini(); let a = &mut self.zs.arte; a.env_p -= dt; a.env_s -= dt;
        if a.pend.len() > 1 && (a.env_p <= 0.0 || a.pend.len() > 40) { self.arte_mandar(k); }
        if self.zs.arte.env_s <= 0.0 && self.zs.lienzos[k].cambio && self.zs.arte.pos.is_none() { self.arte_foto_red(k, false); }
    }
    fn arte_mandar(&mut self, k: usize) {
        let a = &mut self.zs.arte; a.env_p = 0.1; let Some(&ult) = a.pend.last() else { return }; let p = cifrar_puntos(&a.pend); let ini = a.pend_ini; a.pend_ini = false; a.pend = vec![ult];
        let (b, c, r, o, s) = (a.pin, hex(a.color()), (a.tam * 4.0).round(), (a.opa * 100.0).round(), a.sim);
        self.zs.lienzos[k].n += 1; let n = self.zs.lienzos[k].n;
        self.zs_publicar(serde_json::json!({"k": "zst", "e": k, "b": b, "c": c, "r": r, "o": o, "s": s, "i": ini, "p": p, "n": n}));
    }
    fn arte_foto_red(&mut self, k: usize, forzar: bool) {
        self.zs.arte.env_s = 6.0; self.zs.lienzos[k].cambio = false; let p = foto_chica(&self.zs.lienzos[k].px); let n = self.zs.lienzos[k].n;
        self.zs_publicar(serde_json::json!({"k": "zsl", "e": k, "f": forzar, "n": n, "q": p}));
    }
    /// lo que llega de otro pintor (true si era de la pintura)
    pub(super) fn arte_hecho(&mut self, k: &str, d: &serde_json::Value) -> bool {
        if !matches!(k, "zst" | "zsb" | "zsl") { return false; }
        let e = d["e"].as_u64().unwrap_or(99) as usize; if e >= 8 || self.zs.mio == Some(e) || self.zs.lienzos.len() != 8 { return true; }
        let l = &mut self.zs.lienzos[e];
        match k {
            "zst" => { let pts = leer_puntos(d["p"].as_str().unwrap_or("")); let c = de_hex(d["c"].as_str().unwrap_or("000000")); let r = d["r"].as_f64().unwrap_or(20.0) as f32 / 4.0;
                let o = d["o"].as_f64().unwrap_or(100.0) as f32 / 100.0; let b = d["b"].as_u64().unwrap_or(0) as usize; let s = d["s"].as_bool().unwrap_or(false);
                if d["i"].as_bool().unwrap_or(false) { l.resto_red = 0.0; } let mut resto = l.resto_red;
                if pts.len() == 1 { tramo(&mut l.px, pts[0], pts[0], r, c, o, b, &mut resto, s); } for w in pts.windows(2) { tramo(&mut l.px, w[0], w[1], r, c, o, b, &mut resto, s); }
                l.resto_red = resto; l.n += 1; l.sucio = true; l.vacio = false; }
            "zsb" => { let (x, y) = (d["x"].as_u64().unwrap_or(0) as usize, d["y"].as_u64().unwrap_or(0) as usize); let c = de_hex(d["c"].as_str().unwrap_or("000000"));
                if x < CW && y < CH { balde(&mut l.px, x, y, c); if d["s"].as_bool().unwrap_or(false) { balde(&mut l.px, CW - 1 - x, y, c); } } l.n += 1; l.sucio = true; l.vacio = false; }
            _ => { let n = d["n"].as_u64().unwrap_or(0) as u32;
                if d["f"].as_bool().unwrap_or(false) || n != l.n { if let Some(q) = d["q"].as_str() { if poner_foto_chica(&mut l.px, q) { l.n = n; l.sucio = true; l.vacio = l.px.chunks(4).all(|p| p[0] > 250 && p[1] > 250 && p[2] > 250); } } } }
        }
        true
    }
    /// tocar en el caballete: true si lo tomó
    pub(super) fn arte_toque(&mut self, k: usize, x: f32, y: f32, w: f32, h: f32) -> bool {
        self.arte_ini(); let g = geo(w, h); let dentro = |r: &[f32; 4]| x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
        if x >= g.lx && x < g.lx + g.lw && y >= g.ly && y < g.ly + g.lh { if self.arte_listo_para_pintar() { self.zs.pintando = true; self.zs.arte.arrastre = 5; self.arte_pintar(k, x, y, true); } return true; }
        let gp = geo_pal(g.pal);
        for (n, r) in [(1u8, gp.sv), (2, gp.tono), (3, gp.tam), (4, gp.opa)] { let rr = [r[0] - 6.0, r[1] - 10.0, r[2] + 12.0, r[3] + 20.0]; if dentro(&rr) { self.zs.pintando = true; self.zs.arte.arrastre = n; self.arte_arrastrar(x, y, w, h); return true; } }
        if dentro(&gp.sel) { let p = &mut self.zs.arte.paleta; *p = if x < gp.sel[0] + gp.sel[2] / 2.0 { (*p + 4) % 5 } else { (*p + 1) % 5 }; self.son_nav("clic", Some("clic")); return true; }
        for (i, r) in gp.cols.iter().enumerate() { if dentro(r) { let c = COLORES[self.zs.arte.paleta as usize * 12 + i]; self.zs.arte.hsv = a_hsv(c); if self.zs.arte.pin >= 6 { self.zs.arte.pin = 0; } self.son_nav("clic", Some("clic")); return true; } }
        for (i, r) in geo_her(g.her).iter().enumerate() { if !dentro(r) { continue; } self.son_nav("clic", Some("clic"));
            match i {
                0..=8 => self.zs.arte.pin = i as u8,
                9 => { self.zs.arte.sim = !self.zs.arte.sim; self.avisar(if self.zs.arte.sim { "Simetría: lo que pintás se copia del otro lado".into() } else { "Simetría apagada".into() }); }
                10 => if let Some(p) = self.zs.arte.deshacer.pop() { let ant = std::mem::replace(&mut self.zs.lienzos[k].px, p); self.zs.arte.rehacer.push(ant); self.arte_marcar(k); self.arte_foto_red(k, true); },
                11 => if let Some(p) = self.zs.arte.rehacer.pop() { let ant = std::mem::replace(&mut self.zs.lienzos[k].px, p); self.zs.arte.deshacer.push(ant); self.arte_marcar(k); self.arte_foto_red(k, true); },
                12 => { self.arte_foto(k); self.zs.lienzos[k].px.iter_mut().for_each(|p| *p = 255); self.arte_marcar(k); self.zs.lienzos[k].vacio = true; self.arte_foto_red(k, true); }
                _ => { if self.arte_listo_para_pintar() { self.arte_foto(k); let c = self.zs.arte.color().map(|v| (v * 255.0) as u8); for p in self.zs.lienzos[k].px.chunks_mut(4) { p[0] = c[0]; p[1] = c[1]; p[2] = c[2]; } self.arte_marcar(k); self.arte_foto_red(k, true); } }
            }
            return true; }
        false
    }
    /// arrastrar un control del panel de color
    fn arte_arrastrar(&mut self, x: f32, y: f32, w: f32, h: f32) {
        let gp = geo_pal(geo(w, h).pal); let a = &mut self.zs.arte; let fx = |r: [f32; 4]| ((x - r[0]) / r[2]).clamp(0.0, 1.0);
        match a.arrastre { 1 => { a.hsv[1] = fx(gp.sv); a.hsv[2] = 1.0 - ((y - gp.sv[1]) / gp.sv[3]).clamp(0.0, 1.0); }
            2 => a.hsv[0] = fx(gp.tono).min(0.999), 3 => a.tam = val_tam(fx(gp.tam)), 4 => a.opa = fx(gp.opa).max(0.05), _ => {} }
        if a.pin >= 6 && matches!(a.arrastre, 1 | 2) { a.pin = 0; }
    }
    pub(super) fn arte_mueve(&mut self, k: usize, x: f32, y: f32) -> bool {
        match self.zs.arte.arrastre { 5 => { self.arte_pintar(k, x, y, false); true } 1..=4 => { let (w, h) = self.zs.wh; self.arte_arrastrar(x, y, w, h); true } _ => false }
    }
    /// pintar: el estabilizador sigue al dedo a la mitad del camino y de ahí sale el tramo
    pub(super) fn arte_pintar(&mut self, k: usize, x: f32, y: f32, nuevo: bool) {
        let (w, h) = self.zs.wh; let g = geo(w, h); let (fx, fy) = ((x - g.lx) / g.sc, (y - g.ly) / g.sc); self.zs.arte.dedo = Some((x, y));
        if !self.arte_listo_para_pintar() { return; }
        match self.zs.arte.pin {
            7 => { if !nuevo { return; } let (xi, yi) = (fx.clamp(0.0, CW as f32 - 1.0) as usize, fy.clamp(0.0, CH as f32 - 1.0) as usize); self.arte_foto(k); let c = self.zs.arte.color(); let s = self.zs.arte.sim;
                balde(&mut self.zs.lienzos[k].px, xi, yi, c); if s { balde(&mut self.zs.lienzos[k].px, CW - 1 - xi, yi, c); } self.arte_marcar(k); self.zs.lienzos[k].n += 1; let n = self.zs.lienzos[k].n;
                self.zs_publicar(serde_json::json!({"k": "zsb", "e": k, "x": xi, "y": yi, "c": hex(c), "s": s, "n": n})); }
            8 => { if !nuevo { return; } let (xi, yi) = (fx.clamp(0.0, CW as f32 - 1.0) as usize, fy.clamp(0.0, CH as f32 - 1.0) as usize); let i = (yi * CW + xi) * 4; let p = &self.zs.lienzos[k].px;
                let c = [p[i] as f32 / 255.0, p[i + 1] as f32 / 255.0, p[i + 2] as f32 / 255.0]; self.zs.arte.hsv = a_hsv(c); self.zs.arte.pin = 0; }
            pin => {
                if nuevo { self.arte_foto(k); let a = &mut self.zs.arte; a.pos = Some((fx, fy)); a.resto = 0.0; a.pend = vec![(fx, fy)]; a.pend_ini = true; }
                let a = &self.zs.arte; let Some(s0) = a.pos else { return }; let s1 = if nuevo { s0 } else { (s0.0 + (fx - s0.0) * 0.55, s0.1 + (fy - s0.1) * 0.55) };
                let (r, c, o, sim) = (a.tam, a.color(), a.opa, a.sim); let mut resto = a.resto;
                tramo(&mut self.zs.lienzos[k].px, s0, s1, r, c, o, pin as usize, &mut resto, sim);
                let a = &mut self.zs.arte; a.resto = resto; a.pos = Some(s1); if !nuevo { a.pend.push(s1); }
                self.arte_marcar(k);
            }
        }
    }
    pub(super) fn arte_suelta(&mut self) {
        if let (Some(k), Some(_)) = (self.zs.mio, self.zs.arte.pos) { if self.zs.arte.pend.len() == 1 && self.zs.arte.pend_ini { let p = self.zs.arte.pend[0]; self.zs.arte.pend.push(p); } if self.zs.arte.pend.len() > 1 { self.arte_mandar(k); } self.zs.arte.env_s = 2.0; }
        let a = &mut self.zs.arte; a.pos = None; a.dedo = None; a.arrastre = 0; a.pend.clear();
    }

    /// (cada cuadro, con el motor) subir los lienzos que cambiaron y ponerlos en los caballetes
    pub(crate) fn arte_pantallas(&mut self, m: &mut crate::motor::Motor3d, v: &mut Vec<jxmotor::escena::Pantalla>) {
        if !self.en_lobby() || self.zs.lienzos.len() != 8 { return; }
        let t = self.zs.t; let yo = self.jug.pos; let mio = self.zs.mio;
        for k in 0..8 {
            let (cu, cv) = super::zsocial_juego::caballete(k); let c = lm::zona_a_mundo(2, cu, cv, 0.0); let cerca = (c[0] - yo[0]).powi(2) + (c[2] - yo[2]).powi(2) < 50.0 * 50.0;
            if !cerca && mio != Some(k) { continue; }
            let l = &mut self.zs.lienzos[k];
            if l.sucio && t - l.t_sub >= if mio == Some(k) { 0.05 } else { 0.25 } { l.sucio = false; l.t_sub = t; l.subido = subir_tex(m, tex_lienzo(k), CW as u32, CH as u32, l.px.clone()) || l.subido; }
            let tex = m.tex_nombre(tex_lienzo(k)); if tex == 0 || !cerca { continue; }
            let p = |u: f32, y: f32| lm::zona_a_mundo(2, u, cv - 0.035, y);
            v.push(jxmotor::escena::Pantalla { esq: [p(cu + 0.8, 0.9), p(cu - 0.8, 0.9), p(cu - 0.8, 2.0), p(cu + 0.8, 2.0)], tex, externa: false });
        }
    }
    /// (el HUD) el lienzo con su textura y, encima, el círculo del pincel
    pub(crate) fn arte_tandas(&self, l: &Letras, wf: f32, hf: f32) -> Vec<(i64, Vec<f32>)> {
        let Some(k) = self.zs.mio else { return vec![] }; if !self.en_lobby() || self.zs.instr.is_some() || !self.zs.lienzos.get(k).is_some_and(|l| l.subido) { return vec![]; }
        let g = geo(wf, hf); let (x, y, w, h) = (g.lx, g.ly, g.lw, g.lh);
        let ps = [(x, y, 0.0, 0.0), (x + w, y, 1.0, 0.0), (x + w, y + h, 1.0, 1.0), (x, y + h, 0.0, 1.0)]; let mut q = vec![];
        for i in [0, 1, 2, 0, 2, 3] { let (a, b, c, d) = ps[i]; q.extend_from_slice(&[a, b, c, d, 1.0, 1.0, 1.0, 1.0]); }
        let mut u = vec![]; let a = &self.zs.arte;
        if a.sim { let xm = x + w / 2.0; let mut yy = y; while yy < y + h { l.rect(&mut u, xm - 1.0, yy, 2.0, 8.0, [0.2, 0.6, 1.0, 0.7]); yy += 16.0; } }
        if let Some((cx, cy)) = a.dedo { if a.arrastre == 5 { let r = (a.tam * PIN[a.pin.min(6) as usize][5] * g.sc).max(3.0); l.anillo(&mut u, cx, cy, r + 1.5, [0.0, 0.0, 0.0, 0.55]); l.anillo(&mut u, cx, cy, r, [1.0, 1.0, 1.0, 0.9]); } }
        vec![(tex_lienzo(k), q), (TEX_LETRAS, u)]
    }
    /// el caballete en la pantalla: el marco de madera, el panel del color y el de las herramientas
    pub(super) fn arte_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, _k: usize) {
        let g = geo(wf, hf); let t = self.zs.t; let a = &self.zs.arte; let bl = [1.0, 1.0, 1.0, 1.0]; let oro = [1.0, 0.85, 0.3, 1.0];
        let m = g.sc * 4.0; l.caja(u, g.lx - m + 4.0, g.ly - m + 7.0, g.lw + 2.0 * m, g.lh + 2.0 * m, m * 0.6, [0.0, 0.02, 0.08, 0.35]);
        l.caja(u, g.lx - m, g.ly - m, g.lw + 2.0 * m, g.lh + 2.0 * m, m * 0.6, [0.42, 0.25, 0.12, 1.0]);
        for v in 0..6 { let yy = g.ly - m + (g.lh + 2.0 * m) * (v as f32 + 0.5) / 6.0; l.rect(u, g.lx - m * 0.9, yy, g.lw + m * 1.8, 1.5, [0.3, 0.16, 0.07, 0.35]); }
        l.caja(u, g.lx - m * 0.35, g.ly - m * 0.35, g.lw + m * 0.7, g.lh + m * 0.7, m * 0.25, [0.95, 0.78, 0.35, 1.0]); l.rect(u, g.lx, g.ly, g.lw, g.lh, [1.0; 4]);
        // —— el color ——
        adornos::cartel(l, u, g.pal[0], g.pal[1], g.pal[2], g.pal[3], t, [0.1, 0.28, 0.55], 1.0);
        let gp = geo_pal(g.pal); let n = 10;
        let sv = gp.sv; l.caja(u, sv[0] - 3.0, sv[1] - 3.0, sv[2] + 6.0, sv[3] + 6.0, 4.0, [0.02, 0.05, 0.14, 1.0]);
        for j in 0..n { for i in 0..n { let c = |s: f32, v: f32| { let k = hsv(a.hsv[0], s, v); [k[0], k[1], k[2], 1.0] }; let (s0, s1, v0, v1) = (i as f32 / n as f32, (i + 1) as f32 / n as f32, 1.0 - j as f32 / n as f32, 1.0 - (j + 1) as f32 / n as f32);
            l.rect4(u, sv[0] + sv[2] * s0, sv[1] + sv[3] * j as f32 / n as f32, sv[2] / n as f32 + 0.5, sv[3] / n as f32 + 0.5, [c(s0, v0), c(s1, v0), c(s1, v1), c(s0, v1)]); } }
        let (mx, my) = (sv[0] + sv[2] * a.hsv[1], sv[1] + sv[3] * (1.0 - a.hsv[2])); l.anillo(u, mx, my, 9.0, [0.0, 0.0, 0.0, 0.8]); l.anillo(u, mx, my, 7.5, bl);
        let tb = gp.tono; l.caja(u, tb[0] - 3.0, tb[1] - 3.0, tb[2] + 6.0, tb[3] + 6.0, tb[3] * 0.5, [0.02, 0.05, 0.14, 1.0]);
        for i in 0..12 { let (h0, h1) = (i as f32 / 12.0, (i + 1) as f32 / 12.0); let (c0, c1) = (hsv(h0, 1.0, 1.0), hsv(h1, 1.0, 1.0)); let (c0, c1) = ([c0[0], c0[1], c0[2], 1.0], [c1[0], c1[1], c1[2], 1.0]);
            l.rect4(u, tb[0] + tb[2] * h0, tb[1], tb[2] / 12.0 + 0.5, tb[3], [c0, c1, c1, c0]); }
        let hx = tb[0] + tb[2] * a.hsv[0]; l.caja(u, hx - 4.0, tb[1] - 5.0, 8.0, tb[3] + 10.0, 3.0, [0.02, 0.05, 0.14, 1.0]); l.caja(u, hx - 2.0, tb[1] - 3.0, 4.0, tb[3] + 6.0, 2.0, bl);
        let s = gp.sel; let ft = s[3] * 0.62; l.caja(u, s[0], s[1], s[2], s[3], s[3] * 0.4, [0.03, 0.1, 0.25, 0.85]);
        adornos::titulo(l, u, s[0] + s[2] / 2.0, s[1] + (s[3] - ft) / 2.0, ft, bl, PALETAS[a.paleta as usize % 5]);
        for (tx, xx) in [("<", s[0] + s[3] * 0.5), (">", s[0] + s[2] - s[3] * 0.5)] { adornos::titulo(l, u, xx, s[1] + (s[3] - ft) / 2.0, ft, oro, tx); }
        let cur = a.color();
        for (i, r) in gp.cols.iter().enumerate() { let c = COLORES[a.paleta as usize * 12 + i]; let (cx, cy) = (r[0] + r[2] / 2.0, r[1] + r[3] / 2.0); let rad = r[2].min(r[3]) * 0.4;
            if (0..3).all(|q| (c[q] - cur[q]).abs() < 0.02) { l.disco(u, cx, cy, rad * 1.3, oro); }
            l.disco(u, cx, cy + rad * 0.12, rad * 1.05, [0.0, 0.03, 0.1, 0.45]); l.disco(u, cx, cy, rad, [c[0], c[1], c[2], 1.0]); l.disco(u, cx - rad * 0.3, cy - rad * 0.32, rad * 0.26, [1.0, 1.0, 1.0, 0.4]); }
        for (r, v, tx) in [(gp.tam, t_tam(a.tam), format!("Tamaño {:.0}", a.tam)), (gp.opa, a.opa, format!("Opacidad {:.0}%", a.opa * 100.0))] {
            let ft = r[3] * 1.05; adornos::sub(l, u, r[0] + r[2] / 2.0, r[1] - ft * 1.45, ft, bl, &tx);
            l.caja(u, r[0], r[1], r[2], r[3], r[3] * 0.5, [0.02, 0.05, 0.14, 0.9]); l.caja(u, r[0], r[1], r[2] * v, r[3], r[3] * 0.5, [0.3, 0.75, 1.0, 1.0]);
            let kx = r[0] + r[2] * v; l.disco(u, kx, r[1] + r[3] / 2.0, r[3] * 1.05, [0.02, 0.05, 0.14, 1.0]); l.disco(u, kx, r[1] + r[3] / 2.0, r[3] * 0.85, bl); }
        // (el color de ahora, en la esquina del lienzo)
        let (px, py) = (g.lx + g.lw - 18.0, g.ly - 6.0); l.disco(u, px, py, 17.0, [0.02, 0.05, 0.14, 1.0]); l.disco(u, px, py, 14.0, [cur[0], cur[1], cur[2], 1.0]);
        // —— las herramientas ——
        adornos::cartel(l, u, g.her[0], g.her[1], g.her[2], g.her[3], t, [0.1, 0.28, 0.55], 1.0);
        let nombres = ["Pluma", "Lápiz", "Aerógrafo", "Marcador", "Crayón", "Acuarela", "Goma", "Balde", "Gotero", "Simetría", "Deshacer", "Rehacer", "Limpiar", "Fondo"];
        for (i, r) in geo_her(g.her).iter().enumerate() {
            let on = (i < 9 && a.pin == i as u8) || (i == 9 && a.sim); let apagado = (i == 10 && a.deshacer.is_empty()) || (i == 11 && a.rehacer.is_empty());
            let col = if on { [0.95, 0.65, 0.1, 1.0] } else if apagado { [0.35, 0.37, 0.42, 0.85] } else { match i { 0..=6 => [0.16, 0.45, 0.8, 0.96], 7..=9 => [0.45, 0.3, 0.75, 0.96], 10 | 11 => [0.2, 0.55, 0.45, 0.96], _ => [0.55, 0.25, 0.25, 0.96] } };
            adornos::boton(l, u, *r, nombres[i], col);
        }
    }
    /// la fila de abajo (Competir y Listo): sus lugares
    pub(super) fn arte_abajo(&self, wf: f32, hf: f32) -> Option<Vec<[f32; 4]>> { Some(geo_abajo(wf, hf, geo(wf, hf).abajo)) }
    /// (las fotos de prueba) pinturas hechas con los mismos pinceles
    pub fn arte_prueba(&mut self) {
        self.arte_ini();
        let pinta = |px: &mut Vec<u8>, pts: &[(f32, f32)], r: f32, c: [f32; 3], o: f32, b: usize| { let mut s = 0.0; if pts.len() == 1 { tramo(px, pts[0], pts[0], r, c, o, b, &mut s, false); } for w in pts.windows(2) { tramo(px, w[0], w[1], r, c, o, b, &mut s, false); } };
        for k in 0..4 { let l = &mut self.zs.lienzos[k]; l.vacio = false; l.sucio = true; let px = &mut l.px;
            match k {
                0 => { for y in 0..CH { let t = y as f32 / CH as f32; let c = [0.05 + 0.25 * t, 0.08 + 0.2 * t, 0.25 + 0.3 * t]; for x in 0..CW { let i = (y * CW + x) * 4; for q in 0..3 { px[i + q] = (c[q] * 255.0) as u8; } } }
                    for j in 0..5 { let y = 40.0 + j as f32 * 12.0; pinta(px, &[(0.0, y), (80.0, y - 15.0), (160.0, y + 5.0), (240.0, y - 10.0), (320.0, y)], 14.0, [0.3, 1.0, 0.6], 0.5, 2); }
                    pinta(px, &[(0.0, 200.0), (100.0, 185.0), (220.0, 195.0), (320.0, 182.0)], 30.0, [0.95, 0.97, 1.0], 1.0, 2);
                    for j in 0..14 { let y = 60.0 + j as f32 * 9.0; let a = (j as f32 + 1.0) * 5.0; pinta(px, &[(160.0 - a, y), (160.0 + a, y)], 6.0, [0.08 + 0.01 * j as f32, 0.45, 0.2], 1.0, 0); }
                    pinta(px, &[(160.0, 192.0), (160.0, 205.0)], 8.0, [0.4, 0.24, 0.1], 1.0, 0); pinta(px, &[(160.0, 52.0)], 9.0, [1.0, 0.85, 0.2], 1.0, 0); pinta(px, &[(160.0, 52.0)], 9.0, [1.0, 0.95, 0.5], 0.7, 2);
                    for (x, y, c) in [(145.0, 90.0, [0.9, 0.1, 0.1]), (175.0, 110.0, [0.2, 0.6, 1.0]), (140.0, 140.0, [1.0, 0.8, 0.1]), (185.0, 150.0, [0.9, 0.1, 0.1]), (160.0, 170.0, [0.2, 0.6, 1.0])] { pinta(px, &[(x, y)], 4.0, c, 1.0, 0); }
                    for i in 0..40 { let (x, y) = (grano(i, 3) * 320.0, grano(i, 7) * 150.0); pinta(px, &[(x, y)], 1.2, [1.0; 3], 1.0, 0); } }
                1 => { for y in 0..CH { let t = y as f32 / 120.0; let c = if y < 120 { [1.0, 0.55 + 0.3 * t, 0.35 + 0.3 * t] } else { [0.1, 0.35, 0.6] }; for x in 0..CW { let i = (y * CW + x) * 4; for q in 0..3 { px[i + q] = (c[q].min(1.0) * 255.0) as u8; } } }
                    pinta(px, &[(160.0, 110.0)], 26.0, [1.0, 0.9, 0.4], 1.0, 0); for j in 0..8 { let y = 130.0 + j as f32 * 11.0; pinta(px, &[(40.0 + j as f32 * 8.0, y), (280.0 - j as f32 * 6.0, y + 3.0)], 3.0, [0.9, 0.95, 1.0], 0.5, 5); }
                    pinta(px, &[(30.0, 60.0), (60.0, 52.0), (90.0, 60.0)], 2.0, [0.15, 0.1, 0.2], 1.0, 1); pinta(px, &[(220.0, 40.0), (240.0, 34.0), (260.0, 40.0)], 2.0, [0.15, 0.1, 0.2], 1.0, 1); }
                2 => { for i in 0..60 { let a = i as f32 / 60.0 * std::f32::consts::TAU; let (x, y) = (16.0 * a.sin().powi(3), -(13.0 * a.cos() - 5.0 * (2.0 * a).cos() - 2.0 * (3.0 * a).cos() - (4.0 * a).cos()));
                        pinta(px, &[(160.0, 105.0), (160.0 + x * 5.5, 105.0 + y * 5.5)], 9.0, [1.0, 0.25, 0.5], 0.5, 3); }
                    pinta(px, &[(120.0, 70.0), (130.0, 62.0)], 6.0, [1.0, 1.0, 1.0], 0.8, 0); for i in 0..10 { let a = i as f32 * 0.63; pinta(px, &[(160.0 + a.cos() * 120.0, 105.0 + a.sin() * 80.0)], 5.0, [1.0, 0.85, 0.2], 0.9, 4); } }
                _ => { for (j, c) in [[0.95, 0.2, 0.2], [1.0, 0.6, 0.1], [1.0, 0.9, 0.2], [0.3, 0.8, 0.3], [0.2, 0.5, 1.0], [0.6, 0.3, 0.9]].iter().enumerate() {
                        let pts: Vec<(f32, f32)> = (0..=40).map(|i| { let a = std::f32::consts::PI * (1.0 - i as f32 / 40.0); (160.0 + a.cos() * (120.0 - j as f32 * 12.0), 190.0 - a.sin() * (120.0 - j as f32 * 12.0)) }).collect(); pinta(px, &pts, 6.0, *c, 1.0, 4); }
                    pinta(px, &[(20.0, 200.0), (300.0, 200.0)], 14.0, [0.4, 0.75, 0.3], 1.0, 4); pinta(px, &[(60.0, 40.0), (90.0, 38.0), (110.0, 46.0)], 12.0, [0.98, 0.98, 1.0], 0.9, 2); }
            } }
        self.zs.arte.hsv = [0.97, 0.75, 0.95]; self.zs.arte.tam = 9.0; self.zs.arte.pin = 0;
    }
}
