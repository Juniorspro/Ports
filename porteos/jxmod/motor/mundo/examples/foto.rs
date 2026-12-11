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
