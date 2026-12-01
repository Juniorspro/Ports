//! La música de los emotes (emomusica.js), hijo de comun.rs: en el panel de emotes cada tarjeta tiene la nota arriba a la
//! izquierda: abre el buscador de YouTube de la tele (el panel de Medios en el modo 3) y la canción elegida queda para ese
//! emote con el tramo que suena (hasta 60 s, se elige con los botones de inicio y fin). Al hacer el emote suena ese tramo en
//! bucle, en una tele escondida («video@desde-hasta»: Medios.java lo repite). Los de la sala la oyen según la distancia: va
//! con el estado del jugador («mu»: [video, desde, hasta]). Un solo reproductor para la música de emote que se oye: la
//! tuya o, si no, la del que esté más cerca (hasta 30 m). Se guarda en datos/emo_musica.json.
use super::*;
use super::super::{Acc, Pm};
use serde_json::{json, Value};

/// la tele escondida de la música de los emotes (no choca con las de los objetos, MUSICA ni RADIO_YT | entidad)
pub const EMU_TELE: u32 = 0x7fff_ffe0;
const EMU_MAX: u32 = 60;
const EMU_LEJOS: f32 = 30.0;

#[derive(Default)]
pub struct Emu {
    /// emote → (video, título, desde, hasta) en segundos
    pub m: HashMap<String, (String, String, u32, u32)>, cargada: bool,
    /// el emote que se está eligiendo en el panel (y su nombre) y si se está probando
    pub de: String, pub nombre: String, pub probar: bool,
    /// lo que suena en la tele escondida («video@desde-hasta») y el último volumen mandado
    sonando: String, vol: i32,
    /// qué tan fuerte (los botones de volumen del panel; 0: todavía no se tocó —0,9—)
    pub fuerza: f32,
}
fn vid_ok(v: &str) -> bool { v.len() == 11 && v.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'_' || c == b'-') }
/// emuValida: [video, desde, hasta] con hasta 60 s
pub fn valida(m: &Value) -> Option<(String, u32, u32)> {
    let a = m.as_array().filter(|a| a.len() == 3)?; let v = a[0].as_str().filter(|v| vid_ok(v))?;
    let (d, h) = (a[1].as_f64()?, a[2].as_f64()?); if !(d >= 0.0 && d < 36000.0 && h > d && h - d <= EMU_MAX as f64 + 1.0) { return None; }
    Some((v.to_string(), d as u32, h as u32))
}
/// 75 → «1:15»
pub fn min(s: u32) -> String { format!("{}:{:02}", s / 60, s % 60) }

