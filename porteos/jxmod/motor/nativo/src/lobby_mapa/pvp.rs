//! Las cinco arenas navideñas del PvP por equipos (duelo de 1 a 3 contra 1 a 3, a 6 rondas), armadas con la misma
//! `Obra` del lobby: suelo nevado y montañas de afuera, un recinto cerrado de 52 × 76 m, tres carriles con coberturas
//! (a la altura del pecho y de cuerpo entero), tarimas con rampas y la decoración de cada tema. Todo es simétrico
//! (giro de 180° alrededor del centro): el equipo 0 (rojo) arranca en -z y el equipo 1 (verde) en +z.
use super::*;

/// los nombres internos de las arenas y cómo se muestran
pub const MAPAS: [(&str, &str); 5] = [("LB_PvP1", "Plaza Nevada"), ("LB_PvP2", "Fábrica de Juguetes"), ("LB_PvP3", "Lago Congelado"),
    ("LB_PvP4", "Aldea de Jengibre"), ("LB_PvP5", "Taller del Trineo")];
/// el número de arena de un nombre interno
pub fn indice(nombre: &str) -> Option<usize> { MAPAS.iter().position(|m| m.0 == nombre) }

/// medio ancho (x) y medio largo (z) de lo jugable
const HX: f32 = 26.0;
const HZ: f32 = 38.0;

/// el rectángulo jugable [x0, x1, z0, z1]
pub fn limites(_k: usize) -> [f32; 4] { [-HX, HX, -HZ, HZ] }
/// tres lugares de salida por equipo (pies a 1.1 m del piso, y la mirada hacia el otro equipo; adelante = [sin, 0, cos])
pub fn spawns(_k: usize) -> [[([f32; 3], f32); 3]; 2] {
    [[-6.0f32, 0.0, 6.0].map(|x| ([x, 1.1, -33.0], 0.0)), [6.0f32, 0.0, -6.0].map(|x| ([x, 1.1, 33.0], PI))]
}
/// un punto de vista alto para mirar la arena (posición y giro)
pub fn espectador(_k: usize) -> ([f32; 3], f32) { ([0.0, 48.0, -64.0], 0.0) }

// ---------------- piezas comunes ----------------
/// el giro de una pieza en el lado `s` (el espejo es un giro de 180°)
fn g(giro: f32, s: f32) -> f32 { if s < 0.0 { giro + PI } else { giro } }
/// repite lo mismo en los dos lados: `s` = 1 (equipo 0, z < 0) y -1 (equipo 1, z > 0)
fn par(o: &mut Obra, mut f: impl FnMut(&mut Obra, f32)) { f(o, 1.0); f(o, -1.0); }
/// un bloque que choca: centro abajo en (x, y, z), ancho `w` (x), largo `d` (z), alto `h`
fn blq(o: &mut Obra, lado: &str, arriba: &str, x: f32, y: f32, z: f32, w: f32, d: f32, h: f32, giro: f32) { o.caja(lado, arriba, [x, y, z], w / 2.0, h, d / 2.0, giro, true); }
/// una pared de `a` a `b` (en x, z)
fn pared(o: &mut Obra, lado: &str, arriba: &str, a: [f32; 2], b: [f32; 2], y: f32, alto: f32, grueso: f32) {
    let (dx, dz) = (b[0] - a[0], b[1] - a[1]); let l = (dx * dx + dz * dz).sqrt();
    o.caja(lado, arriba, [(a[0] + b[0]) / 2.0, y, (a[1] + b[1]) / 2.0], grueso / 2.0, alto, l / 2.0, dx.atan2(dz), true);
}
/// una baranda de bastón de caramelo a la altura del pecho
fn baranda(o: &mut Obra, a: [f32; 2], b: [f32; 2], y: f32) { pared(o, "caramelo", "caramelo", a, b, y, 1.1, 0.14); }
/// una placa de piso sin chocar (sólo se ve), un poquito arriba del terreno
fn placa(o: &mut Obra, mat: &str, x0: f32, z0: f32, x1: f32, z1: f32, y: f32) {
    let (xa, xb, za, zb) = (x0.min(x1), x0.max(x1), z0.min(z1), z0.max(z1));
    o.quad(mi(mat), [[xa, y, za], [xa, y, zb], [xb, y, zb], [xb, y, za]], false);
}
/// una elipse de piso sin chocar
fn elipse(o: &mut Obra, mat: &str, c: [f32; 3], rx: f32, rz: f32, segs: usize) {
    let m = mi(mat); let t = tam_de(m); let uv = |p: [f32; 3]| if t < 0.0 { uvg(p) } else { [p[0] / t.max(0.5), -p[2] / t.max(0.5)] };
    let mut vs = vec![(c, [0.0, 1.0, 0.0], uv(c))]; let mut ix = vec![];
    for k in 0..=segs { let a = k as f32 / segs as f32 * TAU; let p = [c[0] + a.sin() * rx, c[1], c[2] + a.cos() * rz]; vs.push((p, [0.0, 1.0, 0.0], uv(p))); }
    for k in 0..segs as u32 { ix.extend_from_slice(&[0, k + 1, k + 2]); }
    o.tris(m, c, &vs, &ix, false);
}
/// una rampa que sube hacia donde mira `giro`: el borde bajo en (x, z), ancho `w`, largo `l` y alto `h` (pendiente h / l)
fn rampa(o: &mut Obra, lado: &str, arriba: &str, x: f32, z: f32, giro: f32, w: f32, l: f32, h: f32) {
    let v = |px: f32, py: f32, pz: f32| mas([x, 0.0, z], gy([px, py, pz], giro)); let a = w / 2.0; let (ml, ma) = (mi(lado), mi(arriba));
    o.quad(ma, [v(-a, 0.0, 0.0), v(-a, h, l), v(a, h, l), v(a, 0.0, 0.0)], true);
    for s in [-1.0f32, 1.0] {
        let (p, n) = if s > 0.0 { ([v(a, 0.0, l), v(a, 0.0, 0.0), v(a, h, l)], gy([1.0, 0.0, 0.0], giro)) } else { ([v(-a, 0.0, 0.0), v(-a, 0.0, l), v(-a, h, l)], gy([-1.0, 0.0, 0.0], giro)) };
        let vs: Vec<_> = p.iter().map(|q| (*q, n, [q[0] / 3.0 + q[2] / 3.0, -q[1] / 3.0])).collect();
        o.tris(ml, p[0], &vs, &[0, 1, 2], true);
    }
}
/// una tarima de alto `h` (centro x, z; ancho `w`, largo `d`) con su rampa por atrás (el lado de su equipo) y barandas
/// en el frente y los costados; `s` espeja
fn tarima(o: &mut Obra, s: f32, lado: &str, arriba: &str, x: f32, z: f32, w: f32, d: f32, h: f32) {
    blq(o, lado, arriba, x * s, 0.0, z * s, w, d, h, g(0.0, s));
    let l = h * 2.0; rampa(o, lado, arriba, x * s, (z - d / 2.0 - l) * s, g(0.0, s), 3.2, l, h);
    let (xa, xb, zf) = (x - w / 2.0 + 0.1, x + w / 2.0 - 0.1, z + d / 2.0 - 0.1); let zb = z - d / 2.0 + 0.1;
    baranda(o, [xa * s, zf * s], [xb * s, zf * s], h); baranda(o, [xa * s, zb * s], [xa * s, zf * s], h); baranda(o, [xb * s, zb * s], [xb * s, zf * s], h);
    o.luz([x * s, h + 2.5, z * s], 9.0, [1.5, 1.1, 0.6]);
}
/// el tejado a dos aguas de una casa grande (eje en x), con nieve arriba
fn tejado(o: &mut Obra, c: [f32; 3], giro: f32, w: f32, d: f32, h: f32, mat: &str, pared: &str) {
    let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro)); let (hw, hd) = (w / 2.0 + 0.6, d / 2.0 + 0.7); let yc = h + d * 0.3; let arriba = [0.0, 1.0, 0.0];
    for s in [-1.0f32, 1.0] { let afuera = gy([0.0, 0.0, s], giro);
        let q = [v(-hw, h - 0.2, s * hd), v(hw, h - 0.2, s * hd), v(hw, yc, 0.0), v(-hw, yc, 0.0)];
        o.quad_hacia(mat, q, mas(afuera, arriba), false);
        o.quad_hacia("madera", q.map(|p| [p[0], p[1] - 0.08, p[2]]), [-afuera[0], -1.0, -afuera[2]], false);
        o.viga("nieve", v(-hw, h - 0.22, s * hd), v(hw, h - 0.22, s * hd), 0.28, false);
        o.tri_hacia(pared, [v(s * w / 2.0, h, -d / 2.0), v(s * w / 2.0, h, d / 2.0), v(s * w / 2.0, yc - 0.1, 0.0)], gy([s, 0.0, 0.0], giro)); }
    o.viga("nieve", v(-hw - 0.05, yc + 0.08, 0.0), v(hw + 0.05, yc + 0.08, 0.0), 0.42, false);
}
/// un granero: paredes de madera roja, tejado nevado, portón con cruz blanca y corona; mira hacia donde apunta `giro`
fn granero(o: &mut Obra, c: [f32; 3], giro: f32, w: f32, d: f32, h: f32) {
    let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro));
    o.caja("madera_roja", "madera_roja", c, w / 2.0, h, d / 2.0, giro, true);
    tejado(o, c, giro, w, d, h, "techo_madera", "madera_roja");
    o.caja("madera", "madera", v(0.0, 0.0, d / 2.0 + 0.03), 1.9, 3.1, 0.04, giro, false);
    for (a, b) in [((-1.9, 0.1), (1.9, 3.1)), ((-1.9, 3.1), (1.9, 0.1)), ((-2.05, 3.15), (2.05, 3.15)), ((0.0, 0.0), (0.0, 3.2))] { o.viga("blanco", v(a.0, a.1, d / 2.0 + 0.1), v(b.0, b.1, d / 2.0 + 0.1), 0.14, false); }
    o.corona(v(0.0, h - 0.9, d / 2.0 + 0.12), giro, 0.55);
    for x in [-2.8f32, 2.8] { o.farol_chico(v(x, 3.6, d / 2.0 + 0.25)); }
}
impl Obra {
    /// un farolito de pared (cromo y foco)
    fn farol_chico(&mut self, c: [f32; 3]) { self.caja("cromo", "cromo", c, 0.1, 0.3, 0.1, 0.0, false); self.foco("luz_calida", [c[0], c[1] + 0.45, c[2]], 0.17); }
}
/// una bandera de equipo (mástil, bola dorada y paño con luz): `lado` hacia donde flamea en x
fn bandera(o: &mut Obra, x: f32, z: f32, lado: f32, s: f32) {
    let (mat, luz, col) = if s > 0.0 { ("regalo_r", "luz_roja", [1.7, 0.3, 0.25]) } else { ("regalo_v", "luz_verde", [0.3, 1.5, 0.4]) };
    o.cono("cromo2", [x, 0.0, z], 0.11, 0.08, 6.4, 8, false, true);
    o.esfera("oro", [x, 6.55, z], 0.2, 1.0, 8, false);
    o.caja(mat, mat, [x + lado * 1.0, 2.7, z], 0.9, 3.4, 0.03, 0.0, false);
    o.foco(luz, [x, 6.9, z], 0.16);
    o.luz([x + lado * 0.8, 4.0, z], 16.0, col);
}
/// la decoración de los dos equipos: el tapete de salida (rojo / verde), banderas, arco de luces del color y regalos
fn equipos(o: &mut Obra) {
    par(o, |o, s| {
        let (pad, luz, col) = if s > 0.0 { ("alfombra", "luz_roja", [1.7, 0.35, 0.3]) } else { ("cesped", "luz_verde", [0.3, 1.5, 0.45]) };
        placa(o, pad, -9.0 * s, -37.6 * s, 9.0 * s, -28.0 * s, 0.06);
        placa(o, "oro", -9.2 * s, -28.2 * s, 9.2 * s, -28.0 * s, 0.07); placa(o, "oro", -9.2 * s, -37.6 * s, -9.0 * s, -28.0 * s, 0.07); placa(o, "oro", 9.0 * s, -37.6 * s, 9.2 * s, -28.0 * s, 0.07);
        for x in [-12.5f32, 12.5] { bandera(o, x * s, -35.5 * s, -x.signum() * s, s); }
        for k in 0..=24 { let x = -24.0 + k as f32 * 2.0; let y = 3.9 - 0.9 * (1.0 - (x / 24.0).powi(2)); o.foco(luz, [x * s, y, -37.3 * s], 0.14); }
        o.regalos([-15.0 * s, 0.0, -34.0 * s], 6, 31); o.regalos([15.0 * s, 0.0, -35.5 * s], 5, 33);
        o.luz([0.0, 4.0, -33.0 * s], 20.0, col);
        o.arco([-9.5 * s, 0.0, -27.5 * s], [9.5 * s, 0.0, -27.5 * s], 4.4);
        // (el nombre del equipo en la pared del fondo, con letras que brillan)
        if s > 0.0 { o.letrero("ROJO", [0.0, 0.8, -HZ + 0.25], 0.0, 0.3, luz); } else { o.letrero("VERDE", [0.0, 0.8, HZ - 0.25], PI, 0.3, luz); }
    });
}
/// lo que comparten todas: montículos de nieve contra los muros, banderines de colores cruzando la arena y farolitos de pared
fn ambiente(o: &mut Obra) {
    let mut z = -34.0f32; while z <= 34.0 { for sx in [-1.0f32, 1.0] { o.monticulo([sx * (HX - 0.8), 0.0, z + sx * 1.5], 1.6, 3.6, 0.9, 0.0); } z += 7.0; }
    for sz in [-1.0f32, 1.0] { let mut x = -22.0f32; while x <= 22.0 { if x.abs() > 10.5 { o.monticulo([x, 0.0, sz * (HZ - 0.8)], 3.6, 1.6, 0.9, 0.0); } x += 8.0; } }
    for z in [-22.0f32, -4.0, 4.0, 22.0] { o.banderines([-HX + 0.3, 4.5, z], [HX - 0.3, 4.5, z], 1.5, 22); }
    for z in [-28.0f32, -14.0, 0.0, 14.0, 28.0] { for sx in [-1.0f32, 1.0] { o.farol_chico([sx * (HX - 0.25), 2.2, z]); } }
    // (montoncitos de regalos y arbolitos contra los muros, entre las coberturas)
    for (i, z) in [-26.0f32, -16.0, -8.0, 8.0, 16.0, 26.0].iter().enumerate() { for sx in [-1.0f32, 1.0] {
        if (i as i32 + sx as i32) % 2 == 0 { o.regalos([sx * (HX - 1.0), 0.0, *z], 6, 50 + i as u32); } else { o.abeto([sx * (HX - 0.9), 0.0, *z], 3.2, 8, 3, false, 3 + i as u32); } } }
}
/// el recinto: cuatro paredes que cierran la arena (de `alto`), guirnalda arriba, luces colgando y coronas
fn recinto(o: &mut Obra, lado: &str, arriba: &str, alto: f32) {
    let t = 1.4;
    pared(o, lado, arriba, [-HX - t / 2.0, -HZ - t], [-HX - t / 2.0, HZ + t], 0.0, alto, t); pared(o, lado, arriba, [HX + t / 2.0, -HZ - t], [HX + t / 2.0, HZ + t], 0.0, alto, t);
    pared(o, lado, arriba, [-HX, -HZ - t / 2.0], [HX, -HZ - t / 2.0], 0.0, alto, t); pared(o, lado, arriba, [-HX, HZ + t / 2.0], [HX, HZ + t / 2.0], 0.0, alto, t);
    o.detalle = true;
    let (a, b, c, d) = ([-HX + 0.3, alto - 0.1, -HZ + 0.3], [HX - 0.3, alto - 0.1, -HZ + 0.3], [HX - 0.3, alto - 0.1, HZ - 0.3], [-HX + 0.3, alto - 0.1, HZ - 0.3]);
    for (p, q) in [(a, b), (b, c), (c, d), (d, a)] { o.viga("guirnalda", p, q, 0.5, false); }
    // (luces colgando de la guirnalda, de a tramos, y una corona cada tanto)
    for (p, q) in [(a, b), (b, c), (c, d), (d, a)] { let l = ((q[0] - p[0]).powi(2) + (q[2] - p[2]).powi(2)).sqrt(); let n = (l / 6.5).round().max(1.0) as usize;
        for i in 0..n { let (t0, t1) = (i as f32 / n as f32, (i + 1) as f32 / n as f32); let lp = |t: f32| [p[0] + (q[0] - p[0]) * t, alto - 0.7, p[2] + (q[2] - p[2]) * t];
            o.luces(lp(t0), lp(t1), 0.7, 8);
            let m = lp((t0 + t1) / 2.0); let (gi, dx, dz) = if p[2] == q[2] { if p[2] < 0.0 { (0.0, 0.0, 0.15) } else { (PI, 0.0, -0.15) } } else if p[0] < 0.0 { (PI / 2.0, 0.15, 0.0) } else { (-PI / 2.0, -0.15, 0.0) };
            if i % 2 == 1 { o.corona([m[0] + dx, alto * 0.5, m[2] + dz], gi, 0.8); } } }
}
/// el bosque de afuera: una fila de abetos pegada al muro y pinos sueltos hasta el horizonte (poco detalle)
fn bosque(o: &mut Obra, sem: u32) {
    let (x0, x1, z0, z1) = (-HX - 7.0, HX + 7.0, -HZ - 7.0, HZ + 7.0); let mut pts = vec![]; let paso = 6.5;
    let mut x = x0; while x <= x1 { pts.push([x, z0]); pts.push([x, z1]); x += paso; }
    let mut z = z0 + paso; while z < z1 { pts.push([x0, z]); pts.push([x1, z]); z += paso; }
    for (i, p) in pts.iter().enumerate() { let j = i as i32; let q = [p[0] + (hash(j, 1, sem) - 0.5) * 3.0, p[1] + (hash(j, 2, sem) - 0.5) * 3.0];
        o.abeto([q[0], altura(q[0], q[1]) - 0.3, q[1]], 10.0 + hash(j, 3, sem) * 6.0, 6, 3, false, i as u32); }
    let (mut n, mut k) = (0, 0);
    while n < 90 && k < 4000 { k += 1; let a = hash(k, 1, sem + 1) * TAU; let r = 48.0 + hash(k, 2, sem + 1) * 120.0; let (x, z) = (a.sin() * r, a.cos() * r);
        if x.abs() < HX + 12.0 && z.abs() < HZ + 12.0 { continue; }
        o.abeto([x, altura(x, z) - 0.3, z], 9.0 + hash(k, 3, sem + 1) * 10.0, 6, 3, false, k as u32); n += 1; }
}
/// un abeto con tronco que choca (cobertura), en el piso
fn pino_c(o: &mut Obra, x: f32, z: f32, alto: f32, sem: u32) { o.abeto([x, 0.0, z], alto, 8, 4, true, sem); }
/// un regalo gigante que choca (cobertura)
fn regalo_g(o: &mut Obra, x: f32, z: f32, lado: f32, alto: f32, giro: f32, k: usize) { o.regalo([x, 0.0, z], lado, alto, giro, k, true); }
/// un montículo de nieve redondo y bajo que choca (a la altura del pecho)
fn duna(o: &mut Obra, x: f32, z: f32, r: f32) {
    o.cono("nieve", [x, 0.0, z], r * 1.15, r * 0.9, 1.25, 12, true, true); o.monticulo([x + r * 0.5, 0.0, z - r * 0.4], r * 0.9, r * 0.7, 0.5, 0.7);
}
/// un bastón de caramelo grande en el piso
fn poste(o: &mut Obra, x: f32, z: f32, alto: f32, giro: f32) { o.baston([x, 0.0, z], alto, giro); }

