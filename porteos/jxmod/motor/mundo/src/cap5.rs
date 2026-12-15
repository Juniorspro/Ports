//! El capítulo 5, «El dibujo» (ver CAPITULO5.md): las partes del capítulo que pasan adentro del dibujo de los hijos de
//! Tom (dibujo.rs). Comparte todo con el capítulo 4 (cap4.rs: la física, el jugador, el Moldeador, los diálogos, los
//! recuerdos); acá van la llegada (cae del cielo al papel), el río que arrastra lo que cae, los crayones que devuelven el
//! color de su zona, la goma gigante que barre el agujero del papel, la luz de día y el final por el sol.
use super::*;
use super::cap4::{Cap4, Etapa};
use crate::dibujo as db;
use crate::props::{Obj, Prop, Props};

impl Juego {
    pub(super) fn c5_historia(&mut self, c: &mut Cap4, dt: f32) {
        let t = self.t; let (px, py, ph) = (c.jug.pos[0], -c.jug.pos[2], c.jug.pos[1] - 0.95);
        // (el río: lo que cae al agua se lo lleva la corriente; afuera de la hoja se borra y se vuelve a dibujar)
        for o in &c.objs { for &id in &o.ids { if let Some(b) = c.fis.cuerpo_mut(id) {
            let x = b.pos[0] as f32; if x > db::RIO.0 && x < db::RIO.1 && b.pos[1] < -0.3 && !b.agarrado { b.despertar(); b.vel[2] = b.vel[2] * 0.9 - 3.0 * 0.1; b.vel[0] *= 0.95; }
        } } }
        // (la goma gigante: barre el agujero del papel; lo que toca se borra)
        let gy = if c.etapa == Etapa::Sol { db::goma_y(c.et_t) } else { None };
        let gx = db::goma_x();
        c.fis.poner(c.goma, [gx as f64, db::GOMA.2 as f64 * 0.5, -(gy.unwrap_or(-200.0)) as f64], [0.0, 0.0, 0.0, 1.0]);
        if let Some(gy) = gy {
            self.sonido.lazo("goma_lazo", (0.7 / (1.0 + ((py - gy).abs() + (px - gx).abs() * 0.5) * 0.08)).min(0.7));
            let mut i = 0; let mut borro = false;
            while i < c.objs.len() {
                let dentro = c.objs[i].ids.iter().any(|&id| c.fis.cuerpo(id).map_or(false, |b| { let (x, y) = (b.pos[0] as f32, -b.pos[2] as f32); (x - gx).abs() < db::GOMA.0 * 0.5 + 0.3 && (y - gy).abs() < db::GOMA.1 * 0.5 + 0.8 && (b.pos[1] as f32) < db::GOMA.2 }));
                if dentro && c.objs[i].prop != Prop::Baldosa {
                    let o = c.objs.remove(i); if let Some(b) = c.fis.cuerpo(o.ids[0]) { let p = [b.pos[0] as f32, b.pos[1] as f32, b.pos[2] as f32]; c.chispas(p, 14, [1.0, 0.6, 0.75, 1.0], 2.0, t); }
                    if c.mold.agarrado().map_or(false, |a| o.ids.contains(&a)) { c.mold.olvidar(&mut c.fis); }
                    Props::borrar(&mut c.fis, &o); if let Some(d) = o.disp { c.disp_cola.push((d, o.prop, t + 3.0)); } borro = true;
                } else { i += 1; }
            }
            if borro && t - c.goma_borro > 6.0 { c.goma_borro = t; self.sonido.tocar("borrar", 0.9, 0.7); c.decir_otra(75); }
        } else { self.sonido.lazo("goma_lazo", 0.0); }
        // los crayones: se toman al tocarlos; devuelven el color de su zona y abren su recuerdo
        for k in 0..3 {
            if c.crayon[k].is_some() { continue; }
            let toca = match k { 0 => c.etapa == Etapa::Rio, 1 => c.etapa == Etapa::Casa, _ => c.etapa == Etapa::Sol };
            if !toca { continue; }
            let (cx_, cy_, ch) = db::CRAYONES[k];
            if (px - cx_).hypot(py - cy_) < 1.3 && (ph + 1.0 - ch).abs() < 1.8 {
                c.crayon[k] = Some(t); c.color[k + 1] = Some(t); c.mold.soltar(&mut c.fis, false); c.linea = None; c.cola.clear(); self.sonido.callar();
                self.sonido.tocar("crayon", 1.0, 1.0); self.sonido.tocar("recuerdo_entra", 0.8, 1.0);
                let col = [[0.3, 0.6, 1.0, 1.0], [0.35, 0.85, 0.3, 1.0], [1.0, 0.85, 0.2, 1.0]][k];
                c.chispas(w(cx_, cy_, ch), 60, col, 4.0, t);
                c.recuerdo = Some((k + 3, 0.0));
                return;
            }
        }
        match c.etapa {
            Etapa::Dibujo => {
                // (la llegada: cae del cielo al papel; al tocarlo, el golpe y la charla)
                if c.jug.suelo && c.et_t > 0.4 && c.una_vez(20) {
                    self.sonido.tocar("papel_cae", 1.0, 1.0); self.sacudir(0.9, 6.0); c.chispas(w(px, py, 0.1), 30, [0.85, 0.85, 0.85, 1.0], 2.5, t);
                    for k in 54..60 { c.decir(k); } c.etapa = Etapa::Rio; c.et_t = 0.0; c.check = (w(db::LLEGADA.0 + 2.0, db::LLEGADA.1, 0.0), 0.0);
                    self.dippy = [self.x + 1.5, self.y + 1.0, 1.4];
                }
            }
            Etapa::Rio => {
                if c.mold.agarrado().map_or(false, |id| c.objs.iter().any(|o| o.prop == Prop::Regla && o.ids.contains(&id))) && c.et_t > 8.0 { c.decir(60); }
                if c.et_t > 100.0 { c.decir(61); }
            }
            Etapa::Casa => {
                if c.et_t > 2.0 { c.decir(67); }
                if c.et_t > 100.0 { c.decir(68); }
            }
            Etapa::Sol => {
                if c.et_t > 1.0 { c.decir(74); }
                if c.et_t > 120.0 { c.decir(76); }
                if ph > db::COLINA.3 - 0.4 && px > db::COLINA.0 && px < db::COLINA.1 && c.una_vez(21) { c.check = (w(db::COLINA.0 + 2.0, 0.0, db::COLINA.3), 0.0); }
                if ph > db::COLINA.3 - 0.4 && px > db::ISLA.0 && c.una_vez(22) { c.check = (w(db::ISLA.0 + 1.0, 0.0, db::COLINA.3), 0.0); }
            }
            Etapa::Fin5 => {
                // (el final: los colores de todo vuelven, el sol se abre, la charla y el cartel)
                if c.una_vez(23) { c.color[0] = Some(t); for k in 77..82 { c.decir(k); } self.sonido.tocar("portal_fin", 0.9, 1.0); }
                // (la cámara se da vuelta despacio: el dibujo entero se pinta mientras hablan)
                if c.fin_t.is_none() {
                    let o = self.ojo(); let p = w(2050.0, -4.0, 3.0); let d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
                    let (yw, pt) = ((-d[2]).atan2(d[0]).to_degrees(), d[1].atan2((d[0] * d[0] + d[2] * d[2]).sqrt()).to_degrees());
                    let k = (dt * 0.55 * (c.et_t / 2.0).min(1.0)).min(1.0); let dy = ((yw - self.yaw + 540.0) % 360.0) - 180.0;
                    self.yaw += dy * k; self.pitch += (pt - self.pitch) * k;
                }
                if c.cola.is_empty() && c.linea.is_none() && c.et_t > 3.0 && c.fin_t.is_none() {
                    c.fin_t = Some(t); c.jug.vel = [0.0; 3]; self.progreso = 12; self.progreso_sucio = true; self.objetivo_hecho();
                }
            }
            _ => {}
        }
    }
    /// después de un recuerdo del capítulo 5: lo que se dice y la parte que sigue
    pub(super) fn c5_fin_recuerdo(&mut self, c: &mut Cap4, k: usize) {
        let n = c.crayon.iter().filter(|f| f.is_some()).count();
        self.poner_objetivo([T::ObjColores0, T::ObjColores1, T::ObjColores2, T::ObjColores3][n.min(3)], 0.5);
        match k {
            3 => { c.decir(63); c.decir(64); c.decir(65); c.decir(66); self.c5_siguiente(c, Etapa::Casa); }
            4 => { c.decir(69); for q in 70..74 { c.decir(q); } self.c5_siguiente(c, Etapa::Sol); }
            _ => { self.c5_siguiente(c, Etapa::Fin5); }
        }
    }
    fn c5_siguiente(&mut self, c: &mut Cap4, e: Etapa) {
        let t = self.t; c.etapa = e; c.et_t = 0.0;
        for (p, x, y, h, g, d) in db::objetos(e as u8) { let ids = self.props.crear(&mut c.fis, p, w(x, y, h + p.medio_alto() + 0.02), g); c.objs.push(Obj { prop: p, ids, nace: t, disp: d, puzzle: true }); }
        match e { Etapa::Casa => { c.check = (w(2036.0, -4.0, 0.0), -20.0); self.poner_objetivo(T::ObjCasa, 6.0); } Etapa::Sol => { c.check = (w(2071.0, 8.0, 0.0), 0.0); self.poner_objetivo(T::ObjSol, 8.0); } _ => {} }
        self.progreso = self.progreso.max(e as u8 + 1); self.progreso_sucio = true;
    }

