//! El Server 3 del lobby: la isla de los JBuddys (lobby_mapa/pvp.rs, `armar_jbs`). Cuatro bloques de juguete gigantes; al
//! acercarse a una se le abre la tapa y aparece «Entrar»: se hace la fila de ese minijuego y arranca con los que estén
//! (solo también, después de unos segundos). Durante el juego sos tu JBuddy: la cámara en tercera persona, tu JBuddy en
//! tu lugar (jbuddy.rs lo pega a tus pies) y sus habilidades cuentan: Velocidad (más rápido), Fuerza (empuja más),
//! Defensa (te mueven menos) y Suerte (premios extra). Los cuatro juegos, en el campo del medio (20 × 28 m):
//!   0. Lluvia de estrellas: caen estrellas, se atrapan pasando por encima (las doradas valen 3).
//!   1. Carrera arcoíris: 2 vueltas alrededor de la isla pasando por los aros, en orden.
//!   2. Rey de la isla: sumar segundos adentro del círculo y empujar a los demás («Empujar»).
//!   3. Pintá la isla: cada placa de goma eva que pisás queda de tu color; gana el que más pinta.
//! Por la red, como el duelo y el Build Battle: manda el de número más chico de la sala, publica el estado («jbs») y anota
//! lo que le mandan los demás: la fila («jbsq»), un regalo atrapado («jbsc»), el avance («jbsp»), una baldosa («jbst»);
//! el empujón («jbse») lo aplica el empujado.
use super::*;
use super::lobby_mapa::pvp as pm;
use jxjuego::vista;
use serde_json::{json, Value};
use std::f32::consts::{PI, TAU};

