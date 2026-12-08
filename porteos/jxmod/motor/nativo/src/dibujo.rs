//! El menú navideño (Ajustes → Controles → Menú navideño): el mismo kit de aero.rs dibujado como un dibujo animado limpio
//! —el borde grueso azul marino, los colores planos con la sombra de corte (cel-shading), el brillo duro de burbuja con su
//! destello, la sombra pegada atrás y el acebo navideño—, con las letras blancas con el borde de tinta. Las medidas y lo que
//! se toca son las de aero.rs: sólo cambia cómo se ve. Encima del fondo: la nieve que cae y unas burbujas que suben.
use super::{camino, circulo, hex, hexa, blanco, Aero, BLANCO, TXT};
use crate::pincel::{Cara, Col, Pincel};
use std::sync::atomic::{AtomicBool, Ordering};
use std::cell::RefCell;

/// las piezas del menú navideño (activos/navidad_ui): hechas con IA en el estilo de la maqueta del dueño —vidrio celeste
/// con gotas y borde azul marino, la cápsula con el acebo y la campana en la punta, la dorada, la burbuja, el botón chico, el
/// panel con el acebo y el moño con la campana—, sin fondo. Se estiran por partes (las puntas y los adornos no se deforman).
/// Sin ellas (todavía no subidas), el dibujo animado hecho a mano de abajo
pub const PIEZAS: [(&str, &[u8]); 9] = [
    ("barra", include_bytes!("../activos/navidad_ui/barra_px.png")),
    ("amigos", include_bytes!("../activos/navidad_ui/amigos_px.png")),
    // (en pixel art —herramientas/ui_pixel.py—: el mismo armado que las de IA de antes, dibujadas chicas y agrandadas ×4)
    ("boton", include_bytes!("../activos/navidad_ui/boton_px.png")), ("oro", include_bytes!("../activos/navidad_ui/oro_px.png")),
    ("chico", include_bytes!("../activos/navidad_ui/chico_px.png")), ("burbuja", include_bytes!("../activos/navidad_ui/burbuja_px.png")),
    ("panel", include_bytes!("../activos/navidad_ui/panel_px.png")), ("mono", include_bytes!("../activos/navidad_ui/mono_px.png")),
    // (el botón «JUGAR» en pixel art, ancho como las barras: 12 cuadros de 180 × 26 agrandados ×4, uno abajo del otro)
    ("jugar_pixel", include_bytes!("../activos/navidad_ui/jugar_pixel_atlas.png")),
];
/// el botón «JUGAR» en pixel art, el cuadro `f` (0..12) estirado en `r` (proporción 180:26); false si todavía no se subió
pub fn jugar_pixel(p: &mut Pincel, r: [f32; 4], f: usize, c: Col) -> bool {
    let Some((tex, tw, th)) = pieza("jugar_pixel") else { return false };
    let (fw, fh) = (720.0, 104.0); let f = f % 12; let (sx, sy) = (0.0, f as f32 * fh);
    // (medio píxel de margen adentro: que el filtro no traiga el cuadro de al lado)
    let (u0, v0, u1, v1) = ((sx + 0.5) / tw, (sy + 0.5) / th, (sx + fw - 0.5) / tw, (sy + fh - 0.5) / th);
    p.quad(tex, [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [c; 4]);
    true
}
pub fn pieza_bytes(n: &str) -> Option<&'static [u8]> { PIEZAS.iter().find(|p| p.0 == n).map(|p| p.1) }
thread_local! { static SUBIDAS: RefCell<Vec<(&'static str, i64, f32, f32)>> = RefCell::new(vec![]); }
/// (el juego, cada cuadro) las piezas ya subidas: (nombre, textura, ancho, alto)
pub fn poner_piezas(v: Vec<(&'static str, i64, f32, f32)>) { SUBIDAS.with(|s| *s.borrow_mut() = v); }
fn pieza(n: &str) -> Option<(i64, f32, f32)> { SUBIDAS.with(|s| s.borrow().iter().find(|p| p.0 == n).map(|p| (p.1, p.2, p.3))) }
/// la pieza estirada por partes en `r`: `c` = [izquierda, arriba, derecha, abajo] que no se estiran (fracciones de la pieza),
/// a `k` px de pantalla por px de la pieza (menos si no entra)
fn nueve(p: &mut Pincel, pz: (i64, f32, f32), r: [f32; 4], c: [f32; 4], k: f32, col: Col) {
    let (tex, tw, th) = pz; let (x, y, w, h) = (r[0], r[1], r[2], r[3]); if w <= 1.0 || h <= 1.0 { return; }
    let (sl, st, sr, sb) = (c[0] * tw, c[1] * th, c[2] * tw, c[3] * th);
    let k = k.min(if sl + sr > 0.0 { w / (sl + sr) } else { f32::MAX }).min(if st + sb > 0.0 { h / (st + sb) } else { f32::MAX });
    let xs = [x, x + sl * k, x + w - sr * k, x + w]; let ys = [y, y + st * k, y + h - sb * k, y + h];
    let us = [0.0, c[0], 1.0 - c[2], 1.0]; let vs = [0.0, c[1], 1.0 - c[3], 1.0];
    for j in 0..3 { for i in 0..3 {
        if xs[i + 1] - xs[i] < 0.01 || ys[j + 1] - ys[j] < 0.01 { continue; }
        p.quad(tex, [[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]], [[us[i], vs[j]], [us[i + 1], vs[j]], [us[i + 1], vs[j + 1]], [us[i], vs[j + 1]]], [col; 4]);
    } }
}
/// el color de una pieza apretada (un poco más oscura y azul) o normal
fn tinte(apretado: bool) -> Col { if apretado { [0.8, 0.88, 0.96, 1.0] } else { [1.0; 4] } }
/// el panel de vidrio con el acebo abajo a la izquierda, estirado a `r`
fn panel_pz(p: &mut Pincel, pz: (i64, f32, f32), r: [f32; 4], u: f32, col: Col) { nueve(p, pz, r, [0.18, 0.12, 0.06, 0.70], 0.28 * u, col); }
/// el botón chico de vidrio estirado a `r`
fn chico_pz(p: &mut Pincel, pz: (i64, f32, f32), r: [f32; 4], col: Col) { nueve(p, pz, r, [0.3, 0.42, 0.3, 0.42], r[3] / pz.2, col); }
/// la burbuja en el círculo de centro (cx, cy) y radio `ra`
fn burbuja_pz(p: &mut Pincel, pz: (i64, f32, f32), cx: f32, cy: f32, ra: f32, col: Col) { let d = ra * 2.0 / 0.95; p.quad(pz.0, [[cx - d / 2.0, cy - d / 2.0], [cx + d / 2.0, cy - d / 2.0], [cx + d / 2.0, cy + d / 2.0], [cx - d / 2.0, cy + d / 2.0]], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]], [col; 4]); }
/// el moño rojo con la campana (el adorno del logo), de alto `h` con la punta de arriba a la izquierda en (x, y)
pub fn mono(p: &mut Pincel, x: f32, y: f32, h: f32) -> bool {
    let Some((tex, tw, th)) = pieza("mono") else { return false }; let w = h * tw / th;
    p.quad(tex, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]], [[1.0; 4]; 4]); true
}

/// si va el menú navideño (lo pone el juego cada cuadro, de los ajustes)
pub static NAVIDAD: AtomicBool = AtomicBool::new(false);
pub fn activo() -> bool { NAVIDAD.load(Ordering::Relaxed) }

/// la tinta de los bordes
pub const TINTA: Col = hex(0x0d2b5c);
/// los tonos de una pieza: el brillo, el color y la sombra de corte
#[derive(Clone, Copy)]
pub struct Tono { pub luz: Col, pub base: Col, pub sombra: Col }
/// celeste agua (los botones comunes sobre el fondo)
pub const AGUA: Tono = Tono { luz: hex(0xd6f6ff), base: hex(0x5cc8f2), sombra: hex(0x2f98d8) };
/// azul más hondo (donde va letra blanca: los paneles, la barra de abajo)
pub const MAR: Tono = Tono { luz: hex(0x9fe0ff), base: hex(0x2b8fd8), sombra: hex(0x1d6db8) };
/// dorado (lo principal: Empezar partida nueva)
pub const ORO: Tono = Tono { luz: hex(0xfff5bf), base: hex(0xffc93c), sombra: hex(0xf0971a) };
/// rojo (cerrar)
pub const ROJO: Tono = Tono { luz: hex(0xffc2b5), base: hex(0xf2553f), sombra: hex(0xc32b1d) };
/// blanco (los botones de las ventanas)
pub const NIEVE: Tono = Tono { luz: hex(0xffffff), base: hex(0xf6fbff), sombra: hex(0xd6ebf8) };
/// verde (lo que se marca, las barras de progreso)
pub const PINO: Tono = Tono { luz: hex(0xd4ffc2), base: hex(0x52c94a), sombra: hex(0x2f9a3a) };
/// gris (apagado)
pub const PIEDRA: Tono = Tono { luz: hex(0xf4f4f4), base: hex(0xdfe3e8), sombra: hex(0xc7ccd3) };

/// el grosor del borde de tinta
pub fn grosor(u: f32) -> f32 { (2.0 * u).max(1.5) }
fn con_a(c: Col, a: f32) -> Col { [c[0], c[1], c[2], c[3] * a] }
fn oscuro(c: Col, k: f32) -> Col { [c[0] * k, c[1] * k, c[2] * k, c[3]] }

/// la pieza de dibujo animado: la sombra pegada atrás, el borde de tinta, el color plano, la sombra de corte abajo, el
/// brillo de burbuja arriba y el destello. Apretada: baja hasta tapar su sombra y se oscurece un poco
pub fn bulto(p: &mut Pincel, r: [f32; 4], rr: [f32; 4], u: f32, t: &Tono, apretado: bool) {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); if w <= 2.0 || h <= 2.0 { return; }
    let g = grosor(u); let sb = 2.4 * u; let y = if apretado { y + sb * 0.7 } else { y };
    let k = if apretado { 0.88 } else { 1.0 };
    if !apretado { p.relleno(&camino(x, y + sb, w, h, rr), hexa(0x0a1f44, 0.42)); }
    p.relleno(&camino(x, y, w, h, rr), TINTA);
    let (ix, iy, iw, ih) = (x + g, y + g, w - 2.0 * g, h - 2.0 * g); if iw <= 0.0 || ih <= 0.0 { return; }
    let ri = rr.map(|v| (v - g).max(0.0)); let ci = camino(ix, iy, iw, ih, ri);
    p.relleno(&ci, oscuro(t.base, k));
    let rp = p.a_pantalla([ix, iy + ih * 0.58, iw, ih * 0.42 + 2.0]);
    p.con_recorte(rp, |p| p.relleno(&ci, oscuro(t.sombra, k)));
    // (el brillo: una cápsula arriba, metida del borde; y el destello redondo a la izquierda)
    // (pegado arriba y bajito, para no tapar la letra)
    let m = (ih * 0.2).min(10.0 * u).max(2.0 * u); let bh = (ih * 0.24).min(5.5 * u).max(1.5 * u); let (bx, bw) = (ix + m * 1.2, iw - m * 2.4);
    if bw > bh { p.relleno(&camino(bx, iy + (ih * 0.08).min(2.2 * u), bw, bh, [bh * 0.5; 4]), con_a(t.luz, 0.75)); }
    if iw > ih * 1.1 { let rd = (ih * 0.075).clamp(1.2 * u, 4.0 * u); p.relleno(&circulo(ix + m * 0.75, iy + ih * 0.42, rd), blanco(0.95)); }
}

