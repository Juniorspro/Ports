//! El lobby navideño en juego (el mapa: lobby_mapa.rs). Sólo en la APK que trae `lobby.on` (la que se pasa por link, sin
//! publicarla en la app): en el inicio, «Empezar partida nueva» pasa a ser «Jugar»; al tocarlo, una ráfaga de nieve y se
//! aparece en uno de los 8 S del árbol, con las manos (sin armas ni PvP). Acá: la nieve que cae, la zona en la que se está
//! (su cartel), los personajes que flotan sobre los atriles de los servers, lo que se puede usar (atriles, canchas, cine,
//! arte, música), el PvP de la zona 4 (armas sólo ahí y se reaparece en su puerta), no volar en el lobby y la barra de 5
//! cosas abajo (vacía por ahora: se elige con el dedo).
use super::lobby_mapa::{self as lm, LOBBY, ZONAS};
/// las armas del PvP en las casillas de abajo (de las propias)
const PVP_ARMAS: [&str; 3] = ["Akm", "Sniper", "Pistol"];
use super::*;
use jxjuego::efectos::Tipo;
use jxmotor::escena::ItemDin;

/// lo del lobby que cambia mientras se juega
#[derive(Default)]
pub struct Lobby {
    /// esta APK trae el lobby: el inicio muestra «Jugar» y se entra acá
    pub on: bool,
    /// la zona en la que está el jugador (0 servers … 4 trofeos) y hace cuánto entró (para el cartel)
    pub zona: Option<usize>, pub zona_t: f32,
    /// (el cine) segundos que faltan para poder poner otro video
    pub video_espera: f32,
    /// las texturas de las 4 placas de récords de los trofeos
    pub trofeos_tex: Option<[u32; 4]>,
    /// la ráfaga de nieve de «Jugar»: segundos desde que se tocó (None: no hay); y si ya se pidió el mapa
    pub trans: Option<f32>,
    /// recién llegado: hay que ponerlo en un S (y entrar a la sala del lobby)
    llego: bool, estaba: bool,
    /// los personajes que flotan sobre los atriles (se cargan al entrar)
    pjs: Vec<personaje::Personaje>, pjs_listos: bool,
    /// la nieve que falta tirar (para que no dependa de los cuadros por segundo) y el reloj
    nieve: f32, pub t: f32,
    /// murió en el PvP: reaparece en su puerta
    pub muerte_pvp: bool,
    /// la barra de abajo: qué casilla está elegida (0 a 4)
    pub sel: usize,
    /// el PvP: la casilla del arma de antes (para el cambio rápido)
    pub arma_ant: usize,
    /// lo que se puede usar cerca (para el botón Usar) y su acción
    usable: Option<(usize, &'static str)>,
    /// los fuegos artificiales: cuánto falta para el próximo y los cohetes que suben (salida, estallido, t, duración, color)
    fuego_t: f32, cohetes: Vec<([f32; 3], [f32; 3], f32, f32, [f32; 3])>,
    /// los destellos del árbol que faltan tirar
    brillo: f32,
    /// los villancicos y coros: cuál suena (la voz del mezclador), cuál va, el que se está decodificando y por dónde iba
    pub mus: MusLobby,
}
impl Lobby { pub fn estaba_pub(&self) -> bool { self.estaba } }

/// el número de la pantalla del cine para las teles (como el de una entidad; ninguna llega tan alto)
pub const CINE_ID: u32 = 0x0FFF_FC1E;

/// lo que se puede usar en el lobby: dónde, qué dice el botón y qué contesta (por ahora, lo que viene)
/// la placa de récords de un deporte (512 × 256): vidrio azul con borde dorado, el nombre arriba y los 3 primeros
fn placa_trofeo(l: &Letras, at: &[u8], lw: u32, lh: u32, tit: &str) -> Vec<u8> {
    let (w, h) = (512usize, 256usize); let mut px = vec![0u8; w * h * 4];
    for y in 0..h { for x in 0..w {
        let (fx, fy) = (x as f32 / w as f32, y as f32 / h as f32);
        let borde = x < 8 || y < 8 || x >= w - 8 || y >= h - 8; let filete = !borde && (x < 13 || y < 13 || x >= w - 13 || y >= h - 13);
        let brillo = (1.0 - fy * 1.6).max(0.0) * 0.18;
        let c: [f32; 3] = if borde { [0.95, 0.76, 0.28] } else if filete { [0.55, 0.38, 0.1] } else { [0.05 + 0.06 * fy + brillo, 0.17 + 0.12 * fy + brillo, 0.38 + 0.2 * fy + brillo + 0.04 * (fx * 6.28).sin()] };
        let i = (y * w + x) * 4; px[i] = (c[0] * 255.0) as u8; px[i + 1] = (c[1] * 255.0) as u8; px[i + 2] = (c[2] * 255.0) as u8; px[i + 3] = 255;
    } }
    let centrado = |px: &mut Vec<u8>, y: f32, tam: f32, col: [f32; 4], s: &str| { let an = l.ancho(tam, s); l.pintar(at, lw, lh, px, w, h, (w as f32 - an) / 2.0, y, tam, col, s); };
    // (la sombra del título y el título)
    centrado(&mut px, 22.0, 56.0, [0.0, 0.0, 0.0, 0.5], tit); centrado(&mut px, 19.0, 56.0, [1.0, 0.86, 0.3, 1.0], tit);
    for (j, (pos, col)) in [("1.  —", [1.0, 0.86, 0.3, 1.0]), ("2.  —", [0.85, 0.88, 0.95, 1.0]), ("3.  —", [0.95, 0.65, 0.4, 1.0])].iter().enumerate() {
        l.pintar(at, lw, lh, &mut px, w, h, 150.0, 96.0 + j as f32 * 38.0, 32.0, *col, pos); }
    centrado(&mut px, 214.0, 24.0, [0.82, 0.92, 1.0, 0.9], "Sin récords todavía");
    px
}

fn usables() -> Vec<([f32; 3], &'static str, &'static str)> {
    let mut v = vec![];
    for (k, p) in lm::atriles().into_iter().enumerate() { v.push((p, "Entrar", ["Server 1: Duelo navideño", "Server 2: Build Battle navideño", "Server 3: Sala de los JBuddys"][k])); }
    let vm = (ZONAS[1].2 + ZONAS[1].3) / 2.0;
    for (u, dv, n) in [(-42.0f32, -36.0f32, "Fútbol"), (42.0, -36.0, "Básquet"), (-42.0, 36.0, "Tenis"), (42.0, 36.0, "Vóley")] {
        let txt: &'static str = match n { "Fútbol" => "Fútbol: jugar (1v1, 2v2, 3v3) o mirar", "Básquet" => "Básquet: jugar o mirar", "Tenis" => "Tenis: jugar o mirar", _ => "Vóley: jugar o mirar" };
        v.push((lm::zona_a_mundo(1, if u < 0.0 { -5.5 } else { 5.5 }, vm + dv, 0.0), "Cancha", txt)); }
    v.push((lm::zona_a_mundo(2, lm::PILAR_VIDEO.0, lm::PILAR_VIDEO.1, -10.4), "Poner video", "Cine: elegí un video de YouTube para la pantalla"));
    v.push((lm::zona_a_mundo(2, 62.0, 222.0 - 12.0, 0.0), "Pintar", "Casa de arte: pintar en un caballete o competir"));
    v.push((lm::zona_a_mundo(2, 92.0, 223.6, 0.45), "Tocar", "Música: guitarra, bajo, piano y batería"));
    v.push((lm::zona_a_mundo(2, -70.0 + 20.0, 322.0, 0.0), "Autitos", "Autitos chocones: 5 minutos por vuelta"));
    v
}

impl Juego {
    /// ¿está en el lobby?
    pub fn en_lobby(&self) -> bool { self.mapa.as_ref().map(|m| m.nombre == LOBBY).unwrap_or(false) }
    /// (al poner el lector de la APK) ¿esta APK trae el lobby?
    pub(super) fn lobby_mirar(&mut self) { self.lob.on = self.ini_leer("lobby.on").is_some() || std::env::var("JXM_LOBBY").is_ok(); }
    /// la zona de un punto (None: el círculo del medio o un pasillo)
    pub fn lobby_zona_de(p: [f32; 3]) -> Option<usize> {
        (0..ZONAS.len()).find(|&z| { let (u, v) = lm::mundo_a_zona(z, p); u.abs() <= ZONAS[z].4 && v >= ZONAS[z].2 - 1.0 && v <= ZONAS[z].3 })
    }
    /// «Jugar»: la ráfaga de nieve y, a mitad, el lobby
    pub(super) fn lobby_jugar(&mut self) {
        self.lob.trans = Some(0.0); self.son_nav("jugar", Some("clic"));
        if !self.mapas.iter().any(|x| x == LOBBY) { self.mapas.push(LOBBY.to_string()); }
        if let Some(i) = self.mapas.iter().position(|x| x == LOBBY) { self.mapa_i = i; }
        self.recargar = true; self.ini.abierto = false; self.ini.panel = None; self.ini.pn.zonas.clear(); self.dedos.clear();
    }
    /// ¿se puede volar? En tu mundo, sí; en un server, si es tuyo o si el dueño lo dejó; en el lobby, no
    pub fn puede_volar(&self) -> bool {
        if self.en_lobby() { return false; }
        if self.pvp.on { return self.pvp.espectando || self.pvp.admin_vuela; }
        match self.en_red.red.sala.as_ref() { Some(s) if self.en_red.en_sala() => s.vl || (!s.du.is_empty() && s.du == self.en_red.red.id) || s.lan.is_some(), _ => true }
    }
    /// cada cuadro: la ráfaga, la llegada, la zona, las armas, volar, la nieve, lo usable y los personajes
    /// entrar a la sala del lobby (una sola, la de todos): si estaba en la sala de otro mapa, salir de esa primero
    fn lobby_unirse(&mut self) {
        if self.en_red.puente.is_none() { return; }
        if self.en_red.en_sala() { if self.en_red.red.sala.as_ref().map(|s| s.m == LOBBY).unwrap_or(true) { return; } self.en_red.red.dejar(); }
        let mut s = jxjuego::red::Sala::oficial(LOBBY); s.n = "JXM Lobby".into(); s.pvp = false; s.vl = false;
        if self.en_red.red.entrar(&s, None).is_ok() { self.en_red.empezar = true; }
    }
    pub(super) fn lobby_paso(&mut self, m: &mut Motor3d, dt: f32) {
        self.lob.t += dt; self.lob.video_espera = (self.lob.video_espera - dt).max(0.0);
        self.lobby_musica(dt);
        unsafe { self.can_cargar(m); }
        let en = self.en_lobby();
        if !en { self.en_red.red.pvp_zona = false; }
        // (la ráfaga sigue en cuanto el mapa nuevo está puesto: lobby, PvP, Build Battle, sala de los JBuddys o el que sea)
        let listo = self.mapa.is_some() && !self.recargar && !self.carga.activa; if let Some(t) = self.lob.trans.as_mut() { if listo { *t += dt; } if *t > 1.6 { self.lob.trans = None; } }
        if en && !self.lob.estaba { self.lob.llego = true; self.lob.pjs_listos = false; self.lob.pjs.clear(); }
        self.lob.estaba = en;
        if !en { self.lob.zona = None; return; }
        // (recién llegado: a un S al azar, mirando al árbol, y a la sala del lobby si hay red)
        if std::mem::take(&mut self.lob.llego) {
            if let Some((p, y)) = reaparecer_en(true, false, self.lob.t + self.azar() * 7.0) { if let Some(mp) = self.mapa.as_ref() { self.jug.aparecer(&mp.mundo, p, None); } self.jug.yaw = y; self.jug.pitch = 0.0; }
            self.jug.noclip = false;
            self.lobby_unirse();
        }
        // (el lobby es uno solo para todos, online: si no quedé en su sala —sin conexión al llegar, se cortó, o seguía en la
        // sala del mapa de antes—, se reintenta cada 4 s)
        if (self.lob.t / 4.0).floor() != ((self.lob.t - dt) / 4.0).floor() { self.lobby_unirse(); }
        // (la zona: el cartel cuando cambia)
        let z = Self::lobby_zona_de(self.jug.pos);
        if z != self.lob.zona {
            // (al entrar al PvP: un arma de fuego en la mano —el AK, de las propias—)
            if z == Some(3) { if let Some(i) = ARMAS.iter().position(|a| a.n == "Akm") { self.armas.elegir(&mut self.fis, i); } }
            self.lob.zona = z; self.lob.zona_t = 0.0;
        } else { self.lob.zona_t += dt; }
        // (las armas: sólo en el PvP; en el resto, las manos)
        let pvp = z == Some(3);
        self.en_red.red.pvp_zona = pvp && self.jug.vida > 0.0;
        if !pvp {
            if self.gmod_arma_activa() { self.gmod_guardar_arma(); }
            if self.armas.def().n != "Hands" { if let Some(i) = ARMAS.iter().position(|a| a.n == "Hands") { self.armas.elegir(&mut self.fis, i); } }
        }
        if self.jug.vida <= 0.0 && pvp { self.lob.muerte_pvp = true; }
        if self.jug.noclip && !self.puede_volar() { self.jug.noclip = false; }
        // (la nieve que cae alrededor de la cámara: copos chicos que bajan despacio con algo de viento)
        let c = self.ojos_ult; self.lob.nieve += dt * 110.0;
        while self.lob.nieve >= 1.0 {
            self.lob.nieve -= 1.0;
            let (a, r) = (self.azar() * std::f32::consts::TAU, 1.5 + self.azar() * 22.0);
            let p = [c[0] + a.sin() * r, c[1] + 4.0 + self.azar() * 12.0, c[2] + a.cos() * r];
            let v = [0.35 + (self.azar() - 0.5) * 0.4, -1.1 - self.azar() * 0.5, 0.2 + (self.azar() - 0.5) * 0.4];
            let tam = 0.07 + self.azar() * 0.09;
            if let Some(q) = self.ef.particula(p, v, 9.0, tam, [1.0, 1.0, 1.0, 0.95], Tipo::Humo, 0.0) { q.grav = 0.0; q.fr = 0.0; q.suelo = Some(0.0); }
        }
        self.lobby_efectos(dt);
        // (lo que se puede usar cerca: el botón Usar dice qué)
        self.lob.usable = None;
        let jp = self.jug.pos;
        for (k, (p, txt, _)) in usables().into_iter().enumerate() {
            let d = ((p[0] - jp[0]).powi(2) + (p[2] - jp[2]).powi(2)).sqrt();
            if d < 4.5 && (p[1] - jp[1]).abs() < 4.0 { self.lob.usable = Some((k, txt)); break; }
        }
        if let Some((_, txt)) = self.lob.usable { self.jg.usar_txt = Some(txt); }
        // (los personajes que flotan: se cargan una vez)
        if !self.lob.pjs_listos {
            self.lob.pjs_listos = true;
            for skin in ["Business", "SpecialForcesW", "Swat"] {
                let Some(paq) = self.paq.as_mut() else { break };
                if let Ok((pj, e)) = personaje::Personaje::cargar(paq, skin, 0, 512, &mut self.pj_cargados) { if unsafe { m.cargar(&e) }.is_ok() { self.lob.pjs.push(pj); } }
            }
        }
        let t = self.lob.t;
        for (k, pj) in self.lob.pjs.iter_mut().enumerate() {
            let e = personaje::Estado { piso: [0.0; 3], vel: [0.0; 3], yaw: t * 0.4 + k as f32 * 2.1, mira: 0.0, en_suelo: true, agachado: false, agua: None };
            pj.animar(dt, &e);
        }
    }
    /// (cada cuadro, con el motor) las tablas de récords de los trofeos: el texto pintado en una imagen y pegado sobre el
    /// cartel de la pared (queda fijo en el mundo, no flota ni se encima con las cosas)
    pub(crate) fn trofeos_pantallas(&mut self, m: &mut crate::motor::Motor3d, v: &mut Vec<jxmotor::escena::Pantalla>) {
        if !self.en_lobby() || self.lob.zona != Some(4) { return; }
        if self.lob.trofeos_tex.is_none() {
            let (Some(l), Some((lw, lh, at))) = (self.letras.as_ref(), self.letras_px.as_ref()) else { return };
            let mut t = [0u32; 4];
            for (k, tit) in ["Fútbol", "Tenis", "Básquet", "Vóley"].iter().enumerate() { let px = placa_trofeo(l, at, *lw, *lh, tit); t[k] = unsafe { m.textura_comun(512, 256, &px) }; }
            self.lob.trofeos_tex = Some(t);
        }
        let Some(t) = self.lob.trofeos_tex else { return };
        let (_, _, v0, _, hw) = ZONAS[4];
        for k in 0..4 { if t[k] == 0 { continue; }
            let lado = if k < 2 { -1.0f32 } else { 1.0 }; let vv = v0 + 14.0 + (k % 2) as f32 * 20.0; let uf = lado * (hw - 0.93); let w = 3.9;
            let p = |vq: f32, y: f32| lm::zona_a_mundo(4, uf, vq, y);
            v.push(jxmotor::escena::Pantalla { esq: [p(vv - lado * w, 2.1), p(vv + lado * w, 2.1), p(vv + lado * w, 6.0), p(vv - lado * w, 6.0)], tex: t[k], externa: false });
        }
    }
    /// Usar en el lobby: lo que hay cerca contesta (true: lo usó el lobby)
    pub(super) fn lobby_usar(&mut self) -> bool {
        if !self.en_lobby() { return false; }
        let Some((k, _)) = self.lob.usable else { return false };
        // (el cine: el buscador de YouTube de las teles, y el video en la pantalla gigante)
        if usables().into_iter().nth(k).is_some_and(|u| u.2.starts_with("Server 1")) { self.pvp_entrar(); return true; }
        if usables().into_iter().nth(k).is_some_and(|u| u.2.starts_with("Server 2")) { self.obra_entrar(); return true; }
        if usables().into_iter().nth(k).is_some_and(|u| u.2.starts_with("Server 3")) { self.jbs_entrar(); return true; }
        if let Some(c) = usables().into_iter().nth(k).filter(|u| u.1 == "Cancha").and_then(|u| ["Fútbol", "Básquet", "Tenis", "Vóley"].iter().position(|n| u.2.starts_with(n))) { self.can_usar(c); return true; }
        if let Some(n) = usables().into_iter().nth(k).map(|u| u.1).filter(|n| matches!(*n, "Pintar" | "Tocar" | "Autitos")) { match n { "Pintar" => self.zs_arte(), "Tocar" => self.zs_musica(), _ => self.aut_entrada() } return true; }
        if usables().into_iter().nth(k).is_some_and(|u| u.1 == "Poner video") {
            // (cada uno puede poner un video cada 10 minutos)
            if self.lob.video_espera > 0.0 { let s = self.lob.video_espera.ceil() as u32; self.avisar(format!("Podés poner otro video en {}:{:02}", s / 60, s % 60)); return true; }
            self.med_abrir(true, crate::comun::paneles_juego::medios::PANT_BIT | CINE_ID); return true; }
        if let Some((_, _, dice)) = usables().into_iter().nth(k) { self.avisar(dice.to_string()); }
        true
    }
    /// lo que se dibuja: los personajes que flotan y giran despacio sobre los atriles
    pub(super) fn lobby_items(&self, items: &mut Vec<ItemDin>) {
        if !self.en_lobby() { return; }
        for (k, (pj, p)) in self.lob.pjs.iter().zip(lm::atriles()).enumerate() {
            let y = p[1] + 1.7 + (self.lob.t * 1.4 + k as f32).sin() * 0.25; let giro = self.lob.t * 0.5 + k as f32 * 2.1;
            pj.items(&personaje::base([p[0], y, p[2]], giro), items);
        }
    }
    /// ¿el botón se ve en el lobby? (afuera del PvP: sin armas, objetos, borrar ni volar)
    pub(super) fn lobby_boton(&self, b: Boton) -> Option<bool> {
        if !self.en_lobby() { return None; }
        let pvp = self.lob.zona == Some(3);
        match b {
            Boton::Volar => Some(false),
            Boton::Disparo | Boton::Disparo2 | Boton::Recargar | Boton::Arma | Boton::ArmaN(_) | Boton::Objetos | Boton::Deshacer if !pvp => Some(false),
            Boton::Jg(jugabilidad::Bj::Mod) | Boton::Jg(jugabilidad::Bj::Ciclope) => Some(false),
            _ => None,
        }
    }
    /// las casillas de la barra de abajo (x, y, lado), en píxeles
    fn lobby_barra(wf: f32, hf: f32) -> Vec<[f32; 3]> {
        let s = (hf * 0.085).max(34.0); let g = s * 0.18; let ancho = s * 5.0 + g * 4.0; let x0 = (wf - ancho) / 2.0; let y = hf - s - hf * 0.03;
        (0..5).map(|k| [x0 + k as f32 * (s + g), y, s]).collect()
    }
    /// el PvP: las casillas de las armas abajo al centro (como los shooters del celu: se toca la que se quiere; la elegida con borde
    /// rojo) y el botón de cambio rápido a su izquierda (x, y, radio). Un poco a la izquierda del centro para no pisar los botones
    fn pvp_casillas(wf: f32, hf: f32, cant: usize) -> (Vec<[f32; 4]>, [f32; 3]) {
        let h = hf * 0.115; let w = h * 1.65; let g = hf * 0.012; let n = cant as f32; let ancho = w * n + g * (n - 1.0);
        let x0 = (wf * 0.455 - ancho / 2.0).max(wf * 0.2); let y = hf - h - hf * 0.06; let r = h * 0.4;
        ((0..cant).map(|k| [x0 + k as f32 * (w + g), y, w, h]).collect(), [x0 - g * 1.5 - r, y + h / 2.0, r])
    }
    /// las armas de las casillas: las del PvP del lobby, o en el duelo la de la ronda y la pistola
    fn pvp_armas(&self) -> Vec<&'static str> { if self.pvp.on { self.pvp_lista() } else { PVP_ARMAS.to_vec() } }
    fn pvp_elegir(&mut self, k: usize) {
        let l = self.pvp_armas(); let Some(n) = l.get(k) else { return };
        let Some(i) = ARMAS.iter().position(|a| a.n == *n) else { return };
        if self.armas.i == i { return; }
        if let Some(a) = l.iter().position(|n| *n == self.armas.def().n) { self.lob.arma_ant = a; }
        self.armas.elegir(&mut self.fis, i); self.sonido.tocar("Click", 0.5, 1.0, None);
    }
    /// un toque en la barra (true: era de la barra)
    pub(super) fn lobby_toque(&mut self, x: f32, y: f32, w: f32, h: f32) -> bool {
        if (self.en_lobby() && self.lob.zona == Some(3)) || (self.pvp.on && !self.pvp.espectando && !self.pvp.admin_vuela) {
            let n = self.pvp_armas().len(); let (cas, b) = Self::pvp_casillas(w, h, n);
            for (k, c) in cas.into_iter().enumerate() { if x >= c[0] && x <= c[0] + c[2] && y >= c[1] && y <= c[1] + c[3] { self.pvp_elegir(k); return true; } }
            if (x - b[0]).powi(2) + (y - b[1]).powi(2) <= (b[2] * 1.15).powi(2) { let k = self.lob.arma_ant.min(n - 1); self.pvp_elegir(k); return true; }
            return false;
        }
        if !self.en_lobby() { return false; }
        for (k, c) in Self::lobby_barra(w, h).into_iter().enumerate() { if x >= c[0] && x <= c[0] + c[2] && y >= c[1] && y <= c[1] + c[2] { if k == 4 { self.jb_abrir_codigo(); } else { self.lob.sel = k; } return true; } }
        false
    }
    /// del mundo a la pantalla (None: atrás de la cámara)
    fn lobby_a_pantalla(&self, p: [f32; 3], wf: f32, hf: f32) -> Option<(f32, f32, f32)> {
        let m = &self.vp_ult; let c = [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];
        if c[2] <= 0.1 { return None; }
        Some(((c[0] / c[2] * 0.5 + 0.5) * wf, (0.5 - c[1] / c[2] * 0.5) * hf, c[2]))
    }
    /// el PvP (la zona 4 del lobby y el duelo): las casillas de las armas, la vida debajo y el cambio rápido
    pub(super) fn pvp_casillas_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
            let l_ = self.pvp_armas(); let bl = [1.0, 1.0, 1.0, 1.0]; let (cas, b) = Self::pvp_casillas(wf, hf, l_.len());
            for (k, c) in cas.iter().enumerate() {
                let Some(i) = ARMAS.iter().position(|a| a.n == l_[k]) else { continue }; let el = self.armas.i == i; let d = &ARMAS[i];
                l.caja(u, c[0], c[1], c[2], c[3], c[3] * 0.16, if el { [0.62, 0.86, 1.0, 0.5] } else { [0.04, 0.16, 0.32, 0.42] });
                l.caja(u, c[0] + c[2] * 0.05, c[1] + c[3] * 0.06, c[2] * 0.9, c[3] * 0.28, c[3] * 0.12, [1.0, 1.0, 1.0, if el { 0.3 } else { 0.12 }]);
                if el { let e = hf * 0.004; for (x, y, w, h) in [(c[0], c[1], c[2], e), (c[0], c[1] + c[3] - e, c[2], e), (c[0], c[1], e, c[3]), (c[0] + c[2] - e, c[1], e, c[3])] { l.caja(u, x, y, w, h, 0.0, [0.92, 0.16, 0.16, 0.95]); } }
                let tn = c[3] * 0.2; l.texto(u, c[0] + c[2] * 0.07, c[1] + c[3] * 0.1, tn, [1.0, 1.0, 1.0, 0.75], &format!("{}", k + 1));
                let tm = c[3] * 0.24; let nom = d.nom; let nom = if l.ancho(tm, nom) > c[2] * 0.9 { d.n } else { nom };
                l.texto(u, c[0] + (c[2] - l.ancho(tm, nom)) / 2.0, c[1] + c[3] * 0.38, tm, bl, nom);
                let bal = self.armas.balas.get(i).copied().unwrap_or(0); let tb = c[3] * 0.2; let tx = if d.car > 0 { format!("{bal} / {}", d.car) } else { "—".to_string() };
                l.texto(u, c[0] + (c[2] - l.ancho(tb, &tx)) / 2.0, c[1] + c[3] * 0.7, tb, [1.0, 0.9, 0.55, 0.9], &tx);
            }
            // (la vida: una barra fina debajo de las armas)
            if let (Some(a), Some(z)) = (cas.first(), cas.last()) { let x = a[0]; let w = z[0] + z[2] - x; let y = a[1] + a[3] + hf * 0.014; let hh = hf * 0.016; let f = (self.jug.vida / 100.0).clamp(0.0, 1.0);
                l.caja(u, x, y, w, hh, hh * 0.5, [0.02, 0.08, 0.16, 0.55]); l.caja(u, x, y, w * f, hh, hh * 0.5, if f > 0.3 { [0.95, 0.97, 1.0, 0.92] } else { [0.95, 0.2, 0.2, 0.95] }); }
            l.disco(u, b[0], b[1], b[2], [0.04, 0.16, 0.32, 0.45]); l.anillo(u, b[0], b[1], b[2], [1.0, 1.0, 1.0, 0.7]);
            let tf = b[2] * 0.7; l.texto(u, b[0] - l.ancho(tf, "«»") / 2.0, b[1] - tf * 0.55, tf, bl, "«»");
    }
    /// el HUD del lobby: la ráfaga de nieve, el cartel de la zona, los nombres arriba de los portales, los carteles de los
    /// trofeos y la barra de 5 casillas
    pub(super) fn lobby_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        // (la ráfaga: blanco que tapa y después se va, con copos)
        if let Some(t) = self.lob.trans {
            let a = if self.mapa.is_some() && !self.recargar && !self.carga.activa { (1.0 - t / 1.5).clamp(0.0, 1.0) } else { 1.0 };
            if a > 0.0 { l.caja(u, 0.0, 0.0, wf, hf, 0.0, [0.93, 0.97, 1.0, a]);
                for k in 0..60 { let fx = lm_hash(k, 1); let fy = (lm_hash(k, 2) + t * (0.5 + lm_hash(k, 3))).fract(); let r = hf * (0.004 + lm_hash(k, 4) * 0.01);
                    l.disco(u, fx * wf + (t * 2.0 + k as f32).sin() * hf * 0.02, fy * hf, r, [0.75, 0.88, 1.0, a]); } }
        }
        if !self.en_lobby() { return; }
        let bl = [1.0, 1.0, 1.0, 1.0];
        // (los nombres de las zonas arriba de cada portal, de lejos)
        if self.lob.zona.is_none() { for (z, (n, ..)) in ZONAS.iter().enumerate() {
            let p = lm::zona_a_mundo(z, 0.0, lm::R_HUB, 15.5); let Some((x, y, d)) = self.lobby_a_pantalla(p, wf, hf) else { continue };
            if d > 130.0 || x < -100.0 || x > wf + 100.0 { continue; }
            let tam = (hf * 0.05 * (40.0 / d.max(12.0))).clamp(hf * 0.022, hf * 0.06); let txt = format!("{} · {}", z + 1, n); let an = l.ancho(tam, &txt);
            let _ = (an, bl); let cs = [[0.25, 0.55, 0.95], [0.25, 0.72, 0.4], [0.9, 0.38, 0.6], [0.92, 0.35, 0.3], [0.95, 0.7, 0.2]];
            super::inventos::bandera(l, u, x - l.ancho(tam, &txt) / 2.0 - tam * 0.8, y - tam * 0.4, tam, &txt, cs[z % 5], self.lob.t + z as f32, 0.95);
        } }
        // (la brújula de arriba: las 5 zonas con su color; la más al frente, con el nombre)
        if !self.aj.sin_ui && !self.jbp.on {
            let cs = [[0.25, 0.55, 0.95], [0.25, 0.72, 0.4], [0.9, 0.38, 0.6], [0.92, 0.35, 0.3], [0.95, 0.7, 0.2]]; let yo = self.jug.pos;
            let marcas: Vec<(f32, &str, [f32; 3])> = ZONAS.iter().enumerate().map(|(z, (n, ..))| { let p = lm::zona_a_mundo(z, 0.0, lm::R_HUB, 0.0);
                let rumbo = (p[0] - yo[0]).atan2(p[2] - yo[2]); let rel = (rumbo - self.jug.yaw).to_degrees(); let rel = (rel + 540.0).rem_euclid(360.0) - 180.0; (-rel, *n, cs[z]) }).collect();
            super::inventos::brujula(l, u, wf, hf, -self.jug.yaw, &marcas);
        }
        // (el cartel de la zona al entrar: baja, se queda y se va)
        let (nombre, sub) = match self.lob.zona { Some(z) => (ZONAS[z].0, ["Subí la colina: los servers", "Fútbol, básquet, tenis y vóley", "Cine, arte, juegos, escuela y música", "Armas y construcción: todos contra todos", "Los mejores de cada juego"][z]), None => ("JXM Lobby", "Elegí un portal") };
        let ct = self.lob.zona_t; let a = if ct < 0.4 { ct / 0.4 } else if ct < 3.2 { 1.0 } else { (1.0 - (ct - 3.2) / 0.6).max(0.0) };
        if a > 0.0 { let tam = hf * 0.065; let an = l.ancho(tam, nombre).max(l.ancho(tam * 0.45, sub)); let y = hf * 0.1 - (1.0 - a) * hf * 0.05;
            let _ = an; let (aa, esc, _) = carteles::vida(ct, 3.8);
            if !carteles::dibujar(l, "zona", wf / 2.0, hf * 0.15, hf * 0.15, wf * 0.9, &[(nombre, 0.5, [1.0, 1.0, 1.0, 1.0]), (sub, 0.27, [0.78, 1.0, 0.96, 1.0])], aa, esc) {
                adornos::cartel_titulo(l, u, wf / 2.0, y, tam, nombre, sub, self.lob.t, [0.07, 0.3, 0.6], a); } }
        // (los carteles de los trofeos: ahora van pintados en la pared —trofeos_pantallas—)
        // (el PvP: las casillas de las armas, la vida debajo y el cambio rápido)
        if self.lob.zona == Some(3) { self.pvp_casillas_hud(l, u, wf, hf); }
        // (la barra de 5 casillas: la elegida, más clara; la 1 tiene las manos)
        if self.lob.zona != Some(3) {
            // (skill «disenador-ui»: un marco de vidrio alrededor y casillas de vidrio; la elegida, del agua con su halo)
            use adornos::kit;
            let cs = Self::lobby_barra(wf, hf); if let (Some(a), Some(b)) = (cs.first(), cs.last()) { let m = a[2] * 0.16; kit::panel(l, u, [a[0] - m, a[1] - m, b[0] + b[2] - a[0] + m * 2.0, a[2] + m * 2.0], 0.9); }
            for (k, c) in cs.into_iter().enumerate() {
                let el = k == self.lob.sel; let c = if el { [c[0], c[1] - c[2] * 0.12, c[2]] } else { c }; let r = [c[0], c[1], c[2], c[2]];
                if el { super::inventos::orbitas(l, u, c[0] + c[2] / 2.0, c[1] + c[2] / 2.0, c[2] * 0.62, self.lob.t, kit::AGUA); }
                kit::tarjeta(l, u, r, if el { Some(kit::AGUA) } else { None }, 1.0);
                let n = format!("{}", k + 1); let tn = c[2] * 0.2; kit::texto(l, u, c[0] + c[2] * 0.12, c[1] + c[2] * 0.08, tn, [1.0, 1.0, 1.0, 0.85], &n);
                if k == 4 { let mut tm = c[2] * 0.24; let txt = "JBuddy"; while l.ancho(tm, txt) > c[2] * 0.88 { tm *= 0.92; } kit::texto(l, u, c[0] + (c[2] - l.ancho(tm, txt)) / 2.0, c[1] + c[2] * 0.55, tm, kit::c(kit::ROSA, 1.0), txt); }
                if k == 0 { let tm = c[2] * 0.24; let txt = "Manos"; kit::texto(l, u, c[0] + (c[2] - l.ancho(tm, txt)) / 2.0, c[1] + c[2] * 0.55, tm, bl, txt); }
            }
        }
    }
}
fn lm_hash(k: i32, s: u32) -> f32 { let mut h = (k as u32).wrapping_mul(2654435761) ^ s.wrapping_mul(40503); h ^= h >> 15; h = h.wrapping_mul(2246822519); h ^= h >> 13; (h & 0xffff) as f32 / 65536.0 }
/// dónde reaparece en el lobby: en la puerta del PvP si murió ahí; si no, en uno de los S (`r` elige cuál)
pub(crate) fn reaparecer_en(en_lobby: bool, pvp: bool, r: f32) -> Option<([f32; 3], f32)> {
    if !en_lobby { return None; }
    if pvp { let z = 3; let p = lm::zona_a_mundo(z, 0.0, ZONAS[z].2 + 4.0, 1.1); return Some((p, ZONAS[z].1.to_radians())); }
    let pads = lm::pads(); let k = ((r.abs() * 7919.0) as usize) % pads.len(); let (p, y) = pads[k];
    Some(([p[0], 1.1, p[2]], y))
}

