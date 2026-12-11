//! HUD con el atlas propio (activos/hud.png: ASCII 32..126 monoespaciado en celdas de 32x40, y la celda 127 blanca para
//! las formas). Cada vértice: [x, y, u, v, r, g, b, a] en píxeles (origen arriba a la izquierda), triángulos sueltos.
pub const TEX_HUD: i64 = 900;
const AW: f32 = 512.0; const AH: f32 = 256.0;
pub type Col = [f32; 4];

fn celda(c: u8) -> (f32, f32) { let k = (c.clamp(32, 127) - 32) as u32; ((k % 16) as f32 * 32.0, (k / 16) as f32 * 40.0) }
fn blanco() -> (f32, f32) { let (x, y) = celda(127); ((x + 16.0) / AW, (y + 20.0) / AH) }

fn tri(v: &mut Vec<f32>, p: [(f32, f32); 3], uv: [(f32, f32); 3], c: Col) {
    for k in 0..3 { v.extend_from_slice(&[p[k].0, p[k].1, uv[k].0, uv[k].1, c[0], c[1], c[2], c[3]]); }
}
pub fn rect(v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, c: Col) {
    let b = blanco();
    tri(v, [(x, y), (x + w, y), (x + w, y + h)], [b; 3], c); tri(v, [(x, y), (x + w, y + h), (x, y + h)], [b; 3], c);
}
/// un rectángulo con las esquinas redondeadas (un abanico desde el centro: nada se encima, sirve con transparencia)
pub fn redondo(v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, r: f32, c: Col) {
    let b = blanco(); let r = r.min(w * 0.5).min(h * 0.5); let m = (x + w * 0.5, y + h * 0.5); let mut ps = vec![];
    for (ox, oy, a0) in [(x + w - r, y + r, -90.0f32), (x + w - r, y + h - r, 0.0), (x + r, y + h - r, 90.0), (x + r, y + r, 180.0)] {
        for k in 0..=6 { let a = (a0 + k as f32 * 15.0).to_radians(); ps.push((ox + r * a.cos(), oy + r * a.sin())); }
    }
    for k in 0..ps.len() { tri(v, [m, ps[k], ps[(k + 1) % ps.len()]], [b; 3], c); }
}
/// el borde de un rectángulo redondeado (de grosor `g`, hacia adentro)
pub fn redondo_borde(v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, r: f32, g: f32, c: Col) {
    let b = blanco(); let r = r.min(w * 0.5).min(h * 0.5); let (mut po, mut pi) = (vec![], vec![]);
    for (ox, oy, a0) in [(x + w - r, y + r, -90.0f32), (x + w - r, y + h - r, 0.0), (x + r, y + h - r, 90.0), (x + r, y + r, 180.0)] {
        for k in 0..=6 { let a = (a0 + k as f32 * 15.0).to_radians(); po.push((ox + r * a.cos(), oy + r * a.sin())); pi.push((ox + (r - g).max(0.0) * a.cos(), oy + (r - g).max(0.0) * a.sin())); }
    }
    let n = po.len();
    for k in 0..n { let j = (k + 1) % n; tri(v, [po[k], po[j], pi[j]], [b; 3], c); tri(v, [po[k], pi[j], pi[k]], [b; 3], c); }
}
/// un polígono convexo de un color (abanico desde el primer punto)
pub fn poligono(v: &mut Vec<f32>, p: &[(f32, f32)], c: Col) {
    let b = blanco(); for k in 1..p.len().saturating_sub(1) { tri(v, [p[0], p[k], p[k + 1]], [b; 3], c); }
}
/// un rectángulo que pasa de un color arriba a otro abajo
pub fn degradado(v: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, c0: Col, c1: Col) {
    let b = blanco();
    for (p, c) in [((x, y), c0), ((x + w, y), c0), ((x + w, y + h), c1), ((x, y), c0), ((x + w, y + h), c1), ((x, y + h), c1)] {
        v.extend_from_slice(&[p.0, p.1, b.0, b.1, c[0], c[1], c[2], c[3]]);
    }
}
/// una imagen entera (su propia textura) centrada en (cx, cy), de ancho `w` y alto `h`, con transparencia `a`
pub fn imagen_r(v: &mut Vec<f32>, cx: f32, cy: f32, w: f32, h: f32, a: f32) {
    for &(u, q) in &[(0.0f32, 0.0f32), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)] {
        v.extend_from_slice(&[cx - w * 0.5 + u * w, cy - h * 0.5 + q * h, u, q, 1.0, 1.0, 1.0, a]);
    }
}
/// una imagen entera (su propia textura) centrada en (cx, cy), de lado `l`, con transparencia `a`
pub fn imagen(v: &mut Vec<f32>, cx: f32, cy: f32, l: f32, a: f32) {
    let h = l * 0.5;
    for &(u, w) in &[(0.0f32, 0.0f32), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)] {
        v.extend_from_slice(&[cx - h + u * l, cy - h + w * l, u, w, 1.0, 1.0, 1.0, a]);
    }
}
pub fn disco(v: &mut Vec<f32>, cx: f32, cy: f32, r: f32, c: Col) {
    let b = blanco(); let n = 28;
    for k in 0..n {
        let (a0, a1) = (k as f32 / n as f32 * std::f32::consts::TAU, (k + 1) as f32 / n as f32 * std::f32::consts::TAU);
        tri(v, [(cx, cy), (cx + r * a0.cos(), cy + r * a0.sin()), (cx + r * a1.cos(), cy + r * a1.sin())], [b; 3], c);
    }
}
pub fn anillo(v: &mut Vec<f32>, cx: f32, cy: f32, r: f32, grosor: f32, c: Col) {
    let b = blanco(); let n = 36; let ri = r - grosor;
    for k in 0..n {
        let (a0, a1) = (k as f32 / n as f32 * std::f32::consts::TAU, (k + 1) as f32 / n as f32 * std::f32::consts::TAU);
        let (p0, p1) = ((cx + r * a0.cos(), cy + r * a0.sin()), (cx + r * a1.cos(), cy + r * a1.sin()));
        let (q0, q1) = ((cx + ri * a0.cos(), cy + ri * a0.sin()), (cx + ri * a1.cos(), cy + ri * a1.sin()));
        tri(v, [p0, p1, q1], [b; 3], c); tri(v, [p0, q1, q0], [b; 3], c);
    }
}
/// texto monoespaciado de alto `t` px; devuelve el ancho
pub fn texto(v: &mut Vec<f32>, x: f32, y: f32, t: f32, c: Col, s: &str) -> f32 {
    let w = t * 0.8; let paso = w * 0.64; let mut cx = x;
    for ch in s.bytes() {
        if ch != b' ' {
            let (ux, uy) = celda(ch); let (u0, v0, u1, v1) = (ux / AW, uy / AH, (ux + 32.0) / AW, (uy + 40.0) / AH);
            let (x0, x1) = (cx - (w - paso) * 0.5, cx - (w - paso) * 0.5 + w);
            tri(v, [(x0, y), (x1, y), (x1, y + t)], [(u0, v0), (u1, v0), (u1, v1)], c);
            tri(v, [(x0, y), (x1, y + t), (x0, y + t)], [(u0, v0), (u1, v1), (u0, v1)], c);
        }
        cx += paso;
    }
    cx - x
}
pub fn ancho(t: f32, s: &str) -> f32 { s.len() as f32 * t * 0.8 * 0.64 }
/// texto con sombra (legible sobre el cielo y el pasto)
pub fn texto_sombra(v: &mut Vec<f32>, x: f32, y: f32, t: f32, c: Col, s: &str) -> f32 {
    let o = (t * 0.07).max(1.0);
    texto(v, x + o, y + o, t, [0.0, 0.0, 0.0, c[3] * 0.7], s);
    texto(v, x, y, t, c, s)
}

