//! Los fondos en video del menú navideño (como los de la web, fondovideo.js): las escenas del juego mejoradas con IA
//! (Frutiger Aero con nieve, activos/navidad/N.mp4, en bucle sin corte) que el celular decodifica con su hardware
//! (FondoVideo.java: MediaPlayer → SurfaceTexture → la textura externa del motor) y se dibujan como la foto de la escena, con
//! el mismo agrandado lento. La foto (navidad/N.webp) es el primer cuadro del video: mientras el video arranca se ve la foto
//! y no salta. Un solo video a la vez: en el fundido entre escenas sigue el que se va, y la que viene es su foto hasta que
//! termina el fundido (ahí arranca su video, que empieza en ese mismo cuadro). Jugando, en Personajes, con «menos movimiento»
//! (Gráficos Patata) o con el menú de siempre (Aero): se suelta entero
use super::*;
use crate::pincel::Pincel;

/// el número de la tanda de la interfaz que va con la textura del video (motor.ui_externa)
pub const TEX_FONDO_VID: i64 = -2161;

#[derive(Default)]
pub struct FondoVid {
    /// la textura externa (GL_TEXTURE_EXTERNAL_OES) donde Java deja los cuadros; la escena que suena (su clave, la de la foto)
    tex: u32, pub(super) clave: String,
    /// la matriz de la textura del último cuadro (SurfaceTexture.getTransformMatrix): None mientras no llegó ninguno
    pub(super) mat: Option<[f32; 16]>,
    /// si no anda (sin textura externa o sin el video): quedan las fotos
    falla: bool,
}

/// el video de la escena `k` («a:navidad/N.webp» → «navidad/N.mp4»)
pub fn video_de(k: &str) -> Option<String> { k.strip_prefix("a:navidad/").and_then(|r| r.strip_suffix(".webp")).map(|n| format!("navidad/{n}.mp4")) }

impl Juego {
    /// un sonido del menú: el de siempre (`comun`: el clic) o nada; tranquilo, sin los sintetizados del navideño
    pub(crate) fn son_nav(&mut self, _nombre: &str, comun: Option<&str>) {
        if let Some(c) = comun { self.sonido.tocar(c, 0.5, 1.0, None); }
    }
    /// (cada cuadro) las piezas del menú navideño: pide las que faltan y le pasa al kit (dibujo.rs) las ya subidas
    pub(crate) fn nav_piezas(&mut self) {
        let mut v = vec![];
        if self.aj.navidad { for (n, _) in aero::dibujo::PIEZAS.iter() { let k = format!("n:{n}"); match self.ini_foto(&k) { Some((id, w, h)) => v.push((*n, id, w, h)), None => { self.ini_pedir_foto(&k); } } } }
        aero::dibujo::poner_piezas(v);
    }
    /// (cada cuadro) las piezas de los carteles (carteles.rs): pide las que faltan y le pasa las ya subidas
    pub(crate) fn carteles_piezas(&mut self) {
        let mut v = vec![];
        for (n, ..) in carteles::CARTELES.iter() { let k = format!("c:{n}"); match self.ini_foto(&k) { Some((id, ..)) => v.push((*n, id)), None => { self.ini_pedir_foto(&k); } } }
        carteles::poner_subidos(v);
    }
    /// (cada cuadro, con el menú o jugando) arranca, cambia o suelta el video del fondo y trae su último cuadro
    pub(crate) unsafe fn fv_paso(&mut self, m: &mut Motor3d) {
        let ver = self.aj.navidad && self.ini.abierto && !self.ini.quieto && self.ini.nivel != Nivel::Quieto
            && !(self.mapa.is_some() && self.ini.desde_juego) && !matches!(self.ini.panel, Some(super::super::paneles_juego::PanelIni::Personajes { .. }));
        let capas = if ver { self.ini_capas() } else { vec![] };
        let Some(app) = self.med.app.as_ref() else { return };
        let fv = &mut self.ini.fv;
        if !ver {
            if !fv.clave.is_empty() || fv.mat.is_some() { app.fondo_cerrar(); fv.clave.clear(); fv.mat = None; m.ui_externa(None); }
            return;
        }
        if fv.falla { return; }
        // (cambia sólo con una escena a la vista: en el fundido sigue el que se va)
        if capas.len() == 1 && capas[0].0 != fv.clave {
            if let Some(r) = video_de(&capas[0].0) {
                if fv.tex == 0 { fv.tex = m.textura_externa(); if fv.tex == 0 { fv.falla = true; return; } }
                fv.mat = None; m.ui_externa(None);
                if app.fondo_abrir(fv.tex, &r) { fv.clave = capas[0].0.clone(); } else { fv.falla = true; app.fondo_cerrar(); return; }
            }
        }
        if !fv.clave.is_empty() { if let Some(mt) = app.fondo_cuadro() { fv.mat = Some(mt); m.ui_externa(Some((TEX_FONDO_VID, fv.tex))); } }
    }
}

/// el cuadro del video cubriendo w × h (como foto_cubre: centrado y recortado), con la opacidad `a`. `tw`×`th`: su tamaño
/// (el de la foto, que es su primer cuadro)
pub fn dibujar(p: &mut Pincel, mt: [f32; 16], tw: f32, th: f32, w: f32, h: f32, a: f32) {
    let ka = (w / tw).max(h / th); let (vw, vh) = ((w / ka / tw).min(1.0), (h / ka / th).min(1.0)); let (u0, v0) = ((1.0 - vw) * 0.5, (1.0 - vh) * 0.5);
    // (la matriz de Android va con t = 0 abajo)
    let uv = |s: f32, t: f32| { let tp = 1.0 - t; [mt[0] * s + mt[4] * tp + mt[12], mt[1] * s + mt[5] * tp + mt[13]] };
    p.quad(TEX_FONDO_VID, [[0.0, 0.0], [w, 0.0], [w, h], [0.0, h]], [uv(u0, v0), uv(u0 + vw, v0), uv(u0 + vw, v0 + vh), uv(u0, v0 + vh)], [[1.0, 1.0, 1.0, a]; 4]);
}

#[cfg(test)]
mod pruebas {
    #[test]
    fn video_de_la_escena() {
        assert_eq!(super::video_de("a:navidad/3.webp").as_deref(), Some("navidad/3.mp4"));
        assert_eq!(super::video_de("a:fondos/3.webp"), None);
    }
    /// la matriz típica de un video (la vuelta en y): la esquina de arriba a la izquierda de la pantalla lee la fila de arriba
    #[test]
    fn matriz_de_android() {
        let mt = [1.0, 0.0, 0.0, 0.0, 0.0, -1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 1.0];
        let uv = |s: f32, t: f32| { let tp = 1.0 - t; [mt[0] * s + mt[4] * tp + mt[12], mt[1] * s + mt[5] * tp + mt[13]] };
        assert_eq!(uv(0.0, 0.0), [0.0, 0.0]); assert_eq!(uv(1.0, 1.0), [1.0, 1.0]);
    }
}
