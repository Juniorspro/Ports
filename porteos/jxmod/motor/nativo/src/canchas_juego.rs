//! Las cuatro canchas de la zona Deportes del lobby (lobby_mapa.rs las arma): Fútbol, Básquet, Tenis y Vóley jugables.
//! Junto a cada cancha «Usar» te suma o te saca (los equipos se alternan: rojo y verde, hasta 3 por lado); los demás
//! miran desde la tribuna. La pelota la simula el que manda en la sala del lobby (el de número más chico) con una física
//! simple —gravedad, pique, roce y paredes invisibles— y los toques: el que la toca la patea (fútbol), tira al aro si está
//! cerca (básquet) o la pasa por encima de la red al otro lado (tenis y vóley). Publica cada cancha activa 10 veces por
//! segundo («cnch»); los demás la siguen entre mensajes con la misma física. Sumarse o salir: «cnchj».
use super::*;
use super::lobby_mapa::{self as lm, ZONAS};
use jxjuego::vista;
use serde_json::{json, Value};

/// cada cancha: nombre, centro (u, v de la zona Deportes), largo, ancho, radio de la pelota, a cuánto se gana
pub const CANCHAS: [(&str, f32, f32, f32, f32, f32, u32); 4] = [
    ("Fútbol", -42.0, -36.0, 60.0, 38.0, 0.24, 5), ("Básquet", 42.0, -36.0, 28.0, 15.0, 0.2, 21),
    ("Tenis", -42.0, 36.0, 24.0, 11.0, 0.12, 7), ("Vóley", 42.0, 36.0, 18.0, 9.0, 0.2, 15)];
const ZONA: usize = 1;
const G: f32 = 9.8;

