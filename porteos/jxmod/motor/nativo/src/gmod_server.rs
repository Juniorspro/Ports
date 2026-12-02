//! Los addons de GMod del server (gmod_server.js): en una sala, «Pedir al server» en la ficha de la Workshop manda un aviso
//! a todos; cada uno vota Sí o No en una tarjeta arriba de la pantalla y, si la mayoría de los que estaban acepta (o a los
//! 60 s hay más sí que no), el addon queda activo en ese server para siempre: todos lo bajan y lo montan, y el que entra
//! después también. Dónde queda: la lista retenida de la sala (ROOM/gl), una copia en este celular y la tienda
//! (gmod/sala/ID). Lo mismo que la web y con los mismos mensajes, así se entienden las dos.
use super::*;
use serde_json::{json, Value};
use std::collections::HashSet;

/// un addon del server
#[derive(Clone, Debug, PartialEq)]
pub struct ItemSrv { pub id: String, pub n: String, pub img: String }
/// una votación abierta
#[derive(Clone, Debug)]
pub struct Voto { pub v: String, pub it: ItemSrv, pub de: String, pub j: String, e: HashSet<String>, si: HashSet<String>, no: HashSet<String>, t0: f32, pub fin: Option<bool>, mio: bool, pub yo: Option<bool>, t_fin: f32 }
#[derive(Default)]
pub struct GmServer { pub sala: String, pub lista: Vec<ItemSrv>, pub votos: Vec<Voto>, t_pub: f32, vio_ret: bool, pedidos: HashSet<String> }

fn item(x: &Value) -> Option<ItemSrv> {
    let id = match x.get("id").or_else(|| x.get("w")) { Some(Value::String(s)) => s.clone(), Some(Value::Number(n)) => n.to_string(), _ => return None };
    if id.len() < 3 || id.len() > 12 || !id.chars().all(|c| c.is_ascii_digit()) { return None; }
    let n: String = x.get("n").or_else(|| x.get("t")).and_then(|v| v.as_str()).unwrap_or(&id).chars().take(90).collect();
    let img = x.get("img").and_then(|v| v.as_str()).filter(|s| s.starts_with("https://")).unwrap_or("").chars().take(300).collect();
    Some(ItemSrv { id, n, img })
}

