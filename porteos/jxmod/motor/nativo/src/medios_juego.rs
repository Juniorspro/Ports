//! La radio y la tele (entidades.js y pantalla.js de la web; hijo de paneles_juego.rs). La radio es una entidad (Props →
//! Opciones → Radio, delante del jugador como el piano); se usa con Usar y abre su panel: los géneros, buscar emisoras (las de
//! Radio Browser que da la tienda: /api/radio, sólo las que andan) y la que se toca suena con el reproductor de Android
//! (Medios.java). En cada cuadro su volumen sale de la cuenta del sonido espacial (sonido::espacio: el lado, la distancia y la
//! pared en el medio); suenan las 3 más cercanas. La tele es el objeto TV del menú de props: Usar abre el buscador de YouTube
//! (/api/yt de la tienda, sin lo que no va para chicos: la lista de censura.js) y el video se ve con el reproductor oficial de
//! YouTube en una ventanita encima del juego, llevada a donde se ve la pantalla de la tele (las esquinas del frente del objeto
//! proyectadas con la cámara) y escondida si queda de espaldas, lejos, tapada o con un menú abierto. Falta: la red (que los
//! demás oigan y vean lo mismo), llevarla en la espalda, los archivos del celular y el filtro con IA de la web.
use super::*;
use serde_json::Value;
use std::collections::HashMap;
#[path = "emo_musica.rs"] pub mod emo_musica;
type V = [f32; 3];

/// lo que la app de Android hace por la radio y la tele (Medios.java)
pub trait MediosApp {
    fn radio_poner(&self, id: i32, url: &str); fn radio_vol(&self, id: i32, l: f32, r: f32); fn radio_parar(&self, id: i32); fn radio_estado(&self, id: i32) -> String;
    fn tele_poner(&self, id: i32, vid: &str);
    /// si el celular tiene internet ahora
    fn hay_red(&self) -> bool; fn tele_lugar(&self, id: i32, r: [i32; 4], ve: bool); fn tele_vol(&self, id: i32, v: i32); fn tele_parar(&self, id: i32);
    /// como tele_lugar con las 4 esquinas de la imagen (arriba izq., arriba der., abajo der., abajo izq.; relativas al
    /// rectángulo): el video en perspectiva sobre la pantalla
    fn tele_forma(&self, id: i32, r: [i32; 4], ve: bool, q: [f32; 8]) { let _ = q; self.tele_lugar(id, r, ve) }
    /// lo último que contó el reproductor: «cargando», «listo», «estado N» (1 reproduciendo, 3 cargando) o «error N»
    fn tele_estado(&self, id: i32) -> String { let _ = id; String::new() }
    /// la tele dentro del mundo (Android 8 o más nuevo): el WebView se dibuja en la textura `tex` (hilo de GL); cada cuadro,
    /// tele_cuadro trae lo último (false: hay que volver a armar la textura); tele_tex_soltar la suelta
    fn tele_en_textura(&self) -> bool { false }
    /// (como la web 3.9.14) el reproductor detrás del juego y el hueco en la ventana
    fn tele_detras(&self) -> bool { false }
    fn tele_textura(&self, _id: i32, _tex: u32) -> bool { false }
    fn tele_cuadro(&self, _id: i32) -> bool { false }
    /// (la tele dentro del mundo por copia) el último cuadro nuevo del reproductor: 640×360 RGBA de arriba abajo
    fn tele_bytes(&self, _id: i32) -> Option<Vec<u8>> { None }
    fn tele_tex_soltar(&self, _id: i32) {}
    /// el fondo del menú en video (FondoVideo.java): reproduce `ruta` (de la APK) en bucle y sin sonido en la textura externa `tex`
    fn fondo_abrir(&self, _tex: u32, _ruta: &str) -> bool { false }
    /// (hilo de GL, cada cuadro) trae el cuadro nuevo: la matriz de la textura, o None si todavía no llegó ninguno
    fn fondo_cuadro(&self) -> Option<[f32; 16]> { None }
    /// suelta el video del fondo
    fn fondo_cerrar(&self) {}
}

/// los géneros de la radio (RADIO_GENEROS)
pub const GENEROS: [&str; 11] = ["lofi", "pop", "rock", "electronic", "reggaeton", "hip hop", "latin", "jazz", "classical", "anime", "news"];
/// lo que no va en YouTube para un juego con chicos (YT_MALAS de censura.js; con * al final, también lo que sigue)
const MALAS: [&str; 58] = ["sexo*", "sex", "sexy", "sexual*", "porn*", "xxx", "nsfw", "hentai*", "ecchi", "rule34", "r34", "onlyfans", "nude", "nudes", "nudity", "naked", "desnud*", "erotic*", "erotismo",
    "striptease", "stripper*", "lingerie", "fetish*", "fetich*", "bdsm", "milf*", "camgirl*", "xvideos", "pornhub", "xnxx", "nopor", "uncensored", "стриптиз*", "порн*", "секс*", "голая", "голые", "эротик*",
    "gore", "snuff", "beheading", "decapitad*", "decapitacion*", "cadaver*", "autopsia*", "autopsy", "cocaine", "cocaina", "heroin", "heroina", "metanfetamina", "nazi", "nazis", "selfharm", "automutilacion",
    "+18", "18+", "porno"];
/// ytMalo: ¿el texto (búsqueda, título o canal) tiene algo que no va? (palabra por palabra, sin tildes)
pub fn yt_malo(t: &str) -> bool {
    let n: String = t.to_lowercase().chars().map(|c| match c { 'á' | 'à' | 'ä' | 'â' => 'a', 'é' | 'è' | 'ë' | 'ê' => 'e', 'í' | 'ì' | 'ï' | 'î' => 'i', 'ó' | 'ò' | 'ö' | 'ô' => 'o', 'ú' | 'ù' | 'ü' | 'û' => 'u', 'ñ' => 'n', c => c }).collect();
    if n.contains("+18") || n.contains("18+") { return true; }
    let palabras: Vec<&str> = n.split(|c: char| !c.is_alphanumeric()).filter(|w| !w.is_empty()).collect();
    // (letras separadas: «p o r n», «s.e.x»)
    let junto: String = n.chars().filter(|c| c.is_alphanumeric()).collect();
    MALAS.iter().any(|m| { let (raiz, pre) = match m.strip_suffix('*') { Some(r) => (r, true), None => (*m, false) };
        palabras.iter().any(|w| if pre { w.starts_with(raiz) } else { *w == raiz }) || (raiz.chars().count() >= 4 && pre && palabras.iter().all(|w| w.chars().count() <= 2) && junto.contains(raiz)) })
}

