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

#[path = "lobby_mapa/pvp.rs"] pub mod pvp;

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
/// la imagen de la pantalla del cine (donde se ve el video de YouTube, como las pantallas de video del juego): las 4 esquinas
/// —abajo, abajo, arriba, arriba; con la normal hacia las butacas— y el centro, apenas delante de la tela
/// (u, v) del cilindro verde de «Poner video» en la sala del cine (zona 2, abajo, al costado del escenario)
pub const PILAR_VIDEO: (f32, f32) = (-93.2, 205.8);
pub fn pantalla_cine() -> ([[f32; 3]; 4], [f32; 3]) {
    let (u, vm, y0, y1, hw) = (-95.46f32, 222.0f32, -8.8f32, -2.2f32, 12.5f32);
    let mut e = [zona_a_mundo(2, u, vm + hw, y0), zona_a_mundo(2, u, vm - hw, y0), zona_a_mundo(2, u, vm - hw, y1), zona_a_mundo(2, u, vm + hw, y1)];
    let r = |a: [f32; 3], b: [f32; 3]| [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    let (a, b) = (r(e[1], e[0]), r(e[3], e[0])); let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let hacia = r(zona_a_mundo(2, -70.0, vm, y0), zona_a_mundo(2, u, vm, y0));
    if n[0] * hacia[0] + n[1] * hacia[1] + n[2] * hacia[2] < 0.0 { e = [e[1], e[0], e[3], e[2]]; }
    (e, zona_a_mundo(2, u, vm, (y0 + y1) / 2.0))
}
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
const MATS: [MatDef; 123] = [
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
    MatDef { n: "nieve2", lado: 512, tam: 5.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "nieve_pisada", lado: 512, tam: 5.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pasto_nevado", lado: 512, tam: 5.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "adoquin_azul", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "hielo_patinaje", lado: 512, tam: 5.0, rugoso: 0.3, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "vidrio_aero", lado: 512, tam: 3.0, rugoso: 0.3, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "troncos", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "yeso", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "ladrillo_rojo", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "piedra", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "madera_roja", lado: 512, tam: 2.5, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "madera_blanca", lado: 512, tam: 2.5, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "techo_verde", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "techo_azul", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "techo_madera", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "hormigon", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "bolsas", lado: 512, tam: 2.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "contenedor", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pizarron", lado: 512, tam: 0.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "tela_carpa", lado: 512, tam: 2.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "vitral", lado: 512, tam: 0.0, rugoso: 0.3, metal: 0.0, em: [0.25, 0.2, 0.1], alfa: 1.0 },
    MatDef { n: "terciopelo", lado: 512, tam: 2.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "cristal_hielo", lado: 512, tam: 3.0, rugoso: 0.3, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "oro_orn", lado: 512, tam: 2.0, rugoso: 0.3, metal: 0.9, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "cromo2", lado: 512, tam: 2.0, rugoso: 0.3, metal: 0.9, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "galleta_glas", lado: 512, tam: 2.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "baldosa_estrella", lado: 512, tam: 4.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "tierra_nevada", lado: 512, tam: 5.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "nieve_azulada", lado: 512, tam: 6.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "parquet", lado: 512, tam: 3.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "rama", lado: 512, tam: 0.0, rugoso: 0.85, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "corteza", lado: 512, tam: 2.5, rugoso: 0.9, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "bola_roja", lado: 64, tam: 0.0, rugoso: 0.12, metal: 0.5, em: [0.06, 0.0, 0.0], alfa: 1.0 },
    MatDef { n: "bola_azul", lado: 64, tam: 0.0, rugoso: 0.12, metal: 0.5, em: [0.0, 0.03, 0.08], alfa: 1.0 },
    MatDef { n: "bola_plata", lado: 64, tam: 0.0, rugoso: 0.08, metal: 0.9, em: [0.02; 3], alfa: 1.0 },
    MatDef { n: "portal_brillo", lado: 256, tam: 0.0, rugoso: 0.1, metal: 0.0, em: [0.35, 0.85, 1.3], alfa: 0.62 },
    MatDef { n: "hierba", lado: 128, tam: 0.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "vidrio_calido", lado: 64, tam: 0.0, rugoso: 0.1, metal: 0.0, em: [0.9, 0.55, 0.2], alfa: 1.0 },
    MatDef { n: "hielo_bloque", lado: 256, tam: 5.0, rugoso: 0.1, metal: 0.0, em: [0.02, 0.06, 0.1], alfa: 1.0 },
    // (la isla de los JBuddys: arena, el mar, la goma eva del campo, plástico de juguete, palmeras, nubes y pelotas)
    MatDef { n: "arena", lado: 256, tam: 5.0, rugoso: 0.92, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "mar", lado: 16, tam: 12.0, rugoso: 0.05, metal: 0.0, em: [0.0; 3], alfa: 0.72 },
    MatDef { n: "goma_eva", lado: 256, tam: 4.0, rugoso: 0.7, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pl_rojo", lado: 64, tam: 2.0, rugoso: 0.32, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pl_naranja", lado: 64, tam: 2.0, rugoso: 0.32, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pl_amarillo", lado: 64, tam: 2.0, rugoso: 0.32, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pl_verde", lado: 64, tam: 2.0, rugoso: 0.32, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pl_azul", lado: 64, tam: 2.0, rugoso: 0.32, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pl_lila", lado: 64, tam: 2.0, rugoso: 0.32, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "pl_rosa", lado: 64, tam: 2.0, rugoso: 0.32, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_crema", lado: 64, tam: 2.0, rugoso: 0.85, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_turquesa", lado: 64, tam: 2.0, rugoso: 0.5, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_turq_osc", lado: 64, tam: 2.0, rugoso: 0.5, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_naranja", lado: 64, tam: 2.0, rugoso: 0.55, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_naranja_osc", lado: 64, tam: 2.0, rugoso: 0.55, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_marco", lado: 64, tam: 2.0, rugoso: 0.6, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_marino", lado: 64, tam: 2.0, rugoso: 0.6, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_metal", lado: 64, tam: 2.0, rugoso: 0.35, metal: 0.5, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_silla", lado: 64, tam: 2.0, rugoso: 0.35, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_terracota", lado: 64, tam: 2.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_celeste", lado: 64, tam: 2.0, rugoso: 0.08, metal: 0.2, em: [0.06, 0.1, 0.14], alfa: 1.0 },
    MatDef { n: "es_amarillo", lado: 64, tam: 2.0, rugoso: 0.35, metal: 0.15, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_rojo", lado: 64, tam: 2.0, rugoso: 0.35, metal: 0.15, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_azul", lado: 64, tam: 2.0, rugoso: 0.35, metal: 0.15, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_hoja", lado: 64, tam: 2.0, rugoso: 0.6, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_puerta", lado: 128, tam: 2.0, rugoso: 0.6, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_corcho", lado: 128, tam: 1.0, rugoso: 0.95, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_damero", lado: 256, tam: 1.2, rugoso: 0.15, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_cielorraso", lado: 256, tam: 1.2, rugoso: 0.9, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_parquet", lado: 256, tam: 3.0, rugoso: 0.45, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_pizarra", lado: 512, tam: 0.0, rugoso: 0.9, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "es_atardecer", lado: 256, tam: 0.0, rugoso: 0.1, metal: 0.0, em: [0.3, 0.2, 0.12], alfa: 1.0 },
    MatDef { n: "palma", lado: 128, tam: 1.2, rugoso: 0.9, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "hoja_palma", lado: 256, tam: 0.0, rugoso: 0.7, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "nube", lado: 64, tam: 0.0, rugoso: 1.0, metal: 0.0, em: [0.22, 0.23, 0.25], alfa: 1.0 },
    MatDef { n: "pelota", lado: 128, tam: 0.0, rugoso: 0.3, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "nube_piso", lado: 256, tam: 8.0, rugoso: 0.95, metal: 0.0, em: [0.06, 0.06, 0.08], alfa: 1.0 },
    MatDef { n: "luna", lado: 128, tam: 0.0, rugoso: 1.0, metal: 0.0, em: [1.1, 1.05, 0.8], alfa: 1.0 },
    MatDef { n: "estrella_em", lado: 16, tam: 1.0, rugoso: 0.5, metal: 0.0, em: [1.8, 1.45, 0.45], alfa: 1.0 },
    MatDef { n: "pista_arcoiris", lado: 128, tam: 0.0, rugoso: 0.4, metal: 0.0, em: [0.05, 0.05, 0.05], alfa: 1.0 },
    MatDef { n: "papel", lado: 256, tam: 4.0, rugoso: 0.9, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "red_malla", lado: 128, tam: 1.0, rugoso: 0.8, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    // (los cuadros de la casa de arte y los afiches del cine: un atlas de 4 × 4 pintado por herramientas/cuadros.py)
    MatDef { n: "cuadros", lado: 1024, tam: 0.0, rugoso: 0.55, metal: 0.0, em: [0.05, 0.05, 0.05], alfa: 1.0 },
    MatDef { n: "salpicado", lado: 512, tam: 5.0, rugoso: 0.85, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "alambrado", lado: 128, tam: 1.5, rugoso: 0.45, metal: 0.6, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "rg_estrellas", lado: 256, tam: 2.4, rugoso: 0.42, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "rg_rayas", lado: 256, tam: 2.4, rugoso: 0.42, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "rg_lunares", lado: 256, tam: 2.4, rugoso: 0.42, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
    MatDef { n: "rg_confeti", lado: 256, tam: 2.4, rugoso: 0.42, metal: 0.0, em: [0.0; 3], alfa: 1.0 },
];
fn mi(n: &str) -> u32 { MATS.iter().position(|m| m.n == n).or_else(|| TERR.iter().position(|t| t.0 == n).map(|j| MAT_TERR + j)).unwrap_or(0) as u32 }

// ---------------- los modelos 3D generados (Higgsfield/Tripo → herramientas/lobby_modelos.py) ----------------
const MODELOS: [(&str, &[u8]); 22] = [
    ("cisne_hielo", include_bytes!("../activos/lobby/m_cisne_hielo.bin")),
    ("reno_luces", include_bytes!("../activos/lobby/m_reno_luces.bin")),
    ("soldado_juguete", include_bytes!("../activos/lobby/m_soldado_juguete.bin")),
    ("caballo_mecedora", include_bytes!("../activos/lobby/m_caballo_mecedora.bin")),
    ("oso_peluche", include_bytes!("../activos/lobby/m_oso_peluche.bin")),
    ("campana", include_bytes!("../activos/lobby/m_campana.bin")),
    ("torre_regalos", include_bytes!("../activos/lobby/m_torre_regalos.bin")),

    ("reno", include_bytes!("../activos/lobby/m_reno.bin")),
    ("trineo", include_bytes!("../activos/lobby/m_trineo.bin")),
    ("cascanueces", include_bytes!("../activos/lobby/m_cascanueces.bin")),
    ("galleta", include_bytes!("../activos/lobby/m_galleta.bin")),
    ("oso", include_bytes!("../activos/lobby/m_oso.bin")),
    ("pinguino", include_bytes!("../activos/lobby/m_pinguino.bin")),
    ("noel", include_bytes!("../activos/lobby/m_noel.bin")),
    ("farol_v", include_bytes!("../activos/lobby/m_farol_v.bin")),
    ("arbol", include_bytes!("../activos/lobby/m_arbol.bin")),
    ("carrusel", include_bytes!("../activos/lobby/m_carrusel.bin")),
    ("muneco", include_bytes!("../activos/lobby/m_muneco.bin")),
    ("tren", include_bytes!("../activos/lobby/m_tren.bin")),
    ("aro", include_bytes!("../activos/lobby/m_aro.bin")),
    ("bateria", include_bytes!("../activos/lobby/m_bateria.bin")),
    ("trofeo", include_bytes!("../activos/lobby/m_trofeo.bin")),
];
/// el logo de JXM (el del menú) y su tamaño
const LOGO: &[u8] = include_bytes!("../activos/logo_jxm_nuevo.webp");
const LOGO_WH: (f32, f32) = (624.0, 247.0);
/// el lado del mundo (de -TL a TL): el terreno y el mapa de mezcla de los suelos van en UV del mundo entero
const TL: f32 = 800.0;
fn uvg(p: [f32; 3]) -> [f32; 2] { [(p[0] + TL) / (2.0 * TL), (p[2] + TL) / (2.0 * TL)] }
/// los suelos de tres capas (para que no se note la repetición): el nombre y las tres texturas de MATS con cuántos metros
/// mide cada una; cuánto de cada una lo dice el mapa de mezcla (uno solo para todo el lobby)
const TERR: [(&str, [(&str, f32); 3]); 4] = [
    ("suelo", [("nieve", 7.0), ("nieve2", 19.0), ("roca", 11.0)]),
    ("suelo_pasto", [("cesped", 4.5), ("pasto_nevado", 13.0), ("nieve", 7.0)]),
    ("suelo_piedra", [("adoquin", 3.0), ("adoquin_azul", 8.3), ("nieve_pisada", 7.0)]),
    ("suelo_hielo", [("hielo_patinaje", 5.0), ("hielo", 10.7), ("vidrio_aero", 9.0)]),
];
/// después de MATS van los materiales de los modelos (uno cada uno) y los dos del logo: el frente y el canto
const MAT_LOGO: usize = MATS.len() + MODELOS.len();
const MAT_TERR: usize = MAT_LOGO + 2;
/// cuántos metros mide la textura de un material (0: entera; negativo: suelo de tres capas, con UV del mundo)
fn tam_de(m: u32) -> f32 { let m = m as usize; if m < MATS.len() { MATS[m].tam } else if m >= MAT_TERR { -1.0 } else { 0.0 } }
/// un modelo leído: vértices (posición en 1 m de alto, normal, UV) e índices; y su textura (WebP)
struct Mod3 { v: Vec<([f32; 3], [f32; 3], [f32; 2])>, ix: Vec<u32>, tex: &'static [u8], caja: [f32; 2] }
fn leer_mod(b: &'static [u8]) -> Option<Mod3> {
    if b.len() >= 44 && &b[..4] == b"JXL2" { return leer_mod2(b); }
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
/// JXL2 (herramientas/compactar_modelos.py): posición en u16 dentro de su caja, normal en i8, UV en u16 e índices u16
fn leer_mod2(b: &'static [u8]) -> Option<Mod3> {
    let u = |o: usize| u32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]) as usize; let f = |o: usize| f32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]);
    let h = |o: usize| u16::from_le_bytes([b[o], b[o + 1]]) as f32 / 65535.0;
    let (nv, ni, nt, corto) = (u(4), u(8), u(12), u(16) == 1); let (mn, tam) = ([f(20), f(24), f(28)], [f(32), f(36), f(40)]);
    let iv = 44 + nv * 14; let fin_ix = iv + ni * if corto { 2 } else { 4 }; let ot = (fin_ix + 3) & !3;
    if b.len() < ot + nt { return None; }
    let mut v = Vec::with_capacity(nv); let mut caja = [0.0f32; 2];
    for k in 0..nv { let o = 44 + k * 14; let p = [mn[0] + h(o) * tam[0], mn[1] + h(o + 2) * tam[1], mn[2] + h(o + 4) * tam[2]];
        let n = [b[o + 6] as i8 as f32 / 127.0, b[o + 7] as i8 as f32 / 127.0, b[o + 8] as i8 as f32 / 127.0];
        caja[0] = caja[0].max(p[0].abs()); caja[1] = caja[1].max(p[2].abs()); v.push((p, n, [h(o + 10), h(o + 12)])); }
    let ix: Vec<u32> = (0..ni).map(|k| if corto { u16::from_le_bytes([b[iv + k * 2], b[iv + k * 2 + 1]]) as u32 } else { u(iv + k * 4) as u32 }).collect();
    if ix.iter().any(|&i| i as usize >= nv) { return None; }
    Some(Mod3 { v, ix, tex: &b[ot..ot + nt], caja })
}
fn mods() -> &'static Vec<Option<Mod3>> { static M: std::sync::OnceLock<Vec<Option<Mod3>>> = std::sync::OnceLock::new(); M.get_or_init(|| MODELOS.iter().map(|m| leer_mod(m.1)).collect()) }

/// las texturas generadas con IA (Higgsfield, GPT Image), hechas repetibles y achicadas (herramientas/lobby_texturas.py)
const TEX_IA: [(&str, &[u8]); 58] = [
    ("nieve2", include_bytes!("../activos/lobby/rz_nieve_compacta.webp")),
    ("nieve_pisada", include_bytes!("../activos/lobby/rz_nieve_pisada.webp")),
    ("pasto_nevado", include_bytes!("../activos/lobby/rz_pasto_nevado.webp")),
    ("adoquin_azul", include_bytes!("../activos/lobby/rz_adoquin_azul.webp")),
    ("hielo_patinaje", include_bytes!("../activos/lobby/rz_hielo_patinaje.webp")),
    ("vidrio_aero", include_bytes!("../activos/lobby/rz_vidrio_aero.webp")),
    ("troncos", include_bytes!("../activos/lobby/rz_troncos_cabana.webp")),
    ("yeso", include_bytes!("../activos/lobby/rz_pared_yeso.webp")),
    ("ladrillo_rojo", include_bytes!("../activos/lobby/rz_ladrillo_rojo.webp")),
    ("piedra", include_bytes!("../activos/lobby/rz_piedra_muro.webp")),
    ("madera_roja", include_bytes!("../activos/lobby/rz_madera_roja.webp")),
    ("madera_blanca", include_bytes!("../activos/lobby/rz_madera_blanca.webp")),
    ("techo_verde", include_bytes!("../activos/lobby/rz_techo_verde.webp")),
    ("techo_azul", include_bytes!("../activos/lobby/rz_techo_azul.webp")),
    ("techo_madera", include_bytes!("../activos/lobby/rz_techo_madera.webp")),
    ("hormigon", include_bytes!("../activos/lobby/rz_hormigon_nevado.webp")),
    ("bolsas", include_bytes!("../activos/lobby/rz_bolsas_arena.webp")),
    ("contenedor", include_bytes!("../activos/lobby/rz_contenedor_rojo.webp")),
    ("pizarron", include_bytes!("../activos/lobby/rz_pizarron.webp")),
    ("cuadros", include_bytes!("../activos/lobby/cuadros.webp")), ("salpicado", include_bytes!("../activos/lobby/salpicado.webp")),
    ("tela_carpa", include_bytes!("../activos/lobby/rz_tela_carpa.webp")),
    ("vitral", include_bytes!("../activos/lobby/rz_vitral_navidad.webp")),
    ("terciopelo", include_bytes!("../activos/lobby/rz_terciopelo_rojo.webp")),
    ("cristal_hielo", include_bytes!("../activos/lobby/rz_cristal_hielo.webp")),
    ("oro_orn", include_bytes!("../activos/lobby/rz_oro_ornamental.webp")),
    ("cromo2", include_bytes!("../activos/lobby/rz_cromo_cepillado.webp")),
    ("galleta_glas", include_bytes!("../activos/lobby/rz_galleta_glaseado.webp")),
    ("baldosa_estrella", include_bytes!("../activos/lobby/rz_baldosa_estrella.webp")),
    ("tierra_nevada", include_bytes!("../activos/lobby/rz_tierra_nevada.webp")),
    ("nieve_azulada", include_bytes!("../activos/lobby/rz_nieve_azulada.webp")),
    ("parquet", include_bytes!("../activos/lobby/rz_parquet_basquet.webp")),

    ("rama", include_bytes!("../activos/lobby/rama.webp")), ("corteza", include_bytes!("../activos/lobby/corteza.webp")),
    ("nieve", include_bytes!("../activos/lobby/rz_nieve_fresca.webp")), ("hielo", include_bytes!("../activos/lobby/rz_hielo_claro.webp")), ("aero", include_bytes!("../activos/lobby/aero.webp")),
    ("pino", include_bytes!("../activos/lobby/rz_pino_agujas.webp")), ("tronco", include_bytes!("../activos/lobby/rz_corteza_pino.webp")), ("roca", include_bytes!("../activos/lobby/rz_roca_montana.webp")),
    ("regalo_r", include_bytes!("../activos/lobby/rz_regalo_rojo.webp")), ("regalo_a", include_bytes!("../activos/lobby/rz_regalo_azul.webp")), ("regalo_v", include_bytes!("../activos/lobby/rz_regalo_verde.webp")),
    ("regalo_d", include_bytes!("../activos/lobby/rz_regalo_dorado.webp")), ("caramelo", include_bytes!("../activos/lobby/rz_caramelo_rayas.webp")), ("madera", include_bytes!("../activos/lobby/rz_madera_tablas.webp")),
    ("ladrillo", include_bytes!("../activos/lobby/ladrillo.webp")), ("blanco", include_bytes!("../activos/lobby/blanco.webp")), ("ventana", include_bytes!("../activos/lobby/rz_ventana_escarcha.webp")),
    ("alfombra", include_bytes!("../activos/lobby/rz_alfombra_navidad.webp")), ("pvp", include_bytes!("../activos/lobby/rz_metal_rejilla.webp")), ("cesped", include_bytes!("../activos/lobby/rz_pasto_invierno.webp")),
    ("jengibre", include_bytes!("../activos/lobby/rz_jengibre_pared.webp")), ("guirnalda", include_bytes!("../activos/lobby/rz_guirnalda_pino.webp")), ("techo", include_bytes!("../activos/lobby/rz_techo_rojo.webp")),
    ("adoquin", include_bytes!("../activos/lobby/rz_adoquin_nevado.webp")), ("perla", include_bytes!("../activos/lobby/rz_marmol_blanco.webp")), ("hielo_bloque", include_bytes!("../activos/lobby/rz_muro_hielo.webp")),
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
/// el papel azul de noche con estrellas amarillas (dos grillas corridas, una más chica)
fn papel_estrella(u: f32, v: f32) -> [f32; 3] {
    let estrella = |a: f32, b: f32, r: f32| { let (x, y) = (a.fract() - 0.5, b.fract() - 0.5); let d = (x * x + y * y).sqrt(); let t = y.atan2(x) + PI / 2.0;
        d < r * (0.42 + 0.58 * (0.5 + 0.5 * (5.0 * t).cos()).powf(2.2)) };
    if estrella(u * 2.0, v * 2.0, 0.36) { col(0xffd447) } else if estrella(u * 2.0 + 0.5, v * 2.0 + 0.5, 0.16) { col(0xfff3c4) } else { col(0x24317e) }
}
/// la textura de un material por su nombre (para las piezas que se dibujan aparte: la tapa de los regalos gigantes)
pub fn textura_de(n: &str) -> Option<(u32, Vec<u8>)> { MATS.iter().position(|m| m.n == n).map(textura) }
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
        // (la red de los arcos y de tenis y vóley: hilos blancos en cuadraditos de 10 cm, los huecos se recortan)
        // (los papeles de los regalos gigantes de la isla de los JBuddys: de verano, nada de nieve)
        "rg_estrellas" => { let c = papel_estrella(u, v); px(c, 1.0) }
        "rg_rayas" => { let s = (u + v) * 3.0; let i = (s.floor() as i32).rem_euclid(6) as usize; let f = s.fract();
            let cs = [0xff5d6c, 0xffa142, 0xffde4f, 0x63d66a, 0x4fb0ff, 0xb184ff]; px(if f < 0.08 { col(0xffffff) } else { col(cs[i]) }, 1.0) }
        "rg_lunares" => { let d = |a: f32, b: f32| { let (x, y) = ((a * 3.0).fract() - 0.5, (b * 3.0).fract() - 0.5); (x * x + y * y).sqrt() };
            let lun = d(u, v) < 0.2 || d(u + 1.0 / 6.0, v + 1.0 / 6.0) < 0.11; px(if lun { col(0xfff6ff) } else { col(0xb27cf2) }, 1.0) }
        "rg_confeti" => { let (cx, cy) = ((u * 7.0).floor() as i32, (v * 7.0).floor() as i32); let h1 = hash(cx, cy, 71); let h2 = hash(cx, cy, 72); let h3 = hash(cx, cy, 73);
            let (lx, ly) = ((u * 7.0).fract() - 0.25 - h1 * 0.5, (v * 7.0).fract() - 0.25 - h2 * 0.5); let a = h3 * PI; let (rx, ry) = (lx * a.cos() + ly * a.sin(), -lx * a.sin() + ly * a.cos());
            let pieza = if h3 < 0.5 { rx.abs() < 0.17 && ry.abs() < 0.07 } else { (lx * lx + ly * ly).sqrt() < 0.11 };
            let cs = [0xff5d6c, 0xffa142, 0xffd23f, 0x4fc96b, 0x4fa8ff, 0xb184ff, 0xff7fc8]; px(if pieza { col(cs[(hash(cx, cy, 74) * 7.0) as usize % 7]) } else { col(0xfffaf0) }, 1.0) }
        "alambrado" => { let (a, b) = (((u + v) * 6.0).fract(), ((u - v + 4.0) * 6.0).fract()); let hilo = a < 0.09 || b < 0.09; px(if hilo { col(0xc3ccd6) } else { [0.0; 3] }, if hilo { 1.0 } else { 0.0 }) }
        "red_malla" => { let (a, b) = ((u * 10.0).fract(), (v * 10.0).fract()); let hilo = a < 0.17 || b < 0.17; px(if hilo { col(0xf4f7fb) } else { [0.0; 3] }, if hilo { 1.0 } else { 0.0 }) }
        "ventana" => { let (a, b) = ((u * 2.0).fract(), (v * 2.0).fract()); let marco = a < 0.06 || b < 0.06; px(if marco { col(0xf2f6fa) } else { mezcla(col(0x3a8fd8), col(0xbfe8ff), suave(0.9, 0.1, b) * 0.6 + suave(0.2, 0.6, a) * 0.2) }, 1.0) }
        "pantalla" => { let (x, y) = (u - 0.5, v - 0.5); let r = (x * x * 0.4 + y * y).sqrt(); px(mezcla(col(0xeaf6ff), col(0x7fbfff), suave(0.1, 0.6, r)), 1.0) }
        "alfombra" => px(mezcla(col(0x8e1022), col(0xb31a2e), fbm(u, v, 8, 14)), 1.0),
        "oro" => px(mezcla(col(0xc99a1c), col(0xffe07a), 0.5 + 0.5 * (v * PI * 2.0).sin()), 1.0),
        "pvp" => { let (a, b) = ((u * 4.0).fract(), (v * 4.0).fract()); let neon = a < 0.02 || b < 0.02; px(if neon { col(0x47e6ff) } else { mezcla(col(0x1d2a44), col(0x2a3c5e), fbm(u, v, 4, 15)) }, 1.0) }
        "bola_roja" | "bola_azul" | "bola_plata" => { let b = match n { "bola_roja" => col(0xc8102e), "bola_azul" => col(0x1f6fe0), _ => col(0xd8dde6) };
            let brillo = suave(0.25, 0.0, ((u - 0.3).powi(2) + (v - 0.3).powi(2)).sqrt()); let franja = if (v - 0.55).abs() < 0.05 { 0.35 } else { 0.0 };
            px(mezcla(mezcla(b, col(0xffd36b), franja), [1.0; 3], brillo * 0.8), 1.0) }
        "portal_brillo" => { let (x, y) = (u - 0.5, v - 0.5); let r = (x * x + y * y).sqrt(); let a = y.atan2(x); let remolino = ((a * 3.0 + r * 18.0).sin() * 0.5 + 0.5) * suave(0.5, 0.1, r);
            px(mezcla(mezcla(col(0x1aa8ff), col(0x8ff6ff), remolino), [1.0; 3], suave(0.25, 0.0, r) * 0.7), 1.0) }
        "hierba" => { // (matas de pasto: hojas finitas que se afinan y se doblan, oscuras abajo y claras en la punta)
            let y = 1.0 - v; let mut c = None;
            for k in 0..28 { let x0 = 0.06 + hash(k, 1, 77) * 0.88; let h = 0.4 + hash(k, 2, 77) * 0.6; let w = 0.016 + hash(k, 3, 77) * 0.024; let l = (hash(k, 4, 77) - 0.5) * 0.4;
                if y < h { let t = y / h; let cx = x0 + l * t * t; if (u - cx).abs() < w * (1.0 - t * 0.9) { c = Some(mezcla(mezcla(col(0x24561f), col(0x7ec850), t), col(0xc8e07a), t * t * 0.5 * hash(k, 5, 77))); } } }
            match c { Some(c) => px(c, 1.0), None => [60, 110, 40, 0] } }
        "vidrio_calido" => { let g = 1.0 - (v - 0.55).abs() * 0.7; let cruz = (u - 0.5).abs() < 0.03 || (v - 0.5).abs() < 0.03; px(if cruz { col(0x6b4a2a) } else { mezcla(col(0xffb347), col(0xffe9a8), g) }, 1.0) }
        "cesped" => { let f = fbm(u, v, 8, 16); px(mezcla(col(0x3f9d3c), col(0x6cc24a), f), 1.0) }
        "jengibre" => px(mezcla(col(0x9a5a2a), col(0xb8743a), fbm(u, v, 6, 17)), 1.0),
        "guirnalda" => px(mezcla(col(0x1d5e2c), col(0x2f8a3e), fbm(u, v, 8, 18)), 1.0),
        "techo" => px(mezcla(col(0xe8f0f8), col(0xffffff), fbm(u, v, 4, 19)), 1.0),
        "adoquin" => { let (a, b) = ((u * 4.0).fract(), (v * 4.0).fract()); px(if a < 0.06 || b < 0.06 { col(0xaab8c8) } else { mezcla(col(0x6f8fb4), col(0x9fb6d2), fbm(u, v, 4, 20)) }, 1.0) }
        "perla" => px(mezcla(col(0xdfeaf2), col(0xffffff), 0.5 + 0.5 * (v * PI).sin()), 1.0),
        "hielo_bloque" => px(mezcla(col(0x7fc8ec), col(0xc8ecff), fbm(u, v, 4, 21)), 1.0),
        "arena" => { let f = fbm(u, v, 6, 40); let onda = ((v * 26.0 + fbm(u, v, 3, 41) * 5.0) * PI).sin() * 0.5 + 0.5; let g = hash((u * 256.0) as i32, (v * 256.0) as i32, 42);
            let mut c = mezcla(col(0xe9cc95), col(0xfbeac6), f * 0.8 + onda * 0.2); if g > 0.97 { c = mezcla(c, col(0x9a7b52), 0.45); } else if g < 0.02 { c = mezcla(c, [1.0; 3], 0.6); } px(c, 1.0) }
        "mar" => px(mezcla(col(0x13a3c4), col(0x5fe0e6), fbm(u, v, 3, 43)), 1.0),
        "goma_eva" => { // (las placas de goma eva de encastre, de 2 m: cuatro colores pastel, los dientes del rompecabezas y la junta)
            let colores = [col(0xff9ccb), col(0x8fe3c0), col(0xffe27a), col(0x9fd2ff)];
            let (x, y) = (u * 2.0, v * 2.0); let (tx, ty) = (x.floor() as i32, y.floor() as i32);
            let color_de = |i: i32, j: i32| colores[(i.rem_euclid(2) + 2 * j.rem_euclid(2)) as usize];
            let (mut dueno, mut borde) = ((tx, ty), (x - x.floor()).min(1.0 - (x - x.floor())).min(y - y.floor()).min(1.0 - (y - y.floor())));
            for (cx, cy, a, b) in [(tx as f32 + 1.0, ty as f32 + 0.5, (tx, ty), (tx + 1, ty)), (tx as f32, ty as f32 + 0.5, (tx - 1, ty), (tx, ty)),
                (tx as f32 + 0.5, ty as f32 + 1.0, (tx, ty), (tx, ty + 1)), (tx as f32 + 0.5, ty as f32, (tx, ty - 1), (tx, ty))] {
                let d = ((x - cx).powi(2) + (y - cy).powi(2)).sqrt(); let r = 0.13;
                if d < r + 0.012 { let quien = if (a.0 + a.1).rem_euclid(2) == 0 { a } else { b }; if d < r { dueno = quien; } borde = borde.min((d - r).abs()); } }
            let mut c = color_de(dueno.0, dueno.1); c = mezcla(c, [1.0; 3], fbm(u, v, 16, 44) * 0.12);
            if borde < 0.012 { c = mezcla(c, [0.25, 0.22, 0.3], 0.45); } px(c, 1.0) }
        "pl_rojo" | "pl_naranja" | "pl_amarillo" | "pl_verde" | "pl_azul" | "pl_lila" | "pl_rosa" => {
            let b = match n { "pl_rojo" => col(0xff4b5c), "pl_naranja" => col(0xff9a3c), "pl_amarillo" => col(0xffd23d), "pl_verde" => col(0x52cc68), "pl_azul" => col(0x3d8bff), "pl_lila" => col(0xa77bff), _ => col(0xff8fc8) };
            px(mezcla(mezcla(b, [1.0; 3], suave(0.5, 0.0, v) * 0.18), mezcla(b, [0.0; 3], 0.5), suave(0.5, 1.0, v) * 0.18 + fbm(u, v, 4, 45) * 0.05), 1.0) }
        "palma" => { let t = (v * 4.0).rem_euclid(1.0); let f = fbm(u, v, 8, 46); let mut c = mezcla(col(0x7a5a3c), col(0xb08f66), f);
            c = mezcla(c, col(0x4f3826), suave(0.18, 0.0, t) * 0.7); c = mezcla(c, col(0xcbb08a), suave(0.75, 0.95, t) * 0.4); px(c, 1.0) }
        "hoja_palma" => { // (una hoja de palmera: la nervadura en el medio y los folíolos en diagonal hacia la punta; lo demás se recorta)
            let d = (u - 0.5).abs() * 2.0; let ancho = (1.0 - v).powf(0.35) * (0.15 + 0.85 * suave(0.0, 0.12, v));
            if d < 0.07 * (1.0 - v * 0.7) { return px(mezcla(col(0xa9d66a), col(0xd9e98f), v), 1.0); }
            let s = v * 22.0 - d * 4.5; let f = s - s.floor();
            if d < ancho && f < 0.62 { let k = f / 0.62; px(mezcla(mezcla(col(0x2f8a2f), col(0x6cc24a), d), col(0x1d5e22), (k - 0.5).abs() * 0.6), 1.0) } else { [50, 120, 40, 0] } }
        "nube_piso" => { let f = fbm(u, v, 3, 47); let g = fbm(u, v, 9, 48); px(mezcla(mezcla(col(0xf6f3ff), col(0xd9d2f4), suave(0.45, 0.75, f) * 0.7), [1.0; 3], g * 0.25), 1.0) }
        "luna" => { let mut c = mezcla(col(0xfff4c8), col(0xfffbe6), fbm(u, v, 4, 49));
            for k in 0..8 { let (cx, cy, r) = (hash(k, 1, 50), 0.15 + hash(k, 2, 50) * 0.7, 0.03 + hash(k, 3, 50) * 0.06); if ((u - cx).powi(2) + (v - cy).powi(2)).sqrt() < r { c = mezcla(c, col(0xd9c98f), 0.5); } }
            px(c, 1.0) }
        "estrella_em" => px(col(0xffe066), 1.0),
        "pista_arcoiris" => { let franjas = [col(0xff4b5c), col(0xff9a3c), col(0xffd23d), col(0x52cc68), col(0x3d8bff), col(0xa77bff)];
            let mut c = franjas[((u * 6.0) as usize).min(5)]; let borde = u < 0.025 || u > 0.975; if borde { c = [1.0; 3]; }
            let flecha = (u - 0.5).abs() < 0.08 - ((v * 2.0).fract() - 0.5).abs() * 0.1 && (v * 2.0).fract() > 0.2; if flecha { c = mezcla(c, [1.0; 3], 0.55); }
            px(c, 1.0) }
        "papel" => { let f = fbm(u, v, 16, 52); let mut c = mezcla(col(0xfbfbf7), col(0xf0efe8), f);
            if (v * 8.0).fract() < 0.03 { c = mezcla(c, col(0x9ec5f0), 0.6); } if (u - 0.08).abs() < 0.006 { c = mezcla(c, col(0xf08a8a), 0.7); } px(c, 1.0) }
        "nube" => px(mezcla([1.0; 3], col(0xd6e2f2), suave(0.45, 1.0, v) * 0.8), 1.0),
        "pelota" => { let gajos = [col(0xff4b5c), col(0xffffff), col(0x3d8bff), col(0xffd23d), col(0xffffff), col(0x52cc68)];
            let c = if v < 0.09 || v > 0.91 { [1.0; 3] } else { gajos[((u * 6.0) as usize).min(5)] }; px(c, 1.0) }
        // —— la escuela del video «Okay»: colores lisos, madera de puerta, corcho, damero, cielorraso, parquet, pizarrón dibujado y el atardecer ——
        "es_crema" | "es_turquesa" | "es_turq_osc" | "es_naranja" | "es_naranja_osc" | "es_marco" | "es_marino" | "es_metal" | "es_silla" | "es_terracota" | "es_celeste" | "es_amarillo" | "es_rojo" | "es_azul" | "es_hoja" => {
            let b = col(match n { "es_crema" => 0xf3e9d2, "es_turquesa" => 0x4c9aa8, "es_turq_osc" => 0x2f6f7c, "es_naranja" => 0xe8a25a, "es_naranja_osc" => 0xc97a3a, "es_marco" => 0x5a3b22, "es_marino" => 0x22305e,
                "es_metal" => 0x6d7a84, "es_silla" => 0x3b72c9, "es_terracota" => 0xc0623a, "es_celeste" => 0xa8d8f0, "es_amarillo" => 0xe2a23b, "es_rojo" => 0xd24545, "es_azul" => 0x2f63c9, _ => 0x3f9a4a });
            px(mezcla(b, mezcla(b, [0.0; 3], 0.35), fbm(u, v, 6, 47) * 0.12), 1.0) }
        "es_puerta" => { let f = fbm(u, v, 4, 48); let veta = ((v * 10.0 + f * 3.0) * TAU).sin() * 0.5 + 0.5; px(mezcla(mezcla(col(0x9c6a3e), col(0xc08a58), f), col(0x8a5a34), veta * 0.2), 1.0) }
        "es_corcho" => { let g = hash((u * 128.0) as i32, (v * 128.0) as i32, 49); let mut c = mezcla(col(0xb88a52), col(0xd2a872), fbm(u, v, 8, 50));
            if g > 0.82 { c = mezcla(c, col(0x6e4a28), 0.5); } else if g < 0.1 { c = mezcla(c, col(0xe8c48e), 0.4); } px(c, 1.0) }
        "es_damero" => { let (a, b) = ((u * 2.0).floor() as i32, (v * 2.0).floor() as i32); let (fu, fv) = ((u * 2.0).fract(), (v * 2.0).fract());
            let mut c = if (a + b) % 2 == 0 { col(0xe9e1cf) } else { col(0x3f8f8a) }; c = mezcla(c, [1.0; 3], fbm(u, v, 8, 51) * 0.08);
            let borde = fu.min(1.0 - fu).min(fv.min(1.0 - fv)); if borde < 0.012 { c = mezcla(c, col(0x8a8478), 0.6); } else if borde < 0.03 { c = mezcla(c, [1.0; 3], 0.06); } px(c, 1.0) }
        "es_cielorraso" => { let (fu, fv) = ((u * 2.0).fract(), (v * 2.0).fract()); let borde = fu.min(1.0 - fu).min(fv.min(1.0 - fv));
            let mut c = mezcla(col(0xf6f5f0), col(0xe6e4dc), fbm(u, v, 16, 52) * 0.6); if hash((u * 256.0) as i32, (v * 256.0) as i32, 53) > 0.93 { c = mezcla(c, col(0xb8b6ae), 0.5); }
            if borde < 0.012 { c = col(0xdcdcd8); } else if borde < 0.02 { c = col(0xa8a8a2); } px(c, 1.0) }
        "es_parquet" => { let fila = (v * 6.0).floor() as i32; let fv = (v * 6.0).fract(); let off = hash(fila, 0, 54); let t = u * 2.0 + off; let (fu, tabla) = (t.fract(), t.floor() as i32);
            let h = hash(tabla.rem_euclid(2), fila, 55); let f = fbm(u, v, 4, 56); let veta = ((v * 60.0 + f * 6.0) * TAU).sin() * 0.5 + 0.5;
            let mut c = mezcla(col(0xb88a56), col(0xd4a872), h); c = mezcla(c, col(0x9a6e40), veta * 0.15 + f * 0.1);
            if fv < 0.04 || fu < 0.008 { c = mezcla(c, col(0x5a3b22), 0.55); } px(c, 1.0) }
        "es_pizarra" => { // (u: alto, 0 abajo; v: ancho, 1 a la izquierda; mide 6 × 1.35 m: el sol, las órbitas y los planetas en tiza, y la letra cursiva arriba)
            let (x, y) = (v * 6.0, u * 1.35); let f = fbm(u, v, 6, 57); let mut c = mezcla(col(0x2a5240), col(0x3a6a52), f * 0.8);
            c = mezcla(c, col(0x6a8a78), suave(0.55, 0.85, fbm(u, v, 3, 58)) * 0.3);
            let (sx, sy) = (5.92, 0.55); let ds = ((x - sx).powi(2) + (y - sy).powi(2)).sqrt(); let mut tiza = 0.0f32;
            if (ds - 0.38).abs() < 0.015 { tiza = 1.0; }
            if ds > 0.45 && ds < 0.56 && (((y - sy).atan2(x - sx) * 12.0 / TAU).rem_euclid(1.0) - 0.5).abs() < 0.08 { tiza = 1.0; }
            let pl = [(5.05f32, 0.06f32), (4.6, 0.08), (4.1, 0.085), (3.55, 0.07), (2.85, 0.2), (2.05, 0.16), (1.35, 0.11), (0.7, 0.1)];
            for (i, &(p0, r)) in pl.iter().enumerate() { let q0 = 0.5 + if i % 2 == 0 { 0.06 } else { -0.06 }; let d = ((x - p0).powi(2) + (y - q0).powi(2)).sqrt();
                if (d - r).abs() < 0.015 { tiza = 1.0; }
                if i == 5 { let e = (((x - p0) / 0.32).powi(2) + ((y - q0) / 0.07).powi(2)).sqrt(); if (e - 1.0).abs() < 0.07 && d > r { tiza = 1.0; } }
                let ro = ((p0 - sx).powi(2) + (q0 - sy).powi(2)).sqrt(); if (ds - ro).abs() < 0.008 && (y - sy).abs() < 0.48 && d > r + 0.04 { tiza = tiza.max(0.5); }
                if d < r && i >= 4 && ((x + y) * 40.0).fract() < 0.3 { tiza = tiza.max(0.45); } }
            let ly = 1.12 + 0.035 * (x * 22.0).sin() + 0.02 * (x * 9.0).cos(); if x > 2.2 && x < 4.6 && (y - ly).abs() < 0.01 { tiza = 1.0; }
            if x > 2.1 && x < 4.8 && (y - 1.0).abs() < 0.007 { tiza = tiza.max(0.7); }
            let g = hash((u * 512.0) as i32, (v * 512.0) as i32, 59); if tiza > 0.0 && g > 0.22 { c = mezcla(c, col(0xeef2ea), tiza * (0.7 + g * 0.3)); } px(c, 1.0) }
        "es_atardecer" => { // (u: alto, 0 abajo; v: ancho): el cielo de la tarde, nubes, el sol bajo, lomas y árboles a contraluz
            let (x, y) = (v, u);
            let mut c = if y > 0.5 { mezcla(col(0xff9a6a), col(0x5a6fd6), suave(0.5, 1.0, y)) } else { mezcla(col(0xffd59a), col(0xff9a6a), suave(0.18, 0.5, y)) };
            c = mezcla(c, col(0xffb8a0), suave(0.55, 0.7, fbm(x, y, 4, 60)) * suave(0.45, 0.75, y) * (1.0 - suave(0.85, 1.0, y)) * 0.6);
            let d = (((x - 0.62) * 2.4).powi(2) + ((y - 0.3) * 1.7).powi(2)).sqrt(); c = mezcla(c, col(0xffe7b0), (1.0 - suave(0.0, 0.55, d)) * 0.55); if d < 0.15 { c = col(0xfff4d6); }
            let loma = 0.12 + 0.04 * (x * TAU).sin() + 0.02 * (x * TAU * 3.0).cos();
            let (k, fx) = ((x * 9.0).floor() as i32, (x * 9.0).fract()); let h = hash(k, 0, 61);
            let copa = 0.14 + h * 0.1 + (1.0 - ((fx - 0.5) * 2.0).powi(2)).max(0.0).sqrt() * (0.06 + h * 0.05);
            if y < loma { c = col(0x4a3050); } else if y < copa && h > 0.35 { c = col(0x3b2a4a); } px(c, 1.0) }
        _ => px([1.0, 0.0, 1.0], 1.0),
    }
}

// ---------------- la obra: lo que se va armando, en pedazos de 60 m (cada uno se recorta solo) ----------------
#[derive(Default)]
struct Trozo { p: Vec<[f32; 3]>, n: Vec<[f32; 3]>, uv: Vec<[f32; 2]>, por: Vec<(u32, Vec<u32>)> }
#[derive(Default)]
pub(crate) struct Obra { trozos: HashMap<(i32, i32), Trozo>, grueso: bool, detalle: bool, ramas: bool, chico: bool, estilo: Option<(&'static str, &'static str, bool)>, pub humos: Vec<[f32; 3]>, pub choque: Vec<f32>, pub luces: Vec<[f32; 12]>, pub spawns: Vec<([f32; 3], Option<f32>)> }
const TROZO: f32 = 80.0;
/// los pedazos de «detalle» (props, luces, pasto, modelos chicos) van aparte: de lejos no se dibujan
const DETALLE: i32 = 5000;
/// (las ramas recortadas del árbol central: en Patata no se dibujan —queda el árbol 3D de base con los adornos—)
const RAMAS: i32 = 9000;
const LEJOS_DETALLE: f32 = 170.0;
/// (los modelos chicos —pingüinos, galletas, muñecos, faroles—: en pedazos de 40 m y sólo de cerca; se repiten mucho y de lejos no se ven)
const CHICO: i32 = 3000;
const LEJOS_CHICO: f32 = 110.0;
fn sub(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn cruz(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn nrm(a: [f32; 3]) -> [f32; 3] { let l = (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).sqrt().max(1e-9); [a[0] / l, a[1] / l, a[2] / l] }
/// girar alrededor de Y
fn gy(p: [f32; 3], a: f32) -> [f32; 3] { let (s, c) = (a.sin(), a.cos()); [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c] }
fn mas(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }

impl Obra {
    fn trozo(&mut self, c: [f32; 3]) -> &mut Trozo {
        // (lo de lejos —el bosque de afuera, las montañas— y el piso grande van en pedazos más grandes: menos dibujos)
        let r = (c[0] * c[0] + c[2] * c[2]).sqrt(); let lado = if self.grueso || r > 430.0 { 280.0 } else if self.chico && !self.ramas { TROZO / 2.0 } else { TROZO };
        let k = ((c[0] / lado).floor() as i32 + if lado > TROZO { 1000 } else if self.ramas { RAMAS } else if self.chico { CHICO } else if self.detalle { DETALLE } else { 0 }, (c[2] / lado).floor() as i32);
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
        let n = nrm(cruz(sub(q[1], q[0]), sub(q[2], q[0]))); let t = tam_de(mat);
        let uv: [[f32; 2]; 4] = if t < 0.0 { q.map(uvg) } else if t == 0.0 { [[0.0, 1.0], [0.0, 0.0], [1.0, 0.0], [1.0, 1.0]] } else {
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
        let m = mi(mat); let t = tam_de(m).max(0.5); let mut vs = vec![]; let mut ix = vec![];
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
        let segs = if r < 0.5 { segs.min(6) } else { segs.min(10) }; let m = mi(mat); let anillos = (segs / 2).max(2); let mut vs = vec![]; let mut ix = vec![];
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
    pub(crate) fn pino(&mut self, c: [f32; 3], alto: f32, choca: bool) { let r = (c[0] * c[0] + c[2] * c[2]).sqrt(); self.abeto(c, alto, if r > 200.0 { 6 } else { 10 }, if r > 200.0 { 3 } else { 5 }, choca, 0); }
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
        let m = mi(mat); let t = tam_de(m).max(0.5); let n = segs * 2;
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
        self.modelo("muneco", c, 2.1 * s, giro, true);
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
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro));
        for x in [-0.75f32, 0.75] { self.caja("cromo2", "cromo2", v(x, 0.0, 0.0), 0.05, 0.45, 0.28, giro, true); self.caja("cromo2", "cromo2", v(x, 0.45, -0.24), 0.05, 0.5, 0.04, giro, false);
            self.caja("madera", "madera", v(x, 0.62, 0.02), 0.06, 0.05, 0.3, giro, false); }
        for (k, z) in [-0.18f32, -0.04, 0.1, 0.24].iter().enumerate() { let _ = k; self.caja("madera_roja", "madera_roja", v(0.0, 0.45, *z), 0.85, 0.05, 0.055, giro, false); }
        for y in [0.62f32, 0.78] { self.caja("madera_roja", "madera_roja", v(0.0, y, -0.27), 0.85, 0.1, 0.03, giro, false); }
        self.caja("nieve", "nieve", v(0.0, 0.5, 0.03), 0.8, 0.04, 0.28, giro, false);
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
    /// la puerta de cada zona, toda procedural y cerrada a los costados: dos pilares de caramelo sobre zócalos de hielo con
    /// capitel dorado, torrecita con techo rojo y nieve arriba; el arco de dovelas de vidrio aero y hielo con la clave de
    /// oro; guirnaldas de luces colgando; y los muros que la unen al círculo y al pasillo (no se sale por los lados)
    fn portal(&mut self, z: usize) {
        let v = R_HUB; let az = ZONAS[z].1.to_radians(); let zm = |u: f32, y: f32| zona_a_mundo(z, u, v, y); let tg = az + PI / 2.0;
        self.cartel(["SERVERS", "DEPORTES", "SOCIAL", "PVP", "TROFEOS"][z], zona_a_mundo(z, 0.0, v - 1.6, 19.2), az + PI, 0.34);
        for s in [-1.0f32, 1.0] { let u = s * 6.4;
            // (el zócalo, el pilar de caramelo, el capitel, la torrecita con su techo, la nieve y la punta dorada)
            self.caja("hielo_bloque", "nieve", zm(u, 0.0), 1.75, 1.3, 1.75, tg, true);
            self.cono("caramelo", zm(u, 1.3), 1.2, 1.2, 8.0, 18, false, true);
            for (y, r) in [(1.3f32, 1.32f32), (9.1, 1.32)] { self.cono("oro", zm(u, y), r, r, 0.25, 18, true, false); }
            self.caja("oro", "oro", zm(u, 9.3), 1.6, 0.55, 1.6, tg, false);
            self.cono("hielo_bloque", zm(u, 9.85), 1.25, 1.25, 2.2, 16, false, false);
            for k in 0..4 { let a = k as f32 / 4.0 * TAU + PI / 4.0; self.foco("luz_calida", zona_a_mundo(z, u + a.cos() * 1.27, v + a.sin() * 1.27, 11.0), 0.16); }
            self.cono("bola_roja", zm(u, 12.05), 1.75, 0.0, 2.8, 18, true, false);
            self.esfera("nieve", zm(u, 12.15), 1.55, 0.25, 14, false);
            self.esfera("oro", zm(u, 15.0), 0.36, 1.0, 10, false);
            // (el muro que une el pilar con el círculo: hielo como el resto, sin huecos)
            self.caja("hielo_bloque", "nieve", zm(s * 9.6, 0.0), 0.9, 5.0, 1.75, tg, true);
            for k in 0..3 { self.esfera("aero", zm(s * (8.4 + k as f32 * 1.2), 5.4), 0.45, 1.0, 10, false); }
            // (el choque: del pilar hasta el pasillo y hasta el muro, bien alto)
            self.choque_caja(zm(u, 0.0), 1.55, 20.0, 2.3, az);
            self.choque_caja(zm(s * 9.6, 0.0), 1.9, 20.0, 1.0, az);
        }
        // (el arco: 14 dovelas de vidrio aero y hielo, y la clave de oro)
        let (cy, r) = (10.0f32, 6.4f32); let n = 14;
        for k in 0..n { let (a0, a1) = (k as f32 / n as f32 * PI, (k + 1) as f32 / n as f32 * PI);
            self.viga(if k % 2 == 0 { "aero" } else { "hielo_bloque" }, zm(r * a0.cos(), cy + r * a0.sin()), zm(r * a1.cos(), cy + r * a1.sin()), 0.95, false); }
        self.caja("oro", "oro", zm(0.0, cy + r - 0.6), 0.55, 1.5, 0.7, tg, false);
        self.esfera("bola_roja", zm(0.0, cy + r + 1.25), 0.5, 1.0, 12, false);
        // (las guirnaldas de luces colgando bajo el arco y un farolito arriba)
        for k in 0..4 { let (a0, a1) = (k as f32 / 4.0 * PI, (k + 1) as f32 / 4.0 * PI); let rr = r - 0.7;
            self.luces(zm(rr * a0.cos(), cy + rr * a0.sin()), zm(rr * a1.cos(), cy + rr * a1.sin()), 0.55, 6); }
        self.luz(zona_a_mundo(z, 0.0, v - 3.0, 9.0), 18.0, [1.4, 1.1, 0.8]);
    }
}

/// arma todo el lobby
pub(crate) fn armar() -> Obra {
    let mut o = Obra::default();
    // —— el suelo nevado (grande: alrededor se ve el bosque) y la plaza de hielo ——
    terreno(&mut o);
    let pl = 36.0; let segs = 48;
    { let m = mi("suelo_hielo"); let mut vs = vec![([0.0, 0.03, 0.0], [0.0, 1.0, 0.0], uvg([0.0; 3]))]; let mut ix = vec![];
      for k in 0..=segs { let a = k as f32 / segs as f32 * TAU; let p = [a.sin() * pl, 0.03, a.cos() * pl]; vs.push((p, [0.0, 1.0, 0.0], uvg(p))); }
      for k in 0..segs as u32 { ix.extend_from_slice(&[0, k + 1, k + 2]); }
      o.tris(m, [0.0; 3], &vs, &ix, false); }
    // (el borde de cromo de la plaza)
    for k in 0..segs { let a0 = k as f32 / segs as f32 * TAU; let a1 = (k + 1) as f32 / segs as f32 * TAU;
        let (p0, p1) = ([a0.sin() * pl, 0.0, a0.cos() * pl], [a1.sin() * pl, 0.0, a1.cos() * pl]);
        let c = [(p0[0] + p1[0]) / 2.0, 0.0, (p0[2] + p1[2]) / 2.0]; let l = ((p1[0] - p0[0]).powi(2) + (p1[2] - p0[2]).powi(2)).sqrt();
        o.caja("cromo", "cromo", c, 0.35, 0.18, l / 2.0 + 0.05, (p1[0] - p0[0]).atan2(p1[2] - p0[2]), false); }

    { let m = mi("suelo_piedra"); let (r0, r1) = (pl + 0.3, pl + 5.0); let mut vs = vec![]; let mut ix = vec![];
      for k in 0..=segs { let a = k as f32 / segs as f32 * TAU; for r in [r0, r1] { let p = [a.sin() * r, 0.035, a.cos() * r]; vs.push((p, [0.0, 1.0, 0.0], uvg(p))); } }
      for k in 0..segs as u32 { let (a, b) = (k * 2, k * 2 + 2); ix.extend_from_slice(&[a, a + 1, b, a + 1, b + 1, b]); }
      o.tris(m, [0.0; 3], &vs, &ix, false); }
    // —— el podio redondo de piedra (tres escalones), el manto rojo con borde dorado, la guirnalda con moños ——
    for (k, (r, h)) in [(17.0f32, 0.35f32), (15.6, 0.7), (14.2, 1.05)].iter().enumerate() { o.cono(if k == 1 { "adoquin" } else { "perla" }, [0.0, 0.0, 0.0], *r, *r, *h, 64, true, true); }
    o.disco("alfombra", [0.0, 1.07, 0.0], 12.6, 64);
    for k in 0..64 { let (a0, a1) = (k as f32 / 64.0 * TAU, (k + 1) as f32 / 64.0 * TAU);
        o.viga("oro", [a0.sin() * 12.7, 1.1, a0.cos() * 12.7], [a1.sin() * 12.7, 1.1, a1.cos() * 12.7], 0.16, false);
        o.viga("guirnalda", [a0.sin() * 14.35, 1.0, a0.cos() * 14.35], [a1.sin() * 14.35, 1.0, a1.cos() * 14.35], 0.42, false);
        if k % 4 == 0 { let p = [a0.sin() * 14.55, 0.95, a0.cos() * 14.55]; for d in [-0.25f32, 0.25] { o.esfera("regalo_r", [p[0] + a0.cos() * d, p[1], p[2] - a0.sin() * d], 0.22, 0.6, 6, false); }
            o.foco("luz_calida", [a0.sin() * 14.7, 1.15, a0.cos() * 14.7], 0.12); } }
    arbol_central(&mut o);
    // (los regalos arriba del podio, sobre el manto)
    for k in 0..30 { let a = hash(k, 5, 41) * TAU; let r = 3.6 + hash(k, 6, 41) * 8.2; let lado = 0.9 + hash(k, 7, 41) * 1.5;
        let alto = lado * (0.6 + hash(k, 8, 41) * 0.7); o.regalo([a.sin() * r, 1.08, a.cos() * r], lado, alto, hash(k, 9, 41) * TAU, k as usize, true); }
    // (el mosaico de la plaza: una estrella de 8 puntas de perla con anillos dorados)
    for k in 0..8 { let a = k as f32 / 8.0 * TAU; let (a0, a1) = (a - TAU / 16.0, a + TAU / 16.0); let up = [0.0, 1.0, 0.0];
        let (pi0, pt, pi1) = ([a0.sin() * 19.0, 0.045, a0.cos() * 19.0], [a.sin() * 34.0, 0.045, a.cos() * 34.0], [a1.sin() * 19.0, 0.045, a1.cos() * 19.0]);
        o.tri_hacia("perla", [pi0, pt, pi1], up); o.tri_hacia("perla", [pi0, [0.0, 0.045, 0.0], pi1], up); }
    for r in [18.6f32, 34.6] { for k in 0..72 { let (a0, a1) = (k as f32 / 72.0 * TAU, (k + 1) as f32 / 72.0 * TAU);
        o.viga("oro", [a0.sin() * r, 0.05, a0.cos() * r], [a1.sin() * r, 0.05, a1.cos() * r], 0.12, false); } }

    // —— los 8 S (donde aparecen los que entran) ——
    for (p, giro) in pads() {
        o.cono("cromo", [p[0], 0.0, p[2]], 2.55, 2.5, 0.14, 32, false, true);
        o.disco("pad_s", [p[0], 0.15, p[2]], 2.4, 32);
        o.spawns.push(([p[0], 1.1, p[2]], Some(giro)));
        o.luz([p[0], 1.2, p[2]], 6.0, [0.3, 0.8, 1.8]);
    }

    // —— los caminos de la plaza a cada portal, con faroles de caramelo; y los portales ——
    for z in 0..5 {
        o.piso_zona(z, "suelo_piedra", -4.0, 4.0, pl, R_HUB + 3.0, 0.04);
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
        if casas_hub().iter().any(|(c, _)| ((p[0] - c[0]).powi(2) + (p[2] - c[2]).powi(2)).sqrt() < 8.0 + m) { return false; }
        if ((p[0] - LOGO_P[0]).powi(2) + (p[2] - LOGO_P[2]).powi(2)).sqrt() < 17.0 + m { return false; }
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
        if fuera_de_zonas(p) { o.pino([p[0], altura(p[0], p[2]) - 0.3, p[2]], 9.0 + hash(k, 3, 54) * 10.0, false); n += 1; } k += 1; }
    for (k, (c, g)) in casas_hub().into_iter().enumerate() { if k % 3 != 0 { o.estilo = Some(if k % 3 == 1 { ("galleta_glas", "nieve", true) } else { ("troncos", "techo_madera", false) }); o.casa(c, g, 8.5, 7.0, (c[0].abs() * 7.0) as u32); o.estilo = None; } else { o.casa(c, g, 8.0, 6.5, (c[0].abs() * 7.0) as u32); } }

    zona_servers(&mut o); zona_deportes(&mut o); zona_social(&mut o); zona_pvp(&mut o); zona_trofeos(&mut o);
    o.detalle = true; decorar(&mut o); decorar_modelos(&mut o); avenidas(&mut o); decorar_rezona(&mut o); o.detalle = false;
    if let Ok(mut h) = HUMOS.lock() { *h = o.humos.clone(); }
    o
}

/// el pasillo de un portal a su zona (piso de hielo, paredes de ladrillo aero y faroles)
fn pasillo(o: &mut Obra, z: usize, hasta: f32) {
    o.piso_zona(z, "suelo_piedra", -5.0, 5.0, R_HUB + 2.0, hasta, 0.04);
    for s in [-1.0f32, 1.0] { o.pared_zona(z, "hielo_bloque", s * 6.0, R_HUB + 2.0, s * 6.0, hasta, 0.0, 4.5, 1.0); pilares(o, z, s * 6.0, R_HUB + 4.0, s * 6.0, hasta - 1.0, 4.5, 9.0); }
    let mut v = R_HUB + 10.0; while v < hasta - 2.0 { o.farol(zona_a_mundo(z, 4.3, v, 0.0), true); v += 16.0; }
}
/// el cerco de una zona rectangular (con la entrada de 10 m en el medio del lado de adelante)
fn cerco(o: &mut Obra, z: usize, alto: f32) {
    let (_, _, v0, v1, hw) = ZONAS[z];
    o.pared_zona(z, "hielo_bloque", -hw, v0, -6.0, v0, 0.0, alto, 1.2); o.pared_zona(z, "hielo_bloque", 6.0, v0, hw, v0, 0.0, alto, 1.2);
    o.pared_zona(z, "hielo_bloque", -hw, v1, hw, v1, 0.0, alto, 1.2);
    o.pared_zona(z, "hielo_bloque", -hw, v0, -hw, v1, 0.0, alto, 1.2); o.pared_zona(z, "hielo_bloque", hw, v0, hw, v1, 0.0, alto, 1.2);
    for (a, b) in [((-hw, v0), (-6.5, v0)), ((6.5, v0), (hw, v0)), ((-hw, v1), (hw, v1)), ((-hw, v0), (-hw, v1)), ((hw, v0), (hw, v1))] { pilares(o, z, a.0, a.1, b.0, b.1, alto, 12.0); }
}

/// zona 1: la colina de los servers (sin techo), con 3 atriles arriba
fn zona_servers(o: &mut Obra) {
    let z = 0; pasillo(o, z, 140.0);
    // (la rampa de 140 a 215 m sube 20 m; arriba, la plataforma hasta 255 m)
    let (v0, v1, y1) = (140.0f32, 215.0f32, 20.0f32); let hw = 12.0;
    let pasos = 10; let m = mi("suelo");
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
    rellenar(o, z, [-20.5, 20.5, v1 + 2.0, 233.0], y1, &[[-6.5, 6.5, v1, 255.0]], &[(Cosa::Banco, 4), (Cosa::Muneco, 2), (Cosa::Farol, 4), (Cosa::Regalos, 2), (Cosa::AbetoDeco, 2), (Cosa::Adorno, 2)], 960);
}

/// zona 2: cuatro parcelas (fútbol, básquet, tenis y vóley) con paredes bajas y un camino en cruz
fn zona_deportes(o: &mut Obra) {
    let z = 1; let (_, _, v0, v1, hw) = ZONAS[z]; pasillo(o, z, v0);
    o.piso_zona(z, "suelo", -hw, hw, v0, v1, 0.02); cerco(o, z, 6.0);
    let vm = (v0 + v1) / 2.0;
    o.piso_zona(z, "suelo_piedra", -4.0, 4.0, v0, v1, 0.05); o.piso_zona(z, "suelo_piedra", -hw, hw, vm - 3.0, vm + 3.0, 0.05);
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
        // (el borde de afuera de cada cancha, un poco más abajo que su piso: pasto, azul, verde o ladrillo)
        let borde = match mat { "futbol" => ("cesped", 3.0, 2.5), "basquet" => ("es_marino", 2.2, 2.2), "tenis" => ("es_hoja", 3.5, 2.5), _ => ("es_terracota", 2.6, 2.6) };
        o.piso_zona(z, borde.0, u0 - borde.1, u1 + borde.1, w0 - borde.2, w1 + borde.2, 0.055);
        match mat {
            "futbol" => futbol_cancha(o, z, cu, cv, l, a, if cu < 0.0 { 1.0 } else { -1.0 }),
            "basquet" => basquet_cancha(o, z, cu, cv, l, a),
            "tenis" => tenis_cancha(o, z, cu, cv, l, a, if cu < 0.0 { 1.0 } else { -1.0 }),
            "voley" => voley_cancha(o, z, cu, cv, l, a, if cu < 0.0 { 1.0 } else { -1.0 }),
            _ => {}
        }
        for s in [-1.0f32, 1.0] { o.farol(zona_a_mundo(z, cu + s * (l / 2.0 + 3.0), cv + a / 2.0 + 3.0, 0.0), s > 0.0); }
        marcador(o, zona_a_mundo(z, cu, cv + a / 2.0 + 5.5, 0.0), ZONAS[z].1.to_radians() + PI);
        // (lo que queda libre en la parcela: casa del club, abetos, bancos, muñecos, regalos, faroles, pingüinos)
        let mut res = vec![[cu - l / 2.0 - 4.5, cu + l / 2.0 + 4.5, cv - a / 2.0 - 8.0, cv + a / 2.0 + 4.5], [-hw, hw, v1 - 8.0, v1], [-12.0, 12.0, vm - 12.0, vm + 12.0]];
        for (su, sv) in [(-1.0f32, -1.0f32), (1.0, -1.0), (-1.0, 1.0), (1.0, 1.0)] { let (tu, tv) = (cu + su * 34.0, cv + sv * 30.0); res.push([tu - 2.0, tu + 2.0, tv - 2.0, tv + 2.0]); }
        let (pu0, pu1) = if cu < 0.0 { (-hw + 3.0, -7.0) } else { (7.0, hw - 3.0) }; let (pv0, pv1) = if cv < vm { (v0 + 3.0, vm - 6.0) } else { (vm + 6.0, v1 - 3.0) };
        rellenar(o, z, [pu0, pu1, pv0, pv1], 0.0, &res, &[(Cosa::Casa, 2), (Cosa::AbetoDeco, 2), (Cosa::Abeto, 11), (Cosa::Banco, 3), (Cosa::Muneco, 2), (Cosa::Regalos, 2), (Cosa::Farol, 4),
            (Cosa::Pinguinos, 1), (Cosa::Adorno, 2), (Cosa::Monticulo, 4), (Cosa::Reno, 1)], (cu.abs() + cv) as u32);
    }
}

// ---------------- las canchas de la zona Deportes, hechas con código (u, v, y de la zona) ----------------
/// un caño entre dos puntos de la zona
fn cano_z(o: &mut Obra, z: usize, mat: &str, a: [f32; 3], b: [f32; 3], g: f32, choca: bool) { o.viga(mat, zona_a_mundo(z, a[0], a[1], a[2]), zona_a_mundo(z, b[0], b[1], b[2]), g, choca); }
/// un aro acostado (centro u, v, y) de `n` tramos
fn aro_z(o: &mut Obra, z: usize, mat: &str, c: [f32; 3], r: f32, g: f32, n: usize) {
    for i in 0..n { let (a0, a1) = (i as f32 / n as f32 * TAU, (i + 1) as f32 / n as f32 * TAU);
        cano_z(o, z, mat, [c[0] + r * a0.cos(), c[1] + r * a0.sin(), c[2]], [c[0] + r * a1.cos(), c[1] + r * a1.sin(), c[2]], g, false); }
}
/// una red de dos caras (cuatro puntos de la zona)
fn red_z(o: &mut Obra, z: usize, q: [[f32; 3]; 4]) {
    let w = q.map(|p| zona_a_mundo(z, p[0], p[1], p[2])); let n = cruz(sub(w[1], w[0]), sub(w[2], w[0]));
    o.quad_hacia("red_malla", w, n, false); o.quad_hacia("red_malla", w, [-n[0], -n[1], -n[2]], false);
}
/// un banco de suplentes: asiento, respaldo y patas
fn banco_z(o: &mut Obra, z: usize, u: f32, v: f32, largo: f32, hacia: f32) {
    o.caja_zona(z, "es_silla", "es_silla", u, v, 0.42, largo / 2.0, 0.06, 0.22, true);
    o.caja_zona(z, "es_silla", "es_silla", u, v + hacia * 0.2, 0.48, largo / 2.0, 0.42, 0.03, false);
    for s in [-1.0f32, 1.0] { o.caja_zona(z, "es_metal", "es_metal", u + s * (largo / 2.0 - 0.1), v, 0.0, 0.03, 0.42, 0.18, false); }
}
/// fútbol: arcos con red inclinada, banderines en las esquinas y carteles de publicidad alrededor (con huecos para entrar)
fn futbol_cancha(o: &mut Obra, z: usize, cu: f32, cv: f32, l: f32, a: f32, camino: f32) {
    for s in [-1.0f32, 1.0] {
        let u = cu + s * l / 2.0; let (d1, d2, h) = (0.9, 1.8, 2.44);
        for w in [cv - 3.66, cv + 3.66] {
            o.cono("blanco", zona_a_mundo(z, u, w, 0.0), 0.06, 0.06, h, 10, true, true);
            cano_z(o, z, "blanco", [u, w, h], [u + s * d1, w, h], 0.05, false); cano_z(o, z, "blanco", [u + s * d1, w, h], [u + s * d2, w, 0.04], 0.05, false);
            cano_z(o, z, "blanco", [u, w, 0.03], [u + s * d2, w, 0.03], 0.05, false);
            red_z(o, z, [[u, w, 0.02], [u, w, h], [u + s * d1, w, h], [u + s * d2, w, 0.02]]);
        }
        cano_z(o, z, "blanco", [u, cv - 3.72, h], [u, cv + 3.72, h], 0.12, true); cano_z(o, z, "blanco", [u + s * d2, cv - 3.66, 0.03], [u + s * d2, cv + 3.66, 0.03], 0.05, false);
        red_z(o, z, [[u, cv - 3.66, h], [u, cv + 3.66, h], [u + s * d1, cv + 3.66, h], [u + s * d1, cv - 3.66, h]]);
        red_z(o, z, [[u + s * d1, cv - 3.66, h], [u + s * d1, cv + 3.66, h], [u + s * d2, cv + 3.66, 0.02], [u + s * d2, cv - 3.66, 0.02]]);
        // (los banderines de las esquinas)
        for w in [cv - a / 2.0, cv + a / 2.0] { let p = zona_a_mundo(z, u, w, 0.0); o.cono("blanco", p, 0.025, 0.025, 1.5, 6, true, false);
            let f = |du: f32, y: f32| zona_a_mundo(z, u + s * du, w, y); let q = [f(0.0, 1.5), f(0.0, 1.18), f(0.42, 1.25), f(0.42, 1.48)];
            let n = cruz(sub(q[1], q[0]), sub(q[2], q[0])); o.quad_hacia(if s < 0.0 { "es_rojo" } else { "es_amarillo" }, q, n, false); o.quad_hacia(if s < 0.0 { "es_rojo" } else { "es_amarillo" }, q, [-n[0], -n[1], -n[2]], false); }
    }
    // (los carteles: tramos de 5 m de colores con una franja blanca; huecos en el medio de los costados y del lado del camino)
    let cols = ["es_azul", "es_rojo", "es_amarillo", "es_turquesa", "es_naranja"];
    let (bu, bv) = (l / 2.0 + 2.6, a / 2.0 + 1.6); let mut n = 0;
    for sv in [-1.0f32, 1.0] { let mut u = cu - bu; while u < cu + bu - 0.1 { let u2 = (u + 5.0).min(cu + bu); let m = (u + u2) / 2.0;
        if (m - cu).abs() > 3.5 { let col = cols[n % cols.len()]; n += 1; o.caja_zona(z, col, col, m, cv + sv * bv, 0.0, (u2 - u) / 2.0 - 0.05, 0.9, 0.08, true);
            o.caja_zona(z, "blanco", "blanco", m, cv + sv * (bv - 0.09), 0.35, (u2 - u) / 2.0 - 0.6, 0.18, 0.012, false); }
        u = u2; } }
    for su in [-1.0f32, 1.0] { let mut v = cv - bv; while v < cv + bv - 0.1 { let v2 = (v + 5.0).min(cv + bv); let m = (v + v2) / 2.0;
        if !(su == camino && (m - cv).abs() < 2.6) { let col = cols[n % cols.len()]; n += 1; o.caja_zona(z, col, col, cu + su * bu, m, 0.0, 0.08, 0.9, (v2 - v) / 2.0 - 0.05, true); }
        v = v2; } }
}
/// básquet: dos tableros con su aro (a 3,05 m, donde lo busca el juego), red de hilos, brazo, poste acolchado y base; bancos y mesa
fn basquet_cancha(o: &mut Obra, z: usize, cu: f32, cv: f32, l: f32, a: f32) {
    for s in [-1.0f32, 1.0] {
        let ur = cu + s * (l / 2.0 - 0.8); let ub = ur + s * 0.38; let up = cu + s * (l / 2.0 + 1.25);
        // (el tablero: blanco con el marco y el cuadradito rojos de cara a la cancha)
        o.caja_zona(z, "blanco", "blanco", ub + s * 0.03, cv, 2.9, 0.03, 1.05, 0.9, true);
        let fu = ub - s * 0.006;
        for (y, alto) in [(2.9, 0.05), (3.9, 0.05)] { o.caja_zona(z, "es_rojo", "es_rojo", fu, cv, y, 0.008, alto, 0.9, false); }
        for w in [cv - 0.875, cv + 0.875] { o.caja_zona(z, "es_rojo", "es_rojo", fu, w, 2.9, 0.008, 1.05, 0.025, false); }
        for (y, alto) in [(3.05, 0.045), (3.455, 0.045)] { o.caja_zona(z, "es_rojo", "es_rojo", fu, cv, y, 0.008, alto, 0.295, false); }
        for w in [cv - 0.272, cv + 0.272] { o.caja_zona(z, "es_rojo", "es_rojo", fu, w, 3.05, 0.008, 0.45, 0.022, false); }
        // (el aro naranja, su soporte al tablero y la red: hilos cruzados que se cierran hacia abajo)
        aro_z(o, z, "es_naranja", [ur, cv, 3.05], 0.235, 0.028, 20);
        cano_z(o, z, "es_naranja", [ur + s * 0.235, cv, 3.04], [ub, cv, 3.04], 0.05, false); cano_z(o, z, "es_naranja", [ur + s * 0.3, cv, 3.03], [ub, cv, 2.93], 0.035, false);
        let n = 12; let (r0, r1, r2) = (0.225, 0.17, 0.13);
        for i in 0..n { let a0 = i as f32 / n as f32 * TAU; let st = TAU / n as f32;
            let p = |r: f32, a: f32, y: f32| [ur + r * a.cos(), cv + r * a.sin(), y];
            for d in [-0.5f32, 0.5] { cano_z(o, z, "blanco", p(r0, a0, 3.03), p(r1, a0 + d * st, 2.8), 0.012, false); cano_z(o, z, "blanco", p(r1, a0 + d * st, 2.8), p(r2, a0, 2.6), 0.012, false); } }
        aro_z(o, z, "blanco", [ur, cv, 2.6], r2, 0.012, 12);
        // (el brazo y el poste acolchado, con su base pesada atrás de la línea)
        cano_z(o, z, "es_metal", [ub + s * 0.06, cv, 3.4], [up, cv, 3.4], 0.12, false); cano_z(o, z, "es_metal", [up, cv, 2.55], [ub + s * 0.06, cv, 3.0], 0.08, false);
        o.cono("es_metal", zona_a_mundo(z, up, cv, 0.0), 0.1, 0.1, 3.46, 10, true, true); o.cono("es_azul", zona_a_mundo(z, up, cv, 0.0), 0.17, 0.17, 2.0, 12, true, true);
        o.caja_zona(z, "es_azul", "es_azul", up + s * 0.55, cv, 0.0, 0.75, 0.55, 0.65, true);
    }
    // (los bancos de los dos equipos y la mesa de control en el medio, del lado de enfrente de la tribuna)
    let vb = cv + a / 2.0 + 1.5;
    for s in [-1.0f32, 1.0] { banco_z(o, z, cu + s * 5.5, vb + 0.2, 4.0, 1.0); }
    o.caja_zona(z, "es_marino", "blanco", cu, vb, 0.0, 1.6, 0.85, 0.35, true);
    o.caja_zona(z, "es_naranja", "es_naranja", cu, vb - 0.36, 0.3, 1.5, 0.25, 0.01, false);
}
/// tenis: alambrado de 3 m alrededor (con su puerta del lado del camino y lona verde al fondo), red con faja y cinta, silla del juez y bancos
fn tenis_cancha(o: &mut Obra, z: usize, cu: f32, cv: f32, l: f32, a: f32, camino: f32) {
    let (fu, fv, h) = (l / 2.0 + 3.5, a / 2.0 + 2.5, 3.0);
    // (los costados del alambrado: postes cada 3 m, la malla y el caño de arriba)
    let tramo = |o: &mut Obra, a: [f32; 2], b: [f32; 2], lona: bool| {
        let (du, dv) = (b[0] - a[0], b[1] - a[1]); let lg = (du * du + dv * dv).sqrt(); let n = (lg / 3.0).ceil().max(1.0) as usize;
        for i in 0..=n { let t = i as f32 / n as f32; o.cono("es_metal", zona_a_mundo(z, a[0] + du * t, a[1] + dv * t, 0.0), 0.04, 0.04, h, 6, true, true); }
        let (mu, mv) = ((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0); let (hu, hv) = (du.abs() / 2.0 + 0.01, dv.abs() / 2.0 + 0.01);
        o.caja_zona(z, "alambrado", "alambrado", mu, mv, 0.0, hu.max(0.012), h, hv.max(0.012), true);
        cano_z(o, z, "es_metal", [a[0], a[1], h], [b[0], b[1], h], 0.05, false); cano_z(o, z, "es_metal", [a[0], a[1], 0.04], [b[0], b[1], 0.04], 0.04, false);
        if lona { let adentro = if dv.abs() > du.abs() { [-(mu - cu).signum() * 0.05, 0.0] } else { [0.0, -(mv - cv).signum() * 0.05] };
            o.caja_zona(z, "es_hoja", "es_hoja", mu + adentro[0], mv + adentro[1], 0.1, hu.max(0.015), 1.9, hv.max(0.015), false); }
    };
    tramo(o, [cu - fu, cv - fv], [cu + fu, cv - fv], false); tramo(o, [cu - fu, cv + fv], [cu + fu, cv + fv], false);
    let (puerta0, puerta1) = (cv + 2.6, cv + 4.8);
    for su in [-1.0f32, 1.0] { let u = cu + su * fu;
        if su == camino { tramo(o, [u, cv - fv], [u, puerta0], true); tramo(o, [u, puerta1], [u, cv + fv], true); cano_z(o, z, "es_metal", [u, puerta0, h], [u, puerta1, h], 0.05, false); }
        else { tramo(o, [u, cv - fv], [u, cv + fv], true); } }
    // (la red: postes afuera de la línea de dobles, la malla, la faja blanca y la cinta del medio)
    for w in [cv - a / 2.0 - 0.9, cv + a / 2.0 + 0.9] { o.cono("es_metal", zona_a_mundo(z, cu, w, 0.0), 0.05, 0.05, 1.07, 8, true, true); }
    o.caja_zona(z, "red_malla", "red_malla", cu, cv, 0.02, 0.012, 0.9, a / 2.0 + 0.9, true);
    o.caja_zona(z, "blanco", "blanco", cu, cv, 0.92, 0.025, 0.07, a / 2.0 + 0.9, true); o.caja_zona(z, "blanco", "blanco", cu, cv, 0.02, 0.02, 0.92, 0.025, false);
    // (la silla del juez: patas, escalones, asiento y respaldo, junto a un poste)
    let (ju, jv) = (cu, cv - a / 2.0 - 1.6);
    for (du, dv) in [(-0.3f32, -0.3f32), (0.3, -0.3), (-0.3, 0.3), (0.3, 0.3)] { cano_z(o, z, "es_metal", [ju + du, jv + dv, 0.0], [ju + du * 0.7, jv + dv * 0.7, 1.6], 0.05, false); }
    for k in 1..5 { let y = k as f32 * 0.35; cano_z(o, z, "es_metal", [ju - 0.28, jv + 0.3 - y * 0.06, y], [ju + 0.28, jv + 0.3 - y * 0.06, y], 0.035, false); }
    o.caja_zona(z, "es_silla", "es_silla", ju, jv, 1.6, 0.3, 0.06, 0.3, true); o.caja_zona(z, "es_silla", "es_silla", ju, jv - 0.27, 1.66, 0.3, 0.6, 0.03, false);
    for s in [-1.0f32, 1.0] { banco_z(o, z, cu + s * 2.8, cv + a / 2.0 + 1.5, 2.2, 1.0); }
}
/// vóley: postes acolchados, red con faja arriba y abajo, antenas rojas y blancas, el banquito del árbitro y vallas bajas
fn voley_cancha(o: &mut Obra, z: usize, cu: f32, cv: f32, l: f32, a: f32, camino: f32) {
    for w in [cv - a / 2.0 - 1.0, cv + a / 2.0 + 1.0] { o.cono("es_metal", zona_a_mundo(z, cu, w, 0.0), 0.06, 0.06, 2.6, 8, true, true); o.cono("es_azul", zona_a_mundo(z, cu, w, 0.0), 0.14, 0.14, 1.9, 12, true, true); }
    o.caja_zona(z, "red_malla", "red_malla", cu, cv, 1.48, 0.012, 0.88, a / 2.0 + 1.0, true);
    o.caja_zona(z, "blanco", "blanco", cu, cv, 2.36, 0.025, 0.07, a / 2.0 + 1.0, true); o.caja_zona(z, "blanco", "blanco", cu, cv, 1.43, 0.02, 0.05, a / 2.0 + 1.0, false);
    for w in [cv - a / 2.0, cv + a / 2.0] { for k in 0..18 { let y = 1.43 + k as f32 * 0.1; cano_z(o, z, if k % 2 == 0 { "es_rojo" } else { "blanco" }, [cu, w, y], [cu, w, y + 0.1], 0.025, false); } }
    // (el árbitro: una tarima con escalones junto al poste)
    let jv = cv - a / 2.0 - 1.7; o.caja_zona(z, "es_metal", "es_silla", cu, jv, 0.0, 0.35, 1.1, 0.35, true);
    o.caja_zona(z, "es_metal", "es_silla", cu, jv - 0.5, 0.0, 0.3, 0.55, 0.15, false);
    o.caja_zona(z, "es_silla", "es_silla", cu, jv - 0.2, 1.1, 0.3, 0.7, 0.03, false);
    // (vallas bajas alrededor, con un hueco del lado del camino)
    let (bu, bv) = (l / 2.0 + 2.6, a / 2.0 + 2.6);
    for sv in [-1.0f32, 1.0] { o.caja_zona(z, "es_azul", "blanco", cu, cv + sv * bv, 0.0, bu, 0.6, 0.06, true); }
    for su in [-1.0f32, 1.0] { let u = cu + su * bu;
        if su == camino { o.caja_zona(z, "es_azul", "blanco", u, cv - (bv + 1.5) / 2.0, 0.0, 0.06, 0.6, (bv - 1.5) / 2.0, true); o.caja_zona(z, "es_azul", "blanco", u, cv + (bv + 1.5) / 2.0, 0.0, 0.06, 0.6, (bv - 1.5) / 2.0, true); }
        else { o.caja_zona(z, "es_azul", "blanco", u, cv, 0.0, 0.06, 0.6, bv, true); } }
    for s in [-1.0f32, 1.0] { banco_z(o, z, cu + s * 3.5, cv + bv + 1.0, 2.0, 1.0); }
}

/// un edificio rectangular de la zona `z` (paredes con un hueco de puerta al frente —hacia v0—, techo, piso), con ventanas
fn edificio(o: &mut Obra, z: usize, cu: f32, cv: f32, hu: f32, hv: f32, alto: f32, fachada: &str, piso: &str, nombre: &str) {
    let (u0, u1, v0, v1) = (cu - hu, cu + hu, cv - hv, cv + hv); let g = 0.6;
    o.piso_zona(z, piso, u0, u1, v0, v1, 0.06);
    o.pared_zona(z, fachada, u0, v1, u1, v1, 0.0, alto, g);
    o.pared_zona(z, fachada, u0, v0, u0, v1, 0.0, alto, g); o.pared_zona(z, fachada, u1, v0, u1, v1, 0.0, alto, g);
    o.pared_zona(z, fachada, u0, v0, cu - 2.5, v0, 0.0, alto, g); o.pared_zona(z, fachada, cu + 2.5, v0, u1, v0, 0.0, alto, g);
    o.pared_zona(z, fachada, cu - 2.5, v0, cu + 2.5, v0, 3.6, alto - 3.6, g);
    o.caja_zona(z, "blanco", "aero", cu, cv, alto, hu + 0.5, 0.5, hv + 0.5, true);
    // (el cielorraso: la caja del techo no tiene cara de abajo y desde adentro se veía el cielo)
    o.quad_hacia("yeso", [zona_a_mundo(z, u0, v0, alto - 0.01), zona_a_mundo(z, u1, v0, alto - 0.01), zona_a_mundo(z, u1, v1, alto - 0.01), zona_a_mundo(z, u0, v1, alto - 0.01)], [0.0, -1.0, 0.0], false);
    // (ventanas: franjas de vidrio en los costados)
    for s in [-1.0f32, 1.0] { let u = cu + s * (hu + 0.32); let mut v = v0 + 3.0;
        while v < v1 - 3.0 { o.caja_zona(z, "ventana", "ventana", u, v + 1.5, 1.4, 0.02, 1.6, 1.2, false); v += 5.0; } }
    detalles_edificio(o, z, cu, cv, hu, hv, alto, fachada, nombre);
}
/// lo que hace que un edificio no sea una caja: zócalo de piedra, cornisa y pilares, techo a dos aguas nevado con alero y
/// luces en los bordes, chimenea, el marco de la puerta con su toldo de caramelo y escalón, ventanas al frente, faroles,
/// coronas y el cartel con el nombre en letras que brillan
fn detalles_edificio(o: &mut Obra, z: usize, cu: f32, cv: f32, hu: f32, hv: f32, alto: f32, fachada: &str, nombre: &str) {
    let (u0, u1, v0, v1) = (cu - hu, cu + hu, cv - hv, cv + hv); let g = 0.6; let az = ZONAS[z].1.to_radians(); let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y);
    let dir = |u: f32, v: f32, y: f32| sub(zm(u, v, y), zm(0.0, 0.0, 0.0));
    for (a, b) in [((u0, v1), (u1, v1)), ((u0, v0), (u0, v1)), ((u1, v0), (u1, v1)), ((u0, v0), (cu - 2.6, v0)), ((cu + 2.6, v0), (u1, v0))] {
        o.pared_zona(z, "adoquin", a.0, a.1, b.0, b.1, 0.0, 0.9, g + 0.45); }
    for (a, b) in [((u0 - 0.3, v1), (u1 + 0.3, v1)), ((u0, v0 - 0.3), (u0, v1 + 0.3)), ((u1, v0 - 0.3), (u1, v1 + 0.3)), ((u0 - 0.3, v0), (u1 + 0.3, v0))] {
        o.pared_zona(z, "perla", a.0, a.1, b.0, b.1, alto - 0.7, 0.7, g + 0.6); }
    let n = ((u1 - u0) / 7.0).round().max(2.0) as usize;
    for k in 0..=n { let u = u0 + (u1 - u0) * k as f32 / n as f32; if (u - cu).abs() < 3.2 && k != 0 && k != n { continue; } o.caja_zona(z, "perla", "perla", u, v0 - 0.1, 0.0, 0.4, alto - 0.7, 0.5, false); }
    let n = ((v1 - v0) / 7.0).round().max(2.0) as usize;
    for k in 0..=n { let v = v0 + (v1 - v0) * k as f32 / n as f32; for u in [u0, u1] { o.caja_zona(z, "perla", "perla", u, v, 0.0, 0.5, alto - 0.7, 0.4, false); } }
    let (ya, hr) = (alto + 0.5, (hu * 0.42).min(7.0)); let yc = ya + hr; let (eu, ev) = (0.9, 0.9);
    for s in [-1.0f32, 1.0] { let ue = if s < 0.0 { u0 - eu } else { u1 + eu };
        let q = [zm(ue, v0 - ev, ya - 0.35), zm(ue, v1 + ev, ya - 0.35), zm(cu, v1 + ev, yc), zm(cu, v0 - ev, yc)];
        o.quad_hacia("techo", q, mas(dir(s, 0.0, 0.0), [0.0, 1.0, 0.0]), false);
        o.quad_hacia("madera", q.map(|p| [p[0], p[1] - 0.1, p[2]]), [0.0, -1.0, 0.0], false);
        o.viga("nieve", zm(ue, v0 - ev, ya - 0.4), zm(ue, v1 + ev, ya - 0.4), 0.3, false);
        o.luces(zm(ue, v0 - ev - 0.1, ya - 0.45), zm(cu, v0 - ev - 0.1, yc - 0.1), 0.0, (hu * 1.2) as usize); }
    for (v, s) in [(v0, -1.0f32), (v1, 1.0)] { o.tri_hacia(fachada, [zm(u0, v, ya - 0.02), zm(u1, v, ya - 0.02), zm(cu, v, yc - 0.1)], dir(0.0, s, 0.0)); }
    o.viga("nieve", zm(cu, v0 - ev - 0.1, yc + 0.12), zm(cu, v1 + ev + 0.1, yc + 0.12), 0.55, false);
    o.corona(zm(cu, v0 - 0.4, ya + hr * 0.45), az + PI, (hr * 0.22).clamp(0.6, 1.4));
    let (chu, chv) = (cu + hu * 0.45, v1 - hv * 0.3); o.caja_zona(z, "adoquin", "roca", chu, chv, ya - 0.5, 0.55, hr * 0.7 + 1.6, 0.55, false);
    o.humos.push(zm(chu, chv, ya + hr * 0.7 + 1.4));
    for (a, b) in [((cu - 2.6, 0.0), (cu - 2.6, 3.8)), ((cu + 2.6, 0.0), (cu + 2.6, 3.8)), ((cu - 2.8, 3.8), (cu + 2.8, 3.8))] { o.viga("oro", zm(a.0, v0 - 0.4, a.1), zm(b.0, v0 - 0.4, b.1), 0.3, false); }
    o.quad_hacia("caramelo", [zm(cu - 3.4, v0 - 0.3, 4.6), zm(cu + 3.4, v0 - 0.3, 4.6), zm(cu + 3.4, v0 - 2.2, 4.0), zm(cu - 3.4, v0 - 2.2, 4.0)], mas(dir(0.0, -1.0, 0.0), [0.0, 1.0, 0.0]), false);
    o.luces(zm(cu - 3.4, v0 - 2.25, 3.9), zm(cu + 3.4, v0 - 2.25, 3.9), 0.0, 14);
    for k in 0..2 { o.caja_zona(z, "adoquin", "nieve", cu, v0 - 0.9 - k as f32 * 0.7, 0.0, 2.8, 0.36 - k as f32 * 0.18, 0.35, true); }
    for s in [-1.0f32, 1.0] { o.farol(zm(cu + s * 4.2, v0 - 1.8, 0.0), false); o.abeto(zm(cu + s * 5.8, v0 - 1.6, 0.0), 2.2, 8, 4, false, (cu.abs() + s * 3.0) as u32); }
    let mut u = u0 + 3.0; while u < u1 - 2.5 { if (u - cu).abs() > 5.0 { o.ventana(zm(u, v0 - g / 2.0, 2.2), az + PI, "regalo_r", 1.6); o.ventana(zm(u, v0 - g / 2.0, alto - 2.4), az + PI, "regalo_v", 1.3); } u += 5.0; }
    let px = (hu * 0.02).clamp(0.24, 0.42); o.cartel(nombre, zm(cu, v0 - g / 2.0 - 0.55, 4.9 + px * 1.5), az + PI, px);
}

/// zona 3: la zona social (cine, casa de arte, juegos con autitos chocones, arboleda, escuela de 2 pisos y 16 aulas, música)
fn zona_social(o: &mut Obra) {
    let z = 2; let (_, _, v0, v1, hw) = ZONAS[z]; pasillo(o, z, v0);
    piso_con_hueco(o, z, "suelo_pasto", [-hw, hw, v0, v1], HUECO_CINE, 0.02); cerco(o, z, 7.0);
    // (los caminos)
    o.piso_zona(z, "suelo_piedra", -4.0, 4.0, v0, v1 - 2.0, 0.05); o.piso_zona(z, "suelo_piedra", -hw + 2.0, hw - 2.0, 262.0, 268.0, 0.05); o.piso_zona(z, "suelo_piedra", -hw + 2.0, hw - 2.0, 340.0, 346.0, 0.05);
    cine(o);
    // —— la casa de arte (al este): taller con 8 caballetes y galería; la calle de las artes la une con el camino ——
    let (au, av) = (62.0, 222.0); edificio(o, z, au, av, 16.0, 14.0, 7.0, "jengibre", "madera", "ARTE");
    casa_arte(o); calle_artes(o);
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
    detalles_escuela(o, z, 0.0, 385.0);
    // —— la sala de música (al este, en el medio) ——
    sala_musica(o);
    social_relleno(o);
}

/// la escuela: 72 × 42 m, dos pisos de 4 m y un pasillo de 6 m en el medio a lo largo, con 4 aulas de cada lado por piso
/// (16). Abajo, la puerta principal da a un hall (alfombra, vitrina de trofeos, banco) que lleva al pasillo; arriba se
/// entra por la escalera de afuera, del lado oeste. Adentro: paredes de yeso, pisos de madera y baldosas, techo blanco con
/// paneles de luz; en el pasillo, lockers de colores, carteleras y puertas con marco; en cada aula, el pizarrón con tiza y
/// reloj, el escritorio del docente con el globo, 16 bancos con su silla, la biblioteca, ventanas y una planta
/// los carteles del pasillo de la escuela: (título, abajo, fondo, letra)
const CARTELES_ESC: [(&str, &str, &str, &str); 5] = [("JUPITER", "FERIA", "es_marino", "es_amarillo"), ("LEE!", "LIBROS", "pl_verde", "blanco"), ("FUTBOL", "TORNEO", "es_rojo", "blanco"), ("ARTE", "CLUB", "pl_lila", "es_amarillo"), ("CIENCIA", "LAB", "es_turq_osc", "blanco")];
/// un zócalo pintado (de 1 m) con su franja de arriba, pegado a una pared a lo largo de a → b
fn zocalo(o: &mut Obra, z: usize, bajo: &str, franja: &str, a: (f32, f32), b: (f32, f32), yb: f32) {
    if (b.0 - a.0).abs() + (b.1 - a.1).abs() < 0.2 { return; }
    o.pared_zona(z, bajo, a.0, a.1, b.0, b.1, yb, 1.0, 0.02);
    o.pared_zona(z, franja, a.0, a.1, b.0, b.1, yb + 1.0, 0.12, 0.04);
}
/// una maceta de terracota con una planta de hojas grandes
fn maceta_escuela(o: &mut Obra, c: [f32; 3], k: i32) {
    o.cono("es_terracota", c, 0.2, 0.27, 0.42, 10, true, false); o.cono("es_terracota", [c[0], c[1] + 0.42, c[2]], 0.29, 0.29, 0.06, 10, true, false);
    for j in 0..7 { let h = hash(k, j, 55); let a = j as f32 / 7.0 * TAU + h; let r = 0.1 + h * 0.12;
        o.esfera(if j % 2 == 0 { "es_hoja" } else { "pino" }, [c[0] + a.sin() * r, c[1] + 0.62 + h * 0.35, c[2] + a.cos() * r], 0.16 + h * 0.06, 1.3, 6, false); }
}
/// un matafuego rojo apoyado contra la pared
fn matafuego(o: &mut Obra, c: [f32; 3]) {
    o.cono("es_rojo", [c[0], c[1] + 0.9, c[2]], 0.09, 0.09, 0.5, 10, true, false); o.esfera("es_rojo", [c[0], c[1] + 1.4, c[2]], 0.09, 0.6, 8, false);
    o.cono("es_marco", [c[0], c[1] + 1.43, c[2]], 0.03, 0.03, 0.1, 6, true, false);
}
/// la escuela por dentro, como la del video «Okay»: pasillo con damero turquesa, zócalo turquesa, lockers de colores, puertas de madera con
/// su cartel «AULA n», carteleras y carteles; las aulas con parquet, zócalo naranja, ventanas al atardecer, pizarrón verde dibujado y bancos azules
fn escuela(o: &mut Obra, z: usize, cu: f32, cv: f32) {
    let (hu, hv) = (36.0f32, 21.0f32); let alto = 4.0; let g = 0.5; let (u0, u1, v0, v1) = (cu - hu, cu + hu, cv - hv, cv + hv);
    let az = ZONAS[z].1.to_radians();
    let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y);
    o.piso_zona(z, "madera", u0, u1, v0, v1, 0.06);
    let (pa, pb) = (v0 + 10.5, v0 + 13.0);
    // (las ventanas: en los mismos lugares que las de afuera, cada 6 m salvo frente a la puerta)
    let ventanas: Vec<f32> = { let mut l = vec![]; let mut u = u0 + 4.0; while u < u1 - 3.0 { if (u - cu).abs() > 6.0 { l.push(u); } u += 6.0; } l };
    let libros = ["es_rojo", "es_azul", "es_amarillo", "pl_verde", "pl_lila", "papel"];
    let lockers = ["es_azul", "es_rojo", "es_azul", "es_amarillo"];
    let (ea, eb) = (u0 + 0.32, u1 - 0.32);
    let (tu, tf, nu, nf) = ("es_turquesa", "es_turq_osc", "es_naranja", "es_naranja_osc");
    let mut n_aula = 0;
    for piso in 0..2i32 { let y = piso as f32 * alto; let yb = y + if piso == 0 { 0.07 } else { 0.11 };
        // (las paredes de afuera, con la puerta principal abajo y la de la escalera arriba)
        o.pared_zona(z, "hielo_bloque", u0, v1, u1, v1, y, alto, g);
        o.pared_zona(z, "hielo_bloque", u1, v0, u1, v1, y, alto, g);
        if piso == 0 { o.pared_zona(z, "hielo_bloque", u0, v0, u0, v1, y, alto, g);
            o.pared_zona(z, "hielo_bloque", u0, v0, cu - 3.0, v0, y, alto, g); o.pared_zona(z, "hielo_bloque", cu + 3.0, v0, u1, v0, y, alto, g); o.pared_zona(z, "hielo_bloque", cu - 3.0, v0, cu + 3.0, v0, 3.2, alto - 3.2, g); }
        else { o.pared_zona(z, "hielo_bloque", u0, v0, u1, v0, y, alto, g);
            o.pared_zona(z, "hielo_bloque", u0, v0, u0, pa, y, alto, g); o.pared_zona(z, "hielo_bloque", u0, pb, u0, v1, y, alto, g); o.pared_zona(z, "hielo_bloque", u0, pa, u0, pb, y + 2.6, alto - 2.6, g); }
        // (por dentro, crema: un forro fino delante de las paredes de hielo)
        let f = 0.29;
        let forros: Vec<(f32, f32, f32, f32)> = if piso == 0 { vec![(u0 + f, v1 - f, u1 - f, v1 - f), (u1 - f, v0 + f, u1 - f, v1 - f), (u0 + f, v0 + f, u0 + f, v1 - f), (u0 + f, v0 + f, cu - 3.0, v0 + f), (cu + 3.0, v0 + f, u1 - f, v0 + f)] }
            else { vec![(u0 + f, v1 - f, u1 - f, v1 - f), (u1 - f, v0 + f, u1 - f, v1 - f), (u0 + f, v0 + f, u1 - f, v0 + f), (u0 + f, v0 + f, u0 + f, pa), (u0 + f, pb, u0 + f, v1 - f)] };
        for (a, b, c, d) in forros { o.pared_zona(z, "es_crema", a, b, c, d, y, alto - 0.2, 0.04); }
        // (el cielorraso de placas y el pasillo: damero brillante, zócalo turquesa en las puntas, paneles de luz cada 6 m)
        let yt = y + alto - 0.205;
        o.quad_hacia("es_cielorraso", [zm(u0, v0, yt), zm(u1, v0, yt), zm(u1, v1, yt), zm(u0, v1, yt)], [0.0, -1.0, 0.0], false);
        o.piso_zona(z, "es_damero", u0 + 0.3, u1 - 0.3, cv - 3.0, cv + 3.0, yb + 0.005);
        for ue in [ea, eb] { zocalo(o, z, tu, tf, (ue, cv - 2.88), (ue, cv + 2.88), yb); }
        let mut u = u0 + 3.0; while u < u1 - 2.0 { o.caja_zona(z, "es_metal", "es_metal", u, cv, yt - 0.04, 0.62, 0.04, 0.62, false); o.caja_zona(z, "luz_calida", "luz_calida", u, cv, yt - 0.06, 0.55, 0.03, 0.55, false); u += 6.0; }
        for uu in [cu - 24.0, cu, cu + 24.0] { o.luz(zm(uu, cv, y + 3.3), 16.0, [1.25, 1.18, 1.0]); }
        // (en las puntas: matafuegos, plantas y el reloj de aro rojo)
        matafuego(o, zm(ea + 0.12, cv + 1.6, yb)); matafuego(o, zm(eb - 0.12, cv - 1.6, yb));
        maceta_escuela(o, zm(ea + 0.45, cv - 2.3, yb), piso * 2); maceta_escuela(o, zm(eb - 0.45, cv + 2.3, yb), piso * 2 + 1);
        o.caja_zona(z, "es_rojo", "es_rojo", eb - 0.02, cv, y + 2.75, 0.02, 0.5, 0.25, false); o.caja_zona(z, "blanco", "blanco", eb - 0.03, cv, y + 2.79, 0.02, 0.42, 0.21, false);
        o.caja_zona(z, "es_marco", "es_marco", eb - 0.055, cv, y + 3.0, 0.005, 0.16, 0.01, false); o.caja_zona(z, "es_marco", "es_marco", eb - 0.055, cv - 0.06, y + 2.99, 0.005, 0.02, 0.07, false);
        for s in [-1.0f32, 1.0] { let vp = cv + s * 3.0; let gc = if s > 0.0 { az + PI } else { az };
            // (las aulas de este lado: abajo, del lado de la puerta, dejan el hall en el medio)
            let aulas: Vec<(f32, f32)> = if piso == 0 && s < 0.0 { vec![(u0, cu - 18.0), (cu - 18.0, cu - 3.0), (cu + 3.0, cu + 18.0), (cu + 18.0, u1)] } else { vec![(u0, cu - 18.0), (cu - 18.0, cu), (cu, cu + 18.0), (cu + 18.0, u1)] };
            for (k, &(ua, ub)) in aulas.iter().enumerate() { n_aula += 1;
                let um = (ua + ub) / 2.0; let vm = cv + s * 12.0; let vo = cv + s * hv;
                // (la pared del pasillo con la puerta en el medio y la que la separa de la de al lado)
                o.pared_zona(z, "es_crema", ua, vp, um - 1.0, vp, y, alto, 0.25); o.pared_zona(z, "es_crema", um + 1.0, vp, ub, vp, y, alto, 0.25);
                o.pared_zona(z, "es_crema", um - 1.0, vp, um + 1.0, vp, y + 2.4, alto - 2.4, 0.25);
                if k > 0 { o.pared_zona(z, "es_crema", ua, vp, ua, vo, y, alto, 0.25); }
                if k == 1 && piso == 0 && s < 0.0 { o.pared_zona(z, "es_crema", ub, vp, ub, vo, y, alto, 0.25); }
                o.piso_zona(z, "es_parquet", ua + 0.15, ub - 0.15, vp.min(vo) + if s > 0.0 { 0.15 } else { 0.3 }, vp.max(vo) - if s > 0.0 { 0.3 } else { 0.15 }, yb);
                // (los zócalos: turquesa del lado del pasillo, naranja adentro del aula)
                let (ci, ai, ao) = (vp - s * 0.14, vp + s * 0.14, vo - s * 0.32);
                let (la, lb) = (if k == 0 { ea } else { ua + 0.14 }, if ub >= u1 - 0.01 { eb } else { ub - 0.14 });
                zocalo(o, z, tu, tf, (ua.max(ea), ci), (um - 1.12, ci), yb); zocalo(o, z, tu, tf, (um + 1.12, ci), (ub.min(eb), ci), yb);
                zocalo(o, z, nu, nf, (la, ai), (um - 1.12, ai), yb); zocalo(o, z, nu, nf, (um + 1.12, ai), (lb, ai), yb); zocalo(o, z, nu, nf, (la, ao), (lb, ao), yb);
                for uu in [la, lb] { if piso == 1 && s < 0.0 && uu < u0 + 1.0 { zocalo(o, z, nu, nf, (uu, ai), (uu, pb), yb); zocalo(o, z, nu, nf, (uu, pa), (uu, ao), yb); }
                    else { zocalo(o, z, nu, nf, (uu, ai), (uu, ao), yb); } }
                // (la puerta: marco oscuro, la hoja de madera abierta con su ventanita celeste y el picaporte; arriba, el cartel azul «AULA n»)
                for du in [-1.06f32, 1.06] { o.caja_zona(z, "es_marco", "es_marco", um + du, vp, y, 0.07, 2.47, 0.17, false); }
                o.caja_zona(z, "es_marco", "es_marco", um, vp, y + 2.4, 1.13, 0.12, 0.17, false);
                o.piso_zona(z, "es_marco", um - 1.0, um + 1.0, vp - 0.17, vp + 0.17, yb + 0.008);
                let vh = vp + s * 0.62;
                o.caja_zona(z, "es_puerta", "es_puerta", um + 0.93, vh, yb, 0.03, 2.3, 0.45, false);
                o.caja_zona(z, "es_celeste", "es_celeste", um + 0.93, vh, yb + 1.35, 0.035, 0.6, 0.22, false);
                for yy in [1.31f32, 1.95] { o.caja_zona(z, "es_marco", "es_marco", um + 0.93, vh, yb + yy, 0.04, 0.04, 0.26, false); }
                o.caja_zona(z, "cromo2", "cromo2", um + 0.93, vp + s * 0.97, yb + 1.0, 0.07, 0.03, 0.03, false);
                o.caja_zona(z, "es_marino", "es_marino", um, vp - s * 0.15, y + 2.6, 0.55, 0.3, 0.015, false);
                o.letrero(&format!("AULA {}", n_aula), zm(um, vp - s * 0.18, y + 2.665), gc, 0.024, "blanco");
                // (los lockers contra la pared del pasillo, uno de cada color, con rejillas y manija; arriba una cartelera de corcho o un cartel)
                let vl = vp - s * 0.35; let fv = vl - s * 0.226;
                for (banco, (a, b)) in [(ua.max(ea) + 0.4, um - 1.5), (um + 1.5, ub.min(eb) - 0.4)].into_iter().enumerate() { if b - a < 1.0 { continue; }
                    let n = ((b - a) / 0.5).floor().max(1.0) as i32; let w = (b - a) / n as f32;
                    for j in 0..n { let uj = a + (j as f32 + 0.5) * w; let c = lockers[((j + k as i32 * 3 + piso + banco as i32) % 4) as usize];
                        o.caja_zona(z, c, c, uj, vl, yb, w / 2.0 - 0.01, 1.85, 0.22, true);
                        for r in 0..3 { o.caja_zona(z, "es_marco", "es_marco", uj, fv, yb + 1.5 + r as f32 * 0.07, w * 0.28, 0.022, 0.006, false); }
                        o.caja_zona(z, "cromo2", "cromo2", uj + w * 0.3, fv, yb + 0.92, 0.014, 0.17, 0.012, false); }
                    o.caja_zona(z, "es_metal", "es_metal", (a + b) / 2.0, vl, yb, (b - a) / 2.0, 0.08, 0.225, false);
                    let cm = (a + b) / 2.0; let hw = ((b - a) / 2.0 - 0.6).clamp(0.6, 2.0);
                    if banco == 0 {
                        o.caja_zona(z, "es_marco", "es_marco", cm, vp - s * 0.14, y + 2.2, hw + 0.06, 0.95, 0.02, false);
                        o.caja_zona(z, "es_corcho", "es_corcho", cm, vp - s * 0.16, y + 2.25, hw, 0.85, 0.01, false);
                        for j in 0..6u32 { let h = hash(k as i32 * 7 + j as i32, piso * 13 + (s > 0.0) as i32, 77); let pu = cm - hw + 0.3 + (2.0 * hw - 0.6) * (j as f32 + 0.5) / 6.0;
                            o.caja_zona(z, ["papel", "pl_amarillo", "pl_rosa", "papel", "pl_verde", "pl_lila"][j as usize], "papel", pu, vp - s * 0.172, y + 2.35 + h * 0.35, 0.13 + h * 0.06, 0.28 + h * 0.08, 0.004, false);
                            o.caja_zona(z, "es_rojo", "es_rojo", pu, vp - s * 0.178, y + 2.58 + h * 0.43, 0.012, 0.024, 0.006, false); }
                    } else {
                        let (t1, t2, fondo, letra) = CARTELES_ESC[(k + piso as usize * 2 + (s > 0.0) as usize * 3) % 5];
                        o.caja_zona(z, "es_marco", "es_marco", cm, vp - s * 0.14, y + 2.12, 0.9, 1.06, 0.02, false);
                        o.caja_zona(z, fondo, fondo, cm, vp - s * 0.16, y + 2.15, 0.85, 1.0, 0.01, false);
                        o.letrero(t1, zm(cm, vp - s * 0.19, y + 2.75), gc, 0.036, letra);
                        o.caja_zona(z, letra, letra, cm, vp - s * 0.172, y + 2.62, 0.7, 0.025, 0.004, false);
                        o.letrero(t2, zm(cm, vp - s * 0.19, y + 2.32), gc, 0.026, letra); } }
                // (adentro, sobre la pared del pasillo: dibujos de los chicos)
                for (a, b) in [(la + 0.8, um - 1.4), (um + 1.4, lb - 0.8)] { if b - a < 1.0 { continue; }
                    for j in 0..3 { let uj = a + (b - a) * (j as f32 + 0.5) / 3.0; let h = hash(n_aula * 5 + j, piso, 78);
                        o.caja_zona(z, "papel", "papel", uj, ai + s * 0.012, y + 1.45 + h * 0.2, 0.3, 0.42, 0.004, false);
                        o.caja_zona(z, libros[(j as usize + n_aula as usize) % 5], "papel", uj - 0.05, ai + s * 0.017, y + 1.52 + h * 0.2, 0.16, 0.2, 0.003, false);
                        o.caja_zona(z, "es_amarillo", "es_amarillo", uj + 0.16, ai + s * 0.018, y + 1.7 + h * 0.2, 0.06, 0.1, 0.003, false); } }
                // (el pizarrón verde en la pared de un costado: dibujado con tiza, marco, bandeja con tizas, «TAREA» y el reloj arriba)
                let dw = if k == 0 { 0.31 } else { 0.14 }; let ub_ = ua + dw;
                o.caja_zona(z, "es_pizarra", "es_pizarra", ub_ + 0.03, vm, y + 0.95, 0.03, 1.35, 3.0, false);
                for vv in [vm - 3.04, vm + 3.04] { o.caja_zona(z, "es_marco", "es_marco", ub_ + 0.04, vv, y + 0.9, 0.04, 1.45, 0.04, false); }
                o.caja_zona(z, "es_marco", "es_marco", ub_ + 0.04, vm, y + 2.3, 0.04, 0.05, 3.08, false);
                o.caja_zona(z, "es_marco", "es_marco", ub_ + 0.09, vm, y + 0.9, 0.09, 0.05, 3.08, false);
                for j in 0..3 { o.caja_zona(z, "blanco", "blanco", ub_ + 0.1, vm - 1.5 + j as f32 * 0.25, y + 0.95, 0.012, 0.024, 0.05, false); }
                o.caja_zona(z, "es_marino", "es_amarillo", ub_ + 0.1, vm + 1.0, y + 0.95, 0.04, 0.05, 0.11, false);
                o.letrero("TAREA", zm(ub_ + 0.075, vm + 2.4, y + 2.0), az + PI / 2.0, 0.03, "blanco");
                o.caja_zona(z, "es_rojo", "es_rojo", ub_ + 0.02, vm, y + 2.58, 0.02, 0.5, 0.25, false); o.caja_zona(z, "blanco", "blanco", ub_ + 0.03, vm, y + 2.62, 0.02, 0.42, 0.21, false);
                o.caja_zona(z, "es_marco", "es_marco", ub_ + 0.055, vm, y + 2.83, 0.006, 0.16, 0.012, false); o.caja_zona(z, "es_marco", "es_marco", ub_ + 0.055, vm + 0.06, y + 2.82, 0.006, 0.012, 0.11, false);
                // (el escritorio del docente, su silla, el globo terráqueo, libros y la manzana)
                let ud = ua + dw + 2.6;
                o.caja_zona(z, "es_puerta", "es_puerta", ud, vm, yb + 0.72, 0.45, 0.05, 0.9, true);
                o.caja_zona(z, "es_puerta", "es_puerta", ud + 0.4, vm, yb, 0.04, 0.72, 0.88, false);
                for sv in [-1.0f32, 1.0] { o.caja_zona(z, "es_puerta", "es_puerta", ud, vm + sv * 0.84, yb, 0.42, 0.72, 0.04, false); }
                o.caja_zona(z, "es_silla", "es_silla", ud - 0.75, vm, yb + 0.45, 0.24, 0.05, 0.24, false); o.caja_zona(z, "es_silla", "es_silla", ud - 0.97, vm, yb + 0.5, 0.03, 0.55, 0.22, false);
                o.caja_zona(z, "es_metal", "es_metal", ud - 0.75, vm, yb, 0.03, 0.45, 0.03, false);
                o.caja_zona(z, "es_metal", "es_metal", ud, vm - 0.6, yb + 0.77, 0.08, 0.03, 0.08, false); o.caja_zona(z, "es_metal", "es_metal", ud, vm - 0.6, yb + 0.8, 0.012, 0.14, 0.012, false);
                o.esfera("pl_azul", zm(ud, vm - 0.6, yb + 1.08), 0.16, 1.0, 12, false); o.esfera("pl_verde", zm(ud + 0.04, vm - 0.56, yb + 1.12), 0.09, 0.7, 8, false);
                for j in 0..3 { o.caja_zona(z, libros[j], libros[j], ud + 0.05, vm + 0.4, yb + 0.77 + j as f32 * 0.05, 0.14, 0.045, 0.1, false); }
                o.esfera("bola_roja", zm(ud - 0.1, vm + 0.1, yb + 0.83), 0.055, 1.0, 8, false);
                // (los bancos: 4 filas de 4, tapa de madera, patas grises y sillas azules; miran al pizarrón; algunas mochilas)
                for r in 0..4 { for c in 0..4 { let up = ud + 2.4 + r as f32 * 2.4; let vv = vm + (c as f32 - 1.5) * 2.3 * s; if up > ub - 2.2 { continue; }
                    o.caja_zona(z, "es_puerta", "es_puerta", up, vv, yb + 0.7, 0.28, 0.035, 0.36, true);
                    for (du, dv) in [(-0.24f32, -0.32f32), (0.24, -0.32), (-0.24, 0.32), (0.24, 0.32)] { o.caja_zona(z, "es_metal", "es_metal", up + du, vv + dv, yb, 0.018, 0.7, 0.018, false); }
                    o.caja_zona(z, "es_metal", "es_metal", up - 0.04, vv, yb + 0.52, 0.2, 0.02, 0.3, false);
                    let us = up + 0.56; o.caja_zona(z, "es_silla", "es_silla", us, vv, yb + 0.42, 0.2, 0.04, 0.2, false); o.caja_zona(z, "es_silla", "es_silla", us + 0.19, vv, yb + 0.6, 0.025, 0.32, 0.19, false);
                    for (du, dv) in [(-0.17f32, -0.17f32), (0.17, -0.17), (-0.17, 0.17), (0.17, 0.17)] { o.caja_zona(z, "es_metal", "es_metal", us + du, vv + dv, yb, 0.014, 0.42, 0.014, false); }
                    o.caja_zona(z, "es_metal", "es_metal", us + 0.19, vv, yb + 0.46, 0.014, 0.16, 0.12, false);
                    if (r * 4 + c + k) % 3 == 0 { o.caja_zona(z, libros[(r * 3 + c) % 6], "papel", up - 0.05, vv + 0.1, yb + 0.735, 0.1, 0.03, 0.14, false); }
                    if (r * 5 + c * 3 + k) % 4 == 1 { let m = libros[(r + c * 2 + k) % 5]; o.caja_zona(z, m, m, us + 0.05, vv + 0.42, yb, 0.11, 0.36, 0.16, false);
                        o.caja_zona(z, m, m, us - 0.08, vv + 0.42, yb + 0.06, 0.03, 0.16, 0.12, false); o.caja_zona(z, "es_marco", "es_marco", us + 0.05, vv + 0.42, yb + 0.3, 0.115, 0.03, 0.165, false); } } }
                // (la biblioteca contra la pared del fondo, con libros de colores)
                let dwb = if ub >= u1 - 0.01 { 0.31 } else { 0.14 }; let ul = ub - dwb - 0.2;
                o.caja_zona(z, "madera_roja", "madera_roja", ul, vm, yb, 0.2, 1.9, 1.5, true);
                for sh in 0..3 { let ys = yb + 0.12 + sh as f32 * 0.6; let mut vv = vm - 1.38;
                    let mut j = 0u32; while vv < vm + 1.3 { let h = hash(j as i32 + sh * 40, k as i32 + piso * 5, 13 + (s > 0.0) as u32); let w = 0.04 + h * 0.05;
                        o.caja_zona(z, libros[(j as usize + sh as usize) % 6], "papel", ul - 0.21, vv + w, ys, 0.14, 0.32 + h * 0.18, w * 0.9, false); vv += w * 2.0 + 0.01; j += 1; } }
                // (las ventanas de la pared de afuera dan al atardecer: marco crema, alféizar y parteluz)
                let vw = vo - s * 0.33;
                for &uw in ventanas.iter().filter(|&&w| w > ua + 1.4 && w < ub - 1.4) {
                    o.caja_zona(z, "es_atardecer", "es_atardecer", uw, vw, y + 1.1, 1.2, 1.7, 0.012, false);
                    o.caja_zona(z, "madera_blanca", "madera_blanca", uw, vw - s * 0.06, y + 1.02, 1.36, 0.07, 0.13, false);
                    o.caja_zona(z, "madera_blanca", "madera_blanca", uw, vw - s * 0.02, y + 2.8, 1.3, 0.07, 0.04, false);
                    for du in [-1.25f32, 0.0, 1.25] { o.caja_zona(z, "madera_blanca", "madera_blanca", uw + du, vw - s * 0.02, y + 1.1, 0.045, 1.7, 0.04, false); }
                    o.caja_zona(z, "madera_blanca", "madera_blanca", uw, vw - s * 0.02, y + 1.95, 1.25, 0.04, 0.035, false); }
                maceta_escuela(o, zm(ub - dwb - 0.6, vo - s * 0.75, yb), n_aula);
                // (los paneles de luz del aula y su luz cálida de la tarde)
                for (du, dv) in [(-4.0f32, -4.0f32), (4.0, -4.0), (-4.0, 4.0), (4.0, 4.0)] { o.caja_zona(z, "es_metal", "es_metal", um + du, vm + dv * 0.8, yt - 0.04, 0.62, 0.04, 0.62, false); o.caja_zona(z, "luz_calida", "luz_calida", um + du, vm + dv * 0.8, yt - 0.06, 0.55, 0.03, 0.55, false); }
                o.luz(zm(um, vm, y + 3.3), 14.0, [1.35, 1.15, 0.9]);
            }
        }
        // (el hall de abajo: damero, alfombra hasta el pasillo, la vitrina con copas, un banco, plantas y el estandarte «ESCUELA»)
        if piso == 0 {
            o.piso_zona(z, "es_damero", cu - 2.9, cu + 2.9, v0 + 0.3, cv - 3.1, yb);
            o.piso_zona(z, "alfombra", cu - 1.2, cu + 1.2, v0 + 0.3, cv - 2.9, yb + 0.012);
            for uu in [cu - 3.0 + 0.14, cu + 3.0 - 0.14] { zocalo(o, z, tu, tf, (uu, v0 + 0.32), (uu, cv - 3.14), yb); }
            o.caja_zona(z, "es_marco", "es_marco", cu - 2.5, cv - 10.0, yb, 0.3, 0.9, 2.0, true);
            o.caja_zona(z, "vidrio_aero", "vidrio_aero", cu - 2.5, cv - 10.0, yb + 0.9, 0.28, 1.3, 1.95, false);
            for j in 0..4 { let vv = cv - 11.5 + j as f32; o.cono("oro", zm(cu - 2.5, vv, yb + 0.92), 0.08, 0.05, 0.25, 8, true, false); o.esfera("oro", zm(cu - 2.5, vv, yb + 1.25 + (j % 2) as f32 * 0.05), 0.11, 1.1, 8, false); }
            o.caja_zona(z, "es_metal", "es_silla", cu + 2.6, cv - 10.0, yb, 0.25, 0.45, 1.6, true);
            for vv in [v0 + 1.2, cv - 4.0] { maceta_escuela(o, zm(cu + 2.3, vv, yb), 40 + vv as i32); }
            o.caja_zona(z, "es_marino", "es_marino", cu, cv - 3.2, y + 2.7, 2.6, 0.9, 0.03, false);
            o.letrero("ESCUELA", zm(cu, cv - 3.265, y + 2.95), az + PI, 0.06, "es_amarillo");
        }
    }
    // (las losas entre pisos y el techo plano de arriba)
    o.caja_zona(z, "blanco", "madera", cu, cv, alto - 0.2, hu, 0.3, hv, true);
    let yt2 = 2.0 * alto - 0.2; o.quad_hacia("es_cielorraso", [zm(u0, v0, yt2), zm(u1, v0, yt2), zm(u1, v1, yt2), zm(u0, v1, yt2)], [0.0, -1.0, 0.0], false);
    // (la escalera de afuera, pegada a la pared oeste, su descanso frente a la puerta de arriba y la baranda turquesa)
    for e in 0..16 { o.caja_zona(z, "madera", "cromo", u0 - 1.6, pa - 9.5 + e as f32 * 0.55, 0.0, 1.2, 0.25 * (e + 1) as f32, 0.28, true); }
    o.caja_zona(z, "madera", "madera", u0 - 1.6, (pa + pb) / 2.0, 0.0, 1.2, alto, (pb - pa) / 2.0 + 0.3, true);
    for e in (0..16).step_by(2) { o.caja_zona(z, tu, tu, u0 - 2.72, pa - 9.5 + e as f32 * 0.55, 0.25 * (e + 1) as f32, 0.03, 0.95, 0.03, false); }
    o.viga(tu, zm(u0 - 2.72, pa - 9.5, 1.2), zm(u0 - 2.72, pa - 9.5 + 15.0 * 0.55, 4.95), 0.05, false);
}

/// zona 4: el PvP (libre: se puede construir; sin nucleares). Coberturas, rampas y torres
fn zona_pvp(o: &mut Obra) {
    let z = 3; let (_, _, v0, v1, hw) = ZONAS[z]; pasillo(o, z, v0);
    o.piso_zona(z, "suelo", -hw, hw, v0, v1, 0.03); cerco(o, z, 10.0);
    for (u, v) in [(-40.0f32, v0 + 45.0), (40.0, v0 + 45.0), (0.0, v0 + 95.0), (-45.0, v1 - 25.0), (45.0, v1 - 25.0)] {
        o.caja_zona(z, "ladrillo", "aero", u, v, 0.0, 3.0, 6.0, 3.0, true);
        for e in 0..12 { o.caja_zona(z, "cromo", "hielo", u + 3.5 + e as f32 * 0.0, v - 3.0 + e as f32 * 0.5, 0.0, 0.5, 0.5 * (e + 1) as f32, 0.25, true); }
        o.farol(zona_a_mundo(z, u, v, 6.0), true);
    }
    let mut res = vec![[-7.0, 7.0, v0, v0 + 16.0]];
    for (u, v) in [(-40.0f32, v0 + 45.0), (40.0, v0 + 45.0), (0.0, v0 + 95.0), (-45.0, v1 - 25.0), (45.0, v1 - 25.0)] { res.push([u - 4.5, u + 5.5, v - 4.5, v + 4.5]); }
    rellenar(o, z, [-hw + 3.0, hw - 3.0, v0 + 3.0, v1 - 3.0], 0.0, &res, &[(Cosa::Casa, 13), (Cosa::Contenedor, 10), (Cosa::Muro, 20), (Cosa::Cajas, 8), (Cosa::Bolsas, 14), (Cosa::Barricada, 10), (Cosa::Torre, 3), (Cosa::Cajas, 8), (Cosa::Barril, 16), (Cosa::Abeto, 30), (Cosa::Roca, 14), (Cosa::Monticulo, 10)], 950);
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
        let o = if nombre == pvp::OBRA { pvp::armar_obra() } else if nombre == pvp::JBS { pvp::armar_jbs() } else if let Some(j) = pvp::juego_de(nombre) { pvp::armar_jbs_juego(j) } else { match pvp::indice(nombre) { Some(k) => pvp::armar(k), None => armar() } };
        let mut datos: Vec<u8> = vec![]; let mut texs = vec![]; let mut mats = vec![];
        for (k, d) in MATS.iter().enumerate() {
            let (l, px) = textura(k); while datos.len() % 4 != 0 { datos.push(0); } let off = datos.len(); datos.extend_from_slice(&px);
            let corte = (d.n == "hierba" || d.n == "rama" || d.n == "hoja_palma" || d.n == "red_malla") as u8; let mar = d.n == "mar";
            let tid = ID_LB - 20_000 - k as i64; texs.push(Tex { id: tid, n: format!("lobby_{}", d.n), w: l, h: l, a: corte, o: off });
            // (el mar de la isla: agua de verdad, con el shader del agua de HL2 —reflejo, refracción y su niebla—)
            if mar { mats.push(Mat { ti: [0.0; 12], pbr: jxjuego::mapa::pbr_de("GM_agua"), fol: 0, id: ID_LB - 10_000 - k as i64, t2: -1, terr: None, c: [0.16, 0.5, 0.56, 0.7], st: [1.0, 1.0, 0.0, 0.0], t: -1,
                blend: 1, cut: 0, unlit: 0, add: 0, agua: 1, em: [0.0; 3] }); continue; }
            mats.push(Mat { ti: [0.0; 12], pbr: [d.rugoso, d.metal, 0.04], fol: 0, id: ID_LB - 10_000 - k as i64, t2: -1, terr: None, c: [1.0, 1.0, 1.0, d.alfa], st: [1.0, 1.0, 0.0, 0.0], t: tid,
                blend: (d.alfa < 0.99) as u8, cut: corte, unlit: 0, add: 0, agua: 0, em: d.em });
        }
        // (los modelos generados y el logo: sus texturas tal cual, en WebP)
        let mut extra: Vec<(String, u32, u32, Vec<u8>, [f32; 4], u8)> = vec![];
        for (k, m) in mods().iter().enumerate() { let (w, h, px) = m.as_ref().and_then(|m| crate::pincel::decodificar(m.tex)).unwrap_or((1, 1, vec![200; 4])); extra.push((format!("lobby_m_{}", MODELOS[k].0), w, h, px, [1.0; 4], 0)); }
        let (lw, lh, lpx) = crate::pincel::decodificar(LOGO).unwrap_or((1, 1, vec![0; 4]));
        extra.push(("lobby_logo".into(), lw, lh, lpx.clone(), [1.0; 4], 1)); extra.push(("lobby_logo_canto".into(), lw, lh, lpx, [0.32, 0.42, 0.62, 1.0], 1));
        for (j, (n, w, h, px, c, cut)) in extra.into_iter().enumerate() { let k = MATS.len() + j;
            while datos.len() % 4 != 0 { datos.push(0); } let off = datos.len(); datos.extend_from_slice(&px);
            let tid = ID_LB - 20_000 - k as i64; texs.push(Tex { id: tid, n, w, h, a: cut, o: off });
            mats.push(Mat { ti: [0.0; 12], pbr: [0.65, 0.0, 0.04], fol: 0, id: ID_LB - 10_000 - k as i64, t2: -1, terr: None, c, st: [1.0, 1.0, 0.0, 0.0], t: tid,
                blend: 0, cut, unlit: 0, add: 0, agua: 0, em: [0.0; 3] }); }
        // (los suelos de tres capas: el mapa de mezcla y las texturas de MATS a distintas escalas)
        let (ml, mpx) = mapa_mezcla(); while datos.len() % 4 != 0 { datos.push(0); } let off = datos.len(); datos.extend_from_slice(&mpx);
        let t_mez = ID_LB - 29_000; texs.push(Tex { id: t_mez, n: "lobby_mezcla".into(), w: ml, h: ml, a: 0, o: off });
        for (j, (_, capas)) in TERR.iter().enumerate() { let k = MAT_TERR + j;
            let terr = capas.iter().map(|(n, m)| { let t = ID_LB - 20_000 - mi(n) as i64; let e = 2.0 * TL / m; (t, e, e) }).collect();
            mats.push(Mat { ti: [0.0; 12], pbr: [0.8, 0.0, 0.04], fol: 0, id: ID_LB - 10_000 - k as i64, t2: -1, terr: Some(terr), c: [1.0; 4], st: [1.0, 1.0, 0.0, 0.0], t: t_mez,
                blend: 0, cut: 0, unlit: 0, add: 0, agua: 0, em: [0.0; 3] }); }
        let mat_de = |r: MatRef| -> Option<i64> { match r { MatRef::Tex(i) => Some(ID_LB - 10_000 - i as i64), _ => None } };
        let mut mallas = vec![]; let mut items = vec![]; let mut lejos_items = vec![];
        // (JXM_LOBBY_STATS: cuántos triángulos hay por capa y por material —para ver qué pesa—)
        if std::env::var_os("JXM_LOBBY_STATS").is_some() {
            let mut cat = [0usize; 5]; let mut por_mat: HashMap<(usize, u32), usize> = HashMap::new();
            for (c, t) in &o.trozos { let k = if c.0 >= 7000 { 3 } else if c.0 >= 4000 { 2 } else if c.0 >= 2500 { 4 } else if c.0 >= 500 { 1 } else { 0 };
                for (m, ix) in &t.por { cat[k] += ix.len() / 3; *por_mat.entry((k, *m)).or_default() += ix.len() / 3; } }
            let mut v: Vec<_> = por_mat.into_iter().collect(); v.sort_by(|a, b| b.1.cmp(&a.1));
            let nom = |m: u32| MATS.get(m as usize).map(|d| d.n.to_string()).unwrap_or_else(|| format!("terr{m}"));
            eprintln!("lobby {nombre}: tris base {} grueso {} detalle {} ramas {} chico {} · trozos {}", cat[0], cat[1], cat[2], cat[3], cat[4], o.trozos.len());
            for ((k, m), n) in v.iter().take(30) { eprintln!("  [{}] {} {}", ["base", "grueso", "detalle", "ramas", "chico"][*k], nom(*m), n); }
        }
        let mut claves: Vec<_> = o.trozos.keys().copied().collect(); claves.sort();
        for (k, c) in claves.iter().enumerate() {
            let t = &o.trozos[c];
            let pz = Pieza { p: t.p.clone(), n: t.n.clone(), uv: t.uv.clone(), lm: vec![], por: t.por.iter().map(|x| (MatRef::Tex(x.0), x.1.clone())).collect(), c: vec![], cc: vec![], h: vec![], tren: false };
            if let Some((ml, partes, esf)) = malla_de(ID_LB - k as i64, &pz, None, &mat_de, &mut datos) {
                let det = c.0 >= DETALLE / 2; let chico = c.0 >= (CHICO + DETALLE / 2) / 2 && c.0 < (CHICO + DETALLE) / 2;
                for (s0, sn, mat) in partes { items.push(ItemDin { m: ml.id, s0, sn, mat, mm: m4::id(), esf, fl: 0, h: vec![] }); lejos_items.push((if c.0 >= RAMAS / 2 + DETALLE / 2 { -1.0f32 } else { 0.0 }, if chico { LEJOS_CHICO } else if det { LEJOS_DETALLE } else { 0.0 })); }
                mallas.push(ml);
            }
        }
        // (el cielo pintado de GMod; la luz de una tarde fría y clara, con la nieve que rebota)
        let caras = jxjuego::mapa::cielo_painted(64);
        let o_caras: Vec<usize> = caras.iter().map(|c| { while datos.len() % 4 != 0 { datos.push(0); } let x = datos.len(); datos.extend_from_slice(c); x }).collect();
        // (los mapas de los JBuddys tienen su propio cielo, su sol y, algunos, mar; el resto, la tarde fría y clara)
        let amb = pvp::ambiente_jbs(nombre); let isla = amb.as_ref().map(|a| a.mar).unwrap_or(false);
        let (top, mid, bot) = match &amb { Some(a) => (a.top, a.mid, a.bot), None => ([92.0 / 255.0, 150.0 / 255.0, 240.0 / 255.0], [255.0 / 255.0, 222.0 / 255.0, 196.0 / 255.0], [170.0 / 255.0, 200.0 / 255.0, 1.0]) };
        let pintado = amb.as_ref().map(|a| a.pintado).unwrap_or(true);
        let cielo = if pintado { Cielo { top, mid, bot, exp: [0.8, 1.0], tinte: [1.0; 3], dia: 1.0, k: 1.0, cubo: 1, caras: Some(Caras { l: 64, o: o_caras }) } }
            else { Cielo { top, mid, bot, exp: [0.8, 1.0], tinte: [1.0; 3], dia: 0.0, k: 1.0, cubo: 0, caras: None } };
        let mas_amb = amb.as_ref().map(|a| a.amb).unwrap_or(1.0);
        let amb_s = [0, 1, 2].map(|k| (top[k] * 0.45 + mid[k] * 0.55) * 0.78 * mas_amb); let amb_g = [0, 1, 2].map(|k| (mid[k] * 0.6 + bot[k] * 0.2) * 0.72 * mas_amb);
        let lejos = 900.0;
        let (sol, sol_col) = match &amb { Some(a) => (a.sol, a.sol_col), None => ([0.62, 0.38, 0.69], [1.0, 0.8, 0.6]) };
        let base = LuzBase { sol, sol_col, amb_s, amb_g, nie: Niebla { c: mid, a: lejos * 0.55, b: lejos, m: 1.0, s: [0.0; 3] }, cielo: Cielo { caras: None, ..cielo.clone() } };
        let luz = jxjuego::mapa::luz_lineal(&base, 1.0);
        let mundo = jxjuego::mundo::Mundo::nuevo(o.choque.clone(), vec![], 1.0);
        // (el mar: su caja, la niebla turquesa de agua clara y los tintes del fondo y del reflejo)
        let aguas: Vec<[f32; 6]> = if isla { vec![[-420.0, -6.0, -420.0, 420.0, pvp::MAR_Y, 420.0]] } else { vec![] };
        let (mut agua, agua_y) = if isla { jxjuego::mapa::agua_hl2(&aguas, &mundo, &mut datos) } else { (None, None) };
        if let Some(a) = agua.as_mut() { a.fog = [0.01, 0.22, 0.26, 0.62]; a.t_refr = [0.75, 1.0, 0.95]; a.t_refl = [0.9, 0.97, 1.0]; }
        let cab = Cabecera { mapa: nombre.to_string(), w: 0, h: 0, cam: None, luz: None, mallas, mats, texs, lms: vec![], items: vec![], agua, cielo: Some(cielo) };
        Ok(Mapa { nombre: nombre.to_string(), esc: Escena { c: cab, datos }, items, luz, luces: o.luces, spawns: o.spawns, mundo, agua_y, aguas, lejos, lejos_items, base })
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
        let mut pm: HashMap<u32, usize> = HashMap::new(); for tr in o.trozos.values() { for (m, ix) in &tr.por { *pm.entry(*m).or_default() += ix.len() / 3; } }
        let mut v: Vec<_> = pm.into_iter().collect(); v.sort_by_key(|x| std::cmp::Reverse(x.1));
        let nombre = |m: u32| { let m = m as usize; if m < MATS.len() { MATS[m].n.to_string() } else if m < MAT_LOGO { MODELOS[m - MATS.len()].0.to_string() } else if m >= MAT_TERR { TERR[m - MAT_TERR].0.to_string() } else { "logo".into() } };
        println!("{}", v.iter().take(16).map(|(m, n)| format!("{} {}k", nombre(*m), n / 1000)).collect::<Vec<_>>().join(", "));
        assert!(o.spawns.len() == 8 && o.choque.len() % 9 == 0 && t < 1_200_000);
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
        let antes = (self.detalle, self.chico); if alto < 9.0 { self.detalle = true; } if alto < 3.5 { self.chico = true; }
        let vs: Vec<_> = m.v.iter().map(|(p, nn, uv)| (mas(c, gy([p[0] * alto, p[1] * alto, p[2] * alto], giro)), gy(*nn, giro), *uv)).collect();
        self.tris((MATS.len() + k) as u32, c, &vs, &m.ix, false); (self.detalle, self.chico) = antes;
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
        self.luz(v(0.0, yc, 7.0), 24.0, [0.7, 0.68, 0.65]);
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
        let antes = self.detalle; self.detalle = true;
        let m = mi(mat); let ps = [[r, 0.0, 0.0], [-r, 0.0, 0.0], [0.0, r, 0.0], [0.0, -r, 0.0], [0.0, 0.0, r], [0.0, 0.0, -r]];
        let vs: Vec<_> = ps.iter().map(|q| (mas(c, *q), nrm(*q), [0.5, 0.5])).collect();
        self.tris(m, c, &vs, &[2, 4, 0, 2, 1, 4, 2, 5, 1, 2, 0, 5, 3, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0], false); self.detalle = antes;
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
        // (un puesto grande del paseo: mostrador con frente de madera pintada, techo de lona a rayas, guirnalda con luces,
        // farolito, cartel arriba, mercadería —tazas, galletas, regalos— y estantes atrás)
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro)); let (w, d) = (2.6f32, 1.6f32);
        let frente = ["madera_roja", "madera_blanca", "troncos", "jengibre"][k % 4]; let lona = ["tela_carpa", "caramelo", "regalo_r", "regalo_v"][k % 4];
        self.caja(frente, "madera", v(0.0, 0.0, d * 0.55), w, 1.05, 0.35, giro, true);
        self.caja("madera", "madera", v(0.0, 1.05, d * 0.55), w + 0.1, 0.06, 0.45, giro, false);
        self.caja(frente, frente, v(0.0, 0.0, -d), w, 2.7, 0.08, giro, true);
        for x in [-w, w] { self.caja(frente, frente, v(x, 0.0, -0.2), 0.08, 2.7, d - 0.1, giro, true); }
        for (x, z) in [(-w, d), (w, d)] { self.cono("madera", v(x, 0.0, z), 0.08, 0.08, 2.9, 8, false, true); }
        let (y0, y1) = (2.9, 3.9); let m = lona;
        self.quad_hacia(m, [v(-w - 0.3, y0, d + 0.7), v(w + 0.3, y0, d + 0.7), v(w + 0.3, y1, -0.2), v(-w - 0.3, y1, -0.2)], mas(gy([0.0, 0.0, 1.0], giro), [0.0, 1.0, 0.0]), false);
        self.quad_hacia(m, [v(-w - 0.3, y0 - 0.2, -d - 0.4), v(w + 0.3, y0 - 0.2, -d - 0.4), v(w + 0.3, y1, -0.2), v(-w - 0.3, y1, -0.2)], mas(gy([0.0, 0.0, -1.0], giro), [0.0, 1.0, 0.0]), false);
        for i in 0..9 { let x = -w - 0.3 + (2.0 * w + 0.6) * i as f32 / 8.0; self.tri_hacia(m, [v(x - 0.33, y0, d + 0.7), v(x + 0.33, y0, d + 0.7), v(x, y0 - 0.35, d + 0.72)], gy([0.0, 0.0, 1.0], giro)); }
        self.viga("nieve", v(-w - 0.35, y1 + 0.05, -0.2), v(w + 0.35, y1 + 0.05, -0.2), 0.3, false);
        self.viga("guirnalda", v(-w, y0 - 0.25, d + 0.6), v(w, y0 - 0.25, d + 0.6), 0.26, false); self.luces(v(-w, y0 - 0.4, d + 0.68), v(w, y0 - 0.4, d + 0.68), 0.25, 14);
        self.caja("madera", "oro_orn", v(0.0, y1 + 0.15, d * 0.3), 1.4, 0.55, 0.06, giro, false);
        for i in 0..6 { let x = -w + 0.5 + i as f32 * 0.85; self.cono(["bola_roja", "blanco", "bola_azul"][(i + k) % 3], v(x, 1.11, d * 0.55), 0.09, 0.08, 0.16, 8, true, false); }
        for i in 0..3 { self.regalo(v(-1.2 + i as f32 * 1.2, 0.0, -d + 0.45), 0.4 + 0.1 * (i % 2) as f32, 0.35, giro + i as f32, k + i, false); }
        for y in [1.3f32, 1.9] { self.caja("madera", "madera", v(0.0, y, -d + 0.2), w - 0.2, 0.05, 0.18, giro, false);
            for i in 0..7 { self.esfera(["galleta_glas", "bola_roja", "oro"][(i + k) % 3], v(-w + 0.6 + i as f32 * 0.65, y + 0.14, -d + 0.2), 0.1, 0.7, 6, false); } }
        self.caja("cromo", "cromo", v(w + 0.1, y0 - 0.6, d + 0.75), 0.09, 0.3, 0.09, giro, false); self.foco("luz_calida", v(w + 0.1, y0 - 0.45, d + 0.75), 0.12);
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
        self.modelo("trofeo", c, 1.25 * s, 0.0, false);
    }
    /// un montón de regalos
    fn regalos(&mut self, c: [f32; 3], n: usize, sem: u32) {
        for k in 0..n.min(7) { let a = hash(k as i32, 1, sem) * TAU; let r = hash(k as i32, 2, sem) * 1.3; let l = 0.45 + hash(k as i32, 3, sem) * 0.7;
            self.regalo([c[0] + a.sin() * r, c[1] + 0.02, c[2] + a.cos() * r], l, l * (0.6 + hash(k as i32, 4, sem) * 0.6), hash(k as i32, 5, sem) * TAU, (sem as usize + k) % 4, false); }
    }
    /// un abeto decorado (adornos y luces alrededor)
    fn abeto_decorado(&mut self, c: [f32; 3], alto: f32, sem: u32) {
        self.abeto(c, alto, 12, 5, true, sem);
        let r0 = alto * 0.34; let cols = ["luz_roja", "oro", "luz_azul", "regalo_r", "aero"];
        for k in 0..10 { let f = hash(k, 1, sem) * 0.7; let y = c[1] + alto * (0.15 + f); let r = r0 * (1.0 - f / 0.82 * 0.78) * 0.9; let a = hash(k, 2, sem) * TAU;
            self.esfera(cols[k as usize % 5], [c[0] + a.sin() * r, y, c[2] + a.cos() * r], alto * 0.035, 1.0, 6, false); }
        for k in 0..20 { let f = k as f32 / 20.0; let y = c[1] + alto * (0.12 + f * 0.72); let a = f * 5.0 * TAU; let r = r0 * (1.0 - f * 0.8) * 0.95;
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
        for v in [78.0f32, 98.0] { o.arco(zona_a_mundo(z, -6.5, v, 0.0), zona_a_mundo(z, 6.5, v, 0.0), 4.2); }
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
        if casas_hub().iter().any(|(c, _)| ((p[0] - c[0]).powi(2) + (p[2] - c[2]).powi(2)).sqrt() < 8.0 + m) { return false; }
        (0..5).all(|z| { let (u, v) = mundo_a_zona(z, p); !(u.abs() < 8.0 + m && v > 0.0) }) };
    let mut k = 0; let mut n = 0;
    let mats_adorno = ["regalo_r", "oro", "aero", "perla", "regalo_a", "luz_roja"];
    while n < 18 && k < 3000 { let a = hash(k, 1, 91) * TAU; let r = pl + 20.0 + hash(k, 2, 91) * 50.0; let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 3.0) { o.adorno(p, 1.0 + hash(k, 3, 91) * 1.2, mats_adorno[n % 6]); n += 1; } k += 1; }
    n = 0; while n < 80 && k < 9000 { let a = hash(k, 1, 92) * TAU; let r = pl + 6.0 + hash(k, 2, 92) * (R_HUB - pl - 8.0); let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 1.0) { o.monticulo(p, 2.0 + hash(k, 3, 92) * 4.0, 1.5 + hash(k, 4, 92) * 3.0, 0.6 + hash(k, 5, 92) * 1.2, hash(k, 6, 92) * TAU); n += 1; } k += 1; }
    for j in 0..5 { let a = (j as f32 * 72.0 + 36.0 + 14.0).to_radians(); let r = 86.0; o.iglu([a.sin() * r, 0.0, a.cos() * r], 3.6, a + PI); }
    for j in 0..5 { let a = (j as f32 * 72.0 + 36.0 - 16.0).to_radians(); let r = 70.0; o.copo([a.sin() * r, 0.0, a.cos() * r], 2.2, a); }
    n = 0; while n < 8 && k < 12000 { let a = hash(k, 1, 93) * TAU; let r = pl + 8.0 + hash(k, 2, 93) * 55.0; let p = [a.sin() * r, 0.0, a.cos() * r];
        if libre(p, 2.0) { o.regalos(p, 5 + (k % 4) as usize, k as u32); n += 1; } k += 1; }
    for j in 0..6 { let a = (j as f32 * 60.0 + 10.0).to_radians(); let r = pl + 26.0; if libre([a.sin() * r, 0.0, a.cos() * r], 1.0) { o.muneco([a.sin() * r, 0.0, a.cos() * r], 1.1, a + PI); } }
    // —— el bosque de afuera, más tupido ——
    let fuera = |p: [f32; 3]| -> bool { (0..5).all(|z| { let (u, v) = mundo_a_zona(z, p); !(u.abs() < ZONAS[z].4 + 10.0 && v > R_HUB - 5.0 && v < ZONAS[z].3 + 10.0) && !(u.abs() < 10.0 && v > 0.0 && v < ZONAS[z].2 + 5.0) }) };
    n = 0; while n < 160 && k < 30000 { let a = hash(k, 1, 94) * TAU; let r = R_HUB + 8.0 + hash(k, 2, 94) * 360.0; let p = [a.sin() * r, 0.0, a.cos() * r];
        if fuera(p) { let p = [p[0], altura(p[0], p[2]) - 0.3, p[2]]; o.abeto(p, 10.0 + hash(k, 3, 94) * 12.0, 6, 3, false, k as u32); if hash(k, 4, 94) < 0.3 { o.monticulo(mas(p, [3.0, 0.0, 2.0]), 4.0, 3.0, 1.2, 0.0); } n += 1; } k += 1; }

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
    let f = zona_a_mundo(z, 0.0, 302.0, 0.0); fuente(o, f);
    for (j, (u, v)) in [(-12.0f32, 250.0f32), (12.0, 250.0), (-12.0, 280.0), (12.0, 280.0)].iter().enumerate() { o.puesto(zona_a_mundo(z, *u, *v, 0.05), ZONAS[z].1.to_radians() + if *u < 0.0 { PI / 2.0 } else { -PI / 2.0 }, j); }
    o.iglu(zona_a_mundo(z, 30.0, 330.0, 0.0), 4.0, 0.0);
    for (j, (u, v)) in [(-30.0f32, 200.0f32), (30.0, 200.0), (-25.0, 360.0), (25.0, 360.0), (-100.0, 260.0), (100.0, 260.0)].iter().enumerate() { o.abeto_decorado(zona_a_mundo(z, *u, *v, 0.0), 9.0, j as u32 + 60); }
    let mut v = 185.0; while v < 358.0 { for s in [-1.0f32, 1.0] { o.farol(zona_a_mundo(z, s * 6.0, v, 0.0), false); } v += 18.0; }
    for (u, v) in [(-40.0f32, 262.0f32), (40.0, 262.0), (-40.0, 345.0), (40.0, 345.0)] { o.regalos(zona_a_mundo(z, u, v, 0.05), 6, (u.abs() + v) as u32); }
    o.cerca(zona_a_mundo(z, -95.0, 282.0, 0.05), zona_a_mundo(z, -45.0, 282.0, 0.05)); o.cerca(zona_a_mundo(z, -95.0, 282.0, 0.05), zona_a_mundo(z, -95.0, 318.0, 0.05));
    for k in 0..40 { let (u, v) = (-110.0 + hash(k, 1, 95) * 220.0, 180.0 + hash(k, 2, 95) * 230.0); let p = zona_a_mundo(z, u, v, 0.0);
        let (pu, pv) = mundo_a_zona(z, p); let lejos_de = |cu: f32, cv: f32, hu: f32, hv: f32| (pu - cu).abs() > hu || (pv - cv).abs() > hv;
        if pu.abs() > 9.0 && lejos_de(57.0, 200.5, 56.0, 12.0) && lejos_de(-62.0, 222.0, 24.0, 30.0) && lejos_de(62.0, 222.0, 20.0, 18.0) && lejos_de(92.0, 222.0, 16.0, 16.0) && lejos_de(0.0, 385.0, 42.0, 26.0) && lejos_de(-70.0, 310.0, 30.0, 26.0) && lejos_de(0.0, 302.0, 10.0, 10.0) && (pv - 265.0).abs() > 5.0 && (pv - 343.0).abs() > 5.0 {
            o.monticulo(p, 2.5, 2.0, 0.8, hash(k, 3, 95)); } }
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
    // —— el tren de juguete con su vía redonda alrededor del árbol (entre los regalos y los S) ——
    let rv = 20.0f32; let nv = 72;
    for k in 0..nv { let (a0, a1) = (k as f32 / nv as f32 * TAU, (k + 1) as f32 / nv as f32 * TAU);
        for dr in [-0.55f32, 0.55] { o.viga("cromo", [a0.sin() * (rv + dr), 0.12, a0.cos() * (rv + dr)], [a1.sin() * (rv + dr), 0.12, a1.cos() * (rv + dr)], 0.09, false); }
        o.caja("madera", "madera", [a0.sin() * rv, 0.03, a0.cos() * rv], 0.9, 0.07, 0.16, a0, false); }
    let at = 1.1f32; o.modelo("tren", [at.sin() * rv, 0.12, at.cos() * rv], 1.7, at, true);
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