// ---------------- las arenas ----------------
/// arma la arena `k` (0 a 4)
pub(crate) fn armar(k: usize) -> Obra {
    let mut o = Obra::default();
    terreno(&mut o);
    match k { 0 => plaza(&mut o), 1 => fabrica(&mut o), 2 => lago(&mut o), 3 => aldea(&mut o), _ => taller(&mut o) }
    o.detalle = true; equipos(&mut o); ambiente(&mut o); bosque(&mut o, 77 + k as u32); o.detalle = false;
    for eq in spawns(k) { for (p, y) in eq { o.spawns.push((p, Some(y))); } }
    // (las chimeneas que echan humo: sólo las de esta arena, no las del lobby)
    if let Ok(mut h) = HUMOS.lock() { *h = o.humos.clone(); }
    o
}

/// 1. Plaza Nevada: pista de hielo con el abeto gigante en el medio, glorietas a los costados, casas y tarimas
fn plaza(o: &mut Obra) {
    recinto(o, "hielo_bloque", "nieve", 5.0);
    placa(o, "suelo_piedra", -11.0, -HZ, 11.0, HZ, 0.04); elipse(o, "suelo_hielo", [0.0, 0.045, 0.0], 14.0, 14.0, 40);
    o.cono("perla", [0.0, 0.0, 0.0], 4.2, 3.8, 0.5, 24, true, true); o.abeto_decorado([0.0, 0.5, 0.0], 12.0, 11);
    for q in 0..4 { let a = (q as f32 + 0.5) * PI / 2.0; regalo_g(o, a.sin() * 6.8, a.cos() * 6.8, 2.4, 1.4, a, q); o.luz([a.sin() * 3.0, 2.5, a.cos() * 3.0], 12.0, [1.5, 1.1, 0.6]); }
    for sx in [-1.0f32, 1.0] { // (las glorietas)
        let (x, z) = (sx * 17.5, 0.0);
        o.cono("madera", [x, 0.0, z], 4.4, 4.2, 0.15, 8, true, true);
        for q in 0..6 { let a = q as f32 / 6.0 * TAU + 0.26; o.cono("caramelo", [x + a.sin() * 3.7, 0.15, z + a.cos() * 3.7], 0.2, 0.2, 3.1, 8, false, true); }
        o.cono("techo_azul", [x, 3.2, z], 5.1, 0.3, 2.5, 8, true, false); o.cono("nieve", [x, 5.0, z], 0.9, 0.0, 0.8, 8, false, false); o.esfera("oro", [x, 6.0, z], 0.25, 1.0, 8, false);
        for q in 0..12 { let a = q as f32 / 12.0 * TAU; o.foco(["luz_calida", "luz_roja", "luz_verde", "luz_azul"][q % 4], [x + a.sin() * 4.7, 3.2, z + a.cos() * 4.7], 0.14); }
        o.banco([x + 2.2, 0.15, z], -PI / 2.0 * sx); o.luz([x, 3.0, z], 14.0, [1.6, 1.2, 0.7]);
    }
    par(o, |o, s| {
        for (x, z, w, d) in [(0.0f32, -21.0f32, 9.0f32, 1.2f32), (-8.0, -15.5, 1.2, 5.0), (8.0, -15.5, 1.2, 5.0)] { blq(o, "hielo_bloque", "nieve", x * s, 0.0, z * s, w, d, 1.25, 0.0); }
        o.casa([-18.0 * s, 0.0, -24.0 * s], g(0.0, s), 7.0, 5.5, 5 + (s > 0.0) as u32);
        tarima(o, s, "madera_roja", "madera", 15.0, -12.0, 8.0, 7.0, 2.3);
        regalo_g(o, -14.0 * s, -31.0 * s, 2.2, 1.5, 0.3, 0); regalo_g(o, -22.0 * s, -31.0 * s, 1.8, 1.9, 0.9, 1); regalo_g(o, 22.0 * s, -29.0 * s, 2.0, 2.3, 0.2, 2);
        o.cristal([-3.0 * s, 0.0, -9.0 * s], 3.4); o.cristal([3.0 * s, 0.0, -10.5 * s], 4.2);
        o.muneco([-22.0 * s, 0.0, -12.0 * s], 1.4, g(0.8, s)); o.muneco([6.0 * s, 0.0, -6.0 * s], 1.2, g(-0.6, s));
        pino_c(o, -23.0 * s, -35.0 * s, 8.0, 3); pino_c(o, 23.0 * s, -35.0 * s, 7.0, 4); pino_c(o, -23.0 * s, 4.5 * s, 8.5, 5);
        for z in [-30.0f32, -18.0, -6.0] { poste(o, 24.8 * s, z * s, 4.5, g(-PI / 2.0, s)); }
        for x in [-11.5f32, 11.5] { o.farol([x * s, 0.0, -25.0 * s], x < 0.0); }
        o.monticulo([-10.0 * s, 0.0, -9.0 * s], 3.0, 2.0, 0.8, 0.5);
        o.puesto([-11.0 * s, 0.0, -17.0 * s], g(PI / 2.0, s), 2); o.puesto([12.0 * s, 0.0, -2.5 * s], g(-PI / 2.0, s), 5);
        o.adorno([-7.5 * s, 0.0, -24.0 * s], 1.3, "regalo_r"); o.adorno([7.5 * s, 0.0, -24.0 * s], 1.1, "oro");
        o.copo([3.5 * s, 0.0, -17.0 * s], 1.8, g(0.0, s)); o.copo([-3.5 * s, 0.0, -13.0 * s], 1.6, g(0.0, s));
        o.farol([10.5 * s, 0.0, -12.0 * s], false); o.farol([10.5 * s, 0.0, -3.0 * s], true); o.farol([-10.5 * s, 0.0, -4.0 * s], false);
        o.muneco([-7.5 * s, 0.0, -29.0 * s], 1.1, g(0.0, s)); pino_c(o, 21.0 * s, -3.0 * s, 6.5, 8);
        o.abeto_decorado([-23.0 * s, 0.0, -17.0 * s], 7.5, 21 + (s > 0.0) as u32); o.abeto_decorado([23.0 * s, 0.0, -20.0 * s], 6.5, 25 + (s > 0.0) as u32);
        blq(o, "hielo_bloque", "nieve", -4.0 * s, 0.0, -4.5 * s, 3.2, 1.2, 1.25, 0.0);
    });
}