/// el texto blanco (o del color que sea) con el borde de tinta y la sombra dura abajo
pub fn texto_tinta(p: &mut Pincel, cara: Cara, tam: f32, x: f32, base: f32, col: Col, s: &str) -> f32 {
    let d = (tam * 0.09).max(1.0); let tinta = con_a(TINTA, col[3]);
    p.texto(cara, tam, x, base + d * 1.9, tinta, 0.0, s);
    for (dx, dy) in [(-1.0f32, 0.0f32), (1.0, 0.0), (0.0, -1.0), (0.0, 1.0), (-0.7, -0.7), (0.7, -0.7), (-0.7, 0.7), (0.7, 0.7)] {
        p.texto(cara, tam, x + dx * d, base + dy * d, tinta, 0.0, s);
    }
    p.texto(cara, tam, x, base, col, 0.0, s)
}
/// el texto blanco de vidrio (el de las opciones de la maqueta): un borde fino azul petróleo y una sombra suave abajo
pub fn texto_suave(p: &mut Pincel, cara: Cara, tam: f32, x: f32, base: f32, col: Col, s: &str) -> f32 {
    let d = (tam * 0.055).max(0.8); let t = hexa(0x0b3a5c, 0.8 * col[3]);
    p.texto(cara, tam, x + d * 0.4, base + d * 2.2, hexa(0x06243d, 0.45 * col[3]), 0.0, s);
    for (dx, dy) in [(-1.0f32, 0.0f32), (1.0, 0.0), (0.0, -1.0), (0.0, 1.0)] { p.texto(cara, tam, x + dx * d, base + dy * d, t, 0.0, s); }
    p.texto(cara, tam, x, base, col, 0.0, s)
}
/// una burbuja de vidrio (detrás de un ícono); sin la pieza, nada
pub fn burbuja(p: &mut Pincel, cx: f32, cy: f32, ra: f32) { if let Some(pz) = pieza("burbuja") { burbuja_pz(p, pz, cx, cy, ra, [1.0; 4]); } }
/// lo mismo, cortado con «…» si no entra en `max`
pub fn texto_tinta_max(p: &mut Pincel, cara: Cara, tam: f32, x: f32, base: f32, col: Col, s: &str, max: f32) -> f32 {
    if p.at.ancho(cara, tam, 0.0, s) <= max { return texto_tinta(p, cara, tam, x, base, col, s); }
    let mut t: String = s.to_string(); while !t.is_empty() && p.at.ancho(cara, tam, 0.0, &format!("{t}…")) > max { t.pop(); }
    texto_tinta(p, cara, tam, x, base, col, &format!("{}…", t.trim_end()))
}

