//! Piezas de interfaz inventadas, una distinta para cada lugar (skill «disenador-ui»: nada de repetir el mismo truco):
//! la vida como un tubo de líquido que se mueve, la brújula de las zonas, la cuenta regresiva con ondas, las cartas de
//! ataque en abanico con brillo holográfico, la moneda del turno con su reloj de puntos, los números de daño de cómic,
//! la viñeta con grietas al recibir un golpe, las banderas de las zonas que flamean, la casilla elegida con chispas que
//! orbitan, la cinta de los títulos, el confeti y las estrellas al ganar, y el «ping» de Interactuar.
use super::*;
use super::adornos::kit;

fn hs(i: u32, s: u32) -> f32 { let mut x = i.wrapping_mul(2654435761) ^ s.wrapping_mul(40503).wrapping_add(99); x ^= x >> 15; x = x.wrapping_mul(2246822519); x ^= x >> 13; (x & 0xffff) as f32 / 65535.0 }
fn mez(a: [f32; 3], b: [f32; 3], k: f32) -> [f32; 3] { [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] }
/// una línea gruesa (dos triángulos)
pub fn linea(l: &Letras, u: &mut Vec<f32>, a: (f32, f32), b: (f32, f32), g: f32, col: [f32; 4]) {
    let (dx, dy) = (b.0 - a.0, b.1 - a.1); let n = (dx * dx + dy * dy).sqrt().max(1e-3); let (nx, ny) = (-dy / n * g * 0.5, dx / n * g * 0.5);
    l.tri(u, [(a.0 + nx, a.1 + ny), (b.0 + nx, b.1 + ny), (b.0 - nx, b.1 - ny)], [col; 3]); l.tri(u, [(a.0 + nx, a.1 + ny), (b.0 - nx, b.1 - ny), (a.0 - nx, a.1 - ny)], [col; 3]);
}
/// una estrella de `n` puntas (r afuera, ri adentro), girada `ang`
pub fn estrella(l: &Letras, u: &mut Vec<f32>, cx: f32, cy: f32, n: u32, r: f32, ri: f32, ang: f32, col: [f32; 4]) {
    let k = n * 2; let p = |i: u32| { let a = ang + i as f32 / k as f32 * std::f32::consts::TAU - std::f32::consts::FRAC_PI_2; let rr = if i % 2 == 0 { r } else { ri }; (cx + a.cos() * rr, cy + a.sin() * rr) };
    for i in 0..k { l.tri(u, [(cx, cy), p(i), p((i + 1) % k)], [col; 3]); }
}
/// un corazón (dos círculos y la punta)
pub fn corazon(l: &Letras, u: &mut Vec<f32>, cx: f32, cy: f32, r: f32, col: [f32; 4]) {
    l.disco(u, cx - r * 0.5, cy - r * 0.2, r * 0.55, col); l.disco(u, cx + r * 0.5, cy - r * 0.2, r * 0.55, col);
    l.tri(u, [(cx - r * 1.02, cy - r * 0.05), (cx + r * 1.02, cy - r * 0.05), (cx, cy + r * 1.0)], [col; 3]);
}

