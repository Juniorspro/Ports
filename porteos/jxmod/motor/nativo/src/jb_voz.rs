//! La voz de los JBuddys (jbuddy.rs). Dos caminos, los dos con voz original (nada que imite a una persona real ni a un actor
//! de doblaje: sólo cambian el tono y la velocidad de una voz genérica):
//! 1. el TextToSpeech de Android por JNI (`Hablar.java`, en español; `red_android::Teclado::hablar`), con el `Perfil` de cada JBuddy;
//! 2. si no hay motor de voz, no tiene español, falla o todavía está iniciando: un balbuceo propio sintetizado acá (sílabas cortas
//!    con las vocales del texto, a la altura de voz del personaje), que `Sonido::tocar_muestras` hace sonar por el motor de audio.
//! 0. Antes que nada, la VOZ PROPIA de cada JBuddy, la misma de la app (el servidor la arma con Gemini con la forma de hablar de
//!    cada personaje y la guarda): `leer_wav` la pasa a muestras y `tono_propio` le da el toque de altura de la app. Mientras no
//!    llegó, el balbuceo; el TextToSpeech del sistema ya no se usa (en casi todos los celus es la misma voz para todos).
//! Este archivo no depende del resto del crate (se prueba suelto: `rustc --edition 2021 --test src/jb_voz.rs`).
use std::f32::consts::PI;

/// cómo suena cada JBuddy: tono y velocidad del TextToSpeech (1.0 = normal) y la altura base del balbuceo en Hz
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Perfil { pub tono: f32, pub vel: f32 }
impl Perfil {
    /// la altura de la voz del balbuceo (Hz): ~160 con tono 1; los chiquitos y tiernos, más agudos
    pub fn base_hz(&self) -> f32 { 160.0 * self.tono }
}
/// el perfil de cada uno del catálogo (más agudo los tiernos y chiquitos; más grave y lento los grandotes); la fase (1 a 3):
/// de bebé, un poco más agudo; la última, un poco más grave
pub fn perfil(id: &str, fase: usize) -> Perfil {
    let (t, v): (f32, f32) = match id {
        "hello_kitty" => (1.55, 1.05), "my_melody" => (1.5, 1.05), "cinnamoroll" => (1.6, 1.0), "pusheen" => (1.45, 0.95),
        "gato_oiia" => (1.7, 1.15), "morty" => (1.3, 1.12), "steven" => (1.25, 1.05), "keys" => (1.35, 1.0),
        "marshmello" => (1.0, 0.9), "rick" => (0.85, 1.12), "messi" => (1.05, 1.0), "mrbeast" => (1.0, 1.12),
        "mr_bean" => (0.9, 0.95), "tung_tung_sahur" => (0.7, 0.92), "steve_minecraft" => (0.95, 0.95), "no_signal" => (0.75, 0.95),
        _ => (1.1, 1.0),
    };
    let f: f32 = match fase { 1 => 1.12, 3 => 0.92, _ => 1.0 };
    Perfil { tono: (t * f).clamp(0.5, 2.0), vel: v }
}

/// lo que pone el juego (Android: Hablar.java por JNI): decir(texto, tono, velocidad, volumen) → true si quedó en cola; parar()
pub struct Hablador { pub decir: Box<dyn Fn(&str, f32, f32, f32) -> bool>, pub parar: Box<dyn Fn()> }

/// un generador simple y determinista (el mismo texto, el mismo balbuceo)
struct Azar(u32);
impl Azar {
    fn sig(&mut self) -> f32 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 17; self.0 ^= self.0 << 5; (self.0 >> 8) as f32 / 16777216.0 }
}
fn semilla(t: &str) -> u32 { let mut h = 2166136261u32; for b in t.bytes() { h = (h ^ b as u32).wrapping_mul(16777619); } h | 1 }

/// un resonador de dos polos (un formante)
#[derive(Clone, Copy, Default)]
struct Res { a1: f32, a2: f32, b0: f32, y1: f32, y2: f32 }
impl Res {
    fn nuevo(f: f32, bw: f32, hz: f32) -> Res { let r = (-PI * bw / hz).exp(); Res { a1: 2.0 * r * (2.0 * PI * f / hz).cos(), a2: -r * r, b0: 1.0 - r, y1: 0.0, y2: 0.0 } }
    #[inline] fn paso(&mut self, x: f32) -> f32 { let y = self.b0 * x + self.a1 * self.y1 + self.a2 * self.y2; self.y2 = self.y1; self.y1 = y; y }
}
/// los dos primeros formantes de cada vocal (Hz)
fn formantes(v: char) -> (f32, f32) {
    match v { 'a' => (700.0, 1220.0), 'e' => (530.0, 1840.0), 'i' => (270.0, 2290.0), 'o' => (570.0, 840.0), _ => (300.0, 870.0) }
}
fn vocal(c: char) -> Option<char> {
    match c.to_ascii_lowercase() { 'a' | 'á' | 'à' | 'ä' => Some('a'), 'e' | 'é' | 'è' | 'ë' => Some('e'), 'i' | 'í' | 'ï' | 'y' => Some('i'), 'o' | 'ó' | 'ö' => Some('o'), 'u' | 'ú' | 'ü' => Some('u'), _ => None }
}
fn lc(c: char) -> char { c.to_lowercase().next().unwrap_or(c) }

