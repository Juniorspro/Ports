//! Los recuerdos (los fulgores del capítulo 4): flashbacks en pixel art que tapan la pantalla. Cada uno son tres capas
//! de 320×180 (herramientas/recuerdos.py: el fondo, el medio y el frente) que se mueven con paralaje (la cámara se
//! desliza despacio, el frente más), con polvo que flota, una luz que titila y su remate:
//!  0. «El laboratorio»: de noche, Tom de espaldas frente a los monitores y el prototipo del domo; los monitores titilan.
//!  1. «La cocina»: sus hijos dibujan en la mesa; en la heladera, el dibujo del domo celeste y el robot.
//!  2. «El mensaje»: Tom se graba a sí mismo (REC); al final cuadrados negros se lo comen (el Olvido).
//! Entra con un destello blanco y se va deshaciéndose en cuadrados.
use crate::hud;

/// lo que dura un recuerdo (s)
pub const DURA: f32 = 20.0;

fn suave(u: f32) -> f32 { let u = u.clamp(0.0, 1.0); u * u * (3.0 - 2.0 * u) }
fn tramo(t: f32, a: f32, b: f32) -> f32 { suave((t - a) / (b - a)) }
fn azar(i: u32) -> f32 { ((i as f32 * 12.9898).sin() * 43758.545).fract().abs() }

