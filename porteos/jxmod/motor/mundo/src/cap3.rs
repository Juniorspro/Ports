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
/// el cruce (s desde que se cruza): se da vuelta, retrocede y la puerta al mundo verde arde hasta evaporarse; las
/// cenizas caen; corte a Tom; la partícula que pasa por la cámara; la red de neuronas se prende; fin
const C_QUEMA: f32 = 2.9;
const C_NEGRO: f32 = 5.3;
pub const C_CORTE: f32 = 6.9;
const C_PASA: f32 = C_CORTE + 6.9;
const C_DOMO: f32 = C_PASA + 0.12;
pub const C_FIN: f32 = C_DOMO + 4.6;
/// el fuego de pixel art sobre la puerta: la grilla de las celdas del portal (columnas, filas) y el calor máximo
/// las animaciones de la pistola (de video, por cuadros): [cuadros, columnas, filas, caja respecto de la pose quieta
/// (x0, y0, x1, y1)]; herramientas/arma_video.py las arma
const ARMA_ANIM: [[f32; 7]; 3] = [include!("../activos/arma_giro.txt"), include!("../activos/arma_mirar.txt"), include!("../activos/arma_lados.txt")];
const QC: usize = 32;
const QF: usize = 54;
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
    /// las partículas 3D, el azar y el fuego de la puerta (el calor de cada celda, y el tiempo para el próximo paso)
    parts: Vec<Part>, azar: u32, quema: Vec<u8>, quema_t: f32,
    /// la red de neuronas: cuándo empezó a prenderse; los pulsos que corren por las líneas (línea, dónde, velocidad) y
    /// cuándo brilló cada soma
    pub red_t: Option<f32>, pulsos: Vec<(usize, f32, f32)>, soma_t: Vec<f32>,
    /// el cruce: dónde empezó, la cámara (x, y, alto, yaw, pitch) y Tom (x, y, alto)
    inicio: (f32, f32, f32), pub cam: [f32; 5], pub tom: [f32; 3], sono: u32,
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
            arma: None, en_mano: 0, cambio: None, barra: None, reposo: (0.0, 0, None), parts: vec![], azar: 0x9E37_79B9, quema: vec![0; QC * QF], quema_t: 0.0,
            red_t: None, pulsos: vec![], soma_t: vec![-10.0; 64], inicio: (0.0, 0.0, 0.0), cam: [0.0; 5], tom: [0.0; 3], sono: 0 }
    }
    fn f(&mut self) -> f32 { self.azar ^= self.azar << 13; self.azar ^= self.azar >> 17; self.azar ^= self.azar << 5; (self.azar % 1_000_000) as f32 / 1_000_000.0 }
}

