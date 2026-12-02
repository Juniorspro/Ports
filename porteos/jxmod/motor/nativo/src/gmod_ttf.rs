//! Las fuentes TrueType que traen los addons (resource/fonts/*.ttf): surface.CreateFont las pide por su nombre de familia.
//! Se lee el .ttf (cmap 4 y 12, glyf con sus compuestos, hmtx, name), cada letra se rasteriza (cobertura por filas, con 4
//! submuestras por fila) en un atlas de 512 × 512 por fuente, y GetTextSize mide con sus avances: lo que se mide y lo que
//! se pinta es lo mismo. Las .otf con contornos CFF no se leen (quedan las letras del juego).
use super::*;
use jxmotor::escena::{Cabecera, Escena, Tex};
use std::sync::{Arc, Mutex};

/// una fuente leída: sus nombres (familia, completo y tipográfico, en minúsculas), sus medidas y sus tablas
pub struct Ttf { nombres: Vec<String>, asc: f32, desc: f32, cmap: HashMap<u32, u16>, adv: Vec<u16>, d: Vec<u8>, loca: Vec<u32>, glyf: usize }
/// las fuentes de los addons por nombre (lo comparten el juego, que pinta, y el puente, que mide para el Lua)
pub type Registro = Arc<Mutex<HashMap<String, Arc<Ttf>>>>;

fn u16b(d: &[u8], o: usize) -> u16 { d.get(o..o + 2).map(|b| u16::from_be_bytes([b[0], b[1]])).unwrap_or(0) }
fn i16b(d: &[u8], o: usize) -> i16 { u16b(d, o) as i16 }
fn u32b(d: &[u8], o: usize) -> u32 { d.get(o..o + 4).map(|b| u32::from_be_bytes([b[0], b[1], b[2], b[3]])).unwrap_or(0) }
fn b8(d: &[u8], o: usize) -> u8 { d.get(o).copied().unwrap_or(0) }

/// la familia de una fuente CSS de surface.CreateFont (lo que va entre comillas), en minúsculas
pub fn familia_css(css: &str) -> Option<String> { let i = css.find('"')?; let f = css[i + 1..].find('"')?; Some(css[i + 1..i + 1 + f].trim().to_lowercase()) }

