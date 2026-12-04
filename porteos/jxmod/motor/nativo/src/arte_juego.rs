//! La Casa de arte de verdad (como ibisPaint, en chico): un lienzo grande de 40 × 28 en el medio de la pantalla, a la
//! izquierda 5 paletas de 12 colores (Básicos, Navidad, Pastel, Neón y Tierra) y a la derecha las herramientas: pincel,
//! aerógrafo, goma, balde, gotero, simetría, 4 tamaños, deshacer y rehacer, y 7 efectos para el dibujo entero (contorno,
//! sombra, fondo degradé con tramado, nieve, brillos, espejo y arcoíris). Los trazos se unen aunque el dedo vaya rápido.
//! Por la red: «zsp» lo pintado en tandas (3 letras por píxel) y «zsl» el lienzo entero (una letra por píxel).
use super::*;
pub use jxjuego::vista::ARTE as COLORES;
use super::zsocial_juego::{LW, LH};

const B64: &[u8; 64] = b"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
fn b64(c: u8) -> u8 { match c { b'0'..=b'9' => c - b'0', b'A'..=b'Z' => c - b'A' + 10, b'a'..=b'z' => c - b'a' + 36, b'-' => 62, b'_' => 63, _ => 0 } }
/// el lienzo entero en letras (una por píxel)
pub fn cifrar(px: &[u8]) -> String { px.iter().map(|&c| B64[(c & 63) as usize] as char).collect() }
pub fn descifrar(s: &str) -> Option<Vec<u8>> { (s.len() == LW * LH).then(|| s.bytes().map(|c| b64(c).min(60)).collect()) }
/// lo pintado: píxel (2 letras) y color (1)
pub fn cifrar_cambios(v: &[(u16, u8)]) -> String { let mut s = String::new(); for &(i, c) in v { s.push(B64[(i >> 6) as usize & 63] as char); s.push(B64[i as usize & 63] as char); s.push(B64[(c & 63) as usize] as char); } s }
pub fn aplicar_cambios(px: &mut [u8], s: &str) { for t in s.as_bytes().chunks(3) { if t.len() < 3 { break; } let i = (b64(t[0]) as usize) << 6 | b64(t[1]) as usize; if i < px.len() { px[i] = b64(t[2]).min(60); } } }

pub const PALETAS: [&str; 5] = ["Básicos", "Navidad", "Pastel", "Neón", "Tierra"];
const HERR: [&str; 5] = ["Pincel", "Aerógrafo", "Goma", "Balde", "Gotero"];
const TAMS: [f32; 4] = [0.5, 1.15, 1.8, 2.7];
const EFECTOS: [&str; 7] = ["Contorno", "Sombra", "Degradé", "Nieve", "Brillos", "Espejo", "Arcoíris"];
const BAYER: [[f32; 4]; 4] = [[0.0, 8.0, 2.0, 10.0], [12.0, 4.0, 14.0, 6.0], [3.0, 11.0, 1.0, 9.0], [15.0, 7.0, 13.0, 5.0]];

/// las herramientas de mi caballete
#[derive(Default)]
pub struct Arte {
    pub herr: u8, pub tam: u8, pub sim: bool, pub paleta: u8, pub efectos: bool,
    deshacer: Vec<Vec<u8>>, rehacer: Vec<Vec<u8>>, ult: Option<(f32, f32)>, pub pend: Vec<(u16, u8)>, env_p: f32, sem: u32,
    /// dónde está el dedo (para el círculo del pincel)
    pub dedo: Option<(f32, f32)>,
}