    // ------------------------------------------------------------------------------------------------ el dibujo ---
    pub(super) fn c5_items(&self, c: &Cap4, out: &mut Vec<ItemDin>) {
        let d = &self.dibujo; let t = self.t;
        let con_color = |z: u8| c.color[z as usize].is_some();
        for p in &d.piezas { let mut it = p.it.clone(); if con_color(p.zona) { it.mat = p.color; } out.push(it); }
        // (el agua: bandas de 8 m que corren río abajo)
        let (m, mg, mc) = d.m_agua; let mat = if con_color(1) { mc } else { mg };
        for k in 0..12 { let y = -44.0 + ((k as f32 * 8.0 + t * 2.5) % 96.0); if y > 44.0 { continue; }
            let mm = crate::decor::matriz(&crate::malla::ID3, [1.0; 3], [0.0, 0.0, -y]); out.push(ItemDin { m, s0: 0, sn: self.complejo_n(m), mat, mm, esf: [2025.5, db::RIO_AGUA, -y, 6.0], fl: 0, h: vec![] }); }
        // (la goma gigante, si está barriendo)
        if let Some(gy) = if c.etapa == Etapa::Sol { db::goma_y(c.et_t) } else { None } {
            let (m, mat) = d.m_goma; let p = w(db::goma_x(), gy, db::GOMA.2 * 0.5);
            out.push(ItemDin { m, s0: 0, sn: self.complejo_n(m), mat, mm: crate::decor::matriz(&crate::malla::ID3, [1.0; 3], p), esf: [p[0], p[1], p[2], 8.0], fl: 0, h: vec![] });
        }
        // (los crayones que faltan: flotan girando sobre su lugar)
        let (m, mats) = d.m_crayon;
        for k in 0..3 { if c.crayon[k].is_some() { continue; } let (x, y, h) = db::CRAYONES[k]; let p = w(x, y, h + 0.15 * (t * 1.6).sin());
            let mm = crate::decor::matriz(&crate::malla::mulr(&crate::malla::rot_y(t * 70.0), &crate::malla::rot_z(25.0)), [1.6; 3], p);
            out.push(ItemDin { m, s0: 0, sn: self.complejo_n(m), mat: mats[k], mm, esf: [p[0], p[1], p[2], 1.0], fl: 0, h: vec![] }); }
    }
    pub(super) fn c5_luz(&self, c: &Cap4) -> Luz {
        let amb = |col: [f32; 3], k: f32| lin3(col).map(|x| x * k);
        let color = c.color.iter().filter(|x| x.is_some()).count() as f32 / 4.0;
        Luz { sol: norm([0.4, 0.85, 0.3]), sol_c: amb([1.0, 0.96, 0.88], 0.62 + 0.2 * color), amb_s: amb([0.95, 0.97, 1.0], 0.72), amb_g: amb([0.92, 0.9, 0.86], 0.55),
            nie: Niebla { c: [0.9, 0.9, 0.92], a: 120.0, b: 600.0, m: 0.0, s: [0.0; 3] }, expo: EXPO }
    }
    /// las partículas propias del dibujo: el brillo de los crayones que faltan y el sol que se abre al final
    pub(super) fn c5_particulas(&self, c: &Cap4) -> Vec<(V3, [f32; 4], f32, bool)> {
        let t = self.t; let mut v = vec![];
        for k in 0..3 { if c.crayon[k].is_some() { continue; } let (x, y, h) = db::CRAYONES[k]; let col = [[0.3, 0.6, 1.0], [0.35, 0.85, 0.3], [1.0, 0.85, 0.2]][k]; let l = 0.55 + 0.25 * (t * 3.0).sin();
            v.push((w(x, y, h), [col[0] * l, col[1] * l, col[2] * l, 1.0], 1.1, true));
            for i in 0..8 { let a = t * 1.3 + i as f32 * 0.785; v.push((w(x + a.cos() * 0.7, y + a.sin() * 0.7, h + (a * 2.0).sin() * 0.3), [col[0], col[1], col[2], 1.0], 0.08, true)); } }
        if c.etapa == Etapa::Fin5 { let (sx, sh, sr) = db::SOL; let k = (c.et_t / 3.0).min(1.0); v.push((w(sx - 0.3, 0.0, sh), [1.0 * k, 0.97 * k, 0.85 * k, 1.0], sr * 2.6, true)); }
        v
    }
}
