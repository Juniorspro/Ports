//! El capítulo 3: el otro lado de la puerta negra (la geometría está en otro.rs).
//!
//! 1. Terminado el capítulo 2, al acercarse a la puerta negra ya no hay interferencia: el negro se deshace desde el
//!    centro en un borde irregular que arde blanco, rosa y cian y suelta chispas (como un portal), y atrás se arma el
//!    camino de baldosas de vidrio que se prenden de a filas largando partículas de pixel art, hasta la puerta de metal
//!    del fondo, donde se prende la luz en triángulo.
//! 2. Al cruzar (Fase::Cruce): la cámara entra, gira en una curva suave, retrocede; saltan chispas de la mano, el fuego
//!    de pixel art (el del DOOM de PSX: cada celda le pasa el calor a la de arriba, enfriándose y corrida por el viento)
//!    sube y lo consume; las cenizas caen a la nada. Corte: desde abajo a la derecha del comienzo del camino, Tom (un
//!    sprite) se rasca la cabeza, Dippy le da una vuelta, cae polvo que se vuelve cian; una partícula pasa por la
//!    cámara y el domo de neuronas se prende. Vuelve la primera persona.
//! 3. Fase::Otro: el camino brilla y suelta polvo con cada paso; la puerta se abre empujando (la mano 2.5D), se cierra
//!    de un golpe atrás tuyo, las luces de la sala parpadean y se prenden; la pistola tirada gira con su aura. Al
//!    agarrarla aparece el cuadro de la barra arriba a la derecha (se reconstruye con píxeles, brilla cian y vuelve a
//!    blanco); tocándolo se despliega hacia la izquierda para elegir la mano o la pistola. Con la pistola en la mano: la
//!    mira de punto y, cada 10 a 15 s, uno de tres gestos de reposo (girarla en el dedo, mirarla de costado, mirarla de
//!    un lado y del otro).
use super::*;
use crate::otro::{self, LADO, P_ANCHO, PUERTA_X, SALA_X1, SALA_Y, X0};
use jxmotor::escena::{EF_PART_ALFA, EF_PART_SUMA};

/// el atlas de partículas del motor (2×2: chispa, polvo, baldosa, fuego); también sirve para el HUD
pub const ATLAS: i64 = jxmotor::gpu::TEX_ATLAS;
/// cuándo empieza cada parte del cruce (s desde que se cruza)
const C_FUEGO: f32 = 2.3;
const C_NEGRO: f32 = 4.3;
pub const C_CORTE: f32 = 5.6;
const C_PASA: f32 = 10.7;
const C_DOMO: f32 = 10.85;
pub const C_FIN: f32 = 13.6;
/// el fuego de pixel art: celdas y cuánto calor como máximo
const FW: usize = 48;
const FH: usize = 34;
const CALOR: u8 = 36;

#[derive(Clone, Copy)]
pub struct Part { p: V3, v: V3, t0: f32, vida: f32, tam: [f32; 2], c0: [f32; 4], c1: [f32; 4], tile: f32, suma: bool, grav: f32, frena: f32 }

/// el estado del capítulo 3
pub struct Cap3 {
    /// cuándo empezó a abrirse el portal y las celdas del negro (y, alto, umbral: se van cuando el avance las pasa)
    pub portal: Option<f32>, celdas: Vec<(f32, f32, f32)>,
    /// las baldosas (x, y, fila), lo que brillan por los pasos, cuándo empezó a armarse el camino y a prenderse la luz
    baldosas: Vec<(f32, f32, f32)>, luz_bal: Vec<f32>, prendidas: usize, camino: Option<f32>, tri: Option<f32>,
    /// el domo de neuronas (0..1), la puerta de metal (empujada, cerrada de golpe) y las luces de la sala
    pub domo: f32, puerta_t: Option<f32>, cerrada_t: Option<f32>, luces_t: Option<f32>,
    /// la pistola: agarrada (cuándo); lo que hay en la mano (0 la mano, 1 la pistola) y el cambio (cuándo, a qué)
    pub arma: Option<f32>, pub en_mano: u8, cambio: Option<(f32, u8)>,
    /// la barra: cuándo se abrió o cerró y si está abierta; el gesto de reposo (cuándo toca, cuál, desde cuándo)
    barra: Option<(f32, bool)>, reposo: (f32, u8, Option<f32>),
    /// las partículas 3D, el azar, el fuego del cruce y las cenizas de la pantalla (x, y, caída, lado, brillo)
    parts: Vec<Part>, azar: u32, fuego: Vec<u8>, fuego_t: f32, ceniza: Vec<[f32; 5]>,
    /// el cruce: dónde empezó, la cámara (x, y, alto, yaw, pitch) y Tom (x, y, alto)
    inicio: (f32, f32, f32), pub cam: [f32; 5], pub tom: [f32; 3], sono: u32,
    /// el sacudón de la cámara (cuándo)
    golpe: f32,
}

impl Cap3 {
    pub fn nuevo() -> Cap3 {
        let mut celdas = vec![];
        let (ny, nh) = (32usize, 54usize); let (cw, ch) = (crate::campo::NEGRO.2 / ny as f32, 5.4 / nh as f32);
        let ruido = |x: f32, y: f32| { let h = |i: f32, j: f32| ((i * 127.1 + j * 311.7).sin() * 43758.545).fract().abs(); let (xi, yi) = (x.floor(), y.floor()); let (fx, fy) = (x - xi, y - yi);
            let (a, b, c, d) = (h(xi, yi), h(xi + 1.0, yi), h(xi, yi + 1.0), h(xi + 1.0, yi + 1.0)); let (sx, sy) = (fx * fx * (3.0 - 2.0 * fx), fy * fy * (3.0 - 2.0 * fy));
            a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy };
        for i in 0..ny { for j in 0..nh {
            let (y, h) = (-crate::campo::NEGRO.2 * 0.5 + (i as f32 + 0.5) * cw, (j as f32 + 0.5) * ch);
            let d = ((y / 1.6).powi(2) + ((h - 2.6) / 2.75).powi(2)).sqrt();
            let n = 0.6 * ruido(y * 1.7, h * 1.7) + 0.4 * ruido(y * 4.1 + 7.0, h * 4.1);
            celdas.push((y, h, d * 0.85 + (n - 0.5) * 0.5 + 0.08));
        } }
        let baldosas = otro::baldosas(); let n = baldosas.len();
        Cap3 { portal: None, celdas, baldosas, luz_bal: vec![0.0; n], prendidas: 0, camino: None, tri: None, domo: 0.0, puerta_t: None, cerrada_t: None, luces_t: None,
            arma: None, en_mano: 0, cambio: None, barra: None, reposo: (0.0, 0, None), parts: vec![], azar: 0x9E37_79B9, fuego: vec![0; FW * FH], fuego_t: 0.0, ceniza: vec![],
            inicio: (0.0, 0.0, 0.0), cam: [0.0; 5], tom: [0.0; 3], sono: 0, golpe: -10.0 }
    }
    fn f(&mut self) -> f32 { self.azar ^= self.azar << 13; self.azar ^= self.azar >> 17; self.azar ^= self.azar << 5; (self.azar % 1_000_000) as f32 / 1_000_000.0 }
}

/// suave de entrada y salida con un pasarse al final (la curva de la cámara: no lineal, nada robótica)
fn curva(u: f32) -> f32 { let u = u.clamp(0.0, 1.0); let s = u * u * u * (u * (6.0 * u - 15.0) + 10.0); s + 0.06 * (u * std::f32::consts::PI).sin() * u }
fn sale(u: f32) -> f32 { let u = u.clamp(0.0, 1.0); 1.0 - (1.0 - u).powi(3) }
/// sale y se pasa un poco (rebote)
fn rebota(u: f32) -> f32 { let u = u.clamp(0.0, 1.0); 1.0 + 2.7 * (u - 1.0).powi(3) + 1.7 * (u - 1.0).powi(2) }
fn mezcla(a: [f32; 4], b: [f32; 4], u: f32) -> [f32; 4] { std::array::from_fn(|k| a[k] + (b[k] - a[k]) * u) }
/// la paleta del fuego del DOOM de PSX: negro, rojos, naranjas, amarillos y blanco
fn paleta(v: u8) -> [f32; 3] {
    let u = v as f32 / CALOR as f32;
    if u < 0.25 { let k = u / 0.25; [0.12 + 0.35 * k, 0.03 * k, 0.02] } else if u < 0.55 { let k = (u - 0.25) / 0.3; [0.47 + 0.45 * k, 0.03 + 0.25 * k, 0.02] }
    else if u < 0.85 { let k = (u - 0.55) / 0.3; [0.92 + 0.08 * k, 0.28 + 0.5 * k, 0.02 + 0.08 * k] } else { let k = (u - 0.85) / 0.15; [1.0, 0.78 + 0.2 * k, 0.1 + 0.8 * k] }
}
/// un cuadrilátero con textura en el HUD (esquinas en orden: arriba izq., arriba der., abajo der., abajo izq.)
pub fn quad_hud(v: &mut Vec<f32>, p: [(f32, f32); 4], uv: [(f32, f32); 4], c: [f32; 4]) {
    for k in [0usize, 1, 2, 0, 2, 3] { v.extend_from_slice(&[p[k].0, p[k].1, uv[k].0, uv[k].1, c[0], c[1], c[2], c[3]]); }
}
/// una celda del atlas de partículas en el HUD, centrada, de lado l y girada
fn atlas_hud(v: &mut Vec<f32>, cx: f32, cy: f32, l: f32, giro: f32, tile: usize, c: [f32; 4]) {
    let (u0, v0) = ((tile % 2) as f32 * 0.5 + 0.01, (tile / 2) as f32 * 0.5 + 0.01); let (u1, v1) = (u0 + 0.48, v0 + 0.48);
    let (s, co) = giro.sin_cos(); let h = l * 0.5;
    let p = |x: f32, y: f32| (cx + x * co - y * s, cy + x * s + y * co);
    quad_hud(v, [p(-h, -h), p(h, -h), p(h, h), p(-h, h)], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], c);
}

