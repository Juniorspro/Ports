//! La pantalla de carga al entrar a un mapa: primero un fondo blanco con los pixel amigos corriendo en tres filas y el logo
//! que aparece de un salto (con chispitas); después el logo sobre un cielo de noche con auroras que se mueven, colinas con
//! pinos y estrellas, y abajo lo que se está cargando con su barra de vidrio. Y la precarga por pasos: con el mapa ya armado
//! la pantalla sigue mientras arranca el motor de GMod, se monta cada addon y se prepara el arma en la mano, de a una cosa
//! por cuadro y con su cartel (antes iba todo junto al entrar y el juego se cerraba).
use super::*;
use super::m9k_juego::{m9k_de, PACK};
use crate::pincel::{Cara, Col, Pincel, TEX_MENUS};
use std::f32::consts::TAU;

#[derive(Default)]
pub struct Carga {
    /// la precarga sigue (el mapa ya está, la pantalla de carga todavía)
    pub activa: bool,
    visto: bool, paso: u8, espera: u8, anunciado: bool,
    /// el reloj de la pantalla (corre mientras se ve)
    pub t: f32,
    ult: Option<std::time::Instant>,
    /// lo que se está cargando
    pub txt: String,
    /// cuántas cargas van (la primera muestra más el blanco)
    n: u32,
    prueba: bool,
    /// la pantalla de carga al abrir la app (una vez): cuánto lleva y si ya terminó
    pub arranque: f32, pub arranque_listo: bool,
}
/// cuánto dura la de abrir la app: el blanco con los pixel amigos, las auroras con los pasos y el fundido al menú
pub const ARRANQUE: f32 = 4.2; pub const ARRANQUE_FUNDIDO: f32 = 0.6;

fn hs(k: usize, s: usize) -> f32 { let mut h = (k as u32).wrapping_mul(2654435761) ^ (s as u32).wrapping_mul(40503); h ^= h >> 15; h = h.wrapping_mul(2246822519); h ^= h >> 13; (h & 0xffff) as f32 / 65536.0 }
fn suave(x: f32) -> f32 { let x = x.clamp(0.0, 1.0); x * x * (3.0 - 2.0 * x) }
/// sale de 0 y se pasa un poco antes de quedar en 1 (el salto del logo)
fn salto(x: f32) -> f32 { let x = x.clamp(0.0, 1.0); let c = 2.2; 1.0 + (c + 1.0) * (x - 1.0).powi(3) + c * (x - 1.0).powi(2) }
fn mezcla(a: [f32; 3], b: [f32; 3], k: f32) -> [f32; 3] { [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] }
fn nombre_arma(n: &str) -> &'static str {
    match n { "Pistol" => "la Beretta M92", "Revolver" => "el Colt Python", "Smg" => "la MP7", "Akm" => "el AK-47", "Shotgun" => "la Remington 870", "Sniper" => "la Intervention", "RPG" => "el RPG-7", _ => "el arma" }
}
// (la hoja de los pixel amigos de la barra del menú: 4 personajes, 6 cuadros, de 36 px; la acción 1 es correr)
const AM_PJ: usize = 4; const AM_NF: usize = 6; const AM_COLS: usize = 32; const AM_FR: f32 = 36.0;
const PASTEL: [[f32; 3]; 5] = [[1.0, 0.72, 0.8], [0.7, 0.85, 1.0], [1.0, 0.92, 0.6], [0.72, 1.0, 0.8], [0.85, 0.75, 1.0]];

