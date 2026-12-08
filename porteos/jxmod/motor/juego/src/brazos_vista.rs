//! Los brazos de tu personaje en primera persona con un arma de afuera (las de M9K): las manos agarran el arma igual
//! que en tercera persona —la pose de las dos manos y de cada hueso de cada dedo se copia relativa al arma— y el arma va
//! delante de la cámara; los hombros van pegados a la cámara y los codos se doblan solos (dos huesos, hacia afuera y
//! abajo). Se dibujan sólo los brazos: el resto del cuerpo se achica a un punto detrás de la cámara. Así son los brazos
//! de la skin que tengas, con sus dedos. Hijo de personaje.rs.
use super::*;
use crate::celu_ik::{self as ik, Esqueleto};

const LADOS2: [&str; 2] = ["Right", "Left"];
const DEDOS_N: [&str; 5] = ["Thumb", "Index", "Middle", "Ring", "Pinky"];

/// la mano de un lado copiada al arma: la muñeca, hacia los dedos, hacia el índice y cada hueso de cada dedo
struct ManoAg { w: V, f: V, i: V, dedos: [Option<V>; 15] }

#[allow(dead_code)]
fn punto(m: &M4, p: V) -> V { [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]] }
fn dirm(m: &M4, d: V) -> V { ik::norm([m[0] * d[0] + m[4] * d[1] + m[8] * d[2], m[1] * d[0] + m[5] * d[1] + m[9] * d[2], m[2] * d[0] + m[6] * d[1] + m[10] * d[2]]) }