/// el atlas de letras finas (Inter Display, proporcional: herramientas/letras.py)
pub const TEX_LETRAS: i64 = 901;
/// la celda de una letra en el atlas fino: ASCII y después las de castellano (EXTRA)
fn letra(ch: char) -> Option<usize> {
    let n = ch as u32;
    if (32..127).contains(&n) { Some((n - 32) as usize) } else { crate::letras::EXTRA.chars().position(|e| e == ch).map(|k| 95 + k) }
}
/// texto fino: `alto` es el tamaño de la letra en píxeles, `esp` espacio extra entre letras; devuelve el ancho
pub fn texto_fino(v: &mut Vec<f32>, x: f32, y: f32, alto: f32, esp: f32, c: Col, s: &str) -> f32 {
    use crate::letras::*;
    let k = alto / TAM; let mut px = x;
    for ch in s.chars() {
        let Some(i) = letra(ch) else { continue };
        let (cu, cv) = ((i % 16) as f32 * CELDA / 1024.0, (i / 16) as f32 * CELDA / 512.0);
        let (x0, y0) = (px - IZQ * k, y - BASE * k + alto * 0.78); let (x1, y1) = (x0 + CELDA * k, y0 + CELDA * k);
        let (u1, v1) = (cu + CELDA / 1024.0, cv + CELDA / 512.0);
        for &(xx, yy, uu, vv) in &[(x0, y0, cu, cv), (x1, y0, u1, cv), (x1, y1, u1, v1), (x0, y0, cu, cv), (x1, y1, u1, v1), (x0, y1, cu, v1)] {
            v.extend_from_slice(&[xx, yy, uu, vv, c[0], c[1], c[2], c[3]]);
        }
        px += AVANCE[i] as f32 * k + esp;
    }
    px - x - esp
}
pub fn ancho_fino(alto: f32, esp: f32, s: &str) -> f32 {
    use crate::letras::*;
    let k = alto / TAM; let mut w = 0.0;
    for ch in s.chars() { if let Some(i) = letra(ch) { w += AVANCE[i] as f32 * k + esp; } }
    (w - esp).max(0.0)
}