impl Juego {
    fn carga_blanco(&self) -> f32 { if self.carga.n == 0 { 1.7 } else { 0.9 } }
    /// (cada cuadro) el reloj de la pantalla de carga: corre mientras se ve, de a lo sumo 0,1 s (armar el mapa traba un rato)
    pub(super) fn carga_reloj(&mut self, viendo: bool) {
        if self.carga.prueba { return; }
        let ahora = std::time::Instant::now();
        if viendo { self.carga.t += self.carga.ult.map(|u| (ahora - u).as_secs_f32()).unwrap_or(0.0).min(0.1); self.carga.ult = Some(ahora); }
        else { self.carga.t = 0.0; self.carga.ult = None; }
    }
    /// (cada cuadro) la precarga por pasos con el mapa ya armado: GMod, cada addon y el arma, de a uno y dejando ver el cartel
    pub(super) fn carga_paso(&mut self) {
        if self.carga.prueba { return; }
        if self.mapa.is_none() { self.carga.visto = false; if !self.recargar { self.carga.activa = false; } return; }
        if !self.carga.visto { self.carga.visto = true; self.carga.activa = true; self.carga.paso = 0; self.carga.espera = 2; self.carga.anunciado = false; self.carga.txt = "Acomodando el mapa…".into(); }
        if !self.carga.activa { return; }
        // (nunca se queda trabada: a los 40 s sigue el juego y lo que falte se hace como antes)
        if self.carga.t > 40.0 { self.carga.activa = false; self.carga.n += 1; return; }
        if self.carga.espera > 0 { self.carga.espera -= 1; return; }
        let arma = if self.aj.m9k && self.vehs.jugador.is_none() && !self.gmod_arma_activa() && self.ws_instalado(PACK) { m9k_de(self.armas.def().n) } else { None };
        match self.carga.paso {
            0 => {
                if (arma.is_some() || !self.gmod.pendientes.is_empty()) && self.gmod.gm.is_none() { self.carga.txt = "Arrancando el motor de GMod…".into(); self.carga.paso = 1; } else { self.carga.paso = 2; }
                self.carga.espera = 2;
            }
            1 => {
                // (si la biblioteca de GMod no vino en la APK se baja acá, con su cuenta; sin conexión se sigue sin armas)
                if let Some((falla, s)) = self.gmod_lib_bajando() { if falla { self.carga.paso = 5; } else { self.carga.txt = s; } return; }
                self.gmod_arrancar(); self.carga.paso = 2; self.carga.espera = 2;
            }
            2 => {
                if self.gmod.gm.is_none() || self.gmod.pendientes.is_empty() { self.carga.paso = 3; return; }
                if !self.carga.anunciado { let i = self.gmod.pendientes[0]; self.carga.txt = format!("Montando {}…", self.gmod.addons.get(i).map(|a| a.nombre.clone()).unwrap_or_default()); self.carga.anunciado = true; self.carga.espera = 2; return; }
                self.carga.anunciado = false; self.gmod_montar_uno(); self.carga.espera = 2;
            }
            3 => { match arma { Some(x) if self.gmod.gm.is_some() => { self.carga.txt = format!("Preparando {}…", nombre_arma(x.n)); self.carga.paso = 4; self.carga.espera = 2; } _ => self.carga.paso = 5 } }
            4 => { self.m9k_poner(); self.carga.paso = 5; self.carga.espera = 3; }
            _ => { self.carga.txt = "¡Listo!".into(); if self.carga.t >= self.carga_blanco() + 1.2 { self.carga.activa = false; self.carga.n += 1; } }
        }
    }
    /// (cada cuadro del inicio) la pantalla de carga al abrir la app: corre su reloj (espera al atlas de los menús, sin el
    /// cual no hay nada que dibujar) y al terminar deja entrar el menú con su animación de entrada
    pub(super) fn arranque_paso(&mut self, dt: f32, listo: bool) {
        if self.carga.arranque_listo || self.carga.prueba { return; }
        if !listo { return; }
        self.carga.arranque += dt.min(0.1);
        if self.carga.arranque >= ARRANQUE + ARRANQUE_FUNDIDO { self.carga.arranque_listo = true; self.carga.n = self.carga.n.max(1); }
        // (el menú entra cuando empieza el fundido: así se ve rasgar las barras)
        if (self.carga.arranque - ARRANQUE).abs() < dt.max(1e-3) { self.ini.entrada = self.ini.reloj; }
    }
    /// (las fotos de prueba de los menús) sin la pantalla de carga de abrir la app
    pub fn arranque_saltar(&mut self) { self.carga.arranque_listo = true; self.carga.n = self.carga.n.max(1); }
    /// si la de abrir la app tapa el menú (no se toca nada abajo)
    pub(super) fn arranque_tapa(&self) -> bool { !self.carga.arranque_listo && !self.carga.prueba && self.carga.arranque < ARRANQUE }
    /// la de abrir la app: la misma pantalla de carga, con lo que se prepara y la barra que se llena; al final se funde
    pub(super) fn arranque_dibujar(&self, p: &mut Pincel, w: f32, h: f32) {
        if self.carga.arranque_listo { return; }
        let t = self.carga.arranque; let k = 1.0 - suave((t - ARRANQUE) / ARRANQUE_FUNDIDO);
        if k <= 0.0 { return; }
        let pasos = ["Preparando el menú…", "Cargando las escenas…", "Despertando a los JBuddys…", "Conectando con la sala…", "¡Listo!"];
        let a = ((t - 1.7) / (ARRANQUE - 1.9)).clamp(0.0, 1.0); let txt = pasos[((a * 4.0) as usize).min(4)];
        p.con_alfa(k, |p| self.carga_dibujar_t(p, w, h, txt, 0.08 + 0.92 * suave(a), t));
    }
    /// cuánto va la precarga (de 0,5 a 1: la otra mitad es el mapa)
    pub(super) fn carga_avance(&self) -> f32 { 0.5 + 0.5 * (self.carga.paso as f32 / 5.0).min(1.0) }
    /// (las fotos de prueba) la pantalla quieta en el segundo `t`
    pub fn carga_prueba(&mut self, t: f32) { self.carga.prueba = true; self.carga.activa = true; self.carga.t = t; self.carga.paso = 2; self.carga.txt = "Montando JXM Armas…".into(); }

