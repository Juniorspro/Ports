//! Tus manos con la cámara en primera persona (mjxVista, mjxModelo, mjxMuneca, mjxPosarLado y mjxPosarBrazo de
//! manos_jx.js): la vista «Hands» con las dos manos copia las tuyas. La muñeca va adonde está tu mano frente a la cámara
//! (más cerca de la cámara = más lejos de los ojos, como estirar el brazo), la palma gira como la tuya y cada hueso de cada
//! dedo apunta como el tuyo (se usan las direcciones: el modelo no se estira). El brazo, con cinemática inversa de dos
//! huesos y el codo hacia afuera y abajo. La cámara del celular te mira de frente: se pasa a tus ojos con un giro de 180°
//! alrededor de la vertical. Si una mano se pierde, la del juego baja suave hasta salir de la vista. Hijo de vista.rs.
use super::*;
use crate::celu_ik::{self as ik, Esqueleto};

pub const PUNTOS: usize = 21;
/// los dedos (como se llaman los huesos de la vista) y sus 4 puntos del motor de manos
pub const DEDOS: [(&str, [usize; 4]); 5] = [("Thumb", [1, 2, 3, 4]), ("Index", [5, 6, 7, 8]), ("Middle", [9, 10, 11, 12]), ("Ring", [13, 14, 15, 16]), ("Pinky", [17, 18, 19, 20])];

/// una mano seguida (lo que hace falta del motor de manos): si es la derecha, el centro de la palma frente a la cámara (m)
/// y los 21 puntos en metros (ejes de la cámara: x derecha, y abajo, z lejos), centrados en la muñeca
#[derive(Clone, Debug)]
pub struct Seguida { pub derecha: bool, pub posicion: V, pub mundo: [V; PUNTOS] }

/// una mano ya en el mundo (el VR): la muñeca, hacia los dedos, hacia el índice y hacia dónde apunta cada hueso de cada
/// dedo (de a 3 por dedo, en el orden de DEDOS)
#[derive(Clone, Copy, Debug)]
pub struct ManoMundo { pub w: V, pub f: V, pub i: V, pub dedos: [V; 15] }

/// lo de cada lado, suavizado: la muñeca, hacia los dedos, hacia el índice, cada hueso de cada dedo y cuánto se ve
#[derive(Clone, Default)]
struct Lado { w: Option<V>, f: V, i: V, dedos: [Option<V>; 15], vis: f32 }

struct Esq<'a> { v: &'a mut Vista, n: &'a [String] }
impl Esqueleto for Esq<'_> {
    fn idx(&self, n: &str) -> Option<usize> { self.n.iter().position(|x| x == n) }
    fn pos(&self, i: usize) -> V { [self.v.w[i][12], self.v.w[i][13], self.v.w[i][14]] }
    fn qmundo(&self, i: usize) -> Q { m4quat(&self.v.w[i]) }
    fn qpadre(&self, i: usize) -> Q { let pa = self.v.pa[i]; if pa >= 0 { m4quat(&self.v.w[pa as usize]) } else { m4quat(&self.v.raiz) } }
    fn r(&self, i: usize) -> Q { self.v.r[i] }
    fn poner_r(&mut self, i: usize, q: Q) { self.v.r[i] = q; }
    fn actualizar(&mut self) { self.v.actualizar(); }
}
fn m4quat(m: &M4) -> Q {
    let c = |o: usize| { let v = [m[o], m[o + 1], m[o + 2]]; let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt().max(1e-12); [v[0] / l, v[1] / l, v[2] / l] };
    ik::q_base(c(0), c(4), c(8))
}
/// los ejes de la cámara del juego: adelante, arriba y la derecha (la del motor es −X local)
fn ejes(cq: Q) -> (V, V, V) {
    let (f, u) = (ik::qrot(cq, [0.0, 0.0, 1.0]), ik::qrot(cq, [0.0, 1.0, 0.0]));
    let mut r = ik::norm(ik::cruz(f, u)); if ik::dot(ik::qrot(cq, [-1.0, 0.0, 0.0]), r) < 0.0 { r = ik::esc(r, -1.0); }
    (f, u, r)
}
/// de los ejes de la cámara del celular (x derecha, y abajo, z lejos de la cámara) al mundo del juego. La de frente te mira:
/// giro de 180° alrededor de la vertical. La de atrás (el VR: el celular en el casco) mira para adelante, como tus ojos
fn dir((f, u, r): (V, V, V), d: V, atras: bool) -> V {
    let s = if atras { 1.0 } else { -1.0 };
    ik::add(ik::esc(r, s * d[0]), ik::add(ik::esc(u, -d[1]), ik::esc(f, s * d[2])))
}
fn mezcla(a: V, b: V, k: f32) -> V { ik::add(a, ik::esc(ik::sub(b, a), k)) }

