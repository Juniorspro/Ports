//! El Server 2 del lobby: el Build Battle navideño. Cada uno tiene su parcela cerrada (lobby_mapa/pvp.rs, `armar_obra`),
//! sale un tema, se construye con los objetos y la Physics Gun durante 4 minutos, después se visita parcela por parcela
//! votando de 1 a 5 estrellas (la propia no se vota) y gana la de más promedio. Los objetos viajan por la red como siempre
//! (las «cosas» de red_juego.rs); acá sólo se cuida que cada uno construya dentro de lo suyo.
//!
//! Por la red, igual que el duelo (pvp_juego.rs): manda el de número más chico de la sala, publica el estado («obra») cada
//! medio segundo y junta los votos («obrav»). Sin nadie más se practica en la parcela propia; «/empezar» arranca igual.
use super::*;
use super::lobby_mapa::pvp as pm;
use serde_json::{json, Value};
use std::f32::consts::PI;

/// los temas (navideños y para chicos)
pub const TEMAS: [&str; 20] = ["La casa de Papá Noel", "Un muñeco de nieve gigante", "El trineo volador", "La fábrica de juguetes", "Un árbol de Navidad único",
    "La pista de patinaje", "Un castillo de hielo", "El taller de los duendes", "La cena de Navidad", "Un iglú con todo", "La chimenea con las medias",
    "Una calesita de invierno", "El tren navideño", "Un reno con su establo", "La casita de jengibre", "Un parque de diversiones en la nieve",
    "El bosque encantado", "Una nave espacial navideña", "La plaza del pueblo", "Tu cuarto ideal"];
