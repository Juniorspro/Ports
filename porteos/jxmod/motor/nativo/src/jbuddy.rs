//! JBuddy: la mascota que te sigue (los 21 del catálogo de porteos/jbuddys). Uno a la vez: borrando el código se desvincula y se puede
//! poner el de otro. Se vincula con el código de 6 letras de la web
//! (barra de abajo del Lobby: «JBuddy»), se trae su info del servidor (cuál está activa, su fase y su nivel), se baja su GLB una
//! sola vez a datos/jbuddys y aparece al lado tuyo, también en los mapas comunes. Los humanoides (con esqueleto) se importan
//! como personaje (pj_importar, sin entrar a «Personajes») y son un NPC que te sigue con las animaciones del Hero; los objetos y
//! los de cubos van con su propio seguimiento y animación de código (saltitos, aplastarse al caer, balanceo). Habla con un globo
//! cada tanto, lleva su nombre arriba y de a ratos trae un regalo (por ahora, sólo local).
use super::*;
use jxjuego::efectos::Tipo as TipoEf;
use jxmotor::escena::ItemDin;
use personajes::accesorio::{self, MatI};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};

/// el servidor de los JBuddys
#[path = "jbsprite.rs"] mod jbsprite;
#[path = "jbdueno.rs"] mod jbdueno;
pub use jbsprite::es_sprite;
const URL_JB: &str = "https://rezobox-tienda.holasoyjuniors365.workers.dev/jb/";
/// los ids de lo que se sube al motor (mallas base−i, materiales base−300−i, texturas base−500−i)
const ID_JB: i64 = -8_000_000;
const ID_REGALO: i64 = -8_900_000;
/// cuánto hay que girar el modelo para que mire para adelante (los GLB miran a +z)
const GIRO_MODELO: f32 = 0.0;

#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum TipoJb { #[default] Humanoide, Objeto, Cubos }
/// el catálogo: id, nombre, tipo y los archivos de las 3 fases (sin «.glb»; el servidor los tiene en /jb/glb/)
pub const CATALOGO: [(&str, &str, TipoJb, [&str; 3]); 21] = [
    ("morty", "Morty", TipoJb::Humanoide, ["morty_1_bebe", "morty_2_normal", "morty_3_malvado"]),
    ("rick", "Rick", TipoJb::Humanoide, ["rick_1_simple", "rick_2_bata", "rick_3_traje_negro"]),
    ("steven", "Steven", TipoJb::Humanoide, ["steven_1_nino", "steven_2_campera", "steven_3_rosa"]),
    ("hello_kitty", "Hello Kitty", TipoJb::Humanoide, ["hello_kitty_1_bebe", "hello_kitty_2_clasica", "hello_kitty_3_angel"]),
    ("cinnamoroll", "Cinnamoroll", TipoJb::Humanoide, ["cinnamoroll_1_bebe", "cinnamoroll_2_clasico", "cinnamoroll_3_con_ropa"]),
    ("marshmello", "Marshmello", TipoJb::Humanoide, ["marshmello_1_clasico", "marshmello_2_tostado", "marshmello_3_ninja"]),
    ("my_melody", "My Melody", TipoJb::Humanoide, ["my_melody_1_original_roja", "my_melody_2_rosa", "my_melody_3_3d_ropa"]),
    ("messi", "Messi", TipoJb::Humanoide, ["messi_1_barcelona", "messi_2_argentina_campeon", "messi_3_inter_miami"]),
    ("mrbeast", "MrBeast", TipoJb::Humanoide, ["mrbeast_1_2019", "mrbeast_2_explorador", "mrbeast_3_2025"]),
    ("mr_bean", "Mr. Bean", TipoJb::Humanoide, ["mr_bean_1_nino", "mr_bean_2_serie", "mr_bean_3_animado"]),
    ("tung_tung_sahur", "Tung Tung Sahur", TipoJb::Humanoide, ["tung_tung_sahur_1_original", "tung_tung_sahur_2_roblox", "tung_tung_sahur_3_dorado"]),
    ("keys", "Keys", TipoJb::Objeto, ["keys_1_dorada", "keys_2_metal", "keys_3_gigante"]),
    ("pusheen", "Pusheen", TipoJb::Objeto, ["pusheen_1_clasica", "pusheen_2_unicornio", "pusheen_3_super_unicornio"]),
    ("gato_oiia", "Gato OIIA", TipoJb::Objeto, ["gato_oiia_1_quieto", "gato_oiia_2_girando", "gato_oiia_3_3d"]),
    ("steve_minecraft", "Steve", TipoJb::Cubos, ["steve_minecraft_1_original_2009", "steve_minecraft_2_actual", "steve_minecraft_3_armadura_diamante"]),
    ("no_signal", "No Signal", TipoJb::Cubos, ["no_signal_1_tv_backrooms", "no_signal_2_compu_roblox", "no_signal_3_tv_triste_roblox"]),
    // (la tripulación del «Jupiter Incident 2011»: un solo modelo para las 3 fases)
    ("astronauta_pelado", "Mateo", TipoJb::Humanoide, ["astronauta_pelado", "astronauta_pelado", "astronauta_pelado"]),
    ("astronauta_serio", "El Traidor", TipoJb::Humanoide, ["astronauta_serio", "astronauta_serio", "astronauta_serio"]),
    ("astronauta_colorado", "Joe Bartolozzi", TipoJb::Humanoide, ["astronauta_colorado", "astronauta_colorado", "astronauta_colorado"]),
    ("astronauta_lentes", "KreekCraft", TipoJb::Humanoide, ["astronauta_lentes", "astronauta_lentes", "astronauta_lentes"]),
    ("astronauta_sonriente", "IShowSpeed", TipoJb::Humanoide, ["astronauta_sonriente", "astronauta_sonriente", "astronauta_sonriente"]),
];

/// lo que dicen todos
const GENERICAS: [&str; 11] = ["¡Vamos, te sigo!", "¿Jugamos?", "¡Qué lindo día!", "Estoy a tu lado, siempre.", "¿Qué hacemos ahora?", "¡Mirá cuánto corrimos!",
    "No me dejes atrás, ¿sí?", "¡Qué buen equipo hacemos!", "Cuando quieras, avisame.", "¿Vemos qué hay por allá?", "¡Hoy se viene algo bueno!"];
/// lo que dice cada uno (todo original, con su onda)
fn frases(id: &str) -> &'static [&'static str] {
    match id {
        "morty" => &["¡Ay, qué nervios! ¿Vamos con calma?", "Me dijeron que esto era seguro... ¿vos le creés?", "Prometo no meternos en líos. Casi.", "¿Viste ese portal? Mejor miremos para otro lado.", "Soy chiquito pero valiente, a veces.", "¿Aventura o tarea? Elegí rápido."],
        "rick" => &["La ciencia dice que te falta batería, cargá el celu.", "Apuesto a que hoy inventamos algo explosivo.", "Un genio nunca duerme, sólo cambia de laboratorio.", "Ese plan tiene un agujero del tamaño de una galaxia.", "Dame cinco minutos y armo un portal. O un tostador.", "Desconfío de todo, pero de vos un poquito menos."],
        "steven" => &["¡Qué lindo día para hacer amigos!", "Si hay un problema, lo arreglamos con una canción.", "¡Me encantan las galletas! ¿Y a vos?", "Cuando algo brilla, siempre es buena señal.", "¡Abrazo grupal!", "Juntos somos más fuertes, ¿viste?"],
        "hello_kitty" => &["¡Qué moño más lindo tengo hoy!", "Un té con galletitas y todo mejora.", "Me gustan los días tranquilos y los amigos buenos.", "¿Hacemos una merienda de ositos?", "Sonrío por fuera y por dentro.", "Hoy te toca un mimo gratis."],
        "cinnamoroll" => &["¡Mis orejas son alas, mirá cómo vuelo! Un poquito.", "Las nubes son mi lugar favorito para la siesta.", "Soy suavecito como un pan de nube.", "¿Vamos a flotar por el cielo?", "¡Cuidado, que el viento me hace cosquillas!", "Siempre llego a tiempo para los mimos."],
        "marshmello" => &["Subí el volumen que arrancó la fiesta.", "Ritmo en el corazón, sonrisa en la cara.", "No hablo mucho, pero bailo un montón.", "¿Un temita para caminar?", "Dulce por fuera, ritmo por dentro.", "Hoy el casco brilla de más."],
        "my_melody" => &["Mi capucha es lo más, ¿viste?", "Hice galletas para todos, ¡cuidado que están calentitas!", "Soy dulce, pero con carácter.", "¿Un paseo por el bosque de flores?", "Un día lindo se arma con pequeños gestos.", "¡Sonreí, que se contagia!"],
        "messi" => &["Pasame la pelota que lo resuelvo.", "Hoy me siento con ganas de gambetear.", "Tranqui, primero la jugada.", "Un mate y a entrenar, ¿venís?", "El equipo es lo primero, siempre.", "A la cancha, que se arma el picadito."],
        "mrbeast" => &["¡Hoy regalamos cosas, preparate!", "¿Y si hacemos un desafío gigante?", "Cada vez que ganás, yo me alegro más.", "Se viene un reto con premio grande.", "Tengo una idea loca y generosa.", "¡Ayudar es lo más divertido!"],
        "mr_bean" => &["Mmm... tengo un plan. Es absurdo, pero es un plan.", "¿Viste mi osito? Es mi mejor amigo.", "Cero palabras, mil gestos.", "Esto se arregla con cinta y paciencia.", "Voy a caminar como una persona normal. Fracasé.", "Ojo con el saco, que esconde sorpresas."],
        "vick" => &["Vick vaciló...", "E aí... tudo certo?", "Fica de boa, mano...", "Que isso... deixa comigo.", "Tô na minha, só observando...", "Bora dar uma volta?"],
        "tung_tung_sahur" => &["¡Toc, toc, toc! ¿Quién despierta a esta hora?", "Mi palo suena más fuerte que tu alarma.", "A las tres de la mañana soy puntual.", "Ritmo de madera, ritmo de verdad.", "¡Despertá, que la noche se acaba!", "¿Ya desayunaste antes del amanecer?"],
        "keys" => &["Soy la llave de tu próxima puerta.", "Clin, clin: cada puerta tiene su secreto.", "No me pierdas, que me da cosa.", "Abro caminos, ¿cuál elegimos?", "Algún día voy a abrir algo grande.", "Brillo más que cualquier tesoro."],
        "pusheen" => &["Soy un gato redondo y feliz.", "¿Hay galletitas? Pregunto nomás.", "Siesta, merienda, siesta, ¿qué más?", "Mi forma favorita es la de bollito.", "Hoy no me muevo... salvo por un snack.", "¡Prrr! Eso fue un ronroneo de cariño."],
        "gato_oiia" => &["¡Miau! Mirá cómo giro, giro y giro.", "Dame vueltas y te doy una sonrisa.", "Estoy mareado... pero feliz.", "Giro tan rápido que despeino al viento.", "¿Viste mi cola? Es una hélice.", "Un gato con ritmo nunca para."],
        "steve_minecraft" => &["¡A picar piedra y a construir!", "Se acerca la noche, ¿tenés una cama?", "Un bloque a la vez, así se hace.", "Cuidado con los bichos verdes que explotan.", "Tengo hambre. Dame pan.", "¡Hoy buscamos diamantes!"],
        "no_signal" => &["Sin señal... pero con ganas de seguirte.", "Ajustá la antena, por favor.", "Veo rayas y puntitos, ¿y vos?", "Cambiando de canal, volvemos en un segundo.", "Estática, estática... ¡ah, ahí estás!", "Mi pantalla está de buen humor."],
        "astronauta_pelado" => &["Tengo hambre... o algo", "¿Eso es una llave? O algo...", "Tranqui, tranqui", "Soy Mateo... O. Algo", "Vamos a Júpiter, o algo"],
        "astronauta_serio" => &["Yo no fui", "Fui a buscar ayuda, ¿ok?", "No me mires así", "Esta vez no te dejo. Palabra.", "¿Escuchaste algo en la ventilación?", "El módulo era para uno... creo"],
        "astronauta_colorado" => &["¡Yo voy primero!", "¡No le tengo miedo a ninguna llave!", "Bueno, ya fue, ya se me pasó", "¡A explorar!", "¿Quién se anima?"],
        "astronauta_lentes" => &["¡Bienvenidos de nuevo!", "Esto en Roblox sería épico", "Según mis cálculos... vamos bien", "¿Jugamos una partida?", "Dato gamer: nunca dejes solo a tu equipo"],
        "astronauta_sonriente" => &["¡SIUUU!", "¡Bro, bro, bro!", "¡Esto está loquísimo!", "¡Guau, guau!", "¡Vamos, vamos, vamos!"],
        _ => &[],
    }
}
/// los premios de los regalos: sólo texto de adorno (nada de monedas)
const PREMIOS: [&str; 6] = ["una pegatina exclusiva", "un abrazo", "una foto juntos", "una flor de papel", "un dibujo hecho a mano", "una canción para vos"];