// ---------------- el terreno: plano en lo jugable, lomas alrededor y montañas de verdad (crestas) más lejos ----------------
/// ruido de valor sin repetir (celdas de 1), entre 0 y 1
fn vn(x: f32, z: f32, s: u32) -> f32 {
    let (i, j) = (x.floor(), z.floor()); let (fx, fz) = (x - i, z - j); let (ux, uz) = (fx * fx * (3.0 - 2.0 * fx), fz * fz * (3.0 - 2.0 * fz)); let (i, j) = (i as i32, j as i32);
    let (a, b, c, d) = (hash(i, j, s), hash(i + 1, j, s), hash(i, j + 1, s), hash(i + 1, j + 1, s)); a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
}
fn fbm2(x: f32, z: f32, oct: u32, s: u32) -> f32 { let (mut t, mut a, mut f, mut n) = (0.0, 0.5, 1.0, 0.0); for o in 0..oct { t += a * vn(x * f + o as f32 * 17.3, z * f - o as f32 * 9.1, s + o); n += a; a *= 0.5; f *= 2.03; } t / n }
/// crestas (ruido «ridged»): las cumbres filosas y los valles de una cordillera
fn crestas(x: f32, z: f32, s: u32) -> f32 {
    let (mut t, mut a, mut f, mut w, mut n) = (0.0, 0.5, 1.0, 1.0, 0.0);
    for o in 0..6u32 { let r = 1.0 - (vn(x * f + o as f32 * 31.7, z * f + o as f32 * 5.3, s + o) * 2.0 - 1.0).abs(); let r = r * r * w; t += a * r; n += a; w = (r * 1.8).clamp(0.0, 1.0); a *= 0.5; f *= 2.1; }
    t / n
}
/// cuánto afuera de lo jugable (el círculo y las zonas, con 14 m de margen) está un punto; negativo adentro
fn afuera(x: f32, z: f32) -> f32 {
    let p = [x, 0.0, z]; let mut d = (x * x + z * z).sqrt() - (R_HUB + 14.0);
    for k in 0..5 { let (u, v) = mundo_a_zona(k, p); let (_, _, _, v1, hw) = ZONAS[k]; d = d.min((u.abs() - (hw + 14.0)).max((R_HUB - 10.0) - v).max(v - (v1 + 14.0))); }
    d
}
/// la altura del terreno en (x, z): 0 en lo jugable (un poquito abajo debajo de los pisos de las zonas, para que no
/// titilen), lomas suaves que suben y, de 20 a 230 m afuera, la cordillera
pub(crate) fn altura(x: f32, z: f32) -> f32 {
    let d = afuera(x, z);
    if d <= 0.0 { let p = [x, 0.0, z]; return if (0..5).any(|k| { let (u, v) = mundo_a_zona(k, p); u.abs() < ZONAS[k].4 + 0.5 && v > ZONAS[k].2 - 0.5 && v < ZONAS[k].3 + 0.5 }) { -0.08 } else { 0.0 }; }
    let lomas = (fbm2(x / 90.0, z / 90.0, 4, 301) - 0.45) * 14.0 * suave(0.0, 40.0, d) + d * 0.05;
    lomas.max(0.0) + crestas(x / 300.0, z / 300.0, 302).powf(1.6) * 260.0 * suave(20.0, 230.0, d)
}
/// el terreno: una grilla de 10 m de lado a lado del mundo (choca donde es bajo: lo que se puede pisar)
fn terreno(o: &mut Obra) {
    let n = 128usize; let paso = 2.0 * TL / n as f32; let m = mi("suelo"); let w = n + 1;
    let mut h = vec![0f32; w * w];
    for j in 0..w { for i in 0..w { h[j * w + i] = altura(-TL + i as f32 * paso, -TL + j as f32 * paso); } }
    let hh = |i: usize, j: usize| h[j.min(n) * w + i.min(n)];
    let nor = |i: usize, j: usize| nrm([-(hh(i + 1, j) - hh(i.saturating_sub(1), j)), 2.0 * paso, -(hh(i, j + 1) - hh(i, j.saturating_sub(1)))]);
    for j in 0..n { for i in 0..n {
        let ks = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)];
        { let cc = [-TL + (i as f32 + 0.5) * paso, 0.0, -TL + (j as f32 + 0.5) * paso]; let (u, v) = mundo_a_zona(2, cc); let h = HUECO_CINE; let m = paso * 0.75;
          if u > h[0] - m && u < h[1] + m && v > h[2] - m && v < h[3] + m { continue; } }
        let vs: Vec<_> = ks.iter().map(|&(a, b)| { let p = [-TL + a as f32 * paso, hh(a, b), -TL + b as f32 * paso]; (p, nor(a, b), uvg(p)) }).collect();
        let alto = vs.iter().map(|v| v.0[1]).fold(f32::MIN, f32::max);
        let c = [(vs[0].0[0] + vs[2].0[0]) / 2.0, alto, (vs[0].0[2] + vs[2].0[2]) / 2.0];
        o.tris(m, c, &vs, &[0, 1, 2, 0, 2, 3], alto < 4.0);
    } }
    // (el bosque de las laderas: abetos hasta media altura, donde no es muy empinado)
    let (mut k, mut hechos) = (0, 0);
    while hechos < 150 && k < 6000 { k += 1; let a = hash(k, 1, 320) * TAU; let r = 300.0 + hash(k, 2, 320) * 480.0; let (x, z) = (a.sin() * r, a.cos() * r);
        if x.abs() > TL - 20.0 || z.abs() > TL - 20.0 || afuera(x, z) < 25.0 { continue; }
        let y = altura(x, z); let pend = ((altura(x + 4.0, z) - y).powi(2) + (altura(x, z + 4.0) - y).powi(2)).sqrt() / 4.0;
        if y > 140.0 || pend > 0.7 { continue; }
        o.abeto([x, y - 0.4, z], 11.0 + hash(k, 3, 320) * 12.0, 7, 3, false, k as u32); hechos += 1; }
}
/// el mapa de mezcla de los suelos (R, G, B: cuánto de cada capa): las dos escalas de la misma textura se alternan en
/// manchones grandes y la tercera sale en las laderas empinadas y en algún manchón (en el pasto, la nieve)
fn mapa_mezcla() -> (u32, Vec<u8>) {
    let l = 512usize; let paso = 2.0 * TL / l as f32; let mut h = vec![0f32; l * l];
    for j in 0..l { for i in 0..l { h[j * l + i] = altura(-TL + (i as f32 + 0.5) * paso, -TL + (j as f32 + 0.5) * paso); } }
    let g = |a: usize, b: usize| h[b.min(l - 1) * l + a.min(l - 1)];
    let mut px = vec![0u8; l * l * 4];
    for j in 0..l { for i in 0..l {
        let (x, z) = (-TL + (i as f32 + 0.5) * paso, -TL + (j as f32 + 0.5) * paso);
        let pend = ((g(i + 1, j) - g(i.saturating_sub(1), j)).powi(2) + (g(i, j + 1) - g(i, j.saturating_sub(1))).powi(2)).sqrt() / (2.0 * paso);
        let (n1, n3) = (fbm2(x / 60.0, z / 60.0, 4, 311), fbm2(x / 14.0, z / 14.0, 3, 313));
        let b = (suave(0.5, 0.95, pend) * (1.0 - suave(170.0, 240.0, g(i, j)) * 0.6) + suave(0.66, 0.76, n3) * 0.6).clamp(0.0, 1.0);
        let gg = suave(0.38, 0.62, n1) * (1.0 - b); let r = (1.0 - b - gg).max(0.0);
        let o = (j * l + i) * 4; px[o] = (r * 255.0).round() as u8; px[o + 1] = (gg * 255.0).round() as u8; px[o + 2] = (b * 255.0).round() as u8; px[o + 3] = 255;
    } }
    (l as u32, px)
}
impl Obra {
    /// una mata de pasto: dos planos cruzados (de los dos lados), de `ancho` y `alto`
    fn mata(&mut self, c: [f32; 3], ancho: f32, alto: f32, giro: f32) {
        let antes = self.detalle; self.detalle = true;
        let m = mi("hierba"); let up = [0.0, 1.0, 0.0]; let mut vs = vec![]; let w = ancho / 2.0;
        for g in [giro, giro + PI / 2.0] { for (x, y, uv) in [(-w, 0.0, [0.0, 1.0]), (w, 0.0, [1.0, 1.0]), (w, alto, [1.0, 0.0]), (-w, alto, [0.0, 0.0])] { vs.push((mas(c, gy([x, y, 0.0], g)), up, uv)); } }
        self.tris(m, c, &vs, &[0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 4, 6, 5, 4, 7, 6], false); self.detalle = antes;
    }
}