impl Juego {
    fn emu_cargar(&mut self) {
        if self.emu.cargada { return; } self.emu.cargada = true;
        let v: Value = self.datos.as_ref().and_then(|d| std::fs::read_to_string(d.join("emo_musica.json")).ok()).and_then(|t| serde_json::from_str(&t).ok()).unwrap_or(Value::Null);
        if let Some(o) = v.as_object() { for (k, x) in o {
            if let (Some((vid, a, b)), Some(t)) = (valida(&json!([x[0], x[2], x[3]])), x[1].as_str()) { self.emu.m.insert(k.chars().take(80).collect(), (vid, t.chars().take(120).collect(), a, b)); }
        } }
    }
    fn emu_guardar(&self) {
        let Some(d) = &self.datos else { return };
        let o: serde_json::Map<String, Value> = self.emu.m.iter().map(|(k, (v, t, a, b))| (k.clone(), json!([v, t, a, b]))).collect();
        let _ = std::fs::write(d.join("emo_musica.json"), Value::Object(o).to_string());
    }
    /// ¿este emote tiene música?
    pub(crate) fn emu_tiene(&mut self, id: &str) -> bool { self.emu_cargar(); self.emu.m.contains_key(id) }
    /// la nota de una tarjeta: el buscador de YouTube para la música de ese emote
    pub(crate) fn emu_abrir(&mut self, id: &str, nombre: &str) {
        self.emu_cargar();
        let cambia = self.emu.de != id || self.med.modo != 3; self.emu.de = id.to_string(); self.emu.nombre = nombre.to_string(); self.emu.probar = false;
        let m = &mut self.med; m.modo = 3; m.cual = EMU_TELE; m.error = None; if cambia { m.res.clear(); m.q.clear(); m.tag.clear(); }
        self.ini.desde_juego = true; self.pn_abrir(PanelIni::Medios { scroll: 0.0 });
        if self.med.res.is_empty() { self.med.q = format!("{nombre} música"); self.med_buscar(); }
    }
    /// lo que se toca en el panel en el modo 3 (true: era de acá)
    pub(crate) fn emu_accion(&mut self, a: &str, b: &str) -> bool {
        let de = self.emu.de.clone();
        match a {
            "poner" => { let Some(it) = self.med.res.get(b.parse::<usize>().unwrap_or(usize::MAX)).cloned() else { return true };
                let (v, t) = (it["id"].as_str().unwrap_or("").to_string(), it["t"].as_str().unwrap_or("").to_string()); if !vid_ok(&v) || de.is_empty() { return true; }
                self.emu.m.insert(de, (v, t, 0, 20)); self.emu.probar = true; self.emu_guardar(); }
            "apagar" => { self.emu.probar = false; }
            "emu" => { let Some(x) = self.emu.m.get_mut(&de) else { return true };
                match b { "a-" => x.2 = x.2.saturating_sub(5), "a+" => x.2 = (x.2 + 5).min(x.3.saturating_sub(3)), "b-" => x.3 = (x.3.saturating_sub(5)).max(x.2 + 3), "b+" => x.3 += 5,
                    "probar" => { self.emu.probar = !self.emu.probar; return true; }
                    "quitar" => { self.emu.m.remove(&de); self.emu.probar = false; self.emu_guardar(); return true; } _ => {} }
                // (como mucho 60 s: si el fin se pasa, se corre el inicio)
                if x.3 > x.2 + EMU_MAX { if b == "b+" { x.2 = x.3 - EMU_MAX; } else { x.3 = x.2 + EMU_MAX; } }
                self.emu_guardar(); }
            "vol" => { let d: f32 = b.parse().unwrap_or(0.0); let f = if self.emu.fuerza <= 0.0 { 0.9 } else { self.emu.fuerza }; self.emu.fuerza = (f + d).clamp(0.05, 1.0); self.emu.vol = -1; }
            _ => return false,
        }
        true
    }
    /// lo de arriba del panel en el modo 3: la canción de este emote con su tramo y los botones
    pub(crate) fn emu_editor(&self, p: &mut Pincel, m: &Pm, x0: f32, w: f32, y: &mut f32, z: &mut Vec<([f32; 4], Acc)>) {
        let u = m.u; let tx = rgba(0xf1f5fa, 1.0);
        p.texto_max(Cara::S7, m.ft, x0, *y + m.ft, tx, 0.02, &format!("Emote: {}", self.emu.nombre), w); *y += m.ft * 1.6;
        let Some((_, t, a, b)) = self.emu.m.get(&self.emu.de).cloned() else {
            for l in p.at.renglones(Cara::S4, m.fs, 0.0, "Tocá una canción de la lista: suena mientras hacés el emote (un tramo de hasta 60 s que se repite). Los de la sala la oyen según la distancia.", w).iter().take(3) { p.texto(Cara::S4, m.fs, x0, *y + m.fs, rgba(0xc6d1de, 1.0), 0.0, l); *y += m.fs * 1.4; }
            *y += u * 0.6; return;
        };
        p.rect(x0, *y, w, m.ph, rgba(0x13314f, 0.9)); p.borde(x0, *y, w, m.ph, 1.0, rgba(0x2f8ae8, 0.6));
        p.texto_max(Cara::S7, m.ft, x0 + u, *y + m.ph / 2.0 + m.ft * 0.35, tx, 0.02, &t, w * 0.6);
        p.texto_d(Cara::S4, m.fs, x0 + w - u, *y + m.ph / 2.0 + m.fs * 0.35, rgba(0xc6d1de, 1.0), 0.0, &format!("de {} a {} · {} s", min(a), min(b), b - a)); *y += m.ph + u * 0.5;
        let bh = m.ph * 0.85; let mut x = x0;
        for (s, k) in [("Inicio −5 s", "a-"), ("Inicio +5 s", "a+"), ("Fin −5 s", "b-"), ("Fin +5 s", "b+"), (if self.emu.probar { "Parar" } else { "Probar" }, "probar"), ("Quitar", "quitar")] {
            let sel = k == "probar" && self.emu.probar; let bw = self.pn_boton_ancho(p, m, s, false, sel); if x + bw > x0 + w { x = x0; *y += bh + u * 0.4; }
            self.pn_boton(p, m, [x, *y, bw, bh], s, None, sel, Acc::Med(format!("emu|{k}")), z); x += bw + u * 0.4;
        }
        *y += bh + u;
    }
    /// lo que mando en mi estado: la música del emote que estoy haciendo («mu»)
    pub(crate) fn emu_red(&mut self) -> String {
        let Some(e) = self.emote.clone() else { return String::new() }; self.emu_cargar();
        self.emu.m.get(&e).map(|(v, _, a, b)| json!([v, a, b]).to_string()).unwrap_or_default()
    }
    /// cada cuadro: qué suena en la tele escondida (lo que pruebo en el panel, mi emote o el del más cercano que tenga) y fuerte
    pub(crate) fn emu_paso(&mut self) {
        if self.med.app.is_none() { return; }
        self.emu_cargar();
        let panel = self.med.modo == 3 && matches!(self.ini.panel, Some(PanelIni::Medios { .. }));
        if !panel { self.emu.probar = false; }
        let o = self.sonido.oyente.0;
        let mut quiero: Option<(String, u32, u32, f32)> = None;
        if panel && self.emu.probar { if let Some((v, _, a, b)) = self.emu.m.get(&self.emu.de) { quiero = Some((v.clone(), *a, *b, 1.0)); } }
        if quiero.is_none() && self.mapa.is_some() { if let Some((v, _, a, b)) = self.emote.as_ref().and_then(|e| self.emu.m.get(e)) { quiero = Some((v.clone(), *a, *b, 1.0)); } }
        if quiero.is_none() && self.mapa.is_some() && self.en_red.en_sala() {
            let mut mejor = EMU_LEJOS;
            for r in self.en_red.red.remotos() {
                if r.emote.is_none() { continue; } let Some((v, a, b)) = r.musica.as_ref().and_then(valida) else { continue };
                let d = ((r.pos[0] as f32 - o[0]).powi(2) + (r.pos[1] as f32 - o[1]).powi(2) + (r.pos[2] as f32 - o[2]).powi(2)).sqrt();
                if d < mejor { mejor = d; quiero = Some((v, a, b, 1.0 - d / EMU_LEJOS)); }
            }
        }
        let Some(app) = self.med.app.as_ref() else { return };
        match quiero {
            Some((v, a, b, f)) => {
                let k = format!("{v}@{a}-{b}");
                if k != self.emu.sonando { app.tele_poner(EMU_TELE as i32, &k); app.tele_lugar(EMU_TELE as i32, [-4000, -4000, 256, 256], true); self.emu.sonando = k; self.emu.vol = -1; }
                let fz = if self.emu.fuerza <= 0.0 { 0.9 } else { self.emu.fuerza }; let vol = (f.clamp(0.0, 1.0) * fz * self.sonido.volumen * 100.0) as i32; if (vol - self.emu.vol).abs() >= 3 { app.tele_vol(EMU_TELE as i32, vol); self.emu.vol = vol; }
            }
            None => if !self.emu.sonando.is_empty() { app.tele_parar(EMU_TELE as i32); self.emu.sonando.clear(); },
        }
    }
    /// (pruebas) abrir el panel con resultados dados, tocar algo y lo que mandaría en la sala
    #[doc(hidden)] pub fn emu_prueba(&mut self, id: &str, n: &str, res: Vec<Value>) { self.emu_abrir(id, n); self.med.res = res; self.med.cargando = false; self.med.error = None; self.med_pedir_minis(); }
    #[doc(hidden)] pub fn emu_prueba_mini(&mut self, id: &str, jpg: Vec<u8>) { self.med_llego(&format!("mini:{id}"), Ok(jpg)); }
    #[doc(hidden)] pub fn emu_prueba_accion(&mut self, s: &str) { self.med_accion(s); }
    #[doc(hidden)] pub fn emu_prueba_red(&mut self, emote: Option<&str>) -> String { self.emote = emote.map(String::from); self.emu_red() }
    /// al salir de la partida: callada
    pub(crate) fn emu_parar(&mut self) { if !self.emu.sonando.is_empty() { if let Some(a) = &self.med.app { a.tele_parar(EMU_TELE as i32); } self.emu.sonando.clear(); } self.emu.probar = false; }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn valida_y_minutos() {
        assert_eq!(valida(&json!(["dQw4w9WgXcQ", 10, 40])), Some(("dQw4w9WgXcQ".into(), 10, 40)));
        assert!(valida(&json!(["corto", 0, 10])).is_none());
        assert!(valida(&json!(["dQw4w9WgXcQ", 0, 90])).is_none());
        assert!(valida(&json!(["dQw4w9WgXcQ", 30, 30])).is_none());
        assert_eq!(min(75), "1:15");
    }
}
