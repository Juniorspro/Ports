//! El lobby navideño (Frutiger Aero): un mapa armado acá, en código y con texturas propias generadas al cargarlo (nieve,
//! baldosas de hielo, el vidrio aero de los portales, caramelo, regalos, el pad azul con la S, las canchas…). En el medio,
//! la plaza con el árbol gigante (luces, adornos, la estrella y los regalos abajo) y los 8 S donde aparecen los jugadores;
//! alrededor, el bosque nevado cerrado por un muro con 5 portales, cada uno con su pasillo a una zona: 1 la colina de los
//! servers, 2 las canchas, 3 la zona social (cine, casa de arte, juegos, escuela y música), 4 el PvP y 5 los trofeos.
//! Las cosas que hacen algo (los personajes que flotan, las charlas, el PvP, la nieve que cae) están en lobby_juego.rs.
use super::mapas_juego::malla_de;
use super::*;
use jxjuego::bsp::{MatRef, Pieza};
use jxjuego::mapa::LuzBase;
use jxmotor::escena::{Caras, Cielo, ItemDin, Mat, Niebla, Tex};
use std::collections::HashMap;
use std::f32::consts::{PI, TAU};

/// el nombre interno del mapa del lobby (no está en la lista de mapas: se entra con «Jugar»)
pub const LOBBY: &str = "LB_Navidad";
const ID_LB: i64 = -8_600_000;
/// el radio del círculo central (el muro con los portales)
pub const R_HUB: f32 = 110.0;
/// las zonas: su nombre, su ángulo (grados, desde +z hacia +x), dónde arranca y termina (metros desde el centro) y su
/// medio ancho
pub const ZONAS: [(&str, f32, f32, f32, f32); 5] = [("Servers", 0.0, 140.0, 255.0, 22.0), ("Deportes", 72.0, 130.0, 280.0, 80.0),
    ("Social", 144.0, 175.0, 415.0, 120.0), ("PvP", 216.0, 125.0, 275.0, 75.0), ("Trofeos", 288.0, 125.0, 185.0, 30.0)];
/// el radio al que están los 8 S alrededor del árbol
pub const R_PADS: f32 = 25.0;

/// de las coordenadas de una zona (u: de costado, v: hacia afuera desde el centro) al mundo
pub fn zona_a_mundo(z: usize, u: f32, v: f32, y: f32) -> [f32; 3] {
    let a = ZONAS[z].1.to_radians(); let (s, c) = (a.sin(), a.cos());
    [s * v + c * u, y, c * v - s * u]
}
/// del mundo a las coordenadas de una zona (u, v)
pub fn mundo_a_zona(z: usize, p: [f32; 3]) -> (f32, f32) {
    let a = ZONAS[z].1.to_radians(); let (s, c) = (a.sin(), a.cos());
    (c * p[0] - s * p[2], s * p[0] + c * p[2])
}
/// dónde están los 8 S (centro, hacia dónde mira el que aparece: al árbol)
pub fn pads() -> Vec<([f32; 3], f32)> {
    (0..8).map(|k| { let a = (k as f32 + 0.5) * TAU / 8.0; let (x, z) = (a.sin() * R_PADS, a.cos() * R_PADS); ([x, 0.15, z], (-x).atan2(-z)) }).collect()
}
/// los atriles de la colina de los servers (dónde flota cada personaje)
pub fn atriles() -> Vec<[f32; 3]> { [-11.0f32, 0.0, 11.0].iter().map(|&u| zona_a_mundo(0, u, 240.0, 20.0)).collect() }