impl Juego {
    fn gms_archivo(&self) -> Option<std::path::PathBuf> { let s = &self.gmod.srv.sala; if s.is_empty() { return None; } self.gmod.datos.as_ref().map(|d| d.join(format!("gms_{}.json", s.chars().filter(|c| c.is_ascii_alphanumeric()).collect::<String>()))) }
    fn gms_guardar(&self) { if let Some(f) = self.gms_archivo() { let v: Vec<Value> = self.gmod.srv.lista.iter().map(|x| json!({ "id": x.id, "n": x.n, "img": x.img })).collect(); let _ = std::fs::write(f, serde_json::to_vec(&v).unwrap_or_default()); } }
    /// ¿el addon ya es del server?
    pub(crate) fn gms_en_lista(&self, id: &str) -> bool { self.gmod.srv.lista.iter().any(|x| x.id == id) }
    /// bajar los del server que no tengo (a la cola de la Workshop, con sus «Required items»)
    fn gms_bajar_faltan(&mut self) {
        let ids: Vec<String> = self.gmod.srv.lista.iter().map(|x| x.id.clone()).filter(|id| !self.gmod.srv.pedidos.contains(id)).collect();
        if ids.is_empty() { return; }
        for id in &ids { self.gmod.srv.pedidos.insert(id.clone()); }
        self.ws_pedir_faltan(ids);
    }
    fn gms_activar(&mut self, it: ItemSrv, guardar_tienda: bool) {
        if self.gms_en_lista(&it.id) { return; }
        self.gmod.srv.lista.push(it.clone()); self.gms_guardar(); self.gms_bajar_faltan();
        if guardar_tienda { if let Some(h) = self.soc.http.clone() { let (sala, cuerpo) = (self.gmod.srv.sala.clone(), json!({ "id": it.id, "n": it.n, "img": it.img }).to_string());
            std::thread::spawn(move || { let _ = h("POST", &format!("{}gmod/sala/{}", TIENDA_URL, sala), &[("Content-Type".to_string(), "application/json".to_string())], Some(&cuerpo)); }); } }
    }
    fn gms_publicar_lista(&mut self) {
        let l: Vec<Value> = self.gmod.srv.lista.iter().take(300).map(|x| json!({ "id": x.id, "n": x.n, "img": x.img })).collect();
        self.en_red.red.publicar("gl", &json!({ "l": l }).to_string(), true); self.gmod.srv.t_pub = 0.0;
    }
    /// pedir un addon de la Workshop para el server (la ficha)
    pub fn gms_pedir(&mut self, id: &str) {
        if !self.en_red.en_sala() { self.avisar("Entrá a una sala para pedirlo al server".into()); return; }
        let Some(w) = self.gmod.ws.items.iter().find(|x| x.id == id).cloned() else { return };
        let it = ItemSrv { id: w.id.clone(), n: w.t.chars().take(90).collect(), img: String::new() };
        if self.gms_en_lista(&it.id) { self.avisar("Ya está en el server".into()); return; }
        if self.gmod.srv.votos.iter().any(|v| v.it.id == it.id && v.fin.is_none()) { self.avisar("Ya se pidió: esperá la votación".into()); return; }
        let v: String = { let t = (self.ini.reloj.to_bits() as u64).wrapping_mul(0x9e3779b97f4a7c15) ^ (self.gmod.srv.votos.len() as u64 + 1).wrapping_mul(0xbf58476d1ce4e5b9) ^ std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos() as u64).unwrap_or(7); (0..8).map(|i| { let d = ((t >> (i * 5)) & 31) as u8; (if d < 10 { b'0' + d } else { b'a' + d - 10 }) as char }).collect() };
        let mut e: Vec<String> = vec![self.en_red.red.id.clone()]; e.extend(self.en_red.red.remotos().iter().map(|r| r.id.clone())); e.truncate(64);
        let d = json!({ "k": "pide", "v": v, "w": it.id, "n": it.n, "img": it.img, "mb": w.mb, "j": self.en_red.red.nombre, "e": e });
        self.en_red.red.publicar("g", &d.to_string(), false);
        let mut d2 = d.clone(); d2["i"] = json!(self.en_red.red.id.clone()); self.gms_recibir_pide(&d2, true);
        self.avisar("Pedido: todos votan si lo suman al server".into());
    }
    fn gms_recibir_pide(&mut self, d: &Value, mio: bool) {
        let Some(it) = item(d) else { return }; let v = d["v"].as_str().unwrap_or("").to_string(); let de = d["i"].as_str().unwrap_or("").to_string();
        if self.gms_en_lista(&it.id) || v.len() < 4 || v.len() > 12 || !v.chars().all(|c| c.is_ascii_alphanumeric()) || self.gmod.srv.votos.iter().any(|x| x.v == v) { return; }
        // (como mucho tres pedidos abiertos por jugador)
        if self.gmod.srv.votos.iter().filter(|x| x.de == de && x.fin.is_none()).count() >= 3 { return; }
        let mut e: HashSet<String> = d["e"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(String::from)).take(64).collect()).unwrap_or_default(); e.insert(de.clone());
        let j: String = d["j"].as_str().unwrap_or("Alguien").chars().take(16).collect();
        let mut si = HashSet::new(); si.insert(de.clone());
        let vt = Voto { v, it, de, j: jxjuego::censura::censurar(&j), e, si, no: HashSet::new(), t0: self.ini.reloj, fin: None, mio, yo: if mio { Some(true) } else { None }, t_fin: 0.0 };
        self.gmod.srv.votos.push(vt); let i = self.gmod.srv.votos.len() - 1; self.gms_decidir(i, false);
    }
    /// votar Sí o No en la tarjeta
    pub fn gms_votar(&mut self, v: &str, si: bool) {
        let me = self.en_red.red.id.clone();
        let Some(i) = self.gmod.srv.votos.iter().position(|x| x.v == v && x.fin.is_none() && x.yo.is_none()) else { return };
        { let x = &mut self.gmod.srv.votos[i]; x.yo = Some(si); x.e.insert(me.clone()); if si { x.si.insert(me); } else { x.no.insert(me); } }
        self.en_red.red.publicar("g", &json!({ "k": "voto", "v": v, "si": si }).to_string(), false);
        self.gms_decidir(i, false);
    }
    fn gms_decidir(&mut self, i: usize, por_tiempo: bool) {
        let (n, si, no) = { let x = &self.gmod.srv.votos[i]; if x.fin.is_some() { return; } (x.e.len(), x.si.len(), x.no.len()) };
        let ok = if si * 2 > n { Some(true) } else if no * 2 >= n && n > 1 { Some(false) } else if por_tiempo { Some(si > no) } else { None };
        let Some(ok) = ok else { return };
        let (mio, it, v) = { let x = &mut self.gmod.srv.votos[i]; x.fin = Some(ok); x.t_fin = self.ini.reloj; (x.mio, x.it.clone(), x.v.clone()) };
        // (el que pidió avisa el resultado; los demás llegan solos a lo mismo con los mismos votos)
        if mio { self.en_red.red.publicar("g", &json!({ "k": "fin", "v": v, "ok": ok, "w": it.id, "n": it.n, "img": it.img }).to_string(), false); }
        if ok { let n = it.n.clone(); self.gms_activar(it, mio); if mio { self.gms_publicar_lista(); } self.avisar(format!("Sumado al server: {n}")); } else { self.avisar(format!("No se sumó: {}", it.n)); }
    }
    /// un mensaje de la sala (ROOM/g: pide, voto, fin; ROOM/gl: la lista retenida)
    pub(crate) fn gms_mensaje(&mut self, sub: &str, de: &str, d: &Value) {
        self.gms_entrar();
        if sub == "gl" {
            self.gmod.srv.vio_ret = true; let mut nuevos = 0; let mut suya = HashSet::new();
            for x in d["l"].as_array().map(|a| a.iter().take(300).collect::<Vec<_>>()).unwrap_or_default() { if let Some(it) = item(x) { suya.insert(it.id.clone()); if !self.gms_en_lista(&it.id) { self.gmod.srv.lista.push(it); nuevos += 1; } } }
            if nuevos > 0 { self.gms_guardar(); self.gms_bajar_faltan(); }
            // (a la retenida le falta algo: la completo en un rato —si nadie se adelanta—)
            self.gmod.srv.t_pub = if self.gmod.srv.lista.iter().any(|x| !suya.contains(&x.id)) { self.ini.reloj + 1.0 + (self.ini.reloj * 7.3).fract() * 3.0 } else { 0.0 };
            return;
        }
        let mut d = d.clone(); d["i"] = json!(de);
        match d["k"].as_str().unwrap_or("") {
            "pide" => self.gms_recibir_pide(&d, false),
            "voto" => { if let Some(i) = self.gmod.srv.votos.iter().position(|x| x.v == d["v"].as_str().unwrap_or("") && x.fin.is_none()) {
                let si = d["si"].as_bool().unwrap_or(false); let x = &mut self.gmod.srv.votos[i]; x.e.insert(de.to_string());
                if si { x.si.insert(de.to_string()); x.no.remove(de); } else { x.no.insert(de.to_string()); x.si.remove(de); }
                self.gms_decidir(i, false); } }
            "fin" => {
                let ok = d["ok"].as_bool().unwrap_or(false);
                match self.gmod.srv.votos.iter().position(|x| x.v == d["v"].as_str().unwrap_or("")) {
                    Some(i) => { if self.gmod.srv.votos[i].de != de || self.gmod.srv.votos[i].fin.is_some() { return; }
                        let it = { let x = &mut self.gmod.srv.votos[i]; x.fin = Some(ok); x.t_fin = self.ini.reloj; x.it.clone() };
                        if ok { let n = it.n.clone(); self.gms_activar(it, false); self.avisar(format!("Sumado al server: {n}")); } }
                    None => if ok { if let Some(it) = item(&d) { self.gms_activar(it, false); } },
                }
            }
            _ => {}
        }
    }
    /// al entrar a una sala: la lista que ya tenía este server (la copia de acá y la de la tienda); al salir, se olvida
    fn gms_entrar(&mut self) {
        let id = if self.en_red.en_sala() { self.en_red.red.sala.as_ref().map(|s| s.id.clone()).unwrap_or_default() } else { String::new() };
        if id == self.gmod.srv.sala { return; }
        self.gmod.srv = GmServer { sala: id.clone(), ..Default::default() };
        if id.is_empty() { return; }
        if let Some(f) = self.gms_archivo() { let v: Vec<Value> = std::fs::read(f).ok().and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default(); for x in &v { if let Some(it) = item(x) { if !self.gms_en_lista(&it.id) { self.gmod.srv.lista.push(it); } } } }
        if let Some(h) = self.gmod_http_bin() { let tx = self.gmod.tx.clone(); let u = format!("{}gmod/sala/{}", TIENDA_URL, id);
            std::thread::spawn(move || { let r = h(&u).and_then(|(c, b)| if c == 200 { Ok(b) } else { Err(format!("HTTP {c}")) }); let _ = tx.send(("gms:".into(), r)); }); }
        self.gms_bajar_faltan();
        // (si en unos segundos nadie publicó la lista retenida o le falta algo, la publico yo)
        self.gmod.srv.t_pub = self.ini.reloj + 4.0 + (self.ini.reloj * 3.7).fract() * 4.0;
    }
    /// la lista de la tienda (llega por el canal de la Workshop)
    pub(crate) fn gms_de_tienda(&mut self, r: Result<Vec<u8>, String>) {
        let Some(v) = r.ok().and_then(|b| serde_json::from_slice::<Value>(&b).ok()) else { return };
        let l = v.get("l").or_else(|| v.get("lista")).and_then(|x| x.as_array()).cloned().unwrap_or_else(|| v.as_array().cloned().unwrap_or_default());
        let mut nuevos = 0; for x in l.iter().take(300) { if let Some(it) = item(x) { if !self.gms_en_lista(&it.id) { self.gmod.srv.lista.push(it); nuevos += 1; } } }
        if nuevos > 0 { self.gms_guardar(); self.gms_bajar_faltan(); }
    }
    /// cada cuadro: entrar/salir, las votaciones que vencen (60 s), sacar las tarjetas terminadas y republicar la lista
    pub(crate) fn gms_paso(&mut self) {
        self.gms_entrar();
        if self.gmod.srv.sala.is_empty() { return; }
        let ahora = self.ini.reloj;
        let vencidas: Vec<usize> = self.gmod.srv.votos.iter().enumerate().filter(|(_, x)| x.fin.is_none() && ahora - x.t0 > 60.0).map(|(i, _)| i).collect();
        for i in vencidas { self.gms_decidir(i, true); }
        self.gmod.srv.votos.retain(|x| x.fin.is_none() || ahora - x.t_fin < 5.0);
        if self.gmod.srv.t_pub > 0.0 && ahora > self.gmod.srv.t_pub && !self.gmod.srv.lista.is_empty() { self.gms_publicar_lista(); }
    }
    /// la tarjeta de la votación (la primera abierta en la que no voté): rectángulo y los de Sí y No
    fn gms_tarjeta(&self, w: f32, h: f32) -> Option<(usize, [f32; 4], [f32; 4], [f32; 4])> {
        let i = self.gmod.srv.votos.iter().position(|x| x.fin.is_none() && x.yo.is_none())?;
        let (tw, th) = ((w * 0.42).max(300.0).min(w - 20.0), (h * 0.13).max(70.0));
        let r = [(w - tw) / 2.0, h * 0.09, tw, th]; let bw = tw * 0.22; let bh = th * 0.42;
        Some((i, r, [r[0] + tw - bw * 2.0 - 16.0, r[1] + th - bh - 8.0, bw, bh], [r[0] + tw - bw - 8.0, r[1] + th - bh - 8.0, bw, bh]))
    }
    /// la tarjeta en la HUD (con las letras del juego)
    pub(crate) fn gms_dibujar(&self, l: &Letras, u: &mut Vec<f32>, w: f32, h: f32) {
        // (la que terminó hace poco: su resultado; la abierta: quién pide qué y los botones)
        let Some((i, r, bsi, bno)) = self.gms_tarjeta(w, h) else { return };
        let x = &self.gmod.srv.votos[i]; let t = r[3] * 0.2;
        l.caja(u, r[0], r[1], r[2], r[3], t * 0.6, [0.07, 0.24, 0.38, 0.88]);
        let mut s = format!("{} pide sumar al server:", x.j); while l.ancho(t, &s) > r[2] - 16.0 && s.len() > 4 { s.pop(); }
        l.texto(u, r[0] + 8.0, r[1] + 6.0, t, [0.85, 0.92, 1.0, 1.0], &s);
        let mut n = x.it.n.clone(); while l.ancho(t * 1.1, &n) > bsi[0] - r[0] - 16.0 && n.chars().count() > 4 { n.pop(); }
        l.texto(u, r[0] + 8.0, r[1] + 8.0 + t * 1.3, t * 1.1, [1.0; 4], &n);
        let quedan = (60.0 - (self.ini.reloj - x.t0)).max(0.0) as i32;
        l.texto(u, r[0] + 8.0, r[1] + r[3] - t * 1.2, t * 0.85, [0.7, 0.8, 0.9, 1.0], &format!("Sí {} · No {} · {} s", x.si.len(), x.no.len(), quedan));
        for (b, txt, c) in [(bsi, "Sí", [0.16, 0.68, 0.32, 0.95]), (bno, "No", [0.72, 0.2, 0.18, 0.95])] {
            l.caja(u, b[0], b[1], b[2], b[3], b[3] * 0.25, c); let ts = b[3] * 0.5; l.texto(u, b[0] + (b[2] - l.ancho(ts, txt)) / 2.0, b[1] + (b[3] - ts) / 2.0, ts, [1.0; 4], txt);
        }
    }
    /// un toque en la tarjeta; true si lo tomó
    pub(crate) fn gms_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        let Some((i, r, bsi, bno)) = self.gms_tarjeta(w, h) else { return false };
        let en = |b: [f32; 4]| x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3];
        let v = self.gmod.srv.votos[i].v.clone();
        if en(bsi) { self.gms_votar(&v, true); return true; }
        if en(bno) { self.gms_votar(&v, false); return true; }
        en(r)
    }
}

#[cfg(test)]
mod pruebas {
    #[test]
    fn items_validos() {
        let it = super::item(&serde_json::json!({ "id": "123456", "n": "Un addon", "img": "http://x" })).unwrap();
        assert_eq!((it.id.as_str(), it.n.as_str(), it.img.as_str()), ("123456", "Un addon", ""));
        assert!(super::item(&serde_json::json!({ "id": "12a" })).is_none());
        assert_eq!(super::item(&serde_json::json!({ "w": 987654, "n": "x" })).unwrap().id, "987654");
    }
}