/// el recuerdo `k` a los `t` segundos: las capas (texturas `tex[k*3 ..]`) y lo que va encima
pub fn hud(k: usize, t: f32, ancho: f32, alto: f32, tex: &[i64], grupos: &mut Vec<(i64, Vec<f32>)>) {
    let hud_tex = crate::hud::TEX_HUD;
    let mut fondo = vec![]; hud::rect(&mut fondo, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, 1.0]); grupos.push((hud_tex, fondo));
    // (las capas, 16:9 y un poco más grandes que la pantalla: la cámara se desliza de izquierda a derecha y se acerca)
    let (w0, h0) = if ancho / alto > 16.0 / 9.0 { (ancho, ancho * 9.0 / 16.0) } else { (alto * 16.0 / 9.0, alto) };
    let u = t / DURA; let zoom = 1.06 + 0.05 * suave(u);
    for capa in 0..3 {
        let Some(&tx) = tex.get(k * 3 + capa) else { continue };
        let par = [0.35, 0.7, 1.25][capa];
        let dx = (0.5 - suave(u)) * 0.05 * w0 * par; let dy = (t * 0.4).sin() * 0.004 * h0 * par;
        let mut v = vec![]; hud::imagen_r(&mut v, ancho * 0.5 + dx, alto * 0.5 + dy, w0 * zoom * (1.0 + 0.02 * capa as f32), h0 * zoom * (1.0 + 0.02 * capa as f32), 1.0);
        grupos.push((tx, v));
    }
    let mut v = vec![];
    let px = w0 * zoom / 320.0; let ox = ancho * 0.5 - w0 * zoom * 0.5; let oy = alto * 0.5 - h0 * zoom * 0.5;
    let en = |x: f32, y: f32| (ox + x * px, oy + y * px);
    match k {
        0 => {
            // (los monitores titilan y la pantalla grande dibuja una onda; la lámpara parpadea a veces)
            for (i, (x, y, w, h)) in [(150.0, 58.0, 38.0, 26.0), (194.0, 54.0, 44.0, 30.0), (244.0, 60.0, 34.0, 24.0)].iter().enumerate() {
                let f = 0.12 + 0.1 * ((t * (7.0 + i as f32 * 3.0)).sin() * 0.5 + 0.5) + if azar((t * 9.0) as u32 + i as u32) > 0.92 { 0.2 } else { 0.0 };
                let (a, b) = en(*x, *y); hud::rect(&mut v, a, b, w * px, h * px, [0.4, 0.9, 1.0, f]);
                for j in 0..8 { let yy = y + h * 0.5 + (j as f32 * 0.9 + t * 3.0 + i as f32).sin() * h * 0.3; let (c, d) = en(x + 2.0 + j as f32 * (w - 4.0) / 8.0, yy); hud::rect(&mut v, c, d, px * 3.0, px, [0.7, 1.0, 1.0, 0.5]); }
            }
            let l = if azar((t * 4.0) as u32 + 77) > 0.9 { 0.0 } else { 0.1 }; let (a, b) = en(0.0, 0.0); hud::rect(&mut v, a, b, 320.0 * px, 180.0 * px, [1.0, 0.85, 0.5, l * 0.3]);
        }
        1 => {
            // (la luz cálida de la tarde que entra por la ventana: un brillo que respira; el dibujo de la heladera brilla al final)
            let (a, b) = en(0.0, 0.0); hud::rect(&mut v, a, b, 320.0 * px, 180.0 * px, [1.0, 0.75, 0.4, 0.06 + 0.04 * (t * 0.8).sin()]);
            let g = tramo(t, 9.0, 12.0) * (0.6 + 0.4 * (t * 3.0).sin());
            let (c, d) = en(250.0, 56.0); hud::anillo(&mut v, c + 16.0 * px, d + 20.0 * px, 26.0 * px, 3.0 * px, [0.5, 0.9, 1.0, 0.7 * g]);
        }
        _ => {
            // (REC y el tiempo; la imagen tiembla un poco, como una cámara de mano; al final, el Olvido)
            let (a, b) = en(14.0, 12.0); if (t * 1.6).fract() < 0.6 { hud::disco(&mut v, a + 4.0 * px, b + 4.0 * px, 4.0 * px, [1.0, 0.15, 0.1, 0.95]); }
            hud::texto(&mut v, a + 12.0 * px, b, 9.0 * px, [1.0, 1.0, 1.0, 0.9], "REC");
            let s = format!("00:{:02}:{:02}", (t as i32) / 60, (t as i32) % 60); hud::texto(&mut v, ancho - ox - 70.0 * px, b, 8.0 * px, [1.0, 1.0, 1.0, 0.8], &s);
            for (x0, y0, x1, y1) in [(8.0, 8.0, 24.0, 10.0), (8.0, 8.0, 10.0, 24.0), (296.0, 8.0, 312.0, 10.0), (310.0, 8.0, 312.0, 24.0), (8.0, 170.0, 24.0, 172.0), (8.0, 156.0, 10.0, 172.0), (296.0, 170.0, 312.0, 172.0), (310.0, 156.0, 312.0, 172.0)] {
                let (a, b) = en(x0, y0); hud::rect(&mut v, a, b, (x1 - x0) * px, (y1 - y0) * px, [1.0, 1.0, 1.0, 0.75]);
            }
            let e = tramo(t, DURA - 7.0, DURA - 1.0);
            if e > 0.0 { for i in 0..220u32 { if azar(i * 7 + 3) < e { let (x, y) = (((azar(i) * 20.0).floor()) * 16.0, ((azar(i + 999) * 12.0).floor()) * 15.0); let (a, b) = en(x, y); hud::rect(&mut v, a, b, 16.0 * px, 15.0 * px, [0.0, 0.0, 0.0, 1.0]); } } }
        }
    }
    // (el polvo que flota en la luz)
    for i in 0..26u32 {
        let x = (azar(i) * 320.0 + t * (4.0 + azar(i + 50) * 6.0)) % 320.0; let y = (azar(i + 100) * 180.0 + (t * 0.7 + i as f32).sin() * 6.0) % 180.0;
        let (a, b) = en(x, y); hud::rect(&mut v, a, b, px * 1.5, px * 1.5, [1.0, 0.95, 0.8, 0.25 + 0.2 * (t * 2.0 + i as f32).sin()]);
    }
    // (las barras de cine, la viñeta en escalones y el grano)
    let bar = alto * 0.1; hud::rect(&mut v, 0.0, 0.0, ancho, bar, [0.0, 0.0, 0.0, 1.0]); hud::rect(&mut v, 0.0, alto - bar, ancho, bar, [0.0, 0.0, 0.0, 1.0]);
    for s in 0..3 { let m = (s as f32 + 1.0) * 0.04; hud::rect(&mut v, 0.0, bar, ancho * m, alto - 2.0 * bar, [0.0, 0.0, 0.0, 0.18]); hud::rect(&mut v, ancho * (1.0 - m), bar, ancho * m, alto - 2.0 * bar, [0.0, 0.0, 0.0, 0.18]); }
    // (la entrada: un destello blanco; la salida: la imagen se deshace en cuadrados que se apagan)
    let ent = 1.0 - tramo(t, 0.0, 0.9); if ent > 0.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [1.0, 1.0, 1.0, ent]); }
    let sal = tramo(t, DURA - 1.4, DURA);
    if sal > 0.0 { let n = 24; let (cw, ch) = (ancho / n as f32, alto / 14.0); for i in 0..n { for j in 0..14 { if azar((i * 31 + j * 7) as u32) < sal * 1.1 { hud::rect(&mut v, i as f32 * cw, j as f32 * ch, cw + 1.0, ch + 1.0, [0.0, 0.0, 0.0, 1.0]); } } } }
    grupos.push((hud_tex, v));
}
