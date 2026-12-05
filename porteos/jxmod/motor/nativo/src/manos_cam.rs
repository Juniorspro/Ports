//! Tus manos con la cámara (manos_jx.js y ManosJX.java de la web) en la nativa: con «Manos con la cámara» prendido
//! (Ajustes → Controles) y el arma Manos en la mano, la app abre la cámara de frente (Manos.java) y el motor de manos en
//! Rust (JX Hand Engine, porteos/jxhand, adentro de libjxmod: sólo en los celulares de 64 bits, como en la web) corre en
//! su propio hilo con 2 núcleos: el juego no se traba. Las manos de primera persona (la vista Hands:
//! jxjuego::vista::manos_vista) copian las tuyas; juntar pulgar e índice (la pinza) es «usar» (abrir puertas, subir a
//! autos, la tele…). Arriba se ve chiquito cómo te ve el motor (tus manos como puntos, como un espejo) y cuánto tarda.
//! Va como hijo de comun.rs.
use super::*;
use jxjuego::vista::manos_vista::{ManosJx, Seguida, PUNTOS};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

/// la cámara (Manos.java)
pub trait CamApp: Send + Sync {
    /// prende la cámara (la de atrás con `trasera`): «ok», «permiso» o «sin cámara»
    fn prender(&self, trasera: bool) -> String;
    fn apagar(&self);
    fn estado(&self) -> String;
    /// el cuadro nuevo, si hay: llama a `f` con los planos Y, U y V y {ancho, alto, fila Y, fila UV, paso UV, giro, de atrás,
    /// ms} y después lo suelta; false si no había uno nuevo
    fn tomar(&self, f: &mut dyn FnMut(&[u8], &[u8], &[u8], [i32; 8])) -> bool;
}

/// lo que deja el hilo del motor: las manos del último cuadro (y sus puntos en la imagen, para la vista chica), si hacen
/// la pinza, cuándo llegó, cuánto tarda (ms), cuántos cuadros por segundo y si falló
#[derive(Default)]
pub struct Salida { pub manos: Vec<Seguida>, pub cierres: Vec<f32>, pub img: Vec<(bool, [[f32; 2]; PUNTOS])>, pub pinza: bool, pub trasera: bool, pub t: Option<std::time::Instant>, pub ms: f32, pub cps: f32, pub error: Option<String> }

/// lo de las manos con la cámara
#[derive(Default)]
pub struct Mjx {
    pub app: Option<Arc<dyn CamApp>>,
    pub salida: Arc<Mutex<Salida>>,
    /// prendida (la cámara pedida y el hilo corriendo) y lo que lo frena
    prendida: bool, parar: Option<Arc<AtomicBool>>, trasera: bool,
    /// las manos de primera persona (se cargan la primera vez) y si no se pudieron cargar
    vista: Option<ManosJx>, ya: jxjuego::vista::Cargados, err: bool,
    /// lo que dice la cámara («permiso», «viendo»…), cada cuánto se mira, y la pinza del cuadro anterior
    estado: String, t_estado: f32, pinza: bool,
    /// si en este cuadro se dibujaron (para la vista chica)
    pub dibujadas: bool,
    /// el VR con las manos (caminar con las manos, agarrar, trepar)
    vr: VrManos,
}

/// el hilo del motor: toma cada cuadro nuevo de la cámara, lo pasa a RGBA derecho, corre el motor y deja las manos
#[cfg(all(target_os = "android", target_arch = "aarch64"))]
fn hilo_motor(app: Arc<dyn CamApp>, sal: Arc<Mutex<Salida>>, parar: Arc<AtomicBool>) {
    static DET: &[u8] = include_bytes!("../../../../jxhand/modelos/hand_detector.tflite");
    static LIV: &[u8] = include_bytes!("../../../../jxhand/modelos/hand_landmark_lite.tflite");
    // (2 núcleos: el resto es para el juego; sin mano a la vista, el detector —lo más pesado— 1 de cada 2 cuadros)
    jxhand::hilos::configurar(2);
    let mut mo = match jxhand::Motor::nuevo(DET, LIV) { Ok(x) => x, Err(e) => { if let Ok(mut s) = sal.lock() { s.error = Some(e); } return } };
    mo.auto.activo = false; mo.cfg.buscar_cada = 2; mo.cfg.prediccion_ms = 40.0; mo.cfg.max_manos = 2; mo.poca_luz(true);
    let t0 = std::time::Instant::now(); let mut rgba: Vec<u8> = Vec::new(); let (mut n, mut tc) = (0u32, std::time::Instant::now());
    while !parar.load(Ordering::Relaxed) {
        let hubo = app.tomar(&mut |y, u, v, inf| {
            let (w, h) = (inf[0].max(2) as usize, inf[1].max(2) as usize); let (fy, fuv, puv) = (inf[2].max(1) as usize, inf[3].max(1) as usize, inf[4].max(1) as usize);
            // (que los planos alcancen; si no, el cuadro vino raro y se saltea)
            if y.len() < (h - 1) * fy + w || u.len() < (h / 2 - 1) * fuv + (w / 2 - 1) * puv + 1 || v.len() < (h / 2 - 1) * fuv + (w / 2 - 1) * puv + 1 { return; }
            if rgba.len() != w * h * 4 { rgba.resize(w * h * 4, 0); }
            let t = std::time::Instant::now();
            let (ow, oh) = jxhand::android::yuv_a_rgba(y, u, v, w, h, fy, fuv, puv, inf[5].rem_euclid(360) as u32, false, &mut rgba);
            let manos = mo.procesar(&rgba, ow, oh, t0.elapsed().as_secs_f64() * 1000.0, false);
            let ms = t.elapsed().as_secs_f32() * 1000.0;
            if let Ok(mut s) = sal.lock() {
                s.manos = manos.iter().map(|m| Seguida { derecha: m.derecha, posicion: m.posicion, mundo: m.mundo }).collect();
                s.img = manos.iter().map(|m| { let mut a = [[0.0f32; 2]; PUNTOS]; for (i, p) in m.img.iter().enumerate().take(PUNTOS) { a[i] = [p[0], p[1]]; } (m.derecha, a) }).collect();
                s.pinza = manos.iter().any(|m| m.gesto == jxhand::gestos::Gesto::Pinza);
                // (qué tan cerrada está cada mano —para agarrar en el VR—: el promedio de los 4 dedos, o el puño)
                s.cierres = manos.iter().map(|m| m.medidas.agarre.max(if m.gesto == jxhand::gestos::Gesto::Puno { 0.9 } else { 0.0 })).collect();
                s.trasera = inf[6] != 0; s.t = Some(std::time::Instant::now()); s.ms = if s.ms == 0.0 { ms } else { s.ms * 0.9 + ms * 0.1 }; s.error = None;
            }
            n += 1; let dt = tc.elapsed().as_secs_f32(); if dt >= 1.0 { if let Ok(mut s) = sal.lock() { s.cps = n as f32 / dt; } n = 0; tc = std::time::Instant::now(); }
        });
        if !hubo { std::thread::sleep(std::time::Duration::from_millis(4)); }
    }
}