/// una hoja de acebo (con las puntas) de largo `l`, girada `ang` desde (cx, cy)
fn hoja(cx: f32, cy: f32, l: f32, ang: f32) -> Vec<[f32; 2]> {
    let (c, s) = (ang.cos(), ang.sin()); let n = 10; let an = l * 0.21;
    let q = |t: f32, lado: f32| { let k = (std::f32::consts::PI * t).sin().powf(0.75); let pico = ((t * n as f32).round() as i32 % 2 == 1) as i32 as f32;
        let ww = an * k * (0.82 + 0.4 * pico) * lado; let (ax, ay) = (t * l, ww); [cx + ax * c - ay * s, cy + ax * s + ay * c] };
    let mut v = vec![]; for i in 0..=n { v.push(q(i as f32 / n as f32, 1.0)); } for i in (1..n).rev() { v.push(q(i as f32 / n as f32, -1.0)); } v
}
/// una ramita de acebo: dos hojas con el borde de tinta y la vena, y tres frutos rojos con su brillo. `s`: el largo de la hoja
pub fn acebo(p: &mut Pincel, cx: f32, cy: f32, s: f32, u: f32, giro: f32) {
    let g = grosor(u) * 0.8;
    for a in [giro - 0.62, giro + 0.62] {
        let ho = hoja(cx, cy, s, a); let he = hoja(cx - a.cos() * g, cy - a.sin() * g, s + g * 2.2, a);
        p.relleno(&he, TINTA); p.relleno(&ho, hex(0x37b552));
        let (c, sn) = (a.cos(), a.sin()); let medio = [cx + c * s * 0.55 - sn * s * 0.06, cy + sn * s * 0.55 + c * s * 0.06];
        p.relleno(&hoja(medio[0], medio[1], s * 0.4, a), hexa(0x7fe07a, 0.55));
        p.linea([cx + c * s * 0.1, cy + sn * s * 0.1], [cx + c * s * 0.86, cy + sn * s * 0.86], (0.9 * u).max(1.0), hexa(0x15602c, 0.9));
    }
    let rb = s * 0.2;
    for (dx, dy) in [(-0.16f32, 0.1f32), (0.14, 0.12), (0.0, -0.12)] {
        let (bx, by) = (cx + dx * s, cy + dy * s);
        p.relleno(&circulo(bx, by, rb + g), TINTA); p.relleno(&circulo(bx, by, rb), hex(0xe2312b));
        p.relleno(&circulo(bx + rb * 0.15, by + rb * 0.2, rb * 0.62), hex(0xb31c1c));
        p.relleno(&circulo(bx - rb * 0.32, by - rb * 0.34, rb * 0.28), blanco(0.95));
    }
}

