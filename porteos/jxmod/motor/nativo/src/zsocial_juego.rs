//! La zona Social del lobby (lobby_mapa.rs, `zona_social`): lo que estaba «muy pronto».
//!  · Casa de arte: 8 caballetes. «Pintar» te da el más cercano libre: un lienzo de 16 × 11 en pixel art con 12 colores
//!    (se pinta arrastrando el dedo) que se ve en el caballete para todos. «Competir»: un tema al azar, 2 minutos para
//!    dibujarlo, 25 s para votar el mejor (no el tuyo) y el ganador.
//!  · Música: guitarra (8 acordes), bajo (12 notas), piano (2 octavas) y batería (6 parches). Los sonidos se arman acá
//!    (cuerda pulsada Karplus-Strong, armónicos que se apagan, ruido filtrado) y los escuchan todos, desde donde tocás.
//!  · Los autitos chocones van aparte (autitos_juego.rs).
//! Por la red, con la sala del lobby: «zsp» un píxel, «zsl» el lienzo entero (cada 4 s el dueño), «zsc» la competencia,
//! «zsv» un voto y «zsm» una nota.
use super::*;
use super::lobby_mapa::{self as lm};
use jxjuego::vista;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Arc;

const Z: usize = 2;
/// el lienzo: ancho, alto y el lado de cada píxel en el caballete (m)
pub const LW: usize = 40; pub const LH: usize = 28; const PX: f32 = 0.04;
/// los 60 colores (0 es «sin pintar»)
pub use super::arte_juego::COLORES;
/// los temas de la competencia
const TEMAS: [&str; 16] = ["Árbol de Navidad", "Muñeco de nieve", "Un regalo", "Papá Noel", "Una estrella", "Un reno", "Casa con nieve",
    "Galleta de jengibre", "Tu JBuddy", "Un gato", "Una pizza", "El sol", "Un corazón", "Un auto", "Un pingüino", "Un helado"];
pub const PINTA: f32 = 120.0; const VOTA: f32 = 25.0; const RES: f32 = 8.0;
/// los instrumentos
pub const INSTR: [&str; 4] = ["Guitarra", "Bajo", "Piano", "Batería"];
const ACORDES: [(&str, &[u8]); 8] = [("Do", &[48, 52, 55, 60, 64]), ("Re", &[50, 57, 62, 66]), ("Mi", &[40, 47, 52, 56, 59, 64]), ("Fa", &[41, 48, 53, 57, 60, 65]),
    ("Sol", &[43, 47, 50, 55, 59, 67]), ("La", &[45, 52, 57, 61, 64]), ("Lam", &[45, 52, 57, 60, 64]), ("Mim", &[40, 47, 52, 55, 59, 64])];
const NOTAS: [&str; 12] = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
const PARCHES: [&str; 6] = ["Bombo", "Redoblante", "Hi-hat", "Tom", "Platillo", "Palmas"];
const HZ: u32 = 22050;
/// los efectos del sonido (los escuchan todos igual)
pub const FX: [&str; 6] = ["Limpio", "Eco", "Reverb", "Chorus", "Distorsión", "Lo-fi"];
/// un efecto de verdad sobre el sonido ya armado: eco con repeticiones, reverb de Schroeder (4 peines y 2 pasatodo),
/// chorus (dos voces con el retardo que ondula), distorsión (saturación tanh con su filtro) y lo-fi (menos bits y muestras)
fn efecto_audio(mut v: Vec<f32>, fx: u8) -> Vec<f32> {
    let sr = HZ as f32; let seg = |s: f32| (s * sr) as usize;
    match fx {
        1 => { let d = seg(0.27); v.extend(std::iter::repeat(0.0).take(seg(1.0))); for k in d..v.len() { v[k] += v[k - d] * 0.42; } }
        2 => { v.extend(std::iter::repeat(0.0).take(seg(1.3))); let seco = v.clone(); let mut mojado = vec![0.0f32; v.len()];
            for &(d, g) in [(778usize, 0.8f32), (808, 0.79), (745, 0.81), (711, 0.78)].iter() { let mut b = vec![0.0f32; d]; let mut lp = 0.0f32;
                for k in 0..v.len() { let i = k % d; let y = b[i]; lp = y * 0.6 + lp * 0.4; b[i] = seco[k] + lp * g; mojado[k] += y * 0.25; } }
            for &d in [278usize, 112].iter() { let mut b = vec![0.0f32; d]; for k in 0..v.len() { let i = k % d; let bv = b[i]; let y = -mojado[k] * 0.5 + bv; b[i] = mojado[k] + bv * 0.5; mojado[k] = y; } }
            for k in 0..v.len() { v[k] = seco[k] * 0.8 + mojado[k] * 0.45; } }
        3 => { let seco = v.clone(); let tau = std::f32::consts::TAU;
            for (fase, prof) in [(0.0f32, 1.0f32), (2.1, 0.8)] { for k in 0..v.len() { let t = k as f32 / sr; let r = (0.016 + 0.005 * (tau * 0.8 * t + fase).sin()) * sr * prof; let p = k as f32 - r;
                if p >= 0.0 { let i = p as usize; let fr = p - i as f32; let x = seco[i] * (1.0 - fr) + seco.get(i + 1).copied().unwrap_or(0.0) * fr; v[k] += x * 0.45; } } }
            for x in v.iter_mut() { *x *= 0.75; } }
        4 => { let mut lp = 0.0f32; for x in v.iter_mut() { let y = (*x * 7.0).tanh(); lp += (y - lp) * 0.45; *x = lp * 0.55; } }
        5 => { let mut h = 0.0f32; let mut lp = 0.0f32; for (k, x) in v.iter_mut().enumerate() { if k % 3 == 0 { h = (*x * 16.0).round() / 16.0; } lp += (h - lp) * 0.5; *x = lp; } }
        _ => {}
    }
    let pico = v.iter().fold(0.0f32, |a, x| a.max(x.abs())); if pico > 0.95 { for x in v.iter_mut() { *x *= 0.95 / pico; } }
    let fin = ((0.05 * sr) as usize).min(v.len()); let l = v.len(); for k in 0..fin { v[l - 1 - k] *= k as f32 / fin as f32; }
    v
}
/// un caballete (arte_juego.rs: el lienzo de verdad)
pub use super::arte_juego::Lienzo;
/// la competencia de dibujo
#[derive(Clone, Default)]
pub struct Comp { pub tema: usize, pub t: f32, pub votos: HashMap<String, usize>, pub mi_voto: Option<usize>, pub quien: String, env: f32, gano: Option<usize> }
#[derive(Default)]
pub struct ZonaSocial {
    pub lienzos: Vec<Lienzo>, pub mio: Option<usize>, pub color: u8, pub(super) pintando: bool, pub(super) env_l: f32, pub(super) wh: (f32, f32),
    /// las herramientas de mi caballete (arte_juego.rs)
    pub arte: super::arte_juego::Arte,
    pub comp: Option<Comp>,
    /// música: el panel (None cerrado; Some(None) eligiendo; Some(Some(i)) tocando) y los sonidos ya armados
    pub instr: Option<Option<u8>>, sonidos: HashMap<(u8, u8, u8), Arc<crate::sonido::Pcm>>, pulso: Vec<(f32, f32, f32)>,
    /// el efecto del sonido elegido (FX)
    pub fx: u8,
    pub(super) t: f32,
    prueba: bool,
}

