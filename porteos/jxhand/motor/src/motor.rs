//! El motor: sigue hasta N manos cuadro a cuadro. Cada mano seguida se busca donde va a estar (el cuadrado de sus puntos
//! del cuadro anterior, corrido con su velocidad); el detector de palmas corre sólo si no hay manos, o cada tanto si falta
//! alguna. Con los 21 puntos: el ajuste en el espacio (`ajuste.rs`: perspectiva real y largos de una mano de verdad), los
//! filtros (`filtro.rs`: la mano entera por un lado y los dedos por otro, con predicción), el esqueleto y los gestos.
//!
//! Dos manos que se cruzan: si las dos pistas terminan sobre la misma mano, se la queda la que la esperaba ahí (y la que
//! coincide en ser derecha o izquierda); la otra está tapada: se la sigue esperando donde iría, y vuelve con su número.
use crate::ajuste::{self, Lente};
use crate::esqueleto::{self, AngDedo, Calibracion, Marco, V3};
use crate::filtro::{Correccion, FiltroGiro, FiltroLugar, FiltroMano, UnoEuro};
use crate::gestos::{self, Estable, Gesto, Medidas};
use crate::mano::{self, Detector, Puntero, Roi, P3, PUNTOS};

#[derive(Clone, Copy, Debug)]
pub struct Config {
    pub max_manos: usize,
    /// presencia mínima para seguir una mano (si baja, se suelta y se vuelve a buscar)
    pub min_presencia: f32,
    /// puntaje mínimo del detector de palmas
    pub min_palma: f32,
    /// con alguna mano seguida pero menos que el máximo: cada cuánto se busca otra (ms)
    pub cada_busqueda_ms: f64,
    /// sin ninguna mano: buscar 1 de cada tantos cuadros (1 = todos; en un juego, 2: el detector es lo más pesado)
    pub buscar_cada: u32,
    /// cuánto se adelanta la salida con la velocidad (ms): compensa el retraso de la cámara y del cálculo
    pub prediccion_ms: f32,
    /// el campo de visión de la cámara a lo largo del lado más largo de la imagen (grados), si no se sabe el foco. (Antes era
    /// el del ancho: con el celular parado, el ancho es el lado corto y todo quedaba un 25 % más cerca de lo que está)
    pub fov_grados: f32,
    /// el foco de la cámara dividido por el lado más largo de la imagen (0: no se sabe, se usa `fov_grados`)
    pub foco: f32,
    /// el tamaño de la mano de la persona (1 = 18,3 cm de la muñeca a la punta del medio). Con una sola cámara, una mano
    /// chica cerca y una grande lejos se ven iguales: de acá salen los centímetros
    pub escala_mano: f32,
    /// el filtro de los puntos en la imagen: el de la mano entera (la velocidad se mide en «manos por segundo»)
    pub img_min_corte: f32, pub img_beta: f32, pub img_d_corte: f32,
    /// One Euro de los ángulos de los dedos (radianes)
    pub ang_min_corte: f32, pub ang_beta: f32,
}
impl Default for Config {
    fn default() -> Self {
        Config { max_manos: 2, min_presencia: 0.5, min_palma: 0.5, cada_busqueda_ms: 500.0, buscar_cada: 1, prediccion_ms: 50.0, fov_grados: 66.0, foco: 0.0, escala_mano: 1.0,
            img_min_corte: 0.6, img_beta: 160.0, img_d_corte: 5.0, ang_min_corte: 0.6, ang_beta: 3.5 }
    }
}

/// lo que el motor da de cada mano
#[derive(Clone, Debug)]
pub struct Mano {
    pub id: u32,
    /// la mano real: true = derecha (según si la imagen venía espejada)
    pub derecha: bool,
    pub presencia: f32,
    /// los 21 puntos en la imagen, filtrados y adelantados (x, y en 0..1; z relativa, en anchos de imagen)
    pub img: [[f32; 3]; PUNTOS],
    /// los 21 puntos en metros, armados con el esqueleto (ejes de la cámara: x derecha, y abajo, z lejos), centrados en la muñeca
    pub mundo: [[f32; 3]; PUNTOS],
    /// el centro de la palma frente a la cámara (metros) y su rotación (cuaternión x, y, z, w)
    pub posicion: [f32; 3],
    pub rotacion: [f32; 4],
    pub normal: [f32; 3],
    pub angulos: [AngDedo; 5],
    pub medidas: Medidas,
    pub gesto: Gesto,
    pub gesto_fuerza: f32,
    pub roi: Roi,
    pub calibrada: bool,
}