/// el balbuceo de `texto` a `hz` muestras por segundo (mono, -1..1): una sílaba corta por cada vocal, con un golpecito de
/// consonante antes si la hay, pausas en los espacios y las comas, y la entonación que baja de a poco (y sube al final de una
/// pregunta). Vacío si no hay nada que decir.
pub fn balbuceo(texto: &str, p: &Perfil, hz: u32) -> Vec<f32> {
    let fs = hz as f32; let mut az = Azar(semilla(texto));
    let letras: Vec<char> = texto.chars().collect();
    let total = letras.iter().filter(|c| vocal(**c).is_some()).count().max(1);
    let pregunta = texto.trim_end().ends_with('?');
    let base = p.base_hz();
    // (las formantes suben un poco con el tono: un cuerpo más chico, una cavidad más corta)
    let escala = p.tono.sqrt();
    let mut out: Vec<f32> = Vec::with_capacity(hz as usize * 3);
    let (mut fase_g, mut k, mut cons) = (0.0f32, 0usize, None::<char>);
    let silencio = |out: &mut Vec<f32>, seg: f32| { let n = (seg * fs) as usize; out.extend(std::iter::repeat(0.0).take(n)); };
    for (i, &c) in letras.iter().enumerate() {
        if let Some(v) = vocal(c) {
            // (dos vocales seguidas son una sílaba: se salta la segunda)
            if i > 0 && vocal(letras[i - 1]).is_some() { continue; }
            if k >= 36 { break; }
            let prog = k as f32 / total as f32;
            // (la altura: baja de a poco, un acento al azar y un poco de vaivén; la pregunta sube al final)
            let acento = if az.sig() < 0.3 { 1.12 } else { 1.0 };
            let mut f0 = base * (1.0 - 0.14 * prog) * acento * (1.0 + 0.07 * (az.sig() - 0.5));
            if pregunta && prog > 0.7 { f0 *= 1.0 + 0.35 * (prog - 0.7) / 0.3; }
            let dur = (0.075 + 0.04 * az.sig()) / p.vel.max(0.5);
            let n = (dur * fs) as usize;
            let (f1, f2) = formantes(v);
            let (mut r1, mut r2) = (Res::nuevo(f1 * escala, 90.0, fs), Res::nuevo(f2 * escala, 130.0, fs));
            // (el golpecito de la consonante: ruido corto, agudo para las s/f/ch y más seco para las p/t/k)
            if let Some(cc) = cons.take() {
                let sil = matches!(cc, 's' | 'f' | 'z' | 'j' | 'x' | 'h' | 'c' | 'v');
                let nn = ((if sil { 0.045 } else { 0.018 }) * fs) as usize; let mut prev = 0.0f32;
                for j in 0..nn { let x = az.sig() * 2.0 - 1.0; let y = if sil { x - prev * 0.85 } else { x }; prev = x; let e = 1.0 - j as f32 / nn as f32; out.push(y * e * 0.22); }
            }
            for j in 0..n {
                let t = j as f32 / n as f32;
                // (un diente de sierra con un poco de vibrato, pasado por las dos formantes)
                let f = f0 * (1.0 + 0.012 * (2.0 * PI * 5.5 * (k as f32 * 0.07 + j as f32 / fs)).sin());
                fase_g += f / fs; if fase_g >= 1.0 { fase_g -= 1.0; }
                let fuente = (fase_g * 2.0 - 1.0) + 0.15 * (az.sig() - 0.5);
                let env = (PI * t).sin().powf(0.6) * (1.0 - (-t * 30.0).exp());
                out.push((r1.paso(fuente) * 1.2 + r2.paso(fuente) * 0.7) * env * 1.6);
            }
            k += 1;
            // (el aire entre sílabas)
            silencio(&mut out, 0.012 + 0.012 * az.sig());
        } else if c.is_whitespace() {
            silencio(&mut out, 0.045 / p.vel.max(0.5));
        } else if matches!(c, ',' | ';' | ':') {
            silencio(&mut out, 0.13 / p.vel.max(0.5));
        } else if matches!(c, '.' | '!' | '?' | '¡' | '¿') {
            if !out.is_empty() { silencio(&mut out, 0.09 / p.vel.max(0.5)); }
        } else if c.is_alphabetic() {
            cons = Some(lc(c));
        }
    }
    // (al volumen justo: el pico en 0,6, y sin nada raro si no se oyó nada)
    let pico = out.iter().fold(0.0f32, |a, x| a.max(x.abs()));
    if pico < 1e-6 || out.iter().any(|x| !x.is_finite()) { return vec![]; }
    let g = 0.6 / pico; for x in out.iter_mut() { *x *= g; }
    out
}