/// los minijuegos: nombre y cómo se juega
pub const JUEGOS: [(&str, &str); 4] = [
    ("Lluvia de estrellas", "Atrapá las estrellas que caen; las doradas valen 3. Tu Suerte suma premios"),
    ("Carrera arcoíris", "Pasá por los aros verdes en orden: 2 vueltas a la isla. Tu Velocidad ayuda"),
    ("Rey de la isla", "Quedate en el círculo y empujá a los demás. Fuerza empuja, Defensa te deja firme"),
    ("Pintá la isla", "Cada placa que pisás queda de tu color: gana el que más pinta"),
];
/// lo que dura cada juego (s), la cuenta y el final
const DURA: [f32; 4] = [60.0, 150.0, 60.0, 60.0]; const CUENTA: f32 = 7.0; const FIN: f32 = 9.0;
/// la fila: con 2 arranca a los 4 s; solo, a los 10 s
const FILA_2: f32 = 4.0; const FILA_1: f32 = 10.0;
/// el campo: medio ancho y medio largo; las placas de «Pintá la isla» (de 2 m)
const CX: f32 = 10.0; const CZ: f32 = 14.0; const BX: usize = 10; const BZ: usize = 14;
/// el círculo del rey de la isla
const IGLU_R: f32 = 4.5;
/// los aros de la carrera (alrededor de la sala, entre las cajas) y cuántos hay que pasar
const AROS: [[f32; 2]; 8] = [[0.0, -30.0], [19.0, -17.0], [21.0, 0.0], [19.0, 17.0], [0.0, 30.0], [-19.0, 17.0], [-21.0, 0.0], [-19.0, -17.0]];
const VUELTAS: u32 = 2;
/// los colores de cada jugador (tubos de vista.rs)
const COLORES: [i64; 4] = [vista::TUBO_VERDE, vista::TUBO_AZUL, vista::TUBO_AMARILLO, vista::TUBO_AMBAR];
const COLORES_HUD: [[f32; 4]; 4] = [[0.3, 0.85, 0.4, 1.0], [0.35, 0.6, 1.0, 1.0], [1.0, 0.88, 0.25, 1.0], [1.0, 0.6, 0.2, 1.0]];

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum FaseJ { #[default] Libre, Cuenta, Jugando, Fin }
impl FaseJ {
    fn n(self) -> u8 { match self { FaseJ::Libre => 0, FaseJ::Cuenta => 1, FaseJ::Jugando => 2, FaseJ::Fin => 3 } }
    fn de(n: u8) -> FaseJ { match n { 1 => FaseJ::Cuenta, 2 => FaseJ::Jugando, 3 => FaseJ::Fin, _ => FaseJ::Libre } }
}

/// el estado de la sala (lo manda el anfitrión)
#[derive(Clone, Debug, Default, PartialEq)]
pub struct EstadoJ {
    pub ronda: u32, pub juego: usize, pub fase: FaseJ, pub t: f32,
    /// los que juegan y sus puntos
    pub jug: Vec<String>, pub pts: Vec<u32>,
    /// los regalos que hay (número, x, z, dorado)
    pub regalos: Vec<(u32, f32, f32, bool)>,
    /// las baldosas pintadas: '.' nadie, '0'..'5' el jugador
    pub piso: String,
    /// la fila de cada juego (quién se anotó)
    pub fila: [Vec<String>; 4],
    pub gano: Option<usize>,
}

#[derive(Default)]
pub struct Jbs {
    pub on: bool,
    pub e: EstadoJ,
    /// el reloj, cuándo publiqué y cuándo llegó el último estado
    pub t: f32, envio_t: f32, ult_estado: f32,
    /// (anfitrión) cuánto hace que hay fila esperando, el próximo regalo, el número del próximo
    fila_t: f32, regalo_t: f32, regalo_n: u32,
    /// lo mío de esta ronda: la ronda arrancada, el aro que sigue, los segundos en el iglú, la última baldosa, el empujón
    ronda_vista: u32, aro: u32, iglu: f32, iglu_env: f32, baldosa: Option<usize>, empuje_cd: f32, atrapados: Vec<u32>,
    /// cómo estaba antes de transformarme (la cámara y la velocidad)
    antes: Option<(u8, f32)>,
    /// cuánto se abrió cada tapa (0 cerrada, 1 abierta)
    tapa: [f32; 4],
    /// la caja de al lado (para «Entrar»)
    cerca: Option<usize>,
    /// «/empezar»: arrancar ya
    forzar: bool,
    /// cuándo mandé mi JBuddy (para que los demás lo vean)
    jb_env: f32,
    /// la última ronda que se cobró (el oro y la victoria van una vez por ronda)
    premio_ronda: u32,
}

fn hash(k: u32, s: u32) -> f32 { let mut h = k.wrapping_mul(2654435761) ^ s.wrapping_mul(40503); h ^= h >> 15; h = h.wrapping_mul(2246822519); h ^= h >> 13; (h & 0xffff) as f32 / 65536.0 }

impl Juego {
    /// ¿en la isla o en el mapa de uno de sus juegos?
    pub fn en_jbs(&self) -> bool { self.mapa.as_ref().map(|m| pm::es_jbs(&m.nombre)).unwrap_or(false) }
    /// el juego del mapa en el que estoy (None: la isla u otro mapa)
    pub(crate) fn jbs_en_juego(&self) -> Option<usize> { self.mapa.as_ref().and_then(|m| pm::juego_de(&m.nombre)) }
    /// (otro jugador) ¿no se ve desde acá? En la isla no se ve a los que están en el mapa de un juego; en el mapa de un
    /// juego, sólo a los que juegan
    pub(crate) fn jbs_oculto(&self, id: &str) -> bool {
        if !self.jbs.on || !self.en_jbs() { return false; }
        let e = &self.jbs.e; let en_ronda = matches!(e.fase, FaseJ::Cuenta | FaseJ::Jugando | FaseJ::Fin) && e.jug.iter().any(|x| x == id);
        if self.jbs_en_juego().is_some() { !en_ronda } else { en_ronda }
    }
    /// a qué mapa tengo que estar: al del juego mientras juego mi ronda (hasta el podio), si no a la isla
    fn jbs_destino(&self) -> String {
        let e = &self.jbs.e;
        if matches!(e.fase, FaseJ::Cuenta | FaseJ::Jugando | FaseJ::Fin) && self.jbs_yo().is_some() { pm::jbs_mapa(e.juego) } else { pm::JBS.to_string() }
    }
    /// el atril del Server 3
    pub fn jbs_entrar(&mut self) {
        self.jbs = Default::default(); self.jbs.on = true;
        if !self.mapas.iter().any(|x| x == pm::JBS) { self.mapas.push(pm::JBS.to_string()); }
        self.lob.trans = Some(0.0); self.son_nav("jugar", Some("clic"));
        self.poner_mapa(pm::JBS);
        self.avisar("Isla JBuddys: acercate a un bloque gigante para entrar a su juego".into());
    }
    pub(crate) fn jbs_salir(&mut self) {
        self.jbs_destransformar(); self.jbs = Default::default();
        if self.en_red.en_sala() { self.en_red.red.dejar(); }
        if !self.mapas.iter().any(|x| x == lobby_mapa::LOBBY) { self.mapas.push(lobby_mapa::LOBBY.to_string()); }
        self.poner_mapa(lobby_mapa::LOBBY);
    }
    fn jbs_ids(&self) -> Vec<String> {
        let mut v: Vec<String> = self.en_red.red.remotos().iter().map(|r| r.id.clone()).collect(); v.push(self.en_red.red.id.clone()); v.sort(); v.dedup(); v
    }
    fn jbs_nombre(&self, id: &str) -> String {
        if id == self.en_red.red.id { return self.en_red.red.nombre.clone(); }
        self.en_red.red.remoto(id).map(|r| r.nombre.clone()).unwrap_or_else(|| "Alguien".into())
    }
    /// mi lugar en el juego de ahora (None: no juego)
    fn jbs_yo(&self) -> Option<usize> { let id = &self.en_red.red.id; self.jbs.e.jug.iter().position(|x| x == id) }
    /// las habilidades de mi JBuddy (velocidad, fuerza, defensa, suerte; de 0,2 a 1): su perfil y su nivel
    pub(crate) fn jbs_habil(&self) -> [f32; 4] {
        if self.jb.codigo.is_empty() { return [0.4; 4]; }
        let s = self.jb.id.bytes().fold(7u32, |a, b| a.wrapping_mul(31).wrapping_add(b as u32));
        let nv = (self.jb.nivel as f32 / 30.0).min(1.0);
        [0, 1, 2, 3].map(|k| (0.25 + hash(s, k as u32 + 1) * 0.45 + nv * 0.3).min(1.0))
    }
    /// ¿soy mi JBuddy ahora? (jugando un minijuego con un JBuddy vinculado)
    /// ¿ese jugador está jugando un minijuego ahora? (entonces se lo ve como su JBuddy)
    pub(crate) fn jbs_remoto_jugando(&self, id: &str) -> bool { matches!(self.jbs.e.fase, FaseJ::Cuenta | FaseJ::Jugando) && self.jbs.e.jug.iter().any(|x| x == id) }
    pub(crate) fn jbs_transformado(&self) -> bool { self.jbs.on && !self.jb.codigo.is_empty() && self.jbs_yo().is_some() && matches!(self.jbs.e.fase, FaseJ::Cuenta | FaseJ::Jugando) }
    fn jbs_destransformar(&mut self) { if let Some((c, v)) = self.jbs.antes.take() { self.camara = c; self.jug.vel_max = v; } }
    /// cada cuadro
    pub(super) fn jbs_paso(&mut self, dt: f32) {
        if !self.en_jbs() { if self.jbs.on && self.mapa.is_some() && !self.recargar && self.lob.trans.is_none() { self.jbs_destransformar(); self.jbs = Default::default(); } return; }
        if !self.jbs.on { self.jbs.on = true; }
        self.jbs.t += dt;
        // (la sala de este server: si seguía en la del lobby —o en otra—, se sale primero; si no, los objetos y el jugador de acá
        // aparecían en el lobby de los demás)
        if self.en_red.en_sala() && self.en_red.red.sala.as_ref().is_some_and(|s| s.m != pm::JBS) { self.en_red.red.dejar(); }
        if self.en_red.puente.is_some() && !self.en_red.en_sala() {
            let mut s = jxjuego::red::Sala::oficial(pm::JBS); s.n = "JXM Isla JBuddys".into(); s.pvp = false; s.vl = false; s.nb = false;
            if self.en_red.red.entrar(&s, None).is_ok() { self.en_red.empezar = true; }
        }
        // (mi JBuddy, cada 3 s, para que los demás me vean como él cuando juego)
        self.jbs.jb_env -= dt;
        if self.jbs.jb_env <= 0.0 && self.en_red.en_sala() { self.jbs.jb_env = 3.0; if let Some(mut d) = self.jb_info_red() { d["k"] = json!("jbsa"); self.en_red.red.publicar("a", &d.to_string(), false); } }
        let ids = self.jbs_ids();
        let manda = !self.en_red.en_sala() || ids.first().map(|x| *x == self.en_red.red.id).unwrap_or(true) || self.jbs.t - self.jbs.ult_estado > 4.0;
        if manda { self.jbs_mandar(dt); }
        // (cada juego en su mapa: al arrancar mi ronda voy al mapa del juego; al terminar el podio, vuelvo a la isla)
        let destino = self.jbs_destino(); let ahora = self.mapa.as_ref().map(|m| m.nombre.clone()).unwrap_or_default();
        if destino != ahora && !self.recargar && !self.carga.activa {
            if !self.mapas.iter().any(|x| *x == destino) { self.mapas.push(destino.clone()); }
            self.lob.trans = Some(0.0); self.son_nav("jugar", Some("clic")); self.poner_mapa(&destino);
        }
        let en_juego = self.jbs_en_juego();
        // (las tapas: se abren cuando me acerco; el bloque de al lado —sólo en la isla—)
        let p = self.jug.pos; self.jbs.cerca = None;
        if en_juego.is_none() { for (k, c) in pm::cajas().iter().enumerate() {
            let d = ((p[0] - c[0]).powi(2) + (p[2] - c[2]).powi(2)).sqrt();
            let quiere = if d < 9.0 { 1.0 } else { 0.0 }; let antes = self.jbs.tapa[k];
            self.jbs.tapa[k] += (quiere - antes) * (1.0 - (-4.0 * dt).exp());
            if antes < 0.3 && self.jbs.tapa[k] >= 0.3 { self.son_nav("abrir", Some("clic")); }
            if d < 7.5 && self.jbs.e.fase == FaseJ::Libre { self.jbs.cerca = Some(k); }
        } }
        // (transformarse o volver)
        let trans = self.jbs_transformado();
        if trans && self.jbs.antes.is_none() { self.jbs.antes = Some((self.camara, self.jug.vel_max)); self.camara = 1; let h = self.jbs_habil(); self.jug.vel_max = self.jbs.antes.unwrap().1 * (0.9 + 0.35 * h[0]); }
        if !trans && self.jbs.antes.is_some() { self.jbs_destransformar(); }
        let e = self.jbs.e.clone(); let yo = self.jbs_yo();
        // (ronda nueva, ya en el mapa del juego: a mi lugar alrededor del medio)
        if matches!(e.fase, FaseJ::Cuenta | FaseJ::Jugando) && e.ronda != self.jbs.ronda_vista && en_juego == Some(e.juego) && !self.recargar {
            self.jbs.ronda_vista = e.ronda; self.jbs.aro = 0; self.jbs.iglu = 0.0; self.jbs.iglu_env = 0.0; self.jbs.baldosa = None; self.jbs.atrapados.clear();
            if let Some(i) = yo { let n = e.jug.len().max(1); let a = i as f32 / n as f32 * TAU; let q = if e.juego == 1 { [AROS[0][0] - 3.0 + i as f32 * 1.5, AROS[0][1] - 4.0] } else { [a.sin() * 6.0, a.cos() * 6.0] };
                if let Some(mp) = self.mapa.as_ref() { self.jug.aparecer(&mp.mundo, [q[0], 1.1, q[1]], None); } self.jug.yaw = if e.juego == 1 { 0.0 } else { a + PI }; }
            self.avisar(format!("{}: {}", JUEGOS[e.juego].0, JUEGOS[e.juego].1));
        }
        if e.fase == FaseJ::Cuenta && yo.is_some() { self.jug.vel[0] = 0.0; self.jug.vel[2] = 0.0; }
        // (terminó: mi puesto; con JBuddy vinculado, el oro y la victoria en el servidor —una vez por ronda—)
        if e.fase == FaseJ::Fin && e.ronda != self.jbs.premio_ronda {
            self.jbs.premio_ronda = e.ronda;
            if let Some(i) = yo { let mio = e.pts.get(i).copied().unwrap_or(0); let puesto = 1 + e.pts.iter().filter(|&&q| q > mio).count();
                if mio > 0 || e.jug.len() >= 2 { self.jb_partida(puesto, e.jug.len(), e.juego); } }
        }
        // (el ranking de la sala: al entrar y cada minuto; sin conexión, cada 15 s)
        self.jb.rank_t += dt; if (self.jb.rank.is_empty() && self.jb.rank_t > 15.0) || self.jb.rank_t > 60.0 || (self.jb.rank.is_empty() && self.jb.rank_t > 1.0 && self.jb.rank_t - dt <= 1.0) { self.jb_pedir_rank(); }
        if e.fase == FaseJ::Jugando && en_juego == Some(e.juego) { if let Some(i) = yo { self.jbs_jugar(i, dt); } }
        self.jbs.empuje_cd = (self.jbs.empuje_cd - dt).max(0.0);
        // (sin armas: las manos)
        if self.armas.def().n != "Hands" { if let Some(i) = ARMAS.iter().position(|a| a.n == "Hands") { self.armas.elegir(&mut self.fis, i); } }
        self.jug.vida = 100.0;
    }
    /// lo de cada juego para mí
    fn jbs_jugar(&mut self, i: usize, dt: f32) {
        let e = self.jbs.e.clone(); let p = self.jug.pos; let h = self.jbs_habil();
        match e.juego {
            0 => for &(id, x, z, _) in &e.regalos {
                if self.jbs.atrapados.contains(&id) { continue; }
                if (p[0] - x).powi(2) + (p[2] - z).powi(2) < 1.4f32.powi(2) { self.jbs.atrapados.push(id); self.son_nav("regalo", Some("clic")); self.jbs_enviar("jbsc", json!({"g": id, "s": h[3]})); }
            },
            1 => {
                let k = (self.jbs.aro % AROS.len() as u32) as usize; let a = AROS[k];
                if self.jbs.aro < VUELTAS * AROS.len() as u32 && (p[0] - a[0]).powi(2) + (p[2] - a[1]).powi(2) < 3.2f32.powi(2) {
                    self.jbs.aro += 1; self.son_nav("aro", Some("clic")); let v = self.jbs.aro; self.jbs_enviar("jbsp", json!({"v": v}));
                    if v == VUELTAS * AROS.len() as u32 { self.avisar("¡Llegaste!".into()); }
                }
            }
            2 => {
                if p[0] * p[0] + p[2] * p[2] < IGLU_R * IGLU_R { self.jbs.iglu += dt; }
                self.jbs.iglu_env -= dt; if self.jbs.iglu_env <= 0.0 { self.jbs.iglu_env = 0.5; let v = self.jbs.iglu as u32; self.jbs_enviar("jbsp", json!({"v": v})); }
            }
            _ => {
                if p[0].abs() < CX && p[2].abs() < CZ {
                    let b = (((p[0] + CX) / 2.0) as usize).min(BX - 1) + (((p[2] + CZ) / 2.0) as usize).min(BZ - 1) * BX;
                    let mio = char::from(b'0' + i as u8);
                    if e.piso.chars().nth(b) != Some(mio) && self.jbs.baldosa != Some(b) { self.jbs.baldosa = Some(b); self.jbs_enviar("jbst", json!({"i": b})); }
                }
            }
        }
    }
    /// mandarle algo al que manda (si soy yo, me lo anoto directo)
    fn jbs_enviar(&mut self, k: &str, mut d: Value) {
        let yo = self.en_red.red.id.clone();
        d["k"] = json!(k);
        if self.en_red.en_sala() { self.en_red.red.publicar("a", &d.to_string(), false); }
        let ids = self.jbs_ids(); if !self.en_red.en_sala() || ids.first() == Some(&yo) { self.jbs_anotar(&yo, k, &d); }
    }
    /// (anfitrión) anotar lo que mandó alguien
    fn jbs_anotar(&mut self, de: &str, k: &str, d: &Value) {
        let e = &mut self.jbs.e; let mut i = e.jug.iter().position(|x| x == de);
        // (alguien que juega pero no figura —entró con la ronda empezada o se reconectó—: se lo suma, así sus puntos cuentan)
        if i.is_none() && e.fase == FaseJ::Jugando && matches!(k, "jbsc" | "jbsp" | "jbst") && e.jug.len() < 6 { e.jug.push(de.to_string()); e.pts.push(0); i = Some(e.jug.len() - 1); }
        match k {
            "jbsq" => { let j = d["j"].as_u64().unwrap_or(0) as usize % 4; for f in e.fila.iter_mut() { f.retain(|x| x != de); } if e.fase == FaseJ::Libre { e.fila[j].push(de.to_string()); } }
            "jbsc" => if let (Some(i), Some(g)) = (i, d["g"].as_u64()) {
                if let Some(r) = e.regalos.iter().position(|r| r.0 == g as u32) { let oro = e.regalos[r].3; e.regalos.remove(r);
                    let extra = hash(g as u32, e.ronda) < d["s"].as_f64().unwrap_or(0.4) as f32 * 0.35; e.pts[i] += if oro { 3 } else { 1 } + extra as u32; }
            },
            "jbsp" => if let Some(i) = i { let v = d["v"].as_u64().unwrap_or(0) as u32; if v > e.pts[i] { e.pts[i] = v; } },
            "jbst" => if let Some(i) = i { let b = d["i"].as_u64().unwrap_or(9999) as usize;
                if b < BX * BZ && e.fase == FaseJ::Jugando { let mut v: Vec<char> = e.piso.chars().collect(); if v.len() == BX * BZ { v[b] = char::from(b'0' + i as u8); e.piso = v.into_iter().collect(); } } },
            _ => {}
        }
    }
    /// el anfitrión: la fila, las fases, los regalos y los puntos
    fn jbs_mandar(&mut self, dt: f32) {
        let ids = self.jbs_ids(); let forzar = std::mem::take(&mut self.jbs.forzar); let antes = self.jbs.e.clone();
        let tb = self.jbs.t.to_bits();
        {
            let j = &mut self.jbs; let e = &mut j.e; e.t += dt;
            for f in e.fila.iter_mut() { f.retain(|x| ids.contains(x)); }
            match e.fase {
                FaseJ::Libre => {
                    // (la fila más larga arranca: con 2, a los 4 s; solo, a los 10)
                    let (g, n) = (0..4).map(|g| (g, e.fila[g].len())).max_by_key(|x| x.1).unwrap_or((0, 0));
                    if n == 0 { j.fila_t = 0.0; } else { j.fila_t += dt; }
                    if n > 0 && (forzar || (n >= 2 && j.fila_t >= FILA_2) || j.fila_t >= FILA_1) {
                        let jug: Vec<String> = e.fila[g].iter().take(6).cloned().collect();
                        *e = EstadoJ { ronda: e.ronda + 1, juego: g, fase: FaseJ::Cuenta, t: 0.0, pts: vec![0; jug.len()], jug, piso: ".".repeat(BX * BZ), ..Default::default() };
                        j.fila_t = 0.0; j.regalo_t = 0.0;
                    }
                }
                FaseJ::Cuenta => { if e.t >= CUENTA { e.fase = FaseJ::Jugando; e.t = 0.0; } }
                FaseJ::Jugando => {
                    if e.juego == 0 {
                        j.regalo_t -= dt;
                        if j.regalo_t <= 0.0 && e.regalos.len() < 14 { j.regalo_t = 0.55; j.regalo_n += 1; let n = j.regalo_n ^ tb;
                            e.regalos.push((j.regalo_n, (hash(n, 1) * 2.0 - 1.0) * (CX - 1.0), (hash(n, 2) * 2.0 - 1.0) * (CZ - 1.0), hash(n, 3) < 0.15)); }
                    }
                    if e.juego == 3 { for (i, p) in e.pts.iter_mut().enumerate() { let c = char::from(b'0' + i as u8); *p = e.piso.chars().filter(|x| *x == c).count() as u32; } }
                    let llego = e.juego == 1 && e.pts.iter().any(|&p| p >= VUELTAS * AROS.len() as u32);
                    let nadie = !e.jug.iter().any(|x| ids.contains(x));
                    if e.t >= DURA[e.juego] || llego || nadie {
                        e.gano = (0..e.jug.len()).max_by_key(|&k| e.pts[k]); e.fase = FaseJ::Fin; e.t = 0.0; e.regalos.clear();
                    }
                }
                FaseJ::Fin => { if e.t >= FIN { *e = EstadoJ { ronda: e.ronda, fila: std::mem::take(&mut e.fila), ..Default::default() }; } }
            }
        }
        let e = &self.jbs.e;
        let cambio = e.fase != antes.fase || e.ronda != antes.ronda || e.pts != antes.pts || e.regalos.len() != antes.regalos.len() || e.piso != antes.piso || e.fila != antes.fila;
        self.jbs.envio_t -= dt; self.jbs.ult_estado = self.jbs.t;
        if (cambio || self.jbs.envio_t <= 0.0) && self.en_red.en_sala() {
            self.jbs.envio_t = 0.5;
            let rg: Vec<Value> = e.regalos.iter().map(|r| json!([r.0, (r.1 * 10.0).round() / 10.0, (r.2 * 10.0).round() / 10.0, r.3])).collect();
            let c = json!({"k": "jbs", "r": e.ronda, "j": e.juego, "f": e.fase.n(), "t": e.t, "u": e.jug, "p": e.pts, "rg": rg, "ps": e.piso, "fi": e.fila, "g": e.gano.map(|g| g as i64).unwrap_or(-1)}).to_string();
            self.en_red.red.publicar("a", &c, false);
        }
    }
    /// lo que llega de la sala (true: era de la sala de los JBuddys)
    pub(crate) fn jbs_hecho(&mut self, de: &str, k: &str, d: &Value) -> bool {
        if !self.jbs.on { return true; }
        let ids = self.jbs_ids(); let manda = ids.first().map(|x| *x == self.en_red.red.id).unwrap_or(true);
        match k {
            "jbs" => {
                let menor = ids.first().cloned().unwrap_or_default();
                // (si mando yo pero llega una ronda en juego de otro —entré tarde o se cortó la conexión— y la mía está libre o
                // es más vieja, sigo la suya: antes la mía la pisaba y los puntos de los demás quedaban en 0)
                let suya_activa = d["f"].as_u64().unwrap_or(0) != 0; let ronda_suya = d["r"].as_u64().unwrap_or(0) as u32;
                let adopto = suya_activa && (self.jbs.e.fase == FaseJ::Libre || ronda_suya > self.jbs.e.ronda);
                if (manda && !adopto) || (!manda && menor != de && self.jbs.t - self.jbs.ult_estado < 2.5 && !adopto) { return true; }
                let l = |v: &Value| -> Vec<String> { v.as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect()).unwrap_or_default() };
                let fi = d["fi"].as_array().map(|a| [0, 1, 2, 3].map(|k| a.get(k).map(l).unwrap_or_default())).unwrap_or_default();
                let rg = d["rg"].as_array().map(|a| a.iter().map(|r| (r[0].as_u64().unwrap_or(0) as u32, r[1].as_f64().unwrap_or(0.0) as f32, r[2].as_f64().unwrap_or(0.0) as f32, r[3].as_bool().unwrap_or(false))).collect()).unwrap_or_default();
                let g = d["g"].as_i64().unwrap_or(-1);
                self.jbs.e = EstadoJ { ronda: d["r"].as_u64().unwrap_or(0) as u32, juego: d["j"].as_u64().unwrap_or(0) as usize % 4, fase: FaseJ::de(d["f"].as_u64().unwrap_or(0) as u8), t: d["t"].as_f64().unwrap_or(0.0) as f32,
                    jug: l(&d["u"]), pts: d["p"].as_array().map(|a| a.iter().map(|x| x.as_u64().unwrap_or(0) as u32).collect()).unwrap_or_default(), regalos: rg,
                    piso: d["ps"].as_str().unwrap_or("").to_string(), fila: fi, gano: if g >= 0 { Some(g as usize) } else { None } };
                self.jbs.ult_estado = self.jbs.t;
            }
            "jbsa" => self.jb_remoto(de, d),
            "jbse" => {
                // (me empujaron: menos con Defensa)
                if d["to"].as_str() == Some(self.en_red.red.id.as_str()) && self.jbs.e.fase == FaseJ::Jugando {
                    let k = 1.0 - 0.55 * self.jbs_habil()[2]; let (x, z) = (d["x"].as_f64().unwrap_or(0.0) as f32, d["z"].as_f64().unwrap_or(0.0) as f32);
                    self.jug.vel[0] += x * k; self.jug.vel[2] += z * k; self.jug.vel[1] = self.jug.vel[1].max(3.5 * k);
                    let n = self.jbs_nombre(de); self.avisar(format!("¡{n} te empujó!"));
                }
            }
            _ => if manda { self.jbs_anotar(de, k, d); },
        }
        true
    }
    /// el chat: «/salir», «/empezar»
    pub(crate) fn jbs_orden(&mut self, t: &str) -> bool {
        if !self.jbs.on || !t.starts_with('/') { return false; }
        match t.split_whitespace().next().unwrap_or("") { "/salir" => self.jbs_salir(), "/empezar" => self.jbs.forzar = true, _ => return false }
        true
    }
    pub(crate) fn jbs_boton(&self, b: Boton) -> Option<bool> {
        if !self.jbs.on || !self.en_jbs() { return None; }
        match b {
            Boton::Volar | Boton::Disparo | Boton::Disparo2 | Boton::Recargar | Boton::Arma | Boton::ArmaN(_) | Boton::Objetos | Boton::Deshacer => Some(false),
            Boton::Jg(jugabilidad::Bj::Mod) | Boton::Jg(jugabilidad::Bj::Ciclope) => Some(false),
            _ => None,
        }
    }
    /// el botón grande de abajo: «Entrar» al lado de una caja, «Empujar» en el iglú
    fn jbs_boton_geo(wf: f32, hf: f32) -> [f32; 4] { let h = (hf * 0.09).max(44.0); let w = h * 3.4; [(wf - w) / 2.0, hf - h - hf * 0.16, w, h] }
    pub(super) fn jbs_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        if !self.jbs.on || !self.en_jbs() { return false; }
        let r = Self::jbs_boton_geo(w, h); if !(x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3]) { return false; }
        if let Some(k) = self.jbs.cerca { self.son_nav("clic", Some("clic")); self.jbs_enviar("jbsq", json!({"j": k})); self.avisar(format!("Fila de {}: arranca enseguida", JUEGOS[k].0)); return true; }
        if self.jbs.e.fase == FaseJ::Jugando && self.jbs.e.juego == 2 && self.jbs_yo().is_some() && self.jbs.empuje_cd <= 0.0 {
            // (el más cercano a menos de 3 m, para donde lo tengo)
            let p = self.jug.pos; let h = self.jbs_habil();
            let otro = self.en_red.red.remotos().iter().filter(|r| self.jbs.e.jug.contains(&r.id)).map(|r| (r.id.clone(), r.pos[0] as f32 - p[0], r.pos[2] as f32 - p[2])).filter(|o| o.1 * o.1 + o.2 * o.2 < 9.0).min_by(|a, b| (a.1 * a.1 + a.2 * a.2).partial_cmp(&(b.1 * b.1 + b.2 * b.2)).unwrap_or(std::cmp::Ordering::Equal));
            self.jbs.empuje_cd = 1.6 - 0.6 * h[0];
            if let Some((id, dx, dz)) = otro { let d = (dx * dx + dz * dz).sqrt().max(0.1); let f = 7.0 + 9.0 * h[1]; self.jbs_enviar("jbse", json!({"to": id, "x": dx / d * f, "z": dz / d * f})); self.son_nav("golpe", Some("clic")); }
            else { self.avisar("No hay nadie cerca para empujar".into()); }
            return true;
        }
        false
    }
    /// lo que se dibuja: las tapas de los bloques, las estrellas, los aros, el círculo del rey y las placas pintadas
    pub(super) fn jbs_items(&self, items: &mut Vec<jxmotor::escena::ItemDin>) {
        if !self.jbs.on || !self.en_jbs() { return; }
        let en_juego = self.jbs_en_juego();
        // (las tapas: tablones de colores que giran sobre la bisagra de atrás —sólo en la isla—)
        if en_juego.is_none() { for (k, c) in pm::cajas().iter().enumerate() {
            let a = self.jbs.tapa[k] * 1.9; let hm = pm::CAJA_MEDIA + 0.25; let atras = if c[2] < 0.0 { -1.0 } else { 1.0 };
            let bis = [c[2] + atras * hm, pm::CAJA_ALTO];
            for s in 0..9 { let u = (s as f32 + 0.5) / 9.0 * 2.0 * hm; // (distancia de la bisagra hacia adelante)
                let z = bis[0] - atras * u * a.cos(); let y = bis[1] + u * a.sin();
                vista::tramo([c[0] - hm, y, z], [c[0] + hm, y, z], 0.26, if s % 3 == 1 { vista::TUBO_AMARILLO } else { [vista::TUBO_VERDE, vista::TUBO_AZUL, vista::TUBO_AMBAR, vista::TUBO_AMARILLO][k] }, items); }
        } }
        let e = &self.jbs.e; if !matches!(e.fase, FaseJ::Cuenta | FaseJ::Jugando) || en_juego != Some(e.juego) { return; }
        let t = self.jbs.t;
        match e.juego {
            // (las estrellas: de cinco puntas, paradas, girando y flotando; las doradas más grandes y gruesas)
            0 => for &(id, x, z, oro) in &e.regalos { if self.jbs.atrapados.contains(&id) { continue; }
                let cy = 1.05 + 0.18 * (t * 3.0 + id as f32).sin(); let r = if oro { 0.78 } else { 0.58 }; let g = t * 2.2 + id as f32 * 0.7;
                let pt = |k: usize| { let a = k as f32 / 10.0 * TAU; let rr = if k % 2 == 0 { r } else { r * 0.44 }; let lx = a.sin() * rr; [x + lx * g.cos(), cy + a.cos() * rr, z + lx * g.sin()] };
                let (mat, gr) = if oro { (vista::TUBO_AMARILLO, 0.11) } else { (vista::TUBO_AZUL, 0.085) };
                for k in 0..10 { vista::tramo(pt(k), pt(k + 1), gr, mat, items); }
                vista::tramo([x, cy - r * 0.2, z], [x, cy + r * 0.2, z], r * 0.3, mat, items); },
            1 => { let sig = (self.jbs.aro % AROS.len() as u32) as usize;
                for (k, a) in AROS.iter().enumerate() { let n = AROS[(k + 1) % AROS.len()]; let dir = [n[0] - a[0], n[1] - a[1]]; let l = (dir[0] * dir[0] + dir[1] * dir[1]).sqrt().max(0.1); let lado = [-dir[1] / l, dir[0] / l];
                    let mat = if k == sig { vista::TUBO_VERDE } else { vista::TUBO_AZUL }; let rr = 2.6;
                    for q in 0..16 { let (a0, a1) = (q as f32 / 16.0 * TAU, (q + 1) as f32 / 16.0 * TAU);
                        let pt = |ang: f32| [a[0] + lado[0] * ang.sin() * rr, 2.7 + ang.cos() * rr, a[1] + lado[1] * ang.sin() * rr];
                        vista::tramo(pt(a0), pt(a1), if k == sig { 0.16 } else { 0.09 }, mat, items); } } }
            2 => { for q in 0..32 { let (a0, a1) = (q as f32 / 32.0 * TAU, (q + 1) as f32 / 32.0 * TAU);
                    vista::tramo([a0.sin() * IGLU_R, 0.12, a0.cos() * IGLU_R], [a1.sin() * IGLU_R, 0.12, a1.cos() * IGLU_R], 0.12, vista::TUBO_AMBAR, items); }
                vista::tramo([0.0, 0.0, 0.0], [0.0, 3.0, 0.0], 0.12, vista::TUBO_AMARILLO, items); }
            // (las placas pintadas: llenas, del color de cada uno —antes eran tubos huecos y se veían sólo los bordes—)
            _ => for (b, ch) in e.piso.chars().enumerate() { let Some(i) = ch.to_digit(10) else { continue };
                let (x, z) = (-CX + 1.0 + (b % BX) as f32 * 2.0, -CZ + 1.0 + (b / BX) as f32 * 2.0);
                if self.can.bolas { let mut mm = m4::id(); mm[0] = 1.86; mm[5] = 0.08; mm[10] = 1.86; mm[12] = x; mm[13] = 0.07; mm[14] = z;
                    items.push(jxmotor::escena::ItemDin { m: super::canchas_juego::CAJA_MALLA, s0: 0, sn: super::canchas_juego::CAJA_IDX, mat: super::canchas_juego::COLOR_MAT[i as usize % 4], mm, esf: [x, 0.07, z, 1.4], fl: 0, h: vec![] }); }
                else { vista::tramo([x, 0.06, z], [x, 0.1, z], 0.92, COLORES[i as usize % 4], items); } },
        }
    }
    /// el HUD: el juego y su reloj, los puntos, la cuenta, el podio y el botón grande
    pub(super) fn jbs_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        if !self.jbs.on || !self.en_jbs() { return; }
        let e = &self.jbs.e; let bl = [1.0, 1.0, 1.0, 1.0]; let cx = wf / 2.0; let oro = [1.0, 0.85, 0.3, 1.0];
        let th = hf * 0.042; let y = hf * 0.02;
        let (arriba, sub): (String, String) = match e.fase {
            FaseJ::Libre => ("Isla JBuddys".into(), { let f: Vec<String> = (0..4).filter(|&g| !e.fila[g].is_empty()).map(|g| format!("{}: {} en la fila", JUEGOS[g].0, e.fila[g].len())).collect();
                if f.is_empty() { "Acercate a un bloque gigante para entrar · /salir vuelve al lobby".into() } else { f.join(" · ") } }),
            FaseJ::Cuenta | FaseJ::Jugando => (format!("{}  ·  {}", JUEGOS[e.juego].0, { let s = (if e.fase == FaseJ::Cuenta { DURA[e.juego] } else { DURA[e.juego] - e.t }).max(0.0).ceil() as i32; format!("{}:{:02}", s / 60, s % 60) }), JUEGOS[e.juego].1.into()),
            FaseJ::Fin => ("Resultados".into(), JUEGOS[e.juego].0.into()),
        };
        if !carteles::dibujar(l, "jbuddy", cx, y + hf * 0.07, hf * 0.13, wf * 0.8, &[(arriba.as_str(), 0.46, bl), (sub.as_str(), 0.25, [1.0, 0.9, 0.97, 1.0])], 1.0, 1.0) {
            adornos::cartel_titulo(l, u, cx, y + hf * 0.015, th, &arriba, &sub, self.jbs.t, [0.36, 0.12, 0.5], 1.0); }
        // (el ranking de la sala, a la izquierda mientras no se juega)
        if e.fase == FaseJ::Libre && !self.jb.rank.is_empty() {
            let (x0, w) = (wf * 0.015, (wf * 0.3).min(hf * 0.75)); let hb = hf * 0.1; let y0 = hf * 0.27;
            let fila = hf * 0.042; let n = self.jb.rank.len().min(8); let alto = fila * n as f32 + fila * 0.6;
            adornos::cartel(l, u, x0, y0 + hb * 0.55, w, alto + hb * 0.45, self.jbs.t, [0.12, 0.08, 0.3], 0.92);
            for (k, (nom, _m, nv, v, _p)) in self.jb.rank.iter().take(n).enumerate() {
                let yy = y0 + hb * 0.95 + k as f32 * fila; let tt = fila * 0.62;
                let medalla = [[1.0, 0.82, 0.2, 1.0], [0.85, 0.9, 1.0, 1.0], [0.95, 0.6, 0.35, 1.0]];
                if k < 3 { l.disco(u, x0 + fila * 0.65, yy + fila * 0.42, fila * 0.34, medalla[k]); }
                let pos = format!("{}", k + 1); l.texto(u, x0 + fila * 0.65 - l.ancho(tt * 0.9, &pos) / 2.0, yy + fila * 0.12, tt * 0.9, if k < 3 { [0.1, 0.05, 0.2, 1.0] } else { bl }, &pos);
                let mut s = format!("{nom} · Nv {nv}"); while l.ancho(tt, &s) > w * 0.62 && s.chars().count() > 4 { s.pop(); }
                l.texto(u, x0 + fila * 1.3, yy + fila * 0.12, tt, bl, &s);
                let vs = format!("{v}"); l.texto(u, x0 + w - l.ancho(tt, &vs) - fila * 0.4, yy + fila * 0.12, tt, oro, &vs);
            }
            let sub2 = match self.jb.jx { Some((hoy, tope, vict)) => format!("Tu oro de hoy {hoy}/{tope} · ganaste {vict}"), None => "Ganá juegos: oro para tu JBuddy".into() };
            if !carteles::dibujar(l, "logro", x0 + w / 2.0, y0 + hb * 0.3, hb, w * 1.05, &[("Ranking JBuddys", 0.46, oro), (sub2.as_str(), 0.24, bl)], 1.0, 1.0) {
                adornos::titulo(l, u, x0 + w / 2.0, y0, hb * 0.3, oro, "Ranking JBuddys"); }
        }
        // (los puntos, a la derecha)
        if e.fase != FaseJ::Libre {
            let t = hf * 0.03; let x0 = wf - wf * 0.22; let y0 = hf * 0.16;
            adornos::cartel(l, u, x0 - t * 0.5, y0 - t * 0.4, wf * 0.21, t * (1.6 + e.jug.len() as f32 * 1.3), self.jbs.t, [0.07, 0.27, 0.55], 1.0);
            for (k, id) in e.jug.iter().enumerate() { let s = format!("{}  {}", self.jbs_nombre(id), e.pts.get(k).copied().unwrap_or(0));
                l.disco(u, x0 + t * 0.3, y0 + k as f32 * t * 1.3 + t * 0.5, t * 0.32, COLORES_HUD[k % 4]); l.texto(u, x0 + t * 0.9, y0 + k as f32 * t * 1.3, t, bl, &s); }
        }
        // (la cuenta y el final)
        let grande: Option<(String, String)> = match e.fase {
            FaseJ::Cuenta => Some((format!("{}", (CUENTA - e.t).ceil().max(1.0) as i32), if self.jb.codigo.is_empty() { "Sin JBuddy vinculado: jugás vos (ponelo con su código en JBuddys)".into() } else { format!("¡Ahora sos {}!", self.jb.nombre) })),
            FaseJ::Fin => Some((match e.gano { Some(g) => format!("¡Ganó {}!", e.jug.get(g).map(|x| self.jbs_nombre(x)).unwrap_or_default()), None => "Fin".into() }, "Volvés a la sala en unos segundos".into())),
            _ => None,
        };
        let grande = match grande { Some((a, b)) if e.fase == FaseJ::Fin && carteles::dibujar(l, "logro", cx, hf * 0.38, hf * 0.2, wf * 0.85, &[(a.as_str(), 0.5, oro), (b.as_str(), 0.24, bl)], (e.t / 0.2).min(1.0) * ((FIN - e.t) / 0.4).clamp(0.0, 1.0), carteles::pop(e.t)) => None, g => g };
        if let Some((a, b)) = grande { let t = hf * if e.fase == FaseJ::Cuenta { 0.13 } else { 0.07 }; let yy = hf * 0.3; let an = l.ancho(t, &a).max(l.ancho(t * 0.32, &b));
            adornos::cartel(l, u, cx - an / 2.0 - t * 0.5, yy - t * 0.2, an + t, t * 1.9, self.jbs.t, [0.36, 0.12, 0.5], 1.0); adornos::titulo(l, u, cx, yy, t, oro, &a); l.texto(u, cx - l.ancho(t * 0.32, &b) / 2.0, yy + t * 1.08, t * 0.32, bl, &b); }
        // (el botón grande)
        let txt = if let Some(k) = self.jbs.cerca { Some(format!("Entrar: {}", JUEGOS[k].0)) } else if e.fase == FaseJ::Jugando && e.juego == 2 && self.jbs_yo().is_some() { Some(if self.jbs.empuje_cd > 0.0 { "…".into() } else { "Empujar".into() }) } else { None };
        if let Some(s) = txt { let r = Self::jbs_boton_geo(wf, hf); let t = r[3] * 0.36; let s = if l.ancho(t, &s) > r[2] * 0.92 { s.replace("Entrar: ", "") } else { s }; adornos::boton(l, u, r, &s, [0.2, 0.7, 0.3, 0.95]);
            if let Some(k) = self.jbs.cerca { let d = JUEGOS[k].1; let t2 = hf * 0.026; l.texto(u, cx - l.ancho(t2, d) / 2.0, r[1] - t2 * 1.6, t2, [1.0, 1.0, 0.85, 1.0], d); } }
    }
}

