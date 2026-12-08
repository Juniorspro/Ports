//! El server de duelo del lobby (el atril «Server 1»): equipos rojo y verde de 1 a 3 jugadores, rondas a muerte (el que
//! muere mirá volando, invisible, hasta la ronda siguiente), gana la partida el primero que llega a 6 y se pasa al mapa
//! siguiente de los 5 navideños (lobby_mapa/pvp.rs). Cada ronda toca un arma al azar (más la pistola).
//!
//! Por la red: todos están en la misma sala (la de «LB_PvP1», para los 5 mapas). Manda el anfitrión, que es el de número
//! más chico de la sala (todos lo calculan igual): lleva la ronda, los puntos, los muertos y los equipos y los publica
//! («pvp») cada medio segundo; cada uno avisa cuando se muere («pvpm»). La llave de admin sólo está guardada como hash:
//! con «/admin LLAVE» en el chat se puede volar invisible cuando quiera, pasar de mapa y reiniciar («pvpa»).
use super::*;
use super::lobby_mapa::pvp as pm;
use serde_json::{json, Value};

/// la sala de la red del duelo (la misma para los 5 mapas)
pub const SALA: &str = "LB_PvP1";
/// las rondas para ganar la partida
pub const GANA: u32 = 6;
/// las armas que tocan por ronda (de las propias; con la pistola de segunda)
pub const ARMAS_RONDA: [&str; 6] = ["Akm", "Sniper", "Shotgun", "Smg", "Revolver", "Crossbow"];
/// el hash de la llave de admin (red::hash_txt): la llave no está escrita en ningún lado
const ADMIN_HASH: &str = "rzu0za";
/// cuánto dura cada cosa (s): la cuenta antes de la ronda, el cartel del fin de ronda, el de la partida y el tope de una ronda
const CUENTA: f32 = 4.0; const FIN_RONDA: f32 = 4.0; const FIN_PARTIDA: f32 = 8.0; const TOPE_RONDA: f32 = 150.0;

