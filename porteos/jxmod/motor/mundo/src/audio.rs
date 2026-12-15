//! El sonido del Domo Aero, sin bibliotecas de afuera: los sonidos van embebidos en 8 bits μ-law a 11025 Hz (ya con el
//! tono retro: herramientas/sonidos.py) y los mezcla este módulo; en Android salen por OpenSL ES (app.rs: anda desde Android
//! 2.3, también en el Moto G1) y en la compu (examples/foto.rs) se sacan cuadro a cuadro para grabarlos con el video.
//! Tres canales con su volumen (las voces, los efectos y el ambiente); los ambientes son lazos que suben y bajan suaves.
use std::sync::{Arc, Mutex};

/// la salida: mono, 16 bits, 22050 Hz
pub const HZ: u32 = 22050;
const HZ_SONIDOS: f64 = 11025.0;

macro_rules! sonido { ($n:literal) => { ($n, include_bytes!(concat!("../activos/sonidos/", $n, ".u8")) as &[u8]) } }
/// los sonidos embebidos: 8 bits μ-law (128 = silencio), mono, 11025 Hz
pub static SONIDOS: [(&str, &[u8]); 88] = [
    sonido!("amb_afuera"), sonido!("amb_adentro"), sonido!("ui_toque"), sonido!("ui_ok"), sonido!("ui_atras"), sonido!("ui_abrir"),
    sonido!("obj_nuevo"), sonido!("obj_hecho"), sonido!("respirar"), sonido!("caida"), sonido!("dippy_prende"), sonido!("dippy_flota"),
    sonido!("paso_pasto"), sonido!("paso_piso"), sonido!("sabanas"), sonido!("frotar_ojos"), sonido!("titulo"),
    sonido!("paso_pasto2"), sonido!("paso_piso2"), sonido!("susto"), sonido!("respira_dormido"), sonido!("bostezo"), sonido!("levantarse"),
    sonido!("pararse_pasto"), sonido!("dippy_bips"), sonido!("dippy_risa"), sonido!("entrar_domo"), sonido!("estatica"), sonido!("apagon"), sonido!("reinicio"),
    sonido!("silencio"),
    // (el capítulo 3: el portal, el camino, la quemazón, el domo de neuronas, la sala y la pistola)
    sonido!("portal_abre"), sonido!("portal_lazo"), sonido!("baldosa"), sonido!("puerta_luz"), sonido!("quemarse"), sonido!("cenizas"),
    sonido!("reforma"), sonido!("pasa_particula"), sonido!("domo_neuronas"), sonido!("paso_cristal"), sonido!("paso_cristal2"), sonido!("puerta_abre"),
    sonido!("puerta_golpe"), sonido!("luces_parpadeo"), sonido!("aura_lazo"), sonido!("agarrar_arma"), sonido!("hud_arma"), sonido!("sacar_arma"),
    sonido!("guardar_arma"), sonido!("giro_arma"), sonido!("inspeccion"), sonido!("dippy_gira"), sonido!("amb_vacio"), sonido!("amb_sala"),
    sonido!("abre_hotbar"),
    // (el capítulo 4: el Moldeador, los botones, las puertas, el tubo, los fulgores, los recuerdos y el Olvido)
    sonido!("moldear"), sonido!("moldear_vacio"), sonido!("soltar"), sonido!("congelar"), sonido!("descongelar"), sonido!("lanzar"), sonido!("moldear_lazo"), sonido!("dispensador"), sonido!("boton_on"), sonido!("boton_off"), sonido!("puerta_corre"), sonido!("tubo_baja"), sonido!("tubo_llega"), sonido!("golpe_caja"), sonido!("fulgor_lazo"), sonido!("fulgor_toma"), sonido!("recuerdo_entra"), sonido!("recuerdo_sale"), sonido!("caida_vacio"), sonido!("aterriza"), sonido!("salto"), sonido!("crear"), sonido!("borrar"), sonido!("olvido_lazo"), sonido!("olvido_ruge"), sonido!("baldosa_cae"), sonido!("portal_fin"), sonido!("jaula_cierra"),
    // (el capítulo 5)
    sonido!("unir"), sonido!("crayon"), sonido!("papel_cae"), sonido!("goma_lazo"),
];
/// de un código μ-law (128 + 127·signo·log(1 + 255|x|)/log 256) a la muestra (−1..1)
fn mu(c: u8) -> f32 { let m = (c as f32 - 128.0) / 127.0; m.signum() * ((256.0f32).powf(m.abs()) - 1.0) / 255.0 }
fn buscar(n: &str) -> Option<&'static [u8]> { SONIDOS.iter().find(|s| s.0 == n).map(|s| s.1) }
/// cuánto dura un sonido (s)
pub fn largo(n: &str) -> f32 { buscar(n).map(|s| s.len() as f32 / HZ_SONIDOS as f32).unwrap_or(0.0) }

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Canal { Voz = 0, Efecto = 1, Ambiente = 2 }