// ---------------- casas, letreros y relleno de las zonas ----------------
/// las letras de los letreros (5 × 7; cada fila, 5 bits de izquierda a derecha)
const FUENTE: [(char, [u8; 7]); 33] = [
    ('0', [14, 17, 19, 21, 25, 17, 14]), ('1', [4, 12, 4, 4, 4, 4, 14]), ('2', [14, 17, 1, 2, 4, 8, 31]), ('3', [31, 2, 4, 2, 1, 17, 14]), ('4', [2, 6, 10, 18, 31, 2, 2]),
    ('5', [31, 16, 30, 1, 1, 17, 14]), ('6', [6, 8, 16, 30, 17, 17, 14]), ('7', [31, 1, 2, 4, 8, 8, 8]), ('8', [14, 17, 17, 14, 17, 17, 14]), ('9', [14, 17, 17, 15, 1, 2, 12]),
    ('B', [30, 17, 17, 30, 17, 17, 30]), ('G', [14, 17, 16, 23, 17, 17, 15]), ('H', [17, 17, 17, 31, 17, 17, 17]), ('!', [4, 4, 4, 4, 4, 0, 4]),
    ('A', [14, 17, 17, 31, 17, 17, 17]), ('C', [14, 17, 16, 16, 16, 17, 14]), ('D', [30, 17, 17, 17, 17, 17, 30]), ('E', [31, 16, 16, 30, 16, 16, 31]),
    ('F', [31, 16, 16, 30, 16, 16, 16]), ('I', [14, 4, 4, 4, 4, 4, 14]), ('L', [16, 16, 16, 16, 16, 16, 31]), ('M', [17, 27, 21, 21, 17, 17, 17]),
    ('N', [17, 25, 21, 19, 17, 17, 17]), ('O', [14, 17, 17, 17, 17, 17, 14]), ('P', [30, 17, 17, 30, 16, 16, 16]), ('R', [30, 17, 17, 30, 20, 18, 17]),
    ('S', [15, 16, 16, 14, 1, 1, 30]), ('T', [31, 4, 4, 4, 4, 4, 4]), ('U', [17, 17, 17, 17, 17, 17, 14]), ('V', [17, 17, 17, 17, 17, 10, 4]),
    ('J', [7, 2, 2, 2, 2, 18, 12]), ('X', [17, 17, 10, 4, 10, 17, 17]), ('K', [17, 18, 20, 24, 20, 18, 17]),
];
/// las chimeneas (de dónde sale humo): las anota armar() para lobby_juego.rs
static HUMOS: std::sync::Mutex<Vec<[f32; 3]>> = std::sync::Mutex::new(Vec::new());
pub fn humos() -> Vec<[f32; 3]> { HUMOS.lock().map(|h| h.clone()).unwrap_or_default() }
impl Obra {
    /// un cuadrilátero de cara hacia `hacia` (lo da vuelta si hace falta)
    fn quad_hacia(&mut self, mat: &str, q: [[f32; 3]; 4], hacia: [f32; 3], choca: bool) {
        let n = cruz(sub(q[1], q[0]), sub(q[2], q[0])); let q = if n[0] * hacia[0] + n[1] * hacia[1] + n[2] * hacia[2] < 0.0 { [q[1], q[0], q[3], q[2]] } else { q };
        self.quad(mi(mat), q, choca);
    }
    /// un triángulo de cara hacia `hacia`, con UV del plano en metros
    fn tri_hacia(&mut self, mat: &str, t: [[f32; 3]; 3], hacia: [f32; 3]) {
        let n = nrm(cruz(sub(t[1], t[0]), sub(t[2], t[0]))); let (t, n) = if n[0] * hacia[0] + n[1] * hacia[1] + n[2] * hacia[2] < 0.0 { ([t[0], t[2], t[1]], [-n[0], -n[1], -n[2]]) } else { (t, n) };
        let m = mi(mat); let tm = tam_de(m).max(0.5); let (a, b) = if n[1].abs() > 0.7 { (0, 2) } else if n[0].abs() > n[2].abs() { (2, 1) } else { (0, 1) };
        let vs: Vec<_> = t.iter().map(|p| (*p, n, [p[a] / tm, -p[b] / tm])).collect(); self.tris(m, t[0], &vs, &[0, 1, 2], false);
    }
    /// un letrero de letras de cubos (5 × 7 de `px` metros), con la base en `c`, de frente hacia +z girado `giro`
    fn letrero(&mut self, txt: &str, c: [f32; 3], giro: f32, px: f32, mat: &str) {
        let n = txt.chars().count() as f32; let x0 = -(n * 6.0 * px - px) / 2.0;
        for (k, ch) in txt.chars().enumerate() { let Some(g) = FUENTE.iter().find(|f| f.0 == ch).map(|f| f.1) else { continue };
            for (fila, bits) in g.iter().enumerate() { let y = (6 - fila) as f32 * px; let mut col = 0;
                while col < 5 { if (bits >> (4 - col)) & 1 == 1 { let ini = col; while col < 5 && (bits >> (4 - col)) & 1 == 1 { col += 1; }
                        let (xa, xb) = (x0 + (k as f32 * 6.0 + ini as f32) * px, x0 + (k as f32 * 6.0 + col as f32) * px);
                        self.caja(mat, mat, mas(c, gy([(xa + xb) / 2.0, y, 0.0], giro)), (xb - xa) / 2.0, px, px * 0.6, giro, false);
                    } else { col += 1; } } } }
    }
    /// un cartel con letras que brillan sobre una tabla dorada con focos alrededor
    fn cartel(&mut self, txt: &str, c: [f32; 3], giro: f32, px: f32) {
        let n = txt.chars().count() as f32; let (w, h) = ((n * 6.0 * px - px) / 2.0 + px * 1.5, 7.0 * px + px * 3.0);
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro));
        self.caja("madera", "oro", v(0.0, -px * 1.5, -px * 0.9), w, h, px * 0.3, giro, false);
        for (a, b) in [((-w, -px * 1.5), (w, -px * 1.5)), ((w, -px * 1.5), (w, h - px * 1.5)), ((w, h - px * 1.5), (-w, h - px * 1.5)), ((-w, h - px * 1.5), (-w, -px * 1.5))] {
            self.viga("oro", v(a.0, a.1, -px * 0.5), v(b.0, b.1, -px * 0.5), px * 0.7, false);
            let l = ((b.0 - a.0).powi(2) + (b.1 - a.1).powi(2)).sqrt(); let nf = (l / (px * 3.0)) as usize;
            for k in 0..nf { let t = (k as f32 + 0.5) / nf as f32; self.foco(if k % 2 == 0 { "luz_calida" } else { "luz_roja" }, v(a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t, -px * 0.05), px * 0.32); } }
        self.letrero(txt, c, giro, px, "luz_calida");
    }
    /// una ventana con marco blanco, cruz, alféizar nevado y postigos, sobre la pared en `c` (su centro), mirando hacia +z girado `g`
    fn ventana(&mut self, c: [f32; 3], g: f32, postigo: &str, s: f32) {
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x * s, y * s, z], g));
        self.caja("vidrio_calido", "vidrio_calido", v(0.0, -0.4, 0.02), 0.36 * s, 0.8 * s, 0.03, g, false);
        for (a, b) in [((-0.42, -0.44), (0.42, -0.44)), ((0.42, -0.44), (0.42, 0.44)), ((0.42, 0.44), (-0.42, 0.44)), ((-0.42, 0.44), (-0.42, -0.44)), ((0.0, -0.4), (0.0, 0.4)), ((-0.38, 0.0), (0.38, 0.0))] {
            self.viga("blanco", v(a.0, a.1, 0.07), v(b.0, b.1, 0.07), 0.08 * s, false); }
        self.caja("perla", "nieve", v(0.0, -0.56, 0.12), 0.5 * s, 0.09 * s, 0.14, g, false);
        for x in [-0.64f32, 0.64] { self.caja(postigo, postigo, v(x, -0.44, 0.05), 0.2 * s, 0.88 * s, 0.03, g, false); }
    }
    /// una casita navideña con detalles: zócalo de piedra, paredes, pilares, techo a dos aguas nevado con alero y madera
    /// abajo, chimenea (humea), puerta con marco, corona, picaporte y escalón, ventanas con postigos y luz adentro,
    /// guirnalda con luces en el alero, farolito, un montículo de nieve y a veces un abeto o regalos; el frente mira a +z
    fn casa(&mut self, c: [f32; 3], giro: f32, w: f32, d: f32, sem: u32) {
        let hs = |k: i32| hash(k, 7, sem);
        let (mut paredes, mut teja) = (["yeso", "troncos", "ladrillo_rojo", "piedra", "madera_roja", "madera_blanca", "yeso", "troncos"][(hs(1) * 8.0) as usize % 8], ["techo", "techo_verde", "techo_azul", "techo_madera"][(hs(11) * 4.0) as usize % 4]);
        let estilo = self.estilo; if let Some((p, t, _)) = estilo { paredes = p; teja = t; }
        let postigo = ["regalo_r", "regalo_v", "regalo_a", "madera", "caramelo"][(hs(2) * 5.0) as usize % 5];
        let v = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro));
        let (hw, hd) = (w / 2.0, d / 2.0); let z0 = 0.45; let alto = 2.9 + hs(3) * 0.9; let th = d * (0.42 + hs(4) * 0.18);
        self.caja("adoquin", "adoquin", c, hw + 0.15, z0, hd + 0.15, giro, false);
        self.caja(paredes, paredes, v(0.0, z0, 0.0), hw, alto, hd, giro, false);
        self.choque_caja(c, hw + 0.15, z0 + alto + th, hd + 0.15, giro);
        for (sx, sz) in [(-1.0f32, -1.0f32), (1.0, -1.0), (-1.0, 1.0), (1.0, 1.0)] { self.caja("perla", "perla", v(sx * (hw - 0.04), z0, sz * (hd - 0.04)), 0.16, alto, 0.16, giro, false); }
        let (ya, yc) = (z0 + alto, z0 + alto + th); let (ox, oz) = (hw + 0.45, hd + 0.55); let arriba = [0.0, 1.0, 0.0];
        for s in [-1.0f32, 1.0] { let afuera = gy([0.0, 0.0, s], giro);
            let q = [v(-ox, ya - 0.28, s * oz), v(ox, ya - 0.28, s * oz), v(ox, yc, 0.0), v(-ox, yc, 0.0)];
            self.quad_hacia(teja, q, mas(afuera, arriba), false);
            self.quad_hacia("madera", q.map(|p| [p[0], p[1] - 0.08, p[2]]), [-afuera[0], -1.0, -afuera[2]], false);
            self.viga("nieve", v(-ox, ya - 0.3, s * oz), v(ox, ya - 0.3, s * oz), 0.22, false);
            let lado = gy([s, 0.0, 0.0], giro);
            self.tri_hacia(paredes, [v(s * hw, ya - 0.02, -hd), v(s * hw, ya - 0.02, hd), v(s * hw, yc - 0.1, 0.0)], lado); }
        self.viga("nieve", v(-ox - 0.05, yc + 0.08, 0.0), v(ox + 0.05, yc + 0.08, 0.0), 0.38, false);
        // (la chimenea, del lado de atrás)
        let (cx, cz) = (hw * (0.25 + hs(5) * 0.4) * if hs(6) < 0.5 { -1.0 } else { 1.0 }, -hd * 0.35);
        self.caja("adoquin", "roca", v(cx, ya - 0.5, cz), 0.32, th + 1.4, 0.32, giro, false);
        self.caja("roca", "nieve", v(cx, ya + th + 0.9, cz), 0.42, 0.14, 0.42, giro, false);
        self.humos.push(v(cx, ya + th + 1.2, cz));
        // (la puerta: hoja de madera, marco, picaporte, corona y escalón; el farolito al costado)
        self.caja("madera", "madera", v(0.0, z0, hd + 0.02), 0.52, 2.05, 0.05, giro, false);
        for (a, b) in [((-0.62, 0.0), (-0.62, 2.15)), ((0.62, 0.0), (0.62, 2.15)), ((-0.68, 2.15), (0.68, 2.15))] { self.viga("blanco", v(a.0, z0 + a.1, hd + 0.08), v(b.0, z0 + b.1, hd + 0.08), 0.12, false); }
        self.esfera("oro", v(0.36, z0 + 1.0, hd + 0.1), 0.06, 1.0, 6, false);
        self.corona(v(0.0, z0 + 1.55, hd + 0.12), giro, 0.3);
        self.caja("adoquin", "nieve", v(0.0, 0.0, hd + 0.5), 0.8, z0 - 0.02, 0.38, giro, false);
        self.caja("cromo", "cromo", v(0.95, z0 + 1.7, hd + 0.12), 0.1, 0.32, 0.1, giro, false); self.foco("luz_calida", v(0.95, z0 + 1.86, hd + 0.2), 0.11);
        // (las ventanas: dos al frente, una en cada costado y dos atrás)
        for x in [-hw * 0.58, hw * 0.58] { self.ventana(v(x, z0 + 1.65, hd), giro, postigo, 1.0); self.ventana(v(x, z0 + 1.65, -hd), giro + PI, postigo, 1.0); }
        for s in [-1.0f32, 1.0] { self.ventana(v(s * hw, z0 + 1.65, 0.0), giro + s * PI / 2.0, postigo, 1.0); }
        // (la guirnalda del alero con luces de colores)
        self.viga("guirnalda", v(-ox + 0.1, ya - 0.42, oz - 0.12), v(ox - 0.1, ya - 0.42, oz - 0.12), 0.24, false);
        self.luces(v(-ox + 0.2, ya - 0.5, oz - 0.05), v(ox - 0.2, ya - 0.5, oz - 0.05), 0.28, (w * 1.6) as usize);
        self.monticulo(v(hw + 0.5, 0.0, hd * 0.2), 1.4, 1.0, 0.6, giro);
        if hs(8) < 0.5 { self.abeto(v(-hw - 1.3, 0.0, hd * 0.55), 2.6 + hs(9) * 1.2, 8, 4, false, sem); }
        if hs(10) < 0.5 { self.regalo(v(0.9 + 0.4, 0.02, hd + 0.9), 0.45, 0.35, giro + 0.4, sem as usize, false); }
        if let Some((_, _, true)) = estilo { // (casa de jengibre: glaseado en los aleros y esquinas, gomitas en el caballete, bastones en la puerta)
            for s in [-1.0f32, 1.0] { for i in 0..10 { let x = -ox + 2.0 * ox * i as f32 / 9.0; self.esfera("blanco", v(x, ya - 0.32, s * (oz + 0.02)), 0.16, 0.7, 6, false); } }
            for i in 0..8 { let x = -ox + 0.3 + (2.0 * ox - 0.6) * i as f32 / 7.0; self.esfera(["bola_roja", "regalo_v", "bola_azul", "oro"][i % 4], v(x, yc + 0.3, 0.0), 0.22, 0.8, 6, false); }
            for (sx, sz) in [(-1.0f32, -1.0f32), (1.0, -1.0), (-1.0, 1.0), (1.0, 1.0)] { self.viga("blanco", v(sx * hw, z0, sz * hd), v(sx * hw, z0 + alto, sz * hd), 0.14, false); }
            for s in [-1.0f32, 1.0] { self.baston(v(s * 0.95, 0.0, hd + 0.55), 1.6, giro); } }
    }
}