/// lo que cambia de la mascota mientras se juega
#[derive(Default)]
pub struct Jb {
    /// ya se leyó jbuddy.json
    cargado: bool,
    /// (humano, mientras sos tu JBuddy en un minijuego) su cuerpo no choca: se pega a vos y su cápsula te hundía en el piso
    npc_fantasma: bool,
    /// el ranking de la sala de los JBuddys (nombre, mascota, nivel, victorias, partidas) y hace cuánto se pidió
    pub rank: Vec<(String, String, u32, u32, u32)>, pub rank_t: f32,
    /// lo último que ganó en JXMod (oro de hoy, el tope y las victorias), para el cartel de la sala
    pub jx: Option<(u32, u32, u32)>,
    /// el código vinculado (guardado) y el que se está probando (todavía no se sabe si existe)
    pub codigo: String, tentativa: String,
    pub regalos: u32,
    /// la voz del sistema (en Android, Hablar.java por JNI; en la compu, nada: queda el balbuceo)
    pub tts: Option<jb_voz::Hablador>,
    /// la mascota de ahora: su id del catálogo, su nombre, nivel, fase (1 a 3), tipo y archivo
    pub id: String, pub nombre: String, pub nivel: u32, fase: usize, pub tipo: TipoJb, archivo: String,
    /// lista para aparecer
    listo: bool, activa: bool,
    /// el humanoide: el id de su paquete en personajes/, su alto, el trabajo que lo importa, su NPC y cuándo reintentar
    humano: Option<String>, alto: f32, trabajo_h: Option<Arc<Mutex<Option<Result<(String, f32), String>>>>>, pub npc: Option<u32>, reint: f32,
    /// el objeto: lo que se pidió armar en otro hilo, sus partes en el motor, y cuántos modelos se subieron (los ids)
    trabajo_o: Option<Arc<Mutex<Option<Result<(Vec<u8>, f32, f32), String>>>>>, partes: Vec<(i64, u32, u32, i64)>, k_modelo: i64, radio: f32,
    /// el objeto: dónde está (los pies), su velocidad, para dónde mira, la fase del salto, el aplastado, el giro del OIIA y la matriz
    pub pos: [f32; 3], vel: [f32; 3], yaw: f32, fase_salto: f32, aplast: f32, giro: f32, mm: M4, puesto: bool,
    /// el menú circular (tocándolo): abierto y su animación, lo cerca que está (levanta los brazos), callado, el mimo de
    /// ahora y la cuenta para ir a Rezona
    menu: bool, menu_k: f32, cerca_k: f32, callado: bool, cari_t: f32, rezona_t: f32, callado_leido: bool,
    /// el mapa de antes (para saber cuándo se cambió) y el reloj
    mapa: String, t: f32,
    /// lo que dice (texto, segundos que lleva), cuánto falta para hablar, un salto de alegría, lo último dicho y si estaba lejos
    dice: Option<(String, f32)>, prox_habla: f32, salto_t: f32, ult: usize, lejos: bool,
    /// el regalo: cuánto falta, el que está en el piso (lugar, tiempo), sus partes y su matriz
    prox_regalo: f32, regalo: Option<([f32; 3], f32)>, partes_r: Vec<(i64, u32, u32, i64)>, rmm: M4, r_listo: bool,
    /// (Server 3) los JBuddys de los demás: de cada jugador, el suyo y dónde va; los modelos listos (por archivo: partes,
    /// radio y alto), los que se están leyendo y los ya pedidos (con su alto)
    rem: std::collections::HashMap<String, JbRemoto>, rem_t: f32, rem_mod: std::collections::HashMap<String, (Vec<(i64, u32, u32, i64)>, f32, f32)>,
    rem_trab: std::collections::HashMap<String, Arc<Mutex<Option<Result<(Vec<u8>, f32, f32), String>>>>>, rem_alto: std::collections::HashMap<String, f32>,
    /// (la pelea) los humanoides que se están importando como personaje y los que no se pudieron
    pk_trab: std::collections::HashMap<String, Arc<Mutex<Option<Result<(String, f32), String>>>>>, pk_falla: std::collections::HashSet<String>,
    /// el modelo del objeto empaquetado (para volver a armarlo cuando un mapa nuevo vacía la placa) y si hay que hacerlo
    pack_o: Option<Arc<Vec<u8>>>, rearmar: bool,
    /// la voz propia de cada frase (la del servidor, la misma de la app): las que ya llegaron (muestras y Hz), lo que deja el
    /// hilo que las baja, las pedidas, y para qué JBuddy ya se pidieron todas sus frases
    voces: std::collections::HashMap<String, Arc<(Vec<f32>, u32)>>, voz_buzon: Arc<Mutex<Vec<(String, Option<(Vec<f32>, u32)>)>>>,
    voz_pedidas: std::collections::HashSet<String>, voz_pre: String,
    /// el JBuddy de láminas (Vick; jbsprite.rs) y (pruebas) una cámara fija: dónde y hacia dónde mira
    pub spr: Option<Box<jbsprite::Spr>>, pub cam_prueba: Option<([f32; 3], [f32; 3])>,
    /// (jbdueno.rs) el panel del dueño abierto (cuál, fase, nivel), si es el dueño, si eligió uno (la cuenta no lo pisa)
    pub dm: Option<(usize, usize, u32)>, pub dueno: bool, pub fijo: bool,
    /// cada cuánto se vuelve a leer la cuenta (sube de nivel en la app → acá también) y sus habilidades (fuerza, defensa: 0 a 100)
    info_t: f32, pub fu: f32, pub df: f32,
}

/// el JBuddy de otro jugador: su archivo, si se ve, la matriz, la fase del saltito y para dónde mira
#[derive(Default)]
pub struct JbRemoto { archivo: String, ver: bool, mm: M4, fase: f32, yaw: f32,
    /// (en el lobby) sigue a su dueño al costado —el dueño se ve— en vez de ser su cuerpo (Server 3); dónde va
    sigue: bool, pos: [f32; 3] }

/// leer un GLB como objeto: centrado, de `alto` m (sin pasar de 1,2 m de largo) y empacado; da el paquete, el alto y el largo
fn leer_objeto(ruta: &Path, alto: f32) -> Result<(Vec<u8>, f32, f32), String> {
    let l = accesorio::leer(ruta, accesorio::ACC_TRIS)?; let h0 = (l.mx[1] - l.mn[1]).max(1e-4); let lado0 = l.lado();
    let k = (alto / h0).min(1.2 / lado0); let c = l.escalado(lado0 * k);
    let real = h0 * k; let pack = accesorio::empacar(&c, real, "Pet");
    Ok((pack, real, lado0 * k))
}

/// el archivo que se baja, escrito de a poco y renombrado al final (si se corta, no queda a medias)
fn escribir_atomico(ruta: &Path, b: &[u8]) -> bool {
    let tmp = ruta.with_extension("tmp");
    std::fs::write(&tmp, b).is_ok() && std::fs::rename(&tmp, ruta).is_ok()
}
/// una caja de lado 2·h centrada en c: 24 vértices y 36 índices (para el regalo)
fn caja_geo(pos: &mut Vec<f32>, nor: &mut Vec<f32>, uv: &mut Vec<f32>, idx: &mut Vec<u32>, c: [f32; 3], h: [f32; 3]) {
    let caras: [([f32; 3], [f32; 3], [f32; 3]); 6] = [([1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]), ([-1.0, 0.0, 0.0], [0.0, 0.0, 1.0], [0.0, 1.0, 0.0]), ([0.0, 1.0, 0.0], [0.0, 0.0, 1.0], [1.0, 0.0, 0.0]),
        ([0.0, -1.0, 0.0], [1.0, 0.0, 0.0], [0.0, 0.0, 1.0]), ([0.0, 0.0, 1.0], [1.0, 0.0, 0.0], [0.0, 1.0, 0.0]), ([0.0, 0.0, -1.0], [0.0, 1.0, 0.0], [1.0, 0.0, 0.0])];
    for (n, a, b) in caras {
        let base = (pos.len() / 3) as u32;
        for (sa, sb) in [(-1.0f32, -1.0f32), (1.0, -1.0), (1.0, 1.0), (-1.0, 1.0)] {
            for k in 0..3 { pos.push(c[k] + (n[k] + a[k] * sa + b[k] * sb) * h[k]); nor.push(n[k]); }
            uv.extend([0.0, 0.0]);
        }
        idx.extend([base, base + 1, base + 2, base, base + 2, base + 3]);
    }
}
/// el regalo hecho en código: la caja roja y la cinta dorada en cruz con un moño (dos grupos de materiales)
fn regalo_desempacado() -> accesorio::Desempacado {
    let (mut p, mut n, mut u) = (vec![], vec![], vec![]); let (mut caja, mut cinta) = (vec![], vec![]);
    caja_geo(&mut p, &mut n, &mut u, &mut caja, [0.0, 0.2, 0.0], [0.2, 0.2, 0.2]);
    caja_geo(&mut p, &mut n, &mut u, &mut cinta, [0.0, 0.2, 0.0], [0.212, 0.212, 0.04]);
    caja_geo(&mut p, &mut n, &mut u, &mut cinta, [0.0, 0.2, 0.0], [0.04, 0.212, 0.212]);
    caja_geo(&mut p, &mut n, &mut u, &mut cinta, [-0.07, 0.46, 0.0], [0.07, 0.05, 0.035]);
    caja_geo(&mut p, &mut n, &mut u, &mut cinta, [0.07, 0.46, 0.0], [0.07, 0.05, 0.035]);
    caja_geo(&mut p, &mut n, &mut u, &mut cinta, [0.0, 0.42, 0.0], [0.04, 0.04, 0.04]);
    let nv = p.len() / 3;
    accesorio::Desempacado { pos: p, nor: n, uv: u, grupos: vec![(0, caja), (1, cinta)],
        mats: vec![MatI { c: [0.86, 0.12, 0.2, 1.0], img: -1, alfa: "op".into(), dos: false }, MatI { c: [1.0, 0.8, 0.2, 1.0], img: -1, alfa: "op".into(), dos: false }],
        imgs: vec![], huesos: json!([]), hb: vec![0; nv * 3], hw: vec![0; nv * 2] }
}
/// el ángulo más corto de a hacia b
fn dif_ang(a: f32, b: f32) -> f32 { let mut d = (b - a) % std::f32::consts::TAU; if d > std::f32::consts::PI { d -= std::f32::consts::TAU; } if d < -std::f32::consts::PI { d += std::f32::consts::TAU; } d }
/// el texto partido en renglones de hasta `ancho` px (a lo sumo 3)
pub(super) fn renglones(l: &Letras, tam: f32, txt: &str, ancho: f32) -> Vec<String> {
    let mut v: Vec<String> = vec![]; let mut cur = String::new();
    for w in txt.split_whitespace() {
        let prueba = if cur.is_empty() { w.to_string() } else { format!("{cur} {w}") };
        if !cur.is_empty() && l.ancho(tam, &prueba) > ancho { v.push(std::mem::take(&mut cur)); cur = w.to_string(); } else { cur = prueba; }
    }
    if !cur.is_empty() { v.push(cur); }
    v.truncate(3); v
}