impl Juego {
    /// ¿ya está del otro lado? (pasó la puerta negra)
    pub fn en_otro(&self) -> bool { matches!(self.fase, Fase::Otro) || (self.fase == Fase::Cruce && self.fase_t > 0.35) }
    /// cuánto se abrió el negro (0 entero; ~1,08 abierto, quedan los bordes)
    fn c3_avance(&self) -> f32 { self.c3.portal.map_or(0.0, |t0| 1.08 * curva((self.t - t0) / 2.6).min(1.0)) }
    pub fn portal_abierto(&self) -> bool { self.c3_avance() > 0.8 }
    /// cerca del portal abierto, la niebla del campo casi se apaga: si no, el vacío de atrás (a ~80 m) se ve gris
    pub fn c3_cerca_portal(&self) -> f32 {
        if self.c3.portal.is_none() { return 0.0; }
        let (nx, ny, _) = crate::campo::NEGRO; let d = ((self.x - nx).powi(2) + (self.y - ny).powi(2)).sqrt();
        tramo(-d, -42.0, -14.0) * tramo(self.c3_avance(), 0.0, 0.5)
    }

    /// lo que se ve del otro lado
    pub fn c3_vista(&self) -> otro::Vista {
        let c = &self.c3; let lado = self.en_otro() || c.portal.is_some();
        let puerta = match (c.puerta_t, c.cerrada_t) {
            (_, Some(t0)) => { let u = ((self.t - t0) / 0.32).clamp(0.0, 1.0); let a = 0.62 * (1.0 - u * u); a + if u >= 1.0 { 0.025 * (-(self.t - t0 - 0.32) * 9.0).exp() * ((self.t - t0) * 40.0).sin().abs() } else { 0.0 } }
            (Some(t0), None) => 0.62 * sale((self.t - t0 - 0.45) / 3.0),
            _ => 0.0,
        };
        let techo = match c.luces_t { Some(t0) => luces_techo(self.t - t0), None => 0.0 };
        let tri = c.tri.map_or(false, |t0| { let e = self.t - t0; e > 0.0 && !(e < 0.35 && (e * 30.0) as i32 % 3 == 1) });
        let tom = if self.fase == Fase::Cruce && self.fase_t >= C_CORTE && self.fase_t < C_FIN {
            let e = self.fase_t - C_CORTE; let ciclo = [0usize, 1, 2, 1, 2, 1, 2, 3, 3, 0]; let k = ((e * 4.5) as usize).min(40);
            Some((c.tom, if e < 0.8 { 0 } else { ciclo[k % ciclo.len()] }))
        } else { None };
        otro::Vista { domo: c.domo, techo, puerta, triangulo: tri, negra: !self.portal_abierto() || self.en_otro(), lado, arma: if c.arma.is_none() { Some(self.t * 95.0) } else { None }, tom }
    }

    // ------------------------------------------------------------------------------------------------- el portal ---
    /// en el campo, terminado el capítulo 2: al acercarse a la puerta negra se abre el portal y se arma el camino
    pub(super) fn c3_portal_paso(&mut self, dt: f32) {
        let (nx, ny, _) = crate::campo::NEGRO; let d = ((self.x - nx).powi(2) + (self.y - ny).powi(2)).sqrt();
        if self.c3.portal.is_none() && d < 15.0 { self.c3.portal = Some(self.t); self.c3.camino = Some(self.t + 0.9); self.sonido.tocar("portal_abre", 1.0, 1.0); }
        self.sonido.lazo("estatica", 0.0);
        if self.c3.portal.is_none() { return; }
        self.sonido.lazo("portal_lazo", (0.75 / (1.0 + (d - 2.0).max(0.0) * 0.18)).min(0.7));
        self.c3_portal_chispas(dt);
        self.c3_camino_paso();
        // (cruzar: ya abierto, al pasar el plano de la puerta empieza el cruce)
        if self.portal_abierto() && self.x > nx - 0.15 && self.y.abs() < 1.45 {
            self.c3.inicio = (self.x, self.y, self.yaw); self.a_fase(Fase::Cruce); self.dedos.clear(); self.c3.sono = 0;
            self.sonido.lazo("amb_afuera", 0.0); self.sonido.lazo("amb_adentro", 0.0); self.sonido.lazo("dippy_flota", 0.0);
        }
    }
    /// las chispas del borde del portal: salen de las celdas del borde hacia el jugador, girando un poco
    fn c3_portal_chispas(&mut self, dt: f32) {
        let p = self.c3_avance(); if p <= 0.0 { return; }
        let abriendo = p < 1.0; let n = ((if abriendo { 480.0 } else { 110.0 }) * dt + self.c3.f()) as usize;
        let nx = crate::campo::NEGRO.0;
        for _ in 0..n {
            let mut cual = None;
            for _ in 0..16 { let i = (self.c3.f() * self.c3.celdas.len() as f32) as usize; let (_, _, th) = self.c3.celdas[i.min(self.c3.celdas.len() - 1)]; if th > p - 0.02 && th < p + 0.06 { cual = Some(i); break; } }
            let Some(i) = cual else { continue };
            let (y, h, _) = self.c3.celdas[i]; let (r1, r2, r3, r4) = (self.c3.f(), self.c3.f(), self.c3.f(), self.c3.f());
            let (cy, ch) = (0.0f32, 2.6f32); let (iy, ih) = (cy - y, ch - h); let l = (iy * iy + ih * ih).sqrt().max(0.1);
            let col = match (r1 * 10.0) as i32 { 0..=4 => [1.0, 1.0, 1.0, 1.0], 5 | 6 => [1.0, 0.45, 0.9, 1.0], 7 | 8 => [0.45, 0.95, 1.0, 1.0], _ => [0.72, 0.5, 1.0, 1.0] };
            let pos = w(nx - 0.28, y, h);
            // (corren a lo largo del borde —tangente— y se meten hacia el centro; algunas saltan hacia el jugador)
            let (tg_y, tg_h) = (-ih / l, iy / l); let gira = if r4 < 0.5 { 1.0 } else { -1.0 };
            let vel = w(-(0.15 + 1.1 * r2 * r2), (tg_y * gira * 0.7 + iy / l * 0.45) * (0.4 + r3), (tg_h * gira * 0.7 + ih / l * 0.45) * (0.4 + r3));
            let vida = 0.35 + 0.7 * r3; let t = self.t;
            self.c3.parts.push(Part { p: pos, v: vel, t0: t, vida, tam: [0.016 + 0.03 * r4 * r4, 0.004], c0: col, c1: [col[0], col[1] * 0.7, col[2], 0.0], tile: if r2 < 0.75 { 0.0 } else { 1.0 }, suma: true, grav: -0.1, frena: 1.6 });
        }
    }
    /// el camino: las filas se prenden de a una desde la puerta; cada baldosa que se prende larga partículas que suben
    fn c3_camino_paso(&mut self) {
        let Some(t0) = self.c3.camino else { return };
        let e = self.t - t0; if e < 0.0 { return; }
        let fila = e / 0.09;
        while self.c3.prendidas < self.c3.baldosas.len() && self.c3.baldosas[self.c3.prendidas].2 <= fila {
            let (x, y, f) = self.c3.baldosas[self.c3.prendidas]; self.c3.prendidas += 1; self.c3.luz_bal[self.c3.prendidas - 1] = 1.0;
            for _ in 0..4 {
                let (r1, r2, r3) = (self.c3.f(), self.c3.f(), self.c3.f()); let t = self.t;
                self.c3.parts.push(Part { p: w(x + (r1 - 0.5) * 0.8, y + (r2 - 0.5) * 0.8, 0.03), v: w((r2 - 0.5) * 0.3, (r1 - 0.5) * 0.3, 0.6 + 0.9 * r3), t0: t, vida: 0.7 + 0.8 * r3,
                    tam: [0.05, 0.01], c0: [0.5, 0.95, 1.0, 0.9], c1: [0.2, 0.6, 1.0, 0.0], tile: if r3 < 0.5 { 0.0 } else { 1.0 }, suma: true, grav: 0.2, frena: 0.8 });
            }
            // (una campanita cada cuatro filas, cada vez más aguda; más baja de lejos)
            if y == 0.0 && (f as usize) % 4 == 0 {
                let d = ((self.x - x).powi(2) + (self.y - y).powi(2)).sqrt();
                self.sonido.tocar("baldosa", (0.55 / (1.0 + d * 0.05)).min(0.55), 0.9 + 0.25 * f / otro::FILAS as f32);
            }
        }
        if self.c3.prendidas >= self.c3.baldosas.len() && self.c3.tri.is_none() { self.c3.tri = Some(self.t + 0.5); }
        if let Some(t1) = self.c3.tri { if self.t >= t1 && self.c3.sono & 1 == 0 { self.c3.sono |= 1; let d = (PUERTA_X - self.x).abs(); self.sonido.tocar("puerta_luz", (0.9 / (1.0 + d * 0.03)).min(0.8), 1.0); } }
    }