/// 1 · la vida: un tubo de vidrio con líquido rojo que se mueve (el borde ondula), burbujas que suben, el corazón que late
/// más rápido cuando queda poca y grietas en el vidrio debajo del 35 %
pub fn vida_liquida(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, w: f32, h: f32, f: f32, t: f32) {
    let f = f.clamp(0.0, 1.0); let r = h / 2.0;
    l.caja(u, x, y + 3.0, w, h, r, [0.0, 0.03, 0.08, 0.25]); l.caja(u, x - 1.5, y - 1.5, w + 3.0, h + 3.0, r + 1.5, kit::c(kit::CONTORNO, 0.6));
    l.caja(u, x, y, w, h, r, kit::c(kit::POZO, 0.78));
    // (el líquido, en renglones: cada uno recortado por la cápsula y con el borde que ondula)
    let col = if f > 0.5 { [0.95, 0.24, 0.32] } else if f > 0.25 { [1.0, 0.5, 0.22] } else { [1.0, 0.15, 0.15] };
    let n = 10; let lw = (w - 4.0) * f;
    if lw > 1.0 { for i in 0..n {
        let y0 = y + 2.0 + i as f32 * (h - 4.0) / n as f32; let hh = (h - 4.0) / n as f32 + 0.5; let dy = (y0 + hh / 2.0 - (y + r)).abs();
        let ins = r - (r * r - dy.min(r) * dy.min(r)).max(0.0).sqrt();
        let borde = x + 2.0 + lw + (t * 4.0 + i as f32 * 0.7).sin() * h * 0.08 * (f < 0.99) as i32 as f32;
        let x0 = x + 2.0 + ins; let x1 = borde.min(x + w - 2.0 - ins); if x1 <= x0 { continue; }
        let k = i as f32 / n as f32; let cc = if k < 0.3 { mez(col, [1.0; 3], 0.28 * (1.0 - k / 0.3)) } else { mez(col, [0.0; 3], (k - 0.3) * 0.45) };
        l.rect(u, x0, y0, x1 - x0, hh, kit::c(cc, 0.95));
    }
    // (burbujas que suben dentro del líquido)
    for b in 0..6u32 { let fx = hs(b, 3); let ph = (t * (0.4 + hs(b, 5) * 0.5) + hs(b, 7)).fract(); let bx = x + 4.0 + fx * (lw - 6.0).max(0.0);
        let by = y + h - 3.0 - ph * (h - 6.0); l.disco(u, bx, by, h * (0.05 + 0.04 * hs(b, 9)), [1.0, 1.0, 1.0, 0.45 * (1.0 - ph)]); } }
    // (el brillo del vidrio y las grietas)
    l.caja(u, x + r * 0.6, y + h * 0.13, w - r * 1.2, h * 0.2, h * 0.1, [1.0, 1.0, 1.0, 0.32]);
    if f < 0.35 { let g = (h * 0.05).max(1.0); let cx = x + w * 0.62;
        for k in 0..4u32 { let mut p = (cx, y + h * 0.5); for s in 0..3u32 { let a = hs(k * 7 + s, 11) * std::f32::consts::TAU; let d = h * (0.25 + 0.3 * hs(k + s, 13));
            let q = (p.0 + a.cos() * d, (p.1 + a.sin() * d).clamp(y + 2.0, y + h - 2.0)); linea(l, u, p, q, g, [1.0, 1.0, 1.0, 0.6]); p = q; } } }
}
/// el corazón que late (más rápido con poca vida)
pub fn latido(l: &Letras, u: &mut Vec<f32>, cx: f32, cy: f32, r: f32, f: f32, t: f32) {
    let ritmo = 1.2 + (1.0 - f.clamp(0.0, 1.0)) * 2.2; let p = ((t * ritmo).fract() * std::f32::consts::TAU).sin().max(0.0).powi(6); let rr = r * (1.0 + 0.18 * p);
    corazon(l, u, cx, cy + 1.5, rr * 1.12, [0.15, 0.02, 0.05, 0.6]); corazon(l, u, cx, cy, rr, [0.95, 0.2, 0.3, 1.0]); l.disco(u, cx - rr * 0.45, cy - rr * 0.35, rr * 0.18, [1.0, 1.0, 1.0, 0.6]);
}

