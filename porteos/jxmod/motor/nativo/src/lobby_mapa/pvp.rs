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

// ---------------- Server 3: la sala de los JBuddys ----------------
/// el nombre interno de la sala de los JBuddys (también el de su sala de red)
pub const JBS: &str = "LB_JBuddys";
/// las cuatro cajas gigantes de los minijuegos: dónde está el centro de cada una (en el piso)
pub fn cajas() -> [[f32; 3]; 4] { [[-15.0, 0.0, -27.0], [15.0, 0.0, -27.0], [-15.0, 0.0, 27.0], [15.0, 0.0, 27.0]] }
/// medio lado y alto de las cajas
pub const CAJA_MEDIA: f32 = 4.2; pub const CAJA_ALTO: f32 = 5.6;
/// la sala: el recinto nevado, el campo de juego despejado en el medio (20 × 28 m, con su borde) y las cuatro cajas de
/// regalo gigantes sin tapa (la tapa se dibuja aparte y se abre cuando uno se acerca) con el nombre de su juego
pub(crate) fn armar_jbs() -> Obra {
    let mut o = Obra::default();
    terreno(&mut o);
    recinto(&mut o, "hielo_bloque", "nieve", 5.0);
    placa(&mut o, "suelo_hielo", -10.0, -14.0, 10.0, 14.0, 0.05);
    for (a, b) in [([-10.2f32, -14.2f32], [10.2f32, -14.2f32]), ([-10.2, 14.2], [10.2, 14.2]), ([-10.2, -14.2], [-10.2, 14.2]), ([10.2, -14.2], [10.2, 14.2])] { placa(&mut o, "oro", a[0].min(b[0]) - 0.1, a[1].min(b[1]) - 0.1, a[0].max(b[0]) + 0.1, a[1].max(b[1]) + 0.1, 0.06); }
    let nombres = ["REGALOS", "TRINEOS", "IGLU", "PINTURA"];
    let colores = [("caramelo", "luz_roja"), ("cesped", "luz_verde"), ("techo_azul", "luz_azul"), ("madera_roja", "luz_calida")];
    for (k, c) in cajas().iter().enumerate() {
        let (h, a) = (CAJA_MEDIA, CAJA_ALTO); let t = 0.35; let (lado, luz) = colores[k];
        // (las cuatro paredes de la caja, huecas; la del frente —hacia el medio— más baja: se ve adentro)
        let frente = if c[2] < 0.0 { 1.0 } else { -1.0 };
        pared(&mut o, lado, "oro", [c[0] - h, c[2] - h], [c[0] - h, c[2] + h], 0.0, a, t);
        pared(&mut o, lado, "oro", [c[0] + h, c[2] - h], [c[0] + h, c[2] + h], 0.0, a, t);
        pared(&mut o, lado, "oro", [c[0] - h, c[2] - frente * h], [c[0] + h, c[2] - frente * h], 0.0, a, t);
        pared(&mut o, lado, "oro", [c[0] - h, c[2] + frente * h], [c[0] + h, c[2] + frente * h], 0.0, 1.2, t);
        // (la cinta dorada que cruza las paredes y el nombre del juego en el frente)
        o.detalle = true;
        pared(&mut o, "oro", "oro", [c[0] - 0.4, c[2] - frente * (h + 0.2)], [c[0] + 0.4, c[2] - frente * (h + 0.2)], 0.0, a + 0.05, 0.1);
        o.letrero(nombres[k], [c[0], 1.6, c[2] + frente * (h + 0.6)], if frente > 0.0 { 0.0 } else { PI }, 0.22, luz);
        o.luz([c[0], 3.0, c[2]], 14.0, [1.5, 1.2, 0.8]); o.regalos([c[0] + if c[0] < 0.0 { 6.2 } else { -6.2 }, 0.0, c[2]], 4, 70 + k as u32);
        o.detalle = false;
    }
    o.detalle = true;
    for z in [-20.0f32, 20.0] { for x in [-20.0f32, 20.0] { o.farol([x, 0.0, z], true); } }
    o.luz([0.0, 7.0, 0.0], 26.0, [1.5, 1.3, 1.0]);
    o.detalle = false;
    bosque(&mut o, 95);
    for k in 0..8 { let a = k as f32 / 8.0 * TAU; o.spawns.push(([a.sin() * 12.0, 1.1, a.cos() * 18.0], Some(a + PI))); }
    o
}