/// cuánto dura cada parte (s): el tema en pantalla, la obra, cada parcela al votar y el podio
const T_TEMA: f32 = 6.0; const T_OBRA: f32 = 240.0; const T_VOTO: f32 = 15.0; const T_FIN: f32 = 12.0;
/// las armas que se pueden tener (las de construir)
const HERRAMIENTAS: [&str; 5] = ["PhysicsGun", "ToolBaton", "GravityGun", "Hands", "Celular"];
/// lo que dice cada estrella
const ESTRELLAS: [&str; 5] = ["Flojo", "Bien", "Lindo", "Genial", "¡Épico!"];

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum FaseO { #[default] Esperando, Tema, Construir, Votar, Fin }
impl FaseO {
    fn n(self) -> u8 { match self { FaseO::Esperando => 0, FaseO::Tema => 1, FaseO::Construir => 2, FaseO::Votar => 3, FaseO::Fin => 4 } }
    fn de(n: u8) -> FaseO { match n { 1 => FaseO::Tema, 2 => FaseO::Construir, 3 => FaseO::Votar, 4 => FaseO::Fin, _ => FaseO::Esperando } }
}

/// el estado del Build Battle (lo manda el anfitrión): la ronda, el tema, la fase y su reloj, de quién es cada parcela,
/// qué parcela se vota y los puntos de cada una (suma de estrellas y votos)
#[derive(Clone, Debug, Default, PartialEq)]
pub struct EstadoO { pub ronda: u32, pub tema: usize, pub fase: FaseO, pub t: f32, pub parc: Vec<String>, pub mira: usize, pub pts: Vec<[u32; 2]>, pub gano: Option<usize> }

#[derive(Default)]
pub struct ObraB {
    /// estoy en el server del Build Battle
    pub on: bool,
    pub e: EstadoO,
    /// lo que ya hice de cada cambio: la ronda arrancada, la parcela que miro al votar
    ronda_vista: u32, mira_vista: usize, fin_visto: u32,
    /// cuándo publiqué, el reloj, cuándo llegó el último estado y el próximo control de mis objetos
    envio_t: f32, pub t: f32, ult_estado: f32, control_t: f32,
    /// el anfitrión: los votos (parcela, quién) → estrellas
    votos: std::collections::HashMap<(usize, String), u8>,
    /// mi voto a la parcela que se mira
    mi_voto: Option<u8>,
    /// «/empezar»: arrancar aunque esté solo
    forzar: bool,
    /// la tarjeta de la tarea (el objetivo): cuánto le queda en pantalla (se muestra sola al entrar y con el botón azul)
    pub tarea_t: f32,
}

fn promedio(p: [u32; 2]) -> f32 { if p[1] == 0 { 0.0 } else { p[0] as f32 / p[1] as f32 } }

impl Juego {
    /// ¿estoy en el mapa del Build Battle?
    pub fn en_obra(&self) -> bool { self.mapa.as_ref().map(|m| m.nombre == pm::OBRA).unwrap_or(false) }
    /// el atril del Server 2: cargar el mapa y entrar a su sala
    pub fn obra_entrar(&mut self) {
        self.obra = Default::default(); self.obra.on = true; self.obra.ronda_vista = u32::MAX;
        if !self.mapas.iter().any(|x| x == pm::OBRA) { self.mapas.push(pm::OBRA.to_string()); }
        self.lob.trans = Some(0.0); self.son_nav("jugar", Some("clic"));
        self.poner_mapa(pm::OBRA);
        self.obra.tarea_t = 6.0;
    }
    pub(crate) fn obra_salir(&mut self) {
        self.obra = Default::default(); self.jug.noclip = false;
        if self.en_red.en_sala() { self.en_red.red.dejar(); }
        if !self.mapas.iter().any(|x| x == lobby_mapa::LOBBY) { self.mapas.push(lobby_mapa::LOBBY.to_string()); }
        self.poner_mapa(lobby_mapa::LOBBY);
    }
    fn obra_ids(&self) -> Vec<String> {
        let mut v: Vec<String> = self.en_red.red.remotos().iter().map(|r| r.id.clone()).collect(); v.push(self.en_red.red.id.clone()); v.sort(); v.dedup(); v
    }
    fn obra_nombre(&self, id: &str) -> String {
        if id == self.en_red.red.id { return self.en_red.red.nombre.clone(); }
        self.en_red.red.remoto(id).map(|r| r.nombre.clone()).unwrap_or_else(|| "Alguien".into())
    }
    /// mi parcela: la de la ronda; esperando, la de mi lugar en la sala
    fn obra_mia(&self) -> Option<usize> {
        let id = &self.en_red.red.id;
        if self.obra.e.fase == FaseO::Esperando { self.obra_ids().iter().position(|x| x == id).filter(|&k| k < pm::PARCELAS) } else { self.obra.e.parc.iter().position(|x| x == id) }
    }
    fn obra_construye(&self) -> bool { matches!(self.obra.e.fase, FaseO::Esperando | FaseO::Construir) && self.obra_mia().is_some() }
    /// borra mis objetos (todos o sólo los que quedaron fuera de mi parcela); devuelve cuántos
    fn obra_limpiar(&mut self, solo_fuera: Option<[f32; 4]>) -> usize {
        let mut n = 0;
        for i in (0..self.objs.len()).rev() {
            if self.en_red.es_de_otro(self.objs[i].id) { continue; }
            let p = self.objs[i].pos;
            let fuera = match solo_fuera { Some(r) => p[0] < r[0] - 0.8 || p[0] > r[1] + 0.8 || p[2] < r[2] - 0.8 || p[2] > r[3] + 0.8 || p[1] > 24.0, None => true };
            if fuera { self.borrar_obj(i); n += 1; }
        }
        n
    }
    /// cada cuadro: la sala, el anfitrión, los cambios de fase, quedarse en la parcela y las herramientas
    pub(super) fn obra_paso(&mut self, dt: f32) {
        if !self.en_obra() { if self.obra.on && self.mapa.is_some() && !self.recargar && self.lob.trans.is_none() { self.obra = Default::default(); self.jug.noclip = false; } return; }
        if !self.obra.on { self.obra.on = true; self.obra.ronda_vista = u32::MAX; }
        self.obra.t += dt; self.obra.tarea_t = (self.obra.tarea_t - dt).max(0.0);
        // (la sala de este server: si seguía en la del lobby —o en otra—, se sale primero; si no, los objetos y el jugador de acá
        // aparecían en el lobby de los demás)
        if self.en_red.en_sala() && self.en_red.red.sala.as_ref().is_some_and(|s| s.m != pm::OBRA) { self.en_red.red.dejar(); }
        if self.en_red.puente.is_some() && !self.en_red.en_sala() {
            let mut s = jxjuego::red::Sala::oficial(pm::OBRA); s.n = "JXM Build Battle navideño".into(); s.pvp = false; s.vl = false; s.nb = false;
            if self.en_red.red.entrar(&s, None).is_ok() { self.en_red.empezar = true; }
        }
        let ids = self.obra_ids();
        let manda = !self.en_red.en_sala() || ids.first().map(|x| *x == self.en_red.red.id).unwrap_or(true) || self.obra.t - self.obra.ult_estado > 4.0;
        if manda { self.obra_mandar(dt); }
        let e = self.obra.e.clone();
        // (ronda nueva: mis objetos de antes se van y aparezco en mi parcela)
        if matches!(e.fase, FaseO::Tema | FaseO::Construir) && e.ronda != self.obra.ronda_vista {
            self.obra.ronda_vista = e.ronda; self.obra_limpiar(None); self.jug.noclip = false;
            if let Some(k) = self.obra_mia() { let c = pm::parcela_centro(k); if let Some(mp) = self.mapa.as_ref() { self.jug.aparecer(&mp.mundo, [c[0], 1.1, c[2]], None); } self.jug.yaw = if c[0] < 0.0 { PI / 2.0 } else { -PI / 2.0 }; }
            self.obra.tarea_t = self.obra.tarea_t.max(0.0);
        }
        if self.obra.ronda_vista == u32::MAX { self.obra.ronda_vista = 0;
            if let Some(k) = self.obra_mia() { let c = pm::parcela_centro(k); if let Some(mp) = self.mapa.as_ref() { self.jug.aparecer(&mp.mundo, [c[0], 1.1, c[2]], None); } } }
        match e.fase {
            FaseO::Esperando | FaseO::Tema | FaseO::Construir => {
                if let Some(k) = self.obra_mia() {
                    // (adentro de mi parcela, caminando)
                    self.jug.noclip = false; let r = pm::parcela(k); let m = 0.35;
                    let p = self.jug.pos; let q = [p[0].clamp(r[0] + m, r[1] - m), p[1], p[2].clamp(r[2] + m, r[3] - m)];
                    if q != p { self.jug.pos = q; self.jug.vel[0] = 0.0; self.jug.vel[2] = 0.0; }
                    // (mis objetos: los que se salen de la parcela se borran)
                    self.obra.control_t -= dt;
                    if self.obra.control_t <= 0.0 { self.obra.control_t = 0.5; if self.obra_limpiar(Some(r)) > 0 { self.avisar("Sólo se construye adentro de tu parcela".into()); } }
                } else { self.jug.noclip = true; }
            }
            FaseO::Votar => {
                if e.mira != self.obra.mira_vista || self.obra.mi_voto.is_none() && self.obra.mira_vista == usize::MAX {
                    self.obra.mira_vista = e.mira; self.obra.mi_voto = None;
                    let (p, y, pi) = pm::obra_vista(e.mira); self.jug.pos = p; self.jug.vel = [0.0; 3]; self.jug.yaw = y; self.jug.pitch = pi;
                    let dueno = e.parc.get(e.mira).map(|x| self.obra_nombre(x)).unwrap_or_default();
                    self.avisar(format!("Parcela {} de {dueno}: ¡votá!", e.mira + 1));
                }
                self.jug.noclip = true;
            }
            FaseO::Fin => {
                if self.obra.fin_visto != e.ronda { self.obra.fin_visto = e.ronda;
                    if let Some(g) = e.gano { let (p, y, pi) = pm::obra_vista(g); self.jug.pos = p; self.jug.vel = [0.0; 3]; self.jug.yaw = y; self.jug.pitch = pi;
                        let n = e.parc.get(g).map(|x| self.obra_nombre(x)).unwrap_or_default(); self.avisar(format!("¡Ganó {n}!")); } }
                self.jug.noclip = true;
            }
        }
        if e.fase != FaseO::Votar { self.obra.mira_vista = usize::MAX; }
        // (sólo las herramientas de construir)
        if !HERRAMIENTAS.contains(&self.armas.def().n) { if let Some(i) = ARMAS.iter().position(|a| a.n == "PhysicsGun") { self.armas.elegir(&mut self.fis, i); } }
        self.jug.vida = 100.0;
    }
    /// el anfitrión: lleva las fases, cuenta los votos y publica el estado
    fn obra_mandar(&mut self, dt: f32) {
        let ids = self.obra_ids(); let n = ids.len(); let forzar = std::mem::take(&mut self.obra.forzar);
        let tb = self.obra.t.to_bits(); let antes = self.obra.e.clone();
        let votos = &self.obra.votos; let e = &mut self.obra.e; e.t += dt;
        let presente = |x: &String| ids.contains(x);
        let mut nueva = false;
        match e.fase {
            FaseO::Esperando => { if n >= 2 || forzar { nueva = true; } }
            FaseO::Tema => { if e.t >= T_TEMA { e.fase = FaseO::Construir; e.t = 0.0; } }
            FaseO::Construir => { if e.t >= T_OBRA { e.fase = FaseO::Votar; e.t = 0.0; e.mira = 0; } else if n == 0 { *e = EstadoO::default(); } }
            FaseO::Votar => {
                // (parcelas de alguien que se fue: se saltean)
                while e.mira < e.parc.len() && !presente(&e.parc[e.mira]) { e.mira += 1; e.t = 0.0; }
                if e.t >= T_VOTO { e.mira += 1; e.t = 0.0; }
                for k in 0..e.parc.len() { let (s, c) = votos.iter().filter(|((m, _), _)| *m == k).fold((0u32, 0u32), |a, (_, v)| (a.0 + *v as u32, a.1 + 1)); if k < e.pts.len() { e.pts[k] = [s, c]; } }
                if e.mira >= e.parc.len() {
                    let mejor = (0..e.parc.len()).filter(|&k| presente(&e.parc[k])).max_by(|&a, &b| promedio(e.pts[a]).partial_cmp(&promedio(e.pts[b])).unwrap_or(std::cmp::Ordering::Equal).then(e.pts[a][1].cmp(&e.pts[b][1])));
                    e.gano = mejor; e.fase = FaseO::Fin; e.t = 0.0;
                }
            }
            FaseO::Fin => { if e.t >= T_FIN { if n >= 2 { nueva = true; } else { *e = EstadoO { ronda: e.ronda, ..Default::default() }; } } }
        }
        if nueva {
            let mut h = (e.ronda + 1).wrapping_mul(2654435761) ^ tb; h ^= h >> 13; h = h.wrapping_mul(0x5bd1e995); h ^= h >> 15;
            let tema = { let a = h as usize % TEMAS.len(); if a == e.tema && e.ronda > 0 { (a + 1) % TEMAS.len() } else { a } };
            let parc: Vec<String> = ids.iter().take(pm::PARCELAS).cloned().collect();
            *e = EstadoO { ronda: e.ronda + 1, tema, fase: FaseO::Tema, t: 0.0, pts: vec![[0, 0]; parc.len()], parc, mira: 0, gano: None };
            self.obra.votos.clear();
        }
        let e = &self.obra.e;
        let cambio = e.fase != antes.fase || e.ronda != antes.ronda || e.mira != antes.mira || e.pts != antes.pts;
        self.obra.envio_t -= dt; self.obra.ult_estado = self.obra.t;
        if (cambio || self.obra.envio_t <= 0.0) && self.en_red.en_sala() {
            self.obra.envio_t = 0.5;
            let c = json!({"k": "obra", "r": e.ronda, "te": e.tema, "f": e.fase.n(), "t": e.t, "p": e.parc, "m": e.mira, "s": e.pts, "g": e.gano.map(|g| g as i64).unwrap_or(-1)}).to_string();
            self.en_red.red.publicar("a", &c, false);
        }
    }
    /// lo que llega de la sala (true: era del Build Battle)
    pub(crate) fn obra_hecho(&mut self, de: &str, k: &str, d: &Value) -> bool {
        match k {
            "obra" => {
                if !self.obra.on { return true; }
                let ids = self.obra_ids(); let menor = ids.first().cloned().unwrap_or_default();
                if menor == self.en_red.red.id || (menor != de && self.obra.t - self.obra.ult_estado < 2.5) { return true; }
                let parc: Vec<String> = d["p"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect()).unwrap_or_default();
                let pts: Vec<[u32; 2]> = d["s"].as_array().map(|a| a.iter().map(|x| [x[0].as_u64().unwrap_or(0) as u32, x[1].as_u64().unwrap_or(0) as u32]).collect()).unwrap_or_default();
                let g = d["g"].as_i64().unwrap_or(-1);
                self.obra.e = EstadoO { ronda: d["r"].as_u64().unwrap_or(0) as u32, tema: d["te"].as_u64().unwrap_or(0) as usize % TEMAS.len(), fase: FaseO::de(d["f"].as_u64().unwrap_or(0) as u8),
                    t: d["t"].as_f64().unwrap_or(0.0) as f32, parc, mira: d["m"].as_u64().unwrap_or(0) as usize, pts, gano: if g >= 0 { Some(g as usize) } else { None } };
                self.obra.ult_estado = self.obra.t;
                true
            }
            "obrav" => {
                // (un voto: lo anota el que manda; el dueño de la parcela no se vota)
                let (r, m, v) = (d["r"].as_u64().unwrap_or(0) as u32, d["m"].as_u64().unwrap_or(99) as usize, d["v"].as_u64().unwrap_or(0) as u8);
                if self.obra.on && r == self.obra.e.ronda && (1..=5).contains(&v) && self.obra.e.parc.get(m).map(|x| x != de).unwrap_or(false) { self.obra.votos.insert((m, de.to_string()), v); }
                true
            }
            _ => false,
        }
    }
    /// el chat: «/salir» vuelve al lobby, «/empezar» arranca aunque no haya nadie más
    pub(crate) fn obra_orden(&mut self, t: &str) -> bool {
        if !self.obra.on || !t.starts_with('/') { return false; }
        match t.split_whitespace().next().unwrap_or("") {
            "/salir" => self.obra_salir(),
            "/empezar" => { self.obra.forzar = true; self.avisar("Arranca una ronda".into()); }
            _ => return false,
        }
        true
    }
    /// los botones: construir sólo en la obra (sin armas de fuego), volar sólo al votar y al final
    pub(crate) fn obra_boton(&self, b: Boton) -> Option<bool> {
        if !self.obra.on || !self.en_obra() { return None; }
        let construye = self.obra_construye();
        match b {
            Boton::Volar => Some(!construye),
            Boton::Objetos | Boton::Deshacer => Some(construye),
            Boton::Disparo | Boton::Disparo2 | Boton::Arma | Boton::ArmaN(_) if !construye => Some(false),
            Boton::Recargar => Some(false),
            Boton::Jg(jugabilidad::Bj::Mod) | Boton::Jg(jugabilidad::Bj::Ciclope) => Some(false),
            _ => None,
        }
    }
    /// las cinco estrellas para votar (x, y, ancho, alto), abajo al medio
    fn obra_estrellas(wf: f32, hf: f32) -> Vec<[f32; 4]> {
        let s = (hf * 0.1).max(44.0); let g = s * 0.16; let w = s * 1.25; let ancho = w * 5.0 + g * 4.0; let x0 = (wf - ancho) / 2.0; let y = hf - s - hf * 0.05;
        (0..5).map(|k| [x0 + k as f32 * (w + g), y, w, s]).collect()
    }
    /// tocar una estrella al votar (true: lo usó)
    pub(super) fn obra_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        if !self.obra.on || self.obra.e.fase != FaseO::Votar { return false; }
        let (ronda, mira, yo) = (self.obra.e.ronda, self.obra.e.mira, self.en_red.red.id.clone());
        if self.obra.e.parc.get(mira).map(|x| *x == yo).unwrap_or(true) { return false; }
        for (k, r) in Self::obra_estrellas(w, h).into_iter().enumerate() {
            if x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3] {
                let v = k as u8 + 1; self.obra.mi_voto = Some(v); self.son_nav("clic", None);
                self.obra.votos.insert((mira, yo), v);
                if self.en_red.en_sala() { let c = json!({"k": "obrav", "r": ronda, "m": mira, "v": v}).to_string(); self.en_red.red.publicar("a", &c, false); }
                return true;
            }
        }
        false
    }
    /// en un server (PvP, Build Battle, isla JBuddys): ¿cuál? (0 PvP, 1 Build Battle, 2 isla)
    fn srv_cual(&self) -> Option<u8> {
        if !self.lob.on { return None; }
        if self.pvp.on && self.mapa.as_ref().is_some_and(|m| m.nombre == crate::comun::pvp_juego::SALA) { return Some(0); }
        if self.obra.on && self.en_obra() { return Some(1); }
        if self.mapa.as_ref().is_some_and(|m| pm::es_jbs(&m.nombre)) { return Some(2); }
        None
    }
    /// los botones de los servers, arriba a la izquierda: «Salir de la sala» (rojo) y, en el Build Battle, «Tarea» (azul)
    fn srv_botones(&self, wf: f32, hf: f32) -> Vec<([f32; 4], u8)> {
        let Some(c) = self.srv_cual() else { return vec![] };
        let h = (hf * 0.07).max(30.0); let w = h * 2.6; let x = wf * 0.135; let y = hf * 0.03;
        let mut v = vec![([x, y, w, h], 0u8)]; if c == 1 { v.push(([x + w + h * 0.25, y, w * 0.8, h], 1)); } v
    }
    pub(super) fn srv_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        for (r, k) in self.srv_botones(w, h) {
            if x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3] {
                self.son_nav("clic", None);
                if k == 1 { self.obra.tarea_t = if self.obra.tarea_t > 0.5 { 0.4 } else { 6.0 }; return true; }
                match self.srv_cual() { Some(0) => self.pvp_salir(), Some(1) => self.obra_salir(), Some(2) => self.jbs_salir(), _ => {} }
                return true;
            }
        }
        false
    }
    pub(super) fn srv_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        for (r, k) in self.srv_botones(wf, hf) {
            let (col, txt) = if k == 0 { ([0.78, 0.16, 0.2, 0.92], "Salir de la sala") } else { ([0.12, 0.45, 0.92, 0.95], "Tarea") };
            l.caja(u, r[0], r[1], r[2], r[3], r[3] * 0.5, col);
            l.caja(u, r[0] + r[3] * 0.25, r[1] + r[3] * 0.08, r[2] - r[3] * 0.5, r[3] * 0.32, r[3] * 0.16, [1.0, 1.0, 1.0, 0.22]);
            let mut t = r[3] * 0.38; while l.ancho(t, txt) > r[2] * 0.86 { t *= 0.92; }
            l.texto(u, r[0] + (r[2] - l.ancho(t, txt)) / 2.0, r[1] + (r[3] - t) / 2.0 - t * 0.1, t, [1.0, 1.0, 1.0, 1.0], txt);
        }
    }
    /// el HUD: el tema y el reloj arriba, el cartel de cada parte, las estrellas al votar y el podio
    pub(super) fn obra_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        if !self.obra.on || !self.en_obra() { return; }
        let e = &self.obra.e; let bl = [1.0, 1.0, 1.0, 1.0]; let cx = wf / 2.0; let fondo = [0.03, 0.14, 0.3, 0.55]; let oro = [1.0, 0.85, 0.3, 1.0];
        let reloj = |s: f32| { let s = s.max(0.0).ceil() as i32; format!("{}:{:02}", s / 60, s % 60) };
        let tema = TEMAS[e.tema % TEMAS.len()];
        // (la barra de arriba)
        let (arriba, sub): (String, String) = match e.fase {
            FaseO::Esperando => ("Build Battle navideño".into(), "Esperando otro constructor · practicá en tu parcela · /empezar arranca igual · /salir".into()),
            FaseO::Tema => (format!("Ronda {}", e.ronda), "¡Preparate!".into()),
            FaseO::Construir => (format!("{tema}  ·  {}", reloj(T_OBRA - e.t)), match self.obra_mia() { Some(k) => format!("Tu parcela: {}", k + 1), None => "Mirando (no hay más parcelas libres)".into() }),
            FaseO::Votar => (format!("Votando: parcela {}  ·  {}", e.mira + 1, reloj(T_VOTO - e.t)), format!("Tema: {tema} · de {}", e.parc.get(e.mira).map(|x| self.obra_nombre(x)).unwrap_or_default())),
            FaseO::Fin => ("Resultados".into(), format!("Tema: {tema}")),
        };
        let th = hf * 0.045; let y = hf * 0.035; let _ = (fondo, bl);
        adornos::cartel_titulo(l, u, cx, y, th, &arriba, &sub, self.lob.t, [0.07, 0.27, 0.55], 1.0);
        // (el tema grande al arrancar)
        if e.fase == FaseO::Tema && e.t < 3.0 {
            let t = hf * 0.042; let s = format!("Tema: {tema}"); let a = l.ancho(t, &s); let yy = hf * 0.34;
            adornos::cartel(l, u, cx - a / 2.0 - t * 0.6, yy - t * 0.3, a + t * 1.2, t * 2.3, self.lob.t, [0.6, 0.1, 0.18], 1.0);
            l.texto(u, cx - a / 2.0, yy, t, oro, &s);
            let s2 = format!("Construí en {} minutos", (T_OBRA / 60.0) as i32); l.texto(u, cx - l.ancho(t * 0.38, &s2) / 2.0, yy + t * 1.2, t * 0.38, bl, &s2);
        }
        // (la tarjeta de la tarea: el objetivo de lo que toca ahora)
        if self.obra.tarea_t > 0.0 {
            let a = (self.obra.tarea_t / 0.4).min(1.0);
            let txt = match e.fase {
                FaseO::Esperando => "Esperá a otro constructor (o escribí /empezar). Mientras, practicá en tu parcela.".to_string(),
                FaseO::Tema | FaseO::Construir => match self.obra_mia() { Some(k) => format!("Construí «{tema}» en tu parcela {} con la Physics Gun y el botón de objetos. Quedan {}.", k + 1, reloj(if e.fase == FaseO::Tema { T_OBRA } else { T_OBRA - e.t })), None => format!("Tema: {tema}. No quedan parcelas libres: mirá y después votá.") },
                FaseO::Votar => format!("Votá la parcela {} con las estrellas de abajo (1 a 5). Tu parcela no la votás vos.", e.mira + 1),
                FaseO::Fin => "Mirá los resultados: en un ratito arranca otra ronda.".to_string(),
            };
            srv_tarjeta(l, u, wf, hf, "Tu tarea", &txt, a);
        }
        // (las estrellas para votar)
        if e.fase == FaseO::Votar {
            let mia = e.parc.get(e.mira).map(|x| *x == self.en_red.red.id).unwrap_or(false);
            if mia { let s = "Es tu parcela: los demás la están votando"; let t = hf * 0.035; l.texto(u, cx - l.ancho(t, s) / 2.0, hf * 0.86, t, oro, s); }
            else { for (k, r) in Self::obra_estrellas(wf, hf).into_iter().enumerate() {
                let elegida = self.obra.mi_voto.map(|v| v as usize > k).unwrap_or(false);
                l.caja(u, r[0], r[1], r[2], r[3], r[3] * 0.25, if elegida { [0.98, 0.72, 0.12, 0.95] } else { [0.1, 0.2, 0.4, 0.75] });
                let n = format!("{}★", k + 1); let t = r[3] * 0.34; l.texto(u, r[0] + (r[2] - l.ancho(t, &n)) / 2.0, r[1] + r[3] * 0.12, t, bl, &n);
                let w = ESTRELLAS[k]; let t2 = r[3] * 0.2; l.texto(u, r[0] + (r[2] - l.ancho(t2, w)) / 2.0, r[1] + r[3] * 0.6, t2, [0.9, 0.95, 1.0, 1.0], w);
            } }
        }
        // (el podio)
        if e.fase == FaseO::Fin {
            let mut orden: Vec<usize> = (0..e.parc.len()).collect(); orden.sort_by(|&a, &b| promedio(e.pts[b.min(e.pts.len().saturating_sub(1))]).partial_cmp(&promedio(e.pts[a.min(e.pts.len().saturating_sub(1))])).unwrap_or(std::cmp::Ordering::Equal));
            let t = hf * 0.06; let yy = hf * 0.26; let ancho = wf * 0.5;
            adornos::cartel(l, u, cx - ancho / 2.0, yy - t * 0.4, ancho, t * (2.0 + orden.len().min(5) as f32 * 0.75), self.lob.t, [0.05, 0.2, 0.45], 1.0);
            let titulo = match e.gano { Some(g) => format!("¡Ganó {}!", e.parc.get(g).map(|x| self.obra_nombre(x)).unwrap_or_default()), None => "Fin de la ronda".into() };
            l.texto(u, cx - l.ancho(t, &titulo) / 2.0, yy, t, oro, &titulo);
            for (i, &k) in orden.iter().take(5).enumerate() {
                let p = e.pts.get(k).copied().unwrap_or([0, 0]); let nom = e.parc.get(k).map(|x| self.obra_nombre(x)).unwrap_or_default();
                let s = format!("{}. {nom} — {:.1}★ ({} votos)", i + 1, promedio(p), p[1]); let t2 = t * 0.45;
                l.texto(u, cx - ancho / 2.0 + t * 0.5, yy + t * 1.25 + i as f32 * t * 0.75, t2, if i == 0 { oro } else { bl }, &s);
            }
        }
    }
}