/// la ventana: la sombra pegada, el borde de tinta, la barra de título celeste con su brillo, el título blanco con tinta y
/// el adentro blanco (o azul hondo si va todo «vidrio»: ahí la letra es blanca)
pub fn ventana(p: &mut Pincel, r: [f32; 4], u: f32, o: &super::OpVentana) -> super::Ventana {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let (b, t) = (super::BORDE * u, super::ALTO_TITULO * u); let g = grosor(u);
    let rr = [10.0 * u; 4];
    if let Some(pz) = pieza("panel") {
        // (el panel de vidrio de la maqueta, con su acebo; el título blanco con tinta arriba)
        p.relleno(&camino(x + 3.0 * u, y + 5.0 * u, w - 6.0 * u, h - 6.0 * u, rr), hexa(0x0a1f44, 0.35));
        // (esmerilado de verdad: lo de atrás desenfocado debajo del vidrio)
        p.vidrio(&camino(x + 2.0 * u, y + 2.0 * u, w - 4.0 * u, h * 0.86, rr), hexa(0x0a3a58, 0.0));
        panel_pz(p, pz, r, u, [1.0; 4]);
        let cli = [x + b, y + t, w - 2.0 * b, h - t - b];
        if o.blanco { p.relleno(&camino(cli[0] - g, cli[1] - g, cli[2] + 2.0 * g, cli[3] + 2.0 * g, [6.0 * u; 4]), hexa(0x0d2b5c, 0.85)); p.relleno(&camino(cli[0], cli[1], cli[2], cli[3], [5.0 * u; 4]), hex(0xffffff)); }
        let mut x0 = x + 11.0 * u; let mut atras = None;
        if o.atras { let d = 22.0 * u; let ra = [x0 - 2.0 * u, y + (t - d) / 2.0 + 1.0 * u, d, d]; flecha_volver(p, ra, u, o.apretado == 2); atras = Some(super::agrandar(ra, 6.0 * u, 3.0 * u)); x0 += d + 7.0 * u; }
        if let Some(i) = o.ico { p.icono(i, x0, y + (t - 16.0 * u) / 2.0 + 1.0 * u, 16.0 * u, 2.2, hex(0x0d3d7a)); x0 += 21.0 * u; }
        let d = (t - 4.0 * u).max(8.0 * u); let bx = x + w - b - d - 4.0 * u;
        let tam = 14.0 * u; let base = p.at.base_centrada(Cara::S7, tam, t, y + 1.0 * u, t);
        texto_tinta_max(p, Cara::S7, tam, x0, base, BLANCO, o.titulo, (if o.cerrar { bx } else { x + w - b }) - x0 - 8.0 * u);
        let mut cerrar = None;
        if o.cerrar { let rc = [bx, y + (t - d) / 2.0 + 1.0 * u, d, d]; boton_cerrar(p, rc, u, o.apretado == 1); cerrar = Some([bx - 10.0 * u, y, d + 10.0 * u + b, t + 6.0 * u]); }
        return super::Ventana { r, cliente: cli, cerrar, atras };
    }
    p.relleno(&camino(x, y + 4.0 * u, w, h, rr), hexa(0x0a1f44, 0.45));
    p.relleno(&camino(x, y, w, h, rr), TINTA);
    let (ix, iy, iw, ih) = (x + g, y + g, w - 2.0 * g, h - 2.0 * g); let ri = rr.map(|v| (v - g).max(0.0));
    let ci = camino(ix, iy, iw, ih, ri);
    p.relleno(&ci, if o.blanco { MAR.base } else { hexa(0x1f6fb5, 0.94) });
    // (la barra de título: el celeste con la sombra de corte abajo y el brillo arriba)
    let tb = (t - g).max(0.0);
    p.con_recorte(p.a_pantalla([ix, iy, iw, tb]), |p| { p.relleno(&ci, AGUA.base); });
    p.con_recorte(p.a_pantalla([ix, iy + tb * 0.62, iw, tb * 0.38]), |p| { p.relleno(&ci, AGUA.sombra); });
    p.relleno(&camino(ix + 10.0 * u, iy + tb * 0.12, (iw - 20.0 * u).max(0.0), tb * 0.26, [tb * 0.13; 4]), con_a(AGUA.luz, 0.8));
    p.rect(ix, iy + tb, iw, g, TINTA);
    let cli = [x + b, y + t, w - 2.0 * b, h - t - b];
    if o.blanco {
        p.relleno(&camino(cli[0] - g, cli[1] - g * 0.0, cli[2] + 2.0 * g, cli[3] + g, [5.0 * u; 4]), TINTA);
        p.relleno(&camino(cli[0], cli[1] + g, cli[2], cli[3] - g, [4.0 * u; 4]), hex(0xffffff));
    }
    let mut x0 = x + 9.0 * u; let mut atras = None;
    if o.atras { let d = 22.0 * u; let ra = [x0 - 2.0 * u, y + (t - d) / 2.0, d, d]; flecha_volver(p, ra, u, o.apretado == 2); atras = Some(super::agrandar(ra, 6.0 * u, 3.0 * u)); x0 += d + 7.0 * u; }
    if let Some(i) = o.ico { p.icono(i, x0, y + (t - 16.0 * u) / 2.0, 16.0 * u, 2.2, BLANCO); x0 += 21.0 * u; }
    let d = (t - 6.0 * u).max(8.0 * u); let bx = x + w - b - d - 2.0 * u;
    let tam = 13.5 * u; let base = p.at.base_centrada(Cara::S7, tam, t, y, t);
    texto_tinta_max(p, Cara::S7, tam, x0, base, BLANCO, o.titulo, (if o.cerrar { bx } else { x + w - b }) - x0 - 8.0 * u);
    let mut cerrar = None;
    if o.cerrar { let rc = [bx, y + (t - d) / 2.0 + 0.5 * u, d, d]; boton_cerrar(p, rc, u, o.apretado == 1); cerrar = Some([bx - 10.0 * u, y, d + 10.0 * u + b, t + 6.0 * u]); }
    super::Ventana { r, cliente: cli, cerrar, atras }
}

