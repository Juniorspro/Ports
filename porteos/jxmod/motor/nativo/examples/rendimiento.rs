//! El banco de rendimiento: el juego de la app en un mapa, en la calidad pedida (Ultra de fábrica), a la resolución de un
//! celular barato (1600 × 720), mirando a los cuatro lados; cada cuadro se mide entero (el juego, el armado del dibujo y la
//! placa terminando: glFinish / la espera de Vulkan). Con llvmpipe (la placa de Mesa que dibuja en la CPU) hace de celular
//! muy flojo. Uso: rendimiento [ANCHO ALTO]   (JXM_MOTOR=vk|gl2; JXM_MAPA; JXM_CALIDAD 0..4; JXM_SIN=sombras,ao,reflejo,retoque;
//! JXM_RES=50..100; JXM_FOTO=archivo.png guarda la vista de adelante; JXM_OJOS=x,y,z[,giro,incl])
use glow::HasContext;
use jxjuego::paquete::Paquete;
use jxmod::comun::{Juego, Placa};
use jxmod::motor::Motor3d;
use jxmotor::gpu::{Motor, Opciones};
use khronos_egl as egl;
use std::path::Path;
use std::time::Instant;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (w, h): (i32, i32) = (a.get(1).and_then(|x| x.parse().ok()).unwrap_or(1600), a.get(2).and_then(|x| x.parse().ok()).unwrap_or(720));
    let www = std::env::var("JXM_WWW").unwrap_or("/tmp/claude-0/jxm/www_todo".into());
    let let_ = std::env::var("JXM_LETRAS").unwrap_or("/tmp/claude-0/jxm/letras".into());
    let motor = std::env::var("JXM_MOTOR").unwrap_or_default(); let vk = motor == "vk"; let gl2 = motor == "gl2";
        let (mw, mh) = (w, h);
    // el motor, una vez, del tamaño más grande (cada foto lee sólo su parte)
    let (mut m, placa, egl_) = if vk {
        let m = unsafe { jxmotor::vk::Motor::nuevo(None, mw as u32, mh as u32, Opciones::default()) }.expect("Vulkan");
        let p = m.placa.clone(); (Motor3d::Vk(m), p, None)
    } else {
        let e = unsafe { egl::DynamicInstance::<egl::EGL1_5>::load_required() }.expect("libEGL");
        let d = unsafe { e.get_platform_display(0x31DD, egl::DEFAULT_DISPLAY, &[egl::ATTRIB_NONE]) }.expect("pantalla EGL");
        e.initialize(d).unwrap(); e.bind_api(egl::OPENGL_ES_API).unwrap();
        let bit = if gl2 { egl::OPENGL_ES2_BIT } else { egl::OPENGL_ES3_BIT };
        let cfg = e.choose_first_config(d, &[egl::SURFACE_TYPE, egl::PBUFFER_BIT, egl::RENDERABLE_TYPE, bit, egl::NONE]).unwrap().or_else(|| e.choose_first_config(d, &[egl::NONE]).unwrap()).unwrap();
        let ctx = e.create_context(d, cfg, None, &[egl::CONTEXT_MAJOR_VERSION, if gl2 { 2 } else { 3 }, egl::NONE]).unwrap();
        e.make_current(d, None, None, Some(ctx)).unwrap();
        let gl = unsafe { glow::Context::from_loader_function(|s| e.get_proc_address(s).map_or(std::ptr::null(), |p| p as *const _)) };
        let placa = unsafe { gl.get_parameter_string(glow::RENDERER) };
        let fb = unsafe {
            let t = gl.create_renderbuffer().unwrap(); gl.bind_renderbuffer(glow::RENDERBUFFER, Some(t)); gl.renderbuffer_storage(glow::RENDERBUFFER, glow::RGBA8, mw, mh);
            let f = gl.create_framebuffer().unwrap(); gl.bind_framebuffer(glow::FRAMEBUFFER, Some(f)); gl.framebuffer_renderbuffer(glow::FRAMEBUFFER, glow::COLOR_ATTACHMENT0, glow::RENDERBUFFER, Some(t));
            if gl2 { let p = gl.create_renderbuffer().unwrap(); gl.bind_renderbuffer(glow::RENDERBUFFER, Some(p)); gl.renderbuffer_storage(glow::RENDERBUFFER, glow::DEPTH_COMPONENT16, mw, mh); gl.framebuffer_renderbuffer(glow::FRAMEBUFFER, glow::DEPTH_ATTACHMENT, glow::RENDERBUFFER, Some(p)); }
            f
        };
        let m = if gl2 { Motor3d::Gl2(unsafe { jxmotor::gl2::Motor::nuevo(gl, jxmotor::gl2::Opciones2::default()) }.expect("motor gl2"), Some(fb)) } else { Motor3d::Gl(unsafe { Motor::nuevo(gl, Opciones::default()) }.expect("motor"), Some(fb)) };
        (m, placa, Some(e))
    };
    let _ = egl_;
    let paq = Paquete::abrir(Path::new(&www));
    let datos = std::env::temp_dir().join("jxm_rend_datos"); let _ = std::fs::create_dir_all(&datos); for n in ["mapa.txt", "ajustes.txt"] { let _ = std::fs::remove_file(datos.join(n)); }
    let lj = std::fs::read_to_string(Path::new(&let_).join("letras.json")).ok(); let lp = std::fs::read(Path::new(&let_).join("letras.png")).ok();
    let mut j = Juego::nuevo(paq, lj, lp, Some(datos));
    // (JXM_ADDONS: una carpeta de addons —los mapas del Workshop, como el de inicio—)
    j.gmod.carpeta_externa = std::env::var("JXM_ADDONS").ok().map(std::path::PathBuf::from);
    // (la biblioteca de GMod de rb/: la usan los mapas JX_ —texturas de GMod— y los del Workshop)
    j.gmod.lector_rb = Some(jxmod::comun::gmod_juego::lector_carpetas(vec![std::path::Path::new(&www).join("rb"), "/tmp/claude-0/jxp_pub/rb".into()]));
    j.dt_fijo = Some(1.0 / 60.0); j.en_uso = if vk { Placa::Vulkan } else if gl2 { Placa::Gl2 } else { Placa::Gl3 }; j.aj.tut = true; j.aj.cont = true;
    let cal: usize = std::env::var("JXM_CALIDAD").ok().and_then(|v| v.parse().ok()).unwrap_or(4); j.aj.poner_calidad(cal);
    if let Ok(r) = std::env::var("JXM_RES") { j.aj.res = r.parse().unwrap(); }
    let sin = std::env::var("JXM_SIN").unwrap_or_default();
    for k in sin.split(',') { match k { "sombras" => j.aj.sombras = false, "ao" => j.aj.ao = false, "reflejo" => j.aj.reflejo = false, "retoque" => j.aj.retoque = false, "taa" => j.aj.taa = false, _ => {} } }
    if std::env::var("JXM_DIN").as_deref() == Ok("0") { j.aj.dinamica = false; }
    // (JXM_REFRESCO: el refresco de la pantalla que se simula —60 de fábrica—)
    // (JX Turbo viene prendido de fábrica: JXM_TURBO=0 lo apaga)
    if let Ok(t) = std::env::var("JXM_TURBO") { j.aj.turbo = t != "0"; }
    if let Some(r) = std::env::var("JXM_REFRESCO").ok().and_then(|v| v.parse().ok()) { j.refresco = r; }
    if let Ok(mp) = std::env::var("JXM_MAPA") { assert!(j.poner_mapa(&mp), "no existe el mapa {mp}"); }
    // (JXM_LOBBY=1: el lobby navideño —LB_Navidad— en vez de un mapa; las vistas con JXM_OJOS)
    if std::env::var_os("JXM_LOBBY").is_some() { assert!(j.ir_al_lobby(), "no hay lobby"); for _ in 0..1500 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } if j.en_lobby() { break; } } j.aj.sin_ui = false; println!("lobby: {:?}", j.mapa.as_ref().map(|x| x.nombre.clone())); }
    // (JXM_ANDAR=dy:carpeta: camina/corre para adelante —dy 1 camina, 3 sprint táctico— y saca una foto cada 0,25 s, con el arma en la mano)
    if let Ok(v) = std::env::var("JXM_ANDAR") {
        let (dy, dir) = v.split_once(':').expect("dy:carpeta"); let dy: f32 = dy.parse().unwrap(); j.aj.fps = false; j.aj.dinamica = false;
        for k in 0..24 { j.prueba_palanca(if k < 16 { Some((0.0, dy)) } else { None }); j.dt_fijo = Some(1.0 / 30.0);
            for _ in 0..7 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } } unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } guardar(&mut m, w, h, &format!("{dir}/a{k:02}.png")); }
        return;
    }
    // (JXM_JBS=k:carpeta: la isla de los JBuddys y a la fila del juego k; cada 0,5 s dónde estoy y una foto cada 2 s)
    if let Ok(v) = std::env::var("JXM_JBS") { let (k, dir) = v.split_once(':').expect("k:carpeta"); let k: usize = k.parse().unwrap(); j.aj.fps = false; j.aj.dinamica = false; j.dt_fijo = Some(1.0 / 30.0);
        let cuadros: Vec<usize> = std::env::var("JXM_JBS_CUADROS").map(|x| x.split(',').filter_map(|y| y.trim().parse().ok()).collect()).unwrap_or_default();
        let solo = std::env::var_os("JXM_JBS_SOLO").is_some();
        j.jbs_entrar(); for _ in 0..60 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } }
        if let Ok(fs) = std::env::var("JXM_JBS_FOTOS") { j.aj.sin_ui = true; for (i, vs) in fs.split(';').enumerate() { let v: Vec<f32> = vs.split(',').filter_map(|x| x.trim().parse().ok()).collect(); if v.len() < 5 { continue; }
            j.poner_ojos([v[0], v[1], v[2]], v[3].to_radians(), v[4].to_radians()); for _ in 0..12 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } } guardar(&mut m, w, h, &format!("{dir}/isla{i}.png")); } return; }
        for f in 0..std::env::var("JXM_JBS_N").ok().and_then(|x| x.parse().ok()).unwrap_or(900) { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); }
            if solo { if f == 30 { j.jbs_prueba_panel(k); } if f == 90 { j.jbs_prueba_solo(k); } } else if f == 150 { j.jbs_prueba(k); }
            if cuadros.contains(&f) { guardar(&mut m, w, h, &format!("{dir}/c{f:04}.png")); } if f > 380 { j.prueba_palanca(Some(((f as f32 * 0.02).sin() * 0.6, std::env::var("JXM_JBS_DY").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0)))); }
            if f % 15 == 0 { eprintln!("{f} {}", j.jbs_estado_prueba()); } if cuadros.is_empty() && f % 60 == 59 { guardar(&mut m, w, h, &format!("{dir}/j{:02}.png", f / 60)); } }
        return; }
    // (JXM_CAN=k:carpeta: practicar solo en la cancha k; JXM_CAN_ANDAR=desde-hasta:dx:dy (palanca), JXM_CAN_BOTONES=cuadro:boton,…,
    // JXM_CAN_CUADROS=los cuadros con foto, JXM_CAN_N cuántos)
    if let Ok(v) = std::env::var("JXM_CAN") { let (k, dir) = v.split_once(':').expect("k:carpeta"); let k: usize = k.parse().unwrap(); j.aj.fps = false; j.aj.dinamica = false; j.dt_fijo = Some(1.0 / 30.0);
        if std::env::var_os("JXM_SIN_UI").is_some() { j.aj.sin_ui = true; }
        let lista = |n: &str| -> Vec<String> { std::env::var(n).map(|x| x.split(',').map(|y| y.trim().to_string()).filter(|y| !y.is_empty()).collect()).unwrap_or_default() };
        let cuadros: Vec<usize> = lista("JXM_CAN_CUADROS").iter().filter_map(|x| x.parse().ok()).collect();
        let botones: Vec<(usize, String)> = lista("JXM_CAN_BOTONES").iter().filter_map(|x| x.split_once(':').and_then(|(a, b)| a.parse().ok().map(|a| (a, b.to_string())))).collect();
        let andar: Vec<(usize, usize, f32, f32)> = lista("JXM_CAN_ANDAR").iter().filter_map(|x| { let p: Vec<&str> = x.split(':').collect(); let (a, b) = p.first()?.split_once('-')?; Some((a.parse().ok()?, b.parse().ok()?, p.get(1)?.parse().ok()?, p.get(2)?.parse().ok()?)) }).collect();
        for _ in 0..20 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } } j.can_prueba_solo(k); if let Ok(c) = std::env::var("JXM_CAN_CAM") { j.camara = c.parse().unwrap_or(1); }
        for f in 0..std::env::var("JXM_CAN_N").ok().and_then(|x| x.parse().ok()).unwrap_or(240) {
            j.prueba_palanca(andar.iter().find(|a| f >= a.0 && f < a.1).map(|a| (a.2, a.3)));
            for (_, b) in botones.iter().filter(|b| b.0 == f) { j.can_prueba_boton(b); }
            unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); }
            if cuadros.contains(&f) { guardar(&mut m, w, h, &format!("{dir}/c{f:04}.png")); }
        }
        return; }
    // (JXM_JB_DUENO=foto.png: el panel del dueño abierto —elegir JBuddy, fase y nivel—, tocando un JBuddy y la fase 2)
    if let Ok(f) = std::env::var("JXM_JB_DUENO") { j.aj.fps = false; for _ in 0..30 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } }
        j.jb_dueno_prueba(); for k in 0..6 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } if k == 2 { j.jb_dueno_prueba_toque(w as f32, h as f32); } }
        guardar(&mut m, w, h, &f); return; }
    // (JXM_VICK=carpeta: Vick —el JBuddy de láminas— visto desde todos lados: 8 giros × 5 alturas, quieto, caminando y con sus 9
    //  animaciones; un cuadro por foto a 24 por segundo y carpeta/etiquetas.txt con qué muestra cada una. JXM_VICK_SEG=a-b: sólo esos
    //  tramos; JXM_VICK_CADA=n: una foto cada n cuadros —para mirar rápido—)
    if let Ok(dir) = std::env::var("JXM_VICK") {
        j.aj.sin_ui = true; j.aj.fps = false; j.aj.dinamica = false; j.dt_fijo = Some(1.0 / 24.0);
        j.jb_poner_sprite("vick", std::path::Path::new("/home/user/Ports/porteos/jbuddys/sprites"));
        let todas = ["base", "hablar", "saludar", "correr", "patear", "baile_gangnam", "baile_ymca", "baile_gracioso", "baile_hiphop", "baile_all_night"];
        for _ in 0..600 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } if todas.iter().all(|a| j.jb_sprite_listo(a)) { break; } }
        for _ in 0..40 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } }
        let p = j.jb_estado_prueba().0; let yaw = j.jug.yaw + std::f32::consts::PI; j.jb_pos_prueba(p, yaw);
        // (el jugador lejos, en tercera persona, para que no aparezca su mano delante)
        j.camara = 1; j.jug.pos[0] -= yaw.sin() * 14.0; j.jug.pos[2] -= yaw.cos() * 14.0;
        let tramos: Vec<(&str, Option<&str>, f32, f32, f32)> = vec![
            ("Quieto · a la altura de los ojos", None, 6.0, 4.0, 4.0), ("Quieto · casi arriba", None, 4.0, 45.0, 45.0), ("Quieto · arriba total", None, 3.0, 84.0, 84.0),
            ("Quieto · casi abajo", None, 4.0, -45.0, -45.0), ("Quieto · abajo total", None, 3.0, -84.0, -84.0), ("Caminando · 8 direcciones", Some("caminar"), 6.0, 4.0, 4.0),
            ("Hablar", Some("hablar"), 5.0, 999.0, 0.0), ("Saludar", Some("saludar"), 5.0, 999.0, 0.0), ("Correr", Some("correr"), 5.0, 999.0, 0.0), ("Patear", Some("patear"), 5.0, 999.0, 0.0),
            ("Baile: Gangnam", Some("baile_gangnam"), 5.0, 999.0, 0.0), ("Baile: YMCA", Some("baile_ymca"), 5.0, 999.0, 0.0), ("Baile: gracioso", Some("baile_gracioso"), 5.0, 999.0, 0.0),
            ("Baile: hip hop", Some("baile_hiphop"), 5.0, 999.0, 0.0), ("Baile: All Night", Some("baile_all_night"), 5.0, 999.0, 0.0)];
        let durs = |a: &str| match a { "saludar" => 2.4, "correr" => 0.75, "patear" => 1.6, "caminar" => 1.0, _ => 3.2 };
        let (s0, s1) = std::env::var("JXM_VICK_SEG").ok().and_then(|x| { let (a, b) = x.split_once('-')?; Some((a.parse().ok()?, b.parse().ok()?)) }).unwrap_or((0usize, 99usize));
        let cada = std::env::var("JXM_VICK_CADA").ok().and_then(|x| x.parse().ok()).unwrap_or(1usize).max(1);
        let _ = std::fs::create_dir_all(&dir); let mut et = String::new(); let mut nf = 0usize;
        for (ti, &(eti, an, seg, e0, _)) in tramos.iter().enumerate() {
            let n = (seg * 24.0) as usize;
            for i in 0..n {
                let k = nf + i; if ti < s0 || ti > s1 || i % cada != 0 { continue; }
                let t = i as f32 / n as f32; let ts = i as f32 / 24.0;
                // (la cámara da una vuelta entera; en las animaciones además sube hasta casi arriba y baja hasta casi abajo)
                let az = yaw + t * std::f32::consts::TAU; let el = if e0 > 900.0 { 55.0 * (t * std::f32::consts::TAU).sin() } else { e0 };
                let (elr, d) = (el.to_radians(), if el.abs() > 70.0 { 3.0 } else { 3.6 });
                // (para verlo desde abajo, levita 3 m: si no, el piso lo tapa)
                let alza = if el < -1.0 || (e0 > 900.0 && t >= 0.5) { 3.0 } else { 0.0 }; let pv = [p[0], p[1] + alza, p[2]]; j.jb_pos_prueba(pv, yaw);
                let c = [pv[0], pv[1] + 0.9, pv[2]]; let cam = [c[0] + az.sin() * elr.cos() * d, c[1] + elr.sin() * d, c[2] + az.cos() * elr.cos() * d];
                let mut mira = [c[0] - cam[0], c[1] - cam[1], c[2] - cam[2]]; let l = (mira[0] * mira[0] + mira[1] * mira[1] + mira[2] * mira[2]).sqrt(); for x in &mut mira { *x /= l; }
                j.jb_cam_prueba(Some((cam, mira)));
                let f = an.map(|a| ((ts / durs(a) * 8.0) as usize) % 8).unwrap_or(0); j.jb_sprite_forzar(an.map(|a| a.to_string()), f);
                unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); }
                guardar(&mut m, w, h, &format!("{dir}/v{k:05}.png")); et += &format!("{k} {eti}{}\n", if alza > 0.0 { " · levitando para verlo desde abajo" } else { "" });
            }
            nf += n;
        }
        let _ = std::fs::write(format!("{dir}/etiquetas_{s0}_{s1}.txt"), et); println!("vick: {nf} cuadros");
        return; }
    // (JXM_JB_LOCAL=archivo.glb:id: la mascota con un GLB de acá; JXM_JB_RECARGA=1: después se vuelve a entrar al lobby —se vacía la
    //  placa— y se fija que el JBuddy vuelva; JXM_JB_FOTO=ruta: una foto mirándolo)
    if let Ok(v) = std::env::var("JXM_JB_LOCAL") {
        let (f, id) = v.split_once(':').expect("archivo:id"); j.jb_poner_local(std::path::Path::new(f), id);
        for _ in 0..300 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } }
        if std::env::var_os("JXM_JB_RECARGA").is_some() { assert!(j.ir_al_lobby()); for _ in 0..1500 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } if j.en_lobby() { break; } } for _ in 0..300 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } } }
        // (JXM_JB_MENU=prefijo: me acerco (brazos arriba y el botón), y abro el menú)
        if let Ok(f) = std::env::var("JXM_JB_MENU") {
            let a = j.jb_estado_prueba().0; let yaw = 0.6f32; j.jug.pos[0] = a[0] - yaw.sin() * 1.9; j.jug.pos[2] = a[2] - yaw.cos() * 1.9; j.jug.yaw = yaw; j.jug.pitch = -0.2;
            for _ in 0..40 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } let b = j.jug.pos; let a = j.jb_estado_prueba().0; j.jug.yaw = (a[0] - b[0]).atan2(a[2] - b[2]); }
            guardar(&mut m, w, h, &format!("{f}_a.png")); j.jb_prueba_menu(true);
            for _ in 0..20 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } } guardar(&mut m, w, h, &format!("{f}_b.png"));
            return; }
        if let Ok(f) = std::env::var("JXM_JB_FOTO") { j.aj.sin_ui = true;
            let (a, b) = (j.jb_estado_prueba().0, j.jug.pos); j.jug.yaw = (a[0] - b[0]).atan2(a[2] - b[2]); j.jug.pitch = -0.35;
            for _ in 0..5 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } } guardar(&mut m, w, h, &f); println!("jbuddy (pos, partes) {:?}, jugador en {:?}", j.jb_estado_prueba(), j.jug.pos); return; }
    }
    // (JXM_DESL=prefijo: deslizándose, visto de frente, de atrás y de costado —tercera persona—)
    if let Ok(f) = std::env::var("JXM_DESL") { j.aj.sin_ui = true;
        for (k, cam) in [("a", 2u8), ("b", 1)] { j.camara = cam;
            for _ in 0..30 { let y = j.jug.yaw; j.jug.desliz = 0.6; j.jug.vel[0] = y.sin() * 7.0; j.jug.vel[2] = y.cos() * 7.0; unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } }
            println!("desl_k {}", j.jug.desl_k); guardar(&mut m, w, h, &format!("{f}_{k}.png"));
            if let Some(pj) = &j.pj { let p = j.jug.pos; let y = j.jug.yaw; let b = jxmod::comun::cuerpo_base(&jxjuego::personaje::base([p[0], p[1] - 0.95, p[2]], y), j.jug.tumb_k, j.jug.desl_k, 0);
                for n in ["Hips", "Head", "RightUpLeg", "RightLeg", "RightFoot", "LeftUpLeg", "LeftLeg", "LeftFoot", "RightHand", "LeftHand"] { if let Some(i) = pj.indice(n) { let m = jxmotor::mat::mul(&b, &pj.mundo(i));
                    let d = [m[12] - p[0], m[13] - (p[1] - 0.95), m[14] - p[2]]; println!("{n:12} adelante {:+.2} arriba {:+.2} lado {:+.2}", d[0] * y.sin() + d[2] * y.cos(), d[1], d[0] * y.cos() - d[2] * y.sin()); } } } }
        return; }
    // (JXM_EXPORTAR=carpeta: vuelca el mapa —cabecera en JSON, los bloques de datos tal cual— para pasarlo a GLB —el video—)
    if let Ok(dir) = std::env::var("JXM_EXPORTAR") {
        let mp = j.mapa.as_ref().expect("sin mapa"); let c = &mp.esc.c; let _ = std::fs::create_dir_all(&dir);
        let mallas: Vec<_> = c.mallas.iter().map(|m| serde_json::json!({"id": m.id, "v": m.v, "mn": m.mn, "sc": m.sc, "i32": m.i32, "ni": m.ni, "vo": m.vo, "io": m.io})).collect();
        let mats: Vec<_> = c.mats.iter().map(|m| serde_json::json!({"id": m.id, "c": m.c, "t": m.t, "cut": m.cut, "blend": m.blend, "em": m.em, "pbr": m.pbr, "terr": m.terr, "agua": m.agua, "unlit": m.unlit})).collect();
        let texs: Vec<_> = c.texs.iter().map(|t| serde_json::json!({"id": t.id, "n": t.n, "w": t.w, "h": t.h, "a": t.a, "o": t.o})).collect();
        let items: Vec<_> = mp.items.iter().map(|it| serde_json::json!({"m": it.m, "s0": it.s0, "sn": it.sn, "mat": it.mat, "mm": it.mm, "esf": it.esf})).collect();
        let cielo = c.cielo.as_ref().map(|k| serde_json::json!({"top": k.top, "mid": k.mid, "bot": k.bot}));
        let luz = serde_json::json!({"sol": mp.luz.sol, "solC": mp.luz.sol_c, "ambS": mp.luz.amb_s, "ambG": mp.luz.amb_g, "nie": [mp.luz.nie.c, [mp.luz.nie.a, mp.luz.nie.b, 0.0]]});
        let spawns: Vec<_> = mp.spawns.iter().map(|s| serde_json::json!([s.0, s.1])).collect();
        let cab = serde_json::json!({"mapa": mp.nombre, "mallas": mallas, "mats": mats, "texs": texs, "items": items, "cielo": cielo, "luz": luz, "spawns": spawns, "luces": mp.luces});
        std::fs::write(format!("{dir}/lobby.json"), serde_json::to_vec(&cab).unwrap()).unwrap();
        std::fs::write(format!("{dir}/lobby.bin"), &mp.esc.datos).unwrap();
        println!("exportado: {} mallas, {} mats, {} texs, {} items, {} MB de datos", c.mallas.len(), c.mats.len(), c.texs.len(), mp.items.len(), mp.esc.datos.len() / 1048576);
        return;
    }
    let cpu = std::cell::Cell::new(0.0f64);
    // (JXM_AB=1: los cuadros se alternan entre A —lo de siempre— y B —lo que se prueba, ver jxmotor::gpu::AB— y se miden aparte)
    let ab = std::env::var_os("JXM_AB").is_some(); let ab_t = std::cell::Cell::new([0.0f64; 2]); let ab_n = std::cell::Cell::new([0u32; 2]); let medir_ab = std::cell::Cell::new(false);
    let paso = |j: &mut Juego, m: &mut Motor3d| -> f64 { let t = Instant::now();
        let b = ab && !jxmotor::gpu::ab(); if ab { jxmotor::gpu::AB.store(b, std::sync::atomic::Ordering::Relaxed); } unsafe { j.cuadro(m, w, h, &placa).expect("cuadro"); cpu.set(cpu.get() + t.elapsed().as_secs_f64() * 1000.0); m.esperar(); } let ms = t.elapsed().as_secs_f64() * 1000.0; j.medir(ms as f32);
        if medir_ab.get() { let k = b as usize; let mut tt = ab_t.get(); tt[k] += ms; ab_t.set(tt); let mut nn = ab_n.get(); nn[k] += 1; ab_n.set(nn); }
        ms };
    for _ in 0..90 { paso(&mut j, &mut m); }
    // (JXM_JBP_LOTE=id,id,…;rival: para cada uno y cada fase, los 4 ataques —los livianos y el fuerte con una foto en el golpe,
    // la ulti con tres: la cinemática, el ataque y el impacto—: JXM_FOTO{id}_{fase}_{k}.png)
    if let Ok(t) = std::env::var("JXM_JBP_LOTE") { let pr: Vec<&str> = t.split(';').collect(); let rival = pr.get(1).copied().unwrap_or("messi").trim().to_string();
        let pre = std::env::var("JXM_FOTO").unwrap_or("jbp".into()); j.aj.fps = false; j.aj.dinamica = false;
        // (JXM_JBP_FASES=1,2: sólo esas fases —0, 1 o 2—)
        let fases: Vec<usize> = std::env::var("JXM_JBP_FASES").ok().map(|x| x.split(',').filter_map(|f| f.trim().parse().ok()).collect()).unwrap_or(vec![0, 1, 2]);
        for id in pr[0].split(',') { let id = id.trim(); for &fase in &fases {
            j.jbp_prueba(id, fase, &rival, 1); j.dt_fijo = Some(0.05); for _ in 0..400 { paso(&mut j, &mut m); if j.jbp_listo() { break; } }
            let mut k = 0;
            let solo_ulti = std::env::var_os("JXM_JBP_SOLO_ULTI").is_some();
            for lugar in (if solo_ulti { 3 } else { 0 })..4usize {
                j.jbp_prueba(id, fase, &rival, 1); j.dt_fijo = Some(0.05); for _ in 0..3 { paso(&mut j, &mut m); } j.jbp_forzar(true, lugar);
                let ts: &[f32] = match lugar { 3 if solo_ulti => &[0.4, 1.1, 1.66, 2.4, 3.4, 4.1, 4.45, 4.75], 3 => &[1.0, 3.9, 4.72], 2 => &[1.45], _ => &[0.9] };
                let mut tt = 0.0f32;
                for &x in ts { while tt + 1e-4 < x { let d = if x - tt > 0.12 { 0.05 } else { 1.0 / 30.0 }; j.dt_fijo = Some(d); paso(&mut j, &mut m); tt += d; }
                    guardar(&mut m, w, h, &format!("{pre}{id}_{fase}_{k}.png")); k += 1; }
            }
            println!("{id} fase {fase}: listo ({} partículas)", j.ef.cuantas());
        } }
        return; }
    // (JXM_JBP=yo,fase,rival,fase;mio(1/0),lugar;t1,t2,…: una pelea de JBuddys contra el bot, un ataque y fotos a esos segundos)
    if let Ok(t) = std::env::var("JXM_JBP") { let pr: Vec<&str> = t.split(';').collect(); let a: Vec<&str> = pr[0].split(',').collect(); let n = |s: &str| s.trim().parse::<usize>().unwrap_or(0);
        // (JXM_JBP_POS=x,z,giro: la pelea en otro lugar del mapa —el jugador se para ahí antes—; JXM_JBP_CADA=n: una foto cada n cuadros desde 0 hasta el último segundo pedido)
        j.aj.fps = false; j.aj.dinamica = false; println!("jugador: {:?} giro {:.2}", j.jug.pos, j.jug.yaw);
        if let Ok(ps) = std::env::var("JXM_JBP_POS") { let v: Vec<f32> = ps.split(',').filter_map(|x| x.trim().parse().ok()).collect(); if v.len() >= 3 { j.jug.pos[0] = v[0]; j.jug.pos[2] = v[1]; j.jug.yaw = v[2].to_radians(); for _ in 0..30 { paso(&mut j, &mut m); } println!("ahora: {:?}", j.jug.pos); } }
        j.jbp_prueba(a[0], n(a[1]), a[2], n(a[3])); j.dt_fijo = Some(1.0 / 30.0); if std::env::var_os("JXM_SIN_UI").is_some() { j.aj.sin_ui = true; }
        if std::env::var_os("JXM_JBP_RIGIDO").is_some() { j.jbp.sin_pk = [true; 2]; }
        for _ in 0..400 { paso(&mut j, &mut m); if j.jbp_listo() { break; } } println!("modelos listos: {}", j.jbp_listo());
        if let Some(v) = std::env::var("JXM_JBP_PKA").ok().and_then(|x| x.parse::<f32>().ok()) { j.jbp.pk_alto = [v; 2]; }
        let pre = std::env::var("JXM_FOTO").unwrap_or("jbp".into()); let b: Vec<&str> = pr[1].split(',').collect();
        let mut ts: Vec<f32> = pr.get(2).map(|x| x.split(',').filter_map(|y| y.trim().parse().ok()).collect()).unwrap_or_default();
        if let Some(c) = std::env::var("JXM_JBP_CADA").ok().and_then(|x| x.parse::<usize>().ok()) { let fin = ts.last().copied().unwrap_or(3.0); ts = (0..=((fin * 30.0) as usize)).step_by(c.max(1)).map(|k| k as f32 / 30.0 + 1e-3).collect(); }
        if let Ok(c) = std::env::var("JXM_JBP_CAMF") { let v: Vec<f32> = c.split(',').filter_map(|x| x.trim().parse().ok()).collect(); if v.len() >= 4 { j.jbp.cam_fija = Some((v[0] as usize, v[1], v[2], v[3])); } }
        if b[1].trim() == "intro" { j.jbp_prueba(a[0], n(a[1]), a[2], n(a[3])); } else { for _ in 0..4 { paso(&mut j, &mut m); } j.jbp_forzar(b[0].trim() == "1", n(b[1])); }
        let mut tt = 0.0f32; for (k, &x) in ts.iter().enumerate() { while tt + 1e-4 < x { paso(&mut j, &mut m); tt += 1.0 / 30.0; } guardar(&mut m, w, h, &format!("{pre}{k}.png")); }
        return; }
    // (JXM_FOTOS=x,y,z,giro,incl;…: una foto por vista —JXM_FOTO es el prefijo— y termina; JXM_SIN_UI: sin la interfaz)
    if let Ok(t) = std::env::var("JXM_FOTOS") { let pre = std::env::var("JXM_FOTO").unwrap_or("foto".into()); if std::env::var_os("JXM_SIN_UI").is_some() { j.aj.sin_ui = true; } let instr: Vec<u8> = std::env::var("JXM_INSTR").map(|x| x.split(',').filter_map(|y| y.trim().parse().ok()).collect()).unwrap_or_default();
        for (k, vs) in t.split(';').enumerate() { let v: Vec<f32> = vs.split(',').filter_map(|x| x.trim().parse().ok()).collect(); if v.len() < 5 { continue; }
            if let Some(&i) = instr.get(k) { j.zs_probar_instr(i); }
            j.poner_ojos([v[0], v[1], v[2]], v[3].to_radians(), v[4].to_radians()); for _ in 0..12 { paso(&mut j, &mut m); } guardar(&mut m, w, h, &format!("{pre}{k}.png")); }
        return; }
    let mut ojos = [j.jug.pos[0], j.jug.pos[1] + 0.72, j.jug.pos[2]];
    let seguido = std::env::var_os("JXM_SEGUIDO").is_some(); let mut seg: Vec<f64> = vec![];
    // (JXM_AGUA=1: mirando el agua del mapa desde su orilla, un poco arriba)
    if std::env::var_os("JXM_AGUA").is_some() { if let Some(a) = j.mapa.as_ref().and_then(|m| m.esc.c.agua.clone()) { if let Some(pr) = a.prof.as_ref() {
        ojos = [pr.x0 + pr.w * 0.5, a.y + 2.6, pr.z0 + pr.h * 0.5]; println!("agua: y {:.2} · de {:.1},{:.1} a {:.1},{:.1}", a.y, pr.x0, pr.z0, pr.x0 + pr.w, pr.z0 + pr.h); } } }
    // (JXM_NUCLEAR=x,z,kilotones,segundos[,tipo]: una nuclear ya empezada ahí —el hongo—)
    if let Ok(t) = std::env::var("JXM_NUCLEAR") { let v: Vec<&str> = t.split(',').collect(); let f = |i: usize| v.get(i).and_then(|x| x.trim().parse::<f64>().ok()).unwrap_or(0.0);
        j.nuk_prueba([f(0) as f32, 30.0, f(1) as f32], f(2).max(1.0), v.get(4).map(|x| x.trim()).unwrap_or("suelo"), f(3)); }
    // (JXM_OJOS=x,y,z[,giro,inclinación en grados]: desde ahí —la foto, con ese giro—)
    let mut giro0 = 0.0f32; let mut incl: Option<f32> = None;
    if let Ok(t) = std::env::var("JXM_OJOS") { let v: Vec<f32> = t.split(',').filter_map(|x| x.trim().parse().ok()).collect();
        if v.len() >= 3 { ojos = [v[0], v[1], v[2]]; } if v.len() >= 4 { giro0 = v[3]; } if v.len() >= 5 { incl = Some(v[4].to_radians()); } }
    // (JXM_MIRAR_SOL=1: mirando hacia el sol —el giro y la inclinación de JXM_OJOS se suman—)
    if std::env::var_os("JXM_MIRAR_SOL").is_some() { if let Some(l) = j.mapa.as_ref().map(|m| m.luz.sol) { let n = (l[0] * l[0] + l[1] * l[1] + l[2] * l[2]).sqrt().max(1e-6);
        giro0 += l[0].atan2(l[2]).to_degrees(); incl = Some((l[1] / n).asin() + incl.unwrap_or(0.0)); println!("sol: {:?}", l); } }
    cpu.set(0.0); if let Motor3d::Gl(g, _) = &mut m { if let Some(f) = g.fases.as_mut() { f.1.clear(); } g.fases_b.clear(); } medir_ab.set(true); let mut total = 0.0; let mut n = 0; let mut peor = 0f64; let mut por_vista = vec![];
    for (k, yaw) in [0.0f32, 90.0, 180.0, 270.0].iter().enumerate() {
        j.poner_ojos(ojos, (yaw + giro0).to_radians(), incl.unwrap_or(if std::env::var_os("JXM_AGUA").is_some() { -0.35 } else { -0.05 }));
        for _ in 0..8 { paso(&mut j, &mut m); }
        let mut s = 0.0; for _ in 0..20 { let ms = paso(&mut j, &mut m); s += ms; peor = peor.max(ms); }
        total += s; n += 20; por_vista.push(s / 20.0);
        // (JXM_SEGUIDO: además, 20 cuadros seguidos sin esperar a la placa en cada uno —como el juego, que no espera—: el ritmo real)
        if seguido { let t = Instant::now(); for _ in 0..20 { unsafe { j.cuadro(&mut m, w, h, &placa).expect("cuadro"); } j.medir(16.0); } unsafe { m.esperar(); } seg.push(t.elapsed().as_secs_f64() * 1000.0 / 20.0); }
        if k == std::env::var("JXM_FOTO_VISTA").ok().and_then(|x| x.parse().ok()).unwrap_or(0) { if let Ok(f) = std::env::var("JXM_FOTO") { guardar(&mut m, w, h, &f); } }
    }
    let prom = total / n as f64; println!("de eso, armar el cuadro (CPU, hasta mandarlo): {:.1} ms", cpu.get() / (n as f64 + 32.0));
    println!("{} · {}x{} · calidad {} res {}% sombras {} ao {} reflejo {} retoque {} · {}", placa, w, h, cal, j.aj.res, j.aj.sombras, j.aj.ao, j.aj.reflejo, j.aj.retoque, std::env::var("JXM_MAPA").unwrap_or("el de siempre".into()));
    println!("cuadro {:.1} ms = {:.1} fps (por vista: {}) · peor {:.0} ms · resolución dinámica {:.0} % · cpu juego {:?}", prom, 1000.0 / prom, por_vista.iter().map(|x| format!("{x:.1}")).collect::<Vec<_>>().join(" / "), peor, j.drs * 100.0, j.perf);
    if let Some((t, d)) = m.tiempos() { println!("placa {t:.1} ms: {d}"); }
    if j.aj.turbo { println!("JX Turbo: reales {:.1} ms · intermedios {:.1} ms · {} intermedios de {} cuadros · placa (medidores {}): real {:.1} ms, intermedio {:.1} ms · CPU real {:.1} intermedio {:.1} · prendido {}", j.ms_real, j.ms_inter, j.n_inter, n + 32, m.tiene_reloj(), j.placa_ms, j.placa_inter, j.cpu_real, j.cpu_inter, j.turbo_on); }
    if seguido { let p = seg.iter().sum::<f64>() / seg.len() as f64; println!("seguido (sin esperar cada cuadro): {p:.1} ms = {:.1} fps (por vista: {})", 1000.0 / p, seg.iter().map(|x| format!("{x:.1}")).collect::<Vec<_>>().join(" / ")); }
    if std::env::var_os("JXM_RESUMEN").is_some() { println!("{}", m.resumen()); }
    if let Motor3d::Gl2(g, _) = &m { if let Some((_, v)) = &g.fases { println!("fases GL2 (ms por cuadro): {}", v.iter().map(|(k, ms)| format!("{k} {:.1}", ms / (n as f64 + 32.0))).collect::<Vec<_>>().join(" · ")); } }
    if std::env::var_os("JXM_PERFIL").is_some() { if let Motor3d::Gl(g, _) = &m { println!("perfil: {}", g.perfil_resumen()); } }
    if let Motor3d::Gl(g, _) = &m { if let Some((_, v)) = &g.fases {
        let d = if ab { (n as f64 + 32.0) / 2.0 } else { n as f64 + 32.0 };
        println!("fases (ms por cuadro){}: {}", if ab { " A" } else { "" }, v.iter().map(|(k, ms)| format!("{k} {:.1}", ms / d)).collect::<Vec<_>>().join(" · "));
        if ab { println!("fases (ms por cuadro) B: {}", g.fases_b.iter().map(|(k, ms)| format!("{k} {:.1}", ms / d)).collect::<Vec<_>>().join(" · ")); }
    } }
    if ab { let (t, nn) = (ab_t.get(), ab_n.get()); let (a, b) = (t[0] / nn[0].max(1) as f64, t[1] / nn[1].max(1) as f64); println!("A/B: A {a:.1} ms · B {b:.1} ms · B − A = {:+.1} ms ({:+.1} %)", b - a, (b - a) / a * 100.0); }
}

