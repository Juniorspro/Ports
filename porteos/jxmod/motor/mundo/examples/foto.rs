//! Fotos y medición sin celular (Mesa, EGL sin pantalla): recorre el mundo con dedos simulados, guarda PNGs y mide
//! cuánto tarda cada cuadro con OpenGL ES 2 (el motor de los celulares viejos).
//! uso: cargo run --release -p jx-mundo --example foto -- <carpeta> [ancho] [alto]
use glow::HasContext;
use jxmotor::gl2::{Motor, Opciones2};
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
    filtro.activo = std::env::var("SIN_FILTRO").is_err(); j.filtro = filtro.activo;
    let mut cuadro = |m: &mut Motor, j: &mut Juego| -> f32 {
        let t = Instant::now();
        j.paso(dt, wf, hf);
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
    // 1) quieto: el HUD con el joystick tenue
    for _ in 0..40 { cuadro(&mut m, &mut j); }
    guardar(&m, "1_inicio");
    // 2) caminando con el joystick (el dedo apoyado y empujando hacia arriba)
    let (px, py) = (wf * 0.14, hf * 0.74); j.dedo_abajo(1, px, py, wf);
    for i in 0..150 { j.dedo_mueve(1, px, py - (hf * 0.11).min(i as f32 * 4.0), hf); cuadro(&mut m, &mut j); }
    guardar(&m, "2_camina"); j.dedo_arriba(1);
    // 3) las vías y el vagón
    j.x = 30.0; j.y = -11.0; j.yaw = -12.0; j.pitch = 0.0;
    for _ in 0..30 { cuadro(&mut m, &mut j); }
    guardar(&m, "3_vias");
    // 4) mirando con el dedo hacia los monolitos y el bloque flotante
    j.x = 20.0; j.y = 6.0; j.yaw = 10.0; j.pitch = 6.0; j.dedo_abajo(2, wf * 0.7, hf * 0.5, wf);
    for i in 0..30 { j.dedo_mueve(2, wf * 0.7 - i as f32 * 1.5, hf * 0.5 + i as f32 * 0.4, hf); cuadro(&mut m, &mut j); }
    guardar(&m, "4_monolitos"); j.dedo_arriba(2);
    // 5) medición: 300 cuadros
    j.x = 0.0; j.y = 0.0; j.yaw = 0.0; j.pitch = -2.0;
    let mut tot = 0.0; let n = 300; for _ in 0..n { tot += cuadro(&mut m, &mut j); }
    let ms = tot / n as f32;
    println!("[mundo] {w}x{h}: {:.2} ms por cuadro (CPU+GPU, con glFinish) = {:.0} FPS potenciales; {} dibujos", ms, 1000.0 / ms, m.dibujos);
}