fn hash_id(s: &str) -> usize { s.bytes().fold(7usize, |a, b| a.wrapping_mul(31).wrapping_add(b as usize)) }
pub(super) fn caballete(k: usize) -> (f32, f32) { (62.0 - 12.0 + (k % 4) as f32 * 8.0, 222.0 - 4.0 + (k / 4) as f32 * 9.0) }
fn ruido(s: &mut u32) -> f32 { *s ^= *s << 13; *s ^= *s >> 17; *s ^= *s << 5; (*s as f32 / u32::MAX as f32) * 2.0 - 1.0 }
fn hzm(m: f32) -> f32 { 440.0 * 2f32.powf((m - 69.0) / 12.0) }
/// una cuerda pulsada (Karplus-Strong): `f` Hz, `dur` s, `amort` (cuánto dura), desde la muestra `ini` sumada a `out`
fn cuerda(out: &mut [f32], ini: usize, f: f32, amort: f32, vol: f32, sem: u32) {
    let n = ((HZ as f32 / f).round() as usize).max(2); let mut s = sem | 1; let mut b: Vec<f32> = (0..n).map(|_| ruido(&mut s)).collect();
    for i in 1..n { b[i] = (b[i] + b[i - 1]) * 0.5; } // (un poco más suave el ataque)
    let mut k = 0;
    for i in ini..out.len() { let a = b[k]; let c = b[(k + 1) % n]; out[i] += a * vol; b[k] = (a + c) * 0.5 * amort; k = (k + 1) % n; }
}
/// arma el sonido de un instrumento y una nota (mono, -1..1)
fn sintetizar(i: u8, n: u8) -> Vec<f32> {
    let seg = |s: f32| (s * HZ as f32) as usize; let mut s = 0x9e37_79b9u32 ^ ((i as u32) << 8 | n as u32);
    let mut out;
    match i {
        0 => { // guitarra: el acorde rasgueado (cada cuerda 16 ms después)
            out = vec![0.0f32; seg(2.0)]; let ac = ACORDES[n as usize % 8].1;
            for (k, &m) in ac.iter().enumerate() { cuerda(&mut out, seg(0.016) * k, hzm(m as f32), 0.9975, 0.32, s.wrapping_add(k as u32 * 7919)); }
        }
        1 => { // bajo: una cuerda grave con su octava para que se oiga en el celu
            out = vec![0.0f32; seg(1.6)]; let f = hzm(36.0 + n as f32);
            cuerda(&mut out, 0, f, 0.996, 0.6, s); cuerda(&mut out, 0, f * 2.0, 0.993, 0.25, s ^ 0x55);
            let mut y = 0.0; for x in out.iter_mut() { y += (*x - y) * 0.35; *x = y * 1.4; } // (más redondo)
        }
        2 => { // piano: armónicos que se apagan (los altos antes), un poco desafinados, y el golpe del martillo
            out = vec![0.0f32; seg(1.8)]; let f = hzm(n as f32); let amp = [1.0f32, 0.5, 0.3, 0.2, 0.12, 0.08];
            for (h, a) in amp.iter().enumerate() { let hh = (h + 1) as f32; let fh = f * hh * (1.0 + 0.0004 * hh * hh); if fh > HZ as f32 / 2.2 { break; }
                for (k, x) in out.iter_mut().enumerate() { let t = k as f32 / HZ as f32; *x += a * (std::f32::consts::TAU * fh * t).sin() * (-t * (1.1 + 0.7 * hh) * (f / 440.0).sqrt()).exp(); } }
            for k in 0..seg(0.006) { out[k] += ruido(&mut s) * 0.2 * (1.0 - k as f32 / seg(0.006) as f32); }
            let at = seg(0.003); for k in 0..at { out[k] *= k as f32 / at as f32; }
            for x in out.iter_mut() { *x *= 0.33; }
        }
        3 => { // batería
            let d = [0.5f32, 0.35, 0.14, 0.5, 1.4, 0.4][n as usize % 6]; out = vec![0.0f32; seg(d)];
            let mut fase = 0.0f32; let mut ant = 0.0f32;
            for k in 0..out.len() { let t = k as f32 / HZ as f32; let r = ruido(&mut s); let hp = r - ant; ant = r;
                out[k] = match n % 6 {
                    0 => { fase += (48.0 + 110.0 * (-t * 32.0).exp()) / HZ as f32; (fase * std::f32::consts::TAU).sin() * (-t * 8.0).exp() * 0.95 }
                    1 => { fase += 190.0 / HZ as f32; r * (-t * 17.0).exp() * 0.55 + (fase * std::f32::consts::TAU).sin() * (-t * 26.0).exp() * 0.45 }
                    2 => hp * (-t * 48.0).exp() * 0.5,
                    3 => { fase += (105.0 + 70.0 * (-t * 12.0).exp()) / HZ as f32; (fase * std::f32::consts::TAU).sin() * (-t * 7.0).exp() * 0.85 }
                    4 => hp * (-t * 3.2).exp() * 0.42,
                    _ => { let mut e = 0.0f32; for t0 in [0.0f32, 0.011, 0.023] { if t >= t0 { e += (-(t - t0) * 95.0).exp(); } } hp * (e + (-t * 18.0).exp() * 0.35) * 0.55 }
                }; }
        }
        _ => { // efectos de los autitos: 0 chispa del palo, 1 golpe de goma, 2 campana de largada, 3 chicharra del final
            let d = [0.16f32, 0.38, 1.4, 0.9][n as usize % 4]; out = vec![0.0f32; seg(d)]; let mut fase = 0.0f32; let mut ant = 0.0f32; let tau = std::f32::consts::TAU;
            for k in 0..out.len() { let t = k as f32 / HZ as f32; let r = ruido(&mut s); let hp = r - ant; ant = r;
                out[k] = match n % 4 {
                    0 => { let g = if (t * 150.0 + (t * 37.0).sin()).fract() < 0.5 { 1.0 } else { 0.12 }; hp * g * (-t * 24.0).exp() * 0.9 + (tau * 3100.0 * t).sin() * (-t * 60.0).exp() * 0.2 }
                    1 => { fase += (58.0 + 150.0 * (-t * 20.0).exp()) / HZ as f32; (fase * tau).sin() * (-t * 10.0).exp() * 0.95 + r * (-t * 45.0).exp() * 0.4 + (tau * 190.0 * t).sin() * (-t * 14.0).exp() * (t * 60.0).sin().abs() * 0.25 }
                    2 => [(1.0f32, 1.0f32, 1.3f32), (2.76, 0.5, 2.4), (5.4, 0.28, 3.8)].iter().map(|&(m, a, dd)| a * (tau * 880.0 * m * t).sin() * (-t * dd).exp()).sum::<f32>() * 0.4,
                    _ => { let q = if (t * 140.0).fract() < 0.5 { 1.0 } else { -1.0 }; let env = (t * 30.0).min(1.0) * (1.0 - (t / 0.9).powi(4)).max(0.0); (q * 0.6 + (tau * 280.0 * t).sin() * 0.3) * env * 0.45 }
                }; }
        }
    }
    // (que no corte de golpe al final)
    let fin = seg(0.05).min(out.len()); let l = out.len(); for k in 0..fin { out[l - 1 - k] *= k as f32 / fin as f32; }
    out
}

