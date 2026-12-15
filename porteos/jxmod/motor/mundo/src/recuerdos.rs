//! Los recuerdos (los fulgores de los capítulos 4 y 5): flashbacks que tapan la pantalla, hechos con imágenes de IA
//! (gpt-image-2; herramientas/ia_activos.py las recorta a 16:9). Cada recuerdo son dos tomas con movimiento lento de
//! cámara (se acerca y se desliza, como un documental) y un fundido de una a la otra a la mitad:
//!  0. «El laboratorio»   1. «La cocina»   2. «El mensaje» (con REC; al final cuadrados negros se lo comen: el Olvido)
//!  3. «La playa»         4. «La discusión»   5. «La visita»
//! Entra con un destello blanco y se va deshaciéndose en cuadrados; encima, polvo que flota en la luz y la viñeta.
use crate::hud;

/// lo que dura un recuerdo (s)
pub const DURA: f32 = 20.0;
/// cuántos recuerdos hay (y cada uno tiene dos tomas: las texturas tex[k*2] y tex[k*2+1])
pub const CUANTOS: usize = 6;

fn suave(u: f32) -> f32 { let u = u.clamp(0.0, 1.0); u * u * (3.0 - 2.0 * u) }
fn tramo(t: f32, a: f32, b: f32) -> f32 { suave((t - a) / (b - a)) }
fn azar(i: u32) -> f32 { ((i as f32 * 12.9898).sin() * 43758.545).fract().abs() }

/// el recuerdo `k` a los `t` segundos
pub fn hud(k: usize, t: f32, ancho: f32, alto: f32, tex: &[i64], grupos: &mut Vec<(i64, Vec<f32>)>) {
    let hud_tex = crate::hud::TEX_HUD;
    let mut fondo = vec![]; hud::rect(&mut fondo, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, 1.0]); grupos.push((hud_tex, fondo));
    // (las dos tomas, 16:9 y más grandes que la pantalla: cada una se acerca y se desliza; a la mitad, el fundido)
    let (w0, h0) = if ancho / alto > 16.0 / 9.0 { (ancho, ancho * 9.0 / 16.0) } else { (alto * 16.0 / 9.0, alto) };
    let mitad = DURA * 0.5; let fundido = tramo(t, mitad - 0.8, mitad + 0.8);
    for toma in 0..2 {
        let Some(&tx) = tex.get(k * 2 + toma) else { continue };
        let a = if toma == 0 { 1.0 } else { fundido }; if a <= 0.001 { continue; }
        let (t0, t1) = if toma == 0 { (0.0, mitad + 0.8) } else { (mitad - 0.8, DURA) };
        let u = ((t - t0) / (t1 - t0)).clamp(0.0, 1.0);
        let zoom = 1.08 + 0.10 * suave(u);
        let lado = if (k + toma) % 2 == 0 { 1.0 } else { -1.0 };
        let dx = lado * (0.5 - suave(u)) * 0.05 * w0; let dy = (0.5 - u) * 0.02 * h0;
        let mut v = vec![]; hud::imagen_r(&mut v, ancho * 0.5 + dx, alto * 0.5 + dy, w0 * zoom, h0 * zoom, a);
        grupos.push((tx, v));
    }
    let mut v = vec![];
    if k == 2 {
        // (el mensaje: la cámara de mano, REC y el tiempo; al final, el Olvido se lo come en cuadrados)
        let m = 24.0 * alto / 720.0;
        if (t * 1.6).fract() < 0.6 { hud::disco(&mut v, m * 2.0, m * 2.0, m * 0.45, [1.0, 0.15, 0.1, 0.95]); }
        hud::texto(&mut v, m * 2.8, m * 1.55, m * 0.9, [1.0, 1.0, 1.0, 0.9], "REC");
        let s = format!("00:{:02}:{:02}", (t as i32) / 60, (t as i32) % 60); hud::texto(&mut v, ancho - m * 7.5, m * 1.55, m * 0.8, [1.0, 1.0, 1.0, 0.8], &s);
        for (x0, y0, x1, y1) in [(0.0, 0.0, 1.0, 0.0), (0.0, 0.0, 0.0, 1.0), (1.0, 0.0, 0.0, 0.0), (1.0, 0.0, 1.0, 1.0), (0.0, 1.0, 1.0, 1.0), (0.0, 1.0, 0.0, 0.0), (1.0, 1.0, 0.0, 1.0), (1.0, 1.0, 1.0, 0.0)] {
            let (cx, cy) = (if x0 == 0.0 { m } else { ancho - m }, if y0 == 0.0 { m } else { alto - m });
            let (dx, dy) = ((x1 - x0) * m * 1.6 * if x0 == 0.0 { 1.0 } else { -1.0 }, (y1 - y0) * m * 1.6);
            hud::rect(&mut v, cx.min(cx + dx), cy.min(cy + dy), dx.abs().max(2.0), dy.abs().max(2.0), [1.0, 1.0, 1.0, 0.75]);
        }
        let e = tramo(t, DURA - 7.0, DURA - 1.0);
        if e > 0.0 { let (cw, ch) = (ancho / 20.0, alto / 12.0); for i in 0..240u32 { if azar(i * 7 + 3) < e { let (x, y) = ((azar(i) * 20.0).floor() * cw, (azar(i + 999) * 12.0).floor() * ch); hud::rect(&mut v, x, y, cw + 1.0, ch + 1.0, [0.0, 0.0, 0.0, 1.0]); } } }
    }
    // (el polvo que flota en la luz)
    for i in 0..30u32 {
        let x = (azar(i) * ancho + t * (6.0 + azar(i + 50) * 9.0) * alto / 720.0) % ancho; let y = (azar(i + 100) * alto + (t * 0.7 + i as f32).sin() * 8.0) % alto;
        let r = (1.5 + azar(i + 7) * 2.0) * alto / 720.0; hud::disco(&mut v, x, y, r, [1.0, 0.95, 0.85, 0.18 + 0.12 * (t * 2.0 + i as f32).sin()]);
    }
    // (las barras de cine y una viñeta suave)
    let bar = alto * 0.09; hud::rect(&mut v, 0.0, 0.0, ancho, bar, [0.0, 0.0, 0.0, 1.0]); hud::rect(&mut v, 0.0, alto - bar, ancho, bar, [0.0, 0.0, 0.0, 1.0]);
    for s in 0..4 { let m = (s as f32 + 1.0) * 0.03; hud::rect(&mut v, 0.0, bar, ancho * m, alto - 2.0 * bar, [0.0, 0.0, 0.0, 0.1]); hud::rect(&mut v, ancho * (1.0 - m), bar, ancho * m, alto - 2.0 * bar, [0.0, 0.0, 0.0, 0.1]); }
    // (la entrada: un destello blanco; la salida: la imagen se deshace en cuadrados que se apagan)
    let ent = 1.0 - tramo(t, 0.0, 0.9); if ent > 0.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [1.0, 1.0, 1.0, ent]); }
    let sal = tramo(t, DURA - 1.4, DURA);
    if sal > 0.0 { let n = 24; let (cw, ch) = (ancho / n as f32, alto / 14.0); for i in 0..n { for j in 0..14 { if azar((i * 31 + j * 7) as u32) < sal * 1.1 { hud::rect(&mut v, i as f32 * cw, j as f32 * ch, cw + 1.0, ch + 1.0, [0.0, 0.0, 0.0, 1.0]); } } } }
    grupos.push((hud_tex, v));
}