/// 2 · la brújula de arriba: rayitas cada 15°, los puntos cardinales y una marca de color por zona (la más cerca, grande)
pub fn brujula(l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, yaw: f32, marcas: &[(f32, &str, [f32; 3])]) {
    let (cx, y, w, h) = (wf / 2.0, hf * 0.018, wf * 0.46, hf * 0.06);
    let fon = [0.03, 0.08, 0.16]; l.rect4(u, cx - w / 2.0, y, w / 2.0, h, [kit::c(fon, 0.0), kit::c(fon, 0.7), kit::c(fon, 0.7), kit::c(fon, 0.0)]);
    l.rect4(u, cx, y, w / 2.0, h, [kit::c(fon, 0.7), kit::c(fon, 0.0), kit::c(fon, 0.0), kit::c(fon, 0.7)]);
    for yy in [y, y + h - 1.5] { l.rect4(u, cx - w / 2.0, yy, w / 2.0, 1.5, [kit::c(kit::AGUA, 0.0), kit::c(kit::AGUA, 0.9), kit::c(kit::AGUA, 0.9), kit::c(kit::AGUA, 0.0)]);
        l.rect4(u, cx, yy, w / 2.0, 1.5, [kit::c(kit::AGUA, 0.9), kit::c(kit::AGUA, 0.0), kit::c(kit::AGUA, 0.0), kit::c(kit::AGUA, 0.9)]); }
    let gir = yaw.to_degrees(); let rango = 75.0;
    let mut d = ((gir - rango) / 15.0).ceil() * 15.0;
    while d <= gir + rango { let rel = d - gir; let x = cx + rel / rango * w / 2.0; let a = (1.0 - (rel.abs() / rango).powi(2)).max(0.0);
        let n = ((d.rem_euclid(360.0)) / 45.0).round() as i32 % 8; let card = (d.rem_euclid(45.0)).abs() < 0.1;
        if card { let s = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"][n as usize]; let tt = h * if n % 2 == 0 { 0.5 } else { 0.36 }; kit::texto(l, u, x - l.ancho(tt, s) / 2.0, y + h * 0.42, tt, [1.0, 1.0, 1.0, a], s); l.rect(u, x - 1.0, y + 2.0, 2.0, h * 0.28, [1.0, 1.0, 1.0, a]); }
        else { l.rect(u, x - 0.75, y + 2.0, 1.5, h * 0.18, [1.0, 1.0, 1.0, 0.6 * a]); }
        d += 15.0; }
    // (las zonas: la más centrada, más grande y con su nombre)
    let mejor = marcas.iter().enumerate().filter(|(_, m)| m.0.abs() < rango).min_by(|a, b| a.1 .0.abs().partial_cmp(&b.1 .0.abs()).unwrap()).map(|(i, _)| i);
    for (i, (rel, nom, col)) in marcas.iter().enumerate() {
        let rel = rel.clamp(-rango, rango); let x = cx + rel / rango * w / 2.0; let fuera = rel.abs() >= rango - 0.1; let el = Some(i) == mejor;
        let r = h * if el { 0.24 } else { 0.15 }; let a = if fuera { 0.5 } else { 1.0 };
        kit::rombo(l, u, x, y + h * 0.18, r, [1.0, 1.0, 1.0, a], kit::c(*col, a));
        if el { let tt = h * 0.36; let wn = l.ancho(tt, nom); kit::texto(l, u, x - wn / 2.0, y + h + 2.0, tt, kit::c(*col, 1.0), nom); }
    }
    l.tri(u, [(cx - h * 0.14, y + h + 1.0), (cx + h * 0.14, y + h + 1.0), (cx, y + h * 0.78)], [kit::c(kit::AGUA, 1.0); 3]);
}

/// 3 · la cuenta regresiva: el número que entra grande, con dos ondas que se abren y rayos; cada número, su color
pub fn cuenta(l: &Letras, u: &mut Vec<f32>, cx: f32, cy: f32, tam: f32, s: &str, fr: f32) {
    let fr = fr.clamp(0.0, 1.0); let col = match s { "3" => kit::ROJO, "2" => [1.0, 0.6, 0.2], "1" => kit::ORO, _ => kit::VERDE };
    let a = 1.0 - fr; let ang = fr * 0.6;
    for k in 0..14u32 { let an = k as f32 / 14.0 * std::f32::consts::TAU + ang; let (r0, r1) = (tam * (0.55 + 0.5 * fr), tam * (0.95 + 1.1 * fr)); let w = 0.06;
        l.tri(u, [(cx + an.cos() * r0, cy + an.sin() * r0), (cx + (an - w).cos() * r1, cy + (an - w).sin() * r1), (cx + (an + w).cos() * r1, cy + (an + w).sin() * r1)], [kit::c(col, 0.7 * a), kit::c(col, 0.0), kit::c(col, 0.0)]); }
    for (k, ret) in [(0.0f32, 1.0f32), (0.18, 0.7)] { let f2 = ((fr - k) / (1.0 - k)).clamp(0.0, 1.0); l.anillo(u, cx, cy, tam * (0.5 + 1.3 * f2), kit::c(col, 0.8 * (1.0 - f2) * ret)); }
    let pop = if fr < 0.18 { 1.0 + (1.0 - fr / 0.18) * 0.7 } else { 1.0 - (fr - 0.18) * 0.12 };
    let t = tam * pop; let w = l.ancho(t, s); kit::texto(l, u, cx - w / 2.0 + t * 0.04, cy - t * 0.5 + t * 0.06, t, [0.05, 0.02, 0.1, 0.5], s); kit::texto(l, u, cx - w / 2.0, cy - t * 0.5, t, kit::c(col, 1.0), s);
}

/// 4 · el brillo holográfico que cruza una carta cada tanto (`k`: cuál, para que no crucen juntas)
pub fn brillo_holo(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], t: f32, k: usize) {
    let (x, y, w, h) = (r[0], r[1], r[2], r[3]); let ciclo = 3.6; let ph = ((t + k as f32 * 0.9) % ciclo) / 0.7; if ph > 1.0 { return; }
    let sx = x - w * 0.3 + ph * w * 1.6; let anch = w * 0.14; let sk = h * 0.35;
    let cl = |v: f32| v.clamp(x + 3.0, x + w - 3.0);
    for (dx, a) in [(0.0, 0.32), (anch * 0.55, 0.18)] { let p = [(cl(sx + dx + sk), y + 3.0), (cl(sx + dx + sk + anch * 0.5), y + 3.0), (cl(sx + dx + anch * 0.5), y + h - 3.0), (cl(sx + dx), y + h - 3.0)];
        let c1 = [0.75, 1.0, 1.0, a]; let c2 = [1.0, 0.75, 1.0, a]; l.tri(u, [p[0], p[1], p[2]], [c1, c1, c2]); l.tri(u, [p[0], p[2], p[3]], [c1, c2, c2]); }
}