/// sin lo que la letra del juego no tiene (los emojis y sus uniones): no salen como «?»
pub fn limpio(t: &str) -> String { t.chars().filter(|&c| { let u = c as u32; !(0x1F000..=0x1FFFF).contains(&u) && !(0x2600..=0x27BF).contains(&u) && !(0xFE00..=0xFE0F).contains(&u) && u != 0x200D && !(0x2B00..=0x2BFF).contains(&u) && !(0xE000..=0xF8FF).contains(&u) }).collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ") }
/// el número de «Mi música» para Medios.java (no es ninguna tele del mundo)
pub const MUSICA: u32 = 0x7fff_fff0;
/// el atlas de las miniaturas de YouTube del panel
pub const TEX_MINIS: i64 = -2150;
/// la miniatura de un video (16:9, de alto `h`) si ya está en el atlas; si no, un recuadro con el ícono. Devuelve el ancho
fn mini(p: &mut Pincel, atlas: &[String], id: &str, x: f32, y: f32, h: f32) -> f32 {
    let w = h * 16.0 / 9.0;
    match atlas.iter().position(|a| a == id) {
        Some(k) => { let (u0, v0) = ((k % 6) as f32 * 160.0 / 1024.0, (k / 6) as f32 * 90.0 / 512.0); let (u1, v1) = (u0 + 160.0 / 1024.0, v0 + 90.0 / 512.0);
            p.quad(TEX_MINIS, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [[1.0; 4]; 4]); }
        None => { p.rect(x, y, w, h, crate::pincel::rgba(0x0b0f14, 1.0)); let s = h * 0.4; p.icono("video", x + (w - s) / 2.0, y + (h - s) / 2.0, s, 2.0, crate::pincel::rgba(0x8d9aab, 1.0)); }
    }
    w
}
/// la estación del menú: Frutiger Aero por YouTube (25 canciones sueltas —no mezclas de horas—, todas probadas que se dejan insertar:
/// Owl City, Gorillaz, Empire of the Sun, MGMT, Jamiroquai, The Postal Service, Télépopmusik, Eiffel 65, Daft Punk, Röyksopp,
/// Passion Pit, Kero Kero Bonito, Aphex Twin, frutiger dillon, scizzie, Takeshi Abo y la música de la Wii, la DS y Tomodachi Life);
/// con internet suena apenas se abre el juego; sin internet, la de música libre del paquete)
pub const FRUTIGER: u32 = 0x7fff_fff1;
pub(crate) const FRUTIGER_IDS: &str = "psuRGfAaju4,E9s1ltPGQOo,04mfKJWDSzI,yyjUmv1gJEg,eimgRedLkkU,XdBzSSMyC58,MmZexg8sxyk,2qvAxPqy2wA,4JkIs37a2JE,NoWJIeNtFds,0wrsZog8qXg,iX6ex5fYT7o,vyut3GyQtn0,Bz0r-JfhYJo,68ugkg9RePc,DP3rDP02lE0,FxzBvqY5PP0,UAb6r1HoNf0,iJP73zJbBZg,tjlvmb8SGEs,T0RvPYRRRbE,_leCDwul69I,pIz2K3ArrWk,-yNHlKAzyVA,sOS9aOIXPEk";
/// la tele escondida que hace sonar una canción de YouTube en una radio (el número de la entidad con este bit)
pub const RADIO_YT: u32 = 0x4000_0000;
/// la tele que es una pantalla de video (entidad, con este bit) y no el objeto TV
pub const PANT_BIT: u32 = 0x2000_0000;
/// (la tele) en este celular el WebView no dibuja el video en la textura (va por otra capa de Android: la textura queda negra):
/// las pantallas de video usan el reproductor encima del juego, llevado a donde se ve la pantalla. Lo lee la parte de
/// Android (red_android.rs) para pedirle a Java ese modo
pub static TELE_CAPA: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
/// el número que va a Java de una tele: con TELE_CAPA, las pantallas de video llevan el bit del modo «encima»
pub fn tele_java(id: i32) -> i32 { let u = id as u32; if TELE_CAPA.load(std::sync::atomic::Ordering::Relaxed) && u & PANT_BIT != 0 && u & RADIO_YT == 0 { (u | RADIO_YT) as i32 } else { id } }
/// el estado de la radio y la tele
#[derive(Default)]
pub struct Medios {
    pub app: Option<Box<dyn MediosApp>>,
    /// se tocó «cambiar el modo de la pantalla» en el panel (se hace en el hilo de GL, con las texturas)
    pub cambiar_modo: bool,
    /// el panel: 0 radio, 1 tele; de cuál (el número de la entidad o del objeto); lo encontrado, lo buscado y el género
    /// Mi música: la lista (id y título), si está sonando y su volumen
    pub lista: Option<Vec<(String, String)>>, pub musica_on: bool, pub musica_vol: f32,
    /// la estación Frutiger Aero del menú: sonando, si hay internet y cuándo se miró
    pub frutiger_on: bool, red: bool, red_t: f32,
    /// la radio busca canciones de YouTube (en vez de emisoras) y el último volumen mandado a cada una
    pub radio_yt: bool, radio_yt_vol: HashMap<u32, i32>,
    pub modo: u8, pub cual: u32, pub res: Vec<Value>, pub q: String, pub tag: String, pub cargando: bool, pub error: Option<String>,
    /// lo que suena en cada radio: entidad → (emisora, nombre, volumen 0..1, lo tapado 0..1)
    pub radios: HashMap<u32, (String, String, f32, f32)>,
    /// lo que pasa cada tele: objeto → (video, título, volumen 0..1, último volumen mandado)
    pub teles: HashMap<u32, (String, String, f32, i32)>,
    /// el último error de YouTube avisado de cada tele (para avisarlo una vez)
    yt_err: HashMap<u32, String>, t_err: f32,
    /// el aviso de que cambió el modo de la pantalla (se muestra en el cuadro que sigue)
    pub modo_aviso: Option<&'static str>,
    t_oclu: f32, cuadro: u32,
    /// el tamaño de la pantalla del último cuadro
    pub pantalla: (f32, f32),
    /// la tele dentro del mundo: las 4 esquinas de cada una (abajo izq., abajo der., arriba der., arriba izq., derecha para el
    /// que mira) y si se dibuja; su textura de GL; si el celular puede (Android 8+); la de prueba (JXM_TELE_PRUEBA)
    /// las miniaturas de YouTube (como la web): video → imagen de 160×90 (None: no se pudo), las pedidas, el orden en el atlas
    /// y si hay que volver a subirlo
    minis: HashMap<String, Option<(u32, u32, Vec<u8>)>>, minis_ped: std::collections::HashSet<String>, pub minis_atlas: Vec<String>, minis_sucio: bool,
    /// la radio: si se eligió a mano emisoras o canciones (si no, abre con las canciones de YouTube)
    radio_elegida: bool,
    pub esq_mundo: HashMap<u32, ([V; 4], bool)>, texs: HashMap<u32, u32>, en_tex: Option<bool>, detras: bool, tex_prueba: u32,
    /// (la tele en textura) por pantalla: cuántas veces seguidas se midió negra mientras reproduce y si alguna vez no lo estuvo
    negro: HashMap<u32, (u32, bool)>,
    /// (pruebas en la compu: JXM_TELE_FOTOS) los cuadros de un video, ya subidos
    tex_fotos: Vec<u32>,
    /// la miniatura de cada video como textura (se ve en la pantalla mientras el video no llega, o si el reproductor no se ve)
    tapas: HashMap<String, u32>,
    /// dónde cae cada pantalla en la imagen (x0, y0, x1, y1) y si se ve: para escribir debajo cómo va el video
    pub rect: HashMap<u32, ([f32; 4], bool)>,
}

impl Juego {
    /// abrir el panel de la radio (entidad `id`) o de la tele (objeto `id`)
    pub(crate) fn med_abrir(&mut self, tele: bool, id: u32) {
        let m = &mut self.med; let cambia = m.modo != tele as u8; m.modo = tele as u8; m.cual = id; m.error = None;
        // (la radio abre con las canciones de YouTube, buscables como en la tele; las emisoras, con el botón)
        if !tele && !m.radio_elegida && !m.radio_yt { m.radio_yt = true; m.res.clear(); m.q.clear(); }
        if cambia { m.res.clear(); m.q.clear(); m.tag.clear(); }
        self.ini.desde_juego = true; self.pn_abrir(PanelIni::Medios { scroll: 0.0 });
        if self.med.res.is_empty() { if tele || self.med.radio_yt { self.med.q = "música para jugar".into(); } self.med_buscar(); }
        self.med_pedir_minis();
    }
    pub(crate) fn med_buscar(&mut self) {
        let Some(h) = self.gmod.http_bin.clone() else { self.med.error = Some("Sin conexión".into()); return };
        let m = &mut self.med; m.cargando = true; m.error = None;
        let enc = |s: &str| s.bytes().map(|b| if b.is_ascii_alphanumeric() || b"-_.~".contains(&b) { (b as char).to_string() } else { format!("%{b:02X}") }).collect::<String>();
        let url = if m.modo >= 1 || m.radio_yt { format!("{}yt?q={}", gmod_juego::TIENDA_URL, enc(&m.q)) } else { format!("{}radio?q={}{}", gmod_juego::TIENDA_URL, enc(&m.q), if m.tag.is_empty() { String::new() } else { format!("&tag={}", enc(&m.tag)) }) };
        let (tx, k) = (self.gmod.tx.clone(), format!("med:{}", if m.modo >= 1 || m.radio_yt { "yt" } else { "radio" }));
        std::thread::spawn(move || { let r = h(&url).and_then(|(c, b)| if c == 200 { Ok(b) } else { Err(format!("HTTP {c}")) }); let _ = tx.send((k, r)); });
    }
    /// lo que contestó la tienda (desde gmod_juego.rs)
    pub(crate) fn med_llego(&mut self, k: &str, r: Result<Vec<u8>, String>) {
        // (una miniatura: a 160×90 y al atlas)
        if let Some(id) = k.strip_prefix("mini:") {
            let img = r.ok().and_then(|b| crate::comun::personajes::accesorio::decodificar(&b, "image/jpeg", 160));
            self.med.minis.insert(id.to_string(), img); self.med.minis_sucio = true; return;
        }
        if let Some(resto) = k.strip_prefix("u:") {
            // (la dirección del audio de una emisora: suena en esa radio)
            let Some((ent, _st)) = resto.split_once(':') else { return }; let ent: u32 = ent.parse().unwrap_or(0);
            let u = r.ok().and_then(|b| serde_json::from_slice::<Value>(&b).ok()).and_then(|v| v["u"].as_str().map(String::from)).filter(|u| u.starts_with("http"));
            match (u, &self.med.app) { (Some(u), Some(a)) => a.radio_poner(ent as i32, &u), (None, _) => { self.med.radios.remove(&ent); self.avisar("Esa emisora no anda: probá otra".into()); } _ => {} }
            return;
        }
        let m = &mut self.med; m.cargando = false;
        match r.and_then(|b| serde_json::from_slice::<Value>(&b).map_err(|e| e.to_string())) {
            Ok(v) => { let tele = k == "yt"; let mut l = v["items"].as_array().cloned().unwrap_or_default();
                l.retain(|x| { let id = x["id"].as_str().unwrap_or(""); let ok_id = if tele { id.len() == 11 } else { id.len() == 36 }; ok_id && !yt_malo(x["t"].as_str().unwrap_or("")) && !yt_malo(x["c"].as_str().unwrap_or("")) });
                for x in l.iter_mut() { for k in ["t", "c", "g"] { if let Some(t) = x[k].as_str().map(limpio) { x[k] = Value::String(t); } } }
                if (k == "yt") == (m.modo >= 1 || m.radio_yt) { m.res = l; }
                if k == "yt" { self.med_pedir_minis(); } }
            Err(e) => m.error = Some(format!("No se pudo buscar ({e})")),
        }
    }
    /// las miniaturas de los resultados de YouTube (i.ytimg.com, como la web), cada una en su hilo
    pub(crate) fn med_pedir_minis(&mut self) {
        let Some(h) = self.gmod.http_bin.clone() else { return };
        let ids: Vec<String> = self.med_ids_minis().into_iter().filter(|id| id.len() == 11 && id.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'_' || c == b'-')).collect();
        for id in ids.into_iter().take(36) {
            if !self.med.minis_ped.insert(id.clone()) { continue; }
            let (h, tx) = (h.clone(), self.gmod.tx.clone());
            std::thread::spawn(move || { let r = h(&format!("https://i.ytimg.com/vi/{id}/mqdefault.jpg")).and_then(|(c, b)| if c == 200 { Ok(b) } else { Err(format!("HTTP {c}")) }); let _ = tx.send((format!("med:mini:{id}"), r)); });
        }
        self.med.minis_sucio = true;
    }
    /// los videos que pueden mostrar su miniatura: lo que suena en esta tele o radio, Mi música y los resultados
    fn med_ids_minis(&self) -> Vec<String> {
        let m = &self.med; let mut v: Vec<String> = vec![];
        if let Some(t) = m.teles.get(&m.cual) { v.push(t.0.split('@').next().unwrap_or("").to_string()); }
        for t in m.teles.values() { v.push(t.0.split('@').next().unwrap_or("").to_string()); }
        if let Some(r) = m.radios.get(&m.cual) { if let Some(x) = r.0.strip_prefix("yt:") { v.push(x.to_string()); } }
        if m.modo == 2 { for (id, _) in m.lista.iter().flatten() { v.push(id.clone()); } }
        for x in &m.res { if let Some(id) = x["id"].as_str() { v.push(id.to_string()); } }
        let mut vistos = std::collections::HashSet::new(); v.retain(|x| !x.is_empty() && vistos.insert(x.clone())); v
    }
    /// (hilo de GL) el atlas de las miniaturas de los resultados que se ven: 6 × 5 de 160×90
    pub(crate) unsafe fn med_minis_subir(&mut self, m: &mut crate::motor::Motor3d) {
        if !self.med.minis_sucio { return; } self.med.minis_sucio = false;
        let ids: Vec<String> = self.med_ids_minis().into_iter().filter(|id| matches!(self.med.minis.get(id), Some(Some(_)))).take(30).collect();
        let (aw, ah) = (1024u32, 512u32); let mut px = vec![0u8; (aw * ah * 4) as usize];
        for (k, id) in ids.iter().enumerate() { let Some(Some((w, h, p))) = self.med.minis.get(id) else { continue };
            let (cx, cy) = ((k as u32 % 6) * 160, (k as u32 / 6) * 90);
            for y in 0..(*h).min(90) { for x in 0..(*w).min(160) { let s = ((y * w + x) * 4) as usize; let d = (((cy + y) * aw + cx + x) * 4) as usize; px[d..d + 4].copy_from_slice(&p[s..s + 4]); } } }
        let cab = jxmotor::escena::Cabecera { mapa: String::new(), w: 0, h: 0, cam: None, luz: None, mallas: vec![], mats: vec![], texs: vec![jxmotor::escena::Tex { id: TEX_MINIS, n: "minis".into(), w: aw, h: ah, a: 1, o: 0 }], lms: vec![], items: vec![], agua: None, cielo: None };
        let _ = m.cargar(&jxmotor::escena::Escena { c: cab, datos: px });
        self.med.minis_atlas = ids;
    }
    /// lo que se toca en el panel (Acc::Med)
    /// Mi música (Opciones → Sonido): tu lista de YouTube, que suena de fondo sin pantalla —en el menú, en una partida sola o en
    /// un server— en lugar de la música del menú; se guarda en mimusica.txt
    pub(crate) fn med_abrir_musica(&mut self) {
        if self.med.lista.is_none() { self.med.lista = Some(self.datos.as_ref().and_then(|d| std::fs::read_to_string(d.join("mimusica.txt")).ok()).unwrap_or_default().lines().filter_map(|l| l.split_once('\t').map(|(a, b)| (a.to_string(), b.to_string()))).filter(|(a, _)| a.len() == 11).take(200).collect()); }
        if self.med.musica_vol == 0.0 && !self.med.musica_on { self.med.musica_vol = 0.8; }
        let m = &mut self.med; if m.modo != 2 { m.res.clear(); m.q.clear(); } m.modo = 2; m.cual = MUSICA; m.error = None;
        self.pn_abrir(PanelIni::Medios { scroll: 0.0 });
        if self.med.res.is_empty() { self.med.q = "frutiger aero music".into(); self.med_buscar(); }
        self.med_pedir_minis();
    }
    fn med_lista_guardar_y_sonar(&mut self) {
        let l = self.med.lista.clone().unwrap_or_default();
        if let Some(d) = &self.datos { let _ = std::fs::write(d.join("mimusica.txt"), l.iter().map(|(a, b)| format!("{a}\t{}\n", b.replace(['\t', '\n'], " "))).collect::<String>()); }
        if let Some(a) = &self.med.app { if l.is_empty() || !self.med.musica_on { a.tele_parar(MUSICA as i32); } else { a.tele_poner(MUSICA as i32, &l.iter().map(|x| x.0.as_str()).collect::<Vec<_>>().join(",")); a.tele_lugar(MUSICA as i32, [-4000, -4000, 220, 220], true); a.tele_vol(MUSICA as i32, (self.med.musica_vol * 100.0) as i32); } }
    }
    /// la música del menú por YouTube (Frutiger Aero) si hay internet: true si suena (entonces la del paquete se calla)
    pub(crate) fn med_frutiger(&mut self, quiere: bool, dt: f32) -> bool {
        let Some(a) = &self.med.app else { return false };
        self.med.red_t -= dt; if self.med.red_t <= 0.0 { self.med.red_t = 10.0; self.med.red = a.hay_red(); }
        let si = quiere && self.med.red;
        if si && !self.med.frutiger_on {
            // (empieza en uno al azar de los 25 y sigue con los demás)
            let l: Vec<&str> = FRUTIGER_IDS.split(',').collect(); let k = (std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0) as usize) % l.len();
            let orden: Vec<&str> = l[k..].iter().chain(l[..k].iter()).copied().collect();
            a.tele_poner(FRUTIGER as i32, &orden.join(",")); a.tele_lugar(FRUTIGER as i32, [-4000, -4000, 220, 220], true); a.tele_vol(FRUTIGER as i32, 55); self.med.frutiger_on = true;
        } else if !si && self.med.frutiger_on { a.tele_parar(FRUTIGER as i32); self.med.frutiger_on = false; }
        si
    }
    pub(super) fn med_accion(&mut self, s: &str) {
        self.med_accion_de(s); self.med_pedir_minis();
    }
    fn med_accion_de(&mut self, s: &str) {
        let (a, b) = s.split_once('|').unwrap_or((s, ""));
        // (la música de un emote: emo_musica.rs)
        if self.med.modo == 3 && self.emu_accion(a, b) { return; }
        if self.med.modo == 2 { match a {
            "poner" => { if let Some(it) = self.med.res.get(b.parse::<usize>().unwrap_or(usize::MAX)).cloned() { let (id, t) = (it["id"].as_str().unwrap_or("").to_string(), it["t"].as_str().unwrap_or("").to_string());
                let l = self.med.lista.get_or_insert_with(Vec::new); if id.len() == 11 && !l.iter().any(|x| x.0 == id) { l.push((id, t)); } self.med.musica_on = true; self.med_lista_guardar_y_sonar(); } return; }
            "quitar" => { if let Some(l) = self.med.lista.as_mut() { let k = b.parse::<usize>().unwrap_or(usize::MAX); if k < l.len() { l.remove(k); } } self.med_lista_guardar_y_sonar(); return; }
            "apagar" => { self.med.musica_on = !self.med.musica_on; self.med_lista_guardar_y_sonar(); return; }
            "vol" => { let d: f32 = b.parse().unwrap_or(0.0); self.med.musica_vol = (self.med.musica_vol + d).clamp(0.0, 1.0); if let Some(a) = &self.med.app { a.tele_vol(MUSICA as i32, (self.med.musica_vol * 100.0) as i32); } return; }
            _ => {}
        } }
        match a {
            "buscar" => { let q = self.med.q.clone(); self.pedir_texto(Escribir::Med, if self.med.modo >= 1 || self.med.radio_yt { "Buscar en YouTube" } else { "Buscar emisoras" }, &q, 80, false); }
            // (la pantalla de video: el ancho de su imagen)
            "tam" => { let c = self.med.cual; if c & PANT_BIT != 0 { if let Some(&tw) = crate::comun::jugabilidad::ent_juego::PANT_TAM.get(b.parse::<usize>().unwrap_or(usize::MAX)) { self.ent_pantalla_tam(c & !PANT_BIT, tw); } } }
            // (la radio: canciones de YouTube o emisoras)
            "ytradio" => { let m = &mut self.med; m.radio_elegida = true; m.radio_yt = !m.radio_yt; m.res.clear(); m.tag.clear(); m.q = if m.radio_yt { "música para jugar".into() } else { String::new() }; self.med_buscar(); }
            "gen" => { self.med.radio_yt = false; self.med.tag = if self.med.tag == b { String::new() } else { b.to_string() }; self.med.q.clear(); self.med_buscar(); }
            "poner" => { let Some(it) = self.med.res.get(b.parse::<usize>().unwrap_or(usize::MAX)).cloned() else { return };
                let (id, t) = (it["id"].as_str().unwrap_or("").to_string(), it["t"].as_str().unwrap_or("").to_string()); let cual = self.med.cual;
                if self.med.modo == 1 { if let Some(a) = &self.med.app { a.tele_poner(cual as i32, &id); } self.med.teles.insert(cual, (id, t, 0.8, -1)); if cual & PANT_BIT != 0 { self.ent_contar("radio", cual & !PANT_BIT); } if cual == PANT_BIT | crate::comun::lobby_juego::CINE_ID { self.lob.video_espera = 600.0; } }
                else if self.med.radio_yt && id.len() == 11 { self.med_poner_radio_yt(cual, id, t); self.ent_contar("radio", cual); }
                else { self.med_poner_radio(cual, id, t); self.ent_contar("radio", cual); } }
            "modo" => { self.med.cambiar_modo = true; }
            "apagar" => { let c = self.med.cual; if self.med.modo == 1 { self.med.teles.remove(&c); if let Some(a) = &self.med.app { a.tele_parar(c as i32); } if c & PANT_BIT != 0 { self.ent_contar("radio", c & !PANT_BIT); } } else { self.med_quitar_radio(c); self.ent_contar("radio", c); } }
            "vol" => { let d: f32 = b.parse().unwrap_or(0.0); let c = self.med.cual;
                if self.med.modo == 1 { if let Some(t) = self.med.teles.get_mut(&c) { t.2 = (t.2 + d).clamp(0.0, 1.0); t.3 = -1; } } else if let Some(r) = self.med.radios.get_mut(&c) { r.2 = (r.2 + d).clamp(0.0, 1.0); } }
            _ => {}
        }
    }
    /// una emisora de Radio Browser (su uuid) en la radio `cual`: se pide su dirección a la tienda y suena
    pub(crate) fn med_poner_radio(&mut self, cual: u32, id: String, t: String) {
        if self.med.radios.get(&cual).is_some_and(|r| r.0.starts_with("yt:")) { if let Some(a) = &self.med.app { a.tele_parar((RADIO_YT | cual) as i32); } }
        let vol = self.med.radios.get(&cual).map(|r| r.2).unwrap_or(0.8); self.med.radios.insert(cual, (id.clone(), t, vol, 0.0));
        if let Some(h) = self.gmod.http_bin.clone() { let (tx, url, k) = (self.gmod.tx.clone(), format!("{}radio/u/{id}", gmod_juego::TIENDA_URL), format!("med:u:{cual}:{id}"));
            std::thread::spawn(move || { let r = h(&url).and_then(|(c, b)| if c == 200 { Ok(b) } else { Err(format!("HTTP {c}")) }); let _ = tx.send((k, r)); }); }
    }
    /// una canción de YouTube en la radio `cual`: suena en una tele escondida, con el volumen del sonido espacial de la radio
    pub(crate) fn med_poner_radio_yt(&mut self, cual: u32, id: String, t: String) {
        let vol = self.med.radios.get(&cual).map(|r| r.2).unwrap_or(0.8);
        if let Some(a) = &self.med.app {
            if self.med.radios.get(&cual).is_some_and(|r| !r.0.starts_with("yt:")) { a.radio_parar(cual as i32); }
            a.tele_poner((RADIO_YT | cual) as i32, &id); a.tele_lugar((RADIO_YT | cual) as i32, [-4000, -4000, 256, 256], true);
        }
        self.med.radio_yt_vol.remove(&cual); self.med.radios.insert(cual, (format!("yt:{id}"), t, vol, 0.0));
    }
    pub(crate) fn med_escrito(&mut self, t: String) { self.med.q = t.chars().take(80).collect(); self.med.tag.clear(); if (self.med.modo >= 1 || self.med.radio_yt) && yt_malo(&self.med.q) { self.avisar("Esa búsqueda no va".into()); self.med.res.clear(); return; } self.med_buscar(); }
    /// la radio que se quita (la entidad ya no está)
    pub(crate) fn med_quitar_radio(&mut self, id: u32) { if let Some(r) = self.med.radios.remove(&id) { self.med.radio_yt_vol.remove(&id); if let Some(a) = &self.med.app { if r.0.starts_with("yt:") { a.tele_parar((RADIO_YT | id) as i32); } else { a.radio_parar(id as i32); } } } }

    /// cada cuadro jugando (después de la cámara): el volumen de cada radio y dónde se ve cada tele
    pub(crate) fn med_paso(&mut self, dt: f32) {
        let (wf, hf) = self.med.pantalla;
        if let Some(t) = self.med.modo_aviso.take() { self.avisar(t.to_string()); }
        if self.med.radios.is_empty() && self.med.teles.is_empty() { return; }
        self.med.cuadro = self.med.cuadro.wrapping_add(1); self.med.t_oclu += dt;
        // (las miniaturas de los videos que están puestos —también los que puso otro—: se piden una vez)
        if self.med.cuadro % 120 == 1 { self.med_pedir_minis(); }
        // (si YouTube da un error en una tele o en la radio de YouTube, se avisa una vez qué pasó)
        self.med.t_err += dt;
        if self.med.t_err > 1.0 { self.med.t_err = 0.0; let mut aviso = None; if let Some(a) = &self.med.app {
            let ids: Vec<u32> = self.med.teles.keys().copied().chain(self.med.radios.iter().filter(|r| r.1.0.starts_with("yt:")).map(|r| RADIO_YT | *r.0)).collect();
            for id in ids { let e = a.tele_estado(id as i32); if e.starts_with("error") && self.med.yt_err.get(&id) != Some(&e) { aviso = Some(yt_estado(e.clone(), "")); self.med.yt_err.insert(id, e); } }
        } if let Some(t) = aviso { self.avisar(t); } }
        let o = self.sonido.oyente; let menu = self.ini.abierto || self.ini.panel.is_some() || self.ini.pz.abierta;
        // —— las radios: las 3 más cercanas suenan, con el volumen de cada oído del sonido espacial ——
        let mut lugares: Vec<(u32, V, f32)> = vec![];
        for (&id, _) in self.med.radios.iter() { if let Some(p) = self.jg.ents.lugar_de(id) { let p = [p[0], p[1] + 0.25, p[2]]; let d = ((p[0] - o.0[0]).powi(2) + (p[1] - o.0[1]).powi(2) + (p[2] - o.0[2]).powi(2)).sqrt(); lugares.push((id, p, d)); } }
        let fuera: Vec<u32> = self.med.radios.keys().copied().filter(|id| !lugares.iter().any(|l| l.0 == *id)).collect(); for id in fuera { self.med_quitar_radio(id); }
        lugares.sort_by(|a, b| a.2.partial_cmp(&b.2).unwrap_or(std::cmp::Ordering::Equal));
        if self.med.t_oclu > 0.4 { if let Some(mp) = self.mapa.as_ref() { for (id, p, d) in &lugares {
            let v = [p[0] - o.0[0], p[1] - o.0[1], p[2] - o.0[2]]; let f = if *d < 0.6 { 0.0 } else { match mp.mundo.rayo(o.0, [v[0] / d, v[1] / d, v[2] / d], *d) { Some(g) if g.t < d - 0.5 => 1.0, _ => 0.0 } };
            if let Some(r) = self.med.radios.get_mut(id) { r.3 += (f - r.3) * 0.6; } } } }
        if self.med.cuadro % 2 == 0 { if let Some(a) = &self.med.app { for (k, (id, p, _)) in lugares.iter().enumerate() {
            let (vol, ocl) = self.med.radios.get(id).map(|r| (r.2, r.3)).unwrap_or((0.0, 0.0));
            let (g, _, _, _) = if k < 3 { crate::sonido::espacio(o, *p, vol * self.sonido.volumen, ocl, 0.0) } else { ([0.0; 2], [0.0; 2], [0.0; 2], 0.0) };
            // (la de YouTube: un solo volumen —el promedio de los dos oídos—, mandado sólo si cambió)
            if self.med.radios.get(id).is_some_and(|r| r.0.starts_with("yt:")) { let v = ((g[0] + g[1]) * 50.0).min(100.0) as i32;
                if self.med.radio_yt_vol.get(id).is_none_or(|u| (u - v).abs() >= 3) { a.tele_vol((RADIO_YT | *id) as i32, v); self.med.radio_yt_vol.insert(*id, v); } }
            else { a.radio_vol(*id as i32, g[0].min(1.0), g[1].min(1.0)); } } } }
        // —— las teles: las esquinas del frente del objeto en la pantalla ——
        let vp = self.vp_ult;
        let ids: Vec<u32> = self.med.teles.keys().copied().collect();
        for id in ids {
            // (la pantalla de video: las esquinas de su imagen; la tele chica —el objeto TV— ya no existe: lo que quedara se para)
            let cam = o.0;
            if id & PANT_BIT == 0 { self.med.teles.remove(&id); if let Some(a) = &self.med.app { a.tele_parar(id as i32); } continue; }
            let Some((e4, centro)) = self.ent_pantalla_imagen(id & !PANT_BIT) else { self.med.teles.remove(&id); if let Some(a) = &self.med.app { a.tele_parar(id as i32); } continue };
            let (esq, pant): (Vec<V>, Option<()>) = (e4.to_vec(), Some(()));
            let dist = ((centro[0] - cam[0]).powi(2) + (centro[1] - cam[1]).powi(2) + (centro[2] - cam[2]).powi(2)).sqrt();
            // (la tele dentro del mundo: sus 4 esquinas con la imagen derecha para el que mira; la pantalla de video, de atrás no)
            if esq.len() >= 4 { let r = |a: V, b: V| [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; let (u, w) = (r(esq[1], esq[0]), r(esq[3], esq[0]));
                let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; let v = r(cam, centro); let de_frente = n[0] * v[0] + n[1] * v[1] + n[2] * v[2] >= 0.0;
                let e4 = if de_frente { [esq[0], esq[1], esq[2], esq[3]] } else { [esq[1], esq[0], esq[3], esq[2]] };
                self.med.esq_mundo.insert(id, (e4, dist < 60.0 && (de_frente || pant.is_none()))); }
            // (de lejos se esconde; las pantallas grandes —el cine, 25 m— se ven desde toda la sala)
            let ancho = if esq.len() >= 2 { ((esq[1][0] - esq[0][0]).powi(2) + (esq[1][1] - esq[0][1]).powi(2) + (esq[1][2] - esq[0][2]).powi(2)).sqrt() } else { 3.0 };
            let mut ve = !menu && dist < (ancho * 6.0).max(30.0);
            // (la pantalla de video: de atrás o casi de canto no se ve la imagen —el video encima quedaría flotando al lado—;
            // la normal de las esquinas —abajo A, abajo B, arriba A— es la del frente, el lado de la imagen)
            if pant.is_some() && esq.len() >= 4 { let r = |a: V, b: V| [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; let (a, b) = (r(esq[1], esq[0]), r(esq[3], esq[0])); let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let ln = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt().max(1e-6);
                let v = r(cam, centro); let c = (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) / ln / dist.max(1e-3); if c < 0.12 { ve = false; } }
            let (mut x0, mut y0, mut x1, mut y1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
            let mut sp = [[0f32; 2]; 4];
            for (k, p) in esq.iter().enumerate().take(4) { let cl = [vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12], vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13], vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]];
                if cl[2] <= 0.05 { ve = false; break; } let (sx, sy) = ((cl[0] / cl[2] * 0.5 + 0.5) * wf, (0.5 - cl[1] / cl[2] * 0.5) * hf); sp[k] = [sx, sy]; x0 = x0.min(sx); y0 = y0.min(sy); x1 = x1.max(sx); y1 = y1.max(sy); }
            if ve && (x1 < 0.0 || y1 < 0.0 || x0 > wf || y0 > hf) { ve = false; }
            // (tapada: el rayo de los ojos al centro de la pantalla pega antes)
            if ve && self.med.cuadro % 4 == 0 { if let Some(mp) = self.mapa.as_ref() { let v = [centro[0] - cam[0], centro[1] - cam[1], centro[2] - cam[2]]; if dist > 0.5 { if let Some(g) = mp.mundo.rayo(cam, [v[0] / dist, v[1] / dist, v[2] / dist], dist) { if g.t < dist - 0.3 { ve = false; } } } } }
            let vol = self.med.teles.get(&id).map(|t| t.2).unwrap_or(0.0); let vv = if ve || dist < 12.0 { ((1.0 - dist / 25.0).clamp(0.0, 1.0) * vol * self.sonido.volumen * 100.0) as i32 } else { 0 };
            self.med.rect.insert(id, ([x0, y0, x1, y1], ve && !menu));
            if let Some(a) = &self.med.app { let r = [x0 as i32, y0 as i32, (x1 - x0) as i32, (y1 - y0) as i32];
                if self.med.en_tex != Some(true) || self.med.detras { a.tele_forma(id as i32, r, ve, forma_tele(&sp, r[0] as f32, r[1] as f32)); }
                if let Some(t) = self.med.teles.get_mut(&id) { if (t.3 - vv).abs() >= 3 { t.3 = vv; a.tele_vol(id as i32, vv); } } }
        }
        if self.med.t_oclu > 0.4 { self.med.t_oclu = 0.0; }
    }
    /// (hilo de GL, antes de mandar el cuadro) las teles dentro del mundo: su textura —el WebView dibujado ahí—, el último cuadro
    /// del video y el rectángulo en la pantalla de cada una
    pub(crate) unsafe fn med_pantallas(&mut self, m: &mut crate::motor::Motor3d) {
        let mut v = vec![]; let mut hueco = None;
        let ids: Vec<u32> = self.med.esq_mundo.keys().copied().collect();
        for id in ids { if !self.med.teles.contains_key(&id) { self.med.esq_mundo.remove(&id); } }
        // (las miniaturas de los videos puestos, como texturas: se arman antes, fuera del préstamo de la app)
        let mut tapa_de: HashMap<u32, u32> = HashMap::new();
        for id in self.med.esq_mundo.keys().copied().collect::<Vec<_>>() { if let Some(t) = self.med_tapa(m, id) { tapa_de.insert(id, t); } }
        match self.med.app.as_ref() {
            Some(app) => {
                // (el video va dentro del mundo, como textura —como en la web—; encima del juego sólo si se eligió en el panel
                // —«tele_capa»— o si en este celular no llegan los cuadros)
                if self.med.en_tex.is_none() { TELE_CAPA.store(self.datos.as_ref().is_some_and(|d| d.join("tele_capa").exists()), std::sync::atomic::Ordering::Relaxed); }
                let en = *self.med.en_tex.get_or_insert_with(|| !TELE_CAPA.load(std::sync::atomic::Ordering::Relaxed) && app.tele_en_textura());
                if self.med.cuadro % 60 == 0 || !en { self.med.detras = en && app.tele_detras(); }
                // (detrás del juego, como la web 3.9.14: el video de verdad va en una ventana detrás y el juego abre un hueco
                // donde está la pantalla —la más grande en la pantalla de las que se ven y ya reproducen—; las demás, su miniatura)
                if en && self.med.detras {
                    let mut mejor: Option<(f32, [V; 4])> = None;
                    for (id, (esq, ve)) in self.med.esq_mundo.clone() {
                        let est = if ve { app.tele_estado(id as i32) } else { String::new() };
                        let corre = matches!(est.as_str(), "estado 1" | "estado 2" | "estado 3");
                        let area = self.med.rect.get(&id).filter(|r| r.1).map_or(0.0, |r| (r.0[2] - r.0[0]).max(0.0) * (r.0[3] - r.0[1]).max(0.0));
                        if ve && corre && area > 64.0 && mejor.map_or(true, |m| area > m.0) { mejor = Some((area, esq)); }
                        if ve { if let Some(&t) = tapa_de.get(&id) { v.push(jxmotor::escena::Pantalla { esq, tex: t, externa: false }); } }
                    }
                    hueco = mejor.map(|b| b.1);
                }
                let mut cambiar = std::mem::take(&mut self.med.cambiar_modo); let a_mano = cambiar;
                let fuera: Vec<u32> = self.med.texs.keys().copied().filter(|id| !self.med.teles.contains_key(id)).collect();
                for id in fuera { app.tele_tex_soltar(id as i32); self.med.texs.remove(&id); }
                if en && !self.med.detras { for (id, (esq, ve)) in self.med.esq_mundo.clone() {
                    // (dentro del mundo: el reproductor se compone en una pantalla virtual que dibuja en un ImageReader; cada cuadro
                    // nuevo llega como imagen —640×360— y se sube a una textura común: queda clavado en la pantalla, en perspectiva y
                    // tapado por lo que pase por delante, como en la web)
                    let tex = match self.med.texs.get(&id) { Some(&t) => t, None => { let t = m.textura_comun(2, 2, &[0u8; 16]); if t == 0 { continue; } self.med.texs.insert(id, t); t } };
                    if ve { if let Some(px) = app.tele_bytes(id as i32).filter(|p| p.len() == 640 * 360 * 4) {
                        m.textura_poner(tex, 640, 360, &px);
                        let mut b = 0u32; let mut n = 0u32; let mut k = 0; while k + 3 < px.len() { b += px[k] as u32 + px[k + 1] as u32 + px[k + 2] as u32; n += 3; k += 4 * 389; }
                        if n > 0 && b as f32 / (n as f32 * 255.0) >= 0.012 { let e = self.med.negro.entry(id).or_insert((0, false)); e.0 = 0; e.1 = true; }
                    } }
                    let llego = self.med.negro.get(&id).is_some_and(|k| k.1);
                    if ve && llego { v.push(jxmotor::escena::Pantalla { esq, tex, externa: false }); }
                    else if let Some(&t) = tapa_de.get(&id) { v.push(jxmotor::escena::Pantalla { esq, tex: t, externa: false }); }
                    // (¿llegan cuadros? si en 10 s reproduciendo —o 20 s sin error de YouTube— no llegó ninguno con imagen, en este
                    // celular no anda: va encima del juego, sólo por esta vez)
                    if self.med.cuadro % 30 == 0 && ve {
                        let est = app.tele_estado(id as i32); let k = self.med.negro.entry(id).or_insert((0, false));
                        if !k.1 { k.0 += 1; }
                        if !k.1 && ((est == "estado 1" && k.0 >= 20) || (k.0 >= 40 && !est.starts_with("error"))) { cambiar = true; }
                    }
                } }
                // (encima del juego: abajo, en el mundo, la miniatura del video —si el reproductor de arriba no se viera, queda
                // la imagen del video y no la pantalla blanca—)
                if !en { for (id, (esq, ve)) in self.med.esq_mundo.clone() { if ve { if let Some(&t) = tapa_de.get(&id) { v.push(jxmotor::escena::Pantalla { esq, tex: t, externa: false }); } } } }
                if cambiar {
                    // (se apagan y se vuelven a poner en el otro modo: si no se veía dentro del mundo, encima del juego; a mano,
                    // el que no estaba. Queda anotado para la próxima)
                    let teles: Vec<(u32, String)> = self.med.teles.iter().map(|(k, v)| (*k, v.0.clone())).collect();
                    for (id, _) in &teles { app.tele_parar(*id as i32); app.tele_tex_soltar(*id as i32); }
                    for (id, _) in self.med.texs.drain() { app.tele_tex_soltar(id as i32); }
                    self.med.negro.clear(); self.med.esq_mundo.clear();
                    let mundo = a_mano && !en && app.tele_en_textura();
                    TELE_CAPA.store(!mundo, std::sync::atomic::Ordering::Relaxed); self.med.en_tex = Some(mundo);
                    // (sólo si se eligió a mano queda para la próxima; si fue solo —no llegaban cuadros—, nada más por esta vez)
                    if a_mano { if let Some(d) = &self.datos { if mundo { let _ = std::fs::remove_file(d.join("tele_capa")); } else { let _ = std::fs::write(d.join("tele_capa"), "1"); } } }
                    self.med.modo_aviso = Some(if mundo { "Pantalla: el video ahora va dentro del mundo" } else { "Pantalla: el video ahora va encima del juego (como en la web)" });
                    for (id, vid) in &teles { app.tele_poner(*id as i32, vid); if let Some(t) = self.med.teles.get_mut(id) { t.3 = -1; } }
                }
            }
            // (pruebas en la compu: JXM_TELE_PRUEBA pone una imagen de prueba —arriba azul, abajo rojo, a la izquierda una franja
            // blanca— para ver que quede pegada y derecha)
            None if std::env::var_os("JXM_TELE_PRUEBA").is_some() => {
                if self.med.tex_prueba == 0 { let (w, h) = (64u32, 36u32); let mut px = vec![0u8; (w * h * 4) as usize];
                    for y in 0..h { for x in 0..w { let k = ((y * w + x) * 4) as usize; let c = if x < 6 { [255, 255, 255] } else if y < h / 2 { [40, 90, 230] } else { [220, 40, 40] }; px[k..k + 4].copy_from_slice(&[c[0], c[1], c[2], 255]); } }
                    self.med.tex_prueba = m.textura_comun(w, h, &px); }
                // (JXM_TELE_FOTOS=carpeta: los cuadros de un video de verdad —PNG—, uno por cuadro del juego)
                if self.med.tex_fotos.is_empty() { if let Some(d) = std::env::var_os("JXM_TELE_FOTOS") {
                    let mut l: Vec<std::path::PathBuf> = std::fs::read_dir(d).map(|r| r.flatten().map(|e| e.path()).filter(|p| p.extension().is_some_and(|x| x == "png")).collect()).unwrap_or_default(); l.sort();
                    for f in l { if let Some((w, h, px)) = std::fs::read(&f).ok().and_then(|b| personajes::accesorio::decodificar(&b, "image/png", 1024)) { let t = m.textura_comun(w, h, &px); if t != 0 { self.med.tex_fotos.push(t); } } }
                } }
                let tex = if self.med.tex_fotos.is_empty() { self.med.tex_prueba } else { self.med.tex_fotos[self.med.cuadro as usize % self.med.tex_fotos.len()] };
                for (_, (esq, ve)) in self.med.esq_mundo.iter() { if *ve { v.push(jxmotor::escena::Pantalla { esq: *esq, tex, externa: false }); } }
            }
            None => {}
        }
        m.poner_hueco(hueco);
        self.arte_pantallas(m, &mut v);
        self.trofeos_pantallas(m, &mut v);
        m.poner_pantallas(v);
    }
    /// (hilo de GL) la miniatura del video de la tele `id` como textura (None si todavía no llegó)
    unsafe fn med_tapa(&mut self, m: &mut crate::motor::Motor3d, id: u32) -> Option<u32> {
        let vid = self.med.teles.get(&id)?.0.split('@').next().unwrap_or("").to_string();
        if let Some(&t) = self.med.tapas.get(&vid) { return Some(t); }
        let Some(Some((w, h, px))) = self.med.minis.get(&vid) else { return None };
        let t = m.textura_comun(*w, *h, px); if t == 0 { return None; }
        if self.med.tapas.len() > 24 { self.med.tapas.clear(); }
        self.med.tapas.insert(vid, t); Some(t)
    }
    /// debajo de cada pantalla que se ve: qué video es y cómo va (cargando, reproduciendo, el error de YouTube) y el modo
    pub(crate) fn med_hud(&self, l: &Letras, u: &mut Vec<f32>, _wf: f32, hf: f32) {
        if self.ini.abierto || self.ini.panel.is_some() { return; }
        for (id, t) in self.med.teles.iter() {
            let Some((r, ve)) = self.med.rect.get(id) else { continue }; if !*ve { continue; }
            let est = self.med.app.as_ref().map(|a| a.tele_estado(*id as i32)).unwrap_or_default();
            let capa = TELE_CAPA.load(std::sync::atomic::Ordering::Relaxed);
            let txt = format!("{} · {}{}", t.1.chars().take(40).collect::<String>(), yt_estado(est, "Esperando a YouTube…"), if capa { "" } else { " · dentro del mundo" });
            let tam = (hf * 0.026).max(11.0); let an = l.ancho(tam, &txt); let x = ((r[0] + r[2]) / 2.0 - an / 2.0).max(4.0); let y = (r[3] + tam * 0.6).min(hf - tam * 3.0);
            l.caja(u, x - tam * 0.6, y - tam * 0.3, an + tam * 1.2, tam * 1.6, tam * 0.7, [0.02, 0.1, 0.2, 0.6]);
            l.texto(u, x, y, tam, [1.0, 1.0, 1.0, 0.95], &txt);
        }
    }
    /// se sale de la partida o se arma otro mapa: se apagan todas las teles y las radios de la partida (la música del menú
    /// y la estación Frutiger siguen: no están en estas listas)
    pub(crate) fn med_parar_todo(&mut self) {
        let teles: Vec<u32> = self.med.teles.keys().copied().collect(); self.med.teles.clear(); self.med.yt_err.clear();
        let radios: Vec<u32> = self.med.radios.keys().copied().collect();
        if let Some(a) = &self.med.app { for id in teles { a.tele_parar(id as i32); } for (id, _) in self.med.texs.drain() { a.tele_tex_soltar(id as i32); } }
        self.med.esq_mundo.clear();
        for id in radios { self.med_quitar_radio(id); }
        self.emu_parar();
    }
    /// en los menús, las teles se esconden (el video sigue)
    pub(crate) fn med_esconder(&mut self) { if let Some(a) = &self.med.app { for id in self.med.teles.keys() { a.tele_lugar(*id as i32, [0; 4], false); } } }

    /// el panel de la radio o de la tele (radioAbrir)
    pub(super) fn pn_medios(&mut self, p: &mut Pincel, m: &Pm, scroll: f32, t: f32, z: &mut Vec<([f32; 4], Acc)>) {
        let tele = self.med.modo >= 1; let mia = self.med.modo == 2; let cual = self.med.cual;
        let est = if tele { if self.med.teles.contains_key(&cual) { yt_estado(self.med.app.as_ref().map(|a| a.tele_estado(cual as i32)).unwrap_or_default(), "En la tele") } else { String::new() } } else if self.med.radios.get(&cual).is_some_and(|r| r.0.starts_with("yt:")) { yt_estado(self.med.app.as_ref().map(|a| a.tele_estado((RADIO_YT | cual) as i32)).unwrap_or_default(), "De YouTube") } else { self.med.app.as_ref().map(|a| a.radio_estado(cual as i32)).unwrap_or_default() };
        let (alto, cont) = self.pn_marco(p, m, t, |p, c| {
            let (_, hc) = self.pn_cabecera(p, m, c, "", Some((if mia || self.med.modo == 3 { "musica" } else if tele { "video" } else { "radio" }, ama())), if mia { "Mi música" } else if self.med.modo == 3 { "Música del emote" } else if tele && cual & PANT_BIT != 0 { "Pantalla de video" } else if tele { "Pantalla de video" } else { "Radio" }, t);
            let pie_h = m.ph + 2.0 + m.u * 1.5 + 1.0; let pie = self.pn_pie(p, m, c, pie_h, t, z);
            let pby = pie[1] + 1.0 + (pie_h - 1.0 - m.ph) / 2.0; let mut xd = pie[0] + pie[2] - m.u * 1.5;
            for (s, ic, a) in [("Buscar", "buscar", Acc::Med("buscar".into())), (if mia { if self.med.musica_on { "Parar" } else { "Escuchar" } } else { "Apagar" }, if mia && !self.med.musica_on { "musica" } else { "parar" }, Acc::Med("apagar".into()))] { let w = self.pn_principal_ancho(p, m, s); xd -= w; self.pn_principal(p, m, [xd, pby - 1.0, w, m.ph + 2.0], s, ic, a, z); xd -= m.u; }
            for (s, a) in [("+", Acc::Med("vol|0.1".into())), ("−", Acc::Med("vol|-0.1".into()))] { let w = self.pn_boton_ancho(p, m, s, true, false); xd -= w; self.pn_boton(p, m, [xd, pby, w, m.ph], s, Some("volumen"), false, a, z); xd -= m.u * 0.5; }
            let cu = [c[0], c[1] + hc, c[2], pie[1] - c[1] - hc]; let u = m.u; let mut alto = 0.0;
            p.con_recorte(cu, |p| {
                let x0 = cu[0] + u * 1.4; let w = cu[2] - u * 2.8; let mut y = cu[1] + u - scroll;
                // (la música de un emote: su canción, el tramo y los botones)
                if self.med.modo == 3 { self.emu_editor(p, m, x0, w, &mut y, z); }
                // (Mi música: la lista —se agrega tocando un resultado; suena de fondo sin pantalla, también jugando—)
                if mia { let l = self.med.lista.clone().unwrap_or_default();
                    p.texto_max(Cara::S7, m.ft, x0, y + m.ft, TX, 0.02, &format!("Tu lista · {} canciones{}", l.len(), if self.med.musica_on { " · sonando de fondo" } else { "" }), w); y += m.ft * 1.6;
                    if l.is_empty() { p.texto_max(Cara::S4, m.fs, x0, y + m.fs, PN_T3, 0.0, "Buscá y tocá una canción para agregarla. Suena en el menú y en tus partidas, solo o en un server.", w); y += m.fs * 1.8; }
                    for (k, (vid, tt)) in l.iter().enumerate() { let rh = m.ph * 1.2; if y + rh > cu[1] && y < cu[1] + cu[3] { p.rect(x0, y, w, rh, pn_pl2()); p.borde(x0, y, w, rh, 1.0, PN_LIN);
                        let mw = mini(p, &self.med.minis_atlas, vid, x0 + u * 0.25, y + u * 0.25, rh - u * 0.5);
                        p.texto_max(Cara::S4, m.fs, x0 + u * 0.75 + mw, y + rh / 2.0 + m.fs * 0.35, TX, 0.0, &format!("{}. {tt}", k + 1), w - u * 6.0 - mw); p.texto_d(Cara::S7, m.fs, x0 + w - u, y + rh / 2.0 + m.fs * 0.35, rgba(0xff8a8a, 1.0), 0.03, "Quitar");
                        zona(p, z, [x0 + w - u * 5.0, y, u * 5.0, rh], Acc::Med(format!("quitar|{k}"))); } y += rh + u * 0.3; }
                    y += u * 0.6; p.texto(Cara::S7, m.ft, x0, y + m.ft, PN_T2, 0.02, "Para agregar"); y += m.ft * 1.5; }
                // (lo que suena ahora)
                let ahora = if tele { self.med.teles.get(&cual).map(|x| (x.1.clone(), x.2)) } else { self.med.radios.get(&cual).map(|x| (x.1.clone(), x.2)) };
                let vid_ahora = if tele { self.med.teles.get(&cual).map(|x| x.0.split('@').next().unwrap_or("").to_string()) } else { self.med.radios.get(&cual).and_then(|x| x.0.strip_prefix("yt:").map(String::from)) };
                if let Some((n, v)) = ahora { let est = match est.as_str() { "cargando" => "Sintonizando…", "sonando" => "Sonando", "error" => "No anda: probá otra", s => s };
                    let ah = if vid_ahora.is_some() { m.ph * 1.5 } else { m.ph };
                    p.rect(x0, y, w, ah, rgba(0x13314f, 0.9)); p.borde(x0, y, w, ah, 1.0, con_a(ama(), 0.6));
                    let mw = vid_ahora.as_deref().map_or(0.0, |vd| mini(p, &self.med.minis_atlas, vd, x0 + u * 0.25, y + u * 0.25, ah - u * 0.5));
                    p.texto_max(Cara::S7, m.ft, x0 + u + mw, y + ah / 2.0 + m.ft * 0.35, TX, 0.02, &n, w * 0.6 - mw); p.texto_d(Cara::S4, m.fs, x0 + w - u, y + ah / 2.0 + m.fs * 0.35, PN_T2, 0.0, &format!("{est} · volumen {:.0} %", v * 100.0)); y += ah + u; }
                // (la pantalla de video: el ancho de la imagen, de tele a pantalla de cine —pantalla.js—)
                if self.med.modo == 1 && cual & PANT_BIT != 0 { let wa = self.ent_pantalla_ancho(cual & !PANT_BIT).unwrap_or(3.2); let bh = m.ph * 0.85;
                    p.texto(Cara::S4, m.ft, x0, y + bh / 2.0 + m.ft * 0.35, PN_T2, 0.0, "Tamaño"); let mut x = x0 + m.ft * 4.5;
                    for (k, tw) in crate::comun::jugabilidad::ent_juego::PANT_TAM.iter().enumerate() { let s = format!("{tw} m").replace('.', ","); let sel = (wa - tw).abs() < 0.05;
                        let bw = self.pn_boton_ancho(p, m, &s, false, sel); if x + bw > x0 + w { x = x0 + m.ft * 4.5; y += bh + u * 0.4; } self.pn_boton(p, m, [x, y, bw, bh], &s, None, sel, Acc::Med(format!("tam|{k}")), z); x += bw + u * 0.4; }
                    y += bh + u;
                    // (si el video no se ve: el otro modo —encima del juego como la web, o dentro del mundo—)
                    let capa = TELE_CAPA.load(std::sync::atomic::Ordering::Relaxed);
                    let s = if capa { "¿No se ve bien? Probar dentro del mundo" } else { "¿No se ve el video? Ponerlo encima del juego" };
                    let bw = self.pn_boton_ancho(p, m, s, false, false).min(w); self.pn_boton(p, m, [x0, y, bw, bh], s, Some("video"), false, Acc::Med("modo|".into()), z); y += bh + u; }
                // (la radio: el botón de las canciones de YouTube y, con emisoras, los géneros)
                if !tele { let s = "Canciones de YouTube"; let bw = self.pn_boton_ancho(p, m, s, false, self.med.radio_yt); self.pn_boton(p, m, [x0, y, bw, m.ph * 0.85], s, Some("video"), self.med.radio_yt, Acc::Med("ytradio".into()), z); y += m.ph * 0.85 + u * 0.6; }
                if !tele && !self.med.radio_yt { let mut x = x0; for g in GENEROS { let bw = self.pn_boton_ancho(p, m, g, false, self.med.tag == g); if x + bw > x0 + w { x = x0; y += m.ph * 0.85 + u * 0.4; }
                    self.pn_boton(p, m, [x, y, bw, m.ph * 0.85], g, None, self.med.tag == g, Acc::Med(format!("gen|{g}")), z); x += bw + u * 0.4; } y += m.ph * 0.85 + u; }
                if !self.med.q.is_empty() { p.texto_max(Cara::S4, m.fs, x0, y + m.fs, PN_T3, 0.0, &format!("Buscado: «{}»", self.med.q), w); y += m.fs * 1.6; }
                if self.med.cargando { p.texto(Cara::S4, m.ft, x0, y + m.ft, PN_T2, 0.0, "Buscando…"); y += m.ft * 2.0; }
                else if let Some(e) = &self.med.error { p.texto_max(Cara::S4, m.ft, x0, y + m.ft, rgba(0xff9b9b, 1.0), 0.0, e, w); y += m.ft * 2.0; }
                else if self.med.res.is_empty() { p.texto(Cara::S4, m.ft, x0, y + m.ft, PN_T2, 0.0, "No hay resultados: probá otra búsqueda."); y += m.ft * 2.0; }
                let yt = tele || self.med.radio_yt; let rh = if yt { m.ph * 1.7 } else { m.ph * 1.1 }; let elegido = if tele { self.med.teles.get(&cual).map(|x| x.0.clone()) } else { self.med.radios.get(&cual).map(|x| x.0.trim_start_matches("yt:").to_string()) };
                for (i, it) in self.med.res.iter().enumerate() {
                    let r = [x0, y, w, rh]; let sel = elegido.as_deref() == it["id"].as_str();
                    if y + rh > cu[1] && y < cu[1] + cu[3] {
                        p.rect(r[0], r[1], r[2], r[3], if sel { rgba(0x1d2733, 0.95) } else { pn_pl2() }); p.borde(r[0], r[1], r[2], r[3], 1.0, if sel { con_a(ama(), 0.6) } else { PN_LIN });
                        // (la miniatura de YouTube, como en la web; mientras llega, el ícono)
                        let (mx, my) = (x0 + u * 0.3, y + u * 0.3);
                        let mw = if yt { mini(p, &self.med.minis_atlas, it["id"].as_str().unwrap_or(""), mx, my, rh - u * 0.6) } else { p.icono("radio", x0 + u, y + (rh - m.ft * 1.3) / 2.0, m.ft * 1.3, 2.0, if sel { ama() } else { PN_T2 }); 0.0 };
                        let tx = if yt { mx + mw + u } else { x0 + u * 2.0 + m.ft * 1.3 }; p.texto_max(Cara::S7, m.ft, tx, y + rh / 2.0 - m.ft * 0.1, TX, 0.02, it["t"].as_str().unwrap_or(""), w - (tx - x0) - u);
                        let sub = if tele || self.med.radio_yt { format!("{} · {}", it["c"].as_str().unwrap_or(""), it["d"].as_str().unwrap_or("")) } else { [it["c"].as_str().unwrap_or("").to_string(), it["g"].as_str().unwrap_or("").to_string(), match it["b"].as_i64().unwrap_or(0) { 0 => String::new(), b => format!("{b} kbps") }].into_iter().filter(|x| !x.is_empty()).collect::<Vec<_>>().join(" · ") };
                        p.texto_max(Cara::S4, m.fs * 0.85, tx, y + rh / 2.0 + m.fs * 1.0, PN_T3, 0.0, &sub, w - (tx - x0) - u);
                        zona(p, z, r, Acc::Med(format!("poner|{i}")));
                    }
                    y += rh + u * 0.4;
                }
                alto = y + scroll - cu[1];
            });
            (alto, cu)
        });
        self.ini.pn.contenido = cont; self.ini.pn.alto_contenido = alto;
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;
    #[test]
    fn lo_que_no_va() {
        assert!(yt_malo("video PORNO") && yt_malo("Sexy dance") && yt_malo("s e x o") && yt_malo("+18 sin censura") && yt_malo("Erótica"));
        assert!(!yt_malo("música para jugar") && !yt_malo("FNAF song") && !yt_malo("Lofi hip hop radio") && !yt_malo("Sussex county") && !yt_malo("Essex"));
    }
}