impl Juego {
    fn zs_ok(&self) -> bool { self.en_lobby() }
    /// (para las fotos de prueba) abrir el panel de un instrumento
    pub fn zs_probar_instr(&mut self, i: u8) { if i >= 9 { self.zs_lienzos(); self.zs.mio = Some(0); self.zs.instr = None; } else { self.zs.instr = Some(Some(i)); } }
    fn zs_lienzos(&mut self) { if self.zs.lienzos.len() != 8 { self.zs.lienzos = (0..8).map(|_| Lienzo::default()).collect(); } if self.zs.color == 0 { self.zs.color = 1; } }
    pub(super) fn zs_publicar(&mut self, d: Value) { if self.en_red.en_sala() { self.en_red.red.publicar("a", &d.to_string(), false); } }
    fn zs_yo(&self) -> String { self.en_red.red.id.clone() }

    // —— entrar a cada cosa (lobby_usar) ——
    pub(crate) fn zs_arte(&mut self) {
        self.zs_lienzos(); self.son_nav("clic", Some("clic"));
        if self.zs.mio.is_some() { return; }
        let (u, v) = lm::mundo_a_zona(Z, self.jug.pos); let yo = self.zs_yo(); let t = self.zs.t;
        let libre = (0..8).filter(|&k| { let l = &self.zs.lienzos[k]; l.dueno.is_empty() || l.dueno == yo || t - l.visto > 8.0 })
            .min_by(|&a, &b| { let d = |k: usize| { let (cu, cv) = caballete(k); (cu - u).powi(2) + (cv - v).powi(2) }; d(a).partial_cmp(&d(b)).unwrap_or(std::cmp::Ordering::Equal) });
        let Some(k) = libre else { self.avisar("Los 8 caballetes están ocupados: esperá un ratito".into()); return };
        let l = &mut self.zs.lienzos[k]; l.dueno = yo; l.visto = t; self.zs.mio = Some(k); self.zs.env_l = 0.0;
        self.avisar(format!("Caballete {}: pintá arrastrando el dedo · «Competir» arranca un desafío", k + 1));
    }
    pub(crate) fn zs_musica(&mut self) { self.son_nav("clic", Some("clic")); self.zs.instr = Some(None); }
    /// cada cuadro
    pub(super) fn zs_paso(&mut self, dt: f32) {
        if !self.zs_ok() {
            self.zs.mio = None; self.zs.instr = None; self.zs.comp = None; return;
        }
        self.zs_lienzos(); let dt = dt.clamp(0.0, 0.05); self.zs.t += dt; let t = self.zs.t; let yo = self.zs_yo();
        self.zs.pulso.retain(|p| t - p.2 < 1.2);
        // —— el arte: mi caballete (lejos: lo suelto), mandarlo cada 4 s ——
        if let Some(k) = self.zs.mio {
            let (u, v) = lm::mundo_a_zona(Z, self.jug.pos); let (cu, cv) = caballete(k);
            if (u - cu).powi(2) + (v - cv).powi(2) > 14.0 * 14.0 && !self.zs.prueba { self.zs.mio = None; self.zs.pintando = false; self.avisar("Dejaste el caballete (tu dibujo queda)".into()); }
            else { self.zs.lienzos[k].visto = t; self.zs.lienzos[k].dueno = yo.clone(); }
        }
        self.arte_paso(dt);
        // —— la competencia ——
        if let Some((antes, ahora, mando)) = self.zs.comp.as_mut().map(|c| { let a = c.t; c.t += dt; let mut m = None;
            if c.quien == yo && c.t < PINTA + VOTA { c.env -= dt; if c.env <= 0.0 { c.env = 5.0; m = Some(json!({"k": "zsc", "tema": c.tema, "t": c.t})); } } (a, c.t, m) }) {
            if let Some(d) = mando { self.zs_publicar(d); }
            if antes < PINTA && ahora >= PINTA { self.avisar("¡Tiempo! Ahora votá el mejor dibujo (tocá su número)".into()); }
            if antes < PINTA + VOTA && ahora >= PINTA + VOTA {
                let mut n = [0u32; 8]; if let Some(c) = &self.zs.comp { for &e in c.votos.values() { if e < 8 { n[e] += 1; } } }
                let g = (0..8).filter(|&e| n[e] > 0).max_by_key(|&e| (n[e], 8 - e)); if let Some(c) = self.zs.comp.as_mut() { c.gano = g; }
                let tx = match g { Some(e) => { let d = self.zs.lienzos[e].dueno.clone(); let nom = if d == yo { "¡Vos!".to_string() } else { self.en_red.red.remoto(&d).map(|r| r.nombre.clone()).unwrap_or_else(|| format!("Caballete {}", e + 1)) }; format!("Ganó {nom} con el caballete {}", e + 1) } None => "Nadie votó: empate".into() };
                self.avisar(tx);
            }
            if ahora > PINTA + VOTA + RES { self.zs.comp = None; }
        }
    }