fn hs(k: usize, s: u32) -> f32 { let mut h = (k as u32).wrapping_mul(2654435761) ^ s.wrapping_mul(40503); h ^= h >> 15; h = h.wrapping_mul(2246822519); h ^= h >> 13; (h & 0xffff) as f32 / 65536.0 }
/// el color de los 60 más parecido a `c`
fn cercano(c: [f32; 3], menos: u8) -> u8 {
    (1..=60u8).filter(|&k| k != menos).min_by(|&a, &b| { let d = |k: u8| { let x = COLORES[k as usize - 1]; (x[0] - c[0]).powi(2) + (x[1] - c[1]).powi(2) + (x[2] - c[2]).powi(2) }; d(a).partial_cmp(&d(b)).unwrap() }).unwrap_or(1)
}
/// el fondo: los colores que llenan buena parte del borde (con el degradé tramado son dos o tres) y el vacío; los efectos
/// no los toman como dibujo
fn fondo(px: &[u8]) -> Vec<u8> {
    let mut n = [0u32; 61]; for x in 0..LW { n[px[x] as usize] += 1; n[px[(LH - 1) * LW + x] as usize] += 1; } for y in 0..LH { n[px[y * LW] as usize] += 1; n[px[y * LW + LW - 1] as usize] += 1; }
    let tot = (2 * (LW + LH)) as f32; let mut v: Vec<u8> = (1..61u8).filter(|&k| n[k as usize] as f32 / tot >= 0.12).collect(); v.push(0); v
}
/// un toque redondo del pincel en (cx, cy) de radio r
fn sello(px: &mut [u8], cx: f32, cy: f32, r: f32, c: u8, out: &mut Vec<(u16, u8)>) {
    let (x0, x1) = ((cx - r).floor().max(0.0) as i32, (cx + r).floor().min(LW as f32 - 1.0) as i32); let (y0, y1) = ((cy - r).floor().max(0.0) as i32, (cy + r).floor().min(LH as f32 - 1.0) as i32);
    for y in y0..=y1 { for x in x0..=x1 { let (dx, dy) = (x as f32 + 0.5 - cx, y as f32 + 0.5 - cy); if dx * dx + dy * dy <= r * r + 0.25 { let i = y as usize * LW + x as usize; if px[i] != c { px[i] = c; out.push((i as u16, c)); } } } }
}
fn balde(px: &mut [u8], x: usize, y: usize, c: u8, out: &mut Vec<(u16, u8)>) {
    let viejo = px[y * LW + x]; if viejo == c { return; } let mut pila = vec![(x, y)];
    while let Some((x, y)) = pila.pop() { let i = y * LW + x; if px[i] != viejo { continue; } px[i] = c; out.push((i as u16, c));
        if x > 0 { pila.push((x - 1, y)); } if x + 1 < LW { pila.push((x + 1, y)); } if y > 0 { pila.push((x, y - 1)); } if y + 1 < LH { pila.push((x, y + 1)); } }
}
/// los efectos para todo el dibujo (`c`: el color elegido)
pub fn efecto(px: &mut Vec<u8>, e: usize, c: u8, sem: u32) {
    let f = fondo(px); let v = px.clone(); let es = |x: i32, y: i32| x >= 0 && y >= 0 && (x as usize) < LW && (y as usize) < LH && !f.contains(&v[y as usize * LW + x as usize]);
    match e {
        0 => { let negro = if c == 12 || c == 24 { c } else { 12 }; // contorno: un borde oscuro alrededor de lo dibujado
            for y in 0..LH as i32 { for x in 0..LW as i32 { if !es(x, y) && [(1, 0), (-1, 0), (0, 1), (0, -1)].iter().any(|(a, b)| es(x + a, y + b) && v[(y + b) as usize * LW + (x + a) as usize] != negro) { px[y as usize * LW + x as usize] = negro; } } } }
        1 => { let s = cercano([0.3, 0.32, 0.4], 0); for y in 0..LH as i32 { for x in 0..LW as i32 { if !es(x, y) && es(x - 1, y - 1) { px[y as usize * LW + x as usize] = s; } } } }
        2 => { // degradé del color elegido a uno más claro, con tramado de píxel (Bayer), sólo en el fondo
            let c = if c == 0 { 21 } else { c }; let k = COLORES[c as usize - 1]; let claro = cercano([k[0] + (1.0 - k[0]) * 0.55, k[1] + (1.0 - k[1]) * 0.55, k[2] + (1.0 - k[2]) * 0.55], c);
            for y in 0..LH { for x in 0..LW { if !es(x as i32, y as i32) { let t = y as f32 / (LH - 1) as f32; px[y * LW + x] = if t * 16.0 > BAYER[y % 4][x % 4] + 0.5 { claro } else { c }; } } } }
        3 => { // nieve: copos en el fondo y un piso nevado ondulado
            for y in 0..LH { for x in 0..LW { let i = y * LW + x; let piso = (LH as f32 - 1.6 - 1.1 * ((x as f32 * 0.45).sin() + 1.0)) as usize;
                if !es(x as i32, y as i32) && (y >= piso || hs(i, sem) < 0.045) { px[i] = 10; } } } }
        4 => { // brillos: estrellitas al lado de lo dibujado
            let mut n = 0; for i in 0..LW * LH { let (x, y) = ((i % LW) as i32, (i / LW) as i32);
                if n < 9 && !es(x, y) && hs(i, sem) < 0.06 && [(2, 0), (-2, 0), (0, 2), (0, -2)].iter().any(|(a, b)| es(x + a, y + b)) { n += 1; px[i] = 10;
                    for (a, b) in [(1, 0), (-1, 0), (0, 1), (0, -1)] { if !es(x + a, y + b) && x + a >= 0 && y + b >= 0 && ((x + a) as usize) < LW && ((y + b) as usize) < LH { px[(y + b) as usize * LW + (x + a) as usize] = 3; } } } } }
        5 => { for y in 0..LH { for x in 0..LW / 2 { px[y * LW + LW - 1 - x] = v[y * LW + x]; } } }
        _ => { let arco = [1u8, 2, 3, 4, 5, 6, 7]; for y in 0..LH { for x in 0..LW { if es(x as i32, y as i32) && v[y * LW + x] != 12 { px[y * LW + x] = arco[(x + y) * 7 / (LW + LH)]; } } } }
    }
}
/// los dibujos de las fotos de prueba (hechos con las mismas herramientas)
pub fn dibujo_prueba(k: usize) -> Vec<u8> {
    let mut px = vec![0u8; LW * LH]; let mut o = vec![]; let cx = LW as f32 / 2.0;
    match k % 4 {
        0 => { efecto(&mut px, 2, 21, 1); for y in 5..23 { let a = (y - 5) as f32 * 0.5 + 0.8; for x in 0..LW { if (x as f32 + 0.5 - cx).abs() < a { px[y * LW + x] = 15; } } }
            for y in 23..26 { for x in 18..22 { px[y * LW + x] = 22; } } sello(&mut px, cx, 4.5, 1.2, 17, &mut o);
            for (x, y, c) in [(18.0, 10.0, 13), (22.0, 13.0, 18), (16.0, 17.0, 20), (24.0, 19.0, 13), (19.0, 20.0, 17), (21.0, 8.0, 20)] { sello(&mut px, x, y, 0.8, c, &mut o); }
            efecto(&mut px, 0, 24, 2); efecto(&mut px, 3, 0, 3); }
        1 => { efecto(&mut px, 2, 20, 1); sello(&mut px, cx, 20.0, 6.0, 19, &mut o); sello(&mut px, cx, 10.5, 4.2, 19, &mut o);
            for (x, y, c, r) in [(18.6, 9.5, 24, 0.6), (21.4, 9.5, 24, 0.6), (cx, 11.5, 2, 0.7), (cx, 17.0, 24, 0.6), (cx, 20.0, 24, 0.6), (cx, 23.0, 24, 0.6)] { sello(&mut px, x, y, r, c, &mut o); }
            for x in 15..26 { px[15 * LW + x] = 13; } efecto(&mut px, 0, 24, 2); efecto(&mut px, 4, 0, 5); }
        2 => { efecto(&mut px, 2, 25, 1); for y in 0..LH { for x in 0..LW { let (u, v) = ((x as f32 + 0.5 - cx) / 9.0, -(y as f32 + 0.5 - 14.0) / 9.0); if (u * u + v * v - 1.0).powi(3) - u * u * v * v * v < 0.0 { px[y * LW + x] = 37; } } }
            efecto(&mut px, 0, 0, 2); efecto(&mut px, 4, 0, 7); }
        _ => { efecto(&mut px, 2, 42, 1); sello(&mut px, 29.0, 7.0, 3.5, 39, &mut o);
            for x in 0..LW { let h = (LH as f32 - 6.0 - 3.0 * ((x as f32 * 0.25).sin() + 1.0)) as usize; for y in h..LH { px[y * LW + x] = if y > h + 3 { 52 } else { 40 }; } }
            efecto(&mut px, 1, 0, 2); efecto(&mut px, 6, 0, 2); }
    }
    px
}

