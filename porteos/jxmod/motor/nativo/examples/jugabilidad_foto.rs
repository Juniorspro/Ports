//! La prueba de jugabilidad.rs (con integrar_jugabilidad.py aplicado a comun.rs): la destrucción de un Sedan contra la
//! pared de RB_Construct a 100 km/h (como pruebas/destruccion.mjs), una explosión al costado de otro auto, una nuclear
//! (Little Boy) vista de lejos, la catapulta, la bomba de Rick Prime, la patada, la linterna, la cámara libre, volar, el
//! muñeco, el SCP, el Cíclope y Pepe (forzado con JXM_PEPE). Saca fotos de cada cosa y escribe los números.
//! Uso: jugabilidad_foto CARPETA [ANCHO ALTO]  (JXM_WWW, JXM_LETRAS y JXM_MOTOR como foto.rs; JXM_SOLO=destruccion,nuclear,hud,editor,tutorial,grieta,…)
use glow::HasContext;
use jxjuego::paquete::Paquete;
use jxmod::comun::{Juego, Placa};
use jxmod::motor::Motor3d;
use jxmotor::gpu::{Motor, Opciones};
use khronos_egl as egl;
use std::path::Path;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let sal = a.get(1).cloned().unwrap_or("/tmp/claude-0/jugabilidad/fotos".into()); std::fs::create_dir_all(&sal).unwrap();
    let (w, h): (i32, i32) = (a.get(2).and_then(|x| x.parse().ok()).unwrap_or(960), a.get(3).and_then(|x| x.parse().ok()).unwrap_or(540));
    let www = std::env::var("JXM_WWW").unwrap_or("/tmp/claude-0/jxm/www_todo".into());
    let let_ = std::env::var("JXM_LETRAS").unwrap_or("/tmp/claude-0/jxm/letras".into());
    let solo = std::env::var("JXM_SOLO").unwrap_or_default(); let hace = |k: &str| solo.is_empty() || solo.split(',').any(|s| s == k);
    let vk = std::env::var("JXM_MOTOR").unwrap_or_default() == "vk"; let g2 = std::env::var("JXM_MOTOR").unwrap_or_default() == "gl2";
    let datos = std::env::temp_dir().join("jxm_jug_datos"); let _ = std::fs::create_dir_all(&datos); let _ = std::fs::remove_file(datos.join("mapa.txt")); let _ = std::fs::remove_file(datos.join("ajustes.txt"));
    let lt = (std::fs::read_to_string(Path::new(&let_).join("letras.json")).ok(), std::fs::read(Path::new(&let_).join("letras.png")).ok());
    let mut j = Juego::nuevo(Paquete::abrir(Path::new(&www)), lt.0, lt.1, Some(datos));
    j.dt_fijo = Some(1.0 / 60.0);
    // (JXM_MENUS: la carpeta con ui/menus.* —el atlas de los menús, como en la app—: la pausa y el menú de objetos de la web)
    if let Ok(menus) = std::env::var("JXM_MENUS") { j.inicio_lector(Box::new(move |n| std::fs::read(Path::new(&menus).join(n)).ok())); }
    let (mut m, placa) = if vk {
        let m = unsafe { jxmotor::vk::Motor::nuevo(None, w as u32, h as u32, Opciones::default()) }.expect("Vulkan"); let p = m.placa.clone(); j.en_uso = Placa::Vulkan; (Motor3d::Vk(m), p)
    } else {
        let e = unsafe { egl::DynamicInstance::<egl::EGL1_5>::load_required() }.expect("libEGL");
        let d = unsafe { e.get_platform_display(0x31DD, egl::DEFAULT_DISPLAY, &[egl::ATTRIB_NONE]) }.expect("pantalla EGL");
        e.initialize(d).unwrap(); e.bind_api(egl::OPENGL_ES_API).unwrap();
        let cfg = e.choose_first_config(d, &[egl::SURFACE_TYPE, egl::PBUFFER_BIT, egl::RENDERABLE_TYPE, egl::OPENGL_ES3_BIT, egl::NONE]).unwrap().or_else(|| e.choose_first_config(d, &[egl::NONE]).unwrap()).unwrap();
        let ctx = e.create_context(d, cfg, None, &[egl::CONTEXT_MAJOR_VERSION, 3, egl::NONE]).unwrap(); e.make_current(d, None, None, Some(ctx)).unwrap();
        let gl = unsafe { glow::Context::from_loader_function(|s| e.get_proc_address(s).map_or(std::ptr::null(), |p| p as *const _)) };
        let placa = unsafe { gl.get_parameter_string(glow::RENDERER) };
        let fb = unsafe { let t = gl.create_renderbuffer().unwrap(); gl.bind_renderbuffer(glow::RENDERBUFFER, Some(t)); gl.renderbuffer_storage(glow::RENDERBUFFER, glow::RGBA8, w, h);
            let f = gl.create_framebuffer().unwrap(); gl.bind_framebuffer(glow::FRAMEBUFFER, Some(f)); gl.framebuffer_renderbuffer(glow::FRAMEBUFFER, glow::COLOR_ATTACHMENT0, glow::RENDERBUFFER, Some(t)); f };
        std::mem::forget(e);
        if g2 { j.en_uso = Placa::Gl2; (Motor3d::Gl2(unsafe { jxmotor::gl2::Motor::nuevo(gl, jxmotor::gl2::Opciones2::default()) }.expect("motor"), Some(fb)), placa) }
        else { (Motor3d::Gl(unsafe { Motor::nuevo(gl, Opciones::default()) }.expect("motor"), Some(fb)), placa) }
    };
    let (wf, hf) = (w as f32, h as f32);
    let paso = |j: &mut Juego, m: &mut Motor3d, n: usize| { for _ in 0..n { unsafe { j.cuadro(m, w, h, &placa).expect("cuadro"); } } };
    let foto = |m: &mut Motor3d, nombre: &str| {
        let dado = match m {
            Motor3d::Vk(v) => unsafe { v.leer_imagen() }.expect("imagen"),
            _ => {
                let (gl, f): (&glow::Context, Option<glow::Framebuffer>) = match m { Motor3d::Gl(g, f) => (&g.gl, *f), Motor3d::Gl2(g, f) => (&g.gl, *f), _ => unreachable!() };
                let mut px = vec![0u8; (w * h * 4) as usize];
                unsafe { gl.bind_framebuffer(glow::FRAMEBUFFER, f); gl.read_pixels(0, 0, w, h, glow::RGBA, glow::UNSIGNED_BYTE, glow::PixelPackData::Slice(Some(&mut px))); }
                let fila = (w * 4) as usize; let mut dado = vec![0u8; px.len()];
                for y in 0..h as usize { dado[y * fila..(y + 1) * fila].copy_from_slice(&px[(h as usize - 1 - y) * fila..(h as usize - y) * fila]); }
                dado
            }
        };
        let ruta = format!("{sal}/{nombre}.png"); let f = std::fs::File::create(&ruta).unwrap(); let mut enc = png::Encoder::new(std::io::BufWriter::new(f), w as u32, h as u32);
        enc.set_color(png::ColorType::Rgba); enc.set_depth(png::BitDepth::Eight); enc.write_header().unwrap().write_image_data(&dado).unwrap(); println!("  → {ruta}");
    };
    // (mirar desde `o` hacia `p`)
    let mirar = |j: &mut Juego, o: [f32; 3], p: [f32; 3]| { let d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; let l = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt(); j.poner_ojos(o, d[0].atan2(d[2]), (d[1] / l).asin()); };
    let boton = |j: &mut Juego, b: jxmod::comun::Boton| { let (x, y) = jxmod::comun::pos_boton(wf, hf, b); j.dedo_abajo(90, x, y, wf, hf); j.dedo_arriba(90); };
    let caminar = |j: &mut Juego, si: bool| { if si { j.dedo_abajo(1, wf * 0.15, hf * 0.75, wf, hf); j.dedo_mueve(1, wf * 0.15, hf * 0.75 - hf * 0.12, hf); } else { j.dedo_arriba(1); } };
    use jxmod::comun::jugabilidad::Bj;
    use jxmod::comun::Boton;

    // ---------------- RB_Construct: el choque y la explosión ----------------
    j.poner_mapa("RB_Construct"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60);
    println!("mapa {} · jugador {:?}", j.mapas[j.mapas.iter().position(|x| x == "RB_Construct").unwrap_or(0)], j.jug.pos);
    if hace("destruccion") {
        let _ = j.crear_en(&mut m, "Sedan", [-2.0, -2.4, 19.2], 0.0); let id = j.objs.last().and_then(|o| o.cuerpo).unwrap();
        mirar(&mut j, [-2.0 + 3.6, -2.4 + 1.6, 19.2 + 6.2], [-2.0, -2.0, 19.2 + 1.8]); paso(&mut j, &mut m, 72);
        let p0 = j.fis.cuerpo(id).unwrap().pos; println!("Sedan en {:?}", p0); foto(&mut m, "des_100_antes");
        if let Some(b) = j.fis.cuerpo_mut(id) { b.vel = [0.0, 0.0, 27.78]; b.despertar(); }
        for k in 0..96 { paso(&mut j, &mut m, 1); if k == 6 { foto(&mut m, "des_100_choque"); } }
        let b = j.fis.cuerpo(id).unwrap(); let v = j.vehs.de(id).unwrap();
        let (autos, piezas) = j.jg_des_info();
        println!("choque a 100 km/h: auto en {:?} · vida {:.0} · ruedas {} · roto {} · ruedas sueltas {} · {:?}", b.pos, v.vida, v.ruedas.len(), v.roto, piezas, autos);
        foto(&mut m, "des_100_despues");
        let p = j.fis.cuerpo(id).unwrap().pos; mirar(&mut j, [p[0] as f32 + 2.6, p[1] as f32 + 1.4, p[2] as f32 - 3.2], [p[0] as f32, p[1] as f32, p[2] as f32 + 1.2]); paso(&mut j, &mut m, 3); foto(&mut m, "des_100_trompa");
        paso(&mut j, &mut m, 240); foto(&mut m, "des_100_humo");
        // una explosión al costado de otro auto
        let _ = j.crear_en(&mut m, "Sedan", [8.0, -2.4, 10.0], 0.0); let id2 = j.objs.last().and_then(|o| o.cuerpo).unwrap(); paso(&mut j, &mut m, 60);
        let p2 = j.fis.cuerpo(id2).unwrap().pos; let pe = [p2[0] as f32 + 2.6, p2[1] as f32, p2[2] as f32];
        mirar(&mut j, [p2[0] as f32 + 5.0, p2[1] as f32 + 1.2, p2[2] as f32 - 3.0], [p2[0] as f32, p2[1] as f32, p2[2] as f32]);
        j.jg_prueba("explosion", pe, ""); paso(&mut j, &mut m, 2); foto(&mut m, "des_explosion_0"); paso(&mut j, &mut m, 150);
        let p2 = j.fis.cuerpo(id2).unwrap().pos; mirar(&mut j, [p2[0] as f32 + 4.0, p2[1] as f32 + 1.0, p2[2] as f32 - 1.0], [p2[0] as f32, p2[1] as f32, p2[2] as f32]); paso(&mut j, &mut m, 3);
        let (autos, _) = j.jg_des_info(); println!("explosión al costado: {:?} · vida {:.0}", autos, j.vehs.de(id2).map(|v| v.vida).unwrap_or(0.0)); foto(&mut m, "des_explosion_lado");
    }
    // ---------------- el agua de Source (dev/water_normal de HL2 bajada de archive.org, y el material del mapa) ----------------
    if hace("agua_src") {
        let arch = std::env::temp_dir().join("jxm_jug_datos/hl2_water_normal.vtf"); if std::env::var_os("JXM_BAJAR_DE_NUEVO").is_some() { let _ = std::fs::remove_file(&arch); }
        j.gmod.http_bin = Some(std::sync::Arc::new(|u: &str| {
            let o = std::process::Command::new("curl").args(["-sL", "--max-time", "240", "-w", "\n%{http_code}", u]).output().map_err(|e| e.to_string())?;
            let mut b = o.stdout; let i = b.iter().rposition(|c| *c == b'\n').unwrap_or(0); let cod: u16 = String::from_utf8_lossy(&b[i + 1..]).trim().parse().unwrap_or(0); b.truncate(i); Ok((cod, b))
        }));
        let v = j.aguas.vols.iter().max_by(|a, b| (a.hx * a.hz).partial_cmp(&(b.hx * b.hz)).unwrap()).cloned().unwrap();
        let (cx, cz, y1) = (v.cx as f32, v.cz as f32, v.y1 as f32);
        let vistas = [([cx - 22.0, y1 + 2.0, cz + 34.0], [cx + 6.0, y1 - 1.0, cz - 6.0]), ([cx + 3.0, y1 + 3.5, cz + 8.0], [cx, y1, cz + 2.0]), ([cx - 10.0, y1 + 0.6, cz + 20.0], [cx + 10.0, y1 + 0.6, cz - 20.0])];
        for (k, (o, p)) in vistas.iter().enumerate() { mirar(&mut j, *o, *p); paso(&mut j, &mut m, 3); foto(&mut m, &format!("agua_propia_{k}")); }
        let t0 = std::time::Instant::now();
        while j.jg.agua.src.cuadros.is_none() && j.jg.agua.src.error.is_none() && t0.elapsed().as_secs() < 250 { paso(&mut j, &mut m, 1); std::thread::sleep(std::time::Duration::from_millis(100)); }
        println!("agua de Source: textura {:?} en {:.1} s · error {:?} · archivo {} bytes", j.jg.agua.src.cuadros.as_ref().map(|c| (c.0, c.1, c.2)), t0.elapsed().as_secs_f32(), j.jg.agua.src.error, std::fs::metadata(&arch).map(|m| m.len()).unwrap_or(0));
        paso(&mut j, &mut m, 3); println!("puesta en {:?}", j.jg.agua.src.puesta);
        for (k, (o, p)) in vistas.iter().enumerate() { mirar(&mut j, *o, *p); paso(&mut j, &mut m, 3); foto(&mut m, &format!("agua_source_{k}")); }
    }
    // ---------------- dónde está el agua en el menú de objetos ----------------
    if hace("menu_agua") {
        boton(&mut j, Boton::Objetos); paso(&mut j, &mut m, 20); foto(&mut m, "menu_objetos");
        let k = j.catalogo.iter().position(|c| c.0 == "Agua").unwrap_or(0); if let Some(mm) = j.menu.as_mut() { mm.sub = k; } paso(&mut j, &mut m, 20); foto(&mut m, "menu_agua");
        if let Some(mm) = j.menu.as_mut() { mm.sub = 0; } paso(&mut j, &mut m, 20); foto(&mut m, "menu_opciones");
        println!("categorías: {:?}", j.catalogo.iter().map(|c| format!("{} ({})", c.0, c.1.len())).collect::<Vec<_>>());
        if let Some(a) = j.catalogo.iter().find(|c| c.0 == "Agua") { println!("Agua: {:?}", a.1.iter().take(12).collect::<Vec<_>>()); }
    }
    // ---------------- las olas simuladas y lo que se llena de agua (olas.rs, flotar.rs) ----------------
    if hace("olas") {
        let v = j.aguas.vols.iter().max_by(|a, b| (a.hx * a.hz).partial_cmp(&(b.hx * b.hz)).unwrap()).cloned().unwrap();
        let (cx, cz, y1) = (v.cx as f32 - 10.0, v.cz as f32 + 10.0, v.y1 as f32);
        mirar(&mut j, [cx - 7.0, y1 + 4.5, cz + 7.0], [cx, y1, cz]); paso(&mut j, &mut m, 30); foto(&mut m, "olas_quieta");
        for q in [[-1.0f32, -1.0], [1.5, 0.0], [0.0, 1.5]] { let _ = j.crear_en(&mut m, "Box2", [cx + q[0], y1 + 3.0, cz + q[1]], 0.0); }
        let mut hmax = 0.0f32;
        for k in 0..150 { paso(&mut j, &mut m, 1); if let Some(o) = &j.aguas.olas { hmax = hmax.max(o.h.iter().map(|x| x.abs()).fold(0.0, f32::max)); }
            if k == 48 { foto(&mut m, "olas_1"); } if k == 70 { foto(&mut m, "olas_2"); } if k == 110 { foto(&mut m, "olas_3"); } }
        let movidas = j.aguas.olas.as_ref().map_or(0, |o| o.h.iter().filter(|x| x.abs() > 0.005).count());
        println!("olas: hasta {:.1} cm · celdas con más de 5 mm al final: {movidas} · grilla en {:?}", hmax * 100.0, j.aguas.olas.as_ref().map(|o| (o.x0, o.z0, o.y)));
        // un auto que cae al agua: flota un rato, se llena por las rendijas largando aire y se va al fondo
        let _ = j.crear_en(&mut m, "Sedan", [cx + 5.0, y1 + 2.5, cz - 5.0], 0.0); let auto = j.objs.last().and_then(|o| o.cuerpo);
        if let Some(id) = auto { if let Some(h) = j.aguas.cuerpos.get(&id).and_then(|f| f.hueco.as_ref()) { println!("auto: hueco {:.1} m³, entra {:.2} m³/s", h.v_cav, h.fuga); } else { println!("auto: NO es hueco"); } }
        mirar(&mut j, [cx + 1.0, y1 + 3.0, cz - 1.0], [cx + 5.0, y1, cz - 5.0]);
        for k in 0..2400 { paso(&mut j, &mut m, 1);
            if k % 300 == 299 { if let Some(b) = auto.and_then(|id| j.fis.cuerpo(id)) { println!("  t {:.0} s · auto a {:.2} m de la superficie · lleno {:.0} %", (k + 1) as f32 / 60.0, b.pos[1] as f32 - y1, auto.and_then(|id| j.aguas.lleno(id)).unwrap_or(-1.0) * 100.0); } }
            if k == 120 { foto(&mut m, "auto_flota"); } if k == 900 { foto(&mut m, "auto_llenandose"); } }
        if let Some(b) = auto.and_then(|id| j.fis.cuerpo(id)) { let p = b.pos; mirar(&mut j, [p[0] as f32 + 3.0, (p[1] as f32 + 1.5).min(y1 - 0.5), p[2] as f32 + 3.0], [p[0] as f32, p[1] as f32, p[2] as f32]); paso(&mut j, &mut m, 3); foto(&mut m, "auto_fondo"); }
    }
    // ---------------- el agua de partículas (agua_juego.rs) ----------------
    if hace("agua") {
        { let k = ["bottle", "botella", "bucket", "balde", "bathtub", "tub", "trash", "can", "lata", "mug", "taza", "cup", "vaso", "pot", "olla", "bowl", "vase", "kettle", "jar", "barrel", "barril", "carton", "jug", "pail", "sink"];
          let mut hay = vec![]; for (cat, its) in &j.catalogo { for it in its { let l = it.to_lowercase(); if k.iter().any(|x| l.contains(x)) { hay.push(format!("{cat}/{it}")); } } }
          println!("recipientes en el catálogo ({}): {:?}", hay.len(), hay); }
        for v in &j.aguas.vols { println!("agua del mapa: centro ({:.1}, {:.1}) medio ({:.1}, {:.1}) de {:.2} a {:.2}", v.cx, v.cz, v.hx, v.hz, v.y0, v.y1); }
        j.jug.noclip = false; paso(&mut j, &mut m, 30);
        let b0 = j.jug.pos; let fw = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()]; let pie = b0[1] - 0.95;
        let frente = [b0[0] + fw[0] * 3.5, pie, b0[2] + fw[2] * 3.5];
        let ojo = [b0[0] - fw[0] * 1.5 + 1.2, pie + 2.2, b0[2] - fw[2] * 1.5];
        // 1) un montón de agua en el piso (1000 L): cae, se desparrama y se queda quieta
        mirar(&mut j, [b0[0], b0[1] + 0.7, b0[2]], frente); paso(&mut j, &mut m, 2);
        j.agua_poner("pileta"); let n0 = j.jg.agua.flu.cuantas();
        let mut ms = vec![]; let mut cuadro = vec![];
        mirar(&mut j, ojo, [frente[0], pie + 0.4, frente[2]]);
        for k in 0..300 { let t = std::time::Instant::now(); paso(&mut j, &mut m, 1); cuadro.push(t.elapsed().as_secs_f32() * 1000.0); ms.push(j.jg.agua.flu.ms);
            if k == 20 { foto(&mut m, "agua_cae"); } if k == 90 { foto(&mut m, "agua_desparrama"); } }
        foto(&mut m, "agua_quieta");
        let vm = j.jg.agua.flu.v.iter().map(|v| (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt()).sum::<f32>() / j.jg.agua.flu.cuantas().max(1) as f32;
        let bajo = j.jg.agua.flu.x.iter().filter(|p| p[1] < pie - 0.3).count();
        ms.sort_by(|a, b| a.partial_cmp(b).unwrap()); cuadro.sort_by(|a, b| a.partial_cmp(b).unwrap());
        println!("agua en el piso: {n0} → {} partículas · se fueron por debajo del piso {bajo} · velocidad media al final {vm:.3} m/s · fluido {:.2} ms (p95 {:.2}) · cuadro {:.1} ms (p95 {:.1})", j.jg.agua.flu.cuantas(), ms[ms.len() / 2], ms[ms.len() * 95 / 100], cuadro[cuadro.len() / 2], cuadro[cuadro.len() * 95 / 100]);
        // 2) una caja que cae en el agua de partículas: la salpica y la corre
        let _ = j.crear_en(&mut m, "Box2", [frente[0], pie + 2.5, frente[2]], 0.0); let caja = j.objs.last().and_then(|o| o.cuerpo);
        let mut toco = 0; for k in 0..60 { paso(&mut j, &mut m, 1); toco = toco.max(j.jg.agua.flu.objetos); if k == 14 { foto(&mut m, "agua_caja_cae"); } }
        let pc = caja.and_then(|c| j.fis.cuerpo(c)).map(|b| b.pos).unwrap_or_default(); println!("caja en el agua de partículas: {:?} · el agua la tocó (objetos a la vez: {toco})", pc);
        // 3) el jugador camina por el agua: la corre
        j.jug.noclip = false; j.jug.pos = [frente[0] - fw[0] * 2.5, b0[1], frente[2] - fw[2] * 2.5]; j.jug.vel = [0.0; 3]; j.jug.yaw = fw[0].atan2(fw[2]); j.jug.pitch = 0.45; paso(&mut j, &mut m, 5);
        caminar(&mut j, true); let mut toques = 0; for k in 0..70 { paso(&mut j, &mut m, 1); toques = toques.max(j.jg.agua.flu.toques_jug); if k == 40 { foto(&mut m, "agua_caminar"); } } caminar(&mut j, false);
        println!("caminando por el agua: hasta {toques} partículas tocándolo a la vez");
        // 4) la manguera contra el piso y una canilla
        j.jug.pos = b0; j.jug.vel = [0.0; 3]; mirar(&mut j, [b0[0], b0[1] + 0.7, b0[2]], [frente[0] + fw[2] * 4.0, pie, frente[2] - fw[0] * 4.0]); paso(&mut j, &mut m, 2);
        j.agua_poner("manguera"); for k in 0..90 { paso(&mut j, &mut m, 1); if k == 60 { foto(&mut m, "agua_manguera"); } } j.agua_poner("manguera");
        println!("manguera: {} partículas", j.jg.agua.flu.cuantas());
        // 5) el agua del mapa: una caja que cae adentro (salpicón de verdad y burbujas)
        if let Some(v) = j.aguas.vols.iter().max_by(|a, b| (a.hx * a.hz).partial_cmp(&(b.hx * b.hz)).unwrap()).cloned() {
            j.agua_poner("secar"); let (cx, cz, y1) = (v.cx as f32, v.cz as f32, v.y1 as f32);
            mirar(&mut j, [cx + 4.0, y1 + 2.2, cz + 4.0], [cx, y1, cz]); paso(&mut j, &mut m, 3);
            let _ = j.crear_en(&mut m, "Box2", [cx, y1 + 3.0, cz], 0.0);
            let mut maxp = 0; for k in 0..90 { paso(&mut j, &mut m, 1); maxp = maxp.max(j.jg.agua.flu.cuantas()); if k == 46 { foto(&mut m, "agua_mapa_salpica"); } if k == 60 { foto(&mut m, "agua_mapa_salpica2"); } }
            println!("salpicón en el agua del mapa: hasta {maxp} partículas · quedan {} · burbujas/gotas vivas {}", j.jg.agua.flu.cuantas(), j.ef.cuantas());
            // abajo del agua: las burbujas
            mirar(&mut j, [cx + 1.5, (y1 - 0.8).max(v.y0 as f32 + 0.3), cz + 1.5], [cx, y1 - 0.6, cz]); let _ = j.crear_en(&mut m, "Box2", [cx + 0.3, y1 + 2.0, cz], 0.0);
            for k in 0..90 { paso(&mut j, &mut m, 1); if k == 62 { foto(&mut m, "agua_burbujas"); } if k == 80 { foto(&mut m, "agua_burbujas2"); } }
        }
        // 6) los huecos en el agua del mapa: una botella y un florero que caen (se llenan, burbujas, se hunden o flotan)
        if let Some(v) = j.aguas.vols.iter().max_by(|a, b| (a.hx * a.hz).partial_cmp(&(b.hx * b.hz)).unwrap()).cloned() {
            let (cx, cz, y1) = (v.cx as f32 - 3.0, v.cz as f32 + 3.0, v.y1 as f32);
            let mut ids = vec![];
            for (k, n) in ["bottle3", "Vase"].iter().enumerate() { let _ = j.crear_en(&mut m, n, [cx + k as f32 * 1.5, y1 + 1.5, cz], 0.0); if let Some(id) = j.objs.last().and_then(|o| o.cuerpo) { ids.push((n.to_string(), id)); } }
            for (n, id) in &ids { if let Some(h) = j.aguas.cuerpos.get(id).and_then(|f| f.hueco.as_ref()) { println!("{n}: hueco cavidad {:.0} % de {:.2} L, boca r {:.3} m, eje {:?}", h.cav * 100.0, h.v_cav * 1000.0, h.boca_r, h.eje); } else { println!("{n}: NO es hueco"); } }
            mirar(&mut j, [cx + 4.5, y1 + 1.2, cz + 3.5], [cx + 0.7, y1 - 0.2, cz]);
            let mut bur = 0usize;
            for k in 0..420 { let antes = j.ef.cuantas(); paso(&mut j, &mut m, 1); bur += j.ef.cuantas().saturating_sub(antes);
                if k % 60 == 59 { let t: Vec<String> = ids.iter().map(|(n, id)| format!("{n}: y {:.2} lleno {:.0} %", j.fis.cuerpo(*id).map_or(0.0, |b| b.pos[1] - v.y1), j.aguas.lleno(*id).unwrap_or(-1.0) * 100.0)).collect(); println!("  t {:.0} s · {}", (k + 1) as f32 / 60.0, t.join(" · ")); }
                if k == 40 { foto(&mut m, "hueco_cae"); } }
            foto(&mut m, "hueco_final");
            // abajo del agua, mirando el florero
            if let Some(b) = ids.get(1).and_then(|(_, id)| j.fis.cuerpo(*id)) { let p = b.pos; mirar(&mut j, [p[0] as f32 + 1.2, (p[1] as f32 + 0.3).min(y1 - 0.4), p[2] as f32 + 1.0], [p[0] as f32, p[1] as f32, p[2] as f32]); paso(&mut j, &mut m, 2); foto(&mut m, "hueco_abajo"); }
            println!("huecos: burbujas y gotas nuevas en 7 s: {bur}");
        }
        j.agua_poner("secar");
    }
    // ---------------- la Comunidad: Mega rampa (entidades.js) ----------------
    if hace("radio") {
        // (la radio de Props → Opciones y la tele —el objeto TV—: Usar abre su panel con lo de la tienda de verdad, por curl)
        j.gmod.http_bin = Some(std::sync::Arc::new(|u: &str| { let o = std::process::Command::new("curl").args(["-s", "--max-time", "30", "-w", "\n%{http_code}", u]).output().map_err(|e| e.to_string())?;
            let mut b = o.stdout; let i = b.iter().rposition(|c| *c == b'\n').unwrap_or(0); let cod: u16 = String::from_utf8_lossy(&b[i + 1..]).trim().parse().unwrap_or(0); b.truncate(i); Ok((cod, b)) }));
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60); j.jug.noclip = false; paso(&mut j, &mut m, 20);
        j.jg.ents.poner = Some("radio"); paso(&mut j, &mut m, 3);
        let (rp, _) = j.jg.ents.lugar("radio").unwrap(); println!("radio en {:?}", rp);
        let f = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()];
        mirar(&mut j, [rp[0] - f[0] * 1.3 + f[2] * 0.6, rp[1] + 0.9, rp[2] - f[2] * 1.3 - f[0] * 0.6], [rp[0], rp[1] + 0.25, rp[2]]); paso(&mut j, &mut m, 3); foto(&mut m, "radio");
        mirar(&mut j, [rp[0] - f[0] * 1.4, rp[1] + 1.0, rp[2] - f[2] * 1.4], [rp[0], rp[1] + 0.23, rp[2]]); paso(&mut j, &mut m, 3);
        println!("lo que se mira: {:?}", j.jg.usar_txt); boton(&mut j, Boton::Usar); paso(&mut j, &mut m, 2);
        let t0 = std::time::Instant::now(); while j.med.res.is_empty() && j.med.error.is_none() && t0.elapsed().as_secs() < 25 { paso(&mut j, &mut m, 1); std::thread::sleep(std::time::Duration::from_millis(100)); }
        paso(&mut j, &mut m, 40); println!("radio: {} emisoras · error {:?}", j.med.res.len(), j.med.error); foto(&mut m, "radio_panel");
        j.ini.panel = None; j.ini.desde_juego = false; paso(&mut j, &mut m, 5);
        let _ = j.crear_en(&mut m, "TV", [rp[0] + f[2] * 2.0, rp[1] + 0.5, rp[2] - f[0] * 2.0], j.jug.yaw + 3.14); paso(&mut j, &mut m, 60);
        let tv = j.objs.last().map(|o| (o.pos, o.id)).unwrap(); println!("tele {:?}", tv);
        mirar(&mut j, [tv.0[0] - f[0] * 1.8, tv.0[1] + 0.6, tv.0[2] - f[2] * 1.8], tv.0); paso(&mut j, &mut m, 3); foto(&mut m, "tele");
        println!("lo que se mira: {:?}", j.jg.usar_txt); boton(&mut j, Boton::Usar); paso(&mut j, &mut m, 2);
        let t0 = std::time::Instant::now(); while j.med.res.is_empty() && j.med.error.is_none() && t0.elapsed().as_secs() < 25 { paso(&mut j, &mut m, 1); std::thread::sleep(std::time::Duration::from_millis(100)); }
        paso(&mut j, &mut m, 40); println!("tele: {} videos · error {:?}", j.med.res.len(), j.med.error); foto(&mut m, "tele_panel");
        j.ini.panel = None; j.ini.desde_juego = false;
    }
    if hace("fondos") {
        // (las fotos para los fondos del inicio: cada mapa desde donde aparecés, sin interfaz)
        j.aj.sin_ui = true; j.aj.fps = false;
        for mp in ["RB_Flatgrass", "RB_Ciudad", "RB_Isla", "RB_Desierto", "RB_Colinas", "RB_Llanura"] {
            j.poner_mapa(mp); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 90); j.jug.pitch = 0.05; paso(&mut j, &mut m, 10); foto(&mut m, &format!("fondo_{mp}"));
        }
    }
    if hace("construir") {
        // (el modo construcción: la cuadrícula donde se apunta y el holograma de la copia en el eje Z y libre —ZXY—)
        j.aj.fps = false; j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60);
        let nom = j.catalogo.iter().filter(|c| c.0 != "Opciones" && c.0 != "Munición" && c.0 != "Mundo" && c.0 != "Agua").flat_map(|c| c.1.iter()).find(|x| !x.contains(':')).cloned().expect("un prop");
        j.jug.yaw = 0.0; j.jug.pitch = -0.25; let pj = j.jug.pos;
        let _ = unsafe { j.crear(&mut m, &nom, [pj[0], pj[1] + 1.0, pj[2] + 6.0], [0.0, 0.0, 0.0, 1.0], true, false) }; paso(&mut j, &mut m, 60);
        // (mirando al prop: desde los ojos a su centro)
        { let (o, b) = (j.jug.pos, j.objs[0].pos); let (dx, dy, dz) = (b[0] - o[0], b[1] - (o[1] + 0.75), b[2] - o[2]); j.jug.yaw = dx.atan2(dz); j.jug.pitch = dy.atan2((dx * dx + dz * dz).sqrt()); }
        j.cons_alternar(); paso(&mut j, &mut m, 2); foto(&mut m, "construir_grilla");
        let ok = unsafe { j.cons_disparo(&mut m, false) }; eprintln!("copiar: {ok} {:?}", j.cons.fuente.as_ref().map(|f| (f.nombre.clone(), f.tam)));
        j.cons_eje(0); j.jug.yaw += 0.3; paso(&mut j, &mut m, 2); foto(&mut m, "construir_z");
        // (Repetir: la primera copia fija el paso; las siguientes salen solas en orden)
        for _ in 0..5 { let _ = unsafe { j.cons_disparo(&mut m, false) }; paso(&mut j, &mut m, 2); }
        j.jug.yaw -= 0.3; paso(&mut j, &mut m, 2); foto(&mut m, "construir_fila");
        j.cons_eje(3); j.jug.yaw = -0.3; j.jug.pitch = -0.4; paso(&mut j, &mut m, 2); foto(&mut m, "construir_libre");
        eprintln!("objetos: {}", j.objs.len());
    }
    if hace("simple") {
        // (el gráfico Simple contra Medio: el mismo lugar, el tiempo de cada cuadro y la foto)
        j.aj.sin_ui = true; j.aj.fps = false; j.aj.dinamica = false; j.aj.turbo = false; j.aj.auto = false; j.aj.res = 100;
        j.poner_mapa("RB_Ciudad"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60); j.jug.pitch = 0.0;
        // (alternadas tres vueltas y el mejor tiempo de cada una: así el ruido de la máquina no decide)
        let confs = [(false, 0usize, "simple_patata"), (false, 2, "simple_medio"), (false, 2, "simple_medio_reflejo"), (true, 1, "simple_simple"), (false, 4, "simple_ultra"), (false, 5, "simple_definitivo")];
        let mut mejor = [f32::MAX; 6];
        for vuelta in 0..3 { for (i, (simple, cal, n)) in confs.iter().enumerate() {
            j.aj.simple = *simple; j.aj.poner_calidad(*cal); if n.ends_with("_reflejo") { j.aj.reflejo = true; } paso(&mut j, &mut m, 12);
            let t0 = std::time::Instant::now(); paso(&mut j, &mut m, 24); mejor[i] = mejor[i].min(t0.elapsed().as_secs_f32() * 1000.0 / 24.0);
            if vuelta == 2 { eprintln!("{n}: {:.1} ms por cuadro", mejor[i]); foto(&mut m, n); }
        } }
    }
    if hace("frutiger") {
        // (el cielo Frutiger propio: mirando arriba al sol, de costado y la burbujas, y comparado con el del mapa)
        j.aj.sin_ui = true; j.aj.fps = false; j.aj.dinamica = false; j.aj.turbo = false; j.aj.auto = false; j.aj.res = 100; j.aj.poner_calidad(std::env::var("JXM_CAL").ok().and_then(|x| x.parse().ok()).unwrap_or(3));
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 90);
        for (cielo, pitch, yaw, n) in [(1u8, 0.35f32, 0.0f32, "frutiger_mapa"), (2, 0.35, 0.0, "frutiger_frente"), (2, 0.9, 1.6, "frutiger_arriba"), (2, 0.15, 3.2, "frutiger_horizonte")] {
            j.aj.cielo = cielo; j.jug.pitch = pitch; j.jug.yaw = yaw; paso(&mut j, &mut m, 8); foto(&mut m, n);
        }
    }
    if hace("pantalla") {
        // (la pantalla de video de las Opciones: puesta delante, en 3,2 m y en 8 m)
        j.aj.sin_ui = true; j.aj.res = 100; j.aj.dinamica = false; j.aj.turbo = false; if std::env::var_os("JXM_SIN_CALIDAD").is_none() { j.aj.poner_calidad(3); }
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60); j.jug.pitch = 0.0;
        j.jg.ents.poner = Some("pantalla"); paso(&mut j, &mut m, 3);
        j.jug.yaw += 0.0; let p0 = j.jug.pos; j.jug.pos = [p0[0] - j.jug.yaw.sin() * 3.0, p0[1], p0[2] - j.jug.yaw.cos() * 3.0]; paso(&mut j, &mut m, 10); foto(&mut m, "pantalla_32"); println!("pantalla: dibujos {} · {}", m.dibujos(), m.resumen());
        // (con un video: JXM_TELE_PRUEBA pone la imagen de prueba —arriba azul, abajo rojo, franja blanca a la izquierda— en la
        // pantalla, dentro del mundo: de frente, de costado, girando la cámara y de cerca)
        if let Some((id, ep)) = j.jg.ents.lista.iter().find(|e| e.t == "pantalla").map(|e| (e.id, e.p)) {
            j.med.teles.insert(jxmod::comun::paneles_juego::medios::PANT_BIT | id, ("dQw4w9WgXcQ".into(), "prueba".into(), 0.8, -1)); paso(&mut j, &mut m, 5); foto(&mut m, "pantalla_video_frente");
            let (f, r) = ([j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()], [-j.jug.yaw.cos(), 0.0, j.jug.yaw.sin()]);
            for (n, o, mira) in [("costado", [ep[0] - f[0] * 2.5 + r[0] * 3.0, ep[1] + 1.6, ep[2] - f[2] * 2.5 + r[2] * 3.0], [ep[0], ep[1] + 1.5, ep[2]]),
                ("girando", [ep[0] - f[0] * 3.0, ep[1] + 1.6, ep[2] - f[2] * 3.0], [ep[0] + r[0] * 2.5, ep[1] + 1.2, ep[2] + r[2] * 2.5]),
                ("cerca", [ep[0] - f[0] * 1.0 - r[0] * 0.6, ep[1] + 1.2, ep[2] - f[2] * 1.0 - r[2] * 0.6], [ep[0], ep[1] + 1.4, ep[2]])] {
                mirar(&mut j, o, mira); paso(&mut j, &mut m, 3); foto(&mut m, &format!("pantalla_video_{n}")); }
            println!("pantalla: esquinas {:?}", j.med.esq_mundo.get(&(jxmod::comun::paneles_juego::medios::PANT_BIT | id)));
            // (JXM_TELE_VIDEO: una toma de 160 cuadros con el video en la tele, acercándose y rodeándola —para armar un video—)
            if std::env::var_os("JXM_TELE_VIDEO").is_some() {
                j.aj.sin_ui = false; let _ = std::fs::create_dir_all(format!("{}/toma", std::env::args().nth(1).unwrap_or_default()));
                for k in 0..160 { let t = k as f32 / 159.0; let ang = -0.9 + 1.5 * t; let d = 6.5 - 3.0 * t;
                    let o = [ep[0] - (f[0] * ang.cos() - r[0] * ang.sin()) * d, ep[1] + 1.7, ep[2] - (f[2] * ang.cos() - r[2] * ang.sin()) * d];
                    mirar(&mut j, o, [ep[0], ep[1] + 1.4, ep[2]]); paso(&mut j, &mut m, 1); foto(&mut m, &format!("toma/f{k:03}")); }
                j.aj.sin_ui = true;
            }
            // (la de otro de la sala: llega por la red con su video y se ve igual, a 4 m al costado)
            let f2 = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()]; let otra = [ep[0] - f2[2] * 4.5, ep[1], ep[2] + f2[0] * 4.5];
            let x = serde_json::json!({ "n": 7, "d": { "t": "pantalla", "p": otra, "yaw": j.jug.yaw + std::f32::consts::PI, "prm": { "w": 2.0 } }, "v": "yt:9bZkp7q19f0", "tt": "de otro" });
            unsafe { j.ent_prueba_red(&mut m, "otro123", None, &serde_json::json!([x])); }
            let rid = j.jg.ents.lista.iter().find(|e| e.dueno.is_some() && e.t == "pantalla").map(|e| e.id);
            let tele = rid.and_then(|r| j.med.teles.get(&(jxmod::comun::paneles_juego::medios::PANT_BIT | r)).map(|t| t.0.clone()));
            println!("pantalla: la de otro {:?} · su video {:?}", rid, tele);
            mirar(&mut j, [ep[0] - f[0] * 6.0 - r[0] * 2.0, ep[1] + 1.6, ep[2] - f[2] * 6.0 - r[2] * 2.0], [otra[0] * 0.5 + ep[0] * 0.5, ep[1] + 1.3, otra[2] * 0.5 + ep[2] * 0.5]); paso(&mut j, &mut m, 5); foto(&mut m, "pantalla_dos");
        }
        if let Some(id) = j.jg.ents.lista.iter().find(|e| e.t == "pantalla").map(|e| e.id) { j.ent_pantalla_tam(id, 8.0); }
        j.jug.pos = [p0[0] - j.jug.yaw.sin() * 9.0, p0[1], p0[2] - j.jug.yaw.cos() * 9.0]; j.jug.pitch = 0.12; paso(&mut j, &mut m, 10); foto(&mut m, "pantalla_8");
        // (la medición de la tele en textura: una textura externa sin imagen —como el WebView que no dibuja— tiene que medir negro,
        // sin errores de GL y sin romper el cuadro que sigue)
        { let t = unsafe { m.textura_externa() }; let b = unsafe { m.brillo_externa(t) }; paso(&mut j, &mut m, 2); foto(&mut m, "pantalla_tras_medir");
          println!("tele: textura externa {t} · brillo medido {b:?}"); }
        // (la Physics Gun la agarra y la lleva —girando la cámara 0,6 rad— y la Tool Gun «Remove» la saca)
        if let Some(id) = j.jg.ents.lista.iter().find(|e| e.t == "pantalla" && e.dueno.is_none()).map(|e| e.id) {
            j.aj.sin_ui = false; j.ent_pantalla_tam(id, 3.2); let ep = j.jg.ents.lista.iter().find(|e| e.id == id).map(|e| e.p).unwrap();
            if let Some(i) = jxmod::armas::ARMAS.iter().position(|a| a.n == "PhysicsGun") { j.armas.elegir(&mut j.fis, i); } paso(&mut j, &mut m, 40);
            let yw = j.jug.yaw; mirar(&mut j, [ep[0] - yw.sin() * 5.0, ep[1] + 1.7, ep[2] - yw.cos() * 5.0], [ep[0], ep[1] + 1.5, ep[2]]); paso(&mut j, &mut m, 3);
            let (x, y) = jxmod::comun::pos_boton(wf, hf, jxmod::comun::Boton::Disparo); j.dedo_abajo(91, x, y, wf, hf); j.dedo_arriba(91); paso(&mut j, &mut m, 2);
            println!("physgun: llevando {:?}", j.jg.ents.llevar);
            for _ in 0..30 { j.jug.yaw += 0.02; paso(&mut j, &mut m, 1); } foto(&mut m, "pantalla_llevada");
            j.dedo_abajo(91, x, y, wf, hf); j.dedo_arriba(91); paso(&mut j, &mut m, 2);
            let ep2 = j.jg.ents.lista.iter().find(|e| e.id == id).map(|e| e.p).unwrap(); println!("physgun: de {:?} a {:?} · suelta {:?}", ep, ep2, j.jg.ents.llevar);
            // (la Tool Gun con «Remove»)
            if let Some(i) = jxmod::armas::ARMAS.iter().position(|a| a.n == "ToolBaton") { j.armas.elegir(&mut j.fis, i); } if let Some(k) = j.her.lista.iter().position(|h| h.n == "Remove") { j.her.sel = k; } paso(&mut j, &mut m, 40);
            let e2 = j.jg.ents.lista.iter().find(|e| e.id == id).map(|e| (e.p, e.q)).unwrap(); let c = jxmod::comun::jugabilidad::qrot(e2.1, [0.0, 1.6, 0.0]);
            let objetivo = [e2.0[0] + c[0], e2.0[1] + c[1], e2.0[2] + c[2]]; let f = jxmod::comun::jugabilidad::qrot(e2.1, [0.0, 0.0, -4.0]);
            mirar(&mut j, [objetivo[0] + f[0], objetivo[1] + 0.2, objetivo[2] + f[2]], objetivo); paso(&mut j, &mut m, 3);
            j.dedo_abajo(91, x, y, wf, hf); j.dedo_arriba(91); paso(&mut j, &mut m, 10);
            println!("toolgun remove: pantallas mías {}", j.jg.ents.lista.iter().filter(|e| e.t == "pantalla" && e.dueno.is_none()).count());
        }
    }
    if hace("deslizar") {
        // (correr y deslizarse; cuerpo a tierra: la velocidad, el alto de los ojos y el cuerpo acostado en tercera persona)
        j.jug.noclip = false; j.jug.pitch = 0.0; paso(&mut j, &mut m, 30);
        caminar(&mut j, true); paso(&mut j, &mut m, 50); let v0 = j.jug.vel; let hv0 = (v0[0] * v0[0] + v0[2] * v0[2]).sqrt();
        j.jg.desliz_pedido = true; paso(&mut j, &mut m, 2); let v1 = j.jug.vel; let hv1 = (v1[0] * v1[0] + v1[2] * v1[2]).sqrt(); let d1 = j.jug.desliz;
        paso(&mut j, &mut m, 30); let v2 = j.jug.vel; let hv2 = (v2[0] * v2[0] + v2[2] * v2[2]).sqrt(); caminar(&mut j, false); paso(&mut j, &mut m, 60);
        println!("deslizar: corriendo {hv0:.2} m/s → al deslizar {hv1:.2} (quedan {d1:.2} s) → medio segundo después {hv2:.2} · agachado {}", j.jug.agachado);
        let o0 = j.jug.ojos(0.0).0[1]; j.jg.tumbado = true; paso(&mut j, &mut m, 60); let o1 = j.jug.ojos(0.0).0[1];
        caminar(&mut j, true); paso(&mut j, &mut m, 40); let v3 = j.jug.vel; caminar(&mut j, false);
        println!("cuerpo a tierra: ojos de {o0:.2} a {o1:.2} (bajan {:.2} m) · arrastrándose a {:.2} m/s · tumb_k {:.2}", o0 - o1, (v3[0] * v3[0] + v3[2] * v3[2]).sqrt(), j.jug.tumb_k);
        j.camara = 2; paso(&mut j, &mut m, 20); foto(&mut m, "tumbado_3p"); j.jg.tumbado = false; paso(&mut j, &mut m, 40); foto(&mut m, "parado_3p"); j.camara = 0;
    }
    if hace("warzone") {
        // (Warzone: la placa con el botón, la vida que vuelve sola, el arma levantada en el sprint táctico y el HUD del blindaje)
        use jxmod::comun::{jugabilidad::Bj, Boton};
        j.jug.noclip = false; j.jug.pitch = 0.0; if let Some(i) = jxmod::armas::ARMAS.iter().position(|a| a.n == "Akm") { j.armas.elegir(&mut j.fis, i); } paso(&mut j, &mut m, 40);
        j.jug.blindaje = 60.0; j.jug.vida = 40.0; j.jug.sin_dano = 0.0; let p0 = j.jug.placas;
        let (x, y) = jxmod::comun::pos_boton(wf, hf, Boton::Jg(Bj::Placa)); j.dedo_abajo(92, x, y, wf, hf); j.dedo_arriba(92); paso(&mut j, &mut m, 30); foto(&mut m, "wz_placa_poniendo");
        paso(&mut j, &mut m, 50); println!("placa: blindaje 60 → {:.0} · placas {p0} → {} · vida {:.0} a los 1,3 s", j.jug.blindaje, j.jug.placas, j.jug.vida);
        paso(&mut j, &mut m, 300); println!("regeneración: vida {:.0} a los 6,3 s sin daño", j.jug.vida); foto(&mut m, "wz_hud");
        j.dedo_abajo(1, wf * 0.15, hf * 0.75, wf, hf); j.dedo_mueve(1, wf * 0.15, hf * 0.75 - hf * 0.4, hf); paso(&mut j, &mut m, 30);
        println!("táctico: suelo {} nada {} y {:.2} · {:.2} m/s · tac_k {:.2} · queda {:.2} s", j.jug.suelo, j.jug.nada, j.jug.pos[1], (j.jug.vel[0].powi(2) + j.jug.vel[2].powi(2)).sqrt(), j.jug.tac_k, j.jug.tac_carga); foto(&mut m, "wz_tactico"); j.dedo_arriba(1); paso(&mut j, &mut m, 30);
    }
    if hace("actmod") {
        // (los emotes de los packs de GMod en el Hero: una secuencia de un .mdl con esqueleto de Valve pasada al Hero; se mide,
        // hueso por hueso, que la dirección del Hero sea la del esqueleto de Valve —girado como el Hero—, y se ve de afuera)
        use jxgmod::formatos as gmf; use jxmod::comun::gmod_juego::{gmod_emotes, gmod_pm};
        let ruta = std::env::var("JXM_MDL").unwrap_or_default(); let b: std::rc::Rc<[u8]> = std::fs::read(&ruta).expect("JXM_MDL").into();
        let md = gmf::mdl(b, None, None).expect("mdl");
        println!("{} huesos, {} secuencias: {:?}", md.huesos.len(), md.secuencias.len(), md.secuencias.iter().map(|s| (s.n.clone(), md.anims.get(s.anim.max(0) as usize).map(|a| a.nf))).collect::<Vec<_>>());
        j.aj.sin_ui = true; j.aj.res = 100; j.aj.dinamica = false; j.aj.turbo = false; j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 40);
        let (hd, pa) = { let pj = j.pj.as_ref().unwrap(); (gmod_pm::HeroD::de(pj), pj.esqueleto().1.to_vec()) };
        for s in md.secuencias.iter().take(4) {
            let Some(c) = gmod_emotes::clip_de(&format!("w:prueba#{}", s.n), &s.n, &md, s, &hd, &pa) else { println!("{}: sin clip", s.n); continue };
            println!("{}: {} huesos × {} cuadros a {:.0} fps", s.n, c.b.len(), c.nf, c.fps);
            let id = c.id.clone(); j.pjs.emo.clips.insert(id.clone(), std::sync::Arc::new(c)); j.hacer_emote(Some(id)); j.camara = 2;
            paso(&mut j, &mut m, 40); foto(&mut m, &format!("actmod_{}", s.n)); j.jug.yaw += std::f32::consts::FRAC_PI_2; paso(&mut j, &mut m, 6); foto(&mut m, &format!("actmod_{}_b", s.n));
        }
    }
    if hace("taa") {
        // (la reconstrucción temporal: la misma vista al 20 % sin y con, contra el 50 % de verdad; quieto, después de juntar)
        j.aj.sin_ui = true; j.aj.fps = false; j.aj.dinamica = false; j.aj.turbo = false; j.aj.auto = false;
        j.poner_mapa("RB_Ciudad"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 90); j.jug.pitch = 0.05;
        for (res, taa, n) in [(20u32, false, "taa_20_sin"), (20, true, "taa_20_con"), (50, false, "taa_50_sin"), (10, true, "taa_10_con"), (10, false, "taa_10_sin")] {
            j.aj.res = res; j.aj.taa = taa; paso(&mut j, &mut m, 72); foto(&mut m, n);
        }
        // (girando: la cámara gira de a poco cada cuadro —se buscan fantasmas y borroneo—)
        for (taa, n) in [(true, "taa_20_gira_con"), (false, "taa_20_gira_sin")] {
            j.aj.res = 20; j.aj.taa = taa; paso(&mut j, &mut m, 40);
            for _ in 0..20 { j.jug.yaw += 0.015; paso(&mut j, &mut m, 1); } foto(&mut m, n);
        }
    }
    if hace("mali") {
        // (el medidor de la placa que miente —JXM_PLACA_FALSA—: qué hacen la resolución dinámica y JX Turbo, y cómo se ve)
        j.aj.dinamica = true; j.aj.res = 0; j.aj.turbo = true;
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60); j.jug.noclip = false;
        for k in 0..8 { paso(&mut j, &mut m, 40); println!("t{k}: placa {:.0} ms · drs {:.2} · turbo {}", j.placa_ms, j.drs, j.turbo_activo()); }
        foto(&mut m, "mali");
    }
    if hace("red") {
        // (lo de los demás de la sala, sin broker: un jugador «B1» al lado que pone un piano y una radio con emisora, tira el
        // láser y la definitiva del Cíclope y una nuclear chica lejos; y lo mío que se cuenta a la sala)
        j.gmod.http_bin = Some(std::sync::Arc::new(|u: &str| { let o = std::process::Command::new("curl").args(["-s", "--max-time", "30", "-w", "\n%{http_code}", u]).output().map_err(|e| e.to_string())?;
            let mut b = o.stdout; let i = b.iter().rposition(|c| *c == b'\n').unwrap_or(0); let cod: u16 = String::from_utf8_lossy(&b[i + 1..]).trim().parse().unwrap_or(0); b.truncate(i); Ok((cod, b)) }));
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60); j.jug.noclip = false; paso(&mut j, &mut m, 20);
        let jp = j.jug.pos; let f = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()];
        let r = &mut j.en_red.red; r.prueba_en_sala("prueba"); let _ = r.ordenes();
        let llega = |j: &mut Juego, sub: &str, d: serde_json::Value| { let mut d = d; d["i"] = "B1".into(); j.en_red.red.mensaje(jxjuego::red::Con::Sala, &format!("prueba/{sub}"), d.to_string().as_bytes()); };
        let bp = [jp[0] + f[0] * 4.0 + f[2] * 2.0, jp[1], jp[2] + f[2] * 4.0 - f[0] * 2.0];
        llega(&mut j, "e", serde_json::json!({ "n": "Bea", "k": "Hero", "p": [bp[0], bp[1], bp[2]], "y": 0, "t": 0, "v": [0, 0, 0], "f": 5, "vz": 1 }));
        // (una emisora de verdad de la tienda para su radio)
        let est = std::process::Command::new("curl").args(["-s", "--max-time", "30", &format!("{}radio?tag=lofi", jxmod::comun::gmod_juego::TIENDA_URL)]).output().ok().and_then(|o| serde_json::from_slice::<serde_json::Value>(&o.stdout).ok()).and_then(|v| v["items"][0]["id"].as_str().map(String::from)).unwrap_or_default();
        println!("emisora de prueba: {est}");
        let piso = jp[1] - 0.98;
        llega(&mut j, "a", serde_json::json!({ "k": "ent", "n": 7, "d": { "t": "piano", "p": [bp[0] + f[2] * 3.0, piso, bp[2] - f[0] * 3.0], "yaw": 0.3 } }));
        llega(&mut j, "a", serde_json::json!({ "k": "ent", "n": 8, "d": { "t": "radio", "p": [bp[0] - f[2] * 1.5, piso, bp[2] + f[0] * 1.5], "yaw": 0.0 } }));
        llega(&mut j, "a", serde_json::json!({ "k": "radio", "n": 8, "v": format!("rb:{est}"), "s": 0, "t": "Lofi de prueba" }));
        llega(&mut j, "a", serde_json::json!({ "k": "cic", "f": "l", "o": [bp[0], bp[1] + 0.7, bp[2]], "p": [jp[0] + f[0] * 12.0, piso, jp[2] + f[2] * 12.0] }));
        llega(&mut j, "a", serde_json::json!({ "k": "cic", "f": "u", "p": [bp[0], bp[1], bp[2]], "y": 0 }));
        llega(&mut j, "a", serde_json::json!({ "k": "cic", "f": "d", "d": [0, 0, 1], "h": [bp[0] + f[0] * 20.0, piso, bp[2] + f[2] * 20.0] }));
        llega(&mut j, "a", serde_json::json!({ "k": "nk", "n": "NK_littleboy", "p": [jp[0] + f[0] * 400.0, piso, jp[2] + f[2] * 400.0] }));
        // (cosas raras que no tienen que romper nada)
        llega(&mut j, "a", serde_json::json!({ "k": "ent", "n": 9, "d": { "t": "zona_muerte", "p": [0, 0, 0] } }));
        llega(&mut j, "a", serde_json::json!({ "k": "nk", "n": "NK_nada", "p": [1e30, 0, 0] }));
        llega(&mut j, "a", serde_json::json!({ "k": "pta", "n": 9999, "a": 1 })); llega(&mut j, "a", serde_json::json!({ "k": "jalar", "to": "otro" }));
        unsafe { j.red_eventos_prueba(&mut m); }
        let t0 = std::time::Instant::now(); while j.med.radios.is_empty() && t0.elapsed().as_secs() < 20 { paso(&mut j, &mut m, 1); std::thread::sleep(std::time::Duration::from_millis(50)); }
        paso(&mut j, &mut m, 6);
        let de_b: Vec<String> = j.jg.ents.lista.iter().filter(|e| e.dueno.is_some()).map(|e| e.t.clone()).collect();
        println!("entidades de B1: {:?} · radios sonando: {:?} · nucleares vivas: {} · definitivas de otros: {}", de_b, j.med.radios.values().map(|r| r.1.clone()).collect::<Vec<_>>(), j.jg.nuk_vivas(), j.jg.cic_red());
        mirar(&mut j, [jp[0] - f[0] * 2.0, jp[1] + 1.5, jp[2] - f[2] * 2.0], [bp[0], piso + 0.6, bp[2]]); paso(&mut j, &mut m, 2); foto(&mut m, "red_de_otro");
        // (que se fue: sus entidades también)
        llega(&mut j, "a", serde_json::json!({ "k": "chau" })); unsafe { j.red_eventos_prueba(&mut m); } paso(&mut j, &mut m, 3);
        println!("después de irse: {} entidades de B1", j.jg.ents.lista.iter().filter(|e| e.dueno.is_some()).count());
        // (lo mío: pongo el piano de las Opciones —se cuenta «ent»—; nadie más contesta)
        let _ = j.en_red.red.ordenes(); j.jg.ents.poner = Some("piano"); paso(&mut j, &mut m, 3);
        let mias: Vec<String> = j.en_red.red.ordenes().into_iter().filter_map(|o| match o { jxjuego::red::Orden::Publicar { topic, payload, .. } if topic == "prueba/a" => Some(payload), _ => None }).collect();
        println!("lo que conté a la sala: {:?}", mias.iter().map(|p| p.chars().take(90).collect::<String>()).collect::<Vec<_>>());
        j.en_red.red.sala = None; j.en_red.red.room.clear();
    }
    if hace("voz") {
        // (la voz por cercanía en una sala: el botón del micrófono al lado del chat, prendido, y la ficha de «vos» hablando con
        // un micrófono de mentira que da sílabas)
        struct MicroFalso(std::sync::atomic::AtomicUsize);
        impl jxmod::comun::vozcerca::Micro for MicroFalso {
            fn prender(&self) -> i32 { 1 } fn apagar(&self) {}
            fn leer(&self) -> Vec<i16> { let k = self.0.fetch_add(533, std::sync::atomic::Ordering::Relaxed); (k..k + 533).map(|i| { let t = i as f32 / 16000.0; ((t * 1100.0).sin() * (t * 9.0).sin().abs() * 9000.0) as i16 }).collect() }
        }
        j.vz.micro = Some(Box::new(MicroFalso(Default::default())));
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60);
        j.en_red.red.sala = Some(jxjuego::red::Sala::oficial("RB_Flatgrass")); j.en_red.red.room = "prueba".into(); paso(&mut j, &mut m, 3);
        boton(&mut j, Boton::Micro); paso(&mut j, &mut m, 30);
        println!("micrófono: {} · hablando {:.2} · mandado {} B (nadie cerca)", j.vz.on, j.vz.yo_habla, j.vz.mandado); foto(&mut m, "voz_hud");
        boton(&mut j, Boton::Micro); paso(&mut j, &mut m, 30); println!("micrófono: {}", j.vz.on); foto(&mut m, "voz_apagado");
        j.en_red.red.sala = None; j.en_red.red.room.clear();
    }
    if hace("entidades") {
        j.jg.ents.pend = Some("megarampa".into()); j.poner_mapa("FlatGrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 90);
        let e = &j.jg.ents; println!("mega rampa: {} rampa, {} botones, {} carteles, {} teletransportes, {} luz · jugador {:?}", e.cuantas("rampa"), e.cuantas("boton_autos"), e.cuantas("cartel"), e.cuantas("teleport"), e.cuantas("luz"), j.jug.pos);
        let autos: Vec<String> = j.objs.iter().map(|o| o.nombre.clone()).collect(); println!("autos puestos por los botones: {:?}", autos);
        // (arriba, mirando la bajada; de costado, lejos, toda la rampa)
        let (rp, _) = j.jg.ents.lugar("rampa").unwrap();
        mirar(&mut j, [rp[0] + 10.0, rp[1] + 146.0, rp[2] - 28.0], [rp[0], rp[1] + 120.0, rp[2] + 60.0]); paso(&mut j, &mut m, 3); foto(&mut m, "ent_rampa_arriba");
        mirar(&mut j, [rp[0] + 230.0, rp[1] + 60.0, rp[2] + 140.0], [rp[0], rp[1] + 50.0, rp[2] + 140.0]); paso(&mut j, &mut m, 3); foto(&mut m, "ent_rampa_costado");
        // un Sedan desde la punta de arriba: que baje apoyado (sin despegarse de la cresta) y salga por el salto
        let _ = j.crear_en(&mut m, "Sedan", [rp[0], rp[1] + 140.5, rp[2] + 4.0], 0.0); let id = j.objs.last().and_then(|o| o.cuerpo).unwrap();
        if let Some(b) = j.fis.cuerpo_mut(id) { b.vel = [0.0, 0.0, 12.0]; b.despertar(); }
        let mut vmax = 0.0f64; let mut ymin = 1e9f64; let mut despegue = 0.0f64;
        for k in 0..900 { paso(&mut j, &mut m, 1); let Some(b) = j.fis.cuerpo(id) else { break }; let v = (b.vel[0] * b.vel[0] + b.vel[1] * b.vel[1] + b.vel[2] * b.vel[2]).sqrt(); vmax = vmax.max(v); ymin = ymin.min(b.pos[1]);
            // (lo que se separa del piso de la rampa mientras baja: altura del auto menos la del piso debajo)
            if k % 30 == 0 { let p = b.pos; let piso = j.mapa.as_ref().and_then(|mp| mp.mundo.rayo([p[0] as f32, p[1] as f32 + 0.5, p[2] as f32], [0.0, -1.0, 0.0], 50.0)).map(|g| g.t as f64 - 0.5).unwrap_or(-1.0); despegue = despegue.max(piso);
                println!("  t={:.1}s auto en ({:.1}, {:.1}, {:.1}) a {:.1} m/s · al piso {:.2} m", k as f32 / 60.0, p[0], p[1], p[2], v, piso); }
            if k == 240 { let p = b.pos; mirar(&mut j, [p[0] as f32 + 14.0, p[1] as f32 + 6.0, p[2] as f32 - 6.0], [p[0] as f32, p[1] as f32, p[2] as f32]); foto(&mut m, "ent_rampa_auto"); } }
        println!("rampa: velocidad máxima {:.1} m/s ({:.0} km/h) · lo más bajo {:.1} m · lo más separado del piso {:.2} m", vmax, vmax * 3.6, ymin, despegue);
        // el teletransporte de abajo lleva a la plataforma de arriba
        let tp = j.jg.ents.lista.iter().find(|e| e.t == "teleport").map(|e| e.p).unwrap();
        j.jug.pos = [tp[0], tp[1] + 1.0, tp[2]]; j.jug.vel = [0.0; 3]; paso(&mut j, &mut m, 20); println!("teletransporte: de {:?} a {:?}", tp, j.jug.pos);
        // el piano de las Opciones: delante, y caminar por arriba de las teclas
        j.jug.pos = [40.0, 1.6, 40.0]; j.jug.yaw = 0.0; paso(&mut j, &mut m, 30); j.jg.ents.poner = Some("piano"); paso(&mut j, &mut m, 3);
        let (pp, pq) = j.jg.ents.lugar("piano").unwrap(); println!("piano en {:?}", pp);
        mirar(&mut j, [pp[0] + 8.0, pp[1] + 7.0, pp[2] - 4.0], [pp[0], pp[1], pp[2] + 2.5]); paso(&mut j, &mut m, 3); foto(&mut m, "ent_piano");
        let mut maxon = 0; let rot = |q: [f32; 4], v: [f32; 3]| { let u = [q[0], q[1], q[2]]; let c = |a: [f32; 3], b: [f32; 3]| [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let t = c(u, v); let t = [t[0] * 2.0, t[1] * 2.0, t[2] * 2.0]; let c2 = c(u, t); [v[0] + t[0] * q[3] + c2[0], v[1] + t[1] * q[3] + c2[1], v[2] + t[2] * q[3] + c2[2]] };
        for k in 0..60 { let x = 8.0 - k as f32 * 0.27; let l = rot(pq, [x, 0.0, 2.0]); j.jug.pos = [pp[0] + l[0], pp[1] + 0.3 + 0.98, pp[2] + l[2]]; j.jug.vel = [0.0; 3]; paso(&mut j, &mut m, 2); maxon = maxon.max(j.jg.ents.teclas_sonando()); if k == 30 { foto(&mut m, "ent_piano_pisando"); } }
        println!("piano: {} notas distintas sonaron al cruzarlo (a lo sumo {} teclas a la vez)", j.jg.ents.notas_distintas(), maxon);
    }
    // ---------------- RB_Flatgrass: lo demás ----------------
    j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60); j.jug.noclip = false; paso(&mut j, &mut m, 30);
    let base = j.jug.pos; let fw = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()]; println!("Flatgrass: jugador {:?} yaw {:.2}", base, j.jug.yaw);
    let delante = |k: f32| [base[0] + fw[0] * k, base[1] - 0.95, base[2] + fw[2] * k];
    // ---------------- el nextbot de la Tool Gun: corre hacia el jugador y le pega ----------------
    if hace("nextbot") {
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60); j.jug.noclip = false; paso(&mut j, &mut m, 30);
        let b = j.jug.pos; let fw = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()];
        unsafe { j.prueba_nextbot(&mut m, [b[0] + fw[0] * 14.0, b[1], b[2] + fw[2] * 14.0], "#Obunga"); }
        let v0 = j.jug.vida; paso(&mut j, &mut m, 20); foto(&mut m, "nextbot_lejos");
        let mut d_min = 1e9f32; for _ in 0..150 { paso(&mut j, &mut m, 1); if let Some(o) = j.objs.last() { let d = ((o.pos[0] - j.jug.pos[0]).powi(2) + (o.pos[2] - j.jug.pos[2]).powi(2)).sqrt(); d_min = d_min.min(d); } }
        foto(&mut m, "nextbot_cerca"); println!("nextbot: lo más cerca {:.2} m · vida {} → {}", d_min, v0, j.jug.vida);
    }
    // ---------------- el modo VR: la escena dos veces, una por ojo ----------------
    if hace("vr") {
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60);
        j.vr_alternar(); paso(&mut j, &mut m, 10); foto(&mut m, "vr"); println!("VR: ojos {:?}", j.vr.ojos.map(|o| (o[0].1, o[1].1)));
        j.vr_alternar(); paso(&mut j, &mut m, 3);
    }
    if hace("patada") {
        let _ = j.crear_en(&mut m, "Box2", delante(1.3), 0.0); let id = j.objs.last().and_then(|o| o.cuerpo); paso(&mut j, &mut m, 40);
        boton(&mut j, Boton::Jg(Bj::Patada)); paso(&mut j, &mut m, 14); foto(&mut m, "patada_primera"); paso(&mut j, &mut m, 3);
        let v = id.and_then(|i| j.fis.cuerpo(i)).map(|b| b.vel).unwrap_or_default(); println!("patada: la caja sale a {:.2} m/s (la web: hasta 9 m/s, más arriba)", (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt());
        paso(&mut j, &mut m, 60);
    }
    // (las tres de JXMod en la mano: quietas, disparando y de cerca —JXM_SOLO=armas—)
    if hace("armas") {
        for n in ["PhysicsGun", "GravityGun", "ToolBaton"] {
            let Some(i) = jxmod::armas::ARMAS.iter().position(|a| a.n == n) else { continue };
            j.armas.elegir(&mut j.fis, i); j.jug.pitch = -0.15; paso(&mut j, &mut m, 70); foto(&mut m, &format!("arma_{n}"));
            let (x, y) = jxmod::comun::pos_boton(wf, hf, jxmod::comun::Boton::Disparo); j.dedo_abajo(91, x, y, wf, hf); paso(&mut j, &mut m, 6); foto(&mut m, &format!("arma_{n}_tiro")); j.dedo_arriba(91); paso(&mut j, &mut m, 30);
        }
    }
    if hace("suelo") {
        // (mirando al piso y pegado a una pared: el arma no se mete en ellos —su franja de la profundidad—)
        j.aj.sin_ui = false;
        for (k, pit) in [(0, -1.35f32), (1, -0.9)] { j.jug.pitch = pit; paso(&mut j, &mut m, 20); foto(&mut m, &format!("suelo_{k}")); }
        j.jug.pitch = 0.0;
    }
    if hace("manos") {
        // (tus manos con la cámara: manos de prueba armadas a mano —abiertas, puño, pinza y una sola— como las daría el motor
        // de manos: ejes de la cámara del celular, x derecha, y abajo, z lejos; la palma mirando a la cámara)
        use jxjuego::vista::manos_vista::Seguida;
        j.aj.sin_ui = false; j.aj.manos_cam = true; j.aj.res = 100; j.aj.dinamica = false; j.aj.turbo = false;
        if let Some(i) = jxmod::armas::ARMAS.iter().position(|a| a.n == "Hands") { j.armas.elegir(&mut j.fis, i); }
        j.jug.pitch = 0.0; paso(&mut j, &mut m, 30);
        let mano = |der: bool, puno: bool, pinza: bool, px: f32| -> Seguida {
            let mut w: [[f32; 3]; 21] = [[0.0, 0.0, 0.0], [0.025, -0.02, -0.01], [0.045, -0.04, -0.015], [0.06, -0.055, -0.015], [0.07, -0.07, -0.015],
                [0.025, -0.085, 0.0], [0.027, -0.125, 0.0], [0.028, -0.15, 0.0], [0.029, -0.17, 0.0],
                [0.0, -0.09, 0.0], [0.0, -0.135, 0.0], [0.0, -0.163, 0.0], [0.0, -0.185, 0.0],
                [-0.013, -0.085, 0.0], [-0.013, -0.125, 0.0], [-0.014, -0.15, 0.0], [-0.015, -0.168, 0.0],
                [-0.03, -0.075, 0.0], [-0.032, -0.105, 0.0], [-0.034, -0.123, 0.0], [-0.036, -0.138, 0.0]];
            if puno { for (f, b) in [(5usize, 0.025f32), (9, 0.0), (13, -0.013), (17, -0.03)] { let y0 = w[f][1];
                w[f + 1] = [b, y0 - 0.02, -0.03]; w[f + 2] = [b, y0 + 0.005, -0.045]; w[f + 3] = [b, y0 + 0.025, -0.03]; }
                w[2] = [0.03, -0.05, -0.03]; w[3] = [0.015, -0.07, -0.045]; w[4] = [0.0, -0.08, -0.05]; }
            if pinza { w[6] = [0.035, -0.115, -0.02]; w[7] = [0.045, -0.12, -0.04]; w[8] = [0.055, -0.11, -0.05]; w[3] = [0.06, -0.08, -0.04]; w[4] = [0.056, -0.105, -0.05]; }
            if !der { for p in w.iter_mut() { p[0] = -p[0]; } }
            Seguida { derecha: der, posicion: [if der { -px } else { px }, 0.02, 0.4], mundo: w }
        };
        for (nombre, manos) in [("abiertas", vec![mano(true, false, false, 0.13), mano(false, false, false, 0.13)]), ("puno", vec![mano(true, true, false, 0.12), mano(false, true, false, 0.12)]),
            ("pinza", vec![mano(true, false, true, 0.1)]), ("cerca", vec![mano(true, false, false, 0.05)])] {
            for _ in 0..25 { if let Ok(mut s) = j.mjx.salida.lock() { s.manos = manos.clone(); s.t = Some(std::time::Instant::now()); } paso(&mut j, &mut m, 1); }
            foto(&mut m, &format!("manos_{nombre}")); println!("manos {nombre}: dibujadas {}", j.mjx.dibujadas);
        }
        j.aj.manos_cam = false; paso(&mut j, &mut m, 2);
    }
    if hace("props") {
        // (tus props importados: una mesa GLB de prueba —tapa con textura JPEG, patas de otro material— leída en el otro hilo,
        // guardada con su ícono, puesta a 1 m del piso: tiene que caer, quedar apoyada sobre las patas y quieta)
        let glb = std::env::var("JXM_PRI_GLB").unwrap_or("/tmp/claude-0/pri_prueba/mesa_prueba.glb".into());
        j.aj.sin_ui = false; j.jug.noclip = false; j.jug.pitch = 0.0; paso(&mut j, &mut m, 5);
        boton(&mut j, Boton::Objetos); paso(&mut j, &mut m, 10);
        let k = j.catalogo.iter().position(|c| c.0 == "Importados").expect("categoría Importados"); if let Some(mm) = j.menu.as_mut() { mm.sub = k; } paso(&mut j, &mut m, 5);
        let t0 = std::time::Instant::now(); j.pri_leer(std::path::PathBuf::from(&glb));
        for _ in 0..900 { paso(&mut j, &mut m, 1); if j.pri.ven.as_ref().map_or(true, |v| !v.ocupado) { break; } }
        let (tris, tam, est, vista) = { let v = j.pri.ven.as_ref().expect("ventana"); (v.tris, v.tam, v.estado.clone(), v.vista.clone().unwrap_or_default()) };
        println!("props: leído en {:.0} ms · {} triángulos · tamaño {} · estado «{}»", t0.elapsed().as_secs_f32() * 1000.0, tris, jxmod::comun::prop_importar::metros(tam), est);
        let opacos = vista.chunks_exact(4).filter(|p| p[3] > 0).count(); println!("props: vista previa {} px opacos de {} ({:.0} %)", opacos, vista.len() / 4, 100.0 * opacos as f32 / (vista.len() / 4).max(1) as f32);
        if let Ok(f) = std::fs::File::create(format!("{sal}/props_vista.png")) { let mut e = png::Encoder::new(f, 192, 192); e.set_color(png::ColorType::Rgba); e.set_depth(png::BitDepth::Eight); if let Ok(mut w) = e.write_header() { let _ = w.write_image_data(&vista); } }
        paso(&mut j, &mut m, 3); foto(&mut m, "props_ventana");
        // (el tamaño con la barra: 2,4 m y de vuelta al suyo)
        let f0 = jxmod::comun::prop_importar::barra_de(tam); j.pri_barra(jxmod::comun::prop_importar::barra_de(2.4)); let t2 = j.pri.ven.as_ref().map_or(0.0, |v| v.tam); j.pri_barra(f0);
        println!("props: barra a 2,4 m → {:.3} m; de vuelta → {:.3} m", t2, j.pri.ven.as_ref().map_or(0.0, |v| v.tam));
        let t1 = std::time::Instant::now(); j.pri_guardar();
        for _ in 0..900 { paso(&mut j, &mut m, 1); if j.pri.ven.is_none() { break; } }
        let meta = j.pri.lista.last().map(|x| (x.id.clone(), x.n.clone(), x.tam)).expect("guardado"); let nombre = format!("pri:{}", meta.0);
        let dir = std::env::temp_dir().join("jxm_jug_datos").join("props");
        println!("props: guardado en {:.0} ms · id {} · «{}» · {} · paquete {} bytes · ícono {} bytes · en el menú: {}", t1.elapsed().as_secs_f32() * 1000.0, meta.0, meta.1, jxmod::comun::prop_importar::metros(meta.2),
            std::fs::metadata(dir.join(format!("{}.pk", meta.0))).map_or(0, |x| x.len()), std::fs::metadata(dir.join(format!("{}.ico", meta.0))).map_or(0, |x| x.len()), j.catalogo[k].1.contains(&nombre));
        paso(&mut j, &mut m, 8); foto(&mut m, "props_menu");
        j.menu = None; paso(&mut j, &mut m, 2);
        // (puesta delante, a 1 m del piso)
        let b0 = j.jug.pos; let fw = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()]; let pie = b0[1] - 0.95;
        let pp = [b0[0] + fw[0] * 3.0, pie + 1.0, b0[2] + fw[2] * 3.0];
        let i = j.crear(&mut m, &nombre, pp, [0.0, 0.0, 0.0, 1.0], false, false).expect("crear").expect("objeto");
        let (id, masa) = (j.objs[i].cuerpo.expect("cuerpo"), j.objs[i].masa);
        let mut vmax_final = 0.0f64;
        for k in 0..240 { paso(&mut j, &mut m, 1); if k >= 200 { if let Some(b) = j.fis.cuerpo(id) { vmax_final = vmax_final.max((b.vel[0] * b.vel[0] + b.vel[1] * b.vel[1] + b.vel[2] * b.vel[2]).sqrt()); } } }
        let o = &j.objs[i]; let cj = j.pri_prueba_caja(&nombre).expect("prefab");
        // (lo más bajo del modelo en el mundo: las 8 puntas de su caja con el giro del objeto y su centro c)
        let qr = |q: [f32; 4], v: [f32; 3]| -> [f32; 3] { let (x, y, z, w) = (q[0], q[1], q[2], q[3]); let t = [2.0 * (y * v[2] - z * v[1]), 2.0 * (z * v[0] - x * v[2]), 2.0 * (x * v[1] - y * v[0])];
            [v[0] + w * t[0] + (y * t[2] - z * t[1]), v[1] + w * t[1] + (z * t[0] - x * t[2]), v[2] + w * t[2] + (x * t[1] - y * t[0])] };
        let mut ymin = f32::INFINITY; for e in 0..8 { let v = [if e & 1 != 0 { cj[3] } else { cj[0] } - o.c[0], if e & 2 != 0 { cj[4] } else { cj[1] } - o.c[1], if e & 4 != 0 { cj[5] } else { cj[2] } - o.c[2]]; let r = qr(o.q, v); ymin = ymin.min(o.pos[1] + r[1]); }
        let suelo = j.mapa.as_ref().and_then(|mp| mp.mundo.rayo([o.pos[0], o.pos[1] + 0.5, o.pos[2]], [0.0, -1.0, 0.0], 20.0)).map(|g| o.pos[1] + 0.5 - g.t).unwrap_or(f32::NAN);
        let incl = (1.0 - 2.0 * (o.q[0] * o.q[0] + o.q[2] * o.q[2])).clamp(-1.0, 1.0).acos().to_degrees();
        println!("props: masa {:.1} kg (esperada {:.1}) · lo más bajo {:.3} · piso {:.3} · hueco {:+.1} cm · inclinada {:.1}° · velocidad al final {:.3} m/s", masa, 1.2 * 0.75 * 0.8 * 180.0, ymin, suelo, (ymin - suelo) * 100.0, incl, vmax_final);
        let p = o.pos; mirar(&mut j, [p[0] - fw[0] * 2.2 + fw[2] * 1.2, pie + 1.5, p[2] - fw[2] * 2.2 - fw[0] * 1.2], [p[0], pie + 0.4, p[2]]); paso(&mut j, &mut m, 3); foto(&mut m, "props_mesa");
        mirar(&mut j, [p[0] - fw[0] * 1.6, pie + 0.12, p[2] - fw[2] * 1.6], [p[0], pie + 0.1, p[2]]); paso(&mut j, &mut m, 3); foto(&mut m, "props_mesa_bajo");
        // (y que se vuelva a armar después de olvidar los prefabs —como al cambiar de mapa—)
        j.pri_prueba_olvidar(&nombre); let i2 = j.crear(&mut m, &nombre, [pp[0] + fw[2] * 1.6, pp[1], pp[2] - fw[0] * 1.6], [0.0, 0.0, 0.0, 1.0], false, false);
        println!("props: rearmado después de olvidarlo: {}", matches!(i2, Ok(Some(_))));
    }
    if hace("emumusica") {
        // (la música de un emote: el panel con un resultado de prueba, elegirla, correr el tramo y lo que va en la sala)
        let res = vec![serde_json::json!({ "id": "dQw4w9WgXcQ", "t": "Canción de prueba para el baile", "c": "Canal", "d": "3:32" }), serde_json::json!({ "id": "9bZkp7q19f0", "t": "Otra canción", "c": "Otro canal", "d": "4:12" })];
        j.emu_prueba("c:99_01", "Baile de prueba", res);
        if let Ok(b) = std::fs::read("/home/user/Ports/porteos/jxmod/herramientas/fotos_mapas_hs/carga/Desert.jpg") { j.emu_prueba_mini("dQw4w9WgXcQ", b); }
        for _ in 0..40 { paso(&mut j, &mut m, 1); std::thread::sleep(std::time::Duration::from_millis(50)); } foto(&mut m, "emu_vacio");
        println!("emu: miniaturas en el atlas {}", j.med.minis_atlas.len());
        j.emu_prueba_accion("poner|0"); for k in ["b+", "b+", "a+", "b+", "b+", "b+", "b+", "b+", "b+", "b+", "b+"] { j.emu_prueba_accion(&format!("emu|{k}")); }
        let x = j.emu.m.get("c:99_01").cloned(); println!("emu: {:?} (tramo {} s)", x, x.as_ref().map_or(0, |x| x.3 - x.2));
        paso(&mut j, &mut m, 8); foto(&mut m, "emu_editor");
        println!("emu: en la sala haciendo el emote: {} · sin emote: «{}»", j.emu_prueba_red(Some("c:99_01")), j.emu_prueba_red(None));
        j.emu_prueba_accion("emu|quitar"); println!("emu: quitada: {}", !j.emu.m.contains_key("c:99_01"));
    }
    if hace("portal") {
        // (dos puertas portal en el mapa: A delante del jugador mirándolo; B a 25 m al costado, girada, con una mesa importada
        // —o lo que haya— delante. Por A se tiene que ver lo de delante de B: la mesa, no el campo de atrás de A)
        use jxjuego::bsp::PortalBsp;
        j.aj.sin_ui = true; j.jug.noclip = false; j.jug.pitch = 0.0; paso(&mut j, &mut m, 5);
        let b0 = j.jug.pos; let fw = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()]; let pie = b0[1] - 0.95; let der = [-fw[2], 0.0, fw[0]];
        let ao = [b0[0] + fw[0] * 3.0, pie + 1.1, b0[2] + fw[2] * 3.0];
        let a = PortalBsp { n: "a".into(), par: "b".into(), o: ao, f: [-fw[0], 0.0, -fw[2]], r: [fw[2], 0.0, -fw[0]], u: [0.0, 1.0, 0.0], w: 0.6, h: 1.1 };
        let bo = [b0[0] + der[0] * 25.0, pie + 1.1, b0[2] + der[2] * 25.0];
        let b = PortalBsp { n: "b".into(), par: "a".into(), o: bo, f: der, r: [-der[2], 0.0, der[0]], u: [0.0, 1.0, 0.0], w: 0.6, h: 1.1 };
        j.mj.por = jxjuego::portales::Portales::nuevo(&[a, b]);
        // (delante de B, a 3 m: unas cajas apiladas que se reconozcan)
        for (k, alto) in [0.0f32, 0.6, 1.2].iter().enumerate() { let _ = j.crear(&mut m, "Crate", [bo[0] + der[0] * 3.0 + (k as f32 - 1.0) * 0.1, pie + alto, bo[2] + der[2] * 3.0], [0.0, 0.0, 0.0, 1.0], true, true); }
        paso(&mut j, &mut m, 10); foto(&mut m, "portal_frente");
        j.mj.por = jxjuego::portales::Portales::nuevo(&[]); paso(&mut j, &mut m, 3); foto(&mut m, "portal_sin");
        // (lo que hay delante de B visto desde B: para comparar)
        mirar(&mut j, [bo[0] - der[0] * 0.5, pie + 1.6, bo[2] - der[2] * 0.5], [bo[0] + der[0] * 3.0, pie + 1.0, bo[2] + der[2] * 3.0]); paso(&mut j, &mut m, 3); foto(&mut m, "portal_desde_b");
    }
    if hace("tele") {
        // (la tele dentro del mundo: con JXM_TELE_PRUEBA la imagen de prueba en su pantalla, vista de frente, de costado y de cerca)
        j.aj.sin_ui = true; j.jug.noclip = false; j.jug.pitch = 0.0; paso(&mut j, &mut m, 5);
        let b0 = j.jug.pos; let fw = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()]; let pie = b0[1] - 0.95; let der = [-fw[2], 0.0, fw[0]];
        let giro = j.jug.yaw + std::f32::consts::PI; let q = [0.0, (giro / 2.0).sin(), 0.0, (giro / 2.0).cos()];
        let tp = [b0[0] + fw[0] * 3.0, pie, b0[2] + fw[2] * 3.0];
        let k = j.crear(&mut m, "TV", tp, q, false, false).expect("TV").expect("objeto"); let id = j.objs[k].id;
        j.med.teles.insert(id, ("dQw4w9WgXcQ".into(), "prueba".into(), 0.8, -1)); paso(&mut j, &mut m, 60);
        let c = j.objs[k].pos;
        for (n, o) in [("frente", [c[0] - fw[0] * 2.2, c[1] + 0.3, c[2] - fw[2] * 2.2]), ("costado", [c[0] - fw[0] * 1.6 + der[0] * 1.6, c[1] + 0.5, c[2] - fw[2] * 1.6 + der[2] * 1.6]), ("cerca", [c[0] - fw[0] * 0.9 - der[0] * 0.5, c[1] + 0.1, c[2] - fw[2] * 0.9 - der[2] * 0.5])] {
            mirar(&mut j, o, [c[0], c[1] + 0.15, c[2]]); paso(&mut j, &mut m, 3); foto(&mut m, &format!("tele_{n}")); }
        println!("tele: pantallas en el mundo {} · caja {:?} · c {:?} · pos {:?} · esquinas {:?}", j.med.esq_mundo.len(), j.pri_prueba_caja("TV"), j.objs[k].c, j.objs[k].pos, j.med.esq_mundo.get(&id).map(|x| x.0));
    }
    if hace("turbo_quieto") {
        // (JX Turbo con la cámara quieta: el intermedio tiene que salir igual al real de antes —si no, todo titila—)
        j.aj.sin_ui = true; j.aj.turbo = true; j.aj.fps_max = 120; j.refresco = 120.0; j.dt_fijo = Some(1.0 / 120.0); j.aj.res = std::env::var("JXM_RES").ok().and_then(|x| x.parse().ok()).unwrap_or(70); j.aj.dinamica = false; j.aj.poner_calidad(4);
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 60); j.jug.pitch = -0.1;
        let _ = j.crear(&mut m, "Crate", [j.jug.pos[0] + j.jug.yaw.sin() * 3.0, j.jug.pos[1] - 0.9, j.jug.pos[2] + j.jug.yaw.cos() * 3.0], [0.0, 0.0, 0.0, 1.0], false, true);
        for _ in 0..90 { paso(&mut j, &mut m, 1); j.medir(30.0); } let (mut real, mut inter) = (false, false);
        for _ in 0..60 { paso(&mut j, &mut m, 1); j.medir(30.0);
            if j.fue_inter { foto(&mut m, "turbo_inter"); inter = true; let dt0 = j.dt_fijo; j.dt_fijo = Some(1e-5); j.turbo_n = 250; paso(&mut j, &mut m, 1); j.dt_fijo = dt0; foto(&mut m, "turbo_real"); real = true; break; } }
        let mut n = 0; for _ in 0..40 { j.arrastre_prueba(12.0, h as f32); paso(&mut j, &mut m, 1); j.medir(30.0); if j.fue_inter { n += 1; } }
        println!("turbo_quieto: quieta → intermedio {inter} · girando → {n} intermedios de 40 · turbo activo {}", j.turbo_activo());
    }
    if hace("vrmanos") {
        // (el VR con tus manos, con manos de prueba de la cámara de atrás —x derecha, y abajo, z adelante—: tocar el piso y
        // empujarlo para atrás lleva el cuerpo adelante, levantar la mano lo suelta con envión; cerrar la mano en un objeto lo
        // agarra y lo lleva con la mano; abrirla lo suelta)
        use jxjuego::vista::manos_vista::Seguida;
        j.aj.sin_ui = false; j.aj.manos_cam = true; j.jug.noclip = false; j.jug.pitch = 0.0;
        if !j.vr.on { j.vr_alternar(); }
        paso(&mut j, &mut m, 40);
        let base: [[f32; 3]; 21] = [[0.0, 0.0, 0.0], [0.025, -0.02, -0.01], [0.045, -0.04, -0.015], [0.06, -0.055, -0.015], [0.07, -0.07, -0.015],
            [0.025, -0.085, 0.0], [0.027, -0.125, 0.0], [0.028, -0.15, 0.0], [0.029, -0.17, 0.0], [0.0, -0.09, 0.0], [0.0, -0.135, 0.0], [0.0, -0.163, 0.0], [0.0, -0.185, 0.0],
            [-0.013, -0.085, 0.0], [-0.013, -0.125, 0.0], [-0.014, -0.15, 0.0], [-0.015, -0.168, 0.0], [-0.03, -0.075, 0.0], [-0.032, -0.105, 0.0], [-0.034, -0.123, 0.0], [-0.036, -0.138, 0.0]];
        // (de la mano del juego —palma en el mundo— a lo que vería la cámara de atrás: la cuenta de vr_leer al revés)
        let ver = |j: &jxmod::comun::Juego, palma: [f32; 3]| -> [f32; 3] {
            let o = j.jug.pos; let ojo = [o[0], o[1] - 0.95 + j.jug.ojo_alto, o[2]]; let d = [palma[0] - ojo[0], palma[1] - ojo[1], palma[2] - ojo[2]];
            let (s, c) = j.jug.yaw.sin_cos(); let (l0, l2) = (d[0] * c - d[2] * s, d[0] * s + d[2] * c); let k = 1.5;
            [-(l0) / k, -(d[1] + 0.02) / k, (l2 - 0.08) / k]
        };
        let poner = |j: &mut jxmod::comun::Juego, manos: &[(bool, [f32; 3])], cierre: f32| {
            if let Ok(mut s) = j.mjx.salida.lock() {
                s.manos = manos.iter().map(|(d, p)| { let mut w = base; if !*d { for q in w.iter_mut() { q[0] = -q[0]; } } Seguida { derecha: *d, posicion: *p, mundo: w } }).collect();
                s.cierres = manos.iter().map(|_| cierre).collect(); s.trasera = true; s.t = Some(std::time::Instant::now());
            }
        };
        // 1) las dos manos al piso, adelante
        let p0 = j.jug.pos; println!("vr: ojos a {:.2} m del piso", j.jug.ojo_alto);
        for _ in 0..12 { poner(&mut j, &[(true, [0.18, 0.75, 0.2]), (false, [-0.18, 0.75, 0.2])], 0.1); paso(&mut j, &mut m, 1); }
        let (n, _, _) = j.vr_estado(); println!("vr: manos pegadas al piso {n} (de 2)");
        foto(&mut m, "vr_manos_piso");
        // 2) empujar el piso para atrás (40 cm de la cámara, 60 cm con los brazos de gorila)
        let mut minimo = 9usize;
        for k in 0..30 { let z = 0.2 - 0.4 * (k as f32 + 1.0) / 30.0; poner(&mut j, &[(true, [0.18, 0.75, z]), (false, [-0.18, 0.75, z])], 0.1); paso(&mut j, &mut m, 1); minimo = minimo.min(j.vr_estado().0); }
        println!("vr: durante el empujón quedaron pegadas al menos {minimo} manos");
        let p1 = j.jug.pos; let (sy, cy) = j.jug.yaw.sin_cos(); let adel = (p1[0] - p0[0]) * sy + (p1[2] - p0[2]) * cy;
        println!("vr: empujando el piso el cuerpo avanzó {:.2} m (la mano fue 0,4 m para atrás: ~0,6 con brazos de gorila) · al costado {:.2}", adel, ((p1[0] - p0[0]) * cy - (p1[2] - p0[2]) * sy).abs());
        // 3) levantar las manos rápido: se sueltan con envión
        for k in 0..4 { let y = 0.75 - 0.15 * (k as f32 + 1.0); poner(&mut j, &[(true, [0.18, y, -0.2]), (false, [-0.18, y, -0.2])], 0.1); paso(&mut j, &mut m, 1); }
        let (n2, _, _) = j.vr_estado(); println!("vr: soltadas, pegadas {n2}, velocidad {:.2} m/s", (j.jug.vel[0].powi(2) + j.jug.vel[2].powi(2)).sqrt());
        for _ in 0..30 { poner(&mut j, &[], 0.1); paso(&mut j, &mut m, 1); }
        // 4) agarrar un objeto: la sandía delante, a la altura del pecho; la mano abierta en ella, se cierra, se levanta y se abre
        let o = j.jug.pos; let ojo = [o[0], o[1] - 0.95 + j.jug.ojo_alto, o[2]]; let fw = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()];
        let _ = j.poner(&mut m, "Sandia", ojo, [fw[0], -0.3, fw[2]]); paso(&mut j, &mut m, 2);
        let meta = [ojo[0] + fw[0] * 0.55, ojo[1] - 0.25, ojo[2] + fw[2] * 0.55];
        let id = j.objs.last().and_then(|x| x.cuerpo);
        if let Some(c) = id.and_then(|id| j.fis.cuerpo_mut(id)) { c.pos = [meta[0] as f64, meta[1] as f64, meta[2] as f64]; c.vel = [0.0; 3]; c.ang = [0.0; 3]; c.congelado = true; c.despertar(); }
        for _ in 0..8 { let p = ver(&j, meta); poner(&mut j, &[(true, p)], 0.1); paso(&mut j, &mut m, 1); }
        if let Some(c) = id.and_then(|id| j.fis.cuerpo_mut(id)) { c.congelado = false; c.despertar(); }
        for _ in 0..6 { let p = ver(&j, meta); poner(&mut j, &[(true, p)], 0.95); paso(&mut j, &mut m, 1); }
        let (_, ag, _) = j.vr_estado(); println!("vr: agarró la sandía: {}", ag[0]);
        let mut peor = 0.0f32;
        for k in 0..30 { let arriba = [meta[0], meta[1] + 0.35 * (k as f32 + 1.0) / 30.0, meta[2]]; let p = ver(&j, arriba); poner(&mut j, &[(true, p)], 0.95); paso(&mut j, &mut m, 1);
            if k >= 10 { if let (Some(c), (_, _, [Some(pa), _])) = (id.and_then(|id| j.fis.cuerpo(id)), j.vr_estado()) { let d = ((c.pos[0] as f32 - pa[0]).powi(2) + (c.pos[1] as f32 - pa[1]).powi(2) + (c.pos[2] as f32 - pa[2]).powi(2)).sqrt(); peor = peor.max(d); } } }
        foto(&mut m, "vr_manos_agarra");
        let alto = id.and_then(|id| j.fis.cuerpo(id)).map(|c| c.pos[1] as f32 - meta[1]).unwrap_or(0.0);
        println!("vr: la sandía subió {:.2} m con la mano (la mano subió 0,35) · lejos de la palma como mucho {:.2} m", alto, peor);
        for _ in 0..6 { let p = ver(&j, [meta[0], meta[1] + 0.35, meta[2]]); poner(&mut j, &[(true, p)], 0.1); paso(&mut j, &mut m, 1); }
        let (_, ag2, _) = j.vr_estado(); println!("vr: la soltó: {}", !ag2[0]);
        j.vr_alternar(); j.aj.manos_cam = false; paso(&mut j, &mut m, 2);
    }
    if hace("recarga") {
        // (la recarga cuadro a cuadro de tres armas y la misma arma con FOV 70 y 110: la parte de atrás de los brazos no se ve)
        j.aj.sin_ui = false; j.aj.res = 100; j.aj.dinamica = false; j.aj.turbo = false;
        for n in ["Pistol", "Smg", "Shotgun"] {
            let Some(i) = jxmod::armas::ARMAS.iter().position(|a| a.n == n) else { continue };
            j.armas.elegir(&mut j.fis, i); j.jug.pitch = 0.0; paso(&mut j, &mut m, 70);
            if let Some(b) = j.armas.balas.get_mut(i) { *b = 1; }
            let (x, y) = jxmod::comun::pos_boton(wf, hf, jxmod::comun::Boton::Recargar); j.dedo_abajo(92, x, y, wf, hf); paso(&mut j, &mut m, 2); j.dedo_arriba(92); println!("{n}: recargando {:.2} s · clip {:?}", j.armas.recargando, jxmod::armas::ARMAS[i].recarga);
            for k in [4, 12, 24, 40] { paso(&mut j, &mut m, if k == 4 { 4 } else { 10 }); foto(&mut m, &format!("recarga_{n}_{k}")); }
            paso(&mut j, &mut m, 90);
        }
        let i = jxmod::armas::ARMAS.iter().position(|a| a.n == "Smg").unwrap_or(0); j.armas.elegir(&mut j.fis, i); paso(&mut j, &mut m, 70);
        for f in [70u32, 110] { j.aj.fov = f; paso(&mut j, &mut m, 10); foto(&mut m, &format!("fov_{f}")); }
        j.aj.fov = 70;
    }
    if hace("hud") {
        // el HUD como la web (hud_web.rs): la barra de armas abierta en fila arriba a la derecha, la Pistol con sus balas en el
        // recuadro del arma, y la linterna y la cámara libre prendidas (amarillas, con el ícono negro)
        boton(&mut j, Boton::Arma); paso(&mut j, &mut m, 2); foto(&mut m, "hud_barra");
        let k = jxmod::armas::ARMAS.iter().position(|a| a.n == "Pistol").unwrap_or(1); boton(&mut j, Boton::ArmaN(k)); paso(&mut j, &mut m, 200); foto(&mut m, "hud_balas");
        boton(&mut j, Boton::Jg(Bj::Linterna)); boton(&mut j, Boton::Jg(Bj::CamLibre)); boton(&mut j, Boton::Jg(Bj::CamL)); paso(&mut j, &mut m, 3); foto(&mut m, "hud_prendidos");
        boton(&mut j, Boton::Jg(Bj::CamLibre)); boton(&mut j, Boton::Jg(Bj::Linterna)); paso(&mut j, &mut m, 3);
        println!("hud: arma {} · balas {:?} · linterna {} · cámara libre {}", j.armas.def().n, j.armas.balas.get(k), j.jg.lint, j.jg.clib.menu);
        // (el menú de objetos)
        boton(&mut j, Boton::Objetos); paso(&mut j, &mut m, 30); foto(&mut m, "hud_menu");
        // (otra categoría, la pestaña de NPCs, Herramientas, y cerrar con la cruz)
        // (Props → Mundo: la hora del día y el ciclo)
        if let Some(k) = j.catalogo.iter().position(|c| c.0 == "Mundo") { if j.menu.is_some() { j.menu.as_mut().unwrap().sub = k; j.aj.hora = 17.5; paso(&mut j, &mut m, 8); foto(&mut m, "hud_menu_mundo"); j.aj.hora = 12.0; } }
        if j.menu.is_some() { j.menu.as_mut().unwrap().sub = 2; paso(&mut j, &mut m, 3); foto(&mut m, "hud_menu_cat"); j.menu.as_mut().unwrap().pestana = 1; j.menu.as_mut().unwrap().sub = 0; paso(&mut j, &mut m, 3); foto(&mut m, "hud_menu_npc");
            j.menu.as_mut().unwrap().pestana = 3; paso(&mut j, &mut m, 3); foto(&mut m, "hud_menu_her"); }
        j.menu = None; paso(&mut j, &mut m, 2);
    }
    if hace("editor") {
        // el editor de los botones (controles.js): mover el salto arrastrándolo, agrandar el disparo con dos dedos y con «+»,
        // guardar (queda en ajustes.txt) y volver a los de fábrica
        use jxmod::comun::hud_web::{barra_editor, AccEd};
        let tocar_barra = |j: &mut Juego, a: AccEd| { let r = barra_editor(wf, hf, j.ed.veh).into_iter().find(|x| x.0 == a).unwrap().2; j.dedo_abajo(70, r[0] + r[2] / 2.0, r[1] + r[3] / 2.0, wf, hf); j.dedo_arriba(70); };
        let (sx0, sy0) = jxmod::comun::pos_boton(wf, hf, Boton::Saltar); let (dx0, dy0) = jxmod::comun::pos_boton(wf, hf, Boton::Disparo);
        j.ed_abrir(); paso(&mut j, &mut m, 2); foto(&mut m, "ctl_editor");
        j.dedo_abajo(71, sx0, sy0, wf, hf); for k in 1..=10 { j.dedo_mueve(71, sx0 - 32.0 * k as f32, sy0 - 14.0 * k as f32, hf); } j.dedo_arriba(71); paso(&mut j, &mut m, 1);
        j.dedo_abajo(72, dx0, dy0, wf, hf); j.dedo_abajo(73, dx0 + 60.0, dy0, wf, hf); for k in 1..=6 { j.dedo_mueve(73, dx0 + 60.0 + 10.0 * k as f32, dy0, hf); } j.dedo_arriba(73); j.dedo_arriba(72);
        tocar_barra(&mut j, AccEd::Mas); paso(&mut j, &mut m, 2); foto(&mut m, "ctl_editado");
        tocar_barra(&mut j, AccEd::Guardar); paso(&mut j, &mut m, 2); j.ajustes = None; paso(&mut j, &mut m, 2); foto(&mut m, "ctl_guardado");
        let (sx1, sy1) = jxmod::comun::pos_boton(wf, hf, Boton::Saltar);
        println!("editor: salto de ({sx0:.0}, {sy0:.0}) a ({sx1:.0}, {sy1:.0}) · guardado «{}» · editor abierto {}", j.aj.hud_pos, j.ed.activo);
        assert!((sx1 - (sx0 - 320.0)).abs() < 2.0 && (sy1 - (sy0 - 140.0)).abs() < 2.0 && j.aj.hud_pos.contains("disparo:") && !j.ed.activo, "el editor no movió o no guardó");
        // (tocar el salto en su lugar nuevo salta)
        j.dedo_abajo(74, sx1, sy1, wf, hf); paso(&mut j, &mut m, 3); println!("   salto en su lugar nuevo apretado: {}", j.jug.vel[1] > 0.5 || !j.jug.suelo); j.dedo_arriba(74); paso(&mut j, &mut m, 40);
        j.ed_abrir(); tocar_barra(&mut j, AccEd::Fabrica); tocar_barra(&mut j, AccEd::Guardar); j.ajustes = None; paso(&mut j, &mut m, 2);
        let (sx2, sy2) = jxmod::comun::pos_boton(wf, hf, Boton::Saltar); println!("   de fábrica: salto en ({sx2:.0}, {sy2:.0}) · «{}»", j.aj.hud_pos);
        assert!((sx2 - sx0).abs() < 0.5 && (sy2 - sy0).abs() < 0.5 && j.aj.hud_pos.is_empty());
    }
    if hace("tutorial") {
        // el tutorial (tutorial.js): la bienvenida, la palanca, el disparo, la pausa y el final, tocando Siguiente en la tarjeta
        use jxmod::comun::tutorial_juego::{AccTut, PASOS};
        let tocar = |j: &mut Juego, a: AccTut| { let r = j.tut_carta(wf, hf).unwrap().botones.into_iter().find(|x| x.0 == a).unwrap().2; j.dedo_abajo(80, r[0] + r[2] / 2.0, r[1] + r[3] / 2.0, wf, hf); j.dedo_arriba(80); };
        j.tut_abrir(); paso(&mut j, &mut m, 2); foto(&mut m, "tut_0_bienvenida");
        let nombres: Vec<&str> = j.tut.pasos.iter().map(|&k| PASOS[k].0).collect(); println!("tutorial: {} pasos: {}", nombres.len(), nombres.join(", "));
        tocar(&mut j, AccTut::Siguiente); paso(&mut j, &mut m, 30); foto(&mut m, "tut_1_palanca");
        while PASOS[j.tut.pasos[j.tut.i]].0 != "disparo" { tocar(&mut j, AccTut::Siguiente); } paso(&mut j, &mut m, 2); foto(&mut m, "tut_2_disparo");
        while PASOS[j.tut.pasos[j.tut.i]].0 != "pausa" { tocar(&mut j, AccTut::Siguiente); } paso(&mut j, &mut m, 2); foto(&mut m, "tut_3_pausa");
        tocar(&mut j, AccTut::Anterior); println!("   Anterior: {}", PASOS[j.tut.pasos[j.tut.i]].0); tocar(&mut j, AccTut::Siguiente); tocar(&mut j, AccTut::Siguiente); paso(&mut j, &mut m, 2); foto(&mut m, "tut_4_fin");
        tocar(&mut j, AccTut::Siguiente); paso(&mut j, &mut m, 2);
        println!("   cerrado: {} · visto (no sale solo otra vez): {}", !j.tut.on, j.aj.tut); assert!(!j.tut.on && j.aj.tut);
    }
    if hace("grieta") {
        // la grieta (evento.js) en un mapa del juego: mirarla, hacer caer cosas y ver la caída, el golpe y lo que queda
        if let Some(mapa) = j.mapas.iter().find(|m| jxmod::comun::grieta_juego::con_caidas(m) && ["Desert", "FlatGrass", "RB_Llanura", "City"].contains(&m.as_str())).cloned() {
            j.poner_mapa(&mapa); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 90);
            let d = j.gr.dir; let o = [j.jug.pos[0], j.jug.pos[1] + 0.72, j.jug.pos[2]];
            j.poner_ojos(o, d[0].atan2(d[2]), d[1].asin() * 0.8); paso(&mut j, &mut m, 3); foto(&mut m, "grieta_cielo");
            println!("grieta en {mapa}: dir {:?} · cargada {} · exposición del mapa {:?}", d, j.gr.cargada, j.mapa.as_ref().map(|m| m.luz.expo));
            let n = j.grieta_forzar(3); let objs0 = j.objs.len(); println!("   caen {n}: {:?}", j.grieta_cayendo().iter().map(|c| c.0.clone()).collect::<Vec<_>>());
            let mut sacada = false;
            for f in 0..360 { paso(&mut j, &mut m, 1);
                let l = j.grieta_cayendo(); if let Some(c) = l.iter().find(|c| c.2 == 1) { if !sacada && f > 120 { let p = c.1; let o = [j.jug.pos[0], j.jug.pos[1] + 0.72, j.jug.pos[2]]; let dd = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; let ll = (dd[0] * dd[0] + dd[1] * dd[1] + dd[2] * dd[2]).sqrt(); j.poner_ojos(o, dd[0].atan2(dd[2]), (dd[1] / ll).asin()); paso(&mut j, &mut m, 1); foto(&mut m, "grieta_cae"); sacada = true; } } }
            let l = j.grieta_cayendo(); println!("   después de 6 s: {} en la cola, {} objetos más (antes {objs0}, ahora {})", l.len(), j.objs.len() as i64 - objs0 as i64, j.objs.len());
            if let Some((p, nombre)) = j.objs.last().map(|o| (o.pos, o.nombre.clone())) { let e = [j.jug.pos[0], j.jug.pos[1] + 0.72, j.jug.pos[2]]; let dd = [p[0] - e[0], p[1] - e[1], p[2] - e[2]]; let ll = (dd[0] * dd[0] + dd[1] * dd[1] + dd[2] * dd[2]).sqrt();
                j.poner_ojos(e, dd[0].atan2(dd[2]), (dd[1] / ll).asin()); paso(&mut j, &mut m, 2); foto(&mut m, "grieta_quedo"); println!("   quedó {} a {:.1} m", nombre, ll); }
        } else { println!("grieta: no hay un mapa con grieta en este paquete"); }
    }
    if hace("linterna") {
        if let Ok(h) = std::env::var("JXM_HORA") { j.aj.hora = h.parse().unwrap_or(0.0); paso(&mut j, &mut m, 2); }
        boton(&mut j, Boton::Jg(Bj::Linterna)); j.poner_ojos([base[0], base[1] + 0.72, base[2]], j.jug.yaw, -0.5); paso(&mut j, &mut m, 3); foto(&mut m, "linterna"); println!("linterna: {}", j.jg.lint); boton(&mut j, Boton::Jg(Bj::Linterna)); j.jug.noclip = false;
    }
    if hace("camlibre") {
        boton(&mut j, Boton::Jg(Bj::CamLibre)); boton(&mut j, Boton::Jg(Bj::CamL)); let p0 = j.jug.pos;
        caminar(&mut j, true); paso(&mut j, &mut m, 90); caminar(&mut j, false); let c = j.jg_prueba("camara", [0.0; 3], "").unwrap();
        println!("cámara libre L: el jugador se movió {:.2} m, la cámara está a {:.1} m de él", ((j.jug.pos[0] - p0[0]).powi(2) + (j.jug.pos[2] - p0[2]).powi(2)).sqrt(), ((c[0] - p0[0]).powi(2) + (c[2] - p0[2]).powi(2)).sqrt());
        foto(&mut m, "camlibre_L"); boton(&mut j, Boton::Jg(Bj::CamR)); caminar(&mut j, true); paso(&mut j, &mut m, 40); caminar(&mut j, false); paso(&mut j, &mut m, 5); foto(&mut m, "camlibre_R");
        boton(&mut j, Boton::Jg(Bj::CamR)); boton(&mut j, Boton::Jg(Bj::CamLibre)); println!("cámara libre: modo {:?} · cámara {}", j.jg.clib.modo, j.camara);
    }
    if hace("catapulta") {
        let _ = j.crear_en(&mut m, "Catapulta", delante(6.0), j.jug.yaw); paso(&mut j, &mut m, 60);
        if let Some(c) = j.jg_prueba("cuchara", [0.0; 3], "Catapulta") {
            let _ = j.crear_en(&mut m, "Box2", [c[0], c[1] + 0.3, c[2]], 0.0); let id = j.objs.last().and_then(|o| o.cuerpo); paso(&mut j, &mut m, 30);
            mirar(&mut j, [c[0] + fw[2] * 7.0, c[1] + 2.0, c[2] - fw[0] * 7.0], [c[0], c[1] + 1.0, c[2]]); paso(&mut j, &mut m, 2); foto(&mut m, "catapulta_antes");
            j.jg_prueba("usar", [0.0; 3], "Catapulta"); let mut vmax = 0.0f64;
            for k in 0..40 { paso(&mut j, &mut m, 1); if let Some(b) = id.and_then(|i| j.fis.cuerpo(i)) { vmax = vmax.max((b.vel[0].powi(2) + b.vel[1].powi(2) + b.vel[2].powi(2)).sqrt()); } if k == 9 { foto(&mut m, "catapulta_tiro"); } }
            println!("catapulta: la caja salió a {vmax:.1} m/s (la web: 17) · brazo {:?}", j.jg_prueba("brazo", [0.0; 3], "Catapulta"));
        } else { println!("catapulta: sin brazo"); }
        j.jug.noclip = false;
    }
    if hace("omega") {
        let jp = j.jug.pos; let o = [jp[0], jp[1] + 0.72, jp[2]]; let _ = j.poner(&mut m, "npc:Engineer", o, fw); paso(&mut j, &mut m, 3);
        let _ = j.crear_en(&mut m, "BombaOmega", delante(2.5), 0.0); paso(&mut j, &mut m, 30);
        let vivos = |j: &Juego| j.npcs.lista.iter().filter(|n| n.vivo && n.skin == "Engineer").count();
        println!("bomba de Rick Prime: Engineer vivos antes {}", vivos(&j)); j.jg_prueba("omega", [0.0; 3], "BombaOmega"); paso(&mut j, &mut m, 60 * 5 + 6); foto(&mut m, "omega_destello");
        println!("  después: {} vivos · destello {:.2} · jugador en {:?}", vivos(&j), j.jg.art.flash, jp); paso(&mut j, &mut m, 120);
    }
    if hace("mods") {
        for k in ["volar", "ragdoll", "scp"] { j.jg_prueba("opcion", [0.0; 3], k); }
        boton(&mut j, Boton::Jg(Bj::Mod)); paso(&mut j, &mut m, 2); foto(&mut m, "mod_menu"); boton(&mut j, Boton::Jg(Bj::Mod)); j.jg.panel_mod = false;
        j.jg_prueba("accion", [0.0; 3], "volar"); caminar(&mut j, true); paso(&mut j, &mut m, 120); foto(&mut m, "volar"); caminar(&mut j, false);
        println!("volar: vel {:.1} m/s (la web: hasta 20) · alto {:.1}", (j.jug.vel[0].powi(2) + j.jug.vel[1].powi(2) + j.jug.vel[2].powi(2)).sqrt(), j.jug.pos[1] - base[1]);
        j.jg_prueba("accion", [0.0; 3], "volar"); paso(&mut j, &mut m, 120);
        j.jg_prueba("accion", [0.0; 3], "ragdoll"); paso(&mut j, &mut m, 90); foto(&mut m, "munieco"); println!("muñeco: {:?} · jugador {:?}", j.jg.nat.rag, j.jug.pos); j.jg_prueba("accion", [0.0; 3], "ragdoll"); paso(&mut j, &mut m, 30);
        j.jg_prueba("accion", [0.0; 3], "scp"); caminar(&mut j, true); paso(&mut j, &mut m, 50); foto(&mut m, "scp_caminando"); caminar(&mut j, false); paso(&mut j, &mut m, 40); foto(&mut m, "scp_quieto");
        println!("scp: pegado {} · jugador {:?}", j.jug.suelo, j.jug.pos); j.jg_prueba("accion", [0.0; 3], "scp"); paso(&mut j, &mut m, 30);
        for k in ["volar", "ragdoll", "scp"] { j.jg_prueba("opcion", [0.0; 3], k); }
    }
    if hace("ciclope") {
        j.jg_prueba("opcion", [0.0; 3], "ciclope"); paso(&mut j, &mut m, 5); j.camara = 1;
        let _ = j.crear_en(&mut m, "Box2", delante(8.0), 0.0); paso(&mut j, &mut m, 30);
        boton(&mut j, Boton::Jg(Bj::Ciclope)); paso(&mut j, &mut m, 2); foto(&mut m, "ciclope_laser");
        let (x, y) = jxmod::comun::pos_boton(wf, hf, Boton::Jg(Bj::Ciclope)); j.dedo_abajo(91, x, y, wf, hf); paso(&mut j, &mut m, 70); j.dedo_arriba(91);
        let mut hecho = 10usize; for (t, n) in [(1.2, "ciclope_rodillas"), (3.0, "ciclope_mano"), (5.0, "ciclope_ojos"), (8.0, "ciclope_rayo")] { let tt = (t * 60.0) as usize; paso(&mut j, &mut m, tt.saturating_sub(hecho).max(1)); hecho = hecho.max(tt); foto(&mut m, n); }
        println!("cíclope: definitiva {} · rojo {:.2}", j.jg.cic.ult.is_some(), j.jg.cic.rojo); paso(&mut j, &mut m, 60 * 14); println!("  terminó: {} · espera", !j.jg.cic.ult.is_some());
        j.jg_prueba("opcion", [0.0; 3], "ciclope"); paso(&mut j, &mut m, 5);
    }
    if hace("nuclear") {
        j.camara = 0; let pn = delante(260.0); let piso = j.mapa.as_ref().and_then(|mp| mp.mundo.rayo([pn[0], pn[1] + 60.0, pn[2]], [0.0, -1.0, 0.0], 200.0)).map(|g| pn[1] + 60.0 - g.t).unwrap_or(pn[1]);
        let pn = [pn[0], piso + 0.5, pn[2]]; mirar(&mut j, [base[0], base[1] + 2.0, base[2]], [pn[0], pn[1] + 60.0, pn[2]]);
        j.jg_prueba("explotar", pn, "NK_ivymike"); println!("nuclear (Ivy Mike, 10,4 Mt) a 260 m: radio {:.0} m", jxjuego::nucleares::radio(10400.0));
        let mut hecho = 0usize; for (t, n) in [(0.15, "nuk_0s"), (2.0, "nuk_2s"), (6.0, "nuk_6s"), (15.0, "nuk_15s"), (40.0, "nuk_40s")] { let ya = (t * 60.0) as usize; paso(&mut j, &mut m, ya.saturating_sub(hecho).max(1)); hecho = ya; foto(&mut m, n); println!("  {t} s: destello/radiación {:?} · vida {:.0} · jugador {:?}", j.jg_nuk_info(), j.jug.vida, j.jug.pos); }
    }
    if hace("nuclear2") {
        // (una chica —Little Boy, 15 kt— vista entera desde 250 m: la bola, el polvo de la onda y el hongo)
        if let Some(c) = std::env::var("JXM_CAL").ok().and_then(|x| x.parse().ok()) { j.aj.poner_calidad(c); j.aj.res = 50; paso(&mut j, &mut m, 10); }
        let (base, delante) = if let Ok(mp) = std::env::var("JXM_MAPA_NUK") { j.poner_mapa(&mp); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 90); let b = j.jug.pos; let f = [j.jug.yaw.sin(), 0.0, j.jug.yaw.cos()]; println!("mapa {mp}: jugador {b:?}"); (b, Box::new(move |k: f32| [b[0] + f[0] * k, b[1] - 0.95, b[2] + f[2] * k]) as Box<dyn Fn(f32) -> [f32; 3]>) } else { (base, Box::new(delante) as Box<dyn Fn(f32) -> [f32; 3]>) };
        if std::env::var("JXM_TURBO").is_ok() { j.aj.turbo = true; j.aj.fps_max = 120; j.refresco = 120.0; j.dt_fijo = Some(1.0 / 120.0); paso(&mut j, &mut m, 10); }
        j.camara = 0; let pn = delante(250.0); let piso = j.mapa.as_ref().and_then(|mp| mp.mundo.rayo([pn[0], pn[1] + 60.0, pn[2]], [0.0, -1.0, 0.0], 200.0)).map(|g| pn[1] + 60.0 - g.t).unwrap_or(pn[1]);
        let pn = [pn[0], piso + 0.5, pn[2]]; let ojo = [base[0], base[1] + 1.5, base[2]];
        j.jg_prueba("explotar", pn, "NK_littleboy"); let r = jxjuego::nucleares::radio(15.0); println!("nuclear (Little Boy, 15 kt) a 250 m: radio {r:.1} m · alcance del daño {:.0} m · del viento {:.0} m", r * 2.3, r * 6.9);
        let mut hecho = 0usize; for (t, n) in [(0.5, "nuk2_0s"), (3.0, "nuk2_3s"), (8.0, "nuk2_8s"), (20.0, "nuk2_20s"), (60.0, "nuk2_60s")] { let ya = (t * 60.0) as usize; mirar(&mut j, ojo, [pn[0], pn[1] + 45.0, pn[2]]); paso(&mut j, &mut m, ya.saturating_sub(hecho).max(1)); hecho = ya; foto(&mut m, n); println!("  {t} s: destello/radiación {:?} · vida {:.0}", j.jg_nuk_info(), j.jug.vida); }
    }
    if hace("paneles") {
        // (la bomba de Rick Prime con su panel: Usar lo abre y tocar un personaje la arma; una nuclear armada con Usar)
        let _ = j.crear_en(&mut m, "BombaOmega", delante(2.5), 0.0); paso(&mut j, &mut m, 20);
        j.jg_prueba("usar", [0.0; 3], "BombaOmega"); paso(&mut j, &mut m, 3); foto(&mut m, "omega_panel"); println!("panel de la bomba abierto: {}", j.jg.panel());
        let (x, y) = (wf * 0.08 + hf * 0.03 + hf * 0.08, hf * 0.08 + hf * 0.12 + hf * 0.08); j.dedo_abajo(92, x, y, wf, hf); j.dedo_arriba_en(92, wf, hf); paso(&mut j, &mut m, 3);
        println!("  tocar el primero: panel {} · aviso armada", j.jg.panel()); paso(&mut j, &mut m, 60 * 6); println!("  después de 6 s: bombas Omega {}", j.objs.iter().filter(|o| o.nombre == "BombaOmega").count());
        let _ = j.crear_en(&mut m, "NK_littleboy", delante(120.0), 0.0); paso(&mut j, &mut m, 30);
        j.jg_prueba("usar", [0.0; 3], "NK_littleboy"); println!("nuclear armada: {} · Usar dice {:?}", j.jg.nuk.armadas.len(), j.jg.usar_txt);
        paso(&mut j, &mut m, 60 * 10 + 30); println!("  a los 10,5 s: armadas {} · nucleares en el mapa {} · destello {:?}", j.jg.nuk.armadas.len(), j.objs.iter().filter(|o| o.nombre.starts_with("NK_")).count(), j.jg_nuk_info());
    }
    if hace("pepe") && std::env::var("JXM_PEPE").is_ok() {
        j.poner_mapa("RB_Flatgrass"); paso(&mut j, &mut m, 3); paso(&mut j, &mut m, 60); j.jug.noclip = false; j.camara = 0;
        paso(&mut j, &mut m, 60 * 6); foto(&mut m, "pepe_vhs"); j.jug.yaw += std::f32::consts::PI; paso(&mut j, &mut m, 10); foto(&mut m, "pepe_atras");
        for k in 0..40 { paso(&mut j, &mut m, 30); if j.jg.pv.grita() { paso(&mut j, &mut m, 18); foto(&mut m, "pepe_screamer"); println!("pepe: screamer a los {:.1} s", 6.0 + k as f32 * 0.5); break; } }
        paso(&mut j, &mut m, 120); foto(&mut m, "pepe_fin");
    }
}