impl Juego {
    /// (pruebas en la compu) poner en escena los carteles: «zona» (entrar a la zona Social del lobby), «sala» (la sala de los
    /// JBuddys con el ranking) o «fin» (el final de un juego que ganaste)
    pub fn carteles_prueba(&mut self, modo: &str) {
        match modo {
            "zona" => { let p = super::lobby_mapa::zona_a_mundo(2, 0.0, super::lobby_mapa::ZONAS[2].2 + 12.0, 1.2); if let Some(mp) = self.mapa.as_ref() { self.jug.aparecer(&mp.mundo, p, None); } }
            "sala" | "fin" => {
                self.jbs.on = true;
                self.jb.rank = vec![("Messi".into(), "messi".into(), 7, 12, 20), ("Kitty".into(), "hello_kitty".into(), 5, 9, 15), ("Pusheen".into(), "pusheen".into(), 4, 6, 11), ("Rick".into(), "rick".into(), 3, 4, 9), ("Steve".into(), "steve_minecraft".into(), 2, 2, 6)];
                self.jb.jx = Some((9, 20, 4)); self.jb.rank_t = 0.0;
                if modo == "fin" { self.jbs.e = EstadoJ { ronda: 7, fase: FaseJ::Fin, t: 0.6, jug: vec![self.en_red.red.id.clone(), "beto".into()], pts: vec![14, 8], gano: Some(0), ..Default::default() }; self.jbs.premio_ronda = 7; }
            }
            _ => {}
        }
    }
}