struct Pista {
    id: u32, roi: Roi, derecha_ema: f32, geom_derecha: bool,
    f_mano: FiltroMano, f_ang: [[UnoEuro; 4]; 5], f_pos: FiltroLugar, f_giro: FiltroGiro, corr: Correccion,
    cal: Calibracion, gesto: Estable, salida: Option<Mano>,
    /// cuándo se la vio por última vez (segundos), cuántas veces, y los puntos en el espacio de esa vez
    t: f64, vistas: u32, espacio: Option<[V3; PUNTOS]>,
    /// los últimos puntos medidos y la velocidad del cuadrado (píxeles por segundo, y giro en radianes por segundo)
    medidos: [P3; PUNTOS], vel: [f32; 3],
    /// el último cuadro en que se la vio sin ninguna duda (cuándo, el cuadrado y la velocidad), y si la tapó la otra mano
    clara: Option<(f64, Roi, [f32; 3])>, tapada: bool,
}
impl Pista {
    /// la tapó la otra mano: los últimos cuadros antes de taparse ya se confundían con ella (y la velocidad salía mal). Se
    /// sigue desde el último en que se la vio bien
    fn tapar(&mut self) {
        if let Some((t, roi, vel)) = self.clara { if self.t - t < 0.25 { self.t = t; self.roi = roi; self.vel = vel; self.tapada = true; } }
    }
    /// dónde va a estar el cuadrado en el instante `t`: con la velocidad que traía, que se va apagando (una mano que no se ve
    /// hace un rato pudo frenar)
    fn esperada(&self, t: f64) -> Roi {
        let dt = ((t - self.t) as f32).clamp(0.0, 1.0); let k = if dt < 0.12 { dt } else { let f = if self.tapada { 0.4 } else { 0.15 }; 0.12 + (1.0 - (-(dt - 0.12) / f).exp()) * f };
        let mut r = self.roi; let tope = r.lado * 0.8;
        r.cx += (self.vel[0] * k).clamp(-tope, tope); r.cy += (self.vel[1] * k).clamp(-tope, tope); r.ang = mano::normalizar_ang(r.ang + (self.vel[2] * k.min(0.1)).clamp(-0.5, 0.5)); r
    }
    /// qué tan raro es que estos puntos sean de esta mano: lo lejos que cayeron de donde se los esperaba (en lados) y si
    /// cambió de derecha a izquierda
    fn rareza(&self, r: &mano::Puntos, t: f64) -> f32 {
        let e = self.esperada(t); let (dx, dy) = (e.cx - self.roi.cx, e.cy - self.roi.cy);
        let d: f32 = (0..PUNTOS).map(|i| (r.img[i].x - self.medidos[i].x - dx).hypot(r.img[i].y - self.medidos[i].y - dy)).sum::<f32>() / PUNTOS as f32 / self.roi.lado.max(1.0);
        d + (self.derecha_ema - r.derecha).abs() * 0.35
    }
    /// ¿estos puntos son, seguro, de una mano del otro lado? (con la pista ya asentada)
    fn del_otro_lado(&self, r: &mano::Puntos) -> bool { self.vistas > 10 && segura(r) == Some(!self.geom_derecha) }
    /// una es izquierda y la otra derecha, las dos ya asentadas: pueden estar una encima de la otra y seguir siendo dos
    fn par(&self, o: &Pista) -> bool { self.vistas > 10 && o.vistas > 10 && self.geom_derecha != o.geom_derecha }
    /// ¿estos puntos son los de esta mano, aunque estén pegados a la otra del par (en `otra`)? Tienen que ser, seguro, de su
    /// lado, y no los mismos puntos que los de la otra
    fn detras(&self, r: &mano::Puntos, otra: &[P3; PUNTOS]) -> bool {
        segura(r) == Some(self.geom_derecha) && (0..PUNTOS).map(|i| (r.img[i].x - otra[i].x).hypot(r.img[i].y - otra[i].y)).sum::<f32>() / PUNTOS as f32 > r.roi.lado * 0.08
    }
}
/// derecha (true) o izquierda, si la red está segura
fn segura(r: &mano::Puntos) -> Option<bool> { if r.derecha > 0.75 { Some(true) } else if r.derecha < 0.25 { Some(false) } else { None } }
/// las dos miran la misma mano (los centros, a menos de 0,3 de lado)
fn encima(a: &Roi, b: &Roi) -> bool { (a.cx - b.cx).hypot(a.cy - b.cy) < a.lado.min(b.lado) * 0.3 }

/// pegadas: tanto como para haberse cambiado una por la otra
fn cerca(a: &Roi, b: &Roi) -> bool { (a.cx - b.cx).hypot(a.cy - b.cy) < a.lado.max(b.lado) }