    /// lo que llega de la sala del lobby
    pub(crate) fn zs_hecho(&mut self, de: &str, k: &str, d: &Value) {
        self.zs_lienzos(); let t = self.zs.t; let yo = self.zs_yo();
        match k {
            "zst" | "zsb" | "zsl" => { let e = d["e"].as_u64().unwrap_or(99) as usize; if e >= 8 { return; }
                if self.zs.mio == Some(e) { if de < yo.as_str() { self.zs.mio = None; self.zs.pintando = false; self.avisar("Otro jugador ya estaba en ese caballete".into()); } else { return; } }
                { let l = &mut self.zs.lienzos[e]; l.dueno = de.to_string(); l.visto = t; } self.arte_hecho(k, d); }
            "zsc" => { let tema = d["tema"].as_u64().unwrap_or(0) as usize % TEMAS.len(); let tt = d["t"].as_f64().unwrap_or(0.0) as f32;
                if self.zs.comp.is_none() { self.zs.comp = Some(Comp { tema, t: tt, quien: de.to_string(), ..Default::default() }); if tt < 1.0 { self.avisar(format!("¡Competencia de dibujo! Tema: {}", TEMAS[tema])); } } }
            "zsv" => { let e = d["e"].as_u64().unwrap_or(99) as usize; if let Some(c) = self.zs.comp.as_mut() { if e < 8 && c.t >= PINTA && c.t < PINTA + VOTA { c.votos.insert(de.to_string(), e); } } }
            "zsm" => { let (i, n) = (d["i"].as_u64().unwrap_or(9) as u8, d["n"].as_u64().unwrap_or(0) as u8); if i > 3 { return; }
                let p = d["p"].as_array().map(|a| [0, 1, 2].map(|k| a.get(k).and_then(|x| x.as_f64()).unwrap_or(0.0) as f32)); let f = d["f"].as_u64().unwrap_or(0) as u8; self.zs_sonar_fx(i, n, f, p, 1.3); }
            _ => {}
        }
    }

    /// que suene una nota (la mía sin lugar; la de otro, desde donde la tocó)
    pub(crate) fn zs_sonar(&mut self, i: u8, n: u8, donde: Option<[f32; 3]>, vol: f32) { self.zs_sonar_fx(i, n, 0, donde, vol) }
    fn zs_sonar_fx(&mut self, i: u8, n: u8, fx: u8, donde: Option<[f32; 3]>, vol: f32) {
        let fx = if i > 3 { 0 } else { fx % FX.len() as u8 };
        let p = self.zs.sonidos.entry((i, n, fx)).or_insert_with(|| { let v = efecto_audio(sintetizar(i, n), fx); Arc::new(crate::sonido::Pcm { rate: HZ, ch: 1, datos: v.iter().map(|x| (x.clamp(-1.0, 1.0) * 32767.0) as i16).collect() }) }).clone();
        self.sonido.tocar_pcm(p, vol, donde);
    }
    fn zs_tocar(&mut self, i: u8, n: u8) {
        let fx = self.zs.fx; self.zs_sonar_fx(i, n, fx, None, 0.9); let p = self.jug.pos; let t = self.zs.t; self.zs.pulso.push((i as f32, n as f32, t));
        self.zs_publicar(json!({"k": "zsm", "i": i, "n": n, "f": fx, "p": [p[0], p[1], p[2]]}));
    }

    /// (para las fotos de prueba) dibujos en los caballetes, el panel abierto o el autito andando
    pub fn zs_prueba(&mut self, modo: &str) {
        self.zs_lienzos();
        self.arte_prueba();
        self.zs.prueba = true;
        match modo {
            "arte" => { self.zs.mio = Some(0); self.zs.color = 17; self.zs.arte.dedo = Some((self.zs.wh.0.max(1280.0) * 0.45, 330.0)); self.zs.arte.arrastre = 5; self.zs.comp = Some(Comp { tema: 0, t: 31.0, ..Default::default() }); }
            "efectos" => { self.zs.mio = Some(1); self.zs.arte.pin = 2; self.zs.arte.sim = true; self.zs.arte.hsv = [0.55, 0.8, 0.95]; self.zs.arte.paleta = 2; }
            "votar" => { self.zs.mio = Some(1); self.zs.comp = Some(Comp { tema: 0, t: PINTA + 6.0, mi_voto: Some(2), ..Default::default() }); }
            "piano" => { self.zs.instr = Some(Some(2)); self.zs.pulso.push((2.0, 64.0, self.zs.t)); }
            "guitarra" => { self.zs.instr = Some(Some(0)); }
            "bateria" => { self.zs.instr = Some(Some(3)); }
            "instrumentos" => { self.zs.instr = Some(None); }
            _ => {}
        }
    }
    /// (para las fotos de prueba) el sonido armado de un instrumento
    pub fn zs_muestras(i: u8, n: u8) -> Vec<f32> { sintetizar(i, n) }

    // —— lo que se dibuja ——
    /// (los caballetes ahora son pantallas con la textura del lienzo: arte_juego.rs)
    pub(super) fn zs_items(&self, _items: &mut Vec<jxmotor::escena::ItemDin>) {}