/// suave de entrada y salida con un pasarse al final (la curva de la cámara: no lineal, nada robótica)
fn curva(u: f32) -> f32 { let u = u.clamp(0.0, 1.0); let s = u * u * u * (u * (6.0 * u - 15.0) + 10.0); s + 0.06 * (u * std::f32::consts::PI).sin() * u }
fn sum3(a: V3, b: V3, f: f32) -> V3 { [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f] }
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
        let techo: [f32; otro::LUCES] = std::array::from_fn(|k| c.luces_t.map_or(0.0, |t0| luces_techo(self.t - t0 - k as f32 * 0.42, k)));
        let tri = c.tri.map_or(false, |t0| { let e = self.t - t0; e > 0.0 && !(e < 0.35 && (e * 30.0) as i32 % 3 == 1) });
        let tom = if self.fase == Fase::Cruce && self.fase_t >= C_CORTE && self.fase_t < C_FIN {
            let e = self.fase_t - C_CORTE; Some((c.tom, tom_cuadro(e), 0.008 * (self.t * 1.7).sin()))
        } else { None };
        // (la red: cada grupo se prende cuando le llega la onda —parpadea al prenderse— y después respira despacio)
        let red: [f32; otro::GRUPOS] = std::array::from_fn(|g| c.red_t.map_or(0.0, |t0| {
            let e = self.t - t0 - g as f32 * 0.42; if e < 0.0 { return 0.0; }
            let titila = if e < 0.35 { if ((e * 26.0) as i32) % 3 == 1 { 0.15 } else { 1.0 } } else { 1.0 };
            (tramo(e, 0.0, 0.25) * 1.0 - 0.35 * tramo(e, 0.25, 1.2)) * titila + 0.08 * (self.t * 0.9 + g as f32 * 0.8).sin() + 0.0
        }).clamp(0.0, 1.0));
        let negra = if self.fase == Fase::Cruce { self.fase_t >= C_NEGRO } else { !self.portal_abierto() || self.en_otro() };
        let sala = matches!(self.fase, Fase::Otro | Fase::Cap4) && self.x > PUERTA_X + 0.4 && c.cerrada_t.map_or(false, |t0| self.t - t0 > 0.35);
        otro::Vista { domo: c.domo, red, techo, puerta, triangulo: tri, negra, lado, sala, arma: if c.arma.is_none() { Some(self.t * 95.0) } else { None }, tom }
    }
    /// ¿se ve el mundo verde? (en el cruce, mientras la puerta arde)
    pub fn c3_ve_mundo(&self) -> bool { !self.en_otro() || (self.fase == Fase::Cruce && self.fase_t < C_NEGRO + 0.2) }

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
        if e < C_CORTE {
            // entra un paso, se da vuelta en una curva suave (con un poco de inercia al final) y retrocede unos pasos
            // mirando la puerta: el mundo verde del que salió arde y se evapora; las cenizas caen a la nada
            self.sonido.lazo("portal_lazo", 0.6 * (1.0 - tramo(e, C_QUEMA, C_NEGRO)));
            let ent = sale(e / 0.9); let gira = curva((e - 0.6) / 2.0); let atras = curva((e - 1.9) / 2.5);
            let x = x0.max(nx - 0.1) + 1.6 * ent + 2.6 * atras; let y = y0 * (1.0 - ent);
            let yaw = 180.0 * gira + 6.0 * ((gira * std::f32::consts::PI).sin()); 
            let paso = (atras * 8.0).sin().abs() * 0.04;
            let mira_abajo = curva((e - C_NEGRO + 0.3) / 1.4);
            let pitch = -4.0 * (gira * std::f32::consts::PI).sin() + 2.0 * tramo(e, 2.4, 3.2) - 34.0 * mira_abajo;
            let tiembla = 0.35 * tramo(e, C_QUEMA, C_QUEMA + 0.6) * (1.0 - tramo(e, C_NEGRO - 0.6, C_NEGRO));
            self.c3.cam = [x, y, self.alto_ojo - paso + 0.03 * (1.0 - tramo(e, 0.0, 1.0)), yaw + tiembla * (e * 31.0).sin(), pitch + tiembla * (e * 27.0).cos()];
            self.roll = -5.0 * (gira * std::f32::consts::PI).sin() + 2.0 * (atras * 8.0 + 1.0).sin() * (1.0 - tramo(e, 4.2, 4.8)) * tramo(e, 1.9, 2.4);
            if e > C_QUEMA - 0.2 { suena(self, 1, "quemarse", 1.0); }
            if e > C_NEGRO - 0.5 { suena(self, 2, "cenizas", 0.9); }
            self.c3_quema_paso(dt, e);
        } else {
            // el corte: abajo a la derecha del comienzo del camino, mirando para arriba a Tom
            if self.c3.sono & (1 << 3) == 0 {
                self.c3.sono |= 1 << 3; self.c3.tom = [X0 + 7.6, 0.0, 0.0]; self.roll = 0.0;
                self.sonido.tocar("reforma", 0.9, 1.0); self.sonido.lazo("amb_vacio", 0.6); self.sonido.lazo("portal_lazo", 0.0);
            }
            let u = (e - C_CORTE) / (C_FIN - C_CORTE);
            let (tx, ty) = (self.c3.tom[0], self.c3.tom[1]);
            // (la cámara se acerca despacio y sube un poco cuando Tom mira arriba: se ve más domo)
            let sube = curva((e - C_PASA) / 2.5);
            let (cx, cy, ch) = (tx - 1.95 + 0.45 * curva(u), -2.3 + 0.25 * curva(u), -0.28 + 0.1 * sube);
            let (dx, dy, dh) = (tx + 0.4 - cx, ty - cy, 1.15 + 1.4 * sube - ch);
            self.c3.cam = [cx, cy, ch, dy.atan2(dx).to_degrees(), dh.atan2((dx * dx + dy * dy).sqrt()).to_degrees()];
            // Dippy: al lado; le da una vuelta alrededor del cuerpo y vuelve al lado
            let vuelta = curva((e - C_CORTE - 1.5) / 2.8);
            let a = std::f32::consts::FRAC_PI_2 + vuelta * std::f32::consts::TAU; let r = 0.95;
            self.dippy = [tx + r * a.cos() * 0.8, ty + r * a.sin(), 1.38 + 0.06 * (self.t * 1.8).sin() + 0.12 * (vuelta * std::f32::consts::PI).sin()];
            let tang = a + std::f32::consts::FRAC_PI_2;
            self.dippy_yaw = if vuelta > 0.0 && vuelta < 1.0 { tang.to_degrees() } else { (ty - self.dippy[1]).atan2(tx - self.dippy[0]).to_degrees() + 40.0 };
            if e > C_CORTE + 1.5 { suena(self, 4, "dippy_gira", 0.7); }
            let vuela = if vuelta > 0.02 && vuelta < 0.98 { 0.8 } else { 0.0 };
            self.dippy_animar(dt, vuela, 0.0);
            // (el polvo que cae y se vuelve cian)
            let n = (16.0 * dt + self.c3.f()) as usize;
            for _ in 0..n {
                let (r1, r2, r3) = (self.c3.f(), self.c3.f(), self.c3.f()); let t = self.t;
                self.c3.parts.push(Part { p: w(tx - 2.0 + 4.5 * r1, ty - 2.2 + 4.4 * r2, 3.2 + 1.5 * r3), v: w(0.02, 0.0, -0.32 - 0.2 * r3), t0: t, vida: 6.5, tam: [0.025, 0.045],
                    c0: [0.55, 0.55, 0.6, 0.0], c1: [0.35, 0.95, 1.0, 0.0], tile: 1.0, suma: true, grav: 0.0, frena: 0.0 });
            }
            if e > C_PASA - 0.05 { suena(self, 5, "pasa_particula", 1.0); }
            if e > C_DOMO { suena(self, 6, "domo_neuronas", 1.0); if self.c3.red_t.is_none() { self.c3.red_t = Some(self.t); } }
            self.c3.domo = 0.15 + 0.85 * tramo(e, C_DOMO, C_DOMO + 3.4);
            if e >= C_FIN {
                // vuelve la primera persona, parado donde estaba Tom, mirando al fondo
                self.x = tx; self.y = ty; self.yaw = 0.0; self.pitch = 0.0; self.roll = 0.0; self.c3.domo = 1.0; self.fov = FOV;
                self.dippy = [tx - 0.6, ty + 1.4, 1.42]; self.dippy_va = false;
                self.a_fase(Fase::Otro); self.poner_objetivo(T::VeALaPuerta, 0.6);
            }
        }
        if self.fase == Fase::Cruce { self.x = self.c3.cam[0]; self.y = self.c3.cam[1]; self.yaw = self.c3.cam[3]; self.pitch = self.c3.cam[4]; self.fov = if e >= C_CORTE { 52.0 } else { FOV }; }
        self.c3_red_paso(dt);
        self.c3_part_paso(dt);
    }
    /// cuándo empieza a arder cada celda de la puerta: de abajo hacia arriba, con el borde desparejo del ruido
    fn quema_t(&self, i: usize) -> f32 { let (_, h, th) = self.c3.celdas[i]; C_QUEMA + 1.55 * (h / 5.4).powf(0.85) + 0.35 * (th - 0.6) }
    /// la puerta arde: las celdas que se prenden dan calor; el calor sube de celda en celda (el fuego del DOOM de PSX:
    /// cada celda se lo pasa a la de arriba, enfriándose al azar y corrida por el viento): lenguas que lamen lo que todavía
    /// se ve del mundo verde. Saltan llamas, chispas y cenizas
    fn c3_quema_paso(&mut self, dt: f32, e: f32) {
        if e < C_QUEMA - 0.1 { return; }
        let nx = crate::campo::NEGRO.0 - 0.3;
        self.c3.quema_t += dt;
        while self.c3.quema_t > 1.0 / 30.0 {
            self.c3.quema_t -= 1.0 / 30.0;
            for i in 0..QC { for j in 0..QF {
                let u = (e - self.quema_t(i * QF + j)) / 0.5; let r = QF - 1 - j;
                if (0.0..1.0).contains(&u) { self.c3.quema[r * QC + i] = ((CALOR as f32) * (1.0 - 0.3 * u)) as u8; }
                else if (1.0..1.6).contains(&u) { self.c3.quema[r * QC + i] = ((CALOR as f32) * 0.55 * (1.6 - u) / 0.6) as u8; }
            } }
            // (el fuego del DOOM de PSX tal cual: de abajo hacia arriba, cada celda copia a la de arriba —corrida 0..2 por el
            // viento— y se enfría 0 o 1: así se forman lenguas enteras y no un granulado)
            for r in (1..QF).rev() { for i in 0..QC {
                let src = r * QC + i; let rr = (self.c3.f() * 3.0) as usize % 3;
                let dst = (src as isize - rr as isize + 1).clamp(QC as isize, (QC * QF - 1) as isize) as usize;
                self.c3.quema[dst - QC] = self.c3.quema[src].saturating_sub((rr & 1) as u8);
            } }
        }
        // las llamas, las chispas y las cenizas que salen de lo que arde
        let ardiendo: Vec<usize> = (0..self.c3.celdas.len()).filter(|&i| { let u = (e - self.quema_t(i)) / 0.5; (0.0..1.0).contains(&u) }).collect();
        if ardiendo.is_empty() && e > C_NEGRO + 0.5 { return; }
        let t = self.t;
        let n_llama = (190.0 * dt + self.c3.f()) as usize; let n_chispa = (70.0 * dt + self.c3.f()) as usize;
        let n_ceniza = ((if e < C_NEGRO + 0.8 { 95.0 } else { 30.0 }) * dt + self.c3.f()) as usize;
        for k in 0..(n_llama + n_chispa) {
            if ardiendo.is_empty() { break; }
            let i = ardiendo[(self.c3.f() * ardiendo.len() as f32) as usize % ardiendo.len()]; let (y, h, _) = self.c3.celdas[i];
            let (r1, r2, r3) = (self.c3.f(), self.c3.f(), self.c3.f());
            if k < n_llama {
                self.c3.parts.push(Part { p: w(nx + 0.05, y + (r1 - 0.5) * 0.1, h), v: w(0.15 * r2, (r1 - 0.5) * 0.3, 0.9 + 0.8 * r3), t0: t, vida: 0.35 + 0.35 * r2,
                    tam: [0.12 + 0.14 * r3, 0.05], c0: [1.0, 0.75, 0.3, 0.95], c1: [0.9, 0.18, 0.04, 0.0], tile: 3.0, suma: true, grav: -0.4, frena: 0.6 });
            } else {
                self.c3.parts.push(Part { p: w(nx + 0.1, y, h), v: w(0.6 + 1.6 * r1, (r2 - 0.5) * 1.4, 0.3 + 1.2 * r3), t0: t, vida: 0.7 + 0.9 * r2,
                    tam: [0.035 + 0.02 * r3, 0.01], c0: [1.0, 0.85, 0.45, 1.0], c1: [1.0, 0.35, 0.05, 0.0], tile: 0.0, suma: true, grav: 0.9, frena: 0.5 });
            }
        }
        // (las cenizas: copos grises que se sueltan de lo quemado y caen despacio, meciéndose, a la nada de abajo)
        for _ in 0..n_ceniza {
            let i = (self.c3.f() * self.c3.celdas.len() as f32) as usize % self.c3.celdas.len(); let (y, h, _) = self.c3.celdas[i];
            if e < self.quema_t(i) + 0.3 { continue; }
            let (r1, r2, r3) = (self.c3.f(), self.c3.f(), self.c3.f()); let g = 0.25 + 0.3 * r3;
            self.c3.parts.push(Part { p: w(nx + 0.15, y, h), v: w(0.35 + 0.9 * r1, (r2 - 0.5) * 0.6, -0.1 + 0.25 * r3), t0: t, vida: 3.5 + 2.0 * r2,
                tam: [0.03 + 0.03 * r3, 0.02], c0: [g, g * 0.97, g * 0.94, 0.9], c1: [g * 0.6, g * 0.6, g * 0.6, 0.0], tile: 1.0, suma: false, grav: 0.35, frena: 0.25 });
        }
    }
    /// la red de neuronas: los pulsos corren por las líneas de los grupos prendidos; al llegar al final, el soma brilla
    fn c3_red_paso(&mut self, dt: f32) {
        let Some(t0) = self.c3.red_t else { return };
        let n = self.otro.neuronas.lineas.len(); if n == 0 { return; }
        let prendido = |g: usize, t: f32| t - t0 - g as f32 * 0.42 > 0.3;
        let quiero = 70usize;
        while self.c3.pulsos.len() < quiero {
            let l = (self.c3.f() * n as f32) as usize % n; let g = self.otro.neuronas.lineas[l].1;
            if !prendido(g, self.t) { if self.c3.f() < 0.9 { break; } else { continue; } }
            let v = 3.0 + 5.0 * self.c3.f(); self.c3.pulsos.push((l, 0.0, v));
        }
        let mut fin = vec![];
        for (k, p) in self.c3.pulsos.iter_mut().enumerate() {
            let largo = (self.otro.neuronas.lineas[p.0].0.len() - 1) as f32;
            p.1 += p.2 * dt / 1.2; if p.1 >= largo { fin.push(k); }
        }
        for &k in fin.iter().rev() {
            let (l, _, _) = self.c3.pulsos.swap_remove(k);
            // (el soma más cercano al final de la línea brilla)
            let q = *self.otro.neuronas.lineas[l].0.last().unwrap();
            if let Some((i, _)) = self.otro.neuronas.somas.iter().enumerate().map(|(i, s)| (i, (s.0[0] - q[0]).powi(2) + (s.0[1] - q[1]).powi(2) + (s.0[2] - q[2]).powi(2))).min_by(|a, b| a.1.total_cmp(&b.1)) {
                if i < self.c3.soma_t.len() { self.c3.soma_t[i] = self.t; }
            }
        }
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
            self.c3.cerrada_t = Some(self.t); self.c3.luces_t = Some(self.t + 1.3);
            self.sonido.tocar("puerta_golpe", 1.0, 1.0); self.sacudir(1.0, 9.0);
            if let Some((t0, None, q)) = self.objetivo { self.objetivo = Some((t0, Some(self.t), q)); self.sonido.tocar("obj_hecho", 0.9, 1.0); }
        }
        if let Some(t0) = self.c3.luces_t { if self.t > t0 && self.c3.sono & (1 << 8) == 0 { self.c3.sono |= 1 << 8; self.sonido.tocar("luces_parpadeo", 0.9, 1.0); } }
        if let Some(t0) = self.c3.puerta_t { if self.t > t0 + 0.4 && self.c3.sono & (1 << 7) == 0 { self.c3.sono |= 1 << 7; self.sonido.tocar("puerta_abre", 1.0, 1.0); } }
        // (el aura de la pistola: chispas cian que suben)
        if self.c3.arma.is_none() {
            let n = (9.0 * dt + self.c3.f()) as usize;
            for _ in 0..n { let (a, r, h) = (self.c3.f() * 6.283, self.c3.f(), self.c3.f()); let t = self.t;
                self.c3.parts.push(Part { p: w(otro::ARMA.0 + a.cos() * 0.5 * r, otro::ARMA.1 + a.sin() * 0.5 * r, otro::ARMA_H - 0.5 + 0.5 * h), v: w(0.0, 0.0, 0.35 + 0.3 * r), t0: t, vida: 1.0 + r,
                    tam: [0.04, 0.0], c0: [0.4, 0.85, 1.0, 0.9], c1: [0.2, 0.4, 1.0, 0.0], tile: if r < 0.6 { 0.0 } else { 1.0 }, suma: true, grav: 0.0, frena: 0.5 }); }
        }
        // (el brillo de los pasos se apaga)
        for l in self.c3.luz_bal.iter_mut() { *l *= (-dt * 1.6).exp(); }
        // la barra y el cambio de mano
        if let Some((t0, nuevo)) = self.c3.cambio { if self.t - t0 > 0.3 && self.c3.en_mano != nuevo { self.c3.en_mano = nuevo; } if self.t - t0 > 0.75 { self.c3.cambio = None; } }
        self.c3_reposo();
        self.c3_red_paso(dt);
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
        if self.c3.parts.len() > 1400 { let n = self.c3.parts.len() - 1400; self.c3.parts.drain(0..n); }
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
        let cruce = self.fase == Fase::Cruce && self.fase_t < C_NEGRO + 0.3; let ec = self.fase_t;
        if self.c3.portal.is_some() && (!self.en_otro() || cruce) && pa > 0.0 {
            let (mut negro, mut borde) = (cab([0.0, 0.0, -1.0], [0.0, 1.0, 0.0]), cab([0.0, 0.0, -1.0], [0.0, 1.0, 0.0]));
            let nx = crate::campo::NEGRO.0 - 0.26; let cw = crate::campo::NEGRO.2 / 32.0;
            for (ci, &(y, h, th)) in self.c3.celdas.iter().enumerate() {
                let p = w(nx, y, h); let q = th - pa;
                if cruce {
                    // (ardiendo: lo que se prende se carboniza a negro; arriba el calor que sube, sumado; antes, un brillo)
                    let u = (ec - self.quema_t(ci)) / 0.5;
                    if q > 0.085 || u >= 0.55 { part(&mut negro, p, [0.0, 0.0, 0.0, 1.0], cw * 1.3, 1.0, 0.0); }
                    else if u > -0.35 { part(&mut borde, add(p, [-0.02, 0.0, 0.0]), [1.0, 0.45, 0.12, 0.22 * (1.0 + u / 0.35).min(1.0)], cw * 0.85, 1.0, 0.0); }
                    let (i, j) = (ci / QF, ci % QF); let calor = self.c3.quema[(QF - 1 - j) * QC + i];
                    if calor > 2 { let c = paleta(calor); part(&mut borde, add(p, [-0.03, 0.0, 0.0]), [c[0], c[1], c[2], ((calor as f32 - 2.0) / 12.0).min(0.62)], cw * 0.85, 1.0, 0.0); }
                    continue;
                }
                const B: f32 = 0.085;
                if q > B { part(&mut negro, p, [0.0, 0.0, 0.0, 1.0], cw * 1.3, 1.0, 0.0); }
                else if q > 0.0 {
                    // (el borde que arde: blanco en el filo, rosa y violeta hacia afuera; titila)
                    let k = q / B; part(&mut negro, p, [0.0, 0.0, 0.0, k], cw * 1.3, 1.0, 0.0);
                    let tit = 0.85 + 0.15 * ((t * 23.0 + y * 31.0 + h * 17.0).sin());
                    let col = if k < 0.3 { [1.0, 1.0, 1.0, 1.0] } else if k < 0.6 { [1.0, 0.55, 0.95, 0.85] } else { [0.6, 0.45, 1.0, 0.6] };
                    part(&mut borde, add(p, [-0.02, 0.0, 0.0]), [col[0] * tit, col[1] * tit, col[2] * tit, col[3]], cw * 0.95, 1.0, 0.0);
                    // (el halo iridiscente de afuera del borde, que cambia de rosa a cian a lo largo y con el tiempo)
                    if ((y * 13.0 + h * 7.0).sin() * 43758.5).fract().abs() < 0.3 {
                        let u = (h * 1.3 + y * 0.9 + t * 0.6).sin() * 0.5 + 0.5; let hc = mezcla([1.0, 0.35, 0.85, 0.2], [0.35, 0.9, 1.0, 0.2], u);
                        part(&mut borde, add(p, [-0.05, 0.0, 0.0]), hc, 0.2 + 0.12 * k, 1.0, 0.0);
                    }
                } else if q > -0.05 { part(&mut borde, add(p, [-0.02, 0.0, 0.0]), [0.75, 0.95, 1.0, 0.45 * (1.0 + q / 0.05)], cw * 0.85, 1.0, 0.0); }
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
            let p = w(otro::ARMA.0, otro::ARMA.1, otro::ARMA_H + 0.25); let l = 0.8 + 0.2 * (t * 3.0).sin();
            part(&mut suma, p, [0.25 * l, 0.6 * l, 1.0 * l, 0.45], 0.75, 1.0, 0.0);
            part(&mut suma, w(otro::ARMA.0, otro::ARMA.1, 0.33), [0.2, 0.55, 1.0, 0.3 * l], 1.6, 1.0, 2.0);
        }
        // la red de neuronas: los somas (un resplandor que late, más fuerte al llegarle un pulso) y los pulsos con su estela
        if let Some(t0) = self.c3.red_t {
            let red = &self.otro.neuronas;
            for (k, &(p, g, tam)) in red.somas.iter().enumerate() {
                let e = t - t0 - g as f32 * 0.42; if e < 0.0 { continue; }
                let flash = (-(t - self.c3.soma_t.get(k).copied().unwrap_or(-10.0)) * 3.0).exp();
                let l = tramo(e, 0.0, 0.4) * (0.45 + 0.15 * (t * 1.3 + k as f32).sin() + 0.8 * flash);
                part(&mut suma, p, [0.3 * l, 0.8 * l, 1.0 * l, 1.0], (0.55 + 0.35 * flash) * tam, 1.0, 0.0);
                part(&mut suma, p, [0.85 * l, 0.97 * l, 1.0 * l, 1.0], 0.16 * tam, 1.0, 0.0);
            }
            for &(l, s_, _) in &self.c3.pulsos {
                let pts = &red.lineas[l].0; let k = (s_ as usize).min(pts.len() - 2); let f = s_ - k as f32;
                for (j, atras) in [0.0f32, 0.35, 0.7].iter().enumerate() {
                    let ss = (s_ - atras).max(0.0); let k2 = (ss as usize).min(pts.len() - 2); let f2 = ss - k2 as f32;
                    let q = sum3(pts[k2], pts[k2 + 1], f2); let a = [1.0, 0.55, 0.25][j];
                    part(&mut suma, q, [0.6 * a, 0.95 * a, 1.0 * a, 1.0], [0.2, 0.15, 0.11][j], if j == 0 { 0.0 } else { 1.0 }, 0.0);
                }
                let _ = (k, f);
            }
        }
        // las motas: polvo cian muy tenue que flota alrededor (da profundidad al vacío)
        if self.en_otro() && !(self.fase == Fase::Cruce && self.fase_t < C_CORTE) && self.x < PUERTA_X + 0.5 {
            for k in 0..44u32 {
                let h = |s_: u32| (((k * 7919 + s_ * 104729) as f32 * 0.0001234).sin() * 43758.545).fract().abs();
                let dr = [0.12 * (h(4) - 0.5), 0.05 * (h(5) - 0.3), 0.12 * (h(6) - 0.5)];
                let pos: [f32; 3] = std::array::from_fn(|i| { let b = h(i as u32) * 16.0 + dr[i] * t; ojo[i] + ((b - ojo[i]).rem_euclid(16.0) - 8.0) });
                let a = 0.35 * (0.5 + 0.5 * (t * 0.7 + k as f32).sin());
                part(&mut suma, pos, [0.35 * a, 0.8 * a, 1.0 * a, 1.0], 0.022, 1.0, 0.0);
            }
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
        } else {
            x = x.min(SALA_X1 - 0.45); y = y.clamp(-SALA_Y + 0.45, SALA_Y - 0.45);
            // (el estrado redondo de la pistola)
            let (dx, dy) = (x - otro::ARMA.0, y - otro::ARMA.1); let d = (dx * dx + dy * dy).sqrt(); let rr = otro::ESTRADO_R + 0.35;
            if d < rr && d > 1e-3 { x = otro::ARMA.0 + dx / d * rr; y = otro::ARMA.1 + dy / d * rr; }
        }
        (x, y)
    }

    // ---------------------------------------------------------------------------------------------- el tacto ---
    /// el botón de la mano del otro lado: abrir la puerta o agarrar la pistola
    fn c3_boton(&self) -> Option<(f32, f32, f32, T)> {
        if self.fase != Fase::Otro { return None; }
        let (an, al) = self.pant; let (cx, cy, r) = (an * 0.5, al * 0.79, al * 0.095);
        if self.c3.puerta_t.is_none() && self.x > PUERTA_X - 3.2 && self.y.abs() < 1.6 && self.mira_a(w(PUERTA_X, 0.0, 1.4), 4.5) { return Some((cx, cy, r, T::Abrir)); }
        if self.c3.arma.is_none() && self.c3.cerrada_t.is_some() && self.mira_a(w(otro::ARMA.0, otro::ARMA.1, otro::ARMA_H), 3.4) { return Some((cx, cy, r, T::Agarrar)); }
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
                // (al final, el negro: las cenizas siguen cayendo y se funde)
                let n = tramo(e, C_CORTE - 0.7, C_CORTE - 0.1); if n > 0.0 { hud::rect(&mut v, 0.0, 0.0, ancho, alto, [0.0, 0.0, 0.0, n]); }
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
        if self.fase == Fase::Cruce { return Some(vec![]); }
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
    /// la pistola en la mano: apunta al centro (la mira); se mece al caminar y al girar, respira; al sacarla sube en un
    /// arco girando (y al guardarla baja igual); cada tanto un gesto de reposo: una animación por cuadros sacada de un
    /// video de IA (girarla en el dedo, mirarla de costado, mirarla de un lado y del otro), a 12 cuadros por segundo
    pub(super) fn c3_pistola(&self, ancho: f32, alto: f32, baja: f32) -> Vec<(i64, Vec<f32>)> {
        let a = (self.vel / 4.0).min(1.3) * 0.035 * alto; let f = self.paso;
        let bx = a * f.sin() * 0.6 + (self.t * 0.7).sin() * 0.006 * alto + (-self.giro_v * 0.0005 * alto).clamp(-0.05 * alto, 0.05 * alto);
        let by = a * f.cos().abs() + (self.t * 1.1).sin() * 0.008 * alto + baja;
        // (la pose quieta: su caja en la pantalla, corrida afuera abajo a la derecha —el brazo se corta en el borde— para que el
        // caño quede a la altura de la mira; al sacar o guardar, gira hasta 24° alrededor de la muñeca)
        let h = alto * 0.75; let wd = h * self.tx3_asp[0];
        let (x1, y1) = (ancho + bx + wd * 0.12, alto + by + h * 0.25); let r0 = [x1 - wd, y1 - h, wd, h];
        let giro = (baja / (alto * 0.85)).clamp(-0.3, 1.0) * 24.0; let (s, c) = giro.to_radians().sin_cos(); let (px, py) = (x1 - wd * 0.25, y1);
        let rot = |x: f32, y: f32| { let (dx, dy) = (x - px, y - py); ((px + dx * c - dy * s).round(), (py + dx * s + dy * c).round()) };
        let dibujar = |tex: i64, caja: [f32; 4], uv: [f32; 4]| -> (i64, Vec<f32>) {
            let (x0, y0, x1_, y1_) = (r0[0] + caja[0] * r0[2], r0[1] + caja[1] * r0[3], r0[0] + caja[2] * r0[2], r0[1] + caja[3] * r0[3]);
            let mut v = vec![]; quad_hud(&mut v, [rot(x0, y0), rot(x1_, y0), rot(x1_, y1_), rot(x0, y1_)], [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])], [1.0; 4]); (tex, v)
        };
        if let Some(t0) = self.c3.reposo.2 {
            let an = ARMA_ANIM[self.c3.reposo.1 as usize % 3]; let n = an[0] as usize;
            let k = ((self.t - t0) * 12.0) as usize;
            if n > 1 && k < n {
                let (cols, filas) = (an[1] as usize, an[2] as usize); let (cx, cy) = ((k % cols) as f32, (k / cols) as f32);
                let uv = [cx / cols as f32, cy / filas as f32, (cx + 1.0) / cols as f32, (cy + 1.0) / filas as f32];
                return vec![dibujar(self.tx3[3 + self.c3.reposo.1 as usize % 3], [an[3], an[4], an[5], an[6]], uv)];
            }
        }
        vec![dibujar(self.tx3[2], [0.0, 0.0, 1.0, 1.0], [0.0, 0.0, 1.0, 1.0])]
    }
    /// el gesto de reposo con la pistola en la mano (también en el capítulo 4)
    pub(super) fn c3_reposo(&mut self) {
        // el gesto de reposo con la pistola (cada 10 a 15 s, quieto o caminando)
        if self.c3.en_mano == 1 && self.c3.cambio.is_none() {
            let (prox, _, act) = self.c3.reposo;
            match act {
                Some(t0) => { let largo = (ARMA_ANIM[self.c3.reposo.1 as usize % 3][0] / 12.0).max(0.1); if self.t - t0 > largo { let r = self.c3.f(); self.c3.reposo = (self.t + 10.0 + 5.0 * r, 0, None); } }
                None if self.t > prox => {
                    // (entre los gestos que tienen su animación: uno al azar, que no sea el mismo de recién)
                    let hay: Vec<u8> = (0..3u8).filter(|&k| ARMA_ANIM[k as usize][0] > 1.0 && (k != self.c3.reposo.1 || self.c3.reposo.2.is_none() && false)).collect();
                    let hay = if hay.is_empty() { vec![0u8] } else { hay };
                    let cual = hay[(self.c3.f() * hay.len() as f32) as usize % hay.len()]; self.c3.reposo = (prox, cual, Some(self.t));
                    self.sonido.tocar(if cual == 0 { "giro_arma" } else { "inspeccion" }, 0.8, 1.0);
                }
                _ => {}
            }
        }
    }
    /// todo lo del capítulo 3 hecho (para empezar el capítulo 4 desde el menú): la pistola en la mano, la sala con luz
    pub(super) fn c3_listo_para_cap4(&mut self) {
        let t = self.t; let c = &mut self.c3;
        c.arma = Some(t - 10.0); c.en_mano = 1; c.cambio = None; c.barra = None;
        c.cerrada_t.get_or_insert(t - 10.0); c.luces_t.get_or_insert(t - 10.0); c.puerta_t.get_or_insert(t - 10.0);
        c.red_t.get_or_insert(t - 10.0); c.domo = 1.0; c.portal.get_or_insert(t - 10.0); c.tri.get_or_insert(t - 10.0); c.camino.get_or_insert(t - 10.0);
        c.prendidas = c.baldosas.len(); c.reposo = (t + 14.0, 0, None);
    }
    /// la pistola en la mano y ya sin el cambio ni la barra: ¿hace cuánto se agarró? (el capítulo 4 empieza solo)
    pub(super) fn c3_arma_hace(&self) -> Option<f32> { self.c3.arma.map(|a| self.t - a) }
    /// (para las pruebas: empezar ya un gesto de reposo con la pistola)
    /// (para las pruebas: saltar ya al otro lado, en la sala con las luces y la red prendidas y la puerta cerrada)
    pub fn c3_probar_otro(&mut self) {
        self.fase = Fase::Otro; self.cap2 = 4; self.c3.domo = 1.0; self.c3.portal = Some(self.t - 10.0); self.c3.camino = Some(self.t - 10.0);
        self.c3.prendidas = self.c3.baldosas.len(); self.c3.red_t = Some(self.t - 10.0); self.c3.tri = Some(self.t - 10.0);
        self.c3.puerta_t = Some(self.t - 10.0); self.c3.cerrada_t = Some(self.t - 8.0); self.c3.luces_t = Some(self.t - 7.0);
    }
    /// (para las pruebas: la pistola ya en la mano)
    pub fn c3_probar_arma(&mut self) { self.c3.arma = Some(self.t - 5.0); self.c3.en_mano = 1; }
    pub fn probar_reposo(&mut self, cual: u8) { self.c3.reposo = (self.t, cual, Some(self.t)); self.sonido.tocar(if cual == 0 { "giro_arma" } else { "inspeccion" }, 0.8, 1.0); }
    /// el sacudón de la cámara (el portazo)
    /// la luz del lugar: el vacío oscuro (con el azul del domo) o la sala (según sus luces)
    pub(super) fn c3_luz(&self) -> Luz {
        let adentro = self.x > PUERTA_X + 0.1 && matches!(self.fase, Fase::Otro | Fase::Cap4);
        let techo = if adentro { let t = self.c3_vista().techo; t.iter().sum::<f32>() / t.len() as f32 } else { 0.0 };
        let d = self.c3.domo;
        let amb = |c: [f32; 3], k: f32| lin3(c).map(|x| x * k);
        // (afuera, el azul del domo; con las luces de la sala prendidas, blanco parejo de tubos)
        let mez = |a: [f32; 3], b: [f32; 3], u: f32| [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
        let (ca, cb) = (mez([0.35, 0.6, 1.0], [0.92, 0.95, 1.0], techo), mez([0.25, 0.4, 0.6], [0.7, 0.72, 0.75], techo));
        Luz { sol: norm([0.3, 0.9, 0.2]), sol_c: amb([0.95, 0.97, 1.0], 0.1 + 0.6 * techo), amb_s: amb(ca, 0.3 + 0.3 * d + 0.75 * techo), amb_g: amb(cb, 0.14 + 0.14 * d + 0.55 * techo),
            nie: Niebla { c: [0.0, 0.004, 0.01], a: 30.0, b: 140.0, m: 1.0, s: [0.0; 3] }, expo: EXPO }
    }
}

