//! Mundo Viejo: un juego chico sobre jxmotor con el motor de OpenGL ES 2 (perfil Patata), pensado para celulares muy
//! viejos (Moto G de primera generación). Lo reutilizable para otros juegos: `malla` (mallas al formato del motor),
//! `hud` (texto y formas del HUD) y `examples/foto.rs` (fotos y medición sin celular).
pub mod audio;
pub mod camara;
pub mod campo;
pub mod decor;
pub mod hud;
pub mod letras;
pub mod juego;
pub mod malla;
pub mod otro;
pub mod pantalla;
pub mod robot_voz;
pub mod textos;
pub mod complejo;
pub mod dibujo;
pub mod moldeador;
pub mod props;
pub mod recuerdos;
// la física de JXMod (cuerpos rígidos con XPBD, el mapa de choques y el jugador de cápsula): los mismos archivos de juego/src,
// sin copiarlos (el crate jxjuego entero necesita la versión web); `persona` sólo aporta la constante que usa el jugador
#[path = "../../juego/src/fisica.rs"] pub mod fisica;
#[path = "../../juego/src/mundo.rs"] pub mod mundo;
#[path = "../../juego/src/jugador.rs"] pub mod jugador;
pub mod persona { pub const GRUPO_MUNECO: u32 = 1000; }
#[cfg(target_os = "android")]
mod app;
#[cfg(target_os = "android")]
mod opensl;

/// un PNG embebido a RGBA8 (filas de arriba a abajo)
pub fn png_rgba(b: &[u8]) -> (u32, u32, Vec<u8>) {
    let mut d = png::Decoder::new(b);
    d.set_transformations(png::Transformations::EXPAND | png::Transformations::STRIP_16);
    let mut r = d.read_info().expect("png");
    let mut buf = vec![0u8; r.output_buffer_size()];
    let info = r.next_frame(&mut buf).expect("png cuadro");
    let (w, h) = (info.width, info.height);
    let px = match info.color_type {
        png::ColorType::Rgba => buf[..(w * h * 4) as usize].to_vec(),
        png::ColorType::Rgb => buf[..(w * h * 3) as usize].chunks_exact(3).flat_map(|c| [c[0], c[1], c[2], 255]).collect(),
        png::ColorType::GrayscaleAlpha => buf[..(w * h * 2) as usize].chunks_exact(2).flat_map(|c| [c[0], c[0], c[0], c[1]]).collect(),
        _ => buf[..(w * h) as usize].iter().flat_map(|&g| [g, g, g, 255]).collect(),
    };
    (w, h, px)
}