/// una tarjeta chica con un título y un texto (en varias líneas), arriba al centro
fn srv_tarjeta(l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, tit: &str, txt: &str, a: f32) {
    let t = (hf * 0.03).max(12.0); let ancho = (wf * 0.46).max(t * 14.0);
    let mut lineas: Vec<String> = vec![]; let mut ac = String::new();
    for p in txt.split(' ') { let prueba = if ac.is_empty() { p.to_string() } else { format!("{ac} {p}") }; if l.ancho(t, &prueba) > ancho - t * 1.6 && !ac.is_empty() { lineas.push(std::mem::take(&mut ac)); ac = p.to_string(); } else { ac = prueba; } }
    if !ac.is_empty() { lineas.push(ac); }
    let alto = t * (2.4 + lineas.len() as f32 * 1.3); let (x, y) = ((wf - ancho) / 2.0, hf * 0.16);
    l.caja(u, x, y, ancho, alto, t * 0.8, [0.08, 0.32, 0.78, 0.9 * a]);
    l.caja(u, x + t * 0.4, y + t * 0.3, ancho - t * 0.8, t * 0.55, t * 0.3, [1.0, 1.0, 1.0, 0.18 * a]);
    l.texto(u, x + t * 0.8, y + t * 0.45, t * 1.05, [1.0, 0.9, 0.4, a], tit);
    for (k, ln) in lineas.iter().enumerate() { l.texto(u, x + t * 0.8, y + t * (1.9 + k as f32 * 1.3), t, [1.0, 1.0, 1.0, a], ln); }
}