    // --------------------------------------------------------------------------------------------------- el cruce ---
    pub(super) fn c3_cruce_paso(&mut self, dt: f32) {
        let e = self.fase_t; let (x0, y0, _) = self.c3.inicio; let nx = crate::campo::NEGRO.0;
        let suena = |j: &mut Juego, bit: u32, n: &str, vol: f32| { if j.c3.sono & (1 << bit) == 0 { j.c3.sono |= 1 << bit; j.sonido.tocar(n, vol, 1.0); } };
        self.sonido.lazo("portal_lazo", 0.0);
        if e < C_CORTE {
            // la entrada: un paso adelante, después el giro en curva (a la derecha y para abajo, como asustado) mientras
            // retrocede; la mano sube y empieza a echar chispas; el fuego la consume; las cenizas caen a la nada
            let ent = sale(e / 0.9); let gira = curva((e - 0.8) / 1.9); let atras = curva((e - 1.1) / 2.2);
            let x = x0.max(nx - 0.1) + 1.7 * ent - 1.1 * atras; let y = y0 * (1.0 - ent) - 0.5 * atras;
            let yaw = -125.0 * gira + 10.0 * (gira * std::f32::consts::PI).sin();
            let pitch = -6.0 - 22.0 * (gira * std::f32::consts::PI).sin() - 55.0 * curva((e - C_FUEGO - 1.2) / 1.6);
            let paso = (atras * 7.0).sin() * 0.035 * (1.0 - curva((e - 3.3) / 0.5));
            let tiembla = if e > 1.6 { 0.6 * tramo(e, 1.6, 3.4) } else { 0.0 };
            self.c3.cam = [x, y, self.alto_ojo + paso - 0.6 * curva((e - C_FUEGO) / 2.0), yaw + tiembla * (e * 37.0).sin(), pitch + tiembla * (e * 29.0).cos()];
            self.roll = 7.0 * (gira * std::f32::consts::PI).sin() + 3.0 * tiembla * (e * 23.0).sin();
            if e > 1.55 { suena(self, 1, "quemarse", 1.0); }
            if e > C_NEGRO - 0.4 { suena(self, 2, "cenizas", 0.9); }
            self.c3_fuego_paso(dt, e);
            self.c3_cenizas_paso(dt, e);
        } else {
            // el corte: abajo a la derecha del comienzo del camino, mirando hacia atrás y arriba a Tom
            if self.c3.sono & (1 << 3) == 0 {
                self.c3.sono |= 1 << 3; self.c3.tom = [X0 + 5.2, 0.0, 0.0]; self.roll = 0.0; self.c3.ceniza.clear();
                self.sonido.tocar("reforma", 0.9, 1.0); self.sonido.lazo("amb_vacio", 0.6);
            }
            let u = (e - C_CORTE) / (C_FIN - C_CORTE);
            let (tx, ty) = (self.c3.tom[0], self.c3.tom[1]);
            let (cx, cy, ch) = (tx - 1.9 + 0.5 * curva(u), -2.25 + 0.25 * curva(u), -0.28 + 0.05 * u);
            let (dx, dy, dh) = (tx + 0.4 - cx, ty - cy, 1.15 - ch);
            self.c3.cam = [cx, cy, ch, dy.atan2(dx).to_degrees() * -1.0 + 0.0, dh.atan2((dx * dx + dy * dy).sqrt()).to_degrees()];
            // (yaw: mirar a +x es 0 y a +y es +90 en el plano)
            self.c3.cam[3] = dy.atan2(dx).to_degrees();
            // Dippy: al lado, después le da una vuelta alrededor del cuerpo y vuelve al lado
            let vuelta = curva((e - C_CORTE - 1.2) / 2.6);
            let a = std::f32::consts::FRAC_PI_2 + vuelta * std::f32::consts::TAU; let r = 0.95;
            self.dippy = [tx + r * a.cos() * 0.8, ty + r * a.sin(), 1.38 + 0.06 * (self.t * 1.8).sin() + 0.12 * (vuelta * std::f32::consts::PI).sin()];
            let tang = a + std::f32::consts::FRAC_PI_2;
            self.dippy_yaw = if vuelta > 0.0 && vuelta < 1.0 { tang.to_degrees() } else { (ty - self.dippy[1]).atan2(tx - self.dippy[0]).to_degrees() + 40.0 };
            if e > C_CORTE + 1.2 { suena(self, 4, "dippy_gira", 0.7); }
            let vuela = if vuelta > 0.02 && vuelta < 0.98 { 0.8 } else { 0.0 };
            self.dippy_animar(dt, vuela, 0.0);
            // (el polvo que cae y se vuelve cian)
            let n = (26.0 * dt + self.c3.f()) as usize;
            for _ in 0..n {
                let (r1, r2, r3) = (self.c3.f(), self.c3.f(), self.c3.f()); let t = self.t;
                self.c3.parts.push(Part { p: w(tx - 2.0 + 4.5 * r1, ty - 2.2 + 4.4 * r2, 3.2 + 1.5 * r3), v: w(0.02, 0.0, -0.32 - 0.2 * r3), t0: t, vida: 6.5, tam: [0.025, 0.045],
                    c0: [0.55, 0.55, 0.6, 0.0], c1: [0.35, 0.95, 1.0, 0.0], tile: 1.0, suma: true, grav: 0.0, frena: 0.0 });
            }
            if e > C_PASA - 0.05 { suena(self, 5, "pasa_particula", 1.0); }
            if e > C_DOMO { suena(self, 6, "domo_neuronas", 1.0); }
            // (el domo: se prende de a escalones, con parpadeos al principio)
            let d = tramo(e, C_DOMO, C_DOMO + 2.2); let titila = if d > 0.0 && d < 0.4 && ((e * 17.0) as i32 % 4 == 0) { 0.35 } else { 1.0 };
            self.c3.domo = (0.07 + 0.93 * d) * titila;
            if e >= C_FIN {
                // vuelve la primera persona, parado donde estaba Tom, mirando al fondo
                self.x = tx; self.y = ty; self.yaw = 0.0; self.pitch = 0.0; self.roll = 0.0; self.c3.domo = 1.0; self.fov = FOV;
                self.dippy = [tx - 0.6, ty + 1.4, 1.42]; self.dippy_va = false;
                self.a_fase(Fase::Otro); self.poner_objetivo(T::VeALaPuerta, 0.6);
            }
        }
        if self.fase == Fase::Cruce { self.x = self.c3.cam[0]; self.y = self.c3.cam[1]; self.yaw = self.c3.cam[3]; self.pitch = self.c3.cam[4]; self.fov = if e >= C_CORTE { 52.0 } else { FOV }; }
        self.c3_part_paso(dt);
    }
    /// el fuego de pixel art: la fila de abajo arde (más cuanto más avanzó), cada celda pasa su calor a la de arriba
    /// enfriándose al azar y corrida por el viento; al final se apaga desde abajo
    fn c3_fuego_paso(&mut self, dt: f32, e: f32) {
        let base = if e < C_FUEGO { 0.0 } else if e < C_NEGRO - 0.7 { tramo(e, C_FUEGO, C_FUEGO + 0.9) } else { 1.0 - tramo(e, C_NEGRO - 0.7, C_NEGRO + 0.4) };
        self.c3.fuego_t += dt;
        while self.c3.fuego_t > 1.0 / 30.0 {
            self.c3.fuego_t -= 1.0 / 30.0;
            for x in 0..FW { let r = self.c3.f(); self.c3.fuego[(FH - 1) * FW + x] = ((CALOR as f32) * base * (0.85 + 0.15 * r)) as u8; }
            // (cuanto más arde, menos se enfría al subir: llega más alto y tapa todo)
            let alto = tramo(e, C_FUEGO + 0.3, C_NEGRO - 0.9);
            for y in 1..FH { for x in 0..FW {
                let src = y * FW + x; let r = (self.c3.f() * 3.0) as usize;
                let enfria = if self.c3.f() < 0.35 + 0.6 * alto { 0 } else { (r & 1) as u8 + 1 };
                let dst = (src as isize - r as isize + 1).clamp(FW as isize, (FW * FH - 1) as isize) as usize;
                self.c3.fuego[dst - FW] = self.c3.fuego[src].saturating_sub(enfria);
            } }
        }
    }
    /// las cenizas de la pantalla: salen de donde arde y caen despacio, meciéndose, a la nada
    fn c3_cenizas_paso(&mut self, dt: f32, e: f32) {
        if e > C_FUEGO + 0.8 && e < C_CORTE - 0.6 { let n = (if e < C_NEGRO { 40.0 } else { 18.0 } * dt + self.c3.f()) as usize;
            for _ in 0..n { let (a, b, c) = (self.c3.f(), self.c3.f(), self.c3.f()); self.c3.ceniza.push([a, if e < C_NEGRO { 0.3 + 0.6 * b } else { -0.05 }, 0.05 + 0.12 * c, a * 6.0, 0.4 + 0.6 * b]); } }
        for c in self.c3.ceniza.iter_mut() { c[1] += c[2] * dt; c[0] += (e * 1.3 + c[3]).sin() * 0.012 * dt; }
        self.c3.ceniza.retain(|c| c[1] < 1.05);
    }