impl Personaje {
    /// el brazo del lado `s` (en el espacio del personaje) a la mano `l`, con el codo hacia `polo`
    fn brazo_a(&mut self, s: &str, l: &ManoAg, polo: V) {
        let n = |t: &str| format!("{s}{t}");
        let (Some(hand), Some(sh), Some(el), Some(mid), Some(ind), Some(pin)) = (self.idx(&n("Hand")), self.idx(&n("Arm")), self.idx(&n("ForeArm")), self.idx(&n("HandMiddle1")), self.idx(&n("HandIndex1")), self.idx(&n("HandPinky1")).or_else(|| self.idx(&n("HandRing1")))) else { return };
        let f0 = ik::norm(ik::sub(self.pos(mid), self.pos(hand))); let ir = ik::sub(self.pos(ind), self.pos(pin));
        let i0 = ik::norm(ik::sub(ir, ik::esc(f0, ik::dot(ir, f0)))); let ft = l.f; let it = ik::norm(ik::sub(l.i, ik::esc(ft, ik::dot(l.i, ft))));
        let qd = ik::qnorm(ik::qmul(ik::q_base(ft, it, ik::cruz(ft, it)), ik::qconj(ik::q_base(f0, i0, ik::cruz(f0, i0)))));
        let q_hand = ik::qnorm(ik::qmul(qd, self.qmundo(hand)));
        let s0 = self.pos(sh); let a = ik::largo(ik::sub(self.pos(el), s0)); let b = ik::largo(ik::sub(self.pos(hand), self.pos(el)));
        let dw = ik::sub(l.w, s0); let dist = ik::largo(dw).min((a + b) * 0.999).max(1e-4); let dn = ik::norm(dw);
        let cos_a = ((a * a + dist * dist - b * b) / (2.0 * a * dist).max(1e-6)).clamp(-1.0, 1.0); let alto = a * (1.0 - cos_a * cos_a).max(0.0).sqrt();
        let lat = ik::norm(ik::sub(polo, ik::esc(dn, ik::dot(polo, dn)))); let codo = ik::add(s0, ik::add(ik::esc(dn, a * cos_a), ik::esc(lat, alto)));
        let g = ik::desde(ik::norm(ik::sub(self.pos(el), s0)), ik::norm(ik::sub(codo, s0))); ik::girar(self, sh, g);
        let g = ik::desde(ik::norm(ik::sub(self.pos(hand), self.pos(el))), ik::norm(ik::sub(l.w, self.pos(el)))); ik::girar(self, el, g);
        ik::poner_q(self, hand, q_hand);
        for (d, nd) in DEDOS_N.iter().enumerate() { for j in 1..=3 {
            let (Some(i1), Some(i2), Some(t)) = (self.idx(&format!("{s}Hand{nd}{j}")), self.idx(&format!("{s}Hand{nd}{}", j + 1)), l.dedos[d * 3 + j - 1]) else { continue };
            let g = ik::desde(ik::norm(ik::sub(self.pos(i2), self.pos(i1))), t); ik::girar(self, i1, g);
        } }
    }
    /// ver arriba: las manos ya en el mundo (muñeca, hacia los dedos, hacia el índice y cada hueso de cada dedo); `cam`/`cq`:
    /// la cámara. Devuelve si dibujó
    pub fn brazos_vista(&mut self, manos: [Option<crate::vista::manos_vista::ManoMundo>; 2], cam: V, cq: Q, out: &mut Vec<ItemDin>) -> Option<[f32; 2]> {
        let (Some(rs), Some(ls)) = (self.idx("RightArm"), self.idx("LeftArm")) else { return None };
        manos[0]?;
        let manos = manos.map(|m| m.map(|m| ManoAg { w: m.w, f: m.f, i: m.i, dedos: m.dedos.map(Some) }));
        let guardado = (self.r.clone(), self.w.clone());
        // (el cuerpo pegado a la cámara: el medio de los hombros 22 cm abajo y 9 cm atrás de los ojos, girado como la cámara)
        let (f, u) = (ik::qrot(cq, [0.0, 0.0, 1.0]), ik::qrot(cq, [0.0, 1.0, 0.0])); let rgt = ik::norm(ik::cruz(f, u));
        let rgt = if ik::dot(ik::qrot(cq, [-1.0, 0.0, 0.0]), rgt) < 0.0 { ik::esc(rgt, -1.0) } else { rgt };
        let mc = ik::esc(ik::add(self.pos(rs), self.pos(ls)), 0.5);
        let dest = ik::add(cam, ik::add(ik::esc(u, -0.22), ik::esc(f, -0.09)));
        let bv = m4::mul(&trs(dest, cq, [1.0; 3]), &trs(ik::esc(mc, -1.0), [0.0, 0.0, 0.0, 1.0], [1.0; 3]));
        let bi = m4::inv(&bv);
        // (las manos al espacio del personaje; el codo hacia afuera y abajo de la cámara)
        let pl = |v: V| punto(&bi, v); let dl = |v: V| dirm(&bi, v); let mut err = [0.0f32; 2];
        for (k, s) in LADOS2.iter().enumerate() {
            let Some(m) = &manos[k] else { continue };
            let lado = if k == 0 { 1.0 } else { -1.0 };
            // (`w` es el medio de la palma: la muñeca queda atrás, a media mano —con el largo de la mano de esta skin—)
            let (Some(h), Some(md_)) = (self.idx(&format!("{s}Hand")), self.idx(&format!("{s}HandMiddle1"))) else { continue };
            let lp = 0.5 * ik::largo(ik::sub(self.pos(md_), self.pos(h)));
            let (fl, palma) = (dl(m.f), pl(m.w));
            let l = ManoAg { w: ik::sub(palma, ik::esc(fl, lp)), f: fl, i: dl(m.i), dedos: m.dedos.map(|d| d.map(&dl)) };
            let polo = dl(ik::norm(ik::add(ik::esc(rgt, 0.75 * lado), ik::esc(u, -0.65))));
            self.brazo_a(s, &l, polo);
            // (cuánto quedó la palma del lugar pedido: si el brazo no llega, se ve acá)
            err[k] = ik::largo(ik::sub(ik::esc(ik::add(self.pos(h), self.pos(md_)), 0.5), palma));
        }
        // (los brazos: desde cada hombro para abajo; lo demás, a un punto detrás de la cámara)
        let n = self.w.len(); let mut brazo = vec![false; n];
        for i in 0..n { let mut j = i as i32; while j >= 0 { if j as usize == rs || j as usize == ls { brazo[i] = true; break; } j = self.pa[j as usize]; } }
        let atras = ik::add(cam, ik::esc(f, -0.35));
        let colapso = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, atras[0], atras[1], atras[2], 1.0];
        for pz in &self.pieles {
            let mut h = Vec::with_capacity(pz.bo.len().max(1) * 12);
            for (b, &bi_) in pz.bo.iter().take(56).enumerate() {
                // (la pose de enlace viene en filas, como en calcular_paleta)
                let bp = pz.bp.get(b).copied().unwrap_or_else(m4::id);
                let bc: M4 = [bp[0], bp[4], bp[8], bp[12], bp[1], bp[5], bp[9], bp[13], bp[2], bp[6], bp[10], bp[14], bp[3], bp[7], bp[11], bp[15]];
                let wm = if bi_ >= 0 && brazo[bi_ as usize] { m4::mul(&bv, &m4::mul(&self.w[bi_ as usize], &bc)) } else { colapso };
                for r in 0..3 { for c in 0..4 { h.push(wm[c * 4 + r]); } }
            }
            if h.is_empty() { continue; }
            for &(s0, sn, mat) in &pz.partes { out.push(ItemDin { m: pz.m, s0, sn, mat, mm: m4::id(), esf: [cam[0], cam[1], cam[2], 1.5], fl: jxmotor::escena::FL_SIN_SOMBRA | jxmotor::escena::FL_ARMA, h: h.clone() }); }
        }
        self.r = guardado.0; self.w = guardado.1;
        Some(err)
    }
}