/// 2. Fábrica de Juguetes: ladrillo y hormigón, cintas largas con regalos, calderas, catwalks y juguetes gigantes
fn fabrica(o: &mut Obra) {
    recinto(o, "ladrillo_rojo", "hormigon", 5.5);
    placa(o, "hormigon", -HX, -HZ, HX, HZ, 0.04);
    for x in [-9.0f32, 9.0] { placa(o, "oro", x - 0.15, -HZ, x + 0.15, HZ, 0.05); }
    // (pilastras de ladrillo en las paredes y ventanas altas con luz)
    for z in [-30.0f32, -18.0, -6.0, 6.0, 18.0, 30.0] { for sx in [-1.0f32, 1.0] { blq(o, "ladrillo_rojo", "hormigon", sx * (HX - 0.7), 0.0, z, 1.4, 1.4, 5.5, 0.0);
        o.caja("ventana", "blanco", [sx * (HX - 0.04), 3.0, z + 6.0], 0.06, 1.6, 2.2, 0.0, false); } }
    for z in [-12.0f32, 12.0] { o.viga("cromo2", [-HX, 5.0, z], [HX, 5.0, z], 0.5, false); o.luces([-HX, 4.6, z], [HX, 4.6, z], 0.9, 26); }
    // (el mostrador del medio: una tarima larga con rampas a los dos lados y un oso gigante arriba)
    blq(o, "hormigon", "madera", 0.0, 0.0, 0.0, 14.0, 8.0, 2.6, 0.0);
    rampa(o, "hormigon", "madera", -12.2, 0.0, PI / 2.0, 3.4, 5.2, 2.6); rampa(o, "hormigon", "madera", 12.2, 0.0, -PI / 2.0, 3.4, 5.2, 2.6);
    baranda(o, [-6.9, -3.9], [6.9, -3.9], 2.6); baranda(o, [-6.9, 3.9], [6.9, 3.9], 2.6);
    o.modelo("oso_peluche", [0.0, 2.6, 0.0], 3.6, 0.0, true); o.luz([0.0, 6.0, 0.0], 18.0, [1.5, 1.2, 0.8]);
    par(o, |o, s| {
        // (la cinta: una caja larga y baja con regalos que viajan encima)
        blq(o, "cromo2", "pvp", 17.5 * s, 0.0, -20.0 * s, 3.0, 12.0, 1.15, 0.0);
        for i in 0..5 { let z = -25.0 + i as f32 * 2.5; o.regalo([17.5 * s, 1.15, z * s], 0.9, 0.6 + 0.1 * (i % 3) as f32, 0.2 * i as f32, i + (s > 0.0) as usize, false); }
        for z in [-26.5f32, -13.5] { o.cono("cromo", [15.8 * s, 0.0, z * s], 0.3, 0.3, 1.15, 8, true, false); }
        tarima(o, s, "hormigon", "madera", -17.0, -10.0, 8.0, 6.0, 2.4);
        // (calderas con anillo de luz roja)
        for x in [-17.5f32, -13.5] { o.cono("cromo2", [x * s, 0.0, -31.0 * s], 1.4, 1.4, 4.6, 12, true, true); o.cono("luz_roja", [x * s, 3.9, -31.0 * s], 1.45, 1.45, 0.22, 12, false, false); }
        o.cono("cromo2", [19.0 * s, 0.0, -31.0 * s], 1.4, 1.4, 4.6, 12, true, true);
        blq(o, "contenedor", "cromo2", -5.5 * s, 0.0, -17.0 * s, 2.6, 6.0, 2.6, g(0.0, s));
        blq(o, "madera", "madera", 5.0 * s, 0.0, -8.5 * s, 2.0, 2.0, 1.25, 0.3); blq(o, "madera", "madera", 6.6 * s, 0.0, -9.6 * s, 1.5, 1.5, 2.4, 0.9);
        blq(o, "hormigon", "nieve", 0.0, 0.0, -21.0 * s, 8.0, 1.0, 1.25, 0.0);
        o.modelo("soldado_juguete", [-17.0 * s, 0.0, -17.5 * s], 3.8, g(PI, s), true); o.modelo("cascanueces", [-8.0 * s, 0.0, -25.0 * s], 4.2, g(0.0, s), true);
        o.modelo("caballo_mecedora", [10.5 * s, 0.0, -12.0 * s], 2.2, g(-PI / 2.0, s), true);
        regalo_g(o, 22.5 * s, -9.0 * s, 2.4, 2.4, 0.4, 3); regalo_g(o, -22.5 * s, -29.0 * s, 2.0, 1.4, 0.2, 1);
        o.modelo("torre_regalos", [22.0 * s, 0.0, -3.5 * s], 4.5, 0.0, true);
        poste(o, -24.8 * s, -4.0 * s, 4.5, g(PI / 2.0, s)); o.farol([-11.5 * s, 0.0, -25.0 * s], true);
        // (columnas de hierro con guirnalda, más cajas de envío y juguetes)
        for (x, z) in [(-11.0f32, -5.0f32), (11.0, -19.0), (-23.0, -20.0)] { o.cono("cromo2", [x * s, 0.0, z * s], 0.45, 0.45, 5.4, 10, true, true); o.cono("guirnalda", [x * s, 1.0, z * s], 0.55, 0.55, 0.5, 10, false, false); o.foco("luz_calida", [x * s, 5.7, z * s], 0.2); }
        blq(o, "madera", "madera", -14.0 * s, 0.0, -6.5 * s, 1.6, 1.6, 1.25, 0.2); blq(o, "madera", "madera", -12.4 * s, 0.0, -7.2 * s, 1.4, 1.4, 2.4, 0.7);
        regalo_g(o, 13.5 * s, -23.0 * s, 1.8, 1.4, 0.5, 2); regalo_g(o, 24.0 * s, -26.0 * s, 1.6, 1.2, 0.1, 3);
        o.modelo("oso_peluche", [24.0 * s, 0.0, -17.0 * s], 2.2, g(-PI / 2.0, s), true); o.muneco([-24.0 * s, 0.0, -12.0 * s], 1.3, g(0.5, s));
        o.regalos([4.5 * s, 0.0, -24.0 * s], 6, 90); o.abeto_decorado([-24.0 * s, 0.0, -32.0 * s], 6.5, 17 + (s > 0.0) as u32);
    });
}

/// 3. Lago Congelado: un lago de hielo en el medio, dunas, rocas, cabañas de troncos, iglúes y pinos en la orilla
fn lago(o: &mut Obra) {
    recinto(o, "troncos", "nieve", 5.0);
    elipse(o, "hielo_patinaje", [0.0, 0.045, 0.0], 17.0, 27.0, 48); elipse(o, "suelo_hielo", [0.0, 0.05, 0.0], 12.0, 20.0, 40);
    // (el hielo del medio: bloques y cristales de cobertura)
    for (x, z, giro) in [(-3.0f32, -2.0f32, 0.4f32), (4.0, 3.0, -0.3)] { blq(o, "hielo_bloque", "hielo", x, 0.0, z, 2.2, 2.2, 2.4, giro); }
    o.cristal([0.0, 0.0, 0.0], 5.5); o.cristal([1.4, 0.0, -1.0], 3.8); o.cristal([-1.2, 0.0, 1.2], 4.4);
    o.luz([0.0, 4.0, 0.0], 18.0, [0.6, 1.2, 1.8]);
    // (las cabañas de los costados, con la puerta al lago)
    o.estilo = Some(("troncos", "techo_madera", false));
    o.casa([22.5, 0.0, 0.0], -PI / 2.0, 7.0, 5.5, 41); o.casa([-22.5, 0.0, 0.0], PI / 2.0, 7.0, 5.5, 42);
    o.estilo = None;
    par(o, |o, s| {
        o.estilo = Some(("troncos", "techo_madera", false)); o.casa([-19.0 * s, 0.0, -24.0 * s], g(0.0, s), 6.5, 5.0, 45 + (s > 0.0) as u32); o.estilo = None;
        duna(o, -10.0 * s, -22.0 * s, 1.8); duna(o, 9.0 * s, -16.0 * s, 2.0); duna(o, -13.0 * s, -10.0 * s, 1.7); duna(o, 22.0 * s, -20.0 * s, 2.2);
        blq(o, "nieve", "nieve", 0.0, 0.0, -24.0 * s, 9.0, 1.6, 1.25, 0.0);
        o.roca([-16.0 * s, 0.0, -17.0 * s], 1.7, 3); o.roca([15.0 * s, 0.0, -23.0 * s], 1.6, 4); o.roca([-9.0 * s, 0.0, -6.5 * s], 1.4, 6); o.roca([24.0 * s, 0.0, -9.0 * s], 1.8, 7);
        tarima(o, s, "troncos", "madera", -20.5, -13.0, 7.0, 6.0, 2.3);
        o.iglu([-18.0 * s, 0.0, -33.0 * s], 3.0, g(0.0, s)); o.modelo("trineo", [6.5 * s, 0.0, -5.0 * s], 2.4, g(0.5, s), true);
        o.modelo("pinguino", [4.0 * s, 0.0, -12.0 * s], 0.9, g(PI, s), true); o.modelo("pinguino", [5.2 * s, 0.0, -12.8 * s], 0.8, g(2.5, s), true);
        pino_c(o, 23.5 * s, -34.0 * s, 9.0, 3); pino_c(o, -23.5 * s, -8.0 * s, 8.0, 4); pino_c(o, 19.0 * s, -30.0 * s, 7.5, 5); pino_c(o, 23.5 * s, -14.0 * s, 8.5, 6);
        o.muneco([12.0 * s, 0.0, -27.5 * s], 1.3, g(PI, s)); regalo_g(o, 14.5 * s, -33.5 * s, 2.0, 1.6, 0.4, 3);
        for z in [-30.0f32, -18.0] { poste(o, -24.8 * s, z * s, 4.5, g(PI / 2.0, s)); }
        o.farol([11.5 * s, 0.0, -26.0 * s], true); o.farol([-11.5 * s, 0.0, -26.0 * s], false);
        // (una casilla de pesca sobre el hielo, cristales en la orilla, dunas contra los muros y un árbol decorado)
        blq(o, "madera_roja", "techo_madera", 12.5 * s, 0.0, -7.0 * s, 3.0, 3.0, 2.6, g(0.4, s)); o.corona([12.5 * s, 1.6, -5.45 * s], g(0.4 + PI, s) + PI, 0.45);
        o.cristal([-14.0 * s, 0.0, -15.0 * s], 3.0); o.cristal([-14.8 * s, 0.0, -14.2 * s], 2.2); o.cristal([14.5 * s, 0.0, -17.0 * s], 3.4);
        o.abeto_decorado([-8.0 * s, 0.0, -31.0 * s], 7.0, 33 + (s > 0.0) as u32); o.muneco([-5.0 * s, 0.0, -9.0 * s], 1.0, g(0.2, s));
        duna(o, 24.0 * s, -27.0 * s, 1.6); duna(o, -23.0 * s, -20.0 * s, 1.8); o.regalos([18.0 * s, 0.0, -27.0 * s], 6, 70);
        o.luz([-18.0 * s, 4.0, -24.0 * s], 14.0, [1.5, 1.1, 0.6]);
    });
}

/// 4. Aldea de Jengibre: casitas de galleta como cobertura, gomitas gigantes, piruletas y glaseado en los muros
fn aldea(o: &mut Obra) {
    recinto(o, "jengibre", "blanco", 5.0);
    placa(o, "suelo_piedra", -9.0, -HZ, 9.0, HZ, 0.04); placa(o, "adoquin_azul", -2.5, -HZ, 2.5, HZ, 0.05);
    // (el glaseado que chorrea por arriba de los muros)
    for (a, b) in [([-HX, -HZ], [HX, -HZ]), ([HX, -HZ], [HX, HZ]), ([HX, HZ], [-HX, HZ]), ([-HX, HZ], [-HX, -HZ])] {
        let (dx, dz) = (b[0] - a[0], b[1] - a[1]); let l = (dx * dx + dz * dz).sqrt(); let n = (l / 1.4) as usize;
        for i in 0..n { let t = (i as f32 + 0.5) / n as f32; let (x, z) = (a[0] + dx * t, a[1] + dz * t); let k = (x * 3.0 + z * 5.0) as i32;
            o.esfera("blanco", [x, 4.85 - hash(k, 1, 9) * 0.5, z], 0.34, 0.8, 6, false); } }
    o.modelo("carrusel", [0.0, 0.0, 0.0], 7.0, 0.0, true); o.luz([0.0, 5.0, 0.0], 18.0, [1.6, 1.2, 0.8]);
    for q in 0..6 { let a = q as f32 / 6.0 * TAU + 0.5; let (x, z) = (a.sin() * 6.2, a.cos() * 6.2);
        o.esfera(["bola_roja", "bola_azul", "regalo_v", "bola_plata", "regalo_a", "regalo_r"][q], [x, 0.75, z], 0.9, 0.85, 10, true); }
    par(o, |o, s| {
        o.estilo = Some(("galleta_glas", "nieve", true));
        o.casa([-18.0 * s, 0.0, -24.0 * s], g(0.0, s), 7.0, 5.5, 61); o.casa([18.0 * s, 0.0, -14.0 * s], g(-PI / 2.0, s), 6.0, 5.0, 62); o.casa([-19.5 * s, 0.0, -6.0 * s], g(PI / 2.0, s), 6.0, 5.0, 63);
        o.estilo = None;
        tarima(o, s, "jengibre", "blanco", 12.5, -23.0, 7.0, 6.0, 2.3);
        for (x, z, w, d) in [(0.0f32, -20.0f32, 7.0f32, 1.2f32), (-5.5, -12.0, 1.2, 5.5), (5.5, -9.0, 1.2, 4.5), (13.0, -4.5, 5.0, 1.2)] { blq(o, "jengibre", "blanco", x * s, 0.0, z * s, w, d, 1.25, 0.0); }
        for (x, z, r, m) in [(-7.5f32, -14.0f32, 0.9f32, "bola_roja"), (-6.0, -15.0, 0.7, "bola_azul"), (-6.6, -12.8, 0.8, "regalo_v"), (14.0, -29.0, 1.0, "bola_plata"), (15.6, -28.4, 0.8, "bola_roja")] {
            o.esfera(m, [x * s, r * 0.8, z * s], r, 0.85, 10, true); }
        o.modelo("galleta", [8.0 * s, 0.0, -17.0 * s], 3.0, g(PI, s), true); o.modelo("galleta", [-6.0 * s, 0.0, -22.5 * s], 2.4, g(PI, s), true);
        for (x, z) in [(-12.0f32, -19.0f32), (11.0, -6.0), (22.0, -22.0)] { o.cono("caramelo", [x * s, 0.0, z * s], 0.07, 0.07, 2.4, 6, false, false); o.cono("caramelo", [x * s, 2.4, z * s], 0.9, 0.9, 0.12, 14, true, false); }
        poste(o, 9.2 * s, -25.0 * s, 5.0, g(0.0, s)); poste(o, -9.2 * s, -25.0 * s, 5.0, g(PI, s));
        regalo_g(o, 22.0 * s, -31.0 * s, 2.2, 2.0, 0.3, 2); pino_c(o, -23.0 * s, -35.0 * s, 7.0, 6); pino_c(o, 23.5 * s, -9.0 * s, 7.5, 7);
        o.muneco([-12.0 * s, 0.0, -8.0 * s], 1.3, g(0.3, s));
        // (más casitas chicas de cobertura, piruletas, gomitas, bastones y un árbol decorado)
        o.estilo = Some(("galleta_glas", "nieve", true)); o.casa([21.5 * s, 0.0, -2.0 * s], g(-PI / 2.0, s), 4.5, 4.0, 64); o.casa([-14.0 * s, 0.0, -32.0 * s], g(0.0, s), 3.6, 3.2, 65); o.estilo = None;
        for (x, z) in [(-3.0f32, -9.0f32), (17.0, -9.5), (-15.0, -15.0), (4.0, -4.0)] { o.cono("caramelo", [x * s, 0.0, z * s], 0.07, 0.07, 2.2, 6, false, false); o.cono("caramelo", [x * s, 2.2, z * s], 0.75, 0.75, 0.12, 14, true, false); }
        for (x, z, r, m) in [(-21.0f32, -13.0f32, 1.0f32, "bola_azul"), (-22.5, -12.0, 0.7, "regalo_r"), (6.0, -26.0, 0.8, "bola_roja"), (20.0, -17.0, 0.9, "regalo_a")] { o.esfera(m, [x * s, r * 0.8, z * s], r, 0.85, 10, true); }
        poste(o, -24.8 * s, -17.0 * s, 4.5, g(PI / 2.0, s)); poste(o, 24.8 * s, -26.0 * s, 4.5, g(-PI / 2.0, s)); poste(o, 3.0 * s, -6.0 * s, 3.5, g(0.5, s));
        o.abeto_decorado([-24.0 * s, 0.0, -28.0 * s], 6.5, 29 + (s > 0.0) as u32); o.regalos([-14.0 * s, 0.0, -21.0 * s], 6, 80); o.farol([-9.0 * s, 0.0, -12.0 * s], true); o.farol([9.0 * s, 0.0, -2.0 * s], false);
    });
}

