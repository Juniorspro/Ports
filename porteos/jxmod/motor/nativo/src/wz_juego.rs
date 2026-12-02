//! Lo de Warzone en el juego nativo: el blindaje de placas (hasta 3 de 50; el botón «Placa» pone una en 1,1 s y hay
//! repuestos que vuelven de a uno), la vida que se regenera sola a los 5 s sin daño y el retroceso que se recupera solo
//! al dejar de tirar (lo demás —sprint táctico, cancelar el deslizamiento, trepar— está en jugador.rs). Hijo de comun.rs.
use super::*;

/// lo que blinda una placa y cuántas entran
pub const PLACA: f32 = 50.0;
pub const PLACAS_MAX: f32 = 3.0;
/// cuántas placas de repuesto se llevan como mucho y cada cuánto vuelve una (segundos)
const REPUESTOS: u32 = 5;
const REPUESTO_CADA: f32 = 25.0;

impl Juego {
    /// el daño pasa primero por el blindaje; devuelve lo que llega a la vida
    pub(super) fn wz_absorber(&mut self, dan: f32) -> f32 {
        self.jug.sin_dano = 0.0;
        let antes = self.jug.blindaje; let a = dan.min(antes).max(0.0); self.jug.blindaje -= a;
        // (se rompe una placa: el ruido de fierro)
        if a > 0.0 && (antes / PLACA).ceil() > (self.jug.blindaje / PLACA).ceil() { self.sonido.tocar("CB_Impact1", 0.7, 1.25, None); }
        dan - a
    }
    pub(super) fn wz_paso(&mut self, dt: f32) {
        if self.mapa.is_none() || self.muerto { return; }
        let j = &mut self.jug; j.sin_dano += dt;
        if j.vida > 0.0 && j.vida < 100.0 && j.sin_dano > 5.0 { j.vida = (j.vida + 45.0 * dt).min(100.0); }
        if j.placas < REPUESTOS { self.jg.placa_rep += dt; if self.jg.placa_rep >= REPUESTO_CADA { self.jg.placa_rep = 0.0; j.placas += 1; } } else { self.jg.placa_rep = 0.0; }
        if let Some(t) = self.jg.placa_t {
            let t = t - dt;
            if t > 0.0 { self.jg.placa_t = Some(t); } else {
                self.jg.placa_t = None;
                if j.placas > 0 && j.blindaje < PLACA * PLACAS_MAX { j.placas -= 1; j.blindaje = (j.blindaje + PLACA).min(PLACA * PLACAS_MAX); self.sonido.tocar("Akreloadcliponly", 0.8, 0.9, None); }
            }
        }
        // (el retroceso: lo que subió la mira baja solo al dejar de tirar, como Warzone; y la dispersión se achica)
        let a = &mut self.armas; a.retro_t += dt; a.bloom = (a.bloom - dt * 1.8).max(0.0);
        if a.retro_t > 0.12 && a.retro_acum > 0.0 { let r = (a.retro_acum * (1.0 - (-dt * 7.0).exp())).max(0.0); a.retro_acum -= r; self.jug.pitch -= r * 0.75; if a.retro_acum < 1e-4 { a.retro_acum = 0.0; } }
    }
    /// el botón «Placa»
    pub(super) fn wz_placa(&mut self) {
        if self.jg.placa_t.is_some() { return; }
        if self.jug.blindaje >= PLACA * PLACAS_MAX - 0.5 { self.avisar("El blindaje está lleno".into()); return; }
        if self.jug.placas == 0 { self.avisar("No te quedan placas".into()); return; }
        self.jg.placa_t = Some(1.1); self.sonido.tocar("grabholster", 0.7, 1.0, None);
    }
    /// el blindaje en el HUD (arriba de la vida): tres franjas celestes y las placas de repuesto
    pub(super) fn wz_hud(&self, l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, bw: f32, bh: f32) {
        let ver = self.jug.blindaje > 0.0 || self.jg.placa_t.is_some() || matches!(self.armas.def().tipo, "bala" | "perdigones") || self.en_red.red.sala.as_ref().map(|s| s.pvp).unwrap_or(false);
        if !ver { return; }
        let (g, h) = (bh * 0.18, bh * 0.42); let sw = (bw - g * 2.0) / 3.0; let yy = y - h - bh * 0.28;
        for k in 0..3 {
            let xx = x + k as f32 * (sw + g); let f = ((self.jug.blindaje - k as f32 * PLACA) / PLACA).clamp(0.0, 1.0);
            l.caja(u, xx, yy, sw, h, h * 0.35, [0.06, 0.12, 0.22, 0.6]);
            if f > 0.0 { l.caja(u, xx, yy, (sw * f).max(h * 0.7), h, h * 0.35, [0.32, 0.7, 1.0, 0.95]); }
        }
        // (poniendo una placa: lo que falta, encima de la franja que se llena)
        if let Some(t) = self.jg.placa_t { let k = (self.jug.blindaje / PLACA).floor().min(2.0); let xx = x + k * (sw + g); l.caja(u, xx, yy, sw * (1.0 - t / 1.1).clamp(0.0, 1.0), h, h * 0.35, [1.0, 1.0, 1.0, 0.55]); }
        let tv = h * 1.15; let txt = format!("{}", self.jug.placas); l.texto(u, x + bw + bh * 0.35, yy - (tv - h) / 2.0, tv, [0.75, 0.9, 1.0, 0.95], &txt);
    }
}