#[cfg(test)]
mod pruebas {
    use super::*;
    const CAT: [&str; 16] = ["morty", "rick", "steven", "hello_kitty", "cinnamoroll", "marshmello", "my_melody", "messi", "mrbeast", "mr_bean", "tung_tung_sahur", "keys", "pusheen", "gato_oiia", "steve_minecraft", "no_signal"];
    /// la altura (Hz) por autocorrelación sobre toda la señal
    fn altura(x: &[f32], hz: u32, lo: f32, hi: f32) -> f32 {
        let (a, b) = ((hz as f32 / hi) as usize, (hz as f32 / lo) as usize); let mut mejor = (0.0f32, a);
        for lag in a..b { let mut s = 0.0f32; for i in 0..x.len() - lag { s += x[i] * x[i + lag]; } if s > mejor.0 { mejor = (s, lag); } }
        hz as f32 / mejor.1 as f32
    }
    #[test] fn todos_tienen_perfil_y_los_tiernos_son_mas_agudos() {
        for id in CAT { let p = perfil(id, 2); assert!(p.tono >= 0.5 && p.tono <= 2.0 && p.vel >= 0.5 && p.vel <= 2.0, "{id}"); }
        assert!(perfil("hello_kitty", 2).tono > perfil("rick", 2).tono + 0.4);
        assert!(perfil("cinnamoroll", 2).tono > perfil("tung_tung_sahur", 2).tono + 0.6);
        assert!(perfil("morty", 1).tono > perfil("morty", 2).tono && perfil("morty", 2).tono > perfil("morty", 3).tono);
        // (todos distintos entre sí)
        for i in 0..CAT.len() { for j in i + 1..CAT.len() { assert!(perfil(CAT[i], 2) != perfil(CAT[j], 2), "{} {}", CAT[i], CAT[j]); } }
    }
    #[test] fn el_balbuceo_es_limpio_y_proporcional_al_texto() {
        let p = perfil("steven", 2);
        let corto = balbuceo("¡Abrazo grupal!", &p, 22050); let largo = balbuceo("Si hay un problema, lo arreglamos con una canción.", &p, 22050);
        assert!(!corto.is_empty() && largo.len() > corto.len() * 2, "{} {}", corto.len(), largo.len());
        for s in [&corto, &largo] { assert!(s.iter().all(|x| x.is_finite() && x.abs() <= 0.6001)); let pico = s.iter().fold(0.0f32, |a, x| a.max(x.abs())); assert!((pico - 0.6).abs() < 1e-3); }
        // (nada demasiado largo: el globo dura 4 s)
        assert!((largo.len() as f32 / 22050.0) < 4.5, "{}", largo.len() as f32 / 22050.0);
        assert!(balbuceo("", &p, 22050).is_empty() && balbuceo("...", &p, 22050).is_empty() && balbuceo("zzz", &p, 22050).is_empty());
        assert_eq!(balbuceo("¡Vamos, te sigo!", &p, 22050), balbuceo("¡Vamos, te sigo!", &p, 22050));
        assert_ne!(balbuceo("¡Vamos, te sigo!", &p, 22050), balbuceo("¿Jugamos?", &p, 22050));
    }
    #[test] fn la_frase_mas_larga_del_catalogo_entra_en_el_globo() {
        // (los de más abajo, con la velocidad más lenta)
        let p = perfil("tung_tung_sahur", 2);
        let t = "La ciencia dice que te falta batería, cargá el celu. Apuesto a que hoy inventamos algo explosivo.";
        let s = balbuceo(t, &p, 22050); assert!((s.len() as f32 / 22050.0) < 6.0);
    }
    #[test] fn el_tono_se_oye() {
        let hz = 22050;
        let grave = balbuceo("aaaa aaaa", &perfil("tung_tung_sahur", 2), hz); let agudo = balbuceo("aaaa aaaa", &perfil("cinnamoroll", 2), hz);
        let (g, a) = (altura(&grave, hz, 80.0, 500.0), altura(&agudo, hz, 80.0, 500.0));
        println!("grave {g:.0} Hz, agudo {a:.0} Hz");
        assert!(g > 90.0 && g < 160.0, "{g}"); assert!(a > 200.0 && a < 330.0, "{a}"); assert!(a > g * 1.8);
    }
    #[test] fn la_pregunta_sube_al_final() {
        let hz = 22050; let p = perfil("messi", 2);
        let q = balbuceo("a a a a a a a a a a a a?", &p, hz); let d = balbuceo("a a a a a a a a a a a a.", &p, hz);
        let fin = |x: &[f32]| altura(&x[x.len() * 3 / 4..], hz, 80.0, 500.0);
        assert!(fin(&q) > fin(&d) * 1.1, "{} {}", fin(&q), fin(&d));
    }
}

