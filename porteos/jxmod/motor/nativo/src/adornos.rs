//! Los paneles, títulos y botones del HUD, minimalistas: paneles oscuros planos con una línea fina de color arriba,
//! esquinas apenas redondeadas, títulos con una sombra chiquita y botones planos del color de lo que hacen.
use super::*;


/// un cartel decorado en (x, y, w, h) del color `tono`; `alfa` lo apaga entero (para entrar y salir); `t`: el reloj
pub fn cartel(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, _t: f32, tono: [f32; 3], alfa: f32) {
    // (minimalista: un panel oscuro plano, esquinas apenas redondeadas y una línea fina del color arriba; sin adornos)
    if alfa <= 0.01 || w < 4.0 || h < 4.0 { return; }
    let r = (h.min(w) * 0.04).clamp(2.0, 8.0); let a = alfa;
    l.caja(u, x, y + 2.0, w, h, r, [0.0, 0.0, 0.0, 0.2 * a]);
    l.caja(u, x, y, w, h, r, [0.055, 0.06, 0.075, 0.88 * a]);
    let ac = claro(tono); l.rect(u, x + r, y, w - r * 2.0, (h * 0.012).clamp(2.0, 3.0), [ac[0], ac[1], ac[2], 0.95 * a]);
}
/// el color de un panel, aclarado para la línea de arriba
fn claro(c: [f32; 3]) -> [f32; 3] { let m = c[0].max(c[1]).max(c[2]).max(0.05); [(c[0] / m * 0.92).min(1.0), (c[1] / m * 0.92).min(1.0), (c[2] / m * 0.92).min(1.0)] }
/// un título: el texto con una sombra chiquita, centrado en cx
pub fn titulo(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, tam: f32, col: [f32; 4], s: &str) {
    let x = cx - l.ancho(tam, s) / 2.0; let o = (tam * 0.05).max(1.0);
    l.texto(u, x, y + o, tam, [0.0, 0.0, 0.0, 0.35 * col[3]], s); l.texto(u, x, y, tam, col, s);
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
    // (plano: el color, esquinas apenas redondeadas, una sombra mínima y el texto blanco)
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let ra = (h * 0.14).clamp(2.0, 8.0);
    l.caja(u, x, y + 2.0, w, h, ra, [0.0, 0.0, 0.0, 0.2 * col[3]]);
    l.caja(u, x, y, w, h, ra, [col[0] * 0.92, col[1] * 0.92, col[2] * 0.92, col[3]]);
    let t = (h * 0.34).min(w * 0.84 / l.ancho(1.0, s).max(0.01)); l.texto(u, x + (w - l.ancho(t, s)) / 2.0, y + (h - t) / 2.0, t, [1.0, 1.0, 1.0, col[3].max(0.6)], s);
}
