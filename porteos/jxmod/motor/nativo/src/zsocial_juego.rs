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
const LW: usize = 16; const LH: usize = 11; const PX: f32 = 0.1;
/// los 12 colores (0 es «sin pintar»)
pub const COLORES: [[f32; 3]; 12] = [[0.9, 0.12, 0.12], [1.0, 0.5, 0.1], [1.0, 0.88, 0.15], [0.2, 0.75, 0.25], [0.35, 0.8, 1.0], [0.15, 0.3, 0.9],
    [0.55, 0.25, 0.85], [1.0, 0.45, 0.7], [0.45, 0.27, 0.12], [0.97, 0.97, 0.97], [0.5, 0.5, 0.52], [0.06, 0.06, 0.07]];
/// los temas de la competencia
const TEMAS: [&str; 16] = ["Árbol de Navidad", "Muñeco de nieve", "Un regalo", "Papá Noel", "Una estrella", "Un reno", "Casa con nieve",
    "Galleta de jengibre", "Tu JBuddy", "Un gato", "Una pizza", "El sol", "Un corazón", "Un auto", "Un pingüino", "Un helado"];
const PINTA: f32 = 120.0; const VOTA: f32 = 25.0; const RES: f32 = 8.0;
/// los instrumentos
pub const INSTR: [&str; 4] = ["Guitarra", "Bajo", "Piano", "Batería"];
const ACORDES: [(&str, &[u8]); 8] = [("Do", &[48, 52, 55, 60, 64]), ("Re", &[50, 57, 62, 66]), ("Mi", &[40, 47, 52, 56, 59, 64]), ("Fa", &[41, 48, 53, 57, 60, 65]),
    ("Sol", &[43, 47, 50, 55, 59, 67]), ("La", &[45, 52, 57, 61, 64]), ("Lam", &[45, 52, 57, 60, 64]), ("Mim", &[40, 47, 52, 55, 59, 64])];
const NOTAS: [&str; 12] = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
const PARCHES: [&str; 6] = ["Bombo", "Redoblante", "Hi-hat", "Tom", "Platillo", "Palmas"];
const HZ: u32 = 22050;
/// un caballete: los píxeles, quién lo usa y cuándo lo vi
#[derive(Clone, Default)]
pub struct Lienzo { pub px: Vec<u8>, pub dueno: String, visto: f32 }
/// la competencia de dibujo
#[derive(Clone, Default)]
pub struct Comp { pub tema: usize, pub t: f32, pub votos: HashMap<String, usize>, pub mi_voto: Option<usize>, pub quien: String, env: f32, gano: Option<usize> }
#[derive(Default)]
pub struct ZonaSocial {
    pub lienzos: Vec<Lienzo>, pub mio: Option<usize>, pub color: u8, pintando: bool, env_l: f32, wh: (f32, f32),
    pub comp: Option<Comp>,
    /// música: el panel (None cerrado; Some(None) eligiendo; Some(Some(i)) tocando) y los sonidos ya armados
    pub instr: Option<Option<u8>>, sonidos: HashMap<(u8, u8), Arc<crate::sonido::Pcm>>, pulso: Vec<(f32, f32, f32)>,
    t: f32,
}