/// el toque de altura de la voz propia (como en la app: TONO_VOZ de JBuddys, la primera columna): >1 un poco más aguda
pub fn tono_propio(id: &str) -> f32 {
    match id {
        "morty" => 1.04, "steven" => 1.06, "hello_kitty" | "cinnamoroll" | "my_melody" | "pusheen" => 1.1, "keys" => 1.06, "gato_oiia" => 1.14,
        "tung_tung_sahur" => 0.96, "astronauta_colorado" | "astronauta_lentes" => 1.02, "astronauta_sonriente" => 1.04, _ => 1.0,
    }
}
/// para poner un texto en una dirección (?t=…)
pub fn url_cod(s: &str) -> String { s.bytes().map(|b| if b.is_ascii_alphanumeric() || b"-_.~".contains(&b) { (b as char).to_string() } else { format!("%{b:02X}") }).collect() }
/// un WAV (PCM de 16 bits o flotante de 32, mono o estéreo) → muestras mono en [-1, 1] y su frecuencia
pub fn leer_wav(b: &[u8]) -> Option<(Vec<f32>, u32)> {
    if b.len() < 44 || &b[0..4] != b"RIFF" || &b[8..12] != b"WAVE" { return None; }
    let (mut i, mut fmt, mut ch, mut hz, mut bits) = (12usize, 0u16, 0u16, 0u32, 0u16);
    let u16a = |o: usize| u16::from_le_bytes([b[o], b[o + 1]]); let u32a = |o: usize| u32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]);
    while i + 8 <= b.len() {
        let (id, n) = (&b[i..i + 4], u32a(i + 4) as usize); let d = i + 8;
        if id == b"fmt " && d + 16 <= b.len() { fmt = u16a(d); ch = u16a(d + 2); hz = u32a(d + 4); bits = u16a(d + 14); }
        else if id == b"data" {
            if ch == 0 || hz == 0 { return None; }
            let fin = (d + n).min(b.len()); let datos = &b[d..fin]; let c = ch as usize;
            let v: Vec<f32> = match (fmt, bits) {
                (1, 16) => datos.chunks_exact(2 * c).map(|f| (0..c).map(|k| i16::from_le_bytes([f[2 * k], f[2 * k + 1]]) as f32 / 32768.0).sum::<f32>() / c as f32).collect(),
                (3, 32) => datos.chunks_exact(4 * c).map(|f| (0..c).map(|k| f32::from_le_bytes([f[4 * k], f[4 * k + 1], f[4 * k + 2], f[4 * k + 3]])).sum::<f32>() / c as f32).collect(),
                _ => return None,
            };
            return if v.is_empty() { None } else { Some((v, hz)) };
        }
        i = d + n + (n & 1);
    }
    None
}

#[cfg(test)]
mod pruebas_wav {
    use super::*;
    #[test]
    fn wav_mono_16() {
        let datos: Vec<i16> = vec![0, 16384, -16384, 32767];
        let mut b = b"RIFF\0\0\0\0WAVEfmt ".to_vec(); b.extend_from_slice(&16u32.to_le_bytes()); b.extend_from_slice(&1u16.to_le_bytes()); b.extend_from_slice(&1u16.to_le_bytes());
        b.extend_from_slice(&22050u32.to_le_bytes()); b.extend_from_slice(&44100u32.to_le_bytes()); b.extend_from_slice(&2u16.to_le_bytes()); b.extend_from_slice(&16u16.to_le_bytes());
        b.extend_from_slice(b"data"); b.extend_from_slice(&8u32.to_le_bytes()); for x in &datos { b.extend_from_slice(&x.to_le_bytes()); }
        let (v, hz) = leer_wav(&b).unwrap(); assert_eq!(hz, 22050); assert_eq!(v.len(), 4); assert!((v[1] - 0.5).abs() < 1e-4);
        assert_eq!(url_cod("¡Hola!"), "%C2%A1Hola%21");
    }
}