/// dónde va todo: la celda, el lienzo (x, y) y los paneles de colores y herramientas
pub struct Geo { pub c: f32, pub lx: f32, pub ly: f32, pub pal: [f32; 4], pub her: [f32; 4], pub abajo: f32 }
pub fn geo(wf: f32, hf: f32) -> Geo {
    let c = (wf * 0.56 / LW as f32).min(hf * 0.7 / LH as f32); let (lw, lh) = (c * LW as f32, c * LH as f32); let lx = (wf - lw) / 2.0; let ly = hf * 0.14;
    let g = hf * 0.03; let pw = (lx - 2.0 * g).min(hf * 0.38).max(60.0);
    Geo { c, lx, ly, pal: [lx - g - pw, ly, pw, lh], her: [lx + lw + g, ly, pw, lh], abajo: ly + lh + hf * 0.035 }
}
/// los botones de la paleta: el selector (◀ nombre ▶) y los 12 colores (3 × 4)
fn geo_pal(r: [f32; 4]) -> ([f32; 4], Vec<[f32; 4]>) {
    let sel = [r[0] + r[2] * 0.06, r[1] + r[3] * 0.1, r[2] * 0.88, r[3] * 0.11];
    let (cw, ch) = (r[2] * 0.88 / 3.0, r[3] * 0.62 / 4.0); let x0 = r[0] + r[2] * 0.06; let y0 = r[1] + r[3] * 0.26;
    (sel, (0..12).map(|k| [x0 + (k % 3) as f32 * cw, y0 + (k / 3) as f32 * ch, cw, ch]).collect())
}
/// los 12 botones de herramientas (2 × 6)
fn geo_her(r: [f32; 4]) -> Vec<[f32; 4]> {
    let (bw, bh) = (r[2] * 0.46, r[3] * 0.85 / 6.0); let g = r[2] * 0.03; let y0 = r[1] + r[3] * 0.1;
    (0..12).map(|k| [r[0] + g + (k % 2) as f32 * (bw + g * 2.0), y0 + (k / 2) as f32 * (bh + r[3] * 0.0), bw, bh * 0.86]).collect()
}
/// la fila de abajo: 7 efectos, o Competir y Listo
fn geo_abajo(wf: f32, hf: f32, n: usize, y: f32) -> Vec<[f32; 4]> {
    let h = (hf * 0.07).max(36.0); let w = (wf * 0.86 / n as f32).min(h * if n > 3 { 3.0 } else { 3.6 }); let g = w * 0.07; let x0 = (wf - (w * n as f32 + g * (n as f32 - 1.0))) / 2.0;
    (0..n).map(|k| [x0 + k as f32 * (w + g), y, w, h]).collect()
}