/// las manos de primera persona copiando las tuyas (en lugar de la vista del arma Manos); false si no hay ninguna a la
/// vista (entonces va la de siempre). Va con los campos sueltos: se llama con el mapa prestado
/// `vr`: en el VR, las manos ya en el mundo, el rumbo del cuerpo y cuánto más largos los brazos y más grandes las manos
pub(super) fn dibujar(mj: &mut Mjx, arma_raiz: &mut Option<jxmotor::mat::M4>, cam: [f32; 3], cq: [f32; 4], dt: f32, items: &mut Vec<jxmotor::escena::ItemDin>,
    vr: Option<([Option<jxjuego::vista::manos_vista::ManoMundo>; 2], f32, f32, f32)>) -> bool {
    mj.dibujadas = false;
    if !mj.prendida { return false; }
    if let Some((manos, yaw, kb, km)) = vr {
        // (el VR: los hombros en el cuerpo —sólo con el rumbo—, abajo y atrás de los ojos)
        if manos.iter().all(|m| m.is_none()) { return false; }
        let Some(v) = mj.vista.as_mut() else { return false };
        let qc = qcam(yaw, 0.0); let raiz = [cam[0] + ik::qrot(qc, VR_HOMBRO)[0], cam[1] + ik::qrot(qc, VR_HOMBRO)[1], cam[2] + ik::qrot(qc, VR_HOMBRO)[2]];
        if !v.posar_mundo(raiz, qc, manos, kb, km) { return false; }
        v.items(items); *arma_raiz = Some(v.v.raiz); mj.dibujadas = true; return true;
    }
    let (manos, atras) = match mj.salida.lock() { Ok(s) if s.t.map(|t| t.elapsed().as_secs_f32() < 0.4).unwrap_or(false) => (s.manos.clone(), s.trasera), _ => (vec![], mj.trasera) };
    let Some(v) = mj.vista.as_mut() else { return false };
    if !v.posar(cam, cq, &manos, dt, atras) { return false; }
    v.items(items); *arma_raiz = Some(v.v.raiz); mj.dibujadas = true; true
}