/// cuántos hilos, elegido midiendo en el celular mismo: con la mano a la vista prueba cada cantidad (de `tope` a 1, 12
/// cuadros cada una, sin contar los 2 primeros) y se queda con la de menor mediana; si dos están a menos de 3 %, la de
/// menos hilos (deja núcleos libres). Después, cada minuto, vuelve a probar la elegida y sus vecinas: cambia con la
/// temperatura, una grabación de pantalla o un juego al lado. En un celular con pocos núcleos grandes y otras cosas
/// corriendo, más hilos puede ser más lento: si el sistema saca a uno un momento, los otros lo esperan en cada capa.
#[derive(Default, Debug)]
///
/// Además, si con los elegidos el tiempo de los últimos 30 cuadros se aleja un 30 % de lo medido (se puso a grabar la
/// pantalla, se sacó una captura, se calentó, o terminó lo que lo frenaba), vuelve a probar enseguida (como mucho una
/// vez cada 5 s), sin esperar al minuto.
///
/// Y con los hilos ya elegidos, mide una vez cada llave de las que tienen dos formas de hacer lo mismo (`LLAVES`),
/// alternando A, B, A, B (8 cuadros cada vez) y comparando las medianas:
/// - 8 bits contra float (`ocho_medir`). Con SDOT o i8mm casi siempre gana 8 bits; sin eso (Cortex-A53/A73) depende
///   del procesador. Si float está a menos de 3 %, queda float (es más preciso).
/// - las depthwise de a 8 píxeles contra de a uno (`dw_medir`; dan lo mismo bit a bit). Empatadas, de a 8.
pub struct AutoHilos { pub activo: bool, pub tope: usize, pub elegido: usize, /** desde cuántos se empieza a probar (los grandes; 0: el tope) */ pub base: usize, n_sube: usize, probar: Vec<usize>, k: usize, muestras: Vec<f32>, res: Vec<(usize, f32)>, t_ult: f64, ref_ms: f32, recientes: Vec<f32>,
    pub ocho_medir: bool, pub dw_medir: bool, ocho_fase: u8, llave: usize, ocho: Vec<(&'static str, bool, f32)>, ab: Vec<(bool, f32)> }

/// (la bandera, el nombre para la pantalla, y con cuál se queda si están a menos de 3 %)
const LLAVES: [(&std::sync::atomic::AtomicBool, &str, bool); 2] = [(&crate::red::USAR_8, "8b", false), (&crate::red::DW_RAPIDO, "dw8", true)];

impl AutoHilos {
    fn paso(&mut self, t_ms: f64, ms: Option<f32>) {
        if !self.activo || self.tope == 0 { return; }
        use std::sync::atomic::Ordering::Relaxed;
        if self.ocho_fase > 0 {
            // (A, B, A, B: 8 cuadros cada vez sin contar los 2 primeros después de cambiar; alternar compensa lo que va
            // cambiando solo —la temperatura, la mano que se mueve—, que en una PC dio hasta 30 % entre dos tandas
            // seguidas del mismo código)
            let Some(ms) = ms else { return; };
            self.muestras.push(ms);
            if self.muestras.len() < 8 { return; }
            let (bandera, nombre, empate) = LLAVES[self.llave];
            let modo = bandera.load(Relaxed);
            for &m in &self.muestras[2..] { self.ab.push((modo, m)); }
            self.muestras.clear();
            if self.ocho_fase < 4 { self.ocho_fase += 1; bandera.store(!modo, Relaxed); return; }
            let med = |x: bool| { let mut v: Vec<f32> = self.ab.iter().filter(|r| r.0 == x).map(|r| r.1).collect(); v.sort_by(|a, b| a.partial_cmp(b).unwrap()); v.get(v.len() / 2).copied().unwrap_or(f32::INFINITY) };
            let (a, b) = (med(empate), med(!empate));
            let gana = if b < a * 0.97 { !empate } else { empate };
            self.ocho.push((nombre, true, med(true))); self.ocho.push((nombre, false, med(false)));
            bandera.store(gana, Relaxed);
            self.ref_ms = med(gana); self.t_ult = t_ms; self.recientes.clear(); self.ab.clear();
            if self.llave == 0 { self.ocho_medir = false; } else { self.dw_medir = false; }
            self.ocho_fase = 0;
            self.siguiente_llave();
            return;
        }
        if self.probar.is_empty() && self.elegido > 0 && ms.is_some() && (self.ocho_medir || self.dw_medir) {
            self.ocho.clear(); self.siguiente_llave(); if self.ocho_fase > 0 { return; }
        }
        if self.probar.is_empty() {
            // (¿cambió algo? la mediana de los últimos 30 cuadros contra lo medido al elegir)
            let mut cambio = false;
            if let (Some(m), true) = (ms, self.elegido > 0 && self.ref_ms > 0.0) {
                self.recientes.push(m);
                if self.recientes.len() > 30 { self.recientes.remove(0); }
                if self.recientes.len() == 30 && t_ms - self.t_ult > 5_000.0 {
                    let mut v = self.recientes.clone(); v.sort_by(|a, b| a.partial_cmp(b).unwrap());
                    let med = v[15];
                    cambio = med > self.ref_ms * 1.3 || med < self.ref_ms * 0.7;
                }
            }
            let toca = self.elegido == 0 || t_ms - self.t_ult > 60_000.0 || cambio;
            if toca && ms.is_some() {
                // (la primera vez: desde los grandes —lo seguro— para arriba mientras mejore, y para abajo sólo si subir no
                // sirvió; empezar por 8 hilos en un celular de 8 núcleos con la cámara y el dibujo al lado es lo peor)
                let b = if self.base == 0 { self.tope } else { self.base.clamp(1, self.tope) };
                self.n_sube = if self.elegido == 0 { self.tope - b + 1 } else { 0 };
                self.probar = if self.elegido == 0 { (b..=self.tope).chain((1..b).rev()).collect() } else { [self.elegido + 1, self.elegido, self.elegido.saturating_sub(1)].into_iter().filter(|&n| n >= 1 && n <= self.tope).collect() };
                self.k = 0; self.muestras.clear(); self.res.clear(); crate::hilos::configurar(self.probar[0]);
            }
            return;
        }
        let Some(ms) = ms else { return; };
        self.muestras.push(ms);
        if self.muestras.len() < 12 { return; }
        let mut m: Vec<f32> = self.muestras[2..].to_vec(); m.sort_by(|a, b| a.partial_cmp(b).unwrap());
        self.res.push((self.probar[self.k], m[m.len() / 2])); self.muestras.clear(); self.k += 1;
        let mejor = self.res.iter().map(|r| r.1).fold(f32::INFINITY, f32::min);
        let ultimo = self.res.last().map(|r| r.1).unwrap_or(mejor);
        let mut fin = self.k >= self.probar.len();
        if !fin && self.k <= self.n_sube {
            // subiendo: si éste tardó 10 % más que el mejor, más hilos no ayudan. Al terminar de subir, si el mejor tiene
            // más hilos que los grandes, no hace falta probar con menos
            if self.k == self.n_sube || (self.k > 1 && ultimo > mejor * 1.10) {
                let mejor_n = self.res.iter().min_by(|a, b| a.1.partial_cmp(&b.1).unwrap()).map(|r| r.0).unwrap_or(0);
                if mejor_n > self.probar[0] { fin = true; } else { self.k = self.n_sube; fin = self.k >= self.probar.len(); }
            }
        } else if !fin && self.res.len() >= 2 && ultimo > mejor * 1.35 {
            // bajando: si éste ya tardó 35 % más que el mejor, con menos va a ser peor (mientras se prueba, el cuadro tarda
            // más: no se prueba de gusto)
            fin = true;
        }
        if !fin { crate::hilos::configurar(self.probar[self.k]); return; }
        // el más rápido; con menos de 3 % de diferencia, el de menos hilos
        let n = self.res.iter().filter(|r| r.1 <= mejor * 1.03).map(|r| r.0).min().unwrap_or(self.tope);
        self.ref_ms = self.res.iter().find(|r| r.0 == n).map(|r| r.1).unwrap_or(mejor);
        self.elegido = n; crate::hilos::configurar(n); self.probar.clear(); self.t_ult = t_ms; self.recientes.clear();
        if self.ocho_medir || self.dw_medir { self.ocho.clear(); self.siguiente_llave(); }
    }
    /// empieza a medir la próxima llave que falte (si falta alguna)
    fn siguiente_llave(&mut self) {
        let falta = [self.ocho_medir, self.dw_medir];
        // (8 bits sólo si se puede usar: en la PC hace falta JXH_8BITS_PC)
        if let Some(k) = (0..LLAVES.len()).find(|&k| falta[k] && (k != 0 || crate::red::ocho_posible())) {
            self.llave = k; self.ocho_fase = 1; self.muestras.clear(); self.ab.clear();
        } else { self.ocho_medir = false; self.dw_medir = false; }
    }
    /// dejar de medir 8 bits contra float (si estaba en eso)
    pub fn ocho_parar(&mut self) {
        self.ocho_medir = false;
        if self.ocho_fase > 0 && self.llave == 0 { self.ocho_fase = 0; self.muestras.clear(); self.siguiente_llave(); }
    }
    /// lo medido en la última prueba: «4:6.1 3:5.2 2:6.8 1:11.0»
    pub fn texto(&self) -> String {
        let mut s = self.res.iter().map(|(n, m)| format!("{}:{:.1}", n, m)).collect::<Vec<_>>().join(" ");
        for (n, o, m) in &self.ocho { s += &format!(" {}{}:{:.1}", if *o { "" } else { "sin " }, n, m); }
        s
    }
    pub fn probando(&self) -> bool { !self.probar.is_empty() || self.ocho_fase > 0 }
}

pub struct Motor {
    det: Detector, pun: Puntero, pistas: Vec<Pista>, sig_id: u32, ult_busqueda: f64, ult_detector: f64, pub cfg: Config, pub corrio_detector: bool, pub inferencias: u32,
    /// lo que tardó el detector en el cuadro (ms; 0 si no corrió acá)
    ms_det: f32,
    /// las manos que se dejaron de ver hace poco: se las vuelve a buscar donde irían, antes de correr el detector, y si el
    /// detector encuentra una que puede ser ésa, sigue siendo la misma (con su número, sus filtros y su calibración)
    perdidas: Vec<Pista>,
    /// lo aprendido de cada mano de la persona (izquierda y derecha, por su forma en la imagen), para no volver a empezar
    /// cada vez que sale y entra
    recuerdo: [Option<Calibracion>; 2],
    /// a qué parte de la imagen le toca mirar de cerca al detector, y si quedó algo que mirar mejor
    zona: u32, sospecha: Option<(f32, f32, f32)>,
    /// cuántos cuadros seguidos van sin mano (para buscar 1 de cada `buscar_cada`)
    sin_mano: u32,
    /// los hilos elegidos midiendo (ver `AutoHilos`)
    pub auto: AutoHilos,
    /// el que busca manos nuevas de fondo cuando ya hay alguna seguida (así no frena el cuadro: antes, cada 300 ms el
    /// cuadro que corría el detector tardaba el doble y se veía un tirón)
    #[cfg(not(target_arch = "wasm32"))]
    buscador: Option<Buscador>,
}

/// un detector en su propio hilo (en los núcleos chicos, sin el grupo de hilos): recibe una copia del cuadro y
/// devuelve las palmas que encontró
#[cfg(not(target_arch = "wasm32"))]
struct Buscador {
    a_hilo: std::sync::mpsc::Sender<(Vec<u8>, usize, usize, f32, Option<(f32, f32, f32)>)>,
    de_hilo: std::sync::mpsc::Receiver<(Vec<mano::Palma>, Vec<u8>)>,
    ocupado: bool,
    libre: Vec<u8>,
}

#[cfg(not(target_arch = "wasm32"))]
impl Buscador {
    fn nuevo(modelo: &[u8]) -> Option<Buscador> {
        let mut det = Detector::nuevo(modelo).ok()?;
        let (tx, rx_hilo) = std::sync::mpsc::channel::<(Vec<u8>, usize, usize, f32, Option<(f32, f32, f32)>)>();
        let (tx_hilo, rx) = std::sync::mpsc::channel();
        std::thread::Builder::new().name("jxhand-buscar".into()).spawn(move || {
            crate::hilos::solo_este_hilo(true);
            crate::hilos::ir_a_chicos();
            // (y con menos prioridad: si no hay núcleos chicos, o están ocupados, que no le saque el núcleo a los que dan
            // cada cuadro)
            crate::hilos::bajar_prioridad(10);
            // (cuando el motor se suelta, se cierra el canal y el hilo termina)
            while let Ok((img, w, h, umbral, zona)) = rx_hilo.recv() {
                det.umbral = umbral;
                let ps = det.detectar_en(&img, w, h, zona);
                if tx_hilo.send((ps, img)).is_err() { break; }
            }
        }).ok()?;
        Some(Buscador { a_hilo: tx, de_hilo: rx, ocupado: false, libre: Vec::new() })
    }
}

/// las partes de la imagen que se miran de cerca (centro y lado): cuadrados de medio lado largo, pisándose, para que una
/// mano no quede cortada entre dos. Una mano lejana se ve ahí al doble de tamaño que en la imagen entera
fn zona_de(k: u32, w: usize, h: usize) -> (f32, f32, f32) {
    let (w, h) = (w as f32, h as f32); let l = (w.max(h) * 0.5).min(w.min(h)); let k = k % 5;
    // (primero el medio, donde más se usa; después las cuatro esquinas)
    if k == 0 { return (w / 2.0, h / 2.0, l); }
    let (i, j) = ((k - 1) % 2, (k - 1) / 2); let en = |i: u32, t: f32| l / 2.0 + i as f32 * (t - l);
    (en(i, w), en(j, h), l)
}

impl Motor {
    pub fn nuevo(detector: &[u8], puntos: &[u8]) -> Result<Motor, String> {
        Ok(Motor { det: Detector::nuevo(detector)?, pun: Puntero::nuevo(puntos)?, pistas: vec![], sig_id: 1, ult_busqueda: -1e9, ult_detector: -1e9, cfg: Config::default(), corrio_detector: false, inferencias: 0, ms_det: 0.0, perdidas: Vec::new(), recuerdo: [None, None], zona: 0, sospecha: None, sin_mano: 0, auto: AutoHilos::default(),
            #[cfg(not(target_arch = "wasm32"))]
            buscador: Buscador::nuevo(detector) })
    }
    /// lo que tardaron las partes del último cuadro (ms): el recorte de las manos (con el realce), la red de los puntos y
    /// el detector (si corrió en el cuadro)
    pub fn tiempos(&mut self) -> (f32, f32, f32) { let r = (self.pun.ms_recorte, self.pun.ms_red, self.ms_det); self.pun.ms_recorte = 0.0; self.pun.ms_red = 0.0; r }
    pub fn reiniciar(&mut self) { self.perdidas.clear(); self.reiniciar_pistas(); }
    /// medir la red de los puntos por tipo de capa (prendido o apagado; al prender empieza de cero)
    pub fn perfil(&mut self, si: bool) { self.pun.perfil = if si { Some(Vec::new()) } else { None }; self.pun.perfil_n = 0; }
    /// lo medido, por corrida: «1x1 2.10 · dw5 0.80 · …» (los 6 que más tardan) y vuelve a empezar
    pub fn perfil_texto(&mut self) -> String {
        let n = self.pun.perfil_n.max(1) as f64;
        let Some(v) = self.pun.perfil.as_mut() else { return String::new(); };
        // (prendido pero sin corridas desde la última vez: «-», que queda lo anterior)
        if self.pun.perfil_n == 0 { return "-".into(); }
        let mut v2: Vec<(String, f64)> = v.iter().map(|(k, d, _)| (k.replace("Conv ", "c").replace("Depthwise ", "dw").replace("/1", "").replace("/2", "s2"), *d / n)).collect();
        v2.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
        let tot: f64 = v2.iter().map(|x| x.1).sum();
        let s = format!("red {:.2} ms: {}", tot, v2.iter().take(6).map(|(k, d)| format!("{} {:.2}", k, d)).collect::<Vec<_>>().join(" · "));
        v.clear(); self.pun.perfil_n = 0; s
    }
    fn reiniciar_pistas(&mut self) { self.pistas.clear(); self.ult_busqueda = -1e9; self.ult_detector = -1e9; }
    /// el realce de poca luz: prendido o apagado (para el modelo de los puntos; el detector siempre promedia el ruido)
    pub fn poca_luz(&mut self, activo: bool) { self.pun.luz.activo = activo; self.det.acumular = activo; }
    /// cómo está la luz: (brillo medio del último recorte de una mano, 0..1; cuánto se aclaró, 1 = nada)
    pub fn luz(&self) -> (f32, f32) {
        if self.pistas.is_empty() { (self.det.realce.mediana, 1.0) } else { (self.pun.realce.mediana, self.pun.realce.ganancia) }
    }
    /// para medir velocidad: sólo un modelo, varias veces
    pub fn banco_puntos(&mut self, rgba: &[u8], w: usize, h: usize, veces: usize) {
        let roi = Roi { cx: w as f32 / 2.0, cy: h as f32 / 2.0, lado: w.min(h) as f32, ang: 0.0 };
        for _ in 0..veces { self.pun.puntos(rgba, w, h, &roi); }
    }
    pub fn banco_detector(&mut self, rgba: &[u8], w: usize, h: usize, veces: usize) { for _ in 0..veces { self.det.detectar(rgba, w, h); } }

    /// procesa un cuadro RGBA (`t_ms`: el reloj de la cámara); `espejada`: si la imagen viene como un espejo (selfie)
    pub fn procesar(&mut self, rgba: &[u8], w: usize, h: usize, t_ms: f64, espejada: bool) -> Vec<Mano> {
        let t = t_ms / 1000.0; self.corrio_detector = false; self.inferencias = 0; self.ms_det = 0.0; self.pun.ms_recorte = 0.0; self.pun.ms_red = 0.0;
        let min = self.cfg.min_presencia;
        // 1) las manos que ya se seguían: los puntos en el cuadrado donde se las espera
        let mut vistas: Vec<(Pista, mano::Puntos)> = Vec::new(); let mut perdidas_ahora: Vec<Pista> = Vec::new();
        for p in std::mem::take(&mut self.pistas) {
            let e = p.esperada(t);
            let mut r = self.pun.puntos(rgba, w, h, &e); self.inferencias += 1;
            if r.presencia < min {
                // (no estaba ahí, casi siempre por un movimiento brusco: otra vez, en el mismo cuadro, con un cuadrado más
                // grande que abarque también donde estaba)
                let g = Roi { cx: (e.cx + p.roi.cx) / 2.0, cy: (e.cy + p.roi.cy) / 2.0, lado: p.roi.lado * 1.4, ang: p.roi.ang };
                r = self.pun.puntos(rgba, w, h, &g); self.inferencias += 1;
            }
            if r.presencia < min { perdidas_ahora.push(p); } else { vistas.push((p, r)); }
        }
        // 1a) una izquierda y una derecha que se cruzan: si la red ve cada una donde seguía a la otra, las pistas se cambiaron
        //     de mano. Se devuelven en el mismo cuadro, antes de que se mezcle nada (ni el número, ni la calibración)
        if vistas.len() == 2 {
            let (a, b) = vistas.split_at_mut(1); let (a, b) = (&mut a[0], &mut b[0]);
            if a.0.geom_derecha != b.0.geom_derecha && a.0.del_otro_lado(&a.1) && b.0.del_otro_lado(&b.1) && cerca(&a.1.roi, &b.1.roi) { std::mem::swap(&mut a.1, &mut b.1); }
        }
        //     y si una está tapada y la que se ve es ella (la otra se le pasó encima): sigue ella, y la otra es la tapada
        for (p, r) in vistas.iter_mut() {
            if !p.del_otro_lado(r) { continue; }
            let q = mano::roi_de_puntos(&r.img);
            if let Some(o) = perdidas_ahora.iter_mut().chain(self.perdidas.iter_mut()).find(|o| o.vistas > 10 && o.geom_derecha != p.geom_derecha && t - o.t < 1.2 && cerca(&o.esperada(t), &q)) { std::mem::swap(p, o); }
        }
        //     y si no se sabe de qué lado es la que está al lado de la otra, es que ya se está tapando: mejor no creerle
        if let Some(k) = (0..vistas.len()).find(|&k| vistas.len() == 2 && vistas[k].0.par(&vistas[1 - k].0) && segura(&vistas[k].1) != Some(vistas[k].0.geom_derecha)
            && segura(&vistas[1 - k].1) == Some(vistas[1 - k].0.geom_derecha) && encima(&mano::roi_de_puntos(&vistas[k].1.img), &mano::roi_de_puntos(&vistas[1 - k].1.img))) { perdidas_ahora.push(vistas.remove(k).0); }
        // 1b) dos pistas sobre la misma mano (se cruzaron): se la queda la que la esperaba ahí; la otra está tapada
        let mut i = 0;
        while i < vistas.len() {
            let mut j = i + 1; let mut saco_i = false;
            while j < vistas.len() {
                let (a, b) = (&vistas[i], &vistas[j]); let dos = a.0.par(&b.0) && a.0.detras(&a.1, &b.1.img) && b.0.detras(&b.1, &a.1.img);
                if !dos && encima(&mano::roi_de_puntos(&a.1.img), &mano::roi_de_puntos(&b.1.img)) {
                    // (si una es izquierda y la otra derecha, la del lado que se ve)
                    let (di, dj) = (vistas[i].0.del_otro_lado(&vistas[i].1), vistas[j].0.del_otro_lado(&vistas[j].1));
                    if if di != dj { dj } else { vistas[i].0.rareza(&vistas[i].1, t) <= vistas[j].0.rareza(&vistas[j].1, t) } { perdidas_ahora.push(vistas.remove(j).0); continue; }
                    saco_i = true; break;
                }
                j += 1;
            }
            if saco_i { perdidas_ahora.push(vistas.remove(i).0); } else { i += 1; }
        }
        for p in perdidas_ahora.iter_mut() { if vistas.iter().any(|(v, _)| v.par(p) && cerca(&v.roi, &p.roi)) { p.tapar(); } }
        let mut vivas: Vec<Pista> = Vec::new();
        for (mut p, r) in vistas { self.actualizar(&mut p, r, w, h, t, espejada); vivas.push(p); }
        // 1c) las que no se ven hace poco: donde irían, con el cuadrado más grande. Cuesta una pasada de la red chica (en
        //     todos los cuadros al principio; después, 1 de cada 3), no el detector. Si da con una que ya se sigue, sigue
        //     tapada. Se la espera 1,2 s si la tapó otra cosa; si se fue de la imagen, nada
        let mut esperando: Vec<Pista> = Vec::new();
        for mut p in std::mem::take(&mut self.perdidas) {
            let hace = t - p.t; let mut e = p.esperada(t);
            let fuera = e.cx < 0.0 || e.cy < 0.0 || e.cx > w as f32 || e.cy > h as f32;
            if hace > 1.2 || hace < 0.0 || (fuera && hace > 0.25) { continue; }
            let toca = hace < 0.3 || (t_ms / 33.0) as u64 % 3 == 0;
            if vivas.len() >= self.cfg.max_manos || !toca || vivas.iter().any(|v| encima(&v.roi, &e) && !v.par(&p)) { esperando.push(p); continue; }
            // (al lado de otra mano, sin agrandar: que no entre la otra)
            if !vivas.iter().any(|v| cerca(&v.roi, &e)) { e.lado *= 1.4; }
            let r = self.pun.puntos(rgba, w, h, &e); self.inferencias += 1;
            let q = mano::roi_de_puntos(&r.img);
            // (que siga siendo la misma mano: ni otra que ya se sigue, ni una izquierda donde había una derecha)
            if r.presencia < min || vivas.iter().any(|v| encima(&v.roi, &q) && !(v.par(&p) && p.detras(&r, &v.medidos))) || (hace > 0.2 && (r.derecha > 0.5) != p.geom_derecha) { esperando.push(p); continue; }
            self.actualizar(&mut p, r, w, h, t, espejada); vivas.push(p);
        }
        esperando.extend(perdidas_ahora);
        // (como mucho dos: cada una cuesta una pasada de la red)
        esperando.sort_by(|a, b| b.t.partial_cmp(&a.t).unwrap()); esperando.truncate(2); self.perdidas = esperando;
        if !vivas.is_empty() { self.sin_mano = 0; }
        // 2) buscar manos nuevas: siempre si no hay ninguna (acá mismo, con todos los núcleos: es lo más rápido para
        //    encontrar la primera); si ya hay alguna y faltan, cada tanto y de fondo (no frena el cuadro). Si se acaba de
        //    perder una, más seguido: puede salir por otro lado
        // (sin mano y buscando 1 de cada N cuadros: en los otros no se corre nada)
        let saltar = vivas.is_empty() && { self.sin_mano += 1; self.cfg.buscar_cada > 1 && (self.sin_mano - 1) % self.cfg.buscar_cada != 0 };
        let cada = if self.perdidas.is_empty() { self.cfg.cada_busqueda_ms } else { self.cfg.cada_busqueda_ms.min(100.0) };
        if !saltar && vivas.len() < self.cfg.max_manos && (vivas.is_empty() || t_ms - self.ult_busqueda >= cada) {
            // (una vez la imagen entera y una vez una parte de cerca: así se encuentran también las manos lejanas. Si en la
            // última quedó algo que parecía una mano sin llegar al umbral, se mira ahí)
            let zona = if self.zona % 2 == 1 { self.sospecha.take().or(Some(zona_de(self.zona / 2, w, h))) } else { None };
            self.zona = self.zona.wrapping_add(1);
            #[allow(unused_mut)]
            let mut aca = vivas.is_empty();
            #[cfg(not(target_arch = "wasm32"))]
            if !aca {
                match self.buscador.as_mut() {
                    Some(b) => {
                        if !b.ocupado {
                            let mut buf = std::mem::take(&mut b.libre); buf.clear(); buf.extend_from_slice(rgba);
                            if b.a_hilo.send((buf, w, h, self.cfg.min_palma, zona)).is_ok() { b.ocupado = true; }
                        }
                        self.ult_busqueda = t_ms;
                    }
                    None => aca = true,
                }
            }
            #[cfg(target_arch = "wasm32")]
            { aca = true; }
            if aca {
                self.ult_busqueda = t_ms; self.corrio_detector = true;
                self.det.umbral = self.cfg.min_palma;
                // (con poca luz el detector promedia con los cuadros anteriores, si vienen seguidos)
                self.det.seguido = t_ms - self.ult_detector < 120.0; self.ult_detector = t_ms;
                #[cfg(not(target_arch = "wasm32"))]
                let t0 = std::time::Instant::now();
                let palmas = self.det.detectar_en(rgba, w, h, zona);
                #[cfg(not(target_arch = "wasm32"))]
                { self.ms_det = t0.elapsed().as_secs_f32() * 1e3; }
                if palmas.is_empty() && self.det.mejor > 0.12 {
                    let (x, y, l) = self.det.mejor_en; let m = (w.max(h)) as f32; let l = (l * 5.0).clamp(m * 0.22, m * 0.5);
                    self.sospecha = Some((x.clamp(l / 2.0, (w as f32 - l / 2.0).max(l / 2.0)), y.clamp(l / 2.0, (h as f32 - l / 2.0).max(l / 2.0)), l)); }
                self.sumar_palmas(palmas, &mut vivas, rgba, w, h, t, espejada);
            }
        }
        // 2b) lo que encontró el buscador de fondo (en un cuadro de hace un momento: la mano se movió poco, y el
        //     cuadrado se reacomoda solo con los puntos)
        #[cfg(not(target_arch = "wasm32"))]
        {
            let mut de_fondo = Vec::new();
            if let Some(b) = self.buscador.as_mut() {
                if b.ocupado { if let Ok((ps, buf)) = b.de_hilo.try_recv() { b.ocupado = false; b.libre = buf; de_fondo = ps; } }
            }
            if !de_fondo.is_empty() && vivas.len() < self.cfg.max_manos { self.sumar_palmas(de_fondo, &mut vivas, rgba, w, h, t, espejada); }
        }
        vivas.sort_by_key(|p| p.id);
        self.pistas = vivas;
        // (los hilos elegidos midiendo: cuadros con mano, sin el detector en el cuadro; lo que tarda cada pasada de la red)
        #[cfg(not(target_arch = "wasm32"))]
        {
            let ms = if !self.pistas.is_empty() && !self.corrio_detector && self.inferencias > 0 { Some((self.pun.ms_recorte + self.pun.ms_red) / self.inferencias as f32) } else { None };
            self.auto.paso(t_ms, ms);
        }
        self.pistas.iter().filter_map(|p| p.salida.clone()).collect()
    }

    /// las palmas nuevas que no caen sobre una mano ya seguida: si puede ser una que se perdió hace poco, vuelve ésa; si no,
    /// es una pista nueva (con sus primeros puntos)
    #[allow(clippy::too_many_arguments)]
    fn sumar_palmas(&mut self, palmas: Vec<mano::Palma>, vivas: &mut Vec<Pista>, rgba: &[u8], w: usize, h: usize, t: f64, espejada: bool) {
        for pa in palmas {
            if vivas.len() >= self.cfg.max_manos { break; }
            let (cx, cy) = (pa.caja[0], pa.caja[1]);
            if vivas.iter().any(|v| ((v.roi.cx - cx).powi(2) + (v.roi.cy - cy).powi(2)).sqrt() < v.roi.lado * 0.3 && !self.perdidas.iter().any(|p| p.par(v))) { continue; }
            let roi = mano::roi_de_palma(&pa);
            let r = self.pun.puntos(rgba, w, h, &roi); self.inferencias += 1;
            if r.presencia < self.cfg.min_presencia { continue; }
            let q = mano::roi_de_puntos(&r.img);
            // ¿es una de las perdidas? del mismo lado (derecha o izquierda), de un tamaño parecido y a una distancia que pudo recorrer
            let der = r.derecha > 0.5;
            let cual = self.perdidas.iter().enumerate().filter(|(_, p)| p.geom_derecha == der && (p.roi.lado / q.lado).ln().abs() < 0.7)
                .map(|(i, p)| { let e = p.esperada(t); (i, (e.cx - q.cx).hypot(e.cy - q.cy) / q.lado, (t - p.t) as f32) }).filter(|&(_, d, hace)| d < 0.6 + hace * 2.0)
                .min_by(|a, b| a.1.partial_cmp(&b.1).unwrap()).map(|x| x.0);
            // (encima de una que ya se sigue: es la misma, salvo que sea la otra del par, que asoma por detrás)
            if vivas.iter().any(|v| encima(&v.roi, &q) && !cual.is_some_and(|i| self.perdidas[i].par(v) && self.perdidas[i].detras(&r, &v.medidos))) { continue; }
            let mut p = match cual {
                Some(i) => self.perdidas.remove(i),
                None => {
                    let a = UnoEuro::nuevo(self.cfg.ang_min_corte, self.cfg.ang_beta, 1.0);
                    let mut fm = FiltroMano::default(); fm.mano.min_corte = self.cfg.img_min_corte; fm.mano.beta = self.cfg.img_beta; fm.mano.d_corte = self.cfg.img_d_corte;
                    let mut cal = self.recuerdo[der as usize].clone().unwrap_or_else(|| Calibracion::nueva(self.cfg.escala_mano)); cal.cambiar_escala(self.cfg.escala_mano);
                    self.sig_id += 1;
                    Pista { id: self.sig_id - 1, roi, derecha_ema: r.derecha, geom_derecha: der, f_mano: fm, f_ang: [[a; 4]; 5], f_pos: FiltroLugar::default(), f_giro: FiltroGiro::default(), corr: Correccion::default(), cal, gesto: Estable::default(), salida: None,
                        t: -1e9, vistas: 0, espacio: None, medidos: r.img, vel: [0.0; 3], clara: None, tapada: false }
                }
            };
            self.actualizar(&mut p, r, w, h, t, espejada);
            vivas.push(p);
        }
    }

    /// la cámara: el foco si se sabe, y si no, el campo de visión
    fn lente(&self, w: usize, h: usize) -> Lente {
        let m = w.max(h); let mut l = Lente::de_fov(m, m, self.cfg.fov_grados); l.cx = w as f32 / 2.0; l.cy = h as f32 / 2.0;
        if self.cfg.foco > 0.2 { l.fx = self.cfg.foco * m as f32; l.fy = l.fx; } l
    }

    fn actualizar(&mut self, p: &mut Pista, r: mano::Puntos, w: usize, h: usize, t: f64, espejada: bool) {
        let c = self.cfg; let seguida = t - p.t < 0.3;
        // derecha o izquierda: promedio con histéresis (no salta por un cuadro dudoso)
        p.derecha_ema += (r.derecha - p.derecha_ema) * 0.25;
        if p.geom_derecha && p.derecha_ema < 0.35 { p.geom_derecha = false; } else if !p.geom_derecha && p.derecha_ema > 0.65 { p.geom_derecha = true; }
        let real_derecha = if espejada { !p.geom_derecha } else { p.geom_derecha };
        // el cuadrado del cuadro siguiente, y con qué velocidad se mueve (de lo medido, sin filtrar: llega antes)
        let nuevo = mano::roi_de_puntos(&r.img);
        if seguida && t > p.t {
            let dt = ((t - p.t) as f32).max(4e-3); let k = 0.6;
            let v = [(nuevo.cx - p.roi.cx) / dt, (nuevo.cy - p.roi.cy) / dt, mano::normalizar_ang(nuevo.ang - p.roi.ang) / dt];
            for i in 0..3 { p.vel[i] += (v[i] - p.vel[i]) * k; }
        } else if !seguida { p.vel = [0.0; 3]; }
        p.roi = nuevo; p.medidos = r.img; p.tapada = false;
        if r.presencia > 0.95 && (if p.geom_derecha { r.derecha } else { 1.0 - r.derecha }) > 0.9 { p.clara = Some((t, nuevo, p.vel)); }
        // puntos en la imagen: filtrados (la mano entera y cada dedo, aparte) y adelantados
        let lado = nuevo.lado.max(1.0); let pred = c.prediccion_ms / 1000.0;
        p.f_mano.filtrar(&std::array::from_fn(|i| [r.img[i].x, r.img[i].y, r.img[i].z]), t, lado);
        let img = p.f_mano.predecir(pred).map(|v| [v[0] / w as f32, v[1] / h as f32, v[2] / w as f32]);
        // en el espacio: los puntos en metros frente a la cámara, con los largos de esta mano
        p.cal.cambiar_escala(c.escala_mano);
        let lente = self.lente(w, h);
        // (el ajuste se hace en una mano promedio y recién después se lleva al tamaño de ésta: en la imagen, una mano 10 % más
        // grande y 10 % más lejos es idéntica, así que todo —la distancia también— crece parejo)
        let e = c.escala_mano; let grande = |q: &[V3; PUNTOS]| q.map(|v| v.por(e)); let largos = p.cal.pares.map(|x| x / e);
        let mut aj = ajuste::ajustar(&r.img, &r.mundo, &r.roi, &lente, &largos, if seguida { p.espacio.as_ref() } else { None }, 6);
        p.espacio = Some(aj.p); aj.p = grande(&aj.p); aj.forma = grande(&aj.forma);
        p.t = t; p.vistas += 1;
        // el marco de la palma según la red (parejo de un cuadro al otro) y según el ajuste (el que acierta)
        let (mr, ma) = (esqueleto::marco_palma(&aj.forma, p.geom_derecha), esqueleto::marco_palma(&aj.p, p.geom_derecha));
        if r.presencia > 0.9 && aj.error < 0.045 {
            p.cal.sumar(&aj.forma, &aj.p, &ma);
            if p.vistas % 30 == 0 { self.recuerdo[p.geom_derecha as usize] = Some(p.cal.clone()); }
        }
        // la distancia según la red: f · largo real / largo en píxeles, con la proyección de los huesos de la palma
        let (mut real, mut px) = (0f32, 0f32);
        for &(a, b) in &[(0usize, 5usize), (0, 17), (5, 17), (0, 9), (9, 13)] {
            real += (r.mundo[b].x - r.mundo[a].x).hypot(r.mundo[b].y - r.mundo[a].y) * e; px += (r.img[b].x - r.img[a].x).hypot(r.img[b].y - r.img[a].y);
        }
        let z_red = (lente.fx * real / px.max(1.0)).clamp(0.05, 5.0); let z_aj = [0, 5, 9, 13, 17].iter().map(|&i| aj.p[i].z).sum::<f32>() / 5.0;
        // los ángulos de los dedos, cada uno contra su propia palma. El doblez va entre el ajuste y la red: el ajuste acierta
        // la palma, pero en los dedos cada milímetro de más en un hueso se vuelve un quiebre que no está. Medido contra la
        // verdad, a mitad de camino es mejor que cualquiera de los dos solos: 14° en la articulación del medio contra 15,7°
        // la red y 17,9° el ajuste. El pulgar, sólo la red
        let mut ang = esqueleto::angulos(&aj.forma, &mr); let a2 = esqueleto::angulos(&aj.p, &ma); let mut dif = [[0f32; 4]; 5];
        for d in 1..5 { let (a, b) = (a2[d], ang[d]); dif[d] = [(a.flex - b.flex) * 0.5, (a.abre - b.abre) * 0.5, (a.medio - b.medio) * 0.5, (a.punta - b.punta) * 0.3]; }
        // el movimiento sale de la red y el ajuste corrige de fondo (`Correccion`)
        let q_red = mr.cuaternion(); p.f_giro.filtrar(q_red, t);
        let vel = p.f_giro.velocidad() + (p.vel[0].hypot(p.vel[1]) / lado) * 0.8;
        p.corr.sumar(q_red, ma.cuaternion(), (z_aj / z_red).ln(), dif, vel, t);
        let m = Marco::de_cuaternion(p.corr.girar(p.f_giro.predecir(pred)), V3::default(), mr.pz);
        for d in 0..5 {
            let f = &mut p.f_ang[d]; let c = p.corr.dedos[d]; let l = |i: usize, x: f32| esqueleto::limitar(d, i, x);
            ang[d] = AngDedo { flex: l(0, f[0].filtrar(ang[d].flex, t, 1.0) + c[0]), abre: l(1, f[1].filtrar(ang[d].abre, t, 1.0) + c[1]), medio: l(2, f[2].filtrar(ang[d].medio, t, 1.0) + c[2]), punta: l(3, f[3].filtrar(ang[d].punta, t, 1.0) + c[3]) };
        }
        let armada: [V3; PUNTOS] = if p.cal.lista { esqueleto::armar(&m, &p.cal, &ang) } else { std::array::from_fn(|i| m.a_global(mr.a_local(aj.forma[i]))) };
        // dónde está el centro de la palma: la dirección, de la imagen; la distancia, la de la red corregida por el ajuste
        let z = z_red * p.corr.lejos.exp(); let (mut u, mut v) = (0f32, 0f32); for i in [0, 5, 9, 13, 17] { u += r.img[i].x * 0.2; v += r.img[i].y * 0.2; }
        p.f_pos.filtrar([(u - lente.cx) * z / lente.fx, (v - lente.cy) * z / lente.fy, z], t);
        let pos = p.f_pos.predecir(pred);
        // gestos
        let cierre = esqueleto::cierre(&ang);
        let (med, g) = gestos::medir(&armada, cierre, &ang, p.cal.largos[8], V3::n(0.0, -1.0, 0.0));
        p.gesto.pasar(g);
        let n = esqueleto::normal_palma(&m);
        p.salida = Some(Mano {
            id: p.id, derecha: real_derecha, presencia: r.presencia, img,
            mundo: std::array::from_fn(|i| [armada[i].x, armada[i].y, armada[i].z]),
            posicion: pos, rotacion: m.cuaternion(), normal: [n.x, n.y, n.z], angulos: ang, medidas: med,
            gesto: p.gesto.actual, gesto_fuerza: p.gesto.fuerza, roi: r.roi, calibrada: p.cal.lista,
        });
    }
}
