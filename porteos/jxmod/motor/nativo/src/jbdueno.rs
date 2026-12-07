//! El panel del dueño (con el código secreto en el botón JBuddy —el mismo de la app; en el código sólo está su SHA-256—):
//! elegir cualquiera de los 22 JBuddys (Vick incluido), su fase y su nivel, y llevarlo con vos. La elección queda guardada
//! (datos/jb_eleccion.json) y la cuenta vinculada no la pisa; con «Código» se vuelve a poner un código de la app.
use super::*;

const HASH_DUENO: &str = "f557c6751a3bf89d02d38944c18750e1201a4d511510001b04ba67170462916b";
/// qué se toca: un JBuddy, una fase, cambiar el nivel, listo, cerrar o poner un código
#[derive(Clone, Copy, PartialEq)]
enum Boton { Jb(usize), Fase(usize), Nivel(i32), Listo, Cerrar, Codigo }

/// la rareza de cada uno (la misma de la app) y su color
fn rareza(id: &str) -> (&'static str, [f32; 3]) {
    use adornos::kit;
    match id { "vick" | "messi" | "mrbeast" | "rick" => ("Legendario", kit::ORO), "hello_kitty" | "steve_minecraft" | "marshmello" | "tung_tung_sahur" => ("Épico", kit::VIOLETA),
        "morty" | "cinnamoroll" | "my_melody" | "gato_oiia" | "mr_bean" | "steven" => ("Raro", kit::AZUL), _ => ("Común", kit::TXT2) }
}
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
    /// dónde va cada cosa del panel (skill «disenador-ui»: cabecera, grilla de tarjetas y una barra de abajo con fase, nivel y Listo)
    fn jb_geo_dueno(wf: f32, hf: f32) -> ([f32; 4], Vec<(Boton, [f32; 4])>) {
        let w = (wf * 0.94).min(hf * 1.75); let h = hf * 0.92; let (x0, y0) = ((wf - w) / 2.0, (hf - h) / 2.0); let pd = h * 0.035;
        let mut b = vec![]; let cab = h * 0.13; let bh = h * 0.085;
        b.push((Boton::Cerrar, [x0 + w - pd - bh, y0 + pd, bh, bh]));
        b.push((Boton::Codigo, [x0 + w - pd * 1.6 - bh - w * 0.15, y0 + pd, w * 0.15, bh]));
        let l = lista(); let (cols, filas) = (4usize, l.len().div_ceil(4)); let pie = h * 0.11; let sep = pd * 0.45;
        let gy = y0 + pd + cab; let gh = h - cab - pie - pd * 2.6; let (cw, ch) = ((w - pd * 2.0 - sep * (cols as f32 - 1.0)) / cols as f32, (gh - sep * (filas as f32 - 1.0)) / filas as f32);
        for i in 0..l.len() { let (c, r) = (i % cols, i / cols); b.push((Boton::Jb(i), [x0 + pd + c as f32 * (cw + sep), gy + r as f32 * (ch + sep), cw, ch])); }
        let by = y0 + h - pd - pie; let u = (w - pd * 2.0) / 12.0; let x = x0 + pd;
        for f in 0..3 { b.push((Boton::Fase(f + 1), [x + u * 0.9 + f as f32 * u * 1.1, by, u, pie])); }
        let nx = x + u * 4.5; for (k, d) in [-10, -1, 1, 10].into_iter().enumerate() { let px = nx + k as f32 * u * 0.82 + if k >= 2 { u * 1.5 } else { 0.0 }; b.push((Boton::Nivel(d), [px, by, u * 0.74, pie])); }
        b.push((Boton::Listo, [x + w - pd * 2.0 - u * 2.3, by, u * 2.3, pie]));
        ([x0, y0, w, h], b)
    }
    pub(crate) fn jb_hud_dueno(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        use adornos::kit::{self, Estilo};
        let Some((sel, fase, nivel)) = self.jb.dm else { return };
        l.caja(u, 0.0, 0.0, wf, hf, 0.0, [0.02, 0.08, 0.16, 0.45]);
        let (p, bs) = Self::jb_geo_dueno(wf, hf); let pd = p[3] * 0.035; kit::panel(l, u, p, 1.0);
        // (la cabecera: el título con el acento, lo que hace y cuál está elegido)
        let tt = p[3] * 0.06; kit::titulo2(l, u, p[0] + pd, p[1] + pd * 0.8, tt, "Elegí tu", "JBuddy", kit::ROSA, 1.0);
        let ls = lista();
        let sub = format!("Modo dueño · {} · Fase {fase} · Nv {nivel}", ls[sel].1);
        kit::texto(l, u, p[0] + pd, p[1] + pd * 0.8 + tt * 1.3, p[3] * 0.03, kit::c(kit::TXT2, 1.0), &sub);
        for (b, q) in bs {
            match b {
                Boton::Jb(i) => {
                    let el = i == sel; kit::tarjeta(l, u, q, if el { Some(kit::ROSA) } else { None }, 1.0);
                    let th = q[3] * 0.34; let num = format!("{:02}", i + 1);
                    kit::texto(l, u, q[0] + q[3] * 0.28, q[1] + (q[3] - th) / 2.0, th, kit::c(if el { kit::ROSA } else { kit::VERDE }, 1.0), &num);
                    let (rz, rc) = rareza(ls[i].0); let eh = q[3] * 0.32; let ew = kit::ancho_etiqueta(l, eh, rz);
                    kit::etiqueta(l, u, q[0] + q[2] - ew - q[3] * 0.22, q[1] + (q[3] - eh) / 2.0, eh, rz, rc, 1.0);
                    let nx = q[0] + q[3] * 0.28 + l.ancho(th, "00") + q[3] * 0.25; let disp = q[0] + q[2] - ew - q[3] * 0.35 - nx;
                    let mut tn = q[3] * 0.3; while tn > q[3] * 0.18 && l.ancho(tn, ls[i].1) > disp { tn *= 0.95; }
                    kit::texto(l, u, nx, q[1] + (q[3] - tn) / 2.0, tn, kit::c(kit::TXT, 1.0), ls[i].1);
                }
                Boton::Fase(f) => kit::boton(l, u, q, &format!("Fase {f}"), if f == fase { Estilo::Primario(kit::ROSA) } else { Estilo::Secundario }, 1.0),
                Boton::Nivel(d) => kit::boton(l, u, q, &if d > 0 { format!("+{d}") } else { format!("{d}") }, Estilo::Secundario, 1.0),
                Boton::Listo => kit::boton(l, u, q, "Listo", Estilo::Primario(kit::VERDE), 1.0),
                Boton::Cerrar => kit::boton(l, u, q, "X", Estilo::Secundario, 1.0),
                Boton::Codigo => kit::boton(l, u, q, "Código", Estilo::Secundario, 1.0),
            }
        }
        // (las etiquetas de la barra de abajo y el nivel entre bajar y subir)
        let (_, bs) = Self::jb_geo_dueno(wf, hf);
        let te = p[3] * 0.028;
        if let Some((_, f1)) = bs.iter().find(|x| x.0 == Boton::Fase(1)) { kit::texto(l, u, p[0] + pd, f1[1] + (f1[3] - te) / 2.0, te, kit::c(kit::TXT2, 1.0), "Fase"); }
        if let (Some(a), Some(b)) = (bs.iter().find(|x| x.0 == Boton::Nivel(-1)), bs.iter().find(|x| x.0 == Boton::Nivel(1))) {
            let s = format!("Nv {nivel}"); let tn = a.1[3] * 0.42; let tw = l.ancho(tn, &s); let cx = (a.1[0] + a.1[2] + b.1[0]) / 2.0;
            kit::texto(l, u, cx - tw / 2.0, a.1[1] + (a.1[3] - tn) / 2.0, tn, kit::c(kit::TXT, 1.0), &s);
        }
        l.rect(u, p[0] + pd, bs.iter().find(|x| x.0 == Boton::Listo).map(|x| x.1[1]).unwrap_or(p[1]) - pd * 0.8, p[2] - pd * 2.0, 1.0, kit::LINEA);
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