impl Juego {
    fn arte_listo_para_pintar(&self) -> bool { !self.zs.comp.as_ref().map(|c| c.t >= super::zsocial_juego::PINTA).unwrap_or(false) }
    fn arte_foto(&mut self, k: usize) { let p = self.zs.lienzos[k].px.clone(); let a = &mut self.zs.arte; a.deshacer.push(p); if a.deshacer.len() > 25 { a.deshacer.remove(0); } a.rehacer.clear(); }
    /// (cada cuadro) mandar lo pintado en tandas
    pub(super) fn arte_paso(&mut self, dt: f32) {
        let Some(k) = self.zs.mio else { self.zs.arte.pend.clear(); return };
        self.zs.arte.env_p -= dt;
        if !self.zs.arte.pend.is_empty() && (self.zs.arte.env_p <= 0.0 || self.zs.arte.pend.len() > 250) {
            self.zs.arte.env_p = 0.1; let q = cifrar_cambios(&std::mem::take(&mut self.zs.arte.pend)); self.zs_publicar(serde_json::json!({"k": "zsp", "e": k, "q": q}));
        }
    }
    /// tocar en el caballete: true si lo tomó
    pub(super) fn arte_toque(&mut self, k: usize, x: f32, y: f32, w: f32, h: f32) -> bool {
        let g = geo(w, h); let dentro = |r: &[f32; 4]| x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
        let (lw, lh) = (g.c * LW as f32, g.c * LH as f32);
        if x >= g.lx && x < g.lx + lw && y >= g.ly && y < g.ly + lh { if self.arte_listo_para_pintar() { self.zs.pintando = true; self.arte_pintar(k, x, y, true); } return true; }
        // (la paleta)
        let (sel, cols) = geo_pal(g.pal);
        if dentro(&sel) { let p = &mut self.zs.arte.paleta; *p = if x < sel[0] + sel[2] / 2.0 { (*p + 4) % 5 } else { (*p + 1) % 5 }; self.son_nav("clic", Some("clic")); return true; }
        for (i, r) in cols.iter().enumerate() { if dentro(r) { self.zs.color = self.zs.arte.paleta * 12 + i as u8 + 1; if self.zs.arte.herr >= 2 { self.zs.arte.herr = 0; } self.son_nav("clic", Some("clic")); return true; } }
        // (las herramientas)
        for (i, r) in geo_her(g.her).iter().enumerate() { if !dentro(r) { continue; } self.son_nav("clic", Some("clic"));
            match i {
                0..=4 => self.zs.arte.herr = i as u8,
                5 => { self.zs.arte.sim = !self.zs.arte.sim; self.avisar(if self.zs.arte.sim { "Simetría: lo que pintás se copia del otro lado".into() } else { "Simetría apagada".into() }); }
                6 => self.zs.arte.tam = (self.zs.arte.tam + 1) % 4,
                7 => self.zs.arte.efectos = !self.zs.arte.efectos,
                8 => if let Some(p) = self.zs.arte.deshacer.pop() { let l = &mut self.zs.lienzos[k]; let ant = std::mem::replace(&mut l.px, p); self.zs.arte.rehacer.push(ant); self.zs.env_l = 0.0; },
                9 => if let Some(p) = self.zs.arte.rehacer.pop() { let l = &mut self.zs.lienzos[k]; let ant = std::mem::replace(&mut l.px, p); self.zs.arte.deshacer.push(ant); self.zs.env_l = 0.0; },
                10 => { self.arte_foto(k); self.zs.lienzos[k].px.iter_mut().for_each(|p| *p = 0); self.zs.env_l = 0.0; }
                _ => { self.zs.arte.paleta = (self.zs.color.max(1) - 1) / 12; self.avisar(format!("Paleta {}", PALETAS[self.zs.arte.paleta as usize])); }
            }
            return true; }
        // (los efectos, abajo)
        if self.zs.arte.efectos { for (e, r) in geo_abajo(w, h, EFECTOS.len(), g.abajo).iter().enumerate() { if dentro(r) {
            if self.arte_listo_para_pintar() { self.arte_foto(k); self.zs.arte.sem = self.zs.arte.sem.wrapping_add(7919); let (c, s) = (self.zs.color, self.zs.arte.sem); efecto(&mut self.zs.lienzos[k].px, e, c, s); self.zs.env_l = 0.0; self.zs_sonar(4, 2, None, 0.35); }
            return true; } } }
        false
    }
    /// pintar con la herramienta elegida (nuevo: recién apoyó el dedo)
    pub(super) fn arte_pintar(&mut self, k: usize, x: f32, y: f32, nuevo: bool) {
        let (w, h) = self.zs.wh; let g = geo(w, h); let (fx, fy) = ((x - g.lx) / g.c, (y - g.ly) / g.c); self.zs.arte.dedo = Some((x, y));
        if !self.arte_listo_para_pintar() { return; }
        let (xi, yi) = (fx.floor().clamp(0.0, LW as f32 - 1.0) as usize, fy.floor().clamp(0.0, LH as f32 - 1.0) as usize);
        let mut out = vec![];
        match self.zs.arte.herr {
            3 => { if !nuevo { return; } self.arte_foto(k); let c = self.zs.color; balde(&mut self.zs.lienzos[k].px, xi, yi, c, &mut out); if self.zs.arte.sim { balde(&mut self.zs.lienzos[k].px, LW - 1 - xi, yi, c, &mut out); } }
            4 => { if !nuevo { return; } let c = self.zs.lienzos[k].px[yi * LW + xi]; if c > 0 { self.zs.color = c; self.zs.arte.paleta = (c - 1) / 12; self.zs.arte.herr = 0; } return; }
            herr => {
                if nuevo { self.arte_foto(k); self.zs.arte.ult = None; }
                let c = if herr == 2 { 0 } else { self.zs.color }; let r = TAMS[self.zs.arte.tam as usize % 4]; let sim = self.zs.arte.sim;
                let (ax, ay) = self.zs.arte.ult.unwrap_or((fx, fy)); let d = ((fx - ax).powi(2) + (fy - ay).powi(2)).sqrt(); let n = (d / (r * 0.5).max(0.35)).ceil().max(1.0) as usize;
                for s in 1..=n { let t = s as f32 / n as f32; let (px, py) = (ax + (fx - ax) * t, ay + (fy - ay) * t);
                    let mut puntos = vec![(px, py)]; if sim { puntos.push((LW as f32 - px, py)); }
                    for (qx, qy) in puntos {
                        if herr == 1 { // aerógrafo: puntitos al azar adentro de un círculo grande
                            let rr = r * 2.3 + 1.6; let m = (2.0 + r * 2.5) as usize;
                            for _ in 0..m { self.zs.arte.sem = self.zs.arte.sem.wrapping_mul(1664525).wrapping_add(1013904223); let a = (self.zs.arte.sem >> 8) as f32 / 16777216.0 * std::f32::consts::TAU;
                                self.zs.arte.sem = self.zs.arte.sem.wrapping_mul(1664525).wrapping_add(1013904223); let rad = ((self.zs.arte.sem >> 8) as f32 / 16777216.0).sqrt() * rr;
                                sello(&mut self.zs.lienzos[k].px, qx + a.cos() * rad, qy + a.sin() * rad, 0.5, c, &mut out); } }
                        else { sello(&mut self.zs.lienzos[k].px, qx, qy, r, c, &mut out); } } }
                self.zs.arte.ult = Some((fx, fy));
            }
        }
        if out.len() > 200 { self.zs.env_l = 0.0; } else { self.zs.arte.pend.extend(out); }
    }
    pub(super) fn arte_suelta(&mut self) { self.zs.arte.ult = None; self.zs.arte.dedo = None; }