// ---------------- las texturas (generadas: sin archivos) ----------------
fn hash(x: i32, y: i32, s: u32) -> f32 {
    let mut h = (x as u32).wrapping_mul(374761393) ^ (y as u32).wrapping_mul(668265263) ^ s.wrapping_mul(2246822519);
    h = (h ^ (h >> 13)).wrapping_mul(1274126177); h ^= h >> 16; (h & 0xffffff) as f32 / 16777216.0
}
/// ruido de valor que se repite cada `p` celdas (así la textura empalma)
fn ruido(x: f32, y: f32, p: i32, s: u32) -> f32 {
    let (xi, yi) = (x.floor() as i32, y.floor() as i32); let (fx, fy) = (x - xi as f32, y - yi as f32);
    let (sx, sy) = (fx * fx * (3.0 - 2.0 * fx), fy * fy * (3.0 - 2.0 * fy)); let w = |a: i32| a.rem_euclid(p);
    let (a, b, c, d) = (hash(w(xi), w(yi), s), hash(w(xi + 1), w(yi), s), hash(w(xi), w(yi + 1), s), hash(w(xi + 1), w(yi + 1), s));
    (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy
}
fn fbm(u: f32, v: f32, p: i32, s: u32) -> f32 { let mut t = 0.0; let mut a = 0.5; let mut f = 1; for o in 0..4 { t += a * ruido(u * (p * f) as f32, v * (p * f) as f32, p * f, s + o); a *= 0.5; f *= 2; } t }
fn mezcla(a: [f32; 3], b: [f32; 3], t: f32) -> [f32; 3] { [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }
fn col(h: u32) -> [f32; 3] { [((h >> 16) & 255) as f32 / 255.0, ((h >> 8) & 255) as f32 / 255.0, (h & 255) as f32 / 255.0] }
fn px(c: [f32; 3], a: f32) -> [u8; 4] { [(c[0].clamp(0.0, 1.0) * 255.0) as u8, (c[1].clamp(0.0, 1.0) * 255.0) as u8, (c[2].clamp(0.0, 1.0) * 255.0) as u8, (a.clamp(0.0, 1.0) * 255.0) as u8] }
fn suave(e0: f32, e1: f32, x: f32) -> f32 { let t = ((x - e0) / (e1 - e0)).clamp(0.0, 1.0); t * t * (3.0 - 2.0 * t) }

/// la distancia a la S (en un cuadrado de -0,5 a 0,5, y para arriba): dos medios anillos
fn dist_s(x: f32, y: f32) -> f32 {
    let r = 0.19; let mut d = f32::MAX;
    // (el de arriba: centro (0, 0,19), sin el cuarto de abajo a la derecha; el de abajo: centro (0, -0,19), sin el de arriba a la izquierda)
    for (cy, quita) in [(r, 0u8), (-r, 1u8)] {
        let (dx, dy) = (x, y - cy);
        let fuera = if quita == 0 { dx > 0.0 && dy < 0.0 } else { dx < 0.0 && dy > 0.0 };
        if !fuera { d = d.min(((dx * dx + dy * dy).sqrt() - r).abs()); }
    }
    // (las puntas: redondeadas)
    for (px_, py_) in [(r, r - 0.02), (-r, -r + 0.02)] { d = d.min(((x - px_).powi(2) + (y - py_).powi(2)).sqrt()); }
    d
}

/// un material del lobby: su textura (lado, función) y cómo brilla
struct MatDef { n: &'static str, lado: u32, tam: f32, rugoso: f32, metal: f32, em: [f32; 3], alfa: f32 }
const MATS: [MatDef; 36] = [
    MatDef { n: "nieve", lado: 256, tam: 6.0, rugoso: 0.9, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "hielo", lado: 256, tam: 4.0, rugoso: 0.12, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "aero", lado: 256, tam: 3.0, rugoso: 0.1, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "cromo", lado: 64, tam: 2.0, rugoso: 0.15, metal: 1.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pino", lado: 256, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "tronco", lado: 128, tam: 2.0, rugoso: 0.85, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "roca", lado: 128, tam: 4.0, rugoso: 0.9, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "regalo_r", lado: 128, tam: 0.0, rugoso: 0.4, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "regalo_a", lado: 128, tam: 0.0, rugoso: 0.4, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "regalo_v", lado: 128, tam: 0.0, rugoso: 0.4, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "regalo_d", lado: 128, tam: 0.0, rugoso: 0.3, metal: 0.3, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "luz_calida", lado: 16, tam: 1.0, rugoso: 0.3, metal: 0.0, em: [2.4, 1.7, 0.6], alfa: 1.0 },
    MatDef { n: "luz_roja", lado: 16, tam: 1.0, rugoso: 0.3, metal: 0.0, em: [2.2, 0.25, 0.2], alfa: 1.0 },
    MatDef { n: "luz_verde", lado: 16, tam: 1.0, rugoso: 0.3, metal: 0.0, em: [0.3, 2.0, 0.45], alfa: 1.0 },
    MatDef { n: "luz_azul", lado: 16, tam: 1.0, rugoso: 0.3, metal: 0.0, em: [0.35, 0.9, 2.4], alfa: 1.0 },
    MatDef { n: "pad_s", lado: 256, tam: 0.0, rugoso: 0.15, metal: 0.0, em: [0.08, 0.2, 0.45], alfa: 1.0 },
    MatDef { n: "caramelo", lado: 128, tam: 1.2, rugoso: 0.2, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "madera", lado: 128, tam: 2.0, rugoso: 0.6, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "futbol", lado: 512, tam: 0.0, rugoso: 0.85, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "basquet", lado: 512, tam: 0.0, rugoso: 0.35, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "tenis", lado: 512, tam: 0.0, rugoso: 0.6, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "voley", lado: 512, tam: 0.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "ladrillo", lado: 256, tam: 4.0, rugoso: 0.15, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "blanco", lado: 64, tam: 3.0, rugoso: 0.7, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "ventana", lado: 128, tam: 3.0, rugoso: 0.05, metal: 0.3, em: [0.05, 0.12, 0.2], alfa: 1.0 },
    MatDef { n: "pantalla", lado: 256, tam: 0.0, rugoso: 0.5, metal: 0.0, em: [0.9, 1.0, 1.1], alfa: 1.0 },
    MatDef { n: "alfombra", lado: 64, tam: 2.0, rugoso: 0.95, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "oro", lado: 64, tam: 2.0, rugoso: 0.2, metal: 1.0, em: [0.12, 0.08, 0.0], alfa: 1.0 },
    MatDef { n: "pvp", lado: 256, tam: 6.0, rugoso: 0.35, metal: 0.2, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "cesped", lado: 256, tam: 5.0, rugoso: 0.9, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "jengibre", lado: 256, tam: 3.0, rugoso: 0.7, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "guirnalda", lado: 256, tam: 1.5, rugoso: 0.7, metal: 0.0, em: [0.06, 0.05, 0.0], alfa: 1.0 },
    MatDef { n: "techo", lado: 256, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "adoquin", lado: 256, tam: 3.0, rugoso: 0.4, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "perla", lado: 256, tam: 2.5, rugoso: 0.12, metal: 0.6, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "hielo_bloque", lado: 256, tam: 5.0, rugoso: 0.1, metal: 0.0, em: [0.02, 0.06, 0.1], alfa: 1.0 },
];
fn mi(n: &str) -> u32 { MATS.iter().position(|m| m.n == n).unwrap_or(0) as u32 }

// ---------------- los modelos 3D generados (Higgsfield/Tripo → herramientas/lobby_modelos.py) ----------------
const MODELOS: [(&str, &[u8]); 8] = [
    ("reno", include_bytes!("../activos/lobby/m_reno.bin")), ("trineo", include_bytes!("../activos/lobby/m_trineo.bin")),
    ("cascanueces", include_bytes!("../activos/lobby/m_cascanueces.bin")), ("galleta", include_bytes!("../activos/lobby/m_galleta.bin")),
    ("oso", include_bytes!("../activos/lobby/m_oso.bin")), ("pinguino", include_bytes!("../activos/lobby/m_pinguino.bin")),
    ("noel", include_bytes!("../activos/lobby/m_noel.bin")), ("farol_v", include_bytes!("../activos/lobby/m_farol_v.bin")),
];
/// el logo de JXM (el del menú) y su tamaño
const LOGO: &[u8] = include_bytes!("../activos/logo_jxm_nuevo.webp");
const LOGO_WH: (f32, f32) = (624.0, 247.0);
/// después de MATS van los materiales de los modelos (uno cada uno) y los dos del logo: el frente y el canto
const MAT_LOGO: usize = MATS.len() + MODELOS.len();
/// un modelo leído: vértices (posición en 1 m de alto, normal, UV) e índices; y su textura (WebP)
struct Mod3 { v: Vec<([f32; 3], [f32; 3], [f32; 2])>, ix: Vec<u32>, tex: &'static [u8], caja: [f32; 2] }
fn leer_mod(b: &'static [u8]) -> Option<Mod3> {
    if b.len() < 16 || &b[..4] != b"JXL1" { return None; }
    let u = |o: usize| u32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]) as usize; let f = |o: usize| f32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]);
    let (nv, ni, nt) = (u(4), u(8), u(12)); if b.len() < 16 + nv * 32 + ni * 4 + nt { return None; }
    let mut o = 16; let mut v = Vec::with_capacity(nv); let mut caja = [0.0f32; 2];
    for _ in 0..nv { let p = [f(o), f(o + 4), f(o + 8)]; caja[0] = caja[0].max(p[0].abs()); caja[1] = caja[1].max(p[2].abs());
        v.push((p, [f(o + 12), f(o + 16), f(o + 20)], [f(o + 24), f(o + 28)])); o += 32; }
    let ix: Vec<u32> = (0..ni).map(|k| u(o + k * 4) as u32).collect(); o += ni * 4;
    if ix.iter().any(|&i| i as usize >= nv) { return None; }
    Some(Mod3 { v, ix, tex: &b[o..o + nt], caja })
}
fn mods() -> &'static Vec<Option<Mod3>> { static M: std::sync::OnceLock<Vec<Option<Mod3>>> = std::sync::OnceLock::new(); M.get_or_init(|| MODELOS.iter().map(|m| leer_mod(m.1)).collect()) }

/// las texturas generadas con IA (Higgsfield, GPT Image), hechas repetibles y achicadas (herramientas/lobby_texturas.py)
const TEX_IA: [(&str, &[u8]); 24] = [
    ("nieve", include_bytes!("../activos/lobby/nieve.webp")), ("hielo", include_bytes!("../activos/lobby/hielo.webp")), ("aero", include_bytes!("../activos/lobby/aero.webp")),
    ("pino", include_bytes!("../activos/lobby/pino.webp")), ("tronco", include_bytes!("../activos/lobby/tronco.webp")), ("roca", include_bytes!("../activos/lobby/roca.webp")),
    ("regalo_r", include_bytes!("../activos/lobby/regalo_r.webp")), ("regalo_a", include_bytes!("../activos/lobby/regalo_a.webp")), ("regalo_v", include_bytes!("../activos/lobby/regalo_v.webp")),
    ("regalo_d", include_bytes!("../activos/lobby/regalo_d.webp")), ("caramelo", include_bytes!("../activos/lobby/caramelo.webp")), ("madera", include_bytes!("../activos/lobby/madera.webp")),
    ("ladrillo", include_bytes!("../activos/lobby/ladrillo.webp")), ("blanco", include_bytes!("../activos/lobby/blanco.webp")), ("ventana", include_bytes!("../activos/lobby/ventana.webp")),
    ("alfombra", include_bytes!("../activos/lobby/alfombra.webp")), ("pvp", include_bytes!("../activos/lobby/pvp.webp")), ("cesped", include_bytes!("../activos/lobby/cesped.webp")),
    ("jengibre", include_bytes!("../activos/lobby/jengibre.webp")), ("guirnalda", include_bytes!("../activos/lobby/guirnalda.webp")), ("techo", include_bytes!("../activos/lobby/techo.webp")),
    ("adoquin", include_bytes!("../activos/lobby/adoquin.webp")), ("perla", include_bytes!("../activos/lobby/perla.webp")), ("hielo_bloque", include_bytes!("../activos/lobby/hielo_bloque.webp")),
];
/// la textura de un material (RGBA, cuadrada): la de IA si está; si no, la procedural
fn textura(k: usize) -> (u32, Vec<u8>) {
    let d = &MATS[k];
    if let Some((_, b)) = TEX_IA.iter().find(|x| x.0 == d.n) { if let Some((w, h, px)) = crate::pincel::decodificar(b) { if w == h && px.len() == (w * h * 4) as usize { return (w, px); } } }
    let l = d.lado; let mut v = Vec::with_capacity((l * l * 4) as usize);
    for y in 0..l { for x in 0..l {
        let (u, w) = ((x as f32 + 0.5) / l as f32, (y as f32 + 0.5) / l as f32);
        v.extend_from_slice(&pixel(d.n, u, w));
    } }
    (l, v)
}
fn regalo(u: f32, v: f32, base: [f32; 3], cinta: [f32; 3]) -> [u8; 4] {
    let dot = { let (a, b) = ((u * 6.0).fract() - 0.5, (v * 6.0).fract() - 0.5); (a * a + b * b).sqrt() < 0.18 };
    let mut c = if dot { mezcla(base, [1.0; 3], 0.55) } else { base };
    let cin = (u - 0.5).abs() < 0.07 || (v - 0.5).abs() < 0.07;
    if cin { c = mezcla(cinta, [1.0; 3], 0.25 * (1.0 - ((u - 0.5).abs().min((v - 0.5).abs()) / 0.07))); }
    px(c, 1.0)
}
fn pixel(n: &str, u: f32, v: f32) -> [u8; 4] {
    match n {
        "nieve" => { let f = fbm(u, v, 4, 1); let g = hash((u * 256.0) as i32, (v * 256.0) as i32, 9); let brilla = if g > 0.985 { 0.25 } else { 0.0 };
            px(mezcla(col(0xdfeaf7), col(0xffffff), 0.55 + f * 0.45 + brilla), 1.0) }
        "hielo" => { let (a, b) = ((u * 2.0).fract(), (v * 2.0).fract()); let junta = a < 0.03 || b < 0.03 || a > 0.97 || b > 0.97;
            let f = fbm(u, v, 3, 2); let brillo = suave(0.6, 0.0, ((a - 0.3).powi(2) + (b - 0.25).powi(2)).sqrt());
            if junta { px(col(0xf4fbff), 1.0) } else { px(mezcla(mezcla(col(0x6fd3f5), col(0xbff0ff), f), [1.0; 3], brillo * 0.45), 1.0) } }
        "aero" => { // (vidrio aero: celeste a verde agua con burbujas y el brillo de arriba)
            let base = mezcla(col(0x2fb6e8), col(0x7ee8c8), v); let mut c = mezcla(base, [1.0; 3], suave(0.5, 0.0, v) * 0.45);
            for k in 0..9 { let (bx, by, br) = (hash(k, 1, 7), hash(k, 2, 7), 0.03 + hash(k, 3, 7) * 0.07); let d = ((u - bx).powi(2) + (v - by).powi(2)).sqrt();
                if d < br { c = mezcla(c, [1.0; 3], 0.25 + 0.5 * suave(br * 0.6, br, d)); } }
            px(c, 1.0) }
        "cromo" => px(mezcla(col(0xc9d6e3), col(0xffffff), 0.5 + 0.5 * (v * PI).sin()), 1.0),
        "pino" => { let f = fbm(u, v, 8, 3); let raya = ((u * 40.0 + f * 6.0).sin() * 0.5 + 0.5).powi(3);
            let nev = suave(0.72, 0.8, fbm(u, v, 3, 31)); px(mezcla(mezcla(col(0x0f5a2e), col(0x2f9a4a), raya * 0.7 + f * 0.3), col(0xf2f8ff), nev * 0.85), 1.0) }
        "tronco" => { let f = fbm(u * 0.5, v * 2.0, 6, 4); px(mezcla(col(0x4a2e1c), col(0x7a5136), f), 1.0) }
        "roca" => { let f = fbm(u, v, 5, 5); let nev = suave(0.55, 0.62, fbm(u, v, 2, 51) * 0.7 + (1.0 - v) * 0.5); px(mezcla(mezcla(col(0x5d6670), col(0x9aa3ad), f), col(0xf5f9ff), nev), 1.0) }
        "regalo_r" => regalo(u, v, col(0xd8263a), col(0xffd34a)),
        "regalo_a" => regalo(u, v, col(0x2f7fe0), col(0xffffff)),
        "regalo_v" => regalo(u, v, col(0x22a45a), col(0xff4458)),
        "regalo_d" => regalo(u, v, col(0xf2c13a), col(0xc9182b)),
        "luz_calida" => px(col(0xffd98a), 1.0), "luz_roja" => px(col(0xff5a50), 1.0), "luz_verde" => px(col(0x6dff8a), 1.0), "luz_azul" => px(col(0x7fc8ff), 1.0),
        "pad_s" => { let (x, y) = (u - 0.5, 0.5 - v); let r = (x * x + y * y).sqrt();
            let mut c = mezcla(col(0x45b8ff), col(0x0b4fb8), suave(0.0, 0.5, r));
            if r > 0.43 && r < 0.47 { c = [1.0; 3]; }
            let s = dist_s(x * 1.3, y * 1.3); if s < 0.055 { c = mezcla([1.0; 3], c, suave(0.04, 0.055, s)); }
            c = mezcla(c, [1.0; 3], suave(0.35, 0.0, ((x + 0.15).powi(2) + (y - 0.2).powi(2)).sqrt()) * 0.35);
            px(c, 1.0) }
        "caramelo" => { let t = ((u + v) * 4.0).fract(); px(if t < 0.5 { col(0xe8243c) } else { col(0xfafafa) }, 1.0) }
        "madera" => { let f = fbm(u * 0.3, v * 3.0, 8, 6); let tabla = (v * 4.0).fract() < 0.03; px(if tabla { col(0x5b3a22) } else { mezcla(col(0x9a6a3e), col(0xc28b55), f) }, 1.0) }
        "futbol" => { // (la cancha entera: 60 × 38 m, rayas y círculo)
            let (x, y) = (u * 60.0, v * 38.0); let franja = ((x / 6.0) as i32) % 2 == 0; let mut c = if franja { col(0x2f9e3e) } else { col(0x36ad46) };
            let l = 0.12; let raya = x < 1.0 + l && x > 1.0 - l || x > 59.0 - l && x < 59.0 + l || y < 1.0 + l && y > 1.0 - l || y > 37.0 - l && y < 37.0 + l
                || (x - 30.0).abs() < l || (((x - 30.0).powi(2) + (y - 19.0).powi(2)).sqrt() - 6.0).abs() < l
                || ((x - 1.0 - 9.0).abs() < l || (x - 59.0 + 9.0).abs() < l) && (y - 19.0).abs() < 10.0 || ((y - 9.0).abs() < l || (y - 29.0).abs() < l) && (x < 10.0 || x > 50.0) && x > 1.0 && x < 59.0;
            if raya { c = [0.95; 3]; } px(c, 1.0) }
        "basquet" => { let (x, y) = (u * 28.0, v * 15.0); let f = fbm(u * 0.4, v * 4.0, 8, 8); let mut c = mezcla(col(0xc98a4e), col(0xe0a464), f);
            let l = 0.06; let raya = x < l || x > 28.0 - l || y < l || y > 15.0 - l || (x - 14.0).abs() < l || (((x - 14.0).powi(2) + (y - 7.5).powi(2)).sqrt() - 1.8).abs() < l
                || ((((x - 1.6).powi(2) + (y - 7.5).powi(2)).sqrt() - 6.75).abs() < l && x > 1.6) || ((((x - 26.4).powi(2) + (y - 7.5).powi(2)).sqrt() - 6.75).abs() < l && x < 26.4);
            let llave = (x < 5.8 || x > 22.2) && (y - 7.5).abs() < 2.45; if llave { c = mezcla(c, col(0x2f6fd8), 0.6); }
            if raya { c = [0.97; 3]; } px(c, 1.0) }
        "tenis" => { let (x, y) = (u * 24.0, v * 11.0); let mut c = if x > 0.0 && x < 24.0 && y > 0.5 && y < 10.5 { col(0x2f6fbf) } else { col(0x3a9a5a) };
            let l = 0.06; let raya = (y - 0.5).abs() < l || (y - 10.5).abs() < l || (y - 1.87).abs() < l || (y - 9.13).abs() < l || x < l || x > 24.0 - l || (x - 12.0).abs() < l
                || ((x - 5.6).abs() < l || (x - 18.4).abs() < l) && y > 1.87 && y < 9.13 || (y - 5.5).abs() < l && x > 5.6 && x < 18.4;
            if raya { c = [0.97; 3]; } px(c, 1.0) }
        "voley" => { let (x, y) = (u * 18.0, v * 9.0); let mut c = mezcla(col(0xe8a13c), col(0xf2b65a), fbm(u, v, 6, 10));
            let l = 0.07; if x < l || x > 18.0 - l || y < l || y > 9.0 - l || (x - 9.0).abs() < l || (x - 6.0).abs() < l || (x - 12.0).abs() < l { c = [0.97; 3]; } px(c, 1.0) }
        "ladrillo" => { // (los «ladrillos» extravagantes: baldosas redondeadas brillantes, celeste, verde lima y blanco)
            let fila = (v * 4.0) as i32; let uu = u * 2.0 + if fila % 2 == 1 { 0.5 } else { 0.0 }; let (cx, cy) = (uu.fract(), (v * 4.0).fract());
            let k = hash(uu as i32, fila, 12); let base = if k < 0.4 { col(0x37c6f0) } else if k < 0.75 { col(0x9be35a) } else { col(0xe9f7ff) };
            let borde = cx < 0.04 || cx > 0.96 || cy < 0.07 || cy > 0.93;
            let mut c = mezcla(base, [1.0; 3], suave(0.55, 0.05, cy) * 0.5); c = mezcla(c, mezcla(base, [0.0; 3], 0.35), suave(0.6, 1.0, cy) * 0.5);
            if borde { c = col(0xf8fdff); } px(c, 1.0) }
        "blanco" => px(mezcla(col(0xeef3f8), col(0xffffff), fbm(u, v, 4, 13)), 1.0),
        "ventana" => { let (a, b) = ((u * 2.0).fract(), (v * 2.0).fract()); let marco = a < 0.06 || b < 0.06; px(if marco { col(0xf2f6fa) } else { mezcla(col(0x3a8fd8), col(0xbfe8ff), suave(0.9, 0.1, b) * 0.6 + suave(0.2, 0.6, a) * 0.2) }, 1.0) }
        "pantalla" => { let (x, y) = (u - 0.5, v - 0.5); let r = (x * x * 0.4 + y * y).sqrt(); px(mezcla(col(0xeaf6ff), col(0x7fbfff), suave(0.1, 0.6, r)), 1.0) }
        "alfombra" => px(mezcla(col(0x8e1022), col(0xb31a2e), fbm(u, v, 8, 14)), 1.0),
        "oro" => px(mezcla(col(0xc99a1c), col(0xffe07a), 0.5 + 0.5 * (v * PI * 2.0).sin()), 1.0),
        "pvp" => { let (a, b) = ((u * 4.0).fract(), (v * 4.0).fract()); let neon = a < 0.02 || b < 0.02; px(if neon { col(0x47e6ff) } else { mezcla(col(0x1d2a44), col(0x2a3c5e), fbm(u, v, 4, 15)) }, 1.0) }
        "cesped" => { let f = fbm(u, v, 8, 16); px(mezcla(col(0x3f9d3c), col(0x6cc24a), f), 1.0) }
        "jengibre" => px(mezcla(col(0x9a5a2a), col(0xb8743a), fbm(u, v, 6, 17)), 1.0),
        "guirnalda" => px(mezcla(col(0x1d5e2c), col(0x2f8a3e), fbm(u, v, 8, 18)), 1.0),
        "techo" => px(mezcla(col(0xe8f0f8), col(0xffffff), fbm(u, v, 4, 19)), 1.0),
        "adoquin" => { let (a, b) = ((u * 4.0).fract(), (v * 4.0).fract()); px(if a < 0.06 || b < 0.06 { col(0xaab8c8) } else { mezcla(col(0x6f8fb4), col(0x9fb6d2), fbm(u, v, 4, 20)) }, 1.0) }
        "perla" => px(mezcla(col(0xdfeaf2), col(0xffffff), 0.5 + 0.5 * (v * PI).sin()), 1.0),
        "hielo_bloque" => px(mezcla(col(0x7fc8ec), col(0xc8ecff), fbm(u, v, 4, 21)), 1.0),
        _ => px([1.0, 0.0, 1.0], 1.0),
    }
}

// ---------------- la obra: lo que se va armando, en pedazos de 60 m (cada uno se recorta solo) ----------------
#[derive(Default)]
struct Trozo { p: Vec<[f32; 3]>, n: Vec<[f32; 3]>, uv: Vec<[f32; 2]>, por: Vec<(u32, Vec<u32>)> }
#[derive(Default)]
pub(crate) struct Obra { trozos: HashMap<(i32, i32), Trozo>, grueso: bool, pub choque: Vec<f32>, pub luces: Vec<[f32; 12]>, pub spawns: Vec<([f32; 3], Option<f32>)> }
const TROZO: f32 = 80.0;
fn sub(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn cruz(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn nrm(a: [f32; 3]) -> [f32; 3] { let l = (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).sqrt().max(1e-9); [a[0] / l, a[1] / l, a[2] / l] }
/// girar alrededor de Y
fn gy(p: [f32; 3], a: f32) -> [f32; 3] { let (s, c) = (a.sin(), a.cos()); [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c] }
fn mas(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }

impl Obra {
    fn trozo(&mut self, c: [f32; 3]) -> &mut Trozo {
        // (lo de lejos —el bosque de afuera, las montañas— y el piso grande van en pedazos más grandes: menos dibujos)
        let r = (c[0] * c[0] + c[2] * c[2]).sqrt(); let lado = if self.grueso || r > 430.0 { 280.0 } else { TROZO };
        let k = ((c[0] / lado).floor() as i32 + if lado > TROZO { 1000 } else { 0 }, (c[2] / lado).floor() as i32);
        self.trozos.entry(k).or_default() }
    /// triángulos sueltos de un material (con sus normales y UV), en el pedazo de `centro`; con `choca`, también chocan
    fn tris(&mut self, mat: u32, centro: [f32; 3], vs: &[([f32; 3], [f32; 3], [f32; 2])], ix: &[u32], choca: bool) {
        if choca { for &i in ix { self.choque.extend_from_slice(&vs[i as usize].0); } }
        let t = self.trozo(centro); let base = t.p.len() as u32;
        for (p, n, uv) in vs { t.p.push(*p); t.n.push(*n); t.uv.push(*uv); }
        let ixs: Vec<u32> = ix.iter().map(|i| i + base).collect();
        match t.por.iter_mut().find(|x| x.0 == mat) { Some(x) => x.1.extend_from_slice(&ixs), None => t.por.push((mat, ixs)) }
    }
    /// un cuadrilátero (en orden alrededor), con UV del plano de su normal en metros (o 0..1 con `tam` 0)
    fn quad(&mut self, mat: u32, q: [[f32; 3]; 4], choca: bool) {
        let n = nrm(cruz(sub(q[1], q[0]), sub(q[2], q[0]))); let t = MATS[mat as usize].tam;
        let uv: [[f32; 2]; 4] = if t <= 0.0 { [[0.0, 1.0], [0.0, 0.0], [1.0, 0.0], [1.0, 1.0]] } else {
            let (a, b) = if n[1].abs() > 0.7 { (0usize, 2usize) } else if n[0].abs() > n[2].abs() { (2, 1) } else { (0, 1) };
            q.map(|v| [v[a] / t, -v[b] / t]) };
        let c = [(q[0][0] + q[2][0]) / 2.0, (q[0][1] + q[2][1]) / 2.0, (q[0][2] + q[2][2]) / 2.0];
        let vs: Vec<_> = (0..4).map(|k| (q[k], n, uv[k])).collect();
        self.tris(mat, c, &vs, &[0, 1, 2, 0, 2, 3], choca);
    }
    /// una caja girada `giro` alrededor de Y, con centro abajo en `c` y medio tamaño (hx, alto, hz); arriba de otro material
    fn caja(&mut self, lados: &str, arriba: &str, c: [f32; 3], hx: f32, alto: f32, hz: f32, giro: f32, choca: bool) {
        let (ml, ma) = (mi(lados), mi(arriba));
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro));
        let (x0, x1, y0, y1, z0, z1) = (-hx, hx, 0.0, alto, -hz, hz);
        self.quad(ma, [v(x0, y1, z0), v(x0, y1, z1), v(x1, y1, z1), v(x1, y1, z0)], choca);
        self.quad(ml, [v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1)], choca);
        self.quad(ml, [v(x1, y0, z0), v(x0, y0, z0), v(x0, y1, z0), v(x1, y1, z0)], choca);
        self.quad(ml, [v(x1, y0, z1), v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1)], choca);
        self.quad(ml, [v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0)], choca);
    }
    /// una caja de `lo` a `hi` (sin girar)
    fn caja_ab(&mut self, lados: &str, arriba: &str, lo: [f32; 3], hi: [f32; 3], choca: bool) {
        self.caja(lados, arriba, [(lo[0] + hi[0]) / 2.0, lo[1], (lo[2] + hi[2]) / 2.0], (hi[0] - lo[0]) / 2.0, hi[1] - lo[1], (hi[2] - lo[2]) / 2.0, 0.0, choca);
    }
    /// un tronco de cono (o cilindro: r0 = r1) parado en `c`, con su tapa de arriba
    fn cono(&mut self, mat: &str, c: [f32; 3], r0: f32, r1: f32, alto: f32, segs: usize, tapa: bool, choca: bool) {
        let m = mi(mat); let t = MATS[m as usize].tam.max(0.5); let mut vs = vec![]; let mut ix = vec![];
        let pend = (r0 - r1) / alto.max(1e-3);
        for k in 0..=segs { let a = k as f32 / segs as f32 * TAU; let (s, co) = (a.sin(), a.cos()); let n = nrm([s, pend, co]);
            let ul = a * r0.max(r1) / t;
            vs.push(([c[0] + s * r0, c[1], c[2] + co * r0], n, [ul, 0.0])); vs.push(([c[0] + s * r1, c[1] + alto, c[2] + co * r1], n, [ul, -alto / t])); }
        for k in 0..segs as u32 { let (a, b, cc, d) = (k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 3); ix.extend_from_slice(&[a, cc, d, a, d, b]); }
        if tapa && r1 > 0.01 { let b = vs.len() as u32; vs.push(([c[0], c[1] + alto, c[2]], [0.0, 1.0, 0.0], [0.5, 0.5]));
            for k in 0..=segs { let a = k as f32 / segs as f32 * TAU; vs.push(([c[0] + a.sin() * r1, c[1] + alto, c[2] + a.cos() * r1], [0.0, 1.0, 0.0], [0.5 + a.sin() * 0.5, 0.5 + a.cos() * 0.5])); }
            for k in 0..segs as u32 { ix.extend_from_slice(&[b, b + 1 + k, b + 2 + k]); } }
        self.tris(m, c, &vs, &ix, choca);
    }
    /// una esfera (achatada con `ay`); `segs` del ecuador
    fn esfera(&mut self, mat: &str, c: [f32; 3], r: f32, ay: f32, segs: usize, choca: bool) {
        let m = mi(mat); let anillos = (segs / 2).max(2); let mut vs = vec![]; let mut ix = vec![];
        for i in 0..=anillos { let th = i as f32 / anillos as f32 * PI; for k in 0..=segs { let ph = k as f32 / segs as f32 * TAU;
            let n = [th.sin() * ph.sin(), th.cos(), th.sin() * ph.cos()];
            vs.push(([c[0] + n[0] * r, c[1] + n[1] * r * ay, c[2] + n[2] * r], nrm([n[0], n[1] / ay.max(0.1), n[2]]), [k as f32 / segs as f32, i as f32 / anillos as f32])); } }
        let fila = segs as u32 + 1;
        for i in 0..anillos as u32 { for k in 0..segs as u32 { let (a, b) = (i * fila + k, (i + 1) * fila + k); ix.extend_from_slice(&[a, b, b + 1, a, b + 1, a + 1]); } }
        self.tris(m, c, &vs, &ix, choca);
    }
    /// un disco plano mirando arriba, con la textura entera encima
    fn disco(&mut self, mat: &str, c: [f32; 3], r: f32, segs: usize) {
        let m = mi(mat); let mut vs = vec![([c[0], c[1], c[2]], [0.0, 1.0, 0.0], [0.5, 0.5])]; let mut ix = vec![];
        for k in 0..=segs { let a = k as f32 / segs as f32 * TAU; vs.push(([c[0] + a.sin() * r, c[1], c[2] + a.cos() * r], [0.0, 1.0, 0.0], [0.5 + a.sin() * 0.5, 0.5 - a.cos() * 0.5])); }
        for k in 0..segs as u32 { ix.extend_from_slice(&[0, k + 1, k + 2]); }
        self.tris(m, c, &vs, &ix, true);
    }
    /// el piso: un rectángulo partido en cuadrados de 30 m (así se recortan) a la altura `y`
    fn piso(&mut self, mat: &str, x0: f32, z0: f32, x1: f32, z1: f32, y: f32) {
        let m = mi(mat); let paso = 70.0; let mut x = x0; self.grueso = true;
        while x < x1 { let xn = (x + paso).min(x1); let mut z = z0;
            while z < z1 { let zn = (z + paso).min(z1); self.quad(m, [[x, y, z], [x, y, zn], [xn, y, zn], [xn, y, z]], true); z = zn; }
            x = xn; }
        self.grueso = false;
    }
    /// un pedazo de piso en una zona (u0..u1, v0..v1), a la altura `y`
    fn piso_zona(&mut self, z: usize, mat: &str, u0: f32, u1: f32, v0: f32, v1: f32, y: f32) {
        let m = mi(mat); let paso = 30.0; let mut u = u0;
        while u < u1 { let un = (u + paso).min(u1); let mut v = v0;
            while v < v1 { let vn = (v + paso).min(v1);
                self.quad(m, [zona_a_mundo(z, u, v, y), zona_a_mundo(z, u, vn, y), zona_a_mundo(z, un, vn, y), zona_a_mundo(z, un, v, y)], true); v = vn; }
            u = un; }
    }
    /// una pared de la zona `z` de (u0, v0) a (u1, v1), de `alto`, con `grueso`
    fn pared_zona(&mut self, z: usize, mat: &str, u0: f32, v0: f32, u1: f32, v1: f32, y0: f32, alto: f32, grueso: f32) {
        let (a, b) = (zona_a_mundo(z, u0, v0, y0), zona_a_mundo(z, u1, v1, y0)); let d = sub(b, a); let l = (d[0] * d[0] + d[2] * d[2]).sqrt();
        if l < 0.01 { return; }
        let giro = d[0].atan2(d[2]); let c = [(a[0] + b[0]) / 2.0, y0, (a[2] + b[2]) / 2.0];
        self.caja(mat, "aero", c, grueso / 2.0, alto, l / 2.0, giro, true);
    }
    /// una caja en una zona: centro (u, v) abajo a la altura `y`, medio ancho y medio largo, girada con la zona
    fn caja_zona(&mut self, z: usize, lados: &str, arriba: &str, u: f32, v: f32, y: f32, hu: f32, alto: f32, hv: f32, choca: bool) {
        let giro = ZONAS[z].1.to_radians() + PI / 2.0; let c = zona_a_mundo(z, u, v, y);
        self.caja(lados, arriba, c, hv, alto, hu, giro, choca);
    }
    /// una luz puntual
    fn luz(&mut self, p: [f32; 3], radio: f32, c: [f32; 3]) { self.luces.push([p[0], p[1], p[2], radio, c[0], c[1], c[2], 0.0, 0.0, -1.0, 0.0, -2.0]); }
}