    // ------------------------------------------------------------------------------------------ del otro lado ---
    pub(super) fn c3_otro_paso(&mut self, dt: f32) {
        let c = &self.c3;
        // (las luces de la sala: cuando se cierra la puerta, ~1 s después; el ambiente cambia adentro)
        let adentro = self.x > PUERTA_X + 0.2;
        self.sonido.lazo("amb_vacio", if adentro { 0.15 } else { 0.6 }); self.sonido.lazo("amb_sala", if adentro && c.luces_t.map_or(false, |t0| self.t > t0 + 1.5) { 0.5 } else { 0.0 });
        let d = ((self.x - otro::ARMA.0).powi(2) + (self.y - otro::ARMA.1).powi(2)).sqrt();
        self.sonido.lazo("aura_lazo", if c.arma.is_none() && adentro { (0.6 / (1.0 + d * 0.5)).min(0.5) } else { 0.0 });
        if adentro && c.cerrada_t.is_none() && c.puerta_t.is_some() && self.x > PUERTA_X + 1.3 {
            self.c3.cerrada_t = Some(self.t); self.c3.luces_t = Some(self.t + 1.1); self.c3.golpe = self.t;
            self.sonido.tocar("puerta_golpe", 1.0, 1.0);
            if let Some((t0, None, q)) = self.objetivo { self.objetivo = Some((t0, Some(self.t), q)); self.sonido.tocar("obj_hecho", 0.9, 1.0); }
        }
        if let Some(t0) = self.c3.luces_t { if self.t > t0 && self.c3.sono & (1 << 8) == 0 { self.c3.sono |= 1 << 8; self.sonido.tocar("luces_parpadeo", 0.9, 1.0); } }
        if let Some(t0) = self.c3.puerta_t { if self.t > t0 + 0.4 && self.c3.sono & (1 << 7) == 0 { self.c3.sono |= 1 << 7; self.sonido.tocar("puerta_abre", 1.0, 1.0); } }
        // (el aura de la pistola: chispas cian que suben)
        if self.c3.arma.is_none() {
            let n = (14.0 * dt + self.c3.f()) as usize;
            for _ in 0..n { let (a, r, h) = (self.c3.f() * 6.283, self.c3.f(), self.c3.f()); let t = self.t;
                self.c3.parts.push(Part { p: w(otro::ARMA.0 + a.cos() * 0.45 * r, otro::ARMA.1 + a.sin() * 0.45 * r, 0.1 + 0.4 * h), v: w(0.0, 0.0, 0.35 + 0.3 * r), t0: t, vida: 1.0 + r,
                    tam: [0.04, 0.0], c0: [0.4, 0.85, 1.0, 0.9], c1: [0.2, 0.4, 1.0, 0.0], tile: if r < 0.6 { 0.0 } else { 1.0 }, suma: true, grav: 0.0, frena: 0.5 }); }
        }
        // (el brillo de los pasos se apaga)
        for l in self.c3.luz_bal.iter_mut() { *l *= (-dt * 1.6).exp(); }
        // la barra y el cambio de mano
        if let Some((t0, nuevo)) = self.c3.cambio { if self.t - t0 > 0.3 && self.c3.en_mano != nuevo { self.c3.en_mano = nuevo; } if self.t - t0 > 0.75 { self.c3.cambio = None; } }
        // el gesto de reposo con la pistola (cada 10 a 15 s, quieto o caminando)
        if self.c3.en_mano == 1 && self.c3.cambio.is_none() {
            let (prox, _, act) = self.c3.reposo;
            match act {
                Some(t0) => { let largo = [1.25, 2.5, 3.4][self.c3.reposo.1 as usize]; if self.t - t0 > largo { let r = self.c3.f(); self.c3.reposo = (self.t + 10.0 + 5.0 * r, 0, None); } }
                None if self.t > prox => {
                    let cual = (self.c3.f() * 3.0) as u8 % 3; self.c3.reposo = (prox, cual, Some(self.t));
                    self.sonido.tocar(if cual == 0 { "giro_arma" } else { "inspeccion" }, 0.8, 1.0);
                }
                _ => {}
            }
        }
        self.c3_part_paso(dt);
        self.dippy_sigue(dt);
    }
    /// un paso del jugador del otro lado: la baldosa de abajo brilla y suelta polvo cian que cae a la nada
    pub(super) fn c3_pisada(&mut self) {
        if self.x > PUERTA_X - 0.2 { return; }
        let (x, y) = (self.x, self.y);
        if let Some((i, _)) = self.c3.baldosas.iter().enumerate().map(|(i, b)| (i, (b.0 - x).powi(2) + (b.1 - y).powi(2))).filter(|b| b.1 < 0.5).min_by(|a, b| a.1.total_cmp(&b.1)) {
            self.c3.luz_bal[i] = 1.0; let (bx, by, _) = self.c3.baldosas[i];
            for _ in 0..7 {
                let (r1, r2, r3) = (self.c3.f(), self.c3.f(), self.c3.f()); let a = r1 * 6.283; let t = self.t;
                self.c3.parts.push(Part { p: w(bx + (x - bx) * 0.7 + a.cos() * 0.15, by + (y - by) * 0.7 + a.sin() * 0.15, 0.02), v: w(a.cos() * 0.5 * r2, a.sin() * 0.5 * r2, 0.25 + 0.4 * r3), t0: t, vida: 1.6,
                    tam: [0.035, 0.012], c0: [0.6, 0.95, 1.0, 0.85], c1: [0.2, 0.55, 1.0, 0.0], tile: 1.0, suma: true, grav: 0.9, frena: 0.4 });
            }
        }
    }
    fn c3_part_paso(&mut self, dt: f32) {
        let t = self.t;
        for p in self.c3.parts.iter_mut() {
            p.v[1] -= p.grav * dt; let k = (1.0 - p.frena * dt).max(0.0); p.v = [p.v[0] * k, p.v[1] * k, p.v[2] * k];
            p.p = [p.p[0] + p.v[0] * dt, p.p[1] + p.v[1] * dt, p.p[2] + p.v[2] * dt];
        }
        self.c3.parts.retain(|p| t - p.t0 < p.vida);
        if self.c3.parts.len() > 2500 { let n = self.c3.parts.len() - 2500; self.c3.parts.drain(0..n); }
    }