/// lo que puede salir al rellenar una zona
#[derive(Clone, Copy, PartialEq)]
enum Cosa { M(&'static str, f32, f32), Barricada, Torre, Casa, Abeto, AbetoDeco, Banco, Muneco, Regalos, Farol, Copo, Adorno, Monticulo, Pinguinos, Reno, Galleta, Barril, Cajas, Bolsas, Contenedor, Muro, Roca, Puesto }
impl Cosa { fn radio(self) -> f32 { match self { Cosa::M(_, _, r) => r, Cosa::Barricada => 1.8, Cosa::Torre => 3.2, Cosa::Casa => 6.5, Cosa::Abeto => 2.4, Cosa::AbetoDeco => 3.2, Cosa::Banco => 1.6, Cosa::Muneco => 1.3, Cosa::Regalos => 2.0, Cosa::Farol => 0.8,
    Cosa::Copo => 2.4, Cosa::Adorno => 1.8, Cosa::Monticulo => 2.8, Cosa::Pinguinos => 2.4, Cosa::Reno => 1.6, Cosa::Galleta => 1.0, Cosa::Barril => 0.9, Cosa::Cajas => 1.6,
    Cosa::Bolsas => 2.6, Cosa::Contenedor => 6.5, Cosa::Muro => 3.6, Cosa::Roca => 2.0, Cosa::Puesto => 3.6 } } }
/// llena el rectángulo `area` (u0, u1, v0, v1) de la zona `z` (a la altura `y`) con lo pedido, sin pisar lo reservado
/// (rectángulos u0, u1, v0, v1) ni lo que va poniendo; lo que mira a algo mira al camino del medio (u = 0)
fn rellenar(o: &mut Obra, z: usize, area: [f32; 4], y: f32, reservado: &[[f32; 4]], pedidos: &[(Cosa, usize)], sem: u32) -> Vec<(f32, f32, f32)> {
    let az = ZONAS[z].1.to_radians(); let (s, c) = (az.sin(), az.cos()); let mut puestos: Vec<(f32, f32, f32)> = vec![]; let mut k = 0i32;
    for &(cosa, n) in pedidos { let r = cosa.radio(); let (mut hechos, mut intentos) = (0, 0);
        while hechos < n && intentos < 300 * n.max(1) { intentos += 1; k += 1;
            let (u, v) = (area[0] + r + hash(k, 1, sem) * (area[1] - area[0] - 2.0 * r).max(0.0), area[2] + r + hash(k, 2, sem) * (area[3] - area[2] - 2.0 * r).max(0.0));
            if reservado.iter().any(|q| u + r > q[0] && u - r < q[1] && v + r > q[2] && v - r < q[3]) { continue; }
            { let (u2, v2) = mundo_a_zona(2, zona_a_mundo(z, u, v, 0.0)); if u2 + r > 3.0 && u2 - r < 111.0 && v2 + r > 191.0 && v2 - r < 210.5 { continue; } }
            if puestos.iter().any(|p| (p.0 - u).powi(2) + (p.1 - v).powi(2) < (p.2 + r).powi(2)) { continue; }
            puestos.push((u, v, r)); hechos += 1;
            let p = zona_a_mundo(z, u, v, y); let g = hash(k, 3, sem) * TAU; let h = hash(k, 4, sem);
            let al_medio = if u < 0.0 { c.atan2(-s) } else { (-c).atan2(s) } + (h - 0.5) * 0.2;
            match cosa {
                Cosa::M(n, h, _) => o.modelo(n, p, h * (0.9 + hash(k, 6, sem) * 0.2), g, true),
                Cosa::Barricada => barricada(o, p, g),
                Cosa::Torre => torre_vigia(o, p, g),
                Cosa::Casa => { let e = hash(k, 6, sem); o.estilo = if e < 0.3 { Some(("galleta_glas", "nieve", true)) } else if e < 0.5 { Some(("troncos", "techo_madera", false)) } else { None };
                    o.casa(p, al_medio, 6.5 + h * 3.0, 5.5 + hash(k, 5, sem) * 2.0, k as u32 + sem); o.estilo = None; }
                Cosa::Abeto => o.abeto(p, 5.0 + h * 6.0, 8, 4, true, k as u32),
                Cosa::AbetoDeco => o.abeto_decorado(p, 6.0 + h * 3.0, k as u32),
                Cosa::Banco => o.banco(p, al_medio),
                Cosa::Muneco => o.muneco(p, 0.9 + h * 0.5, al_medio),
                Cosa::Regalos => o.regalos(p, 4 + (k % 4) as usize, k as u32 + sem),
                Cosa::Farol => o.farol(p, h < 0.25),
                Cosa::Copo => o.copo(p, 1.6 + h, g),
                Cosa::Adorno => o.adorno(p, 0.8 + h * 0.8, ["regalo_r", "oro", "aero", "perla", "regalo_a", "luz_roja"][(k % 6) as usize]),
                Cosa::Monticulo => o.monticulo(p, 2.0 + h * 2.0, 1.5 + hash(k, 5, sem) * 1.5, 0.6 + h * 0.8, g),
                Cosa::Pinguinos => for j in 0..2 { let b = g + j as f32 * 2.1; o.modelo("pinguino", mas(p, [b.sin() * 1.2, 0.0, b.cos() * 1.2]), 0.85 + 0.1 * j as f32, b + PI, true); },
                Cosa::Reno => o.modelo("reno", p, 1.9, g, true),
                Cosa::Galleta => o.modelo("galleta", p, 1.5 + h * 0.4, al_medio, true),
                Cosa::Barril => o.barril(p, 1.0 + h * 0.3),
                Cosa::Cajas => { let l = 0.8 + h * 0.6; o.caja("madera", "madera", p, l, l * 1.6, l, g, true); o.caja("madera", "madera", [p[0], p[1] + l * 1.6, p[2]], l * 0.7, l * 1.2, l * 0.7, g + 0.3, true); }
                Cosa::Bolsas => { let ld = gy([1.0, 0.0, 0.0], g); for j in 0..5 { for f in 0..2 { let q = mas(p, [ld[0] * (j as f32 - 2.0) * 1.15 + ld[0] * f as f32 * 0.55, 0.25 + f as f32 * 0.45, ld[2] * (j as f32 - 2.0) * 1.15 + ld[2] * f as f32 * 0.55]); o.esfera("bolsas", q, 0.62, 0.45, 8, true); } } }
                Cosa::Contenedor => o.caja("contenedor", "cromo2", p, 1.3, 2.6, 6.0, al_medio, true),
                Cosa::Muro => o.caja("hormigon", "nieve", p, 3.2, 1.4, 0.5, g, true),
                Cosa::Roca => o.roca(p, 1.0 + h * 1.5, k as u32),
                Cosa::Puesto => o.puesto(p, al_medio, k as usize),
            }
        } }
    puestos
}
/// columnas de perla cada `paso` metros a lo largo de una pared de la zona (cortan la repetición de los bloques)
fn pilares(o: &mut Obra, z: usize, u0: f32, v0: f32, u1: f32, v1: f32, alto: f32, paso: f32) {
    let l = ((u1 - u0).powi(2) + (v1 - v0).powi(2)).sqrt(); let n = (l / paso).round().max(1.0) as usize;
    for k in 0..=n { let t = k as f32 / n as f32; o.caja_zona(z, "perla", "nieve", u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, 0.0, 0.85, alto + 0.5, 0.85, true);
        o.esfera("aero", zona_a_mundo(z, u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, alto + 0.9), 0.55, 1.0, 8, false); }
}
/// las casas del círculo central (dos por sector, mirando al árbol)
fn casas_hub() -> Vec<([f32; 3], f32)> { (0..5).flat_map(|z| [22.0f32, 58.0].map(|d| { let a = (z as f32 * 72.0 + d).to_radians(); ([a.sin() * 97.0, 0.0, a.cos() * 97.0], a + PI) })).collect() }

/// lo que llena la zona social: pista de hielo con luces, glorieta, el pueblito de casas a los costados, abetos, bancos,
/// faroles, muñecos, regalos, pingüinos; y el pasto (miles de matas) donde no hay nada
fn social_relleno(o: &mut Obra) {
    let z = 2; let (_, _, v0, v1, hw) = ZONAS[z]; let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y); let az = ZONAS[z].1.to_radians();
    // (lo que ya está: caminos, cine, arte, música, juegos, autitos, escuela, fuente, puestos, iglú, la entrada del cine)
    let mut res: Vec<[f32; 4]> = vec![[-5.5, 5.5, v0, v1], [-hw, hw, 260.5, 270.0], [-hw, hw, 338.5, 348.0], [-59.0, -38.0, 204.0, 240.0], [-41.0, -5.0, 215.0, 229.0], [44.0, 80.0, 205.0, 239.0], [78.0, 106.0, 207.0, 237.0], [4.0, 111.0, 193.0, 210.5],
        [-97.0, -43.0, 279.0, 336.0], [-44.0, 44.0, 361.0, 410.0], [-48.0, -36.0, 361.0, 395.0], [-8.0, 8.0, 294.0, 310.0], [-17.0, -7.0, 244.0, 256.0], [7.0, 17.0, 244.0, 256.0],
        [-17.0, -7.0, 274.0, 286.0], [7.0, 17.0, 274.0, 286.0], [24.0, 36.0, 323.0, 337.0]];
    // —— la pista de patinaje (entre el cine y el camino) ——
    let (pu, pv) = (-22.0f32, 192.0f32); o.piso_zona(z, "suelo_hielo", pu - 11.0, pu + 11.0, pv - 12.0, pv + 12.0, 0.09);
    for (a, b) in [((pu - 11.0, pv - 12.0), (pu + 11.0, pv - 12.0)), ((pu + 11.0, pv - 12.0), (pu + 11.0, pv + 12.0)), ((pu + 11.0, pv + 12.0), (pu - 11.0, pv + 12.0)), ((pu - 11.0, pv + 12.0), (pu - 11.0, pv - 12.0))] {
        o.pared_zona(z, "blanco", a.0, a.1, b.0, b.1, 0.0, 1.0, 0.25); o.luces(zm(a.0, a.1, 1.15), zm(b.0, b.1, 1.15), 0.0, 24); }
    for (u, v) in [(pu - 11.0, pv - 12.0), (pu + 11.0, pv - 12.0), (pu - 11.0, pv + 12.0), (pu + 11.0, pv + 12.0)] { o.farol(zm(u, v, 0.0), true); }
    o.modelo("pinguino", zm(pu - 3.0, pv + 2.0, 0.09), 1.0, az + 0.6, true); o.modelo("pinguino", zm(pu + 4.0, pv - 5.0, 0.09), 0.9, az + 2.0, true); o.modelo("oso", zm(pu + 2.0, pv + 7.0, 0.09), 1.5, az - 0.8, true);
    res.push([pu - 12.5, pu + 12.5, pv - 13.5, pv + 13.5]);
    // —— la glorieta (entre el camino y la casa de arte) ——
    let (gu, gv) = (24.0f32, 222.0f32); let c = zm(gu, gv, 0.0); glorieta(o, c);
    o.modelo("carrusel", zm(-24.0, 303.0, 0.0), 8.5, az, true); o.luz(zm(-24.0, 303.0, 5.0), 16.0, [1.6, 1.2, 0.7]); res.push([-33.0, -15.0, 294.0, 312.0]);
    o.luz([c[0], 3.0, c[2]], 14.0, [1.6, 1.2, 0.6]);
    res.push([gu - 7.5, gu + 7.5, gv - 7.5, gv + 7.5]);
    // —— los modelos de Rezona: vuelta al mundo, capilla, torre del reloj, kioscos de chocolate, sube y baja, autitos ——
    noria(o, zm(70.0, 385.0, 0.0), az); res.push([57.0, 83.0, 379.0, 391.0]); o.luz(zm(70.0, 385.0, 11.0), 22.0, [1.5, 1.2, 1.6]);
    capilla(o, zm(-64.0, 392.0, 0.0), az + PI); res.push([-71.0, -57.0, 385.0, 399.0]);
    torre_reloj(o, zm(-24.0, 355.0, 0.0), az + PI); res.push([-28.0, -20.0, 351.0, 359.0]);
    paseo(o, &mut res);
    for u in [-82.0f32, -58.0] { sube_baja(o, zm(u, 306.0, 0.05), az + PI / 2.0); }
    autitos(o);
    // —— el pueblito de los costados y lo demás ——
    rellenar(o, z, [-hw + 2.5, -86.0, v0 + 3.0, v1 - 3.0], 0.0, &res, &[(Cosa::Casa, 12), (Cosa::Abeto, 10), (Cosa::Farol, 8)], 901);
    rellenar(o, z, [106.0, hw - 2.5, v0 + 3.0, v1 - 3.0], 0.0, &res, &[(Cosa::Abeto, 8), (Cosa::Farol, 5), (Cosa::Muneco, 2)], 902);
    res.push([-hw, -86.0, v0, v1]); res.push([106.0, hw, v0, v1]);
    let puestos = rellenar(o, z, [-hw + 2.5, hw - 2.5, v0 + 3.0, v1 - 3.0], 0.0, &res, &[(Cosa::Casa, 8), (Cosa::AbetoDeco, 6), (Cosa::Abeto, 22), (Cosa::Banco, 10), (Cosa::Muneco, 5), (Cosa::Regalos, 6),
        (Cosa::Farol, 14), (Cosa::Copo, 3), (Cosa::Adorno, 6), (Cosa::Pinguinos, 3), (Cosa::Reno, 2), (Cosa::Galleta, 5), (Cosa::Puesto, 4)], 903);
    // (el pasto: matas donde no hay nada, más tupidas en la arboleda)
    let (mut k, mut hechas) = (0, 0);
    while hechas < 3600 && k < 60000 { k += 1; let (u, v) = (-hw + 2.0 + hash(k, 1, 940) * (2.0 * hw - 4.0), v0 + 2.0 + hash(k, 2, 940) * (v1 - v0 - 4.0));
        let arboleda = u > 45.0 && u < 105.0 && v > 285.0 && v < 330.0;
        if !arboleda && hash(k, 5, 940) < 0.35 { continue; }
        if !arboleda && res.iter().any(|q| u > q[0] && u < q[1] && v > q[2] && v < q[3]) { continue; }
        if puestos.iter().any(|p| (p.0 - u).powi(2) + (p.1 - v).powi(2) < (p.2 * 0.8).powi(2)) { continue; }
        let h = hash(k, 3, 940); o.mata(zm(u, v, 0.02), 0.6 + h * 0.5, 0.35 + h * 0.3, hash(k, 4, 940) * TAU); hechas += 1; }
}

/// la escuela por fuera: zócalo, cornisa, techo a dos aguas nevado (caballete a lo ancho), chimeneas, ventanas y el cartel
fn detalles_escuela(o: &mut Obra, z: usize, cu: f32, cv: f32) {
    let (hu, hv) = (36.0f32, 21.0f32); let (u0, u1, v0, v1) = (cu - hu, cu + hu, cv - hv, cv + hv); let az = ZONAS[z].1.to_radians(); let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y);
    let dir = |u: f32, v: f32| sub(zm(u, v, 0.0), zm(0.0, 0.0, 0.0));
    // (el zócalo de piedra y las dos cornisas van sólo hacia afuera: por dentro no asoman)
    let afuera = |a: (f32, f32), b: (f32, f32), n: (f32, f32), gr: f32| { let d = gr / 2.0 - 0.22; ((a.0 + n.0 * d, a.1 + n.1 * d), (b.0 + n.0 * d, b.1 + n.1 * d)) };
    for (a, b, n) in [((u0, v1), (u1, v1), (0.0, 1.0)), ((u1, v0), (u1, v1), (1.0, 0.0)), ((u0, v0), (cu - 3.2, v0), (0.0, -1.0)), ((cu + 3.2, v0), (u1, v0), (0.0, -1.0))] { let (a, b) = afuera(a, b, n, 0.95); o.pared_zona(z, "adoquin", a.0, a.1, b.0, b.1, 0.0, 0.9, 0.95); }
    for (a, b, n) in [((u0 - 0.3, v1), (u1 + 0.3, v1), (0.0, 1.0)), ((u0, v0 - 0.3), (u0, v1 + 0.3), (-1.0, 0.0)), ((u1, v0 - 0.3), (u1, v1 + 0.3), (1.0, 0.0)), ((u0 - 0.3, v0), (u1 + 0.3, v0), (0.0, -1.0))] {
        let (c, d) = afuera(a, b, n, 1.1); o.pared_zona(z, "perla", c.0, c.1, d.0, d.1, 7.5, 0.6, 1.1); let (c, d) = afuera(a, b, n, 0.8); o.pared_zona(z, "perla", c.0, c.1, d.0, d.1, 3.9, 0.3, 0.8); }
    let (ya, yc) = (8.3, 14.5);
    for s in [-1.0f32, 1.0] { let ve = if s < 0.0 { v0 - 1.0 } else { v1 + 1.0 };
        let q = [zm(u0 - 1.0, ve, ya - 0.4), zm(u1 + 1.0, ve, ya - 0.4), zm(u1 + 1.0, cv, yc), zm(u0 - 1.0, cv, yc)];
        o.quad_hacia("techo", q, mas(dir(0.0, s), [0.0, 1.0, 0.0]), false); o.quad_hacia("madera", q.map(|p| [p[0], p[1] - 0.1, p[2]]), [0.0, -1.0, 0.0], false);
        o.viga("nieve", zm(u0 - 1.0, ve, ya - 0.45), zm(u1 + 1.0, ve, ya - 0.45), 0.35, false);
        o.luces(zm(u0 - 1.0, ve - 0.1 * s, ya - 0.55), zm(u1 + 1.0, ve - 0.1 * s, ya - 0.55), 0.6, 60); }
    for u in [u0, u1] { o.tri_hacia("hielo_bloque", [zm(u, v0, ya - 0.05), zm(u, v1, ya - 0.05), zm(u, cv, yc - 0.1)], dir(if u < cu { -1.0 } else { 1.0 }, 0.0)); }
    o.viga("nieve", zm(u0 - 1.1, cv, yc + 0.15), zm(u1 + 1.1, cv, yc + 0.15), 0.6, false);
    for u in [cu - 20.0, cu + 20.0] { o.caja_zona(z, "adoquin", "roca", u, cv + 7.0, ya, 0.8, 6.5, 0.8, false); o.humos.push(zm(u, cv + 7.0, ya + 6.8)); }
    o.caja_zona(z, "perla", "oro", cu, v0 - 0.1, ya, 3.5, 4.0, 0.4, false); o.esfera("blanco", zm(cu, v0 - 0.55, ya + 2.0), 1.4, 1.0, 16, false); o.esfera("oro", zm(cu, v0 - 0.62, ya + 2.0), 0.15, 1.0, 6, false);
    o.viga("pvp", zm(cu, v0 - 0.7, ya + 2.0), zm(cu, v0 - 0.7, ya + 3.0), 0.08, false); o.viga("pvp", zm(cu, v0 - 0.7, ya + 2.0), zm(cu + 0.7, v0 - 0.7, ya + 2.0), 0.08, false);
    let mut u = u0 + 4.0; while u < u1 - 3.0 { if (u - cu).abs() > 6.0 { for y in [2.0f32, 6.0] { o.ventana(zm(u, v0 - 0.3, y), az + PI, if y < 3.0 { "regalo_a" } else { "regalo_r" }, 1.5); } } u += 6.0; }
    let mut u = u0 + 4.0; while u < u1 - 3.0 { if (u - cu).abs() > 6.0 { for y in [2.0f32, 6.0] { o.ventana(zm(u, v1 + 0.3, y), az, if y < 3.0 { "regalo_a" } else { "regalo_r" }, 1.5); } } u += 6.0; }
    o.cartel("ESCUELA", zm(cu, v0 - 0.85, 4.4), az + PI, 0.36);
    for s in [-1.0f32, 1.0] { o.abeto_decorado(zm(cu + s * 9.0, v0 - 4.0, 0.0), 5.0, (40.0 + s) as u32); o.farol(zm(cu + s * 4.5, v0 - 2.0, 0.0), false); }
}