/// una cancha en juego
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Cancha {
    /// los que juegan (equipo = lugar % 2), los puntos, la pelota (u, v, y en la zona) y su velocidad
    pub jug: Vec<String>, pub pts: [u32; 2], pub b: [f32; 3], pub v: [f32; 3],
    /// el último equipo que la tocó, la distancia del tiro (básquet: triple) y la pausa después de un tanto
    pub ult: Option<usize>, tiro: f32, pausa: f32, pub gano: Option<usize>,
    /// (tenis y vóley) la pelota espera el saque al fondo del lado del equipo que saca (el que hizo el último punto)
    pub saque: bool, pub saca: usize, saque_t: f32,
}
#[derive(Default)]
pub struct Canchas {
    pub c: [Cancha; 4],
    /// en cuál juego yo
    pub mia: Option<usize>,
    t: f32, envio_t: f32, ult_estado: [f32; 4],
    /// (anfitrión) cuándo tocó cada uno por última vez (para no repetir el toque en el mismo cuadro)
    toques: std::collections::HashMap<String, f32>,
    /// la pantalla de la cancha (al acercarse o con «Usar»): de cuál, 0 la principal o 1 la lista para mirar, y de cuál
    /// cancha estoy cerca (para abrirla una sola vez por vez que llego)
    pub panel: Option<usize>, pub modo: u8, cerca: Option<usize>,
    /// buscando partida: en qué cancha y desde cuándo; las filas de cada cancha (las publica el que manda)
    pub busco: Option<usize>, busco_t: f32, pub cola: [Vec<String>; 4], cola_t: f32,
    /// (pruebas en la compu) la pantalla queda abierta aunque esté lejos
    pub prueba: bool,
    /// las pelotas de verdad (una esfera con la textura de cada deporte) ya cargadas; cuánto giró cada una
    pub(crate) bolas: bool, giro: [[f32; 2]; 4],
}
/// la malla de la pelota (esfera de radio 1) y el material y la textura de cada deporte
const BOLA_MALLA: i64 = -3900; const BOLA_MAT: [i64; 4] = [-3901, -3902, -3903, -3904]; const BOLA_TEX: [i64; 4] = [-3911, -3912, -3913, -3914];
/// una caja de lado 1 (centrada) y los colores lisos de los jugadores (verde, azul, amarillo, naranja): las placas de
/// «Pintá la isla» y lo que haga falta lleno
pub(crate) const CAJA_MALLA: i64 = -3905; pub(crate) const CAJA_IDX: u32 = 36; pub(crate) const COLOR_MAT: [i64; 4] = [-3921, -3922, -3923, -3924];
/// la altura de la red (tenis y vóley: la pelota que llega más baja rebota en ella)
fn red_alto(k: usize) -> f32 { if k == 2 { 1.0 } else { 2.43 } }
/// de qué lado juega cada equipo: el rojo (0) del lado −, el verde (1) del +
fn lado(eq: usize) -> f32 { if eq == 0 { -1.0 } else { 1.0 } }
/// la textura de cada pelota (128 × 64, la esfera desplegada: fútbol con parches negros, básquet naranja con sus líneas,
/// tenis amarilla con la costura blanca, vóley en gajos blanco, azul y amarillo)
fn bola_tex(k: usize) -> Vec<u8> {
    let (w, h) = (128usize, 64usize); let mut px = vec![0u8; w * h * 4];
    let ico: Vec<[f32; 3]> = { let f = (1.0 + 5f32.sqrt()) / 2.0; let mut v = vec![];
        for (a, b) in [(1.0f32, f), (-1.0, f), (1.0, -f), (-1.0, -f)] { v.push([0.0, a, b]); v.push([a, b, 0.0]); v.push([b, 0.0, a]); }
        v.into_iter().map(|p| { let l = (p[0] * p[0] + p[1] * p[1] + p[2] * p[2]).sqrt(); [p[0] / l, p[1] / l, p[2] / l] }).collect() };
    for y in 0..h { for x in 0..w {
        let (a, t) = ((x as f32 + 0.5) / w as f32 * std::f32::consts::TAU, (y as f32 + 0.5) / h as f32 * std::f32::consts::PI);
        let d = [t.sin() * a.cos(), t.cos(), t.sin() * a.sin()];
        let c: [f32; 3] = match k {
            0 => { let m = ico.iter().map(|q| d[0] * q[0] + d[1] * q[1] + d[2] * q[2]).fold(-1.0f32, f32::max);
                if m > 0.93 { [0.08, 0.08, 0.1] } else if m > 0.915 { [0.55, 0.55, 0.58] } else { [0.96, 0.96, 0.95] } }
            1 => { let linea = d[0].abs() < 0.035 || d[1].abs() < 0.035 || ((d[2].abs() - 0.72).abs() < 0.035 && d[1].abs() < 0.75);
                if linea { [0.08, 0.05, 0.03] } else { let g = 0.92 + 0.08 * ((x * 7 + y * 13) % 5) as f32 / 4.0; [0.88 * g, 0.42 * g, 0.12 * g] } }
            2 => { let costura = (d[1] - 0.55 * (2.0 * a).sin() * t.sin()).abs() < 0.05; if costura { [0.97, 0.97, 0.95] } else { [0.83, 0.93, 0.22] } }
            _ => { let gajo = ((a / std::f32::consts::TAU * 3.0) as i32 + (t / std::f32::consts::PI * 3.0) as i32) % 3;
                let borde = ((a / std::f32::consts::TAU * 3.0).fract() < 0.03) || ((t / std::f32::consts::PI * 3.0).fract() < 0.04);
                if borde { [0.3, 0.3, 0.35] } else { [[0.97, 0.97, 0.97], [0.16, 0.36, 0.85], [0.96, 0.77, 0.18]][gajo as usize] } }
        };
        let i = (y * w + x) * 4; px[i] = (c[0] * 255.0) as u8; px[i + 1] = (c[1] * 255.0) as u8; px[i + 2] = (c[2] * 255.0) as u8; px[i + 3] = 255;
    } }
    px
}
/// la escena de las pelotas: la esfera (radio 1) y los 4 materiales con su textura
fn bolas_escena() -> Escena {
    let mut g = jxjuego::geo::Geo::nueva(); let s0 = g.parte(); g.esfera(s0, [0.0; 3], [1.0; 3], 24, 14, 0.0, std::f64::consts::PI);
    let mut datos = vec![]; let malla = g.malla(BOLA_MALLA, &mut datos);
    let mut gc = jxjuego::geo::Geo::nueva(); let sc = gc.parte(); gc.caja(sc, [0.0; 3], [0.5; 3], [0.0, 0.0, 0.0, 1.0], 1.0); let caja = gc.malla(CAJA_MALLA, &mut datos);
    let mut texs = vec![]; let mut mats = vec![];
    for k in 0..4 { while datos.len() % 4 != 0 { datos.push(0); } let o = datos.len(); datos.extend_from_slice(&bola_tex(k));
        texs.push(jxmotor::escena::Tex { id: BOLA_TEX[k], n: format!("pelota{k}"), w: 128, h: 64, a: 0, o });
        let mut m = jxjuego::geo::mat_propio(BOLA_MAT[k], [1.0; 3], [if k == 1 { 0.75 } else { 0.55 }, 0.0, 0.04], [0.04; 3]); m.t = BOLA_TEX[k]; mats.push(m); }
    for (k, c) in [[0.3f32, 0.82, 0.4], [0.32, 0.56, 1.0], [1.0, 0.85, 0.22], [1.0, 0.55, 0.18]].iter().enumerate() { mats.push(jxjuego::geo::mat_propio(COLOR_MAT[k], *c, [0.45, 0.0, 0.04], [c[0] * 0.12, c[1] * 0.12, c[2] * 0.12])); }
    let cab = Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas: vec![malla, caja], mats, texs, lms: vec![], items: vec![], agua: None, cielo: None };
    Escena { c: cab, datos }
}
/// cuántos juegan como mucho en cada cancha (tenis: uno contra uno)
const MAX: [usize; 4] = [6, 6, 2, 6];
/// qué hace cada botón de la pantalla de la cancha
#[derive(Clone, Copy, PartialEq)]
enum Acc { Jugar, Mirar, Solo, Cerrar, MirarEn(usize), Volver }

fn vm() -> f32 { (ZONAS[ZONA].2 + ZONAS[ZONA].3) / 2.0 }
fn centro(k: usize) -> (f32, f32) { (CANCHAS[k].1, vm() + CANCHAS[k].2) }
/// dónde arranca la pelota: fútbol en el medio, básquet cae en el medio; tenis y vóley al fondo del lado del que saca
fn pelota_inicial(k: usize, saca: usize) -> [f32; 3] { let (u, v) = centro(k);
    match k { 0 => [u, v, CANCHAS[k].5], 1 => [u, v, 2.6], _ => [u + lado(saca) * (CANCHAS[k].3 / 2.0 - 1.2), v, 1.5] } }
fn h(k: u32, s: u32) -> f32 { let mut x = k.wrapping_mul(2654435761) ^ s.wrapping_mul(40503); x ^= x >> 15; x = x.wrapping_mul(2246822519); x ^= x >> 13; (x & 0xffff) as f32 / 65536.0 }