    /// las partículas para el cuadro: las chispas y el polvo (siempre de frente a la cámara), el negro del portal (en
    /// el plano de la puerta) y las baldosas (planas, en el piso: el vidrio y su brillo)
    pub(super) fn c3_efectos(&self, ojo: V3, der: V3, arr: V3) -> Vec<(u32, Vec<f32>)> {
        let mut out = vec![];
        let t = self.t; let cab = |d: V3, a: V3| { let mut v = Vec::with_capacity(4096); v.extend_from_slice(&d); v.extend_from_slice(&a); v };
        let part = |v: &mut Vec<f32>, p: V3, c: [f32; 4], s: f32, tile: f32, modo: f32| { v.extend_from_slice(&[p[0], p[1], p[2], c[0], c[1], c[2], c[3], 0.0, 0.0, s, 0.0, tile, modo, 0.0, 0.0, 0.0]); };
        let (mut alfa, mut suma) = (cab(der, arr), cab(der, arr));
        for p in &self.c3.parts {
            let u = ((t - p.t0) / p.vida).clamp(0.0, 1.0); let u4 = (u * 4.0).floor() / 4.0;   // (en escalones: pixel art)
            let c = mezcla(p.c0, p.c1, if p.c0[3] == 0.0 { u } else { u4 });
            // (el polvo que cae: aparece, se vuelve cian y brilla al bajar, y se apaga)
            let c = if p.c0[3] == 0.0 { let a = tramo(u, 0.0, 0.15) * (1.0 - tramo(u, 0.8, 1.0)) * (0.3 + 0.7 * tramo(u, 0.25, 0.7)); [c[0], c[1], c[2], a] } else { c };
            let s = p.tam[0] + (p.tam[1] - p.tam[0]) * u4;
            part(if p.suma { &mut suma } else { &mut alfa }, p.p, c, s, p.tile, 0.0);
        }
        // el portal: celdas negras en el plano de la puerta y su borde que arde
        let pa = self.c3_avance();
        if self.c3.portal.is_some() && !self.en_otro() && pa > 0.0 {
            let (mut negro, mut borde) = (cab([0.0, 0.0, -1.0], [0.0, 1.0, 0.0]), cab([0.0, 0.0, -1.0], [0.0, 1.0, 0.0]));
            let nx = crate::campo::NEGRO.0 - 0.26; let cw = crate::campo::NEGRO.2 / 32.0;
            for &(y, h, th) in &self.c3.celdas {
                let p = w(nx, y, h); let q = th - pa;
                const B: f32 = 0.085;
                if q > B { part(&mut negro, p, [0.0, 0.0, 0.0, 1.0], cw * 0.56, -1.0, 0.0); }
                else if q > 0.0 {
                    // (el borde que arde: blanco en el filo, rosa y violeta hacia afuera; titila)
                    let k = q / B; part(&mut negro, p, [0.0, 0.0, 0.0, k], cw * 0.56, -1.0, 0.0);
                    let tit = 0.85 + 0.15 * ((t * 23.0 + y * 31.0 + h * 17.0).sin());
                    let col = if k < 0.3 { [1.0, 1.0, 1.0, 1.0] } else if k < 0.6 { [1.0, 0.55, 0.95, 0.85] } else { [0.6, 0.45, 1.0, 0.6] };
                    part(&mut borde, add(p, [-0.02, 0.0, 0.0]), [col[0] * tit, col[1] * tit, col[2] * tit, col[3]], cw * 0.62, -1.0, 0.0);
                    // (el halo iridiscente de afuera del borde, que cambia de rosa a cian a lo largo y con el tiempo)
                    if ((y * 13.0 + h * 7.0).sin() * 43758.5).fract().abs() < 0.3 {
                        let u = (h * 1.3 + y * 0.9 + t * 0.6).sin() * 0.5 + 0.5; let hc = mezcla([1.0, 0.35, 0.85, 0.2], [0.35, 0.9, 1.0, 0.2], u);
                        part(&mut borde, add(p, [-0.05, 0.0, 0.0]), hc, 0.2 + 0.12 * k, 1.0, 0.0);
                    }
                } else if q > -0.05 { part(&mut borde, add(p, [-0.02, 0.0, 0.0]), [0.75, 0.95, 1.0, 0.45 * (1.0 + q / 0.05)], cw * 0.5, -1.0, 0.0); }
            }
            out.push((EF_PART_ALFA, negro)); out.push((EF_PART_SUMA, borde));
        }
        // el camino: el vidrio (casi transparente, con su patrón) y su brillo (prendido, más con los pasos)
        if self.c3.prendidas > 0 && (self.en_otro() || self.c3.portal.is_some()) {
            let (mut vid, mut luz) = (cab(der, arr), cab(der, arr));
            for (i, &(x, y, f)) in self.c3.baldosas.iter().enumerate().take(self.c3.prendidas) {
                let p = w(x, y, 0.012); let s = LADO * 0.47;
                if (x - ojo[0]).abs() > 70.0 { continue; }
                let base = 0.32 + 0.1 * ((t * 1.3 + f * 0.37 + y).sin() * 0.5 + 0.5);
                part(&mut vid, p, [0.55, 0.85, 1.0, 0.55], s, 2.0, 2.0);
                let l = (base + 0.9 * self.c3.luz_bal[i]).min(1.2);
                part(&mut luz, add(p, [0.0, 0.004, 0.0]), [0.35 * l, 0.85 * l, 1.0 * l, 1.0], s, 2.0, 2.0);
            }
            out.push((EF_PART_ALFA, vid)); out.push((EF_PART_SUMA, luz));
        }
        // la luz en triángulo: un halo ámbar
        if self.c3.tri.map_or(false, |t0| t > t0) && (self.en_otro() || self.c3.portal.is_some()) {
            let p = w(PUERTA_X - 0.55, 0.0, otro::P_ALTO + 0.85); part(&mut suma, p, [1.0, 0.62, 0.25, 0.3], 0.55, 1.0, 0.0); part(&mut suma, p, [1.0, 0.85, 0.6, 0.35], 0.25, 1.0, 0.0);
        }
        // el aura de la pistola: un resplandor que late
        if self.c3.arma.is_none() && self.en_otro() {
            let p = w(otro::ARMA.0, otro::ARMA.1, 0.45); let l = 0.8 + 0.2 * (t * 3.0).sin();
            part(&mut suma, p, [0.25 * l, 0.6 * l, 1.0 * l, 0.45], 0.75, 1.0, 0.0);
            part(&mut suma, w(otro::ARMA.0, otro::ARMA.1, 0.02), [0.2, 0.55, 1.0, 0.35 * l], 0.7, 1.0, 2.0);
        }
        out.push((EF_PART_ALFA, alfa)); out.push((EF_PART_SUMA, suma));
        out.retain(|e| e.1.len() > 6);
        out
    }

    /// chocar del otro lado: el camino (no te caés a la nada), la puerta (cerrada no se pasa) y la sala
    pub(super) fn c3_chocar(&self, mut x: f32, mut y: f32) -> (f32, f32) {
        let abierta = self.c3_vista().puerta > 0.45;
        if x < PUERTA_X - 0.35 { y = y.clamp(-1.4, 1.4); x = x.max(X0 + 0.6); }
        else if x < PUERTA_X + 0.35 {
            // (el vano de la puerta)
            if !abierta || y.abs() > P_ANCHO * 0.5 - 0.3 { if self.x < PUERTA_X { x = x.min(PUERTA_X - 0.4); y = y.clamp(-1.4, 1.4); } else { x = x.max(PUERTA_X + 0.4); } }
        } else { x = x.min(SALA_X1 - 0.45); y = y.clamp(-SALA_Y + 0.45, SALA_Y - 0.45); }
        (x, y)
    }