/// 5 · la moneda del turno: dorada «VOS» o plateada con el rival, girando apenas, y el tiempo como un anillo de puntos
pub fn moneda_turno(l: &Letras, u: &mut Vec<f32>, cx: f32, cy: f32, r: f32, mio: bool, txt: &str, frac: f32, t: f32) {
    let (c1, c2) = if mio { ([1.0, 0.86, 0.35], [0.8, 0.52, 0.1]) } else { ([0.85, 0.9, 0.98], [0.45, 0.52, 0.65]) };
    let n = 28; for i in 0..n { let k = i as f32 / n as f32; let a = -std::f32::consts::FRAC_PI_2 + k * std::f32::consts::TAU; let lleno = k < frac;
        l.disco(u, cx + a.cos() * r * 1.32, cy + a.sin() * r * 1.32, r * 0.07, if lleno { kit::c(c1, 1.0) } else { [1.0, 1.0, 1.0, 0.18] }); }
    let sx = 0.82 + 0.18 * (t * 1.4).cos().abs(); let d0 = u.len();
    l.disco(u, cx, cy + 3.0, r, [0.0, 0.0, 0.05, 0.3]); l.disco(u, cx, cy, r, kit::c(c2, 1.0)); l.disco(u, cx, cy - r * 0.06, r * 0.88, kit::c(c1, 1.0));
    l.anillo(u, cx, cy - r * 0.06, r * 0.74, kit::c(c2, 0.7)); estrella(l, u, cx - r * 0.38, cy - r * 0.42, 4, r * 0.16, r * 0.05, t, [1.0, 1.0, 1.0, 0.8]);
    let mut tt = r * 0.5; while tt > 4.0 && l.ancho(tt, txt) > r * 1.4 { tt *= 0.92; } let w = l.ancho(tt, txt); kit::texto(l, u, cx - w / 2.0, cy - tt * 0.58, tt, [1.0; 4], txt);
    let n2 = u.len(); for v in u[d0..n2].chunks_mut(8) { v[0] = cx + (v[0] - cx) * sx; }
}

/// 6 · un número de daño de cómic: la explosión de púas detrás (amarilla, o roja si es crítico) con el borde negro
pub fn numero_comic(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, tam: f32, s: &str, col: [f32; 4], critico: bool, a: f32, sem: u32) {
    let w = l.ancho(tam, s); let r = (w * 0.62).max(tam * 0.75); let ang = hs(sem, 1) * 0.6;
    let fondo = if critico { [1.0, 0.32, 0.2] } else { [1.0, 0.88, 0.3] };
    estrella(l, u, x, y, 11, r * 1.18, r * 0.82, ang, [0.05, 0.02, 0.08, a]); estrella(l, u, x, y, 11, r * 1.05, r * 0.72, ang, kit::c(fondo, a));
    let tc = if col[0] > 0.8 && col[1] > 0.8 && col[2] > 0.8 { [0.1, 0.05, 0.15, a] } else { [col[0] * 0.5, col[1] * 0.3, col[2] * 0.3, a] };
    kit::texto(l, u, x - w / 2.0, y - tam * 0.52, tam, if critico { [1.0, 1.0, 1.0, a] } else { tc }, s);
}

