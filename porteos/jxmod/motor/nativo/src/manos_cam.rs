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
pub struct Salida { pub manos: Vec<Seguida>, pub img: Vec<(bool, [[f32; 2]; PUNTOS])>, pub pinza: bool, pub t: Option<std::time::Instant>, pub ms: f32, pub cps: f32, pub error: Option<String> }

/// lo de las manos con la cámara
#[derive(Default)]
pub struct Mjx {
    pub app: Option<Arc<dyn CamApp>>,
    pub salida: Arc<Mutex<Salida>>,
    /// prendida (la cámara pedida y el hilo corriendo) y lo que lo frena
    prendida: bool, parar: Option<Arc<AtomicBool>>,
    /// las manos de primera persona (se cargan la primera vez) y si no se pudieron cargar
    vista: Option<ManosJx>, ya: jxjuego::vista::Cargados, err: bool,
    /// lo que dice la cámara («permiso», «viendo»…), cada cuánto se mira, y la pinza del cuadro anterior
    estado: String, t_estado: f32, pinza: bool,
    /// si en este cuadro se dibujaron (para la vista chica)
    pub dibujadas: bool,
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
                s.t = Some(std::time::Instant::now()); s.ms = if s.ms == 0.0 { ms } else { s.ms * 0.9 + ms * 0.1 }; s.error = None;
            }
            n += 1; let dt = tc.elapsed().as_secs_f32(); if dt >= 1.0 { if let Ok(mut s) = sal.lock() { s.cps = n as f32 / dt; } n = 0; tc = std::time::Instant::now(); }
        });
        if !hubo { std::thread::sleep(std::time::Duration::from_millis(4)); }
    }
}

/// las manos de primera persona copiando las tuyas (en lugar de la vista del arma Manos); false si no hay ninguna a la
/// vista (entonces va la de siempre). Va con los campos sueltos: se llama con el mapa prestado
pub(super) fn dibujar(mj: &mut Mjx, arma_raiz: &mut Option<jxmotor::mat::M4>, cam: [f32; 3], cq: [f32; 4], dt: f32, items: &mut Vec<jxmotor::escena::ItemDin>) -> bool {
    mj.dibujadas = false;
    if !mj.prendida { return false; }
    let manos = match mj.salida.lock() { Ok(s) if s.t.map(|t| t.elapsed().as_secs_f32() < 0.4).unwrap_or(false) => s.manos.clone(), _ => vec![] };
    let Some(v) = mj.vista.as_mut() else { return false };
    if !v.posar(cam, cq, &manos, dt) { return false; }
    v.items(items); *arma_raiz = Some(v.v.raiz); mj.dibujadas = true; true
}

impl Juego {
    /// ¿tienen que andar? Prendido en Ajustes, en una partida, con el arma Manos, a pie y vivo (y sin la pausa ni el VR)
    fn mjx_quiere(&self) -> bool {
        self.aj.manos_cam && self.mapa.is_some() && self.armas.def().n == "Hands" && self.vehs.jugador.is_none() && self.jug.vida > 0.0 && !self.ini.pz.abierta && !self.vr.on
    }
    fn mjx_prender(&mut self) {
        self.mjx.prendida = true;
        if !cfg!(all(target_os = "android", target_arch = "aarch64")) { self.avisar("Las manos con la cámara andan en los celulares de 64 bits".into()); return; }
        let Some(app) = self.mjx.app.clone() else { return };
        self.mjx.estado = app.prender(false); self.mjx.t_estado = 0.5;
        if self.mjx.estado == "sin cámara" { self.avisar("Este celular no tiene cámara de frente".into()); return; }
        if let Ok(mut s) = self.mjx.salida.lock() { *s = Salida::default(); }
        #[cfg(all(target_os = "android", target_arch = "aarch64"))]
        if self.mjx.parar.is_none() {
            let parar = Arc::new(AtomicBool::new(false)); let (sal, p2) = (self.mjx.salida.clone(), parar.clone());
            if std::thread::Builder::new().name("jxmod-manos".into()).spawn(move || hilo_motor(app, sal, p2)).is_ok() { self.mjx.parar = Some(parar); }
        }
    }
    fn mjx_apagar(&mut self) {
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
        if !self.mjx.prendida { return; }
        if self.mjx.vista.is_none() && !self.mjx.err { if let Some(paq) = self.paq.as_mut() {
            match ManosJx::cargar(paq, &mut self.mjx.ya) { Ok((v, e)) => { if m.cargar(&e).is_ok() { self.mjx.vista = Some(v); } else { self.mjx.err = true; } } Err(e) => { self.mjx.err = true; self.avisar(format!("Manos con la cámara: {e}")); } }
        } }
        self.mjx.t_estado -= dt;
        if self.mjx.t_estado <= 0.0 { self.mjx.t_estado = 0.5; if let Some(a) = self.mjx.app.clone() {
            let e = a.estado(); self.mjx.estado = if e == "permiso" { a.prender(false) } else { e };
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
            for (der, p) in &s.img { let c = if *der { [0.3, 0.85, 1.0, 0.95] } else { [1.0, 0.65, 0.25, 0.95] };
                for (i, q) in p.iter().enumerate() { let r = if i == 0 { hf * 0.006 } else { hf * 0.0035 }; l.disco(u, x0 + (1.0 - q[0].clamp(0.0, 1.0)) * bw, y0 + q[1].clamp(0.0, 1.0) * bh, r, c); } }
            (if s.img.is_empty() { "" } else if s.pinza { "pinza: usar" } else { "" }.to_string(), s.ms, s.cps, s.error.clone()) }
            Err(_) => (String::new(), 0.0, 0.0, None) };
        let estado = if let Some(e) = err { format!("motor: {e}") } else { match self.mjx.estado.as_str() {
            "permiso" => "Falta el permiso de la cámara".to_string(), "sin permiso" => "Sin permiso de la cámara (Ajustes del celular)".to_string(),
            "abriendo" | "ok" | "" => "Abriendo la cámara…".to_string(), "viendo" => if txt.is_empty() { format!("{ms:.0} ms · {cps:.0} cps") } else { format!("{txt} · {ms:.0} ms") },
            e => e.to_string() } };
        let tt = t * 0.55; l.texto_sombra(u, x0 + hf * 0.008, y0 + bh + hf * 0.004, tt, [1.0, 1.0, 1.0, 0.9], &estado);
    }
}