/// una tira de luz del techo: parpadea (cada una a su manera) y queda prendida
fn luces_techo(e: f32, k: usize) -> f32 {
    if e < 0.0 { return 0.0; }
    const P: [[(f32, f32); 6]; 3] = [[(0.06, 1.0), (0.2, 0.0), (0.26, 0.7), (0.55, 0.0), (0.62, 1.0), (0.7, 0.2)],
                                    [(0.1, 0.5), (0.18, 0.0), (0.4, 1.0), (0.48, 0.0), (0.56, 0.4), (0.8, 0.0)],
                                    [(0.05, 1.0), (0.3, 0.0), (0.36, 1.0), (0.42, 0.0), (0.7, 0.6), (0.78, 0.0)]];
    for (hasta, l) in P[k % 3] { if e < hasta { return l; } }
    tramo(e, 0.8, 1.15)
}
/// qué cuadro de Tom en la toma de abajo (e: desde el corte): quieto mirando adelante; levanta la mano y se rasca;
/// baja la mano girando la cabeza, mira a la izquierda, a la derecha, vuelve al frente y, cuando se prende el domo,
/// mira para arriba
fn tom_cuadro(e: f32) -> usize {
    // (la hoja: 0 quieto, 1 levanta la mano, 2 y 3 se rasca, 4 mira a la izquierda, 5 de espaldas mirando adelante,
    // 6 mira a la derecha, 7 mira para arriba)
    if e < 1.0 { 0 } else if e < 1.3 { 1 } else if e < 3.3 { if ((e - 1.3) / 0.27) as i32 % 2 == 0 { 2 } else { 3 } }
    else if e < 3.7 { 5 } else if e < 4.9 { 4 } else if e < 6.2 { 6 } else if e < C_PASA - C_CORTE { 5 } else { 7 }
}