// ---------------- las piezas (también son los props del menú: lobby_props) ----------------
impl Obra {
    /// un pino de navidad (el abeto con detalle según el tamaño)
    pub(crate) fn pino(&mut self, c: [f32; 3], alto: f32, choca: bool) { let r = (c[0] * c[0] + c[2] * c[2]).sqrt(); self.abeto(c, alto, if r > 200.0 { 9 } else { 14 }, if r > 200.0 { 4 } else { 7 }, choca, 0); }
    /// un abeto: tronco, `pisos` faldas dentadas que caen en las puntas, nieve arriba de cada una, y la punta
    pub(crate) fn abeto(&mut self, c: [f32; 3], alto: f32, segs: usize, pisos: usize, choca: bool, sem: u32) {
        let r0 = alto * 0.34; self.cono("tronco", c, r0 * 0.14, r0 * 0.1, alto * 0.22, 8, false, choca);
        for k in 0..pisos { let f = k as f32 / pisos as f32; let y = c[1] + alto * (0.1 + f * 0.72); let r = r0 * (1.0 - f * 0.8) * (0.92 + 0.16 * hash(k as i32, 1, sem)); let h = alto * (0.26 - f * 0.08);
            let g = hash(k as i32, 2, sem) * TAU;
            self.falda("pino", [c[0], y, c[2]], r, h, segs, h * 0.28, g);
            self.falda("nieve", [c[0], y + h * 0.42, c[2]], r * 0.58, h * 0.58, segs, h * 0.12, g + 0.2); }
        self.cono("pino", [c[0], c[1] + alto * 0.86, c[2]], r0 * 0.12, 0.0, alto * 0.16, 6, false, false);
    }
    /// una falda de abeto: un cono con el borde dentado (puntas y entradas) y las puntas caídas
    fn falda(&mut self, mat: &str, c: [f32; 3], r: f32, h: f32, segs: usize, caida: f32, giro: f32) {
        let m = mi(mat); let t = MATS[m as usize].tam.max(0.5); let n = segs * 2;
        let mut vs = vec![([c[0], c[1] + h, c[2]], [0.0, 1.0, 0.0], [0.5, 0.0])]; let mut ix = vec![];
        for k in 0..=n { let a = k as f32 / n as f32 * TAU + giro; let punta = k % 2 == 0; let rr = if punta { r } else { r * 0.72 }; let y = c[1] - if punta { caida } else { 0.0 };
            let p = [c[0] + a.sin() * rr, y, c[2] + a.cos() * rr]; let nn = nrm([a.sin() * h, rr, a.cos() * h]);
            vs.push((p, nn, [a * r / t, ((h * h + rr * rr).sqrt()) / t])); }
        for k in 0..n as u32 { ix.extend_from_slice(&[0, k + 1, k + 2]); }
        self.tris(m, c, &vs, &ix, false);
    }
    /// un regalo con su moño
    pub(crate) fn regalo(&mut self, c: [f32; 3], lado: f32, alto: f32, giro: f32, k: usize, choca: bool) {
        let papel = ["regalo_r", "regalo_a", "regalo_v", "regalo_d"][k % 4];
        self.caja(papel, papel, c, lado / 2.0, alto, lado / 2.0, giro, choca);
        let top = [c[0], c[1] + alto, c[2]]; let moño = if k % 4 == 3 { "luz_roja" } else { "oro" };
        self.esfera(moño, mas(top, gy([lado * 0.12, lado * 0.07, 0.0], giro)), lado * 0.13, 0.7, 8, false);
        self.esfera(moño, mas(top, gy([-lado * 0.12, lado * 0.07, 0.0], giro)), lado * 0.13, 0.7, 8, false);
    }
    /// un bastón de caramelo gigante (parado, con la curva arriba)
    pub(crate) fn baston(&mut self, c: [f32; 3], alto: f32, giro: f32) {
        let r = alto * 0.06; self.cono("caramelo", c, r, r, alto * 0.75, 10, false, true);
        let rc = alto * 0.16; let n = 8;
        for k in 0..n { let a0 = k as f32 / n as f32 * PI; let p = mas(c, gy([-rc + rc * a0.cos() * -1.0 + rc, alto * 0.75 + rc * a0.sin(), 0.0], giro));
            let p = mas(p, gy([-rc, 0.0, 0.0], giro)); self.esfera("caramelo", p, r * 1.05, 1.0, 8, false); }
    }
    /// un muñeco de nieve (con nariz de zanahoria y galera)
    pub(crate) fn muneco(&mut self, c: [f32; 3], s: f32, giro: f32) {
        self.esfera("nieve", [c[0], c[1] + 0.55 * s, c[2]], 0.6 * s, 1.0, 12, true);
        self.esfera("nieve", [c[0], c[1] + 1.4 * s, c[2]], 0.45 * s, 1.0, 12, false);
        self.esfera("nieve", [c[0], c[1] + 2.05 * s, c[2]], 0.32 * s, 1.0, 12, false);
        let nariz = mas([c[0], c[1] + 2.05 * s, c[2]], gy([0.0, 0.0, 0.3 * s], giro));
        let m = mi("regalo_d"); let tip = mas(nariz, gy([0.0, 0.0, 0.28 * s], giro)); let r = 0.06 * s;
        let mut vs = vec![(tip, gy([0.0, 0.0, 1.0], giro), [0.5, 0.0])]; let mut ix = vec![];
        for k in 0..6 { let a = k as f32 / 6.0 * TAU; let off = gy([a.cos() * r, a.sin() * r, 0.0], giro); vs.push((mas(nariz, off), nrm(off), [0.0, 1.0])); }
        for k in 0..6u32 { ix.extend_from_slice(&[0, 1 + k, 1 + (k + 1) % 6]); }
        self.tris(m, nariz, &vs, &ix, false);
        self.cono("cromo", [c[0], c[1] + 2.3 * s, c[2]], 0.38 * s, 0.38 * s, 0.05 * s, 12, true, false);
        self.cono("pvp", [c[0], c[1] + 2.33 * s, c[2]], 0.22 * s, 0.22 * s, 0.4 * s, 12, true, false);
        for k in 0..3 { self.esfera("pvp", mas([c[0], c[1] + (1.2 + k as f32 * 0.22) * s, c[2]], gy([0.0, 0.0, 0.43 * s], giro)), 0.05 * s, 1.0, 6, false); }
    }
    /// un farol de caramelo con su globo de luz
    pub(crate) fn farol(&mut self, c: [f32; 3], luz: bool) {
        self.cono("caramelo", c, 0.14, 0.12, 4.2, 8, false, true);
        self.esfera("luz_calida", [c[0], c[1] + 4.5, c[2]], 0.42, 1.0, 10, false);
        self.cono("cromo", [c[0], c[1] + 4.05, c[2]], 0.3, 0.18, 0.12, 10, true, false);
        if luz { self.luz([c[0], c[1] + 4.4, c[2]], 14.0, [1.6, 1.15, 0.6]); }
    }
    /// una roca con nieve (una esfera abollada)
    pub(crate) fn roca(&mut self, c: [f32; 3], r: f32, sem: u32) {
        let m = mi("roca"); let segs = 9usize; let anillos = 5usize; let mut vs = vec![]; let mut ix = vec![];
        for i in 0..=anillos { let th = i as f32 / anillos as f32 * PI; for k in 0..=segs { let ph = k as f32 / segs as f32 * TAU;
            let n = [th.sin() * ph.sin(), th.cos(), th.sin() * ph.cos()]; let kk = if k == segs { 0 } else { k };
            let rr = r * (0.75 + 0.45 * hash(kk as i32, i as i32, sem)) * if n[1] < 0.0 { 0.6 } else { 1.0 };
            vs.push(([c[0] + n[0] * rr * 1.2, c[1] + n[1] * rr * 0.75, c[2] + n[2] * rr], n, [k as f32 / segs as f32 * 2.0, i as f32 / anillos as f32])); } }
        let fila = segs as u32 + 1;
        for i in 0..anillos as u32 { for k in 0..segs as u32 { let (a, b) = (i * fila + k, (i + 1) * fila + k); ix.extend_from_slice(&[a, b, b + 1, a, b + 1, a + 1]); } }
        self.tris(m, c, &vs, &ix, true);
    }
    /// un banco de madera
    pub(crate) fn banco(&mut self, c: [f32; 3], giro: f32) {
        self.caja("madera", "madera", mas(c, gy([0.0, 0.45, 0.0], giro)), 1.1, 0.1, 0.3, giro, true);
        self.caja("madera", "madera", mas(c, gy([0.0, 0.55, -0.32], giro)), 1.1, 0.5, 0.05, giro, true);
        for s in [-0.95f32, 0.95] { self.caja("cromo", "cromo", mas(c, gy([s, 0.0, 0.0], giro)), 0.05, 0.45, 0.28, giro, false); }
    }
    /// una burbuja aero (una esfera de vidrio celeste)
    pub(crate) fn burbuja(&mut self, c: [f32; 3], r: f32) { self.esfera("aero", c, r, 1.0, 16, false); }
    /// un cristal de hielo (un prisma de 6 caras con punta)
    pub(crate) fn cristal(&mut self, c: [f32; 3], alto: f32) {
        self.cono("hielo", c, alto * 0.14, alto * 0.14, alto * 0.75, 6, false, true);
        self.cono("hielo", [c[0], c[1] + alto * 0.75, c[2]], alto * 0.14, 0.0, alto * 0.25, 6, false, false);
    }
    /// la estrella de arriba del árbol (de 5 puntas, con grosor)
    fn estrella(&mut self, c: [f32; 3], r: f32) {
        let m = mi("luz_calida"); let mut vs = vec![]; let mut ix = vec![]; let g = r * 0.25;
        for cara in [1.0f32, -1.0] { let b = vs.len() as u32; vs.push(([c[0], c[1], c[2] + cara * g], [0.0, 0.0, cara], [0.5, 0.5]));
            for k in 0..=10 { let a = k as f32 / 10.0 * TAU; let rr = if k % 2 == 0 { r } else { r * 0.45 }; vs.push(([c[0] + a.sin() * rr, c[1] + a.cos() * rr, c[2]], [0.0, 0.0, cara], [0.5, 0.5])); }
            for k in 0..10u32 { if cara > 0.0 { ix.extend_from_slice(&[b, b + 2 + k, b + 1 + k]); } else { ix.extend_from_slice(&[b, b + 1 + k, b + 2 + k]); } } }
        self.tris(m, c, &vs, &ix, false);
    }
    /// un portal (como la puerta de la foto, sin las hojas): dos pilares con torrecitas y el arco de bloques de vidrio aero
    fn portal(&mut self, z: usize) {
        let v = R_HUB; let ancho = 6.0; let alto_r = 6.5;
        for s in [-1.0f32, 1.0] {
            let u = s * (ancho + 1.6);
            self.caja_zona(z, "ladrillo", "aero", u, v, 0.0, 1.6, alto_r + ancho, 2.0, true);
            let c = zona_a_mundo(z, u, v, alto_r + ancho);
            self.cono("cromo", c, 1.9, 1.9, 0.35, 12, true, true);
            self.cono("aero", [c[0], c[1] + 0.35, c[2]], 1.5, 1.5, 2.2, 12, false, true);
            self.cono("hielo", [c[0], c[1] + 2.55, c[2]], 1.8, 0.0, 3.2, 12, false, false);
            self.esfera("luz_azul", [c[0], c[1] + 6.0, c[2]], 0.4, 1.0, 8, false);
        }
        // (el arco: bloques alternados sobre medio círculo)
        let n = 11;
        for k in 0..n {
            let a = (k as f32 + 0.5) / n as f32 * PI; let (u, y) = (-(a.cos()) * (ancho + 0.8), alto_r + a.sin() * (ancho + 0.8));
            let c = zona_a_mundo(z, u, v, y - 0.8); let giro = ZONAS[z].1.to_radians() + PI / 2.0;
            let mat = if k % 2 == 0 { "aero" } else { "ladrillo" };
            // (el bloque, girado hacia el centro del arco: una caja chata alrededor de su centro)
            let tang = PI / 2.0 - a; let _ = tang;
            self.caja(mat, "hielo", c, 2.0, 1.6, 1.15, giro, true);
        }
        let c = zona_a_mundo(z, 0.0, v, alto_r + ancho + 1.0); self.esfera("oro", c, 0.9, 1.0, 12, false);
        self.luz(zona_a_mundo(z, 0.0, v - 3.0, 7.0), 16.0, [0.5, 1.2, 1.9]);
    }
}

