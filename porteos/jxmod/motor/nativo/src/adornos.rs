//! Los paneles, títulos y botones del HUD (skill «disenador-ui»): vidrio plano + minimalismo. Paneles translúcidos con un
//! borde de 1 px y sin brillos, botones planos del color, etiquetas finas, texto blanco con una sombra suave y un
//! acento por contexto. `kit` tiene los tokens (colores, radios) y las piezas; las funciones de abajo usan el kit.
use super::*;

pub mod kit {
    use super::*;
    /// (tokens) vidrio plano: el panel (tinte oscuro translúcido), la casilla, la casilla resaltada, el borde fino y los textos
    pub const VIDRIO: [f32; 3] = [0.07, 0.1, 0.15];
    pub const POZO: [f32; 3] = [0.07, 0.1, 0.15];
    pub const CARTA: [f32; 3] = [1.0, 1.0, 1.0];
    pub const CARTA_HI: [f32; 3] = [1.0, 1.0, 1.0];
    pub const CONTORNO: [f32; 3] = [0.03, 0.05, 0.09];
    pub const LINEA: [f32; 4] = [1.0, 1.0, 1.0, 0.16];
    pub const TXT: [f32; 3] = [1.0, 1.0, 1.0];
    pub const TXT2: [f32; 3] = [0.78, 0.84, 0.92];
    /// (los acentos —uno por contexto— y los estados)
    pub const AGUA: [f32; 3] = [0.38, 0.86, 0.97];
    pub const VERDE: [f32; 3] = [0.42, 0.9, 0.55];
    pub const ROSA: [f32; 3] = [0.99, 0.5, 0.75];
    pub const ORO: [f32; 3] = [1.0, 0.8, 0.32];
    pub const ROJO: [f32; 3] = [0.97, 0.38, 0.42];
    pub const AZUL: [f32; 3] = [0.45, 0.66, 1.0];
    pub const VIOLETA: [f32; 3] = [0.7, 0.58, 1.0];
    pub fn c(c: [f32; 3], a: f32) -> [f32; 4] { [c[0], c[1], c[2], a] }
    fn mez(a: [f32; 3], b: [f32; 3], k: f32) -> [f32; 3] { [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] }
    /// el radio de una pieza según su alto (iguales en piezas del mismo nivel)
    pub fn radio(h: f32) -> f32 { (h * 0.26).clamp(3.0, 18.0) }
    /// un texto con una sombra suave (minimal: sin contorno grueso)
    pub fn texto(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, tam: f32, col: [f32; 4], s: &str) {
        let o = (tam * 0.05).clamp(1.0, 2.0); l.texto(u, x, y + o, tam, [0.0, 0.02, 0.06, 0.45 * col[3]], s); l.texto(u, x, y, tam, col, s);
    }
    /// el panel de vidrio plano: una sombra muy suave, el tinte translúcido, una veladura apenas más clara arriba y el borde de 1 px
    pub fn panel(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], a: f32) {
        let (x, y, w, h) = (r[0], r[1], r[2], r[3]); if a <= 0.01 || w < 4.0 || h < 4.0 { return; }
        let ra = radio(h.min(w) * 0.35).max(10.0);
        l.caja(u, x, y + 3.0, w, h, ra, [0.0, 0.0, 0.0, 0.12 * a]);
        l.caja(u, x - 1.0, y - 1.0, w + 2.0, h + 2.0, ra + 1.0, [1.0, 1.0, 1.0, 0.2 * a]);
        l.caja(u, x, y, w, h, ra, c(VIDRIO, 0.62 * a));
        l.rect4(u, x + ra * 0.5, y + 1.0, w - ra, (h * 0.35).min(ra * 3.0), [[1.0, 1.0, 1.0, 0.06 * a], [1.0, 1.0, 1.0, 0.06 * a], [1.0, 1.0, 1.0, 0.0], [1.0, 1.0, 1.0, 0.0]]);
    }
    /// una casilla de vidrio plano; elegida: el borde y una veladura del acento
    pub fn tarjeta(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], elegida: Option<[f32; 3]>, a: f32) {
        let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let ra = radio(h);
        match elegida {
            Some(ac) => { l.caja(u, x - 1.5, y - 1.5, w + 3.0, h + 3.0, ra + 1.5, c(ac, 0.95 * a)); l.caja(u, x, y, w, h, ra, c(mez(VIDRIO, ac, 0.32), 0.8 * a)); }
            None => { l.caja(u, x - 1.0, y - 1.0, w + 2.0, h + 2.0, ra + 1.0, [1.0, 1.0, 1.0, 0.16 * a]); l.caja(u, x, y, w, h, ra, [1.0, 1.0, 1.0, 0.07 * a]); }
        }
    }
    /// cómo se ve un botón
    #[derive(Clone, Copy)]
    pub enum Estilo { Primario([f32; 3]), Secundario, Peligro, Apagado }
    /// un texto centrado en la caja, achicado hasta que entre (con piso)
    pub fn texto_en(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], s: &str, tam: f32, col: [f32; 4]) {
        let mut t = tam; while t > 6.0 && l.ancho(t, s) > r[2] * 0.86 { t *= 0.93; }
        texto(l, u, r[0] + (r[2] - l.ancho(t, s)) / 2.0, r[1] + (r[3] - t) / 2.0, t, col, s);
    }
    /// ¿texto oscuro encima de este color?
    fn claro(c: [f32; 3]) -> bool { 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.7 }
    /// un botón plano: del color (primario), de vidrio con borde (secundario), rojo o apagado
    pub fn boton(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], s: &str, e: Estilo, a: f32) {
        let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let ra = radio(h) * 1.4;
        match e {
            Estilo::Primario(ac) => { l.caja(u, x, y + 2.0, w, h, ra, [0.0, 0.0, 0.0, 0.14 * a]); l.caja(u, x, y, w, h, ra, c(ac, 0.92 * a)); }
            Estilo::Secundario => { l.caja(u, x - 1.0, y - 1.0, w + 2.0, h + 2.0, ra + 1.0, [1.0, 1.0, 1.0, 0.24 * a]); l.caja(u, x, y, w, h, ra, c(VIDRIO, 0.55 * a)); }
            Estilo::Peligro => { l.caja(u, x, y + 2.0, w, h, ra, [0.0, 0.0, 0.0, 0.14 * a]); l.caja(u, x, y, w, h, ra, c(ROJO, 0.9 * a)); }
            Estilo::Apagado => { l.caja(u, x, y, w, h, ra, c(VIDRIO, 0.3 * a)); }
        }
        let tc = match e { Estilo::Primario(ac) if claro(ac) => [0.05, 0.07, 0.12, a], Estilo::Apagado => c(TXT2, 0.6 * a), _ => c(TXT, a) };
        let mut t = h * 0.4; while t > 6.0 && l.ancho(t, s) > w * 0.86 { t *= 0.93; }
        let tx = x + (w - l.ancho(t, s)) / 2.0; let ty = y + (h - t) / 2.0;
        if tc[0] < 0.5 { l.texto(u, tx, ty, t, tc, s); } else { texto(l, u, tx, ty, t, tc, s); }
    }
    /// el ancho de una etiqueta de alto `h`
    pub fn ancho_etiqueta(l: &Letras, h: f32, s: &str) -> f32 { l.ancho(h * 0.56, s) + h * 0.9 }
    /// una etiqueta plana: el color apenas, el borde fino y el texto del color
    pub fn etiqueta(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, h: f32, s: &str, col: [f32; 3], a: f32) -> f32 {
        let w = ancho_etiqueta(l, h, s);
        l.caja(u, x - 1.0, y - 1.0, w + 2.0, h + 2.0, h / 2.0 + 1.0, c(col, 0.5 * a)); l.caja(u, x, y, w, h, h / 2.0, c(mez(VIDRIO, col, 0.28), 0.85 * a));
        l.texto(u, x + h * 0.45, y + h * 0.2, h * 0.56, c(mez(col, [1.0; 3], 0.35), a), s); w
    }
    /// un título con una parte en el acento («Elegí tu» + «JBuddy»); devuelve el ancho
    #[allow(clippy::too_many_arguments)]
    pub fn titulo2(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, tam: f32, a_txt: &str, b_txt: &str, ac: [f32; 3], a: f32) -> f32 {
        let w1 = l.ancho(tam, a_txt); let esp = if a_txt.is_empty() { 0.0 } else { tam * 0.28 };
        texto(l, u, x, y, tam, c(TXT, a), a_txt); texto(l, u, x + w1 + esp, y, tam, c(ac, a), b_txt); w1 + esp + l.ancho(tam, b_txt)
    }
    /// una barra plana (vida, progreso)
    pub fn barra(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], f: f32, col: [f32; 3], a: f32) {
        let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let f = f.clamp(0.0, 1.0);
        l.caja(u, x, y, w, h, h / 2.0, [1.0, 1.0, 1.0, 0.14 * a]);
        if f > 0.0 { liquido(l, u, x, y, (w * f).max(h), h, col, a); }
    }
    /// lo lleno de una barra (de `x` a `x + w`)
    pub fn liquido(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, col: [f32; 3], a: f32) { l.caja(u, x, y, w, h, h / 2.0, c(col, 0.95 * a)); }
    /// girar y escalar lo dibujado desde `desde` (vértices de 8 floats) alrededor de (cx, cy): botones inclinados que se
    /// mecen, el pop al aparecer (la interfaz «viva», como un menú en 3D)
    pub fn girar(u: &mut [f32], desde: usize, cx: f32, cy: f32, ang: f32, esc: f32) {
        let (s, c) = ang.sin_cos();
        let n = u.len(); for v in u[desde.min(n)..].chunks_mut(8) { if v.len() < 2 { break; } let (x, y) = (v[0] - cx, v[1] - cy); v[0] = cx + (x * c - y * s) * esc; v[1] = cy + (x * s + y * c) * esc; }
    }
    /// un botón inclinado que se mece (`k`: cuál es, para que no se muevan todos iguales; `t`: el reloj)
    #[allow(clippy::too_many_arguments)]
    pub fn boton_vivo(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], s: &str, e: Estilo, a: f32, t: f32, k: usize) {
        let d = u.len(); boton(l, u, r, s, e, a);
        let base = if k % 2 == 0 { -0.035 } else { 0.03 }; let ang = base + 0.018 * (t * 1.6 + k as f32 * 1.3).sin();
        girar(u, d, r[0] + r[2] / 2.0, r[1] + r[3] / 2.0, ang, 1.0 + 0.015 * (t * 2.1 + k as f32).sin());
    }
    /// un rombo (el ícono del costado de las barras anime): borde y relleno
    pub fn rombo(l: &Letras, u: &mut Vec<f32>, cx: f32, cy: f32, r: f32, borde: [f32; 4], relleno: [f32; 4]) {
        for (rr, col) in [(r, borde), (r * 0.72, relleno)] {
            l.tri(u, [(cx - rr, cy), (cx, cy - rr), (cx + rr, cy)], [col; 3]); l.tri(u, [(cx - rr, cy), (cx + rr, cy), (cx, cy + rr)], [col; 3]);
        }
    }
    /// un pincelazo de tinta estilo anime (la banda negra con púas y trazos en las puntas, con el filo azul) centrado en
    /// (cx, cy) de `w` × `h`; las púas respiran con `t`; `sem` cambia la forma
    #[allow(clippy::too_many_arguments)]
    pub fn tinta(l: &Letras, u: &mut Vec<f32>, cx: f32, cy: f32, w: f32, h: f32, t: f32, sem: u32, a: f32) {
        let hs = |i: u32| { let mut x = i.wrapping_mul(2654435761) ^ sem.wrapping_mul(40503).wrapping_add(17); x ^= x >> 15; x = x.wrapping_mul(2246822519); x ^= x >> 13; (x & 0xffff) as f32 / 65535.0 };
        let (x0, x1, y0, y1) = (cx - w / 2.0, cx + w / 2.0, cy - h / 2.0, cy + h / 2.0); let sk = h * 0.6;
        let forma = |u: &mut Vec<f32>, dx: f32, dy: f32, col: [f32; 4]| {
            let p = |x: f32, y: f32| (x + dx, y + dy);
            l.tri(u, [p(x0 + sk, y0), p(x1, y0), p(x1 - sk, y1)], [col; 3]); l.tri(u, [p(x0 + sk, y0), p(x1 - sk, y1), p(x0, y1)], [col; 3]);
            let n = 10u32; let paso = (w - sk) / n as f32;
            for k in 0..n { let bx = x0 + sk + (k as f32 + 0.5) * paso; let bw = paso * 0.62; let res = 1.0 + 0.1 * (t * 3.0 + k as f32 * 1.7).sin();
                let lt = h * (0.25 + 0.95 * hs(k)) * res; let tx = bx + (hs(k + 50) - 0.65) * paso * 2.0;
                l.tri(u, [p(bx - bw, y0 + 1.0), p(bx + bw, y0 + 1.0), p(tx, y0 - lt)], [col; 3]);
                if k % 2 == 1 { let lb = h * (0.2 + 0.6 * hs(k + 90)) * res; let bx2 = bx - sk * 0.9; l.tri(u, [p(bx2 - bw, y1 - 1.0), p(bx2 + bw, y1 - 1.0), p(bx2 + (hs(k + 70) - 0.35) * paso * 2.0, y1 + lb)], [col; 3]); } }
            l.tri(u, [p(x0 + sk * 0.6, y0 + h * 0.1), p(x0, y1), p(x0 - w * 0.17, cy + h * 0.55)], [col; 3]);
            l.tri(u, [p(x0 + sk, y0), p(x0 + sk * 0.5, cy), p(x0 - w * 0.1, y0 - h * 0.45)], [col; 3]);
            l.tri(u, [p(x1, y0), p(x1 - sk * 0.5, y1 - h * 0.1), p(x1 + w * 0.13, y0 - h * 0.35)], [col; 3]);
            l.tri(u, [p(x1 - sk, y1), p(x1 - sk * 0.4, cy), p(x1 + w * 0.07, y1 + h * 0.45)], [col; 3]);
        };
        forma(u, 2.0, -2.0, [0.3, 0.5, 1.0, 0.6 * a]); forma(u, -1.0, 1.5, [0.05, 0.1, 0.25, 0.5 * a]); forma(u, 0.0, 0.0, [0.02, 0.03, 0.07, 0.94 * a]);
    }
    /// el reloj de la interfaz (segundos; para que todo se mueva sin pasar el tiempo por cada función)
    pub fn reloj() -> f32 { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| (d.as_millis() % 1_000_000) as f32 / 1000.0).unwrap_or(0.0) }
    /// ¿el punto está adentro de la caja?
    pub fn dentro(r: [f32; 4], x: f32, y: f32) -> bool { x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3] }
}