/// 7 · la viñeta del golpe: los bordes rojos que se van y unas grietas blancas que salen de una esquina
pub fn vineta_golpe(l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, k: f32) {
    let k = k.clamp(0.0, 1.0); if k <= 0.01 { return; } let (bh, bw) = (hf * 0.22, wf * 0.16); let r = [0.85, 0.02, 0.06];
    l.rect4(u, 0.0, 0.0, wf, bh, [kit::c(r, 0.55 * k), kit::c(r, 0.55 * k), kit::c(r, 0.0), kit::c(r, 0.0)]);
    l.rect4(u, 0.0, hf - bh, wf, bh, [kit::c(r, 0.0), kit::c(r, 0.0), kit::c(r, 0.55 * k), kit::c(r, 0.55 * k)]);
    l.rect4(u, 0.0, 0.0, bw, hf, [kit::c(r, 0.55 * k), kit::c(r, 0.0), kit::c(r, 0.0), kit::c(r, 0.55 * k)]);
    l.rect4(u, wf - bw, 0.0, bw, hf, [kit::c(r, 0.0), kit::c(r, 0.55 * k), kit::c(r, 0.55 * k), kit::c(r, 0.0)]);
    let g = (hf * 0.004).max(1.5);
    for j in 0..5u32 { let mut p = (wf * 0.02, hf * 0.98); let base = -0.25 - j as f32 * 0.28;
        for s in 0..5u32 { let a = base + (hs(j * 13 + s, 21) - 0.5) * 0.7; let d = hf * (0.05 + 0.05 * hs(j + s * 3, 23)); let q = (p.0 + a.cos() * d, p.1 + a.sin() * d);
            linea(l, u, p, q, g * (1.0 - s as f32 * 0.15), [1.0, 0.92, 0.92, 0.75 * k]); p = q; } }
}

/// 8 · una bandera que flamea (el mástil y la tela en tiras que ondulan) con el texto encima
pub fn bandera(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, tam: f32, txt: &str, col: [f32; 3], t: f32, a: f32) {
    let w = l.ancho(tam, txt) + tam * 1.6; let h = tam * 1.6; let n = 14;
    l.rect(u, x - 2.0, y - h * 0.3, 3.0, h * 2.2, [0.92, 0.95, 1.0, a]); l.disco(u, x - 0.5, y - h * 0.3, 3.5, kit::c(kit::ORO, a));
    for i in 0..n { let k0 = i as f32 / n as f32; let k1 = (i + 1) as f32 / n as f32; let o = |k: f32| (t * 4.0 - k * 5.0).sin() * h * 0.12 * k;
        let sh = 0.85 + 0.15 * (t * 4.0 - k0 * 5.0).cos(); let cc = kit::c(mez(col, [0.0; 3], 1.0 - sh), a);
        let (xa, xb) = (x + k0 * w, x + k1 * w); l.tri(u, [(xa, y + o(k0)), (xb, y + o(k1)), (xb, y + h + o(k1))], [cc; 3]); l.tri(u, [(xa, y + o(k0)), (xb, y + h + o(k1)), (xa, y + h + o(k0))], [cc; 3]);
        if i % 2 == 0 { l.tri(u, [(xa, y + o(k0)), (xb, y + o(k1)), (xb, y + h * 0.18 + o(k1))], [[1.0, 1.0, 1.0, 0.18 * a]; 3]); } }
    let om = (t * 4.0 - 0.5 * 5.0).sin() * h * 0.12 * 0.5; kit::texto(l, u, x + tam * 0.8, y + (h - tam) / 2.0 + om, tam, [1.0, 1.0, 1.0, a], txt);
}

/// 9 · chispas que orbitan alrededor de la casilla elegida
pub fn orbitas(l: &Letras, u: &mut Vec<f32>, cx: f32, cy: f32, r: f32, t: f32, col: [f32; 3]) {
    for k in 0..3 { let a = t * 2.2 + k as f32 * std::f32::consts::TAU / 3.0; let (x, y) = (cx + a.cos() * r, cy + a.sin() * r * 0.92);
        estrella(l, u, x, y, 4, r * 0.14, r * 0.04, t * 3.0, kit::c(mez(col, [1.0; 3], 0.5), 1.0)); l.disco(u, x, y, r * 0.05, [1.0; 4]); }
}