/// el árbol central: tronco de corteza, un núcleo 3D generado para el volumen, y encima cientos de ramas con textura
/// (tarjetas recortadas que caen en las puntas) en verticilos; la cinta dorada en espiral con moños, bolas brillantes,
/// cuatro tiras de luces, la estrella y sus luces
fn arbol_central(o: &mut Obra) {
    let (y0, alto) = (1.05f32, 42.0f32); let radio = |y: f32| { let t = ((y - y0 - 2.5) / (alto - 3.0)).clamp(0.0, 1.0); 0.9 + 16.5 * (1.0 - t).powf(0.62) * (1.0 - 0.18 * t) };
    o.cono("corteza", [0.0, y0, 0.0], 1.6, 0.4, alto * 0.9, 16, false, true);
    o.modelo("arbol", [0.0, y0, 0.0], alto * 1.02, 0.4, false);
    let m = mi("rama"); let up = [0.0, 1.0, 0.0];
    let mut y = y0 + 3.0; let mut capa = 0; o.ramas = true;
    while y < y0 + alto - 2.0 {
        let r = radio(y); let n = ((TAU * r / 1.6) as usize).clamp(7, 64); let giro0 = capa as f32 * 2.399;
        for k in 0..n { let h = hash(capa, k as i32, 501); let a = giro0 + k as f32 / n as f32 * TAU + (h - 0.5) * 0.3;
            let l = (r * (0.92 + h * 0.2) - 0.4).max(1.2); let w = (l * 0.36).clamp(0.8, 3.0); let cae = l * (0.16 + hash(capa, k as i32, 502) * 0.14);
            let d = [a.sin(), 0.0, a.cos()]; let lado = [a.cos(), 0.0, -a.sin()]; let base = [d[0] * 0.5, y + 0.3, d[2] * 0.5];
            let pt = |t: f32| [base[0] + d[0] * l * t, base[1] + l * 0.12 * t - cae * t * t, base[2] + d[2] * l * t];
            let (p0, p1, p2) = (pt(0.0), pt(0.5), pt(1.0));
            let ancho = |t: f32| w * (0.55 + 0.45 * (1.0 - (t - 0.45).abs() * 1.6).max(0.0));
            let mut vs = vec![]; let mut ix: Vec<u32> = vec![];
            for (eje, ju) in [(lado, 0u32), (up, 1)] { let b = vs.len() as u32;
                for (p, t) in [(p0, 0.0f32), (p1, 0.5), (p2, 1.0)] { let wv = ancho(t) * if ju == 1 { 0.6 } else { 1.0 };
                    vs.push((mas(p, [eje[0] * wv, eje[1] * wv, eje[2] * wv]), up, [t, 0.25])); vs.push((mas(p, [-eje[0] * wv, -eje[1] * wv, -eje[2] * wv]), up, [t, 0.75])); }
                for s in 0..2u32 { let (a0, a1, b0, b1) = (b + s * 2, b + s * 2 + 1, b + s * 2 + 2, b + s * 2 + 3); ix.extend_from_slice(&[a0, b0, b1, a0, b1, a1, a0, b1, b0, a0, a1, b1]); } }
            o.tris(m, [base[0] + d[0] * l * 0.5, y, base[2] + d[2] * l * 0.5], &vs, &ix, false);
        }
        y += 0.8 + (1.0 - (y - y0) / alto) * 0.2; capa += 1;
    }
    o.ramas = false;
    // (la cinta dorada en espiral, de los dos lados, con moños)
    let n = 260; let mut vs = vec![]; let mut ix: Vec<u32> = vec![];
    for k in 0..=n { let t = k as f32 / n as f32; let y = y0 + 4.0 + t * (alto - 8.0); let a = t * 3.2 * TAU; let r = radio(y) * 0.97 + 0.35; let o2 = [a.sin(), 0.0, a.cos()];
        for dy in [-0.38f32, 0.38] { vs.push(([o2[0] * r, y + dy, o2[2] * r], o2, [t * 30.0, dy + 0.5])); } }
    for k in 0..n as u32 { let (a, b) = (k * 2, k * 2 + 2); ix.extend_from_slice(&[a, b, a + 1, a + 1, b, b + 1, a, a + 1, b, a + 1, b + 1, b]); }
    o.tris(mi("oro"), [0.0, y0 + alto / 2.0, 0.0], &vs, &ix, false);
    for k in 0..9 { let t = (k as f32 + 0.5) / 9.0; let y = y0 + 4.0 + t * (alto - 8.0); let a = t * 3.2 * TAU; let r = radio(y) + 0.6; let c = [a.sin() * r, y, a.cos() * r];
        let ld = [a.cos(), 0.0, -a.sin()];
        for s in [-1.0f32, 1.0] { o.esfera("oro", [c[0] + ld[0] * s * 0.6, c[1] + 0.15, c[2] + ld[2] * s * 0.6], 0.55, 0.55, 8, false); o.viga("oro", c, [c[0] + ld[0] * s * 0.5, c[1] - 1.3, c[2] + ld[2] * s * 0.5], 0.22, false); }
        o.esfera("oro", c, 0.3, 1.0, 6, false); }
    // (las bolas: rojas, azules, plateadas, doradas y de vidrio aero, de varios tamaños)
    let mats = ["bola_roja", "bola_azul", "bola_plata", "oro", "aero", "bola_roja", "regalo_v"];
    for k in 0..190 { let y = y0 + 3.5 + hash(k, 1, 503) * (alto - 7.0); let a = hash(k, 2, 503) * TAU; let r = radio(y) * (0.9 + hash(k, 4, 503) * 0.08) + 0.2;
        let t = 0.3 + hash(k, 3, 503) * 0.45 * (radio(y) / 16.0 + 0.4); let c = [a.sin() * r, y - 0.2, a.cos() * r];
        o.esfera(mats[k as usize % mats.len()], c, t, 1.0, 10, false); o.viga("oro", [c[0], c[1] + t, c[2]], [c[0], c[1] + t + 0.12, c[2]], t * 0.35, false); }
    // (cuatro tiras de luces)
    let focos = ["luz_calida", "luz_roja", "luz_verde", "luz_azul"];
    for tira in 0..4 { for k in 0..150 { let t = k as f32 / 150.0; let y = y0 + 3.0 + t * (alto - 6.0); let a = t * 4.5 * TAU + tira as f32 * TAU / 4.0;
        let r = radio(y) * 0.98 + 0.25 - (k % 2) as f32 * 0.25; o.foco(if tira == 0 { "luz_calida" } else { focos[(k + tira) % 4] }, [a.sin() * r, y, a.cos() * r], 0.16); } }
    o.estrella([0.0, y0 + alto + 1.6, 0.0], 2.8);
    for (k, (yy, c)) in [(8.0f32, [2.2f32, 0.5, 0.35]), (16.0, [0.5, 1.8, 0.7]), (24.0, [0.6, 1.0, 2.2]), (34.0, [2.0, 1.6, 0.6])].iter().enumerate() {
        let a = k as f32 * 1.7; o.luz([a.sin() * 15.0, *yy, a.cos() * 15.0], 26.0, *c); }
    o.luz([0.0, y0 + alto + 1.0, 0.0], 45.0, [2.8, 2.2, 0.9]);
}
impl Obra {
    /// un óvalo vertical (de los dos lados) de cara a `giro`: la superficie mágica de un portal
    fn ovalo(&mut self, mat: &str, c: [f32; 3], rx: f32, ry: f32, giro: f32) {
        let m = mi(mat); let n = gy([0.0, 0.0, 1.0], giro); let x = gy([1.0, 0.0, 0.0], giro); let seg = 32;
        let mut vs = vec![(c, n, [0.5, 0.5])]; let mut ix = vec![];
        for k in 0..=seg { let a = k as f32 / seg as f32 * TAU; let (u, v) = (a.cos(), a.sin()); vs.push(([c[0] + x[0] * u * rx, c[1] + v * ry, c[2] + x[2] * u * rx], n, [0.5 + u * 0.5, 0.5 - v * 0.5])); }
        for k in 0..seg as u32 { ix.extend_from_slice(&[0, k + 1, k + 2, 0, k + 2, k + 1]); }
        self.tris(m, c, &vs, &ix, false);
    }
    /// una maceta plateada con flores de Navidad (rojas, con hojas)
    fn maceta(&mut self, c: [f32; 3]) {
        self.cono("bola_plata", c, 0.5, 0.75, 0.75, 12, true, true); self.cono("perla", [c[0], c[1] + 0.75, c[2]], 0.78, 0.78, 0.08, 12, true, false);
        self.esfera("pino", [c[0], c[1] + 0.95, c[2]], 0.6, 0.55, 8, false);
        for k in 0..6 { let a = k as f32 / 6.0 * TAU; self.esfera("bola_roja", [c[0] + a.sin() * 0.38, c[1] + 1.15, c[2] + a.cos() * 0.38], 0.2, 0.6, 6, false); }
        self.esfera("oro", [c[0], c[1] + 1.2, c[2]], 0.12, 1.0, 6, false);
    }
    /// un estandarte: poste plateado con un paño de colores colgado (de los dos lados)
    fn estandarte(&mut self, c: [f32; 3], giro: f32, mat: &str) {
        self.cono("bola_plata", c, 0.09, 0.07, 4.6, 8, true, true); self.esfera("oro", [c[0], c[1] + 4.7, c[2]], 0.16, 1.0, 6, false);
        let x = gy([1.0, 0.0, 0.0], giro); let b = [c[0] + x[0] * 0.15, c[1] + 4.3, c[2] + x[2] * 0.15];
        let q = [b, mas(b, [x[0] * 0.95, 0.0, x[2] * 0.95]), mas(b, [x[0] * 0.95, -2.3, x[2] * 0.95]), [b[0], b[1] - 2.3, b[2]]];
        let n = gy([0.0, 0.0, 1.0], giro); self.quad_hacia(mat, q, n, false); self.quad_hacia(mat, q, [-n[0], -n[1], -n[2]], false);
        self.viga("oro", b, mas(b, [x[0] * 0.95, 0.0, x[2] * 0.95]), 0.06, false);
    }
    /// un seto nevado (caja de pino con nieve arriba)
    fn seto(&mut self, a: [f32; 3], b: [f32; 3]) {
        let c = [(a[0] + b[0]) / 2.0, a[1], (a[2] + b[2]) / 2.0]; let l = ((b[0] - a[0]).powi(2) + (b[2] - a[2]).powi(2)).sqrt(); let g = (b[0] - a[0]).atan2(b[2] - a[2]);
        self.caja("pino", "nieve", c, 0.45, 0.95, l / 2.0, g, true); self.caja("nieve", "nieve", [c[0], 0.95, c[2]], 0.5, 0.12, l / 2.0 + 0.05, g, false);
    }
}
/// las avenidas del círculo (de la plaza a cada portal): setos nevados con macetas en los cortes y estandartes
fn avenidas(o: &mut Obra) {
    let pl = 36.0f32; let telas = ["regalo_a", "regalo_r", "regalo_v", "aero", "regalo_d"];
    for z in 0..5 { let mut v = pl + 7.0; let mut k = 0;
        while v + 9.0 < R_HUB - 8.0 { for s in [-1.0f32, 1.0] { o.seto(zona_a_mundo(z, s * 6.8, v + 1.0, 0.0), zona_a_mundo(z, s * 6.8, v + 9.0, 0.0)); o.maceta(zona_a_mundo(z, s * 6.8, v + 10.6, 0.0)); }
            if k % 2 == 1 { for s in [-1.0f32, 1.0] { o.estandarte(zona_a_mundo(z, s * 4.7, v + 5.0, 0.0), ZONAS[z].1.to_radians() + if s < 0.0 { 0.0 } else { PI }, telas[z]); } }
            v += 12.0; k += 1; }
        // (y en el pasillo de afuera, macetas entre los faroles)
        let mut v = R_HUB + 18.0; while v < ZONAS[z].2 - 4.0 { for s in [-1.0f32, 1.0] { o.maceta(zona_a_mundo(z, s * 4.6, v, 0.0)); } v += 16.0; }
    }
}