/// 5. Taller del Trineo: graneros, fardos y regalos, un trineo gigante en el medio y tarimas de altillo
fn taller(o: &mut Obra) {
    recinto(o, "madera_roja", "nieve", 5.0);
    placa(o, "parquet", -12.0, -20.0, 12.0, 20.0, 0.04); placa(o, "suelo_piedra", -4.0, -HZ, 4.0, -20.0, 0.04); placa(o, "suelo_piedra", -4.0, 20.0, 4.0, HZ, 0.04);
    o.modelo("trineo", [0.0, 0.0, 0.0], 5.0, PI / 2.0, true); o.luz([0.0, 4.0, 0.0], 18.0, [1.7, 1.2, 0.7]);
    for q in 0..5 { o.regalo([0.0, 1.2, -1.2 + q as f32 * 0.6], 0.8, 0.5, q as f32, q, false); }
    o.modelo("reno_luces", [-3.5, 0.0, -9.0], 2.4, 0.0, true); o.modelo("reno_luces", [3.5, 0.0, 9.0], 2.4, PI, true);
    par(o, |o, s| {
        granero(o, [-18.0 * s, 0.0, -21.0 * s], g(0.0, s), 12.0, 8.0, 4.4);
        tarima(o, s, "madera_roja", "madera", 15.0, -8.0, 8.0, 7.0, 2.4);
        // (el banco de trabajo, fardos y troncos)
        blq(o, "madera", "madera", 6.0 * s, 0.0, -14.0 * s, 3.4, 1.4, 1.1, 0.0); o.regalo([5.2 * s, 1.1, -14.0 * s], 0.7, 0.5, 0.4, 1, false); o.regalo([6.8 * s, 1.1, -14.0 * s], 0.6, 0.6, 0.1, 2, false);
        for (x, z, w, d) in [(-8.0f32, -12.0f32, 3.2f32, 1.4f32), (-9.8, -10.8, 1.4, 1.6), (12.0, -26.0, 3.0, 1.4), (-4.0, -22.0, 4.0, 1.2)] { blq(o, "bolsas", "bolsas", x * s, 0.0, z * s, w, d, 1.2, 0.2); }
        blq(o, "bolsas", "bolsas", -8.5 * s, 1.2, -12.2 * s, 2.4, 1.3, 1.0, 0.2);
        for q in 0..3 { blq(o, "troncos", "troncos", 22.0 * s, q as f32 * 0.55, -14.0 * s, 1.0, 5.0, 0.55, 0.0); }
        o.modelo("torre_regalos", [-8.0 * s, 0.0, -4.5 * s], 4.6, 0.0, true); o.modelo("soldado_juguete", [22.0 * s, 0.0, -4.0 * s], 3.2, g(PI, s), true);
        regalo_g(o, 22.0 * s, -30.0 * s, 2.4, 2.2, 0.3, 0); regalo_g(o, -22.5 * s, -31.0 * s, 1.8, 1.5, 0.7, 1); regalo_g(o, 11.5 * s, -33.5 * s, 1.6, 1.2, 0.2, 3);
        o.muneco([-12.0 * s, 0.0, -31.0 * s], 1.3, g(0.2, s)); pino_c(o, 23.5 * s, -34.0 * s, 8.0, 3); pino_c(o, 23.0 * s, 7.0 * s, 8.0, 4);
        poste(o, 24.8 * s, -20.0 * s, 4.5, g(-PI / 2.0, s)); o.farol([11.5 * s, 0.0, -24.0 * s], true); o.farol([-11.5 * s, 0.0, -16.0 * s], false);
        // (estante de juguetes contra el muro, más fardos, renos, regalos y un pino decorado)
        o.caja("madera", "madera", [24.6 * s, 0.0, -9.0 * s], 0.6, 2.8, 4.0, g(0.0, s), true);
        for (i, y) in [0.5f32, 1.4, 2.3].iter().enumerate() { o.caja("madera_blanca", "madera_blanca", [24.0 * s, *y, -9.0 * s], 0.9, 0.08, 4.0, g(0.0, s), false); o.regalos([24.0 * s, y + 0.1, (-12.0 + i as f32 * 3.0) * s], 3, 100 + i as u32); }
        o.modelo("cascanueces", [23.5 * s, 0.0, -22.5 * s], 2.4, g(-PI / 2.0, s), true); o.modelo("reno", [-12.0 * s, 0.0, -9.0 * s], 2.0, g(0.8, s), true);
        blq(o, "bolsas", "bolsas", 0.0, 0.0, -17.0 * s, 4.0, 1.4, 1.2, 0.0); blq(o, "bolsas", "bolsas", -1.0 * s, 1.2, -17.0 * s, 2.0, 1.2, 1.0, 0.0);
        o.abeto_decorado([-23.0 * s, 0.0, -9.0 * s], 7.0, 41 + (s > 0.0) as u32); o.regalos([13.5 * s, 0.0, -17.0 * s], 6, 110); o.muneco([-5.0 * s, 0.0, -28.5 * s], 1.0, g(0.0, s));
        o.luz([-18.0 * s, 5.5, -19.0 * s], 16.0, [1.5, 1.1, 0.6]);
    });
}