    /// la pantalla entera: el blanco con los amigos encima de las auroras (se va), el logo que pasa de uno a otro y abajo el estado
    pub(super) fn carga_dibujar(&self, p: &mut Pincel, w: f32, h: f32, txt: &str, lleno: f32) { self.carga_dibujar_t(p, w, h, txt, lleno, self.carga.t) }
    fn carga_dibujar_t(&self, p: &mut Pincel, w: f32, h: f32, txt: &str, lleno: f32, t: f32) { let tb = self.carga_blanco(); let k = suave((t - tb) / 0.7); let u = w.min(h) / 100.0;
        if k > 0.0 { self.carga_auroras(p, w, h, t, k); }
        if k < 1.0 { p.con_alfa(1.0 - k, |p| self.carga_blanca(p, w, h, t)); }
        // (el logo: salta arriba en el blanco y baja al centro de las auroras, más grande y con brillo)
        let s = salto((t - 0.15) / 0.6); let flota = (t * 2.1).sin() * u * 0.7;
        let lh = (h * (0.25 + 0.06 * k)).min(w * 0.36) * s; let cx = w / 2.0; let cy = h * (0.25 + 0.13 * k) + flota;
        if k > 0.0 {
            let pul = 0.75 + 0.25 * (t * 1.8).sin();
            for i in 0..10 { let r = 0.45 + i as f32 * 0.09; p.disco(cx, cy, lh * r, [0.35, 0.95, 1.0, 0.022 * k * pul]); }
            // (lucecitas que dan vueltas alrededor del logo: las de atrás más tenues)
            for i in 0..8 { let g = t * 1.1 + i as f32 * TAU / 8.0; let (sn, cs) = g.sin_cos(); let c = PASTEL[i % 5];
                let (x, y) = (cx + cs * lh * 0.95, cy + sn * lh * 0.28 + lh * 0.05); let a = k * (0.45 + 0.45 * sn.max(0.0)); let r = u * (0.5 + 0.35 * sn.max(0.0));
                p.disco(x, y, r * 3.0, [c[0], c[1], c[2], 0.18 * a]); p.disco(x, y, r, [1.0, 1.0, 1.0, a]); }
        }
        if s > 0.01 {
            // (la sombrita en el blanco)
            p.caja(cx - lh * 0.45, cy + lh * 0.62, lh * 0.9, lh * 0.07, lh * 0.035, [0.1, 0.2, 0.45, 0.07 * (1.0 - k) * s.min(1.0)]);
            match self.ini_foto("logo") {
                Some((id, lw0, lh0)) => { let lw = lh * lw0 / lh0.max(1.0); p.foto(id, cx - lw / 2.0, cy - lh / 2.0, lw, lh, [1.0; 4]); }
                None => { let f = lh * 0.5; p.texto_c(Cara::O6, f, cx + f * 0.04, cy + f * 0.4, [0.02, 0.06, 0.16, 1.0], 0.04, "JXMOD"); p.texto_c(Cara::O6, f, cx, cy + f * 0.35, [0.4, 0.9, 1.0, 1.0], 0.04, "JXMOD"); }
            }
        }
        // (las chispitas del salto del logo)
        let e = (t - 0.5) / 0.7;
        if e > 0.0 && e < 1.0 { for i in 0..12 { let g = i as f32 * TAU / 12.0 + hs(i, 3) * 0.4; let d = h * 0.26 * (0.45 + 0.75 * suave(e)) * (0.8 + 0.4 * hs(i, 4)); let c = PASTEL[i % 5];
            p.disco(cx + g.cos() * d, h * 0.25 + g.sin() * d * 0.7, u * (1.3 * (1.0 - e) + 0.2), [c[0] * 0.9, c[1] * 0.9, c[2] * 0.9, (1.0 - e) * (1.0 - k)]); } }
        // (el mapa, abajo del logo, ya en las auroras)
        if k > 0.0 && self.mapa.is_some() || k > 0.0 && self.recargar {
            let mn = self.mapas.get(self.mapa_i).cloned().unwrap_or_default(); let nom = if !self.carga.arranque_listo { format!("VERSIÓN {}", super::latido_juego::VERSION) } else if mn.starts_with("LB_") { "JXM LOBBY".to_string() } else { super::paneles_juego::nombre_mapa(&mn).to_uppercase() };
            let f = (3.0 * u).max(13.0); let y = cy + lh * 0.62 + f * 1.4;
            p.texto_c(Cara::O5, f, cx + 1.5, y + 1.5, [0.0, 0.02, 0.08, 0.6 * k], 0.12, &nom); p.texto_c(Cara::O5, f, cx, y, [0.85, 0.97, 1.0, 0.9 * k], 0.12, &nom);
        }
        // (abajo: lo que se carga, con la barra de vidrio y su reflejo que pasa)
        let m = (4.5 * u).max(12.0); let fb = (2.6 * u).max(12.0); let bw = (w * 0.5).min(560.0).max(w * 0.4); let bh = (1.6 * u).max(7.0); let by = h - m - bh; let bx = (w - bw) / 2.0;
        let osc = mezcla([0.08, 0.2, 0.42], [0.9, 0.98, 1.0], k); let col = |a: f32| -> Col { [osc[0], osc[1], osc[2], a] };
        p.texto_c(Cara::O5, fb, cx, by - fb * 0.8, col(0.9), 0.08, &txt.to_uppercase());
        p.caja(bx - 2.0, by - 2.0, bw + 4.0, bh + 4.0, (bh + 4.0) / 2.0, [0.02, 0.06, 0.16, 0.5 + 0.2 * k]);
        p.caja(bx, by, bw, bh, bh / 2.0, [1.0, 1.0, 1.0, 0.18]);
        let fw = (bw * lleno.clamp(0.0, 1.0)).max(bh);
        p.caja(bx, by, fw, bh, bh / 2.0, [0.25, 0.85, 1.0, 1.0]);
        p.caja(bx, by + bh * 0.5, fw, bh * 0.5, bh / 4.0, [0.1, 0.55, 0.85, 0.6]);
        p.caja(bx + bh * 0.3, by + bh * 0.12, (fw - bh * 0.6).max(0.0), bh * 0.36, bh * 0.18, [1.0, 1.0, 1.0, 0.45]);
        let rx = bx + ((t * 0.55) % 1.4 - 0.2) * bw; if rx > bx && rx < bx + fw - bh { p.caja(rx, by, bh * 2.4, bh, bh / 2.0, [1.0, 1.0, 1.0, 0.35]); }
        p.texto_d(Cara::O5, fb * 0.8, w - m, h - m * 0.35, col(0.5), 0.12, "JXSTUDIOS");
    }
    /// el fondo blanco con burbujas de colores y los pixel amigos corriendo en tres filas (los de atrás más chicos)
    fn carga_blanca(&self, p: &mut Pincel, w: f32, h: f32, t: f32) {
        let u = w.min(h) / 100.0;
        p.degrade_v(0.0, 0.0, w, h, &[(0.0, [1.0, 1.0, 1.0, 1.0]), (0.7, [0.97, 0.98, 1.0, 1.0]), (1.0, [0.92, 0.95, 1.0, 1.0])]);
        for i in 0..16 { let c = PASTEL[i % 5]; let ft = (hs(i, 2) + t * 0.05 * (0.5 + hs(i, 3))).fract();
            let (x, y) = (hs(i, 1) * w + (t * 0.6 + i as f32).sin() * u * 3.0, h * (1.1 - ft * 1.25)); let r = u * (2.0 + 6.0 * hs(i, 4));
            p.disco(x, y, r, [c[0], c[1], c[2], 0.22]); p.disco(x - r * 0.3, y - r * 0.3, r * 0.3, [1.0, 1.0, 1.0, 0.5]); }
        let Some((tex, tw, th)) = self.ini_foto("n:amigos") else { return };
        for (fila, (piso, alto, n)) in [(0.55f32, 0.10f32, 7usize), (0.71, 0.135, 6), (0.88, 0.17, 5)].iter().enumerate() {
            let piso = h * piso; let alto = h * alto;
            for j in 0..*n { let i = fila * 10 + j; let vel = alto * (2.4 + 1.0 * hs(i, 5)); let largo = w + alto * 2.0;
                let x = (hs(i, 6) + t * vel / largo).fract() * largo - alto;
                let brinca = if i % 4 == 1 { ((t * 3.4 + i as f32).sin().max(0.0)).powi(2) * alto * 0.3 } else { 0.0 };
                // (la sombra, que se achica al saltar, y el polvito de atrás)
                let sw = alto * 0.55 * (1.0 - brinca / alto); p.caja(x - sw / 2.0, piso - alto * 0.07, sw, alto * 0.11, alto * 0.05, [0.15, 0.25, 0.5, 0.13]);
                for d in 0..3 { let ph = (t * 3.0 + hs(i, 7) + d as f32 * 0.33).fract(); let r = alto * 0.05 * (1.0 + ph * 1.4);
                    p.disco(x - alto * (0.28 + 0.45 * ph), piso - alto * 0.08 - ph * alto * 0.08, r, [0.75, 0.82, 0.95, 0.4 * (1.0 - ph)]); }
                let pj = (i * 7 + fila) % AM_PJ; let f = ((t * 13.0 * (0.8 + 0.4 * hs(i, 8)) + hs(i, 9) * 6.0) as usize) % AM_NF;
                let kk = (AM_PJ + pj) * AM_NF + f; let (sx, sy) = ((kk % AM_COLS) as f32 * AM_FR, (kk / AM_COLS) as f32 * AM_FR);
                let (u0, v0, u1, v1) = ((sx + 0.5) / tw, (sy + 0.5) / th, (sx + AM_FR - 0.5) / tw, (sy + AM_FR - 0.5) / th);
                let r = [x - alto / 2.0, piso - alto - brinca, alto, alto];
                p.quad(tex, [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [[1.0; 4]; 4]); }
        }
    }
    /// el cielo de noche de verdad: degradé profundo, estrellas que titilan y una estrella fugaz, tres cortinas de aurora con sus
    /// rayos que tiemblan (verde abajo, turquesa y violeta arriba) y su resplandor, montañas lejanas, un lago helado que las
    /// refleja ondulando, la orilla nevada con pinos y nieve que cae adelante
    fn carga_auroras(&self, p: &mut Pincel, w: f32, h: f32, t: f32, k: f32) {
        let u = w.min(h) / 100.0; let b = p.uv_liso(); let hz = h * 0.74;
        p.degrade_v(0.0, 0.0, w, h, &[(0.0, [0.0, 0.01, 0.05, 1.0]), (0.45, [0.02, 0.06, 0.16, 1.0]), (0.74, [0.04, 0.12, 0.24, 1.0]), (1.0, [0.01, 0.03, 0.08, 1.0])]);
        for i in 0..140 { let a = 0.2 + 0.6 * (0.5 + 0.5 * (t * (0.8 + 2.5 * hs(i, 13)) + i as f32).sin()); let r = u * (0.08 + 0.26 * hs(i, 14)).powf(1.2);
            let (x, y) = (hs(i, 11) * w, hs(i, 12) * hz * 0.95); p.disco(x, y, r, [0.85, 0.92, 1.0, a]); if hs(i, 15) > 0.93 { p.disco(x, y, r * 4.0, [0.6, 0.8, 1.0, 0.08 * a]); } }
        // (la estrella fugaz, cada tanto)
        let ciclo = (t / 4.5).floor() as usize; let f = (t / 4.5).fract() / 0.16;
        if f < 1.0 { let (x0, y0) = (w * (0.15 + 0.6 * hs(ciclo, 31)), h * (0.08 + 0.2 * hs(ciclo, 32))); let (dx, dy) = (w * 0.22, h * 0.12);
            for q in 0..14 { let e = (f - q as f32 * 0.025).clamp(0.0, 1.0); p.disco(x0 + dx * e, y0 + dy * e, u * 0.35 * (1.0 - q as f32 / 14.0), [1.0, 1.0, 1.0, (1.0 - q as f32 / 14.0) * (1.0 - f) * 0.9]); } }
        // (las cortinas: cada franja con su rayo; el borde de abajo brilla casi blanco)
        let nv = 96; let cols = [([0.3f32, 1.0, 0.55], [0.55, 0.25, 0.95]), ([0.2, 0.95, 0.8], [0.35, 0.3, 1.0]), ([0.45, 1.0, 0.45], [0.9, 0.3, 0.7])];
        let curva = |r: usize, x: f32| -> (f32, f32, f32) { let q = x / w; let rf = r as f32;
            let yb = h * (0.36 + 0.09 * rf) + h * 0.07 * (q * TAU * 0.7 + t * 0.28 + rf * 1.7).sin() + h * 0.03 * (q * TAU * 2.1 - t * 0.5 + rf).sin();
            let n = 0.5 + 0.5 * (q * TAU * 9.0 + t * 0.9 + rf * 2.0).sin() * (0.6 + 0.4 * (q * TAU * 23.0 - t * 1.7 + rf).sin()); let rayo = n * n;
            let alto = h * (0.22 + 0.16 * rayo + 0.06 * (q * TAU * 1.3 + t * 0.4 + rf * 2.0).sin());
            let i = (0.5 + 0.5 * rayo) * (0.75 + 0.25 * (q * TAU * 3.0 + t * 1.1 + rf * 3.0).sin()) * (q * 4.0).min(1.0).min((1.0 - q) * 4.0).max(0.25); (yb, alto, i) };
        for refl in [false, true] { for r in 0..3 { let a0 = [0.85f32, 0.62, 0.48][r] * k * if refl { 0.4 } else { 1.0 }; let (cb, ca) = cols[r];
            for j in 0..nv { let (x0, x1) = (w * j as f32 / nv as f32, w * (j + 1) as f32 / nv as f32); let (y0, h0, i0) = curva(r, x0); let (y1, h1, i1) = curva(r, x1);
                let ca_ = |c: [f32; 3], a: f32| -> Col { [c[0], c[1], c[2], a] }; let mid = |c: [f32; 3]| mezcla(c, ca, 0.45);
                let ry = |y: f32| if refl { hz + (hz - y) * 0.42 + (y * 0.15 + t * 2.0).sin() * u * 0.35 } else { y };
                // (abajo → medio: verde fuerte; medio → arriba: al violeta que se apaga)
                let (m0, m1) = (y0 - h0 * 0.42, y1 - h1 * 0.42);
                p.quad(TEX_MENUS, [[x0, ry(m0)], [x1, ry(m1)], [x1, ry(y1)], [x0, ry(y0)]], [b; 4], [ca_(mid(cb), a0 * i0 * 0.8), ca_(mid(cb), a0 * i1 * 0.8), ca_(cb, a0 * i1), ca_(cb, a0 * i0)]);
                p.quad(TEX_MENUS, [[x0, ry(y0 - h0)], [x1, ry(y1 - h1)], [x1, ry(m1)], [x0, ry(m0)]], [b; 4], [ca_(ca, 0.0), ca_(ca, 0.0), ca_(mid(cb), a0 * i1 * 0.8), ca_(mid(cb), a0 * i0 * 0.8)]);
                if !refl { let e = u * 0.45; p.quad(TEX_MENUS, [[x0, y0 - e], [x1, y1 - e], [x1, y1 + e], [x0, y0 + e]], [b; 4], [ca_(mezcla(cb, [1.0; 3], 0.6), a0 * i0), ca_(mezcla(cb, [1.0; 3], 0.6), a0 * i1), ca_(cb, 0.0), ca_(cb, 0.0)]);
                    p.quad(TEX_MENUS, [[x0, y0], [x1, y1], [x1, y1 + h1 * 0.2], [x0, y0 + h0 * 0.2]], [b; 4], [ca_(cb, a0 * i0 * 0.5), ca_(cb, a0 * i1 * 0.5), ca_(cb, 0.0), ca_(cb, 0.0)]); } } }
            if !refl {
                // (las montañas lejanas, recortadas contra el resplandor, con nieve en las puntas)
                let mt = |x: f32| hz - h * (0.05 + 0.06 * ((x / w) * TAU * 1.6 + 0.7).sin().abs() + 0.03 * ((x / w) * TAU * 5.3).sin());
                let mut pts = vec![[0.0, hz + 1.0]]; for j in 0..=60 { let x = w * j as f32 / 60.0; pts.push([x, mt(x)]); } pts.push([w, hz + 1.0]);
                p.poli(&pts, [0.03, 0.07, 0.15, 1.0]);
                for j in 0..60 { let (xa, xb) = (w * j as f32 / 60.0, w * (j + 1) as f32 / 60.0); let (ya, yb) = (mt(xa), mt(xb)); p.poli(&[[xa, ya], [xb, yb], [xb, yb + 2.0], [xa, ya + 2.0]], [0.4, 0.9, 0.75, 0.18]); }
                // (el lago helado)
                p.degrade_v(0.0, hz, w, h - hz, &[(0.0, [0.05, 0.14, 0.26, 1.0]), (1.0, [0.02, 0.05, 0.12, 1.0])]);
            }
        }
        for j in 0..10 { let y = hz + (h - hz) * (0.08 + j as f32 * 0.07); let x = (hs(j, 41) * w + t * 12.0 * (1.0 + hs(j, 42))) % (w * 1.2) - w * 0.1; p.rect(x, y, w * (0.08 + 0.12 * hs(j, 43)), 1.5, [0.6, 0.9, 1.0, 0.12]); }
        // (la orilla nevada con pinos, adelante)
        let y = |x: f32| h * 0.9 + h * 0.025 * ((x / w) * TAU * 1.4 + 1.0).sin();
        let mut pts = vec![[0.0, h]]; for j in 0..=40 { let x = w * j as f32 / 40.0; pts.push([x, y(x)]); } pts.push([w, h]); p.poli(&pts, [0.012, 0.03, 0.07, 1.0]);
        for j in 0..18 { let x = w * hs(j, 21); let a = h * (0.08 + 0.07 * hs(j, 22)); let yb = y(x) + a * 0.1;
            for (q, s) in [(0.0f32, 1.0f32), (0.28, 0.78), (0.52, 0.55)] { let yy = yb - a * q; let an = a * 0.3 * s;
                p.poli(&[[x, yy - a * 0.5 * s], [x + an, yy], [x - an, yy]], [0.01, 0.025, 0.06, 1.0]); p.poli(&[[x, yy - a * 0.5 * s], [x + an * 0.35, yy - a * 0.32 * s], [x - an * 0.35, yy - a * 0.32 * s]], [0.7, 0.8, 0.92, 0.45]); } }
        // (la nieve que cae adelante)
        for i in 0..70 { let sp = 0.04 + 0.06 * hs(i, 51); let yy = ((hs(i, 52) + t * sp).fract()) * h; let x = hs(i, 53) * w + (t * 0.8 + i as f32).sin() * u * 2.0;
            p.disco(x, yy, u * (0.15 + 0.3 * hs(i, 54)), [1.0, 1.0, 1.0, 0.55 * k]); }
    }
}