impl Juego {
    /// ¿tienen que andar? Prendido en Ajustes, en una partida, vivo y sin la pausa; con el arma Manos a pie, o en el VR (ahí
    /// con cualquier arma: levantar las manos las pone en lugar del arma, con la cámara de atrás)
    fn mjx_quiere(&self) -> bool {
        self.aj.manos_cam && self.mapa.is_some() && self.jug.vida > 0.0 && !self.ini.pz.abierta && (self.vr.on || (self.armas.def().n == "Hands" && self.vehs.jugador.is_none()))
    }
    fn mjx_prender(&mut self) {
        self.mjx.prendida = true; self.mjx.trasera = self.vr.on;
        if !cfg!(all(target_os = "android", target_arch = "aarch64")) { self.avisar("Las manos con la cámara andan en los celulares de 64 bits".into()); return; }
        let Some(app) = self.mjx.app.clone() else { return };
        self.mjx.estado = app.prender(self.mjx.trasera); self.mjx.t_estado = 0.5;
        if self.mjx.estado == "sin cámara" { self.avisar(if self.mjx.trasera { "Este celular no tiene cámara de atrás".into() } else { "Este celular no tiene cámara de frente".into() }); return; }
        if let Ok(mut s) = self.mjx.salida.lock() { *s = Salida::default(); }
        #[cfg(all(target_os = "android", target_arch = "aarch64"))]
        if self.mjx.parar.is_none() {
            let parar = Arc::new(AtomicBool::new(false)); let (sal, p2) = (self.mjx.salida.clone(), parar.clone());
            if std::thread::Builder::new().name("jxmod-manos".into()).spawn(move || hilo_motor(app, sal, p2)).is_ok() { self.mjx.parar = Some(parar); }
        }
    }
    fn mjx_apagar(&mut self) {
        for lado in 0..2 { self.vr_soltar(lado, false); self.mjx.vr.manos[lado].anc = None; }
        if let Some(a) = self.mjx.vr.alto_ant.take() { self.jug.ojo_alto = a; }
        self.mjx.prendida = false; self.mjx.pinza = false;
        if let Some(p) = self.mjx.parar.take() { p.store(true, Ordering::Relaxed); }
        if let Some(a) = &self.mjx.app { a.apagar(); }
        if let Ok(mut s) = self.mjx.salida.lock() { *s = Salida::default(); }
    }
    /// cada cuadro: prende o apaga según haga falta, carga las manos la primera vez, mira cómo va la cámara (y vuelve a
    /// pedirla mientras falte el permiso) y la pinza es «usar»
    pub(super) unsafe fn mjx_cuadro(&mut self, m: &mut Motor3d, dt: f32) {
        let quiere = self.mjx_quiere();
        if quiere && !self.mjx.prendida { self.mjx_prender(); } else if !quiere && self.mjx.prendida { self.mjx_apagar(); }
        // (se entró o se salió del VR: la otra cámara)
        else if quiere && self.mjx.trasera != self.vr.on { self.mjx.trasera = self.vr.on; if let Some(a) = self.mjx.app.clone() { self.mjx.estado = a.prender(self.mjx.trasera); } }
        if !self.mjx.prendida { return; }
        if self.mjx.vista.is_none() && !self.mjx.err { if let Some(paq) = self.paq.as_mut() {
            match ManosJx::cargar(paq, &mut self.mjx.ya) { Ok((v, e)) => { if m.cargar(&e).is_ok() { self.mjx.vista = Some(v); } else { self.mjx.err = true; } } Err(e) => { self.mjx.err = true; self.avisar(format!("Manos con la cámara: {e}")); } }
        } }
        // (los hombros del modelo, una vez: para que en el VR la mano no pase del largo del brazo)
        if self.mjx.vr.hombros.is_none() { if let Some(v) = self.mjx.vista.as_mut() { self.mjx.vr.hombros = v.hombros(); } }
        // (en el VR con las manos el cuerpo es de gorila: los ojos a 1,05 m del piso; al salir, como estaban)
        let gorila = self.vr.on && self.mjx.trasera;
        if gorila && self.mjx.vr.alto_ant.is_none() { self.mjx.vr.alto_ant = Some(self.jug.ojo_alto); self.jug.ojo_alto = VR_ALTO; }
        else if !gorila { if let Some(a) = self.mjx.vr.alto_ant.take() { self.jug.ojo_alto = a; } }
        self.mjx.t_estado -= dt;
        if self.mjx.t_estado <= 0.0 { self.mjx.t_estado = 0.5; if let Some(a) = self.mjx.app.clone() {
            let e = a.estado(); self.mjx.estado = if e == "permiso" { a.prender(self.mjx.trasera) } else { e };
        } }
        let (pinza, fresco) = match self.mjx.salida.lock() { Ok(s) => (s.pinza, s.t.map(|t| t.elapsed().as_secs_f32() < 0.4).unwrap_or(false)), Err(_) => (false, false) };
        let pinza = pinza && fresco;
        if pinza && !self.mjx.pinza { self.usar(); }
        self.mjx.pinza = pinza;
    }
    /// la vista chica (arriba, un poco a la izquierda del medio): tus manos como puntos (como un espejo), lo que pasa con la
    /// cámara y cuánto tarda el motor
    pub(super) fn mjx_hud(&self, l: &Letras, u: &mut Vec<f32>, wf: f32, hf: f32, t: f32) {
        if !self.mjx.prendida || self.jg.sin_hud() { return; }
        let (bw, bh) = (hf * 0.24, hf * 0.18); let (x0, y0) = (wf * 0.5 - bw * 1.15, hf * 0.02);
        l.caja(u, x0, y0, bw, bh, hf * 0.012, [0.02, 0.03, 0.05, 0.55]);
        let (txt, ms, cps, err) = match self.mjx.salida.lock() { Ok(s) => {
            // (la de frente, como un espejo; la de atrás, como la ves)
            for (der, p) in &s.img { let c = if *der { [0.3, 0.85, 1.0, 0.95] } else { [1.0, 0.65, 0.25, 0.95] };
                for (i, q) in p.iter().enumerate() { let r = if i == 0 { hf * 0.006 } else { hf * 0.0035 }; let x = q[0].clamp(0.0, 1.0); l.disco(u, x0 + (if s.trasera { x } else { 1.0 - x }) * bw, y0 + q[1].clamp(0.0, 1.0) * bh, r, c); } }
            (if s.img.is_empty() { "" } else if s.pinza { "pinza: usar" } else { "" }.to_string(), s.ms, s.cps, s.error.clone()) }
            Err(_) => (String::new(), 0.0, 0.0, None) };
        let estado = if let Some(e) = err { format!("motor: {e}") } else { match self.mjx.estado.as_str() {
            "permiso" => "Falta el permiso de la cámara".to_string(), "sin permiso" => "Sin permiso de la cámara (Ajustes del celular)".to_string(),
            "abriendo" | "ok" | "" => "Abriendo la cámara…".to_string(), "viendo" => if txt.is_empty() { format!("{ms:.0} ms · {cps:.0} cps") } else { format!("{txt} · {ms:.0} ms") },
            e => e.to_string() } };
        let tt = t * 0.55; l.texto_sombra(u, x0 + hf * 0.008, y0 + bh + hf * 0.004, tt, [1.0, 1.0, 1.0, 0.9], &estado);
    }
}