#[cfg(test)]
mod pruebas {
    use super::*;
    /// la distancia en planta de un punto a un triángulo (0 si está adentro)
    fn dist_tri(p: [f32; 2], t: [[f32; 2]; 3]) -> f32 {
        let lado = |a: [f32; 2], b: [f32; 2]| { let (d, e) = ([b[0] - a[0], b[1] - a[1]], [p[0] - a[0], p[1] - a[1]]); let l2 = d[0] * d[0] + d[1] * d[1];
            let u = if l2 < 1e-9 { 0.0 } else { ((e[0] * d[0] + e[1] * d[1]) / l2).clamp(0.0, 1.0) }; ((e[0] - d[0] * u).powi(2) + (e[1] - d[1] * u).powi(2)).sqrt() };
        let cr = |a: [f32; 2], b: [f32; 2]| (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
        let (c0, c1, c2) = (cr(t[0], t[1]), cr(t[1], t[2]), cr(t[2], t[0]));
        let plano = (c0.abs() + c1.abs() + c2.abs()) < 1e-6;   // (un triángulo vertical se ve de canto: un segmento)
        if !plano && ((c0 >= 0.0 && c1 >= 0.0 && c2 >= 0.0) || (c0 <= 0.0 && c1 <= 0.0 && c2 <= 0.0)) { return 0.0; }
        lado(t[0], t[1]).min(lado(t[1], t[2])).min(lado(t[2], t[0]))
    }
    #[test]
    fn las_arenas_cierran() {
        for k in 0..MAPAS.len() {
            let o = armar(k); let (mut v, mut t) = (0usize, 0usize);
            for tr in o.trozos.values() { assert_eq!(tr.p.len(), tr.n.len()); assert_eq!(tr.p.len(), tr.uv.len()); v += tr.p.len();
                for (_, ix) in &tr.por { assert!(ix.len() % 3 == 0 && ix.iter().all(|&i| (i as usize) < tr.p.len())); t += ix.len() / 3; } }
            println!("{}: {} pedazos, {v} vértices, {t} triángulos, {} que chocan, {} luces", MAPAS[k].0, o.trozos.len(), o.choque.len() / 9, o.luces.len());
            assert!(o.choque.len() % 9 == 0 && t < 250_000 && o.spawns.len() == 6);
            assert_eq!(indice(MAPAS[k].0), Some(k));
            let l = limites(k);
            for (eq, ss) in spawns(k).iter().enumerate() { for (p, _) in ss {
                assert!(p[0] > l[0] && p[0] < l[1] && p[2] > l[2] && p[2] < l[3], "arena {k}: salida fuera de los límites {p:?}");
                for tri in o.choque.chunks(9) {
                    let ys = [tri[1], tri[4], tri[7]]; let (y0, y1) = (ys.iter().cloned().fold(f32::MAX, f32::min), ys.iter().cloned().fold(f32::MIN, f32::max));
                    if y1 < 0.3 || y0 > 1.7 { continue; }
                    let d = dist_tri([p[0], p[2]], [[tri[0], tri[2]], [tri[3], tri[5]], [tri[6], tri[8]]]);
                    assert!(d >= 1.0, "arena {k}, equipo {eq}: la salida {p:?} queda a {d} m de un triángulo que choca {tri:?}");
                } } }
        }
    }
}

// ---------------- Server 2: el Build Battle navideño ----------------
/// el nombre interno del mapa del Build Battle (también el de su sala)
pub const OBRA: &str = "LB_Obra";
/// cuántas parcelas hay (una por jugador)
pub const PARCELAS: usize = 6;
/// el centro de cada parcela (2 columnas a los costados del pasillo, 3 filas)
pub fn parcela_centro(k: usize) -> [f32; 3] { let k = k % PARCELAS; [if k % 2 == 0 { -12.5 } else { 12.5 }, 0.0, [-24.0, 0.0, 24.0][k / 2]] }
/// lo de adentro de una parcela [x0, x1, z0, z1] (donde se puede construir)
pub fn parcela(k: usize) -> [f32; 4] { let c = parcela_centro(k); [c[0] - 5.6, c[0] + 5.6, c[2] - 8.6, c[2] + 8.6] }
/// desde dónde se mira una parcela al votarla: arriba, del lado del pasillo (posición, giro y cabeceo)
pub fn obra_vista(k: usize) -> ([f32; 3], f32, f32) {
    let c = parcela_centro(k); let s = if c[0] < 0.0 { 1.0 } else { -1.0 };
    ([c[0] + s * 7.5, 7.5, c[2]], if s > 0.0 { -PI / 2.0 } else { PI / 2.0 }, -0.62)
}
/// el mapa: el mismo recinto nevado de las arenas, un pasillo con el abeto y seis parcelas cerradas con su número
pub(crate) fn armar_obra() -> Obra {
    let mut o = Obra::default();
    terreno(&mut o);
    recinto(&mut o, "hielo_bloque", "nieve", 5.0);
    placa(&mut o, "suelo_piedra", -6.4, -HZ, 6.4, HZ, 0.04);
    o.cono("perla", [0.0, 0.0, 0.0], 3.2, 3.0, 0.5, 24, true, true); o.abeto_decorado([0.0, 0.5, 0.0], 9.0, 21);
    let pisos = ["alfombra", "cesped", "madera", "suelo_hielo", "nieve", "suelo_piedra"];
    let luces = ["luz_roja", "luz_verde", "luz_azul", "luz_calida", "luz_roja", "luz_verde"];
    for k in 0..PARCELAS {
        let [x0, x1, z0, z1] = parcela(k); let c = parcela_centro(k); let t = 0.45; let alto = 3.0;
        placa(&mut o, pisos[k], x0, z0, x1, z1, 0.06);
        // (las cuatro paredes: cerrada del todo, se entra y se sale por el server)
        pared(&mut o, "hielo_bloque", "nieve", [x0 - t / 2.0, z0 - t], [x0 - t / 2.0, z1 + t], 0.0, alto, t);
        pared(&mut o, "hielo_bloque", "nieve", [x1 + t / 2.0, z0 - t], [x1 + t / 2.0, z1 + t], 0.0, alto, t);
        pared(&mut o, "hielo_bloque", "nieve", [x0, z0 - t / 2.0], [x1, z0 - t / 2.0], 0.0, alto, t);
        pared(&mut o, "hielo_bloque", "nieve", [x0, z1 + t / 2.0], [x1, z1 + t / 2.0], 0.0, alto, t);
        o.detalle = true;
        // (el número grande en la pared que da al pasillo, luces arriba y una luz adentro)
        let (xa, giro) = if c[0] < 0.0 { (x1 + t + 0.05, PI / 2.0) } else { (x0 - t - 0.05, -PI / 2.0) };
        o.letrero(&format!("{}", k + 1), [xa, 1.0, c[2]], giro, 0.35, luces[k]);
        for q in 0..=10 { let z = z0 + (z1 - z0) * q as f32 / 10.0; o.foco(luces[(k + q) % 6], [xa, alto + 0.15, z], 0.13); }
        o.luz([c[0], 5.5, c[2]], 16.0, [1.4, 1.2, 0.95]);
        o.detalle = false;
    }
    // (adornos del pasillo)
    o.detalle = true;
    for z in [-30.0f32, -12.0, 12.0, 30.0] { o.regalos([0.0, 0.0, z], 5, 60 + z as u32); }
    for z in [-20.0f32, 20.0] { o.farol([0.0, 0.0, z], true); }
    o.luz([0.0, 6.0, 0.0], 22.0, [1.5, 1.2, 0.7]);
    o.detalle = false;
    bosque(&mut o, 91);
    for k in 0..PARCELAS { let c = parcela_centro(k); o.spawns.push(([c[0], 1.1, c[2]], Some(if c[0] < 0.0 { PI / 2.0 } else { -PI / 2.0 }))); }
    o
}

// ---------------- Server 3: la isla de los JBuddys ----------------
/// el nombre interno de la isla de los JBuddys (también el de su sala de red)
pub const JBS: &str = "LB_JBuddys";
/// el nivel del mar alrededor de la isla
pub const MAR_Y: f32 = -0.45;
/// cada juego se juega en su propio mapa (como un lugar aparte): «LB_JBuddys_0» … «LB_JBuddys_3»; la isla es la entrada
pub fn jbs_mapa(j: usize) -> String { format!("{JBS}_{j}") }
/// de qué juego es un mapa (None: no es de un juego de los JBuddys)
pub fn juego_de(nombre: &str) -> Option<usize> { nombre.strip_prefix(JBS)?.strip_prefix('_')?.parse().ok().filter(|&j: &usize| j < 4) }
/// ¿es la isla o el mapa de alguno de sus juegos?
pub fn es_jbs(nombre: &str) -> bool { nombre == JBS || juego_de(nombre).is_some() }
/// el ambiente de cada mapa de los JBuddys: el cielo (arriba, medio, horizonte, en gamma), el sol (dirección y color), si
/// tiene mar, si se ve el cielo pintado (con nubes) o sólo el degradé, y cuánto más de luz de ambiente
pub struct Amb { pub top: [f32; 3], pub mid: [f32; 3], pub bot: [f32; 3], pub sol: [f32; 3], pub sol_col: [f32; 3], pub mar: bool, pub pintado: bool, pub amb: f32 }
pub fn ambiente_jbs(nombre: &str) -> Option<Amb> {
    let verano = Amb { top: col(0x3c96ff), mid: col(0xc8f0ff), bot: col(0x78d7eb), sol: [0.42, 0.78, 0.46], sol_col: [1.0, 0.96, 0.86], mar: true, pintado: true, amb: 1.0 };
    if nombre == JBS { return Some(verano); }
    Some(match juego_de(nombre)? {
        // (de noche arriba de las nubes: la luz de la luna, celeste, y bastante ambiente para ver bien)
        0 => Amb { top: col(0x060a26), mid: col(0x3b2a72), bot: col(0x1a1452), sol: [0.35, 0.62, -0.7], sol_col: [0.5, 0.56, 0.95], mar: false, pintado: false, amb: 2.2 },
        // (un atardecer pastel, rosado)
        1 => Amb { top: col(0x6f8cff), mid: col(0xffc3d9), bot: col(0xffe3f1), sol: [-0.55, 0.42, 0.72], sol_col: [1.0, 0.86, 0.82], mar: false, pintado: false, amb: 1.15 },
        2 => verano,
        _ => Amb { top: col(0x8fd3ff), mid: col(0xfff1d6), bot: col(0xffe2b8), sol: [0.5, 0.75, 0.4], sol_col: [1.0, 0.93, 0.82], mar: false, pintado: true, amb: 1.05 },
    })
}
/// el mapa de un juego
pub(crate) fn armar_jbs_juego(j: usize) -> Obra { match j { 0 => mapa_estrellas(), 1 => mapa_carrera(), 2 => mapa_rey(), _ => mapa_pintura() } }
/// los cuatro bloques gigantes de los minijuegos: dónde está el centro de cada uno (en el piso)
pub fn cajas() -> [[f32; 3]; 4] { [[-15.0, 0.0, -27.0], [15.0, 0.0, -27.0], [-15.0, 0.0, 27.0], [15.0, 0.0, 27.0]] }
/// el papel, la cinta y el color del moño (de la paleta de tubos: 0 amarillo, 1 blanco, 2 rosa) de cada regalo gigante
pub const REGALOS: [(&str, &str, u8); 4] = [("rg_estrellas", "pl_amarillo", 0), ("rg_rayas", "blanco", 1), ("rg_lunares", "pl_amarillo", 0), ("rg_confeti", "pl_rosa", 2)];
/// un regalito cerrado: la caja de papel, la cinta en cruz y el moño de dos bolitas
fn regalito(o: &mut Obra, c: [f32; 3], lado: f32, alto: f32, giro: f32, papel: &str, cinta: &str) {
    o.caja(papel, papel, c, lado / 2.0, alto, lado / 2.0, giro, true);
    o.caja(cinta, cinta, c, lado / 2.0 + 0.015, alto + 0.015, lado * 0.09, giro, false); o.caja(cinta, cinta, c, lado * 0.09, alto + 0.015, lado / 2.0 + 0.015, giro, false);
    let top = [c[0], c[1] + alto, c[2]];
    for s in [-1.0f32, 1.0] { o.esfera(cinta, mas(top, gy([s * lado * 0.13, lado * 0.08, 0.0], giro)), lado * 0.13, 0.65, 8, false); }
}
/// medio lado y alto de los bloques
pub const CAJA_MEDIA: f32 = 4.2; pub const CAJA_ALTO: f32 = 5.6;
/// los plásticos de juguete
const PL: [&str; 7] = ["pl_rojo", "pl_naranja", "pl_amarillo", "pl_verde", "pl_azul", "pl_lila", "pl_rosa"];
/// la isla: un mediodía de verano en una isla de juguete en medio del mar (nada de nieve): el pasto adentro, el campo de
/// goma eva en el medio (20 × 28 m, placas de 2 m como las baldosas de «Pintá la isla»), un cerco de bloques de colores,
/// los cuatro bloques gigantes huecos de los juegos (la tapa se dibuja aparte y se abre cuando uno se acerca), dos
/// arcoíris, palmeras, sombrillas, castillos de arena, globos, pelotas, patitos en el agua y nubes
pub(crate) fn armar_jbs() -> Obra {
    let mut o = Obra::default();
    isla_suelo(&mut o, 62.0, 74.0, 18.0, 3.2, [HX + 4.0, HZ + 4.0]);
    // (el pasto de adentro, el campo de goma eva y su borde de plástico, los caminos de madera a los bloques)
    placa(&mut o, "cesped", -HX, -HZ, HX, HZ, 0.02);
    placa(&mut o, "goma_eva", -10.0, -14.0, 10.0, 14.0, 0.05);
    for (a, b) in [([-10.4f32, -14.4f32], [10.4f32, -14.0f32]), ([-10.4, 14.0], [10.4, 14.4]), ([-10.4, -14.0], [-10.0, 14.0]), ([10.0, -14.0], [10.4, 14.0])] {
        placa(&mut o, "pl_azul", a[0], a[1], b[0], b[1], 0.06); }
    for c in cajas() { let s = c[2].signum(); placa(&mut o, "madera", c[0] - 1.6, s * 14.4, c[0] + 1.6, s * (c[2].abs() - CAJA_MEDIA - 0.2), 0.04); }
    cerco_bloques(&mut o);
    // (los juegos son regalos gigantes cerrados: papel de verano en las cuatro paredes, la cinta que baja por el medio de
    // cada cara, los cantos blancos, la tarjeta con el nombre colgando adelante, una alfombra redonda donde se toca «Jugar»
    // y regalitos alrededor; la tapa con el moño se dibuja aparte —jbs_juego.rs— y se abre al acercarse)
    let nombres = ["ESTRELLAS", "ARCOIRIS", "REY", "PINTURA"];
    for (k, c) in cajas().iter().enumerate() {
        let (h, a) = (CAJA_MEDIA, CAJA_ALTO); let t = 0.35; let (papel, cinta, _) = REGALOS[k];
        let frente = if c[2] < 0.0 { 1.0 } else { -1.0 }; let sup = h + t / 2.0;
        pared(&mut o, papel, papel, [c[0] - h, c[2] - h], [c[0] - h, c[2] + h], 0.0, a, t);
        pared(&mut o, papel, papel, [c[0] + h, c[2] - h], [c[0] + h, c[2] + h], 0.0, a, t);
        pared(&mut o, papel, papel, [c[0] - h, c[2] - h], [c[0] + h, c[2] - h], 0.0, a, t);
        pared(&mut o, papel, papel, [c[0] - h, c[2] + h], [c[0] + h, c[2] + h], 0.0, a, t);
        placa(&mut o, papel, c[0] - h, c[2] - h, c[0] + h, c[2] + h, 0.04);
        o.detalle = true;
        // (la cinta: una franja que sobresale en el medio de cada cara)
        for s in [-1.0f32, 1.0] { o.caja(cinta, cinta, [c[0], 0.0, c[2] + s * (sup + 0.05)], 0.62, a + 0.02, 0.05, 0.0, false);
            o.caja(cinta, cinta, [c[0] + s * (sup + 0.05), 0.0, c[2]], 0.05, a + 0.02, 0.62, 0.0, false); }
        for (sx, sz) in [(-1.0f32, -1.0f32), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)] { o.cono("blanco", [c[0] + sx * sup, 0.0, c[2] + sz * sup], 0.16, 0.16, a + 0.02, 8, true, false); }
        // (la tarjeta blanca con el nombre, colgada de la cinta con un hilo)
        let (zc, g) = (c[2] + frente * (sup + 0.19), if frente > 0.0 { 0.0 } else { PI });
        let ancho = nombres[k].chars().count() as f32 * 6.0 * 0.075 / 2.0 + 0.35;
        o.caja("blanco", "blanco", [c[0], 1.95, zc], ancho, 0.95, 0.04, 0.0, false);
        o.caja(cinta, cinta, [c[0], 1.95, zc + frente * 0.01], ancho - 0.08, 0.06, 0.042, 0.0, false); o.caja(cinta, cinta, [c[0], 2.84, zc + frente * 0.01], ancho - 0.08, 0.06, 0.042, 0.0, false);
        o.letrero(nombres[k], [c[0], 2.17, zc + frente * 0.09], g, 0.075, cinta);
        o.viga("blanco", [c[0], 2.9, zc], [c[0], a, c[2] + frente * (sup + 0.1)], 0.03, false);
        // (la alfombra redonda de adelante, con su borde)
        let pz = c[2] + frente * (h + 2.7); elipse(&mut o, "blanco", [c[0], 0.065, pz], 2.5, 2.5, 28); elipse(&mut o, cinta, [c[0], 0.07, pz], 2.2, 2.2, 28);
        // (regalitos a los costados: cajas con su cinta y su moño)
        for (i, (dx, dz, l, al)) in [(-6.2f32, 0.8f32, 1.5f32, 1.2f32), (-5.6, -2.0, 1.0, 0.8), (6.0, 1.4, 1.3, 1.5), (6.4, -1.6, 0.9, 0.7)].iter().enumerate() {
            let (p2, c2, _) = REGALOS[(k + i + 1) % 4]; regalito(&mut o, [c[0] + dx, 0.0, c[2] + frente * dz], *l, *al, (k * 4 + i) as f32 * 0.7, p2, c2); }
        o.luz([c[0], 3.0, pz], 9.0, [1.0, 0.95, 0.9]);
        globos(&mut o, [c[0] + if c[0] < 0.0 { 7.6 } else { -7.6 }, 0.0, c[2] - frente * 1.5], 60 + k as u32);
        o.detalle = false;
    }
    // (dos arcoíris atrás de los aros de punta, con nubes en las patas; otro enorme en el mar, de fondo)
    for z in [-34.6f32, 34.6] { arcoiris(&mut o, [0.0, 0.0, z], 8.2, 0.55, 0.0); }
    arcoiris(&mut o, [-60.0, MAR_Y, -260.0], 120.0, 6.0, 0.25);
    o.detalle = true;
    for (x, z) in [(-23.0f32, -35.0f32), (23.0, -35.0), (-23.0, 35.0), (23.0, 35.0)] { palmera(&mut o, [x, 0.0, z], 7.5, (x.atan2(z)) + PI, 3 + (x + z) as u32); }
    for x in [-11.0f32, 11.0] { for z in [-15.0f32, 15.0] { globos(&mut o, [x, 0.0, z], (x * 7.0 + z) as u32); } }
    playa(&mut o);
    o.detalle = false;
    cielo_y_mar(&mut o);
    for k in 0..8 { let a = k as f32 / 8.0 * TAU; o.spawns.push(([a.sin() * 12.0, 1.1, a.cos() * 18.0], Some(a + PI))); }
    o
}
/// el suelo de la isla: la arena arriba (no choca: adentro choca una losa), la playa que baja hasta abajo del agua (choca,
/// para que el agua sepa su hondura) y el mar
fn isla_suelo(o: &mut Obra, rx: f32, rz: f32, ancho: f32, hondo: f32, piso: [f32; 2]) {
    let segs = 72;
    elipse(o, "arena", [0.0, 0.0, 0.0], rx, rz, segs);
    let p = |a: f32, d: f32, y: f32| { let (s, c) = (a.sin(), a.cos()); let k = d / (rx * rx * s * s + rz * rz * c * c).sqrt().max(1.0);
        [s * (rx + k * rx), y, c * (rz + k * rz)] };
    for k in 0..segs { let (a0, a1) = (k as f32 / segs as f32 * TAU, (k + 1) as f32 / segs as f32 * TAU);
        // (la playa en dos tramos: suave hasta la orilla y más empinada abajo del agua)
        o.quad_hacia("arena", [p(a0, 0.0, 0.0), p(a0, ancho * 0.6, MAR_Y - 0.25), p(a1, ancho * 0.6, MAR_Y - 0.25), p(a1, 0.0, 0.0)], [0.0, 1.0, 0.0], true);
        o.quad_hacia("arena", [p(a0, ancho * 0.6, MAR_Y - 0.25), p(a0, ancho, -hondo), p(a1, ancho, -hondo), p(a1, ancho * 0.6, MAR_Y - 0.25)], [0.0, 1.0, 0.0], true); }
    // (el mar: una sola lámina grande; abajo, el fondo de arena)
    let l = 420.0; o.quad_hacia("mar", [[-l, MAR_Y, -l], [-l, MAR_Y, l], [l, MAR_Y, l], [l, MAR_Y, -l]], [0.0, 1.0, 0.0], false);
    o.quad_hacia("arena", [[-l, -hondo - 0.2, -l], [-l, -hondo - 0.2, l], [l, -hondo - 0.2, l], [l, -hondo - 0.2, -l]], [0.0, 1.0, 0.0], true);
    o.choque_caja([0.0, -1.0, 0.0], piso[0], 1.0, piso[1], 0.0);
}
/// el cerco: bloques de juguete de colores (de 2 m, algunos más altos o con otro arriba) y una pared que no se ve, más alta
fn cerco_bloques(o: &mut Obra) {
    let mut pts = vec![]; let mut z = -HZ - 1.0; while z <= HZ + 1.01 { pts.push([-HX - 1.0, z]); pts.push([HX + 1.0, z]); z += 2.0; }
    let mut x = -HX + 1.0; while x <= HX - 0.99 { pts.push([x, -HZ - 1.0]); pts.push([x, HZ + 1.0]); x += 2.0; }
    for (i, q) in pts.iter().enumerate() { let j = i as i32; let col = PL[(hash(j, 1, 77) * 7.0) as usize % 7];
        let alto = if hash(j, 2, 77) < 0.3 { 2.6 } else { 1.8 }; let g = (hash(j, 3, 77) - 0.5) * 0.12;
        o.caja(col, col, [q[0], 0.0, q[1]], 0.97, alto, 0.97, g, true);
        o.detalle = true;
        let r = hash(j, 4, 77);
        if r < 0.16 { let c2 = PL[(hash(j, 5, 77) * 7.0) as usize % 7]; o.caja(c2, c2, [q[0], alto, q[1]], 0.6, 1.2, 0.6, 0.6 + g, false); }
        else if r < 0.26 { let c2 = PL[(hash(j, 6, 77) * 7.0) as usize % 7]; o.cono(c2, [q[0], alto, q[1]], 0.8, 0.02, 1.3, 4, false, false); }
        else if r < 0.32 { o.esfera("pelota", [q[0], alto + 0.55, q[1]], 0.55, 1.0, 12, false); }
        o.detalle = false; }
    let (a, t) = (4.6, 1.0);
    o.choque_caja([-HX - 1.0, 0.0, 0.0], t, a, HZ + 2.0, 0.0); o.choque_caja([HX + 1.0, 0.0, 0.0], t, a, HZ + 2.0, 0.0);
    o.choque_caja([0.0, 0.0, -HZ - 1.0], HX + 2.0, a, t, 0.0); o.choque_caja([0.0, 0.0, HZ + 1.0], HX + 2.0, a, t, 0.0);
}
/// un caño de `a` a `b` (radios r0 → r1), con la textura alrededor y a lo largo
fn tubo(o: &mut Obra, mat: &str, a: [f32; 3], b: [f32; 3], r0: f32, r1: f32, segs: usize) {
    let d = sub(b, a); let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt(); if l < 1e-4 { return; }
    let f = [d[0] / l, d[1] / l, d[2] / l]; let r0v = if f[1].abs() < 0.9 { [0.0, 1.0, 0.0] } else { [1.0, 0.0, 0.0] };
    let x = nrm(cruz(f, r0v)); let y = cruz(x, f); let m = mi(mat); let t = tam_de(m).max(0.5);
    let mut vs = vec![]; let mut ix = vec![];
    for k in 0..=segs { let an = k as f32 / segs as f32 * TAU; let (s, c) = (an.sin(), an.cos()); let n = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s];
        let u = an * r0.max(r1) / t;
        vs.push(([a[0] + n[0] * r0, a[1] + n[1] * r0, a[2] + n[2] * r0], n, [u, 0.0])); vs.push(([b[0] + n[0] * r1, b[1] + n[1] * r1, b[2] + n[2] * r1], n, [u, -l / t])); }
    for k in 0..segs as u32 { let (p, q, r, s) = (k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 3); ix.extend_from_slice(&[p, s, r, p, q, s]); }
    o.tris(m, a, &vs, &ix, false);
}
/// una palmera: el tronco curvo de anillos, ocho hojas que se arquean y caen, y cocos
fn palmera(o: &mut Obra, c: [f32; 3], alto: f32, giro: f32, sem: u32) {
    let dir = [giro.sin(), 0.0, giro.cos()]; let inc = alto * (0.16 + hash(sem as i32, 1, 91) * 0.12);
    let pt = |t: f32| [c[0] + dir[0] * inc * t * t, c[1] + alto * t, c[2] + dir[2] * inc * t * t];
    let n = 6; for i in 0..n { let (t0, t1) = (i as f32 / n as f32, (i + 1) as f32 / n as f32); tubo(o, "palma", pt(t0), pt(t1), 0.34 - 0.14 * t0, 0.34 - 0.14 * t1, 8); }
    o.choque_caja(c, 0.3, alto * 0.6, 0.3, 0.0);
    let top = pt(1.0); let m = mi("hoja_palma");
    for k in 0..8 { let fi = k as f32 / 8.0 * TAU + hash(sem as i32, k + 2, 92) * 0.5; let hd = [fi.sin(), 0.0, fi.cos()]; let lado = [hd[2], 0.0, -hd[0]];
        let largo = alto * (0.46 + hash(sem as i32, k + 20, 92) * 0.14); let caida = 0.55 + hash(sem as i32, k + 40, 92) * 0.5;
        let mut vs = vec![]; let mut ix = vec![]; let partes = 6;
        for j in 0..=partes { let t = j as f32 / partes as f32; let w = 0.55 * largo * 0.42;
            let e = [top[0] + hd[0] * largo * t, top[1] + largo * (0.3 * t - caida * t * t), top[2] + hd[2] * largo * t];
            let medio = [e[0], e[1] + 0.12 * (1.0 - t), e[2]];
            vs.push(([e[0] - lado[0] * w, e[1] - 0.1, e[2] - lado[2] * w], [0.0, 1.0, 0.0], [0.0, t])); vs.push((medio, [0.0, 1.0, 0.0], [0.5, t]));
            vs.push(([e[0] + lado[0] * w, e[1] - 0.1, e[2] + lado[2] * w], [0.0, 1.0, 0.0], [1.0, t])); }
        for j in 0..partes as u32 { let b = j * 3; for (p, q) in [(0u32, 1u32), (1, 2)] {
            let (a0, a1, b0, b1) = (b + p, b + q, b + 3 + p, b + 3 + q); ix.extend_from_slice(&[a0, b0, b1, a0, b1, a1, a0, b1, b0, a0, a1, b1]); } }
        o.tris(m, top, &vs, &ix, false); }
    for k in 0..3 { let a = k as f32 / 3.0 * TAU + 0.4; o.esfera("tronco", [top[0] + a.sin() * 0.3, top[1] - 0.35, top[2] + a.cos() * 0.3], 0.2, 1.0, 8, false); }
}
/// un arcoíris de seis franjas de plástico (de radio `r` y `w` cada franja), parado en `c` y girado `giro`
fn arcoiris(o: &mut Obra, c: [f32; 3], r: f32, w: f32, giro: f32) {
    let bandas = ["pl_rojo", "pl_naranja", "pl_amarillo", "pl_verde", "pl_azul", "pl_lila"]; let segs = 28; let hz = w * 0.55;
    let p = |rr: f32, a: f32, z: f32| mas(c, gy([a.cos() * rr, a.sin() * rr, z], giro));
    let fr = gy([0.0, 0.0, 1.0], giro); let at = [-fr[0], -fr[1], -fr[2]];
    for (k, mat) in bandas.iter().enumerate() { let (ro, ri) = (r - k as f32 * w, r - (k + 1) as f32 * w);
        for s in 0..segs { let (a0, a1) = (s as f32 / segs as f32 * PI, (s + 1) as f32 / segs as f32 * PI); let am = (a0 + a1) / 2.0;
            o.quad_hacia(mat, [p(ri, a0, hz), p(ro, a0, hz), p(ro, a1, hz), p(ri, a1, hz)], fr, false);
            o.quad_hacia(mat, [p(ri, a0, -hz), p(ro, a0, -hz), p(ro, a1, -hz), p(ri, a1, -hz)], at, false);
            if k == 0 { o.quad_hacia(mat, [p(ro, a0, -hz), p(ro, a0, hz), p(ro, a1, hz), p(ro, a1, -hz)], gy([am.cos(), am.sin(), 0.0], giro), false); }
            if k == 5 { o.quad_hacia(mat, [p(ri, a0, -hz), p(ri, a0, hz), p(ri, a1, hz), p(ri, a1, -hz)], gy([-am.cos(), -am.sin(), 0.0], giro), false); } } }
    // (las nubes en las patas)
    for sx in [-1.0f32, 1.0] { let base = mas(c, gy([sx * (r - 3.0 * w), 0.0, 0.0], giro)); nube(o, base, w * 3.2, (r * 10.0) as u32 + (sx + 1.0) as u32); }
}
/// una nube: varias esferas blancas achatadas, juntas
fn nube(o: &mut Obra, c: [f32; 3], s: f32, sem: u32) {
    for k in 0..6 { let j = k as i32; let a = hash(j, 1, sem) * TAU; let d = s * (0.2 + hash(j, 2, sem) * 0.8);
        o.esfera("nube", [c[0] + a.sin() * d, c[1] + s * 0.15 * hash(j, 3, sem), c[2] + a.cos() * d * 0.6], s * (0.55 + hash(j, 4, sem) * 0.45), 0.72, 12, false); }
}
/// un ramo de globos atados a un bloquecito
fn globos(o: &mut Obra, c: [f32; 3], sem: u32) {
    let col = PL[(sem % 7) as usize]; o.caja(col, col, c, 0.25, 0.5, 0.25, 0.3, false);
    for k in 0..5 { let j = k as i32; let a = hash(j, 1, sem) * TAU; let d = 0.3 + hash(j, 2, sem) * 0.5; let y = 3.6 + hash(j, 3, sem) * 1.5;
        let g = [c[0] + a.sin() * d, y, c[2] + a.cos() * d]; let m = PL[(hash(j, 4, sem) * 7.0) as usize % 7];
        o.esfera(m, g, 0.42, 1.22, 10, false); o.viga("blanco", [c[0], 0.5, c[2]], [g[0], y - 0.5, g[2]], 0.025, false); }
}
/// una sombrilla de playa de gajos de dos colores, con su lona
fn sombrilla(o: &mut Obra, c: [f32; 3], a: &str, b: &str, giro: f32) {
    o.viga("blanco", c, [c[0], c[1] + 2.7, c[2]], 0.07, false);
    let tope = [c[0], c[1] + 2.75, c[2]]; let n = 10;
    for k in 0..n { let (a0, a1) = (k as f32 / n as f32 * TAU, (k + 1) as f32 / n as f32 * TAU); let r = 1.7; let y = c[1] + 2.15;
        let (p0, p1) = ([c[0] + a0.sin() * r, y, c[2] + a0.cos() * r], [c[0] + a1.sin() * r, y, c[2] + a1.cos() * r]); let m = if k % 2 == 0 { a } else { b };
        o.tri_hacia(m, [tope, p0, p1], [0.0, 1.0, 0.0]); o.tri_hacia(m, [tope, p0, p1], [0.0, -1.0, 0.0]); }
    let d = [giro.sin(), giro.cos()]; let q = [c[0] + d[0] * 1.6, c[2] + d[1] * 1.6];
    o.quad_hacia(b, [[q[0] - d[1] * 0.5 - d[0] * 0.9, 0.03, q[1] + d[0] * 0.5 - d[1] * 0.9], [q[0] + d[1] * 0.5 - d[0] * 0.9, 0.03, q[1] - d[0] * 0.5 - d[1] * 0.9],
        [q[0] + d[1] * 0.5 + d[0] * 0.9, 0.03, q[1] - d[0] * 0.5 + d[1] * 0.9], [q[0] - d[1] * 0.5 + d[0] * 0.9, 0.03, q[1] + d[0] * 0.5 + d[1] * 0.9]], [0.0, 1.0, 0.0], false);
}
/// un castillo de arena: la base, cuatro torres, la del medio más alta y su banderita
fn castillo(o: &mut Obra, c: [f32; 3], s: f32) {
    o.caja("arena", "arena", c, 1.1 * s, 0.6 * s, 1.1 * s, 0.2, false);
    for (dx, dz) in [(-1.0f32, -1.0f32), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)] { let p = mas(c, gy([dx * 1.05 * s, 0.0, dz * 1.05 * s], 0.2));
        o.cono("arena", p, 0.38 * s, 0.3 * s, 1.1 * s, 8, true, false); o.cono("arena", [p[0], p[1] + 1.1 * s, p[2]], 0.34 * s, 0.02, 0.4 * s, 8, false, false); }
    o.cono("arena", [c[0], c[1] + 0.6 * s, c[2]], 0.55 * s, 0.45 * s, 1.2 * s, 10, true, false);
    let m = [c[0], c[1] + 1.8 * s, c[2]]; o.viga("blanco", m, [m[0], m[1] + 0.9 * s, m[2]], 0.04 * s, false);
    o.tri_hacia("pl_rojo", [[m[0], m[1] + 0.9 * s, m[2]], [m[0], m[1] + 0.55 * s, m[2]], [m[0] + 0.5 * s, m[1] + 0.72 * s, m[2]]], [0.0, 0.0, 1.0]);
    o.tri_hacia("pl_rojo", [[m[0], m[1] + 0.9 * s, m[2]], [m[0], m[1] + 0.55 * s, m[2]], [m[0] + 0.5 * s, m[1] + 0.72 * s, m[2]]], [0.0, 0.0, -1.0]);
}
/// un patito de goma gigante flotando
fn patito(o: &mut Obra, c: [f32; 3], s: f32, giro: f32) {
    let f = [giro.sin(), 0.0, giro.cos()];
    o.esfera("pl_amarillo", [c[0], c[1] + 0.25 * s, c[2]], s, 0.62, 14, false);
    o.esfera("pl_amarillo", [c[0] - f[0] * 0.8 * s, c[1] + 0.6 * s, c[2] - f[2] * 0.8 * s], 0.35 * s, 1.0, 10, false);
    let h = [c[0] + f[0] * 0.5 * s, c[1] + 1.05 * s, c[2] + f[2] * 0.5 * s]; o.esfera("pl_amarillo", h, 0.55 * s, 1.0, 14, false);
    o.esfera("pl_naranja", [h[0] + f[0] * 0.52 * s, h[1] - 0.08 * s, h[2] + f[2] * 0.52 * s], 0.28 * s, 0.42, 10, false);
    for sx in [-1.0f32, 1.0] { let l = [f[2] * sx, 0.0, -f[0] * sx];
        o.esfera("pizarron", [h[0] + f[0] * 0.42 * s + l[0] * 0.24 * s, h[1] + 0.14 * s, h[2] + f[2] * 0.42 * s + l[2] * 0.24 * s], 0.08 * s, 1.0, 8, false); }
}
/// la playa de afuera del cerco: palmeras, sombrillas con lonas, castillos de arena y pelotas
fn playa(o: &mut Obra) {
    let mut n = 0; let mut k = 0;
    while n < 30 && k < 400 { k += 1; let a = hash(k, 1, 31) * TAU; let (rx, rz) = (38.0 + hash(k, 2, 31) * 16.0, 50.0 + hash(k, 2, 31) * 16.0);
        let (x, z) = (a.sin() * rx, a.cos() * rz); if x.abs() < HX + 5.0 && z.abs() < HZ + 5.0 { continue; }
        palmera(o, [x, 0.0, z], 7.0 + hash(k, 3, 31) * 4.0, a + (hash(k, 4, 31) - 0.5) * 1.2, k as u32); n += 1; }
    for i in 0..8 { let a = (i as f32 + 0.5) / 8.0 * TAU + 0.2; let (x, z) = (a.sin() * 50.0, a.cos() * 61.0);
        sombrilla(o, [x, 0.0, z], PL[i % 7], "blanco", a + PI); }
    for i in 0..5 { let a = (i as f32 + 0.1) / 5.0 * TAU; castillo(o, [a.sin() * 44.0, 0.0, a.cos() * 56.0], 0.8 + hash(i, 1, 33) * 0.5); }
    for i in 0..10 { let a = hash(i, 1, 34) * TAU; let (x, z) = (a.sin() * (34.0 + hash(i, 2, 34) * 20.0), a.cos() * (46.0 + hash(i, 2, 34) * 20.0));
        if x.abs() < HX + 3.0 && z.abs() < HZ + 3.0 { continue; } let r = 0.35 + hash(i, 3, 34) * 0.4; o.esfera("pelota", [x, r, z], r, 1.0, 12, false); }
}
/// el mar y el cielo: patitos flotando y nubes grandes alrededor
fn cielo_y_mar(o: &mut Obra) {
    patito(o, [-34.0, MAR_Y, 104.0], 3.6, 2.4); patito(o, [-27.0, MAR_Y, 109.0], 1.4, 2.1); patito(o, [-24.0, MAR_Y, 103.0], 1.2, 2.6);
    patito(o, [96.0, MAR_Y, -18.0], 3.0, -1.2); patito(o, [-90.0, MAR_Y, -48.0], 2.4, 1.0);
    for k in 0..16 { let a = hash(k, 1, 51) * TAU; let r = 120.0 + hash(k, 2, 51) * 200.0; nube(o, [a.sin() * r, 45.0 + hash(k, 3, 51) * 30.0, a.cos() * r], 10.0 + hash(k, 4, 51) * 10.0, k as u32 + 9); }
}