/// arma todo el lobby
pub(crate) fn armar() -> Obra {
    let mut o = Obra::default();
    // —— el suelo nevado (grande: alrededor se ve el bosque) y la plaza de hielo ——
    o.piso("nieve", -560.0, -560.0, 560.0, 560.0, 0.0);
    let pl = 36.0; let segs = 48;
    { let m = mi("hielo"); let mut vs = vec![([0.0, 0.03, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0])]; let mut ix = vec![];
      for k in 0..=segs { let a = k as f32 / segs as f32 * TAU; let p = [a.sin() * pl, 0.03, a.cos() * pl]; vs.push((p, [0.0, 1.0, 0.0], [p[0] / 4.0, -p[2] / 4.0])); }
      for k in 0..segs as u32 { ix.extend_from_slice(&[0, k + 1, k + 2]); }
      o.tris(m, [0.0; 3], &vs, &ix, false); }
    // (el borde de cromo de la plaza)
    for k in 0..segs { let a0 = k as f32 / segs as f32 * TAU; let a1 = (k + 1) as f32 / segs as f32 * TAU;
        let (p0, p1) = ([a0.sin() * pl, 0.0, a0.cos() * pl], [a1.sin() * pl, 0.0, a1.cos() * pl]);
        let c = [(p0[0] + p1[0]) / 2.0, 0.0, (p0[2] + p1[2]) / 2.0]; let l = ((p1[0] - p0[0]).powi(2) + (p1[2] - p0[2]).powi(2)).sqrt();
        o.caja("cromo", "cromo", c, 0.35, 0.18, l / 2.0 + 0.05, (p1[0] - p0[0]).atan2(p1[2] - p0[2]), false); }

    { let m = mi("adoquin"); let (r0, r1) = (pl + 0.3, pl + 5.0); let mut vs = vec![]; let mut ix = vec![];
      for k in 0..=segs { let a = k as f32 / segs as f32 * TAU; for r in [r0, r1] { let p = [a.sin() * r, 0.035, a.cos() * r]; vs.push((p, [0.0, 1.0, 0.0], [a * pl / 3.0, (r - r0) / 3.0])); } }
      for k in 0..segs as u32 { let (a, b) = (k * 2, k * 2 + 2); ix.extend_from_slice(&[a, a + 1, b, a + 1, b + 1, b]); }
      o.tris(m, [0.0; 3], &vs, &ix, false); }
    // —— el árbol gigante: tronco, 6 pisos, adornos, la guirnalda de luces y la estrella ——
    o.cono("tronco", [0.0, 0.0, 0.0], 2.4, 2.0, 6.0, 14, false, true);
    let pisos: [(f32, f32, f32); 8] = [(4.0, 10.0, 15.5), (9.5, 9.5, 13.8), (15.0, 9.0, 12.0), (20.0, 8.0, 10.0), (25.0, 7.0, 8.0), (29.5, 6.5, 6.2), (33.5, 6.0, 4.6), (37.0, 5.5, 3.0)];
    for (k, (y, h, r)) in pisos.iter().enumerate() { let g = k as f32 * 0.37;
        o.cono("pino", [0.0, *y, 0.0], *r * 0.74, 0.0, *h * 0.95, 20, false, k == 0);
        o.falda("pino", [0.0, *y, 0.0], *r, *h, 30, *h * 0.24, g);
        o.falda("nieve", [0.0, *y + *h * 0.45, 0.0], *r * 0.56, *h * 0.55, 30, *h * 0.1, g + 0.1); }
    let radio_en = |y: f32| -> f32 { pisos.iter().filter(|p| y >= p.0 && y <= p.0 + p.1).map(|p| p.2 * (1.0 - (y - p.0) / p.1)).fold(0.0f32, f32::max) };
    let colores = ["luz_roja", "oro", "luz_azul", "regalo_r", "aero", "luz_verde"];
    for k in 0..90 { let y = 5.0 + hash(k, 1, 40) * 33.0; let a = hash(k, 2, 40) * TAU; let r = radio_en(y) * 0.92;
        if r < 0.5 { continue; } o.esfera(colores[k as usize % colores.len()], [a.sin() * r, y, a.cos() * r], 0.55 + hash(k, 3, 40) * 0.5, 1.0, 10, false); }
    // (la guirnalda: una espiral de focos de colores)
    let focos = ["luz_calida", "luz_roja", "luz_verde", "luz_azul"];
    for k in 0..260 { let f = k as f32 / 260.0; let y = 4.5 + f * 37.0; let a = f * 7.0 * TAU; let r = radio_en(y) * 0.98 + 0.15;
        o.esfera(focos[k % 4], [a.sin() * r, y, a.cos() * r], 0.2, 1.0, 4, false); }
    o.estrella([0.0, 44.4, 0.0], 3.0);
    for (k, (y, c)) in [(8.0f32, [2.2f32, 0.4, 0.3]), (16.0, [0.4, 1.8, 0.6]), (24.0, [0.5, 0.9, 2.2]), (34.0, [2.0, 1.5, 0.5])].iter().enumerate() {
        let a = k as f32 * 1.7; o.luz([a.sin() * 14.0, *y, a.cos() * 14.0], 26.0, *c); }
    o.luz([0.0, 45.0, 0.0], 40.0, [2.6, 2.0, 0.8]);
    // (los regalos abajo)
    for k in 0..26 { let a = hash(k, 5, 41) * TAU; let r = 6.0 + hash(k, 6, 41) * 11.0; let lado = 1.0 + hash(k, 7, 41) * 1.6;
        let alto = lado * (0.6 + hash(k, 8, 41) * 0.7); o.regalo([a.sin() * r, 0.03, a.cos() * r], lado, alto, hash(k, 9, 41) * TAU, k as usize, true); }

    // —— los 8 S (donde aparecen los que entran) ——
    for (p, giro) in pads() {
        o.cono("cromo", [p[0], 0.0, p[2]], 2.55, 2.5, 0.14, 32, false, true);
        o.disco("pad_s", [p[0], 0.15, p[2]], 2.4, 32);
        o.spawns.push(([p[0], 1.1, p[2]], Some(giro)));
        o.luz([p[0], 1.2, p[2]], 6.0, [0.3, 0.8, 1.8]);
    }

    // —— los caminos de la plaza a cada portal, con faroles de caramelo; y los portales ——
    for z in 0..5 {
        o.piso_zona(z, "adoquin", -4.0, 4.0, pl, R_HUB + 3.0, 0.04);
        let mut v = pl + 8.0; let mut k = 0;
        while v < R_HUB - 6.0 { for s in [-1.0f32, 1.0] { o.farol(zona_a_mundo(z, s * 5.5, v, 0.0), k % 2 == 0 && s > 0.0); } v += 14.0; k += 1; }
        o.portal(z);
    }
    // —— el muro del círculo (vidrio aero y ladrillos extravagantes), con los huecos de los portales ——
    let paso = 2.5f32; let mut a = 0.0f32;
    while a < 360.0 {
        let en_portal = ZONAS.iter().any(|z| { let d = ((a + paso / 2.0 - z.1 + 540.0) % 360.0) - 180.0; d.abs() < 5.2 });
        if !en_portal { let am = (a + paso / 2.0).to_radians(); let c = [am.sin() * R_HUB, 0.0, am.cos() * R_HUB]; let l = R_HUB * paso.to_radians();
            o.caja("hielo_bloque", "nieve", c, 0.9, 5.0, l / 2.0 + 0.05, am + PI / 2.0, true);
            if (a / paso) as i32 % 6 == 0 { o.esfera("aero", [c[0], 5.6, c[2]], 0.8, 1.0, 10, false); } }
        a += paso;
    }

    // —— lo del círculo: pinos, rocas, muñecos, bastones, bancos, cristales y burbujas (fuera de los caminos y los S) ——
    let libre = |p: [f32; 3], m: f32| -> bool {
        let r = (p[0] * p[0] + p[2] * p[2]).sqrt(); if r < pl + 3.0 + m || r > R_HUB - 4.0 - m { return false; }
        (0..5).all(|z| { let (u, v) = mundo_a_zona(z, p); !(u.abs() < 8.0 + m && v > 0.0) })
    };
    let mut n = 0; let mut k = 0;
    while n < 70 && k < 2000 { let a = hash(k, 1, 50) * TAU; let r = pl + 4.0 + hash(k, 2, 50) * (R_HUB - pl - 8.0); let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 3.0) { o.pino(p, 7.0 + hash(k, 3, 50) * 7.0, true); n += 1; } k += 1; }
    n = 0; while n < 24 && k < 4000 { let a = hash(k, 1, 51) * TAU; let r = pl + 4.0 + hash(k, 2, 51) * (R_HUB - pl - 8.0); let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 2.0) { o.roca(p, 1.0 + hash(k, 3, 51) * 1.8, k as u32); n += 1; } k += 1; }
    for j in 0..5 { let a = (j as f32 * 72.0 + 36.0).to_radians(); let r = pl + 9.0; o.muneco([a.sin() * r, 0.0, a.cos() * r], 1.3, a + PI); }
    for j in 0..10 { let a = (j as f32 * 36.0 + 18.0).to_radians(); let r = pl + 2.5; o.baston([a.sin() * r, 0.0, a.cos() * r], 6.0, a); }
    for j in 0..10 { let a = (j as f32 * 72.0 + if j % 2 == 0 { 18.0 } else { 54.0 }).to_radians() + if j >= 5 { 0.02 } else { 0.0 }; let r = pl - 3.5; o.banco([a.sin() * r, 0.03, a.cos() * r], a + PI); }
    for j in 0..12 { let a = hash(j, 1, 52) * TAU; let r = pl + 15.0 + hash(j, 2, 52) * 40.0; o.burbuja([a.sin() * r, 7.0 + hash(j, 3, 52) * 10.0, a.cos() * r], 1.6 + hash(j, 4, 52) * 1.6); }
    n = 0; while n < 12 && k < 6000 { let a = hash(k, 1, 53) * TAU; let r = pl + 6.0 + hash(k, 2, 53) * 50.0; let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 1.5) { for q in 0..3 { o.cristal(mas(p, [hash(k, 10 + q, 53) * 2.0 - 1.0, 0.0, hash(k, 20 + q, 53) * 2.0 - 1.0]), 2.5 + hash(k, 30 + q, 53) * 3.0); } n += 1; } k += 1; }

    // —— afuera: el bosque nevado y las montañas del horizonte ——
    let fuera_de_zonas = |p: [f32; 3]| -> bool { (0..5).all(|z| { let (u, v) = mundo_a_zona(z, p); !(u.abs() < ZONAS[z].4 + 10.0 && v > R_HUB - 5.0 && v < ZONAS[z].3 + 10.0) && !(u.abs() < 10.0 && v > 0.0 && v < ZONAS[z].2 + 5.0) }) };
    n = 0; while n < 110 && k < 12000 { let a = hash(k, 1, 54) * TAU; let r = R_HUB + 6.0 + hash(k, 2, 54) * 330.0; let p = [a.sin() * r, 0.0, a.cos() * r];
        if fuera_de_zonas(p) { o.pino(p, 9.0 + hash(k, 3, 54) * 10.0, false); n += 1; } k += 1; }
    for j in 0..20 { let a = j as f32 / 20.0 * TAU + 0.2; let r = 500.0 + hash(j, 3, 55) * 60.0; let (rr, hh) = (60.0 + hash(j, 1, 55) * 45.0, 55.0 + hash(j, 2, 55) * 60.0); let c = [a.sin() * r, -2.0, a.cos() * r];
        o.falda("roca", c, rr, hh, 9, 6.0, hash(j, 4, 55) * TAU); o.falda("nieve", [c[0], c[1] + hh * 0.5, c[2]], rr * 0.52, hh * 0.52, 9, 3.0, hash(j, 4, 55) * TAU + 0.3); }

    zona_servers(&mut o); zona_deportes(&mut o); zona_social(&mut o); zona_pvp(&mut o); zona_trofeos(&mut o);
    decorar(&mut o); decorar_modelos(&mut o);
    o
}

/// el pasillo de un portal a su zona (piso de hielo, paredes de ladrillo aero y faroles)
fn pasillo(o: &mut Obra, z: usize, hasta: f32) {
    o.piso_zona(z, "hielo", -5.0, 5.0, R_HUB + 2.0, hasta, 0.04);
    for s in [-1.0f32, 1.0] { o.pared_zona(z, "hielo_bloque", s * 6.0, R_HUB + 2.0, s * 6.0, hasta, 0.0, 4.5, 1.0); }
    let mut v = R_HUB + 10.0; while v < hasta - 2.0 { o.farol(zona_a_mundo(z, 4.3, v, 0.0), true); v += 16.0; }
}
/// el cerco de una zona rectangular (con la entrada de 10 m en el medio del lado de adelante)
fn cerco(o: &mut Obra, z: usize, alto: f32) {
    let (_, _, v0, v1, hw) = ZONAS[z];
    o.pared_zona(z, "hielo_bloque", -hw, v0, -6.0, v0, 0.0, alto, 1.2); o.pared_zona(z, "hielo_bloque", 6.0, v0, hw, v0, 0.0, alto, 1.2);
    o.pared_zona(z, "hielo_bloque", -hw, v1, hw, v1, 0.0, alto, 1.2);
    o.pared_zona(z, "hielo_bloque", -hw, v0, -hw, v1, 0.0, alto, 1.2); o.pared_zona(z, "hielo_bloque", hw, v0, hw, v1, 0.0, alto, 1.2);
}

/// zona 1: la colina de los servers (sin techo), con 3 atriles arriba
fn zona_servers(o: &mut Obra) {
    let z = 0; pasillo(o, z, 140.0);
    // (la rampa de 140 a 215 m sube 20 m; arriba, la plataforma hasta 255 m)
    let (v0, v1, y1) = (140.0f32, 215.0f32, 20.0f32); let hw = 12.0;
    let pasos = 10; let m = mi("nieve");
    for k in 0..pasos { let (a, b) = (v0 + (v1 - v0) * k as f32 / pasos as f32, v0 + (v1 - v0) * (k + 1) as f32 / pasos as f32);
        let (ya, yb) = (y1 * (a - v0) / (v1 - v0), y1 * (b - v0) / (v1 - v0));
        o.quad(m, [zona_a_mundo(z, -hw, a, ya), zona_a_mundo(z, -hw, b, yb), zona_a_mundo(z, hw, b, yb), zona_a_mundo(z, hw, a, ya)], true);
        // (el caminito de hielo en el medio)
        o.quad(mi("hielo"), [zona_a_mundo(z, -2.5, a, ya + 0.04), zona_a_mundo(z, -2.5, b, yb + 0.04), zona_a_mundo(z, 2.5, b, yb + 0.04), zona_a_mundo(z, 2.5, a, ya + 0.04)], false);
        // (las paredes de los costados, de ladrillo, siguiendo la subida: 6 m arriba del piso)
        for s in [-1.0f32, 1.0] { let u = s * (hw + 0.6);
            let q = [zona_a_mundo(z, u, a, 0.0), zona_a_mundo(z, u, b, 0.0), zona_a_mundo(z, u, b, yb + 6.0), zona_a_mundo(z, u, a, ya + 6.0)];
            o.quad(mi("hielo_bloque"), if s < 0.0 { q } else { [q[1], q[0], q[3], q[2]] }, true);
            let q2 = [zona_a_mundo(z, u - s * 1.2, b, 0.0), zona_a_mundo(z, u - s * 1.2, a, 0.0), zona_a_mundo(z, u - s * 1.2, a, ya + 6.0), zona_a_mundo(z, u - s * 1.2, b, yb + 6.0)];
            o.quad(mi("hielo_bloque"), if s < 0.0 { q2 } else { [q2[1], q2[0], q2[3], q2[2]] }, true);
        }
        if k % 2 == 0 { for s in [-1.0f32, 1.0] { o.pino(zona_a_mundo(z, s * 8.5, (a + b) / 2.0, (ya + yb) / 2.0), 6.0, true); } }
    }
    // (el pasillo se abre a la rampa)
    for s in [-1.0f32, 1.0] { o.pared_zona(z, "hielo_bloque", s * 6.0, v0, s * hw, v0, 0.0, 4.5, 1.0); }
    // (la plataforma: una caja de 20 m de alto, con su baranda de cristal)
    let hp = 22.0;
    o.caja_zona(z, "roca", "nieve", 0.0, (v1 + 255.0) / 2.0, 0.0, hp, y1, (255.0 - v1) / 2.0, true);
    o.piso_zona(z, "hielo", -6.0, 6.0, v1, 255.0, y1 + 0.04);
    for s in [-1.0f32, 1.0] { o.pared_zona(z, "hielo_bloque", s * hp, v1, s * hp, 255.0, y1, 3.0, 1.0); o.pared_zona(z, "hielo_bloque", s * hw, v1, s * hp, v1, y1, 3.0, 1.0); }
    o.pared_zona(z, "hielo_bloque", -hp, 255.0, hp, 255.0, y1, 3.0, 1.0);
    // (los 3 atriles: base redonda aero, el atril de cromo y una luz)
    for p in atriles() {
        o.cono("aero", [p[0], y1, p[2]], 3.0, 2.6, 0.6, 24, true, true);
        o.disco("pad_s", [p[0], y1 + 0.62, p[2]], 2.4, 24);
        o.luz([p[0], y1 + 3.0, p[2]], 10.0, [0.6, 1.4, 2.2]);
    }
    for k in 0..6 { let u = -18.0 + k as f32 * 7.2; o.pino(zona_a_mundo(z, u, 252.0, y1), 6.0 + hash(k, 1, 60) * 3.0, true); }
}

/// zona 2: cuatro parcelas (fútbol, básquet, tenis y vóley) con paredes bajas y un camino en cruz
fn zona_deportes(o: &mut Obra) {
    let z = 1; let (_, _, v0, v1, hw) = ZONAS[z]; pasillo(o, z, v0);
    o.piso_zona(z, "nieve", -hw, hw, v0, v1, 0.02); cerco(o, z, 6.0);
    let vm = (v0 + v1) / 2.0;
    o.piso_zona(z, "hielo", -4.0, 4.0, v0, v1, 0.05); o.piso_zona(z, "hielo", -hw, hw, vm - 3.0, vm + 3.0, 0.05);
    // (las parcelas: u y v del centro de cada una, la cancha, su largo y ancho)
    let canchas: [(f32, f32, &str, f32, f32); 4] = [(-42.0, vm - 36.0, "futbol", 60.0, 38.0), (42.0, vm - 36.0, "basquet", 28.0, 15.0), (-42.0, vm + 36.0, "tenis", 24.0, 11.0), (42.0, vm + 36.0, "voley", 18.0, 9.0)];
    for (cu, cv, mat, l, a) in canchas {
        // (el piso de la cancha: un cuadrilátero con la textura entera; el largo va de costado)
        let (u0, u1, w0, w1) = (cu - l / 2.0, cu + l / 2.0, cv - a / 2.0, cv + a / 2.0); let m = mi(mat);
        let q = [zona_a_mundo(z, u0, w0, 0.06), zona_a_mundo(z, u0, w1, 0.06), zona_a_mundo(z, u1, w1, 0.06), zona_a_mundo(z, u1, w0, 0.06)];
        let n = nrm(cruz(sub(q[1], q[0]), sub(q[2], q[0]))); let n = if n[1] < 0.0 { [-n[0], -n[1], -n[2]] } else { n };
        let vs = [(q[0], n, [0.0, 0.0]), (q[1], n, [0.0, 1.0]), (q[2], n, [1.0, 1.0]), (q[3], n, [1.0, 0.0])];
        let c = zona_a_mundo(z, cu, cv, 0.0); let up = cruz(sub(q[1], q[0]), sub(q[2], q[0]))[1] > 0.0;
        o.tris(m, c, &vs, if up { &[0, 1, 2, 0, 2, 3] } else { &[0, 2, 1, 0, 3, 2] }, true);
        // (las paredes bajas de la parcela, con la puerta hacia el camino)
        let (pu0, pu1) = if cu < 0.0 { (-hw + 1.0, -5.0) } else { (5.0, hw - 1.0) }; let (pv0, pv1) = if cv < vm { (v0 + 1.0, vm - 4.0) } else { (vm + 4.0, v1 - 1.0) };
        let (pu_puerta, pv_puerta) = (if cu < 0.0 { pu1 } else { pu0 }, cv);
        o.pared_zona(z, "hielo_bloque", pu0, pv0, pu1, pv0, 0.0, 1.2, 0.6); o.pared_zona(z, "hielo_bloque", pu0, pv1, pu1, pv1, 0.0, 1.2, 0.6);
        let (ua, ub) = if cu < 0.0 { (pu0, pu1) } else { (pu1, pu0) }; let _ = ub;
        o.pared_zona(z, "hielo_bloque", ua, pv0, ua, pv1, 0.0, 1.2, 0.6);
        o.pared_zona(z, "hielo_bloque", pu_puerta, pv0, pu_puerta, pv_puerta - 3.0, 0.0, 1.2, 0.6); o.pared_zona(z, "hielo_bloque", pu_puerta, pv_puerta + 3.0, pu_puerta, pv1, 0.0, 1.2, 0.6);
        // (las tribunas: tres escalones de aero a un costado)
        for k in 0..3 { o.caja_zona(z, "aero", "blanco", cu, cv - a / 2.0 - 4.0 - k as f32 * 1.2, 0.0, l / 2.0 * 0.8, 0.5 + k as f32 * 0.5, 0.6, true); }
        match mat {
            "futbol" => for s in [-1.0f32, 1.0] { // (los arcos: palos y travesaño blancos, y la red de atrás)
                let u = cu + s * (l / 2.0 - 0.3);
                for w in [cv - 3.66, cv + 3.66] { let p = zona_a_mundo(z, u, w, 0.0); o.cono("blanco", p, 0.08, 0.08, 2.44, 8, true, true); }
                o.caja_zona(z, "blanco", "blanco", u, cv, 2.36, 0.08, 0.16, 3.74, true);
                o.caja_zona(z, "cromo", "cromo", u + s * 1.5, cv, 0.0, 0.05, 2.4, 3.7, true); }
            "tenis" | "voley" => { let alto = if mat == "tenis" { 1.0 } else { 2.43 }; // (la red: postes y la red)
                for w in [cv - a / 2.0 - 0.5, cv + a / 2.0 + 0.5] { o.cono("cromo", zona_a_mundo(z, cu, w, 0.0), 0.06, 0.06, alto + 0.1, 8, true, true); }
                o.caja_zona(z, "blanco", "blanco", cu, cv, if mat == "tenis" { 0.0 } else { 1.43 }, 0.03, if mat == "tenis" { 1.0 } else { 1.0 }, a / 2.0 + 0.5, true); }
            _ => {}
        }
        for s in [-1.0f32, 1.0] { o.farol(zona_a_mundo(z, cu + s * (l / 2.0 + 3.0), cv + a / 2.0 + 3.0, 0.0), s > 0.0); }
    }
}