/// la tabla cmap: el glifo de cada letra (la subtabla Unicode más completa; las de símbolos, corridas a ASCII)
fn cmap(d: &[u8], cm: usize) -> HashMap<u32, u16> {
    let mut m = HashMap::new();
    let mut mejor: Option<(usize, u16, bool)> = None;
    for i in 0..u16b(d, cm + 2) as usize {
        let (pid, eid, off) = (u16b(d, cm + 4 + i * 8), u16b(d, cm + 6 + i * 8), u32b(d, cm + 8 + i * 8) as usize);
        let o = cm + off; let f = u16b(d, o);
        if (f != 4 && f != 12) || !(pid == 0 || (pid == 3 && matches!(eid, 0 | 1 | 10))) { continue; }
        let x = (o, f, pid == 3 && eid == 0); let rango = |m: &(usize, u16, bool)| (!m.2 as u8, (m.1 == 12) as u8);
        if mejor.as_ref().map_or(true, |b| rango(&x) > rango(b)) { mejor = Some(x); }
    }
    let Some((o, f, sim)) = mejor else { return m };
    let mut poner = |c: u32, g: u16| { if g == 0 { return; } if c < 0x3000 { m.insert(c, g); } if sim && (0xF020..0xF100).contains(&c) { m.insert(c - 0xF000, g); } };
    if f == 4 {
        let segs = u16b(d, o + 6) as usize / 2; let (fins, inis, dels, rans) = (o + 14, o + 16 + segs * 2, o + 16 + segs * 4, o + 16 + segs * 6);
        for s in 0..segs {
            let (fin, ini, del, ro) = (u16b(d, fins + s * 2) as u32, u16b(d, inis + s * 2) as u32, u16b(d, dels + s * 2), u16b(d, rans + s * 2) as usize);
            if ini > fin || ini == 0xFFFF || (ini >= 0x3000 && !(sim && ini < 0xF100)) { continue; }
            for c in ini..=fin.min(ini + 0x1000) {
                let g = if ro == 0 { (c as u16).wrapping_add(del) } else { let g = u16b(d, rans + s * 2 + ro + (c - ini) as usize * 2); if g == 0 { 0 } else { g.wrapping_add(del) } };
                poner(c, g);
            }
        }
    } else {
        for i in 0..(u32b(d, o + 12) as usize).min(4096) {
            let b = o + 16 + i * 12; let (ini, fin, g0) = (u32b(d, b), u32b(d, b + 4), u32b(d, b + 8));
            if ini >= 0x3000 || fin < ini { continue; }
            for c in ini..=fin.min(0x2FFF) { poner(c, (g0 + c - ini) as u16); }
        }
    }
    m
}
/// los nombres de la tabla name (1 familia, 4 completo, 16 tipográfico), en minúsculas
fn nombres(d: &[u8], o: usize) -> Vec<String> {
    let (n, so) = (u16b(d, o + 2) as usize, o + u16b(d, o + 4) as usize); let mut v: Vec<String> = vec![];
    for i in 0..n.min(512) {
        let r = o + 6 + i * 12; let (pid, id, len, off) = (u16b(d, r), u16b(d, r + 6), u16b(d, r + 8) as usize, u16b(d, r + 10) as usize);
        if !matches!(id, 1 | 4 | 16) { continue; }
        let Some(b) = d.get(so + off..so + off + len) else { continue };
        let s = if pid == 1 { b.iter().map(|&c| c as char).collect::<String>() } else { String::from_utf16_lossy(&b.chunks_exact(2).map(|c| u16::from_be_bytes([c[0], c[1]])).collect::<Vec<_>>()) };
        let s = s.trim().to_lowercase(); if !s.is_empty() && !v.contains(&s) { v.push(s); }
    }
    v
}
fn medio(a: [f32; 2], b: [f32; 2]) -> [f32; 2] { [(a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0] }

impl Ttf {
    pub fn leer(d: Vec<u8>) -> Option<Ttf> {
        if d.len() < 12 || &d[0..4] == b"OTTO" { return None; }
        let mut t: HashMap<[u8; 4], usize> = HashMap::new();
        for i in 0..u16b(&d, 4) as usize { let o = 12 + i * 16; let g = d.get(o..o + 4)?; t.insert([g[0], g[1], g[2], g[3]], u32b(&d, o + 8) as usize); }
        let tb = |k: &[u8; 4]| t.get(k).copied();
        let head = tb(b"head")?; let largo = i16b(&d, head + 50) != 0;
        let hhea = tb(b"hhea")?; let (asc, desc) = (i16b(&d, hhea + 4) as f32, i16b(&d, hhea + 6) as f32); let nhm = (u16b(&d, hhea + 34) as usize).max(1);
        if asc - desc < 1.0 { return None; }
        let ng = u16b(&d, tb(b"maxp")? + 4) as usize; let hmtx = tb(b"hmtx")?;
        let mut adv = Vec::with_capacity(ng); let mut ult = 0; for g in 0..ng { if g < nhm { ult = u16b(&d, hmtx + g * 4); } adv.push(ult); }
        let lo = tb(b"loca")?; let loca: Vec<u32> = (0..=ng).map(|i| if largo { u32b(&d, lo + i * 4) } else { u16b(&d, lo + i * 2) as u32 * 2 }).collect();
        let glyf = tb(b"glyf")?; let cmap = cmap(&d, tb(b"cmap")?); let nombres = nombres(&d, tb(b"name")?);
        if cmap.is_empty() || nombres.is_empty() { return None; }
        Some(Ttf { nombres, asc, desc, cmap, adv, d, loca, glyf })
    }
    /// el glifo de una letra (0: no está)
    fn glifo(&self, c: char) -> u16 { self.cmap.get(&(c as u32)).copied().unwrap_or(0) }
    /// lo que mide un texto a `px` (el tamaño de surface.CreateFont: el alto de la línea, de arriba de la letra más alta a abajo)
    pub fn ancho(&self, px: f32, s: &str) -> f32 { let k = px / (self.asc - self.desc); s.chars().map(|c| *self.adv.get(self.glifo(c) as usize).unwrap_or(&0) as f32 * k).sum() }
    /// los contornos de un glifo (en unidades de la fuente, pasados por la matriz m = [a, b, c, d, x, y]), con las curvas en tramos
    fn contornos(&self, g: u16, prof: u8, m: [f32; 6], out: &mut Vec<Vec<[f32; 2]>>) {
        let (Some(&a), Some(&b)) = (self.loca.get(g as usize), self.loca.get(g as usize + 1)) else { return };
        if b <= a { return; }
        let d = &self.d; let o = self.glyf + a as usize; let nc = i16b(d, o);
        let tr = |p: [f32; 2]| [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
        if nc < 0 {
            // (compuesto: cada pieza es otro glifo con su corrimiento y su escala)
            if prof > 4 { return; }
            let mut p = o + 10;
            loop {
                let (fl, gi) = (u16b(d, p), u16b(d, p + 2)); p += 4;
                let (dx, dy) = if fl & 1 != 0 { p += 4; (i16b(d, p - 4) as f32, i16b(d, p - 2) as f32) } else { p += 2; (b8(d, p - 2) as i8 as f32, b8(d, p - 1) as i8 as f32) };
                let f2 = |o: usize| i16b(d, o) as f32 / 16384.0;
                let (mut a, mut b, mut c, mut e) = (1.0, 0.0, 0.0, 1.0);
                if fl & 8 != 0 { a = f2(p); e = a; p += 2; } else if fl & 0x40 != 0 { a = f2(p); e = f2(p + 2); p += 4; } else if fl & 0x80 != 0 { a = f2(p); b = f2(p + 2); c = f2(p + 4); e = f2(p + 6); p += 8; }
                let (ox, oy) = if fl & 2 != 0 { (dx, dy) } else { (0.0, 0.0) };
                let mc = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * e, m[1] * c + m[3] * e, m[0] * ox + m[2] * oy + m[4], m[1] * ox + m[3] * oy + m[5]];
                self.contornos(gi, prof + 1, mc, out);
                if fl & 0x20 == 0 || p >= d.len() { break; }
            }
            return;
        }
        let nc = nc as usize; let mut p = o + 10;
        let fines: Vec<usize> = (0..nc).map(|i| u16b(d, p + i * 2) as usize).collect(); p += nc * 2;
        let np = fines.last().map(|x| x + 1).unwrap_or(0); if np == 0 || np > 4000 { return; }
        p += 2 + u16b(d, p) as usize;
        let mut fl: Vec<u8> = Vec::with_capacity(np);
        while fl.len() < np && p < d.len() { let f = b8(d, p); p += 1; fl.push(f); if f & 8 != 0 { let r = b8(d, p); p += 1; for _ in 0..r { fl.push(f); } } }
        if fl.len() < np { return; } fl.truncate(np);
        let mut coord = |corto: u8, igual: u8| -> Vec<f32> { let mut v = 0i32; fl.iter().map(|&f| {
            if f & corto != 0 { let x = b8(d, p) as i32; p += 1; v += if f & igual != 0 { x } else { -x }; } else if f & igual == 0 { v += i16b(d, p) as i32; p += 2; }
            v as f32 }).collect() };
        let xs = coord(2, 16); let ys = coord(4, 32);
        let mut ini = 0;
        for &fin in &fines {
            if fin < ini || fin >= np { break; }
            let pts: Vec<([f32; 2], bool)> = (ini..=fin).map(|i| ([xs[i], ys[i]], fl[i] & 1 != 0)).collect(); ini = fin + 1;
            let n = pts.len(); if n < 2 { continue; }
            // (se arranca en un punto de la curva, o en el medio de los dos primeros si son todos de control)
            let k0 = pts.iter().position(|p| p.1);
            let inicio = match k0 { Some(k) => pts[k].0, None => medio(pts[0].0, pts[1].0) }; let k0 = k0.unwrap_or(0);
            let mut c = vec![tr(inicio)]; let mut ctrl: Option<[f32; 2]> = None; let mut prev = inicio;
            let curva = |c: &mut Vec<[f32; 2]>, a: [f32; 2], cp: [f32; 2], b: [f32; 2]| for i in 1..=4 { let t = i as f32 / 4.0; let u = 1.0 - t;
                c.push(tr([u * u * a[0] + 2.0 * u * t * cp[0] + t * t * b[0], u * u * a[1] + 2.0 * u * t * cp[1] + t * t * b[1]])); };
            for j in 1..=n {
                let (q, on) = pts[(k0 + j) % n];
                if on { match ctrl.take() { Some(cp) => curva(&mut c, prev, cp, q), None => c.push(tr(q)) } prev = q; }
                else { if let Some(cp) = ctrl { let mq = medio(cp, q); curva(&mut c, prev, cp, mq); prev = mq; } ctrl = Some(q); }
            }
            if let Some(cp) = ctrl { curva(&mut c, prev, cp, inicio); }
            out.push(c);
        }
    }
}

/// suma `k` en una fila a lo cubierto entre x0 y x1 (con los bordes partidos)
fn tramo(fila: &mut [f32], x0: f32, x1: f32, k: f32) {
    let w = fila.len() as f32; let (x0, x1) = (x0.clamp(0.0, w), x1.clamp(0.0, w)); if x1 <= x0 { return; }
    let (i0, i1) = (x0.floor() as usize, x1.floor() as usize);
    if i0 == i1 { fila[i0.min(fila.len() - 1)] += (x1 - x0) * k; return; }
    fila[i0] += (i0 as f32 + 1.0 - x0) * k; for c in &mut fila[i0 + 1..i1] { *c += k; } if i1 < fila.len() { fila[i1] += (x1 - i1 as f32) * k; }
}
/// la cobertura (0–1) de unos contornos (en píxeles, y hacia abajo) en w × h: por filas, 4 submuestras por fila, regla
/// del número de vueltas
fn rasterizar(cs: &[Vec<[f32; 2]>], w: usize, h: usize) -> Vec<f32> {
    let mut a = vec![0.0f32; w * h]; let mut cruces: Vec<(f32, i32)> = vec![];
    for sy in 0..h * 4 {
        let y = (sy as f32 + 0.5) / 4.0; cruces.clear();
        for c in cs { let n = c.len(); for i in 0..n { let (p, q) = (c[i], c[(i + 1) % n]);
            if (p[1] <= y) != (q[1] <= y) { let t = (y - p[1]) / (q[1] - p[1]); cruces.push((p[0] + (q[0] - p[0]) * t, if q[1] > p[1] { 1 } else { -1 })); } } }
        cruces.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
        let fila = &mut a[(sy / 4) * w..(sy / 4 + 1) * w]; let mut vu = 0;
        for i in 0..cruces.len() { if vu != 0 && i > 0 { tramo(fila, cruces[i - 1].0, cruces[i].0, 0.25); } vu += cruces[i].1; }
    }
    a
}

/// el alto de la línea en el atlas (px) y su lado
const EM: f32 = 40.0; const LADO: usize = 512;
/// las letras ya hechas de una fuente: dónde están en su textura [x, y, w, h] y desde dónde se ponen [ox, oy] (respecto del
/// renglón, a EM px)
pub struct Atlas { pub tex: i64, px: Vec<u8>, x: usize, y: usize, fila: usize, g: HashMap<char, [f32; 6]>, sucio: bool }
impl Atlas {
    fn nuevo(tex: i64) -> Atlas { Atlas { tex, px: vec![0; LADO * LADO * 4], x: 1, y: 1, fila: 0, g: HashMap::new(), sucio: true } }
    /// hacer una letra (si entra)
    fn letra(&mut self, t: &Ttf, c: char) {
        if self.g.contains_key(&c) { return; }
        let g = t.glifo(c); let s = EM / (t.asc - t.desc);
        let mut cs = vec![]; if g != 0 { t.contornos(g, 0, [s, 0.0, 0.0, -s, 0.0, 0.0], &mut cs); }
        let mut b = [f32::MAX, f32::MAX, f32::MIN, f32::MIN];
        for c in &cs { for p in c { b[0] = b[0].min(p[0]); b[1] = b[1].min(p[1]); b[2] = b[2].max(p[0]); b[3] = b[3].max(p[1]); } }
        if cs.is_empty() || b[2] <= b[0] { self.g.insert(c, [0.0; 6]); return; }
        let (ox, oy) = (b[0].floor() - 1.0, b[1].floor() - 1.0); let (w, h) = ((b[2] - ox).ceil() as usize + 1, (b[3] - oy).ceil() as usize + 1);
        if w + 2 >= LADO || h + 2 >= LADO { self.g.insert(c, [0.0; 6]); return; }
        if self.x + w + 1 >= LADO { self.x = 1; self.y += self.fila + 1; self.fila = 0; }
        if self.y + h + 1 >= LADO { return; }
        for c in &mut cs { for p in c.iter_mut() { p[0] -= ox; p[1] -= oy; } }
        let cob = rasterizar(&cs, w, h);
        for yy in 0..h { for xx in 0..w { let i = ((self.y + yy) * LADO + self.x + xx) * 4; self.px[i] = 255; self.px[i + 1] = 255; self.px[i + 2] = 255; self.px[i + 3] = (cob[yy * w + xx].clamp(0.0, 1.0) * 255.0) as u8; } }
        self.g.insert(c, [self.x as f32, self.y as f32, w as f32, h as f32, ox, oy]);
        self.x += w + 1; self.fila = self.fila.max(h); self.sucio = true;
    }
}

/// las fuentes de los addons: el registro (por nombre), los atlas (por fuente) y si ya se buscaron en los addons montados
#[derive(Default)]
pub struct Fuentes { pub reg: Registro, atlas: HashMap<usize, Atlas>, pub buscadas: bool }
impl Fuentes {
    fn de(&self, fam: &str) -> Option<Arc<Ttf>> { self.reg.lock().ok().and_then(|r| r.get(fam).cloned()) }
}

impl Juego {
    /// (antes del cuadro) las fuentes TTF de los addons: buscarlas una vez, y hacer y subir las letras que usa el texto de
    /// la HUD y de los planos 3D2D
    pub(crate) fn gm_ttf_prep(&mut self, m: &mut Motor3d) {
        let usados: Vec<(String, String)> = self.gmod.hud_px.iter().chain(self.gmod.mods.dib.planos.iter().flat_map(|p| p.cmds.iter())).filter_map(|c| match c {
            Cmd2D::Texto { s, fuente, .. } | Cmd2D::TextoBorde { s, fuente, .. } => familia_css(fuente).map(|f| (f, s.clone())), _ => None }).collect();
        if usados.is_empty() { return; }
        if !self.gmod.mods.ttf.buscadas {
            self.gmod.mods.ttf.buscadas = true;
            if let Some(gm) = self.gmod.gm.as_ref() {
                let mut n = 0;
                for i in 0..self.gmod.addons.len() + 4 { for r in gm.archivos_addon(i) {
                    let rl = r.to_lowercase(); if !rl.starts_with("resource/fonts/") || !(rl.ends_with(".ttf") || rl.ends_with(".otf")) || n >= 24 { continue; }
                    let Some(b) = gm.archivo(&r).filter(|b| b.len() < 8 << 20) else { continue };
                    if let Some(t) = Ttf::leer(b.to_vec()) { n += 1; let t = Arc::new(t); if let Ok(mut reg) = self.gmod.mods.ttf.reg.lock() { for nm in &t.nombres { reg.entry(nm.clone()).or_insert_with(|| t.clone()); } } }
                } }
            }
        }
        for (f, s) in usados {
            let Some(t) = self.gmod.mods.ttf.de(&f) else { continue };
            let k = Arc::as_ptr(&t) as usize;
            if !self.gmod.mods.ttf.atlas.contains_key(&k) { let id = self.gm_id_pub(); self.gmod.mods.ttf.atlas.insert(k, Atlas::nuevo(id)); }
            let at = self.gmod.mods.ttf.atlas.get_mut(&k).unwrap();
            for c in s.chars() { at.letra(&t, c); }
        }
        for at in self.gmod.mods.ttf.atlas.values_mut() { if !at.sucio { continue; } at.sucio = false;
            let tex = Tex { id: at.tex, n: format!("gm:ttf{}", at.tex), w: LADO as u32, h: LADO as u32, a: 1, o: 0 };
            let cab = Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas: vec![], mats: vec![], texs: vec![tex], lms: vec![], items: vec![], agua: None, cielo: None };
            let _ = unsafe { m.cargar(&Escena { c: cab, datos: at.px.clone() }) };
        }
    }
    /// un texto con la fuente TTF de su familia (si la hay y ya tiene atlas): sus letras en `extra`, con la matriz `m` de la
    /// HUD; `dd`: el corrimiento en pantalla (el borde de TextoBorde)
    pub(crate) fn gm_ttf_texto(&self, extra: &mut Vec<(i64, Vec<f32>)>, m: &Af, fuente: &str, s: &str, x: f32, y: f32, c: [f32; 4], dd: (f32, f32)) -> bool {
        let Some(f) = familia_css(fuente) else { return false }; let Some(t) = self.gmod.mods.ttf.de(&f) else { return false };
        let Some(at) = self.gmod.mods.ttf.atlas.get(&(Arc::as_ptr(&t) as usize)) else { return false };
        let px = css_px(fuente); let kk = px / EM; let base = y + px * t.asc / (t.asc - t.desc); let mut pen = x;
        let g = match extra.iter_mut().position(|e| e.0 == at.tex) { Some(i) => i, None => { extra.push((at.tex, vec![])); extra.len() - 1 } };
        let v = &mut extra[g].1; let l = LADO as f32;
        for ch in s.chars() {
            if let Some(r) = at.g.get(&ch) { if r[2] > 0.0 {
                let (x0, y0, w, h) = (pen + r[4] * kk, base + r[5] * kk, r[2] * kk, r[3] * kk);
                let ps = [(af_mul(m, x0, y0), r[0], r[1]), (af_mul(m, x0 + w, y0), r[0] + r[2], r[1]), (af_mul(m, x0 + w, y0 + h), r[0] + r[2], r[1] + r[3]), (af_mul(m, x0, y0 + h), r[0], r[1] + r[3])];
                for i in [0, 1, 2, 0, 2, 3] { let ((sx, sy), uu, vv) = ps[i]; v.extend_from_slice(&[sx + dd.0, sy + dd.1, uu / l, vv / l, c[0], c[1], c[2], c[3]]); }
            } }
            pen += *t.adv.get(t.glifo(ch) as usize).unwrap_or(&0) as f32 * px / (t.asc - t.desc);
        }
        true
    }
}

#[cfg(test)]
mod pruebas {
    #[test]
    fn rasteriza_un_cuadrado() {
        // (un cuadrado de 2 a 6 en un lienzo de 8 × 8: adentro lleno, afuera vacío, el borde partido)
        let cs = vec![vec![[2.0, 2.0], [6.0, 2.0], [6.0, 6.5], [2.0, 6.5]]];
        let a = super::rasterizar(&cs, 8, 8);
        assert!((a[3 * 8 + 3] - 1.0).abs() < 1e-4 && a[0] == 0.0 && (a[6 * 8 + 3] - 0.5).abs() < 1e-4, "{:?}", &a[48..56]);
        assert_eq!(super::familia_css("bold 24px \"Roboto Bold\", Tahoma, sans-serif").as_deref(), Some("roboto bold"));
    }
}