/// los modelos de Rezona en el círculo: arcos de caramelo con campanas al salir de la plaza, torres de regalos, cisnes de
/// hielo y renos de luces alrededor de la plaza, y juguetes gigantes sobre el podio del árbol
fn decorar_rezona(o: &mut Obra) {
    for z in 0..5 { let az = ZONAS[z].1.to_radians(); let c = zona_a_mundo(z, 0.0, 55.0, 0.0);
        o.arco(zona_a_mundo(z, -6.5, 55.0, 0.0), zona_a_mundo(z, 6.5, 55.0, 0.0), 4.8);
        o.modelo("campana", [c[0], 6.6, c[2]], 1.3, az, false); }
    for (k, ad) in [45.0f32, 135.0, 225.0, 315.0].iter().enumerate() { let a = ad.to_radians(); o.modelo("torre_regalos", [a.sin() * 31.0, 0.03, a.cos() * 31.0], 4.2 + (k % 2) as f32 * 0.8, a, true); }
    for (n, ad) in [("cisne_hielo", 18.0f32), ("cisne_hielo", 162.0), ("reno_luces", 234.0), ("reno_luces", 306.0)] { let a = ad.to_radians(); let c = [a.sin() * 32.0, 0.03, a.cos() * 32.0];
        o.cono("perla", c, 1.8, 1.9, 0.5, 16, true, true); o.modelo(n, [c[0], 0.5, c[2]], if n == "cisne_hielo" { 2.6 } else { 2.4 }, a + PI / 2.0, true); }
    for (n, ad, h) in [("soldado_juguete", 90.0f32, 3.2f32), ("soldado_juguete", 270.0, 3.2), ("caballo_mecedora", 30.0, 1.7), ("caballo_mecedora", 210.0, 1.7), ("oso_peluche", 150.0, 1.5), ("oso_peluche", 330.0, 1.5)] {
        let a = ad.to_radians(); o.modelo(n, [a.sin() * 10.6, 1.08, a.cos() * 10.6], h, a, true); }
}