/// un edificio rectangular de la zona `z` (paredes con un hueco de puerta al frente —hacia v0—, techo, piso), con ventanas
fn edificio(o: &mut Obra, z: usize, cu: f32, cv: f32, hu: f32, hv: f32, alto: f32, fachada: &str, piso: &str) {
    let (u0, u1, v0, v1) = (cu - hu, cu + hu, cv - hv, cv + hv); let g = 0.6;
    o.piso_zona(z, piso, u0, u1, v0, v1, 0.06);
    o.pared_zona(z, fachada, u0, v1, u1, v1, 0.0, alto, g);
    o.pared_zona(z, fachada, u0, v0, u0, v1, 0.0, alto, g); o.pared_zona(z, fachada, u1, v0, u1, v1, 0.0, alto, g);
    o.pared_zona(z, fachada, u0, v0, cu - 2.5, v0, 0.0, alto, g); o.pared_zona(z, fachada, cu + 2.5, v0, u1, v0, 0.0, alto, g);
    o.pared_zona(z, fachada, cu - 2.5, v0, cu + 2.5, v0, 3.6, alto - 3.6, g);
    o.caja_zona(z, "blanco", "aero", cu, cv, alto, hu + 0.5, 0.5, hv + 0.5, true);
    // (ventanas: franjas de vidrio en los costados)
    for s in [-1.0f32, 1.0] { let u = cu + s * (hu + 0.32); let mut v = v0 + 3.0;
        while v < v1 - 3.0 { o.caja_zona(z, "ventana", "ventana", u, v + 1.5, 1.4, 0.02, 1.6, 1.2, false); v += 5.0; } }
}

/// zona 3: la zona social (cine, casa de arte, juegos con autitos chocones, arboleda, escuela de 2 pisos y 16 aulas, música)
fn zona_social(o: &mut Obra) {
    let z = 2; let (_, _, v0, v1, hw) = ZONAS[z]; pasillo(o, z, v0);
    o.piso_zona(z, "cesped", -hw, hw, v0, v1, 0.02); cerco(o, z, 7.0);
    // (los caminos)
    o.piso_zona(z, "hielo", -4.0, 4.0, v0, v1 - 2.0, 0.05); o.piso_zona(z, "hielo", -hw + 2.0, hw - 2.0, 262.0, 268.0, 0.05); o.piso_zona(z, "hielo", -hw + 2.0, hw - 2.0, 340.0, 346.0, 0.05);
    // —— el cine (al oeste, cerca de la entrada): se baja por escalones hasta la pantalla ——
    let (cu, cv) = (-62.0, 222.0); edificio(o, z, cu, cv, 20.0, 26.0, 11.0, "blanco", "alfombra");
    for k in 0..8 { let v = cv - 14.0 + k as f32 * 3.0; let y = 0.06 + (7 - k) as f32 * 0.0; let _ = y;
        // (las filas de butacas: respaldo y asiento rojos)
        let mut u = cu - 15.0; while u < cu + 15.0 { if (u - cu).abs() > 2.2 { o.caja_zona(z, "alfombra", "alfombra", u, v, 0.06, 0.45, 0.45, 0.4, true); o.caja_zona(z, "alfombra", "alfombra", u, v - 0.4, 0.06, 0.45, 1.0, 0.08, false); } u += 1.3; } }
    o.caja_zona(z, "pantalla", "blanco", cu, cv + 25.0, 1.5, 15.0, 8.0, 0.1, false);
    o.cono("aero", zona_a_mundo(z, cu + 10.0, cv + 18.0, 0.06), 0.6, 0.6, 1.4, 12, true, true);
    o.esfera("luz_azul", zona_a_mundo(z, cu + 10.0, cv + 18.0, 1.7), 0.35, 1.0, 10, false);
    o.luz(zona_a_mundo(z, cu, cv + 15.0, 6.0), 26.0, [0.8, 0.9, 1.2]);
    // —— la casa de arte (al este): 8 caballetes ——
    let (au, av) = (62.0, 222.0); edificio(o, z, au, av, 16.0, 14.0, 7.0, "aero", "madera");
    for k in 0..8 { let (u, v) = (au - 12.0 + (k % 4) as f32 * 8.0, av - 4.0 + (k / 4) as f32 * 9.0);
        for s in [-0.5f32, 0.5] { o.caja_zona(z, "madera", "madera", u + s, v, 0.06, 0.05, 1.8, 0.05, false); }
        o.caja_zona(z, "blanco", "blanco", u, v + 0.05, 0.9, 0.8, 1.1, 0.04, true); }
    o.luz(zona_a_mundo(z, au, av, 5.5), 20.0, [1.4, 1.3, 1.1]);
    // —— los juegos (al oeste, al fondo): hamacas, toboganes y la pista de autitos chocones ——
    let (ju, jv) = (-70.0, 300.0); o.piso_zona(z, "regalo_d", ju - 25.0, ju + 25.0, jv - 18.0, jv + 18.0, 0.05);
    for k in 0..3 { let u = ju - 18.0 + k as f32 * 6.0; // (hamacas: dos patas a cada lado, el travesaño y los asientos colgando)
        for s in [-1.0f32, 1.0] { o.cono("caramelo", zona_a_mundo(z, u + s * 2.2, jv - 8.0, 0.0), 0.1, 0.1, 3.0, 8, true, true); }
        o.caja_zona(z, "caramelo", "caramelo", u, jv - 8.0, 3.0, 2.4, 0.15, 0.1, false);
        for s in [-0.9f32, 0.9] { o.caja_zona(z, "cromo", "cromo", u + s, jv - 8.0, 0.7, 0.02, 2.3, 0.02, false); o.caja_zona(z, "madera", "madera", u + s, jv - 8.0, 0.65, 0.35, 0.06, 0.25, true); } }
    for k in 0..2 { let u = ju + 4.0 + k as f32 * 10.0; // (toboganes: escalera, plataforma y la bajada)
        o.caja_zona(z, "aero", "aero", u, jv - 8.0, 0.0, 1.2, 3.0, 1.2, true);
        for e in 0..6 { o.caja_zona(z, "cromo", "madera", u, jv - 10.0 - e as f32 * 0.5, 0.0, 0.6, 3.0 - e as f32 * 0.5, 0.25, true); }
        let (a, b) = (zona_a_mundo(z, u - 0.7, jv - 6.8, 3.0), zona_a_mundo(z, u + 0.7, jv - 6.8, 3.0)); let (c, d) = (zona_a_mundo(z, u + 0.7, jv + 0.5, 0.1), zona_a_mundo(z, u - 0.7, jv + 0.5, 0.1));
        let q = [a, d, c, b]; let n = nrm(cruz(sub(q[1], q[0]), sub(q[2], q[0]))); o.quad(mi("aero"), if n[1] > 0.0 { q } else { [q[3], q[2], q[1], q[0]] }, true); }
    // (la pista de autitos chocones: piso brillante y la baranda)
    let (pu, pv) = (-70.0, 322.0); o.piso_zona(z, "pvp", pu - 20.0, pu + 20.0, pv - 11.0, pv + 11.0, 0.07);
    o.pared_zona(z, "caramelo", pu - 20.0, pv - 11.0, pu + 20.0, pv - 11.0, 0.0, 0.8, 0.6); o.pared_zona(z, "caramelo", pu - 20.0, pv + 11.0, pu + 20.0, pv + 11.0, 0.0, 0.8, 0.6);
    o.pared_zona(z, "caramelo", pu - 20.0, pv - 11.0, pu - 20.0, pv + 11.0, 0.0, 0.8, 0.6); o.pared_zona(z, "caramelo", pu + 20.0, pv - 11.0, pu + 20.0, pv - 4.0, 0.0, 0.8, 0.6); o.pared_zona(z, "caramelo", pu + 20.0, pv + 4.0, pu + 20.0, pv + 11.0, 0.0, 0.8, 0.6);
    for k in 0..4 { o.farol(zona_a_mundo(z, pu - 15.0 + k as f32 * 10.0, pv + 13.0, 0.0), k % 2 == 0); }
    // —— la arboleda con bancos (al este, al fondo) ——
    for k in 0..14 { let (u, v) = (45.0 + hash(k, 1, 70) * 60.0, 285.0 + hash(k, 2, 70) * 45.0); o.pino(zona_a_mundo(z, u, v, 0.0), 7.0 + hash(k, 3, 70) * 5.0, true); }
    for k in 0..6 { let (u, v) = (50.0 + k as f32 * 9.0, 300.0 + if k % 2 == 0 { 0.0 } else { 14.0 }); o.banco(zona_a_mundo(z, u, v, 0.05), ZONAS[z].1.to_radians() + PI); }
    // —— la escuela (al fondo): 2 pisos, 8 aulas por piso a los lados de un pasillo, y la escalera ——
    escuela(o, z, 0.0, 385.0);
    // —— la sala de música (al este, en el medio) ——
    let (mu, mv) = (92.0, 222.0); edificio(o, z, mu, mv, 12.0, 12.0, 6.0, "ladrillo", "madera");
    o.caja_zona(z, "pvp", "blanco", mu - 6.0, mv + 6.0, 0.06, 1.0, 1.0, 0.5, true);                        // (piano)
    for (k, du) in [-1.0f32, 0.0, 1.0].iter().enumerate() { o.cono(if k == 1 { "luz_roja" } else { "cromo" }, zona_a_mundo(z, mu + 4.0 + du * 1.1, mv + 6.0, 0.06), 0.45, 0.45, 0.5 + k as f32 * 0.1, 14, true, true); }   // (batería)
    o.caja_zona(z, "madera", "madera", mu, mv + 7.0, 0.8, 0.15, 0.9, 0.05, false); o.caja_zona(z, "regalo_r", "regalo_r", mu + 1.8, mv + 7.0, 0.8, 0.15, 1.0, 0.05, false);   // (guitarra y bajo)
    o.luz(zona_a_mundo(z, mu, mv, 4.5), 16.0, [1.5, 1.0, 1.6]);
}

/// la escuela: 72 × 42 m, pasillo de 6 m en el medio a lo largo, 4 aulas de 18 m a cada lado (8 por piso, 16 en total), dos
/// pisos de 4 m; al piso de arriba se sube por la escalera de afuera, del lado oeste
fn escuela(o: &mut Obra, z: usize, cu: f32, cv: f32) {
    let (hu, hv) = (36.0f32, 21.0f32); let alto = 4.0; let g = 0.5;
    o.piso_zona(z, "madera", cu - hu, cu + hu, cv - hv, cv + hv, 0.06);
    let (pa, pb) = (cv - hv + 10.5, cv - hv + 13.0);
    for piso in 0..2 { let y = piso as f32 * alto;
        o.pared_zona(z, "hielo_bloque", cu - hu, cv + hv, cu + hu, cv + hv, y, alto, g);
        o.pared_zona(z, "hielo_bloque", cu + hu, cv - hv, cu + hu, cv + hv, y, alto, g);
        if piso == 0 { o.pared_zona(z, "hielo_bloque", cu - hu, cv - hv, cu - hu, cv + hv, y, alto, g);
            o.pared_zona(z, "hielo_bloque", cu - hu, cv - hv, cu - 3.0, cv - hv, y, alto, g); o.pared_zona(z, "hielo_bloque", cu + 3.0, cv - hv, cu + hu, cv - hv, y, alto, g); o.pared_zona(z, "hielo_bloque", cu - 3.0, cv - hv, cu + 3.0, cv - hv, 3.2, alto - 3.2, g); }
        else { o.pared_zona(z, "hielo_bloque", cu - hu, cv - hv, cu + hu, cv - hv, y, alto, g);
            o.pared_zona(z, "hielo_bloque", cu - hu, cv - hv, cu - hu, pa, y, alto, g); o.pared_zona(z, "hielo_bloque", cu - hu, pb, cu - hu, cv + hv, y, alto, g); o.pared_zona(z, "hielo_bloque", cu - hu, pa, cu - hu, pb, y + 2.6, alto - 2.6, g); }
        for s in [-1.0f32, 1.0] { let vp = cv + s * 3.0;
            for k in 0..4 { let (ua, ub) = (cu - hu + k as f32 * 18.0, cu - hu + (k + 1) as f32 * 18.0); let um = (ua + ub) / 2.0;
                o.pared_zona(z, "blanco", ua, vp, um - 1.0, vp, y, alto, 0.25); o.pared_zona(z, "blanco", um + 1.0, vp, ub, vp, y, alto, 0.25);
                o.pared_zona(z, "blanco", um - 1.0, vp, um + 1.0, vp, y + 2.4, alto - 2.4, 0.25);
                if k > 0 { o.pared_zona(z, "blanco", ua, vp, ua, cv + s * hv, y, alto, 0.25); }
                o.caja_zona(z, "pvp", "pvp", um, cv + s * (hv - 0.4), y + 1.0, 3.0, 1.3, 0.05, false);
                for f in 0..3 { for c in 0..3 { o.caja_zona(z, "madera", "madera", um - 5.0 + c as f32 * 5.0, cv + s * (7.0 + f as f32 * 3.5), y + 0.06, 0.7, 0.75, 0.4, true); } }
            } }
        o.caja_zona(z, "blanco", if piso == 0 { "madera" } else { "aero" }, cu, cv, y + alto - 0.2, hu, 0.3, hv, true);
        o.luz(zona_a_mundo(z, cu, cv, y + 3.2), 30.0, [1.2, 1.2, 1.1]);
    }
    // (la escalera de afuera, pegada a la pared oeste, y su descanso frente a la puerta de arriba)
    for e in 0..16 { o.caja_zona(z, "madera", "cromo", cu - hu - 1.6, pa - 9.5 + e as f32 * 0.55, 0.0, 1.2, 0.25 * (e + 1) as f32, 0.28, true); }
    o.caja_zona(z, "madera", "madera", cu - hu - 1.6, (pa + pb) / 2.0, 0.0, 1.2, alto, (pb - pa) / 2.0 + 0.3, true);
}

/// zona 4: el PvP (libre: se puede construir; sin nucleares). Coberturas, rampas y torres
fn zona_pvp(o: &mut Obra) {
    let z = 3; let (_, _, v0, v1, hw) = ZONAS[z]; pasillo(o, z, v0);
    o.piso_zona(z, "pvp", -hw, hw, v0, v1, 0.03); cerco(o, z, 10.0);
    for k in 0..26 { let (u, v) = (-hw + 10.0 + hash(k, 1, 80) * (2.0 * hw - 20.0), v0 + 22.0 + hash(k, 2, 80) * (v1 - v0 - 32.0));
        let (a, b, h) = (1.5 + hash(k, 3, 80) * 3.0, 1.0 + hash(k, 4, 80) * 3.0, 1.2 + hash(k, 5, 80) * 2.2);
        o.caja_zona(z, if k % 3 == 0 { "ladrillo" } else { "cromo" }, "aero", u, v, 0.0, a, h, b, true); }
    for (u, v) in [(-40.0f32, v0 + 45.0), (40.0, v0 + 45.0), (0.0, v0 + 95.0), (-45.0, v1 - 25.0), (45.0, v1 - 25.0)] {
        o.caja_zona(z, "ladrillo", "aero", u, v, 0.0, 3.0, 6.0, 3.0, true);
        for e in 0..12 { o.caja_zona(z, "cromo", "hielo", u + 3.5 + e as f32 * 0.0, v - 3.0 + e as f32 * 0.5, 0.0, 0.5, 0.5 * (e + 1) as f32, 0.25, true); }
        o.farol(zona_a_mundo(z, u, v, 6.0), true);
    }
}

