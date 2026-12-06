//! El panel del dueño (con el código secreto en el botón JBuddy —el mismo de la app; en el código sólo está su SHA-256—):
//! elegir cualquiera de los 22 JBuddys (Vick incluido), su fase y su nivel, y llevarlo con vos. La elección queda guardada
//! (datos/jb_eleccion.json) y la cuenta vinculada no la pisa; con «Código» se vuelve a poner un código de la app.
use super::*;

const HASH_DUENO: &str = "f557c6751a3bf89d02d38944c18750e1201a4d511510001b04ba67170462916b";
/// qué se toca: un JBuddy, una fase, cambiar el nivel, listo, cerrar o poner un código
#[derive(Clone, Copy, PartialEq)]
enum Boton { Jb(usize), Fase(usize), Nivel(i32), Listo, Cerrar, Codigo }

fn lista() -> Vec<(&'static str, &'static str)> { CATALOGO.iter().map(|c| (c.0, c.1)).chain(jbsprite::SPRITES.iter().map(|s| (s.0, s.1))).collect() }

impl Juego {
    /// ¿es el código del dueño? (letras y números, sin guiones ni mayúsculas que importen)
    pub(crate) fn jb_es_dueno(t: &str) -> bool {
        let n: String = t.chars().filter(|c| c.is_ascii_alphanumeric()).collect::<String>().to_uppercase();
        n.len() > 6 && crate::comun::paneles_juego::social::hex(&crate::comun::paneles_juego::social::sha256(n.as_bytes())) == HASH_DUENO
    }
    pub(crate) fn jb_dueno_abrir(&mut self) {
        let l = lista(); let sel = l.iter().position(|x| x.0 == self.jb.id).unwrap_or(0);
        self.jb.dm = Some((sel, self.jb.fase.clamp(1, 3).max(if self.jb.id.is_empty() { 3 } else { 1 }), if self.jb.nivel > 1 { self.jb.nivel } else { 30 }));
    }
    /// leer lo guardado del dueño (al arrancar): si eligió uno, ese
    pub(crate) fn jb_dueno_leer(&mut self) {
        let Some(d) = self.datos.clone() else { return };
        self.jb.dueno = d.join("jb_dueno").exists();
        if !self.jb.dueno { return; }
        let v: Value = serde_json::from_str(&std::fs::read_to_string(d.join("jb_eleccion.json")).unwrap_or_default()).unwrap_or(Value::Null);
        if let Some(id) = v["id"].as_str() { let (f, n) = (v["fase"].as_u64().unwrap_or(3) as usize, v["nivel"].as_u64().unwrap_or(30) as u32); self.jb.fijo = true; self.jb_poner_eleccion(&id.to_string(), f, n); }
    }
    fn jb_poner_eleccion(&mut self, id: &str, fase: usize, nivel: u32) {
        if jbsprite::es_sprite(id) { self.spr_activar(id, fase.clamp(1, 3), nivel, None); } else { self.jb_activar(id, fase.clamp(1, 3), nivel); }
    }
    pub(crate) fn jb_dueno_activar(&mut self) {
        self.jb.dueno = true; if let Some(d) = &self.datos { let _ = std::fs::create_dir_all(d); let _ = std::fs::write(d.join("jb_dueno"), "1"); }
        self.avisar("Modo dueño: elegí tu JBuddy".into()); self.jb_dueno_abrir();
    }
    /// dónde va cada cosa del panel
    fn jb_geo_dueno(wf: f32, hf: f32) -> ([f32; 4], Vec<(Boton, [f32; 4])>) {
        let w = (wf * 0.94).min(hf * 1.7); let h = hf * 0.9; let (x0, y0) = ((wf - w) / 2.0, (hf - h) / 2.0); let pd = h * 0.03;
        let th = h * 0.1; let mut b = vec![];
        let cs = th * 0.8; b.push((Boton::Cerrar, [x0 + w - pd - cs, y0 + pd, cs, cs]));
        b.push((Boton::Codigo, [x0 + w - pd * 2.0 - cs - w * 0.2, y0 + pd, w * 0.2, cs]));
        let l = lista(); let (cols, filas) = (4usize, l.len().div_ceil(4)); let bh = h * 0.12;
        let gy = y0 + pd + th; let gh = h - th - bh - pd * 3.0; let (cw, ch) = ((w - pd * (cols as f32 + 1.0)) / cols as f32, (gh - pd * 0.5 * (filas as f32 - 1.0)) / filas as f32);
        for i in 0..l.len() { let (c, r) = (i % cols, i / cols); b.push((Boton::Jb(i), [x0 + pd + c as f32 * (cw + pd), gy + r as f32 * (ch + pd * 0.5), cw, ch])); }
        let by = y0 + h - pd - bh; let u = (w - pd * 2.0) / 12.0; let x = x0 + pd;
        for f in 0..3 { b.push((Boton::Fase(f + 1), [x + f as f32 * u * 1.25, by, u * 1.15, bh])); }
        for (k, d) in [-10, -1, 1, 10].into_iter().enumerate() { let px = x + u * 4.0 + k as f32 * u * 0.95 + if k >= 2 { u * 1.6 } else { 0.0 }; b.push((Boton::Nivel(d), [px, by, u * 0.85, bh])); }
        b.push((Boton::Listo, [x + u * 9.8, by, u * 2.2, bh]));
        ([x0, y0, w, h], b)
    }
    pub(crate) fn jb_hud_dueno(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        let Some((sel, fase, nivel)) = self.jb.dm else { return };
        l.caja(u, 0.0, 0.0, wf, hf, 0.0, [0.0, 0.0, 0.0, 0.55]);
        let (p, bs) = Self::jb_geo_dueno(wf, hf); let r = p[3] * 0.04;
        l.caja(u, p[0], p[1] + 4.0, p[2], p[3], r, [0.0, 0.0, 0.0, 0.35]); l.caja(u, p[0], p[1], p[2], p[3], r, [0.07, 0.1, 0.2, 0.97]);
        l.caja(u, p[0] + 3.0, p[1] + 3.0, p[2] - 6.0, p[3] * 0.08, r, [1.0, 1.0, 1.0, 0.06]);
        let t = p[3] * 0.05; sombra(l, u, p[0] + p[3] * 0.035, p[1] + p[3] * 0.035, t, [1.0, 0.9, 0.55, 1.0], "Elegí tu JBuddy");
        let ls = lista();
        for (b, q) in bs {
            let (activo, txt, base): (bool, String, [f32; 4]) = match b {
                Boton::Jb(i) => (i == sel, ls[i].1.to_string(), [0.15, 0.21, 0.4, 1.0]),
                Boton::Fase(f) => (f == fase, format!("Fase {f}"), [0.15, 0.21, 0.4, 1.0]),
                Boton::Nivel(d) => (false, if d > 0 { format!("+{d}") } else { format!("{d}") }, [0.2, 0.26, 0.45, 1.0]),
                Boton::Listo => (true, "Listo".into(), [0.2, 0.68, 0.38, 1.0]),
                Boton::Cerrar => (false, "X".into(), [0.55, 0.2, 0.28, 1.0]),
                Boton::Codigo => (false, "Código".into(), [0.2, 0.26, 0.45, 1.0]),
            };
            let col = if activo && !matches!(b, Boton::Listo) { [0.98, 0.42, 0.66, 1.0] } else { base }; let rr = q[3] * 0.32;
            l.caja(u, q[0], q[1] + 2.5, q[2], q[3], rr, [0.0, 0.0, 0.0, 0.3]); l.caja(u, q[0], q[1], q[2], q[3], rr, col);
            l.caja(u, q[0] + 2.0, q[1] + 2.0, q[2] - 4.0, q[3] * 0.42, rr * 0.8, [1.0, 1.0, 1.0, 0.1]);
            let mut tt = q[3] * 0.42; while tt > 6.0 && l.ancho(tt, &txt) > q[2] * 0.9 { tt *= 0.92; }
            let tw = l.ancho(tt, &txt); sombra(l, u, q[0] + (q[2] - tw) / 2.0, q[1] + (q[3] - tt) / 2.0, tt, [1.0, 1.0, 1.0, 1.0], &txt);
        }
        // (el nivel, entre los botones de bajar y subir)
        let (_, bs) = Self::jb_geo_dueno(wf, hf);
        if let (Some(a), Some(b)) = (bs.iter().find(|x| x.0 == Boton::Nivel(-1)), bs.iter().find(|x| x.0 == Boton::Nivel(1))) {
            let s = format!("Nv {nivel}"); let tt = a.1[3] * 0.45; let tw = l.ancho(tt, &s); let cx = (a.1[0] + a.1[2] + b.1[0]) / 2.0;
            sombra(l, u, cx - tw / 2.0, a.1[1] + (a.1[3] - tt) / 2.0, tt, [1.0, 0.92, 0.6, 1.0], &s);
        }
    }
    /// con el panel abierto, se queda con todos los toques
    pub(crate) fn jb_toque_dueno(&mut self, x: f32, y: f32, wf: f32, hf: f32) {
        let Some((sel, fase, nivel)) = self.jb.dm else { return };
        let (_, bs) = Self::jb_geo_dueno(wf, hf);
        let Some((b, _)) = bs.into_iter().find(|(_, q)| x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]) else { return };
        self.son_nav("clic", Some("clic"));
        match b {
            Boton::Jb(i) => self.jb.dm = Some((i, fase, nivel)),
            Boton::Fase(f) => self.jb.dm = Some((sel, f, nivel)),
            Boton::Nivel(d) => self.jb.dm = Some((sel, fase, (nivel as i32 + d).clamp(1, 30) as u32)),
            Boton::Cerrar => self.jb.dm = None,
            Boton::Codigo => { self.jb.dm = None; let ini = self.jb.codigo.clone(); self.pedir_texto(Escribir::JBuddy, "Código de tu JBuddy (en la app JBuddys: Ajustes)", &ini, 20, false); }
            Boton::Listo => {
                let id = lista()[sel].0.to_string(); self.jb.dm = None; self.jb.fijo = true;
                if let Some(d) = &self.datos { escribir_atomico(&d.join("jb_eleccion.json"), json!({ "id": id, "fase": fase, "nivel": nivel }).to_string().as_bytes()); }
                self.jb_poner_eleccion(&id, fase, nivel);
            }
        }
    }
    /// (pruebas) abrir el panel y tocar el sexto JBuddy y la fase 2
    pub fn jb_dueno_prueba(&mut self) { self.jb.dueno = true; self.jb_dueno_abrir(); }
    pub fn jb_dueno_prueba_toque(&mut self, wf: f32, hf: f32) {
        let (_, bs) = Self::jb_geo_dueno(wf, hf);
        for b in [Boton::Jb(5), Boton::Fase(2), Boton::Nivel(-10)] { if let Some((_, q)) = bs.iter().find(|x| x.0 == b) { self.jb_toque_dueno(q[0] + q[2] / 2.0, q[1] + q[3] / 2.0, wf, hf); } }
    }
}