fn hash_id(s: &str) -> usize { s.bytes().fold(7usize, |a, b| a.wrapping_mul(31).wrapping_add(b as usize)) }
fn caballete(k: usize) -> (f32, f32) { (62.0 - 12.0 + (k % 4) as f32 * 8.0, 222.0 - 4.0 + (k / 4) as f32 * 9.0) }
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
    fn zs_lienzos(&mut self) { if self.zs.lienzos.len() != 8 { self.zs.lienzos = vec![Lienzo { px: vec![0; LW * LH], ..Default::default() }; 8]; } if self.zs.color == 0 { self.zs.color = 1; } }
    fn zs_publicar(&mut self, d: Value) { if self.en_red.en_sala() { self.en_red.red.publicar("a", &d.to_string(), false); } }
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
        self.zs.pulso.retain(|p| t - p.2 < 0.6);
        // —— el arte: mi caballete (lejos: lo suelto), mandarlo cada 4 s ——
        if let Some(k) = self.zs.mio {
            let (u, v) = lm::mundo_a_zona(Z, self.jug.pos); let (cu, cv) = caballete(k);
            if (u - cu).powi(2) + (v - cv).powi(2) > 14.0 * 14.0 { self.zs.mio = None; self.zs.pintando = false; self.avisar("Dejaste el caballete (tu dibujo queda)".into()); }
            else { self.zs.lienzos[k].visto = t; self.zs.lienzos[k].dueno = yo.clone(); self.zs.env_l -= dt;
                if self.zs.env_l <= 0.0 { self.zs.env_l = 4.0; let p: String = self.zs.lienzos[k].px.iter().map(|c| char::from_digit(*c as u32, 16).unwrap_or('0')).collect(); self.zs_publicar(json!({"k": "zsl", "e": k, "p": p})); } }
        }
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
            "zsp" => { let (e, i, c) = (d["e"].as_u64().unwrap_or(99) as usize, d["i"].as_u64().unwrap_or(9999) as usize, d["c"].as_u64().unwrap_or(0) as u8);
                if e < 8 && i < LW * LH && c <= 12 && self.zs.mio != Some(e) { let l = &mut self.zs.lienzos[e]; l.px[i] = c; l.dueno = de.to_string(); l.visto = t; } }
            "zsl" => { let e = d["e"].as_u64().unwrap_or(99) as usize; let Some(p) = d["p"].as_str() else { return }; if e >= 8 || p.len() != LW * LH { return; }
                if self.zs.mio == Some(e) { if de < yo.as_str() { self.zs.mio = None; self.zs.pintando = false; self.avisar("Otro jugador ya estaba en ese caballete".into()); } else { return; } }
                let l = &mut self.zs.lienzos[e]; l.px = p.chars().map(|c| c.to_digit(16).unwrap_or(0).min(12) as u8).collect(); l.dueno = de.to_string(); l.visto = t; }
            "zsc" => { let tema = d["tema"].as_u64().unwrap_or(0) as usize % TEMAS.len(); let tt = d["t"].as_f64().unwrap_or(0.0) as f32;
                if self.zs.comp.is_none() { self.zs.comp = Some(Comp { tema, t: tt, quien: de.to_string(), ..Default::default() }); if tt < 1.0 { self.avisar(format!("¡Competencia de dibujo! Tema: {}", TEMAS[tema])); } } }
            "zsv" => { let e = d["e"].as_u64().unwrap_or(99) as usize; if let Some(c) = self.zs.comp.as_mut() { if e < 8 && c.t >= PINTA && c.t < PINTA + VOTA { c.votos.insert(de.to_string(), e); } } }
            "zsm" => { let (i, n) = (d["i"].as_u64().unwrap_or(9) as u8, d["n"].as_u64().unwrap_or(0) as u8); if i > 3 { return; }
                let p = d["p"].as_array().map(|a| [0, 1, 2].map(|k| a.get(k).and_then(|x| x.as_f64()).unwrap_or(0.0) as f32)); self.zs_sonar(i, n, p, 1.3); }
            _ => {}
        }
    }

    /// que suene una nota (la mía sin lugar; la de otro, desde donde la tocó)
    pub(crate) fn zs_sonar(&mut self, i: u8, n: u8, donde: Option<[f32; 3]>, vol: f32) {
        let p = self.zs.sonidos.entry((i, n)).or_insert_with(|| { let v = sintetizar(i, n); Arc::new(crate::sonido::Pcm { rate: HZ, ch: 1, datos: v.iter().map(|x| (x.clamp(-1.0, 1.0) * 32767.0) as i16).collect() }) }).clone();
        self.sonido.tocar_pcm(p, vol, donde);
    }
    fn zs_tocar(&mut self, i: u8, n: u8) {
        self.zs_sonar(i, n, None, 0.9); let p = self.jug.pos; let t = self.zs.t; self.zs.pulso.push((i as f32, n as f32, t));
        self.zs_publicar(json!({"k": "zsm", "i": i, "n": n, "p": [p[0], p[1], p[2]]}));
    }

    /// (para las fotos de prueba) dibujos en los caballetes, el panel abierto o el autito andando
    pub fn zs_prueba(&mut self, modo: &str) {
        self.zs_lienzos();
        let dib: [&[&str]; 4] = [
            &["......2.......", ".....222......", "....33333.....", "...3333333....", "..333333333...", ".33333333333..", "......9.......", "......9......."],
            &["....222222....", "...22222222...", "..22c22c222...", "..2222222222..", "..2c222222c2..", "...2cccccc2...", "....222222...."],
            &["..11...11.....", ".1111.1111....", ".111111111....", "..1111111.....", "...11111......", "....111......", ".....1......."],
            &["...5555555....", "..5aaaaaaa5...", "..5a8aaa8a5...", "..5aaaaaaa5...", "..5a8888a5....", "..5aaaaaaa5...", "...5555555...."]];
        for (k, d) in dib.iter().enumerate() { let l = &mut self.zs.lienzos[k]; l.px = vec![0; LW * LH];
            for (j, f) in d.iter().enumerate() { for (i, ch) in f.chars().enumerate() { if let Some(c) = ch.to_digit(16) { if i + 1 < LW && j + 2 < LH { l.px[(j + 2) * LW + i + 1] = c as u8; } } } } }
        match modo {
            "arte" => { self.zs.mio = Some(1); self.zs.color = 3; self.zs.comp = Some(Comp { tema: 0, t: 31.0, ..Default::default() }); }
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
    pub(super) fn zs_items(&self, items: &mut Vec<jxmotor::escena::ItemDin>) {
        if !self.zs_ok() || self.zs.lienzos.len() != 8 { return; }
        let yo = self.jug.pos;
        // (los caballetes: sólo cerca de la casa de arte; los píxeles iguales seguidos van en un solo tubo)
        let ca = lm::zona_a_mundo(Z, 62.0, 222.0, 0.0);
        if (ca[0] - yo[0]).powi(2) + (ca[2] - yo[2]).powi(2) < 45.0 * 45.0 {
            for (k, l) in self.zs.lienzos.iter().enumerate() { let (cu, cv) = caballete(k);
                for j in 0..LH { let y = 0.9 + 1.1 - (j as f32 + 0.5) * PX; let mut i = 0;
                    while i < LW { let c = l.px[j * LW + i]; let mut f = i; while f + 1 < LW && l.px[j * LW + f + 1] == c { f += 1; }
                        // (visto desde la entrada, la u crece hacia la izquierda: la columna 0 va a la u más grande)
                        if c > 0 { let u0 = cu + 0.8 - (f + 1) as f32 * PX + 0.004; let u1 = cu + 0.8 - i as f32 * PX - 0.004;
                            vista::tramo(lm::zona_a_mundo(Z, u0, cv - 0.03, y), lm::zona_a_mundo(Z, u1, cv - 0.03, y), PX * 0.52, vista::TUBO_PIXEL[(c - 1) as usize % 12], items); }
                        i = f + 1; } } }
        }
    }

    // —— el HUD y los toques ——
    /// el panel del lienzo: celda, x e y de arriba a la izquierda
    fn zs_geo_lienzo(wf: f32, hf: f32) -> (f32, f32, f32) { let c = (wf * 0.5 / LW as f32).min(hf * 0.5 / LH as f32); (c, (wf - c * LW as f32) / 2.0, hf * 0.14) }
    /// los botones de abajo de un panel: n botones centrados
    fn zs_botones(wf: f32, hf: f32, n: usize, y: f32) -> Vec<[f32; 4]> { let h = (hf * 0.075).max(40.0); let w = (wf * 0.8 / n as f32).min(h * 3.6); let g = w * 0.08; let x0 = (wf - (w * n as f32 + g * (n as f32 - 1.0))) / 2.0;
        (0..n).map(|k| [x0 + k as f32 * (w + g), y, w, h]).collect() }
    fn zs_teclas(&self, wf: f32, hf: f32) -> Vec<([f32; 4], u8, String, bool)> {
        // (cada tecla: dónde, la nota, el nombre y si es negra)
        let Some(Some(i)) = self.zs.instr else { return vec![] };
        let (x0, y0, w, h) = (wf * 0.08, hf * 0.42, wf * 0.84, hf * 0.42);
        match i {
            0 => (0..8).map(|k| { let (c, f) = (k % 4, k / 4); ([x0 + c as f32 * w / 4.0 + 4.0, y0 + f as f32 * h / 2.0 + 4.0, w / 4.0 - 8.0, h / 2.0 - 8.0], k as u8, ACORDES[k].0.to_string(), false) }).collect(),
            1 => (0..12).map(|k| { let (c, f) = (k % 6, k / 6); ([x0 + c as f32 * w / 6.0 + 4.0, y0 + f as f32 * h / 2.0 + 4.0, w / 6.0 - 8.0, h / 2.0 - 8.0], k as u8, NOTAS[k].to_string(), false) }).collect(),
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
                    // (las negras del piano van arriba de las blancas: se miran primero)
                    if let Some((_, n, _, _)) = t.iter().filter(|k| k.3).chain(t.iter().filter(|k| !k.3)).find(|k| dentro(&k.0)) { let n = *n; self.zs_tocar(i, n); return true; } }
            }
            return y > h * 0.3; // (el panel tapa la mitad de abajo)
        }
        // —— el lienzo ——
        if let Some(k) = self.zs.mio {
            let (c, lx, ly) = Self::zs_geo_lienzo(w, h);
            if x >= lx && x < lx + c * LW as f32 && y >= ly && y < ly + c * LH as f32 { self.zs.pintando = true; self.zs_pintar(k, x, y); return true; }
            // (la paleta y los botones)
            let pc = (c * 1.3).min(w * 0.8 / 13.0); let px0 = (w - pc * 13.0) / 2.0; let py = ly + c * LH as f32 + c * 0.5;
            if y >= py && y <= py + pc && x >= px0 && x < px0 + pc * 13.0 { let b = ((x - px0) / pc) as usize; self.zs.color = if b >= 12 { 0 } else { b as u8 + 1 }; self.son_nav("clic", Some("clic")); return true; }
            let comp = self.zs.comp.clone();
            let votando = comp.as_ref().map(|c| c.t >= PINTA && c.t < PINTA + VOTA).unwrap_or(false);
            let bs = Self::zs_botones(w, h, 3, py + pc + h * 0.02);
            if dentro(&bs[0]) { let l = &mut self.zs.lienzos[k]; l.px.iter_mut().for_each(|p| *p = 0); self.zs.env_l = 0.0; self.son_nav("clic", Some("clic")); return true; }
            if dentro(&bs[1]) { self.son_nav("clic", Some("clic"));
                if comp.is_none() { let tema = (self.azar() * TEMAS.len() as f32) as usize % TEMAS.len(); let yo = self.zs_yo(); self.zs.comp = Some(Comp { tema, quien: yo, ..Default::default() }); self.zs_publicar(json!({"k": "zsc", "tema": tema, "t": 0.0})); self.avisar(format!("¡Competencia! Tema: {} · 2 minutos", TEMAS[tema])); }
                else { self.avisar("Ya hay una competencia en marcha".into()); }
                return true; }
            if dentro(&bs[2]) { self.zs.mio = None; self.zs.pintando = false; self.son_nav("clic", Some("clic")); return true; }
            // (votar: los números de los caballetes, arriba)
            if votando { for (e, r) in self.zs_geo_votos(w, h).iter().enumerate() { if dentro(r) {
                if self.zs.mio == Some(e) { self.avisar("No podés votarte a vos".into()); } else if self.zs.lienzos[e].px.iter().all(|p| *p == 0) { self.avisar("Ese caballete está vacío".into()); }
                else { let yo = self.zs_yo(); if let Some(c) = self.zs.comp.as_mut() { c.mi_voto = Some(e); c.votos.insert(yo, e); } self.zs_publicar(json!({"k": "zsv", "e": e})); self.avisar(format!("Votaste el caballete {}", e + 1)); }
                return true; } } }
            return y > ly - h * 0.02 && y < py + pc + h * 0.12;
        }
        false
    }
    fn zs_geo_votos(&self, wf: f32, hf: f32) -> Vec<[f32; 4]> { let s = (hf * 0.07).max(36.0); let g = s * 0.2; let x0 = (wf - (s * 8.0 + g * 7.0)) / 2.0; (0..8).map(|k| [x0 + k as f32 * (s + g), hf * 0.035, s, s]).collect() }
    fn zs_pintar(&mut self, k: usize, x: f32, y: f32) {
        let (w, h) = self.zs.wh; let (c, lx, ly) = Self::zs_geo_lienzo(w, h);
        let (i, j) = (((x - lx) / c).floor(), ((y - ly) / c).floor()); if i < 0.0 || j < 0.0 || i >= LW as f32 || j >= LH as f32 { return; }
        let idx = j as usize * LW + i as usize; let col = self.zs.color;
        if self.zs.comp.as_ref().map(|c| c.t >= PINTA).unwrap_or(false) { return; } // (votando: no se pinta)
        if self.zs.lienzos[k].px[idx] != col { self.zs.lienzos[k].px[idx] = col; self.zs_publicar(json!({"k": "zsp", "e": k, "i": idx, "c": col})); }
    }
    /// arrastrar el dedo pintando
    pub(super) fn zs_mueve(&mut self, x: f32, y: f32) -> bool { if let (true, Some(k)) = (self.zs.pintando, self.zs.mio) { self.zs_pintar(k, x, y); true } else { false } }
    pub(super) fn zs_suelta(&mut self) { self.zs.pintando = false; }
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
                Some(i) => { let tk = self.zs_teclas(wf, hf); let ahora = self.zs.t;
                    for (r, n, s, negra) in tk.iter().filter(|k| !k.3).chain(tk.iter().filter(|k| k.3)) {
                        let pulsada = self.zs.pulso.iter().any(|p| p.0 as u8 == i && p.1 as u8 == *n && ahora - p.2 < 0.25);
                        let c = if i == 2 { if *negra { if pulsada { [0.3, 0.6, 1.0, 1.0] } else { [0.05, 0.05, 0.07, 1.0] } } else if pulsada { [0.7, 0.85, 1.0, 1.0] } else { [0.97, 0.97, 0.95, 1.0] } }
                            else if pulsada { [1.0, 0.85, 0.3, 0.98] } else { [0.12, 0.35, 0.6, 0.95] };
                        l.caja(u, r[0], r[1], r[2], r[3], if i == 2 { r[2] * 0.12 } else { r[3] * 0.18 }, c);
                        if !s.is_empty() { let t = (r[3] * 0.22).min(r[2] * 0.36); let col = if i == 2 { [0.2, 0.2, 0.25, 1.0] } else { bl }; l.texto(u, r[0] + (r[2] - l.ancho(t, s)) / 2.0, r[1] + r[3] - t * 1.5, t, col, s); } } }
            }
            let bs = Self::zs_botones(wf, hf, 2, hf * 0.88); boton(u, bs[0], "Instrumentos", [0.25, 0.45, 0.75, 0.95]); boton(u, bs[1], "Salir", [0.6, 0.2, 0.2, 0.95]);
            return;
        }
        // —— el lienzo ——
        if let Some(k) = self.zs.mio {
            let (c, lx, ly) = Self::zs_geo_lienzo(wf, hf); let lz = &self.zs.lienzos[k];
            l.caja(u, lx - c * 0.4, ly - c * 0.4, c * (LW as f32 + 0.8), c * (LH as f32 + 0.8), c * 0.3, [0.55, 0.36, 0.2, 0.95]);
            l.caja(u, lx, ly, c * LW as f32, c * LH as f32, 0.0, [1.0, 1.0, 1.0, 1.0]);
            for j in 0..LH { for i in 0..LW { let p = lz.px[j * LW + i]; if p > 0 { let cc = COLORES[(p - 1) as usize]; l.caja(u, lx + i as f32 * c, ly + j as f32 * c, c + 0.5, c + 0.5, 0.0, [cc[0], cc[1], cc[2], 1.0]); }
                else if (i + j) % 2 == 0 { l.caja(u, lx + i as f32 * c, ly + j as f32 * c, c, c, 0.0, [0.93, 0.94, 0.96, 1.0]); } } }
            let pc = (c * 1.3).min(wf * 0.8 / 13.0); let px0 = (wf - pc * 13.0) / 2.0; let py = ly + c * LH as f32 + c * 0.5;
            l.caja(u, px0 - pc * 0.15, py - pc * 0.15, pc * 13.3, pc * 1.3, pc * 0.3, fondo);
            for b in 0..13 { let x = px0 + b as f32 * pc + pc * 0.5; let sel = (b < 12 && self.zs.color == b as u8 + 1) || (b == 12 && self.zs.color == 0);
                if sel { l.disco(u, x, py + pc * 0.5, pc * 0.48, oro); }
                if b < 12 { let cc = COLORES[b]; l.disco(u, x, py + pc * 0.5, pc * 0.38, [cc[0], cc[1], cc[2], 1.0]); } else { l.disco(u, x, py + pc * 0.5, pc * 0.38, bl); l.texto(u, x - l.ancho(pc * 0.4, "X") / 2.0, py + pc * 0.28, pc * 0.4, [0.5, 0.2, 0.2, 1.0], "X"); } }
            let bs = Self::zs_botones(wf, hf, 3, py + pc + hf * 0.02);
            boton(u, bs[0], "Borrar todo", [0.45, 0.45, 0.5, 0.95]); boton(u, bs[1], "Competir", verde); boton(u, bs[2], "Listo", [0.6, 0.2, 0.2, 0.95]);
        }
        // —— la competencia (la ven todos en el lobby) ——
        if let Some(cp) = &self.zs.comp {
            let tt = cp.t; let (fase, s) = if tt < PINTA { ("Dibujá", PINTA - tt) } else if tt < PINTA + VOTA { ("Votá el mejor", PINTA + VOTA - tt) } else { ("Resultado", 0.0) };
            let s = s.max(0.0).ceil() as i32; let tx = format!("Competencia de dibujo · {}: «{}» · {}:{:02}", fase, TEMAS[cp.tema], s / 60, s % 60);
            let t = hf * 0.03; let y = if self.zs.mio.is_some() { hf * 0.115 - t * 1.1 } else { hf * 0.11 }; let an = l.ancho(t, &tx) + t;
            adornos::cartel(l, u, (wf - an) / 2.0 - t * 0.4, y - t * 0.25, an + t * 0.8, t * 1.55, self.zs.t, [0.55, 0.1, 0.18], 1.0); adornos::titulo(l, u, wf / 2.0, y, t, oro, &tx);
            if tt >= PINTA && tt < PINTA + VOTA && self.zs.mio.is_some() { for (e, r) in self.zs_geo_votos(wf, hf).iter().enumerate() {
                let vacio = self.zs.lienzos[e].px.iter().all(|p| *p == 0); let c = if cp.mi_voto == Some(e) { oro } else if self.zs.mio == Some(e) || vacio { [0.3, 0.3, 0.35, 0.8] } else { [0.15, 0.5, 0.85, 0.95] };
                l.caja(u, r[0], r[1], r[2], r[3], r[3] * 0.25, c); let n = format!("{}", e + 1); l.texto(u, r[0] + (r[2] - l.ancho(r[3] * 0.5, &n)) / 2.0, r[1] + r[3] * 0.22, r[3] * 0.5, bl, &n); } }
        }
    }
}