/// zona 5: la sala de trofeos (techada, con el podio y los carteles de los mejores)
fn zona_trofeos(o: &mut Obra) {
    let z = 4; let (_, _, v0, v1, hw) = ZONAS[z]; pasillo(o, z, v0);
    o.piso_zona(z, "alfombra", -hw, hw, v0, v1, 0.03); cerco(o, z, 9.0);
    o.caja_zona(z, "blanco", "perla", 0.0, (v0 + v1) / 2.0, 9.0, hw + 0.6, 0.5, (v1 - v0) / 2.0 + 0.6, true);
    // (el podio: 1.º en el medio)
    for (u, h, m) in [(0.0f32, 1.5f32, "oro"), (-3.2, 1.0, "cromo"), (3.2, 0.6, "regalo_d")] { o.caja_zona(z, m, m, u, v1 - 14.0, 0.0, 1.5, h, 1.5, true); }
    o.esfera("oro", zona_a_mundo(z, 0.0, v1 - 14.0, 2.6), 0.6, 1.2, 14, false);
    // (los 4 carteles —fútbol, tenis, básquet y vóley—: el texto lo pone lobby_juego.rs)
    for k in 0..4 { let u = -hw + 0.8; let v = v0 + 12.0 + k as f32 * 11.0; let _ = u;
        let lado = if k < 2 { -1.0 } else { 1.0 }; let vv = v0 + 14.0 + (k % 2) as f32 * 20.0;
        o.caja_zona(z, "ventana", "blanco", lado * (hw - 0.8), vv, 1.5, 0.1, 5.0, 4.5, false); let _ = v; }
    for k in 0..3 { o.luz(zona_a_mundo(z, 0.0, v0 + 10.0 + k as f32 * 20.0, 7.5), 20.0, [1.6, 1.4, 1.1]); }
}

/// dónde va cada cartel de los trofeos (centro en el mundo, para el texto encima)
pub fn carteles_trofeos() -> Vec<[f32; 3]> {
    let (_, _, v0, _, hw) = ZONAS[4];
    (0..4).map(|k| { let lado = if k < 2 { -1.0 } else { 1.0 }; let vv = v0 + 14.0 + (k % 2) as f32 * 20.0; zona_a_mundo(4, lado * (hw - 1.2), vv, 4.0) }).collect()
}

impl Juego {
    /// arma el lobby: las texturas y los materiales propios, las mallas en pedazos, el cielo de GMod y la luz de la tarde
    pub(crate) fn mapa_lobby(&mut self, _m: &mut Motor3d, nombre: &str) -> Result<Mapa, String> {
        let o = armar();
        let mut datos: Vec<u8> = vec![]; let mut texs = vec![]; let mut mats = vec![];
        for (k, d) in MATS.iter().enumerate() {
            let (l, px) = textura(k); while datos.len() % 4 != 0 { datos.push(0); } let off = datos.len(); datos.extend_from_slice(&px);
            let tid = ID_LB - 20_000 - k as i64; texs.push(Tex { id: tid, n: format!("lobby_{}", d.n), w: l, h: l, a: 0, o: off });
            mats.push(Mat { ti: [0.0; 12], pbr: [d.rugoso, d.metal, 0.04], fol: 0, id: ID_LB - 10_000 - k as i64, t2: -1, terr: None, c: [1.0, 1.0, 1.0, d.alfa], st: [1.0, 1.0, 0.0, 0.0], t: tid,
                blend: (d.alfa < 0.99) as u8, cut: 0, unlit: 0, add: 0, agua: 0, em: d.em });
        }
        // (los modelos generados y el logo: sus texturas tal cual, en WebP)
        let mut extra: Vec<(String, u32, u32, Vec<u8>, [f32; 4], u8)> = vec![];
        for (k, m) in mods().iter().enumerate() { let (w, h, px) = m.as_ref().and_then(|m| crate::pincel::decodificar(m.tex)).unwrap_or((1, 1, vec![200; 4])); extra.push((format!("lobby_m_{}", MODELOS[k].0), w, h, px, [1.0; 4], 0)); }
        let (lw, lh, lpx) = crate::pincel::decodificar(LOGO).unwrap_or((1, 1, vec![0; 4]));
        extra.push(("lobby_logo".into(), lw, lh, lpx.clone(), [1.0; 4], 1)); extra.push(("lobby_logo_canto".into(), lw, lh, lpx, [0.32, 0.42, 0.62, 1.0], 1));
        for (j, (n, w, h, px, c, cut)) in extra.into_iter().enumerate() { let k = MATS.len() + j;
            while datos.len() % 4 != 0 { datos.push(0); } let off = datos.len(); datos.extend_from_slice(&px);
            let tid = ID_LB - 20_000 - k as i64; texs.push(Tex { id: tid, n, w, h, a: cut, o: off });
            mats.push(Mat { ti: [0.0; 12], pbr: [if cut > 0 { 0.15 } else { 0.7 }, 0.0, 0.04], fol: 0, id: ID_LB - 10_000 - k as i64, t2: -1, terr: None, c, st: [1.0, 1.0, 0.0, 0.0], t: tid,
                blend: 0, cut, unlit: 0, add: 0, agua: 0, em: if cut > 0 && c[0] > 0.9 { [0.18, 0.22, 0.3] } else { [0.0; 3] } }); }
        let mat_de = |r: MatRef| -> Option<i64> { match r { MatRef::Tex(i) => Some(ID_LB - 10_000 - i as i64), _ => None } };
        let mut mallas = vec![]; let mut items = vec![];
        let mut claves: Vec<_> = o.trozos.keys().copied().collect(); claves.sort();
        for (k, c) in claves.iter().enumerate() {
            let t = &o.trozos[c];
            let pz = Pieza { p: t.p.clone(), n: t.n.clone(), uv: t.uv.clone(), lm: vec![], por: t.por.iter().map(|x| (MatRef::Tex(x.0), x.1.clone())).collect(), c: vec![], cc: vec![], h: vec![], tren: false };
            if let Some((ml, partes, esf)) = malla_de(ID_LB - k as i64, &pz, None, &mat_de, &mut datos) {
                for (s0, sn, mat) in partes { items.push(ItemDin { m: ml.id, s0, sn, mat, mm: m4::id(), esf, fl: 0, h: vec![] }); }
                mallas.push(ml);
            }
        }
        // (el cielo pintado de GMod; la luz de una tarde fría y clara, con la nieve que rebota)
        let caras = jxjuego::mapa::cielo_painted(64);
        let o_caras: Vec<usize> = caras.iter().map(|c| { while datos.len() % 4 != 0 { datos.push(0); } let x = datos.len(); datos.extend_from_slice(c); x }).collect();
        let (top, mid, bot) = ([110.0 / 255.0, 182.0 / 255.0, 1.0], [236.0 / 255.0, 244.0 / 255.0, 252.0 / 255.0], [150.0 / 255.0, 200.0 / 255.0, 1.0]);
        let cielo = Cielo { top, mid, bot, exp: [0.8, 1.0], tinte: [1.0; 3], dia: 1.0, k: 1.0, cubo: 1, caras: Some(Caras { l: 64, o: o_caras }) };
        let amb_s = [0, 1, 2].map(|k| (top[k] * 0.45 + mid[k] * 0.55) * 0.78); let amb_g = [0, 1, 2].map(|k| (mid[k] * 0.6 + bot[k] * 0.2) * 0.72);
        let lejos = 900.0;
        let base = LuzBase { sol: [0.5, 0.62, 0.6], sol_col: [1.0, 0.93, 0.82], amb_s, amb_g, nie: Niebla { c: mid, a: lejos * 0.55, b: lejos, m: 1.0, s: [0.0; 3] }, cielo: Cielo { caras: None, ..cielo.clone() } };
        let luz = jxjuego::mapa::luz_lineal(&base, 1.0);
        let mundo = jxjuego::mundo::Mundo::nuevo(o.choque.clone(), vec![], 1.0);
        let cab = Cabecera { mapa: nombre.to_string(), w: 0, h: 0, cam: None, luz: None, mallas, mats, texs, lms: vec![], items: vec![], agua: None, cielo: Some(cielo) };
        Ok(Mapa { nombre: nombre.to_string(), esc: Escena { c: cab, datos }, items, luz, luces: o.luces, spawns: o.spawns, mundo, agua_y: None, aguas: vec![], lejos, lejos_items: vec![], base })
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn el_lobby_cierra() {
        let o = armar();
        let (mut v, mut t) = (0usize, 0usize);
        for tr in o.trozos.values() { assert_eq!(tr.p.len(), tr.n.len()); assert_eq!(tr.p.len(), tr.uv.len()); v += tr.p.len();
            for (_, ix) in &tr.por { assert!(ix.len() % 3 == 0 && ix.iter().all(|&i| (i as usize) < tr.p.len())); t += ix.len() / 3; } }
        println!("lobby: {} pedazos, {v} vértices, {t} triángulos, {} que chocan, {} luces", o.trozos.len(), o.choque.len() / 9, o.luces.len());
        assert!(o.spawns.len() == 8 && o.choque.len() % 9 == 0 && t < 400_000);
        // (zona_a_mundo y mundo_a_zona van y vuelven)
        for z in 0..5 { let p = zona_a_mundo(z, 7.0, 150.0, 0.0); let (u, w) = mundo_a_zona(z, p); assert!((u - 7.0).abs() < 1e-3 && (w - 150.0).abs() < 1e-3); }
        for k in 0..MATS.len() { let (l, px) = textura(k); assert_eq!(px.len(), (l * l * 4) as usize); }
    }
}

// ---------------- la banda de decoración ----------------
impl Obra {
    /// sólo para chocar: una caja (medio ancho `rx`, alto `h`, medio largo `rz`) girada
    fn choque_caja(&mut self, c: [f32; 3], rx: f32, h: f32, rz: f32, giro: f32) {
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro));
        let e = [v(-rx, 0.0, -rz), v(rx, 0.0, -rz), v(rx, 0.0, rz), v(-rx, 0.0, rz), v(-rx, h, -rz), v(rx, h, -rz), v(rx, h, rz), v(-rx, h, rz)];
        for t in [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7]] { for i in t { self.choque.extend_from_slice(&e[i]); } }
    }
    /// un modelo 3D generado parado en `c`, de `alto` metros, girado `giro` (con `choca`, una caja alrededor)
    fn modelo(&mut self, n: &str, c: [f32; 3], alto: f32, giro: f32, choca: bool) {
        let Some(k) = MODELOS.iter().position(|m| m.0 == n) else { return }; let Some(m) = mods()[k].as_ref() else { return };
        let vs: Vec<_> = m.v.iter().map(|(p, nn, uv)| (mas(c, gy([p[0] * alto, p[1] * alto, p[2] * alto], giro)), gy(*nn, giro), *uv)).collect();
        self.tris((MATS.len() + k) as u32, c, &vs, &m.ix, false);
        if choca { self.choque_caja(c, m.caja[0] * alto * 0.85, alto * 0.95, m.caja[1] * alto * 0.85, giro); }
    }
    /// el logo de JXM en 3D (capas recortadas que le dan grosor) en un cuadro dorado gigante con focos, sobre un pedestal;
    /// `ancho` el del logo, de frente hacia +z girado `giro`
    fn logo(&mut self, c: [f32; 3], ancho: f32, giro: f32) {
        let alto = ancho * LOGO_WH.1 / LOGO_WH.0; let b = 2.4; let (fw, fh) = (ancho / 2.0 + 1.8, alto / 2.0 + 1.8); let yc = b + fh;
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro)); let nf = gy([0.0, 0.0, 1.0], giro);
        self.caja("perla", "oro", v(0.0, 0.0, -0.2), fw * 0.55, b, 1.4, giro, true);
        for s in [-1.0f32, 1.0] { self.caja("perla", "oro", v(s * fw * 0.62, 0.0, -0.2), 0.9, b + 0.5, 0.9, giro, true); self.esfera("oro", v(s * fw * 0.62, b + 1.2, -0.2), 0.7, 1.0, 10, false); }
        self.caja("alfombra", "alfombra", v(0.0, b, -0.55), fw, fh * 2.0, 0.3, giro, true);
        // (el marco: dorado y grueso, con su moldura de caramelo y los focos alrededor)
        let esq = [v(-fw, b, 0.1), v(fw, b, 0.1), v(fw, b + 2.0 * fh, 0.1), v(-fw, b + 2.0 * fh, 0.1)];
        for k in 0..4 { self.viga("oro", esq[k], esq[(k + 1) % 4], 1.0, false); }
        let esq2 = [v(-fw + 0.75, b + 0.75, 0.0), v(fw - 0.75, b + 0.75, 0.0), v(fw - 0.75, b + 2.0 * fh - 0.75, 0.0), v(-fw + 0.75, b + 2.0 * fh - 0.75, 0.0)];
        for k in 0..4 { self.viga("caramelo", esq2[k], esq2[(k + 1) % 4], 0.28, false); }
        let cols = ["luz_calida", "luz_roja", "luz_calida", "luz_verde"];
        for k in 0..4 { let (a, z) = (esq[k], esq[(k + 1) % 4]); let l = ((z[0] - a[0]).powi(2) + (z[1] - a[1]).powi(2) + (z[2] - a[2]).powi(2)).sqrt(); let n = (l / 1.1) as usize;
            for j in 0..n { let t = (j as f32 + 0.5) / n as f32; let p = [a[0] + (z[0] - a[0]) * t + nf[0] * 0.55, a[1] + (z[1] - a[1]) * t, a[2] + (z[2] - a[2]) * t + nf[2] * 0.55]; self.foco(cols[(j + k) % 4], p, 0.2); } }
        for k in 0..4 { self.esfera("oro", mas(esq[k], [nf[0] * 0.3, 0.0, nf[2] * 0.3]), 0.9, 1.0, 12, false); }
        // (arriba: guirnalda, moño y la estrella)
        self.viga("guirnalda", v(-fw - 0.3, b + 2.0 * fh + 0.6, 0.2), v(fw + 0.3, b + 2.0 * fh + 0.6, 0.2), 0.7, false);
        self.luces(v(-fw, b + 2.0 * fh + 0.2, 0.75), v(fw, b + 2.0 * fh + 0.2, 0.75), 1.6, 26);
        for s in [-1.0f32, 1.0] { self.esfera("regalo_r", v(s * 0.9, b + 2.0 * fh + 0.9, 0.6), 0.75, 0.6, 10, false); self.viga("regalo_r", v(s * 0.3, b + 2.0 * fh + 0.7, 0.6), v(s * 1.2, b + 2.0 * fh - 1.6, 0.7), 0.3, false); }
        self.esfera("regalo_r", v(0.0, b + 2.0 * fh + 0.85, 0.65), 0.4, 1.0, 8, false); self.estrella(v(0.0, b + 2.0 * fh + 2.6, 0.2), 1.3);
        // (el logo: el frente y 14 capas detrás, más oscuras, que hacen el canto)
        let (w2, y0) = (ancho / 2.0, yc - alto / 2.0);
        for k in 0..15 { let z = 0.75 - k as f32 * 0.06; let m = if k == 0 { MAT_LOGO } else { MAT_LOGO + 1 } as u32;
            let q = [v(-w2, y0, z), v(w2, y0, z), v(w2, y0 + alto, z), v(-w2, y0 + alto, z)];
            self.tris(m, v(0.0, yc, 0.0), &[(q[0], nf, [0.0, 1.0]), (q[1], nf, [1.0, 1.0]), (q[2], nf, [1.0, 0.0]), (q[3], nf, [0.0, 0.0])], &[0, 1, 2, 0, 2, 3], false); }
        self.luz(v(0.0, yc, 7.0), 24.0, [1.5, 1.45, 1.4]);
    }
    /// una viga de `a` a `b` de sección cuadrada `g` (brazos, barandas, arcos, manijas)
    fn viga(&mut self, mat: &str, a: [f32; 3], b: [f32; 3], g: f32, choca: bool) {
        let d = sub(b, a); let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt(); if l < 1e-4 { return; }
        let f = [d[0] / l, d[1] / l, d[2] / l]; let r0 = if f[1].abs() < 0.9 { [0.0, 1.0, 0.0] } else { [1.0, 0.0, 0.0] };
        let x = nrm(cruz(f, r0)); let y = cruz(x, f); let h = g / 2.0;
        let esq = |s: f32, t: f32, p: [f32; 3]| [p[0] + (x[0] * s + y[0] * t) * h, p[1] + (x[1] * s + y[1] * t) * h, p[2] + (x[2] * s + y[2] * t) * h];
        let m = mi(mat);
        for (s0, t0, s1, t1) in [(1.0f32, 1.0f32, -1.0f32, 1.0f32), (-1.0, 1.0, -1.0, -1.0), (-1.0, -1.0, 1.0, -1.0), (1.0, -1.0, 1.0, 1.0)] {
            self.quad(m, [esq(s0, t0, a), esq(s1, t1, a), esq(s1, t1, b), esq(s0, t0, b)], choca); }
    }
    /// un foco (un octaedro chico que brilla)
    fn foco(&mut self, mat: &str, c: [f32; 3], r: f32) {
        let m = mi(mat); let ps = [[r, 0.0, 0.0], [-r, 0.0, 0.0], [0.0, r, 0.0], [0.0, -r, 0.0], [0.0, 0.0, r], [0.0, 0.0, -r]];
        let vs: Vec<_> = ps.iter().map(|q| (mas(c, *q), nrm(*q), [0.5, 0.5])).collect();
        self.tris(m, c, &vs, &[2, 4, 0, 2, 1, 4, 2, 5, 1, 2, 0, 5, 3, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0], false);
    }
    /// una tira de luces colgando de `a` a `b` (la panza baja `caida`), de colores
    fn luces(&mut self, a: [f32; 3], b: [f32; 3], caida: f32, n: usize) {
        let cols = ["luz_calida", "luz_roja", "luz_verde", "luz_azul"];
        for k in 0..=n { let t = k as f32 / n as f32; let p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - caida * 4.0 * t * (1.0 - t), a[2] + (b[2] - a[2]) * t];
            self.foco(cols[k % 4], p, 0.13); }
    }
    /// banderines de colores colgando de `a` a `b`
    fn banderines(&mut self, a: [f32; 3], b: [f32; 3], caida: f32, n: usize) {
        let pap = ["regalo_r", "regalo_a", "regalo_v", "regalo_d"];
        let pt = |t: f32| [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - caida * 4.0 * t * (1.0 - t), a[2] + (b[2] - a[2]) * t];
        for k in 0..n { let (t0, t1) = (k as f32 / n as f32, (k as f32 + 0.8) / n as f32); let (p0, p1) = (pt(t0), pt(t1)); let mid = [(p0[0] + p1[0]) / 2.0, (p0[1] + p1[1]) / 2.0 - 0.55, (p0[2] + p1[2]) / 2.0];
            let n1 = nrm(cruz(sub(p1, p0), sub(mid, p0))); let n2 = [-n1[0], -n1[1], -n1[2]]; let m = mi(pap[k % 4]);
            self.tris(m, mid, &[(p0, n1, [0.0, 0.0]), (p1, n1, [1.0, 0.0]), (mid, n1, [0.5, 1.0]), (p0, n2, [0.0, 0.0]), (p1, n2, [1.0, 0.0]), (mid, n2, [0.5, 1.0])], &[0, 1, 2, 3, 5, 4], false); }
    }
    /// una corona navideña (un anillo de guirnalda parado, mirando hacia `giro`) con su moño rojo
    fn corona(&mut self, c: [f32; 3], giro: f32, r: f32) {
        let n = 10; let pt = |k: usize| { let a = k as f32 / n as f32 * TAU; mas(c, gy([a.cos() * r, a.sin() * r, 0.0], giro)) };
        for k in 0..n { self.viga("guirnalda", pt(k), pt(k + 1), r * 0.42, false); }
        for k in 0..n { if k % 2 == 0 { self.foco(if k % 4 == 0 { "luz_roja" } else { "luz_calida" }, mas(pt(k), gy([0.0, 0.0, r * 0.22], giro)), r * 0.1); } }
        let m = mas(c, gy([0.0, -r * 0.95, r * 0.15], giro)); self.esfera("regalo_r", mas(m, gy([r * 0.28, 0.0, 0.0], giro)), r * 0.2, 0.6, 6, false); self.esfera("regalo_r", mas(m, gy([-r * 0.28, 0.0, 0.0], giro)), r * 0.2, 0.6, 6, false);
    }
    /// un montículo de nieve (medio enterrado)
    fn monticulo(&mut self, c: [f32; 3], rx: f32, rz: f32, h: f32, giro: f32) {
        let m = mi("nieve"); let (segs, anillos) = (12usize, 4usize); let mut vs = vec![]; let mut ix = vec![];
        for i in 0..=anillos { let th = i as f32 / anillos as f32 * PI / 2.0; for k in 0..=segs { let ph = k as f32 / segs as f32 * TAU;
            let n = [th.sin() * ph.sin(), th.cos(), th.sin() * ph.cos()]; let q = gy([n[0] * rx, n[1] * h, n[2] * rz], giro);
            vs.push(([c[0] + q[0], c[1] + q[1] - h * 0.15, c[2] + q[2]], nrm(gy([n[0] / rx, n[1] / h, n[2] / rz], giro)), [q[0] / 6.0, q[2] / 6.0])); } }
        let fila = segs as u32 + 1;
        for i in 0..anillos as u32 { for k in 0..segs as u32 { let (a, b) = (i * fila + k, (i + 1) * fila + k); ix.extend_from_slice(&[a, b, b + 1, a, b + 1, a + 1]); } }
        self.tris(m, c, &vs, &ix, false);
    }
    /// un adorno gigante en el piso (la bola con su tapita y el aro)
    fn adorno(&mut self, c: [f32; 3], r: f32, mat: &str) {
        self.esfera(mat, [c[0], c[1] + r * 0.95, c[2]], r, 1.0, 14, true);
        self.cono("oro", [c[0], c[1] + r * 1.9, c[2]], r * 0.22, r * 0.22, r * 0.22, 10, true, false);
        let top = [c[0], c[1] + r * 2.2, c[2]]; for k in 0..6 { let (a0, a1) = (k as f32 / 6.0 * PI, (k + 1) as f32 / 6.0 * PI);
            self.viga("oro", [top[0] + a0.cos() * r * 0.15, top[1] + a0.sin() * r * 0.15, top[2]], [top[0] + a1.cos() * r * 0.15, top[1] + a1.sin() * r * 0.15, top[2]], r * 0.04, false); }
    }
    /// un puesto del mercado navideño: mostrador, postes de caramelo, techo nevado a dos aguas, guirnalda, luces y regalos
    fn puesto(&mut self, c: [f32; 3], giro: f32, k: usize) {
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro));
        self.caja("madera", "madera", v(0.0, 0.0, 0.8), 2.0, 1.1, 0.5, giro, true);
        self.caja("jengibre", "madera", v(0.0, 0.0, -0.9), 2.0, 2.6, 0.1, giro, true);
        for (x, z) in [(-1.9f32, 1.25f32), (1.9, 1.25), (-1.9, -0.9), (1.9, -0.9)] { self.cono("caramelo", v(x, 0.0, z), 0.09, 0.09, 2.7, 8, false, true); }
        let (y0, y1) = (2.7, 3.6); let m = mi("techo");
        self.quad(m, [v(-2.2, y0, 1.6), v(-2.2, y1, 0.17), v(2.2, y1, 0.17), v(2.2, y0, 1.6)], true);
        self.quad(m, [v(2.2, y0, -1.3), v(2.2, y1, 0.17), v(-2.2, y1, 0.17), v(-2.2, y0, -1.3)], true);
        for (z0, z1) in [(1.6f32, 0.17f32), (-1.3, 0.17)] { for x in [-2.2f32, 2.2] { let n = if x < 0.0 { [-1.0, 0.0, 0.0] } else { [1.0, 0.0, 0.0] }; let n = gy(n, giro);
            let ps = [v(x, y0, z0), v(x, y1, z1), v(x, y0, 0.17)]; let ix: [u32; 3] = if (x < 0.0) == (z0 > 0.0) { [0, 1, 2] } else { [0, 2, 1] };
            self.tris(mi("jengibre"), c, &[(ps[0], n, [0.0, 0.0]), (ps[1], n, [0.5, 1.0]), (ps[2], n, [1.0, 0.0])], &ix, false); } }
        self.viga("guirnalda", v(-2.2, y0 - 0.05, 1.6), v(2.2, y0 - 0.05, 1.6), 0.28, false);
        self.luces(v(-2.2, y0 - 0.15, 1.65), v(2.2, y0 - 0.15, 1.65), 0.35, 12);
        for j in 0..3 { self.regalo(v(-1.2 + j as f32 * 1.1, 1.1, 0.8), 0.45 + 0.1 * (j % 2) as f32, 0.4, giro + j as f32, k + j, false); }
    }
    /// un iglú de bloques de hielo con su entrada
    fn iglu(&mut self, c: [f32; 3], r: f32, giro: f32) {
        let m = mi("hielo_bloque"); let (segs, anillos) = (18usize, 7usize); let mut vs = vec![]; let mut ix = vec![];
        for i in 0..=anillos { let th = i as f32 / anillos as f32 * PI / 2.0; for k in 0..=segs { let ph = k as f32 / segs as f32 * TAU;
            let n = [th.sin() * ph.sin(), th.cos(), th.sin() * ph.cos()]; vs.push(([c[0] + n[0] * r, c[1] + n[1] * r * 0.85, c[2] + n[2] * r], n, [ph * r / 3.0, th * r / 3.0])); } }
        let fila = segs as u32 + 1;
        for i in 0..anillos as u32 { for k in 0..segs as u32 { let (a, b) = (i * fila + k, (i + 1) * fila + k); ix.extend_from_slice(&[a, b, b + 1, a, b + 1, a + 1]); } }
        self.tris(m, c, &vs, &ix, true);
        let e = mas(c, gy([0.0, 0.0, r * 1.05], giro)); self.caja("hielo_bloque", "nieve", e, 0.9, 1.5, 0.7, giro, true);
        self.caja("pvp", "pvp", mas(e, gy([0.0, 0.0, 0.71], giro)), 0.55, 1.15, 0.02, giro, false);
    }
    /// un arco de bastón de caramelo sobre un camino (`a` y `b`: las bases), con luces
    fn arco(&mut self, a: [f32; 3], b: [f32; 3], alto: f32) {
        let c = [(a[0] + b[0]) / 2.0, a[1], (a[2] + b[2]) / 2.0]; let r = ((b[0] - a[0]).powi(2) + (b[2] - a[2]).powi(2)).sqrt() / 2.0; let d = [(b[0] - a[0]) / (2.0 * r), 0.0, (b[2] - a[2]) / (2.0 * r)];
        for p in [a, b] { self.cono("caramelo", p, 0.22, 0.2, alto, 10, false, true); }
        let n = 12; let pt = |k: usize| { let t = k as f32 / n as f32 * PI; [c[0] - d[0] * r * t.cos(), c[1] + alto + r * 0.6 * t.sin(), c[2] - d[2] * r * t.cos()] };
        for k in 0..n { self.viga("caramelo", pt(k), pt(k + 1), 0.38, false); if k % 2 == 0 { self.foco(["luz_calida", "luz_roja", "luz_verde"][k / 2 % 3], [pt(k)[0], pt(k)[1] - 0.3, pt(k)[2]], 0.16); } }
        self.estrella([c[0], c[1] + alto + r * 0.6 + 0.9, c[2]], 0.6);
    }
    /// un copo de nieve de hielo sobre un pedestal de perla
    fn copo(&mut self, c: [f32; 3], r: f32, giro: f32) {
        self.cono("perla", c, 0.8, 0.6, 1.2, 12, true, true);
        let o = [c[0], c[1] + 1.2 + r, c[2]];
        for k in 0..6 { let a = k as f32 / 6.0 * TAU; let tip = mas(o, gy([a.cos() * r, a.sin() * r, 0.0], giro)); self.viga("hielo", o, tip, r * 0.09, false);
            for (f, l) in [(0.5f32, 0.35f32), (0.75, 0.22)] { let m = mas(o, gy([a.cos() * r * f, a.sin() * r * f, 0.0], giro));
                for s in [-1.0f32, 1.0] { let b = a + s * 0.8; self.viga("hielo", m, mas(m, gy([b.cos() * r * l, b.sin() * r * l, 0.0], giro)), r * 0.06, false); } } }
        self.esfera("aero", o, r * 0.14, 1.0, 8, false);
    }
    /// un trofeo dorado (base, pie, copa y manijas)
    fn trofeo(&mut self, c: [f32; 3], s: f32) {
        self.caja("perla", "perla", c, 0.35 * s, 0.25 * s, 0.35 * s, 0.0, true);
        self.cono("oro", [c[0], c[1] + 0.25 * s, c[2]], 0.08 * s, 0.06 * s, 0.4 * s, 10, false, false);
        self.cono("oro", [c[0], c[1] + 0.65 * s, c[2]], 0.12 * s, 0.38 * s, 0.6 * s, 14, true, false);
        for sx in [-1.0f32, 1.0] { let a = [c[0] + sx * 0.3 * s, c[1] + 1.15 * s, c[2]]; let b = [c[0] + sx * 0.52 * s, c[1] + 0.95 * s, c[2]]; let d = [c[0] + sx * 0.22 * s, c[1] + 0.75 * s, c[2]];
            self.viga("oro", a, b, 0.06 * s, false); self.viga("oro", b, d, 0.06 * s, false); }
    }
    /// un montón de regalos
    fn regalos(&mut self, c: [f32; 3], n: usize, sem: u32) {
        for k in 0..n { let a = hash(k as i32, 1, sem) * TAU; let r = hash(k as i32, 2, sem) * 1.6; let l = 0.5 + hash(k as i32, 3, sem) * 0.9;
            self.regalo([c[0] + a.sin() * r, c[1] + 0.02, c[2] + a.cos() * r], l, l * (0.6 + hash(k as i32, 4, sem) * 0.6), hash(k as i32, 5, sem) * TAU, (sem as usize + k) % 4, false); }
    }
    /// un abeto decorado (adornos y luces alrededor)
    fn abeto_decorado(&mut self, c: [f32; 3], alto: f32, sem: u32) {
        self.abeto(c, alto, 14, 6, true, sem);
        let r0 = alto * 0.34; let cols = ["luz_roja", "oro", "luz_azul", "regalo_r", "aero"];
        for k in 0..14 { let f = hash(k, 1, sem) * 0.7; let y = c[1] + alto * (0.15 + f); let r = r0 * (1.0 - f / 0.82 * 0.78) * 0.9; let a = hash(k, 2, sem) * TAU;
            self.esfera(cols[k as usize % 5], [c[0] + a.sin() * r, y, c[2] + a.cos() * r], alto * 0.035, 1.0, 6, false); }
        for k in 0..30 { let f = k as f32 / 30.0; let y = c[1] + alto * (0.12 + f * 0.72); let a = f * 5.0 * TAU; let r = r0 * (1.0 - f * 0.8) * 0.95;
            self.foco(["luz_calida", "luz_roja", "luz_verde", "luz_azul"][k % 4], [c[0] + a.sin() * r, y, c[2] + a.cos() * r], 0.12); }
        self.estrella([c[0], c[1] + alto * 1.04, c[2]], alto * 0.07);
    }
    /// una torre de luz de estadio
    fn torre_luz(&mut self, c: [f32; 3], alto: f32, luz: bool) {
        self.cono("cromo", c, 0.25, 0.18, alto, 10, false, true);
        self.caja("cromo", "cromo", [c[0], c[1] + alto, c[2]], 1.2, 0.9, 0.3, 0.0, false);
        for k in 0..4 { self.foco("luz_calida", [c[0] - 0.8 + k as f32 * 0.53, c[1] + alto + 0.45, c[2] + 0.32], 0.22); }
        if luz { self.luz([c[0], c[1] + alto, c[2]], 40.0, [1.6, 1.5, 1.3]); }
    }
    /// un barril
    fn barril(&mut self, c: [f32; 3], s: f32) {
        self.cono("madera", c, 0.45 * s, 0.45 * s, 1.1 * s, 12, true, true);
        for y in [0.15f32, 0.95] { self.cono("cromo", [c[0], c[1] + y * s, c[2]], 0.47 * s, 0.47 * s, 0.07 * s, 12, false, false); }
    }
    /// una cerca blanca (de piquetes) de `a` a `b`
    fn cerca(&mut self, a: [f32; 3], b: [f32; 3]) {
        let d = sub(b, a); let l = (d[0] * d[0] + d[2] * d[2]).sqrt(); let n = (l / 0.6) as usize;
        for k in 0..=n { let t = k as f32 / n.max(1) as f32; let p = [a[0] + d[0] * t, a[1], a[2] + d[2] * t]; self.viga("blanco", p, [p[0], p[1] + 1.0, p[2]], 0.1, false); }
        for y in [0.35f32, 0.75] { self.viga("blanco", [a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.07, true); }
    }
}