/// las 4 esquinas en la pantalla (abajo A, abajo B, arriba B, arriba A —el orden de las teles y de la pantalla de video—)
/// en el orden del reproductor (arriba izq., arriba der., abajo der., abajo izq.), relativas a (x0, y0), sin espejar: si
/// se ve de atrás, A y B se cambian (el video se lee siempre derecho)
pub(crate) fn forma_tele(sp: &[[f32; 2]; 4], x0: f32, y0: f32) -> [f32; 8] {
    let mut o = [sp[3], sp[2], sp[1], sp[0]];
    let area: f32 = (0..4).map(|i| { let (a, b) = (o[i], o[(i + 1) % 4]); a[0] * b[1] - b[0] * a[1] }).sum();
    if area < 0.0 { o = [sp[2], sp[3], sp[0], sp[1]]; }
    let mut q = [0f32; 8]; for (i, p) in o.iter().enumerate() { q[i * 2] = p[0] - x0; q[i * 2 + 1] = p[1] - y0; } q
}

#[cfg(test)]
mod pruebas_forma {
    #[test]
    fn la_tele_no_se_espeja() {
        // (de frente: A a la izquierda) y (de atrás: A a la derecha) dan lo mismo
        let de_frente = [[10.0, 100.0], [110.0, 100.0], [110.0, 40.0], [10.0, 40.0]];
        let de_atras = [[110.0, 100.0], [10.0, 100.0], [10.0, 40.0], [110.0, 40.0]];
        let q = super::forma_tele(&de_frente, 10.0, 40.0); assert_eq!(q, [0.0, 0.0, 100.0, 0.0, 100.0, 60.0, 0.0, 60.0]);
        assert_eq!(super::forma_tele(&de_atras, 10.0, 40.0), q);
    }
}

/// lo que contó el reproductor de YouTube, en palabras (vacío o sin novedad: `si_no`)
pub(crate) fn yt_estado(e: String, si_no: &str) -> String {
    match e.as_str() {
        "estado 1" => "Reproduciendo".into(), "estado 3" | "cargando" | "listo" | "estado -1" => "Cargando el video…".into(), "estado 2" => "En pausa".into(),
        "error 100" => "YouTube: ese video ya no existe".into(),
        "error 101" | "error 150" => "YouTube: el dueño de ese video no deja verlo fuera de YouTube; elegí otro".into(),
        _ if e.starts_with("error") => format!("YouTube no lo pudo pasar ({e})"),
        _ => si_no.into(),
    }
}
