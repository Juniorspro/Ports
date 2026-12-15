//! Android (NativeActivity sin Java): la ventana con OpenGL ES 2 por EGL, el bucle SIN tope de cuadros (swap interval
//! 0, sin esperas), el tacto, el sonido (OpenSL ES: opensl.rs), los ajustes guardados (un archivo de texto en la carpeta
//! de la app) y SALIR. Los FPS que se ven y los potenciales (CPU + GPU de cada cuadro, medidos con glFinish) van en el HUD.
use crate::juego::{opciones_para, gpu_flojo, poca_ram, Juego};
use android_activity::input::{InputEvent, MotionAction};
use android_activity::{AndroidApp, InputStatus, MainEvent, PollEvent};
use glow::HasContext;
use jxmotor::escena::Escena;
use jxmotor::gl2::Motor;
use khronos_egl as egl;
use std::ffi::{c_void, CString};
use std::time::{Duration, Instant};

type Egl = egl::DynamicInstance<egl::EGL1_4>;
struct Base { e: Egl, d: egl::Display, ctx: egl::Context, s: egl::Surface }
struct Ventana { m: Motor, f: crate::pantalla::Filtro, b: Base, w: i32, h: i32, _win: android_activity::ndk::native_window::NativeWindow }

extern "C" { fn __android_log_write(prio: i32, tag: *const std::ffi::c_char, text: *const std::ffi::c_char) -> i32; fn ANativeActivity_finish(a: *mut c_void); }
fn log(t: &str) { if let Ok(c) = CString::new(t.replace('\0', " ")) { unsafe { __android_log_write(4, c"mundo".as_ptr(), c.as_ptr()); } } }

#[no_mangle]
fn android_main(app: AndroidApp) {
    let (mut j, esc) = Juego::nuevo();
    // los ajustes guardados (idioma, volúmenes, sensibilidad) y el sonido
    let archivo = app.internal_data_path().map(|p| p.join("ajustes.txt"));
    if let Some(t) = archivo.as_ref().and_then(|p| std::fs::read_to_string(p).ok()) { j.ajustes = crate::juego::Ajustes::de_texto(&t); }
    j.aplicar_ajustes();
    // el progreso de la historia (el capítulo 4: hasta qué sala llegó; 7 = terminado) para CONTINUAR y el Taller
    let progreso = app.internal_data_path().map(|p| p.join("progreso.txt"));
    if let Some(n) = progreso.as_ref().and_then(|p| std::fs::read_to_string(p).ok()).and_then(|t| t.trim().parse::<u8>().ok()) { j.progreso = n.min(12); }
    let sonido = match crate::opensl::Salida::abrir(j.sonido.mezcla.clone()) { Ok(s) => Some(s), Err(e) => { log(&format!("sonido: {e}")); None } };
    let mut v: Option<Ventana> = None; let mut salir = false; let mut ult = Instant::now(); let mut cerrando = false;
    while !salir {
        let espera = if v.is_some() { Some(Duration::ZERO) } else { None };
        app.poll_events(espera, |ev| {
            if let PollEvent::Main(me) = ev {
                match me {
                    MainEvent::InitWindow { .. } => { if let Some(win) = app.native_window() { v = abrir(win, &esc, &mut j); ult = Instant::now(); } if let Some(s) = &sonido { s.pausar(false); } }
                    MainEvent::TerminateWindow { .. } => { if let Some(x) = v.take() { cerrar(x); } if let Some(s) = &sonido { s.pausar(true); } }
                    MainEvent::Destroy => salir = true,
                    _ => {}
                }
            }
        });
        if let Ok(mut it) = app.input_events_iter() {
            loop {
                let hubo = it.next(|e| { if let InputEvent::MotionEvent(me) = e { tocar(&mut j, v.as_ref(), me); } InputStatus::Handled });
                if !hubo { break; }
            }
        }
        if let Some(x) = v.as_mut() {
            let ahora = Instant::now(); let dt = (ahora - ult).as_secs_f32(); ult = ahora;
            x.w = x.b.e.query_surface(x.b.d, x.b.s, egl::WIDTH).unwrap_or(x.w); x.h = x.b.e.query_surface(x.b.d, x.b.s, egl::HEIGHT).unwrap_or(x.h);
            let (wf, hf) = (x.w as f32, x.h as f32);
            let t0 = Instant::now();
            j.paso(dt, wf, hf);
            unsafe { crate::pantalla::dibujar_todo(&mut x.m, &mut x.f, &j, None, x.w, x.h, true); x.m.gl.finish(); }
            let ms = t0.elapsed().as_secs_f32() * 1000.0;
            let _ = x.b.e.swap_buffers(x.b.d, x.b.s);
            j.med.medir(dt, ms);
        }
        if j.ajustes_sucios { j.ajustes_sucios = false; if let Some(p) = &archivo { let _ = std::fs::write(p, j.ajustes.texto()); } }
        if j.progreso_sucio { j.progreso_sucio = false; if let Some(p) = &progreso { let _ = std::fs::write(p, j.progreso.to_string()); } }
        if j.salir && !cerrando { cerrando = true; unsafe { ANativeActivity_finish(app.activity_as_ptr()); } }
    }
    drop(sonido);
    if let Some(x) = v.take() { cerrar(x); }
}