/// las manos de primera persona que copian las tuyas
pub struct ManosJx { pub v: Vista, nombres: Vec<String>, base: (Vec<V>, Vec<Q>, Vec<V>), esc: Option<f32>, lados: [Lado; 2] }
impl ManosJx {
    /// la vista Hands con las dos manos (y la escena con lo que el motor todavía no tiene)
    pub fn cargar(paq: &mut Paquete, ya: &mut Cargados) -> Result<(ManosJx, Escena), String> {
        let (v, e) = Vista::cargar(paq, "Hands", "", 512, ya)?;
        let clave = crate::objetos::por_nombre(&paq.d).get("PhotonPlayer").cloned().ok_or("no está el PhotonPlayer")?;
        let arb = paq.d["pf"][&clave].as_array().ok_or("PhotonPlayer raro")?;
        let ws = arb.iter().position(|n| n["n"].as_str() == Some("WalkSway")).ok_or("no está WalkSway")? as i64;
        let i0 = arb.iter().position(|n| n["pa"].as_i64() == Some(ws) && n["n"].as_str() == Some("Hands")).ok_or("no están las manos")?;
        let nombres: Vec<String> = sub_arbol(arb, i0).iter().map(|x| x["n"].as_str().unwrap_or("").to_string()).collect();
        let base = (v.p.clone(), v.r.clone(), v.s.clone());
        Ok((ManosJx { v, nombres, base, esc: None, lados: Default::default() }, e))
    }
    fn idx(&self, n: &str) -> Option<usize> { self.nombres.iter().position(|x| x == n) }
    /// el modelo en la pose de reposo, con la raíz en `pos` girada con `q` y del tamaño de una mano de verdad (18,5 cm de la
    /// muñeca a la punta del mayor)
    fn modelo(&mut self, pos: V, q: Q) {
        self.v.p.clone_from(&self.base.0); self.v.r.clone_from(&self.base.1); self.v.s.clone_from(&self.base.2);
        if self.esc.is_none() {
            self.v.ubicar([0.0; 3], [0.0, 0.0, 0.0, 1.0], [0.0; 5], 0.0);
            let l = match (self.idx("RightHand"), self.idx("RightHandMiddle4").or(self.idx("RightHandMiddle3"))) {
                (Some(a), Some(b)) => { let (a, b) = (self.v.w[a], self.v.w[b]); ((a[12] - b[12]).powi(2) + (a[13] - b[13]).powi(2) + (a[14] - b[14]).powi(2)).sqrt() } _ => 0.05 };
            self.esc = Some(0.3 * 0.185 / if l > 0.0 { l } else { 0.05 });
        }
        let e = self.esc.unwrap_or(1.0);
        self.v.raiz = m4::mul(&trs(pos, q, [1.0; 3]), &trs([0.0; 3], [0.0, 0.0, 0.0, 1.0], [e; 3])); self.v.actualizar();
    }
    /// dónde va la muñeca: x e y como frente a la cámara; la distancia: más cerca de la cámara = más lejos de los ojos
    /// (con la de atrás —el VR—, la mano va donde está de verdad: la cámara está en tus ojos)
    fn muneca(cam: V, e: (V, V, V), m: &Seguida, atras: bool) -> V {
        let (f, u, r) = e; let p = m.posicion;
        let mut c = [0.0f32; 3]; for i in [0, 5, 9, 13, 17] { for k in 0..3 { c[k] += m.mundo[i][k] / 5.0; } }
        let palma = if atras { ik::add(cam, ik::add(ik::esc(r, p[0]), ik::add(ik::esc(u, -p[1]), ik::esc(f, p[2].clamp(0.12, 0.8))))) } else {
            let adelante = (0.34 + (0.42 - p[2]) * 0.9).clamp(0.18, 0.62);
            ik::add(cam, ik::add(ik::esc(r, -p[0] * 1.15), ik::add(ik::esc(u, -p[1] * 1.15 - 0.06), ik::esc(f, adelante))))
        };
        ik::add(palma, dir(e, ik::sub(m.mundo[0], c), atras))
    }
    /// cada cuadro: el modelo delante de la cámara y cada lado con su mano (None: se perdió y baja). Devuelve si se ve alguna
    /// `atras`: las manos vienen de la cámara de atrás (el VR)
    pub fn posar(&mut self, cam: V, cq: Q, manos: &[Seguida], dt: f32, atras: bool) -> bool {
        self.modelo(cam, cq);
        let e = ejes(cq); let dt = dt.clamp(0.0, 0.05);
        let der = manos.iter().position(|m| m.derecha); let izq = manos.iter().enumerate().position(|(k, m)| !m.derecha && Some(k) != der);
        let mut alguna = false;
        for (lado, s, m) in [(0usize, "Right", der.map(|k| manos[k].clone())), (1, "Left", izq.map(|k| manos[k].clone()))] {
            alguna |= self.posar_lado(lado, s, m.as_ref(), cam, e, dt, atras);
        }
        alguna
    }
    fn posar_lado(&mut self, lado: usize, s: &str, m: Option<&Seguida>, cam: V, e: (V, V, V), dt: f32, atras: bool) -> bool {
        let k = 1.0 - (-dt * 22.0).exp();
        {
            let l = &mut self.lados[lado];
            if let Some(m) = m {
                // (los ejes de la palma salen directo de los puntos: muñeca → nudillo del medio y meñique → índice)
                let w = Self::muneca(cam, e, m, atras); let wm = &m.mundo;
                let ft = ik::norm(dir(e, ik::sub(wm[9], wm[0]), atras)); let it = ik::norm(dir(e, ik::sub(wm[5], wm[17]), atras));
                match l.w { Some(lw) => { l.w = Some(mezcla(lw, w, k)); l.f = ik::norm(mezcla(l.f, ft, k)); l.i = ik::norm(mezcla(l.i, it, k)); } None => { l.w = Some(w); l.f = ft; l.i = it; } }
                for (d, (_, ids)) in DEDOS.iter().enumerate() { for j in 0..3 {
                    let t = ik::norm(dir(e, ik::sub(wm[ids[j + 1]], wm[ids[j]]), atras)); let key = d * 3 + j;
                    l.dedos[key] = Some(match l.dedos[key] { Some(x) => ik::norm(mezcla(x, t, k)), None => t });
                } }
                l.vis = (l.vis + dt * 4.0).min(1.0);
            } else {
                l.vis = (l.vis - dt * 2.5).max(0.0);
                let Some(lw) = l.w else { return false };
                l.w = Some(mezcla(lw, ik::add(lw, ik::esc(e.1, -0.6)), 1.0 - (-dt * 3.0).exp()));
            }
            if l.w.is_none() || l.vis <= 0.0 { return false; }
        }
        let l = self.lados[lado].clone(); self.posar_brazo(s, &l, e, 1.0, 1.0); true
    }
    /// el VR (vrBrazosDibujar): el modelo con la raíz en `pos` girada con `q` (la del cuerpo: sólo el rumbo), cada lado con
    /// su mano ya en el mundo o, si no se ve, el brazo escondido (colgando, mirando abajo se veía el corte del hombro del
    /// modelo, que es de primera persona). `kb`: cuánto más largos los brazos (de gorila) y `km` cuánto más grande la mano
    pub fn posar_mundo(&mut self, pos: V, q: Q, manos: [Option<ManoMundo>; 2], kb: f32, km: f32) -> bool {
        self.modelo(pos, q); let e = ejes(q); let mut alguna = false;
        for (k, s) in ["Right", "Left"].iter().enumerate() {
            match manos[k] {
                Some(m) => { let l = Lado { w: Some(m.w), f: m.f, i: m.i, dedos: m.dedos.map(Some), vis: 1.0 }; self.posar_brazo(s, &l, e, kb, km); alguna = true; }
                None => if let Some(sh) = self.idx(&format!("{s}Arm")) { self.v.s[sh] = [1e-4; 3]; self.v.actualizar(); },
            }
        }
        alguna
    }
    /// dónde quedan los hombros respecto de la raíz (metros, en sus ejes) y el largo de cada brazo (hombro → muñeca), con el
    /// modelo en reposo (mjxHombros): para que el VR no estire la mano más que el brazo
    pub fn hombros(&mut self) -> Option<[(V, f32); 2]> {
        self.modelo([0.0; 3], [0.0, 0.0, 0.0, 1.0]);
        let mut r = [([0.0; 3], 0.0); 2];
        for (k, s) in ["Right", "Left"].iter().enumerate() {
            let (sh, el, hd) = (self.idx(&format!("{s}Arm"))?, self.idx(&format!("{s}ForeArm"))?, self.idx(&format!("{s}Hand"))?);
            let p = |i: usize| [self.v.w[i][12], self.v.w[i][13], self.v.w[i][14]];
            r[k] = (p(sh), ik::largo(ik::sub(p(el), p(sh))) + ik::largo(ik::sub(p(hd), p(el))));
        }
        Some(r)
    }
    /// el brazo y la mano del lado `s` hacia lo que dice `l` (todo en el mundo); el codo va hacia afuera y abajo, y la muñeca
    /// no pasa del largo del brazo (estirado del todo, la mano queda en la punta)
    fn posar_brazo(&mut self, s: &str, l: &Lado, (f, u, r): (V, V, V), kb: f32, km: f32) {
        let _ = f;
        let n = |x: &str| format!("{s}{x}");
        let (Some(hand), Some(sh), Some(el), Some(mid), Some(ind), Some(pin)) = (self.idx(&n("Hand")), self.idx(&n("Arm")), self.idx(&n("ForeArm")), self.idx(&n("HandMiddle1")), self.idx(&n("HandIndex1")), self.idx(&n("HandPinky1"))) else { return };
        let Some(wrist) = l.w else { return };
        // (los brazos de gorila: el codo y la muñeca más lejos de su padre —la piel del brazo se estira entre los huesos— y la
        // mano más grande)
        if kb != 1.0 || km != 1.0 { for i in [el, hand] { self.v.p[i] = ik::esc(self.v.p[i], kb); } self.v.s[hand] = ik::esc(self.v.s[hand], km); self.v.actualizar(); }
        let dedos: Vec<(usize, usize, V)> = DEDOS.iter().enumerate().flat_map(|(d, (nd, _))| (1..=3).filter_map(move |j| Some((d, j, *nd)))).filter_map(|(d, j, nd)| {
            let (i1, i2) = (self.idx(&format!("{s}Hand{nd}{j}"))?, self.idx(&format!("{s}Hand{nd}{}", j + 1))?); Some((i1, i2, l.dedos[d * 3 + j - 1]?))
        }).collect();
        let nombres = self.nombres.clone(); let mut md = Esq { v: &mut self.v, n: &nombres };
        // la palma: la rotación que lleva la base de la mano del modelo (dedos, lado del índice) a la tuya
        let f0 = ik::norm(ik::sub(md.pos(mid), md.pos(hand))); let ir = ik::sub(md.pos(ind), md.pos(pin));
        let i0 = ik::norm(ik::sub(ir, ik::esc(f0, ik::dot(ir, f0)))); let ft = l.f; let it = ik::norm(ik::sub(l.i, ik::esc(ft, ik::dot(l.i, ft))));
        let qb = ik::q_base(f0, i0, ik::cruz(f0, i0)); let qt = ik::q_base(ft, it, ik::cruz(ft, it)); let qd = ik::qnorm(ik::qmul(qt, ik::qconj(qb)));
        let q_hand = ik::qnorm(ik::qmul(qd, md.qmundo(hand)));
        // el brazo: dos huesos desde el hombro del modelo, con el codo hacia afuera y abajo
        let lado = if s == "Right" { 1.0 } else { -1.0 };
        let s0 = md.pos(sh); let a = ik::largo(ik::sub(md.pos(el), s0)); let b = ik::largo(ik::sub(md.pos(hand), md.pos(el)));
        let dw = ik::sub(wrist, s0); let dist = ik::largo(dw).min((a + b) * 0.999).max(1e-4); let dn = ik::norm(dw);
        let polo = ik::norm(ik::add(ik::esc(r, 0.75 * lado), ik::esc(u, -0.65)));
        let cos_a = ((a * a + dist * dist - b * b) / (2.0 * a * dist).max(1e-6)).clamp(-1.0, 1.0); let alto = a * (1.0 - cos_a * cos_a).max(0.0).sqrt();
        let lat = ik::norm(ik::sub(polo, ik::esc(dn, ik::dot(polo, dn)))); let codo = ik::add(s0, ik::add(ik::esc(dn, a * cos_a), ik::esc(lat, alto)));
        let g = ik::desde(ik::norm(ik::sub(md.pos(el), s0)), ik::norm(ik::sub(codo, s0))); ik::girar(&mut md, sh, g);
        let g = ik::desde(ik::norm(ik::sub(md.pos(hand), md.pos(el))), ik::norm(ik::sub(wrist, md.pos(el)))); ik::girar(&mut md, el, g);
        ik::poner_q(&mut md, hand, q_hand);
        // los dedos: cada hueso apunta como el tuyo
        for (i1, i2, t) in dedos { let g = ik::desde(ik::norm(ik::sub(md.pos(i2), md.pos(i1))), t); ik::girar(&mut md, i1, g); }
    }
    /// lo que se dibuja (va pegado a la cámara: en la franja del arma, sin sombra)
    pub fn items(&self, out: &mut Vec<ItemDin>) { self.v.items(out); }
    /// (para las pruebas) dónde quedó un hueso
    pub fn punto_hueso(&self, n: &str) -> Option<V> { let i = self.idx(n)?; Some([self.v.w[i][12], self.v.w[i][13], self.v.w[i][14]]) }
}