/// la decoración de todo: el muro, los caminos, el mercado, adornos, montículos, iglúes, copos, regalos y abetos
/// decorados; y en cada zona lo suyo
fn decorar(o: &mut Obra) {
    let pl = 36.0f32;
    let en_portal = |a: f32| ZONAS.iter().any(|z| { let d = ((a - z.1 + 540.0) % 360.0) - 180.0; d.abs() < 6.5 });
    // —— el muro: guirnalda arriba, coronas y luces colgando hacia adentro ——
    let mut a = 0.0f32;
    while a < 360.0 { let a1 = a + 7.5;
        if !en_portal(a + 3.75) && !en_portal(a) && !en_portal(a1) {
            let (r0, r1) = (a.to_radians(), a1.to_radians());
            let p0 = [r0.sin() * (R_HUB - 0.2), 5.15, r0.cos() * (R_HUB - 0.2)]; let p1 = [r1.sin() * (R_HUB - 0.2), 5.15, r1.cos() * (R_HUB - 0.2)];
            o.viga("guirnalda", p0, p1, 0.55, false);
            o.luces([r0.sin() * (R_HUB - 1.2), 4.6, r0.cos() * (R_HUB - 1.2)], [r1.sin() * (R_HUB - 1.2), 4.6, r1.cos() * (R_HUB - 1.2)], 0.9, 9);
            if (a / 7.5) as i32 % 2 == 0 { let m = (a + 3.75f32).to_radians(); o.corona([m.sin() * (R_HUB - 1.0), 2.9, m.cos() * (R_HUB - 1.0)], m + PI, 0.75); }
        }
        a = a1; }
    // —— los caminos: arcos de caramelo, luces de lado a lado y banderines ——
    for z in 0..5 {
        for v in [55.0f32, 78.0, 98.0] { o.arco(zona_a_mundo(z, -6.5, v, 0.0), zona_a_mundo(z, 6.5, v, 0.0), 4.2); }
        let mut v = pl + 8.0; let mut k = 0;
        while v + 14.0 < R_HUB - 6.0 { o.luces(zona_a_mundo(z, -5.5, v, 4.45), zona_a_mundo(z, 5.5, v, 4.45), 0.9, 12);
            for s in [-1.0f32, 1.0] { o.banderines(zona_a_mundo(z, s * 5.5, v, 4.0), zona_a_mundo(z, s * 5.5, v + 14.0, 4.0), 0.8, 8); }
            v += 14.0; k += 1; }
        let _ = k;
    }
    // —— el mercado: 10 puestos alrededor de la plaza, entre los caminos ——
    for z in 0..5 { for s in [-1.0f32, 1.0] { let a = (ZONAS[z].1 + 36.0 + s * 14.0).to_radians(); let r = pl + 9.0;
        o.puesto([a.sin() * r, 0.03, a.cos() * r], a + PI, z * 2 + if s > 0.0 { 1 } else { 0 }); } }
    // —— abetos decorados alrededor de la plaza ——
    for j in 0..10 { let a = (j as f32 * 36.0 + 18.0).to_radians(); let r = pl + 17.0; o.abeto_decorado([a.sin() * r, 0.0, a.cos() * r], 8.0 + hash(j, 1, 90) * 3.0, j as u32 + 7); }
    // —— adornos gigantes, montículos, iglúes, copos de hielo y montones de regalos (fuera de los caminos) ——
    let libre = |p: [f32; 3], m: f32| -> bool { let r = (p[0] * p[0] + p[2] * p[2]).sqrt(); if r < pl + 3.0 + m || r > R_HUB - 4.0 - m { return false; }
        if ((p[0] - LOGO_P[0]).powi(2) + (p[2] - LOGO_P[2]).powi(2)).sqrt() < 17.0 + m { return false; }
        (0..5).all(|z| { let (u, v) = mundo_a_zona(z, p); !(u.abs() < 8.0 + m && v > 0.0) }) };
    let mut k = 0; let mut n = 0;
    let mats_adorno = ["regalo_r", "oro", "aero", "perla", "regalo_a", "luz_roja"];
    while n < 18 && k < 3000 { let a = hash(k, 1, 91) * TAU; let r = pl + 20.0 + hash(k, 2, 91) * 50.0; let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 3.0) { o.adorno(p, 1.0 + hash(k, 3, 91) * 1.2, mats_adorno[n % 6]); n += 1; } k += 1; }
    n = 0; while n < 80 && k < 9000 { let a = hash(k, 1, 92) * TAU; let r = pl + 6.0 + hash(k, 2, 92) * (R_HUB - pl - 8.0); let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 1.0) { o.monticulo(p, 2.0 + hash(k, 3, 92) * 4.0, 1.5 + hash(k, 4, 92) * 3.0, 0.6 + hash(k, 5, 92) * 1.2, hash(k, 6, 92) * TAU); n += 1; } k += 1; }
    for j in 0..5 { let a = (j as f32 * 72.0 + 36.0 + 14.0).to_radians(); let r = 86.0; o.iglu([a.sin() * r, 0.0, a.cos() * r], 3.6, a + PI); }
    for j in 0..5 { let a = (j as f32 * 72.0 + 36.0 - 16.0).to_radians(); let r = 70.0; o.copo([a.sin() * r, 0.0, a.cos() * r], 2.2, a); }
    n = 0; while n < 16 && k < 12000 { let a = hash(k, 1, 93) * TAU; let r = pl + 8.0 + hash(k, 2, 93) * 55.0; let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 2.0) { o.regalos(p, 5 + (k % 4) as usize, k as u32); n += 1; } k += 1; }
    for j in 0..6 { let a = (j as f32 * 60.0 + 10.0).to_radians(); let r = pl + 26.0; if libre([a.sin() * r, 0.0, a.cos() * r], 1.0) { o.muneco([a.sin() * r, 0.0, a.cos() * r], 1.1, a + PI); } }
    // —— el bosque de afuera, más tupido ——
    let fuera = |p: [f32; 3]| -> bool { (0..5).all(|z| { let (u, v) = mundo_a_zona(z, p); !(u.abs() < ZONAS[z].4 + 10.0 && v > R_HUB - 5.0 && v < ZONAS[z].3 + 10.0) && !(u.abs() < 10.0 && v > 0.0 && v < ZONAS[z].2 + 5.0) }) };
    n = 0; while n < 160 && k < 30000 { let a = hash(k, 1, 94) * TAU; let r = R_HUB + 8.0 + hash(k, 2, 94) * 360.0; let p = [a.sin() * r, 0.0, a.cos() * r];
        if fuera(p) { o.abeto(p, 10.0 + hash(k, 3, 94) * 12.0, 8, 4, false, k as u32); if hash(k, 4, 94) < 0.3 { o.monticulo(mas(p, [3.0, 0.0, 2.0]), 4.0, 3.0, 1.2, 0.0); } n += 1; } k += 1; }

    // —— zona 1 (servers): arcos de luces sobre el camino que sube, banderines, regalos arriba ——
    let z = 0; let mut v = 146.0f32;
    while v < 212.0 { let y = 20.0 * (v - 140.0) / 75.0; o.arco(zona_a_mundo(z, -3.4, v, y), zona_a_mundo(z, 3.4, v, y), 3.4); v += 11.0; }
    for s in [-1.0f32, 1.0] { o.banderines(zona_a_mundo(z, s * 11.5, 140.0, 6.0), zona_a_mundo(z, s * 11.5, 215.0, 26.0), 1.2, 30); }
    for (u, v) in [(-17.0f32, 222.0f32), (17.0, 222.0), (-17.0, 250.0), (17.0, 250.0)] { o.regalos(zona_a_mundo(z, u, v, 20.0), 6, (u.abs() + v) as u32); }
    for (u, v) in [(-19.0f32, 236.0f32), (19.0, 236.0)] { o.abeto_decorado(zona_a_mundo(z, u, v, 20.0), 7.0, (v as u32) + 3); }
    // —— zona 2 (deportes): torres de luz, banderines, adornos y abetos en el borde ——
    let z = 1; let (_, _, v0, v1, hw) = ZONAS[z]; let vm = (v0 + v1) / 2.0;
    for (cu, dv) in [(-42.0f32, -36.0f32), (42.0, -36.0), (-42.0, 36.0), (42.0, 36.0)] { for (su, sv) in [(-1.0f32, -1.0f32), (1.0, -1.0), (-1.0, 1.0), (1.0, 1.0)] {
        o.torre_luz(zona_a_mundo(z, cu + su * 34.0, vm + dv + sv * 30.0, 0.0), 12.0, su > 0.0 && sv > 0.0); } }
    for s in [-1.0f32, 1.0] { o.banderines(zona_a_mundo(z, -hw + 2.0, vm + s * 3.5, 5.5), zona_a_mundo(z, hw - 2.0, vm + s * 3.5, 5.5), 1.6, 40); }
    for (u, dv) in [(-8.0f32, -8.0f32), (8.0, 8.0), (8.0, -8.0), (-8.0, 8.0)] { o.adorno(zona_a_mundo(z, u, vm + dv, 0.05), 1.3, mats_adorno[(u.abs() as usize + 3) % 6]); }
    let mut u = -hw + 6.0; while u < hw - 5.0 { o.abeto(zona_a_mundo(z, u, v1 - 4.0, 0.0), 7.0, 12, 5, true, u as u32 + 40); u += 12.0; }
    // —— zona 3 (social): fuente congelada, mercado, iglú, abetos decorados, faroles, regalos y la cerca de los juegos ——
    let z = 2;
    let f = zona_a_mundo(z, 0.0, 302.0, 0.0); o.cono("perla", f, 6.0, 6.2, 0.9, 28, true, true); o.cono("hielo", [f[0], f[1] + 0.9, f[2]], 5.6, 5.6, 0.02, 28, true, false);
    o.cono("perla", f, 1.0, 0.7, 3.2, 14, true, true); o.cono("aero", [f[0], f[1] + 3.2, f[2]], 2.2, 0.4, 0.8, 14, true, false); o.copo([f[0], f[1] + 3.6, f[2]], 1.4, 0.0);
    for (j, (u, v)) in [(-12.0f32, 250.0f32), (12.0, 250.0), (-12.0, 280.0), (12.0, 280.0)].iter().enumerate() { o.puesto(zona_a_mundo(z, *u, *v, 0.05), ZONAS[z].1.to_radians() + if *u < 0.0 { PI / 2.0 } else { -PI / 2.0 }, j); }
    o.iglu(zona_a_mundo(z, 30.0, 330.0, 0.0), 4.0, 0.0);
    for (j, (u, v)) in [(-30.0f32, 200.0f32), (30.0, 200.0), (-25.0, 360.0), (25.0, 360.0), (-100.0, 260.0), (100.0, 260.0)].iter().enumerate() { o.abeto_decorado(zona_a_mundo(z, *u, *v, 0.0), 9.0, j as u32 + 60); }
    let mut v = 185.0; while v < 405.0 { for s in [-1.0f32, 1.0] { o.farol(zona_a_mundo(z, s * 6.0, v, 0.0), false); } v += 18.0; }
    for (u, v) in [(-40.0f32, 262.0f32), (40.0, 262.0), (-40.0, 345.0), (40.0, 345.0)] { o.regalos(zona_a_mundo(z, u, v, 0.05), 6, (u.abs() + v) as u32); }
    o.cerca(zona_a_mundo(z, -95.0, 282.0, 0.05), zona_a_mundo(z, -45.0, 282.0, 0.05)); o.cerca(zona_a_mundo(z, -95.0, 282.0, 0.05), zona_a_mundo(z, -95.0, 318.0, 0.05));
    for k in 0..40 { let (u, v) = (-110.0 + hash(k, 1, 95) * 220.0, 180.0 + hash(k, 2, 95) * 230.0); let p = zona_a_mundo(z, u, v, 0.0);
        let (pu, pv) = mundo_a_zona(z, p); let lejos_de = |cu: f32, cv: f32, hu: f32, hv: f32| (pu - cu).abs() > hu || (pv - cv).abs() > hv;
        if pu.abs() > 9.0 && lejos_de(-62.0, 222.0, 24.0, 30.0) && lejos_de(62.0, 222.0, 20.0, 18.0) && lejos_de(92.0, 222.0, 16.0, 16.0) && lejos_de(0.0, 385.0, 42.0, 26.0) && lejos_de(-70.0, 310.0, 30.0, 26.0) && lejos_de(0.0, 302.0, 10.0, 10.0) && (pv - 265.0).abs() > 5.0 && (pv - 343.0).abs() > 5.0 {
            o.monticulo(p, 2.5, 2.0, 0.8, hash(k, 3, 95)); } }
    // —— zona 4 (PvP): barriles, cajas, bolsas de arena y contenedores ——
    let z = 3; let (_, _, v0, v1, hw) = ZONAS[z];
    for k in 0..22 { let (u, v) = (-hw + 6.0 + hash(k, 1, 96) * (2.0 * hw - 12.0), v0 + 15.0 + hash(k, 2, 96) * (v1 - v0 - 25.0)); o.barril(zona_a_mundo(z, u, v, 0.03), 1.0 + hash(k, 3, 96) * 0.3); }
    for k in 0..16 { let (u, v) = (-hw + 6.0 + hash(k, 1, 97) * (2.0 * hw - 12.0), v0 + 15.0 + hash(k, 2, 97) * (v1 - v0 - 25.0)); let l = 0.8 + hash(k, 3, 97) * 0.6;
        o.caja_zona(z, "madera", "madera", u, v, 0.03, l, l * 1.6, l, true); o.caja_zona(z, "madera", "madera", u + 0.2, v + 0.1, 0.03 + l * 1.6, l * 0.7, l * 1.2, l * 0.7, true); }
    for k in 0..6 { let (u, v) = (-50.0 + k as f32 * 20.0, v0 + 60.0 + (k % 2) as f32 * 50.0); for j in 0..5 { for f in 0..2 {
        let p = zona_a_mundo(z, u - 2.4 + j as f32 * 1.2 + f as f32 * 0.6, v, 0.03 + f as f32 * 0.45); o.esfera("tronco", [p[0], p[1] + 0.25, p[2]], 0.65, 0.45, 8, true); } } }
    for (u, v, m) in [(-55.0f32, v1 - 45.0, "regalo_a"), (55.0, v1 - 45.0, "regalo_r"), (0.0, v0 + 60.0, "regalo_v"), (-20.0, v1 - 15.0, "regalo_d")] { o.caja_zona(z, m, "cromo", u, v, 0.03, 1.3, 2.6, 6.0, true); }
    // —— zona 5 (trofeos): trofeos en pedestales, banderines, coronas y abetos ——
    let z = 4; let (_, _, v0, v1, hw) = ZONAS[z];
    o.trofeo(zona_a_mundo(z, 0.0, v1 - 14.0, 1.5), 1.6); o.trofeo(zona_a_mundo(z, -3.2, v1 - 14.0, 1.0), 1.2); o.trofeo(zona_a_mundo(z, 3.2, v1 - 14.0, 0.6), 1.0);
    for k in 0..6 { let v = v0 + 10.0 + k as f32 * 8.0; for s in [-1.0f32, 1.0] { o.caja_zona(z, "perla", "perla", s * (hw - 5.0), v, 0.03, 0.6, 1.0, 0.6, true); o.trofeo(zona_a_mundo(z, s * (hw - 5.0), v, 1.03), 0.8); } }
    for k in 0..5 { let v = v0 + 6.0 + k as f32 * 11.0; o.banderines(zona_a_mundo(z, -hw + 1.0, v, 8.5), zona_a_mundo(z, hw - 1.0, v, 8.5), 1.2, 16); }
    for k in 0..4 { let v = v0 + 8.0 + k as f32 * 14.0; for s in [-1.0f32, 1.0] { let p = zona_a_mundo(z, s * (hw - 0.8), v, 6.5); o.corona(p, ZONAS[z].1.to_radians() - s * PI / 2.0, 0.8); } }
    for (u, v) in [(-hw + 4.0, v1 - 4.0), (hw - 4.0, v1 - 4.0)] { o.abeto_decorado(zona_a_mundo(z, u, v, 0.03), 6.5, (v as u32) + 77); }
    o.piso_zona(z, "regalo_d", -2.0, 2.0, v0, v1 - 16.0, 0.05);
}