impl Juego {
    fn jb_dir(&self) -> Option<PathBuf> { self.datos.as_ref().map(|d| d.join("jbuddys")) }
    fn jb_leer(&mut self) {
        let Some(d) = &self.datos else { return };
        let v: Value = serde_json::from_str(&std::fs::read_to_string(d.join("jbuddy.json")).unwrap_or_default()).unwrap_or(Value::Null);
        self.jb.codigo = v["codigo"].as_str().map(|s| s.chars().filter(|c| c.is_ascii_alphanumeric()).take(6).collect::<String>().to_uppercase()).unwrap_or_default();
        self.jb.regalos = v["regalos"].as_u64().unwrap_or(0) as u32;
    }
    fn jb_guardar(&self) {
        let Some(d) = &self.datos else { return }; let _ = std::fs::create_dir_all(d);
        escribir_atomico(&d.join("jbuddy.json"), json!({ "codigo": self.jb.codigo, "regalos": self.jb.regalos }).to_string().as_bytes());
    }
    /// un pedido HTTP en otro hilo; la respuesta vuelve por `jb_llego` con esa clave
    fn jb_get(&mut self, clave: String, url: String) {
        let Some(h) = self.gmod_http_bin() else { self.avisar("Sin conexión: probá de nuevo".into()); return };
        let tx = self.gmod.tx.clone();
        std::thread::spawn(move || { let r = h(&url).and_then(|(c, b)| if c == 200 { Ok(b) } else { Err(format!("HTTP {c}")) }); let _ = tx.send((clave, r)); });
    }
    /// un POST en otro hilo (con el http de la red); la respuesta vuelve por `jb_llego` con esa clave
    fn jb_post(&mut self, clave: String, url: String, cuerpo: String) {
        let Some(h) = self.soc.http.clone().or_else(|| self.en_red.puente.as_ref().and_then(|p| p.http.clone())) else { self.avisar("Sin conexión: probá de nuevo".into()); return };
        let tx = self.gmod.tx.clone();
        std::thread::spawn(move || { let r = h("POST", &url, &[("Content-Type".to_string(), "application/json".to_string())], Some(&cuerpo)).and_then(|(c, b)| if c == 200 { Ok(b.into_bytes()) } else { Err(format!("HTTP {c}")) }); let _ = tx.send((clave, r)); });
    }
    /// el ranking de la sala (los que más ganaron con su JBuddy en JXMod)
    pub(crate) fn jb_pedir_rank(&mut self) { self.jb.rank_t = 0.0; self.jb_get("jb:rank".into(), format!("{URL_JB}api/ranking")); }
    /// terminó un juego de la sala de los JBuddys: el puesto (1 = ganó) entre `n` jugadores. Con JBuddy vinculado, el servidor le
    /// da oro (3, 2 o 1 a los tres primeros si eran 2 o más; 1 al que juega solo y suma algo; hasta 20 por día) y anota la victoria
    pub(crate) fn jb_partida(&mut self, puesto: usize, n: usize, juego: usize) {
        if self.jb.codigo.is_empty() { if puesto == 1 && n >= 2 { self.avisar("¡Ganaste! Vinculá tu JBuddy (barra de abajo) y gana oro para la app".into()); } return; }
        let c = self.jb.codigo.clone();
        self.jb_post("jb:jx".into(), format!("{URL_JB}api/jx/{c}"), json!({ "p": puesto, "n": n, "j": juego }).to_string());
    }
    /// el botón «JBuddy» de la barra: pedir el código (el de ahora de entrada)
    pub(crate) fn jb_abrir_codigo(&mut self) {
        if self.jb.dueno { self.jb_dueno_abrir(); return; }
        let ini = self.jb.codigo.clone();
        let tit = if ini.is_empty() { "Código de 6 letras de tu JBuddy (en la app JBuddys: Ajustes)".to_string() }
            else { format!("{}: poné otro código para cambiarlo, o borralo para desvincularlo", if self.jb.nombre.is_empty() { "Tu JBuddy" } else { self.jb.nombre.as_str() }) };
        self.pedir_texto(Escribir::JBuddy, &tit, &ini, 20, false);
    }
    /// lo escrito: vacío lo desvincula; si no, 6 letras o números
    pub(crate) fn jb_codigo_escrito(&mut self, t: &str) {
        if Self::jb_es_dueno(t) { self.jb_dueno_activar(); return; }
        let c: String = t.trim().to_uppercase();
        if c.is_empty() { let n = if self.jb.nombre.is_empty() { "Tu JBuddy".to_string() } else { self.jb.nombre.clone() }; self.jb_quitar(); self.jb.codigo.clear(); self.jb.tentativa.clear(); self.jb.nombre.clear(); self.jb_guardar(); self.avisar(format!("{n} se desvinculó: podés poner el código de otro")); return; }
        if c.chars().count() != 6 || !c.chars().all(|x| x.is_ascii_alphanumeric()) { self.avisar("El código tiene 6 letras o números".into()); return; }
        self.jb.tentativa = c.clone(); self.jb.fijo = false; self.avisar("Buscando tu JBuddy…".into());
        self.jb_get(format!("jb:info:{c}"), format!("{URL_JB}api/codigo/{c}"));
    }
    /// sacar la mascota de ahora (su NPC y su cuerpo de objeto)
    fn jb_quitar(&mut self) {
        if let Some(id) = self.jb.npc.take() { self.npcs.quitar(id, &mut self.fis); }
        self.jb.listo = false; self.jb.activa = false; self.jb.humano = None; self.jb.trabajo_h = None; self.jb.trabajo_o = None; self.jb.partes.clear(); self.jb.pack_o = None; self.jb.puesto = false;
        self.jb.dice = None; self.jb.id.clear(); self.jb.regalo = None; self.jb.spr = None; self.jb_voz_parar();
    }
    /// lo que llegó del servidor: la info (jb:info:CÓDIGO) o un GLB (jb:glb:ARCHIVO)
    pub(crate) fn jb_llego(&mut self, c: &str, r: Result<Vec<u8>, String>) {
        if let Some(x) = c.strip_prefix("spr:") { self.spr_llego(x, r); return; }
        if c == "rank" {
            if let Some(v) = r.ok().and_then(|b| serde_json::from_slice::<Value>(&b).ok()) {
                self.jb.rank = v["top"].as_array().map(|a| a.iter().take(10).map(|x| (x["n"].as_str().unwrap_or("JBuddy").chars().take(18).collect(), x["m"].as_str().unwrap_or("").to_string(), x["nv"].as_u64().unwrap_or(1) as u32, x["v"].as_u64().unwrap_or(0) as u32, x["p"].as_u64().unwrap_or(0) as u32)).collect()).unwrap_or_default();
            }
            return;
        }
        if c == "jx" {
            match r.ok().and_then(|b| serde_json::from_slice::<Value>(&b).ok()) {
                Some(v) => {
                    let (g, hoy, tope, vict) = (v["ganado"].as_u64().unwrap_or(0) as u32, v["hoy"].as_u64().unwrap_or(0) as u32, v["tope"].as_u64().unwrap_or(20) as u32, v["vict"].as_u64().unwrap_or(0) as u32);
                    self.jb.jx = Some((hoy, tope, vict));
                    let n = if self.jb.nombre.is_empty() { "Tu JBuddy".to_string() } else { self.jb.nombre.clone() };
                    if g > 0 { self.avisar(format!("¡{n} ganó +{g} de oro! Hoy: {hoy}/{tope} · lo ves en la app JBuddys")); }
                    else if hoy >= tope { self.avisar(format!("{n} ya juntó el oro de hoy ({tope}): mañana hay más")); }
                    self.jb_pedir_rank();
                }
                None => self.avisar("Sin conexión: el oro de esta partida no se pudo guardar".into()),
            }
            return;
        }
        if let Some(cod) = c.strip_prefix("info:") {
            let nuevo = cod == self.jb.tentativa; if !nuevo && cod != self.jb.codigo { return; }
            let b = match r { Ok(b) => b, Err(e) => { self.avisar(if e == "HTTP 404" { "Ese código no existe".into() } else { "Sin conexión: probá de nuevo".into() }); if nuevo { self.jb.tentativa.clear(); } return; } };
            let Some(v) = serde_json::from_slice::<Value>(&b).ok() else { self.avisar("Sin conexión: probá de nuevo".into()); return };
            if nuevo { self.jb.codigo = cod.to_string(); self.jb.tentativa.clear(); self.jb_guardar(); }
                        let Some(act) = v["activa"].as_str() else { self.avisar("Tu JBuddy todavía no tiene mascota activa".into()); return };
            self.jb.fu = v["habilidades"]["fuerza"].as_f64().unwrap_or(0.0) as f32; self.jb.df = v["habilidades"]["defensa"].as_f64().unwrap_or(0.0) as f32;
            let (fase, nivel) = v["mascotas"].as_array().and_then(|a| a.iter().find(|x| x["id"].as_str() == Some(act))).map(|x| (x["fase"].as_u64().unwrap_or(1) as usize, x["nivel"].as_u64().unwrap_or(1) as u32)).unwrap_or((1, 1));
            if self.jb.fijo && !nuevo { return; }
            if act == self.jb.id && fase.clamp(1, 3) == self.jb.fase { if nivel > self.jb.nivel && !nuevo { self.avisar(format!("¡{} subió al nivel {nivel}!", self.jb.nombre)); } self.jb.nivel = nivel; return; }
            if es_sprite(act) { self.spr_activar(act, fase.clamp(1, 3), nivel, None); return; }
            if !CATALOGO.iter().any(|x| x.0 == act) { self.avisar("Esa mascota todavía no está en el juego".into()); return; }
            self.jb_activar(act, fase.clamp(1, 3), nivel);
        } else if let Some(f) = c.strip_prefix("rglb:") {
            // (el JBuddy de otro jugador)
            let Some(d) = self.jb_dir() else { return };
            if let Ok(b) = r { if b.len() > 1000 && b.starts_with(b"glTF") { let _ = std::fs::create_dir_all(&d); if escribir_atomico(&d.join(format!("{f}.glb")), &b) { self.jb_remoto_leer(f); } } }
        } else if let Some(f) = c.strip_prefix("glb:") {
            if f != self.jb.archivo { return; }
            let Some(d) = self.jb_dir() else { return };
            match r {
                Ok(b) if b.len() > 1000 && b.starts_with(b"glTF") => { let _ = std::fs::create_dir_all(&d); let p = d.join(format!("{f}.glb")); if escribir_atomico(&p, &b) { self.jb_cargar_glb(&p); } else { self.avisar("No se pudo guardar tu JBuddy".into()); } }
                Ok(_) => self.avisar("El modelo del JBuddy llegó roto: probá de nuevo".into()),
                Err(_) => self.avisar("Sin conexión: probá de nuevo".into()),
            }
        }
    }
    /// una mascota nueva: se queda con su info y baja su modelo si no lo tiene
    fn jb_activar(&mut self, id: &str, fase: usize, nivel: u32) {
        if es_sprite(id) { self.spr_activar(id, fase, nivel, None); return; }
        let Some(e) = CATALOGO.iter().find(|x| x.0 == id) else { return };
        self.jb_quitar();
        self.jb.id = id.into(); self.jb.nombre = e.1.into(); self.jb.nivel = nivel; self.jb.fase = fase; self.jb.tipo = e.2; self.jb.archivo = e.3[fase - 1].into();
        let Some(d) = self.jb_dir() else { return };
        let p = d.join(format!("{}.glb", self.jb.archivo));
        if std::fs::metadata(&p).map(|m| m.len() > 1000).unwrap_or(false) { self.jb_cargar_glb(&p); }
        else { let f = self.jb.archivo.clone(); self.avisar(format!("Bajando a {}…", self.jb.nombre)); self.jb_get(format!("jb:glb:{f}"), format!("{URL_JB}glb/{f}.glb")); }
    }
    /// (para las pruebas, sin red) la mascota `id` con un GLB de acá
    pub fn jb_poner_local(&mut self, glb: &Path, id: &str) {
        let Some(e) = CATALOGO.iter().find(|x| x.0 == id) else { return };
        self.jb_quitar();
        self.jb.cargado = true; self.jb.id = id.into(); self.jb.nombre = e.1.into(); self.jb.nivel = 3; self.jb.fase = 2; self.jb.tipo = e.2;
        self.jb.archivo = glb.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
        self.jb_cargar_glb(glb);
    }
    /// el GLB ya está en disco: el humanoide se importa como personaje (una vez: el índice dice cuál es su paquete) y el
    /// objeto se lee y se escala en otro hilo
    fn jb_cargar_glb(&mut self, glb: &Path) {
        let alto_obj = if self.jb.tipo == TipoJb::Cubos { 0.6f32 } else { 0.75 };
        if self.jb.tipo == TipoJb::Humanoide {
            let Some(pdir) = self.pji_dir() else { return }; let Some(d) = self.jb_dir() else { return };
            let ind: Value = serde_json::from_str(&std::fs::read_to_string(d.join("indice.json")).unwrap_or_default()).unwrap_or(Value::Null);
            if let Some(pk) = ind[&self.jb.archivo]["id"].as_str().filter(|pk| pdir.join(format!("{pk}.pk")).exists()) {
                self.jb.humano = Some(pk.to_string()); self.jb.alto = ind[&self.jb.archivo]["alto"].as_f64().unwrap_or(1.7) as f32; self.jb_lista(); return;
            }
            let r = Arc::new(Mutex::new(None)); self.jb.trabajo_h = Some(r.clone()); let ruta = glb.to_path_buf();
            std::thread::spawn(move || {
                let h = (|| -> Result<(String, f32), String> {
                    let (meta, pack) = crate::comun::gmod_juego::pj_importar::importar(&ruta)?;
                    let u = accesorio::desempacar(&pack)?; let (mut lo, mut hi) = (f32::MAX, f32::MIN);
                    for i in 0..u.pos.len() / 3 { lo = lo.min(u.pos[i * 3 + 1]); hi = hi.max(u.pos[i * 3 + 1]); }
                    let _ = std::fs::create_dir_all(&pdir);
                    if !escribir_atomico(&pdir.join(format!("{}.pk", meta.id)), &pack) { return Err("no se pudo guardar".into()); }
                    Ok((meta.id, (hi - lo).max(0.3)))
                })();
                if let Ok(mut g) = r.lock() { *g = Some(h); }
            });
        } else { self.jb_leer_objeto(glb, alto_obj); }
    }
    /// el objeto: leer, centrar y llevar a `alto` m de alto (sin pasar de 1,2 m de largo) y empacar, en otro hilo
    fn jb_leer_objeto(&mut self, glb: &Path, alto: f32) {
        let r = Arc::new(Mutex::new(None)); self.jb.trabajo_o = Some(r.clone()); let ruta = glb.to_path_buf();
        std::thread::spawn(move || {
            let h = leer_objeto(&ruta, alto);
            if let Ok(mut g) = r.lock() { *g = Some(h); }
        });
    }
    /// terminó de armarse: aparece (y avisa)
    fn jb_lista(&mut self) {
        self.jb.listo = true; self.jb.activa = true; self.jb.prox_habla = 2.0; self.jb.prox_regalo = 240.0 + self.azar() * 120.0; self.jb.puesto = false; self.jb.npc = None;
        self.avisar(format!("¡{} llegó!", self.jb.nombre));
    }
    /// el piso bajo (x, z) mirando hacia abajo desde y (el mapa y lo que hay en él, menos el NPC de la mascota)
    fn jb_suelo(&mut self, x: f32, y: f32, z: f32) -> Option<f32> {
        let mp = self.mapa.as_ref()?; let ign: Vec<u32> = self.jb.npc.and_then(|id| self.npcs.get(id)).and_then(|n| n.cuerpo).into_iter().collect();
        let h = self.fis.rayo(&mp.mundo, [x as f64, y as f64, z as f64], [0.0, -1.0, 0.0], 14.0, &ign)?; Some(y - h.t as f32)
    }
    /// dónde están los pies del jugador y para dónde mira (en xz)
    fn jb_jugador(&self) -> ([f32; 3], f32) { let j = &self.jug; ([j.pos[0], j.pos[1] - j.medio - j.radio, j.pos[2]], j.yaw) }
    /// un lugar al costado y atrás del jugador (`k`: cuánto, en metros), sobre el piso
    fn jb_lado(&mut self, atras: f32, costado: f32) -> [f32; 3] {
        let (pj, yaw) = self.jb_jugador(); let (f, r) = ([yaw.sin(), yaw.cos()], [-yaw.cos(), yaw.sin()]);
        let (x, z) = (pj[0] - f[0] * atras + r[0] * costado, pj[2] - f[1] * atras + r[1] * costado);
        let y = self.jb_suelo(x, pj[1] + 1.6, z).unwrap_or(pj[1]); [x, y, z]
    }
    /// cada cuadro: leer lo guardado, lo que se arma en otros hilos, la mascota, lo que dice y el regalo
    pub(super) fn jb_paso(&mut self, m: &mut Motor3d, dt: f32) {
        if !self.jb.cargado {
            if self.datos.is_none() { return; }
            self.jb.cargado = true; self.jb_leer(); self.jb_dueno_leer();
            if !self.jb.codigo.is_empty() { let c = self.jb.codigo.clone(); self.jb_get(format!("jb:info:{c}"), format!("{URL_JB}api/codigo/{c}")); }
        }
        // (cada minuto se vuelve a leer la cuenta: lo que subió en la app se ve acá sin volver a poner el código)
        self.jb.info_t += dt;
        if self.jb.info_t > 60.0 { self.jb.info_t = 0.0; if !self.jb.codigo.is_empty() && self.jb.tentativa.is_empty() { let c = self.jb.codigo.clone(); self.jb_get(format!("jb:info:{c}"), format!("{URL_JB}api/codigo/{c}")); } }
        // (lo que terminó de importarse o leerse)
        if let Some(r) = self.jb.trabajo_h.clone() {
            if let Some(h) = r.lock().ok().and_then(|mut g| g.take()) {
                self.jb.trabajo_h = None;
                match h {
                    Ok((id, alto)) => {
                        if let Some(d) = self.jb_dir() {
                            let mut ind: Value = serde_json::from_str(&std::fs::read_to_string(d.join("indice.json")).unwrap_or_default()).unwrap_or(Value::Null); if !ind.is_object() { ind = json!({}); }
                            ind[&self.jb.archivo] = json!({ "id": id, "alto": alto }); let _ = std::fs::create_dir_all(&d); escribir_atomico(&d.join("indice.json"), ind.to_string().as_bytes());
                        }
                        self.jb.humano = Some(id); self.jb.alto = alto; self.jb_lista();
                    }
                    Err(e) => {
                        // (sin esqueleto de persona: va como objeto)
                        eprintln!("jbuddy: no se pudo importar como personaje ({e}); va como objeto");
                        self.jb.tipo = TipoJb::Objeto;
                        if let Some(d) = self.jb_dir() { let p = d.join(format!("{}.glb", self.jb.archivo)); if p.exists() { self.jb_leer_objeto(&p, 0.75); } }
                    }
                }
            }
        }
        if let Some(r) = self.jb.trabajo_o.clone() {
            if let Some(h) = r.lock().ok().and_then(|mut g| g.take()) {
                self.jb.trabajo_o = None;
                match h {
                    Ok((pack, alto, lado)) => {
                        let partes = accesorio::desempacar(&pack).ok().and_then(|u| { self.jb.k_modelo += 1; unsafe { accesorio::armar_escena(m, &u, ID_JB - 2000 * self.jb.k_modelo, "jb") } });
                        self.jb.pack_o = Some(Arc::new(pack));
                        match partes {
                            Some(p) => { self.jb.partes = p; self.jb.alto = alto; self.jb.radio = lado * 0.75 + 0.1; self.jb_lista(); }
                            None => self.avisar("No se pudo armar tu JBuddy".into()),
                        }
                    }
                    Err(e) => { eprintln!("jbuddy: {e}"); self.avisar("No se pudo leer el modelo de tu JBuddy".into()); }
                }
            }
        }
        // (un mapa nuevo vació la placa: el objeto se vuelve a armar con lo que ya estaba bajado)
        self.spr_paso(m, self.jb.rearmar);
        if self.jb.rearmar { self.jb.rearmar = false;
            if self.jb.humano.is_none() { if let Some(pack) = self.jb.pack_o.clone() {
                if let Some(p) = accesorio::desempacar(&pack).ok().and_then(|u| { self.jb.k_modelo += 1; unsafe { accesorio::armar_escena(m, &u, ID_JB - 2000 * self.jb.k_modelo, "jb") } }) { self.jb.partes = p; } } } }
        self.jb_remotos_paso(m, dt);
        if !self.jb.activa { return; }
        // (en un duelo PvP, nada; sin mapa, tampoco)
        if self.en_pvp() || self.pvp.on || self.jbp_activa() { if let Some(id) = self.jb.npc.take() { self.npcs.quitar(id, &mut self.fis); } self.jb.puesto = false; return; }
        let Some(nombre) = self.mapa.as_ref().map(|mp| mp.nombre.clone()) else { return };
        let dt = dt.clamp(0.0, 0.05); self.jb.t += dt;
        if nombre != self.jb.mapa { self.jb.mapa = nombre; self.jb.puesto = false; self.jb.npc = None; self.jb.regalo = None; self.jb.lejos = false; self.jb.prox_habla = self.jb.prox_habla.min(2.5); }
        if self.jb.humano.is_some() { self.jb_paso_humano(m, dt); } else { self.jb_paso_objeto(dt); }
        if self.jb.spr.is_some() { self.spr_anim_paso(dt); }
        self.jb_paso_habla(dt); self.jb_paso_regalo(m, dt); self.jb_paso_menu(dt);
    }
    /// el menú circular: cerca (a menos de 2,6 m) aparece el botón sobre el JBuddy y levanta los brazos; Rezona
    fn jb_paso_menu(&mut self, dt: f32) {
        if !self.jb.callado_leido { self.jb.callado_leido = true; self.jb.callado = self.datos.as_ref().is_some_and(|d| d.join("jb_callado").exists()); }
        let (pj, _) = self.jb_jugador();
        let p = match self.jb.npc.and_then(|id| self.npcs.get(id)) { Some(n) => n.piso(), None => self.jb.pos };
        let d = ((p[0] - pj[0]).powi(2) + (p[2] - pj[2]).powi(2)).sqrt();
        let visible = self.jb.puesto || self.jb.npc.is_some();
        let cerca = visible && d < 2.6 && (p[1] - pj[1]).abs() < 2.0;
        if !cerca { self.jb.menu = false; }
        let k = 1.0 - (-6.0 * dt).exp();
        self.jb.cerca_k += ((if cerca { 1.0 } else { 0.0 }) - self.jb.cerca_k) * k;
        self.jb.menu_k += ((if self.jb.menu { 1.0 } else { 0.0 }) - self.jb.menu_k) * (1.0 - (-12.0 * dt).exp());
        self.jb.cari_t = (self.jb.cari_t - dt).max(0.0);
        if self.jb.rezona_t > 0.0 { let antes = self.jb.rezona_t; self.jb.rezona_t -= dt; if antes > 1.0 && self.jb.rezona_t <= 1.0 { if let Some(f) = &self.soc.abrir { f("https://rezona.ai"); } } }
    }
    /// (después de animar a los NPC) mi JBuddy humanoide: los brazos arriba al acercarme (saluda)
    pub(super) fn jb_posar(jb: &Jb, npcs: &mut npc::Npcs) {
        let Some(id) = jb.npc else { return }; let Some(n) = npcs.get_mut(id) else { return }; if !n.animado() { return; }
        use super::jbpelea::{posar_jb, PoseJb};
        let t = jb.t;
        let k = jb.cerca_k; if k < 0.02 { return; }
        // (contento de verte: los dos brazos arriba, saludando)
        let w = (t * 7.0).sin() * 0.28;
        let pz = PoseJb { md: ([0.35 + w, 1.0, 0.2], 0.97, k), mi: ([0.35 - w, 1.0, 0.2], 0.97, k), pecho: -0.15 * k, ..Default::default() };
        posar_jb(&mut n.pj, &pz);
    }
    /// el botón sobre el JBuddy y el menú circular: centro y radio en la pantalla (None: no se muestra)
    fn jb_geo_menu(&self, wf: f32, hf: f32) -> Option<([f32; 2], f32)> {
        if !self.jb.activa || self.en_pvp() || self.pvp.on || self.jbp_activa() || self.aj.sin_ui { return None; }
        if self.jb.cerca_k < 0.05 && !self.jb.menu { return None; }
        let r = hf * 0.05;
        let p = match self.jb.npc.and_then(|id| self.npcs.get(id)) { Some(n) => n.piso(), None => self.jb.pos };
        let al = if self.jb.humano.is_some() { 1.0 } else { self.jb.alto * 0.6 };
        let (x, y, _) = self.jb_a_pantalla([p[0], p[1] + al, p[2]], wf, hf)?;
        Some(([x.clamp(r * 3.5, wf - r * 3.5), y.clamp(r * 3.5, hf - r * 3.5)], r))
    }
    /// las 3 opciones del menú: (texto, ángulo)
    fn jb_opciones(&self) -> [(&'static str, f32); 3] {
        { use std::f32::consts::PI; [("Cariño", -PI / 2.0), (if self.jb.callado { "Que hable" } else { "Callarlo" }, PI / 6.0), ("Cuidarlo", PI * 5.0 / 6.0)] }
    }
    pub(super) fn jb_hud_menu(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        let Some((c, r)) = self.jb_geo_menu(wf, hf) else { return };
        let a = self.jb.cerca_k.min(1.0);
        let late = 1.0 + 0.06 * (self.jb.t * 4.0).sin();
        // (el botón del centro: rosa, con brillo arriba, «Tocá» o la cruz para cerrar)
        // (skill «disenador-ui»: el disco del acento rosa con borde y filo, y las opciones como botones del kit)
        use adornos::kit;
        let rr = r * late; l.disco(u, c[0], c[1] + 3.0, rr, [0.0, 0.0, 0.0, 0.25 * a]); l.disco(u, c[0], c[1], rr + 1.5, kit::c([0.55, 0.16, 0.36], a));
        l.disco(u, c[0], c[1], rr, kit::c(kit::ROSA, 0.97 * a)); l.anillo(u, c[0], c[1], rr * 0.86, [1.0, 1.0, 1.0, 0.22 * a]);
        let s = if self.jb.menu { "X" } else { "Tocá" }; let t = r * if self.jb.menu { 0.9 } else { 0.55 }; let w = l.ancho(t, s); sombra(l, u, c[0] - w / 2.0, c[1] - t * 0.55, t, [1.0, 1.0, 1.0, a], s);
        let m = self.jb.menu_k; if m < 0.02 { return; }
        for (ki, (s, ang)) in self.jb_opciones().into_iter().enumerate() {
            let d = r * 2.6 * (0.6 + 0.4 * m); let (x, y) = (c[0] + ang.cos() * d, c[1] + ang.sin() * d);
            let t = r * 0.5; let w = l.ancho(t, s) + r * 1.1; let h = r * 1.1;
            kit::boton_vivo(l, u, [x - w / 2.0, y - h / 2.0, w, h], s, kit::Estilo::Secundario, m, self.jb.t, ki);
        }
    }
    /// tocar el botón o una opción
    pub(super) fn jb_toque(&mut self, x: f32, y: f32, wf: f32, hf: f32) -> bool {
        let Some((c, r)) = self.jb_geo_menu(wf, hf) else { return false };
        if ((x - c[0]).powi(2) + (y - c[1]).powi(2)).sqrt() < r * 1.25 { self.jb.menu = !self.jb.menu; self.son_nav("clic", Some("clic")); return true; }
        if !self.jb.menu { return false; }
        for (k, (_, ang)) in self.jb_opciones().into_iter().enumerate() {
            let d = r * 2.6; let (bx, by) = (c[0] + ang.cos() * d, c[1] + ang.sin() * d);
            if (x - bx).abs() < r * 2.2 && (y - by).abs() < r * 0.7 {
                self.son_nav("clic", Some("clic"));
                match k {
                    0 => { self.jb.cari_t = 2.5; let l = ["¡Te quiero mucho!", "¡Qué lindo mimo!", "Jiji, me hacés cosquillas", "¡Gracias por cuidarme!", "¡Sos mi persona favorita!"]; let i = (self.azar() * l.len() as f32) as usize % l.len(); self.jb_decir(l[i]); }
                    1 => { self.jb.callado = !self.jb.callado; if let Some(d) = &self.datos { if self.jb.callado { let _ = std::fs::write(d.join("jb_callado"), "1"); } else { let _ = std::fs::remove_file(d.join("jb_callado")); } }
                        if self.jb.callado { self.jb.dice = None; self.jb_voz_parar(); self.avisar(format!("{} no va a hablar", self.jb.nombre)); } else { self.jb_decir("¡Ya puedo hablar de nuevo!"); } }
                    _ => { self.jb.menu = false; self.jb.rezona_t = 2.2; self.avisar(format!("Te llevamos a JBuddys en Rezona para cuidar a {}", self.jb.nombre)); }
                }
                return true;
            }
        }
        false
    }
    /// el humanoide: si falta su NPC (cambió el mapa) se lo pone al lado; si se fue lejos o se cayó, vuelve al lado
    fn jb_paso_humano(&mut self, m: &mut Motor3d, dt: f32) {
        let (pj, _) = self.jb_jugador();
        if let Some(id) = self.jb.npc { if self.npcs.get(id).is_none() { self.jb.npc = None; } }
        let Some(id) = self.jb.npc else {
            self.jb.reint -= dt; if self.jb.reint > 0.0 { return; } self.jb.reint = 1.5;
            let (p, yaw) = (self.jb_lado(1.0, 1.1), self.jug.yaw + std::f32::consts::PI);
            self.jb_spawn_humano(m, p, yaw); return;
        };
        let Some(n) = self.npcs.get(id) else { return };
        let (pos, d) = (n.piso(), ((n.pos()[0] - pj[0]).powi(2) + (n.pos()[2] - pj[2]).powi(2)).sqrt());
        let cayo = pos[1] < pj[1] - 30.0 || self.mapa.as_ref().map(|mp| pos[1] < mp.mundo.lo[1] - 20.0).unwrap_or(false);
        self.jb.pos = pos;
        let trans = self.jbs_transformado();
        if trans != self.jb.npc_fantasma { self.jb.npc_fantasma = trans;
            if let Some(b) = self.npcs.get(id).and_then(|n| n.cuerpo).and_then(|c| self.fis.cuerpo_mut(c)) { b.sin_fisica = trans; b.no_rayo = trans; } }
        if trans { self.jb_teletransportar(id, pj); self.jb.pos = pj; return; }
        if d > 25.0 || cayo { let p = self.jb_lado(1.0, 1.1); self.jb_teletransportar(id, p); self.jb.pos = p; }
        let d = if d > 25.0 { 1.4 } else { d };
        self.jb_lejania(d);
    }
    fn jb_teletransportar(&mut self, id: u32, p: [f32; 3]) {
        let Some(n) = self.npcs.get_mut(id) else { return };
        n.cap.pos = [p[0] as f64, p[1] as f64 + 0.96, p[2] as f64]; n.cap.vel = [0.0; 3];
        let c = n.cuerpo; let q = n.cap.pos; if let Some(c) = c { self.fis.poner(c, q, [0.0, 0.0, 0.0, 1.0]); }
    }
    fn jb_spawn_humano(&mut self, m: &mut Motor3d, p: [f32; 3], yaw: f32) {
        let Some(pk) = self.jb.humano.clone() else { return };
        let Some(paq) = self.paq.as_mut() else { return };
        let Ok((mut c, e)) = self.npc_skins.pedir(paq, "Hero", &mut self.pj_cargados) else { return };
        if let Some(e) = e { if unsafe { m.cargar(&e) }.is_err() { return; } }
        c.pj.skin = Self::pji_skin(&pk);
        let act = npc::Actitud { modo: npc::Modo::Seguir, vel: 4.0, obj: npc::Obj::Yo, dist: 1.6, hostil: false, vida: 1e6, ..Default::default() };
        // (nunca va a la pila de deshacer)
        if let Some(id) = self.npcs.crear(c, p, yaw, Some(act), &mut self.fis) { self.jb.npc = Some(id); self.jb.pos = p; }
    }
    /// a cuánto está del jugador: volver de lejos (más de 10 m) lo hace hablar
    fn jb_lejania(&mut self, d: f32) {
        if d > 10.0 { self.jb.lejos = true; } else if self.jb.lejos && d < 4.0 { self.jb.lejos = false; self.jb.prox_habla = self.jb.prox_habla.min(0.4); }
    }
    /// el objeto: lo sigue con aceleración suave, pegado al piso, mirando para donde va; saltitos, aplastarse al caer y balanceo
    fn jb_paso_objeto(&mut self, dt: f32) {
        if self.jb.cam_prueba.is_some() && self.jb.spr.is_some() { return; }
        use std::f32::consts::{PI, TAU};
        let (pj, yaw) = self.jb_jugador(); let (f, r) = ([yaw.sin(), yaw.cos()], [-yaw.cos(), yaw.sin()]);
        if !self.jb.puesto {
            let p = self.jb_lado(1.0, 1.1); self.jb.pos = p; self.jb.vel = [0.0; 3]; self.jb.yaw = yaw + PI; self.jb.puesto = true; self.jb.fase_salto = 0.0;
        }
        let pos = self.jb.pos; let (dj, cayo) = (((pj[0] - pos[0]).powi(2) + (pj[2] - pos[2]).powi(2)).sqrt(), pos[1] < pj[1] - 30.0);
        if dj > 25.0 || cayo { let p = self.jb_lado(1.0, 1.1); self.jb.pos = p; self.jb.vel = [0.0; 3]; }
        // (hacia atrás y a la derecha, a 1,4 m)
        let obj = [pj[0] - f[0] * 0.95 + r[0] * 1.0, pj[2] - f[1] * 0.95 + r[1] * 1.0];
        let (dx, dz) = (obj[0] - self.jb.pos[0], obj[1] - self.jb.pos[2]); let d = (dx * dx + dz * dz).sqrt().max(1e-4);
        let quiere = if d > 0.3 { ((d - 0.3) * 3.2).min(6.0) } else { 0.0 };
        let k = 1.0 - (-8.0 * dt).exp();
        let trans = self.jbs_transformado();
        if trans { self.jb.vel[0] = self.jug.vel[0]; self.jb.vel[2] = self.jug.vel[2]; self.jb.pos[0] = pj[0]; self.jb.pos[2] = pj[2]; }
        else { self.jb.vel[0] += (dx / d * quiere - self.jb.vel[0]) * k; self.jb.vel[2] += (dz / d * quiere - self.jb.vel[2]) * k;
        self.jb.pos[0] += self.jb.vel[0] * dt; self.jb.pos[2] += self.jb.vel[2] * dt; }
        let v = (self.jb.vel[0].powi(2) + self.jb.vel[2].powi(2)).sqrt();
        // (el piso: sube y baja suave; si no hay, se queda en el último)
        let p = self.jb.pos; if let Some(gy) = self.jb_suelo(p[0], p[1] + 1.4, p[2]) { self.jb.pos[1] += (gy - p[1]) * (1.0 - (-18.0 * dt).exp()); }
        // (los saltitos: más altos y más seguidos cuanto más rápido; al caer se aplasta)
        let antes = self.jb.fase_salto;
        if v > 0.6 || (antes.fract() > 0.02) { self.jb.fase_salto += dt * (2.2 + v * 0.5); if v <= 0.6 && self.jb.fase_salto.floor() > antes.floor() { self.jb.fase_salto = self.jb.fase_salto.floor(); } }
        if self.jb.fase_salto.floor() > antes.floor() { self.jb.aplast = 1.0; }
        self.jb.aplast *= (-11.0 * dt).exp();
        let fr = self.jb.fase_salto.fract(); let amp = 0.06 + 0.045 * v.min(6.0); let hop = amp * 4.0 * fr * (1.0 - fr);
        let t = self.jb.t; let quieto = v < 0.3 && fr < 0.02;
        let (bob, resp, roll, vaiven) = if quieto { (0.015 * (t * 2.4).sin(), 0.02 * (t * 2.4).sin(), 0.05 * (t * 1.7).sin(), 0.08 * (t * 0.9).sin()) } else { (0.0, 0.0, 0.03 * (t * 7.0).sin() * (v / 6.0), 0.0) };
        // (para dónde mira: para donde va; quieto, al jugador)
        let objetivo = if trans { self.jug.yaw } else if v > 0.4 { self.jb.vel[0].atan2(self.jb.vel[2]) } else { (pj[0] - self.jb.pos[0]).atan2(pj[2] - self.jb.pos[2]) };
        self.jb.yaw += dif_ang(self.jb.yaw, objetivo + vaiven) * (1.0 - (-8.0 * dt).exp());
        // (la alegría al hablar: un salto; el OIIA gira rápido mientras habla)
        let habla = self.jb.dice.is_some();
        if self.jb.salto_t > 0.0 { self.jb.salto_t -= dt; }
        let sj = if self.jb.salto_t > 0.0 { 0.35 * (PI * (0.6 - self.jb.salto_t) / 0.6).sin() } else { 0.0 };
        if habla && self.jb.id == "gato_oiia" { self.jb.giro += 16.0 * dt; } else { let g = self.jb.giro % TAU; let g = if g > PI { g - TAU } else { g }; self.jb.giro = g * (-6.0 * dt).exp(); }
        let estira = (1.0 - 2.0 * fr) * 0.12 * (v / 6.0).min(1.0);
        let sy = 1.0 + estira - 0.22 * self.jb.aplast + resp; let sx = 1.0 - estira * 0.5 + 0.12 * self.jb.aplast - resp * 0.5;
        let a = self.jb.yaw + GIRO_MODELO + self.jb.giro;
        let (qy, qz) = ([0.0, (a / 2.0).sin(), 0.0, (a / 2.0).cos()], [0.0, 0.0, (roll / 2.0).sin(), (roll / 2.0).cos()]);
        let q = jugabilidad::qmul(qy, qz);
        let c = [self.jb.pos[0], self.jb.pos[1] + hop + sj + bob + self.jb.alto * 0.5 * sy, self.jb.pos[2]];
        self.jb.mm = mapa::trs(c, q, [sx, sy, sx]);
        self.jb_lejania(dj);
    }
    /// habla cada 15 a 30 s (y al llegar o al volver de lejos); el globo dura 4 s
    fn jb_paso_habla(&mut self, dt: f32) {
        // (la voz propia de todas sus frases, una vez por JBuddy: así casi siempre habla con su voz desde la primera vez)
        if self.aj.voz_jb && !self.jb.id.is_empty() && self.jb.voz_pre != self.jb.id {
            self.jb.voz_pre = self.jb.id.clone(); let mut l: Vec<String> = frases(&self.jb.id).iter().map(|x| x.to_string()).collect();
            l.extend(GENERICAS.iter().map(|x| x.to_string())); self.jb_voz_pedir(l);
        }
        if let Some((_, t)) = self.jb.dice.as_mut() { *t += dt; }
        if self.jb.dice.as_ref().map(|d| d.1 > 4.0).unwrap_or(false) { self.jb.dice = None; }
        self.jb.prox_habla -= dt;
        if self.jb.prox_habla > 0.0 || self.jb.dice.is_some() || self.jb.callado { return; }
        self.jb.prox_habla = 15.0 + self.azar() * 15.0;
        let esp = frases(&self.jb.id); let n = esp.len() + GENERICAS.len();
        let mut k = (self.azar() * n as f32) as usize % n; if k == self.jb.ult { k = (k + 1) % n; } self.jb.ult = k;
        let t = if k < esp.len() { esp[k] } else { GENERICAS[k - esp.len()] };
        self.jb_decir(t);
    }
    /// la voz del JBuddy diciendo `t` (si el ajuste «Voz del JBuddy» está prendido y el juego no está en silencio): su voz
    /// propia, la misma de la app JBuddys; si esa frase todavía no llegó, se pide y por esta vez balbucea. Nunca la voz del
    /// sistema. Lo anterior se corta. Nunca frena el juego.
    fn jb_voz(&mut self, t: &str) {
        let vol = (self.aj.volumen() * 0.9).clamp(0.0, 1.0);
        if !self.aj.voz_jb || vol <= 0.0 { self.jb_voz_parar(); return; }
        if let Some(h) = self.jb.tts.as_ref() { (h.parar)(); }
        if let Some(v) = self.jb_voz_lista(t) { self.sonido.tocar_muestras(&v.0, v.1, vol); return; }
        self.jb_voz_pedir(vec![t.to_string()]);
        let p = jb_voz::perfil(&self.jb.id, self.jb.fase);
        const HZ: u32 = 22050;
        let b = jb_voz::balbuceo(t, &p, HZ); self.sonido.tocar_muestras(&b, HZ, vol * 0.8);
    }
    /// la voz propia de esta frase, si ya llegó (antes se guarda lo que dejó el hilo; lo que falló se puede volver a pedir)
    fn jb_voz_lista(&mut self, t: &str) -> Option<Arc<(Vec<f32>, u32)>> {
        let llegadas: Vec<_> = self.jb.voz_buzon.lock().map(|mut b| b.drain(..).collect()).unwrap_or_default();
        for (k, v) in llegadas { match v { Some(v) => { self.jb.voces.insert(k, Arc::new(v)); } None => { self.jb.voz_pedidas.remove(&k); } } }
        self.jb.voces.get(&format!("{}|{}", self.jb.id, t)).cloned()
    }
    /// pide al servidor la voz propia de estas frases, de a una en otro hilo (las que ya están o se están pidiendo no se repiten);
    /// sólo la propia (`solo=propia`): si el servidor no la puede hacer, contesta error y queda el balbuceo, no una voz genérica
    fn jb_voz_pedir(&mut self, frases: Vec<String>) {
        let id = self.jb.id.clone(); if id.is_empty() { return; }
        let l: Vec<(String, String)> = frases.into_iter().map(|t| (format!("{id}|{t}"), t)).filter(|(k, _)| !self.jb.voces.contains_key(k) && !self.jb.voz_pedidas.contains(k)).collect();
        if l.is_empty() { return; }
        let Some(h) = self.gmod_http_bin() else { return };
        for (k, _) in &l { self.jb.voz_pedidas.insert(k.clone()); }
        let buzon = self.jb.voz_buzon.clone(); let tono = jb_voz::tono_propio(&id);
        std::thread::spawn(move || {
            for (k, t) in l {
                let url = format!("{URL_JB}api/voz?solo=propia&m={}&t={}", jb_voz::url_cod(&id), jb_voz::url_cod(&t));
                let r = h(&url).ok().filter(|(c, _)| *c == 200).and_then(|(_, b)| jb_voz::leer_wav(&b)).map(|(v, hz)| (v, (hz as f32 * tono).round() as u32));
                if let Ok(mut b) = buzon.lock() { b.push((k, r)); }
            }
        });
    }
    /// un mapa nuevo vació la placa y los NPC: el JBuddy (su objeto o su NPC), su regalo y los de los demás se vuelven a armar
    pub(super) fn jb_mapa_vaciado(&mut self) {
        self.jb.rearmar = true; self.jb.partes.clear(); self.jb.r_listo = false; self.jb.partes_r.clear(); self.jb.rem_mod.clear();
        self.jb.npc = None; self.jb.puesto = false; self.jb.mapa.clear();
    }
    /// calla la voz (el ajuste apagado, la mascota que se va)
    fn jb_voz_parar(&mut self) { if let Some(h) = self.jb.tts.as_ref() { (h.parar)(); } self.sonido.parar_muestras(); }
    /// el globo con `t`, y un saltito de alegría
    pub fn jb_decir(&mut self, t: &str) {
        self.jb.dice = Some((t.to_string(), 0.0)); self.jb.salto_t = 0.6;
        self.jb_voz(t);
        if let Some(n) = self.jb.npc.and_then(|id| self.npcs.get_mut(id)) { if n.cap.suelo { n.cap.vel[1] = 4.0; } }
    }
    /// cada 4 a 6 minutos con la mascota: trae un regalo y lo deja al lado del jugador; al acercarse se abre
    fn jb_paso_regalo(&mut self, m: &mut Motor3d, dt: f32) {
        use std::f32::consts::TAU;
        if !self.jb.r_listo {
            self.jb.r_listo = true; let u = regalo_desempacado();
            if let Some(p) = unsafe { accesorio::armar_escena(m, &u, ID_REGALO, "jbr") } { self.jb.partes_r = p; }
        }
        if self.jb.regalo.is_none() {
            self.jb.prox_regalo -= dt;
            if self.jb.prox_regalo <= 0.0 { self.jb_regalo_ya(); }
            return;
        }
        let (pj, _) = self.jb_jugador();
        let Some((p, t)) = self.jb.regalo.as_mut() else { return }; *t += dt; let (p, t) = (*p, *t);
        // (rebota y gira; al aparecer crece con un rebote)
        let ap = (t / 0.35).min(1.0); let esc = (if ap < 1.0 { 1.0 + (ap * std::f32::consts::PI).sin() * 0.25 } else { 1.0 }) * ap.max(0.05);
        let rebote = 0.22 * (t * 3.2).sin().abs();
        let a = t * 1.8; let q = [0.0, (a / 2.0).sin(), 0.0, (a / 2.0).cos()];
        self.jb.rmm = mapa::trs([p[0], p[1] + rebote, p[2]], q, [esc; 3]);
        if ((pj[0] - p[0]).powi(2) + (pj[2] - p[2]).powi(2)).sqrt() < 1.2 && (pj[1] - p[1]).abs() < 2.5 {
            let nom = PREMIOS[(self.azar() * PREMIOS.len() as f32) as usize % PREMIOS.len()];
            self.jb.regalo = None; self.jb.regalos += 1; self.jb_guardar();
            let n = self.jb.nombre.clone(); self.avisar(format!("¡{n} te regaló {nom}!"));
            let cols = [[1.0, 0.3, 0.35, 1.0], [1.0, 0.85, 0.25, 1.0], [0.35, 0.8, 1.0, 1.0], [0.5, 1.0, 0.5, 1.0], [0.9, 0.5, 1.0, 1.0]];
            for k in 0..48 {
                let (an, vh) = (self.azar() * TAU, 1.2 + self.azar() * 2.6); let v = [an.cos() * vh, 3.5 + self.azar() * 3.0, an.sin() * vh];
                let (vida, tam) = (1.4 + self.azar() * 0.8, 0.06 + self.azar() * 0.05);
                if let Some(q) = self.ef.particula([p[0], p[1] + 0.35, p[2]], v, vida, tam, cols[k % 5], TipoEf::Chispa, 0.0) { q.grav = 1.4; q.fr = 0.4; }
            }
            self.jb_decir("¡Sorpresa!");
        }
    }
    /// (también para las pruebas) deja ya un regalo al frente del jugador
    pub fn jb_regalo_ya(&mut self) {
        let (pj, yaw) = self.jb_jugador(); let (x, z) = (pj[0] + yaw.sin() * 2.2, pj[2] + yaw.cos() * 2.2);
        let y = self.jb_suelo(x, pj[1] + 1.6, z).unwrap_or(pj[1]);
        self.jb.regalo = Some(([x, y, z], 0.0)); self.jb.prox_regalo = 240.0 + self.azar() * 120.0;
        self.jb_decir("¡Te traje un regalo!");
    }
    /// (para las pruebas) cómo está: lista, tipo, dónde (los pies) y a qué distancia del jugador
    pub fn jb_estado(&self) -> String {
        let (pj, _) = self.jb_jugador(); let p = self.jb.pos; let d = ((p[0] - pj[0]).powi(2) + (p[2] - pj[2]).powi(2)).sqrt();
        format!("{} listo={} activa={} tipo={:?} pies=({:.2},{:.2},{:.2}) dist={:.2} alto={:.2} npc={:?} regalo={}", self.jb.nombre, self.jb.listo, self.jb.activa, self.jb.tipo, p[0], p[1], p[2], d, self.jb.alto, self.jb.npc, self.jb.regalo.is_some())
    }
    /// (para las pruebas) ¿ya está lista y puesta? y el piso medido bajo la mascota (para ver que no flote ni se hunda)
    pub fn jb_piso_medido(&mut self) -> Option<(f32, f32)> {
        if !self.jb.activa { return None; }
        let p = self.jb.pos; let g = self.jb_suelo(p[0], p[1] + 1.0, p[2])?; Some((p[1], g))
    }
    pub fn jb_puesta(&self) -> bool { self.jb.activa && (self.jb.puesto || self.jb.npc.is_some()) }
    /// (Server 3) lo que mando de mi JBuddy para que los demás lo vean: su archivo y su alto
    /// (para la pelea por turnos) mi JBuddy: id del catálogo, nombre, fase (0 a 2), nivel, archivo y alto; None si no hay uno listo
    pub(crate) fn jb_para_pelea(&self) -> Option<(String, String, usize, u32, String, f32)> {
        if !self.jb.activa || !self.jb.listo || self.jb.archivo.is_empty() { return None; }
        let alto = match self.jb.tipo { TipoJb::Cubos => 0.6, TipoJb::Objeto => 0.75, TipoJb::Humanoide => self.jb.alto.clamp(0.5, 2.0) };
        Some((self.jb.id.clone(), self.jb.nombre.clone(), self.jb.fase.saturating_sub(1).min(2), self.jb.nivel, self.jb.archivo.clone(), alto))
    }
    /// (para la pelea) pedir el modelo de un archivo del catálogo como objeto (se baja si falta) y, si ya está, sus partes,
    /// su radio y su alto
    pub(crate) fn jb_modelo_pelea(&mut self, archivo: &str, alto: f32) -> Option<(Vec<(i64, u32, u32, i64)>, f32, f32)> {
        if !CATALOGO.iter().any(|c| c.3.contains(&archivo)) { return None; }
        if let Some(m) = self.jb.rem_mod.get(archivo) { return Some(m.clone()); }
        if !self.jb.rem_alto.contains_key(archivo) { self.jb.rem_alto.insert(archivo.to_string(), alto.clamp(0.4, 2.0)); self.jb_remoto_leer(archivo); }
        None
    }
    /// el paquete del personaje importado de un humanoide del catálogo (el cuerpo con esqueleto para pelear): el mío ya lo
    /// tiene; los demás se importan del GLB bajado, en otro hilo y una vez (queda anotado en indice.json)
    pub(crate) fn jb_pk_fallo(&self, archivo: &str) -> bool { self.jb.pk_falla.contains(archivo) }
    pub(crate) fn jb_pk_pelea(&mut self, archivo: &str) -> Option<(String, f32)> {
        if self.jb.archivo == archivo { if let Some(h) = &self.jb.humano { return Some((h.clone(), self.jb.alto.max(0.3))); } }
        let (pdir, d) = (self.pji_dir()?, self.jb_dir()?);
        let leer = |d: &Path| -> Value { serde_json::from_str(&std::fs::read_to_string(d.join("indice.json")).unwrap_or_default()).unwrap_or(Value::Null) };
        let ind = leer(&d);
        if let Some(pk) = ind[archivo]["id"].as_str().filter(|pk| pdir.join(format!("{pk}.pk")).exists()) { return Some((pk.to_string(), ind[archivo]["alto"].as_f64().unwrap_or(1.7).max(0.3) as f32)); }
        if let Some(r) = self.jb.pk_trab.get(archivo).cloned() {
            let h = r.lock().ok().and_then(|mut g| g.take())?; self.jb.pk_trab.remove(archivo);
            match h {
                Ok((id, alto)) => { let mut ind = leer(&d); if !ind.is_object() { ind = json!({}); } ind[archivo] = json!({ "id": id, "alto": alto }); escribir_atomico(&d.join("indice.json"), ind.to_string().as_bytes()); return Some((id, alto)); }
                Err(_) => { self.jb.pk_falla.insert(archivo.to_string()); return None; }
            }
        }
        if self.jb.pk_falla.contains(archivo) { return None; }
        let glb = d.join(format!("{archivo}.glb")); if !std::fs::metadata(&glb).map(|m| m.len() > 1000).unwrap_or(false) { return None; }
        let r = Arc::new(Mutex::new(None)); self.jb.pk_trab.insert(archivo.to_string(), r.clone());
        std::thread::spawn(move || {
            let h = (|| -> Result<(String, f32), String> {
                let (meta, pack) = crate::comun::gmod_juego::pj_importar::importar(&glb)?;
                let u = accesorio::desempacar(&pack)?; let (mut lo, mut hi) = (f32::MAX, f32::MIN);
                for i in 0..u.pos.len() / 3 { lo = lo.min(u.pos[i * 3 + 1]); hi = hi.max(u.pos[i * 3 + 1]); }
                let _ = std::fs::create_dir_all(&pdir);
                if !escribir_atomico(&pdir.join(format!("{}.pk", meta.id)), &pack) { return Err("no se pudo guardar".into()); }
                Ok((meta.id, (hi - lo).max(0.3)))
            })();
            if let Ok(mut g) = r.lock() { *g = Some(h); }
        });
        None
    }
    /// (pruebas) poner como mío un JBuddy del catálogo sin código: id y fase (0 a 2)
    /// (pruebas) dónde está la mascota y cuántas partes tiene armadas en la placa
    /// (pruebas) abrir el menú circular
    pub fn jb_prueba_menu(&mut self, abrir: bool) { self.jb.menu = abrir; }
    pub fn jb_estado_prueba(&self) -> ([f32; 3], usize) { (self.jb.pos, self.jb.partes.len()) }
    /// (pruebas) un JBuddy de láminas leyendo sus archivos de una carpeta (sin red); `forzar`: animación y cuadro fijos
    pub fn jb_poner_sprite(&mut self, id: &str, dir: &Path) { self.spr_activar(id, 2, 10, Some(dir.to_path_buf())); }
    pub fn jb_sprite_forzar(&mut self, a: Option<String>, f: usize) { if let Some(s) = self.jb.spr.as_mut() { s.forzar = Some((a, f)); } }
    pub fn jb_sprite_listo(&self, a: &str) -> bool { self.jb.spr.as_ref().is_some_and(|s| s.listo_pag(a)) }
    pub fn jb_cam_prueba(&mut self, c: Option<([f32; 3], [f32; 3])>) { self.jb.cam_prueba = c; }
    pub fn jb_pos_prueba(&mut self, p: [f32; 3], yaw: f32) { self.jb.pos = p; self.jb.yaw = yaw; self.jb.vel = [0.0; 3]; self.jb.puesto = true; }
    pub fn jb_poner_prueba(&mut self, id: &str, fase: usize) {
        let Some(c) = CATALOGO.iter().find(|c| c.0 == id) else { return };
        self.jb.id = c.0.into(); self.jb.nombre = c.1.into(); self.jb.tipo = c.2; self.jb.fase = fase.min(2) + 1; self.jb.nivel = 5 + 5 * fase as u32;
        self.jb.archivo = c.3[fase.min(2)].into(); self.jb.alto = 1.0; self.jb.listo = true; self.jb.activa = true;
    }
    /// ¿mi JBuddy anda conmigo y se ve? (para mandarlo en el estado)
    pub(crate) fn jb_sigue_visible(&self) -> bool { self.jb.activa && self.jb.listo && !self.en_pvp() && !self.pvp.on && !self.jbp_activa() }
    pub(crate) fn jb_info_red(&self) -> Option<Value> {
        if !self.jb.listo || self.jb.archivo.is_empty() { return None; }
        let alto = match self.jb.tipo { TipoJb::Cubos => 0.6, TipoJb::Objeto => 0.75, TipoJb::Humanoide => self.jb.alto.clamp(0.5, 2.0) };
        Some(json!({"a": self.jb.archivo, "al": alto}))
    }
    /// llegó el JBuddy de otro: sólo archivos del catálogo; se baja y se lee una vez por archivo
    pub(crate) fn jb_remoto(&mut self, de: &str, d: &Value) {
        let Some(a) = d["a"].as_str().filter(|a| CATALOGO.iter().any(|c| c.3.contains(a))) else { return };
        if de == self.en_red.red.id { return; }
        let r = self.jb.rem.entry(de.to_string()).or_default(); if r.archivo == a { return; } r.archivo = a.to_string(); r.ver = false;
        if !self.jb.rem_alto.contains_key(a) { self.jb.rem_alto.insert(a.to_string(), d["al"].as_f64().unwrap_or(0.75).clamp(0.4, 2.0) as f32); self.jb_remoto_leer(a); }
    }
    /// leer el modelo de otro (en otro hilo) o bajarlo si no está
    fn jb_remoto_leer(&mut self, a: &str) {
        let Some(d) = self.jb_dir() else { return }; let p = d.join(format!("{a}.glb"));
        if std::fs::metadata(&p).map(|m| m.len() > 1000).unwrap_or(false) {
            if self.jb.rem_trab.contains_key(a) || self.jb.rem_mod.contains_key(a) { return; }
            let alto = self.jb.rem_alto.get(a).copied().unwrap_or(0.75); let t = Arc::new(Mutex::new(None)); self.jb.rem_trab.insert(a.to_string(), t.clone());
            std::thread::spawn(move || { let h = leer_objeto(&p, alto); if let Ok(mut g) = t.lock() { *g = Some(h); } });
        } else { self.jb_get(format!("jb:rglb:{a}"), format!("{URL_JB}glb/{a}.glb")); }
    }
    /// ¿el cuerpo de este jugador va escondido? (es su JBuddy ahora)
    pub(crate) fn jb_remoto_ver(&self, id: &str) -> bool { self.jb.rem.get(id).map(|r| r.ver && !r.sigue).unwrap_or(false) }
    /// cada cuadro: los modelos que terminaron de leerse y dónde va cada JBuddy de los demás (sólo jugando en el Server 3)
    fn jb_remotos_paso(&mut self, m: &mut Motor3d, dt: f32) {
        // (en el lobby: el JBuddy que cada uno manda en su estado —«jb»— lo sigue al costado, cada medio segundo se mira)
        self.jb.rem_t -= dt;
        if self.jb.rem_t <= 0.0 { self.jb.rem_t = 0.5;
            let lobby = self.en_lobby() && !self.en_pvp() && !self.pvp.on && !(self.jbs.on && self.en_jbs());
            let l: Vec<(String, Value)> = if lobby { self.en_red.red.remotos().iter().filter(|r| r.visible).filter_map(|r| r.jbuddy.clone().map(|j| (r.id.clone(), j))).collect() } else { vec![] };
            for (id, j) in &l { self.jb_remoto(id, j); if let Some(r) = self.jb.rem.get_mut(id) { if !r.sigue { r.sigue = true; r.ver = false; } } }
            for (id, r) in self.jb.rem.iter_mut() { if r.sigue && !l.iter().any(|(i, _)| i == id) { r.sigue = false; r.ver = false; } }
            if !lobby { self.jb.rem.retain(|_, r| !r.sigue); }
        }
        if self.jb.rem.is_empty() && self.jb.rem_trab.is_empty() { return; }
        let listos: Vec<String> = self.jb.rem_trab.iter().filter(|(_, t)| t.lock().map(|g| g.is_some()).unwrap_or(false)).map(|(a, _)| a.clone()).collect();
        for a in listos {
            let Some(t) = self.jb.rem_trab.remove(&a) else { continue };
            let h = t.lock().ok().and_then(|mut g| g.take());
            match h {
                Some(Ok((pack, alto, lado))) => if let Ok(u) = accesorio::desempacar(&pack) {
                    self.jb.k_modelo += 1;
                    if let Some(p) = unsafe { accesorio::armar_escena(m, &u, ID_JB - 2000 * self.jb.k_modelo, "jb") } { self.jb.rem_mod.insert(a, (p, lado * 0.75 + 0.1, alto)); }
                },
                Some(Err(e)) => eprintln!("jbuddy de otro: {e}"),
                None => {}
            }
        }
        let dt = dt.clamp(0.0, 0.05); let en = self.jbs.on && self.en_jbs();
        let ids: Vec<String> = self.jb.rem.keys().cloned().collect();
        for id in ids {
            let Some((p, v, yaw)) = self.en_red.red.remoto(&id).map(|r| ([r.pos[0] as f32, r.pos[1] as f32 - 0.95, r.pos[2] as f32], ((r.vel[0] * r.vel[0] + r.vel[2] * r.vel[2]) as f32).sqrt(), r.yaw as f32)) else { self.jb.rem.remove(&id); continue };
            let juega = en && self.jbs_remoto_jugando(&id) && self.jbs_en_juego().is_some() && !self.jbs_oculto(&id);
            let sigue = !juega && self.jb.rem.get(&id).is_some_and(|r| r.sigue);
            // (siguiendo: al costado y un poco atrás de su dueño, en el piso; se acerca suave)
            let meta = if sigue { let (f, rr) = ([yaw.sin(), yaw.cos()], [-yaw.cos(), yaw.sin()]); let (x, z) = (p[0] - f[0] * 1.0 + rr[0] * 1.1, p[2] - f[1] * 1.0 + rr[1] * 1.1);
                Some([x, self.jb_suelo(x, p[1] + 1.6, z).unwrap_or(p[1]), z]) } else { None };
            let Some(r) = self.jb.rem.get_mut(&id) else { continue };
            let Some(&(_, _, alto)) = self.jb.rem_mod.get(&r.archivo) else { r.ver = false; continue };
            if let Some(t) = meta {
                if !r.ver { r.pos = t; r.yaw = yaw; r.fase = 0.0; } r.ver = true;
                let antes_p = r.pos; let k = 1.0 - (-4.0 * dt).exp(); for i in 0..3 { r.pos[i] += (t[i] - r.pos[i]) * k; }
                if ((r.pos[0] - t[0]).powi(2) + (r.pos[2] - t[2]).powi(2)).sqrt() > 12.0 { r.pos = t; }
                let vv = ((r.pos[0] - antes_p[0]).powi(2) + (r.pos[2] - antes_p[2]).powi(2)).sqrt() / dt.max(1e-3);
                r.yaw += dif_ang(r.yaw, yaw) * (1.0 - (-6.0 * dt).exp());
                let antes = r.fase;
                if vv > 0.6 || antes.fract() > 0.02 { r.fase += dt * (2.2 + vv * 0.5); if vv <= 0.6 && r.fase.floor() > antes.floor() { r.fase = r.fase.floor(); } }
                let fr = r.fase.fract(); let hop = (0.06 + 0.045 * vv.min(6.0)) * 4.0 * fr * (1.0 - fr);
                let estira = (1.0 - 2.0 * fr) * 0.12 * (vv / 6.0).min(1.0); let (sy, sx) = (1.0 + estira, 1.0 - estira * 0.5);
                let a = r.yaw + GIRO_MODELO; let q = [0.0, (a / 2.0).sin(), 0.0, (a / 2.0).cos()];
                r.mm = mapa::trs([r.pos[0], r.pos[1] + hop + alto * 0.5 * sy, r.pos[2]], q, [sx, sy, sx]);
                continue;
            }
            if !juega { r.ver = false; continue; }
            if !r.ver { r.yaw = yaw; r.fase = 0.0; } r.ver = true;
            r.yaw += dif_ang(r.yaw, yaw) * (1.0 - (-10.0 * dt).exp());
            // (los saltitos como el mío: más altos y seguidos cuanto más rápido; estirado al subir)
            let antes = r.fase;
            if v > 0.6 || antes.fract() > 0.02 { r.fase += dt * (2.2 + v * 0.5); if v <= 0.6 && r.fase.floor() > antes.floor() { r.fase = r.fase.floor(); } }
            let fr = r.fase.fract(); let hop = (0.06 + 0.045 * v.min(6.0)) * 4.0 * fr * (1.0 - fr);
            let estira = (1.0 - 2.0 * fr) * 0.12 * (v / 6.0).min(1.0); let (sy, sx) = (1.0 + estira, 1.0 - estira * 0.5);
            let a = r.yaw + GIRO_MODELO; let q = [0.0, (a / 2.0).sin(), 0.0, (a / 2.0).cos()];
            r.mm = mapa::trs([p[0], p[1] + hop + alto * 0.5 * sy, p[2]], q, [sx, sy, sx]);
        }
    }
    /// lo que se dibuja de la mascota de objeto y del regalo
    pub(super) fn jb_items(&self, items: &mut Vec<ItemDin>, cam: [f32; 3]) {
        // (los JBuddys de los demás en el Server 3)
        for r in self.jb.rem.values() { if !r.ver { continue; } let Some((p, radio, _)) = self.jb.rem_mod.get(&r.archivo) else { continue };
            let c = [r.mm[12], r.mm[13], r.mm[14], *radio];
            for &(ml, s0, sn, mat) in p { items.push(ItemDin { m: ml, s0, sn, mat, mm: r.mm, esf: c, fl: 0, h: vec![] }); } }
        if !self.jb.activa || self.en_pvp() || self.pvp.on || self.jbp_activa() { return; }
        if self.jb.puesto && self.jb.spr.is_some() { self.spr_items(items, cam); }
        else if self.jb.puesto && self.jb.humano.is_none() {
            let c = [self.jb.mm[12], self.jb.mm[13], self.jb.mm[14], self.jb.radio];
            for &(ml, s0, sn, mat) in &self.jb.partes { items.push(ItemDin { m: ml, s0, sn, mat, mm: self.jb.mm, esf: c, fl: 0, h: vec![] }); }
        }
        if self.jb.regalo.is_some() {
            let c = [self.jb.rmm[12], self.jb.rmm[13] + 0.2, self.jb.rmm[14], 0.5];
            for &(ml, s0, sn, mat) in &self.jb.partes_r { items.push(ItemDin { m: ml, s0, sn, mat, mm: self.jb.rmm, esf: c, fl: 0, h: vec![] }); }
        }
    }
    /// del mundo a la pantalla: (x, y, profundidad)
    pub(super) fn jb_a_pantalla(&self, p: [f32; 3], wf: f32, hf: f32) -> Option<(f32, f32, f32)> {
        let m = &self.vp_ult; let c = [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];
        if c[2] <= 0.1 { return None; }
        Some(((c[0] / c[2] * 0.5 + 0.5) * wf, (0.5 - c[1] / c[2] * 0.5) * hf, c[2]))
    }
    /// el HUD de la mascota: su nombre arriba (a menos de 12 m) y el globo de lo que dice
    pub(super) fn jb_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32) {
        if !self.jb.activa || self.en_pvp() || self.pvp.on { return; }
        if !(self.jb.puesto || self.jb.npc.is_some()) { return; }
        let p = match self.jb.npc.and_then(|id| self.npcs.get(id)) { Some(n) => n.piso(), None => self.jb.pos };
        let alto = if self.jb.alto > 0.1 { self.jb.alto } else { 1.0 };
        let Some((x, y, d)) = self.jb_a_pantalla([p[0], p[1] + alto + 0.18, p[2]], wf, hf) else { return };
        if d > 12.0 || x < -200.0 || x > wf + 200.0 { return; }
        // (el nombre: cada vez más chico con la distancia)
        let tam = (hf * 0.045 * (4.5 / d.max(2.0))).clamp(hf * 0.02, hf * 0.04); let txt = format!("{} · Nv {}", self.jb.nombre, self.jb.nivel); let an = l.ancho(tam, &txt);
        let fade = ((12.0 - d) / 3.0).clamp(0.0, 1.0);
        {   // (skill «disenador-ui»: el pincelazo de tinta anime con el rombo rosa —el nivel adentro— y el nombre)
            use adornos::kit; let _ = (txt, an); let d0 = u.len(); let nom = &self.jb.nombre; let tn = tam * 1.05; let wn = l.ancho(tn, nom);
            let h = tam * 1.25; let w = wn + h * 3.6; let (cx, cy) = (x + h * 0.4, y - tam * 1.1);
            kit::tinta(l, u, cx, cy, w, h, self.jb.t, 3, fade);
            let (rx, ry) = (cx - w / 2.0 + h * 0.55, cy - h * 0.1); kit::rombo(l, u, rx, ry, h * 0.95, [0.85, 0.9, 1.0, fade], kit::c([0.55, 0.12, 0.35], fade)); kit::rombo(l, u, rx, ry, h * 0.7, kit::c(kit::ROSA, fade), kit::c(kit::ROSA, fade));
            let nv = format!("{}", self.jb.nivel); let tv = h * 0.62; kit::texto(l, u, rx - l.ancho(tv, &nv) / 2.0, ry - tv * 0.52, tv, [1.0, 1.0, 1.0, fade], &nv);
            kit::texto(l, u, rx + h * 1.15, cy - tn * 0.55, tn, [1.0, 1.0, 1.0, fade], nom);
            kit::girar(u, d0, cx, cy, -0.035 + 0.01 * (self.jb.t * 1.2).sin(), 1.0);
        }
        // (el globo: aparece con un saltito y se va de a poco)
        let Some((t, seg)) = self.jb.dice.as_ref() else { return };
        let a = ((4.0 - seg) / 0.4).clamp(0.0, 1.0); let pop = (seg / 0.18).min(1.0); let pop = 1.0 + (1.0 - pop) * -0.35;
        let tb = (hf * 0.036 * pop).max(8.0); let maxw = (wf * 0.34).max(tb * 8.0); let ls = renglones(l, tb, t, maxw);
        let an = ls.iter().map(|s| l.ancho(tb, s)).fold(0.0f32, f32::max); let h = tb * 1.25 * ls.len() as f32 + tb * 0.7; let w = an + tb * 1.2;
        let (bx, by) = ((x - w / 2.0).clamp(4.0, (wf - w - 4.0).max(4.0)), y - tam * 2.4 - tb * 0.55 - h);
        l.caja(u, bx - 2.0, by - 2.0, w + 4.0, h + 4.0, tb * 0.65, [0.1, 0.25, 0.55, 0.55 * a]);
        l.caja(u, bx, by, w, h, tb * 0.6, [1.0, 1.0, 1.0, 0.96 * a]);
        // (la colita: una punta que baja hacia la mascota)
        for i in 0..4 { let f = i as f32 / 4.0; let ww = tb * 0.7 * (1.0 - f); l.caja(u, x - ww / 2.0, by + h - 1.0 + f * tb * 0.55, ww, tb * 0.16, 0.0, [1.0, 1.0, 1.0, 0.96 * a]); }
        for (i, s) in ls.iter().enumerate() { l.texto(u, bx + (w - l.ancho(tb, s)) / 2.0, by + tb * 0.35 + i as f32 * tb * 1.25, tb, [0.08, 0.12, 0.25, a], s); }
    }
}
/// texto con una sombrita abajo (se lee arriba de cualquier fondo)
fn sombra(l: &Letras, u: &mut Vec<f32>, x: f32, y: f32, t: f32, c: [f32; 4], s: &str) { let o = (t * 0.06).max(1.0); l.texto(u, x + o, y + o * 1.5, t, [0.0, 0.0, 0.0, 0.45 * c[3]], s); l.texto(u, x, y, t, c, s); }