/// las muestras de una voz: un sonido embebido o una línea que Dippy acaba de leer (robot_voz.rs)
enum Muestras { Fijo(&'static [u8]), Vivo(Vec<u8>) }
impl std::ops::Deref for Muestras { type Target = [u8]; fn deref(&self) -> &[u8] { match self { Muestras::Fijo(s) => s, Muestras::Vivo(v) => v } } }
struct Voz { s: Muestras, pos: f64, paso: f64, vol: f32, canal: Canal, lazo: Option<&'static str>, meta: f32, hablar: bool }

/// la tabla de μ-law a muestra
static MU: std::sync::LazyLock<[f32; 256]> = std::sync::LazyLock::new(|| std::array::from_fn(|c| mu(c as u8)));

/// la mezcla (la comparten el juego y el hilo del sonido)
pub struct Mezcla { voces: Vec<Voz>, pub vol: [f32; 3], pub general: f32, bajar: f32 }
impl Mezcla {
    /// llena `out` (muestras de 16 bits) con todo lo que suena
    pub fn llenar(&mut self, out: &mut [i16]) {
        let mut acc = vec![0.0f32; out.len()];
        // (cuando alguien habla, el ambiente baja: rápido al empezar, despacio al terminar)
        let habla = self.voces.iter().any(|v| v.hablar);
        let meta = if habla { 0.3 } else { 1.0 }; let n = out.len() as f32 / HZ as f32;
        let antes = self.bajar; self.bajar += (meta - self.bajar) * (1.0 - (-n / if habla { 0.15 } else { 0.9 }).exp());
        for v in self.voces.iter_mut() {
            let k = self.vol[v.canal as usize] * self.general * if v.canal == Canal::Ambiente { (antes + self.bajar) * 0.5 } else { 1.0 };
            // (los lazos se acercan a su volumen de a poco: un ambiente entra y sale en ~1 s)
            let suave = 1.0 / (HZ as f32 * 0.8);
            for a in acc.iter_mut() {
                let i = v.pos as usize;
                if i + 1 >= v.s.len() { if v.lazo.is_some() { v.pos -= (v.s.len() - 1) as f64; } else { v.pos = v.s.len() as f64; break; } }
                let i = v.pos as usize; let f = (v.pos - i as f64) as f32;
                let m0 = MU[v.s[i] as usize]; let m1 = MU[v.s[(i + 1).min(v.s.len() - 1)] as usize];
                if v.lazo.is_some() { v.vol += (v.meta - v.vol).clamp(-suave, suave); }
                *a += (m0 + (m1 - m0) * f) * v.vol * k;
                v.pos += v.paso;
            }
        }
        self.voces.retain(|v| if v.lazo.is_some() { v.meta > 0.0 || v.vol > 0.001 } else { (v.pos as usize) + 1 < v.s.len() });
        // (un limitador suave: nada se rompe aunque suenen muchas cosas juntas)
        for (o, a) in out.iter_mut().zip(acc) { *o = ((a / (1.0 + a.abs() * 0.35)) * 32000.0) as i16; }
    }
}

/// lo que usa el juego: tocar un efecto, poner un ambiente, hacer hablar a alguien
#[derive(Clone)]
pub struct Sonido { pub mezcla: Arc<Mutex<Mezcla>> }
impl Default for Sonido { fn default() -> Self { Sonido { mezcla: Arc::new(Mutex::new(Mezcla { voces: vec![], vol: [1.25, 0.8, 0.7], general: 1.0, bajar: 1.0 })) } } }
impl Sonido {
    /// un efecto (tono 1 = normal)
    pub fn tocar(&self, n: &str, vol: f32, tono: f32) {
        let Some(s) = buscar(n) else { return };
        if let Ok(mut m) = self.mezcla.lock() { m.voces.push(Voz { s: Muestras::Fijo(s), pos: 0.0, paso: HZ_SONIDOS / HZ as f64 * tono as f64, vol, canal: Canal::Efecto, lazo: None, meta: vol, hablar: false }); }
    }
    /// un lazo (ambiente, el zumbido de Dippy) con este volumen; 0 lo apaga de a poco
    pub fn lazo(&self, n: &'static str, vol: f32) {
        let Ok(mut m) = self.mezcla.lock() else { return };
        if let Some(v) = m.voces.iter_mut().find(|v| v.lazo == Some(n)) { v.meta = vol; return; }
        if vol <= 0.0 { return; }
        if let Some(s) = buscar(n) { m.voces.push(Voz { s: Muestras::Fijo(s), pos: 0.0, paso: HZ_SONIDOS / HZ as f64, vol: 0.0, canal: Canal::Ambiente, lazo: Some(n), meta: vol, hablar: false }); }
    }
    /// Dippy lee una línea en el momento con su voz de robot (robot_voz.rs): corta la anterior
    pub fn hablar_robot(&self, texto: &str, idi: crate::textos::Idioma) {
        let s = crate::robot_voz::leer(texto, idi);
        let Ok(mut m) = self.mezcla.lock() else { return };
        m.voces.retain(|v| !v.hablar);
        if !s.is_empty() { m.voces.push(Voz { s: Muestras::Vivo(s), pos: 0.0, paso: crate::robot_voz::HZ as f64 / HZ as f64, vol: 1.0, canal: Canal::Voz, lazo: None, meta: 1.0, hablar: true }); }
    }
    /// si todavía suena una línea de la charla
    pub fn hablando(&self) -> bool { self.mezcla.lock().map_or(false, |m| m.voces.iter().any(|v| v.hablar)) }
    pub fn callar(&self) { if let Ok(mut m) = self.mezcla.lock() { m.voces.retain(|v| !v.hablar); } }
    /// cuánto suena la voz ahora (0..1, para mover la boca de Dippy)
    pub fn boca(&self) -> f32 {
        let Ok(m) = self.mezcla.lock() else { return 0.0 };
        m.voces.iter().find(|v| v.hablar).map(|v| {
            let i = v.pos as usize; let n = 400usize; let a = i.saturating_sub(n / 2).min(v.s.len()); let b = (a + n).min(v.s.len());
            let e = v.s[a..b].iter().map(|&x| MU[x as usize].abs()).sum::<f32>() / (b - a).max(1) as f32 / 0.12;
            e.min(1.0)
        }).unwrap_or(0.0)
    }
    pub fn volumenes(&self, general: f32, voces: f32, efectos: f32) {
        if let Ok(mut m) = self.mezcla.lock() { m.general = general; m.vol = [voces * 1.25, efectos, efectos * 0.85]; }
    }
    /// saca `n` muestras de la mezcla (la compu: para grabar el sonido con el video)
    pub fn sacar(&self, n: usize) -> Vec<i16> { let mut v = vec![0i16; n]; if let Ok(mut m) = self.mezcla.lock() { m.llenar(&mut v); } v }
}