/// los colores de los fuegos artificiales (rojo, verde, dorado, celeste, violeta, blanco)
const COLORES: [[f32; 3]; 6] = [[1.0, 0.25, 0.2], [0.3, 1.0, 0.4], [1.0, 0.8, 0.3], [0.35, 0.75, 1.0], [0.8, 0.4, 1.0], [1.0, 1.0, 1.0]];
impl Juego {
    /// los efectos del lobby: fuegos artificiales sobre la plaza (cada 2 a 5 s: suben dejando chispas y estallan en una
    /// esfera o un anillo, con su luz) y destellos que titilan en el árbol gigante
    fn lobby_efectos(&mut self, dt: f32) {
        use std::f32::consts::TAU;
        let c = self.ojos_ult; let cerca = (c[0] * c[0] + c[2] * c[2]).sqrt() < 200.0;
        self.lob.fuego_t -= dt;
        if self.lob.fuego_t <= 0.0 && cerca {
            self.lob.fuego_t = 1.6 + self.azar() * 3.0;
            let (a, r) = (self.azar() * TAU, 50.0 + self.azar() * 45.0);
            let ini = [a.sin() * r, 2.0, a.cos() * r]; let fin = [ini[0] * 0.7 + (self.azar() - 0.5) * 20.0, 42.0 + self.azar() * 26.0, ini[2] * 0.7 + (self.azar() - 0.5) * 20.0];
            let col = COLORES[(self.azar() * 6.0) as usize % 6];
            let dur = 1.3 + self.azar() * 0.5; self.lob.cohetes.push((ini, fin, 0.0, dur, col));
        }
        let mut estallan = vec![];
        for k in 0..self.lob.cohetes.len() {
            let (ini, fin, t, dur, col) = self.lob.cohetes[k]; let t = t + dt; self.lob.cohetes[k].2 = t;
            let f = (t / dur).min(1.0); let e = 1.0 - (1.0 - f) * (1.0 - f);
            let p = [ini[0] + (fin[0] - ini[0]) * e, ini[1] + (fin[1] - ini[1]) * e, ini[2] + (fin[2] - ini[2]) * e];
            for _ in 0..2 { let v = [(self.azar() - 0.5) * 1.2, -2.0 - self.azar() * 2.0, (self.azar() - 0.5) * 1.2];
                let vida = 0.5 + self.azar() * 0.3;
                if let Some(q) = self.ef.particula(p, v, vida, 0.18, [1.0, 0.75, 0.4, 1.0], Tipo::Chispa, 0.0) { q.grav = 0.0; q.fr = 0.5; } }
            if t >= dur { estallan.push((fin, col)); }
        }
        self.lob.cohetes.retain(|x| x.2 < x.3);
        for (p, col) in estallan {
            let anillo = self.azar() < 0.35; let n = 110; let vel = 13.0 + self.azar() * 7.0;
            let (ta, tb) = (self.azar() * 1.2, self.azar() * TAU);
            let col2 = COLORES[(self.azar() * 6.0) as usize % 6];
            for k in 0..n {
                let d = if anillo { let b = k as f32 / n as f32 * TAU; let (x, y) = (b.cos(), b.sin());
                        let (y2, z2) = (y * ta.cos(), y * ta.sin()); [x * tb.cos() - z2 * tb.sin(), y2, x * tb.sin() + z2 * tb.cos()] }
                    else { let (u, w) = (self.azar() * 2.0 - 1.0, self.azar() * TAU); let s = (1.0 - u * u).sqrt(); [s * w.cos(), u, s * w.sin()] };
                let sp = vel * (0.85 + self.azar() * 0.3); let cc = if k % 3 == 0 { col2 } else { col };
                let vida = 1.6 + self.azar() * 0.9;
                if let Some(q) = self.ef.particula(p, [d[0] * sp, d[1] * sp, d[2] * sp], vida, 0.42, [cc[0], cc[1], cc[2], 1.0], Tipo::Chispa, 0.0) { q.grav = 3.5; q.fr = 1.1; }
            }
            self.ef.luz_temporal(p, 70.0, [col[0] * 3.0, col[1] * 3.0, col[2] * 3.0], 0.7);
        }
        // (el humo de las chimeneas cercanas: sube despacio y se abre)
        for h in lm::humos() { if (h[0] - c[0]).powi(2) + (h[2] - c[2]).powi(2) > 150.0 * 150.0 || self.azar() > dt * 2.5 { continue; }
            let v = [0.3 + (self.azar() - 0.5) * 0.3, 1.1 + self.azar() * 0.5, 0.2 + (self.azar() - 0.5) * 0.3]; let vida = 4.0 + self.azar() * 2.0;
            if let Some(q) = self.ef.particula(h, v, vida, 0.55, [0.86, 0.86, 0.9, 0.45], Tipo::Humo, 1.1) { q.grav = 0.0; q.fr = 0.25; } }
        // (los destellos del árbol: puntitos que se prenden y se apagan sobre las ramas)
        if cerca { self.lob.brillo += dt * 40.0; }
        while self.lob.brillo >= 1.0 {
            self.lob.brillo -= 1.0;
            let y = 5.0 + self.azar() * 36.0; let r = (15.5 * (1.0 - (y - 4.0) / 40.0)).max(0.6) * (0.85 + self.azar() * 0.2); let a = self.azar() * TAU;
            let cc = if self.azar() < 0.5 { [1.0, 0.95, 0.7, 1.0] } else { [0.7, 0.9, 1.0, 1.0] };
            let vida = 0.45 + self.azar() * 0.4;
            if let Some(q) = self.ef.particula([a.sin() * r, y, a.cos() * r], [0.0, 0.15, 0.0], vida, 0.3, cc, Tipo::Chispa, 0.0) { q.grav = 0.0; q.fr = 0.0; }
        }
    }
}