    /// el caballete en la pantalla: el marco de madera, el lienzo, las dos columnas y la fila de abajo
    pub(super) fn arte_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, k: usize) {
        let g = geo(wf, hf); let c = g.c; let (lw, lh) = (c * LW as f32, c * LH as f32); let lz = &self.zs.lienzos[k]; let t = self.zs.t; let a = &self.zs.arte;
        let bl = [1.0, 1.0, 1.0, 1.0]; let oro = [1.0, 0.85, 0.3, 1.0];
        // (el marco: sombra, madera con vetas, filo dorado y el lienzo con su sombrita adentro)
        let m = c * 0.9; l.caja(u, g.lx - m + 4.0, g.ly - m + 7.0, lw + 2.0 * m, lh + 2.0 * m, m * 0.6, [0.0, 0.02, 0.08, 0.35]);
        l.caja(u, g.lx - m, g.ly - m, lw + 2.0 * m, lh + 2.0 * m, m * 0.6, [0.42, 0.25, 0.12, 1.0]);
        for v in 0..6 { let yy = g.ly - m + (lh + 2.0 * m) * (v as f32 + 0.5) / 6.0; l.rect(u, g.lx - m * 0.9, yy, lw + m * 1.8, 1.5, [0.3, 0.16, 0.07, 0.35]); }
        l.caja(u, g.lx - m * 0.35, g.ly - m * 0.35, lw + m * 0.7, lh + m * 0.7, m * 0.25, [0.95, 0.78, 0.35, 1.0]);
        l.rect(u, g.lx, g.ly, lw, lh, [1.0, 1.0, 1.0, 1.0]);
        for j in 0..LH / 2 { for i in 0..LW / 2 { if (i + j) % 2 == 0 { l.rect(u, g.lx + i as f32 * c * 2.0, g.ly + j as f32 * c * 2.0, c * 2.0, c * 2.0, [0.92, 0.93, 0.96, 1.0]); } } }
        for j in 0..LH { let mut i = 0; while i < LW { let p = lz.px[j * LW + i]; let mut f = i; while f + 1 < LW && lz.px[j * LW + f + 1] == p { f += 1; }
            if p > 0 { let cc = COLORES[(p - 1) as usize % 60]; l.rect(u, g.lx + i as f32 * c, g.ly + j as f32 * c, (f + 1 - i) as f32 * c + 0.6, c + 0.6, [cc[0], cc[1], cc[2], 1.0]); } i = f + 1; } }
        l.rect(u, g.lx, g.ly, lw, c * 0.25, [0.0, 0.0, 0.0, 0.12]); l.rect(u, g.lx, g.ly, c * 0.25, lh, [0.0, 0.0, 0.0, 0.08]);
        if a.sim { let x = g.lx + lw / 2.0; let mut y = g.ly; while y < g.ly + lh { l.rect(u, x - 1.0, y, 2.0, c * 0.6, [0.2, 0.6, 1.0, 0.7]); y += c * 1.2; } }
        // (el círculo del pincel donde está el dedo)
        if let Some((x, y)) = a.dedo { let r = if a.herr == 1 { TAMS[a.tam as usize % 4] * 2.3 + 1.6 } else { TAMS[a.tam as usize % 4] } * c; l.anillo(u, x, y, r.max(c * 0.6) + 2.0, [0.0, 0.0, 0.0, 0.5]); l.anillo(u, x, y, r.max(c * 0.6), [1.0, 1.0, 1.0, 0.9]); }
        // —— la paleta ——
        adornos::cartel(l, u, g.pal[0], g.pal[1], g.pal[2], g.pal[3], t, [0.1, 0.28, 0.55], 1.0);
        let (sel, cols) = geo_pal(g.pal); let ft = sel[3] * 0.5;
        l.caja(u, sel[0], sel[1], sel[2], sel[3], sel[3] * 0.4, [0.03, 0.1, 0.25, 0.85]);
        adornos::titulo(l, u, sel[0] + sel[2] / 2.0, sel[1] + (sel[3] - ft) / 2.0, ft, bl, PALETAS[a.paleta as usize % 5]);
        for (s, x) in [("<", sel[0] + sel[3] * 0.45), (">", sel[0] + sel[2] - sel[3] * 0.45)] { adornos::titulo(l, u, x, sel[1] + (sel[3] - ft) / 2.0, ft, oro, s); }
        for (i, r) in cols.iter().enumerate() { let ci = a.paleta * 12 + i as u8 + 1; let cc = COLORES[ci as usize - 1]; let (cx, cy) = (r[0] + r[2] / 2.0, r[1] + r[3] / 2.0); let rad = r[2].min(r[3]) * 0.4;
            let es = self.zs.color == ci; if es { l.disco(u, cx, cy, rad * 1.28 + (t * 5.0).sin() * 1.5, oro); }
            l.disco(u, cx, cy + rad * 0.12, rad * 1.04, [0.0, 0.03, 0.1, 0.45]); l.disco(u, cx, cy, rad, [cc[0], cc[1], cc[2], 1.0]); l.disco(u, cx - rad * 0.32, cy - rad * 0.34, rad * 0.28, [1.0, 1.0, 1.0, 0.45]); }
        // (el color de ahora, grande, abajo de todo)
        let cy = g.pal[1] + g.pal[3] * 0.93; let ca = if self.zs.color > 0 { COLORES[self.zs.color as usize - 1] } else { [1.0; 3] };
        l.caja(u, g.pal[0] + g.pal[2] * 0.1, cy - g.pal[3] * 0.05, g.pal[2] * 0.8, g.pal[3] * 0.07, g.pal[3] * 0.025, [ca[0], ca[1], ca[2], 1.0]);
        // —— las herramientas ——
        adornos::cartel(l, u, g.her[0], g.her[1], g.her[2], g.her[3], t, [0.1, 0.28, 0.55], 1.0);
        let tam = format!("Tamaño {}", a.tam + 1); let pal = "Paleta";
        let nombres: [&str; 12] = [HERR[0], HERR[1], HERR[2], HERR[3], HERR[4], "Simetría", &tam, "Efectos", "Deshacer", "Rehacer", "Limpiar", pal];
        for (i, r) in geo_her(g.her).iter().enumerate() {
            let on = (i < 5 && a.herr == i as u8) || (i == 5 && a.sim) || (i == 7 && a.efectos);
            let col = if on { [0.95, 0.65, 0.1, 1.0] } else { match i { 0..=4 => [0.16, 0.45, 0.8, 0.96], 5..=7 => [0.45, 0.3, 0.75, 0.96], 8 | 9 => [0.2, 0.55, 0.45, 0.96], _ => [0.55, 0.25, 0.25, 0.96] } };
            let apagado = (i == 8 && a.deshacer.is_empty()) || (i == 9 && a.rehacer.is_empty());
            adornos::boton(l, u, *r, nombres[i], if apagado { [0.35, 0.37, 0.42, 0.85] } else { col });
        }
        // (abajo: los efectos o Competir / Listo)
        if a.efectos { for (e, r) in geo_abajo(wf, hf, EFECTOS.len(), g.abajo).iter().enumerate() { adornos::boton(l, u, *r, EFECTOS[e], [[0.15, 0.15, 0.2, 0.95], [0.3, 0.3, 0.4, 0.95], [0.2, 0.45, 0.85, 0.95], [0.55, 0.75, 0.9, 0.95], [0.85, 0.65, 0.1, 0.95], [0.3, 0.6, 0.6, 0.95], [0.75, 0.25, 0.6, 0.95]][e]); } }
    }
    /// la fila de abajo cuando no están los efectos (Competir y Listo): sus lugares
    pub(super) fn arte_abajo(&self, wf: f32, hf: f32) -> Option<Vec<[f32; 4]>> { if self.zs.arte.efectos { None } else { Some(geo_abajo(wf, hf, 2, geo(wf, hf).abajo)) } }
}
