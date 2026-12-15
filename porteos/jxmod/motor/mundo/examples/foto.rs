//! Fotos y medición sin celular (Mesa, EGL sin pantalla): recorre el mundo con dedos simulados, guarda PNGs y mide
//! cuánto tarda cada cuadro con OpenGL ES 2 (el motor de los celulares viejos).
//! uso: cargo run --release -p jx-mundo --example foto -- <carpeta> [ancho] [alto]
use glow::HasContext;
use jxmotor::gl2::Motor;
use khronos_egl as egl;
use mundo::juego::Juego;
use std::time::Instant;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let out = a.get(1).cloned().unwrap_or("/tmp/mundo_fotos".into());
    let (w, h) = (a.get(2).and_then(|x| x.parse().ok()).unwrap_or(1280i32), a.get(3).and_then(|x| x.parse().ok()).unwrap_or(590i32));
    std::fs::create_dir_all(&out).unwrap();
    let e = unsafe { egl::DynamicInstance::<egl::EGL1_5>::load_required() }.expect("libEGL");
    let d = unsafe { e.get_platform_display(0x31DD, egl::DEFAULT_DISPLAY, &[egl::ATTRIB_NONE]) }.expect("pantalla EGL");
    e.initialize(d).unwrap(); e.bind_api(egl::OPENGL_ES_API).unwrap();
    let cfg = e.choose_first_config(d, &[egl::SURFACE_TYPE, egl::PBUFFER_BIT, egl::RENDERABLE_TYPE, egl::OPENGL_ES2_BIT, egl::NONE]).ok().flatten()
        .or_else(|| e.choose_first_config(d, &[egl::NONE]).ok().flatten()).expect("config");
    let ctx = e.create_context(d, cfg, None, &[egl::CONTEXT_MAJOR_VERSION, 2, egl::NONE]).expect("contexto");
    e.make_current(d, None, None, Some(ctx)).unwrap();
    let gl = unsafe { glow::Context::from_loader_function(|s| e.get_proc_address(s).map_or(std::ptr::null(), |p| p as *const _)) };
    let placa = unsafe { gl.get_parameter_string(glow::RENDERER) };
    let fb = unsafe {
        let fb = gl.create_framebuffer().unwrap(); gl.bind_framebuffer(glow::FRAMEBUFFER, Some(fb));
        let c = gl.create_renderbuffer().unwrap(); gl.bind_renderbuffer(glow::RENDERBUFFER, Some(c)); gl.renderbuffer_storage(glow::RENDERBUFFER, glow::RGBA8, w, h);
        gl.framebuffer_renderbuffer(glow::FRAMEBUFFER, glow::COLOR_ATTACHMENT0, glow::RENDERBUFFER, Some(c));
        let z = gl.create_renderbuffer().unwrap(); gl.bind_renderbuffer(glow::RENDERBUFFER, Some(z)); gl.renderbuffer_storage(glow::RENDERBUFFER, glow::DEPTH_COMPONENT16, w, h);
        gl.framebuffer_renderbuffer(glow::FRAMEBUFFER, glow::DEPTH_ATTACHMENT, glow::RENDERBUFFER, Some(z)); fb
    };
    let t0 = Instant::now();
    let (mut j, esc) = Juego::nuevo();
    j.placa = placa.clone();
    let mut m = unsafe { Motor::nuevo(gl, mundo::juego::opciones()) }.expect("motor");
    unsafe { m.cargar(&esc) }.expect("cargar");
    println!("[mundo] armado y subido en {:.0} ms ({} KB de datos) en {placa}", t0.elapsed().as_secs_f32() * 1000.0, esc.datos.len() / 1024);
    let (wf, hf) = (w as f32, h as f32); let dt = 1.0 / 60.0;
    let mut filtro = unsafe { mundo::pantalla::Filtro::nuevo(&m.gl) }.expect("filtro");
    // IDIOMA=es|en|pt; el sonido de cada cuadro se junta acá (AUDIO=1: <carpeta>/audio.wav, para los videos)
    j.ajustes.idioma = mundo::textos::Idioma::de(&std::env::var("IDIOMA").unwrap_or_default()); j.aplicar_ajustes();
    let pcm = std::cell::RefCell::new(Vec::<i16>::new()); let resto = std::cell::Cell::new(0.0f64);
    let mut cuadro = |m: &mut Motor, j: &mut Juego| -> f32 {
        let t = Instant::now();
        j.paso(dt, wf, hf);
        let n = resto.get() + mundo::audio::HZ as f64 * dt as f64; let ni = n as usize; resto.set(n - ni as f64);
        pcm.borrow_mut().extend(j.sonido.sacar(ni));
        unsafe { mundo::pantalla::dibujar_todo(m, &mut filtro, j, Some(fb), w, h, std::env::var("SIN_HUD").is_err()); m.gl.finish(); }
        let ms = t.elapsed().as_secs_f32() * 1000.0; j.med.medir(dt.max(ms / 1000.0), ms); ms
    };
    let guardar = |m: &Motor, nombre: &str| unsafe {
        let mut px = vec![0u8; (w * h * 4) as usize];
        m.gl.bind_framebuffer(glow::FRAMEBUFFER, Some(fb));
        m.gl.read_pixels(0, 0, w, h, glow::RGBA, glow::UNSIGNED_BYTE, glow::PixelPackData::Slice(Some(&mut px)));
        let fila = (w * 4) as usize; let mut inv = vec![0u8; px.len()];
        for y in 0..h as usize { inv[y * fila..(y + 1) * fila].copy_from_slice(&px[(h as usize - 1 - y) * fila..(h as usize - y) * fila]); }
        let f = std::fs::File::create(format!("{out}/{nombre}.png")).unwrap();
        let mut enc = png::Encoder::new(std::io::BufWriter::new(f), w as u32, h as u32); enc.set_color(png::ColorType::Rgba); enc.set_depth(png::BitDepth::Eight);
        enc.write_header().unwrap().write_image_data(&inv).unwrap();
        println!("[mundo] {out}/{nombre}.png");
    };
    let wav = |nombre: &str| {
        if std::env::var("AUDIO").is_err() { return; }
        let d = pcm.borrow(); let mut b: Vec<u8> = vec![];
        let hz = mundo::audio::HZ; let len = (d.len() * 2) as u32;
        b.extend_from_slice(b"RIFF"); b.extend_from_slice(&(36 + len).to_le_bytes()); b.extend_from_slice(b"WAVEfmt "); b.extend_from_slice(&16u32.to_le_bytes());
        b.extend_from_slice(&1u16.to_le_bytes()); b.extend_from_slice(&1u16.to_le_bytes()); b.extend_from_slice(&hz.to_le_bytes()); b.extend_from_slice(&(hz * 2).to_le_bytes());
        b.extend_from_slice(&2u16.to_le_bytes()); b.extend_from_slice(&16u16.to_le_bytes()); b.extend_from_slice(b"data"); b.extend_from_slice(&len.to_le_bytes());
        for x in d.iter() { b.extend_from_slice(&x.to_le_bytes()); }
        std::fs::write(format!("{out}/{nombre}.wav"), b).unwrap(); println!("[mundo] {out}/{nombre}.wav ({:.1} s)", d.len() as f32 / hz as f32);
    };
    // PUERTA=1: camina por el camino del este hasta la puerta negra: la distorsión, el apagón y la vuelta al domo
    // (en <carpeta>/puerta/, a 30 cuadros por segundo, con su sonido)
    if std::env::var("PUERTA").is_ok() {
        std::fs::create_dir_all(format!("{out}/puerta")).unwrap(); j.fin_cine();
        j.x = 112.0; j.y = 0.0; j.yaw = 0.0; j.pitch = 2.0; for _ in 0..10 { cuadro(&mut m, &mut j); } pcm.borrow_mut().clear();
        j.teclas = [0.0, 1.0]; let mut k = 0;
        for i in 0..1500 {
            cuadro(&mut m, &mut j);
            if j.x < 20.0 { j.teclas = [0.0; 2]; }
            if i % 2 == 0 { guardar(&m, &format!("puerta/{k:04}")); k += 1; }
            if j.x < 20.0 && i > 200 && k > 60 && (i % 2 == 0) && j.t > 0.0 && k > 700 { break; }
        }
        wav("puerta"); return;
    }
    // CAP3=1: el capítulo 3 entero, a 30 cuadros por segundo con su sonido (en <carpeta>/cap3/): el portal, el camino,
    // el cruce (el fuego, las cenizas, Tom y Dippy, el domo de neuronas), la puerta, la sala, la pistola y la barra
    // CAMINAR=1: una caminata en el domo y afuera, a 30 cuadros por segundo, para ver la cámara viva (en <carpeta>/caminar/)
    if std::env::var("CAMINAR").is_ok() {
        std::fs::create_dir_all(format!("{out}/caminar")).unwrap(); j.saltar_a_libre(); j.cap2 = 4; pcm.borrow_mut().clear();
        j.x = 0.0; j.y = 3.0; j.yaw = 0.0; j.pitch = 0.0; for _ in 0..20 { cuadro(&mut m, &mut j); }
        let mut k = 0usize; let mut uno = |m: &mut Motor, j: &mut Juego, k: &mut usize| { cuadro(m, j); guardar(m, &format!("caminar/{:04}", *k)); *k += 1; };
        // adelante, girando despacio; después corre; después para y mira alrededor
        j.teclas = [0.0, 1.0]; for i in 0..180 { j.giro = [if i < 90 { 10.0 } else { -14.0 }, 0.0]; uno(&mut m, &mut j, &mut k); }
        j.giro = [0.0; 2]; for _ in 0..120 { uno(&mut m, &mut j, &mut k); }
        j.teclas = [0.0, 0.0]; for _ in 0..60 { uno(&mut m, &mut j, &mut k); }
        j.teclas = [1.0, 1.0]; for i in 0..120 { j.giro = [8.0 * (i as f32 * 0.05).sin(), 0.0]; uno(&mut m, &mut j, &mut k); }
        j.teclas = [0.0; 2]; j.giro = [0.0; 2]; for _ in 0..40 { uno(&mut m, &mut j, &mut k); }
        wav("caminar"); return;
    }
        if std::env::var("CAP3").is_ok() {
        use mundo::otro::{ARMA, PUERTA_X};
        std::fs::create_dir_all(format!("{out}/cap3")).unwrap(); j.saltar_a_libre(); j.cap2 = 4;
        let k = hf / 720.0; let mut n = 0usize; let mut i = 0usize;
        j.x = 127.0; j.y = 0.0; j.yaw = 0.0; j.pitch = 2.0; for _ in 0..30 { cuadro(&mut m, &mut j); } pcm.borrow_mut().clear();
        let mut uno = |m: &mut Motor, j: &mut Juego| { cuadro(m, j); if i % 2 == 0 { guardar(m, &format!("cap3/{n:04}")); n += 1; } i += 1; };
        let toca = |j: &mut Juego, x: f32, y: f32| { j.dedo_abajo(9, x, y, wf); j.dedo_arriba(9); };
        // (camina hasta la puerta, mira cómo se abre y se arma el camino, y entra)
        j.teclas = [0.0, 1.0]; while j.x < 135.5 { uno(&mut m, &mut j); }
        j.teclas = [0.0, 0.0]; for _ in 0..420 { uno(&mut m, &mut j); }
        if std::env::var("SOLO_PORTAL").is_ok() { wav("cap3"); return; }
        j.teclas = [0.0, 1.0]; let mut g = 0; while j.fase != mundo::juego::Fase::Cruce && g < 2000 { uno(&mut m, &mut j); g += 1; }
        j.teclas = [0.0, 0.0]; while j.fase == mundo::juego::Fase::Cruce { uno(&mut m, &mut j); if std::env::var("SOLO_CRUCE").is_ok() && j.fase_t > 7.0 { wav("cap3"); return; } }
        // (del otro lado: unos pasos por el camino; después, más cerca de la puerta)
        j.teclas = [0.0, 1.0]; for _ in 0..200 { uno(&mut m, &mut j); }
        j.teclas = [0.0, 0.0]; j.x = PUERTA_X - 2.7; j.y = 0.0; j.yaw = 0.0; j.pitch = 6.0; for _ in 0..40 { uno(&mut m, &mut j); }
        toca(&mut j, wf * 0.5, hf * 0.79); for _ in 0..240 { uno(&mut m, &mut j); }
        j.teclas = [0.0, 1.0]; while j.x < PUERTA_X + 2.2 { uno(&mut m, &mut j); }
        j.teclas = [0.0, 0.0]; for _ in 0..200 { uno(&mut m, &mut j); }
        // (a la pistola)
        j.teclas = [0.0, 1.0]; let mut g = 0; while j.x < ARMA.0 - 2.9 && g < 900 { uno(&mut m, &mut j); g += 1; }
        j.teclas = [0.0, 0.0]; for q in 0..30 { j.pitch = -q as f32 * 0.2; uno(&mut m, &mut j); }
        toca(&mut j, wf * 0.5, hf * 0.79); for _ in 0..120 { uno(&mut m, &mut j); }
        // (la barra: tocar el cuadro, elegir la pistola)
        let l = 76.0 * k; let (bx, by) = (wf - 28.0 * k - l, 22.0 * k); toca(&mut j, bx + l * 0.5, by + l * 0.5); for _ in 0..50 { uno(&mut m, &mut j); }
        toca(&mut j, bx - (l + 10.0 * k) + l * 0.5, by + l * 0.5); for _ in 0..110 { uno(&mut m, &mut j); }
        for c in 0..2u8 { j.probar_reposo(c); for _ in 0..[230, 260][c as usize] { uno(&mut m, &mut j); } }
        if std::env::var("SOLO_ARMA").is_ok() { wav("cap3"); return; }
        j.teclas = [0.0, 1.0]; for q in 0..90 { j.yaw += if q < 45 { 0.6 } else { -0.6 }; uno(&mut m, &mut j); }
        wav("cap3"); println!("[mundo] cap3: {n} cuadros"); return;
    }
    // BOT4=1: un bot juega el capítulo 4 entero con el Moldeador (VIDEO=1: guarda los cuadros en <carpeta>/bot4/): saca
    // el cubo y lo pone en el botón, baja por el tubo, arma el puente con tablas congeladas, sube la escalera de cubos
    // saltando, libera a Dippy con los dos cubos grandes, construye la escalera del Taller y escapa del Olvido
    if std::env::var("BOT4").is_ok() {
        use mundo::props::Prop;
        let video = std::env::var("VIDEO").is_ok(); std::fs::create_dir_all(format!("{out}/bot4")).unwrap();
        let (mut n, mut i) = (0usize, 0usize);
        let mut uno = |m: &mut Motor, j: &mut Juego| { cuadro(m, j); if video && i % 2 == 0 { guardar(m, &format!("bot4/{n:05}")); n += 1; } i += 1; };
        macro_rules! paso { ($k:expr) => { for _ in 0..$k { uno(&mut m, &mut j); } } }
        macro_rules! mirar { ($p:expr, $k:expr) => { for _ in 0..$k { j.c4_mirar_a($p[0], $p[1], $p[2]); uno(&mut m, &mut j); } } }
        macro_rules! estado { ($t:expr) => { let e = j.c4_estado().unwrap(); println!("[bot4] {:<28} etapa {} fulgores {} agarra {} pos [{:.1}, {:.1}, {:.2}] t {:.0}s", $t, e.0, e.1, e.2, e.4[0], e.4[1], e.4[2], j.t); } }
        // agarra lo que está en `p` (plano), lo lleva a `meta` con giro `g` y lo congela (o lo suelta)
        macro_rules! llevar { ($p:expr, $meta:expr, $g:expr, $congela:expr) => {{
            let objetivo: [f32; 3] = $meta; let desde: [f32; 3] = $p;
            mirar!(desde, 3); let ok = j.c4_apretar("moldear"); paso!(2);
            let agarra = j.c4_estado().unwrap().2;
            if agarra {
                // (el punto agarrado no es el centro: se apunta a meta + (punto - centro), con el giro ya puesto)
                j.c4_bot_fijar($g, None); paso!(25);
                let (pt, ce) = (j.c4_bot_agarrado().unwrap(), j.c4_bot_centro().unwrap());
                let mm = [objetivo[0] + pt[0] - ce[0], objetivo[1] + pt[1] - ce[1], objetivo[2] + pt[2] - ce[2]];
                let o = j.ojo(); let q = mundo::juego::w(mm[0], mm[1], mm[2]); let d = ((q[0]-o[0]).powi(2)+(q[1]-o[1]).powi(2)+(q[2]-o[2]).powi(2)).sqrt();
                j.c4_bot_fijar(None, Some(d)); let mut mm = mm;
                for q in 0..110 { j.c4_mirar_a(mm[0], mm[1], mm[2]); j.c4_bot_fijar($g, None); uno(&mut m, &mut j);
                    if q % 10 == 9 { if let (Some(pt), Some(ce)) = (j.c4_bot_agarrado(), j.c4_bot_centro()) { mm = [objetivo[0] + pt[0] - ce[0], objetivo[1] + pt[1] - ce[1], objetivo[2] + pt[2] - ce[2]];
                        let o = j.ojo(); let q = mundo::juego::w(mm[0], mm[1], mm[2]); j.c4_bot_fijar(None, Some(((q[0]-o[0]).powi(2)+(q[1]-o[1]).powi(2)+(q[2]-o[2]).powi(2)).sqrt())); } }
                    if std::env::var("DEPURA").is_ok() && q % 10 == 0 { let e = j.c4_estado().unwrap(); println!("[bot4]     q {q} agarra {} centro {:?} jugador {:?}", e.2, j.c4_bot_centro(), e.4); } }
                let f = j.c4_bot_centro().unwrap_or([0.0; 3]); let err = ((f[0]-objetivo[0]).powi(2)+(f[1]-objetivo[1]).powi(2)+(f[2]-objetivo[2]).powi(2)).sqrt();
                if $congela { j.c4_apretar("congelar"); } else { j.c4_apretar("moldear"); }
                println!("[bot4]   llevar {:?} -> centro {:?}: ok {} error {:.2} m", desde, objetivo, ok, err);
            } else { println!("[bot4]   llevar {:?}: NO AGARRÓ", desde); }
            paso!(20);
        }} }
        macro_rules! caminar { ($hasta:expr, $max:expr, $salta:expr) => {{ j.teclas = [0.0, 1.0]; let mut g = 0; while j.c4_estado().unwrap().4[0] < $hasta && g < $max { if $salta && g % 22 == 0 { j.c4_apretar("saltar"); } uno(&mut m, &mut j); g += 1; } j.teclas = [0.0; 2]; g }} }
        let cerca = |j: &Juego, p: Prop, x: f32, y: f32| j.c4_objetos().into_iter().filter(|o| o.0 == p && !o.2).min_by(|a, b| ((a.1[0]-x).powi(2)+(a.1[1]-y).powi(2)).total_cmp(&((b.1[0]-x).powi(2)+(b.1[1]-y).powi(2)))).map(|o| o.1);
        let desde: u8 = std::env::var("BOT4").ok().and_then(|x| x.parse().ok()).unwrap_or(0);
        // ---- Sala 03 ----
        if desde == 0 {
        j.c4_empezar(0, false); paso!(60); estado!("sala 03");
        paso!(560); let cubo = cerca(&j, Prop::Cubo, 230.0, 0.0).expect("el cubo del dispensador"); println!("[bot4] el cubo cayó en {:?}", cubo);
        let b = mundo::complejo::S3_BOTON; llevar!(cubo, [b.0, b.1, 1.4], None, false); paso!(90);
        estado!("cubo en el botón"); paso!(400);
        let tb = mundo::complejo::S3_TUBO; j.c4_poner(tb.0 - 2.6, tb.1, 0.0, 0.0); paso!(10); caminar!(tb.0 - 0.1, 400, false); paso!(30); estado!("adentro del tubo");
        paso!(760); estado!("después del tubo");
        }
        if desde == 1 { j.c4_empezar(1, false); paso!(30); }
        if desde <= 1 {
        // ---- Sala 04: el puente ----
        for k in 0..4 {
            let x = 1012.1 + k as f32 * 2.2; let borde = if k == 0 { 1010.4 } else { x - 1.3 };
            if k == 0 { j.c4_poner(borde, 0.0, 0.0, 0.0); } else { j.yaw = 0.0; j.pitch = 0.0; j.teclas = [0.0, 1.0]; let mut g = 0; while j.c4_estado().unwrap().4[0] < borde - 1.0 && g < 400 { uno(&mut m, &mut j); g += 1; } j.teclas = [0.0; 2]; }
            paso!(15); let e = j.c4_estado().unwrap(); println!("[bot4]   en el borde {:.1}: pie a {:.2}", e.4[0], e.4[2]);
            let t = cerca(&j, Prop::Tabla, borde, 3.0).expect("una tabla"); llevar!(t, [x, 0.0, 0.07], Some(0.0), true);
        }
        j.c4_poner(1010.0, 0.0, 0.0, 0.0); j.yaw = 0.0; j.pitch = 0.0; paso!(10); let g = caminar!(1021.0, 900, false); estado!(format!("cruzó el puente ({g} cuadros)"));
        caminar!(1043.5, 900, false); paso!(30); estado!("sala 05");
        }
        if desde == 2 { j.c4_empezar(2, false); paso!(30); }
        // ---- Sala 05: la escalera ----
        // (dos cubos grandes congelados de escalones de 1,5 m: se trepa saltando contra cada borde)
        let escalones = [(1055.4, 0.9), (1056.7, 2.4)];
        for (x, hh) in escalones { let c = cerca(&j, Prop::CuboGrande, 1050.0, 0.0).expect("un cubo grande"); j.c4_poner(1050.5, -2.0, 0.0, 0.0); paso!(5); llevar!(c, [x, 0.0, hh], Some(0.0), true); }
        // (sube como una persona: se acerca al escalón, salta empujando para adelante, frena arriba; al final trepa a la repisa)
        j.c4_poner(1052.6, 0.0, 0.0, 0.0); j.yaw = 0.0; j.pitch = 0.0; paso!(10);
        for (x, hh) in escalones.iter().map(|e| (e.0, e.1 + 0.6)).chain(std::iter::once((1059.2, 4.5))) {
            let mut g = 0; j.teclas = [0.0, 0.6];
            while j.c4_estado().unwrap().4[0] < x - 1.45 && g < 200 { uno(&mut m, &mut j); g += 1; }
            j.c4_apretar("saltar"); for _ in 0..40 { uno(&mut m, &mut j); }
            j.teclas = [0.0; 2]; paso!(20);
            let e = j.c4_estado().unwrap(); println!("[bot4]   escalón x {x} (arriba {hh:.2}): pie a {:.2} en x {:.2}", e.4[2], e.4[0]);
        }
        let g = caminar!(1059.5, 300, true); estado!(format!("subió a la repisa ({g} cuadros)"));
        caminar!(1061.0, 300, false); paso!(60); estado!("toca el fulgor 1"); paso!(if video { 720 } else { 0 }); j.c4_bot_saltar_recuerdo(); paso!(120); estado!("después del recuerdo 1");
        paso!(500); caminar!(1077.5, 1500, false); paso!(30); estado!("sala 06");
        // ---- Sala 06: la balanza ----
        paso!(380); j.c4_poner(1090.0, -5.0, 0.0, 30.0); paso!(10);
        let es = mundo::complejo::ESTANTE; llevar!([(es.0 + es.1) * 0.5, (es.2 + es.3) * 0.5, es.4 + 0.75], [mundo::complejo::BALANZA.0, mundo::complejo::BALANZA.1, 1.6], None, false); paso!(60);
        let co = mundo::complejo::COLUMNA; j.c4_poner(1092.0, 3.0, 0.0, 150.0); paso!(5); llevar!([(co.0 + co.1) * 0.5, (co.2 + co.3) * 0.5, co.4 + 0.75], [mundo::complejo::BALANZA.0 + 0.2, mundo::complejo::BALANZA.1, 2.6], None, false); paso!(120);
        estado!("los dos cubos en la balanza");
        // (el botón de pared: un cubo del dispensador)
        let bp = mundo::complejo::BOTON_PARED; j.c4_poner(1080.0, -1.8, 0.0, 180.0); mirar!([bp.0, bp.1, bp.2], 3); j.c4_apretar("moldear"); paso!(150);
        println!("[bot4] cubos chicos: {}", j.c4_objetos().iter().filter(|o| o.0 == Prop::Cubo).count());
        paso!(200); j.c4_poner(1095.0, 3.0, 0.0, 90.0); paso!(10); j.teclas = [0.0, 1.0]; paso!(80); j.teclas = [0.0; 2]; paso!(30); estado!("toca el fulgor 2");
        j.c4_bot_saltar_recuerdo(); paso!(120); paso!(600);
        j.c4_poner(1098.0, 0.0, 0.0, 0.0); paso!(10); caminar!(1111.5, 900, false); paso!(30); estado!("el taller");
        // ---- Sala 07: el Taller: la escalera de tablas creadas ----
        for k in 1..=7 {
            let (x, top) = (1135.5 + k as f32 * 0.95, k as f32 * 0.9);
            j.c4_poner(1131.5, 4.0, 0.0, 0.0); paso!(5); j.c4_mirar_a(1134.0, 4.0, 1.0); paso!(2);
            j.c4_apretar("crear"); paso!(3); j.c4_apretar("item2"); paso!(40);
            let t = cerca(&j, Prop::Tabla, 1134.0, 4.0).expect("la tabla creada"); llevar!(t, [x, 0.0, top - 0.06], Some(90.0), true);
        }
        for k in 1..=7 { let (x, top) = (1135.5 + k as f32 * 0.95, k as f32 * 0.9); j.c4_bot_poner(x, 0.0, top + 0.08, 0.0); paso!(20); let e = j.c4_estado().unwrap(); println!("[bot4]   escalón {k}: pie a {:.2} (tabla {:.2}) suelo {}", e.4[2], top, j.c4_bot_suelo()); }
        j.teclas = [0.0, 1.0]; for g in 0..120 { if g % 20 == 0 { j.c4_apretar("saltar"); } uno(&mut m, &mut j); } j.teclas = [0.0; 2]; estado!("al balcón");
        caminar!(1147.0, 300, false); paso!(40); estado!("toca el fulgor 3"); j.c4_bot_saltar_recuerdo(); paso!(60);
        // ---- la huida ----
        estado!("la huida"); let g = caminar!(1199.0, 3000, false); paso!(480); estado!(format!("final ({g} cuadros)"));
        println!("[bot4] cuadros guardados: {n}"); wav("bot4");
        return;
    }
    // BOT5=<etapa>: un bot juega el capítulo 5 (el dibujo): cae al papel, suelda tres reglas y cruza el río, arma una torre
    // de gomas soldadas y trepa a la puerta alta de la casa, sube la colina y, entre dos pasadas de la goma gigante, tiende un
    // puente de cuatro reglas soldadas hasta la isla del sol (VIDEO=1 AUDIO=1: cuadros y sonido en <carpeta>/bot5/)
    if let Some(desde) = std::env::var("BOT5").ok().and_then(|x| x.parse::<u8>().ok()) {
        use mundo::props::Prop;
        let video = std::env::var("VIDEO").is_ok(); std::fs::create_dir_all(format!("{out}/bot5")).unwrap();
        let (mut n, mut i) = (0usize, 0usize);
        let mut uno = |m: &mut Motor, j: &mut Juego| { cuadro(m, j); if video && i % 2 == 0 { guardar(m, &format!("bot5/{n:05}")); n += 1; } i += 1; };
        macro_rules! paso { ($k:expr) => { for _ in 0..$k { uno(&mut m, &mut j); } } }
        macro_rules! mirar { ($p:expr, $k:expr) => { for _ in 0..$k { j.c4_mirar_a($p[0], $p[1], $p[2]); uno(&mut m, &mut j); } } }
        macro_rules! estado { ($t:expr) => { let e = j.c4_estado().unwrap(); println!("[bot5] {:<30} etapa {} pos [{:.1}, {:.1}, {:.2}] t {:.0}s", $t, e.0, e.4[0], e.4[1], e.4[2], j.t); } }
        // lleva lo que está en `desde` (su centro) a que su centro quede en `meta`, con giro g; después suelta o UNE
        macro_rules! llevar { ($desde:expr, $meta:expr, $g:expr, $une:expr) => {{
            let objetivo: [f32; 3] = $meta; let desde: [f32; 3] = $desde;
            mirar!(desde, 3); j.c4_apretar("moldear"); paso!(2);
            if j.c4_estado().unwrap().2 {
                j.c4_bot_fijar(Some($g), None); paso!(20);
                let mut mm = objetivo;
                for q in 0..130 { j.c4_mirar_a(mm[0], mm[1], mm[2]); j.c4_bot_fijar(Some($g), None); uno(&mut m, &mut j);
                    if q % 10 == 9 { if let (Some(pt), Some(ce)) = (j.c4_bot_agarrado(), j.c4_bot_centro()) { mm = [objetivo[0] + pt[0] - ce[0], objetivo[1] + pt[1] - ce[1], objetivo[2] + pt[2] - ce[2]];
                        let o = j.ojo(); let qq = mundo::juego::w(mm[0], mm[1], mm[2]); j.c4_bot_fijar(None, Some(((qq[0]-o[0]).powi(2)+(qq[1]-o[1]).powi(2)+(qq[2]-o[2]).powi(2)).sqrt())); } } }
                let f = j.c4_bot_centro().unwrap_or([0.0; 3]); let err = ((f[0]-objetivo[0]).powi(2)+(f[1]-objetivo[1]).powi(2)+(f[2]-objetivo[2]).powi(2)).sqrt();
                let unio = if $une { j.c4_apretar("unir") } else { j.c4_apretar("moldear") };
                println!("[bot5]   {:?} -> {:?}: error {:.2} m{}", desde, objetivo, err, if $une { format!(" UNIR {unio}") } else { String::new() });
            } else { println!("[bot5]   {:?}: NO AGARRÓ", desde); }
            paso!(25);
        }} }
        macro_rules! caminar { ($hasta:expr, $max:expr) => {{ j.teclas = [0.0, 1.0]; let mut g = 0; while j.c4_estado().unwrap().4[0] < $hasta && g < $max { uno(&mut m, &mut j); g += 1; } j.teclas = [0.0; 2]; g }} }
        let cerca = |j: &Juego, p: Prop, x: f32, y: f32| j.c4_objetos().into_iter().filter(|o| o.0 == p).min_by(|a, b| ((a.1[0]-x).powi(2)+(a.1[1]-y).powi(2)).total_cmp(&((b.1[0]-x).powi(2)+(b.1[1]-y).powi(2)))).map(|o| o.1);
        // (VER_REC=1: los recuerdos se miran enteros, para el video; si no, se saltean)
        let ver_rec = std::env::var("VER_REC").is_ok();
        macro_rules! saltar_rec { ($j:expr) => { if ver_rec { paso!(1240); } else { $j.c4_bot_saltar_recuerdo(); } } }
        // ---- la llegada y el río: tres reglas soldadas en el piso; después el puente entero sobre el río ----
        if desde <= 8 {
            j.c4_empezar(desde.max(7), false); paso!(260); estado!("llegó al papel");
            for (k, x) in [2012.5f32, 2015.55, 2018.6].iter().enumerate() {
                j.c4_poner(*x - 1.0, -4.0, 0.0, 0.0); paso!(5);
                let r = j.c4_objetos().into_iter().filter(|o| o.0 == Prop::Regla && o.1[1].abs() > 0.7).min_by(|a, b| ((a.1[0]-x).powi(2)+(a.1[1]-3.0).powi(2)).total_cmp(&((b.1[0]-x).powi(2)+(b.1[1]-3.0).powi(2)))).unwrap().1;
                llevar!(r, [*x, 0.0, if k == 0 { 0.05 } else { 0.08 }], 0.0, k > 0);
            }
            j.c4_poner(2015.4, -3.5, 0.0, 90.0); paso!(5);
            let medio = j.c4_objetos().into_iter().filter(|o| o.0 == Prop::Regla).min_by(|a, b| ((a.1[0]-2015.55).abs()+a.1[1].abs()).total_cmp(&((b.1[0]-2015.55).abs()+b.1[1].abs()))).unwrap().1;
            println!("[bot5]   el puente soldado, del medio: {:?}", medio); llevar!(medio, [2025.5, 0.0, 0.35], 0.0, false);
            paso!(60); println!("[bot5]   reglas: {:?}", j.c4_objetos().iter().filter(|o| o.0 == Prop::Regla).map(|o| [o.1[0] as i32, o.1[2] as i32]).collect::<Vec<_>>());
            j.c4_poner(2020.5, 0.0, 0.0, 0.0); j.yaw = 0.0; paso!(5); let g = caminar!(2032.6, 400); estado!(format!("cruzó el río ({g})"));
            j.teclas = [0.0, 0.5]; paso!(40); j.teclas = [0.0; 2]; paso!(30); estado!("toca el crayón azul"); saltar_rec!(j); paso!(120); estado!("después de la playa");
        }
        // ---- la casa: tres gomas soldadas en torre contra la pared y una de escalón; se trepa a la puerta alta ----
        if desde <= 9 {
            if desde == 9 { j.c4_empezar(9, false); paso!(30); }
            j.c4_poner(2046.0, -6.0, 0.0, -90.0); paso!(5);
            for (_k, h) in [(0usize, 0.45f32), (1, 1.37), (2, 2.29)] { let g = j.c4_objetos().into_iter().filter(|o| o.0 == Prop::Goma && (o.1[0] - 2051.2).abs() > 0.4 && o.1[0] > 2030.0).min_by(|a, b| ((a.1[0]-2044.0).powi(2)+(a.1[1]+10.0).powi(2)).total_cmp(&((b.1[0]-2044.0).powi(2)+(b.1[1]+10.0).powi(2)))).map(|o| o.1).unwrap_or([0.0; 3]); llevar!(g, [2051.2, -11.0, h + 0.03], 0.0, true); }
            let g = j.c4_objetos().into_iter().filter(|o| o.0 == Prop::Goma && (o.1[0] - 2051.2).abs() > 0.4 && o.1[0] > 2030.0).map(|o| o.1).next().unwrap_or([0.0; 3]); llevar!(g, [2049.6, -11.0, 0.47], 0.0, true);
            println!("[bot5]   gomas: {:?}", j.c4_objetos().iter().filter(|o| o.0 == Prop::Goma).map(|o| [o.1[0], o.1[1], o.1[2]]).collect::<Vec<_>>());
            j.c4_poner(2046.5, -11.0, 0.0, 0.0); j.yaw = 0.0; paso!(10);
            for _ in 0..4 { j.teclas = [0.0, 0.7]; for q in 0..50 { if q % 12 == 0 { j.c4_apretar("saltar"); } uno(&mut m, &mut j); } j.teclas = [0.0; 2]; paso!(15); let e = j.c4_estado().unwrap(); println!("[bot5]   trepando: pie a {:.2} x {:.1}", e.4[2], e.4[0]); }
            let g = caminar!(2056.6, 300); paso!(60); estado!(format!("en la casa ({g})")); saltar_rec!(j); paso!(120); estado!("después de la discusión");
        }
        // ---- el sol: sube la escalera dibujada; arma un puente de cuatro reglas soldadas; espera la goma y cruza ----
        if desde <= 10 {
            if desde == 10 { j.c4_empezar(10, false); paso!(30); }
            j.c4_poner(2072.5, 8.0, 0.0, 0.0); j.yaw = 0.0; paso!(5);
            j.teclas = [0.0, 0.6]; for q in 0..300 { if q % 14 == 0 { j.c4_apretar("saltar"); } uno(&mut m, &mut j); if j.c4_estado().unwrap().4[2] > 5.8 && j.c4_estado().unwrap().4[0] > 2080.5 { break; } } j.teclas = [0.0; 2]; paso!(20); estado!("arriba de la colina");
            // (espera que la goma termine de pasar; pega la primera regla al borde y suelda las otras hacia la isla)
            let mut g = 0; while g < 3000 && !((j.c4_bot_et_t() % 30.0) > 8.2 && (j.c4_bot_et_t() % 30.0) < 8.6) { uno(&mut m, &mut j); g += 1; }
            println!("[bot5]   la goma pasó (t de la etapa {:.1})", j.c4_bot_et_t());
            for (k, x) in [2087.0f32, 2089.9, 2092.8, 2095.7, 2098.6].iter().enumerate() {
                j.c4_poner(2084.5, 1.6, 6.0, 0.0); paso!(3);
                let r = j.c4_objetos().into_iter().filter(|o| o.0 == Prop::Regla && o.1[1].abs() > 0.5).min_by(|a, b| ((a.1[0]-2083.0).powi(2)+a.1[1].powi(2)).total_cmp(&((b.1[0]-2083.0).powi(2)+b.1[1].powi(2)))).unwrap().1;
                llevar!(r, [*x, 0.0, 6.06 + k as f32 * 0.01], 0.0, true);
            }
            println!("[bot5]   el puente: {:?} (t de la etapa {:.1})", j.c4_objetos().iter().filter(|o| o.0 == Prop::Regla && o.1[1].abs() < 0.5).map(|o| [o.1[0], o.1[2]]).collect::<Vec<_>>(), j.c4_bot_et_t());
            j.c4_poner(2086.5, 0.0, 6.0, 0.0); j.yaw = 0.0; paso!(5); let g = caminar!(2100.5, 600); paso!(40); estado!(format!("cruzó al sol ({g})"));
            saltar_rec!(j); paso!(if ver_rec { 2000 } else { 2700 }); estado!("el final");
        }
        println!("[bot5] cuadros guardados: {n}"); wav("bot5");
        return;
    }
    // FOTOS5=1: el capítulo 5 (el dibujo): la llegada, el río, la casa, la colina, el sol y la goma; y los recuerdos
    if std::env::var("FOTOS5").is_ok() {
        std::fs::create_dir_all(format!("{out}/fotos5")).unwrap();
        let vistas: [(u8, [f32; 3], [f32; 3]); 8] = [
            (8, [2006.0, 6.0, 0.0], [2030.0, -2.0, 1.0]), (8, [2020.0, -6.0, 0.0], [2026.0, 10.0, -1.0]), (9, [2036.0, -4.0, 0.0], [2052.0, -11.0, 4.0]),
            (9, [2044.0, 12.0, 0.0], [2066.0, 30.0, 8.0]), (10, [2071.0, 8.0, 0.0], [2085.0, 0.0, 6.0]), (10, [2084.0, 0.0, 6.0], [2106.0, 0.0, 9.0]),
            (10, [2085.0, -6.0, 6.0], [2093.0, 0.0, 4.0]), (11, [2096.0, 0.0, 6.0], [2108.0, 0.0, 11.0]),
        ];
        for (i, (e, p, mira)) in vistas.iter().enumerate() {
            j.c4_empezar(*e, false); j.c4_poner(p[0], p[1], p[2], 0.0); if i == 6 { for _ in 0..300 { j.paso(dt, wf, hf); } j.c4_poner(p[0], p[1], p[2], 0.0); }
            for _ in 0..40 { j.c4_mirar_a(mira[0], mira[1], mira[2]); cuadro(&mut m, &mut j); }
            guardar(&m, &format!("fotos5/{i:02}"));
        }
        for k in 0..6 { j.c4_bot_recuerdo(k, 6.0); for _ in 0..3 { cuadro(&mut m, &mut j); } guardar(&m, &format!("fotos5/r{k}_a")); j.c4_bot_recuerdo(k, 15.0); for _ in 0..3 { cuadro(&mut m, &mut j); } guardar(&m, &format!("fotos5/r{k}_b")); }
        return;
    }
    // UNIR2=1: soldar con el Moldeador como un jugador: una regla en el piso, otra se acerca hasta tocarla, UNIR; las posiciones
    if std::env::var("UNIR2").is_ok() {
        use mundo::props::Prop;
        j.c4_empezar(8, false); for _ in 0..240 { j.paso(dt, wf, hf); }
        let ra = j.c4_bot_crear(Prop::Regla, 2012.5, -15.0, 0.0, 0.0); let rb = j.c4_bot_crear(Prop::Regla, 2012.5, -19.0, 0.0, 0.0);
        for _ in 0..30 { j.paso(dt, wf, hf); }
        j.c4_poner(2011.0, -21.0, 0.0, 0.0); let pb = j.c4_bot_pos(rb);
        for _ in 0..3 { j.c4_mirar_a(pb[0], pb[1], pb[2]); j.paso(dt, wf, hf); } println!("[unir2] agarra {}", j.c4_apretar("moldear"));
        let meta = [2015.4f32, -15.0, 0.3];
        for _ in 0..120 { j.c4_mirar_a(meta[0], meta[1], meta[2]); let o = j.ojo(); let q = mundo::juego::w(meta[0], meta[1], meta[2]); j.c4_bot_fijar(Some(0.0), Some(((q[0]-o[0]).powi(2)+(q[1]-o[1]).powi(2)+(q[2]-o[2]).powi(2)).sqrt())); j.paso(dt, wf, hf); }
        println!("[unir2] antes de unir: a {:?} b {:?}", j.c4_bot_pos(ra), j.c4_bot_pos(rb));
        println!("[unir2] unir {}", j.c4_apretar("unir"));
        for q in 0..180 { j.paso(dt, wf, hf); if q % 30 == 0 { println!("[unir2]   {q}: a {:?} b {:?}", j.c4_bot_pos(ra), j.c4_bot_pos(rb)); } }
        return;
    }
    // UNIR=1: la soldadura: tres reglas soldadas en fila, se levanta una punta y se mira si las otras la siguen rígidas
    if std::env::var("UNIR").is_ok() {
        use mundo::props::Prop;
        j.c4_empezar(4, true); for _ in 0..20 { j.paso(dt, wf, hf); }
        let r: Vec<usize> = (0..3).map(|k| j.c4_bot_crear(Prop::Regla, 1120.0 + k as f32 * 2.9, 0.0, 0.0, 0.0)).collect();
        for _ in 0..30 { j.paso(dt, wf, hf); }
        j.c4_bot_unir(r[0], r[1]); j.c4_bot_unir(r[1], r[2]);
        let antes: Vec<[f32; 3]> = r.iter().map(|&i| j.c4_bot_pos(i)).collect();
        j.c4_poner(1116.0, 0.0, 0.0, 0.0); let p0 = antes[0];
        for _ in 0..3 { j.c4_mirar_a(p0[0], p0[1], p0[2]); j.paso(dt, wf, hf); } println!("[unir] agarra: {}", j.c4_apretar("moldear"));
        for q in 0..240 { j.c4_mirar_a(p0[0], p0[1], 3.0 + (q as f32 * 0.01).min(1.5)); j.paso(dt, wf, hf); }
        let desp: Vec<[f32; 3]> = r.iter().map(|&i| j.c4_bot_pos(i)).collect();
        let dist = |a: [f32; 3], b: [f32; 3]| ((a[0]-b[0]).powi(2)+(a[1]-b[1]).powi(2)+(a[2]-b[2]).powi(2)).sqrt();
        println!("[unir] antes {:?}\n[unir] alzado {:?}", antes, desp);
        println!("[unir] distancias 0-1 {:.3} -> {:.3}, 1-2 {:.3} -> {:.3}", dist(antes[0], antes[1]), dist(desp[0], desp[1]), dist(antes[1], antes[2]), dist(desp[1], desp[2]));
        j.c4_apretar("moldear"); for _ in 0..180 { j.paso(dt, wf, hf); }
        let fin: Vec<[f32; 3]> = r.iter().map(|&i| j.c4_bot_pos(i)).collect(); println!("[unir] soltado y caído {:?}", fin);
        return;
    }
    // BENCH4=1: cuánto tarda el paso del capítulo 4 (física + jugador + lógica, sin dibujar) con el Taller lleno de objetos
    if std::env::var("BENCH4").is_ok() {
        j.c4_empezar(4, true); for _ in 0..30 { j.paso(dt, wf, hf); }
        for (k, n) in [(0usize, 8usize), (1, 4), (2, 6), (8, 3), (6, 3), (7, 3)] { for q in 0..n { j.c4_mirar_a(1125.0 + q as f32 * 1.3, -4.0 + (k as f32) * 1.4, 1.5); j.c4_apretar("crear"); j.paso(dt, wf, hf); j.c4_apretar(&format!("item{k}")); for _ in 0..6 { j.paso(dt, wf, hf); } } }
        let n = j.c4_objetos().len(); let mut ms = vec![];
        for i in 0..600 { let t0 = Instant::now(); j.paso(dt, wf, hf); if i >= 60 { ms.push(t0.elapsed().as_secs_f32() * 1000.0); } }
        ms.sort_by(|a, b| a.total_cmp(b)); let prom = ms.iter().sum::<f32>() / ms.len() as f32;
        println!("[bench4] {n} objetos: paso promedio {prom:.2} ms, p95 {:.2} ms, máx {:.2} ms", ms[ms.len() * 95 / 100], ms[ms.len() - 1]);
        return;
    }
    // FOTOS4=1: el capítulo 4, una foto de cada sala desde varios lados (en <carpeta>/fotos4/)
    if std::env::var("FOTOS4").is_ok() {
        std::fs::create_dir_all(format!("{out}/fotos4")).unwrap();
        let vistas: [(u8, [f32; 3], [f32; 3]); 12] = [
            (0, [222.0, -2.0, 0.0], [232.0, 4.0, 1.5]), (0, [230.0, 2.0, 0.0], [226.0, -3.5, 3.0]),
            (1, [1004.0, -4.0, 0.0], [1020.0, 0.0, 1.0]), (1, [1010.5, 3.0, 0.0], [1018.0, -3.0, -2.0]),
            (1, [1034.0, 0.0, 0.0], [1040.0, 1.6, 1.6]),
            (2, [1043.5, 0.0, 0.0], [1060.0, 0.0, 4.0]), (2, [1056.0, -4.0, 0.0], [1048.0, 3.0, 0.5]),
            (3, [1077.5, 0.0, 0.0], [1095.0, 6.0, 1.5]), (3, [1090.0, -2.0, 0.0], [1084.0, -5.0, 0.0]),
            (4, [1112.0, 0.0, 0.0], [1146.0, 0.0, 7.5]), (4, [1130.0, 8.0, 0.0], [1118.0, -6.0, 0.5]), (5, [1148.0, 0.0, 7.0], [1180.0, 0.0, 8.0]),
        ];
        for (i, (e, p, mira)) in vistas.iter().enumerate() {
            j.c4_empezar(*e, false); j.c4_poner(p[0], p[1], p[2], 0.0);
            for _ in 0..40 { j.c4_mirar_a(mira[0], mira[1], mira[2]); cuadro(&mut m, &mut j); }
            guardar(&m, &format!("fotos4/{i:02}"));
            if let Some(s) = j.c4_estado() { println!("[cap4] vista {i}: etapa {} pos {:?}", s.0, s.4); }
        }
        // (el Moldeador: agarra una tabla en la Sala 04 y la levanta)
        j.c4_empezar(1, false); j.c4_poner(1004.0, 3.0, 0.0, 0.0); for _ in 0..30 { cuadro(&mut m, &mut j); }
        let t = j.c4_objetos().into_iter().find(|o| o.0 == mundo::props::Prop::Tabla).unwrap().1;
        for _ in 0..3 { j.c4_mirar_a(t[0], t[1], t[2]); cuadro(&mut m, &mut j); }
        println!("[cap4] moldear: {}", j.c4_apretar("moldear"));
        for q in 0..50 { j.c4_mirar_a(1012.0, 0.0, 1.2 + q as f32 * 0.01); cuadro(&mut m, &mut j); }
        guardar(&m, "fotos4/20_agarra"); println!("[cap4] congelar: {}", j.c4_apretar("congelar")); for _ in 0..20 { cuadro(&mut m, &mut j); } guardar(&m, "fotos4/21_congelada");
        j.c4_empezar(4, false); for _ in 0..30 { cuadro(&mut m, &mut j); } j.c4_apretar("crear"); for _ in 0..10 { cuadro(&mut m, &mut j); } guardar(&m, "fotos4/22_menu");
        j.c4_apretar("item8"); for _ in 0..60 { cuadro(&mut m, &mut j); } guardar(&m, "fotos4/23_maniqui");
        println!("[cap4] objetos: {:?}", j.c4_objetos().iter().map(|o| format!("{:?}", o.0)).collect::<Vec<_>>());
        return;
    }
    // CAP2=0|1: el capítulo 2 entero (en <carpeta>/cap2/): el cuadro de la cama, mirarlo y girarlo, los papeles de la
    // mesa, la segunda charla y la elección (0: «¿qué haré?», 1: «¿qué haremos?»)
    if let Ok(e) = std::env::var("CAP2") {
        std::fs::create_dir_all(format!("{out}/cap2")).unwrap(); j.saltar_a_libre(); pcm.borrow_mut().clear();
        let mut n = 0; let foto = |m: &Motor, nombre: &str, n: &mut i32| { guardar(m, &format!("cap2/{:02}_{nombre}", *n)); *n += 1; };
        let toca = |j: &mut Juego, x: f32, y: f32| { j.dedo_abajo(9, x, y, wf); j.dedo_arriba(9); };
        j.x = -0.4; j.y = 5.15; j.yaw = 90.0; j.pitch = -28.0; for _ in 0..40 { cuadro(&mut m, &mut j); } foto(&m, "cuadro_brilla", &mut n);
        toca(&mut j, wf * 0.5, hf * 0.79); for _ in 0..50 { cuadro(&mut m, &mut j); } j.pitch = 0.0; for _ in 0..20 { cuadro(&mut m, &mut j); } foto(&m, "en_la_mano", &mut n);
        // (MANO=1: 12 s con el cuadro en la mano, caminando un poco, a 30 cuadros por segundo, en cap2/mano/)
        if std::env::var("MANO").is_ok() {
            std::fs::create_dir_all(format!("{out}/cap2/mano")).unwrap();
            for i in 0..720 { j.teclas = if (240..420).contains(&i) { [0.0, 1.0] } else { [0.0; 2] }; cuadro(&mut m, &mut j); if i % 2 == 0 { guardar(&m, &format!("cap2/mano/{:04}", i / 2)); } }
            j.teclas = [0.0; 2]; return;
        }
        toca(&mut j, wf * 0.5, hf * 0.79); for _ in 0..40 { cuadro(&mut m, &mut j); } foto(&m, "mirar", &mut n);
        j.dedo_abajo(8, wf * 0.6, hf * 0.5, wf); for i in 0..30 { j.dedo_mueve(8, wf * 0.6 + i as f32 * 12.0, hf * 0.5 + i as f32 * 2.0, hf); cuadro(&mut m, &mut j); } j.dedo_arriba(8); foto(&m, "girado", &mut n);
        j.dedo_abajo(8, wf * 0.3, hf * 0.5, wf); for i in 0..40 { j.dedo_mueve(8, wf * 0.3 + i as f32 * 14.0, hf * 0.5, hf); cuadro(&mut m, &mut j); } j.dedo_arriba(8); foto(&m, "dorso", &mut n);
        let k = hf / 720.0; toca(&mut j, wf * 0.5, hf - 60.0 * k); for _ in 0..30 { cuadro(&mut m, &mut j); }
        j.x = 4.7; j.y = 5.6; j.yaw = 50.0; j.pitch = -30.0; for _ in 0..40 { cuadro(&mut m, &mut j); } foto(&m, "papeles", &mut n);
        toca(&mut j, wf * 0.5, hf * 0.79); for _ in 0..40 { cuadro(&mut m, &mut j); } foto(&m, "nota", &mut n);
        toca(&mut j, wf * 0.5, hf - 60.0 * k); let mut l0 = 99;
        for _ in 0..4000 {
            cuadro(&mut m, &mut j);
            if j.cap2 != 3 { break; }
            if j.c2_linea() != l0 { l0 = j.c2_linea(); }
            if j.c2_linea() == 5 { for _ in 0..30 { cuadro(&mut m, &mut j); } foto(&m, "eleccion", &mut n); let b = if e == "0" { 0.5 - 0.12 } else { 0.5 + 0.12 }; toca(&mut j, wf * b, hf * 0.46 + 29.0 * k); continue; }
            if j.c2_lista() && !j.sonido.hablando() { for _ in 0..20 { cuadro(&mut m, &mut j); } foto(&m, &format!("charla2_{}", j.c2_linea()), &mut n); toca(&mut j, wf * 0.5, hf * 0.3); }
        }
        for _ in 0..60 { cuadro(&mut m, &mut j); } foto(&m, "fin", &mut n); wav("cap2"); return;
    }
    // MENU=n: el menú (la principal y los ajustes) en n cuadros a 24 por segundo (en <carpeta>/menu/)
    if let Some(n) = std::env::var("MENU").ok().and_then(|x| x.parse::<usize>().ok()) {
        std::fs::create_dir_all(format!("{out}/menu")).unwrap();
        for k in 0..n {
            for _ in 0..(60 / 24).max(1) { cuadro(&mut m, &mut j); }
            if k == n * 2 / 3 { j.dedo_abajo(1, wf * 0.5, hf * 0.5 + (64.0 + 16.0) * hf / 720.0 + 30.0 * hf / 720.0, wf); j.dedo_arriba(1); }
            guardar(&m, &format!("menu/{k:04}"));
        }
        wav("menu"); return;
    }
    // CINE=n: la cinemática del principio en n cuadros (en <carpeta>/cine/); si no, se saltea para las fotos
    if let Some(n) = std::env::var("CINE").ok().and_then(|x| x.parse::<usize>().ok()) {
        std::fs::create_dir_all(format!("{out}/cine")).unwrap(); j.jugar(); pcm.borrow_mut().clear();
        let pasos = ((mundo::juego::CINE_FIN / dt) as usize / n).max(1);
        for k in 0..n { for _ in 0..pasos { cuadro(&mut m, &mut j); } guardar(&m, &format!("cine/{k:03}")); }
        wav("cine"); return;
    }
    j.fin_cine();
    // CHARLA=1: sale por el arco del este, aparece el botón de los pulmones (foto), lo toca y pasa la charla entera:
    // una foto por línea (con el texto completo) y la caída; CHARLA=n (n > 1): además un video de n cuadros por segundo
    if let Ok(cv) = std::env::var("CHARLA") {
        let fps: usize = cv.parse().unwrap_or(1); std::fs::create_dir_all(format!("{out}/charla")).unwrap();
        j.x = 15.0; j.y = 0.4; j.yaw = 12.0; j.pitch = 2.0;
        for _ in 0..200 { cuadro(&mut m, &mut j); }
        guardar(&m, "charla/00_pulmones");
        let (bx, by) = (wf * 0.5, hf * 0.79); pcm.borrow_mut().clear(); j.dedo_abajo(1, bx, by, wf); j.dedo_arriba(1);
        let mut k = 0; let mut n_vid = 0; let cada = if fps > 1 { (60 / fps).max(1) } else { usize::MAX };
        let mut cuenta = 0usize;
        while j.fase == mundo::juego::Fase::Charla && k < 9000 {
            let l = j.linea;
            // (cada cuadro de la simulación cuenta para el video: así el sonido y la imagen van juntos)
            let mut uno = |m: &mut Motor, j: &mut Juego, cuenta: &mut usize, n_vid: &mut usize| {
                cuadro(m, j); *cuenta += 1;
                if cada != usize::MAX && *cuenta % cada == 0 { std::fs::create_dir_all(format!("{out}/charla_vid")).unwrap(); guardar(m, &format!("charla_vid/{:04}", *n_vid)); *n_vid += 1; }
            };
            uno(&mut m, &mut j, &mut cuenta, &mut n_vid);
            // (cada línea: espera a que se escriba entera y termine la voz, foto, y toca para seguir)
            if j.linea == l && j.linea_lista() && !j.sonido.hablando() { for _ in 0..20 { uno(&mut m, &mut j, &mut cuenta, &mut n_vid); } guardar(&m, &format!("charla/{:02}", l + 1)); j.dedo_abajo(1, wf * 0.5, hf * 0.5, wf); j.dedo_arriba(1); }
            if j.linea == 4 && cuenta % 20 == 0 { guardar(&m, &format!("charla/05_cae_{cuenta}")); }
            k += 1;
        }
        for _ in 0..90 { cuadro(&mut m, &mut j); }
        guardar(&m, "charla/99_libre");
        wav("charla"); return;
    }
    // PANO=1: sólo lo de afuera visto desde el centro del domo a la altura del ojo, en 4 vistas de 90 grados (se hornea
    // desenfocado en el vidrio esmerilado con herramientas/aero.py); sale en <carpeta>/pano_<yaw>.png (cuadradas)
    if std::env::var("PANO").is_ok() {
        j.solo_afuera = true; j.fov = 90.0; j.x = 0.0; j.y = 0.0; j.pitch = 0.0;
        for yaw in [0, 90, 180, 270] { j.yaw = yaw as f32; for _ in 0..3 { cuadro(&mut m, &mut j); } guardar(&m, &format!("pano_{yaw}")); }
        return;
    }
    // las tomas: (nombre, x, y, yaw, pitch); la primera es donde se aparece
    let tomas: [(&str, f32, f32, f32, f32); 12] = [("1_aparece", j.x, j.y, j.yaw, j.pitch), ("2_cama", 2.6, 2.2, 116.0, -13.0), ("3_robot", 0.4, 0.9, 64.0, -24.0),
        ("4_tele", 0.6, -0.6, 133.0, 9.0), ("5_mesa", 1.6, 0.8, 49.0, -10.0), ("6_arco", -5.0, -1.2, 180.0, 4.0), ("7_afuera_arco", 22.0, 3.0, 191.0, 3.0),
        ("8_afuera", -6.0, -36.0, 80.0, 8.0), ("9_camino_negro", 13.0, 0.0, 0.0, 1.0), ("10_lejos", 0.0, -42.0, -90.0, 6.0),
        ("11_negro_cerca", 128.0, -3.0, 8.0, 3.0), ("12_molinos", -60.0, 40.0, 150.0, 10.0)];
    let solo = std::env::var("TOMAS").unwrap_or_default();
    for &(nombre, x, y, yaw, pitch) in tomas.iter() {
        if !solo.is_empty() && !solo.split(',').any(|t| nombre.starts_with(t)) { continue; }
        j.x = x; j.y = y; j.yaw = yaw; j.pitch = pitch;
        for _ in 0..30 { cuadro(&mut m, &mut j); }
        guardar(&m, nombre);
    }
    // caminando con el joystick desde donde se aparece (el dedo apoyado y empujando hacia arriba)
    if solo.is_empty() {
        j.x = tomas[0].1; j.y = tomas[0].2; j.yaw = tomas[0].3; j.pitch = tomas[0].4;
        let (px, py) = (wf * 0.14, hf * 0.74); j.dedo_abajo(1, px, py, wf);
        for i in 0..60 { j.dedo_mueve(1, px, py - (hf * 0.11).min(i as f32 * 4.0), hf); cuadro(&mut m, &mut j); }
        guardar(&m, "8_camina"); j.dedo_arriba(1);
    }
    // CLIP=n: n cuadros caminando hacia la cama y girando (para ver el temblor del PS1), en <carpeta>/clip/
    if let Some(n) = std::env::var("CLIP").ok().and_then(|x| x.parse::<usize>().ok()) {
        std::fs::create_dir_all(format!("{out}/clip")).unwrap();
        j.x = -5.5; j.y = -7.0; j.yaw = 55.0; j.pitch = -4.0; j.teclas = [0.0, 0.55]; j.giro = [-9.0, 0.0];
        for k in 0..n { for _ in 0..2 { cuadro(&mut m, &mut j); } guardar(&m, &format!("clip/{k:03}")); }
        j.teclas = [0.0; 2]; j.giro = [0.0; 2];
    }
    // BENCH3=1: mide el capítulo 3 (sala con la pistola, campo de neuronas, portal) — lo pesado nuevo
    if std::env::var("BENCH3").is_ok() {
        use mundo::otro::{ARMA, PUERTA_X, DOMO_X};
        j.saltar_a_libre(); j.cap2 = 4;
        let poses: [(&str, fn(&mut Juego)); 3] = [
            ("sala+pistola", |j| { j.x = mundo::otro::PUERTA_X + 6.0; j.y = 0.0; j.yaw = 0.0; j.pitch = -2.0; j.c3_probar_otro(); j.c3_probar_arma(); }),
            ("red_neuronas", |j| { j.c3_probar_otro(); j.x = mundo::otro::DOMO_X - 30.0; j.y = 6.0; j.yaw = 20.0; j.pitch = 10.0; }),
            ("portal+camino", |j| { j.cap2 = 4; j.x = 137.0; j.y = 0.0; j.yaw = 0.0; j.pitch = 2.0; }),
        ];
        let _ = (ARMA, PUERTA_X, DOMO_X);
        for (nombre, poner) in poses {
            poner(&mut j);
            for _ in 0..200 { cuadro(&mut m, &mut j); }
            let mut tot = 0.0; let n = 200; let mut dmax = 0u32;
            for _ in 0..n { tot += cuadro(&mut m, &mut j); dmax = dmax.max(m.dibujos); }
            println!("[bench3] {:14}: {:.2} ms = {:.0} FPS, {} dibujos", nombre, tot / n as f32, 1000.0 / (tot / n as f32), dmax);
        }
        return;
    }
    // 5) medición: 300 cuadros
    j.x = 0.0; j.y = -8.5; j.yaw = 90.0; j.pitch = 3.0;
    let mut tot = 0.0; let n = 300; for _ in 0..n { tot += cuadro(&mut m, &mut j); }
    let ms = tot / n as f32;
    println!("[mundo] {w}x{h}: {:.2} ms por cuadro (CPU+GPU, con glFinish) = {:.0} FPS potenciales; {} dibujos", ms, 1000.0 / ms, m.dibujos);
}
