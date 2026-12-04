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
}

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
    /// cuánto va la precarga (de 0,5 a 1: la otra mitad es el mapa)
    pub(super) fn carga_avance(&self) -> f32 { 0.5 + 0.5 * (self.carga.paso as f32 / 5.0).min(1.0) }
    /// (las fotos de prueba) la pantalla quieta en el segundo `t`
    pub fn carga_prueba(&mut self, t: f32) { self.carga.prueba = true; self.carga.activa = true; self.carga.t = t; self.carga.paso = 2; self.carga.txt = "Montando JXM Armas…".into(); }

    /// la pantalla entera: el blanco con los amigos encima de las auroras (se va), el logo que pasa de uno a otro y abajo el estado
    pub(super) fn carga_dibujar(&self, p: &mut Pincel, w: f32, h: f32, txt: &str, lleno: f32) {
        let t = self.carga.t; let tb = self.carga_blanco(); let k = suave((t - tb) / 0.7); let u = w.min(h) / 100.0;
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
            let mn = self.mapas.get(self.mapa_i).cloned().unwrap_or_default(); let nom = if mn.starts_with("LB_") { "JXM LOBBY".to_string() } else { super::paneles_juego::nombre_mapa(&mn).to_uppercase() };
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
    /// el cielo de noche: degradé, estrellas que titilan, tres cortinas de aurora (verde, turquesa y violeta) y colinas con pinos
    fn carga_auroras(&self, p: &mut Pincel, w: f32, h: f32, t: f32, k: f32) {
        let u = w.min(h) / 100.0;
        p.degrade_v(0.0, 0.0, w, h, &[(0.0, [0.01, 0.03, 0.09, 1.0]), (0.6, [0.03, 0.1, 0.21, 1.0]), (1.0, [0.02, 0.06, 0.14, 1.0])]);
        for i in 0..80 { let a = 0.25 + 0.55 * (0.5 + 0.5 * (t * (1.0 + 2.5 * hs(i, 13)) + i as f32).sin());
            p.disco(hs(i, 11) * w, hs(i, 12) * h * 0.8, u * (0.12 + 0.28 * hs(i, 14)), [0.9, 0.95, 1.0, a]); }
        let b = p.uv_liso(); let nv = 72;
        let cols = [[0.25f32, 1.0, 0.55], [0.15, 0.85, 0.95], [0.7, 0.4, 1.0]];
        for r in 0..3 { let rf = r as f32; let a0 = [0.42f32, 0.34, 0.3][r] * k;
            let en = |x: f32| -> (f32, f32, f32, [f32; 3]) { let q = x / w;
                let yb = h * (0.3 + 0.09 * rf) + h * 0.06 * (q * TAU * 0.8 + t * 0.35 + rf * 1.7).sin() + h * 0.025 * (q * TAU * 2.3 - t * 0.6 + rf).sin();
                let alto = h * (0.2 + 0.07 * (q * TAU * 1.3 + t * 0.5 + rf * 2.0).sin());
                let i = (0.55 + 0.45 * (q * TAU * 3.0 + t * 1.1 + rf * 3.0).sin()) * (0.65 + 0.35 * (q * TAU * 7.0 - t * 1.7 + rf).sin());
                (yb, alto, i, mezcla(cols[r], cols[(r + 1) % 3], 0.5 + 0.5 * (q * TAU * 0.5 + t * 0.2 + rf).sin())) };
            for j in 0..nv { let (x0, x1) = (w * j as f32 / nv as f32, w * (j + 1) as f32 / nv as f32); let (y0, h0, i0, c0) = en(x0); let (y1, h1, i1, c1) = en(x1);
                let ca = |c: [f32; 3], a: f32| -> Col { [c[0], c[1], c[2], a] };
                p.quad(TEX_MENUS, [[x0, y0 - h0], [x1, y1 - h1], [x1, y1], [x0, y0]], [b; 4], [ca(c0, 0.0), ca(c1, 0.0), ca(c1, a0 * i1), ca(c0, a0 * i0)]);
                p.quad(TEX_MENUS, [[x0, y0], [x1, y1], [x1, y1 + h1 * 0.16], [x0, y0 + h0 * 0.16]], [b; 4], [ca(c0, a0 * i0 * 1.2), ca(c1, a0 * i1 * 1.2), ca(c1, 0.0), ca(c0, 0.0)]);
                let e = u * 0.35; p.quad(TEX_MENUS, [[x0, y0 - e], [x1, y1 - e], [x1, y1 + e], [x0, y0 + e]], [b; 4], [ca(mezcla(c0, [1.0; 3], 0.5), a0 * i0 * 0.9), ca(mezcla(c1, [1.0; 3], 0.5), a0 * i1 * 0.9), ca(c1, 0.0), ca(c0, 0.0)]); }
        }
        // (dos filas de colinas nevadas con pinos, la de atrás más clara)
        for (fila, (base, amp, col)) in [(0.8f32, 0.035f32, [0.04f32, 0.1, 0.2]), (0.88, 0.03, [0.015, 0.04, 0.09])].iter().enumerate() {
            let y = |x: f32| h * base + h * amp * ((x / w) * TAU * (1.2 + fila as f32 * 0.7) + fila as f32 * 2.0).sin();
            let mut pts = vec![[0.0, h]]; for j in 0..=40 { let x = w * j as f32 / 40.0; pts.push([x, y(x)]); } pts.push([w, h]);
            p.poli(&pts, [col[0], col[1], col[2], 1.0]);
            for j in 0..(9 + fila * 5) { let x = w * hs(j + fila * 40, 21); let a = h * (0.05 + 0.04 * hs(j + fila * 40, 22)) * (1.0 + fila as f32 * 0.3); let yb = y(x) + a * 0.15;
                p.poli(&[[x, yb - a], [x + a * 0.32, yb], [x - a * 0.32, yb]], [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8, 1.0]);
                p.poli(&[[x, yb - a], [x + a * 0.12, yb - a * 0.62], [x - a * 0.12, yb - a * 0.62]], [0.85, 0.92, 1.0, 0.55]); }
        }
    }
}