/// la física de la pelota (la misma en el que manda y en los que la siguen): gravedad, pique, roce y paredes
fn mover(k: usize, b: &mut [f32; 3], v: &mut [f32; 3], dt: f32) -> bool {
    let (cu, cv) = centro(k); let (_, _, _, l, a, r, _) = CANCHAS[k];
    let u0 = b[0];
    v[2] -= G * dt; b[0] += v[0] * dt; b[1] += v[1] * dt; b[2] += v[2] * dt;
    // (tenis y vóley: la pelota que cruza la red por debajo de su borde rebota en ella y cae de su lado)
    if k >= 2 && (u0 - cu).signum() != (b[0] - cu).signum() && b[2] < red_alto(k) + r * 0.5 && (b[1] - cv).abs() < a / 2.0 + 0.5 {
        b[0] = cu + (u0 - cu).signum() * (r + 0.03); v[0] = -v[0] * 0.18; v[1] *= 0.5; }
    let mut pico = false;
    if b[2] < r { b[2] = r; if v[2] < -1.0 { pico = true; } v[2] = -v[2] * 0.55; if v[2].abs() < 0.6 { v[2] = 0.0; } let f = (-1.4 * dt).exp(); v[0] *= f; v[1] *= f; }
    // (paredes invisibles un poco afuera de la cancha)
    let (mu, mv) = (l / 2.0 + 2.5, a / 2.0 + 2.5);
    if (b[0] - cu).abs() > mu { b[0] = cu + mu * (b[0] - cu).signum(); v[0] = -v[0] * 0.6; }
    if (b[1] - cv).abs() > mv { b[1] = cv + mv * (b[1] - cv).signum(); v[1] = -v[1] * 0.6; }
    pico
}

/// tenis y vóley: el equipo `eq` le pega por encima de la red a un lugar del otro lado (también el saque)
fn golpe(k: usize, c: &mut Cancha, eq: usize, t: f32) {
    let (cu, cv) = centro(k); let (_, _, _, l, a, r, _) = CANCHAS[k]; let s = t.to_bits();
    let otro = -lado(eq);
    let obj = [cu + otro * l / 4.0 * (0.5 + h(s, 5) * 0.8), cv + (h(s, 6) - 0.5) * a * 0.75, r];
    let tv = if k == 2 { 1.25 } else { 1.7 };
    let mut vz = (obj[2] - c.b[2] + 0.5 * G * tv * tv) / tv;
    // (que pase la red con margen: en la mitad del vuelo tiene que ir por arriba del borde)
    let tm = ((cu - c.b[0]) / ((obj[0] - c.b[0]) / tv)).clamp(0.05, tv);
    let ym = c.b[2] + vz * tm - 0.5 * G * tm * tm; if ym < red_alto(k) + 0.6 { vz += (red_alto(k) + 0.6 - ym) / tm; }
    c.v = [(obj[0] - c.b[0]) / tv, (obj[1] - c.b[1]) / tv, vz]; c.ult = Some(eq); c.saque = false;
}