/// la fase de la partida
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Fase { #[default] Esperando, Cuenta, Jugando, FinRonda, FinPartida }
impl Fase {
    fn n(self) -> u8 { match self { Fase::Esperando => 0, Fase::Cuenta => 1, Fase::Jugando => 2, Fase::FinRonda => 3, Fase::FinPartida => 4 } }
    fn de(n: u8) -> Fase { match n { 1 => Fase::Cuenta, 2 => Fase::Jugando, 3 => Fase::FinRonda, 4 => Fase::FinPartida, _ => Fase::Esperando } }
}

/// el estado del duelo (lo manda el anfitrión; los demás lo copian)
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Estado { pub ronda: u32, pub pts: [u32; 2], pub mapa: usize, pub arma: usize, pub fase: Fase, pub t: f32, pub eq: [Vec<String>; 2], pub muertos: Vec<String>, pub gano: Option<usize> }

#[derive(Default)]
pub struct Pvp {
    /// estoy en el server de duelo
    pub on: bool,
    pub e: Estado,
    /// mi equipo en esta ronda (None: miro, porque no hay lugar o recién entré)
    pub equipo: Option<usize>,
    /// muerto en esta ronda (o sin equipo): vuela invisible, sin armas
    pub espectando: bool,
    /// el admin (puso la llave) y si está volando invisible por su cuenta
    pub admin: bool, pub admin_vuela: bool,
    /// lo que llevé: la ronda que ya arranqué, cuándo publiqué, el reloj
    ronda_vista: u32, envio_t: f32, pub t: f32,
    /// el anfitrión: cuándo llegó el último estado (si se fue, toma el mando el que sigue)
    ult_estado: f32,
    /// dónde arrancó la ronda (para quedarse quieto en la cuenta)
    quieto: Option<([f32; 3], f32)>,
    /// el admin pidió algo al anfitrión: pasar de mapa (Some(mapa)) o reiniciar
    pedido_mapa: Option<usize>, pedido_reinicio: bool,
    /// (para las fotos de prueba: jugadores de mentira en la sala)
    pub prueba_ids: Vec<String>,
}

/// el número de mi equipo en una lista de ids (y mi lugar en él)
fn lugar(eq: &[Vec<String>; 2], id: &str) -> Option<(usize, usize)> { (0..2).find_map(|e| eq[e].iter().position(|x| x == id).map(|i| (e, i))) }

impl Juego {
    /// ¿estoy en un mapa del duelo?
    pub fn en_pvp(&self) -> bool { self.mapa.as_ref().map(|m| pm::indice(&m.nombre).is_some()).unwrap_or(false) }
    /// el atril del Server 1: cargar el mapa del duelo y entrar a su sala
    pub fn pvp_entrar(&mut self) {
        self.pvp = Default::default(); self.pvp.on = true; self.pvp.ronda_vista = u32::MAX;
        let m = pm::MAPAS[0].0; if !self.mapas.iter().any(|x| x == m) { self.mapas.push(m.to_string()); }
        self.lob.trans = Some(0.0); self.son_nav("jugar", Some("clic"));
        self.poner_mapa(m);
        self.avisar(format!("Duelo navideño: equipos de 1 a 3, gana el primero que llega a {GANA}"));
    }
    /// salir del duelo (volver al lobby)
    pub(crate) fn pvp_salir(&mut self) {
        self.pvp = Default::default();
        if self.en_red.en_sala() { self.en_red.red.dejar(); }
        if !self.mapas.iter().any(|x| x == lobby_mapa::LOBBY) { self.mapas.push(lobby_mapa::LOBBY.to_string()); }
        self.poner_mapa(lobby_mapa::LOBBY);
    }
    /// los de la sala, ordenados (el primero manda)
    fn pvp_ids(&self) -> Vec<String> {
        let mut v: Vec<String> = self.en_red.red.remotos().iter().map(|r| r.id.clone()).collect(); v.push(self.en_red.red.id.clone()); v.extend(self.pvp.prueba_ids.iter().cloned());
        v.sort(); v.dedup(); v
    }
    fn pvp_anfitrion(&self) -> bool { !self.en_red.en_sala() || self.pvp_ids().first().map(|x| *x == self.en_red.red.id).unwrap_or(true) }
    fn pvp_nombre(&self, id: &str) -> String {
        if id == self.en_red.red.id { return self.en_red.red.nombre.clone(); }
        self.en_red.red.remoto(id).map(|r| r.nombre.clone()).unwrap_or_else(|| "Alguien".into())
    }
    /// cada cuadro: entrar a la sala, el anfitrión lleva la partida, cada uno arranca su ronda, la cuenta y el espectador
    pub(super) fn pvp_paso(&mut self, dt: f32) {
        let en = self.en_pvp();
        if !en { if self.pvp.on && self.mapa.is_some() && !self.recargar && self.lob.trans.is_none() { self.pvp = Default::default(); } return; }
        if !self.pvp.on { self.pvp.on = true; }
        self.pvp.t += dt;
        // (la sala del duelo, si hay red)
        // (la sala de este server: si seguía en la del lobby —o en otra—, se sale primero; si no, los objetos y el jugador de acá
        // aparecían en el lobby de los demás)
        if self.en_red.en_sala() && self.en_red.red.sala.as_ref().is_some_and(|s| s.m != SALA) { self.en_red.red.dejar(); }
        if self.en_red.puente.is_some() && !self.en_red.en_sala() {
            let mut s = jxjuego::red::Sala::oficial(SALA); s.n = "JXM Duelo navideño".into(); s.pvp = true; s.vl = false; s.nb = false;
            if self.en_red.red.entrar(&s, None).is_ok() { self.en_red.empezar = true; }
        }
        // (el anfitrión: si no llega nada hace rato, el que sigue toma el mando)
        let manda = self.pvp_anfitrion() || self.pvp.t - self.pvp.ult_estado > 4.0;
        if manda { self.pvp_mandar(dt); }
        // (el mapa de la partida: si es otro, cargarlo)
        let m = pm::MAPAS[self.pvp.e.mapa.min(pm::MAPAS.len() - 1)].0;
        if self.mapa.as_ref().map(|x| x.nombre != m).unwrap_or(false) && !self.recargar { if !self.mapas.iter().any(|x| x == m) { self.mapas.push(m.to_string()); } self.poner_mapa(m); return; }
        // (arranca una ronda nueva: a mi lado del mapa, con el arma de la ronda)
        if matches!(self.pvp.e.fase, Fase::Cuenta | Fase::Jugando) && self.pvp.e.ronda != self.pvp.ronda_vista { self.pvp.ronda_vista = self.pvp.e.ronda; self.pvp_arrancar(); }
        if self.pvp.e.fase == Fase::Esperando && self.pvp.ronda_vista != 0 { self.pvp.ronda_vista = 0; self.pvp_arrancar(); }
        // (en la cuenta, quieto en su lugar)
        if self.pvp.e.fase == Fase::Cuenta { if let Some((p, y)) = self.pvp.quieto { self.jug.pos = p; self.jug.vel = [0.0; 3]; let _ = y; } } else { self.pvp.quieto = None; }
        // (mirando: vuela, sin armas, sin que lo vean ni le peguen)
        let mira = self.pvp.espectando || self.pvp.admin_vuela;
        if mira { self.jug.noclip = true; self.jug.vida = 100.0; if self.armas.def().n != "Hands" { if let Some(i) = ARMAS.iter().position(|a| a.n == "Hands") { self.armas.elegir(&mut self.fis, i); } } }
        // (la ronda: el arma que toca o la pistola, nada más)
        if !mira { let l = self.pvp_lista(); if !l.contains(&self.armas.def().n) { self.pvp_dar_arma(0); } }
    }
    /// las armas que se pueden tener ahora (la de la ronda y la pistola)
    pub(crate) fn pvp_lista(&self) -> Vec<&'static str> { vec![ARMAS_RONDA[self.pvp.e.arma % ARMAS_RONDA.len()], "Pistol"] }
    pub(crate) fn pvp_dar_arma(&mut self, k: usize) {
        let l = self.pvp_lista(); let Some(n) = l.get(k) else { return };
        if let Some(i) = ARMAS.iter().position(|a| a.n == *n) { if self.armas.i != i { self.armas.elegir(&mut self.fis, i); } self.armas.mun_reiniciar(); }
    }
    /// al empezar una ronda (o al esperar): mi equipo, mi lugar, vivo y con el arma
    fn pvp_arrancar(&mut self) {
        let k = self.pvp.e.mapa.min(pm::MAPAS.len() - 1); let id = self.en_red.red.id.clone();
        let (eq, i) = match lugar(&self.pvp.e.eq, &id) { Some((e, i)) => (Some(e), i), None => (None, 0) };
        // (esperando rivales: se practica del lado rojo)
        let (eq, i) = if self.pvp.e.fase == Fase::Esperando { (Some(0), (self.pvp.t * 7.0) as usize % 3) } else { (eq, i) };
        self.pvp.equipo = eq;
        self.jug.vida = 100.0; self.muerto = false; self.jg.nat.muerte = None; self.jg.tumbado = false;
        if let Some(e) = eq {
            self.pvp.espectando = false; self.jug.noclip = self.pvp.admin_vuela;
            let (p, y) = pm::spawns(k)[e][i % 3];
            if let Some(mp) = self.mapa.as_ref() { self.jug.aparecer(&mp.mundo, p, None); } self.jug.yaw = y; self.jug.pitch = 0.0;
            self.pvp.quieto = if self.pvp.e.fase == Fase::Cuenta { Some((self.jug.pos, y)) } else { None };
            self.pvp_dar_arma(0);
        } else {
            self.pvp.espectando = true; let (p, y) = pm::espectador(k); self.jug.pos = p; self.jug.vel = [0.0; 3]; self.jug.yaw = y; self.jug.pitch = -0.5;
        }
    }
    /// dónde reaparece al morir en el duelo (y si mira): en la ronda, arriba mirando; esperando, en su lado
    pub(crate) fn pvp_reaparecer(pv: &mut Pvp) -> Option<([f32; 3], f32)> {
        if !pv.on { return None; }
        let k = pv.e.mapa.min(pm::MAPAS.len() - 1);
        if matches!(pv.e.fase, Fase::Jugando | Fase::Cuenta | Fase::FinRonda) && pv.equipo.is_some() {
            pv.espectando = true; return Some(pm::espectador(k));
        }
        let (p, y) = pm::spawns(k)[0][(pv.t * 13.0) as usize % 3]; Some((p, y))
    }
    /// me morí: aviso a la sala (y si soy el anfitrión, me anoto)
    pub(crate) fn pvp_me_mori(&mut self) {
        if !self.pvp.on || self.pvp.e.fase != Fase::Jugando || self.pvp.equipo.is_none() { return; }
        let id = self.en_red.red.id.clone();
        if !self.pvp.e.muertos.contains(&id) { self.pvp.e.muertos.push(id); }
        if self.en_red.en_sala() { let c = json!({"k": "pvpm", "r": self.pvp.e.ronda}).to_string(); self.en_red.red.publicar("a", &c, false); }
    }
    /// el anfitrión: lleva la partida y la publica
    fn pvp_mandar(&mut self, dt: f32) {
        let ids = self.pvp_ids(); let n = ids.len().min(6);
        let (pmapa, preini, tb) = (self.pvp.pedido_mapa.take(), std::mem::take(&mut self.pvp.pedido_reinicio), self.pvp.t.to_bits());
        let e = &mut self.pvp.e; let antes = e.clone(); e.t += dt;
        // (el admin pidió pasar de mapa o reiniciar)
        if let Some(m) = pmapa { *e = Estado { mapa: m % pm::MAPAS.len(), ..Default::default() }; }
        if preini { *e = Estado { mapa: e.mapa, ..Default::default() }; }
        let presente = |x: &String| ids.contains(x);
        let vivos = |e: &Estado, k: usize| e.eq[k].iter().filter(|x| presente(x) && !e.muertos.contains(x)).count();
        let azar = |s: u32| { let mut h = s.wrapping_mul(2654435761) ^ tb; h ^= h >> 13; h = h.wrapping_mul(0x5bd1e995); h ^= h >> 15; h };
        let nueva_ronda = |e: &mut Estado| {
            e.ronda += 1; e.fase = Fase::Cuenta; e.t = 0.0; e.muertos.clear(); e.gano = None;
            let a = azar(e.ronda) as usize % ARMAS_RONDA.len(); e.arma = if a == e.arma && ARMAS_RONDA.len() > 1 { (a + 1) % ARMAS_RONDA.len() } else { a };
            // (los equipos: alternados en el orden de la sala; hasta 3 por lado)
            e.eq = [vec![], vec![]]; for (i, x) in ids.iter().take(6).enumerate() { e.eq[i % 2].push(x.clone()); }
        };
        match e.fase {
            Fase::Esperando => { if n >= 2 { e.pts = [0, 0]; e.ronda = 0; nueva_ronda(e); } }
            Fase::Cuenta => { if n < 2 { *e = Estado { mapa: e.mapa, ..Default::default() }; } else if e.t >= CUENTA { e.fase = Fase::Jugando; e.t = 0.0; } }
            Fase::Jugando => {
                let (a, b) = (vivos(e, 0), vivos(e, 1));
                let fin = if a == 0 || b == 0 { Some(if a > b { Some(0) } else if b > a { Some(1) } else { None }) }
                    else if e.t >= TOPE_RONDA { Some(if a > b { Some(0) } else if b > a { Some(1) } else { None }) } else { None };
                if let Some(g) = fin { if let Some(g) = g { e.pts[g] += 1; } e.gano = g; e.fase = Fase::FinRonda; e.t = 0.0; }
                if n < 2 { *e = Estado { mapa: e.mapa, ..Default::default() }; }
            }
            Fase::FinRonda => { if e.t >= FIN_RONDA {
                if let Some(g) = (0..2).find(|&g| e.pts[g] >= GANA) { e.gano = Some(g); e.fase = Fase::FinPartida; e.t = 0.0; }
                else if n >= 2 { nueva_ronda(e); } else { *e = Estado { mapa: e.mapa, ..Default::default() }; } } }
            Fase::FinPartida => { if e.t >= FIN_PARTIDA { let m = (e.mapa + 1) % pm::MAPAS.len(); *e = Estado { mapa: m, ..Default::default() }; if n >= 2 { e.pts = [0, 0]; nueva_ronda(e); } } }
        }
        let cambio = e.fase != antes.fase || e.ronda != antes.ronda || e.pts != antes.pts || e.muertos.len() != antes.muertos.len() || e.mapa != antes.mapa;
        self.pvp.envio_t -= dt; self.pvp.ult_estado = self.pvp.t;
        if (cambio || self.pvp.envio_t <= 0.0) && self.en_red.en_sala() {
            self.pvp.envio_t = 0.5; let e = &self.pvp.e;
            let c = json!({"k": "pvp", "r": e.ronda, "p": [e.pts[0], e.pts[1]], "m": e.mapa, "w": e.arma, "f": e.fase.n(), "t": e.t, "a": e.eq[0], "b": e.eq[1], "mu": e.muertos, "g": e.gano.map(|g| g as i64).unwrap_or(-1)}).to_string();
            self.en_red.red.publicar("a", &c, false);
        }
    }
    /// lo que llega de la sala (true: era del duelo)
    pub(crate) fn pvp_hecho(&mut self, de: &str, k: &str, d: &Value) -> bool {
        match k {
            "pvp" => {
                if !self.pvp.on { return true; }
                // (sólo del que manda: el de número más chico; si yo soy más chico, no le hago caso)
                let ids = self.pvp_ids(); let menor = ids.first().cloned().unwrap_or_default();
                if menor == self.en_red.red.id || (menor != de && self.pvp.t - self.pvp.ult_estado < 2.5) { return true; }
                let l = |v: &Value| -> Vec<String> { v.as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect()).unwrap_or_default() };
                let p = d["p"].as_array().map(|a| [a.first().and_then(|x| x.as_u64()).unwrap_or(0) as u32, a.get(1).and_then(|x| x.as_u64()).unwrap_or(0) as u32]).unwrap_or([0, 0]);
                let g = d["g"].as_i64().unwrap_or(-1);
                let nuevo = Estado { ronda: d["r"].as_u64().unwrap_or(0) as u32, pts: p, mapa: d["m"].as_u64().unwrap_or(0) as usize % pm::MAPAS.len(), arma: d["w"].as_u64().unwrap_or(0) as usize % ARMAS_RONDA.len(),
                    fase: Fase::de(d["f"].as_u64().unwrap_or(0) as u8), t: d["t"].as_f64().unwrap_or(0.0) as f32, eq: [l(&d["a"]), l(&d["b"])], muertos: l(&d["mu"]), gano: if g >= 0 { Some(g as usize) } else { None } };
                // (el aviso de quién ganó la ronda o la partida)
                if nuevo.fase != self.pvp.e.fase { match (nuevo.fase, nuevo.gano) {
                    (Fase::FinRonda, Some(g)) => self.avisar(format!("Ronda para el equipo {}", ["Rojo", "Verde"][g])),
                    (Fase::FinRonda, None) => self.avisar("Ronda empatada".into()),
                    (Fase::FinPartida, Some(g)) => self.avisar(format!("¡Ganó el equipo {}!", ["Rojo", "Verde"][g])),
                    _ => {} } }
                self.pvp.e = nuevo; self.pvp.ult_estado = self.pvp.t;
                true
            }
            "pvpm" => {
                // (otro se murió: si mando yo, lo anoto)
                if self.pvp.on && d["r"].as_u64().unwrap_or(0) as u32 == self.pvp.e.ronda && !self.pvp.e.muertos.iter().any(|x| x == de) {
                    self.pvp.e.muertos.push(de.to_string()); let n = self.pvp_nombre(de); self.avisar(format!("{n} quedó afuera"));
                }
                true
            }
            "pvpa" => {
                // (lo que pide el admin: trae su llave en hash y lo hace el que manda)
                if d["h"].as_str() != Some(ADMIN_HASH) { return true; }
                match d["c"].as_str() { Some("mapa") => self.pvp.pedido_mapa = Some(d["m"].as_u64().unwrap_or(0) as usize), Some("reiniciar") => self.pvp.pedido_reinicio = true, _ => {} }
                true
            }
            _ => false,
        }
    }
    /// el chat del duelo: «/admin LLAVE», y siendo admin «/volar», «/mapa N», «/reiniciar» (true: era una orden)
    pub(crate) fn pvp_orden(&mut self, t: &str) -> bool {
        if !self.pvp.on || !t.starts_with('/') { return false; }
        let mut p = t.split_whitespace(); let o = p.next().unwrap_or(""); let a = p.next().unwrap_or("");
        match o {
            "/salir" => self.pvp_salir(),
            "/admin" => { if jxjuego::red::hash_txt(a) == ADMIN_HASH { self.pvp.admin = true; self.avisar("Admin: /volar, /mapa 1-5, /reiniciar".into()); } else { self.avisar("Llave incorrecta".into()); } }
            "/volar" if self.pvp.admin => { self.pvp.admin_vuela = !self.pvp.admin_vuela; if !self.pvp.admin_vuela { self.jug.noclip = false; } self.avisar(if self.pvp.admin_vuela { "Volando invisible".into() } else { "Caminando".into() }); }
            "/mapa" | "/reiniciar" if self.pvp.admin => {
                let m = a.parse::<usize>().unwrap_or(1).clamp(1, pm::MAPAS.len()) - 1;
                if o == "/mapa" { self.pvp.pedido_mapa = Some(m); } else { self.pvp.pedido_reinicio = true; }
                if self.en_red.en_sala() { let c = json!({"k": "pvpa", "c": &o[1..], "m": m, "h": ADMIN_HASH}).to_string(); self.en_red.red.publicar("a", &c, false); }
                self.avisar(if o == "/mapa" { format!("Mapa: {}", pm::MAPAS[m].1) } else { "Partida reiniciada".into() });
            }
            _ => return false,
        }
        true
    }
    /// invisible y volando para los demás (los bits que se publican)
    pub(crate) fn pvp_bits(&self) -> i32 { if self.pvp.on && (self.pvp.espectando || self.pvp.admin_vuela) { 256 | 16 } else { 0 } }
    /// ¿se puede disparar? (mirando, no; en la cuenta, tampoco)
    pub(crate) fn pvp_boton(&self, b: Boton) -> Option<bool> {
        if !self.pvp.on { return None; }
        let mira = self.pvp.espectando || self.pvp.admin_vuela;
        match b {
            Boton::Disparo | Boton::Disparo2 | Boton::Recargar | Boton::Arma | Boton::ArmaN(_) if mira || self.pvp.e.fase == Fase::Cuenta => Some(false),
            Boton::Volar => Some(mira),
            Boton::Objetos | Boton::Deshacer => Some(false),
            Boton::Jg(jugabilidad::Bj::Mod) | Boton::Jg(jugabilidad::Bj::Ciclope) => Some(false),
            _ => None,
        }
    }
    /// el HUD del duelo: los puntos arriba (rojo, ronda, verde), los vivos de cada lado, la cuenta y el cartel del final
    pub(super) fn pvp_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        if !self.pvp.on || !self.en_pvp() { return; }
        let e = &self.pvp.e; let bl = [1.0, 1.0, 1.0, 1.0];
        let (rojo, verde) = ([0.92, 0.2, 0.2, 0.9], [0.2, 0.75, 0.35, 0.9]);
        let th = hf * 0.06; let cw = th * 1.6; let cx = wf / 2.0; let y = hf * 0.02;
        // (el marcador: dos cajas de color con los puntos y en el medio la ronda)
        adornos::cartel(l, u, cx - cw * 1.75, y, cw * 3.5, th, self.lob.t, [0.07, 0.27, 0.55], 1.0);
        l.caja(u, cx - cw * 1.75, y, cw, th, th * 0.3, rojo); l.caja(u, cx + cw * 0.75, y, cw, th, th * 0.3, verde);
        for (k, x) in [(0usize, cx - cw * 1.25), (1, cx + cw * 1.25)] { let s = format!("{}", e.pts[k]); let t = th * 0.7; l.texto(u, x - l.ancho(t, &s) / 2.0, y + th * 0.1, t, bl, &s); }
        let rt = if e.fase == Fase::Esperando { "—".to_string() } else { format!("Ronda {}", e.ronda.max(1)) }; let t = th * 0.36;
        l.texto(u, cx - l.ancho(t, &rt) / 2.0, y + th * 0.12, t, bl, &rt);
        let meta = format!("a {GANA}"); let t2 = th * 0.28; l.texto(u, cx - l.ancho(t2, &meta) / 2.0, y + th * 0.56, t2, [0.8, 0.9, 1.0, 0.85], &meta);
        // (los vivos: un punto por jugador debajo de cada color; los muertos, apagados)
        for k in 0..2 { let n = e.eq[k].len(); let x0 = if k == 0 { cx - cw * 1.25 } else { cx + cw * 1.25 } - (n as f32 - 1.0) * th * 0.2;
            for (i, id) in e.eq[k].iter().enumerate() { let vivo = !e.muertos.contains(id); let c = if k == 0 { rojo } else { verde };
                l.disco(u, x0 + i as f32 * th * 0.4, y + th * 1.3, th * 0.13, if vivo { c } else { [0.3, 0.3, 0.35, 0.6] }); } }
        // (mi equipo, a la izquierda del marcador)
        if let Some(q) = self.pvp.equipo { if e.fase != Fase::Esperando { let s = ["Sos del Rojo", "Sos del Verde"][q]; let t = th * 0.34; l.texto(u, cx - cw * 1.85 - l.ancho(t, s), y + th * 0.3, t, if q == 0 { rojo } else { verde }, s); } }
        // (el cartel grande del medio)
        let (txt, sub): (String, String) = match e.fase {
            Fase::Esperando => ("Esperando rivales…".into(), format!("Cuando entre alguien más arranca: equipos de 1 a 3, gana el primero en llegar a {GANA} · /salir vuelve al lobby")),
            Fase::Cuenta => (format!("{}", (CUENTA - e.t).ceil().max(1.0) as i32), format!("Ronda {} · arma: {}", e.ronda, ARMAS.iter().find(|a| a.n == ARMAS_RONDA[e.arma % ARMAS_RONDA.len()]).map(|a| a.nom).unwrap_or(""))),
            Fase::FinRonda => (match e.gano { Some(g) => format!("Ronda para el {}", ["Rojo", "Verde"][g]), None => "Empate".into() }, format!("{} a {}", e.pts[0], e.pts[1])),
            Fase::FinPartida => (match e.gano { Some(g) => format!("¡Ganó el equipo {}!", ["Rojo", "Verde"][g]), None => "Fin".into() }, format!("Sigue en {}", pm::MAPAS[(e.mapa + 1) % pm::MAPAS.len()].1)),
            Fase::Jugando => (String::new(), String::new()),
        };
        if !txt.is_empty() {
            let t = hf * if e.fase == Fase::Cuenta { 0.14 } else { 0.075 }; let yy = hf * 0.3; let an = l.ancho(t, &txt).max(l.ancho(t * 0.32, &sub).max(1.0));
            adornos::cartel(l, u, cx - an / 2.0 - t * 0.5, yy - t * 0.2, an + t, t * 1.9, self.lob.t, [0.07, 0.27, 0.55], 0.92);
            l.texto(u, cx - l.ancho(t, &txt) / 2.0, yy, t, bl, &txt);
            l.texto(u, cx - l.ancho(t * 0.32, &sub) / 2.0, yy + t * 1.08, t * 0.32, [0.85, 0.94, 1.0, 1.0], &sub);
        }
        if !self.pvp.espectando && !self.pvp.admin_vuela { self.pvp_casillas_hud(l, u, wf, hf); }
        if self.pvp.espectando && e.fase == Fase::Jugando { let s = "Quedaste afuera: mirá volando hasta la ronda que viene"; let t = hf * 0.032; l.texto(u, cx - l.ancho(t, s) / 2.0, hf * 0.2, t, [1.0, 0.9, 0.55, 1.0], s); }
        // (el nombre del mapa, chiquito arriba a la izquierda del marcador)
        let mn = pm::MAPAS[e.mapa.min(pm::MAPAS.len() - 1)].1; let t = th * 0.3; l.texto(u, cx + cw * 1.85, y + th * 0.32, t, [0.85, 0.94, 1.0, 0.9], mn);
    }
}