// ---------------- el VR con tus manos (vr.js): caminar con las manos, agarrar, trepar y empujar ----------------
// Con el celular en el casco, la cámara de atrás mira para adelante, hacia tus manos. El cuerpo es de gorila (los ojos a
// 1,05 m del piso, así las manos llegan al suelo sin agacharse) y los brazos son largos (Ajustes → Controles: largo de los
// brazos), con los hombros en el cuerpo y la mano que no pasa del largo del brazo. Con ellas:
//  - caminar con las manos, como en los juegos de gorilas: una mano que toca el piso, una pared o un techo se queda
//    pegada donde tocó; empujar mueve el cuerpo para el otro lado y al soltar salís con el envión (saltos y trepadas).
//    Sólo se empuja: alejar la mano de lo que tocaste la suelta;
//  - agarrar: cerrar la mano (puño) a menos de 13 cm de cualquier punto de algo que se mueva (props, NPCs —pasan a muñeco
//    de trapo—) lo agarra de ese punto (sigue a tu mano y gira con ella) y abrirla lo suelta con el envión de la mano;
//  - agarrarse: cerrar la mano cerca de algo que no se levanta (una pared, un borde, el piso, un prop congelado) agarra la
//    mano ahí: además de empujar, tira (para trepar); abrirla suelta;
//  - empujar: la mano abierta que se mueve rápido contra algo le pasa su velocidad.
use jxjuego::celu_ik as ik;

/// los ojos del gorila (m del piso), el radio de la mano y el hombro del cuerpo respecto de los ojos (abajo y atrás)
const VR_ALTO: f32 = 1.05; const VR_RADIO: f32 = 0.05; const VR_HOMBRO: [f32; 3] = [0.0, -0.1, -0.07];
/// los dedos (de a 4 puntos) para la mano en el mundo
const DEDOS_IDS: [[usize; 4]; 5] = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

/// dónde quedó pegada una mano: el punto, hacia afuera de lo que tocó, si además tira (el puño cerrado) y, si es algo
/// que se mueve, de qué cuerpo y en qué punto suyo
#[derive(Clone, Copy, Debug)]
struct Ancla { p: [f32; 3], n: [f32; 3], agarre: bool, b: Option<u32>, pl: [f64; 3] }
/// lo que tiene agarrado una mano: el cuerpo, el punto suyo agarrado, el giro respecto de la mano y, si es una parte de un
/// muñeco, lo que pesaba (mientras está en la mano pesa 20 veces más en sus uniones: así manda la mano)
#[derive(Clone, Copy, Debug)]
struct Agarrado { b: u32, pl: [f64; 3], qrel: [f32; 4], inv: Option<(f64, [f64; 3])>, persona: bool }
/// cada mano en el VR
#[derive(Clone, Debug)]
struct VrMano {
    vis: bool, perdida: f32, off: Option<[f32; 3]>, off_m: [f32; 3], pts: [[f32; 3]; PUNTOS], pts_m: [[f32; 3]; PUNTOS],
    anc: Option<Ancla>, ag: Option<Agarrado>, p_ant: Option<[f32; 3]>, vel: [f32; 3], cierre: f32, q_mano: [f32; 4], cerrada_ant: bool,
}
impl Default for VrMano {
    fn default() -> Self { VrMano { vis: false, perdida: 9.0, off: None, off_m: [0.0; 3], pts: [[0.0; 3]; PUNTOS], pts_m: [[0.0; 3]; PUNTOS], anc: None, ag: None, p_ant: None, vel: [0.0; 3], cierre: 0.0, q_mano: [0.0, 0.0, 0.0, 1.0], cerrada_ant: false } }
}
/// lo del VR con las manos: las dos manos, la velocidad del cuerpo cuando lo mueven las manos, cuántas están pegadas, el
/// alto de los ojos de antes (para volver), los hombros del modelo y el último cuadro leído
#[derive(Default)]
pub struct VrManos { manos: [VrMano; 2], v_cuerpo: [f32; 3], anclas: usize, alto_ant: Option<f32>, hombros: Option<[([f32; 3], f32); 2]>, ult: Option<std::time::Instant> }