impl Juego {
    fn can_ids(&self) -> Vec<String> { let mut v: Vec<String> = self.en_red.red.remotos().iter().map(|r| r.id.clone()).collect(); v.push(self.en_red.red.id.clone()); v.sort(); v.dedup(); v }
    fn can_manda(&self) -> bool { !self.en_red.en_sala() || self.can_ids().first().map(|x| *x == self.en_red.red.id).unwrap_or(true) }
    fn can_nombre(&self, id: &str) -> String { if id == self.en_red.red.id { return self.en_red.red.nombre.clone(); } self.en_red.red.remoto(id).map(|r| r.nombre.clone()).unwrap_or_else(|| "Alguien".into()) }
    /// «Usar» junto a una cancha: sumarse o salir
    pub(crate) fn can_usar(&mut self, k: usize) {
        // (jugando en esa cancha: «Usar» te saca; si no, abre su pantalla —Jugar, Espectador, Practicar solo—)
        let yo = self.en_red.red.id.clone();
        if !self.can.c[k].jug.contains(&yo) { self.can.panel = Some(k); self.can.modo = 0; self.son_nav("abrir", Some("clic")); return; }
        self.can_entrar_directo(k);
    }
    /// sumarse o salir ya (practicar solo, o salir de la que juego)
    fn can_entrar_directo(&mut self, k: usize) {
        let yo = self.en_red.red.id.clone(); let entra = !self.can.c[k].jug.contains(&yo);
        if entra { if let Some(o) = self.can.mia.filter(|&o| o != k) { self.can_unirse(o, false); } }
        self.can_unirse(k, entra);
        self.son_nav("clic", Some("clic"));
        self.avisar(if entra { format!("{}: ¡a jugar! Tocá la pelota para {}", CANCHAS[k].0, ["patearla", "tirar al aro cuando estás cerca", "pasarla al otro lado", "pasarla al otro lado"][k]) } else { format!("Saliste de {}", CANCHAS[k].0) });
    }
    fn can_unirse(&mut self, k: usize, on: bool) {
        let yo = self.en_red.red.id.clone();
        if self.en_red.en_sala() { let c = json!({"k": "cnchj", "c": k, "on": on}).to_string(); self.en_red.red.publicar("a", &c, false); }
        if self.can_manda() { self.can_anotar(&yo, k, on); }
        self.can.mia = if on { Some(k) } else { None };
    }
    fn can_anotar(&mut self, de: &str, k: usize, on: bool) {
        let c = &mut self.can.c[k % 4]; c.jug.retain(|x| x != de);
        if on && c.jug.len() < 6 { c.jug.push(de.to_string()); if c.jug.len() == 1 { c.pts = [0, 0]; c.saca = 0; c.b = pelota_inicial(k, 0); c.v = [0.0; 3]; c.gano = None; c.saque = k >= 2; c.saque_t = 0.0; c.pausa = 0.0; } }
    }
    /// cada cuadro (sólo en el lobby)
    pub(super) fn can_paso(&mut self, dt: f32) {
        if !self.en_lobby() { if self.can.mia.is_some() { self.can = Default::default(); } return; }
        self.can.t += dt;
        // (la pantalla de la cancha: se abre sola al llegar a una —si no estoy jugando ni buscando— y se cierra al irme)
        if !self.can.prueba { let (u, v) = lm::mundo_a_zona(ZONA, self.jug.pos);
          let cerca = (0..4).find(|&k| { let (cu, cv) = centro(k); (u - cu).abs() < CANCHAS[k].3 / 2.0 + 4.0 && (v - cv).abs() < CANCHAS[k].4 / 2.0 + 4.0 });
          if cerca.is_some() && cerca != self.can.cerca && self.can.mia.is_none() && self.can.busco.is_none() { self.can.panel = cerca; self.can.modo = 0; }
          if cerca.is_none() && self.can.modo == 0 { if let Some(k) = self.can.panel { let (cu, cv) = centro(k); if (u - cu).abs() > CANCHAS[k].3 / 2.0 + 14.0 || (v - cv).abs() > CANCHAS[k].4 / 2.0 + 14.0 { self.can.panel = None; } } }
          self.can.cerca = cerca; }
        // (buscando partida: cuando el que manda me pone en la cancha, ¡a jugar!)
        if let Some(k) = self.can.busco { self.can.busco_t += dt; let yo = self.en_red.red.id.clone();
            if self.can.c[k].jug.contains(&yo) { self.can.busco = None; self.can.mia = Some(k); self.can.panel = None; self.son_nav("jugar", Some("clic"));
                let rivales: Vec<String> = self.can.c[k].jug.iter().filter(|x| **x != yo).map(|x| self.can_nombre(x)).collect();
                self.avisar(format!("¡Partida encontrada! {} con {}", CANCHAS[k].0, if rivales.is_empty() { "nadie todavía".into() } else { rivales.join(", ") })); } }
        // (me alejé mucho de mi cancha: salgo)
        if let Some(k) = self.can.mia { let (cu, cv) = centro(k); let (u, v) = lm::mundo_a_zona(ZONA, self.jug.pos); if (u - cu).abs() > CANCHAS[k].3 / 2.0 + 20.0 || (v - cv).abs() > CANCHAS[k].4 / 2.0 + 20.0 { self.can_unirse(k, false); self.avisar(format!("Saliste de {}", CANCHAS[k].0)); } }
        let manda = self.can_manda();
        let ids = self.can_ids();
        // (los que juegan, con dónde están: yo y los demás de la sala)
        let mut pos: Vec<(String, [f32; 3], [f32; 3])> = vec![(self.en_red.red.id.clone(), self.jug.pos, self.jug.vel)];
        for r in self.en_red.red.remotos() { pos.push((r.id.clone(), [r.pos[0] as f32, r.pos[1] as f32, r.pos[2] as f32], [r.vel[0] as f32, r.vel[1] as f32, r.vel[2] as f32])); }
        // (el que manda arma las partidas: con dos o más buscando en una cancha libre, empiezan; si ya se juega y hay lugar,
        // se suman. Publica las filas cada segundo)
        if manda {
            for k in 0..4 { let jug = self.can.c[k].jug.clone(); self.can.cola[k].retain(|x| ids.contains(x) && !jug.contains(x)); }
            for k in 0..4 {
                let libre = self.can.c[k].jug.is_empty();
                if (libre && self.can.cola[k].len() >= 2) || (!libre && !self.can.cola[k].is_empty() && self.can.c[k].jug.len() < MAX[k]) {
                    let n = (MAX[k] - self.can.c[k].jug.len()).min(self.can.cola[k].len()); let van: Vec<String> = self.can.cola[k].drain(..n).collect();
                    for id in van { self.can_anotar(&id, k, true); }
                }
            }
            self.can.cola_t -= dt;
            if self.can.cola_t <= 0.0 && self.en_red.en_sala() { self.can.cola_t = 1.0; let m = json!({"k": "cnchc", "q": self.can.cola}).to_string(); self.en_red.red.publicar("a", &m, false); }
        }
        let prueba = self.can.prueba;
        let t = self.can.t; let mia = self.can.mia; let mut toques = std::mem::take(&mut self.can.toques); let mut avisos: Vec<String> = vec![];
        for k in 0..4 {
            let c = &mut self.can.c[k];
            if manda && !prueba { c.jug.retain(|x| ids.contains(x)); }
            if c.jug.is_empty() { continue; }
            let (cu, cv) = centro(k); let (nom, _, _, l, a, r, gana) = CANCHAS[k];
            if c.pausa > 0.0 { c.pausa -= dt; if c.pausa <= 0.0 && manda { c.b = pelota_inicial(k, c.saca); c.v = [0.0; 3]; c.saque = k >= 2; c.saque_t = 0.0; if c.gano.is_some() { c.gano = None; c.pts = [0, 0]; } } continue; }
            // (esperando el saque: la pelota flota quieta al fondo del que saca; si en 7 s nadie saca, sale sola)
            let antes = c.b; let pico = if c.saque { c.saque_t += dt; c.v = [0.0; 3]; false } else { mover(k, &mut c.b, &mut c.v, dt) };
            // (el giro de la pelota: rueda hacia donde va —en el mundo—)
            { let (pa, pb) = (lm::zona_a_mundo(ZONA, antes[0], antes[1], 0.0), lm::zona_a_mundo(ZONA, c.b[0], c.b[1], 0.0)); let (wx, wz) = (pb[0] - pa[0], pb[2] - pa[2]);
              let dd = (wx * wx + wz * wz).sqrt(); if dd > 1e-4 && dd < 3.0 { let g = &mut self.can.giro[k]; g[0] = wx.atan2(wz); g[1] = (g[1] + dd / r) % std::f32::consts::TAU; } }
            if !manda { continue; }
            let hay_sacador = c.jug.iter().enumerate().any(|(i, _)| i % 2 == c.saca);
            if c.saque && c.saque_t > 7.0 { let eq = c.saca; golpe(k, c, eq, t); }
            // (los toques: el que juega y está al lado)
            for (i, id) in c.jug.clone().iter().enumerate() {
                let Some((_, p, pv)) = pos.iter().find(|x| x.0 == *id) else { continue };
                let (pu, pvz) = lm::mundo_a_zona(ZONA, *p); let pie = p[1] - 0.9;
                let (du, dv) = (c.b[0] - pu, c.b[1] - pvz); let d = (du * du + dv * dv).sqrt(); let eq = i % 2;
                // (tenis y vóley: se llega un poco más lejos y más alto; sólo se pega del propio lado, y el saque lo hace el que saca)
                let (alcance, alto) = if k >= 2 { (1.7, if k == 3 { 3.2 } else { 2.6 }) } else { (1.0, 2.2) };
                if d > alcance || c.b[2] - pie > alto || t - toques.get(id).copied().unwrap_or(-9.0) < 0.35 { continue; }
                if k >= 2 { if c.saque { if eq != c.saca && hay_sacador { continue; } } else if (c.b[0] - cu) * lado(eq) < -0.2 { continue; } }
                toques.insert(id.clone(), t); c.ult = Some(eq);
                let (dx, dy) = if d > 0.01 { (du / d, dv / d) } else { (if eq == 0 { 1.0 } else { -1.0 }, 0.0) };
                let rap = (pv[0] * pv[0] + pv[2] * pv[2]).sqrt();
                match k {
                    0 => { let s = (7.0 + rap * 1.2).min(17.0); c.v = [dx * s, dy * s, 2.2 + h(t.to_bits(), 1) * 2.0]; }
                    1 => {
                        // (cerca del aro rival: tiro con arco; si no, picando)
                        let lado = if eq == 0 { 1.0 } else { -1.0 }; let aro = [cu + lado * (l / 2.0 - 0.8), cv, 3.05];
                        let dist = ((aro[0] - c.b[0]).powi(2) + (aro[1] - c.b[1]).powi(2)).sqrt();
                        if dist < 8.0 {
                            let acierto = h(t.to_bits(), 2) < (1.05 - dist / 9.0).clamp(0.25, 0.9); let err = if acierto { 0.0 } else { 0.7 };
                            let objetivo = [aro[0] + (h(t.to_bits(), 3) - 0.5) * 2.0 * err, aro[1] + (h(t.to_bits(), 4) - 0.5) * 2.0 * err, aro[2]];
                            let tv = 0.9 + dist * 0.06; c.v = [(objetivo[0] - c.b[0]) / tv, (objetivo[1] - c.b[1]) / tv, (objetivo[2] - c.b[2] + 0.5 * G * tv * tv) / tv]; c.tiro = dist;
                        } else { c.v = [dx * 5.0, dy * 5.0, 3.5]; }
                    }
                    _ => golpe(k, c, eq, t + i as f32),
                }
            }
            // (los tantos)
            let mut tanto: Option<(usize, u32)> = None;
            match k {
                0 => { if (c.b[0] - cu).abs() > l / 2.0 - 0.3 && (c.b[1] - cv).abs() < 3.66 && c.b[2] < 2.44 { tanto = Some((if c.b[0] > cu { 0 } else { 1 }, 1)); } }
                1 => for (eq, lado) in [(0usize, 1.0f32), (1, -1.0)] {
                    let aro = [cu + lado * (l / 2.0 - 0.8), cv, 3.05];
                    if antes[2] >= aro[2] && c.b[2] < aro[2] && c.v[2] < 0.0 && ((c.b[0] - aro[0]).powi(2) + (c.b[1] - aro[1]).powi(2)).sqrt() < 0.4 { tanto = Some((eq, if c.tiro > 6.75 { 3 } else { 2 })); }
                },
                _ => if pico {
                    let lado_pico = if c.b[0] > cu { 1 } else { 0 }; // (el lado + es del equipo 1)
                    let adentro = (c.b[0] - cu).abs() < l / 2.0 && (c.b[1] - cv).abs() < a / 2.0;
                    tanto = Some(if adentro { (1 - lado_pico, 1) } else { (1 - c.ult.unwrap_or(lado_pico), 1) });
                },
            }
            if let Some((eq, n)) = tanto {
                c.pts[eq] += n; c.pausa = 2.0; c.v = [0.0; 3]; c.saca = eq;
                if c.pts[eq] >= gana { c.gano = Some(eq); c.pausa = 6.0; }
                let msg = match c.gano { Some(g) => format!("{nom}: ¡ganó el {}!", ["Rojo", "Verde"][g]), None => format!("{nom}: {} {} · Rojo {} - {} Verde", if k == 0 { "¡Gol del" } else { "Punto para el" }, ["Rojo", "Verde"][eq], c.pts[0], c.pts[1]) };
                if mia == Some(k) || ids.len() <= 1 { avisos.push(msg); }
            }
        }
        self.can.toques = toques; for a in avisos { self.avisar(a); }
        // (publicar las canchas en juego)
        if manda && self.en_red.en_sala() {
            self.can.envio_t -= dt;
            if self.can.envio_t <= 0.0 { self.can.envio_t = 0.1;
                for k in 0..4 { let c = &self.can.c[k]; if c.jug.is_empty() { continue; }
                    let r = |x: f32| (x * 100.0).round() / 100.0;
                    let m = json!({"k": "cnch", "c": k, "u": c.jug, "p": c.pts, "b": c.b.map(r), "v": c.v.map(r), "pa": r(c.pausa), "g": c.gano.map(|g| g as i64).unwrap_or(-1), "s": c.saque, "sa": c.saca}).to_string();
                    self.en_red.red.publicar("a", &m, false); }
            }
        }
    }
    /// lo que llega de la sala del lobby (true: era de las canchas)
    pub(crate) fn can_hecho(&mut self, de: &str, k: &str, d: &Value) -> bool {
        let c = d["c"].as_u64().unwrap_or(0) as usize % 4;
        match k {
            "cnchj" => { if self.can_manda() { self.can_anotar(de, c, d["on"].as_bool().unwrap_or(false)); } }
            "cnchq" => { if self.can_manda() { let on = d["on"].as_bool().unwrap_or(false); for q in self.can.cola.iter_mut() { q.retain(|x| x != de); } if on { self.can.cola[c].push(de.to_string()); } } }
            "cnchc" => { if !self.can_manda() { for k in 0..4 { self.can.cola[k] = d["q"][k].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect()).unwrap_or_default(); } } }
            "cnch" => {
                if self.can_manda() { return true; }
                let f = |v: &Value| -> [f32; 3] { [v[0].as_f64().unwrap_or(0.0) as f32, v[1].as_f64().unwrap_or(0.0) as f32, v[2].as_f64().unwrap_or(0.0) as f32] };
                let jug: Vec<String> = d["u"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect()).unwrap_or_default();
                let pts = [d["p"][0].as_u64().unwrap_or(0) as u32, d["p"][1].as_u64().unwrap_or(0) as u32];
                let x = &mut self.can.c[c];
                if pts != x.pts && self.can.mia == Some(c) { let g = d["g"].as_i64().unwrap_or(-1);
                    let msg = if g >= 0 { format!("{}: ¡ganó el {}!", CANCHAS[c].0, ["Rojo", "Verde"][g as usize]) } else { format!("{}: Rojo {} - {} Verde", CANCHAS[c].0, pts[0], pts[1]) };
                    self.avisar(msg); }
                let x = &mut self.can.c[c];
                x.jug = jug; x.pts = pts; x.b = f(&d["b"]); x.v = f(&d["v"]); x.pausa = d["pa"].as_f64().unwrap_or(0.0) as f32; x.gano = d["g"].as_i64().filter(|g| *g >= 0).map(|g| g as usize);
                x.saque = d["s"].as_bool().unwrap_or(false); x.saca = d["sa"].as_u64().unwrap_or(0) as usize % 2;
                self.can.ult_estado[c] = self.can.t;
                let yo = self.en_red.red.id.clone(); if self.can.mia == Some(c) && !self.can.c[c].jug.contains(&yo) && self.can.t > 1.0 { self.can.mia = None; }
            }
            _ => return false,
        }
        true
    }
    /// (una vez, en el lobby) carga las pelotas de verdad
    pub(super) unsafe fn can_cargar(&mut self, m: &mut Motor3d) {
        if self.can.bolas || self.mapa.is_none() { return; }
        self.can.bolas = m.cargar(&bolas_escena()).is_ok();
    }
    /// las pelotas: una esfera con la textura de su deporte que rueda hacia donde va (sin cargar todavía: tres tubos)
    pub(super) fn can_items(&self, items: &mut Vec<jxmotor::escena::ItemDin>) {
        if !self.en_lobby() { return; }
        for k in 0..4 { let c = &self.can.c[k]; if c.jug.is_empty() { continue; }
            let r = CANCHAS[k].5 * 1.15; let p = lm::zona_a_mundo(ZONA, c.b[0], c.b[1], c.b[2]);
            if self.can.bolas { let g = self.can.giro[k]; let (sy, cy) = g[0].sin_cos(); let (sx, cx) = g[1].sin_cos(); let r = CANCHAS[k].5;
                let mm = [cy * r, 0.0, -sy * r, 0.0, sy * sx * r, cx * r, cy * sx * r, 0.0, sy * cx * r, -sx * r, cy * cx * r, 0.0, p[0], p[1], p[2], 1.0];
                items.push(jxmotor::escena::ItemDin { m: BOLA_MALLA, s0: 0, sn: 24 * 14 * 6, mat: BOLA_MAT[k], mm, esf: [p[0], p[1], p[2], r], fl: 0, h: vec![] }); continue; }
            let mat = [vista::TUBO_MAT, vista::TUBO_AMBAR, vista::TUBO_AMARILLO, vista::TUBO_AZUL][k];
            vista::tramo([p[0] - r, p[1], p[2]], [p[0] + r, p[1], p[2]], r * 0.75, mat, items);
            vista::tramo([p[0], p[1] - r, p[2]], [p[0], p[1] + r, p[2]], r * 0.75, mat, items);
            vista::tramo([p[0], p[1], p[2] - r], [p[0], p[1], p[2] + r], r * 0.75, mat, items);
        }
    }
    /// el tanteador: si juego, arriba; si miro de cerca, también
    pub(super) fn can_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        if !self.en_lobby() { return; }
        self.can_panel_hud(l, u, wf, hf);
        let (pu, pv) = lm::mundo_a_zona(ZONA, self.jug.pos);
        let k = self.can.mia.or_else(|| (0..4).find(|&k| { let (cu, cv) = centro(k); !self.can.c[k].jug.is_empty() && (pu - cu).abs() < CANCHAS[k].3 / 2.0 + 8.0 && (pv - cv).abs() < CANCHAS[k].4 / 2.0 + 10.0 }));
        let Some(k) = k else { return }; let c = &self.can.c[k];
        let th = hf * 0.05; let cw = th * 1.6; let cx = wf / 2.0; let y = hf * 0.11;
        adornos::cartel(l, u, cx - cw * 1.9, y, cw * 3.8, th * 1.05, self.lob.t, [0.07, 0.27, 0.55], 1.0);
        l.caja(u, cx - cw * 1.9, y, cw, th, th * 0.3, [0.92, 0.2, 0.2, 0.9]); l.caja(u, cx + cw * 0.9, y, cw, th, th * 0.3, [0.2, 0.75, 0.35, 0.9]);
        for (e, x) in [(0usize, cx - cw * 1.4), (1, cx + cw * 1.4)] { let s = format!("{}", c.pts[e]); let t = th * 0.7; l.texto(u, x - l.ancho(t, &s) / 2.0, y + th * 0.1, t, [1.0; 4], &s); }
        let n = CANCHAS[k].0; let t = th * 0.36; l.texto(u, cx - l.ancho(t, n) / 2.0, y + th * 0.12, t, [1.0; 4], n);
        let meta = format!("a {}", CANCHAS[k].6); let t2 = th * 0.28; l.texto(u, cx - l.ancho(t2, &meta) / 2.0, y + th * 0.56, t2, [0.8, 0.9, 1.0, 0.85], &meta);
        if let Some(i) = c.jug.iter().position(|x| *x == self.en_red.red.id) { let s = if i % 2 == 0 { "Sos del Rojo" } else { "Sos del Verde" }; let t = th * 0.32; l.texto(u, cx - l.ancho(t, s) / 2.0, y + th * 1.15, t, [1.0, 0.95, 0.7, 1.0], s); }
        else { let s = format!("Juegan: {}", c.jug.iter().map(|x| self.can_nombre(x)).collect::<Vec<_>>().join(", ")); let t = th * 0.3; l.texto(u, cx - l.ancho(t, &s) / 2.0, y + th * 1.15, t, [0.85, 0.94, 1.0, 1.0], &s); }
    }

    /// buscar partida (o dejar de buscar) en una cancha
    fn can_buscar(&mut self, k: usize, on: bool) {
        let yo = self.en_red.red.id.clone();
        if self.en_red.en_sala() { let c = json!({"k": "cnchq", "c": k, "on": on}).to_string(); self.en_red.red.publicar("a", &c, false); }
        if self.can_manda() { for q in self.can.cola.iter_mut() { q.retain(|x| *x != yo); } if on { self.can.cola[k].push(yo); } }
        self.can.busco = if on { Some(k) } else { None }; self.can.busco_t = 0.0;
    }
    /// la pantalla de la cancha: el panel y sus botones (los mismos para dibujar y para tocar)
    fn can_geo(&self, wf: f32, hf: f32) -> ([f32; 4], Vec<([f32; 4], Acc, String, [f32; 4])>) {
        let w = (wf * 0.64).min(hf * 1.3); let h = hf * 0.6; let x = (wf - w) / 2.0; let y = hf * 0.24;
        let mut b = vec![]; let bh = (h * 0.13).max(40.0); let (verde, azul, nar, rojo) = ([0.2, 0.72, 0.35, 1.0], [0.2, 0.5, 0.95, 1.0], [0.98, 0.55, 0.15, 1.0], [0.85, 0.25, 0.25, 1.0]);
        let x_btn = [x + w - bh * 0.95, y + bh * 0.15, bh * 0.8, bh * 0.8]; b.push((x_btn, Acc::Cerrar, "X".to_string(), rojo));
        let Some(k) = self.can.panel else { return ([x, y, w, h], b) };
        if self.can.modo == 0 {
            let bw = w * 0.7; let bx = x + (w - bw) / 2.0;
            let buscando = self.can.busco == Some(k);
            b.push(([bx, y + h * 0.40, bw, bh], Acc::Jugar, if buscando { "Cancelar la búsqueda".into() } else { "Jugar · buscar partida".into() }, if buscando { rojo } else { verde }));
            b.push(([bx, y + h * 0.40 + bh * 1.35, bw, bh], Acc::Mirar, "Espectador".into(), azul));
            b.push(([bx, y + h * 0.40 + bh * 2.7, bw, bh], Acc::Solo, format!("Practicar solo en {}", CANCHAS[k].0), nar));
        } else {
            let fh = bh * 1.05; let mut fy = y + h * 0.26;
            for c in 0..4 { if self.can.c[c].jug.is_empty() { continue; } b.push(([x + w * 0.7, fy, w * 0.24, fh * 0.86], Acc::MirarEn(c), "Mirar".into(), azul)); fy += fh * 1.12; }
            b.push(([x + w * 0.3, y + h - bh * 1.35, w * 0.4, bh], Acc::Volver, "Volver".into(), nar));
        }
        ([x, y, w, h], b)
    }
    /// tocar la pantalla de la cancha (true: era de ella)
    pub(super) fn can_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        if !self.en_lobby() || self.can.panel.is_none() { return false; }
        let (r, bs) = self.can_geo(w, h); let Some(k) = self.can.panel else { return false };
        let Some(acc) = bs.iter().find(|b| x >= b.0[0] && x <= b.0[0] + b.0[2] && y >= b.0[1] && y <= b.0[1] + b.0[3]).map(|b| b.1) else {
            return x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3] };
        self.son_nav("clic", Some("clic"));
        match acc {
            Acc::Cerrar => self.can.panel = None,
            Acc::Jugar => { let on = self.can.busco != Some(k); self.can_buscar(k, on);
                if on { self.avisar(format!("Buscando rival para {}… cuando otro también busque, empieza la partida", CANCHAS[k].0)); } }
            Acc::Mirar => self.can.modo = 1,
            Acc::Volver => self.can.modo = 0,
            Acc::Solo => { if self.can.busco.is_some() { self.can_buscar(k, false); } self.can.panel = None; self.can_entrar_directo(k); }
            Acc::MirarEn(c) => {
                // (a la tribuna de esa cancha, mirando al medio)
                let (cu, cv) = centro(c); let lado = CANCHAS[c].4 / 2.0 + 6.5; let p = lm::zona_a_mundo(ZONA, cu, cv - lado, 1.2); let m = lm::zona_a_mundo(ZONA, cu, cv, 1.2);
                if let Some(mp) = self.mapa.as_ref() { self.jug.aparecer(&mp.mundo, p, None); }
                self.jug.yaw = (m[0] - p[0]).atan2(m[2] - p[2]); self.jug.pitch = -0.12; self.can.panel = None; self.can.cerca = Some(c);
                self.avisar(format!("Mirando {}: {}", CANCHAS[c].0, self.can.c[c].jug.iter().map(|x| self.can_nombre(x)).collect::<Vec<_>>().join(", ")));
            }
        }
        true
    }
    /// dibujar la pantalla de la cancha
    fn can_panel_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        let Some(k) = self.can.panel else { return }; let (r, bs) = self.can_geo(wf, hf); let (x, y, w, h) = (r[0], r[1], r[2], r[3]);
        let bl = [1.0; 4]; let suave = [0.85, 0.93, 1.0, 1.0]; let oro = [1.0, 0.86, 0.3, 1.0];
        adornos::cartel(l, u, x, y, w, h, self.can.t, [0.06, 0.2, 0.45], 0.97);
        let t = h * 0.075;
        if self.can.modo == 0 {
            let (nom, .., gana) = CANCHAS[k]; adornos::titulo(l, u, x + w / 2.0, y + h * 0.06, t, oro, nom);
            let c = &self.can.c[k];
            let info = if c.jug.is_empty() { format!("Cancha libre · se gana a {gana}") } else { format!("Jugando: {} · Rojo {} - {} Verde", c.jug.iter().map(|x| self.can_nombre(x)).collect::<Vec<_>>().join(", "), c.pts[0], c.pts[1]) };
            let ti = t * 0.5; let info = if l.ancho(ti, &info) > w * 0.9 { format!("Jugando: {} · Rojo {} - {} Verde", c.jug.len(), c.pts[0], c.pts[1]) } else { info }; l.texto(u, x + (w - l.ancho(ti, &info)) / 2.0, y + h * 0.2, ti, suave, &info);
            let espera = self.can.cola[k].len();
            let estado = if self.can.busco == Some(k) { let s = self.can.busco_t as u32; let extra = if self.can.busco_t > 20.0 && espera <= 1 { " · nadie más busca: probá Practicar solo" } else { "" };
                format!("Buscando rival… {}:{:02} · {} en espera{}", s / 60, s % 60, espera.max(1), extra) } else if espera > 0 { format!("{espera} buscando partida acá") } else { "Tocá Jugar y te juntamos con otro que también busque".into() };
            let te = t * 0.46; let estado = if l.ancho(te, &estado) > w * 0.92 { estado.split(" · nadie").next().unwrap_or(&estado).to_string() } else { estado };
            l.texto(u, x + (w - l.ancho(te, &estado)) / 2.0, y + h * 0.3, te, if self.can.busco == Some(k) { oro } else { suave }, &estado);
        } else {
            adornos::titulo(l, u, x + w / 2.0, y + h * 0.06, t, oro, "Partidos en juego");
            let hay: Vec<usize> = (0..4).filter(|&c| !self.can.c[c].jug.is_empty()).collect();
            if hay.is_empty() { let s = "Ahora no se juega en ninguna cancha"; let ts = t * 0.42; l.texto(u, x + (w - l.ancho(ts, s)) / 2.0, y + h * 0.42, ts, suave, s); }
            for (i, c) in hay.iter().enumerate() {
                let Some(bt) = bs.iter().filter(|b| matches!(b.1, Acc::MirarEn(_))).nth(i) else { continue }; let fy = bt.0[1]; let fh = bt.0[3];
                l.caja(u, x + w * 0.04, fy, w * 0.92, fh, fh * 0.3, [0.0, 0.05, 0.15, 0.45]);
                let cc = &self.can.c[*c]; let a = format!("{} · Rojo {} - {} Verde", CANCHAS[*c].0, cc.pts[0], cc.pts[1]);
                let nombres = cc.jug.iter().map(|x| self.can_nombre(x)).collect::<Vec<_>>().join(", ");
                let (ta, tn) = (fh * 0.34, fh * 0.26); l.texto(u, x + w * 0.07, fy + fh * 0.1, ta, bl, &a);
                let mut n = nombres.clone(); while l.ancho(tn, &n) > w * 0.6 && n.chars().count() > 4 { n = n.chars().take(n.chars().count() - 2).collect(); } if n != nombres { n.push('…'); }
                l.texto(u, x + w * 0.07, fy + fh * 0.55, tn, suave, &n);
            }
        }
        for (rb, _, txt, col) in &bs { adornos::boton(l, u, *rb, txt, *col); }
    }
    /// (pruebas en la compu) la pantalla de la cancha: «jugar» buscando partida en el fútbol, «mirar» con dos partidos
    pub fn can_prueba(&mut self, modo: &str) {
        self.can.prueba = true; self.can.panel = Some(0);
        self.can.c[2].jug = vec!["a".into(), "b".into()]; self.can.c[2].pts = [3, 2]; self.can.c[1].jug = vec!["c".into(), "d".into(), "e".into()]; self.can.c[1].pts = [12, 9];
        if modo == "mirar" { self.can.modo = 1; } else { self.can.busco = Some(0); self.can.busco_t = 14.0; self.can.cola[0] = vec![self.en_red.red.id.clone()]; }
    }
}