/// cerrar: la burbuja roja con la cruz blanca con tinta
pub fn boton_cerrar(p: &mut Pincel, r: [f32; 4], u: f32, apretado: bool) {
    let d = r[2].min(r[3]); let (x, y) = (r[0] + (r[2] - d) / 2.0, r[1] + (r[3] - d) / 2.0);
    if let Some(pz) = pieza("burbuja") { burbuja_pz(p, pz, x + d / 2.0, y + d / 2.0, d / 2.0, if apretado { [0.85, 0.35, 0.3, 1.0] } else { [1.0, 0.5, 0.45, 1.0] }); } else { bulto(p, [x, y, d, d], [d / 2.0; 4], u, &ROJO, apretado); }
    let dy = if apretado { 1.7 * u } else { 0.0 }; let (cx, cy, s) = (x + d / 2.0, y + d / 2.0 + dy, d * 0.2);
    for (gr, col) in [(d * 0.2, TINTA), (d * 0.11, BLANCO)] { p.linea([cx - s, cy - s], [cx + s, cy + s], gr, col); p.linea([cx + s, cy - s], [cx - s, cy + s], gr, col); }
}
/// volver: la burbuja celeste con la flecha blanca con tinta
pub fn flecha_volver(p: &mut Pincel, r: [f32; 4], u: f32, apretado: bool) {
    let d = r[2]; let (x, y) = (r[0], r[1]);
    if let Some(pz) = pieza("burbuja") { burbuja_pz(p, pz, x + d / 2.0, y + d / 2.0, d / 2.0, if apretado { [0.85, 0.7, 0.3, 1.0] } else { [1.0, 0.85, 0.4, 1.0] }); } else { bulto(p, [x, y, d, d], [d / 2.0; 4], u, &ORO, apretado); }
    let dy = if apretado { 1.7 * u } else { 0.0 }; let (cx, cy, s) = (x + d / 2.0, y + d / 2.0 + dy, d * 0.24);
    for (gr, col) in [(d * 0.2, TINTA), (d * 0.11, BLANCO)] {
        p.linea([cx - s, cy], [cx + s, cy], gr, col); p.linea([cx - s * 1.05, cy + gr * 0.2], [cx - s * 0.1, cy - s * 0.9], gr, col); p.linea([cx - s * 1.05, cy - gr * 0.2], [cx - s * 0.1, cy + s * 0.9], gr, col);
    }
}
/// un botón de las ventanas (con su texto y su ícono): blanco nieve; apretado o elegido, celeste; apagado, gris
pub fn boton(p: &mut Pincel, r: [f32; 4], u: f32, txt: &str, ico: Option<&'static str>, e: super::Est) {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]);
    let t = match e { super::Est::Apretado | super::Est::Elegido => AGUA, super::Est::Apagado => PIEDRA, super::Est::Normal => NIEVE };
    if let Some(pz) = pieza("chico") { chico_pz(p, pz, r, match e { super::Est::Apretado => [0.75, 0.85, 0.95, 1.0], super::Est::Elegido => [0.82, 0.95, 1.0, 1.0], super::Est::Apagado => [0.8, 0.8, 0.8, 0.7], super::Est::Normal => [1.0; 4] }); }
    else { bulto(p, r, [(h * 0.32).min(9.0 * u); 4], u, &t, e == super::Est::Apretado); }
    let dy = if e == super::Est::Apretado { 1.7 * u } else { 0.0 };
    let col = if e == super::Est::Apagado { hex(0x8a8a8a) } else { TXT };
    let tam = (13.0 * u).min(h * 0.5); let base = p.at.base_centrada(Cara::S4, tam, h, y, h) + dy;
    let tw = p.at.ancho(Cara::S4, tam, 0.0, txt); let iw = if ico.is_some() { 16.0 * u + if txt.is_empty() { 0.0 } else { 6.0 * u } } else { 0.0 };
    let x0 = x + (w - tw - iw) / 2.0;
    if let Some(i) = ico { p.icono(i, x0, y + dy + (h - 16.0 * u) / 2.0, 16.0 * u, 2.2, if i.starts_with("ico_") { BLANCO } else { TINTA }); }
    if matches!(e, super::Est::Apretado | super::Est::Elegido) { texto_tinta_max(p, Cara::S4, tam, x0 + iw, base, BLANCO, txt, w - 8.0 * u - iw); }
    else { p.texto_max(Cara::S4, tam, x0 + iw, base, col, 0.0, txt, w - 8.0 * u - iw); }
}
/// el botón principal (azul en Aero): dorado
pub fn boton_azul(p: &mut Pincel, r: [f32; 4], u: f32, apretado: bool) {
    if let Some(pz) = pieza("chico") { return chico_pz(p, pz, r, if apretado { [0.6, 0.78, 0.95, 1.0] } else { [0.75, 0.9, 1.0, 1.0] }); }
    bulto(p, r, [(r[3] * 0.32).min(9.0 * u); 4], u, &MAR, apretado);
}
/// los botones sobre el fondo (la barra de abajo): azul hondo, para la letra blanca
pub fn boton_vidrio(p: &mut Pincel, r: [f32; 4], u: f32, apretado: bool, activo: bool) {
    if let Some(pz) = pieza("chico") { return chico_pz(p, pz, r, if apretado { [0.32, 0.52, 0.72, 1.0] } else if activo { [0.55, 0.85, 1.0, 1.0] } else { [0.42, 0.66, 0.86, 1.0] }); }
    bulto(p, r, [r[3] * 0.5; 4], u, if activo { &AGUA } else { &MAR }, apretado);
}
/// una fila elegida de una lista (sobre blanco): celeste claro con borde de tinta fino
pub fn fila_sel(p: &mut Pincel, r: [f32; 4], u: f32, fuerte: bool) {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let g = (1.4 * u).max(1.0); let rr = [5.0 * u; 4];
    p.relleno(&camino(x, y, w, h, rr), TINTA);
    p.relleno(&camino(x + g, y + g, w - 2.0 * g, h - 2.0 * g, rr.map(|v| (v - g).max(0.0))), if fuerte { hex(0xa9e3fb) } else { hex(0xd9f4ff) });
    p.relleno(&camino(x + 6.0 * u, y + g + h * 0.08, (w - 12.0 * u).max(0.0), h * 0.22, [h * 0.11; 4]), blanco(0.7));
}
/// una fila elegida sobre el fondo: azul hondo con tinta
pub fn fila_vidrio(p: &mut Pincel, r: [f32; 4], u: f32, fuerte: bool) {
    if let Some(pz) = pieza("chico") { return chico_pz(p, pz, r, if fuerte { [0.8, 0.92, 1.0, 1.0] } else { [1.0; 4] }); }
    bulto(p, r, [6.0 * u; 4], u, if fuerte { &AGUA } else { &MAR }, false);
}
/// las pestañas: la elegida blanca con tinta y un poco más alta; las otras celestes
pub fn pestanas(p: &mut Pincel, x: f32, y: f32, w: f32, u: f32, nombres: &[&str], sel: usize, apretada: Option<usize>) -> Vec<[f32; 4]> {
    let h = 26.0 * u; let tam = 12.5 * u; let pad = 12.0 * u; let g = grosor(u);
    let anchos: Vec<f32> = nombres.iter().map(|n| p.at.ancho(Cara::S4, tam, 0.0, n) + pad * 2.0).collect();
    let total: f32 = anchos.iter().sum::<f32>() + 3.0 * u * nombres.len() as f32; let k = if total > w - 4.0 * u { (w - 4.0 * u) / total } else { 1.0 };
    let mut xs = vec![]; let mut cx = x + 2.0 * u; for a in &anchos { xs.push(cx); cx += a * k + 3.0 * u * k; }
    let base_y = y + h; p.rect(x, base_y - g, w, g, TINTA);
    let mut rects = vec![[0.0f32; 4]; nombres.len()];
    for pase in 0..2 { for (i, n) in nombres.iter().enumerate() {
        let es = i == sel; if (pase == 0) == es { continue; }
        let (tx, tw) = (xs[i], anchos[i] * k); let ty = if es { y } else { y + 3.0 * u }; let th = base_y - ty;
        let rr = [7.0 * u, 7.0 * u, 0.0, 0.0];
        p.relleno(&camino(tx, ty, tw, th, rr), TINTA);
        let ci = camino(tx + g, ty + g, tw - 2.0 * g, th - g + if es { g } else { -g }, rr.map(|v| (v - g).max(0.0)));
        p.relleno(&ci, if es { hex(0xffffff) } else if apretada == Some(i) { AGUA.sombra } else { AGUA.base });
        if !es { p.relleno(&camino(tx + 5.0 * u, ty + g + 2.0 * u, (tw - 10.0 * u).max(0.0), th * 0.22, [th * 0.11; 4]), con_a(AGUA.luz, 0.75)); }
        let base = p.at.base_centrada(Cara::S4, tam, th, ty, th);
        if es { p.texto_max(Cara::S7, tam, tx + pad * k.max(0.5), base, TINTA, 0.0, n, tw - pad); } else { texto_tinta_max(p, Cara::S4, tam, tx + pad * k.max(0.5), base, BLANCO, n, tw - pad); }
        rects[i] = [tx, ty, tw, th];
    } }
    rects
}
/// una casilla: blanca con tinta; marcada, la tilde verde gruesa con tinta
pub fn casilla(p: &mut Pincel, x: f32, y: f32, u: f32, marcada: bool, apretada: bool) {
    let s = 16.0 * u; let g = (1.6 * u).max(1.2);
    p.relleno(&camino(x, y, s, s, [4.0 * u; 4]), TINTA);
    p.relleno(&camino(x + g, y + g, s - 2.0 * g, s - 2.0 * g, [3.0 * u; 4]), if apretada { hex(0xd9f4ff) } else if marcada { hex(0xeaffe4) } else { hex(0xffffff) });
    if marcada { for (gr, col) in [(4.2 * u, TINTA), (2.4 * u, PINO.base)] {
        p.linea([x + s * 0.22, y + s * 0.5], [x + s * 0.43, y + s * 0.74], gr, col); p.linea([x + s * 0.41, y + s * 0.75], [x + s * 0.8, y + s * 0.26], gr, col); } }
}
/// una barra de progreso: el canal blanco con tinta y el relleno verde de dibujo animado
pub fn progreso(p: &mut Pincel, r: [f32; 4], u: f32, frac: f32, error: bool) {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let g = (1.4 * u).max(1.0); let rr = [h * 0.5; 4];
    p.relleno(&camino(x, y, w, h, rr), TINTA); p.relleno(&camino(x + g, y + g, w - 2.0 * g, h - 2.0 * g, rr.map(|v| (v - g).max(0.0))), hex(0xffffff));
    let fw = (w - 2.0 * g) * frac.clamp(0.0, 1.0);
    if fw > h * 0.6 { let t = if error { ROJO } else { PINO }; let (bx, by, bh) = (x + g, y + g, h - 2.0 * g); let c = camino(bx, by, fw, bh, [bh * 0.5; 4]);
        p.relleno(&c, t.base); p.con_recorte(p.a_pantalla([bx, by + bh * 0.6, fw, bh * 0.4 + 1.0]), |p| p.relleno(&c, t.sombra));
        if fw > bh * 1.5 { p.relleno(&camino(bx + bh * 0.4, by + bh * 0.15, fw - bh * 0.8, bh * 0.25, [bh * 0.12; 4]), con_a(t.luz, 0.8)); } }
}
/// un campo para escribir: blanco redondeado con tinta
pub fn campo(p: &mut Pincel, r: [f32; 4], u: f32, txt: &str, ayuda: &str, apretado: bool) {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let g = (1.4 * u).max(1.0); let rr = [6.0 * u; 4];
    p.relleno(&camino(x, y, w, h, rr), if apretado { MAR.base } else { TINTA });
    p.relleno(&camino(x + g, y + g, w - 2.0 * g, h - 2.0 * g, rr.map(|v| (v - g).max(0.0))), hex(0xffffff));
    let tam = 13.0 * u; let base = p.at.base_centrada(Cara::S4, tam, h, y, h);
    if txt.is_empty() { p.texto_max(Cara::S4, tam, x + 8.0 * u, base, hex(0x8d9199), 0.0, ayuda, w - 16.0 * u); } else { p.texto_max(Cara::S4, tam, x + 8.0 * u, base, TXT, 0.0, txt, w - 16.0 * u); }
}
/// la barra de abajo: azul hondo con la raya de tinta arriba y el brillo
pub fn barra_tareas(p: &mut Pincel, r: [f32; 4], u: f32) {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let g = grosor(u);
    // (en pixel art: el vidrio de atrás y encima un tramo de 32x17 repetido —nieve con carámbanos y vidrio aqua—)
    if let Some((tex, tw, th)) = pieza("barra") {
        p.vidrio(&camino(x, y, w, h, [0.0; 4]), hexa(0x0b5b86, 0.0));
        let tl = h * 32.0 / 17.0; let mut x0 = x;
        while x0 < x + w {
            let a = ((x + w - x0) / tl).min(1.0); let (u0, v0, u1, v1) = (0.5 / tw, 0.5 / th, (a * tw - 0.5).max(1.0) / tw, (th - 0.5) / th);
            p.quad(tex, [[x0, y], [x0 + tl * a, y], [x0 + tl * a, y + h], [x0, y + h]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [[1.0; 4]; 4]);
            x0 += tl;
        }
        return;
    }
    // (vidrio azul petróleo translúcido: se ve el fondo; el filo plateado arriba y el brillo)
    p.vidrio(&camino(x, y, w, h, [0.0; 4]), hexa(0x0b5b86, 0.0));
    p.rect(x, y, w, h, hexa(0x0b5b86, 0.58)); p.rect(x, y + h * 0.5, w, h * 0.5, hexa(0x063a5c, 0.28));
    p.rect(x, y + g, w, h * 0.38, blanco(0.14));
    p.rect(x, y, w, g * 0.7, hexa(0xe8f6ff, 0.9)); p.rect(x, y + g * 0.7, w, g * 0.5, hexa(0x0d2b5c, 0.45));
    let _ = (MAR, TINTA);
}
/// un panel de la derecha del inicio (Novedades, el evento): azul hondo de dibujo animado, para la letra blanca
pub fn tarjeta(p: &mut Pincel, r: [f32; 4], u: f32, apretada: bool) {
    if let Some(pz) = pieza("panel") { p.relleno(&camino(r[0] + 3.0 * u, r[1] + 4.0 * u, r[2] - 6.0 * u, r[3] - 5.0 * u, [10.0 * u; 4]), hexa(0x0a1f44, 0.3));
        p.vidrio(&camino(r[0] + 2.0 * u, r[1] + 2.0 * u, r[2] - 4.0 * u, r[3] * 0.86, [10.0 * u; 4]), hexa(0x0a3a58, 0.0)); return panel_pz(p, pz, r, u, tinte(apretada)); }
    bulto(p, r, [10.0 * u; 4], u, &MAR, apretada);
    // (la ramita de acebo en la esquina de arriba a la izquierda, como un adorno)
    acebo(p, r[0] + 3.0 * u, r[1] + r[3] - 3.0 * u, 11.0 * u, u, -0.9);
}
/// el orbe (la burbuja de abajo a la izquierda con «JX»)
pub fn orbe(p: &mut Pincel, cx: f32, cy: f32, ra: f32, u: f32, apretado: bool) {
    let dy = if let Some(pz) = pieza("burbuja") { burbuja_pz(p, pz, cx, cy, ra, tinte(apretado)); 0.0 } else { bulto(p, [cx - ra, cy - ra, ra * 2.0, ra * 2.0], [ra; 4], u, &AGUA, apretado); if apretado { 1.7 * u } else { 0.0 } };
    let tam = ra * 0.95; let base = p.at.base_centrada(Cara::O6, tam, ra * 2.0, cy - ra, ra * 2.0) + dy;
    let w = p.at.ancho(Cara::O6, tam, 0.02, "JX"); texto_tinta(p, Cara::O6, tam, cx - w / 2.0, base, BLANCO, "JX");
}
/// una opción de la lista del menú: la cápsula de dibujo animado (dorada la principal) con el acebo en la punta
pub fn opcion(p: &mut Pincel, r: [f32; 4], u: f32, apretado: bool, principal: bool) {
    let h = r[3];
    // (la cápsula de la maqueta: el cuerpo ocupa `r`; el acebo y la campana cuelgan afuera)
    if let Some(pz) = pieza(if principal { "oro" } else { "boton" }) {
        let (y0, y1) = (0.0, 16.0 / 18.0); let hd = h / (y1 - y0); let wd = r[2] / (177.0 / 180.0);
        nueve(p, pz, [r[0], r[1] - y0 * hd, wd, hd], [0.07, 0.0, 0.2, 0.0], hd / pz.2, tinte(apretado)); return;
    }
    bulto(p, r, [h * 0.5; 4], u, if principal { &ORO } else { &AGUA }, apretado);
    let dy = if apretado { 1.7 * u } else { 0.0 };
    acebo(p, r[0] + r[2] - h * 0.42, r[1] + h * 0.78 + dy, h * 0.62, u, -2.5);
}
/// el círculo del ícono a la izquierda de cada opción
pub fn burbuja_ico(p: &mut Pincel, cx: f32, cy: f32, ra: f32, u: f32, ico: &'static str, apretado: bool) {
    let dy = if let Some(pz) = pieza("burbuja") { burbuja_pz(p, pz, cx, cy, ra, tinte(apretado)); 0.0 } else { bulto(p, [cx - ra, cy - ra, ra * 2.0, ra * 2.0], [ra; 4], u, &NIEVE, apretado); if apretado { 1.7 * u } else { 0.0 } };
    let l = ra * 1.0; p.icono(ico, cx - l / 2.0, cy - l / 2.0 + dy, l, 2.6, hex(0x0f3f7e));
}

/// la nieve que cae y las burbujas que suben (encima del fondo): `t` el reloj, en segundos
pub fn clima(p: &mut Pincel, w: f32, h: f32, u: f32, t: f32) {
    let azar = |i: u32, k: u32| { let mut x = i.wrapping_mul(0x9E3779B1) ^ k.wrapping_mul(0x85EBCA77); x ^= x >> 15; x = x.wrapping_mul(0x2C1B3C6D); x ^= x >> 12; (x & 0xffff) as f32 / 65535.0 };
    for i in 0..46u32 {
        let (a, b, c) = (azar(i, 1), azar(i, 2), azar(i, 3));
        let vel = 18.0 + 30.0 * c; let r = (1.2 + 2.6 * c) * u;
        let y = ((b * (h + 20.0 * u)) + t * vel * u) % (h + 20.0 * u) - 10.0 * u;
        let x = a * w + (t * (0.6 + c) + a * 9.0).sin() * 10.0 * u;
        p.relleno(&circulo(x, y, r + 0.8 * u), hexa(0x6cb8e8, 0.35)); p.relleno(&circulo(x, y, r), blanco(0.92));
    }
    for i in 0..7u32 {
        let (a, b, c) = (azar(i, 7), azar(i, 8), azar(i, 9));
        let r = (9.0 + 16.0 * c) * u; let per = h + r * 4.0;
        let y = h + r * 2.0 - ((b * per) + t * (10.0 + 8.0 * c) * u) % per;
        let x = a * w + (t * 0.5 + a * 6.0).sin() * 18.0 * u;
        p.relleno(&circulo(x, y, r), hexa(0xbfefff, 0.10));
        p.contorno(x - r, y - r, r * 2.0, r * 2.0, [r; 4], (1.3 * u).max(1.0), blanco(0.55));
        p.relleno(&camino(x - r * 0.55, y - r * 0.62, r * 0.5, r * 0.22, [r * 0.11; 4]), blanco(0.75));
        p.relleno(&circulo(x + r * 0.45, y + r * 0.4, r * 0.09), blanco(0.6));
    }
}

// —— el reloj de las animaciones (lo pone el juego cada cuadro) ——
static RELOJ: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(0);
pub fn poner_reloj(t: f32) { RELOJ.store(t.to_bits(), Ordering::Relaxed); }
pub fn reloj() -> f32 { f32::from_bits(RELOJ.load(Ordering::Relaxed)) }

/// el brillo que recorre una pieza de vidrio de izquierda a derecha (una franja inclinada blanca), cada `per` segundos
/// empezando en `desfase`: rápido (0,7 s) y después quieto hasta la próxima pasada
pub fn destello(p: &mut Pincel, r: [f32; 4], desfase: f32, per: f32) {
    let f = ((reloj() + desfase).rem_euclid(per)) / 0.7; if f >= 1.0 { return; }
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let f = f * f * (3.0 - 2.0 * f);
    let cx = x - h + f * (w + 2.0 * h); let bw = (w * 0.07).max(h * 0.6); let sk = h * 0.55;
    let rp = p.a_pantalla([x + h * 0.25, y + h * 0.08, w - h * 0.5, h * 0.84]);
    let uv = p.uv_liso(); let (c, z) = (blanco(0.42), blanco(0.0));
    p.con_recorte(rp, |p| {
        p.quad(crate::pincel::TEX_MENUS, [[cx - bw + sk, y], [cx + sk, y], [cx - sk, y + h], [cx - bw - sk, y + h]], [uv; 4], [z, c, c, z]);
        p.quad(crate::pincel::TEX_MENUS, [[cx + sk, y], [cx + bw + sk, y], [cx + bw - sk, y + h], [cx - sk, y + h]], [uv; 4], [c, z, z, c]);
    });
}
/// un destello de cuatro puntas (lo que titila sobre el vidrio y el logo)
pub fn chispa(p: &mut Pincel, x: f32, y: f32, s: f32, a: f32) {
    if a <= 0.01 { return; } let uv = p.uv_liso(); let (c, z) = (blanco(a), blanco(0.0)); let g = s * 0.13;
    for (dx, dy) in [(1.0f32, 0.0f32), (0.0, 1.0)] {
        let (px, py) = (-dy * g, dx * g);
        p.quad(crate::pincel::TEX_MENUS, [[x - dx * s, y - dy * s], [x + px, y + py], [x + dx * s, y + dy * s], [x - px, y - py]], [uv; 4], [z, c, z, c]);
    }
    p.relleno(&circulo(x, y, g * 1.3), blanco(a));
}

// —— los pixel amigos (herramientas/pixel_amigos.py): personajitos propios que aparecen en una burbuja, caminan por arriba de
// la barra de tareas, hacen cosas —construyen, regalan, pescan, patinan, tiran bolas de nieve— y se van en otra burbuja ——
const AM_PJ: usize = 4; const AM_NF: usize = 6; const AM_COLS: usize = 32; const AM_FR: f32 = 36.0;
const AM_APARECE: usize = 34; const AM_IRSE: usize = 35;
/// (las que avanzan, en alturas del personaje por segundo: caminar, correr, la caja, la bola de nieve, patinar, el trineo, la voltereta)
fn am_vel(a: usize) -> f32 { match a { 0 => 1.3, 1 => 3.0, 7 => 1.1, 8 => 0.9, 17 => 2.4, 18 => 2.8, 24 => 2.0, _ => 0.0 } }
/// (las de una sola vez: el cuadro sale de cuánto pasó; las demás se repiten)
fn am_una(a: usize) -> bool { matches!(a, 2 | 9 | 11 | 19 | 20 | 25 | 33 | 34 | 35) }
#[derive(Clone, Copy)]
struct Amigo { pj: usize, x: f32, dir: f32, acc: usize, t: f32, dur: f32, quedan: u8 }
struct Amigos { v: Vec<Amigo>, t0: f32, prox: f32, rng: u32 }
thread_local! { static AMIGOS: RefCell<Amigos> = RefCell::new(Amigos { v: vec![], t0: -1.0, prox: 0.0, rng: 0x9e37_79b9 }); }
impl Amigos {
    fn azar(&mut self) -> f32 { self.rng ^= self.rng << 13; self.rng ^= self.rng >> 17; self.rng ^= self.rng << 5; (self.rng >> 8) as f32 / (1u32 << 24) as f32 }
    fn nuevo(&mut self, x0: f32, x1: f32, ya: bool) -> Amigo {
        let pj = (self.azar() * AM_PJ as f32) as usize % AM_PJ; let x = x0 + (x1 - x0) * (0.08 + 0.84 * self.azar());
        let dir = if self.azar() < 0.5 { -1.0 } else { 1.0 }; let quedan = 3 + (self.azar() * 4.0) as u8;
        let mut a = Amigo { pj, x, dir, acc: AM_APARECE, t: 0.0, dur: 0.75, quedan };
        // (los del principio ya están haciendo algo, a mitad de camino)
        if ya { self.siguiente(&mut a); a.t = a.dur * self.azar() * 0.6; }
        a
    }
    fn siguiente(&mut self, a: &mut Amigo) {
        a.t = 0.0;
        if a.quedan == 0 { a.acc = AM_IRSE; a.dur = 0.75; return; }
        a.quedan -= 1;
        if am_vel(a.acc) > 0.0 || a.acc == AM_APARECE {
            loop { let k = (self.azar() * 34.0) as usize % 34; if am_vel(k) == 0.0 { a.acc = k; break; } }
            a.dur = if am_una(a.acc) { if a.acc == 2 { 0.8 } else { 1.6 + self.azar() } } else { 2.0 + self.azar() * 2.5 };
        } else {
            const MUEVEN: [usize; 10] = [0, 0, 0, 0, 1, 7, 8, 17, 18, 24];
            a.acc = MUEVEN[(self.azar() * 10.0) as usize % 10]; a.dur = 1.4 + self.azar() * 2.6;
            if self.azar() < 0.35 { a.dir = -a.dir; }
        }
    }
}
/// los amigos parados en `piso` (el borde de arriba de la barra), andando entre `x0` y `x1`; `alto`: el tamaño del cuadro
pub fn amigos(p: &mut Pincel, piso: f32, x0: f32, x1: f32, alto: f32) {
    let Some((tex, tw, th)) = pieza("amigos") else { return };
    let ahora = reloj();
    AMIGOS.with(|am| {
        let am = &mut *am.borrow_mut();
        let primera = am.t0 < 0.0; let dt = if primera { 0.0 } else { (ahora - am.t0).clamp(0.0, 0.1) }; am.t0 = ahora;
        let max = ((x1 - x0) / (alto * 8.0)).clamp(2.0, 6.0) as usize;
        if primera { am.rng ^= ((ahora * 1000.0) as u32) | 1; for _ in 0..max.min(3) { let a = am.nuevo(x0, x1, true); am.v.push(a); } am.prox = 2.0 + am.azar() * 3.0; }
        am.prox -= dt;
        if am.prox <= 0.0 { if am.v.len() < max { let a = am.nuevo(x0, x1, false); am.v.push(a); } am.prox = 2.5 + am.azar() * 4.5; }
        let mut i = 0;
        while i < am.v.len() {
            let mut a = am.v[i]; a.t += dt;
            let vel = am_vel(a.acc) * alto * 0.8;
            if vel > 0.0 { a.x += a.dir * vel * dt; if a.x < x0 + alto * 0.5 { a.dir = 1.0; } if a.x > x1 - alto * 0.5 { a.dir = -1.0; } }
            a.x = a.x.clamp(x0 + alto * 0.4, x1 - alto * 0.4);
            if a.t >= a.dur { if a.acc == AM_IRSE { am.v.remove(i); continue; } am.siguiente(&mut a); }
            am.v[i] = a; i += 1;
        }
        for a in &am.v {
            let f = if am_una(a.acc) { (((a.t / a.dur.max(0.01)) * AM_NF as f32) as usize).min(AM_NF - 1) } else { (a.t * if a.acc == 1 { 12.0 } else { 8.0 }) as usize % AM_NF };
            let k = (a.acc * AM_PJ + a.pj) * AM_NF + f; let (sx, sy) = ((k % AM_COLS) as f32 * AM_FR, (k / AM_COLS) as f32 * AM_FR);
            let (mut u0, v0, mut u1, v1) = ((sx + 0.5) / tw, (sy + 0.5) / th, (sx + AM_FR - 0.5) / tw, (sy + AM_FR - 0.5) / th);
            if a.dir < 0.0 { std::mem::swap(&mut u0, &mut u1); }
            let r = [a.x - alto / 2.0, piso - alto, alto, alto];
            p.quad(tex, [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [[1.0; 4]; 4]);
        }
    });
}
