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
}
#[derive(Default)]
pub struct Canchas {
    pub c: [Cancha; 4],
    /// en cuál juego yo
    pub mia: Option<usize>,
    t: f32, envio_t: f32, ult_estado: [f32; 4],
    /// (anfitrión) cuándo tocó cada uno por última vez (para no repetir el toque en el mismo cuadro)
    toques: std::collections::HashMap<String, f32>,
}

fn vm() -> f32 { (ZONAS[ZONA].2 + ZONAS[ZONA].3) / 2.0 }
fn centro(k: usize) -> (f32, f32) { (CANCHAS[k].1, vm() + CANCHAS[k].2) }
fn pelota_inicial(k: usize) -> [f32; 3] { let (u, v) = centro(k); [u, v, if k == 0 { CANCHAS[k].5 } else { 2.6 }] }
fn h(k: u32, s: u32) -> f32 { let mut x = k.wrapping_mul(2654435761) ^ s.wrapping_mul(40503); x ^= x >> 15; x = x.wrapping_mul(2246822519); x ^= x >> 13; (x & 0xffff) as f32 / 65536.0 }

/// la física de la pelota (la misma en el que manda y en los que la siguen): gravedad, pique, roce y paredes
fn mover(k: usize, b: &mut [f32; 3], v: &mut [f32; 3], dt: f32) -> bool {
    let (cu, cv) = centro(k); let (_, _, _, l, a, r, _) = CANCHAS[k];
    v[2] -= G * dt; b[0] += v[0] * dt; b[1] += v[1] * dt; b[2] += v[2] * dt;
    let mut pico = false;
    if b[2] < r { b[2] = r; if v[2] < -1.0 { pico = true; } v[2] = -v[2] * 0.55; if v[2].abs() < 0.6 { v[2] = 0.0; } let f = (-1.4 * dt).exp(); v[0] *= f; v[1] *= f; }
    // (paredes invisibles un poco afuera de la cancha)
    let (mu, mv) = (l / 2.0 + 2.5, a / 2.0 + 2.5);
    if (b[0] - cu).abs() > mu { b[0] = cu + mu * (b[0] - cu).signum(); v[0] = -v[0] * 0.6; }
    if (b[1] - cv).abs() > mv { b[1] = cv + mv * (b[1] - cv).signum(); v[1] = -v[1] * 0.6; }
    pico
}