    // ---------------------------------------------------------------------------------------------- el tacto ---
    /// el botón de la mano del otro lado: abrir la puerta o agarrar la pistola
    fn c3_boton(&self) -> Option<(f32, f32, f32, T)> {
        if self.fase != Fase::Otro { return None; }
        let (an, al) = self.pant; let (cx, cy, r) = (an * 0.5, al * 0.79, al * 0.095);
        if self.c3.puerta_t.is_none() && self.x > PUERTA_X - 3.2 && self.y.abs() < 1.6 && self.mira_a(w(PUERTA_X, 0.0, 1.4), 4.5) { return Some((cx, cy, r, T::Abrir)); }
        if self.c3.arma.is_none() && self.c3.cerrada_t.is_some() && self.mira_a(w(otro::ARMA.0, otro::ARMA.1, 0.4), 2.4) { return Some((cx, cy, r, T::Agarrar)); }
        None
    }
    /// el cuadro de la barra (arriba a la derecha) y las casillas cuando está abierta (de derecha a izquierda: la mano
    /// y la pistola)
    fn c3_caja(&self) -> Option<[f32; 4]> {
        self.c3.arma?; let (an, al) = self.pant; let k = al / 720.0; let l = 76.0 * k; Some([an - 28.0 * k - l, 22.0 * k, l, l])
    }
    fn c3_casillas(&self) -> [[f32; 4]; 2] {
        let c = self.c3_caja().unwrap_or([0.0; 4]); let k = self.pant.1 / 720.0; let g = 10.0 * k;
        [[c[0] - (c[2] + g) * 2.0, c[1], c[2], c[3]], [c[0] - (c[2] + g), c[1], c[2], c[3]]]
    }
    pub(super) fn c3_tocar(&mut self, x: f32, y: f32) -> bool {
        let dentro = |r: [f32; 4]| x >= r[0] - 8.0 && x <= r[0] + r[2] + 8.0 && y >= r[1] - 8.0 && y <= r[1] + r[3] + 8.0;
        if let Some((cx, cy, r, que)) = self.c3_boton() {
            if (x - cx).powi(2) + (y - cy).powi(2) < (r * 1.25).powi(2) {
                match que {
                    T::Abrir => { self.c3.puerta_t = Some(self.t); }
                    _ => { self.c3.arma = Some(self.t); self.sonido.tocar("agarrar_arma", 1.0, 1.0); self.sonido.tocar("hud_arma", 0.7, 1.0); }
                }
                return true;
            }
        }
        let abierta = matches!(self.c3.barra, Some((_, true)));
        if abierta {
            for (i, r) in self.c3_casillas().into_iter().enumerate() {
                if dentro(r) {
                    let nuevo = i as u8; self.c3.barra = Some((self.t, false)); self.sonido.tocar("ui_ok", 0.7, 1.0);
                    if nuevo != self.c3.en_mano { self.c3.cambio = Some((self.t, nuevo)); self.sonido.tocar(if nuevo == 1 { "sacar_arma" } else { "guardar_arma" }, 0.9, 1.0); let r = self.c3.f(); self.c3.reposo = (self.t + 10.0 + 5.0 * r, 0, None); }
                    return true;
                }
            }
        }
        if let Some(c) = self.c3_caja() {
            if dentro(c) && self.t - self.c3.arma.unwrap_or(0.0) > 1.0 { self.c3.barra = Some((self.t, !abierta)); self.sonido.tocar("abre_hotbar", 0.8, if abierta { 0.9 } else { 1.0 }); return true; }
        }
        if abierta { self.c3.barra = Some((self.t, false)); }
        false
    }