/// un cartel en (x, y, w, h) del color `tono` (el acento: una línea fina arriba); `alfa` lo apaga entero; `t`: el reloj
pub fn cartel(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, _t: f32, tono: [f32; 3], alfa: f32) {
    if alfa <= 0.01 || w < 4.0 || h < 4.0 { return; }
    kit::panel(l, u, [x, y, w, h], alfa);
    let ac = claro(tono); let ra = kit::radio(h.min(w) * 0.35).max(10.0);
    l.rect(u, x + ra, y + 2.0, w - ra * 2.0, 2.0, [ac[0], ac[1], ac[2], 0.9 * alfa]);
}
/// el color de un panel, aclarado para la línea de arriba
fn claro(c: [f32; 3]) -> [f32; 3] { let m = c[0].max(c[1]).max(c[2]).max(0.05); [(c[0] / m * 0.92).min(1.0), (c[1] / m * 0.92).min(1.0), (c[2] / m * 0.92).min(1.0)] }
/// un título: el texto con una sombra chiquita, centrado en cx
pub fn titulo(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, tam: f32, col: [f32; 4], s: &str) {
    let w = l.ancho(tam, s); let x = cx - w / 2.0;
    // (los grandes, con el pincelazo de tinta anime detrás, que respira y se inclina un poco)
    // (los grandes, en una cinta con las puntas dobladas, de un color según el título)
    if tam > 34.0 { let cs = [[0.93, 0.33, 0.55], [0.3, 0.52, 0.95], [0.55, 0.4, 0.92], [0.2, 0.68, 0.55]]; let k = s.chars().map(|c| c as usize).sum::<usize>() % 4;
        super::inventos::cinta(l, u, cx, y, tam, s, cs[k], col[3]); return; }
    kit::texto(l, u, x, y, tam, col, s);
}
/// un texto chico con sombra, centrado en cx
pub fn sub(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, tam: f32, col: [f32; 4], s: &str) {
    let x = cx - l.ancho(tam, s) / 2.0; let o = (tam * 0.08).max(1.0);
    l.texto(u, x + o, y + o, tam, [0.0, 0.03, 0.1, 0.6 * col[3]], s); l.texto(u, x, y, tam, col, s);
}
/// un cartel de título: el cartel a la medida del título y la línea de abajo, centrado arriba en cx
#[allow(clippy::too_many_arguments)]
pub fn cartel_titulo(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, th: f32, arriba: &str, abajo: &str, t: f32, tono: [f32; 3], alfa: f32) {
    let an = l.ancho(th, arriba).max(l.ancho(th * 0.46, abajo)) + th * 2.2; let h = th * if abajo.is_empty() { 1.55 } else { 2.15 };
    cartel(l, u, cx - an / 2.0, y, an, h, t, tono, alfa);
    kit::texto(l, u, cx - l.ancho(th, arriba) / 2.0, y + th * 0.2, th, [1.0, 1.0, 1.0, alfa], arriba);
    if !abajo.is_empty() { kit::texto(l, u, cx - l.ancho(th * 0.46, abajo) / 2.0, y + th * 1.28, th * 0.46, kit::c(kit::AGUA, alfa), abajo); }
}
/// un botón del color de lo que hace (primario del kit; los grises y apagados como secundarios)
pub fn boton(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], s: &str, col: [f32; 4]) {
    let sat = col[0].max(col[1]).max(col[2]) - col[0].min(col[1]).min(col[2]);
    let e = if sat < 0.3 { kit::Estilo::Secundario } else { kit::Estilo::Primario([col[0], col[1], col[2]]) };
    kit::boton(l, u, r, s, e, col[3]);
}