impl Juego {
    fn can_ids(&self) -> Vec<String> { let mut v: Vec<String> = self.en_red.red.remotos().iter().map(|r| r.id.clone()).collect(); v.push(self.en_red.red.id.clone()); v.sort(); v.dedup(); v }
    fn can_manda(&self) -> bool { !self.en_red.en_sala() || self.can_ids().first().map(|x| *x == self.en_red.red.id).unwrap_or(true) }
    fn can_nombre(&self, id: &str) -> String { if id == self.en_red.red.id { return self.en_red.red.nombre.clone(); } self.en_red.red.remoto(id).map(|r| r.nombre.clone()).unwrap_or_else(|| "Alguien".into()) }
    /// «Usar» junto a una cancha: sumarse o salir
    pub(crate) fn can_usar(&mut self, k: usize) {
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
        if on && c.jug.len() < 6 { c.jug.push(de.to_string()); if c.jug.len() == 1 { c.pts = [0, 0]; c.b = pelota_inicial(k); c.v = [0.0; 3]; c.gano = None; } }
    }
    /// cada cuadro (sólo en el lobby)
    pub(super) fn can_paso(&mut self, dt: f32) {
        if !self.en_lobby() { if self.can.mia.is_some() { self.can = Default::default(); } return; }
        self.can.t += dt;
        // (me alejé mucho de mi cancha: salgo)
        if let Some(k) = self.can.mia { let (cu, cv) = centro(k); let (u, v) = lm::mundo_a_zona(ZONA, self.jug.pos); if (u - cu).abs() > CANCHAS[k].3 / 2.0 + 20.0 || (v - cv).abs() > CANCHAS[k].4 / 2.0 + 20.0 { self.can_unirse(k, false); self.avisar(format!("Saliste de {}", CANCHAS[k].0)); } }
        let manda = self.can_manda();
        let ids = self.can_ids();
        // (los que juegan, con dónde están: yo y los demás de la sala)
        let mut pos: Vec<(String, [f32; 3], [f32; 3])> = vec![(self.en_red.red.id.clone(), self.jug.pos, self.jug.vel)];
        for r in self.en_red.red.remotos() { pos.push((r.id.clone(), [r.pos[0] as f32, r.pos[1] as f32, r.pos[2] as f32], [r.vel[0] as f32, r.vel[1] as f32, r.vel[2] as f32])); }
        let t = self.can.t; let mia = self.can.mia; let mut toques = std::mem::take(&mut self.can.toques); let mut avisos: Vec<String> = vec![];
        for k in 0..4 {
            let c = &mut self.can.c[k];
            if manda { c.jug.retain(|x| ids.contains(x)); }
            if c.jug.is_empty() { continue; }
            let (cu, cv) = centro(k); let (nom, _, _, l, a, r, gana) = CANCHAS[k];
            if c.pausa > 0.0 { c.pausa -= dt; if c.pausa <= 0.0 && manda { c.b = pelota_inicial(k); c.v = [0.0; 3]; if c.gano.is_some() { c.gano = None; c.pts = [0, 0]; } } continue; }
            let antes = c.b; let pico = mover(k, &mut c.b, &mut c.v, dt);
            if !manda { continue; }
            // (los toques: el que juega y está al lado)
            for (i, id) in c.jug.clone().iter().enumerate() {
                let Some((_, p, pv)) = pos.iter().find(|x| x.0 == *id) else { continue };
                let (pu, pvz) = lm::mundo_a_zona(ZONA, *p); let pie = p[1] - 0.9;
                let (du, dv) = (c.b[0] - pu, c.b[1] - pvz); let d = (du * du + dv * dv).sqrt();
                if d > 1.0 || c.b[2] - pie > 2.2 || t - toques.get(id).copied().unwrap_or(-9.0) < 0.35 { continue; }
                toques.insert(id.clone(), t); let eq = i % 2; c.ult = Some(eq);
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
                    _ => {
                        // (tenis y vóley: por encima de la red a un lugar del otro lado)
                        let lado = if eq == 0 { 1.0 } else { -1.0 }; let s = t.to_bits();
                        let obj = [cu + lado * l / 4.0 * (0.4 + h(s, 5) * 0.9), cv + (h(s, 6) - 0.5) * a * 0.8, r];
                        let tv = if k == 2 { 1.15 } else { 1.6 };
                        c.v = [(obj[0] - c.b[0]) / tv, (obj[1] - c.b[1]) / tv, (obj[2] - c.b[2] + 0.5 * G * tv * tv) / tv];
                    }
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
                c.pts[eq] += n; c.pausa = 2.0; c.v = [0.0; 3];
                if c.pts[eq] >= gana { c.gano = Some(eq); c.pausa = 6.0; }
                let msg = match c.gano { Some(g) => format!("{nom}: ¡ganó el {}!", ["Rojo", "Verde"][g]), None => format!("{nom}: {} {} · Rojo {} – {} Verde", if k == 0 { "¡Gol del" } else { "Punto para el" }, ["Rojo", "Verde"][eq], c.pts[0], c.pts[1]) };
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
                    let m = json!({"k": "cnch", "c": k, "u": c.jug, "p": c.pts, "b": c.b.map(r), "v": c.v.map(r), "pa": r(c.pausa), "g": c.gano.map(|g| g as i64).unwrap_or(-1)}).to_string();
                    self.en_red.red.publicar("a", &m, false); }
            }
        }
    }
    /// lo que llega de la sala del lobby (true: era de las canchas)
    pub(crate) fn can_hecho(&mut self, de: &str, k: &str, d: &Value) -> bool {
        let c = d["c"].as_u64().unwrap_or(0) as usize % 4;
        match k {
            "cnchj" => { if self.can_manda() { self.can_anotar(de, c, d["on"].as_bool().unwrap_or(false)); } }
            "cnch" => {
                if self.can_manda() { return true; }
                let f = |v: &Value| -> [f32; 3] { [v[0].as_f64().unwrap_or(0.0) as f32, v[1].as_f64().unwrap_or(0.0) as f32, v[2].as_f64().unwrap_or(0.0) as f32] };
                let jug: Vec<String> = d["u"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect()).unwrap_or_default();
                let pts = [d["p"][0].as_u64().unwrap_or(0) as u32, d["p"][1].as_u64().unwrap_or(0) as u32];
                let x = &mut self.can.c[c];
                if pts != x.pts && self.can.mia == Some(c) { let g = d["g"].as_i64().unwrap_or(-1);
                    let msg = if g >= 0 { format!("{}: ¡ganó el {}!", CANCHAS[c].0, ["Rojo", "Verde"][g as usize]) } else { format!("{}: Rojo {} – {} Verde", CANCHAS[c].0, pts[0], pts[1]) };
                    self.avisar(msg); }
                let x = &mut self.can.c[c];
                x.jug = jug; x.pts = pts; x.b = f(&d["b"]); x.v = f(&d["v"]); x.pausa = d["pa"].as_f64().unwrap_or(0.0) as f32; x.gano = d["g"].as_i64().filter(|g| *g >= 0).map(|g| g as usize);
                self.can.ult_estado[c] = self.can.t;
                let yo = self.en_red.red.id.clone(); if self.can.mia == Some(c) && !self.can.c[c].jug.contains(&yo) && self.can.t > 1.0 { self.can.mia = None; }
            }
            _ => return false,
        }
        true
    }
    /// las pelotas (tres tubos cruzados: de lejos, una bola) y una sombrita
    pub(super) fn can_items(&self, items: &mut Vec<jxmotor::escena::ItemDin>) {
        if !self.en_lobby() { return; }
        for k in 0..4 { let c = &self.can.c[k]; if c.jug.is_empty() { continue; }
            let r = CANCHAS[k].5 * 1.15; let p = lm::zona_a_mundo(ZONA, c.b[0], c.b[1], c.b[2]);
            let mat = [vista::TUBO_MAT, vista::TUBO_AMBAR, vista::TUBO_AMARILLO, vista::TUBO_AZUL][k];
            vista::tramo([p[0] - r, p[1], p[2]], [p[0] + r, p[1], p[2]], r * 0.75, mat, items);
            vista::tramo([p[0], p[1] - r, p[2]], [p[0], p[1] + r, p[2]], r * 0.75, mat, items);
            vista::tramo([p[0], p[1], p[2] - r], [p[0], p[1], p[2] + r], r * 0.75, mat, items);
        }
    }
    /// el tanteador: si juego, arriba; si miro de cerca, también
    pub(super) fn can_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        if !self.en_lobby() { return; }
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
}