    // —— el HUD y los toques ——
    /// los botones de abajo de un panel: n botones centrados
    fn zs_botones(wf: f32, hf: f32, n: usize, y: f32) -> Vec<[f32; 4]> { let h = (hf * 0.075).max(40.0); let w = (wf * 0.8 / n as f32).min(h * 3.6); let g = w * 0.08; let x0 = (wf - (w * n as f32 + g * (n as f32 - 1.0))) / 2.0;
        (0..n).map(|k| [x0 + k as f32 * (w + g), y, w, h]).collect() }
    fn zs_teclas(&self, wf: f32, hf: f32) -> Vec<([f32; 4], u8, String, bool)> {
        // (cada tecla: dónde, la nota, el nombre y si es negra)
        let Some(Some(i)) = self.zs.instr else { return vec![] };
        let (x0, y0, w, h) = (wf * 0.08, hf * 0.455, wf * 0.84, hf * 0.39);
        match i {
            0 => { let (x0, w) = (x0 + w * 0.22, w * 0.78); (0..8).map(|k| { let (c, f) = (k % 4, k / 4); ([x0 + c as f32 * w / 4.0 + 4.0, y0 + f as f32 * h / 2.0 + 4.0, w / 4.0 - 8.0, h / 2.0 - 8.0], k as u8, ACORDES[k].0.to_string(), false) }).collect() }
            1 => { let (x0, w) = (x0 + w * 0.22, w * 0.78); (0..12).map(|k| { let (c, f) = (k % 6, k / 6); ([x0 + c as f32 * w / 6.0 + 4.0, y0 + f as f32 * h / 2.0 + 4.0, w / 6.0 - 8.0, h / 2.0 - 8.0], k as u8, NOTAS[k].to_string(), false) }).collect() }
            2 => { let blancas = [0u8, 2, 4, 5, 7, 9, 11]; let kw = w / 14.0; let mut v = vec![];
                for o in 0..2 { for (b, &s) in blancas.iter().enumerate() { let x = x0 + (o * 7 + b) as f32 * kw; v.push(([x + 1.5, y0, kw - 3.0, h], 60 + o as u8 * 12 + s, if s == 0 { format!("Do{}", 4 + o) } else { String::new() }, false)); } }
                for o in 0..2 { for (b, s) in [(0usize, 1u8), (1, 3), (3, 6), (4, 8), (5, 10)] { let x = x0 + (o * 7 + b) as f32 * kw + kw * 0.68; v.push(([x, y0, kw * 0.64, h * 0.6], 60 + o as u8 * 12 + s, String::new(), true)); } }
                v }
            _ => (0..6).map(|k| { let (c, f) = (k % 3, k / 3); ([x0 + c as f32 * w / 3.0 + 6.0, y0 + f as f32 * h / 2.0 + 6.0, w / 3.0 - 12.0, h / 2.0 - 12.0], k as u8, PARCHES[k].to_string(), false) }).collect(),
        }
    }
    pub(super) fn zs_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        if !self.zs_ok() { return false; }
        self.zs.wh = (w, h); let dentro = |r: &[f32; 4]| x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
        // —— la música ——
        if let Some(sel) = self.zs.instr {
            let bs = Self::zs_botones(w, h, 2, h * 0.88);
            if dentro(&bs[1]) { self.zs.instr = None; self.son_nav("clic", Some("clic")); return true; }
            if dentro(&bs[0]) { self.zs.instr = Some(None); self.son_nav("clic", Some("clic")); return true; }
            match sel {
                None => { for (k, r) in Self::zs_botones(w, h, 4, h * 0.45).iter().enumerate() { if dentro(r) { self.zs.instr = Some(Some(k as u8)); self.son_nav("clic", Some("clic")); return true; } } }
                Some(i) => { let t = self.zs_teclas(w, h);
                    if let Some(f) = Self::zs_geo_fx(w, h).iter().position(|r| dentro(r)) { self.zs.fx = f as u8; self.son_nav("clic", Some("clic")); let p = self.jug.pos; let _ = p; return true; }
                    // (las negras del piano van arriba de las blancas: se miran primero)
                    if let Some((_, n, _, _)) = t.iter().filter(|k| k.3).chain(t.iter().filter(|k| !k.3)).find(|k| dentro(&k.0)) { let n = *n; self.zs_tocar(i, n); return true; } }
            }
            return y > h * 0.3; // (el panel tapa la mitad de abajo)
        }
        // —— el lienzo ——
        if let Some(k) = self.zs.mio {
            if self.arte_toque(k, x, y, w, h) { return true; }
            let comp = self.zs.comp.clone();
            let votando = comp.as_ref().map(|c| c.t >= PINTA && c.t < PINTA + VOTA).unwrap_or(false);
            let bs = self.arte_abajo(w, h).unwrap_or_default();
            if bs.len() == 2 && dentro(&bs[0]) { self.son_nav("clic", Some("clic"));
                if comp.is_none() { let tema = (self.azar() * TEMAS.len() as f32) as usize % TEMAS.len(); let yo = self.zs_yo(); self.zs.comp = Some(Comp { tema, quien: yo, ..Default::default() }); self.zs_publicar(json!({"k": "zsc", "tema": tema, "t": 0.0})); self.avisar(format!("¡Competencia! Tema: {} · 2 minutos", TEMAS[tema])); }
                else { self.avisar("Ya hay una competencia en marcha".into()); }
                return true; }
            if bs.len() == 2 && dentro(&bs[1]) { self.zs.mio = None; self.zs.pintando = false; self.son_nav("clic", Some("clic")); return true; }
            // (votar: los números de los caballetes, arriba)
            if votando { for (e, r) in self.zs_geo_votos(w, h).iter().enumerate() { if dentro(r) {
                if self.zs.mio == Some(e) { self.avisar("No podés votarte a vos".into()); } else if self.zs.lienzos[e].vacio { self.avisar("Ese caballete está vacío".into()); }
                else { let yo = self.zs_yo(); if let Some(c) = self.zs.comp.as_mut() { c.mi_voto = Some(e); c.votos.insert(yo, e); } self.zs_publicar(json!({"k": "zsv", "e": e})); self.avisar(format!("Votaste el caballete {}", e + 1)); }
                return true; } } }
            return true;
        }
        false
    }
    /// los botones de los efectos del sonido
    fn zs_geo_fx(wf: f32, hf: f32) -> Vec<[f32; 4]> { let h = hf * 0.045; let w = (wf * 0.8 / 6.0).min(h * 4.4); let g = w * 0.08; let x0 = (wf - (w * 6.0 + g * 5.0)) / 2.0; (0..6).map(|k| [x0 + k as f32 * (w + g), hf * 0.372, w, h]).collect() }
    /// el instrumento decorado: el piano laqueado con su paño rojo, el diapasón con trastes y cuerdas que vibran, la batería
    /// con parches y platillos dorados; lo tocado se hunde y brilla, sale una onda y suben notitas
    fn zs_hud_instr(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, i: u8) {
        let tk = self.zs_teclas(wf, hf); let ahora = self.zs.t; let bl = [1.0, 1.0, 1.0, 1.0]; let oro = [1.0, 0.85, 0.3, 1.0];
        let edad = |n: u8| self.zs.pulso.iter().filter(|p| p.0 as u8 == i && p.1 as u8 == n).map(|p| ahora - p.2).fold(9.0f32, f32::min);
        let (x0, y0, w, h) = (wf * 0.08, hf * 0.455, wf * 0.84, hf * 0.39);
        // (los efectos del sonido)
        for (k, r) in Self::zs_geo_fx(wf, hf).iter().enumerate() { let on = self.zs.fx == k as u8; l.caja(u, r[0], r[1], r[2], r[3], r[3] * 0.5, if on { oro } else { [0.04, 0.12, 0.3, 0.85] });
            let t = r[3] * 0.5; let s = FX[k]; l.texto(u, r[0] + (r[2] - l.ancho(t, s)) / 2.0, r[1] + (r[3] - t) / 2.0 - t * 0.1, t, if on { [0.15, 0.08, 0.0, 1.0] } else { bl }, s); }
        match i {
            2 => { // (el piano: caja laqueada negra con brillo y filete dorado, la marca, el paño rojo; teclas con degradé, labio y sombra;
                   // las negras con bisel; los nombres de las notas abajo; lo tocado se hunde y se ilumina)
                let (cx0, cy0, cw, ch) = (x0 - 16.0, y0 - 22.0, w + 32.0, h + 34.0);
                l.caja(u, cx0 + 5.0, cy0 + 7.0, cw, ch, 16.0, [0.0, 0.0, 0.0, 0.45]); l.caja(u, cx0, cy0, cw, ch, 16.0, [0.02, 0.02, 0.03, 1.0]);
                l.rect4(u, cx0 + 10.0, cy0 + 3.0, cw - 20.0, 12.0, [[1.0, 1.0, 1.0, 0.22], [1.0, 1.0, 1.0, 0.22], [1.0, 1.0, 1.0, 0.0], [1.0, 1.0, 1.0, 0.0]]);
                l.rect(u, cx0 + 8.0, cy0 + 13.5, cw - 16.0, 1.5, [0.95, 0.78, 0.35, 0.95]);
                let tm = 11.0f32; let mk = "JXM"; l.texto(u, cx0 + (cw - l.ancho(tm, mk)) / 2.0, cy0 + 1.5, tm, [0.98, 0.82, 0.4, 1.0], mk);
                l.rect4(u, x0, y0 - 7.0, w, 7.0, [[0.7, 0.06, 0.1, 1.0], [0.7, 0.06, 0.1, 1.0], [0.45, 0.02, 0.05, 1.0], [0.45, 0.02, 0.05, 1.0]]);
                let nombres = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"]; let mut nb = 0usize;
                for (r, n, s, negra) in tk.iter().filter(|k| !k.3).chain(tk.iter().filter(|k| k.3)) { let e = edad(*n); let p = e < 0.25; let hund = if p { 3.0 * (1.0 - e / 0.25) } else { 0.0 };
                    if *negra {
                        l.caja(u, r[0] + 3.0, r[1] + 2.0, r[2], r[3] + 3.0, r[2] * 0.18, [0.0, 0.0, 0.0, 0.35]);
                        let (a, b) = if p { ([0.35, 0.65, 1.0, 1.0], [0.15, 0.35, 0.85, 1.0]) } else { ([0.2, 0.2, 0.24, 1.0], [0.02, 0.02, 0.03, 1.0]) };
                        l.rect4(u, r[0], r[1] + hund, r[2], r[3], [a, a, b, b]); l.rect(u, r[0] + r[2] * 0.12, r[1] + hund + r[3] * 0.82, r[2] * 0.76, r[3] * 0.12, [1.0, 1.0, 1.0, 0.16]);
                        l.rect(u, r[0] + r[2] * 0.15, r[1] + hund, r[2] * 0.12, r[3] * 0.78, [1.0, 1.0, 1.0, 0.08]); }
                    else {
                        let (a, b) = if p { ([0.8, 0.9, 1.0, 1.0], [0.55, 0.75, 1.0, 1.0]) } else { ([0.86, 0.86, 0.84, 1.0], [1.0, 1.0, 0.97, 1.0]) };
                        l.rect4(u, r[0], r[1] + hund, r[2], r[3] - 6.0, [a, a, b, b]); l.caja(u, r[0], r[1] + hund + r[3] - 10.0, r[2], 10.0, 4.0, if p { [0.5, 0.7, 1.0, 1.0] } else { [0.8, 0.79, 0.74, 1.0] });
                        l.rect(u, r[0] + r[2] - 1.5, r[1] + hund, 1.5, r[3] - 6.0, [0.0, 0.0, 0.0, 0.18]);
                        let t = (r[3] * 0.075).min(r[2] * 0.34); let nom = if s.is_empty() { nombres[nb % 7].to_string() } else { s.clone() }; nb += 1;
                        l.texto(u, r[0] + (r[2] - l.ancho(t, &nom)) / 2.0, r[1] + hund + r[3] - t * 2.6, t, if s.is_empty() { [0.45, 0.45, 0.52, 1.0] } else { [0.75, 0.1, 0.15, 1.0] }, &nom);
                        if p { l.disco(u, r[0] + r[2] / 2.0, r[1] + r[3] * 0.55, r[2] * 0.9, [0.5, 0.75, 1.0, 0.25 * (1.0 - e / 0.25)]); } } }
                l.rect4(u, x0, y0, w, 10.0, [[0.0, 0.0, 0.0, 0.35], [0.0, 0.0, 0.0, 0.35], [0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.0]]); }
            0 | 1 => { // (la guitarra —o el bajo— entera: el cuerpo de madera a la izquierda con su brillo, la boca y la roseta —o las
                       // pastillas—, el puente; el diapasón con trastes y marcas, la cejilla y las clavijas a la derecha; las cuerdas de
                       // punta a punta que vibran al tocar; los acordes en púas con su diagrama)
                let (bx, bw) = (x0 + w * 0.22, w * 0.78); let (r1, r2) = (h * 0.5, h * 0.4); let (cx, cy) = (x0 + r1 * 0.85, y0 + h / 2.0);
                let (mad, mad2, borde) = if i == 0 { ([0.84, 0.56, 0.26, 1.0], [1.0, 0.82, 0.52, 0.5], [0.32, 0.14, 0.05, 1.0]) } else { ([0.1, 0.28, 0.72, 1.0], [0.45, 0.65, 1.0, 0.45], [0.04, 0.06, 0.18, 1.0]) };
                l.disco(u, cx + 6.0, cy + 9.0, r1, [0.0, 0.0, 0.0, 0.35]); l.disco(u, cx + r1 * 0.75 + 6.0, cy + 9.0, r2, [0.0, 0.0, 0.0, 0.35]);
                l.disco(u, cx, cy, r1 + 4.0, borde); l.disco(u, cx + r1 * 0.75, cy, r2 + 4.0, borde); l.disco(u, cx, cy, r1, mad); l.disco(u, cx + r1 * 0.75, cy, r2, mad);
                l.disco(u, cx - r1 * 0.2, cy - r1 * 0.3, r1 * 0.55, mad2); l.disco(u, cx + r1 * 0.8, cy - r2 * 0.35, r2 * 0.4, mad2);
                if i == 0 { let hx = cx + r1 * 0.38; l.disco(u, hx, cy, h * 0.17, [0.95, 0.8, 0.35, 1.0]); l.anillo(u, hx, cy, h * 0.155, [0.4, 0.2, 0.05, 1.0]); l.disco(u, hx, cy, h * 0.135, [0.07, 0.04, 0.02, 1.0]); }
                else { for k in 0..2 { l.caja(u, cx + r1 * (0.05 + k as f32 * 0.32), cy - h * 0.3, h * 0.09, h * 0.6, 4.0, [0.04, 0.04, 0.06, 1.0]); } }
                let pu = cx - r1 * 0.48; l.caja(u, pu - h * 0.05, cy - h * 0.34, h * 0.1, h * 0.68, 5.0, [0.18, 0.08, 0.03, 1.0]);
                l.caja(u, bx - 10.0, y0 - 10.0, bw + 20.0, h + 20.0, 12.0, [0.2, 0.1, 0.05, 1.0]); l.rect4(u, bx - 10.0, y0 - 10.0, bw + 20.0, 10.0, [[1.0, 1.0, 1.0, 0.12], [1.0, 1.0, 1.0, 0.12], [1.0, 1.0, 1.0, 0.0], [1.0, 1.0, 1.0, 0.0]]);
                let col = if i == 0 { 4 } else { 6 }; for k in 1..col { l.rect(u, bx + bw * k as f32 / col as f32 - 2.0, y0 - 8.0, 4.0, h + 16.0, [0.82, 0.82, 0.86, 1.0]); }
                for k in 0..col { l.disco(u, bx + bw * (k as f32 + 0.5) / col as f32, y0 + h / 2.0, 6.0, [0.95, 0.93, 0.85, 0.6]); }
                l.rect(u, bx + bw + 4.0, y0 - 10.0, 8.0, h + 20.0, [0.94, 0.9, 0.8, 1.0]);
                let nc = if i == 0 { 6 } else { 4 };
                for c in 0..nc { let yc = y0 + h * (c as f32 + 0.5) / nc as f32; l.disco(u, bx + bw + 24.0, yc, 7.0, [0.85, 0.85, 0.9, 1.0]); l.disco(u, bx + bw + 24.0, yc, 3.5, [0.5, 0.5, 0.55, 1.0]); }
                let ult = self.zs.pulso.iter().filter(|p| p.0 as u8 == i).map(|p| ahora - p.2).fold(9.0f32, f32::min); let amp = if ult < 0.8 { 5.0 * (1.0 - ult / 0.8) } else { 0.0 };
                for c in 0..nc { let yc = y0 + h * (c as f32 + 0.5) / nc as f32; let g = 1.5 + c as f32 * 0.5; let n = 48; let (sx, sw) = (pu, bx + bw + 8.0 - pu);
                    let yb = cy + (yc - cy) * 0.55;
                    for s in 0..n { let t = s as f32 / n as f32; let xa = sx + sw * t; let off = (s as f32 * 0.9 + ahora * 70.0 + c as f32).sin() * amp * (std::f32::consts::PI * t).sin();
                        let yy = if xa < bx { yb + (yc - yb) * ((xa - sx) / (bx - sx)).clamp(0.0, 1.0) } else { yc };
                        l.rect(u, xa, yy + off - g / 2.0, sw / n as f32 + 1.0, g, [0.9, 0.86, 0.74, 0.95]); } }
                let dedos: [[i8; 6]; 8] = [[-1, 3, 2, 0, 1, 0], [-1, -1, 0, 2, 3, 2], [0, 2, 2, 1, 0, 0], [1, 3, 3, 2, 1, 1], [3, 2, 0, 0, 0, 3], [-1, 0, 2, 2, 2, 0], [-1, 0, 2, 2, 1, 0], [0, 2, 2, 0, 0, 0]];
                for (r0, n, s, _) in &tk { let e = edad(*n); let p = e < 0.25; let c = if p { oro } else if i == 0 { [0.93, 0.5, 0.12, 0.96] } else { [0.18, 0.45, 0.85, 0.96] };
                    let r = [r0[0] + r0[2] * 0.08, r0[1] + r0[3] * 0.14, r0[2] * 0.84, r0[3] * 0.72];
                    l.caja(u, r[0] + 3.0, r[1] + 4.0, r[2], r[3], r[3] * 0.42, [0.0, 0.0, 0.0, 0.38]); l.caja(u, r[0], r[1], r[2], r[3], r[3] * 0.42, c);
                    l.caja(u, r[0] + r[2] * 0.06, r[1] + r[3] * 0.08, r[2] * 0.88, r[3] * 0.36, r[3] * 0.2, [1.0, 1.0, 1.0, 0.24]);
                    if i == 0 { let d = dedos[*n as usize % 8]; let (dx, dy, dw, dh) = (r[0] + r[2] * 0.6, r[1] + r[3] * 0.16, r[2] * 0.3, r[3] * 0.68);
                        l.rect(u, dx, dy, dw, 2.5, [1.0, 1.0, 1.0, 0.95]); for f in 1..4 { l.rect(u, dx, dy + dh * f as f32 / 3.0, dw, 1.0, [1.0, 1.0, 1.0, 0.6]); }
                        for k in 0..6 { let x = dx + dw * k as f32 / 5.0; l.rect(u, x - 0.6, dy, 1.2, dh, [1.0, 1.0, 1.0, 0.75]);
                            match d[k] { -1 => { l.texto(u, x - dh * 0.07, dy - dh * 0.24, dh * 0.18, [1.0, 1.0, 1.0, 0.8], "x"); } 0 => l.anillo(u, x, dy - dh * 0.1, dh * 0.065, [1.0, 1.0, 1.0, 0.9]),
                                f => l.disco(u, x, dy + dh * (f as f32 - 0.5) / 3.0, dh * 0.085, [0.12, 0.06, 0.02, 1.0]) }; } }
                    let t = (r[3] * 0.32).min(r[2] * if i == 0 { 0.2 } else { 0.3 }); let xc = if i == 0 { r[0] + r[2] * 0.3 } else { r[0] + r[2] / 2.0 };
                    adornos::titulo(l, u, xc, r[1] + (r[3] - t) / 2.0, t, bl, s); } }
            _ => { // (la batería: tambores con aro de metal y parche; hi-hat y platillo dorados con surcos)
                l.caja(u, x0 - 10.0, y0 - 10.0, w + 20.0, h + 20.0, 14.0, [0.08, 0.06, 0.12, 0.9]);
                for (r, n, s, _) in &tk { let e = edad(*n); let (cx, cy) = (r[0] + r[2] / 2.0, r[1] + r[3] / 2.0); let k = if e < 0.15 { 1.0 + 0.08 * (1.0 - e / 0.15) } else { 1.0 }; let rad = r[2].min(r[3]) * 0.47 * k;
                    let dorado = *n == 2 || *n == 4;
                    l.disco(u, cx + 4.0, cy + 6.0, rad, [0.0, 0.0, 0.0, 0.4]);
                    if dorado { l.disco(u, cx, cy, rad, [0.78, 0.58, 0.16, 1.0]); for a in 1..5 { l.anillo(u, cx, cy, rad * a as f32 / 5.0, [1.0, 0.85, 0.4, 0.5]); } l.disco(u, cx, cy, rad * 0.12, [0.45, 0.32, 0.1, 1.0]); }
                    else { l.disco(u, cx, cy, rad, [0.72, 0.74, 0.8, 1.0]); l.disco(u, cx, cy, rad * 0.88, if *n == 5 { [0.95, 0.55, 0.2, 1.0] } else { [0.96, 0.93, 0.86, 1.0] }); l.disco(u, cx - rad * 0.3, cy - rad * 0.3, rad * 0.25, [1.0, 1.0, 1.0, 0.35]); }
                    if e < 0.5 { l.anillo(u, cx, cy, rad * (1.0 + e * 1.4), [1.0, 1.0, 1.0, 0.6 * (1.0 - e / 0.5)]); }
                    let t = rad * 0.26; adornos::titulo(l, u, cx, cy + rad * 0.98, t, bl, s); } }
        }
        // (las notitas que suben de lo tocado)
        for p in self.zs.pulso.iter().filter(|p| p.0 as u8 == i) { let e = ahora - p.2; if e > 1.0 { continue; } let Some(r) = tk.iter().find(|k| k.1 == p.1 as u8).map(|k| k.0) else { continue };
            let a = 1.0 - e; let (x, y) = (r[0] + r[2] / 2.0 + (e * 7.0 + p.1).sin() * 12.0, r[1] - e * hf * 0.16); let s = hf * 0.018;
            let c = [[1.0, 0.6, 0.2], [0.4, 0.7, 1.0], [1.0, 0.9, 0.4], [1.0, 0.4, 0.6]][i as usize % 4];
            l.disco(u, x, y, s, [c[0], c[1], c[2], a]); l.rect(u, x + s * 0.7, y - s * 2.6, s * 0.3, s * 2.6, [c[0], c[1], c[2], a]); l.rect(u, x + s * 0.7, y - s * 2.6, s * 1.2, s * 0.35, [c[0], c[1], c[2], a]); }
    }
    fn zs_geo_votos(&self, wf: f32, hf: f32) -> Vec<[f32; 4]> { let s = (hf * 0.05).max(30.0); let g = s * 0.2; let x0 = (wf - (s * 8.0 + g * 7.0)) / 2.0; (0..8).map(|k| [x0 + k as f32 * (s + g), hf * 0.012, s, s]).collect() }
    /// arrastrar el dedo pintando
    pub(super) fn zs_mueve(&mut self, x: f32, y: f32) -> bool { if let (true, Some(k)) = (self.zs.pintando, self.zs.mio) { self.arte_mueve(k, x, y) } else { false } }
    pub(super) fn zs_suelta(&mut self) { self.zs.pintando = false; self.arte_suelta(); }
    /// ¿se ve el botón? (pintando o tocando: sin saltar ni agacharse; en el autito, sólo la palanca y la cámara)
    pub(crate) fn zs_boton(&self, b: Boton) -> Option<bool> {
        if !self.zs_ok() { return None; }
        if self.zs.mio.is_some() || self.zs.instr.is_some() { return match b { Boton::Saltar | Boton::Agachar | Boton::Usar => Some(false), _ => None }; }
        None
    }
    pub(super) fn zs_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        if !self.zs_ok() { return; }
        let bl = [1.0, 1.0, 1.0, 1.0]; let fondo = [0.03, 0.14, 0.3, 0.72]; let oro = [1.0, 0.85, 0.3, 1.0]; let verde = [0.2, 0.7, 0.3, 0.92];
        let boton = |u: &mut Vec<f32>, r: [f32; 4], s: &str, c: [f32; 4]| adornos::boton(l, u, r, s, c);
        // —— la música ——
        if let Some(sel) = self.zs.instr {
            adornos::cartel(l, u, wf * 0.04, hf * 0.31, wf * 0.92, hf * 0.67, self.zs.t, [0.07, 0.24, 0.5], 1.0);
            let tit = match sel { None => "Sala de música: elegí un instrumento".to_string(), Some(i) => format!("{} · lo escuchan todos los que estén cerca", INSTR[i as usize]) };
            let t = hf * 0.035; adornos::titulo(l, u, wf / 2.0, hf * 0.335, t, bl, &tit);
            match sel {
                None => for (k, r) in Self::zs_botones(wf, hf, 4, hf * 0.45).iter().enumerate() { boton(u, *r, INSTR[k], [[0.75, 0.35, 0.15, 0.95], [0.3, 0.3, 0.75, 0.95], [0.15, 0.15, 0.18, 0.95], [0.7, 0.15, 0.2, 0.95]][k]); },
                Some(i) => self.zs_hud_instr(l, u, wf, hf, i),
            }
            let bs = Self::zs_botones(wf, hf, 2, hf * 0.88); boton(u, bs[0], "Instrumentos", [0.25, 0.45, 0.75, 0.95]); boton(u, bs[1], "Salir", [0.6, 0.2, 0.2, 0.95]);
            return;
        }
        // —— el lienzo ——
        if let Some(k) = self.zs.mio {
            self.arte_hud(l, u, wf, hf, k);
            if let Some(bs) = self.arte_abajo(wf, hf) { boton(u, bs[0], "Competir", verde); boton(u, bs[1], "Listo", [0.6, 0.2, 0.2, 0.95]); }
        }
        // —— la competencia (la ven todos en el lobby) ——
        if let Some(cp) = &self.zs.comp {
            let tt = cp.t; let (fase, s) = if tt < PINTA { ("Dibujá", PINTA - tt) } else if tt < PINTA + VOTA { ("Votá el mejor", PINTA + VOTA - tt) } else { ("Resultado", 0.0) };
            let s = s.max(0.0).ceil() as i32; let tx = format!("Competencia de dibujo · {}: «{}» · {}:{:02}", fase, TEMAS[cp.tema], s / 60, s % 60);
            let t = hf * 0.03; let y = if self.zs.mio.is_some() { hf * 0.115 - t * 1.1 } else { hf * 0.11 }; let an = l.ancho(t, &tx) + t;
            adornos::cartel(l, u, (wf - an) / 2.0 - t * 0.4, y - t * 0.25, an + t * 0.8, t * 1.55, self.zs.t, [0.55, 0.1, 0.18], 1.0); adornos::titulo(l, u, wf / 2.0, y, t, oro, &tx);
            if tt >= PINTA && tt < PINTA + VOTA && self.zs.mio.is_some() { for (e, r) in self.zs_geo_votos(wf, hf).iter().enumerate() {
                let vacio = self.zs.lienzos[e].vacio; let c = if cp.mi_voto == Some(e) { oro } else if self.zs.mio == Some(e) || vacio { [0.3, 0.3, 0.35, 0.8] } else { [0.15, 0.5, 0.85, 0.95] };
                l.caja(u, r[0], r[1], r[2], r[3], r[3] * 0.25, c); let n = format!("{}", e + 1); l.texto(u, r[0] + (r[2] - l.ancho(r[3] * 0.5, &n)) / 2.0, r[1] + r[3] * 0.22, r[3] * 0.5, bl, &n); } }
        }
    }
}