/// dónde está el logo gigante (entre el camino de los servers y el de los deportes, mirando al árbol)
const LOGO_A: f32 = 36.0 * PI / 180.0;
const LOGO_P: [f32; 3] = [92.0 * 0.587_785_25, 0.0, 92.0 * 0.809_017];

/// los modelos 3D generados y los logos: el trineo de Papá Noel con sus renos junto al árbol, cascanueces gigantes en
/// cada portal, faroles alrededor de la plaza, pingüinos y osos en los iglúes, hombres de jengibre en el mercado
fn decorar_modelos(o: &mut Obra) {
    let pl = 36.0f32;
    // —— el logo gigante de JXM; y otro arriba de la colina de los servers ——
    o.logo(LOGO_P, 22.0, LOGO_A + PI);
    let a0 = ZONAS[0].1.to_radians(); o.logo(zona_a_mundo(0, 0.0, 251.0, 20.0), 12.0, a0 + PI);
    // —— el trineo con 4 renos y Papá Noel (entre dos S, de costado al árbol) ——
    let a = PI; let r = 31.0; let c = [a.sin() * r, 0.03, a.cos() * r]; let g = a + PI / 2.0;
    let ad = gy([0.0, 0.0, 1.0], g); let lado = gy([1.0, 0.0, 0.0], g);
    o.modelo("trineo", c, 2.1, g, true);
    for (f, k) in [(4.6f32, 0usize), (7.4, 1)] { for s in [-1.0f32, 1.0] {
        o.modelo("reno", [c[0] + ad[0] * f + lado[0] * s * 0.95, 0.03, c[2] + ad[2] * f + lado[2] * s * 0.95], 1.9 + 0.1 * k as f32, g, true); } }
    for k in 0..12 { let t = k as f32 / 11.0; let f = 1.8 + t * 5.6; o.foco(["luz_calida", "luz_roja"][k % 2], [c[0] + ad[0] * f, 1.15 + 0.15 * (t * PI).sin(), c[2] + ad[2] * f], 0.1); }
    let pn = [c[0] - lado[0] * 2.6 - ad[0] * 0.5, 0.03, c[2] - lado[2] * 2.6 - ad[2] * 0.5]; o.modelo("noel", pn, 2.1, (-pn[0]).atan2(-pn[2]) + PI, true);
    o.regalos([c[0] + lado[0] * 2.8, 0.03, c[2] + lado[2] * 2.8], 6, 501);
    // —— cascanueces gigantes de guardia en cada portal ——
    for z in 0..5 { let az = ZONAS[z].1.to_radians(); for s in [-1.0f32, 1.0] {
        let p = zona_a_mundo(z, s * 8.6, R_HUB - 4.5, 0.0); o.caja("perla", "oro", p, 1.0, 0.6, 1.0, az, true);
        o.modelo("cascanueces", [p[0], 0.6, p[2]], 4.4, az + PI, false); o.choque_caja(p, 0.8, 5.0, 0.8, az); } }
    // —— faroles victorianos alrededor de la plaza (fuera de los caminos) ——
    let mut j = 0; for k in 0..12 { let ad = k as f32 * 30.0 + 15.0; if ZONAS.iter().any(|z| { let d = ((ad - z.1 + 540.0) % 360.0) - 180.0; d.abs() < 8.0 }) { continue; }
        let a = ad.to_radians(); let p = [a.sin() * (pl + 5.6), 0.03, a.cos() * (pl + 5.6)]; o.modelo("farol_v", p, 4.6, a + PI, true);
        if j % 2 == 0 { o.luz([p[0], 4.3, p[2]], 14.0, [1.5, 1.15, 0.6]); } j += 1; }
    // —— pingüinos y osos polares en los iglúes; y una ronda de pingüinos en el hielo ——
    for j in 0..5 { let a = (j as f32 * 72.0 + 36.0 + 14.0).to_radians(); let ci = [a.sin() * 86.0, 0.0, a.cos() * 86.0];
        let fr = gy([0.0, 0.0, 1.0], a + PI); let ld = gy([1.0, 0.0, 0.0], a + PI);
        for (u, f) in [(-1.6f32, 6.0f32), (1.3, 6.6)] { let p = [ci[0] + fr[0] * f + ld[0] * u, 0.0, ci[2] + fr[2] * f + ld[2] * u]; o.modelo("pinguino", p, 0.95 + 0.1 * u.abs(), a + PI + u * 0.3, true); }
        if j % 2 == 0 || j == 3 { let p = [ci[0] + ld[0] * 6.2, 0.0, ci[2] + ld[2] * 6.2]; o.modelo("oso", p, 1.6, a + PI * 0.6, true); } }
    let ap = 90.0f32.to_radians(); let cp = [ap.sin() * 30.0, 0.03, ap.cos() * 30.0];
    for k in 0..4 { let b = k as f32 / 4.0 * TAU; let p = [cp[0] + b.sin() * 1.7, 0.03, cp[2] + b.cos() * 1.7]; o.modelo("pinguino", p, 0.85 + 0.08 * k as f32, b + PI, true); }
    o.adorno([cp[0], 0.03, cp[2]], 0.6, "regalo_a");
    // —— hombres de jengibre en el mercado (uno por puesto, al costado) ——
    for z in 0..5 { for s in [-1.0f32, 1.0] { let a = (ZONAS[z].1 + 36.0 + s * 14.0).to_radians(); let r = pl + 9.0;
        let c = [a.sin() * r, 0.03, a.cos() * r]; let ld = gy([1.0, 0.0, 0.0], a + PI); let fr = gy([0.0, 0.0, 1.0], a + PI);
        let p = [c[0] + ld[0] * 2.9 * s + fr[0] * 1.6, 0.03, c[2] + ld[2] * 2.9 * s + fr[2] * 1.6]; o.modelo("galleta", p, 1.7, a + PI, true); } }
    // —— renos sueltos entre los árboles ——
    for (ad, r) in [(118.0f32, 78.0f32), (262.0, 74.0)] { let a = ad.to_radians(); o.modelo("reno", [a.sin() * r, 0.0, a.cos() * r], 2.0, a + 1.2, true); }
}