fn tocar(j: &mut Juego, v: Option<&Ventana>, me: &android_activity::input::MotionEvent) {
    let (w, h) = v.map(|x| (x.w as f32, x.h as f32)).unwrap_or((1280.0, 720.0));
    match me.action() {
        MotionAction::Down | MotionAction::PointerDown => { let p = me.pointer_at_index(me.pointer_index()); j.dedo_abajo(p.pointer_id(), p.x(), p.y(), w); }
        MotionAction::Move => { for p in me.pointers() { j.dedo_mueve(p.pointer_id(), p.x(), p.y(), h); } }
        MotionAction::Up | MotionAction::PointerUp => { j.dedo_arriba(me.pointer_at_index(me.pointer_index()).pointer_id()); }
        MotionAction::Cancel => j.dedos_fuera(),
        _ => {}
    }
}

fn abrir(win: android_activity::ndk::native_window::NativeWindow, esc: &Escena, j: &mut Juego) -> Option<Ventana> {
    let p = win.ptr().as_ptr() as *mut c_void;
    match abrir_gl(p) {
        Ok((gl, b, w, h, placa)) => {
            let flojo = gpu_flojo(&placa) || poca_ram();
            log(&format!("GPU: {placa} — {}", if flojo { "gama baja → Patata" } else { "Simple" }));
            j.placa = placa;
            match unsafe { Motor::nuevo(gl, opciones_para(flojo)) } {
                Ok(mut m) => {
                    if let Err(e) = unsafe { m.cargar(esc) } { log(&format!("cargar: {e}")); }
                    let f = match unsafe { crate::pantalla::Filtro::nuevo(&m.gl) } { Ok(f) => f, Err(e) => { log(&format!("filtro: {e}")); return None; } };
                    Some(Ventana { m, f, b, w, h, _win: win })
                }
                Err(e) => { log(&format!("motor: {e}")); None }
            }
        }
        Err(e) => { log(&format!("EGL: {e}")); None }
    }
}

/// EGL con OpenGL ES 2 en la ventana, con 16 bits de profundidad y SIN sincronizar con la pantalla
fn abrir_gl(win: *mut c_void) -> Result<(glow::Context, Base, i32, i32, String), String> {
    let e = unsafe { Egl::load_required() }.map_err(|x| format!("libEGL: {x}"))?;
    let d = unsafe { e.get_display(egl::DEFAULT_DISPLAY) }.ok_or("sin pantalla EGL")?;
    e.initialize(d).map_err(|x| format!("eglInitialize: {x}"))?; e.bind_api(egl::OPENGL_ES_API).map_err(|x| format!("eglBindAPI: {x}"))?;
    let bit = egl::OPENGL_ES2_BIT;
    let cfg = e.choose_first_config(d, &[egl::SURFACE_TYPE, egl::WINDOW_BIT, egl::RENDERABLE_TYPE, bit, egl::RED_SIZE, 8, egl::GREEN_SIZE, 8, egl::BLUE_SIZE, 8, egl::DEPTH_SIZE, 16, egl::NONE]).ok().flatten()
        .or_else(|| e.choose_first_config(d, &[egl::SURFACE_TYPE, egl::WINDOW_BIT, egl::RENDERABLE_TYPE, bit, egl::DEPTH_SIZE, 16, egl::NONE]).ok().flatten())
        .ok_or("sin configuración EGL con OpenGL ES 2")?;
    let ctx = e.create_context(d, cfg, None, &[egl::CONTEXT_CLIENT_VERSION, 2, egl::NONE]).map_err(|x| format!("contexto ES 2: {x}"))?;
    let s = unsafe { e.create_window_surface(d, cfg, win as egl::NativeWindowType, None) }.map_err(|x| format!("superficie: {x}"))?;
    e.make_current(d, Some(s), Some(s), Some(ctx)).map_err(|x| format!("eglMakeCurrent: {x}"))?;
    let _ = e.swap_interval(d, 0);   // FPS sin tope (si el celular lo permite: muchos fuerzan el refresco de la pantalla)
    let lib = unsafe { libloading::Library::new("libGLESv2.so") }.ok();
    let gl = unsafe { glow::Context::from_loader_function(|n| {
        let cs = CString::new(n).unwrap();
        if let Some(l) = &lib { if let Ok(p) = l.get::<*const c_void>(cs.as_bytes_with_nul()) { if !p.is_null() { return *p; } } }
        e.get_proc_address(n).map_or(std::ptr::null(), |p| p as *const c_void)
    }) };
    std::mem::forget(lib);
    let placa = unsafe { gl.get_parameter_string(glow::RENDERER) };
    let w = e.query_surface(d, s, egl::WIDTH).unwrap_or(1); let h = e.query_surface(d, s, egl::HEIGHT).unwrap_or(1);
    Ok((gl, Base { e, d, ctx, s }, w, h, placa))
}

fn cerrar(x: Ventana) {
    let Ventana { m, b, .. } = x;
    drop(m);
    let _ = b.e.make_current(b.d, None, None, None);
    let _ = b.e.destroy_surface(b.d, b.s); let _ = b.e.destroy_context(b.d, b.ctx); let _ = b.e.terminate(b.d);
}