// ---------------- estructuras procedurales ----------------
/// el hueco de la escalera del cine en el piso de la zona social (u0, u1, v0, v1)
const HUECO_CINE: [f32; 4] = [-56.5, -45.5, 215.5, 228.5];
/// un piso de la zona en el rectángulo `r` con un hueco `h` (cuatro pedazos alrededor)
fn piso_con_hueco(o: &mut Obra, z: usize, mat: &str, r: [f32; 4], h: [f32; 4], y: f32) {
    o.piso_zona(z, mat, r[0], r[1], r[2], h[2], y); o.piso_zona(z, mat, r[0], r[1], h[3], r[3], y);
    o.piso_zona(z, mat, r[0], h[0], h[2], h[3], y); o.piso_zona(z, mat, h[1], r[1], h[2], h[3], y);
}
/// una butaca de cine de terciopelo (mirando hacia -u de la zona)
fn butaca(o: &mut Obra, z: usize, u: f32, v: f32, y: f32) {
    o.caja_zona(z, "terciopelo", "terciopelo", u, v, y, 0.27, 0.42, 0.26, false); o.caja_zona(z, "terciopelo", "terciopelo", u + 0.27, v, y, 0.06, 1.0, 0.26, false);
    for s in [-1.0f32, 1.0] { o.caja_zona(z, "oro_orn", "oro_orn", u + 0.02, v + s * 0.29, y + 0.42, 0.28, 0.2, 0.03, false); }
}
/// el cine: un hall arriba (de frente al camino, con marquesina, cartel, afiches, boletería, pochoclera, araña, árbol y
/// guirnaldas) y una escalera que baja a la sala subterránea, con doce filas de butacas en escalones que bajan hasta la
/// pantalla, telón rojo, apliques de luz, guirnaldas y coronas
fn cine(o: &mut Obra) {
    let z = 2; let az = ZONAS[z].1.to_radians(); let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y); let frente = az + PI / 2.0;
    let (u0, u1, v0, v1, alto) = (-58.0f32, -40.0f32, 206.0f32, 238.0f32, 8.0f32); let vc = (v0 + v1) / 2.0;
    // (el hall: piso de mármol con el hueco de la escalera, paredes, columnas, techo a dos aguas)
    piso_con_hueco(o, z, "perla", [u0, u1, v0, v1], HUECO_CINE, 0.06);
    o.caja_zona(z, "yeso", "perla", u0, vc, 0.0, 0.3, alto, (v1 - v0) / 2.0, true);
    for v in [v0, v1] { o.caja_zona(z, "yeso", "perla", (u0 + u1) / 2.0, v, 0.0, (u1 - u0) / 2.0, alto, 0.3, true); }
    o.caja_zona(z, "yeso", "perla", u1, (v0 + vc - 4.0) / 2.0, 0.0, 0.3, alto, (vc - 4.0 - v0) / 2.0, true); o.caja_zona(z, "yeso", "perla", u1, (vc + 4.0 + v1) / 2.0, 0.0, 0.3, alto, (v1 - vc - 4.0) / 2.0, true);
    o.caja_zona(z, "yeso", "perla", u1, vc, 4.4, 0.3, alto - 4.4, 4.0, true);
    for v in [v0, v0 + 6.0, vc - 4.6, vc + 4.6, v1 - 6.0, v1] { o.caja_zona(z, "perla", "oro_orn", u1 + 0.35, v, 0.0, 0.45, alto + 0.3, 0.45, true); }
    o.caja_zona(z, "piedra", "piedra", u1 + 0.1, vc, 0.0, 0.6, 0.8, (v1 - v0) / 2.0 + 0.4, false);
    let (ya, yc) = (alto, alto + 5.0); let up = [0.0, 1.0, 0.0];
    for (vv, s) in [(v0 - 0.8, -1.0f32), (v1 + 0.8, 1.0)] { o.quad_hacia("techo", [zm(u0 - 0.8, vv, ya - 0.3), zm(u1 + 0.8, vv, ya - 0.3), zm(u1 + 0.8, vc, yc), zm(u0 - 0.8, vc, yc)], mas(sub(zm(0.0, s, 0.0), zm(0.0, 0.0, 0.0)), up), false);
        o.viga("nieve", zm(u0 - 0.8, vv, ya - 0.35), zm(u1 + 0.8, vv, ya - 0.35), 0.3, false); o.luces(zm(u1 + 0.9, vv, ya - 0.4), zm(u1 + 0.9, vc, yc - 0.1), 0.0, 16); }
    for u in [u0, u1] { o.tri_hacia("yeso", [zm(u, v0, ya), zm(u, v1, ya), zm(u, vc, yc - 0.1)], sub(zm(if u > u0 { 1.0 } else { -1.0 }, 0.0, 0.0), zm(0.0, 0.0, 0.0))); }
    o.quad_hacia("yeso", [zm(u0, v0, ya - 0.05), zm(u1, v0, ya - 0.05), zm(u1, v1, ya - 0.05), zm(u0, v1, ya - 0.05)], [0.0, -1.0, 0.0], false);
    o.corona(zm(u1 + 0.5, vc, ya + 2.0), frente, 1.3);
    // (la marquesina con focos, el cartel y los afiches)
    o.caja_zona(z, "oro_orn", "oro_orn", u1 + 1.6, vc, 4.5, 1.3, 0.5, 5.5, false);
    for k in 0..22 { let v = vc - 5.4 + k as f32 * 10.8 / 21.0; o.foco(if k % 2 == 0 { "luz_calida" } else { "luz_roja" }, zm(u1 + 2.95, v, 4.55), 0.13); }
    o.cartel("CINE", zm(u1 + 0.75, vc, 5.6), frente, 0.42);
    for (k, v) in [v0 + 3.0, v0 + 9.5, v1 - 9.5, v1 - 3.0].iter().enumerate() { o.caja_zona(z, "oro_orn", "oro_orn", u1 + 0.35, *v, 1.2, 0.06, 3.0, 1.15, false);
        lienzo(o, 12 + k, zm(u1 + 0.425, *v, 2.7), frente, 1.9, 2.6);
        for (dv, y) in [(-1.05f32, 1.25f32), (1.05, 1.25), (-1.05, 4.15), (1.05, 4.15), (-1.05, 2.7), (1.05, 2.7), (0.0, 4.15), (0.0, 1.25)] { o.foco("luz_calida", zm(u1 + 0.45, *v + dv, y), 0.06); } }
    // (el carrito de pochoclos al lado de la alfombra roja)
    let (pu, pv) = (u1 + 7.0, vc - 8.0);
    o.caja_zona(z, "pl_rojo", "blanco", pu, pv, 0.35, 0.6, 0.7, 0.42, true); o.caja_zona(z, "ventana", "ventana", pu, pv, 1.05, 0.52, 0.62, 0.36, false);
    for k in 0..16 { let (a, b) = (hash(k, 1, 77) - 0.5, hash(k, 2, 77) - 0.5); o.esfera(if k % 3 == 0 { "pl_amarillo" } else { "blanco" }, zm(pu + a * 0.8, pv + b * 0.55, 1.12 + hash(k, 3, 77) * 0.2), 0.07, 0.8, 6, false); }
    o.caja_zona(z, "caramelo", "caramelo", pu, pv, 1.67, 0.68, 0.12, 0.5, false); o.cartel("POCHOCLOS", zm(pu + 0.69, pv, 1.85), frente, 0.035);
    for s in [-1.0f32, 1.0] { o.ovalo("pizarron", zm(pu - 0.2, pv + s * 0.44, 0.32), 0.3, 0.3, az); }
    for s in [-1.0f32, 1.0] { o.farol(zm(u1 + 3.5, vc + s * 6.5, 0.0), false); o.abeto_decorado(zm(u1 + 3.0, vc + s * 10.0, 0.0), 3.5, (60.0 + s) as u32); }
    // (adentro: boletería, pochoclera, árbol, araña, guirnaldas, baranda de la escalera)
    o.caja_zona(z, "madera_roja", "oro_orn", u1 - 3.0, v0 + 3.5, 0.06, 1.8, 1.1, 1.0, true); o.caja_zona(z, "ventana", "ventana", u1 - 3.0, v0 + 3.5, 1.16, 1.7, 1.2, 0.05, false);
    o.caja_zona(z, "caramelo", "blanco", u1 - 3.0, v1 - 3.5, 0.06, 0.9, 1.1, 0.6, true); o.caja_zona(z, "ventana", "ventana", u1 - 3.0, v1 - 3.5, 1.16, 0.8, 0.8, 0.55, false);
    o.esfera("caramelo", zm(u1 - 3.0, v1 - 3.5, 2.0), 0.9, 0.5, 12, false);
    o.abeto_decorado(zm(u0 + 2.5, v0 + 3.0, 0.06), 5.5, 61); o.abeto_decorado(zm(u0 + 2.5, v1 - 3.0, 0.06), 5.5, 62);
    let ca = zm((u0 + u1) / 2.0, vc, ya - 1.6); o.esfera("oro_orn", ca, 0.5, 1.0, 10, false);
    for k in 0..12 { let a = k as f32 / 12.0 * TAU; o.foco("luz_calida", [ca[0] + a.sin() * 1.3, ca[1] - 0.3, ca[2] + a.cos() * 1.3], 0.15); o.viga("oro", ca, [ca[0] + a.sin() * 1.3, ca[1] - 0.3, ca[2] + a.cos() * 1.3], 0.05, false); }
    o.luz(ca, 18.0, [1.6, 1.3, 0.8]);
    for v in [v0 + 0.4, v1 - 0.4] { o.viga("guirnalda", zm(u0 + 0.5, v, 5.5), zm(u1 - 0.5, v, 5.5), 0.35, false); o.luces(zm(u0 + 0.5, v, 5.3), zm(u1 - 0.5, v, 5.3), 0.4, 18); }
    let h = HUECO_CINE;
    for (a, b) in [((h[0], h[2]), (h[1], h[2])), ((h[0], h[3]), (h[1], h[3])), ((h[1], h[2]), (h[1], h[3]))] {
        o.viga("oro_orn", zm(a.0, a.1, 1.0), zm(b.0, b.1, 1.0), 0.09, true); let l = ((b.0 - a.0).powi(2) + (b.1 - a.1).powi(2)).sqrt(); let n = (l / 1.2) as usize;
        for k in 0..=n { let t = k as f32 / n.max(1) as f32; o.viga("oro_orn", zm(a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t, 0.06), zm(a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t, 1.0), 0.05, false); } }
    // (la escalera: diez escalones de 30 cm que bajan hacia el oeste, con paredes a los costados)
    for k in 0..10 { let top = -0.3 * (k + 1) as f32; o.caja_zona(z, "perla", "alfombra", h[1] - 0.5 - k as f32 * 1.05, (h[2] + h[3]) / 2.0, -3.3, 0.53, 3.3 + top, (h[3] - h[2]) / 2.0, true); }
    for v in [h[2], h[3]] { o.caja_zona(z, "terciopelo", "perla", (h[0] + h[1]) / 2.0, v, -3.3, (h[1] - h[0]) / 2.0, 3.3, 0.15, true); }
    o.caja_zona(z, "terciopelo", "perla", h[1], (h[2] + h[3]) / 2.0, -3.3, 0.15, 3.3, (h[3] - h[2]) / 2.0, true);
    // —— la sala, bajo tierra ——
    let (s0, s1, w0, w1) = (-96.0f32, -56.0f32, 204.0f32, 240.0f32); let piso = -10.4;
    o.quad_hacia("terciopelo", [zm(s0, w0, -0.3), zm(s1, w0, -0.3), zm(s1, w1, -0.3), zm(s0, w1, -0.3)], [0.0, -1.0, 0.0], false);
    for v in [w0, w1] { o.caja_zona(z, "terciopelo", "oro_orn", (s0 + s1) / 2.0, v, piso, (s1 - s0) / 2.0, -0.3 - piso, 0.3, true); }
    o.caja_zona(z, "terciopelo", "oro_orn", s0, (w0 + w1) / 2.0, piso, 0.3, -0.3 - piso, (w1 - w0) / 2.0, true);
    for (a, b) in [(w0, h[2]), (h[3], w1)] { o.caja_zona(z, "terciopelo", "oro_orn", s1, (a + b) / 2.0, piso, 0.3, -0.3 - piso, (b - a) / 2.0, true); }
    o.caja_zona(z, "terciopelo", "oro_orn", s1, (h[2] + h[3]) / 2.0, piso, 0.3, -3.3 - piso, (h[3] - h[2]) / 2.0, true);
    for r in 0..12 { let (ua, ub) = (s1 - 2.5 * (r + 1) as f32, s1 - 2.5 * r as f32); let y = -3.0 - 0.6 * r as f32;
        o.caja_zona(z, "terciopelo", "alfombra", (ua + ub) / 2.0, (w0 + w1) / 2.0, piso, 1.25, y - piso, (w1 - w0) / 2.0 - 0.3, true);
        let mut v = w0 + 2.2; while v < w1 - 2.0 { if (v - (w0 + w1) / 2.0).abs() > 1.3 { butaca(o, z, ua + 1.0, v, y); } v += 0.62; }
        for v in [w0 + 0.9, w1 - 0.9] { o.foco("luz_calida", zm(ua + 1.25, v, y + 0.08), 0.06); } }
    o.caja_zona(z, "alfombra", "alfombra", (s0 + s1 - 60.0) / 2.0 - 0.0, (w0 + w1) / 2.0, piso, 0.0, 0.0, 0.0, false);
    o.piso_zona(z, "alfombra", s0, s1 - 30.0, w0, w1, piso + 0.02);
    o.caja_zona(z, "perla", "madera", s0 + 3.5, (w0 + w1) / 2.0, piso, 3.2, 0.7, 14.0, true);
    o.caja_zona(z, "pantalla", "pantalla", s0 + 0.4, (w0 + w1) / 2.0, piso + 1.6, 0.06, 6.6, 12.5, false);
    // (el cartel del hall: «SALA» sobre la escalera)
    // (el cilindro verde de «Poner video»: abajo, al costado del escenario —no tapa la pantalla—; te acercás y Usar)
    let pv = PILAR_VIDEO; let pc = zm(pv.0, pv.1, piso);
    o.cono("oro_orn", pc, 0.85, 0.8, 0.18, 24, true, true);
    o.cono("luz_verde", [pc[0], pc[1] + 0.18, pc[2]], 0.42, 0.42, 2.1, 20, true, false);
    o.cono("aero", [pc[0], pc[1] + 0.18, pc[2]], 0.58, 0.58, 2.2, 24, false, true);
    for y in [0.7f32, 1.45] { o.cono("oro_orn", [pc[0], pc[1] + y, pc[2]], 0.62, 0.62, 0.06, 24, false, false); }
    o.cono("oro_orn", [pc[0], pc[1] + 2.38, pc[2]], 0.66, 0.5, 0.14, 24, true, false);
    o.esfera("luz_verde", [pc[0], pc[1] + 2.75, pc[2]], 0.2, 1.0, 12, false);
    o.luz([pc[0], pc[1] + 1.4, pc[2]], 5.5, [0.4, 1.6, 0.6]);
    o.cartel("PONER VIDEO", zm(pv.0, pv.1 + 1.1, piso + 3.3), frente, 0.06);
    o.cartel("SALA", zm(u0 + 0.6, vc, 4.6), frente, 0.16);
    for (a, b) in [((-12.8f32, 1.4f32), (12.8, 1.4)), ((12.8, 1.4), (12.8, 8.4)), ((12.8, 8.4), (-12.8, 8.4)), ((-12.8, 8.4), (-12.8, 1.4))] {
        o.viga("oro_orn", zm(s0 + 0.5, (w0 + w1) / 2.0 + a.0, piso + a.1), zm(s0 + 0.5, (w0 + w1) / 2.0 + b.0, piso + b.1), 0.25, false); }
    for s in [-1.0f32, 1.0] { for k in 0..7 { let v = (w0 + w1) / 2.0 + s * (13.4 + k as f32 * 0.45); o.caja_zona(z, "terciopelo", "oro_orn", s0 + 0.7 + (k % 2) as f32 * 0.15, v, piso, 0.12, 9.8, 0.24, false); } }
    for k in 0..30 { let v = (w0 + w1) / 2.0 - 13.0 + k as f32 * 26.0 / 29.0; o.caja_zona(z, "terciopelo", "terciopelo", s0 + 0.7 + (k % 2) as f32 * 0.1, v, -1.6, 0.12, 1.2, 0.45, false); }
    for v in [w0 + 0.4, w1 - 0.4] { o.viga("guirnalda", zm(s0 + 1.0, v, -1.5), zm(s1 - 1.0, v, -1.5), 0.32, false); o.luces(zm(s0 + 1.0, v, -1.8), zm(s1 - 1.0, v, -1.8), 0.5, 26);
        for u in [-62.0f32, -72.0, -82.0, -92.0] { o.corona(zm(u, v + if v < 222.0 { 0.35 } else { -0.35 }, -3.2), az + if v < 222.0 { 0.0 } else { PI }, 0.55);
            o.foco("luz_calida", zm(u + 2.5, v + if v < 222.0 { 0.3 } else { -0.3 }, -4.5), 0.18); } }
    for v in [w0 + 2.0, w1 - 2.0] { o.abeto_decorado(zm(s0 + 6.5, v, piso), 4.0, (v as u32) + 9); }
    for u in [-64.0f32, -80.0] { o.luz(zm(u, 222.0, -2.0), 22.0, [1.0, 0.75, 0.55]); }
    o.luz(zm(s0 + 6.0, 222.0, piso + 4.0), 18.0, [0.7, 0.8, 1.2]);
    // (afuera: alfombra roja con cordones hasta el camino)
    o.piso_zona(z, "alfombra", u1 + 0.4, -6.0, vc - 3.5, vc + 3.5, 0.08);
    let mut u = u1 + 3.0; while u < -8.0 { for s in [-1.0f32, 1.0] { let p = zm(u, vc + s * 4.0, 0.0); o.cono("oro", p, 0.08, 0.06, 1.0, 8, true, true); o.esfera("oro", [p[0], 1.05, p[2]], 0.12, 1.0, 6, false);
        if u + 2.5 < -8.0 { o.viga("terciopelo", zm(u, vc + s * 4.0, 0.85), zm(u + 2.5, vc + s * 4.0, 0.85), 0.07, false); } } u += 2.5; }
}
/// el paseo navideño: una calle de puestos grandes a los dos lados del camino que cruza (al este), con arcos de luces,
/// faroles, abetos y mesitas
fn paseo(o: &mut Obra, res: &mut Vec<[f32; 4]>) {
    let z = 2; let az = ZONAS[z].1.to_radians(); let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y);
    let mut k = 0; let mut u = 12.0f32;
    while u < 110.0 { for (vv, s) in [(256.5f32, 1.0f32), (273.5, -1.0)] { o.puesto(zm(u, vv, 0.03), az + if s > 0.0 { 0.0 } else { PI }, k); k += 1; } u += 7.4; }
    let mut u = 15.0f32; while u < 110.0 { o.arco(zm(u, 260.0, 0.0), zm(u, 270.0, 0.0), 4.6); u += 18.0; }
    let mut u = 18.5f32; while u < 110.0 { for vv in [259.6f32, 270.4] { o.farol(zm(u, vv, 0.0), (u as i32) % 37 == 0); } u += 14.8; }
    res.push([8.0, 114.0, 252.0, 278.0]);
}
/// un marcador sobre dos postes, con su pizarra, focos y guirnalda
fn marcador(o: &mut Obra, c: [f32; 3], giro: f32) {
    let v = |x: f32, y: f32, zz: f32| mas(c, gy([x, y, zz], giro));
    for x in [-1.8f32, 1.8] { o.cono("cromo2", v(x, 0.0, 0.0), 0.1, 0.1, 4.0, 8, true, true); }
    o.caja("contenedor", "cromo2", v(0.0, 3.0, 0.0), 2.3, 1.8, 0.2, giro, false); o.caja("pizarron", "pizarron", v(0.0, 3.2, 0.21), 2.0, 1.4, 0.01, giro, false);
    for i in 0..10 { o.foco(if i % 2 == 0 { "luz_calida" } else { "luz_roja" }, v(-2.1 + i as f32 * 0.47, 4.9, 0.25), 0.1); }
    o.viga("guirnalda", v(-2.3, 4.85, 0.2), v(2.3, 4.85, 0.2), 0.25, false);
}
/// una barricada de hormigón con franjas
fn barricada(o: &mut Obra, c: [f32; 3], g: f32) {
    let v = |x: f32, y: f32, zz: f32| mas(c, gy([x, y, zz], g)); o.caja("hormigon", "nieve", c, 1.6, 1.1, 0.35, g, true);
    for i in 0..4 { let x = -1.2 + i as f32 * 0.8; o.viga(if i % 2 == 0 { "bola_roja" } else { "blanco" }, v(x - 0.2, 0.3, 0.36), v(x + 0.2, 0.9, 0.36), 0.15, false); }
}
/// una torre de vigía de madera: cuatro patas con cruces, plataforma con baranda, escalera y techo
fn torre_vigia(o: &mut Obra, c: [f32; 3], g: f32) {
    let v = |x: f32, y: f32, zz: f32| mas(c, gy([x, y, zz], g)); let (r, h) = (1.4f32, 6.0f32);
    for (sx, sz) in [(-1.0f32, -1.0f32), (1.0, -1.0), (-1.0, 1.0), (1.0, 1.0)] { o.viga("troncos", v(sx * r * 1.15, 0.0, sz * r * 1.15), v(sx * r, h, sz * r), 0.22, true); }
    for y in [1.8f32, 3.8] { for (a, b) in [((-r, -r), (r, -r)), ((r, -r), (r, r)), ((r, r), (-r, r)), ((-r, r), (-r, -r))] { o.viga("madera", v(a.0, y, a.1), v(b.0, y + 1.0, b.1), 0.1, false); } }
    o.caja("madera", "madera", v(0.0, h, 0.0), r + 0.4, 0.2, r + 0.4, g, true);
    for (a, b) in [((-r, -r), (r, -r)), ((r, -r), (r, r)), ((r, r), (-r, r))] { o.viga("madera", v(a.0 * 1.25, h + 1.0, a.1 * 1.25), v(b.0 * 1.25, h + 1.0, b.1 * 1.25), 0.12, true); }
    for k in 0..12 { let y = k as f32 * 0.5; o.viga("madera", v(-0.35, y, r * 1.3), v(0.35, y, r * 1.3), 0.07, false); } for x in [-0.4f32, 0.4] { o.viga("madera", v(x, 0.0, r * 1.3), v(x, h, r * 1.3), 0.08, false); }
    o.cono("techo_madera", v(0.0, h + 2.2, 0.0), r * 1.8, 0.1, 1.4, 4, true, false); for (sx, sz) in [(-1.0f32, -1.0f32), (1.0, -1.0), (-1.0, 1.0), (1.0, 1.0)] { o.viga("madera", v(sx * r * 1.2, h, sz * r * 1.2), v(sx * r * 1.2, h + 2.2, sz * r * 1.2), 0.1, false); }
}
/// la vuelta al mundo: dos aros con rayos, eje sobre patas en A, doce cabinas de colores y luces en el borde
fn noria(o: &mut Obra, c: [f32; 3], az: f32) {
    let r = 10.0f32; let hc = r + 1.6; let eje = gy([0.0, 0.0, 1.0], az); let lado = gy([1.0, 0.0, 0.0], az); let n = 24;
    let p = |a: f32, s: f32| [c[0] + lado[0] * a.cos() * r + eje[0] * s, c[1] + hc + a.sin() * r, c[2] + lado[2] * a.cos() * r + eje[2] * s];
    for s in [-1.2f32, 1.2] { for k in 0..n { let (a0, a1) = (k as f32 / n as f32 * TAU, (k + 1) as f32 / n as f32 * TAU); o.viga("blanco", p(a0, s), p(a1, s), 0.22, false);
        if k % 2 == 0 { o.viga("blanco", [c[0] + eje[0] * s, c[1] + hc, c[2] + eje[2] * s], p(a0, s), 0.1, false); o.foco(["luz_calida", "luz_roja", "luz_verde", "luz_azul"][k / 2 % 4], p(a0, s * 1.08), 0.2); } } }
    o.viga("cromo2", [c[0] - eje[0] * 1.8, c[1] + hc, c[2] - eje[2] * 1.8], [c[0] + eje[0] * 1.8, c[1] + hc, c[2] + eje[2] * 1.8], 0.45, false);
    for s in [-1.9f32, 1.9] { for d in [-1.0f32, 1.0] { o.viga("blanco", [c[0] + lado[0] * d * 4.5 + eje[0] * s, c[1], c[2] + lado[2] * d * 4.5 + eje[2] * s], [c[0] + eje[0] * s, c[1] + hc, c[2] + eje[2] * s], 0.35, true); } }
    for k in 0..12 { let a = k as f32 / 12.0 * TAU; let q = p(a, 0.0); let m = ["bola_roja", "bola_azul", "regalo_v", "oro"][k % 4];
        o.viga("cromo2", q, [q[0], q[1] - 0.8, q[2]], 0.06, false); o.caja(m, "nieve", [q[0], q[1] - 2.2, q[2]], 0.7, 1.4, 0.8, az, false); o.caja("ventana", "ventana", [q[0], q[1] - 1.6, q[2]], 0.72, 0.5, 0.6, az, false); }
    o.caja("perla", "nieve", c, 6.0, 0.5, 3.0, az + PI / 2.0, true);
}
/// la capilla: nave con techo a dos aguas, campanario con aguja, vitrales, puerta con corona y escalones
fn capilla(o: &mut Obra, c: [f32; 3], g: f32) {
    let v = |x: f32, y: f32, zz: f32| mas(c, gy([x, y, zz], g)); let (hw, hd, alto) = (4.5f32, 8.0f32, 6.5f32);
    o.caja("piedra", "piedra", c, hw + 0.3, 0.6, hd + 0.3, g, true); o.caja("yeso", "yeso", v(0.0, 0.6, 0.0), hw, alto, hd, g, true);
    let (ya, yc) = (alto + 0.6, alto + 0.6 + 4.2);
    for s in [-1.0f32, 1.0] { o.quad_hacia("techo_azul", [v(s * (hw + 0.6), ya - 0.3, -hd - 0.5), v(s * (hw + 0.6), ya - 0.3, hd + 0.5), v(0.0, yc, hd + 0.5), v(0.0, yc, -hd - 0.5)], mas(gy([s, 0.0, 0.0], g), [0.0, 1.0, 0.0]), false);
        for k in 0..4 { let zz = -hd + 2.5 + k as f32 * 3.6; o.caja("vitral", "vitral", v(s * (hw + 0.02), 2.0, zz), 0.03, 2.8, 0.6, g, false); } }
    for zz in [-hd, hd] { o.tri_hacia("yeso", [v(-hw, ya, zz), v(hw, ya, zz), v(0.0, yc - 0.1, zz)], gy([0.0, 0.0, zz.signum()], g)); }
    o.viga("nieve", v(0.0, yc + 0.1, -hd - 0.5), v(0.0, yc + 0.1, hd + 0.5), 0.4, false);
    let t = v(0.0, 0.0, hd + 1.6); o.caja("piedra", "piedra", t, 1.6, ya + 4.5, 1.6, g, true); o.cono("techo_azul", [t[0], ya + 4.5, t[2]], 2.4, 0.05, 6.5, 8, true, false);
    o.caja("vitral", "vitral", v(0.0, ya + 2.0, hd + 3.22), 0.7, 1.6, 0.03, g, false); o.estrella([t[0], ya + 11.4, t[2]], 0.7); o.modelo("campana", [t[0], ya + 2.4, t[2]], 1.2, g, false);
    o.caja("madera", "madera", v(0.0, 0.6, hd + 3.22), 0.9, 2.6, 0.06, g, false); o.corona(v(0.0, 3.6, hd + 3.3), g, 0.5);
    for k in 0..3 { o.caja("piedra", "nieve", v(0.0, 0.0, hd + 3.6 + k as f32 * 0.45), 1.6, 0.6 - k as f32 * 0.2, 0.25, g, true); }
    o.luces(v(-hw - 0.6, ya - 0.4, -hd - 0.5), v(-hw - 0.6, ya - 0.4, hd + 0.5), 0.4, 20); o.luces(v(hw + 0.6, ya - 0.4, -hd - 0.5), v(hw + 0.6, ya - 0.4, hd + 0.5), 0.4, 20);
}
/// la torre del reloj: base de piedra, cuatro relojes con agujas, balcón, techo en punta con la estrella, luces
fn torre_reloj(o: &mut Obra, c: [f32; 3], g: f32) {
    let v = |x: f32, y: f32, zz: f32| mas(c, gy([x, y, zz], g)); let (r, h) = (2.2f32, 13.0f32);
    o.caja("piedra", "piedra", c, r + 0.4, 1.0, r + 0.4, g, true); o.caja("ladrillo_rojo", "piedra", v(0.0, 1.0, 0.0), r, h, r, g, true);
    for k in 0..4 { let a = g + k as f32 * PI / 2.0; let n = gy([0.0, 0.0, 1.0], a); let cc = [c[0] + n[0] * (r + 0.05), h - 1.6, c[2] + n[2] * (r + 0.05)];
        o.caja("oro_orn", "oro_orn", cc, 1.5, 0.08, 0.05, a, false); let x = gy([1.0, 0.0, 0.0], a);
        let m = |px: f32, py: f32| [cc[0] + x[0] * px + n[0] * 0.08, cc[1] + py, cc[2] + x[2] * px + n[2] * 0.08];
        o.tris(mi("blanco"), cc, &(0..=16).map(|i| { let t = i as f32 / 16.0 * TAU; (if i == 0 { m(0.0, 0.0) } else { m(t.cos() * 1.3, t.sin() * 1.3) }, n, [0.5, 0.5]) }).collect::<Vec<_>>(), &(1..16u32).flat_map(|i| [0, i, i + 1]).collect::<Vec<_>>(), false);
        o.viga("pvp", m(0.0, 0.0), m(0.0, 0.95), 0.1, false); o.viga("pvp", m(0.0, 0.0), m(0.65, 0.0), 0.12, false); }
    o.caja("madera_blanca", "nieve", v(0.0, h + 1.0, 0.0), r + 0.7, 0.3, r + 0.7, g, true);
    o.cono("techo_verde", v(0.0, h + 1.3, 0.0), (r + 0.6) * 1.4, 0.1, 5.0, 4, true, false); o.estrella(v(0.0, h + 7.0, 0.0), 0.8);
    for k in 0..4 { let a = g + PI / 4.0 + k as f32 * PI / 2.0; o.luces([c[0] + a.sin() * (r + 1.0) * 1.4, h + 1.25, c[2] + a.cos() * (r + 1.0) * 1.4], [c[0], h + 6.2, c[2]], 0.2, 12); }
    o.corona(v(0.0, 3.4, r + 0.1), g, 0.6); o.caja("madera", "madera", v(0.0, 1.0, r + 0.05), 0.7, 2.2, 0.05, g, false);
}
/// la glorieta: piso redondo, ocho columnas con guirnalda y moños, techo en punta nevado con la estrella y su luz
fn glorieta(o: &mut Obra, c: [f32; 3]) {
    o.cono("perla", c, 6.0, 6.0, 0.6, 16, true, true); o.cono("madera", [c[0], 0.6, c[2]], 5.6, 5.6, 0.05, 16, true, false);
    for k in 0..8 { let a = k as f32 / 8.0 * TAU; let p = [c[0] + a.sin() * 5.2, 0.6, c[2] + a.cos() * 5.2]; o.cono("blanco", p, 0.18, 0.15, 3.4, 8, false, true);
        o.viga("guirnalda", [p[0], 3.6, p[2]], [c[0] + (a + TAU / 8.0).sin() * 5.2, 3.6, c[2] + (a + TAU / 8.0).cos() * 5.2], 0.25, false); o.esfera("bola_roja", [p[0], 3.35, p[2]], 0.22, 0.7, 6, false);
        o.luces([p[0], 3.9, p[2]], [c[0] + (a + TAU / 8.0).sin() * 5.2, 3.9, c[2] + (a + TAU / 8.0).cos() * 5.2], 0.35, 8); }
    o.cono("techo_verde", [c[0], 4.0, c[2]], 6.6, 0.3, 3.2, 16, true, false); o.cono("nieve", [c[0], 5.9, c[2]], 3.2, 0.0, 1.6, 16, false, false); o.estrella([c[0], 7.9, c[2]], 0.6);
    o.luz([c[0], 3.0, c[2]], 14.0, [1.6, 1.2, 0.6]);
}
/// la fuente congelada: tres pisos de mármol con hielo, el copo arriba y luces
fn fuente(o: &mut Obra, c: [f32; 3]) {
    o.cono("perla", c, 5.5, 5.7, 0.8, 32, true, true); o.cono("cristal_hielo", [c[0], 0.8, c[2]], 5.1, 5.1, 0.04, 32, true, false);
    o.cono("perla", c, 0.8, 0.6, 2.6, 16, true, true); o.cono("perla", [c[0], 2.6, c[2]], 2.6, 2.8, 0.4, 24, true, false); o.cono("cristal_hielo", [c[0], 3.0, c[2]], 2.4, 2.4, 0.03, 24, true, false);
    o.cono("perla", [c[0], 3.0, c[2]], 0.4, 0.3, 1.4, 12, true, false); o.cono("perla", [c[0], 4.4, c[2]], 1.2, 1.3, 0.3, 16, true, false); o.copo([c[0], 4.7, c[2]], 1.1, 0.0);
    for k in 0..16 { let a = k as f32 / 16.0 * TAU; o.cono("hielo", [c[0] + a.sin() * 2.6, 2.6, c[2] + a.cos() * 2.6], 0.08, 0.0, -0.6 - hash(k, 1, 33) * 0.6, 6, false, false); o.foco("luz_azul", [c[0] + a.sin() * 5.4, 0.85, c[2] + a.cos() * 5.4], 0.12); }
}
/// un sube y baja: tabla de madera sobre su eje, con manijas
fn sube_baja(o: &mut Obra, c: [f32; 3], g: f32) {
    let v = |x: f32, y: f32, zz: f32| mas(c, gy([x, y, zz], g)); o.caja("bola_roja", "bola_roja", c, 0.3, 0.55, 0.25, g, true);
    o.viga("madera_roja", v(-2.0, 0.25, 0.0), v(2.0, 0.85, 0.0), 0.3, true); for x in [-1.6f32, 1.6] { let y = 0.55 + x * 0.15; o.viga("cromo2", v(x, y, -0.2), v(x, y + 0.45, 0.0), 0.05, false); o.viga("cromo2", v(x, y, 0.2), v(x, y + 0.45, 0.0), 0.05, false); }
}
/// la pista de los autitos chocadores: los postes, el techo y su red de luces (los autitos: autitos_juego.rs)
fn autitos(o: &mut Obra) {
    let z = 2; let az = ZONAS[z].1.to_radians(); let (pu, pv) = (-70.0f32, 322.0f32);
    // (los 20 autitos son de verdad y se manejan: autitos_juego.rs)
    for u in [pu - 20.0, pu + 20.0] { for v in [pv - 11.0, pv + 11.0] { o.cono("cromo2", zona_a_mundo(z, u, v, 0.0), 0.18, 0.18, 5.4, 8, true, true); } }
    let k = |u: f32, v: f32| zona_a_mundo(z, u, v, 5.4);
    for i in 0..=8 { let u = pu - 20.0 + i as f32 * 5.0; o.viga("cromo2", k(u, pv - 11.0), k(u, pv + 11.0), 0.08, false); o.luces(k(u, pv - 11.0), k(u, pv + 11.0), 0.0, 16); }
    for v in [pv - 11.0, pv + 11.0] { o.viga("cromo2", k(pu - 20.0, v), k(pu + 20.0, v), 0.14, false); o.banderines(k(pu - 20.0, v), k(pu + 20.0, v), 0.6, 18); }
    let _ = az;
}

// ---------------- la calle de las artes, la galería, el escenario de música y los instrumentos (geometría propia) ----------------