    // ----------------------------------------------------------------------------------------------- el HUD ---
    pub(super) fn c3_hud(&self, ancho: f32, alto: f32, grupos: &mut Vec<(i64, Vec<f32>)>, f: &mut Vec<f32>) {
        let k = alto / 720.0; let idi = self.ajustes.idioma; let t = self.t;
        if self.fase == Fase::Cruce {
            let e = self.fase_t; let mut v = vec![]; let mut a = vec![];
            if e < C_CORTE {
                // las chispas de la mano y el fuego
                if e > 1.6 && e < C_NEGRO {
                    let n = (tramo(e, 1.6, 2.8) * 26.0) as usize;
                    for i in 0..n {
                        let s = i as f32 * 1.618; let u = ((t * (1.3 + (s * 3.1).sin() * 0.4) + s) % 1.0 + 1.0) % 1.0;
                        let (x0, y0) = (ancho * (0.62 + 0.18 * (s * 2.7).sin()), alto * (0.55 + 0.25 * (s * 1.9).cos()));
                        let (x, y) = (x0 + (s * 5.3).cos() * u * 160.0 * k, y0 - u * 220.0 * k + u * u * 140.0 * k);
                        let c = if (s * 7.0).sin() > 0.3 { [1.0, 0.85, 0.45, 1.0 - u] } else { [0.55, 0.95, 1.0, 1.0 - u] };
                        atlas_hud(&mut a, x, y, (18.0 - 10.0 * u) * k, s, 0, c);
                    }
                }
                let cw = ancho / FW as f32; let chh = alto / (FH as f32 - 4.0);
                for y in 0..FH { for x in 0..FW {
                    let c = self.c3.fuego[y * FW + x]; if c == 0 { continue; }
                    let p = paleta(c); let al = (c as f32 / 7.0).min(1.0);
                    hud::rect(&mut v, x as f32 * cw, (y as f32 - 4.0) * chh, cw + 0.5, chh + 0.5, [p[0], p[1], p[2], al]);
                } }
                // (el negro de después: entra desde arriba mientras el fuego se apaga)
                let ne = tramo(e, C_NEGRO - 0.9, C_NEGRO + 0.2); if ne > 0.0 { let mut n0 = vec![]; hud::rect(&mut n0, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, ne]); grupos.push((TEX_HUD, n0)); }
                for c in &self.c3.ceniza { let s = (3.0 + 4.0 * c[4]) * k; let g = 0.35 + 0.4 * c[4]; hud::rect(&mut v, c[0] * ancho, c[1] * alto, s, s, [g, g * 0.95, g * 0.9, 0.9]); }
                let en = 1.0 - tramo(e, C_CORTE - 0.4, C_CORTE); if en < 1.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, 1.0 - en]); }
            } else {
                // las barras de cine; la partícula que pasa por la cámara (4 cuadros); el fundido final
                let b = alto * 0.11 * (1.0 - tramo(e, C_FIN - 0.6, C_FIN));
                hud::rect(&mut v, 0.0, 0.0, ancho, b, [0.0, 0.0, 0.0, 1.0]); hud::rect(&mut v, 0.0, alto - b, ancho, b, [0.0, 0.0, 0.0, 1.0]);
                let ap = 1.0 - tramo(e, C_CORTE, C_CORTE + 0.7); if ap > 0.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, ap]); }
                let p = (e - C_PASA) / 0.14;
                if p > 0.0 && p < 1.0 { atlas_hud(&mut a, ancho * (-0.3 + 1.6 * p), alto * (0.62 - 0.2 * p), ancho * 1.25, 0.0, 1, [0.75, 0.95, 1.0, 0.95]); atlas_hud(&mut a, ancho * (-0.3 + 1.6 * p), alto * 0.55, ancho * 0.6, 0.0, 1, [1.0, 1.0, 1.0, 1.0]); }
            }
            grupos.push((TEX_HUD, v)); grupos.push((ATLAS, a));
            return;
        }
        if self.fase != Fase::Otro { return; }
        // el sacudón del portazo no es del HUD; acá: el botón, la barra y la mira
        if let Some((cx, cy, r, que)) = self.c3_boton() {
            let lat = (t / 1.6).fract(); let e = 1.0 + 0.04 * (lat * std::f32::consts::TAU).sin();
            let mut o = vec![]; hud::anillo(&mut o, cx, cy, r * (1.0 + 0.45 * lat), 2.0 * k, [1.0, 1.0, 1.0, 0.45 * (1.0 - lat) * (1.0 - lat)]); grupos.push((TEX_HUD, o));
            let mut a = vec![]; hud::imagen(&mut a, cx, cy, 2.0 * r * e, 1.0); grupos.push((self.tx2[5], a));
            let s = textos::t(idi, que); let tt = 13.0 * k; let es = 3.5 * k;
            hud::texto_fino(f, cx - hud::ancho_fino(tt, es, s) / 2.0 + 1.2 * k, cy + r + 14.0 * k, tt, es, [0.0, 0.05, 0.12, 0.3], s);
            hud::texto_fino(f, cx - hud::ancho_fino(tt, es, s) / 2.0, cy + r + 12.6 * k, tt, es, [1.0, 1.0, 1.0, 0.9], s);
        }
        if let Some(caja) = self.c3_caja() {
            let e = t - self.c3.arma.unwrap_or(t); let [x, y, l, _] = caja;
            let mut v = vec![]; let mut a = vec![];
            // (la reconstrucción: los píxeles del marco aparecen en desorden y llegan volando; después brilla cian y vuelve
            // a blanco)
            let arma_ok = e > 0.75;
            let cian = tramo(e, 0.7, 0.85) * (1.0 - tramo(e, 0.95, 1.6));
            let col = mezcla([1.0, 1.0, 1.0, 0.9], [0.35, 0.95, 1.0, 1.0], cian);
            let n = 40; let paso = 4.0 * l / n as f32;
            for i in 0..n {
                let h = ((i as f32 * 12.9898).sin() * 43758.545).fract().abs(); let llega = 0.08 + 0.55 * h; let u = sale((e - llega + 0.25) / 0.25);
                if u <= 0.0 { continue; }
                let s = i as f32 * paso; let (px, py) = if s < l { (x + s, y) } else if s < 2.0 * l { (x + l, y + s - l) } else if s < 3.0 * l { (x + 3.0 * l - s, y + l) } else { (x, y + 4.0 * l - s) };
                let (ox, oy) = (((i as f32 * 7.7).sin()) * 140.0 * k, ((i as f32 * 3.3).cos()) * 90.0 * k + 60.0 * k);
                let (qx, qy) = (px + ox * (1.0 - u), py + oy * (1.0 - u)); let q = 2.6 * k + paso * 0.5 * (1.0 - u);
                hud::rect(&mut v, qx - q * 0.5, qy - q * 0.5, q, q, [col[0], col[1], col[2], col[3] * (0.4 + 0.6 * u)]);
                if u < 1.0 { atlas_hud(&mut a, qx, qy, 14.0 * k, 0.0, 0, [0.5, 0.95, 1.0, 0.8 * (1.0 - u)]); }
            }
            if arma_ok {
                hud::redondo(&mut v, x, y, l, l, 10.0 * k, [0.02, 0.08, 0.16, 0.45]);
                hud::redondo_borde(&mut v, x, y, l, l, 10.0 * k, 2.0 * k, col);
                if cian > 0.0 { hud::redondo_borde(&mut v, x - 4.0 * k, y - 4.0 * k, l + 8.0 * k, l + 8.0 * k, 13.0 * k, 3.0 * k, [0.35, 0.95, 1.0, 0.5 * cian]); }
            }
            grupos.push((TEX_HUD, v)); grupos.push((ATLAS, a));
            if arma_ok {
                let tex = if self.c3.en_mano == 1 { self.tx3[1] } else { self.tx2[5] };
                let mut im = vec![]; if self.c3.en_mano == 1 { hud::imagen_r(&mut im, x + l * 0.5, y + l * 0.5, l * 0.86, l * 0.86 * 59.0 / 112.0, 1.0) } else { hud::imagen(&mut im, x + l * 0.5, y + l * 0.5, l * 0.8, 1.0) }
                grupos.push((tex, im));
            }
            // la barra: se despliega a la izquierda (con rebote) y se cierra a la derecha
            if let Some((t0, abierta)) = self.c3.barra {
                let u = if abierta { rebota((t - t0) / 0.32) } else { 1.0 - sale((t - t0) / 0.22) };
                if u > 0.001 {
                    let cs = self.c3_casillas(); let g = 10.0 * k; let izq = x - (cs[1][0] - cs[0][0] + l + g) * u;
                    let mut b = vec![]; hud::redondo(&mut b, izq - 6.0 * k, y - 6.0 * k, x - izq + l + 12.0 * k, l + 12.0 * k, 14.0 * k, [0.02, 0.07, 0.14, 0.55 * u.min(1.0)]);
                    grupos.push((TEX_HUD, b));
                    for (i, r) in cs.iter().enumerate() {
                        let rx = x - (x - r[0]) * u; if rx > x - 2.0 { continue; }
                        let mut c = vec![]; let sel = self.c3.en_mano == i as u8;
                        hud::redondo(&mut c, rx, r[1], l, l, 10.0 * k, [0.04, 0.12, 0.22, 0.6]);
                        hud::redondo_borde(&mut c, rx, r[1], l, l, 10.0 * k, (if sel { 2.6 } else { 1.4 }) * k, if sel { [0.4, 0.95, 1.0, 1.0] } else { [1.0, 1.0, 1.0, 0.7] });
                        grupos.push((TEX_HUD, c));
                        let mut im = vec![]; if i == 1 { hud::imagen_r(&mut im, rx + l * 0.5, r[1] + l * 0.5, l * 0.86, l * 0.86 * 59.0 / 112.0, 1.0); grupos.push((self.tx3[1], im)); } else { hud::imagen(&mut im, rx + l * 0.5, r[1] + l * 0.5, l * 0.8, 1.0); grupos.push((self.tx2[5], im)); }
                        let s = textos::t(idi, if i == 1 { T::Pistola } else { T::Mano }); let tt = 10.0 * k; let es = 2.0 * k;
                        hud::texto_fino(f, rx + (l - hud::ancho_fino(tt, es, s)) * 0.5, r[1] + l + 6.0 * k, tt, es, [1.0, 1.0, 1.0, 0.85 * u.min(1.0)], s);
                    }
                }
            }
        }
        // la mira: un punto con borde oscuro (sólo con la pistola en la mano)
        if self.c3.en_mano == 1 && self.c3.cambio.map_or(true, |(t0, _)| t - t0 > 0.6) {
            let mut v = vec![]; hud::disco(&mut v, ancho * 0.5, alto * 0.5, 3.6 * k, [0.0, 0.0, 0.0, 0.45]); hud::disco(&mut v, ancho * 0.5, alto * 0.5, 2.2 * k, [1.0, 1.0, 1.0, 0.95]);
            grupos.push((TEX_HUD, v));
        }
    }
    /// cuánto se corre el objetivo para abajo (si está la barra)
    pub(super) fn c3_objetivo_baja(&self) -> f32 { if self.c3_caja().is_some() { 100.0 } else { 0.0 } }

    // ----------------------------------------------------------------------------------------- las manos 2.5D ---
    /// las manos del capítulo 3 (None: la mano de siempre). Empujar la puerta, la pistola (sostenerla, sus gestos) y,
    /// al cambiar, la mano que baja y sube con lo otro
    pub(super) fn c3_mano(&self, ancho: f32, alto: f32) -> Option<Vec<(i64, Vec<f32>)>> {
        if self.fase == Fase::Cruce {
            // (la mano levantada que echa chispas, hasta que el fuego la tapa)
            let e = self.fase_t; if !(1.3..C_NEGRO).contains(&e) { return Some(vec![]); }
            let sube = sale((e - 1.3) / 0.7); let tiembla = (t_sin(self.t * 31.0)) * 6.0 * tramo(e, 1.8, 3.0);
            let h = alto * 0.8; let (cx, cy) = (ancho * 0.66 + tiembla, alto + h * 0.5 - h * 0.78 * sube);
            let mut v = vec![]; hud::imagen(&mut v, cx, cy, h, 1.0); return Some(vec![(self.mano[0], v)]);
        }
        if self.fase != Fase::Otro { return None; }
        // empujar la puerta: entra desde abajo a la derecha, va hacia adelante (se achica: se aleja) y vuelve
        if let Some(t0) = self.c3.puerta_t {
            let e = self.t - t0;
            if e < 1.4 {
                let entra = sale(e / 0.3); let empuja = curva((e - 0.3) / 0.45); let vuelve = curva((e - 0.95) / 0.45);
                let s = 1.0 - 0.16 * empuja + 0.1 * vuelve; let h = alto * 0.95 * s; let wd = h * 256.0 / 235.0;
                let (cx, cy) = (ancho * (0.66 - 0.1 * empuja) + wd * 0.5 * 0.0, alto + h * 0.5 - h * 0.92 * entra + h * 1.0 * vuelve - alto * 0.06 * empuja);
                let mut v = vec![]; hud::imagen_r(&mut v, cx, cy, wd, h, 1.0); return Some(vec![(self.tx3[0], v)]);
            }
        }
        // el cambio: lo que hay baja (0..0,3 s) y lo nuevo sube (0,3..0,75 s, con rebote)
        let baja = match self.c3.cambio { Some((t0, _)) => { let e = self.t - t0; if e < 0.3 { (e / 0.3).powi(2) } else { 1.0 - rebota((e - 0.3) / 0.45) } } None => 0.0 } * alto * 0.85;
        if self.c3.en_mano == 0 { if baja == 0.0 { return None; } let mut g = self.mano_una(ancho, alto); for q in g.1.chunks_exact_mut(8) { q[1] += baja; } return Some(vec![g]); }
        Some(self.c3_pistola(ancho, alto, baja))
    }
    /// la pistola en la mano: apunta al centro (la mira); se mece al caminar y al girar, respira y cada tanto un gesto
    fn c3_pistola(&self, ancho: f32, alto: f32, baja: f32) -> Vec<(i64, Vec<f32>)> {
        let a = (self.vel / 4.0).min(1.3) * 0.035 * alto; let f = self.paso;
        let bx = a * f.sin() * 0.6 + (self.t * 0.7).sin() * 0.006 * alto + (-self.giro_v * 0.0005 * alto).clamp(-0.05 * alto, 0.05 * alto);
        let by = a * f.cos().abs() + (self.t * 1.1).sin() * 0.008 * alto + baja;
        let [ho, iz, de, dedo] = [self.tx3[2], self.tx3[3], self.tx3[4], self.tx3[5]];
        // (las imágenes: (textura, ancho/alto) y dónde va su esquina de abajo a la derecha: corrida afuera de la pantalla
        // —el brazo se corta en el borde— para que el caño quede a la altura de la mira, a la derecha)
        let sost = |tex: i64, asp: f32, h: f32, ox: f32, giro: f32, sx: f32| -> (i64, Vec<f32>) {
            let wd = h * asp; let (x1, y1) = (ancho + bx + ox + wd * 0.12, alto + by + h * 0.25);
            let (px, py) = (x1 - wd * 0.35, y1);
            let (s, c) = giro.to_radians().sin_cos();
            let p = |u: f32, v: f32| { let (dx, dy) = ((x1 - wd * (1.0 - u) - px) * sx, y1 - h * (1.0 - v) - py); ((px + dx * c - dy * s).round(), (py + dx * s + dy * c).round()) };
            let mut v = vec![]; quad_hud(&mut v, [p(0.0, 0.0), p(1.0, 0.0), p(1.0, 1.0), p(0.0, 1.0)], [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)], [1.0; 4]); (tex, v)
        };
        let h = alto * 0.75; let (a_ho, a_iz, a_de, a_dedo) = (self.tx3_asp[0], self.tx3_asp[1], self.tx3_asp[2], self.tx3_asp[3]);
        let Some(t0) = self.c3.reposo.2 else { return vec![sost(ho, a_ho, h, 0.0, 0.0, 1.0)] };
        let e = self.t - t0;
        // (el paso de una imagen a otra: se aplasta de costado hasta la mitad —como girando la muñeca— y la otra crece)
        let giro_a = |de_: (i64, f32), a_: (i64, f32), u: f32, h: f32, sentido: f32| -> (i64, Vec<f32>) {
            let u = u.clamp(0.0, 1.0); let q = (u * 4.0).floor() / 4.0;   // (a escalones de 4 cuadros: como en la PS1)
            if q < 0.5 { sost(de_.0, de_.1, h, -0.04 * alto * q * sentido, -10.0 * q * sentido, 1.0 - q * 1.2) } else { sost(a_.0, a_.1, h, -0.04 * alto * (1.0 - q) * sentido, 10.0 * (1.0 - q) * sentido, 0.4 + (q - 0.5) * 1.2) }
        };
        match self.c3.reposo.1 {
            0 => {
                // girarla en el dedo: anticipa (baja y se tuerce), cambia a la mano con el dedo y la pistola da una
                // vuelta entera alrededor del dedo con su estela; vuelve a agarrarla con un rebote
                if e < 0.16 { return vec![sost(ho, a_ho, h, 0.0, -8.0 * sale(e / 0.16), 1.0)]; }
                if e < 0.95 {
                    let u = curva((e - 0.16) / 0.79); let mut g = vec![sost(dedo, a_dedo, h * 0.9, -0.02 * alto, 0.0, 1.0)];
                    // (la punta del dedo: en la imagen de la mano con el dedo, ~ (0,30, 0,40) del ancho y alto)
                    let wd = h * 0.9 * a_dedo; let (x1, y1) = (ancho + bx - 0.02 * alto + wd * 0.12, alto + by + h * 0.9 * 0.25); let (fx, fy) = (x1 - wd * (1.0 - 0.3), y1 - h * 0.9 * (1.0 - 0.4));
                    let ang = -u * std::f32::consts::TAU; let (gw, gh) = (alto * 0.34, alto * 0.34 * 136.0 / 256.0);
                    let (s, c) = ang.sin_cos(); let piv = (0.36, 0.62);
                    let p = |uu: f32, vv: f32| { let (dx, dy) = ((uu - piv.0) * gw, (vv - piv.1) * gh); ((fx + dx * c - dy * s).round(), (fy + dx * s + dy * c).round()) };
                    let mut v = vec![]; quad_hud(&mut v, [p(0.0, 0.0), p(1.0, 0.0), p(1.0, 1.0), p(0.0, 1.0)], [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)], [1.0; 4]);
                    // (la estela: arcos de partículas atrás del giro, como los efectos 2D del video)
                    let mut est = vec![];
                    for j in 0..10 { let aa = ang + j as f32 * 0.16; let r = gw * 0.62; atlas_hud(&mut est, fx + r * aa.cos(), fy + r * aa.sin(), (26.0 - 2.0 * j as f32) * alto / 720.0, aa, 1, [0.85, 0.95, 1.0, 0.32 * (1.0 - j as f32 / 10.0) * (1.0 - (u - 0.5).abs() * 1.4).max(0.0)]); }
                    g.push((self.tx3[6], v)); g.push((ATLAS, est)); return g;
                }
                let u = (e - 0.95) / 0.3; return vec![sost(ho, a_ho, h, 0.0, 6.0 * (1.0 - rebota(u)), 1.0)];
            }
            1 => {
                // mirarla de costado: gira hacia la izquierda, la mira un rato (meciéndola) y vuelve
                if e < 0.35 { return vec![giro_a((ho, a_ho), (iz, a_iz), e / 0.35, h, 1.0)]; }
                if e < 2.1 { return vec![sost(iz, a_iz, h, 0.0, 2.5 * ((e - 0.35) * 2.2).sin(), 1.0)]; }
                return vec![giro_a((iz, a_iz), (ho, a_ho), (e - 2.1) / 0.35, h, -1.0)];
            }
            _ => {
                // de un lado y del otro: a la izquierda, a la derecha y vuelve
                if e < 0.35 { return vec![giro_a((ho, a_ho), (iz, a_iz), e / 0.35, h, 1.0)]; }
                if e < 1.3 { return vec![sost(iz, a_iz, h, 0.0, 2.0 * ((e - 0.35) * 2.4).sin(), 1.0)]; }
                if e < 1.75 { return vec![giro_a((iz, a_iz), (de, a_de), (e - 1.3) / 0.45, h, -1.0)]; }
                if e < 2.95 { return vec![sost(de, a_de, h, 0.0, -2.0 * ((e - 1.75) * 2.4).sin(), 1.0)]; }
                return vec![giro_a((de, a_de), (ho, a_ho), (e - 2.95) / 0.35, h, 1.0)];
            }
        }
    }
    /// (para las pruebas: empezar ya un gesto de reposo con la pistola)
    pub fn probar_reposo(&mut self, cual: u8) { self.c3.reposo = (self.t, cual, Some(self.t)); self.sonido.tocar(if cual == 0 { "giro_arma" } else { "inspeccion" }, 0.8, 1.0); }
    /// el sacudón de la cámara (el portazo)
    pub(super) fn c3_sacudon(&self) -> f32 { let e = self.t - self.c3.golpe; if (0.0..0.5).contains(&e) { (1.0 - e / 0.5).powi(2) * (e * 60.0).sin() * 1.6 } else { 0.0 } }
    /// la luz del lugar: el vacío oscuro (con el azul del domo) o la sala (según sus luces)
    pub(super) fn c3_luz(&self) -> Luz {
        let adentro = self.x > PUERTA_X + 0.1 && self.fase == Fase::Otro;
        let techo = if adentro { self.c3_vista().techo } else { 0.0 };
        let d = self.c3.domo;
        let amb = |c: [f32; 3], k: f32| lin3(c).map(|x| x * k);
        // (afuera, el azul del domo; con las luces de la sala prendidas, blanco parejo de tubos)
        let mez = |a: [f32; 3], b: [f32; 3], u: f32| [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
        let (ca, cb) = (mez([0.35, 0.6, 1.0], [0.92, 0.95, 1.0], techo), mez([0.25, 0.4, 0.6], [0.7, 0.72, 0.75], techo));
        Luz { sol: norm([0.3, 0.9, 0.2]), sol_c: amb([0.95, 0.97, 1.0], 0.1 + 0.6 * techo), amb_s: amb(ca, 0.3 + 0.3 * d + 0.75 * techo), amb_g: amb(cb, 0.14 + 0.14 * d + 0.55 * techo),
            nie: Niebla { c: [0.0, 0.004, 0.01], a: 30.0, b: 140.0, m: 1.0, s: [0.0; 3] }, expo: EXPO }
    }
}

fn t_sin(x: f32) -> f32 { x.sin() }
/// las luces del techo: parpadean (prendida, apagada, a medias…) y quedan prendidas
fn luces_techo(e: f32) -> f32 {
    if e < 0.0 { return 0.0; }
    const P: [(f32, f32); 11] = [(0.08, 1.0), (0.22, 0.0), (0.27, 0.6), (0.62, 0.0), (0.7, 1.0), (0.78, 0.0), (1.0, 0.5), (1.22, 0.0), (1.3, 1.0), (1.38, 0.3), (1.6, 0.0)];
    for (hasta, l) in P { if e < hasta { return l; } }
    tramo(e, 1.6, 2.1)
}