/// los villancicos y coros del lobby (assets/lobby/*.webm de la APK del lobby)
const VILLANCICOS: [&str; 3] = ["villancicos_1.webm", "coro_navidad.webm", "villancicos_2.webm"];
/// la tele escondida que hace sonar la estación Frutiger Aero de YouTube en las zonas que la llevan (como la del menú)
pub const LOBBY_YT: u32 = 0x7fff_fff2;
/// la música de cada lugar: 0 el centro (villancicos), 1..=5 las zonas, 6 el PvP, 7 el Build Battle, 8 la isla JBuddys
const P_CENTRO: u8 = 0;
/// los temas de Kevin MacLeod (paquete a_musica, CC BY 4.0) de cada lugar; las zonas con YouTube los usan sin internet
fn temas_de(p: u8) -> &'static [&'static str] {
    match p {
        1 => &["mu_wallpaper", "mu_life_of_riley"],
        2 => &["mu_hyperfun", "mu_run_amok", "mu_rollin_at_5"],
        3 => &["mu_bossa_antigua", "mu_airport_lounge", "mu_local_forecast_elevator"],
        4 => &["mu_cipher", "mu_hidden_agenda", "mu_volatile_reaction"],
        5 => &["mu_amazing_plan", "mu_carefree"],
        6 => &["mu_volatile_reaction", "mu_cipher"],
        7 => &["mu_the_builder", "mu_kool_kats"],
        _ => &["mu_carefree", "mu_fluffing_a_duck", "mu_monkeys_spinning_monkeys"],
    }
}
/// las zonas que suenan con YouTube (Frutiger Aero) y desde qué tema de la estación empiezan
fn yt_de(p: u8) -> Option<usize> { match p { 1 => Some(0), 5 => Some(13), _ => None } }
/// la música del lobby: lo que suena, lo que se decodifica, lo que se apaga de a poco y el crédito que se muestra
#[derive(Default)]
pub struct MusLobby {
    pista: Option<u8>, voz: Option<(u64, u8)>, dec: Option<(std::sync::mpsc::Receiver<Option<crate::sonido::Pcm>>, u8, String)>,
    ult: f32, gan: f32, fuera: Vec<(u64, f32)>, i: [usize; 9], red: bool, red_t: f32,
    /// YouTube: qué lugar suena por la tele escondida, desde cuándo, y los lugares donde dio error (van con Kevin)
    yt: Option<u8>, yt_t: f32, yt_mal: [bool; 9],
    /// el crédito del tema que empezó (título, tiempo) —CC BY: se nombra a Kevin MacLeod cada vez que arranca uno—
    pub credito: Option<(String, f32)>,
}
impl Juego {
    /// qué música va acá: en el lobby, la de la zona (en el centro, villancicos); en cada server, la suya
    fn lobby_pista(&self) -> Option<u8> {
        if !self.lob.on { return None; }
        let n = self.mapa.as_ref().map(|m| m.nombre.as_str())?;
        if n == LOBBY { return Some(match self.lob.zona { Some(z) => z as u8 + 1, None => P_CENTRO }); }
        if n == crate::comun::pvp_juego::SALA { return Some(6); }
        if n == lm::pvp::OBRA { return Some(7); }
        if lm::pvp::es_jbs(n) { return Some(8); }
        None
    }
    /// cada cuadro (también fuera del lobby, para cortarla): la música del lugar, con fundido al cambiar de zona. Una sola a la
    /// vez: mientras suena, la del menú (y su estación de YouTube) se calla; con «Mi música» puesta, manda la tuya
    pub(super) fn lobby_musica(&mut self, dt: f32) {
        let sonido = self.sonido.suena() && self.aj.musica && !self.med.musica_on && !self.recargar;
        let quiere = if sonido { self.lobby_pista() } else { None };
        // (el paquete de Kevin MacLeod —26 MB— se pide al llegar, mientras suenan los villancicos del centro; se mira cada 5 s)
        if quiere.is_some() && (self.lob.t / 5.0).floor() != ((self.lob.t - dt) / 5.0).floor() {
            let nom = self.musica_paquete(); if let Some(b) = self.bajas.as_ref() { if b.archivo(&nom).is_none() { b.pedir(&nom); } } }
        let m = &mut self.lob.mus;
        if let Some((_, t)) = m.credito.as_mut() { *t += dt; if *t > 7.0 { m.credito = None; } }
        // (lo que se va: baja en 1,2 s y se saca)
        let mut quitar = vec![];
        for f in m.fuera.iter_mut() { f.1 -= dt / 1.2; if f.1 <= 0.0 { quitar.push(f.0); } else { self.sonido.voz_vol(f.0, f.1.max(0.0) * 0.32 * self.aj.volumen()); } }
        let m = &mut self.lob.mus; m.fuera.retain(|f| f.1 > 0.0); for id in quitar { self.sonido.voz_quitar(id); }
        // (cambió el lugar: lo que sonaba se apaga de a poco y se prepara lo nuevo)
        if quiere != self.lob.mus.pista {
            let m = &mut self.lob.mus; m.pista = quiere; m.dec = None;
            if let Some((id, _)) = m.voz.take() { m.fuera.push((id, m.gan)); }
            if m.yt.take().is_some() { if let Some(a) = &self.med.app { a.tele_parar(LOBBY_YT as i32); } }
        }
        let Some(p) = quiere else { return };
        // (YouTube: la estación Frutiger Aero en una tele escondida, si hay internet y no dio error acá)
        { let m = &mut self.lob.mus; m.red_t -= dt; if m.red_t <= 0.0 { m.red_t = 10.0; m.red = self.med.app.as_ref().is_some_and(|a| a.hay_red()); } }
        let red = self.lob.mus.red;
        if let (Some(k0), Some(a)) = (yt_de(p), self.med.app.as_ref()) { if red && !self.lob.mus.yt_mal[p as usize] {
            let m = &mut self.lob.mus;
            if m.yt != Some(p) {
                let l: Vec<&str> = crate::comun::paneles_juego::medios::FRUTIGER_IDS.split(',').filter(|x| x.len() == 11).collect();
                if !l.is_empty() { let k = (k0 + m.i[p as usize]) % l.len(); let orden: Vec<&str> = l[k..].iter().chain(l[..k].iter()).copied().collect();
                    a.tele_poner(LOBBY_YT as i32, &orden.join(",")); a.tele_lugar(LOBBY_YT as i32, [-4000, -4000, 220, 220], true); m.yt = Some(p); m.yt_t = 0.0; m.i[p as usize] += 1; }
            } else {
                m.yt_t += dt;
                a.tele_vol(LOBBY_YT as i32, ((45.0 * self.aj.volumen()).round() as i32).clamp(0, 100));
                // (si YouTube da error, o a los 25 s todavía no arrancó, esa zona sigue con Kevin MacLeod)
                let e = a.tele_estado(LOBBY_YT as i32);
                if e.starts_with("error") || (m.yt_t > 25.0 && !e.starts_with("estado 1") && !e.starts_with("estado 2") && !e.starts_with("estado 3")) {
                    a.tele_parar(LOBBY_YT as i32); m.yt = None; m.yt_mal[p as usize] = true;
                } else if m.yt_t < 0.1 { m.credito = Some(("Frutiger Aero · YouTube".into(), 0.0)); }
            }
            if self.lob.mus.yt.is_some() { return; }
        } }
        // (los villancicos —de la APK del lobby— o un tema de Kevin MacLeod —del paquete a_musica, que se baja una vez—)
        if self.lob.mus.voz.is_none() && self.lob.mus.dec.is_none() {
            let k = self.lob.mus.i[p as usize];
            let (ruta, desde, largo, nom) = if p == P_CENTRO {
                let n = VILLANCICOS[k % VILLANCICOS.len()];
                let Some(dir) = self.bajas.as_ref().map(|b| b.dir().to_path_buf()) else { return };
                let ruta = dir.join(format!("lobby_{n}"));
                if !ruta.is_file() { match self.ini_leer(&format!("lobby/{n}")) { Some(b) => { let _ = std::fs::write(&ruta, b); } None => { self.lob.mus.i[0] += 1; return; } } }
                let len = std::fs::metadata(&ruta).map(|m| m.len()).unwrap_or(0); (ruta, 0, len, String::new())
            } else {
                let nom = self.musica_paquete();
                let Some(b) = self.bajas.as_ref() else { return };
                let Some(ar) = b.archivo(&nom) else { return };
                let Some(ind) = crate::comun::musica_juego::leer_indice(&ar) else { return };
                let l = temas_de(p); let clave = l[k % l.len()];
                let Some(&(_, o, n)) = ind.iter().find(|x| x.0 == clave) else { self.lob.mus.i[p as usize] += 1; return };
                (ar, o, n, clave.to_string())
            };
            let (tx, rx) = std::sync::mpsc::channel(); self.lob.mus.dec = Some((rx, p, nom));
            let _ = std::thread::Builder::new().name("musica_lobby".into()).spawn(move || { let _ = tx.send(crate::sonido::Sonido::decodificar_trozo(&ruta, desde, largo)); });
        }
        let m = &mut self.lob.mus;
        if let Some((rx, dp, nom)) = &m.dec {
            match rx.try_recv() {
                Ok(Some(pcm)) => { let (dp, nom) = (*dp, nom.clone()); m.dec = None;
                    if dp == p { m.voz = Some((self.sonido.voz_larga(std::sync::Arc::new(pcm), 0.0, 0.0), p)); m.ult = 0.0; m.gan = 0.0;
                        if !nom.is_empty() { m.credito = Some((format!("{} · Kevin MacLeod (CC BY 4.0)", crate::comun::musica_juego::titulo(&nom)), 0.0)); } } }
                Ok(None) | Err(std::sync::mpsc::TryRecvError::Disconnected) => { m.dec = None; m.i[p as usize] += 1; }
                Err(std::sync::mpsc::TryRecvError::Empty) => {}
            }
        }
        let m = &mut self.lob.mus;
        if let Some((id, _)) = m.voz {
            m.gan = (m.gan + dt / 1.2).min(1.0);
            self.sonido.voz_vol(id, m.gan * 0.32 * self.aj.volumen());
            match self.sonido.voz_pos(id) {
                Some(q) if q + 0.5 >= m.ult => m.ult = q,
                _ => { self.sonido.voz_quitar(id); m.voz = None; m.i[p as usize] += 1; }
            }
        }
    }
    /// el crédito del tema que empezó (abajo al centro, 7 s, con fundido)
    pub(super) fn lobby_musica_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        let Some((txt, t)) = self.lob.mus.credito.as_ref() else { return };
        let a = if *t < 0.5 { t / 0.5 } else if *t < 6.0 { 1.0 } else { (1.0 - (t - 6.0)).max(0.0) };
        let txt = format!("Música: {txt}"); let tam = (hf * 0.03).max(12.0); let an = l.ancho(tam, &txt); let (x, y) = ((wf - an) / 2.0, hf * 0.74);
        l.caja(u, x - tam * 0.7, y - tam * 0.3, an + tam * 1.4, tam * 1.6, tam * 0.8, [0.04, 0.22, 0.45, 0.6 * a]);
        l.texto(u, x, y, tam, [1.0, 1.0, 1.0, a], &txt);
    }
    /// ¿suena la música del lobby? (entonces la del menú se calla)
    pub(crate) fn lobby_musica_suena(&self) -> bool { self.lob.mus.pista.is_some() }
}