/// un polígono plano (en orden alrededor) de cara hacia `hacia`: abanico desde el centro, con UV del plano en metros
fn poligono(o: &mut Obra, mat: &str, pts: &[[f32; 3]], hacia: [f32; 3], choca: bool) {
    if pts.len() < 3 { return; }
    let k = pts.len(); let c = pts.iter().fold([0.0f32; 3], |a, p| mas(a, *p)).map(|x| x / k as f32);
    let mut n = [0.0f32; 3]; for i in 0..k { n = mas(n, cruz(sub(pts[i], c), sub(pts[(i + 1) % k], c))); }
    let al_reves = n[0] * hacia[0] + n[1] * hacia[1] + n[2] * hacia[2] < 0.0; let n = nrm(if al_reves { [-n[0], -n[1], -n[2]] } else { n });
    let m = mi(mat); let tm = tam_de(m); let tm = if tm <= 0.0 { 1.0 } else { tm };
    let (a, b) = if n[1].abs() > 0.7 { (0, 2) } else if n[0].abs() > n[2].abs() { (2, 1) } else { (0, 1) };
    let mut vs = vec![(c, n, [c[a] / tm, -c[b] / tm])]; for p in pts { vs.push((*p, n, [p[a] / tm, -p[b] / tm])); }
    let k = k as u32; let mut ix = vec![];
    for i in 0..k { let (p, q) = (i + 1, (i + 1) % k + 1); if al_reves { ix.extend_from_slice(&[0, q, p]); } else { ix.extend_from_slice(&[0, p, q]); } }
    o.tris(m, c, &vs, &ix, choca);
}
/// un prisma: la base (polígono en orden) corrida `d`; costados hacia afuera, la tapa de arriba y, con `abajo`, la de abajo
fn prisma(o: &mut Obra, lados: &str, tapa: &str, base: &[[f32; 3]], d: [f32; 3], abajo: bool) {
    let n = base.len(); let c = base.iter().fold([0.0f32; 3], |a, p| mas(a, *p)).map(|x| x / n as f32);
    for k in 0..n { let (p, q) = (base[k], base[(k + 1) % n]); let m = [(p[0] + q[0]) / 2.0, (p[1] + q[1]) / 2.0, (p[2] + q[2]) / 2.0];
        o.quad_hacia(lados, [p, q, mas(q, d), mas(p, d)], sub(m, c), false); }
    let top: Vec<[f32; 3]> = base.iter().map(|p| mas(*p, d)).collect(); poligono(o, tapa, &top, d, false);
    if abajo { poligono(o, tapa, base, [-d[0], -d[1], -d[2]], false); }
}
/// un bloque en coordenadas propias (`lp`: de lo local al mundo, que puede estar inclinado)
fn bloque(o: &mut Obra, lados: &str, cara: &str, lp: &dyn Fn(f32, f32, f32) -> [f32; 3], x: [f32; 2], y: [f32; 2], z: [f32; 2]) {
    let base = [lp(x[0], y[0], z[0]), lp(x[1], y[0], z[0]), lp(x[1], y[1], z[0]), lp(x[0], y[1], z[0])];
    let d = sub(lp(x[0], y[0], z[1]), base[0]); prisma(o, lados, cara, &base, d, true);
}
/// un círculo de `n` puntos en el plano local z = `z` (para bocas, rosetas, parches)
fn circulo(lp: &dyn Fn(f32, f32, f32) -> [f32; 3], cx: f32, cy: f32, z: f32, r: f32, n: usize) -> Vec<[f32; 3]> {
    (0..n).map(|k| { let a = k as f32 / n as f32 * TAU; lp(cx + a.cos() * r, cy + a.sin() * r, z) }).collect()
}
/// un cuadro del atlas «cuadros» (4 × 4: 0-11 pinturas, 12-15 afiches del cine): rectángulo de `w` × `h` con centro en `c`,
/// de frente hacia +z girado `giro`
fn lienzo(o: &mut Obra, k: usize, c: [f32; 3], giro: f32, w: f32, h: f32) {
    let x = gy([1.0, 0.0, 0.0], giro); let n = gy([0.0, 0.0, 1.0], giro);
    let (cu, cv) = ((k % 4) as f32 * 0.25, (k / 4 % 4) as f32 * 0.25); let e = 0.004;
    let p = |a: f32, b: f32| [c[0] + x[0] * a * w / 2.0, c[1] + b * h / 2.0, c[2] + x[2] * a * w / 2.0];
    let vs = [(p(-1.0, -1.0), n, [cu + e, cv + 0.25 - e]), (p(1.0, -1.0), n, [cu + 0.25 - e, cv + 0.25 - e]), (p(1.0, 1.0), n, [cu + 0.25 - e, cv + e]), (p(-1.0, 1.0), n, [cu + e, cv + e])];
    o.tris(mi("cuadros"), c, &vs, &[0, 1, 2, 0, 2, 3], false);
}
/// un cuadro colgado: la pintura, el marco de cuatro listones, el fondo y su lamparita de galería arriba
fn cuadro(o: &mut Obra, k: usize, c: [f32; 3], giro: f32, w: f32, h: f32, marco: &str) {
    let n = gy([0.0, 0.0, 1.0], giro); let x = gy([1.0, 0.0, 0.0], giro);
    let p = |a: f32, b: f32, f: f32| [c[0] + x[0] * a + n[0] * f, c[1] + b, c[2] + x[2] * a + n[2] * f];
    lienzo(o, k, p(0.0, 0.0, 0.035), giro, w, h);
    let (hw, hh) = (w / 2.0 + 0.05, h / 2.0 + 0.05);
    for (a, b) in [((-hw, -hh), (hw, -hh)), ((hw, -hh), (hw, hh)), ((hw, hh), (-hw, hh)), ((-hw, hh), (-hw, -hh))] { o.viga(marco, p(a.0, a.1, 0.05), p(b.0, b.1, 0.05), 0.09, false); }
    o.caja("madera", "madera", p(0.0, -hh, 0.0), hw, 2.0 * hh, 0.025, giro, false);
    o.viga("oro", p(0.0, hh + 0.06, 0.03), p(0.0, hh + 0.2, 0.32), 0.03, false); o.foco("luz_calida", p(0.0, hh + 0.17, 0.34), 0.07);
}
/// un caballete de estudio (donde se pinta: zsocial_juego::caballete): dos patas abiertas, el mástil, la pata de atrás, el
/// lienzo blanco de fondo, la bandeja con pomos de pintura, la traba de arriba y un banquito con la paleta
fn caballete_estudio(o: &mut Obra, z: usize, u: f32, v: f32, k: usize) {
    let zm = |du: f32, dv: f32, y: f32| zona_a_mundo(z, u + du, v + dv, y);
    for s in [-1.0f32, 1.0] { o.viga("madera_roja", zm(s * 0.72, 0.16, 0.0), zm(s * 0.3, 0.12, 2.3), 0.05, false); }
    o.viga("madera_roja", zm(0.0, 0.13, 0.25), zm(0.0, 0.13, 2.45), 0.055, false); o.viga("madera_roja", zm(0.0, 0.95, 0.0), zm(0.0, 0.15, 2.15), 0.045, false);
    o.caja_zona(z, "blanco", "blanco", u, v + 0.05, 0.9, 0.82, 1.1, 0.03, true);
    o.caja_zona(z, "madera", "madera", u, v - 0.02, 0.8, 0.92, 0.05, 0.1, false); o.caja_zona(z, "madera", "madera", u, v + 0.05, 2.0, 0.15, 0.08, 0.06, false);
    let pl = ["pl_rojo", "pl_azul", "pl_amarillo", "pl_verde", "pl_lila", "pl_naranja", "pl_rosa"];
    for i in 0..4 { o.caja_zona(z, pl[(k + i * 2) % 7], "blanco", u - 0.6 + i as f32 * 0.36, v - 0.04, 0.85, 0.07, 0.035, 0.022, false); }
    let (bu, bv) = (u + 1.15, v - 0.9);
    for a in 0..3 { let t = a as f32 / 3.0 * TAU + 0.3; o.viga("madera_roja", zona_a_mundo(z, bu + t.sin() * 0.22, bv + t.cos() * 0.22, 0.0), zona_a_mundo(z, bu + t.sin() * 0.12, bv + t.cos() * 0.12, 0.6), 0.035, false); }
    o.cono("madera", zona_a_mundo(z, bu, bv, 0.6), 0.22, 0.22, 0.05, 14, true, false);
    let pc = zona_a_mundo(z, bu, bv, 0.66); o.cono("madera_blanca", pc, 0.16, 0.16, 0.012, 14, true, false);
    for i in 0..5 { let a = i as f32 * 1.1 + k as f32; o.esfera(pl[(i + k) % 7], [pc[0] + a.sin() * 0.1, pc[1] + 0.015, pc[2] + a.cos() * 0.1], 0.025, 0.45, 6, false); }
}
/// un estante de pomos de pintura contra la pared del fondo (mira hacia -v)
fn estante_pinturas(o: &mut Obra, z: usize, u: f32, v: f32) {
    o.caja_zona(z, "madera", "madera", u, v, 0.06, 0.86, 2.4, 0.03, false);
    for s in [-1.0f32, 1.0] { o.caja_zona(z, "madera", "madera", u + s * 0.84, v - 0.2, 0.06, 0.03, 2.4, 0.2, false); }
    let pl = ["pl_rojo", "pl_naranja", "pl_amarillo", "pl_verde", "pl_azul", "pl_lila", "pl_rosa"];
    for (f, y) in [0.45f32, 1.05, 1.65, 2.25].iter().enumerate() { o.caja_zona(z, "madera", "madera", u, v - 0.2, *y, 0.84, 0.04, 0.2, false);
        for i in 0..6 { let p = zona_a_mundo(z, u - 0.62 + i as f32 * 0.25, v - 0.2, y + 0.04); let h = 0.1 + ((i + f) % 3) as f32 * 0.03;
            o.cono(pl[(i + f * 2) % 7], p, 0.065, 0.065, h, 10, false, false); o.cono("blanco", [p[0], p[1] + h, p[2]], 0.07, 0.07, 0.025, 10, true, false); } }
}
/// una escultura sobre su pedestal: tres esferas apiladas (0) o un aro dorado con un cono (1)
fn escultura(o: &mut Obra, c: [f32; 3], k: u32) {
    o.caja("perla", "perla", c, 0.35, 1.0, 0.35, 0.0, true); o.caja("oro_orn", "oro_orn", [c[0], c[1] + 1.0, c[2]], 0.38, 0.05, 0.38, 0.0, false);
    let t = [c[0], c[1] + 1.05, c[2]];
    if k == 0 { o.esfera("pl_rojo", [t[0], t[1] + 0.25, t[2]], 0.25, 1.0, 14, false); o.esfera("pl_amarillo", [t[0] + 0.05, t[1] + 0.62, t[2]], 0.17, 1.0, 12, false); o.esfera("aero", [t[0] - 0.03, t[1] + 0.88, t[2]], 0.11, 1.0, 10, false); }
    else { for i in 0..16 { let (a0, a1) = (i as f32 / 16.0 * TAU, (i + 1) as f32 / 16.0 * TAU);
            o.viga("oro", [t[0] + a0.sin() * 0.42, t[1] + 0.5 + a0.cos() * 0.42, t[2]], [t[0] + a1.sin() * 0.42, t[1] + 0.5 + a1.cos() * 0.42, t[2]], 0.07, false); }
        o.cono("pl_azul", t, 0.14, 0.01, 0.55, 12, true, false); }
}

/// el piano de cola blanco con filetes dorados: la caja con la forma de siempre (recta del lado de los graves, curva del de los
/// agudos), la tapa abierta con su vara, la tabla con el arpa dorada y las cuerdas, el teclado de 88 (52 blancas y 36 negras), el
/// atril con la partitura, tres patas con ruedas doradas, la lira con los pedales y la banqueta de terciopelo.
/// `c`: el piso debajo del medio del teclado; el que toca se sienta hacia +z (girado `giro`)
fn piano_cola(o: &mut Obra, c: [f32; 3], giro: f32) {
    let lp = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro)); let fr = gy([0.0, 0.0, 1.0], giro);
    let cont: [(f32, f32); 12] = [(-0.74, 0.0), (0.74, 0.0), (0.74, -0.55), (0.67, -0.9), (0.5, -1.18), (0.32, -1.4), (0.17, -1.62), (0.02, -1.82), (-0.2, -1.95), (-0.45, -1.98), (-0.66, -1.9), (-0.74, -1.7)];
    let base: Vec<[f32; 3]> = cont.iter().map(|&(x, z)| lp(x, 0.68, z)).collect();
    prisma(o, "blanco", "madera", &base, [0.0, 0.3, 0.0], true);
    // (el arpa dorada y las cuerdas, adentro)
    let (mx, mz) = (-0.05f32, -0.95f32);
    let arpa: Vec<[f32; 3]> = cont.iter().map(|&(x, z)| lp(mx + (x - mx) * 0.86, 0.985, mz + (z - mz) * 0.86)).collect(); poligono(o, "oro", &arpa, [0.0, 1.0, 0.0], false);
    for i in 0..14 { let x = -0.6 + i as f32 * 0.09; let largo = 1.65 - (i as f32 / 13.0).powf(1.4) * 1.05; o.viga("cromo", lp(x, 0.995, -0.12), lp(x, 0.995, -0.12 - largo), 0.006, false); }
    // (el filete dorado del borde)
    for k in 0..cont.len() { let (a, b) = (cont[k], cont[(k + 1) % cont.len()]); o.viga("oro", lp(a.0, 0.99, a.1), lp(b.0, 0.99, b.1), 0.025, false); }
    // (la tapa abierta: gira sobre el lado recto, apoyada en su vara)
    let t = 0.62f32; let nl = gy([-t.sin(), t.cos(), 0.0], giro);
    let tapa: Vec<[f32; 3]> = cont.iter().map(|&(x, z)| { let d = x + 0.74; lp(-0.74 + d * t.cos(), 1.0 + d * t.sin(), z) }).collect();
    prisma(o, "blanco", "blanco", &tapa, [nl[0] * 0.025, nl[1] * 0.025, nl[2] * 0.025], true);
    let d = 1.32; o.viga("oro", lp(0.6, 0.99, -0.95), lp(-0.74 + d * t.cos() + 0.01, 1.0 + d * t.sin() - 0.02, -0.95), 0.022, false);
    // (el teclado)
    o.caja("blanco", "blanco", lp(0.0, 0.6, 0.16), 0.74, 0.12, 0.16, giro, false);
    for s in [-1.0f32, 1.0] { o.caja("blanco", "blanco", lp(s * 0.7, 0.72, 0.16), 0.04, 0.1, 0.16, giro, false); }
    o.caja("blanco", "blanco", lp(0.0, 0.72, 0.17), 0.655, 0.022, 0.145, giro, false);
    let kw = 1.31 / 52.0; let ciclo = [true, false, true, true, false, true, true]; // (A B C D E F G: con sostenido A, C, D, F, G)
    for i in 0..51 { if ciclo[i % 7] { o.caja("pizarron", "pizarron", lp(-0.655 + (i + 1) as f32 * kw, 0.742, 0.115), kw * 0.3, 0.02, 0.095, giro, false); } }
    for i in 1..52 { let x = -0.655 + i as f32 * kw; o.viga("pizarron", lp(x, 0.743, 0.03), lp(x, 0.743, 0.31), 0.0015, false); }
    o.caja("blanco", "blanco", lp(0.0, 0.742, 0.01), 0.66, 0.1, 0.015, giro, false); o.viga("oro", lp(-0.6, 0.79, 0.027), lp(0.6, 0.79, 0.027), 0.01, false);
    // (el atril con la partitura)
    let at = [lp(-0.42, 0.86, -0.02), lp(0.42, 0.86, -0.02), lp(0.42, 1.2, -0.14), lp(-0.42, 1.2, -0.14)]; o.quad_hacia("blanco", at, fr, false);
    let pa = [lp(-0.3, 0.9, -0.01), lp(0.3, 0.9, -0.01), lp(0.3, 1.16, -0.105), lp(-0.3, 1.16, -0.105)]; o.quad_hacia("papel", pa, fr, false);
    // (las patas, la lira con los pedales)
    for (x, z) in [(-0.62f32, -0.1f32), (0.62, -0.1), (-0.42, -1.72)] { o.cono("blanco", lp(x, 0.06, z), 0.05, 0.075, 0.62, 10, false, false); o.esfera("oro", lp(x, 0.045, z), 0.05, 1.0, 8, false); }
    o.viga("blanco", lp(0.0, 0.68, -0.2), lp(0.0, 0.12, -0.16), 0.07, false); o.caja("oro_orn", "oro_orn", lp(0.0, 0.03, -0.16), 0.15, 0.08, 0.06, giro, false);
    for s in [-1.0f32, 0.0, 1.0] { o.caja("oro", "oro", lp(s * 0.06, 0.05, -0.06), 0.018, 0.015, 0.06, giro, false); }
    // (la banqueta)
    o.caja("blanco", "terciopelo", lp(0.0, 0.42, 0.85), 0.42, 0.08, 0.18, giro, false);
    for (x, z) in [(-0.38f32, 0.7f32), (0.38, 0.7), (-0.38, 1.0), (0.38, 1.0)] { o.cono("blanco", lp(x, 0.0, z), 0.025, 0.03, 0.42, 6, false, false); }
    o.choque_caja(lp(0.0, 0.0, -0.9), 0.78, 1.0, 1.05, giro); o.choque_caja(lp(0.0, 0.0, 0.85), 0.44, 0.5, 0.2, giro);
}
/// una guitarra parada en su atril: caja en forma de ocho (tapa clara, aros y fondo oscuros), la boca con su roseta dorada, el
/// puente, el mástil con diapasón y trastes, la pala con clavijas y las cuerdas. `bajo`: eléctrico de 4 cuerdas, macizo y de
/// color, mástil más largo, sin boca y con pastillas. `c`: el piso debajo; de frente hacia +z girado `giro`
fn guitarra(o: &mut Obra, c: [f32; 3], giro: f32, bajo: bool) {
    let inc = 0.2f32;
    let lp = |x: f32, y: f32, z: f32| { let (yy, zz) = (y * inc.cos() + z * inc.sin(), z * inc.cos() - y * inc.sin()); mas(c, gy([x, yy + 0.07, zz], giro)) };
    let wp = |x: f32, y: f32, z: f32| mas(c, gy([x, y, z], giro));
    let (c1, r1, c2, r2) = if bajo { (0.26, 0.17, 0.5, 0.125) } else { (0.26, 0.19, 0.55, 0.145) };
    let cen = (c1 + c2) / 2.0 + 0.01; let mut cont = vec![];
    for k in 0..30 { let a = k as f32 / 30.0 * TAU; let d = [a.sin(), a.cos()];
        let sal = |cy: f32, r: f32| { let oy = cen - cy; let b = oy * d[1]; let disc = b * b - (oy * oy - r * r); if disc < 0.0 { 0.0 } else { -b + disc.sqrt() } };
        let t = sal(c1, r1).max(sal(c2, r2)); cont.push((d[0] * t, cen + d[1] * t)); }
    let prof = if bajo { 0.045 } else { 0.1 }; let (aros, tapa) = if bajo { ("pl_azul", "pl_azul") } else { ("madera_roja", "madera_blanca") };
    let atras: Vec<[f32; 3]> = cont.iter().map(|&(x, y)| lp(x, y, -prof / 2.0)).collect();
    prisma(o, aros, aros, &atras, sub(lp(0.0, 0.0, prof / 2.0), lp(0.0, 0.0, -prof / 2.0)), true);
    let zf = prof / 2.0 + 0.002; let frente: Vec<[f32; 3]> = cont.iter().map(|&(x, y)| lp(x * 0.985, cen + (y - cen) * 0.985, zf)).collect();
    let n = sub(lp(0.0, 0.5, 1.0), lp(0.0, 0.5, 0.0)); poligono(o, tapa, &frente, n, false);
    if bajo { poligono(o, "blanco", &[lp(-0.12, 0.2, zf + 0.002), lp(0.1, 0.17, zf + 0.002), lp(0.11, 0.42, zf + 0.002), lp(-0.02, 0.5, zf + 0.002), lp(-0.13, 0.36, zf + 0.002)], n, false);
        for y in [0.28f32, 0.4] { bloque(o, "pizarron", "pizarron", &lp, [-0.045, 0.045], [y - 0.02, y + 0.02], [zf, zf + 0.012]); } }
    else { poligono(o, "oro", &circulo(&lp, 0.0, 0.47, zf + 0.002, 0.068, 20), n, false); poligono(o, "pizarron", &circulo(&lp, 0.0, 0.47, zf + 0.004, 0.054, 20), n, false); }
    bloque(o, "pizarron", "pizarron", &lp, [-0.06, 0.06], [0.19, 0.22], [zf, zf + 0.01]);
    // (el mástil, el diapasón con trastes, la pala y las clavijas)
    let (y0, cejilla) = (c2 + r2 - 0.03, if bajo { 1.27 } else { 1.13 });
    bloque(o, "madera_roja", "madera_roja", &lp, [-0.025, 0.025], [y0, cejilla], [0.0, zf + 0.012]);
    bloque(o, "pizarron", "pizarron", &lp, [-0.027, 0.027], [c2 - 0.05, cejilla], [zf + 0.012, zf + 0.018]);
    for k in 1..13 { let y = cejilla - (cejilla - 0.24) * (1.0 - 0.5f32.powf(k as f32 / 12.0)); if y < c2 - 0.05 { break; } bloque(o, "cromo", "cromo", &lp, [-0.027, 0.027], [y - 0.0015, y + 0.0015], [zf + 0.018, zf + 0.021]); }
    bloque(o, "madera_roja", "madera_roja", &lp, [-0.04, 0.04], [cejilla, cejilla + 0.18], [-0.005, zf + 0.01]);
    let nc = if bajo { 4 } else { 6 };
    for i in 0..nc { let (s, f) = (if i % 2 == 0 { -1.0f32 } else { 1.0 }, (i / 2) as f32); o.esfera("cromo", lp(s * 0.055, cejilla + 0.04 + f * 0.05, zf - 0.03), if bajo { 0.016 } else { 0.012 }, 1.0, 6, false); }
    for i in 0..nc { let t = i as f32 / (nc - 1) as f32 - 0.5; o.viga("cromo", lp(t * 0.06, 0.205, zf + 0.022), lp(t * 0.04, cejilla, zf + 0.024), if bajo { 0.003 } else { 0.0022 }, false); }
    // (el atril: dos patas adelante que la sostienen de abajo, la de atrás y la horquilla del mástil)
    for s in [-1.0f32, 1.0] { o.viga("cromo", wp(s * 0.2, 0.0, 0.16), wp(s * 0.13, 0.14, 0.03), 0.018, false); o.viga("cromo", wp(s * 0.13, 0.14, 0.03), wp(s * 0.13, 0.17, 0.08), 0.02, false); }
    let pm = lp(0.0, 0.95, -prof / 2.0 - 0.02); o.viga("cromo", wp(0.0, 0.0, -0.36), pm, 0.02, false); o.caja("terciopelo", "terciopelo", [pm[0], pm[1] - 0.02, pm[2]], 0.04, 0.04, 0.03, giro, false);
}

/// la calle de las artes: une el camino del medio con la casa de arte y el escenario de música (cordones, arco de entrada con
/// cartel, faroles alternados, banderines en zigzag, bancos, macetas y un abeto al final)
fn calle_artes(o: &mut Obra) {
    let z = 2; let az = ZONAS[z].1.to_radians(); let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y);
    let (va, vb, ua, ub) = (196.0f32, 203.0f32, 4.0f32, 106.0f32);
    o.piso_zona(z, "suelo_piedra", ua, ub, va, vb, 0.05);
    let bocas: [(f32, f32, f32); 2] = [(57.5, 66.5, 207.6), (85.0, 99.0, 210.0)];
    for (a, b, hasta) in bocas { o.piso_zona(z, "suelo_piedra", a, b, vb - 0.5, hasta, 0.05); }
    let tramo = |o: &mut Obra, v: f32, a: f32, b: f32| { if b - a > 0.5 { o.caja_zona(z, "perla", "perla", (a + b) / 2.0, v, 0.0, (b - a) / 2.0, 0.14, 0.13, false); } };
    tramo(o, va - 0.13, ua + 1.0, ub); let mut u = ua + 1.0; for (a, b, _) in bocas { tramo(o, vb + 0.13, u, a); u = b; } tramo(o, vb + 0.13, u, ub);
    // (el arco de entrada con su cartel, y dos más a lo largo)
    for u in [7.0f32, 40.0, 76.0] { o.arco(zm(u, va - 0.7, 0.0), zm(u, vb + 0.7, 0.0), 5.0); }
    o.cartel("CALLE DE LAS ARTES", zm(6.7, (va + vb) / 2.0, 6.2), az - PI / 2.0, 0.07);
    // (faroles alternados con banderines en zigzag entre ellos)
    let fs: Vec<(f32, f32)> = (0..8).map(|i| (12.0 + i as f32 * 13.0, if i % 2 == 0 { va - 0.8 } else { vb + 0.8 })).collect();
    for (i, &(u, v)) in fs.iter().enumerate() { o.farol(zm(u, v, 0.0), i % 2 == 0); }
    for w in fs.windows(2) { o.banderines(zm(w[0].0, w[0].1, 3.6), zm(w[1].0, w[1].1, 3.6), 0.5, 12); }
    for (a, b) in [(14.0f32, 16.5f32), (20.0, 42.5), (46.0, 68.5), (72.0, 94.5), (98.0, 105.0)] { o.seto(zm(a, va - 3.5, 0.0), zm(b, va - 3.5, 0.0)); }
    for (a, b) in [(9.0f32, 24.0f32), (26.5, 50.0), (52.5, 56.0), (68.0, 76.0), (78.5, 84.0), (100.0, 105.0)] { o.seto(zm(a, vb + 1.7, 0.0), zm(b, vb + 1.7, 0.0)); }
    for u in [18.0f32, 44.0, 70.0, 96.0] { o.banco(zm(u, va - 2.2, 0.05), az + PI); }
    for u in [31.0f32, 57.0, 83.0] { o.maceta(zm(u, va - 1.9, 0.0)); }
    o.abeto_decorado(zm(109.0, (va + vb) / 2.0, 0.0), 4.5, 77);
}
/// la casa de arte por dentro y por fuera: el taller (lona salpicada, 8 caballetes con banquito y paleta), la galería (cuadros
/// con marco y luz en las paredes, tres grandes al fondo), estantes de pomos, dos esculturas; afuera, cuatro cuadros en la
/// pared que da al camino, el cartel-paleta colgado, dos esculturas y un caballete con un cuadro
fn casa_arte(o: &mut Obra) {
    let z = 2; let az = ZONAS[z].1.to_radians(); let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y);
    let (au, av, hu, hv) = (62.0f32, 222.0f32, 16.0f32, 14.0f32); let (u0, u1, v0, v1) = (au - hu, au + hu, av - hv, av + hv);
    o.piso_zona(z, "salpicado", u0 + 1.5, u1 - 1.5, 214.0, 231.0, 0.075);
    for k in 0..8 { let (u, v) = (au - 12.0 + (k % 4) as f32 * 8.0, av - 4.0 + (k / 4) as f32 * 9.0); caballete_estudio(o, z, u, v, k); }
    for (i, v) in [211.5f32, 218.5, 225.5, 232.5].iter().enumerate() {
        cuadro(o, i, zm(u0 + 0.33, *v, 3.2), az + PI / 2.0, 2.6, 2.1, "oro_orn"); cuadro(o, 4 + i, zm(u1 - 0.33, *v, 3.2), az - PI / 2.0, 2.6, 2.1, "madera_roja"); }
    for (i, u) in [52.0f32, 62.0, 72.0].iter().enumerate() { cuadro(o, 8 + i, zm(*u, v1 - 0.33, 3.7), az + PI, 3.4, 2.8, if i == 1 { "oro_orn" } else { "blanco" }); }
    for (k, u) in [(11usize, 53.0f32), (3, 71.0)] { cuadro(o, k, zm(u, v0 + 0.33, 3.0), az, 2.4, 2.0, "madera_roja"); }
    for u in [u0 + 1.7, u1 - 1.7] { estante_pinturas(o, z, u, v1 - 0.38); }
    escultura(o, zm(57.0, 233.6, 0.06), 0); escultura(o, zm(67.0, 233.6, 0.06), 1);
    o.luz(zm(au, 231.0, 5.0), 14.0, [1.3, 1.2, 1.0]);
    // —— afuera ——
    for (i, v) in [211.5f32, 218.5, 225.5, 232.5].iter().enumerate() { cuadro(o, [1, 4, 7, 10][i], zm(u0 - 0.33, *v, 4.7), az - PI / 2.0, 2.6, 2.0, "oro_orn"); }
    // (el cartel-paleta colgado de costado, para que se vea desde la calle)
    let (pu, pv, py) = (u0 + 1.3, v0 - 1.5, 3.7); let gp = az + PI / 2.0;
    o.viga("oro", zm(pu, v0 - 0.35, py + 0.75), zm(pu, pv, py + 0.75), 0.05, false); for s in [-0.45f32, 0.45] { o.viga("oro", zm(pu, pv + s, py + 0.75), zm(pu, pv + s, py + 0.45), 0.02, false); }
    o.ovalo("madera", zm(pu, pv, py), 0.85, 0.5, gp); o.ovalo("pizarron", zm(pu, pv + 0.42, py - 0.12), 0.09, 0.07, gp);
    for (i, (dv, dy)) in [(-0.55f32, 0.12f32), (-0.3, 0.3), (0.0, 0.34), (0.3, 0.26), (-0.5, -0.18), (0.48, 0.1)].iter().enumerate() {
        o.esfera(["pl_rojo", "pl_amarillo", "pl_azul", "pl_verde", "pl_lila", "pl_naranja"][i], zm(pu, pv + dv, py + dy), 0.09, 0.8, 8, false); }
    o.viga("madera_roja", zm(pu, pv - 0.2, py - 0.45), zm(pu, pv + 0.65, py + 0.5), 0.04, false); o.esfera("pl_rojo", zm(pu, pv + 0.68, py + 0.53), 0.05, 1.6, 6, false);
    escultura(o, zm(53.5, 205.0, 0.05), 1); escultura(o, zm(70.5, 205.0, 0.05), 0);
    // (un caballete afuera con un cuadro, como vidriera)
    let (eu, ev) = (50.5f32, 205.3f32);
    for s in [-1.0f32, 1.0] { o.viga("madera_roja", zm(eu + s * 0.6, ev + 0.15, 0.0), zm(eu + s * 0.25, ev + 0.1, 2.1), 0.05, false); }
    o.viga("madera_roja", zm(eu, ev + 0.85, 0.0), zm(eu, ev + 0.12, 1.95), 0.045, false); o.caja_zona(z, "madera", "madera", eu, ev - 0.02, 0.62, 0.8, 0.05, 0.09, false);
    cuadro(o, 2, zm(eu, ev - 0.02, 1.25), az + PI, 1.2, 1.0, "blanco");
}
/// la sala de música: un escenario con el frente abierto a la calle de las artes (arco con focos y cartel, telón rojo, notas de
/// madera en el techo), la tarima con luces en el borde y escalones, el piano de cola, la guitarra y el bajo en sus atriles, la
/// batería, dos amplificadores, el micrófono, paneles acústicos y discos enmarcados, la parrilla de luces y bancos para el público
fn sala_musica(o: &mut Obra) {
    let z = 2; let az = ZONAS[z].1.to_radians(); let zm = |u: f32, v: f32, y: f32| zona_a_mundo(z, u, v, y);
    let (cu, u0, u1, v0, v1, alto, g) = (92.0f32, 80.0f32, 104.0f32, 210.0f32, 234.0f32, 6.5f32, 0.5f32);
    o.piso_zona(z, "madera", u0, u1, v0, v1, 0.06);
    o.pared_zona(z, "madera_blanca", u0, v1, u1, v1, 0.0, alto, g); o.pared_zona(z, "madera_blanca", u0, v0, u0, v1, 0.0, alto, g); o.pared_zona(z, "madera_blanca", u1, v0, u1, v1, 0.0, alto, g);
    for (a, b) in [((u0, v0), (u0, v1)), ((u1, v0), (u1, v1)), ((u0, v1), (u1, v1))] { o.pared_zona(z, "adoquin", a.0, a.1, b.0, b.1, 0.0, 0.9, g + 0.3); }
    o.caja_zona(z, "madera_blanca", "nieve", cu, (v0 - 2.0 + v1 + 0.5) / 2.0, alto, (u1 - u0) / 2.0 + 0.6, 0.45, (v1 - v0 + 2.5) / 2.0, true);
    o.quad_hacia("madera_blanca", [zm(u0 - 0.6, v0 - 2.0, alto - 0.01), zm(u1 + 0.6, v0 - 2.0, alto - 0.01), zm(u1 + 0.6, v1, alto - 0.01), zm(u0 - 0.6, v1, alto - 0.01)], [0.0, -1.0, 0.0], false);
    o.luces(zm(u0 - 0.6, v0 - 2.05, alto + 0.05), zm(u1 + 0.6, v0 - 2.05, alto + 0.05), 0.0, 32);
    // (el arco del frente: columnas, viga con focos y el cartel)
    for u in [u0 + 0.2, u1 - 0.2] { o.caja_zona(z, "madera_roja", "oro", u, v0, 0.0, 0.45, alto, 0.45, true); }
    o.caja_zona(z, "madera_roja", "madera_roja", cu, v0, alto - 1.0, (u1 - u0) / 2.0, 1.0, 0.3, false);
    let mut u = u0 + 0.9; while u < u1 - 0.8 { o.foco("luz_calida", zm(u, v0 - 0.32, alto - 1.05), 0.07); u += 0.6; }
    o.cartel("MUSICA", zm(cu, v0 - 0.35, alto - 0.92), az + PI, 0.11);
    // (dos notas de madera paradas en el techo)
    for (nu, s) in [(u0 + 2.5, 1.0f32), (u1 - 2.5, -1.0)] { let b = alto + 0.45;
        o.ovalo("madera_roja", zm(nu, v0 - 1.0, b + 0.35), 0.38, 0.27, az + PI); o.viga("madera_roja", zm(nu + s * 0.33, v0 - 1.0, b + 0.4), zm(nu + s * 0.33, v0 - 1.0, b + 1.9), 0.09, false);
        o.viga("madera_roja", zm(nu + s * 0.33, v0 - 1.0, b + 1.85), zm(nu + s * 0.85, v0 - 1.0, b + 1.4), 0.09, false); }
    // (el telón: pliegues a los costados y la cenefa con flecos dorados)
    for s in [-1.0f32, 1.0] { for k in 0..7 { let u = if s < 0.0 { u0 + 0.75 + k as f32 * 0.32 } else { u1 - 0.75 - k as f32 * 0.32 };
        o.caja_zona(z, "terciopelo", "terciopelo", u, v0 + 0.55 + (k % 2) as f32 * 0.14, 0.0, 0.17, alto - 1.0, 0.07, k == 0); } }
    o.caja_zona(z, "terciopelo", "terciopelo", cu, v0 + 0.5, alto - 1.7, (u1 - u0) / 2.0 - 0.5, 0.7, 0.08, false); o.viga("oro", zm(u0 + 0.5, v0 + 0.4, alto - 1.72), zm(u1 - 0.5, v0 + 0.4, alto - 1.72), 0.06, false);
    // (la tarima con luces en el borde y dos escalones)
    o.caja_zona(z, "madera_roja", "madera_roja", cu, 228.0, 0.0, 10.5, 0.45, 5.6, true);
    let mut u = u0 + 2.0; while u < u1 - 1.5 { o.foco("luz_calida", zm(u, 222.36, 0.3), 0.05); u += 1.0; }
    o.caja_zona(z, "madera_roja", "madera", cu, 221.4, 0.0, 2.5, 0.15, 0.5, true); o.caja_zona(z, "madera_roja", "madera", cu, 222.1, 0.0, 2.5, 0.3, 0.3, true);
    // (los instrumentos)
    piano_cola(o, zm(87.3, 228.2, 0.45), az + PI / 2.0 + 0.5);
    o.modelo("bateria", zm(98.0, 230.0, 0.45), 1.5, az + PI, true);
    guitarra(o, zm(93.2, 229.6, 0.45), az + PI + 0.15, false); guitarra(o, zm(94.4, 229.9, 0.45), az + PI - 0.15, true);
    for au in [83.2f32, 101.0] { o.caja_zona(z, "pizarron", "pizarron", au, 232.6, 0.45, 0.5, 0.95, 0.3, true);
        o.quad_hacia("red_malla", [zm(au - 0.42, 232.29, 0.55), zm(au + 0.42, 232.29, 0.55), zm(au + 0.42, 232.29, 1.2), zm(au - 0.42, 232.29, 1.2)], sub(zm(0.0, -1.0, 0.0), zm(0.0, 0.0, 0.0)), false);
        o.caja_zona(z, "oro", "oro", au, 232.31, 1.28, 0.46, 0.03, 0.01, false);
        for i in 0..4 { o.esfera("cromo", zm(au - 0.3 + i as f32 * 0.2, 232.28, 1.34), 0.025, 1.0, 6, false); } }
    let mp = zm(92.0, 224.4, 0.45); o.cono("cromo", mp, 0.17, 0.17, 0.02, 12, true, false); o.cono("cromo", mp, 0.012, 0.012, 1.55, 6, false, false);
    o.esfera("cromo2", [mp[0], mp[1] + 1.6, mp[2]], 0.045, 1.5, 8, false);
    // (la parrilla de luces con sus reflectores)
    for v in [225.0f32, 231.0] { o.viga("cromo", zm(u0 + 1.0, v, 5.9), zm(u1 - 1.0, v, 5.9), 0.1, false);
        for (i, u) in [84.0f32, 89.0, 95.0, 100.0].iter().enumerate() { o.cono("cromo", zm(*u, v, 5.5), 0.08, 0.13, 0.35, 10, true, false);
            o.foco(["luz_calida", "luz_azul", "luz_roja", "luz_calida"][(i + v as usize) % 4], zm(*u, v, 5.47), 0.08); } }
    o.luz(zm(88.0, 228.0, 4.5), 12.0, [1.6, 1.2, 0.8]); o.luz(zm(97.0, 228.0, 4.5), 12.0, [1.2, 0.7, 1.6]); o.luz(zm(cu, 215.0, 4.0), 12.0, [1.2, 1.1, 1.0]);
    // (paneles acústicos al fondo y discos enmarcados a los costados)
    for i in 0..6 { let u = 83.5 + i as f32 * 3.4; for y in [1.5f32, 3.3] {
        o.caja_zona(z, "madera", "madera", u, v1 - 0.29, y - 0.08, 1.42, 1.42, 0.03, false); o.caja_zona(z, "terciopelo", "terciopelo", u, v1 - 0.33, y, 1.3, 1.26, 0.05, false); } }
    let pl = ["pl_rojo", "pl_amarillo", "pl_azul", "pl_verde", "pl_naranja", "pl_lila"];
    for (s, uu) in [(1.0f32, u0 + 0.3), (-1.0, u1 - 0.3)] { for (i, v) in [212.5f32, 216.0, 219.5].iter().enumerate() { let gr = az + s * PI / 2.0;
        o.caja_zona(z, "blanco", "blanco", uu + s * 0.02, *v, 2.15, 0.04, 0.95, 0.47, false);
        o.ovalo("pizarron", zm(uu + s * 0.08, *v, 2.62), 0.38, 0.38, gr); o.ovalo(pl[(i + if s > 0.0 { 0 } else { 3 }) % 6], zm(uu + s * 0.09, *v, 2.62), 0.13, 0.13, gr); } }
    // (el público: alfombra, bancos mirando al escenario y macetas)
    o.piso_zona(z, "alfombra", 84.0, 100.0, 212.0, 220.0, 0.075);
    for v in [214.0f32, 217.5] { for u in [86.0f32, 92.0, 98.0] { o.banco(zm(u, v, 0.08), az + PI); } }
    for (u, v) in [(u0 + 1.4, v0 + 1.4), (u1 - 1.4, v0 + 1.4), (u0 + 1.4, 221.0), (u1 - 1.4, 221.0), (84.0, 208.6), (100.0, 208.6)] { o.maceta(zm(u, v, 0.0)); }
}
