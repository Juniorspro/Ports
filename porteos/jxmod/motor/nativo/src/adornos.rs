//! Los adornos del HUD navideño (Frutiger Aero de dibujo animado, como el menú): los carteles tienen sombra, borde grueso
//! oscuro y filo celeste, vidrio que brilla arriba, nieve sobre el borde de arriba, acebo con bayas en las esquinas, la
//! tira de bastón de caramelo abajo y lucecitas a los costados que titilan; los títulos van con contorno (se leen sobre
//! cualquier cosa) y los botones con borde, brillo y una nevadita arriba.
use super::*;

fn hs(k: usize, s: usize) -> f32 { let mut h = (k as u32).wrapping_mul(2654435761) ^ (s as u32).wrapping_mul(40503); h ^= h >> 15; h = h.wrapping_mul(2246822519); h ^= h >> 13; (h & 0xffff) as f32 / 65536.0 }
const LUCES: [[f32; 3]; 4] = [[1.0, 0.25, 0.2], [1.0, 0.85, 0.25], [0.3, 1.0, 0.45], [0.35, 0.7, 1.0]];

/// un cartel decorado en (x, y, w, h) del color `tono`; `alfa` lo apaga entero (para entrar y salir); `t`: el reloj
pub fn cartel(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, t: f32, tono: [f32; 3], alfa: f32) {
    if alfa <= 0.01 || w < 4.0 || h < 4.0 { return; }
    // (los adornos van a la medida de un cartel común aunque el panel sea enorme)
    let dh = h.min(w * 0.3).min(110.0); let ra = (dh * 0.32).min(w * 0.2); let b = (dh * 0.06).clamp(2.0, 9.0); let a = alfa;
    // (la sombra, el borde grueso de dibujo animado y el filo celeste del vidrio)
    l.caja(u, x + b * 0.7, y + b * 1.6, w, h, ra, [0.0, 0.02, 0.08, 0.32 * a]);
    l.caja(u, x - b, y - b, w + b * 2.0, h + b * 2.0, ra + b, [0.02, 0.05, 0.14, 0.96 * a]);
    l.caja(u, x - b * 0.4, y - b * 0.4, w + b * 0.8, h + b * 0.8, ra + b * 0.4, [0.72, 0.92, 1.0, 0.95 * a]);
    // (el cuerpo con un falso degradé: más oscuro abajo) y el brillo de vidrio arriba
    l.caja(u, x, y, w, h, ra, [tono[0], tono[1], tono[2], 0.95 * a]);
    l.caja(u, x + b * 0.5, y + h * 0.52, w - b, h * 0.46, ra * 0.8, [tono[0] * 0.7, tono[1] * 0.7, tono[2] * 0.75, 0.55 * a]);
    l.caja(u, x + b * 1.2, y + b * 0.7, w - b * 2.4, h * 0.36, ra * 0.7, [1.0, 1.0, 1.0, 0.2 * a]);
    // (la tira de bastón de caramelo abajo, dentro del borde)
    let sh = (dh * 0.075).max(2.5); let paso = sh * 1.5; let x0 = x + ra * 0.7; let x1 = x + w - ra * 0.7; let n = ((x1 - x0) / paso).max(0.0) as usize;
    let yb = y + h - sh * 1.55; let off = (x1 - x0 - n as f32 * paso) / 2.0;
    for k in 0..n { let c = if k % 2 == 0 { [0.88, 0.1, 0.14, 0.95 * a] } else { [1.0, 1.0, 1.0, 0.95 * a] }; l.rect(u, x0 + off + k as f32 * paso, yb, paso + 0.5, sh, c); }
    // (la nieve sobre el borde de arriba: bollitos de distintos tamaños, con su sombrita)
    let nd = ((w - ra) / (dh * 0.2)).max(3.0) as usize;
    for k in 0..nd { let fx = x + ra * 0.45 + (w - ra * 0.9) * (k as f32 + 0.5) / nd as f32; let r = dh * (0.07 + 0.06 * hs(k, 1));
        l.disco(u, fx, y - b * 0.55 + r * 0.25, r, [0.55, 0.7, 0.85, 0.5 * a]); l.disco(u, fx, y - b * 0.7, r, [1.0, 1.0, 1.0, 0.98 * a]); }
    // (acebo en las dos esquinas de arriba: dos hojas y tres bayas con brillo)
    let hr = (dh * 0.14).max(4.0);
    for (cx, s) in [(x + ra * 0.55, 1.0f32), (x + w - ra * 0.55, -1.0)] { let cy = y + b * 0.1;
        l.disco(u, cx - s * hr * 0.75, cy - hr * 0.05, hr * 1.06, [0.02, 0.12, 0.05, a]); l.disco(u, cx - s * hr * 0.75, cy - hr * 0.05, hr * 0.9, [0.1, 0.55, 0.2, a]);
        l.disco(u, cx + s * hr * 0.6, cy + hr * 0.35, hr * 0.96, [0.02, 0.12, 0.05, a]); l.disco(u, cx + s * hr * 0.6, cy + hr * 0.35, hr * 0.8, [0.14, 0.62, 0.24, a]);
        for (dx, dy) in [(0.0f32, -0.15f32), (0.36, 0.2), (-0.3, 0.3)] { let (bx, by) = (cx + s * dx * hr, cy + dy * hr);
            l.disco(u, bx, by, hr * 0.36, [0.45, 0.02, 0.05, a]); l.disco(u, bx, by, hr * 0.3, [0.92, 0.1, 0.12, a]); l.disco(u, bx - hr * 0.08, by - hr * 0.09, hr * 0.09, [1.0, 1.0, 1.0, 0.85 * a]); } }
    // (las lucecitas a los costados: titilan de a una)
    for (i, sx) in [x - b * 0.35, x + w + b * 0.35].iter().enumerate() { for k in 0..3 { let cy = y + h * (0.32 + k as f32 * 0.2); let c = LUCES[(k + i * 2) % 4];
        let p = 0.55 + 0.45 * (t * 3.1 + k as f32 * 2.1 + i as f32 * 1.3).sin(); let r = (dh * 0.045).max(2.0);
        l.disco(u, *sx, cy, r * 2.4, [c[0], c[1], c[2], 0.22 * p * a]); l.disco(u, *sx, cy, r, [c[0], c[1], c[2], (0.5 + 0.5 * p) * a]); } }
}
/// un título con contorno oscuro (y su sombra), centrado en cx
pub fn titulo(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, tam: f32, col: [f32; 4], s: &str) {
    let x = cx - l.ancho(tam, s) / 2.0; let o = (tam * 0.06).max(1.0); let osc = [0.02, 0.06, 0.16, col[3]];
    l.texto(u, x + o * 0.8, y + o * 1.8, tam, [0.0, 0.02, 0.08, 0.45 * col[3]], s);
    for (dx, dy) in [(-1.0f32, 0.0f32), (1.0, 0.0), (0.0, -1.0), (0.0, 1.0), (-0.7, -0.7), (0.7, -0.7), (-0.7, 0.7), (0.7, 0.7)] { l.texto(u, x + dx * o, y + dy * o, tam, osc, s); }
    l.texto(u, x, y, tam, col, s);
}
/// un texto chico con sombra, centrado en cx
pub fn sub(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, tam: f32, col: [f32; 4], s: &str) {
    let x = cx - l.ancho(tam, s) / 2.0; let o = (tam * 0.08).max(1.0);
    l.texto(u, x + o, y + o, tam, [0.0, 0.03, 0.1, 0.6 * col[3]], s); l.texto(u, x, y, tam, col, s);
}
/// un cartel de título: el cartel a la medida del título y la línea de abajo, centrado arriba en cx
pub fn cartel_titulo(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, th: f32, arriba: &str, abajo: &str, t: f32, tono: [f32; 3], alfa: f32) {
    let an = l.ancho(th, arriba).max(l.ancho(th * 0.46, abajo)) + th * 2.2; let h = th * if abajo.is_empty() { 1.55 } else { 2.15 };
    cartel(l, u, cx - an / 2.0, y, an, h, t, tono, alfa);
    titulo(l, u, cx, y + th * 0.2, th, [1.0, 1.0, 1.0, alfa], arriba);
    if !abajo.is_empty() { sub(l, u, cx, y + th * 1.28, th * 0.46, [0.86, 0.95, 1.0, alfa], abajo); }
}
/// un botón: sombra, borde oscuro, filo claro, color, brillo, nevadita arriba y el texto con contorno
pub fn boton(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], s: &str, col: [f32; 4]) {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let ra = h * 0.32; let b = (h * 0.07).clamp(2.0, 6.0);
    l.caja(u, x + b * 0.5, y + b * 1.3, w, h, ra, [0.0, 0.02, 0.08, 0.3]);
    l.caja(u, x - b, y - b, w + b * 2.0, h + b * 2.0, ra + b, [0.02, 0.05, 0.14, 0.95]);
    l.caja(u, x - b * 0.35, y - b * 0.35, w + b * 0.7, h + b * 0.7, ra + b * 0.35, [0.85, 0.95, 1.0, 0.9]);
    l.caja(u, x, y, w, h, ra, col);
    l.caja(u, x + b, y + h * 0.5, w - b * 2.0, h * 0.46, ra * 0.8, [col[0] * 0.72, col[1] * 0.72, col[2] * 0.72, 0.5]);
    l.caja(u, x + b * 1.2, y + b * 0.6, w - b * 2.4, h * 0.38, ra * 0.7, [1.0, 1.0, 1.0, 0.24]);
    for k in 0..4 { let fx = x + ra * 0.6 + (w - ra * 1.2) * (k as f32 + 0.5) / 4.0; l.disco(u, fx, y - b * 0.6, h * (0.07 + 0.04 * hs(k, 7)), [1.0, 1.0, 1.0, 0.95]); }
    let t = (h * 0.38).min(w * 0.86 / l.ancho(1.0, s).max(0.01)); titulo(l, u, x + w / 2.0, y + (h - t) / 2.0, t, [1.0, 1.0, 1.0, 1.0], s);
}