// ---------------- los mapas de los juegos (cada uno su mundo) ----------------
/// una pared invisible en círculo (radio `r`, alto `alto`) para no caerse
fn limite_circulo(o: &mut Obra, r: f32, alto: f32) {
    let n = 28; let medio = r * (PI / n as f32).tan() + 0.7;
    for k in 0..n { let a = k as f32 / n as f32 * TAU; o.choque_caja([a.sin() * (r + 0.5), -1.0, a.cos() * (r + 0.5)], medio, alto + 1.0, 0.5, a); }
}
/// una pared invisible rectangular (medio ancho y medio largo)
fn limite_caja(o: &mut Obra, hx: f32, hz: f32, alto: f32) {
    o.choque_caja([-hx - 0.5, -1.0, 0.0], 0.5, alto + 1.0, hz + 1.0, 0.0); o.choque_caja([hx + 0.5, -1.0, 0.0], 0.5, alto + 1.0, hz + 1.0, 0.0);
    o.choque_caja([0.0, -1.0, -hz - 0.5], hx + 1.0, alto + 1.0, 0.5, 0.0); o.choque_caja([0.0, -1.0, hz + 0.5], hx + 1.0, alto + 1.0, 0.5, 0.0);
}
/// los lugares donde aparecer, alrededor del medio
fn spawns_ronda(o: &mut Obra, r: f32) { for k in 0..8 { let a = k as f32 / 8.0 * TAU; o.spawns.push(([a.sin() * r, 1.1, a.cos() * r], Some(a + PI))); } }
/// una estrella de cinco puntas con volumen, parada (de radio `r`, girada `giro`)
fn estrella3d(o: &mut Obra, mat: &str, c: [f32; 3], r: f32, giro: f32) {
    let t = r * 0.18; let pt = |k: usize, z: f32| { let a = k as f32 / 10.0 * TAU; let rr = if k % 2 == 0 { r } else { r * 0.45 }; mas(c, gy([a.sin() * rr, a.cos() * rr, z], giro)) };
    let (fr, at) = (gy([0.0, 0.0, 1.0], giro), gy([0.0, 0.0, -1.0], giro)); let (cf, cb) = (mas(c, gy([0.0, 0.0, t], giro)), mas(c, gy([0.0, 0.0, -t], giro)));
    for k in 0..10 { let k1 = (k + 1) % 10;
        o.tri_hacia(mat, [cf, pt(k, t * 0.3), pt(k1, t * 0.3)], fr); o.tri_hacia(mat, [cb, pt(k, -t * 0.3), pt(k1, -t * 0.3)], at);
        let (a, b) = (pt(k, 0.0), pt(k1, 0.0)); let afuera = sub(mas(a, b), [c[0] * 2.0, c[1] * 2.0, c[2] * 2.0]);
        o.quad_hacia(mat, [pt(k, -t * 0.3), pt(k, t * 0.3), pt(k1, t * 0.3), pt(k1, -t * 0.3)], afuera, false); }
}
/// 0 · Lluvia de estrellas: una isla de nubes flotando de noche, con la luna, planetas de juguete, estrellas grandes que
/// giran alrededor, faroles de luna y el cielo lleno de estrellitas
fn mapa_estrellas() -> Obra {
    let mut o = Obra::default(); let r = 23.0;
    elipse(&mut o, "nube_piso", [0.0, 0.0, 0.0], r, r, 64); o.choque_caja([0.0, -1.0, 0.0], r + 2.0, 1.0, r + 2.0, 0.0);
    o.cono("nube", [0.0, -9.0, 0.0], 5.0, r, 9.0, 32, false, false);
    for k in 0..30 { let j = k as i32; let a = k as f32 / 30.0 * TAU + hash(j, 1, 5) * 0.2; let rr = 2.0 + hash(j, 2, 5) * 1.4;
        o.esfera("nube", [a.sin() * (r + 0.4), 0.1 - hash(j, 3, 5) * 0.8, a.cos() * (r + 0.4)], rr, 0.62, 12, false); }
    for k in 0..14 { let j = k as i32; let a = hash(j, 4, 5) * TAU; let d = 6.0 + hash(j, 5, 5) * 12.0; o.esfera("nube", [a.sin() * d, -4.0 - hash(j, 6, 5) * 4.0, a.cos() * d], 3.0 + hash(j, 7, 5) * 2.0, 0.6, 12, false); }
    limite_circulo(&mut o, r - 0.8, 6.0);
    o.detalle = true;
    // (el campo marcado con estrellitas que brillan, cada 2 m)
    let mut x = -10.0f32; while x <= 10.01 { for z in [-14.4f32, 14.4] { o.esfera("estrella_em", [x, 0.12, z], 0.13, 1.0, 6, false); } x += 2.0; }
    let mut z = -14.0f32; while z <= 14.01 { for x in [-10.4f32, 10.4] { o.esfera("estrella_em", [x, 0.12, z], 0.13, 1.0, 6, false); } z += 2.0; }
    // (faroles de luna)
    for k in 0..6 { let a = (k as f32 + 0.5) / 6.0 * TAU; let p = [a.sin() * 19.0, 0.0, a.cos() * 19.0];
        o.viga("blanco", p, [p[0], 3.4, p[2]], 0.14, false); o.esfera("luna", [p[0], 3.75, p[2]], 0.42, 1.0, 10, false); o.luz([p[0], 3.6, p[2]], 16.0, [1.2, 1.1, 0.8]); }
    o.luz([0.0, 9.0, 0.0], 30.0, [0.7, 0.75, 1.2]);
    o.detalle = false;
    // (estrellas grandes que flotan alrededor)
    for k in 0..9 { let j = k as i32; let a = k as f32 / 9.0 * TAU; let d = 30.0 + hash(j, 1, 6) * 12.0;
        estrella3d(&mut o, "estrella_em", [a.sin() * d, 5.0 + hash(j, 2, 6) * 12.0, a.cos() * d], 1.6 + hash(j, 3, 6) * 1.6, a + hash(j, 4, 6)); }
    // (la luna, planetas de juguete y el cielo de estrellitas)
    o.esfera("luna", [140.0, 170.0, -280.0], 42.0, 1.0, 24, false);
    o.esfera("pl_naranja", [-190.0, 80.0, -210.0], 20.0, 1.0, 20, false);
    let (pc, n) = ([-190.0f32, 80.0f32, -210.0f32], 40); for k in 0..n { let (a0, a1) = (k as f32 / n as f32 * TAU, (k + 1) as f32 / n as f32 * TAU);
        let q = |a: f32, rr: f32| mas(pc, [a.sin() * rr, a.cos() * rr * 0.35, a.cos() * rr * 0.9]);
        for h in [[0.0, 1.0, 0.0], [0.0, -1.0, 0.0]] { o.quad_hacia("pl_amarillo", [q(a0, 27.0), q(a0, 36.0), q(a1, 36.0), q(a1, 27.0)], h, false); } }
    o.esfera("pl_azul", [210.0, 55.0, 130.0], 10.0, 1.0, 16, false); o.esfera("pl_rosa", [-130.0, 38.0, 220.0], 7.0, 1.0, 16, false);
    for k in 0..240 { let j = k as i32; let a = hash(j, 1, 7) * TAU; let el = 0.08 + hash(j, 2, 7) * 1.35; let d = 380.0;
        o.esfera("estrella_em", [a.sin() * el.cos() * d, el.sin() * d - 20.0, a.cos() * el.cos() * d], 0.7 + hash(j, 3, 7) * 1.6, 1.0, 4, false); }
    spawns_ronda(&mut o, 8.0); o
}
/// un globo aerostático de juguete (de tamaño `s`)
fn globo_aire(o: &mut Obra, c: [f32; 3], s: f32, m: &str) {
    o.esfera(m, [c[0], c[1] + 2.6 * s, c[2]], 2.0 * s, 1.15, 16, false); o.cono(m, [c[0], c[1] + 0.9 * s, c[2]], 0.5 * s, 1.5 * s, 1.2 * s, 12, false, false);
    o.caja("madera", "madera", [c[0], c[1] - 0.2 * s, c[2]], 0.45 * s, 0.6 * s, 0.45 * s, 0.0, false);
    for (dx, dz) in [(-1.0f32, -1.0f32), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)] { o.viga("blanco", [c[0] + dx * 0.4 * s, c[1] + 0.4 * s, c[2] + dz * 0.4 * s], [c[0] + dx * 0.5 * s, c[1] + 0.95 * s, c[2] + dz * 0.5 * s], 0.04 * s, false); }
}
/// 1 · Carrera arcoíris: una pista de arcoíris sobre las nubes que pasa por los ocho aros, con arcos en la largada y en
/// la mitad, nubes en los bordes y globos aerostáticos alrededor, al atardecer
fn mapa_carrera() -> Obra {
    let mut o = Obra::default(); let l = 52.0;
    o.quad_hacia("nube_piso", [[-l, 0.0, -l], [-l, 0.0, l], [l, 0.0, l], [l, 0.0, -l]], [0.0, 1.0, 0.0], false); o.choque_caja([0.0, -1.0, 0.0], l, 1.0, l, 0.0);
    let m = 600.0; o.quad_hacia("nube_piso", [[-m, -7.0, -m], [-m, -7.0, m], [m, -7.0, m], [m, -7.0, -m]], [0.0, 1.0, 0.0], false);
    for k in 0..48 { let j = k as i32; let a = k as f32 / 48.0 * TAU; let d = l * 1.05 + hash(j, 1, 8) * 6.0;
        o.esfera("nube", [a.sin() * d, -1.5 - hash(j, 2, 8) * 3.0, a.cos() * d], 6.0 + hash(j, 3, 8) * 5.0, 0.55, 12, false); }
    limite_caja(&mut o, 44.0, 44.0, 6.0);
    // (la pista: una curva cerrada que pasa por los aros, de 8 m de ancho, con las franjas del arcoíris a lo largo)
    let ar = AROS_PISTA; let n = ar.len(); let cr = |i: usize, t: f32| { let (p0, p1, p2, p3) = (ar[(i + n - 1) % n], ar[i], ar[(i + 1) % n], ar[(i + 2) % n]);
        let f = |a: f32, b: f32, c: f32, d: f32| 0.5 * (2.0 * b + (-a + c) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t + (-a + 3.0 * b - 3.0 * c + d) * t * t * t);
        [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])] };
    let pasos = 12; let mut camino = vec![]; for i in 0..n { for k in 0..pasos { camino.push(cr(i, k as f32 / pasos as f32)); } }
    let total = camino.len(); let w = 4.0; let mut vs = vec![]; let mut ix = vec![]; let mut largo = 0.0f32;
    for i in 0..=total { let p = camino[i % total]; let q = camino[(i + 1) % total]; let pr = camino[(i + total - 1) % total];
        let d = [q[0] - pr[0], q[1] - pr[1]]; let dl = (d[0] * d[0] + d[1] * d[1]).sqrt().max(1e-3); let lado = [-d[1] / dl, d[0] / dl];
        if i > 0 { let a = camino[(i - 1) % total]; largo += ((p[0] - a[0]).powi(2) + (p[1] - a[1]).powi(2)).sqrt(); }
        vs.push(([p[0] - lado[0] * w, 0.04, p[1] - lado[1] * w], [0.0, 1.0, 0.0], [0.0, largo / 10.0])); vs.push(([p[0] + lado[0] * w, 0.04, p[1] + lado[1] * w], [0.0, 1.0, 0.0], [1.0, largo / 10.0]));
        if i % 3 == 0 && i < total { o.detalle = true; for sx in [-1.0f32, 1.0] { o.esfera("nube", [p[0] + lado[0] * sx * (w + 0.9), 0.2, p[1] + lado[1] * sx * (w + 0.9)], 0.9, 0.7, 10, false); } o.detalle = false; } }
    for i in 0..total as u32 { let (a, b) = (i * 2, i * 2 + 2); ix.extend_from_slice(&[a, a + 1, b + 1, a, b + 1, b, a, b + 1, a + 1, a, b, b + 1]); }
    o.tris(mi("pista_arcoiris"), [0.0, 0.0, 0.0], &vs, &ix, false);
    // (la largada: cuadros blancos y negros cruzando la pista, y un arcoíris encima; otro en la mitad)
    for (k, z) in [(0usize, ar[0][1]), (4, ar[4][1])] { let x = ar[k][0];
        arcoiris(&mut o, [x, 0.0, z], 6.8, 0.42, PI / 2.0);
        if k == 0 { for i in 0..8 { for f in 0..2 { let m = if (i + f) % 2 == 0 { "blanco" } else { "pizarron" }; let (zz, xx) = (z - 4.0 + i as f32, x - 0.5 + f as f32 * 0.5);
            placa(&mut o, m, xx, zz, xx + 0.5, zz + 1.0, 0.06); } } } }
    // (en el medio: un montón de nubes y una estrella grande arriba; globos aerostáticos alrededor)
    for k in 0..7 { let j = k as i32; let a = hash(j, 1, 9) * TAU; let d = hash(j, 2, 9) * 6.0; o.esfera("nube", [a.sin() * d, 0.5, a.cos() * d * 1.4], 2.5 + hash(j, 3, 9) * 1.5, 0.6, 12, false); }
    o.choque_caja([0.0, 0.0, 0.0], 6.0, 2.0, 8.5, 0.0);
    estrella3d(&mut o, "estrella_em", [0.0, 6.5, 0.0], 2.4, 0.3);
    for k in 0..8 { let j = k as i32; let a = (k as f32 + 0.3) / 8.0 * TAU; let d = 60.0 + hash(j, 1, 10) * 40.0;
        globo_aire(&mut o, [a.sin() * d, 14.0 + hash(j, 2, 10) * 20.0, a.cos() * d], 2.0 + hash(j, 3, 10) * 1.5, PL[k % 7]); }
    o.spawns.push(([ar[0][0] - 3.0, 1.1, ar[0][1] - 4.0], Some(0.0))); spawns_ronda(&mut o, 30.0); o
}
/// los aros de la carrera (los mismos que dibuja jbs_juego.rs)
const AROS_PISTA: [[f32; 2]; 8] = [[0.0, -30.0], [19.0, -17.0], [21.0, 0.0], [19.0, 17.0], [0.0, 30.0], [-19.0, 17.0], [-21.0, 0.0], [-19.0, -17.0]];
/// 2 · Rey de la isla: una islita redonda en el mar, el flotador gigante a rayas que marca el círculo, palmeras, un muelle,
/// sombrillas y patitos; otras islitas a lo lejos
fn mapa_rey() -> Obra {
    let mut o = Obra::default();
    isla_suelo(&mut o, 17.0, 17.0, 12.0, 2.6, [18.0, 18.0]);
    elipse(&mut o, "cesped", [0.0, 0.02, 0.0], 12.0, 12.0, 48);
    limite_circulo(&mut o, 15.5, 6.0);
    // (el flotador: un anillo a rayas rojas y blancas en el piso, en el borde del círculo del rey)
    let n = 32; for k in 0..n { let (a0, a1) = (k as f32 / n as f32 * TAU, (k + 1) as f32 / n as f32 * TAU); let m = if k % 2 == 0 { "pl_rojo" } else { "blanco" };
        let q = |a: f32, r: f32| [a.sin() * r, 0.06, a.cos() * r]; o.quad_hacia(m, [q(a0, 4.5), q(a0, 5.4), q(a1, 5.4), q(a1, 4.5)], [0.0, 1.0, 0.0], false); }
    elipse(&mut o, "goma_eva", [0.0, 0.05, 0.0], 4.5, 4.5, 32);
    o.detalle = true;
    for k in 0..8 { let a = (k as f32 + 0.5) / 8.0 * TAU; palmera(&mut o, [a.sin() * 14.0, 0.0, a.cos() * 14.0], 6.5 + (k % 3) as f32, a + PI * 0.9, 40 + k); }
    for (i, a) in [0.9f32, 2.6, 4.2].iter().enumerate() { sombrilla(&mut o, [a.sin() * 10.0, 0.0, a.cos() * 10.0], PL[(i * 2) % 7], "blanco", *a + PI); }
    castillo(&mut o, [-8.5, 0.0, -6.0], 0.9); castillo(&mut o, [7.5, 0.0, 8.0], 0.7);
    for (x, z) in [(6.0f32, -9.0f32), (-9.0, 6.5), (2.0, 11.0)] { o.esfera("pelota", [x, 0.5, z], 0.5, 1.0, 12, false); }
    o.detalle = false;
    // (el muelle de madera hacia el sur, con postes)
    placa(&mut o, "madera", -1.4, 15.0, 1.4, 34.0, 0.25); o.quad_hacia("madera", [[-1.4, 0.25, 15.0], [1.4, 0.25, 15.0], [1.4, 0.0, 13.5], [-1.4, 0.0, 13.5]], [0.0, 1.0, 0.0], false);
    let mut z = 17.0f32; while z < 34.5 { for x in [-1.5f32, 1.5] { o.cono("madera", [x, -2.5, z], 0.18, 0.18, 3.0, 8, true, false); } z += 3.4; }
    cielo_y_mar(&mut o);
    // (islitas a lo lejos)
    for (k, (x, z)) in [(-150.0f32, -120.0f32), (170.0, -60.0), (-60.0, 190.0), (120.0, 150.0)].iter().enumerate() {
        o.cono("arena", [*x, -3.0, *z], 22.0, 12.0, 3.4, 24, true, false); o.cono("cesped", [*x, 0.35, *z], 11.0, 2.0, 5.0, 16, false, false);
        for q in 0..3 { let a = q as f32 * 2.1 + k as f32; palmera(&mut o, [x + a.sin() * 7.0, 0.3, z + a.cos() * 7.0], 9.0, a, 70 + q + k as u32 * 3); } }
    spawns_ronda(&mut o, 7.0); o
}
/// un crayón gigante acostado (de `largo`), de `m` con la punta
fn crayon(o: &mut Obra, a: [f32; 3], b: [f32; 3], r: f32, m: &str) {
    let d = sub(b, a); let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt(); let f = [d[0] / l, d[1] / l, d[2] / l];
    let p = |t: f32| [a[0] + f[0] * t, a[1] + f[1] * t, a[2] + f[2] * t];
    tubo(o, m, p(0.0), p(l * 0.12), r, r, 12); tubo(o, "papel", p(l * 0.12), p(l * 0.72), r * 1.03, r * 1.03, 12); tubo(o, m, p(l * 0.72), p(l * 0.86), r, r, 12);
    tubo(o, m, p(l * 0.86), p(l), r, r * 0.25, 12); o.esfera(m, p(0.0), r, 0.25, 12, false);
}
/// un lápiz gigante parado (de `alto`)
fn lapiz(o: &mut Obra, c: [f32; 3], alto: f32, m: &str) {
    o.cono("pl_rosa", c, 0.8, 0.8, 1.0, 6, false, false); o.cono("cromo", [c[0], c[1] + 1.0, c[2]], 0.84, 0.84, 0.7, 6, false, false);
    o.cono(m, [c[0], c[1] + 1.7, c[2]], 0.8, 0.8, alto - 4.0, 6, false, false); o.cono("madera", [c[0], c[1] + alto - 2.3, c[2]], 0.8, 0.22, 1.9, 6, false, false);
    o.cono("pizarron", [c[0], c[1] + alto - 0.4, c[2]], 0.22, 0.0, 0.4, 6, false, false); o.choque_caja(c, 0.8, alto, 0.8, 0.0);
}
/// un frasco de pintura gigante, con la pintura chorreando
fn frasco(o: &mut Obra, c: [f32; 3], m: &str) {
    o.cono("vidrio_aero", c, 1.3, 1.3, 2.0, 16, false, false); o.cono(m, c, 1.2, 1.2, 1.7, 16, true, false);
    o.cono("blanco", [c[0], c[1] + 2.0, c[2]], 1.35, 1.35, 0.35, 16, true, false);
    elipse(o, m, [c[0] + 1.9, 0.03, c[2] + 0.4], 1.6, 1.1, 16); o.choque_caja(c, 1.3, 2.4, 1.3, 0.0);
}
/// 3 · Pintá la isla: chiquitos arriba de una mesa de dibujo gigante: la hoja de papel es el campo, crayones acostados
/// hacen de cerco, lápices parados, frascos de pintura, manchas, una goma, una regla, un atril con su cuadro y una lámpara
fn mapa_pintura() -> Obra {
    let mut o = Obra::default(); let (mx, mz) = (70.0, 80.0);
    o.quad_hacia("madera", [[-mx, 0.0, -mz], [-mx, 0.0, mz], [mx, 0.0, mz], [mx, 0.0, -mz]], [0.0, 1.0, 0.0], false); o.choque_caja([0.0, -1.0, 0.0], mx, 1.0, mz, 0.0);
    o.caja("madera", "madera", [0.0, -30.0, 0.0], mx, 30.0, mz, 0.0, false);
    placa(&mut o, "papel", -12.0, -16.0, 12.0, 16.0, 0.03);
    limite_caja(&mut o, 21.0, 29.0, 5.0);
    // (el cerco de crayones acostados, de colores)
    let mut k = 0; let mut z = -28.0f32; while z < 28.0 { for x in [-22.3f32, 22.3] { crayon(&mut o, [x, 0.6, z], [x, 0.6, z + 7.6], 0.6, PL[k % 7]); k += 1; } z += 8.0; }
    let mut x = -20.0f32; while x < 20.0 { for z in [-30.3f32, 30.3] { crayon(&mut o, [x, 0.6, z], [x + 7.6, 0.6, z], 0.6, PL[k % 7]); k += 1; } x += 8.0; }
    for (i, (x, z)) in [(-26.0f32, -34.0f32), (26.0, -34.0), (-26.0, 34.0), (26.0, 34.0)].iter().enumerate() { lapiz(&mut o, [*x, 0.0, *z], 16.0 + i as f32 * 2.0, PL[(i * 2 + 1) % 7]); }
    o.detalle = true;
    for (i, (x, z)) in [(-17.0f32, -22.0f32), (17.0, -21.0), (-17.5, 21.0), (17.0, 22.5)].iter().enumerate() { frasco(&mut o, [*x, 0.0, *z], PL[(i * 2) % 7]); }
    // (manchas de pintura en la mesa, fuera de la hoja)
    for i in 0..14 { let j = i as i32; let (x, z) = ((hash(j, 1, 11) - 0.5) * 40.0, (hash(j, 2, 11) - 0.5) * 56.0); if x.abs() < 13.0 && z.abs() < 17.0 { continue; }
        let m = PL[(hash(j, 3, 11) * 7.0) as usize % 7]; let r = 0.8 + hash(j, 4, 11) * 1.6; elipse(&mut o, m, [x, 0.02, z], r, r * 0.8, 14);
        for q in 0..3 { let a = hash(j, 5 + q, 11) * TAU; elipse(&mut o, m, [x + a.sin() * r * 1.4, 0.02, z + a.cos() * r * 1.4], r * 0.22, r * 0.22, 8); } }
    o.detalle = false;
    // (la goma, la regla, el atril con su cuadro y la lámpara de escritorio, afuera del cerco)
    o.caja("pl_rosa", "pl_rosa", [-34.0, 0.0, 8.0], 3.0, 2.4, 6.0, 0.3, false); o.caja("pl_azul", "pl_azul", [-34.0, 0.0, 8.0], 3.05, 2.45, 2.0, 0.3, false);
    o.caja("madera_blanca", "madera_blanca", [34.0, 0.0, -6.0], 1.6, 0.35, 22.0, -0.15, false);
    let ea = [0.0f32, 0.0, -48.0]; for dx in [-5.0f32, 5.0] { o.viga("madera", [ea[0] + dx, 0.0, ea[2] + 1.5], [ea[0] + dx * 0.6, 16.0, ea[2]], 0.5, false); }
    o.viga("madera", [ea[0], 0.0, ea[2] - 4.0], [ea[0], 15.0, ea[2] - 0.3], 0.5, false);
    o.caja("papel", "madera", [ea[0], 5.0, ea[2] + 0.6], 7.0, 10.0, 0.25, 0.0, false);
    // (el cuadro: un sol, cerros y el cielo, pintados con plástico)
    let cz = ea[2] + 0.9; let pin = |o: &mut Obra, m: &str, x0: f32, y0: f32, x1: f32, y1: f32| o.quad_hacia(m, [[x0, y0, cz], [x1, y0, cz], [x1, y1, cz], [x0, y1, cz]], [0.0, 0.0, 1.0], false);
    pin(&mut o, "pl_azul", -6.5, 9.5, 6.5, 14.5); pin(&mut o, "pl_verde", -6.5, 5.5, 6.5, 9.5);
    for k in 0..12 { let (a0, a1) = (k as f32 / 12.0 * TAU, (k + 1) as f32 / 12.0 * TAU); o.tri_hacia("pl_amarillo", [[3.5, 12.4, cz + 0.02], [3.5 + a0.sin() * 1.3, 12.4 + a0.cos() * 1.3, cz + 0.02], [3.5 + a1.sin() * 1.3, 12.4 + a1.cos() * 1.3, cz + 0.02]], [0.0, 0.0, 1.0]); }
    o.tri_hacia("pl_rojo", [[-4.0, 9.5, cz + 0.02], [-1.0, 9.5, cz + 0.02], [-2.5, 11.5, cz + 0.02]], [0.0, 0.0, 1.0]);
    let lp = [38.0f32, 0.0, 40.0]; o.cono("pizarron", lp, 3.0, 2.6, 0.8, 16, true, false); o.viga("cromo", [lp[0], 0.8, lp[2]], [lp[0] - 6.0, 16.0, lp[2] - 4.0], 0.6, false);
    o.viga("cromo", [lp[0] - 6.0, 16.0, lp[2] - 4.0], [lp[0] - 14.0, 19.0, lp[2] - 10.0], 0.6, false);
    o.cono("pl_verde", [lp[0] - 15.0, 15.5, lp[2] - 11.0], 4.0, 1.2, 3.5, 16, true, false); o.luz([lp[0] - 15.0, 14.0, lp[2] - 11.0], 40.0, [1.6, 1.4, 1.0]);
    spawns_ronda(&mut o, 7.0); o
}