fn sumar(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
fn restar(a: [f32; 3], b: [f32; 3]) -> [f32; 3] { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
fn por(a: [f32; 3], k: f32) -> [f32; 3] { [a[0] * k, a[1] * k, a[2] * k] }
fn punto(a: [f32; 3], b: [f32; 3]) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
fn largo3(a: [f32; 3]) -> f32 { punto(a, a).sqrt() }
fn unit(a: [f32; 3]) -> [f32; 3] { let l = largo3(a); if l > 1e-9 { por(a, 1.0 / l) } else { a } }
fn a64(a: [f32; 3]) -> [f64; 3] { [a[0] as f64, a[1] as f64, a[2] as f64] }
fn a32(a: [f64; 3]) -> [f32; 3] { [a[0] as f32, a[1] as f32, a[2] as f32] }
fn q32(q: [f64; 4]) -> [f32; 4] { [q[0] as f32, q[1] as f32, q[2] as f32, q[3] as f32] }
/// de la cámara de atrás (x derecha, y abajo, z adelante) a la cabeza del juego (x izquierda, y arriba, z adelante)
fn de_cam(v: [f32; 3]) -> [f32; 3] { [-v[0], -v[1], v[2]] }
/// las 26 direcciones de un cubo (caras, aristas y esquinas): los rayos desde la palma para agarrar
fn dirs26() -> Vec<[f32; 3]> { let mut v = vec![]; for x in [-1.0f32, 0.0, 1.0] { for y in [-1.0f32, 0.0, 1.0] { for z in [-1.0f32, 0.0, 1.0] { if x != 0.0 || y != 0.0 || z != 0.0 { v.push(unit([x, y, z])); } } } } v }

impl Juego {
    /// los ojos del jugador ahora (sin el balanceo)
    fn vr_ojo(&self) -> [f32; 3] { [self.jug.pos[0], self.jug.pos[1] - 0.95 + self.jug.ojo_alto, self.jug.pos[2]] }
    /// el largo de los brazos (Ajustes, 1 a 2,2) y lo que sale de eso: hasta dónde llega la mano desde el hombro, cuánto se
    /// estiran los brazos del modelo y cuánto más grande la mano (vrBrazosMedidas)
    fn vr_brazos(&self) -> Option<(f32, f32, f32)> {
        let h = self.mjx.vr.hombros?; let k = self.aj.vr_brazos as f32 / 100.0;
        let largo = (h[0].1 + h[1].1) / 2.0; let hombro = largo3(sumar(h[0].0, VR_HOMBRO));
        let alcance = k * 0.6 + (k - 1.0) * hombro + 0.05;
        Some((alcance * 0.995, alcance / largo.max(0.1), 1.0 + (k - 1.0) * 0.5))
    }
    /// lo nuevo del motor (vrManosLeer): dónde está cada mano respecto de los ojos y sus 21 puntos respecto de la palma,
    /// girados con la cabeza de ese momento (así una mano quieta queda quieta en el mundo aunque gires la cabeza)
    fn vr_leer(&mut self, dt: f32) {
        let (manos, cierres, t, atras) = match self.mjx.salida.lock() { Ok(s) => (s.manos.clone(), s.cierres.clone(), s.t, s.trasera), Err(_) => return };
        let fresco = atras && t.map(|t| t.elapsed().as_secs_f32() < 0.35).unwrap_or(false);
        let nuevo = fresco && t != self.mjx.vr.ult; if nuevo { self.mjx.vr.ult = t; }
        let der = if fresco { manos.iter().position(|m| m.derecha) } else { None };
        let izq = if fresco { manos.iter().enumerate().position(|(k, m)| !m.derecha && Some(k) != der) } else { None };
        let kb = self.aj.vr_brazos as f32 / 100.0; let esc = 1.0 + (kb - 1.0) * 0.5; let k = 1.0 - (-dt * 30.0).exp();
        let q = qcam(self.jug.yaw, self.jug.pitch);
        for (lado, cual) in [(0usize, der), (1, izq)] {
            let l = &mut self.mjx.vr.manos[lado];
            let Some(i) = cual else { l.perdida += dt; if l.perdida > 0.25 { l.vis = false; } continue };
            l.perdida = 0.0; let m = &manos[i];
            if nuevo || l.off.is_none() {
                let mut c = [0.0f32; 3]; for j in [0, 5, 9, 13, 17] { for e in 0..3 { c[e] += m.mundo[j][e] / 5.0; } }
                // (la cámara está unos 8 cm delante de los ojos; los brazos de gorila alargan lo que se aleja de la cabeza)
                l.off_m = ik::qrot(q, sumar([0.0, -0.02, 0.08], por(de_cam(m.posicion), kb)));
                for j in 0..PUNTOS { l.pts_m[j] = ik::qrot(q, por(de_cam(restar(m.mundo[j], c)), esc)); }
                l.cierre = cierres.get(i).copied().unwrap_or(0.0);
            }
            match (l.off, l.vis) { (Some(o), true) => { l.off = Some(sumar(o, por(restar(l.off_m, o), k))); for j in 0..PUNTOS { l.pts[j] = sumar(l.pts[j], por(restar(l.pts_m[j], l.pts[j]), k)); } }
                _ => { l.off = Some(l.off_m); l.pts = l.pts_m; } }
            l.vis = true;
            // (la orientación de la mano, para lo que se agarra: dedos —muñeca → medio— e índice —meñique → índice—)
            let f = unit(restar(l.pts[9], l.pts[0])); let i0 = restar(l.pts[5], l.pts[17]); let ii = unit(restar(i0, por(f, punto(i0, f))));
            if punto(f, f) > 0.5 && punto(ii, ii) > 0.5 { l.q_mano = ik::q_base(ii, ik::cruz(f, ii), f); }
        }
    }
    /// la mano no pasa del largo del brazo: estirado del todo, queda en la punta (vrLimitarBrazos)
    fn vr_limitar(&mut self, ojo: [f32; 3]) {
        let (Some((alcance, _, _)), Some(h)) = (self.vr_brazos(), self.mjx.vr.hombros) else { return };
        let qc = qcam(self.jug.yaw, 0.0);
        for (lado, l) in self.mjx.vr.manos.iter_mut().enumerate() {
            let Some(off) = l.off else { continue }; if !l.vis { continue; }
            let s = sumar(ojo, ik::qrot(qc, sumar(h[lado].0, VR_HOMBRO))); let d = restar(sumar(sumar(ojo, off), l.pts[0]), s); let len = largo3(d);
            if len > alcance { l.off = Some(restar(off, por(d, (len - alcance) / len))); }
        }
    }
    /// suelta lo agarrado (y, con `tirar`, con el envión de la mano)
    fn vr_soltar(&mut self, lado: usize, tirar: bool) {
        let l = &mut self.mjx.vr.manos[lado]; let Some(ag) = l.ag.take() else { return }; l.cerrada_ant = true; let vel = l.vel;
        if let Some(c) = self.fis.cuerpo_mut(ag.b) {
            if let Some((im, ii)) = ag.inv { c.inv_masa = im; c.inv_i = ii; }
            c.agarrado = false; c.despertar();
            if tirar { let v = por(vel, 1.2); let s = largo3(v); c.vel = a64(if s > 25.0 { por(v, 25.0 / s) } else { v }); }
        }
    }
    /// ¿se puede levantar con la mano? (lo congelado o fijo no: es de dónde agarrarse para trepar)
    fn vr_agarrable(&self, id: u32) -> bool {
        let npc = self.npcs.de_cuerpo(id).is_some();
        self.fis.cuerpo(id).map_or(false, |c| !c.muerto && !c.agarrado && (npc || (c.inv_masa > 0.0 && !c.congelado && c.masa < 1500.0)))
    }
    /// cada paso (antes del jugador): pegarse, empujar, soltarse y agarrar (vrPaso). True si el cuerpo lo movieron las manos
    /// (ese paso no camina ni cae)
    pub(super) fn vr_manos_paso(&mut self, dt: f32) -> bool {
        let activo = self.vr.on && self.mjx.prendida && self.mjx.trasera && self.jug.vida > 0.0 && self.vehs.jugador.is_none() && !self.jug.noclip && self.mapa.is_some();
        if !activo {
            for lado in 0..2 { self.vr_soltar(lado, false); self.mjx.vr.manos[lado].anc = None; }
            self.mjx.vr.anclas = 0; return false;
        }
        let dt = dt.clamp(1e-3, 0.05);
        self.vr_leer(dt);
        let ojo = self.vr_ojo(); self.vr_limitar(ojo);
        // 1) las manos pegadas: el cuerpo se corre lo que haga falta para que sigan donde tocaron
        let (mut suma, mut n) = ([0.0f32; 3], 0);
        for lado in 0..2 {
            let l = &mut self.mjx.vr.manos[lado];
            if !l.vis || l.ag.is_some() { l.anc = None; continue; }
            let Some(off) = l.off else { continue }; let t = sumar(ojo, off);
            let Some(mut a) = l.anc else { continue };
            // (agarrada de algo que se mueve —un prop congelado que alguien mueve—: el punto va con eso)
            if let Some(b) = a.b { match self.fis.cuerpo(b) { Some(c) => { a.p = a32([c.pos[0] + 0.0, c.pos[1], c.pos[2]]); let r = jxjuego::celu_ik::qrot(q32(c.q), a32(a.pl)); a.p = sumar(a.p, r); } None => { l.anc = None; continue } } }
            let o = restar(t, a.p);
            // (tocando sólo se empuja: alejarla la suelta; agarrada —el puño cerrado— también se tira)
            if (!a.agarre && punto(o, a.n) > 0.015) || largo3(o) > 0.45 { l.anc = None; continue; }
            l.anc = Some(a); suma = sumar(suma, restar(a.p, t)); n += 1;
        }
        if n > 0 {
            let Some(mp) = self.mapa.as_ref() else { return false };
            let mut v = por(suma, 1.0 / (n as f32 * dt)); let s = largo3(v); if s > 14.0 { v = por(v, 14.0 / s); }
            let x0 = self.jug.pos; self.jug.vel = v; self.jug.mover_chocar_ext(&mp.mundo, Some(&mut self.fis), dt);
            let k = 0.35; let mv = por(restar(self.jug.pos, x0), 1.0 / dt); self.mjx.vr.v_cuerpo = sumar(self.mjx.vr.v_cuerpo, por(restar(mv, self.mjx.vr.v_cuerpo), k));
            self.jug.vel = [0.0; 3];
        }
        // 2) las que tocan algo nuevo: un rayo de los ojos (que nunca están adentro de una pared) a la mano
        let ojo2 = self.vr_ojo();
        for lado in 0..2 {
            let (vis, anc, ag, off, vel) = { let l = &self.mjx.vr.manos[lado]; (l.vis, l.anc.is_some(), l.ag.is_some(), l.off, l.vel) };
            if !vis || anc || ag { continue; }
            let Some(off) = off else { continue }; let len = largo3(off); if len < 0.08 { continue; }
            let d = por(off, 1.0 / len);
            let Some(g) = self.mapa.as_ref().and_then(|mp| mp.mundo.rayo(ojo2, d, len + VR_RADIO)) else { continue };
            let nr = if punto(g.n, d) > 0.0 { por(g.n, -1.0) } else { g.n };
            let p = sumar(ojo2, por(d, (g.t - VR_RADIO).max(0.05)));
            self.mjx.vr.manos[lado].anc = Some(Ancla { p, n: nr, agarre: false, b: None, pl: [0.0; 3] });
            // (el golpecito: más fuerte cuanto más rápido llegó la mano)
            let s = largo3(vel); if s > 0.6 { self.sonido.tocar("CB_Impact", (s * 0.05).clamp(0.05, 0.3), 1.6, Some(p)); }
        }
        // 3) sin ninguna mano pegada, el cuerpo sale con el envión que traía (un poco más, como los gorilas)
        let anclas = self.mjx.vr.manos.iter().filter(|l| l.anc.is_some()).count();
        if self.mjx.vr.anclas > 0 && anclas == 0 {
            let mut v = por(self.mjx.vr.v_cuerpo, 1.15); let s = largo3(v); if s > 7.5 { v = por(v, 7.5 / s); }
            if s > 0.4 { self.jug.vel = v; self.jug.suelo = false; }
        }
        if anclas == 0 { self.mjx.vr.v_cuerpo = por(self.mjx.vr.v_cuerpo, 0.5); }
        self.mjx.vr.anclas = anclas;
        // 4) agarrar, soltar y empujar
        self.vr_agarrar(dt, ojo2);
        anclas > 0
    }
    /// dónde está la palma en el mundo (pegada: donde tocó)
    fn vr_palma(&self, lado: usize, ojo: [f32; 3]) -> Option<[f32; 3]> { let l = &self.mjx.vr.manos[lado]; l.anc.map(|a| a.p).or_else(|| l.off.map(|o| sumar(ojo, o))) }
    fn vr_agarrar(&mut self, dt: f32, ojo: [f32; 3]) {
        let dirs = dirs26();
        for lado in 0..2 {
            if !self.mjx.vr.manos[lado].vis { self.vr_soltar(lado, true); self.mjx.vr.manos[lado].p_ant = None; continue; }
            let Some(p) = self.vr_palma(lado, ojo) else { continue };
            let (antes, cerrada, cerrada_ant) = {
                let l = &mut self.mjx.vr.manos[lado];
                if let Some(pa) = l.p_ant { let k = 0.4; let v = por(restar(p, pa), 1.0 / dt); l.vel = sumar(l.vel, por(restar(v, l.vel), k)); }
                let antes = l.p_ant; l.p_ant = Some(p);
                let tira = l.ag.is_some() || l.anc.map_or(false, |a| a.agarre);
                let cerrada = l.cierre > if tira { 0.42 } else { 0.62 };
                // (abrir la mano suelta de donde estaba agarrada)
                if !cerrada && l.anc.map_or(false, |a| a.agarre) { l.anc = None; }
                (antes, cerrada, l.cerrada_ant)
            };
            if let Some(ag) = self.mjx.vr.manos[lado].ag {
                if !cerrada || self.fis.cuerpo(ag.b).is_none() { self.vr_soltar(lado, true); continue; }
                // (sigue a la mano: el punto agarrado va adonde está la palma y gira con ella; lo demás cuelga de ese punto. A un
                // muñeco de trapo no se lo gira con la mano —pelearía con sus articulaciones—: cuelga del punto agarrado)
                let qm = ik::qmul(self.mjx.vr.manos[lado].q_mano, ag.qrel);
                if let Some(c) = self.fis.cuerpo_mut(ag.b) {
                    c.agarrado = true; c.congelado = false; c.despertar();
                    if !ag.persona { let mut dq = ik::qmul(qm, ik::qconj(q32(c.q))); if dq[3] < 0.0 { dq = [-dq[0], -dq[1], -dq[2], -dq[3]]; } let k = 2.0 / dt * 0.35; c.ang = a64([dq[0] * k, dq[1] * k, dq[2] * k]); }
                    else { c.ang = [c.ang[0] * 0.92, c.ang[1] * 0.92, c.ang[2] * 0.92]; }
                    let r = ik::qrot(q32(c.q), a32(ag.pl)); let gp = sumar(a32(c.pos), r); let ang = a32(c.ang);
                    let mut v = restar(por(restar(p, gp), (1.0 / dt).min(16.0)), ik::cruz(ang, r)); let s = largo3(v); if s > 30.0 { v = por(v, 30.0 / s); }
                    c.vel = a64(v);
                }
                continue;
            }
            if cerrada && !cerrada_ant {
                // (la mano que estaba tocando algo fijo se agarra ahí mismo: ahora también tira)
                if let Some(a) = self.mjx.vr.manos[lado].anc.as_mut() { a.agarre = true; self.mjx.vr.manos[lado].cerrada_ant = cerrada; continue; }
                // lo que se levanta: el punto más cercano a la palma (13 cm), con rayos en las 26 direcciones de un cubo; si no,
                // de dónde agarrarse para trepar (lo fijo, lo congelado, lo muy pesado)
                let mut mejor: Option<(u32, [f32; 3], f32)> = None; let mut trepar: Option<(f32, [f32; 3], [f32; 3], Option<u32>)> = None;
                if let Some(mp) = self.mapa.as_ref() { for d in &dirs {
                    let Some(g) = self.fis.rayo(&mp.mundo, a64(p), a64(*d), 0.13, &[]) else { continue };
                    let t = g.t as f32;
                    match g.cuerpo {
                        Some(b) if self.vr_agarrable(b) => {
                            if mejor.map_or(true, |m| t < m.2) { mejor = Some((b, sumar(p, por(*d, t)), t)); } }
                        b => { if trepar.map_or(true, |m| t < m.0) { let n = a32(g.n); let n = if punto(n, *d) > 0.0 { por(n, -1.0) } else { n };
                            let b = b.filter(|id| self.fis.cuerpo(*id).map_or(false, |c| c.inv_masa > 0.0 || c.congelado)); trepar = Some((t, *d, n, b)); } }
                    }
                } }
                // (la palma ya adentro de algo —los rayos desde adentro no tocan su superficie—: lo que se levanta más cerca, a
                // menos de 20 cm de su centro)
                if mejor.is_none() {
                    let cerca = self.fis.cuerpos.iter().filter(|c| { let d = restar(a32(c.pos), p); punto(d, d) < 0.04 }).map(|c| (c.id, largo3(restar(a32(c.pos), p))))
                        .filter(|(id, _)| self.vr_agarrable(*id)).min_by(|a, b| a.1.total_cmp(&b.1));
                    if let Some((id, _)) = cerca { mejor = Some((id, p, 0.0)); trepar = None; }
                }
                if let Some((b0, gp, _)) = mejor {
                    // (un NPC vivo pasa a muñeco de trapo y se agarra la parte del cuerpo más cercana, de su borde)
                    let mut b = b0; let mut gp = gp;
                    if self.npcs.de_cuerpo(b0).is_some() { b = self.npcs.agarrar(b0, p, &mut self.fis); if let Some(c) = self.fis.cuerpo(b) { let cp = a32(c.pos); let d = restar(p, cp); let l = largo3(d); gp = if l > 0.06 { sumar(cp, por(d, 0.06 / l)) } else { p }; } }
                    let qm = self.mjx.vr.manos[lado].q_mano;
                    if let Some(c) = self.fis.cuerpo_mut(b) {
                        let persona = c.unido && c.grupo != 0;
                        let pl = a64(ik::qrot(ik::qconj(q32(c.q)), restar(gp, a32(c.pos)))); let qrel = ik::qmul(ik::qconj(qm), q32(c.q));
                        let inv = if persona { let v = (c.inv_masa, c.inv_i); c.inv_masa *= 0.05; c.inv_i = [c.inv_i[0] * 0.05, c.inv_i[1] * 0.05, c.inv_i[2] * 0.05]; Some(v) } else { None };
                        c.agarrado = true; c.congelado = false; c.despertar();
                        let l = &mut self.mjx.vr.manos[lado]; l.ag = Some(Agarrado { b, pl, qrel, inv, persona }); l.anc = None;
                    }
                    self.sonido.tocar("Click", 0.25, 1.3, Some(p));
                } else if let Some((t, d, n, b)) = trepar {
                    let pp = sumar(p, por(d, (t - VR_RADIO).max(0.0)));
                    let pl = b.and_then(|id| self.fis.cuerpo(id)).map(|c| a64(ik::qrot(ik::qconj(q32(c.q)), restar(pp, a32(c.pos))))).unwrap_or([0.0; 3]);
                    self.mjx.vr.manos[lado].anc = Some(Ancla { p: pp, n, agarre: true, b, pl });
                    self.sonido.tocar("CB_Impact", 0.12, 1.6, Some(pp));
                }
            }
            self.mjx.vr.manos[lado].cerrada_ant = cerrada;
            // empujar: la mano abierta que se mueve rápido contra algo le pasa su velocidad (acercarse despacio no lo mueve)
            let vel = self.mjx.vr.manos[lado].vel;
            if let (Some(a), false, true) = (antes, cerrada, largo3(vel) > 0.8) {
                let d = restar(p, a); let len = largo3(d);
                if len > 0.004 { let d = por(d, 1.0 / len);
                    let golpe = self.mapa.as_ref().and_then(|mp| self.fis.rayo(&mp.mundo, a64(a), a64(d), (len + VR_RADIO) as f64, &[]));
                    if let Some(b) = golpe.and_then(|g| g.cuerpo) { if let Some(c) = self.fis.cuerpo_mut(b) { if c.inv_masa > 0.0 && !c.agarrado && c.masa < 1500.0 {
                        c.congelado = false; c.despertar();
                        let vn = punto(vel, d) - 0.8 - punto(a32(c.vel), d); if vn > 0.0 { let k = (2.0 / (c.masa as f32 / 20.0).max(1.0)).clamp(0.15, 1.0); c.vel = a64(sumar(a32(c.vel), por(d, vn * k))); }
                    } } }
                }
            }
        }
    }
    /// lo que hace falta para dibujar las manos en el VR: las manos en el mundo, el rumbo y los brazos de gorila
    pub(super) fn vr_brazos_dibujo(&self, ojo: [f32; 3]) -> Option<([Option<jxjuego::vista::manos_vista::ManoMundo>; 2], f32, f32, f32)> {
        if !self.mjx.trasera { return None; }
        let (_, kb, km) = self.vr_brazos().unwrap_or((0.0, 1.0, 1.0)); Some((self.vr_manos_mundo(ojo), self.jug.yaw, kb, km))
    }
    /// (para las pruebas) cuántas manos están pegadas, si cada una tiene algo agarrado y dónde está cada palma
    pub fn vr_estado(&self) -> (usize, [bool; 2], [Option<[f32; 3]>; 2]) {
        let ojo = self.vr_ojo();
        (self.mjx.vr.manos.iter().filter(|l| l.anc.is_some()).count(), [self.mjx.vr.manos[0].ag.is_some(), self.mjx.vr.manos[1].ag.is_some()], [self.vr_palma(0, ojo), self.vr_palma(1, ojo)])
    }
    /// las manos del VR para dibujar: cada lado con su mano en el mundo (pegada: donde tocó) o None si no se ve
    pub(super) fn vr_manos_mundo(&self, ojo: [f32; 3]) -> [Option<jxjuego::vista::manos_vista::ManoMundo>; 2] {
        let mut r = [None, None];
        for (lado, l) in self.mjx.vr.manos.iter().enumerate() {
            if !l.vis { continue; } let Some(p) = self.vr_palma(lado, ojo) else { continue };
            let mut dedos = [[0.0f32; 3]; 15];
            for (d, ids) in DEDOS_IDS.iter().enumerate() { for j in 0..3 { dedos[d * 3 + j] = unit(restar(l.pts[ids[j + 1]], l.pts[ids[j]])); } }
            r[lado] = Some(jxjuego::vista::manos_vista::ManoMundo { w: sumar(p, l.pts[0]), f: unit(restar(l.pts[9], l.pts[0])), i: unit(restar(l.pts[5], l.pts[17])), dedos });
        }
        r
    }
}