fn guardar(m: &mut Motor3d, w: i32, h: i32, ruta: &str) {
    let dado = match m {
        Motor3d::Vk(v) => unsafe { v.leer_imagen() }.expect("imagen"),
        _ => {
            let (gl, fb): (&glow::Context, Option<glow::Framebuffer>) = match m { Motor3d::Gl(g, f) => (&g.gl, *f), Motor3d::Gl2(g, f) => (&g.gl, *f), _ => unreachable!() };
            let mut px = vec![0u8; (w * h * 4) as usize];
            unsafe { gl.bind_framebuffer(glow::FRAMEBUFFER, fb); gl.read_pixels(0, 0, w, h, glow::RGBA, glow::UNSIGNED_BYTE, glow::PixelPackData::Slice(Some(&mut px))); }
            let fila = (w * 4) as usize; let mut d = vec![0u8; px.len()];
            for y in 0..h as usize { d[y * fila..(y + 1) * fila].copy_from_slice(&px[(h as usize - 1 - y) * fila..(h as usize - y) * fila]); }
            d
        }
    };
    let f = std::fs::File::create(ruta).unwrap(); let mut enc = png::Encoder::new(std::io::BufWriter::new(f), w as u32, h as u32);
    enc.set_color(png::ColorType::Rgba); enc.set_depth(png::BitDepth::Eight); enc.write_header().unwrap().write_image_data(&dado).unwrap();
}