/// 10 · la cinta de un título (la banda con las puntas dobladas detrás)
pub fn cinta(l: &Letras, u: &mut Vec<f32>, cx: f32, y: f32, tam: f32, s: &str, col: [f32; 3], a: f32) {
    let w = l.ancho(tam, s) + tam * 1.6; let h = tam * 1.45; let (x0, y0) = (cx - w / 2.0, y - tam * 0.22);
    let osc = kit::c(mez(col, [0.0; 3], 0.45), a); let pliegue = kit::c(mez(col, [0.0; 3], 0.65), a); let cola = tam * 0.9;
    for (s1, xe) in [(-1.0f32, x0), (1.0, x0 + w)] { let xa = xe + s1 * cola; let yb = y0 + h * 0.35;
        l.tri(u, [(xe, yb), (xa, yb), (xa + s1 * -cola * 0.35, yb + h * 0.5)], [osc; 3]); l.tri(u, [(xe, yb), (xa + s1 * -cola * 0.35, yb + h * 0.5), (xa, yb + h)], [osc; 3]);
        l.tri(u, [(xe, yb), (xa, yb + h), (xe, yb + h)], [osc; 3]); l.tri(u, [(xe, y0 + h), (xe, yb + h), (xe - s1 * cola * 0.35, y0 + h)], [pliegue; 3]); }
    l.caja(u, x0, y0 + 3.0, w, h, tam * 0.12, [0.0, 0.0, 0.05, 0.25 * a]); l.caja(u, x0, y0, w, h, tam * 0.12, kit::c(col, a));
    l.rect(u, x0 + 3.0, y0 + h * 0.12, w - 6.0, h * 0.14, [1.0, 1.0, 1.0, 0.25 * a]); l.rect(u, x0, y0 + h - h * 0.12, w, h * 0.12, [0.0, 0.0, 0.0, 0.15 * a]);
    kit::texto(l, u, cx - l.ancho(tam, s) / 2.0, y0 + (h - tam) / 2.0, tam, [1.0, 1.0, 1.0, a], s);
}

/// 11 · el festejo: confeti que cae y gira, y tres estrellas que aparecen una por una
pub fn festejo(l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, tf: f32, cy_estrellas: f32) {
    let cols = [kit::ROJO, kit::ORO, kit::VERDE, kit::AGUA, kit::ROSA, kit::VIOLETA];
    for i in 0..70u32 { let x = hs(i, 31) * wf + (tf * 1.5 + i as f32).sin() * hf * 0.03; let y = (hs(i, 33) * -hf * 0.6) + tf * hf * (0.35 + 0.3 * hs(i, 35)); if y < -10.0 || y > hf { continue; }
        let s = hf * (0.008 + 0.008 * hs(i, 37)); let g = tf * (2.0 + 4.0 * hs(i, 39)); let sx = g.cos().abs().max(0.2); let c = cols[i as usize % 6];
        l.tri(u, [(x - s * sx, y - s), (x + s * sx, y - s), (x + s * sx, y + s)], [kit::c(c, 1.0); 3]); l.tri(u, [(x - s * sx, y - s), (x + s * sx, y + s), (x - s * sx, y + s)], [kit::c(c, 1.0); 3]); }
    for k in 0..3 { let t0 = 0.8 + k as f32 * 0.25; if tf < t0 { continue; } let p = ((tf - t0) / 0.25).min(1.0); let esc = if p < 1.0 { 0.4 + p * 0.9 } else { 1.0 + 0.04 * (tf * 4.0 + k as f32).sin() };
        let (x, r) = (wf / 2.0 + (k as f32 - 1.0) * hf * 0.13, hf * if k == 1 { 0.065 } else { 0.05 } * esc); let y = cy_estrellas - if k == 1 { hf * 0.02 } else { 0.0 };
        estrella(l, u, x, y + 3.0, 5, r * 1.12, r * 0.5, 0.0, [0.2, 0.1, 0.0, 0.5]); estrella(l, u, x, y, 5, r, r * 0.45, 0.0, kit::c(kit::ORO, 1.0)); estrella(l, u, x - r * 0.1, y - r * 0.15, 5, r * 0.45, r * 0.2, 0.0, [1.0, 1.0, 0.85, 0.7]); }
}

/// 12 · el «ping» de un botón: ondas que se abren desde el centro y una flechita que rebota arriba
pub fn ping(l: &Letras, u: &mut Vec<f32>, r: [f32; 4], t: f32, col: [f32; 3]) {
    let (cx, cy) = (r[0] + r[2] / 2.0, r[1] + r[3] / 2.0);
    for k in 0..2 { let f = ((t * 0.8 + k as f32 * 0.5) % 1.0); l.anillo(u, cx, cy, r[3] * (0.6 + 1.6 * f), kit::c(col, 0.55 * (1.0 - f))); }
    let b = (t * 4.0).sin().abs() * r[3] * 0.18; let ay = r[1] - r[3] * 0.95 - b; let s = r[3] * 0.22;
    l.tri(u, [(cx - s, ay), (cx + s, ay), (cx, ay + s * 1.1)], [kit::c(col, 1.0); 3]);
}
