//! El Moldeador: la pistola del capítulo 3 es una physgun (la Physics Gun de nativo/src/armas.rs, las mismas cuentas).
//! Un toque agarra lo que está en la mira (hasta 30 m) y otro lo suelta; CONGELAR lo deja quieto en el aire; agarrar algo
//! congelado lo descongela; GIRAR hace que el arrastre gire el objeto; + y − lo alejan y acercan; LANZAR lo suelta con
//! fuerza hacia donde se mira. Lo agarrado va adonde se mira, con el mismo giro relativo a la cámara que cuando se agarró.
use crate::fisica::{qeje, qmul, rot, rot_inv, Fisica, OpUnion, Q, V};
use crate::mundo::Mundo;

/// lo agarrado: el cuerpo, a qué distancia, el punto agarrado (en el cuerpo) y el giro relativo a la cámara
pub struct Agarre { pub id: u32, pub dist: f32, rl: V, qrel: Q, pub desde: f32 }

#[derive(Default)]
pub struct Moldeador {
    pub agarre: Option<Agarre>,
    /// girando lo agarrado (el arrastre gira el objeto en vez de la cámara)
    pub rotar: bool,
    /// lo que tiene que sonar (nombre, volumen): lo toca el juego
    pub sonidos: Vec<(&'static str, f32)>,
    /// el último disparo (para el destello y el retroceso del arma en la mano) y si agarró algo
    pub tiro: f32, pub pego: bool,
}

fn v64(a: [f32; 3]) -> V { [a[0] as f64, a[1] as f64, a[2] as f64] }
fn qconj(q: Q) -> Q { [-q[0], -q[1], -q[2], q[3]] }
pub const ALCANCE: f64 = 30.0;

impl Moldeador {
    /// el punto agarrado en el mundo (la punta del haz)
    pub fn punto(&self, fis: &Fisica) -> Option<[f32; 3]> {
        let a = self.agarre.as_ref()?; let b = fis.cuerpo(a.id)?; let r = rot(b.q, a.rl);
        Some([(b.pos[0] + r[0]) as f32, (b.pos[1] + r[1]) as f32, (b.pos[2] + r[2]) as f32])
    }
    /// el toque de MOLDEAR: suelta si tiene algo; si no, agarra lo que se mira. `puede` dice si un cuerpo se deja agarrar
    /// (las puertas, los botones y el piso de vidrio no). Devuelve el cuerpo tocado aunque no se agarre (los botones de pared)
    pub fn disparo(&mut self, fis: &mut Fisica, mundo: &Mundo, ojo: [f32; 3], dir: [f32; 3], yaw: f32, t: f32, puede: &dyn Fn(u32) -> bool) -> Option<u32> {
        self.tiro = t;
        if self.agarre.is_some() { self.soltar(fis, false); return None; }
        let Some(h) = fis.rayo(mundo, v64(ojo), v64(dir), ALCANCE, &[]) else { self.pego = false; self.sonidos.push(("moldear_vacio", 0.5)); return None };
        let Some(id) = h.cuerpo else { self.pego = false; self.sonidos.push(("moldear_vacio", 0.5)); return None };
        if !puede(id) { self.pego = false; return Some(id); }
        let Some(b) = fis.cuerpo_mut(id) else { return None };
        if b.masa <= 0.0 { self.pego = false; return Some(id); }
        let estaba = b.congelado;
        b.congelado = false; b.despertar(); b.agarrado = true;
        let cam = qeje([0.0, 1.0, 0.0], (yaw as f64).to_radians());
        let rl = rot_inv(b.q, [h.p[0] - b.pos[0], h.p[1] - b.pos[1], h.p[2] - b.pos[2]]);
        self.agarre = Some(Agarre { id, dist: (h.t as f32).max(1.6), rl, qrel: qmul(qconj(cam), b.q), desde: t });
        self.pego = true; self.sonidos.push(("moldear", 0.75)); if estaba { self.sonidos.push(("descongelar", 0.6)); }
        Some(id)
    }
    /// soltar (o congelar ahí)
    pub fn soltar(&mut self, fis: &mut Fisica, congelar: bool) {
        let Some(a) = self.agarre.take() else { return };
        self.rotar = false;
        if let Some(b) = fis.cuerpo_mut(a.id) {
            b.agarrado = false;
            if congelar { b.congelado = true; b.vel = [0.0; 3]; b.ang = [0.0; 3]; } else { b.despertar(); }
        }
        self.sonidos.push(if congelar { ("congelar", 0.8) } else { ("soltar", 0.55) });
    }
    /// UNIR (la soldadura, como la de Garry's Mod): lo agarrado se une rígido a lo más cercano de `candidatos` que lo toque
    /// (las cajas a menos de 0,35 m) y se suelta. Devuelve los dos cuerpos unidos
    /// Si no toca ningún objeto pero está apoyado en el mapa (el papel, una pared), queda pegado ahí: fijo (devuelve (a, a))
    pub fn unir(&mut self, fis: &mut Fisica, mundo: &Mundo, candidatos: &[u32]) -> Option<(u32, u32)> {
        let a = self.agarre.as_ref()?.id; let ba = fis.cuerpo(a)?.aabb();
        let mut mejor: Option<(u32, f64)> = None;
        for &id in candidatos {
            if id == a { continue; } let Some(b) = fis.cuerpo(id) else { continue }; let bb = b.aabb();
            let gap = (0..3).map(|e| (bb[e] - ba[e + 3]).max(ba[e] - bb[e + 3])).fold(f64::MIN, f64::max).max(0.0);
            if gap < 0.35 && mejor.map_or(true, |m| gap < m.1) { mejor = Some((id, gap)); }
        }
        let Some((b, _)) = mejor else {
            // (pegado al papel: el mapa a menos de 0,35 m de su caja, abajo o a los costados)
            let c = [(ba[0] + ba[3]) * 0.5, (ba[1] + ba[4]) * 0.5, (ba[2] + ba[5]) * 0.5];
            let h = [(ba[3] - ba[0]) * 0.5, (ba[4] - ba[1]) * 0.5, (ba[5] - ba[2]) * 0.5];
            let toca = [([0.0, -1.0, 0.0], h[1]), ([1.0, 0.0, 0.0], h[0]), ([-1.0, 0.0, 0.0], h[0]), ([0.0, 0.0, 1.0], h[2]), ([0.0, 0.0, -1.0], h[2])].iter()
                .any(|&(d, m)| mundo.rayo([c[0] as f32, c[1] as f32, c[2] as f32], d, (m + 0.35) as f32).is_some());
            if !toca { self.sonidos.push(("moldear_vacio", 0.6)); return None; }
            self.soltar(fis, true); self.sonidos.pop(); self.sonidos.push(("unir", 0.9));
            return Some((a, a));
        };
        let (pa, pb) = (fis.cuerpo(a)?.pos, fis.cuerpo(b)?.pos);
        let punto = [(pa[0] + pb[0]) * 0.5, (pa[1] + pb[1]) * 0.5, (pa[2] + pb[2]) * 0.5];
        let d = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]]; let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt().max(1e-6);
        // (lo soldado no choca entre sí, como en Garry's Mod: si no, el choque y la soldadura se pelean y tiemblan)
        if let Some(x) = fis.cuerpo_mut(a) { x.no_choca.push(b); } if let Some(x) = fis.cuerpo_mut(b) { x.no_choca.push(a); }
        fis.unir(a, b, punto, [d[0] / l, d[1] / l, d[2] / l], OpUnion { swing: 0.0, twist: 0.0, ..Default::default() });
        self.soltar(fis, false); self.sonidos.pop(); self.sonidos.push(("unir", 0.9));
        Some((a, b))
    }
    /// lanzar: lo suelta con un empujón hacia donde se mira (más fuerte cuanto más liviano, con tope)
    pub fn lanzar(&mut self, fis: &mut Fisica, dir: [f32; 3]) {
        let Some(a) = self.agarre.take() else { return };
        self.rotar = false;
        if let Some(b) = fis.cuerpo_mut(a.id) {
            b.agarrado = false; b.despertar();
            let k = (900.0 / b.masa.max(5.0)).min(22.0);
            for e in 0..3 { b.vel[e] += dir[e] as f64 * k; }
        }
        self.sonidos.push(("lanzar", 0.8));
    }
    /// lo agarrado va adonde se mira (antes de cada paso de la física)
    pub fn paso(&mut self, fis: &mut Fisica, dt: f32, ojo: [f32; 3], dir: [f32; 3], yaw: f32) {
        if dt <= 0.0 { return; }
        let (o, f, dt) = (v64(ojo), v64(dir), dt as f64);
        let Some(a) = &self.agarre else { return };
        let Some(b) = fis.cuerpo_mut(a.id) else { self.agarre = None; return };
        let meta = [o[0] + f[0] * a.dist as f64, o[1] + f[1] * a.dist as f64, o[2] + f[2] * a.dist as f64];
        let r = rot(b.q, a.rl); let dv = [meta[0] - b.pos[0] - r[0], meta[1] - b.pos[1] - r[1], meta[2] - b.pos[2] - r[2]];
        b.agarrado = true; b.congelado = false; b.despertar();
        let k = (1.0 / dt).min(14.0); b.vel = [dv[0] * k, dv[1] * k, dv[2] * k];
        let vm = (b.vel[0] * b.vel[0] + b.vel[1] * b.vel[1] + b.vel[2] * b.vel[2]).sqrt(); if vm > 30.0 { for e in 0..3 { b.vel[e] *= 30.0 / vm; } }
        let qm = qmul(qeje([0.0, 1.0, 0.0], (yaw as f64).to_radians()), a.qrel);
        let mut dq = qmul(qm, qconj(b.q)); if dq[3] < 0.0 { dq = [-dq[0], -dq[1], -dq[2], -dq[3]]; }
        let k = 2.0 / dt * 0.35; b.ang = [dq[0] * k, dq[1] * k, dq[2] * k];
    }
    /// girar lo agarrado con el arrastre (en píxeles de la pantalla, alto `h`)
    pub fn rotar_por(&mut self, dx: f32, dy: f32, h: f32) {
        let Some(a) = self.agarre.as_mut() else { return };
        let k = 0.006 * 800.0 / h.max(1.0);
        let qy = qeje([0.0, 1.0, 0.0], (dx * k) as f64); let qx = qeje([1.0, 0.0, 0.0], (dy * k) as f64);
        a.qrel = qmul(qmul(qy, qx), a.qrel);
    }
    /// + y −: más lejos o más cerca (entre 1,6 y 30 m)
    pub fn distancia(&mut self, d: f32) { if let Some(a) = self.agarre.as_mut() { a.dist = (a.dist + d).clamp(1.6, ALCANCE as f32); } }
    /// (para las pruebas) lo agarrado con el giro `yaw_obj` en el mundo mirando con `yaw_cam`, y a esa distancia
    pub fn fijar(&mut self, yaw_cam: f32, yaw_obj: Option<f32>, dist: Option<f32>) {
        let Some(a) = self.agarre.as_mut() else { return };
        if let Some(g) = yaw_obj { let cam = qeje([0.0, 1.0, 0.0], (yaw_cam as f64).to_radians()); a.qrel = qmul(qconj(cam), qeje([0.0, 1.0, 0.0], (g as f64).to_radians())); }
        if let Some(d) = dist { a.dist = d.clamp(1.0, ALCANCE as f32); }
    }
    pub fn agarrado(&self) -> Option<u32> { self.agarre.as_ref().map(|a| a.id) }
    /// soltar sin sonido (se borró, se cayó al vacío, cambió de sala)
    pub fn olvidar(&mut self, fis: &mut Fisica) {
        if let Some(a) = self.agarre.take() { if let Some(b) = fis.cuerpo_mut(a.id) { b.agarrado = false; b.despertar(); } }
        self.rotar = false;
    }
}
